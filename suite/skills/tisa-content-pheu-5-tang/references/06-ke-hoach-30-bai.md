# Chặng 5 · Lên 30 ý tưởng content cho tháng này

## Câu hỏi mở chặng (bắt buộc hỏi, không tự làm)
Sau khi chốt phong cách viết:
> Giọng viết đã chốt rồi ạ ✅. Anh/chị có muốn em lên **30 content chi tiết để triển khai cho tháng này** không?
> 1. ✅ Có, lên đủ 30 bài từ ngày [mai] (mỗi ngày 1 bài)
> 2. Lên 15 bài trước (2 tuần)
> 3. Chọn số bài và ngày bắt đầu khác

Hỏi thêm nếu chưa biết: ngày bắt đầu, có ngày nghỉ không đăng, sự kiện trong tháng (lễ, khai trương, sinh nhật thương hiệu, ngày lương), ưu đãi tháng này, có quay được video không (ai quay, bao nhiêu video/tuần).

## Cách lên 30 ý tưởng
1. Chia tầng theo tỷ lệ trong `03-pheu-5-tang.md` (mặc định 8 · 8 · 7 · 5 · 2), điều chỉnh theo tình trạng trang.
2. Chia đều 3 chân dung đã chốt (mỗi tệp khoảng 9 đến 10 bài; tệp điểm cao nhất được nhiều hơn 1 đến 2 bài). Một số bài tầng 2, 4 có thể chung cho nhiều tệp.
3. Xoay định dạng: ảnh → giới thiệu sản phẩm → video (khoảng 12 · 8 · 10).
4. Giờ đăng theo khung giờ vàng và tầng.
5. Lịch tuần mẫu (lặp 4 tuần, xê dịch theo sự kiện):
   - T2: tầng 1 (ảnh) · T3: tầng 2 (video) · T4: tầng 3 (feedback) · T5: tầng 2 (giới thiệu SP) · T6: tầng 4 (ưu đãi, 20h) · T7: tầng 1 (video nhẹ, 16h) · CN: tầng 3 hoặc 5.
   - Tuần 1 nặng tầng 1, 2 (làm ấm); tuần 3, 4 tăng tầng 3, 4; tầng 4 rơi vào ngày lương, cuối tuần, trước lễ.
6. Mỗi ý tưởng dùng **một nỗi đau hoặc khao khát cụ thể** lấy từ chân dung, không lặp nỗi đau 2 bài liên tiếp, không lặp kiểu hook quá 3 lần/tháng.
7. Dùng sự kiện, mùa vụ tháng này (tra lịch: lễ, Tết, mùa cưới, mùa tựu trường...).
8. Chừa 2 đến 3 ô `Linh hoạt` cho bài phản ứng nhanh (xem tệp phễu).

## Bảng 30 ý tưởng (đầu ra)
Ghi vào `04-ke-hoach-30-bai.md`, đúng các cột sau (script `xuat_bang.py` chuyển ra CSV mở Excel):

| STT | Ngày | Thứ | Giờ | Tầng | Chân dung | Định dạng | Tiêu đề / Hook | Ý chính (1 câu) | Nỗi đau / Khao khát dùng | CTA | Hình ảnh / Video cần | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|---|---|---|

- `Tầng` ghi `1 Nhận thức`, `2 Quan tâm`, `3 Cân nhắc`, `4 Chuyển đổi`, `5 Hậu mãi`.
- `Trạng thái`: `Ý tưởng` → `Đã duyệt` → `Đã viết` → `Đã có ảnh` → `Đã đăng`.
- Dưới bảng: thống kê số bài theo tầng, theo chân dung, theo định dạng (để học viên thấy đã cân).

## Trình bày trong chat và duyệt
- Gửi tóm tắt theo tuần (4 bảng nhỏ hoặc danh sách), đường dẫn tệp đủ, tệp CSV.
- Hỏi: "Anh/chị duyệt cả 30 hay muốn đổi bài nào? Nói số bài + muốn đổi gì (ví dụ: bài 7 đổi sang video, bài 12 bỏ)."
- Học viên sửa: cập nhật bảng, ghi lý do vào sổ tay hiểu người dùng (ví dụ "không thích bài kiểu tranh luận").
- Duyệt xong đổi trạng thái `Đã duyệt`, lưu, sang chặng 6.
