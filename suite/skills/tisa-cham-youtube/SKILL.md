---
name: tisa-cham-youtube
description: "Chăm sóc kênh YouTube bằng API chính thức (tisa_youtube_do: bình luận, kiểm duyệt, chat live, số liệu, sửa video, mô tả kênh, ảnh bìa) và Trình duyệt TISA chạy ngầm cho phần API không làm được: tạo kênh, đặt tên, @handle, mô tả, ảnh đại diện, ảnh bìa 2560x1440; đọc và trả lời bình luận trong YouTube Studio (thả tim, ghim, ẩn rác, duyệt bình luận bị giữ); trực chat live YouTube (script đọc chat không đăng nhập, trả lời bằng trình duyệt). Luôn dùng kèm tisa-cham-kenh. Từ khóa: chăm sóc youtube, trả lời bình luận youtube, youtube studio, chat live youtube, tạo kênh youtube, banner youtube, handle youtube."
group: Chăm kênh
---
# Chăm Sóc YouTube

Đọc `tisa-cham-kenh` trước (mở đầu, luật an toàn, sổ tay kênh). Tệp này chỉ có phần riêng của YouTube.

**Nói rõ với người dùng ngay từ đầu: YouTube không có tin nhắn riêng** (đã gỡ từ năm 2019). "Nhắn tin cho khách" trên YouTube nghĩa là trả lời bình luận và mời khách sang kênh riêng đã chốt trong sổ tay (Zalo, Messenger, link đăng ký). Không tìm cách nhắn riêng qua đường khác (email trong mô tả kênh của khách, bình luận dạo).

## Chọn đường làm: API trước, trình duyệt cho phần còn lại
Đầu mỗi phiên gọi `tisa_youtube_do op=trang_thai`.
- **Kênh đã nối API**: bình luận, kiểm duyệt, gửi chat live, chặn người trong chat, số liệu, danh sách video, sửa tiêu đề / mô tả / thẻ video, mô tả và từ khóa kênh, ảnh bìa **làm bằng API**. Không bị coi là máy tự bấm, nhanh, không cần mở trình duyệt.
- **API không làm được**: thả tim, ghim bình luận, đổi tên kênh, handle, ảnh đại diện, tạo kênh, đọc chat live cả buổi (đọc qua API tốn hạn mức). Phần này dùng Trình duyệt TISA như bên dưới.
- **Chưa nối API** (`CHUA_KET_NOI`): hỏi người dùng có muốn nối không (mục "Nối YouTube API" cuối tệp). Chưa muốn thì làm hết bằng trình duyệt như cũ.

## Trình duyệt
Mỗi kênh một trình duyệt TISA tên `YouTube - <tên kênh>`, đăng nhập tài khoản Google sở hữu hoặc quản lý kênh (tài khoản Google có thể có nhiều kênh: kiểm tra đúng kênh ở góc phải YouTube Studio, sai thì bấm ảnh đại diện → Chuyển đổi tài khoản). Đăng nhập Google luôn do người dùng làm (`op=wait_user`), Google hay đòi xác minh trên điện thoại.

## Dựng kênh
Theo `tisa-cham-kenh/references/dung-kenh.md`. Riêng YouTube:
- **Tạo kênh**: mở `https://www.youtube.com/create_channel` (hoặc ảnh đại diện → Tạo kênh). Kênh mang tên thương hiệu khác tên Google: chọn tạo kênh với tên tùy chỉnh. Tạo kênh là đăng ký mới trên nền tảng: dừng trước nút Tạo, chờ người dùng Duyệt.
- **Sửa hồ sơ**: `https://studio.youtube.com` → Tùy chỉnh (Customization) → Hồ sơ: Tên, Handle, Mô tả, Ảnh (ảnh đại diện), Ảnh biểu ngữ (banner), Hình mờ. Thêm Liên kết (link, nút liên hệ) và Email liên hệ khi người dùng muốn.
- Handle: gõ vào ô, YouTube tự báo còn trống hay không. Tên và handle chỉ đổi được vài lần trong 14 ngày: ghi ngày đổi vào sổ tay.
- Ảnh: đại diện vuông từ 800x800 (`avatar-nen-mau.png` hoặc ảnh chân dung), banner `banner-youtube-2560x1440.png` (chữ trong vùng an toàn 1546x423 ở giữa). YouTube cho chỉnh khung cắt sau khi tải: giữ mặc định, kiểm ô xem trước "Máy tính", "TV", "Điện thoại".
- Bấm **Xuất bản** (Publish) góc phải là lưu công khai: chờ Duyệt, rồi mở `youtube.com/@<handle>` kiểm lại.

## Bình luận
**Bằng API** (đã nối):
1. `tisa_youtube_do op=binh_luan chua_tra_loi=true` (cả kênh, mới nhất trước, đã phân loại như live: chot_don, hoi, che, chao, rac). Một video: `video=<mã hoặc link>`. Bình luận bị giữ: `cho_duyet=true`. Trang sau: `trang=<trang_sau>`.
2. Trả lời: `op=tra_loi ma=<ma> text="..."`. Mức 1 trả `CAN_DUYET` có đúng câu, chờ người dùng bấm Duyệt rồi gọi lại kèm `duyet_id`.
3. Kiểm duyệt: `op=kiem_duyet ma=<ma> trang_thai=hien` (duyệt bình luận sạch đang bị giữ) | `cho_duyet` | `tu_choi` (ẩn rác, lừa đảo); thêm `chan=true` chỉ khi sổ tay cho phép chặn người viết khỏi kênh.
4. Tim và ghim: vẫn bằng trình duyệt (bên dưới), chỉ cho bình luận đáng tim, đáng ghim.
5. Kết quả có `HET_HAN_MUC` hoặc `TRAN_GUI_MXH`: dừng việc ghi bằng API, báo người dùng, gom câu chưa gửi vào danh sách chờ. Không chuyển sang trình duyệt để gửi dồn cho hết danh sách.

**Bằng trình duyệt** (chưa nối API, hoặc để tim và ghim):
- Trang: YouTube Studio → **Bình luận** (Comments), thẻ **Đã đăng** (Published) và **Đang chờ xem xét** (Held for review). Lọc "Chưa phản hồi" (Response status: unresponded) để không trả lời trùng.
- Mỗi bình luận có: **Phản hồi** (Reply), **Tim** (heart, chủ kênh thả), **Thích**, menu ⋮: **Ghim** (chỉ trong trang xem video), **Ẩn người dùng khỏi kênh**, **Xóa**, **Báo cáo**.
- Hiểu đúng video trước khi trả lời câu hỏi nội dung: đọc tiêu đề, mô tả, hoặc phụ đề bằng skill `youtube-full` (`youtube_transcript_api <mã video> --languages vi en`).
- Thả tim bình luận khen, câu hỏi hay: có, trong trần. Ghim một bình luận hay nhất hoặc câu trả lời chứa link quan trọng cho mỗi video khi người dùng muốn.
- Bình luận bị giữ (Held for review): chỉ **Duyệt** cái sạch; rác để nguyên hoặc ẩn theo sổ tay. Không xóa bình luận chê thật.
- Ẩn người dùng khỏi kênh chỉ cho rác, lừa đảo, xúc phạm lặp lại và khi sổ tay cho phép.

## Trực chat live
Làm theo vòng trong `tisa-cham-kenh/references/vong-truc-live.md`. Riêng YouTube:
1. Lấy mã video live (người dùng đưa link, hoặc Studio → Phát trực tiếp). Live chưa bắt đầu thì chờ đến giờ trong sổ tay.
2. Mở **khung chat riêng** bằng trình duyệt đã đăng nhập kênh: `https://www.youtube.com/live_chat?is_popout=1&v=<mã video>`. Ở trang xem video, `op=doc_live` vẫn đọc được (công cụ đọc khung chat nhúng) nhưng `op=gui_live` không gửi được.
3. Vòng: `op=doc_live` → `op=gui_live text="@tên ..."` (tối đa 200 ký tự). Super Chat hiện trong nhóm HỎI, có chữ `[Super Chat]`: cảm ơn đích danh trước. Kênh bật chế độ chậm (slow mode) thì công cụ hoặc trang báo, chờ đủ thời gian rồi gửi tiếp.
4. **Đọc không cần đăng nhập** (dự phòng khi trình duyệt có vấn đề, chỉ đọc, không gửi được): `{{PY}} skills/tisa-cham-youtube/scripts/doc_chat_live_youtube.py <link live> --giay 40 --tep-da-doc 04-ket-qua/cham-kenh/youtube/<ngày>-live-da-doc.json`. Báo `Chưa cài pytchat` thì chạy câu cài nó in ra (một lần).
5. **Kênh đã nối API**: đọc vẫn bằng `op=doc_live` (không tốn hạn mức). Gửi có thể dùng `tisa_youtube_do op=gui_chat text="..."` (không cần mở khung chat riêng, tối đa 200 ký tự, 50 điểm mỗi tin) hoặc `op=gui_live` của trình duyệt. Người quấy rối, spam link: `op=chan_chat ten="<tên trong chat>" giay=300` (chặn tạm 5 phút), `giay=0` chặn hẳn chỉ khi sổ tay cho phép.
6. YouTube không có tin nhắn riêng: người chốt đơn thì mời sang Zalo/Messenger đã chốt.
7. Kênh có người kiểm duyệt (moderator) là tài khoản khác: có thể trực bằng trình duyệt của tài khoản đó, nhưng **không dùng nó để khen, bình luận ảo**.

## Báo cáo kênh
- **Bằng API**: `tisa_youtube_do op=so_lieu ngay=28` (tổng người đăng ký, lượt xem, phút xem, thời gian xem trung bình, đăng ký mới và hủy, thích, bình luận, chia sẻ, 10 video nổi bật, nguồn xem). `op=video so=20` cho video mới đăng kèm lượt xem và bình luận. Số liệu YouTube trễ 1 đến 2 ngày: nói rõ khoảng ngày.
- **Bằng trình duyệt**: Studio → Số liệu phân tích (Analytics).
- Chép số thật vào báo cáo, phân tích theo `social-media-analyzer`. Không bịa số.

## Sửa video, mô tả kênh, ảnh bìa bằng API
- `op=video_sua video=<mã> tieu_de="..." mo_ta="..." the="a, b, c"` (tiêu đề tối đa 100 ký tự; kết quả có bản trước và sau để báo người dùng).
- `op=kenh_sua mo_ta="..." tu_khoa="..."` (mô tả tối đa 1.000 ký tự).
- `op=anh_bia duong_dan=<banner-youtube-2560x1440.png>` (PNG hoặc JPG, tối đa 6 MB). Sau 5 phút mở trang kênh bằng trình duyệt kiểm lại.
- Mọi việc sửa đều qua thẻ duyệt theo mức tự động. Đổi tên kênh, handle, ảnh đại diện: trình duyệt (mục Dựng kênh).

## Nối YouTube API (một lần cho mỗi kênh)
1. Hỏi người dùng: "Anh muốn nối API YouTube cho kênh <tên> không? Nối rồi em trả lời bình luận, kiểm duyệt, làm báo cáo bằng cổng chính thức của Google, an toàn hơn bấm trình duyệt. Anh chỉ cần bấm Cho phép một lần."
2. `tisa_youtube_do op=trang_thai`. `co_oauth_client: false` thì giao **Đạt Đấu Nối** làm phần "YouTube API" trong `dq-ho-tro-ket-noi` (tạo hoặc dùng lại dự án Google Cloud, bật API). Đã có (thường dùng lại khóa của Google Drive) thì chỉ cần kiểm dự án đã bật **YouTube Data API v3** và **YouTube Analytics API**.
3. `op=dang_nhap` → mở địa chỉ nó trả về bằng **Trình duyệt TISA của đúng tài khoản Google sở hữu kênh** (`tisa_browser_look op=open url=...`), rồi `tisa_browser_do op=wait_user` cho người dùng: chọn tài khoản, chọn đúng kênh (tài khoản nhiều kênh), tick đủ ô quyền, bấm Cho phép. Gặp "Google chưa xác minh ứng dụng" thì bấm Nâng cao → Đi tới (ứng dụng của chính người dùng).
4. `op=dang_nhap_xem` báo đã nối kênh nào. Nhiều kênh: nối lần lượt, `op=chon_kenh kenh=<tên>` chọn kênh mặc định, các lệnh khác nhận `kenh=<tên>`.
5. Ghi vào sổ tay kênh: đã nối API ngày nào. Ứng dụng Google ở chế độ thử nghiệm thì **khoảng 7 ngày phải bấm Cho phép lại**: gặp `LOI_DANG_NHAP` thì làm lại bước 3, nhắc người dùng muốn bỏ việc này thì đưa ứng dụng lên chế độ chính thức (Google xét duyệt).

**Hạn mức**: 10.000 điểm mỗi ngày, đặt lại khoảng 14 đến 15 giờ chiều giờ Việt Nam. Đọc bình luận 1 điểm, trả lời, kiểm duyệt, gửi chat, sửa 50 điểm, đọc chat live 5 điểm mỗi lần. Công cụ giữ dư 1.000 điểm và giới hạn 150 câu trả lời mỗi kênh mỗi ngày.
