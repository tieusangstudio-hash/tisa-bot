# Chặng 7 · Brief ảnh giao nhân sự thiết kế

Mục tiêu: người làm ảnh (nhân viên, freelancer, hoặc chính học viên dùng AI) **chỉ cần đọc 1 tệp là làm được hết ảnh của tháng**, không phải hỏi lại.

## Phần đầu tệp: thông tin chung (1 lần)
- Thương hiệu, ngành, 1 câu định vị.
- **Bộ nhận diện**: màu chính, màu phụ (mã HEX nếu có trong `01-ho-so/04-thuong-hieu-noi-dung.md` hoặc `thuong-hieu.json` của cộng sự Thiết Kế Thương Hiệu Pro), font, vị trí và kích thước logo, có dùng ảnh người đại diện không.
- 3 chân dung đã chốt (tên gợi nhớ + 1 câu) để chọn người mẫu, bối cảnh đúng khách. Người trong ảnh là người Việt hoặc châu Á, đúng tuổi và hoàn cảnh của chân dung.
- Kích thước chuẩn: bài dọc 1080x1350 (4:5, ưu tiên), vuông 1080x1080, story/reels 1080x1920 (9:16), ảnh bìa video 1080x1920. Xuất PNG/JPG nét, chữ trên ảnh không quá 20% diện tích.
- Quy tắc chung: nội dung quan trọng đặt giữa khung (Facebook cắt mép khi hiện ở bảng tin); logo dùng tệp logo thật, không để AI vẽ logo; chữ tiếng Việt đúng dấu (không để AI vẽ chữ, chữ đặt bằng phần mềm thiết kế), không che mặt người, logo góc cố định, khối thông tin liên hệ chỉ đặt ở ảnh bài chuyển đổi.
- Lịch giao: ảnh tuần 1 xong trước ngày..., tuần 2 trước ngày...

## Mỗi bài một thẻ brief
```
### Bài 07 · Thứ Hai 14/12 · 8h00 · Tầng 1 Nhận thức · Chị Hạnh văn phòng
- Định dạng: ảnh đơn dọc 1080x1350 | album 3 ảnh | carousel 5 trang | video 9:16 30 giây
- Mục đích hình: (khách lướt qua phải cảm thấy gì / hiểu gì trong 1 giây)
- Ý tưởng hình: mô tả bối cảnh, nhân vật, hành động, góc chụp, ánh sáng
- Chữ trên ảnh: TIÊU ĐỀ chính (khoảng 7 chữ, chữ dài để trong caption) · dòng phụ (tối đa 12 chữ) · nhãn/huy hiệu
- Bố cục: chữ trên/dưới/trái, chỗ đặt sản phẩm, logo góc...
- Màu và cảm xúc: tông..., cảm giác...
- Tư liệu có sẵn: ảnh sản phẩm thật số..., ảnh feedback thật (nằm ở ...), hoặc [CẦN CHỤP: ...]
- Mẫu tham khảo: (link hoặc mô tả phong cách)
- Prompt AI (nếu tạo ảnh AI): prompt tiếng Anh, đủ chủ thể, bối cảnh Việt Nam, ánh sáng, góc máy, tỷ lệ khung, "no text"
- Video (nếu có): danh sách cảnh, ai quay, lời thoại ở tệp bài 07
- Caption đi kèm: xem 05-bai-viet/bai-07.md
```
- Ảnh có chữ: chữ lấy đúng từ bài, ngắn hơn bài. Ảnh tầng 4: có giá/ưu đãi/hạn chỉ khi học viên đã xác nhận.
- Prompt AI: ghi tiếng Anh (công cụ ảnh hiểu tốt hơn), luôn có "Vietnamese" hoặc "Southeast Asian" cho người, "no text, no letters" vì chữ sẽ đặt sau. Có ảnh thật của người đại diện hoặc sản phẩm thì ghi "dùng ảnh thật số X làm tham chiếu, giữ đúng mặt/sản phẩm".

## Đầu ra
- `06-brief-anh-cho-thiet-ke.md` (phần chung + 30 thẻ).
- `06-brief-anh-cho-thiet-ke.csv` qua `xuat_bang.py` từ bảng tóm tắt cuối tệp (cột: STT, Ngày, Giờ, Định dạng, Kích thước, Chữ trên ảnh, Ý tưởng hình, Tư liệu cần, Hạn giao, Trạng thái).
- Gợi ý cách giao: gửi tệp md/CSV qua Zalo cho nhân sự, hoặc tạo Google Sheets (`ts-bang-tinh-excel`). Học viên muốn em làm ảnh luôn: chuyển qua cộng sự **Thiết Kế Thương Hiệu Pro** hoặc `ts-thiet-ke-anh-quang-cao` (tốn credit thì báo trước số ảnh).
- Nhắc học viên: lịch đăng giờ vàng, có thể hẹn giờ đăng trên Meta Business Suite.
