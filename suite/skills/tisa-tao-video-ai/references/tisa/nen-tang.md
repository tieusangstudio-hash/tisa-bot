# Chạy ở nền tảng nào thì làm được gì

Tự nhận biết nền tảng (có chạy được lệnh `python3` không, có công cụ trình duyệt không, có công cụ tạo ảnh không) rồi nói ngắn cho học viên một lần.

| Việc | Claude Code / Codex (máy tính) | Cộng sự TISA BOT | Claude (web, app) | ChatGPT |
|---|---|---|---|---|
| Dẫn 8 chặng, kịch bản, prompt | ✅ | ✅ | ✅ | ✅ |
| Phân tích video mẫu | ✅ Gemini + đo máy | ✅ | Xem ảnh chụp; chạy được code thì dùng script | ✅ xem video nếu bản ChatGPT cho tải video; không thì ảnh chụp |
| Tạo 5 mẫu KOL | ✅ Gemini/SnapGen/Flow | ✅ SnapGen hoặc Flow | Công cụ tạo ảnh của nền tảng nếu có; không thì giao prompt | ✅ công cụ tạo ảnh của ChatGPT |
| Tạo clip | ✅ API hoặc điều khiển Chrome | ✅ SnapGen hoặc Flow qua Trình duyệt TISA | Giao gói sản xuất | Giao gói sản xuất (Sora nếu tài khoản có) |
| Giọng cố định | ✅ ElevenLabs/HeyGen/Edge | ✅ (Studio có VieNeu, ElevenLabs, HeyGen) | Hướng dẫn tự làm | Hướng dẫn tự làm |
| Dựng hoàn chỉnh | ✅ ffmpeg + Remotion | ✅ ra dự án Trình dựng | Dựng nhẹ nếu môi trường có ffmpeg; mạng thường bị chặn | Dựng nhẹ bằng phân tích dữ liệu nếu có; không thì hướng dẫn CapCut |

## Claude Code / Codex
Trọn gói. Lần đầu chạy `python3 scripts/kiem_moi_truong.py` và `scripts/tisa/tao_ai.py kiem`, in cách cài phần thiếu (`CAI-DAT.md`). Codex chạy sandbox: cần cho phép chạy lệnh ngoài sandbox để mở Chrome.

## Cộng sự TISA BOT
- **Máy chưa có Trình dựng video** (không tìm thấy công cụ `tisa_video_api`): làm trọn gói như cột Claude Code / Codex (Flow qua `flow.py` + `mo_chrome.py`, dựng bằng ffmpeg + Remotion), giao MP4 và ảnh bìa trong `07-thanh-pham/`. Các dòng dưới chỉ áp dụng khi máy có Trình dựng.
- Dùng **khóa đã dán trong TISA BOT** (Kết nối > snapgen, elevenlabs, heygen) thay cho `~/.tisa-video/khoa.env` nếu có; `tao_ai.py` tự đọc biến môi trường.
- Clip trên Flow: dùng **Trình duyệt TISA** và luồng "AI tự làm clip trên Flow" của Trình dựng, không mở Chrome riêng.
- Kho data: liên kết `~/TISABot/server/video/_kho` (không tải lại).
- Kết quả cuối phải thành **một dự án trong Trình dựng** (nền người nói ở làn Video, mỗi chữ/đồ họa một lớp, phụ đề, SFX, nhạc lớp riêng) để học viên tự sửa; gửi link `http://127.0.0.1:<cổng>/tisa-video/...` cho học viên.

## Claude trên web / app (skill tải lên)
Môi trường chạy code bị giới hạn mạng: gọi API ngoài thường không được, không điều khiển được Chrome của học viên. Làm: 8 chặng, kịch bản, prompt từng cảnh, gói sản xuất (`references/08-dieu-khien-cong-cu.md` mục 8), dựng nhẹ trên tệp học viên tải lên nếu có ffmpeg. Nói rõ một lần: "Muốn em tự tạo clip và dựng trọn gói thì dùng bản Claude Code trên máy tính hoặc cộng sự trong TISA BOT."

## ChatGPT (GPT tùy chỉnh hoặc Project)
Dùng `chatgpt/HUONG-DAN-GPT.md` của bộ cài: dán phần Hướng dẫn, tải các tệp kiến thức lên. ChatGPT tạo được ảnh 5 mẫu KOL bằng công cụ ảnh của nó. Clip: giao gói sản xuất cho Flow/Veo, hoặc Sora nếu tài khoản có. Không chạy được script trong `scripts/`.
