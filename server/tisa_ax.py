"""Đọc nút của một cửa sổ và bấm thẳng bằng Trợ năng của macOS (ctypes, không gọi chương trình ngoài).

Vì sao không dùng agent-desktop cho "Nói là làm" trên macOS (20/12/2026): nó đòi danh sách cửa sổ TOÀN MÁY đứng yên rồi mới đọc. Có khung nổi của
Chrome, máy quay màn hình hay con trỏ AI khác đang chạy thì nó báo "window inventory did not stabilize" sau nhiều giây và trả 0 nút: người dùng nói mà
không có gì xảy ra. Bản này hỏi đúng một ứng dụng, bỏ ngay nhánh nằm ngoài khung nhìn, có hạn giờ: thiếu thì trả phần đã đọc được.

Mã phần tử: "@ax<lần đọc>:e<số>". Giữ phần tử của vài lần đọc gần nhất để bấm ngay, không phải tìm lại."""
import ctypes
import itertools
import re
import threading
import time
from urllib.parse import unquote

import tisa_chuot_rieng as CR

V = ctypes.c_void_p
_khoa = threading.RLock()
_dem = itertools.count(1)
_LAN: dict = {}             # sid -> {"pt": {số: phần tử}, "w": cửa sổ}
_bat: dict = {}             # pid -> đã bật cây trang web
_treo: dict = {}
TREO = "ứng dụng này đang không trả lời (treo hoặc bận)"
TOAN = "cửa sổ đang ở chế độ toàn màn hình"
GIU_LAN = 6
HAN_GIAY, HAN_NUT = 1.6, 6000

_TT = ("AXRole", "AXSubrole", "AXTitle", "AXDescription", "AXValue", "AXPosition", "AXSize", "AXChildren", "AXEnabled", "AXSelected", "AXPlaceholderValue", "AXHelp", "AXFocused", "AXRoleDescription")
_VAI = {"AXButton": "button", "AXLink": "link", "AXTextField": "textfield", "AXTextArea": "textarea", "AXSearchField": "searchfield", "AXSecureTextField": "securetextfield", "AXCheckBox": "checkbox", "AXRadioButton": "radio",
        "AXPopUpButton": "combobox", "AXComboBox": "combobox", "AXMenuButton": "menubutton", "AXMenuItem": "menuitem", "AXMenuBarItem": "menuitem", "AXSlider": "slider", "AXDisclosureTriangle": "disclosure", "AXIncrementor": "stepper",
        "AXColorWell": "button", "AXDockItem": "button", "AXSwitch": "switch", "AXTab": "tab"}
_DONG = ("AXRow", "AXCell")
_CO_THE = ("AXGroup", "AXImage", "AXStaticText", "AXHeading", "AXCell", "AXRow", "AXListItem")      # trang web hay làm nút bằng khối thường có gắn bấm
_PC: dict = {}


def _nap() -> bool:
    if "dung" in _PC:            # không hỏi `if _PC`: đưa cửa sổ lên trước cũng ghi vào đây, mà lúc đó phần đọc màn hình chưa nạp
        return True
    if not CR._nap():
        return False
    ag, cf = CR._P["ag"], CR._P["cf"]
    ag.AXUIElementCopyMultipleAttributeValues.argtypes = [V, V, ctypes.c_uint32, ctypes.POINTER(V)]
    ag.AXUIElementCopyMultipleAttributeValues.restype = ctypes.c_int32
    ag.AXUIElementSetMessagingTimeout.argtypes = [V, ctypes.c_float]
    ag.AXUIElementSetMessagingTimeout.restype = ctypes.c_int32
    ag.AXValueGetValue.argtypes = [V, ctypes.c_uint32, V]
    ag.AXValueGetValue.restype = ctypes.c_bool
    ag.AXValueGetType.argtypes = [V]
    ag.AXValueGetType.restype = ctypes.c_uint32
    ag.AXValueGetTypeID.restype = ctypes.c_ulong
    ag.AXUIElementGetTypeID.restype = ctypes.c_ulong
    cf.CFArrayCreate.argtypes = [V, ctypes.POINTER(V), ctypes.c_long, V]
    cf.CFArrayCreate.restype = V
    cf.CFArrayGetTypeID.restype = cf.CFBooleanGetTypeID.restype = cf.CFNumberGetTypeID.restype = ctypes.c_ulong
    cf.CFStringGetLength.argtypes = [V]
    cf.CFStringGetLength.restype = ctypes.c_long
    cf.CFRetain.argtypes = [V]
    cf.CFRetain.restype = V
    ten = [CR._s(x) for x in _TT]
    mang = cf.CFArrayCreate(None, (V * len(ten))(*ten), len(ten), V.in_dll(cf, "kCFTypeArrayCallBacks") and ctypes.addressof(ctypes.c_char.in_dll(cf, "kCFTypeArrayCallBacks")))
    lay = None
    try:
        lay = ag._AXUIElementGetWindow
        lay.argtypes, lay.restype = [V, ctypes.POINTER(ctypes.c_uint32)], ctypes.c_int32
    except AttributeError:
        pass
    _PC.update(ag=ag, cf=cf, mang=mang, lay=lay, t_str=cf.CFStringGetTypeID(), t_arr=cf.CFArrayGetTypeID(), t_bool=cf.CFBooleanGetTypeID(), t_num=cf.CFNumberGetTypeID(), t_ax=ag.AXValueGetTypeID(), t_el=ag.AXUIElementGetTypeID(),
               dung=V.in_dll(cf, "kCFBooleanTrue").value)
    return True


def _chu(ref) -> str:
    cf = _PC["cf"]
    n = min(cf.CFStringGetLength(ref), 1200) * 4 + 1
    b = ctypes.create_string_buffer(n)
    if cf.CFStringGetCString(ref, b, n, 0x08000100):
        return b.value.decode("utf-8", "ignore")
    return ""


def _gia_tri(ref):
    """CF -> Python. Mảng phần tử trả danh sách con trỏ ĐÃ GIỮ (người gọi phải thả)."""
    cf, ag = _PC["cf"], _PC["ag"]
    if not ref:
        return None
    t = cf.CFGetTypeID(ref)
    if t == _PC["t_str"]:
        return _chu(ref)
    if t == _PC["t_bool"]:
        return bool(cf.CFBooleanGetValue(ref))
    if t == _PC["t_num"]:
        x = CR._so(ref, 6)
        return int(x) if x == int(x) else x
    if t == _PC["t_ax"]:
        k = ag.AXValueGetType(ref)
        if k in (1, 2):
            d = (ctypes.c_double * 2)()
            return (d[0], d[1]) if ag.AXValueGetValue(ref, k, ctypes.byref(d)) else None
        return None                     # kiểu 5: thuộc tính này không có
    if t == _PC["t_arr"]:
        ra = []
        for i in range(cf.CFArrayGetCount(ref)):
            e = cf.CFArrayGetValueAtIndex(ref, i)
            if e and cf.CFGetTypeID(e) == _PC["t_el"]:
                ra.append(cf.CFRetain(e))
        return ra
    return None


def _doc(el):
    """Mọi thuộc tính cần trong MỘT lần hỏi. None = phần tử đã mất hoặc ứng dụng không trả lời."""
    cf = _PC["cf"]
    v = V()
    if _PC["ag"].AXUIElementCopyMultipleAttributeValues(el, _PC["mang"], 0, ctypes.byref(v)) != 0 or not v.value:
        return None
    try:
        return {_TT[i]: _gia_tri(cf.CFArrayGetValueAtIndex(v.value, i)) for i in range(min(len(_TT), cf.CFArrayGetCount(v.value)))}
    finally:
        cf.CFRelease(v)


def _dang_chon_dom(el) -> bool:
    """Nút trên trang web đang ở trạng thái chọn, đọc từ lớp CSS mà Chrome cho thấy (AXDOMClassList): "selection-box-selected",
    "product-variation--selected", "is-active"... Có "unselected", "inactive" thì là chưa chọn."""
    cf = _PC["cf"]
    v = CR._thuoc_tinh(el, "AXDOMClassList")
    if not v:
        return False
    try:
        for i in range(min(cf.CFArrayGetCount(v.value), 12)):
            e = cf.CFArrayGetValueAtIndex(v.value, i)
            if not e or cf.CFGetTypeID(e) != _PC["t_str"]:
                continue
            t = _chu(e).lower()
            if re.search(r"unselect|not-selected|inactive|uncheck|disabled", t):
                continue
            if re.search(r"selected|checked|chosen|(?:^|[-_])(?:active|current|on)(?:$|[-_])", t):
                return True
        return False
    except Exception:  # noqa: BLE001
        return False
    finally:
        cf.CFRelease(v)


def _con(el, ten):
    v = CR._thuoc_tinh(el, ten)
    if not v:
        return []
    try:
        g = _gia_tri(v.value)
        return g if isinstance(g, list) else []
    finally:
        _PC["cf"].CFRelease(v)


def _tha(ds):
    for e in ds:
        if e:
            _PC["cf"].CFRelease(e)


def _dat(el, ten, gia) -> int:
    k = CR._s(ten)
    try:
        return _PC["ag"].AXUIElementSetAttributeValue(el, k, gia)
    finally:
        _PC["cf"].CFRelease(k)


def _hanh(el, ten) -> int:
    k = CR._s(ten)
    try:
        return _PC["ag"].AXUIElementPerformAction(el, k)
    finally:
        _PC["cf"].CFRelease(k)


def _tim_cua_so(app, w):
    """Phần tử cửa sổ khớp với cửa sổ `w` của hệ thống: theo mã cửa sổ, không có thì theo vị trí và cỡ."""
    ds = _con(app, "AXWindows")
    chon = None
    for e in ds:
        if _PC["lay"]:
            so = ctypes.c_uint32()
            if _PC["lay"](e, ctypes.byref(so)) == 0 and so.value == w["id"]:
                chon = e
                break
    if chon is None:
        for e in ds:
            d = _doc(e) or {}
            _tha(d.get("AXChildren") or [])
            p, s = d.get("AXPosition"), d.get("AXSize")
            if p and s and abs(p[0] - w["x"]) < 4 and abs(p[1] - w["y"]) < 4 and abs(s[0] - w["w"]) < 4 and abs(s[1] - w["h"]) < 4:
                chon = e
                break
    if chon is None:
        for t in ("AXFocusedWindow", "AXMainWindow"):
            v = CR._thuoc_tinh(app, t)
            if v:
                so = ctypes.c_uint32()
                if not _PC["lay"] or (_PC["lay"](v.value, ctypes.byref(so)) == 0 and so.value == w["id"]):
                    _tha(ds)
                    return v.value
                _PC["cf"].CFRelease(v)
    _tha([e for e in ds if e != chon])
    return chon


def _bat_web(app, pid) -> bool:
    """Ứng dụng nhân Chromium (Chrome, Zalo, Canva...) chỉ dựng cây nút của trang khi có ai hỏi. Trả True nếu vừa bật lần đầu."""
    if pid in _bat:
        return False
    _bat[pid] = time.time()
    return _dat(app, "AXManualAccessibility", _PC["dung"]) == 0


def _duyet(goc, w, han):
    """Duyệt theo lớp, bỏ nhánh ngoài khung nhìn. Trả (danh sách nút theo thứ tự trên màn hình, số bị khuất, số đã đọc, có trang web không)."""
    ra, khuat, n, web = [], 0, 0, 0
    x1, y1, x2, y2 = w["x"], w["y"], w["x"] + w["w"], w["y"] + w["h"]
    ngoai_n = [0]
    # Trang web: lấy luôn nút, ô nằm trên/dưới phần đang thấy (tới 2,5 màn hình), đánh dấu "ngoai"; khi bấm máy tự cuộn tới.
    # Đo 21/12/2026: trang dài (Cloudflare) AI mất 4-6 lượt chỉ để "cuộn xuống" rồi xem lại.

    def di(el, sau, trong, vung):
        """Trả chữ nằm trong nhánh (để đặt tên cho nút không tên). Phần tử `el` do hàm này thả, trừ khi nằm trong ra."""
        nonlocal khuat, n, web
        giu = False
        con = []
        try:
            if n >= HAN_NUT or time.time() > han or sau > 60:
                return ""
            n += 1
            d = _doc(el)
            if d is None:
                return ""
            con = d.get("AXChildren") or []
            vai, phu = d.get("AXRole") or "", d.get("AXSubrole") or ""
            p, s = d.get("AXPosition"), d.get("AXSize")
            o = {"x": p[0], "y": p[1], "w": s[0], "h": s[1]} if p and s else None
            la_nut = vai in _VAI
            vx1, vy1, vx2, vy2 = vung[:4]
            mo = vung[4] if len(vung) > 4 else 0
            if o and o["w"] > 0 and o["h"] > 0 and (o["x"] >= vx2 - 1 or o["x"] + o["w"] <= vx1 + 1 or o["y"] >= vy2 - 1 + mo * 2.5 or o["y"] + o["h"] <= vy1 + 1 - mo * 1.5):
                khuat += 1 if la_nut else 0
                return ""
            ngoai = bool(mo and o and o["w"] > 0 and o["h"] > 0 and (o["y"] >= vy2 - 1 or o["y"] + o["h"] <= vy1 + 1))
            if mo and la_nut and o and o["w"] > 1 and o["h"] <= 1 and (abs(o["y"] - vy2) <= 3 or abs(o["y"] - vy1) <= 3):
                ngoai = True            # Chromium/Electron dồn nút ngoài khung về mép, cao 0: vẫn là nút thật, cuộn tới là thấy
            if ngoai and la_nut and ngoai_n[0] >= 90:
                khuat += 1
                return ""
            if la_nut and o and (o["w"] <= 1 or o["h"] <= 1) and not ngoai:
                khuat += 1
                return ""
            if vai == "AXWebArea":
                web += 1 + len(con)
            if vai in ("AXScrollArea", "AXWebArea") and o and o["w"] > 1 and o["h"] > 1:
                if vai == "AXWebArea" and not mo and o["y"] < vy2 and o["y"] + o["h"] > vy1:      # trang web đang hiện: mở rộng vùng đọc
                    vung = (max(vx1, o["x"]), max(vy1, o["y"]), min(vx2, o["x"] + o["w"]), min(vy2, o["y"] + o["h"]), min(vy2, o["y"] + o["h"]) - max(vy1, o["y"]))
                elif mo:
                    vung = (max(vx1, o["x"]), vy1, min(vx2, o["x"] + o["w"]), vy2, mo)          # khung cuộn bên trong trang: giữ vùng trang
                else:
                    vung = (max(vx1, o["x"]), max(vy1, o["y"]), min(vx2, o["x"] + o["w"]), min(vy2, o["y"] + o["h"]))
            mk = bool(vai == "AXSecureTextField" or phu == "AXSecureTextField")
            gt = d.get("AXValue")
            nhap = vai in ("AXTextField", "AXTextArea", "AXSearchField", "AXComboBox", "AXSecureTextField")
            ten = (d.get("AXTitle") or d.get("AXDescription") or "").strip()
            if vai == "AXStaticText" and not ten and isinstance(gt, str):
                ten = gt.strip()
            if not ten:
                ten = (d.get("AXPlaceholderValue") or (d.get("AXHelp") if not nhap else "") or "").strip()
            vao = None
            if la_nut and vai != "AXMenuBarItem":
                vao = len(ra)
                ra.append(None)         # giữ chỗ đúng thứ tự cha trước con
            elif not trong and vai in _CO_THE and o and o["h"] <= 260 and o["w"] > 6 and o["h"] > 6 and (vai in _DONG or CR._co_hanh_dong(el, "AXPress")):
                vao = len(ra)
                ra.append(None)
            chu = []
            if not (nhap and vai != "AXComboBox"):
                for i, c in enumerate(con):
                    con[i] = None
                    t = di(c, sau + 1, trong or la_nut, vung)
                    if t and len(chu) < 6:
                        chu.append(t)
            gop = " ".join(chu)[:160]
            if vao is not None:
                if not ten:
                    ten = gop
                if not la_nut and not ten:
                    ra[vao] = False     # khối bấm được mà không có chữ nào: vô ích cho cả người lẫn AI
                else:
                    tt = []
                    if vai in ("AXCheckBox", "AXRadioButton", "AXSwitch") and gt in (1, True, "1"):
                        tt.append("checked")
                    if d.get("AXSelected") is True:
                        tt.append("selected")
                    elif web and vai in ("AXButton", "AXRadioButton", "AXLink", "AXGroup") and _dang_chon_dom(el):
                        tt.append("selected")       # (21/12/2026) Shopee: màu, size đang chọn chỉ thấy qua lớp CSS; bấm lại là BỎ chọn
                    if d.get("AXEnabled") is False:
                        tt.append("disabled")
                    if d.get("AXFocused") is True:
                        tt.append("focused")
                    if ngoai:
                        tt.append("ngoai")
                        ngoai_n[0] += 1
                    ra[vao] = {"el": el, "vai": "securetextfield" if mk else "searchfield" if phu == "AXSearchField" else "tab" if phu == "AXTabButton" else _VAI.get(vai) or ("row" if vai in _DONG else "item"), "ax": vai, "ten": ten,
                               "gt": "" if mk or not isinstance(gt, (str, int, float)) or isinstance(gt, bool) or not (nhap or vai in ("AXSlider", "AXPopUpButton")) else str(gt), "tt": tt, "o": o}
                    giu = True
            return (ten or gop)[:160]
        finally:
            _tha(con)
            if not giu:
                _tha([el])

    di(goc, 0, False, (x1, y1, x2, y2))
    return [x for x in ra if x], khuat, n, web


def doc_cua_so(w: dict):
    """(danh sách {"ma","vai","ten","gt","tt","tat","o"}, số khuất, lỗi). Danh sách rỗng kèm lỗi = không đọc được."""
    if not _nap():
        return [], 0, "không nạp được Trợ năng"
    ag, cf = _PC["ag"], _PC["cf"]
    if not ag.AXIsProcessTrusted():
        return [], 0, "chưa có quyền Trợ năng"
    if time.time() - _treo.get(w["pid"], 0) < 8:
        return [], 0, TREO
    app = ag.AXUIElementCreateApplication(int(w["pid"]))
    if not app:
        return [], 0, "không mở được ứng dụng"
    try:
        ag.AXUIElementSetMessagingTimeout(app, 0.6)
        moi = _bat_web(app, w["pid"])
        ds, khuat, web = [], 0, 0
        t_dau = time.time()
        for lan in range(6):
            goc = _tim_cua_so(app, w)
            if goc is None and time.time() - t_dau > (1.0 if time.time() - _song.get(w["pid"], 0) > 900 else 2.5):
                _treo[w["pid"]] = time.time()
                return [], 0, TREO
            if goc is None:
                if lan >= 2:
                    return [], 0, "ứng dụng không cho đọc cửa sổ này"
                time.sleep(0.12)
                continue
            cu = ds
            ds, khuat, n, web = _duyet(goc, w, time.time() + HAN_GIAY)
            _song[w["pid"]] = time.time()
            _tha([x["el"] for x in cu])
            # vừa bật cây trang web (hoặc trang mới tải) thì phần ruột hiện ra sau một nhịp
            if not (moi and lan < 5 and web <= 1 and len(ds) < 60) and not (web == 1 and lan < 3):
                break
            time.sleep(0.15)
    finally:
        cf.CFRelease(app)
    sid = "ax%d" % next(_dem)
    ra, pt = [], {}
    for i, x in enumerate(ds, 1):
        pt[i] = (x["el"], x["ax"], x["o"])
        ra.append({"ma": "@%s:e%d" % (sid, i), "vai": x["vai"], "ten": x["ten"], "gt": x["gt"] if x["gt"] != x["ten"] else "", "tt": ",".join(x["tt"]), "tat": "disabled" in x["tt"], "o": x["o"]})
    with _khoa:
        _LAN[sid] = {"pt": pt, "w": dict(w), "dung": 0}
        for k in list(_LAN)[:-GIU_LAN]:
            if not _LAN[k]["dung"]:
                _tha([e[0] for e in _LAN.pop(k)["pt"].values()])
    return ra, khuat, "" if ra else "cửa sổ này không có nút nào đọc được"


def la_ma(ma: str) -> bool:
    return bool(re.match(r"@ax\d+:e\d+$", str(ma or "")))


def lam(op: str, ma: str, text: str = "", kieu: str = "") -> dict:
    """Làm theo mã, trả cùng dạng với agent-desktop: {"ok": True} hoặc {"ok": False, "error": {"code", "message"}}."""
    def loi(c, m):
        return {"ok": False, "error": {"code": c, "message": m}}
    sid, so = ma.lstrip("@").split(":e")
    with _khoa:
        lan = _LAN.get(sid)
        x = lan and lan["pt"].get(int(so))
        if not x:
            return loi("STALE_REF", "mã cũ")
        lan["dung"] += 1                # đang dùng: đừng thả phần tử giữa chừng
    try:
        el, vai, o0 = x
        _PC["ag"].AXUIElementSetMessagingTimeout(el, 2.0)
        d = _doc(el)
        if d is None or d.get("AXRole") != vai:
            return loi("STALE_REF", "nút này không còn trên màn hình")
        _tha(d.get("AXChildren") or [])
        if d.get("AXEnabled") is False:
            return loi("DISABLED", "nút đang mờ, chưa bấm được")
        p, s = d.get("AXPosition") or (o0 or {}).get("x") and (o0["x"], o0["y"]), d.get("AXSize") or (0, 0)
        w0 = lan["w"]
        if op in ("bam_ma", "dat_ma") and p and s and (p[1] + s[1] / 2 < w0["y"] + 60 or p[1] + s[1] / 2 > w0["y"] + w0["h"] - 10):
            _hanh(el, "AXScrollToVisible")            # nút nằm ngoài phần đang thấy (trang web): cuộn tới rồi mới bấm
            time.sleep(0.2)
            d2 = _doc(el)
            if d2:
                _tha(d2.get("AXChildren") or [])
                p, s = d2.get("AXPosition") or p, d2.get("AXSize") or s
        nhap = vai in CR._VAI_TRO_NHAP
        if op == "cuon_toi_ma":
            return {"ok": True} if _hanh(el, "AXScrollToVisible") == 0 else loi("ACTION_FAILED", "không cuộn tới được")
        if op == "dat_ma":
            k = CR._s(text)
            try:
                return {"ok": True} if _dat(el, "AXValue", k) == 0 else loi("ACTION_FAILED", "ô này không cho đặt chữ")
            finally:
                _PC["cf"].CFRelease(k)
        if op != "bam_ma":
            return loi("KHONG_HO_TRO", "thao tác này chưa có")

        def chuot(nut="left", lan_=1):
            if not p or s[0] < 2 or s[1] < 2:
                return loi("ACTION_FAILED", "không biết nút nằm ở đâu")
            w2 = next((y for y in CR.liet_ke_cua_so() if y["id"] == lan["w"]["id"]), None)
            if not w2:
                return loi("STALE_REF", "cửa sổ đã đóng")
            CR.bam(w2, p[0] + s[0] / 2, p[1] + s[1] / 2, nut, lan_, uu_tien_axpress=False)
            return {"ok": True}
        if kieu == "phai":
            return {"ok": True} if _hanh(el, "AXShowMenu") in (0, -25204) else chuot("right")
        if kieu == "doi":
            return chuot("left", 2)
        if nhap and _dat(el, "AXFocused", _PC["dung"]) == 0:
            return {"ok": True}
        if vai in _DONG and not CR._co_hanh_dong(el, "AXPress"):
            return {"ok": True} if _dat(el, "AXSelected", _PC["dung"]) == 0 else chuot()
        kq = _hanh(el, "AXPress")
        if kq in (0, -25204):           # -25204: nút mở hộp thoại hoặc menu nên ứng dụng bận, việc bấm đã tới nơi
            return {"ok": True}
        return chuot()
    finally:
        with _khoa:
            lan["dung"] -= 1


def _chon_mot(el, cap: int):
    """Trạng thái chọn của MỘT phần tử: True/False, None = phần tử này không nói gì. `cap` > 0 là phần tử cha: chỉ tin lớp CSS nói rõ
    chuyện chọn (select, check, chosen), không tin "active" chung chung của khung bao ngoài."""
    cf = _PC["cf"]
    if cap == 0:
        vai = CR._vai_tro(el)
        if vai in ("AXCheckBox", "AXRadioButton"):          # ô tích, nút tròn: giá trị 0/1 do trang báo (aria-checked hoặc ô thật)
            g = CR._thuoc_tinh(el, "AXValue")
            if g:
                try:
                    x = _gia_tri(g.value)
                    if isinstance(x, (bool, int)):
                        return bool(x)
                finally:
                    cf.CFRelease(g)
    v = CR._thuoc_tinh(el, "AXDOMClassList")
    if not v:
        return None
    try:
        co_noi = False
        for i in range(min(cf.CFArrayGetCount(v.value), 16)):
            e = cf.CFArrayGetValueAtIndex(v.value, i)
            if not e or cf.CFGetTypeID(e) != _PC["t_str"]:
                continue
            t = _chu(e).lower()
            if re.search(r"unselect|not-selected|inactive|uncheck", t):
                co_noi = True
                continue
            if re.search(r"selected|checked|chosen" if cap else r"selected|checked|chosen|(?:^|[-_])(?:active|current)(?:$|[-_])", t):
                return True
        return False if co_noi else None
    except Exception:  # noqa: BLE001
        return None
    finally:
        cf.CFRelease(v)


def chon_dom(ma: str):
    """(21/12/2026) Nút web theo mã đang ở trạng thái chọn không (lớp CSS selected/unselected, ô tích). True/False; None = không biết
    (nút mất, hoặc trang không có gì nói về chọn).
    (22/12/2026, chủ: bấm phân loại Shopee mà không chọn) Mã AI chọn nhiều khi là chữ hoặc ảnh NẰM TRONG nút: đi lên tối đa 4 cấp cha
    tìm cái nút mang lớp chọn/chưa chọn."""
    if not la_ma(ma) or not _nap():
        return None
    sid, so = ma.lstrip("@").split(":e")
    with _khoa:
        lan = _LAN.get(sid)
        x = lan and lan["pt"].get(int(so))
        if not x:
            return None
    cf = _PC["cf"]
    cur, giu = x[0], []
    try:
        for cap in range(5):
            r = _chon_mot(cur, cap)
            if r is not None:
                return r
            if CR._vai_tro(cur) in ("AXWebArea", "AXWindow", "AXApplication"):
                return None
            cha = CR._thuoc_tinh(cur, "AXParent")
            if not cha:
                return None
            giu.append(cha)
            cur = cha.value
        return None
    except Exception:  # noqa: BLE001
        return None
    finally:
        for g in giu:
            cf.CFRelease(g)


def vi_tri(ma: str):
    """Chỗ đang hiện của nút theo mã (x, y, rộng, cao), cuộn cho nó hiện ra nếu đang nằm ngoài. None nếu nút đã mất."""
    if not la_ma(ma) or not _nap():
        return None
    sid, so = ma.lstrip("@").split(":e")
    with _khoa:
        lan = _LAN.get(sid)
        x = lan and lan["pt"].get(int(so))
        if not x:
            return None
        lan["dung"] += 1
    try:
        el = x[0]
        for lan_ in range(2):
            d = _doc(el)
            if d is None:
                return None
            _tha(d.get("AXChildren") or [])
            p, s = d.get("AXPosition"), d.get("AXSize")
            if not p or not s or s[0] < 2 or s[1] < 2:
                return None
            w = lan["w"]
            ngoai = p[1] + s[1] / 2 < w["y"] + 60 or p[1] + s[1] / 2 > w["y"] + w["h"] - 10 or p[0] + s[0] / 2 < w["x"] or p[0] + s[0] / 2 > w["x"] + w["w"]
            if not ngoai:
                return (p[0], p[1], s[0], s[1])
            if lan_ == 0:
                _hanh(el, "AXScrollToVisible")
                time.sleep(0.25)
        return None
    finally:
        with _khoa:
            lan["dung"] -= 1


def phim_enter(lan: int = 1) -> None:
    """Nhấn Enter thật (vào ứng dụng đang ở trước), có kèm ký tự xuống dòng. Hộp chọn tệp chạy ở tiến trình riêng bỏ qua phím Enter giả không kèm ký tự."""
    if not _nap():
        return
    ag, cf = _PC["ag"], _PC["cf"]
    ag.CGEventCreateKeyboardEvent.argtypes = [V, ctypes.c_uint16, ctypes.c_bool]
    ag.CGEventCreateKeyboardEvent.restype = V
    ag.CGEventKeyboardSetUnicodeString.argtypes = [V, ctypes.c_ulong, ctypes.POINTER(ctypes.c_uint16)]
    ag.CGEventPost.argtypes = [ctypes.c_uint32, V]
    ag.CGEventSetFlags.argtypes = [V, ctypes.c_uint64]
    chu = (ctypes.c_uint16 * 1)(13)
    for i in range(lan):
        for xuong in (True, False):
            e = ag.CGEventCreateKeyboardEvent(None, 36, xuong)
            ag.CGEventSetFlags(e, 0)
            ag.CGEventKeyboardSetUnicodeString(e, 1, chu)
            ag.CGEventPost(0, e)
            cf.CFRelease(e)
            time.sleep(0.03)
        if i < lan - 1:
            time.sleep(0.7)


def dat_chu_o_dang_chon(pid: int, chu: str) -> bool:
    """Đặt chữ thẳng vào ô đang nhận bàn phím của ứng dụng `pid`. Dùng cho ô "Đi tới thư mục" của hộp chọn tệp: hộp này chạy ở tiến trình riêng nên không nhận chữ gõ giả."""
    if not _nap():
        return False
    app = _PC["ag"].AXUIElementCreateApplication(pid)
    if not app:
        return False
    v = None
    try:
        v = CR._thuoc_tinh(app, "AXFocusedUIElement")
        if not v or not v.value:
            return False
        d = _doc(v.value) or {}
        _tha(d.get("AXChildren") or [])
        if d.get("AXRole") not in ("AXTextField", "AXComboBox", "AXSearchField", "AXTextArea"):
            return False
        k = CR._s(chu)
        try:
            return _dat(v.value, "AXValue", k) == 0
        finally:
            _PC["cf"].CFRelease(k)
    finally:
        if v:
            _PC["cf"].CFRelease(v)
        _PC["cf"].CFRelease(app)


# ---------------------------------------------------------------- cửa sổ: đưa lên nhận bàn phím, dời, đổi cỡ
_song: dict = {}            # tiến trình -> lần cuối nó trả lời


def _ung_dung(pid: int, han: float = 0.5):
    if not _nap():
        return None
    if time.time() - _treo.get(pid, 0) < 8:
        return None
    app = _PC["ag"].AXUIElementCreateApplication(int(pid))
    if app:
        k = 0
        for cho in ((0.35, 0.6, 1.0) if time.time() - _song.get(pid, 0) < 900 else (0.35,)):     # vừa trả lời cách đây không lâu: đang bận tải trang nặng chứ không treo, đợi thêm
            _PC["ag"].AXUIElementSetMessagingTimeout(app, cho)
            v = V()
            k = _PC["ag"].AXUIElementCopyAttributeValue(app, CR._s("AXRole"), ctypes.byref(v))
            if v.value:
                _PC["cf"].CFRelease(v)
            if k != -25204:
                _song[pid] = time.time()
                break
        if k == -25204:             # không đáp: đang treo, khỏi hỏi thêm câu nào
            _treo[pid] = time.time()
            _PC["cf"].CFRelease(app)
            return None
        _PC["ag"].AXUIElementSetMessagingTimeout(app, han)
    return app


def cua_so_dang_go(pid: int) -> int:
    """Mã cửa sổ đang nhận bàn phím của ứng dụng. Chrome có nhiều cửa sổ (cả khung nổi): gõ là chữ vào cửa sổ này, không phải cửa sổ trên cùng. 0 = không rõ."""
    app = _ung_dung(pid)
    if not app:
        return 0
    try:
        v = CR._thuoc_tinh(app, "AXFocusedWindow")
        if not v:
            return 0
        try:
            so = ctypes.c_uint32()
            return int(so.value) if _PC["lay"] and _PC["lay"](v.value, ctypes.byref(so)) == 0 else 0
        finally:
            _PC["cf"].CFRelease(v)
    finally:
        _PC["cf"].CFRelease(app)


def len_cua_so(w: dict) -> bool:
    """Đưa ĐÚNG cửa sổ `w` lên nhận bàn phím."""
    app = _ung_dung(w["pid"])
    if not app:
        return False
    try:
        e = _tim_cua_so(app, w)
        if e is None:
            return False
        try:
            _dat(app, "AXFrontmost", _PC["dung"])
            _hanh(e, "AXRaise")
            _dat(e, "AXMain", _PC["dung"])
            _dat(e, "AXFocused", _PC["dung"])
            _dat(app, "AXFocusedWindow", e)
        finally:
            _tha([e])
    finally:
        _PC["cf"].CFRelease(app)
    for _ in range(8):
        if cua_so_dang_go(w["pid"]) == w["id"]:
            return True
        time.sleep(0.03)
    return False


def gia_tri(ma: str):
    """Chữ đang có trong ô theo mã. None = không đọc được."""
    if not la_ma(ma):
        return None
    sid, so = ma.lstrip("@").split(":e")
    with _khoa:
        x = (_LAN.get(sid) or {"pt": {}})["pt"].get(int(so))
        if not x:
            return None
        _PC["cf"].CFRetain(x[0])
    try:
        v = CR._thuoc_tinh(x[0], "AXValue")
        if not v:
            return None
        try:
            g = _gia_tri(v.value)
            if isinstance(g, list):
                _tha(g)
                return None
            return None if g is None else str(g)
        finally:
            _PC["cf"].CFRelease(v)
    finally:
        _tha([x[0]])


def _dat_cap(el, ten, kieu, a, b) -> int:
    ag = _PC["ag"]
    ag.AXValueCreate.argtypes, ag.AXValueCreate.restype = [ctypes.c_uint32, V], V
    v = ag.AXValueCreate(kieu, ctypes.byref((ctypes.c_double * 2)(a, b)))
    try:
        return _dat(el, ten, v)
    finally:
        _PC["cf"].CFRelease(v)


def doi_khung(w: dict, x: float, y: float, rong=None, cao=None, theo=None) -> str:
    """Dời (và đổi cỡ) cửa sổ. `theo(x, y)`: gọi ở mỗi nhịp để con trỏ TISA BOT đi theo. Trả "" hoặc lý do không làm được."""
    app = _ung_dung(w["pid"])
    if not app:
        return "ứng dụng không trả lời"
    try:
        e = _tim_cua_so(app, w)
        if e is None:
            return "ứng dụng không trả lời"
        try:
            d = CR._thuoc_tinh(e, "AXFullScreen")
            if d:
                toan = _gia_tri(d.value)
                _PC["cf"].CFRelease(d)
                if toan is True:
                    return TOAN
            _PC["khong"] = _PC.get("khong") or V.in_dll(_PC["cf"], "kCFBooleanFalse")
            _dat(app, "AXEnhancedUserInterface", _PC["khong"])      # đang bật thì Chrome chạy hiệu ứng, lệnh đổi cỡ và dời đè nhau
            if rong and cao:
                _dat_cap(e, "AXSize", 2, rong, cao)
            n = 14 if theo else 1
            for i in range(1, n + 1):
                t = i / n
                t = t * t * (3 - 2 * t)
                gx, gy = w["x"] + (x - w["x"]) * t, w["y"] + (y - w["y"]) * t
                if _dat_cap(e, "AXPosition", 1, gx, gy) != 0:
                    return "cửa sổ này không cho dời"
                if theo and i % 2 == 0:
                    theo(gx, gy)
                if n > 1:
                    time.sleep(0.016)
            if rong and cao:
                for _ in range(5):          # cửa sổ lớn phải dời trước mới nới ra được, có ứng dụng cần nhắc vài lần
                    _dat_cap(e, "AXPosition", 1, x, y)
                    _dat_cap(e, "AXSize", 2, rong, cao)
                    time.sleep(0.08)
                    v = next((v for v in CR.liet_ke_cua_so() if v["id"] == w["id"]), None)
                    if v and abs(v["x"] - x) + abs(v["y"] - y) + abs(v["w"] - rong) + abs(v["h"] - cao) < 12:
                        return ""
            return ""
        finally:
            _tha([e])
    finally:
        _PC["cf"].CFRelease(app)


def dang_toan(w: dict) -> bool:
    app = _ung_dung(w["pid"])
    if not app:
        return False
    try:
        e = _tim_cua_so(app, w)
        if e is None:
            return False
        try:
            d = CR._thuoc_tinh(e, "AXFullScreen")
            if not d:
                return False
            co = _gia_tri(d.value)
            _PC["cf"].CFRelease(d)
            return co is True
        finally:
            _tha([e])
    finally:
        _PC["cf"].CFRelease(app)


def thoat_toan(w: dict):
    """Thoát toàn màn hình rồi đợi cửa sổ co lại xong. Trả cửa sổ với vị trí mới, None nếu không thoát được."""
    app = _ung_dung(w["pid"])
    if not app:
        return None
    try:
        e = _tim_cua_so(app, w)
        if e is None:
            return None
        _PC["khong"] = _PC.get("khong") or V.in_dll(_PC["cf"], "kCFBooleanFalse")
        _dat(e, "AXFullScreen", _PC["khong"])
        _tha([e])
    finally:
        _PC["cf"].CFRelease(app)
    cu, t = None, time.time()
    while time.time() - t < 3:
        time.sleep(0.12)
        v = next((x for x in CR.liet_ke_cua_so() if x["id"] == w["id"]), None)
        o = v and (v["x"], v["y"], v["w"], v["h"])
        if o and o == cu and time.time() - t > 0.55 and not dang_toan(v):
            return v
        cu = o
    return None


class _PSN(ctypes.Structure):
    _fields_ = [("a", ctypes.c_uint32), ("b", ctypes.c_uint32)]


def _hang():
    if "ap" not in _PC:
        _PC["ap"] = ctypes.CDLL("/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices")
        try:
            _PC["sl"] = ctypes.CDLL("/System/Library/PrivateFrameworks/SkyLight.framework/SkyLight")._SLPSSetFrontProcessWithOptions
        except (OSError, AttributeError):
            _PC["sl"] = None
    return _PC["ap"]


def pid_truoc() -> int:
    """Tiến trình đang ở trước, hỏi thẳng hệ thống (chưa tới 1 ms; gọi lsappinfo mất hơn 10 ms và trả rỗng khi ứng dụng treo). 0 = không rõ."""
    try:
        ap, q, so = _hang(), _PSN(), ctypes.c_int32()
        if ap.GetFrontProcess(ctypes.byref(q)) != 0 or ap.GetProcessPID(ctypes.byref(q), ctypes.byref(so)) != 0:
            return 0
        return so.value
    except Exception:  # noqa: BLE001
        return 0


def len_nhanh(w: dict) -> bool:
    """Đưa đúng cửa sổ `w` lên trước, không qua lệnh `open` (dưới 0,1 giây thay vì 0,4): đường trợ năng trước, ứng dụng không đáp thì lệnh của hệ thống. False thì nơi gọi dùng cách cũ."""
    if len_cua_so(w) and pid_truoc() == w["pid"]:
        return True
    try:
        ap, q = _hang(), _PSN()
        if not _PC["sl"] or ap.GetProcessForPID(ctypes.c_int32(w["pid"]), ctypes.byref(q)) != 0:
            return False
        if _PC["sl"](ctypes.byref(q), ctypes.c_uint32(w["id"]), ctypes.c_uint32(0x200)) != 0:
            return False
    except Exception:  # noqa: BLE001
        return False
    t = time.time()
    while time.time() - t < 0.4:
        if pid_truoc() == w["pid"] and next((v["id"] for v in CR.liet_ke_cua_so() if v["lop"] == 0 and v["h"] >= 90 and v["w"] >= 160), 0) == w["id"]:
            return True
        time.sleep(0.02)
    return False


def thu_nho(w: dict) -> str:
    if dang_toan(w):            # đang toàn màn hình thì macOS lờ lệnh thu nhỏ: thoát ra trước
        w = thoat_toan(w)
        if not w:
            return "cửa sổ đang toàn màn hình mà không thoát ra được"
    loi = _thu_nho(w)
    if loi:                     # đang kẹt một bảng thông báo (Ghi chú "Có gì mới") thì cửa sổ không thu nhỏ được: ẩn cả ứng dụng
        app = _ung_dung(w["pid"])
        if not app:
            return loi
        try:
            if _dat(app, "AXHidden", _PC["dung"]) != 0:
                return loi
        finally:
            _PC["cf"].CFRelease(app)
    for _ in range(12):         # báo xong mà cửa sổ còn nguyên đó là báo sai
        time.sleep(0.07)
        if not any(v["id"] == w["id"] for v in CR.liet_ke_cua_so()):
            return ""
    return "cửa sổ không chịu thu xuống"


def _thu_nho(w: dict) -> str:
    app = _ung_dung(w["pid"])
    if not app:
        return "ứng dụng không trả lời"
    try:
        e = _tim_cua_so(app, w)
        if e is None:
            return "ứng dụng không trả lời"
        try:
            return "" if _dat(e, "AXMinimized", _PC["dung"]) == 0 else "cửa sổ này không cho thu nhỏ"
        finally:
            _tha([e])
    finally:
        _PC["cf"].CFRelease(app)


def keo_that(x1: float, y1: float, x2: float, y2: float, giay: float = 0.45) -> None:
    """Kéo thả bằng chuột thật (thanh tiêu đề, thanh trượt, tệp, thẻ trong trang web): nhấn giữ, đi tới nơi, thả, rồi trả con trỏ về chỗ cũ."""
    ag, cf, Pt = _PC["ag"], _PC["cf"], CR._P["Pt"]
    ag.CGEventPost.argtypes = [ctypes.c_uint32, V]
    cu = CR._vi_tri_that()

    def gui(loai, x, y):
        e = ag.CGEventCreateMouseEvent(None, loai, Pt(x, y), 0)
        if loai in (1, 2, 6):
            ag.CGEventSetIntegerValueField(e, 1, 1)
        ag.CGEventPost(0, e)
        cf.CFRelease(e)
    gui(5, x1, y1)
    time.sleep(0.05)
    gui(1, x1, y1)
    try:
        time.sleep(0.14)                # trang web và Finder cần một nhịp giữ chuột mới hiểu là kéo
        n = max(10, int(giay / 0.016))
        for i in range(1, n + 1):
            t = i / n
            t = t * t * (3 - 2 * t)
            gui(6, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)
            time.sleep(0.016)
        time.sleep(0.1)
    finally:
        gui(2, x2, y2)                  # luôn thả, kể cả khi có lỗi giữa chừng: kẹt nút chuột là người dùng không làm gì được
    if cu:
        time.sleep(0.05)
        ag.CGWarpMouseCursorPosition.argtypes = [Pt]
        ag.CGWarpMouseCursorPosition(Pt(*cu))


def bam_that(w: dict, x: float, y: float) -> bool:
    """Bấm chuột thật một cái tại điểm đang hiện của cửa sổ `w`, rồi trả con trỏ về chỗ cũ. False nếu điểm đó bị che."""
    if not _nap() or CR._cho_ho(w, x, y) != (x, y):
        return False
    ag, cf, Pt = _PC["ag"], _PC["cf"], CR._P["Pt"]
    ag.CGEventPost.argtypes = [ctypes.c_uint32, V]
    cu = CR._vi_tri_that()
    for loai, nghi in ((5, 0.015), (1, 0.025), (2, 0.02)):        # (21/12/2026) nhịp ngắn lại
        e = ag.CGEventCreateMouseEvent(None, loai, Pt(x, y), 0)
        if loai != 5:
            ag.CGEventSetIntegerValueField(e, 1, 1)
        ag.CGEventPost(0, e)
        cf.CFRelease(e)
        time.sleep(nghi)
    if cu:
        ag.CGWarpMouseCursorPosition.argtypes = [Pt]
        ag.CGWarpMouseCursorPosition(Pt(*cu))
    return True


def vung_lam_viec(w: dict):
    """Phần màn hình dùng được (trừ thanh menu và Dock) của màn hình chứa cửa sổ `w`: (x, y, rộng, cao)."""
    import platform
    cg = CR._P["cg"]

    class R(ctypes.Structure):
        _fields_ = [(k, ctypes.c_double) for k in ("x", "y", "w", "h")]
    cg.CGMainDisplayID.restype = ctypes.c_uint32
    cg.CGDisplayBounds.argtypes, cg.CGDisplayBounds.restype = [ctypes.c_uint32], R
    cg.CGGetDisplaysWithPoint.argtypes = [CR._P["Pt"], ctypes.c_uint32, ctypes.POINTER(ctypes.c_uint32), ctypes.POINTER(ctypes.c_uint32)]
    so, n = (ctypes.c_uint32 * 4)(), ctypes.c_uint32()
    chinh = cg.CGDisplayBounds(cg.CGMainDisplayID())
    cg.CGGetDisplaysWithPoint(CR._P["Pt"](w["x"] + w["w"] / 2, w["y"] + w["h"] / 2), 4, so, ctypes.byref(n))
    b = cg.CGDisplayBounds(so[0]) if n.value else chinh
    try:
        if platform.machine() == "arm64":
            o = ctypes.CDLL("/usr/lib/libobjc.A.dylib")
            o.objc_getClass.restype, o.objc_getClass.argtypes = V, [ctypes.c_char_p]
            o.sel_registerName.restype, o.sel_registerName.argtypes = V, [ctypes.c_char_p]
            ma = ctypes.cast(o.objc_msgSend, V).value
            goi = ctypes.CFUNCTYPE(V, V, V)(ma)
            goi_i = ctypes.CFUNCTYPE(V, V, V, ctypes.c_ulong)(ma)
            goi_n = ctypes.CFUNCTYPE(ctypes.c_ulong, V, V)(ma)
            goi_r = ctypes.CFUNCTYPE(R, V, V)(ma)
            s = o.sel_registerName
            ds = goi(o.objc_getClass(b"NSScreen"), s(b"screens"))
            for i in range(goi_n(ds, s(b"count")) if ds else 0):
                m = goi_i(ds, s(b"objectAtIndex:"), i)
                f, v = goi_r(m, s(b"frame")), goi_r(m, s(b"visibleFrame"))
                if abs(f.x - b.x) < 2 and abs(chinh.h - f.y - f.h - b.y) < 2 and v.w > 200:      # toạ độ NSScreen tính từ dưới lên
                    return v.x, chinh.h - v.y - v.h, v.w, v.h
    except Exception:  # noqa: BLE001
        pass
    return b.x, b.y + 30, b.w, b.h - 30


# ---------------------------------------------------------------- địa chỉ trang đang mở trong trình duyệt
def dia_chi_trang(w: dict) -> str:
    """Địa chỉ của trang đang hiện trong cửa sổ trình duyệt `w`. "" nếu không đọc được."""
    app = _ung_dung(w["pid"])
    if not app:
        return ""
    e = None
    try:
        e = _tim_cua_so(app, w)
        v = CR._thuoc_tinh(e, "AXDocument") if e else None
        if not v:
            return ""
        try:
            return str(_gia_tri(v.value) or "")
        finally:
            _PC["cf"].CFRelease(v)
    finally:
        _tha([e, app])


def _o_dia_chi(goc):
    """Ô địa chỉ của trình duyệt: ô nhập chữ đầu tiên nằm ngoài phần nội dung trang. Người gọi thả."""
    hang, n, het = [_PC["cf"].CFRetain(goc)], 0, time.time() + 0.6
    try:
        while hang and n < 400 and time.time() < het:
            el = hang.pop(0)
            n += 1
            d = _doc(el) or {}
            con = d.get("AXChildren") or []
            if d.get("AXRole") == "AXTextField":
                _tha(con)
                return el
            if d.get("AXRole") in ("AXWebArea", "AXTabGroup", "AXMenuBar"):
                _tha(con)
            else:
                hang.extend(con)
            _PC["cf"].CFRelease(el)
        return None
    finally:
        _tha(hang)


def doi_trang(w: dict, url: str) -> str:
    """Đưa THẺ ĐANG MỞ của cửa sổ `w` sang địa chỉ khác (không mở thẻ mới). Trả lý do nếu không được."""
    app = _ung_dung(w["pid"])
    if not app:
        return "trình duyệt không trả lời"
    e = o = None
    try:
        e = _tim_cua_so(app, w)
        o = _o_dia_chi(e) if e else None
        if not o:
            return "không thấy ô địa chỉ"
        chu = CR._s(url)
        try:
            _dat(o, "AXFocused", _PC["dung"])
            if _dat(o, "AXValue", chu) != 0:
                return "không ghi được địa chỉ"
        finally:
            _PC["cf"].CFRelease(chu)
        gon = lambda t: unquote(str(t or "")).split("://")[-1].rstrip("/")  # noqa: E731
        can, xoa = gon(url), 0
        for _ in range(24):                 # ô phải đang nhận phím và giữ ĐÚNG địa chỉ thì Enter mới là đi tới đó
            d = _doc(o) or {}
            _tha(d.get("AXChildren") or [])
            co = gon(d.get("AXValue"))
            if d.get("AXFocused") is not False:
                if co == can:
                    break
                if co.startswith(can) and xoa < 3:      # trình duyệt tự điền tiếp bằng trang đã từng vào ("giày" thành "giày chạy bộ"): xóa phần điền thêm
                    xoa += 1
                    CR.phim(w["pid"], 117, 0, True)
                    CR.phim(w["pid"], 117, 0, False)
            time.sleep(0.03)
        else:
            return "ô địa chỉ không nhận (%s)" % co[:40]
        CR.phim(w["pid"], 36, 0, True)
        CR.phim(w["pid"], 36, 0, False)
        return ""
    finally:
        _tha([o, e, app])


def chon_the(w: dict, ten: str) -> bool:
    """Chuyển cửa sổ trình duyệt `w` sang thẻ có tên chứa `ten` (chỉ khi có đúng thẻ như vậy; nhiều thẻ thì lấy thẻ cuối, là thẻ mở sau cùng)."""
    app = _ung_dung(w["pid"])
    if not app:
        return False
    e, the, hang, n, het = None, [], [], 0, time.time() + 0.6
    k = [x for x in ten.lower().split("|") if x]           # "a|b": tên nào cũng được
    try:
        e = _tim_cua_so(app, w)
        hang = [_PC["cf"].CFRetain(e)] if e else []
        while hang and n < 500 and time.time() < het:
            el = hang.pop(0)
            n += 1
            d = _doc(el) or {}
            con = d.get("AXChildren") or []
            if d.get("AXRole") in ("AXRadioButton", "AXTab"):
                _tha(con)
                ten_the = str(d.get("AXTitle") or d.get("AXDescription") or "").lower()
                if any(x in ten_the for x in k):
                    the.append(el)
                    continue
            elif d.get("AXRole") in ("AXWebArea", "AXMenuBar", "AXTextField"):
                _tha(con)
            else:
                hang.extend(con)
            _PC["cf"].CFRelease(el)
        return bool(the) and _hanh(the[-1], "AXPress") == 0
    finally:
        _tha(hang + the + [e, app])


def ten_lien_ket(w: dict, han: float = 1.5, co: str = "") -> list:
    """Tên mọi liên kết trong trang đang mở, kể cả phần phải cuộn mới thấy. `co`: chỉ lấy tên có chữ này."""
    app = _ung_dung(w["pid"])
    if not app:
        return []
    e, hang, ra, het = None, [], [], time.time() + han
    try:
        e = _tim_cua_so(app, w)
        hang = [_PC["cf"].CFRetain(e)] if e else []
        while hang and time.time() < het:
            el = hang.pop()
            d = _doc(el) or {}
            con = d.get("AXChildren") or []
            t = str(d.get("AXDescription") or d.get("AXTitle") or "")
            if d.get("AXRole") in ("AXLink", "AXButton") and len(t) > 20 and co in t:
                ra.append(t[:600])
                _tha(con)
            else:
                hang.extend(con)
            _PC["cf"].CFRelease(el)
        return ra
    finally:
        _tha(hang + [e, app])


def doc_trang(w: dict, han: float = 1.2, lien: bool = True, toi_da: int = 6000, nhan: str = ""):
    """Nội dung trang đang mở: ([(tên, địa chỉ, khung)] các liên kết theo thứ tự trên trang, chữ của trang). Kể cả phần phải cuộn mới thấy.
    `nhan`: gặp liên kết có địa chỉ khớp mẫu này thì bấm luôn nó, trả (True, "")."""
    app = _ung_dung(w["pid"])
    if not app:
        return [], ""
    cf = _PC["cf"]
    cf.CFURLGetString.restype, cf.CFURLGetString.argtypes = V, [V]
    e, hang, ds, chu, dai, het = None, [], [], [], 0, time.time() + han
    try:
        e = _tim_cua_so(app, w)
        hang = [(cf.CFRetain(e), False, False)] if e else []
        while hang and time.time() < het:
            el, trong, trong_lien = hang.pop()
            d = _doc(el) or {}
            con, vai = d.get("AXChildren") or [], d.get("AXRole")
            if not trong and vai in ("AXMenuBar", "AXTabGroup", "AXToolbar"):
                _tha(con)
                cf.CFRelease(el)
                continue
            if trong and vai == "AXLink" and lien:
                v = CR._thuoc_tinh(el, "AXURL")
                if v:
                    try:
                        u = _chu(cf.CFURLGetString(v.value)) if cf.CFGetTypeID(v.value) == cf.CFURLGetTypeID() else ""
                    finally:
                        cf.CFRelease(v)
                    if nhan and re.search(nhan, u):
                        kq = _hanh(el, "AXPress") == 0
                        _tha(con)
                        cf.CFRelease(el)
                        return kq, ""
                    ten = str(d.get("AXDescription") or d.get("AXTitle") or "")
                    p, s = d.get("AXPosition") or (0, 0), d.get("AXSize") or (0, 0)
                    ds.append([ten, u, (p[0], p[1], s[0], s[1])])
            if trong and vai == "AXStaticText" and dai < toi_da:
                t = str(d.get("AXValue") or d.get("AXTitle") or "").strip()
                if t:
                    chu.append(t)
                    dai += len(t) + 1
                    if trong_lien and ds and not ds[-1][0]:
                        ds[-1][0] = t
            tr = trong or vai == "AXWebArea"
            hang.extend((c, tr, trong_lien or vai == "AXLink") for c in reversed(con))
            cf.CFRelease(el)
        return [tuple(x) for x in ds], "\n".join(chu)[:toi_da]
    finally:
        _tha([x[0] for x in hang] + [e, app])


# ---------------------------------------------------------------- thanh menu của ứng dụng (21/12/2026)
# Ứng dụng tự vẽ giao diện (CapCut) không cho đọc nút, nhưng thanh menu thì luôn đọc được, kèm phím tắt. Đưa cho AI để nó bấm phím tắt
# hoặc bấm thẳng mục menu, thay vì dò nút bằng ảnh (chậm, hay trượt).
_PHIM_AO = {51: "delete", 117: "forwarddelete", 36: "enter", 76: "enter", 53: "escape", 49: "space", 48: "tab", 123: "left", 124: "right", 125: "down", 126: "up",
            115: "home", 119: "end", 116: "pageup", 121: "pagedown", 122: "f1", 120: "f2", 99: "f3", 118: "f4", 96: "f5", 97: "f6", 98: "f7", 100: "f8", 101: "f9", 109: "f10", 103: "f11", 111: "f12"}
_MENU_NHO: dict = {}


def _tt(el, ten):
    v = CR._thuoc_tinh(el, ten)
    if not v:
        return None
    try:
        g = _gia_tri(v.value)
        if isinstance(g, list):
            _tha(g)
            return None
        return g
    finally:
        _PC["cf"].CFRelease(v)


def _phim_menu(el) -> str:
    ch, mod, ao = _tt(el, "AXMenuItemCmdChar"), _tt(el, "AXMenuItemCmdModifiers"), _tt(el, "AXMenuItemCmdVirtualKey")
    dk = {"\x08": "delete", "\x7f": "delete", "\r": "enter", "\x03": "enter", "\x1b": "escape", "\t": "tab"}
    phim = dk.get(str(ch or ""), "") or (str(ch).strip().lower() if ch and str(ch).strip() and ord(str(ch)[0]) >= 32 else _PHIM_AO.get(int(ao), "") if isinstance(ao, (int, float)) else "")
    if not phim and ch == " ":
        phim = "space"
    if not phim:
        return ""
    mod = int(mod or 0) if isinstance(mod, (int, float)) else 0
    ra = []
    if mod & 4:
        ra.append("ctrl")
    if mod & 2:
        ra.append("alt")
    if mod & 1:
        ra.append("shift")
    if not mod & 8:
        ra.append("cmd")
    return "+".join(ra + [phim])


def _muc_menu(el, cha: str, ra: list, sau: int, het: float):
    for m in _con(el, "AXChildren"):            # AXMenu
        try:
            for it in _con(m, "AXChildren"):    # AXMenuItem
                try:
                    if time.time() > het or len(ra) >= 260:
                        return
                    ten = str(_tt(it, "AXTitle") or "").strip()
                    if not ten:
                        continue
                    duong = cha + " > " + ten
                    ra.append({"duong": duong, "phim": _phim_menu(it), "bat": _tt(it, "AXEnabled") is not False})
                    if sau > 0:
                        _muc_menu(it, duong, ra, sau - 1, het)
                finally:
                    _PC["cf"].CFRelease(it)
        finally:
            _PC["cf"].CFRelease(m)


def menu_ung_dung(pid: int, moi: bool = False, han: float = 1.5) -> list:
    """[{duong: "Chỉnh sửa > Tách", phim: "cmd+b", bat}] của ứng dụng, nhớ 10 phút theo pid (menu ít khi đổi)."""
    cu = _MENU_NHO.get(pid)
    if cu and not moi and time.time() - cu[0] < 600:
        return cu[1]
    app = _ung_dung(pid, 0.4)
    if not app:
        return []
    ra = []
    try:
        v = CR._thuoc_tinh(app, "AXMenuBar")
        if not v:
            return []
        bar = _PC["cf"].CFRetain(v.value)
        _PC["cf"].CFRelease(v)
        het = time.time() + han
        try:
            for b in _con(bar, "AXChildren")[1:]:       # bỏ menu Apple
                try:
                    ten = str(_tt(b, "AXTitle") or "").strip()
                    if ten:
                        _muc_menu(b, ten, ra, 1, het)
                finally:
                    _PC["cf"].CFRelease(b)
        finally:
            _PC["cf"].CFRelease(bar)
    finally:
        _PC["cf"].CFRelease(app)
    if ra:
        _MENU_NHO[pid] = (time.time(), ra)
    return ra


def bam_menu(pid: int, duong: str) -> str:
    """Bấm một mục menu theo đường "Chỉnh sửa > Tách" (khớp không dấu, cho phép thiếu tên menu đầu). "" = xong, khác "" = lý do."""
    import unicodedata as U

    def k(t):
        t = U.normalize("NFD", str(t or "")).replace("đ", "d").replace("Đ", "D")
        return re.sub(r"\s+", " ", "".join(c for c in t if U.category(c) != "Mn")).strip().lower().replace("…", "...").rstrip(". ")
    muon = [k(x) for x in str(duong).split(">") if x.strip()]
    if not muon:
        return "thiếu tên mục menu"
    app = _ung_dung(pid, 0.6)
    if not app:
        return "ứng dụng không trả lời"
    try:
        v = CR._thuoc_tinh(app, "AXMenuBar")
        if not v:
            return "ứng dụng không có thanh menu"
        bar = _PC["cf"].CFRetain(v.value)
        _PC["cf"].CFRelease(v)
        try:
            def tim(el, con_lai, moc):
                """Duyệt menu tìm đúng đường; moc = đã khớp mục đầu."""
                for m in _con(el, "AXChildren"):
                    giu = False
                    try:
                        for it in _con(m, "AXChildren") if _tt(m, "AXRole") == "AXMenu" else [_PC["cf"].CFRetain(m)]:
                            try:
                                t = k(_tt(it, "AXTitle"))
                                if not t:
                                    continue
                                if t == con_lai[0] or (len(con_lai) == 1 and t.startswith(con_lai[0]) and len(con_lai[0]) >= 3):
                                    if len(con_lai) == 1:
                                        if _tt(it, "AXEnabled") is False:
                                            return "mục \"%s\" đang mờ (chưa dùng được lúc này)" % duong
                                        return "" if _hanh(it, "AXPress") == 0 else "không bấm được mục menu"
                                    r = tim(it, con_lai[1:], True)
                                    if r is not None:
                                        return r
                                elif not moc and len(con_lai) >= 1:
                                    r = tim(it, con_lai, False) if _tt(it, "AXRole") in ("AXMenuBarItem",) else None
                                    if r is not None:
                                        return r
                            finally:
                                _PC["cf"].CFRelease(it)
                    finally:
                        if not giu:
                            _PC["cf"].CFRelease(m)
                return None
            r = tim(bar, muon, False)
            return "không thấy mục menu \"%s\"" % duong if r is None else r
        finally:
            _PC["cf"].CFRelease(bar)
    finally:
        _PC["cf"].CFRelease(app)
