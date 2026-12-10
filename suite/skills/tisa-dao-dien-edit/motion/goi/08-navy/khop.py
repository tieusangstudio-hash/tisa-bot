"""Khớp graphic chung của kế hoạch -> graphic gốc bộ TISA Navy Motion.

doi(mau, nd, ctx) -> {"props": {...}, "full": bool, "sfx": nhóm kho} | None
Cả 26 kiểu chung do bộ tự vẽ bằng src/Bo26.tsx (props: kieu + nd đã chuẩn hóa), mỗi kiểu một hình riêng
theo ngôn ngữ navy: kính xanh đậm, viền teal, góc HUD, số serif vàng, chuyển động có chiều sâu 3D.
- Lớp phủ (tieu-de, tu-khoa, ...): full False, nền trong suốt; lõi tự đặt chỗ, né mặt.
- Kiểu dạng bảng (the-viec, checklist, ...): cảnh toàn màn; khi ctx["tren_broll"] -> bản tấm kính gọn, full False.
Chữ dài: Bo26 tự co chữ / xuống dòng. Mẫu gốc M01–M18 vẫn gọi thẳng được bằng "goc:Mxx".
"""
import base64, io, os

PHU = {"tieu-de": "vut", "chu-khoa-2-tang": "vut", "trich-dan": "vut-sau", "tu-khoa": "cong-nghe", "the-icon": "lap-lanh",
       "dau-moc": "dap", "canh-bao": "canh-bao", "ten-chuc-danh": "click", "mui-ten": "pop", "bong-thoai": "pop",
       "thong-bao": "ting", "go-chu": "click", "emoji-noi": "vui", "nut-cta": "thanh-cong", "the-anh": "chup",
       "chu-sau-nguoi": "dap-tram"}
BANG = {"the-viec": "click", "checklist": "click", "the-nhom": "cong-nghe", "dong-thoi-gian": "vut", "buoc": "vut-sau",
        "so-do-nhanh": "cong-nghe", "dem-so": "tang", "so-sanh": "vut", "bieu-do-cot": "tang", "so-lon-nhan": "dap-tram"}
TOI_DA = 8  # quá 8 mục thì lấy 8 mục đầu (chữ tự co)


def _s(x):
    return str(x if x is not None else "").strip()


def _so(x):
    try: return float(str(x).replace(",", "."))
    except (TypeError, ValueError): return None


def _giay(ctx, tu):
    """mốc 'tu' (giây trên video) -> giây tính từ lúc graphic hiện."""
    if tu is None: return None
    try: return round(ctx["ms"](float(tu)) / 1000, 3)
    except Exception: return None


def _ds(ds, ctx, them=()):
    ra = []
    for m in (ds or [])[:TOI_DA]:
        if isinstance(m, str): m = {"chu": m}
        if not isinstance(m, dict): continue
        chu = _s(m.get("chu") or m.get("tieu_de") or m.get("nhan"))
        if not chu: continue
        x = {"chu": chu}
        g = _giay(ctx, m.get("tu"))
        if g is not None: x["tu"] = min(g, max(.2, ctx.get("giay", 3) - .9))
        for k in them:
            if m.get(k) not in (None, ""): x[k] = m[k]
        ra.append(x)
    return ra


def _anh(p):
    """ảnh minh họa -> data URL nhỏ gọn (Remotion không đọc được đường dẫn máy)."""
    if not p or not os.path.exists(str(p)): return ""
    try:
        from PIL import Image
        im = Image.open(p).convert("RGB"); im.thumbnail((1400, 1400))
        b = io.BytesIO(); im.save(b, "JPEG", quality=86)
        return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()
    except Exception:
        return ""


def _nd(mau, nd, ctx):
    """chuẩn hóa nội dung từng kiểu; trả None nếu thiếu chữ chính."""
    g = lambda k: _s(nd.get(k))  # noqa: E731
    if mau in ("tieu-de", "trich-dan"):
        d1, d2 = g("dong1"), g("dong2")
        if not d2 and mau == "tieu-de": d1, d2 = "", d1
        return {"dong1": d1, "dong2": d2} if (d1 or d2) else None
    if mau == "chu-khoa-2-tang":
        nho, lon = g("nho"), g("lon")
        if not lon: nho, lon = "", nho
        return {"nho": nho, "lon": lon} if lon else None
    if mau == "chu-sau-nguoi":
        d1, d2 = g("dong1"), g("dong2")
        return {"dong1": d1 or d2, "dong2": d2 if d1 else ""} if (d1 or d2) else None
    if mau == "the-icon":
        d1, d2 = g("dong1"), g("dong2")
        if not d2: d1, d2 = "", d1
        return {"dong1": d1, "dong2": d2, "icon": g("icon")} if d2 else None
    if mau in ("tu-khoa", "dau-moc", "canh-bao", "go-chu"):
        if not g("chu"): return None
        r = {"chu": g("chu"), "icon": g("icon")}
        if mau == "dau-moc": r["xoay"] = max(-12, min(12, _so(nd.get("xoay")) if _so(nd.get("xoay")) is not None else -6))
        return r
    if mau == "ten-chuc-danh":
        return {"ten": g("ten"), "chuc_danh": g("chuc_danh")} if g("ten") else None
    if mau == "mui-ten":
        h = g("huong") if g("huong") in ("xuong", "len", "trai", "phai") else "xuong"
        return {"chu": g("chu") or "XEM Ở ĐÂY", "huong": h}
    if mau == "bong-thoai":
        return {"chu": g("chu"), "duoi": "trai" if g("duoi") == "trai" else "phai"} if g("chu") else None
    if mau == "thong-bao":
        if not (g("tieu_de") or g("noi_dung")): return None
        return {"ung_dung": g("ung_dung") or "Tin nhắn", "tieu_de": g("tieu_de"), "noi_dung": g("noi_dung")}
    if mau == "emoji-noi":
        return {"icon": g("icon") or "sao", "co": _so(nd.get("co")) or 260}
    if mau == "nut-cta":
        return {"chu": g("chu"), "phu": g("phu")} if g("chu") else None
    if mau == "the-anh":
        return {"anh": _anh(nd.get("anh")), "chu": g("chu")}
    # ----- dạng bảng -----
    if mau in ("the-viec", "checklist", "the-nhom"):
        ds = _ds(nd.get("muc"), ctx)
        if not ds: return None
        r = {"muc": ds, "tieu_de": g("tieu_de"), "nhan": g("nhan"), "icon": g("icon")}
        if mau == "the-viec" and _so(nd.get("cot")): r["cot"] = int(_so(nd.get("cot")))
        if mau == "checklist" and g("tieu_de_sau") and nd.get("doi_tu") is not None:
            r["tieu_de_sau"] = g("tieu_de_sau").lstrip("✓✔ ").strip(); r["doi_tu"] = _giay(ctx, nd.get("doi_tu"))
        r["tieu_de"] = r["tieu_de"].lstrip("✓✔ ").strip()
        return r
    if mau == "dong-thoi-gian":
        ds = _ds(nd.get("moc"), ctx, ("nhan",))
        for m in ds:  # mốc chỉ có nhãn: nhãn thành chữ chính
            if m.get("nhan") and _s(m["nhan"]) == m["chu"]: m["nhan"] = ""
        return {"moc": ds, "tieu_de": g("tieu_de")} if ds else None
    if mau == "so-do-nhanh":
        ds = _ds(nd.get("nhanh"), ctx)
        return {"nhanh": ds, "icon": g("icon")} if ds else None
    if mau == "buoc":
        if not (g("tieu_de") or g("phu")): return None
        return {"so": g("so") or "1", "tieu_de": g("tieu_de") or g("phu"), "phu": g("phu") if g("tieu_de") else ""}
    if mau == "dem-so":
        z = _so(nd.get("den_so", nd.get("so")))
        if z is None: return None
        a = _so(nd.get("tu_so")) or 0
        le = nd.get("le")
        if le is None: le = 0 if float(z).is_integer() else min(2, len(str(nd.get("den_so")).replace(",", ".").split(".")[-1]))
        return {"tu_so": a, "den_so": z, "le": int(le), "don_vi": g("don_vi"), "tien_to": g("tien_to"), "nhan": g("nhan")}
    if mau == "so-sanh":
        def ben(x):
            x = x or {}
            return {"tieu_de": _s(x.get("tieu_de")), "muc": [_s(m.get("chu") if isinstance(m, dict) else m) for m in (x.get("muc") or [])[:6] if _s(m.get("chu") if isinstance(m, dict) else m)]}
        tr, ph = ben(nd.get("trai")), ben(nd.get("phai"))
        if not (tr["tieu_de"] or tr["muc"]) or not (ph["tieu_de"] or ph["muc"]): return None
        h = _giay(ctx, nd.get("hien_tu")); h = .9 if h is None else max(.3, min(h, ctx.get("giay", 3) - 1))
        return {"trai": tr, "phai": ph, "hien_tu": h}
    if mau == "bieu-do-cot":
        cot = [{"nhan": _s(c.get("nhan")), "gia_tri": _so(c.get("gia_tri")) or 0} for c in (nd.get("cot") or [])[:6] if isinstance(c, dict)]
        if not cot: return None
        r = {"cot": cot, "tieu_de": g("tieu_de"), "don_vi": g("don_vi")}
        if nd.get("chay_tu") is not None: r["chay_tu"] = _giay(ctx, nd.get("chay_tu"))
        return r
    if mau == "so-lon-nhan":
        return {"so": g("so"), "dong": g("dong")} if g("so") else None
    return None


def doi(mau, nd, ctx):
    nd = nd or {}
    if mau.startswith("goc:"):  # gọi thẳng mẫu gốc M01–M18: noi_dung chính là props của bộ
        p = dict(nd); full = bool(p.pop("full", False)); p["templateId"] = mau[4:]
        if not full: p.setdefault("hostMode", True)
        return {"props": p, "full": full}
    if mau not in PHU and mau not in BANG: return None
    x = _nd(mau, nd, ctx)
    if x is None: return None
    broll = bool(ctx.get("tren_broll"))
    full = mau in BANG and not broll
    props = {"templateId": "NV-" + mau, "kieu": mau, "nd": x, "full": full, "phu": broll}
    return {"props": props, "full": full, "sfx": PHU.get(mau) or BANG.get(mau)}
