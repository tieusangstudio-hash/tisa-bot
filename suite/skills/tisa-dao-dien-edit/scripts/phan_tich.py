#!/usr/bin/env python3
"""Phân tích video gốc trước khi lập bảng ý tưởng (bước 3).

  python phan_tich.py --vao video.mp4 --du-an DU_AN [--loi DU_AN/loi.json] [--moi 2.5]

Ra: DU_AN/phan-tich.json (thông tin, âm lượng, khoảng lặng, gợi ý cắt, tốc độ nói, nói lặp, khung mặt, đề xuất tăng tốc)
    DU_AN/phan-tich/luoi.jpg (ảnh lưới khung hình có mốc giây) + vài khung lớn để soi bố cục.
"""
import argparse, json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import PhongCach, doc_json, doc_khung, do_loudness, font, ghi_json, lang_noi, thong_tin  # noqa: E402
from tach_nen import TachNen, hop_mat, hop_mat_cv2  # noqa: E402

TU_DEM = {"à", "ừ", "ừm", "ờ", "ơ", "ờm", "hừm", "ừa", "ạ", "thì", "kiểu", "là"}


def noi_lap(ws, cua_so=20.0):
    """Tìm cụm 3–8 chữ lặp lại trong 20 giây -> gợi ý giữ lần cuối."""
    chu = [re.sub(r"[^\wÀ-ỹ]", "", w[2].lower()) for w in ws]
    kq = []
    for n in range(8, 2, -1):
        for i in range(len(chu) - n):
            cum = chu[i:i + n]
            if "" in cum: continue
            for j in range(i + 1, len(chu) - n + 1):
                if ws[j][0] - ws[i][0] > cua_so: break
                if chu[j:j + n] == cum:
                    kq.append({"lan_dau": [ws[i][0], ws[i + n - 1][1]], "lan_sau": [ws[j][0], ws[j + n - 1][1]],
                               "cum": " ".join(w[2] for w in ws[i:i + n]), "goi_y": "bỏ lần đầu, giữ lần sau (nếu lần sau trọn câu)"})
    gon = []
    for k in sorted(kq, key=lambda z: -(z["lan_dau"][1] - z["lan_dau"][0])):
        if not any(k["lan_dau"][0] >= g["lan_dau"][0] - 0.05 and k["lan_dau"][1] <= g["lan_dau"][1] + 0.05 for g in gon): gon.append(k)
    return sorted(gon, key=lambda z: z["lan_dau"][0])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--vao", required=True); ap.add_argument("--du-an", required=True); ap.add_argument("--loi")
    ap.add_argument("--moi", type=float, default=2.5, help="khoảng giây giữa các ô ảnh lưới")
    ap.add_argument("--nghe-toc", default="", help="vd 1.0,1.1,1.2: tạo phan-tich/nghe-toc.mp3 (cùng 1 đoạn nói ở từng tốc độ)")
    x = ap.parse_args()
    os.makedirs(os.path.join(x.du_an, "phan-tich"), exist_ok=True)
    info = thong_tin(x.vao); T = info["thoi_luong"]
    kq = {"thong_tin": info, "am_luong": do_loudness(x.vao)}
    lang = lang_noi(x.vao)
    kq["khoang_lang"] = lang
    bo = [[round(a + 0.12, 2), round(b - 0.08, 2)] for a, b in lang if b - a > 0.35 and a > 0.05 and b < T - 0.05]
    if lang and lang[0][0] <= 0.05 and lang[0][1] > 0.3: bo.insert(0, [0.0, round(lang[0][1] - 0.1, 2)])
    kq["goi_y_bo"] = bo
    kq["bat_dau_noi"] = lang[0][1] if lang and lang[0][0] <= 0.05 else 0.0   # dung.py tự cắt im lặng đầu video
    kq["tong_cat_lang"] = round(sum(b - a for a, b in bo), 2)
    if x.loi and os.path.exists(x.loi):
        ws = [w for s in doc_json(x.loi) for w in s["w"]]
        noi = sum(e - b for b, e, _ in ws) or 1
        at = len(ws); toc = at / max(1.0, (T - kq["tong_cat_lang"]))
        kq["toc_do_noi"] = round(toc, 2)
        kq["de_xuat_tang_toc"] = 1.15 if toc < 3.6 else 1.1 if toc < 4.0 else 1.05 if toc < 4.5 else 1.0
        kq["tu_dem"] = [w for w in ws if re.sub(r"[^\wÀ-ỹ]", "", w[2].lower()) in TU_DEM - {"thì", "kiểu", "là"}]
        kq["noi_lap"] = noi_lap(ws)
        muc = "chậm" if toc < 3.6 else "hơi chậm" if toc < 4.5 else "vừa" if toc < 5.6 else "nhanh"
        print(f"Tốc độ nói: {toc:.1f} âm tiết/giây ({muc}). Gợi ý tăng tốc: {kq['de_xuat_tang_toc']}x "
              f"(ghi \"toc_do\" trong ke-hoach.json; tăng tốc giữ nguyên cao độ giọng).")
    # khung mặt + cách tách
    tn = TachNen(); hs = []
    for t in np.linspace(0.5, max(0.6, T - 0.5), 5):
        for f in doc_khung(x.vao, info["rong"], info["cao"], ss=float(t)):
            b = hop_mat_cv2(f) or hop_mat(tn.mat_na(f)); tn.lam_lai()
            if b: hs.append(b)
            break
    kq["khung_mat"] = np.median(np.array(hs), 0).astype(int).tolist() if hs else None
    kq["cach_tach_chu_the"] = tn.cach
    # ảnh lưới
    pc = PhongCach(); cot = 6; ds = []
    for f in doc_khung(x.vao, 270, int(270 * info["cao"] / max(1, info["rong"]) // 2 * 2), fps=1 / x.moi):
        ds.append(Image.fromarray(f))
    if ds:
        w, h = ds[0].size; hang = (len(ds) + cot - 1) // cot
        luoi = Image.new("RGB", (cot * w, hang * h), (0, 0, 0)); d = ImageDraw.Draw(luoi)
        for i, im in enumerate(ds):
            luoi.paste(im, ((i % cot) * w, (i // cot) * h))
            d.rectangle(((i % cot) * w, (i // cot) * h, (i % cot) * w + 74, (i // cot) * h + 26), fill=(0, 0, 0))
            d.text(((i % cot) * w + 4, (i // cot) * h + 3), f"{i * x.moi:.1f}s", font=font(pc, "vua", 18), fill=(255, 230, 0))
        luoi.save(os.path.join(x.du_an, "phan-tich", "luoi.jpg"), quality=85)
    ghi_json(os.path.join(x.du_an, "phan-tich.json"), kq)
    print(json.dumps({k: v for k, v in kq.items() if k not in ("khoang_lang", "tu_dem", "noi_lap")}, ensure_ascii=False, indent=1))
    print(f"Khoảng lặng: {len(lang)} | gợi ý cắt {len(bo)} đoạn ({kq['tong_cat_lang']} s) | nói lặp: {len(kq.get('noi_lap', []))} | từ đệm: {len(kq.get('tu_dem', []))}")
    print("Ảnh lưới:", os.path.join(x.du_an, "phan-tich", "luoi.jpg"))
    if x.nghe_toc:
        nghe_toc(x, kq, [float(v) for v in x.nghe_toc.split(",") if v.strip()])


def nghe_toc(x, kq, mucs):
    """Cùng một đoạn nói ~7 s (đã bỏ im lặng) đọc ở từng tốc độ, cách nhau 0,8 s: người dùng nghe rồi chọn 1, 2, 3."""
    from chung import chay, ffmpeg
    T = kq["thong_tin"]["thoi_luong"]; a = min(max(0.0, T * 0.3), max(0.0, T - 8)); b = min(T, a + 7)
    loc, vao = [], []
    for i, m in enumerate(mucs):
        vao += ["-ss", f"{a:.2f}", "-t", f"{b - a:.2f}", "-i", x.vao]
        tp = f"atempo={min(2.0, m)}," if abs(m - 1) > 1e-3 else ""
        loc.append(f"[{i}:a]{tp}aresample=44100,aformat=channel_layouts=stereo,apad=pad_dur=0.8[a{i}]")
    loc.append("".join(f"[a{i}]" for i in range(len(mucs))) + f"concat=n={len(mucs)}:v=0:a=1,loudnorm=I=-16[o]")
    ra = os.path.join(x.du_an, "phan-tich", "nghe-toc.mp3")
    chay([ffmpeg(), "-v", "error", "-y"] + vao + ["-filter_complex", ";".join(loc), "-map", "[o]", "-b:a", "160k", ra])
    print("Nghe thử tốc độ:", ra, "·", " | ".join(f"{i + 1}) {m}x" for i, m in enumerate(mucs)))


if __name__ == "__main__":
    main()
