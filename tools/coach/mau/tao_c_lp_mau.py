#!/usr/bin/env python3
"""V4.06: thêm BỘ TRANG (chặng 8 Leadpage) vào bản HOÀN CHỈNH của 3 học viên mẫu.
Trang 1 là leadpage cũ (AI thật viết, giữ ở x.c7_html), thêm trang Cảm ơn và một trang bán món 1đ (hoặc đặt lịch với spa),
nối thành đường đi Quà 0đ → Cảm ơn → Món 1đ. Nội dung viết tay theo hồ sơ từng mẫu, HTML dựng bằng khuôn dưới đây theo đúng màu, font chặng 6.
Không gọi AI.  python tools/coach/mau/tao_c_lp_mau.py"""
import html as H
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "..", "src", "hoc-vien-mau.json")


def e(s):
    return H.escape(str(s or ""), quote=True)


def doan(t):
    """Nội dung khối: dòng bắt đầu bằng '- ' thành danh sách, còn lại thành đoạn."""
    out, ds = [], []
    for d in str(t or "").split("\n"):
        d = d.strip()
        if d.startswith("- "):
            ds.append("<li>%s</li>" % e(d[2:]))
            continue
        if ds:
            out.append('<ul class="ds">%s</ul>' % "".join(ds)); ds = []
        if d:
            out.append("<p>%s</p>" % e(d))
    if ds:
        out.append('<ul class="ds">%s</ul>' % "".join(ds))
    return "".join(out)


TEN_O = {"Họ tên": ("ho_ten", "text", "Họ và tên"), "Số điện thoại": ("so_dien_thoai", "tel", "Số điện thoại (Zalo)"), "Zalo": ("zalo", "text", "Số Zalo nếu khác"),
         "Địa chỉ": ("dia_chi", "text", "Địa chỉ nhận hàng"), "Chọn gói": ("chon_goi", "select", ""), "Ngày giờ": ("ngay_gio", "text", "Ví dụ: sáng thứ Ba, 9 giờ"),
         "Dịch vụ": ("dich_vu", "select", ""), "Màu": ("mau", "select", "")}


def o_form(ten, lua_chon):
    n, t, ph = TEN_O.get(ten, ("ghi_chu", "text", ten))
    if t == "select":
        return '<label>%s<select name="%s">%s</select></label>' % (e(ten), n, "".join("<option>%s</option>" % e(x) for x in lua_chon.get(ten, [])))
    return '<label>%s<input name="%s" type="%s" placeholder="%s"%s></label>' % (e(ten), n, t, e(ph), " required" if n == "so_dien_thoai" else "")


def trang(b, kh, loai, nut_phu=None, lua_chon=None):
    """b: thương hiệu (ten, c chính, nen, nhan, chu, phu, emoji, anh)"""
    khoi = "".join('<section class="%s"><div class="khung"><h2>%s</h2>%s</div></section>' % ("trang" if i % 2 == 0 else "", e(k["ten"]), doan(k["noi_dung"]))
                   for i, k in enumerate(kh["khoi"]))
    form = ""
    if kh.get("form"):
        form = ('<section id="dang-ky" class="dk"><div class="khung"><h2>%s</h2><form action="#">%s<button class="nut" type="submit">%s</button>'
                '<p class="nho">%s</p></form></div></section>') % (e(kh.get("tieu_de_form") or "Để lại thông tin"), "".join(o_form(x, lua_chon or {}) for x in kh["form"]),
                                                                    e(kh["cta"]), e(kh.get("cam_ket") or "Thông tin chỉ dùng để liên hệ với anh/chị, không gửi cho bên khác."))
    nut = ('<a class="nut" href="#dang-ky">%s</a>' % e(kh["cta"])) if kh.get("form") else ""
    if nut_phu:
        nut += "".join('<a class="nut%s" href="%s">%s</a>' % (" vien" if i else "", h, e(t)) for i, (t, h) in enumerate(nut_phu))
    return """<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(ten)s | %(tieu)s</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;700&family=Lora:wght@600&display=swap" rel="stylesheet">
<style>
:root{--c:%(c)s;--nen:%(nen)s;--nhan:%(nhan)s;--chu:%(chu)s;--phu:%(phu)s}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'Be Vietnam Pro',sans-serif;background:var(--nen);color:var(--chu);font-size:16px;line-height:1.65}
.khung{max-width:640px;margin:0 auto;padding:0 20px}
section{padding:40px 0}
h1,h2{font-family:'Lora',serif;font-weight:600;color:var(--c);line-height:1.35}
h1{font-size:29px;margin:14px 0}h2{font-size:22px;margin-bottom:14px}
p{margin-bottom:12px}
header{padding:18px 0 0}.logo{font-family:'Lora',serif;font-size:21px;color:var(--c)}
.dau{padding-top:24px;text-align:center}
.nhan{display:inline-block;background:var(--nhan);color:#fff;font-size:13px;font-weight:500;padding:4px 14px;border-radius:99px}
.anh{background:var(--phu);border-radius:20px;min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:56px;margin:22px 0;padding:16px}
.anh span{font-size:13px;color:var(--chu)}
.nut{display:block;width:100%%;background:var(--c);color:#fff;font-family:inherit;font-size:18px;font-weight:700;text-align:center;text-decoration:none;border:0;border-radius:14px;padding:17px;cursor:pointer;margin-top:12px}
.nut.vien{background:transparent;color:var(--c);border:2px solid var(--c);font-size:16px;padding:13px}
.trang{background:#fff}
ul.ds{list-style:none}.ds li{background:var(--nen);border-radius:12px;padding:12px 14px 12px 44px;margin-bottom:10px;position:relative}
.trang .ds li{border:1px solid var(--phu)}.ds li::before{content:"%(dau)s";position:absolute;left:14px}
.dk{background:var(--c)}.dk h2{color:#fff}
form{background:#fff;border-radius:18px;padding:20px}
label{display:block;font-size:14px;font-weight:500;margin-bottom:12px}
input,select{display:block;width:100%%;margin-top:5px;font:inherit;padding:13px 14px;border:1.5px solid var(--phu);border-radius:12px;background:#fff}
.nho{font-size:13px;margin-top:10px;color:#666}
footer{text-align:center;font-size:13px;padding:26px 20px 40px;color:#777}
</style>
</head>
<body>
<header class="khung"><div class="logo">%(emoji)s %(ten)s</div></header>
<section class="dau khung"><span class="nhan">%(nhan_chu)s</span><h1>%(tieu)s</h1><p>%(phu_de)s</p><div class="anh">%(anh_emoji)s<span>%(anh)s</span></div>%(nut)s</section>
%(khoi)s
%(form)s
<footer>%(ten)s · %(chan)s</footer>
</body>
</html>""" % dict(ten=e(b["ten"]), tieu=e(kh["tieu_de"]), c=b["c"], nen=b["nen"], nhan=b["nhan"], chu=b["chu"], phu=b["phu"], dau=b["emoji"], emoji=b["emoji"],
                    nhan_chu=e(kh.get("nhan") or loai), phu_de=e(kh["phu_de"]), anh_emoji=kh.get("anh_emoji", "📦"), anh=e(kh.get("anh") or "Ảnh thật thay vào đây"),
                    nut=nut, khoi=khoi, form=form, chan=e(b["chan"]))


MAU = {
    "Minh Thư (mẫu ít sản phẩm)": {
        "b": {"ten": "Mộc An", "c": "#2F5D43", "nen": "#F7F3EA", "nhan": "#8A6A4F", "chu": "#23302A", "phu": "#A8C5A0", "emoji": "🌿", "chan": "Serum rau má Đà Lạt cho da nhạy cảm"},
        "ten1": "Nhận sổ tay da nhạy cảm",
        "gy": "Chị đã có trang tặng sổ tay. Thêm trang Cảm ơn để giao quà ngay và mời serum mini 99K, rồi trang bán serum mini để khách mua thử. Chai 30ml để chặng CRM mời lại sau 7 ngày.",
        "cam_on": {"ten": "Cảm ơn, nhận sổ tay", "sp": "Sổ tay 7 ngày + mời serum mini 99K", "kh": {
            "nhan": "Đã nhận thông tin", "tieu_de": "Sổ tay của chị đang trên đường tới Zalo", "phu_de": "Mộc An gửi sổ tay trong 5 phút. Trong lúc chờ, chị xem 3 việc nên làm ngay tối nay để da dịu hơn.",
            "anh_emoji": "📒", "anh": "Ảnh bìa sổ tay 7 ngày",
            "khoi": [{"ten": "3 việc làm ngay tối nay", "noi_dung": "- Rửa mặt bằng nước mát, không chà khăn.\n- Thử bất kỳ sản phẩm mới nào ở vùng da sau tai trước 24 giờ.\n- Ghi lại phản ứng của da vào bảng ngày 1 trong sổ tay."},
                     {"ten": "Muốn thử serum rau má mà sợ phí tiền?", "noi_dung": "Chai mini 10ml đủ dùng 10 ngày, giá 99K. Dùng theo đúng lịch thử trong sổ tay. Khách nhận sổ tay hôm nay được giảm thêm 20K."},
                     {"ten": "Vào nhóm Zalo Da nhạy cảm", "noi_dung": "Nơi chị Thư trả lời câu hỏi mỗi tối thứ Ba và thứ Sáu. Không quảng cáo, không spam."}],
            "form": [], "cta": "Thử serum mini 99K", "sau_khi_gui": "Khách bấm thử serum mini thì sang trang bán serum mini; bấm vào nhóm Zalo thì vào nhóm.",
            "chi_so": "Tỷ lệ bấm sang trang serum mini 15%"}},
        "ban": {"loai": "ban", "ten": "Serum rau má mini 99K", "sp": "Món 1đ: Serum rau má mini 10ml (99K)", "kh": {
            "nhan": "Dùng thử 10 ngày", "tieu_de": "Thử serum rau má 10 ngày, chỉ 99K", "phu_de": "Chai mini 10ml không cồn, không hương liệu, có kiểm nghiệm. Da dịu thì lên chai 30ml, không hợp cũng chỉ mất 99K.",
            "anh_emoji": "🧴", "anh": "Ảnh chai mini cạnh lá rau má", "qua": "Giảm 20K cho khách đã nhận sổ tay", "gia": "Serum mini 10ml: 99K. Combo 2 chai mini: 179K. Giao toàn quốc 25K, miễn phí từ 2 chai.",
            "khoi": [{"ten": "Vì sao bắt đầu bằng chai mini", "noi_dung": "- Da nhạy cảm cần thử trước, không nên mua ngay chai lớn.\n- 10 ngày đủ để biết da có hợp hay không.\n- Mua chai 30ml sau đó được trừ 50K."},
                     {"ten": "Trong chai có gì", "noi_dung": "Chiết xuất rau má trồng ở vườn Đà Lạt, B5, nước cất. Không cồn, không hương liệu, không chất bảo quản gây kích ứng thường gặp."},
                     {"ten": "Cách dùng 10 ngày", "noi_dung": "- Ngày 1 đến 3: tối thoa 2 giọt vùng má.\n- Ngày 4 đến 10: sáng và tối, cả mặt.\n- Ghi lại da mỗi ngày theo bảng trong sổ tay."},
                     {"ten": "Câu hỏi thường gặp", "noi_dung": "- Đang dùng tretinoin có dùng được không? Được, thoa serum trước, cách 20 phút rồi mới dùng tret.\n- Da mụn có dùng được không? Được, serum không gây bít tắc.\n- Không hợp thì sao? Nhắn Mộc An, chị Thư xem da và hướng dẫn riêng."}],
            "form": ["Họ tên", "Số điện thoại", "Địa chỉ", "Chọn gói"], "cta": "Đặt serum mini", "sau_khi_gui": "Mộc An gọi xác nhận trong 2 giờ, giao 2 đến 3 ngày. Ngày thứ 8 nhắn hỏi da và gửi voucher 50K lên chai 30ml.",
            "chi_so": "Tỷ lệ đặt hàng 8% số người vào trang"}, "chon": {"Chọn gói": ["1 chai mini 99K", "Combo 2 chai mini 179K"]}},
    },
    "Kiều Nguyễn (mẫu nhiều sản phẩm)": {
        "b": {"ten": "Thời Trang Linen", "c": "#4F6352", "nen": "#F4EEE2", "nhan": "#A9532F", "chu": "#33302B", "phu": "#CDBBA0", "emoji": "🌿", "chan": "Linen công sở che dáng, đổi size 7 ngày"},
        "ten1": "Nhận gợi ý size",
        "gy": "Trang gợi ý size đang làm tốt việc lấy Zalo. Thêm trang Cảm ơn gửi bảng size ngay và mời khăn linen 149K để khách chạm vào chất vải thật, rồi mới mời áo 480K, set 850K.",
        "cam_on": {"ten": "Cảm ơn, nhận bảng size", "sp": "Bảng size + mời khăn linen 149K", "kh": {
            "nhan": "Đã nhận thông tin", "tieu_de": "Kiều đang chọn size cho chị", "phu_de": "Trong 30 phút Kiều nhắn Zalo gợi ý size và 3 mẫu hợp dáng. Chị chuẩn bị giúp Kiều chiều cao, cân nặng và vòng bụng nhé.",
            "anh_emoji": "📏", "anh": "Ảnh bảng size linen theo cân nặng",
            "khoi": [{"ten": "Chạm vào linen thật trước khi mua áo", "noi_dung": "Khăn linen đa năng 149K: quàng cổ, choàng vai phòng lạnh, làm khăn bàn. Cùng chất vải với áo, chị cảm nhận độ mát và độ rủ trước khi chọn áo."},
                     {"ten": "Chị nhận được gì kèm khăn", "noi_dung": "- Voucher 50K cho áo linen bất kỳ trong 30 ngày.\n- Đổi màu trong 7 ngày nếu chưa ưng."}],
            "form": [], "cta": "Xem khăn linen 149K", "chi_so": "Tỷ lệ bấm sang trang khăn linen 12%", "sau_khi_gui": "Khách bấm thì sang trang bán khăn linen."}},
        "ban": {"loai": "ban", "ten": "Khăn linen đa năng 149K", "sp": "Món 1đ: Khăn linen đa năng (149K)", "kh": {
            "nhan": "Món làm quen", "tieu_de": "Khăn linen đa năng 149K: chạm là biết vì sao linen mát", "phu_de": "Vải linen dệt dày, giặt máy được, càng giặt càng mềm. Tặng kèm voucher 50K khi chị lên áo.",
            "anh_emoji": "🧣", "anh": "Ảnh khăn linen choàng vai trong văn phòng", "qua": "Voucher 50K cho áo linen", "gia": "1 khăn 149K, 2 khăn 279K. Giao toàn quốc 25K.",
            "khoi": [{"ten": "Một chiếc khăn, 4 cách dùng", "noi_dung": "- Choàng vai phòng máy lạnh.\n- Quàng cổ đi xe máy buổi trưa.\n- Làm khăn trải bàn làm việc.\n- Gói quà tặng đồng nghiệp."},
                     {"ten": "Chất vải", "noi_dung": "Linen pha 30% cotton, dệt dày 180gsm, không xù, ít nhăn hơn linen thường. 6 màu trung tính dễ phối đồ công sở."},
                     {"ten": "Đổi trả", "noi_dung": "Đổi màu trong 7 ngày, chưa giặt, còn nhãn. Kiều trả phí giao đổi lần đầu."}],
            "form": ["Họ tên", "Số điện thoại", "Địa chỉ", "Màu"], "cta": "Đặt khăn linen", "chi_so": "Tỷ lệ đặt hàng 7%", "sau_khi_gui": "Kiều xác nhận qua Zalo, gửi voucher 50K kèm đơn."},
            "chon": {"Màu": ["Be cát", "Xanh rêu", "Kem", "Nâu than", "Cam đất", "Trắng ngà"]}},
    },
    "Hồng Ngọc (mẫu dịch vụ)": {
        "b": {"ten": "Spa Hồng Ngọc", "c": "#5F7A61", "nen": "#F7F1E8", "nhan": "#A85A44", "chu": "#2F3A32", "phu": "#EBD3C8", "emoji": "🌿", "chan": "Biên Hòa · Mở cửa 8 giờ đến 20 giờ"},
        "ten1": "Giữ lịch xem da miễn phí",
        "gy": "Spa bán theo lịch nên sau trang xem da miễn phí, trang Cảm ơn xác nhận lịch và mời gội đầu dưỡng sinh 99K, kèm trang Đặt lịch để khách tự chọn khung giờ sáng ngày thường đang trống.",
        "cam_on": {"ten": "Cảm ơn, giữ lịch xem da", "sp": "Xác nhận lịch + mời gội đầu 99K", "kh": {
            "nhan": "Đã giữ lịch", "tieu_de": "Hồng Ngọc đã giữ lịch xem da cho chị", "phu_de": "Lễ tân gọi xác nhận trong 30 phút. Buổi xem da khoảng 20 phút, miễn phí, không ép mua gói.",
            "anh_emoji": "🌸", "anh": "Ảnh phòng xem da sáng, sạch",
            "khoi": [{"ten": "Trước buổi xem da", "noi_dung": "- Không trang điểm đậm.\n- Mang theo sản phẩm đang dùng nếu có.\n- Đến trước 5 phút để điền phiếu."},
                     {"ten": "Đã đến thì thư giãn luôn", "noi_dung": "Gội đầu dưỡng sinh 45 phút, giá trải nghiệm 99K (giá thường 150K), làm ngay sau buổi xem da. Sáng thứ Hai đến thứ Năm còn nhiều giường trống."}],
            "form": [], "cta": "Đặt gội đầu 99K", "chi_so": "Tỷ lệ đặt thêm gội đầu 40%", "sau_khi_gui": "Khách bấm thì sang trang đặt lịch gội đầu."}},
        "ban": {"loai": "lich", "ten": "Đặt lịch gội đầu dưỡng sinh 99K", "sp": "Món 1đ: Gội đầu dưỡng sinh trải nghiệm (99K)", "kh": {
            "nhan": "Giá trải nghiệm", "tieu_de": "Gội đầu dưỡng sinh 45 phút, chỉ 99K cho lần đầu", "phu_de": "Ấn huyệt cổ vai gáy, xông thảo dược, gội bằng bồ kết. Chọn khung giờ sáng ngày thường để được giường riêng, yên tĩnh.",
            "anh_emoji": "💆", "anh": "Ảnh giường gội dưỡng sinh", "qua": "Soi da miễn phí trong buổi", "gia": "99K lần đầu (giá thường 150K).",
            "khoi": [{"ten": "45 phút gồm những gì", "noi_dung": "- Xông thảo dược 10 phút.\n- Ấn huyệt cổ vai gáy 15 phút.\n- Gội bồ kết, xả thảo mộc 15 phút.\n- Sấy và trà gừng 5 phút."},
                     {"ten": "Khung giờ còn trống", "noi_dung": "Sáng thứ Hai đến thứ Năm: 8 giờ, 9 giờ, 10 giờ. Chiều tối kín lịch nên ưu tiên khách đặt trước."},
                     {"ten": "Câu hỏi thường gặp", "noi_dung": "- Có bị mời mua gói không? Không. Kỹ thuật viên chỉ soi da và gửi kết quả qua Zalo.\n- Đang mang thai có gội được không? Được, bỏ phần ấn huyệt."}],
            "form": ["Họ tên", "Số điện thoại", "Ngày giờ"], "cta": "Giữ lịch gội đầu", "chi_so": "Tỷ lệ đặt lịch 10%, tỷ lệ đến thật 80%", "sau_khi_gui": "Lễ tân gọi xác nhận, nhắn Zalo nhắc lịch trước 1 ngày."}},
    },
}


def main():
    ds = json.load(open(FILE, encoding="utf-8"))
    for m in ds:
        n = MAU.get(m["ten"])
        if not n or not m.get("day_du"):
            continue
        x = m["day_du"]["hs_main"].setdefault("x", {})
        c7 = x.get("c7") or {}
        k1 = {"tieu_de": c7.get("tieu_de", ""), "phu_de": c7.get("phu_de", ""), "khoi": c7.get("khoi", []), "form": c7.get("form", []), "cta": c7.get("cta", ""),
              "qua": c7.get("qua", ""), "sau_khi_gui": c7.get("sau_khi_dang_ky", ""), "chi_so": c7.get("chi_so", ""), "vi_sao": c7.get("vi_sao", "")}
        co, bn = n["cam_on"], n["ban"]
        p3 = {"id": "p3", "loai": bn["loai"], "ten": bn["ten"], "sp": bn["sp"], "kh": bn["kh"], "luc": "@-40h",
              "hm": trang(n["b"], bn["kh"], "Bán hàng" if bn["loai"] == "ban" else "Đặt lịch", lua_chon=bn.get("chon"))}
        p2 = {"id": "p2", "loai": "cam_on", "ten": co["ten"], "sp": co["sp"], "kh": co["kh"], "sau": "p3", "luc": "@-42h",
              "hm": trang(n["b"], co["kh"], "Cảm ơn", nut_phu=[(co["kh"]["cta"], "{{trang:p3}}"), ("Vào nhóm Zalo", "#")])}
        p1 = {"id": "p1", "loai": "qua", "ten": n["ten1"], "sp": c7.get("qua", ""), "kh": k1, "cu": 1, "sau": "p2", "luc": "@-44h"}
        x["c7_bo"] = {"ds": [p1, p2, p3], "chon": "p1", "gy": {"loi_khuyen": n["gy"], "ds": [
            {"loai": "qua", "ten": n["ten1"], "san_pham": c7.get("qua", "")[:80], "muc_dich": "Lấy số Zalo khách mới", "sau": co["ten"], "uu_tien": 1},
            {"loai": "cam_on", "ten": co["ten"], "san_pham": co["sp"], "muc_dich": "Giao quà ngay, mời món kế tiếp", "sau": bn["ten"], "uu_tien": 2},
            {"loai": bn["loai"], "ten": bn["ten"], "san_pham": bn["sp"], "muc_dich": "Khách xuống tiền lần đầu", "sau": "", "uu_tien": 3}], "luc": "@-46h"}}
        for p in x["c7_bo"]["ds"]:
            p["gy"] = p["ten"]
    with open(FILE, "w", encoding="utf-8") as fh:
        json.dump(ds, fh, ensure_ascii=False, indent=1)
    print("Đã ghi", os.path.normpath(FILE))


if __name__ == "__main__":
    main()
