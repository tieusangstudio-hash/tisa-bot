# 09. Giọng HeyGen đi vào Happy Wan

Happy Wan tự sinh tiếng nói. Để nguyên thì mỗi clip một giọng, sai vùng miền, có khi sai chữ. Cách làm: HeyGen đọc trước đúng câu thoại, Happy Wan nghe giọng đó rồi diễn theo. Clip nói đúng thì giữ luôn tiếng trong clip. Sai giọng, sai chữ mới đặt lại bản HeyGen lên đúng lúc miệng mở.

## Đường đi

```
Kịch bản đã duyệt
  → soan : soạn lời đọc cho từng nhân vật
  → HeyGen create_speech, mỗi nhân vật một lần, lấy mốc từng chữ
  → cat  : cắt từng câu, đo độ dài thật, gom giọng tham chiếu cho từng clip
  → nới mốc giây trong phan-canh.json nếu cảnh chật
  → media_upload giọng + ảnh, viet_prompt.py, generate_video
  → nghe clip: đạt thì giữ, chưa đạt thì khop : đặt lời HeyGen vào clip
```

## Bước 1. Chọn giọng

1. `list_voices` với `type: private` trước: giọng riêng của chủ và người đã đồng ý.
2. Thiếu thì `type: public`, `language: vi`, lọc theo `gender`, `age`. Lấy 2 đến 3 giọng cho mỗi nhân vật, gửi chủ link nghe thử kèm một câu nhận xét, đánh dấu ⭐ giọng nghiêng về.
3. Không giọng nào hợp thì `design_voice`: tả tuổi, vùng miền, chất giọng, tốc độ. Phải cho chủ nghe rồi mới dùng.
4. Nhân bản giọng người thật chỉ làm khi chính người đó đồng ý và chủ xác nhận.

**Phân vai bằng tai:** hai người trong cùng cảnh phải khác nhau ít nhất hai thứ trong ba thứ: cao thấp, tuổi, nhanh chậm. Nhắm mắt nghe mà còn lẫn thì đổi giọng.

Ghi mã vào `nhan_vat.<TÊN>.giong_id`, tốc độ vào `toc_do` (0,75 đến 1,25, thường 1,0 đến 1,1). Giọng thuộc kho HeyGen đời cũ có thể bị từ chối, chọn lại từ `list_voices`.

## Bước 2. Soạn và tạo

```bash
{{PY}} giong_clip.py soan phan-canh.json
```

Mỗi nhân vật ra một tệp `giong/<TÊN>.loi.json`. Báo chủ tổng số ký tự, có đồng ý thì gọi `create_speech_without_player` **đúng một lần cho mỗi nhân vật**, dùng nguyên khối `tham_so`. Khối đó đã bật `withTimestamps`, nhờ vậy cắt câu chính xác tới từng chữ và không tốn thêm.

- Tải tệp tiếng về `giong/<TÊN>.mp3` ngay, link có hạn.
- Ghi **nguyên kết quả trả về** vào `giong/<TÊN>.json`.
- Lỗi hoặc hết giờ thì báo chủ, không tự bấm lại: mỗi lần bấm là một lần trừ hạn mức.
- Tên hàng, chữ tiếng Anh đọc sai thì thêm vào `cach_doc`. Phụ đề vẫn viết đúng tên.
- Giọng nhân bản nhanh và giọng công khai hiểu thẻ như `[sighs]`, `[whispers]`, `[deadpan, dry humor]` ở trường `the`. Dùng thưa, mỗi phim vài chỗ.

## Bước 3. Cắt và đo

```bash
{{PY}} giong_clip.py cat phan-canh.json
```

- `giong/cau/`: từng câu. Mở nghe vài câu, nhất là câu có tên riêng.
- `giong/gui/<clip>-<TÊN>.mp3`: đúng các câu của người đó trong clip đó, cách nhau nửa giây. Đây là tệp đưa lên Happy Wan.
- Script so độ dài đọc thật với cảnh. Báo LỖI thì **nới cảnh hoặc cắt lời ngay**, lúc này chưa tốn credit nào.

Đổi một câu thoại sau bước này thì phải tạo lại giọng của nhân vật đó. Nên chốt lời trước.

**Trình chủ ở cổng 2:** gửi tệp giọng để nghe cùng với khung hình và báo giá.

## Bước 4. Đưa lên Happy Wan

Tải các tệp trong `giong/gui/` bằng `media_upload` (`audio/mpeg`), `media_confirm` với `type: audio`, ghi mã vào `prompts/media.json` theo tên tệp. `viet_prompt.py` tự gắn thành `audio_references` và viết dòng:

```
@audio1 is TIN's own voice and speaking pace, used for TIN only.
```

Câu trong ngoặc kép của prompt phải **giống từng chữ** với câu HeyGen đọc. Mỗi clip không quá ba người nói.

## Bước 5. Khớp lại sau khi có clip

Đọc `memory/` xem chủ từng dặn gì về giọng và miệng. Nghe clip trước. Ba mức, đi từ rẻ tới đắt, **mức 1 đạt thì dừng ở mức 1**:

| Mức | Khi nào | Làm |
|---|---|---|
| **1. Giữ nguyên** | Clip nói đúng chữ, đúng giọng | Không đụng vào. Miệng khớp nhất vì tiếng và hình sinh ra cùng nhau |
| **2. Đặt lời HeyGen** | Sai giọng, lơ lớ, rè, hoặc giọng khác giữa các clip | `giong_clip.py khop phan-canh.json --clip c1 --video clip/c1.mp4` |
| **3. Vẽ lại môi** | Cận mặt mà mức 2 vẫn lộ, hoặc clip nói sai hẳn câu | HeyGen `create_lipsync` với `mode: precision`, chỉ cho đoạn một người, thấy rõ mặt. Tốn credit HeyGen, hỏi chủ trước. Thử một cảnh rồi mới làm tiếp |

**Mức 2 làm gì:** so âm thanh để tìm đúng chỗ nhân vật nói câu đó, co giãn từng cụm lời trong khoảng 0,80 đến 1,30 lần, tắt tiếng gốc ở đoạn có lời, giữ tiếng động ở chỗ còn lại. Ra `dung/<clip>-khop.mp4` và bảng ĐẠT, XẤU từng câu.

Đo trên 8 clip, 36 câu của một phim thật: 35 câu vào đúng lúc miệng mở, lệch không quá 0,15 giây; 1 câu bắt đầu trễ nửa giây vì có tiếng "Ừa" đứng riêng phía trước. Vậy vẫn phải **mở xem từng câu**.

- XẤU vì *miệng dài hoặc ngắn hơn lời*: cắt sang mặt người nghe ở đoạn đó, hoặc quay lại clip.
- XẤU vì *có thể nói sai chữ*: nghe lại. Sai thật thì đổi câu cho khớp hoặc lên mức 3.
- Chỗ tắt tiếng gốc có thể hụt nền phòng. Trải thêm một lớp nền cả clip khi dựng.

**Nói với chủ cho đúng:** mức 1 và 2 là khớp gần đúng, không hứa khớp từng chữ. Nhưng câu nào nhìn thấy lệch thì phải sửa xong mới giao, không viện cớ "gần đúng".

## Không có HeyGen

- Chủ thu bằng điện thoại, phòng kín, mỗi câu cách nhau một giây. Đặt tên `giong/<TÊN>.mp3`, chạy `cat`. Không có mốc chữ thì script cắt theo khoảng lặng, **có thể cắt lệch**, nghe lại hết từng câu.
- Dịch vụ giọng khác: làm y vậy.
- Để Happy Wan tự nói: chọn một clip có giọng ưng nhất, cắt 5 đến 10 giây giọng đó làm mẫu cho các clip sau.
