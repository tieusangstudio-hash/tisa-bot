# Thư viện graphic (26 mẫu + 6 kiểu nền)

Ảnh xem toàn bộ: [thu-vien-do-hoa.jpg](thu-vien-do-hoa.jpg) (tông đỏ đen) · [thu-vien-do-hoa-chu-vang.jpg](thu-vien-do-hoa-chu-vang.jpg) (cùng mẫu, đổi phong cách vàng). In lại danh sách: `python scripts/do_hoa.py --ds`. Vẽ lại ảnh theo phong cách khác: `python scripts/xem_mau.py --ra x.jpg --phong-cach pc.json`.

## Danh sách mẫu (tên dùng trong `do_hoa[].mau`)

- tieu-de: Thẻ tiêu đề 2 dòng, dòng 2 màu nhấn. kieu: toi | mau | sang
    ví dụ: {"dong1": "KINH DOANH", "dong2": "MỘT MÌNH?", "kieu": "toi"}
- tu-khoa: Một từ khóa lớn dạng viên thuốc, có icon
    ví dụ: {"chu": "GIAO VIỆC CHO AI", "icon": "robot"}
- the-viec (động): Lưới thẻ việc bật lần lượt theo lời (muc[].tu), có thể gạch ngang (gach_tu)
    ví dụ: {"cot": 3, "muc": [{"chu": "Viết bài", "icon": "viet"}, {"chu": "Làm hình", "icon": "anh"}, {"chu": "Dựng video", "icon": "video"}, {"chu": "Quảng cáo", "icon": "loa"}, {"chu": "Trả lời khách", "icon": "chat"}]}
- dau-moc: Con dấu đóng mạnh (QUÁ TẢI!, SAI LẦM!, ĐÃ XONG)
    ví dụ: {"chu": "QUÁ TẢI!", "xoay": -7}
- the-icon: Icon lớn + 2 dòng chữ (giải thích 1 ý)
    ví dụ: {"icon": "robot", "dong1": "GIAO BỚT VIỆC CHO", "dong2": "AI AGENT"}
- buoc (động): Bước số N + tiêu đề + thanh tiến trình chạy
    ví dụ: {"so": 1, "tieu_de": "Giúp AI hiểu", "phu": "CÔNG VIỆC CỦA MÌNH"}
- trich-dan: Thẻ trích dẫn nền màu nhấn, chữ lớn
    ví dụ: {"dong1": "XÂY BỘ NÃO AI", "dong2": "CHO DOANH NGHIỆP", "icon": "nao"}
- checklist (động): Danh sách tick đỏ theo lời; đổi tiêu đề khi đủ (doi_tu)
    ví dụ: {"tieu_de": "BỘ NÃO AI CỦA DOANH NGHIỆP", "tieu_de_sau": "BỘ KIẾN THỨC DÙNG CHUNG", "doi_tu": 0, "muc": [{"chu": "Sản phẩm"}, {"chu": "Giá bán"}, {"chu": "Khách hàng mục tiêu"}, {"chu": "Câu hỏi thường gặp"}]}
- so-do-nhanh (động): Icon trung tâm tỏa nhánh 2–4 thẻ (ve_tu: lúc vẽ nhánh)
    ví dụ: {"icon": "nao", "nhanh": [{"chu": "Nội dung", "icon": "viet"}, {"chu": "Video", "icon": "video"}, {"chu": "Quảng cáo", "icon": "loa"}, {"chu": "Tư vấn", "icon": "chat"}]}
- the-nhom (động): Thẻ đầu mục (nhãn nhỏ + tiêu đề + icon) và các việc con bật theo lời
    ví dụ: {"nhan": "AGENT", "tieu_de": "NỘI DUNG", "icon": "viet", "kieu": "toi", "muc": [{"chu": "Viết bài"}, {"chu": "Thiết kế hình"}, {"chu": "Lên lịch Fanpage"}]}
- dem-so (động): Số lớn chạy từ tu_so đến den_so + đơn vị + nhãn
    ví dụ: {"tu_so": 0, "den_so": 90, "don_vi": "%", "nhan": "việc lặp lại giao cho AI"}
- so-sanh (động): So sánh 2 cột TRƯỚC (đỏ ✗) – SAU (xanh ✓); cột phải hiện ở hien_tu
    ví dụ: {"trai": {"tieu_de": "TỰ LÀM", "muc": ["5 việc/ngày", "Thức khuya"]}, "phai": {"tieu_de": "CÓ AI AGENT", "muc": ["Giao việc", "Chỉ duyệt"]}}
- ten-chuc-danh: Thanh tên + chức danh (lower third)
    ví dụ: {"ten": "TIÊU SANG", "chuc_danh": "Founder Học Viện TISA"}
- mui-ten (động): Mũi tên nhún chỉ vào vật + nhãn (huong: xuong|len|trai|phai)
    ví dụ: {"chu": "BẤM VÀO ĐÂY", "huong": "xuong"}
- bieu-do-cot (động): Biểu đồ cột mọc lên (chay_tu)
    ví dụ: {"tieu_de": "THỜI GIAN MỖI NGÀY", "don_vi": "h", "cot": [{"nhan": "Tự làm", "gia_tri": 8}, {"nhan": "Có AI", "gia_tri": 2}]}
- dong-thoi-gian (động): Dòng thời gian 3–5 mốc sáng lần lượt
    ví dụ: {"moc": [{"nhan": "B1", "chu": "Gom dữ liệu"}, {"nhan": "B2", "chu": "Dạy AI"}, {"nhan": "B3", "chu": "Giao việc"}]}
- chu-sau-nguoi (SAU NGƯỜI): Chữ khổng lồ nằm SAU người (cần tách chủ thể). Đặt vi_tri 'tren'
    ví dụ: {"dong1": "AI", "dong2": "AGENT"}
- canh-bao: Băng cảnh báo ⚠ nền màu nhấn
    ví dụ: {"chu": "ĐỪNG LÀM ĐIỀU NÀY!"}
- bong-thoai: Bóng thoại câu hỏi/suy nghĩ, đuôi trái hoặc phải
    ví dụ: {"chu": "Làm sao để rảnh tay?", "duoi": "phai"}
- thong-bao: Thông báo kiểu điện thoại (tin nhắn, đơn hàng, comment)
    ví dụ: {"ung_dung": "Zalo", "tieu_de": "Khách mới", "noi_dung": "Anh ơi tư vấn em khóa học với!", "icon": "chat"}
- go-chu (động): Chữ hiện từng ký tự như đánh máy, có con trỏ
    ví dụ: {"chu": "Bạn chưa cần làm tất cả cùng lúc."}
- emoji-noi (động): Icon 3D lớn nảy nhẹ (cảm xúc/nhấn ý)
    ví dụ: {"icon": "lua", "co": 260}
- nut-cta (động): Nút kêu gọi hành động + bàn tay chỉ nhún
    ví dụ: {"chu": "ĐĂNG KÝ HỌC THỬ", "phu": "Link ở bình luận"}
- the-anh: Ảnh minh họa trong khung bo góc + chú thích (ảnh người dùng/nguồn có phép)
    ví dụ: {"anh": "", "chu": "Ảnh minh họa"}
- so-lon-nhan: Một con số/khẳng định cực lớn + dòng phụ (không chạy số)
    ví dụ: {"so": "3", "dong": "SAI LẦM KHI MUA NHÀ"}
- chu-khoa-2-tang: Chữ khóa 2 tầng phát sáng: dòng nhỏ trắng + dòng lớn màu nhấn (không nền, đặt ngang ngực)
    ví dụ: {"nho": "Bước đầu tiên", "lon": "XÂY DỰNG KÊNH"}

## Chọn mẫu theo câu nói (gợi ý của đạo diễn)

| Lời đang nói | Mẫu hợp |
|---|---|
| Câu hook, nêu vấn đề | `tieu-de`, `so-lon-nhan`, `chu-sau-nguoi`, `chu-khoa-2-tang` |
| Liệt kê việc, tính năng | `the-viec` (bật theo lời, có gạch ngang), `checklist`, `the-nhom` |
| Nhấn một ý/khẳng định | `tu-khoa`, `trich-dan`, `the-icon`, `emoji-noi` |
| Quá tải, sai lầm, cảnh báo | `dau-moc`, `canh-bao` |
| Quy trình, các bước | `buoc`, `dong-thoi-gian`, `so-do-nhanh` |
| Con số, kết quả | `dem-so`, `bieu-do-cot`, `so-lon-nhan` |
| Trước/sau, tự làm/có AI | `so-sanh` |
| Câu hỏi của khách, tình huống | `bong-thoai`, `thong-bao` |
| Giới thiệu người nói | `ten-chuc-danh` |
| Kêu gọi hành động cuối video | `nut-cta`, `mui-ten` |
| Ảnh minh họa có phép dùng | `the-anh` |

**Quy tắc đa dạng (đã duyệt):** một video ≥ 4 mẫu khác nhau, không dùng cùng một mẫu 2 lần liền nhau, cứ 3–5 giây có một sự kiện hình.

## Trường chung của một graphic trong kế hoạch

```json
{"mau": "checklist", "tu": 13.6, "den": 19.5, "vi_tri": "tren|giua|duoi|tren-trai|duoi-phai|[x,y]",
 "vao": "pop|truot-phai|truot-trai|truot-len|mo", "co": 1.0, "sau_nguoi": false,
 "sfx": "ten-sfx | false", "sfx_con": "ten-sfx cho từng mục", "noi_dung": { ... theo mẫu ... }}
```
- Mốc `tu`, `den` và mốc bên trong `noi_dung` (`muc[].tu`, `chay_tu`, `doi_tu`, `ve_tu`, `hien_tu`…) đều tính theo **giây video gốc**.
- Trình dựng **tự né mặt**: graphic đè mặt sẽ tự thu nhỏ để nằm gọn trên đầu, không đủ chỗ thì dời xuống dưới cằm (có in cảnh báo). Muốn cố ý để đè thì thêm `"cho_phep_de_mat": true`.
- Graphic rộng hơn vùng an toàn tự thu lại cho vừa (chừa 140 px bên phải cho nút TikTok/Reels).
- `sau_nguoi: true` → vẽ graphic phía SAU người (cần tách chủ thể). Mẫu `chu-sau-nguoi` mặc định đã là sau người.

## Hiệu ứng âm thanh mặc định
Mỗi mẫu tự có SFX phù hợp (vd `dau-moc` → `dap-manh`, `checklist` → `bam-chuot` mỗi lần tick + `dung` khi đủ, `dem-so` → `xu`). Bộ SFX trong `assets/sfx/` là âm tự tổng hợp, không vướng bản quyền: bam-chuot, chup-anh, chuyen-mo, dap-manh, dung, ket-follow, phep-mau, pop, pop-vut, sai, tien, ting, ting-lap-lanh, ve-but, vut-nhe, vut-sau, xu.
