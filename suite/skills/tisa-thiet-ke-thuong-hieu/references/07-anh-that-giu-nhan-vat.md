# Thiết kế ảnh: thật, nét, giữ đúng nhân vật

Dùng cho ảnh bìa, ảnh quảng cáo, bài đăng có người thật, sản phẩm thật, mockup. Mục tiêu: nhìn như ảnh chụp chuyên nghiệp, **không ra "mặt AI"**, người thật vẫn nhận ra đúng là họ, chữ sắc nét.

## Cách ghép chuẩn (Claude dựng chữ, AI chỉ lo phần ảnh)
```
Ảnh thật hoặc ảnh AI (KHÔNG CHỮ)  →  kiem_anh.py  →  khai vào thuong-hieu.json  →  dung.py (chữ, logo, màu bằng HTML)  →  PNG gấp 2 / PDF 300 dpi
```
- Chữ, logo, giá, số điện thoại **luôn** dựng bằng HTML (`dung.py`), không để AI vẽ: sắc nét ở mọi cỡ, đúng dấu, sửa được.
- Ảnh màn hình mặc định xuất **gấp 2 số điểm ảnh** (`--net 2`), Facebook nén xong vẫn nét. In ấn 300 dpi, PDF giữ chữ dạng vector.
- Thứ tự ưu tiên nguồn ảnh: **ảnh thật của doanh nghiệp** (đẹp nhất, không vi phạm) > ảnh AI có ảnh thật làm tham chiếu > ảnh AI thuần (chỉ cho nền, không gian, đồ vật).

## Chọn công cụ cho ảnh người thật
| Việc | Công cụ nên dùng | Vì sao |
|---|---|---|
| Đặt người thật vào bối cảnh mới, giữ mặt | ChatGPT Image (`tisa_generate_image`, truyền ảnh người vào `images`) hoặc SnapGen Nano Banana Pro 2K (`tao_anh_snapgen.py --anh-mau`) | Cả hai đọc ảnh tham chiếu tốt. Thử 1 ảnh mỗi bên, chọn bên giữ mặt giống hơn |
| Ảnh sản phẩm thật lên nền đẹp | SnapGen hoặc Gemini với ảnh sản phẩm làm tham chiếu, nói rõ "keep the product, label and logo exactly" | Giữ nhãn, chữ trên bao bì |
| Nền, không gian, chất liệu (không người) | Bất kỳ: ChatGPT, Gemini, SnapGen | Không lo sai mặt |
| Ảnh độ phân giải lớn (standee, banner, bìa YouTube) | SnapGen `--do-phan-giai 4K` | ChatGPT chỉ tới 1536 px |
| Ảnh người đã có sẵn, chỉ cần tách nền/đổi nền | Ưu tiên giữ ảnh gốc: tách nền bằng công cụ đã kết nối (remove background) rồi ghép HTML | Không tạo lại mặt, giữ 100% nét thật |

Ảnh người thật (học viên, nhân viên, khách): **phải được người đó đồng ý**. Không dùng mặt người nổi tiếng, không tạo ảnh giả là khách hàng thật nói cảm nhận (ảnh minh họa phải ghi rõ "ảnh minh họa").

## Khung prompt ảnh thật (tiếng Anh)
```
Real photograph. The exact same {person/product} from the reference image: keep {face, facial features, hairstyle,
skin tone, expression, body shape, outfit | product shape, label, logo, colors} exactly as in the reference.
Do not beautify, do not change identity, do not change age.
{Bối cảnh cụ thể ở Việt Nam: địa điểm, giờ trong ngày, hành động, đạo cụ}.
Shot on a full-frame camera, {35mm|50mm|85mm} lens, f/{2.8}, {natural window light | soft overcast daylight | golden hour sunlight},
natural skin texture with visible pores, realistic fabric wrinkles, true-to-life colors, subtle film grain.
Composition: subject in the {right|left} {half|third} of the frame, {upper body|full body}, head fully visible with headroom,
empty space on the {left|top} for text.
Not CGI, not 3D render, not illustration, no plastic skin, no over-smoothing, no HDR glow, no text, no watermark, no logo.
```
Chỗ để trống cho chữ: luôn dặn bố cục (người lệch một bên, chừa khoảng cho chữ) để `dung.py` đặt chữ không đè mặt.

## Dấu hiệu "ảnh AI quá" cần loại (mở ảnh ra xem kỹ, phóng to mặt và tay)
- Da mịn như nhựa, không có lỗ chân lông; mắt quá long lanh; răng đều trắng bất thường.
- Mặt khác người thật (mũi, cằm, mắt, kiểu tóc, nốt ruồi đổi), trông trẻ hoặc "Tây" hơn.
- Tay sai số ngón, ngón dính, đồng hồ/nhẫn biến dạng; chữ trên áo, biển hiệu thành chữ lạ.
- Ánh sáng không khớp (người sáng phía trái, bóng đổ phía trái), viền tóc nhòe, nền mờ kiểu dán.
- Kiến trúc, bảng hiệu không giống Việt Nam (cảnh Tây) khi bối cảnh là Việt Nam.
Gặp 1 dấu hiệu: tạo lại (thêm câu sửa cụ thể vào prompt, ví dụ "keep the mole on his left cheek", "hands relaxed, five fingers"). 2 lần vẫn sai mặt: đổi công cụ hoặc dùng ảnh thật + đổi nền.

So mặt: đặt ảnh gốc và ảnh mới cạnh nhau (`ghep_luoi.py gốc.png mới.png --ra so-sanh.png --nhan "Ảnh thật" "Ảnh mới"`), tự nhận xét giống ở đâu, khác ở đâu, gửi học viên duyệt trước khi dựng.

## Kiểm độ nét trước khi dựng
```
python scripts/kiem_anh.py anh/*.png --kho doc
```
❌ quá nhỏ hoặc mờ: tạo lại ở độ phân giải cao hơn (SnapGen 2K/4K, ChatGPT `quality: high`) hoặc phóng to bằng công cụ upscale đã kết nối (nếu có); không kéo giãn ảnh nhỏ.

## Dựng ảnh quảng cáo từ ảnh đã duyệt
Khai trong `thuong-hieu.json`:
```json
"anh_quang_cao": [
  {"ten": "mo-ban-q7", "anh": "anh/tu-van-vien.png", "nhan": "MỞ BÁN",
   "tieu_de": "Nhà phố Quận 7 sổ hồng riêng", "phu": "Chỉ 12 căn, hỗ trợ vay 70%", "cta": "Đặt lịch xem nhà",
   "bo_cuc": "trai", "kho": ["doc", "vuong", "ngang", "story"]}
]
```
- Khung ảnh **tự căn theo khuôn mặt**: không khai `vi_tri` thì lúc xuất, bộ dựng dò mặt (Vision của macOS, `scripts/tim_mat.swift`, lưu đệm `anh/.tieu-diem.json`) và đặt mặt ở khoảng 40% chiều cao ô, chừa khoảng trên đầu, không cắt trán, cằm. Chỉ khai `vi_tri` ("ngang% dọc%") khi muốn ép một khung khác; khai sai còn tệ hơn để tự động. Vẫn mở từng khổ xem lại.
- **Tư thế đa dạng**: một ảnh gốc, tạo 4 đến 6 ảnh khác bối cảnh và tư thế (đi, ngồi, đứng làm việc, cầm sản phẩm, phục vụ khách, thưởng thức), khung trung cảnh, chừa khoảng trên đầu (ghi rõ trong prompt "medium-wide shot, NOT a close-up, generous empty space above head"). Mỗi ấn phẩm dùng một tư thế khác nhau, đừng lặp một ảnh cho cả bộ. Ảnh ngang hợp bìa Facebook/Zalo/banner, ảnh dọc hợp bài đăng/story/tờ rơi.
- `bo_cuc`: `trai` (chữ bên trái, dải tối mờ dần), `duoi` (chữ dưới), `khung` (khung chữ nền sáng nổi trên ảnh, hợp ảnh nhiều chi tiết).
- Chạy `python scripts/dung.py <dự án> anh-quang-cao` → `07-bai-dang/quang-cao/<ten>-doc.png`, `-vuong`, `-ngang`, `-story`.
- Dải tối chỉ phủ vùng chữ; không phủ màu lên mặt, không làm mờ ảnh.

Ảnh nền cho bìa Facebook, YouTube, tờ rơi, poster, standee: khai đường dẫn trong mục `anh` (`bia_facebook`, `banner_youtube`, `thumbnail`, `to_roi`, `poster`, `standee`) rồi dựng lại hạng mục đó.
