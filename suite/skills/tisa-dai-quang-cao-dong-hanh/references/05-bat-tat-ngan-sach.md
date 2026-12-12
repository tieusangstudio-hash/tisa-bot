# Bật, tắt, đổi ngân sách

Anh/chị **ra lệnh** là làm ngay: không bắt vào trang quản lý, không đòi mã xác nhận, không hỏi lại trừ khi chưa rõ chiến dịch nào.

## Thứ tự công cụ
1. `tisa_qc_bat_tat hanh_dong=bat|tat|ngan_sach doi_tuong=<tên hoặc mã> [gia_tri=<ngân sách ngày>]` (tài khoản nối bằng API).
2. Trả `KHONG_THAY` hoặc tài khoản không nối API: dùng công cụ ghi của MCP quảng cáo đã nối (ví dụ đổi trạng thái của Meta Ads MCP).
3. Không có MCP ghi: làm trên trang quản lý quảng cáo bằng Trình duyệt TISA (skill `dq-chay-qc-tren-trinh-duyet`, phần "Bật tắt và đổi ngân sách").

## Khi người dùng hỏi chứ chưa ra lệnh
"Có nên tắt không?", "Tăng ngân sách được không?" là **hỏi**: đọc số, trả lời có lý do, rồi hỏi "Anh/chị muốn em tắt luôn không ạ? 1. Tắt ✅ · 2. Giữ thêm 2 ngày".

## Sau khi làm
Báo trạng thái thật đã đọc lại: "Đã tắt chiến dịch X (mã ...), trạng thái hiện tại: Tạm dừng." Tăng ngân sách: ghi số cũ và số mới. Nhiều kết quả khớp tên: liệt kê đánh số để anh/chị chọn.
