"""Coach 1:1, chặng 8 (Leadpage, mã 7), V4.06: BỘ TRANG nhiều trang (tặng quà 0đ, thu data, bán hàng, sự kiện, đặt lịch, cảm ơn).

Chỉ chứa phần việc giao cho AI (tisa_coach.dung_cau_coach gọi `cau_lenh`) và cách tách kết quả; giao diện ở
tools/coach/src/coach-trang.js. Trang dựng xong đưa lên Quản lý web bằng /tisa-coach/api/web/dang như trước.
Các kiểu: lp_goi_y (gợi ý bộ trang theo phễu), lp_ke_hoach (kế hoạch một trang), lp_html (viết trọn trang), lp_sua (sửa trang bằng lời).
"""
from __future__ import annotations

import re

KIEU = ("lp_goi_y", "lp_ke_hoach", "lp_html", "lp_sua")
KIEU_HTML = ("lp_html", "lp_sua")

LOAI = {
    "qua": "Tặng quà 0đ: đổi tài liệu, video, checklist, mẫu thử, buổi tư vấn ngắn lấy thông tin liên hệ. Trang ngắn, một việc duy nhất là nhận quà.",
    "data": "Thu data, đăng ký tư vấn: khách để lại số để được tư vấn, báo giá, khảo sát nhu cầu. Hợp với dịch vụ cần tư vấn trước khi mua.",
    "ban": "Bán hàng (salepage): bán món mở đầu 1đ, sản phẩm chính 3đ hoặc gói cao cấp 10đ, khách đặt hàng ngay trên trang. Có giá rõ, lý do mua ngay, bằng chứng, cam kết, form đặt hàng.",
    "su_kien": "Đăng ký sự kiện, lớp thử: hội thảo, workshop, livestream, buổi trải nghiệm. Có thời gian, địa điểm hoặc link, nội dung buổi, người chia sẻ, số chỗ.",
    "lich": "Đặt lịch: khách chọn dịch vụ, ngày giờ để đặt hẹn (spa, phòng khám, studio, tư vấn). Có bảng dịch vụ, thời lượng, giá, địa chỉ, giờ mở cửa.",
    "cam_on": "Cảm ơn: trang khách thấy ngay sau khi gửi form. Xác nhận đã nhận, giao quà (link tải) hoặc hẹn liên hệ, mời vào nhóm Zalo, mời bước tiếp theo trong phễu. Không có form.",
}

KHUNG_JSON = {
    "lp_goi_y": ('{"loi_khuyen": "2 đến 3 câu: nếu chỉ làm 1 trang thì làm trang nào và vì sao; các trang còn lại làm thêm khi nào", '
                 '"ds": [{"loai": "qua|data|ban|su_kien|lich|cam_on", "ten": "tên trang ngắn, khác nhau", "san_pham": "món hoặc quà đặt trên trang, đúng tên trong phễu", '
                 '"muc_dich": "1 câu: trang này đưa khách làm gì", "sau": "tên trang khách sang sau khi gửi form, hoặc rỗng", "uu_tien": 1}]}'),
    "lp_ke_hoach": ('{"vi_sao": "1 câu: trang này giải đúng nỗi lo nào của khách", "tieu_de": "tiêu đề chính viết sẵn", "phu_de": "1 đến 2 câu", '
                    '"qua": "quà hoặc ưu đãi (nếu có)", "gia": "giá, các gói (chỉ trang bán hàng)", '
                    '"khoi": [{"ten": "tên khối", "noi_dung": "nội dung viết sẵn đầy đủ để đưa lên trang"}], '
                    '"form": ["Họ tên", "Số điện thoại"], "cta": "chữ trên nút", "sau_khi_gui": "khách gửi xong thấy gì, được chăm thế nào", '
                    '"chi_so": "tỷ lệ chuyển đổi mục tiêu và cách đo", "anh_can": ["ảnh, video nên chuẩn bị để thay vào trang"]}'),
}


def _cat(s, n: int) -> str:
    s = str(s or "")
    return s if len(s) <= n else s[:n] + "…"


def cau_lenh(kieu: str, b: dict, cau: str) -> str:
    """Phần VIỆC của câu lệnh gửi AI (hồ sơ học viên đã có ở phần trên)."""
    if kieu == "lp_goi_y":
        return ("THÔNG TIN THÊM:\n" + _cat(b.get("du_lieu"), 8000) + "\n\n"
                "VIỆC: Gợi ý BỘ TRANG WEB (leadpage, salepage) cho doanh nghiệp này, bám PHỄU SẢN PHẨM 0đ-1đ-3đ-10đ, chân dung khách và kênh trong hồ sơ. "
                "Các loại trang có thể dùng:\n" + "\n".join("- %s: %s" % (k, v) for k, v in LOAI.items()) + "\n"
                "KHÔNG ép làm đủ các loại: nhiều ngành chỉ cần 1 trang là đủ (spa, phòng khám: trang đặt lịch; shop bán lẻ: trang bán hàng; dịch vụ cần tư vấn: trang thu data). Chọn 1 đến 4 trang thật sự hợp ngành, trang ĐẦU TIÊN trong danh sách (uu_tien 1) là trang nên làm nếu học viên chỉ làm 1 trang; các trang sau là làm thêm khi cần, nối thành đường đi của khách (ví dụ: tặng quà 0đ → cảm ơn → bán món 1đ; hoặc bán hàng → cảm ơn). "
                "Ngành dịch vụ theo giờ thì nên có đặt lịch; sản phẩm cần tư vấn thì thu data; mới khởi nghiệp thì bắt đầu từ trang tặng quà và một trang bán món nhỏ. "
                "Không lặp lại trang học viên đã có. uu_tien 1 là làm trước." + ((" Lưu ý thêm: " + cau) if cau else "") +
                "\nTrả lời DUY NHẤT một JSON:\n" + KHUNG_JSON["lp_goi_y"])
    if kieu == "lp_ke_hoach":
        return (_cat(b.get("du_lieu"), 8000) + "\n\n"
                "VIỆC: Lên KẾ HOẠCH CHO MỘT TRANG WEB của bộ trang trên (đúng loại trang, đúng sản phẩm hoặc quà, theo mong muốn của học viên nếu có). "
                "Tiêu đề đánh vào nỗi đau lớn nhất hoặc khao khát của chân dung khách hàng. 5 đến 8 khối, mỗi khối viết sẵn nội dung đầy đủ (không để chỗ trống kiểu [điền]), "
                "giọng văn theo bộ nhận diện. Form càng ít ô càng tốt (2 đến 4 ô), riêng trang cảm ơn không có form. "
                "Trang bán hàng phải có giá, lý do mua ngay có thật (không bịa khan hiếm), bằng chứng (đánh giá, trước sau, số liệu thật trong hồ sơ; chưa có thì ghi gợi ý cần chuẩn bị), cam kết, câu hỏi thường gặp. "
                "Không bịa số liệu, giải thưởng, chứng nhận." + ((" Lưu ý thêm: " + cau) if cau else "") +
                "\nTrả lời DUY NHẤT một JSON:\n" + KHUNG_JSON["lp_ke_hoach"])
    if kieu == "lp_html":
        return (_cat(b.get("du_lieu"), 20000) + "\n\n"
                "VIỆC: Viết TRỌN 1 FILE HTML cho trang trên theo đúng KẾ HOẠCH TRANG và BỘ NHẬN DIỆN trong hồ sơ (màu HEX, font, giọng văn). "
                "Yêu cầu: tiếng Việt có dấu; đẹp trên điện thoại trước, máy tính vẫn gọn (khung giữa tối đa 1080px); CSS trong thẻ <style>, không dùng framework; "
                "font lấy từ Google Fonts (thẻ <link>); bố cục rõ ràng, khoảng trắng thoáng, nút bấm to, màu nút nổi theo bộ nhận diện; "
                "form có các ô theo kế hoạch, mỗi ô có name là tên ô viết thường không dấu nối gạch dưới (ví dụ name=\"ho_ten\", name=\"so_dien_thoai\"), "
                "ô số điện thoại type=\"tel\" required, form để action=\"#\" (TISA BOT tự nối nơi nhận khi đưa lên); có thể có 2 form (đầu và cuối trang) nhưng cùng các ô; "
                "KHÔNG dùng thẻ <script>, không dùng thuộc tính onclick; hiệu ứng chỉ bằng CSS; "
                "ảnh: không dùng link ảnh ngoài (trừ mã QR nếu được đưa sẵn), dùng khung màu, biểu tượng emoji hoặc chỗ đặt ảnh có chữ mô tả ảnh nên thay; "
                "nút dẫn sang trang khác trong bộ dùng đúng href đã cho; tổng dưới 25.000 ký tự." +
                ((" Lưu ý thêm: " + cau) if cau else "") +
                "\nTrả lời DUY NHẤT nội dung file, bắt đầu bằng <!doctype html> và kết thúc bằng </html>.")
    if kieu == "lp_sua":
        return (_cat(b.get("du_lieu"), 70000) + "\n\n"
                "VIỆC: SỬA trang HTML trên theo YÊU CẦU của học viên: \"" + (cau or "làm trang đẹp và rõ ràng hơn") + "\". "
                "Chỉ đổi đúng phần được yêu cầu, giữ nguyên các phần còn lại (nội dung, màu, font, form, các href dạng {{trang:...}}, ảnh QR). "
                "Nội dung mới viết theo hồ sơ và giọng văn thương hiệu, không bịa số liệu. Vẫn KHÔNG dùng thẻ <script>, không onclick, form vẫn action=\"#\" và giữ name các ô."
                "\nTrả lời DUY NHẤT nội dung file đã sửa (trọn file), bắt đầu bằng <!doctype html> và kết thúc bằng </html>.")
    return ""


def tach_html(tl: str) -> str:
    m = re.search(r"<!doctype html[\s\S]*</html>", tl or "", re.I) or re.search(r"<html[\s\S]*</html>", tl or "", re.I)
    if not m:
        return ""
    html = re.sub(r"<script[\s\S]*?</script>", "", m.group(0), flags=re.I)
    html = re.sub(r"\son[a-z]+\s*=\s*(\"[^\"]*\"|'[^']*')", "", html, flags=re.I)
    return html[:120000]


def chuan(kieu: str, j: dict) -> dict:
    if kieu == "lp_goi_y":
        ds = []
        for x in (j.get("ds") or []):
            if not isinstance(x, dict) or not str(x.get("ten") or "").strip():
                continue
            if x.get("loai") not in LOAI:
                x["loai"] = "data"
            ds.append(x)
        j["ds"] = ds[:8]
    if kieu == "lp_ke_hoach":
        f = j.get("form")
        if isinstance(f, str):
            f = f.split(",")
        j["form"] = [str(x).strip()[:60] for x in (f or []) if str(x).strip()][:8]
        j["khoi"] = [x for x in (j.get("khoi") or []) if isinstance(x, dict) and str(x.get("ten") or x.get("noi_dung") or "").strip()][:12]
    return j
