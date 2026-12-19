# Ảnh bìa: AI tạo hình tự nhiên + tiêu đề nổi bật, đủ 3 nền tảng

**Không** làm bìa kiểu tách nền rồi dán người lên nền màu (nhìn giả, không đẹp). Bìa phải trông như **ảnh chụp thật**: người thật đúng khuôn mặt, ánh sáng đẹp, bối cảnh hợp nội dung, tiêu đề to rõ.

## 1. Chọn khung mặt (miễn phí)
```bash
python SKILL/scripts/bia.py ung-vien --vao VIDEO --du-an DU_AN          # mở ảnh, chọn giây G: mắt mở, miệng khép/cười nhẹ, không mờ
python SKILL/scripts/bia_ai.py chuan-bi --vao VIDEO --du-an DU_AN --giay G --chu-de "chủ đề video" --phong-cach tisa-edit-XX
```
Ra `bia/ai/khung-goc.jpg` (ảnh tham chiếu khuôn mặt), `bia/ai/tu-nhien.jpg` (bìa không cần AI: khung thật chỉnh màu, phông mờ nhẹ), và 4 prompt × 2 khổ.

## 2. Gợi ý 4 mẫu bìa để người dùng chọn (gửi một lần, chọn số)
| # | Mẫu | Hợp |
|---|---|---|
| 1 | **Chân dung cận** studio, ánh sáng đẹp, nền màu thương hiệu mờ | chuyên gia, kiến thức |
| 2 | **Bối cảnh thật** đúng nội dung (văn phòng, cửa hàng, nhà mẫu, spa…) | dịch vụ, BĐS, đời thường |
| 3 | **Chia đôi** người một bên, vật/kết quả một bên (điện thoại, sản phẩm, biểu đồ) | trước–sau, so sánh, công cụ |
| 4 | **Số lớn** người + một con số/biểu tượng lớn phía sau | số liệu, mẹo, danh sách |
| 0 | **Tự nhiên** khung thật đẹp nhất (không tốn credit) | khi không muốn dùng AI |

Kèm 2–3 tiêu đề đề xuất (≤ 6 chữ dòng 1, ≤ 5 chữ dòng 2, lấy từ hook thật). Người dùng trả lời ví dụ `2, tiêu đề B` → **tạo luôn một lần đủ bộ**, không hỏi thêm.

## 3. Tạo ảnh AI (tốn credit: chỉ sau khi người dùng chọn)
Thứ tự công cụ:
1. **ChatGPT Image** (trên ChatGPT, hoặc `tisa_generate_image` trong TISA BOT): đưa `khung-goc.jpg` làm ảnh tham chiếu + nội dung `prompt-<n>-<ten>-doc.txt`.
2. **Nano Banana Pro** qua SnapGen (`nano-banana-3`) hoặc Gemini (`gemini-3-pro-image-preview`): `python SKILL/scripts/bia_ai.py tao --du-an DU_AN --y 2 --kho doc,ngang --dong-y`.
3. Không có công cụ nào: dùng `tu-nhien.jpg` (mẫu 0) và nói rõ.

Luật prompt (đã có trong tệp prompt): giữ **đúng khuôn mặt**, tóc, trang phục của người trong ảnh tham chiếu; người Việt/châu Á, bối cảnh Việt Nam; ảnh chụp thật, không hoạt hình; chừa vùng trống cho tiêu đề; **không vẽ chữ** (chữ tiếng Việt do Python đặt để không sai dấu). Chỉ khi người dùng muốn chữ "liền khối" kiểu poster mới cho AI vẽ chữ (`--chu-ai`), và phải soát từng dấu.

ChatGPT: ảnh vừa tạo **có thể không nằm trong `/mnt/data`**. Chạy `ls -t /mnt/data | head` để tìm; không có thì nhờ người dùng bấm giữ ảnh → Lưu → **+** đính kèm lại. Hoặc dùng mẫu 0.

**Ảnh AI phải soát:** mặt có giống người thật không (khác → tạo lại hoặc dùng mẫu 0), tay/ngón tay, chữ lạ trên nền, cảnh Tây. Không đạt thì không dùng.

## 4. Đặt tiêu đề + xuất 3 khổ + chèn vào đầu video
```bash
python SKILL/scripts/bia.py nen-tang --vao VIDEO --du-an DU_AN --anh-doc DU_AN/bia/ai/anh-2-doc.png [--anh-ngang DU_AN/bia/ai/anh-2-ngang.png] \
    --tieu-de "DÒNG 1|DÒNG 2" --phu "dòng nhỏ" --phong-cach tisa-edit-XX
python SKILL/scripts/bia.py chen --vao DU_AN/xuat/<thành phẩm>.mp4 --du-an DU_AN --bia DU_AN/bia/nen-tang/bia-tiktok.jpg   # video ngang: bia-youtube.jpg
```
Ra `bia/nen-tang/`:
| Tệp | Khổ | Ghi chú |
|---|---|---|
| `bia-tiktok.jpg` | 1080×1920 | lưới hồ sơ TikTok cắt 3:4 (y 240–1680): chữ nằm trong vùng này |
| `bia-facebook.jpg` | 1080×1920 (dọc) hoặc 1280×720 | bảng tin Facebook cắt 4:5 (y 285–1635) |
| `bia-youtube.jpg` | 1280×720, < 2 MB | góc phải dưới bị nhãn thời lượng che: không đặt chữ ở đó |
| `kiem-cat.jpg` | — | khung vàng 3:4, khung xanh 4:5 + bản YouTube: **mở xem** trước khi gửi |

`chen` thêm ảnh bìa vào **0,1 giây đầu** video (3 khung ở 25 khung/giây), không nén lại video: nền tảng lấy khung đầu làm ảnh xem trước. Thành phẩm có bìa: `<tên>_bia.mp4`.

## Luật bìa
- Tiêu đề **to, ít chữ, đọc được ở cỡ ảnh nhỏ trên điện thoại**. Tối đa 2 dòng + 1 dòng nhỏ. Không che mặt.
- Một ý chính. Không nhồi logo, số điện thoại, nhiều icon.
- Màu chữ và thẻ theo mẫu phong cách/thương hiệu; có bóng mềm để nổi trên mọi nền.
- Chữ nằm trong vùng an toàn y 300–1620 (dọc). Soát dấu tiếng Việt từng chữ.
- Gửi kèm: ảnh bìa dọc + ảnh YouTube + `kiem-cat.jpg` thu nhỏ để người dùng duyệt nhanh.
