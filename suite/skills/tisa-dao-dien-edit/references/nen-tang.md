# Chạy trên từng nền tảng

Lõi dựng chỉ cần **Python 3.9+, Pillow, numpy, ffmpeg**. Tách chủ thể cần thêm **onnxruntime**. Luôn chạy `python scripts/moi_truong.py` trước và tin kết quả của nó hơn bảng dưới.

## ChatGPT (đám mây)
- Cần bật **Phân tích dữ liệu / Code Interpreter** (với Custom GPT: bật "Code Interpreter & Data Analysis").
- Thư mục làm việc: `/mnt/data`. File người dùng tải lên nằm ở đó. Giải nén skill: `unzip -o /mnt/data/tisa-dao-dien-edit.zip -d /mnt/data/` → `SKILL=/mnt/data/tisa-dao-dien-edit`.
- **Thường KHÔNG có mạng** trong hộp chạy mã:
  - Không tải được link Drive → nhờ người dùng **tải video trực tiếp vào khung chat** (kéo thả). Video dài/nặng: nén zip hoặc cắt trước.
  - Thiếu thư viện → nhờ tải thêm `thu-vien-ngoai-tuyen.zip` rồi chạy `python $SKILL/scripts/moi_truong.py --cai --goi /mnt/data/thu-vien-ngoai-tuyen.zip`.
  - Không có faster-whisper → phụ đề lấy từ **file .srt xuất từ CapCut** (khuyên dùng) hoặc **lời thoại gõ sẵn** (`boc_loi.py --srt` / `--loi`).
- **Giới hạn thời gian mỗi lần chạy mã** → luôn dựng bằng `--giay-toi-da 50`, chạy lại đúng lệnh đến khi in `XONG`. Không chạy tiến trình nền.
- Giao file: in đường dẫn `/mnt/data/.../thanh-pham_1080x1920.mp4` và tạo link tải. File quá nặng không tải được → xuất thêm bản nén nhẹ (CRF 21) nhưng **giữ 1080p**.
- Không gửi được lên Google Drive của người dùng → người dùng tải về rồi tự đưa lên Drive.

## Claude.ai
- Bật "Code execution". Có mạng tới PyPI ở nhiều gói → `moi_truong.py --cai` cài được.
- Tải lên/tải về có thể giới hạn ~30 MB/file → video 30 giây 1080p thường 25–40 MB; nếu vượt, xuất CRF 20–21 (vẫn 1080p).

## Claude Code / Codex / máy cá nhân
- Có mạng, thường có ffmpeg. Có thể dùng faster-whisper để bóc lời chính xác (nghe được cả à/ừm).
- Có kết nối Google Drive (MCP) thì nhận/gửi qua Drive; chú ý giới hạn 10 MB/file của kết nối (xem `drive.md`).

## Tốc độ tham khảo (Mac M-series)
- Cắt + tăng tốc + xử lý giọng 30 giây: ~5 giây.
- Dựng: ~25–40 khung/giây khi không tách chủ thể; ~6–10 khung/giây ở đoạn tách chủ thể.
- Máy đám mây 1–2 CPU chậm hơn 3–6 lần → 30 giây video mất 3–8 phút, chia 4–8 lượt `--giay-toi-da 50`.
