---
name: tisa-edit-06-den-cam-ra-lenh
description: "Mẫu edit video Đen Cam Ra Lệnh (TISA EDIT 06): tone #FFB000 trên #0E141B, chữ Be Vietnam Pro đậm, xuất hiện glitch tách màu, bung 3D nảy, mở từ giữa, mở như cánh cửa, trượt ngang, dựng 3D từ mặt phẳng; chuyển cảnh glitch, vút dọc, lao xuyên cảnh; âm thanh công nghệ (glitch, tiếng máy, click). Hợp: hướng dẫn công cụ AI, thao tác phần mềm, câu lệnh. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-06, đen cam ra lệnh, edit video đen cam ra lệnh, mẫu edit 06."
---

# TISA EDIT 06 · Đen Cam Ra Lệnh

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-06"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "san-pham", "muc": -18}`. Nền graphic toàn màn hình mặc định: `luoi`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `06-command-motion`** (nằm ở `../tisa-dao-dien-edit/motion/goi/06-command-motion`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

## Chất riêng của mẫu
- **Màu:** nhấn `#FFB000` · phụ `#FF4D36` · tối `#0E141B` · sáng `#F5F5F2`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện glitch tách màu, bung 3D nảy, mở từ giữa, mở như cánh cửa, trượt ngang, dựng 3D từ mặt phẳng; nhịp ×0.9 (nhanh, dứt khoát); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** glitch, vút dọc, lao xuyên cảnh ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** công nghệ (glitch, tiếng máy, click), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** ô màu nhấn trên từ đang nói.

## Quy tắc của phong cách
- Graphic chính là graphic break toàn màn hình xen giữa footage, lời nói vẫn chạy; không dán card nhỏ lên trán người nói.
- Giữ đúng bảng màu: nền #0E141B, vàng #FFB000, cam đỏ #FF4D36, chữ #F5F5F2; không thay bằng theme của skill khác, không glassmorphism sáng hay gradient nhiều màu.
- Mỗi video chọn 6–10 graphic theo đúng ngữ nghĩa, không cần đủ 10 mẫu; các graphic không được chồng nhau.
- Thời lượng graphic thường 42–72 frame (1,4–2,4 s) ở 30 fps; CTA cuối có thể dài hơn.
- Không bịa số liệu: chỉ dùng hero-number/stat-counter khi lời nói có con số.
- Chữ chính dưới 32 ký tự, mỗi bước dưới 14 ký tự; không ép transcript dài vào graphic.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
