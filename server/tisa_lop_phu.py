"""Cửa sổ phụ của ứng dụng họp (Zoom, Teams, Webex) lúc đang chia sẻ màn hình, dùng chung cho Mac và Windows.

(22/12/2026, chủ: "khi anh dạy Zoom bấm Nói là làm thì bị màn hình Zoom che mất, không thao tác được")
Chia sẻ màn hình thì Zoom gắn thêm nhiều cửa sổ: một LỚP CHÚ THÍCH trong suốt phủ kín màn hình (tên "Annotation - Zoom"), thanh điều khiển
chia sẻ, khung video nhỏ nổi. TISA BOT tưởng lớp chú thích là cửa sổ người dùng đang nhìn: chụp nó thì ra ảnh đen, làm việc thì đưa Zoom lên
trước, che mất trang thật. Ba loại, ba cách xử:
  1. lớp phủ (la_lop_phu): mắt nhìn xuyên, chuột bấm xuyên. Bỏ hẳn khỏi danh sách cửa sổ, coi như không có.
  2. khung nổi (la_khung_hop): khung video, thanh chia sẻ. Không bao giờ là "cửa sổ đang dùng", nhưng vẫn che nút thật nên khi cần thì dời đi.
  3. cửa sổ phòng họp (la_phong_hop): lúc đang chia sẻ thì người dùng làm ở cửa sổ khác; lúc không chia sẻ thì nó là cửa sổ bình thường.
Người dùng gọi thẳng tên Zoom ("tắt mic trong Zoom") thì loại 2 và 3 lại dùng được như thường.
"""
from __future__ import annotations

import re
import time
import unicodedata

UD_HOP = re.compile(r"^(?:zoom(?:\.us|\.exe| workplace| meetings?| rooms?)?|cpthost(?:\.exe)?|(?:microsoft )?teams(?:\.exe)?(?: \(.*\)| classic)?|ms-?teams(?:\.exe)?|(?:cisco )?webex.*|ciscocollabhost.*|atmgr.*|gotomeeting.*|g2m.*)$", re.I)
# ứng dụng vẽ lên màn hình, quay màn hình: phủ một lớp trong suốt kín màn hình
UD_VE = re.compile(r"^(?:presentify|demopro|demo pro|epic ?pen|screenbrush|ink2go|gink|annotate|loom|cleanshot.*|drawpen|pointofix)(?:\.exe)?$", re.I)
_TEN_PHU = re.compile(r"^annotation\b|^chú thích\b.*zoom|^zoom share (?:number|padding|reactions?|border|frame|focus|highlight)|^zm_hud_|\b(?:share|sharing) (?:frame|border)\b", re.I)
_TEN_KHUNG = re.compile(r"^zoom (?:share|floating|audio)\b|floating video|sharing control bar|meeting compact view|(?:share|statusbar|toolbar) window$|is sharing (?:your|a) (?:screen|window)|thanh điều khiển chia sẻ|chế độ xem cuộc họp thu gọn", re.I)
_TEN_CHIA_SE = re.compile(r"^annotation\b|^zoom share\b|sharing control bar|\b(?:share|sharing) (?:frame|border)\b|thanh điều khiển chia sẻ", re.I)
_TEN_PHONG = re.compile(r"^(?:zoom|zoom meeting.*|zoom webinar.*|cuộc họp zoom.*|cuộc họp trên zoom.*|hội thảo.* zoom.*|.*\| microsoft teams|.*webex.*)$", re.I)
# "zoom" là động từ (phóng to): "zoom lên cho anh", "zoom vô chỗ này"
_ZOOM_DT = re.compile(r"\bzoom\s+(?:lên|vô|vào|ra|to|nhỏ|gần|xa|in|out|cận|sát|\d|trang|hình|ảnh|chữ|cái|phần|chỗ|khúc|đoạn|dòng|timeline|video|clip|bản đồ|màn hình|dùm|giùm|giúp|cho|đi|thêm|lại)", re.I)
_DANH_TU = re.compile(r"\b(?:trong|trên|của|vào|vô|ở|qua|bên|app|ứng dụng|phần mềm|cửa sổ|phòng|khung|thanh|cuộc|họp|mở|tắt|thoát|rời|đóng|ẩn|hạ|thu nhỏ|màn hình|link|cái|con)\s+zoom\b", re.I)
_GOI = re.compile(r"\b(?:zoom|teams|webex)\b|phòng họp|(?:dừng|ngưng|tắt|thôi) chia sẻ", re.I)

_THAY = {"luc": 0.0, "phu": [], "chia": False, "ten": ""}      # lần liệt kê cửa sổ gần nhất thấy gì
_CHO = {"co": False}


def _t(w) -> str:
    return unicodedata.normalize("NFC", str(w.get("tieu_de") or "")).strip()


def la_ud_hop(ten) -> bool:
    return bool(UD_HOP.match(str(ten or "").strip()))


def _kin_man(w: dict, man) -> bool:
    """Cửa sổ phủ gần kín một màn hình."""
    for x, y, rong, cao in man or []:
        ngang = min(w["x"] + w["w"], x + rong) - max(w["x"], x)
        doc = min(w["y"] + w["h"], y + cao) - max(w["y"], y)
        if ngang > 0 and doc > 0 and ngang * doc >= 0.85 * rong * cao:
            return True
    return not man and w["w"] >= 960 and w["h"] >= 560


def la_lop_phu(w: dict, man=None) -> bool:
    """Lớp trong suốt phủ lên màn hình: người dùng nhìn xuyên qua nó."""
    if w.get("xuyen"):              # Windows nói rõ cửa sổ này cho chuột đi xuyên qua
        return True
    ten = w.get("ung_dung")
    if la_ud_hop(ten):
        return bool(_TEN_PHU.search(_t(w))) or (int(w.get("lop", 0)) > 0 and _kin_man(w, man))
    return bool(UD_VE.match(str(ten or "").strip())) and int(w.get("lop", 0)) > 0 and _kin_man(w, man)


def la_khung_hop(w: dict) -> bool:
    """Khung nhỏ nổi của ứng dụng họp: video người dự, thanh "Bạn đang chia sẻ"."""
    return la_ud_hop(w.get("ung_dung")) and (int(w.get("lop", 0)) > 0 or bool(_TEN_KHUNG.search(_t(w))))


def la_phong_hop(w: dict) -> bool:
    return la_ud_hop(w.get("ung_dung")) and int(w.get("lop", 0)) == 0 and bool(_TEN_PHONG.match(_t(w)))


def loc(ds: list, man=None) -> list:
    """Danh sách cửa sổ đã bỏ các lớp phủ. Nhớ lại đang có lớp phủ, có đang chia sẻ màn hình không."""
    ra, phu, chia, ten = [], [], False, ""
    for w in ds:
        if la_lop_phu(w, man):
            phu.append(w)
        else:
            ra.append(w)
        if la_ud_hop(w.get("ung_dung")) and w.get("alpha", 1) > 0.05 and (_TEN_CHIA_SE.search(_t(w)) or phu and phu[-1] is w and not _t(w).lower().startswith("zm_hud")):
            chia, ten = True, "Teams" if "teams" in str(w["ung_dung"]).lower() else "Webex" if "webex" in str(w["ung_dung"]).lower() else "Zoom"
    _THAY.update(luc=time.time(), phu=phu, chia=chia, ten=ten)
    return ra


def dang_chia_se() -> str:
    """Tên ứng dụng họp đang chia sẻ màn hình máy này, "" nếu không."""
    return _THAY["ten"] if _THAY["chia"] and time.time() - _THAY["luc"] < 30 else ""


def goi_hop(cau: str) -> bool:
    """Câu nói có nhắc tới chính ứng dụng họp không ("zoom lên cho anh" là phóng to, không phải Zoom)."""
    c = unicodedata.normalize("NFC", str(cau or ""))
    return bool(_DANH_TU.search(c) or _GOI.search(_ZOOM_DT.sub(" ", c)))


def cho_hop(co: bool) -> None:
    """Việc đang làm có được đụng tới cửa sổ của ứng dụng họp không."""
    _CHO["co"] = bool(co)


def bo_khung(w: dict) -> bool:
    """Khung nổi của ứng dụng họp mà người dùng không gọi tên: không tính là cửa sổ đang dùng."""
    return not _CHO["co"] and la_khung_hop(w)


def bo_phong(w: dict) -> bool:
    """Cửa sổ phòng họp trong lúc đang chia sẻ màn hình: người dùng đang làm ở cửa sổ khác."""
    return not _CHO["co"] and bool(dang_chia_se()) and la_phong_hop(w)


def nhac_but_ve() -> str:
    """Bấm đúng chỗ mà không ăn: có thể người dùng đang bật bút vẽ, chuột bấm vào lớp vẽ."""
    return ". Nếu đang bật bút vẽ (Chú thích) của %s thì tắt bút đi là em bấm được" % _THAY["ten"] if dang_chia_se() and _THAY["phu"] else ""
