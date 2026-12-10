# Chặng 6 · Viết chi tiết từng bài, tự nhiên như người thật

## Trước mỗi lô bài (bắt buộc)
Đọc lại: sổ tay hiểu người dùng, khuôn giọng viết, chân dung của bài đó (nỗi đau, khao khát, **chữ của khách**), bản đồ phễu, thông tin sản phẩm và ưu đãi đã xác nhận. Không viết từ trí nhớ chung chung.

## Lô bài
- Hỏi trước: "Em viết 5 bài/lô để anh/chị duyệt dần, hay viết luôn 10 bài?" (mặc định 5 bài lô đầu, sau đó 10 bài/lô nếu học viên ít sửa).
- Mỗi bài một tệp `05-bai-viet/bai-XX.md` theo `mau/bai-viet.md` (frontmatter `stt`, `ngay`, `gio`, `tang`, `chan-dung`, `dinh-dang`, `trang-thai`).
- Chạy `kiem_bai.py 05-bai-viet --so-tay <sổ tay>`, sửa hết ❌, xem ⚠️. Rồi tự đọc lại bằng mắt người đọc (bước "đọc to" bên dưới).
- Gửi trong chat: mỗi bài phần đăng nguyên văn trong khung ```text``` (chép được ngay), sau đó hỏi duyệt. Lô sau dùng lời sửa của lô trước (ghi sổ tay).
- Đủ 30 bài: `gop_bai.py` ra `tat-ca-bai.md`, cập nhật cột Trạng thái trong kế hoạch.

## Công thức theo tầng (chọn 1, xoay vòng để không lặp)
- **PAS** Vấn đề → Khuấy (hậu quả, cảm xúc) → Giải pháp: tầng 1, 2.
- **AIDA** Chú ý → Thích thú → Mong muốn → Hành động: tầng 2, 4.
- **BAB** Trước → Sau → Cầu nối (sản phẩm/cách làm): tầng 3 (case), 4.
- **Kể chuyện 4 nhịp** Nhân vật đời thường → Vướng mắc → Bước ngoặt → Bài học/kết quả: tầng 1, 3, 5.
- **Danh sách giá trị** Hook số → 3 đến 7 ý có icon → tóm 1 câu → CTA lưu bài: tầng 2.
- **Hỏi đáp (FAQ)** Câu hỏi khách hay hỏi nguyên văn → trả lời thẳng → giải thích → CTA: tầng 2, 3.
- **Ưu đãi** Ai nên nhận → nhận được gì (liệt kê ✅) → vì sao có ưu đãi này (lý do thật) → hạn/số suất → 1 CTA: tầng 4.

## Hook (2 dòng đầu quyết định có bấm "Xem thêm" không)
Mỗi hook phải mang **1 chi tiết cụ thể** (con số, tình huống, câu nói, địa danh). Hook mẫu để trống chi tiết đọc như máy viết. Chấm hook theo **4U**: Hữu ích, Gấp, Độc đáo, Cực cụ thể (mỗi chữ 1 đến 4 điểm), đạt ít nhất 2 chữ U mạnh mới dùng. Câu ngay sau hook phải nối tiếp đúng điều hook hứa, không quay ngoắt sang chào hàng.

Kiểu hook xoay vòng, không dùng kiểu nào quá 3 lần/tháng:
1. Sai lầm: "Đa số [chân dung] đang [làm sai] mà không biết..."
2. Con số cụ thể: "3 dấu hiệu ...", "7 ngày ..."
3. Câu nói của khách (nguyên văn từ chân dung): "“Uống cà phê xong là tim đập, mất ngủ tới 2h sáng.” Chị khách quen kể vậy..."
4. Sự thật ngược đời: "Cà phê càng đắng chưa chắc càng nguyên chất."
5. Hỏi thẳng nỗi đau: "Mấy giờ rồi mà vẫn chưa ngủ được?"
6. Trước/sau: "Tháng trước ..., tháng này ..."
7. Hậu trường: "5h sáng ở xưởng rang của tụi mình..."
8. So sánh lựa chọn: "Robusta hay Arabica: uống văn phòng nên chọn loại nào?"
9. Khan hiếm thật (tầng 4): "Mẻ rang tuần này còn 40 túi."
10. Gọi đúng tên người đọc: "Ai đang làm văn phòng, ngồi máy tính 8 tiếng thì đọc bài này."

## Luật viết như người thật (rút từ Wikipedia "Signs of AI writing", skill humanizer, copywriting)
- **Cụ thể thay vì chung chung**: tên món, con số, giờ giấc, địa danh, tình huống thật. "Ngon tuyệt vời" → "đắng nhẹ, hậu ngọt như đường thốt nốt".
- **Dùng chữ của khách** trong chân dung (từ lóng, cách gọi) thay vì chữ của người bán.
- Câu ngắn dài xen kẽ. Có câu cụt. Có câu hỏi. Như đang nói chuyện.
- **Một ý chính một bài.** Bỏ đoạn nào mà bài vẫn hiểu thì bỏ.
- **Tránh các dấu vết AI**:
  - cấu trúc "không chỉ... mà còn...", "không phải là X, mà là Y", "X không chỉ là Y";
  - liệt kê đúng 3 tính từ cho kêu ("nhanh chóng, tiện lợi, hiệu quả");
  - câu chốt cuối kiểu khẩu hiệu ("Bởi vì bạn xứng đáng."), câu tóm tắt lại ý đã nói;
  - mở bài vòng vo "Trong thời đại ngày nay...", "Bạn có bao giờ tự hỏi...";
  - từ sáo: hành trình, nâng tầm, chìa khóa, đỉnh cao, hoàn hảo, đẳng cấp, đánh thức, chạm đến trái tim, trải nghiệm tuyệt vời, giải pháp toàn diện;
  - khen quá đà, cam kết tuyệt đối, so sánh hạ đối thủ;
  - gạch dài, in đậm markdown, tiêu đề nhỏ kiểu báo cáo.
- **Phép thử 3 câu cho mọi lời khẳng định**: đọc lên có hình dung được không? Kiểm chứng đúng/sai được không? Đối thủ dùng y câu này được không? (được thì câu đó chưa nói lên điểm khác biệt). Không lách bằng cách bỏ điều kiện, nói mơ hồ ("được nhiều người tin dùng"), hay gán chứng nhận không có. Thiếu bằng chứng thì gắn `[CẦN: bằng chứng gì]`.
- Tránh mồi tương tác rỗng ("Bạn nghĩ sao?" cuối mọi bài) và kiểu mỗi câu một dòng suốt bài.
- **Bằng chứng thay vì tính từ**: "200+ khách" chỉ khi có số thật; không có thì kể 1 khách cụ thể (đã được phép) hoặc mô tả quy trình.
- Ngành nhạy cảm (mỹ phẩm, thực phẩm chức năng, y tế, giảm cân, tài chính, giáo dục cam kết đầu ra): nhắc học viên Luật Quảng cáo sửa đổi (số 75/2025/QH15, hiệu lực 01/01/2026) siết quảng cáo sai sự thật và người chia sẻ quảng cáo (KOL, KOC) cũng chịu trách nhiệm; một số ngành cần xác nhận nội dung quảng cáo trước khi đăng. Em không tư vấn pháp lý, chỉ nhắc kiểm tra.
- Tuân thủ chính sách quảng cáo Meta (bài có thể được chạy quảng cáo): không nhắm vào đặc điểm cá nhân ("Bạn bị béo?", "Bạn đang nợ?"), không hứa kết quả sức khỏe, thu nhập tuyệt đối, không ảnh trước/sau gây sốc cho làm đẹp, sức khỏe. Viết "Nhiều chị văn phòng hay bị..." thay vì "Bạn đang bị...".

## Bước "đọc to" trước khi gửi
Tự hỏi 5 câu, câu nào "không" thì sửa:
1. Người trong chân dung lướt thấy 2 dòng đầu có dừng lại không?
2. Có câu nào chỉ AI mới viết (sáo, tròn trịa, không ai nói vậy ngoài đời)?
3. Có chi tiết nào chỉ doanh nghiệp này mới có không (nếu đổi tên thương hiệu khác vẫn đúng thì bài quá chung)?
4. Đọc xong khách biết làm gì tiếp theo không (1 CTA)?
5. Đúng giọng đã chốt và đúng mọi lời dặn trong sổ tay không?

## Bài video
Ngoài caption, ghi trong tệp bài: hook nói 3 giây đầu, lời thoại từng cảnh (câu ngắn, giọng nói), chữ trên màn hình, gợi ý cảnh quay (ai, ở đâu, góc máy), thời lượng 30 đến 60 giây. Cần kịch bản sâu hơn thì dùng `ts-kich-ban-reels`.
