# Chặng 2 · Hướng phong cách

## Đưa 3 hướng
`python scripts/tra_cuu.py nganh "<ngành>"` → cột `huong_goi_y` có 3 mã hướng. Xem chi tiết từng hướng: `tra_cuu.py phong-cach <mã>` (màu, font, kiểu logo, prompt tiếng Anh). Có thể thay 1 hướng bằng hướng "bất ngờ" nếu hợp khách hàng.

Mẫu tin:
> **Chặng 2/9 · Hướng phong cách**
> 1️⃣ ✅ **Sang trọng cao cấp**: navy, vàng đồng, chữ có chân thanh mảnh. Hợp khách mua nhà giá cao, cần tin tưởng.
>    Tham khảo: <link dự án 1> · <link dự án 2> · [Xem thêm trên Pinterest](<link tìm kiếm>)
> 2️⃣ **Hiện đại tối giản**: …
> 3️⃣ **Ấm áp gần gũi**: …
> Anh/chị chọn số, trộn 2 hướng, hoặc gửi ảnh mẫu mình thích để em phân tích nhé.

## Link tham khảo
- `python scripts/tim_mau.py --nganh <mã ngành> --huong <mã hướng>` cho link tìm kiếm Behance, Pinterest, Dribbble, Google Hình ảnh.
- Tìm web thêm 2 đến 3 **dự án cụ thể** mỗi hướng (Behance `behance.net/gallery/...`, Dribbble `dribbble.com/shots/...`), ưu tiên thương hiệu Việt Nam hoặc châu Á cùng ngành. Mở thử từng link (Trình duyệt TISA hoặc tool đọc web), chỉ gửi link mở được và đúng nội dung.
- Không tải ảnh từ các trang đó về làm tài sản. Muốn làm moodboard: tạo ảnh AI theo hướng đã chọn (3 ảnh không chữ: chất liệu, không gian, sản phẩm), lưu `02-phong-cach/`, khai `anh.moodboard` trong `thuong-hieu.json` (brand board sẽ hiện).

## Học viên gửi ảnh mẫu
Lưu vào `01-tom-tat/anh-mau/`. Xem ảnh và phân tích thành bảng:

| Yếu tố | Thấy gì | Áp dụng cho mình |
|---|---|---|
| Kiểu logo | chữ / biểu tượng + chữ / huy hiệu / chữ lồng / linh vật | |
| Hình khối | góc cạnh, bo tròn, nét mảnh, khối đặc, hình học, vẽ tay | |
| Màu | 3 đến 5 mã HEX ước lượng, sáng/tối, tương phản | |
| Chữ | có chân / không chân / viết tay, đậm nhạt, giãn chữ | |
| Cảm giác | 3 từ | |
| Điều không nên lấy | chi tiết đặc trưng riêng của thương hiệu đó | |

Kết luận: "phong cách này gần hướng X, em giữ A, B; đổi C để thành của riêng anh/chị". Khi tạo ảnh có thể truyền ảnh mẫu làm tham chiếu phong cách, kèm câu "style reference only, create an original design".

Chốt → ghi hướng vào `ket-qua.md`, gợi ý màu ban đầu vào `thuong-hieu.json` (sẽ tinh chỉnh ở chặng 4).
