#!/usr/bin/env python3
"""Viết bài làm HOÀN CHỈNH chặng 4 đến 10 cho 3 học viên mẫu bằng AI thật, để học viên thấy làm xong cả lộ trình sẽ ra sao.

Chạy sau tao_hoc_vien_mau.py, cần một TISA BOT đang chạy đã kích hoạt Coach 1:1:
    python tools/coach/mau/tao_bai_day_du.py http://127.0.0.1:7777
Thêm khóa "day_du" (hs_main, hs_duyet) vào tools/coach/src/hoc-vien-mau.json.
"""
import json
import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import httpx

from tao_hoc_vien_mau import ho_so

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "..", "src", "hoc-vien-mau.json")
URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:7777").rstrip("/")

CHUNG = ("Viết BÀI LÀM MẪU HOÀN CHỈNH của chặng {n} ({ten}) cho đúng học viên này, như thể học viên đã làm xong và thầy đã cho qua. "
         "Viết dạng tài liệu gọn: tiêu đề nhỏ in đậm, gạch đầu dòng, cụ thể theo doanh nghiệp, số liệu khớp bảng tài chính và các chặng trước. "
         "Không chào hỏi, không hỏi lại, không xưng em, không kết bằng lời khuyên chung. Dài khoảng 300 đến 450 chữ. Nội dung cần có: ")
CHANG = {
    4: ("Chân dung khách hàng", "thẻ chân dung (một nhân vật đại diện có tên, tuổi, nghề, thu nhập, nơi họ hay xem trên mạng); top 5 nỗi đau xếp hạng, mỗi nỗi đau kèm "
        "một câu nói kiểu khách hay viết trong bình luận, đánh giá; 4 khao khát; lý do mua và lý do còn chần chừ; đánh giá tiềm năng thị trường. "
        "Ghi một dòng đầu: (Bài mẫu minh họa. Khi làm thật, Apify quét bình luận và đánh giá thật trên các kênh.)"),
    5: ("Hệ thống marketing đa kênh", "kênh chính, kênh phụ và lý do; 3 đến 4 tuyến nội dung có ví dụ tiêu đề; đối thủ và mặt bằng giá thị trường; "
        "PHỄU 0 ĐỒNG: giả định số view ra 1 đơn hợp với ngành, tính số view cần mỗi tháng theo số đơn trong bảng tài chính, số video mỗi tháng và mỗi ngày (ghi phép tính); "
        "PHỄU TRẢ PHÍ: giả định chi phí ra 1 đơn, ngân sách quảng cáo mỗi tháng, so với mức quảng cáo tối đa mỗi đơn; tỷ lệ trộn 0 đồng và trả phí đề xuất."),
    6: ("Thương hiệu và sản xuất nội dung", "bộ nhận diện: 3 màu chính kèm mã HEX, font chữ, phong cách ảnh, giọng văn (nên và không nên); quy trình viết content 5 bước; "
        "quy trình làm video và bản giao việc cho cộng sự edit video; 3 ý tưởng video quảng cáo có hook 3 giây đầu; các cộng sự TISA AGENT cần tạo trong Đội Quân AI và việc của từng cộng sự."),
    7: ("Leadpage", "chọn tặng quà đổi thông tin hay bán thẳng và vì sao; quà tặng hoặc ưu đãi; cấu trúc trang từng khối (tiêu đề chính viết sẵn, khối lợi ích, bằng chứng, CTA); "
        "các ô trong form; dòng 'Link: (điền sau khi đưa trang lên mạng)'; chỉ số đo (tỷ lệ để lại thông tin mục tiêu)."),
    8: ("CRM và chăm sóc khách", "các cột trong bảng khách hàng; cách chia nhóm khách; kịch bản Zalo 3 lần nhắc viết sẵn từng tin; kịch bản bán thêm cho khách cũ; "
        "những câu chatbot trả lời tự động; ai làm việc gì; chỉ số theo dõi."),
    9: ("Chạy quảng cáo", "mục tiêu chiến dịch; ngân sách mỗi ngày khớp phễu trả phí chặng 5; tệp khách; 3 mẫu quảng cáo (tiêu đề và nội dung ngắn); "
        "ngưỡng tắt, giữ, tăng ngân sách tính theo mức quảng cáo tối đa mỗi đơn của bảng tài chính; lịch xem số."),
    10: ("Đo lường và tối ưu", "báo cáo 4 tuần đầu (số minh họa: khách hỏi, đơn, doanh thu, chi phí quảng cáo mỗi tuần so với cam kết mỗi ngày), "
         "chỗ nghẽn tìm ra, 3 việc ưu tiên tuần tiếp theo, kết quả sau tháng đầu so với mục tiêu. Ghi một dòng đầu: (Số liệu minh họa.)"),
}
LOI_THAY = {4: "Chân dung rõ, nỗi đau sát thực tế.", 5: "Phễu có số, bám đúng bảng tài chính.", 6: "Bộ nhận diện đủ dùng cho cộng sự AI.",
            7: "Trang gọn, CTA rõ.", 8: "Kịch bản chăm sóc dùng được ngay.", 9: "Ngưỡng tắt và tăng ngân sách đúng mức tối đa.",
            10: "Tháng đầu đã có số thật để tối ưu tiếp."}


def mot(m):
    c = httpx.Client(timeout=600)
    f = dict(m["hs_main"]["f"])
    for n in range(4, 11):
        ten, yeu = CHANG[n]
        hs = ho_so(f, m["ten"], m["hs_main"]["bc"])["ho_so"]
        bai = "\n\n".join("BÀI LÀM CHẶNG %d:\n%s" % (k, f["bai.%d" % k]) for k in range(4, n) if f.get("bai.%d" % k))
        if bai:
            hs += "\n\n" + bai
        for lan in range(3):
            t = time.time()
            r = c.post(URL + "/tisa-coach/api/hoi", json={"kieu": "chat", "ho_so": hs, "chang": n, "cau_hoi": CHUNG.format(n=n, ten=ten) + yeu}).json()
            print("  %s chặng %d %.0fs %s" % (m["ten"][:12], n, time.time() - t, "ok" if r.get("ok") else r.get("error")), flush=True)
            if r.get("ok"):
                f["bai.%d" % n] = r["tra_loi"].strip()
                break
        else:
            raise SystemExit("AI không viết được chặng %d" % n)
    nop = {str(k): "@-%dh" % (300 - k * 28) for k in range(1, 11)}
    duyet = {str(k): {"tt": "qua", "luc": "@-%dh" % (290 - k * 28), "loi": LOI_THAY.get(k, "")} for k in range(2, 11)}
    duyet["2"]["loi"] = m["hs_duyet"]["c"]["2"]["loi"]
    duyet["3"]["loi"] = "Số đã khớp, cam kết mỗi ngày rõ ràng."
    return {"hs_main": {**m["hs_main"], "f": f, "nop": nop, "bc_luc": "@-240h"}, "hs_duyet": {"c": duyet}}


def main():
    ds = json.load(open(FILE, encoding="utf-8"))
    with ThreadPoolExecutor(3) as ex:
        kq = list(ex.map(mot, ds))
    for m, k in zip(ds, kq):
        m["day_du"] = k
    with open(FILE, "w", encoding="utf-8") as fh:
        json.dump(ds, fh, ensure_ascii=False, indent=1)
    print("Đã ghi", os.path.normpath(FILE))


if __name__ == "__main__":
    main()
