# Chặng 4 · Màu và font

## Bảng màu 5 vai
| Vai | Dùng cho | Gợi ý chọn |
|---|---|---|
| `chinh` | Màu nhận diện, nền khối lớn, tiêu đề | Màu chủ đạo của logo |
| `phu` | Khối phụ, nền nhạt, biểu đồ | Cùng họ màu chính, nhạt hơn, hoặc màu thứ 2 của logo |
| `nhan` | Nút bấm, con số, điểm nhấn (≤ 5% diện tích) | Tương phản với màu chính |
| `nen` | Nền trang | Trắng ngà, kem, xám rất nhạt |
| `toi` | Chữ nội dung, nền tối | Gần đen, ngả theo màu chính |
- Lấy màu từ `bo-logo.json` (script in ra sau `logo_bien_the.py`), làm tròn về mã đẹp.
- Kiểm tương phản: `dung.py` tự cảnh báo khi chữ trên màu nhấn khó đọc. Chữ thường trên nền cần tỉ lệ ≥ 4.5.
- Tra bảng màu theo cảm xúc: `tra_cuu.py bang-mau "trust calm"`.
- Đưa 2 đến 3 phương án bảng màu khi học viên phân vân: đổi `mau` trong `thuong-hieu.json`, dựng `brand-board` từng bản, ghép bằng `ghep_luoi.py`.

## Font
Cặp font = 1 font tiêu đề (có cá tính) + 1 font nội dung (dễ đọc). Tùy chọn 1 font điểm nhấn (viết tay, trang trí) cho câu ngắn.

**Nguồn font, theo thứ tự ưu tiên cho logo và ấn phẩm của khách:**
1. Google Fonts có tiếng Việt (`tra_cuu.py font`, 41 font đã kiểm): miễn phí thương mại, an toàn nhất.
2. Kho font TISA nhóm `tu-do` (miễn phí thương mại).
3. Kho TISA nhóm `chua-ro`: đẹp, Việt hóa đầy đủ, nhưng **chưa rõ giấy phép thương mại**. Được dùng để học viên xem thử, làm bài đăng nội bộ. Dùng cho logo hay in ấn bán hàng: nói rõ cần kiểm giấy phép hoặc mua bản quyền với tác giả gốc.
4. Nhóm `can-mua` (Gotham, Futura, Gilroy, Proxima Nova, SF, Helvetica...): font thương mại, chỉ dùng khi khách đã có bản quyền.

**Kho font TISA:**
```
python scripts/kho_font.py liet-ke                       # tất cả, có mã K/C/V/T/H và nhãn giấy phép
python scripts/kho_font.py liet-ke sang-trong-cao-cap    # theo hướng phong cách
python scripts/kho_font.py liet-ke viet-tay
python scripts/kho_font.py css K05 V12                   # @font-face (dùng mã hoặc tên)
```
Mã: K không chân · C có chân · V viết tay · T trang trí · H họa tiết (không gõ chữ). Bảng mẫu có sẵn trong `mau-font/` (gửi ảnh cho học viên chọn). `dung.py` tự lấy font trong kho nếu tên font trùng tên trong kho, không thì lấy Google Fonts.

Mẫu tin chọn font:
> **Chặng 4/9 · Font chữ**
> 1️⃣ ✅ Montserrat + Be Vietnam Pro: hiện đại, chắc chắn, miễn phí thương mại
> 2️⃣ Playfair Display + Be Vietnam Pro: sang, có chân, hợp cao cấp
> 3️⃣ iCiel Novecento + Lato (kho TISA): sang kiểu tạp chí. Lưu ý: chưa rõ giấy phép thương mại
> [ảnh mẫu 3 cặp]

Chốt → `font.tieu_de`, `font.than`, `font.diem_nhan`, `font.dam_tieu_de` và `logo.chu.font`.

## Brand board
`python scripts/dung.py <dự án> brand-board` → `04-mau-chu/brand-board.png` (logo trên 2 nền, 5 màu có HEX/RGB/CMYK, thang màu, font, tính cách, nút mẫu, ảnh đại diện/app icon/favicon). Có ảnh moodboard thì brand board hiện thay phần app icon.
