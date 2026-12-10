#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kho mẫu đẹp: dựng 12 phong cách cho một ấn phẩm, ghép thành 1 bảng đánh số để khách chọn "mẫu số mấy",
rồi xuất bản nét theo mẫu đã chọn. Mẫu nào cũng dùng đúng màu, font, logo trong thuong-hieu.json.

  python scripts/mau.py --danh-sach                                  # 12 phong cách + hợp ngành nào
  python scripts/mau.py <dự án> bai-dang                             # bảng chọn 12 mẫu bài đăng (09-mau-chon/)
  python scripts/mau.py <dự án> bia-facebook --phong-cach 2,3,7      # chỉ vài phong cách
  python scripts/mau.py <dự án> --bo 2                               # xem phong cách số 2 trên mọi khổ (cả bộ)
  python scripts/mau.py <dự án> bai-dang --chon 2                    # chốt mẫu 2: xuất bản nét + ghi vào thuong-hieu.json
  python scripts/mau.py <dự án> tat-ca --chon 2                      # đồng bộ cả bộ theo mẫu 2

Ấn phẩm: bai-dang (1080x1350), vuong (1080x1080), story (1080x1920), bia-facebook (1640x624), youtube-thumbnail (1280x720),
         bia-zalo (1500x844), banner-web (1920x640), poster (A3 in), to-roi (A5 in), namecard (96x61 mm, 2 mặt)

Chữ mặc định lấy từ thuong-hieu.json (slogan, nganh_ten, tom_tat.loi_hua, lien_he). Đổi chữ cho mẫu: mục "noi_dung" > "mau"
{"nhan","tieu_de","phu","cta","lien","anh","vi_tri"} (chung) hoặc "noi_dung" > "mau" > "<ấn phẩm>" > {...} (riêng),
hoặc truyền --td --phu --nhan --cta --anh. --khong-anh: dựng mẫu không ảnh.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import mau_dep as MD
from _chung import in_ra, xuat_html
from _thuong_hieu import ThuongHieu, trang

DIR = Path(__file__).resolve().parent
PX = 96 / 25.4

# ấn phẩm: (rộng, cao, vùng chữ hoặc None, thư mục xuất bản chính thức, mm in hoặc None, tên đọc)
KHO = {
    "bai-dang": (1080, 1350, None, "07-bai-dang/theo-mau", None, "Bài đăng dọc 1080x1350"),
    "vuong": (1080, 1080, None, "07-bai-dang/theo-mau", None, "Bài đăng vuông 1080x1080"),
    "story": (1080, 1920, (90, 250, 900, 1370), "07-bai-dang/theo-mau", None, "Story/Reels 1080x1920"),
    "bia-facebook": (1640, 624, (320, 112, 1000, 400), "05-mang-xa-hoi/theo-mau", None, "Bìa Facebook 1640x624"),
    "youtube-thumbnail": (1280, 720, None, "05-mang-xa-hoi/theo-mau", None, "Thumbnail YouTube 1280x720"),
    "bia-zalo": (1500, 844, None, "05-mang-xa-hoi/theo-mau", None, "Bìa Zalo 1500x844"),
    "banner-web": (1920, 640, None, "05-mang-xa-hoi/theo-mau", None, "Banner web 1920x640"),
    "poster": (round(297 * PX), round(420 * PX), None, "06-in-an/theo-mau", (297, 420), "Poster A3"),
    "to-roi": (round(148 * PX), round(210 * PX), None, "06-in-an/theo-mau", (148, 210), "Tờ rơi A5"),
    "namecard": (0, 0, None, "06-in-an/theo-mau", (96, 61), "Danh thiếp 90x55 (2 mặt)"),
}


def _hop(W, H, hop):
    if hop:
        return hop
    p = round(min(W, H) * .075)
    return (p, p, W - 2 * p, H - 2 * p)


def _render(th, html_than, ra: Path, W, H, scale=1):
    ra.parent.mkdir(parents=True, exist_ok=True)
    h = ra.with_name("." + ra.stem + ".html")
    h.write_text(trang(th.css_goc(), html_than, W, H), encoding="utf-8")
    xuat_html(h, ra, W, H, scale=scale)
    h.unlink()
    return ra


def _nguoi(th):
    return (th.d.get("lien_he", {}).get("nguoi") or [{"ten": "Họ và Tên", "chuc_vu": "Chức vụ"}])


def xem_thu(th, hm, slug, o, ra: Path, scale=1):
    """Ảnh xem thử 1 mẫu (namecard: 2 mặt cạnh nhau)."""
    if hm == "namecard":
        t, s = MD.namecard(th, slug, _nguoi(th)[0])
        mat = lambda x: f'<section style="width:96mm;height:61mm;position:relative;overflow:hidden;box-shadow:0 1.5mm 4mm #0004;flex:none">{x}</section>'
        W, H = round(216 * PX), round(81 * PX)
        than = f'<div style="width:{W}px;height:{H}px;background:#E9E6E0;display:flex;gap:8mm;align-items:center;justify-content:center">{mat(t)}{mat(s)}</div>'
        return _render(th, than, ra, W, H, scale=max(scale, 2))
    W, H, hop, *_ = KHO[hm]
    return _render(th, MD.khung(th, slug, W, H, _hop(W, H, hop), o), ra, W, H, scale)


def bang_chon(th, hm, ds_slug, o, ra_dir: Path, tieu_de=None, nhan_kieu="phong-cach"):
    anh, nhan = [], []
    for slug in ds_slug:
        i = MD.DS.index(slug) + 1
        p = xem_thu(th, hm, slug, o, ra_dir / f"{i:02d}-{slug}.png")
        anh.append(str(p))
        nhan.append(f"{i}. {MD.PHONG_CACH[slug][0]}")
        in_ra(f"  · mẫu {i} {MD.PHONG_CACH[slug][0]}")
    de_xuat = MD.goi_y(th)[0]
    dx = ds_slug.index(de_xuat) + 1 if de_xuat in ds_slug else 0
    bang = ra_dir.parent / f"bang-chon-{ra_dir.name}.png"
    subprocess.run([sys.executable, str(DIR / "ghep_luoi.py"), *anh, "--ra", str(bang), "--tieu-de",
                    tieu_de or f"{KHO[hm][5]} · chọn mẫu số mấy?", "--nhan", *nhan, "--de-xuat", str(dx), "--nen-o", "#E9E6E0"],
                   check=True, capture_output=True)
    return bang


def xuat_chinh_thuc(th, hm, slug, o):
    import dung
    dung.NET = 2
    W, H, hop, thu_muc, mm, _ = KHO[hm]
    css = th.css_goc()
    if hm == "namecard":
        ra = []
        for i, ng in enumerate(_nguoi(th)[:5], 1):
            t, s = MD.namecard(th, slug, ng)
            ten = f"namecard-{slug}" + (f"-{i}" if len(_nguoi(th)) > 1 else "")
            pdf, pngs = dung._xuat_in(th, thu_muc, ten, [t, s], 96, 61, css + "\n.mat{background:#fff}")
            ra += [pdf] + pngs
        return ra
    noi = MD.khung(th, slug, W, H, _hop(W, H, hop), o)
    if mm:
        pdf, pngs = dung._xuat_in(th, thu_muc, f"{hm}-{slug}", [noi], mm[0], mm[1], css)
        return [pdf] + pngs
    return [dung._xuat(th, thu_muc, f"{hm}-{slug}-{W}x{H}", trang(css, noi, W, H), W, H)]


def ghi_lua_chon(th, hm_ds, slug):
    p = th.goc / "thuong-hieu.json"
    d = json.loads(p.read_text(encoding="utf-8"))
    pc = d.setdefault("phong_cach", {})
    for hm in hm_ds:
        pc[hm] = slug
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("du_an", nargs="?")
    ap.add_argument("hang_muc", nargs="?", default="")
    ap.add_argument("--danh-sach", action="store_true")
    ap.add_argument("--phong-cach", default="", help="số hoặc tên, cách nhau dấu phẩy; mặc định cả 12")
    ap.add_argument("--chon", default="", help="số/tên mẫu đã chốt: xuất bản nét + ghi vào thuong-hieu.json")
    ap.add_argument("--bo", default="", help="xem 1 phong cách trên mọi ấn phẩm")
    ap.add_argument("--khong-anh", action="store_true")
    for k in ("td", "phu", "nhan", "cta", "anh"):
        ap.add_argument(f"--{k}")
    a = ap.parse_args()

    if a.danh_sach or not a.du_an:
        for i, (s, v) in enumerate(MD.PHONG_CACH.items(), 1):
            in_ra(f"{i:>2}. {v[0]:<22} [{s}]  {v[1]}. Hợp: {v[2]}")
        in_ra("\nẤn phẩm: " + ", ".join(KHO))
        return
    th = ThuongHieu(a.du_an)
    ghi_de = {"td": a.td, "phu": a.phu, "nhan": a.nhan, "cta": a.cta, "anh": a.anh}

    if a.bo:
        slug = MD.so_sang_slug(a.bo)
        o = MD.noi_dung(th, "", ghi_de)
        if a.khong_anh:
            o["anh"] = ""
        d = th.goc / "09-mau-chon" / f"bo-{slug}"
        anh, nhan = [], []
        for hm in KHO:
            oo = MD.noi_dung(th, hm, ghi_de)
            if a.khong_anh:
                oo["anh"] = ""
            anh.append(str(xem_thu(th, hm, slug, oo, d / f"{hm}.png")))
            nhan.append(KHO[hm][5])
            in_ra(f"  · {KHO[hm][5]}")
        bang = d.parent / f"bang-bo-{slug}.png"
        subprocess.run([sys.executable, str(DIR / "ghep_luoi.py"), *anh, "--ra", str(bang), "--tieu-de",
                        f"Mẫu {MD.DS.index(slug) + 1} · {MD.PHONG_CACH[slug][0]} trên cả bộ", "--nhan", *nhan, "--nen-o", "#E9E6E0"],
                       check=True, capture_output=True)
        in_ra(f"✓ {bang.relative_to(th.goc)}")
        return

    ds_hm = list(KHO) if a.hang_muc == "tat-ca" else [x for x in a.hang_muc.split(",") if x]
    sai = [x for x in ds_hm if x not in KHO]
    if not ds_hm or sai:
        raise SystemExit(f"Ấn phẩm không có: {', '.join(sai) or '(trống)'}. Có: {', '.join(KHO)}, tat-ca")

    if a.chon:
        slug = MD.so_sang_slug(a.chon)
        for hm in ds_hm:
            o = MD.noi_dung(th, hm, ghi_de)
            if a.khong_anh:
                o["anh"] = ""
            ra = xuat_chinh_thuc(th, hm, slug, o)
            in_ra(f"✓ {hm} · mẫu {MD.DS.index(slug) + 1} {MD.PHONG_CACH[slug][0]}: " + ", ".join(str(Path(p).relative_to(th.goc)) for p in ra))
        ghi_lua_chon(th, ds_hm, slug)
        return

    ds_slug = [MD.so_sang_slug(x) for x in a.phong_cach.split(",") if x.strip()] if a.phong_cach else MD.DS
    goi = MD.goi_y(th)
    in_ra("Gợi ý hợp ngành nhất: " + ", ".join(f"{MD.DS.index(s) + 1}. {MD.PHONG_CACH[s][0]}" for s in goi[:3]))
    for hm in ds_hm:
        o = MD.noi_dung(th, hm, ghi_de)
        if a.khong_anh:
            o["anh"] = ""
        in_ra(f"Đang dựng {KHO[hm][5]}...")
        bang = bang_chon(th, hm, ds_slug, o, th.goc / "09-mau-chon" / hm)
        in_ra(f"✓ {bang.relative_to(th.goc)}")


if __name__ == "__main__":
    main()
