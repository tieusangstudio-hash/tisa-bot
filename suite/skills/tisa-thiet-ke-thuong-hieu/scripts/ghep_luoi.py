#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Ghép nhiều ảnh phương án thành 1 tờ có đánh số để khách chọn nhanh.

  python scripts/ghep_luoi.py <ảnh1> <ảnh2> ... --ra <tờ.png> [--tieu-de "Phương án logo"] [--nhan "Mái nhà 3T" "Khung cửa" ...] [--de-xuat 2]

--de-xuat N: đánh dấu ✅ Đề xuất trên phương án số N.
"""
from __future__ import annotations

import argparse
import html
import math
from pathlib import Path

from _chung import font_google_url, xuat_html


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("anh", nargs="+")
    ap.add_argument("--ra", required=True)
    ap.add_argument("--tieu-de", default="Các phương án")
    ap.add_argument("--nhan", nargs="*", default=[])
    ap.add_argument("--de-xuat", type=int, default=0)
    ap.add_argument("--nen-o", default="#FFFFFF", help="màu nền từng ô")
    a = ap.parse_args()
    n = len(a.anh)
    cot = 2 if n <= 4 else 3
    hang = math.ceil(n / cot)
    W = 1920
    o_w = (W - 80 - (cot - 1) * 30) // cot
    o_h = int(o_w * .82)
    H = 150 + hang * (o_h + 30) + 40
    o = []
    for i, p in enumerate(a.anh, 1):
        nhan = html.escape(a.nhan[i - 1]) if i - 1 < len(a.nhan) else ""
        dx = '<span class="dx">✅ Đề xuất</span>' if i == a.de_xuat else ""
        o.append(f'<div class="o{" chon" if i == a.de_xuat else ""}"><div class="so">{i}</div>{dx}'
                 f'<img src="{Path(p).resolve().as_uri()}"><div class="nhan">{nhan}</div></div>')
    trang = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>@import url("{font_google_url(["Be Vietnam Pro"])}");
*{{margin:0;box-sizing:border-box}}body{{width:{W}px;height:{H}px;background:#F1EFEA;font-family:"Be Vietnam Pro";padding:40px}}
h1{{font-size:46px;margin-bottom:34px;color:#1b1b1b}}.luoi{{display:grid;grid-template-columns:repeat({cot},1fr);gap:30px}}
.o{{height:{o_h}px;background:{a.nen_o};border-radius:22px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 2px 8px #0001}}
.o.chon{{outline:6px solid #22a06b}}.o img{{max-width:86%;max-height:78%;object-fit:contain}}
.so{{position:absolute;left:20px;top:18px;width:60px;height:60px;border-radius:50%;background:#1b1b1b;color:#fff;font-size:32px;font-weight:700;display:flex;align-items:center;justify-content:center}}
.dx{{position:absolute;right:18px;top:20px;background:#22a06b;color:#fff;font-weight:700;font-size:24px;padding:8px 18px;border-radius:30px}}
.nhan{{position:absolute;bottom:16px;left:0;right:0;text-align:center;font-size:26px;color:#333}}</style></head>
<body><h1>{html.escape(a.tieu_de)}</h1><div class="luoi">{"".join(o)}</div></body></html>'''
    ra = Path(a.ra)
    ra.parent.mkdir(parents=True, exist_ok=True)
    h = ra.with_suffix(".tmp.html")
    h.write_text(trang, encoding="utf-8")
    xuat_html(h, ra, W, H)
    h.unlink()
    print(f"Đã lưu {ra}")


if __name__ == "__main__":
    main()
