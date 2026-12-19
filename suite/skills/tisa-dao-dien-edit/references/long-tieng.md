# Lồng tiếng

Dùng cho dạng E: có kịch bản và có hình (clip, ảnh, quay màn hình), hoặc video có giọng chưa ổn.
Công cụ: `scripts/long_tieng.py`. Bộ chính là **VieNeu-TTS** (Apache-2.0, dùng thương mại được, chạy CPU).

## Luật
1. **Chỉ nhân bản giọng của chính người dùng**, hoặc người đã đồng ý. Không rõ là giọng ai thì hỏi trước. Không nhân bản giọng người nổi tiếng.
2. **Không đổi nội dung đã duyệt.** Chỉ được ngắt câu, thêm thẻ cảm xúc khi người dùng đồng ý, và sửa cách đọc bằng `--doc-la` (phụ đề vẫn giữ chữ gốc).
3. **Không hứa giống 100%.** Nói: "giống khoảng 8-9 phần, anh/chị nghe thử rồi chọn".
4. Lồng tiếng lên cảnh người đang nói thì **môi không khớp**. Dùng hình không thấy rõ miệng: B-roll, màn hình, ảnh, nền graphic, người trong khung tròn nhỏ.
5. Báo rõ bộ đang dùng. edge-tts là dịch vụ của Microsoft, chỉ để dự phòng, không nhân bản được giọng.

## Quy trình
**Bước 1. Hỏi 2 câu** (gộp vào bảng câu hỏi, có lựa chọn ✅):
- Giọng: A ✅ giọng của anh/chị (em nhân bản từ video) · B chọn giọng mẫu (em gửi tệp nghe thử) · C nghe cả hai rồi chọn
- Tốc độ đọc: A 1.0 (nhân bản: ✅, giữ nhịp thật) · B 1.1 (giọng mẫu: ✅) · C 1.15 nhanh

**Bước 2. Lấy mẫu giọng** (A, C). Cần 6-12 giây nói rõ, không nhạc.
```
python SKILL/scripts/long_tieng.py mau-giong --vao DU_AN/nguon/goc.mp4 --du-an DU_AN
```
Tự chọn đoạn sạch nhất, in lời của đoạn đó. Có cảnh báo nhạc/ồn thì chọn đoạn khác (`--tu 12 --den 22`) hoặc xin người dùng ghi âm 10 giây ở phòng yên tĩnh.

**Bước 3. Nghe thử, chọn giọng.**
```
python SKILL/scripts/long_tieng.py nghe-thu --du-an DU_AN --cau "Câu đầu của kịch bản"
```
Mặc định: giọng nhân bản (nếu có `giong-goc.wav`) + 8 giọng mẫu (4 nữ miền Nam, 2 nam miền Nam, 1 nữ, 1 nam miền Bắc). Muốn khác: `--giong my-duyen,thai-son` hoặc `--tat-ca`. Danh sách: `danh-sach`.
Gửi `DU_AN/long-tieng/nghe-thu.mp3` (trước mỗi giọng có đọc "Giọng số …") kèm bảng số → tên. Hỏi: "Anh/chị chọn giọng số mấy?"

**Bước 4. Đọc kịch bản đã duyệt.** Mỗi câu một dòng, dòng trống giữa hai đoạn.
```
python SKILL/scripts/long_tieng.py doc --du-an DU_AN --kich-ban DU_AN/kich-ban.txt --giong nhan-ban --toc 1.0 \
    --video-nen DU_AN/nguon/goc.mp4
```
Ra: `long-tieng/giong-doc.wav` (-14 LUFS), `loi.json` mới cho phụ đề (bản cũ cất ở `long-tieng/loi-goc.json`), `nguon/long-tieng.mp4` (hình nền cắt hoặc lặp cho đủ dài + tiếng mới). Gửi `giong-doc.wav` cho người dùng nghe cùng bản đề xuất.

**Bước 5. Dựng** như dạng A/D, kế hoạch ghi: `"nguon": "nguon/long-tieng.mp4"`, `"loi": "loi.json"`, `"toc_do": 1.0` (đã tăng tốc ở bước 4, không tăng lần nữa).

## Đọc hay hơn
- Viết câu ngắn như nói chuyện. Thêm `[cười]`, `[thở dài]`, `[hắng giọng]` vào kịch bản và dùng `--cam-xuc`.
- Tên riêng, tiếng Anh đọc sai: `--doc-la "TISA BOT=Ti sa bót;AI=ây ai"`.
- Mốc chữ trong `loi.json` là ước lượng (lệch khoảng 0,1 giây). Cần khớp hơn: `boc_loi.py --vao DU_AN/long-tieng/giong-doc.wav --ra DU_AN/loi.json --cach whisper`.
- Sửa một câu: sửa trong kịch bản rồi chạy lại đúng lệnh. Chỉ câu đó đọc lại.

## Máy đám mây (ChatGPT)
- Lượt đầu: `long_tieng.py cai --giay-toi-da 50`. Cài chạy ngầm (gói ~250 MB, mô hình ~640 MB). Gọi lại đến khi in **SẴN SÀNG**.
- Mạng chậm: `cai --ban turbo-int8` (~330 MB) và thêm `--ban turbo-int8` vào mọi lệnh sau.
- Mọi lệnh thêm `--giay-toi-da 50`. In **CHƯA XONG** thì chạy lại đúng lệnh đó. Phần đã đọc được giữ lại.
- Không cài được VieNeu: `nghe-thu` tự dùng 2 giọng edge-tts; `doc` thêm `--du-phong`. Nhân bản giọng không có dự phòng, làm trên máy Mac có TISA BOT.

## Kết quả đo (19/12/2026, Mac M4 Pro, CPU)
| Việc | Thời gian |
|---|---|
| Cài gói tối giản (pip) | 8-13 s |
| Nạp mô hình | 1,4 s (đã đủ mô hình) đến 7 s |
| Đọc 1 câu ~7 s tiếng | 0,7-1,2 s (giọng nhân bản: câu đầu thêm ~1,8 s) |
| nghe-thu 9 giọng, có đọc số | 19 s cả lệnh |
| doc 4 câu + ghép video | 9 s |

Chất lượng: whisper nghe đúng câu mẫu ở cả 9 giọng. Giọng nhân bản giống giọng gốc 0,87 (giọng mẫu 0,22-0,50, đo bằng bộ mã hoá giọng của VieNeu). edge-tts hay ngắt kết nối (khoảng 1/3 lần gọi), đã tự thử lại.
Máy đám mây ước chậm hơn 3-6 lần: nghe thử 1-2 phút, kịch bản 60 giây cần 2-6 lượt `--giay-toi-da 50`.
