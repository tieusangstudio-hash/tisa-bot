# Tải video, ảnh từ máy lên Facebook Ads

Dùng ở **chặng 5** (tư liệu) và khi anh/chị gửi video nói "chạy quảng cáo video này". Tải lên **không tiêu tiền, không bật gì**: chỉ đưa tệp vào thư viện của tài khoản quảng cáo để gắn vào bài quảng cáo (vẫn tạo ở trạng thái tạm dừng, duyệt theo `09-duyet-va-bat.md`).

## Bước 1 · Tìm và soát tệp
- Anh/chị gửi tệp vào khung chat: dùng đường dẫn tệp đính kèm. Nói tên video: `tisa_qc_tai_video op=tim tu_khoa=<chữ trong tên>` (tìm ở Tải về, Màn hình, Phim, Tài liệu, tệp đính kèm, kết quả Bộ Não, Trình dựng). Nhiều tệp thì đưa danh sách đánh số cho anh/chị chọn.
- Video ở Google Drive: tải về máy trước (công cụ Drive), rồi làm như tệp trong máy.
- `op=kiem duong_dan=...`: báo thời lượng, khung (9:16, 4:5, 1:1), mã hóa, có tiếng không, dung lượng; trả sẵn `file_name`, `mime_type`, `file_size`.
- Lỗi ❌ thì dừng, nói rõ. Cảnh báo ⚠️ thì hỏi: "1. Vẫn tải ✅ · 2. Em nén lại (op=chuan_hoa) · 3. Đổi video khác".
- Tệp lớn hơn 500 MB hoặc mã hóa lạ: `op=chuan_hoa` (ra tệp mới `<tên>-fb.mp4`, không đè gốc), rồi soát lại.

## Bước 2 · Chọn đường tải (theo `tisa_qc_ket_noi`, thử lần lượt)
**A. MCP Meta Ads, tải trực tiếp** (nhanh nhất, khi có công cụ `ads_create_upload_url`)
1. `ads_create_upload_url(ad_account_id, file_name, mime_type, file_size)` đúng số của op=kiem.
2. `tisa_qc_tai_video op=gui_mcp duong_dan=... upload_url=... upload_headers={...}` (giữ nguyên upload_headers). Máy tự chia khúc 16 MB, nối lại khi đứt, trả `completion_token`.
3. `ads_finalize_upload(ad_account_id, completion_token)` **đúng một lần** (gọi hai lần ra hai video). Ảnh trả `hash`, video trả `video_id`.
Meta báo "tool is new and is being gradually rolled out" là tài khoản chưa có công cụ này: sang đường B.

**B. MCP Meta Ads, tải bằng link tạm** (đã thử chạy được 13/12/2026)
1. `tisa_qc_tai_video op=chia_se duong_dan=... phut=30`: máy mở link công khai tạm cho **đúng tệp đó**, đường dẫn ngẫu nhiên, tự tắt sau 30 phút. Chờ dòng "Đã thử mở được từ Internet".
2. `ads_creative_upload_media(ad_account_id, upload_source=URL, media_type=VIDEO hoặc IMAGE, media_url=<link>, name=<tên dễ nhận: sản phẩm, hook, ngày>)` → `video_id`.
3. Xong bước 3 bên dưới thì `op=dung_chia_se` tắt link ngay.

**C. API** (tài khoản Facebook nối bằng mã truy cập ở trang Quảng Cáo, mã có quyền ads_management)
`op=gui_api duong_dan=... tieu_de=...` → `video_id`; `op=trang_thai video_id=...` đọc tiến độ.

**D. Trình duyệt** (không có MCP, không có API, hoặc A, B, C đều lỗi)
Theo `dq-chay-qc-tren-trinh-duyet/references/meta-ads-manager.md` mục "Tải video lên": Trình quản lý quảng cáo → Quảng cáo → Thêm phương tiện → Tải lên, chọn đúng tệp bằng công cụ chọn tệp của trình duyệt.

## Bước 3 · Chờ xử lý rồi mới gắn vào quảng cáo
- `ads_get_ad_videos(ad_account_id, video_ids=[video_id], fields=[status, length, picture])` (hoặc `op=trang_thai`) mỗi 20 đến 30 giây, tối đa khoảng 10 phút. Chỉ dùng khi `status.video_status = ready`. Báo anh/chị: "Video đã lên, Facebook đang xử lý (thường 1 đến 5 phút)".
- `error`, `upload_failed`, `expired`: tải lại từ bước 2, không gắn vào quảng cáo.
- Gắn vào quảng cáo: `ads_create_creative` với video_id; quảng cáo video **cần ảnh bìa**: dùng `picture` của video (image_url) hoặc tải một ảnh bìa riêng (ảnh tải lên trả `hash` dùng làm image_hash). Tạo quảng cáo ở trạng thái tạm dừng, gửi thẻ duyệt.
- Một video dùng cho nhiều nhóm hoặc nhiều bài: tải **một lần**, dùng lại video_id.

## Báo anh/chị
```
🎬 Đã tải lên tài khoản <tên>: <tên video> · 28 giây · 9:16 · video_id 1234…
Trạng thái: sẵn sàng ✅ (hoặc: Facebook đang xử lý, em báo khi xong)
Kế tiếp: gắn vào bài quảng cáo N1-B1, N2-B1 (tạm dừng) rồi gửi thẻ duyệt.
```
Ghi `video_id`, tên tệp, ngày tải vào hồ sơ quảng cáo mục "Tư liệu đã tải", để lần sau dùng lại, không tải trùng.

## Không làm
- Không đưa link tạm cho ai ngoài công cụ của Meta; không mở link tạm cho tệp không phải video, ảnh quảng cáo.
- Không dùng link chia sẻ Google Drive, Dropbox làm media_url (Meta nhận trang đăng nhập chứ không nhận video).
- Không tải video có người, nhạc, logo mà anh/chị chưa xác nhận được phép dùng.
