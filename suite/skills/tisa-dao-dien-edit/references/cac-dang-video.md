# 6 dạng video học viên hay gửi

Chọn dạng theo câu trả lời "Kiểu dựng?" ([hỏi như editor](hoi-y-tuong.md)). Mọi dạng đều dùng chung: kết mềm, nhạc từ kho, tiếng động liên tục, bìa 3 khổ, mô tả SEO.

| Dạng | Học viên gửi | Cách dựng | Công cụ |
|---|---|---|---|
| **A. Người nói** | 1 video nói trước ống kính | cắt lặng + từ đệm → hook → graphic 3–5 s xoay kiểu → zoom nhấn → phụ đề → SFX → nhạc → kết | `dung.py` (chi tiết: [4 dạng video](4-dang-video.md) dạng 1) |
| **B. Người nói + B-roll của học viên** | video nói + thư mục clip/ảnh minh họa | xem lưới từng B-roll, khớp với câu nói đúng ý, phủ `toan` 2–4 s hoặc `cua-so`, người nói vẫn nghe tiếng | `ghep_clip.py xem` để xem B-roll, rồi `"broll"` trong kế hoạch |
| **C. Người nói + hình/video trên mạng** | 1 video nói | lấy 4–8 từ khóa tiếng Anh từ câu nói (cảnh có người thêm "vietnamese"), tìm, gửi lưới để loại ảnh Tây/lệch tone, rồi phủ lên câu tương ứng | `anh_mang.py` (ảnh, không cần khóa) · `broll_mang.py` (video Pexels/Pixabay, cần khóa miễn phí) |
| **D. Nhiều clip ghép theo nhạc** | 20–30 clip ngắn, thường không lời | xem lưới → mạch mở–thân–kết → chọn nhạc → cắt đúng phách → chữ + SFX → kết chậm, tối dần | `ghep_clip.py xem` + `theo-nhac` ([nhiều clip](nhieu-clip.md)) |
| **E. Lồng tiếng** | kịch bản + clip/ảnh (hoặc video có giọng chưa ổn) | chọn giọng (nhân bản giọng gốc hoặc giọng mẫu) → đọc kịch bản → ghép lên hình → dựng như dạng A/D | `long_tieng.py` ([lồng tiếng](long-tieng.md)) |
| **F. Theo video mẫu / HeyGen** | link video mẫu, hoặc kịch bản cho avatar | học phong cách rồi dựng; hoặc tạo avatar rồi dựng | [học phong cách](hoc-phong-cach.md) · [HeyGen](heygen.md) |

## Luật chung khi chèn hình minh họa (B, C)
- Hình phải **đúng ý câu đang nói**, xuất hiện trễ hơn chữ đầu câu 0,2–0,4 s, dài 2–4 s, không dài quá câu.
- **Người Việt / châu Á, bối cảnh Việt Nam, cùng tone màu.** Loại cảnh Tây, chữ nước ngoài to, logo, hình mờ.
- Không phủ đoạn hook 3 giây đầu và câu kêu gọi cuối: người xem cần thấy mặt người nói.
- Mỗi 20–30 giây tối đa 3 lần phủ toàn màn hình; còn lại dùng `cua-so` hoặc chia đôi.
- Ảnh tĩnh tự zoom chậm 4–10%. Ảnh giấy phép CC BY phải ghi nguồn ở cuối mô tả bài đăng (`anh-mang.json` → `ghi_nguon`).

## Nhiều video một lần
Học viên gửi nhiều video nói riêng lẻ (không phải để ghép): dựng **từng video một**, cùng một mẫu, hỏi một lần cho cả loạt. Báo tiến độ "video 2/5".
