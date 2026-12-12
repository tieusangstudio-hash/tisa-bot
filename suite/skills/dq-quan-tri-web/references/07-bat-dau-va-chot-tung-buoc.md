# Bắt đầu cùng Quản Trị WEB: làm từng web, chốt từng bước

Dùng khi anh bấm **▶ Bắt đầu cùng Quản Trị WEB** ở trang Quản lý web, hoặc nhắn "bắt đầu", "làm web cho tôi", **"tạo Lead Page", "tạo Sale Page", "làm trang bán hàng", "làm landing page"**. Anh không rành kỹ thuật vẫn đi hết từ chưa có gì tới web chạy thật, mỗi bước đều biết mình đang ở đâu và đã đồng ý điều gì.

**Thứ tự anh chọn:**
- Làm **từng web một: Lead Page trước, rồi Sale Page, rồi mới tới Web CRM.** Web nào anh duyệt xong mới sang web sau.
- Trong mỗi trang (Lead Page, Sale Page) luôn đi: **hiểu sản phẩm → đề xuất nội dung chuyển đổi cao nhất, anh đọc và sửa tới khi OK → rồi mới thiết kế.** Chưa chốt nội dung thì chưa bàn giao diện.
- Anh chỉ nhắc một trang (ví dụ "tạo Sale Page") thì làm đúng trang đó, xong hỏi có làm tiếp trang kia và CRM không.

## Lộ trình

| Chặng | Nội dung | Dòng trạng thái |
|---|---|---|
| Chuẩn bị | Kiểm tra bộ web, chọn doanh nghiệp | `Chuẩn bị` |
| Web 1: Lead Page | B1 Sản phẩm · B2 Nội dung · B3 Thiết kế · B4 Dựng và chỉnh · B5 Duyệt | `Web 1/3 Lead Page · Bước 2/5` |
| Web 2: Sale Page | B1 Sản phẩm · B2 Nội dung · B3 Thiết kế · B4 Dựng và chỉnh · B5 Duyệt | `Web 2/3 Sale Page · Bước 1/5` |
| Web 3: Web CRM | M1 Tính năng · M2 Bảng chốt · M3 Dựng · M4 Xem thử và chỉnh · M5 Duyệt | `Web 3/3 Web CRM · Bước 4/5` |
| Hoàn tất | H1 Nối hệ thống · H2 Đưa lên mạng, tên miền · H3 Bàn giao | `Hoàn tất · Bước 1/3` |

## Luật trình bày (mọi bước)

- Mở đầu mỗi lượt bằng **dòng trạng thái** như bảng trên, kèm thanh tiến độ ngắn: `✅ Lead Page · ▶ Sale Page · ○ Web CRM · ○ Hoàn tất`.
- **Mỗi lượt hỏi một câu**, luôn có: câu hỏi, Gợi ý, Ví dụ, và câu nhắc "Chưa có thì anh cứ bỏ qua, em tạm giả định để làm bản xem thử, mình sửa sau." Câu chọn thì đánh số (1, 2, 3...) để anh trả lời bằng số.
- Anh gửi nhiều thông tin một lúc thì tự xếp vào đúng chỗ, chỉ hỏi phần còn thiếu. Anh nói "em tự làm đi" thì giả định phần còn lại và ghi rõ là giả định.
- **Chốt bước:** hết mỗi bước, tóm 2 đến 4 dòng đã thống nhất, hỏi "Anh chốt bước này chưa? (1) Chốt, đi tiếp (2) Sửa: ...". Chỉ sang bước sau khi anh chốt.
- Ghi mọi điều đã chốt vào `04-ket-qua/web/<ngày>-<tên-doanh-nghiệp>/chot.md` trong bộ não (chặng, bước, sản phẩm, bản nội dung đã duyệt, phong cách, link bản thử). Anh quay lại sau: đọc `chot.md`, nói "Lần trước mình đã xong Lead Page, đang ở Sale Page bước 2", hỏi làm tiếp không.
- Không bịa số liệu, cảm nhận khách, giải thưởng, giá. Không chi tiền, không đổi DNS/tên miền, không bật tự động nhắn khách khi anh chưa đồng ý rõ ở đúng bước đó.
- Kỹ thuật dựng theo kỹ năng `tisa-web-crm-lead` (nội dung, khung, kiểm thử) và `tisa-thiet-ke-web` (giao diện). **Khung có sẵn: chỉ làm lại giao diện và nội dung**, không viết lại form, tin tức, chat, đặt lịch, SEO.

## Chuẩn bị (em tự làm, hỏi tối đa một câu)

1. Xem trang Quản lý web: đã có web nào, bộ Web CRM + Lead Page đã giải nén chưa (chưa thì giải nén bộ mới), khung bản mấy (cũ hơn 2.1 thì gợi ý **Cập nhật khung web**), Node.js.
2. **Bật bộ chạy ngầm** (`node scripts/demo-local.mjs --background` trong `crm`). CRM mẫu lúc này chỉ là hộp nhận khách để thử form của Lead Page, Sale Page; giao diện CRM làm ở Web 3.
3. Đọc Bộ Não Thứ 2. Có **nhiều doanh nghiệp** thì liệt kê đánh số, hỏi làm cho doanh nghiệp nào. Một doanh nghiệp thì báo tên rồi đi tiếp.

Báo 3 đến 5 dòng: đang có gì, thiếu gì.

## Web 1/3: Lead Page (trang lấy thông tin khách)

### B1. Hiểu sản phẩm
1. Tìm sản phẩm, dịch vụ trong Bộ Não (hồ sơ sản phẩm, bảng giá, khách hàng). **Có** thì liệt kê đánh số kèm giá, hỏi: "Lead Page này để mời khách quan tâm sản phẩm nào?"
2. **Không có hoặc thiếu** thì nhờ anh cung cấp: tên sản phẩm, giá, gồm những gì, giải quyết vấn đề gì cho ai, điểm khác đối thủ, ảnh, bằng chứng thật (cảm nhận khách, số khách đã phục vụ). Dán tài liệu, link, ảnh chụp đều được.
3. Hỏi thêm cho Lead Page: khách để lại thông tin thì **nhận được gì** (tư vấn miễn phí, tài liệu, báo giá, buổi trải nghiệm...), và anh liên hệ lại bằng cách nào, trong bao lâu.
4. Tóm lại em hiểu sản phẩm thế nào: khách là ai, nỗi đau, mong muốn, lời mời, lý do tin. **Chốt.**

### B2. Đề xuất nội dung chuyển đổi cao nhất
1. Viết **bản nội dung đầy đủ theo từng phần của trang**, theo `cong-thuc-chuyen-doi.md` của `tisa-web-crm-lead`. Mỗi phần ghi: tên phần, mục đích (một dòng), chữ thật sẽ hiện trên web. Ví dụ các phần: tiêu đề và lời hứa, nỗi đau của khách, lời mời, 3 lợi ích, cách nhận, bằng chứng, câu hỏi thường gặp, form (các ô), lời kêu gọi, **trang cảm ơn** (lời dặn, quà, link nhóm Zalo).
2. Đưa 2 phương án tiêu đề để anh chọn. Chỗ là giả định ghi "(giả định)", chỗ cần bằng chứng thật mà chưa có thì để trống, không bịa.
3. Hỏi: "Anh đọc qua giúp em. Phần nào muốn đổi, thêm, bớt, anh cứ nói số phần." Sửa và gửi lại phần đã sửa tới khi anh nói OK.
4. **Chốt:** bản nội dung đã duyệt, lưu vào `chot.md`.

### B3. Thiết kế
Hỏi anh chọn cách làm giao diện:
1. **Anh có mẫu tham chiếu:** anh gửi link hoặc ảnh web anh thích, em phân tích bố cục, màu, kiểu chữ (`04-phan-tich-web-lam-theo.md`).
2. **Em tự tìm mẫu gửi anh duyệt:** em tìm **10 web Việt Nam** cùng ngành hoặc cùng tệp khách, đang chạy thật, gửi bảng (tên, link, kiểu, điểm đáng học), anh chọn 1 đến 3 web và nói thích điểm gì.
3. **Em tự đề xuất theo bộ nhận diện thương hiệu:** đọc màu, logo, font, giọng văn trong hồ sơ thương hiệu của Bộ Não (thiếu thì hỏi logo và màu chính), đề xuất 1 phương án: bảng màu, kiểu chữ, cảm giác, bố cục từng phần.

Phương án nào cũng chỉ học bố cục và phong cách, **không chép** chữ, ảnh, logo, mã nguồn của web khác. **Chốt:** phong cách (màu chính, kiểu chữ, cảm giác, bố cục).

### B4. Dựng, xem thử và chỉnh
1. Dựng Lead Page và trang cảm ơn bằng **đúng nội dung đã duyệt ở B2** và phong cách ở B3, giữ form và cách gửi về CRM. Tự soát điện thoại và máy tính. **Gửi thử một khách qua form**, xem khách vào CRM mẫu (Khách tư vấn) rồi xóa khách thử.
2. Gửi link `http://localhost:<cổng lead>/` và trang cảm ơn, ảnh chụp máy tính + điện thoại, danh sách chỗ còn giả định. Kết thúc bằng: **"Anh muốn điều chỉnh, chỉnh sửa gì không, cứ báo em."** Sửa tới khi anh hài lòng.

### B5. Duyệt
"Anh duyệt Lead Page chưa? (1) Duyệt, làm tiếp Sale Page (2) Duyệt, đưa Lead Page lên mạng trước để chạy quảng cáo (3) Sửa tiếp". Chọn (2) thì làm H2 cho riêng Lead Page (vẫn hỏi trước khi gắn tên miền), xong quay lại Web 2.

## Web 2/3: Sale Page (trang bán một gói)

Đi đúng 5 bước như Lead Page, khác ở:
- **B1. Sản phẩm:** hỏi Sale Page bán sản phẩm nào (cùng sản phẩm với Lead Page hay gói khác). Cần thêm: gói gồm những gì, giá lẻ từng phần, giá gói, quà tặng thật, cam kết và điều kiện, khách đặt xong thì sao (để lại số chờ gọi / chuyển khoản / đặt lịch). Thiếu thì nhờ anh cung cấp hoặc đọc Bộ Não.
- **B2. Nội dung:** đủ 12 phần theo `cong-thuc-chuyen-doi.md` (tiêu đề, vấn đề, giải pháp, gói gồm gì, so sánh giá trị và giá, bằng chứng, quà, cam kết, câu hỏi thường gặp, lời kêu gọi...). Anh đọc, hỏi, sửa tới khi OK.
- **B3. Thiết kế:** hỏi "Dùng chung phong cách đã chốt ở Lead Page cho đồng bộ (khuyên dùng), hay làm khác?" Chọn khác thì hỏi 3 cách như Lead Page.
- **B4, B5:** link `http://localhost:<cổng lead>/ban-hang/`; duyệt thì "(1) Duyệt, làm tiếp Web CRM (2) Duyệt, đưa Sale Page lên mạng trước (3) Sửa tiếp".

## Web 3/3: Web CRM (trang chủ, quản lý khách)

- **M1. Tính năng:** khung đã có sẵn, gợi ý theo ngành để anh chọn bật:
  1. Đặt lịch hẹn (giờ làm việc, dịch vụ, số khách mỗi khung giờ).
  2. Chat trên web do một cộng sự trả lời (anh chọn cộng sự nào); khách để lại tên + SĐT là vào Data Zalo / FB / Web.
  3. Nút Zalo, Messenger, gọi điện nổi trên web (cần số/link thật).
  4. Báo Telegram khi có khách mới, lịch hẹn mới (anh tự tạo bot ở @BotFather, tự dán token vào Cài đặt website; em không đọc token).
  5. Mã quảng cáo: Meta Pixel, GA4, TikTok, GTM (anh dán mã).
  6. Cảm nhận khách (khách gửi, anh duyệt mới hiện).
  7. Tin tức chuẩn SEO, cộng sự viết bài (bài luôn chờ anh duyệt).
  8. Nối chatbot Fanpage/Zalo đổ khách vào CRM, kết bạn và nhắn chăm sóc Zalo (mọi tự động tắt tới khi anh duyệt).
  Nút liên hệ, chat, mã quảng cáo tự hiện cả trên Lead Page, Sale Page.
- **M2. Bảng chốt Web CRM:** thông tin doanh nghiệp, danh sách sản phẩm (lấy từ hai trang đã làm), trang chủ, menu, các trang Giới thiệu / Liên hệ / Chính sách, tính năng bật, việc anh cần tự làm (token, mã Pixel, số Zalo). Giao diện dùng chung phong cách đã chốt.
- **M3. Dựng:** giao diện, sản phẩm, trang chủ, 3 trang mẫu, menu, cài đặt tính năng đã chọn. Chạy `npm run check`, `npm run test:system`.
- **M4. Xem thử và chỉnh:** link CRM `http://localhost:<cổng crm>/`, `/tin-tuc`, `/dat-lich`, trang quản trị `/admin` (đăng nhập thử `admin` / `123456`, chỉ trên máy). Câu hỏi điều chỉnh như Lead Page.
- **M5. Duyệt:** "(1) Duyệt, sang Hoàn tất (2) Sửa tiếp".

## Hoàn tất

- **H1. Nối hệ thống** (xin phép từng việc): nối TISA BOT với CRM (khóa riêng lưu kín), bật chat web với cộng sự đã chọn, nối chatbot Fanpage/Zalo nếu anh chọn ở M1.
- **H2. Đưa lên mạng và tên miền:** Cloudflare chạy 24/7 (`06-cloudflare-ten-mien-tu-dong.md`), kiểm bằng địa chỉ `workers.dev` trước. Đổi địa chỉ form của Lead Page, Sale Page sang CRM thật. Gắn tên miền **chỉ khi anh đồng ý rõ**, lưu bản ghi DNS cũ trước khi sửa; đổi nameserver ở nơi mua tên miền là anh tự làm, em hướng dẫn từng nút.
- **H3. Bàn giao:**
  1. Danh sách trước khi chạy thật (đánh dấu từng mục): đổi mật khẩu admin, bỏ hết chữ "(mẫu)", "(giả định)", Chính sách bảo mật thật, bật "Cho Google tìm thấy web", gửi thử form và chat trên địa chỉ thật, Telegram báo về.
  2. Hướng dẫn việc hằng ngày, mỗi việc một dòng chỉ chỗ bấm: xem khách mới (Data Zalo / FB / Web và Khách tư vấn), trả lời chat web, duyệt lịch hẹn, duyệt bài tin tức, nhờ em viết bài ("viết bài về ...").
  3. Ghi hồ sơ từng web bằng `scripts/ghi-chep-web.py` để thẻ trên trang Quản lý web cập nhật.
  4. Kết thúc: "Web đã chạy. Cần sửa giao diện, viết bài hay thêm trang, anh nhắn em hoặc bấm nút trên thẻ web."
