# 06. Prompt Happy Wan

Máy có skill `happy-wan-director` thì đọc thêm luật chi tiết ở đó. Không có thì tệp này là đủ. Đây là khuôn đã chạy ra phim thật, tiếng Việt, có thoại khớp nhân vật.

## Thông số (xem trên Higgsfield MCP ngày 23/12/2026, đổi lúc nào không báo)

| | `happy_wan` | `happy_wan_prime` |
|---|---|---|
| Độ nét | 480p, 720p, 1080p | thêm 4k |
| Dài | 2 đến 45 giây | 2 đến 45 giây |
| Khung | auto, 21:9, 16:9, 4:3, 1:1, 3:4, 9:16 | như bên |
| Việc | tạo mới, sửa video, nối dài | như bên |

- Ảnh tham chiếu tối đa 50, thực tế dùng 3 đến 8. Video tham chiếu 10 (cộng lại 45 giây). Giọng tham chiếu 10, mỗi đoạn 2 đến 45 giây.
- **Khung đầu và khung cuối không đi chung với ảnh tham chiếu.** Phim có nhân vật thì dùng `image_references`, đưa khung storyboard vào làm `@image1`.
- Bảng giá trong `higgsfield-credit-saver` (nếu máy có) là tác giả đo ngày khác, cao hơn. Khi hai nơi lệch nhau thì chỉ tin số vừa hỏi bằng `estimate_video_cost`.
- Giá báo ngày đó cho 15 giây có tiếng: 480p 15 credit, 720p 30, 1080p 60, bản Prime 1080p 97,5. Chỉ để ước lượng. Luôn gọi `estimate_video_cost` trước khi trình chủ.

- Ngưỡng giọng tham chiếu: mỗi tệp ít nhất 2 giây. `giong_clip.py` tự đệm im lặng cho đủ.

Kiểm lại bằng `models_explore` khi lệnh báo sai tham số. Các tài liệu cũ gọi model là "Wan 4" hoặc `black_falcon`, trên MCP dùng `happy_wan`.

## Độ dài một clip

Clip 13 đến 18 giây, 4 đến 6 cảnh, cho kết quả ổn và rẻ khi phải làm lại. Clip 45 giây chỉ hợp khi không có thoại dày và chủ chấp nhận rủi ro làm lại cả đoạn.

## Thứ tự khối

Prompt viết tiếng Anh, chữ không dấu ngoài phần thoại. Thoại tiếng Việt để trong ngoặc kép. Dưới 5.000 ký tự là đẹp.

1. **Dòng đầu**: `5 shots across 15 seconds, timecodes below. Hard cuts. Every new shot changes size and angle. Horizontal 16:9.`
2. **Phong cách + truyện**: ảnh chụp thật, da có lỗ chân lông, hạt phim, 24 hình mỗi giây, ống cầu, nông. Kèm một câu `Story:`.
3. **HOOK - CRITICAL (0.0-2.6s)**: hình đập vào mắt, đúng một thứ.
4. **COUNT - CRITICAL**: đúng bao nhiêu người, bao nhiêu món. Viết `exactly ONE`.
5. **REFERENCES**: mỗi thẻ một dòng, nói rõ **lấy gì** từ ảnh đó. Mặt thì `face and hair only`, quần áo tả bằng chữ.
6. **LIGHT AND COLOUR**: nguồn sáng, tỷ lệ màu.
7. **ACTION TIMING**: từng cảnh có mốc giây liền nhau, `HARD CUT` ở giữa. Trong mỗi cảnh: hành động, rồi `NAME says in Vietnamese (cách nói): "câu thoại"`.
8. **PHYSICS**: vật rơi ra sao, vải nặng hay nhẹ, nước, khói.
9. **ACTING**: diễn nhỏ, chỉ người được nêu tên mới động môi, mỗi câu nói một lần đúng từng chữ.
10. **AUDIO**: tiếng động có mốc giây, nền phòng. Nhạc thêm khi dựng.
11. **LOCKS**: mặt, tóc, áo, đồ vật giữ nguyên tới khung cuối. Quy định về chữ trên hình.

`viet_prompt.py` tự ráp đủ mười một khối này từ `phan-canh.json`. Xem `mau/phan-canh-mau.json`.

## Các trường trong phan-canh.json

```
ten, khung, do_net, mo_hinh, vung ("Southern" | "Northern" | "Central"), phong_cach (tiếng Anh)
nhan_vat: { "TIN": { "ta": "tả mặt, tóc, tuổi", "ao": "quần áo từ cổ tới giày", "anh": "tin-mat.jpg", "giong_id": "mã giọng HeyGen", "toc_do": 1.05 } }
do_vat:   { "RICE COOKER": { "ta": "...", "anh": "noi.jpg" } }
chen: [ { "sau": "c2", "giay": 2.2, "tep": "anh-lop-that.jpg" } ]   (ảnh, clip thật, thẻ kết chèn lúc dựng, không tốn credit)
cach_doc: { "TISA BOT": "Ti Sa Bót" }   (chỉ dùng cho bản gửi HeyGen, phụ đề vẫn viết đúng tên)
clip: [ { "ma": "c1", "giay": 15, "nhan_vat": ["TIN","BA_TU"], "do_vat": [], 
          "khung_hinh": { "anh": "k1.jpg", "ta": "..." },
          "hook_thay": true,   (chỉ ghi ở clip hook B, C: tính tiền quay nhưng không tính vào độ dài phim)
          "ao": { "TIN": "đồ mặc riêng ở clip này, nếu có thay" },
          "truyen", "hook", "dem", "anh_sang", "vat_ly", "am_thanh", "chu_tren_hinh",
          "canh": [ { "tu": 0, "den": 2.6, "may": "cỡ cảnh, chỗ đặt, chuyển động", "viec": "hành động",
                      "thoai": [ { "ai": "TIN", "cach": "deadpan", "loi": "..." } ] } ] } ]
```

Tên nhân vật viết hoa, không dấu, không khoảng trắng. Câu thoại có thể thêm `"the": "[sighs]"` để HeyGen thở dài, và `"dan": true` nếu là lời dẫn ngoài hình (không đưa vào prompt). Người dẫn vẫn khai trong `nhan_vat` để có giọng, ví dụ `"DAN": { "ta": "narrator", "giong_id": "...", "toc_do": 1.0 }`, nhưng không ghi vào `nhan_vat` của clip.

Thời lượng mỗi clip là **số giây tròn**. Đổi một câu thoại thì đổi cả ở `kich-ban.md`: script so hai bên và báo LỖI khi khác lời.

`check_prompt.py` hay nhắc cảnh cuối nên là cận. Cảnh cuối cố ý soi lại hình đầu phim thì giữ, ghi vào ghi chú là cố ý.

Giọng: khi có `giong/gui/<clip>-<NV>.mp3` thì script tự dùng tệp đó làm `@audio`, đúng các câu của clip đó. Không có thì dùng trường `giong` (một tệp mẫu chung) nếu được khai.

## Những điều prompt phải tránh

- `or`, `some`, `maybe`: model chọn đại hoặc nhập nhằng. Quyết luôn.
- Câu phủ định cho hình ("no people in the background"): model hay vẽ đúng thứ bị cấm. Viết điều muốn thấy: `the street behind her is empty`. Dòng tiếng (`No narrator`) thì được.
- So sánh `like a...`: dễ bị vẽ thật.
- Tên cảm xúc trần: thay bằng việc của mắt, tay, hơi thở. Trong ngoặc cách nói thì dùng được, vì đó là giọng.
- Tên phim, tên hãng, tên người nổi tiếng.
- Hai người cùng nói trong một cảnh ngắn: tách cảnh.

## Trình tự gọi Higgsfield qua MCP

Đi đường API thì theo tệp 10, `higgsfield_api.py` làm thay các bước dưới.

1. `balance` để biết còn bao nhiêu.
2. `estimate_video_cost` với đúng `model, duration, resolution, aspect_ratio, generate_audio`. Trình chủ, chờ gật.
3. `media_upload` từng tệp (ảnh `image/jpeg`, giọng `audio/mpeg`), đẩy lên bằng lệnh PUT nhận được, `media_confirm` với `type` là `image` hoặc `audio`. Ghi `tên tệp: media_id` vào `prompts/media.json`.
4. Chạy lại `viet_prompt.py`, nó điền mã vào `prompts/<ma>.json`.
5. `generate_video` bằng đúng nội dung tệp đó. Ghi `job_id` vào `prompts/viec.json` **ngay**, để mất phiên vẫn lấy lại được.
6. `jobs_wait` cho tới khi xong. Tải clip về `clip/` liền, link có hạn.
7. Gọi `balance` lần nữa, ghi số credit thật vào `ket-qua.md`. Clip hỏng có khi được hoàn chậm.

## Bị từ chối thì sao

Thường do ảnh giống nhân vật có bản quyền, người nổi tiếng, hoặc cảnh hở, máu me. Đổi nội dung cho sạch. Không tìm cách lách bộ lọc.
