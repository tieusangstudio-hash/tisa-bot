# Hỏi như editor có kinh nghiệm

Editor giỏi **xem video trước, hỏi sau**. Không hỏi điều máy đo được hoặc đoán chắc được. Mỗi câu có sẵn gợi ý A/B/C và một lựa chọn **em khuyên** (đặt đầu, có dấu ✅). Người dùng trả lời một dòng, ví dụ `1A 2B 3A 4C 5A 6B`, hoặc gõ `ok` để nhận hết lựa chọn khuyên.

## Thứ tự
1. **Nhận video** (tải lên, hoặc link Drive trên ChatGPT). Chạy ngay phân tích, kể cả khi chưa hỏi gì:
   ```bash
   python SKILL/scripts/boc_loi.py --vao VIDEO --ra DU_AN/loi.json
   python SKILL/scripts/phan_tich.py --vao VIDEO --du-an DU_AN --loi DU_AN/loi.json --nghe-toc 1.0,1.1,1.2
   python SKILL/scripts/nhac.py goi-y --nhom <nhóm hợp nội dung> --do-dai <giây sau cắt> --so 3
   python SKILL/scripts/nhac.py nghe-thu --ten bai1.mp3,bai2.mp3,bai3.mp3 --ra DU_AN/nhac-thu.mp3
   ```
   Nhiều clip: `ghep_clip.py xem` ([nhiều clip](nhieu-clip.md)). Mở `phan-tich/luoi.jpg`, đọc lời.
2. **Nói lại điều em thấy** trong 3–4 dòng: video nói về gì, dài bao lâu, dọc/ngang, giọng nói nhanh hay chậm, chỗ mạnh nhất để làm hook, chỗ yếu (nói lặp, im lâu, ánh sáng tối…).
3. **Gửi bảng câu hỏi** (tối đa 8 câu, bỏ câu đã biết) + 2 tệp nghe thử: `nghe-toc.mp3` và `nhac-thu.mp3`.
4. Có câu trả lời → bản đề xuất (hoặc 3 phương án) → **chờ DUYỆT** → dựng.

## Bảng câu hỏi (chọn các câu cần, giữ đúng số thứ tự hiển thị 1, 2, 3…)

**Mục tiêu video?** A ✅ (em đoán theo nội dung) · B Bán hàng / ra đơn · C Xây kênh, tăng theo dõi · D Quảng cáo chạy tiền

**Kiểu dựng?** ([6 dạng video](cac-dang-video.md))
A ✅ Người nói + chữ, graphic, phụ đề · B Chèn B-roll anh/chị gửi lên · C Em tìm hình/video minh họa trên mạng · D Ghép nhiều clip theo nhạc · E Lồng tiếng đọc lên hình · F Giống một video mẫu

**Phong cách?** A ✅ Em chọn mẫu hợp nhất (gửi tên mẫu) · B Năng lượng, nhịp nhanh · C Chuyên gia, rõ ràng · D Cảm xúc, sang · E Số mẫu cụ thể (01–15)

**Tăng tốc giọng nói?** (đã đo: X âm tiết/giây = chậm / vừa / nhanh; nghe `nghe-toc.mp3`: đoạn 1 giữ nguyên, 2 nhanh 10%, 3 nhanh 20%)
A ✅ theo đo (giọng chậm → 1.1x hoặc 1.15x; vừa/nhanh → giữ nguyên) · B Giữ nguyên · C Nhanh 10% · D Nhanh 20%
→ Ghi `"toc_do": 1.1` trong `ke-hoach.json`. Tăng tốc giữ nguyên cao độ giọng, không méo giọng. Không quá 1.25.

**Nhạc nền?** (kho 94 bài không lời CC0, dùng thương mại được; nghe `nhac-thu.mp3`: bài 1, 2, 3 nối nhau)
A ✅ Bài 1 · B Bài 2 · C Bài 3 · D Đổi không khí: vui / sang / sôi động / nhẹ nhàng · E Không nhạc
→ Ghi `"nhac": {"file": "<tên tệp>", "muc": -12}`. Nhạc tự nhỏ khi có giọng, tự to lên ở kết rồi nhỏ dần.

**Ảnh bìa?** ([luật bìa](bia.md)) A ✅ AI tạo ảnh tự nhiên từ khuôn mặt thật + tiêu đề nổi bật · B Khung đẹp nhất trong video + tiêu đề · C Không cần bìa
Bìa luôn có đủ 3 khổ TikTok, Facebook, YouTube và chèn vào 0,1 giây đầu video.

**Kết video?** A ✅ Câu cuối nói hết, chậm lại, tối dần, nhạc nhỏ dần · B Thêm thẻ kêu gọi (gửi tên, số điện thoại, lời kêu gọi) · C Kết logo

**Đăng ở đâu?** A ✅ Cả TikTok, Facebook, YouTube (em viết mô tả + hashtag cho cả 3) · B Chỉ TikTok · C Chỉ Facebook · D Chỉ YouTube

## Luật hỏi
- **Không hỏi quá 8 câu.** Câu đã có câu trả lời (mẫu đã lưu, hồ sơ thương hiệu, người dùng đã nói) thì bỏ.
- **Người dùng không trả lời / gõ `ok`** → dùng toàn bộ lựa chọn ✅ và làm tiếp. Không hỏi lại lần hai.
- Câu hỏi về dữ kiện (giá, địa chỉ, số điện thoại, tên sản phẩm) chỉ hỏi khi định đưa lên graphic. Không bịa.
- Mỗi câu một dòng, ngắn, đọc được trên điện thoại. Không giải thích kỹ thuật.
- **Lồng tiếng** (kiểu E, hoặc video không có tiếng) mới hỏi thêm: giọng gốc của anh/chị (em nhân bản từ video) hay chọn giọng mẫu; gửi tệp nghe thử theo [lồng tiếng](long-tieng.md).
- **Chèn hình từ mạng** (kiểu C): nói rõ ảnh/video có giấy phép mở, em sẽ gửi lưới để anh/chị loại ảnh không hợp trước khi dựng.
