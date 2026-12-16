# Dựng kênh: tên, ID, tiểu sử, ảnh đại diện, ảnh bìa

Làm từng chặng, chốt từng cái. Người dùng chốt **cả bộ một lần** rồi em mới bấm lưu trên nền tảng, vì đổi tên và ID có giới hạn số lần.

## Chặng 1. Đọc Bộ Não, hiểu kênh
- Đọc `01-ho-so/` (tên doanh nghiệp, sản phẩm, khách hàng, liên hệ), `02-kien-thuc/khach-hang/` (chân dung), `02-kien-thuc/cong-thuc/` (giọng viết), dự án thương hiệu (`04-ket-qua/*/thuong-hieu.json`), Kho tư liệu (skill `dq-kho-tu-lieu`: logo, ảnh chân dung chủ).
- Hỏi các câu nhóm Dựng kênh trong `hoi-mo-dau.md` mà Bộ Não chưa trả lời.

## Chặng 2. Ba phương án tên, ID, tiểu sử
Đưa **3 phương án khác nhau về góc định vị** (ví dụ: theo thương hiệu, theo chuyên gia, theo lợi ích). Mỗi phương án một bảng:

| Mục | Nội dung | Kiểm |
|---|---|---|
| Tên hiển thị | ... | số ký tự / giới hạn |
| ID (@username, @handle, link Fanpage) | ... | đúng ký tự cho phép, còn trống chưa |
| Tiểu sử | ... | số ký tự / giới hạn |
| Link, nút hành động | ... | |
| Lý do chọn | 1 câu | |

Đánh ✅ phương án em đề xuất. Quy tắc viết:
- Tên dễ đọc, dễ tìm, có từ khóa ngành khi hợp (ví dụ "Học Viện TISA - Quay Dựng Video"). Không nhồi từ khóa, không dùng tên thương hiệu người khác, không giả tên tổ chức, người nổi tiếng.
- ID ngắn, không dấu, giống nhau trên các nền tảng nếu được (ví dụ `hocvientisa`). Có 2 ID dự phòng.
- Tiểu sử: ai, giúp gì, bằng chứng (chỉ khi có thật), lời mời hành động. Không cam kết kết quả tuyệt đối.
- **Kiểm ID còn trống**: mở trang hồ sơ thử bằng trình duyệt (`tiktok.com/@id`, `youtube.com/@id`, `facebook.com/id`) và đọc trang có báo "không tồn tại" không; hoặc gõ vào ô ID trong trang chỉnh sửa, nền tảng tự báo. Ghi rõ "đã kiểm lúc ...".

Giới hạn hay dùng (nền tảng có thể đổi, trang báo khác thì theo trang):

| Nền tảng | Tên | ID | Tiểu sử | Đổi |
|---|---|---|---|---|
| TikTok | tên hiển thị khoảng 30 ký tự | @username tối đa 24 ký tự: chữ, số, `_`, `.` | khoảng 80 ký tự | username khoảng 30 ngày một lần, tên khoảng 7 ngày |
| YouTube | tên kênh | @handle 3 đến 30 ký tự: chữ, số, `_`, `-`, `.` | mô tả tối đa 1000 ký tự | tên và handle giới hạn vài lần trong 14 ngày |
| Fanpage | tên Trang | username từ 5 ký tự: chữ, số, `.` | tiểu sử ngắn khoảng 100 ký tự + giới thiệu dài | đổi tên Trang phải chờ Facebook duyệt |
| Facebook cá nhân | **tên thật**, không đổi theo thương hiệu | | tiểu sử khoảng 100 ký tự | đổi tên có giới hạn |

## Chặng 3. Ảnh đại diện và ảnh bìa
Kích thước chuẩn:

| Nền tảng | Ảnh đại diện | Ảnh bìa |
|---|---|---|
| TikTok | vuông 1080x1080, cắt tròn | **không có ảnh bìa** |
| YouTube | vuông 800x800 trở lên, cắt tròn | 2560x1440, chữ và logo trong vùng an toàn giữa 1546x423, dưới 6 MB |
| Fanpage | vuông 1080x1080, cắt tròn | 1640x624 (máy tính hiện 820x312, điện thoại cắt hai bên) |
| Facebook cá nhân | ảnh thật của người dùng | 1640x624 |

Thứ tự lấy ảnh:
1. **Đã có**: logo, ảnh chân dung trong Kho tư liệu hoặc bộ nhận diện (`05-mang-xa-hoi/` của dự án thương hiệu). Dùng tệp gốc, chỉ đọc. Kiểm kích thước, sai thì làm bản mới đúng khổ.
2. **Chưa có thì tự tạo** bằng script của skill `tisa-thiet-ke-thuong-hieu` (chữ tiếng Việt dựng bằng font thật, luôn đúng dấu):
   - Có dự án thương hiệu: `{{PY}} skills/tisa-thiet-ke-thuong-hieu/scripts/dung.py <thư mục dự án> avatar bia-facebook youtube`
   - Chưa có: tạo thư mục `04-ket-qua/<YYYY-MM-DD>-dung-kenh-<ten>/`, chép `skills/tisa-thiet-ke-thuong-hieu/mau/thuong-hieu-mau.json` thành `thuong-hieu.json`, điền tên, slogan (câu định vị đã chốt), màu (lấy từ Bộ Não; chưa có thì đề xuất 3 bộ màu cho chọn), liên hệ; logo chưa có thì để `"logo": {"kieu": "chu", "chu": {...}}` (logo chữ). Rồi chạy lệnh trên.
   - Kết quả nằm ở `05-mang-xa-hoi/`: `avatar-nen-trang.png`, `avatar-nen-mau.png`, `avatar-xem-thu-cat-tron.png`, `bia-facebook-1640x624.png`, `bia-facebook-xem-thu.png`, `banner-youtube-2560x1440.png`.
   - Muốn đẹp hơn, nhiều lựa chọn: `mau.py <dự án> bia-facebook` (12 phong cách đánh số) rồi `--chon N`; hoặc nhờ **Thiết Kế Thương Hiệu Pro** làm trọn bộ (logo AI, ảnh nền AI). Tạo ảnh AI tốn credit: báo số ảnh, chờ đồng ý.
3. Gửi người dùng xem **bản xem thử cắt tròn** và **bản xem thử khung điện thoại** (Read ảnh để tự kiểm: chữ đúng dấu, không bị cắt, không che mặt). Chốt từng tấm.

## Chặng 4. Đưa lên nền tảng (làm tự động)
1. Đúng trình duyệt của tài khoản (SKILL.md, Bước 2). Mở trang chỉnh sửa hồ sơ của nền tảng (xem skill nền tảng).
2. Điền tên, ID, tiểu sử, link đúng bản đã chốt (`op=type`, công cụ tự kiểm ô đã nhận chữ). Tải ảnh bằng `op=upload id=<ô chọn tệp> path=<đường dẫn ảnh>`, kéo khung cắt nếu trang hỏi (giữ giữa).
3. **Dừng trước nút Lưu**: báo lại đúng những gì sẽ lưu. Lưu là thao tác công khai, công cụ trả `CAN_DUYET` ở mức Quan trọng: đưa nội dung, chờ Duyệt.
4. Lưu xong mở lại trang hồ sơ công khai, `op=look` (và `op=screenshot` khi cần nhìn ảnh) để **kiểm chứng**: tên, ID, tiểu sử, ảnh đã đổi. Nền tảng báo "chỉ đổi được sau X ngày" hay "đang chờ duyệt": ghi lại, báo người dùng.
5. Ghi vào sổ tay kênh: link kênh, ID, ngày đổi tên/ID (để tính lần đổi sau), đường dẫn ảnh đã dùng. Hỏi rồi mới ghi link kênh vào `01-ho-so/`.

## Tạo kênh, tài khoản mới
- **YouTube**: tạo kênh trên tài khoản Google người dùng đã đăng nhập (không cần đăng ký mới). Xem `tisa-cham-youtube`.
- **Fanpage**: tạo từ tài khoản Facebook cá nhân đã đăng nhập. Xem `tisa-truc-live-facebook` và skill `ts-xay-dung-fanpage`.
- **TikTok mới**: người dùng tự đăng ký (email hoặc số điện thoại, mật khẩu, mã xác minh, CAPTCHA). Em mở sẵn trang đăng ký trong trình duyệt riêng, `op=wait_user`, xong em làm tiếp phần hồ sơ.
- **Facebook cá nhân mới**: **không làm**. Facebook chỉ cho mỗi người một tài khoản thật, tên thật; tài khoản phụ, ảo dễ bị khóa cả cụm. Dùng tài khoản cá nhân sẵn có, làm thương hiệu bằng Fanpage.
- Kênh cho khách hàng của người dùng: chỉ làm khi người dùng là người quản lý được giao quyền; khách tự đăng nhập.
