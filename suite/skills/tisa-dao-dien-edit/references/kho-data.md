# Kho data dùng chung

Thư mục gốc (máy anh Sang): `~/Desktop/EDITOR BĐS - 05-11/DATA - EDITOR AGENT BĐS - HỌC VIỆN TISA/`
Máy học viên: hỏi họ đường dẫn thư mục **DATA - EDITOR AGENT BĐS** (hoặc file zip `goi-hoc-vien-tisa-editor-bds.zip` đã giải nén). Không có kho thì vẫn dựng được, dùng font Montserrat/Roboto và SFX tự tạo, và báo cho người dùng biết.

## 1. Font — `343 FONT CHỮ VIỆT HÓA ĐẸP/`
Đã quét dấu tiếng Việt ngày 14/11/2026: **292 file đủ dấu, 50 file THIẾU** → không dùng cho chữ tiếng Việt.

**Bộ gợi ý theo vai (đều đủ dấu):**
| Vai | Font | Hợp với |
|---|---|---|
| Tiêu đề mạnh, hook | SVN-Gilroy Black/Heavy, Montserrat-Black/ExtraBold, Gotham-Ultra | Kiến thức, bán hàng, BĐS |
| Phụ đề | SVN-Gilroy Bold, Montserrat-Bold, Roboto-Bold, Lato Bold | Mọi dạng |
| Sang trọng (BĐS cao cấp) | EnyoSerif-Medium, BreeSerif | Nhà phố, biệt thự |
| Viết tay điểm nhấn | Blooming Elegant Hand1, BalihoScript, LiebeErika | Chữ ký, câu cảm xúc (ít, không làm phụ đề) |
| Vui, trẻ | DTPhudu-Black, Cucho Bold, SVN-Rebahan | Vlog, review sản phẩm |

**KHÔNG dùng (thiếu dấu hoặc là font trang trí):** Bencork, Blackpast, Brolink (cả 2), ButcherandBlockExtras1, Butterscotch_Ornaments, Ciao Bella (Flowers/Laurels/Leaves/Stems), Cucho Ornament, Helvetica-Light, Helvetica-LightOblique, Kapiler, La Chic/La Chich (mọi bản), Stabile Toys, TALUHLA Borders, Ubuntu (mọi bản), iCiel Altus Extra, iCiel Finch ornaments, iCiel Koni Ornament Black, iCielPequena (mọi bản), iCielStringfellows-News.

Font mới thêm vào kho: kiểm lại bằng chuỗi `ẶẫởựỹĐđơưàáảãạ` (fontTools getBestCmap) trước khi dùng.

## 2. Nhạc nền không lời — `NHẠC NỀN KHÔNG LỜI /`
- 50 bài FreePD CC0 (dùng thương mại, không cần credit), đánh số: **01–13 Vlog · 14–25 Kiến thức · 26–37 Review BĐS · 38–50 Review sản phẩm**. Danh sách + không khí từng bài: `00 - DANH SACH VA GIAY PHEP.txt`.
- Thêm ~44 bài đặt tên tiếng Anh (Elite Property Experience, Golden Keys, Luxury Walkthrough, Knowledge Flow…) — **chưa rõ nguồn/giấy phép**, chỉ dùng khi người dùng xác nhận.
- Chọn: dạng 1 kiến thức → nhóm Kiến thức; BĐS → nhóm BĐS; clip ghép/vlog → Vlog. Không lặp một bài cho 2 video liên tiếp của cùng kênh.

## 3. Hiệu ứng âm thanh — `106 HIỆU ỨNG ÂM THANH ( SFX )/`
- File trong `Âm thanh/`, tra theo `danh-sach.csv` (cột "Tên trên video" = công dụng: woosh, pop, ding, click, cash money, glitch, keyboard…).
- Gán: chữ/thẻ bật lên → pop/ding · chuyển cảnh, B-roll vào → woosh/swish · đếm số/giá → click/cash money · lỗi/sai → glitch · gõ chữ → keyboard.
- Ghi chú kho: tách từ video, **chưa nghe bằng tai, quyền dùng thương mại chưa kiểm tra** → video quảng cáo trả tiền nên ưu tiên SFX tự tạo của bộ dựng.

## 4. Nền ảnh/video
Bộ não: `output/2026-11-05-kho-nen-anh-video/` — 50 video 1080p Mixkit + 50 ảnh CC0, tra `danh-muc-nen.csv`. Dùng làm B-roll dạng 3b trước khi đi tìm trên mạng.
