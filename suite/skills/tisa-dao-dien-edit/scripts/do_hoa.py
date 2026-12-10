#!/usr/bin/env python3
"""Thư viện mẫu graphic (vẽ bằng Pillow, đổi màu theo phong cách).

Mỗi mẫu: ham(nd, pc, t, s) -> ảnh RGBA. nd = nội dung, pc = PhongCach, t = giây trên video thành phẩm,
s = tỉ lệ (1.0 cho khung dọc 1080). Mốc trong nd (tu, chay_tu...) đã đổi sang giây thành phẩm.
Danh sách + ví dụ: python do_hoa.py --ds     | Ảnh xem mẫu: python xem_mau.py
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import font, icon, ghep_an_toan  # noqa: E402

MAU = {}


def dk(ten, dong=False, mo_ta="", vi_du=None, sau_nguoi=False):
    def bao(f):
        MAU[ten] = dict(ham=f, dong=dong, mo_ta=mo_ta, vi_du=vi_du or {}, sau_nguoi=sau_nguoi)
        return f
    return bao


# ---------- tiện ích vẽ ----------
def kep(x):
    return max(0.0, min(1.0, x))


def ease_out(p):
    return 1 - (1 - kep(p)) ** 3


def ease_back(p):
    p = kep(p); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (p - 1) ** 3 + c1 * (p - 1) ** 2


def tien(t, t0, d=0.25):
    return kep((t - t0) / d) if t0 is not None else 1.0


def the(w, h, r, fill, pad=28, bong=110, vien=None):
    w, h = int(w), int(h)
    im = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    if bong:
        sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle((pad + 6, pad + 12, pad + w + 6, pad + h + 12), r, fill=(0, 0, 0, bong))
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(max(2, pad // 2))))
    ImageDraw.Draw(im).rounded_rectangle((pad, pad, pad + w, pad + h), r, fill=fill, outline=vien[0] if vien else None,
                                          width=vien[1] if vien else 0)
    return im, pad


def do_dai(chu, f):
    return f.getlength(chu)


def vua_chu(pc, vai, chu, co, rong_max):
    co = int(co)
    while co > 12 and font(pc, vai, co).getlength(chu) > rong_max:
        co -= 2
    return font(pc, vai, co)


def chip(pc, s, chu, nen=None, chu_mau=None, ic=None, co=42, cham=False, gach=0.0):
    nen = nen or pc.mau("mau_sang"); chu_mau = chu_mau or pc.mau("mau_chu_toi")
    f = font(pc, "vua", co * s)
    iw = int(co * 1.2 * s) if ic else (int(26 * s) if cham else 0)
    w = int(f.getlength(chu) + iw + 56 * s + (12 * s if (ic or cham) else 0)); h = int(co * 1.9 * s)
    im, p = the(w, h, h // 2, nen, pad=int(22 * s), bong=90)
    d = ImageDraw.Draw(im); x = p + 28 * s
    if ic:
        e = icon(ic, iw)
        if e: im.alpha_composite(e, (int(x), int(p + (h - e.height) / 2)))
        x += iw + 12 * s
    elif cham:
        d.ellipse((x, p + h / 2 - 10 * s, x + 20 * s, p + h / 2 + 10 * s), fill=pc.mau("mau_chinh")); x += 32 * s
    d.text((x, p + h / 2), chu, font=f, fill=chu_mau, anchor="lm")
    if gach > 0:
        d.line((p + 14 * s, p + h / 2, p + 14 * s + (w - 28 * s) * gach, p + h / 2), fill=pc.mau("mau_chinh"), width=max(3, int(7 * s)))
    return im


def dau_tick(d, x, y, r, mau, w):
    d.line((x - r, y, x - r * 0.3, y + r * 0.7, x + r, y - r * 0.7), fill=mau, width=w, joint="curve")


def dau_x(d, x, y, r, mau, w):
    d.line((x - r, y - r, x + r, y + r), fill=mau, width=w); d.line((x - r, y + r, x + r, y - r), fill=mau, width=w)


def xep_luoi(anh_list, cot, khe=10):
    if not anh_list:
        return Image.new("RGBA", (10, 10), (0, 0, 0, 0))
    hang = [anh_list[i:i + cot] for i in range(0, len(anh_list), cot)]
    rong = max(sum(a.width for a in h) + khe * (len(h) - 1) for h in hang)
    cao = sum(max(a.height for a in h) for h in hang) + khe * (len(hang) - 1)
    im = Image.new("RGBA", (rong, cao), (0, 0, 0, 0)); y = 0
    for h in hang:
        w = sum(a.width for a in h) + khe * (len(h) - 1); x = (rong - w) // 2; hh = max(a.height for a in h)
        for a in h:
            im.alpha_composite(a, (x, y + (hh - a.height) // 2)); x += a.width + khe
        y += hh + khe
    return im


def bat_len(a, p):
    """Hiệu ứng nảy cho phần tử con: thu phóng + mờ theo tiến độ p (0..1)."""
    if p >= 1:
        return a
    if p <= 0:
        return Image.new("RGBA", a.size, (0, 0, 0, 0))
    sc = 0.55 + 0.45 * ease_back(p)
    b = a.resize((max(1, int(a.width * sc)), max(1, int(a.height * sc))), Image.BILINEAR)
    out = Image.new("RGBA", a.size, (0, 0, 0, 0)); out.alpha_composite(b, ((a.width - b.width) // 2, (a.height - b.height) // 2))
    if p < 0.5:
        al = out.getchannel("A").point(lambda v: int(v * p * 2)); out.putalpha(al)
    return out


# ================= MẪU =================
@dk("tieu-de", mo_ta="Thẻ tiêu đề 2 dòng, dòng 2 màu nhấn. kieu: toi | mau | sang",
    vi_du={"dong1": "KINH DOANH", "dong2": "MỘT MÌNH?", "kieu": "toi"})
def m_tieu_de(nd, pc, t, s):
    kieu = nd.get("kieu", "toi")
    nen = {"toi": pc.mau("mau_toi", 240), "mau": pc.mau("mau_chinh"), "sang": pc.mau("mau_sang")}[kieu]
    c1 = pc.mau("mau_chu_toi") if kieu == "sang" else (pc.mau("mau_chu_nhan") if kieu == "mau" else pc.mau("mau_sang"))
    c2 = pc.mau("mau_chu_nhan") if kieu == "mau" else pc.mau("mau_chinh")
    f1 = vua_chu(pc, "dam", nd.get("dong1", ""), 104 * s, 790 * s); f2 = vua_chu(pc, "dam", nd.get("dong2", ""), 124 * s, 790 * s)
    h = (60 + f1.size * 1.15 + (f2.size * 1.1 if nd.get("dong2") else 0)) * s / s
    im, p = the(900 * s, h, pc.d["bo_goc"] * s, nen)
    d = ImageDraw.Draw(im)
    d.rectangle((p, p + 20 * s, p + 18 * s, p + h - 20 * s), fill=pc.mau("mau_sang") if kieu == "mau" else pc.mau("mau_chinh"))
    d.text((p + 60 * s, p + 30 * s), nd.get("dong1", ""), font=f1, fill=c1)
    if nd.get("dong2"):
        d.text((p + 60 * s, p + 30 * s + f1.size * 1.12), nd["dong2"], font=f2, fill=c2)
    return im


@dk("tu-khoa", mo_ta="Một từ khóa lớn dạng viên thuốc, có icon", vi_du={"chu": "GIAO VIỆC CHO AI", "icon": "robot"})
def m_tu_khoa(nd, pc, t, s):
    kieu = nd.get("kieu", "mau")
    nen = pc.mau("mau_chinh") if kieu == "mau" else (pc.mau("mau_toi", 240) if kieu == "toi" else pc.mau("mau_sang"))
    cm = pc.mau("mau_chu_toi") if kieu == "sang" else (pc.mau("mau_chu_nhan") if kieu == "mau" else pc.mau("mau_sang"))
    return chip(pc, s, nd.get("chu", ""), nen, cm, nd.get("icon"), co=nd.get("co", 64))


@dk("the-viec", dong=True, mo_ta="Lưới thẻ việc bật lần lượt theo lời (muc[].tu), có thể gạch ngang (gach_tu)",
    vi_du={"cot": 3, "muc": [{"chu": "Viết bài", "icon": "viet"}, {"chu": "Làm hình", "icon": "anh"}, {"chu": "Dựng video", "icon": "video"},
                              {"chu": "Quảng cáo", "icon": "loa"}, {"chu": "Trả lời khách", "icon": "chat"}]})
def m_the_viec(nd, pc, t, s):
    ds = []
    for m in nd.get("muc", []):
        g = tien(t, m.get("gach_tu", nd.get("gach_tu")), 0.3) if (m.get("gach_tu") or nd.get("gach_tu")) else 0
        ds.append(bat_len(chip(pc, s, m["chu"], ic=m.get("icon"), co=nd.get("co", 42), gach=g), tien(t, m.get("tu"))))
    return xep_luoi(ds, nd.get("cot", 3), int(4 * s))


@dk("dau-moc", mo_ta="Con dấu đóng mạnh (QUÁ TẢI!, SAI LẦM!, ĐÃ XONG)", vi_du={"chu": "QUÁ TẢI!", "xoay": -7})
def m_dau_moc(nd, pc, t, s):
    f = font(pc, "dam", nd.get("co", 92) * s); chu = nd.get("chu", "")
    w = int(f.getlength(chu) + 80 * s); h = int(150 * s)
    im = Image.new("RGBA", (w + 20, h + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((10, 10, w + 10, h + 10), int(18 * s), fill=pc.mau("mau_chinh", 235), outline=pc.mau("mau_sang"), width=int(8 * s))
    d.text((im.width / 2, im.height / 2 + 4 * s), chu, font=f, fill=pc.mau("mau_chu_nhan"), anchor="mm")
    return im.rotate(nd.get("xoay", -7), resample=Image.BICUBIC, expand=True)


@dk("the-icon", mo_ta="Icon lớn + 2 dòng chữ (giải thích 1 ý)", vi_du={"icon": "robot", "dong1": "GIAO BỚT VIỆC CHO", "dong2": "AI AGENT"})
def m_the_icon(nd, pc, t, s):
    kieu = nd.get("kieu", "sang")
    nen = pc.mau("mau_sang") if kieu == "sang" else pc.mau("mau_toi", 240)
    c1 = pc.mau("mau_chu_toi") if kieu == "sang" else pc.mau("mau_sang")
    im, p = the(900 * s, 270 * s, pc.d["bo_goc"] * s, nen); d = ImageDraw.Draw(im)
    e = icon(nd.get("icon", "bong-den"), 170 * s)
    if e: im.alpha_composite(e, (int(p + 40 * s), int(p + (270 * s - e.height) / 2)))
    d.text((p + 245 * s, p + 52 * s), nd.get("dong1", ""), font=vua_chu(pc, "vua", nd.get("dong1", ""), 54 * s, 620 * s), fill=c1)
    d.text((p + 240 * s, p + 118 * s), nd.get("dong2", ""), font=vua_chu(pc, "dam", nd.get("dong2", ""), 112 * s, 620 * s), fill=pc.mau("mau_chinh"))
    return im


@dk("buoc", dong=True, mo_ta="Bước số N + tiêu đề + thanh tiến trình chạy", vi_du={"so": 1, "tieu_de": "Giúp AI hiểu", "phu": "CÔNG VIỆC CỦA MÌNH"})
def m_buoc(nd, pc, t, s):
    im, p = the(900 * s, 230 * s, 30 * s, pc.mau("mau_toi", 235)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((p + 36 * s, p + 32 * s, p + 266 * s, p + 104 * s), int(36 * s), fill=pc.mau("mau_chinh"))
    d.text((p + 151 * s, p + 68 * s), f"BƯỚC {nd.get('so', 1)}", font=font(pc, "dam", 50 * s), fill=pc.mau("mau_chu_nhan"), anchor="mm")
    d.text((p + 296 * s, p + 68 * s), nd.get("tieu_de", ""), font=vua_chu(pc, "vua", nd.get("tieu_de", ""), 54 * s, 560 * s), fill=pc.mau("mau_sang"), anchor="lm")
    d.text((p + 36 * s, p + 128 * s), nd.get("phu", ""), font=vua_chu(pc, "dam", nd.get("phu", ""), 58 * s, 830 * s), fill=pc.mau("mau_sang"))
    d.rounded_rectangle((p + 36 * s, p + 200 * s, p + 864 * s, p + 214 * s), int(7 * s), fill=(70, 70, 70, 255))
    a, b = nd.get("chay_tu"), nd.get("chay_den")
    fp = ease_out((t - a) / max(0.1, b - a)) if a is not None and b is not None else 1
    if fp > 0:
        d.rounded_rectangle((p + 36 * s, p + 200 * s, p + 36 * s + 828 * s * fp, p + 214 * s), int(7 * s), fill=pc.mau("mau_chinh"))
    return im


@dk("trich-dan", mo_ta="Thẻ trích dẫn nền màu nhấn, chữ lớn", vi_du={"dong1": "XÂY BỘ NÃO AI", "dong2": "CHO DOANH NGHIỆP", "icon": "nao"})
def m_trich_dan(nd, pc, t, s):
    im, p = the(900 * s, 300 * s, pc.d["bo_goc"] * s, pc.mau("mau_chinh")); d = ImageDraw.Draw(im)
    d.text((p + 30 * s, p - 10 * s), "“", font=font(pc, "dam", 200 * s), fill=pc.mau("mau_chu_nhan", 120))
    d.text((p + 150 * s, p + 50 * s), nd.get("dong1", ""), font=vua_chu(pc, "dam", nd.get("dong1", ""), 96 * s, 600 * s), fill=pc.mau("mau_chu_nhan"))
    d.text((p + 154 * s, p + 178 * s), nd.get("dong2", ""), font=vua_chu(pc, "vua", nd.get("dong2", ""), 62 * s, 560 * s), fill=pc.mau("mau_chu_nhan"))
    e = icon(nd.get("icon"), 120 * s) if nd.get("icon") else None
    if e: im.alpha_composite(e, (int(p + 900 * s - 145 * s), int(p + 150 * s)))
    return im


@dk("checklist", dong=True, mo_ta="Danh sách tick đỏ theo lời; đổi tiêu đề khi đủ (doi_tu)",
    vi_du={"tieu_de": "BỘ NÃO AI CỦA DOANH NGHIỆP", "tieu_de_sau": "BỘ KIẾN THỨC DÙNG CHUNG", "doi_tu": 0,
           "muc": [{"chu": "Sản phẩm"}, {"chu": "Giá bán"}, {"chu": "Khách hàng mục tiêu"}, {"chu": "Câu hỏi thường gặp"}]})
def m_checklist(nd, pc, t, s):
    muc = nd.get("muc", []); n = len(muc)
    h = 104 * s + n * 58 * s + 20 * s
    im, p = the(880 * s, h, 30 * s, pc.mau("mau_sang", 248)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((p, p, p + 880 * s, p + 84 * s), int(30 * s), fill=pc.mau("mau_chinh")); d.rectangle((p, p + 44 * s, p + 880 * s, p + 84 * s), fill=pc.mau("mau_chinh"))
    xong = nd.get("tieu_de_sau") and nd.get("doi_tu") is not None and t >= nd["doi_tu"]
    td = (nd.get("tieu_de_sau") if xong else nd.get("tieu_de", "")).lstrip("✓✔ ").strip()
    fh = vua_chu(pc, "dam", td, 50 * s, 760 * s); tw = fh.getlength(td)
    if xong:
        dau_tick(d, p + 440 * s - tw / 2 - 30 * s, p + 44 * s, 16 * s, pc.mau("mau_chu_nhan"), max(3, int(8 * s)))
    d.text((p + 440 * s + (20 * s if xong else 0), p + 44 * s), td, font=fh, fill=pc.mau("mau_chu_nhan"), anchor="mm")
    for i, m in enumerate(muc):
        y = p + 104 * s + i * 58 * s; on = m.get("tu") is None or t >= m["tu"]
        d.rounded_rectangle((p + 40 * s, y + 4 * s, p + 84 * s, y + 48 * s), int(9 * s), fill=pc.mau("mau_chinh") if on else (225, 225, 225, 255))
        if on: d.line((p + 50 * s, y + 27 * s, p + 60 * s, y + 38 * s, p + 76 * s, y + 15 * s), fill=pc.mau("mau_chu_nhan"), width=max(3, int(7 * s)))
        d.text((p + 108 * s, y + 26 * s), m["chu"], font=vua_chu(pc, "vua", m["chu"], 44 * s, 740 * s), fill=pc.mau("mau_chu_toi") if on else pc.mau("mau_xam"), anchor="lm")
    return im


@dk("so-do-nhanh", dong=True, mo_ta="Icon trung tâm tỏa nhánh 2–4 thẻ (ve_tu: lúc vẽ nhánh)",
    vi_du={"icon": "nao", "nhanh": [{"chu": "Nội dung", "icon": "viet"}, {"chu": "Video", "icon": "video"}, {"chu": "Quảng cáo", "icon": "loa"}, {"chu": "Tư vấn", "icon": "chat"}]})
def m_so_do(nd, pc, t, s):
    W, H = int(920 * s), int(380 * s)
    im, p = the(W, H, pc.d["bo_goc"] * s, pc.mau("mau_toi", 240)); d = ImageDraw.Draw(im)
    cx, cy = p + W / 2, p + 95 * s
    e = icon(nd.get("icon", "nao"), 140 * s)
    if e: im.alpha_composite(e, (int(cx - e.width / 2), int(cy - e.height / 2)))
    nh = nd.get("nhanh", []); lp = ease_out(tien(t, nd.get("ve_tu"), 0.6))
    vt = [(p + W * 0.27, p + 245 * s), (p + W * 0.73, p + 245 * s), (p + W * 0.27, p + 330 * s), (p + W * 0.73, p + 330 * s)]
    if len(nh) == 3: vt = [(p + W * 0.18, p + 290 * s), (p + W * 0.5, p + 290 * s), (p + W * 0.82, p + 290 * s)]
    if len(nh) == 2: vt = [(p + W * 0.27, p + 290 * s), (p + W * 0.73, p + 290 * s)]
    for (x, y) in vt[:len(nh)]:
        if lp > 0: d.line((cx, cy + 70 * s, cx + (x - cx) * lp, cy + 70 * s + (y - 30 * s - cy - 70 * s) * lp), fill=pc.mau("mau_chinh"), width=max(3, int(8 * s)))
    for i, (m, (x, y)) in enumerate(zip(nh, vt)):
        c = bat_len(chip(pc, s, m["chu"], ic=m.get("icon"), co=34), tien(t, (nd.get("ve_tu") or 0) + 0.35 + 0.12 * i) if nd.get("ve_tu") is not None else 1)
        im.alpha_composite(c, (int(x - c.width / 2), int(y - c.height / 2)))
    return im


@dk("the-nhom", dong=True, mo_ta="Thẻ đầu mục (nhãn nhỏ + tiêu đề + icon) và các việc con bật theo lời",
    vi_du={"nhan": "AGENT", "tieu_de": "NỘI DUNG", "icon": "viet", "kieu": "toi", "muc": [{"chu": "Viết bài"}, {"chu": "Thiết kế hình"}, {"chu": "Lên lịch Fanpage"}]})
def m_the_nhom(nd, pc, t, s):
    toi = nd.get("kieu", "toi") == "toi"
    nen = pc.mau("mau_toi", 238) if toi else pc.mau("mau_sang", 245)
    W = int(920 * s); H = int(190 * s + ((len(nd.get("muc", [])) + 1) // 2) * 92 * s + 10 * s)
    im, p = the(W, H, pc.d["bo_goc"] * s, nen); d = ImageDraw.Draw(im)
    if toi: d.rectangle((p, p + 24 * s, p + 18 * s, p + 160 * s), fill=pc.mau("mau_chinh"))
    else: d.rectangle((p + W - 18 * s, p + 24 * s, p + W, p + 160 * s), fill=pc.mau("mau_chinh"))
    e = icon(nd.get("icon", "sao"), 120 * s)
    if e: im.alpha_composite(e, (int(p + 50 * s), int(p + 30 * s)))
    d.text((p + 200 * s, p + 40 * s), nd.get("nhan", ""), font=font(pc, "vua", 46 * s), fill=pc.mau("mau_chinh"))
    d.text((p + 198 * s, p + 82 * s), nd.get("tieu_de", ""), font=vua_chu(pc, "dam", nd.get("tieu_de", ""), 78 * s, 680 * s),
           fill=pc.mau("mau_sang") if toi else pc.mau("mau_chu_toi"))
    ds = []
    for m in nd.get("muc", []):
        c = chip(pc, s, m["chu"], pc.mau("mau_chinh") if toi else pc.mau("mau_toi"), pc.mau("mau_chu_nhan") if toi else pc.mau("mau_sang"), co=38)
        ds.append(bat_len(c, tien(t, m.get("tu"))))
    g = xep_luoi(ds, 2, int(4 * s))
    im.alpha_composite(g, (int(p + (W - g.width) / 2), int(p + 168 * s)))
    return im


@dk("dem-so", dong=True, mo_ta="Số lớn chạy từ tu_so đến den_so + đơn vị + nhãn", vi_du={"tu_so": 0, "den_so": 90, "don_vi": "%", "nhan": "việc lặp lại giao cho AI"})
def m_dem_so(nd, pc, t, s):
    a, b = nd.get("chay_tu"), nd.get("chay_den")
    p_ = ease_out((t - a) / max(0.1, (b or a + 1.2) - a)) if a is not None else 1
    v = nd.get("tu_so", 0) + (nd.get("den_so", 0) - nd.get("tu_so", 0)) * p_
    so = f"{nd.get('tien_to', '')}{v:,.{nd.get('le', 0)}f}".replace(",", ".") + nd.get("don_vi", "")
    im, p = the(820 * s, 330 * s, pc.d["bo_goc"] * s, pc.mau("mau_toi", 240)); d = ImageDraw.Draw(im)
    d.text((p + 410 * s, p + 135 * s), so, font=vua_chu(pc, "dam", so, 190 * s, 760 * s), fill=pc.mau("mau_chinh"), anchor="mm")
    d.text((p + 410 * s, p + 275 * s), nd.get("nhan", ""), font=vua_chu(pc, "vua", nd.get("nhan", ""), 50 * s, 760 * s), fill=pc.mau("mau_sang"), anchor="mm")
    return im


@dk("so-sanh", dong=True, mo_ta="So sánh 2 cột TRƯỚC (đỏ ✗) – SAU (xanh ✓); cột phải hiện ở hien_tu",
    vi_du={"trai": {"tieu_de": "TỰ LÀM", "muc": ["5 việc/ngày", "Thức khuya"]}, "phai": {"tieu_de": "CÓ AI AGENT", "muc": ["Giao việc", "Chỉ duyệt"]}})
def m_so_sanh(nd, pc, t, s):
    W = int(940 * s); cw = int(440 * s)
    tr, ph = nd.get("trai", {}), nd.get("phai", {})
    n = max(len(tr.get("muc", [])), len(ph.get("muc", [])), 1); H = int(130 * s + n * 70 * s)
    im = Image.new("RGBA", (W + 60, H + 60), (0, 0, 0, 0))
    for k, (cot, x, mau, dau) in enumerate([(tr, 30, pc.mau("mau_toi", 240), "✗"), (ph, 30 + W - cw, pc.mau("mau_sang", 248), "✓")]):
        hien = 1.0 if k == 0 else tien(t, nd.get("hien_tu"), 0.3)
        if hien <= 0: continue
        c, pp = the(cw, H, 30 * s, mau); d = ImageDraw.Draw(c)
        mc = pc.mau("mau_chinh") if k == 0 else pc.mau("mau_tot")
        d.rounded_rectangle((pp, pp, pp + cw, pp + 92 * s), int(30 * s), fill=mc); d.rectangle((pp, pp + 50 * s, pp + cw, pp + 92 * s), fill=mc)
        d.text((pp + cw / 2, pp + 46 * s), cot.get("tieu_de", ""), font=vua_chu(pc, "dam", cot.get("tieu_de", ""), 48 * s, cw - 30 * s), fill=pc.mau("mau_sang"), anchor="mm")
        for i, m in enumerate(cot.get("muc", [])):
            y = pp + 130 * s + i * 70 * s
            (dau_x if k == 0 else dau_tick)(d, pp + 46 * s, y, 15 * s, mc, max(3, int(8 * s)))
            d.text((pp + 80 * s, y), m, font=vua_chu(pc, "vua", m, 40 * s, cw - 100 * s), fill=pc.mau("mau_sang") if k == 0 else pc.mau("mau_chu_toi"), anchor="lm")
        im.alpha_composite(bat_len(c, hien), (int(x - pp + 30), 30 - pp + 30))
    vs = font(pc, "dam", 60 * s); d = ImageDraw.Draw(im)
    d.ellipse((im.width / 2 - 50 * s, im.height / 2 - 50 * s, im.width / 2 + 50 * s, im.height / 2 + 50 * s), fill=pc.mau("mau_chinh"))
    d.text((im.width / 2, im.height / 2), "VS", font=vs, fill=pc.mau("mau_sang"), anchor="mm")
    return im


@dk("ten-chuc-danh", mo_ta="Thanh tên + chức danh (lower third)", vi_du={"ten": "TIÊU SANG", "chuc_danh": "Founder Học Viện TISA"})
def m_ten(nd, pc, t, s):
    f1 = font(pc, "dam", 64 * s); f2 = font(pc, "thuong", 40 * s)
    w = int(max(f1.getlength(nd.get("ten", "")), f2.getlength(nd.get("chuc_danh", ""))) + 90 * s)
    im = Image.new("RGBA", (w + 40, int(200 * s)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle((20, 20, 20 + 14 * s, 20 + 160 * s), fill=pc.mau("mau_chinh"))
    d.rounded_rectangle((20 + 24 * s, 20, w + 20, 20 + 96 * s), int(10 * s), fill=pc.mau("mau_toi", 235))
    d.text((20 + 54 * s, 20 + 48 * s), nd.get("ten", ""), font=f1, fill=pc.mau("mau_sang"), anchor="lm")
    d.rounded_rectangle((20 + 24 * s, 20 + 104 * s, 20 + 24 * s + f2.getlength(nd.get("chuc_danh", "")) + 60 * s, 20 + 160 * s), int(10 * s), fill=pc.mau("mau_chinh"))
    d.text((20 + 54 * s, 20 + 132 * s), nd.get("chuc_danh", ""), font=f2, fill=pc.mau("mau_chu_nhan"), anchor="lm")
    return im


@dk("mui-ten", dong=True, mo_ta="Mũi tên nhún chỉ vào vật + nhãn (huong: xuong|len|trai|phai)", vi_du={"chu": "BẤM VÀO ĐÂY", "huong": "xuong"})
def m_mui_ten(nd, pc, t, s):
    f = font(pc, "dam", nd.get("co", 56) * s); chu = nd.get("chu", "")
    tw = int(f.getlength(chu)); W = max(tw + 60, int(260 * s)); H = int(300 * s)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((W / 2, 40 * s), chu, font=f, fill=pc.mau("mau_sang"), anchor="mm", stroke_width=int(6 * s), stroke_fill=pc.mau("mau_toi"))
    nhun = math.sin(t * 7) * 14 * s
    cx, y0 = W / 2, 100 * s + nhun
    pts = [(cx - 40 * s, y0), (cx + 40 * s, y0), (cx + 40 * s, y0 + 90 * s), (cx + 85 * s, y0 + 90 * s), (cx, y0 + 175 * s), (cx - 85 * s, y0 + 90 * s), (cx - 40 * s, y0 + 90 * s)]
    d.polygon(pts, fill=pc.mau("mau_chinh"), outline=pc.mau("mau_sang"), width=int(6 * s))
    rot = {"xuong": 0, "len": 180, "trai": -90, "phai": 90}.get(nd.get("huong", "xuong"), 0)
    return im.rotate(rot, expand=True) if rot else im


@dk("bieu-do-cot", dong=True, mo_ta="Biểu đồ cột mọc lên (chay_tu)", vi_du={"tieu_de": "THỜI GIAN MỖI NGÀY", "don_vi": "h", "cot": [{"nhan": "Tự làm", "gia_tri": 8}, {"nhan": "Có AI", "gia_tri": 2}]})
def m_bieu_do(nd, pc, t, s):
    W, H = int(900 * s), int(560 * s)
    im, p = the(W, H, pc.d["bo_goc"] * s, pc.mau("mau_sang", 248)); d = ImageDraw.Draw(im)
    d.text((p + W / 2, p + 50 * s), nd.get("tieu_de", ""), font=vua_chu(pc, "dam", nd.get("tieu_de", ""), 52 * s, W - 60 * s), fill=pc.mau("mau_chu_toi"), anchor="mm")
    cot = nd.get("cot", []); n = max(1, len(cot)); mx = max([c["gia_tri"] for c in cot] + [1])
    bw = (W - 120 * s) / n; base = p + H - 80 * s; hmax = H - 230 * s
    for i, c in enumerate(cot):
        pp = ease_out(tien(t, (nd.get("chay_tu") or 0) + 0.18 * i, 0.8)) if nd.get("chay_tu") is not None else 1
        x0 = p + 60 * s + i * bw + bw * 0.18; x1 = x0 + bw * 0.64; hh = hmax * c["gia_tri"] / mx * pp
        mau = pc.mau("mau_chinh") if i == int(np.argmax([k["gia_tri"] for k in cot])) else pc.mau("mau_toi")
        if hh > 2: d.rounded_rectangle((x0, base - hh, x1, base), int(14 * s), fill=mau)
        gt = f"{c['gia_tri'] * pp:.{nd.get('le', 0)}f}{nd.get('don_vi', '')}"
        d.text(((x0 + x1) / 2, base - hh - 30 * s), gt, font=font(pc, "dam", 46 * s), fill=pc.mau("mau_chu_toi"), anchor="mm")
        d.text(((x0 + x1) / 2, base + 40 * s), c["nhan"], font=vua_chu(pc, "vua", c["nhan"], 38 * s, bw), fill=pc.mau("mau_chu_toi"), anchor="mm")
    return im


@dk("dong-thoi-gian", dong=True, mo_ta="Dòng thời gian 3–5 mốc sáng lần lượt", vi_du={"moc": [{"nhan": "B1", "chu": "Gom dữ liệu"}, {"nhan": "B2", "chu": "Dạy AI"}, {"nhan": "B3", "chu": "Giao việc"}]})
def m_dong_tg(nd, pc, t, s):
    moc = nd.get("moc", []); n = max(1, len(moc)); W, H = int(940 * s), int(300 * s)
    im, p = the(W, H, pc.d["bo_goc"] * s, pc.mau("mau_toi", 238)); d = ImageDraw.Draw(im)
    y = p + 110 * s; x0 = p + 150 * s; x1 = p + W - 150 * s
    d.line((x0, y, x1, y), fill=(80, 80, 80, 255), width=int(10 * s))
    on = [m.get("tu") is None or t >= m["tu"] for m in moc]
    k = sum(on)
    if k > 1: d.line((x0, y, x0 + (x1 - x0) * (k - 1) / max(1, n - 1), y), fill=pc.mau("mau_chinh"), width=int(10 * s))
    for i, m in enumerate(moc):
        x = x0 + (x1 - x0) * i / max(1, n - 1); r = 42 * s
        d.ellipse((x - r, y - r, x + r, y + r), fill=pc.mau("mau_chinh") if on[i] else (90, 90, 90, 255), outline=pc.mau("mau_sang"), width=int(5 * s))
        d.text((x, y), m.get("nhan", str(i + 1)), font=font(pc, "dam", 34 * s), fill=pc.mau("mau_sang"), anchor="mm")
        d.text((x, y + 95 * s), m.get("chu", ""), font=vua_chu(pc, "vua", m.get("chu", ""), 38 * s, min(270 * s, (x1 - x0) / max(1, n - 1) - 10 * s)), fill=pc.mau("mau_sang") if on[i] else pc.mau("mau_xam"), anchor="mm")
    return im


@dk("chu-sau-nguoi", sau_nguoi=True, mo_ta="Chữ khổng lồ nằm SAU người (cần tách chủ thể). Đặt vi_tri 'tren'", vi_du={"dong1": "AI", "dong2": "AGENT"})
def m_chu_sau(nd, pc, t, s):
    f1 = vua_chu(pc, "dam", nd.get("dong1", ""), 330 * s, 1000 * s); f2 = vua_chu(pc, "dam", nd.get("dong2", ""), 230 * s, 1000 * s)
    W = int(1040 * s); H = int(f1.size * 1.05 + (f2.size * 1.05 if nd.get("dong2") else 0) + 40)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((W / 2, f1.size * 0.55), nd.get("dong1", ""), font=f1, fill=pc.mau(nd.get("mau1", "mau_sang")), anchor="mm")
    if nd.get("dong2"): d.text((W / 2, f1.size * 1.05 + f2.size * 0.5), nd["dong2"], font=f2, fill=pc.mau(nd.get("mau2", "mau_chinh")), anchor="mm")
    return im


@dk("canh-bao", mo_ta="Băng cảnh báo ⚠ nền màu nhấn", vi_du={"chu": "ĐỪNG LÀM ĐIỀU NÀY!"})
def m_canh_bao(nd, pc, t, s):
    f = vua_chu(pc, "dam", nd.get("chu", ""), 64 * s, 700 * s)
    im, p = the(900 * s, 150 * s, 24 * s, pc.mau("mau_chinh")); d = ImageDraw.Draw(im)
    for i in range(0, int(900 * s), int(60 * s)):
        d.polygon([(p + i, p), (p + i + 30 * s, p), (p + i + 10 * s, p + 18 * s), (p + i - 20 * s, p + 18 * s)], fill=(0, 0, 0, 90))
    e = icon("canh-bao", 96 * s)
    if e: im.alpha_composite(e, (int(p + 30 * s), int(p + 30 * s)))
    d.text((p + 150 * s, p + 84 * s), nd.get("chu", ""), font=f, fill=pc.mau("mau_chu_nhan"), anchor="lm")
    return im


@dk("bong-thoai", mo_ta="Bóng thoại câu hỏi/suy nghĩ, đuôi trái hoặc phải", vi_du={"chu": "Làm sao để rảnh tay?", "duoi": "phai"})
def m_bong_thoai(nd, pc, t, s):
    f = vua_chu(pc, "dam", nd.get("chu", ""), 58 * s, 760 * s); w = int(f.getlength(nd.get("chu", "")) + 100 * s); h = int(150 * s)
    im = Image.new("RGBA", (w + 60, h + 110), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((30, 30, 30 + w, 30 + h), int(60 * s), fill=pc.mau("mau_sang"), outline=pc.mau("mau_toi"), width=int(6 * s))
    xd = 30 + w * (0.75 if nd.get("duoi", "phai") == "phai" else 0.25)
    d.polygon([(xd - 30 * s, 30 + h - 4), (xd + 30 * s, 30 + h - 4), (xd + (40 if nd.get("duoi", "phai") == "phai" else -40) * s, 30 + h + 70 * s)], fill=pc.mau("mau_sang"))
    d.text((30 + w / 2, 30 + h / 2), nd.get("chu", ""), font=f, fill=pc.mau("mau_chu_toi"), anchor="mm")
    return im


@dk("thong-bao", mo_ta="Thông báo kiểu điện thoại (tin nhắn, đơn hàng, comment)", vi_du={"ung_dung": "Zalo", "tieu_de": "Khách mới", "noi_dung": "Anh ơi tư vấn em khóa học với!", "icon": "chat"})
def m_thong_bao(nd, pc, t, s):
    W, H = int(900 * s), int(200 * s)
    im, p = the(W, H, 40 * s, (250, 250, 250, 245)); d = ImageDraw.Draw(im)
    e = icon(nd.get("icon", "thu"), 110 * s)
    if e: im.alpha_composite(e, (int(p + 30 * s), int(p + 45 * s)))
    d.text((p + 170 * s, p + 40 * s), (nd.get("ung_dung", "") + " • bây giờ").upper(), font=font(pc, "nhe", 30 * s), fill=(120, 120, 120, 255))
    d.text((p + 170 * s, p + 85 * s), nd.get("tieu_de", ""), font=vua_chu(pc, "dam", nd.get("tieu_de", ""), 46 * s, 680 * s), fill=(15, 15, 15, 255))
    d.text((p + 170 * s, p + 140 * s), nd.get("noi_dung", ""), font=vua_chu(pc, "thuong", nd.get("noi_dung", ""), 38 * s, 690 * s), fill=(60, 60, 60, 255))
    return im


@dk("go-chu", dong=True, mo_ta="Chữ hiện từng ký tự như đánh máy, có con trỏ", vi_du={"chu": "Bạn chưa cần làm tất cả cùng lúc."})
def m_go_chu(nd, pc, t, s):
    chu = nd.get("chu", ""); n = len(chu) if nd.get("tu") is None else int(max(0, t - nd["tu"]) * nd.get("toc_do", 22))
    f = vua_chu(pc, "dam", chu, 60 * s, 820 * s)
    im, p = the(900 * s, 140 * s, 24 * s, pc.mau("mau_toi", 238)); d = ImageDraw.Draw(im)
    hien = chu[:n]
    d.text((p + 40 * s, p + 70 * s), hien, font=f, fill=pc.mau("mau_sang"), anchor="lm")
    if int(t * 2) % 2 == 0 or n < len(chu):
        x = p + 44 * s + f.getlength(hien); d.rectangle((x, p + 38 * s, x + 8 * s, p + 104 * s), fill=pc.mau("mau_chinh"))
    return im


@dk("emoji-noi", dong=True, mo_ta="Icon 3D lớn nảy nhẹ (cảm xúc/nhấn ý)", vi_du={"icon": "lua", "co": 260})
def m_emoji(nd, pc, t, s):
    e = icon(nd.get("icon", "sao"), nd.get("co", 260) * s)
    if e is None:
        return Image.new("RGBA", (10, 10), (0, 0, 0, 0))
    k = 1 + 0.04 * math.sin(t * 6)
    return e.resize((int(e.width * k), int(e.height * k)), Image.BILINEAR)


@dk("nut-cta", dong=True, mo_ta="Nút kêu gọi hành động + bàn tay chỉ nhún", vi_du={"chu": "ĐĂNG KÝ HỌC THỬ", "phu": "Link ở bình luận"})
def m_cta(nd, pc, t, s):
    f = vua_chu(pc, "dam", nd.get("chu", ""), 66 * s, 760 * s); w = int(f.getlength(nd.get("chu", "")) + 120 * s); h = int(130 * s)
    im = Image.new("RGBA", (w + 80, h + int(180 * s)), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    k = 1 + 0.03 * math.sin(t * 5)
    b, pp = the(w, h, h // 2, pc.mau("mau_chinh"), pad=20, vien=(pc.mau("mau_sang"), int(6 * s)))
    ImageDraw.Draw(b).text((pp + w / 2, pp + h / 2), nd.get("chu", ""), font=f, fill=pc.mau("mau_chu_nhan"), anchor="mm")
    b = b.resize((int(b.width * k), int(b.height * k)), Image.BILINEAR); im.alpha_composite(b, ((im.width - b.width) // 2, 0))
    if nd.get("phu"):
        d.text((im.width / 2, h + 70 * s), nd["phu"], font=font(pc, "vua", 40 * s), fill=pc.mau("mau_sang"), anchor="mm", stroke_width=int(5 * s), stroke_fill=pc.mau("mau_toi"))
    e = icon("tay-chi", 110 * s)
    if e:
        e = e.rotate(-60, expand=True); im.alpha_composite(e, (int(im.width / 2 + w / 2 - 60 * s), int(h * 0.55 + abs(math.sin(t * 6)) * 18 * s)))
    return im


@dk("the-anh", mo_ta="Ảnh minh họa trong khung bo góc + chú thích (ảnh người dùng/nguồn có phép)", vi_du={"anh": "", "chu": "Ảnh minh họa"})
def m_the_anh(nd, pc, t, s):
    W, H = int(nd.get("rong", 860) * s), int(nd.get("cao", 560) * s)
    im, p = the(W + 20 * s, H + (90 * s if nd.get("chu") else 20 * s), pc.d["bo_goc"] * s, pc.mau("mau_sang"))
    if nd.get("anh") and os.path.exists(nd["anh"]):
        a = Image.open(nd["anh"]).convert("RGB"); sc = max(W / a.width, H / a.height)
        a = a.resize((int(a.width * sc) + 1, int(a.height * sc) + 1), Image.LANCZOS)
        a = a.crop(((a.width - W) // 2, (a.height - H) // 2, (a.width - W) // 2 + W, (a.height - H) // 2 + H)).convert("RGBA")
        m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, W, H), int(24 * s), fill=255); a.putalpha(m)
        im.alpha_composite(a, (int(p + 10 * s), int(p + 10 * s)))
    else:
        e = icon("anh", 200 * s)
        if e: im.alpha_composite(e, (int(p + (W + 20 * s - e.width) / 2), int(p + (H - e.height) / 2)))
    if nd.get("chu"):
        ImageDraw.Draw(im).text((p + (W + 20 * s) / 2, p + H + 55 * s), nd["chu"], font=vua_chu(pc, "vua", nd["chu"], 42 * s, W), fill=pc.mau("mau_chu_toi"), anchor="mm")
    return im


@dk("so-lon-nhan", mo_ta="Một con số/khẳng định cực lớn + dòng phụ (không chạy số)", vi_du={"so": "3", "dong": "SAI LẦM KHI MUA NHÀ"})
def m_so_lon(nd, pc, t, s):
    f1 = font(pc, "dam", 300 * s); f2 = vua_chu(pc, "dam", nd.get("dong", ""), 70 * s, 820 * s)
    W, H = int(900 * s), int(430 * s)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((W / 2, 170 * s), nd.get("so", ""), font=f1, fill=pc.mau("mau_chinh"), anchor="mm", stroke_width=int(12 * s), stroke_fill=pc.mau("mau_sang"))
    d.rounded_rectangle((W / 2 - f2.getlength(nd.get("dong", "")) / 2 - 30 * s, 330 * s, W / 2 + f2.getlength(nd.get("dong", "")) / 2 + 30 * s, 420 * s), int(16 * s), fill=pc.mau("mau_toi", 240))
    d.text((W / 2, 375 * s), nd.get("dong", ""), font=f2, fill=pc.mau("mau_sang"), anchor="mm")
    return im


@dk("chu-khoa-2-tang", mo_ta="Chữ khóa 2 tầng phát sáng: dòng nhỏ trắng + dòng lớn màu nhấn (không nền, đặt ngang ngực)",
    vi_du={"nho": "Bước đầu tiên", "lon": "XÂY DỰNG KÊNH"})
def m_chu_2_tang(nd, pc, t, s):
    f1 = vua_chu(pc, "vua", nd.get("nho", ""), 46 * s, 900 * s); f2 = vua_chu(pc, "dam", nd.get("lon", ""), 96 * s, 960 * s)
    W = int(max(f1.getlength(nd.get("nho", "")), f2.getlength(nd.get("lon", ""))) + 80 * s); H = int(f1.size * 1.3 + f2.size * 1.25 + 40 * s)
    chu = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(chu)
    d.text((W / 2, 20 * s + f1.size * 0.6), nd.get("nho", ""), font=f1, fill=pc.mau("mau_sang"), anchor="mm", stroke_width=int(4 * s), stroke_fill=(0, 0, 0, 200))
    d.text((W / 2, 20 * s + f1.size * 1.3 + f2.size * 0.6), nd.get("lon", ""), font=f2, fill=pc.mau("mau_chinh"), anchor="mm", stroke_width=int(5 * s), stroke_fill=(40, 25, 0, 230))
    if nd.get("phat_sang", True):
        a = chu.getchannel("A").filter(ImageFilter.GaussianBlur(14 * s)).point(lambda v: min(255, int(v * 1.6)))
        glow = Image.new("RGBA", (W, H), pc.mau("mau_chinh")[:3] + (0,)); glow.putalpha(a)
        nhay = 0.85 + 0.15 * math.sin(t * 5)
        glow.putalpha(glow.getchannel("A").point(lambda v: int(v * nhay)))
        glow.alpha_composite(chu); return glow
    return chu


# ================= NỀN (bố cục nền full) =================
def ve_nen(kieu, pc, W, H, t=0.0, khung=None, anh=None):
    """kieu: luoi | chuyen-mau | soc | cham | video-mo | mau | anh. Trả RGBA W x H."""
    toi = pc.mau("mau_nen") if "mau_nen" in pc.d else pc.mau("mau_toi"); chinh = pc.mau("mau_chinh")
    vh = (0, 0, 0) if (toi[0] * 299 + toi[1] * 587 + toi[2] * 114) / 1000 > 150 else (255, 255, 255)  # màu hoa văn nền
    if kieu == "video-mo" and khung is not None:
        im = Image.fromarray(khung).resize((W // 8, H // 8), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)).resize((W, H), Image.BILINEAR).convert("RGBA")
        im.alpha_composite(Image.new("RGBA", (W, H), toi[:3] + (150,)))
        return im
    if kieu == "anh" and anh and os.path.exists(anh):
        a = Image.open(anh).convert("RGB"); sc = max(W / a.width, H / a.height) * (1.06 + 0.02 * t / 5)
        a = a.resize((int(a.width * sc) + 1, int(a.height * sc) + 1), Image.LANCZOS)
        return a.crop(((a.width - W) // 2, (a.height - H) // 2, (a.width - W) // 2 + W, (a.height - H) // 2 + H)).convert("RGBA")
    im = Image.new("RGBA", (W, H), toi)
    if kieu in ("chuyen-mau", "soc", "luoi", "cham"):
        g = Image.new("L", (1, 256))
        for i in range(256): g.putpixel((0, i), int(255 * (i / 255) ** 1.6))
        lop = Image.new("RGBA", (W, H), chinh); lop.putalpha(g.resize((W, H)).point(lambda v: int(v * 0.75)))
        im.alpha_composite(lop)
    hv = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(hv); dx = int((t * 30) % 120)
    if kieu == "soc":
        for i in range(-6, W // 120 + 8):
            x = i * 120 + dx; d.polygon([(x, H), (x + 40, H), (x + 40 + H * 0.33, 0), (x + H * 0.33, 0)], fill=vh + (12,))
    if kieu == "luoi":
        for x in range(-120 + dx, W, 80): d.line((x, 0, x, H), fill=vh + (18,), width=2)
        for y in range(0, H, 80): d.line((0, y, W, y), fill=vh + (18,), width=2)
    if kieu == "cham":
        for y in range(20, H, 60):
            for x in range(20 + (y // 60 % 2) * 30, W, 60): d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=vh + (30,))
    im.alpha_composite(hv)
    if kieu == "mau":
        im = Image.new("RGBA", (W, H), chinh)
    return im


if __name__ == "__main__":
    if "--ds" in sys.argv:
        import json
        for k, v in MAU.items():
            print(f"- {k}{' (động)' if v['dong'] else ''}{' (SAU NGƯỜI)' if v['sau_nguoi'] else ''}: {v['mo_ta']}\n    ví dụ: {json.dumps(v['vi_du'], ensure_ascii=False)}")
