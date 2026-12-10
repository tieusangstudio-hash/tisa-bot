"""Khớp 26 graphic chung của kế hoạch -> mẫu bộ Black–Gold (đen–vàng kim).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
Mỗi kiểu một mẫu riêng (src/tisa/Mau.tsx), giữ 4 mẫu gốc hợp: FormulaCard (buoc), HeroNumber (dem-so),
CtaOrbit (nut-cta), KeywordBurst (chu-khoa-2-tang).
- Lớp phủ chữ: full=False, nền trong suốt, lõi tự đặt/né mặt.
- Mẫu bảng (the-viec, checklist, …): full=True; khi ctx["tren_broll"] (đang chiếu cảnh quay màn hình)
  trả bản gọn trong suốt đặt dải trên (props "nho"/"tren").
Ảnh/biểu tượng truyền dạng data URL (Remotion không đọc được đường dẫn máy).
"""
import base64, io, os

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
    """danh sách -> (chuỗi, mốc ms | None), tối đa toi_da mục."""
    ds = [m for m in (ds or []) if _chu(m)][:toi_da]
    chu = [_chu(m) for m in ds]
    tu = [ctx["ms"](m["tu"]) if isinstance(m, dict) and m.get("tu") is not None else None for m in ds]
    return chu, (tu if tu and all(x is not None for x in tu) else None)


def _r(tid, sfx, full=False, ctx=None, **kw):
    p = {"templateId": tid, **{k: v for k, v in kw.items() if v is not None}}
    nho = bool(ctx and ctx.get("tren_broll"))
    if nho:  # đang chiếu cảnh quay màn hình: bản gọn trong suốt ở dải trên
        p["nho"] = True; p["tren"] = True; full = False
    return {"props": p, "full": full, "sfx": sfx}


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):  # gọi thẳng mẫu của bộ: noi_dung chính là props
        p = dict(nd); full = bool(p.pop("full", False)); p["templateId"] = mau[4:]
        return {"props": p, "full": full, "sfx": "vut"}

    # ---------- lớp phủ ----------
    if mau == "tieu-de":
        return _r("TitlePlate", "vut-sau", ctx=ctx, d1=_s(nd.get("dong1")), d2=_s(nd.get("dong2")))
    if mau == "tu-khoa":
        return _r("KeywordIngot", "pop", ctx=ctx, chu=_s(nd.get("chu")), icon=_url(nd.get("icon"), 256))
    if mau == "dau-moc":
        x = _so(nd.get("xoay")); x = -7 if x is None else max(-15, min(15, x))
        return _r("GoldSeal", "dap", ctx=ctx, chu=_s(nd.get("chu")), xoay=x)
    if mau == "the-icon":
        return _r("IconMedallion", "ting", ctx=ctx, icon=_url(nd.get("icon"), 256), d1=_s(nd.get("dong1")), d2=_s(nd.get("dong2")))
    if mau == "trich-dan":
        return _r("QuoteSlab", "vut", ctx=ctx, d1=_s(nd.get("dong1")), d2=_s(nd.get("dong2")))
    if mau == "ten-chuc-danh":
        return _r("NamePlate", "click", ctx=ctx, ten=_s(nd.get("ten")), cd=_s(nd.get("chuc_danh")))
    if mau == "mui-ten":
        h = _s(nd.get("huong")) or "xuong"
        return _r("GoldArrow", "vut", ctx=ctx, chu=_s(nd.get("chu")), huong=h if h in ("xuong", "len", "trai", "phai") else "xuong")
    if mau == "canh-bao":
        return _r("AlertBand", "canh-bao", ctx=ctx, chu=_s(nd.get("chu")))
    if mau == "bong-thoai":
        return _r("GoldBubble", "pop", ctx=ctx, chu=_s(nd.get("chu")), duoi="trai" if _s(nd.get("duoi")) == "trai" else "phai")
    if mau == "thong-bao":
        return _r("LuxNotify", "ting", ctx=ctx, app=_s(nd.get("ung_dung")), td=_s(nd.get("tieu_de")), nd=_s(nd.get("noi_dung")),
                  icon=_url(nd.get("icon"), 200))
    if mau == "go-chu":
        return _r("TypeConsole", "go-phim", ctx=ctx, chu=_s(nd.get("chu")))
    if mau == "emoji-noi":
        return _r("IconBurst", "pop", ctx=ctx, icon=_url(nd.get("icon"), 512), co=_so(nd.get("co")) or 260)
    if mau == "the-anh":
        return _r("GoldFrame", "chup", ctx=ctx, anh=_url(nd.get("anh"), 1280), chu=_s(nd.get("chu")))
    if mau == "chu-sau-nguoi":
        return {"props": {"templateId": "GiantBack", "d1": _s(nd.get("dong1")), "d2": _s(nd.get("dong2"))}, "full": False, "sfx": "vut-sau"}
    if mau == "chu-khoa-2-tang":
        p = {"templateId": "KeywordBurst", "lead": _s(nd.get("nho")), "keyword": _s(nd.get("lon")), "color": "gold"}
        if ctx.get("tren_broll"): p["tren"] = True
        return {"props": p, "full": False, "sfx": "vut"}
    if mau == "nut-cta":
        chu = _s(nd.get("chu")); tu = chu.split()
        so_dong = 1 if len(chu) <= 12 else 2 if len(chu) <= 24 else 3  # chia dòng đều cho vừa vòng tròn
        so_dong = min(so_dong, len(tu))
        if so_dong > 1:  # chọn chỗ ngắt sao cho dòng dài nhất ngắn nhất
            from itertools import combinations
            cach = min(combinations(range(1, len(tu)), so_dong - 1),
                       key=lambda c: max(len(" ".join(tu[a:b])) for a, b in zip((0,) + c, c + (len(tu),))))
            chu = "\n".join(" ".join(tu[a:b]) for a, b in zip((0,) + cach, cach + (len(tu),)))
        p = {"templateId": "CtaOrbit", "title": "", "hero": chu, "subtitle": _s(nd.get("phu"))}
        if ctx.get("tren_broll"): p["tren"] = True
        return {"props": p, "full": False, "sfx": "lap-lanh"}

    # ---------- cảnh bảng ----------
    if mau == "the-viec":
        chu, tu = _ds(nd.get("muc"), ctx)
        if not chu: return None
        c = _so(nd.get("cot"))
        return _r("TaskGrid", "vut", True, ctx, muc=chu, atMs=tu, cot=int(c) if c else None)
    if mau == "checklist":
        chu, tu = _ds(nd.get("muc"), ctx)
        if not chu: return None
        return _r("CheckLedger", "click", True, ctx, td=_s(nd.get("tieu_de")), muc=chu, atMs=tu)
    if mau == "the-nhom":
        chu, tu = _ds(nd.get("muc"), ctx)
        if not chu: return None
        return _r("GroupBracket", "vut", True, ctx, nhan=_s(nd.get("nhan")), td=_s(nd.get("tieu_de")), muc=chu, atMs=tu)
    if mau == "so-do-nhanh":
        chu, tu = _ds(nd.get("nhanh"), ctx)
        if not chu: return None
        return _r("HubOrbit", "cong-nghe", True, ctx, icon=_url(nd.get("icon"), 256), goc=_s(nd.get("goc") or nd.get("tieu_de")), nhanh=chu, atMs=tu)
    if mau == "dong-thoi-gian":
        ms = [m for m in (nd.get("moc") or []) if _chu(m, "chu")][:6]
        if not ms: return None
        moc = [{"nhan": _s(m.get("nhan")) if isinstance(m, dict) else str(i + 1), "chu": _chu(m, "chu")} for i, m in enumerate(ms)]
        tu = [ctx["ms"](m["tu"]) if isinstance(m, dict) and m.get("tu") is not None else None for m in ms]
        return _r("GoldTimeline", "vut", True, ctx, moc=moc, atMs=tu if all(x is not None for x in tu) else None)
    if mau == "so-sanh":
        tr, ph = nd.get("trai") or {}, nd.get("phai") or {}
        lm = [_chu(m) for m in (tr.get("muc") or []) if _chu(m)][:6]; rm = [_chu(m) for m in (ph.get("muc") or []) if _chu(m)][:6]
        ht = nd.get("hien_tu")
        return _r("VersusBlade", "vut-sau", True, ctx, lt=_s(tr.get("tieu_de")), lm=lm, rt=_s(ph.get("tieu_de")), rm=rm,
                  hienTu=ctx["ms"](ht) if ht is not None else None)
    if mau == "bieu-do-cot":
        cot = [{"nhan": _s(c.get("nhan")), "v": _so(c.get("gia_tri"))} for c in (nd.get("cot") or []) if isinstance(c, dict) and _so(c.get("gia_tri")) is not None][:6]
        if not cot: return None
        return _r("GoldBars", "tang", True, ctx, td=_s(nd.get("tieu_de")), dv=_s(nd.get("don_vi")), cot=cot)
    if mau == "buoc":  # số nguyên: hiện kèm dãy ô vàng (tối đa 9); chữ/số lạ: chỉ hiện số
        v = _so(nd.get("so"))
        so = int(v) if v is not None and v == int(v) else (_s(nd.get("so")) or "1")
        p = {"templateId": "FormulaCard", "number": so, "title": _s(nd.get("tieu_de")), "subtitle": _s(nd.get("phu"))}
        if ctx.get("tren_broll"): p["tren"] = True; return {"props": p, "full": False, "sfx": "cong-nghe"}
        return {"props": p, "full": True, "sfx": "cong-nghe"}
    if mau == "dem-so":
        a, b = _so(nd.get("tu_so", 0)), _so(nd.get("den_so", nd.get("so")))
        if b is None: return None
        a = a or 0; le = 0 if (a == int(a) and b == int(b)) else 1
        dv = _s(nd.get("don_vi"))
        p = {"templateId": "HeroNumber", "eyebrow": "", "from": a, "to": b, "decimals": le,
             "suffix": (dv if dv in ("%", "+", "x", "X") else " " + dv.upper()) if dv else "", "caption": _s(nd.get("nhan")).upper()}
        if ctx.get("tren_broll"):  # bản gọn: số đúc khối chạy số, có thẻ kính lót (đọc được trên cảnh quay)
            return _r("MonumentNumber", "dap-tram", False, ctx, tu=a, den=b, dv=dv, dong=_s(nd.get("nhan")))
        return {"props": p, "full": True, "sfx": "dap-tram"}
    if mau == "so-lon-nhan":
        return _r("MonumentNumber", "dap-tram", True, ctx, so=_s(nd.get("so")), dong=_s(nd.get("dong")))
    return None
