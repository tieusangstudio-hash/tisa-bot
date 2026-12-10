"""Khớp 26 graphic chung của kế hoạch -> mẫu bộ XANH-CAM (Mẫu 01: kính mờ, xanh ngọc + cam).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
Mỗi kiểu một mẫu riêng. Giữ 4 mẫu gốc hợp: HookGlass (tieu-de; bản gọn của buoc),
Warning (canh-bao), ChapterTransition (buoc, toàn màn), StatHighlight (so-lon-nhan).
Các kiểu còn lại dùng mẫu mới trong src/tisa/Mau.tsx (giao diện ứng dụng: ô tìm kiếm, ô soạn tin,
thông báo đẩy, công tắc, vòng tiến độ, sơ đồ tư duy, bậc thang…).
- Lớp phủ: full=False, nền trong suốt, lõi tự đặt/né mặt.
- Mẫu bảng: full=True; khi ctx["tren_broll"] (đang chiếu cảnh quay màn hình) trả bản gọn trong suốt ở dải trên.
Ảnh/biểu tượng truyền dạng data URL (Remotion không đọc được đường dẫn máy).
"""
import base64, io, os, re

_ICON = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "assets", "icon")


def _s(x):
    return str(x if x is not None else "").strip()


def _chu(m, khoa="chu"):
    if isinstance(m, str): return m.strip()
    if not isinstance(m, dict): return _s(m)
    return _s(m.get(khoa) or m.get("chu") or m.get("nhan"))


def _so(x):
    try: return float(str(x).replace(",", ".").strip())
    except (TypeError, ValueError): return None


def _hl(t):
    """Chuỗi từ được tô màu nhấn trong mẫu gốc (so khớp từng từ, bỏ dấu câu)."""
    return re.sub(r"[.,!?]", "", _s(t)).lower()


def _zoom(dai, vua):
    return 1.0 if dai <= vua else max(0.55, round(vua / dai, 3))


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


def _r(tid, sfx, full=False, ctx=None, **kw):
    p = {"templateId": tid, **{k: v for k, v in kw.items() if v is not None}}
    if ctx and ctx.get("tren_broll"):  # đang chiếu cảnh quay màn hình: bản gọn trong suốt ở dải trên
        p["nho"] = True; full = False
    return {"props": p, "full": full, "sfx": sfx}


def _goc(tid, sfx, full=False, zoom=1.0, **kw):
    """mẫu gốc của bộ (khung ảo 1080 rộng)."""
    pr = {"templateId": tid, "accent": kw.pop("accent", "cyan"), "kicker": "", "title": "", "highlight": "", "caption": "", **kw}
    if zoom != 1: pr["zoom"] = zoom
    return {"props": pr, "full": full, "sfx": sfx}


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):  # gọi thẳng mẫu gốc: noi_dung chính là props của bộ
        p = dict(nd); full = bool(p.pop("full", False)); p["templateId"] = mau[4:]
        return {"props": p, "full": full}
    nho = bool(ctx.get("tren_broll"))

    # ---------- mẫu gốc giữ lại ----------
    if mau == "tieu-de":
        d1, d2 = _s(nd.get("dong1")), _s(nd.get("dong2"))
        t = f"{d1} {d2}".strip()
        if not t: return None
        w1 = set(_hl(d1).split()) if d2 else set()
        hl = " ".join(w for w in _hl(d2 or d1).split() if w not in w1) or _hl(d2)
        return _goc("HookGlass", "vut", zoom=_zoom(len(t), 40), title=t, highlight=hl)
    if mau == "canh-bao":
        t = _s(nd.get("chu"))
        if not t: return None
        w = t.split()
        return _goc("Warning", "canh-bao", accent="orange", zoom=_zoom(len(t), 36), title=t, highlight=_hl(" ".join(w[-2:]) if len(w) > 2 else t))
    if mau == "so-lon-nhan":
        so, dong = _s(nd.get("so")), _s(nd.get("dong"))
        if not so: return None
        return _goc("StatHighlight", "ting", zoom=min(_zoom(len(dong), 30), _zoom(len(so), 6)), title=dong, highlight=so)
    if mau == "buoc":
        so, td, phu = nd.get("so", 1), _s(nd.get("tieu_de")), _s(nd.get("phu"))
        if not td: return None
        try: n = f"{int(float(str(so).replace(',', '.'))):02d}"
        except (TypeError, ValueError): n = _s(so)
        w = td.split(); hl = _hl(" ".join(w[-2:]) if len(w) > 2 else "")
        if nho:  # bản gọn: thẻ kính HookGlass có nhãn BƯỚC
            return _goc("HookGlass", "vut-sau", zoom=_zoom(len(td), 34), kicker=f"BƯỚC {n}", title=td, highlight=hl, caption=phu)
        return _goc("ChapterTransition", "vut-sau", full=True, zoom=_zoom(len(td), 30), kicker=phu, title=td, highlight=hl, badge=f"BƯỚC {n}", number=n)

    # ---------- lớp phủ mới ----------
    if mau == "tu-khoa":
        return _r("KeywordScan", "click", ctx=ctx, chu=_s(nd.get("chu")), icon=_url(nd.get("icon"), 200))
    if mau == "the-icon":
        return _r("IconTile", "pop", ctx=ctx, icon=_url(nd.get("icon"), 256), d1=_s(nd.get("dong1")), d2=_s(nd.get("dong2")))
    if mau == "trich-dan":
        return _r("QuoteGlass", "vut-sau", ctx=ctx, d1=_s(nd.get("dong1")), d2=_s(nd.get("dong2")))
    if mau == "go-chu":
        return _r("ChatComposer", "go-phim", ctx=ctx, chu=_s(nd.get("chu")))
    if mau == "ten-chuc-danh":
        return _r("ProfileCard", "click", ctx=ctx, ten=_s(nd.get("ten")), cd=_s(nd.get("chuc_danh")))
    if mau == "dau-moc":
        x = _so(nd.get("xoay")); x = -7 if x is None else max(-15, min(15, x))
        return _r("ToastBurst", "dap", ctx=ctx, chu=_s(nd.get("chu")), xoay=x)
    if mau == "mui-ten":
        h = _s(nd.get("huong")) or "xuong"
        return _r("PointerCallout", "vut", ctx=ctx, chu=_s(nd.get("chu")), huong=h if h in ("xuong", "len", "trai", "phai") else "xuong")
    if mau == "bong-thoai":
        return _r("ChatBubble", "pop", ctx=ctx, chu=_s(nd.get("chu")), duoi="trai" if _s(nd.get("duoi")) == "trai" else "phai")
    if mau == "thong-bao":
        return _r("PushStack", "ting", ctx=ctx, app=_s(nd.get("ung_dung")), td=_s(nd.get("tieu_de")), nd=_s(nd.get("noi_dung")), icon=_url(nd.get("icon"), 200))
    if mau == "emoji-noi":
        return _r("IconOrb", "pop", ctx=ctx, icon=_url(nd.get("icon"), 512), co=_so(nd.get("co")) or 260)
    if mau == "the-anh":
        return _r("MediaCard", "chup", ctx=ctx, anh=_url(nd.get("anh"), 1280), chu=_s(nd.get("chu")))
    if mau == "chu-sau-nguoi":
        return {"props": {"templateId": "GiantRise", "d1": _s(nd.get("dong1")), "d2": _s(nd.get("dong2"))}, "full": False, "sfx": "vut-sau"}
    if mau == "chu-khoa-2-tang":
        return _r("GlowStack", "vut", ctx=ctx, nho2=_s(nd.get("nho")), lon=_s(nd.get("lon")) or _s(nd.get("nho")))
    if mau == "nut-cta":
        return _r("CtaPress", "thanh-cong", ctx=ctx, chu=_s(nd.get("chu")), phu=_s(nd.get("phu")))

    # ---------- cảnh bảng ----------
    if mau == "the-viec":
        chu, tu = _ds(nd.get("muc"), ctx)
        if not chu: return None
        c = _so(nd.get("cot"))
        return _r("TaskBoard", "vut", True, ctx, muc=chu, atMs=tu, cot=int(c) if c else None)
    if mau == "checklist":
        chu, tu = _ds(nd.get("muc"), ctx)
        if not chu: return None
        return _r("ProgressList", "ting", True, ctx, td=_s(nd.get("tieu_de")), muc=chu, atMs=tu)
    if mau == "the-nhom":
        chu, tu = _ds(nd.get("muc"), ctx)
        if not chu: return None
        return _r("GroupFolder", "vut", True, ctx, nhan=_s(nd.get("nhan")), td=_s(nd.get("tieu_de")), muc=chu, atMs=tu)
    if mau == "so-do-nhanh":
        chu, tu = _ds(nd.get("nhanh"), ctx)
        if not chu: return None
        return _r("MindMap", "cong-nghe", True, ctx, icon=_url(nd.get("icon"), 256), goc=_s(nd.get("goc") or nd.get("tieu_de")), nhanh=chu, atMs=tu)
    if mau == "dong-thoi-gian":
        ms = [m for m in (nd.get("moc") or []) if _chu(m, "chu")][:6]
        if not ms: return None
        moc = [{"nhan": _s(m.get("nhan")) if isinstance(m, dict) else "", "chu": _chu(m, "chu")} for m in ms]
        tu = [ctx["ms"](m["tu"]) if isinstance(m, dict) and m.get("tu") is not None else None for m in ms]
        return _r("StairTimeline", "vut", True, ctx, moc=moc, atMs=tu if all(x is not None for x in tu) else None)
    if mau == "so-sanh":
        tr, ph = nd.get("trai") or {}, nd.get("phai") or {}
        lm = [_chu(m) for m in (tr.get("muc") or []) if _chu(m)][:6]; rm = [_chu(m) for m in (ph.get("muc") or []) if _chu(m)][:6]
        ht = nd.get("hien_tu")
        return _r("SwitchCompare", "click", True, ctx, lt=_s(tr.get("tieu_de")), lm=lm, rt=_s(ph.get("tieu_de")), rm=rm,
                  hienTu=ctx["ms"](ht) if ht is not None else None)
    if mau == "bieu-do-cot":
        cot = [{"nhan": _s(c.get("nhan")), "v": _so(c.get("gia_tri"))} for c in (nd.get("cot") or []) if isinstance(c, dict) and _so(c.get("gia_tri")) is not None][:6]
        if not cot: return None
        return _r("GlowBars", "tang", True, ctx, td=_s(nd.get("tieu_de")), dv=_s(nd.get("don_vi")), cot=cot)
    if mau == "dem-so":
        a, b = _so(nd.get("tu_so", 0)), _so(nd.get("den_so", nd.get("so")))
        if b is None: return None
        return _r("CountRing", "dap-tram", True, ctx, tu=a or 0, den=b, dv=_s(nd.get("don_vi")), nhan=_s(nd.get("nhan")))
    return None
