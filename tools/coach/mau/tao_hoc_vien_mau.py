#!/usr/bin/env python3
"""Tạo bộ 3 học viên mẫu cho Coach 1:1 (ít sản phẩm, nhiều sản phẩm, dịch vụ) kèm báo cáo chẩn đoán do AI thật lập.

Cần một TISA BOT đang chạy, đã kích hoạt Coach 1:1 và cho phép gọi /tisa-coach/api/hoi (máy chưa đặt mật khẩu chạy nội bộ):
    python tools/coach/mau/tao_hoc_vien_mau.py http://127.0.0.1:7777
Kết quả ghi vào tools/coach/src/hoc-vien-mau.json; chạy build_coach.py để chép sang dashboard/tisa-coach/.
Thời điểm dạng "@-72h" được máy chủ đổi thành giờ thật lúc thầy bấm "Thêm học viên mẫu".
"""
import json
import os
import subprocess
import sys
import tempfile
import time

import httpx

HERE = os.path.dirname(os.path.abspath(__file__))
NODE = os.environ.get("NODE") or os.path.expanduser("~/.tisa/node/bin/node")
URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:7777").rstrip("/")

BD_BAN_LE = lambda ship, goi, san, hh, qc: json.dumps([  # noqa: E731
    {"ten": "Vận chuyển, giao hàng", "kieu": "tien", "gt": ship}, {"ten": "Đóng gói, quà kèm", "kieu": "tien", "gt": goi},
    {"ten": "Phí sàn, phí thanh toán", "kieu": "pt", "gt": san}, {"ten": "Hoa hồng sale", "kieu": "pt", "gt": hh},
    {"ten": "Quảng cáo mỗi sản phẩm (nếu đã biết)", "kieu": "tien", "gt": qc, "qc": True}], ensure_ascii=False)
CD = lambda *ds: json.dumps([{"ten": t, "gt": g} for t, g in ds], ensure_ascii=False)  # noqa: E731

MAU = [
    {
        "ten": "Minh Thư (mẫu ít sản phẩm)",
        "ghi_chu": "[Mẫu] Ít sản phẩm: serum thiên nhiên Mộc An, 2 sản phẩm",
        "f": {
            "cd.a1": "Mộc An, serum rau má thiên nhiên, bán online được 1 năm rưỡi, làm tại nhà ở Đà Lạt",
            "cd.a2": "Bán lẻ sản phẩm",
            "cd.a3": "Chỉ có 2 sản phẩm: serum rau má 30ml 390K (bán chạy nhất, chiếm khoảng 80%), combo 2 chai 720K",
            "cd.a4": "Nguyên liệu tự trồng, không cồn, không hương liệu, có giấy kiểm nghiệm. Khách khen dịu da, không kích ứng",
            "cd.a5": "100% online: Facebook 60%, TikTok Shop 25%, cộng tác viên 15%",
            "cd.b1": "Khoảng 45tr/tháng, tháng cao nhất 70tr khi có video TikTok lên xu hướng, thấp nhất 30tr",
            "cd.b2": "Chỉ khoảng 3 đến 5tr/tháng, chưa trừ lương của em. Có tháng gần như hòa vốn",
            "cd.b3": "Khoảng 105 đơn/tháng, trung bình 430K/đơn",
            "cd.b4": "Giá vốn 1 chai khoảng 95K (nguyên liệu, chai, hộp, tem). Quảng cáo Facebook 12tr/tháng, lương 1 bạn đóng gói 8tr, thuê kho nhỏ 3tr",
            "cd.b5": "Chưa tách, ghi vào Google Sheet nhưng hay quên cập nhật",
            "cd.c1": "Nữ 22 đến 35 tuổi, da nhạy cảm, hay bị mụn, nhân viên văn phòng và sinh viên năm cuối, thu nhập 8 đến 20tr",
            "cd.c2": "Muốn hết đỏ da, giảm mụn mà không sợ kích ứng. Hay hỏi: da nhạy cảm dùng được không, bao lâu thấy hiệu quả, có dùng chung với tretinoin được không",
            "cd.c3": "Chủ yếu từ quảng cáo tin nhắn Facebook và video TikTok. Khoảng 30% mua lại sau 1 đến 2 tháng",
            "cd.c4": "Một số thương hiệu serum rau má lớn trên Shopee giá 250K đến 300K, có KOL review nhiều; vài shop handmade nhỏ giá 200K",
            "cd.d1": "Fanpage 5K theo dõi, TikTok 9K theo dõi, Zalo cá nhân. Ra đơn nhiều nhất là tin nhắn Facebook",
            "cd.d2": "2 bài Facebook, 2 video TikTok mỗi tuần, tự quay. Video tốt nhất 180K view ra khoảng 60 đơn",
            "cd.d3": "Có, 12tr/tháng, khoảng 18K/tin nhắn, 110K/đơn",
            "cd.d4": "Em tự tư vấn hết, hỏi loại da rồi gửi feedback. Chốt khoảng 25% tin nhắn",
            "cd.d5": "Có danh sách trên Sheet nhưng chưa chăm lại, chỉ nhắn khi có khuyến mãi",
            "cd.e1": "1 bạn đóng gói, giao hàng bán thời gian. Em làm tất cả còn lại",
            "cd.e2": "Trả lời tin nhắn và làm video, khoảng 6 tiếng/ngày",
            "cd.e3": "Google Sheet, Canva, CapCut, ChatGPT miễn phí",
            "cd.e4": "Chưa có quy trình viết sẵn. Hay sót tin nhắn buổi tối, trả lời chậm thì khách đi",
            "cd.f1": "Học 1 khóa TikTok bán hàng, áp dụng được quay video review. Chưa làm được nội dung đều và chưa biết chạy quảng cáo ra lời",
            "cd.f2": "3 tháng: 20tr/tháng. 12 tháng: 40tr/tháng",
            "cd.f3": "Một mình làm hết, quảng cáo ngày càng đắt, chỉ có 2 sản phẩm nên khách mua 1 lần là đủ dùng lâu",
            "cd.f4": "8 tiếng/tuần. Ngân sách quảng cáo tối đa 15tr/tháng",
            "cd.f5": "Có lợi nhuận đều 20tr trở lên, có người trực tin nhắn thay mình, ra thêm 1 sản phẩm bán kèm",
            "tc.don_vi": "sản phẩm", "tc.ln": "20tr", "tc.gia": "385k", "tc.von": "95k", "tc.sp_don": "1,1", "tc.chot": "25", "tc.ngay": "30", "tc.dt_ht": "45tr",
            "tc.bd": BD_BAN_LE("25k", "15k", "", "2", "100k"),
            "tc.cd": CD(("Thuê kho nhỏ", "3tr"), ("Lương nhân viên", "8tr"), ("Lương của chủ", "15tr"), ("Phần mềm, công cụ, AI", "1tr"), ("Điện, nước, internet", "1tr"), ("Chi phí khác", "500k")),
        },
        "loi_duyet_2": "Báo cáo đúng. Chú ý điểm yếu lớn nhất là 1 mình làm hết, chặng 6 và 8 sẽ ưu tiên tạo cộng sự trực tin nhắn và làm video.",
    },
    {
        "ten": "Kiều Nguyễn (mẫu nhiều sản phẩm)",
        "ghi_chu": "[Mẫu] Nhiều sản phẩm: Thời Trang Linen, khoảng 60 mẫu gom 4 nhóm",
        "f": {
            "cd.a1": "Thời Trang Linen, bán được 3 năm, 1 cửa hàng ở Q.10 TP.HCM",
            "cd.a2": "Bán lẻ sản phẩm",
            "cd.a3": "Khoảng 60 mẫu, gom 4 nhóm: áo linen 480K (bán chạy nhất), quần linen 420K, set bộ 850K, phụ kiện (túi, khăn) 150K",
            "cd.a4": "Vải linen Nhật, may kỹ, đổi size miễn phí 7 ngày, có size đến 3XL",
            "cd.a5": "Cửa hàng 30%, Facebook và Zalo 50%, Shopee 20%",
            "cd.b1": "Khoảng 180tr/tháng, cao nhất 230tr (mùa hè), thấp nhất 140tr",
            "cd.b2": "Khoảng 12tr, chưa trừ lương của em",
            "cd.b3": "Khoảng 350 đơn/tháng, trung bình 520K/đơn",
            "cd.b4": "Giá vốn áo 220K, quần 190K, set 400K, phụ kiện 50K. Mặt bằng 15tr, lương 3 nhân viên 24tr, quảng cáo 20tr",
            "cd.b5": "Chưa tách, ghi tay vào sổ, cuối tháng mới cộng",
            "cd.c1": "Nữ 28 đến 40 tuổi, nhân viên văn phòng, thu nhập 12 đến 25tr, ở TP.HCM và Hà Nội",
            "cd.c2": "Muốn mặc mát, lịch sự đi làm, che khuyết điểm. Hay hỏi: vải có nhăn không, có size lớn không, có giặt máy được không",
            "cd.c3": "Quảng cáo Facebook và bạn giới thiệu. Khoảng 25% quay lại",
            "cd.c4": "Linen A giá thấp hơn 10% và live mỗi tối; Linen B đắt hơn 15%, làm TikTok mạnh",
            "cd.d1": "Fanpage 12K theo dõi, TikTok mới lập, Zalo cá nhân 3K bạn. Ra đơn nhiều nhất là Fanpage",
            "cd.d2": "3 bài, 1 video mỗi tuần, tự làm. Video tốt nhất 40K view, ra khoảng 15 đơn",
            "cd.d3": "20tr/tháng, khoảng 25K/tin nhắn, 90K/đơn",
            "cd.d4": "2 bạn sale trực inbox, gửi ảnh và bảng size rồi báo giá. Chốt khoảng 30%",
            "cd.d5": "Có lưu trên Excel nhưng chưa chăm lại, thỉnh thoảng nhắn khi có hàng mới",
            "cd.e1": "3 người: 2 sale kiêm đóng gói, 1 kho. Em làm nội dung và quảng cáo",
            "cd.e2": "Làm nội dung và trả lời khách, khoảng 5 giờ/ngày",
            "cd.e3": "KiotViet, Canva, ChatGPT miễn phí. Chưa có website, chưa có chatbot",
            "cd.e4": "Chưa viết thành văn bản. Hay giao nhầm size và trả lời chậm buổi tối",
            "cd.f1": "Học 2 khóa quảng cáo Facebook, áp dụng được target. Chưa làm được nội dung đều",
            "cd.f2": "3 tháng: 60tr/tháng. 12 tháng: 100tr/tháng",
            "cd.f3": "Không có thời gian làm nội dung, quảng cáo ngày càng đắt, tồn kho mẫu cũ",
            "cd.f4": "10 tiếng/tuần. Ngân sách 25 đến 30tr/tháng",
            "cd.f5": "Có hệ thống ra đơn đều mỗi ngày mà không phải tự ôm hết, lợi nhuận đạt 60tr/tháng",
            "tc.che_do": "nhieu", "tc.don_vi": "sản phẩm", "tc.ln": "60tr", "tc.sp_don": "1,05", "tc.chot": "30", "tc.ngay": "30", "tc.dt_ht": "180tr",
            "tc.sp": json.dumps([{"ten": "Áo linen", "gia": "480k", "von": "220k", "ty": "180"}, {"ten": "Quần linen", "gia": "420k", "von": "190k", "ty": "90"},
                                 {"ten": "Set bộ", "gia": "850k", "von": "400k", "ty": "50"}, {"ten": "Phụ kiện (túi, khăn)", "gia": "150k", "von": "50k", "ty": "30"}], ensure_ascii=False),
            "tc.bd": BD_BAN_LE("20k", "8k", "4", "3", "55k"),
            "tc.cd": CD(("Mặt bằng", "15tr"), ("Lương nhân viên", "24tr"), ("Lương của chủ", "15tr"), ("Phần mềm, công cụ, AI", "1tr"), ("Điện, nước, internet", "2tr"), ("Chi phí khác", "1tr")),
        },
        "loi_duyet_2": "Báo cáo chuẩn. Buổi tới mình làm rõ con số lợi nhuận thật trước khi đặt mục tiêu 100tr.",
    },
    {
        "ten": "Hồng Ngọc (mẫu dịch vụ)",
        "ghi_chu": "[Mẫu] Dịch vụ: Spa Hồng Ngọc, 4 nhóm dịch vụ, đơn vị là lượt khách",
        "f": {
            "cd.a1": "Spa Hồng Ngọc, chăm sóc da và gội đầu dưỡng sinh, hoạt động 4 năm, 1 cơ sở 6 giường ở Biên Hòa",
            "cd.a2": "Dịch vụ (spa, phòng khám, sửa chữa…)",
            "cd.a3": "Chăm sóc da cơ bản 350K, trị mụn chuyên sâu 650K, gội đầu dưỡng sinh 150K (đông khách nhất), liệu trình trẻ hóa 10 buổi 12tr (1,2tr/buổi)",
            "cd.a4": "Kỹ thuật viên lâu năm, làm kỹ, không ép mua gói. Khách khen phòng sạch, thư giãn",
            "cd.a5": "Khách tới cơ sở 100%. Đặt lịch qua Zalo 60%, gọi điện 25%, khách vãng lai 15%",
            "cd.b1": "Khoảng 210tr/tháng, tháng Tết 320tr, thấp nhất 170tr",
            "cd.b2": "Khoảng 30tr, đã trừ lương em 15tr",
            "cd.b3": "Khoảng 600 lượt khách/tháng, trung bình 350K/lượt",
            "cd.b4": "Mỗi lượt: vật tư 25 đến 120K, hoa hồng kỹ thuật viên 20 đến 150K. Mặt bằng 25tr, lương cứng 6 kỹ thuật viên và 1 lễ tân 40tr, khấu hao máy 5tr",
            "cd.b5": "Có tách tài khoản, dùng phần mềm quản lý spa nhưng chưa xem báo cáo lãi lỗ",
            "cd.c1": "Nữ 25 đến 45 tuổi, nhân viên văn phòng, chủ shop, mẹ bỉm, thu nhập 10 đến 30tr, sống trong bán kính 5km",
            "cd.c2": "Muốn da sạch mụn, trẻ hơn, có chỗ thư giãn sau giờ làm. Hay hỏi: làm bao nhiêu buổi thì thấy, có đau không, có bị ép mua gói không",
            "cd.c3": "Bạn giới thiệu 50%, Facebook 30%, đi ngang qua 20%. Khoảng 55% quay lại trong 2 tháng",
            "cd.c4": "Thẩm mỹ viện X lớn hơn, giá cao hơn 30%, quảng cáo mạnh; 2 spa nhỏ gần đó giá thấp hơn 20% nhưng ít kỹ thuật viên giỏi",
            "cd.d1": "Fanpage 8K theo dõi, Zalo OA 2K, Google Maps 210 đánh giá 4,8 sao. Chưa làm TikTok",
            "cd.d2": "Lễ tân đăng 4 bài/tuần (ảnh trước sau), chưa làm video",
            "cd.d3": "Có, 15tr/tháng quảng cáo tin nhắn, khoảng 40K/tin nhắn, 150K/khách mới tới spa",
            "cd.d4": "Lễ tân trả lời tin nhắn và hẹn lịch, kỹ thuật viên tư vấn gói khi khách nằm giường. Khoảng 35% tin nhắn đặt lịch, 20% khách lẻ mua gói",
            "cd.d5": "Có lưu trên phần mềm spa, nhắn Zalo nhắc lịch thủ công, hay quên",
            "cd.e1": "6 kỹ thuật viên, 1 lễ tân, em quản lý và đào tạo",
            "cd.e2": "Điều phối lịch, xử lý khách phàn nàn, đào tạo kỹ thuật viên mới. Khoảng 8 tiếng/ngày ở spa",
            "cd.e3": "Phần mềm quản lý spa, Zalo OA, Canva",
            "cd.e4": "Có quy trình làm dịch vụ nhưng chưa có quy trình tư vấn bán gói và chăm sóc sau dịch vụ. Hay trống giường buổi sáng ngày thường",
            "cd.f1": "Học khóa quản lý spa và 1 khóa Facebook Ads. Áp dụng được phần mềm, chưa làm được nội dung video",
            "cd.f2": "3 tháng: 50tr/tháng. 12 tháng: 80tr/tháng",
            "cd.f3": "Giường trống buổi sáng, kỹ thuật viên giỏi hay nghỉ, chưa biết làm video để kéo khách trẻ",
            "cd.f4": "6 tiếng/tuần. Ngân sách 20tr/tháng",
            "cd.f5": "Lấp đầy giường buổi sáng, khách quay lại đều, lợi nhuận đạt 50tr/tháng mà em bớt phải có mặt ở spa",
            "tc.che_do": "nhieu", "tc.don_vi": "lượt khách", "tc.ln": "50tr", "tc.sp_don": "1", "tc.chot": "35", "tc.ngay": "30", "tc.dt_ht": "210tr",
            "tc.sp": json.dumps([{"ten": "Chăm sóc da cơ bản", "gia": "350k", "von": "90k", "ty": "200"}, {"ten": "Trị mụn chuyên sâu", "gia": "650k", "von": "180k", "ty": "80"},
                                 {"ten": "Gội đầu dưỡng sinh", "gia": "150k", "von": "45k", "ty": "280"}, {"ten": "Liệu trình trẻ hóa (1 buổi)", "gia": "1,2tr", "von": "300k", "ty": "40"}], ensure_ascii=False),
            "tc.bd": json.dumps([{"ten": "Phí cà thẻ, chuyển khoản", "kieu": "pt", "gt": "1"}, {"ten": "Nước uống, khăn, quà", "kieu": "tien", "gt": "10k"},
                                 {"ten": "Quảng cáo mỗi lượt khách (nếu đã biết)", "kieu": "tien", "gt": "25k", "qc": True}], ensure_ascii=False),
            "tc.cd": CD(("Mặt bằng", "25tr"), ("Lương cứng kỹ thuật viên, lễ tân", "40tr"), ("Lương của chủ", "15tr"), ("Phần mềm, công cụ, AI", "1,5tr"),
                        ("Điện, nước, internet", "8tr"), ("Khấu hao máy móc", "5tr"), ("Chi phí khác", "5tr")),
        },
        "loi_duyet_2": "Đúng trọng tâm: giường trống buổi sáng là tiền đang bỏ phí. Chặng 5 mình làm gói giờ vàng buổi sáng.",
    },
]


def ho_so(f, ten, bc=None):
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as t:
        json.dump({**f, "_ten": ten}, t, ensure_ascii=False)
    args = [NODE, os.path.join(HERE, "ho-so.js"), t.name]
    if bc:
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as t2:
            json.dump(bc, t2, ensure_ascii=False)
        args.append(t2.name)
    return json.loads(subprocess.check_output(args))


def hoi(c, kieu, hs, cau="", ls=None):
    for lan in range(3):
        t = time.time()
        r = c.post(URL + "/tisa-coach/api/hoi", json={"kieu": kieu, "ho_so": hs, "chang": 3, "cau_hoi": cau, "lich_su": ls or []}).json()
        print("  %s %.0fs %s" % (kieu, time.time() - t, "ok" if r.get("ok") else r.get("error")))
        if r.get("ok"):
            return r
    raise SystemExit("AI không trả lời được")


def main():
    c = httpx.Client(timeout=600)
    ra = []
    for m in MAU:
        print(m["ten"])
        f = dict(m["f"])
        h = ho_so(f, m["ten"])
        f["tc.cam_ket"] = h["cam_ket"]
        bc = hoi(c, "bao_cao", h["ho_so"])["bao_cao"]
        h2 = ho_so(f, m["ten"], bc)["ho_so"]
        q1 = "Soát giúp em bảng mục tiêu tài chính."
        a1 = hoi(c, "soat_tc", h2, q1)["tra_loi"]
        q2 = "Bước tiếp theo em nên làm gì?"
        a2 = hoi(c, "chat", h2, q2, [{"r": "u", "x": q1}, {"r": "a", "x": a1}])["tra_loi"]
        ra.append({"ten": m["ten"], "ghi_chu": m["ghi_chu"],
                   "hs_main": {"v": 1, "f": f, "nop": {"1": "@-120h", "2": "@-74h", "3": "@-3h"}, "bc": bc, "bc_luc": "@-75h"},
                   "hs_duyet": {"c": {"2": {"tt": "qua", "luc": "@-50h", "loi": m["loi_duyet_2"]}}},
                   "hs_chat": {"m": [{"t": "@-4h", "r": "u", "x": q1, "by": "chu", "k": "soat_tc"}, {"t": "@-4h+1", "r": "a", "x": a1, "by": "chu", "k": "soat_tc"},
                                     {"t": "@-3h", "r": "u", "x": q2, "by": "chu", "k": "chat"}, {"t": "@-3h+1", "r": "a", "x": a2, "by": "chu", "k": "chat"}]}})
    out = os.path.join(HERE, "..", "src", "hoc-vien-mau.json")
    with open(out, "w", encoding="utf-8") as fh:
        json.dump(ra, fh, ensure_ascii=False, indent=1)
    print("Đã ghi", os.path.normpath(out))


if __name__ == "__main__":
    main()
