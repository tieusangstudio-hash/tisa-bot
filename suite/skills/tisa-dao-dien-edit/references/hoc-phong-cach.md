# Học phong cách từ video mẫu

Dùng khi người dùng nói: "edit giống video này", "nhân bản mẫu", "tạo mẫu mới từ video", "học cách dựng của kênh X".

Có 2 cách đóng gói. **Mặc định dùng cách A.**

| | A. Mẫu mới `tisa-edit-16, 17…` | B. Gói riêng `tisa-phong-cach-<ten>` |
|---|---|---|
| Công cụ | skill `tisa-nhan-ban-mau` + `scripts/nhan_ban.py` | `scripts/hoc_mau.py dong-goi` |
| Dùng như | 15 mẫu có sẵn: `"phong_cach": "tisa-edit-16"` | trỏ đường dẫn `phong-cach.json` của gói |
| Có kèm | chuyển động 3D, chuyển cảnh, nhóm SFX, demo 30 giây, ảnh 26 graphic | SKILL.md, ảnh xem trước, file .zip |
| Hợp khi | máy có bộ đầy đủ `tisa-dao-dien-video` | chỉ cài lẻ (ChatGPT), cần file .zip gửi người khác |

## A. Nhân bản thành mẫu mới (theo skill `tisa-nhan-ban-mau`)
1. **Nhận video mẫu:** file, hoặc link → `python scripts/nhan_ban.py tai --link LINK --ra DU_AN/mau` (cần yt-dlp; không có thì nhờ người dùng tải file).
2. **Đo:** `python scripts/nhan_ban.py khung --vao mau.mp4 --ra DU_AN/mau`
   - Gọi `hoc_mau.py do` (số cảnh, giây/cảnh, chuyển động, độ sáng, đỉnh âm, tỉ lệ người, vị trí mặt) + thêm `9-khung.jpg` và `mau-nhan.json` (màu nhấn đã bỏ màu da, màu tối, màu sáng).
3. **Nháp:** `python scripts/nhan_ban.py nhap --do DU_AN/mau` → `phong-cach.json` đủ khóa như 15 mẫu: số kế tiếp, tên `tisa-edit-<số>-<màu>-<công-dụng>`, màu, font, nền, phụ đề, nhạc, 6 kiểu vào trộn 3D + 2D, kiểu ra, chuyển cảnh, `nhip`, `am` (nhóm SFX), quy tắc theo số đo.
   - Năng lượng (0–1) = nhịp cắt 50% + chuyển động 25% + mật độ đỉnh âm 25%. Năng lượng cao → `nhip` nhỏ (nhanh), `am: manh`; màu lạnh → `cong-nghe`; chậm + tối/vàng → `dien-anh`; còn lại → `am`.
4. **Soi bằng mắt** (bắt buộc): mở `9-khung.jpg`, `canh.jpg`, `moi-giay.jpg`, `bang-mau.png`, sửa theo danh sách `can_soi` và bảng "thấy gì → sửa khóa nào" trong skill `tisa-nhan-ban-mau`. Viết lại `quy_tac` (5–8 câu cụ thể), `khac_biet` (nói thật), `hop_voi`. Xóa `nhap`, `can_soi`.
5. **Kiểm:** `python scripts/nhan_ban.py kiem --phong-cach DU_AN/mau/phong-cach.json` → phải in ĐẠT.
6. **Demo:** `python scripts/nhan_ban.py demo --phong-cach ... --ca-hai` → dựng 30 giây trên video demo chung (`demo-phong-cach/<ten>/`, `xuat/<ten>.mp4`, `<ten>-doc.mp4`), ra `so-sanh.jpg` + bảng so sánh "mẫu ↔ bản mới". Trích khung, tự soát.
7. **Gửi duyệt**, sửa theo góp ý (lặp 4–6).
8. **DUYỆT → sinh skill:** `python scripts/nhan_ban.py skill --phong-cach ...` → cài vào `assets/phong-cach/`, vẽ `assets/phong-cach/xem/<ten>-graphic.jpg`, gọi `cong-cu/tao-skill-mau.py --chi <số>` sinh `skills/<ten>/`.
   - Gỡ một mẫu nhân bản: `python scripts/nhan_ban.py xoa --ten 16` (không gỡ được 01–15).

## B. Gói riêng tisa-phong-cach-<ten> (cách cũ)
1. Đo: `python scripts/hoc_mau.py do --vao mau.mp4 --ra DU_AN/mau`, soi ảnh như bước A4.
2. Viết `phong-cach.json` theo mẫu `references/mau-phong-cach.json` (màu, phông, phụ đề, nhịp, bố cục ưu tiên, mẫu graphic ưu tiên, nhạc, SFX, bìa, `quy_tac`, `khac_biet`). Có thể lấy luôn file nháp của `nhan_ban.py nhap` rồi sửa.
3. Dựng thử 10–15 giây một video của người dùng với `"phong_cach": "<đường dẫn phong-cach.json>"`, gửi ảnh xem trước + bảng so sánh.
4. Đóng gói: `python scripts/hoc_mau.py dong-goi --phong-cach DU_AN/mau/phong-cach.json --ten <ten-ngan> --ra DU_AN/skill-moi` → thư mục `tisa-phong-cach-<ten>/` + file `.zip`.
5. Hướng dẫn cài: Claude Code chép thư mục vào `.claude/skills/`; ChatGPT có Skills: Cài đặt → Skills → tải `.zip`; Custom GPT: tải `phong-cach.json` vào mục Kiến thức.

## Giới hạn phải nói rõ
- Chỉ học **phong cách**. Không lấy logo, hình, nhạc, câu chữ, nhân vật của video mẫu; không làm giả thương hiệu người khác.
- **AI không nghe được âm thanh:** nhạc to/nhỏ, SFX dày/thưa lấy theo số đỉnh âm; cần chắc thì hỏi người dùng 1 câu.
- Phông của video mẫu thường không có sẵn → chọn phông gần nhất trong bộ (đủ dấu tiếng Việt) hoặc nhờ người dùng tải phông của họ lên và ghi vào `thu_muc_font`.
- Hiệu ứng lõi chưa có (chữ 3D, hạt, chip nghiêng đứng yên, quầng sáng…) → ghi vào `khac_biet`, đề xuất thay thế gần nhất.
- Demo dựng trên video demo chung nên **nhịp cắt** của demo theo kế hoạch chung; nhịp của video mẫu thể hiện qua `nhip`, `quy_tac` khi dựng video thật.
