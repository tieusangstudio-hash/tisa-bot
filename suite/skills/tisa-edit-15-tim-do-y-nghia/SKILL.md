---
name: tisa-edit-15-tim-do-y-nghia
description: "Mẫu edit video Tím Đỏ Ý Nghĩa (TISA EDIT 15): tone #F54F9E trên #420C30, chữ Be Vietnam Pro đậm, xuất hiện xoay 3D ba trục, bay từ chiều sâu ra, lật đồng xu, phóng từ mờ sang nét, glitch tách màu, rủ xuống từ bản lề trên; chuyển cảnh xoay nhòe, nhuộm màu nhấn, lao xuyên cảnh; âm thanh công nghệ (glitch, tiếng máy, click). Hợp: giải thích khái niệm, ý nghĩa, kiến thức chuyên sâu. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-15, tím đỏ ý nghĩa, edit video tím đỏ ý nghĩa, mẫu edit 15."
---

# TISA EDIT 15 · Tím Đỏ Ý Nghĩa

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-15"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `luoi`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `15-semantic-motion`** (nằm ở `../tisa-dao-dien-edit/motion/goi/15-semantic-motion`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: SM01 Câu nhấn mở đầu, SM02 Biểu đồ + hội thoại, SM03 Tệp bay vào AI, SM04 Tiến trình phân tích, SM05 Kính lúp transcript, SM06 Thẻ ý nghĩa, SM07 Waveform cắt lặp, SM08 Giữ khoảng nghỉ, SM09 Đồng hồ nhịp nói, SM10 Ma trận giữ / cắt, SM11 Filmstrip ghép cảnh, SM12 Bàn dựng + thời gian, SM13 Clapper đổi chương, SM14 Sân khấu vai trò, SM15 Tảng băng ẩn ý, SM16 Sổ quyết định, SM17 Quy tắc gom vào máy, SM18 B-roll trong khung, SM19 Nhắc theo dõi + đếm, SM20 End card + CTA

## Chất riêng của mẫu
- **Màu:** nhấn `#F54F9E` · phụ `#FF8739` · tối `#420C30` · sáng `#FFF8FC`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện xoay 3D ba trục, bay từ chiều sâu ra, lật đồng xu, phóng từ mờ sang nét, glitch tách màu, rủ xuống từ bản lề trên; nhịp ×1.05 (vừa); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** xoay nhòe, nhuộm màu nhấn, lao xuyên cảnh ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** công nghệ (glitch, tiếng máy, click), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Canvas 1080×1920, 30fps; nền gradient 160deg #420C30→#170711 (65%)→#08060D, lưới 80px nét #F54F9E alpha ~7%, quầng radial hồng lắc nhẹ; lớp hoàn thiện: phủ cam 2.5% soft-light, nhiễu 1.8%, vignette.
- Title trắng/hồng; xanh #75F0B0 chỉ cho trạng thái giữ/hoàn thành; cam #FF8739 chỉ dành cho CTA.
- Mỗi scene graphic một ý, thường 2.5–6s (demo 4s); tối đa 2–3 scene graphic liên tiếp rồi trở về người nói.
- Animation: vào 0.3–0.6s bằng spring nhẹ (không bounce mạnh), hành động 0.8–2s, giữ để đọc, ra 0.2s; tránh flash/gimmick.
- Cảnh full graphic: title 67px ExtraBold tại x80 y220 (subtitle 29px #C8A9BD), thẻ 880×620 tại x60 y700. Cảnh talking có panel: thẻ x70 y1060 scale .85 (cardTop 600–1600, scale .65–1), phải tránh che mặt.
- Headline/hook trên A-roll: hộp top160 left80 right170 nền #160711BF radius 20, viền dưới 4px #F54F9E, chữ 66px (hook) hoặc 52px căn giữa.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
