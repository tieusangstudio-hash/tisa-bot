# Meta Ads Manager (Facebook, Instagram) trên trình duyệt

Trang: https://adsmanager.facebook.com/ . Chiến lược, mục tiêu, đối tượng: `dq-chuyen-gia-quang-cao/references/10` đến `14`. Nhãn có thể là tiếng Việt hoặc tiếng Anh tùy cài đặt tài khoản; dưới đây ghi cả hai.

## Thứ tự dựng (3 cấp: Chiến dịch > Nhóm quảng cáo > Quảng cáo)
1. Chọn đúng **tài khoản quảng cáo** ở góc trên (đọc tên và mã, so với hồ sơ).
2. **+ Tạo / Create** > chọn mục tiêu:
   - Tin nhắn: **Tương tác / Engagement**, rồi chọn nơi chuyển đổi **Ứng dụng nhắn tin / Messaging apps** (Messenger, Instagram).
   - Để số: **Khách hàng tiềm năng / Leads** (biểu mẫu tức thì hoặc web).
   - Mua trên web: **Doanh số / Sales** (cần Pixel).
   - Nhận diện, xem video: **Mức độ nhận biết / Awareness**.
3. Chọn cách thiết lập thủ công khi trang hỏi (để điền đúng bản đã duyệt), đặt **tên chiến dịch** theo quy ước trong hồ sơ.
4. **Cấp chiến dịch**: danh mục quảng cáo đặc biệt (tín dụng, việc làm, nhà ở, chính trị) chọn đúng nếu ngành thuộc loại đó; ngân sách ở cấp chiến dịch hay nhóm theo bản đã duyệt.
5. **Cấp nhóm quảng cáo**: Trang (Fanpage), ngân sách ngày, lịch chạy, khu vực (tỉnh, quận, bán kính), tuổi, giới tính, ngôn ngữ, đối tượng chi tiết hoặc để mở (Advantage+ audience) theo bản đã duyệt; vị trí quảng cáo.
6. **Cấp quảng cáo**: danh tính (Fanpage, Instagram), chọn bài có sẵn hoặc tạo mới; tải ảnh, video; nội dung chính, tiêu đề, mô tả, nút kêu gọi; mẫu tin nhắn chào (Messenger) với câu hỏi gợi ý.
7. **Không bấm Đăng / Publish.** Có thể bấm **Đóng / Close** để lưu nháp, hoặc tắt công tắc ở cả 3 cấp rồi dừng ở bước tóm tắt. Chụp màn hình, gửi anh/chị duyệt.

## Bật, tắt, ngân sách
Bảng Chiến dịch hoặc Nhóm quảng cáo: cột công tắc **Tắt/Bật**; ô **Ngân sách** bấm vào để sửa, Lưu. Sau đó bảng có thể hiện "Đang xem xét": vẫn báo trạng thái thật.

## Đọc số
Chọn khoảng ngày ở góc phải; Cột: **Hiệu quả / Performance** hoặc tự chọn (Số tiền đã chi tiêu, Kết quả, Chi phí trên mỗi kết quả, CTR, CPM, Tần suất). **Xuất / Export** ra tệp nếu bảng dài.

## Tải video lên (khi không có MCP, API hoặc các đường đó lỗi)
1. Soát tệp trước: `tisa_qc_tai_video op=kiem` (nặng quá 500 MB hoặc mã hóa lạ thì `op=chuan_hoa`).
2. Ở cấp quảng cáo: mục **Phương tiện / Media** → **Thêm phương tiện / Add media** → **Thêm video / Add video** → **Tải lên / Upload**. Hoặc tải sẵn vào thư viện: business.facebook.com → **Tất cả công cụ → Thư viện phương tiện / Media library** → **Tải lên**.
3. Hộp chọn tệp của máy hiện ra: dùng công cụ chọn tệp của trình duyệt (file upload) với **đúng đường dẫn tệp**, không gõ vào hộp thoại hệ điều hành.
4. Chờ thanh tiến độ xong và ảnh thu nhỏ hiện ra (video dài có thể vài phút); chọn ảnh bìa (khung hình đẹp, có mặt người, chữ rõ).
5. Kiểm tra xem trước ở Reels, Stories, Bảng tin: chữ, phụ đề không bị che. Chụp màn hình gửi anh/chị.

## Vướng thường gặp
- Thanh toán chưa thiết lập: anh/chị tự vào Cài đặt thanh toán.
- Video tải mãi không xong: mạng chậm hoặc tệp quá nặng; nén lại bằng `tisa_qc_tai_video op=chuan_hoa` rồi tải lại.
- Fanpage chưa nối tài khoản quảng cáo hoặc thiếu quyền: nhờ anh/chị cấp quyền trong Business Suite (cần duyệt).
- Quảng cáo bị từ chối: đọc lý do, đối chiếu `14-meta-chinh-sach-va-khoa-tai-khoan.md`, sửa và gửi lại.
