# Bảng kiểm tra chất lượng (QC)

Ảnh đạt khi: script nền = PASS, không có lỗi mức "Loại", tối đa 1 lỗi "Sửa" (và phải sửa trước khi giao).

| # | Hạng mục | Tiêu chí đạt | Cách kiểm | Sai thì |
| --- | --- | --- | --- | --- |
| 1 | Bối cảnh | Giường, ghế, kệ, đèn, tường trùng ảnh nền | `qc_background.py` + nhìn cạnh nội thất | Loại |
| 2 | Tỷ lệ người | Đầu khách nằm đúng bồn; thân vừa giường; KTV cao đúng so với mép giường | So ảnh chuẩn tỷ lệ cùng góc | Loại |
| 3 | Tư thế | Khách nằm tự nhiên; KTV đứng đúng chỗ, lưng không vẹo | Nhìn toàn ảnh | Loại |
| 4 | Bàn tay | 5 ngón mỗi tay, không dính, không xuyên vào đầu, cổ tay gập tự nhiên | Phóng to vùng tay | Sửa |
| 5 | KTV | Cùng mặt, tóc, đồng phục với bộ ảnh C | Đặt cạnh ảnh chính diện | Sửa |
| 6 | Khách | Đúng hồ sơ đã chọn, khác khách 7 ngày gần nhất | So log | Tạo lại |
| 7 | Ánh sáng | Bóng cùng hướng đèn thật; màu da khớp màu đèn | Nhìn bóng dưới cằm, tay | Sửa |
| 8 | Chất ảnh | Da có lỗ chân lông, tóc có sợi, không bóng nhựa; nước/bọt tự nhiên | Phóng to mặt, tóc | Sửa |
| 9 | Chi tiết lạ | Không có chữ lạ, logo méo, vật thể mới, người thứ ba | Quét 4 góc ảnh | Sửa |

Báo QC cho người dùng 1 dòng, ví dụ: `QC: nền ✅ 91% · tỷ lệ ✅ · tay ✅ · KTV ✅ · ánh sáng ✅`
