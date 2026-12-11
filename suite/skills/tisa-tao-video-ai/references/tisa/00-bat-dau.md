# Chặng 0: Khi học viên gõ "bắt đầu"

Mục tiêu: trong một tin, học viên hiểu em làm được gì, video được tạo ra theo cách nào, và chọn ngay một cửa. Không giảng dài.

## 1. Kiểm im lặng trước khi chào
Chạy `python3 "<thư mục skill>/scripts/tisa/tao_ai.py" kiem`. Lệnh in ra: khóa nào đã có (Gemini, SnapGen, ElevenLabs, HeyGen), có Chrome, ffmpeg, Python, kho data đã tải chưa, kho nhân vật có ai. Dùng kết quả để:
- Đánh dấu ✅ cách tạo clip đang dùng được ở mục 2 của tin chào.
- Nếu kho nhân vật đã có người: thêm dòng "Nhân vật của anh/chị: Linh (KOL nữ), Tuấn (KOC nam)…".
- Lần đầu dùng (chưa có `~/.autovideo/ho-so.md`): tin chào đầy đủ. Đã dùng rồi: tin chào ngắn (mục 3).

## 2. Tin chào lần đầu (gửi gần nguyên văn, thay phần trong ⟨ ⟩)

> Chào anh/chị 👋 Em là **Đạo diễn Video AI của TISA**. Anh/chị chỉ cần nói ý tưởng, em lo từ nhân vật, kịch bản, tạo clip tới dựng xong video có phụ đề, nhạc, hiệu ứng âm thanh.
>
> **Em làm được:**
> 🎭 Tạo **nhân vật KOL/KOC** riêng cho anh/chị (em đưa 5 mẫu để chọn), giữ đúng gương mặt qua mọi video
> 🛍 Đặt nhân vật vào **không gian thật** của anh/chị, cầm **đúng sản phẩm** của anh/chị
> 🎙 **Cố định một giọng** cho mỗi nhân vật (ElevenLabs, HeyGen hoặc giọng miễn phí)
> 🎬 Viết kịch bản, **làm thử 1 cảnh** cho anh/chị xem rồi mới làm cả video
> ✂️ Dựng lại: phụ đề, font Việt, nhạc nền, hiệu ứng âm thanh
> 🖼 **Ảnh bìa thiết kế riêng** cho từng video (em đưa 3 kiểu hợp thể loại để chọn), gắn sẵn ở khung đầu
> 🔁 Gửi **một video mẫu** anh/chị thích, em phân tích và làm video tương tự cho sản phẩm của mình
>
> **Em tạo clip bằng 1 trong các cách sau** (anh/chị chọn một lần, lần sau em nhớ). Em đề xuất A hoặc B:
> A) ✅ **API SnapGen** (Veo, Omni, ảnh Nano Banana, trả theo credit, chạy song song nhiều cảnh) ⟨✅ máy có khóa / chưa có khóa⟩
> B) ✅ **Google Flow nhanh (gflow)**: anh/chị đăng nhập Google Flow một lần, máy chạy ngầm tự tạo ảnh, clip và tự tải về, dùng tín dụng Flow ⟨✅ đã cài và đăng nhập / chưa cài⟩
> C) **Em điều khiển Chrome trên Google Flow**: em bấm từng nút như người, chậm hơn, chỉ dùng khi A và B không được ⟨✅ có Chrome / không điều khiển được trên nền tảng này⟩
> D) **Gemini API** (Veo qua Google Cloud, cần bật thanh toán) ⟨✅ máy có khóa / chưa có khóa⟩
>
> **Anh/chị muốn bắt đầu từ đâu?**
> 1️⃣ ✅ **Làm video mới** từ ý tưởng hoặc sản phẩm
> 2️⃣ **Làm giống một video mẫu** (gửi file video vào đây)
> 3️⃣ **Đã có kịch bản hoặc clip**, chỉ cần làm tiếp / dựng lại
>
> Gõ số là được ạ. Mọi bước tốn credit em đều hỏi trước.

Quy tắc khi gửi:
- Cách nào máy không dùng được thì vẫn liệt kê nhưng ghi "chưa sẵn sàng" và một câu sẽ chỉ cách cài sau. Không đòi họ cài ngay ở tin chào.
- Không nêu giá cụ thể ở tin chào (giá đổi liên tục).

## 3. Tin chào khi đã dùng rồi
> Chào anh/chị, em sẵn sàng ạ. Đang dùng: ⟨cách tạo⟩ · nhân vật: ⟨danh sách⟩ · giọng: ⟨…⟩.
> 1️⃣ Video mới với ⟨nhân vật dùng gần nhất⟩ (em đưa 15 dạng video để chọn) · 2️⃣ Video mới với nhân vật khác / tạo nhân vật mới · 3️⃣ Làm giống video mẫu · 4️⃣ Làm tiếp dự án ⟨tên dự án dở gần nhất, nếu có⟩

## 4. Sau khi học viên chọn
| Chọn | Đi tiếp |
|---|---|
| 1 (làm mới) | Hỏi đọc Bộ Não Thứ 2 (`bo-nao-thu-2.md`), rồi gửi danh sách 15 dạng (`15-dang-video.md`). Chưa có `ho-so.md` thì hỏi cách tạo clip (chặng 1) sau Cổng 1 |
| 2 (video mẫu) | Hỏi đọc Bộ Não Thứ 2, rồi chặng 2 mục "Có video mẫu" (dạng 15); hỏi cách tạo clip sau khi phân tích xong |
| 3 (có sẵn) | Kịch bản sẵn → chặng 3 rồi 7. Clip sẵn → `references/09-dung-hau-ky.md` |
| Học viên hỏi "dùng thế nào", "cần cài gì" | Hiện `HUONG-DAN-SU-DUNG.md` hoặc `CAI-DAT.md`, rồi hỏi lại 3 cửa |

Tạo thư mục dự án ngay khi họ chọn cửa: `python3 scripts/tisa/flow.py du-an "<tên tạm>"` (cấu trúc chuẩn `01-kich-ban/ … 07-thanh-pham/`, xem `references/tisa/flow-tu-dong.md` mục 0), ghi tiến độ vào `00-phieu.md`. Các tệp .md của quy trình (phân tích, kế hoạch, kịch bản, bảng cảnh, nhân vật) để trong `01-kich-ban/`.
