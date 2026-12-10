# Chặng 1: Chọn cách tạo ảnh và clip

Chỉ hỏi **lần đầu**. Chọn xong ghi vào `~/.autovideo/ho-so.md` dòng `cach_tao: gemini | snapgen | chrome-flow | tu-bam`. Lần sau dùng luôn, chỉ báo một dòng.

## 1. Tin hỏi
> Anh/chị muốn em tạo clip bằng cách nào?
> A) **Gemini API**: khóa miễn phí lấy ở Google AI Studio, tạo video Veo thì cần bật thanh toán trên Google Cloud. Chạy ngầm, nhanh, không cần mở trình duyệt.
> B) **SnapGen API**: nạp credit ở snapgen.ai, có Veo 3.1, Omni và ảnh Nano Banana. Hợp người đang dùng TISA BOT.
> C) **Em điều khiển Chrome trên Google Flow, làm tự động**: dùng gói Google AI (Pro/Ultra) anh/chị đang có. Em mở một cửa sổ Chrome riêng, anh/chị đăng nhập 1 lần, em tự tạo ảnh nhân vật, ảnh khung đầu, clip, tự chờ và tự tải hết về để dựng. Em chỉ bấm tạo đúng số lần anh/chị đã duyệt.
> D) **Anh/chị tự bấm**: em đưa sẵn prompt từng cảnh + hướng dẫn, anh/chị tạo xong thả clip vào thư mục là em dựng.
> ✅ Em đề xuất: ⟨cách đã có khóa/đã sẵn sàng; không có gì thì C nếu máy có Chrome, ngược lại D⟩

Có thể chọn hai cách (ví dụ ảnh bằng Gemini vì rẻ, clip bằng Flow). Ghi cả hai.

## 2. Đặt khóa API (A, B, giọng ElevenLabs, HeyGen)
Không bao giờ nhận khóa trong chat. Làm thế này:
1. Chạy `python3 "<thư mục skill>/scripts/tisa/tao_ai.py" mo-tep-khoa`. Lệnh tạo tệp `~/.tisa-video/khoa.env` (quyền chỉ chủ máy đọc) có sẵn các dòng trống và mở tệp bằng trình soạn văn bản.
2. Học viên dán khóa sau dấu `=`, lưu tệp, gõ "xong".
3. Chạy `tao_ai.py kiem` để xác nhận khóa đọc được (lệnh chỉ in 4 ký tự cuối của khóa).

Lấy khóa ở đâu (chỉ dẫn bằng lời, học viên tự làm):
| Khóa | Lấy ở | Ghi chú |
|---|---|---|
| `GEMINI_API_KEY` | aistudio.google.com → Get API key | Ảnh và phân tích video mẫu dùng hạn mức miễn phí. Veo qua API cần bật thanh toán; giá tính theo giây video, xem trang giá của Google |
| `SNAPGEN_API_KEY` | snapgen.ai → tài khoản → API | Trả bằng credit. TISA BOT đã có ô dán ở Kết nối > snapgen |
| `ELEVENLABS_API_KEY` | elevenlabs.io → Profile → API Keys | Cho giọng cố định (chặng 5) |
| `HEYGEN_API_KEY` | app.heygen.com → Settings → API | Cho avatar nói bằng giọng cố định (chặng 5) |

## 3. Lệnh tạo dùng chung (A và B)
Tất cả qua `scripts/tisa/tao_ai.py` (gõ `--help` để xem đủ):
```
tao_ai.py kiem                                   # có khóa nào, máy có gì
tao_ai.py mo-hinh gemini                         # liệt kê model Gemini/Veo khóa này dùng được
tao_ai.py so-du snapgen                          # số credit SnapGen còn lại
tao_ai.py anh  --nguon gemini|snapgen -p prompt.txt --tham-chieu a.png b.png --ti-le 9:16 -o assets/kol-1.png
tao_ai.py video --nguon gemini|snapgen -p C01.txt --khung-dau C01.png --ti-le 9:16 --dai 8 -o clips/C01-v1.mp4
```
- **Trước khi lập dự toán**: chạy `mo-hinh gemini` hoặc `so-du snapgen`. Tên model và giá đổi liên tục; không tin con số trong tài liệu.
- Lệnh `video` **tốn tiền thật**: chỉ chạy sau "OK làm" (Cổng 2), và lần đầu chỉ chạy 1 cảnh (Cổng 3).
- Lệnh tự chờ, tự tải về, in đường dẫn tệp. Bị lỗi: đọc thông báo (hết credit, khóa sai, nội dung bị chặn) và báo học viên 3 dòng: đã làm gì, kẹt ở đâu, cần gì.
- Gemini API chưa bật thanh toán: ảnh vẫn chạy, video báo lỗi quyền. Đề xuất chuyển clip sang C hoặc B.

## 4. Cách C: điều khiển Chrome trên Google Flow (tự động)
Làm đúng `references/tisa/flow-tu-dong.md`: mở Chrome riêng bằng `scripts/mo_chrome.py`, học viên đăng nhập 1 lần, rồi em tự làm bằng `scripts/tisa/flow.py` (nhìn trang, bấm, gõ prompt, đưa ảnh, bấm tạo trong ngân sách đã duyệt, chờ, tải về đúng tên). Dùng được cho cả ảnh (5 mẫu KOL, ảnh khung đầu) lẫn clip.
Trong TISA BOT: clip đi qua luồng tự làm của Studio, ảnh làm bằng công cụ Trình duyệt TISA (mục cuối của `flow-tu-dong.md`).
Gặp CAPTCHA, "hoạt động bất thường", hộp đồng ý quyền hình ảnh, hết tín dụng: **dừng và gọi học viên**, không tự bấm.

## 5. Cách D: gói sản xuất
Theo `references/08-dieu-khien-cong-cu.md` mục 8. Mỗi cảnh một tệp `goi-san-xuat/canh-NN.txt` có prompt ảnh, prompt video, ảnh khung đầu, tên tệp xuất. Học viên tạo xong thả vào `clips/`, gõ "xong" là em kiểm và dựng.

## 6. Ghi lại
`~/.autovideo/ho-so.md`:
```
cach_tao_anh: gemini
cach_tao_clip: chrome-flow
model_clip_uu_tien: ⟨tên model thấy được lúc kiểm⟩
```
