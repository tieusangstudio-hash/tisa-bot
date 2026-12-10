"""Khớp graphic chung của kế hoạch -> graphic gốc bộ Gold Explain (GE01–GE20 gốc + EX01–EX29 viết thêm, src/Tisa26.tsx).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
Đủ 26 kiểu, mỗi kiểu một hình riêng (không trả None). Giữ GE01 (tiêu đề trái), GE04 (nền vàng),
GE05 (khoanh ellipse), GE06 (gạch dưới); còn lại là mẫu EX cùng ngôn ngữ giảng giải (nét vẽ tay, icon tự vẽ).
Kiểu dạng bảng là cảnh toàn màn; ctx["tren_broll"] = True -> bản phủ nhỏ (compact, full=False).
Mốc từng mục (muc[].tu) -> atMs để mục hiện đúng lúc nói.
Âm bộ gốc: whoosh-soft -> vut, impact-soft -> dap-tram, click -> click, confirm-chime -> ting.
"""
import base64, io, os, re

_GOC = os.path.dirname(os.path.abspath(__file__))
_ICON = os.path.join(_GOC, "..", "..", "..", "assets", "icon")
# icon Noto của kế hoạch -> icon nét của bộ (primitives Icon)
ICON = {"viet": "pen", "so-tay": "pen", "video": "scissors", "camera": "scissors", "loa": "send", "chat": "send", "thu": "send",
        "robot": "robot", "chia-khoa": "key", "khoa": "key", "bieu-do": "chart", "tang": "chart", "tien": "chart",
        "dong-ho": "clock", "dong-ho-cat": "clock", "nguoi": "users", "nhom": "users", "kinh-lup": "search",
        "ten-lua": "rocket", "tay-chi": "click", "ok": "check", "x": "close", "may-tinh": "globe", "the": "briefcase",
        "muc-tieu": "search", "nao": "robot", "bong-den": "rocket", "lich": "clock", "anh": "pen"}


def _chu(m, khoa="chu"):
    if isinstance(m, str): return m
    return str(m.get(khoa) or m.get("chu") or m.get("nhan") or "") if isinstance(m, dict) else str(m or "")


def _muc(ds, ctx, khoa="chu", toi_da=6):
    ra = []
    for m in ds or []:
        it = {"label": _chu(m, khoa)}
        if not it["label"]: continue
        if isinstance(m, dict):
            if m.get("tu") is not None: it["atMs"] = ctx["ms"](m["tu"])
            if m.get("icon") in ICON: it["icon"] = ICON[m["icon"]]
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


def _p(tid, **k):
    return {"templateId": tid, "lead": "", "title": "", "subtitle": "", "keyword": "", **k}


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

    # --- lớp phủ GE gốc ---
    if mau == "tieu-de":  # GE01: tiêu đề trái, dòng 2 vàng
        return {"props": _p("GE01", title=hai(g("dong1"), g("dong2"))), "sfx": "vut"}
    if mau == "tu-khoa":  # GE04: cụm chữ nền vàng
        return {"props": _p("GE04", keyword=g("chu")), "sfx": "pop"}
    if mau == "dau-moc":  # GE05: vòng ellipse vàng khoanh từ khóa
        return {"props": _p("GE05", keyword=g("chu")), "sfx": "dap"}
    if mau == "chu-khoa-2-tang":  # GE06: dòng trắng + cụm vàng gạch dưới
        return {"props": _p("GE06", subtitle=g("nho"), keyword=g("lon")), "sfx": "vut"}

    # --- lớp phủ EX ---
    if mau == "trich-dan":
        return {"props": {"templateId": "EX01", "title": hai(g("dong1"), g("dong2"))}, "sfx": "vut"}
    if mau == "bong-thoai":
        return {"props": {"templateId": "EX02", "title": g("chu"), "tail": g("duoi") or "phai"}, "sfx": "pop"}
    if mau == "the-icon":
        ic = g("icon"); p = {"templateId": "EX03", "title": hai(g("dong1"), g("dong2"))}
        if ic in ICON: p["iconLine"] = ICON[ic]
        elif ic: p["icon"] = _icon3d(ic, 300)
        if not p.get("iconLine") and not p.get("icon"): p["iconLine"] = "check"
        return {"props": p, "sfx": "vut"}
    if mau == "canh-bao":
        return {"props": {"templateId": "EX04", "title": g("chu")}, "sfx": "canh-bao"}
    if mau == "go-chu":
        return {"props": {"templateId": "EX05", "title": g("chu")}, "sfx": "go-phim"}
    if mau == "emoji-noi":
        return {"props": {"templateId": "EX06", "icon": _icon3d(g("icon") or "sao", 420), "title": g("chu")}, "sfx": "lap-lanh"}
    if mau == "nut-cta":
        return {"props": {"templateId": "EX07", "title": g("chu"), "subtitle": g("phu")}, "sfx": "ting"}
    if mau == "mui-ten":
        h = g("huong") or "xuong"
        return {"props": {"templateId": "EX08", "title": g("chu"), "dir": h if h in ("xuong", "len", "trai", "phai") else "xuong"}, "sfx": "vut"}
    if mau == "thong-bao":
        return {"props": {"templateId": "EX09", "app": g("ung_dung") or "Tin nhắn", "title": g("tieu_de"), "subtitle": g("noi_dung")}, "sfx": "ting"}
    if mau == "the-anh":
        return {"props": {"templateId": "EX10", "image": _data_anh(nd.get("anh")), "title": g("chu")}, "sfx": "vut"}
    if mau == "chu-sau-nguoi":
        p = {"templateId": "EX11", "title": hai(g("dong1"), g("dong2"))}
        if ctx.get("tren_broll"): p["compact"] = True
        return {"props": p, "sfx": "dap-tram"}
    if mau == "ten-chuc-danh":
        return {"props": {"templateId": "EX12", "title": g("ten"), "subtitle": g("chuc_danh")}, "sfx": "click"}

    # --- cảnh bảng (toàn màn / bản phủ nhỏ) ---
    if mau == "checklist":
        return _bang("EX20", ctx, "click", title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "the-viec":
        return _bang("EX21", ctx, "click", title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "the-nhom":
        return _bang("EX22", ctx, "click", lead=g("nhan"), title=g("tieu_de"), items=_muc(nd.get("muc"), ctx))
    if mau == "so-do-nhanh":
        ic = g("icon")
        return _bang("EX23", ctx, "pop", title=g("tieu_de") or g("chu"), icon=_icon3d(ic, 300) if ic else "", items=_muc(nd.get("nhanh"), ctx))
    if mau == "dong-thoi-gian":
        ds = []
        for i, m in enumerate((nd.get("moc") or [])[:6]):
            it = {"label": _chu(m, "chu"), "value": (str(m.get("nhan") or "") if isinstance(m, dict) else "") or f"Bước {i + 1}"}
            if isinstance(m, dict) and m.get("tu") is not None: it["atMs"] = ctx["ms"](m["tu"])
            ds.append(it)
        return _bang("EX24", ctx, "click", title=g("tieu_de"), items=ds)
    if mau == "buoc":
        return _bang("EX25", ctx, "vut", lead=g("so"), title=g("tieu_de"), subtitle=g("phu"))
    if mau == "dem-so":
        v = _so(nd.get("den_so", nd.get("so")))
        if v is None:
            return _bang("EX27", ctx, "dap-tram", title=f"{g('den_so') or g('so')}{g('don_vi')}", subtitle=g("nhan"))
        return _bang("EX26", ctx, "tang", value=v, **{"from": _so(nd.get("tu_so")) or 0}, unit=g("don_vi"), title=g("nhan"))
    if mau == "so-lon-nhan":
        return _bang("EX27", ctx, "dap-tram", title=g("so"), subtitle=g("dong"))
    if mau == "so-sanh":  # vấn đề (đỏ) -> giải pháp (xanh) mở ra ở hien_tu
        tr, ph = nd.get("trai") or {}, nd.get("phai") or {}
        ben = lambda c: {"title": str(c.get("tieu_de", "")), "items": [_chu(x) for x in (c.get("muc") or [])][:5]}  # noqa: E731
        p = {"title": g("tieu_de"), "left": ben(tr), "right": ben(ph)}
        if nd.get("hien_tu") is not None: p["compareAtMs"] = max(400, ctx["ms"](nd["hien_tu"]))
        return _bang("EX28", ctx, "vut-sau", **p)
    if mau == "bieu-do-cot":
        it = []
        for c in (nd.get("cot") or [])[:6]:
            v = _so(c.get("gia_tri")) if isinstance(c, dict) else None
            it.append({"label": _chu(c, "nhan"), "value": v if v is not None else 0})
        return _bang("EX29", ctx, "tang", title=g("tieu_de"), unit=g("don_vi"), items=it)
    return None  # kiểu lạ ngoài 26 kiểu chung
