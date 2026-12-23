# 04. Tư duy đạo diễn hình ảnh

Máy quay là một người đang đứng xem chuyện này. Mỗi cảnh trả lời: người đó đứng đâu, đứng gần cỡ nào, vì sao bước tới, vì sao quay đi.

## Năm câu hỏi trước mỗi cảnh

1. **Cảnh này đổi cái gì?** Hết cảnh, người xem biết thêm hoặc cảm khác điều gì. Không đổi gì thì bỏ.
2. **Mắt nhìn vào đâu đầu tiên?** Một chỗ sáng nhất, nét nhất hoặc đang động. Hai chỗ tranh nhau là hỏng.
3. **Đang đứng về phe ai?** Đứng sau vai ai thì người xem thương người đó.
4. **Vì sao cắt đúng lúc này?** Vì có hành động mới, có ánh nhìn, có tiếng động, hoặc vì người xem vừa hiểu xong.
5. **Bỏ cảnh này phim có mất gì không?**

## Cỡ cảnh

| Cỡ | Dùng khi | Viết trong prompt |
|---|---|---|
| Toàn rất rộng | Người nhỏ giữa thế giới lớn, cô đơn, mở truyện | `wide shot, the woman small in the left third` |
| Toàn | Thấy cả người và chỗ họ đứng | `full shot` |
| Trung toàn (từ gối) | Hai người đối đáp, có hành động tay | `medium wide two-shot` |
| Trung (từ thắt lưng) | Nói chuyện bình thường | `medium shot` |
| Trung cận (từ ngực) | Lời quan trọng | `medium close-up` |
| Cận mặt | Quyết định, nhận ra, nói dối | `close-up of her face, eyes on the letter` |
| Đặc tả | Đồ vật mang nghĩa: tay run, chìa khóa, giọt nước | `extreme close-up of his thumb on the button` |

Luật dùng: **cận mặt là đồ đắt**, để dành cho một tới hai khoảnh khắc lớn nhất. Cận suốt phim thì hết chỗ để lên. Hai cảnh liền nhau phải khác cỡ và khác góc rõ rệt, nếu không sẽ giống hình bị giật.

## Độ cao và góc

- Ngang mắt: bình đẳng. Mặc định.
- Thấp hơn mắt một chút: người này đang có lực. Thấp hẳn thì thành oai, dễ buồn cười, hợp phim hài tỉnh.
- Cao nhìn xuống: người này đang bị ép. Từ trên trần nhìn thẳng xuống: bày biện, đồ vật, sự gọn gàng hoặc bừa bộn.
- Qua vai: có người đang nghe. Dùng khi phản ứng quan trọng hơn lời nói.
- Qua khung cửa, qua kính, sau kệ hàng: người xem đang nhìn trộm, tự nhiên thấy thật hơn.

## Ống kính

| Tiêu cự | Cảm giác | Hợp |
|---|---|---|
| 24 mm | Rộng, gần, méo nhẹ, có hơi thở | Chỗ chật, bước vào không gian |
| 35 mm | Như đang đứng đó | Đời thường, bám theo người |
| 50 mm | Mắt người | Thoại hai người |
| 85 mm | Tách khỏi nền, riêng tư | Cận mặt, lúc im lặng |
| 100 mm macro | Chất liệu, sợi vải, bọt, hơi nước | Sản phẩm |

Giữ hai tiêu cự cho cả phim. Mỗi cảnh một ống khác nhau thì phim như ghép từ năm người quay.

## Chuyển động phải có lý do

| Chuyển động | Nghĩa | Viết trong prompt |
|---|---|---|
| Tiến chậm | Đang nhận ra, đang căng dần | `slow push in` |
| Lùi chậm | Bị bỏ lại, sự thật lớn hơn mình tưởng | `slow pull back` |
| Trượt ngang | Lộ ra thứ đang bị che | `slow slide to the left, revealing...` |
| Bám theo sau lưng | Cùng đi vào chuyện | `following close behind her shoulder` |
| Quét nhanh | Giật mình, chuyển sự chú ý | `fast pan from the door to the counter` |
| Cầm tay, thở nhẹ | Rối, thật, không dàn dựng | `handheld, gentle breathing motion` |
| Gần như đứng yên | Tin vào diễn viên, hài tỉnh, trang trọng | `very slow push in, almost still` |

Mỗi cảnh **một** chuyển động. Lượn vòng quanh người đứng yên là dấu hiệu hàng AI rõ nhất. Đừng viết tên thiết bị (drone, gimbal, crane, dolly), model sẽ vẽ nó ra. Happy Wan nghe chữ "static" là đứng máy cả clip, nên viết `very slow push in`.

## Bố cục

- Đặt người lệch một phần ba, chừa khoảng trống phía họ đang nhìn. Khoảng trống sau lưng gây bất an, dùng khi cố ý.
- Ba lớp: tiền cảnh mờ, người ở giữa, hậu cảnh có chuyện nhỏ đang diễn ra. Một lớp là phẳng như ảnh dán.
- **Trục 180 độ:** hai người nói chuyện, máy ở một phía. Người trái luôn ở trái. Nhảy trục là người xem lạc.
- **Hướng nhìn:** mỗi ánh nhìn có đích trong cảnh (`she looks at the wet shirt`). Đừng nhắc "camera" gần chữ mắt, mặt, nhìn. Khi cần nói với người xem, viết `talks straight to the viewer`, và chỉ dùng cho người dẫn.
- Chừa chỗ cho chữ sẽ thêm khi dựng. Ghi rõ vùng trống ngay trong phân cảnh.

## Ánh sáng

Bắt đầu bằng câu hỏi: **trong căn phòng này, đèn nào đang bật?** Mọi ánh sáng phải chỉ ra được nguồn.

- Nguồn chính đặt **bên hông hoặc phía sau** người. Sáng thẳng mặt là đèn flash, phẳng lì.
- Để một phần mặt tối. Mặt sáng đều là mặt AI.
- Cứng cho nắng trưa, đèn trần, cảnh căng. Mềm cho cửa sổ ngày mưa, cảnh gần gũi.
- Hai nhiệt độ màu trong một khung cho chiều sâu: đèn vàng trong tiệm, xanh đêm ngoài đường.

| Nơi | Ánh sáng thật ở đó |
|---|---|
| Hẻm tối | Đèn đường vàng một bên, ánh tivi hắt từ nhà mở cửa |
| Tiệm nhỏ | Đèn tuýp trên cao, nắng xiên từ cửa cuốn kéo nửa chừng |
| Bếp nhà ống | Giếng trời rọi xuống, hơi nước bắt sáng |
| Quán ăn đêm | Bóng đèn trần treo thấp, khói bếp, biển hiệu hắt màu lên mặt |
| Spa, phòng khám | Cửa sổ có rèm mỏng, một đèn bàn ấm, phần còn lại dịu xuống |
| Xưởng | Cửa lớn sáng lóa sau lưng, người thợ nửa tối, tia lửa |

## Màu

- Ba màu, tỷ lệ khoảng 60, 30, 10. Viết hẳn ra: `midnight blue 55, warm cream 30, gold 15`.
- **Màu của sản phẩm là mảng 10 phần trăm đó**, và không ai khác trong khung được mặc màu ấy.
- Màu đi theo truyện: đầu phim nguội và bí, cuối phim ấm và thoáng. Đổi từ từ, đừng bật công tắc.

## Nhịp

- Phim lướt: cảnh đầu dưới 3 giây, trung bình 2 tới 3,5 giây một cảnh. Phim ngắn: 3 tới 5 giây. Phim không khí: 4 tới 7.
- Trước cú lật **chậm lại**, sau cú lật cắt nhanh hoặc im bặt.
- Cắt **trong lúc đang động**: tay đang đưa lên thì cắt, cảnh sau tay chạm tới. Mắt không thấy vết.
- Tiếng đi trước hình nửa giây, hoặc kéo tiếng cảnh cũ sang cảnh mới. Đây là thứ làm phim "liền" hơn mọi hiệu ứng chuyển cảnh.
- Hiệu ứng, kỹ xảo chỉ đặt ở **một** chỗ: đúng cú lật. Rải đều thì không chỗ nào còn đáng nhớ.

## Dẫn diễn viên

Đừng viết cảm xúc, viết **việc họ làm khi có cảm xúc đó**.

| Đừng viết | Viết |
|---|---|
| Cô ấy buồn | Cô xếp lại cái khăn đã xếp xong rồi |
| Anh hồi hộp | Anh bấm bút ba lần, ngừng, giấu tay xuống bàn |
| Bà vui | Bà quay đi chỗ khác để cười |
| Khách hài lòng | Khách sờ thêm lần nữa, nhìn quanh, rồi bỏ vô giỏ hai cái |

- Mỗi nhân vật **có một việc cho tay** trong cảnh. Người đứng không là người mẫu.
- Mỗi nhân vật **muốn một thứ ngay lúc này**, kể cả người nghe.
- Người nghe quan trọng bằng người nói. Cú hài nằm ở mặt người nghe.
- Diễn nhỏ lại. Hài thì càng tỉnh càng cười.

## Âm thanh

1. **Nền chỗ đó:** mưa trên mái tôn, quạt trần, xe ngoài hẻm. Không có nền là nghe ra phòng thu.
2. **Tiếng của hành động:** nắp nồi, băng keo, chìa khóa. Thu gần, hơi to hơn đời thật.
3. **Nhạc:** vào trễ, ra đúng lúc. Một nhạc cụ làm chủ. Cho nhạc **ngừng hẳn** trước câu quan trọng nhất.

Chọn **một tiếng làm dấu**: tiếng "ting", tiếng kéo cửa cuốn. Lặp lại ba lần, lần thứ ba mang nghĩa khác.

## Sản phẩm lên hình

- Cho hàng **vào phim như một nhân vật**: được nhắc hoặc cần tới trước khi thấy.
- Quay hàng trong tay người đang dùng. Hàng xoay trên nền trơn chỉ hợp thẻ kết.
- Một cận chất liệu thật gần, một cảnh kích thước thật bên cạnh bàn tay.
- Hình dáng, nhãn, màu phải theo ảnh thật của chủ. Nhãn có chữ thì quay góc không đọc được chữ, hoặc ghép ảnh thật khi dựng.
- Hàng lên hình khoảng một phần tư tới một phần ba thời lượng là đủ nhớ.

## Liên tục

Mỗi clip kiểm bốn nhóm, vì mỗi clip là một lần tạo riêng:

- **Người:** mặt, tóc, quần áo tả đủ từ cổ tới giày, phụ kiện, ai đeo gì tay nào.
- **Chỗ:** cửa bên nào, quầy bên nào, ai đứng trái ai đứng phải.
- **Trạng thái:** áo ướt hay khô, ly đầy hay vơi, đèn bật hay tắt, bao nhiêu món đồ.
- **Giờ:** ánh sáng ngoài cửa sổ.

## Bảy dấu hiệu "hình AI" và cách tránh

| Dấu hiệu | Vì sao ra vậy | Làm thế này |
|---|---|---|
| Da như nhựa, ai cũng đẹp giống nhau | Prompt khen đẹp | Tả nét riêng: tàn nhang, nếp cười, tóc bết mồ hôi, `real skin with pores` |
| Phòng như showroom | Không tả đồ thật | Ba món đồ cũ, lệch, có người dùng: quạt bám bụi, dép để ngược, lịch treo tường |
| Sáng đều khắp nơi | Không nêu nguồn sáng | Một nguồn, một phía, có chỗ tối |
| Máy lượn vô cớ | Sợ hình đứng | Một chuyển động, có lý do |
| Mọi thứ quay chậm | Lẫn chậm với sang | Tốc độ thật, chỉ chậm ở đúng một cảnh |
| Ai cũng nhìn ống kính mỉm cười | Ánh nhìn không có đích | Cho mỗi người một thứ để nhìn |
| Chữ méo, logo lạ | Bắt model vẽ chữ | Chữ thêm khi dựng |

Tránh chữ `epic, cinematic, masterpiece, 4k, hyperrealistic`. Chúng kéo hình về phía đồ họa. Tả sự thật chụp được: hạt phim, vệt mờ chuyển động, ống kính cầu, độ sâu nông.
