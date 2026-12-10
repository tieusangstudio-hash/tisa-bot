# Đóng gói thành mẫu dùng lại (bước 7)

Chỉ làm khi người dùng **nói có**. Lưu một file `presets/<ten-mau>.md` (tên ngắn, không dấu, vd `chia-se-bds-kem-xanh.md`). Hỏi người dùng đặt tên mẫu; không đặt thì AI tự đặt theo dạng + tone.

## Nội dung file mẫu

```markdown
---
ten: <Tên mẫu dễ đọc>
dang: 1 | 2 | 3a | 3b | 4
khung: doc-1080x1920 | ngang-1920x1080
tao: YYYY-MM-DD
cap-nhat: YYYY-MM-DD
video-da-dung: [ten-video-1]
---

## Phong cách
- Tone màu: chính #…, nhấn #…, nền #…
- Font tiêu đề / phụ đề: …
- Phụ đề: … từ/hàng, kiểu tô sáng …, vị trí …
- Graphic hay dùng (thứ tự xoay): …
- Bộ dựng đã dùng: …

## Nhịp & âm thanh
- Sự kiện hình mỗi … s · zoom … · tốc độ …
- Nhạc: nhóm …, bài đã dùng …, mức …
- SFX ưa dùng: … ; tránh: …

## Hook & kết
- Kiểu hook người dùng chọn: …
- Kết: slowmotion …s, mờ về …, CTA "…"

## Ảnh bìa
- Bố cục, khung nền, cỡ chữ tiêu đề …

## Người dùng đã sửa (bài học — áp dụng từ lần sau)
- v1→v2: "…" → từ nay: …

## Câu hỏi bỏ qua lần sau
- (những câu đã có câu trả lời cố định ở trên)
```

## Kèm theo file phong cách
Ngoài file `.md`, lưu `presets/<ten-mau>.json` theo cấu trúc `references/mau-phong-cach.json` (màu, phông, phụ đề, nhịp, mẫu graphic ưu tiên…) để `dung.py` đọc trực tiếp qua `"phong_cach": "presets/<ten-mau>.json"`. Muốn mang sang máy khác/ChatGPT: `python scripts/hoc_mau.py dong-goi --phong-cach presets/<ten-mau>.json --ten <ten-mau> --ra <thu-muc>` → file `.zip` cài như một skill.

## Lần sau dùng mẫu
Bước 1 liệt kê mẫu trong `presets/`. Người dùng chọn mẫu → bỏ qua câu hỏi đã có trong mẫu, vẫn **giữ bước 3 duyệt bảng ý tưởng** (rút gọn) và mọi nguyên tắc. Mỗi lần dùng xong, cập nhật mục "Người dùng đã sửa" và `cap-nhat`.

Bài học dùng chung cho **mọi** mẫu (vd anh Sang muốn bỏ hẳn một kiểu SFX) → đề xuất thêm vào `references/nguyen-tac-edit.md` mục 23, chờ chủ xác nhận.
