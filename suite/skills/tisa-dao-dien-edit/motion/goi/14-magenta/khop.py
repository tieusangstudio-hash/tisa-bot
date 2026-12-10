"""Khớp graphic chung của kế hoạch -> graphic bộ Magenta Explainer (ME01–ME20 gốc + MX01–MX29 viết thêm, src/Tisa26.tsx).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
Đủ 26 kiểu, mỗi kiểu một hình riêng (không trả None). Giữ ME01 (tiêu đề + nhãn hồng) cho tieu-de
và ME02 (từng dòng hồng) cho chu-khoa-2-tang; còn lại là mẫu MX cùng ngôn ngữ (thẻ kính mận, hồng phát sáng, Barlow Condensed).
Lớp phủ luôn full=False. Kiểu dạng bảng là cảnh toàn màn; ctx["tren_broll"] = True -> bản phủ nhỏ (compact, full=False).
Mốc từng mục (muc[].tu) -> atMs để mục hiện đúng lúc nói.
"""
import base64, io, os, re

_GOC = os.path.dirname(os.path.abspath(__file__))
_ICON = os.path.join(_GOC, "..", "..", "..", "assets", "icon")


def _chu(m, khoa="chu"):
    if isinstance(m, str): return m
    return str(m.get(khoa) or m.get("chu") or m.get("nhan") or "") if isinstance(m, dict) else str(m or "")


def _muc(ds, ctx, khoa="chu", toi_da=6):
    ra = []
    for m in ds or []:
        it = {"label": _chu(m, khoa)}
        if not it["label"]: continue
        if isinstance(m, dict) and m.get("tu") is not None: it["atMs"] = ctx["ms"](m["tu"])
        ra.append(it)
    return ra[:toi_da]


def _so(x):
    """'90' / '1.500' / '2,5' / 3 -> số thực; không phải số -> None."""
    if isinstance(x, (int, float)): return float(x)
    s = str(x or "").strip().replace(" ", "")
    if re.fullmatch(r"-?\d{1,3}(\.\d{3})+", s): s = s.replace(".", "")
    s = s.replace(",", ".")
    try: return float(s)
    except ValueError: return None


def _data_anh(p, toi_da=900):
    """Ảnh trên máy -> data URL (Remotion không đọc được đường dẫn ngoài thư mục public)."""
    if not p or not os.path.exists(str(p)): return ""
    try:
        from PIL import Image
        im = Image.open(p); im.thumbnail((toi_da, toi_da)); buf = io.BytesIO()
        if im.mode in ("RGBA", "LA", "P"): im.convert("RGBA").save(buf, "PNG"); mime = "png"
        else: im.convert("RGB").save(buf, "JPEG", quality=86); mime = "jpeg"
        return f"data:image/{mime};base64," + base64.b64encode(buf.getvalue()).decode()
    except Exception:
        return ""


def _icon3d(ten, co=360):
    if not ten: return ""
    return _data_anh(ten if os.path.exists(str(ten)) else os.path.join(_ICON, f"{ten}.png"), co)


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

    # --- lớp phủ ME gốc ---
    if mau == "tieu-de":  # ME01: tiêu đề lớn + nhãn hồng; một dòng -> ME02
        d1, d2 = g("dong1"), g("dong2")
        if not d2: return {"props": _p("ME02", items=[{"label": d1, "atMs": 300}]), "sfx": "vut"}
        return {"props": _p("ME01", title=d1, keyword=d2), "sfx": "vut-sau"}
    if mau == "chu-khoa-2-tang":  # ME02: dòng trắng rồi dòng hồng
        it = [x for x in ({"label": g("nho"), "atMs": 150}, {"label": g("lon"), "atMs": 650}) if x["label"]]
        return {"props": _p("ME02", items=it or [{"label": " ", "atMs": 150}]), "sfx": "vut"}

    # --- lớp phủ MX ---
    if mau == "tu-khoa":
        return {"props": _p("MX01", title=g("chu")), "sfx": "pop"}
    if mau == "the-icon":
        return {"props": _p("MX02", title=hai(g("dong1"), g("dong2")), icon=_icon3d(g("icon"), 300)), "sfx": "vut"}
    if mau == "dau-moc":
        try: tilt = max(-12, min(12, float(nd.get("xoay", -6))))
        except (TypeError, ValueError): tilt = -6
        return {"props": _p("MX03", title=g("chu"), tilt=tilt), "sfx": "dap"}
    if mau == "canh-bao":
        return {"props": _p("MX04", title=g("chu")), "sfx": "canh-bao"}
    if mau == "trich-dan":
        return {"props": _p("MX05", title=hai(g("dong1"), g("dong2"))), "sfx": "vut"}
    if mau == "bong-thoai":
        return {"props": _p("MX06", title=g("chu"), tail=g("duoi") or "phai"), "sfx": "pop"}
    if mau == "ten-chuc-danh":
        return {"props": _p("MX07", title=g("ten"), subtitle=g("chuc_danh")), "sfx": "click"}
    if mau == "mui-ten":
        h = g("huong") or "xuong"
        return {"props": _p("MX08", title=g("chu"), dir=h if h in ("xuong", "len", "trai", "phai") else "xuong"), "sfx": "vut"}
    if mau == "thong-bao":
        return {"props": _p("MX09", app=g("ung_dung") or "Tin nhắn", title=g("tieu_de"), subtitle=g("noi_dung")), "sfx": "ting"}
    if mau == "go-chu":
        return {"props": _p("MX10", title=g("chu")), "sfx": "go-phim"}
    if mau == "emoji-noi":
        return {"props": _p("MX11", icon=_icon3d(g("icon") or "sao", 420), title=g("chu")), "sfx": "lap-lanh"}
    if mau == "nut-cta":
        return {"props": _p("MX12", title=g("chu"), subtitle=g("phu")), "sfx": "ting"}
    if mau == "the-anh":
        return {"props": _p("MX13", image=_data_anh(nd.get("anh")), title=g("chu")), "sfx": "vut"}
    if mau == "chu-sau-nguoi":
        p = _p("MX14", title=hai(g("dong1"), g("dong2")))
        if ctx.get("tren_broll"): p["compact"] = True
        return {"props": p, "sfx": "dap-tram"}

    # --- cảnh bảng (toàn màn / bản phủ nhỏ) ---
    if mau == "checklist":
        return _bang("MX20", ctx, "click", title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "the-viec":
        return _bang("MX21", ctx, "click", title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "the-nhom":
        return _bang("MX22", ctx, "click", lead=g("nhan"), title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "so-do-nhanh":
        ic = g("icon")
        return _bang("MX23", ctx, "pop", title=g("tieu_de") or g("chu"), icon=_icon3d(ic, 300) if ic else "", items=_muc(nd.get("nhanh"), ctx))
    if mau == "dong-thoi-gian":
        ds = []
        for i, m in enumerate((nd.get("moc") or [])[:6]):
            it = {"label": _chu(m, "chu"), "value": (str(m.get("nhan") or "") if isinstance(m, dict) else "") or str(i + 1)}
            if isinstance(m, dict) and m.get("tu") is not None: it["atMs"] = ctx["ms"](m["tu"])
            ds.append(it)
        return _bang("MX24", ctx, "click", title=g("tieu_de"), items=ds)
    if mau == "buoc":
        return _bang("MX25", ctx, "vut", lead=g("so") or "1", title=g("tieu_de"), subtitle=g("phu"))
    if mau == "dem-so":
        v = _so(nd.get("den_so", nd.get("so")))
        if v is None:
            return _bang("MX27", ctx, "dap-tram", title=f"{g('den_so') or g('so')}{g('don_vi')}", subtitle=g("nhan"))
        return _bang("MX26", ctx, "tang", value=v, **{"from": _so(nd.get("tu_so")) or 0}, unit=g("don_vi"), title=g("nhan"))
    if mau == "so-lon-nhan":
        return _bang("MX27", ctx, "dap-tram", title=g("so"), subtitle=g("dong"))
    if mau == "so-sanh":
        tr, ph = nd.get("trai") or {}, nd.get("phai") or {}
        ben = lambda c: {"title": str(c.get("tieu_de", "")), "items": [_chu(x) for x in (c.get("muc") or [])][:5]}  # noqa: E731
        p = {"title": g("tieu_de"), "left": ben(tr), "right": ben(ph)}
        if nd.get("hien_tu") is not None: p["compareAtMs"] = max(400, ctx["ms"](nd["hien_tu"]))
        return _bang("MX28", ctx, "vut-sau", **p)
    if mau == "bieu-do-cot":
        it = []
        for c in (nd.get("cot") or [])[:6]:
            v = _so(c.get("gia_tri")) if isinstance(c, dict) else None
            it.append({"label": _chu(c, "nhan"), "value": v if v is not None else 0})
        return _bang("MX29", ctx, "tang", title=g("tieu_de"), unit=g("don_vi"), items=it)
    return None  # kiểu lạ ngoài 26 kiểu chung
