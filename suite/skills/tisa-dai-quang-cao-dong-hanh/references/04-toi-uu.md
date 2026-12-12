# Tối ưu chiến dịch đang chạy · 4 bước

## Tối ưu · Bước 1/4 · Chọn chiến dịch
Gọi `tisa_qc_so_lieu ky=7-ngay cap=chien-dich`. Liệt kê các chiến dịch có chi tiêu, đánh số, đánh dấu ⚠️ chiến dịch đang có vấn đề theo gợi ý của trang:
> Anh/chị muốn em xem chiến dịch nào? 1. ... ⚠️ ✅ (tốn tiền nhiều nhất mà CPA vượt mục tiêu) · 2. ... · 3. Xem tất cả

## Tối ưu · Bước 2/4 · Hỏi triệu chứng (chỉ khi số chưa nói rõ)
1. **Đang gặp chuyện gì?** 1. Đắt: tiền mỗi khách cao ✅ (nếu số cho thấy vậy) · 2. Ít khách nhắn · 3. Khách nhắn nhưng không mua · 4. Quảng cáo bị từ chối hoặc không chạy
2. **Mức chấp nhận**: mỗi khách tối đa bao nhiêu? (đọc hồ sơ trước; chưa có thì hỏi)
3. **Giới hạn ngân sách**: được phép tăng tối đa bao nhiêu mỗi ngày nếu có chiến dịch tốt? 1. Không tăng · 2. Tăng tối đa 20% ✅ · 3. Tăng tối đa 50%

## Tối ưu · Bước 3/4 · Chẩn đoán (em tự làm)
Đọc theo `dq-chuyen-gia-quang-cao/references/13-meta-do-luong-thu-nghiem-scale.md` (và tệp đo lường của TikTok, Google). Tách nguyên nhân theo thứ tự:
- CPM cao (đối tượng hẹp, mùa cao điểm) · CTR thấp (nội dung, hình chưa hút) · CTR tốt mà ít kết quả (trang đích, kịch bản trả lời) · Có tin nhắn mà không mua (tư vấn, giá, ưu đãi: không phải lỗi quảng cáo, nói thẳng và gợi ý `/ts-xu-ly-tu-choi`).
- Tần suất trên 3 lần trong 7 ngày: mẫu đã mệt.
- Bị từ chối: đọc lý do, đối chiếu `14-meta-chinh-sach-va-khoa-tai-khoan.md`.

## Tối ưu · Bước 4/4 · Đề xuất và làm
Gửi tối đa **3 việc**, mỗi việc một dòng: làm gì, vì sao (con số), dự kiến tác động (ghi "ước lượng"). Hỏi:
> 1. Làm cả 3 ✅ · 2. Chỉ việc số ... · 3. Chưa làm, em theo dõi thêm 2 ngày

- Lấy thêm danh sách việc của máy: `tisa_qc_canh op=kiem` (tắt vì đắt, tăng ngân sách, nhân bản chiến dịch hiệu quả, theo luật đã lưu hoặc mục tiêu CPA). Gộp với chẩn đoán của em, mỗi chiến dịch ghi rõ ⏸ tắt / ▶️ bật / 📈 tăng / 🧬 nhân bản.
- Tắt, bật, đổi ngân sách: làm ngay khi anh/chị chọn (`05-bat-tat-ngan-sach.md`). Tăng ngân sách tối đa 50% mỗi lần.
- Nhân bản: MCP Meta Ads `ads_duplicate_entity` hoặc nút Nhân bản trên trình duyệt; bản sao để tạm dừng và gửi thẻ duyệt (`09-duyet-va-bat.md`).
- Cuối bước hỏi: "Anh/chị muốn em canh tự động theo đúng các ngưỡng này không?" Có thì sang `08-canh-quang-cao.md`.
- Thêm mẫu mới, đổi đối tượng: tạo ở trạng thái tạm dừng, gửi xem trước, chờ chữ đồng ý.
- Ghi điều học được vào hồ sơ quảng cáo (mục "Điều đã học") và dòng `TISA_LESSON`.
