---
name: tisa-edit-05-vang-navy-giai-thich
description: "Mẫu edit video Vàng Navy Giải Thích (TISA EDIT 05): tone #FFD640 trên #07111F, chữ Anton cao hẹp, xuất hiện bật lò xo, dựng 3D từ mặt phẳng, bật nảy 3D, rơi nảy, rủ xuống từ bản lề trên, lật; chuyển cảnh vút ngang, nhuộm màu nhấn, lia 3D; âm thanh ấm, vui nhẹ (pop, ting, lấp lánh). Hợp: giải thích kiến thức, sơ đồ, so sánh, giáo dục. Dùng cùng lõi tisa-dao-dien-edit: phân tích như đạo diễn, gửi bản đề xuất để duyệt, rồi dựng 1080p có graphic, B-roll, phụ đề, nhạc, SFX. Từ khóa: tisa-edit-05, vàng navy giải thích, edit video vàng navy giải thích, mẫu edit 05."
---

# TISA EDIT 05 · Vàng Navy Giải Thích

Mẫu phong cách cho video người nói (talking-head) và video sản phẩm. **Bộ não và lõi dựng** nằm ở skill `tisa-dao-dien-edit` — skill này chỉ chọn sẵn phong cách.

## Cách dùng
1. Cần có skill **`tisa-dao-dien-edit`** cài cùng chỗ (thư mục anh em `../tisa-dao-dien-edit`). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
2. Làm **đúng quy trình 7 bước** của `tisa-dao-dien-edit` (2 câu hỏi → nhận video → phân tích đạo diễn + BẢN ĐỀ XUẤT → **chờ DUYỆT** → dựng → tự kiểm → gửi).
3. Trong `ke-hoach.json` đặt `"phong_cach": "tisa-edit-05"`. Lõi tự lấy màu, font, nền, phụ đề, chuyển động, chuyển cảnh và chất âm của mẫu này (file đầy đủ: `phong-cach.json` cạnh file này).
4. Nhạc gợi ý: `"nhac": {"file": "kien-thuc", "muc": -18}`. Nền graphic toàn màn hình mặc định: `luoi`.
5. Người dùng muốn xem trước: gửi `demo/demo.mp4` (30 giây dựng thật) và `demo/graphic.jpg` (26 kiểu graphic vẽ bằng chính bộ motion riêng của mẫu này, trên nền người nói).

## Motion graphic gốc của mẫu
Dùng chính **bộ motion graphic gốc `05-gold-explain`** (nằm ở `../tisa-dao-dien-edit/motion/goi/05-gold-explain`): lõi tự đổi từng graphic trong kế hoạch (tiêu đề, từ khóa, checklist, so sánh, đếm số, CTA…) sang mẫu gốc tương ứng qua `khop.py`, vẽ thành lớp trong suốt rồi ghép vào video: né mặt, không đè graphic khác, thêm xuất hiện 3D, ánh sáng quét, bóng đổ, SFX. Mẫu gốc dạng toàn màn hình thay khung hình (giọng vẫn chạy, người nói hiện trong khung tròn) và có chuyển cảnh. Graphic nào bộ gốc không có mẫu hợp thì lõi vẽ bản cùng màu. Gọi thẳng một mẫu gốc: `{"mau": "goc:<MÃ>", "noi_dung": {...props của mẫu...}}`. Máy chưa có Node.js thì lõi tự dùng graphic vẽ sẵn cùng màu.

## Chất riêng của mẫu
- **Màu:** nhấn `#FFD640` · phụ `#FFAA24` · tối `#07111F` · sáng `#FFFFFF`. Chữ trên nền màu nhấn tự đổi sang màu đọc rõ.
- **Chuyển động:** xuất hiện bật lò xo, dựng 3D từ mặt phẳng, bật nảy 3D, rơi nảy, rủ xuống từ bản lề trên, lật; nhịp ×1.0 (vừa); graphic đứng yên thì "thở" nhẹ.
- **Chuyển cảnh:** vút ngang, nhuộm màu nhấn, lia 3D ở mỗi lần đổi bố cục / vào–ra B-roll / graphic toàn màn hình.
- **Nâng cấp:** ánh sáng quét qua graphic ngay khi chạm chỗ, bóng đổ chiều sâu, graphic "thở" nhẹ khi đứng yên.
- **Khung hình:** chạy cả 16:9 và 9:16; người nói trong khung tròn luôn ở chính giữa, cỡ 3/4 (đầu + vai + ngực).
- **Âm thanh:** ấm, vui nhẹ (pop, ting, lấp lánh), lấy từ kho SFX chọn lọc, canh đỉnh tiếng đúng lúc graphic chạm chỗ.
- **Phụ đề:** từ đang nói đổi màu nhấn, viền tối.

## Quy tắc của phong cách
- Giữ tiếng và ý người nói, giữ tỷ lệ nguồn; không tự crop dọc, tăng tốc, đổi giọng, cắt nội dung hay viết lại lời.
- Không ép đủ 20 mẫu: graphic phải đúng nghĩa câu nói; chữ nhấn 1–3s, sơ đồ 4–8s, xen đoạn nguồn sạch; không thêm zoom/flash/chuyển cảnh mọi câu.
- GE01/02 chọn bên trống theo vị trí mặt; GE04–06 đặt dưới vùng mặt; GE07–18 dùng nền video nguồn blur/tối hoặc nền riêng.
- Số mục: GE08 đúng 2, GE12 đúng 3, các danh sách khác 2–4; mốc từng mục (atMs/completeMs/stepMs) khớp lời nói.
- GE14 cần đủ left/right; GE15 phải là 2 ảnh thật (cấm ảnh demo); GE16 chỉ dùng số liệu có nguồn; GE20 CTA thật.
- Phụ đề tối đa 2 dòng, 34 ký tự/dòng (dọc) hoặc 65 (ngang), đặt 18% từ đáy; không trùng chữ template, không che mắt/miệng; chỉnh wrap/font thay vì bỏ chữ.

## Luôn giữ (từ lõi)
- Graphic **không che mặt** người nói (lõi tự né: sang bên → trên đầu → dưới cằm).
- B-roll người Việt/châu Á, bối cảnh Việt Nam, cùng tone màu mẫu này; không cảnh nước ngoài.
- Ảnh bìa tự thiết kế sáng tạo từ chính video đã dựng, theo màu và font mẫu này; khổ theo video.
