---
name: tisa-edit-04-kem-vang-bien-tap
description: "Mẫu edit video Kem Vàng Biên Tập (TISA EDIT 04): tone #D6B63E trên #171711, chữ Be Vietnam Pro đậm, xuất hiện mở màn, lật 3D như mở cửa, rủ xuống từ bản lề trên, phóng từ mờ sang nét, bay từ chiều sâu ra, hiện dần; chuyển cảnh lóa sáng ống kính, phóng nhòe; âm thanh điện ảnh, sang (vút trầm, click nhẹ, đập trầm, lấp lánh). Hợp: thương hiệu cá nhân sang trọng, chia sẻ quan điểm, phong cách sống. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-04, kem vàng biên tập, edit video kem vàng biên tập, mẫu edit 04."
---

# TISA EDIT 04 · Kem Vàng Biên Tập

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-04"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "vlog", "muc": -18}`. Nền graphic toàn màn hình mặc định: `cham`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `04-editorial-gold`** (nằm ở `../tisa-dao-dien-edit/motion/goi/04-editorial-gold`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: EG01 Tiêu đề phân lớp, EG02 Phụ đề trắng–vàng, EG03 Hướng dẫn có video nhỏ, EG04 Thẻ lợi ích nền kem, EG05 Thẻ lợi ích nền đen, EG06 Ba câu hỏi nền vàng, EG07 Lưới bốn thẻ xuất hiện lần lượt, EG08 Cộng đồng + người nói, EG09 Tư liệu + cửa sổ người nói, EG10 Bộ ba ảnh chồng lớp, EG11 Lịch tuần nền vàng, EG12 CTA chữ nghiêng vàng, EG13 Trích dẫn có khoảng trắng, EG14 So sánh trước và sau, EG15 Mở chương nền đen, EG16 Quy trình theo trục dọc, EG17 Màn hình + video nhỏ, EG18 Danh sách lợi ích, EG19 Con số tăng dần, EG20 Tên và vai trò

## Chất riêng của mẫu
- **Màu:** nhấn `#D6B63E` · phụ `#F2DC7A` · tối `#171711` · sáng `#FFFFFF` · nền kem `#F8F5EC`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện mở màn, lật 3D như mở cửa, rủ xuống từ bản lề trên, phóng từ mờ sang nét, bay từ chiều sâu ra, hiện dần; nhịp ×1.2 (chậm, sang); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** lóa sáng ống kính, phóng nhòe ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** điện ảnh, sang (vút trầm, click nhẹ, đập trầm, lấp lánh), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Mặc định dọc 1080×1920, 30 fps; chữ trắng Be Vietnam Pro phối Lora nghiêng vàng, nền kem/đen/vàng, thẻ ảnh bo góc nghiêng nhẹ, bóng mềm.
- Một ý quan trọng dùng một graphic có chức năng rõ; không ép dùng cả 20 mẫu.
- Phụ đề theo cụm ý, mỗi cụm chỉ một phần nhấn vàng, các dòng trắng làm câu nền; không karaoke từng từ, không đổi lời khi nhấn.
- Graphic vào khoảng 0.25–0.45 giây, phần tử con vào theo lượt rồi đứng đọc 2.5–6 giây tùy lượng chữ; tránh xoay quá mạnh.
- Thẻ lớn đã thay nhiệm vụ phụ đề thì ẩn phụ đề; không chồng hai khối chữ cạnh tranh; giữ mặt và tay quan trọng thoáng.
- SFX có chủ ý (ưu tiên whoosh-soft, paper, tick, Kenney click/select), gain thấp 0.08–0.16, không thêm tiếng cho mọi từ.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
