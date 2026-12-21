"""Dựng phim bằng giọng nói (21/12/2026, chủ: "cắt từ giây 3 đến 6", "tách ở giây 5" phải nhanh).

CapCut và các phần mềm dựng tự vẽ giao diện nên không đọc được nút, nhưng thước thời gian (00:00, 00:03, 00:06 ...) đọc được bằng chữ
trên màn hình (tisa_doc_chu, chạy ngay trên máy). Từ vị trí các nhãn đó tính được giây thứ mấy nằm ở điểm nào, rồi bấm lên thước để đưa
đầu phát tới đúng giây, sau đó dùng phím tắt của ứng dụng (đọc từ thanh menu: Tách = Cmd+B, Xóa = Delete).
"""
from __future__ import annotations

import re

_NHAN = re.compile(r"^\W{0,2}(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(?:f|s)?\W{0,2}$")
_DOAN = re.compile(r"\.(?:mp4|mov|m4v|mkv|webm|avi|png|jpe?g|heic|mp3|wav|m4a|aac)\b|\b\d{2}:\d{2}:\d{2}[:.]\d{2}\b", re.I)


def _giay(m) -> float:
    a, b, c = m.group(1), m.group(2), m.group(3)
    return int(a) * 3600 + int(b) * 60 + int(c) if c else int(a) * 60 + int(b)


def thuoc(ds: list):
    """Từ các dòng chữ OCR của cửa sổ: {a, b, y, x0, x1, nhan} với x = a + b * giây, hoặc None khi không thấy thước.
    Thước là một hàng có từ 3 nhãn giờ trở lên, cách đều nhau và tăng dần theo chiều ngang."""
    nhan = []
    for e in ds:
        m = _NHAN.match(str(e.get("ten") or "").strip())
        if m:
            o = e["o"]
            nhan.append((o["y"] + o["h"] / 2, o["x"], _giay(m), o["h"]))
    if len(nhan) < 3:
        return None
    nhan.sort()
    hang, tot = [], None
    for n in nhan:                      # gom theo hàng (cùng độ cao, lệch tối đa 6 điểm)
        if hang and abs(n[0] - hang[-1][0]) > 6:
            if len(hang) > len(tot or []):
                tot = hang
            hang = []
        hang.append(n)
    if len(hang) > len(tot or []):
        tot = hang
    if not tot or len(tot) < 3:
        return None
    tot.sort(key=lambda n: n[1])
    xs, ts = [n[1] for n in tot], [float(n[2]) for n in tot]
    if any(ts[i + 1] <= ts[i] for i in range(len(ts) - 1)):
        return None
    k = len(xs)
    mt, mx = sum(ts) / k, sum(xs) / k
    var = sum((t - mt) ** 2 for t in ts)
    if not var:
        return None
    b = sum((t - mt) * (x - mx) for t, x in zip(ts, xs)) / var
    a = mx - b * mt
    if b <= 1 or max(abs(a + b * t - x) for t, x in zip(ts, xs)) > max(6.0, b * 0.15):
        return None                     # không thẳng hàng: không phải thước
    return {"a": a, "b": b, "y": sum(n[0] for n in tot) / k, "x0": xs[0], "x1": xs[-1], "t0": ts[0], "t1": ts[-1], "cao": max(n[3] for n in tot)}


def diem_giay(th: dict, giay: float):
    """Điểm (x, y) trên thước ứng với giây đó, hoặc None nếu nằm ngoài đoạn thước đang thấy (cần cuộn hay thu nhỏ dòng thời gian)."""
    x = th["a"] + th["b"] * giay
    bien = th["b"] * 2.5
    if x < th["x0"] - bien or x > th["x1"] + bien:
        return None
    return x, th["y"]


def hang_doan(ds: list, th: dict):
    """Độ cao (y) để bấm vào đoạn phim chính: nhãn tên tệp hay mã giờ của đoạn nằm dưới thước, gần thước nhất. None nếu không thấy."""
    duoi = sorted((e for e in ds if e["o"]["y"] > th["y"] + 8 and _DOAN.search(str(e.get("ten") or ""))), key=lambda e: e["o"]["y"])
    if not duoi:
        return None
    o = duoi[0]["o"]
    return o["y"] + o["h"] + max(14.0, o["h"] * 1.6)       # ảnh nhỏ của đoạn nằm ngay dưới nhãn


# ---------------------------------------------------------------- hiểu câu nói
_SO = {"không": 0, "một": 1, "mốt": 1, "hai": 2, "ba": 3, "bốn": 4, "tư": 4, "năm": 5, "lăm": 5, "sáu": 6, "bảy": 7, "tám": 8, "chín": 9, "mười": 10}


def _so(t: str):
    t = t.strip().replace(",", ".")
    if re.fullmatch(r"\d+(?:\.\d+)?", t):
        return float(t)
    w = t.lower().split()
    if not w or any(x not in _SO and x not in ("mươi", "rưỡi", "rưởi") for x in w):
        return None
    n, rui = 0.0, 0.0
    if w[-1] in ("rưỡi", "rưởi"):
        rui, w = 0.5, w[:-1]
    if "mươi" in w:
        i = w.index("mươi")
        n = _SO.get(w[i - 1], 1) * 10 if i else 10
        n += sum(_SO[x] for x in w[i + 1:]) if w[i + 1:] else 0
    elif w and w[0] == "mười":
        n = 10 + (_SO[w[1]] if len(w) > 1 else 0)
    elif len(w) == 1:
        n = _SO[w[0]]
    else:
        return None
    return n + rui


_DUOI = r"(?:\s+(?!rồi|và|thêm|xong|sau|tiếp|với)[^\s\d]+){0,3}"     # vài chữ máy nghe nhầm ở cuối câu ("... 6 giây em mỏi mà đi")
_MOC = r"(?:(?:giây|s)\s*(?:thứ\s+)?)?((?:\d+(?:[.,]\d+)?)|(?:\d{1,2}:\d{2})|(?:(?:một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mười|mươi|mốt|lăm|rưỡi)(?:\s+(?:một|hai|ba|bốn|tư|năm|sáu|bảy|tám|chín|mươi|mốt|lăm|rưỡi))*))(?:\s*(?:giây|s))?(?:\s+(?:phút))?"


def _thoi(t: str):
    t = t.strip()
    m = re.fullmatch(r"(\d{1,2}):(\d{2})", t)
    if m:
        return int(m.group(1)) * 60 + int(m.group(2))
    return _so(t)


def hieu(cau: str):
    """Câu dựng phim -> danh sách bước {loai: tg|phim|chon|...} hoặc None. Chỉ gọi khi đang ở phần mềm dựng phim."""
    import tisa_noi_lenh as L
    c = L.gon_cau(cau).lower()
    c = re.sub(r"\b(?:em|anh|giúp|giùm|dùm|cho|đi|nhé|nha|luôn|với|cái|đoạn\s+video|video|clip|khúc|chỗ|ở|tại)\b", " ", c)
    c = re.sub(r"(\d+)\s*phút\s*(\d+)\s*(?:giây)?", lambda m: str(int(m.group(1)) * 60 + int(m.group(2))), c)
    c = re.sub(r"\s+", " ", c).strip()
    # cắt bỏ một đoạn: "cắt (bỏ) từ giây 3 đến (giây) 6", "xóa đoạn 3 tới 6 giây"
    m = re.fullmatch(r"(?:cắt\s+bỏ|cắt|xóa|xoá|bỏ|cắt\s+đi)\s*(?:đoạn\s+)?(?:từ\s+)?" + _MOC + r"\s*(?:đến|tới|->|-)\s*" + _MOC + r"(?:\s+(?:bỏ|đi|xóa|luôn))*" + _DUOI, c)
    if m:
        a, b = _thoi(m.group(1)), _thoi(m.group(2))
        if a is not None and b is not None and b > a:
            return [{"loai": "cat", "tu": a, "den": b, "chu": "Cắt bỏ đoạn %s đến %s giây" % (_g(a), _g(b))}]
    m = re.fullmatch(r"(?:tách|chia|cắt\s+đôi|cắt\s+ngang|cắt\s+tại|cắt\s+ở|cắt)\s*(?:ra\s+)?(?:tại\s+|ở\s+|chỗ\s+)?" + _MOC, c)
    if m and _thoi(m.group(1)) is not None:
        x = _thoi(m.group(1))
        return [{"loai": "tg", "gt": x, "chon": True, "chu": "Tới giây %s" % _g(x)}, {"loai": "phim", "gt": "cmd+b", "chu": "Tách ở giây %s" % _g(x)}]
    m = re.fullmatch(r"(?:tua|đưa|chuyển|nhảy|đi|qua|kéo)\s*(?:đầu\s+phát\s+|đầu\s+đọc\s+|thanh\s+phát\s+)?(?:tới|đến|về|sang|qua|ra)?\s*" + _MOC, c)
    if m and _thoi(m.group(1)) is not None:
        x = _thoi(m.group(1))
        return [{"loai": "tg", "gt": x, "chu": "Tới giây %s" % _g(x)}]
    if re.fullmatch(r"(?:bấm\s+(?:nút\s+)?(?:play|phát|chạy)|phát|chạy|play|xem\s+thử|phát\s+thử|chạy\s+thử|cho\s+chạy|bấm\s+phát|bấm\s+play)(?:\s+(?:lên|thử|lại))*|(?:tạm\s+dừng|pause|ngưng\s+phát|dừng\s+phát|dừng\s+video|ngừng\s+phát)", c):
        return [{"loai": "phim", "gt": "space", "chu": "Phát / tạm dừng"}]
    if re.fullmatch(r"(?:hoàn\s+tác|undo|quay\s+lại\s+bước\s+trước|trả\s+lại\s+như\s+cũ|lùi\s+lại\s+một\s+bước)", c):
        return [{"loai": "phim", "gt": "cmd+z", "chu": "Hoàn tác"}]
    return None


def _g(x: float) -> str:
    return ("%d" % x) if x == int(x) else ("%.1f" % x).replace(".", ",")
