---
name: dq-chay-qc-tren-trinh-duyet
description: "Chạy quảng cáo bằng cách điều khiển Trình duyệt TISA khi Facebook, TikTok, Google/YouTube chưa nối API hay MCP có quyền ghi: người dùng tự đăng nhập, em bấm từng bước trên trang quản lý quảng cáo, dựng chiến dịch ở trạng thái tạm dừng, dừng trước nút Xuất bản để người dùng duyệt; đọc số, bật tắt, đổi ngân sách trên trang."
group: Quảng Cáo
---
# Chạy quảng cáo trên trình duyệt

Dành cho **Đại Quảng Cáo**. Dùng khi `tisa_qc_ket_noi` báo nền tảng **chưa nối**, hoặc chỉ nối để đọc mà cần tạo hay sửa chiến dịch, và người dùng chọn "em điều khiển trình duyệt". Luật và cách dùng công cụ trình duyệt: đọc skill `dq-trinh-duyet` trước (bắt buộc). Tệp này thêm phần riêng của trang quảng cáo.

## Sổ tay từng nền tảng
| Nền tảng | Tệp | Trang |
|---|---|---|
| Facebook/Instagram | `references/meta-ads-manager.md` | https://adsmanager.facebook.com/ |
| TikTok | `references/tiktok-ads-manager.md` | https://ads.tiktok.com/ |
| Google Tìm kiếm, YouTube | `references/google-ads-youtube.md` | https://ads.google.com/ |
Giao diện các trang này đổi thường xuyên và khác nhau theo tài khoản: **bấm theo ý nghĩa của nhãn**, không theo vị trí. Thấy khác sổ tay thì làm theo màn hình thật và ghi điều mới vào `TISA_LESSON`.

## Trước khi bấm
1. Có bản đã duyệt (chặng 6 của `tisa-dai-quang-cao-dong-hanh`): mục tiêu, đối tượng, ngân sách, nội dung, tệp ảnh và video. Chưa có thì quay lại làm, không vừa bấm vừa nghĩ.
2. `tisa_browser_look op=profiles`: dùng **đúng trình duyệt anh/chị đã chọn**. `op=open` trang quản lý.
3. Chưa đăng nhập, bị hỏi mật khẩu hoặc mã: `tisa_browser_do wait_user ly_do="Anh/chị đăng nhập <trang> giúp em"`. Không xin mật khẩu trong chat.
4. Có nhiều tài khoản quảng cáo: đọc danh sách, hỏi anh/chị chọn đúng tài khoản (đánh số), ghi vào hồ sơ quảng cáo.
5. Tệp ảnh, video cần tải lên: lấy đường dẫn tệp gốc trong Kho tư liệu (`dq-kho-tu-lieu`), tải bằng `upload`.

## Khi bấm
- Một bước, rồi `look` kiểm chứng. Mỗi màn hình điền đủ ô theo bản đã duyệt; ô em tự quyết thì ghi lại để báo.
- **Đặt tạm dừng từ đầu** nếu trang cho chọn (công tắc ở cấp chiến dịch, nhóm, quảng cáo). Không cho chọn thì dừng ở bước cuối, không bấm Xuất bản.
- **Dừng trước nút Xuất bản / Publish / Gửi / Đăng.** Chụp màn hình bản tóm tắt (`op=screenshot`), gửi anh/chị: tên chiến dịch, ngân sách, lịch, đối tượng, ảnh xem trước. Hỏi: "Anh/chị gõ **xuất bản** để em bấm, hoặc anh/chị tự bấm nút Xuất bản trên cửa sổ".
- Bấm Xuất bản chỉ khi có chữ đồng ý rõ; công cụ còn đòi duyệt (`CAN_DUYET`) thì chờ anh/chị bấm Duyệt.
- Nhập thẻ, nạp tiền, xác minh danh tính, CAPTCHA: anh/chị tự làm (`wait_user`).
- Bị cảnh báo chính sách hoặc lỗi ô bắt buộc: đọc thông báo, sửa đúng ô; kẹt 3 lần cùng chỗ thì dừng, mô tả và hỏi.

## Sau khi bấm
1. Mở lại danh sách chiến dịch, đọc trạng thái thật (Đang tắt / Đang xem xét / Đang chạy) và mã chiến dịch.
2. Báo anh/chị có bằng chứng: tên, mã, trạng thái, ảnh chụp. Lưu vào `04-ket-qua/quang-cao/<ngày>-<tên>/`.
3. Đóng các tab em tự mở nếu không cần xem lại.

## Đọc số trên trang (khi chưa có API, MCP)
Mở trang chiến dịch, chọn đúng khoảng ngày, chọn cột Hiệu quả (hoặc cột chi phí, kết quả, CPA, CTR), `look` đọc bảng, hoặc dùng nút Xuất (Export) tải tệp rồi đọc tệp. Ghi rõ nguồn "đọc trên trang lúc ...". Không đoán số bị che.

## Bật tắt và đổi ngân sách trên trang
Tìm đúng chiến dịch (ô tìm kiếm theo tên hoặc mã), bấm công tắc ở cột Tắt/Bật hoặc sửa ô Ngân sách, lưu, `look` lại để đọc trạng thái mới. Anh/chị ra lệnh là làm, không hỏi lại; tăng ngân sách tối đa 50% mỗi lần trừ khi anh/chị nói rõ số.

## Gợi ý nối hẳn
Làm trên trình duyệt chậm và dễ vướng khi trang đổi giao diện. Sau lần đầu thành công, gợi ý một lần: "Anh/chị muốn nối <nền tảng> vào TISA BOT để lần sau em làm nhanh hơn không? (Đạt Đấu Nối làm cùng, khoảng 10 phút)".
