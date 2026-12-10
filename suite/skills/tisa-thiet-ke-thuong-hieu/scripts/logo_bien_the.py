#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Từ 1 ảnh logo (AI vẽ trên nền trơn) ra bộ tệp dùng được: nền trong suốt, bản đen, trắng, 1 màu (giữ chi tiết), bản đặc, xám,
các cỡ, ảnh đại diện vuông, SVG (nếu có vtracer) và bảng màu trích từ logo.

  python scripts/logo_bien_the.py logo-chon.png --ra <thư mục>/03-logo/bo-logo
  python scripts/logo_bien_the.py logo-chon.png --ra ... --mau-1 "#8C1C13"     # bản 1 màu theo màu thương hiệu
  python scripts/logo_bien_the.py --cai-vtracer                                # cài vtracer (đổi logo sang SVG) một lần

Cần Pillow (Python của TISA BOT đã có). Nền được tách theo vùng nối với mép ảnh, nên phần trắng NẰM TRONG
logo (ví dụ lòng chữ O trắng có viền khép kín) vẫn giữ nguyên.
"""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

from _chung import can_pillow, in_ra

THU_MUC_PY = Path.home() / ".tisa-thiet-ke" / "py"
if THU_MUC_PY.is_dir():
    sys.path.insert(0, str(THU_MUC_PY))


def cai_vtracer():
    THU_MUC_PY.mkdir(parents=True, exist_ok=True)
    r = subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "--target", str(THU_MUC_PY), "vtracer"])
    in_ra("Đã cài vtracer." if r.returncode == 0 else "Cài vtracer không được (xem lỗi bên trên). Vẫn dùng được PNG.")


def _px(im):
    f = getattr(im, "get_flattened_data", None)
    return list(f() if f else im.getdata())


def _mau_nen(im):
    w, h = im.size
    diem = [im.getpixel((x, y))[:3] for x, y in ((2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3),
                                                   (w // 2, 2), (w // 2, h - 3), (2, h // 2), (w - 3, h // 2))]
    return tuple(sorted(c[i] for c in diem)[len(diem) // 2] for i in range(3))


def tach_nen(im, nguong=38, mem=70):
    """Trả ảnh RGBA đã bỏ nền nối với mép. nguong: khoảng cách màu coi là nền; mem: vùng viền mềm."""
    from PIL import Image, ImageDraw, ImageFilter
    im = im.convert("RGBA")
    if im.getextrema()[3][0] < 250:   # đã có vùng trong suốt sẵn: giữ nguyên
        return im, None
    nen = _mau_nen(im)
    w, h = im.size
    px = _px(im)
    kc = [abs(r - nen[0]) + abs(g - nen[1]) + abs(b - nen[2]) for r, g, b, _ in px]
    # mặt nạ "giống nền", rồi tô loang từ mép để chỉ lấy vùng nền nối ra ngoài
    giong = Image.new("L", (w, h))
    giong.putdata([255 if d <= nguong else 0 for d in kc])
    vung = giong.copy()
    for x in range(0, w, max(1, w // 64)):
        for y in (0, h - 1):
            if vung.getpixel((x, y)) == 255:
                ImageDraw.floodfill(vung, (x, y), 128)
    for y in range(0, h, max(1, h // 64)):
        for x in (0, w - 1):
            if vung.getpixel((x, y)) == 255:
                ImageDraw.floodfill(vung, (x, y), 128)
    la_nen = vung.point(lambda v: 255 if v == 128 else 0)
    vien = la_nen.filter(ImageFilter.MaxFilter(5))
    ln, vn = _px(la_nen), _px(vien)
    ra = []
    for i, (r, g, b, a) in enumerate(px):
        if ln[i]:
            ra.append((r, g, b, 0))
        elif vn[i] and kc[i] < nguong + mem:
            al = max(0.0, min(1.0, (kc[i] - nguong) / mem))
            if al <= 0.02:
                ra.append((r, g, b, 0))
                continue
            # bỏ phần màu nền lẫn vào viền (khử quầng trắng)
            rr = [int(max(0, min(255, (c - (1 - al) * n) / al))) for c, n in zip((r, g, b), nen)]
            ra.append((*rr, int(al * 255)))
        else:
            ra.append((r, g, b, 255))
    out = Image.new("RGBA", (w, h))
    out.putdata(ra)
    return out, nen


def cat_sat(im, le=0.06):
    from PIL import Image
    bbox = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bbox:
        return im
    im = im.crop(bbox)
    w, h = im.size
    p = int(max(w, h) * le)
    nen = Image.new("RGBA", (w + 2 * p, h + 2 * p), (0, 0, 0, 0))
    nen.paste(im, (p, p))
    return nen


def to_mau(im, mau):
    from PIL import Image
    r, g, b = (int(mau.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))
    dac = Image.new("RGBA", im.size, (r, g, b, 255))
    dac.putalpha(im.getchannel("A"))
    return dac


def mot_mau_2_tong(im, mau, nhat=0.55):
    """Bản 1 màu GIỮ CHI TIẾT: phần tối của logo = màu đặc, phần sáng = cùng màu nhưng nhạt (độ trong `nhat`).
    Hợp cho màn hình, bài đăng. In 1 màu mực (khắc, thêu, dập) thì dùng bản 'dac'."""
    from PIL import Image, ImageOps
    g = ImageOps.grayscale(im.convert("RGB"))
    a = im.getchannel("A")
    hist = [0] * 256
    for v, al in zip(_px(g), _px(a)):
        if al > 200:
            hist[v] += 1
    # ngưỡng Otsu
    tong, s_all = sum(hist), sum(i * h for i, h in enumerate(hist))
    w0 = s0 = 0
    best, nguong = -1, 128
    for t in range(256):
        w0 += hist[t]
        if w0 == 0 or w0 == tong:
            continue
        s0 += t * hist[t]
        m0, m1 = s0 / w0, (s_all - s0) / (tong - w0)
        v = w0 * (tong - w0) * (m0 - m1) ** 2
        if v > best:
            best, nguong = v, t
    lop = g.point(lambda v: 255 if v <= nguong else int(255 * nhat))
    r, gg, b = (int(mau.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4))
    out = Image.new("RGBA", im.size, (r, gg, b, 255))
    from PIL import ImageChops
    out.putalpha(ImageChops.multiply(a, lop))
    return out


def xam(im):
    from PIL import ImageOps
    g = ImageOps.grayscale(im.convert("RGB")).convert("RGBA")
    g.putalpha(im.getchannel("A"))
    return g


def trich_mau(im, so=6):
    """Màu chủ đạo của phần logo (bỏ vùng trong suốt), xếp theo diện tích."""
    from PIL import Image
    nho = im.copy()
    nho.thumbnail((256, 256))
    dl = [p[:3] for p in _px(nho) if p[3] > 200]
    if not dl:
        return []
    tam = Image.new("RGB", (len(dl), 1))
    tam.putdata(dl)
    q = tam.quantize(colors=so, method=Image.Quantize.MEDIANCUT)
    bang = q.getpalette()[: so * 3]
    dem = sorted(q.getcolors(), reverse=True)
    tong = sum(n for n, _ in dem)
    kq = []
    for n, i in dem:
        r, g, b = bang[i * 3: i * 3 + 3]
        if n / tong < 0.02:
            continue
        kq.append({"hex": f"#{r:02X}{g:02X}{b:02X}", "ti_le": round(n / tong, 3)})
    return kq


def vuong(im, canh, nen=None, le=0.16):
    from PIL import Image
    o = Image.new("RGBA", (canh, canh), nen or (0, 0, 0, 0))
    t = im.copy()
    t.thumbnail((int(canh * (1 - 2 * le)), int(canh * (1 - 2 * le))), Image.LANCZOS)
    o.alpha_composite(t, ((canh - t.width) // 2, (canh - t.height) // 2))
    return o


def svg(png_vao: Path, svg_ra: Path, mau=True, so_mau=None) -> bool:
    try:
        import vtracer
    except ImportError:
        return False
    try:
        if hasattr(vtracer, "Config"):          # vtracer >= 1.0
            cfg = vtracer.Config(clustering="color-cluster" if mau else "bw", hierarchical="stacked", mode="spline",
                                 filter_speckle=8, color_precision=7, layer_difference=24, corner_threshold=60,
                                 length_threshold=4.0, splice_threshold=45, path_precision=3,
                                 max_colors=so_mau if (mau and so_mau) else None)
            cfg.convert_file(str(png_vao), str(svg_ra))
        else:                                    # bản cũ
            vtracer.convert_image_to_svg_py(str(png_vao), str(svg_ra), colormode="color" if mau else "binary",
                                            hierarchical="stacked", mode="spline", filter_speckle=8,
                                            color_precision=7, layer_difference=24, corner_threshold=60,
                                            length_threshold=4.0, max_iterations=10, splice_threshold=45, path_precision=3)
        return svg_ra.exists()
    except Exception as e:  # noqa: BLE001
        in_ra(f"  (vtracer lỗi: {e})")
        return False


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("anh", nargs="?")
    ap.add_argument("--ra", help="thư mục ra (mặc định: cạnh ảnh, thư mục bo-logo)")
    ap.add_argument("--mau-1", help="màu cho bản 1 màu, ví dụ #8C1C13 (mặc định: màu chủ đạo của logo)")
    ap.add_argument("--mau-toi", default="#111111", help="màu bản tối (mặc định #111111)")
    ap.add_argument("--ban-mot-mau", help="ảnh bản 1 màu của chính logo này (nhờ AI vẽ lại 1 màu đen trên nền trắng) để làm bản đen/trắng đẹp nhất")
    ap.add_argument("--nguong", type=int, default=38, help="độ nhạy tách nền (tăng nếu còn sót nền)")
    ap.add_argument("--cai-vtracer", action="store_true")
    a = ap.parse_args()
    if a.cai_vtracer:
        cai_vtracer()
        return
    if not a.anh:
        ap.error("cần đường dẫn ảnh logo")
    can_pillow()
    from PIL import Image
    vao = Path(a.anh)
    ra = Path(a.ra) if a.ra else vao.parent / "bo-logo"
    ra.mkdir(parents=True, exist_ok=True)
    goc = Image.open(vao)
    tach, nen = tach_nen(goc, a.nguong)
    logo = cat_sat(tach)
    if max(logo.size) < 1600:   # phóng lên để in ấn và SVG mượt hơn
        k = 2000 / max(logo.size)
        logo = logo.resize((int(logo.width * k), int(logo.height * k)), Image.LANCZOS)
    mau = trich_mau(logo)
    mau1 = a.mau_1 or next((m["hex"] for m in mau if sum(int(m["hex"][i:i + 2], 16) for i in (1, 3, 5)) < 600), "#111111")

    tep = {}
    def luu(ten, im):
        p = ra / ten
        im.save(p, optimize=True)
        tep[ten] = str(p)

    luu("logo-mau-trong-suot.png", logo)
    mm = Image.open(a.ban_mot_mau).convert("RGBA") if a.ban_mot_mau else None
    if mm is not None:   # bản 1 màu do AI vẽ riêng (khuyên dùng): tách nền rồi tô màu
        mm = cat_sat(tach_nen(mm, a.nguong)[0])
        mm = mm.resize(logo.size, Image.LANCZOS) if abs(mm.width / mm.height - logo.width / logo.height) < .05 else mm
        luu("logo-den.png", to_mau(mm, a.mau_toi))
        luu("logo-trang.png", to_mau(mm, "#FFFFFF"))
        luu("logo-1-mau.png", to_mau(mm, mau1))
    else:
        luu("logo-den.png", mot_mau_2_tong(logo, a.mau_toi))
        luu("logo-trang.png", mot_mau_2_tong(logo, "#FFFFFF", .6))
        luu("logo-1-mau.png", mot_mau_2_tong(logo, mau1))
    # bản đặc 1 mực (in khắc, thêu, dập): phần tối đặc, phần sáng khoét rỗng -> vẫn giữ chi tiết
    luu("logo-den-dac.png", mot_mau_2_tong(logo, a.mau_toi, 0))
    luu("logo-trang-dac.png", mot_mau_2_tong(logo, "#FFFFFF", 0))
    luu("logo-xam.png", xam(logo))
    for c in (512, 1024):
        t = logo.copy()
        t.thumbnail((c, c), Image.LANCZOS)
        luu(f"logo-{c}px.png", t)
    luu("bieu-tuong-vuong-1024.png", vuong(logo, 1024, (255, 255, 255, 255)))
    luu("favicon-32.png", vuong(logo, 32, (255, 255, 255, 255), 0.04))
    luu("icon-180.png", vuong(logo, 180, (255, 255, 255, 255), 0.1))
    co_svg = svg(ra / "logo-mau-trong-suot.png", ra / "logo.svg", True, so_mau=max(2, min(8, len(mau) + 1)))
    if co_svg:
        tep["logo.svg"] = str(ra / "logo.svg")
        if svg(ra / "logo-den-dac.png", ra / "logo-den.svg", False):
            tep["logo-den.svg"] = str(ra / "logo-den.svg")
    thong_tin = {"anh_goc": str(vao), "mau_nen_da_tach": ("#%02X%02X%02X" % nen) if nen else None,
                 "mau_trich_tu_logo": mau, "mau_ban_1_mau": mau1, "tep": tep,
                 "svg": co_svg}
    (ra / "bo-logo.json").write_text(json.dumps(thong_tin, ensure_ascii=False, indent=2), encoding="utf-8")
    in_ra(f"Xong {len(tep)} tệp ở {ra}")
    in_ra("Màu trích từ logo: " + ", ".join(f"{m['hex']} ({int(m['ti_le'] * 100)}%)" for m in mau))
    if not co_svg:
        in_ra("Chưa có SVG: chạy  python scripts/logo_bien_the.py --cai-vtracer  rồi chạy lại (cần mạng).")
    in_ra("Kiểm tra bằng mắt: mở logo-mau-trong-suot.png xem còn sót nền hay mất chi tiết không; còn sót thì tăng --nguong.")


if __name__ == "__main__":
    main()
