# 08. Soát và chữa lỗi

## Soát kịch bản (trước cổng 1)

- [ ] Kể được bằng một câu, người nghe hỏi tiếp.
- [ ] Bỏ sản phẩm ra thì phim sập.
- [ ] Đổi logo đối thủ vào thì không hợp.
- [ ] Ba hook khác loại, cùng nối vào một thân.
- [ ] Mỗi cảnh đổi một thứ. Đã xóa cảnh không đổi gì.
- [ ] Có ít nhất một cảnh không lời.
- [ ] `soat_loi_thoai.py` không còn LỖI. Đã đọc to.
- [ ] Che tên nhân vật vẫn đoán được ai nói.
- [ ] Mọi con số, lời hứa đều có nguồn hoặc nằm trong [CẦN BỔ SUNG].
- [ ] Có câu chốt, hình đóng soi lại hình mở.

## Soát phân cảnh và prompt (trước cổng 2)

- [ ] Hai cảnh liền nhau khác cỡ và khác góc.
- [ ] Mỗi cảnh một chuyển động, có lý do.
- [ ] Mỗi ánh nhìn có đích.
- [ ] Quần áo từng người tả đủ, giống hệt nhau ở mọi clip.
- [ ] Trạng thái đồ vật cuối clip trước khớp đầu clip sau.
- [ ] Nguồn sáng chỉ ra được.
- [ ] `viet_prompt.py` báo đạt, `check_prompt.py` không còn ERROR.
- [ ] Đã có giá thật từ `estimate_video_cost`.

## Soát từng clip

Xem ba lượt: lượt một xem như khách, lượt hai tắt tiếng, lượt ba nhắm mắt chỉ nghe. Rồi trích khung hình ở đầu, giữa, cuối mỗi cảnh mà soi mặt, tay, đồ vật, số người.

| Lỗi | Chẩn đoán | Chữa |
|---|---|---|
| Mặt khác giữa hai cảnh | Ảnh mặt nhỏ, nghiêng, hoặc tả trùng nhau | Đổi ảnh mặt rõ hơn, ghi `face and hair only`, bớt người trong cảnh |
| Áo đổi màu | Tả áo thiếu | Tả từ cổ tới giày, nhắc ở LOCKS |
| Người nghe cũng mấp máy môi | Hai người cùng khung, thiếu luật | Tách cảnh qua vai, ghi `everyone else listens with lips closed` |
| Nói sai chữ hoặc nuốt câu | Câu dài hơn cảnh | Cắt câu, nới cảnh, chừa 0,3 giây trước khi cắt |
| Nói giọng lạ | Thiếu giọng mẫu, thiếu vùng miền | Thêm `audio_references`, ghi rõ giọng Nam hay Bắc |
| Nhìn thẳng ống kính | Ánh nhìn không có đích, có chữ camera gần mặt | Cho nhìn một món đồ, bỏ chữ camera |
| Thừa người, thừa đồ | Thiếu dòng đếm | `exactly ONE...`, bớt món |
| Cảnh cuối đơ | Hết việc để làm | Cho hành động kéo tới khung cuối |
| Hình giống hoạt hình | Có chữ epic, cinematic, 4k | Bỏ, tả da, vải, hạt phim |
| Đồ vật hiện ra sớm | Ảnh khung hình đã có món đó | Ghi rõ món đó thuộc cảnh nào, trước đó giấu ở đâu |
| Chữ trên biển méo | Bắt model vẽ chữ | Ghép chữ khi dựng |

## Soát bản dựng (trước cổng 3)

- [ ] Ba giây đầu, người chưa biết gì có hỏi thầm một câu không?
- [ ] Chỗ nối cảnh không giật, tiếng nền không tụt.
- [ ] Môi và lời bắt đầu, kết thúc cùng lúc.
- [ ] Chữ không che mặt, không chồng lên phụ đề, đọc kịp.
- [ ] Đo tiếng đạt, không đoạn nào câm ngoài ý muốn.
- [ ] Tên, giá, ngày giờ, đường link đúng từng chữ với nguồn.
- [ ] Hình đẹp ở màn hình điện thoại nhỏ, cầm xa một sải tay.

## Bài học từ các phim đã làm

- Bản đầu bị chê nhiều nhất khi chỉ có **cảnh đẹp đứng yên**. Người xem cần tình huống và cú lật.
- Trò chữ tiếng Việt và đồ vật mang nghĩa cho phim đáng nhớ nhất, rẻ nhất.
- Lời ngắn quá thì thiếu nội dung, dài quá thì nói vội. Muốn đủ ý thì tăng số clip.
- Giật hình hay đến từ **kéo chậm và đổi số hình mỗi giây khi dựng**, không phải từ clip.
- Clip AI đôi khi tự sinh giọng lạ nằm chồng dưới giọng chính. Nghe riêng lớp tiếng gốc trước khi trộn.
- Màn hình phần mềm nên quay thật. Vẽ minh họa thì ghi rõ là minh họa.
- Luôn xem lại số dư thật sau mỗi đợt, đừng tin con số ước tính.

Sau mỗi phim, thêm một dòng bài học vào `ket-qua.md`. Bài học dùng chung được thì đề xuất chủ cho ghi vào Bộ Não.
