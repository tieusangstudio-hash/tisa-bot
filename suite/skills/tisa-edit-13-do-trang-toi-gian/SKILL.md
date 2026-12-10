---
name: tisa-edit-13-do-trang-toi-gian
description: "Mẫu edit video Đỏ Trắng Tối Giản (TISA EDIT 13): tone #C81024 trên #1A2428, chữ Be Vietnam Pro đậm, xuất hiện mở màn, trượt lên, đóng dấu, dựng 3D từ mặt phẳng, mở từ giữa, mở như cánh cửa; chuyển cảnh vút ngang, chớp sáng; âm thanh mạnh, dứt khoát (vút, đập, pop). Hợp: hướng dẫn, quy trình, kêu gọi hành động rõ ràng, tối giản. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-13, đỏ trắng tối giản, edit video đỏ trắng tối giản, mẫu edit 13."
---

# TISA EDIT 13 · Đỏ Trắng Tối Giản

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-13"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `soc`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `13-red-white`** (nằm ở `../tisa-dao-dien-edit/motion/goi/13-red-white`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: M01 Phụ đề ba tầng, M02 Từ khóa nền đỏ, M03 Lợi ích chữ nổi, M04 Bước làm + điện thoại, M05 Công cụ âm thanh, M06 Danh mục trượt ngang, M07 Lưu video / CTA, M08 Tên người / lower third, M09 Trích dẫn hai dòng, M10 Checklist lần lượt, M11 Bộ đếm lợi ích, M12 So sánh hai cột, M13 Khung demo điện thoại, M14 Lưới portfolio, M15 Mở chương / chapter, M16 Gạch nhấn mở ngang, M17 Chuyển cảnh giấy trắng, M18 Theo dõi / kết video

## Chất riêng của mẫu
- **Màu:** nhấn `#C81024` · phụ `#FFFFFF` · tối `#1A2428` · sáng `#FFFFFF` · nền kem `#F8F5F0`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện mở màn, trượt lên, đóng dấu, dựng 3D từ mặt phẳng, mở từ giữa, mở như cánh cửa; nhịp ×0.9 (nhanh, dứt khoát); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** vút ngang, chớp sáng ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** mạnh, dứt khoát (vút, đập, pop), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** ô màu nhấn trên từ đang nói.

## Quy tắc của phong cách
- Video dọc 1080×1920, 30fps; cắt theo câu và ý nghĩa, không cắt mất âm đầu/cuối.
- Chỉ nhấn 1–4 từ khóa bằng thanh đỏ, không phủ đỏ mọi từ; chữ dài thì tự giảm cỡ, không kéo giãn, giữ đủ dấu.
- Chuyển động vào 0,25–0,45s, trễ giữa các tầng 0,08–0,16s, ra 0,18–0,25s; slide ngang gắn với đổi nhóm ý.
- Thẻ graphic M03–M06, M10–M15 dùng khi đổi khái niệm/số/quy trình/CTA; M01, M02, M07, M08, M16–M18 là overlay trên video.
- Phụ đề bám đúng lời thực, tối đa 2 dòng, chừa vùng giao diện nền tảng; soát tên riêng, tên app, con số.
- SFX chỉ ở đổi thẻ, nhấn số, click thao tác hoặc CTA; âm lượng 0,15–0,30, không gán vào mọi từ; giữ tiếng nguồn khi chèn B-roll.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
