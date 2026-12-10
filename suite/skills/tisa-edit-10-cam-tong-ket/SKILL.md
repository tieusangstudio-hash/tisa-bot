---
name: tisa-edit-10-cam-tong-ket
description: "Mẫu edit video Cam Tổng Kết (TISA EDIT 10): tone #F5A623 trên #101114, chữ Be Vietnam Pro nghiêng đậm, xuất hiện lướt lật như lá bài, xoay 3D ba trục, trượt ngang, đóng dấu, mở như cánh cửa, bung 3D nảy; chuyển cảnh vút ngang, xoay nhòe; âm thanh mạnh, dứt khoát (vút, đập, pop). Hợp: recap sự kiện, tổng kết khóa học, highlight. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-10, cam tổng kết, edit video cam tổng kết, mẫu edit 10."
---

# TISA EDIT 10 · Cam Tổng Kết

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-10"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "vlog", "muc": -18}`. Nền graphic toàn màn hình mặc định: `luoi`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `10-recap-cam`** (nằm ở `../tisa-dao-dien-edit/motion/goi/10-recap-cam`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: M01 Hook hai dòng, M02 Phụ đề tóm ý, M03 Thẻ số đếm, M04 Bản đồ địa điểm, M05 Collage ba khung, M06 B-roll dọc bo góc, M07 B-roll ngang nền mờ, M08 B-roll công nghệ, M09 Luận điểm nền lưới, M10 Phụ đề điều kiện, M11 Thẻ thực hành, M12 Thẻ đơn vị đồng hành, M13 Quà tặng nền lưới, M14 Từ khóa xếp lớp, M15 Chuyển cảnh dải ngang, M16 Badge kết thúc, M17 So sánh hai cách làm, M18 Checklist ba bước

## Chất riêng của mẫu
- **Màu:** nhấn `#F5A623` · phụ `#183448` · tối `#101114` · sáng `#fffaf3`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện lướt lật như lá bài, xoay 3D ba trục, trượt ngang, đóng dấu, mở như cánh cửa, bung 3D nảy; nhịp ×0.8 (nhanh, dứt khoát); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** vút ngang, xoay nhòe ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** mạnh, dứt khoát (vút, đập, pop), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Lời nói là trục: đổi hình theo ý nghĩa; A-roll có thể 4–6s, B-roll/card 2–5s; không ép cắt theo nhạc.
- Chữ tóm ý chọn lọc, không karaoke từng từ: dòng dẫn trắng nhỏ, dòng chính cam lớn, đậm nghiêng có bóng tối.
- Tránh che mắt/mặt; vùng chữ khởi điểm x 90–930, y 180–1620; vùng an toàn trái 90, phải 150, trên 180, dưới 300.
- Khung sườn: M01 hook, M02/M10 caption, M06/M07 B-roll, M09 luận điểm, M16 kết; chỉ thêm M03/M04/M05/M12/M13 khi nội dung thật cần, không ép đủ 18 mẫu.
- B-roll dọc/ngang giữ tỷ lệ trong card bo góc, nền ngoài mờ tối; giữ giọng nói khi hình chuyển sang B-roll.
- Animation ngắn, stagger, easing mềm; không zoom/bounce mạnh mọi cảnh; glitch dải ngang dùng thưa ~0.3–0.4s quanh cut.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
