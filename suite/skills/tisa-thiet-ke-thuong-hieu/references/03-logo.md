# Chặng 3 · Logo

## Nguyên tắc
- AI chỉ vẽ **biểu tượng** (không chữ). Tên thương hiệu ghép bằng font thật ở bước lockup. Lý do: AI hay vẽ sai dấu tiếng Việt và chữ khó sửa.
- Ngoại lệ: tên ngắn không dấu (ví dụ "TISA", "3T") có thể nhờ AI vẽ chữ lồng/monogram, nhưng vẫn kiểm từng ký tự.
- Logo tốt: đơn giản, nhận ra khi thu nhỏ 32 px, 1 đến 3 màu, có ý nghĩa nói được trong 1 câu, đứng được ở bản 1 màu.

## Viết ý tưởng trước (gửi để duyệt nhanh, chưa tốn ảnh)
4 đến 6 ý, mỗi ý khác nhau về **ý nghĩa** chứ không chỉ khác màu. Nguồn ý: chữ cái đầu, sản phẩm, giá trị cốt lõi, địa danh, hình ảnh ẩn dụ. Ví dụ cà phê Sương Sớm (Đà Lạt):
> 1. Hạt cà phê có vầng bình minh · 2. Đồi chè và sương trong vòng tròn · 3. Hơi nước bốc từ tách · 4. Giọt cà phê ôm mặt trời trên ba dải sương ✅

Học viên duyệt ý (hoặc "làm hết") → tạo ảnh.

## Prompt biểu tượng (tiếng Anh)
```
Logo symbol only, absolutely no text and no letters [trừ khi ý tưởng dùng chữ cái]. 
{mô tả ý tưởng cụ thể: hình gì, ghép thế nào, khoảng trống âm bản ra sao}.
Style: {prompt_en của hướng phong cách}. Flat vector logo, {2 hoặc 3} colors only: {HEX chính} and {HEX nhấn}.
Perfectly centered on a plain solid white background, generous margin around the symbol,
crisp clean edges, consistent stroke weight, no gradients, no shadow, no 3D, no mockup, no frame.
```
- ChatGPT: `aspect_ratio: square`, `quality: high`. Gemini: `--ti-le 1:1`.
- Biểu tượng tròn, huy hiệu: thêm "fits inside a circle".
- Nét mảnh (monoline): thêm "monoline, uniform 6% stroke width" để không quá mảnh khi thu nhỏ.

Tạo xong: chép về `03-logo/phuong-an/<số>-<ten-y>.png`, mở xem từng ảnh (loại ảnh có chữ lạ, có bóng, bị cắt mép), rồi:
```
python scripts/ghep_luoi.py 03-logo/phuong-an/*.png --ra 03-logo/phuong-an/to-chon-logo.png --tieu-de "Phương án biểu tượng · {Tên}" --nhan "..." "..." --de-xuat 1
```
Gửi tờ chọn + 1 dòng ý nghĩa mỗi phương án + lý do đề xuất.

## Tinh chỉnh
Học viên muốn sửa: truyền ảnh đã chọn vào `images`, prompt "Keep the same logo design exactly, only {thay đổi}. Plain white background." Tối đa 3 vòng sửa mỗi lần, sau đó hỏi có muốn thử hướng khác không.

## Chốt và làm bộ logo
```
cp 03-logo/phuong-an/<chọn>.png 03-logo/chon/logo-chon.png
python scripts/logo_bien_the.py 03-logo/chon/logo-chon.png --ra 03-logo/bo-logo
```
Lần đầu chưa có SVG: `python scripts/logo_bien_the.py --cai-vtracer` rồi chạy lại.
Ra: `logo-mau-trong-suot.png`, `logo-trang.png` (nền tối), `logo-den.png`, `logo-1-mau.png` (giữ chi tiết bằng 2 sắc độ), `logo-den-dac.png`/`logo-trang-dac.png` (1 mực, phần sáng khoét rỗng, dùng khắc, thêu, dập), `logo-512px.png`, `logo-1024px.png`, `bieu-tuong-vuong-1024.png`, `icon-180.png`, `favicon-32.png`, `logo.svg`, `bo-logo.json` (màu trích được).
- Mở `logo-mau-trong-suot.png` kiểm: còn viền trắng thì chạy lại với `--nguong 40`; mất chi tiết sáng thì `--nguong 15`.
- Bản đặc 1 mực có thể mất phần màu sáng (ví dụ mái vàng). Cần bản 1 màu thật đẹp: nhờ AI vẽ lại chính logo đó "single color solid black on white, same shapes" rồi chạy với `--ban-mot-mau <ảnh đó>`.
- SVG là bản đổi tự động, đủ dùng cho web và in nhỏ. In bảng hiệu lớn: khuyên học viên nhờ thợ vẽ lại vector từ PNG 1024 (ghi rõ trong bàn giao).

## Ghép chữ (lockup)
Chọn font tên (chặng 4) rồi điền `logo.chu` trong `thuong-hieu.json`:
```json
"logo": {"kieu": "ghep", "anh": "03-logo/chon/logo-chon.png", "bo": "03-logo/bo-logo",
  "chu": {"noi_dung": "NHÀ ĐẸP 3T", "font": "Montserrat", "dam": 800, "gian_chu": 0.06, "in_hoa": true, "co_chu": 0.40, "mau": ""}}
```
`co_chu`: cỡ chữ so với chiều cao biểu tượng (0.35 đến 0.55). `mau` để trống = màu chính. Chạy `python scripts/dung.py <dự án> logo`, gửi `03-logo/bo-logo-tong-hop.png`. Thử 2 đến 3 font cho tên nếu học viên phân vân (đổi `font`, chạy lại, ghép bằng `ghep_luoi.py`).

`logo.kieu`: `ghep` (biểu tượng + chữ dựng) · `anh` (logo có sẵn chữ, dùng nguyên ảnh) · `chu` (chỉ chữ, không biểu tượng).
