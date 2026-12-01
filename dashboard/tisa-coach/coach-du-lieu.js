/* Coach 1:1 (V3.86): dữ liệu lộ trình 11 chặng (V3.94) và bộ câu hỏi chẩn đoán doanh nghiệp.
   Sửa nội dung ở đây (tools/coach/src/) rồi chạy tools/coach/build_coach.py. Mã câu hỏi (id) không đổi sau khi đã có
   học viên trả lời, vì câu trả lời lưu theo id. */
(function () {
  "use strict";

  var CHANG = [
    { so: 1, ten: "Giới thiệu", ngan: "Hiểu lộ trình và cách làm việc với AI",
      muc_tieu: "Nắm được 11 chặng của chương trình, cách Coach 1:1 kết hợp với TISA AGENT, và cách nộp bài cho thầy duyệt.",
      dau_ra: ["Hiểu đích đến sau 11 chặng", "Biết dùng Trợ lý Coach và nút AI ở từng phần"], tu_qua: true },
    { so: 2, ten: "Chẩn đoán doanh nghiệp", ngan: "Trả lời bộ câu hỏi, nhận báo cáo chẩn đoán",
      muc_tieu: "Trả lời đầy đủ bộ câu hỏi về doanh nghiệp. AI phân tích, chấm điểm 8 mảng, chỉ ra chỗ thiếu sót và các hệ thống cần áp dụng để tăng doanh thu, giảm chi phí.",
      dau_ra: ["Bộ câu trả lời đầy đủ", "Báo cáo chẩn đoán (xem trên web, tải PDF)"] },
    { so: 3, ten: "Mục tiêu tài chính", ngan: "Từ lợi nhuận mong muốn ra số cần bán mỗi ngày",
      muc_tieu: "Nhập mục tiêu lợi nhuận mỗi tháng, giá bán, giá vốn, chi phí biến đổi và chi phí cố định. Hệ thống tự tính doanh thu cần, số sản phẩm, số đơn mỗi ngày, điểm hòa vốn và các chỉ số kinh doanh.",
      dau_ra: ["Bảng mục tiêu tài chính đã soát", "Con số bán mỗi ngày học viên cam kết"] },
    { so: 4, ten: "Chân dung khách hàng", ngan: "Nỗi đau, khao khát thật từ thị trường",
      muc_tieu: "Vẽ chân dung khách hàng mục tiêu: họ là ai, nỗi đau, khao khát, lý do mua. Dùng Apify quét bình luận và đánh giá thật trên các kênh tại Việt Nam để kiểm chứng.",
      dau_ra: ["Thẻ chân dung khách hàng", "Top nỗi đau và khao khát kèm câu nói thật của khách", "Đánh giá tiềm năng thị trường"] },
    { so: 5, ten: "Hệ thống marketing đa kênh", ngan: "Chọn kênh, tuyến nội dung, phễu 0 đồng và trả phí",
      muc_tieu: "Từ số sản phẩm cần bán, chọn kênh phù hợp, tuyến nội dung, nghiên cứu đối thủ và giá thị trường. Tính phễu 0 đồng (bao nhiêu view, bao nhiêu video) và phễu trả phí (ngân sách quảng cáo cần mỗi tháng).",
      dau_ra: ["Danh sách kênh và tuyến nội dung", "Bảng phễu 0 đồng và trả phí"] },
    { so: 6, ten: "Thương hiệu và sản xuất nội dung", ngan: "Bộ nhận diện, quy trình content, ảnh, video",
      muc_tieu: "Xác định tone màu, font chữ, phong cách thiết kế, giọng văn. Xây quy trình viết content, thiết kế ảnh, làm video và video quảng cáo; nghiên cứu nội dung đang hút view và quảng cáo đối thủ.",
      dau_ra: ["Bộ nhận diện thương hiệu", "Quy trình content, ảnh, video", "Cộng sự Content, Thiết kế, Edit video trong TISA BOT"] },
    { so: 7, ten: "Leadpage", ngan: "Trang tặng quà đổi thông tin hoặc bán thẳng",
      muc_tieu: "Thiết kế trang thu thông tin khách (tặng quà) hoặc trang bán thẳng, đúng bộ nhận diện, đưa lên mạng có link thật.",
      dau_ra: ["Link leadpage chạy thật", "Quà tặng hoặc ưu đãi kèm theo"] },
    { so: 8, ten: "CRM và chăm sóc khách", ngan: "Lưu data, chăm sóc, bán thêm, tư vấn tự động",
      muc_tieu: "Lưu data khách hàng để chăm sóc và bán thêm; kịch bản Zalo, tư vấn tự động và quy trình cho sale.",
      dau_ra: ["Bảng CRM", "Kịch bản chăm sóc và bán thêm", "Cộng sự Sale/CSKH trong TISA BOT"] },
    { so: 9, ten: "Chạy quảng cáo", ngan: "Kéo khách tự động theo ngân sách đã tính",
      muc_tieu: "Lên chiến dịch quảng cáo theo ngân sách ở chặng 5, chờ duyệt rồi mới chạy; theo dõi chi phí mỗi đơn so với mức tối đa ở chặng 3.",
      dau_ra: ["Chiến dịch quảng cáo đã duyệt", "Ngưỡng tắt, giữ, tăng ngân sách"] },
    { so: 10, ten: "Tư vấn và chốt sale", ngan: "Trả lời khách, chốt đơn, chăm sau bán",
      muc_tieu: "Xây kịch bản từ lúc khách nhắn tới lúc chốt và chăm sau bán: chào, hỏi nhu cầu, tư vấn, báo giá, xử lý từ chối, chốt đơn, bán thêm. Cài câu trả lời cho chatbot 24/7, tạo cộng sự tư vấn trong TISA BOT và luyện chốt sale với khách giả lập do AI đóng vai.",
      dau_ra: ["Kịch bản tư vấn và chốt sale", "Bộ xử lý từ chối", "Chatbot và cộng sự tư vấn", "Tỷ lệ chốt mục tiêu"] },
    { so: 11, ten: "Đo lường và tối ưu", ngan: "Số thực mỗi tuần so với kế hoạch",
      muc_tieu: "Mỗi tuần nhập số thực (khách hỏi, đơn, doanh thu, chi phí quảng cáo). AI so với kế hoạch, chỉ ra chỗ nghẽn và 3 việc tuần sau.",
      dau_ra: ["Báo cáo tuần", "3 việc ưu tiên tuần sau"] }
  ];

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
    { id: "a1", nhom: "A", hoi: "Tên doanh nghiệp hoặc thương hiệu, đã hoạt động được bao lâu?", vi_du: "Thời Trang Linen, bán được 3 năm, 1 cửa hàng ở Q.10" },
    { id: "a2", nhom: "A", hoi: "Ngành kinh doanh của anh/chị gần nhất với nhóm nào?", kieu: "chon", chon: NGANH,
      goi_y: "Chọn đúng nhóm để hệ thống gợi ý số liệu, kênh và cách tính phù hợp ngành." },
    { id: "a3", nhom: "A", hoi: "Các sản phẩm hoặc dịch vụ chính và giá bán? Sản phẩm nào bán chạy nhất?",
      goi_y: "Ghi từng sản phẩm kèm giá. Nếu nhiều, ghi 3 đến 5 sản phẩm chủ lực.", vi_du: "Áo linen nữ 480K (bán chạy nhất), quần linen 420K, set bộ 850K" },
    { id: "a4", nhom: "A", hoi: "Vì sao khách chọn anh/chị thay vì đối thủ? Điểm khác biệt là gì?",
      goi_y: "Nghĩ theo lời khách hay khen, không phải điều mình muốn nói.", vi_du: "Vải linen Nhật, may kỹ, đổi size miễn phí 7 ngày" },
    { id: "a5", nhom: "A", hoi: "Đang bán ở đâu: cửa hàng, online (kênh nào), sàn TMĐT, sỉ hay đại lý? Tỷ lệ mỗi nơi khoảng bao nhiêu?",
      vi_du: "Cửa hàng 30%, Facebook + Zalo 50%, Shopee 20%" },

    { id: "b1", nhom: "B", hoi: "Doanh thu trung bình mỗi tháng trong 3 tháng gần nhất?",
      goi_y: "Ước lượng cũng được, ghi rõ tháng cao nhất và thấp nhất nếu chênh nhiều.", vi_du: "Khoảng 180tr/tháng, cao nhất 230tr, thấp nhất 140tr" },
    { id: "b2", nhom: "B", hoi: "Lợi nhuận thực mỗi tháng sau khi trừ hết chi phí (kể cả lương của chính mình)?",
      goi_y: "Nhiều chủ doanh nghiệp chưa trừ lương của mình hoặc chi phí ẩn. Ghi con số anh/chị thực sự giữ lại được.", vi_du: "Khoảng 25 đến 30tr" },
    { id: "b3", nhom: "B", hoi: "Mỗi tháng bao nhiêu đơn hoặc bao nhiêu khách? Giá trị trung bình mỗi đơn?", vi_du: "Khoảng 350 đơn, trung bình 520K/đơn" },
    { id: "b4", nhom: "B", hoi: "Giá vốn của sản phẩm chính và các khoản chi lớn nhất mỗi tháng?",
      goi_y: "Ví dụ mặt bằng, lương, quảng cáo, vận chuyển, phí sàn.", vi_du: "Giá vốn áo 280K. Mặt bằng 15tr, lương 3 nhân viên 24tr, quảng cáo 20tr" },
    { id: "b5", nhom: "B", hoi: "Có tách tiền doanh nghiệp với tiền cá nhân không? Đang ghi sổ thu chi, lãi lỗ bằng gì?",
      vi_du: "Chưa tách, ghi tay vào sổ, cuối tháng mới cộng" },

    { id: "c1", nhom: "C", hoi: "Khách hàng chính là ai? (tuổi, giới tính, nghề nghiệp, thu nhập, ở đâu)",
      vi_du: "Nữ 28 đến 40 tuổi, nhân viên văn phòng, thu nhập 12 đến 25tr, ở TP.HCM và Hà Nội" },
    { id: "c2", nhom: "C", hoi: "Khách mua để giải quyết vấn đề gì hoặc vì mong muốn gì? Câu khách hay hỏi nhất trước khi mua?",
      goi_y: "Câu hỏi thường gặp chính là nỗi lo của khách, rất quý cho làm nội dung.", vi_du: "Muốn mặc mát, lịch sự đi làm. Hay hỏi: vải có nhăn không, có size lớn không" },
    { id: "c3", nhom: "C", hoi: "Khách mới đến từ đâu nhiều nhất? Bao nhiêu phần trăm khách quay lại mua lần 2?",
      vi_du: "Chủ yếu từ quảng cáo Facebook và bạn giới thiệu. Khoảng 25% quay lại" },
    { id: "c4", nhom: "C", hoi: "3 đối thủ chính là ai? Giá và cách bán của họ so với mình thế nào?",
      goi_y: "Ghi tên trang, link nếu có. Chặng 4 và 5 sẽ dùng để AI quét thêm thông tin.", vi_du: "Linen A (giá thấp hơn 10%, live mỗi tối), Linen B (đắt hơn, làm TikTok mạnh)" },

    { id: "d1", nhom: "D", hoi: "Đang dùng những kênh nào (Facebook, TikTok, Zalo, YouTube, Shopee, website…)? Kênh nào ra đơn nhiều nhất?",
      vi_du: "Fanpage 12K theo dõi, TikTok mới lập, Zalo cá nhân. Ra đơn nhiều nhất là Fanpage" },
    { id: "d2", nhom: "D", hoi: "Mỗi tuần đăng bao nhiêu bài và video? Ai làm? Video tốt nhất được bao nhiêu view, ra đơn không?",
      vi_du: "3 bài, 1 video/tuần, tự làm. Video tốt nhất 40K view, ra khoảng 15 đơn" },
    { id: "d3", nhom: "D", hoi: "Có chạy quảng cáo không? Mỗi tháng chi bao nhiêu, khoảng bao nhiêu tiền ra 1 tin nhắn và 1 đơn?",
      goi_y: "Chưa chạy thì ghi chưa. Số này dùng để tính ngân sách ở chặng 5.", vi_du: "20tr/tháng, khoảng 25K/tin nhắn, 90K/đơn" },
    { id: "d4", nhom: "D", hoi: "Ai tư vấn và chốt đơn? Quy trình từ lúc khách nhắn tới lúc mua? Tỷ lệ chốt khoảng bao nhiêu?",
      vi_du: "2 bạn sale trực inbox, gửi ảnh và bảng size rồi báo giá. Chốt khoảng 30%" },
    { id: "d5", nhom: "D", hoi: "Có lưu danh sách khách (số điện thoại, Zalo) và chăm sóc lại sau khi mua không? Làm thế nào?",
      vi_du: "Có lưu trên Excel nhưng chưa chăm lại, thỉnh thoảng nhắn khi có hàng mới" },

    { id: "e1", nhom: "E", hoi: "Có bao nhiêu nhân viên? Mỗi người làm việc gì?", vi_du: "3 người: 2 sale kiêm đóng gói, 1 kho. Chủ tự làm nội dung và quảng cáo" },
    { id: "e2", nhom: "E", hoi: "Việc gì anh/chị đang tự ôm nhiều nhất? Mỗi ngày mất bao nhiêu giờ cho việc đó?",
      goi_y: "Đây là chỗ đầu tiên nên giao cho AI hoặc nhân viên.", vi_du: "Làm nội dung và trả lời khách, khoảng 5 giờ/ngày" },
    { id: "e3", nhom: "E", hoi: "Đang dùng phần mềm, công cụ gì? (quản lý bán hàng, CRM, kế toán, website, chatbot, AI…)",
      vi_du: "KiotViet, Canva, ChatGPT bản miễn phí. Chưa có website, chưa có chatbot" },
    { id: "e4", nhom: "E", hoi: "Đã có quy trình viết sẵn cho nhân viên chưa (tư vấn, giao hàng, chăm sóc)? Khâu nào hay bị lỗi?",
      vi_du: "Chưa viết thành văn bản. Hay lỗi giao nhầm size và trả lời khách chậm buổi tối" },

    { id: "f1", nhom: "F", hoi: "Đã học những khóa nào (kinh doanh, marketing, quảng cáo, AI)? Đã áp dụng được gì, phần nào chưa làm được?",
      vi_du: "Học 2 khóa quảng cáo Facebook, áp dụng được target. Chưa làm được nội dung đều" },
    { id: "f2", nhom: "F", hoi: "Mục tiêu lợi nhuận mỗi tháng anh/chị muốn đạt sau 3 tháng và sau 12 tháng?",
      goi_y: "Chặng 3 sẽ tính ngược từ con số này ra số cần bán mỗi ngày.", vi_du: "3 tháng: 60tr/tháng. 12 tháng: 100tr/tháng" },
    { id: "f3", nhom: "F", hoi: "Khó khăn lớn nhất đang cản trở việc tăng doanh thu là gì?", vi_du: "Không có thời gian làm nội dung, quảng cáo ngày càng đắt" },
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

  window.COACH_DL = { CHANG: CHANG, NHOM: NHOM, NGANH: NGANH, CAU_HOI: CAU_HOI, CP_BIEN_DOI: CP_BIEN_DOI, CP_CO_DINH: CP_CO_DINH };
})();
