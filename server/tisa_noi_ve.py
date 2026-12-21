"""tisa_noi_ve.py - "Nói là làm": tìm vé máy bay (chủ báo 20/12/2026: máy mở trang vé trống rồi báo xong).

Google Chuyến bay không hiểu câu tìm tiếng Việt, nên ghép thẳng địa chỉ có đủ nơi đi, nơi đến, ngày, khung giờ (tham số tfs là một gói
protobuf nhỏ). Trang hiện danh sách xong thì đọc lại giờ và giá để báo cho người dùng.
"""
from __future__ import annotations

import base64
import datetime as dt
import re

import tisa_noi_lenh as L

SAN = {"SGN": "ho chi minh|sai gon|tp hcm|hcm|tphcm|tan son nhat|sgn", "HAN": "ha noi|noi bai|thu do|han", "DAD": "da nang|dad", "CXR": "nha trang|cam ranh|khanh hoa|cxr", "PQC": "phu quoc|pqc",
       "DLI": "da lat|lien khuong|dli", "HPH": "hai phong|cat bi|hph", "HUI": "hue|phu bai|hui", "VCA": "can tho|vca", "UIH": "quy nhon|binh dinh|phu cat|uih", "VII": "vinh|nghe an|vii", "THD": "thanh hoa|tho xuan|thd",
       "BMV": "buon ma thuot|buon me thuot|dak lak|bmv", "PXU": "pleiku|gia lai|pxu", "VDO": "quang ninh|ha long|van don|vdo", "VDH": "dong hoi|quang binh|vdh", "VCL": "chu lai|quang nam|tam ky|vcl", "TBB": "tuy hoa|phu yen|tbb",
       "VCS": "con dao|vcs", "VKG": "rach gia|vkg", "CAH": "ca mau|cah", "DIN": "dien bien|din", "BKK": "bang coc|bangkok|thai lan|bang kok", "SIN": "singapore|sing ga po|xing ga po", "KUL": "kuala lumpur|malaysia|ma lai",
       "ICN": "seoul|han quoc|xe un|incheon", "NRT": "tokyo|to ky o|nhat ban", "KIX": "osaka|o sa ka", "TPE": "dai bac|dai loan|taipei", "HKG": "hong kong|hong cong", "DPS": "bali|ba li", "PNH": "phnom penh|campuchia|cam pu chia",
       "PVG": "thuong hai|shanghai", "PEK": "bac kinh|beijing", "CAN": "quang chau|guangzhou", "SYD": "sydney", "MEL": "melbourne", "CDG": "paris|pa ri|phap", "LHR": "london|luan don", "LAX": "los angeles|lot", "SFO": "san francisco"}
TEN = {"SGN": "TP.HCM", "HAN": "Hà Nội", "DAD": "Đà Nẵng", "CXR": "Nha Trang", "PQC": "Phú Quốc", "DLI": "Đà Lạt", "HPH": "Hải Phòng", "HUI": "Huế", "VCA": "Cần Thơ", "UIH": "Quy Nhơn", "VII": "Vinh", "THD": "Thanh Hóa",
       "BMV": "Buôn Ma Thuột", "PXU": "Pleiku", "VDO": "Vân Đồn", "VDH": "Đồng Hới", "VCL": "Chu Lai", "TBB": "Tuy Hòa", "VCS": "Côn Đảo", "BKK": "Bangkok", "SIN": "Singapore", "ICN": "Seoul", "NRT": "Tokyo"}
_SAN = re.compile(r"\b(%s)\b" % "|".join(sorted((t for v in SAN.values() for t in v.split("|")), key=len, reverse=True)))
_MA = {t: k for k, v in SAN.items() for t in v.split("|")}
_VE = re.compile(r"\b(?:ve|chuyen)\s+(?:may\s+)?bay\b|\bdat ve\b|\bve di\b")
_THU = {"hai": 0, "2": 0, "ba": 1, "3": 1, "tu": 2, "4": 2, "nam": 3, "5": 3, "sau": 4, "6": 4, "bay": 5, "7": 5}


def _ngay(k: str, nay: dt.date):
    """(ngày, đoạn chữ đã dùng). None nếu câu không nói ngày."""
    m = re.search(r"\b(?:ngay |mung |mong )?(\d{1,2})(?: ?[/-] ?| thang )(\d{1,2})(?:(?: ?[/-] ?| nam )(\d{4}))?\b", k)
    if m:
        d, th, n = int(m.group(1)), int(m.group(2)), int(m.group(3) or nay.year)
        try:
            x = dt.date(n, th, d)
            return x if x >= nay or m.group(3) else dt.date(n + 1, th, d)
        except ValueError:
            return None
    if re.search(r"\b(?:ngay mai|sang mai|chieu mai|toi mai|trua mai|mai)\b", k):
        return nay + dt.timedelta(1)
    if re.search(r"\b(?:ngay kia|ngay mot|sang mot|chieu mot|ngay mốt)\b", k):
        return nay + dt.timedelta(2)
    if re.search(r"\b(?:hom nay|ngay nay|toi nay|chieu nay|trua nay|bay gio)\b", k):
        return nay
    m = re.search(r"\b(?:thu (hai|ba|tu|nam|sau|bay|[2-7])|(chu nhat))\b( tuan sau| tuan toi)?", k)
    if m:
        t = 6 if m.group(2) else _THU[m.group(1)]
        if m.group(3):
            return nay - dt.timedelta(nay.weekday()) + dt.timedelta(7 + t)
        return nay + dt.timedelta((t - nay.weekday()) % 7 or 7)
    m = re.search(r"\bngay (\d{1,2})\b", k)
    if m:
        d, x = int(m.group(1)), nay
        for _ in range(62):
            if x.day == d:
                return x
            x += dt.timedelta(1)
    return None


def _gio(k: str):
    """(giờ muốn bay hoặc None, (từ giờ, tới giờ) hoặc None)."""
    m = re.search(r"\b(\d{1,2})(?: ?(?:gio|h|:) ?(\d{2}|ruoi)?)(?:\s*(sang|trua|chieu|toi|dem))?", k)
    if m and int(m.group(1)) < 25:
        h = int(m.group(1)) % 24
        if m.group(3) in ("chieu", "toi", "dem") and h < 12:
            h += 12
        if m.group(3) == "trua" and h < 4:
            h += 12
        p = 30 if m.group(2) == "ruoi" else int(m.group(2) or 0)
        if re.search(r"\b(?:sau|tu) \d{1,2} ?(?:gio|h|:)", k):
            return h * 60 + p, (h, 23)
        if re.search(r"\btruoc \d{1,2} ?(?:gio|h|:)", k):
            return h * 60 + p, (0, h)
        return h * 60 + p, (max(0, h - 1), min(23, h + 1))
    for ten, khung in (("sang", (5, 11)), ("trua", (11, 13)), ("chieu", (12, 17)), ("toi", (18, 23)), ("dem", (20, 23))):
        if re.search(r"\b(?:buoi )?%s\b" % ten, k):
            return None, khung
    return None, None


def hieu(cau: str, cu: dict | None = None, nay: dt.date | None = None):
    """Câu nói -> {di, den, ngay, ve, gio, khung} hoặc None. `cu`: lần tìm ngay trước, để "đổi qua ngày 23", "buổi chiều đi" sửa tiếp."""
    nay = nay or dt.date.today()
    c = L.nfc(cau).lower()
    if re.search(r"vé\s+(?:xe|tàu|xem|số|concert|phim)|tàu\s+hỏa", c):
        return None
    c = re.sub(r"\bmốt\b", "ngày kia", re.sub(r"\bmột\s+chiều\b", " ", c))         # "một chiều" là loại vé, không phải buổi chiều
    c = re.sub(r"\b(\d{1,2})\s*[/-]\s*(\d{1,2})(?:\s*[/-]\s*(\d{4}))?\b", lambda m: "%s tháng %s%s" % (m.group(1), m.group(2), " năm " + m.group(3) if m.group(3) else ""), c)
    c = re.sub(r"\b(\d{1,2})\s*[:.h]\s*(\d{2})\b", r"\1 giờ \2", c)
    k = L.khong_dau(c)
    noi = list(_SAN.finditer(k))
    ve = bool(_VE.search(k)) or ("vé" in c.split() and len(noi) >= 2)
    noi = [(m.start(), _MA[m.group(1)], k[max(0, m.start() - 12):m.start()]) for m in noi]
    if not ve:
        return None
    di = next((x[1] for x in noi if re.search(r"\b(?:tu|o)\s+(?:tp |thanh pho |san bay )?$", x[2])), None)
    den = next((x[1] for x in noi if x[1] != di and re.search(r"\b(?:den|ra|vao|di|toi|qua|sang)\s+(?:tp |thanh pho |san bay )?$", x[2])), None)
    con = [x[1] for x in noi if x[1] not in (di, den)]
    di = di or (con.pop(0) if con and den and noi[0][1] == con[0] else None)
    if not di and not den and len(con) >= 2:
        di, den = con[0], con[1]
    den = den or (con[0] if con else None)
    if cu:
        di, den = di or cu["di"], den or cu["den"]
    if not di or not den or di == den or re.search(r"\b(?:khu hoi|hai chieu)\b", k):
        return None                         # thiếu nơi đi hoặc cần ngày về: để AI hỏi lại
    gio, khung = _gio(re.sub(r"\b(?:ngay )?\d{1,2} thang \d{1,2}\b|\bngay \d{1,2}\b", " ", k))
    return {"di": di, "den": den, "ngay": _ngay(k, nay) or (cu or {}).get("ngay") or nay + dt.timedelta(1), "ve": None, "gio": gio, "khung": khung, "doan_ngay": _ngay(k, nay) is None and not cu}


def doc_lenh(r: str):
    """Phần sau chữ "ve" AI viết: SGN HAN 2026-12-21 10:00 ve 2026-12-25."""
    m = re.match(r'^"?([A-Z]{3})"?\s+"?([A-Z]{3})"?\s+(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2})(?::(\d{2}))?(?:-(\d{1,2})(?::\d{2})?)?)?(?:\s+ve\s+(\d{4}-\d{2}-\d{2}))?\s*$', str(r or "").strip().replace('" "', " "), re.I)
    if not m:
        return None
    try:
        ngay = dt.date.fromisoformat(m.group(3))
        ve = dt.date.fromisoformat(m.group(7)) if m.group(7) else None
    except ValueError:
        return None
    if ngay < dt.date.today() or (ve and ve < ngay) or m.group(1).upper() == m.group(2).upper():
        return None
    gio = khung = None
    if m.group(4):
        h = min(23, int(m.group(4)))
        gio, khung = (None, (h, min(23, int(m.group(6))))) if m.group(6) else (h * 60 + int(m.group(5) or 0), (max(0, h - 1), min(23, h + 1)))
    return {"di": m.group(1).upper(), "den": m.group(2).upper(), "ngay": ngay, "ve": ve, "gio": gio, "khung": khung, "doan_ngay": False}


def _v(n):
    o = b""
    while True:
        b, n = n & 127, n >> 7
        o += bytes([b | (128 if n else 0)])
        if not n:
            return o


def _so(f, n):
    return _v(f << 3) + _v(n)


def _chu(f, b):
    b = b if isinstance(b, bytes) else b.encode()
    return _v(f << 3 | 2) + _v(len(b)) + b


def dia_chi(x: dict) -> str:
    def chang(a, b, d, g=None):
        y = _chu(2, d.isoformat())
        if g:
            y += _so(8, g[0]) + _so(9, g[1]) + _so(10, 0) + _so(11, 23)
        return _chu(3, y + _chu(13, _so(1, 1) + _chu(2, a)) + _chu(14, _so(1, 1) + _chu(2, b)))
    t = _so(1, 28) + _so(2, 2) + chang(x["di"], x["den"], x["ngay"], x.get("khung")) + (chang(x["den"], x["di"], x["ve"]) if x.get("ve") else b"") + _so(8, 1) + _so(9, 1) + _so(14, 1) + _so(19, 1 if x.get("ve") else 2)
    return "https://www.google.com/travel/flights/search?tfs=" + base64.urlsafe_b64encode(t).decode().rstrip("=") + "&hl=vi&gl=VN&curr=VND"


def viec(x: dict) -> dict:
    chu = "Tìm vé %s đi %s ngày %s" % (TEN.get(x["di"], x["di"]), TEN.get(x["den"], x["den"]), x["ngay"].strftime("%d/%m"))
    if x.get("gio") is not None:
        chu += " khoảng %d giờ%s" % (x["gio"] // 60, " %02d" % (x["gio"] % 60) if x["gio"] % 60 else "")
    return {"loai": "ve", "ve": x, "gt": dia_chi(x), "chu": chu}


_CHUYEN = re.compile(r"Từ ([\d.,]+) đồng Việt Nam.*?của (.+?)\. .{0,70}?Rời .*? lúc (\d{1,2}):(\d{2})", re.S)


def tom_tat(ten_nut: list, x: dict) -> str:
    """Đọc danh sách chuyến trên trang -> một câu báo người dùng. "" nếu trang chưa hiện chuyến nào."""
    ds = {}
    for t in ten_nut:
        m = _CHUYEN.search(L.nfc(t))
        if m:
            g = int(re.sub(r"\D", "", m.group(1)))
            ds[(m.group(2).split(",")[0][:30], int(m.group(3)) * 60 + int(m.group(4)), "thẳng" in L.nfc(t)[:90])] = g
    if not ds:
        return ""
    tien = lambda g: ("%.1f triệu" % (g / 1e6)).replace(".", ",").replace(",0 ", " ") if g >= 1e6 else "%d ngàn" % (g // 1000)  # noqa: E731
    ke = lambda c: "%s lúc %d:%02d giá %s" % (c[0], c[1] // 60, c[1] % 60, tien(ds[c]))  # noqa: E731
    thang = [c for c in ds if c[2]] or list(ds)
    re_nhat = min(thang, key=lambda c: ds[c])
    if x.get("gio") is None:
        return "Có %d chuyến. Bay thẳng rẻ nhất: %s." % (len(ds), ke(re_nhat))
    gan = min(thang, key=lambda c: (abs(c[1] - x["gio"]), ds[c]))
    return "Gần giờ anh cần nhất: %s.%s" % (ke(gan), "" if re_nhat == gan else " Rẻ nhất quanh giờ đó: %s." % ke(re_nhat))
