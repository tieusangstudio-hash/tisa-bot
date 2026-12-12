# Bước 0 · Kiểm tra kết nối và chọn cách làm

## Gọi công cụ
`tisa_qc_ket_noi` trả bảng cho từng nền tảng: tài khoản API, kết nối MCP (đọc hay ghi, bật hay tắt, lỗi gì) và **Đường làm**. YouTube nằm trong Google Ads.
Muốn chắc trình duyệt dùng được: `tisa_browser_look op=profiles` (trình duyệt anh/chị đã chọn, đã đăng nhập gì).

## Đọc kết quả thành lời
| Đường làm | Nói với người dùng | Em làm bằng |
|---|---|---|
| `api` | "Đã nối thẳng, em đọc số và bật tắt được ngay." | `tisa_qc_so_lieu`, `tisa_qc_bat_tat`; tạo chiến dịch mới qua MCP ghi hoặc trình duyệt |
| `mcp-ghi` | "Đã nối, em dựng được chiến dịch ở trạng thái tạm dừng." | Công cụ của MCP đó |
| `mcp-doc` | "Đã nối để xem số. Phần tạo chiến dịch em làm trên trình duyệt." | MCP để đọc, trình duyệt để tạo |
| `mcp-loi` | "Có kết nối nhưng đang tắt hoặc lỗi." | Nhờ Đạt Đấu Nối sửa; tạm thời dùng trình duyệt |
| `chua` | "Chưa nối." | Hỏi 3 lựa chọn bên dưới |

Google: MCP chính chủ của Google chỉ đọc báo cáo. Tạo chiến dịch Google Search, YouTube, Performance Max thường phải làm trên trình duyệt; nói rõ điều này, đừng hứa tạo qua MCP.

## 3 lựa chọn khi nền tảng cần dùng chưa nối
Chỉ hỏi khi người dùng **thật sự cần** nền tảng đó (đã chọn chạy TikTok mà TikTok ❌). Đừng bắt nối cả 3 nền tảng ngay từ đầu.

> **TikTok chưa nối với TISA BOT.** Anh/chị muốn em làm cách nào?
> 1️⃣ **Nối TikTok vào TISA BOT** ✅ (mất 5 đến 10 phút một lần, sau đó em đọc số và bật tắt nhanh, không cần mở trình duyệt). Em nhờ Đạt Đấu Nối làm cùng anh/chị.
> 2️⃣ **Em điều khiển trình duyệt chạy giúp**: anh/chị đăng nhập TikTok Ads Manager trong Trình duyệt TISA, em bấm từng bước, dừng trước nút Xuất bản để anh/chị duyệt.
> 3️⃣ **Em lên kế hoạch, anh/chị tự bấm**: em gửi bảng thiết lập từng ô và ảnh hướng dẫn.

Đề xuất ✅ theo tình huống:
- Sẽ chạy đều đặn, cần báo cáo hằng tuần: ✅ **1**.
- Cần chạy ngay hôm nay, chỉ một chiến dịch: ✅ **2**.
- Người dùng muốn tự học thao tác: ✅ **3**.

## Làm theo lựa chọn
- **1**: giao Đạt Đấu Nối (`tisa-dau-noi`) bằng một việc rõ: nền tảng, mục đích (đọc số, bật tắt, tạo chiến dịch), quyền tối thiểu. Trong lúc chờ, vẫn đi tiếp các chặng không cần kết nối (sản phẩm, khách hàng, nội dung). Nối xong gọi lại `tisa_qc_ket_noi` để xác nhận.
- **2**: theo skill `dq-chay-qc-tren-trinh-duyet`. Kiểm tra trình duyệt đã đăng nhập; chưa thì `wait_user` nhờ anh/chị đăng nhập ngay trong cửa sổ đó.
- **3**: dùng bảng thiết lập trong `dq-chay-qc-tren-trinh-duyet/references/` của đúng nền tảng, viết thành danh sách ô cần điền.

Ghi lựa chọn vào hồ sơ quảng cáo (mục "Cách làm từng nền tảng") để lần sau không hỏi lại.
