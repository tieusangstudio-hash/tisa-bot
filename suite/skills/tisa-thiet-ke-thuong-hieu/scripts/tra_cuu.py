#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tra cứu dữ liệu thiết kế của skill (không cần mạng, không cần thư viện ngoài).

  python3 scripts/tra_cuu.py nganh "spa tham my"        # ngành Việt Nam gần nhất + gợi ý từ dữ liệu quốc tế
  python3 scripts/tra_cuu.py phong-cach                  # liệt kê 14 hướng phong cách
  python3 scripts/tra_cuu.py phong-cach sang-trong-cao-cap
  python3 scripts/tra_cuu.py font [co-chan|khong-chan|viet-tay]
  python3 scripts/tra_cuu.py kieu-logo "luxury monogram" # 55 kiểu logo (dữ liệu ui-ux-pro-max)
  python3 scripts/tra_cuu.py bang-mau "trust calm"       # 55 bảng màu kèm tâm lý màu
  python3 scripts/tra_cuu.py hang-muc "business card"    # 50 hạng mục nhận diện (kích thước, lưu ý)
"""
import sys

from _chung import bo_dau, doc_csv, in_ra


def _diem(hang: dict, tu: list[str], cot: list[str]) -> int:
    van = bo_dau(" ".join(hang.get(c, "") for c in cot))
    return sum(3 if f" {t} " in f" {van} " else (1 if t in van else 0) for t in tu)


def _tim(ten_csv, cau, cot, toi_da=3):
    tu = [t for t in bo_dau(cau).split() if len(t) > 1]
    ds = doc_csv(ten_csv)
    xep = sorted(((_diem(h, tu, cot), i, h) for i, h in enumerate(ds)), key=lambda x: (-x[0], x[1]))
    return [h for d, _, h in xep[:toi_da] if d > 0]


def _in(h: dict, bo_qua=()):
    for k, v in h.items():
        if k not in bo_qua and v:
            in_ra(f"  {k}: {v}")
    in_ra("")


def main():
    if len(sys.argv) < 2:
        in_ra(__doc__)
        return
    lenh, cau = sys.argv[1], " ".join(sys.argv[2:])
    if lenh == "nganh":
        kq = _tim("nganh-viet-nam.csv", cau, ["ma", "ten", "tu_khoa"])
        if not kq:
            in_ra("Không thấy ngành khớp trong dữ liệu Việt Nam. Xem danh sách mã:")
            in_ra(", ".join(h["ma"] for h in doc_csv("nganh-viet-nam.csv")))
        for h in kq[:2]:
            in_ra(f"== {h['ten']} ({h['ma']})")
            _in(h, ("ma", "ten"))
        en = _tim("goc-ui-ux-pro-max/logo-industries.csv", (kq[0]["tu_khoa_mau_en"] if kq else cau), ["Industry", "Keywords"], 1)
        for h in en:
            in_ra(f"-- Tham khảo quốc tế: {h['Industry']}")
            _in(h, ("No", "Industry", "Keywords"))
    elif lenh == "phong-cach":
        ds = doc_csv("huong-phong-cach.csv")
        if not cau:
            for h in ds:
                in_ra(f"- {h['ma']}: {h['ten']} | {h['cam_giac']} | font {h['font_tieu_de']} + {h['font_than']}")
            return
        for h in ds:
            if h["ma"] == cau.strip() or bo_dau(cau) in bo_dau(h["ten"]):
                in_ra(f"== {h['ten']}")
                _in(h, ("ten",))
    elif lenh == "font":
        loc = bo_dau(cau).replace("-", " ")
        for h in doc_csv("font-tieng-viet.csv"):
            if not loc or loc in bo_dau(h["loai"]):
                in_ra(f"- {h['font']} ({h['loai']}): {h['cam_giac']}. Dùng: {h['dung_cho']}")
        in_ra("\nMọi font trên đều có đủ dấu tiếng Việt (Google Fonts, giấy phép OFL, dùng thương mại được).")
    elif lenh == "kieu-logo":
        for h in _tim("goc-ui-ux-pro-max/logo-styles.csv", cau, ["Style Name", "Category", "Keywords", "Best For"], 4):
            in_ra(f"== {h['Style Name']}")
            _in(h, ("No", "Style Name"))
    elif lenh == "bang-mau":
        for h in _tim("goc-ui-ux-pro-max/logo-colors.csv", cau, ["Palette Name", "Category", "Keywords", "Psychology", "Best For"], 4):
            in_ra(f"== {h['Palette Name']}")
            _in(h, ("No", "Palette Name"))
    elif lenh == "hang-muc":
        for h in _tim("goc-ui-ux-pro-max/cip-deliverables.csv", cau, ["Deliverable", "Category", "Keywords"], 3):
            in_ra(f"== {h['Deliverable']}")
            _in(h, ("No", "Deliverable"))
    else:
        in_ra(__doc__)


if __name__ == "__main__":
    main()
