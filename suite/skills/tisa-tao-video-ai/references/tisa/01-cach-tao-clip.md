# Chặng 1: Chọn cách tạo ảnh và clip

Chỉ hỏi **lần đầu**. Chọn xong ghi vào `~/.autovideo/ho-so.md` dòng `cach_tao` (xem mục 1). Lần sau dùng luôn, chỉ báo một dòng.

## 1. Tin hỏi
> Anh/chị muốn em tạo clip bằng cách nào? Em đề xuất A hoặc B:
> A) ✅ **API SnapGen**: nạp credit ở snapgen.ai, dán khóa một lần. Có Veo 3.1 Lite, Omni 1.2 Flash (tới 15 giây, sửa được video có sẵn) và ảnh Nano Banana, chạy ngầm, làm song song nhiều cảnh. Hợp người đang dùng TISA BOT.
> B) ✅ **Google Flow nhanh (gflow)**: dùng gói Google AI (Pro/Ultra) hoặc tín dụng Flow anh/chị đang có. Cài gflow một lần, anh/chị đăng nhập Google một lần, sau đó máy chạy ngầm (không mở cửa sổ) tự tạo ảnh nhân vật, ảnh khung đầu, clip Veo Lite và tự tải về. Khoảng 2 phút một clip, làm lần lượt.
> C) **Em điều khiển Chrome trên Google Flow**: em mở một cửa sổ Chrome riêng và bấm từng nút như người. Chậm hơn, dễ kẹt khi Flow đổi giao diện; dùng khi A và B không được.
> D) **Gemini API**: khóa lấy ở Google AI Studio; tạo video Veo cần bật thanh toán trên Google Cloud.
> E) **Anh/chị tự bấm**: em đưa sẵn prompt từng cảnh + hướng dẫn, anh/chị tạo xong thả clip vào thư mục là em dựng.
> ✅ Em đề xuất: ⟨máy có khóa SnapGen thì A; không có mà có tài khoản Flow thì B; B lỗi mãi thì C; không có gì thì E⟩

Ghi vào hồ sơ: `cach_tao: snapgen | gflow | chrome-flow | gemini | tu-bam`. Có thể chọn hai cách (ví dụ ảnh bằng gflow, clip bằng SnapGen). Ghi cả hai.

## 2. Đặt khóa API (A SnapGen, D Gemini, giọng ElevenLabs, HeyGen)
Không bao giờ nhận khóa trong chat. Làm thế này:
1. Chạy `python3 "<thư mục skill>/scripts/tisa/tao_ai.py" mo-tep-khoa`. Lệnh tạo tệp `~/.tisa-video/khoa.env` (quyền chỉ chủ máy đọc) có sẵn các dòng trống và mở tệp bằng trình soạn văn bản.
2. Học viên dán khóa sau dấu `=`, lưu tệp, gõ "xong".
3. Chạy `tao_ai.py kiem` để xác nhận khóa đọc được (lệnh chỉ in 4 ký tự cuối của khóa).

Lấy khóa ở đâu (chỉ dẫn bằng lời, học viên tự làm):
| Khóa | Lấy ở | Ghi chú |
|---|---|---|
| `GEMINI_API_KEY` | aistudio.google.com → Get API key | Ảnh và phân tích video mẫu dùng hạn mức miễn phí. Veo qua API cần bật thanh toán; giá tính theo giây video, xem trang giá của Google |
| `SNAPGEN_API_KEY` | snapgen.ai → tài khoản → API | Trả bằng credit. TISA BOT đã có ô dán ở Kết nối > snapgen |
| `ELEVENLABS_API_KEY` | elevenlabs.io → Profile → API Keys | Cho giọng cố định (chặng 5) |
| `HEYGEN_API_KEY` | app.heygen.com → Settings → API | Cho avatar nói bằng giọng cố định (chặng 5) |

## 3. Lệnh tạo dùng chung (A, B, D)
Tất cả qua `scripts/tisa/tao_ai.py` (gõ `--help` để xem đủ):
```
tao_ai.py kiem                                   # có khóa nào, máy có gì
tao_ai.py mo-hinh gemini                         # liệt kê model Gemini/Veo khóa này dùng được
tao_ai.py so-du snapgen                          # số credit SnapGen còn lại
tao_ai.py anh  --nguon snapgen|gflow|gemini -p prompt.txt --tham-chieu a.png b.png --ti-le 9:16 -o assets/kol-1.png
tao_ai.py video --nguon snapgen|gflow|gemini -p C01.txt --khung-dau C01.png --ti-le 9:16 --dai 8 -o clips/C01-v1.mp4
```
- **Trước khi lập dự toán**: chạy `mo-hinh gemini` hoặc `so-du snapgen`. Tên model và giá đổi liên tục; không tin con số trong tài liệu.
- **SnapGen hay đổi luật gọi API** (12/2026 đã bỏ `veo-3.1-fast`, `nano-banana-2`, `nano-banana-pro`). Đầu mỗi dự án dùng SnapGen chạy `tao_ai.py kiem-snapgen --neu-qua 7` (miễn phí, không cần khoá): mã 0 là không đổi; mã 1 (tài liệu đổi) hoặc 2 (code đang gọi thứ SnapGen đã bỏ) thì đọc báo cáo và **báo học viên** trước khi lập dự toán. `tao_ai.py mo-hinh snapgen` in danh sách model đang dùng được. Thấy khối **BÁO HỌC VIÊN** (script SnapGen tự kiểm tài liệu docs.snapgen.ai mỗi 7 ngày) thì chuyển lại cho học viên bằng lời dễ hiểu (model nào bỏ/thêm, độ dài, giá) trước khi tạo tiếp; báo cáo đầy đủ ở `~/.tisa-video/snapgen-api-bao-cao.md`.
- **Luật SnapGen hiện tại** (docs.snapgen.ai, kiểm 12/12/2026):
  - Ảnh `/generate_image`: `nano-banana-2.1` (mặc định), `nano-banana-3` (đẹp nhất, tới 8K), `nano-banana-2-lite`.
  - Clip `/video-gen/veo`: chỉ còn `veo-3.1-lite` (4/6/8 giây, có tiếng; mặc định khi có khung đầu) và `omni-1.2-flash` (3-15 giây; khung đầu + khung cuối thì tối đa 10 giây; mặc định khi đưa ảnh nhân vật/sản phẩm bằng `--tham-chieu` hoặc độ dài khác 4/6/8). Model khác trả 400 `MODEL_NOT_SUPPORTED_BY_GOOGLE`, không trừ credit; Veo Lite bị tắt thì script tự đổi sang Omni.
  - Giá Omni: 3 credit/giây tới 10 giây, từ giây 11 là 6 credit/giây (8 giây = 24, 10 giây = 30, 15 giây = 60).
  - **Sửa video** (đổi người/trang phục, giữ chuyển động): `tao_ai.py video --nguon snapgen --tham-chieu-video goc.mp4 --tham-chieu 02-nhan-vat/neo.png -p Cxx-sua.txt -o 04-clip-goc/Cxx-vN.mp4`. Omni 1.2 Flash chế độ ingredient, clip ra dài bằng video nguồn (≤15 giây, dài hơn thì cắt trước), **54 credit cố định**. Tài liệu chưa ghi rõ có nhận ảnh nhân vật cùng video không: lần đầu chạy thử 1 cảnh, SnapGen báo lỗi thì bỏ `--tham-chieu`, tả nhân vật trong prompt.
  - Tải tệp lên `/uploads` miễn phí (ảnh ≤20 MB, video ≤100 MB, link sống 7 ngày); script tự nhận loại tệp theo nội dung.
- Lệnh `video` **tốn tiền thật**: chỉ chạy sau "OK làm" (Cổng 2), và lần đầu chỉ chạy 1 cảnh (Cổng 3).
- Lệnh tự chờ, tự tải về, in đường dẫn tệp. Bị lỗi: đọc thông báo (hết credit, khóa sai, nội dung bị chặn) và báo học viên 3 dòng: đã làm gì, kẹt ở đâu, cần gì.
- Gemini API chưa bật thanh toán: ảnh vẫn chạy, video báo lỗi quyền. Đề xuất chuyển clip sang A hoặc B.

### Cách B: gflow (Google Flow chạy ngầm)
gflow-cli là công cụ mã nguồn mở (MIT, không phải của Google), dùng chính phiên đăng nhập Flow của học viên nên điều khoản của Google áp dụng; nói rõ điều này với học viên khi họ chọn B.
```
tao_ai.py gflow-cai          # một lần: venv riêng ~/.tisa-video/gflow + Chromium ẩn (~100 MB), cần Python 3.11+
tao_ai.py gflow-dang-nhap    # một lần: mở Chrome, HỌC VIÊN tự đăng nhập Google, vào tới ô gõ prompt của Flow là cửa sổ tự đóng
tao_ai.py so-du gflow        # tài khoản + tín dụng Flow còn lại
tao_ai.py anh   --nguon gflow -p C01.txt --tham-chieu 02-nhan-vat/neo.png -o 03-anh-khung/C01-v1.png
tao_ai.py video --nguon gflow -p C01-video.txt --khung-dau 03-anh-khung/C01-v1.png -o 04-clip-goc/C01-v1.mp4
```
- Video mặc định Veo 3.1 Lite (từ 07/12/2026 Flow đã ngừng Veo Fast/Quality), khoảng 10 tín dụng một clip 8 giây; hết tín dụng thì gflow tự dừng trước khi tạo (không mất gì). Xem số dư: `so-du gflow` (trên Mac lệnh này mở Chrome vài giây).
- **Chạy ẩn hoàn toàn** khi: clip dọc 9:16 + Veo Lite + ảnh khung đầu trên máy, không `--max-credits`, không `--end-frame`; ảnh 0-1 tham chiếu. Khác những kiểu này (16:9, model khác, `--max-credits`) gflow sẽ mở cửa sổ Chrome lên màn hình. Mọi lệnh dùng chung một dự án Flow (`~/.tisa-video/gflow-du-an.txt`).
- Ảnh có ảnh tham chiếu (tối đa 4) đi đường i2i, giữ mặt nhân vật. Ảnh và clip Flow có dấu ✦ / "Veo" nhỏ ở góc như khi làm tay trên Flow.
- **Không bật cửa sổ Chrome**: gflow được đặt chạy ẩn (`GFLOW_CLI_BROWSER_VISIBILITY=headless`, `tao_ai.py gflow-cai` và TISA BOT tự ghi). Tạo ảnh, clip thì đi qua Studio (`che_do: "gflow"`) hoặc `tao_ai.py --nguon gflow`, **không gõ `gflow` trần** trong chat; nếu buộc phải gõ thẳng (xem `--help`, `character`, `r2v`) thì luôn thêm `--browser-visibility headless`, không dùng `--max-credits`, không gọi `gflow credits`/`auth status` để dò (muốn biết số dư dùng `tao_ai.py so-du gflow`). Chỉ `gflow-dang-nhap` mới mở cửa sổ cho học viên đăng nhập.
- **Tải video lên Flow** (đổi người, đổi trang phục giữ chuyển động, nối dài clip): lần đầu Flow đòi **chủ tài khoản** đồng ý điều khoản (xác nhận có quyền dùng video). gflow cố ý bắt chính chủ gõ trong Terminal: **không** tự chạy `gflow auth accept-upload-terms`, không giả Terminal, không bấm hộp thoại thay, không dùng `--profile default`. Chạy `tao_ai.py gflow-dong-y` (trong TISA BOT: `POST /tisa-video/api/gflow {lam: "dong_y_tai_video"}` hoặc nút "📝 Đồng ý tải video lên" ở Studio): máy mở sẵn Terminal, nhắn chủ tài khoản đọc rồi gõ đúng tên hồ sơ gflow, Enter. Chỉ một lần cho mỗi hồ sơ, sau đó mọi lần tải video tự chạy, không hỏi lại. Chưa tốn tín dụng.
- **Sửa video** (đổi người, đổi trang phục mà giữ chuyển động của clip nguồn): có khoá SnapGen thì dùng SnapGen `--tham-chieu-video` (ở trên, 54 credit, không cần Flow); dùng Google Flow thì luôn chạy `flow.py sua-video --nguon <clip.mp4 | mã clip Flow> --anh 02-nhan-vat/<neo>.png --tep 01-kich-ban/prompts/Cxx-sua.txt --canh Cxx` (cần ngân sách `flow.py ngan-sach N` như bấm tạo). Lệnh thử `gflow video edit` trước (chạy ngầm). gflow 0.117.0 hay báo **"Flow UI selector drift: the model picker (arrow_drop_down) is missing in the settings pane"** (mã 23, Flow đổi giao diện sửa video): lệnh tự so số dư Flow trước và sau, **chưa bị trừ** thì tự chuyển sang cửa sổ **Chrome Google Flow** (tải video nguồn + ảnh nhân vật lên, gõ prompt, bấm tạo một lần, chờ rồi tải về `04-clip-goc/Cxx-vN.mp4`); **đã bị trừ** hoặc không đọc được số dư thì dừng, không làm lại (khỏi trừ hai lần), mở thư viện Flow xem clip đã có chưa rồi `flow.py tai --canh Cxx`. Lỗi khác của gflow thì không chuyển, đọc lỗi rồi báo học viên. Mã thoát: 3 = cần chủ tài khoản (Flow hỏi quyền dùng video: chủ TỰ bấm trong cửa sổ Chrome, xong chạy lại với `--chi-chrome --bo-tai-len`; hoặc gflow đòi `accept-upload-terms`: `tao_ai.py gflow-dong-y`), 4 = chưa có ngân sách, 5 = lỗi / trang chưa mở dự án Flow / không thấy ô tải lên (làm tay bằng `nhin`, `bam`, rồi chạy lại với `--chi-chrome`). `--chi-chrome` bỏ qua gflow; `--chi-chuan-bi` tải lên + gõ prompt rồi dừng trước khi tạo (lần đầu nên dùng để xem ảnh chụp `_tam/sua-video-*.png`).
- Một tài khoản chỉ chạy **một lệnh gflow một lúc**: làm lần lượt từng cảnh, không chạy song song (lệnh sau tự chờ lệnh trước).
- Lỗi có chữ "chưa tốn tín dụng" là chưa mất gì. Lỗi đăng nhập: chạy lại `gflow-dang-nhap`. CAPTCHA, mua tín dụng: dừng, gọi học viên.
- Trong TISA BOT: Studio `che_do: "gflow"` làm hết ảnh tham chiếu, ảnh khung đầu, clip; cài và đăng nhập bằng `POST /tisa-video/api/gflow {lam: "cai" | "dang_nhap"}`.

## 4. Cách C: điều khiển Chrome trên Google Flow (tự động, cách thứ ba)
Làm đúng `references/tisa/flow-tu-dong.md`: mở Chrome riêng bằng `scripts/mo_chrome.py`, học viên đăng nhập 1 lần, rồi em tự làm bằng `scripts/tisa/flow.py` (nhìn trang, bấm, gõ prompt, đưa ảnh, bấm tạo trong ngân sách đã duyệt, chờ, tải về đúng tên). Dùng được cho cả ảnh (5 mẫu KOL, ảnh khung đầu) lẫn clip.
Trong TISA BOT: clip đi qua luồng tự làm của Studio, ảnh làm bằng công cụ Trình duyệt TISA (mục cuối của `flow-tu-dong.md`).
Gặp CAPTCHA, "hoạt động bất thường", hộp đồng ý quyền hình ảnh, hết tín dụng: **dừng và gọi học viên**, không tự bấm.

## 5. Cách E: gói sản xuất (tự bấm)
Theo `references/08-dieu-khien-cong-cu.md` mục 8. Mỗi cảnh một tệp `goi-san-xuat/canh-NN.txt` có prompt ảnh, prompt video, ảnh khung đầu, tên tệp xuất. Học viên tạo xong thả vào `clips/`, gõ "xong" là em kiểm và dựng.

## 6. Ghi lại
`~/.autovideo/ho-so.md`:
```
cach_tao_anh: gflow
cach_tao_clip: snapgen
model_clip_uu_tien: ⟨tên model thấy được lúc kiểm⟩
```
