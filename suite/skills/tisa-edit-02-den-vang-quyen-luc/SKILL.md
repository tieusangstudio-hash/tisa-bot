---
name: tisa-edit-02-den-vang-quyen-luc
description: "Mẫu edit video Đen Vàng Quyền Lực (TISA EDIT 02): tone #FFD400 trên #090806, chữ Be Vietnam Pro đậm, xuất hiện bay từ chiều sâu ra, lật 3D như mở cửa, phóng từ mờ sang nét, rủ xuống từ bản lề trên, mở màn, lật đồng xu; chuyển cảnh phóng nhòe, lóa sáng ống kính, nhuộm màu nhấn; âm thanh điện ảnh, sang (vút trầm, click nhẹ, đập trầm, lấp lánh). Hợp: case study, kết quả học viên, số liệu thật, uy tín chuyên gia. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-02, đen vàng quyền lực, edit video đen vàng quyền lực, mẫu edit 02."
---

# TISA EDIT 02 · Đen Vàng Quyền Lực

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-02"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `chuyen-mau`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `02-black-gold`** (nằm ở `../tisa-dao-dien-edit/motion/goi/02-black-gold`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

## Chất riêng của mẫu
- **Màu:** nhấn `#FFD400` · phụ `#FFAA00` · tối `#090806` · sáng `#FFF8E8`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện bay từ chiều sâu ra, lật 3D như mở cửa, phóng từ mờ sang nét, rủ xuống từ bản lề trên, mở màn, lật đồng xu; nhịp ×1.15 (chậm, sang); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** phóng nhòe, lóa sáng ống kính, nhuộm màu nhấn ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** điện ảnh, sang (vút trầm, click nhẹ, đập trầm, lấp lánh), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Không đặt card đục, waveform, checklist hay khối chữ lớn lên mắt, mũi, miệng; graphic rộng trên ~35% khung hoặc chạm mặt thì chuyển sang full nền đen–vàng.
- Nội dung 1–3 dòng ưu tiên đặt ở 1/3 trên, hạ crop A-roll để mặt nằm dưới graphic.
- Phụ đề karaoke một hàng, tối đa 5 từ, từ đang nói đổi vàng, luôn tách khỏi card và tránh vùng UI.
- Không để A-roll lóe dưới 2 giây giữa hai graphic toàn màn hình.
- Nền full graphic phải có gradient nâu–đen, glow hổ phách, lưới/hạt rất nhẹ và drift 2–5 px; không dùng đen phẳng; đỏ chỉ cho cảnh báo.
- Graphic vào bằng spring mềm, trượt 30–70 px, scale nhỏ, sau đó vẫn drift/breathe 2–5 px; zoom A-roll 100/108/tối đa 115% theo beat.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
