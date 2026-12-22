"""tisa_win_tay.py - MẮT và TAY của "Nói là làm" trên WINDOWS (22/12/2026).

Chủ báo: "test trên Windows thì Nói là làm vẫn chưa đọc và xem được màn hình, nhưng phần giao tiếp lại đọc được; cho phép điều khiển con chuột
màu cam để bấm nút". Hai chỗ khác nhau giữa hai phần:
- MẮT. Khung chat chụp CẢ màn hình (luôn ra ảnh). Nói là làm chỉ chụp RIÊNG một cửa sổ bằng PrintWindow: Chrome, Edge, ứng dụng vẽ bằng card đồ họa
  hay trả về ảnh đen hoặc trắng, và không có đường dự phòng. Ở đây: cửa sổ đang nằm trên thì cắt thẳng từ màn hình (đúng cái người dùng thấy);
  bị che thì mới chụp riêng, ảnh hỏng thì lại cắt từ màn hình; không có cửa sổ nào thì lấy cả màn hình.
- TAY. Cú bấm và phím gửi kiểu "ngầm" (PostMessage) thì Chrome lờ đi, phím tắt có Ctrl không ăn. Ở đây: con chuột cam bay tới chỗ cần bấm, bấm
  thật bằng SendInput, trả con trỏ của người dùng về chỗ cũ, rồi SO HÌNH trước và sau để biết có ăn không.

Chỉ dùng khi TISA BOT chạy trên Windows. Phần tính toán (không đụng hệ thống) kiểm được trên mọi máy.
"""
from __future__ import annotations

import ctypes
import os
import re
import sys
import threading
import time

WIN = sys.platform == "win32"
O = 160                 # lưới so hình, giống tisa_doc_chu: đủ mịn để thấy một ô tích đổi trạng thái
NGUONG = 10             # chênh độ sáng của một ô thì tính là đổi
VIEN = 60               # viền cam quanh màn hình thở nhẹ: bỏ dải này khi so hình
GON = 52                # bán kính vòng gợn cam lúc bấm: bỏ vùng này trong nửa giây đầu
_P: dict = {}
_khoa = threading.Lock()


# ---------------------------------------------------------------- hàm thuần
def ti_le_che(w: dict, tren: list) -> float:
    """Phần diện tích của `w` bị các cửa sổ `tren` (nằm trên nó) che, 0..1. Tính theo lưới 24x24, đủ để quyết định cách chụp."""
    if not tren or w["w"] <= 0 or w["h"] <= 0:
        return 0.0
    n = 24
    dem = 0
    for i in range(n):
        y = w["y"] + (i + 0.5) * w["h"] / n
        for j in range(n):
            x = w["x"] + (j + 0.5) * w["w"] / n
            if any(v["x"] <= x < v["x"] + v["w"] and v["y"] <= y < v["y"] + v["h"] for v in tren):
                dem += 1
    return dem / float(n * n)


def tren_cua(w: dict, ds: list) -> list:
    """Các cửa sổ nằm TRÊN `w` (ds xếp từ trên xuống) và có giao với nó."""
    ra = []
    for v in ds:
        if v["id"] == w["id"]:
            break
        if v["x"] < w["x"] + w["w"] and w["x"] < v["x"] + v["w"] and v["y"] < w["y"] + w["h"] and w["y"] < v["y"] + v["h"]:
            ra.append(v)
    return ra


def anh_hong(im) -> bool:
    """Ảnh chụp riêng cửa sổ ra gần như một màu (đen, trắng, xám) ở phần ruột: chụp hỏng. Bỏ 14% trên (thanh tiêu đề vẫn vẽ được dù ruột đen)."""
    if im is None:
        return True
    W, H = im.size
    if W < 20 or H < 20:
        return True
    z = im.crop((int(W * 0.02), int(H * 0.14), int(W * 0.98), int(H * 0.97))).convert("L").resize((64, 64))
    b = z.tobytes()
    if max(b) - min(b) < 10:
        return True
    toi = sum(1 for v in b if v < 6)
    return toi > len(b) * 0.97


def to_kin(im, goc: tuple, ds: list, kin) -> int:
    """Tô đen phần đang thấy của cửa sổ riêng tư (ngân hàng, ví, mật khẩu) trước khi ảnh rời máy. `ds` xếp trên xuống, `kin(w)` là hàm nhận biết.
    Cửa sổ riêng tư bị cửa sổ khác che thì phần bị che không tô. Trả số cửa sổ riêng tư."""
    rt = [w for w in ds if kin(w)]
    if not rt:
        return 0
    from PIL import Image, ImageDraw
    mat = Image.new("L", im.size, 0)
    d = ImageDraw.Draw(mat)
    for w in reversed(ds):
        x, y = w["x"] - goc[0], w["y"] - goc[1]
        d.rectangle((x, y, x + w["w"] - 1, y + w["h"] - 1), fill=255 if kin(w) else 0)
    im.paste((20, 20, 24), (0, 0, im.size[0], im.size[1]), mat)
    return len(rt)


def dau(im, bo: list = ()):
    """Dấu hình của ảnh: ảnh màu thu về O x O ô. `bo` là các ô chữ nhật (theo ảnh) không so: khung Nói là làm, viền cam, vòng gợn.
    Giữ cả màu: nút đổi từ xanh dương sang xanh lá mà độ sáng y nguyên thì so ảnh xám không thấy."""
    if im is None:
        return None
    if bo:
        from PIL import ImageDraw
        im = im.copy()
        d = ImageDraw.Draw(im)
        for x1, y1, x2, y2 in bo:
            d.rectangle((x1, y1, x2, y2), fill=(0, 0, 0))
    return im.convert("RGB").resize((O, O), 4)          # 4 = BOX: trung bình từng ô


def _lech(a, b):
    """Ảnh O x O: 255 ở ô có ít nhất một kênh màu lệch quá NGUONG."""
    from PIL import ImageChops
    r, g, bl = ImageChops.difference(a, b).split()
    return ImageChops.lighter(ImageChops.lighter(r, g), bl).point(lambda v: 255 if v > NGUONG else 0)


def so_doi(a, b, dong=None) -> int:
    """Số ô đổi rõ giữa hai dấu hình, trừ vùng tự chuyển động `dong` (video, quảng cáo trượt)."""
    if a is None or b is None:
        return 0
    from PIL import ImageChops
    z = _lech(a, b)
    if dong is not None:
        z = ImageChops.subtract(z, dong)
    return z.histogram()[255]


def tu_dong(a, b):
    """Mặt nạ các ô tự chuyển động giữa hai lần chụp cách nhau một chút, nới thêm hai ô mỗi phía."""
    if a is None or b is None:
        return None
    from PIL import ImageFilter
    return _lech(a, b).filter(ImageFilter.MaxFilter(5))


def chuan_hoa(x: float, y: float, man: tuple) -> tuple:
    """Toạ độ màn hình -> thang 0..65535 của SendInput trên cả màn hình ảo (nhiều màn hình, gốc có thể âm)."""
    vx, vy, vw, vh = man
    return (int(round((x - vx) * 65535.0 / max(1, vw - 1))), int(round((y - vy) * 65535.0 / max(1, vh - 1))))


def tam_nut(e: dict, x: float, y: float, w: dict) -> tuple:
    """AI chỉ một điểm trong ảnh: nếu đọc được nút nhỏ nằm ngay tại đó thì bấm giữa nút, khỏi lệch vài điểm ảnh ra mép."""
    o = (e or {}).get("o")
    if o and 4 <= o["w"] <= 420 and 4 <= o["h"] <= 130 and o["x"] <= x <= o["x"] + o["w"] and o["y"] <= y <= o["y"] + o["h"]:
        return o["x"] + o["w"] / 2, o["y"] + o["h"] / 2
    return x, y


# ---------------------------------------------------------------- hệ thống
def san() -> bool:
    """Bộ này dùng được trên máy đang chạy chưa."""
    if "ok" in _P:
        return _P["ok"]
    _P["ok"] = False
    if not WIN:
        return False
    try:
        import tisa_chuot_rieng_win as CR
        if not CR._nap():
            return False
        from ctypes import wintypes as wt
        u, k = ctypes.WinDLL("user32"), ctypes.WinDLL("kernel32")           # bản riêng: khai kiểu tham số ở đây không đụng tới nơi khác đang dùng windll.user32
        HW = wt.HWND
        u.GetCursorPos.argtypes = [ctypes.c_void_p]
        u.SetCursorPos.argtypes = [ctypes.c_int, ctypes.c_int]
        u.IsIconic.argtypes = u.IsWindowVisible.argtypes = [HW]
        u.ShowWindow.argtypes = [HW, ctypes.c_int]
        u.GetWindowLongW.argtypes = [HW, ctypes.c_int]
        u.GetWindowThreadProcessId.argtypes, u.GetWindowThreadProcessId.restype = [HW, ctypes.c_void_p], wt.DWORD
        u.PostMessageW.argtypes = [HW, wt.UINT, wt.WPARAM, wt.LPARAM]
        u.GetClassNameW.argtypes = [HW, wt.LPWSTR, ctypes.c_int]
        u.SendInput.argtypes, u.SendInput.restype = [wt.UINT, ctypes.c_void_p, ctypes.c_int], wt.UINT
        u.MapVirtualKeyW.argtypes = [wt.UINT, wt.UINT]
        u.VkKeyScanW.argtypes, u.VkKeyScanW.restype = [wt.WCHAR], ctypes.c_short
        k.OpenProcess.argtypes, k.OpenProcess.restype = [wt.DWORD, wt.BOOL, wt.DWORD], wt.HANDLE
        k.CloseHandle.argtypes = [wt.HANDLE]
        u.GetForegroundWindow.restype = wt.HWND
        u.SetForegroundWindow.argtypes = [wt.HWND]
        u.BringWindowToTop.argtypes = [wt.HWND]
        u.IsWindow.argtypes = [wt.HWND]
        u.AttachThreadInput.argtypes = [wt.DWORD, wt.DWORD, wt.BOOL]
        u.GetWindow.argtypes, u.GetWindow.restype = [wt.HWND, wt.UINT], wt.HWND

        class MS(ctypes.Structure):
            _fields_ = [("dx", ctypes.c_long), ("dy", ctypes.c_long), ("mouseData", wt.DWORD), ("dwFlags", wt.DWORD), ("time", wt.DWORD), ("extra", ctypes.c_size_t)]

        class KB(ctypes.Structure):
            _fields_ = [("wVk", wt.WORD), ("wScan", wt.WORD), ("dwFlags", wt.DWORD), ("time", wt.DWORD), ("extra", ctypes.c_size_t)]

        class U(ctypes.Union):
            _fields_ = [("mi", MS), ("ki", KB)]

        class IN(ctypes.Structure):
            _fields_ = [("type", wt.DWORD), ("u", U)]
        _P.update(u=u, k=k, wt=wt, MS=MS, KB=KB, U=U, IN=IN, CR=CR, ok=True)
    except Exception as e:  # noqa: BLE001
        print("[win_tay] không dùng được: %s: %s" % (type(e).__name__, e), file=sys.stderr)
        _P["ok"] = False
    return _P["ok"]


def man_ao() -> tuple:
    """(x, y, rộng, cao) của toàn bộ các màn hình ghép lại."""
    _dpi()
    g = _P["u"].GetSystemMetrics
    return g(76), g(77), g(78), g(79)


def _dpi() -> None:
    """Luồng này dùng toạ độ điểm ảnh thật, kể cả khi hai màn hình có độ phóng khác nhau (125%, 150%)."""
    try:
        f = _P["u"].SetThreadDpiAwarenessContext
        f.argtypes, f.restype = [ctypes.c_void_p], ctypes.c_void_p
        f(ctypes.c_void_p(-4))
    except Exception:  # noqa: BLE001 - Windows cũ không có hàm này
        pass


def _nhap(ds: list) -> None:
    """Gửi một chùm sự kiện chuột/phím liền nhau: Windows không để chuột người dùng chen vào giữa chùm."""
    a = (_P["IN"] * len(ds))(*ds)
    _P["u"].SendInput(len(ds), a, ctypes.sizeof(_P["IN"]))


def _chuot(co: int, x=None, y=None, du=0):
    if x is not None:
        nx, ny = chuan_hoa(x, y, man_ao())
        co |= 0x0001 | 0x8000 | 0x4000              # MOVE | ABSOLUTE | VIRTUALDESK
    else:
        nx = ny = 0
    return _P["IN"](0, _P["U"](mi=_P["MS"](nx, ny, du & 0xFFFFFFFF, co, 0, 0)))


def _phim(vk=0, scan=0, co=0):
    return _P["IN"](1, _P["U"](ki=_P["KB"](vk, scan, co, 0, 0)))


def cho_chuot() -> tuple:
    _dpi()
    pt = _P["wt"].POINT()
    _P["u"].GetCursorPos(ctypes.byref(pt))
    return pt.x, pt.y


def cua_so_go() -> int:
    """Cửa sổ đang nhận bàn phím."""
    return int(_P["u"].GetForegroundWindow() or 0)


def len_truoc(w: dict, han: float = 0.6) -> bool:
    if not w.get("id"):
        return True                 # màn hình nền: không có cửa sổ để đưa lên
    return _len_truoc(w, han)


def _len_truoc(w: dict, han: float) -> bool:
    """Đưa ĐÚNG cửa sổ này lên nhận bàn phím. So theo mã cửa sổ, không theo tên ứng dụng: khung "Nói là làm" cũng là Chrome, so tên thì chữ gõ chạy vào khung."""
    u = _P["u"]
    h = int(w["id"])
    if cua_so_go() == h:
        return True
    if not u.IsWindow(h):
        return False
    if u.IsIconic(h):
        u.ShowWindow(h, 9)
    het = time.time() + han
    for cach in range(3):
        if cach == 0:           # vừa có một sự kiện nhập từ mình thì Windows mới cho đổi cửa sổ trước (cách của PowerToys); di 0 điểm nên không ai thấy
            _nhap([_chuot(0x0001)])
            u.SetForegroundWindow(h)
        elif cach == 1:
            toi, kia = _P["k"].GetCurrentThreadId(), u.GetWindowThreadProcessId(cua_so_go(), None)
            noi = bool(kia and kia != toi and u.AttachThreadInput(toi, kia, True))
            try:
                u.BringWindowToTop(h)
                u.SetForegroundWindow(h)
            finally:
                if noi:
                    u.AttachThreadInput(toi, kia, False)
        else:
            _nhap([_phim(0x12), _phim(0x12, 0, 2)])
            u.SetForegroundWindow(h)
        for _ in range(8):
            if cua_so_go() == h:
                time.sleep(0.03)
                return True
            time.sleep(0.02)
        if time.time() > het:
            break
    return cua_so_go() == h


def quyen_cao(pid: int) -> bool:
    """Cửa sổ chạy quyền quản trị còn TISA BOT thì không: Windows chặn cú bấm và phím mà không báo gì."""
    try:
        sh, k = ctypes.windll.shell32, _P["k"]
        if sh.IsUserAnAdmin():
            return False
        a = ctypes.windll.advapi32
        a.OpenProcessToken.argtypes = [_P["wt"].HANDLE, _P["wt"].DWORD, ctypes.POINTER(_P["wt"].HANDLE)]
        h = k.OpenProcess(0x1000, False, int(pid))
        if not h:
            return True
        t = _P["wt"].HANDLE()
        ok = a.OpenProcessToken(h, 0x0008, ctypes.byref(t))
        if ok:
            k.CloseHandle(t)
        k.CloseHandle(h)
        return not ok
    except Exception:  # noqa: BLE001
        return False


# ---------------------------------------------------------------- MẮT
def _la_lop(w: dict) -> bool:
    """Cửa sổ vẽ kiểu "lớp" (WS_EX_LAYERED): chụp màn hình thường sẽ thiếu nó, phải xin kèm."""
    return bool(w.get("id")) and bool(_P["u"].GetWindowLongW(int(w["id"]), -20) & 0x80000)


def chup_man(lop: bool = False):
    """(ảnh RGB của mọi màn hình, gốc x, gốc y). Điểm ảnh của ảnh trùng toạ độ bấm."""
    from PIL import ImageGrab
    vx, vy, vw, vh = man_ao()
    try:
        im = ImageGrab.grab(include_layered_windows=lop, all_screens=True).convert("RGB")
    except Exception:  # noqa: BLE001 - máy ảo, màn hình từ xa: chụp nhiều màn hình không được thì lấy màn hình chính
        im = ImageGrab.grab().convert("RGB")
        vx, vy, vw, vh = 0, 0, _P["u"].GetSystemMetrics(0), _P["u"].GetSystemMetrics(1)
    if vw and vh and im.size != (vw, vh):           # tiến trình bị Windows thu phóng: đưa về đúng thang toạ độ bấm
        im = im.resize((vw, vh))
    return im, vx, vy


def man_cua(w: dict | None) -> tuple:
    """(x, y, rộng, cao) của màn hình đang chứa cửa sổ; không có cửa sổ thì màn hình chính."""
    u, wt = _P["u"], _P["wt"]

    class MI(ctypes.Structure):
        _fields_ = [("cb", wt.DWORD), ("m", wt.RECT), ("v", wt.RECT), ("f", wt.DWORD)]
    try:
        u.MonitorFromWindow.argtypes, u.MonitorFromWindow.restype = [wt.HWND, wt.DWORD], ctypes.c_void_p
        u.GetMonitorInfoW.argtypes = [ctypes.c_void_p, ctypes.c_void_p]
        i = MI(cb=ctypes.sizeof(MI))
        if u.GetMonitorInfoW(u.MonitorFromWindow(int((w or {}).get("id") or 0), 1 if not w else 2), ctypes.byref(i)):
            return i.m.left, i.m.top, i.m.right - i.m.left, i.m.bottom - i.m.top
    except Exception:  # noqa: BLE001
        pass
    return 0, 0, u.GetSystemMetrics(0), u.GetSystemMetrics(1)


def _cat(im, goc, w):
    x, y = int(round(w["x"] - goc[0])), int(round(w["y"] - goc[1]))
    a, b, c, d = max(0, x), max(0, y), min(im.size[0], int(x + w["w"])), min(im.size[1], int(y + w["h"]))
    if c - a < 40 or d - b < 40:
        return None, (0, 0)
    return im.crop((a, b, c, d)), (a + goc[0], b + goc[1])


def _khop(rieng, w: dict, tren: list, che: float) -> bool:
    """Ảnh chụp riêng có giống phần đang thấy trên màn hình không. Chrome có lúc trả về khung hình cũ hoặc trắng một mảng mà không báo lỗi."""
    if che > 0.8:
        return True                 # gần như bị che hết, không có gì để so
    im, gx, gy = chup_man(_la_lop(w))
    c, goc = _cat(im, (gx, gy), w)
    if c is None or abs(goc[0] - w["x"]) > 1 or abs(goc[1] - w["y"]) > 1 or abs(c.size[0] - w["w"]) > 2 or abs(c.size[1] - w["h"]) > 2:
        return True                 # cửa sổ thò ra ngoài màn hình: ảnh riêng đầy đủ hơn
    bo = [(v["x"] - w["x"], v["y"] - w["y"], v["x"] + v["w"] - w["x"], v["y"] + v["h"] - w["y"]) for v in tren]
    return so_doi(dau(rieng.resize(c.size), bo), dau(c, bo)) < O * O * (1 - che) * 0.2


def chup(w: dict, kin=None):
    """(ảnh cửa sổ, gốc x, gốc y, cách chụp). Luôn cố ra được ảnh nhìn thấy nội dung. None nếu cửa sổ không nằm trên màn hình nào."""
    CR = _P["CR"]
    ds = CR.liet_ke_cua_so()
    tren = tren_cua(w, ds)
    che = ti_le_che(w, tren)
    if che >= 0.02:                 # có thứ nằm đè lên: chụp riêng cửa sổ trước
        import tempfile
        tep = os.path.join(tempfile.gettempdir(), "tisa-win-%d.jpg" % threading.get_ident())
        try:
            from pathlib import Path
            if CR.chup_cua_so_id(w["id"], Path(tep)):
                from PIL import Image
                with Image.open(tep) as t:
                    rieng = t.convert("RGB")
                if not anh_hong(rieng) and _khop(rieng, w, tren, che):
                    return rieng, w["x"], w["y"], "riêng"
        except Exception:  # noqa: BLE001
            pass
        finally:
            try:
                os.unlink(tep)
            except OSError:
                pass
    im, gx, gy = chup_man(_la_lop(w))
    if kin is not None:
        to_kin(im, (gx, gy), ds, kin)
    c, goc = _cat(im, (gx, gy), w)
    if c is None:
        return None
    if c.getextrema() == ((0, 0), (0, 0), (0, 0)):
        raise RuntimeError("màn hình chụp ra toàn màu đen: máy đang khóa hoặc tắt màn hình")
    return c, goc[0], goc[1], "màn hình" if che < 0.02 else "màn hình, bị che %d%%" % round(che * 100)


def chup_toan(w: dict | None = None, kin=None):
    """(ảnh cả màn hình đang chứa cửa sổ `w`, gốc x, gốc y), đã tô đen cửa sổ ngân hàng, ví, mật khẩu."""
    im, gx, gy = chup_man(True)
    if kin is not None:
        to_kin(im, (gx, gy), _P["CR"].liet_ke_cua_so(), kin)
    mx, my, mw, mh = man_cua(w)
    c, goc = _cat(im, (gx, gy), {"x": mx, "y": my, "w": mw, "h": mh})
    if c is not None:
        im, (gx, gy) = c, goc
    if im.getextrema() == ((0, 0), (0, 0), (0, 0)):
        raise RuntimeError("màn hình chụp ra toàn màu đen: máy đang khóa hoặc tắt màn hình")
    return im, gx, gy


def ghi_anh(im, tep, canh: int = 1280, goc_tep=None) -> tuple:
    """Lưu ảnh cho AI, cạnh dài tối đa `canh`. Trả (rộng, cao, tỉ lệ thật/ảnh)."""
    if goc_tep:
        try:
            im.save(str(goc_tep), "JPEG", quality=88)
        except OSError:
            pass
    k = max(im.size) / float(canh)
    if k > 1.0:
        nho = im.resize((max(1, round(im.size[0] / k)), max(1, round(im.size[1] / k))), 1)
    else:
        nho = im
    nho.save(str(tep), "JPEG", quality=82)
    return nho.size[0], nho.size[1], im.size[0] / float(nho.size[0])


def _bo_so(w: dict, goc: tuple, co: tuple, diem=None) -> list:
    """Vùng không so: cửa sổ nằm đè lên (khung Nói là làm nhấp nháy), viền cam ở mép màn hình, vòng gợn quanh chỗ vừa bấm."""
    ra = [(v["x"] - goc[0], v["y"] - goc[1], v["x"] + v["w"] - goc[0], v["y"] + v["h"] - goc[1]) for v in tren_cua(w, _P["CR"].liet_ke_cua_so())]
    vx, vy, vw, vh = man_ao()
    W, H = co
    trai, tren, phai, duoi = vx + VIEN - goc[0], vy + VIEN - goc[1], vx + vw - VIEN - goc[0], vy + vh - VIEN - goc[1]
    if trai > 0:
        ra.append((0, 0, trai, H))
    if tren > 0:
        ra.append((0, 0, W, tren))
    if phai < W:
        ra.append((phai, 0, W, H))
    if duoi < H:
        ra.append((0, duoi, W, H))
    if diem:
        x, y, r = diem[0] - goc[0], diem[1] - goc[1], GON * _phong()
        ra.append((x - r, y - r, x + r * 3, y + r))           # kèm nhãn "Đang bấm" bên phải con trỏ
    return ra


def _phong() -> float:
    try:
        return max(1.0, min(2.5, _P["u"].GetDpiForSystem() / 96.0))
    except Exception:  # noqa: BLE001
        return 1.0


def dau_cua_so(w: dict, diem=None) -> tuple:
    """(dấu hình bỏ vùng quanh chỗ bấm, dấu hình đủ) của cửa sổ, lấy thẳng từ màn hình. (None, None) nếu không chụp được."""
    try:
        im, gx, gy = chup_man(_la_lop(w))
        c, goc = _cat(im, (gx, gy), w)
        if c is None:
            return None, None
        du = dau(c, _bo_so(w, goc, c.size))
        return (dau(c, _bo_so(w, goc, c.size, diem)) if diem else du), du
    except Exception:  # noqa: BLE001
        return None, None


# ---------------------------------------------------------------- TAY
def ai_dang_che(w: dict, x: float, y: float) -> dict | None:
    """Cửa sổ khác đang nằm ngay tại điểm cần bấm (cùng ứng dụng, như bảng chọn thả xuống, thì không tính)."""
    for v in _P["CR"].liet_ke_cua_so():
        if v["id"] == w["id"]:
            return None
        if v["x"] <= x < v["x"] + v["w"] and v["y"] <= y < v["y"] + v["h"]:
            noi = "Nói là làm" in (v.get("tieu_de") or "")
            return v if noi or v["pid"] != w["pid"] else None
    return None


def bay_toi(x: float, y: float, nhan: str = "toi", cho: float = 0.16) -> None:
    """Con chuột cam bay tới điểm, chưa bấm."""
    try:
        _P["CR"].hien_con_tro(x, y, nhan)
        time.sleep(cho)
    except Exception:  # noqa: BLE001
        pass


def bam(x: float, y: float, nut: str = "left", lan: int = 1) -> None:
    """Bấm thật tại điểm (SendInput), con trỏ của người dùng trở về chỗ cũ ngay sau đó."""
    u = _P["u"]
    phai = (nut == "right") != bool(u.GetSystemMetrics(23))         # người thuận tay trái đã đổi hai nút chuột
    xuong, len_ = (0x0008, 0x0010) if phai else (0x0002, 0x0004)
    with _khoa:
        cu = cho_chuot()
        try:
            _nhap([_chuot(0, x, y)])
            time.sleep(0.035)                   # trang web cần một nhịp rê chuột tới rồi mới nhận cú bấm
            for i in range(lan):
                _nhap([_chuot(xuong, x, y)])
                time.sleep(0.03)
                _nhap([_chuot(len_, x, y)])
                if i + 1 < lan:
                    time.sleep(0.05)
            time.sleep(0.03)
        finally:
            u.SetCursorPos(int(cu[0]), int(cu[1]))


def keo(x1: float, y1: float, x2: float, y2: float, giay: float = 0.5) -> None:
    """Kéo thả bằng chuột thật, con chuột cam đi theo. Luôn thả nút, kể cả khi có lỗi giữa chừng."""
    u, CR = _P["u"], _P["CR"]
    xuong, len_ = (0x0008, 0x0010) if u.GetSystemMetrics(23) else (0x0002, 0x0004)
    with _khoa:
        cu = cho_chuot()
        _nhap([_chuot(0, x1, y1)])
        time.sleep(0.05)
        _nhap([_chuot(xuong, x1, y1)])
        try:
            time.sleep(0.15)
            n = max(10, int(giay / 0.016))
            for i in range(1, n + 1):
                t = i / n
                t = t * t * (3 - 2 * t)
                x, y = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t
                _nhap([_chuot(0, x, y)])
                if i % 3 == 0:
                    CR.hien_con_tro(x, y, "keo")
                time.sleep(0.016)
            time.sleep(0.12)
        finally:
            _nhap([_chuot(len_, x2, y2)])
            time.sleep(0.05)
            u.SetCursorPos(int(cu[0]), int(cu[1]))


def cuon(w: dict, nac: int) -> None:
    """Lăn chuột thật giữa cửa sổ. nac > 0 là xuống."""
    y = w["y"] + w["h"] * 0.55
    x = next((a for a in (w["x"] + w["w"] * t for t in (0.5, 0.25, 0.75, 0.1, 0.9)) if not ai_dang_che(w, a, y)), w["x"] + w["w"] / 2)       # né khung Nói là làm đang nằm đè
    _P["CR"].hien_con_tro(x, y, "cuon")
    with _khoa:
        cu = cho_chuot()
        try:
            _nhap([_chuot(0, x, y)])
            time.sleep(0.03)
            for _ in range(min(40, abs(int(nac)))):
                _nhap([_chuot(0x0800, None, None, -120 if nac > 0 else 120)])
                time.sleep(0.008)
        finally:
            _P["u"].SetCursorPos(int(cu[0]), int(cu[1]))


# ---- chữ: gõ thẳng Unicode (không qua bộ gõ Telex/VNI); bài dài thì dán
def _chum_chu(chu: str) -> list:
    """Chuỗi -> danh sách (mã phím, đơn vị UTF-16, cờ) cho SendInput. Hàm thuần."""
    ra = []
    for ch in chu:
        if ch in "\r":
            continue
        if ch == "\n":
            ra += [(0x0D, 0, 0), (0x0D, 0, 2)]
            continue
        raw = ch.encode("utf-16-le")
        dv = [int.from_bytes(raw[i:i + 2], "little") for i in range(0, len(raw), 2)]
        ra += [(0, v, 4) for v in dv] + [(0, v, 4 | 2) for v in dv]
    return ra


def _bo_tam_doc():
    u, k, wt = _P["u"], _P["k"], _P["wt"]
    u.GetClipboardData.argtypes, u.GetClipboardData.restype = [wt.UINT], wt.HANDLE
    k.GlobalLock.argtypes, k.GlobalLock.restype = [wt.HANDLE], ctypes.c_void_p
    k.GlobalUnlock.argtypes = [wt.HANDLE]
    if not _mo_bo_tam():
        return None
    try:
        h = u.GetClipboardData(13)
        if not h:
            return None
        p = k.GlobalLock(h)
        try:
            return ctypes.wstring_at(p) if p else None
        finally:
            k.GlobalUnlock(h)
    finally:
        u.CloseClipboard()


def _mo_bo_tam() -> bool:
    u = _P["u"]
    u.OpenClipboard.argtypes = [_P["wt"].HWND]
    for _ in range(12):                 # ứng dụng khác đang giữ clipboard (Unikey, trình quản lý clipboard): đợi một chút
        if u.OpenClipboard(None):
            return True
        time.sleep(0.02)
    return False


def _bo_tam_ghi(chu: str) -> bool:
    u, k, wt = _P["u"], _P["k"], _P["wt"]
    k.GlobalAlloc.argtypes, k.GlobalAlloc.restype = [wt.UINT, ctypes.c_size_t], wt.HANDLE
    k.GlobalLock.argtypes, k.GlobalLock.restype = [wt.HANDLE], ctypes.c_void_p
    k.GlobalUnlock.argtypes = [wt.HANDLE]
    u.SetClipboardData.argtypes, u.SetClipboardData.restype = [wt.UINT, wt.HANDLE], wt.HANDLE
    raw = chu.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-16-le") + b"\0\0"
    h = k.GlobalAlloc(0x0002, len(raw))
    if not h:
        return False
    p = k.GlobalLock(h)
    if not p:
        return False
    ctypes.memmove(p, raw, len(raw))
    k.GlobalUnlock(h)
    if not _mo_bo_tam():
        return False
    try:
        u.EmptyClipboard()
        return bool(u.SetClipboardData(13, h))
    finally:
        u.CloseClipboard()


def go(chu: str) -> str:
    """Gõ vào ô đang chọn. Trả cách đã dùng."""
    if len(chu) <= 160 and "\n" not in chu:
        ds = _chum_chu(chu)
        for i in range(0, len(ds), 24):
            _nhap([_phim(*d) for d in ds[i:i + 24]])
            time.sleep(0.006)
        return "gõ"
    cu = _bo_tam_doc()
    if _bo_tam_ghi(chu):
        time.sleep(0.03)
        phim({"ctrl"}, "v")
        time.sleep(0.35)
        if cu is not None:
            _bo_tam_ghi(cu)
        return "dán"
    for d in _chum_chu(chu):
        _nhap([_phim(*d)])
        time.sleep(0.002)
    return "gõ"


_MO_RONG = {0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2D, 0x2E, 0x5B, 0x5C}        # phím mở rộng: thiếu cờ này thì mũi tên thành số ở bàn phím phụ


def phim(mods, ten: str) -> None:
    """Nhấn phím hoặc tổ hợp thật."""
    import tisa_chuot_rieng_win as CRW
    vk = CRW.ma_phim(ten)
    if vk is None:
        m = re.fullmatch(r"f(\d{1,2})", str(ten or "").lower())
        if m and 1 <= int(m.group(1)) <= 24:
            vk = 0x6F + int(m.group(1))
        elif len(str(ten or "")) == 1:
            r = _P["u"].VkKeyScanW(ten) & 0xFFFF
            if r == 0xFFFF:
                raise RuntimeError("Phím không biết: %s" % ten)
            vk = r & 0xFF
            if r & 0x100:
                mods = set(mods) | {"shift"}
        else:
            raise RuntimeError("Phím không biết: %s" % ten)
    u = _P["u"]

    def mot(v, tha=False):
        return _phim(v, u.MapVirtualKeyW(v, 0) & 0xFFFF, (1 if v in _MO_RONG else 0) | (2 if tha else 0))
    ms = [CRW.VK[m] for m in ("ctrl", "alt", "shift", "cmd") if m in set(mods)]
    _nhap([mot(m) for m in ms] + [mot(vk)])
    time.sleep(0.03)
    _nhap([mot(vk, True)] + [mot(m, True) for m in reversed(ms)])


# ---------------------------------------------------------------- bấm rồi xem có ăn không
def cac_cua_so(w: dict) -> set:
    """Các cửa sổ đang mở; tên và cỡ chỉ tính cửa sổ của chính ứng dụng đó (tên thẻ nhạc, đồng hồ ở nơi khác tự đổi hoài)."""
    return {(v["id"], v.get("tieu_de") or "", round(v["w"]), round(v["h"])) if v["pid"] == w.get("pid") else (v["id"],) for v in _P["CR"].liet_ke_cua_so() if "Nói là làm" not in (v.get("tieu_de") or "")}


def truoc_khi(w: dict, diem=None) -> dict:
    """Trạng thái trước khi bấm: hai dấu hình cách nhau một chút để biết chỗ nào tự chuyển động."""
    a, a2 = dau_cua_so(w, diem)
    time.sleep(0.09)
    b, b2 = dau_cua_so(w, diem)
    return {"gan": b or a, "du": b2 or a2, "dong": tu_dong(a2, b2), "cs": cac_cua_so(w)}


def da_doi(w: dict, tr: dict, diem=None, han: float = 0.9, can: int = 4) -> int:
    """Màn hình đổi bao nhiêu ô so với `tr` (0 = không đổi, O*O = mở thêm cửa sổ hoặc đổi tên thẻ). Nửa giây đầu bỏ qua vòng gợn cam quanh chỗ bấm."""
    t0 = time.time()
    while True:
        time.sleep(0.07)
        t = time.time() - t0
        if cac_cua_so(w) != tr["cs"]:
            return O * O
        gan, du = dau_cua_so(w, diem)
        if gan is None or tr["du"] is None:                 # không chụp được để so (máy khóa giữa chừng): đừng báo sai là "không đổi"
            return 1
        n = so_doi(*((tr["gan"], gan) if diem is not None and t < 0.55 else (tr["du"], du)), tr["dong"])
        if n >= can and (n > O * O // 40 or t > 0.4):           # đổi ít mà thoáng qua là màu sáng lên khi rê chuột tới, chưa phải đã nhận cú bấm
            return n
        if t > han:
            return 0


# ---------------------------------------------------------------- hộp chọn tệp của Windows (Mở, Tải lên)
def _con_cua(h: int) -> list:
    """[(mã, lớp, số hiệu)] mọi ô, nút bên trong cửa sổ `h`."""
    u, wt, CR = _P["u"], _P["wt"], _P["CR"]
    ra: list = []

    def cb(c, _l):
        ra.append((int(c), CR._chu(c, u.GetClassNameW), int(u.GetDlgCtrlID(c))))
        return True
    u.GetDlgCtrlID.argtypes = [wt.HWND]
    u.EnumChildWindows.argtypes = [wt.HWND, CR._L["ENUM"], wt.LPARAM]
    u.EnumChildWindows(int(h), CR._L["ENUM"](cb), 0)
    return ra


def _o_ten_tep(con: list, ong) -> int:
    """Ô "Tên tệp" của hộp chọn tệp: ô chữ nằm trong ô thả xuống số hiệu 0x47C (hộp Mở). Hàm thuần: `ong(mã)` trả danh sách mã các cửa sổ cha."""
    khung = {c for c, _l, so in con if so == 0x47C}
    for c, l, so in con:
        if l.lower() == "edit" and (so == 0x47C or khung & set(ong(c))):
            return c
    return 0


def hop_chon_tep():
    """Hộp chọn tệp đang mở: {w, o, nut} hoặc None. Đọc thẳng bằng hàm hệ thống, chạy được cả khi không đọc được nút của ứng dụng."""
    u, wt = _P["u"], _P["wt"]
    u.GetParent.argtypes, u.GetParent.restype = [wt.HWND], wt.HWND
    for w in _P["CR"].liet_ke_cua_so():
        if w.get("lop_cua_so") != "#32770":
            continue
        con = _con_cua(w["id"])

        def ong(c):
            ra, h = [], c
            for _ in range(6):
                h = int(u.GetParent(h) or 0)
                if not h or h == int(w["id"]):
                    break
                ra.append(h)
            return ra
        o = _o_ten_tep(con, ong)
        nut = next((c for c, l, so in con if so == 1 and l.lower() == "button"), 0)
        if o and nut:
            return {"w": w, "o": o, "nut": nut}
    return None


def chon_tep(hop: dict, duong: str, han: float = 2.5) -> bool:
    """Điền đường dẫn vào ô Tên tệp rồi bấm nút Mở. True khi hộp đóng lại (Windows đã nhận tệp)."""
    u, wt = _P["u"], _P["wt"]
    u.SendMessageW.argtypes, u.SendMessageW.restype = [wt.HWND, wt.UINT, wt.WPARAM, ctypes.c_void_p], ctypes.c_ssize_t
    len_truoc(hop["w"])
    b = ctypes.create_unicode_buffer(duong)
    u.SendMessageW(hop["o"], 0x000C, 0, ctypes.addressof(b))          # WM_SETTEXT
    time.sleep(0.12)
    for lan in range(2):
        if lan == 0:
            u.PostMessageW(hop["nut"], 0x00F5, 0, 0)                 # BM_CLICK
        else:
            u.PostMessageW(hop["w"]["id"], 0x0111, 1, hop["nut"])     # WM_COMMAND IDOK
        het = time.time() + han / 2
        while time.time() < het:
            if not u.IsWindow(int(hop["w"]["id"])) or not u.IsWindowVisible(int(hop["w"]["id"])):
                return True
            time.sleep(0.06)
    return False
