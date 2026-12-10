"""Khớp graphic chung của kế hoạch -> graphic bộ Đỏ–Trắng (engine.py M01–M18 + mau_them.py M19–M40).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
Đủ 26 kiểu, mỗi kiểu một hình riêng (không trả None).
Giữ mẫu gốc: M02 tiêu đề thanh đỏ, M16 chữ khóa 2 tầng, M08 tên, M07 nút lưu, M15 bước.
M10/M14/M11/M03 gốc vẽ chữ quá nhỏ ở khổ dọc -> thay bằng M32/M33/M37/M40 (vẫn gọi được qua goc:). Còn lại là mẫu thêm cùng ngôn ngữ (giấy – mực – đỏ, Lora nghiêng).
Lớp phủ luôn full=False. Kiểu dạng bảng là cảnh toàn màn; ctx["tren_broll"] = True -> bản phủ nhỏ (compact, full=False).
"hien": giây xuất hiện từng mục (tính từ đầu graphic) để mục hiện đúng lúc nói.
"""
import os, re

_GOC = os.path.dirname(os.path.abspath(__file__))
_ICON = os.path.join(_GOC, "..", "..", "..", "assets", "icon")


def _chu(m, *khoa):
    if isinstance(m, str): return m
    if not isinstance(m, dict): return str(m or "")
    for k in khoa or ("chu", "nhan"):
        if m.get(k): return str(m[k])
    return ""


def _hien(ds, ctx):
    return [ctx["ms"](m["tu"]) / 1000 if isinstance(m, dict) and m.get("tu") is not None else None for m in ds]


def _so(x):
    """'90' / '1.500' / '2,5' / 3 -> số thực; không phải số -> None."""
    if isinstance(x, (int, float)): return float(x)
    s = str(x or "").strip().replace(" ", "")
    if re.fullmatch(r"-?\d{1,3}(\.\d{3})+", s): s = s.replace(".", "")
    s = s.replace(",", ".")
    try: return float(s)
    except ValueError: return None


def _icon(ten):
    if not ten: return ""
    if os.path.exists(str(ten)): return str(ten)
    p = os.path.join(_ICON, f"{ten}.png")
    return p if os.path.exists(p) else ""


def _p(tpl, **kw):
    kw["templateId"] = tpl; return kw


def _bang(tid, ctx, sfx, **props):
    """Kiểu dạng bảng: toàn màn; đang chiếu cảnh quay màn hình -> bản phủ nhỏ trong suốt."""
    props["templateId"] = tid
    if ctx.get("tren_broll"):
        props["compact"] = True; return {"props": props, "full": False, "sfx": sfx}
    return {"props": props, "full": True, "sfx": sfx}


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):
        p = dict(nd); full = bool(p.pop("full", False)); p["templateId"] = mau[4:]
        return {"props": p, "full": full, "sfx": "vut"}
    g = lambda k: str(nd.get(k) if nd.get(k) is not None else "").strip()  # noqa: E731
    hai = lambda a, b: "\n".join(x for x in (a, b) if x)  # noqa: E731
    broll = bool(ctx.get("tren_broll"))

    # --- lớp phủ ---
    if mau == "tieu-de":
        if not g("dong2"): return {"props": _p("M02", title=g("dong1")), "sfx": "vut"}
        return {"props": _p("M02", label=g("dong1"), title=g("dong2")), "sfx": "vut"}
    if mau == "chu-khoa-2-tang":
        return {"props": _p("M16", label=g("nho"), title=g("lon")), "sfx": "vut"}
    if mau == "ten-chuc-danh":
        return {"props": _p("M08", title=g("ten"), subtitle=g("chuc_danh")), "sfx": "click"}
    if mau == "tu-khoa":
        return {"props": _p("M19", title=g("chu")), "sfx": "pop"}
    if mau == "canh-bao":
        return {"props": _p("M20", title=g("chu")), "sfx": "canh-bao"}
    if mau == "the-icon":
        return {"props": _p("M21", label=g("dong1") if g("dong2") else "", title=g("dong2") or g("dong1"), icon=_icon(g("icon"))), "sfx": "pop"}
    if mau == "bong-thoai":
        return {"props": _p("M22", title=g("chu"), tail=g("duoi") or "phai"), "sfx": "pop"}
    if mau == "dau-moc":
        try: xoay = max(-12, min(12, float(nd.get("xoay", -7))))
        except (TypeError, ValueError): xoay = -7
        return {"props": _p("M23", title=g("chu"), tilt=xoay), "sfx": "dap-tram"}
    if mau == "trich-dan":
        return {"props": _p("M24", title=g("dong1"), subtitle=g("dong2")), "sfx": "vut"}
    if mau == "go-chu":
        return {"props": _p("M25", title=g("chu")), "sfx": "go-phim"}
    if mau == "emoji-noi":
        return {"props": _p("M26", icon=_icon(g("icon") or "sao"), title=g("chu")), "sfx": "lap-lanh"}
    if mau == "mui-ten":
        h = g("huong") or "xuong"
        return {"props": _p("M27", title=g("chu"), dir=h if h in ("xuong", "len", "trai", "phai") else "xuong"), "sfx": "vut"}
    if mau == "nut-cta":
        if "LƯU" in g("chu").upper(): return {"props": _p("M07", title=g("chu"), subtitle=g("phu")), "sfx": "ting"}
        return {"props": _p("M28", title=g("chu"), subtitle=g("phu")), "sfx": "ting"}
    if mau == "thong-bao":
        return {"props": _p("M29", app=g("ung_dung") or "Tin nhắn", title=g("tieu_de"), subtitle=g("noi_dung")), "sfx": "ting"}
    if mau == "the-anh":
        a = str(nd.get("anh") or "")
        return {"props": _p("M30", image=a if a and os.path.exists(a) else "", title=g("chu")), "sfx": "vut"}
    if mau == "chu-sau-nguoi":
        p = _p("M31", title=hai(g("dong1"), g("dong2")))
        if broll: p["compact"] = True
        return {"props": p, "sfx": "dap-tram"}

    # --- cảnh bảng (toàn màn / bản phủ nhỏ) ---
    if mau == "checklist":
        ds = (nd.get("muc") or [])[:6]
        return _bang("M32", ctx, "click", title=g("tieu_de"), items=[_chu(m, "chu") for m in ds], hien=_hien(ds, ctx))
    if mau == "the-viec":
        ds = (nd.get("muc") or [])[:6]
        return _bang("M33", ctx, "pop", title=g("tieu_de"), items=[_chu(m, "chu") for m in ds], hien=_hien(ds, ctx))
    if mau == "the-nhom":
        ds = (nd.get("muc") or [])[:6]
        return _bang("M34", ctx, "click", label=g("nhan"), title=g("tieu_de"), items=[_chu(m, "chu") for m in ds], hien=_hien(ds, ctx))
    if mau == "so-do-nhanh":
        ds = (nd.get("nhanh") or [])[:6]
        return _bang("M35", ctx, "pop", title=g("tieu_de") or g("chu"), icon=_icon(g("icon")), items=[_chu(m, "chu") for m in ds], hien=_hien(ds, ctx))
    if mau == "dong-thoi-gian":  # mọi mốc hiện cùng lúc dạng bậc thang, mốc đang nói chuyển đỏ (không còn quãng trống)
        ds = (nd.get("moc") or [])[:6]
        it = [{"nhan": str((m.get("nhan") if isinstance(m, dict) else "") or i + 1), "chu": _chu(m, "chu")} for i, m in enumerate(ds)]
        return _bang("M36", ctx, "vut-sau", label=g("tieu_de"), items=it, hien=_hien(ds, ctx))
    if mau == "dem-so":
        raw = nd.get("den_so", nd.get("so")); v = _so(raw); dv, nhan = g("don_vi"), g("nhan")
        if v is None:  # không phải số: hiện chữ số lớn, không chạy số
            return _bang("M40", ctx, "dap-tram", title=f"{g('den_so') or g('so')}{dv}", subtitle=nhan)
        le = len(str(raw).replace(",", ".").split(".")[1]) if v != int(v) and "." in str(raw).replace(",", ".") else 0
        return _bang("M37", ctx, "tang", number=v, le=le, **{"from": _so(nd.get("tu_so")) or 0}, unit=dv, title=nhan)
    if mau == "so-lon-nhan":
        return _bang("M40", ctx, "dap-tram", title=g("so"), subtitle=g("dong"))
    if mau == "buoc":
        so = nd.get("so")
        try: nhan = f"BƯỚC {int(so):02d}"
        except (TypeError, ValueError): nhan = f"BƯỚC {so}" if so else ""
        return _bang("M15", ctx, "vut-sau", label=nhan, title=g("tieu_de"), subtitle=g("phu"))
    if mau == "so-sanh":
        tr, ph = nd.get("trai") or {}, nd.get("phai") or {}
        ben = lambda c: {"title": str(c.get("tieu_de", "")), "items": [_chu(x, "chu") for x in (c.get("muc") or [])][:5]}  # noqa: E731
        p = {"title": g("tieu_de"), "left": ben(tr), "right": ben(ph)}
        if nd.get("hien_tu") is not None: p["compare"] = max(.4, ctx["ms"](nd["hien_tu"]) / 1000)
        return _bang("M38", ctx, "vut-sau", **p)
    if mau == "bieu-do-cot":
        it = []
        for c in (nd.get("cot") or [])[:6]:
            v = _so(c.get("gia_tri")) if isinstance(c, dict) else None
            it.append({"label": _chu(c, "nhan"), "value": v if v is not None else 0})
        return _bang("M39", ctx, "tang", title=g("tieu_de"), unit=g("don_vi"), items=it)
    return None  # kiểu lạ ngoài 26 kiểu chung
