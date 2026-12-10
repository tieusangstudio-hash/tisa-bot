#!/usr/bin/env python3
"""Chuyển bảng markdown thành CSV mở được bằng Excel / Google Sheets (đúng dấu tiếng Việt).

Dùng:  python xuat_bang.py <tệp.md> [--ra <tệp.csv>] [--bang N]
Mặc định lấy bảng có nhiều dòng nhất trong tệp, ghi cạnh tệp gốc cùng tên đuôi .csv.
--bang N: lấy bảng thứ N (đếm từ 1). --bang tat-ca: ghi mỗi bảng một tệp -1.csv, -2.csv...
"""
import csv
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass


def tach_o(dong):
    dong = dong.strip()
    if dong.startswith("|"):
        dong = dong[1:]
    if dong.endswith("|"):
        dong = dong[:-1]
    o = re.split(r"(?<!\\)\|", dong)
    return [x.strip().replace("\\|", "|").replace("<br>", "\n").replace("<br/>", "\n") for x in o]


def tim_bang(txt):
    bang, hien = [], []
    for dong in txt.splitlines():
        if dong.strip().startswith("|"):
            hien.append(dong)
        else:
            if hien:
                bang.append(hien)
            hien = []
    if hien:
        bang.append(hien)
    kq = []
    for b in bang:
        dong = [tach_o(d) for d in b if not re.match(r"^\s*\|?\s*:?-{2,}", d)]
        if len(dong) >= 2:
            kq.append(dong)
    return kq


def ghi(dong, ra):
    with open(ra, "w", encoding="utf-8-sig", newline="") as f:
        csv.writer(f).writerows(dong)
    print(f"Đã ghi {ra} ({len(dong) - 1} dòng dữ liệu, {len(dong[0])} cột)")


def main():
    a = sys.argv[1:]
    if not a or a[0] in ("-h", "--help"):
        print(__doc__)
        return 0
    nguon = Path(a[0])
    ra = Path(a[a.index("--ra") + 1]) if "--ra" in a else nguon.with_suffix(".csv")
    chon = a[a.index("--bang") + 1] if "--bang" in a else None
    bang = tim_bang(nguon.read_text(encoding="utf-8"))
    if not bang:
        print("Không thấy bảng nào trong tệp.")
        return 1
    if chon == "tat-ca":
        for i, b in enumerate(bang, 1):
            ghi(b, ra.with_name(f"{ra.stem}-{i}.csv"))
        return 0
    b = bang[int(chon) - 1] if chon else max(bang, key=len)
    ghi(b, ra)
    return 0


if __name__ == "__main__":
    sys.exit(main())
