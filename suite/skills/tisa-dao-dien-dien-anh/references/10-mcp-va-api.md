# 10. Quay bằng MCP hay API của Higgsfield

Cùng một hãng, cùng model Happy Wan, nhưng là **hai ví tiền tách nhau**.

| | MCP (mặc định) | API |
|---|---|---|
| Tiền | Credit của gói đang dùng trên higgsfield.ai | Ví đô la nạp riêng, ít nhất 5 đô la, để một năm là hết hạn |
| Nối | Chủ đăng nhập một lần | Khóa gồm hai phần, tạo ở console.higgsfield.ai |
| Hợp khi | Chủ có gói Higgsfield, làm phim có người ngồi duyệt | Chưa có gói, MCP trục trặc kéo dài, hoặc máy chạy một mình không ai đăng nhập lại |
| Báo giá | `estimate_video_cost` | `higgsfield_api.py gia`, rồi giá thật ngay trước khi gửi |
| Làm được thêm | Tạo ảnh, tăng nét, xem số dư | Công cụ của em mới làm phần quay clip |

Giá API ngày 23/12/2026, đô la mỗi giây: `happy_wan` 480p 0,05, 720p 0,10, 1080p 0,20. `happy_wan_prime` 480p 0,068, 720p 0,14, 1080p 0,28, 4K 0,459.

## Chọn đường

1. MCP đang nối và còn credit: đi MCP.
2. Có từ hai kết nối Higgsfield: gọi `balance` từng cái, dùng cái có credit, nói với chủ đang dùng tài khoản nào. Tiền tố công cụ có thể là `higgsfield`, `higgsfield-2`, nên tìm bằng `tisa_search_tools`, đừng gõ theo trí nhớ.
3. Chưa có MCP mà `higgsfield_api.py kiem` báo đã có khóa: đi API.
4. Chưa có cả hai: mời chủ nối MCP trước vì chỉ cần đăng nhập. Trong lúc chờ vẫn giao kịch bản và prompt.

**Không tự đổi đường giữa chừng.** MCP lỗi mà nhảy sang API là tiêu tiền ở ví khác, chủ chưa duyệt. Báo lỗi, nêu giá bên kia, chờ gật.

Một phim nên đi trọn một đường, để cộng tiền cho dễ.

## Quay bằng API

Chủ tự làm phần này: mở console.higgsfield.ai, đăng nhập, nạp tiền, tạo khóa. Khóa có `key_id` và `key_secret`. **Không dán khóa vào chat.** Có hai cách cất:
- Đạt Đấu Nối (`tisa-dau-noi`) mở trang đó và cất giúp bằng `luu_keychain`, `ten=higgsfield-api`, lần lượt `truong=key_id` và `truong=key_secret`. Khóa đi thẳng vào kho, không hiện ra.
- Máy chủ riêng thì đặt biến `HF_API_KEY_ID` và `HF_API_KEY_SECRET`.

```bash
{{PY}} "{{BRAIN}}/skills/tisa-dao-dien-dien-anh/scripts/higgsfield_api.py" kiem
{{PY}} "{{BRAIN}}/skills/tisa-dao-dien-dien-anh/scripts/higgsfield_api.py" gia  <phan-canh.json>
{{PY}} "{{BRAIN}}/skills/tisa-dao-dien-dien-anh/scripts/higgsfield_api.py" quay <phan-canh.json> --clip c1 --tran 0.8
{{PY}} "{{BRAIN}}/skills/tisa-dao-dien-dien-anh/scripts/higgsfield_api.py" cho  <phan-canh.json>
```

- `--tran` là số đô la **chủ đã gật** cho đúng clip đó. Giá thật cao hơn thì công cụ dừng, chưa gửi gì.
- Mất mạng giữa chừng: chạy lại đúng lệnh cũ. Đừng thêm `--lam-lai`, vì cờ đó là quay bản mới và tốn tiền mới.
- Chạy lâu quá: dùng `cho`. Công cụ lấy tiếp việc cũ, không tạo thêm.
- Ảnh và giọng tìm trong thư mục phim (`anh-goc/`, `storyboard/`, `giong/gui/`), tự tải lên. Giọng tự đổi sang WAV vì API chỉ nhận WAV.
- Higgsfield giữ clip 7 ngày. Công cụ tải về `clip/<ma>.mp4` ngay khi xong, bản cũ được đổi tên chứ không mất.
- Tài liệu Higgsfield ghi clip hỏng hoặc bị kiểm duyệt chặn thì không trừ tiền. Vẫn ghi vào `ket-qua.md` để đối chiếu.

Lần đầu dùng API thì quay một clip ngắn nhất để kiểm prompt có nhận đúng thứ tự ảnh (`@image1`, `@image2`) và giọng không, rồi mới quay tiếp.
