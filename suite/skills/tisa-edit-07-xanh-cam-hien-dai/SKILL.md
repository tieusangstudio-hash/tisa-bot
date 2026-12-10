---
name: tisa-edit-07-xanh-cam-hien-dai
description: "Mẫu edit video Xanh Cam Hiện Đại (TISA EDIT 07): tone #28C7F4 trên #071018, chữ Be Vietnam Pro đậm, xuất hiện xoay 3D ba trục, bay từ chiều sâu ra, glitch tách màu, lật đồng xu, lướt lật như lá bài, trượt ngang; chuyển cảnh lao xuyên cảnh, lia 3D, glitch; âm thanh công nghệ (glitch, tiếng máy, click). Hợp: công nghệ, AI, chia sẻ kinh nghiệm hiện đại. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-07, xanh cam hiện đại, edit video xanh cam hiện đại, mẫu edit 07."
---

# TISA EDIT 07 · Xanh Cam Hiện Đại

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-07"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `chuyen-mau`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `07-xanh-cam`** (nằm ở `../tisa-dao-dien-edit/motion/goi/07-xanh-cam`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

## Chất riêng của mẫu
- **Màu:** nhấn `#28C7F4` · phụ `#FF7047` · tối `#071018` · sáng `#F6FAFC`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện xoay 3D ba trục, bay từ chiều sâu ra, glitch tách màu, lật đồng xu, lướt lật như lá bài, trượt ngang; nhịp ×0.9 (nhanh, dứt khoát); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** lao xuyên cảnh, lia 3D, glitch ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** công nghệ (glitch, tiếng máy, click), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Chỉ dùng 10 component đã duyệt; chọn mẫu theo nghĩa lời nói, không ép đủ 10 vào clip ngắn; nếu dùng đủ thì giãn cách rõ.
- Khung 1080×1920, 30 fps, font Be Vietnam Pro, nền navy đậm với nhấn cyan và cam, chữ trắng.
- ChapterTransition là mẫu duy nhất phủ toàn màn hình; các mẫu khác là lớp phủ, người nói luôn hiện.
- Dành y=150–1100 cho chữ graphic và y=1500–1740 cho phụ đề; các khối chữ cách nhau tối thiểu 48px; không đặt chữ đè mắt, mũi, miệng (vùng mặt y≈760–1320).
- Focus zoom 3–5 lần cho clip 60–90s tại ý chính/con số/cảnh báo: phóng 4–6%, giữ ~2,4s, trả về mềm ~0,4s.
- Khi Comparison/Warning/Conclusion lấn vào mặt: đẩy video xuống 230–260px và phóng 25–30%, ease ~0,4s.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
