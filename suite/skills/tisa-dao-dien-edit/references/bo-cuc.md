# Bố cục khung hình + tách chủ thể

Khai báo trong `ke-hoach.json` → `bo_cuc: [{"tu", "den", "kieu", ...}]`. Ngoài các khoảng khai báo, video dùng bố cục **thường**.

## 1. `thuong` — người nói toàn khung
Graphic nằm vùng trống (trên đầu hoặc ngang ngực), tự né mặt. Dùng nhiều nhất.

## 2. `tron-goc` — nền graphic toàn màn hình + người thu vào khung tròn ở góc dưới
Dùng khi cần **giải thích bằng hình**: sơ đồ, checklist, số liệu, so sánh. Graphic có cả khung hình để trình bày, người nói vẫn hiện để giữ kết nối.
```json
{"tu": 11.1, "den": 19.8, "kieu": "tron-goc", "nen": "soc", "goc": "duoi-phai", "co": 420, "do_rong": 1.95}
```
- `nen`: `soc` · `luoi` · `chuyen-mau` · `cham` · `mau` · `video-mo` (chính video làm mờ) · `anh:duong/dan.jpg` · `broll:duong/dan.mp4`.
- `goc`: `duoi-phai` (mặc định) | `duoi-trai`. Khung tròn đặt **trên dòng phụ đề**, không chạm vùng nút của nền tảng.
- `co`: đường kính khung tròn (dọc 420, ngang 330).
- `do_rong`: khung lấy rộng bao nhiêu lần chiều cao mặt. **1,95 = vừa đầu + vai, không quá cận, mặt không bao giờ bị cắt.** Muốn xa hơn 2,3; gần hơn 1,7.
- Graphic trong khoảng này đặt `vi_tri` `tren`/`giua`: vùng nội dung tự co về phía trên khung tròn.

## 3. `nen-thay` — thay nền phía sau người (cần tách chủ thể)
Người nói giữ nguyên, phông phía sau đổi thành nền graphic/ảnh/B-roll.
```json
{"tu": 5.5, "den": 8.1, "kieu": "nen-thay", "nen": "broll:broll/cong-nghe.mp4"}
```

## 4. `chia-doi` — nửa trên nội dung, nửa dưới người nói
Hợp video dọc có B-roll ngang hoặc ảnh chụp màn hình. Nửa dưới tự canh theo mặt.
```json
{"tu": 20, "den": 24, "kieu": "chia-doi", "nen": "broll:broll/man-hinh.mp4"}
```

## B-roll (`broll: [...]`)
| kieu | Hiển thị | Khi nào |
|---|---|---|
| `the` | Thẻ bo góc viền trắng ở vùng trống, **tự thu nhỏ để không đè mặt** | B-roll ngang trong video dọc, minh họa nhanh |
| `full` | Toàn màn hình (phụ đề vẫn chạy) | Cảnh đẹp, cảnh chứng minh, cảm xúc |
| `sau-nguoi` | B-roll thay phông, **người đứng trước B-roll** | Muốn đẹp mắt, đổi không khí mà vẫn thấy người nói |
| `nua-tren` | Nửa trên khung | Dùng cùng bố cục `chia-doi` |

Trường: `file`, `tu`, `den` (giây gốc, ≥ 2 giây), `bat_dau` (giây bắt đầu trong file B-roll — chọn điểm A đẹp nhất), `vi_tri` (`tren`/`giua`/`duoi`, cho `the`), `sfx`.
Ảnh `.jpg/.png` cũng dùng được như B-roll (tự zoom chậm Ken Burns).

## Graphic SAU người
- Mẫu `chu-sau-nguoi`: chữ khổng lồ nằm sau đầu (kiểu "text behind subject"). Đặt `vi_tri` khoảng `[540, 520]`, chữ cao hơn đầu một chút để phần trên nhìn rõ.
- Mọi mẫu khác cũng đặt được sau người bằng `"sau_nguoi": true` (vd thẻ số liệu lớn sau vai).

## Tách chủ thể hoạt động thế nào
`scripts/tach_nen.py` tự chọn:
1. **MODNet** (onnxruntime + `assets/mo-hinh/modnet.onnx`, giấy phép Apache-2.0): viền tóc mịn, ~80–200 ms/khung. Chỉ chạy ở khung cần tách nên không làm chậm cả video.
2. **GrabCut** (OpenCV) khi không có onnxruntime: viền thô hơn.
3. Không có cả hai → lớp "sau người" tự vẽ như lớp thường, script in cảnh báo. Báo người dùng.

Kiểm tra trước khi dựng: `python scripts/tach_nen.py --vao video.mp4 --giay 2 --ra mat-na.png` rồi mở ảnh mặt nạ. Mặt nạ lem (dính ghế, tay mất) → tránh dùng hiệu ứng sau người ở đoạn đó.

## Vùng an toàn (tự áp dụng)
- Dọc 1080×1920: chừa 250 px trên, 400 px dưới, 140 px phải. Phụ đề ở y≈1455.
- Ngang 1920×1080: lề 60–80 px, phụ đề y≈950.
- Ảnh xem `--huong-dan` vẽ vạch xanh (vùng an toàn) và khung vàng (mặt) để soát.
