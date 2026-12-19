# 22 nguyên tắc edit TISA (kèm thông số thực thi)

Lời của Tiêu Sang giữ nguyên ý; phần **Làm thế nào** là thông số để AI thực thi và tự kiểm. Có xung đột giữa thông số và mắt/tai người dùng thì **người dùng thắng**, ghi lại vào mẫu ở bước 7.

---

## A. CẮT GỌT LỜI THOẠI

**0. Vào clip là nói ngay.** Không để người đứng im ở đầu video. `dung.py` tự bỏ im lặng trước chữ đầu tiên (chừa 0,06 s). Chỉ giữ khi người dùng muốn: `"mo_dau": {"cat_lang": false}`. Mốc chữ đầu của Whisper hay ghi 0,0 dù chưa nói, nên tin mức âm, không tin mốc đó.

**1. Cắt im lặng lâu và từ đệm (à, ừm, ờ…).**
Làm thế nào: dò im lặng bằng mốc từ Whisper + mức âm (`phan_tich.py` tự chỉnh ngưỡng theo độ ồn của chính video: lớp học, quán, ngoài đường vẫn dò được). Khoảng lặng > 0,35 s thì rút còn 0,12–0,20 s (giữ hơi thở tự nhiên). Từ đệm: à, ừ, ừm, ờ, ơ, ờm, hừm, "thì là", "kiểu như là" khi đứng đệm không mang nghĩa. Mỗi chỗ cắt phải nằm **giữa hai chữ**, không cắt đôi một chữ.

**2. Cắt đoạn vấp, nói lặp — lặp 3 lần thì chọn lần cuối.**
Làm thế nào: so các cụm 3–8 chữ liên tiếp giống nhau ≥ 70% trong cửa sổ 20 s → là nói lại. Giữ **lần cuối cùng nói trọn câu**; nếu lần cuối bị vấp mà lần trước trọn thì giữ lần trọn và ghi chú trong bảng ý tưởng để người dùng duyệt.

**3. Cắt âm thanh mềm mại, tự nhiên.**
Làm thế nào: mỗi điểm cắt có crossfade âm 15–30 ms (không cắt cứng gây "tách"). Dùng J-cut/L-cut 2–4 khung khi chuyển cảnh. Nghe lại 1 s trước–sau mỗi điểm cắt; tiếng thở bị đứt nửa chừng thì cắt cả hơi thở.

**4. Phân tích thoại để cắt đúng, không lệch nội dung.**
Làm thế nào: sau khi cắt, ghép lại lời thoại còn lại thành văn bản và đọc lại cả bài: câu phải trọn nghĩa, không mất phủ định ("không", "chưa"), không mất số liệu, không đảo thứ tự ý. Đưa văn bản này vào bảng ý tưởng.

**7. Tăng tốc nếu clip gốc nói quá chậm.**
Làm thế nào: đo tốc độ nói sau khi đã cắt im lặng. Dưới 4,0 âm tiết/giây → tăng 1,10–1,20×; 4,0–4,5 → 1,05–1,10×; trên 4,5 → giữ nguyên. Tối đa 1,25×. Tăng **cả hình và tiếng cùng hệ số** (`setpts` + `atempo`, atempo giữ cao độ) để không lệch khẩu hình và không đổi giọng.

**18. Thoại khớp khẩu hình.**
Làm thế nào: hình và tiếng của một đoạn luôn cắt cùng mốc; không trượt âm để "đẹp nhịp". Sau khi xuất, kiểm 3 điểm (đầu, giữa, cuối): chênh tiếng–hình ≤ 1 khung (≈ 33 ms ở 30 fps). Nguồn có tốc độ khung thay đổi (quay điện thoại) thì chuẩn hóa về CFR trước khi cắt.

---

## B. ÂM THANH

**8. Lọc ồn, giảm tạp âm — KHÔNG đổi tone, KHÔNG méo tiếng.**
Làm thế nào: chuỗi nhẹ tay: highpass 70–80 Hz → khử ồn mức nhẹ (`afftdn` nr 8–12 hoặc `arnndn`) → de-esser nhẹ → chuẩn hóa loudness lời nói −14 LUFS, true peak −1,5 dBTP. **Cấm** pitch shift, cấm EQ nâng/hạ mạnh quá ±3 dB, cấm nén quá ratio 3:1. Xuất 10 s trước/sau đưa người dùng nghe khi nguồn ồn nặng. Nếu khử ồn làm tiếng "rè/robot" thì giảm mức, chấp nhận còn ít ồn.

**10. Nhạc nền không lời từ kho, vừa phải, đều.**
Làm thế nào: chọn nhạc theo nhóm trong kho (Vlog / Kiến thức / BĐS / Sản phẩm). Đoạn có lời nói: nhạc thấp hơn giọng khoảng 18–22 dB (thường −32 đến −28 LUFS), **mức đều suốt clip**, không nhấp nhô; dùng ducking mượt (attack 50 ms, release 400 ms) chứ không bật–tắt. Đoạn không lời (mở đầu, B-roll trơn): nhạc được lên lại 6–8 dB, chuyển mượt 0,5 s. Nhạc ngắn hơn video thì nối vòng tại điểm hết ô nhịp, crossfade 1–2 s.

**9 (phần âm). Hiệu ứng âm thanh đi kèm liên tục, vừa nghe.**
Làm thế nào: mỗi graphic/tiêu đề/B-roll/zoom có 1 SFX phù hợp (woosh khi vào, pop/ding khi chữ hiện, click khi đếm số, cash money khi nói tiền). SFX thấp hơn giọng 8–12 dB, không đè lên chữ quan trọng của câu. Không dùng một SFX quá 3 lần liên tiếp; xoay vòng trong kho.

---

## C. NHỊP DỰNG & HIỆU ỨNG

**9. Nhịp nhanh: cứ 3–5 s phải có một "sự kiện hình".**
Sự kiện hình = graphic motion, tiêu đề, B-roll, zoom, đổi bố cục. Lập lịch trong bảng ý tưởng và kiểm: không khoảng nào > 5 s không có sự kiện (trừ 3 s đầu nếu hook là mặt người nói thẳng).

**Graphic phải thay đổi nhiều mẫu, không cố định 1 mẫu.**
Xoay giữa các kiểu: (1) thẻ từ khóa bật lên, (2) thanh tiêu đề dưới, (3) số đếm chạy, (4) checklist tick từng dòng, (5) mũi tên/khoanh tròn chỉ vào vật, (6) thẻ trích dẫn câu nói, (7) icon + chữ, (8) thanh tiến trình "Bước 1/3", (9) chia đôi màn hình so sánh, (10) bản đồ/ghim vị trí (BĐS). Không dùng cùng một kiểu hai lần liền nhau; một video ≥ 4 kiểu khác nhau.

**17. Zoom in / zoom out nhấn nhá theo câu nói.**
Làm thế nào: punch-in 100% → 110–115% ở chữ nhấn mạnh/câu chốt (nhanh 0,15–0,25 s hoặc trôi chậm 2–3 s); zoom out về khung rộng khi đổi ý mới. Tối đa 1 lần mỗi 6–8 s, không zoom liên tục gây chóng mặt. Zoom không được đẩy mặt ra khỏi vùng an toàn.

**5. Kết mượt: nhạc nhỏ dần, hình slowmotion rồi mờ.**
Làm thế nào: sau chữ cuối cùng của lời thoại, giữ 1,5–2,5 s: hình chậm lại 0,5–0,6× (nội suy khung nếu có), nhạc fade-out 2–3 s, hình fade về đen/trắng theo tone 1 s ở cuối. Không cắt cụt lời cuối.

---

## D. B-ROLL & CLIP GHÉP

**12. Chọn điểm A–B đẹp nhất của mỗi clip.**
Làm thế nào: bỏ 0,3–1 s đầu (tay bấm máy, rung khởi động) và đoạn lia hụt/lấy nét lại. Đo độ rung và độ nét theo khung (optical flow + Laplacian); chọn đoạn chuyển động ổn định, bắt đầu khi máy đã vào chuyển động đều. Ghi A–B từng clip trong bảng ý tưởng.

**13. B-roll hiện ít nhất 2 s** (thường 2–4 s) để người xem kịp hiểu.

**14. Sắp xếp B-roll đa dạng.**
B-roll ngang trong video dọc: đặt thành thẻ ngang bo góc ở vùng trống (trên hoặc dưới mặt), nền mờ chính clip đó; B-roll dọc: có thể full. Xen kẽ: full màn hình / thẻ nổi / chia đôi / khung tròn người nói + B-roll lớn (PIP).

**15. B-roll cần chiếu full thì cho full** (cảnh đẹp, cảnh chứng minh, cảnh cảm xúc). Lời thoại vẫn chạy bên dưới.

**3b — AI tự tìm B-roll trên mạng.** Chỉ lấy nguồn được phép dùng thương mại (Pexels, Pixabay, Mixkit, Wikimedia CC0, hoặc kho nền trong bộ não). Ghi nguồn từng clip vào bảng ý tưởng. Không lấy clip có logo, mặt người nổi tiếng, nội dung của kênh khác.

---

## E. BỐ CỤC & VÙNG AN TOÀN

**16. Bố cục lại video chính khi cần** — dời khung người nói lên/xuống, thu nhỏ hoặc thành khung tròn để graphic có chỗ, không đè mặt. Lõi dựng có sẵn: `tron-goc` (nền graphic full + người trong khung tròn góc dưới, lấy đầu + vai, mặt không bị cắt), `chia-doi`, `nen-thay`. Xem `bo-cuc.md`.

**16b. Tách chủ thể cho đẹp mắt** — graphic hoặc B-roll có thể nằm SAU người (chữ khổng lồ sau đầu, B-roll thay phông). Chỉ dùng khi mặt nạ tách sạch (mở ảnh mặt nạ kiểm tra); viền lem thì bỏ.

**19. Lớp data KHÔNG chèn lên mặt chủ thể.**
Lõi dựng tự né: graphic/thẻ B-roll đè mặt sẽ tự thu nhỏ nằm trên đầu, không đủ chỗ thì dời xuống cằm, và in cảnh báo. Vẫn phải xem ảnh khung.
Làm thế nào: dò mặt từng đoạn (khung bao mặt + lề 10%). Mọi chữ/graphic/B-roll nổi phải không giao vùng mặt. Kiểm bằng ảnh khung tại mọi mốc có lớp phủ.
**Không chồng lớp (chủ dặn 10/12/2026):** graphic không che graphic khác và không đè phụ đề. Lõi tự giải: tối đa 2 lớp phủ cùng lúc, hai lớp không xếp được chỗ thoáng thì lớp trước rút lui đúng lúc lớp sau vào (lớp sau vào quá sát thì lùi 0,7 giây cho lớp trước kịp đọc); graphic chạm dòng phụ đề thì nhích lên, nhích lên chạm mặt thì phụ đề nhường chỗ cho graphic chữ. Hai khối chữ lớn (tiêu đề, từ khóa, tên–chức danh, bong bóng thoại…) không bao giờ hiện cùng lúc. Graphic chữ không nhỏ hơn cỡ đọc được trên điện thoại (cao ≥ 12% khung ngang / 7,5% khung dọc, lõi tự phóng tối đa 1,7 lần). Chữ đặt sau người chỉ được để tóc lấp mép dưới (≤ 22% chiều cao chữ); trên đầu không đủ chỗ (hay gặp ở 9:16) thì lõi đưa chữ ra trước người. Chữ trần (không có thẻ nền) tự được lót một lớp nền mờ mềm phía sau (chữ sáng → nền tối, chữ tối → nền sáng) để nổi trên video rối. Graphic chữ luôn chừa khoảng thở phía trên dòng phụ đề. Graphic chữ nhắc đúng câu đang đọc thì phụ đề tạm nhường (không để một câu hiện hai lần). Cảnh toàn màn hình có thẻ/chữ ở dòng phụ đề thì phụ đề lên mép trên (trống) hoặc nhường chỗ. Graphic chữ không đè phần chữ/thẻ của graphic toàn màn hình (tự lùi tới lúc graphic đó hết, hoặc bỏ vì người nói đang bị che). Đang chiếu cảnh quay màn hình/B-roll toàn khung thì graphic không được phủ kín (che mất thao tác thật) — dùng bản phủ nhỏ. Góc nào cũng vướng chữ thì graphic toàn màn hình thu thành thẻ bo góc, khung tròn đứng riêng một ô. Khung tròn người nói tự dời sang góc trống nhất khi graphic toàn màn hình phía sau có chữ ở góc đó. Kiểm bằng `kiem_chong.py` (phải "0 chỗ chồng") và nhìn ảnh khung.

**20. Vùng an toàn để UI nền tảng không che.**
Video dọc 1080×1920: tránh 250 px trên, 400 px dưới, 140 px bên phải (nút TikTok/Reels). Video ngang 1920×1080: lề 5% bốn phía; YouTube tránh góc dưới phải. Chữ quan trọng nằm trong vùng giữa.

---

## F. CHỮ & PHỤ ĐỀ

**21. Phụ đề 1 hàng, nói tới đâu chữ sáng tới đó.**
Dọc: tối đa **4 từ/hàng**; ngang: tối đa **7 từ/hàng**. Không xuống hàng. Chữ đang nói đổi màu (màu nhấn theo tone) hoặc có nền nổi; từ khóa quan trọng to hơn 10–15%. Ngắt theo cụm nghĩa, không ngắt giữa cụm ("nhà phố / Gò Vấp" chứ không "nhà / phố Gò"). Chữ phải khớp lời đã nói (sửa lỗi Whisper về tên riêng, số).

**22. Font trong kho, không lỗi font.**
Chỉ dùng font đã kiểm đủ dấu tiếng Việt (xem kho data). Trước khi dựng, render chuỗi thử `Ặ ẫ ở ự ỹ Đ đ ơ ư — 1.234.000đ` và nhìn ảnh. Một video tối đa 2 họ font (1 tiêu đề + 1 phụ đề).

---

## G. ẢNH BÌA

**6. Ảnh bìa sáng tạo từ chính video đã dựng — không làm theo mẫu cố định** (chủ dặn 09/12/2026).
- **Nguyên liệu lấy từ video thành phẩm:** khung người đẹp nhất (mắt mở, miệng khép/cười, mặt nét — lấy ở video gốc cùng mốc để không dính phụ đề), graphic/chữ khóa/B-roll/con số mạnh nhất đã xuất hiện trong video, màu và font của phong cách đã chọn. Bìa phải "nhìn là biết của video này".
- **Tự thiết kế mỗi lần:** đọc thông điệp lõi + hook → chọn 1 ý tưởng hình ảnh (vd người + chữ khổng lồ sau lưng, người + màn hình demo nổi, người cầm/chỉ vào con số, trước–sau, câu hỏi gây tò mò) → bố cục riêng cho video đó. Không lặp bố cục giữa 2 video liên tiếp.
- **Đúng tone:** nền, khối màu, quầng sáng, viền, chữ đều lấy từ `mau_chinh / mau_phu / mau_toi / mau_sang` của phong cách. Font tiêu đề = font tiêu đề của phong cách.
- **Chữ:** 3–7 chữ, tối đa 2 dòng, 1 từ nhấn màu; không che mặt; đọc được ở cỡ thu nhỏ 200 px.
- **Khổ theo video:** video ngang → bìa **1920×1080** (giữ chữ trong 1280×720 giữa), video dọc → **1080×1920** (chữ trong vùng 3:4 giữa). Đăng nhiều nơi thì làm cả hai khổ.
- **Cách làm:** tách người (Vision macOS / MODNet trong `tach_nen.py` / rembg) + ghép bằng Pillow theo ý tưởng đã chọn; `bia.py lam` chỉ là **điểm khởi đầu** khi thiếu thời gian, không phải đáp án.
- **Gửi 2–3 phương án khác hẳn nhau về ý tưởng** (không chỉ đổi chữ/màu), mỗi phương án 1 câu giải thích vì sao hút click.
- Tự kiểm: thu nhỏ còn 320 px xem có đọc được chữ, thấy được mặt, nổi bật trên nền trắng và nền đen không.

---

## H. VAI ĐẠO DIỄN

**11. Chưa hiểu phần nào trong kịch bản phải hỏi lại trước khi làm.** Gom câu hỏi vào bước 3, không hỏi rải rác.

**Hook:** 3 giây đầu quyết định. Đưa 2–3 phương án: (a) câu mạnh nhất trong lời thoại kéo lên đầu, (b) câu hỏi/nỗi đau của người xem, (c) con số/kết quả gây tò mò. Hook phải có chữ lớn + SFX + chuyển động trong 0,5 s đầu. Không bịa câu hook mà người nói không nói (trừ khi là chữ tiêu đề trên màn hình và người dùng duyệt).

**23.** *(Ô trống — chủ chưa điền. Thêm nguyên tắc mới vào đây khi chủ xác nhận.)*

---

## THÔNG SỐ XUẤT (bước 4)

- Dọc 1080×1920 hoặc ngang 1920×1080, giữ fps nguồn (25/30; nguồn 60 giữ 60 nếu người dùng muốn mượt).
- H.264 High, CRF 16–18, preset slow, yuv420p, bitrate tối thiểu 10–16 Mbps, `+faststart`.
- Âm AAC 48 kHz, 256–320 kbps, stereo.
- Nguồn dưới 1080p: nâng lên 1080 bằng lanczos, báo người dùng là nguồn thấp nên không nét hơn gốc được.
- Tên file: `ten-video_v1_1080p.mp4`, ảnh bìa `ten-video_bia.jpg`.

## DANH SÁCH TỰ KIỂM TRƯỚC KHI GỬI (bắt buộc)

- [ ] Đọc lại lời thoại sau cắt: trọn nghĩa, không mất số/phủ định.
- [ ] Vào clip là có tiếng nói ngay (dưới 0,3 s).
- [ ] Không còn khoảng lặng > 0,4 s, không còn à/ừm/ờ nghe rõ.
- [ ] Nghe mọi điểm cắt: không "tách", không hơi thở đứt.
- [ ] Giọng không đổi tone, không méo, không rè (so 10 s với gốc).
- [ ] Khẩu hình khớp ở đầu–giữa–cuối.
- [ ] Không khoảng nào > 5 s thiếu sự kiện hình; ≥ 4 kiểu graphic; không lặp kiểu liền nhau.
- [ ] Mọi lớp phủ không đè mặt, nằm trong vùng an toàn (xem ảnh khung).
- [ ] Phụ đề 1 hàng, ≤ 4 từ (dọc)/≤ 7 từ (ngang), đúng chính tả, đủ dấu.
- [ ] B-roll ≥ 2 s; nguồn B-roll mạng đã ghi.
- [ ] Nhạc đều, dưới giọng; kết slowmotion + nhạc nhỏ dần + mờ.
- [ ] File 1080p, đúng thông số; ảnh bìa không nhắm mắt/méo miệng.
- [ ] Ghi rõ phần nào chưa kiểm được (vd chưa nghe bằng tai).
