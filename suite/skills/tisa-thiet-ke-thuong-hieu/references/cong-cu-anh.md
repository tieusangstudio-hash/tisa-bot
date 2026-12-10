# Công cụ tạo ảnh: chọn theo thứ tự

| Thứ tự | Công cụ | Nhận biết | Ghi chú |
|---|---|---|---|
| 1 | **ChatGPT Image** (`tisa_generate_image`) | Phiên có tool `tisa_generate_image` (học viên đã đăng nhập ChatGPT trong TISA BOT) | Tốt nhất cho logo, mockup. Tham số: `prompt`, `aspect_ratio` square/landscape/portrait, `quality` low/medium/high, `images` (đường dẫn ảnh tham chiếu trong bộ não). Ảnh lưu vào `attachments/` của bộ não: chép sang thư mục dự án |
| 2 | **SnapGen** (Nano Banana Pro, tới 4K) | Phiên có tool `snapgen_tao_anh` hoặc TISA BOT > Kết nối > snapgen đã có khóa. Xem credit: `python scripts/tao_anh_snapgen.py --so-du` | Mạnh nhất cho ảnh thật giữ nhân vật và ảnh khổ lớn. `python scripts/tao_anh_snapgen.py "<prompt>" --ra anh/x.png --ti-le 3:4 --do-phan-giai 2K --anh-mau anh/nguoi-that.jpg` (tự tải ảnh tham chiếu lên, chờ, tải về). Tỉ lệ nhận: 1:1, 3:4, 4:3, 9:16, 16:9. Tốn credit: báo trước |
| 3 | **Gemini (Nano Banana)** | Có khóa Gemini trong TISA BOT (Cài đặt > Model) hoặc biến `GEMINI_API_KEY` | `python scripts/tao_anh_gemini.py "<prompt>" --ra <tệp.png> --ti-le 1:1 [--anh-mau a.png]`. Báo khóa hỏng thì nhờ học viên tạo khóa mới ở aistudio.google.com/apikey |
| 4 | Công cụ ảnh MCP khác đã kết nối | Có tool tạo ảnh của Higgsfield, HeyGen, Canva... trong phiên | Đọc mô tả tool, dùng model ảnh tốt nhất, hỏi trước nếu tốn credit |
| 5 | Không có gì | | Logo chữ (`logo.kieu: chu`), biểu tượng hình học vẽ bằng SVG/HTML, hoặc đưa prompt để học viên dán vào ChatGPT rồi gửi ảnh lại |

Logo, mockup: ưu tiên ChatGPT. Ảnh người thật, sản phẩm thật, khổ lớn: ưu tiên SnapGen (hoặc ChatGPT nếu không có SnapGen). Chi tiết: `07-anh-that-giu-nhan-vat.md`.

Báo học viên 1 dòng ở chặng 0: "Em sẽ tạo ảnh bằng ChatGPT của anh/chị" (hoặc Gemini...).

## Mẹo dùng chung
- Logo: `quality: high`, `square`. Nền, ảnh bìa: `landscape`. Standee, poster: `portrait`.
- Sửa ảnh đã chọn: truyền chính ảnh đó vào `images` và mô tả thay đổi ("keep everything the same, only make the roof thicker").
- Ảnh tham chiếu phong cách học viên gửi: truyền vào `images`, nói rõ "use only as style reference, create an original design, do not copy".
- SnapGen kẹt hàng chờ (đứng 1% quá 5 phút, chưa trừ credit): script tự dừng và in mã; chuyển sang ChatGPT Image, lúc sau xem lại bằng `--cho <mã>`.
- Tạo xong luôn xem kích thước thật (ChatGPT có khi trả ảnh ngang dù xin dọc khi có ảnh tham chiếu); ảnh ngang vẫn dựng được khổ dọc nhờ `vi_tri` trong `anh_quang_cao`.
- Lỗi tạm (máy chủ bận): thử lại 1 lần, vẫn lỗi thì chuyển công cụ kế tiếp và báo học viên.
- Mỗi ảnh tạo xong: mở xem, đặt tên rõ (`1-mai-nha-3t.png`), xóa ảnh hỏng khỏi thư mục dự án.
