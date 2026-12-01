#!/usr/bin/env python3
"""Thêm phần chặng 4, 5 có cấu trúc (chân dung, kênh, đối thủ, số phễu) vào bản HOÀN CHỈNH của 3 học viên mẫu, do AI thật làm.
Chạy sau tao_bai_day_du.py:  python tools/coach/mau/tao_c45_mau.py http://127.0.0.1:7777
Mẫu không có dữ liệu Apify thật (không dùng token của ai), nên chân dung ghi rõ là giả định."""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import httpx

from tao_hoc_vien_mau import ho_so

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "..", "src", "hoc-vien-mau.json")
URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:7777").rstrip("/")


def hoi(c, kieu, hs, chang):
    for _ in range(3):
        r = c.post(URL + "/tisa-coach/api/hoi", json={"kieu": kieu, "ho_so": hs, "chang": chang, "du_lieu": ""}).json()
        print("  ", kieu, "ok" if r.get("ok") else r.get("error"), flush=True)
        if r.get("ok"):
            return r["ket_qua"]
    raise SystemExit("AI không làm được " + kieu)


def mot(m):
    c = httpx.Client(timeout=600)
    hm = m["day_du"]["hs_main"]
    f = hm["f"]
    hs = ho_so(f, m["ten"], hm["bc"])["ho_so"] + "\n\nBÀI LÀM CHẶNG 4:\n" + f.get("bai.4", "")
    c4 = hoi(c, "chan_dung", hs, 4)
    c4["nguon"] = "gia_dinh"
    them = "\n\nCHÂN DUNG KHÁCH HÀNG (chặng 4): " + json.dumps(c4, ensure_ascii=False)[:4000]
    dt = hoi(c, "doi_thu", hs + them, 5)
    kn = hoi(c, "kenh", hs + them + "\n\nĐỐI THỦ: " + json.dumps(dt, ensure_ascii=False)[:3000] + "\n\nBÀI LÀM CHẶNG 5:\n" + f.get("bai.5", ""), 5)
    x = dict(hm.get("x") or {})
    x.update({"c4": c4, "c4_luc": "@-200h", "c5_dt": dt, "c5_kenh": kn})
    g = kn.get("gia_dinh") or {}
    for k in ("pt0", "view_don", "view_video", "so_kenh", "cpa"):
        if g.get(k) is not None:
            f["c5." + k] = str(int(round(g[k])))
    hm["x"] = x
    return m


def main():
    ds = json.load(open(FILE, encoding="utf-8"))
    with ThreadPoolExecutor(3) as ex:
        ds = list(ex.map(mot, ds))
    with open(FILE, "w", encoding="utf-8") as fh:
        json.dump(ds, fh, ensure_ascii=False, indent=1)
    print("Đã ghi", os.path.normpath(FILE))


if __name__ == "__main__":
    main()
