#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tạo link tìm mẫu tham khảo (Behance, Pinterest, Dribbble, Google Hình ảnh) cho một hướng phong cách.

  python3 scripts/tim_mau.py --nganh spa-tham-my --huong sang-trong-cao-cap
  python3 scripts/tim_mau.py --tu-khoa "coffee shop vintage badge logo"

Chỉ là link TÌM KIẾM để học viên mở xem cho cảm hứng. AI nên tìm thêm 3 đến 6 dự án cụ thể bằng công cụ
tìm web (link tới đúng một dự án Behance/Dribbble), mở thử thấy được rồi mới gửi.
Ảnh trên các trang này thuộc tác giả: chỉ để tham khảo cảm hứng, không chép, không dùng làm tài sản.
"""
import argparse
import urllib.parse as up

from _chung import doc_csv, in_ra


def link(q: str) -> list[tuple[str, str]]:
    e = up.quote_plus(q)
    return [
        ("Behance (dự án bộ nhận diện)", f"https://www.behance.net/search/projects?search={e}"),
        ("Pinterest", f"https://www.pinterest.com/search/pins/?q={e}"),
        ("Dribbble", "https://dribbble.com/search/" + up.quote(q.replace(" ", "-"))),
        ("Google Hình ảnh", f"https://www.google.com/search?tbm=isch&q={e}"),
    ]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nganh", help="mã ngành trong data/nganh-viet-nam.csv")
    ap.add_argument("--huong", help="mã hướng trong data/huong-phong-cach.csv")
    ap.add_argument("--tu-khoa", help="từ khóa tiếng Anh tự đặt")
    a = ap.parse_args()
    q = []
    if a.tu_khoa:
        q.append(a.tu_khoa)
    nganh = next((h for h in doc_csv("nganh-viet-nam.csv") if h["ma"] == a.nganh), None) if a.nganh else None
    huong = next((h for h in doc_csv("huong-phong-cach.csv") if h["ma"] == a.huong), None) if a.huong else None
    if nganh and huong:
        chung = {"branding", "identity", "brand", "design", "packaging", "cup", "menu", "logo", "minimal", "luxury"}
        goc = [t for t in nganh["tu_khoa_mau_en"].split() if t not in chung]
        kieu = [t for t in huong["tu_khoa_mau_en"].split() if t not in chung]
        tu = list(dict.fromkeys(kieu + goc))
        q.append(" ".join(tu) + " brand identity")
    elif nganh:
        q.append(nganh["tu_khoa_mau_en"])
    elif huong:
        q.append(huong["tu_khoa_mau_en"])
    if not q:
        ap.error("cần --nganh, --huong hoặc --tu-khoa")
    for cau in q:
        in_ra(f"Từ khóa: {cau}")
        for ten, u in link(cau):
            in_ra(f"- [{ten}]({u})")
        logo = cau.replace("brand identity", "logo").replace("branding", "logo")
        in_ra(f"- [Pinterest: chỉ logo]({link(logo)[1][1]})")
        in_ra("")


if __name__ == "__main__":
    main()
