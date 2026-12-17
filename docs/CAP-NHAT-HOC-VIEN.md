# Cập nhật TISA BOT khi không vào được trang (hướng dẫn cho Claude Code)

Trang này dành cho Claude Code. Học viên chỉ dán vào Claude Code đúng một câu:

> Cập nhật TISA BOT trên máy này theo đúng hướng dẫn tại https://raw.githubusercontent.com/tieusangstudio-hash/tisa-bot/main/docs/CAP-NHAT-HOC-VIEN.md

Dùng khi học viên không bấm được nút **Cập nhật** trong TISA BOT. Ví dụ: bản V4.82 đăng nhập xong thì trang tự quay về màn đăng nhập; V4.83 đã sửa lỗi này. Việc dưới đây chạy đúng bộ cập nhật mà nút Cập nhật vẫn dùng: giữ nguyên dữ liệu, tài khoản, bộ não, cộng sự; bản mới không lên thì tự quay về bản cũ.

## 1. Nhận ra máy

Chạy `uname -s`. Ra `Darwin` là **macOS**. Ra `MINGW…`, `MSYS…`, `CYGWIN…` hoặc lệnh không có là **Windows**.

## 2. Tìm thư mục TISA BOT

Thư mục đúng là thư mục có cả `.git` và `server/updater.py`. Thử lần lượt:

- **macOS:** `~/TISABot`, rồi `~/tisa-os`.
- **Windows:** `%USERPROFILE%\TISABot`, rồi `%USERPROFILE%\tisa-os`.

Không thấy thư mục nào thì dừng lại, báo người dùng, KHÔNG cài mới đè lên.

Đọc tệp `VERSION` trong thư mục đó. Đã từ `0.631.132` trở lên thì máy đã có bản sửa: bỏ qua bước 3, sang bước 4.

## 3. Chạy bộ cập nhật (1 đến 5 phút)

Chạy trong thư mục TISA BOT vừa tìm được. Chạy NỀN, cho tối đa 10 phút, theo dõi tới khi lệnh kết thúc.

- **macOS:**
  ```bash
  cd ~/TISABot && .venv/bin/python server/updater.py --old-sha "$(git rev-parse HEAD)" --old-version "$(cat VERSION)" --port 7777
  ```
- **Windows** (Git Bash, khung lệnh của Claude Code):
  ```bash
  cd "$USERPROFILE/TISABot" && .venv/Scripts/python.exe server/updater.py --old-sha "$(git rev-parse HEAD)" --old-version "$(cat VERSION)" --port 7777
  ```

Thư mục là `tisa-os` thì thay `TISABot` bằng `tisa-os` trong lệnh. Trong lúc chạy, TISA BOT tắt và tự bật lại, trang đang mở sẽ mất kết nối một lúc: đó là bình thường.

## 4. Kiểm tra

1. `VERSION` từ `0.631.132` trở lên.
2. TISA BOT đã lên: macOS `curl -fsS http://127.0.0.1:7777/health`, Windows `curl.exe -fsS http://127.0.0.1:7777/health`, phải có `"status":"ok"`. Chưa lên thì chờ thêm 30 giây rồi hỏi lại, tối đa 3 phút.

Xong thì nói với người dùng: "Đã cập nhật TISA BOT. Anh/chị đóng hết tab TISA BOT cũ, mở lại http://127.0.0.1:7777 rồi đăng nhập như thường."

## 5. Gặp lỗi

- Đọc 40 dòng cuối `server/update.log` trong thư mục TISA BOT, báo lỗi cho người dùng bằng lời dễ hiểu.
- Mạng chập chờn (lỗi fetch, tải): chờ 30 giây rồi chạy lại đúng lệnh ở bước 3, tối đa 3 lần.
- TUYỆT ĐỐI KHÔNG xoá thư mục TISA BOT, không `git reset --hard`, không xoá tệp trong `server/` (đó là dữ liệu và tài khoản của người dùng), không cài lại từ đầu.
- Không tự gõ mật khẩu, không tắt tính năng bảo mật nào của máy.
