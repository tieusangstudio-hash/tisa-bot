# Chặng 5: Cố định một giọng cho mỗi nhân vật

Hỏi **lần đầu của mỗi nhân vật**. Đã có `giong.json` trong kho nhân vật thì dùng luôn, báo một dòng.

## 1. Vì sao phải cố định
Veo/Flow **tự đặt giọng mới cho từng clip 8–10 giây**: ghép 5 clip là nghe như 5 người khác nhau. Muốn KOL có "giọng thương hiệu" thì phải khóa giọng ở ngoài rồi lồng vào.

## 2. Tin hỏi
> Anh/chị muốn ⟨tên⟩ nói bằng giọng nào? Em sẽ giữ đúng giọng này cho mọi video sau.
> 1️⃣ ✅ **ElevenLabs**: giọng tiếng Việt tự nhiên nhất, chọn từ thư viện hoặc nhân bản giọng thật (cần khóa `ELEVENLABS_API_KEY`)
> 2️⃣ **HeyGen**: hợp nhất khi nhân vật **nói thẳng camera**; HeyGen cho ảnh nhân vật nhép môi theo giọng cố định (cần tài khoản HeyGen)
> 3️⃣ **Giọng miễn phí** (Edge, 2 giọng: nữ Hoài My, nam Nam Minh): nghe hơi "máy", hợp làm thử
> 4️⃣ **Giọng của chính anh/chị**: thu 1–2 phút giọng đọc sạch, nhân bản trên ElevenLabs hoặc HeyGen (cần chính chủ đồng ý)
> 5️⃣ Để giọng tự sinh của Veo/Flow (nhanh nhưng **giọng đổi theo từng clip**)
> Cho em thêm: giọng nam/nữ, miền (Bắc/Trung/Nam), tốc độ (✅ hơi nhanh cho TikTok).

## 3. Làm theo lựa chọn
**ElevenLabs** (`scripts/tisa/giong_elevenlabs.py`):
1. `giong_elevenlabs.py mo-hinh` (model nào đọc tiếng Việt) rồi `giong_elevenlabs.py ds` để liệt kê giọng khóa này dùng được (giọng của mình + giọng đã thêm từ thư viện). Muốn giọng thư viện mới: học viên tự thêm vào "My Voices" trên elevenlabs.io rồi chạy lại.
2. Đọc thử cùng một câu bằng 2–3 giọng hợp brief: `giong_elevenlabs.py doc --giong <voice_id> -t "Chào cả nhà, hôm nay ⟨tên⟩ review ⟨sản phẩm⟩ nè" -o nghe-thu/g1.mp3`. Gửi file cho học viên nghe, chọn.
3. Ghi `giong.json`.

**HeyGen**: nếu có kết nối HeyGen (MCP) thì dùng công cụ của nó để liệt kê giọng, tạo Photo Avatar từ ảnh neo, đọc thử; không thì hướng dẫn học viên làm trên app.heygen.com theo `references/tisa/heygen-ghi-chu.md`. Không tự bấm đồng ý quyền hình ảnh/giọng.

**Miễn phí**: `scripts/tao_giong.py` (edge-tts). Ghi `nguon: edge`.

**Giọng của chính học viên**: hướng dẫn thu (phòng yên, cách mic 15 cm, đọc tự nhiên 1–2 phút, không nhạc nền), học viên tự tải lên dịch vụ và bấm xác nhận quyền giọng. Em chỉ dùng mã giọng họ đưa lại.

## 4. `giong.json` (trong thư mục nhân vật)
```json
{
  "nguon": "elevenlabs",
  "ma_giong": "⟨voice_id⟩",
  "ten_giong": "⟨tên hiển thị⟩",
  "mien": "Nam",
  "mo_hinh": "eleven_v3",
  "toc_do": 1.05,
  "on_dinh": 0.5,
  "cau_nghe_thu": "nghe-thu/g1.mp3",
  "ghi_chu": "đọc 'TISA' thành 'Ti-sa'"
}
```
Không ghi khóa API vào tệp này.

## 5. Lồng giọng cố định vào clip (dùng ở chặng 7)
Chọn theo kiểu cảnh:
| Cảnh | Cách |
|---|---|
| Nhân vật **nói thẳng camera**, cận | ✅ **HeyGen**: ảnh/khung nhân vật + file giọng cố định → avatar nhép môi khớp. Hoặc Veo tạo clip có thoại rồi **đổi giọng** (ElevenLabs speech-to-speech: `giong_elevenlabs.py doi-giong`) giữ nguyên nhịp môi |
| Cảnh minh họa, tay, sản phẩm, nhân vật không nhép môi | Clip câm (dặn prompt "no dialogue"), giọng cố định đọc ngoài hình (`giong_elevenlabs.py doc` từng câu) |
| Nhiều nhân vật đối thoại | Flow: tạo **Nhân vật** có giọng thư viện riêng trong dự án Flow (giữ giọng trong Flow); hoặc đổi giọng từng đoạn theo người nói |

Đổi giọng: tách đúng đoạn người nói (`scripts/moc_tu.py`), đổi, rồi tắt hẳn tiếng gốc trong đoạn đó và giữ tiếng nền ngoài đoạn (`scripts/ghep_cuoi.py --giong`). Chi tiết căn mốc, lỗi hay gặp: `references/12-long-giong-ngoai.md`.
Luôn làm thử trên **1 clip** và cho học viên nghe trước khi làm cả video.
