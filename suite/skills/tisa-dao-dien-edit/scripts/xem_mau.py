#!/usr/bin/env python3
"""Vẽ bảng xem trước mọi mẫu graphic theo một phong cách -> 1 ảnh JPG.
  python xem_mau.py --ra thu-vien-do-hoa.jpg [--phong-cach phong-cach.json] [--nen anh.jpg]
"""
import argparse, os, sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import PhongCach, font  # noqa: E402
from do_hoa import MAU, ve_nen  # noqa: E402

a = argparse.ArgumentParser()
a.add_argument("--ra", required=True); a.add_argument("--phong-cach"); a.add_argument("--nen")
a.add_argument("--cot", type=int, default=5)
x = a.parse_args()
pc = PhongCach(x.phong_cach)
TW, TH = 520, 470
ten = list(MAU.keys()) + ["nen:soc", "nen:luoi", "nen:chuyen-mau", "nen:cham"]
hang = (len(ten) + x.cot - 1) // x.cot
bang = Image.new("RGB", (x.cot * TW, hang * TH), (40, 40, 44))
nen_anh = Image.open(x.nen).convert("RGB") if x.nen else None
for i, k in enumerate(ten):
    o = Image.new("RGBA", (TW, TH), (95, 95, 100, 255))
    if nen_anh:
        n = nen_anh.copy(); n.thumbnail((TW, TH * 2)); o.paste(n.crop((0, (n.height - TH) // 3, TW, (n.height - TH) // 3 + TH)), (0, 0))
    if k.startswith("nen:"):
        o = ve_nen(k[4:], pc, TW, TH).convert("RGBA")
    else:
        sp = MAU[k]["ham"](dict(MAU[k]["vi_du"]), pc, 99.0, 1.0)
        sc = min((TW - 30) / sp.width, (TH - 70) / sp.height, 1.0)
        sp = sp.resize((max(1, int(sp.width * sc)), max(1, int(sp.height * sc))), Image.LANCZOS)
        o.alpha_composite(sp, ((TW - sp.width) // 2, 55 + (TH - 55 - sp.height) // 2))
    d = ImageDraw.Draw(o)
    d.rectangle((0, 0, TW, 46), fill=(0, 0, 0, 200))
    d.text((12, 23), f"{i + 1}. {k}" + ("  (sau người)" if not k.startswith("nen:") and MAU[k]["sau_nguoi"] else ""), font=font(pc, "vua", 26), fill=(255, 255, 255), anchor="lm")
    bang.paste(o.convert("RGB"), ((i % x.cot) * TW, (i // x.cot) * TH))
bang.save(x.ra, quality=88)
print("ok", x.ra, len(ten), "mẫu")
