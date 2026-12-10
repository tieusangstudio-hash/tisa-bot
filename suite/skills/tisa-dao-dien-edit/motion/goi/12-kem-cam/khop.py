"""Khớp graphic chung của kế hoạch -> bộ Kem Cam (12, kem–cam tinh tế, serif Lora).

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho} | None
Cả 26 kiểu do bộ tự vẽ bằng src/TisaKC.tsx (props: k = kiểu, d = nội dung chuẩn hóa), mỗi kiểu một hình riêng theo ngôn ngữ
thẻ trắng bo 32 + serif Lora + nhấn cam, chuyển động chậm: đẩy từ sâu, bản lề trên, mở màn, lật 3D, mờ → nét.
  lớp phủ: tieu-de (thẻ biên tập mở màn), tu-khoa (khối cam), dau-moc (dấu sáp lượn sóng), the-icon (đĩa trên mép thẻ),
  trich-dan (vạch cam trái), ten-chuc-danh, mui-ten (nét đứt + chấm chạy), canh-bao (dải cam "!"), bong-thoai (bóng suy nghĩ),
  thong-bao (avatar + số đếm), go-chu (ô nhập + nút →), emoji-noi (vòng elip sáng), nut-cta, the-anh (ảnh in), chu-sau-nguoi (serif khổng lồ),
  chu-khoa-2-tang (dải cam quét);
  dạng bảng: the-viec (lưới thẻ số vòng màu), checklist (tờ giấy ô tròn), so-do-nhanh (nét đứt chấm chạy), the-nhom (thẻ xếp viền màu),
  dem-so (vòng mảnh), so-sanh (TRƯỚC/SAU rõ ràng + núm trượt), bieu-do-cot (thanh ngang), dong-thoi-gian (thước + đầu phát),
  buoc (chữ số serif trong vòng + thước vạch), so-lon-nhan (vòng elip vàng).
ctx["tren_broll"] = True: mọi kiểu trả bản phủ gọn trong suốt (full False).
Mẫu gốc M01–M18 vẫn gọi được qua "goc:Mxx".
"""
import base64, io, os

ASSETS = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))), "assets")
BANG = {"the-viec", "checklist", "so-do-nhanh", "the-nhom", "dem-so", "so-sanh", "bieu-do-cot", "dong-thoi-gian", "buoc", "so-lon-nhan"}
SFX = {"tieu-de": "vut-sau", "tu-khoa": "pop", "dau-moc": "dap", "the-icon": "ting", "trich-dan": "vut", "ten-chuc-danh": "vut",
       "mui-ten": "vut", "canh-bao": "canh-bao", "bong-thoai": "pop", "thong-bao": "ting", "go-chu": "go-phim", "emoji-noi": "lap-lanh",
       "nut-cta": "ting", "the-anh": "chup", "chu-sau-nguoi": "vut-sau", "chu-khoa-2-tang": "vut", "the-viec": "pop",
       "checklist": "click", "so-do-nhanh": "vut", "the-nhom": "giay", "dem-so": "tang", "so-sanh": "vut", "bieu-do-cot": "tang",
       "dong-thoi-gian": "click", "buoc": "vut-sau", "so-lon-nhan": "dap-tram"}


# ---------- chuẩn hóa nội dung (giống nhau ở mọi kiểu) ----------
def _t(m):
    if m is None: return ""
    if isinstance(m, (str, int, float)): return str(m).strip()
    return str(m.get("chu") or m.get("nhan") or m.get("tieu_de") or "").strip()


def _giay(x, ctx):
    try: return round(ctx["ms"](float(x)) / 1000, 3)
    except (TypeError, ValueError, KeyError): return None


def _so(x):
    try: return float(str(x).replace(",", ".").replace(" ", ""))
    except (TypeError, ValueError): return None


def _anh(ten, canh=900):
    """Ảnh (đường dẫn hoặc tên icon trong assets/icon) -> data URI để Remotion vẽ được; không có thì ""."""
    if not ten: return ""
    s = str(ten)
    if s.startswith(("http://", "https://", "data:")): return s
    p = s if os.path.exists(s) else os.path.join(ASSETS, "icon", f"{s}.png")
    if not os.path.exists(p): return ""
    try:
        from PIL import Image
        im = Image.open(p); im.thumbnail((canh, canh))
        png = im.mode in ("RGBA", "LA", "P")
        b = io.BytesIO(); (im.convert("RGBA").save(b, "PNG") if png else im.convert("RGB").save(b, "JPEG", quality=86))
        return ("data:image/png;base64," if png else "data:image/jpeg;base64,") + base64.b64encode(b.getvalue()).decode()
    except Exception:
        return ""


def _ds(ds, ctx, toi_da=6):
    ra = []
    for m in (ds or [])[:toi_da]:
        t = _t(m)
        if not t: continue
        it = {"t": t}
        if isinstance(m, dict):
            if m.get("tu") is not None: it["at"] = _giay(m["tu"], ctx)
            if m.get("icon"): it["icon"] = str(m["icon"])
            if m.get("gach_tu") is not None: it["gach"] = _giay(m["gach_tu"], ctx)
            if m.get("nhan") and m.get("chu"): it["nhan"] = str(m["nhan"]); it["t"] = str(m["chu"])
        ra.append(it)
    return ra


def chuan(mau, nd, ctx):
    """Nội dung chung -> dict gọn cho TSX; None nếu thiếu hẳn chữ."""
    g = lambda k: str(nd.get(k) or "").strip()
    if mau == "tieu-de":
        d = {"l1": g("dong1"), "l2": g("dong2"), "kieu": g("kieu")}; return d if d["l1"] or d["l2"] else None
    if mau == "tu-khoa": return {"chu": g("chu"), "icon": g("icon")} if g("chu") else None
    if mau == "dau-moc": return {"chu": g("chu"), "xoay": _so(nd.get("xoay")) if _so(nd.get("xoay")) is not None else -7} if g("chu") else None
    if mau == "the-icon":
        d = {"icon": g("icon"), "l1": g("dong1"), "l2": g("dong2")}
        if not d["l2"]: d["l2"], d["l1"] = d["l1"], ""
        return d if d["l2"] else None
    if mau == "trich-dan":
        d = {"l1": g("dong1") or g("chu"), "l2": g("dong2"), "tac_gia": g("tac_gia")}; return d if d["l1"] or d["l2"] else None
    if mau == "ten-chuc-danh": return {"ten": g("ten"), "cd": g("chuc_danh")} if g("ten") or g("chuc_danh") else None
    if mau == "mui-ten": return {"chu": g("chu"), "huong": g("huong") or "xuong"}
    if mau in ("canh-bao", "go-chu"): return {"chu": g("chu")} if g("chu") else None
    if mau == "bong-thoai": return {"chu": g("chu"), "duoi": g("duoi") or "phai"} if g("chu") else None
    if mau == "thong-bao":
        d = {"ung_dung": g("ung_dung"), "tieu_de": g("tieu_de"), "noi_dung": g("noi_dung"), "icon": g("icon")}
        return d if d["tieu_de"] or d["noi_dung"] else None
    if mau == "emoji-noi": return {"img": _anh(g("icon") or "sao", 360), "icon": g("icon"), "co": _so(nd.get("co")) or 260}
    if mau == "nut-cta": return {"chu": g("chu"), "phu": g("phu")} if g("chu") else None
    if mau == "the-anh": return {"img": _anh(g("anh")), "chu": g("chu")}
    if mau == "chu-sau-nguoi":
        d = {"l1": g("dong1") or g("chu"), "l2": g("dong2")}; return d if d["l1"] else None
    if mau == "chu-khoa-2-tang":
        d = {"nho": g("nho"), "lon": g("lon")}
        if not d["lon"]: d["lon"], d["nho"] = d["nho"], ""
        return d if d["lon"] else None
    if mau == "the-viec":
        it = _ds(nd.get("muc"), ctx); return {"items": it, "cot": int(_so(nd.get("cot")) or 0), "title": g("tieu_de")} if it else None
    if mau == "checklist":
        it = _ds(nd.get("muc"), ctx, 7)
        return {"items": it, "title": g("tieu_de"), "title2": g("tieu_de_sau"), "doi_at": _giay(nd.get("doi_tu"), ctx) if nd.get("doi_tu") is not None else None} if it else None
    if mau == "so-do-nhanh":
        it = _ds(nd.get("nhanh"), ctx)
        return {"items": it, "chu": g("chu") or g("tieu_de"), "icon": g("icon"), "ve_at": _giay(nd.get("ve_tu"), ctx) if nd.get("ve_tu") is not None else None} if it else None
    if mau == "the-nhom":
        it = _ds(nd.get("muc"), ctx)
        return {"items": it, "nhan": g("nhan"), "title": g("tieu_de") or g("nhan"), "icon": g("icon")} if it or g("tieu_de") else None
    if mau == "dem-so":
        to = _so(nd.get("den_so", nd.get("so")))
        if to is None: return None
        fr = _so(nd.get("tu_so")) or 0.0; s = str(nd.get("den_so", nd.get("so")))
        dec = len(s.replace(",", ".").split(".")[1]) if "." in s.replace(",", ".") else 0
        return {"from": fr, "to": to, "unit": g("don_vi"), "label": g("nhan") or g("dong"), "dec": min(dec, 2)}
    if mau == "so-sanh":
        def ben(x):
            x = x or {}; return {"tieu_de": _t(x.get("tieu_de")) if isinstance(x, dict) else "", "muc": [_t(m) for m in (x.get("muc") or [])[:5] if _t(m)] if isinstance(x, dict) else []}
        L, R = ben(nd.get("trai")), ben(nd.get("phai"))
        if not (L["tieu_de"] or R["tieu_de"] or L["muc"] or R["muc"]): return None
        L["tieu_de"] = L["tieu_de"] or "TRƯỚC"; R["tieu_de"] = R["tieu_de"] or "SAU"
        return {"trai": L, "phai": R, "title": g("tieu_de"), "hien_at": _giay(nd.get("hien_tu"), ctx) if nd.get("hien_tu") is not None else 1.0}
    if mau == "bieu-do-cot":
        bars = [{"label": _t(c.get("nhan")), "v": max(0.0, _so(c.get("gia_tri")) or 0.0)} for c in (nd.get("cot") or [])[:6] if isinstance(c, dict) and _so(c.get("gia_tri")) is not None]
        return {"bars": bars, "unit": g("don_vi"), "title": g("tieu_de"), "chay_at": _giay(nd.get("chay_tu"), ctx) if nd.get("chay_tu") is not None else None} if bars else None
    if mau == "dong-thoi-gian":
        it = []
        for m in (nd.get("moc") or [])[:6]:
            if not isinstance(m, dict): m = {"chu": _t(m)}
            t = str(m.get("chu") or "").strip() or str(m.get("nhan") or "").strip()
            if not t: continue
            x = {"t": t, "nhan": str(m.get("nhan") or "").strip() if m.get("chu") else ""}
            if m.get("tu") is not None: x["at"] = _giay(m["tu"], ctx)
            it.append(x)
        return {"items": it, "title": g("tieu_de")} if it else None
    if mau == "buoc":
        if not g("tieu_de") and not g("phu"): return None
        return {"so": str(nd.get("so") or 1), "title": g("tieu_de") or g("phu"), "phu": g("phu") if g("tieu_de") else "", "tong": g("tong")}
    if mau == "so-lon-nhan": return {"so": g("so"), "dong": g("dong")} if g("so") or g("dong") else None
    return None


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):
        p = dict(nd); full = bool(p.pop("full", False)); p["templateId"] = mau[4:]
        return {"props": p, "full": full}
    if mau not in SFX: return None
    d = chuan(mau, nd, ctx)
    if d is None: return None
    full = mau in BANG and not ctx.get("tren_broll")
    return {"props": {"templateId": f"KCT-{mau}", "k": mau, "d": d, "gon": bool(ctx.get("tren_broll"))}, "full": full, "sfx": SFX[mau]}
