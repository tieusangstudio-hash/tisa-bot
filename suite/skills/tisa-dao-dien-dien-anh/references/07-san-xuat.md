# 07. Sản xuất: từ kịch bản đã duyệt tới bản giao

## 1. Nhân vật

- Mỗi nhân vật cần **một ảnh mặt rõ, ánh sáng mềm, nền trơn** và phần tả quần áo bằng chữ. Có thêm ảnh nghiêng thì mặt giữ tốt hơn.
- Nhân vật tạo bằng AI: tả tuổi, nét riêng, tóc, da, dáng. Một nét không hoàn hảo cho mỗi người. Hai nhân vật phải khác nhau ở **hình bóng**: cao thấp, tóc, màu áo.
- Người thật: lấy ảnh trong kho tư liệu của chủ. Chủ tự đóng thì dùng luôn; người khác thì cần người đó đã đồng ý.
- Đưa chủ duyệt mặt nhân vật trước khi quay. Đổi mặt giữa chừng là làm lại hết.

## 2. Khung hình (storyboard)

Mỗi clip một khung, tỷ lệ đúng khung phim, thấy đủ người, chỗ đứng, ánh sáng. Khung này thành `@image1`. Đừng đưa nguyên tấm nhiều ô, model sẽ vẽ ra nhiều ô.

Tạo ảnh bằng công cụ chủ đang có sẵn. Tốn credit thì báo giá trước.

## 3. Sản phẩm

Dùng ảnh thật của chủ: trước, nghiêng, trên tay. Nhãn chữ nhỏ thì đừng trông chờ model giữ đúng. Cảnh đọc được nhãn nên quay thật hoặc ghép ảnh thật khi dựng.

## 4. Giọng

Làm theo tệp 09: tạo giọng HeyGen cho từng nhân vật, đưa đúng câu của từng clip lên Happy Wan. Clip nói đúng giọng, đúng chữ thì giữ tiếng gốc, chưa đúng mới khớp lại. Tạo giọng **trước** khi chốt mốc giây, vì câu đọc thật dài bao nhiêu thì cảnh phải dài theo.

## 5. Quay

1. Chọn clip **khó nhất** (đông người, nhiều thoại, có sản phẩm) quay trước ở 480p.
2. Soát theo tệp 08. Đạt thì quay phần còn lại, vẫn 480p.
3. Hỏng thì chẩn đoán trước khi bấm lại. Mỗi lần đổi một thứ. Hỏng hai lần cùng một lỗi thì **đổi cách kể**, không đổi chữ: tách cảnh, bỏ động tác khó, chuyển thành cảnh phản ứng.
4. Lỗi nằm ở một góc hay một giây thì thử cắt bớt, đổi thứ tự, phóng khung khi dựng. Rẻ hơn quay lại.

Tính tiền: `giây × giá mỗi giây × 1,3` (chừa ba phần mười để làm lại) cộng tăng nét khoảng một phần năm. Báo chủ con số này kèm chữ "dự kiến".

## 6. Dựng

Dùng bộ `tisa-tao-video-ai/scripts`:

| Việc | Lệnh |
|---|---|
| Cân tiếng từng clip | `chuan_am.py clip.mp4 -o clip-chuan.mp4 --muc -17` |
| Dựng nối theo danh sách cảnh | `dung_clip.py` |
| Đo khoảng lặng, tiếng thừa quanh chỗ nối | `kiem_tieng.py` |
| Ghép chữ, giọng, nhạc, tiếng động | `ghep_cuoi.py` |
| Kiểm bản giao | `kiem_ban_giao.py ban-cuoi.mp4 --fps 24` |

Đọc phần đầu mỗi tệp để biết tham số. Kho tiếng động có sẵn ở `tisa-tao-video-ai/thu-vien-sfx`. Máy có Trình dựng của TISA BOT thì đưa thành dự án để chủ tự chỉnh.

**Nguyên tắc dựng**
- Bỏ nửa giây đầu và cuối mỗi clip nếu người trong đó đứng đờ.
- Cắt trong lúc đang động. Cho tiếng đi trước hình.
- Đừng kéo chậm clip 24 hình mỗi giây, sẽ giật. Cần chậm thì viết vào prompt.
- Nhạc hạ xuống dưới giọng khoảng 11 dB, và ngừng hẳn trước câu quan trọng nhất.
- Độ lớn bản cuối quanh âm 14 đến âm 16 LUFS, đỉnh không quá âm 1,5 dBTP.
- Phụ đề tối đa hai dòng, nằm dưới ngực, chừa vùng nút bấm của TikTok và Reels (khoảng một phần năm phía dưới, một phần tám bên phải).
- Xuất xong **đo tiếng lại**. Bản xuất có hình đủ mà tiếng câm đã từng xảy ra.

## 7. Tăng nét

Chỉ sau khi chủ duyệt bản nháp. Dùng `upscale_video` lên 1080p, báo giá trước. Tăng nét giữ nguyên hình, không chữa được mặt méo hay tay sai.

## 8. Bìa, chữ đăng, bàn giao

- **Ba bìa** khác ý nhau, mỗi bìa theo một hook. Chữ trên bìa dưới sáu tiếng, không che mặt. Bìa riêng cho từng phim, không dùng một khuôn.
- Lời đăng cho từng kênh: một bản, giọng của chủ.
- Nhắc bật nhãn nội dung AI.
- `ket-qua.md`: đường dẫn các bản, credit thật đã tốn, chỗ còn yếu, việc chủ phải bổ sung, bài học.

**Chuyển cho:** Liêm Kiểm Duyệt trước khi đăng, Trang Đa Kênh để lên lịch, Đại Quảng Cáo để chạy thử ba hook, Dũng Dựng Video khi cần nhiều phiên bản cắt lại.
