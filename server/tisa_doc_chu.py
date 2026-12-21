"""tisa_doc_chu.py - Đọc chữ trên một cửa sổ bằng mắt của chính macOS (khung Vision, chạy ngay trên máy, không gửi đi đâu, không cần khóa).

Dùng cho ứng dụng tự vẽ giao diện nên trợ năng không đọc được nút (CapCut, Photoshop, trò chơi...): trước đây phải gửi ảnh cho AI, mất 5 đến 7 giây
mà còn bấm hụt. Giờ đọc chữ kèm đúng chỗ của nó, khoảng 0,2 đến 0,4 giây, rồi bấm thẳng vào chữ.
Máy không có Vision, thiếu quyền ghi màn hình, hay Windows: trả [] và nơi gọi đi đường cũ (đưa ảnh cho AI).
"""
from __future__ import annotations

import ctypes
import difflib
import os
import platform
import subprocess
import sys
import tempfile
import threading
import time

import tisa_chup_nhanh as QN

V = ctypes.c_void_p
_P: dict = {}
_khoa = threading.Lock()


class _R(ctypes.Structure):
    _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double), ("w", ctypes.c_double), ("h", ctypes.c_double)]


def _nap() -> bool:
    if "ok" in _P:
        return _P["ok"]
    _P["ok"] = False
    if sys.platform != "darwin" or not QN._nap():
        return False
    try:
        ctypes.CDLL("/System/Library/Frameworks/Vision.framework/Vision")
        ctypes.CDLL("/System/Library/Frameworks/Foundation.framework/Foundation")
        o = ctypes.CDLL("/usr/lib/libobjc.A.dylib")
        o.objc_getClass.restype, o.objc_getClass.argtypes = V, [ctypes.c_char_p]
        o.sel_registerName.restype, o.sel_registerName.argtypes = V, [ctypes.c_char_p]
        o.objc_autoreleasePoolPush.restype = V
        o.objc_autoreleasePoolPop.argtypes = [V]
        _P.update(o=o, msg=ctypes.cast(o.objc_msgSend, V).value, sel={}, loai={})
        if platform.machine() != "arm64":
            _P["stret"] = ctypes.cast(o.objc_msgSend_stret, V).value
        if not o.objc_getClass(b"VNRecognizeTextRequest"):
            return False
    except (OSError, AttributeError):
        return False
    _P["ok"] = True
    return True


def _g(doi, ten, tra=V, kieu=(), *ds):
    """Gọi một hàm Objective-C."""
    s = _P["sel"].get(ten) or _P["sel"].setdefault(ten, _P["o"].sel_registerName(ten.encode()))
    k = (tra, tuple(kieu))
    f = _P["loai"].get(k) or _P["loai"].setdefault(k, ctypes.CFUNCTYPE(tra, V, V, *kieu))
    return f(_P["msg"])(doi, s, *ds)


def _khung(doi) -> _R:
    if "stret" in _P:               # máy Intel trả cấu trúc lớn qua đường khác
        r = _R()
        ctypes.CFUNCTYPE(None, V, V, V)(_P["stret"])(ctypes.addressof(r), doi, _P["o"].sel_registerName(b"boundingBox"))
        return r
    return _g(doi, "boundingBox", _R)


def _lop(ten):
    return _P["o"].objc_getClass(ten.encode())


def _chuoi(s: str):
    return _g(_lop("NSString"), "stringWithUTF8String:", V, [ctypes.c_char_p], s.encode("utf-8"))


def _doc_anh(anh) -> list:
    """[(chữ, x, y, w, h)] theo tỉ lệ 0..1, gốc ở góc trên trái."""
    o, ra = _P["o"], []
    ho = o.objc_autoreleasePoolPush()
    yc = xl = None
    try:
        yc = _g(_g(_lop("VNRecognizeTextRequest"), "alloc"), "init")
        _g(yc, "setRecognitionLevel:", None, [ctypes.c_long], 0)              # 0 = kỹ (bản nhanh không đọc được dấu tiếng Việt)
        _g(yc, "setUsesLanguageCorrection:", None, [ctypes.c_bool], False)
        hai = (V * 2)(_chuoi("vi-VT"), _chuoi("en-US"))
        _g(yc, "setRecognitionLanguages:", None, [V], _g(_lop("NSArray"), "arrayWithObjects:count:", V, [V, ctypes.c_ulong], ctypes.cast(hai, V), 2))
        xl = _g(_g(_lop("VNImageRequestHandler"), "alloc"), "initWithCGImage:options:", V, [V, V], anh, _g(_lop("NSDictionary"), "dictionary"))
        mot = (V * 1)(yc)
        if not _g(xl, "performRequests:error:", ctypes.c_bool, [V, V], _g(_lop("NSArray"), "arrayWithObjects:count:", V, [V, ctypes.c_ulong], ctypes.cast(mot, V), 1), None):
            return []
        kq = _g(yc, "results")
        for i in range(_g(kq, "count", ctypes.c_ulong) if kq else 0):
            x = _g(kq, "objectAtIndex:", V, [ctypes.c_ulong], i)
            t = _g(x, "topCandidates:", V, [ctypes.c_ulong], 1)
            if not _g(t, "count", ctypes.c_ulong):
                continue
            t = _g(t, "objectAtIndex:", V, [ctypes.c_ulong], 0)
            if _g(t, "confidence", ctypes.c_float) < 0.25:
                continue
            c = _g(_g(t, "string"), "UTF8String", ctypes.c_char_p)
            b = _khung(x)
            if c:
                ra.append((c.decode("utf-8", "replace"), b.x, 1 - b.y - b.h, b.w, b.h))
        return ra
    finally:
        for d in (xl, yc):
            if d:
                _g(d, "release", None)
        o.objc_autoreleasePoolPop(ho)


def _doc_manh(a) -> list:
    """Cửa sổ lớn thì cắt 4 mảnh gối nhau rồi đọc: đọc cả tấm, chữ nhỏ trên thanh công cụ dính thành một dòng và sai dấu (đo trên CapCut 20/12/2026). Mỗi mảnh khoảng 0,07 giây."""
    cg, R, P, Z = QN._L["cg"], QN._L["Rc"], QN._L["Pt"], QN._L["Sz"]
    W, H = cg.CGImageGetWidth(a), cg.CGImageGetHeight(a)
    if W < 1500 or H < 900:
        return _doc_anh(a)
    cg.CGImageCreateWithImageInRect.restype, cg.CGImageCreateWithImageInRect.argtypes = V, [V, R]
    mw, mh, ra = int(W * 0.56), int(H * 0.54), []
    for x0, y0 in ((0, 0), (W - mw, 0), (0, H - mh), (W - mw, H - mh)):
        b = cg.CGImageCreateWithImageInRect(a, R(P(x0, y0), Z(mw, mh)))
        if not b:
            continue
        try:
            for t, x, y, rong, cao in _doc_anh(b):
                x, y, rong, cao = x * mw + x0, y * mh + y0, rong * mw, cao * mh
                cut = (x0 > 0 and x < x0 + 6) or (x0 == 0 and x + rong > mw - 6) or (y0 > 0 and y < y0 + 4) or (y0 == 0 and y + cao > mh - 4)
                ra.append((cut, t, x, y, rong, cao))
        finally:
            cg.CGImageRelease(b)
    giu = []
    for m in sorted(ra, key=lambda m: (m[0], -m[4])):           # chữ trọn vẹn trước, chữ bị cắt ở mép mảnh sau
        _c, t, x, y, rong, cao = m
        chong = any(min(x + rong, g[2] + g[4]) - max(x, g[2]) > 0.5 * min(rong, g[4]) and min(y + cao, g[3] + g[5]) - max(y, g[3]) > 0.5 * min(cao, g[5]) for g in giu)
        if not chong:
            giu.append(m)
    giu.sort(key=lambda m: (round(m[3] / (H * 0.02)), m[2]))
    return [(t, x / W, y / H, rong / W, cao / H) for _c, t, x, y, rong, cao in giu]


def _chup_thang(w: dict, han: float = 0.5):
    """Ảnh lấy thẳng từ hệ thống (khoảng 0,04 giây). Dịch vụ ghi màn hình của macOS đang kẹt thì hàm này đứng 30 giây, nên quá `han` là bỏ và nghỉ 5 phút (dùng chung sổ nghỉ với phần chụp ảnh)."""
    import tisa_desktop as D
    if not QN._L.get("co_cua_so") or time.time() < D._QN_NGHI["toi"]:
        return None
    ra, xong, bo = [], threading.Event(), threading.Event()

    def chay():
        a = QN._L["cg"].CGWindowListCreateImage(QN._L["Rc"](QN._L["Pt"](float("inf"), float("inf")), QN._L["Sz"](0, 0)), 8, int(w["id"]), 1)
        ra.append(a)
        xong.set()
        if bo.is_set() and a:
            QN._L["cg"].CGImageRelease(a)
    threading.Thread(target=chay, daemon=True).start()
    if xong.wait(han):
        return ra[0]
    bo.set()
    D._QN_NGHI["toi"] = time.time() + 1800
    return None


def _chup(w: dict):
    """Ảnh CGImage của riêng cửa sổ `w`. Nơi gọi phải nhả."""
    a = _chup_thang(w)
    if a:
        return a
    f = os.path.join(tempfile.gettempdir(), "tisa-doc-chu-%d-%d.png" % (os.getpid(), threading.get_ident()))
    try:
        r = subprocess.run(["/usr/sbin/screencapture", "-x", "-o", "-t", "png", "-l", str(int(w["id"])), f], capture_output=True, timeout=4)
        if r.returncode != 0 or not os.path.exists(f):
            return None
        return _mo_anh(f)
    except (OSError, subprocess.SubprocessError):
        return None
    finally:
        try:
            os.unlink(f)            # ảnh màn hình không để lại trên ổ
        except OSError:
            pass


def _mo_anh(f: str):
    cf, io = QN._L["cf"], QN._L["io"]
    io.CGImageSourceCreateWithData.argtypes, io.CGImageSourceCreateWithData.restype = [V, V], V
    io.CGImageSourceCreateImageAtIndex.argtypes, io.CGImageSourceCreateImageAtIndex.restype = [V, ctypes.c_size_t, V], V
    cf.CFDataCreate.argtypes, cf.CFDataCreate.restype = [V, ctypes.c_char_p, ctypes.c_long], V
    with open(f, "rb") as t:
        b = t.read()
    d = cf.CFDataCreate(None, b, len(b))
    n = io.CGImageSourceCreateWithData(d, None)
    a = io.CGImageSourceCreateImageAtIndex(n, 0, None) if n else None
    for x in (n, d):
        if x:
            cf.CFRelease(x)
    return a


def doc(w: dict) -> list:
    return doc_kem_dau(w)[0]


def doc_kem_dau(w: dict):
    """([{"ten", "o": {x, y, w, h}}] mọi dòng chữ thấy trong cửa sổ theo tọa độ màn hình, dấu hình của chính ảnh đó)."""
    if not _nap():
        return [], None
    with _khoa:
        a = _chup(w)
        if not a:
            return [], None
        try:
            return [{"ten": t, "o": {"x": w["x"] + x * w["w"], "y": w["y"] + y * w["h"], "w": rong * w["w"], "h": cao * w["h"]}} for t, x, y, rong, cao in _doc_manh(a)], _dau(a)
        finally:
            QN._L["cg"].CGImageRelease(a)


def tim_gan(w: dict, x: float, y: float, ten: str):
    """Tâm của nhãn `ten` quanh điểm (x, y): đọc lại riêng một mảnh nhỏ, vì thanh công cụ đọc cả dòng thì các nhãn dính nhau. None nếu không thấy."""
    import tisa_noi_lenh as L
    k = L.khong_dau(ten).replace(" ", "")
    if not k or not _nap():
        return None
    cg, R, P, Z = QN._L["cg"], QN._L["Rc"], QN._L["Pt"], QN._L["Sz"]
    with _khoa:
        a = _chup(w)
        if not a:
            return None
        try:
            t = cg.CGImageGetWidth(a) / w["w"]
            cg.CGImageCreateWithImageInRect.restype, cg.CGImageCreateWithImageInRect.argtypes = V, [V, R]
            tot = None
            for rong in (190, 110, 300):
                rx, ry = max(0, x - w["x"] - rong / 2), max(0, y - w["y"] - 24)
                b = cg.CGImageCreateWithImageInRect(a, R(P(rx * t, ry * t), Z(rong * t, 48 * t)))
                if not b:
                    continue
                try:
                    bw, bh = cg.CGImageGetWidth(b) / t, cg.CGImageGetHeight(b) / t
                    for chu, ox, oy, ow, oh in _doc_anh(b):
                        d = difflib.SequenceMatcher(None, k, L.khong_dau(chu).replace(" ", "")).ratio()
                        if d >= 0.8 and (tot is None or d > tot[0]):
                            tot = (d, w["x"] + rx + (ox + ow / 2) * bw, w["y"] + ry + (oy + oh / 2) * bh)
                finally:
                    cg.CGImageRelease(b)
                if tot and tot[0] > 0.95:
                    break
            return tot[1:] if tot else None
        finally:
            cg.CGImageRelease(a)


_DO = 160           # đủ mịn để thấy một ô đánh dấu đổi trạng thái: không thấy mà bấm lại là thành bấm hai lần


def dau_anh(w: dict):
    """Dấu vết hình của cửa sổ (thu nhỏ 48 x 48, đen trắng) để biết bấm xong màn hình có đổi không. None khi không chụp được."""
    if not _nap():
        return None
    a = _chup(w)
    if not a:
        return None
    try:
        return _dau(a)
    finally:
        QN._L["cg"].CGImageRelease(a)


def _dau(a):
    cg = QN._L["cg"]
    cg.CGColorSpaceCreateDeviceGray.restype = V
    cs = cg.CGColorSpaceCreateDeviceGray()
    o = ctypes.create_string_buffer(_DO * _DO)
    c = cg.CGBitmapContextCreate(ctypes.cast(o, V), _DO, _DO, 8, _DO, cs, 0)
    cg.CGColorSpaceRelease(cs)
    if not c:
        return None
    cg.CGContextSetInterpolationQuality(c, 1)
    cg.CGContextDrawImage(c, QN._L["Rc"](QN._L["Pt"](0, 0), QN._L["Sz"](_DO, _DO)), a)
    cg.CGContextRelease(c)
    return o.raw


def khac(a, b) -> int:
    """Số ô đổi rõ giữa hai dấu vết."""
    return 0 if a is None or b is None else sum(1 for x, y in zip(a, b) if abs(x - y) > 10)
