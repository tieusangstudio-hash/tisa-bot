# Đối tượng (target) theo hồ sơ doanh nghiệp, bám đuổi (RMKT), tệp số điện thoại, tương tự (LAL)

Dùng ở **chặng 2** (đề xuất target), khi anh/chị chọn 3️⃣ "chạy bám đuổi", hoặc khi nói "lấy số trong CRM chạy quảng cáo".

## Bước 1 · Đọc trước khi đề xuất (không hỏi lại điều Bộ Não đã có)
1. `01-ho-so/01-ho-so-doanh-nghiep.md` (ngành, khu vực, kênh bán), `02-san-pham-dich-vu.md` (sản phẩm đang chạy, giá, ai dùng), `03-khach-hang-muc-tieu.md` (chân dung: tuổi, giới, nghề, thu nhập, nỗi đau, mong muốn, nơi họ lướt), `05-muc-tieu-quy-tac-lien-he.md`.
2. Chân dung riêng của **sản phẩm đang chạy**: `02-kien-thuc/khach-hang/`, kết quả `ts-chan-dung-khach-hang` hoặc Content Phễu 5 Tầng trong `04-ket-qua/`.
3. Hồ sơ quảng cáo (`02-kien-thuc/quang-cao/ho-so-quang-cao.md`): target đã chạy, cái nào rẻ, cái nào đắt.
4. Tài sản đối tượng sẵn có: `ads_get_ad_account_custom_audiences` (tệp đã có), `ads_get_datasets` (Pixel), Fanpage, Instagram (`ads_get_ad_account_pages`, `ads_get_ig_accounts`), số khách trong CRM: `tisa_qc_tep_khach op=dem nhom=mua` và `nhom=tiem_nang`.
Thiếu chân dung: hỏi 3 câu ở chặng 2 hoặc mời chạy `ts-chan-dung-khach-hang` trước. **Không đoán target khi chưa có chân dung.**

## Bước 2 · Đề xuất 3 đến 5 phương án target, anh/chị chọn
Mỗi phương án ghi: **ai** (lấy chữ trong chân dung), **cài thế nào**, **vì sao hợp**, **dùng cho phễu nào** (lạnh, ấm, nóng). Ví dụ khuôn:
```
🎯 Đối tượng cho "<sản phẩm>" (theo chân dung: <tóm 1 dòng>)
1. Mở rộng (Advantage+) · Nữ 25-45 · HCM, HN · để Meta tự tìm ✅ khi mẫu quảng cáo nói rõ đối tượng; hợp ngân sách từ 300 nghìn/ngày
2. Sở thích · Nữ 25-40 · quan tâm "Kinh doanh online", "Shopee", "Bán hàng" · vì chân dung là chủ shop nhỏ muốn tăng đơn
3. Bám đuổi (ấm) · người nhắn tin, bình luận, xem 50% video trong 60 ngày, khách để số chưa mua (CRM)
4. Tương tự (LAL) 1% từ khách đã mua (CRM) · khi có từ 100 khách mua, tốt nhất từ 1.000
5. Loại trừ · khách đã mua 180 ngày (không tốn tiền chào lại sản phẩm họ đã có)
Anh/chị chọn số (chọn nhiều được, mỗi số thành một nhóm quảng cáo), hoặc "để em chọn".
```
Quy tắc:
- Sở thích phải có thật trong Meta: tra bằng ô Đối tượng chi tiết trên trình duyệt hoặc công cụ tìm sở thích nếu có; không bịa tên sở thích.
- Tuổi, giới, khu vực lấy từ chân dung và nơi bán (chặng 2); dịch vụ tại chỗ thì bán kính quanh cửa hàng.
- Ngân sách nhỏ (dưới 300 nghìn/ngày): tối đa 2 nhóm; ưu tiên mở rộng + bám đuổi.
- Luôn đề xuất **loại trừ khách đã mua** khi bán sản phẩm mua một lần; ngược lại, sản phẩm mua lại (mỹ phẩm, thực phẩm) thì đề xuất **bám đuổi khách cũ** với ưu đãi mua lại.
- Chạy tin nhắn: đối tượng ấm (bám đuổi) thường rẻ nhất mỗi tin nhắn; báo trước điều này bằng số cũ nếu có.
Ghi phương án đã chọn và kết quả vào hồ sơ quảng cáo mục "Đối tượng đã chạy".

## Bước 3 · Tạo tệp bám đuổi (RMKT) tự cập nhật
Hỏi: "Bám đuổi những ai?" 1. Người tương tác Fanpage và Instagram 60 ngày ✅ · 2. Người xem video ≥ 50% · 3. Người vào web (cần Pixel) · 4. Khách để số trong CRM chưa mua · 5. Khách đã mua (bán thêm)
- Fanpage, Instagram, form khách hàng tiềm năng: `ads_create_custom_audience subtype=ENGAGEMENT` (nguồn `page`, `ig_business`, `lead` + `ig_lead_generation`; giữ 30 đến 180 ngày; chỉ dùng tên sự kiện có trong tài liệu của công cụ).
- Web: `ads_create_custom_audience subtype=WEBSITE` (Pixel từ `ads_get_datasets`; người vào web: template ALL_VISITORS, url i_contains rỗng; trang giá, trang thanh toán: VISITORS_BY_URL).
- Người xem video: MCP chưa có nguồn video, tạo trên trình duyệt: Đối tượng > Tạo đối tượng tùy chỉnh > Video.
Các tệp này tự đầy theo thời gian, không cần tải lại.

## Bước 4 · Tệp số điện thoại từ CRM
1. Hỏi: **Lấy ai?** 1. Khách đã mua ✅ (làm nguồn tương tự, hoặc loại trừ) · 2. Khách để số chưa mua (bám đuổi chốt đơn) · 3. Tất cả
   **Thời gian?** 1. Toàn bộ ✅ · 2. 30 ngày gần nhất · 3. 90 ngày · 4. Từ ngày ... tới ngày ...
   Nguồn khác: anh/chị gửi tệp Excel lưu thành CSV (`tep_nguon`).
2. `tisa_qc_tep_khach op=dem nhom=... ngay_gan=...` (hoặc `tu`, `den`): báo số người, có bao nhiêu số, bao nhiêu email, theo nguồn. **Không bao giờ đọc số điện thoại ra chat.** Dưới 100 người: nói thẳng là quá nhỏ, đề xuất gộp thêm nhóm hoặc thời gian dài hơn.
3. Đưa lên Meta (thử lần lượt):
   - **API** (tài khoản nối bằng mã truy cập): `op=day_api` tạo tệp mới (hoặc `tep_id=` để thêm vào tệp có sẵn). Số và email được băm SHA-256 trên máy trước khi gửi.
   - **MCP + trình duyệt**: `ads_create_custom_audience subtype=CUSTOM customer_file_source=USER_PROVIDED_ONLY name="TISA <nhóm> <ngày>"` tạo tệp rỗng → `tisa_qc_tep_khach op=xuat` ra CSV riêng tư → trên trình duyệt: Đối tượng → chọn tệp vừa tạo → Chỉnh sửa → **Thêm khách hàng** → tải tệp (công cụ chọn tệp), khớp cột phone, email, country → Nhập. Xong **`op=xoa_tep` ngay**.
   - Lần đầu Meta hỏi đồng ý **Điều khoản đối tượng tùy chỉnh**: anh/chị tự bấm Chấp nhận.
4. Meta khớp trong 1 đến vài giờ: đọc cỡ tệp (`ads_get_custom_audience`) trước khi dùng. Tệp nhỏ hơn 1.000 người khớp thường không đủ để chạy riêng.
5. Cập nhật định kỳ: hỏi "Có muốn em thêm khách mới vào tệp mỗi tuần không?" Có thì đặt `tisa_schedule` thứ Hai: `op=day_api tep_id=... ngay_gan=7` (API) hoặc nhắc anh/chị tải tệp mới (trình duyệt).

## Bước 5 · Tệp tương tự (LAL) từ khách thật
1. Nguồn tốt nhất: **khách đã mua** (CRM) > khách để số > người tương tác. Nguồn phải từ 100 người khớp, tốt nhất 1.000 đến 50.000.
2. `ads_create_custom_audience subtype=LOOKALIKE origin_audience_id=<tệp nguồn> lookalike_ratio=0.01` (1%: giống nhất). Hỏi: 1. 1% ✅ · 2. 1 đến 3% (rộng hơn khi ngân sách lớn) · 3. 5% trở lên (chỉ khi 1% đã bão hòa). Không hỏi quốc gia (Meta tự xử lý).
3. Tệp tương tự cần vài phút đến vài giờ mới dùng được; báo anh/chị và gắn vào nhóm quảng cáo khi sẵn sàng.
4. Nhóm tương tự nên **loại trừ** tệp nguồn (khách đã mua) để không chào lại.

## Không làm
- Không gửi số thô qua bất cứ kênh nào ngoài tệp CSV riêng tư tải lên Meta hoặc bản băm qua API; không dán số vào chat, Zalo, thẻ việc.
- Không lấy số từ nhóm Facebook, bình luận người lạ, danh sách mua ngoài; chỉ khách đã liên hệ hoặc mua của chính anh/chị.
- Không đưa số trong danh sách "không liên hệ" của CRM (công cụ tự bỏ).
