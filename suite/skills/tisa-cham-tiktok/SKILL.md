---
name: tisa-cham-tiktok
description: "Chăm sóc tài khoản TikTok trên Trình duyệt TISA chạy ngầm: dựng hồ sơ (tên, TikTok ID, tiểu sử, ảnh đại diện), trả lời bình luận video, trả lời tin nhắn khách gửi tới, trực live TikTok (đọc bình luận, trả lời, ghi khách chốt đơn), lọc bình luận rác. Luôn dùng kèm tisa-cham-kenh. Từ khóa: chăm sóc tiktok, trả lời bình luận tiktok, tin nhắn tiktok, trực live tiktok, tiktok studio, đổi tên tiktok, tiểu sử tiktok."
group: Chăm kênh
---
# Chăm Sóc TikTok

Đọc `tisa-cham-kenh` trước (mở đầu, luật an toàn, sổ tay kênh). Tệp này chỉ có phần riêng của TikTok.

TikTok là nền tảng **nhạy nhất với thao tác máy**. Giữ nhịp chậm, ca ngắn, tài khoản mới thì giữ một nửa trần. Không dùng thư viện đọc live không chính thức (TikTokLive, TikTok-Live-Connector): đó là cổng không chính thức và giấy phép AGPL không hợp với TISA BOT. Mọi việc làm trên trang TikTok trong trình duyệt đã đăng nhập.

## Trình duyệt
Mỗi tài khoản một trình duyệt TISA tên `TikTok - <tên>`. Đăng nhập tại `https://www.tiktok.com/login` (người dùng tự làm: mã QR từ app, hoặc email/số điện thoại, mã xác minh, kéo ghép hình). Xong kiểm ảnh đại diện góc phải đúng tài khoản rồi `op=chay_ngam bat=true`.

**Mẹo đã biết**: mở thẳng đường dẫn một video khi đã đăng nhập có thể bị TikTok trả lỗi 403. Vào video bằng cách bấm từ trang hồ sơ (`https://www.tiktok.com/@<id>`) hoặc từ TikTok Studio.

## Dựng hồ sơ
Theo `tisa-cham-kenh/references/dung-kenh.md`. Riêng TikTok:
- **Tài khoản mới**: người dùng tự đăng ký (`https://www.tiktok.com/signup`) trong trình duyệt riêng; em mở sẵn trang và `wait_user`. Không đăng ký hộ.
- **Sửa hồ sơ**: `https://www.tiktok.com/@<id>` → **Sửa hồ sơ** (Edit profile): Ảnh hồ sơ (bấm biểu tượng bút, `op=upload` ảnh vuông 1080x1080), **TikTok ID** (username), **Tên**, **Tiểu sử**. Bấm **Lưu** là công khai: chờ Duyệt.
- TikTok ID: chữ, số, gạch dưới, dấu chấm, tối đa 24 ký tự, đổi khoảng 30 ngày một lần. Tên đổi khoảng 7 ngày một lần. Trang báo giới hạn khác thì theo trang, ghi ngày đổi vào sổ tay.
- **TikTok không có ảnh bìa.** Chỉ làm ảnh đại diện (bản cắt tròn) và tiểu sử.
- Link trong tiểu sử thường chỉ hiện với tài khoản Doanh nghiệp hoặc đủ người theo dõi. Chuyển sang tài khoản Doanh nghiệp làm trên app điện thoại (Cài đặt → Tài khoản → Chuyển sang tài khoản doanh nghiệp): em hướng dẫn từng bước, người dùng tự bấm.

## Bình luận
- Cách 1 (gọn): **TikTok Studio** `https://www.tiktok.com/tiktokstudio` → mục Bình luận (Comments) nếu tài khoản có; lọc bình luận chưa trả lời.
- Cách 2: trang hồ sơ → bấm từng video mới → khung bình luận bên phải. Đọc hết bình luận mới của video trước khi trả lời.
- Trả lời: bấm **Trả lời** (Reply) dưới bình luận, `op=type` vào ô bình luận (ô kiểu Draft.js: công cụ đã tự xử lý, báo `LOI` thì chưa gửi), bấm **Đăng** (Post) hoặc Enter.
- Thả tim bình luận (biểu tượng trái tim cạnh bình luận) cho bình luận khen, câu hỏi hay: trong trần.
- Rác, lừa đảo: menu ⋯ của bình luận → Xóa hoặc Báo cáo chỉ khi sổ tay cho phép. Từ rác lặp lại nhiều: đề xuất người dùng bật **Lọc từ khóa** trong Cài đặt → Quyền riêng tư → Bình luận (làm trên app hoặc web, người dùng duyệt).
- Ghim bình luận (⋯ → Ghim) cho câu trả lời chứa thông tin quan trọng của video, khi người dùng muốn.

## Tin nhắn
- Trang: `https://www.tiktok.com/messages`. Chỉ **trả lời người đã nhắn tới**. Yêu cầu tin nhắn (Message requests) từ người lạ: đọc, trả lời nếu là khách hỏi thật; rác thì bỏ qua.
- TikTok giới hạn nhắn tin: tài khoản dưới 16 tuổi không có tin nhắn; nhiều người chỉ nhận tin từ người theo dõi lẫn nhau. Không nhắn được thì **không tìm cách vòng** (không theo dõi người ta để được nhắn), mà trả lời công khai mời họ nhắn trước hoặc sang Zalo.
- Tin chủ động: tối đa một tin cho khách đã bình luận xin tư vấn, đúng luật `luat-an-toan.md`.
- Không gửi link lạ, link rút gọn; TikTok hay chặn tin có link. Ưu tiên ghi "Zalo <số>" hoặc tên trang.

## Trực live
Làm theo vòng trong `tisa-cham-kenh/references/vong-truc-live.md`. Riêng TikTok:
1. **Điều kiện**: tài khoản phải đủ điều kiện live của TikTok (tuổi, số người theo dõi; TikTok tự báo). Người dùng live bằng điện thoại hoặc LIVE Studio; em trực trên máy.
2. **Mở trang live**: trình duyệt của tài khoản đang live (hoặc tài khoản người kiểm duyệt do chủ gán), `https://www.tiktok.com/@<id>/live`. Mở thẳng bị 403 thì vào trang hồ sơ rồi bấm ô LIVE.
3. Vòng: `op=doc_live` → `op=gui_live text="@tên ..."` (tối đa 150 ký tự, nên dưới 80). Bình luận live chạy rất nhanh: chỉ trả lời CHỐT ĐƠN, XIN NHẮN RIÊNG, HỎI; chào gom mỗi 10 đến 15 phút một câu.
4. TikTok **nhạy nhất với thao tác máy**: tài khoản mới tối đa 20 câu mỗi giờ live; không gửi hai câu giống nhau liền nhau; tài khoản người kiểm duyệt **không** dùng để mồi giá, bình luận ảo.
5. **Chốt đơn**: mời khách nhắn tin cho tài khoản (hoặc Zalo đã chốt). Sau live mở `https://www.tiktok.com/messages` trả lời người đã nhắn. Có giỏ hàng TikTok Shop: hướng dẫn khách bấm giỏ hàng, không tự tạo đơn hộ.
6. Thấy cảnh báo vi phạm trong live (TikTok tạm ngừng live, cảnh báo nội dung): dừng gửi, `op=screenshot`, báo người dùng ngay.

## Báo cáo
TikTok Studio → Số liệu phân tích: lượt xem video, người theo dõi mới, bình luận, live (người xem, thời lượng). Chép số thật, phân tích theo `social-media-analyzer`.
