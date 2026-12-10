# Video gốc tạo bằng HeyGen

Dùng khi người dùng chọn **"Video gốc: tạo bằng HeyGen"**. HeyGen tốn credit nên **duyệt kịch bản và cấu hình TRƯỚC khi tạo**. Để nhanh, đề xuất gộp **một lần duyệt**: kịch bản đọc + cấu hình HeyGen + cách dựng (graphic gắn theo câu, không theo giây). Video HeyGen về thì dựng luôn, chỉ hỏi lại khi lời đọc lệch kịch bản.

> Thông tin dưới đây em đối chiếu tài liệu chính thức của HeyGen ngày **09/12/2026**. HeyGen đổi nhanh: trước khi bấm tạo, nhìn lại màn hình HeyGen. Tên nút có thể khác chút; giá credit **không ghi ở đây**, xem trong tài khoản.

---

## 1. Hỏi gom một lần (mỗi câu có sẵn đề xuất, người dùng chỉ cần gõ số)

> Anh/chị trả lời giúp em 6 ý (gõ "mặc định" là em dùng phần ✅):
>
> **1. Avatar dùng ai?**
> a) ✅ **Digital Twin của chính anh/chị** (bản sao từ video quay thật, giống nhất) · b) **Photo Avatar** từ 1 tấm ảnh · c) Avatar có sẵn của HeyGen. Gửi tên avatar (look) hoặc ảnh chụp màn hình.
>
> **2. Kịch bản:** a) Anh/chị có sẵn, dán vào đây · b) ✅ Em viết từ ý chính anh/chị đưa (30–60 giây, câu ngắn, dễ đọc)
>
> **3. Giọng đọc:**
> a) ✅ **Giọng nhân bản của chính anh/chị** (đi cùng Digital Twin là tự nhiên nhất)
> b) Giọng tiếng Việt có sẵn trên HeyGen: **Lan** (nữ, ấm, thân thiện) · **Trang** (nữ, tươi sáng) · **Minh** (nam, tươi, năng lượng) · **Quang** (nam, trầm, chắc)
> c) **Tự gửi file giọng đọc** (ghi âm, hoặc giọng AI khác). HeyGen chỉ nhép môi theo file, giữ nguyên giọng.
>
> **4. Tốc độ nói:** ✅ 1.05 (video ngắn TikTok/Reels) · 1.0 (giải thích kỹ) · 0.95 (BĐS, sang trọng)
>
> **5. Phiên bản avatar:** ✅ em chọn theo loại avatar (bảng ở mục 2), hoặc anh/chị chỉ định
>
> **6. Khung hình:** ✅ dọc 9:16, 1080p, **tắt phụ đề của HeyGen** (bộ dựng tự làm phụ đề đẹp hơn)

## 2. Chọn phiên bản avatar ("v3 hay v6")
HeyGen hiện có 4 đời avatar. "V3" là **Avatar III**, "V6" là **Avatar 6**.

| Đời | Hợp nhất với | Điểm mạnh | Lưu ý |
|---|---|---|---|
| **Avatar 6** (mới nhất, ra 17/11/2026) | Digital Twin, người thật | Cử chỉ tự theo nội dung kịch bản, chuyển động tự nhiên nhất, xuất tới **2K**, có bản **Turbo** dựng nhanh hơn | Phải chọn rõ; không phải avatar nào cũng hỗ trợ. Có nút giảm cử chỉ (`less`) cho video nghiêm túc |
| **Avatar V** | Digital Twin, người thật | Ổn định, chất lượng cao; thêm được mô tả cử chỉ | Không dùng cho Photo Avatar và một số avatar có sẵn đời cũ |
| **Avatar IV** | Photo Avatar, nhân vật ảo/hoạt hình | Chỉnh được độ biểu cảm (thấp/vừa/cao); là đời mặc định khi gọi API không ghi | Người thật thì kém tự nhiên hơn V và 6 |
| **Avatar III** | Tiết kiệm, video đơn giản | Rẻ hơn; Digital Twin đời III xuất được 4K | Ít cử chỉ, nhìn "đứng" hơn |

**Em đề xuất mặc định:**
- Digital Twin hoặc người thật: **Avatar 6**. Avatar không hỗ trợ đời 6 thì dùng **Avatar V**.
- Photo Avatar (từ ảnh): **Avatar IV**, độ biểu cảm vừa.
- Cần rẻ, làm số lượng nhiều: **Avatar III**.
- Video bán hàng, chia sẻ năng lượng: để cử chỉ mặc định. Video tư vấn tài chính, pháp lý: chọn cử chỉ **ít** (`less`).

## 3. Giọng và cảm xúc
- HeyGen đọc được tiếng Việt bằng nhiều bộ giọng: HeyGen Voice, ElevenLabs (v3, v4, Turbo v2.5), Fish, Cartesia. Giọng nhân bản: quay giọng sạch, không nhạc nền.
- **Tốc độ** chỉnh được từ **0.5 đến 1.5** (mặc định 1.0). Trên 1.15 dễ nghe vội, dưới 0.9 dễ nghe kéo.
- ⚠️ **Đã chỉnh tốc độ trong HeyGen thì bộ dựng KHÔNG tăng tốc thêm** (bỏ qua nguyên tắc 7), tránh tăng 2 lần nghe như máy.
- Muốn giọng có cảm xúc: viết câu ngắn như nói chuyện, dùng dấu chấm, phẩy, chấm hỏi, chấm than để ngắt hơi. ElevenLabs v3/v4 và HeyGen Voice có thanh chỉnh độ biểu cảm/ổn định: biểu cảm cao hơn thì tự nhiên hơn nhưng dễ lệch tông.
- Giọng phẳng thì avatar cũng đứng im. Muốn avatar sinh động, giọng phải có lên xuống.
- Tên riêng, tên thương hiệu đọc sai: viết phiên âm trong kịch bản (vd "Ti-sa bót"), hoặc dùng bảng thuật ngữ (Brand Glossary) của HeyGen.
- Tự gửi file giọng (mục 3c): HeyGen dùng nguyên file, mọi chỉnh tốc độ/giọng của HeyGen bị bỏ qua.

## 4. Cấu hình xuất để bộ dựng làm đẹp được
- **Khung 9:16, 1080p** (Avatar 6 có 2K nếu cần nét hơn).
- **Tắt phụ đề cháy** trên video. Nếu có tùy chọn xuất **file phụ đề .srt** thì xin luôn: bộ dựng dùng `boc_loi.py --srt` cho phụ đề đúng từng chữ.
- **Nền:** nền trơn sạch là đủ. Avatar hỗ trợ tách nền thì xuất **nền trong suốt (WebM)**: bộ dựng thay phông, đặt chữ khổng lồ sau người mà không cần tách chủ thể, đẹp và nhanh hơn.
- Một video avatar một cảnh dài tối đa **30 phút**. Video ngắn thì không lo.

## 5. Hai cách làm

### Cách 1: Học viên tự làm trên web HeyGen (ai cũng làm được)
1. Vào HeyGen → **Create video** → chọn **Avatar video**.
2. Chọn avatar (của bạn hoặc có sẵn) → chọn khung **9:16 (Portrait)**.
3. Dán kịch bản đã duyệt.
4. Chọn giọng → mở phần chỉnh giọng (Voice settings) → đặt **tốc độ** theo câu 4.
5. Chọn đời avatar (Avatar 6 / V / IV / III) theo bảng mục 2.
6. Tắt phụ đề (captions) → bấm tạo → chờ xong → **tải MP4 1080p** (và file .srt nếu có).
7. Gửi video cho AI (kéo thả vào khung chat hoặc link Drive) → AI dựng theo bản đề xuất đã duyệt.

### Cách 2: AI tạo giúp qua kết nối HeyGen (máy có cài kết nối HeyGen/MCP hoặc khóa API)
- **Chỉ dùng API v3** (`POST /v3/videos`). API v1/v2 đã ngừng hỗ trợ từ 31/10/2026.
- Thông số chính: `engine: {"type": "heygen-avatar-6" | "avatar_v" | "avatar_iv" | "avatar_iii"}` · `aspect_ratio: "9:16"` · `resolution: "1080p"` (hoặc `"2k"` với Avatar 6) · `voice_settings.speed` · `caption: {"file_format": "srt"}` · `output_format: "webm"` khi cần nền trong suốt.
- Trước khi gọi: kiểm avatar hỗ trợ đời nào (`supported_api_engines` của look). Đời không hỗ trợ sẽ bị từ chối.
- **Luôn báo người dùng số phút sẽ tạo và chờ họ đồng ý** trước khi bấm tạo. Không tạo lại lần 2 khi chưa hỏi.

#### Script `scripts/heygen_v3.py`
Khóa trong biến môi trường `HEYGEN_API_KEY` (HeyGen → Settings → API). Thiếu khóa, script in cách lấy khóa và không gọi gì. Chỉ lệnh `tao` có `--dong-y` mới tốn credit.
```bash
python SKILL/scripts/heygen_v3.py --thu                       # thử khóa: liệt kê avatar + giọng, không tốn credit
python SKILL/scripts/heygen_v3.py avatar --cua-toi            # lấy id của look (Digital Twin, Photo Avatar)
python SKILL/scripts/heygen_v3.py giong --tieng vi            # giọng tiếng Việt có sẵn · --cua-toi: giọng nhân bản
# Bước 3 (đề xuất): chỉ in cấu hình + số phút dự kiến, KHÔNG tạo
python SKILL/scripts/heygen_v3.py tao --avatar LOOK_ID --giong VOICE_ID --tep-kich-ban DU_AN/kich-ban.txt --toc-do 1.05 --khung doc
# Sau khi người dùng gõ DUYỆT: tạo, chờ xong, tải MP4 + .srt về DU_AN/nguon
python SKILL/scripts/heygen_v3.py tao --avatar LOOK_ID --giong VOICE_ID --tep-kich-ban DU_AN/kich-ban.txt --toc-do 1.05 --khung doc --ra DU_AN/nguon --dong-y
python SKILL/scripts/heygen_v3.py tai --video-id VIDEO_ID --ra DU_AN/nguon     # mất kết nối giữa chừng thì tải lại bằng lệnh này
```
- Không ghi `--doi`: script đọc `supported_api_engines` của look và tự chọn đời tốt nhất (6 → V → IV → III; Photo Avatar ưu tiên IV). Ghi `--doi 6|6-turbo|v|iv|iii` thì script kiểm trước, không hỗ trợ là dừng.
- Mặc định 1080p, mp4, phụ đề **rời** `.srt` (không cháy chữ). `--nen-trong` xuất webm nền trong suốt; `--cu-chi "..."` mô tả cử chỉ (chỉ Avatar 6 và V); `--do-phan-giai 2k` chỉ Avatar 6.
- Video về: `heygen-<id>.mp4` + `heygen-<id>.srt` → `boc_loi.py --srt` để có lời đúng từng chữ, rồi dựng theo đề xuất đã duyệt.
- Link tải của HeyGen có hạn: script tải ngay khi xong. Hết hạn thì chạy lại `tai` để lấy link mới.

## 6. Tạo Digital Twin lần đầu (nếu học viên chưa có)
- Quay **một đoạn liền ≥ 1 phút**, không cắt; tối thiểu 1080p; máy đứng yên (chân máy); mặt rõ suốt clip; ánh sáng đều; tiếng sạch.
- Nói có cảm xúc, tay cử chỉ tự nhiên. Không đi lại, không có người/vật chuyển động phía sau, tránh logo hoặc hoa văn lớn trên áo.
- HeyGen yêu cầu **video xác nhận đồng ý** của chính người trong avatar (đọc mã HeyGen đưa). Không làm avatar của người khác khi chưa có sự đồng ý của họ.
- Nên làm **giọng nhân bản cùng lúc** để avatar và giọng khớp nhau.

## Lỗi hay gặp
| Hiện tượng | Cách xử lý |
|---|---|
| Avatar đứng im, cứng | Giọng quá phẳng: đổi giọng có cảm xúc, tăng độ biểu cảm, viết lại câu ngắn hơn |
| Mỗi video một giọng khác | Luôn dùng cùng một giọng (voice ID) đã lưu trong hồ sơ |
| Đọc sai tên riêng, số | Viết phiên âm / số bằng chữ trong kịch bản; dùng Brand Glossary |
| Video về bị mờ | Kiểm lại đã chọn 1080p (gói miễn phí có thể giới hạn 720p) |
| Không chọn được Avatar 6/V | Avatar đó chưa hỗ trợ, hoặc gói tài khoản chưa có; dùng đời thấp hơn |

**Lưu lại sau lần đầu** (vào `presets/` hoặc hồ sơ thương hiệu): avatar, giọng, tốc độ, đời avatar, nền. Lần sau không hỏi lại.

*Nguồn đối chiếu (09/12/2026): tài liệu HeyGen cho nhà phát triển (Voice in avatar videos, Generate avatar video, Endpoint version comparison, Avatar 6), trung tâm trợ giúp HeyGen (Avatar & Voice FAQ, Using Voices in the AI Studio), và danh sách giọng tiếng Việt lấy trực tiếp từ HeyGen.*
