# 34 - YouTube: loại chiến dịch, định dạng, đối tượng, thiết lập

Tra cứu ngày 13/12/2026. **[CH]** Google chính thức ([About video ad formats](https://support.google.com/google-ads/answer/2375464)); **[UL]** ước lượng hoặc kinh nghiệm. Quảng cáo YouTube chạy **trong Google Ads**, không có trình quản lý quảng cáo riêng. Google đổi tên, gộp loại chiến dịch và giới hạn độ dài thường xuyên: tên menu, độ dài tối đa, ngân sách tối thiểu đều **cần xác minh trên màn hình thật** trước khi bấm.

## 1. Điều kiện trước khi chạy
1. Tài khoản Google Ads có phương thức thanh toán (anh/chị tự nhập thẻ, nạp tiền).
2. **Kênh YouTube liên kết với Google Ads** (Công cụ > Tài khoản được liên kết > YouTube): để lấy số liệu kênh và tạo danh sách người đã xem video để chạy lại (remarketing).
3. **Video đã tải lên YouTube** (Công khai hoặc Không công khai đều chạy được; Riêng tư thì không). Quảng cáo dùng đường dẫn video YouTube.
4. Muốn đo đơn, form: web gắn thẻ Google và chuyển đổi (xem `32-google-thiet-lap-do-luong-va-api.md`).
5. Công cụ: MCP chính chủ của Google chỉ ĐỌC báo cáo, không tạo chiến dịch. Tạo chiến dịch YouTube làm trên Trình duyệt TISA (skill `dq-chay-qc-tren-trinh-duyet`, tệp Google/YouTube) hoặc API Mutate khi đã có quyền.

## 2. Chọn loại chiến dịch theo mục tiêu
| Mục tiêu của anh/chị | Loại chiến dịch [CH] | Ghi chú |
|---|---|---|
| Có khách để số, mua hàng, nhắn tin từ video | **Demand Gen** | Chạy trên YouTube (trong video, Shorts, trang chủ, xem tiếp), Discover, Gmail. Tối thiểu khoảng 5 USD/ngày (xem `30-google-chon-loai-tu-khoa.md`). Đặt giá thầu theo chuyển đổi hoặc lượt bấm. Chi tiết: `33-google-pmax-demand-gen-toi-uu.md` mục 3 |
| Nhiều người xem hết video, xây tệp người xem để chạy lại | **Video view (lượt xem)** | Trả tiền theo lượt xem; hợp video bài giảng, giới thiệu, câu chuyện thương hiệu |
| Phủ nhiều người nhất với giá rẻ, nhắc thương hiệu | **Video reach (phạm vi tiếp cận)** | Trả theo 1.000 lần hiển thị; dùng Bumper và quảng cáo không bỏ qua được |
| Đã có nhiều chuyển đổi, muốn Google tự phân phối khắp nơi | **Performance Max** (có YouTube trong đó) | Chỉ khi đã có chuyển đổi ổn định; luôn tự cung cấp video, đừng để Google tự ghép |

Đề xuất mặc định cho chủ nhỏ ở Việt Nam [UL]: bắt đầu **Demand Gen** với video dọc và ngang, mục tiêu form hoặc web; ngân sách nhỏ thì ưu tiên Facebook trước, YouTube khi đã có video tốt và muốn mở rộng.

## 3. Định dạng quảng cáo video [CH]
| Định dạng | Cách hiện | Lưu ý |
|---|---|---|
| Trong video, bỏ qua được (skippable in-stream) | Trước, giữa, sau video | Người xem bỏ qua được sau **5 giây**: 5 giây đầu phải nói rõ ai, lợi ích gì, thương hiệu |
| Trong video, không bỏ qua được | Trước, giữa, sau video | Trả theo hiển thị (CPM mục tiêu); giới hạn độ dài đã đổi qua các năm (từng là 15 giây, trang trợ giúp hiện ghi tối đa 60 giây): xác minh |
| Bumper | Không bỏ qua được | **5 đến 6 giây**, một thông điệp, nhắc lại nhiều lần |
| Shorts | Xen giữa các video Shorts | Video **dọc 9:16**, có tiếng; hiện trong Demand Gen, Video view, Video reach |
| Trong nguồn cấp (in-feed) | Kết quả tìm kiếm, trang chủ, bên cạnh video | Người xem bấm mới xem; cần ảnh bìa và tiêu đề hút |

Kích thước: ngang 16:9 (trong video, in-feed), dọc 9:16 (Shorts), vuông 1:1. Nên có cả ngang và dọc cho cùng một ý.

## 4. Kịch bản cho YouTube
- **5 giây đầu**: nêu vấn đề hoặc lợi ích, có thương hiệu (logo, tên, người nói) ngay trong 5 giây, vì nhiều người bỏ qua.
- Có tiếng, có phụ đề tiếng Việt (nhiều người xem trên điện thoại tắt tiếng ở Shorts thì ít, ở trang chủ thì nhiều).
- Kêu gọi hành động rõ ở giây 10 đến 15 và lặp lại cuối video; có tiêu đề kêu gọi (CTA) và dòng tiêu đề trên nút.
- Video dài (30 giây đến vài phút) hợp sản phẩm cần giải thích: khóa học, dịch vụ giá cao, bất động sản.
- Viết theo `42-viet-content-quang-cao-mau-hook.md`; video nhờ Video Chuyên Gia hoặc Sản Xuất Video - Flow.

## 5. Đối tượng (target) trên YouTube
| Loại | Dùng khi | Ví dụ |
|---|---|---|
| Phân khúc tùy chỉnh (custom segment) theo **từ khóa người ta đã tìm trên Google, YouTube** | Hiệu quả nhất cho chủ nhỏ [UL] | "học quay video điện thoại", "sửa điều hòa quận 7" |
| Phân khúc tùy chỉnh theo **trang web, ứng dụng** người ta hay xem | Có đối thủ rõ | địa chỉ web đối thủ |
| **Dữ liệu của mình**: người đã xem video, đã ghé kênh, đã vào web, danh sách khách | Chạy lại (remarketing) | xem 50% video giới thiệu trong 30 ngày |
| Đang tìm mua (in-market), sở thích (affinity) | Mở rộng khi đã có số | |
| Chủ đề, vị trí (kênh, video cụ thể), từ khóa nội dung | Muốn hiện trên đúng kênh | kênh nấu ăn cho sản phẩm bếp |
| Nhân khẩu học, khu vực, ngôn ngữ | Luôn đặt | tiếng Việt, tỉnh thành bán được |

Loại trừ: nội dung không phù hợp thương hiệu (cài ở Loại trừ nội dung), kênh trẻ em nếu không bán cho trẻ em, khách đã mua.

## 6. Đo lường và ngưỡng đọc số
| Chỉ số | Nghĩa | Đọc thế nào [UL] |
|---|---|---|
| Tỉ lệ xem (view rate) | % người xem đủ lâu thay vì bỏ qua | Thấp thì 5 giây đầu yếu |
| CPV | Tiền mỗi lượt xem | So giữa các video, chọn video rẻ hơn mà vẫn ra khách |
| Tỉ lệ xem 25/50/75/100% | Người xem tới đâu | Rơi mạnh ở 25% là phần mở đầu dài dòng |
| CTR, chuyển đổi, CPA | Bấm và ra khách | Dùng cho Demand Gen; so với mục tiêu trong hồ sơ quảng cáo |
| Tăng người đăng ký, lượt xem kênh (earned) | Hiệu ứng thêm | Không tính là kết quả bán hàng |

Đọc số: `tisa_qc_so_lieu nen=google` (YouTube nằm trong Google Ads) hoặc MCP Google Ads (chỉ đọc). Video chạy 3 đến 5 ngày rồi mới kết luận; đổi video khi tỉ lệ xem và CTR giảm rõ so với tuần đầu.

## 7. Chính sách hay vướng
Không hứa kết quả, không "trước sau" phóng đại, ngành nhạy cảm (sức khỏe, tài chính, khóa học kiếm tiền) theo `14-meta-chinh-sach-va-khoa-tai-khoan.md` (nguyên tắc chung giống nhau). Nhạc trong video phải có bản quyền. Video bị từ chối: đọc lý do trong cột Trạng thái, sửa rồi gửi duyệt lại.
