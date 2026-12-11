# Chặng 2: Chọn 1 trong 15 dạng video

Khi học viên muốn làm video mới, **luôn liệt kê đủ 15 dạng** để họ chọn bằng số. Mỗi dạng là một công thức đã làm thật trong `formats/` (cấu trúc, nhịp, chia clip, kịch bản, prompt, lỗi hay gặp, hậu kỳ, dự toán). Học viên chọn dạng nào thì em làm đúng phong cách dạng đó.

**Trang xem trước 15 dạng (gửi kèm tin liệt kê):** mỗi dạng có một video mẫu ngắn làm bằng AI để học viên xem rồi mới chọn.
- Trong TISA BOT: gửi link `[▶ Bấm xem 15 dạng video](/tisa-video/dang-video/)`, **giữ nguyên dạng bắt đầu bằng `/`, không thêm `http://127.0.0.1:7777` hay tên miền**: bấm vào là mở đúng địa chỉ học viên đang dùng (127.0.0.1, IP, tên miền, Cloudflare).
- Ngoài TISA BOT (Claude, ChatGPT…): bảo học viên mở tệp `demo/index.html` trong thư mục bộ skill này (bấm đúp để mở bằng trình duyệt).
Câu gửi: "Anh/chị bấm ▶ xem video mẫu từng dạng ở trang này, ưng dạng nào gõ số dạng đó: ⟨link⟩".

Đã đọc Bộ Não Thứ 2 (`references/tisa/bo-nao-thu-2.md`): đánh ⭐ cho 2–3 dạng hợp doanh nghiệp nhất, mỗi dạng một lý do ngắn ở cuối tin. Chưa đọc: đánh ✅ cho dạng 3 (hợp bán hàng nhất).

## Tin liệt kê (gửi nguyên một tin)
> Anh/chị chọn **dạng video** muốn làm nhé (gõ số):
>
> **🛍 Bán hàng, giới thiệu**
> 1️⃣ **Nhân vật nói trước camera**: KOL nói thẳng vào máy, giới thiệu, giảng giải, kêu gọi (35–100 giây)
> 2️⃣ **Nhân vật nói + chữ sticker**: nói nhanh, chữ nhấn dày, nhạc sôi động (35–45 giây)
> 3️⃣ **Giới thiệu sản phẩm**: KOL cầm, mở, chỉ đúng chỗ sản phẩm thật của anh/chị (30–40 giây)
> 4️⃣ **Người mẫu thời trang**: thử đồ, khoe đồ theo nhạc hoặc nói review (20–45 giây)
> 5️⃣ **Hướng dẫn góc tay**: chỉ thấy tay, làm từng bước (nấu ăn, pha chế, làm đẹp, thủ công) (30–50 giây)
>
> **💬 Kể chuyện, phim**
> 6️⃣ **Hai nhân vật đối thoại**: mẹ–con, chủ–khách, hỏi–đáp mẹo (30–40 giây)
> 7️⃣ **Phim gia đình lồng giọng**: tình huống đời thường, giọng vùng miền (20–40 giây)
> 8️⃣ **Phim ngắn nhiều cảnh**: teaser drama có cú lật cuối, làm thành nhiều tập (10–20 giây)
> 9️⃣ **Phim ngắn theo nhạc**: kể bằng hình và nhạc, ít lời, cảm xúc mạnh (20–30 giây)
> 🔟 **Phim quảng cáo dài**: 5–6 nhân vật, dẫn từ nỗi đau tới lời mời (2–6 phút)
>
> **✨ Gây chú ý, cảm xúc**
> 1️⃣1️⃣ **Biến hóa một cú máy**: đổi bối cảnh, trang phục liền mạch, mở đầu "wow" (20–60 giây)
> 1️⃣2️⃣ **Cảnh drone + giọng đọc**: quê hương, hoài niệm, không khí (15–25 giây)
> 1️⃣3️⃣ **Chép chuyển động**: nhân vật của anh/chị nhảy, làm lại đúng động tác video mẫu (10–20 giây)
> 1️⃣4️⃣ **Hoạt hình, đồ họa giải thích**: người que, sơ đồ, quay màn hình, gần như không tốn tiền tạo hình (20–90 giây)
>
> **🔁 Có video mẫu**
> 1️⃣5️⃣ **Làm giống video mẫu**: gửi video anh/chị thích, em bóc cách kể và làm lại cho sản phẩm của mình
>
> ⭐ Hợp doanh nghiệp anh/chị: ⟨số⟩ vì ⟨…⟩ · ⟨số⟩ vì ⟨…⟩
> Chưa chắc chọn gì? Nói mục tiêu (bán hàng, kéo tin nhắn, xây thương hiệu, giải trí), em chọn giúp.

Học viên chọn nhiều số ("3 và 11"): làm dạng chính, dạng kia làm cảnh phủ (công thức có ghi cách kết hợp). Học viên gõ tên dạng riêng đã lưu ở `~/.autovideo/formats/` thì dùng luôn.

## Sau khi chọn: hỏi thêm theo dạng
Gửi **một tin** gồm: 1 câu nhắc lại dạng đã chọn và vì sao hợp, rồi các câu hỏi của dạng đó (đánh số, có gợi ý ✅). Điều gì đã biết từ Bộ Não hay tin trước thì **điền sẵn để họ xác nhận**, không hỏi lại. Xong: đọc kỹ tệp công thức, gửi Cổng 1 (dạng, phong cách hình, độ dài, nền tảng) và ghi `00-phieu.md`.

Cột "Bỏ chặng": chặng nào không cần cho dạng này thì bỏ qua (3 nhân vật, 4 bối cảnh/sản phẩm, 5 giọng).

| # | Dạng (tệp) | Hỏi thêm | Xin học viên gửi | Bỏ chặng |
|---|---|---|---|---|
| 1 | Nhân vật nói trước camera (`nhan-vat-noi-truoc-camera.md`) | Thông điệp chính 1 câu · lời kêu gọi (nhắn tin / đăng ký / mua) · một bối cảnh hay ✅ đi qua nhiều phòng · giọng: Bắc/Nam, giọng chuyên gia hay ✅ thân thiện · có cảnh phủ minh họa không | Ảnh nhân vật nếu đã có, logo, thông tin ưu đãi | — |
| 2 | Nhân vật nói + sticker (`nhan-vat-noi-do-hoa-sticker.md`) | Sản phẩm/khóa học/dịch vụ là gì · 3 ý nhấn cần hiện thành chữ to · lời kêu gọi · màu thương hiệu · nhịp ✅ nhanh hay vừa | Logo, bảng màu | — |
| 3 | Giới thiệu sản phẩm (`gioi-thieu-san-pham.md`) | Tên sản phẩm, giá, 3 điểm mạnh · dùng ở đâu (bếp, phòng tắm, bàn làm việc…) · KOL cầm, mở, chỉ chỗ nào · kêu gọi (giỏ hàng, nhắn tin) | **Ảnh thật sản phẩm đủ góc** (trước, sau, cạnh, nắp/nút/tem), thông tin hoặc lời giới thiệu của hãng | — |
| 4 | Người mẫu thời trang (`nguoi-mau-thoi-trang.md`) | Kiểu A ✅ câm theo nhạc (lan nhanh) hay B nói review form, chất liệu · mấy bộ · bối cảnh (studio, đường phố, quán cà phê) hay thay đồ POV nền đen · có đọc giá không | **Ảnh thật từng bộ đồ** (mặc trên người hoặc trải phẳng, rõ chất vải) | 5 nếu chọn kiểu A |
| 5 | Hướng dẫn góc tay (`huong-dan-tay-nau-an.md`) | Món / việc làm là gì · 6–8 bước (hoặc để em soạn) · nguyên liệu, dụng cụ · giọng đọc ngoài hình ✅ nữ Nam ấm · có nhắc sản phẩm của anh/chị trong bước nào | Công thức nếu có, ảnh dụng cụ/sản phẩm cần xuất hiện | 3 |
| 6 | Hai nhân vật đối thoại (`hai-nhan-vat-doi-thoai.md`) | Cặp vai (mẹ–con, chủ–khách, thầy–trò…) · mấy mẹo, mỗi mẹo ~10 giây · bối cảnh cố định · ai hỏi ai đáp · sản phẩm xuất hiện lúc nào | Danh sách mẹo hoặc câu hỏi khách hay hỏi | — (tạo 2 nhân vật, 2 giọng) |
| 7 | Phim gia đình lồng giọng (`phim-gia-dinh-long-giong.md`) | Tình huống (con ốm, vợ chồng lo tiền…) · 2–3 nhân vật, quan hệ · **vùng miền giọng** · cảm xúc chính · thông điệp hay sản phẩm cuối phim | Giọng mẫu vùng miền nếu muốn lồng giống | — (giọng lồng bắt buộc) |
| 8 | Phim ngắn nhiều cảnh (`phim-ngan-nhieu-shot.md`) | Thể loại drama (thừa kế, mẹ chồng–nàng dâu, hào môn, công sở…) · 2–3 nhân vật · cú lật cuối · 1 tập hay ✅ cả loạt · dòng chữ cuối | — | 4 |
| 9 | Phim ngắn theo nhạc (`phim-ngan-dung-nhac-mau.md`) | Câu chuyện 1 câu · cảm xúc (xúc động, hồi hộp, vui) · có video mẫu để lấy nhịp cắt không · nhạc có quyền dùng chưa | Video mẫu (nếu có), nhạc đã có quyền | 5 |
| 10 | Phim quảng cáo dài (`phim-quang-cao-dai.md`) | Chương trình/sản phẩm là gì · khách là ai, nỗi đau quen thuộc · ý bắt buộc phải có trong lời · nền tảng chạy quảng cáo · khổ ✅ dọc 2–3 phút hay ngang ~5 phút | Tài liệu chương trình, ưu đãi | — (5–6 nhân vật) |
| 11 | Biến hóa một cú máy (`bien-hoa-mot-cu-may.md`) | Biến từ gì sang gì (phòng, trang phục, địa điểm) · hook 2–3 giây · đứng riêng hay ✅ phủ lên clip nhân vật nói · số lần biến | Ảnh bối cảnh, trang phục muốn biến tới | 5 nếu câm |
| 12 | Drone + giọng đọc (`drone-giong-doc.md`) | Cảnh gì (làng quê, bữa cơm, mùa mưa, phố cổ) · có giọng đọc hay chỉ tiếng môi trường + nhạc · câu cảm xúc muốn nói · dọc hay ngang | — | 3, 4 |
| 13 | Chép chuyển động (`chep-chuyen-dong.md`) | **Có quyền dùng video mẫu và nhạc không** · nhân vật nào làm · bối cảnh mới · giữ nhạc gốc hay đổi nhạc | **Video mẫu động tác**, ảnh nhân vật | 5 |
| 14 | Hoạt hình, đồ họa (`hoat-hinh-code.md`) | Giải thích điều gì · kiểu ✅ người que / đồ họa thương hiệu / ráp quay màn hình · giọng đọc hay chỉ chữ · màu thương hiệu | Logo, màu, quay màn hình nếu có | 3, 4 (không tốn tiền tạo hình) |
| 15 | Làm giống video mẫu (`bam-mau-video-co-san.md`) | Giống ✅ cách kể hay cả phong cách hình · đổi những gì (nhân vật, sản phẩm, lời) | **File video mẫu** (link mạng thường không tải được) | theo dạng của mẫu |

Dạng 15: làm theo `references/tisa/02-y-tuong-va-video-mau.md` mục B (phân tích video mẫu), rồi chọn công thức phụ theo kiểu cảnh của mẫu.

## Sau Cổng 1
Đi tiếp chặng 1 nếu chưa chọn cách tạo clip, rồi lần lượt chặng 3 → 7, bỏ các chặng ở cột "Bỏ chặng". Thời lượng đã có trong dạng nên chặng 6 chỉ còn xác nhận nội dung chính.
