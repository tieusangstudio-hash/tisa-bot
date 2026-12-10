# Ảnh bìa: thiết kế riêng cho từng video

Không có mẫu bìa cố định. Mỗi video, em đọc thể loại, nhân vật, sản phẩm, câu hook rồi **tự thiết kế 3 phương án khác hẳn nhau**, học viên chọn 1, em gắn vào khung đầu video. Script `scripts/tisa/anh_bia.py` chỉ vẽ đúng thiết kế em viết (tệp JSON). Em quyết định bố cục, font, màu, chữ.

## Quy trình (5 bước, không tốn credit)
1. **Hiểu video**: thể loại (bảng dưới), cảm xúc chính, người xem là ai, nền tảng, màu thương hiệu (`~/.autovideo/thuong-hieu.md` nếu có), nhân vật.
2. **Chọn khung nền**: `anh_bia.py khung --video dung/master.mp4 -o giao/bia/khung.jpg` rồi **mở ảnh ra xem**. Chọn khung biểu cảm mạnh nhất hợp ý bìa (ngạc nhiên, cười, mệt mỏi, cầm sản phẩm), mặt nét, không nhắm mắt dở. Muốn nền khác video: dùng ảnh khung đầu của một cảnh, ảnh sản phẩm, hoặc tạo nền riêng bằng AI (mục cuối).
3. **Viết 3 phương án** `giao/bia/p1.json`, `p2.json`, `p3.json`. Ba phương án phải khác nhau ở **ít nhất 3 trong 4 thứ**: góc chữ (nỗi đau / kết quả / tò mò / con số), bố cục, nhóm font, bảng màu. Ghi `"y_do"` một câu cho mỗi phương án.
4. **Vẽ và tự soát**: `anh_bia.py ve giao/bia/p1.json giao/bia/p2.json giao/bia/p3.json -o giao/bia --vung`. **Mở `bia-chon.jpg` ra xem** trước khi gửi. Sửa nếu: chữ che mặt hoặc sản phẩm; có dòng CẢNH BÁO vùng an toàn; bản thu nhỏ ở góc không đọc được; chữ chìm vào nền; dấu tiếng Việt lỗi. Gửi học viên `bia-chon.jpg` kèm 3 dòng ý đồ, đề xuất ✅ một bìa.
5. **Gắn**: `anh_bia.py gan --video giao/ban-cuoi.mp4 --bia giao/bia/bia-<số>.png -o giao/ban-cuoi-co-bia.mp4`. Lưu thiết kế đã chọn thành `giao/bia.json`.

Học viên góp ý ("chữ to hơn", "đổi màu hồng", "dùng câu 2 của bìa 1 với nền bìa 3"): sửa JSON, vẽ lại, không hỏi lại từ đầu.

## Gợi ý theo thể loại (để khởi ý, không phải khuôn)
| Thể loại | Câu chữ hay ăn | Bố cục, hình | Font (nhóm) | Màu |
|---|---|---|---|---|
| Review sản phẩm | kết quả thật, con số ("12 tiếng vẫn còn") | ảnh sản phẩm khung tròn/bo góc nổi bên mặt nhân vật, mũi tên | chữ đậm không chân: `svn-gilroy-black`, `dtphudu-black` | màu sản phẩm + 1 màu nhấn đối lập |
| Trước và sau | "TRƯỚC / SAU", "7 ngày" | chia đôi khung (2 khối `chu_nhat` mờ), mũi tên giữa | đậm, hẹp: `helveticaneue-condensedblack` | xám nhạt bên trước, rực bên sau |
| Mẹo, kiến thức | "3 lỗi…", "Đừng … nếu chưa biết" | số rất to một góc, chữ khối gọn | `montserrat-black`, `sfufuturaheavy` | nền tối phẳng hoặc phủ màu thương hiệu |
| Kể chuyện, tâm sự | câu nói của nhân vật, mốc thời gian | chữ trắng to ở vùng tối, một dòng viết tay | `svn-gilroy-black` + viết tay `iciel-brush-up`, `balihoscript` | tối trầm, nhấn vàng ấm |
| Bán hàng, khuyến mãi | giá, % giảm, hạn chót | nhãn sao `sao`, khối đỏ, chữ viền dày | `dtphudu-black`, `iciel-koni-black` | đỏ, vàng, trắng, tương phản mạnh |
| Mỹ phẩm, thời trang cao cấp | một cụm ngắn, sang | nhiều khoảng trống, chữ nhỏ giãn (`gian_chu`), không hình trang trí | có chân: `enyoserif-medium`, `icielparisserif-bold` | kem, đen, vàng đồng; giảm `bao_hoa` |
| Ẩm thực | vị, cảm giác ("giòn rụm") | món ăn chiếm 2/3 khung, chữ góc trên | viết tay + đậm tròn: `iciel-pacifico`, `svn-gilroy-heavy` | ấm: cam, đỏ gạch, kem |
| Giáo dục, khóa học | lợi ích sau khi học, câu hỏi chọc đúng nỗi đau | nhãn nhỏ tên khóa + câu lớn, gạch nhấn | `montserrat-extrabold` hoặc có chân cho cảm giác uy tín | tím, xanh đậm + 1 màu sáng |
| Hài, bắt trend | câu thoại bất ngờ | chữ xoay lệch, viền dày, mũi tên cong, vòng khoanh | `iciel-koni-black`, `svn-zatiyan` | màu rực, nền bão hòa cao |
| Bất động sản, nhà ở | vị trí, giá, diện tích | ảnh rộng, dải màu đáy chứa thông số | `sanfranciscodisplay-bold`, `svn-gilroy-bold` | xanh dương, trắng, vàng nhạt |
| Unboxing | "Mở hộp…", "Có gì bên trong?" | sản phẩm nổi, dấu hỏi lớn | đậm tròn | màu hộp sản phẩm |
| Chuỗi nhiều tập | số tập + chủ đề tập | **giữ** vị trí logo/số tập, font, màu nhấn của cả chuỗi; đổi nền và câu | theo chuỗi | theo chuỗi (lưu ở `~/.autovideo/nhan-dien-bia.json`) |

Xem font có sẵn: `anh_bia.py font --nhom tieu_de` (hoặc `khong_chan`, `co_chan`, `viet_tay`), thêm `--xem -o giao/bia/font.jpg` để nhìn mẫu chữ. Chỉ dùng font có trong danh sách (đã kiểm có dấu tiếng Việt).

## Luật làm bìa đẹp
- Chữ chính **≤ 7 từ**, tối đa 3 dòng. Không chép nguyên câu hook; bìa nói kết quả hoặc gây tò mò.
- **Tối đa 2 font, 1 màu nhấn.** Nhấn 1–3 từ quan trọng bằng `*…*`.
- **Không che mặt, không che sản phẩm.** Chữ nằm ở vùng trống (trời, tường, bàn) hoặc vùng đã phủ tối.
- **Vùng an toàn khung dọc**: chữ chính trong khoảng x 5–85%, y 12,5–78%. Đáy bị chữ mô tả che, cột phải bị nút, lưới trang cá nhân cắt còn 3:4 ở giữa. Script báo CẢNH BÁO khi chữ ra ngoài.
- Bản thu nhỏ trên tờ chọn vẫn phải đọc được chữ chính. Không đọc được: tăng `co`, thêm `vien` hoặc phủ tối nền.
- Không dùng lại cùng bố cục và font của video trước cho cùng học viên (trừ khi là chuỗi). Xem `giao/bia.json` của dự án trước nếu có.
- Không để AI vẽ chữ tiếng Việt trong ảnh (hay sai dấu). Chữ luôn do script vẽ.

## Viết tệp thiết kế
```json
{
  "y_do": "Vấn đề → giải pháp: câu hỏi chọc nỗi đau, mũi tên chỉ điện thoại",
  "khung": "doc",
  "nen": {"video": "dung/master.mp4", "giay": 1.6, "bao_hoa": 1.15},
  "lop": [
    {"loai": "phu", "chuyen_mau": ["#000000d0", "#00000000"], "huong": "tren", "cao": 0.42},
    {"loai": "chu", "chu": "BÁN ONLINE MỘT MÌNH", "font": "montserrat-extrabold", "co": 40, "gian_chu": 3,
     "x": 0.08, "y": 0.15, "neo": "lm", "nen_chu": {"mau": "#e5262b", "dem": [22, 12], "bo": 10}},
    {"loai": "chu", "chu": "Đuối sức\nvì *trực page*?", "hoa": true, "font": "dtphudu-black", "co": 150,
     "mau": "#ffffff", "mau_nhan": "#ffe600", "vien": [10, "#000000"], "canh": "trai", "x": 0.07, "y": 0.19, "neo": "lt"},
    {"loai": "hinh", "dang": "vong", "x": 0.5, "y": 0.81, "r": 0.2, "vien": [10, "#ffe600"]},
    {"loai": "hinh", "dang": "mui_ten", "tu": [0.7, 0.5], "den": [0.6, 0.67], "cong": -0.25, "day": 16, "mau": "#ffe600"},
    {"loai": "hinh", "dang": "sao", "x": 0.71, "y": 0.45, "r": 0.12, "mau": "#e5262b", "vien": [6, "#ffffff"], "xoay": 12},
    {"loai": "chu", "chu": "AI\nLÀM THAY", "font": "svn-gilroy-black", "co": 50, "rong": 0.17, "x": 0.71, "y": 0.45, "xoay": 12}
  ]
}
```
Đơn vị: `x`, `y`, `rong`, `cao`, `r`, `tu`, `den` là tỉ lệ 0–1 của khung. `co`, `day`, `dem`, `bo`, `vien`, `bong` là điểm ảnh trên khung rộng 1080. Lớp vẽ theo thứ tự, lớp sau đè lớp trước.

| Phần | Khóa |
|---|---|
| `khung` | `doc` 1080×1920 · `ngang` · `vuong` · `4:5` |
| `nen` | `video` + `giay` (bỏ `giay` thì tự chọn khung nét) · hoặc `anh` · hoặc `mau` · hoặc `chuyen_mau` [màu1, màu2] + `goc`. Chỉnh: `tam` [x, y] điểm giữ lại khi cắt, `phong` (≥1, phóng to), `lat`, `mo` (làm nhòe), `sang`, `bao_hoa`, `tuong_phan`, `phu_mau` + `phu_do_mo` |
| `chu` | `chu` (`*từ*` để nhấn, `\n` xuống dòng) · `font` · `co` · `hoa` · `mau` · `mau_nhan` · `kieu_nhan` `mau`/`khoi`/`gach` (+ `mau_chu_nhan` cho khối) · `vien` [dày, màu] · `bong` [dx, dy, nhòe, màu] · `canh` `trai`/`giua`/`phai` · `rong` (chữ tự xuống dòng, từ dài tự co) · `gian_dong` · `gian_chu` · `xoay` · `do_mo` · `nen_chu` {`mau`, `dem` [ngang, dọc], `bo`, `kieu` `khoi`/`tung_dong`} |
| `hinh` | `dang`: `chu_nhat` (`rong`, `cao`, `bo`) · `tron`/`vong`/`sao` (`r`, `so_canh`) · `mui_ten`/`duong` (`tu`, `den`, `cong`, `day`). Chung: `mau`, `do_mo`, `vien`, `bong`, `xoay` |
| `anh` | `tep` (ảnh sản phẩm, logo, ảnh nhân vật; PNG nền trong suốt đẹp nhất) · `cat` [x0, y0, x1, y1] lấy một phần ảnh · `rong` · `tron` + `tam` [x, y] (giữ mặt khi cắt tròn) · `bo` · `vien` · `bong` · `xoay` |
| `phu` | `mau` + `do_mo` cả khung · hoặc `chuyen_mau` [màu đậm, màu trong] + `huong` `duoi`/`tren`/`trai`/`phai` + `cao` |
| `vien_toi` | tối 4 góc: `do_mo` |
| `hat` | hạt phim: `do`, `do_mo` |
`neo` (chữ, hình, ảnh): 2 ký tự, ngang `l`/`m`/`r` + dọc `t`/`m`/`b`, mặc định `mm` (điểm x, y là tâm).

## Nền riêng tạo bằng AI (khi khung video không đủ đẹp)
Tạo 1 ảnh nền bằng cùng công cụ đã chọn ở chặng 1 (Gemini, SnapGen, hoặc Flow chế độ ảnh), kèm ảnh neo nhân vật và sản phẩm để giữ đúng mặt. Prompt nói rõ bố cục chừa chỗ chữ, **không có chữ**:
> Vertical 9:16 thumbnail photo, [khối nhận dạng nhân vật] holding [sản phẩm], [biểu cảm mạnh], [bối cảnh], subject on lower-right third, clean empty space in the upper-left for a headline, high contrast, vivid, sharp focus on face, no text, no letters, no watermark.

Báo học viên trước: 1 ảnh, chi phí ước tính. Rồi dùng ảnh làm `"nen": {"anh": "giao/bia/nen-ai.png"}`.

## Trong TISA BOT
Vẽ bìa như trên từ video nền của dự án Trình dựng (hoặc ảnh khung đầu cảnh 1). Gửi `bia-chon.jpg` vào chat. Bìa được chọn: tải lên dự án và đặt làm khối hình dài 1 khung (khoảng 0,04 giây) ở đầu làn Hình.
