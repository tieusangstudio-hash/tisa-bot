# Nhiều clip ghép theo nhạc

Dùng khi người dùng gửi nhiều clip ngắn (thường 20–30 clip, không lời): quán, sản phẩm, sự kiện, nhà mẫu, du lịch…
Máy tự xem từng clip, chọn đoạn đẹp. AI xếp mạch. Máy cắt đúng phách nhạc, kết chậm + tối dần.
Công cụ: `scripts/ghep_clip.py` (xem / theo-nhac / kiem-nhip), `scripts/nhac.py` (kho 94 bài CC0), `scripts/nhip_nhac.py` (đo phách).

## Bước 1. Nhận clip, xem ngay
Chép mọi clip vào `DU_AN/nguon/clip/` (mp4, mov, m4v). Chạy luôn, chưa cần hỏi:
```bash
python SKILL/scripts/ghep_clip.py xem --thu-muc DU_AN/nguon/clip --du-an DU_AN
```
- Ra `DU_AN/clip-luoi.jpg` (30 clip mỗi ảnh). **Mở ảnh xem nội dung từng clip.** Ô có số `#NN`, giây, dọc/ngang, đoạn A–B, cảnh báo.
- `DU_AN/clip-xem.json`: mỗi clip có `a`, `b` (đoạn đẹp nhất), `diem` 0–10 (so trong bộ), `canh_bao`: rung, mờ, tối, rất sáng, rất ngắn, có cắt bên trong, có lời nói.
- Ảnh từng clip to hơn: `DU_AN/clip-xem/NN.jpg`.
- "có lời nói" chỉ là ƯỚC LƯỢNG theo âm lượng. Clip có người nói vào máy: hỏi người dùng có cần giữ lời không.

## Bước 2. Đề xuất (một tin, chờ DUYỆT)
Gửi người dùng:
1. **Em thấy gì** (2–3 dòng): bao nhiêu clip, chủ đề, clip đẹp nhất, clip nên bỏ (rung, mờ, trùng cảnh).
2. **Ý tưởng** 1 câu + **mạch mở – thân – kết**:
   - Mở (hook): clip đẹp nhất, có chuyển động hoặc chi tiết lạ.
   - Thân: đi từ toàn cảnh → cận cảnh → chi tiết → con người. Xen dọc/ngang, xa/gần. Không để 2 cảnh giống nhau đứng liền nhau.
   - Kết: clip vững, đẹp, ít rung (sẽ làm chậm + tối dần). Đặt clip đẹp thứ hai ngay trước kết.
   - Bảng thứ tự: số clip `#NN` → vai trò → chữ trên cảnh (nếu có, dữ kiện do người dùng đưa).
3. **Nhạc: 3 bài gợi ý** theo nhóm/tâm trạng, kèm tệp nghe thử:
   ```bash
   python SKILL/scripts/nhac.py goi-y --nhom san-pham --do-dai 30 --so 3
   python SKILL/scripts/nhac.py nghe-thu --ten bai1.mp3,bai2.mp3,bai3.mp3 --ra DU_AN/nhac-thu.mp3
   ```
   Nhóm: vlog, kien-thuc, sang-trong, san-pham, soi-dong, cam-xuc, chill. Người dùng gửi nhạc riêng thì dùng nhạc đó (nhắc quyền sử dụng).
4. **Câu hỏi** (gợi ý sẵn A/B/C, ✅ là em khuyên):
   - Độ dài: A ✅ 30 giây · B 15 giây · C 45–60 giây
   - Nhịp cắt: A ✅ vừa (~2,4 s/cảnh) · B nhanh (~1,7 s) · C chậm sang (~3,6 s)
   - Khung: A ✅ dọc 9:16 · B ngang 16:9
   - Lồng tiếng: A ✅ không, chỉ nhạc + chữ · B có (giọng của anh/chị hoặc giọng mẫu, xem phần Lồng tiếng)
   - Nếu có lồng tiếng: tốc độ đọc A ✅ 1.0 · B 1.1 · C 1.15
   - Tiếng gốc của clip: A ✅ bỏ · B giữ nhỏ dưới nhạc
5. Hỏi "Anh/chị DUYỆT để em dựng nhé?"

## Bước 3. Viết `DU_AN/ds-clip.json`
Chép `ds_nhap` trong `clip-xem.json`, xếp lại theo mạch, bỏ clip loại:
```json
[{"file": "nguon/clip/IMG_12.mp4"},
 {"file": "nguon/clip/IMG_3.mov", "a": 1.2, "b": 4.0},
 {"file": "nguon/clip/IMG_9.mp4", "x": 0.3},
 {"file": "nguon/clip/IMG_20.mp4", "chuyen": "mo"}]
```
- Không ghi `a`, `b`: máy lấy cả clip, ưu tiên quanh đoạn đẹp. Ghi `a`, `b`: giữ đúng đoạn đó.
- `x`, `y` (0–1): chỗ cắt khung khi clip ngang vào video dọc (0 = mép trái, 0.5 = giữa). Xem ảnh, đừng cắt mất chủ thể.
- `chuyen`: `cat` (cắt thẳng) hoặc `mo` (hòa tan). Mặc định máy tự chọn: cắt thẳng, thỉnh thoảng hòa tan ở đầu câu nhạc và vào cảnh kết.
- `phach`: số phách riêng cho cảnh này. `toc`: 0.5 = chậm một nửa (đẹp nhất với clip 60 khung/giây).

## Bước 4. Ghép theo nhạc
```bash
python SKILL/scripts/ghep_clip.py theo-nhac --du-an DU_AN --ds DU_AN/ds-clip.json --nhac 41-san-pham-energizing.mp3 --do-dai 30
python SKILL/scripts/ghep_clip.py kiem-nhip --du-an DU_AN
```
- Ra `DU_AN/nguon/ghep-nhac.mp4` (đã có nhạc) + `DU_AN/nguon/ghep-moc.json` (mốc từng cảnh, danh sách phách, phách mạnh).
- Mỗi cảnh = số phách chẵn (2/4/8 theo `--nhip` hoặc `--moi-canh`). Cảnh mở và kết dài gấp đôi. Clip ngắn hơn cảnh: lấy hết, làm chậm nhẹ ≤ 15% để chạm phách. Tổng tròn ô nhịp để kết đúng phách mạnh.
- Nhiều clip quá cho `--do-dai`: máy bỏ clip giữa có điểm thấp nhất, in tên ("Bỏ bớt"). Báo người dùng.
- Kết: cảnh cuối chậm 0.7x (`--cham-cuoi`), tối dần 1,5 s và nhạc nhỏ dần cùng lúc (`--toi-dan`).
- Tuỳ chọn khác: `--khung ngang` · `--nhac-tu soi` (bắt đầu ở đoạn sôi động nhất bài) hoặc `--nhac-tu 45` · `--chuyen cat|mo` · `--giu-tieng-goc -20` (giữ tiếng gốc, thấp hơn nhạc 20 dB) · `--muc-nhac -14` (LUFS).
- `kiem-nhip` dò điểm cắt thật trong hình và đo lại phách từ tiếng của chính video. Đạt: thấy đủ điểm cắt, lệch trung bình < 20 ms (1 khung = 33 ms).
- Hộp chạy mã ChatGPT (giới hạn thời gian): thêm `--giay-toi-da 50` cho `xem` và `theo-nhac`. In "ĐANG DỞ" thì chạy lại ĐÚNG lệnh đó đến khi in "XONG". Muốn nhanh hơn: `--khong-noi-khung` (cảnh chậm không nội suy khung).

## Bước 5. Thêm chữ, graphic, SFX bằng `dung.py`
Lấy khối `goi_y_ke_hoach` trong `ghep-moc.json` làm khung `ke-hoach.json`, thêm `phong_cach`, `do_hoa`, `sfx_them`:
```json
{"nguon": "nguon/ghep-nhac.mp4", "khung": "doc", "toc_do": 1.0, "bo": [],
 "giong": {"loc_on": "tat", "lufs": -14}, "nhac": null, "phu_de": {"bat": false},
 "ket": {"slowmo": 0, "duoi": 0}, "phong_cach": "tisa-edit-01",
 "do_hoa": [{"mau": "tieu-de", "tu": 0.2, "den": 3.2, "vi_tri": "tren", "noi_dung": {"dong1": "...", "dong2": "..."}}]}
```
Bắt buộc giữ:
- `"nhac": null` — nhạc đã nằm sẵn trong video. Bỏ trống khóa này thì dung.py chồng thêm nhạc mặc định.
- `"toc_do": 1.0`, `"bo": []` — tăng tốc hoặc cắt bớt sẽ làm lệch phách.
- `"ket": {"slowmo": 0, "duoi": 0}` — đã có kết chậm + tối dần.
- `"phu_de": {"bat": false}` khi không có lời.
Mốc graphic/SFX: dùng `canh[].tu` (đầu từng cảnh) và `phach_manh` trong `ghep-moc.json`, để chữ hiện đúng nhịp. Chữ không che chủ thể (xem `clip-xem/NN.jpg`).
Đã thử: qua dung.py vẫn khớp phách (lệch TB ~5 ms), độ lớn và đoạn tối dần giữ nguyên. dung.py có lọc trầm 75 Hz nên bass nhạc nhẹ đi chút ít.

## Lồng tiếng (nếu có)
Xem [lồng tiếng](long-tieng.md) và `scripts/long_tieng.py` (VieNeu: nhân bản giọng người dùng hoặc chọn giọng mẫu, nghe thử nhiều giọng rồi chọn).
Thứ tự gợi ý (chưa chạy thử trọn với long_tieng.py):
1. Đọc kịch bản trước → biết số giây giọng đọc.
2. `theo-nhac --do-dai <giây giọng + 2>` để hình dài vừa giọng.
3. Đặt giọng lên `nguon/ghep-nhac.mp4` sao cho KHÔNG lặp hay cắt hình.
4. Trong `ke-hoach.json` đổi `"nhac": null` thành khối `neu_long_tieng.nhac` trong `ghep-moc.json` (cùng bài, `bat_dau` = phách mạnh đã dùng): dung.py chơi lại nhạc khớp điểm cắt (đã thử: lệch 0 ms) và tự hạ nhạc khi có giọng. Bật lại phụ đề.

## Bước 6. Bìa
Theo [bìa](bia.md): chọn khung đẹp nhất từ `clip-xem/NN.jpg` hoặc từ video, làm bìa bằng `bia_ai.py` + `bia.py`.

## Báo trung thực
- AI không nghe được: nhắc người dùng nghe lại nhạc và điểm cắt.
- Phách do máy đo. Bài có phách không rõ (độ rõ < 1,3, máy báo) thì cắt theo lưới nhịp, nên chọn bài có trống.
- bpm trong kho có khi lệch (vd ghi 152, đo được 114): máy tự chọn lưới khớp tiếng gõ hơn, in bpm thật trong kết quả.
- "Có lời nói" là ước lượng. Rung/mờ đo trên khung nhỏ; quay màn hình (chữ cuộn) dễ bị báo "rung" nhầm.
