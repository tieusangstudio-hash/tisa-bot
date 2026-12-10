# 4 dạng video — câu hỏi và cách dựng

Hỏi gom **một lần**, đánh số để người dùng trả lời nhanh. Câu nào người dùng đã nói thì không hỏi lại. Có mẫu đã lưu (`presets/`) thì chỉ hỏi những gì mẫu chưa có.

## Câu hỏi chung (mọi dạng)
1. Video **dọc (TikTok/Reels)** hay **ngang (YouTube/Facebook)**?
2. **Tone màu** cho graphic và ảnh bìa? (gợi ý: Đỏ–trắng năng lượng · Vàng–đen sang · Kem–xanh rêu BĐS nhẹ · Trắng–cam TISA · hoặc mã màu/logo thương hiệu)
3. Video đăng ở đâu, mục tiêu gì? (xây kênh / bán hàng / quảng cáo)
4. Có **tên, logo, số điện thoại, lời kêu gọi** cuối video không?
5. Độ dài mong muốn? (mặc định: giữ hết nội dung, chỉ cắt thừa)

---

## Dạng 1 — Chia sẻ trước ống kính (graphic + phụ đề + nhạc)
**Hỏi thêm:** từ khóa/ý nào muốn làm nổi bật nhất? Có số liệu cần hiện chữ không?
**Dựng:** cắt gọt (nguyên tắc 1–4, 7) → hook → lịch sự kiện hình 3–5 s xoay ≥ 4 kiểu graphic → zoom nhấn → phụ đề karaoke → SFX → nhạc → kết mượt → ảnh bìa.
**Bố cục:** xen kẽ cho đỡ nhàm (xem `bo-cuc.md`): `thuong` (người full, graphic vùng trống) · `tron-goc` (nền graphic full, người trong khung tròn góc dưới — dùng khi giải thích sơ đồ/checklist/số liệu) · `nen-thay` (đổi phông sau người) · chữ khổng lồ `chu-sau-nguoi` cho câu hook. Mỗi 20–30 giây nên có ít nhất 1 đoạn `tron-goc` hoặc hiệu ứng sau người.

## Dạng 2 — Clip ghép (nhiều clip thành 1)
**Hỏi thêm:**
- Thứ tự clip: theo tên file, theo giờ quay, hay để AI sắp theo câu chuyện?
- Có lời thoại/thuyết minh không, hay chỉ nhạc + chữ?
- Mỗi cảnh cần chữ gì (tên phòng, diện tích, giá…)? Dữ kiện phải do người dùng đưa.
- Nhịp: nhanh theo beat nhạc hay chậm sang trọng?
**Công cụ:** `python SKILL/scripts/ghep_clip.py --goi-y clip.mp4` gợi ý đoạn A–B ổn định, nét nhất (vẫn phải xem ảnh khung); viết `ds-clip.json` rồi `ghep_clip.py --du-an DU_AN --ds DU_AN/ds-clip.json` → `nguon/ghep.mp4` (+ mốc từng clip) làm video gốc cho `ke-hoach.json`. Không có lời thì đặt `"phu_de": {"bat": false}` và nhạc to hơn (`"muc": -6`).
**Dựng:** xem từng clip, chọn A–B đẹp nhất (nguyên tắc 12), loại đoạn rung/hụt nét → sắp theo mạch mở–thân–kết → cắt theo phách nhạc (đo beat) → chuyển cảnh nhẹ (hòa tan 5 khung, whip, zoom match), không lạm dụng → chữ + SFX → kết slowmotion.
**Mỗi cảnh:** 1,5–3 s (nhịp nhanh) hoặc 3–5 s (sang trọng); cảnh đẹp nhất để ở hook và trước kết.

## Dạng 3 — Chia sẻ có chèn B-roll
**3a. Người dùng gửi B-roll:** hỏi B-roll nào gắn với câu nào (hoặc để AI tự khớp theo lời); xem từng clip, chọn A–B.
**3b. AI tự tìm:** hỏi phong cách hình (thật/đời thường, sang trọng, hoạt hình, tư liệu) và chủ đề cấm. Tìm theo từ khóa trong lời thoại, ưu tiên kho nền trong bộ não → Pexels/Pixabay/Mixkit. Liệt kê nguồn từng clip trong bảng ý tưởng. Không có hình hợp → nói rõ, đề xuất graphic thay thế.
**Dựng:** như dạng 1 + B-roll đúng câu nói, xen 3 kiểu: `the` (thẻ, tự né mặt) · `full` · `sau-nguoi` (B-roll thay phông, người đứng trước — đẹp mắt nhất) (nói tới đâu hình tới đó), mỗi B-roll ≥ 2 s, xen kẽ full / thẻ nổi / PIP (nguyên tắc 13–15). B-roll ngang trong video dọc → thẻ ngang bo góc ở vùng trống.

## Dạng 4 — Theo nhu cầu riêng
Mời người dùng mô tả, rồi hỏi tối đa 6–8 câu theo các trục sau (chỉ hỏi trục còn mơ hồ):
1. **Có video mẫu tham khảo không?** (link/ảnh chụp — cách nhanh nhất để hiểu ý). Có → phân tích mẫu: nhịp, bố cục, font, màu, SFX, chuyển cảnh.
2. Người xem là ai, xem xong cần làm gì?
3. Phong cách: năng lượng / sang trọng / hài / cảm xúc / chuyên gia?
4. Giữ gì và bỏ gì trong clip gốc?
5. Thành phần muốn có: phụ đề, graphic, B-roll, nhạc, ảnh bìa, logo, CTA — cái nào có, cái nào không?
6. Thời lượng, khung hình, nền tảng.
Tóm lại yêu cầu thành 5–7 gạch đầu dòng, hỏi "Em hiểu đúng chưa ạ?" → đúng rồi mới sang bước 2.
