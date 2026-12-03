"""Coach 1:1: tạo cộng sự từ bài làm của một chặng (V4.06).

Học viên làm xong một chặng thì ở tab Tổng kết bấm "Gợi ý cộng sự cho chặng này". AI đọc hồ sơ học viên + toàn bộ bài của chặng
đó, đề xuất 1 đến 2 cộng sự đã cá nhân hoá: vai trò, nhiệm vụ, kỹ năng (chỉ chọn trong kỹ năng đang có trên máy), lời dặn đầy đủ,
tệp kiến thức viết từ chính bài làm, điều cần nhớ, và 2 câu tự kiểm. Học viên xem, sửa, chọn công ty rồi bấm tạo
(coach-app.js veCsChang → POST /agents → POST /cong-ty/hoan-thien-cong-su).

Mỗi chặng có KHUNG vai trò cố định để 11 cộng sự không trùng việc nhau; AI chỉ cá nhân hoá trong khung đó.
"""
from __future__ import annotations

import json
import re

# ma chặng → (vai trò khung, việc chính, gợi ý kỹ năng nên có). ma là mã cố định trong coach-du-lieu.js, không phải số hiển thị.
KHUNG = {
    2: ("Cố vấn chiến lược doanh nghiệp", "đọc báo cáo chẩn đoán, theo dõi 8 mảng, nhắc việc ưu tiên, trả lời câu hỏi chiến lược của chủ",
        "chiến lược tăng trưởng, phân tích doanh thu, kế hoạch lợi nhuận"),
    4: ("Chuyên gia khách hàng", "hiểu sâu từng tệp khách, nỗi đau, khao khát, câu khách hay nói; viết thông điệp, hook, lời gỡ chần chừ đúng tệp; "
        "góp ý mọi nội dung, quảng cáo, kịch bản tư vấn cho khớp với khách", "chân dung khách hàng, viết quảng cáo, kịch bản video, xử lý từ chối"),
    12: ("Thiết kế phễu và offer", "giữ bậc thang 0đ-1đ-3đ-10đ, soạn quà 0đ, offer, combo, cách đưa khách lên bậc", "định giá offer, phễu quà tặng, thiết kế phễu"),
    3: ("Kiểm soát tài chính", "giữ con số mục tiêu, tính lại hòa vốn, cảnh báo khi số thực lệch kế hoạch", "kế hoạch lợi nhuận, phân tích doanh thu, bảng tính"),
    6: ("Biên tập nội dung thương hiệu", "viết và duyệt nội dung đúng giọng văn, màu, font, thông điệp đã chốt", "viết bài bán hàng, lịch nội dung, thiết kế ảnh, kịch bản video"),
    5: ("Điều phối marketing đa kênh", "lên lịch nội dung theo kênh và tệp khách, theo dõi phễu 0 đồng", "lịch nội dung, chăm sóc fanpage, phân tích mạng xã hội"),
    7: ("Quản lý leadpage", "sửa, viết lại, tạo thêm trang theo đúng kế hoạch, đo tỷ lệ để lại thông tin", "landing page, trang bán hàng, đưa web lên mạng"),
    10: ("Tư vấn và chốt sale", "trả lời khách theo kịch bản, xử lý từ chối, chốt đơn, mời đúng bậc sản phẩm", "xử lý từ chối, chăm sóc khách Zalo"),
    8: ("Chăm sóc khách và bán thêm", "chăm khách theo CRM, nhắc lịch, đưa khách lên bậc cao hơn", "chăm sóc khách Zalo, email chăm sóc"),
    9: ("Chuyên viên quảng cáo", "lên chiến dịch theo ngân sách, đọc số, đề xuất giữ, tắt, tăng (không tự bật chi tiền)", "báo cáo Facebook Ads, viết quảng cáo, TikTok Ads"),
    11: ("Phân tích số tuần", "so số thực với kế hoạch, chỉ chỗ nghẽn, giao 3 việc tuần sau", "phân tích doanh thu, đọc số liệu"),
}


def _cat(s, n: int) -> str:
    s = str(s or "").replace("—", ",")
    return s if len(s) <= n else s[:n] + "…"


def ky_nang_co(b: dict) -> list:
    """Danh sách kỹ năng trên máy học viên (trang gửi lên): [(slug, mô tả)]."""
    out = []
    for x in (b.get("ky_nang_co") or [])[:400]:
        if isinstance(x, dict) and re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9:_.-]{0,80}", str(x.get("slug") or "")):
            out.append((str(x["slug"]), _cat(x.get("mo_ta"), 160)))
    return out


def cau_lenh(b: dict, cau: str) -> str:
    try:
        ma = int(b.get("ma") or b.get("chang") or 0)
    except (TypeError, ValueError):
        ma = 0
    vai, viec, kn_goi_y = KHUNG.get(ma, ("Cộng sự chuyên môn", "làm đúng việc của chặng này cho doanh nghiệp", ""))
    kn = ky_nang_co(b)
    ds_kn = "\n".join("- %s: %s" % (s, m) for s, m in kn) or "(máy chưa có kỹ năng nào: để ky_nang rỗng)"
    return (
        "BÀI LÀM CỦA CHẶNG NÀY (đầy đủ):\n" + _cat(b.get("du_lieu"), 30000) + "\n\n"
        "KỸ NĂNG ĐANG CÓ TRÊN MÁY HỌC VIÊN (chỉ được chọn trong danh sách này, ghi đúng slug):\n" + ds_kn + "\n\n"
        "VIỆC: Thiết kế CỘNG SỰ AI trong TISA BOT để làm việc thật cho doanh nghiệp này, dựa trên bài làm của chặng trên và hồ sơ học viên. "
        "KHUNG VAI TRÒ của chặng: " + vai + ". Việc chính: " + viec + ". Kỹ năng nên có nếu máy có: " + (kn_goi_y or "tùy việc") + ".\n"
        "Đề xuất 1 cộng sự chính theo đúng khung; chỉ thêm cộng sự thứ 2 nếu bài làm cho thấy rõ một mảng việc khác cần người riêng.\n"
        "YÊU CẦU CHẤT LƯỢNG:\n"
        "1. Cá nhân hoá thật: gọi đúng tên doanh nghiệp, sản phẩm, tệp khách, con số, câu khách hay nói có trong bài làm. Không viết câu áp cho ngành nào cũng được.\n"
        "2. huong_dan là lời dặn cho cộng sự (system prompt), 350 đến 700 chữ: vai trò, phục vụ doanh nghiệp nào, cách làm việc từng bước, tiêu chuẩn đầu ra, "
        "giọng văn và xưng hô, lúc nào phải hỏi lại chủ, và nhắc 'đọc tệp kiến thức đính kèm trước khi làm'. Không chép hết dữ liệu vào đây.\n"
        "3. tai_lieu.noi_dung là TỆP KIẾN THỨC markdown 500 đến 1500 chữ, viết lại gọn gàng từ bài làm của học viên (không bịa thêm số liệu): "
        "đủ dữ liệu để cộng sự làm việc mà không cần hỏi lại. Chia mục bằng tiêu đề ##.\n"
        "4. ghi_nho: 5 đến 10 sự thật đã chốt, mỗi dòng 1 câu ngắn (ví dụ tệp ưu tiên, giá gói chính, thông điệp chính).\n"
        "5. ky_nang: 0 đến 5 slug lấy ĐÚNG trong danh sách kỹ năng ở trên, hợp với việc của cộng sự.\n"
        "6. trich_dan: 2 đến 3 câu trích NGUYÊN VĂN từ bài làm của học viên mà thiết kế này dựa vào.\n"
        "7. tu_kiem: 2 câu chủ hay hỏi cộng sự này, kèm câu trả lời mẫu dùng đúng dữ liệu của học viên (để chủ thấy cộng sự hiểu việc).\n"
        "8. ten: tên người Việt dễ nhớ + vai trò ngắn, ví dụ \"Thảo – Chuyên gia khách hàng\".\n"
        + (("Lưu ý thêm của học viên: " + cau + "\n") if cau else "")
        + "Trả lời DUY NHẤT một JSON:\n"
        '{"cong_su": [{"ten": "", "vai_tro": "1 dòng", "mo_ta": "1 đến 2 câu cộng sự này giúp gì", "nhiem_vu": ["5 đến 7 việc cụ thể"], '
        '"cau_mau": ["3 câu mẫu chủ dùng để giao việc"], "ky_nang": ["slug"], "huong_dan": "", '
        '"tai_lieu": {"ten": "tên tệp ngắn, không đuôi", "noi_dung": "markdown"}, "ghi_nho": ["..."], "khong_lam": ["3 đến 5 điều không được làm"], '
        '"trich_dan": ["..."], "tu_kiem": [{"hoi": "", "tra_loi": ""}]}]}'
    )


def _ds(x, n, dai):
    return [_cat(v, dai) for v in (x if isinstance(x, list) else []) if str(v or "").strip()][:n]


def chuan(j: dict, b: dict) -> dict:
    co = {s for s, _m in ky_nang_co(b)}
    ra = []
    for c in (j.get("cong_su") or [])[:2]:
        if not isinstance(c, dict) or not str(c.get("ten") or "").strip() or len(str(c.get("huong_dan") or "")) < 200:
            continue
        tl = c.get("tai_lieu") if isinstance(c.get("tai_lieu"), dict) else {}
        tk = [x for x in (c.get("tu_kiem") or []) if isinstance(x, dict) and str(x.get("hoi") or "").strip()][:3]
        ra.append({
            "ten": _cat(c.get("ten"), 60).strip(),
            "vai_tro": _cat(c.get("vai_tro"), 200),
            "mo_ta": _cat(c.get("mo_ta"), 400),
            "nhiem_vu": _ds(c.get("nhiem_vu"), 8, 300),
            "cau_mau": _ds(c.get("cau_mau"), 4, 300),
            "ky_nang": [s for s in _ds(c.get("ky_nang"), 6, 90) if s in co],
            "huong_dan": _cat(c.get("huong_dan"), 9000),
            "tai_lieu": {"ten": _cat(tl.get("ten"), 80) or "kien-thuc", "noi_dung": _cat(tl.get("noi_dung"), 20000)},
            "ghi_nho": _ds(c.get("ghi_nho"), 12, 300),
            "khong_lam": _ds(c.get("khong_lam"), 6, 300),
            "trich_dan": _ds(c.get("trich_dan"), 4, 400),
            "tu_kiem": [{"hoi": _cat(x.get("hoi"), 300), "tra_loi": _cat(x.get("tra_loi"), 1500)} for x in tk],
        })
    return {"cong_su": ra}
