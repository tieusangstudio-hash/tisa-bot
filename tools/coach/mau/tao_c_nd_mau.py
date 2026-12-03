#!/usr/bin/env python3
"""V4.07: thêm phần Kho dạng nội dung và Kế hoạch nội dung 4 tuần (chặng 7) vào bản HOÀN CHỈNH của 3 học viên mẫu.
Viết tay theo đúng hồ sơ từng mẫu (Mộc An, Thời Trang Linen, Spa Hồng Ngọc), không gọi AI.
    python tools/coach/mau/tao_c_nd_mau.py"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "..", "src", "hoc-vien-mau.json")


def y(*ds):
    return [{"t": t, "goc": g} for t, g in ds]


def kh(chu_de, ghi_chu, tuan):
    """tuan: 4 danh sách mục (thu, kenh, loai, dang, tuyen, muc_tieu, t)"""
    return {"tuan": [{"tuan": i + 1, "chu_de": chu_de[i], "muc": [dict(zip(("thu", "kenh", "loai", "dang", "tuyen", "muc_tieu", "t"), m)) for m in tuan[i]]} for i in range(4)],
            "ghi_chu": ghi_chu, "luc": "@-60h"}


MAU = {
    "Minh Thư (mẫu ít sản phẩm)": {
        "chon": ["v_truoc_sau", "v_chuyen_gia", "v_hau_truong", "v_review", "b_hoi_dap", "b_feedback", "v_tra_loi_bl"],
        "gy": {"ds": [{"id": "v_chuyen_gia", "ly_do": "Khách da nhạy cảm hỏi rất kỹ, chị trả lời trước máy là cách tạo niềm tin nhanh nhất."},
                      {"id": "v_hau_truong", "ly_do": "Vườn rau má ở Đà Lạt và giấy kiểm nghiệm là điểm khác biệt đối thủ không có."},
                      {"id": "v_truoc_sau", "ly_do": "Da đỏ rát trước và sau 7 ngày nhìn thấy được, hợp TikTok."},
                      {"id": "v_review", "ly_do": "Chỉ có 2 sản phẩm nên mỗi video review đi sâu được vào 1 chai."},
                      {"id": "b_feedback", "ly_do": "Đã có nhiều tin nhắn khen dịu da, dùng làm bằng chứng cho quảng cáo tin nhắn."},
                      {"id": "v_tra_loi_bl", "ly_do": "Bình luận hỏi “da mụn dùng được không” lặp lại nhiều, trả lời bằng video ra đơn tốt."}],
               "loi_khuyen": "Chị làm một mình nên bắt đầu từ 3 dạng dễ quay tại nhà: chuyên gia giải thích, hậu trường vườn, trả lời bình luận. Quay dồn 1 buổi cuối tuần.", "luc": "@-62h"},
        "ap": {
            "v_chuyen_gia": {"tuyen": "Da nhạy cảm hỏi, Mộc An đáp", "tep": "Nữ 25 đến 35, da nhạy cảm, từng bị kích ứng",
                "y": y(("Da nhạy cảm có nên dùng serum không? Câu trả lời làm nhiều người bất ngờ", "đánh vào nỗi sợ kích ứng"),
                       ("Vì sao bôi gì da cũng đỏ? 3 lý do mà ít ai nói", "giải thích nguyên nhân"),
                       ("Serum không cồn khác serum thường ở đâu? 30 giây hiểu ngay", "so sánh dễ hiểu"),
                       ("Bôi rau má mỗi ngày có sao không? Chị trả lời thật", "trả lời câu hỏi hay gặp"),
                       ("Da đang đỏ rát thì làm gì trong 3 ngày đầu", "mẹo áp dụng ngay")),
                "kich_ban": {"ten": "Da nhạy cảm có nên dùng serum không?", "do_dai": "45 giây", "canh": [
                    {"giay": "0 đến 3s", "hinh": "Chị Thư cầm chai serum, nhìn thẳng máy, nền vườn rau má", "loi": "Da nhạy cảm có nên dùng serum không? Có, nhưng phải đúng loại.", "chu": "DA NHẠY CẢM CÓ NÊN DÙNG SERUM?"},
                    {"giay": "3 đến 15s", "hinh": "Cận bảng thành phần trên hộp", "loi": "Da nhạy cảm sợ nhất 3 thứ: cồn, hương liệu và quá nhiều hoạt chất cùng lúc.", "chu": "Tránh: cồn · hương liệu · nhiều hoạt chất"},
                    {"giay": "15 đến 30s", "hinh": "Nhỏ 2 giọt lên mu bàn tay, thoa nhẹ", "loi": "Nên chọn serum ít thành phần, thử trước ở sau tai 24 giờ, dùng 2 đến 3 giọt buổi tối.", "chu": "Thử sau tai 24h · 2 đến 3 giọt"},
                    {"giay": "30 đến 40s", "hinh": "Giấy kiểm nghiệm, vườn rau má", "loi": "Serum rau má Mộc An không cồn, không hương liệu, có giấy kiểm nghiệm.", "chu": "Không cồn · Có kiểm nghiệm"},
                    {"giay": "40 đến 45s", "hinh": "Chị Thư mỉm cười", "loi": "Da chị đang bị gì, bình luận em tư vấn riêng nhé.", "chu": "Bình luận tình trạng da của bạn"}],
                    "cta": "Bình luận tình trạng da, em tư vấn riêng", "caption": "Da nhạy cảm vẫn dùng serum được, miễn là đúng loại. Lưu lại để thử nhé. #danhaycam #serumrauma #mocan #skincare"},
                "chuan_bi": ["Điện thoại, giá đỡ", "Quay ở vườn lúc 8 đến 9 giờ sáng", "Hộp có bảng thành phần, giấy kiểm nghiệm"],
                "meo": ["Câu hỏi hiện chữ to ngay giây đầu", "Nói chậm, câu ngắn, không dùng từ chuyên môn", "Ghim bình luận hỏi lại người xem"],
                "do": ["Lượt lưu", "Bình luận hỏi tình trạng da", "Tin nhắn trong 48 giờ"], "luc": "@-61h"},
            "b_hoi_dap": {"tuyen": "Da nhạy cảm hỏi, Mộc An đáp", "tep": "Khách đang cân nhắc mua lần đầu",
                "y": y(("5 câu khách hỏi nhiều nhất trước khi mua serum rau má", "gỡ băn khoăn"), ("Da mụn dùng được không? Bao lâu thấy dịu?", "câu hỏi số 1"),
                       ("Mua online sợ hàng giả? Đây là cách kiểm tra", "niềm tin"), ("Một chai 30ml dùng được bao lâu?", "tính tiền mỗi ngày"), ("Bầu và cho con bú dùng được không?", "tệp mẹ bỉm")),
                "bai": {"tieu_de": "5 câu hỏi chị em hay nhắn Mộc An nhất trước khi mua",
                        "noi_dung": "1. Da mụn dùng được không?\nĐược ạ. Serum rau má không cồn, không hương liệu nên dịu da đang mụn viêm. Da mụn nặng thì nên đi khám trước.\n\n2. Bao lâu thấy dịu?\nĐa số khách thấy bớt đỏ rát sau 5 đến 7 ngày dùng đều buổi tối.\n\n3. Một chai dùng bao lâu?\nChai 30ml dùng 2 đến 3 giọt mỗi tối được khoảng 6 tuần, tính ra chưa tới 10K mỗi ngày.\n\n4. Làm sao biết hàng thật?\nMỗi chai có mã lô, giấy kiểm nghiệm đăng ở mục nổi bật, chỉ bán ở Fanpage, TikTok Shop và cộng tác viên có tên trong danh sách.\n\n5. Không hợp thì sao?\nDùng 7 ngày mà da không hợp, Mộc An hoàn tiền, không hỏi lý do.",
                        "cta": "Chị còn băn khoăn gì, nhắn Mộc An để được tư vấn theo đúng tình trạng da nhé.", "hashtag": ["#mocan", "#serumrauma", "#danhaycam"]},
                "anh": "Ảnh chai serum đặt trên lá rau má, chữ “5 câu hỏi trước khi mua” góc trên.", "meo": ["Đăng 20 đến 21 giờ", "Ghim bài lên đầu trang khi chạy quảng cáo tin nhắn"],
                "do": ["Câu hỏi lặp lại trong tin nhắn giảm", "Tỷ lệ chốt tin nhắn"], "luc": "@-61h"}},
        "kh": kh(["Hiểu da nhạy cảm", "Từ vườn Đà Lạt đến chai serum", "Khách thật kể", "Ưu đãi combo cuối tháng"],
                 "Chị quay dồn sáng chủ nhật 6 video, viết sẵn 2 bài; ngày thường chỉ đăng và trả lời bình luận trong 30 phút.",
                 [[("T2", "TikTok, Facebook Reels", "video", "v_chuyen_gia", "Da nhạy cảm hỏi, Mộc An đáp", "thu_hut", "Da nhạy cảm có nên dùng serum không?"),
                   ("T3", "Facebook, Zalo", "bai", "b_hoi_dap", "Da nhạy cảm hỏi, Mộc An đáp", "niem_tin", "5 câu hỏi chị em hay nhắn Mộc An nhất"),
                   ("T4", "TikTok, YouTube Shorts", "video", "v_truoc_sau", "Khách thật kể", "thu_hut", "7 ngày dùng serum rau má: da đỏ rát thay đổi thế nào"),
                   ("T6", "TikTok, Facebook Reels", "video", "v_tra_loi_bl", "Da nhạy cảm hỏi, Mộc An đáp", "chot", "Trả lời bạn hỏi: da mụn dùng được không?"),
                   ("CN", "Facebook", "bai", "b_feedback", "Khách thật kể", "chot", "Tuần này 38 chị em nhận serum, đây là điều họ nói")],
                  [("T2", "TikTok, Facebook Reels", "video", "v_hau_truong", "Từ vườn Đà Lạt đến chai serum", "niem_tin", "5 giờ sáng ở vườn rau má Mộc An"),
                   ("T3", "TikTok, YouTube Shorts", "video", "v_chuyen_gia", "Chu trình ít bước cho người bận", "thu_hut", "Chu trình 3 bước cho người không có thời gian"),
                   ("T5", "Facebook, Zalo", "bai", "b_hoi_dap", "Từ vườn Đà Lạt đến chai serum", "niem_tin", "Vì sao Mộc An không dùng hương liệu"),
                   ("T6", "TikTok", "video", "v_review", "Từ vườn Đà Lạt đến chai serum", "chot", "Mở hộp chai serum 390K: bên trong có gì"),
                   ("CN", "Facebook Reels", "video", "v_tra_loi_bl", "Da nhạy cảm hỏi, Mộc An đáp", "chot", "Trả lời bạn hỏi: bầu dùng được không?")],
                  [("T2", "TikTok, Facebook Reels", "video", "v_truoc_sau", "Khách thật kể", "thu_hut", "Chị Hằng, 31 tuổi: 2 tuần không còn đỏ quanh mũi"),
                   ("T3", "Facebook", "bai", "b_feedback", "Khách thật kể", "niem_tin", "10 tin nhắn khách gửi tuần này"),
                   ("T5", "TikTok, YouTube Shorts", "video", "v_chuyen_gia", "Da nhạy cảm hỏi, Mộc An đáp", "thu_hut", "3 thói quen làm da nhạy cảm đỏ hơn"),
                   ("T6", "TikTok", "video", "v_review", "Chu trình ít bước cho người bận", "chot", "Combo 2 chai 720K: tiết kiệm được bao nhiêu"),
                   ("CN", "Zalo", "bai", "b_hoi_dap", "Khách thật kể", "niem_tin", "Hỏi thăm khách cũ: da chị sau 1 tháng thế nào?")],
                  [("T2", "TikTok, Facebook Reels", "video", "v_hau_truong", "Từ vườn Đà Lạt đến chai serum", "niem_tin", "Một mẻ serum làm trong bao lâu"),
                   ("T3", "Facebook, Zalo", "bai", "b_feedback", "Khách thật kể", "chot", "Cuối tháng: combo 2 chai tặng túi lụa, 50 suất"),
                   ("T4", "TikTok", "video", "v_tra_loi_bl", "Da nhạy cảm hỏi, Mộc An đáp", "chot", "Trả lời bạn hỏi: không hợp có được hoàn tiền không?"),
                   ("T6", "TikTok, Facebook Reels", "video", "v_truoc_sau", "Khách thật kể", "thu_hut", "Da tôi sau 30 ngày dùng một chai"),
                   ("CN", "Facebook", "bai", "b_feedback", "Khách thật kể", "chot", "Còn 12 suất combo cuối tháng")]]),
    },
    "Kiều Nguyễn (mẫu nhiều sản phẩm)": {
        "chon": ["v_pov", "v_top3", "v_review", "v_live", "b_meo", "b_goi", "b_feedback", "v_uu_dai"],
        "gy": {"ds": [{"id": "v_pov", "ly_do": "Nỗi khổ “sáng nào cũng không biết mặc gì” rất quen với chị em văn phòng."},
                      {"id": "v_top3", "ly_do": "60 mẫu nên dạng top 3 giới thiệu được nhiều sản phẩm mà vẫn ngắn."},
                      {"id": "v_live", "ly_do": "Đã live buổi tối và có cửa hàng, live là kênh ra đơn nhanh nhất."},
                      {"id": "b_meo", "ly_do": "Phối đồ công sở là tuyến khách lưu lại nhiều nhất."},
                      {"id": "b_goi", "ly_do": "Set bộ 850K và combo tăng giá trị đơn tốt hơn bán lẻ từng áo."},
                      {"id": "v_review", "ly_do": "Khách hay hỏi linen có nhăn, có nóng không, review thật gỡ được."}],
               "loi_khuyen": "Có 60 mẫu thì mỗi tuần chọn 1 nhóm làm chủ đề, quay chung 1 buổi ở cửa hàng, nhân viên mặc thử là đủ cảnh cho cả tuần.", "luc": "@-62h"},
        "ap": {
            "v_pov": {"tuyen": "Phối đồ công sở, lên set", "tep": "Nữ văn phòng 28 đến 40, size M đến 3XL",
                "y": y(("POV: 7 giờ sáng mở tủ ra và không có gì để mặc", "nỗi khổ buổi sáng"), ("POV: họp với sếp mà áo nhăn từ lúc ngồi xe", "linen không nhăn"),
                       ("POV: size 2XL đi mua đồ công sở và chỉ thấy đồ size S", "đủ size"), ("POV: đồng nghiệp hỏi mua áo ở đâu lần thứ 3 trong tuần", "được khen"),
                       ("POV: trời 36 độ mà vẫn phải mặc đồ chỉn chu đi làm", "mát")),
                "kich_ban": {"ten": "POV: 7 giờ sáng không biết mặc gì", "do_dai": "25 giây", "canh": [
                    {"giay": "0 đến 2s", "hinh": "Cận mặt nhân viên nhìn tủ đồ bừa, đồng hồ 6:58", "loi": "", "chu": "POV: 7 giờ sáng, mở tủ ra và…"},
                    {"giay": "2 đến 8s", "hinh": "Thử 3 bộ cũ liên tục, lắc đầu", "loi": "", "chu": "Cái này chật · cái này nhăn · cái này nóng"},
                    {"giay": "8 đến 14s", "hinh": "Lấy set linen be treo sẵn, mặc vào, chuyển cảnh xoay người", "loi": "", "chu": "Set linen phối sẵn 850K"},
                    {"giay": "14 đến 20s", "hinh": "Đi ra cửa, nhìn đồng hồ 7:02", "loi": "", "chu": "4 phút. Mát. Không nhăn."},
                    {"giay": "20 đến 25s", "hinh": "Cận chi tiết vải, bảng size đến 3XL", "loi": "Size đến 3XL nha các chị", "chu": "Bình luận SIZE để được tư vấn"}],
                    "cta": "Bình luận SIZE, shop tư vấn bộ hợp dáng", "caption": "Ai sáng nào cũng đứng trước tủ đồ 15 phút điểm danh 🙋‍♀️ Set linen phối sẵn, đủ size đến 3XL. #linen #congso #phoido #thoitranglinen"},
                "chuan_bi": ["1 nhân viên diễn", "Tủ đồ, móc treo set be", "Quay ở góc cửa hàng có ánh sáng tự nhiên"],
                "meo": ["Dùng âm thanh đang thịnh hành nhịp nhanh", "Chữ trên màn hình to, đặt giữa khung", "Đăng thêm phần 2 với set màu xanh rêu"],
                "do": ["Tỷ lệ xem hết", "Bình luận SIZE", "Đơn từ tin nhắn"], "luc": "@-61h"},
            "b_goi": {"tuyen": "Phối đồ công sở, lên set", "tep": "Khách cũ và khách mới đang xem nhiều mẫu",
                "y": y(("3 cách mua linen tiết kiệm nhất tháng này", "so sánh gói"), ("Mua lẻ hay mua set? Tính thử cho chị", "tính tiền"),
                       ("Tủ đồ công sở 5 món mặc được 10 kiểu", "tủ đồ con nhộng"), ("Set bộ 850K: vì sao đáng hơn mua lẻ", "giá trị"), ("Chọn gói theo số ngày đi làm", "theo nhu cầu")),
                "bai": {"tieu_de": "Mua lẻ, mua set hay mua cả tủ đồ? 3 lựa chọn cho chị em văn phòng",
                        "noi_dung": "Gói 1 · Áo linen lẻ 480K\nHợp chị muốn thử chất vải linen Nhật trước.\n\nGói 2 · Set bộ áo quần 850K (mua lẻ 900K)\nHợp chị muốn có ngay 1 bộ đi làm, đi họp. Phối sẵn, không phải nghĩ.\n\nGói 3 · Tủ đồ 5 món 2.090K (2 áo, 2 quần, 1 khăn)\nPhối được 10 kiểu cho cả tuần. Được chọn màu, đổi size miễn phí 7 ngày. Shop khuyên chọn gói này nếu chị đi làm 5 ngày một tuần.\n\nTất cả đều có size S đến 3XL, may vải linen Nhật, nhăn ít, mặc mát.",
                        "cta": "Nhắn shop số đo, shop gợi ý màu và size cho từng gói nhé.", "hashtag": ["#thoitranglinen", "#linen", "#congso"]},
                "anh": "Ảnh 3 cột: 1 áo, 1 set, 5 món xếp phẳng; gói 3 có nhãn “Khuyên chọn”.", "meo": ["Ghim bài khi chạy quảng cáo tin nhắn", "Nhắc lại trong live tối thứ 6"],
                "do": ["Giá trị đơn trung bình", "Tỷ lệ chọn gói 2 và 3"], "luc": "@-61h"}},
        "kh": kh(["Che dáng, đủ size đến 3XL", "Kiểm chứng vải linen Nhật", "Phối đồ công sở, lên set", "Khách cũ và xả mẫu tồn"],
                 "Chủ nhật quay 1 buổi ở cửa hàng cho cả tuần; live tối thứ 6 lúc 20 giờ; nhân viên đăng lại video lên Shopee Video.",
                 [[("T2", "TikTok, Facebook Reels", "video", "v_pov", "Che dáng, đủ size đến 3XL", "thu_hut", "POV: size 2XL đi mua đồ công sở"),
                   ("T3", "Facebook, Zalo", "bai", "b_meo", "Che dáng, đủ size đến 3XL", "thu_hut", "5 cách mặc linen che bụng, tay to"),
                   ("T4", "TikTok, Shopee Video", "video", "v_top3", "Che dáng, đủ size đến 3XL", "thu_hut", "3 mẫu áo linen hợp người vai to"),
                   ("T5", "Facebook", "bai", "b_feedback", "Che dáng, đủ size đến 3XL", "niem_tin", "Chị em size 3XL mặc thử và nhắn lại"),
                   ("T6", "Livestream Facebook", "video", "v_live", "Che dáng, đủ size đến 3XL", "chot", "Live 20h: mặc thử 12 mẫu size L đến 3XL"),
                   ("CN", "Zalo", "bai", "b_goi", "Che dáng, đủ size đến 3XL", "chot", "Set bộ 850K cho chị em size lớn")],
                  [("T2", "TikTok, Facebook Reels", "video", "v_review", "Kiểm chứng vải linen Nhật", "niem_tin", "Mặc áo linen 8 tiếng văn phòng: có nhăn không?"),
                   ("T3", "TikTok, Shopee Video", "video", "v_pov", "Kiểm chứng vải linen Nhật", "thu_hut", "POV: trời 36 độ vẫn phải mặc chỉn chu đi làm"),
                   ("T4", "Facebook, Zalo", "bai", "b_meo", "Kiểm chứng vải linen Nhật", "niem_tin", "6 cách giữ đồ linen luôn phẳng"),
                   ("T5", "TikTok", "video", "v_top3", "Kiểm chứng vải linen Nhật", "thu_hut", "Top 3 màu linen không lộ mồ hôi"),
                   ("T6", "Livestream Facebook", "video", "v_live", "Kiểm chứng vải linen Nhật", "chot", "Live 20h: test vải trực tiếp, đổ nước, vò nhăn"),
                   ("CN", "Facebook", "bai", "b_feedback", "Kiểm chứng vải linen Nhật", "chot", "47 đơn tuần này và điều khách khen nhiều nhất")],
                  [("T2", "TikTok, Facebook Reels", "video", "v_pov", "Phối đồ công sở, lên set", "thu_hut", "POV: 7 giờ sáng không biết mặc gì"),
                   ("T3", "Facebook, Zalo", "bai", "b_goi", "Phối đồ công sở, lên set", "chot", "Mua lẻ, mua set hay mua cả tủ đồ?"),
                   ("T4", "TikTok, Shopee Video", "video", "v_top3", "Phối đồ công sở, lên set", "thu_hut", "1 quần linen phối 3 kiểu cho 3 cuộc họp"),
                   ("T5", "TikTok", "video", "v_review", "Phối đồ công sở, lên set", "niem_tin", "Review set be 850K: đi làm, đi cà phê đều hợp"),
                   ("T6", "Livestream Facebook", "video", "v_live", "Phối đồ công sở, lên set", "chot", "Live 20h: phối 5 món thành 10 bộ"),
                   ("CN", "Facebook", "bai", "b_meo", "Phối đồ công sở, lên set", "thu_hut", "Tủ đồ con nhộng 5 món cho cả tuần")],
                  [("T2", "Zalo", "bai", "b_goi", "Khách cũ và xả mẫu tồn", "chot", "Khách cũ: ưu đãi riêng mẫu cuối mùa"),
                   ("T3", "TikTok, Facebook Reels", "video", "v_uu_dai", "Khách cũ và xả mẫu tồn", "chot", "Xả 20 mẫu cuối mùa, giảm 30%, 3 ngày"),
                   ("T4", "TikTok", "video", "v_top3", "Khách cũ và xả mẫu tồn", "thu_hut", "3 mẫu xả kho đáng mua nhất"),
                   ("T5", "Facebook", "bai", "b_feedback", "Khách cũ và xả mẫu tồn", "niem_tin", "Khách cũ mặc lại sau 1 năm: vải còn đẹp không"),
                   ("T6", "Livestream Facebook", "video", "v_live", "Khách cũ và xả mẫu tồn", "chot", "Live xả kho 20h, mỗi mẫu 5 chiếc"),
                   ("CN", "Facebook, Zalo", "bai", "b_goi", "Khách cũ và xả mẫu tồn", "chot", "Còn 18 chiếc, hết hôm nay")]]),
    },
    "Hồng Ngọc (mẫu dịch vụ)": {
        "chon": ["v_quy_trinh", "v_chuyen_gia", "v_khach_ke", "v_dung_sai", "b_truoc_sau", "b_tu_choi", "b_qua_0d"],
        "gy": {"ds": [{"id": "v_quy_trinh", "ly_do": "Gội đầu dưỡng sinh quay cận tay, tiếng nước rất hợp dạng ASMR, không cần lộ mặt khách."},
                      {"id": "v_chuyen_gia", "ly_do": "Trị mụn cần tin chuyên môn, chị giải thích ngắn trước máy là cách hút khách da mụn."},
                      {"id": "v_dung_sai", "ly_do": "Da mụn có rất nhiều mẹo truyền miệng sai, bóc mẹo sai dễ được chia sẻ."},
                      {"id": "v_khach_ke", "ly_do": "Liệu trình 12tr cần khách thật kể mới chốt được."},
                      {"id": "b_tu_choi", "ly_do": "Khách hay sợ bị ép gói, viết thẳng điều này để gỡ."},
                      {"id": "b_qua_0d", "ly_do": "Tặng buổi soi da miễn phí để lấy số Zalo đặt lịch."}],
               "loi_khuyen": "Spa đông khách giờ trưa nên quay vào sáng ngày thường, mỗi lần 3 video quy trình; xin phép khách trước khi quay.", "luc": "@-62h"},
        "ap": {
            "v_quy_trinh": {"tuyen": "Một giờ cho riêng mình", "tep": "Nữ văn phòng 28 đến 45 ở Biên Hòa, hay mỏi vai gáy",
                "y": y(("45 phút gội đầu dưỡng sinh, xem thôi cũng thấy nhẹ đầu", "thư giãn"), ("Tiếng nước này là lý do khách quay lại mỗi tuần", "ASMR"),
                       ("Điều gì xảy ra trong 1 buổi gội dưỡng sinh 150K", "tò mò quy trình"), ("Đau vai gáy vì ngồi máy tính? Xem đến cuối", "nỗi đau"), ("Một giờ cho riêng mình giữa tuần", "cảm xúc")),
                "kich_ban": {"ten": "45 phút gội đầu dưỡng sinh", "do_dai": "40 giây", "canh": [
                    {"giay": "0 đến 2s", "hinh": "Cận khăn ấm đắp lên trán khách (không lộ mặt)", "loi": "", "chu": "45 phút cho riêng mình"},
                    {"giay": "2 đến 12s", "hinh": "Tay kỹ thuật viên xả nước ấm, tiếng nước rõ", "loi": "", "chu": "Nước thảo mộc ấm"},
                    {"giay": "12 đến 24s", "hinh": "Day huyệt thái dương, vai gáy, cận tay", "loi": "", "chu": "Day 12 huyệt vai gáy"},
                    {"giay": "24 đến 34s", "hinh": "Sấy tóc, phòng sạch, ánh đèn vàng", "loi": "", "chu": "Phòng riêng · khăn mới mỗi khách"},
                    {"giay": "34 đến 40s", "hinh": "Bảng giá 150K, mã QR Zalo", "loi": "", "chu": "150K · Đặt lịch qua Zalo"}],
                    "cta": "Nhắn Zalo đặt khung giờ trưa", "caption": "Xem xong thấy nhẹ cả đầu chưa? Gội đầu dưỡng sinh 150K, 45 phút. Đặt lịch qua Zalo nhé. #spahongngoc #goidauduongsinh #bienhoa"},
                "chuan_bi": ["Xin phép khách, quay không lộ mặt", "Micro cài để thu tiếng nước", "Đèn vàng, khăn sạch"],
                "meo": ["Không dùng nhạc, giữ tiếng thật", "Quay ngang tầm tay kỹ thuật viên", "Đăng 21 đến 22 giờ, lúc mọi người thư giãn"],
                "do": ["Thời gian xem trung bình", "Lượt lưu", "Tin nhắn Zalo đặt lịch"], "luc": "@-61h"},
            "b_tu_choi": {"tuyen": "Nói thật, không ép gói", "tep": "Khách từng bị spa khác ép mua liệu trình",
                "y": y(("Đi spa sợ bị ép gói? Ở đây chị chỉ trả tiền buổi chị làm", "gỡ nỗi sợ"), ("3 câu spa hay nói để ép gói và điều Hồng Ngọc làm khác", "so sánh"),
                       ("Vì sao Hồng Ngọc soi da miễn phí mà không bán gì", "minh bạch"), ("Liệu trình 12tr có đáng không? Tính thật cho chị", "giá trị"), ("Làm 1 buổi thử rồi mới quyết", "rủi ro thấp")),
                "bai": {"tieu_de": "Đi spa sợ bị ép gói? Ở Hồng Ngọc chị chỉ trả tiền buổi chị làm",
                        "noi_dung": "Nhiều chị kể với Ngọc: vừa nằm lên giường là được tư vấn gói 20 buổi, từ chối thì ngại.\n\nỞ Hồng Ngọc:\n• Buổi đầu chị chọn dịch vụ lẻ, giá niêm yết ngay quầy.\n• Kỹ thuật viên chỉ nói tình trạng da, không mời mua gói trong lúc làm.\n• Muốn làm liệu trình thì chị hỏi, Ngọc tính rõ từng buổi (liệu trình trẻ hóa 12tr là 1,2tr/buổi), chị về suy nghĩ thoải mái.\n\nLàm spa là để thư giãn, không phải để căng thẳng thêm.",
                        "cta": "Chị nhắn Zalo đặt 1 buổi lẻ trước, thấy hợp rồi tính tiếp nhé.", "hashtag": ["#spahongngoc", "#bienhoa", "#chamsocda"]},
                "anh": "Ảnh bảng giá niêm yết ở quầy và phòng trị liệu sáng sủa.", "meo": ["Đọc lại bài trong video ngắn 30 giây", "Ghim bình luận có bảng giá"],
                "do": ["Tin nhắn đặt buổi lẻ", "Tỷ lệ khách lẻ quay lại"], "luc": "@-61h"}},
        "kh": kh(["Da mụn: hiểu đúng trước khi làm", "Nói thật, không ép gói", "Một giờ cho riêng mình", "Sáng thảnh thơi ngày thường"],
                 "Quay vào sáng thứ 2 và thứ 4 lúc vắng khách; Ngọc duyệt video, nhân viên lễ tân đăng và trả lời Zalo.",
                 [[("T2", "TikTok, Facebook Reels", "video", "v_dung_sai", "Da mụn: hiểu đúng trước khi làm", "thu_hut", "Nặn mụn tại nhà cho nhanh khỏi? Sai"),
                   ("T3", "Facebook, Zalo OA", "bai", "b_truoc_sau", "Da mụn: hiểu đúng trước khi làm", "niem_tin", "Chị Vy, 26 tuổi: 6 tuần trị mụn chuyên sâu"),
                   ("T5", "TikTok, Facebook Reels", "video", "v_chuyen_gia", "Da mụn: hiểu đúng trước khi làm", "thu_hut", "Mụn ẩn khác mụn viêm thế nào? 40 giây hiểu ngay"),
                   ("T6", "Facebook, Zalo OA", "bai", "b_qua_0d", "Da mụn: hiểu đúng trước khi làm", "chot", "Tặng buổi soi da miễn phí tuần này, 20 suất")],
                  [("T2", "Facebook", "bai", "b_tu_choi", "Nói thật, không ép gói", "chot", "Đi spa sợ bị ép gói?"),
                   ("T3", "TikTok, Facebook Reels", "video", "v_khach_ke", "Nói thật, không ép gói", "niem_tin", "Khách kể: lần đầu đi spa không bị mời mua gì"),
                   ("T5", "TikTok", "video", "v_dung_sai", "Nói thật, không ép gói", "thu_hut", "Liệu trình càng dài càng tốt? Không hẳn"),
                   ("T6", "Facebook, Zalo OA", "bai", "b_truoc_sau", "Nói thật, không ép gói", "niem_tin", "Chị Lan: làm 3 buổi lẻ trước khi quyết liệu trình")],
                  [("T2", "TikTok, Facebook Reels", "video", "v_quy_trinh", "Một giờ cho riêng mình", "thu_hut", "45 phút gội đầu dưỡng sinh, xem thôi cũng nhẹ đầu"),
                   ("T3", "Facebook", "bai", "b_truoc_sau", "Một giờ cho riêng mình", "niem_tin", "Chị kế toán hết mỏi vai gáy sau 4 buổi gội"),
                   ("T5", "TikTok, Facebook Reels", "video", "v_quy_trinh", "Một giờ cho riêng mình", "thu_hut", "Tiếng nước này là lý do khách quay lại mỗi tuần"),
                   ("T6", "Zalo OA", "bai", "b_qua_0d", "Một giờ cho riêng mình", "chot", "Giữa tuần thảnh thơi: tặng xông hơi khi đặt gội trưa")],
                  [("T2", "TikTok, Facebook Reels", "video", "v_khach_ke", "Sáng thảnh thơi ngày thường", "niem_tin", "Khách đi làm ca chiều: sáng nào cũng có 1 giờ cho mình"),
                   ("T3", "Facebook, Zalo OA", "bai", "b_tu_choi", "Sáng thảnh thơi ngày thường", "chot", "Sáng ngày thường vắng, giá tốt hơn 20%"),
                   ("T5", "TikTok", "video", "v_quy_trinh", "Sáng thảnh thơi ngày thường", "thu_hut", "8 giờ sáng ở Hồng Ngọc trông như thế nào"),
                   ("T6", "Zalo OA, Google Maps", "bai", "b_qua_0d", "Sáng thảnh thơi ngày thường", "chot", "Còn 6 khung sáng tuần sau, đặt trước được giữ chỗ")]]),
    },
}


def main():
    ds = json.load(open(FILE, encoding="utf-8"))
    for m in ds:
        n = MAU.get(m["ten"])
        if not n or not m.get("day_du"):
            continue
        hm = m["day_du"]["hs_main"]
        x = hm.setdefault("x", {})
        x["c5_nd"] = {"chon": n["chon"], "gy": n["gy"], "ap": n["ap"]}
        x["c5_kh"] = n["kh"]
        f = hm.setdefault("f", {})
        f["c5.nd_tl"] = "60-30-10"
        f["c5.nd_bt"] = str(sum(1 for t in n["kh"]["tuan"][:1] for mm in t["muc"] if mm["loai"] == "bai"))
        f["c5.nd_vt"] = str(sum(1 for t in n["kh"]["tuan"][:1] for mm in t["muc"] if mm["loai"] == "video"))
    with open(FILE, "w", encoding="utf-8") as fh:
        json.dump(ds, fh, ensure_ascii=False, indent=1)
    print("Đã ghi", os.path.normpath(FILE))


if __name__ == "__main__":
    main()
