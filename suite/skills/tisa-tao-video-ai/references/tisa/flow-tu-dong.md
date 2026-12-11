# Tự làm trên Google Flow bằng trình duyệt (ảnh + clip, tự tải về)

Dùng khi học viên chọn cách C (điều khiển Chrome trên Flow) ở chặng 1. Cách B (gflow, chạy ngầm) xem `01-cach-tao-clip.md` mục 3. Em điều khiển Chrome của chính học viên, đã đăng nhập tài khoản Google có Flow (gói Google AI Pro/Ultra hoặc tín dụng Flow). Em tự làm: tạo **5 mẫu KOL/KOC**, **ảnh khung đầu** từng cảnh, **clip demo**, **cả lô clip**, tải hết về đúng thư mục dự án để dựng. Học viên chỉ đăng nhập một lần và bấm những gì em không được bấm (CAPTCHA, mua tín dụng, đồng ý điều khoản).

Công cụ: `scripts/tisa/flow.py` (chỉ cần Python có sẵn) + `scripts/mo_chrome.py`. Hồ sơ giao diện Flow, lỗi hay gặp: `tools/flow.md`. Nguyên tắc chung: `references/08-dieu-khien-cong-cu.md`.
Trong TISA BOT: làm theo mục cuối (dùng Trình duyệt TISA, không dùng `mo_chrome.py`).

## 0. Thư mục dự án (làm ĐẦU TIÊN, trước mọi lệnh khác)
`flow.py du-an "Tên video"` tạo một thư mục dự án chuẩn và ghi nhớ nó; mọi tệp tải từ Flow tự vào đây, **không bao giờ bật hộp "Lưu thành" của máy, không rải tệp ra Tải về/Desktop**.
Ở Bộ Não (TISA BOT) thư mục nằm trong `04-ket-qua/YYYY-MM/YYYY-MM-DD-ten-video/`; ngoài TISA BOT thì `~/Movies/TISA Video/…` (Windows: `Videos`).
```
00-phieu.md       phiếu dự án + tiến độ (đánh dấu từng bước)
01-kich-ban/      kịch bản, lời thoại · prompts/C01.txt …
02-nhan-vat/      ảnh neo nhân vật, sản phẩm, logo · mẫu KOL
03-anh-khung/     ảnh khung đầu: C01-v1.png …
04-clip-goc/      clip Flow tải về: C01-v1.mp4 (làm lại → v2, không ghi đè)
05-am-thanh/      giọng đọc, nhạc, hiệu ứng
06-dung/          ghi mã dự án Trình dựng, bản nháp
07-thanh-pham/    video giao + ảnh bìa + caption
_tai-ve-flow/     tệp tải chưa rõ cảnh (`flow.py xep` tự xếp)
_tam/             mốc, ảnh chụp màn hình, tệp tạm
nhat-ky.jsonl     tự ghi: tệp nào tải lúc nào, từ trang Flow nào
```
Làm tiếp dự án cũ: `flow.py du-an --dung "<thư mục>"`. Xem đang dùng dự án nào: `flow.py du-an`.
**Tải về**: luôn bằng `flow.py tai --canh Cxx` (script bấm nút Tải của Flow, chọn bản gốc, bắt tệp ngay trong trang rồi ghi đúng chỗ). Lỡ bấm nút Tải bằng `bam` thì tệp vẫn được bắt vào `_tai-ve-flow/`; chạy `flow.py xep`.

## 1. Mở Flow (lần đầu)
1. `python3 "<skill>/scripts/mo_chrome.py" flow1 --url https://labs.google/fx/tools/flow` → một cửa sổ Chrome riêng hiện ra.
2. Nhắn học viên: "Anh/chị đăng nhập tài khoản Google có Flow trong cửa sổ Chrome vừa mở, xong gõ **đăng nhập xong** nhé. Em không nhìn và không lưu mật khẩu."
3. `flow.py kiem` → `dang_nhap: true`, đúng trang Flow. Google có thể chuyển Flow sang `flow.google.com`: trang `flow.google.com/about` (có nút Sign in / Get started) nghĩa là **chưa đăng nhập**. Mở menu ảnh đại diện để đọc **email và số tín dụng**, báo học viên một dòng để xác nhận đúng tài khoản.
4. `mo_chrome.py flow1 --an` cho cửa sổ chạy ngầm. Cần học viên bấm gì thì `--hien`.
Nhiều tài khoản: `flow2`, `flow3`… rồi thêm `--luong flow2` vào mọi lệnh `flow.py`.

## 2. Vòng một thao tác (lặp tới khi xong)
1. `flow.py nhin -o <dự án>/_tam/man-hinh.png` → đọc chữ trang và danh sách `[n]`; khi chưa chắc thì **mở ảnh chụp ra xem**.
2. Chọn đúng MỘT thao tác theo ý nghĩa nhãn (không đoán vị trí): `bam n`, `go n "…"` hoặc `go n --tep prompts/C01.txt`, `phim Escape`, `cuon xuong`, `dua-anh tep.png`, `cho 10`.
3. `nhin` lại để kiểm bằng chứng (ô đã có chữ, ảnh đã hiện thu nhỏ, chế độ đã đổi). Số `[n]` chỉ đúng cho lần `nhin` gần nhất.
4. Kẹt một chỗ 3 lần: `nhin -o`, xem ảnh, đổi cách khác; vẫn kẹt thì báo học viên 3 dòng (đang ở đâu, kẹt gì, cần gì).
Mã thoát **3** = cần học viên (đăng nhập, CAPTCHA, xác minh): dừng, `mo_chrome.py flow1 --hien`, nhắn học viên làm, chờ họ gõ "xong". Mã **4** = rào chặn: đọc lý do, không tìm cách vòng. Mã **5** = Flow báo lỗi hoặc hết giờ chờ.

## 3. Ngân sách bấm tạo (khóa an toàn tín dụng)
`flow.py bam n --tao` chỉ chạy khi còn ngân sách. Đặt ngân sách bằng đúng số lần học viên đã duyệt:
- 5 mẫu KOL: báo trước "tạo 5 ảnh, khoảng ⟨n⟩ lần bấm", học viên đồng ý → `flow.py ngan-sach 5 --dat-lai`.
- Sau "OK làm" (Cổng 2): ngân sách = số ảnh khung đầu + 1 clip demo. Sau "làm tiếp" (Cổng 3): cộng thêm số clip còn lại (+ tối đa 20% để làm lại cảnh hỏng, nói rõ với học viên).
Script cũng chặn bấm tạo lần hai trong 2 phút (Flow có thể đang dựng). Chỉ dùng `--tao-lai` khi trang báo rõ thất bại và thư viện không có kết quả.

## 4. Chuẩn bị trên Flow (không tốn tín dụng)
- Chưa có dự án: bấm "New project" / "Dự án mới". Đặt tên theo dự án nếu ô tên hiện ra.
- Khung soạn mặc định ở chế độ **Tác nhân** (trợ lý của Flow): tắt để hiện bảng cài đặt ảnh/video.
- Mở **Settings / bánh răng**: chọn đúng loại (Hình ảnh hoặc Video), model (theo kế hoạch), **tỉ lệ khung** (9:16 dọc / 16:9 ngang), **số kết quả mỗi lần = 1** (5 mẫu KOL có thể để 4 rồi chọn), độ dài clip.
- Nhãn "Hình ảnh"/"Video" có ở cả thanh bên và bảng cài đặt: chọn cái trong bảng cài đặt (thường là cái sau).

## 5. Việc 1: Tạo ảnh (5 mẫu KOL, ảnh khung đầu, nhân vật trong bối cảnh)
Mỗi ảnh:
1. Bảng cài đặt: loại **Hình ảnh**, model ảnh (Nano Banana), tỉ lệ đúng.
2. Có ảnh tham chiếu (ảnh neo nhân vật, ảnh sản phẩm): bấm nút thêm ảnh / "Thành phần" / dấu +, chọn Tải lên, `flow.py dua-anh assets/neo.png assets/sp.png`, chờ ảnh thu nhỏ hiện ra (`nhin`).
3. `flow.py go <ô prompt> --tep prompts/anh-kol-1.txt` (prompt viết theo `references/13-anh-nhan-vat-chan-that.md`, không có chữ tiếng Việt trong ảnh).
4. `flow.py moc -o <dự án>/_tam/moc.json` → `flow.py bam <nút tạo> --tao`.
5. Nhiều ảnh một lần (mẫu KOL): `flow.py tai --loai anh --moc <dự án>/_tam/moc.json --so <số kết quả> --canh kol1 --cho 300` → `02-nhan-vat/KOL1-mau1-v1.png`…
   Một ảnh (ảnh khung đầu cảnh Cxx): bấm mở ảnh mới (trang chi tiết có nút Tải) rồi `flow.py tai --canh Cxx --co anh --cho 300` → `03-anh-khung/Cxx-v1.png` (bản gốc 2K).
6. **Mở từng ảnh ra xem**: đúng người, đúng sản phẩm, không chữ lạ, tay chân bình thường. Hỏng thì sửa prompt rồi làm lại (tốn thêm 1 lần, báo học viên).
5 mẫu KOL: lặp 5 lần với 5 prompt khác hẳn nhau, rồi ghép tờ chọn bằng `scripts/tisa/ghep_luoi.py`.

## 6. Việc 2: Tạo clip (demo 1 cảnh, rồi cả lô)
Mỗi cảnh `Cxx`:
1. Bảng cài đặt: loại **Video**, model theo kế hoạch (Veo/Omni), tỉ lệ, độ dài, số kết quả = 1.
2. Có ảnh khung đầu: chế độ **Khung hình / Frames to Video**, bấm ô "Bắt đầu" / khung đầu, chọn Tải lên, `flow.py dua-anh assets/Cxx.png`; Flow hỏi cắt ảnh thì bấm "Cắt và lưu" / "Crop and save". **Kiểm ảnh thu nhỏ đúng là ảnh của cảnh này** (Flow hay giữ ảnh cảnh trước: gửi nhầm là mất tín dụng).
3. `flow.py go <ô prompt> --tep prompts/Cxx.txt` (nguyên văn prompt đã duyệt). Kiểm dòng "Đã gõ" không có cảnh báo.
4. `flow.py moc -o <dự án>/_tam/moc.json` → `flow.py bam <nút tạo> --tao`.
5. `flow.py tai --canh Cxx --moc <dự án>/_tam/moc.json --cho 600` → `04-clip-goc/Cxx-v1.mp4` (tự chờ clip xong, tự mở clip mới, bấm Tải bản gốc, bắt tệp; làm lại cảnh thì ra v2). Muốn bản nét hơn: `--co 1080p`.
6. Kiểm clip ngay theo `references/08-dieu-khien-cong-cu.md` mục 4 (tờ khung, chép lời, so giọng, so màu). Hỏng thì sửa nguyên nhân rồi làm lại.
7. Ghi `tien-do.md`: cảnh, model, giờ, số lần tạo đã dùng / ngân sách.
Demo (Cổng 3) chỉ làm **1 cảnh khó nhất**. Cả lô: tối đa 6 cảnh một lượt, nghỉ 1–2 phút giữa các cảnh, báo tiến độ ngắn sau mỗi cảnh ("Xong 3/8 cảnh, đang làm C04").
Clip thiếu tiếng hoặc có cảnh khác Flow gửi kèm: không nhận, kiểm thư viện của dự án Flow trước khi tạo lại.

## 7. Dừng và gọi học viên khi
CAPTCHA, "hoạt động bất thường", "Verify it's you" · trang đăng nhập · hộp đồng ý điều khoản hoặc quyền hình ảnh/giọng · hết tín dụng hoặc trang mời mua gói · bị chặn nội dung 3 lần cùng cảnh. Script chặn sẵn việc bấm mua, nâng gói, thanh toán, xóa, chia sẻ, đăng xuất, gõ vào ô mật khẩu. **Không tìm cách vòng.**

## 8. Xong việc
Chỉ ngắt kết nối (script tự ngắt sau mỗi lệnh). Không tắt Chrome của luồng nếu học viên chưa bảo. Nhắc học viên: làm xong video thì tắt cửa sổ Chrome ngầm (`mo_chrome.py --liet-ke` để xem).

## Trong TISA BOT
Flow luôn làm trên **một cửa sổ riêng tên "Chrome Google Flow"**: Chrome thật, hồ sơ riêng, đăng nhập Google một lần là giữ mãi. TISA BOT tự tạo nó và ghi luồng `flow1` cho `flow.py`.
- **KHÔNG** làm Flow trong khung Trình duyệt bên phải ô chat ("Trình duyệt ô chat"): nó chạy ẩn, Google chặn đăng nhập, trang đăng nhập hiện trống. **KHÔNG** dùng "Chrome của anh" (mở tab lạ, phải xin duyệt). Không đổi qua lại giữa các trình duyệt.
- **Mở / đăng nhập**: `POST /tisa-video/api/studio/<id>/flow {lam: "mo"}` (hoặc chạy `flow.py kiem`: cửa sổ đang tắt thì tự bật). Chưa đăng nhập (`dang_nhap: false`, hay trang `flow.google.com/about`): nhắn học viên đăng nhập Google **trong cửa sổ "Chrome Google Flow" vừa hiện trên màn hình** (không phải tab Chrome khác, không phải khung bên phải ô chat), xong gõ "xong". Chỉ cần làm một lần cho máy này.
- **Clip**: luồng tự làm clip của Studio (`POST …/tao {viec: "video", ids: [...]}` với `che_do: "flow"`): tự bấm, tự chờ, tự bấm Tải và bắt tệp (không hộp Lưu), gắn đúng cảnh trên chính cửa sổ đó. Clip nằm trong Studio; khi xong cả lô, chép bản lưu trữ sang `04-clip-goc/Cxx-v1.mp4` của thư mục dự án (`cp`), để thư mục dự án luôn đủ mọi thứ.
- **Ảnh** (5 mẫu KOL, ảnh khung đầu, mọi thao tác khác trên Flow): dùng `flow.py` (mục 2–6) chạy bằng lệnh máy: `python3 "<skill>/scripts/tisa/flow.py" nhin -o tam/flow.png` rồi xem ảnh chụp, `bam`, `go`, `dua-anh`, `moc`, `bam --tao`, `tai`. Mặc định `--luong flow1` = đúng cửa sổ "Chrome Google Flow". Ảnh tải về đưa vào Studio bằng `POST …/tai-len` (`cho=tt:<mã>` hoặc `cho=anh:<cảnh>`).
- Không dùng `tisa_browser_look` / `tisa_browser_do` cho Flow (chúng làm trên trình duyệt đang chọn ở ô chat, không phải cửa sổ Flow).
- Trước mỗi lần bấm tạo ảnh: nói rõ sẽ tạo mấy ảnh, đặt `flow.py ngan-sach N` đúng số học viên đồng ý.
