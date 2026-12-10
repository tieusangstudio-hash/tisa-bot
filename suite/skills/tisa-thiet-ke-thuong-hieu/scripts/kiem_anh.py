#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kiểm ảnh trước khi dùng: đủ điểm ảnh cho khổ cần không, có nét không, có dấu hiệu ảnh AI bị bệt không.

  python scripts/kiem_anh.py <ảnh...> [--kho doc|vuong|ngang|story|bia-facebook|youtube|a4|a5|a3|namecard|standee]

Kết quả: ✅ dùng được · ⚠️ dùng tạm (nêu lý do) · ❌ không nên dùng.
Thiếu điểm ảnh: tạo lại ở độ phân giải cao hơn (SnapGen --do-phan-giai 4K, ChatGPT quality high)
hoặc phóng to bằng công cụ upscale đã kết nối. Không tự phóng to ảnh người bằng cách kéo giãn.
"""
from __future__ import annotations

import argparse
import math
from pathlib import Path

CAN = {  # cạnh dài tối thiểu (px) để đẹp
    "doc": 1350, "vuong": 1080, "ngang": 1200, "story": 1920, "bia-facebook": 1640, "youtube": 2560,
    "a5": 2480, "a4": 3508, "a3": 4961, "namecard": 1134, "standee": 4000, "": 1080,
}


def do_net(im) -> float:
    """Độ nét: phương sai của ảnh lọc cạnh trên bản xám thu về 1024 px (ảnh mờ < 60, nét > 150)."""
    from PIL import ImageFilter, ImageStat
    g = im.convert("L")
    g.thumbnail((1024, 1024))
    e = g.filter(ImageFilter.Kernel((3, 3), [0, 1, 0, 1, -4, 1, 0, 1, 0], 1, 128))
    return ImageStat.Stat(e).var[0]


def do_bet(im) -> float:
    """Tỉ lệ ô 16x16 gần như phẳng (không có kết cấu). Ảnh AI 'nhựa' hay > 45%."""
    from PIL import ImageStat
    g = im.convert("L")
    g.thumbnail((512, 512))
    phang = tong = 0
    for y in range(0, g.height - 16, 16):
        for x in range(0, g.width - 16, 16):
            tong += 1
            if ImageStat.Stat(g.crop((x, y, x + 16, y + 16))).stddev[0] < 2.2:
                phang += 1
    return phang / max(1, tong)


def main():
    from PIL import Image
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("anh", nargs="+")
    ap.add_argument("--kho", default="")
    a = ap.parse_args()
    can = CAN.get(a.kho, 1080)
    for f in a.anh:
        im = Image.open(f)
        dai = max(im.size)
        net, bet = do_net(im), do_bet(im)
        loi, nhac = [], []
        if dai < can * .75:
            loi.append(f"quá nhỏ ({im.width}x{im.height}, cần cạnh dài ≥ {can})")
        elif dai < can:
            nhac.append(f"hơi nhỏ ({im.width}x{im.height}, nên ≥ {can})")
        if net < 40:
            loi.append(f"mờ (độ nét {net:.0f})")
        elif net < 90:
            nhac.append(f"hơi mềm (độ nét {net:.0f})")
        if bet > .55:
            nhac.append(f"nhiều mảng bệt {bet:.0%} (có thể là nền trơn; nếu là da người thì đang bị 'nhựa')")
        ky = "❌" if loi else ("⚠️" if nhac else "✅")
        print(f"{ky} {Path(f).name}: {im.width}x{im.height}, nét {net:.0f}, bệt {bet:.0%}" + (" · " + "; ".join(loi + nhac) if loi or nhac else ""))


if __name__ == "__main__":
    main()
