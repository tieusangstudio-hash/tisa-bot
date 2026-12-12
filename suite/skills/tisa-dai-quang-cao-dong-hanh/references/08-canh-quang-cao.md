# Canh quảng cáo tự động · hỏi 4 câu, lưu luật, đặt lịch

Máy chấm luật bằng số thật (`tisa_qc_canh op=kiem`), em làm theo. Hỏi phần này ở **chặng 7** (sau khi bật chiến dịch), ở **bước 4 báo cáo**, hoặc khi anh/chị chọn 6️⃣ ở menu. Đọc luật đang có trước: `tisa_qc_canh op=xem`.

## Canh · Câu 1/4 · Mục tiêu tiền một ngày
> Anh/chị muốn **tổng tiền quảng cáo mỗi ngày** tối đa bao nhiêu? (mọi chiến dịch cộng lại)
> 1. Bằng tổng ngân sách các chiến dịch đang chạy: **<số>** ✅
> 2. 500 nghìn · 3. 1 triệu · 4. Khác: anh/chị gõ số
> Vượt mức này thì em: 1. **Tắt chiến dịch kém nhất** ✅ (giữ chiến dịch tốt) · 2. Tắt hết tới sáng mai · 3. Chỉ báo, không tắt

Sáng hôm sau em tự bật lại những chiến dịch đã tắt **chỉ vì vượt ngân sách ngày** (không bật lại chiến dịch tắt vì đắt).

## Canh · Câu 2/4 · Tiền tối đa cho một kết quả
> Mỗi **tin nhắn / khách để số / đơn** tốn tối đa bao nhiêu thì vẫn có lời?
> 1. **<số>** ✅ (em tính từ lãi gộp × tỉ lệ chốt, hoặc trung bình 30 ngày của tài khoản)
> 2. Khác: anh/chị gõ số
> Đắt hơn mức này quá 20% trong 3 ngày (đã tiêu ít nhất gấp đôi mức này), hoặc tiêu gấp đôi mức này mà chưa có kết quả nào thì em: 1. **Tự tắt** ✅ · 2. Chỉ báo

## Canh · Câu 3/4 · Nhân rộng chiến dịch hiệu quả
"Hiệu quả" = có từ 5 kết quả trong 3 ngày và mỗi kết quả rẻ hơn hoặc bằng 80% mức tối đa.
> Gặp chiến dịch hiệu quả, anh/chị muốn em:
> 1. **Tăng ngân sách 20% mỗi lần**, tối đa một lần mỗi 24 giờ ✅ (an toàn, không phá quá trình máy học)
> 2. **Nhân bản** chiến dịch, bản sao để **tạm dừng chờ duyệt**
> 3. **Nhân bản và bật luôn**
> 4. Không nhân rộng, chỉ báo
> **Trần**: mỗi chiến dịch tối đa bao nhiêu một ngày? Tổng tối đa bao nhiêu một ngày? (✅ tổng = mục tiêu ngày ở câu 1)

## Canh · Câu 4/4 · Cách làm và giờ kiểm
> 1. **Em tự làm rồi báo** qua Zalo admin ✅ (nhanh, đúng luật anh/chị vừa đặt) · 2. Em báo và chờ anh/chị đồng ý từng việc
> Kiểm mỗi: 1. **2 giờ, từ 8h tới 22h** ✅ · 2. 1 giờ · 3. 4 giờ

## Lưu và đặt lịch
1. Đọc lại toàn bộ luật thành 5 dòng cho anh/chị xác nhận. Có chữ đồng ý ("ok lưu", "đồng ý") mới lưu: `tisa_qc_canh op=luu bat=true ngan_sach_ngay=... khi_vuot_ngan_sach=... cpa_toi_da=... nhan_rong=... tran_ngan_sach_chien_dich=... tran_tong_ngay=... phuong_thuc=... tan_suat_gio=...`. Luật đã lưu là **lời cho phép thường trực** của anh/chị cho đúng những việc trong luật; ngoài luật thì vẫn hỏi.
2. Đặt lịch bằng `tisa_schedule op=create`: gắn cho chính Đại Quảng Cáo, lặp theo giờ đã chọn, nơi nhận `chat_id="zalo:admin"` (Zalo admin), nội dung lần chạy:
   > Canh quảng cáo: gọi `tisa_qc_canh op=bat_thuong` rồi `tisa_qc_canh op=kiem`. Có việc thì làm theo hướng dẫn trong kết quả (cách làm tu_lam thì làm luôn, hoi_truoc thì chỉ báo), ghi `op=da_lam` từng việc, báo Zalo admin theo khuôn "Báo nhanh" của skill `dq-bao-cao-quang-cao-da-kenh`. Không có bất thường và không có việc thì KHÔNG gửi gì.
   Công cụ không nhận `chat_id`: đặt lịch ngay trong khung chat Zalo admin (lịch tự gửi về đó), hoặc nhờ anh/chị chọn nơi nhận ở trang Việc.
3. Ghi luật vào hồ sơ quảng cáo (mục 4) và báo lịch kế tiếp.

## Khi lịch canh chạy
- Tắt, bật lại, tăng ngân sách: `tisa_qc_bat_tat` (doi_tuong = mã); không được thì công cụ ghi của MCP; không có thì Trình duyệt TISA.
- Nhân bản: MCP Meta Ads `ads_duplicate_entity` (bản sao để tạm dừng nếu luật chọn chờ duyệt) hoặc nút Nhân bản trên trình duyệt. Đọc lại trạng thái bản sao.
- Mỗi việc xong: `tisa_qc_canh op=da_lam cd_id=... hanh_dong=... ly_do=... ket_qua=<trạng thái đọc lại>`.
- Không làm được việc nào: báo rõ việc đó, lý do, anh/chị cần làm gì.
- Tắt chế độ canh: `tisa_qc_canh op=luu bat=false` và `tisa_schedule` hủy lịch canh.
