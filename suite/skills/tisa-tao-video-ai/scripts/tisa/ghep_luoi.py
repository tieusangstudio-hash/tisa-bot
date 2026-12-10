#!/usr/bin/env python3
"""Ghép nhiều ảnh thành một tờ có số thứ tự (để học viên chọn nhanh: 5 mẫu KOL, ảnh khung đầu các cảnh).

  ghep_luoi.py assets/kol-mau/kol-*.png -o assets/kol-mau/5-mau.jpg --ten "Linh,Vy,Hà,Thảo,Mai"
  ghep_luoi.py assets/C*.png -o kiem/khung-dau.jpg --cot 4

Cần Pillow (python3 -m pip install pillow). Không có Pillow thì dùng ffmpeg (không ghi tên, chỉ ghép).
"""
import argparse
import shutil
import subprocess
import sys
from pathlib import Path


def bang_pillow(anh, o, cot, ten, cao):
    from PIL import Image, ImageDraw, ImageFont
    hinh = [Image.open(p).convert("RGB") for p in anh]
    hinh = [h.resize((int(h.width * cao / h.height), cao)) for h in hinh]
    rong = max(h.width for h in hinh)
    hang = (len(hinh) + cot - 1) // cot
    le, chu_cao = 16, 64
    to = Image.new("RGB", (cot * rong + (cot + 1) * le, hang * (cao + chu_cao) + (hang + 1) * le), "white")
    ve = ImageDraw.Draw(to)
    font = None
    for f in ["/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/Library/Fonts/Arial Unicode.ttf",
              "C:/Windows/Fonts/arialbd.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]:
        if Path(f).exists():
            font = ImageFont.truetype(f, 40)
            break
    font = font or ImageFont.load_default()
    for i, h in enumerate(hinh):
        x = le + (i % cot) * (rong + le)
        y = le + (i // cot) * (cao + chu_cao + le)
        to.paste(h, (x + (rong - h.width) // 2, y))
        nhan = "%d" % (i + 1) + ((" · " + ten[i]) if i < len(ten) else "")
        ve.text((x + 8, y + cao + 10), nhan, fill="black", font=font)
    Path(o).parent.mkdir(parents=True, exist_ok=True)
    to.save(o, quality=90)


def bang_ffmpeg(anh, o, cot, cao):
    if not shutil.which("ffmpeg"):
        sys.exit("Cần Pillow hoặc ffmpeg.")
    vao = []
    for p in anh:
        vao += ["-i", str(p)]
    loc = "".join("[%d:v]scale=-2:%d,pad=iw+16:ih+16:8:8:white[a%d];" % (i, cao, i) for i in range(len(anh)))
    vi_tri = "|".join("%s_%s" % ("+".join(["w0"] * (i % cot)) or "0", "+".join(["h0"] * (i // cot)) or "0")
                      for i in range(len(anh)))
    loc += "".join("[a%d]" % i for i in range(len(anh))) + "xstack=inputs=%d:layout=%s:fill=white" % (len(anh), vi_tri)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error"] + vao + ["-filter_complex", loc, "-frames:v", "1", o], check=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("anh", nargs="+")
    ap.add_argument("-o", required=True)
    ap.add_argument("--cot", type=int, default=5)
    ap.add_argument("--ten", default="", help="tên cách nhau bằng dấu phẩy")
    ap.add_argument("--cao", type=int, default=640)
    a = ap.parse_args()
    anh = sorted(Path(p) for p in a.anh)
    if len(anh) < 2:
        sys.exit("Cần ít nhất 2 ảnh.")
    cot = min(a.cot, len(anh))
    try:
        bang_pillow(anh, a.o, cot, [t.strip() for t in a.ten.split(",") if t.strip()], a.cao)
    except ImportError:
        bang_ffmpeg(anh, a.o, cot, a.cao)
    print("XONG:", a.o)


if __name__ == "__main__":
    main()
