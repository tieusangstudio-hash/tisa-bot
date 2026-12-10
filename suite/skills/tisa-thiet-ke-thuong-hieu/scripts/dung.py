#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Dựng các hạng mục nhận diện từ thuong-hieu.json bằng HTML rồi xuất PNG/PDF đúng kích thước.
Chữ tiếng Việt luôn đúng dấu vì dùng font thật, không nhờ AI vẽ chữ.

  python scripts/dung.py <thư mục dự án> <hạng mục> [hạng mục ...]
  python scripts/dung.py <thư mục dự án> tat-ca

Hạng mục:
  logo          bộ logo ghép chữ: ngang, dọc, chỉ chữ, chỉ biểu tượng × bản màu / trắng / đen (PNG nền trong) + tờ tổng hợp
  brand-board   1 trang tổng hợp nhận diện 1920x1080
  avatar        ảnh đại diện 1080x1080 (Facebook, Zalo, TikTok, YouTube, an toàn khi cắt tròn)
  bia-facebook  ảnh bìa Facebook 1640x624 (vùng an toàn cho điện thoại) + bản xem thử khung cắt
  youtube       banner kênh YouTube 2560x1440 (vùng an toàn 1546x423) + mẫu thumbnail 1280x720
  zalo          ảnh bìa Zalo OA 1500x844
  chu-ky-email  chữ ký email 1200x360 (PNG) + tệp HTML dán vào Gmail
  namecard      danh thiếp 90x55 mm, tràn lề 3 mm, 2 mặt: PDF in + PNG 300 dpi
  giay-tieu-de  giấy tiêu đề A4 (PDF + PNG xem thử)
  phong-bi      phong bì DL 220x110 mm (PDF + PNG)
  to-roi        tờ rơi A5 2 mặt (PDF + PNG)
  poster        poster A3 (PDF + PNG)
  standee       standee 60x160 cm (PDF + PNG xem thử)
  banner-ngang  băng rôn 300x100 cm (PDF + PNG xem thử)
  bai-dang      6 mẫu bài đăng 1080x1350: thông báo, khuyến mãi, kiến thức, cảm nhận, sản phẩm, câu nói
  anh-quang-cao ảnh quảng cáo/bài đăng từ ẢNH THẬT hoặc ảnh AI + chữ dựng bằng HTML, mỗi ảnh ra 4 khổ:
                dọc 1080x1350, vuông 1080x1080, ngang 1200x628, story 1080x1920 (khai trong mục "anh_quang_cao")
  cam-nang      cẩm nang thương hiệu PDF (A4 ngang) gom mọi thứ đã dựng
  css           thuong-hieu.css + thuong-hieu-logo.html để thiết kế HTML tự do (claude-design) đúng màu, font, logo

Tùy chọn: --net 1|2|3  độ nét ảnh màn hình (mặc định 2 = gấp đôi số điểm ảnh, ảnh sắc hơn khi đăng). In ấn luôn 300 dpi.

Nội dung chữ từng hạng mục lấy từ thuong-hieu.json (mục "noi_dung"); thiếu thì dùng chữ gợi ý theo tên thương hiệu.
Ảnh nền/ảnh minh họa (AI tạo hoặc ảnh thật) khai trong mục "anh" của thuong-hieu.json.
"""
from __future__ import annotations

import html
import json
import sys
from pathlib import Path

from _chung import TU_DONG, in_ra, xuat_html
from _thuong_hieu import ThuongHieu, chu_tren, cmyk, hex_rgb, pha, thang_mau, trang, tuong_phan

E = html.escape
MM = 300 / 25.4     # px ở 300 dpi trên 1 mm
NET = 1             # --net 2: xuất ảnh màn hình gấp 2 (mặc định 2), chữ và nét logo sắc hơn khi Facebook/Zalo nén lại


def _xuat(th: ThuongHieu, thu_muc: str, ten: str, noi_dung: str, rong: int, cao: int, scale=1, trong_suot=False):
    d = th.goc / thu_muc
    d.mkdir(parents=True, exist_ok=True)
    h = d / f".{ten}.html"
    h.write_text(noi_dung, encoding="utf-8")
    xuat_html(h, d / f"{ten}.png", rong, cao, scale=max(scale, NET if max(rong, cao) * NET <= 4100 else 1), trong_suot=trong_suot)
    h.unlink()
    return d / f"{ten}.png"


def _xuat_in(th: ThuongHieu, thu_muc: str, ten: str, cac_mat: list[str], rong_mm: float, cao_mm: float, css: str):
    """Ấn phẩm in: PDF đúng mm (nhiều mặt = nhiều trang) + PNG xem thử từng mặt (300 dpi, giới hạn 4000 px)."""
    d = th.goc / thu_muc
    d.mkdir(parents=True, exist_ok=True)
    page = f"{rong_mm}mm {cao_mm}mm"
    than = "".join(f'<section class="mat" style="width:{rong_mm}mm;height:{cao_mm}mm;position:relative;overflow:hidden;'
                   f'page-break-after:always">{m}</section>' for m in cac_mat)
    h = d / f".{ten}.html"
    h.write_text(trang(css, than, page=page), encoding="utf-8")
    xuat_html(h, d / f"{ten}.pdf", 1200, 800, pdf=True)
    h.unlink()
    rong_px, cao_px = rong_mm * MM, cao_mm * MM
    k = min(1.0, 4000 / max(rong_px, cao_px))
    pngs = []
    for i, m in enumerate(cac_mat, 1):
        # mm -> px CSS: 1mm = 96/25.4 px; phóng scale để đạt 300 dpi
        w_css, h_css = round(rong_mm * 96 / 25.4), round(cao_mm * 96 / 25.4)
        scale = max(1, round(300 / 96 * k))
        hm = d / f".{ten}-{i}.html"
        hm.write_text(trang(css, f'<section class="mat" style="width:{rong_mm}mm;height:{cao_mm}mm;position:relative;overflow:hidden">{m}</section>',
                            rong=w_css, cao=h_css), encoding="utf-8")
        p = d / (f"{ten}-mat-{i}.png" if len(cac_mat) > 1 else f"{ten}.png")
        xuat_html(hm, p, w_css, h_css, scale=scale)
        hm.unlink()
        pngs.append(p)
    return d / f"{ten}.pdf", pngs


def anh_doc(th: ThuongHieu, rel) -> bool:
    """Ảnh là ảnh dọc (cao hơn rộng)? Ảnh dọc đặt vào khổ ngang mà cắt kín khung sẽ phóng mặt quá to, mất trán/cằm."""
    try:
        from PIL import Image
        p = th.p(rel) if rel else None
        if p and p.exists():
            w, h = Image.open(p).size
            return h > w * 1.05
    except Exception:
        pass
    return False


def nd(th: ThuongHieu, khoa: str, mac_dinh):
    return th.d.get("noi_dung", {}).get(khoa) or mac_dinh


def anh(th: ThuongHieu, khoa: str) -> str:
    return th.uri(th.d.get("anh", {}).get(khoa))


# ================================================================== LOGO
def logo(th: ThuongHieu):
    ra = []
    for bo_cuc in ("ngang", "doc", "chu", "bieu-tuong"):
        if th.d["logo"].get("kieu") == "anh" and bo_cuc != "ngang":
            continue
        if th.d["logo"].get("kieu") == "chu" and bo_cuc == "bieu-tuong":
            continue
        for ban in ("mau", "trang", "den"):
            body = f'<div style="display:inline-block;padding:40px">{th.logo_html(bo_cuc, ban, cao=260)}</div>'
            h = trang(th.css_goc() + "body{display:inline-block}", body, trong_suot=True)
            d = th.goc / "03-logo" / "lockup"
            d.mkdir(parents=True, exist_ok=True)
            p = d / f".{bo_cuc}-{ban}.html"
            p.write_text(h, encoding="utf-8")
            out = d / f"logo-{bo_cuc}-{ban}.png"
            xuat_html(p, out, 2400, 1400, scale=1, trong_suot=True)
            p.unlink()
            _cat_trong(out)
            ra.append(out)
    # tờ tổng hợp: các bản trên nền sáng, tối, màu chính
    m = th.mau
    o = []
    for nen, ban, ten_nen in ((m["nen"], "mau", "Nền sáng"), (m["toi"], "trang", "Nền tối"), (m["chinh"], "trang" if chu_tren(m["chinh"]) == "#FFFFFF" else "den", "Nền màu chính"),
                               ("#FFFFFF", "den", "Một màu đen"), ("#EFEFEF", "mau", "Nền xám nhạt"), (m["nhan"], "trang" if chu_tren(m["nhan"]) == "#FFFFFF" else "den", "Nền màu nhấn")):
        o.append(f'<div class="o" style="background:{nen}"><div class="l">{th.logo_html("ngang", ban, cao=110)}</div>'
                 f'<span style="color:{chu_tren(nen)}">{ten_nen}</span></div>')
    bc = []
    for b in ("doc", "chu", "bieu-tuong"):
        if th.d["logo"].get("kieu") in ("anh",) or (b == "bieu-tuong" and th.d["logo"].get("kieu") == "chu"):
            continue
        bc.append(f'<div class="o" style="background:#fff"><div class="l">{th.logo_html(b, "mau", cao=110)}</div>'
                  f'<span>{ {"doc": "Bố cục dọc", "chu": "Chỉ chữ", "bieu-tuong": "Chỉ biểu tượng"}[b] }</span></div>')
    body = f'''<div class="khung"><h1 class="td">Bộ logo · {E(th.ten())}</h1><div class="luoi">{"".join(o + bc)}</div></div>'''
    css = th.css_goc() + """.khung{width:1920px;height:1440px;background:#F4F3F0;padding:60px}
h1{font-size:44px;margin-bottom:36px}.luoi{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}
.o{height:380px;border-radius:24px;display:flex;align-items:center;justify-content:center;position:relative;box-shadow:0 1px 4px #0001}
.o span{position:absolute;bottom:18px;left:24px;font-size:20px;opacity:.75}.l{transform-origin:center}"""
    ra.append(_xuat(th, "03-logo", "bo-logo-tong-hop", trang(css, body, 1920, 1440), 1920, 1440))
    return ra


def _cat_trong(p: Path):
    try:
        from PIL import Image
    except ImportError:
        return
    im = Image.open(p).convert("RGBA")
    bb = im.getchannel("A").point(lambda v: 255 if v > 4 else 0).getbbox()
    if bb:
        x0, y0, x1, y1 = bb
        le = int(max(x1 - x0, y1 - y0) * .04)
        im.crop((max(0, x0 - le), max(0, y0 - le), min(im.width, x1 + le), min(im.height, y1 + le))).save(p, optimize=True)


# ================================================================== BRAND BOARD
def brand_board(th: ThuongHieu):
    m, f = th.mau, th.font
    sw = []
    for ten, k in (("Màu chính", "chinh"), ("Màu phụ", "phu"), ("Màu nhấn", "nhan"), ("Màu nền", "nen"), ("Màu chữ", "toi")):
        h = m[k]
        r, g, b = hex_rgb(h)
        c, mm, y, kk = cmyk(h)
        sw.append(f'<div class="sw" style="background:{h};color:{chu_tren(h)}"><b>{ten}</b><span>{h}</span>'
                  f'<span>RGB {r} {g} {b}</span><span>CMYK {c} {mm} {y} {kk}</span></div>')
    thang = "".join(f'<i style="background:{v}"></i>' for v in thang_mau(m["chinh"]).values())
    tk = th.d.get("tinh_cach") or []
    tags = "".join(f"<em>{E(t)}</em>" for t in tk[:5])
    anh_mood = [a for a in (th.d.get("anh", {}).get("moodboard") or [])][:3]
    mood = "".join(f'<div class="mood" style="background-image:url({th.uri(a)})"></div>' for a in anh_mood)
    body = f'''
<div class="bb">
  <div class="trai" style="background:var(--chinh)">
    <div class="lg">{th.logo_html("doc", "trang" if chu_tren(m["chinh"]) == "#FFFFFF" else "den", cao=150)}</div>
    <div class="cuoi" style="color:var(--chu-tren-chinh)">{E(th.d.get("nganh_ten", ""))}</div>
  </div>
  <div class="phai">
    <div class="hang1">
      <div class="o trang">{th.logo_html("ngang", "mau", cao=96)}</div>
      <div class="o toi">{th.logo_html("ngang", "trang", cao=96)}</div>
    </div>
    <div class="mau">{"".join(sw)}</div>
    <div class="thang">{thang}</div>
    <div class="hang3">
      <div class="font">
        <div class="nhan">Font tiêu đề · {E(f["tieu_de"])}</div>
        <div class="td aa">Aa Ăă Đđ Ơơ</div>
        <div class="td mau-td">{E(nd(th, "cau_mau", th.d.get("slogan") or "Thương hiệu Việt chất lượng"))}</div>
        <div class="nhan" style="margin-top:22px">Font nội dung · {E(f["than"])}</div>
        <p>Chữ thân rõ ràng, dễ đọc trên điện thoại và bản in. Ắ Ặ Ẩ Ễ Ộ Ợ Ữ đ 0123456789</p>
      </div>
      <div class="tc">
        <div class="nhan">Tính cách thương hiệu</div><div class="tags">{tags}</div>
        {f'<div class="moods">{mood}</div>' if mood else _ung_dung_nho(th)}
        <div class="nut"><span class="n1">Đặt lịch ngay</span><span class="n2">Tìm hiểu thêm</span></div>
      </div>
    </div>
  </div>
</div>'''
    css = th.css_goc() + """
.bb{width:1920px;height:1080px;display:flex;background:#F7F6F3}
.trai{width:620px;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative}
.trai .cuoi{position:absolute;bottom:40px;font-size:20px;letter-spacing:.2em;text-transform:uppercase;opacity:.8}
.phai{flex:1;padding:48px 56px;display:flex;flex-direction:column;gap:22px}
.hang1{display:flex;gap:22px;height:230px}.o{flex:1;border-radius:22px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.o.trang{background:#fff;box-shadow:0 1px 4px #0001}.o.toi{background:var(--toi)}
.mau{display:flex;gap:14px;height:180px}.sw{flex:1;border-radius:18px;padding:18px;display:flex;flex-direction:column;justify-content:flex-end;font-size:15px;gap:3px;border:1px solid #0000000d}
.sw b{font-size:19px;margin-bottom:6px}
.thang{display:flex;height:22px;border-radius:12px;overflow:hidden}.thang i{flex:1}
.hang3{display:flex;gap:22px;flex:1}.font{flex:1.25;background:#fff;border-radius:22px;padding:26px 30px;overflow:hidden}
.nhan{font-size:15px;letter-spacing:.12em;text-transform:uppercase;color:#888}
.aa{font-size:92px;color:var(--chinh);margin:4px 0}.mau-td{font-size:34px}
.font p{font-size:19px;line-height:1.5;color:#444;margin-top:8px}
.tc{flex:1;background:#fff;border-radius:22px;padding:26px 30px;display:flex;flex-direction:column;gap:14px}
.tags{display:flex;flex-wrap:wrap;gap:10px}.tags em{font-style:normal;padding:8px 16px;border-radius:30px;background:var(--nen);border:1.5px solid var(--chinh);color:var(--toi);font-size:18px}
.moods{display:flex;gap:10px;flex:1}.mood{flex:1;border-radius:14px;background-size:cover;background-position:center}
.nut{display:flex;gap:12px;margin-top:auto}.nut span{padding:14px 26px;border-radius:40px;font-weight:600;font-size:18px}
.n1{background:var(--nhan);color:var(--chu-tren-nhan)}.n2{border:2px solid var(--chinh);color:var(--chinh)}"""
    return [_xuat(th, "04-mau-chu", "brand-board", trang(css, body, 1920, 1080), 1920, 1080)]


def _ung_dung_nho(th: ThuongHieu) -> str:
    """Khi chưa có ảnh moodboard: xem thử logo ở dạng ảnh đại diện tròn, biểu tượng app, favicon."""
    m = th.mau
    ban = "trang" if chu_tren(m["chinh"]) == "#FFFFFF" else "den"
    kieu = "chu" if th.d["logo"].get("kieu") == "anh" else "bieu-tuong"
    o = lambda kich, bo, nen, b, c: (f'<div style="width:{kich}px;height:{kich}px;border-radius:{bo};background:{nen};display:flex;align-items:center;'
                                     f'justify-content:center;overflow:hidden;box-shadow:0 2px 8px #0002">{th.logo_html(kieu, b, cao=c, slogan="")}</div>')
    return (f'<div style="display:flex;gap:26px;align-items:flex-end;margin-top:10px">{o(150, "50%", m["chinh"], ban, 80)}'
            f'{o(110, "26px", "#fff", "mau", 62)}{o(64, "14px", m["chinh"], ban, 36)}{o(36, "8px", "#fff", "mau", 22)}</div>'
            f'<div style="font-size:15px;color:#888">Ảnh đại diện · Biểu tượng app · Favicon</div>')


# ================================================================== MẠNG XÃ HỘI
def avatar(th: ThuongHieu):
    m = th.mau
    ra = []
    kieu = [("avatar-nen-trang", "#FFFFFF", "mau"), ("avatar-nen-mau", m["chinh"], "trang" if chu_tren(m["chinh"]) == "#FFFFFF" else "den")]
    co_bt = th.d["logo"].get("kieu") == "ghep" and th.anh_logo("mau")
    for ten, nen, ban in kieu:
        khoi = th.logo_html("bieu-tuong" if co_bt else "chu", ban, cao=520 if co_bt else 230, slogan="")
        body = f'<div style="width:1080px;height:1080px;background:{nen};display:flex;align-items:center;justify-content:center">{khoi}</div>'
        ra.append(_xuat(th, "05-mang-xa-hoi", ten, trang(th.css_goc(), body, 1080, 1080), 1080, 1080))
    # bản xem thử cắt tròn
    o = "".join(f'<div style="text-align:center"><img src="{p.resolve().as_uri()}" style="width:300px;height:300px;border-radius:50%;box-shadow:0 2px 10px #0002"><div style="margin-top:12px;font-size:20px">{p.stem}</div></div>' for p in ra)
    body = f'<div style="width:1080px;height:520px;background:#F3F2EF;display:flex;gap:80px;align-items:center;justify-content:center">{o}</div>'
    ra.append(_xuat(th, "05-mang-xa-hoi", "avatar-xem-thu-cat-tron", trang(th.css_goc(), body, 1080, 520), 1080, 520))
    return ra


def _bia(th: ThuongHieu, rong, cao, an_toan_w, an_toan_h, khoa_anh, td, phu, canh="trai"):
    m = th.mau
    nen_anh = anh(th, khoa_anh)
    lop_anh = ""
    if nen_anh and canh == "trai":
        # chữ bên trái, ảnh nằm nửa phải: người không bị chữ đè lên mặt
        nen = f"background:{m['chinh']}"
        lop_anh = (f'<div style="position:absolute;right:0;top:0;width:{rong * .47}px;height:{cao}px;background:url({nen_anh}) {TU_DONG}/cover"></div>'
                   f'<div style="position:absolute;right:{rong * .47 - rong * .12}px;top:0;width:{rong * .12}px;height:{cao}px;background:linear-gradient(90deg,{m["chinh"]},{m["chinh"]}00)"></div>')
    else:
        nen = (f"background:linear-gradient(90deg,{m['chinh']} 0%,{m['chinh']}EE 38%,{m['chinh']}55 70%,transparent),url({nen_anh}) {TU_DONG}/cover"
               if nen_anh else f"background:radial-gradient(circle at 85% 30%,{pha(m['chinh'], -0.0, m['phu'])} 0%,{m['chinh']} 55%)")
    chu = chu_tren(m["chinh"])
    ban = "trang" if chu == "#FFFFFF" else "den"
    x0, y0 = (rong - an_toan_w) / 2, (cao - an_toan_h) / 2
    trang_tri = "" if nen_anh else f'''<div style="position:absolute;right:{rong * .06}px;top:50%;transform:translateY(-50%);width:{cao * 1.1}px;height:{cao * 1.1}px;border-radius:50%;border:{cao * .02}px solid {m["nhan"]}55"></div>
<div style="position:absolute;right:{rong * .12}px;top:50%;transform:translateY(-50%);width:{cao * .7}px;height:{cao * .7}px;border-radius:50%;background:{m["nhan"]}33"></div>'''
    body = f'''<div style="width:{rong}px;height:{cao}px;position:relative;{nen};overflow:hidden">{trang_tri}{lop_anh}
<div style="position:absolute;left:{x0}px;top:{y0}px;width:{an_toan_w}px;height:{an_toan_h}px;display:flex;align-items:center;gap:{an_toan_h * .12}px;justify-content:{'flex-start' if canh == 'trai' else 'center'}">
 <div>{th.logo_html("bieu-tuong" if th.d["logo"].get("kieu") == "ghep" else "chu", ban, cao=an_toan_h * .42, slogan="")}</div>
 <div style="color:{chu};{f'max-width:{rong * .76 - x0 - an_toan_h * .55:.0f}px' if lop_anh else ''}"><div class="td" style="font-size:{an_toan_h * .2}px;text-wrap:balance">{E(td)}</div>
 <div style="font-size:{an_toan_h * .085}px;margin-top:{an_toan_h * .05}px;opacity:.9">{E(phu)}</div>
 <div style="margin-top:{an_toan_h * .08}px;display:inline-block;background:{m["nhan"]};color:{chu_tren(m["nhan"])};padding:{an_toan_h * .035}px {an_toan_h * .08}px;border-radius:99px;font-weight:600;font-size:{an_toan_h * .07}px">{E(nd(th, "lien_he_ngan", (th.d.get("lien_he", {}).get("dien_thoai") or th.d.get("lien_he", {}).get("web") or "Liên hệ ngay")))}</div></div>
</div></div>'''
    return body


def bia_facebook(th: ThuongHieu):
    td = nd(th, "bia_tieu_de", th.ten())
    phu = nd(th, "bia_phu", th.d.get("slogan", ""))
    body = _bia(th, 1640, 624, 1000, 400, "bia_facebook", td, phu)
    p = _xuat(th, "05-mang-xa-hoi", "bia-facebook-1640x624", trang(th.css_goc(), body, 1640, 624), 1640, 624)
    # xem thử khung cắt: máy tính 820x312 (tỉ lệ 2.63), điện thoại 640x360 (tỉ lệ 1.78 cắt hai bên)
    cat = f'''<div style="width:1640px;height:760px;background:#222;padding:40px;position:relative">
<img src="{p.resolve().as_uri()}" style="width:1560px;opacity:.45;position:absolute;left:40px;top:60px">
<div style="position:absolute;left:{40 + (1560 - 1560 * (624 * 16 / 9) / 1640) / 2}px;top:60px;width:{1560 * (624 * 16 / 9) / 1640}px;height:{1560 * 624 / 1640}px;overflow:hidden;outline:4px solid #4ade80">
<img src="{p.resolve().as_uri()}" style="width:1560px;margin-left:-{(1560 - 1560 * (624 * 16 / 9) / 1640) / 2}px"></div>
<div style="position:absolute;left:40px;top:{70 + 1560 * 624 / 1640}px;color:#fff;font:22px sans-serif">Viền xanh = phần hiện trên điện thoại. Chữ và logo phải nằm trong viền xanh.</div></div>'''
    p2 = _xuat(th, "05-mang-xa-hoi", "bia-facebook-xem-thu", trang(th.css_goc(), cat, 1640, 760), 1640, 760)
    return [p, p2]


def youtube(th: ThuongHieu):
    td = nd(th, "youtube_tieu_de", th.ten())
    phu = nd(th, "youtube_phu", th.d.get("slogan", ""))
    body = _bia(th, 2560, 1440, 1546, 423, "banner_youtube", td, phu, canh="giua")
    p = _xuat(th, "05-mang-xa-hoi", "banner-youtube-2560x1440", trang(th.css_goc(), body, 2560, 1440), 2560, 1440)
    m = th.mau
    nen = anh(th, "thumbnail")
    chia = bool(nen) and anh_doc(th, th.d.get("anh", {}).get("thumbnail"))   # ảnh dọc: đặt trọn bên phải, không cắt mặt
    if chia:
        nen_html = (f'<img src="{nen}" style="position:absolute;right:0;top:0;width:560px;height:720px;object-fit:cover;object-position:{nd(th, "thumbnail_vi_tri", TU_DONG)}">'
                    f'<div style="position:absolute;top:0;bottom:0;right:470px;width:90px;background:linear-gradient(90deg,{m["toi"]},{m["toi"]}00)"></div>')
    else:
        nen_html = (f'<div style="position:absolute;inset:0;background:{"url(" + nen + ") " + nd(th, "thumbnail_vi_tri", TU_DONG) + "/cover" if nen else m["toi"]}"></div>'
                    f'<div style="position:absolute;inset:0;background:linear-gradient(90deg,{m["toi"]}F2 0%,{m["toi"]}AA 45%,transparent 75%)"></div>')
    tb = f'''<div style="width:1280px;height:720px;position:relative;overflow:hidden;background:{m['toi']}">{nen_html}
<div style="position:absolute;left:64px;top:70px;width:{640 if chia else 720}px">
 <div style="display:inline-block;background:{m['nhan']};color:{chu_tren(m['nhan'])};font-weight:700;font-size:30px;padding:8px 22px;border-radius:10px">{E(nd(th, 'thumbnail_nhan', 'MỚI'))}</div>
 <div class="td" style="font-size:{84 if chia else 96}px;color:#fff;margin-top:24px;text-transform:uppercase;line-height:1.02">{E(nd(th, 'thumbnail_tieu_de', 'Tiêu đề video ngắn gọn'))}</div>
 <div style="font-size:34px;color:{m['nhan']};margin-top:18px;font-weight:600">{E(nd(th, 'thumbnail_phu', 'Dòng phụ gợi tò mò'))}</div>
</div>
<div style="position:absolute;{'left:64px' if chia else 'right:40px'};bottom:36px">{th.logo_html('ngang', 'trang', cao=70, slogan='')}</div></div>'''
    p2 = _xuat(th, "05-mang-xa-hoi", "thumbnail-youtube-mau", trang(th.css_goc(), tb, 1280, 720), 1280, 720)
    return [p, p2]


def zalo(th: ThuongHieu):
    body = _bia(th, 1500, 844, 1200, 560, "bia_zalo", nd(th, "bia_tieu_de", th.ten()), nd(th, "bia_phu", th.d.get("slogan", "")))
    return [_xuat(th, "05-mang-xa-hoi", "bia-zalo-oa-1500x844", trang(th.css_goc(), body, 1500, 844), 1500, 844)]


def chu_ky_email(th: ThuongHieu):
    lh = th.d.get("lien_he", {})
    ng = (lh.get("nguoi") or [{}])[0]
    m = th.mau
    dong = "".join(f"<div>{E(x)}</div>" for x in th.lien_he_dong()[:4])
    body = f'''<div style="width:1200px;height:360px;background:#fff;display:flex;align-items:center;padding:40px 56px;gap:48px">
<div style="padding-right:48px;border-right:4px solid {m['chinh']}">{th.logo_html('doc', 'mau', cao=120, slogan='')}</div>
<div><div class="td" style="font-size:46px;color:{m['toi']}">{E(ng.get('ten') or 'Họ và Tên')}</div>
<div style="font-size:26px;color:{m['chinh']};font-weight:600;margin:6px 0 16px">{E(ng.get('chuc_vu') or 'Chức vụ')} · {E(th.ten())}</div>
<div style="font-size:23px;line-height:1.55;color:#444">{dong}</div></div></div>'''
    p = _xuat(th, "05-mang-xa-hoi", "chu-ky-email", trang(th.css_goc(), body, 1200, 360), 1200, 360)
    html_ky = f'''<table cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;color:#222"><tr>
<td style="padding-right:16px;border-right:3px solid {m['chinh']}"><img src="LINK_ANH_LOGO" alt="{E(th.ten())}" width="110"></td>
<td style="padding-left:16px"><div style="font-size:17px;font-weight:bold">{E(ng.get('ten') or 'Họ và Tên')}</div>
<div style="font-size:13px;color:{m['chinh']};font-weight:bold">{E(ng.get('chuc_vu') or 'Chức vụ')} · {E(th.ten())}</div>
<div style="font-size:12px;line-height:1.6;color:#555">{'<br>'.join(E(x) for x in th.lien_he_dong()[:4])}</div></td></tr></table>'''
    (th.goc / "05-mang-xa-hoi" / "chu-ky-email.html").write_text(html_ky, encoding="utf-8")
    return [p, th.goc / "05-mang-xa-hoi" / "chu-ky-email.html"]


# ================================================================== IN ẤN
def _css_in(th):
    return th.css_goc() + "\n.mat{background:#fff}"


def namecard(th: ThuongHieu):
    m = th.mau
    lh = th.d.get("lien_he", {})
    nguoi = lh.get("nguoi") or [{"ten": "Họ và Tên", "chuc_vu": "Chức vụ"}]
    ra = []
    # mặt trước: logo trên nền màu chính; mặt sau: thông tin cá nhân. Kích thước có tràn lề: 96 x 61 mm, vùng chữ cách mép thành phẩm 4 mm.
    for i, ng in enumerate(nguoi[:5], 1):
        sau_nen = m["chinh"]
        truoc = f'''<div style="position:absolute;inset:0;background:{sau_nen};display:flex;align-items:center;justify-content:center">
{th.logo_html('doc', 'trang' if chu_tren(sau_nen) == '#FFFFFF' else 'den', cao=70)}</div>'''
        dt = ng.get("sdt") or lh.get("dien_thoai", "")
        em = ng.get("email") or lh.get("email", "")
        dong = [x for x in (("☎", dt), ("✉", em), ("⌂", lh.get("web", "")), ("⌖", lh.get("dia_chi", ""))) if x[1]]
        tt = "".join(f'<div style="display:flex;gap:2.2mm;align-items:flex-start"><span style="color:{m["chinh"]};width:3mm;text-align:center">{a}</span><span>{E(b)}</span></div>' for a, b in dong)
        sau = f'''<div style="position:absolute;inset:0;background:#fff">
<div style="position:absolute;left:0;top:0;bottom:0;width:7mm;background:{m['chinh']}"></div>
<div style="position:absolute;left:12mm;top:9mm;right:7mm">
 <div class="td" style="font-size:5.2mm;color:{m['toi']}">{E(ng.get('ten', ''))}</div>
 <div style="font-size:2.7mm;color:{m['chinh']};font-weight:600;letter-spacing:.06em;text-transform:uppercase;margin-top:1mm">{E(ng.get('chuc_vu', ''))}</div>
 <div style="width:10mm;height:.6mm;background:{m['nhan']};margin:3.2mm 0"></div>
 <div style="font-size:2.55mm;line-height:1.55;color:#333">{tt}</div></div>
<div style="position:absolute;right:7mm;bottom:7mm">{th.logo_html('ngang', 'mau', cao=26, slogan='')}</div></div>'''
        ten = "namecard" if len(nguoi) == 1 else f"namecard-{i}"
        pdf, pngs = _xuat_in(th, "06-in-an", ten, [truoc, sau], 96, 61, _css_in(th))
        ra += [pdf] + pngs
    return ra


def giay_tieu_de(th: ThuongHieu):
    m = th.mau
    dong = " · ".join(E(x[3:]) for x in th.lien_he_dong())
    mat = f'''<div style="position:absolute;inset:0;background:#fff">
<div style="position:absolute;left:20mm;top:16mm">{th.logo_html('ngang', 'mau', cao=48, slogan='')}</div>
<div style="position:absolute;right:20mm;top:15mm;text-align:right;font-size:2.7mm;line-height:1.55;color:#555;width:90mm">{'<br>'.join(E(x[3:]) for x in th.lien_he_dong())}</div>
<div style="position:absolute;left:20mm;right:20mm;top:44mm;height:.5mm;background:{m['chinh']}"></div>
<div style="position:absolute;left:20mm;right:20mm;top:56mm;font-size:3.6mm;line-height:1.7;color:#bbb">{E(nd(th, 'giay_mau', 'Nội dung văn bản bắt đầu ở đây. Lề trái và phải 20 mm, chữ thân cỡ 11 đến 12 pt.'))}</div>
<div style="position:absolute;left:0;right:0;bottom:0;height:12mm;background:{m['chinh']};display:flex;align-items:center;justify-content:center;color:{chu_tren(m['chinh'])};font-size:2.8mm;letter-spacing:.04em">{dong}</div>
<div style="position:absolute;left:0;right:0;bottom:12mm;height:1.5mm;background:{m['nhan']}"></div></div>'''
    pdf, pngs = _xuat_in(th, "06-in-an", "giay-tieu-de-a4", [mat], 210, 297, _css_in(th))
    return [pdf] + pngs


def phong_bi(th: ThuongHieu):
    m = th.mau
    mat = f'''<div style="position:absolute;inset:0;background:#fff">
<div style="position:absolute;left:12mm;top:10mm">{th.logo_html('ngang', 'mau', cao=40, slogan='')}</div>
<div style="position:absolute;left:12mm;top:30mm;font-size:2.7mm;line-height:1.6;color:#555">{'<br>'.join(E(x[3:]) for x in th.lien_he_dong()[:3])}</div>
<div style="position:absolute;right:0;top:0;bottom:0;width:6mm;background:{m['chinh']}"></div>
<div style="position:absolute;right:6mm;top:0;bottom:0;width:1.2mm;background:{m['nhan']}"></div>
<div style="position:absolute;left:110mm;top:60mm;width:90mm;font-size:3.4mm;color:#aaa;line-height:2.2">Kính gửi: ...............................................<br>Địa chỉ: ................................................</div></div>'''
    pdf, pngs = _xuat_in(th, "06-in-an", "phong-bi-dl", [mat], 220, 110, _css_in(th))
    return [pdf] + pngs


def _khoi_quang_cao(th, rong_mm, cao_mm, khoa, td_md, phu_md, ds_md, cta_md, doc=True):
    m = th.mau
    a = anh(th, khoa)
    s = min(rong_mm, cao_mm)
    td = nd(th, f"{khoa}_tieu_de", td_md)
    phu = nd(th, f"{khoa}_phu", phu_md)
    ds = nd(th, f"{khoa}_y", ds_md)
    cta = nd(th, f"{khoa}_cta", cta_md)
    y = "".join(f'<div style="display:flex;gap:{s * .025}mm;align-items:center;margin:{s * .013}mm 0"><span style="width:{s * .035}mm;height:{s * .035}mm;border-radius:50%;background:{m["nhan"]};flex:none"></span>{E(x)}</div>' for x in ds)
    vt = nd(th, f"{khoa}_vi_tri", TU_DONG)   # ảnh người: mặc định lấy phần trên để không cắt mắt
    # ảnh dọc (chân dung): khung ảnh cao hơn để thấy trọn đầu, mặt, vai; không cắt trán hay cằm
    cao_anh = .45 if anh_doc(th, th.d.get("anh", {}).get(khoa)) else .42
    anh_khoi = (f'<div style="flex:none;height:{cao_mm * cao_anh}mm;background:url({a}) {vt}/cover;border-radius:0 0 {s * .06}mm {s * .06}mm"></div>' if a
                else f'<div style="height:{cao_mm * .30}mm;background:linear-gradient(135deg,{m["chinh"]},{m["phu"]});border-radius:0 0 {s * .06}mm {s * .06}mm;display:flex;align-items:center;justify-content:center">{th.logo_html("doc", "trang" if chu_tren(m["chinh"]) == "#FFFFFF" else "den", cao=cao_mm * .30 * 3.78 * .34, slogan="")}</div>')
    return f'''<div style="position:absolute;inset:0;background:var(--nen);display:flex;flex-direction:column">
{anh_khoi}
<div style="padding:{s * .055}mm {s * .08}mm {s * .05}mm;flex:1;display:flex;flex-direction:column">
 <div class="td" style="font-size:{s * .09}mm;color:{m['chinh']};text-wrap:balance">{E(td)}</div>
 <div style="font-size:{s * .042}mm;margin-top:{s * .025}mm;color:#444;line-height:1.45">{E(phu)}</div>
 <div style="font-size:{s * .038}mm;margin-top:{s * .04}mm;color:#222">{y}</div>
 <div style="margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:{s * .04}mm">
  <div style="background:{m['nhan']};color:{chu_tren(m['nhan'])};font-weight:700;font-size:{s * .045}mm;padding:{s * .025}mm {s * .06}mm;border-radius:99mm;white-space:nowrap">{E(cta)}</div>
  {th.logo_html('ngang', 'mau', cao=s * .30, slogan='')}
 </div>
 <div style="font-size:{s * .03}mm;color:#666;margin-top:{s * .03}mm">{' · '.join(E(x[3:]) for x in th.lien_he_dong()[:3])}</div>
</div></div>'''


def to_roi(th: ThuongHieu):
    m = th.mau
    truoc = _khoi_quang_cao(th, 148, 210, "to_roi", th.ten(), th.d.get("slogan", ""), ["Ưu điểm nổi bật thứ nhất", "Ưu điểm nổi bật thứ hai", "Ưu điểm nổi bật thứ ba"], "Liên hệ ngay")
    dv = nd(th, "to_roi_dich_vu", [["Dịch vụ 1", "Mô tả ngắn"], ["Dịch vụ 2", "Mô tả ngắn"], ["Dịch vụ 3", "Mô tả ngắn"], ["Dịch vụ 4", "Mô tả ngắn"]])
    o = "".join(f'<div style="background:#fff;border-radius:4mm;padding:7mm 6mm;min-height:44mm;border-top:1.5mm solid {m["chinh"]}"><div class="td" style="font-size:5.5mm;color:{m["toi"]}">{E(a)}</div><div style="font-size:3.4mm;color:#555;margin-top:2mm;line-height:1.5">{E(b)}</div></div>' for a, b in dv)
    sau = f'''<div style="position:absolute;inset:0;background:{pha(m['chinh'], .93)};padding:14mm 12mm;display:flex;flex-direction:column">
<div class="td" style="font-size:9mm;color:{m['chinh']}">{E(nd(th, 'to_roi_mat_sau', 'Chúng tôi mang đến'))}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:8mm">{o}</div>
<div style="margin-top:auto;background:{m['chinh']};color:{chu_tren(m['chinh'])};border-radius:5mm;padding:7mm;display:flex;justify-content:space-between;align-items:center">
<div style="font-size:3.6mm;line-height:1.7">{'<br>'.join(E(x) for x in th.lien_he_dong()[:4])}</div>
{th.logo_html('doc', 'trang' if chu_tren(m['chinh']) == '#FFFFFF' else 'den', cao=60, slogan='')}</div></div>'''
    pdf, pngs = _xuat_in(th, "06-in-an", "to-roi-a5", [truoc, sau], 148, 210, _css_in(th))
    return [pdf] + pngs


def poster(th: ThuongHieu):
    mat = _khoi_quang_cao(th, 297, 420, "poster", nd(th, "poster_tieu_de", th.ten()), th.d.get("slogan", ""), ["Điểm nổi bật thứ nhất", "Điểm nổi bật thứ hai", "Điểm nổi bật thứ ba"], "Đăng ký ngay")
    pdf, pngs = _xuat_in(th, "06-in-an", "poster-a3", [mat], 297, 420, _css_in(th))
    return [pdf] + pngs


def standee(th: ThuongHieu):
    m = th.mau
    a = anh(th, "standee")
    ct = chu_tren(m["chinh"])
    td = nd(th, "standee_tieu_de", th.ten())
    phu = nd(th, "standee_phu", th.d.get("slogan", ""))
    ds = nd(th, "standee_y", ["Lợi ích nổi bật thứ nhất", "Lợi ích nổi bật thứ hai", "Lợi ích nổi bật thứ ba"])
    y = "".join(f'<div style="display:flex;gap:16mm;align-items:center;margin:14mm 0"><span style="width:22mm;height:22mm;border-radius:50%;background:{m["nhan"]};flex:none"></span>{E(x)}</div>' for x in ds)
    mat = f'''<div style="position:absolute;inset:0;display:flex;flex-direction:column;background:{pha(m['chinh'], .92)}">
<div style="height:{'760' if a else '820'}mm;background:{m['chinh']};color:{ct};display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 50mm;text-align:center;gap:40mm">
 {th.logo_html('bieu-tuong' if th.d['logo'].get('kieu') == 'ghep' else 'chu', 'trang' if ct == '#FFFFFF' else 'den', cao=560, slogan='')}
 <div><div class="td" style="font-size:78mm">{E(td)}</div><div style="font-size:30mm;margin-top:14mm;opacity:.9">{E(phu)}</div></div>
</div>
{f'<div style="height:330mm;margin:-60mm 50mm 0;border-radius:26mm;background:url({a}) {nd(th, 'standee_vi_tri', TU_DONG)}/cover;box-shadow:0 10mm 30mm #0003"></div>' if a else ''}
<div style="flex:1;padding:40mm 60mm 0;font-size:40mm;font-weight:500;color:{m['toi']};display:flex;flex-direction:column;justify-content:center">{y}</div>
<div style="margin:0 60mm 90mm;background:{m['nhan']};color:{chu_tren(m['nhan'])};border-radius:40mm;text-align:center;padding:22mm;font-size:32mm;font-weight:700">{E(nd(th, 'standee_cta', (th.d.get('lien_he', {}).get('dien_thoai') or 'Liên hệ ngay')))}</div>
<div style="text-align:center;font-size:18mm;color:#555;margin-bottom:60mm">{' · '.join(E(x[3:]) for x in th.lien_he_dong()[:2])}</div></div>'''
    pdf, pngs = _xuat_in(th, "06-in-an", "standee-60x160", [mat], 600, 1600, _css_in(th))
    return [pdf] + pngs


def banner_ngang(th: ThuongHieu):
    m = th.mau
    mat = f'''<div style="position:absolute;inset:0;background:{m['chinh']};color:{chu_tren(m['chinh'])};display:flex;align-items:center;padding:0 120mm;gap:120mm">
{th.logo_html('bieu-tuong' if th.d['logo'].get('kieu') == 'ghep' else 'chu', 'trang' if chu_tren(m['chinh']) == '#FFFFFF' else 'den', cao=2300, slogan='')}
<div style="flex:1"><div class="td" style="font-size:150mm">{E(nd(th, 'banner_tieu_de', th.ten()))}</div>
<div style="font-size:60mm;margin-top:30mm;opacity:.9">{E(nd(th, 'banner_phu', th.d.get('slogan', '')))}</div>
<div style="display:inline-block;margin-top:50mm;background:{m['nhan']};color:{chu_tren(m['nhan'])};font-weight:700;font-size:60mm;padding:25mm 70mm;border-radius:200mm">{E(nd(th, 'banner_cta', th.d.get('lien_he', {}).get('dien_thoai') or 'Liên hệ ngay'))}</div></div></div>'''
    pdf, pngs = _xuat_in(th, "06-in-an", "banner-ngang-300x100", [mat], 3000, 1000, _css_in(th))
    return [pdf] + pngs


# ================================================================== BÀI ĐĂNG
def bai_dang(th: ThuongHieu):
    m = th.mau
    ct = chu_tren(m["chinh"])
    ban_chinh = "trang" if ct == "#FFFFFF" else "den"
    lg_goc = lambda ban: f'<div style="position:absolute;right:56px;top:52px">{th.logo_html("ngang", ban, cao=60, slogan="")}</div>'
    chan = lambda mau: f'<div style="position:absolute;left:64px;right:64px;bottom:44px;font-size:24px;color:{mau};opacity:.85;display:flex;justify-content:space-between"><span>{E((th.d.get("lien_he", {}).get("fanpage") or th.d.get("lien_he", {}).get("web") or th.ten()))}</span><span>{E(th.d.get("lien_he", {}).get("dien_thoai", ""))}</span></div>'
    bd = th.d.get("noi_dung", {}).get("bai_dang", {})
    def g(k, kk, md):
        return (bd.get(k) or {}).get(kk) or md
    mau = []
    # 1 thông báo
    a = th.uri((bd.get("thong_bao") or {}).get("anh"))
    mau.append(("1-thong-bao", f'''<div style="width:1080px;height:1350px;position:relative;background:{m['chinh']};color:{ct};overflow:hidden">
{lg_goc(ban_chinh)}
<div style="position:absolute;left:64px;right:64px;top:190px">
<div style="font-size:30px;letter-spacing:.3em;font-weight:600;color:{m['nhan']}">{E(g('thong_bao', 'nhan', 'THÔNG BÁO'))}</div>
<div class="td" style="font-size:104px;margin-top:20px">{E(g('thong_bao', 'tieu_de', 'Lịch nghỉ lễ và giờ mở cửa mới'))}</div>
<div style="width:120px;height:8px;background:{m['nhan']};margin:44px 0 36px"></div>
<div style="font-size:38px;line-height:1.5;opacity:.92;max-width:{'100%' if a else '78%'}">{E(g('thong_bao', 'noi_dung', 'Nội dung chi tiết của thông báo, ngắn gọn trong 2 đến 3 dòng để khách đọc nhanh.'))}</div></div>
{f'<div style="position:absolute;left:64px;right:64px;bottom:130px;height:380px;border-radius:28px;background:url({a}) {TU_DONG}/cover"></div>' if a else f'<div style="position:absolute;right:-140px;bottom:-140px;width:620px;height:620px;border-radius:50%;border:40px solid {m["nhan"]}66"></div>'}
{chan(ct)}</div>'''))
    # 2 khuyến mãi
    a = th.uri((bd.get("khuyen_mai") or {}).get("anh"))
    mau.append(("2-khuyen-mai", f'''<div style="width:1080px;height:1350px;position:relative;background:{m['nen']};overflow:hidden">
<div style="position:absolute;inset:0 0 auto 0;height:760px;background:{('url(' + a + ') ' + TU_DONG + '/cover') if a else 'linear-gradient(135deg,' + m['chinh'] + ',' + m['phu'] + ')'}"></div>
{lg_goc(ban_chinh if not a else 'trang')}
<div style="position:absolute;left:64px;top:560px;width:430px;height:430px;border-radius:50%;background:{m['nhan']};color:{chu_tren(m['nhan'])};display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 20px 50px #0003">
<div style="font-size:40px;font-weight:600">{E(g('khuyen_mai', 'tren_so', 'GIẢM'))}</div><div class="td" style="font-size:150px;line-height:1">{E(g('khuyen_mai', 'so', '30%'))}</div></div>
<div style="position:absolute;left:540px;right:64px;top:800px"><div class="td" style="font-size:64px;color:{m['chinh']}">{E(g('khuyen_mai', 'tieu_de', 'Ưu đãi tháng này'))}</div>
<div style="font-size:30px;color:#444;margin-top:18px;line-height:1.45">{E(g('khuyen_mai', 'noi_dung', 'Áp dụng cho khách hàng đăng ký trước ngày 31.'))}</div></div>
<div style="position:absolute;left:64px;right:64px;bottom:120px;display:flex;justify-content:center"><div style="background:{m['chinh']};color:{ct};font-weight:700;font-size:38px;padding:24px 70px;border-radius:99px">{E(g('khuyen_mai', 'cta', 'Nhắn tin nhận ưu đãi'))}</div></div>
{chan('#555')}</div>'''))
    # 3 kiến thức (danh sách bước)
    buoc = g("kien_thuc", "y", ["Bước thứ nhất ngắn gọn", "Bước thứ hai ngắn gọn", "Bước thứ ba ngắn gọn", "Bước thứ tư ngắn gọn"])
    li = "".join(f'<div style="display:flex;gap:28px;align-items:flex-start;margin-bottom:34px"><div class="td" style="flex:none;width:84px;height:84px;border-radius:22px;background:{m["chinh"]};color:{ct};font-size:44px;display:flex;align-items:center;justify-content:center">{i}</div><div style="font-size:38px;line-height:1.35;padding-top:12px">{E(x)}</div></div>' for i, x in enumerate(buoc[:5], 1))
    mau.append(("3-kien-thuc", f'''<div style="width:1080px;height:1350px;position:relative;background:{m['nen']};color:{m['toi']};overflow:hidden">
<div style="position:absolute;left:0;top:0;width:24px;height:100%;background:{m['chinh']}"></div>{lg_goc('mau')}
<div style="position:absolute;left:84px;top:180px;font-size:28px;letter-spacing:.25em;font-weight:600;color:{m['chinh']}">{E(g('kien_thuc', 'nhan', 'MẸO HAY'))}</div>
<div class="td" style="position:absolute;left:84px;right:84px;top:236px;font-size:78px">{E(g('kien_thuc', 'tieu_de', '4 bước để đạt kết quả tốt hơn'))}</div>
<div style="position:absolute;left:84px;right:84px;top:{236 + 220}px">{li}</div>
{chan('#666')}</div>'''))
    # 4 cảm nhận khách hàng
    a = th.uri((bd.get("cam_nhan") or {}).get("anh"))
    mau.append(("4-cam-nhan", f'''<div style="width:1080px;height:1350px;position:relative;background:{pha(m['chinh'], .92)};color:{m['toi']};overflow:hidden">
{lg_goc('mau')}
<div class="td" style="position:absolute;left:64px;top:150px;font-size:260px;color:{m['nhan']};line-height:1">“</div>
<div style="position:absolute;left:96px;right:96px;top:390px;font-family:var(--f-td);font-size:56px;line-height:1.35">{E(g('cam_nhan', 'loi', 'Dịch vụ rất chu đáo, kết quả vượt mong đợi. Tôi sẽ giới thiệu cho bạn bè.'))}</div>
<div style="position:absolute;left:96px;bottom:150px;display:flex;align-items:center;gap:28px">
<div style="width:150px;height:150px;border-radius:50%;background:{('url(' + a + ') ' + TU_DONG + '/cover') if a else m['phu']};border:6px solid #fff"></div>
<div><div style="font-size:38px;font-weight:700">{E(g('cam_nhan', 'ten', 'Chị Lan Anh'))}</div><div style="font-size:28px;color:#666">{E(g('cam_nhan', 'mo_ta', 'Khách hàng tại TP.HCM'))}</div>
<div style="font-size:34px;color:{m['nhan']};letter-spacing:.1em">★★★★★</div></div></div>
{chan('#666')}</div>'''))
    # 5 giới thiệu sản phẩm
    a = th.uri((bd.get("san_pham") or {}).get("anh"))
    mau.append(("5-san-pham", f'''<div style="width:1080px;height:1350px;position:relative;background:#fff;overflow:hidden">
<div style="position:absolute;left:64px;right:64px;top:150px;height:760px;border-radius:40px;background:{('url(' + a + ') ' + TU_DONG + '/cover') if a else pha(m['phu'], .5)};display:flex;align-items:center;justify-content:center;color:#0006;font-size:30px">{'' if a else 'Ảnh sản phẩm'}</div>
{lg_goc('mau')}
<div class="td" style="position:absolute;left:64px;right:64px;top:950px;font-size:72px;color:{m['toi']}">{E(g('san_pham', 'tieu_de', 'Tên sản phẩm nổi bật'))}</div>
<div style="position:absolute;left:64px;right:420px;top:1050px;font-size:30px;color:#555;line-height:1.45">{E(g('san_pham', 'noi_dung', 'Một câu nói rõ lợi ích chính của sản phẩm.'))}</div>
<div style="position:absolute;right:64px;top:1060px;background:{m['chinh']};color:{ct};border-radius:24px;padding:20px 36px;text-align:center"><div style="font-size:24px;opacity:.85">{E(g('san_pham', 'nhan_gia', 'Chỉ từ'))}</div><div class="td" style="font-size:52px">{E(g('san_pham', 'gia', 'Liên hệ'))}</div></div>
{chan('#666')}</div>'''))
    # 6 câu nói truyền cảm hứng
    mau.append(("6-cau-noi", f'''<div style="width:1080px;height:1350px;position:relative;background:{m['toi']};color:#fff;overflow:hidden;display:flex;align-items:center;justify-content:center">
<div style="position:absolute;inset:60px;border:3px solid {m['nhan']}88;border-radius:30px"></div>
<div style="text-align:center;padding:0 140px"><div style="width:90px;height:6px;background:{m['nhan']};margin:0 auto 60px"></div>
<div style="font-family:var(--f-nhan);font-size:74px;line-height:1.3">{E(g('cau_noi', 'loi', 'Chất lượng là lời giới thiệu tốt nhất.'))}</div>
<div style="font-size:30px;margin-top:50px;letter-spacing:.2em;color:{m['nhan']}">{E(g('cau_noi', 'tac_gia', th.ten().upper()))}</div></div>
<div style="position:absolute;bottom:110px;left:0;right:0;display:flex;justify-content:center">{th.logo_html('ngang', 'trang', cao=56, slogan='')}</div></div>'''))
    ra = []
    for ten, body in mau:
        ra.append(_xuat(th, "07-bai-dang", f"bai-dang-{ten}", trang(th.css_goc(), body, 1080, 1350), 1080, 1350))
    # tờ tổng hợp lưới 3x2
    o = "".join(f'<img src="{p.resolve().as_uri()}" style="width:100%;border-radius:16px;box-shadow:0 4px 16px #0002">' for p in ra)
    body = f'<div style="width:1920px;height:1620px;background:#EFEDE8;padding:60px;display:grid;grid-template-columns:repeat(3,1fr);gap:40px">{o}</div>'
    ra.append(_xuat(th, "07-bai-dang", "bai-dang-tong-hop", trang(th.css_goc(), body, 1920, 1620), 1920, 1620))
    return ra


# ================================================================== CẨM NANG
def cam_nang(th: ThuongHieu):
    m, f = th.mau, th.font
    g = th.goc
    def anh_co(*rel):
        for r in rel:
            p = g / r
            if p.exists():
                return p.resolve().as_uri()
        return ""
    def trang_cn(so, td, noi):
        return f'''<div style="position:absolute;inset:0;background:#fff;padding:16mm 18mm">
<div style="display:flex;justify-content:space-between;align-items:center;font-size:3mm;color:#999;letter-spacing:.15em;text-transform:uppercase"><span>{E(th.ten())} · Cẩm nang thương hiệu</span><span>{so:02d}</span></div>
<div class="td" style="font-size:11mm;color:{m['toi']};margin:6mm 0 7mm">{E(td)}</div>{noi}</div>'''
    tt = th.d.get("tom_tat", {})
    ds = []
    # bìa
    ds.append(f'''<div style="position:absolute;inset:0;background:{m['chinh']};display:flex;flex-direction:column;align-items:center;justify-content:center;color:{chu_tren(m['chinh'])}">
{th.logo_html('doc', 'trang' if chu_tren(m['chinh']) == '#FFFFFF' else 'den', cao=150)}
<div style="margin-top:18mm;font-size:5mm;letter-spacing:.35em;text-transform:uppercase">Cẩm nang nhận diện thương hiệu</div>
<div style="position:absolute;bottom:12mm;font-size:3.2mm;opacity:.8">Phiên bản 1.0 · {E(th.d.get('ngay', ''))}</div></div>''')
    # câu chuyện
    tinh = "".join(f'<span style="display:inline-block;margin:0 3mm 3mm 0;padding:2mm 5mm;border-radius:20mm;border:.4mm solid {m["chinh"]};font-size:4mm">{E(x)}</span>' for x in th.d.get("tinh_cach", []))
    ds.append(trang_cn(2, "Thương hiệu của chúng ta", f'''<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:12mm;font-size:4.2mm;line-height:1.65;color:#333">
<div><b style="color:{m['chinh']}">Chúng ta là ai</b><p>{E(tt.get('la_ai', '[CẦN BỔ SUNG]'))}</p><br><b style="color:{m['chinh']}">Lời hứa với khách hàng</b><p>{E(tt.get('loi_hua', th.d.get('slogan', '')))}</p><br>
<b style="color:{m['chinh']}">Khách hàng của chúng ta</b><p>{E(tt.get('khach_hang', '[CẦN BỔ SUNG]'))}</p></div>
<div><b style="color:{m['chinh']}">Tính cách thương hiệu</b><div style="margin-top:3mm">{tinh}</div><br><b style="color:{m['chinh']}">Giọng nói</b><p>{E(tt.get('giong_noi', '[CẦN BỔ SUNG]'))}</p><br>
<b style="color:{m['chinh']}">Ý nghĩa logo</b><p>{E(tt.get('y_nghia_logo', '[CẦN BỔ SUNG]'))}</p></div></div>'''))
    # logo chính
    ds.append(trang_cn(3, "Logo chính", f'''<div style="display:flex;gap:10mm;height:120mm">
<div style="flex:1.4;background:#F6F5F2;border-radius:5mm;display:flex;align-items:center;justify-content:center">{th.logo_html('ngang', 'mau', cao=110)}</div>
<div style="flex:1;display:flex;flex-direction:column;gap:6mm"><div style="flex:1;background:{m['toi']};border-radius:5mm;display:flex;align-items:center;justify-content:center">{th.logo_html('ngang', 'trang', cao=60)}</div>
<div style="flex:1;background:#fff;border:.3mm solid #ddd;border-radius:5mm;display:flex;align-items:center;justify-content:center">{th.logo_html('doc', 'mau', cao=60)}</div></div></div>
<p style="font-size:3.6mm;color:#555;margin-top:5mm">Dùng bản màu trên nền sáng, bản trắng trên nền tối hoặc ảnh. Tệp gốc nằm trong thư mục 03-logo.</p>'''))
    # vùng an toàn + cỡ nhỏ nhất
    ds.append(trang_cn(4, "Vùng an toàn và cỡ nhỏ nhất", f'''<div style="display:flex;gap:12mm;align-items:center">
<div style="flex:1.3;height:110mm;background:#F6F5F2;border-radius:5mm;display:flex;align-items:center;justify-content:center"><div style="padding:14mm;outline:.5mm dashed {m['nhan']};outline-offset:0;position:relative">{th.logo_html('ngang', 'mau', cao=80, slogan='')}
<span style="position:absolute;left:2mm;top:2mm;font-size:3mm;color:{m['nhan']}">X</span></div></div>
<div style="flex:1;font-size:4mm;line-height:1.7;color:#333"><p>Luôn chừa khoảng trống quanh logo bằng <b>chiều cao chữ cái đầu (X)</b>. Không đặt chữ, hình khác vào vùng này.</p><br>
<p><b>Cỡ nhỏ nhất:</b> bản in rộng 25 mm, trên màn hình rộng 120 px. Nhỏ hơn thì dùng bản chỉ biểu tượng.</p></div></div>'''))
    # không được làm
    sai = [("Kéo méo", "transform:scaleX(1.5)"), ("Xoay nghiêng", "transform:rotate(-14deg)"), ("Đổi màu tùy ý", "filter:hue-rotate(130deg)"),
           ("Thêm bóng đổ", "filter:drop-shadow(3mm 3mm 1mm #0008)"), ("Đặt trên nền rối", "background:repeating-linear-gradient(45deg,#e66 0 4mm,#6c6 4mm 8mm)"), ("Làm mờ", "opacity:.35")]
    o = "".join(f'<div style="border-radius:4mm;background:#F6F5F2;height:52mm;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;{s if "background" in s else ""}"><div style="{s if "background" not in s else ""}">{th.logo_html("ngang", "mau", cao=40, slogan="")}</div><span style="position:absolute;left:3mm;bottom:2mm;font-size:3.4mm;color:#B3261E;font-weight:700">✕ {t}</span></div>' for t, s in sai)
    ds.append(trang_cn(5, "Những điều không được làm với logo", f'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6mm">{o}</div>'))
    # màu
    sw = ""
    for ten, k in (("Màu chính", "chinh"), ("Màu phụ", "phu"), ("Màu nhấn", "nhan"), ("Màu nền", "nen"), ("Màu chữ", "toi")):
        h = m[k]
        r, gg, b = hex_rgb(h)
        c, mm, y, kk = cmyk(h)
        sw += f'<div style="flex:1;display:flex;flex-direction:column"><div style="height:62mm;background:{h};border-radius:4mm;border:.3mm solid #0001"></div><div style="font-size:3.6mm;line-height:1.6;margin-top:3mm"><b>{ten}</b><br>HEX {h}<br>RGB {r} {gg} {b}<br>CMYK {c} {mm} {y} {kk}</div></div>'
    ti_le = f'<div style="display:flex;height:8mm;border-radius:2mm;overflow:hidden;margin-top:6mm"><i style="flex:60;background:{m["nen"]};border:.3mm solid #ddd"></i><i style="flex:25;background:{m["chinh"]}"></i><i style="flex:10;background:{m["phu"]}"></i><i style="flex:5;background:{m["nhan"]}"></i></div><p style="font-size:3.4mm;color:#666;margin-top:2mm">Tỉ lệ dùng màu gợi ý: nền 60% · màu chính 25% · màu phụ 10% · màu nhấn 5% (nút, điểm nhấn). CMYK là giá trị quy đổi, khi in thật nên in thử bảng màu.</p>'
    ds.append(trang_cn(6, "Màu sắc", f'<div style="display:flex;gap:5mm">{sw}</div>{ti_le}'))
    # font
    ds.append(trang_cn(7, "Kiểu chữ", f'''<div style="display:grid;grid-template-columns:1fr 1fr;gap:12mm">
<div><div style="font-size:3.4mm;color:#888;letter-spacing:.12em;text-transform:uppercase">Tiêu đề · {E(f['tieu_de'])}</div><div class="td" style="font-size:30mm;color:{m['chinh']}">Aa</div>
<div class="td" style="font-size:8mm">ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>ĂÂĐÊÔƠƯ Ắ Ặ Ể Ộ Ợ Ữ 0123456789</div></div>
<div><div style="font-size:3.4mm;color:#888;letter-spacing:.12em;text-transform:uppercase">Nội dung · {E(f['than'])}</div><div style="font-size:30mm;color:{m['chinh']}">Aa</div>
<div style="font-size:4.4mm;line-height:1.6">Đoạn văn mẫu dùng cho nội dung bài viết, tờ rơi và tài liệu. Chữ rõ ràng, dễ đọc ở cỡ nhỏ trên cả điện thoại và bản in. ăâđêôơư ắặểộợữ</div></div></div>
<div style="margin-top:8mm;font-size:3.6mm;color:#555">Thứ bậc: Tiêu đề lớn (font tiêu đề, đậm) → Tiêu đề phụ (font nội dung, đậm vừa) → Nội dung (font nội dung, thường). {('Điểm nhấn: ' + E(f['diem_nhan']) + ', chỉ dùng cho câu ngắn.') if f.get('diem_nhan') else ''}</div>'''))
    # trang ảnh ứng dụng
    def trang_anh(so, td, rels, cot=2, ghi=""):
        imgs = [anh_co(r) for r in rels]
        imgs = [x for x in imgs if x]
        if not imgs:
            return None
        o = "".join(f'<div style="background:#F6F5F2;border-radius:4mm;display:flex;align-items:center;justify-content:center;padding:3mm;overflow:hidden"><img src="{x}" style="max-width:100%;max-height:{150 / ((len(imgs) + cot - 1) // cot)}mm;object-fit:contain;border-radius:2mm"></div>' for x in imgs)
        return trang_cn(so, td, f'<div style="display:grid;grid-template-columns:repeat({cot},1fr);gap:5mm">{o}</div><p style="font-size:3.4mm;color:#666;margin-top:4mm">{ghi}</p>')
    so = 8
    for td, rels, cot, ghi in (
        ("Mạng xã hội", ["05-mang-xa-hoi/bia-facebook-1640x624.png", "05-mang-xa-hoi/banner-youtube-2560x1440.png", "05-mang-xa-hoi/avatar-nen-mau.png", "05-mang-xa-hoi/thumbnail-youtube-mau.png"], 2, "Ảnh bìa đã chừa vùng an toàn cho điện thoại. Ảnh đại diện để logo giữa khung, cắt tròn không mất chi tiết."),
        ("Ấn phẩm văn phòng", ["06-in-an/namecard-mat-1.png", "06-in-an/namecard-mat-2.png", "06-in-an/namecard-1-mat-1.png", "06-in-an/namecard-1-mat-2.png", "06-in-an/giay-tieu-de-a4.png", "06-in-an/phong-bi-dl.png"], 3, "Tệp PDF in nằm trong 06-in-an, đã có tràn lề 3 mm."),
        ("Ấn phẩm quảng bá", ["06-in-an/to-roi-a5-mat-1.png", "06-in-an/to-roi-a5-mat-2.png", "06-in-an/poster-a3.png", "06-in-an/standee-60x160.png"], 4, ""),
        ("Phong cách bài đăng", ["07-bai-dang/bai-dang-1-thong-bao.png", "07-bai-dang/bai-dang-2-khuyen-mai.png", "07-bai-dang/bai-dang-3-kien-thuc.png", "07-bai-dang/bai-dang-4-cam-nhan.png", "07-bai-dang/bai-dang-5-san-pham.png", "07-bai-dang/bai-dang-6-cau-noi.png"], 6, "Mỗi bài: logo góc trên phải, chân bài ghi trang và số điện thoại, một màu nhấn cho nút hoặc con số. Ảnh thật luôn ưu tiên hơn ảnh minh họa."),
        ("Ứng dụng thực tế", [str(p.relative_to(g)) for p in sorted((g / "08-ban-giao" / "mockup").glob("*.png"))[:6]] if (g / "08-ban-giao" / "mockup").exists() else [], 3, ""),
    ):
        t = trang_anh(so, td, rels, cot, ghi)
        if t:
            ds.append(t)
            so += 1
    # liên hệ / kết
    ds.append(f'''<div style="position:absolute;inset:0;background:{m['toi']};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10mm">
{th.logo_html('ngang', 'trang', cao=90)}<div style="font-size:4mm;line-height:1.8;text-align:center;opacity:.85">{'<br>'.join(E(x) for x in th.lien_he_dong())}</div></div>''')
    css = th.css_goc() + "p{margin:0}"
    pdf, pngs = _xuat_in(th, "08-ban-giao", "cam-nang-thuong-hieu", ds, 297, 210, css)
    # giữ PNG trang bìa để xem nhanh, bỏ PNG các trang còn lại cho gọn
    for p in pngs[1:]:
        p.unlink(missing_ok=True)
    if pngs:
        pngs[0].rename(g / "08-ban-giao" / "cam-nang-bia.png")
    return [pdf, g / "08-ban-giao" / "cam-nang-bia.png"]


# ================================================================== ẢNH QUẢNG CÁO (ảnh thật/AI + chữ HTML)
KHO_QC = {"doc": (1080, 1350), "vuong": (1080, 1080), "ngang": (1200, 628), "story": (1080, 1920)}


def anh_quang_cao(th: ThuongHieu):
    """Mỗi mục trong "anh_quang_cao":
    {"ten": "mo-ban-q7", "anh": "anh/nguoi-that.jpg", "vi_tri": "center 30%", "nhan": "MỞ BÁN", "tieu_de": "...",
     "phu": "...", "cta": "...", "bo_cuc": "duoi" | "trai" | "khung", "kho": ["doc","vuong","ngang","story"]}
    vi_tri: điểm giữ trong khung khi cắt ảnh (giữ mặt người): "center 25%" = lấy phần trên.
    vi_tri_ngang / vi_tri_vuong / vi_tri_doc / vi_tri_story: chỉnh riêng từng khổ (ảnh dọc cắt sang khổ ngang hay mất trán, chỉnh ở đây).
    Ảnh KHÔNG bị làm mờ, bóp méo hay phủ màu lên mặt: chỉ phủ dải tối mờ ở vùng chữ."""
    ds = th.d.get("anh_quang_cao") or []
    if not ds:
        raise SystemExit('Chưa khai "anh_quang_cao" trong thuong-hieu.json (xem mau/thuong-hieu-mau.json).')
    m = th.mau
    ra = []
    for i, q in enumerate(ds, 1):
        a = th.uri(q.get("anh"))
        if not a:
            in_ra(f"  bỏ qua mục {i}: không thấy ảnh {q.get('anh')}")
            continue
        vt = q.get("vi_tri", TU_DONG)
        bc = q.get("bo_cuc", "duoi")
        for kho in q.get("kho") or list(KHO_QC):
            W, H = KHO_QC[kho]
            ngang = W / H > 1.3
            s = min(W, H)
            co_td = s * (.075 if ngang else .085) * q.get("co_chu", 1)
            nhan = f'<div style="display:inline-block;background:{m["nhan"]};color:{chu_tren(m["nhan"])};font-weight:700;font-size:{s * .028}px;letter-spacing:.12em;padding:{s * .01}px {s * .022}px;border-radius:6px;margin-bottom:{s * .02}px">{E(q["nhan"])}</div>' if q.get("nhan") else ""
            phu = f'<div style="font-size:{s * .036}px;line-height:1.4;margin-top:{s * .018}px;opacity:.95">{E(q["phu"])}</div>' if q.get("phu") else ""
            cta = f'<div style="display:inline-block;margin-top:{s * .03}px;background:{m["nhan"]};color:{chu_tren(m["nhan"])};font-weight:700;font-size:{s * .034}px;padding:{s * .016}px {s * .04}px;border-radius:99px">{E(q["cta"])}</div>' if q.get("cta") else ""
            khoi = f'{nhan}<div class="td" style="font-size:{co_td}px;line-height:1.08">{E(q.get("tieu_de", ""))}</div>{phu}{cta}'
            le = s * .06
            bc_kho = "duoi" if (bc == "trai" and not ngang) else bc   # khổ dọc/vuông: chữ xuống dưới để không đè người
            if bc_kho == "trai" or (ngang and bc_kho != "khung"):
                phu_mo = f"linear-gradient(90deg,{m['toi']}E6 0%,{m['toi']}B3 38%,{m['toi']}00 68%)"
                vi_tri_chu = f"left:{le}px;top:0;bottom:0;width:{W * (.5 if ngang else .62)}px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start"
            elif bc_kho == "khung":
                phu_mo = "none"
                vi_tri_chu = f"left:{le}px;right:{le}px;bottom:{le}px;background:{m['nen']}F2;color:{m['toi']};border-radius:{s * .03}px;padding:{s * .045}px;box-shadow:0 10px 40px #0003"
            else:
                phu_mo = f"linear-gradient(0deg,{m['toi']}F2 0%,{m['toi']}C8 32%,{m['toi']}00 55%)"
                vi_tri_chu = f"left:{le}px;right:{le}px;bottom:{le * 1.15}px"
            mau_chu = m["toi"] if bc_kho == "khung" else "#FFFFFF"
            if ngang and anh_doc(th, q.get("anh")):
                # ảnh dọc + khổ ngang: chia đôi, ảnh trọn một bên (không phóng mặt), chữ trên nền màu thương hiệu
                rw = W * .46
                body = f'''<div style="width:{W}px;height:{H}px;position:relative;overflow:hidden;background:{m['toi']}">
<img src="{a}" style="position:absolute;right:0;top:0;height:100%;width:{rw}px;object-fit:cover;object-position:{q.get("vi_tri_ngang", TU_DONG)}">
<div style="position:absolute;top:0;bottom:0;right:{rw - W * .08}px;width:{W * .08}px;background:linear-gradient(90deg,{m['toi']},{m['toi']}00)"></div>
<div style="position:absolute;right:{le * .8}px;top:{le * .7}px">{th.logo_html("ngang", "trang", cao=s * .055, slogan="")}</div>
<div style="position:absolute;left:{le * 1.2}px;top:0;bottom:0;width:{W - rw - le * 2.2}px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;color:#FFFFFF">{khoi}</div></div>'''
                ten = f"{q.get('ten') or i}-{kho}"
                ra.append(_xuat(th, "07-bai-dang/quang-cao", ten, trang(th.css_goc(), body, W, H), W, H))
                continue
            body = f'''<div style="width:{W}px;height:{H}px;position:relative;overflow:hidden;background:#000">
<img src="{a}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:{q.get("vi_tri_" + kho, vt)}">
<div style="position:absolute;inset:0;background:{phu_mo}"></div>
<div style="position:absolute;right:{le * .8}px;top:{le * .7}px">{th.logo_html("ngang", "trang", cao=s * .055, slogan="")}</div>
<div style="position:absolute;{vi_tri_chu};color:{mau_chu}">{khoi}</div></div>'''
            ten = f"{q.get('ten') or i}-{kho}"
            ra.append(_xuat(th, "07-bai-dang/quang-cao", ten, trang(th.css_goc(), body, W, H), W, H))
    return ra


# ================================================================== CSS THƯƠNG HIỆU (cho thiết kế tự do theo claude-design)
def css(th: ThuongHieu):
    """Ghi thuong-hieu.css: @font-face/@import font, biến màu --chinh --phu --nhan --nen --toi, lớp .td,
    và thuong-hieu-logo.html (đoạn logo mẫu để chép). Thiết kế HTML riêng chỉ cần <link rel="stylesheet" href="../thuong-hieu.css">."""
    noi = th.css_goc() + "\n/* Logo: " + ", ".join(f"{b}: {th.anh_logo(b)}" for b in ("mau", "trang", "den")) + " */\n"
    p = th.goc / "thuong-hieu.css"
    p.write_text(noi, encoding="utf-8")
    mau = "\n".join(f"<!-- {bc} / {ban} -->\n{th.logo_html(bc, ban, cao=80)}\n" for bc in ("ngang", "doc") for ban in ("mau", "trang"))
    q = th.goc / "thuong-hieu-logo.html"
    q.write_text(mau, encoding="utf-8")
    return [p, q]


HANG_MUC = {"logo": logo, "brand-board": brand_board, "avatar": avatar, "bia-facebook": bia_facebook, "youtube": youtube,
            "zalo": zalo, "chu-ky-email": chu_ky_email, "namecard": namecard, "giay-tieu-de": giay_tieu_de, "phong-bi": phong_bi,
            "to-roi": to_roi, "poster": poster, "standee": standee, "banner-ngang": banner_ngang, "bai-dang": bai_dang, "anh-quang-cao": anh_quang_cao, "cam-nang": cam_nang, "css": css}


def main():
    if len(sys.argv) < 3:
        in_ra(__doc__)
        sys.exit(1)
    global NET
    args = sys.argv[1:]
    NET = 2
    if "--net" in args:
        k = args.index("--net")
        NET = max(1, min(3, int(args[k + 1])))
        del args[k:k + 2]
    th = ThuongHieu(args[0])
    ds = [x for x in HANG_MUC if x != "css" and (x != "anh-quang-cao" or th.d.get("anh_quang_cao"))] + ["css"] if args[1] == "tat-ca" else args[1:]
    for k in ds:
        if k not in HANG_MUC:
            in_ra(f"Không có hạng mục '{k}'. Có: {', '.join(HANG_MUC)}")
            continue
        try:
            ra = HANG_MUC[k](th)
            in_ra(f"✓ {k}: " + ", ".join(str(Path(p).relative_to(th.goc)) for p in ra))
        except Exception as e:  # noqa: BLE001
            import traceback
            traceback.print_exc()
            in_ra(f"✗ {k}: {e}")
    # cảnh báo tương phản
    m = th.mau
    if tuong_phan(m["nhan"], chu_tren(m["nhan"])) < 3:
        in_ra("Lưu ý: chữ trên màu nhấn hơi khó đọc (tương phản < 3). Cân nhắc màu nhấn đậm hoặc sáng hơn.")


if __name__ == "__main__":
    main()
