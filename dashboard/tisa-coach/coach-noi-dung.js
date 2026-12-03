/* Coach 1:1, chặng 7 (Hệ thống marketing đa kênh), V4.07: KHO DẠNG NỘI DUNG và KẾ HOẠCH NỘI DUNG 4 TUẦN.
 * Kho là dữ liệu có sẵn (mở ra xem ngay, không tốn AI). AI chỉ chạy khi học viên bấm: áp một dạng vào doanh nghiệp của mình,
 * gợi ý 6 dạng hợp nhất, lập kế hoạch 4 tuần. coach-app.js gọi CoachND.gan(...) để đưa các hàm dùng chung sang.
 * Dữ liệu: X("c5_nd") = { chon: [mã], ap: { mã: kết quả AI }, gy: { ds, loi_khuyen, luc } }, X("c5_kh") = kế hoạch 4 tuần.
 */
(function () {
  "use strict";
  var MT = {
    thu_hut: { ten: "Thu hút view", ngan: "Thu hút", mau: "nd-xanh", y: "Kéo người lạ dừng lại xem, tăng người theo dõi" },
    niem_tin: { ten: "Tạo niềm tin", ngan: "Niềm tin", mau: "nd-vang", y: "Người xem tin anh/chị giỏi, thấy hợp với mình" },
    chot: { ten: "Chốt đơn", ngan: "Chốt", mau: "nd-do", y: "Người đang cân nhắc nhắn tin, đặt mua" }
  };
  var KENH = { fb: "Facebook", tt: "TikTok", yt: "YouTube", ig: "Instagram", zl: "Zalo" };
  var KHO_TEN = ["", "Dễ", "Vừa", "Khó"];
  // id, loai (video|bai), mt, ten, icon, mo (là gì), vi_sao, khi, khung (công thức), vd (ví dụ), loi, do (đo gì), kho (1-3), kenh, mat (cần lộ mặt), can (cần chuẩn bị)
  var KHO = [
    // ---------------- VIDEO: thu hút view
    { id: "v_pov", loai: "video", mt: "thu_hut", icon: "🎭", ten: "Tình huống POV", kho: 1, kenh: ["tt", "fb", "ig"], mat: false, can: "Điện thoại, 1 người diễn hoặc chỉ cần tay, chữ trên màn hình",
      mo: "Dựng lại một tình huống khách hay gặp, nhìn từ góc của khách: “POV: bạn là người…”.",
      vi_sao: "Người xem thấy chính mình trong đó nên xem hết và gắn thẻ bạn bè. Không cần nói nhiều, chữ trên màn hình kể chuyện.",
      khi: "Khi muốn tăng view nhanh, kênh mới, ngành có nỗi đau quen thuộc.",
      khung: ["Dòng chữ mở đầu “POV: …” nêu đúng tình huống khó chịu của khách (0 đến 2 giây)", "Diễn lại tình huống, phóng đại một chút cho buồn cười hoặc đồng cảm", "Bước ngoặt: sản phẩm hoặc cách làm của mình xuất hiện", "Kết quả, cảm xúc sau khi được giải quyết", "Câu chốt nhẹ: “Ai cũng từng vậy chưa?” hoặc mời bình luận"],
      vd: "POV: 7h sáng, mở tủ ra không biết mặc gì đi làm → lấy bộ linen phối sẵn → 2 phút đã ra khỏi nhà.",
      loi: ["Tình huống chung chung, khách không thấy mình trong đó", "Lộ sản phẩm quá sớm thành quảng cáo", "Chữ trên màn hình quá nhỏ, quá dài"],
      do: ["Tỷ lệ xem hết", "Số lượt chia sẻ, gắn thẻ", "Người theo dõi mới"] },
    { id: "v_truoc_sau", loai: "video", mt: "thu_hut", icon: "✨", ten: "Biến hình trước và sau", kho: 1, kenh: ["tt", "fb", "ig", "yt"], mat: false, can: "Quay cùng góc máy, cùng ánh sáng ở cả hai lúc",
      mo: "Cho xem trạng thái trước rồi “bùm” sang trạng thái sau khi dùng sản phẩm, dịch vụ.",
      vi_sao: "Não người thích sự thay đổi rõ ràng. Người xem chờ đến cảnh “sau” nên giữ được đến cuối.",
      khi: "Ngành làm đẹp, nhà cửa, thời trang, sửa chữa, giảm cân, thiết kế, dọn dẹp.",
      khung: ["Cảnh trước: cận cảnh vấn đề, chữ “Trước” hoặc câu hỏi gây tò mò", "Chuyển cảnh nhanh (vỗ tay, che máy, xoay người)", "Cảnh sau: cùng góc máy, rõ ràng, sáng đẹp", "1 câu: đã làm gì, mất bao lâu", "Kêu gọi: “Muốn được như vậy nhắn mình”"],
      vd: "Góc phòng khách bừa bộn → 30 giây sau gọn gàng với kệ gỗ mới.",
      loi: ["Ảnh trước và sau khác góc, khác ánh sáng nên khó tin", "Phóng đại kết quả, dùng ảnh mạng", "Quên nói đã làm gì"],
      do: ["View trung bình", "Bình luận hỏi giá", "Tin nhắn sau video"] },
    { id: "v_thu_thach", loai: "video", mt: "thu_hut", icon: "🧪", ten: "Thử thách, test sản phẩm", kho: 2, kenh: ["tt", "yt", "fb"], mat: false, can: "Đạo cụ để test, quay cả quá trình",
      mo: "Đem sản phẩm ra thử thật: đổ nước, kéo giãn, đốt, giặt 50 lần, dùng 7 ngày…",
      vi_sao: "Người xem tò mò kết quả, và test thật là bằng chứng mạnh hơn mọi lời quảng cáo.",
      khi: "Khi sản phẩm có điểm mạnh đo được (bền, chống nước, nhanh, không phai).",
      khung: ["Đặt câu hỏi thử thách: “Liệu áo này giặt máy 30 lần có bai không?”", "Cho thấy cách test, công bằng, rõ ràng", "Tạo hồi hộp ở đoạn giữa (đếm ngược, so cùng hàng khác)", "Kết quả thật, cận cảnh", "Kết luận 1 câu và kêu gọi"],
      vd: "Thả 2 chiếc khăn (của mình và hàng chợ) vào nước, xem chiếc nào thấm nhanh hơn.",
      loi: ["Test giả, dàn dựng lộ liễu", "Video dài lê thê, không cắt", "Chê đích danh thương hiệu khác"],
      do: ["Tỷ lệ xem hết", "Lượt lưu", "Bình luận tranh luận"] },
    { id: "v_mot_ngay", loai: "video", mt: "thu_hut", icon: "📅", ten: "Một ngày làm…", kho: 1, kenh: ["tt", "yt", "ig"], mat: true, can: "Quay rải rác trong ngày, ghép lại nhịp nhanh",
      mo: "Ghi lại một ngày của chủ shop, nhân viên hoặc khách: “Một ngày làm chủ tiệm bánh”.",
      vi_sao: "Người ta tò mò về cuộc sống người khác. Dạng này gây cảm tình và kéo người theo dõi lâu dài.",
      khi: "Xây hình ảnh người thật đứng sau thương hiệu, ngành nghề có hậu trường thú vị.",
      khung: ["Mở đầu bằng giờ và câu hook: “5h sáng, ngày của một chủ tiệm bánh bắt đầu thế này”", "6 đến 10 cảnh ngắn theo giờ, có số liệu nhỏ (bao nhiêu đơn, bao nhiêu chiếc)", "1 khoảnh khắc khó khăn hoặc vui để tạo cảm xúc", "Cảnh kết: thành quả cuối ngày", "Câu hỏi mời bình luận"],
      vd: "Một ngày làm thợ nail: 7 khách, 1 bộ móng mất 3 tiếng, và khách khóc vì đẹp.",
      loi: ["Cảnh nào cũng dài, không có điểm nhấn", "Không có số hay cảm xúc nên nhạt", "Chỉ quay mình, không có khách, sản phẩm"],
      do: ["Thời gian xem trung bình", "Người theo dõi mới", "Bình luận"] },
    { id: "v_top3", loai: "video", mt: "thu_hut", icon: "🏆", ten: "Top 3, xếp hạng", kho: 1, kenh: ["tt", "yt", "fb", "ig"], mat: false, can: "Kịch bản 3 ý, có thể quay sản phẩm hoặc dùng ảnh",
      mo: "Đưa ra danh sách: “3 mẫu váy hợp người thấp”, “Top 5 món nên thử ở quán”.",
      vi_sao: "Con số làm người xem biết trước video ngắn, dễ xem hết; danh sách dễ lưu lại.",
      khi: "Ngành có nhiều sản phẩm, nhiều lựa chọn, khách hay phân vân.",
      khung: ["Hook có số và đối tượng: “3 kiểu tóc hợp mặt tròn”", "Mục số 3 (yếu nhất) để giữ chân", "Mục số 2", "Mục số 1 (đắt giá nhất) để cuối", "Kêu gọi: lưu lại, bình luận số mình thích"],
      vd: "Top 3 combo quà Tết dưới 500k mà sếp nào cũng thích.",
      loi: ["Danh sách quá dài (trên 5)", "Mục nào cũng giống nhau", "Không nói vì sao xếp hạng như vậy"],
      do: ["Lượt lưu", "Tỷ lệ xem hết", "Bình luận chọn số"] },
    { id: "v_dung_sai", loai: "video", mt: "thu_hut", icon: "❌", ten: "Đúng hay sai (bóc mẹo sai)", kho: 2, kenh: ["tt", "yt", "fb"], mat: true, can: "Hiểu nghề, nói tự tin trước máy",
      mo: "Nêu một quan niệm nhiều người tin, rồi nói đúng hay sai và vì sao.",
      vi_sao: "Đụng vào điều người xem đang tin nên họ dừng lại cãi hoặc học. Bình luận nhiều làm video lan rộng.",
      khi: "Ngành có nhiều tin đồn, mẹo truyền miệng: làm đẹp, sức khỏe, ăn uống, nuôi con, xây nhà.",
      khung: ["Câu mở: “Gội đầu mỗi ngày làm rụng tóc? Sai.”", "Giải thích ngắn, có lý do dễ hiểu", "Chỉ ra cách đúng", "Liên hệ sản phẩm, dịch vụ (nhẹ nhàng)", "Hỏi: “Bạn còn nghe mẹo nào nữa không?”"],
      vd: "“Đồ linen nhăn là đồ kém”: sai. Nhăn nhẹ là đặc điểm của sợi lanh tự nhiên, và đây là cách giữ phẳng.",
      loi: ["Nói sai kiến thức, không kiểm chứng", "Giọng dạy đời, chê người xem", "Kéo dài phần giải thích"],
      do: ["Bình luận", "Chia sẻ", "Người theo dõi mới"] },
    { id: "v_quy_trinh", loai: "video", mt: "thu_hut", icon: "🔧", ten: "Quy trình, ASMR làm sản phẩm", kho: 1, kenh: ["tt", "ig", "yt", "fb"], mat: false, can: "Quay cận tay, âm thanh thật, không cần nói",
      mo: "Quay cận cảnh quá trình làm ra sản phẩm, đóng gói đơn, làm dịch vụ; âm thanh thật, nhịp chậm.",
      vi_sao: "Dễ chịu, gây nghiện xem, không cần lộ mặt. Đồng thời cho thấy sự tỉ mỉ, tạo niềm tin.",
      khi: "Đồ thủ công, đồ ăn, đóng gói đơn hàng, spa, sửa chữa.",
      khung: ["Cảnh mở đẹp nhất (thành phẩm) 1 giây để giữ người xem", "Các bước làm, mỗi bước 2 đến 3 giây, âm thanh rõ", "Chữ nhỏ ghi điểm khác biệt (nguyên liệu, công đoạn)", "Thành phẩm cuối", "Chữ kêu gọi: “Đơn tiếp theo là của bạn?”"],
      vd: "Gói 1 đơn 3 hộp bánh: lót giấy, buộc nơ, kèm thiệp viết tay tên khách.",
      loi: ["Ánh sáng tối, rung tay", "Nhạc át tiếng thật", "Quay quá dài, không cắt"],
      do: ["Thời gian xem trung bình", "Lượt xem lại", "Lưu"] },
    { id: "v_phong_van", loai: "video", mt: "thu_hut", icon: "🎤", ten: "Phỏng vấn nhanh", kho: 3, kenh: ["tt", "yt", "fb"], mat: true, can: "Micro cài áo, người dám hỏi người lạ hoặc khách",
      mo: "Cầm micro hỏi người đi đường, khách, nhân viên một câu liên quan ngành.",
      vi_sao: "Câu trả lời bất ngờ, thật, buồn cười tạo tò mò; người xem tự trả lời trong đầu.",
      khi: "Muốn kênh vui, gần gũi; có khách hay nhân viên sẵn sàng lên hình.",
      khung: ["Câu hỏi hiện chữ to ngay đầu", "3 đến 5 câu trả lời khác nhau, cắt nhanh", "Câu trả lời hay nhất để cuối", "Mình đưa đáp án hoặc mẹo đúng", "Mời người xem bình luận câu trả lời của họ"],
      vd: "“Bạn chi bao nhiêu tiền cho một bộ đồ đi làm?” hỏi 5 chị văn phòng.",
      loi: ["Không xin phép người lên hình", "Câu hỏi khó trả lời, nhạt", "Âm thanh ồn"],
      do: ["View", "Bình luận", "Chia sẻ"] },
    { id: "v_series", loai: "video", mt: "thu_hut", icon: "🎬", ten: "Series nhân vật, phim ngắn", kho: 3, kenh: ["tt", "fb", "yt"], mat: true, can: "1 đến 2 người diễn, kịch bản nhiều tập",
      mo: "Dựng nhân vật cố định (sếp khó tính, khách khó chiều, mẹ chồng…) và làm nhiều tập ngắn.",
      vi_sao: "Người xem nhớ nhân vật, chờ tập sau nên theo dõi kênh. Lồng sản phẩm tự nhiên vào câu chuyện.",
      khi: "Khi muốn xây kênh lâu dài, có người thích diễn.",
      khung: ["Tập nào cũng mở bằng nhân vật quen và một xung đột", "Xung đột leo thang trong 15 đến 30 giây", "Sản phẩm, dịch vụ giải quyết hoặc gây bất ngờ", "Kết có cú twist hoặc câu thoại đặc trưng", "Hẹn tập sau, “Phần 2 ở bình luận”"],
      vd: "Series “Khách khó tính ở tiệm may”: mỗi tập một yêu cầu oái oăm và cách tiệm xử lý.",
      loi: ["Tập đầu quá dài", "Nhân vật không nhất quán", "Quảng cáo lộ liễu làm mất vui"],
      do: ["Người theo dõi mới", "Xem nhiều tập", "Bình luận đòi phần tiếp"] },
    { id: "v_trend", loai: "video", mt: "thu_hut", icon: "📈", ten: "Bắt trend, nhạc đang hot", kho: 1, kenh: ["tt", "ig", "fb"], mat: false, can: "Theo dõi xu hướng mỗi tuần, làm nhanh trong 1 đến 3 ngày",
      mo: "Dùng âm thanh, câu nói, kiểu quay đang thịnh hành rồi thay nội dung bằng chuyện của ngành mình.",
      vi_sao: "Nền tảng đang đẩy trend đó nên dễ lên xu hướng; người xem đã quen mẫu nên hiểu ngay.",
      khi: "Khi trend hợp với giọng thương hiệu và làm kịp lúc còn nóng.",
      khung: ["Chọn trend phù hợp (nhạc, câu thoại, kiểu chuyển cảnh)", "Giữ đúng nhịp, đúng khung của trend", "Thay chữ, cảnh bằng tình huống ngành mình", "Lồng sản phẩm ở cú chốt", "Đăng sớm, dùng đúng âm thanh gốc"],
      vd: "Trend “Không ai nói với tôi rằng…” → “Không ai nói với tôi rằng mặc linen đi làm lại mát vậy”.",
      loi: ["Bắt trend khi đã cũ", "Trend không hợp hình ảnh thương hiệu", "Chỉ nhảy theo, không liên quan sản phẩm"],
      do: ["View 24 giờ đầu", "Người theo dõi mới"] },
    // ---------------- VIDEO: niềm tin
    { id: "v_chuyen_gia", loai: "video", mt: "niem_tin", icon: "🎓", ten: "Chuyên gia giải thích 60 giây", kho: 2, kenh: ["tt", "yt", "fb", "ig"], mat: true, can: "Nói trước máy, có kiến thức nghề",
      mo: "Chủ hoặc chuyên gia giải đáp một câu khách hay hỏi, ngắn gọn, dễ hiểu.",
      vi_sao: "Người xem học được thứ có ích nên tin và nhớ anh/chị là người hiểu nghề. Khách mua người họ tin.",
      khi: "Ngành cần tư vấn: sức khỏe, làm đẹp, giáo dục, tài chính, nội thất, xây dựng.",
      khung: ["Câu hỏi của khách hiện chữ to: “Da dầu có cần dưỡng ẩm không?”", "Trả lời thẳng trong 1 câu", "Giải thích 2 đến 3 ý, có ví dụ đời thường", "Mẹo áp dụng ngay", "Mời hỏi thêm ở bình luận hoặc nhắn tin"],
      vd: "“Vì sao mặc linen không bị nóng?” giải thích bằng sợi vải, cách dệt, so với vải polyester.",
      loi: ["Dùng từ chuyên môn khó hiểu", "Lan man, không vào thẳng câu trả lời", "Nói như đọc"],
      do: ["Lượt lưu", "Câu hỏi mới ở bình luận", "Tin nhắn"] },
    { id: "v_hau_truong", loai: "video", mt: "niem_tin", icon: "🏭", ten: "Hậu trường, nguồn gốc", kho: 1, kenh: ["tt", "fb", "yt", "ig"], mat: false, can: "Quay xưởng, kho, bếp, nơi làm việc",
      mo: "Cho khách thấy nơi làm ra sản phẩm, nguyên liệu, quy trình kiểm tra chất lượng.",
      vi_sao: "Minh bạch làm khách yên tâm, nhất là ngành đồ ăn, mỹ phẩm, hàng làm tay.",
      khi: "Khi khách hay lo hàng kém chất lượng, hàng giả, không rõ nguồn gốc.",
      khung: ["Hook: “Đây là nơi làm ra chiếc bánh bạn ăn sáng nay”", "Nguyên liệu, nơi nhập, chứng từ (nếu có)", "Các công đoạn sạch sẽ, có người thật", "Bước kiểm tra trước khi giao", "Lời hứa của thương hiệu"],
      vd: "Đi theo cuộn vải linen từ lúc về xưởng đến khi thành chiếc đầm gửi khách.",
      loi: ["Nơi làm việc bừa bộn lên hình", "Khoe không có thông tin hữu ích", "Bịa chứng nhận"],
      do: ["Bình luận khen", "Tin nhắn hỏi mua", "Chia sẻ"] },
    { id: "v_review", loai: "video", mt: "niem_tin", icon: "📦", ten: "Mở hộp, review thật", kho: 1, kenh: ["tt", "yt", "fb", "ig"], mat: false, can: "Sản phẩm, quay cận, nói ưu và nhược thật",
      mo: "Mở hộp, dùng thử và nói thật cảm nhận: ưu điểm, điểm cần lưu ý, hợp với ai.",
      vi_sao: "Khách mua online sợ “ảnh một đằng hàng một nẻo”. Review thật cho họ thấy hàng thật.",
      khi: "Hàng mới về, sản phẩm chủ lực, khách hay hỏi chất lượng.",
      khung: ["Hook: “Chiếc túi 390k này có đáng tiền không?”", "Mở hộp, cận chất liệu, chi tiết", "Dùng thử thật (mặc, thoa, ăn, lắp)", "Ưu điểm và 1 điểm cần lưu ý (thật thà)", "Hợp với ai, giá, cách đặt"],
      vd: "Review set linen be: mặc cả ngày, ngồi văn phòng 8 tiếng có nhăn không.",
      loi: ["Chỉ khen, không có nhược điểm nên không tin", "Không cho thấy sản phẩm khi dùng", "Không nói giá"],
      do: ["Tin nhắn hỏi giá", "Lượt lưu", "Đơn trong 48 giờ"] },
    { id: "v_khach_ke", loai: "video", mt: "niem_tin", icon: "🗣️", ten: "Khách hàng kể lại", kho: 2, kenh: ["fb", "tt", "yt", "zl"], mat: true, can: "Khách thật đồng ý lên hình hoặc ghi âm",
      mo: "Khách thật kể vấn đề trước đây, vì sao chọn mình, và kết quả sau khi dùng.",
      vi_sao: "Lời khách nói đáng tin hơn lời chủ shop gấp nhiều lần. Người xem giống khách đó sẽ thấy mình.",
      khi: "Khi đã có vài khách hài lòng, nhất là dịch vụ, khóa học, sản phẩm giá cao.",
      khung: ["Câu nói ấn tượng nhất của khách đặt lên đầu", "Khách kể vấn đề lúc trước", "Vì sao chọn mình (khách nói, không phải mình nói)", "Kết quả cụ thể, có số nếu được", "Chữ kêu gọi: “Bạn cũng đang gặp như chị Lan?”"],
      vd: "Chị Hương, kế toán 35 tuổi: “Trước mỗi sáng mất 20 phút chọn đồ, giờ 2 phút”.",
      loi: ["Kịch bản cho khách đọc, nghe giả", "Không xin phép khách", "Không có kết quả cụ thể"],
      do: ["Tin nhắn", "Tỷ lệ chốt của người xem video này", "Chia sẻ"] },
    { id: "v_hoi_dap", loai: "video", mt: "niem_tin", icon: "❓", ten: "Hỏi đáp nhanh khách hay hỏi", kho: 1, kenh: ["tt", "fb", "zl", "ig"], mat: true, can: "Danh sách câu khách hay hỏi trong tin nhắn",
      mo: "Mỗi video trả lời một câu khách hay hỏi trong inbox: giao hàng, đổi trả, bảo hành, size…",
      vi_sao: "Gỡ nỗi lo trước khi khách hỏi, bớt việc cho người trực tin nhắn, khách đặt nhanh hơn.",
      khi: "Khi cùng một câu hỏi lặp lại nhiều lần trong tin nhắn.",
      khung: ["Đọc câu hỏi thật của khách (chụp màn hình tin nhắn, che tên)", "Trả lời ngắn, rõ chính sách", "Thêm 1 điều khách chưa nghĩ tới", "Nhắc cách đặt", "Ghim vào mục nổi bật hoặc trả lời mẫu"],
      vd: "“Mua về mặc không vừa có được đổi không?” → đổi trong 7 ngày, miễn phí đổi size.",
      loi: ["Trả lời vòng vo", "Chính sách nói một đằng làm một nẻo"],
      do: ["Số câu hỏi lặp lại giảm", "Tin nhắn chuyển thành đơn"] },
    // ---------------- VIDEO: chốt đơn
    { id: "v_demo", loai: "video", mt: "chot", icon: "🎯", ten: "Demo giải quyết nỗi đau", kho: 2, kenh: ["tt", "fb", "yt", "ig"], mat: false, can: "Sản phẩm, tình huống thật của khách",
      mo: "Đặt đúng nỗi đau của khách rồi dùng sản phẩm giải quyết ngay trước mắt người xem.",
      vi_sao: "Người đang có đúng nỗi đau đó thấy giải pháp rõ ràng nên muốn mua ngay.",
      khi: "Video dùng để chạy quảng cáo, gắn link mua, kéo tin nhắn.",
      khung: ["Hook nêu nỗi đau: “Áo trắng bị ố vàng cổ?”", "Cho thấy vấn đề thật", "Dùng sản phẩm, từng bước", "Kết quả rõ ràng", "Ưu đãi, cách đặt, lý do đặt ngay"],
      vd: "Váy đi làm bị nhăn sau 1 tiếng ngồi xe → váy linen pha cotton, sau 8 tiếng vẫn phẳng.",
      loi: ["Nỗi đau không đúng tệp khách", "Không có lời kêu gọi rõ", "Demo quá nhanh không kịp thấy"],
      do: ["Tin nhắn, đơn từ video", "Chi phí ra 1 đơn khi chạy quảng cáo"] },
    { id: "v_so_sanh", loai: "video", mt: "chot", icon: "⚖️", ten: "So sánh với lựa chọn khác", kho: 2, kenh: ["tt", "yt", "fb"], mat: false, can: "Hàng so sánh, tiêu chí công bằng",
      mo: "Đặt sản phẩm cạnh lựa chọn khác (hàng rẻ, cách tự làm, loại khác) theo vài tiêu chí rõ ràng.",
      vi_sao: "Khách đang phân vân chính là đang so sánh. Mình so sánh giúp họ thì họ quyết nhanh hơn.",
      khi: "Khi khách hay nói “chỗ khác rẻ hơn”, “tự làm cũng được”.",
      khung: ["Hook: “Váy 250k và váy 590k khác nhau ở đâu?”", "3 tiêu chí so sánh, mỗi tiêu chí một cảnh", "Công bằng: nói lúc nào hàng rẻ vẫn hợp", "Kết luận ai nên chọn loại nào", "Kêu gọi đặt hoặc nhắn tư vấn"],
      vd: "Khăn linen 199k và khăn cotton 79k: thấm nước, độ bền sau 6 tháng, cảm giác.",
      loi: ["Chê đích danh đối thủ", "So sánh thiếu công bằng", "Không có kết luận"],
      do: ["Tin nhắn", "Bình luận hỏi thêm", "Đơn"] },
    { id: "v_tra_loi_bl", loai: "video", mt: "chot", icon: "💬", ten: "Trả lời bình luận bằng video", kho: 1, kenh: ["tt", "ig", "fb"], mat: false, can: "Bình luận thật của khách",
      mo: "Chọn một bình luận (thắc mắc, chê, hỏi giá) và quay video trả lời ngay trên nền bình luận đó.",
      vi_sao: "Người hỏi và người cùng thắc mắc được giải đáp; cho thấy shop quan tâm khách thật.",
      khi: "Sau mỗi video có nhiều bình luận, nhất là bình luận nghi ngờ hoặc hỏi giá.",
      khung: ["Hiện bình luận của khách", "Cảm ơn và nhắc lại câu hỏi", "Trả lời bằng hình ảnh thật (cho xem sản phẩm, chứng từ)", "Thêm lợi ích khách chưa biết", "Mời đặt hoặc nhắn"],
      vd: "Bình luận “Vải này mặc có nóng không shop?” → quay đo nhiệt, mặc ngoài nắng 30 phút.",
      loi: ["Trả lời gay gắt bình luận chê", "Không cho thấy bằng chứng"],
      do: ["Tin nhắn", "Bình luận mới", "Đơn"] },
    { id: "v_live", loai: "video", mt: "chot", icon: "🔴", ten: "Livestream bán hàng", kho: 3, kenh: ["fb", "tt"], mat: true, can: "Kịch bản live, người trực bình luận, ưu đãi riêng khi live",
      mo: "Phát trực tiếp giới thiệu sản phẩm, trả lời ngay, có ưu đãi chỉ trong buổi live.",
      vi_sao: "Khách hỏi được ngay, thấy hàng thật, có cảm giác đông người mua nên dễ chốt.",
      khi: "Khi đã có lượng người theo dõi, có hàng mới hoặc dịp ưu đãi.",
      khung: ["Báo trước giờ live 1 đến 2 ngày", "10 phút đầu: chào, mini game, giữ người xem", "Giới thiệu từng sản phẩm: cận cảnh, mặc thử, giá", "Ưu đãi giới hạn trong live (số lượng, thời gian)", "Chốt đơn bằng cú pháp bình luận, nhắc người trực ghi đơn"],
      vd: "Live 20h tối thứ 6: mở bán bộ sưu tập linen mới, 30 đơn đầu tặng túi vải.",
      loi: ["Không báo trước nên ít người xem", "Một mình vừa live vừa ghi đơn", "Ưu đãi không có hạn"],
      do: ["Số người xem cùng lúc", "Số đơn trong live", "Tỷ lệ đơn trên người xem"] },
    { id: "v_uu_dai", loai: "video", mt: "chot", icon: "🎁", ten: "Ưu đãi có hạn", kho: 1, kenh: ["tt", "fb", "ig", "zl"], mat: false, can: "Ưu đãi thật, có hạn thật",
      mo: "Video ngắn công bố ưu đãi: quà tặng, giảm giá, combo; có thời hạn hoặc số lượng rõ ràng.",
      vi_sao: "Người đang cân nhắc cần một lý do để quyết ngay hôm nay.",
      khi: "Ra mắt sản phẩm, dịp lễ, cuối tháng, xả hàng.",
      khung: ["Hook là lợi ích: “Mua 1 tặng 1 chỉ đến chủ nhật”", "Cho thấy sản phẩm và quà", "Điều kiện rõ ràng, ngắn", "Hạn chót, số lượng còn lại", "Cách đặt ngay (bình luận, nhắn, link)"],
      vd: "Tuần này: đặt set linen bất kỳ tặng khăn tay thêu tên, chỉ 50 suất.",
      loi: ["Ưu đãi giả, hết hạn rồi lại kéo dài", "Điều kiện phức tạp", "Làm quá nhiều nên khách chờ giảm giá"],
      do: ["Đơn trong thời gian ưu đãi", "Tin nhắn"] },
    // ---------------- BÀI VIẾT: thu hút
    { id: "b_sai_lam", loai: "bai", mt: "thu_hut", icon: "⚠️", ten: "Những sai lầm thường gặp", kho: 1, kenh: ["fb", "ig", "zl"], mat: false, can: "Hiểu nghề, 1 ảnh minh họa",
      mo: "Bài liệt kê 3 đến 7 sai lầm khách hay mắc khi chọn, dùng, mua sản phẩm trong ngành.",
      vi_sao: "Ai cũng sợ làm sai. Đọc để kiểm tra mình có mắc không, rồi chia sẻ cho người khác.",
      khi: "Mọi ngành, nhất là ngành khách tự làm hoặc tự chọn.",
      khung: ["Tiêu đề có số và nỗi sợ: “5 sai lầm khiến váy linen mau hỏng”", "Mở bài 1 đến 2 câu đồng cảm", "Mỗi sai lầm: là gì, hậu quả, cách đúng", "Kết: tóm 1 câu, gợi ý sản phẩm hoặc dịch vụ giúp tránh sai lầm", "Câu hỏi: “Bạn đã từng mắc lỗi số mấy?”"],
      vd: "4 sai lầm khi chọn đồ đi làm khiến bạn trông già hơn tuổi.",
      loi: ["Sai lầm chung chung, ai cũng biết", "Giọng chê bai người đọc"],
      do: ["Lượt chia sẻ", "Lưu", "Bình luận"] },
    { id: "b_meo", loai: "bai", mt: "thu_hut", icon: "💡", ten: "Danh sách mẹo, hướng dẫn nhanh", kho: 1, kenh: ["fb", "ig", "zl"], mat: false, can: "Ảnh hoặc ảnh dạng thẻ (carousel)",
      mo: "Bài chia sẻ mẹo hữu ích dùng ngay: “7 cách phối đồ công sở với 1 chiếc quần”.",
      vi_sao: "Có ích nên được lưu và chia sẻ; người đọc thấy mình là người giỏi nghề.",
      khi: "Xây người theo dõi, nhất là trên Facebook và Instagram dạng ảnh nhiều trang.",
      khung: ["Tiêu đề có số và kết quả", "Mỗi mẹo 1 đến 2 câu, có ví dụ", "Ảnh minh họa từng mẹo nếu được", "Kết: mẹo quan trọng nhất", "Mời lưu lại, gắn thẻ bạn bè"],
      vd: "6 cách giữ đồ linen luôn phẳng mà không cần ủi mỗi ngày.",
      loi: ["Mẹo không thử thật", "Quá dài, không chia ý"],
      do: ["Lưu", "Chia sẻ", "Người theo dõi mới"] },
    { id: "b_nguoc", loai: "bai", mt: "thu_hut", icon: "🔄", ten: "Quan điểm ngược số đông", kho: 2, kenh: ["fb", "zl"], mat: false, can: "Quan điểm riêng có lý lẽ",
      mo: "Bài nêu một ý kiến trái với điều nhiều người nghĩ, có lý do thuyết phục.",
      vi_sao: "Gây tranh luận nên bình luận nhiều, bài lan rộng; người đồng tình trở thành fan.",
      khi: "Khi anh/chị có góc nhìn riêng từ kinh nghiệm thật.",
      khung: ["Câu mở gây sốc nhẹ: “Đừng mua đồ giảm giá 70%”", "Lý do 1, 2, 3 có ví dụ thật", "Thừa nhận khi nào ý kiến số đông vẫn đúng", "Lời khuyên của mình", "Hỏi: “Bạn đồng ý hay phản đối?”"],
      vd: "Vì sao tôi khuyên khách mua ít đồ hơn nhưng đắt hơn.",
      loi: ["Ngược cho có, không có lý lẽ", "Xúc phạm người nghĩ khác"],
      do: ["Bình luận", "Chia sẻ"] },
    { id: "b_so_sanh", loai: "bai", mt: "thu_hut", icon: "🆚", ten: "So sánh A và B", kho: 1, kenh: ["fb", "ig", "zl"], mat: false, can: "Ảnh 2 lựa chọn, bảng so sánh",
      mo: "So sánh hai lựa chọn khách hay phân vân: chất liệu, kiểu dịch vụ, cách làm.",
      vi_sao: "Giúp khách quyết định nên được lưu lại; bình luận chọn phe.",
      khi: "Ngành có nhiều loại, nhiều cách làm.",
      khung: ["Tiêu đề: “Linen hay cotton cho mùa hè?”", "Tiêu chí 1, 2, 3, mỗi bên một dòng", "Kết luận: ai nên chọn gì", "Gợi ý sản phẩm hợp từng trường hợp", "Hỏi người đọc chọn bên nào"],
      vd: "Gội đầu dưỡng sinh và gội đầu thường: khác gì, nên chọn khi nào.",
      loi: ["Thiên vị lộ liễu", "Thiếu kết luận"],
      do: ["Lưu", "Bình luận"] },
    { id: "b_hau_truong", loai: "bai", mt: "thu_hut", icon: "📖", ten: "Chuyện nghề, chuyện hậu trường", kho: 1, kenh: ["fb", "zl", "ig"], mat: false, can: "Câu chuyện thật trong ngày, 1 ảnh thật",
      mo: "Kể một chuyện thật xảy ra ở cửa hàng: khách dễ thương, sự cố, khoảnh khắc đáng nhớ.",
      vi_sao: "Chuyện thật có cảm xúc được đọc hết, tạo cảm tình hơn bài quảng cáo.",
      khi: "Đều đặn mỗi tuần để kênh có hơi người.",
      khung: ["Câu mở vào thẳng tình huống", "Diễn biến có chi tiết cụ thể (giờ, lời nói)", "Cảm xúc của mình", "Bài học hoặc điều rút ra", "Câu hỏi mời kể chuyện của họ"],
      vd: "Hôm qua có chị khách đặt 1 váy để đi phỏng vấn, sáng nay nhắn: “Chị đậu rồi em ơi”.",
      loi: ["Kể lan man không có điểm nhấn", "Lộ thông tin riêng của khách"],
      do: ["Cảm xúc, bình luận", "Thời gian đọc"] },
    { id: "b_hoi", loai: "bai", mt: "thu_hut", icon: "🗳️", ten: "Câu hỏi, bình chọn", kho: 1, kenh: ["fb", "ig", "zl"], mat: false, can: "2 đến 4 ảnh để chọn",
      mo: "Bài ngắn đặt câu hỏi hoặc cho người đọc chọn: “Bạn chọn màu A hay B?”.",
      vi_sao: "Trả lời rất dễ nên bình luận nhiều, kéo tương tác cho các bài sau; đồng thời biết khách thích gì.",
      khi: "Khi kênh ít tương tác, trước khi ra mẫu mới.",
      khung: ["Câu hỏi ngắn, trả lời bằng 1 chữ hoặc 1 số", "Ảnh rõ các lựa chọn", "Lý do nhỏ để trả lời (quà, được chọn mẫu ra mắt)", "Trả lời lại từng bình luận"],
      vd: "Mẫu váy tháng sau nên ra màu nào: 1 be, 2 xanh rêu, 3 trắng kem?",
      loi: ["Câu hỏi khó, phải nghĩ nhiều", "Không trả lời bình luận"],
      do: ["Số bình luận", "Tiếp cận các bài sau"] },
    { id: "b_xu_huong", loai: "bai", mt: "thu_hut", icon: "📰", ten: "Tin, xu hướng ngành", kho: 2, kenh: ["fb", "zl"], mat: false, can: "Theo dõi tin ngành, nguồn đáng tin",
      mo: "Tóm tắt tin mới, xu hướng mùa này và ý nghĩa với khách.",
      vi_sao: "Người đọc muốn cập nhật; anh/chị thành người dẫn đường trong ngành.",
      khi: "Đầu mùa, có sự kiện, quy định mới.",
      khung: ["Tiêu đề có thời điểm: “Xu hướng màu đồ công sở hè 2027”", "3 điểm chính, mỗi điểm 1 đến 2 câu", "Ảnh hưởng tới khách thế nào", "Gợi ý cách áp dụng, sản phẩm hợp", "Hỏi ý kiến"],
      vd: "Hè này dân văn phòng chuộng tông màu đất: 3 cách phối không bị già.",
      loi: ["Dịch tin nước ngoài không hợp khách Việt", "Không ghi nguồn khi đưa số liệu"],
      do: ["Chia sẻ", "Lưu"] },
    // ---------------- BÀI VIẾT: niềm tin
    { id: "b_truoc_sau", loai: "bai", mt: "niem_tin", icon: "📸", ten: "Câu chuyện khách trước và sau", kho: 1, kenh: ["fb", "ig", "zl"], mat: false, can: "Ảnh trước, sau của khách (xin phép)",
      mo: "Kể hành trình của một khách: vấn đề trước đây, quá trình dùng, kết quả.",
      vi_sao: "Người đọc có cùng vấn đề nhìn thấy kết quả có thật nên tin và nhắn hỏi.",
      khi: "Mỗi khi có kết quả tốt, nhất là dịch vụ, làm đẹp, giáo dục.",
      khung: ["Tiêu đề nêu kết quả: “Từ ngại lên hình đến tự tin livestream”", "Khách là ai, gặp vấn đề gì", "Đã làm gì cùng nhau (ngắn)", "Kết quả cụ thể, ảnh trước và sau", "Lời khách nói, kêu gọi nhắn tin"],
      vd: "Chị Mai 42 tuổi: 3 tháng thay tủ đồ, đồng nghiệp hỏi “dạo này trẻ ra vậy”.",
      loi: ["Ảnh không xin phép", "Kết quả mập mờ, không có số"],
      do: ["Tin nhắn", "Bình luận hỏi giá"] },
    { id: "b_huong_dan", loai: "bai", mt: "niem_tin", icon: "🪜", ten: "Hướng dẫn từng bước", kho: 2, kenh: ["fb", "ig", "zl"], mat: false, can: "Ảnh từng bước",
      mo: "Bài dạy làm một việc từ đầu đến cuối: chọn size, chăm sóc, sử dụng sản phẩm.",
      vi_sao: "Cho đi kiến thức thật làm khách tin chuyên môn; bài được lưu dùng lâu dài.",
      khi: "Sản phẩm cần biết cách dùng, khách hay làm sai.",
      khung: ["Tiêu đề: “Cách chọn size váy online không bao giờ sai”", "Chuẩn bị gì", "Bước 1, 2, 3… mỗi bước kèm ảnh", "Lỗi hay gặp", "Cần hỗ trợ thì nhắn"],
      vd: "Cách đo 3 vòng tại nhà bằng dây thước, 2 phút.",
      loi: ["Bỏ bước, người mới không làm theo được", "Ảnh không khớp bước"],
      do: ["Lưu", "Tin nhắn nhờ hỗ trợ"] },
    { id: "b_hoi_dap", loai: "bai", mt: "niem_tin", icon: "🙋", ten: "Giải đáp thắc mắc", kho: 1, kenh: ["fb", "zl", "ig"], mat: false, can: "Câu hỏi thật từ tin nhắn",
      mo: "Gom 3 đến 5 câu khách hay hỏi và trả lời rõ ràng trong một bài.",
      vi_sao: "Gỡ băn khoăn trước khi mua, khách thấy shop minh bạch.",
      khi: "Khi tin nhắn hỏi cùng một câu nhiều lần.",
      khung: ["Tiêu đề: “5 câu hỏi khách hay hỏi trước khi đặt”", "Mỗi câu: hỏi, đáp ngắn", "Chính sách rõ ràng (đổi trả, bảo hành, giao hàng)", "Kêu gọi nhắn nếu còn thắc mắc"],
      vd: "Mua về không vừa thì sao? Giặt máy được không? Bao lâu nhận hàng?",
      loi: ["Trả lời mập mờ", "Chính sách không làm đúng"],
      do: ["Câu hỏi lặp lại giảm", "Đơn"] },
    { id: "b_nha_sang_lap", loai: "bai", mt: "niem_tin", icon: "❤️", ten: "Câu chuyện người sáng lập", kho: 2, kenh: ["fb", "zl", "ig"], mat: true, can: "Ảnh thật của chủ, câu chuyện thật",
      mo: "Chủ kể vì sao bắt đầu, khó khăn đã qua, điều mình tin tưởng khi làm sản phẩm.",
      vi_sao: "Khách mua người, mua giá trị. Câu chuyện thật tạo kết nối mà đối thủ không sao chép được.",
      khi: "Ghim đầu trang, dịp kỷ niệm, khi ra mắt thương hiệu.",
      khung: ["Mở bằng khoảnh khắc bước ngoặt", "Vì sao bắt đầu, vấn đề mình từng gặp", "Khó khăn và cách vượt qua", "Điều mình cam kết với khách", "Cảm ơn và mời đồng hành"],
      vd: "Tôi từng là dân văn phòng ghét mặc đồ công sở nóng bức, nên tự may chiếc váy linen đầu tiên.",
      loi: ["Kể khổ quá mức", "Nói về mình mà quên khách"],
      do: ["Cảm xúc, bình luận", "Người theo dõi"] },
    { id: "b_quy_trinh", loai: "bai", mt: "niem_tin", icon: "🔍", ten: "Quy trình, cam kết chất lượng", kho: 1, kenh: ["fb", "zl"], mat: false, can: "Ảnh các công đoạn",
      mo: "Bài trình bày quy trình làm sản phẩm hoặc dịch vụ, các bước kiểm tra, cam kết.",
      vi_sao: "Khách thấy sự chuyên nghiệp, hiểu vì sao giá như vậy.",
      khi: "Khách hay hỏi “sao đắt vậy”, ngành cần an toàn.",
      khung: ["Tiêu đề: “6 bước để một chiếc váy đến tay bạn”", "Từng bước kèm ảnh, có chi tiết khác biệt", "Bước kiểm tra chất lượng", "Cam kết (đổi trả, bảo hành)", "Kêu gọi"],
      vd: "Mỗi suất ăn đi qua 4 lần kiểm tra trước khi giao.",
      loi: ["Liệt kê khô khan", "Không nói điểm khác biệt"],
      do: ["Chia sẻ", "Tin nhắn"] },
    // ---------------- BÀI VIẾT: chốt đơn
    { id: "b_feedback", loai: "bai", mt: "chot", icon: "⭐", ten: "Feedback có bằng chứng", kho: 1, kenh: ["fb", "zl", "ig"], mat: false, can: "Ảnh chụp tin nhắn khen (che tên), ảnh khách dùng",
      mo: "Tổng hợp feedback thật của khách kèm ảnh chụp màn hình, ảnh khách dùng sản phẩm.",
      vi_sao: "Người đang phân vân cần thấy người khác đã mua và hài lòng.",
      khi: "Đều đặn mỗi tuần, đặc biệt khi chạy quảng cáo.",
      khung: ["Tiêu đề có con số: “Tuần này 47 chị em đã nhận váy”", "3 đến 5 feedback đa dạng (giao hàng, chất lượng, tư vấn)", "1 câu chuyện ngắn nổi bật", "Ưu đãi hoặc lời mời đặt", "Cách đặt"],
      vd: "Ảnh 6 tin nhắn khen + 3 ảnh khách mặc váy đi làm.",
      loi: ["Feedback giả, chữ viết giống nhau", "Không che thông tin khách"],
      do: ["Tin nhắn", "Đơn"] },
    { id: "b_tu_choi", loai: "bai", mt: "chot", icon: "🛡️", ten: "Gỡ lời từ chối", kho: 2, kenh: ["fb", "zl"], mat: false, can: "Danh sách lý do khách chần chừ",
      mo: "Bài trả lời thẳng một lý do khiến khách chưa mua: đắt, chưa tin, chưa cần, sợ không hợp.",
      vi_sao: "Mỗi bài gỡ một nút thắt cho nhóm khách đang đứng ngoài cửa.",
      khi: "Khi biết rõ khách hay chần chừ vì điều gì (xem chặng chân dung, tư vấn).",
      khung: ["Nói thẳng điều khách nghĩ: “Váy 590k có đắt không?”", "Đồng cảm, không cãi", "Giải thích giá trị, chia nhỏ chi phí, so sánh", "Bằng chứng (feedback, cam kết)", "Lời mời có rủi ro thấp (đổi trả, dùng thử)"],
      vd: "590k cho 1 chiếc váy mặc 3 năm, tính ra 540đ mỗi lần mặc.",
      loi: ["Giọng phòng thủ", "Không có bằng chứng"],
      do: ["Tin nhắn", "Tỷ lệ chốt"] },
    { id: "b_goi", loai: "bai", mt: "chot", icon: "📋", ten: "Giới thiệu gói, combo", kho: 1, kenh: ["fb", "zl", "ig"], mat: false, can: "Bảng giá, ảnh combo",
      mo: "Trình bày các gói, combo rõ ràng: mỗi gói hợp với ai, gồm gì, giá bao nhiêu.",
      vi_sao: "Khách dễ chọn khi có 2 đến 3 lựa chọn rõ ràng; tăng giá trị đơn.",
      khi: "Khi có nhiều sản phẩm, có bậc thang sản phẩm (chặng phễu sản phẩm).",
      khung: ["Tiêu đề hướng lợi ích", "Gói 1, 2, 3: hợp với ai, gồm gì, giá", "Gói khuyên dùng đánh dấu nổi bật", "Quà, ưu đãi khi chọn gói lớn", "Cách đặt"],
      vd: "Set 1 váy 590k · Set 2 váy 1.090k (tặng khăn) · Tủ đồ 5 món 2.390k.",
      loi: ["Quá nhiều gói", "Không nói gói nào hợp với ai"],
      do: ["Giá trị đơn trung bình", "Đơn"] },
    { id: "b_uu_dai", loai: "bai", mt: "chot", icon: "⏰", ten: "Ưu đãi có hạn", kho: 1, kenh: ["fb", "zl", "ig"], mat: false, can: "Ưu đãi thật, ảnh đẹp",
      mo: "Bài công bố chương trình ưu đãi có thời hạn hoặc số lượng.",
      vi_sao: "Tạo lý do mua ngay cho người đang cân nhắc.",
      khi: "Dịp lễ, ra mắt, cuối tháng, cần đẩy doanh số.",
      khung: ["Tiêu đề nêu ưu đãi và hạn", "Lợi ích chính của sản phẩm (nhắc lại)", "Điều kiện ngắn gọn", "Hạn chót, số suất", "Cách đặt, nút nhắn tin"],
      vd: "Chỉ 3 ngày: tặng túi vải canvas cho đơn từ 800k.",
      loi: ["Ưu đãi liên tục nên mất giá trị", "Điều kiện rườm rà"],
      do: ["Đơn trong thời gian ưu đãi"] },
    { id: "b_qua_0d", loai: "bai", mt: "chot", icon: "🎀", ten: "Mời nhận quà 0 đồng", kho: 1, kenh: ["fb", "zl", "ig"], mat: false, can: "Quà 0 đồng và leadpage (chặng Leadpage)",
      mo: "Bài mời nhận quà miễn phí (ebook, bảng phối đồ, tư vấn) để lấy thông tin liên hệ.",
      vi_sao: "Người chưa sẵn sàng mua vẫn để lại số điện thoại, mình chăm sóc và bán sau.",
      khi: "Khi đã có leadpage hoặc biểu mẫu nhận quà.",
      khung: ["Tiêu đề: tên quà và lợi ích", "Quà giải quyết vấn đề gì", "Bên trong có gì (3 ý)", "Cách nhận: bình luận hoặc bấm link", "Số lượng hoặc thời hạn"],
      vd: "Tặng bảng “30 cách phối đồ công sở từ 10 món”, bình luận “MUỐN” để nhận.",
      loi: ["Quà không liên quan sản phẩm", "Bắt điền quá nhiều thông tin"],
      do: ["Số người để lại thông tin", "Tỷ lệ thành khách mua"] },
    { id: "b_minigame", loai: "bai", mt: "thu_hut", icon: "🎲", ten: "Mini game, tặng quà", kho: 1, kenh: ["fb", "ig", "zl"], mat: false, can: "Quà nhỏ, thể lệ rõ ràng",
      mo: "Bài tổ chức trò chơi nhỏ: đoán giá, chia sẻ ảnh, gắn thẻ bạn bè để nhận quà.",
      vi_sao: "Kéo tương tác và người mới rất nhanh; quà là sản phẩm của mình nên người thắng thành khách dùng thử.",
      khi: "Kênh mới, kỷ niệm, ra mắt sản phẩm.",
      khung: ["Tiêu đề nêu quà", "Thể lệ 2 đến 3 bước", "Thời hạn, cách chọn người thắng", "Công bố kết quả công khai"],
      vd: "Đoán đúng giá chiếc váy mới, 3 người gần nhất được tặng.",
      loi: ["Thể lệ phức tạp", "Trao quà không minh bạch", "Vi phạm quy định nền tảng (bắt chia sẻ)"],
      do: ["Tương tác", "Người theo dõi mới"] }
  ];
  var KHO_ID = {}; KHO.forEach(function (d) { KHO_ID[d.id] = d; });
  var TL = { "60-30-10": [60, 30, 10, "mới xây kênh"], "50-30-20": [50, 30, 20, "đã có người theo dõi"], "40-30-30": [40, 30, 30, "cần ra đơn nhiều"] };

  var H = null, UI = { loai: "video", mt: "", kenh: "", khongMat: false, mo: "", dang: "", cuon: 0 };
  function gan(h) { H = h; }
  function esc(s) { return H.esc(s); }
  function bo() { return H.X("c5_nd") || {}; }
  function luu(fn) { var b = JSON.parse(JSON.stringify(bo())); fn(b); H.datX("c5_nd", b); }
  function chon() { return (bo().chon || []).filter(function (id) { return KHO_ID[id]; }); }
  function dangHut() { return ((H.X("c5_dt") || {}).dang_hut || []).filter(function (id) { return KHO_ID[id]; }); }
  function goiY() { return ((bo().gy || {}).ds || []).filter(function (x) { return KHO_ID[x.id]; }); }
  function chipMT(mt, ngan) { var m = MT[mt]; return m ? '<span class="nd-mt ' + m.mau + '">' + esc(ngan ? m.ngan : m.ten) + "</span>" : ""; }
  function sao(k) { return '<span class="nd-kho" title="Độ khó">' + "●●●".slice(0, k) + '<i>' + "●●●".slice(k) + "</i> " + KHO_TEN[k] + "</span>"; }
  function loaiTen(d) { return d.loai === "video" ? "video" : "bài viết"; }

  // ------------------------------------------------------------------ phần 3: kho dạng nội dung
  function locDS() {
    return KHO.filter(function (d) { return d.loai === UI.loai && (!UI.mt || d.mt === UI.mt) && (!UI.kenh || d.kenh.indexOf(UI.kenh) >= 0) && (!UI.khongMat || !d.mat); });
  }
  function veKho(sua) {
    var dis = sua ? "" : " disabled", ch = chon(), hut = dangHut(), gy = goiY(), gyId = gy.map(function (x) { return x.id; }), b = bo();
    var h = '<div class="the nd-kho-the" id="nd-kho"><h3>3. Kho dạng nội dung: làm bài gì, quay video gì?</h3>' +
      '<p class="goi-y">Bấm vào từng dạng để xem công thức, ví dụ và để AI viết mẫu cho đúng doanh nghiệp của anh/chị. Chọn 3 đến 8 dạng làm đều mỗi tuần, phần 5 sẽ xếp thành lịch đăng.</p>' +
      '<div class="nd-pheu">' + ["thu_hut", "niem_tin", "chot"].map(function (k, i) { return '<div class="nd-pheu-o ' + MT[k].mau + '"><b>' + (i + 1) + ". " + esc(MT[k].ten) + "</b><small>" + esc(MT[k].y) + "</small></div>"; }).join('<span class="nd-mui">→</span>') + "</div>";
    // gợi ý của AI
    h += '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="nd-goi-y"' + dis + ">✨ " + (gy.length ? "AI gợi ý lại" : "AI gợi ý 6 dạng hợp với tôi") + "</button>" +
      (UI.dang === "goi-y" ? '<span class="dang-cho">AI đang đọc hồ sơ để chọn…</span>' : '<input class="kh-yc nd-yc" id="nd-gy-yc" placeholder="Muốn lưu ý gì? Ví dụ: tôi không muốn lộ mặt, chỉ có 1 tiếng mỗi ngày"' + dis + ">") + "</div>";
    if (gy.length) h += '<div class="nd-gy"><div class="nd-gy-dau"><b>⭐ AI gợi ý cho anh/chị</b>' + (sua && gy.some(function (x) { return ch.indexOf(x.id) < 0; }) ? '<button class="ai-nho" data-c45="nd-chon-gy">Chọn cả ' + gy.length + " dạng</button>" : "") + "</div>" +
      ((b.gy || {}).loi_khuyen ? '<p class="goi-y" style="margin:0 0 6px">' + esc(b.gy.loi_khuyen) + "</p>" : "") +
      '<div class="nd-gy-ds">' + gy.map(function (x) { var d = KHO_ID[x.id]; return '<button class="nd-gy-o" data-c45="nd-mo:' + d.id + '"><span>' + d.icon + "</span><div><b>" + esc(d.ten) + " " + chipMT(d.mt, 1) + '</b><small>' + esc(loaiTen(d)) + " · " + esc(x.ly_do || "") + "</small></div>" + (ch.indexOf(d.id) >= 0 ? '<i class="nd-ok">✓</i>' : "") + "</button>"; }).join("") + "</div></div>";
    // đã chọn
    h += '<div class="nd-da"><b>Đã chọn ' + ch.length + " dạng</b>" + (ch.length ? ch.map(function (id) { var d = KHO_ID[id]; return '<button class="nd-da-o" data-c45="nd-mo:' + id + '">' + d.icon + " " + esc(d.ten) + "</button>"; }).join("") : '<span class="goi-y" style="margin:0">Chưa chọn dạng nào. Nên chọn ít nhất 3: có đủ thu hút, niềm tin và chốt đơn.</span>') + "</div>";
    // bộ lọc
    var dem = function (l) { return KHO.filter(function (d) { return d.loai === l; }).length; };
    h += '<div class="nd-loc"><div class="nd-tab">' + [["video", "🎬 Video", dem("video")], ["bai", "✍️ Bài viết", dem("bai")]].map(function (t) { return '<button data-c45="nd-loai:' + t[0] + '" aria-pressed="' + (UI.loai === t[0]) + '">' + t[1] + " <small>" + t[2] + "</small></button>"; }).join("") + "</div>" +
      '<div class="nd-chips">' + [["", "Tất cả mục tiêu"], ["thu_hut", "Thu hút view"], ["niem_tin", "Tạo niềm tin"], ["chot", "Chốt đơn"]].map(function (t) { return '<button class="nd-chip ' + (t[0] ? MT[t[0]].mau : "") + '" data-c45="nd-mt:' + t[0] + '" aria-pressed="' + (UI.mt === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</div>" +
      '<div class="nd-chips">' + [["", "Mọi kênh"]].concat(Object.keys(KENH).map(function (k) { return [k, KENH[k]]; })).map(function (t) { return '<button class="nd-chip" data-c45="nd-kenh:' + t[0] + '" aria-pressed="' + (UI.kenh === t[0]) + '">' + t[1] + "</button>"; }).join("") +
      '<button class="nd-chip" data-c45="nd-mat" aria-pressed="' + UI.khongMat + '">🙈 Không muốn lộ mặt</button></div></div>';
    var ds = locDS();
    h += '<div class="nd-luoi">' + (ds.length ? ds.map(function (d) {
      var co = ch.indexOf(d.id) >= 0;
      return '<button class="nd-o' + (co ? " chon" : "") + '" data-c45="nd-mo:' + d.id + '"><div class="nd-o-dau"><span class="nd-ic">' + d.icon + "</span>" + chipMT(d.mt, 1) +
        (hut.indexOf(d.id) >= 0 ? '<span class="nd-tag hut" title="Đối thủ trong ngành đang hút view với dạng này">🔥 Đối thủ đang hút</span>' : "") + (gyId.indexOf(d.id) >= 0 ? '<span class="nd-tag gy">⭐ Hợp với bạn</span>' : "") + (co ? '<i class="nd-ok">✓</i>' : "") + "</div>" +
        "<b>" + esc(d.ten) + "</b><small>" + esc(d.mo) + '</small><div class="nd-o-chan">' + sao(d.kho) + "<span>" + d.kenh.map(function (k) { return KENH[k]; }).join(", ") + "</span>" + (d.mat ? "" : "<span>🙈 Không cần lộ mặt</span>") + "</div>" +
        ((bo().ap || {})[d.id] ? '<span class="nd-tag ap">✨ AI đã viết mẫu</span>' : "") + "</button>";
    }).join("") : '<p class="goi-y">Không có dạng nào hợp bộ lọc. Bỏ bớt bộ lọc để xem thêm.</p>') + "</div>";
    return h + "</div>";
  }

  // ------------------------------------------------------------------ ngăn chi tiết (bên phải màn hình)
  function veNgan(sua) {
    var d = KHO_ID[UI.mo]; if (!d) return "";
    var dis = sua ? "" : " disabled", co = chon().indexOf(d.id) >= 0, ap = (bo().ap || {})[d.id];
    var h = '<div class="nd-ngan-nen" data-nd="nd-dong"></div><aside class="nd-ngan" role="dialog" aria-label="' + esc(d.ten) + '"><div class="nd-ngan-dau"><span class="nd-ic lon">' + d.icon + "</span><div><small>" + (d.loai === "video" ? "🎬 Video" : "✍️ Bài viết") + "</small><h3>" + esc(d.ten) + "</h3>" +
      '<div class="nd-ngan-chip">' + chipMT(d.mt) + sao(d.kho) + (dangHut().indexOf(d.id) >= 0 ? '<span class="nd-tag hut">🔥 Đối thủ đang hút</span>' : "") + "</div></div>" +
      '<button class="ca-btn nho x" data-nd="nd-dong" title="Đóng (Esc)">×</button></div><div class="nd-ngan-cuon" id="nd-ngan-cuon">';
    h += '<div class="nd-hanh"><button class="ca-btn ' + (co ? "xanh" : "chinh") + '" data-nd="nd-chon:' + d.id + '"' + dis + ">" + (co ? "✓ Đã chọn dạng này (bấm để bỏ)" : "＋ Chọn dạng này để làm") + "</button></div>";
    h += '<div class="nd-muc"><h4>Là gì</h4><p>' + esc(d.mo) + "</p><h4>Vì sao hút</h4><p>" + esc(d.vi_sao) + "</p><h4>Khi nào nên dùng</h4><p>" + esc(d.khi) + "</p></div>";
    h += '<div class="nd-muc"><h4>' + (d.loai === "video" ? "🎬 Công thức video" : "✍️ Công thức bài viết") + '</h4><ol class="nd-khung">' + d.khung.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" +
      '<h4>Ví dụ</h4><p class="nd-vd">' + esc(d.vd) + "</p></div>";
    h += '<div class="nd-muc nd-hai"><div><h4>⚠️ Lỗi hay gặp</h4><ul>' + d.loi.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div><div><h4>📊 Đăng xong xem số nào</h4><ul>" + d.do.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div></div>" +
      '<p class="goi-y">🧰 Cần chuẩn bị: ' + esc(d.can) + " · Hợp kênh: " + esc(d.kenh.map(function (k) { return KENH[k]; }).join(", ")) + "</p>";
    // AI áp vào doanh nghiệp
    h += '<div class="nd-ai"><h4>✨ Áp vào doanh nghiệp của tôi</h4><p class="goi-y">AI đọc sản phẩm, khách hàng, giọng văn của anh/chị rồi viết 5 ' + (d.loai === "video" ? "hook" : "tiêu đề") + " và 1 " + (d.loai === "video" ? "kịch bản quay theo từng cảnh" : "bài viết hoàn chỉnh") + " theo đúng dạng này.</p>" +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-nd="nd-ap:' + d.id + '"' + dis + ">✨ " + (ap ? "Viết lại" : "AI viết mẫu cho tôi") + "</button>" +
      (UI.dang === "ap:" + d.id ? '<span class="dang-cho">AI đang viết, khoảng 1 phút…</span>' : '<input class="kh-yc nd-yc" id="nd-ap-yc" placeholder="Lưu ý thêm, ví dụ: cho sản phẩm váy linen, giọng vui"' + dis + ">") + "</div>";
    if (ap) h += veAp(d, ap);
    h += "</div>";
    if (!H.admin()) h += '<div class="hanh-dong" style="margin-top:10px"><button class="ca-btn vien" data-nd="nd-hoi:' + d.id + '">💬 Hỏi trợ lý thêm về dạng này</button></div>';
    return h + "</div></aside>";
  }
  function chep(t) { return ' <button class="ai-nho" data-chep="' + esc(t) + '">Chép</button>'; }
  function veAp(d, a) {
    var h = '<div class="nd-ap">' + (a.tuyen || a.tep ? '<p class="goi-y">' + (a.tuyen ? "Tuyến: <b>" + esc(a.tuyen) + "</b>" : "") + (a.tep ? " · Tệp khách: <b>" + esc(a.tep) + "</b>" : "") + "</p>" : "");
    if ((a.y || []).length) h += "<h5>" + (d.loai === "video" ? "5 hook 3 giây đầu" : "5 tiêu đề, câu mở bài") + '</h5><ol class="nd-y">' + a.y.map(function (x) { var t = typeof x === "string" ? x : x.t; return "<li>" + esc(t) + (x.goc ? " <small>" + esc(x.goc) + "</small>" : "") + chep(t) + "</li>"; }).join("") + "</ol>";
    var k = a.kich_ban;
    if (k && (k.canh || []).length) {
      var chu = (k.canh || []).map(function (c) { return "[" + (c.giay || "") + "] " + (c.hinh || "") + (c.loi ? "\nLời: " + c.loi : "") + (c.chu ? "\nChữ: " + c.chu : ""); }).join("\n\n");
      h += "<h5>🎬 Kịch bản: " + esc(k.ten || "") + (k.do_dai ? " <small>(" + esc(k.do_dai) + ")</small>" : "") + chep((k.ten || "") + "\n\n" + chu + (k.cta ? "\n\nKêu gọi: " + k.cta : "") + (k.caption ? "\n\nCaption: " + k.caption : "")) + "</h5>" +
        '<div class="tb-cuon"><table class="ct nd-canh"><thead><tr><td>Giây</td><td>Hình ảnh</td><td>Lời nói</td><td>Chữ trên màn hình</td></tr></thead><tbody>' + k.canh.map(function (c) { return "<tr><td><b>" + esc(c.giay || "") + "</b></td><td>" + esc(c.hinh || "") + "</td><td>" + esc(c.loi || "") + "</td><td>" + esc(c.chu || "") + "</td></tr>"; }).join("") + "</tbody></table></div>" +
        (k.cta ? "<p><b>Kêu gọi:</b> " + esc(k.cta) + "</p>" : "") + (k.caption ? '<p><b>Caption:</b> ' + esc(k.caption).replace(/\n/g, "<br>") + chep(k.caption) + "</p>" : "");
    }
    var bv = a.bai;
    if (bv && bv.noi_dung) {
      var full = (bv.tieu_de ? bv.tieu_de + "\n\n" : "") + bv.noi_dung + (bv.cta ? "\n\n" + bv.cta : "") + ((bv.hashtag || []).length ? "\n\n" + bv.hashtag.join(" ") : "");
      h += "<h5>✍️ Bài viết mẫu" + chep(full) + '</h5><div class="nd-bai">' + (bv.tieu_de ? "<b>" + esc(bv.tieu_de) + "</b><br><br>" : "") + esc(bv.noi_dung).replace(/\n/g, "<br>") + (bv.cta ? "<br><br><b>" + esc(bv.cta) + "</b>" : "") + ((bv.hashtag || []).length ? '<br><br><span class="nd-hash">' + esc(bv.hashtag.join(" ")) + "</span>" : "") + "</div>";
      if (a.anh) h += "<p><b>🖼 Ảnh đi kèm:</b> " + esc(a.anh) + "</p>";
    }
    if ((a.chuan_bi || []).length) h += "<h5>🧰 Cần chuẩn bị</h5><ul>" + a.chuan_bi.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if ((a.meo || []).length) h += "<h5>💡 Mẹo để hút hơn</h5><ul>" + a.meo.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if ((a.do || []).length) h += "<h5>📊 Đo sau khi đăng</h5><ul>" + a.do.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    return h + "</div>";
  }

  // ------------------------------------------------------------------ phần 5: kế hoạch nội dung 4 tuần
  function soTuan() {
    var r = H.pheu(), vMd = r && !r.thieu ? Math.max(1, Math.ceil(r.video_thang / 4.3)) : 5;
    var vt = +H.F("c5.nd_vt") || vMd, bt = +H.F("c5.nd_bt") || 3, tl = TL[H.F("c5.nd_tl")] ? H.F("c5.nd_tl") : "60-30-10";
    return { vt: Math.min(vt, 40), bt: Math.min(bt, 30), vMd: vMd, tl: tl, tu_pheu: !!(r && !r.thieu) };
  }
  function veKeHoach(sua) {
    var dis = sua ? "" : " disabled", ch = chon(), kh = H.X("c5_kh"), s = soTuan();
    var h = '<div class="the nd-kh-the" id="nd-kh"><h3>5. Kế hoạch nội dung 4 tuần</h3><p class="goi-y">AI ghép các dạng đã chọn ở phần 3 với tuyến nội dung, kênh và số lượng từ phễu ở phần 4, rồi xếp thành lịch đăng từng ngày. Anh/chị chỉnh số rồi bấm lập.</p>' +
      '<div class="o-nhap nd-kh-so"><div><label>Số video mỗi tuần</label><input type="number" min="0" max="40" data-f="c5.nd_vt" value="' + esc(H.F("c5.nd_vt")) + '" placeholder="' + s.vMd + '"' + dis + '><p class="goi-y">' + (s.tu_pheu ? "Phễu 0 đồng ở phần 4 tính ra khoảng " + s.vMd + " video mỗi tuần." : "Làm xong phễu ở phần 4 thì máy tự điền.") + "</p></div>" +
      '<div><label>Số bài viết mỗi tuần</label><input type="number" min="0" max="30" data-f="c5.nd_bt" value="' + esc(H.F("c5.nd_bt")) + '" placeholder="3"' + dis + '><p class="goi-y">Bài viết cho Facebook, Zalo, Instagram.</p></div>' +
      '<div><label>Tỷ lệ thu hút · niềm tin · chốt</label><select data-f="c5.nd_tl"' + dis + ">" + Object.keys(TL).map(function (k) { return '<option value="' + k + '"' + (s.tl === k ? " selected" : "") + ">" + k.replace(/-/g, " · ") + " % (" + TL[k][3] + ")" + "</option>"; }).join("") + "</select></div></div>";
    h += '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="nd-kh"' + (sua && ch.length ? "" : " disabled") + ">✨ " + (kh ? "Lập lại kế hoạch" : "AI lập kế hoạch 4 tuần") + "</button>" +
      (UI.dang === "kh" ? '<span class="dang-cho">AI đang xếp lịch, khoảng 1 đến 2 phút…</span>' : ch.length ? '<input class="kh-yc nd-yc" id="nd-kh-yc" placeholder="Muốn chỉnh gì? Ví dụ: tuần 3 có sale 12.12, chủ nhật nghỉ"' + dis + ">" : '<span class="goi-y" style="margin:0">Chọn ít nhất 1 dạng ở phần 3 trước.</span>') + "</div>";
    if (kh && (kh.tuan || []).length) {
      var tong = { thu_hut: 0, niem_tin: 0, chot: 0 }, n = 0;
      kh.tuan.forEach(function (t) { (t.muc || []).forEach(function (m) { tong[m.muc_tieu] = (tong[m.muc_tieu] || 0) + 1; n++; }); });
      h += '<div class="nd-kh-tong"><span>📅 ' + n + " mục trong 4 tuần</span>" + ["thu_hut", "niem_tin", "chot"].map(function (k) { return '<span class="nd-mt ' + MT[k].mau + '">' + esc(MT[k].ngan) + " " + (n ? Math.round(tong[k] * 100 / n) : 0) + "%</span>"; }).join("") +
        '<span class="nd-sp"></span><button class="ai-nho" data-c45="nd-kh-chep">📋 Chép bảng</button><button class="ai-nho" data-c45="nd-kh-csv">⬇ Tải CSV</button></div>';
      if (kh.ghi_chu) h += '<p class="goi-y">' + esc(kh.ghi_chu) + "</p>";
      h += '<div class="nd-tuan">' + kh.tuan.map(function (t, i) {
        return '<div class="nd-tuan-o"><div class="nd-tuan-dau"><b>Tuần ' + (t.tuan || i + 1) + "</b><span>" + esc(t.chu_de || "") + '</span></div><div class="tb-cuon"><table class="ct nd-kh-bang"><tbody>' + (t.muc || []).map(function (m) {
          var d = KHO_ID[m.dang];
          return "<tr><td class=\"nd-thu\"><b>" + esc(m.thu || "") + "</b></td><td>" + chipMT(m.muc_tieu, 1) + '</td><td class="nd-kh-t"><b>' + esc(m.t || "") + "</b><small>" + (m.loai === "bai" ? "✍️ " : "🎬 ") + esc(d ? d.ten : m.dang || "") + (m.tuyen ? " · " + esc(m.tuyen) : "") + "</small></td><td class=\"nd-kenh\">" + esc(m.kenh || "") + "</td>" +
            (d ? '<td><button class="ai-nho" data-c45="nd-mo:' + d.id + '" title="Xem công thức dạng này">Cách làm</button></td>' : "<td></td>") + "</tr>";
        }).join("") + "</tbody></table></div></div>";
      }).join("") + "</div>";
    }
    return h + "</div>";
  }
  function bangKH(sep) {
    var kh = H.X("c5_kh") || {}, q = function (v) { v = String(v == null ? "" : v); return sep === "," && /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v.replace(/\t|\n/g, " "); };
    var rows = [["Tuần", "Chủ đề tuần", "Thứ", "Kênh", "Loại", "Dạng", "Tuyến", "Mục tiêu", "Tiêu đề, hook"]];
    (kh.tuan || []).forEach(function (t, i) { (t.muc || []).forEach(function (m) { var d = KHO_ID[m.dang]; rows.push([t.tuan || i + 1, t.chu_de || "", m.thu || "", m.kenh || "", m.loai === "bai" ? "Bài viết" : "Video", d ? d.ten : m.dang || "", m.tuyen || "", (MT[m.muc_tieu] || {}).ten || "", m.t || ""]); }); });
    return rows.map(function (r) { return r.map(q).join(sep); }).join("\n");
  }

  // ------------------------------------------------------------------ việc khi bấm
  function moTa(d) {
    return "MÃ: " + d.id + "\nLOẠI: " + (d.loai === "video" ? "video" : "bài viết") + "\nTÊN: " + d.ten + "\nMỤC TIÊU: " + MT[d.mt].ten + "\nLÀ GÌ: " + d.mo + "\nVÌ SAO HÚT: " + d.vi_sao +
      "\nCÔNG THỨC:\n" + d.khung.map(function (x, i) { return (i + 1) + ". " + x; }).join("\n") + "\nVÍ DỤ (ngành khác, chỉ để hiểu dạng): " + d.vd + "\nLỖI CẦN TRÁNH: " + d.loi.join("; ");
  }
  function dsMa() { return "DANH SÁCH DẠNG NỘI DUNG (mã: tên, loại):\n" + KHO.map(function (d) { return d.id + ": " + d.ten + " (" + loaiTen(d) + ")"; }).join("\n"); }
  function yc(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function veLai() { H.veBai(); }
  function hoiAI(dang, kieu, du, cau, xong) {
    UI.dang = dang; veLai();
    H.hoi(kieu, du, cau).then(function (j) {
      UI.dang = "";
      if (!j || !j.ok || !j.ket_qua) { H.toast((j && j.error) || "AI chưa làm được, thử lại.", true); veLai(); return; }
      xong(j.ket_qua); veLai();
    }, function () { UI.dang = ""; H.toast("Mất kết nối.", true); veLai(); });
  }
  function viec(v) {
    if (!/^nd-/.test(v || "")) return false;
    var p = v.split(":"), ten = p[0], gt = p.slice(1).join(":");
    if (ten === "nd-loai") { UI.loai = gt === "bai" ? "bai" : "video"; veLai(); return true; }
    if (ten === "nd-mt") { UI.mt = MT[gt] ? gt : ""; veLai(); return true; }
    if (ten === "nd-kenh") { UI.kenh = KENH[gt] ? gt : ""; veLai(); return true; }
    if (ten === "nd-mat") { UI.khongMat = !UI.khongMat; veLai(); return true; }
    if (ten === "nd-mo") { if (KHO_ID[gt]) { UI.mo = gt; UI.cuon = 0; } veNganLai(); return true; }
    if (ten === "nd-dong") { UI.mo = ""; veNganLai(); return true; }
    if (!H.sua()) { H.toast("Chặng này chưa mở để làm.", true); return true; }
    if (ten === "nd-chon") {
      var co = chon().indexOf(gt) >= 0;
      luu(function (b) { b.chon = (b.chon || []).filter(function (x) { return x !== gt; }); if (!co) b.chon.push(gt); });
      H.toast(co ? "Đã bỏ chọn." : "Đã chọn. Phần 5 sẽ xếp dạng này vào lịch đăng."); veLai(); return true;
    }
    if (ten === "nd-chon-gy") {
      luu(function (b) { b.chon = b.chon || []; goiY().forEach(function (x) { if (b.chon.indexOf(x.id) < 0) b.chon.push(x.id); }); });
      H.toast("Đã chọn các dạng AI gợi ý."); veLai(); return true;
    }
    if (ten === "nd-ap") {
      var d = KHO_ID[gt]; if (!d) return true;
      hoiAI("ap:" + gt, "nd_ap", moTa(d), yc("nd-ap-yc"), function (k) { k.luc = new Date().toISOString(); luu(function (b) { b.ap = b.ap || {}; b.ap[gt] = k; }); H.toast("AI đã viết xong mẫu cho dạng " + d.ten + "."); });
      return true;
    }
    if (ten === "nd-goi-y") {
      var du = KHO.map(function (d) { return d.id + " | " + d.ten + " | " + loaiTen(d) + " | " + MT[d.mt].ten + " | " + KHO_TEN[d.kho] + " | " + (d.mat ? "cần lộ mặt" : "không cần lộ mặt") + ", " + d.can; }).join("\n");
      var hut = dangHut(); if (hut.length) du += "\nĐỐI THỦ ĐANG HÚT VỚI CÁC DẠNG: " + hut.join(", ");
      hoiAI("goi-y", "nd_goi_y", du, yc("nd-gy-yc"), function (k) { k.ds = (k.ds || []).filter(function (x) { return KHO_ID[x.id]; }); k.luc = new Date().toISOString(); luu(function (b) { b.gy = k; }); H.toast("AI đã gợi ý " + k.ds.length + " dạng, có dấu ⭐ trong kho."); });
      return true;
    }
    if (ten === "nd-kh") {
      var s = soTuan(), tl = TL[s.tl], kn = H.X("c5_kenh") || {};
      var du2 = "DẠNG ĐÃ CHỌN (mã | tên | loại | mục tiêu):\n" + chon().map(function (id) { var d = KHO_ID[id]; return id + " | " + d.ten + " | " + (d.loai === "video" ? "video" : "bai") + " | " + d.mt; }).join("\n") +
        "\nSỐ VIDEO MỖI TUẦN: " + s.vt + "\nSỐ BÀI VIẾT MỖI TUẦN: " + s.bt + "\nTỶ LỆ MỤC TIÊU: thu hút " + tl[0] + "%, niềm tin " + tl[1] + "%, chốt " + tl[2] + "%" +
        "\nKÊNH: " + ((kn.kenh || []).map(function (k) { return k.ten + " (" + k.vai_tro + (k.tan_suat ? ", " + k.tan_suat : "") + ")"; }).join("; ") || "chưa chọn, dùng Facebook và TikTok") +
        "\nTUYẾN NỘI DUNG: " + ((kn.tuyen || []).map(function (t) { return t.ten; }).join("; ") || "chưa có, tự đặt theo tệp khách");
      hoiAI("kh", "nd_ke_hoach", du2, yc("nd-kh-yc"), function (k) { k.luc = new Date().toISOString(); H.datX("c5_kh", k); H.toast("Đã có kế hoạch nội dung 4 tuần."); });
      return true;
    }
    if (ten === "nd-kh-chep") { var t = bangKH("\t"); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { H.toast("Đã chép bảng. Dán vào Google Sheets hoặc Excel."); }, function () { H.toast("Trình duyệt chưa cho chép, hãy dùng nút Tải CSV.", true); }); return true; }
    if (ten === "nd-kh-csv") { var blob = new Blob(["\ufeff" + bangKH(",")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "ke-hoach-noi-dung-4-tuan.csv"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); return true; }
    if (ten === "nd-hoi") { var dd = KHO_ID[gt]; if (dd) { UI.mo = ""; veNganLai(); H.hoiTroLy("Gợi ý thêm cho em dạng nội dung \"" + dd.ten + "\" (" + loaiTen(dd) + "): 10 ý tưởng cụ thể cho sản phẩm của em, và cách làm sao cho hút view, ra đơn."); } return true; }
    return true;
  }
  // ngăn chi tiết nằm ngoài khung bài nên tự nghe bấm, tự vẽ
  var goc = null;
  function veNganLai() {
    if (!goc) {
      goc = document.createElement("div"); goc.id = "nd-ngan-goc"; document.body.appendChild(goc);
      goc.addEventListener("click", function (e) {
        var b = e.target.closest("[data-nd],[data-chep]"); if (!b) return;
        if (b.dataset.chep != null) { (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.chep) : Promise.reject()).then(function () { H.toast("Đã chép."); }, function () { H.toast("Trình duyệt chặn chép, bôi đen để chép tay.", true); }); return; }
        viec(b.dataset.nd);
      });
      goc.addEventListener("scroll", function (e) { if (e.target.id === "nd-ngan-cuon") UI.cuon = e.target.scrollTop; }, true);
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && UI.mo) { UI.mo = ""; veNganLai(); } });
    }
    var giu = UI.cuon;
    goc.innerHTML = UI.mo && H.dangO() ? veNgan(H.sua()) : "";
    document.documentElement.classList.toggle("nd-mo-ngan", !!goc.innerHTML);
    var c = document.getElementById("nd-ngan-cuon"); if (c) c.scrollTop = giu;
  }
  function sauVe() { veNganLai(); }

  // ------------------------------------------------------------------ cho hồ sơ AI, phần xong, xuất file
  function tomTat() {
    var ch = chon(), kh = H.X("c5_kh"), ra = [];
    if (ch.length) ra.push("DẠNG NỘI DUNG ĐÃ CHỌN (chặng 7): " + ch.map(function (id) { var d = KHO_ID[id]; return d.ten + " (" + loaiTen(d) + ", " + MT[d.mt].ngan.toLowerCase() + ")"; }).join("; "));
    if (kh && (kh.tuan || []).length) ra.push("KẾ HOẠCH NỘI DUNG 4 TUẦN (chặng 7): " + kh.tuan.map(function (t, i) { return "Tuần " + (t.tuan || i + 1) + " " + (t.chu_de || "") + ": " + (t.muc || []).slice(0, 4).map(function (m) { return m.t; }).join(" | "); }).join("\n"));
    return ra.join("\n");
  }
  function md() {
    var ch = chon(), kh = H.X("c5_kh"), ap = bo().ap || {}, s = "";
    if (ch.length) s += "\n\n## Dạng nội dung đã chọn\n\n" + ch.map(function (id) { var d = KHO_ID[id]; return "- " + d.ten + " (" + loaiTen(d) + ", " + MT[d.mt].ten + ")"; }).join("\n");
    Object.keys(ap).forEach(function (id) { var d = KHO_ID[id], a = ap[id]; if (!d) return; s += "\n\n### Mẫu AI viết: " + d.ten + "\n\n" + (a.y || []).map(function (x) { return "- " + (x.t || x); }).join("\n");
      if (a.bai && a.bai.noi_dung) s += "\n\n" + (a.bai.tieu_de ? "**" + a.bai.tieu_de + "**\n\n" : "") + a.bai.noi_dung;
      if (a.kich_ban && (a.kich_ban.canh || []).length) s += "\n\n" + a.kich_ban.canh.map(function (c) { return "- [" + (c.giay || "") + "] " + (c.hinh || "") + (c.loi ? " | Lời: " + c.loi : "") + (c.chu ? " | Chữ: " + c.chu : ""); }).join("\n"); });
    if (kh && (kh.tuan || []).length) s += "\n\n## Kế hoạch nội dung 4 tuần\n" + kh.tuan.map(function (t, i) { return "\n### Tuần " + (t.tuan || i + 1) + ": " + (t.chu_de || "") + "\n\n" + (t.muc || []).map(function (m) { var d = KHO_ID[m.dang]; return "- " + (m.thu || "") + " · " + (m.kenh || "") + " · " + (d ? d.ten : "") + ": " + m.t; }).join("\n"); }).join("\n");
    return s;
  }
  function tenDang(id) { return KHO_ID[id] ? KHO_ID[id].ten : ""; }
  window.CoachND = { KHO: KHO, MT: MT, gan: gan, veKho: veKho, veKeHoach: veKeHoach, viec: viec, sauVe: sauVe, dsMa: dsMa, tomTat: tomTat, md: md, chon: chon, tenDang: tenDang,
    xongKho: function () { return chon().length >= 3; }, xongKH: function () { var k = H.X("c5_kh"); return !!(k && (k.tuan || []).length); } };
})();
