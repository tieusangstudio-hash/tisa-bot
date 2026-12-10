# Lời thoại và caption nghe như người Việt nói thật

Rút từ skill `humanizer` (MIT, đi kèm bộ cài) và chuyển sang tiếng Việt nói. Dùng cho lời nhân vật, giọng đọc, caption, chữ trên màn hình. Rà xong mới đưa học viên duyệt.

## Dấu hiệu "giọng AI" cần sửa
| # | Dấu hiệu | Ví dụ lỗi | Sửa thành |
|---|---|---|---|
| 1 | Thổi phồng, khẩu hiệu | "Sản phẩm mang tính cách mạng, nâng tầm trải nghiệm" | "Tô một lần, ăn bún xong vẫn còn màu" |
| 2 | Từ quảng cáo rỗng | "tuyệt vời, đỉnh cao, hoàn hảo, đẳng cấp" dồn liên tiếp | Một chi tiết cụ thể nhìn/chạm được |
| 3 | Bộ ba đều tăm tắp | "nhanh chóng, tiện lợi và hiệu quả" | Nói một ý thật, bỏ hai ý đệm |
| 4 | Câu "không chỉ… mà còn…" | "Không chỉ đẹp mà còn bền" | "Đẹp. Rơi hai lần chưa nứt." |
| 5 | Mở đầu sáo | "Bạn có biết rằng…", "Trong cuộc sống hiện đại…" | Vào thẳng: "Môi khô nứt mà tô son lì là toang." |
| 6 | Kết luận chung chung | "Hãy trải nghiệm ngay để cảm nhận sự khác biệt!" | CTA cụ thể: "Bình luận 'son' em gửi bảng màu." |
| 7 | Viện dẫn mơ hồ | "Nhiều chuyên gia cho rằng…", "được hàng nghìn người tin dùng" | Chỉ nói con số học viên đưa; không có thì bỏ |
| 8 | Câu dài như văn viết | Câu 30 chữ nhiều mệnh đề | Câu nói 5–12 chữ, có ngắt hơi |
| 9 | Thiếu từ đệm vùng miền | Lời "chuẩn sách giáo khoa" | Bắc: "đấy, nhé, này" · Nam: "nè, nha, đó, nhen" (theo giọng đã chọn) |
| 10 | Câu cụt dồn dập như đọc khẩu hiệu | "Nhanh. Gọn. Đẹp. Rẻ." | Câu có phản ứng, lý do: "Nhanh lắm, 2 phút là xong, mình đi làm kịp." |
| 11 | Ký hiệu, số, tiếng Anh khó đọc | "giảm 50%", "SPF50+", "KOL" trong lời nói | Viết như đọc: "giảm một nửa", "chống nắng năm mươi"; chữ số chỉ để ở chữ trên màn hình |
| 12 | Emoji, gạch ngang dài trong lời đọc | "Đẹp — bền — rẻ 💯" | Bỏ hết khỏi lời đọc; caption đăng bài dùng emoji vừa phải |

## Cách rà
1. Đọc to từng câu trong đầu bằng giọng nhân vật. Câu nào "không ai nói thế ngoài đời" thì viết lại.
2. Mỗi câu một ý; câu sau phản ứng với câu trước.
3. Kiểm số chữ mỗi clip theo giới hạn công cụ (`tools/<công cụ>.md` mục 5).
4. Giữ đúng thông tin học viên đưa; không thêm lời chứng thực, số liệu, cam kết.
5. Lời của học viên đưa sẵn: chỉ trau chuốt nhẹ, không đổi ý.

Văn bản tiếng Anh (caption quốc tế, mô tả YouTube tiếng Anh): dùng skill `humanizer` đầy đủ.
