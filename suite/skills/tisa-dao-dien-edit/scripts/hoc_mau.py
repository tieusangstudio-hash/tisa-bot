#!/usr/bin/env python3
"""HỌC PHONG CÁCH từ video mẫu của người khác -> đóng gói thành skill phong cách mới dùng lại được.

Bước A – đo:   python hoc_mau.py do --vao mau.mp4 --ra DU_AN/mau
   Ra: phan-tich-mau.json (nhịp cắt, số cảnh, bảng màu, độ sáng, chuyển động, mật độ hiệu ứng âm thanh, tỉ lệ người trong khung)
       canh.jpg (khung giữa mỗi cảnh, có mốc) + moi-giay.jpg (mỗi giây 1 khung) + bang-mau.png
   -> AI MỞ CÁC ẢNH, soi: bố cục, kiểu chữ/phụ đề, kiểu graphic, chuyển cảnh, zoom, B-roll, khung tròn, nền… rồi viết
      phong-cach.json theo mẫu references/mau-phong-cach.json.
Bước B – đóng gói:  python hoc_mau.py dong-goi --phong-cach DU_AN/mau/phong-cach.json --ten ten-ngan --ra DU_AN/skill-moi
   Ra: thư mục tisa-phong-cach-<ten>/ (SKILL.md, phong-cach.json, xem-truoc.jpg, mau-goc.jpg) + file .zip để cài vào ChatGPT/Claude.

Chỉ học PHONG CÁCH (nhịp, bố cục, màu, kiểu chữ, cách dùng hiệu ứng). Không chép logo, hình, nhạc, chữ của video mẫu.
"""
import argparse, json, os, re, shutil, subprocess, sys, zipfile
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import SKILL, PhongCach, doc_am, doc_json, doc_khung, do_loudness, font, ghi_json, thong_tin  # noqa: E402


def kmeans(x, k=8, vong=12, seed=7):
    rng = np.random.default_rng(seed); c = x[rng.choice(len(x), k, replace=False)].astype(float)
    for _ in range(vong):
        d = ((x[:, None, :] - c[None]) ** 2).sum(-1); l = d.argmin(1)
        for i in range(k):
            if (l == i).any(): c[i] = x[l == i].mean(0)
    return c, np.bincount(l, minlength=k) / len(x)


def hex_(c): return "#%02X%02X%02X" % tuple(int(v) for v in c)


def do(a):
    os.makedirs(a.ra, exist_ok=True); info = thong_tin(a.vao); T = info["thoi_luong"]
    w = 72; h = int(w * info["cao"] / max(1, info["rong"]))
    nho = [f.astype(np.int16) for f in doc_khung(a.vao, w, h, fps=10)]
    diff = np.array([np.abs(nho[i] - nho[i - 1]).mean() for i in range(1, len(nho))]) if len(nho) > 1 else np.zeros(1)
    ng = max(18.0, float(diff.mean() + 3 * diff.std()))
    cat = [0.0] + [round((i + 1) / 10, 2) for i, d in enumerate(diff) if d > ng]
    gon = [cat[0]]
    for c in cat[1:]:
        if c - gon[-1] >= 0.3: gon.append(c)
    canh = [(gon[i], gon[i + 1] if i + 1 < len(gon) else T) for i in range(len(gon))]
    dai = np.array([b - a_ for a_, b in canh])
    # bảng màu từ khung lớn hơn
    px = []; anh_giay = []
    for f in doc_khung(a.vao, 180, int(180 * info["cao"] / max(1, info["rong"])), fps=1):
        anh_giay.append(Image.fromarray(f)); px.append(f.reshape(-1, 3)[::7])
    X = np.concatenate(px) if px else np.zeros((10, 3))
    c, ti_le = kmeans(X.astype(float), 8)
    thu_tu = np.argsort(-ti_le)
    hsv = lambda r: (max(r) - min(r)) / (max(r) + 1e-6)
    bang = [{"hex": hex_(c[i]), "ti_le": round(float(ti_le[i]), 3), "bao_hoa": round(float(hsv(c[i])), 2)} for i in thu_tu]
    noi_bat = [b for b in bang if b["bao_hoa"] > 0.45 and b["ti_le"] > 0.01]
    # âm thanh: mật độ đỉnh năng lượng (gợi ý hiệu ứng âm thanh / phách nhạc)
    am = doc_am(a.vao, sr=16000, kenh=1)
    mat_do = None
    if len(am) > 16000:
        fr = 512; n = len(am) // fr; e = np.sqrt((am[:n * fr].reshape(n, fr) ** 2).mean(1) + 1e-9)
        flux = np.maximum(0, np.diff(np.log(e))); thr = flux.mean() + 2.5 * flux.std()
        dinh = np.where((flux[1:-1] > thr) & (flux[1:-1] >= flux[:-2]) & (flux[1:-1] >= flux[2:]))[0]
        mat_do = round(len(dinh) / max(1, T) * 10, 1)
    # tỉ lệ người trong khung
    nguoi = None
    try:
        from tach_nen import TachNen, hop_mat
        tn = TachNen()
        if tn.cach != "khong":
            tl = []; vt = []
            for t in np.linspace(0.5, max(0.6, T - 0.5), 6):
                for f in doc_khung(a.vao, info["rong"], info["cao"], ss=float(t)):
                    m = tn.mat_na(f); tn.lam_lai(); tl.append(float((m > 0.5).mean())); b = hop_mat(m)
                    if b: vt.append([(b[0] + b[2]) / 2 / info["rong"], (b[1] + b[3]) / 2 / info["cao"], (b[3] - b[1]) / info["cao"]])
                    break
            nguoi = {"ti_le_nguoi_trong_khung": round(float(np.mean(tl)), 3),
                     "tam_mat_x_y_cao_mat": np.round(np.median(vt, 0), 3).tolist() if vt else None}
    except Exception as ex:
        nguoi = {"loi": str(ex)}
    kq = {"video": a.vao, "thong_tin": info, "am_luong": do_loudness(a.vao),
          "nhip": {"so_canh": len(canh), "do_dai_canh_tb": round(float(dai.mean()), 2), "do_dai_canh_trung_vi": round(float(np.median(dai)), 2),
                   "canh_moi_10_giay": round(len(canh) / max(1, T) * 10, 1), "moc_cat": gon[:200]},
          "chuyen_dong_tb": round(float(diff.mean()), 2),
          "do_sang_tb": round(float(X.mean()), 1),
          "bang_mau": bang, "mau_noi_bat": noi_bat,
          "mat_do_dinh_am_moi_10_giay": mat_do, "nguoi": nguoi}
    ghi_json(os.path.join(a.ra, "phan-tich-mau.json"), kq)
    # ảnh cảnh
    pc = PhongCach(); tw = 200; th = int(tw * info["cao"] / max(1, info["rong"]))
    ds = []
    for (x0, x1) in canh[:48]:
        for f in doc_khung(a.vao, tw, th, ss=(x0 + x1) / 2):
            ds.append(((x0 + x1) / 2, Image.fromarray(f))); break
    luoi(ds, tw, th, os.path.join(a.ra, "canh.jpg"), pc)
    luoi([(i, im.resize((tw, th))) for i, im in enumerate(anh_giay[:72])], tw, th, os.path.join(a.ra, "moi-giay.jpg"), pc)
    bm = Image.new("RGB", (100 * len(bang), 140), "white"); d = ImageDraw.Draw(bm)
    for i, b in enumerate(bang):
        d.rectangle((i * 100, 0, i * 100 + 98, 100), fill=b["hex"]); d.text((i * 100 + 4, 108), f"{b['hex']}\n{b['ti_le'] * 100:.0f}%", font=font(pc, "thuong", 14), fill=(0, 0, 0))
    bm.save(os.path.join(a.ra, "bang-mau.png"))
    print(json.dumps({k: v for k, v in kq.items() if k not in ("bang_mau",)}, ensure_ascii=False, indent=1)[:2500])
    print("Ảnh để soi:", os.path.join(a.ra, "canh.jpg"), os.path.join(a.ra, "moi-giay.jpg"), os.path.join(a.ra, "bang-mau.png"))


def luoi(ds, tw, th, p, pc, cot=8):
    if not ds: return
    hang = (len(ds) + cot - 1) // cot; L = Image.new("RGB", (cot * tw, hang * th)); d = ImageDraw.Draw(L)
    for i, (t, im) in enumerate(ds):
        x, y = (i % cot) * tw, (i // cot) * th; L.paste(im, (x, y))
        d.rectangle((x, y, x + 64, y + 22), fill=(0, 0, 0)); d.text((x + 4, y + 3), f"{t:.1f}s", font=font(pc, "vua", 16), fill=(255, 230, 0))
    L.save(p, quality=85)


MAU_SKILL = """---
name: tisa-phong-cach-{ten}
description: "Phong cách dựng video '{ten_dep}' học từ video mẫu: {mo_ta}. Dùng cùng skill tisa-dao-dien-edit khi người dùng muốn dựng video theo phong cách {ten_dep}. Từ khóa: phong cách {ten_dep}, edit giống mẫu {ten_dep}."
---

# Phong cách dựng: {ten_dep}

Đây là **gói phong cách**, không tự dựng được. Nó chạy cùng skill **tisa-dao-dien-edit** (lõi dựng, thư viện graphic, quy trình 7 bước).

**Nguồn:** học từ video mẫu `{nguon}` ngày {ngay}. Chỉ học nhịp, bố cục, màu, kiểu chữ, cách dùng hiệu ứng. Không dùng lại logo, hình, nhạc, chữ của video mẫu.

## Cách dùng
1. Chạy quy trình 7 bước của `tisa-dao-dien-edit` như bình thường.
2. Ở bước 3, lập bảng ý tưởng theo **Quy tắc phong cách** dưới đây.
3. Trong `ke-hoach.json`, đặt `"phong_cach": "<đường dẫn tới phong-cach.json của gói này>"` để màu, phông, phụ đề tự áp dụng.
4. Xem `xem-truoc.jpg` (thư viện graphic đã đổi sang màu phong cách này) và `mau-goc.jpg` (các cảnh của video mẫu) khi chọn mẫu graphic.

## Quy tắc phong cách
{quy_tac}

## Thông số (phong-cach.json)
- Màu: chính {mau_chinh} · tối {mau_toi} · sáng {mau_sang}
- Phông: tiêu đề {font_dam} · phụ đề/nội dung {font_vua}
- Phụ đề: kiểu `{pd_kieu}`, tối đa {pd_tu} chữ/hàng
- Nhịp: cảnh trung bình {canh_tb} giây · sự kiện hình mỗi {su_kien} giây
- Bố cục ưu tiên: {bo_cuc}
- Mẫu graphic ưu tiên: {do_hoa}
- Nhạc: nhóm `{nhac}` · Hiệu ứng âm thanh: {sfx}
- Bìa: mẫu `{bia}`

## Khác biệt so với video mẫu (do giới hạn lõi dựng)
{khac_biet}
"""


def dong_goi(a):
    pcj = doc_json(a.phong_cach); ten = re.sub(r"[^a-z0-9-]", "", a.ten.lower().replace(" ", "-"))
    goc = os.path.join(a.ra, f"tisa-phong-cach-{ten}"); os.makedirs(goc, exist_ok=True)
    shutil.copy(a.phong_cach, os.path.join(goc, "phong-cach.json"))
    thu = os.path.dirname(os.path.abspath(a.phong_cach))
    for f in ("canh.jpg",):
        if os.path.exists(os.path.join(thu, f)): shutil.copy(os.path.join(thu, f), os.path.join(goc, "mau-goc.jpg"))
    subprocess.run([sys.executable, os.path.join(SKILL, "scripts", "xem_mau.py"), "--ra", os.path.join(goc, "xem-truoc.jpg"), "--phong-cach", a.phong_cach],
                   capture_output=True)
    ms = pcj.get("mau_sac", pcj); pd = pcj.get("phu_de", {}); nh = pcj.get("nhip", {})
    from datetime import date
    md = MAU_SKILL.format(
        ten=ten, ten_dep=pcj.get("ten", ten), mo_ta=pcj.get("mo_ta", "")[:300].replace('"', "'"), nguon=pcj.get("nguon_mau", "?"),
        ngay=date.today().isoformat(), quy_tac="\n".join(f"{i + 1}. {q}" for i, q in enumerate(pcj.get("quy_tac", []))) or "(chưa ghi)",
        mau_chinh=ms.get("mau_chinh"), mau_toi=ms.get("mau_toi"), mau_sang=ms.get("mau_sang"),
        font_dam=pcj.get("font_dam", "Montserrat-Black.ttf"), font_vua=pcj.get("font_vua", "Montserrat-ExtraBold.ttf"),
        pd_kieu=pd.get("kieu", "hop"), pd_tu=pd.get("tu_toi_da", 4), canh_tb=nh.get("canh_tb_giay", "?"), su_kien=nh.get("su_kien_moi_giay", "3-5"),
        bo_cuc=", ".join(pcj.get("bo_cuc_uu_tien", [])), do_hoa=", ".join(pcj.get("mau_do_hoa_uu_tien", [])),
        nhac=pcj.get("nhac", {}).get("nhom", "kien-thuc"), sfx=pcj.get("sfx", {}).get("mo_ta", ""), bia=pcj.get("bia", {}).get("mau", "studio"),
        khac_biet="\n".join(f"- {k}" for k in pcj.get("khac_biet", [])) or "- (chưa ghi)")
    open(os.path.join(goc, "SKILL.md"), "w", encoding="utf-8").write(md)
    z = os.path.join(a.ra, f"tisa-phong-cach-{ten}.zip")
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for r, _, fs in os.walk(goc):
            for f in fs: zf.write(os.path.join(r, f), os.path.relpath(os.path.join(r, f), a.ra))
    print("Gói phong cách:", goc, "\nFile cài:", z)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="lenh", required=True)
    p1 = sp.add_parser("do"); p1.add_argument("--vao", required=True); p1.add_argument("--ra", required=True)
    p2 = sp.add_parser("dong-goi"); p2.add_argument("--phong-cach", required=True); p2.add_argument("--ten", required=True); p2.add_argument("--ra", required=True)
    a = ap.parse_args()
    do(a) if a.lenh == "do" else dong_goi(a)
