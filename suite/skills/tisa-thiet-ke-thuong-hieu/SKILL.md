---
name: tisa-thiet-ke-thuong-hieu
description: Thiết kế trọn bộ nhận diện thương hiệu chuyên nghiệp cho một công ty, chốt từng hạng mục. Đọc Bộ Não Thứ 2, hỏi công ty nào, gợi ý hướng phong cách kèm link mẫu tham khảo hoặc phân tích ảnh mẫu học viên gửi, rồi làm logo (AI vẽ biểu tượng, chữ ghép bằng font Việt thật), bộ logo nền trong suốt và SVG, bảng màu, font, brand board, avatar, bìa Facebook, YouTube, Zalo, chữ ký email, namecard, giấy tiêu đề, phong bì, tờ rơi, poster, standee, băng rôn, 6 mẫu bài đăng và cẩm nang thương hiệu PDF. Tạo ảnh ưu tiên ChatGPT Image (theo nguyên tắc prompt cho đẹp), không có thì dò API/MCP tạo ảnh như SnapGen, Gemini, cuối cùng mới thiết kế bằng Claude Design. Thiết kế ảnh quảng cáo từ ảnh thật: ảnh chân thật, giữ đúng nét nhân vật và sản phẩm, chữ dựng HTML sắc nét, xuất gấp 2 điểm ảnh (ChatGPT Image, SnapGen Nano Banana Pro 4K, Gemini). Có kho 100 font Việt hóa của Học Viện TISA, kho 12 phong cách mẫu đẹp dựng sẵn cho mọi khổ (khách chọn theo số), quét mẫu thật trên Dribbble, Behance, Canva, Pinterest, Freepik về bảng đánh số kèm link. Từ khóa: mẫu thiết kế đẹp, chọn mẫu, thiết kế logo, bộ nhận diện thương hiệu, brand identity, làm logo, namecard, danh thiếp, ảnh bìa facebook, banner youtube, avatar, poster, standee, tờ rơi, brand guideline, cẩm nang thương hiệu.
---

# Thiết kế thương hiệu Pro (TISA)

Mục tiêu: học viên có một **bộ nhận diện dùng được ngay**, đồng bộ, đúng chữ tiếng Việt, tệp chuẩn để in và đăng. Làm **từng chặng, chốt từng cái**: mỗi chặng đưa lựa chọn đánh số có ✅ đề xuất, chờ chốt rồi mới sang chặng sau.

## Luật vàng
1. **Chữ tiếng Việt không nhờ AI vẽ.** AI chỉ vẽ biểu tượng, nền, ảnh minh họa, mockup. Tên, slogan, mọi chữ trên ấn phẩm đều dựng bằng font thật (script `dung.py`), nên luôn đúng dấu.
2. **Một nguồn sự thật:** mọi lựa chọn đã chốt ghi vào `thuong-hieu.json` của dự án (mẫu: `mau/thuong-hieu-mau.json`). Các script đọc tệp này để dựng. Sửa màu, font, chữ thì sửa tệp này rồi chạy lại.
3. **Không tốn tiền khi chưa duyệt.** Trước khi tạo ảnh AI hàng loạt, báo số ảnh sẽ tạo. Mỗi lượt logo tối đa 4 đến 6 phương án.
4. **Tự xem lại mọi ảnh trước khi gửi** (mở ảnh ra nhìn): sai dấu, chữ tràn, logo méo, nền sót, chi tiết lỗi thì sửa trước.
5. Không chép thiết kế của người khác. Link Behance, Pinterest, Dribbble chỉ để lấy cảm hứng. Logo cuối cùng phải khác rõ ràng mọi mẫu tham khảo.
6. **Ảnh phải thật, nét, giữ đúng nhân vật.** Có người thật, sản phẩm thật thì theo `references/07-anh-that-giu-nhan-vat.md`: ảnh thật ưu tiên, AI chỉ đổi bối cảnh và luôn có ảnh gốc làm tham chiếu, loại mọi ảnh "mặt AI", da nhựa, tay lỗi. Chạy `kiem_anh.py` trước khi dựng.
7. Không ghi khóa API, mật khẩu vào Bộ Não hay tệp kết quả.
8. Xưng "em", gọi "anh/chị", câu ngắn, không thuật ngữ. Thuật ngữ bắt buộc thì giải thích 3 chữ.

## Chạy script
Thư mục skill gọi tắt là `$S` (trong TISA BOT: `skills/tisa-thiet-ke-thuong-hieu` của bộ não). Python có Pillow:
- macOS/Linux: `~/TISABot/.venv/bin/python` (không có thì `python3`, cần `pip install pillow`).
- Windows: `%USERPROFILE%\TISABot\.venv\Scripts\python.exe` (không có thì `python`).
Xuất ảnh/PDF cần Google Chrome hoặc Edge có sẵn trên máy (script tự tìm).

| Script | Việc |
|---|---|
| `tra_cuu.py nganh "<ngành>"`, `phong-cach [mã]`, `font`, `kieu-logo`, `bang-mau`, `hang-muc` | Tra dữ liệu thiết kế 30 ngành Việt Nam, 14 hướng phong cách |
| `tim_mau.py --nganh <mã> --huong <mã>` | Link tìm mẫu tham khảo |
| `kho_font.py tai` / `liet-ke <loại hoặc mã hướng>` / `mau` / `css <tên hoặc mã>` | Kho font Việt hóa TISA |
| `ghep_luoi.py <ảnh...> --ra <tờ.png> --nhan ... --de-xuat N` | Ghép phương án thành 1 tờ đánh số để chọn |
| `logo_bien_the.py <logo.png> --ra <thư mục>` | Tách nền, bản trắng/đen/1 màu, cỡ chuẩn, favicon, SVG |
| `dung.py <dự án> <hạng mục...>` hoặc `tat-ca` [`--net 2`] | Dựng ấn phẩm từ `thuong-hieu.json` (ảnh màn hình mặc định gấp 2 điểm ảnh) |
| `tao_anh_snapgen.py "<prompt>" --ra <tệp> --anh-mau <ảnh thật>` | Tạo ảnh SnapGen 2K/4K giữ nhân vật (tốn credit) |
| `tao_anh_gemini.py "<prompt>" --ra <tệp>` | Tạo ảnh bằng Gemini khi không có ChatGPT |
| `kiem_anh.py <ảnh...> --kho doc` | Kiểm đủ điểm ảnh, độ nét, dấu hiệu ảnh bệt |
| `mau.py <dự án> <ấn phẩm>` / `--bo N` / `<ấn phẩm> --chon N` | **Kho mẫu đẹp**: 12 phong cách dựng sẵn đúng màu, font, logo → bảng chọn đánh số; chốt mẫu thì xuất bản nét |
| `quet_mau.py <dự án> --chu-de "<chủ đề tiếng Anh>"` | **Quét mẫu trên mạng** (Dribbble, Behance, Canva, Pinterest, Freepik, Unsplash) → bảng đánh số + `nguon.md` link gốc |
| `dung.py <dự án> css` + `xuat.py <tệp.html> --rong --cao` | Thiết kế HTML tự do (skill `claude-design`) đúng màu, font, logo, xuất PNG nét gấp 2 hoặc PDF |

## Bộ demo cho học viên xem trước
Học viên hỏi "em làm được gì", "xem demo", "cho xem mẫu", hoặc chưa hình dung được: gửi bộ demo trong `demo/` của skill này, **không cần chạy gì, không tốn credit**.
- **Gửi cả bộ bằng một dòng đường dẫn thư mục** trong dấu code, tính từ gốc Bộ Não: `skills/tisa-thiet-ke-thuong-hieu/demo/`. Khung chat TISA BOT hiện thẻ đủ 13 trang ảnh + `demo-thiet-ke-thuong-hieu.pdf`, bấm xem từng trang, nút "Tải tất cả". Không ghi tên ảnh lẻ (chỉ hiện 1 ảnh), không ghi đường dẫn khác trong cùng tin.
- Học viên hỏi riêng một phần (logo, in ấn, ảnh người...) thì ghi thêm đường dẫn đủ của trang đó, ví dụ `skills/tisa-thiet-ke-thuong-hieu/demo/trang-09.jpg` (1 gương mặt, 7 tư thế). Danh sách trang ở `demo/README.md`.
- Gửi xong hỏi: "Anh/chị muốn em làm cho công ty mình luôn không ạ? Gõ **bắt đầu** nhé." Không tự đi tiếp khi chưa được trả lời.
- Demo là thương hiệu mẫu cà phê đặc sản **Sương Sớm** (Đà Lạt), người mẫu AI, dự án gốc ở `vi-du/suong-som/` của bộ cài; nói rõ đó là mẫu minh họa, không phải khách thật.

## Kho mẫu đẹp: khách chọn theo số
`mau.py` có 12 phong cách (xem `mau.py --danh-sach`): 1 Tối giản Thụy Sĩ, 2 Sang trọng tối, 3 Chia đôi ảnh – màu, 4 Táo bạo chéo, 5 Tạp chí biên tập, 6 Hình học Bauhaus, 7 Gradient kính mờ, 8 Công nghệ lưới, 9 Tự nhiên hữu cơ, 10 Khung ảnh polaroid, 11 Di sản cổ điển, 12 Nhãn dán vui. Mỗi phong cách tự co giãn cho 10 ấn phẩm: `bai-dang`, `vuong`, `story`, `bia-facebook`, `youtube-thumbnail`, `bia-zalo`, `banner-web`, `poster`, `to-roi`, `namecard`. Số mẫu cố định trên mọi ấn phẩm, nên khách nói "mẫu 3" là đủ.
1. `mau.py <dự án> bai-dang` → `09-mau-chon/bang-chon-bai-dang.png` (12 mẫu, ✅ mẫu hợp ngành nhất). Muốn ít hơn: `--phong-cach 2,3,5`. Chữ lấy từ `thuong-hieu.json`; đổi chữ mẫu ở `noi_dung.mau` hoặc `--td --phu --nhan --cta --anh`.
2. Khách thích 1 mẫu: `mau.py <dự án> --bo 3` → `bang-bo-<tên>.png` xem mẫu đó trên cả bộ (bài đăng, story, bìa, thumbnail, poster, danh thiếp).
3. Chốt: `mau.py <dự án> bai-dang,bia-facebook --chon 3` hoặc `tat-ca --chon 3` → bản nét gấp 2 (in: PDF đúng mm) trong `07-bai-dang/theo-mau/`, `05-mang-xa-hoi/theo-mau/`, `06-in-an/theo-mau/`; lựa chọn ghi vào `phong_cach` trong `thuong-hieu.json`.
4. Luôn mở bảng xem trước khi gửi. Có ảnh thật thì mẫu dùng ảnh đó (khai `anh_quang_cao` hoặc `anh.mau`, khung tự căn theo khuôn mặt, chỉ khai `vi_tri` khi muốn ép), không có thì `--khong-anh`. Mỗi ấn phẩm nên một tư thế khác nhau (`noi_dung.mau.<ấn phẩm>.anh`), xem `references/07-anh-that-giu-nhan-vat.md`.

## Quét mẫu trên mạng cho khách chọn
`quet_mau.py <dự án> --chu-de "real estate brand identity" [--nguon dribbble,behance,canva,pinterest,freepik,unsplash] [--so 6]` → `02-phong-cach/tham-khao/<chủ đề>/bang-tham-khao.png` (ảnh thu nhỏ đánh số, ghi nguồn) + `nguon.md` (số, tên mẫu, link gốc). Chủ đề viết tiếng Anh: ngành + loại ấn phẩm (logo, brand identity, business card, facebook cover, instagram post, poster, packaging) + tính từ (luxury, minimal, playful, vintage). Mỗi lần quét khoảng 1 phút.
- Gửi bảng + 5 đến 8 link nổi bật nhất, hỏi "anh/chị thích số mấy, thích ở điểm nào (màu, bố cục, kiểu chữ)". Ghi số đã chọn vào `ket-qua.md`, phân tích theo bảng trong `references/02-phong-cach.md`, rồi chọn phong cách gần nhất trong kho mẫu `mau.py` hoặc thiết kế riêng (claude-design).
- Nguồn nào ra 0 mẫu (trang chặn máy quét): mở link tìm kiếm trong `nguon.md` bằng trình duyệt (`dq-trinh-duyet`), chụp màn hình gửi khách.
- Mẫu chỉ để tham khảo hướng. Không đưa logo, ảnh, chữ của người khác vào sản phẩm; không gửi ảnh tải về cho khách dùng.

## Skill thiết kế nâng cao (đã cài trong bộ não)
| Việc | Skill |
|---|---|
| Logo chuyên sâu: brief, 8 kiểu logo, dựng SVG sạch, test 16 px, thư viện 1.400 logo SVG thật tra theo kiểu logo, kỹ thuật, hình khối (`search_library.py --type --technique`; nghiêng về thương hiệu công nghệ), bảng trình bày khách | `logo-design` |
| Ảnh bìa bài viết, carousel nhiều ảnh theo phong cách (11 bảng màu × 7 kiểu vẽ; 12 phong cách thẻ) | `baoyu-cover-image`, `baoyu-xhs-images` |
| Viết prompt ảnh cho Nano Banana Pro (SnapGen, Gemini): giữ nhân vật, sửa ảnh, chữ trong ảnh | `nano-banana-image-skill` |
| Chống thiết kế "kiểu AI", có hướng nghệ thuật rõ cho trang web, landing page | `hallmark`, `frontend-design`, `web-8-huong-tham-my` |
| Chiến lược thương hiệu: định vị, nhận diện, đặt tên, soi thương hiệu đối thủ | `brand-positioning`, `brand-identity`, `naming`, `competitor-branding` |
| Poster, nghệ thuật thị giác, chủ đề màu sẵn | `canvas-design`, `theme-factory`, `banner-design` |
| Hệ thống thiết kế, DESIGN.md của 54 thương hiệu lớn | `design-system`, `popular-web-designs`, `design-md` |
| Infographic 21 bố cục × 21 phong cách | `baoyu-infographic`, `ts-infographic` |
Nguồn, giấy phép các skill lấy từ GitHub: `skill-ngoai/NGUON.md` trong gói cài (đều MIT hoặc Apache).

## Thiết kế riêng ngoài khuôn sẵn (claude-design)
Khuôn trong `dung.py` cho bộ cơ bản nhanh và đồng bộ. Khi học viên cần ấn phẩm đặc biệt (key visual ra mắt, poster sự kiện, carousel, menu, bảng giá, voucher, bao bì) hoặc thấy khuôn chưa đủ đẹp: mở skill **`claude-design`** và làm theo quy trình của nó (hỏi brief, 2 đến 3 phương án khác hẳn nhau, tránh kiểu thiết kế AI rập khuôn, tự kiểm trước khi giao), với ràng buộc:
1. `python scripts/dung.py <dự án> css` → `thuong-hieu.css` (font, biến màu `--chinh --phu --nhan --nen --toi`, lớp `.td`) và `thuong-hieu-logo.html` (đoạn logo để chép). Mọi HTML phải `<link>` tệp CSS này, không tự đặt màu, font ngoài bộ đã chốt.
2. Ảnh trong thiết kế: ảnh thật hoặc ảnh AI không chữ theo `references/07-anh-that-giu-nhan-vat.md`; chữ, giá, logo đều là HTML.
3. Lưu HTML trong thư mục dự án (ví dụ `07-bai-dang/rieng/<ten>.html`), xuất `python scripts/xuat.py <tệp.html> --rong 1080 --cao 1350` (PNG gấp 2) hoặc `--pdf --mm 96x61` (in, HTML có `@page`).
4. Mở PNG xem lại: chữ tràn, đè mặt, sai dấu, tương phản kém thì sửa rồi xuất lại.

## Thư mục dự án
Trong TISA BOT: `04-ket-qua/<YYYY-MM-DD>-thiet-ke-thuong-hieu-<ten-cong-ty>/` (công ty trong `cong-ty/<tên>/` thì đặt trong `cong-ty/<tên>/04-ket-qua/` nếu có thư mục đó). Ngoài TISA BOT: thư mục học viên chỉ định.
```
thuong-hieu.json      khóa thương hiệu (luôn cập nhật)
ket-qua.md            tóm tắt các chặng đã chốt (frontmatter theo luật Bộ Não)
01-tom-tat/           tóm tắt thương hiệu, ảnh mẫu học viên gửi, phân tích
02-phong-cach/        link tham khảo, moodboard; tham-khao/<chủ đề>/ mẫu quét trên mạng
03-logo/phuong-an/    ảnh AI các phương án + tờ chọn
03-logo/chon/         logo-chon.png (bản đã chốt)
03-logo/bo-logo/      tách nền, bản màu/trắng/đen, SVG, favicon
03-logo/lockup/       logo ngang, dọc, chỉ chữ, chỉ biểu tượng
04-mau-chu/           brand-board.png
05-mang-xa-hoi/       avatar, bìa Facebook, YouTube, Zalo, thumbnail, chữ ký email
06-in-an/             namecard, giấy tiêu đề, phong bì, tờ rơi, poster, standee, băng rôn (PDF + PNG)
07-bai-dang/          6 mẫu bài đăng; quang-cao/ ảnh quảng cáo 4 khổ; theo-mau/ bản chốt từ kho mẫu
08-ban-giao/          cam-nang-thuong-hieu.pdf, mockup
09-mau-chon/          bảng chọn 12 mẫu từng ấn phẩm, bảng xem cả bộ
anh/                  ảnh nền, ảnh minh họa AI dùng cho ấn phẩm
```

## 9 chặng
Mỗi chặng một tin. Mở đầu tin bằng thanh tiến độ: `Chặng 3/9 · Logo`.

### Chặng 0 · Bắt đầu
Đọc `references/00-bat-dau.md`. Gửi tin chào (kèm dòng đường dẫn thư mục `skills/tisa-thiet-ke-thuong-hieu/demo/` để khung chat hiện đủ 13 trang demo + PDF), hỏi có đọc Bộ Não Thứ 2 không, có `cong-ty/` thì **hỏi thiết kế cho công ty nào** (liệt kê đánh số). Kiểm tra công cụ tạo ảnh theo 3 bước trong `references/cong-cu-anh.md` (ChatGPT, rồi API/MCP như SnapGen, cuối cùng Claude Design). Mỗi lượt tạo ảnh xong luôn hỏi học viên ưng chưa: chưa thì xin ảnh tham khảo hoặc quét thêm 10 mẫu trên mạng (mục "Sau mỗi lượt tạo ảnh") và kho font (`kho_font.py liet-ke`; chưa có thì chạy `kho_font.py tai`, báo học viên chờ 1 đến 3 phút).

### Chặng 1 · Tóm tắt thương hiệu
Từ Bộ Não rút ra bản tóm tắt (`references/01-tom-tat.md`): tên chính xác, ngành, sản phẩm, khách hàng, đối thủ, tính cách 3 đến 5 từ, điều muốn khách cảm nhận, đã có logo/màu cũ chưa, ngân sách in ấn. Chỉ hỏi phần còn thiếu, tối đa 5 câu một lần. Hỏi cần **những hạng mục nào** (đưa danh sách, mặc định chọn hết). Chốt → ghi `tom_tat`, `tinh_cach`, `nganh` vào `thuong-hieu.json`.

### Chặng 2 · Hướng phong cách
`tra_cuu.py nganh "<ngành>"` lấy 3 hướng gợi ý. Đưa **3 hướng** khác nhau rõ (tên, cảm giác, màu, font, kiểu logo, hợp vì sao) + link tham khảo (`references/02-phong-cach.md`): tìm web 2 đến 3 dự án cụ thể mỗi hướng, mở thử được mới gửi, kèm link tìm kiếm từ `tim_mau.py`. Học viên gửi ảnh mẫu yêu thích: phân tích theo bảng trong tệp tham chiếu rồi đề xuất hướng gần nhất. **Muốn xem nhiều mẫu thật**: chạy `quet_mau.py` (logo + brand identity của ngành), gửi bảng đánh số cho khách chọn. Chốt 1 hướng (có thể trộn).

### Chặng 3 · Logo
Đọc `references/03-logo.md`. Viết 4 đến 6 ý tưởng biểu tượng khác nhau về ý nghĩa (một dòng mỗi ý), tạo ảnh từng ý (chỉ biểu tượng, không chữ, nền trắng), `ghep_luoi.py` ra tờ chọn có ✅. Học viên chọn, sửa (đổi màu, bớt chi tiết, đậm hơn) bằng cách gửi lại ảnh đã chọn làm ảnh tham chiếu. Chốt → lưu `03-logo/chon/logo-chon.png`, chạy `logo_bien_the.py`, mở `logo-mau-trong-suot.png` kiểm tra. Sau đó chọn **font chữ cho tên** (chặng 4 làm cùng lúc được) rồi `dung.py <dự án> logo` ra lockup ngang, dọc, chỉ chữ, chỉ biểu tượng; gửi `bo-logo-tong-hop.png`. Học viên đã có logo: bỏ qua phần tạo, đưa logo vào `logo_bien_the.py`, `logo.kieu` = `anh` nếu logo đã có chữ.

### Chặng 4 · Màu và font
Màu: lấy từ logo (script in ra màu trích được) + hướng phong cách → 5 màu: chính, phụ, nhấn, nền, chữ (`references/04-mau-font.md`). Font: đưa 3 cặp font (tiêu đề + nội dung), ưu tiên font **tự do thương mại** trong kho TISA hoặc Google Fonts; gửi ảnh mẫu font (`kho_font.py mau` có sẵn bảng mẫu theo nhóm trong `mau-font/`). Chốt → ghi `mau`, `font` vào `thuong-hieu.json`, chạy `dung.py <dự án> brand-board`, gửi brand board để duyệt tổng thể.

### Chặng 5 · Mạng xã hội
`dung.py <dự án> avatar bia-facebook youtube zalo chu-ky-email`. Muốn ảnh nền đẹp hơn mảng màu: tạo ảnh nền AI không chữ theo `references/05-ung-dung.md`, lưu vào `anh/`, khai trong `thuong-hieu.json` mục `anh` rồi dựng lại. Gửi kèm `bia-facebook-xem-thu.png` (khung điện thoại). **Muốn đẹp hơn, nhiều lựa chọn**: `mau.py <dự án> bia-facebook` (và `youtube-thumbnail`, `bia-zalo`) cho khách chọn số, rồi `--chon N`. Chốt từng tấm.

### Chặng 6 · In ấn văn phòng
Hỏi thông tin trên namecard (từng người: tên, chức vụ, số, email). `dung.py <dự án> namecard giay-tieu-de phong-bi`. Muốn chọn kiểu danh thiếp: `mau.py <dự án> namecard` (12 mẫu 2 mặt) rồi `namecard --chon N`. Gửi PNG xem, PDF để in (đã có tràn lề 3 mm). Nhắc: in thử 1 tờ, màu CMYK là quy đổi.

### Chặng 7 · Ấn phẩm quảng bá
Hỏi nội dung (điểm nổi bật, dịch vụ, lời kêu gọi). `dung.py <dự án> to-roi poster standee banner-ngang`. Ảnh minh họa AI hoặc ảnh thật của doanh nghiệp đặt vào `anh/` rồi khai trong `thuong-hieu.json`.

### Chặng 8 · Phong cách bài đăng
`dung.py <dự án> bai-dang` ra 6 mẫu (thông báo, khuyến mãi, kiến thức, cảm nhận khách, sản phẩm, câu nói). Nội dung lấy từ Bộ Não (sản phẩm thật, giá thật nếu hồ sơ cho phép). Gửi tờ tổng hợp, kèm quy tắc đăng 5 dòng (`references/05-ung-dung.md`). Khách muốn chọn kiểu khác: `mau.py <dự án> bai-dang` (12 mẫu), `--bo N` xem cả bộ, `tat-ca --chon N` đồng bộ mọi ấn phẩm theo mẫu đã chọn.
**Ảnh quảng cáo từ ảnh thật** (`references/07-anh-that-giu-nhan-vat.md`): xin ảnh thật (chủ, nhân viên, sản phẩm, cửa hàng) hoặc lấy từ Kho tư liệu; cần bối cảnh mới thì tạo bằng ChatGPT/SnapGen với ảnh thật làm tham chiếu, so mặt với ảnh gốc, `kiem_anh.py`, rồi khai `anh_quang_cao` và chạy `dung.py <dự án> anh-quang-cao` (ra 4 khổ: dọc, vuông, ngang, story).

### Chặng 9 · Bàn giao
`dung.py <dự án> cam-nang` ra cẩm nang PDF gom mọi thứ. Tùy chọn: 3 đến 4 mockup AI (namecard trên bàn, bảng hiệu, ly, túi giấy) dùng logo làm ảnh tham chiếu, lưu `08-ban-giao/mockup/` rồi dựng lại cẩm nang. Viết `ket-qua.md`, cập nhật `muc-luc.md` và `nhat-ky.md` theo luật Bộ Não (`references/06-ban-giao.md`). Nhắc tra trùng nhãn hiệu trên cổng IP Việt Nam trước khi in số lượng lớn.

## Chỉnh sửa sau khi đã chốt
Học viên đổi ý (màu khác, font khác, sửa số điện thoại): sửa `thuong-hieu.json`, chạy lại `dung.py <dự án> tat-ca` (khoảng 1 phút), gửi lại những tấm thay đổi. Không cần tạo lại ảnh AI.

## Khi kẹt
- Không có công cụ ảnh nào: vẫn làm được logo chữ (`logo.kieu` = `chu`) hoặc biểu tượng hình học đơn giản dựng bằng HTML/SVG; hoặc đưa prompt để học viên tự dán vào ChatGPT, gửi ảnh lại.
- Xuất ảnh lỗi "không tìm thấy Chrome": nhờ học viên cài Google Chrome.
- Logo AI có chữ lạ, sai chính tả: tạo lại, thêm "no text, no letters" vào đầu prompt; hoặc tự cắt bỏ phần chữ.
