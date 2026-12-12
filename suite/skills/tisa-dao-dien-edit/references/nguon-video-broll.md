# Nguồn video gốc và nguồn B-roll

Bốn quy trình edit được gom thành **2 câu hỏi**. Người dùng chỉ cần gõ 2 ký tự, ví dụ `a4`: video tự quay, B-roll tự động.

## Câu 1: Video gốc từ đâu?
| Chọn | Nghĩa | Làm tiếp |
|---|---|---|
| **a** | Tôi tự quay | Nhận video (kéo thả hoặc link Drive) |
| **b** | Tạo bằng HeyGen (avatar) | Hỏi 6 ý theo [heygen.md](heygen.md), duyệt kịch bản trước khi tạo |
| **c** | Nhiều clip cần ghép thành một | Dạng clip ghép trong [4 dạng video](4-dang-video.md) |
| **d** | Muốn edit giống một video mẫu | Học phong cách theo [hoc-phong-cach.md](hoc-phong-cach.md) |

## Câu 2: B-roll (hình minh họa chèn vào) lấy từ đâu?
| Chọn | Nguồn | Chi phí | Ghi chú |
|---|---|---|---|
| **0** | Không cần B-roll | 0 đồng | Chỉ graphic + phụ đề + nhạc + SFX |
| **1** | **Kho của tôi**: thư mục video/ảnh người dùng gửi | 0 đồng | AI xem và ghi mục lục kho, lần sau dùng lại |
| **2** | **AI tìm trên mạng** | 0 đồng | Chỉ nguồn cho phép dùng thương mại |
| **3** | **AI tạo bằng Veo 3.1 Lite** (qua SnapGen) | Tốn credit | Có thể đưa ảnh của chính người dùng vào cảnh |
| **4** | ✅ **Tự động**: kho → mạng → (hỏi trước) AI tạo | Thường 0 đồng | Thiếu mới hỏi dùng Veo cho vài cảnh |

Không trả lời thì mặc định **a4**, và không tạo Veo khi chưa hỏi.

---

## ⚠️ Luật bắt buộc: B-roll hợp tone màu, nội dung và thị trường Việt Nam / châu Á
Áp dụng cho **mọi nguồn** (kho, mạng, Veo/SnapGen, Gemini hay API tạo video khác):
1. **Người và bối cảnh Việt Nam / châu Á.** Nhân vật là người Việt hoặc người châu Á; bối cảnh như văn phòng, quán cà phê, cửa hàng, nhà phố, căn hộ, đường phố, chợ ở Việt Nam. **Không dùng cảnh nước ngoài** (người Âu Mỹ, phố Tây, nhà kiểu Mỹ, tuyết, biển hiệu tiếng Anh, tiền đô la).
2. **Đúng nội dung câu đang nói.** B-roll minh họa đúng ý của nhịp đó (xem bảng vai → hình trong tư duy đạo diễn), không chèn cảnh đẹp mà lạc ý.
3. **Hợp tone màu của mẫu đang dựng.** Lấy `mau_chinh`, `mau_toi`, `mau_sang` của phong cách: ánh sáng, màu trang phục và đạo cụ cùng gam đó (vd mẫu đỏ đen thì cảnh tối ấm, điểm nhấn đỏ; mẫu xanh cam thì sáng, tươi). Cảnh tải trên mạng lệch tone thì chỉnh màu nhẹ cho khớp trước khi chèn.
4. **Prompt AI luôn có đủ:** `Vietnamese people` (hoặc `Southeast Asian`), bối cảnh Việt Nam cụ thể, gam màu của mẫu, + `no Western faces, no English signage, no text, no logo`. Khung 9:16 hoặc 16:9 theo video gốc.
5. **Tìm trên mạng:** thêm "Vietnam", "Vietnamese", "Asian" vào từ khóa (vd "Vietnamese woman shopping online phone"); không có cảnh châu Á phù hợp thì bỏ qua, dùng graphic thay, không lấy cảnh Tây cho đủ.
6. **Tự kiểm sau khi có clip:** mở khung giữa ra xem; người không phải châu Á, bối cảnh nước ngoài, lệch tone rõ rệt thì loại và báo người dùng.

## 1. Kho của người dùng
1. Nhận thư mục (link Drive, kéo thả, hoặc đường dẫn trên máy).
2. Mỗi file: trích 3 khung (đầu, giữa, cuối) và **mở ảnh ra xem**. Ghi lại: cảnh gì, có người không, ngang/dọc, dài bao lâu, đoạn A–B đẹp nhất (chuyển động ổn định, không rung).
3. Lưu `KHO/muc-luc-broll.json`, mỗi file một dòng: `{"tep", "mo_ta", "tu_khoa": [], "ngang_doc", "dai", "a", "b", "da_dung": []}`. Lần sau chỉ xem file mới thêm vào kho.
4. Khớp với các nhịp VÍ DỤ/minh họa trong [tư duy đạo diễn](tu-duy-dao-dien.md) theo từ khóa. Không có cảnh khớp thì để trống, không ép cảnh sai nghĩa.

## 2. AI tìm trên mạng
- **Chỉ lấy từ:** Pexels, Pixabay, Mixkit, Coverr, Openverse/Wikimedia (CC0 hoặc giấy phép cho dùng thương mại). Trên máy anh Sang thì xem kho nền trong Bộ não trước.
- **Không lấy:** video YouTube, TikTok, Facebook của kênh khác; clip có logo, mặt người nổi tiếng, hình mang thương hiệu.
- Tìm bằng từ khóa tiếng Anh dịch từ từ khóa của nhịp (vd "người mua nhà xem giấy tờ" → "home buyer reviewing documents").
- Trong bản đề xuất (Phần C), ghi **nguồn và đường link** của từng clip.
- Môi trường không có mạng (ChatGPT, Claude đám mây): nói rõ là không tìm được, gợi ý chọn 1 hoặc 3, hoặc gửi danh sách từ khóa để người dùng tự tải.

### Script `scripts/broll_mang.py` (Pexels + Pixabay)
Cần khóa miễn phí trong biến môi trường `PEXELS_API_KEY` và/hoặc `PIXABAY_API_KEY` (có một khóa là chạy được nguồn đó). Thiếu khóa, script in cách lấy khóa từng bước.
```bash
# 1. Tìm + tải: từ khóa TIẾNG ANH (AI tự dịch ý câu đang nói); script tự thêm "vietnamese"/"asian", thiếu thì thêm "vietnam"
python SKILL/scripts/broll_mang.py --tu-khoa "woman packing online orders" --tu-khoa "shop owner phone" \
    --huong doc --toi-thieu 4 --so 6 --ra DU_AN/broll-mang
# 2. MỞ ẢNH DU_AN/broll-mang/xem-nhanh.jpg (khung giữa từng clip, có số). Loại cảnh Tây / lệch tone:
python SKILL/scripts/broll_mang.py --ra DU_AN/broll-mang --loai 2,5 --ly-do "người Tây"
# Không có khóa: chỉ in link tìm tay
python SKILL/scripts/broll_mang.py --tu-khoa "family dinner" --chi-goi-y
```
- Cảnh không có người (màn hình, tiền, biểu đồ): thêm `--khong-them-chau-a`.
- Ra: clip `01-pexels-123.mp4`…, `broll-mang.json` (nguồn, tác giả, link, giấy phép, độ dài, khổ), `xem-nhanh.jpg`. Chạy thêm vào cùng thư mục thì đánh số tiếp, không tải trùng.
- Clip còn lại khai vào `ke-hoach.json`: `{"file": "broll-mang/01-pexels-123.mp4", "tu": 12.0, "den": 15.0, "kieu": "the", "bat_dau": 2}`. Ghi nguồn + link từng clip vào Phần C của bản đề xuất (lấy trong `broll-mang.json`).
- Giấy phép Pexels và Pixabay cho dùng thương mại, không bắt buộc ghi nguồn; không bán lại nguyên clip, không làm người trong clip trông như đang quảng cáo cho sản phẩm.

## 3. AI tạo bằng Veo 3.1 Lite (SnapGen)
- Dùng cho cảnh **không có ngoài đời** hoặc **cần chính người dùng xuất hiện** (vd chính bạn đang tư vấn khách trong căn hộ).
- Mỗi clip 4–8 giây. Tính trước số cảnh cần, ghi vào bản đề xuất: **"x clip Veo, dự kiến y credit"**. Phải có DUYỆT mới tạo.
- Ảnh nhân vật: chỉ dùng ảnh **của chính người dùng**, hoặc người đã đồng ý. Ảnh rõ mặt, chính diện, ánh sáng đều.
- Prompt mỗi cảnh: **người Việt/châu Á** + **bối cảnh Việt Nam** + hành động + góc máy + ánh sáng **theo tone màu của mẫu** + "vertical 9:16, no text, no logo, no Western faces" (xem Luật bắt buộc ở trên). Ghi prompt vào bản đề xuất để người dùng sửa nếu muốn.
- Tạo xong: mở khung giữa của từng clip ra xem. Méo mặt, sai tay, có chữ lạ thì bỏ, báo người dùng, không tự tạo lại lần 2 khi chưa hỏi.
- **Chạy ở đâu:** trong TISA BOT dùng mục B-roll AI có sẵn. Ngoài TISA BOT dùng script `scripts/broll_ai.py` (dưới đây). Không có khóa SnapGen thì đưa prompt cho người dùng tự tạo trên web SnapGen rồi gửi clip vào.

### Script `scripts/broll_ai.py` (SnapGen: Veo 3.1 Lite, Omni, ảnh)

Thấy khối **BÁO HỌC VIÊN** (script SnapGen tự kiểm tài liệu docs.snapgen.ai mỗi 7 ngày) thì chuyển lại cho học viên bằng lời dễ hiểu (model nào bỏ/thêm, độ dài, giá) trước khi tạo tiếp; báo cáo đầy đủ ở `~/.tisa-video/snapgen-api-bao-cao.md`.
Khóa trong biến môi trường `SNAPGEN_API_KEY`. Script **tự thêm luật** vào prompt: người Việt/châu Á, bối cảnh Việt Nam, tone màu lấy từ mẫu (`--phong-cach`), khung 9:16/16:9, không chữ, không logo, không mặt người Tây.
```bash
# Bước 3 (đề xuất): CHỈ ƯỚC TÍNH, không gọi SnapGen, không tốn credit
python SKILL/scripts/broll_ai.py --tep-canh DU_AN/canh-ai.json --phong-cach tisa-edit-07 --khung doc --uoc-tinh
# Sau khi người dùng gõ DUYỆT: tạo thật (tốn credit)
python SKILL/scripts/broll_ai.py --tep-canh DU_AN/canh-ai.json --phong-cach tisa-edit-07 --khung doc --ra DU_AN/broll-ai --dong-y
python SKILL/scripts/broll_ai.py --so-du        # xem credit còn lại (miễn phí)
```
- `canh-ai.json`: `[{"ten": "đóng gói đơn", "prompt": "close-up of a young woman packing an online order in a small Saigon shop", "loai": "video", "chuyen_dong": "0-2s: ... Camera: slow push-in", "tu": 12.0, "den": 16.0}]`. Gõ nhanh 1 cảnh: `--canh "..."`.
- `loai`: `video` (Veo 3.1 Lite, 8 giây) · `omni` (3–15 giây, đưa thẳng ảnh nhân vật/sản phẩm vào cảnh, 3 credit/giây tới 10 giây, từ giây 11 là 6 credit/giây) · `anh` (~3 credit, script tự làm thành clip 5 giây đẩy máy chậm).
- Ảnh người dùng: `--anh-tham-chieu anh.jpg` (chỉ ảnh của chính họ hoặc người đã đồng ý). Cảnh có chữ "reference" trong prompt hoặc `"tham_chieu": true` mới dùng ảnh. Video Veo có ảnh: tạo khung đầu bằng ảnh trước rồi Veo dựng chuyển động.
- Không có `--dong-y` thì script **chỉ ước tính**, kể cả khi có khóa. Giá Veo chưa ghi cố định: xem trên snapgen.ai, hoặc `--credit-veo N` nếu đã biết. Mặc định chặn quá 8 cảnh một lần (`--toi-da-canh`).
- Ra: clip trong `DU_AN/broll-ai`, `broll-ai.json` (prompt, model, mã lượt tạo), `xem-nhanh.jpg`. Mở ảnh xem: méo mặt, sai tay, có chữ, người không phải châu Á thì bỏ và báo người dùng, không tự tạo lại.

## 4. Tự động
Thứ tự: **kho của người dùng → mạng → AI**. Hết 2 nguồn đầu mà nhịp VÍ DỤ quan trọng vẫn trống thì liệt kê các cảnh đó trong bản đề xuất kèm "Dùng Veo cho [x] cảnh này? (tốn credit)". Người dùng không đồng ý thì thay bằng graphic phù hợp.

## Quy tắc chung khi chèn B-roll
B-roll hiện ≥ 2 giây, đúng câu đang nói, xen 3 kiểu (thẻ / full / sau người), không che mặt, ghi nguồn (xem nguyên tắc 12–15 trong [22 nguyên tắc](nguyen-tac-edit.md)).
