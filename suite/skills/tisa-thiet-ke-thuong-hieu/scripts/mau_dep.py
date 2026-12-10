# -*- coding: utf-8 -*-
"""Thư viện 12 phong cách mẫu. Mỗi phong cách tự co giãn cho mọi khổ (dọc, vuông, ngang, story, in ấn)
và luôn lấy màu, font, logo từ thuong-hieu.json, nên mẫu nào cũng đúng thương hiệu.

Dùng qua scripts/mau.py. Ở đây chỉ có:
  PHONG_CACH            danh sách phong cách (thứ tự cố định = số mẫu khách gọi: "mẫu số 3")
  khung(th, slug, W, H, hop, o)   HTML một khổ màn hình/in đơn mặt
  namecard(th, slug, nguoi)       (mặt trước, mặt sau) danh thiếp 96x61 mm có tràn lề
  noi_dung(th, hang_muc, ...)     chữ + ảnh mặc định cho mẫu
  goi_y(th)                       xếp phong cách hợp ngành/tính cách nhất
"""
from __future__ import annotations

import html
import re

from _chung import TU_DONG, bo_dau
from _thuong_hieu import ThuongHieu, chu_tren, do_sang, pha

E = html.escape

# slug: (tên, mô tả ngắn, hợp với, từ khóa không dấu để gợi ý)
PHONG_CACH = {
    "toi-gian": ("Tối giản Thụy Sĩ", "Nền sáng, lưới rõ, chữ đậm, nhiều khoảng trắng",
                 "tư vấn, công nghệ, kiến trúc, tài chính",
                 "tu van cong nghe kien truc tai chinh luat ke toan toi gian hien dai chuyen nghiep minh bach"),
    "sang-trong": ("Sang trọng tối", "Nền tối, viền chỉ mảnh màu nhấn, chữ có chân, căn giữa",
                   "bất động sản cao cấp, spa, trang sức, nhà hàng, khách sạn",
                   "bat dong san cao cap sang trong spa trang suc nha hang khach san resort uy tin dang cap vang"),
    "chia-doi": ("Chia đôi ảnh – màu", "Nửa ảnh thật, nửa khối màu chính, đường nối màu nhấn",
                 "dịch vụ, giáo dục, bất động sản, y tế",
                 "dich vu giao duc dao tao bat dong san y te nha khoa phong kham tan tam tin cay"),
    "tao-bao": ("Táo bạo chéo", "Khối màu chéo, chữ in hoa rất to, nhãn nổi",
                "bán lẻ, thể thao, khuyến mãi, sự kiện",
                "ban le the thao gym khuyen mai su kien nang dong tre trung manh me sale giam gia"),
    "tap-chi": ("Tạp chí biên tập", "Tiêu đề chữ có chân cỡ lớn, đường kẻ, số trang như tạp chí",
                "chuyên gia, thời trang, giáo dục, xuất bản",
                "chuyen gia thoi trang giao duc xuat ban sach bao chi thuong hieu ca nhan coach tinh te"),
    "hinh-hoc": ("Hình học Bauhaus", "Hình tròn, vuông, nửa tròn bằng màu thương hiệu",
                 "sáng tạo, trẻ em, sự kiện, agency",
                 "sang tao tre em su kien agency thiet ke nghe thuat giao duc mam non vui ve doc dao"),
    "kinh-mo": ("Gradient kính mờ", "Nền chuyển màu mềm, thẻ kính mờ nổi",
                "công nghệ, app, làm đẹp, mỹ phẩm",
                "cong nghe app phan mem lam dep my pham tham my hien dai tre trung sang tao"),
    "cong-nghe": ("Công nghệ lưới", "Nền tối, lưới mảnh, chữ đơn cách, ánh sáng màu nhấn",
                  "AI, phần mềm, khóa học online, tài chính số",
                  "ai tri tue nhan tao phan mem cong nghe khoa hoc online dao tao so tu dong hoa du lieu fintech"),
    "tu-nhien": ("Tự nhiên hữu cơ", "Mảng cong mềm, nền kem ấm, chữ có chân",
                 "thực phẩm, nông sản, mỹ phẩm thiên nhiên, yoga",
                 "thuc pham nong san organic huu co my pham thien nhien yoga suc khoe cafe ca phe dac san rang moc tra am ap gan gui moc mac"),
    "khung-anh": ("Khung ảnh polaroid", "Ảnh lớn trong khung trắng nghiêng, băng dán",
                  "nhà hàng, du lịch, nhiếp ảnh, cửa hàng",
                  "nha hang du lich nhiep anh cua hang quan an cafe ky niem cam xuc gan gui ca nhan"),
    "di-san": ("Di sản cổ điển", "Khung viền kép, họa tiết góc, bố cục đối xứng",
               "trà, gốm, đặc sản, truyền thống, đông y",
               "tra gom dac san truyen thong dong y co truyen lau doi di san van hoa thu cong"),
    "nhan-dan": ("Nhãn dán vui", "Thẻ viền đậm đổ bóng cứng, nhãn xoay, chấm bi",
                 "đồ uống, ăn vặt, mẹ và bé, thú cưng",
                 "do uong tra sua an vat me va be thu cung vui ve tre trung gen z hai huoc"),
}
DS = list(PHONG_CACH)          # thứ tự cố định: số mẫu = vị trí + 1


def so_sang_slug(x: str) -> str:
    x = str(x).strip()
    if x.isdigit() and 1 <= int(x) <= len(DS):
        return DS[int(x) - 1]
    if x in PHONG_CACH:
        return x
    raise SystemExit(f"Không có phong cách '{x}'. Chọn số 1-{len(DS)} hoặc: {', '.join(DS)}")


# ------------------------------------------------------------------ nội dung
def noi_dung(th: ThuongHieu, hang_muc: str = "", ghi_de: dict | None = None) -> dict:
    d = th.d
    nd = d.get("noi_dung", {}).get("mau", {}) or {}
    rieng = nd.get(hang_muc, {}) if isinstance(nd.get(hang_muc), dict) else {}
    lh = d.get("lien_he", {})
    tc = d.get("tinh_cach") or []
    qc = (d.get("anh_quang_cao") or [{}])[0]
    anh_rel = rieng.get("anh") or nd.get("anh") or d.get("anh", {}).get("mau") or qc.get("anh") or ""
    o = {
        "nhan": d.get("nganh_ten", "").split("·")[0].strip() or (tc[0] if tc else ""),
        "td": d.get("slogan") or d.get("ten", ""),
        "phu": (d.get("tom_tat") or {}).get("loi_hua", ""),
        "cta": f"Gọi {lh['dien_thoai']}" if lh.get("dien_thoai") else "Liên hệ ngay",
        "lien": " · ".join(x for x in (lh.get("web"), lh.get("dien_thoai")) if x),
        "vi_tri": rieng.get("vi_tri") or nd.get("vi_tri") or qc.get("vi_tri") or TU_DONG,
    }
    for k, kk in (("nhan", "nhan"), ("td", "tieu_de"), ("phu", "phu"), ("cta", "cta"), ("lien", "lien")):
        for nguon in (nd, rieng):
            if isinstance(nguon.get(kk), str):
                o[k] = nguon[kk]
    for k, v in (ghi_de or {}).items():
        if v is not None:
            if k == "anh":
                anh_rel = v
            else:
                o[k] = v
    o["anh"] = th.uri(anh_rel) if anh_rel else ""
    return o


def goi_y(th: ThuongHieu) -> list[str]:
    d = th.d
    chu = bo_dau(" ".join([str(d.get("nganh", "")).replace("-", " "), d.get("nganh_ten", ""), " ".join(d.get("tinh_cach") or []),
                           json_text(d.get("tom_tat"))])).lower()
    diem = {}
    for i, (s, v) in enumerate(PHONG_CACH.items()):
        tu = v[3].split()
        cum = re.findall(r"\w+ \w+ \w+|\w+ \w+", v[3])
        diem[s] = sum(2 for c in cum if c in chu) + sum(1 for t in set(tu) if re.search(rf"\b{t}\b", chu)) - i * 0.01
    return sorted(DS, key=lambda s: -diem[s])


def json_text(x) -> str:
    if isinstance(x, dict):
        return " ".join(json_text(v) for v in x.values())
    if isinstance(x, list):
        return " ".join(json_text(v) for v in x)
    return str(x or "")


# ------------------------------------------------------------------ trợ giúp
def _ban(nen: str) -> str:
    return "trang" if chu_tren(nen) == "#FFFFFF" else "den"


def _toi(m) -> str:
    """Màu nền tối của thương hiệu: màu chính nếu đủ tối, không thì màu tối."""
    return m["chinh"] if do_sang(m["chinh"]) < 0.08 else m["toi"]


def _logo(th, ban, cao, bo="ngang"):
    if th.d["logo"].get("kieu") == "anh":
        bo = "ngang"
    if th.d["logo"].get("kieu") == "chu" and bo != "bieu-tuong":
        cao *= 1.7    # logo chỉ chữ: không có biểu tượng đỡ, cần to hơn mới đọc được
    return th.logo_html(bo, ban, cao=round(cao), slogan="")


def _bt(th, ban, cao):
    """Chỉ biểu tượng (logo ghép) hoặc chữ lồng viết tắt (logo chỉ chữ); logo ảnh thì cả logo."""
    return _logo(th, ban, cao, "ngang" if th.d["logo"].get("kieu") == "anh" else "bieu-tuong")


def _anh(o, css, them=""):
    return f'<div style="position:absolute;{css};background:url({o["anh"]}) {o["vi_tri"]}/cover;{them}"></div>'


def _huong(w, h):
    r = w / h
    return "ngang" if r > 1.35 else ("doc" if r < 0.9 else "vuong")


def _u(w, h):
    return h / 68 if w / h > 1.35 else w / 100


def _box(x, y, w, h, noi, css=""):
    return f'<div style="position:absolute;left:{x:.1f}px;top:{y:.1f}px;width:{w:.1f}px;height:{h:.1f}px;{css}">{noi}</div>'


def _cot(noi, can="flex-start", doc="center", gap=0, chu="left"):
    return (f'<div style="height:100%;display:flex;flex-direction:column;justify-content:{doc};align-items:{can};'
            f'gap:{gap:.1f}px;text-align:{chu}">{noi}</div>')


def _td(o, u, mau, co=7.5, font="var(--f-td)", dam="var(--dam-td)", them=""):
    co *= 1.32 * (1 if o.get("anh") else 1.22)   # không ảnh: chữ là nhân vật chính, to hơn
    return (f'<div style="font-family:{font};font-weight:{dam};font-size:{co * u:.1f}px;line-height:1.08;color:{mau};'
            f'text-wrap:balance;letter-spacing:-.01em;{them}">{E(o["td"])}</div>')


def _phu(o, u, mau, co=2.9, them=""):
    co *= 1.25
    return f'<div style="font-size:{co * u:.1f}px;line-height:1.45;color:{mau};max-width:92%;{them}">{E(o["phu"])}</div>' if o["phu"] else ""


def _eb(o, u, mau, co=1.9, them=""):
    co *= 1.2
    return (f'<div style="font-size:{co * u:.1f}px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:{mau};{them}">'
            f'{E(o["nhan"])}</div>') if o["nhan"] else ""


def _pill(o, u, nen, chu, co=2.5, them=""):
    co *= 1.2
    return (f'<div style="display:inline-block;background:{nen};color:{chu};font-weight:700;font-size:{co * u:.1f}px;'
            f'padding:{u * 1.1:.1f}px {u * 2.6:.1f}px;border-radius:999px;white-space:nowrap;{them}">{E(o["cta"])}</div>')


def _goc(css_nen, noi, W, H):
    return f'<div style="position:relative;width:{W}px;height:{H}px;overflow:hidden;{css_nen}">{noi}</div>'


MONO = '<style>@import url("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&subset=vietnamese&display=swap");</style>'


# ------------------------------------------------------------------ 12 phong cách
def _toi_gian(th, W, H, hop, o):
    m = th.mau
    nen = m["nen"] if do_sang(m["nen"]) > .6 else "#FAFAF7"
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    dau = (_box(x, y, w, u * 4, f'<div style="display:flex;justify-content:space-between;align-items:center;height:100%">'
                f'{_logo(th, "mau", u * 3.4)}{_eb(o, u, "#7A7A7A", 1.7)}</div>')
           + f'<div style="position:absolute;left:{x}px;top:{y + u * 5.6:.1f}px;width:{w}px;height:1px;background:#0000002A"></div>')
    chu = (f'<div style="width:{u * 2.4:.1f}px;height:{u * 2.4:.1f}px;background:{m["chinh"]}"></div>'
           + _td(o, u, m["toi"], 8.2, dam=800, them="letter-spacing:-.025em")
           + _phu(o, u, "#555")
           + f'<div style="font-weight:700;font-size:{u * 2.5:.1f}px;color:{m["chinh"]};border-bottom:{u * .3:.1f}px solid {m["chinh"]};padding-bottom:{u * .3:.1f}px">{E(o["cta"])}  →</div>')
    day = y + u * 8
    if o["anh"] and hg == "ngang":
        noi = _anh(o, f"left:{x + w * .56:.1f}px;top:{day:.1f}px;width:{w * .44:.1f}px;height:{y + h - day:.1f}px") \
            + _box(x, day, w * .5, y + h - day, _cot(chu, gap=u * 2.2))
    elif o["anh"]:
        ah = h * (.42 if hg == "doc" else .36)
        noi = _anh(o, f"left:{x}px;top:{day:.1f}px;width:{w}px;height:{ah:.1f}px") \
            + _box(x, day + ah + u * 3, w, y + h - day - ah - u * 6, _cot(chu, gap=u * 2))
    else:
        noi = _box(x, day, w * (.7 if hg == "ngang" else 1), y + h - day - u * 4, _cot(chu, gap=u * 2.4))
    chan = _box(x, y + h - u * 2.4, w, u * 2.4, f'<div style="font-size:{u * 1.7:.1f}px;color:#8A8A8A;letter-spacing:.06em">{E(o["lien"])}</div>')
    return _goc(f"background:{nen}", dau + noi + chan, W, H)


def _sang_trong(th, W, H, hop, o):
    m = th.mau
    nen, vang = _toi(m), m["nhan"]
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    bg = (f"background:linear-gradient(180deg,{nen}33,{nen}55 35%,{nen}E6 62%,{nen}),url({o['anh']}) {o['vi_tri']}/cover" if o["anh"]
          else f"background:radial-gradient(ellipse at 50% 30%,{pha(nen, .12)} 0%,{nen} 70%)")
    k = min(W, H) * .035
    vien = (f'<div style="position:absolute;inset:{k:.1f}px;border:1.5px solid {vang}CC"></div>'
            f'<div style="position:absolute;inset:{k + u * .9:.1f}px;border:1px solid {vang}55"></div>')
    gach = f'<span style="display:inline-block;width:{u * 4:.1f}px;height:1px;background:{vang};vertical-align:middle;margin:0 {u:.1f}px"></span>'
    eb = f'<div style="color:{vang};font-size:{u * 1.8:.1f}px;letter-spacing:.38em;text-transform:uppercase">{gach}{E(o["nhan"])}{gach}</div>' if o["nhan"] else ""
    chu = (_logo(th, "trang", u * 3.6) + eb
           + _td(o, u, "#FFFFFF", 7.2, font="var(--f-nhan)", dam=500, them="line-height:1.15")
           + f'<div style="color:{vang};font-size:{u * 1.6:.1f}px">{gach}◆{gach}</div>'
           + _phu(o, u, "rgba(255,255,255,.82)", 2.6, "font-weight:300")
           + f'<div style="border:1px solid {vang};color:{vang};font-size:{u * 2:.1f}px;letter-spacing:.24em;text-transform:uppercase;padding:{u * 1.2:.1f}px {u * 3:.1f}px">{E(o["cta"])}</div>')
    if o["anh"] and hg == "ngang":   # ảnh có người: chữ sang nửa trái, chừa mặt
        bg = (f"background:linear-gradient(90deg,{nen} 0%,{nen}F0 45%,{nen}66 75%,{nen}22),url({o['anh']}) {o['vi_tri']}/cover")
        return _goc(bg, vien + _box(x, y, w * .55, h, _cot(chu, can="center", gap=u * 2, chu="center")), W, H)
    doc = "flex-end" if o["anh"] else "center"   # có ảnh: chữ dồn xuống dưới, không che mặt
    return _goc(bg, vien + _box(x, y, w, h, _cot(chu, can="center", doc=doc, gap=u * 2.2, chu="center")), W, H)


def _chia_doi(th, W, H, hop, o):
    m = th.mau
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    ct = chu_tren(m["chinh"])
    if hg == "ngang":
        sx = x + w * .5
        vung_anh = f"left:0;top:0;width:{sx:.1f}px;height:{H}px"
        seam = f'<div style="position:absolute;left:{sx - u * .5:.1f}px;top:0;width:{u:.1f}px;height:{H}px;background:{m["nhan"]}"></div>'
        tx, ty, tw, tht = sx + u * 4, y, x + w - sx - u * 4, h
    else:
        sy = H * (.54 if hg == "doc" else .48)
        vung_anh = f"left:0;top:0;width:{W}px;height:{sy:.1f}px"
        seam = f'<div style="position:absolute;left:0;top:{sy - u * .5:.1f}px;width:{W}px;height:{u:.1f}px;background:{m["nhan"]}"></div>'
        tx, ty, tw, tht = x, sy + u * 4, w, y + h - sy - u * 4
    if o["anh"]:
        anh = _anh(o, vung_anh)
    else:
        anh = (f'<div style="position:absolute;{vung_anh};background:{pha(m["chinh"], .88)};display:flex;align-items:center;justify-content:center">'
               f'{_bt(th, "mau", min(W, H) * .22)}</div>')
    chu = (_eb(o, u, m["nhan"]) + _td(o, u, ct, 6.8) + _phu(o, u, ct + "D0" if len(ct) == 7 else ct, 2.6)
           + f'<div style="display:flex;align-items:center;gap:{u * 3:.1f}px;flex-wrap:wrap">{_pill(o, u, m["nhan"], chu_tren(m["nhan"]))}'
           f'{_logo(th, _ban(m["chinh"]), u * 2.8)}</div>')
    return _goc(f"background:{m['chinh']}", anh + seam + _box(tx, ty, tw, tht, _cot(chu, gap=u * 2)), W, H)


def _tao_bao(th, W, H, hop, o):
    m = th.mau
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    ct = chu_tren(m["chinh"])
    if hg == "ngang":
        sx = (x + w * .58) / W * 100
        poly_anh = f"{sx:.1f}% 0,100% 0,100% 100%,{sx - 14:.1f}% 100%"
        poly_bang = f"{sx - 3:.1f}% 0,{sx + 1:.1f}% 0,{sx - 13:.1f}% 100%,{sx - 17:.1f}% 100%"
        tb = (x, y, min(w * .5, W * (sx - 20) / 100 - x), h)
    else:
        a, b = (50, 64) if hg == "doc" else (44, 58)
        poly_anh = f"0 0,100% 0,100% {a}%,0 {b}%"
        poly_bang = f"0 {b}%,100% {a}%,100% {a + 5}%,0 {b + 5}%"
        ty = H * (b + 7) / 100
        tb = (x, ty, w, y + h - ty)
    nen_anh = f"url({o['anh']}) {o['vi_tri']}/cover" if o["anh"] else f"repeating-linear-gradient(-45deg,{pha(m['chinh'], .12)} 0 {u * 1.2:.1f}px,{m['chinh']} 0 {u * 3:.1f}px)"
    lop = (f'<div style="position:absolute;inset:0;background:{nen_anh};clip-path:polygon({poly_anh})"></div>'
           f'<div style="position:absolute;inset:0;background:{m["nhan"]};clip-path:polygon({poly_bang})"></div>')
    eb = (f'<div style="display:inline-block;background:{m["toi"]};color:{m["nhan"]};font-weight:800;font-size:{u * 2:.1f}px;letter-spacing:.12em;'
          f'text-transform:uppercase;padding:{u * .7:.1f}px {u * 1.6:.1f}px;transform:rotate(-2deg)">{E(o["nhan"])}</div>') if o["nhan"] else ""
    cta = (f'<div style="background:{m["nhan"]};color:{chu_tren(m["nhan"])};font-weight:800;text-transform:uppercase;font-size:{u * 2.4:.1f}px;'
           f'padding:{u * 1.2:.1f}px {u * 2.6:.1f}px;box-shadow:{u * .6:.1f}px {u * .6:.1f}px 0 {m["toi"]}">{E(o["cta"])}</div>')
    chu = eb + _td(o, u, ct, 6.4 if hg == "ngang" else 8.6, dam=900, them="text-transform:uppercase;line-height:.98") + _phu(o, u, ct, 2.5) + cta
    lg = _box(x, y, w, u * 4, f'<div style="display:flex;justify-content:{"flex-start" if hg == "ngang" else "flex-end"}">{_logo(th, _ban(m["chinh"]) if hg == "ngang" else "trang", u * 3.2)}</div>') if hg == "ngang" or not o["anh"] else ""
    if hg != "ngang" and o["anh"]:
        lg = f'<div style="position:absolute;right:{W - x - w:.1f}px;top:{y:.1f}px;background:{m["chinh"]};padding:{u:.1f}px {u * 1.6:.1f}px">{_logo(th, _ban(m["chinh"]), u * 3)}</div>'
    tx, ty, tw, tht = tb
    if hg == "ngang":
        ty, tht = y + u * 5, h - u * 5
    return _goc(f"background:{m['chinh']}", lop + lg + _box(tx, ty, tw, tht, _cot(chu, gap=u * 2)), W, H)


def _tap_chi(th, W, H, hop, o):
    m = th.mau
    nen = m["nen"] if do_sang(m["nen"]) > .6 else "#F6F2EA"
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    import datetime
    dau = (_box(x, y, w, u * 4, f'<div style="display:flex;justify-content:space-between;align-items:center;height:100%">{_logo(th, "mau", u * 3)}'
                f'<div style="font-size:{u * 1.6:.1f}px;letter-spacing:.25em;color:{m["toi"]}">SỐ ĐẶC BIỆT · {datetime.date.today().year}</div></div>')
           + f'<div style="position:absolute;left:{x}px;top:{y + u * 5.2:.1f}px;width:{w}px;border-top:{u * .35:.1f}px solid {m["toi"]};border-bottom:1px solid {m["toi"]};height:{u * .9:.1f}px"></div>')
    td = _td(o, u, m["toi"], 8, font="var(--f-nhan)", dam=600, them="letter-spacing:-.025em;line-height:1.0")
    eb = f'<div style="font-size:{u * 1.8:.1f}px;font-weight:700;color:{m["chinh"]};letter-spacing:.2em;text-transform:uppercase">— {E(o["nhan"])}</div>' if o["nhan"] else ""
    phu = (f'<div style="font-size:{u * 2.5:.1f}px;line-height:1.55;color:#333;border-left:{u * .5:.1f}px solid {m["nhan"]};padding-left:{u * 2:.1f}px;font-style:italic;max-width:90%">'
           f'{E(o["phu"])}</div>') if o["phu"] else ""
    cta = f'<div style="font-size:{u * 2.2:.1f}px;font-weight:700;color:{m["chinh"]};text-transform:uppercase;letter-spacing:.12em">{E(o["cta"])} ›</div>'
    day = y + u * 8.5
    chan = (f'<div style="position:absolute;left:{x}px;top:{y + h - u * 3.2:.1f}px;width:{w}px;border-top:1px solid {m["toi"]}55;padding-top:{u * .8:.1f}px;'
            f'display:flex;justify-content:space-between;font-size:{u * 1.6:.1f}px;color:#555"><span>{E(o["lien"])}</span><span>01</span></div>')
    if o["anh"] and hg == "ngang":
        noi = _anh(o, f"left:{x:.1f}px;top:{day:.1f}px;width:{w * .42:.1f}px;height:{h - (day - y) - u * 4.5:.1f}px") \
            + _box(x + w * .46, day, w * .54, h - (day - y) - u * 4.5, _cot(eb + td + phu + cta, gap=u * 1.8))
    elif o["anh"]:
        anh_flex = f'<div style="flex:1;min-height:{h * .22:.1f}px;background:url({o["anh"]}) {o["vi_tri"]}/cover"></div>'
        noi = _box(x, day, w, h - (day - y) - u * 4.5,
                   f'<div style="height:100%;display:flex;flex-direction:column;gap:{u * 1.8:.1f}px">{eb}{td}{anh_flex}{phu if hg == "doc" else ""}{cta}</div>')
    else:
        noi = _box(x, day, w * (.75 if hg == "ngang" else 1), h - (day - y) - u * 4.5, _cot(eb + td + phu + cta, gap=u * 2.2))
    return _goc(f"background:{nen}", dau + noi + chan, W, H)


def _hinh_hoc(th, W, H, hop, o):
    m = th.mau
    nen = m["nen"] if do_sang(m["nen"]) > .6 else "#F7F5F0"
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    s = min(W, H)
    if hg == "ngang":
        d = H * 1.05
        hinh = (f'<div style="position:absolute;left:{W - d * .78:.1f}px;top:{-d * .2:.1f}px;width:{d:.1f}px;height:{d:.1f}px;border-radius:50%;background:{m["chinh"]}"></div>'
                f'<div style="position:absolute;left:{W - d * .95:.1f}px;top:{H - d * .3:.1f}px;width:{d * .34:.1f}px;height:{d * .34:.1f}px;background:{m["nhan"]}"></div>'
                f'<div style="position:absolute;left:{x + w * .5:.1f}px;top:{-d * .18:.1f}px;width:{d * .36:.1f}px;height:{d * .36:.1f}px;border-radius:0 0 999px 999px;background:{m["phu"]}"></div>')
        tron = (W - d * .78 + d * .5, H * .5, H * .62)
        tb = (x, y + u * 5, w * .5, h - u * 5)
    else:
        d = W * .95
        hinh = (f'<div style="position:absolute;left:{W - d * .72:.1f}px;top:{-d * .34:.1f}px;width:{d:.1f}px;height:{d:.1f}px;border-radius:50%;background:{m["chinh"]}"></div>'
                f'<div style="position:absolute;left:{-s * .05:.1f}px;top:{H * (.38 if hg == "doc" else .34):.1f}px;width:{s * .2:.1f}px;height:{s * .2:.1f}px;background:{m["nhan"]}"></div>'
                f'<div style="position:absolute;left:{W * .08:.1f}px;top:{-s * .14:.1f}px;width:{s * .3:.1f}px;height:{s * .3:.1f}px;border-radius:0 0 999px 999px;background:{m["phu"]}"></div>')
        tron = (W - d * .72 + d * .5, d * .16, s * .42)
        ty = H * (.5 if hg == "doc" else .52)
        tb = (x, ty, w, y + h - ty)
    cx, cy, dk = tron
    anh = (f'<div style="position:absolute;left:{cx - dk / 2:.1f}px;top:{cy - dk / 2:.1f}px;width:{dk:.1f}px;height:{dk:.1f}px;border-radius:50%;'
           f'background:url({o["anh"]}) {o["vi_tri"]}/cover;border:{u * .9:.1f}px solid {nen};box-shadow:0 0 0 {u * .5:.1f}px {m["nhan"]}"></div>') if o["anh"] else \
        f'<div style="position:absolute;left:{cx - dk * .3:.1f}px;top:{cy - dk * .3:.1f}px;width:{dk * .6:.1f}px;display:flex;justify-content:center">{_bt(th, _ban(m["chinh"]), dk * .42)}</div>'
    eb = (f'<div style="display:flex;align-items:center;gap:{u:.1f}px;font-size:{u * 1.9:.1f}px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:{m["chinh"]}">'
          f'<span style="width:{u * 1.6:.1f}px;height:{u * 1.6:.1f}px;border-radius:50%;background:{m["nhan"]}"></span>{E(o["nhan"])}</div>') if o["nhan"] else ""
    chu = eb + _td(o, u, m["toi"], 8, dam=800) + _phu(o, u, "#4A4A4A", 2.6) + _pill(o, u, m["toi"], "#FFFFFF")
    lg = _box(x, y, w * .5, u * 4, _logo(th, "mau", u * 3.2)) if hg == "ngang" else \
        _box(x, y + h - u * 3.4, w, u * 3.4, f'<div style="display:flex;justify-content:flex-end">{_logo(th, "mau", u * 3)}</div>')
    if hg != "ngang":
        tb = (tb[0], tb[1], tb[2], tb[3] - u * 4)
    return _goc(f"background:{nen}", hinh + anh + lg + _box(*tb, _cot(chu, gap=u * 2)), W, H)


def _kinh_mo(th, W, H, hop, o):
    m = th.mau
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    nen = (f"background:linear-gradient(180deg,{m['chinh']}10 0%,{m['chinh']}33 45%,{m['chinh']}B3 100%),url({o['anh']}) {o['vi_tri']}/cover" if o["anh"] else
           f"background:radial-gradient(circle at 18% 22%,{m['phu']} 0,transparent 42%),radial-gradient(circle at 85% 28%,{m['nhan']}CC 0,transparent 38%),"
           f"radial-gradient(circle at 60% 95%,{pha(m['chinh'], .25)} 0,transparent 45%),{m['chinh']}")
    the_css = (f"background:rgba(255,255,255,.14);backdrop-filter:blur({u * 2.2:.1f}px) saturate(150%);border:1px solid rgba(255,255,255,.38);"
               f"border-radius:{u * 3:.1f}px;padding:{u * 4:.1f}px;box-shadow:0 {u * 2:.1f}px {u * 6:.1f}px rgba(0,0,0,.18)")
    eb = (f'<div style="display:inline-block;font-size:{u * 1.8:.1f}px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:#fff;'
          f'background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:{u * .6:.1f}px {u * 1.6:.1f}px">{E(o["nhan"])}</div>') if o["nhan"] else ""
    chu = eb + _td(o, u, "#FFFFFF", 7.4) + _phu(o, u, "rgba(255,255,255,.9)", 2.6) + _pill(o, u, "#FFFFFF", m["chinh"])
    lg = _box(x, y, w, u * 4, _logo(th, "trang", u * 3.2))
    if hg == "ngang":
        the = _box(x, y + u * 5.5, w * .62, h - u * 5.5, f'<div style="height:100%;display:flex;align-items:center"><div style="{the_css}">{_cot(chu, gap=u * 1.8)}</div></div>')
    else:
        the = _box(x, y + u * 6, w, h - u * 6, f'<div style="height:100%;display:flex;align-items:flex-end"><div style="{the_css};width:100%">{_cot(chu, gap=u * 2)}</div></div>')
    return _goc(nen, lg + the, W, H)


def _cong_nghe(th, W, H, hop, o):
    m = th.mau
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    nen = pha(m["chinh"], .85, "#03050A")
    bg = (f"background:radial-gradient(circle at 82% 18%,{m['nhan']}55 0,transparent 38%),radial-gradient(circle at 8% 92%,{m['phu']}44 0,transparent 40%),"
          f"linear-gradient(rgba(255,255,255,.055) 1px,transparent 1px) 0 0/{u * 6:.1f}px {u * 6:.1f}px,"
          f"linear-gradient(90deg,rgba(255,255,255,.055) 1px,transparent 1px) 0 0/{u * 6:.1f}px {u * 6:.1f}px,{nen}")
    mono = "'JetBrains Mono',ui-monospace,monospace"
    goc = lambda l, t, bl, bt: f'<div style="position:absolute;{l};{t};width:{u * 3:.1f}px;height:{u * 3:.1f}px;{bl}:{u * .4:.1f}px solid {m["nhan"]};{bt}:{u * .4:.1f}px solid {m["nhan"]}"></div>'

    def khung_anh(css):
        return (f'<div style="position:absolute;{css}">'
                f'<div style="position:absolute;inset:{u * 1.2:.1f}px;background:url({o["anh"]}) {o["vi_tri"]}/cover;filter:saturate(1.05)"></div>'
                + goc("left:0", "top:0", "border-left", "border-top") + goc("right:0", "top:0", "border-right", "border-top")
                + goc("left:0", "bottom:0", "border-left", "border-bottom") + goc("right:0", "bottom:0", "border-right", "border-bottom") + "</div>")
    eb = f'<div style="font-family:{mono};font-size:{u * 1.9:.1f}px;color:{m["nhan"]}">// {E(o["nhan"])}</div>' if o["nhan"] else ""
    td = _td(o, u, "#FFFFFF", 7.4, dam=700, them=f"background:linear-gradient(90deg,#fff 30%,{pha(m['phu'], .45)});-webkit-background-clip:text;background-clip:text;color:transparent")
    cta = (f'<div style="font-family:{mono};font-size:{u * 2.2:.1f}px;color:#fff;border:1px solid {m["nhan"]};background:{m["nhan"]}26;'
           f'padding:{u:.1f}px {u * 2.2:.1f}px">&gt; {E(o["cta"])}<span style="color:{m["nhan"]}">_</span></div>')
    chu = eb + td + _phu(o, u, "rgba(255,255,255,.72)", 2.5) + cta
    lg = _box(x, y, w, u * 4, f'<div style="display:flex;justify-content:space-between;align-items:center">{_logo(th, "trang", u * 3)}'
              f'<span style="font-family:{mono};font-size:{u * 1.5:.1f}px;color:rgba(255,255,255,.5)">{E(o["lien"])}</span></div>')
    if hg == "ngang":
        anh = khung_anh(f"left:{x + w * .6:.1f}px;top:{y + u * 5:.1f}px;width:{w * .4:.1f}px;height:{h - u * 5:.1f}px") if o["anh"] else ""
        noi = _box(x, y + u * 5, w * (.56 if o["anh"] else .8), h - u * 5, _cot(chu, gap=u * 2))
    else:
        ah = h * (.4 if hg == "doc" else .34)
        anh = khung_anh(f"left:{x:.1f}px;top:{y + u * 6:.1f}px;width:{w:.1f}px;height:{ah:.1f}px") if o["anh"] else ""
        ty = y + u * 6 + (ah + u * 3 if o["anh"] else 0)
        noi = _box(x, ty, w, y + h - ty, _cot(chu, gap=u * 2, doc="center"))
    return _goc(bg, MONO + lg + anh + noi, W, H)


def _tu_nhien(th, W, H, hop, o):
    m = th.mau
    nen = pha(m["nhan"], .87)
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    blob = "58% 42% 63% 37% / 45% 55% 45% 55%"
    s = min(W, H)
    deco = (f'<div style="position:absolute;right:{-s * .18:.1f}px;top:{-s * .2:.1f}px;width:{s * .7:.1f}px;height:{s * .62:.1f}px;border-radius:{blob};background:{m["phu"]}38"></div>'
            f'<div style="position:absolute;left:{-s * .22:.1f}px;bottom:{-s * .24:.1f}px;width:{s * .62:.1f}px;height:{s * .58:.1f}px;border-radius:{blob};background:{m["chinh"]}1F"></div>')
    hinh_anh = "46% 54% 52% 48% / 55% 45% 55% 45%"
    eb = f'<div style="font-size:{u * 1.9:.1f}px;font-weight:600;color:{m["chinh"]};letter-spacing:.12em">❦  {E(o["nhan"])}</div>' if o["nhan"] else ""
    chu = eb + _td(o, u, m["chinh"], 7.6, font="var(--f-nhan)", dam=600) + _phu(o, u, "#4B4B44", 2.6) + _pill(o, u, m["chinh"], chu_tren(m["chinh"]))
    lg = _box(x, y, w, u * 4, _logo(th, "mau", u * 3.2))
    if hg == "ngang":
        anh = (f'<div style="position:absolute;left:{x + w * .6:.1f}px;top:{y:.1f}px;width:{w * .4:.1f}px;height:{h:.1f}px;border-radius:{hinh_anh};'
               f'background:url({o["anh"]}) {o["vi_tri"]}/cover"></div>') if o["anh"] else ""
        noi = _box(x, y + u * 5, w * .56, h - u * 5, _cot(chu, gap=u * 2))
    else:
        ah = h * (.46 if hg == "doc" else .4)
        anh = (f'<div style="position:absolute;left:{x + w * .08:.1f}px;top:{y + u * 5.5:.1f}px;width:{w * .84:.1f}px;height:{ah:.1f}px;border-radius:{hinh_anh};'
               f'background:url({o["anh"]}) {o["vi_tri"]}/cover;box-shadow:0 {u:.1f}px {u * 4:.1f}px {m["chinh"]}22"></div>') if o["anh"] else ""
        ty = y + u * 5.5 + (ah + u * 3 if o["anh"] else 0)
        noi = _box(x, ty, w, y + h - ty, _cot(chu, gap=u * 2, can="center", chu="center"))
    return _goc(f"background:{nen}", deco + anh + lg + noi, W, H)


def _khung_anh(th, W, H, hop, o):
    m = th.mau
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    bg = f"background:radial-gradient(circle at 30% 20%,{pha(m['chinh'], .14)} 0,{m['chinh']} 60%)"
    ct = chu_tren(m["chinh"])

    def pola(css, xoay, pw, ph):
        ben_trong = (f'<div style="width:100%;height:{ph * .8:.1f}px;background:url({o["anh"]}) {o["vi_tri"]}/cover"></div>' if o["anh"] else
                     f'<div style="width:100%;height:{ph * .8:.1f}px;background:{pha(m["chinh"], .86)};display:flex;align-items:center;justify-content:center">{_bt(th, "mau", ph * .34)}</div>')
        return (f'<div style="position:absolute;{css};width:{pw:.1f}px;height:{ph:.1f}px;background:#FDFDFB;padding:{pw * .04:.1f}px {pw * .04:.1f}px 0;'
                f'transform:rotate({xoay}deg);box-shadow:0 {u * 1.5:.1f}px {u * 4:.1f}px rgba(0,0,0,.35)">{ben_trong}'
                f'<div style="height:{ph * .2 - pw * .04:.1f}px;display:flex;align-items:center;justify-content:center;font-family:var(--f-nhan);font-style:italic;'
                f'font-size:{ph * .055:.1f}px;color:{m["toi"]}">{E(o["nhan"] or th.ten())}</div>'
                f'<div style="position:absolute;left:50%;top:{-ph * .03:.1f}px;width:{pw * .3:.1f}px;height:{ph * .07:.1f}px;margin-left:{-pw * .15:.1f}px;'
                f'background:rgba(255,255,255,.55);transform:rotate({-xoay * 1.5}deg)"></div></div>')
    chu_k = _td(o, u, ct, 7) + _phu(o, u, ct, 2.6, "opacity:.88") + _pill(o, u, m["nhan"], chu_tren(m["nhan"]))
    lg = _logo(th, _ban(m["chinh"]), u * 3)
    if hg == "ngang":
        ph = min(h * .98, w * .4 / .95)
        anh = pola(f"left:{x + w * .58:.1f}px;top:{y + (h - ph) / 2:.1f}px", 3, ph * .95, ph)
        noi = _box(x, y, w * .54, h, _cot(lg + chu_k, gap=u * 2))
    else:
        pw = w * (.8 if hg == "doc" else .62)
        ph = pw * 1.05
        anh = pola(f"left:{x + (w - pw) / 2:.1f}px;top:{y + u * 6:.1f}px", -3, pw, ph)
        ty = y + u * 6 + ph + u * 4
        noi = _box(x, y, w, u * 4, f'<div style="display:flex;justify-content:center">{lg}</div>') + \
            _box(x, ty, w, y + h - ty, _cot(chu_k, can="center", gap=u * 1.8, chu="center"))
    return _goc(bg, anh + noi, W, H)


def _di_san(th, W, H, hop, o):
    m = th.mau
    nen = pha(m["nhan"], .9) if do_sang(m["nen"]) > .85 else m["nen"]
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    k = min(W, H) * .03
    goc = "".join(f'<div style="position:absolute;{a}:{k + u * .2:.1f}px;{b}:{k + u * .2:.1f}px;width:{u * 3.4:.1f}px;height:{u * 3.4:.1f}px;'
                  f'background:{nen};color:{m["nhan"]};font-size:{u * 3:.1f}px;line-height:{u * 3.4:.1f}px;text-align:center">❖</div>'
                  for a in ("left", "right") for b in ("top", "bottom"))
    vien = (f'<div style="position:absolute;inset:{k:.1f}px;border:{u * .45:.1f}px solid {m["chinh"]}"></div>'
            f'<div style="position:absolute;inset:{k + u * 1.4:.1f}px;border:1px solid {m["chinh"]}"></div>' + goc)
    gach = f'<span style="display:inline-block;width:{u * 5:.1f}px;height:1px;background:{m["chinh"]};vertical-align:middle;margin:0 {u * 1.2:.1f}px"></span>'
    eb = f'<div style="font-size:{u * 1.8:.1f}px;letter-spacing:.3em;text-transform:uppercase;color:{m["chinh"]}">{gach}{E(o["nhan"])}{gach}</div>' if o["nhan"] else ""
    cta = (f'<div style="background:{m["chinh"]};color:{chu_tren(m["chinh"])};font-size:{u * 2:.1f}px;letter-spacing:.2em;text-transform:uppercase;'
           f'padding:{u * 1.2:.1f}px {u * 3.2:.1f}px">{E(o["cta"])}</div>')
    chu = (eb + _td(o, u, m["chinh"], 7.2, font="var(--f-nhan)", dam=600, them="line-height:1.12")
           + f'<div style="color:{m["nhan"]};font-size:{u * 2:.1f}px">✦</div>' + _phu(o, u, "#4A4540", 2.5, "font-style:italic") + cta)
    vom = "border-radius:999px 999px 0 0"
    if hg == "ngang":
        aw = h * .72
        anh = (f'<div style="position:absolute;left:{x + w * .04:.1f}px;top:{y + h * .06:.1f}px;width:{aw:.1f}px;height:{h * .88:.1f}px;{vom};'
               f'background:url({o["anh"]}) {o["vi_tri"]}/cover;outline:{u * .4:.1f}px solid {m["nhan"]};outline-offset:{u * .8:.1f}px"></div>') if o["anh"] else ""
        lx = x + w * .04 + aw + u * 4 if o["anh"] else x
        noi = _box(lx, y, x + w - lx, h, _cot(_logo(th, "mau", u * 3.2) + chu, can="center", gap=u * 1.6, chu="center"))
    else:
        aw, ah = w * .56, h * (.38 if hg == "doc" else .34)
        anh = (f'<div style="position:absolute;left:{x + (w - aw) / 2:.1f}px;top:{y + u * 8:.1f}px;width:{aw:.1f}px;height:{ah:.1f}px;{vom};'
               f'background:url({o["anh"]}) {o["vi_tri"]}/cover;outline:{u * .4:.1f}px solid {m["nhan"]};outline-offset:{u * .8:.1f}px"></div>') if o["anh"] else ""
        ty = y + u * 8 + (ah + u * 3.5 if o["anh"] else 0)
        noi = _box(x, y + u * 2, w, u * 4.5, f'<div style="display:flex;justify-content:center">{_logo(th, "mau", u * 3.4)}</div>') + \
            _box(x, ty, w, y + h - ty, _cot(chu, can="center", gap=u * 1.6, chu="center"))
    return _goc(f"background:{nen}", vien + anh + noi, W, H)


def _nhan_dan(th, W, H, hop, o):
    m = th.mau
    x, y, w, h = hop
    u, hg = _u(w, h), _huong(w, h)
    den = m["toi"]
    bg = f"background:radial-gradient({den}22 {u * .35:.1f}px,transparent {u * .4:.1f}px) 0 0/{u * 3.2:.1f}px {u * 3.2:.1f}px,{pha(m['nhan'], .35)}"
    vien = f"border:{u * .5:.1f}px solid {den};box-shadow:{u * 1.2:.1f}px {u * 1.2:.1f}px 0 {den};border-radius:{u * 3:.1f}px"
    nhan = (f'<div style="position:absolute;left:{x - u:.1f}px;top:{y - u * .6:.1f}px;z-index:3;background:{m["chinh"]};color:{chu_tren(m["chinh"])};'
            f'border:{u * .4:.1f}px solid {den};border-radius:999px;padding:{u * .8:.1f}px {u * 2:.1f}px;font-weight:800;font-size:{u * 2:.1f}px;'
            f'text-transform:uppercase;transform:rotate(-6deg)">★ {E(o["nhan"])}</div>') if o["nhan"] else ""
    cta = (f'<div style="display:inline-block;background:{m["chinh"]};color:{chu_tren(m["chinh"])};border:{u * .4:.1f}px solid {den};'
           f'box-shadow:{u * .6:.1f}px {u * .6:.1f}px 0 {den};border-radius:{u * 1.4:.1f}px;padding:{u * 1.1:.1f}px {u * 2.4:.1f}px;font-weight:800;font-size:{u * 2.4:.1f}px">{E(o["cta"])} →</div>')
    chu = _td(o, u, den, 7.4, dam=900) + _phu(o, u, "#333", 2.5) + f'<div style="display:flex;align-items:center;justify-content:space-between;gap:{u * 2:.1f}px;flex-wrap:wrap">{cta}{_logo(th, "mau", u * 2.8)}</div>'
    pad = u * 3.5
    if hg == "ngang":
        anh = (f'<div style="position:absolute;right:0;top:0;bottom:0;width:42%;background:url({o["anh"]}) {o["vi_tri"]}/cover;border-left:{u * .5:.1f}px solid {den}"></div>') if o["anh"] else ""
        ben = f'<div style="position:absolute;left:{pad:.1f}px;top:{pad:.1f}px;bottom:{pad:.1f}px;width:{"52%" if o["anh"] else "80%"}">{_cot(chu, gap=u * 1.8)}</div>'
    else:
        ah = h * (.5 if hg == "doc" else .42)
        anh = (f'<div style="position:absolute;left:0;right:0;top:0;height:{ah:.1f}px;background:url({o["anh"]}) {o["vi_tri"]}/cover;border-bottom:{u * .5:.1f}px solid {den}"></div>') if o["anh"] else ""
        ben = f'<div style="position:absolute;left:{pad:.1f}px;right:{pad:.1f}px;top:{(ah if o["anh"] else 0) + pad:.1f}px;bottom:{pad:.1f}px">{_cot(chu, gap=u * 1.8)}</div>'
    the = _box(x, y, w - u * 1.2, h - u * 1.2, anh + ben, f"background:#fff;overflow:hidden;{vien}")
    return _goc(bg, the + nhan, W, H)


VE = {"toi-gian": _toi_gian, "sang-trong": _sang_trong, "chia-doi": _chia_doi, "tao-bao": _tao_bao, "tap-chi": _tap_chi,
      "hinh-hoc": _hinh_hoc, "kinh-mo": _kinh_mo, "cong-nghe": _cong_nghe, "tu-nhien": _tu_nhien, "khung-anh": _khung_anh,
      "di-san": _di_san, "nhan-dan": _nhan_dan}


def khung(th: ThuongHieu, slug: str, W: int, H: int, hop: tuple, o: dict) -> str:
    return VE[slug](th, W, H, hop, o)


# ------------------------------------------------------------------ danh thiếp (mm)
def _tt(th, ng, ten, cv, chu, icon, font="var(--f-td)", can="left"):
    lh = th.d.get("lien_he", {})
    dong = [x for x in (("☎", ng.get("sdt") or lh.get("dien_thoai", "")), ("✉", ng.get("email") or lh.get("email", "")),
                        ("⌂", lh.get("web", "")), ("⌖", lh.get("dia_chi", ""))) if x[1]]
    j = "flex-start" if can == "left" else "center"
    tt = "".join(f'<div style="display:flex;gap:1.8mm;justify-content:{j}"><span style="color:{icon};width:2.8mm;text-align:center">{a}</span><span>{E(b)}</span></div>' for a, b in dong)
    return (f'<div class="td" style="font-family:{font};font-size:5mm;color:{ten};text-align:{can}">{E(ng.get("ten", ""))}</div>'
            f'<div style="font-size:2.5mm;color:{cv};font-weight:600;letter-spacing:.08em;text-transform:uppercase;margin-top:.8mm;text-align:{can}">{E(ng.get("chuc_vu", ""))}</div>'
            f'<div style="font-size:2.45mm;line-height:1.6;color:{chu};margin-top:3mm">{tt}</div>')


def namecard(th: ThuongHieu, slug: str, ng: dict) -> tuple[str, str]:
    m = th.mau
    toi, ct = _toi(m), chu_tren(m["chinh"])
    giua = lambda noi, nen, them="": f'<div style="position:absolute;inset:0;background:{nen};display:flex;align-items:center;justify-content:center;{them}">{noi}</div>'
    if slug == "toi-gian":
        t = giua(_logo(th, "mau", 60, "doc"), "#FFFFFF")
        s = (f'<div style="position:absolute;inset:0;background:#fff"><div style="position:absolute;right:7mm;top:7mm;width:4mm;height:4mm;background:{m["chinh"]}"></div>'
             f'<div style="position:absolute;left:8mm;top:9mm;right:14mm">{_tt(th, ng, m["toi"], "#888", "#333", m["chinh"])}</div></div>')
    elif slug == "sang-trong":
        v = f'<div style="position:absolute;inset:5.5mm;border:.3mm solid {m["nhan"]}"></div>'
        t = giua(v + _logo(th, "trang", 62, "doc"), toi)
        s = giua(v + f'<div style="text-align:center">{_tt(th, ng, m["nhan"], "#ffffffaa", "#ffffffdd", m["nhan"], "var(--f-nhan)", "center")}</div>', toi)
    elif slug == "chia-doi":
        t = (f'<div style="position:absolute;inset:0;background:#fff"><div style="position:absolute;left:0;top:0;bottom:0;width:40%;background:{m["chinh"]};'
             f'display:flex;align-items:center;justify-content:center">{_bt(th, _ban(m["chinh"]), 52)}</div>'
             f'<div style="position:absolute;left:40%;top:0;bottom:0;width:1.6mm;background:{m["nhan"]}"></div>'
             f'<div style="position:absolute;left:46%;right:6mm;top:0;bottom:0;display:flex;align-items:center">{_logo(th, "mau", 30, "chu")}</div></div>')
        s = (f'<div style="position:absolute;inset:0;background:#fff"><div style="position:absolute;left:0;right:0;bottom:0;height:9mm;background:{m["chinh"]}"></div>'
             f'<div style="position:absolute;left:0;right:0;bottom:9mm;height:1.2mm;background:{m["nhan"]}"></div>'
             f'<div style="position:absolute;left:8mm;top:8mm;right:8mm">{_tt(th, ng, m["chinh"], m["nhan"], "#333", m["chinh"])}</div></div>')
    elif slug == "tao-bao":
        t = (f'<div style="position:absolute;inset:0;background:{m["chinh"]}"><div style="position:absolute;inset:0;background:{m["nhan"]};clip-path:polygon(80% 0,92% 0,74% 100%,62% 100%)"></div>'
             f'<div style="position:absolute;left:0;top:0;bottom:0;width:62%;display:flex;align-items:center;justify-content:center">{_logo(th, _ban(m["chinh"]), 50, "doc")}</div></div>')
        s = (f'<div style="position:absolute;inset:0;background:#fff"><div style="position:absolute;right:0;top:0;width:30mm;height:61mm;background:{m["chinh"]};clip-path:polygon(55% 0,100% 0,100% 100%,15% 100%)"></div>'
             f'<div style="position:absolute;left:8mm;top:9mm;right:30mm">{_tt(th, ng, m["toi"], m["chinh"], "#222", m["chinh"])}</div></div>')
    elif slug == "tap-chi":
        nen = m["nen"] if do_sang(m["nen"]) > .6 else "#F6F2EA"
        r = f'<div style="position:absolute;left:7mm;right:7mm;top:7mm;border-top:.6mm solid {m["toi"]};border-bottom:.2mm solid {m["toi"]};height:1.4mm"></div><div style="position:absolute;left:7mm;right:7mm;bottom:7mm;border-top:.2mm solid {m["toi"]}"></div>'
        t = giua(r + _logo(th, "mau", 56, "doc"), nen)
        s = giua(r + f'<div style="position:absolute;left:9mm;top:12mm;right:9mm">{_tt(th, ng, m["toi"], m["chinh"], "#333", m["chinh"], "var(--f-nhan)")}</div>', nen)
    elif slug == "hinh-hoc":
        hinh = (f'<div style="position:absolute;right:-14mm;top:-16mm;width:44mm;height:44mm;border-radius:50%;background:{m["chinh"]}"></div>'
                f'<div style="position:absolute;left:-3mm;bottom:-3mm;width:14mm;height:14mm;background:{m["nhan"]}"></div>')
        t = f'<div style="position:absolute;inset:0;background:#F7F5F0">{hinh}<div style="position:absolute;left:9mm;bottom:12mm">{_logo(th, "mau", 40)}</div></div>'
        s = (f'<div style="position:absolute;inset:0;background:#F7F5F0"><div style="position:absolute;right:-8mm;bottom:-8mm;width:22mm;height:22mm;border-radius:50%;background:{m["phu"]}"></div>'
             f'<div style="position:absolute;left:8mm;top:9mm;right:16mm">{_tt(th, ng, m["toi"], m["chinh"], "#333", m["chinh"])}</div></div>')
    elif slug == "kinh-mo":
        nen = f"radial-gradient(circle at 20% 25%,{m['phu']} 0,transparent 50%),radial-gradient(circle at 85% 30%,{m['nhan']}CC 0,transparent 45%),{m['chinh']}"
        t = giua(_logo(th, "trang", 60, "doc"), nen)
        s = (f'<div style="position:absolute;inset:0;background:#fff"><div style="position:absolute;left:0;right:0;top:0;height:4mm;background:{nen}"></div>'
             f'<div style="position:absolute;left:8mm;top:11mm;right:8mm">{_tt(th, ng, m["chinh"], m["phu"], "#333", m["chinh"])}</div></div>')
    elif slug == "cong-nghe":
        nen = pha(m["chinh"], .85, "#03050A")
        luoi = "linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px) 0 0/4mm 4mm,linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px) 0 0/4mm 4mm"
        t = giua(_logo(th, "trang", 56, "doc"), f"radial-gradient(circle at 80% 20%,{m['nhan']}55 0,transparent 45%),{luoi},{nen}")
        s = f'<div style="position:absolute;inset:0;background:{luoi},{nen}"><div style="position:absolute;left:8mm;top:9mm;right:8mm">{_tt(th, ng, "#fff", m["nhan"], "#ffffffcc", m["nhan"])}</div></div>'
    elif slug == "tu-nhien":
        nen = pha(m["nhan"], .87)
        blob = f'<div style="position:absolute;right:-12mm;top:-14mm;width:40mm;height:36mm;border-radius:58% 42% 63% 37%/45% 55% 45% 55%;background:{m["phu"]}44"></div>'
        t = giua(blob + f'<div style="position:relative">{_logo(th, "mau", 58, "doc")}</div>', nen)
        s = f'<div style="position:absolute;inset:0;background:{nen}">{blob}<div style="position:absolute;left:8mm;top:9mm;right:10mm">{_tt(th, ng, m["chinh"], m["toi"] + "99", "#3d3d35", m["chinh"], "var(--f-nhan)")}</div></div>'
    elif slug == "khung-anh":
        t = giua(f'<div style="background:#FDFDFB;padding:3mm 3mm 7mm;transform:rotate(-3deg);box-shadow:0 1mm 3mm rgba(0,0,0,.35)">'
                 f'<div style="width:34mm;height:28mm;background:{pha(m["chinh"], .86)};display:flex;align-items:center;justify-content:center">{_bt(th, "mau", 44)}</div></div>', m["chinh"])
        s = f'<div style="position:absolute;inset:0;background:#FDFDFB"><div style="position:absolute;left:8mm;top:9mm;right:8mm">{_tt(th, ng, m["chinh"], m["nhan"], "#333", m["chinh"])}</div></div>'
    elif slug == "di-san":
        nen = pha(m["nhan"], .9)
        v = (f'<div style="position:absolute;inset:5mm;border:.5mm solid {m["chinh"]}"></div><div style="position:absolute;inset:6.4mm;border:.15mm solid {m["chinh"]}"></div>')
        t = giua(v + _logo(th, "mau", 58, "doc"), nen)
        s = giua(v + f'<div style="text-align:center">{_tt(th, ng, m["chinh"], m["nhan"], "#4A4540", m["chinh"], "var(--f-nhan)", "center")}</div>', nen)
    else:  # nhan-dan
        nen = pha(m["nhan"], .35)
        the = f"background:#fff;border:.6mm solid {m['toi']};box-shadow:1.4mm 1.4mm 0 {m['toi']};border-radius:3mm"
        t = giua(f'<div style="{the};padding:5mm 7mm">{_logo(th, "mau", 44, "doc")}</div>', nen)
        s = f'<div style="position:absolute;inset:0;background:{nen}"><div style="position:absolute;left:6mm;top:6mm;right:7.5mm;bottom:7.5mm;{the};padding:4mm 5mm">{_tt(th, ng, m["toi"], m["chinh"], "#333", m["chinh"])}</div></div>'
    return t, s
