#!/usr/bin/env python3
"""XUẤT TỪNG LỚP để sửa trong Trình dựng video (TISA BOT) hoặc phần mềm dựng khác.

Chạy SAU khi đã dựng xong thành phẩm bằng dung.py (dùng lại phần đã cắt, giọng, vị trí graphic):
    python xuat_lop.py --du-an DU_AN --ke-hoach ke-hoach.json [--ra DU_AN/lop] [--bia bia.png] [--thanh-pham xuat/thanh-pham.mp4]

Ra thư mục `lop/`:
    nen.mp4          người nói + bố cục + zoom + B-roll + graphic toàn màn hình + chuyển cảnh, KHÔNG có graphic lớp phủ và phụ đề; tiếng = giọng
    lop_<id>.webm    mỗi graphic lớp phủ một tệp trong suốt (VP9 có alpha), cắt sát khung bao, đã có kiểu vào 3D / thở / ánh sáng quét / ra
    nhac.wav         nhạc nền đã chỉnh mức, mở/tắt dần
    lop.json         mô tả cho Trình dựng: khung, độ dài, vị trí từng lớp, phụ đề từng chữ (karaoke), từng tiếng SFX (tệp, giây, độ lớn), nhạc, bìa
Sau đó: `python vao_trinh_dung.py --goi DU_AN/lop --ten "Tên video"` (chạy bằng Python của TISA BOT) để thành một dự án Trình dựng.
"""
import argparse, json, os, shutil, subprocess, sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dung  # noqa: E402
from chung import doc_json, ffmpeg, ghi_json, tham_so_video  # noqa: E402


def khung_bao(al_max, W, H, pad=12):
    ys, xs = np.where(al_max > 6)
    if not len(xs): return None
    x0 = max(0, xs.min() - pad); y0 = max(0, ys.min() - pad); x1 = min(W, xs.max() + 1 + pad); y1 = min(H, ys.max() + 1 + pad)
    x0 -= x0 % 2; y0 -= y0 % 2; w = (x1 - x0) // 2 * 2; h = (y1 - y0) // 2 * 2
    return (int(x0), int(y0), int(w), int(h)) if w >= 8 and h >= 8 else None


def main():
    ap = argparse.ArgumentParser(description="Xuất từng lớp (nền, graphic trong suốt, phụ đề, SFX, nhạc) cho Trình dựng")
    ap.add_argument("--du-an", required=True); ap.add_argument("--ke-hoach")
    ap.add_argument("--ra"); ap.add_argument("--bia", help="ảnh bìa (png/jpg) để đặt ở khung đầu")
    ap.add_argument("--thanh-pham", help="bản mp4 đã dựng (đưa vào thư viện dự án để so)")
    x = ap.parse_args()
    du_an = os.path.abspath(x.du_an); kh = x.ke_hoach or os.path.join(du_an, "ke-hoach.json")
    k = dung.KeHoach(du_an, kh); tam = os.path.join(du_an, "tam")
    if not os.path.exists(os.path.join(tam, "nen.mov")):
        sys.exit("Chưa dựng: chạy dung.py cho dự án này trước, rồi mới xuất lớp.")
    ra = os.path.abspath(x.ra or os.path.join(du_an, "lop")); os.makedirs(ra, exist_ok=True)
    W, H, FPS = k.W, k.H, k.fps
    td = dung.TrinhDung(k, tam)
    lop_g = [g for g in td.gr if td.la_lop(g) and g["tu_out"] < k.tong - 0.05]
    print(f"1/4 Nền (không graphic lớp phủ, không phụ đề): {k.so_khung} khung…", flush=True)
    td.bo_lop = True
    nen_v = os.path.join(tam, "lop_nen.mp4")
    enc = subprocess.Popen([ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
                           + tham_so_video(18) + [nen_v], stdin=subprocess.PIPE)
    nguon = dung.nguon_khung(k, tam, 0); bc_t, mz_t = {}, {}
    for i in range(k.so_khung):
        enc.stdin.write(td.khung(i, next(nguon)).tobytes())
        if i % 100 == 0: print(f"   khung {i}/{k.so_khung}", flush=True)
    enc.stdin.close(); enc.wait()
    print("2/4 Âm thanh: giọng, nhạc, từng tiếng SFX…", flush=True)
    dung.tron_am(k, td, tam, tach=True)
    giong = os.path.join(tam, "giong.wav")
    dung.chay([ffmpeg(), "-v", "error", "-y", "-i", nen_v, "-i", giong, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k",
               "-movflags", "+faststart", "-shortest", os.path.join(ra, "nen.mp4")])
    os.remove(nen_v)
    if os.path.exists(os.path.join(tam, "nhac.wav")): shutil.copyfile(os.path.join(tam, "nhac.wav"), os.path.join(ra, "nhac.wav"))
    sfx = doc_json(os.path.join(tam, "sfx.json")) if os.path.exists(os.path.join(tam, "sfx.json")) else {"ds": [], "he_so": 1}
    os.makedirs(os.path.join(ra, "sfx"), exist_ok=True); ds_sfx = []
    for e in sfx["ds"]:
        ten = os.path.basename(e["tep"]); dich = os.path.join(ra, "sfx", ten)
        if not os.path.exists(dich): shutil.copyfile(e["tep"], dich)
        ds_sfx.append({"tep": "sfx/" + ten, "t": e["t"], "cat": e["cat"], "dai": e["dai"], "am": round(min(1.0, e["gain"] * sfx["he_so"]), 3)})

    print(f"3/4 {len(lop_g)} graphic thành lớp trong suốt…", flush=True)
    td.bo_lop = False; lop = []
    for g in lop_g:
        a, b = g["tu_out"], min(g["den_out"], k.tong)
        f0, f1 = int(a * FPS), max(int(a * FPS) + 1, int(b * FPS))
        def ve(i):
            t = i / FPS; im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            td.ve_1(im, g, t, td.bo_cuc(t), td.mat_sau_zoom(td.zoom(t))); return np.asarray(im)
        al_max = np.zeros((H, W), np.uint8)  # lượt 1: đo khung bao (thưa), lượt 2: vẽ lại và cắt — không giữ cả đoạn trong bộ nhớ
        buoc = 1 if f1 - f0 <= 90 else 2
        for i in list(range(f0, f1, buoc)) + [f1 - 1]: np.maximum(al_max, ve(i)[..., 3], out=al_max)
        kb = khung_bao(al_max, W, H, pad=20)
        if not kb: continue
        x0, y0, w, h = kb; ten = f"lop_{g['id']:02d}.webm"
        enc = subprocess.Popen([ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-",
                                "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-b:v", "0", "-crf", "28", "-deadline", "good", "-cpu-used", "5",
                                "-row-mt", "1", "-auto-alt-ref", "0", "-an", os.path.join(ra, ten)], stdin=subprocess.PIPE)
        for i in range(f0, f1): enc.stdin.write(np.ascontiguousarray(ve(i)[y0:y0 + h, x0:x0 + w]).tobytes())
        enc.stdin.close(); enc.wait()
        lop.append({"tep": ten, "t": round(f0 / FPS, 3), "dai": round((f1 - f0) / FPS, 3), "x": round((x0 + w / 2) / W, 4), "y": round((y0 + h / 2) / H, 4),
                    "rong": round(w / W, 4), "w": w, "h": h, "loai": g["mau"], "ten": " ".join(str(v) for v in g["nd"].values() if isinstance(v, str))[:60],
                    "vao": g["vao_k"]})
        print(f"   lớp {ten} {g['mau']} {w}x{h} {lop[-1]['dai']}s", flush=True)

    print("4/4 Phụ đề + mô tả lop.json…", flush=True)
    pd = td.pd; y_pd = (pd.get("y") or (1455 if k.doc else 950)) / H
    phu_de = [{"bd": round(st, 3), "dai": round(en - st, 3), "y": round((td.y_pd(st + 0.01) or y_pd * H) / H, 4),
               "tu": [{"w": w, "a": round(bt - st, 3), "b": round((g[j + 1][0] if j + 1 < len(g) else en) - st, 3)} for j, (bt, w) in enumerate(g)]}
              for st, en, g in td.phu_de]
    pc = k.pc
    bia = None
    if x.bia and os.path.exists(x.bia):
        bia = "bia" + os.path.splitext(x.bia)[1].lower(); shutil.copyfile(x.bia, os.path.join(ra, bia))
    tp = None
    if x.thanh_pham and os.path.exists(x.thanh_pham):
        tp = "thanh-pham.mp4"; shutil.copyfile(x.thanh_pham, os.path.join(ra, tp))
    ghi_json(os.path.join(ra, "lop.json"), {
        "khung": [W, H], "fps": FPS, "dai": round(k.tong, 3), "nen": "nen.mp4", "lop": lop, "phu_de": phu_de, "sfx": ds_sfx,
        "nhac": "nhac.wav" if os.path.exists(os.path.join(ra, "nhac.wav")) else "", "bia": bia, "thanh_pham": tp,
        "phong_cach": pc.d.get("ten") or k.kh.get("phong_cach"),
        "kieu_chu": {"font": os.path.splitext(os.path.basename(pc.d.get("font_dam", "BeVietnamPro-Black")))[0], "mau_nhan": pc.d.get("mau_chinh"),
                     "mau_chu_nhan": pc.d.get("mau_chu_nhan"), "kieu": pd.get("kieu", "hop"), "co": pd.get("co", 72)}})
    print(f"XONG LỚP: {ra} — nền + {len(lop)} graphic + {len(phu_de)} dòng phụ đề + {len(ds_sfx)} SFX" + (" + nhạc" if os.path.exists(os.path.join(ra, 'nhac.wav')) else ""))


if __name__ == "__main__":
    main()
