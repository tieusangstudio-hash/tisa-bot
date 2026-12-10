---
name: tisa-edit-11-cam-kem-am-ap
description: "Mẫu edit video Cam Kem Ấm Áp (TISA EDIT 11): tone #ED8B26 trên #14151D, chữ Barlow Condensed nghiêng, xuất hiện bật lò xo, bật nảy 3D, rơi nảy, bung 3D nảy, rủ xuống từ bản lề trên, lật; chuyển cảnh lóa sáng ống kính, vút ngang; âm thanh ấm, vui nhẹ (pop, ting, lấp lánh). Hợp: danh sách công cụ, mẹo đời sống, nội dung ấm áp. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-11, cam kem ấm áp, edit video cam kem ấm áp, mẫu edit 11."
---

# TISA EDIT 11 · Cam Kem Ấm Áp

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-11"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "vlog", "muc": -18}`. Nền graphic toàn màn hình mặc định: `chuyen-mau`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `11-warm-flow`** (nằm ở `../tisa-dao-dien-edit/motion/goi/11-warm-flow`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

## Chất riêng của mẫu
- **Màu:** nhấn `#ED8B26` · phụ `#FFC974` · tối `#14151D` · sáng `#FFFFFF` · nền kem `#FFF4E4`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện bật lò xo, bật nảy 3D, rơi nảy, bung 3D nảy, rủ xuống từ bản lề trên, lật; nhịp ×1.0 (vừa); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** lóa sáng ống kính, vút ngang ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** ấm, vui nhẹ (pop, ting, lấp lánh), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** ô màu nhấn trên từ đang nói.

## Quy tắc của phong cách
- Mặc định 9:16 1080×1920, 30fps, phụ đề tiếng Việt, tông cam–kem; độ dài cảnh theo nghĩa câu (nhịp lớn 1,3–6s), không ép đều 3 giây.
- Chọn layout theo nghĩa: người nói cho nhận xét, thẻ số cho tên mục, B-roll cho tình huống, infographic cho luồng, panel cho đầu ra, CTA cho hành động; luân phiên talking/split/broll/graphic.
- Cam–kem–đen–trắng là nền tảng; đỏ chỉ cho tương phản/cảnh báo, xanh chỉ cho trạng thái hoàn tất.
- Headline đậm nghiêng và phụ đề nhỏ là hai cấp thông tin, không để hai câu tranh cùng vị trí; chữ quan trọng trong vùng x=100–930, y=190–1560.
- Sơ đồ reveal theo thứ tự đường → node → kết quả, các node cách nhau vài frame, kết quả được giữ đủ lâu để đọc.
- Phụ đề chỉ chứa lời nói thật, tối đa 2 dòng ≤48 ký tự/dòng; không thu nhỏ chữ quá mức, không thêm câu tự viết.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
