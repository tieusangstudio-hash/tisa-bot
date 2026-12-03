/* Coach 1:1 (V3.86): dữ liệu lộ trình 11 chặng (V3.94) và bộ câu hỏi chẩn đoán doanh nghiệp.
   Sửa nội dung ở đây (tools/coach/src/) rồi chạy tools/coach/build_coach.py. Mã câu hỏi (id) không đổi sau khi đã có
   học viên trả lời, vì câu trả lời lưu theo id. */
(function () {
  "use strict";

  // V3.97: lộ trình 12 chặng. "ma" là mã cố định của chặng (khóa dữ liệu bài làm, nộp, duyệt, việc thầy giao đều theo mã
  // nên đổi thứ tự không phải chuyển dữ liệu); "so" là số thứ tự hiển thị. Mã 1..11 là số chặng của bản 11 chặng cũ, 12 là chặng mới.
  var CHANG = [
    { ma: 1, ten: "Khởi động", ngan: "Hiểu lộ trình và cách làm việc với AI",
      muc_tieu: "Nắm được 12 chặng của chương trình, cách Coach 1:1 kết hợp với TISA AGENT, và cách nộp bài cho thầy duyệt.",
      dau_ra: ["Hiểu đích đến sau 12 chặng", "Biết dùng Trợ lý Coach và nút AI ở từng phần"], tu_qua: true },
    { ma: 2, ten: "Chẩn đoán doanh nghiệp", ngan: "Trả lời bộ câu hỏi, nhận báo cáo chẩn đoán",
      muc_tieu: "Trả lời đầy đủ bộ câu hỏi về doanh nghiệp. AI phân tích, chấm điểm 8 mảng, chỉ ra chỗ thiếu sót và các hệ thống cần áp dụng để tăng doanh thu, giảm chi phí.",
      dau_ra: ["Bộ câu trả lời đầy đủ", "Báo cáo chẩn đoán (xem trên web, tải PDF)"] },
    { ma: 4, ten: "Chân dung khách hàng", ngan: "Các tệp khách, nỗi đau, khao khát thật từ thị trường",
      muc_tieu: "Vẽ chân dung khách hàng mục tiêu: các tệp khách, nỗi đau, khao khát, mong muốn, lý do mua. Dùng Apify nghiên cứu bình luận và đánh giá thật trên các nền tảng tại Việt Nam để kiểm chứng.",
      dau_ra: ["Ít nhất 3 tệp khách hàng đủ hồ sơ", "Tệp ưu tiên", "Bản đồ thông điệp: thông điệp chính, hook, lời gỡ chần chừ"] },
    { ma: 12, ten: "Phễu sản phẩm 0đ-1đ-3đ-10đ", ngan: "Bậc thang sản phẩm từ quà miễn phí tới gói cao cấp",
      muc_tieu: "Thiết kế bậc thang sản phẩm cho từng tệp khách: quà 0đ để làm quen, sản phẩm 1đ để khách xuống tiền lần đầu, sản phẩm chính 3đ, gói cao cấp 10đ, và cách đưa khách đi lên từng bậc.",
      dau_ra: ["Quà 0đ thu khách", "Sản phẩm mở đầu 1đ", "Sản phẩm chính 3đ", "Gói cao cấp 10đ", "Đường chuyển khách qua các bậc"] },
    { ma: 3, ten: "Mục tiêu tài chính", ngan: "Từ lợi nhuận mong muốn ra số cần bán mỗi ngày",
      muc_tieu: "Nhập mục tiêu lợi nhuận mỗi tháng, giá bán, giá vốn, chi phí biến đổi và chi phí cố định (theo các sản phẩm ở phễu sản phẩm). Hệ thống tự tính doanh thu cần, số sản phẩm, số đơn mỗi ngày, điểm hòa vốn và các chỉ số kinh doanh.",
      dau_ra: ["Bảng mục tiêu tài chính đã soát", "Con số bán mỗi ngày học viên cam kết"] },
    { ma: 6, ten: "Thương hiệu và sản xuất nội dung", ngan: "Bộ nhận diện, quy trình content, ảnh, video",
      muc_tieu: "Xác định tone màu, font chữ, phong cách thiết kế, giọng văn và thông điệp cho từng tệp khách. Xây quy trình viết content, thiết kế ảnh, làm video và video quảng cáo; nghiên cứu nội dung đang hút view và quảng cáo đối thủ.",
      dau_ra: ["Bộ nhận diện thương hiệu", "Quy trình content, ảnh, video", "Cộng sự Content, Thiết kế, Edit video trong TISA BOT"] },
    { ma: 5, ten: "Hệ thống marketing đa kênh", ngan: "Chọn kênh, tuyến nội dung, phễu 0 đồng",
      muc_tieu: "Từ số sản phẩm cần bán, chọn kênh nơi các tệp khách hay ở, tuyến nội dung bám từng tệp, nghiên cứu đối thủ và giá thị trường. Tính phễu 0 đồng (bao nhiêu view, bao nhiêu video) và phễu trả phí (ngân sách quảng cáo cần mỗi tháng).",
      dau_ra: ["Danh sách kênh và tuyến nội dung", "Bảng phễu 0 đồng và trả phí"] },
    { ma: 7, ten: "Leadpage", ngan: "Trang tặng quà, thu data, bán hàng hoặc đặt lịch hợp ngành",
      muc_tieu: "Làm ít nhất 1 trang hợp ngành (tặng quà 0đ, thu data, bán hàng, sự kiện, đặt lịch), không bắt buộc làm đủ các loại. Khi cần thì làm thêm trang và nối thành đường đi của khách, đúng bộ nhận diện, đưa lên Quản lý web của TISA BOT có link thật.",
      dau_ra: ["Ít nhất 1 trang chạy thật trên Quản lý web", "Đường đi của khách (nếu làm nhiều trang)"] },
    { ma: 10, ten: "Tư vấn và chốt sale", ngan: "Trả lời khách, chốt đơn, chăm sau bán",
      muc_tieu: "Xây kịch bản từ lúc khách nhắn tới lúc chốt và chăm sau bán: chào, hỏi nhu cầu, tư vấn, báo giá, xử lý từ chối, chốt đơn, mời đúng bậc sản phẩm. Cài câu trả lời cho chatbot 24/7, tạo cộng sự tư vấn trong TISA BOT và luyện chốt sale với khách giả lập do AI đóng vai.",
      dau_ra: ["Kịch bản tư vấn và chốt sale", "Bộ xử lý từ chối", "Chatbot và cộng sự tư vấn", "Tỷ lệ chốt mục tiêu"] },
    { ma: 8, ten: "CRM, chăm sóc và bán thêm", ngan: "Lưu data, chăm sóc, đưa khách lên bậc cao hơn",
      muc_tieu: "Lưu data khách hàng để chăm sóc và bán thêm: đưa khách từ bậc 1đ lên 3đ, từ 3đ lên 10đ; kịch bản Zalo, tư vấn tự động và quy trình cho sale.",
      dau_ra: ["Bảng CRM", "Kịch bản chăm sóc và bán thêm", "Cộng sự Sale/CSKH trong TISA BOT"] },
    { ma: 9, ten: "Chạy quảng cáo", ngan: "Khuếch đại hệ thống đã chạy bằng ngân sách đã tính",
      muc_tieu: "Khi leadpage, kịch bản chốt và CRM đã sẵn sàng mới chạy quảng cáo: lên chiến dịch theo ngân sách ở phễu trả phí (chặng 7), chờ duyệt rồi mới chạy; theo dõi chi phí mỗi đơn so với mức tối đa ở chặng 5.",
      dau_ra: ["Chiến dịch quảng cáo đã duyệt", "Ngưỡng tắt, giữ, tăng ngân sách"] },
    { ma: 11, ten: "Đo lường và tối ưu", ngan: "Số thực mỗi tuần so với kế hoạch",
      muc_tieu: "Mỗi tuần nhập số thực (khách hỏi, đơn, doanh thu, chi phí quảng cáo). AI so với kế hoạch, chỉ ra chỗ nghẽn và 3 việc tuần sau.",
      dau_ra: ["Báo cáo tuần", "3 việc ưu tiên tuần sau"] }
  ];
  CHANG.forEach(function (c, i) { c.so = i + 1; });
  var SO_MA = {}; CHANG.forEach(function (c) { SO_MA[c.ma] = c.so; });

  var NHOM = [
    { id: "A", ten: "Doanh nghiệp và sản phẩm" },
    { id: "B", ten: "Doanh thu và tài chính" },
    { id: "C", ten: "Khách hàng và thị trường" },
    { id: "D", ten: "Marketing và bán hàng" },
    { id: "E", ten: "Nhân sự và vận hành" },
    { id: "F", ten: "Học tập và mục tiêu" }
  ];

  var NGANH = ["Bán lẻ sản phẩm", "Dịch vụ (spa, phòng khám, sửa chữa…)", "Khóa học, sản phẩm số", "Ăn uống (F&B)", "B2B, bán sỉ, đại lý", "Khác"];

  // kieu: "chu" (ô chữ dài) | "chon" (chọn một). goi_y: vì sao hỏi, cần ghi gì. vi_du: gợi ý trong ô trống.
  var CAU_HOI = [
    { id: "a1", nhom: "A", hoi_kn: "Tên dự định của doanh nghiệp hoặc thương hiệu? Đang ở bước nào (mới ý tưởng, đang làm mẫu, đã bán thử)?", hoi: "Tên doanh nghiệp hoặc thương hiệu, đã hoạt động được bao lâu?", vi_du: "Thời Trang Linen, bán được 3 năm, 1 cửa hàng ở Q.10" },
    { id: "a2", nhom: "A", hoi: "Ngành kinh doanh của anh/chị gần nhất với nhóm nào?", kieu: "chon", chon: NGANH,
      goi_y: "Chọn đúng nhóm để hệ thống gợi ý số liệu, kênh và cách tính phù hợp ngành." },
    { id: "a3", nhom: "A", hoi_kn: "Định bán món nào trước để thử thị trường? Vì sao chọn món đó?", hoi: "Sản phẩm, dịch vụ nào là chủ lực? Món nào bán chạy nhất, món nào lời nhất?",
      goi_y: "Danh sách đầy đủ kèm giá nhập ở bảng Danh mục ngay trên. Ô này chỉ cần ghi 1 đến 3 món chủ lực.", vi_du: "Áo linen nữ 480K bán chạy nhất; set bộ 850K lời nhất" },
    { id: "a4", nhom: "A", hoi: "Vì sao khách chọn anh/chị thay vì đối thủ? Điểm khác biệt là gì?",
      goi_y: "Nghĩ theo lời khách hay khen, không phải điều mình muốn nói.", vi_du: "Vải linen Nhật, may kỹ, đổi size miễn phí 7 ngày" },
    { id: "a5", nhom: "A", hoi_kn: "Dự định bán ở đâu: online (kênh nào), sàn TMĐT, cửa hàng, hay bán qua người quen trước?", hoi: "Đang bán ở đâu: cửa hàng, online (kênh nào), sàn TMĐT, sỉ hay đại lý? Tỷ lệ mỗi nơi khoảng bao nhiêu?",
      vi_du: "Cửa hàng 30%, Facebook + Zalo 50%, Shopee 20%" },
    { id: "a6", nhom: "A", tuy_chon: 1, hoi: "Đã có món giá thấp để khách mua thử, quà tặng miễn phí, combo hay gói cao cấp chưa? Giá bao nhiêu?",
      goi_y: "Dùng cho chặng Phễu sản phẩm. Chưa có thì ghi chưa có.", vi_du: "Có khăn linen 149K bán kèm, combo 2 áo 900K, chưa có quà tặng" },
    { id: "a7", nhom: "A", tuy_chon: 1, hoi: "Đã có logo, màu sắc, giọng văn thống nhất trên các kênh chưa?",
      goi_y: "Dùng cho chặng Thương hiệu.", vi_du: "Có logo, màu be và nâu; mỗi người viết bài một giọng" },

    { id: "b1", nhom: "B", kn: 1, hoi: "Doanh thu trung bình mỗi tháng trong 3 tháng gần nhất?",
      goi_y: "Ước lượng cũng được, ghi rõ tháng cao nhất và thấp nhất nếu chênh nhiều.", vi_du: "Khoảng 180tr/tháng, cao nhất 230tr, thấp nhất 140tr" },
    { id: "b2", nhom: "B", kn: 1, hoi: "Lợi nhuận thực mỗi tháng sau khi trừ hết chi phí (kể cả lương của chính mình)?",
      goi_y: "Nhiều chủ doanh nghiệp chưa trừ lương của mình hoặc chi phí ẩn. Ghi con số anh/chị thực sự giữ lại được.", vi_du: "Khoảng 25 đến 30tr" },
    { id: "b3", nhom: "B", kn: 1, hoi: "Mỗi tháng bao nhiêu đơn hoặc bao nhiêu khách? Giá trị trung bình mỗi đơn?", vi_du: "Khoảng 350 đơn, trung bình 520K/đơn" },
    { id: "b4", nhom: "B", hoi_kn: "Giá vốn dự kiến của sản phẩm chính? Vốn ban đầu sẵn sàng bỏ ra khoảng bao nhiêu?", hoi: "Giá vốn của sản phẩm chính và các khoản chi lớn nhất mỗi tháng?",
      goi_y: "Ví dụ mặt bằng, lương, quảng cáo, vận chuyển, phí sàn.", vi_du: "Giá vốn áo 280K. Mặt bằng 15tr, lương 3 nhân viên 24tr, quảng cáo 20tr" },
    { id: "b5", nhom: "B", kn: 1, hoi: "Có tách tiền doanh nghiệp với tiền cá nhân không? Đang ghi sổ thu chi, lãi lỗ bằng gì?",
      vi_du: "Chưa tách, ghi tay vào sổ, cuối tháng mới cộng" },
    { id: "b6", nhom: "B", kn: 1, tuy_chon: 1, hoi: "Doanh thu có theo mùa không? Tháng nào cao, tháng nào thấp?",
      vi_du: "Cao tháng 3 đến 6 và trước Tết, thấp tháng 7, 8" },
    { id: "b7", nhom: "B", kn: 1, tuy_chon: 1, hoi: "Tiền đang kẹt ở hàng tồn hoặc công nợ khoảng bao nhiêu? Có lúc thiếu tiền xoay vòng không?",
      goi_y: "Nhiều shop lãi trên giấy nhưng thiếu tiền vì tồn kho.", vi_du: "Tồn khoảng 120tr hàng mẫu cũ, cuối tháng hay thiếu tiền nhập hàng mới" },

    { id: "c1", nhom: "C", hoi_kn: "Dự định bán cho ai? (tuổi, giới tính, nghề nghiệp, thu nhập, ở đâu)", hoi: "Khách hàng chính là ai? (tuổi, giới tính, nghề nghiệp, thu nhập, ở đâu)",
      vi_du: "Nữ 28 đến 40 tuổi, nhân viên văn phòng, thu nhập 12 đến 25tr, ở TP.HCM và Hà Nội" },
    { id: "c2", nhom: "C", hoi_kn: "Khách cần sản phẩm này để giải quyết vấn đề gì? Anh/chị đã hỏi thử ai chưa, họ nói gì?", hoi: "Khách mua để giải quyết vấn đề gì hoặc vì mong muốn gì? Câu khách hay hỏi nhất trước khi mua?",
      goi_y: "Câu hỏi thường gặp chính là nỗi lo của khách, rất quý cho làm nội dung.", vi_du: "Muốn mặc mát, lịch sự đi làm. Hay hỏi: vải có nhăn không, có size lớn không" },
    { id: "c3", nhom: "C", kn: 1, hoi: "Khách mới đến từ đâu nhiều nhất? Bao nhiêu phần trăm khách quay lại mua lần 2?",
      vi_du: "Chủ yếu từ quảng cáo Facebook và bạn giới thiệu. Khoảng 25% quay lại" },
    { id: "c4", nhom: "C", hoi: "3 đối thủ chính là ai? Giá và cách bán của họ so với mình thế nào?",
      goi_y: "Ghi tên trang, link nếu có. Chặng 3 và 7 sẽ dùng để AI nghiên cứu thêm.", vi_du: "Linen A (giá thấp hơn 10%, live mỗi tối), Linen B (đắt hơn, làm TikTok mạnh)" },
    { id: "c5", nhom: "C", kn: 1, tuy_chon: 1, hoi: "Khách hay phàn nàn, đổi trả vì lý do gì? Điểm đánh giá trung bình trên sàn, Google bao nhiêu?",
      vi_du: "Đổi size khoảng 8% đơn, hay chê vải nhăn; Shopee 4,8 sao" },

    { id: "d1", nhom: "D", hoi_kn: "Đang có kênh nào sẵn (Facebook cá nhân, Zalo, TikTok…)? Dự định dùng kênh nào để bán?", hoi: "Đang dùng những kênh nào (Facebook, TikTok, Zalo, YouTube, Shopee, website…)? Kênh nào ra đơn nhiều nhất?",
      vi_du: "Fanpage 12K theo dõi, TikTok mới lập, Zalo cá nhân. Ra đơn nhiều nhất là Fanpage" },
    { id: "d2", nhom: "D", kn: 1, hoi: "Mỗi tuần đăng bao nhiêu bài và video? Ai làm? Video tốt nhất được bao nhiêu view, ra đơn không?",
      vi_du: "3 bài, 1 video/tuần, tự làm. Video tốt nhất 40K view, ra khoảng 15 đơn" },
    { id: "d3", nhom: "D", kn: 1, hoi: "Có chạy quảng cáo không? Mỗi tháng chi bao nhiêu, khoảng bao nhiêu tiền ra 1 tin nhắn và 1 đơn?",
      goi_y: "Chưa chạy thì ghi chưa. Số này dùng để tính ngân sách ở chặng 7.", vi_du: "20tr/tháng, khoảng 25K/tin nhắn, 90K/đơn" },
    { id: "d4", nhom: "D", kn: 1, hoi: "Ai tư vấn và chốt đơn? Quy trình từ lúc khách nhắn tới lúc mua? Tỷ lệ chốt khoảng bao nhiêu?",
      vi_du: "2 bạn sale trực inbox, gửi ảnh và bảng size rồi báo giá. Chốt khoảng 30%" },
    { id: "d5", nhom: "D", kn: 1, hoi: "Có lưu danh sách khách (số điện thoại, Zalo) và chăm sóc lại sau khi mua không? Làm thế nào?",
      vi_du: "Có lưu trên Excel nhưng chưa chăm lại, thỉnh thoảng nhắn khi có hàng mới" },
    { id: "d6", nhom: "D", kn: 1, tuy_chon: 1, hoi: "Đã có website hoặc trang thu số điện thoại khách chưa? Mỗi tháng thu được bao nhiêu số?",
      goi_y: "Dùng cho chặng Leadpage.", vi_du: "Chưa có web, chỉ thu số qua tin nhắn, khoảng 200 số mỗi tháng" },
    { id: "d7", nhom: "D", kn: 1, tuy_chon: 1, hoi: "Khách nhắn tin thì bao lâu được trả lời? Có trực ngoài giờ không?",
      goi_y: "Tốc độ trả lời ảnh hưởng mạnh tới tỷ lệ chốt.", vi_du: "Giờ hành chính 5 đến 10 phút, sau 21h để sáng hôm sau mới trả lời" },

    { id: "e1", nhom: "E", kn: 1, tuy_chon: 1, hoi: "Ghi chú thêm về nhân sự (bán thời gian, cộng tác viên, người nhà làm không lương, thưởng, hoa hồng, sắp tuyển thêm…)", vi_du: "2 bạn sale làm bán thời gian, thưởng 2% doanh số; vợ phụ đóng gói không lương; sắp tuyển 1 người quay video" },
    { id: "e2", nhom: "E", kn: 1, hoi: "Việc gì anh/chị đang tự ôm nhiều nhất? Mỗi ngày mất bao nhiêu giờ cho việc đó?",
      goi_y: "Đây là chỗ đầu tiên nên giao cho AI hoặc nhân viên.", vi_du: "Làm nội dung và trả lời khách, khoảng 5 giờ/ngày" },
    { id: "e3", nhom: "E", hoi_kn: "Đang biết dùng công cụ gì? (Canva, ChatGPT, Excel, phần mềm bán hàng…)", hoi: "Đang dùng phần mềm, công cụ gì? (quản lý bán hàng, CRM, kế toán, website, chatbot, AI…)",
      vi_du: "KiotViet, Canva, ChatGPT bản miễn phí. Chưa có website, chưa có chatbot" },
    { id: "e4", nhom: "E", kn: 1, hoi: "Đã có quy trình viết sẵn cho nhân viên chưa (tư vấn, giao hàng, chăm sóc)? Khâu nào hay bị lỗi?",
      vi_du: "Chưa viết thành văn bản. Hay lỗi giao nhầm size và trả lời khách chậm buổi tối" },
    { id: "e5", nhom: "E", kn: 1, tuy_chon: 1, hoi: "Giấy phép kinh doanh, công bố sản phẩm, hóa đơn đã đủ chưa?",
      goi_y: "Thiếu giấy tờ dễ bị khóa quảng cáo, khóa gian hàng (mỹ phẩm, thực phẩm, spa).", vi_du: "Có hộ kinh doanh, chưa công bố mỹ phẩm, chưa xuất hóa đơn điện tử" },

    { id: "f1", nhom: "F", hoi: "Đã học những khóa nào (kinh doanh, marketing, quảng cáo, AI)? Đã áp dụng được gì, phần nào chưa làm được?",
      vi_du: "Học 2 khóa quảng cáo Facebook, áp dụng được target. Chưa làm được nội dung đều" },
    { id: "f2", nhom: "F", hoi: "Mục tiêu lợi nhuận mỗi tháng anh/chị muốn đạt sau 3 tháng và sau 12 tháng?",
      goi_y: "Chặng 5 sẽ tính ngược từ con số này ra số cần bán mỗi ngày.", vi_du: "3 tháng: 60tr/tháng. 12 tháng: 100tr/tháng" },
    { id: "f3", nhom: "F", hoi_kn: "Điều anh/chị lo nhất khi bắt đầu kinh doanh là gì?", hoi: "Khó khăn lớn nhất đang cản trở việc tăng doanh thu là gì?", vi_du: "Không có thời gian làm nội dung, quảng cáo ngày càng đắt" },
    { id: "f4", nhom: "F", hoi: "Mỗi tuần dành được bao nhiêu giờ để học và triển khai? Ngân sách sẵn sàng cho marketing mỗi tháng?",
      vi_du: "10 giờ/tuần. Ngân sách 25 đến 30tr/tháng" },
    { id: "f5", nhom: "F", hoi: "Sau chương trình Coach 1:1, điều gì xảy ra thì anh/chị thấy xứng đáng?",
      vi_du: "Có hệ thống ra đơn đều mỗi ngày mà không phải tự ôm hết, lợi nhuận đạt 60tr/tháng" }
  ];

  // Chặng 3: các khoản gợi ý sẵn (học viên sửa, thêm, bớt được).
  var CP_BIEN_DOI = [
    { ten: "Vận chuyển, giao hàng", kieu: "tien", gt: "" },
    { ten: "Đóng gói, quà kèm", kieu: "tien", gt: "" },
    { ten: "Phí sàn, phí thanh toán", kieu: "pt", gt: "" },
    { ten: "Hoa hồng sale", kieu: "pt", gt: "" },
    { ten: "Quảng cáo mỗi sản phẩm (nếu đã biết)", kieu: "tien", gt: "" }
  ];
  var CP_CO_DINH = [
    { ten: "Mặt bằng", gt: "" },
    { ten: "Lương nhân viên", gt: "" },
    { ten: "Lương của chủ", gt: "" },
    { ten: "Phần mềm, công cụ, AI", gt: "" },
    { ten: "Điện, nước, internet", gt: "" },
    { ten: "Chi phí khác", gt: "" }
  ];

  // Khung 6 phần cho mỗi chặng (V3.97 thử ở chặng 4): hiểu chặng, bài thầy giao, làm cùng AI theo từng vấn đề,
  // gỡ vướng, ghi chú, tổng kết. "the" là từng thẻ vấn đề: câu hỏi (tu = lấy sẵn từ câu chẩn đoán), khoa = phần kết quả
  // AI ghi vào x.<luu> (giữ đúng khóa cũ để bài đã làm không mất), dang = khuôn JSON gửi cho AI.
  // Chặng 6 chia phần (V3.99): [mã, biểu tượng, tên, mô tả]. Dùng chung cho khung thẻ ở đây và giao diện trong coach-app.js.
  var TH_PHAN = [
    ["tai_san", "📁", "Tài sản đang có", "Tải lên logo, ảnh người hoặc nhân vật đại diện, ảnh sản phẩm, ấn phẩm cũ. AI đọc ảnh để giữ lại màu và phong cách đang dùng, các phần sau phát triển từ đó. Chưa có gì thì bỏ qua."],
    ["dinh_vi", "🧭", "Nền tảng và định vị", "Sứ mệnh, giá trị cốt lõi, tính cách thương hiệu, câu định vị (bán cho ai, khác đối thủ ở đâu), lời hứa với khách."],
    ["thong_diep", "💬", "Khẩu hiệu và thông điệp", "Câu khẩu hiệu, thông điệp chủ đạo, thông điệp riêng cho từng tệp khách, câu chuyện thương hiệu."],
    ["giong_van", "🗣", "Giọng văn", "Cách xưng hô, nên và không nên, từ hay dùng, từ cấm, caption và tin nhắn mẫu."],
    ["mau", "🎨", "Bảng màu", "5 màu có mã HEX: chính, phụ, nhấn, nền, chữ. Xem trước ngay trên một bài đăng mẫu."],
    ["font", "🔤", "Font chữ", "Cặp font tiêu đề và nội dung có tiếng Việt, xem trước bằng chữ có dấu."],
    ["logo", "✒️", "Logo và quy tắc dùng logo", "Ý tưởng logo, màu, bố cục và quy tắc dùng. Máy đã kết nối ChatGPT thì vẽ thử được. Đã có logo thì AI chuẩn hóa và viết quy tắc."],
    ["guong_mat", "🧑", "Gương mặt thương hiệu", "Người thật hoặc nhân vật đại diện: ngoại hình, trang phục, góc chụp, biểu cảm, câu cửa miệng."],
    ["hinh_anh", "📷", "Hình ảnh, video và ấn phẩm", "Quy tắc chụp và thiết kế ảnh, phong cách video, danh sách ấn phẩm cần làm kèm kích thước và câu lệnh tạo ảnh."],
    ["quy_trinh", "🎬", "Quy trình nội dung và cộng sự AI", "Nhịp đăng mỗi tuần, quy trình viết bài và làm video, bản giao việc edit video, ý tưởng video quảng cáo, cộng sự AI làm thay."]
  ];
  var KHUNG = {
    2: {
      luu: "c2",
      ly_thuyet: {
        la_gi: "Chẩn đoán doanh nghiệp giống đi khám tổng quát trước khi chữa bệnh: trả lời một bộ câu hỏi về sản phẩm, tài chính, khách hàng, marketing, bán hàng, vận hành và mục tiêu. AI đọc toàn bộ, chấm điểm 8 mảng theo một thang chung, chỉ ra chỗ đang rò tiền và các hệ thống cần làm trước.",
        giup_gi: ["Biết chính xác doanh nghiệp đang mạnh, yếu ở đâu, không đoán mò", "Thấy được tiền đang mất mỗi tháng vì những thiếu sót nào", "Có thứ tự ưu tiên: việc gì làm tuần này, việc gì để sau", "Mọi chặng sau đều dựa trên câu trả lời ở đây nên AI cá nhân hóa đúng"],
        lam_gi: ["Trả lời 6 nhóm câu hỏi (có thể điền sẵn từ Bộ não, phỏng vấn cùng trợ lý, hoặc bấm Gợi ý ở từng câu)", "Ghi có số khi được: doanh thu, số đơn, tỷ lệ chốt, chi phí", "Bấm lập báo cáo chẩn đoán, đọc kỹ phần tiền đang mất và 3 việc làm ngay", "Trả lời thêm các câu báo cáo nhắc rồi lập lại để chính xác hơn"],
        sai_lam: ["Trả lời chung chung, không có con số", "Ghi điều mình mong muốn thay vì điều đang xảy ra thật", "Bỏ qua phần tài chính vì ngại, khiến cả lộ trình tính sai", "Lập báo cáo xong không đọc phần giả định và câu cần trả lời thêm"],
        lay_tu: [[1, "Hiểu lộ trình và cách làm việc với AI"]],
        dua_cho: [[4, "Khách hàng chính, câu khách hay hỏi"], [12, "Sản phẩm, giá hiện có"], [3, "Doanh thu, chi phí, mục tiêu lợi nhuận"], [5, "Kênh đang dùng, đối thủ"], [10, "Quy trình tư vấn, tỷ lệ chốt"]]
      },
      the: [
        { id: "nhom_A", dac_biet: "nhom", nhom: "A", ten: "Doanh nghiệp và sản phẩm", icon: "🏪", mo_ta: "Bán gì, giá bao nhiêu, khác đối thủ ở đâu, bán ở những nơi nào." },
        { id: "nhom_B", dac_biet: "nhom", nhom: "B", ten: "Doanh thu và tài chính", icon: "💰", mo_ta: "Doanh thu, lợi nhuận thật, số đơn, giá vốn, dòng tiền. Phần quan trọng nhất, nên có số." },
        { id: "nhom_C", dac_biet: "nhom", nhom: "C", ten: "Khách hàng và thị trường", icon: "👥", mo_ta: "Khách là ai, mua vì sao, đến từ đâu, mua lại bao nhiêu, đối thủ là ai." },
        { id: "nhom_D", dac_biet: "nhom", nhom: "D", ten: "Marketing và bán hàng", icon: "📣", mo_ta: "Kênh, nội dung, quảng cáo, tư vấn chốt đơn, chăm sóc lại khách." },
        { id: "nhom_E", dac_biet: "nhom", nhom: "E", ten: "Nhân sự và vận hành", icon: "⚙️", mo_ta: "Ai làm gì, việc chủ đang ôm, công cụ, quy trình, giấy tờ." },
        { id: "nhom_F", dac_biet: "nhom", nhom: "F", ten: "Học tập và mục tiêu", icon: "🎯", mo_ta: "Đã học gì, mục tiêu lợi nhuận, khó khăn lớn nhất, thời gian và ngân sách." },
        { id: "bao_cao", dac_biet: "bao_cao", ten: "Báo cáo chẩn đoán", icon: "📊", mo_ta: "AI phân tích toàn bộ câu trả lời: chấm 8 mảng, tiền đang mất, 3 việc làm ngay, hệ thống cần làm theo từng chặng." }
      ],
      dau_ra: [["Trả lời đủ câu bắt buộc của 6 nhóm", "nhom_tat_ca"], ["Báo cáo chẩn đoán (xem trên web, tải PDF)", "bao_cao"]]
    },
    4: {
      luu: "c4",
      ly_thuyet: {
        la_gi: "Chân dung khách hàng là bức tranh rõ ràng về MỘT người khách điển hình: họ là ai, sống thế nào, đang khổ vì điều gì, mong điều gì, vì sao mua và vì sao còn chần chừ. Vẽ từ lời nói thật của khách (bình luận, đánh giá, tin nhắn), không vẽ theo cảm tính.",
        giup_gi: ["Viết nội dung, quảng cáo trúng nỗi đau nên ít tốn tiền hơn", "Biết khách ở kênh nào để chọn kênh đúng", "Chuẩn bị sẵn câu trả lời cho lý do chần chừ, tư vấn chốt dễ hơn", "Chọn đúng quà tặng, ưu đãi khách thật sự muốn"],
        lam_gi: ["Ghi điều mình đang biết về khách", "Kiểm chứng bằng bình luận, đánh giá thật (AI Agent dùng Apify)", "Dựng 3 đến 5 tệp khách, chọn tệp ưu tiên", "Ra bản đồ thông điệp dùng cho nội dung, quảng cáo, tư vấn", "Sửa lại kết quả theo hiểu biết của mình, chốt từng phần", "Ghi những chỗ còn vướng ở phần Gỡ vướng"],
        sai_lam: ["Vẽ khách theo ý mình, không có câu nói thật nào của khách", "Chọn khách quá rộng (ví dụ: phụ nữ 18 đến 45 tuổi)", "Chỉ liệt kê tuổi, nghề mà bỏ qua nỗi đau và lý do chần chừ"],
        lay_tu: [[2, "Sản phẩm, khách hiện tại, câu khách hay hỏi, đối thủ"]],
        dua_cho: [[12, "Sản phẩm từng bậc cho từng tệp"], [6, "Thông điệp, giọng văn cho từng tệp"], [5, "Kênh khách hay xem"], [7, "Tiêu đề, quà tặng leadpage"], [10, "Xử lý từ chối khi tư vấn"], [9, "Tệp khách quảng cáo"]]
      },
      the: [
        { id: "biet", ten: "Điều anh/chị đang biết", icon: "🧠", dac_biet: "hoi",
          mo_ta: "Bắt đầu từ những gì anh/chị đã thấy khi bán hàng. Điền sẵn từ chặng 2, sửa lại nếu cần. Khoảng 2 phút.",
          cau: [
            { id: "ai", hoi: "Hiện những ai đang mua của anh/chị? Kể các nhóm khách khác nhau (tuổi, nghề, hoàn cảnh)", tu: "cd.c1", vd: "Nữ văn phòng 28 đến 35; mẹ bỉm sau sinh; sinh viên năm cuối da mụn" },
            { id: "nhom", hoi: "Nhóm nào mua nhiều, dễ chốt, mua lại nhiều nhất? Nhóm nào khó chốt, vì sao?", vd: "Dân văn phòng mua nhiều và mua lại; sinh viên hỏi nhiều nhưng ngại giá" },
            { id: "than", hoi: "Khách hay hỏi gì, hay than phiền gì trước và sau khi mua?", tu: "cd.c2", vd: "Có size lớn không, vải có nhăn không; sau mua hay than giao chậm" }
          ] },
        { id: "du_lieu", ten: "Kiểm chứng bằng dữ liệu thật", icon: "🔎", dac_biet: "apify",
          mo_ta: "AI Agent dùng Apify đọc bình luận, đánh giá thật của khách trên mạng để kiểm chứng điều anh/chị đang biết. Không bắt buộc: bỏ qua thì kết quả là giả định." },
        { id: "tep", ten: "Dựng các tệp khách hàng", icon: "👥", khoa: ["tep"], cau: [],
          mo_ta: "AI chia khách thành 3 đến 5 tệp. Mỗi tệp là một hồ sơ đầy đủ: ai, nỗi đau, khao khát, mong muốn, lý do mua, lý do chần chừ, câu hay hỏi, nhân khẩu học và target quảng cáo.",
          dang: '{"tep": [{"ten": "tên tệp", "nhan_vat": "tên gọi người đại diện", "mo_ta": "tuổi, nghề, thu nhập, sống ở, hoàn cảnh", "ty_trong": "khoảng bao nhiêu phần trăm khách", "hay_xem": "kênh, nội dung hay xem", '
            + '"noi_dau": ["nỗi đau"], "khao_khat": ["khao khát"], "mong_muon": ["điều họ mong ở sản phẩm, dịch vụ, cách bán"], '
            + '"ly_do_mua": ["vì sao tệp này xuống tiền"], "ly_do_chan_chu": ["vì sao tệp này hỏi rồi chưa mua"], "cau_hoi": ["câu tệp này hay hỏi"], "cau_noi": ["câu khách nói thật"], '
            + '"nhan_khau": {"gioi_tinh": "", "do_tuoi": "ví dụ 28 đến 40", "khu_vuc": "tỉnh, thành, bán kính", "thu_nhap": "", "nghe_nghiep": "", "hon_nhan": "", "con_cai": "", "hoc_van": "", "thiet_bi_gio": "thiết bị, khung giờ online nhiều"}, '
            + '"target_qc": {"so_thich": ["sở thích nhắm trên Facebook, TikTok"], "hanh_vi": [""], "tu_khoa": ["từ khóa tìm kiếm Google, TikTok"], "loai_tru": [""], "tuong_tu": "gợi ý tệp tương tự"}}]}',
          ghi: "3 đến 5 tệp khác nhau rõ rệt, xếp tệp quan trọng nhất lên đầu. Mỗi tệp 3 đến 5 nỗi đau, 3 đến 4 khao khát, 3 đến 4 mong muốn, 2 đến 4 lý do mua, 2 đến 4 lý do chần chừ, 3 đến 5 câu hay hỏi, tối đa 2 câu nói thật lấy từ dữ liệu (không có thì để trống). Nhân khẩu học điền đủ (không rõ thì ghi giả định). target_qc dùng được ngay khi lên quảng cáo: so_thich 5 đến 8 mục đúng tên trên nền tảng, tu_khoa 6 đến 10." },
        { id: "uu_tien", ten: "Chọn tệp ưu tiên", icon: "🏆", khoa: ["uu_tien"], cau: [], goi_y_nut: "AI chấm các tệp đang được chọn ở bước 3, không cần trả lời thêm.",
          mo_ta: "AI chấm từng tệp theo 5 tiêu chí và đề xuất 1 đến 2 tệp nên tập trung trước. Anh/chị tích chọn tệp ưu tiên; các chặng sau sẽ làm cho tệp này trước.",
          dang: '{"uu_tien": {"cham": [{"stt": 1, "quy_mo": 8, "chi_tra": 7, "tiep_can": 8, "hop_sp": 9, "canh_tranh": 6, "tong": 7.6, "nhan_xet": "1 câu"}], "de_xuat": [1], "ly_do": "2 câu vì sao nên tập trung các tệp này trước"}}',
          ghi: "Chấm đủ mọi tệp theo số thứ tự (stt bắt đầu từ 1), thang 1 đến 10. canh_tranh: điểm cao là ít cạnh tranh (dễ thắng). tong là trung bình 5 tiêu chí. de_xuat 1 đến 2 stt." },
        { id: "thong_diep", ten: "Bản đồ thông điệp", icon: "💬", khoa: ["thong_diep"], cau: [], goi_y_nut: "AI làm cho tệp ưu tiên đã tích ở bước 4, không cần trả lời thêm.",
          mo_ta: "Với tệp ưu tiên: một thông điệp chính, top nỗi đau kèm câu khách nói, 5 hook mở đầu cho video và bài viết, lời gỡ cho từng lý do chần chừ. Dùng thẳng cho nội dung, leadpage, tư vấn, quảng cáo.",
          dang: '{"thong_diep": [{"tep": "tên tệp", "thong_diep_chinh": "1 câu nói trúng nỗi đau lớn nhất và lời hứa", "noi_dau_top": [{"y": "nỗi đau", "trich": "câu khách nói"}], "hook": ["câu mở đầu video, bài viết"], "go_chan_chu": [{"chan_chu": "", "tra_loi": "câu trả lời ngắn như nhắn tin"}]}]}',
          ghi: "Làm cho đúng các tệp ưu tiên được nêu. Mỗi tệp: noi_dau_top 3 ý, hook đúng 5 câu ngắn gây tò mò, go_chan_chu cho mọi lý do chần chừ của tệp." }
      ],
      dau_ra: [["Ít nhất 3 tệp khách hàng, mỗi tệp đủ hồ sơ", "tep"], ["Tệp ưu tiên đã chọn", "uu_tien"], ["Bản đồ thông điệp cho tệp ưu tiên", "thong_diep"]]
    },
    12: {
      luu: "c_sp",
      ly_thuyet: {
        la_gi: "Phễu sản phẩm là bậc thang các món anh/chị bán, xếp từ rẻ tới đắt, để đưa một người lạ thành khách trung thành. 0đ: quà miễn phí để làm quen và lấy thông tin. 1đ: sản phẩm nhỏ, giá thấp để khách dám xuống tiền lần đầu. 3đ: sản phẩm chính tạo phần lớn doanh thu. 10đ: gói cao cấp, combo, dịch vụ trọn gói cho khách đã tin.",
        giup_gi: ["Khách lạ không phải quyết định mua món đắt ngay, chốt dễ hơn", "Mỗi khách mang lại nhiều tiền hơn nhờ bán lên bậc cao hơn", "Biết làm quà gì cho leadpage, quảng cáo bán món gì", "Doanh thu ổn định hơn, bớt phụ thuộc một sản phẩm"],
        lam_gi: ["Chọn quà 0đ giải đúng thắc mắc nhỏ nhất của từng tệp khách", "Chọn sản phẩm 1đ dễ mua, không lỗ", "Xác định sản phẩm chính 3đ và gói cao cấp 10đ", "Vẽ đường đưa khách đi lên từng bậc và tỷ lệ chuyển dự kiến"],
        sai_lam: ["Chỉ có một sản phẩm, khách mua xong là hết", "Quà 0đ không liên quan sản phẩm nên thu toàn khách không mua", "Bậc 1đ bán lỗ quá sâu mà không có bước bán lên", "Bậc 10đ chỉ là đắt hơn chứ không có giá trị thêm"],
        lay_tu: [[2, "Sản phẩm, giá hiện có"], [4, "Các tệp khách, nỗi đau, khao khát"]],
        dua_cho: [[3, "Tính doanh thu, số đơn theo từng bậc"], [7, "Quà 0đ hoặc sản phẩm 1đ trên leadpage"], [10, "Mời đúng bậc khi tư vấn"], [8, "Bán thêm lên bậc 3đ, 10đ"], [9, "Quảng cáo món nào trước"]]
      },
      the: [
        { id: "b0", ten: "Bậc 0đ: Quà tặng làm quen", icon: "🎁", khoa: ["b0"],
          mo_ta: "Món miễn phí khách nhận để đổi thông tin liên hệ: tài liệu, video, checklist, mẫu thử, buổi tư vấn ngắn. Giải một thắc mắc nhỏ và dẫn thẳng tới sản phẩm.",
          cau: [
            { id: "co", hoi: "Anh/chị đang có tài liệu, video, mẫu thử, kinh nghiệm nào có thể tặng?", vd: "Bảng chọn size theo cân nặng, video phối đồ đi làm" },
            { id: "lo", hoi: "Trước khi mua, khách hay thắc mắc, lo lắng điều gì nhất?", tu: "cd.c2", vd: "Không biết mặc size gì, sợ vải nhăn" }
          ],
          dang: '{"b0": [{"ten": "tên quà", "cho_tep": "tệp khách nào", "dinh_dang": "ebook, video, checklist, mẫu thử...", "giai_quyet": "thắc mắc, nỗi lo nhỏ nào nó giải", "chi_phi": "chi phí làm", "dan_den": "dẫn sang sản phẩm nào"}]}',
          ghi: "2 đến 3 phương án quà, mỗi tệp khách chính ít nhất 1 quà." },
        { id: "b1", ten: "Bậc 1đ: Sản phẩm mở đầu", icon: "🪙", khoa: ["b1"],
          mo_ta: "Món nhỏ, giá thấp để khách dám xuống tiền lần đầu (size mini, phụ kiện, buổi trải nghiệm). Mục tiêu là có khách mua, không phải lãi lớn.",
          cau: [
            { id: "nho", hoi: "Món nhỏ, giá thấp nào khách dễ mua thử?", vd: "Khăn linen 150K, set mini 99K" },
            { id: "san", hoi: "Giá thấp nhất anh/chị chấp nhận mà không lỗ?", vd: "Không dưới 120K vì giá vốn 70K" }
          ],
          dang: '{"b1": [{"ten": "", "cho_tep": "", "gia": "giá bán", "gia_von": "giá vốn ước tính", "vi_sao_de_mua": "", "dan_den": "dẫn sang bậc 3đ thế nào"}]}',
          ghi: "2 đến 3 phương án, giá nên khoảng 10 đến 30% giá sản phẩm chính, không lỗ." },
        { id: "b3", ten: "Bậc 3đ: Sản phẩm chính", icon: "⭐", khoa: ["b3"],
          mo_ta: "Sản phẩm tạo phần lớn doanh thu và lợi nhuận. Khách mua sau khi đã tin ở bậc 0đ, 1đ.",
          cau: [
            { id: "sp", hoi: "Sản phẩm, dịch vụ chính và giá bán hiện tại?", tu: "cd.a3", vd: "Áo linen 480K, quần 420K" },
            { id: "lai", hoi: "Món nào lãi tốt và khách hài lòng nhất?", vd: "Set áo quần 850K, ít bị đổi trả" }
          ],
          dang: '{"b3": [{"ten": "", "cho_tep": "", "gia": "", "gia_von": "", "loi_ich": "lợi ích chính với khách", "dan_den": "dẫn sang bậc 10đ thế nào"}]}',
          ghi: "1 đến 3 sản phẩm chính." },
        { id: "b10", ten: "Bậc 10đ: Gói cao cấp", icon: "💎", khoa: ["b10"],
          mo_ta: "Gói giá trị cao cho khách đã tin: combo, gói dài hạn, may đo, dịch vụ trọn gói, thành viên VIP. Lãi cao nhất.",
          cau: [
            { id: "vip", hoi: "Khách nào sẵn sàng chi nhiều? Có thể gộp combo, gói dài hạn, dịch vụ trọn gói gì?", vd: "Khách công sở mua cả tủ đồ 5 set, may đo theo số đo" }
          ],
          dang: '{"b10": [{"ten": "", "cho_tep": "", "gia": "", "gom_gi": "gồm những gì", "vi_sao_dang_tien": ""}]}',
          ghi: "1 đến 2 gói, giá khoảng 3 lần trở lên so với sản phẩm chính và có thêm giá trị thật (không chỉ là đắt hơn)." },
        { id: "duong", ten: "Đường đi của khách qua phễu", icon: "🔁", khoa: ["duong"],
          mo_ta: "Cách đưa khách từ bậc này lên bậc sau, và dự kiến bao nhiêu phần trăm khách đi lên. Dùng để tính doanh thu ở chặng Mục tiêu tài chính.",
          cau: [
            { id: "lai", hoi: "Hiện khoảng bao nhiêu phần trăm khách quay lại mua lần 2?", tu: "cd.c3", vd: "Khoảng 25% mua lại sau 2 tháng" }
          ],
          dang: '{"duong": [{"tu": "0đ", "sang": "1đ", "cach": "cách đưa khách lên", "khi": "sau bao lâu", "ty_le": "10%"}], "luu_y": ["điều cần làm để phễu chạy"]}',
          ghi: "Đủ 3 bước chuyển 0đ lên 1đ, 1đ lên 3đ, 3đ lên 10đ; tỷ lệ là giả định thực tế cho ngành, ghi rõ giả định." }
      ],
      dau_ra: [["Quà 0đ thu khách", "b0"], ["Sản phẩm mở đầu 1đ", "b1"], ["Sản phẩm chính 3đ", "b3"], ["Gói cao cấp 10đ", "b10"], ["Đường chuyển khách qua các bậc", "duong"]]
    },
    // V3.98: các chặng còn lại dùng khung 6 tab; tab "Làm cùng AI" giữ nguyên công cụ riêng của chặng (cu: true),
    // mỗi thẻ "cu" là một phần cần xong, máy tự kiểm bằng hàm XONG_CU[kiem] trong coach-app.js.
    3: {
      cu: true, luu: "c3",
      ly_thuyet: {
        la_gi: "Mục tiêu tài chính biến câu \"muốn lãi bao nhiêu\" thành con số làm được mỗi ngày: doanh thu cần, số sản phẩm cần bán, số đơn mỗi ngày, điểm hòa vốn, quảng cáo được chi tối đa bao nhiêu cho một đơn. Mọi con số tính bằng công thức từ giá bán, giá vốn và chi phí thật của anh/chị.",
        giup_gi: ["Biết rõ mỗi ngày cần bán bao nhiêu đơn để đạt lợi nhuận mong muốn", "Biết bán bao nhiêu thì hòa vốn, dưới mức đó là lỗ", "Biết quảng cáo được chi tối đa bao nhiêu cho một đơn mà vẫn lãi", "Có một con số cam kết để theo dõi mỗi tuần"],
        lam_gi: ["Nhập lợi nhuận muốn đạt mỗi tháng", "Nhập giá bán, giá vốn theo từng sản phẩm hoặc bậc phễu", "Nhập chi phí biến đổi (ship, phí sàn, đóng gói…) và chi phí cố định (mặt bằng, lương…)", "Để AI soát bảng, chỉ chỗ thiếu hoặc vô lý", "Chốt con số bán mỗi ngày anh/chị cam kết"],
        sai_lam: ["Quên tính lương của chính mình vào chi phí cố định", "Lấy giá bán trừ giá vốn là lãi, bỏ qua ship, phí sàn, quảng cáo", "Đặt mục tiêu quá xa so với số đang bán mà không có kế hoạch kéo khách", "Không tách tiền doanh nghiệp với tiền cá nhân nên không biết lãi thật"],
        lay_tu: [[2, "Doanh thu, chi phí, nhân sự đang có"], [12, "Giá bán, giá vốn từng bậc sản phẩm"]],
        dua_cho: [[5, "Số view, số video, ngân sách cần mỗi tháng"], [9, "Chi phí quảng cáo tối đa mỗi đơn"], [10, "Tỷ lệ chốt cần đạt"], [11, "Số kế hoạch để so mỗi tuần"]]
      },
      the: [
        { id: "bang", ten: "Bảng mục tiêu tài chính", icon: "🧮", dac_biet: "cu", kiem: "tc_bang" },
        { id: "cam_ket", ten: "Con số bán mỗi ngày cam kết", icon: "🤝", dac_biet: "cu", kiem: "tc_cam_ket" }
      ],
      dau_ra: [["Bảng mục tiêu tài chính đã điền đủ", "bang"], ["Con số bán mỗi ngày học viên cam kết", "cam_ket"]]
    },
    6: {
      cu: true, luu: "c6",
      ly_thuyet: {
        la_gi: "Thương hiệu là cách khách nhận ra và nhớ anh/chị: màu sắc, font chữ, phong cách ảnh, giọng văn và thông điệp. Chặng này dựng bộ nhận diện cho từng tệp khách, rồi xây quy trình làm nội dung đều tay: viết bài, thiết kế ảnh, quay dựng video, có cộng sự AI làm cùng.",
        giup_gi: ["Khách nhìn bài là nhận ra của anh/chị, tin hơn và nhớ lâu hơn", "Nội dung ra đều mỗi tuần mà chủ không phải tự ôm hết", "Giọng văn, hình ảnh thống nhất trên mọi kênh", "Có sẵn cộng sự Content, Thiết kế, Edit video làm theo đúng bộ nhận diện"],
        lam_gi: ["Tải lên logo, ảnh người đại diện, ấn phẩm đang có (nếu có)", "Làm lần lượt 9 phần: định vị, khẩu hiệu và thông điệp, giọng văn, màu, font, logo, gương mặt thương hiệu, hình ảnh và ấn phẩm, quy trình nội dung", "Mỗi phần ghi mong muốn hoặc bấm AI gợi ý, AI làm 5 phương án, chọn 1 rồi sửa tay", "Tải cẩm nang thương hiệu, tạo cộng sự AI trong TISA BOT để làm nội dung"],
        sai_lam: ["Mỗi bài một kiểu màu, một giọng văn", "Chỉ đăng ảnh sản phẩm, không có câu chuyện, không trả lời nỗi lo của khách", "Làm nội dung theo hứng, tuần nhiều tuần không", "Bắt chước đối thủ nên khách không phân biệt được"],
        lay_tu: [[4, "Tệp khách, thông điệp, hook"], [12, "Sản phẩm từng bậc"]],
        dua_cho: [[5, "Tuyến nội dung từng kênh"], [7, "Màu, giọng văn của leadpage"], [9, "Mẫu quảng cáo"]]
      },
      the: TH_PHAN.map(function (p) { return { id: "th_" + p[0], ten: p[2], icon: p[1], dac_biet: "cu", kiem: "th_" + p[0], tuy_chon: p[0] === "tai_san" ? 1 : 0 }; })
        .concat([{ id: "cong_su", ten: "Cộng sự nội dung trong TISA BOT", icon: "🤖", dac_biet: "cu", kiem: "cs6", tuy_chon: 1 }]),
      dau_ra: [["Nền tảng, định vị, khẩu hiệu và thông điệp", "th_thong_diep"], ["Giọng văn", "th_giong_van"], ["Bảng màu và font chữ", "th_font"], ["Logo và quy tắc dùng logo", "th_logo"],
        ["Gương mặt thương hiệu", "th_guong_mat"], ["Phong cách hình ảnh, video và ấn phẩm", "th_hinh_anh"], ["Quy trình sản xuất nội dung", "th_quy_trinh"], ["Cộng sự Content, Thiết kế, Edit video (nên có)", "cong_su"]]
    },
    5: {
      cu: true, luu: "c5_kenh",
      ly_thuyet: {
        la_gi: "Hệ thống marketing đa kênh trả lời: khách của anh/chị đang ở kênh nào, mỗi kênh đăng gì, đăng bao nhiêu, và cần bao nhiêu lượt xem hoặc bao nhiêu tiền quảng cáo để ra đủ số đơn ở chặng Mục tiêu tài chính. Đối thủ đang làm gì và nội dung nào đang hút view cũng được nghiên cứu ở đây.",
        giup_gi: ["Dồn sức vào đúng kênh có khách, không dàn trải", "Biết mỗi tháng cần bao nhiêu video, bao nhiêu view để đủ đơn", "Biết khi nào phải chạy quảng cáo và cần bao nhiêu tiền", "Học được từ nội dung thắng của đối thủ"],
        lam_gi: ["Để AI đề xuất kênh chính, kênh phụ và các tuyến nội dung theo tệp khách", "Quét và phân tích nội dung đối thủ (nếu có kết nối Apify)", "Chọn dạng bài viết, dạng video hợp với mình trong Kho dạng nội dung, để AI viết mẫu cho đúng sản phẩm", "Tính phễu 0 đồng: cần bao nhiêu view, bao nhiêu video", "Tính phễu trả phí: ngân sách quảng cáo mỗi tháng", "Để AI xếp các dạng đã chọn thành lịch đăng 4 tuần"],
        sai_lam: ["Mở cùng lúc 5, 6 kênh rồi kênh nào cũng làm dở", "Đăng nội dung không gắn với tệp khách nào", "Không tính trước nên view nhiều mà không ra đơn", "Chạy quảng cáo khi nội dung tự nhiên còn chưa ra đơn"],
        lay_tu: [[4, "Tệp khách, nơi khách hay ở"], [3, "Số sản phẩm cần bán mỗi tháng"], [6, "Bộ nhận diện, quy trình nội dung"]],
        dua_cho: [[8, "Kênh dẫn về leadpage"], [9, "Ngân sách quảng cáo"], [11, "Số view, số tin nhắn kế hoạch"]]
      },
      the: [
        { id: "kenh", ten: "Kênh và tuyến nội dung", icon: "📣", dac_biet: "cu", kiem: "c5_kenh" },
        { id: "doi_thu", ten: "Đối thủ và thị trường", icon: "🔎", dac_biet: "cu", kiem: "c5_dt", tuy_chon: 1 },
        { id: "kho_nd", ten: "Dạng nội dung", icon: "🎬", dac_biet: "cu", kiem: "c5_nd", tuy_chon: 1 },
        { id: "pheu", ten: "Phễu 0 đồng và trả phí", icon: "🧪", dac_biet: "cu", kiem: "c5_pheu" },
        { id: "ke_hoach", ten: "Kế hoạch 4 tuần", icon: "📅", dac_biet: "cu", kiem: "c5_kh", tuy_chon: 1 }
      ],
      dau_ra: [["Danh sách kênh và tuyến nội dung", "kenh"], ["Bảng phễu 0 đồng và trả phí", "pheu"], ["Phân tích đối thủ (nên có)", "doi_thu"], ["Dạng nội dung và kế hoạch đăng 4 tuần (nên có)", "ke_hoach"]]
    },
    7: {
      cu: true, luu: "c7",
      ly_thuyet: {
        la_gi: "Leadpage, salepage là những trang web ngắn, mỗi trang một việc: tặng quà 0đ lấy thông tin khách, thu data tư vấn, bán món 1đ hay sản phẩm chính, đăng ký sự kiện, đặt lịch, cảm ơn. Chỉ cần 1 trang hợp ngành là đạt chặng (spa làm trang đặt lịch, shop làm trang bán hàng…); ai cần thì làm thêm trang theo phễu sản phẩm và nối các trang thành đường đi của khách (ví dụ Quà 0đ → Cảm ơn → Bán món 1đ), dựng đúng bộ nhận diện và đưa lên Quản lý web của TISA BOT có link thật.",
        giup_gi: ["Có danh sách khách để chăm sóc và bán thêm, không phụ thuộc thuật toán mạng xã hội", "Quảng cáo dẫn về trang có một việc rõ ràng nên ra khách rẻ hơn", "Biết chính xác bao nhiêu người xem, bao nhiêu người để lại thông tin"],
        lam_gi: ["Để AI gợi ý trang hợp ngành, chọn 1 trang làm trước (làm thêm sau nếu cần)", "Mỗi trang: AI lên kế hoạch, sửa lại theo ý mình, AI dựng trang theo bộ nhận diện", "Sửa trang bằng lời (thêm đánh giá, đổi màu nút…) đến khi ưng", "Đưa lên Quản lý web, nối các trang, tự điền thử form xem khách về đúng chỗ"],
        sai_lam: ["Một trang ôm nhiều việc, khách không biết bấm gì", "Quà không liên quan sản phẩm nên thu toàn khách không mua", "Form hỏi quá nhiều thông tin", "Khách đăng ký xong không có bước tiếp theo (không trang cảm ơn, không mời món kế tiếp)", "Làm xong không gắn link vào đâu"],
        lay_tu: [[12, "Quà 0đ, sản phẩm 1đ"], [6, "Màu, font, giọng văn"], [4, "Nỗi đau, thông điệp"]],
        dua_cho: [[10, "Khách để lại thông tin thì tư vấn"], [8, "Lưu khách vào CRM"], [9, "Quảng cáo dẫn về trang"]]
      },
      the: [
        { id: "noi_dung", ten: "Trang và kế hoạch", icon: "📝", dac_biet: "cu", kiem: "c7" },
        { id: "trang", ten: "Trang dựng theo bộ nhận diện", icon: "🖥", dac_biet: "cu", kiem: "c7_html" },
        { id: "link", ten: "Link chạy thật", icon: "🔗", dac_biet: "cu", kiem: "c7_link" }
      ],
      dau_ra: [["Bộ trang theo phễu và kế hoạch từng trang", "noi_dung"], ["Trang dựng xong", "trang"], ["Link chạy thật trên Quản lý web", "link"]]
    },
    10: {
      cu: true, luu: "c_tv",
      ly_thuyet: {
        la_gi: "Tư vấn và chốt sale là đoạn từ lúc khách nhắn tới lúc khách chuyển tiền, và chăm sóc sau khi mua. Phần lớn doanh nghiệp nhỏ không thiếu khách hỏi mà rơi khách ở đây: trả lời chậm, báo giá trống, không hỏi nhu cầu, khách im là thôi. Chặng này nhìn lại cách anh/chị đang tư vấn thật, rồi dựng một quy trình 8 bước có tin mẫu, bộ xử lý từ chối, lịch nhắn lại, chăm sau bán và chatbot, đo bằng tỷ lệ chốt mỗi tuần.",
        giup_gi: ["Cùng số khách hỏi mà chốt được nhiều đơn hơn, đỡ tiền quảng cáo", "Nhân viên mới làm được ngay theo kịch bản, không phụ thuộc chủ", "Chatbot trả lời đúng giọng 24/7, không bỏ lỡ khách đêm", "Biết khách thật sự lo gì để trả lời trúng, không phải giảm giá", "Có số đo rõ: chậm ở bước nào thì sửa đúng bước đó"],
        lam_gi: ["Trả lời bộ câu hỏi Thực tế tư vấn hiện tại (dán 1 đoạn chat thật nếu có)", "Để AI chỉ ra chỗ đang rơi khách và viết kịch bản 8 bước theo đúng sản phẩm, giá, giọng của anh/chị", "Sửa câu chữ theo cách nói thật của mình, chép vào tin nhắn mẫu, chatbot", "Luyện chốt sale với AI đóng vai khách, nhận chấm điểm", "Áp dụng 7 ngày, ghi số khách hỏi, số chốt, lý do không chốt mỗi ngày"],
        sai_lam: ["Trả lời chậm hơn 5 phút, nhất là buổi tối và cuối tuần", "Khách hỏi giá là gửi ngay bảng giá, chưa hỏi nhu cầu", "Khách chê đắt là giảm giá thay vì nói rõ giá trị", "Khách im lặng là thôi, không nhắn lại", "Không hẹn bước tiếp theo (giữ lịch, đặt cọc, gửi địa chỉ)", "Bán xong không chăm, không xin đánh giá, không mời mua lại", "Không ghi lý do khách không mua nên không biết sửa gì"],
        kien_thuc: [
          { ten: "Phễu chốt 8 bước và chỉ số mỗi bước", y: ["1. Trả lời nhanh: dưới 5 phút trong giờ bán, ngoài giờ có chatbot", "2. Chào và hỏi nhu cầu: 2 đến 4 câu hỏi trước khi tư vấn", "3. Tư vấn đúng nhu cầu: nói lợi ích cho đúng nỗi lo của khách, kèm bằng chứng (ảnh, feedback)", "4. Báo giá kèm giá trị: nêu giá trị trước, đưa 2 đến 3 lựa chọn", "5. Xử lý từ chối: hiểu khách lo gì thật rồi mới trả lời", "6. Chốt: mời bước tiếp theo rõ ràng (chọn gói, giữ lịch, đặt cọc)", "7. Nhắn lại khi khách im: theo lịch, mỗi lần một lý do mới", "8. Chăm sau bán: hướng dẫn, hỏi thăm, xin đánh giá, mời mua lại"], vd: "Đo mỗi tuần: số khách hỏi, tỷ lệ được trả lời dưới 5 phút, tỷ lệ báo giá, tỷ lệ chốt, lý do không chốt." },
          { ten: "Hỏi trước, tư vấn sau", y: ["Hỏi hoàn cảnh: đang dùng gì, cho ai, khi nào cần", "Hỏi vấn đề: điều gì làm khách chưa hài lòng", "Hỏi hậu quả: chuyện đó ảnh hưởng thế nào", "Hỏi mong muốn: khách muốn kết quả ra sao"], vd: "Khách hỏi giá áo: \"Dạ chị mặc đi làm hay đi chơi ạ, chị cao và nặng khoảng bao nhiêu để em chọn size vừa nhất?\"" },
          { ten: "Báo giá không bị chê đắt", y: ["Nói giá trị và kết quả trước, giá sau", "Đưa 2 đến 3 lựa chọn (cơ bản, phổ biến, cao cấp), gợi ý gói phổ biến", "Chia nhỏ giá theo ngày, theo lần dùng nếu hợp", "Kèm bằng chứng: feedback, ảnh trước sau, cam kết đổi trả"], vd: "\"Gói 5 buổi 1,2 triệu, tính ra 240 nghìn một buổi, đã gồm tinh dầu và tư vấn chăm da tại nhà ạ.\"" },
          { ten: "Xử lý từ chối 5 bước", y: ["Nghe hết, không cắt lời", "Đồng cảm: \"Dạ em hiểu, nhiều chị cũng lo như vậy\"", "Hỏi lại khách lo gì thật (đắt so với gì, sợ không hợp chỗ nào)", "Trả lời bằng bằng chứng, không cãi", "Mời bước tiếp theo nhỏ, dễ đồng ý"], vd: "6 từ chối hay gặp: đắt quá, để suy nghĩ thêm, hỏi chồng/vợ đã, chỗ khác rẻ hơn, sợ không hợp, chưa cần lúc này." },
          { ten: "Các cách chốt", y: ["Chốt giả định: \"Chị lấy màu be hay màu nâu ạ?\"", "Chốt 2 lựa chọn: đưa 2 phương án đều là mua", "Chốt bước nhỏ: giữ lịch, đặt cọc, gửi địa chỉ trước", "Chốt khan hiếm THẬT: hết slot, hết ưu đãi theo ngày thật, không bịa"], vd: "Không hỏi \"Chị có lấy không ạ?\" vì dễ nhận câu \"để chị suy nghĩ\"." },
          { ten: "Nhắn lại khi khách im lặng", y: ["Phần lớn đơn chốt ở lần nhắn thứ 2 đến thứ 5", "Lịch gợi ý: sau 1 giờ, 1 ngày, 3 ngày, 7 ngày", "Mỗi lần nhắn một lý do mới: feedback mới, câu trả lời cho nỗi lo, ưu đãi có hạn thật", "Dừng sau 4 đến 5 lần, đưa khách vào nhóm chăm dài hạn"], vd: "\"Chị ơi em gửi chị video khách 60kg mặc mẫu này nè, chị xem có ưng không ạ?\"" },
          { ten: "Chăm sau bán và bán thêm", y: ["Ngay sau mua: cảm ơn, hướng dẫn dùng", "Sau vài ngày: hỏi thăm, gỡ vướng", "Khi khách hài lòng: xin đánh giá, ảnh thật", "Đúng thời điểm: mời món kế tiếp trong phễu sản phẩm"], vd: "Khách cũ mua lại dễ hơn khách mới nhiều lần, chi phí gần như bằng 0." }
        ],
        lay_tu: [[4, "Nỗi lo, lý do chần chừ của khách"], [12, "Mời đúng bậc sản phẩm"], [7, "Khách từ leadpage"], [5, "Tỷ lệ chốt cần đạt"]],
        dua_cho: [[8, "Chăm sau bán, bán thêm"], [9, "Chỉ chạy quảng cáo khi chốt được"], [11, "Tỷ lệ chốt theo dõi mỗi tuần"]]
      },
      the: [
        { id: "thuc_te", ten: "Thực tế tư vấn hiện tại", icon: "🔍", dac_biet: "hoi",
          mo_ta: "Trả lời thật, càng cụ thể càng tốt. AI dùng các câu này để chỉ ra chỗ đang rơi khách và viết kịch bản đúng cách anh/chị bán, không viết chung chung.",
          cau: [
            { id: "ai_tl", hoi: "Ai đang trả lời khách, trên kênh nào, trực giờ nào? Khách nhắn thì bao lâu được trả lời?", tu: "cd.d7", vd: "Chủ tự trả lời Zalo và fanpage, 8h đến 21h, thường 10 đến 30 phút mới trả lời, tối muộn để sáng hôm sau" },
            { id: "so", hoi: "Mỗi tháng khoảng bao nhiêu khách hỏi, chốt được bao nhiêu đơn? Giá trị mỗi đơn khoảng bao nhiêu?", tu: "cd.d4", vd: "Khoảng 300 khách hỏi, chốt 60 đơn (20%), mỗi đơn khoảng 500 nghìn" },
            { id: "chat", hoi: "Dán 1 đoạn chat thật gần đây với một khách không mua (bỏ tên, số điện thoại). Không có thì kể lại khách hỏi gì, mình trả lời gì.", vd: "Khách: Áo này bao nhiêu? / Shop: 480k chị ơi / Khách: Đắt vậy / (không trả lời tiếp)" },
            { id: "tu_choi", hoi: "Khách hay từ chối, chần chừ bằng câu gì nhất? Anh/chị thường trả lời thế nào?", vd: "\"Để chị suy nghĩ\" thì em để đó; \"Đắt quá\" thì em giảm 10%" },
            { id: "bao_gia", hoi: "Khi khách hỏi giá, anh/chị báo thế nào (gửi bảng giá, báo ngay, hỏi trước)? Có quà, combo, ưu đãi gì để chốt?", vd: "Gửi bảng giá ảnh, có freeship đơn trên 500k" },
            { id: "nhan_lai", hoi: "Khách im lặng sau khi báo giá thì có nhắn lại không? Nhắn mấy lần, nói gì?", vd: "Thường không nhắn lại, sợ khách phiền" },
            { id: "sau_ban", hoi: "Sau khi khách mua, có hướng dẫn, hỏi thăm, xin đánh giá, mời mua lại không? Có lưu danh sách khách không?", tu: "cd.d5", vd: "Có lưu Excel nhưng chưa chăm lại" },
            { id: "muc_tieu", hoi: "Anh/chị muốn đạt tỷ lệ chốt bao nhiêu, trả lời khách trong bao lâu? Ai sẽ dùng kịch bản (chủ, nhân viên, chatbot)?", vd: "Chốt 30%, trả lời dưới 5 phút, 2 bạn sale và chatbot buổi tối dùng" }
          ] },
        { id: "kich_ban", ten: "Kịch bản tư vấn và chốt", icon: "💬", dac_biet: "cu", kiem: "tv_kich_ban" },
        { id: "tu_choi", ten: "Bộ xử lý từ chối", icon: "🛡", dac_biet: "cu", kiem: "tv_tu_choi" },
        { id: "chatbot", ten: "Chatbot và cộng sự tư vấn", icon: "🤖", dac_biet: "cu", kiem: "tv_chatbot", tuy_chon: 1 }
      ],
      dau_ra: [["Bức tranh tư vấn hiện tại và chỗ đang rơi khách", "thuc_te"], ["Kịch bản tư vấn và chốt sale 8 bước", "kich_ban"], ["Bộ xử lý từ chối", "tu_choi"], ["Chatbot và cộng sự tư vấn (nên có)", "chatbot"]]
    },
    8: {
      luu: "c_crm",
      ly_thuyet: {
        la_gi: "CRM là cuốn sổ khách hàng sống: ai đã hỏi, ai đã mua, mua gì, lần cuối nói chuyện khi nào, đang ở giai đoạn nào và lần tới nhắn gì. Doanh nghiệp nhỏ thường mất tiền ở đây: khách hỏi rồi im, khách mua một lần rồi thôi, không ai nhắc lại. Chặng này nhìn lại cách anh/chị đang giữ khách, AI tư vấn cách chia nhóm và chăm sóc, dựng sẵn các bảng CRM mẫu để chọn, anh/chị chỉnh cho đúng doanh nghiệp rồi áp dụng vào Web CRM nối với TISA BOT hoặc bảng tính.",
        giup_gi: ["Bán cho khách cũ rẻ hơn nhiều lần so với tìm khách mới", "Không quên khách đã hỏi mà chưa mua, nhắc đúng lúc", "Đưa khách từ món 1đ lên món chính 3đ, gói cao cấp 10đ", "Ai cũng chăm khách theo cùng một quy trình, không phụ thuộc chủ", "Đo được tỷ lệ khách quay lại mỗi tháng"],
        lam_gi: ["Trả lời bộ câu hỏi Thực tế khách hàng hiện tại", "Để AI tư vấn: đang mất khách ở đâu, chia nhóm khách, các giai đoạn chăm sóc, bán thêm", "Chọn 1 trong các bảng CRM mẫu AI dựng sẵn", "Chỉnh cột, nhóm khách, giai đoạn, tin nhắn mẫu cho đúng doanh nghiệp", "Áp dụng vào Web CRM của TISA BOT hoặc tải bảng tính, tạo cộng sự chăm sóc khách"],
        sai_lam: ["Khách nằm rải rác ở Zalo, Messenger, sổ tay, không ai nắm hết", "Chỉ nhắn khách khi có khuyến mãi nên khách chặn", "Không ghi khách đã mua gì nên mời sai món", "Không có ngày liên hệ lại nên khách nguội dần", "Bảng quá nhiều cột, ghi được vài hôm rồi bỏ", "Không ai chịu trách nhiệm chăm khách cũ"],
        kien_thuc: [
          { ten: "Vì sao phải giữ khách cũ", y: ["Khách cũ đã tin, mua lại không cần quảng cáo", "Chỉ cần tăng một ít tỷ lệ quay lại là lợi nhuận tăng rõ", "Khách hài lòng giới thiệu thêm khách mới"], vd: "Nếu 100 khách mua mỗi tháng, giữ thêm 10 khách quay lại là thêm 10 đơn gần như không tốn tiền quảng cáo." },
          { ten: "Cần lưu những thông tin gì", y: ["Ít mà đủ: tên, số điện thoại hoặc Zalo, nguồn khách, đã mua gì, ngày mua gần nhất", "Giai đoạn chăm sóc và ngày liên hệ lại", "Ghi chú: khách thích gì, lo gì, nói gì", "Bắt đầu 6 đến 8 cột, quen rồi mới thêm"], vd: "Ghi \"thích màu be, mặc size L, hỏi đồ đi tiệc\" giúp lần sau mời đúng món." },
          { ten: "Chia nhóm khách", y: ["Theo hành động: mới hỏi, đã báo giá, đã mua 1 lần, mua nhiều lần, lâu không quay lại", "Theo giá trị: khách VIP, khách thường", "Mỗi nhóm có mục tiêu riêng: chốt lần đầu, mua lại, lên gói cao hơn, đánh thức"], vd: "Khách lâu không quay lại (quá 90 ngày) là nhóm dễ bỏ quên nhất mà lại dễ bán nhất." },
          { ten: "Các giai đoạn chăm sóc", y: ["Mới đăng ký → Đã liên hệ → Đang quan tâm → Khách đã mua → (mua lại, lên gói cao) hoặc Ngừng chăm sóc", "Mỗi giai đoạn có việc cần làm và tin nhắn mẫu", "Luôn đặt ngày liên hệ lại, không để khách nằm im"], vd: "Web CRM của TISA BOT có sẵn 5 trạng thái này, chặng này giúp gắn việc cụ thể vào từng trạng thái." },
          { ten: "Lịch chăm sóc sau mua", y: ["Ngay sau mua: cảm ơn, hướng dẫn dùng", "Sau 3 đến 7 ngày: hỏi thăm, gỡ vướng", "Khi hài lòng: xin đánh giá, ảnh thật", "Đúng chu kỳ dùng hết: mời mua lại", "Mỗi tháng: tin có giá trị (mẹo dùng, ưu đãi khách cũ), không chỉ quảng cáo"], vd: "Bán serum dùng 30 ngày thì ngày 25 nhắn hỏi thăm và mời lấy chai mới." },
          { ten: "Bán thêm theo phễu sản phẩm", y: ["Khách mua món 1đ mở đầu: mời lên món chính 3đ khi đã thấy hiệu quả", "Khách món chính hài lòng: mời gói cao cấp 10đ, combo, gói dài hạn", "Mời đúng lúc, đúng nhu cầu, kèm lý do rõ"], vd: "Khách đã làm 3 buổi gội dưỡng sinh và khen: mời gói 10 buổi giá tốt hơn." },
          { ten: "Đo kết quả mỗi tháng", y: ["Tỷ lệ khách quay lại", "Số khách cần liên hệ hôm nay đã liên hệ chưa", "Doanh thu từ khách cũ", "Số khách được mời lên gói cao hơn và tỷ lệ đồng ý"], vd: "Mỗi sáng mở CRM lọc \"Cần liên hệ hôm nay\" là xong việc chăm khách của ngày." }
        ],
        lay_tu: [[10, "Kịch bản tư vấn, chăm sau bán"], [12, "Bậc sản phẩm để mời lên"], [7, "Khách để lại thông tin từ trang"], [4, "Nhóm khách, nỗi lo"]],
        dua_cho: [[9, "Tệp khách cũ để chạy quảng cáo"], [11, "Tỷ lệ mua lại mỗi tháng"]]
      },
      the: [
        { id: "thuc_te", ten: "Thực tế khách hàng hiện tại", icon: "🔍", dac_biet: "hoi",
          mo_ta: "Trả lời thật để AI tư vấn đúng doanh nghiệp. Chưa có thì ghi chưa có, AI sẽ gợi ý cách bắt đầu đơn giản.",
          cau: [
            { id: "luu", hoi: "Hiện đang lưu thông tin khách ở đâu (Excel, sổ tay, Zalo, phần mềm bán hàng, Web CRM)? Ghi những thông tin gì?", tu: "cd.d5", vd: "Lưu Excel tên và số điện thoại, đơn hàng nằm trong KiotViet" },
            { id: "so", hoi: "Có khoảng bao nhiêu khách cũ? Bao nhiêu phần trăm khách quay lại mua lần 2?", tu: "cd.c3", vd: "Khoảng 1.200 khách, khoảng 20% mua lại" },
            { id: "chu_ky", hoi: "Khách thường bao lâu thì cần mua lại hoặc dùng tiếp? Mùa nào mua nhiều?", vd: "Serum dùng 30 ngày; liệu trình 10 buổi trong 2 tháng" },
            { id: "phan_loai", hoi: "Anh/chị đang phân loại khách thế nào (khách mới, khách quen, VIP...)? Có biết khách nào đã lâu không quay lại không?", vd: "Chưa phân loại, chỉ nhớ mặt khách quen" },
            { id: "cham", hoi: "Ai đang chăm sóc khách sau khi mua, qua kênh nào (Zalo, gọi điện, tin nhắn fanpage)? Đang nhắn những gì?", vd: "Chủ tự nhắn Zalo khi có hàng mới, không đều" },
            { id: "mat", hoi: "Anh/chị thấy đang mất khách ở khâu nào nhất (hỏi rồi im, mua một lần rồi thôi, khách cũ quên mình...)?", vd: "Khách mua một lần rồi thôi, không nhắc lại" },
            { id: "ban_them", hoi: "Khách mua rồi có thể mua thêm món gì, gói gì? Đã từng mời chưa, kết quả ra sao?", tu: "cd.a6", vd: "Mua áo thì mua thêm khăn; khách quen có thể mua combo 3 set" },
            { id: "cong_cu", hoi: "Anh/chị muốn dùng gì để quản lý khách: Web CRM của TISA BOT, Google Sheets, Excel? Ai sẽ cập nhật mỗi ngày?", vd: "Web CRM của TISA BOT, bạn sale cập nhật mỗi tối" }
          ] },
        { id: "tu_van", ten: "AI tư vấn giữ khách và bán thêm", icon: "🩺", khoa: ["tu_van"],
          mo_ta: "AI đọc câu trả lời ở trên cùng hồ sơ (chân dung khách, phễu sản phẩm, kịch bản tư vấn) rồi nói rõ: đang mất khách ở đâu, nên chia nhóm khách thế nào, cần lưu gì, chăm sóc theo giai đoạn nào, bán thêm món gì lúc nào.",
          cau: [], goi_y_nut: "AI dùng câu trả lời ở bước 1 và hồ sơ các chặng trước.",
          dang: '{"tu_van": {"tom_tat": "2 đến 3 câu nhận định", "dang_mat_khach": [{"cho": "khâu đang mất khách", "vi_sao": "", "sua": "sửa thế nào"}], "nhom_khach": [{"ten": "", "dau_hieu": "nhận ra khách nhóm này thế nào", "muc_tieu": "", "uu_tien": "cao|vua|thap"}], "thong_tin_can_luu": ["cột thông tin cần lưu"], "giai_doan": [{"ten": "", "khi_nao": "", "viec": "việc cần làm"}], "ban_them": [{"tu": "món khách đã mua", "sang": "món mời tiếp", "khi": "thời điểm", "cach": "cách mời"}], "chi_so": ["chỉ số theo dõi mỗi tháng"], "cong_su": [{"ten": "", "vai_tro": "", "viec": "", "huong_dan": "200 đến 400 chữ"}]}}',
          ghi: "Nói bằng lời dễ hiểu, cụ thể theo đúng sản phẩm, giá, kênh của học viên. nhom_khach 4 đến 6 nhóm. giai_doan 5 đến 7 giai đoạn. ban_them dùng đúng các bậc trong phễu sản phẩm nếu có. 1 cộng sự chăm sóc khách." },
        { id: "mau", ten: "Bảng CRM mẫu để chọn", icon: "📋", khoa: ["mau"],
          mo_ta: "AI dựng 3 bảng CRM mẫu từ mức gọn tới đầy đủ. Xem cột, nhóm khách, giai đoạn và vài dòng ví dụ, rồi bấm chọn 1 bảng hợp nhất để chỉnh ở bước sau.",
          cau: [], goi_y_nut: "AI dựng bảng mẫu theo phần tư vấn ở bước 2.",
          dang: '{"mau": [{"ten": "tên mẫu", "phu_hop": "hợp với ai", "cot": ["tên cột"], "nhom": ["nhóm khách"], "giai_doan": [{"ten": "", "crm": "new|contacted|interested|student|closed", "tin_mau": "tin nhắn mẫu cho giai đoạn này", "nhac_sau": "số ngày liên hệ lại"}], "vi_du": [["giá trị từng cột theo đúng thứ tự cột"]]}]}',
          ghi: "Đúng 3 mẫu: 1) Gọn cho người mới (6 đến 7 cột), 2) Đầy đủ (10 đến 12 cột), 3) Tự động với chatbot và Web CRM. vi_du 3 dòng khách giả định đúng ngành học viên. crm là trạng thái gần nhất trong Web CRM: new Mới đăng ký, contacted Đã liên hệ, interested Đang quan tâm, student Khách đã mua, closed Ngừng chăm sóc." },
        { id: "chot", ten: "Bảng CRM của anh/chị", icon: "✏️", khoa: ["chot"],
          mo_ta: "Bảng đã chọn. Sửa cột, nhóm khách, giai đoạn, tin nhắn mẫu và ngày liên hệ lại cho đúng cách doanh nghiệp làm. Muốn AI chỉnh thì gõ yêu cầu ở ô bên dưới.",
          cau: [], goi_y_nut: "Chọn 1 bảng mẫu ở bước 3, hoặc để AI tự dựng từ phần tư vấn.",
          dang: '{"chot": {"ten": "", "cot": ["tên cột"], "nhom": ["nhóm khách"], "giai_doan": [{"ten": "", "crm": "new|contacted|interested|student|closed", "tin_mau": "", "nhac_sau": "số ngày"}], "vi_du": [["giá trị từng cột"]]}}',
          ghi: "Giữ nguyên phần học viên không nhắc tới." },
        { id: "ap_dung", ten: "Áp dụng vào Web CRM, bảng tính và cộng sự", icon: "🔗", dac_biet: "crm_ap",
          mo_ta: "Đưa bảng vào dùng thật: chăm khách trong Web CRM nối với TISA BOT theo đúng giai đoạn, hoặc tải bảng về Excel, Google Sheets; tạo cộng sự chăm sóc khách." }
      ],
      dau_ra: [["Bức tranh khách hàng hiện tại", "thuc_te"], ["Tư vấn nhóm khách, giai đoạn chăm sóc, bán thêm", "tu_van"], ["Bảng CRM đã chỉnh đúng doanh nghiệp", "chot"], ["Đã áp dụng vào Web CRM hoặc bảng tính", "ap_dung"]]
    },
    9: {
      cu: true, luu: "c9",
      ly_thuyet: {
        la_gi: "Quảng cáo là cái loa khuếch đại hệ thống đã chạy: nội dung có người xem, leadpage thu được khách, kịch bản chốt được đơn. Chặng này lên kế hoạch chiến dịch theo ngân sách đã tính, đặt ngưỡng tắt, giữ, tăng ngân sách theo chi phí mỗi đơn.",
        giup_gi: ["Ra đơn đều và tăng nhanh khi đã có công thức thắng", "Không đốt tiền nhờ có ngưỡng dừng rõ ràng", "Biết mẫu quảng cáo nào thắng để nhân bản"],
        lam_gi: ["Rà 9 điều kiện sẵn sàng: máy tự xem 5 mục từ các chặng trước, anh/chị tick 4 mục", "Để AI lên kế hoạch chiến dịch theo ngân sách ở chặng marketing đa kênh", "Dùng Xưởng mẫu quảng cáo: chọn tệp khách và góc đánh, AI viết mẫu, chọn 3 đến 5 mẫu khác góc để test",
          "Test 3 giai đoạn (test, lọc, tăng), mỗi tối nhập số từng mẫu, máy tự phán Tắt, Giữ, Tăng theo ngưỡng", "Lên chiến dịch ở trạng thái tạm dừng, duyệt rồi mới chạy"],
        sai_lam: ["Chạy quảng cáo khi chưa chốt được khách tự nhiên", "Không có ngưỡng dừng, đợi mãi mong chi phí giảm", "Thay đổi nhiều thứ cùng lúc nên không biết cái gì có tác dụng", "Một mẫu quảng cáo chạy mãi tới mỏi"],
        lay_tu: [[3, "Chi phí quảng cáo tối đa mỗi đơn"], [5, "Ngân sách phễu trả phí"], [4, "Hook theo tệp khách"], [7, "Link leadpage"]],
        dua_cho: [[11, "Số quảng cáo thực mỗi tuần"]]
      },
      the: [
        { id: "san_sang", ten: "Sẵn sàng chạy chưa", icon: "🚦", dac_biet: "cu", kiem: "qc_ss" },
        { id: "ke_hoach", ten: "Kế hoạch chiến dịch và ngưỡng", icon: "📢", dac_biet: "cu", kiem: "c9" },
        { id: "mau_qc", ten: "Xưởng mẫu quảng cáo", icon: "🎨", dac_biet: "cu", kiem: "qc_mau" },
        { id: "test_qc", ten: "Test và nhật ký số", icon: "🧪", dac_biet: "cu", kiem: "qc_test", tuy_chon: 1 }
      ],
      dau_ra: [["Chiến dịch quảng cáo và ngưỡng tắt, giữ, tăng ngân sách", "ke_hoach"], ["Ít nhất 3 mẫu quảng cáo khác góc để test", "mau_qc"], ["Nhật ký số từng mẫu (khi đã chạy)", "test_qc"]]
    },
    11: {
      cu: true, luu: "c10",
      ly_thuyet: {
        la_gi: "Đo lường và tối ưu là nhịp hằng tuần: nhập số thật (khách hỏi, đơn, doanh thu, chi phí quảng cáo), AI so với kế hoạch ở chặng Mục tiêu tài chính, chỉ ra chỗ nghẽn trong phễu và 3 việc nên làm tuần sau.",
        giup_gi: ["Thấy sớm chỗ hỏng trước khi mất cả tháng", "Biết việc nào đang có tác dụng để làm nhiều hơn", "Mỗi tuần chỉ tập trung 3 việc quan trọng nhất", "Có số để thầy coach đúng chỗ"],
        lam_gi: ["Mỗi tuần nhập số thực của tuần", "Xem Bác sĩ phễu: máy chia doanh thu thành 4 khâu (kéo khách, chốt đơn, giá trị đơn, quảng cáo) và chỉ khâu nghẽn nhất", "Để AI phân tích và giao 3 việc tuần sau",
          "Chọn 1 đến 2 thử nghiệm nhắm đúng khâu nghẽn, ghi kết quả sau 7 ngày", "Mang số lên buổi coach để thầy xem"],
        sai_lam: ["Chỉ nhìn doanh thu, không nhìn khách hỏi và tỷ lệ chốt", "Nhập số lúc nhớ lúc quên nên không so được", "Sửa cả chục thứ một lúc", "Thấy số xấu là bỏ, không tìm chỗ nghẽn"],
        lay_tu: [[3, "Số kế hoạch"], [5, "Số view, tin nhắn dự tính"], [9, "Chi phí quảng cáo"]],
        dua_cho: [[3, "Chỉnh lại mục tiêu nếu cần"], [5, "Đổi kênh, tuyến nội dung"], [10, "Sửa kịch bản chốt"]]
      },
      the: [
        { id: "so_tuan", ten: "Số thực của tuần", icon: "📊", dac_biet: "cu", kiem: "c10_so" },
        { id: "phan_tich", ten: "AI phân tích và 3 việc tuần sau", icon: "🔍", dac_biet: "cu", kiem: "c10_ai" },
        { id: "thu_nghiem", ten: "Thử nghiệm tối ưu", icon: "🧪", dac_biet: "cu", kiem: "tu_tn" }
      ],
      dau_ra: [["Báo cáo tuần có số thực", "so_tuan"], ["3 việc ưu tiên tuần sau", "phan_tich"], ["Ít nhất 1 thử nghiệm đang làm hoặc có kết quả", "thu_nghiem"]]
    }
  };

  window.COACH_DL = { TH_PHAN: TH_PHAN, KHUNG: KHUNG, CHANG: CHANG, SO_MA: SO_MA, NHOM: NHOM, NGANH: NGANH, CAU_HOI: CAU_HOI, CP_BIEN_DOI: CP_BIEN_DOI, CP_CO_DINH: CP_CO_DINH };
})();
