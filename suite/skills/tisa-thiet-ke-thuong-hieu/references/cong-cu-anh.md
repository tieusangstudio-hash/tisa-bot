# Công cụ tạo ảnh: chọn theo thứ tự

Đi đúng 3 bước. Có công cụ ở bước trên thì không xuống bước dưới, trừ khi bước trên lỗi hai lần hoặc không làm được loại ảnh đó.

## Bước 1. ChatGPT Image (ưu tiên số 1)
- Nhận biết: phiên có tool `tisa_generate_image`, tức là học viên đã đăng nhập ChatGPT trong TISA BOT.
- Tham số: `prompt` (viết tiếng Anh), `aspect_ratio` square/landscape/portrait, `quality` (luôn `high` cho ảnh giao khách), `images` (ảnh tham chiếu, phải nằm trong bộ não).
- Ảnh lưu vào `attachments/` của bộ não: chép sang thư mục dự án, đặt tên rõ.
- Làm tốt: logo, mockup, ảnh người giữ đúng mặt (truyền ảnh thật vào `images`), ảnh sản phẩm, bối cảnh.
- Nguyên tắc viết prompt cho đẹp: xem mục **Nguyên tắc tạo ảnh đẹp với ChatGPT** bên dưới.

## Bước 2. Không có ChatGPT: dò API, MCP có tạo ảnh
Kiểm tra lần lượt, gặp cái nào dùng được thì dùng cái đó:

| Công cụ | Nhận biết | Cách dùng |
|---|---|---|
| **SnapGen** (Nano Banana 3, tới 4K) | Phiên có tool `snapgen_tao_anh`, hoặc TISA BOT > Kết nối > snapgen đã có khóa. Xem credit: `python scripts/tao_anh_snapgen.py --so-du` | `python scripts/tao_anh_snapgen.py "<prompt>" --ra anh/x.png --ti-le 3:4 --do-phan-giai 2K --anh-mau anh/nguoi-that.jpg`. Tỉ lệ nhận: 1:1, 3:4, 4:3, 9:16, 16:9. Mạnh nhất cho ảnh người thật, sản phẩm thật, khổ lớn |
| **Gemini** (Nano Banana) | Có khóa Gemini trong TISA BOT (Cài đặt > Model) hoặc biến `GEMINI_API_KEY` | `python scripts/tao_anh_gemini.py "<prompt>" --ra <tệp.png> --ti-le 1:1 [--anh-mau a.png]`. Khóa hỏng thì nhờ học viên tạo khóa mới ở aistudio.google.com/apikey |
| **MCP tạo ảnh khác** đã kết nối | Trong danh sách tool của phiên có tool tạo ảnh, ví dụ Higgsfield (`generate_image`), HeyGen (`create_image`), Canva, hoặc tool có chữ `image` / `anh` trong tên. Tool đang ẩn thì tìm bằng từ khóa "generate image" | Đọc mô tả tool, chọn model ảnh tốt nhất, xem có nhận ảnh tham chiếu không. Hỏi giá hoặc credit trước khi tạo |

Viết prompt cho các công cụ này theo cùng nguyên tắc ở dưới (Thấy khối **BÁO HỌC VIÊN** (script SnapGen tự kiểm tài liệu docs.snapgen.ai mỗi 7 ngày) thì chuyển lại cho học viên bằng lời dễ hiểu (model nào bỏ/thêm, độ dài, giá) trước khi tạo tiếp; báo cáo đầy đủ ở `~/.tisa-video/snapgen-api-bao-cao.md`. Nano Banana: xem thêm skill `nano-banana-image-skill`).

## Bước 3. Không có công cụ tạo ảnh nào: Claude Design (cuối cùng)
Không còn công cụ tạo ảnh thì thiết kế bằng HTML/CSS/SVG theo skill **`claude-design`**, xuất bằng `xuat.py` (PNG nét gấp 2):
- Logo: logo chữ (`logo.kieu: chu`) hoặc biểu tượng hình học vẽ SVG (giọt, lá, núi, chữ lồng). Vẽ bằng hình cơ bản, 2 đến 3 màu, kiểm ở 16 px.
- Nền, bìa, bài đăng: mảng màu thương hiệu, gradient nhẹ, hình khối, họa tiết, typography lớn. Không giả ảnh chụp.
- Ảnh người, ảnh sản phẩm: xin ảnh thật của học viên (hoặc lấy từ Kho tư liệu), tách nền nếu có công cụ, rồi ghép HTML.
- Kèm 1 đến 3 prompt tiếng Anh đã viết sẵn để học viên tự dán vào ChatGPT rồi gửi ảnh lại, và gợi ý gắn ChatGPT hoặc SnapGen trong TISA BOT để lần sau AI tạo luôn.

Báo học viên 1 dòng ở chặng 0: "Em sẽ tạo ảnh bằng ChatGPT của anh/chị" (hoặc SnapGen, Gemini, hoặc "em thiết kế bằng Claude Design vì chưa có công cụ tạo ảnh").
Tạo ảnh **tốn tiền hoặc credit**: báo số ảnh sẽ tạo, chờ đồng ý trước mỗi lượt.

## Nguyên tắc tạo ảnh đẹp với ChatGPT
Viết prompt tiếng Anh, đủ 8 phần theo đúng thứ tự. Thiếu phần nào thì ChatGPT tự đoán, và thường đoán ra ảnh "kiểu AI".

1. **Giữ nhân vật** (khi có ảnh tham chiếu): "Use the attached photo as the identity reference: keep exactly the same Vietnamese woman/man, same face shape, eyes, nose, smile, skin tone, hairstyle. Do not beautify or change her/his face."
2. **Loại ảnh**: "Authentic realistic photo, natural skin texture, real camera look, not illustration, not 3D render." Logo thì "Flat vector logo symbol". Mockup thì "Realistic product mockup photo".
3. **Chủ thể, hành động, trang phục**: một hành động cụ thể, có đạo cụ thật (rót nước từ ấm, ôm túi hạt, cầm tách, đưa ly cho khách). Không để đứng tạo dáng trống không.
4. **Bối cảnh Việt Nam cụ thể**: địa danh, giờ trong ngày, chi tiết thật (vườn cà phê Cầu Đất, quầy gỗ quán nhỏ Đà Lạt, phố Hội An). Người Việt hoặc châu Á, không cảnh Tây.
5. **Ánh sáng**: một nguồn sáng rõ ("warm morning window light from the left", "golden hour", "soft overcast daylight").
6. **Bố cục, chừa chỗ cho chữ**: "She is in the RIGHT third of the frame, the left two thirds is open/soft background." Ảnh dùng làm nền ấn phẩm luôn chừa một bên trống để chữ không đè mặt.
7. **Khung hình, không cắt chủ thể**: "Medium-wide shot, NOT a close-up; whole head with generous empty space above it, both shoulders and arms inside the frame; face never touching the edges." Ảnh chụp cận thì khung nào cũng phải cắt vào mặt; ảnh trung cảnh thì bộ dựng tự căn theo mặt cho mọi khổ.
8. **Cấm**: "No text, no letters, no logos anywhere, no watermark, no plastic skin, no extra fingers." Chữ luôn dựng bằng font thật sau.

### Theo loại ảnh
- **Người mẫu, nhân viên**: 1 ảnh gốc chân dung rõ mặt. Tạo 4 đến 6 tư thế khác nhau (đi, ngồi, đứng làm việc, cầm sản phẩm, phục vụ khách, thưởng thức), mỗi ấn phẩm dùng một tư thế. Có cả ảnh ngang (bìa, banner) lẫn ảnh dọc (bài đăng, story, tờ rơi).
- **Sản phẩm có nhãn**: tạo bao bì **trơn, nhãn để trống** ("plain unprinted kraft bag with a blank cream label area"), rồi ghép nhãn thật bằng HTML (font thật, chữ Việt đúng dấu, chế độ hòa trộn multiply). Không bao giờ để AI viết chữ lên nhãn.
- **Bối cảnh, ảnh không người**: "editorial product photo, no people", chủ thể lệch một góc, khoảng trống yên ở góc đối diện.
- **Logo**: chỉ biểu tượng, nền trắng trơn, 2 đến 3 màu HEX, không gradient, không bóng. Mẫu prompt ở `03-logo.md`. Phương án được chọn nên vẽ lại bằng SVG cho sắc nét.
- **Mockup**: nói rõ vật liệu (giấy kraft, gốm men mờ, vải linen), góc chụp, nền; vùng in để trống rồi ghép thiết kế thật vào.

### Cách chạy
- Mỗi ý một ảnh, chạy song song nhiều ảnh trong một lượt. Đừng nhồi nhiều ý vào một prompt.
- `quality: high`. Logo: `square`. Bìa, banner: `landscape`. Bài đăng, story, tờ rơi: `portrait`.
- Tạo xong luôn xem kích thước thật: có ảnh tham chiếu thì ChatGPT có khi trả ảnh ngang dù xin dọc. Không sao, khung tự căn theo mặt vẫn dựng được mọi khổ.
- Mở từng ảnh, phóng to mặt và tay. Loại ảnh mặt khác ảnh gốc, da nhựa, tay lỗi, chữ lạ, cảnh Tây. Đặt ảnh gốc cạnh ảnh mới để so mặt (`07-anh-that-giu-nhan-vat.md`).
- Sửa ảnh đã chọn: truyền chính ảnh đó vào `images`, viết "Keep everything exactly the same, only {thay đổi}". Mỗi lần chỉ đổi một điều.
- Ảnh mẫu phong cách học viên gửi: truyền vào `images`, viết rõ "use only as style reference, create an original design, do not copy".

## Sau mỗi lượt tạo ảnh: luôn hỏi học viên hài lòng chưa
Tạo xong, tự soát ảnh (mặt, tay, chữ lạ, cảnh Tây) rồi gửi ảnh và hỏi **đúng mẫu này**, không tự đi tiếp khi chưa có câu trả lời:
> Anh/chị thấy ảnh này ưng chưa ạ?
> 1️⃣ ✅ Ưng rồi, làm tiếp
> 2️⃣ Chưa ưng, anh/chị gửi ảnh tham khảo để em làm theo
> 3️⃣ Chưa ưng, em lên mạng tìm thêm 10 mẫu khác để anh/chị chọn phong cách
> Anh/chị muốn sửa chỗ nào cụ thể (màu, bố cục, tư thế, ánh sáng) thì nói luôn ạ.

- **Chọn 1**: ghi ảnh đã chốt vào `thuong-hieu.json`, đi tiếp.
- **Chọn 2 (gửi ảnh tham khảo)**: phân tích ảnh mẫu (bố cục, góc chụp, ánh sáng, màu, tư thế, phong cách) theo bảng trong `02-phong-cach.md`, nói lại 3 đến 5 điểm sẽ học theo. Tạo lại với ảnh mẫu truyền vào `images` kèm câu "use only as style reference, create an original image, do not copy". Có người mẫu thì truyền cả ảnh gốc của người đó để giữ mặt.
- **Chọn 3 (tìm 10 mẫu trên mạng)**: quét khoảng 10 mẫu đúng ngành và loại ảnh:
  `python scripts/quet_mau.py <dự án> --chu-de "<ngành + loại ảnh + tính từ, tiếng Anh>" --nguon dribbble,behance --so 5`
  Ví dụ "specialty coffee lifestyle photography warm". Gửi bảng đánh số `bang-tham-khao.png` kèm link nổi bật trong `nguon.md`, hỏi "anh/chị thích mẫu số mấy, thích ở điểm nào". Học viên chọn xong thì làm như cách 2, mẫu chỉ để học hướng, không sao chép.
- **Học viên chỉ nói chỗ cần sửa**: truyền ảnh vừa tạo vào `images`, viết "Keep everything exactly the same, only {thay đổi}", mỗi lần đổi một điều.
- Mỗi lượt tạo lại vẫn báo số ảnh và chờ đồng ý nếu tốn credit. Sau 3 vòng vẫn chưa ưng: đề xuất đổi hướng phong cách (cách 3) hoặc đổi công cụ tạo ảnh.

## Mẹo dùng chung
- SnapGen kẹt hàng chờ (đứng 1% quá 5 phút, chưa trừ credit): script tự dừng và in mã. Chuyển sang công cụ khác, lúc sau xem lại bằng `--cho <mã>`.
- Lỗi tạm (máy chủ bận): thử lại 1 lần. Vẫn lỗi thì chuyển công cụ kế tiếp và báo học viên.
- Mỗi ảnh tạo xong: đặt tên rõ (`tu-the-di-vuon.png`, `1-giot-mat-troi.png`), xóa ảnh hỏng khỏi thư mục dự án.
