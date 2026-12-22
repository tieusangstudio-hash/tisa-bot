"""tisa_con_tro_win.py - Con chuột màu cam của TISA BOT trên Windows (22/12/2026), cùng dáng với bản Mac.

Chạy thành tiến trình riêng: python tisa_con_tro_win.py <tệp vị trí> <tệp cờ đóng>. tisa_chuot_rieng_win ghi vị trí và kiểu thao tác vào tệp, ở đây vẽ theo:
mũi tên cam sang hồng viền trắng, nhãn nhỏ "Đang bấm", "Đang gõ"..., vòng gợn mỗi lần bấm, viền cam thở nhẹ quanh màn hình. Các lớp đều trong suốt
và xuyên chuột (bấm xuyên qua được), không giành bàn phím. Thay bản PowerShell cũ: bật nhanh hơn, mượt hơn, không bị phần mềm diệt virus để ý.
15 phút không có thao tác thì tự thoát, lần sau tự bật lại.
"""
from __future__ import annotations

import ctypes
import json
import math
import os
import sys
import time

from PIL import Image, ImageDraw, ImageFilter, ImageFont

CAM = (255, 107, 33)
CHU = {"bam": "Đang bấm", "toi": "Đang bấm", "keo": "Đang kéo", "go": "Đang gõ", "cuon": "Đang cuộn", "di": "Đang di chuột", "chi": "Ở đây nè", "nhin": "Đang nhìn màn hình"}
DAY = 46                 # bề dày viền cam (điểm ảnh); nhỏ hơn dải bỏ qua khi so hình trong tisa_win_tay.VIEN
MUI = [(0, 0), (0, 25.5), (6.6, 19.6), (10.9, 29.2), (15.2, 27.4), (10.9, 18.0), (19.6, 18.0)]


# ---------------------------------------------------------------- vẽ (hàm thuần, xem thử được trên mọi máy)
def ve_mui(s: float = 1.0):
    """(ảnh mũi tên, mũi nhọn x, y)."""
    n = 4                                       # vẽ to gấp 4 rồi thu lại cho mịn
    W = H = int(46 * s)
    tx = ty = 7 * s
    k = 1.08 * s
    P = [((tx + x * k) * n, (ty + y * k) * n) for x, y in MUI]
    hinh = Image.new("L", (W * n, H * n), 0)
    ImageDraw.Draw(hinh).polygon(P, fill=255)
    day = max(1, int(1.8 * s * n))
    ngoai = Image.new("L", (W * n, H * n), 0)
    d = ImageDraw.Draw(ngoai)
    d.polygon(P, fill=255)
    d.line(P + [P[0], P[1]], fill=255, width=day * 2, joint="curve")
    for x, y in P:
        d.ellipse((x - day, y - day, x + day, y + day), fill=255)
    quang = ngoai.filter(ImageFilter.GaussianBlur(4.2 * s * n / 2))
    im = Image.new("RGBA", (W * n, H * n), (255, 92, 31, 0))
    im.putalpha(quang.point(lambda v: int(v * 0.62)))
    im.paste((255, 255, 255, 255), (0, 0), ngoai)
    mau = Image.new("RGBA", (1, H * n))
    for y in range(H * n):
        t = min(1.0, max(0.0, (y / n - ty) / (30 * k)))
        mau.putpixel((0, y), (int(255 + (245 - 255) * t), int(158 + (51 - 158) * t), int(46 + (107 - 46) * t), 255))
    im.paste(mau.resize((W * n, H * n)), (0, 0), hinh)
    return im.resize((W, H), Image.LANCZOS), tx, ty


def phong(co: int):
    for t in ("seguisb.ttf", "segoeui.ttf", "arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf", "DejaVuSans.ttf"):
        try:
            return ImageFont.truetype(os.path.join(os.environ.get("WINDIR", "C:\\Windows"), "Fonts", t) if not t.startswith("/") and os.name == "nt" else t, co)
        except OSError:
            continue
    return ImageFont.load_default()


def ve_nhan(chu: str, s: float = 1.0):
    f = phong(int(13 * s))
    b = f.getbbox(chu)
    cao = int(26 * s)
    rong = int(b[2] - b[0] + 34 * s)
    n = 4
    nen = Image.new("RGBA", (rong * n, cao * n), (18, 20, 33, 0))
    d = ImageDraw.Draw(nen)
    d.rounded_rectangle((n // 2, n // 2, rong * n - n, cao * n - n), radius=cao * n // 2, fill=(18, 20, 33, 224), outline=(255, 128, 64, 150), width=n)
    r = 3.6 * s * n
    x, y = 13 * s * n, cao * n / 2
    d.ellipse((x - r, y - r, x + r, y + r), fill=CAM + (255,))
    im = nen.resize((rong, cao), Image.LANCZOS)
    ImageDraw.Draw(im).text((22 * s, cao / 2), chu, font=f, fill=(255, 255, 255, 255), anchor="lm")
    return im


def ve_gon(s: float = 1.0, so: int = 14) -> list:
    """Các khung hình của vòng gợn khi bấm: lan từ 8 ra 70 điểm, mờ dần."""
    W, n, ra = int(90 * s), 3, []
    for i in range(so):
        p = (i + 1) / so
        e = 1 - (1 - p) ** 3
        im = Image.new("RGBA", (W * n, W * n), CAM + (0,))
        d = ImageDraw.Draw(im)
        c = W * n / 2
        for dk, a, dac in ((6 + 16 * e, 0.3 * (1 - p), True), (8 + 62 * e, 1 - p, False)):
            r = dk * s * n / 2
            o = (c - r, c - r, c + r, c + r)
            if dac:
                d.ellipse(o, fill=CAM + (int(255 * a),))
            else:
                d.ellipse(o, outline=CAM + (int(255 * a),), width=int(2.6 * s * n))
        ra.append(im.resize((W, W), Image.LANCZOS))
    return ra


def ve_vien(W: int, H: int) -> list:
    """[(ảnh, x, y)] bốn dải cam ở bốn mép màn hình, đậm ở mép và nhạt dần vào trong."""
    muc = [int(255 * 0.62 * (1 - i / DAY) ** 1.7) for i in range(DAY)]
    doc = Image.new("L", (1, DAY))
    doc.putdata(muc)
    ngang = Image.new("L", (DAY, 1))
    ngang.putdata(muc)

    def to(a):
        im = Image.new("RGBA", a.size, CAM + (0,))
        im.putalpha(a)
        return im
    tren, trai = doc.resize((W, DAY)), ngang.resize((DAY, max(1, H - 2 * DAY)))
    return [(to(tren), 0, 0), (to(tren.transpose(Image.FLIP_TOP_BOTTOM)), 0, H - DAY),
            (to(trai), 0, DAY), (to(trai.transpose(Image.FLIP_LEFT_RIGHT)), W - DAY, DAY)]


def diem_anh(im) -> bytes:
    """Ảnh RGBA -> BGRA đã nhân sẵn độ trong, đúng kiểu UpdateLayeredWindow cần."""
    return im.convert("RGBa").tobytes("raw", "BGRa")


# ---------------------------------------------------------------- cửa sổ trong suốt của Windows
def _chay(vt: str, dong: str) -> None:
    from ctypes import wintypes as wt
    u, g, k = ctypes.windll.user32, ctypes.windll.gdi32, ctypes.windll.kernel32
    try:
        u.SetProcessDpiAwarenessContext.argtypes = [ctypes.c_void_p]
        if not u.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4)):
            raise OSError
    except Exception:  # noqa: BLE001
        try:
            ctypes.windll.shcore.SetProcessDpiAwareness(2)
        except Exception:  # noqa: BLE001
            u.SetProcessDPIAware()
    LR = ctypes.c_ssize_t
    PROC = ctypes.WINFUNCTYPE(LR, wt.HWND, wt.UINT, wt.WPARAM, wt.LPARAM)
    u.DefWindowProcW.argtypes, u.DefWindowProcW.restype = [wt.HWND, wt.UINT, wt.WPARAM, wt.LPARAM], LR

    class WC(ctypes.Structure):
        _fields_ = [("style", wt.UINT), ("proc", PROC), ("a", ctypes.c_int), ("b", ctypes.c_int), ("inst", wt.HINSTANCE), ("icon", wt.HANDLE),
                    ("cur", wt.HANDLE), ("bg", wt.HANDLE), ("menu", wt.LPCWSTR), ("ten", wt.LPCWSTR)]

    class BF(ctypes.Structure):
        _fields_ = [("op", ctypes.c_byte), ("fl", ctypes.c_byte), ("alpha", ctypes.c_ubyte), ("fmt", ctypes.c_byte)]

    class BI(ctypes.Structure):
        _fields_ = [("size", wt.DWORD), ("w", ctypes.c_long), ("h", ctypes.c_long), ("planes", wt.WORD), ("bits", wt.WORD), ("comp", wt.DWORD),
                    ("isz", wt.DWORD), ("a", ctypes.c_long), ("b", ctypes.c_long), ("c", wt.DWORD), ("d", wt.DWORD)]

    class MI(ctypes.Structure):
        _fields_ = [("cb", wt.DWORD), ("m", wt.RECT), ("v", wt.RECT), ("f", wt.DWORD)]
    k.GetModuleHandleW.argtypes, k.GetModuleHandleW.restype = [wt.LPCWSTR], wt.HINSTANCE
    u.RegisterClassW.argtypes = [ctypes.POINTER(WC)]
    u.CreateWindowExW.argtypes = [wt.DWORD, wt.LPCWSTR, wt.LPCWSTR, wt.DWORD, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, wt.HWND, wt.HANDLE, wt.HINSTANCE, wt.LPVOID]
    u.CreateWindowExW.restype = wt.HWND
    u.GetDC.argtypes, u.GetDC.restype = [wt.HWND], wt.HDC
    u.ShowWindow.argtypes = [wt.HWND, ctypes.c_int]
    u.SetWindowPos.argtypes = [wt.HWND, wt.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, wt.UINT]
    u.UpdateLayeredWindow.argtypes = [wt.HWND, wt.HDC, ctypes.POINTER(wt.POINT), ctypes.POINTER(wt.SIZE), wt.HDC, ctypes.POINTER(wt.POINT), wt.COLORREF, ctypes.POINTER(BF), wt.DWORD]
    g.CreateCompatibleDC.argtypes, g.CreateCompatibleDC.restype = [wt.HDC], wt.HDC
    g.CreateDIBSection.argtypes = [wt.HDC, ctypes.POINTER(BI), wt.UINT, ctypes.POINTER(ctypes.c_void_p), wt.HANDLE, wt.DWORD]
    g.CreateDIBSection.restype = wt.HBITMAP
    g.SelectObject.argtypes, g.SelectObject.restype = [wt.HDC, wt.HGDIOBJ], wt.HGDIOBJ
    g.DeleteObject.argtypes, g.DeleteDC.argtypes = [wt.HGDIOBJ], [wt.HDC]
    u.MonitorFromPoint.argtypes, u.MonitorFromPoint.restype = [wt.POINT, wt.DWORD], ctypes.c_void_p
    u.GetMonitorInfoW.argtypes = [ctypes.c_void_p, ctypes.POINTER(MI)]
    inst = k.GetModuleHandleW(None)
    proc = PROC(lambda h, m, w, l: u.DefWindowProcW(h, m, w, l))
    wc = WC(0, proc, 0, 0, inst, None, None, None, None, "TisaConTroCam")
    u.RegisterClassW(ctypes.byref(wc))
    man = u.GetDC(None)

    class Hinh:
        """Một ảnh đã nằm sẵn trong bộ nhớ đồ họa."""
        def __init__(self, im):
            self.w, self.h = im.size
            b = BI(40, self.w, -self.h, 1, 32, 0, 0, 0, 0, 0, 0)
            p = ctypes.c_void_p()
            self.dc = g.CreateCompatibleDC(man)
            self.bmp = g.CreateDIBSection(self.dc, ctypes.byref(b), 0, ctypes.byref(p), None, 0)
            raw = diem_anh(im)
            ctypes.memmove(p, raw, len(raw))
            self.cu = g.SelectObject(self.dc, self.bmp)

        def bo(self):
            g.SelectObject(self.dc, self.cu)
            g.DeleteObject(self.bmp)
            g.DeleteDC(self.dc)

    class Lop:
        def __init__(self):
            # LAYERED | TRANSPARENT | TOPMOST | TOOLWINDOW | NOACTIVATE
            self.h = u.CreateWindowExW(0x80000 | 0x20 | 0x8 | 0x80 | 0x08000000, "TisaConTroCam", "TISA con trỏ", 0x80000000, 0, 0, 1, 1, None, None, inst, None)
            self.hien, self.cuoi = False, None

        def ve(self, hinh, x, y, alpha):
            a = int(max(0, min(255, alpha * 255)))
            if a <= 2:
                if self.hien:
                    u.ShowWindow(self.h, 0)
                    self.hien, self.cuoi = False, None
                return
            moi = (id(hinh), int(x), int(y), a)
            if moi != self.cuoi:
                bf = BF(0, 0, a, 1)
                u.UpdateLayeredWindow(self.h, man, ctypes.byref(wt.POINT(int(x), int(y))), ctypes.byref(wt.SIZE(hinh.w, hinh.h)), hinh.dc, ctypes.byref(wt.POINT(0, 0)), 0, ctypes.byref(bf), 2)
                self.cuoi = moi
            if not self.hien:
                u.ShowWindow(self.h, 8)
                self.hien = True

        def len(self):
            u.SetWindowPos(self.h, -1, 0, 0, 0, 0, 0x0013)

    def man_cua(x, y):
        i = MI(cb=ctypes.sizeof(MI))
        u.GetMonitorInfoW(u.MonitorFromPoint(wt.POINT(int(x), int(y)), 2), ctypes.byref(i))
        return i.m.left, i.m.top, i.m.right - i.m.left, i.m.bottom - i.m.top
    try:
        s = max(1.0, min(2.5, u.GetDpiForSystem() / 96.0))
    except Exception:  # noqa: BLE001
        s = 1.0
    im, tx, ty = ve_mui(s)
    mui, gon = Hinh(im), [Hinh(x) for x in ve_gon(s)]
    nhan: dict = {}
    vien_lop = [Lop() for _ in range(4)]
    vien_hinh, vien_man = [], None
    l_gon, l_nhan, l_mui = Lop(), Lop(), Lop()
    tt = {"x": -300.0, "y": -300.0, "hien": 0, "luc": 0.0, "kieu": ""}
    cx = cy = -300.0
    luc_cu = a_vien = a_mui = 0.0
    gon_t, gon_x, gon_y, sua, t0 = -1.0, 0.0, 0.0, 0, time.time()
    msg = wt.MSG()
    try:
        ctypes.windll.winmm.timeBeginPeriod(1)
    except Exception:  # noqa: BLE001
        pass
    truoc = time.time()
    while True:
        while u.PeekMessageW(ctypes.byref(msg), None, 0, 0, 1):
            u.TranslateMessage(ctypes.byref(msg))
            u.DispatchMessageW(ctypes.byref(msg))
        if os.path.exists(dong):
            return
        try:
            m = os.stat(vt).st_mtime_ns
            if m != sua:
                with open(vt, encoding="utf-8") as f:
                    tt = dict(tt, **json.load(f))
                sua = m
        except (OSError, ValueError):
            pass
        now = time.time()
        dt, truoc = min(0.1, now - truoc), now
        tuoi = now - float(tt["luc"] or 0)
        if min(tuoi, now - t0) > 900:           # tính từ lúc bật: tệp vị trí còn giữ giờ của lần dùng trước
            return
        hien = int(tt["hien"] or 0) > 0
        if tt["luc"] != luc_cu:
            luc_cu = tt["luc"]
            if hien:
                if cx < -200 and cy < -200:
                    cx, cy = tt["x"], tt["y"]           # lần đầu: hiện thẳng tại chỗ, khỏi bay từ góc vào
                if tt["kieu"] == "bam":
                    gon_t, gon_x, gon_y = 0.0, tt["x"], tt["y"]
                mm = man_cua(tt["x"], tt["y"])
                if mm != vien_man:
                    for h, *_ in vien_hinh:
                        h.bo()
                    vien_man, vien_hinh = mm, [(Hinh(i), x, y) for i, x, y in ve_vien(mm[2], mm[3])]
                for lp in vien_lop + [l_gon, l_nhan, l_mui]:
                    lp.len()
        muot = 1 - math.exp(-dt * 9)
        a_vien += ((1.0 if hien and tuoi < 10 else 0.0) - a_vien) * muot * 0.7
        a_mui += ((1.0 if hien and tuoi < 6 else 0.0) - a_mui) * min(1.0, muot * 2.4)
        nhip = 0.82 + 0.18 * math.sin((now - t0) * 1000 / 450)
        for lp, (h, x, y) in zip(vien_lop, vien_hinh):
            lp.ve(h, vien_man[0] + x, vien_man[1] + y, round(a_vien * nhip, 2))
        bay = 1 - math.exp(-dt * 34)
        cx, cy = cx + (tt["x"] - cx) * bay, cy + (tt["y"] - cy) * bay
        if hien or a_mui > 0.02:
            l_mui.ve(mui, cx - tx, cy - ty, a_mui)
            t = CHU.get(tt["kieu"], "TISA BOT")
            if t not in nhan:
                nhan[t] = Hinh(ve_nhan(t, s))
            lau = 6 if tt["kieu"] == "chi" else 2.5
            l_nhan.ve(nhan[t], cx + 24 * s, cy + 15 * s, a_mui * (1 if tuoi < lau else max(0.0, 1 - (tuoi - lau) / 0.6)))
        else:
            l_mui.ve(mui, 0, 0, 0)
            l_nhan.ve(mui, 0, 0, 0)
        if gon_t >= 0:
            gon_t += dt / 0.45
            if gon_t >= 1:
                gon_t = -1.0
                l_gon.ve(mui, 0, 0, 0)
            else:
                h = gon[min(len(gon) - 1, int(gon_t * len(gon)))]
                l_gon.ve(h, gon_x - h.w / 2, gon_y - h.h / 2, 1)
        nghi = a_vien < 0.01 and a_mui < 0.01 and gon_t < 0
        time.sleep(0.05 if nghi else 0.012)


if __name__ == "__main__":
    _chay(sys.argv[1], sys.argv[2])
