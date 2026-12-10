---
name: tisa-edit-03-vang-he-thong
description: "Mẫu edit video Vàng Hệ Thống (TISA EDIT 03): tone #F4DA68 trên #101216, chữ Anton cao hẹp, xuất hiện dựng 3D từ mặt phẳng, bay từ chiều sâu ra, mở như cánh cửa, trượt lên, mở từ giữa, lật 3D như mở cửa; chuyển cảnh lia 3D, nhuộm màu nhấn, phóng nhòe; âm thanh điện ảnh, sang (vút trầm, click nhẹ, đập trầm, lấp lánh). Hợp: hệ thống kinh doanh, quy trình, chiến lược, nội dung cao cấp. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-03, vàng hệ thống, edit video vàng hệ thống, mẫu edit 03."
---

# TISA EDIT 03 · Vàng Hệ Thống

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-03"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `soc`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `03-gold-system`** (nằm ở `../tisa-dao-dien-edit/motion/goi/03-gold-system`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: GS01 Chữ nhấn theo ý, GS02 Tên chương trình, GS03 Tiêu đề chương, GS04 Phụ đề trắng–vàng, GS05 Dải nhấn màu vàng, GS06 Gạch chân từ khóa, GS07 Câu hỏi chi phí, GS08 Checklist 3 hàng, GS09 Sơ đồ 3 bước, GS10 Second Brain – thẻ chồng, GS11 Nghiên cứu thị trường, GS12 Demo trước–sau, GS13 Hai màn hình điện thoại, GS14 Trang bán hàng, GS15 Màn hình trước ngực, GS16 Bảng chi phí–doanh thu, GS17 Card cộng đồng, GS18 Card kết quả khách hàng, GS19 So sánh thời gian, GS20 Lộ trình 4 bước, GS21 Con số nhấn mạnh, GS22 Câu chốt trung tâm, GS23 CTA chỉ link, GS24 CTA kết video

## Chất riêng của mẫu
- **Màu:** nhấn `#F4DA68` · phụ `#FF4238` · tối `#101216` · sáng `#F7F7F0`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện dựng 3D từ mặt phẳng, bay từ chiều sâu ra, mở như cánh cửa, trượt lên, mở từ giữa, lật 3D như mở cửa; nhịp ×1.1 (chậm, sang); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** lia 3D, nhuộm màu nhấn, phóng nhòe ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** điện ảnh, sang (vút trầm, click nhẹ, đập trầm, lấp lánh), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Giữ người, giọng và ý nguồn; không tự tăng tốc, cắt câu hay đổi giọng; mặc định không nhạc nền.
- Giữ tỷ lệ video nguồn trừ khi người dùng yêu cầu đổi; bộ mẫu thiết kế cho 9:16, người nói ở trên, thông tin ở vùng ngực.
- Chọn mẫu đồ họa theo nghĩa câu nói, mức vừa phải; không ép cả 24 mẫu vào một video.
- Phụ đề theo cụm ý, tối đa 2 dòng, ≤38 ký tự/dòng (dọc); không để phụ đề chồng lên graphic nếu chưa kiểm tra bố cục.
- Mẫu minh chứng (GS13/16/17/18/19/21) phải dùng ảnh, số liệu thật và có ghi chú nguồn; ảnh demo không phải bằng chứng, không bật demo để qua kiểm tra.
- B-roll và screen recording phải là file thật đúng ngữ cảnh câu đang nói; âm B-roll tắt, giữ giọng người nói.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
