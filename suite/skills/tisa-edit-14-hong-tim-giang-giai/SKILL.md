---
name: tisa-edit-14-hong-tim-giang-giai
description: "Mẫu edit video Hồng Tím Giảng Giải (TISA EDIT 14): tone #EC258B trên #100810, chữ Be Vietnam Pro đậm, xuất hiện lật 3D như mở cửa, bật lò xo, lật đồng xu, dựng 3D từ mặt phẳng, rơi nảy, bật nảy 3D; chuyển cảnh nhuộm màu nhấn, lia 3D, vút ngang; âm thanh ấm, vui nhẹ (pop, ting, lấp lánh). Hợp: ebook, khóa học, tài liệu, giảng giải. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-14, hồng tím giảng giải, edit video hồng tím giảng giải, mẫu edit 14."
---

# TISA EDIT 14 · Hồng Tím Giảng Giải

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-14"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `chuyen-mau`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `14-magenta`** (nằm ở `../tisa-dao-dien-edit/motion/goi/14-magenta`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: ME01 Chữ đinh sau người, ME02 Từ khóa hiện dần, ME03 Mục lục năm chương, ME04 Danh sách có trạng thái, ME05 Bìa sách và tài liệu, ME06 Sách mở và lật trang, ME07 Kim tự tháp kiến thức, ME08 Hồ sơ xòe quạt, ME09 Checklist sáng từng dòng, ME10 Giao diện bật công cụ, ME11 Phóng chi tiết tài liệu, ME12 So sánh hai phương án, ME13 Mười trang mở đầu, ME14 Thời gian và tiến độ, ME15 Bảng chi phí tích lũy, ME16 Ma trận cộng đồng, ME17 Bộ quà và tài sản, ME18 Điểm số các nhánh, ME19 Panel vỡ và huy hiệu, ME20 CTA hồng–vàng

## Chất riêng của mẫu
- **Màu:** nhấn `#EC258B` · phụ `#F4BF34` · tối `#100810` · sáng `#F5F1F4`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện lật 3D như mở cửa, bật lò xo, lật đồng xu, dựng 3D từ mặt phẳng, rơi nảy, bật nảy 3D; nhịp ×1.0 (vừa); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** nhuộm màu nhấn, lia 3D, vút ngang ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** ấm, vui nhẹ (pop, ting, lấp lánh), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Mỗi cảnh giải thích một ý: người nói → từ khóa → tài liệu/UI minh họa → nhấn dòng → quay lại người nói; chọn mẫu theo ý nghĩa, không rải đủ 20 mẫu.
- Chữ đinh ngắn 3–8 từ, bẻ dòng có chủ ý; không dùng cả đoạn thoại làm tiêu đề.
- Một graphic mặc định 4–6.5 giây; thời điểm item (atMs) khớp từ khóa trong lời nói, mặc định cách nhau 0.75s.
- Phụ đề chép đúng lời, sửa lỗi ASR tiếng Việt/tên riêng/số; tối đa 2 dòng, nhấn một cụm bằng nền hồng, giữ dưới mặt và tránh nút giao diện nền tảng.
- Không đặt cùng lúc caption dài và graphic dày chữ.
- Chữ sau người chỉ khi có foreground alpha thật đã rà; 9:16 thì graphic xếp dọc, split graphic trên/người dưới, không kéo giãn nguồn.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
