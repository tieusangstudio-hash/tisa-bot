---
name: dq-bao-cao-quang-cao-da-kenh
description: "Báo cáo quảng cáo gộp Facebook/Instagram, TikTok, Google/YouTube, gửi qua Zalo admin theo khung giờ và báo ngay khi số liệu bất thường: đọc số thật bằng tisa_qc_so_lieu, MCP, trình duyệt hoặc tệp, ảnh người dùng gửi; tính lại một công thức cho mọi nền tảng (CPM, CTR, CPC, CPA, ROAS thật có doanh thu chủ cung cấp); so kỳ trước, so mục tiêu; chỉ ra 3 việc nên làm; gửi định kỳ."
group: Quảng Cáo
---
# Báo cáo quảng cáo đa kênh

Dành cho **Đại Quảng Cáo** (và Bảo Báo Cáo khi gộp báo cáo kinh doanh). Phần hỏi đáp với người dùng: `tisa-dai-quang-cao-dong-hanh/references/03-bao-cao.md`. Báo cáo riêng Facebook rất chi tiết (tần suất, điểm chất lượng từng mẫu): dùng thêm `/ts-bao-cao-facebook-ads`.

## 1. Lấy số (theo thứ tự, ghi rõ nguồn trong báo cáo)
1. `tisa_qc_so_lieu ky=<kỳ> [nen=...] [cap=chien-dich|nhom]`: số thật đã nối (API, kho số liệu, MCP), có sẵn so kỳ trước, trạng thái, ngân sách ngày, gợi ý theo luật của trang Quảng Cáo.
2. Nền tảng chưa có trong kết quả trên mà có MCP quảng cáo: đọc bằng công cụ của MCP (chỉ đọc).
3. Vẫn thiếu: đọc trên trang quản lý bằng Trình duyệt TISA (`dq-chay-qc-tren-trinh-duyet`, mục Đọc số), hoặc xin anh/chị tệp xuất hay ảnh chụp bảng số (đọc ảnh theo `/ts-doc-so-lieu-hinh-anh`).
4. `CHUA_CO_SO_THAT` và không có nguồn nào: nói thẳng chưa có số, không lấy số mẫu.

## 2. Một công thức cho mọi nền tảng
| Chỉ số | Công thức | Ghi chú |
|---|---|---|
| CPM | chi phí / hiển thị × 1.000 | Giá tiếp cận |
| CTR | lượt bấm / hiển thị × 100% | Nội dung có hút không |
| CPC | chi phí / lượt bấm | |
| CPA (tiền mỗi kết quả) | chi phí / kết quả | "Kết quả" mỗi nền tảng định nghĩa khác: ghi rõ là tin nhắn, form, đơn hay lượt xem |
| ROAS nền tảng | doanh thu nền tảng ghi nhận / chi phí | Thường thiếu đơn chốt qua tin nhắn, điện thoại |
| **ROAS thật** | doanh thu thật anh/chị cung cấp / tổng chi phí quảng cáo | Chỉ tính khi có số của anh/chị |
| Chi phí mỗi đơn thật | tổng chi phí / số đơn chốt anh/chị cung cấp | |
| YouTube: CPV, tỉ lệ xem | chi phí / lượt xem; lượt xem / hiển thị | Xem `34-youtube-video-ads.md` |
Không cộng tiền khác đơn vị (VND với USD): báo riêng từng loại tiền.

## 3. Khuôn báo cáo (gửi trong chat, lưu tệp)
```
📊 BÁO CÁO QUẢNG CÁO · <từ ngày> đến <đến ngày> · nguồn: <API / MCP / trình duyệt / tệp>

3 con số chính
• Chi phí: <số> (<+/-%> so kỳ trước)
• Kết quả: <số> <loại kết quả> (<+/-%>)
• Tiền mỗi kết quả: <số> (mục tiêu <số>: <đạt / vượt x%>)
<nếu có số của anh/chị> • Đơn chốt <số>, doanh thu <số>, ROAS thật <số>

Theo nền tảng (bảng: nền tảng, chi phí, kết quả, CPA, CTR)
Theo chiến dịch (tối đa 10, xếp theo chi phí; đánh dấu ✅ tốt, ⚠️ cần xem, ❌ nên tắt)

Đề xuất bật, tắt, nhân bản (mỗi chiến dịch một dòng, lấy từ `tisa_qc_canh op=kiem` khi có luật, không thì theo mục 4)
⏸ TẮT <chiến dịch> vì <con số>
📈 TĂNG <chiến dịch> từ <số> lên <số>/ngày vì <con số>
🧬 NHÂN BẢN <chiến dịch> (bản sao tạm dừng chờ duyệt) vì <con số>
▶️ BẬT LẠI <chiến dịch> vì <lý do>

3 việc nên làm tuần này
1. <việc> vì <con số>, dự kiến <tác động, ghi ước lượng>
2. ...
3. ...

Cần anh/chị: <số đơn, doanh thu thật / duyệt việc số mấy>
```
Lưu tệp: `04-ket-qua/quang-cao/bao-cao/<ngày>-bao-cao-<kỳ>.md`. Muốn bảng tính thì xuất CSV theo `/ts-bang-tinh-excel`.

## 4. Cách chấm ✅ ⚠️ ❌ (dùng mục tiêu trong hồ sơ quảng cáo; chưa có thì dùng CPA trung bình 30 ngày của tài khoản)
- ✅ CPA dưới mục tiêu và có từ 5 kết quả trở lên trong kỳ.
- ⚠️ CPA cao hơn mục tiêu dưới 30%, hoặc CTR giảm trên 30% so kỳ trước, hoặc tần suất trên 3 (Facebook).
- ❌ Chi đã gấp 2 lần mục tiêu CPA mà chưa có kết quả, hoặc CPA cao hơn mục tiêu trên 50% sau 3 ngày trở lên.
Đây là luật khởi điểm [ước lượng]; hồ sơ quảng cáo có luật riêng của anh/chị thì dùng luật đó.

## 5. Báo cáo định kỳ
Anh/chị đồng ý thì lập lịch bằng `/ts-lap-lich-tu-dong` (ví dụ 8 giờ sáng thứ Hai, kỳ 7 ngày), gửi qua Telegram theo `/ts-bao-don-telegram` hoặc vào chat. Ghi lịch vào hồ sơ quảng cáo. Mỗi lần chạy tự động: chỉ đọc và báo cáo, không bật, tắt hay đổi ngân sách.

## 6. Trung thực
Không làm tròn số theo hướng đẹp. Số đọc từ ảnh mờ ghi "đọc từ ảnh, có thể sai". Nền tảng báo lỗi đọc (dòng "LỖI ĐỌC"): nêu tài khoản bị thiếu số trong báo cáo.

## 7. Gửi qua Zalo admin
- Nơi nhận mặc định: **Zalo admin** (địa chỉ `zalo:admin`, tự đổi sang Zalo admin thật ở trang Kênh Admin lúc gửi). Chưa khai Zalo admin thì nhắc anh/chị vào trang Kênh Admin khai ID, trong lúc đó gửi vào chat TISA BOT.
- Lịch báo cáo đặt bằng `tisa_schedule op=create` với `chat_id="zalo:admin"`, gắn cho Đại Quảng Cáo. Đặt từ chính khung chat Zalo admin thì lịch tự gửi về đó.
- Zalo không hiện bảng và chữ đậm: viết chữ thường, mỗi ý một dòng, dùng biểu tượng (📊 🔴 🟡 ✅ ⏸ 📈), số làm tròn dễ đọc ("1,2 triệu", "48 nghìn"). Tin dài máy tự chia thành nhiều tin (khoảng 2.000 ký tự một tin); bản đầy đủ lưu tệp, tin Zalo chỉ gửi bản gọn kèm câu "Bản đầy đủ: <đường dẫn tệp>".

## 8. Khung giờ kiểm tra (mặc định, hỏi anh/chị đổi được)
| Giờ | Việc | Gửi Zalo khi |
|---|---|---|
| **8h30** | **Báo cáo hôm qua** đầy đủ (khuôn "Báo cáo ngày") | Luôn gửi |
| **11h, 14h, 17h, 20h** | Kiểm nhanh: `tisa_qc_canh op=bat_thuong` + `op=kiem` | **Chỉ khi có bất thường mới hoặc có việc theo luật canh** |
| **22h** | **Chốt ngày**: chi hôm nay so mục tiêu, kết quả, việc đã tự làm trong ngày, kế hoạch mai | Luôn gửi |
| **Thứ Hai 8h30** | **Báo cáo tuần** (khuôn mục 3, kỳ 7 ngày) thay cho báo cáo ngày | Luôn gửi |
| **Ngày 1 hằng tháng 9h** | Báo cáo tháng, so tháng trước, đề xuất ngân sách tháng mới | Luôn gửi |
Chế độ canh tự động (luật của `tisa_qc_canh`) có lịch kiểm riêng mỗi 1 đến 4 giờ: gộp vào các giờ kiểm nhanh ở trên, không đặt hai lịch trùng giờ.

## 9. Báo ngay khi bất thường
`tisa_qc_canh op=bat_thuong` so hôm nay với trung bình 7 ngày trước, chỉ trả cảnh báo **chưa báo hôm nay** (không gửi lặp):
- 🔴 Vượt mục tiêu tiền ngày · chiến dịch tiêu gấp đôi mức tối đa mà chưa có kết quả · bị từ chối hoặc có vấn đề · đang bật mà không tiêu tiền (thanh toán, từ chối) · không đọc được số tài khoản.
- 🟡 Tiêu tiền nhanh bất thường · tiền mỗi kết quả cao hơn trung bình trên 50% · kết quả về ít bất thường · tỉ lệ bấm giảm mạnh (mẫu mệt).
Trả `KHONG_CO_BAT_THUONG` thì **không gửi gì**. Có bất thường: gửi ngay khuôn "Báo nhanh", đỏ trước vàng trước, mỗi dòng kèm đề xuất xử lý; luật canh đang bật với cách làm tự làm thì làm luôn rồi báo đã làm gì.

## 10. Ba khuôn tin Zalo
**Báo cáo ngày (8h30)**
```
📊 QUẢNG CÁO HÔM QUA <ngày>
Chi: 1,3 triệu (mục tiêu 1,5 triệu) 🟢
Kết quả: 31 tin nhắn (+12% so hôm trước)
Mỗi tin: 42 nghìn (mục tiêu 45 nghìn) ✅
Tốt nhất: <tên> 35 nghìn/tin
Kém nhất: <tên> 78 nghìn/tin ⚠️
Đề xuất: ⏸ tắt <tên> · 📈 tăng <tên> lên 400 nghìn/ngày
Anh/chị trả lời: "làm 1", "làm hết" hoặc "để đó"
```
**Báo nhanh (khi bất thường hoặc vừa tự làm theo luật)**
```
🔴 CẢNH BÁO QUẢNG CÁO <giờ>
<chiến dịch>: chi 180 nghìn từ sáng, chưa có tin nhắn nào
→ Em đã tắt (theo luật canh) / Em đề xuất tắt, anh/chị gõ "tắt" để em làm
```
**Chốt ngày (22h)**
```
🌙 CHỐT NGÀY <ngày>
Chi 1,2/1,5 triệu · 29 kết quả · 41 nghìn/kết quả
Em đã tự làm: tắt 1 chiến dịch đắt, tăng 1 chiến dịch tốt 20%
Mai: <việc dự kiến>
```
Anh/chị trả lời tin Zalo ("làm 1", "tắt", "để đó") là lệnh thật: làm như lệnh trong chat, theo luật duyệt của `tisa-dai-quang-cao-dong-hanh/references/09-duyet-va-bat.md`.
