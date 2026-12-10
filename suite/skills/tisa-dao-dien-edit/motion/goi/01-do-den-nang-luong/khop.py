"""Khớp graphic chung của kế hoạch -> 26 mẫu gốc bộ "Đỏ Đen Năng Lượng" (phong cách 01).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho}
- 16 kiểu lớp phủ: full=False, nền trong suốt, lõi tự đặt chỗ/né mặt.
- 10 kiểu dạng bảng: full=True (cảnh graphic thay người nói); đang chiếu cảnh quay màn hình (ctx["tren_broll"])
  thì vẽ bản gọn trong khung nhỏ (compact) và full=False.
Nội dung dài: mẫu tự thu chữ / xuống dòng (đo chữ thật trong trình duyệt), không trả None.
"""
import base64, io, os

THU = os.path.dirname(os.path.abspath(__file__))
ICON = os.path.join(THU, "public", "icon")

# kiểu chung -> (mẫu gốc, sfx)
PHU = {
    "tieu-de": ("slash-title", "chem"), "tu-khoa": ("strike-word", "vut"), "dau-moc": ("impact-stamp", "dap"),
    "the-icon": ("icon-blade", "vut-sau"), "trich-dan": ("quote-slab", "dap-tram"), "ten-chuc-danh": ("name-strike", "vut"),
    "mui-ten": ("chevron-arrow", "click"), "canh-bao": ("hazard-tape", "canh-bao"), "bong-thoai": ("shout-bubble", "pop"),
    "thong-bao": ("alert-panel", "glitch"), "go-chu": ("type-bar", "go-phim"), "emoji-noi": ("icon-burst", "pop"),
    "nut-cta": ("cta-blade", "click"), "the-anh": ("frame-cut", "chup"), "chu-khoa-2-tang": ("stack-punch", "dap"),
    "chu-sau-nguoi": ("giant-type", "dap-tram"),
}
BANG = {
    "the-viec": ("task-tiles", "vut"), "checklist": ("check-rail", "click"), "so-do-nhanh": ("bolt-branch", "cong-nghe"),
    "the-nhom": ("stair-team", "vut-sau"), "dem-so": ("count-slam", "dap-tram"), "so-sanh": ("versus-split", "chem"),
    "bieu-do-cot": ("slash-bars", "tang"), "dong-thoi-gian": ("track-run", "vut"), "buoc": ("step-giant", "chem"),
    "so-lon-nhan": ("mega-slash", "dap-tram"),
}


def _s(x):
    return str(x if x is not None else "").strip()


def _so(x):
    try: return float(str(x).replace(",", ".").strip())
    except (TypeError, ValueError): return None


def _icon(ten):
    ten = _s(ten)
    return ten if ten and os.path.exists(os.path.join(ICON, ten + ".png")) else ""


def _muc(ds, ctx):
    """danh sách mục -> (chữ, mốc ms hoặc None) — bỏ mục rỗng, tối đa 6."""
    ra, at = [], []
    for m in ds or []:
        chu = _s(m.get("chu") or m.get("nhan")) if isinstance(m, dict) else _s(m)
        if not chu: continue
        ra.append(chu)
        tu = m.get("tu") if isinstance(m, dict) else None
        at.append(ctx["ms"](tu) if tu is not None and ctx.get("ms") else None)
    return ra[:6], at[:6]


def _anh(duong):
    """Ảnh trên đĩa -> data URL nhỏ gọn (trình duyệt vẽ không đọc được file cục bộ)."""
    duong = _s(duong)
    if not duong or not os.path.exists(duong): return ""
    try:
        from PIL import Image
        im = Image.open(duong).convert("RGB"); im.thumbnail((1400, 1400))
        b = io.BytesIO(); im.save(b, "JPEG", quality=86)
        return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
    except Exception:
        if os.path.getsize(duong) > 4_000_000: return ""
        loai = "png" if duong.lower().endswith(".png") else "jpeg"
        return f"data:image/{loai};base64," + base64.b64encode(open(duong, "rb").read()).decode()


def _props(mau, nd, ctx):
    g = lambda k, d="": nd.get(k, d)
    if mau == "tieu-de": return {"d1": _s(g("dong1")), "d2": _s(g("dong2"))}
    if mau == "chu-sau-nguoi": return {"d1": _s(g("dong1")), "d2": _s(g("dong2"))}
    if mau in ("the-icon",): return {"d1": _s(g("dong1")), "d2": _s(g("dong2")), "icon": _icon(g("icon"))}
    if mau == "trich-dan": return {"d1": _s(g("dong1")), "d2": _s(g("dong2"))}
    if mau == "tu-khoa": return {"chu": _s(g("chu"))}
    if mau == "dau-moc": return {"chu": _s(g("chu")), "xoay": _so(g("xoay", -7)) or -7}
    if mau == "ten-chuc-danh": return {"ten": _s(g("ten")), "chuc_danh": _s(g("chuc_danh"))}
    if mau == "mui-ten": return {"chu": _s(g("chu")), "huong": _s(g("huong")) or "xuong"}
    if mau == "canh-bao": return {"chu": _s(g("chu"))}
    if mau == "bong-thoai": return {"chu": _s(g("chu")), "duoi": _s(g("duoi")) or "phai"}
    if mau == "thong-bao": return {"ung_dung": _s(g("ung_dung")), "tieu_de": _s(g("tieu_de")), "noi_dung": _s(g("noi_dung"))}
    if mau == "go-chu": return {"chu": _s(g("chu"))}
    if mau == "emoji-noi": return {"icon": _icon(g("icon")), "co": _so(g("co", 260)) or 260}
    if mau == "nut-cta": return {"chu": _s(g("chu")), "phu": _s(g("phu"))}
    if mau == "the-anh": return {"anh": _anh(g("anh")), "chu": _s(g("chu"))}
    if mau == "chu-khoa-2-tang": return {"nho": _s(g("nho")), "lon": _s(g("lon"))}
    if mau in ("the-viec", "the-nhom", "checklist"):
        it, at = _muc(g("muc"), ctx)
        p = {"items": it, "at": at}
        if mau == "the-viec": p["cot"] = int(_so(g("cot", 0)) or 0)
        if mau == "the-nhom": p.update(nhan=_s(g("nhan")), tieu_de=_s(g("tieu_de")))
        if mau == "checklist":
            p.update(tieu_de=_s(g("tieu_de")), tieu_de_sau=_s(g("tieu_de_sau")))
            if g("doi_tu", None) is not None and ctx.get("ms"): p["doiMs"] = ctx["ms"](g("doi_tu"))
        return p
    if mau == "so-do-nhanh":
        it, at = _muc(g("nhanh"), ctx)
        return {"items": it, "at": at, "icon": _icon(g("icon"))}
    if mau == "dem-so":
        return {"tu": _so(g("tu_so", 0)) or 0, "den": _so(g("den_so", g("so"))) or 0, "don_vi": _s(g("don_vi")), "nhan": _s(g("nhan"))}
    if mau == "so-sanh":
        tr, ph = g("trai") or {}, g("phai") or {}
        p = {"trai": {"tieu_de": _s(tr.get("tieu_de")), "muc": _muc(tr.get("muc"), ctx)[0]},
             "phai": {"tieu_de": _s(ph.get("tieu_de")), "muc": _muc(ph.get("muc"), ctx)[0]}}
        if g("hien_tu", None) is not None and ctx.get("ms"): p["hienMs"] = ctx["ms"](g("hien_tu"))
        return p
    if mau == "bieu-do-cot":
        cot = [{"nhan": _s(c.get("nhan")), "gia_tri": _so(c.get("gia_tri")) or 0} for c in (g("cot") or []) if isinstance(c, dict)]
        return {"tieu_de": _s(g("tieu_de")), "don_vi": _s(g("don_vi")), "cot": cot[:6]}
    if mau == "dong-thoi-gian":
        moc = [m for m in (g("moc") or []) if isinstance(m, dict) and (_s(m.get("chu")) or _s(m.get("nhan")))][:6]
        at = [ctx["ms"](m["tu"]) if m.get("tu") is not None and ctx.get("ms") else None for m in moc]
        return {"moc": [{"nhan": _s(m.get("nhan")), "chu": _s(m.get("chu"))} for m in moc], "at": at}
    if mau == "buoc": return {"so": _s(g("so", 1)), "tieu_de": _s(g("tieu_de")), "phu": _s(g("phu"))}
    if mau == "so-lon-nhan": return {"so": _s(g("so")), "dong": _s(g("dong"))}
    return None


def _rong(mau, p):
    """Không có gì để vẽ -> None (lõi tự vẽ)."""
    if mau in ("the-viec", "the-nhom", "checklist", "so-do-nhanh"): return not p["items"]
    if mau == "so-sanh": return not (p["trai"]["tieu_de"] or p["trai"]["muc"]) or not (p["phai"]["tieu_de"] or p["phai"]["muc"])
    if mau == "bieu-do-cot": return not p["cot"]
    if mau == "dong-thoi-gian": return not p["moc"]
    if mau == "the-anh": return False
    if mau == "emoji-noi": return False
    return not any(isinstance(v, str) and v for v in p.values())


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):  # gọi thẳng mẫu gốc: nội dung chính là props của bộ
        p = dict(nd); full = bool(p.pop("full", False)); p["templateId"] = mau[4:]
        return {"props": p, "full": full, "sfx": "vut"}
    if mau not in PHU and mau not in BANG: return None
    p = _props(mau, nd, ctx)
    if p is None or _rong(mau, p): return None
    broll = bool(ctx.get("tren_broll"))
    if mau in PHU:
        tid, sfx = PHU[mau]
        p["templateId"] = tid
        if broll: p["compact"] = True; p["zoom"] = 0.88  # đang chiếu màn hình: gọn hơn
        return {"props": p, "full": False, "sfx": sfx}
    tid, sfx = BANG[mau]
    p["templateId"] = tid
    if broll:
        p["compact"] = True
        p["zoom"] = 0.82
        return {"props": p, "full": False, "sfx": sfx}
    return {"props": p, "full": True, "sfx": sfx}
