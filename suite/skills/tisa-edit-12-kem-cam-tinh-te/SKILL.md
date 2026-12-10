---
name: tisa-edit-12-kem-cam-tinh-te
description: "Mẫu edit video Kem Cam Tinh Tế (TISA EDIT 12): tone #DB512D trên #201B17, chữ Lora có chân, xuất hiện bay từ chiều sâu ra, phóng từ mờ sang nét, rủ xuống từ bản lề trên, mở màn, lật 3D như mở cửa, hiện dần; chuyển cảnh lóa sáng ống kính, phóng nhòe, nhuộm màu nhấn; âm thanh ấm, vui nhẹ (pop, ting, lấp lánh). Hợp: dịch vụ, bất động sản, spa, giới thiệu nhẹ nhàng tinh tế. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-12, kem cam tinh tế, edit video kem cam tinh tế, mẫu edit 12."
---

# TISA EDIT 12 · Kem Cam Tinh Tế

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-12"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "bds", "muc": -18}`. Nền graphic toàn màn hình mặc định: `cham`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `12-kem-cam`** (nằm ở `../tisa-dao-dien-edit/motion/goi/12-kem-cam`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

Các mẫu gốc: M01 Nhãn hook ba tầng, M02 Thanh trượt mức độ dễ, M03 Thẻ người mới và xác nhận, M04 Quy trình ba bước, M05 Quay màn hình có callout, M06 Chữ nhấn lợi ích, M07 Timeline nhiều track, M08 Bộ icon tính năng, M09 Trình duyệt và prompt, M10 Đường sáng quanh chủ thể, M11 Download vào timeline, M12 B-roll thẻ nổi và vòng sáng, M13 Hai nhãn nhấn theo cụm ý, M14 Montage mẫu trượt ngang, M15 Thẻ ngành thu gọn, M16 Tùy chỉnh và chat nhập chữ, M17 Đường dẫn hỗ trợ, M18 CTA ba tầng

## Chất riêng của mẫu
- **Màu:** nhấn `#DB512D` · phụ `#E9B862` · tối `#201B17` · sáng `#FFFFFF` · nền kem `#F5EFE2`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện bay từ chiều sâu ra, phóng từ mờ sang nét, rủ xuống từ bản lề trên, mở màn, lật 3D như mở cửa, hiện dần; nhịp ×1.25 (chậm, sang); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** lóa sáng ống kính, phóng nhòe, nhuộm màu nhấn ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** ấm, vui nhẹ (pop, ting, lấp lánh), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** ô màu nhấn trên từ đang nói.

## Quy tắc của phong cách
- Khung 9:16 1080×1920, 30 fps; bảng màu kem/cam/đen/trắng; Lora cho tiêu đề, Be Vietnam Pro cho nhãn.
- Graphic diễn giải đúng câu đang nói, xuất hiện rồi giữ đủ lâu để đọc; tránh chuyển động lặp gây nhiễu chữ.
- Luân phiên ba bố cục: A-roll toàn khung (overlay), graphic trên – người dưới (split), graphic/B-roll toàn khung (full).
- Mỗi cụm ngữ nghĩa quan trọng chỉ 1 graphic; không dùng đủ 18 mẫu chỉ để lấp timeline; scenes không chồng nhau.
- Tiêu đề tối đa 2 dòng, nhãn tối đa 2 dòng, CTA ngắn; giữ chữ tránh mép phải và vùng nút nền tảng phía dưới; không che mặt.
- Không thêm CTA bán hàng, số liệu hay tuyên bố ngoài nguồn; M05/M14 dùng ảnh thật thì không lấy demo làm bằng chứng.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
