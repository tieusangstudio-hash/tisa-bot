# Chặng 5 đến 8 · Ứng dụng

## Kích thước (đã cài sẵn trong `dung.py`)
| Hạng mục | Khổ | Lưu ý |
|---|---|---|
| Ảnh đại diện | 1080x1080 | Bị cắt tròn: logo nằm giữa, chừa lề 15% |
| Bìa Facebook | 1640x624 | Điện thoại chỉ hiện giữa khoảng 1110x624; chữ, logo trong vùng giữa 1000x400. Xem `bia-facebook-xem-thu.png` |
| Banner YouTube | 2560x1440 | Vùng an toàn mọi thiết bị 1546x423 ở giữa |
| Thumbnail YouTube | 1280x720 | Chữ to, ≤ 6 từ, mặt người nếu có |
| Bìa Zalo OA | 1500x844 | |
| Chữ ký email | 1200x360 PNG + HTML | Bản HTML: thay `LINK_ANH_LOGO` bằng link ảnh logo công khai |
| Bài đăng | 1080x1350 (4:5) | Hiển thị lớn nhất trên Facebook, Instagram |
| Ảnh quảng cáo | 1080x1350, 1080x1080, 1200x628, 1080x1920 | Từ ảnh thật/AI, xem `07-anh-that-giu-nhan-vat.md` |
| Namecard | 90x55 mm + tràn lề 3 mm (96x61) | 2 mặt, chữ cách mép thành phẩm ≥ 4 mm, chữ nhỏ nhất 7 pt |
| Giấy tiêu đề | A4 | |
| Phong bì | DL 220x110 mm | |
| Tờ rơi | A5 2 mặt | |
| Poster | A3 | |
| Standee | 60x160 cm | PNG xem thử; nhà in dùng PDF |
| Băng rôn | 300x100 cm | |
Ảnh màn hình xuất gấp 2 điểm ảnh (`--net 2`, mặc định); khổ lớn hơn 4100 px giữ nguyên. In: PDF đúng mm, PNG xem thử ~300 dpi.

## Nội dung chữ
Lấy từ Bộ Não (sản phẩm, ưu đãi, số liên hệ thật). Khai trong `thuong-hieu.json` mục `noi_dung` (xem `mau/thuong-hieu-mau.json` có đủ khóa: `bia_tieu_de`, `bia_phu`, `thumbnail_*`, `to_roi_*`, `poster_*`, `standee_*`, `banner_*`, `bai_dang.*`). Thiếu thì script dùng chữ gợi ý theo tên thương hiệu: **luôn thay bằng nội dung thật trước khi giao**. Không bịa giá, ưu đãi, số liệu.

## Ảnh nền AI (không chữ) cho ấn phẩm
```
{Bối cảnh liên quan ngành}, {hướng phong cách: prompt_en}, color palette dominated by {HEX chính} with {HEX nhấn} accents,
{không gian trống bên trái/trên để đặt chữ}, photographic, natural light, high detail, no text, no letters, no logo, no watermark, no people
```
Có người hoặc sản phẩm thật: dùng khung prompt trong `07-anh-that-giu-nhan-vat.md`. Lưu vào `anh/`, chạy `kiem_anh.py`, khai trong `anh` của `thuong-hieu.json`, dựng lại.

## Mockup (bàn giao)
Truyền `03-logo/bo-logo/logo-mau-trong-suot.png` làm ảnh tham chiếu:
```
Photorealistic mockup of {a stack of premium business cards on a wooden desk | a storefront sign on a Vietnamese street |
a paper coffee cup | a kraft shopping bag | a polo shirt embroidery}, showing exactly the logo from the reference image,
keep logo shape and colors identical, soft natural light, shallow depth of field, no extra text
```
Lưu `08-ban-giao/mockup/` (cẩm nang tự lấy tối đa 6 ảnh). Mở xem: logo méo hay đổi hình thì bỏ.

## Quy tắc đăng bài (gửi kèm 6 mẫu bài đăng)
1. Logo góc trên phải, không quá 8% chiều ngang.
2. Một bài một thông điệp; tiêu đề ≤ 10 chữ.
3. Màu nhấn chỉ cho nút, con số, chữ cần chú ý.
4. Ảnh thật ưu tiên hơn ảnh minh họa; ảnh người phải giữ mặt thật.
5. Chân bài luôn có fanpage hoặc số điện thoại.
