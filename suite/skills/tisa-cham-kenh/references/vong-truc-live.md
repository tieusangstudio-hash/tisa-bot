# Vòng trực live (V4.73)

Dùng cho live **TikTok**, live **trang cá nhân Facebook** và chat live **YouTube**. Live trên **Fanpage** đi kênh Messenger chính thức (xem `tisa-truc-live-facebook`), không dùng vòng này.

Em trực như một nhân sự ngồi xem live: đọc chữ đang hiện trên trang live của tài khoản đã đăng nhập, trả lời trong ô bình luận. Không dùng thư viện đọc live ngầm, không dùng nick phụ để mồi bình luận.

## Ba lệnh dùng trong vòng

| Lệnh | Làm gì |
|---|---|
| `tisa_browser_look op=doc_live [cho=15] [cu_phap="chốt\|c "] [da_tra_loi="12,15"]` | Đọc bình luận **mới** trên tab live đang mở. Chờ tối đa `cho` giây cho có bình luận (0 đến 22). Trả về theo nhóm: CHỐT ĐƠN, XIN NHẮN RIÊNG, HỎI, CHÊ, CHÀO, KHÁC, RÁC; mỗi bình luận có số `#`. Tự ghi sổ ca, tự bỏ câu của chính mình, không đọc trùng kể cả khi trang tải lại. Số điện thoại khách hiện dạng che (`091****678`), số đầy đủ nằm trong sổ ca. |
| `tisa_browser_do op=gui_live text="..." tra_loi_cho="4,6"` | Gửi **một** bình luận vào ô bình luận live: tự tìm ô, gõ, kiểm chữ, Enter, giãn cách 8 đến 18 giây, tính vào trần gửi, xin duyệt đúng câu đó theo mức tự động. `tra_loi_cho` đánh dấu các bình luận `#` mà câu này trả lời. TikTok tối đa 150 ký tự, YouTube 200. |
| `tisa_browser_look op=tong_ket_live` | Tóm tắt ca: số bình luận, số người, khách chốt đơn (có số điện thoại đầy đủ trong tệp), câu chưa trả lời, các câu em đã gửi. Ghi ra tệp `.md` và trả đường dẫn. |

Các lệnh này chỉ có sau khi TISA BOT khởi động lại ở bản V4.73. Công cụ báo `LOI: op của tisa_browser_look chỉ là ...` (không có `doc_live`) thì báo người dùng khởi động lại TISA BOT; trong lúc chờ, trực theo cách cũ: `op=look` khung bình luận, `op=type` rồi `op=press key=Enter`.

## Trước live (5 phút)

1. **Sổ tay kênh** có đủ kịch bản live chưa: sản phẩm và mã, giá live, mã giảm, **số suất thật**, cú pháp chốt, kênh nhắn riêng (Zalo, Messenger, tin nhắn TikTok), giờ bắt đầu và kết thúc. Thiếu thì hỏi từng câu (A, B, C, D) theo `hoi-mo-dau.md`.
2. **Chốt với người dùng 3 điều** cho buổi này, ghi vào sổ tay:
   - Mức tự động (Mức 1 duyệt từng câu; Mức 2, 3 cần Trình duyệt TISA ở "Toàn quyền", em không tự đổi).
   - Trả lời ai: mặc định chốt đơn, xin nhắn riêng, câu hỏi; chào và khen thì gom.
   - Trần của ca: mặc định tối đa 40 câu mỗi giờ live (trần chung của nền tảng là 60 câu mỗi giờ, giữ dư cho việc khác). Tài khoản TikTok mới: 20 câu mỗi giờ.
3. **Đúng trình duyệt, đúng tài khoản**: `op=profiles`. Cần đổi thì `op=doi_trinh_duyet` (người dùng duyệt). Trình duyệt đang chạy ngầm vẫn trực được.
4. **Mở trang live** (`op=open`):
   - TikTok: `https://www.tiktok.com/@<id>/live`. Bị lỗi 403 thì mở trang hồ sơ rồi bấm vào ô LIVE.
   - Facebook cá nhân: bài live đang phát (từ trang cá nhân hoặc link người dùng đưa). Khung bình luận chọn "Mới nhất" nếu có.
   - YouTube: khung chat riêng `https://www.youtube.com/live_chat?is_popout=1&v=<mã video>`. Ở trang xem video thì đọc được nhưng không gửi được.
5. **Lần đọc đầu**: `op=doc_live cu_phap="<cú pháp chốt trong sổ tay, cách nhau bằng |>" dau=10`. Cú pháp được nhớ cho cả ca, không cần truyền lại. Lần đầu chỉ lấy 10 bình luận gần nhất, phần cũ hơn coi như đã qua.
6. Báo người dùng một dòng: "Em bắt đầu trực live <kênh>, mức <n>, tối đa <x> câu/giờ. Anh nhắn **dừng trực** bất cứ lúc nào."

## Một vòng

1. `op=doc_live cho=15`. Live vắng thì `cho=22` cho đỡ tốn lượt.
2. Chọn câu cần trả lời theo thứ tự: **CHỐT ĐƠN → XIN NHẮN RIÊNG → HỎI → CHÊ**. CHÀO, KHEN: mỗi 10 đến 15 phút gom một câu chung ("Chào cả nhà mới vào live ạ, áo A3 đang giá live 199k nha"). KHÁC: chỉ trả lời khi có ý hỏi mà công cụ chưa nhận ra. RÁC: không trả lời; Mức 3 và người dùng đã cho phép thì ẩn theo skill nền tảng.
3. **Soạn câu** theo mẫu trong `tra-loi-binh-luan.md`. Gộp người hỏi cùng một ý vào một câu, nhắc tên: "@Lan @Hoa dạ áo A3 giá live 199k ạ, chị nhắn riêng shop để em giữ size nha". Mỗi câu một ý, ngắn, không lặp y nguyên câu trước (đổi cách nói).
4. **Gửi**: `op=gui_live text="..." tra_loi_cho="<các số #>"`.
   - `CAN_DUYET` (Mức 1): nói người dùng câu sẽ gửi, chờ bấm Duyệt rồi gọi lại đúng lệnh kèm `duyet_id`. Đang chờ duyệt thì vẫn đọc tiếp (`doc_live`) để không sót khách, nhưng không gửi câu khác.
   - `TRAN_GUI_MXH` hoặc `NEN_TANG_BAO_LOI`: **dừng gửi** trên nền tảng đó ngay. Chuyển sang chỉ đọc và ghi sổ, báo người dùng nguyên văn thông báo.
   - `KHONG_THAY_O_BINH_LUAN`: tài khoản chưa đăng nhập, chủ live tắt bình luận, hoặc bị chặn bình luận. Báo người dùng, chỉ đọc tiếp.
5. Đã trả lời khách bằng đường khác (nhắn riêng, gọi điện) thì lần đọc sau thêm `da_tra_loi="<số #>"` để sổ ca không coi là còn nợ.
6. Quay lại bước 1.

## Chốt đơn trong live

- Trả lời công khai xác nhận: "@<tên> em ghi nhận chị chốt <mã> rồi ạ, bên em nhắn riêng ngay nha". **Không nhắc lại số điện thoại** khách viết công khai, không xin số công khai.
- Khách để số điện thoại công khai: khuyên nhẹ "chị ẩn bình luận có số giúp em để bảo mật nha, em đã ghi nhận rồi ạ".
- Hết suất thật thì nói hết, không nói "còn 3 suất" khi không đúng sổ tay.
- Nhắn riêng: TikTok chỉ khi hai bên theo dõi nhau hoặc khách cho phép, mời khách nhắn trước. Facebook cá nhân: tối đa một tin cho người chốt hoặc xin tư vấn. YouTube không có tin nhắn riêng: mời sang kênh đã chốt.

## Dừng vòng khi

- Công cụ trả `HET_LIVE` (live đã kết thúc hoặc chat bị tắt).
- Người dùng nhắn **dừng trực** (lời dặn khi việc đang chạy) hoặc bấm Dừng ngay (`DA_DUNG`).
- Hết giờ trực trong sổ tay, hoặc đủ trần ca đã chốt.
- Nền tảng cảnh báo hạn chế, tạm ngừng live, vi phạm nội dung: dừng gửi, chụp màn hình (`op=screenshot`), báo người dùng ngay.

Bị ngắt giữa chừng (hết lượt, khởi động lại máy): mở lại đúng trang live và gọi `op=doc_live`. Sổ ca vẫn còn, bình luận đã đọc không hiện lại, số `#` đánh tiếp.

## Sau live

1. `op=tong_ket_live`, đọc tệp `.md` nó trả về.
2. Chép tệp vào Bộ Não `04-ket-qua/cham-kenh/<nền tảng>/<YYYY-MM-DD>-live.md`, thêm phần em nhận xét:
   - Câu hỏi lặp nhiều nhất, đề xuất thêm vào kịch bản live lần sau.
   - Khách đã hỏi mà chưa được trả lời (để người dùng nhắn bù).
   - Khách chốt đơn cần gọi hoặc nhắn xác nhận.
3. Báo người dùng 3 đến 5 dòng: bao nhiêu bình luận, bao nhiêu chốt đơn, còn bao nhiêu câu nợ, đường dẫn báo cáo.
