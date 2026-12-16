---
name: tisa-truc-live-facebook
description: "Trực live Facebook và chăm Fanpage, Facebook cá nhân: tạo Fanpage, đặt tên, username, tiểu sử, ảnh đại diện, ảnh bìa 1640x624; live trên Fanpage đi kết nối Meta chính thức của TISA BOT (bình luận vào Hộp thư, bot trả lời công khai, nhắn riêng); live trên trang cá nhân làm bằng Trình duyệt TISA chạy ngầm: đọc bình luận, trả lời, ghi khách chốt đơn, nhắn Messenger người xin tư vấn. Luôn dùng kèm tisa-cham-kenh. Từ khóa: trực live facebook, livestream facebook, chốt đơn live, trả lời bình luận live, tạo fanpage, ảnh bìa fanpage, messenger."
group: Chăm kênh
---
# Trực Live Facebook

Đọc `tisa-cham-kenh` trước (mở đầu, luật an toàn, sổ tay kênh). Tệp này chỉ có phần riêng của Facebook.

**Hỏi ngay câu đầu: live trên Fanpage hay trên trang cá nhân?** Hai đường khác nhau:

| | Fanpage | Trang cá nhân |
|---|---|---|
| Đường làm | **Kết nối Meta chính thức** (API) của TISA BOT: ổn định, đúng chuẩn Facebook | Trình duyệt TISA đã đăng nhập (Facebook không có API cho trang cá nhân) |
| Trả lời bình luận | Hộp thư TISA BOT hoặc bot tự trả lời công khai | Gõ trên trang live trong trình duyệt |
| Nhắn riêng | Messenger của Trang (một tin riêng cho mỗi bình luận, sau đó khách trả lời thì nói tiếp trong 24 giờ) | Messenger cá nhân, người lạ vào "Tin nhắn chờ"; rất dễ bị coi là spam |
| Rủi ro | Thấp | Cao hơn: giữ trần thấp, ưu tiên trả lời công khai |

Khuyên người dùng bán hàng bằng **Fanpage**. Trang cá nhân chỉ để chủ tự live, cộng sự hỗ trợ nhẹ.

## Trình duyệt
Mỗi tài khoản Facebook cá nhân một trình duyệt TISA tên `Facebook - <tên>`. Đã có tài khoản này trong menu Hội nhóm thì **dùng chung trình duyệt đó** (đã đăng nhập), không tạo trùng. Fanpage do tài khoản cá nhân quản lý, nên cùng trình duyệt; chuyển sang "dùng với tư cách Trang" khi cần sửa Trang.

## Dựng Fanpage, hồ sơ cá nhân
Theo `tisa-cham-kenh/references/dung-kenh.md` và skill `ts-xay-dung-fanpage` (3 phương án tên, danh mục, username, giới thiệu, nút hành động, gói nội dung khởi động). Riêng Facebook:
- **Tạo Fanpage**: `https://www.facebook.com/pages/create`: Tên Trang, Hạng mục, Tiểu sử → dừng trước nút **Tạo Trang**, chờ Duyệt. Sau đó: ảnh đại diện (vuông 1080x1080), ảnh bìa (`bia-facebook-1640x624.png`, xem bản `bia-facebook-xem-thu.png` để chữ không bị cắt trên điện thoại), thông tin liên hệ, nút hành động (Nhắn tin / Gọi ngay), username (Cài đặt Trang → Username, từ 5 ký tự).
- **Hồ sơ cá nhân**: chỉ chỉnh tiểu sử, ảnh bìa, ảnh đại diện **thật** của người dùng, mục Giới thiệu. **Không đổi tên cá nhân sang tên thương hiệu** (Facebook yêu cầu tên thật). **Không tạo tài khoản cá nhân mới.**
- Đổi tên Trang: Facebook xét duyệt và giới hạn số lần. Báo người dùng trước.

## Live trên Fanpage (đường chính thức)
1. **Kiểm tra kết nối**: Fanpage đã nối kênh Messenger trong TISA BOT chưa (trang Kết nối kênh, mục Messenger; dòng **Nhận bình luận Trang** phải xanh). Chưa nối hoặc vàng: giao **Đạt Đấu Nối** (`tisa-dau-noi`) theo `docs/31-messenger.md`. Kết nối cần tên miền HTTPS của TISA BOT.
2. **Chọn cách xử lý bình luận** cho Fanpage (form kết nối hoặc danh sách Fanpage đã nối), theo mức tự động trong sổ tay:
   - Mức 1: **Hiện ở Hộp thư, bạn trả lời**: bình luận live vào Hộp thư TISA BOT, em soạn câu, người dùng bấm gửi.
   - Mức 2, 3: **Bot tự trả lời công khai**: bot của Fanpage trả lời ngay dưới bình luận, đọc Bộ Não để trả lời đúng.
   - Fanpage có công tắc cho bot **nhắn riêng** người bình luận: chỉ bật khi người dùng đồng ý; Facebook cho một tin riêng mỗi bình luận.
   Đổi cài đặt kênh là đổi cấu hình: nói rõ sẽ đổi gì, chờ người dùng đồng ý, làm bằng `op=ui_tisa` hoặc hướng dẫn người dùng bấm.
3. **Nạp kiến thức cho bot trước live**: ghi kịch bản live (sản phẩm, giá live, mã giảm, số suất thật, cú pháp chốt, giờ chốt) vào sổ tay kênh `02-kien-thuc/cham-kenh/facebook-<trang>.md` để bot và em cùng đọc. Hỏi người dùng duyệt bản kịch bản trước giờ live.
4. **Trong live**: theo dõi Hộp thư (hội thoại bình luận mới của bài live). Mức 1: soạn câu trả lời cho từng bình luận trong Hộp thư (nút nhờ bot soạn), người dùng gửi. Mức 2, 3: đọc lại câu bot đã trả lời, thấy sai thì báo người dùng tiếp quản ngay.
5. Khách chốt đơn: ghi danh sách khách chốt trong tệp ca trực; nhắn riêng qua nút **Nhắn riêng** của hội thoại bình luận (Messenger của Trang).
6. Muốn có **sổ ca và danh sách chốt đơn tự động** như live cá nhân: mở bài live của Trang trong trình duyệt đã đăng nhập tài khoản quản trị Trang và chạy `op=doc_live` để đọc (chỉ đọc). Việc trả lời vẫn đi kênh Messenger chính thức ở bước 4; không trả lời song song bằng trình duyệt để khách không nhận hai câu.

## Live trên trang cá nhân (trình duyệt)
Làm theo vòng trong `tisa-cham-kenh/references/vong-truc-live.md`. Riêng Facebook cá nhân:
1. Mở bài live đang phát (từ trang cá nhân → bài live, hoặc link người dùng đưa) trong trình duyệt của tài khoản. Khung bình luận chọn "Mới nhất" hoặc "Tất cả bình luận" nếu có.
2. Vòng: `op=doc_live` → `op=gui_live text="..."`. `gui_live` gửi bình luận mới vào ô "Viết bình luận" của bài live, nhắc tên khách trong câu. Muốn trả lời **ngay dưới** một bình luận: bấm **Phản hồi** dưới bình luận đó (`op=tim chu="Phản hồi"`), `op=type`, `op=press key=Enter`, rồi lần đọc sau thêm `da_tra_loi="<số #>"`.
3. **Nhắn riêng**: chỉ người xin tư vấn hoặc chốt đơn, tối đa một tin, mở Messenger (`https://www.facebook.com/messages`) tìm đúng người (bấm từ tên họ trong bình luận để mở hồ sơ, rồi Nhắn tin). Người lạ nhận tin ở "Tin nhắn chờ": nói trước trong bình luận "em vừa nhắn riêng, anh/chị xem mục tin nhắn chờ giúp em nha".
4. Gặp "Hành động bị hạn chế", "Bạn đang bình luận quá nhanh": dừng theo `luat-an-toan.md`. Facebook khóa tính năng bình luận trên trang cá nhân rất nhanh khi trả lời dồn dập: trang cá nhân tối đa 30 câu mỗi giờ live.

## Ngoài live
- Bình luận bài Fanpage thường: cùng đường kết nối Meta như live.
- Bình luận bài trang cá nhân: trình duyệt, theo `tra-loi-binh-luan.md`.
- Đăng bài nhóm, quét khách trong nhóm: việc của menu Hội nhóm, không làm ở đây.

## Báo cáo
Sau live: số bình luận, số đã trả lời, khách chốt (bảng), câu hỏi lặp nhiều, khách chưa được trả lời. Số liệu bài live của Fanpage: hỏi TISA BOT số liệu Trang (kết nối Meta) hoặc Meta Business Suite → Thông tin chi tiết. Không bịa số.
