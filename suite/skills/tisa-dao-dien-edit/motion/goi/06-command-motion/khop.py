"""Khớp 26 graphic chung của kế hoạch -> mẫu bộ Command Motion (đen–cam "ra lệnh cho máy").

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
Giữ các mẫu gốc hợp: caption-punch (tieu-de), command-pill (tu-khoa), warning-card (canh-bao), cta-end-card (nut-cta),
hero-number (so-lon-nhan), stat-counter (dem-so), before-after (so-sanh), waveform-keyword (the-icon có icon mic/loa).
Các kiểu còn lại dùng mẫu mới trong src/tisa/Mau.tsx (mỗi kiểu một hình riêng).
- Lớp phủ: full=False, nền trong suốt, cỡ vừa đủ; lõi tự đặt/né mặt.
- Mẫu bảng: full=True (graphic break toàn màn đúng chất bộ); khi ctx["tren_broll"] (đang chiếu cảnh quay màn hình)
  -> bản gọn trong suốt ở dải trên ("nho"/"tren"), full=False.
Ảnh/biểu tượng truyền dạng data URL (Remotion không đọc được đường dẫn máy).
"""
import base64, io, os

_ICON = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "assets", "icon")
_CTX = {}


def _s(x):
    return str(x if x is not None else "").strip()


def _chu(m, khoa="chu"):
    if isinstance(m, str): return m.strip()
    if not isinstance(m, dict): return _s(m)
    return _s(m.get(khoa) or m.get("chu") or m.get("nhan"))


def _so(x):
    try: return float(str(x).replace(",", ".").strip())
    except (TypeError, ValueError): return None


def _hoa(x):
    return _s(x).upper()


def _zoom(dai, vua):
    """Chữ dài hơn mức vừa (số ký tự) -> thu nhỏ nội dung (khung ảo lớn hơn)."""
    return 1.0 if dai <= vua else max(0.5, round(vua / dai, 3))


def _url(p, canh=900):
    """ảnh/biểu tượng -> data URL (thu nhỏ cạnh dài về `canh` px)."""
    if not p: return None
    p = str(p)
    if p.startswith("data:"): return p
    if not os.path.exists(p): p = os.path.join(_ICON, f"{p}.png")
    if not os.path.exists(p): return None
    try:
        from PIL import Image
        im = Image.open(p); im.thumbnail((canh, canh))
        png = im.mode in ("RGBA", "LA", "P")
        b = io.BytesIO(); (im.convert("RGBA") if png else im.convert("RGB")).save(b, "PNG" if png else "JPEG", quality=86)
        return f"data:image/{'png' if png else 'jpeg'};base64," + base64.b64encode(b.getvalue()).decode()
    except Exception:
        return None


def _ds(ds, ctx, toi_da=6):
    ds = [m for m in (ds or []) if _chu(m)][:toi_da]
    chu = [_chu(m) for m in ds]
    tu = [ctx["ms"](m["tu"]) if isinstance(m, dict) and m.get("tu") is not None else None for m in ds]
    return chu, (tu if tu and all(x is not None for x in tu) else None)


def _r(tid, sfx, full=False, **kw):
    """mẫu mới (vẽ ở khổ thật)."""
    p = {"templateId": tid, **{k: v for k, v in kw.items() if v is not None}}
    if _CTX.get("tren_broll"): p["nho"] = True; full = False
    return {"props": p, "full": full, "sfx": sfx}


def _p(tid, sfx, zoom=1.0, full=False, **kw):
    """mẫu gốc của bộ (khung ảo cạnh ngắn 1080). zoom < 1 thu nội dung khi chữ dài; khổ ngang nới chữ."""
    if not _CTX.get("doc") and tid not in ("before-after",):
        zoom = min(1.2, zoom * 1.6) if full else min(1.45, zoom * 1.45)
    elif full and tid in ("stat-counter", "hero-number", "before-after") and len(str(kw.get("value", "")) + str(kw.get("target", "")) + str(kw.get("suffix", ""))) <= 7:  # khổ dọc: phóng cảnh số/so sánh cho đầy khung
        zoom *= 1.15 if tid == "before-after" else 1.25
    pr = {"templateId": tid, **kw}
    if _CTX.get("tren_broll"):  # đang chiếu cảnh quay màn hình: bản phủ nhỏ ở dải trên
        pr["tren"] = True; zoom *= 0.52 if full else 0.85; full = False
    if zoom != 1: pr["zoom"] = round(zoom, 3)
    return {"props": pr, "full": full, "sfx": sfx}


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):  # gọi thẳng mẫu gốc: noi_dung chính là props của bộ
        p = dict(nd); full = bool(p.pop("full", True)); p["templateId"] = mau[4:]
        return {"props": p, "full": full}
    _CTX.clear(); _CTX.update(doc=bool(ctx.get("doc")), tren_broll=bool(ctx.get("tren_broll")))
    doc = _CTX["doc"]

    # ---------- lớp phủ (mẫu gốc giữ lại) ----------
    if mau == "tieu-de":
        ws = [w for w in (_s(nd.get("dong1")), _s(nd.get("dong2"))) if w]
        if not ws: return None
        if doc: z = max(0.7, min(_zoom(len(ws[-1]), 13), _zoom(max(len(w) for w in ws), 20)))
        else: z = min(1.0, 1500 / max(1, sum(len(w) * 44 for w in ws[:-1]) + len(ws[-1]) * 62 + 26 * (len(ws) - 1)))
        return _p("caption-punch", "vut", z, words=ws)
    if mau == "tu-khoa":
        t = _s(nd.get("chu"))
        if not t: return None
        return _p("command-pill", "click", max(0.7, _zoom(len(t), 34)), text=t)
    if mau == "canh-bao":
        t = _s(nd.get("chu"))
        if not t: return None
        return _p("warning-card", "canh-bao", 1.0 if len(t) <= 24 else 0.8, title=t, detail=_s(nd.get("phu")))
    if mau == "nut-cta":
        chu, phu = _s(nd.get("chu")), _s(nd.get("phu"))
        if not chu: return None
        return _p("cta-end-card", "ting", 1.0 if len(chu) <= 22 else 0.85, title="", cta=chu, brand=phu)
    if mau == "the-icon" and _s(nd.get("icon")) in ("mic", "micro", "loa", "am-thanh", "giong", "giong-noi", "song-am"):
        t = f"{_s(nd.get('dong1'))} {_s(nd.get('dong2'))}".strip()
        return _p("waveform-keyword", "cong-nghe", _zoom(len(t), 30), caption=_hoa(t))

    # ---------- lớp phủ (mẫu mới) ----------
    if mau == "the-icon":
        return _r("AppIconTap", "click", icon=_url(nd.get("icon"), 256), d1=_s(nd.get("dong1")), d2=_s(nd.get("dong2")))
    if mau == "trich-dan":
        return _r("KineticQuote", "vut-sau", d1=_s(nd.get("dong1")), d2=_s(nd.get("dong2")))
    if mau == "dau-moc":
        x = _so(nd.get("xoay")); x = -7 if x is None else max(-15, min(15, x))
        return _r("KeycapStamp", "dap", chu=_s(nd.get("chu")), xoay=x)
    if mau == "ten-chuc-danh":
        return _r("ProfileChip", "click", ten=_s(nd.get("ten")), cd=_s(nd.get("chuc_danh")))
    if mau == "mui-ten":
        h = _s(nd.get("huong")) or "xuong"
        return _r("CursorPoint", "click", chu=_s(nd.get("chu")), huong=h if h in ("xuong", "len", "trai", "phai") else "xuong")
    if mau == "bong-thoai":
        return _r("ChatBubble", "pop", chu=_s(nd.get("chu")), duoi="trai" if _s(nd.get("duoi")) == "trai" else "phai")
    if mau == "thong-bao":
        return _r("PushBanner", "ting", app=_s(nd.get("ung_dung")), td=_s(nd.get("tieu_de")), nd=_s(nd.get("noi_dung")), icon=_url(nd.get("icon"), 160))
    if mau == "go-chu":
        return _r("PromptBox", "go-phim", chu=_s(nd.get("chu")))
    if mau == "emoji-noi":
        return _r("IconPop", "pop", icon=_url(nd.get("icon"), 512), co=_so(nd.get("co")) or 260)
    if mau == "the-anh":
        return _r("AppWindowShot", "chup", anh=_url(nd.get("anh"), 1280), chu=_s(nd.get("chu")))
    if mau == "chu-khoa-2-tang":
        return _r("TwoTierSlash", "vut", nho2=_s(nd.get("nho")), lon=_s(nd.get("lon")))
    if mau == "chu-sau-nguoi":  # chữ sau người: luôn lớp phủ trong suốt, không đổi theo cảnh quay màn hình
        return {"props": {"templateId": "GiantItalic", "d1": _s(nd.get("dong1")), "d2": _s(nd.get("dong2"))}, "full": False, "sfx": "vut-sau"}

    # ---------- cảnh bảng ----------
    if mau == "the-viec":
        chu, tu = _ds(nd.get("muc"), ctx)
        return _r("TaskQueue", "cong-nghe", True, muc=chu, atMs=tu) if chu else None
    if mau == "checklist":
        chu, tu = _ds(nd.get("muc"), ctx)
        return _r("PhoneChecklist", "click", True, td=_s(nd.get("tieu_de")), muc=chu, atMs=tu) if chu else None
    if mau == "the-nhom":
        chu, tu = _ds(nd.get("muc"), ctx)
        return _r("FolderTags", "pop", True, nhan=_s(nd.get("nhan")), td=_s(nd.get("tieu_de")), muc=chu, atMs=tu) if chu else None
    if mau == "so-do-nhanh":
        chu, tu = _ds(nd.get("nhanh"), ctx)
        return _r("CommandRouter", "cong-nghe", True, icon=_url(nd.get("icon"), 200), goc=_s(nd.get("goc") or nd.get("tieu_de")), nhanh=chu, atMs=tu) if chu else None
    if mau == "dong-thoi-gian":
        ms = [m for m in (nd.get("moc") or []) if _chu(m, "chu")][:6]
        if not ms: return None
        moc = [{"nhan": (_s(m.get("nhan")) if isinstance(m, dict) else "") or str(i + 1), "chu": _chu(m, "chu")} for i, m in enumerate(ms)]
        tu = [ctx["ms"](m["tu"]) if isinstance(m, dict) and m.get("tu") is not None else None for m in ms]
        return _r("ScrubberTimeline", "vut", True, moc=moc, atMs=tu if all(x is not None for x in tu) else None)
    if mau == "bieu-do-cot":
        cot = [{"nhan": _s(c.get("nhan")), "v": _so(c.get("gia_tri"))} for c in (nd.get("cot") or []) if isinstance(c, dict) and _so(c.get("gia_tri")) is not None][:6]
        return _r("MeterBars", "tang", True, td=_s(nd.get("tieu_de")), dv=_s(nd.get("don_vi")), cot=cot) if cot else None
    if mau == "buoc":
        return _r("StepSlab", "vut-sau", True, so=_s(nd.get("so")) or "1", td=_s(nd.get("tieu_de")), phu=_s(nd.get("phu")))
    if mau == "so-sanh":
        tr, ph = nd.get("trai") or {}, nd.get("phai") or {}
        lt, rt = _s(tr.get("tieu_de")) or "TRƯỚC", _s(ph.get("tieu_de")) or "SAU"
        lm = [_chu(m) for m in (tr.get("muc") or []) if _chu(m)][:4]; rm = [_chu(m) for m in (ph.get("muc") or []) if _chu(m)][:4]
        if ctx.get("tren_broll"):
            return {"props": {"templateId": "VersusStrip", "lt": lt, "lm": lm, "rt": rt, "rm": rm}, "full": False, "sfx": "vut-sau"}
        z = min(_zoom(max(len(lt), len(rt)), 30), 1.0 if max(len(lm), len(rm)) <= 3 else 0.9)
        return _p("before-after", "vut-sau", z, True, leftTitle=lt, rightTitle=rt, leftNote="|".join(lm), rightNote="|".join(rm))
    if mau == "so-lon-nhan":
        so, dong = _s(nd.get("so")), _s(nd.get("dong"))
        if _CTX.get("tren_broll"):  # trên cảnh quay: thẻ số gọn riêng, chữ phụ đủ lớn
            return {"props": {"templateId": "NumberChip", "so": so, "phu": dong}, "full": False, "sfx": "dap-tram"}
        return _p("hero-number", "dap-tram", min(_zoom(len(so), 8), _zoom(len(dong), 34)), True, eyebrow="", value=so, subline=_hoa(dong))
    if mau == "dem-so":
        a, b = _so(nd.get("tu_so", 0)), _so(nd.get("den_so", nd.get("so")))
        if b is None: return None
        a = a or 0; le = 0 if (a == int(a) and b == int(b)) else 1
        dv, nhan = _s(nd.get("don_vi")), _s(nd.get("nhan"))
        dv = dv if dv in ("%", "+", "x", "X") or not dv else " " + dv.upper()
        if _CTX.get("tren_broll"):
            return {"props": {"templateId": "NumberChip", "tu": a, "den": b, "le": le, "dv": dv, "nhan": nhan}, "full": False, "sfx": "dap-tram"}
        return _p("stat-counter", "dap-tram", _zoom(len(nhan), 34), True, target=b, **{"from": a}, decimals=le, suffix=dv, label=_hoa(nhan))
    return None
