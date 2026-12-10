"""Khớp graphic chung của kế hoạch -> graphic gốc bộ Gold System (GS01–GS24 gốc + GX01–GX29 viết thêm, src/Tisa26.tsx).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
Đủ 26 kiểu, mỗi kiểu một hình riêng (không trả None). Kiểu dạng bảng là cảnh toàn màn (full);
ctx["tren_broll"] = True (đang chiếu cảnh quay màn hình) -> trả bản phủ nhỏ (compact, full=False).
Ảnh (the-anh) và icon 3D (emoji-noi) đưa vào props dạng data URL để bộ tự vẽ trong khung riêng.
Âm theo bộ gốc: whoosh-soft -> vut, click -> click, confirm-chime -> ting,
impact-soft (CTA) -> dap-tram, reverse-swipe -> vut-sau.
"""
import base64, io, os, re

_GOC = os.path.dirname(os.path.abspath(__file__))
_ICON = os.path.join(_GOC, "..", "..", "..", "assets", "icon")
# icon Noto của kế hoạch -> icon nét của bộ (public/icons)
_NET = {"viet": "pen", "so-tay": "pen", "video": "scissors", "camera": "scissors", "robot": "robot", "chat": "send", "loa": "send",
        "thu": "send", "bieu-do": "chart", "tien": "chart", "dong-ho": "clock", "dong-ho-cat": "clock", "nguoi": "users", "nhom": "users",
        "kinh-lup": "search", "ten-lua": "rocket", "tay-chi": "click", "ok": "check", "x": "close", "may-tinh": "globe", "the": "briefcase",
        "chia-khoa": "key", "khoa": "key", "muc-tieu": "search", "nao": "robot"}


def _chu(m, khoa="chu"):
    if isinstance(m, str): return m
    return str(m.get(khoa) or m.get("chu") or m.get("nhan") or "") if isinstance(m, dict) else str(m or "")


def _muc(ds, ctx, khoa="chu", toi_da=6):
    ra = []
    for m in ds or []:
        it = {"label": _chu(m, khoa)}
        if isinstance(m, dict) and m.get("tu") is not None: it["atMs"] = ctx["ms"](m["tu"])
        if it["label"]: ra.append(it)
    return ra[:toi_da]


def _hai_dong(s, toi_da=22):
    """Câu dài -> 2 dòng cân nhau để chữ Anton không bị thu quá nhỏ."""
    s = str(s or "").strip()
    if len(s) <= toi_da or "\n" in s: return s
    tu = s.split(); tot, lech = None, 10 ** 9
    for i in range(1, len(tu)):
        a, b = " ".join(tu[:i]), " ".join(tu[i:])
        if abs(len(a) - len(b)) < lech: tot, lech = (a, b), abs(len(a) - len(b))
    return "\n".join(tot) if tot else s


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


def _bang(tid, ctx, sfx, **props):
    """Kiểu dạng bảng: toàn màn; đang chiếu cảnh quay màn hình -> bản phủ nhỏ trong suốt."""
    props["templateId"] = tid
    if ctx.get("tren_broll"):
        props["compact"] = True; return {"props": props, "full": False, "sfx": sfx}
    return {"props": props, "full": True, "sfx": sfx}


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):  # gọi thẳng mẫu gốc: noi_dung chính là props của bộ
        p = dict(nd); full = bool(p.pop("full", False)); p["templateId"] = mau[4:]
        return {"props": p, "full": full, "sfx": "vut"}
    g = lambda k: str(nd.get(k) if nd.get(k) is not None else "").strip()  # noqa: E731
    hai = lambda a, b: "\n".join(x for x in (a, b) if x)  # noqa: E731

    # ----- lớp phủ (giữ GS04/GS05 gốc, còn lại mẫu GX riêng) -----
    if mau == "tieu-de":  # GX13: căn trái, thanh vàng dọc, dòng trượt khỏi mặt nạ
        return {"props": {"templateId": "GX13", "title": hai(g("dong1"), g("dong2"))}, "sfx": "vut"}
    if mau == "chu-khoa-2-tang":  # GS04: dòng trắng + cụm trọng tâm vàng
        return {"props": {"templateId": "GS04", "subtitle": g("nho"), "keyword": _hai_dong(g("lon"))}, "sfx": "vut"}
    if mau == "tu-khoa":  # GS05: chữ đen trên dải vàng
        return {"props": {"templateId": "GS05", "keyword": g("chu")}, "sfx": "pop"}
    if mau == "ten-chuc-danh":  # GX14: tấm than lật cạnh trái + dải kem chức danh
        return {"props": {"templateId": "GX14", "title": g("ten"), "subtitle": g("chuc_danh")}, "sfx": "click"}
    if mau == "dau-moc":  # GX12: con dấu khung vàng đôi
        try: xoay = float(nd.get("xoay", -6))
        except (TypeError, ValueError): xoay = -6
        return {"props": {"templateId": "GX12", "title": g("chu"), "tilt": max(-12, min(12, xoay))}, "sfx": "dap"}
    if mau == "trich-dan":
        return {"props": {"templateId": "GX01", "title": hai(g("dong1"), g("dong2"))}, "sfx": "vut"}
    if mau == "bong-thoai":
        return {"props": {"templateId": "GX02", "title": g("chu"), "tail": g("duoi") or "phai"}, "sfx": "pop"}
    if mau == "the-icon":
        ic = g("icon")
        p = {"templateId": "GX03", "title": hai(g("dong1"), g("dong2"))}
        if ic in _NET: p["iconLine"] = _NET[ic]
        elif ic: p["icon"] = _icon3d(ic, 300)
        if not p.get("iconLine") and not p.get("icon"): p["iconLine"] = "check"
        return {"props": p, "sfx": "vut"}
    if mau == "canh-bao":
        return {"props": {"templateId": "GX04", "title": g("chu")}, "sfx": "canh-bao"}
    if mau == "go-chu":
        return {"props": {"templateId": "GX05", "title": g("chu")}, "sfx": "go-phim"}
    if mau == "emoji-noi":
        return {"props": {"templateId": "GX06", "icon": _icon3d(g("icon") or "sao", 420), "title": g("chu")}, "sfx": "lap-lanh"}
    if mau == "nut-cta":
        return {"props": {"templateId": "GX07", "title": g("chu"), "subtitle": g("phu")}, "sfx": "dap-tram"}
    if mau == "mui-ten":
        h = g("huong") or "xuong"
        return {"props": {"templateId": "GX08", "title": g("chu"), "dir": h if h in ("xuong", "len", "trai", "phai") else "xuong"}, "sfx": "vut"}
    if mau == "thong-bao":
        return {"props": {"templateId": "GX09", "app": g("ung_dung") or "Tin nhắn", "title": g("tieu_de"), "subtitle": g("noi_dung")}, "sfx": "ting"}
    if mau == "the-anh":
        return {"props": {"templateId": "GX10", "image": _data_anh(nd.get("anh")), "title": g("chu")}, "sfx": "vut"}
    if mau == "chu-sau-nguoi":  # chữ khổng lồ sau người; trên cảnh quay màn hình thì thu nhỏ
        p = {"templateId": "GX11", "title": hai(g("dong1"), g("dong2"))}
        if ctx.get("tren_broll"): p["compact"] = True
        return {"props": p, "sfx": "dap-tram"}

    # ----- cảnh bảng -----
    if mau == "buoc":
        return _bang("GX25", ctx, "vut", lead=g("so"), title=g("tieu_de"), subtitle=g("phu"))
    if mau == "checklist":
        return _bang("GX20", ctx, "click", title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "the-viec":
        return _bang("GX21", ctx, "click", title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "the-nhom":
        return _bang("GX22", ctx, "click", lead=g("nhan"), title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "so-do-nhanh":
        ic = g("icon")
        return _bang("GX23", ctx, "pop", title=g("tieu_de") or g("chu"), icon=_icon3d(ic, 300) if ic else "", items=_muc(nd.get("nhanh"), ctx))
    if mau == "dong-thoi-gian":
        ds = []
        for i, m in enumerate((nd.get("moc") or [])[:6]):
            it = {"label": _chu(m, "chu"), "value": (str(m.get("nhan") or "") if isinstance(m, dict) else "") or str(i + 1)}
            if isinstance(m, dict) and m.get("tu") is not None: it["atMs"] = ctx["ms"](m["tu"])
            ds.append(it)
        return _bang("GX24", ctx, "click", title=g("tieu_de"), items=ds)
    if mau == "dem-so":
        v = _so(nd.get("den_so", nd.get("so")))
        if v is None:  # không phải số -> chữ số lớn đứng yên
            return _bang("GX27", ctx, "dap-tram", title=f"{g('den_so') or g('so')}{g('don_vi')}", subtitle=g("nhan"))
        return _bang("GX26", ctx, "tang", value=v, **{"from": _so(nd.get("tu_so")) or 0}, unit=g("don_vi"), title=g("nhan"))
    if mau == "so-lon-nhan":
        return _bang("GX27", ctx, "dap-tram", title=g("so"), subtitle=g("dong"))
    if mau == "so-sanh":
        tr, ph = nd.get("trai") or {}, nd.get("phai") or {}
        ben = lambda c: {"title": str(c.get("tieu_de", "")), "items": [_chu(x) for x in (c.get("muc") or [])][:5]}  # noqa: E731
        p = {"title": g("tieu_de"), "left": ben(tr), "right": ben(ph)}
        if nd.get("hien_tu") is not None: p["compareAtMs"] = max(400, ctx["ms"](nd["hien_tu"]))
        return _bang("GX28", ctx, "vut-sau", **p)
    if mau == "bieu-do-cot":
        it = []
        for c in (nd.get("cot") or [])[:6]:
            v = _so(c.get("gia_tri")) if isinstance(c, dict) else None
            it.append({"label": _chu(c, "nhan"), "value": v if v is not None else 0})
        return _bang("GX29", ctx, "tang", title=g("tieu_de"), unit=g("don_vi"), items=it)
    return None  # kiểu lạ ngoài 26 kiểu chung
