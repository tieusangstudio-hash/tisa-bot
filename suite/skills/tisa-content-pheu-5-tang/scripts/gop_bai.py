#!/usr/bin/env python3
"""Gộp các bài trong thư mục 05-bai-viet thành 1 tệp tat-ca-bai.md (sắp theo STT).

Dùng:  python gop_bai.py <thư mục 05-bai-viet> [--ra <tệp.md>]
Mỗi bài: tiêu đề (STT, ngày, giờ, tầng, chân dung, định dạng) + phần bài đăng trong khối ```text```.
"""
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass


def doc(fp):
    txt = fp.read_text(encoding="utf-8")
    fm = {}
    if txt.startswith("---"):
        p = txt.split("---", 2)
        if len(p) >= 3:
            for d in p[1].splitlines():
                if ":" in d:
                    k, v = d.split(":", 1)
                    fm[k.strip()] = v.strip().strip('"\'')
            txt = p[2]
    m = re.search(r"```(?:text|txt)?\s*\n(.*?)```", txt, re.S)
    return fm, (m.group(1).strip("\n") if m else txt.strip())


def main():
    a = sys.argv[1:]
    if not a or a[0] in ("-h", "--help"):
        print(__doc__)
        return 0
    thu_muc = Path(a[0])
    ra = Path(a[a.index("--ra") + 1]) if "--ra" in a else thu_muc / "tat-ca-bai.md"
    tep = [x for x in thu_muc.glob("*.md") if not x.name.startswith(("tat-ca", "README", "_"))]

    def khoa(x):
        so = re.findall(r"\d+", x.stem)
        return int(so[0]) if so else 999
    tep.sort(key=khoa)
    phan = ["# Toàn bộ bài viết tháng này\n", f"Tổng {len(tep)} bài. Chép phần trong khung để đăng.\n"]
    for fp in tep:
        fm, bai = doc(fp)
        tieu = " · ".join(x for x in [
            f"Bài {fm.get('stt', khoa(fp))}", fm.get("ngay", ""), fm.get("gio", ""),
            f"Tầng {fm['tang']}" if fm.get("tang") else "", fm.get("chan-dung", ""), fm.get("dinh-dang", "")] if x)
        phan.append(f"\n## {tieu}\n\n```text\n{bai}\n```\n")
    ra.write_text("\n".join(phan), encoding="utf-8")
    print(f"Đã gộp {len(tep)} bài vào {ra}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
