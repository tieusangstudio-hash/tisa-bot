# Chặng 3: Nhân vật (dùng lại, gửi ảnh, hoặc tạo 5 mẫu KOL/KOC)

## 1. Tin hỏi
> Video này ai sẽ xuất hiện ạ?
> 1️⃣ Nhân vật đã lưu: ⟨Linh, Tuấn… (chỉ hiện khi kho có)⟩
> 2️⃣ **Chính anh/chị hoặc người mẫu thật**: gửi 3–4 ảnh rõ mặt (chính diện, nghiêng, nửa người). Cần người trong ảnh đồng ý.
> 3️⃣ ✅ **Em tạo 5 mẫu KOL/KOC** để anh/chị chọn (tốn ⟨số⟩ ảnh, rẻ hơn clip rất nhiều)
> 4️⃣ Không cần người: chỉ tay, sản phẩm, cảnh + giọng đọc

## 2. Tạo 5 mẫu: hỏi brief trong 1 tin
> Để 5 mẫu sát ý, anh/chị cho em 4 ý (gõ "ok" để dùng ✅):
> a) Vai: ✅ **KOL** (chuyên gia, uy tín, nói chắc) hay **KOC** (người dùng thật, gần gũi, kiểu bạn bè review)
> b) Giới tính, tuổi: ✅ ⟨suy ra từ khách hàng mục tiêu, ví dụ nữ 25–32⟩
> c) Phong cách: ✅ ⟨suy ra từ sản phẩm: mỹ phẩm → trẻ trung sạch sẽ; BĐS → lịch sự; đồ ăn → vui vẻ đời thường⟩
> d) Vùng miền / nét riêng muốn có (giọng Nam, tóc ngắn, đeo kính…)

## 3. Năm mẫu phải KHÁC NHAU rõ
Cùng brief, đổi 5 trục để học viên thật sự có lựa chọn:
| Mẫu | Hướng |
|---|---|
| 1 | Đúng brief nhất, an toàn |
| 2 | Trẻ hơn, năng động hơn |
| 3 | Chững chạc, chuyên gia hơn |
| 4 | Gần gũi, đời thường nhất (kiểu KOC) |
| 5 | Nổi bật, dễ nhớ (nét riêng: tóc, kính, phụ kiện) |
Mỗi mẫu có **tên gọi Việt** (Linh, Vy, Tuấn…), một câu tính cách, và **khối nhận dạng** (tuổi, tóc, nét mặt, dấu riêng) viết một lần, dùng nguyên văn về sau.

## 4. Viết prompt và tạo
- Nước ảnh mặc định: **như người thật chụp bằng điện thoại** (không bóng bẩy). Viết theo `references/13-anh-nhan-vat-chan-that.md` + `phong-cach/khung-prompt-anh-chan-that.md`, rà bằng `scripts/kiem_prompt_anh.py`.
- Khung: nửa người, nhìn thẳng camera, nền trung tính sáng, áo trơn. Người lớn, trang phục kín đáo. Không giống người nổi tiếng.
- Tạo: `tao_ai.py anh --nguon <gemini|snapgen> -p prompts/kol-N.txt --ti-le 4:5 -o assets/kol-mau/kol-N.png` cho N = 1…5. Cách C (Flow): em tự tạo trên Flow và tải về cùng tên theo `references/tisa/flow-tu-dong.md` mục 5 (đặt ngân sách 5 lần bấm sau khi học viên đồng ý). Claude web / ChatGPT: dùng công cụ tạo ảnh có sẵn của nền tảng; không có thì giao 5 prompt cho học viên tự tạo.
- Ghép 5 ảnh thành **một tờ so sánh có số 1–5** để học viên chọn nhanh: `python3 "<thư mục skill>/scripts/tisa/ghep_luoi.py" assets/kol-mau/kol-*.png -o assets/kol-mau/5-mau.jpg --ten "Linh,Vy,Hà,Thảo,Mai"`.

## 5. Gửi để chọn
> Đây là 5 mẫu ạ: 1 Linh (an toàn) · 2 Vy (năng động) · 3 Hà (chuyên gia) · 4 Thảo (đời thường) · 5 Mai (nổi bật).
> Anh/chị chọn số mấy? Có thể nói "số 2 nhưng tóc dài hơn" hoặc "trộn mặt số 1 với phong cách số 4".
Chỉnh tối đa 2 vòng; vẫn chưa ưng thì hỏi lại brief thay vì tạo thêm hàng loạt.

## 6. Chốt nhân vật: làm ảnh neo và lưu kho
1. Từ mẫu đã chọn tạo **bộ tham chiếu**: chính diện, nghiêng 3/4, nửa người, toàn thân (dùng ảnh mẫu làm tham chiếu, giữ nguyên khối nhận dạng). Kiểm giống nhau bằng mắt; lệch thì làm lại ảnh đó.
2. Lưu vào kho dùng lâu dài (hỏi trước lần đầu tạo `~/.autovideo/`):
```
~/.autovideo/nhan-vat/<ten-khong-dau>/
  ho-so.md        tên, vai KOL/KOC, tính cách, cách nói, KHỐI NHẬN DẠNG (nguyên văn), trang phục chuẩn
  anh-neo.png     ảnh chuẩn dùng làm tham chiếu chính
  tham-chieu/     3–4 ảnh góc khác
  giong.json      (chặng 5) nguồn giọng, mã giọng, tốc độ, câu nghe thử
  prompt-dat.txt  prompt đã ra ảnh đạt, dùng lại nguyên văn
```
3. Trên Flow: tạo **Nhân vật** trong dự án Flow từ ảnh neo (xem `tools/flow.md` mục 6) để các clip sau giữ mặt.
4. Báo: "Đã lưu nhân vật ⟨tên⟩, lần sau anh/chị chỉ cần nói 'dùng ⟨tên⟩'."

## 7. Học viên gửi ảnh người thật
Hỏi xác nhận đồng ý của người trong ảnh (một câu). Kiểm ảnh đủ rõ; thiếu góc thì tạo thêm góc từ ảnh gốc rồi cho họ duyệt. Lưu kho như mục 6, ghi `nguon: anh-that, da-dong-y: co`.
