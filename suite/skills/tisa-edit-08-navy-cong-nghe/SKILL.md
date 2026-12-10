---
name: tisa-edit-08-navy-cong-nghe
description: "Mẫu edit video Navy Công Nghệ (TISA EDIT 08): tone #67E6C2 trên #06162F, chữ Be Vietnam Pro đậm, xuất hiện dựng 3D từ mặt phẳng, glitch tách màu, mở như cánh cửa, mở từ giữa, lật 3D như mở cửa, bay từ chiều sâu ra; chuyển cảnh vút dọc, glitch, phóng nhòe; âm thanh công nghệ (glitch, tiếng máy, click). Hợp: hướng dẫn kỹ thuật, phần mềm, quy trình số. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-08, navy công nghệ, edit video navy công nghệ, mẫu edit 08."
---

# TISA EDIT 08 · Navy Công Nghệ

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-08"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `luoi`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `08-navy`** (nằm ở `../tisa-dao-dien-edit/motion/goi/08-navy`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

## Chất riêng của mẫu
- **Màu:** nhấn `#67E6C2` · phụ `#F0D46B` · tối `#06162F` · sáng `#F5F5F1`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện dựng 3D từ mặt phẳng, glitch tách màu, mở như cánh cửa, mở từ giữa, lật 3D như mở cửa, bay từ chiều sâu ra; nhịp ×0.95 (vừa); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** vút dọc, glitch, phóng nhòe ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** công nghệ (glitch, tiếng máy, click), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Mặc định 9:16 1080×1920 30fps; tỷ lệ khác phải thiết kế lại bố cục, không kéo giãn bộ dọc.
- Một headline ngắn theo nghĩa + dòng phụ ngắn, đặt không che mặt.
- Caption là lời thực sự nghe được, tối đa 2 dòng (~44 ký tự/cụm), từ khóa màu teal, đặt khoảng y=1420 và dời khi vướng mặt/tay/UI.
- Chỉ 1 điểm sáng chính; teal cho quy trình, gold cho điểm nhấn, red cho cảnh báo, purple cho nhãn/so sánh.
- Nút/sơ đồ: hiện nền mờ trước rồi sáng từng bước; chart phải có dữ liệu nguồn, số mẫu chỉ để xem animation.
- Hook 0–3s đưa lợi ích/kết quả lên sớm; B-roll đi cùng nội dung đang nói.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
