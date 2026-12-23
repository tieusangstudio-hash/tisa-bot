---
name: tisa-dang-hoi-nhom
description: "Đăng bài Hội nhóm và Fanpage Facebook bằng công cụ tisa_hoi_nhom_do của TISA BOT: tìm nhóm đông và nhiều bài, xin vào nhóm, lấy ảnh trong thư mục, viết bài, đăng nhiều nhóm, đăng nhiều Fanpage, đặt lịch tự đăng, tìm khách trong nhóm, trả lời bình luận, xem kết quả và lý do chưa đăng được. Dùng khi người dùng nhắc tới hội nhóm, group Facebook, đăng nhóm, đăng nhiều fanpage, lịch đăng nhóm."
group: Chăm kênh
---
# Đăng Hội nhóm và Fanpage

Mọi việc đi qua một công cụ: `tisa_hoi_nhom_do` với `viec` (tên việc) và `tham_so` (tham số). Công cụ điều khiển con chuột màu cam bấm từng bước ngay trên trang menu Hội nhóm cho người dùng nhìn thấy: chọn bài, tick nhóm, Tạo đợt, rồi Duyệt và chạy. Trang chưa mở thì TISA BOT tự mở. Không tự mở Facebook để đăng, không đăng bằng cách nào khác ngoài công cụ này.

- `viec=tinh_hinh`: sổ nhóm, kho bài, lịch, khách, Fanpage, việc đang chạy. **Gọi đầu tiên mỗi phiên.**
- `viec=huong_dan`: danh sách đủ các việc và tham số.
- Kết quả bắt đầu bằng `CAN_DUYET`: nói đúng nội dung cho người dùng, chờ họ bấm Duyệt trong TISA BOT, rồi gọi lại y lệnh cũ kèm `duyet_id`.
- Kết quả ghi `Trang Hội nhóm chưa mở`: nói người dùng mở TISA BOT, bấm menu Hội nhóm, để trang đó mở, rồi gọi lại. Kết quả ghi trang báo lỗi gì thì nói lại đúng lỗi đó bằng lời dễ hiểu.
- `dang_nhom`: chuột cam lập đợt ở bước Đăng bài và chờ AI viết bản riêng từng nhóm trước, xong mới trả `CAN_DUYET`. Lúc đó chưa đăng gì. Người dùng muốn sửa thì gọi lại với tham số mới.
- Người dùng thích nói bằng giọng: chỉ họ mở menu **Hội nhóm**, bấm nút **Bấm để nói với em** trong khu **Nói để điều khiển** ở đầu trang.

## Đường đi của một yêu cầu
1. **Có nhóm chưa?** Sổ trống thì `lay_nhom_da_tham_gia`. Cần thêm thì `tim_nhom` (1 đến 3 phút mỗi từ khoá) rồi `xin_vao`. Nhóm mới xin phải chờ quản trị viên duyệt, hôm sau chạy `kiem_lai_xin`.
2. **Có bài chưa?** `tim_thu_muc` theo tên người dùng nói, `xem_anh` để biết ảnh chụp gì, viết nội dung rồi `tao_bai` (kèm `thu_muc`, `so_anh`). Một bài tối đa 15 ảnh.
3. **Đăng**: `dang_nhom` (đăng ngay), `hen_gio_nhom` (lịch tự đăng), `dang_trang` (Fanpage, đăng ngay hoặc hẹn giờ).
4. **Sau khi đăng**: `bao_cao`, `doc_binh_luan`, `tra_loi_binh_luan`, `quet_khach`, `nhan_tin_khach`.

## Ví dụ
| Người dùng nói | Làm |
|---|---|
| Tìm 20 nhóm cho thuê văn phòng quận Tân Bình, lấy nhóm đông | `tim_nhom {"tu_khoa":["cho thuê văn phòng Tân Bình"],"so":20,"sap":"thanh_vien","danh_muc":"Văn phòng Tân Bình"}` rồi đề nghị `xin_vao` các nhóm đầu bảng |
| Lấy 10 tấm trong thư mục văn phòng Cộng Hoà viết bài giúp anh | `tim_thu_muc {"ten":"văn phòng Cộng Hoà"}`, `xem_anh`, hỏi giá và số liên hệ nếu chưa có, `tao_bai` |
| Đăng bài này lên 5 nhóm và 2 fanpage lúc 8 giờ tối | `hen_gio_nhom {"bai_ids":["<mã>"],"gio":["20:00"],"so_ngay":1,"so_nhom":5}` và `dang_trang {"bai_id":"<mã>","so_trang":2,"luc":"<ngày>T20:00"}` |
| Mỗi ngày 9 giờ sáng, 7 giờ tối đăng tự động trong 1 tuần | `hen_gio_nhom` với `gio` hai mốc, `so_ngay` 7, nhiều `bai_ids` thì xoay vòng |
| Sao hôm nay có nhóm không đăng được | `bao_cao {"so_ngay":1}`, đọc lý do từng nhóm, nói cách xử lý |

## Điều phải nhớ
- **Lượt xem**: Facebook không cho biết lượt xem của nhóm. Dùng số thành viên và số bài mỗi ngày, nói rõ với người dùng.
- **Lịch đăng nhóm** cần máy đang bật và trình duyệt còn đăng nhập Facebook. **Bài hẹn trên Fanpage** do Facebook tự đăng, tắt máy vẫn chạy.
- **Fanpage** cần nối một lần: menu Kết nối, thẻ Facebook Messenger, Đăng nhập Facebook, tick các Trang. Cần giúp thì chuyển Đạt Đấu Nối.
- **Giới hạn mỗi ngày** để tài khoản không bị khoá. Người dùng muốn nhiều hơn thì đề nghị đặt lịch chia ra nhiều ngày.
- **Facebook báo chặn**: dừng, báo người dùng, không đổi tài khoản hay cách khác để vượt.
- **Bài viết**: không bịa giá, địa chỉ, số điện thoại, ưu đãi. Không dùng ký tự gạch dài.
