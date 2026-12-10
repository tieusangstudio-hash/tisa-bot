#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Xuất một thiết kế HTML tự làm (theo skill claude-design) ra PNG nét hoặc PDF in.

  python scripts/xuat.py <thiết-kế.html> --rong 1080 --cao 1350 [--net 2] [--ra ra.png]
  python scripts/xuat.py <thiết-kế.html> --pdf --mm 96x61 [--ra ra.pdf]     # in ấn: HTML phải có @page{size:96mm 61mm;margin:0} (đã cộng tràn lề 3 mm mỗi bên)

HTML nên: <link rel="stylesheet" href="<dự án>/thuong-hieu.css"> (tạo bằng: dung.py <dự án> css),
body đúng kích thước khung, ảnh dùng đường dẫn tương đối, không chữ trong ảnh AI.
--net 2 (mặc định) = gấp 2 điểm ảnh: chữ và logo sắc hơn sau khi mạng xã hội nén.
"""
from __future__ import annotations

import argparse
from pathlib import Path

from _chung import xuat_html


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("html")
    ap.add_argument("--rong", type=int, default=1080)
    ap.add_argument("--cao", type=int, default=1350)
    ap.add_argument("--net", type=int, default=2)
    ap.add_argument("--trong-suot", action="store_true")
    ap.add_argument("--pdf", action="store_true")
    ap.add_argument("--mm", default="", help="khổ in, ví dụ 96x61 (đã gồm tràn lề)")
    ap.add_argument("--ra", default="")
    a = ap.parse_args()
    h = Path(a.html).resolve()
    if a.pdf:
        ra = Path(a.ra or h.with_suffix(".pdf"))
        if a.mm:
            w, hh = (float(x) for x in a.mm.lower().split("x"))
            a.rong, a.cao = round(w * 96 / 25.4), round(hh * 96 / 25.4)
        xuat_html(h, ra, a.rong, a.cao, pdf=True)
    else:
        ra = Path(a.ra or h.with_suffix(".png"))
        net = a.net if max(a.rong, a.cao) * a.net <= 4100 else 1
        xuat_html(h, ra, a.rong, a.cao, scale=net, trong_suot=a.trong_suot)
    print(f"Đã lưu {ra}")


if __name__ == "__main__":
    main()
