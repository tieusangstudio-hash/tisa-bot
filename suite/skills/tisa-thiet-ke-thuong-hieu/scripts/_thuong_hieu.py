# -*- coding: utf-8 -*-
"""Đọc tệp thuong-hieu.json (khóa thương hiệu) và dựng các khối HTML dùng chung: font, màu, logo.

thuong-hieu.json nằm ở gốc thư mục dự án; mọi đường dẫn trong đó tính từ thư mục dự án.
Xem mẫu đầy đủ: mau/thuong-hieu-mau.json
"""
from __future__ import annotations

import colorsys
import html
import json
from pathlib import Path

from _chung import DATA, doc_csv, font_google_url

GOOGLE_VN = None


def _google_vn() -> set:
    global GOOGLE_VN
    if GOOGLE_VN is None:
        GOOGLE_VN = {h["font"] for h in doc_csv("font-tieng-viet.csv")}
        p = DATA / "google-fonts-vn.txt"
        if p.exists():
            GOOGLE_VN |= {x.strip() for x in p.read_text(encoding="utf-8").splitlines() if x.strip()}
    return GOOGLE_VN


# ------------------------------------------------------------------ màu
def hex_rgb(h: str):
    h = h.strip().lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_hex(r, g, b):
    return "#%02X%02X%02X" % (round(r), round(g), round(b))


def cmyk(h: str):
    r, g, b = (x / 255 for x in hex_rgb(h))
    k = 1 - max(r, g, b)
    if k >= 1:
        return (0, 0, 0, 100)
    c, m, y = ((1 - x - k) / (1 - k) for x in (r, g, b))
    return tuple(round(v * 100) for v in (c, m, y, k))


def do_sang(h: str) -> float:
    def kenh(c):
        c /= 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = hex_rgb(h)
    return 0.2126 * kenh(r) + 0.7152 * kenh(g) + 0.0722 * kenh(b)


def tuong_phan(a: str, b: str) -> float:
    la, lb = sorted((do_sang(a), do_sang(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def chu_tren(nen: str, toi="#111111", sang="#FFFFFF") -> str:
    """Màu chữ đọc rõ nhất trên nền `nen`."""
    return toi if tuong_phan(nen, toi) >= tuong_phan(nen, sang) else sang


def pha(h: str, ti_le: float, voi="#FFFFFF") -> str:
    a, b = hex_rgb(h), hex_rgb(voi)
    return rgb_hex(*(x + (y - x) * ti_le for x, y in zip(a, b)))


def thang_mau(h: str) -> dict:
    """Thang 50..900 từ một màu (giữ sắc độ, đổi độ sáng)."""
    r, g, b = (x / 255 for x in hex_rgb(h))
    hh, l, s = colorsys.rgb_to_hls(r, g, b)
    muc = {50: .96, 100: .91, 200: .82, 300: .70, 400: .58, 500: l, 600: l * .84, 700: l * .68, 800: l * .52, 900: l * .38}
    out = {}
    for k, ll in muc.items():
        rr, gg, bb = colorsys.hls_to_rgb(hh, max(0, min(1, ll)), s if k >= 500 else s * .9)
        out[k] = rgb_hex(rr * 255, gg * 255, bb * 255)
    return out


# ------------------------------------------------------------------ dự án
class ThuongHieu:
    def __init__(self, thu_muc: str | Path):
        self.goc = Path(thu_muc).resolve()
        p = self.goc / "thuong-hieu.json"
        if not p.exists():
            raise SystemExit(f"Không thấy {p}. Tạo từ mẫu mau/thuong-hieu-mau.json trước.")
        self.d = json.loads(p.read_text(encoding="utf-8"))
        m = self.d.setdefault("mau", {})
        m.setdefault("chinh", "#1F4E9C")
        m.setdefault("phu", pha(m["chinh"], .55))
        m.setdefault("nhan", "#F5A623")
        m.setdefault("nen", "#FFFFFF")
        m.setdefault("toi", "#141414")
        f = self.d.setdefault("font", {})
        f.setdefault("tieu_de", "Montserrat")
        f.setdefault("than", "Be Vietnam Pro")
        f.setdefault("diem_nhan", "")
        f.setdefault("dam_tieu_de", 700)
        lg = self.d.setdefault("logo", {})
        lg.setdefault("kieu", "ghep")          # ghep: biểu tượng + chữ dựng bằng font; anh: logo là ảnh trọn vẹn; chu: chỉ chữ
        lg.setdefault("chu", {})
        self.d.setdefault("ten", "Tên thương hiệu")
        self.d.setdefault("slogan", "")
        self.d.setdefault("lien_he", {})

    # đường dẫn
    def p(self, rel: str | None) -> Path | None:
        if not rel:
            return None
        q = Path(rel)
        return q if q.is_absolute() else self.goc / q

    def uri(self, rel) -> str:
        q = self.p(rel)
        return q.resolve().as_uri() if q and q.exists() else ""

    @property
    def mau(self):
        return self.d["mau"]

    @property
    def font(self):
        return self.d["font"]

    def ten(self):
        return self.d.get("ten", "")

    # font
    def ho_font(self):
        lg = self.d["logo"].get("chu", {})
        return [x for x in dict.fromkeys([self.font["tieu_de"], self.font["than"], self.font.get("diem_nhan"),
                                          lg.get("font"), "Be Vietnam Pro"]) if x]

    def css_font(self) -> str:
        import kho_font
        trong_kho, ngoai = [], []
        for f in self.ho_font():
            try:
                (trong_kho if kho_font.tim_ho(f) else ngoai).append(f)
            except SystemExit:
                ngoai.append(f)
        css = kho_font.css(trong_kho) if trong_kho else ""
        gg = [f for f in ngoai if f in _google_vn()]
        link = f'@import url("{font_google_url(gg)}");' if gg else ""
        return link + "\n" + css

    def css_goc(self) -> str:
        m, f = self.mau, self.font
        return f"""{self.css_font()}
:root{{--chinh:{m['chinh']};--phu:{m['phu']};--nhan:{m['nhan']};--nen:{m['nen']};--toi:{m['toi']};
--chu-tren-chinh:{chu_tren(m['chinh'])};--chu-tren-nhan:{chu_tren(m['nhan'])};
--f-td:"{f['tieu_de']}",serif;--f-than:"{f['than']}","Be Vietnam Pro",sans-serif;--f-nhan:"{f.get('diem_nhan') or f['tieu_de']}",serif;
--dam-td:{f.get('dam_tieu_de', 700)}}}
*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:var(--f-than);color:var(--toi);-webkit-font-smoothing:antialiased}}
.td{{font-family:var(--f-td);font-weight:var(--dam-td);line-height:1.12}}
"""

    # logo
    def anh_logo(self, ban="mau") -> str:
        """URI ảnh biểu tượng/logo theo bản: mau | trang | den."""
        lg = self.d["logo"]
        bo = lg.get("bo")
        ten = {"mau": "logo-mau-trong-suot.png", "trang": "logo-trang.png", "den": "logo-den.png"}[ban]
        if bo and self.p(bo) and (self.p(bo) / ten).exists():
            return (self.p(bo) / ten).resolve().as_uri()
        return self.uri(lg.get("anh"))

    def logo_html(self, bo_cuc="ngang", ban="mau", cao=120, slogan=None) -> str:
        """Khối logo: bo_cuc ngang | doc | bieu-tuong | chu. ban: mau | trang | den. cao: chiều cao biểu tượng (px)."""
        lg = self.d["logo"]
        kieu = lg.get("kieu", "ghep")
        mau_chu = {"mau": lg["chu"].get("mau") or self.mau["chinh"], "trang": "#FFFFFF", "den": "#111111"}[ban]
        mau_sl = {"mau": self.mau["toi"], "trang": "rgba(255,255,255,.85)", "den": "#333333"}[ban]
        anh = self.anh_logo(ban)
        if kieu == "anh":   # logo trọn vẹn là ảnh: mọi bố cục đều dùng ảnh
            return f'<img src="{anh}" style="height:{int(cao * 1.6)}px;width:auto;display:block">'
        c = lg["chu"]
        ff = c.get("font") or self.font["tieu_de"]
        dam = c.get("dam", self.font.get("dam_tieu_de", 700))
        gian = c.get("gian_chu", 0.04)
        hoa = "uppercase" if c.get("in_hoa") else "none"
        ten = html.escape(c.get("noi_dung") or self.ten())
        sl = self.d.get("slogan", "") if slogan is None else slogan
        sl_html = (f'<div style="font-family:var(--f-than);font-size:{cao * .17:.0f}px;letter-spacing:{c.get("gian_slogan", .18)}em;'
                   f'text-transform:uppercase;color:{mau_sl};margin-top:{cao * .08:.0f}px;white-space:nowrap">{html.escape(sl)}</div>') if sl else ""
        co = cao * c.get("co_chu", .52)
        chu = (f'<div style="font-family:\'{ff}\';font-weight:{dam};font-size:{co:.0f}px;letter-spacing:{gian}em;'
               f'text-transform:{hoa};color:{mau_chu};line-height:1;white-space:nowrap">{ten}</div>')
        bt = f'<img src="{anh}" style="height:{cao}px;width:auto;display:block">' if (anh and kieu != "chu") else ""
        if bo_cuc == "bieu-tuong" and bt:
            return bt
        if bo_cuc == "bieu-tuong":   # logo chỉ chữ: dựng chữ lồng viết tắt trong vòng tròn, vừa khung nhỏ
            tat = "".join(w[0] for w in (c.get("noi_dung") or self.ten()).split() if w[:1].isalnum())[:3].upper() or ten[:2]
            return (f'<div style="width:{cao:.0f}px;height:{cao:.0f}px;border-radius:50%;border:{cao * .035:.1f}px solid {mau_chu};display:flex;'
                    f'align-items:center;justify-content:center;font-family:\'{ff}\';font-weight:{dam};font-size:{cao * (.42 if len(tat) < 3 else .32):.0f}px;'
                    f'color:{mau_chu};letter-spacing:.02em;line-height:1">{html.escape(tat)}</div>')
        if bo_cuc == "chu" or not bt:
            return f'<div style="display:inline-flex;flex-direction:column;align-items:center">{chu}{sl_html}</div>'
        if bo_cuc == "doc":
            return (f'<div style="display:inline-flex;flex-direction:column;align-items:center;gap:{cao * .18:.0f}px">{bt}'
                    f'<div style="display:flex;flex-direction:column;align-items:center">{chu}{sl_html}</div></div>')
        return (f'<div style="display:inline-flex;align-items:center;gap:{cao * .22:.0f}px">{bt}'
                f'<div style="display:flex;flex-direction:column;align-items:flex-start">{chu}{sl_html}</div></div>')

    def lien_he_dong(self) -> list[str]:
        lh = self.d.get("lien_he", {})
        ds = []
        for k, nhan in (("dien_thoai", "☎"), ("email", "✉"), ("web", "⌂"), ("dia_chi", "⌖"), ("fanpage", "f")):
            if lh.get(k):
                ds.append(f"{nhan}  {lh[k]}")
        return ds


def trang(css: str, than: str, rong=None, cao=None, trong_suot=False, page=None) -> str:
    kich = f"width:{rong}px;height:{cao}px;overflow:hidden;" if rong else ""
    nen = "background:transparent;" if trong_suot else ""
    pg = f"@page{{size:{page};margin:0}} html,body{{width:{page.split()[0]};}}" if page else ""
    return f"""<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>{css}
{pg} html,body{{{kich}{nen}}}</style></head><body>{than}</body></html>"""
