# Luật an toàn chuẩn nền tảng

Nói thật với người dùng một lần ở đầu: **không có cách tự động nào bảo đảm 100% không bị nền tảng xử lý.** Điều khoản YouTube, TikTok, Facebook đều hạn chế việc dùng máy tự thao tác. Bộ này giảm rủi ro thấp nhất có thể: kênh nào có API chính thức thì đi API (Fanpage qua kết nối Meta, YouTube API khi đã nối), còn lại làm trên trình duyệt chậm như người, có trần, dừng ngay khi bị cảnh báo.

## 1. Nhịp người thật (công cụ tự làm, em không vòng)
- Mỗi lần gửi trên cùng một nền tảng cách nhau ngẫu nhiên 8 đến 18 giây.
- Trần mặc định trên mỗi nền tảng: **60 lần gửi mỗi giờ, 300 mỗi ngày** (bình luận, tin nhắn, đăng gộp lại). Đủ trần thì công cụ trả `TRAN_GUI_MXH` và **không bấm**. Sổ tay ghi trần thấp hơn thì em tự giữ trần thấp hơn.
- Tối đa vài chục thao tác mỗi phút; quá nhanh thì công cụ trả `CHAM_LAI`, chờ rồi làm tiếp.
- Tài khoản mới (dưới 2 tuần) hoặc vừa bị cảnh báo: tự giữ một nửa trần, tăng dần.
- Không chạy liền nhiều giờ không nghỉ: mỗi ca tối đa khoảng 2 giờ, nghỉ ít nhất 15 phút.

## 2. Gửi cho ai
- **Chỉ trả lời người đã tương tác** với kênh: bình luận trên kênh của mình, tin nhắn khách gửi tới, người hỏi trong live.
- Nhắn riêng chỉ khi khách xin ("ib", "inbox", "tư vấn", để lại nhu cầu) hoặc khách đã nhắn trước. Mỗi khách tối đa **một tin chủ động**; khách không đáp thì không nhắn tiếp.
- Không nhắn hàng loạt người lạ, không quét danh sách người theo dõi đối thủ để nhắn.
- Không bình luận dạo kênh, video người khác để kéo khách. Không gắn thẻ hàng loạt.
- Không theo dõi, thả tim, hủy theo dõi hàng loạt.
- Không dùng nhiều tài khoản bình luận, thả tim cho nhau, không tạo bình luận ảo trong live (seeding giả). Không mua lượt xem, theo dõi, bình luận.

## 3. Viết gì
- Mỗi câu trả lời viết riêng cho người đó: gọi tên khi lịch sự, nhắc đúng ý họ hỏi. **Không gửi nguyên văn một câu cho nhiều người** (nền tảng coi là spam). Thư viện câu mẫu chỉ là khung, đổi cách nói mỗi lần.
- Đúng thông tin trong Bộ Não, sổ tay. Không bịa giá, ưu đãi, số suất, hạn chót, lời khách, chứng nhận. Không cam kết kết quả tuyệt đối (khỏi bệnh, giảm X kg, kiếm X triệu).
- Không viết số điện thoại, địa chỉ, thông tin riêng của khách ở chỗ công khai. Xin số thì mời nhắn riêng.
- Không đưa link rút gọn lạ, link tải tệp. Link chỉ là link chính chủ đã ghi trong sổ tay.
- Ngành nhạy cảm (y tế, mỹ phẩm, thực phẩm chức năng, tài chính, giảm cân, cho vay): chỉ trả lời thông tin chung đã duyệt, câu tư vấn cụ thể để người dùng trả lời.
- Không tranh cãi, không chê đối thủ, không bàn chính trị, tôn giáo.
- Khách là trẻ em (nói mình học cấp 2, dưới 16 tuổi...): không mời nhắn riêng, không xin thông tin, báo người dùng.

## 4. Ẩn và xóa
- Chỉ ẩn bình luận rác, lừa đảo, link độc, xúc phạm, lộ thông tin cá nhân. Ghi nhật ký: ai, nội dung tóm tắt, lý do.
- **Không xóa, không ẩn bình luận chê thật** để che. Trả lời xin lỗi, mời nhắn riêng, báo người dùng.
- Chặn người dùng, báo cáo vi phạm: chỉ khi người dùng đồng ý.

## 5. Khi nền tảng cảnh báo
Dấu hiệu: `NEN_TANG_BAO_LOI`, hộp "Hành động bị hạn chế", "Bạn đang bình luận quá nhanh", bị đăng xuất, đòi xác minh, bình luận gửi đi không hiện.
1. **Dừng ngay** mọi việc gửi trên nền tảng đó. Không thử lại, không đổi tài khoản, không đổi trình duyệt để làm tiếp.
2. Chụp màn hình, ghi nguyên văn thông báo vào báo cáo ca.
3. Gom câu chưa gửi vào danh sách chờ (link + câu đã soạn) để người dùng tự dán nếu muốn.
4. Đề xuất nghỉ ít nhất 24 giờ, khi làm lại thì giảm trần một nửa.
5. Đòi xác minh danh tính, mã: việc của người dùng (`op=chay_ngam bat=false`, mở trang, `wait_user`).

## 6. Bảo mật
- Không hỏi, không nhận, không ghi mật khẩu, mã OTP, cookie, token ở bất cứ đâu.
- Không đổi mật khẩu, email, số điện thoại, xác thực hai lớp, quyền quản trị của tài khoản.
- Không bấm thanh toán, nạp xu, mua quảng cáo trong lúc chăm kênh.
