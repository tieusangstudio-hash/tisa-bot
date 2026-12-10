# Chặng 2: Muốn làm video gì (và video mẫu)

## A. Chưa có video mẫu
Liệt kê đủ 15 dạng video và hỏi thêm theo dạng: làm đúng `references/tisa/15-dang-video.md`. Nếu đã đọc Bộ Não Thứ 2 thì đánh ⭐ các dạng hợp doanh nghiệp (`references/tisa/bo-nao-thu-2.md`).

## B. Có video mẫu: "làm giống video này"
1. Xin **file video** (link TikTok/Facebook thường không tải được; nếu học viên chỉ có link thì nhờ họ tải về rồi kéo thả). Chỉ phân tích video họ có quyền dùng làm tham khảo.
2. **Tự chạy ngay**, không chờ nhắc: `python3 "<thư mục skill>/scripts/xem_video_gemini.py" mau.mp4 --tieu-chi -o 01-phan-tich-gemini.md` (cần `GEMINI_API_KEY`; báo 1 dòng "video được gửi lên Google để phân tích rồi tự xóa"). Song song đo bằng máy theo `references/02-phan-tich-video-mau.md` mục 2.
   - Không chạy được lệnh (ChatGPT, Claude web): nền tảng xem được video thì xem trực tiếp; không thì xin 6–10 ảnh chụp màn hình theo thứ tự + lời thoại.
3. Gửi học viên **bảng bóc tách dễ hiểu** (không phải bảng kỹ thuật):
   > **Video mẫu dài 32 giây, 9 cảnh. Vì sao nó hút:**
   > - Hook 0–2s: ⟨…⟩ · Nhịp cắt: ⟨…⟩ giây/cảnh · Nhân vật: ⟨…⟩ · Bối cảnh: ⟨…⟩
   > - Cách kể: ⟨vấn đề → thử → kết quả → kêu gọi⟩ · Chữ trên màn hình: ⟨…⟩ · Nhạc/hiệu ứng: ⟨…⟩
   > **Em đề xuất giữ:** nhịp, cách kể, kiểu cảnh. **Đổi:** nhân vật thành của anh/chị, sản phẩm của anh/chị, lời mới.
   > Anh/chị muốn giống **cách kể** (✅) hay giống **cả phong cách hình**?
4. Không chép mặt người, logo, lời nguyên văn, nhạc có bản quyền của mẫu (`references/luat-chung.md` mục 5.2).
5. Muốn dùng lại kiểu này nhiều lần: đề nghị lưu thành dạng riêng `~/.autovideo/formats/<tên>.md` theo `formats/_mau-cong-thuc-dang-video.md`. Lần sau học viên gõ "làm kiểu ⟨tên⟩" là dùng được.
6. Chuyển sang chặng 1 nếu chưa chọn cách tạo clip, rồi chặng 3.

Chi tiết đầy đủ: `references/02-phan-tich-video-mau.md`, `formats/bam-mau-video-co-san.md`.
