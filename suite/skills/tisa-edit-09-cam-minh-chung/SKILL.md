---
name: tisa-edit-09-cam-minh-chung
description: "Mẫu edit video Cam Minh Chứng (TISA EDIT 09): tone #F47725 trên #0D1321, chữ Barlow Condensed nghiêng, xuất hiện đóng dấu, lướt lật như lá bài, bật nảy 3D, bật lò xo, lật đồng xu, xoay vào; chuyển cảnh chớp sáng, vút ngang, lao xuyên cảnh; âm thanh mạnh, dứt khoát (vút, đập, pop). Hợp: minh chứng, review, kết quả, social proof. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-09, cam minh chứng, edit video cam minh chứng, mẫu edit 09."
---

# TISA EDIT 09 · Cam Minh Chứng

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-09"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "san-pham", "muc": -18}`. Nền graphic toàn màn hình mặc định: `video-mo`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `09-proof-motion`** (nằm ở `../tisa-dao-dien-edit/motion/goi/09-proof-motion`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: PM01 Hook cam–vàng, PM02 Câu nhấn + dấu hỏi, PM03 Nhãn chương + icon, PM04 Biểu đồ hiệu suất, PM05 Bộ đếm kết quả, PM06 Terminal từng dòng, PM07 Chỉ số giảm + mũi tên, PM08 Prompt + con trỏ click, PM09 Lưới công cụ + highlight, PM10 Trạng thái lỗi → thành công, PM11 Carousel lựa chọn, PM12 Thanh phân bổ ngân sách, PM13 Mạng lưới tri thức, PM14 Mascot pixel + terminal, PM15 Tiêu đề kỹ năng + tag, PM16 Tài liệu + viền nhấn, PM17 Thẻ tác giả kem–cam, PM18 Sơ đồ tác vụ → kỹ năng, PM19 CTA nhận tài liệu, PM20 Follow + từ khóa xanh

## Chất riêng của mẫu
- **Màu:** nhấn `#F47725` · phụ `#FFDD36` · tối `#0D1321` · sáng `#FFFFFF`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện đóng dấu, lướt lật như lá bài, bật nảy 3D, bật lò xo, lật đồng xu, xoay vào; nhịp ×0.85 (nhanh, dứt khoát); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** chớp sáng, vút ngang, lao xuyên cảnh ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** mạnh, dứt khoát (vút, đập, pop), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** ô màu nhấn trên từ đang nói.

## Quy tắc của phong cách
- Cấu trúc: hook cam–vàng 1.5–3s → thân bài A-roll mờ 18px + vòng mặt Ø400 (top370) + thẻ 880×620 (left64, top880) → CTA quay lại người nói.
- Title 3–7 từ, 1–2 dòng; câu dài thì chia thành nhiều thẻ/caption.
- Phụ đề mặc định chọn lọc; chỉ chạy full khi người dùng yêu cầu; chỉ highlight từ khi có timestamp thật.
- Graphic bắt đầu sau khi câu dẫn hé lộ ý, giữ 2.5–6s để kịp đọc; motion opacity+Y+scale, spring vào nhanh, stagger, exit cuối cảnh.
- Flash trắng chỉ ở vài điểm đổi chủ đề, không flash ở mọi cut; không dùng chuyển cảnh lạ làm đứt lời.
- Giữ vùng an toàn: trái 70, phải 150, trên 160, dưới 290 px; vùng phải chừa cho UI nền tảng.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
