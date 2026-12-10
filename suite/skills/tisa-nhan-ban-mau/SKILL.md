---
name: tisa-nhan-ban-mau
description: "Nhân bản phong cách edit từ một video mẫu thành mẫu mới tisa-edit-16, 17… dùng y như 15 mẫu TISA EDIT có sẵn: nhận file hoặc link (YouTube, TikTok, Facebook), đo nhịp cắt, màu, độ sáng, mật độ hiệu ứng âm thanh, AI soi ảnh khung hình, viết phong-cach.json đủ khóa (màu, font, phụ đề, nền, chuyển động 3D, chuyển cảnh, nhóm SFX), dựng demo 30 giây, gửi demo + bảng so sánh mẫu ↔ bản mới chờ duyệt, sửa theo góp ý rồi sinh skill mẫu mới. Chỉ học phong cách, không lấy logo, nhạc, chữ, người của video mẫu. Cần cài cùng tisa-dao-dien-edit. Từ khóa: edit giống video này, nhân bản mẫu, tạo mẫu mới từ video, học phong cách video, làm mẫu edit theo video, clone style video, tisa-edit-16."
---

# Nhân bản mẫu edit từ video mẫu

Người dùng đưa một video họ thích. Bạn học **phong cách dựng** của video đó và tạo **mẫu mới** `tisa-edit-<số>-<màu>-<công-dụng>` (16, 17…), dùng được như 15 mẫu có sẵn. Nói tiếng Việt, câu ngắn, dễ hiểu. Mỗi tin nhắn kết thúc bằng **một việc** người dùng cần làm.

## Ba điều không được phá
1. **Chỉ học phong cách:** nhịp, màu, kiểu chữ, cách dùng graphic, chuyển cảnh, mật độ âm thanh. **Không** lấy logo, hình, nhạc, giọng, câu chữ, người của video mẫu. Không làm giả thương hiệu người khác.
2. **Chưa DUYỆT thì chưa sinh skill.** Gửi demo + bảng so sánh, chờ người dùng gõ DUYỆT.
3. **Nói thật chỗ chưa giống.** Hiệu ứng lõi dựng chưa có thì ghi vào `khac_biet`, đề xuất cách thay gần nhất.

## Chuẩn bị (làm thầm)
- `LOI` = thư mục anh em `../tisa-dao-dien-edit` (lõi dựng). Thiếu thì báo người dùng cài bộ TISA Đạo Diễn Video.
- Python: chạy `python LOI/scripts/moi_truong.py --cai` một lần. Máy anh Sang: `~/tisa_work/daodien-venv/bin/python`.
- Thư mục làm việc `MAU` = `output/YYYY-MM-DD-nhan-ban-<ten>/mau` (không ghi vào `LOI`).
- Công cụ: `LOI/scripts/nhan_ban.py` (7 lệnh: `tai`, `khung`, `nhap`, `kiem`, `demo`, `skill`, `xoa`).

## Quy trình 8 bước

### 1. Nhận video mẫu
- **File:** dùng luôn.
- **Link** YouTube / TikTok / Facebook / Instagram:
  ```bash
  python LOI/scripts/nhan_ban.py tai --link "LINK" --ra MAU        # ra MAU/mau.mp4
  ```
  Báo `KHONG_CO_YTDLP` hoặc "không tải được" (video riêng tư, cần đăng nhập) → nhờ người dùng **tải video về máy rồi gửi file**. Không tìm cách vượt đăng nhập.
- Video dài hơn 3 phút: hỏi người dùng đoạn nào là "đúng phong cách" (vd 0:30–1:30), cắt đoạn đó để đo.
- Không hỏi thêm gì khác. Tên mẫu AI tự đặt, người dùng đổi khi duyệt.

### 2. Đo + lấy ảnh để soi
```bash
python LOI/scripts/nhan_ban.py khung --vao VIDEO_MAU --ra MAU
```
Ra: `phan-tich-mau.json` (số cảnh, giây/cảnh, chuyển động, độ sáng, đỉnh âm, tỉ lệ người trong khung), `mau-nhan.json` (màu nhấn đã bỏ màu da), ảnh `9-khung.jpg`, `canh.jpg`, `moi-giay.jpg`, `bang-mau.png`.

### 3. Viết bản nháp
```bash
python LOI/scripts/nhan_ban.py nhap --do MAU        # ra MAU/phong-cach.json
```
Máy tự chọn: số mẫu kế tiếp, tên, 4 màu, nền, font, phụ đề, nhạc, **6 kiểu xuất hiện trộn 3D + 2D**, kiểu biến mất, chuyển cảnh, nhịp, **nhóm SFX** (`am`), quy tắc theo số đo. Tùy chọn: `--mau-ten xanh-la --cong-dung review-nhanh --ten-dep "Xanh Lá Review Nhanh"` để đặt tên; `--am manh` để ép nhóm âm.

### 4. Soi bằng mắt (bắt buộc, số đo không thay được mắt)
Mở **cả 4 ảnh**. Đi qua danh sách `can_soi` trong file nháp, sửa `phong-cach.json`:

| Thấy gì trong video mẫu | Sửa khóa |
|---|---|
| Từ đang nói nằm trong ô màu | `phu_de.kieu: "hop"` · chỉ đổi màu chữ: `"chu"` |
| Chữ tiêu đề đậm vuông / cao hẹp / có chân / nghiêng | `font_dam`: `BeVietnamPro-Black` / `Anton-Regular` / `Lora-Bold` / `BarlowCondensed-BlackItalic`; `font_vua` tương tự (`BarlowCondensed-Black`, `Montserrat-Black`…) |
| Màu chữ, ô, nút (không phải áo, tường, đèn) | `mau_chinh` (nhấn), `mau_phu` (nhấn 2 hoặc trắng), `mau_toi` = `mau_chu_toi` (chữ/nền tối), `mau_sang` |
| Thẻ, nền graphic sáng (trắng, kem) | thêm `mau_nen` (#F…), `kieu_the: "sang"`, `nen: "cham"` |
| Nền graphic toàn màn hình | `nen`: `soc` (sọc, mạnh) · `luoi` (lưới, công nghệ) · `chuyen-mau` (chuyển màu, sang) · `cham` (chấm, sáng nhẹ) · `video-mo` · `mau` |
| Graphic bật nảy, pop | `vao` có `bung-3d`, `nhay-3d`, `bat`, `roi` |
| Lật, xoay, bay từ sâu ra | `lat-3d`, `xoay-3d`, `day-sau`, `dong-xu`, `the-bai`, `ban-le-tren`, `ban-le-trai`, `nghieng-3d` |
| Trượt, hiện dần, mở màn, đóng dấu, glitch | `truot-trai/phai/len/xuong`, `fade`, `phong-mo`, `mo-man`, `mo-giua`, `dap`, `glitch`, `lat`, `xoay` |
| Chuyển cảnh | `chuyen_canh`: `whip-trai/phai/doc` (vút), `zoom-blur`, `flash`, `glitch`, `nhuom`, `lia-3d`, `xoay-nhoe`, `zoom-xuyen`, `lo-sang` |
| Graphic rời đi | `ra`: `mo`, `thu`, `phong-ra`, `truot-ra`, `truot-ra-trai`, `dong-man`, `glitch-ra`, `roi-xuong`, `lat-3d-ra`, `lui-sau` |
| Nhịp chung nhanh / chậm | `nhip`: 0.8 (nhanh, dứt khoát) → 1.25 (chậm, sang) |
| Chất âm thanh | `am`: `manh` (vút, đập, pop) · `dien-anh` (vút trầm, click, lấp lánh) · `cong-nghe` (glitch, tiếng máy) · `am` (pop, ting, lấp lánh) |
| Nhạc | `nhac`: `kien-thuc` · `vlog` · `bds` · `san-pham` (nhạc có sẵn của bộ, không dùng nhạc video mẫu) |

Rồi viết lại:
- `quy_tac`: 5–8 câu **cụ thể, kiểm được** (vị trí, cỡ, màu, số giây). Vd "Tiêu đề là thẻ trắng bo tròn ở 1/4 trên khung, dòng 2 chữ cam".
- `khac_biet`: chỗ lõi chưa làm giống + cách thay. Không để dòng "(AI soi ảnh…)".
- `hop_voi`: hợp loại video nào (1 dòng). `ten`, `ten_goi` nếu tên máy đặt chưa đúng (giữ số).
- Xóa khóa `nhap` và `can_soi`.

**AI không nghe được âm thanh.** Cần biết nhạc to/nhỏ, SFX dày/thưa thì hỏi người dùng 1 câu, không thì theo số đỉnh âm.

### 5. Kiểm file
```bash
python LOI/scripts/nhan_ban.py kiem --phong-cach MAU/phong-cach.json      # phải in ĐẠT
```

### 6. Dựng demo 30 giây + tự soát
```bash
python LOI/scripts/nhan_ban.py demo --phong-cach MAU/phong-cach.json --ca-hai     # ngang + dọc; chỉ dọc: --doc
```
- Dựng trên **video demo chung** của bộ (cùng video với 15 mẫu kia, để so công bằng) → `demo-phong-cach/xuat/<ten>.mp4` và `<ten>-doc.mp4`. Máy thường mất 5–15 phút.
- Ra thêm `MAU/so-sanh.jpg` (hàng trên video mẫu, hàng dưới bản mới, dải màu) và in **bảng so sánh**.
- **Tự soát trước khi gửi:** trích 6 khung (giây 2, 6, 10.6, 13.6, 18, 25) của bản demo, mở xem: màu đúng mẫu, chữ đọc rõ trên nền, graphic không che mặt, phụ đề đúng kiểu. Sai thì sửa `phong-cach.json`, chạy lại bước 5–6.
  ```bash
  ffmpeg -ss 10.6 -i demo-phong-cach/xuat/<ten>.mp4 -frames:v 1 MAU/soat-10.jpg      # máy anh Sang: ~/tisa_work/bin/ffmpeg
  ```
- Không có thư mục `demo-phong-cach/` (chỉ cài lẻ skill, vd ChatGPT): dựng thử 10–15 giây một video của người dùng với `"phong_cach": "MAU/phong-cach.json"` trong `ke-hoach.json` (xem lõi, bước 4).

### 7. Gửi duyệt
Gửi: video demo (ngang/dọc), ảnh `so-sanh.jpg`, bảng so sánh, chỗ chưa giống. Mẫu tin:
> Em đã học xong phong cách video mẫu, đặt tên **TISA EDIT 16 · Tím Cam Khóa Học**.
> | Mục | Video mẫu | Bản mới |
> |---|---|---|
> | Nhịp | 3,9 giây/cảnh | nhanh vừa, 6 kiểu hiện chữ (3D + bật nảy) |
> | Màu | tím #7B54E7, cam #F97E30, nền sáng | giữ nguyên |
> | … | … | … |
>
> Chưa giống: nhãn nghiêng đứng yên (thay bằng hiệu ứng lật lá bài)…
> **Gõ DUYỆT để em lưu thành mẫu, hoặc ghi chỗ cần đổi (vd "màu tím đậm hơn", "chữ hiện chậm lại").**

### 8. Sửa theo góp ý → DUYỆT → sinh skill
- Góp ý → khóa: "màu…" → `mau_*` · "chữ to/đậm/kiểu khác" → `font_*` · "nhanh/chậm quá" → `nhip` · "hiện chữ kiểu khác" → `vao` · "chuyển cảnh" → `chuyen_canh` · "tiếng hiệu ứng" → `am` · "nhạc" → `nhac` · "phụ đề" → `phu_de.kieu`. Sửa xong chạy lại bước 5–6, gửi bản mới kèm "đã sửa / chưa sửa được + lý do".
- Có **DUYỆT**:
  ```bash
  python LOI/scripts/nhan_ban.py skill --phong-cach MAU/phong-cach.json
  ```
  Lệnh này cài file vào `LOI/assets/phong-cach/`, vẽ ảnh 26 graphic theo màu mới, sinh `skills/tisa-edit-<số>-…/` (SKILL.md, phong-cach.json, demo/demo.mp4, demo/graphic.jpg, demo/anh.jpg) bằng `cong-cu/tao-skill-mau.py`.
- Báo người dùng: mẫu mới dùng như mẫu có sẵn, gõ "dựng theo mẫu 16" hoặc đặt `"phong_cach": "tisa-edit-16"` trong `ke-hoach.json`. Cài ở máy khác: chép thư mục `skills/tisa-edit-16-…` cạnh `tisa-dao-dien-edit`.

## Gỡ một mẫu nhân bản
Hỏi người dùng trước. Rồi `python LOI/scripts/nhan_ban.py xoa --ten 16` (gỡ file phong cách, ảnh graphic, skill, demo). Không gỡ được 15 mẫu gốc.

## Ví dụ
`vi-du/phong-cach-nhap.json` (máy viết ở bước 3) và `vi-du/phong-cach-da-soi.json` (sau khi AI soi ảnh ở bước 4), học từ một video quảng bá khóa học dọc 43 giây.
