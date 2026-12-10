# 15 mẫu phong cách TISA EDIT

Gọi trong `ke-hoach.json`: `"phong_cach": "tisa-edit-02"` (hoặc tên đầy đủ, hoặc chỉ `"02"`). File mẫu: `assets/phong-cach/tisa-edit-XX-*.json`. Ảnh thư viện graphic theo từng mẫu: `assets/phong-cach/xem/`.

Mỗi mẫu gồm: **màu** (nhấn, phụ, tối, sáng, nền), **font**, **nền graphic toàn màn hình**, **kiểu phụ đề**, **nhạc gợi ý**, và **bộ chuyển động** (kiểu xuất hiện, kiểu biến mất, chuyển cảnh, nhịp, chất âm).

| Mã | Tên | Màu chính | Hợp với | Chuyển động | Chất âm |
|---|---|---|---|---|---|
| tisa-edit-01-do-den-nang-luong | Đỏ Đen Năng Lượng | đỏ #E50914 · đen · trắng | bán hàng, giới thiệu sản phẩm, hook mạnh | bật lò xo, đập, trượt, xoay · vút ngang, chớp sáng | mạnh |
| tisa-edit-02-den-vang-quyen-luc | Đen Vàng Quyền Lực | vàng điện · nâu đen | case study, kết quả, uy tín chuyên gia | phóng từ mờ, trượt lên, mở màn · zoom nhòe, nhuộm vàng | điện ảnh |
| tisa-edit-03-vang-he-thong | Vàng Hệ Thống | vàng · than đen · đỏ CTA | hệ thống kinh doanh, quy trình | như 02, tiêu đề Anton cao hẹp | điện ảnh |
| tisa-edit-04-kem-vang-bien-tap | Kem Vàng Biên Tập | kem · đen · vàng | chia sẻ sang trọng, thương hiệu cá nhân | như 02, nền kem, thẻ tiêu đề sáng | điện ảnh |
| tisa-edit-05-vang-navy-giai-thich | Vàng Navy Giải Thích | vàng · navy | giải thích, giáo dục, sơ đồ | bật, rơi nảy, lật · vút ngang, nhuộm màu | ấm |
| tisa-edit-06-den-cam-ra-lenh | Đen Cam Ra Lệnh | cam vàng · xanh đen, lưới | hướng dẫn công cụ AI, thao tác | glitch, trượt ngang, mở giữa · glitch, vút dọc | công nghệ |
| tisa-edit-07-xanh-cam-hien-dai | Xanh Cam Hiện Đại | cyan · cam · navy | công nghệ, AI, kinh nghiệm | như 06 | công nghệ |
| tisa-edit-08-navy-cong-nghe | Navy Công Nghệ | xanh ngọc · navy | hướng dẫn kỹ thuật, phần mềm | như 06 | công nghệ |
| tisa-edit-09-cam-minh-chung | Cam Minh Chứng | cam · vàng · tối | minh chứng, review, số liệu | như 01, chữ Barlow nghiêng | mạnh |
| tisa-edit-10-cam-tong-ket | Cam Tổng Kết | cam · đen | recap sự kiện, tổng kết | như 01, chữ nghiêng đậm | mạnh |
| tisa-edit-11-cam-kem-am-ap | Cam Kem Ấm Áp | cam · kem | danh sách công cụ, đời sống | bật, rơi nảy, lật · nền kem | ấm |
| tisa-edit-12-kem-cam-tinh-te | Kem Cam Tinh Tế | cam đất · kem, chữ có chân Lora | dịch vụ, bất động sản, spa | như 11, tiêu đề serif | ấm |
| tisa-edit-13-do-trang-toi-gian | Đỏ Trắng Tối Giản | đỏ #C81024 · giấy trắng | hướng dẫn, quy trình, CTA | như 01, nền trắng | mạnh |
| tisa-edit-14-hong-tim-giang-giai | Hồng Tím Giảng Giải | hồng · tím đen | ebook, khóa học, tài liệu | như 11 | ấm |
| tisa-edit-15-tim-do-y-nghia | Tím Đỏ Ý Nghĩa | hồng · burgundy | giải thích kiến thức, khái niệm | như 06 | công nghệ |

**Mẫu 16 trở lên** do người dùng nhân bản từ video mẫu (skill `tisa-nhan-ban-mau`, xem [học phong cách](hoc-phong-cach.md)). Gọi y như mẫu gốc: `"phong_cach": "tisa-edit-16"`. Xem danh sách đầy đủ: `assets/phong-cach/tisa-edit-*.json`.

## Motion graphic gốc

Mẫu 01–15 mỗi mẫu có **bộ motion graphic riêng đủ 26 kiểu** (không chỉ đổi màu), dựa trên bộ gốc của Học Viện TISA (15 bộ Remotion/Python ở `motion/goi/<bo>/`, khóa `goi_goc` trong file phong cách). Lõi đổi từng graphic của kế hoạch sang mẫu gốc tương ứng (`khop.py` của bộ), vẽ thành lớp trong suốt bằng `motion/ve.mjs`, rồi ghép: né mặt, tránh đè graphic khác, thêm hiệu ứng 3D. Graphic gốc dạng "toàn màn hình" thay khung hình (giọng vẫn chạy) và có chuyển cảnh. Gọi thẳng mẫu gốc: `{"mau": "goc:GS08", "noi_dung": {...props của bộ...}}`. Thử một bộ: `python motion/thu_goi.py 03-gold-system [--doc]`. Cài lần đầu: `cd motion && npm install`. Máy không có Node: lõi tự dùng 26 graphic vẽ sẵn cùng màu.

## Bộ chuyển động (scripts/chuyen_dong.py)

**Xuất hiện 3D (phối cảnh thật):** `lat-3d` (lật như mở cửa) · `nghieng-3d` (dựng từ mặt phẳng) · `day-sau` (bay từ chiều sâu ra, mờ → nét) · `xoay-3d` (xoắn 3 trục) · `bung-3d` (bung dựng lên + nảy) · `the-bai` (lướt + lật như lá bài) · `ban-le-tren` (treo bản lề mép trên, rủ xuống) · `ban-le-trai` (cánh cửa bản lề trái) · `dong-xu` (lật đồng xu 180°) · `nhay-3d` (bật từ dưới, ngả 3D, nảy).

**Xuất hiện 2D:** `bat` · `truot-trai/phai/len/xuong` (có nhòe chuyển động) · `phong-mo` · `mo-man` · `mo-giua` · `lat` · `roi` · `xoay` · `glitch` · `dap` · `fade`.

**Biến mất:** `mo` · `thu` · `phong-ra` · `truot-ra` · `truot-ra-trai` · `dong-man` · `glitch-ra` · `roi-xuong` · `lat-3d-ra` · `lui-sau`.

**Sau khi chạm chỗ:** ánh sáng quét chéo một lần (`quet_sang`, `do_quet`), bóng đổ chiều sâu (`bong`), graphic "thở" trôi 2–4 px (`tho`).

**Chuyển cảnh** (tự gắn ở mỗi lần đổi bố cục / vào–ra B-roll hoặc graphic toàn màn hình): `whip-trai / whip-phai / whip-doc` · `zoom-blur` · `flash` · `glitch` · `nhuom` · `lia-3d` (lia khung như cửa xoay) · `xoay-nhoe` · `zoom-xuyen` (lao xuyên cảnh) · `lo-sang` (lóa ống kính màu nhấn). Cắt thẳng: `"chuyen": "cat"`.

**Chống nhàm:** mỗi phong cách có 6 kiểu xuất hiện riêng (không bộ nào trùng). Trong một video, lõi chọn kiểu **ít dùng nhất**, không lặp kiểu liền trước; vài mẫu giữ kiểu riêng (đóng dấu → `dap`, gõ chữ → `mo-man`). Ép tay: `"vao": "dong-xu", "ra": "lui-sau"`.

**Bố cục 16:9 và 9:16:** graphic né mặt (sang bên → trên đầu → dưới cằm) và không đè graphic khác đang hiện; khung tròn đặt người nói chính giữa, cỡ 3/4 (đầu + vai + ngực); B-roll lệch tỉ lệ (vd quay màn hình ngang trong video dọc) đặt trọn hình trên nền mờ, ép lấp đầy bằng `"vua": "lap"`.

## Âm thanh (assets/sfx/kho + kho.json)

81 tiếng chọn từ kho của anh Sang, chia 21 nhóm: `vut, vut-sau, pop, click, ting, lap-lanh, dap, dap-tram, glitch, cong-nghe, chup, go-phim, tang, thanh-cong, canh-bao, tien, giay, dien-anh, chem, vui, film`. Mỗi tiếng đã cắt khoảng lặng đầu, cân âm lượng và đo **đỉnh**: bộ dựng canh đỉnh tiếng trùng đúng khoảnh khắc graphic chạm chỗ, xoay vòng trong nhóm để không lặp một tiếng.

- Tiếng của graphic = theo kiểu xuất hiện + chất âm của mẫu (vd `bat` → pop; mẫu điện ảnh → click nhẹ; `dap` mẫu điện ảnh → `dap-tram`).
- Mẫu đặc thù: gõ chữ → `go-phim`, CTA → `lap-lanh`, cảnh báo → `canh-bao`, đếm số → `cong-nghe`, ảnh → `chup`; mục con checklist → `click`, thẻ việc → `pop`.
- Chuyển cảnh: vút/zoom → `vut-sau`, chớp sáng → `chup`, glitch → `glitch`.
- Ép tay: `"sfx": "dap-tram"` (nhóm) hoặc `"sfx": "dap-2"` (đúng một tiếng), `"sfx": false` để tắt; `"sfx_db": -3` chỉnh to nhỏ.
- Dựng lại kho từ thư mục khác: `python scripts/kho_sfx.py --tu <thư mục wav>`.
- ⚠️ Giấy phép từng tiếng trong kho gốc "chưa rõ": xác nhận trước khi phát hành gói cho người ngoài; thiếu kho thì bộ dựng tự quay về 17 tiếng tự tổng hợp.
