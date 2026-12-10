# Chặng 7: Kịch bản → demo 1 cảnh → làm cả video → dựng → giao

Đây là phần sản xuất của lõi (bước 5 đến 10). Đọc file lõi tương ứng ở từng bước; file này chỉ ghi thứ tự và cách nói với học viên.

## Bước 7.1 Kịch bản (0 chi phí)
1. Viết theo `references/05-kich-ban.md` và công thức của dạng video đã chọn (`formats/<dạng>.md`). Lời thoại dùng tính cách và cách nói trong hồ sơ nhân vật.
2. Rà lời theo `references/tisa/loi-viet-tu-nhien.md` (đọc to trong đầu, bỏ giọng "AI").
3. Lập kế hoạch + bảng cảnh + dự toán theo `references/06-ke-hoach-san-xuat.md` và `tools/<công cụ>.md`.
4. Gửi **Cổng 2** dạng dễ đọc:
   > **Kịch bản 30 giây · 4 cảnh · nhân vật ⟨tên⟩ · giọng ⟨…⟩**
   > | Cảnh | Giây | Hình | Lời ⟨tên⟩ nói | Chữ trên màn hình |
   > |---|---|---|---|---|
   > | 1 | 0–8 | … | … | … |
   > **Chi phí ước tính:** ⟨n⟩ ảnh + ⟨m⟩ clip ≈ ⟨số credit/tiền⟩ (đã cộng 20% làm lại). Số dư hiện có: ⟨…⟩.
   > Sửa chữ bây giờ là miễn phí. Ưng rồi anh/chị gõ **"OK làm"**.
   Có thể kèm 1 bản hook khác (`03-kich-ban-bien-the.md`) để học viên chọn.

## Bước 7.2 Chốt ảnh khung đầu (rẻ)
- Viết prompt theo `references/07-viet-prompt.md` + phương ngữ công cụ (`tools/<công cụ>.md` mục 8). Mỗi cảnh một tệp `prompts/Cxx-anh.txt`, `prompts/Cxx-video.txt`.
- Tạo ảnh khung đầu cho **tất cả cảnh** (ảnh rẻ), ghép thành tờ có số (`scripts/tisa/ghep_luoi.py`) gửi một lần: "Cảnh nào chưa ưng ạ?". Sửa ảnh xong mới làm clip.

## Bước 7.3 Demo 1 cảnh (Cổng 3)
- Chọn cảnh **khó nhất** (thường là cảnh nhân vật nói cận mặt có sản phẩm).
- Tạo 1 clip (cách đã chọn ở chặng 1), lồng giọng cố định (chặng 5 mục 5), thêm phụ đề thô.
- Gửi kèm 1 câu: "Đây là cảnh thử. Anh/chị xem mặt, sản phẩm, giọng đã đúng chưa? Ưng thì gõ **làm tiếp**, em làm ⟨m−1⟩ cảnh còn lại (≈ ⟨chi phí còn lại⟩)."
- Chưa ưng: sửa prompt/ảnh theo nguyên nhân (`references/08-dieu-khien-cong-cu.md` mục 5), báo chi phí trước khi làm lại.

## Bước 7.4 Làm cả video
- Lô nhỏ (≤ 6 cảnh/lượt), gửi thưa. Kiểm từng clip ngay khi về (`references/08-dieu-khien-cong-cu.md` mục 4): mặt, sản phẩm cuối clip, chữ lạ, lời.
- Báo tiến độ ngắn mỗi khi xong một cảnh; kẹt 2–3 lần thì báo 3 dòng.
- Cập nhật `tien-do.md` (chi phí đã dùng, cảnh xong/hỏng).

## Bước 7.5 Dựng
Theo `references/09-dung-hau-ky.md` + `remotion-kit/README-REMOTION.md` + `scripts/README.md`:
- Cắt đầu/đuôi thừa, nối, cân màu giữa các clip (`scripts/dung_clip.py`, `scripts/do_mau.py`).
- **Giọng cố định** thay giọng tự sinh (chặng 5 mục 5).
- **Phụ đề, chữ, giá, CTA, logo** vẽ ở hậu kỳ, font Việt từ kho TISA (`references/tisa/kho-data.md`); không che mặt (`scripts/kiem_chu_mat.py`).
- **Nhạc nền** từ kho TISA (CC0) hoặc tự soạn (`scripts/soan_nhac.py`); **SFX** từ `thu-vien-sfx/` hoặc kho TISA (`scripts/tim_sfx.py`, `scripts/soan_sfx.py`). Hỏi học viên có muốn nhạc không (đây là gu, không mặc định).
- Che dấu công cụ ở góc bằng logo của học viên (`scripts/che_goc_logo.py`).
- Ghép cuối, chuẩn âm (`scripts/ghep_cuoi.py`), kiểm giao (`scripts/kiem_ban_giao.py`).

## Bước 7.5b Ảnh bìa (MẶC ĐỊNH, mọi video đều có, thiết kế riêng từng video)
Ảnh bìa gắn vào **khung hình đầu tiên** để TikTok/Reels/Facebook lấy làm ảnh đại diện. **Không dùng mẫu cố định**: đọc thể loại, cảm xúc, nhân vật, sản phẩm rồi tự thiết kế **3 phương án khác hẳn nhau** (khác góc chữ, bố cục, font, màu), tự xem lại ảnh, gửi tờ chọn, học viên chọn 1 rồi gắn. Làm đúng `references/tisa/anh-bia.md` (quy trình 5 bước, gợi ý theo 12 thể loại, luật vùng an toàn, cách viết tệp thiết kế). Không tốn credit, trừ khi tạo nền riêng bằng AI (báo trước).
Học viên nói "không cần bìa" thì bỏ, ghi vào `~/.autovideo/luat-rieng.md` nếu họ muốn áp cho mọi video.
- Trong TISA BOT: đưa kết quả thành **một dự án trong Trình dựng** (mỗi lớp riêng) để học viên tự sửa (`references/tisa/nen-tang.md`).

## Bước 7.6 Giao (Cổng 4)
> Video xong rồi ạ: ⟨đường dẫn⟩ (dọc 1080×1920, ⟨n⟩ giây), kèm ảnh bìa anh/chị chọn đã gắn sẵn ở khung đầu. Anh/chị xem và nhận xét theo giây, ví dụ "giây 12–15 giọng hơi nhanh".
> Lưu ý: nhớ bật nhãn "nội dung do AI tạo" khi đăng TikTok/Facebook.
Sửa đúng chỗ được chỉ. Cuối cùng hỏi lưu gì cho lần sau (SKILL.md mục "Sau mỗi video").
