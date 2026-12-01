#!/usr/bin/env python3
"""V3.94: chuyển 3 học viên mẫu sang lộ trình 11 chặng (chèn chặng 10 "Tư vấn và chốt sale", Đo lường thành 11) và cho AI thật
viết phần chặng 10 (kịch bản tư vấn, xử lý từ chối, chốt, chăm sau bán, chatbot, cộng sự) + bài làm chặng 10 của bản hoàn chỉnh.
    python tools/coach/mau/tao_c_tv_mau.py http://127.0.0.1:7777"""
import json
import os
import sys
from concurrent.futures import ThreadPoolExecutor

import httpx

from tao_hoc_vien_mau import ho_so

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "..", "src", "hoc-vien-mau.json")
URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:7777").rstrip("/")


def doi(m, a, b):
    if isinstance(m, dict) and a in m and b not in m:
        m[b] = m.pop(a)


def doi_ban(hs_main, hs_duyet):
    if hs_main and not hs_main.get("v", 1) >= 2:
        doi(hs_main.get("nop"), "10", "11")
        doi(hs_main.get("f"), "bai.10", "bai.11")
        for x in (hs_main.get("bc") or {}).get("he_thong") or []:
            if x.get("chang") == 10:
                x["chang"] = 11
        hs_main["v"] = 2
    if hs_duyet is not None and not hs_duyet.get("v", 1) >= 2:
        doi(hs_duyet.get("c"), "10", "11")
        hs_duyet["v"] = 2


def hoi(c, kieu, hs, cau=""):
    for _ in range(3):
        r = c.post(URL + "/tisa-coach/api/hoi", json={"kieu": kieu, "ho_so": hs, "chang": 10, "cau_hoi": cau}).json()
        print("  ", kieu, "ok" if r.get("ok") else r.get("error"), flush=True)
        if r.get("ok"):
            return r.get("ket_qua") if kieu != "chat" else r.get("tra_loi")
    raise SystemExit("AI không làm được " + kieu)


def mot(m):
    doi_ban(m.get("hs_main"), m.get("hs_duyet"))
    dd = m["day_du"]
    doi_ban(dd["hs_main"], dd["hs_duyet"])
    hm, x, f = dd["hs_main"], dd["hs_main"].setdefault("x", {}), dd["hs_main"]["f"]
    if x.get("c_tv") and f.get("bai.10"):
        return m
    c = httpx.Client(timeout=900)
    hs = ho_so(f, m["ten"], hm["bc"])["ho_so"] + "".join("\n\n%s: %s" % (k.upper(), json.dumps(x[k], ensure_ascii=False)[:4000]) for k in ("c4", "c7", "c8", "c9") if x.get(k))
    x["c_tv"] = hoi(c, "tu_van", hs)
    f["bai.10"] = hoi(c, "chat", hs + "\n\nKỊCH BẢN TƯ VẤN ĐÃ CÓ: " + json.dumps(x["c_tv"], ensure_ascii=False)[:5000],
                      "Viết BÀI LÀM MẪU HOÀN CHỈNH của chặng 10 (Tư vấn và chốt sale) cho đúng học viên này, như thể học viên đã làm xong và thầy đã cho qua. "
                      "Viết dạng tài liệu gọn: tiêu đề nhỏ in đậm, gạch đầu dòng. Gồm: quy trình tư vấn 5 bước, 3 lời từ chối hay gặp và cách trả lời, cách chốt, "
                      "kịch bản chăm sau bán, phân việc giữa người và cộng sự AI, chỉ số tư vấn (tỷ lệ chốt mục tiêu, thời gian trả lời), kết quả sau 2 tuần áp dụng "
                      "(số minh họa). Không chào hỏi, không xưng em. Dài 300 đến 450 chữ.").strip()
    hm["nop"]["10"] = "@-34h"
    dd["hs_duyet"]["c"]["10"] = {"tt": "qua", "luc": "@-31h", "loi": "Kịch bản sát khách thật, nhớ luyện phần xử lý từ chối giá mỗi tuần."}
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
