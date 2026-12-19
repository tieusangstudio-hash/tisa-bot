#!/usr/bin/env python3
"""Ảnh minh họa từ mạng KHÔNG CẦN KHÓA: Openverse (ảnh giấy phép mở, lọc "dùng thương mại được") rồi Wikimedia Commons.
Dùng làm B-roll ảnh (dung.py tự zoom chậm ảnh tĩnh). Video B-roll từ mạng thì dùng broll_mang.py (cần khóa Pexels/Pixabay miễn phí).

  python anh_mang.py --tu-khoa "vietnamese woman using smartphone" --huong doc --so 8 --ra DU_AN/anh-mang
  python anh_mang.py --tu-khoa "ho chi minh city street" --tu-khoa "saigon coffee shop" --huong ngang --ra DU_AN/anh-mang
  python anh_mang.py --ra DU_AN/anh-mang --loai 2,5 --ly-do "người Tây"      # sau khi xem xem-nhanh.jpg

Ra: DU_AN/anh-mang/01-openverse-xxxx.jpg …, anh-mang.json (nguồn, tác giả, giấy phép, link gốc), xem-nhanh.jpg (lưới có số).
AI PHẢI MỞ xem-nhanh.jpg: loại ảnh người Tây, phố nước ngoài, chữ tiếng Anh to, có logo/hình mờ, lệch tone, rồi mới dùng.
Ảnh CC BY / BY-SA phải ghi nguồn: dòng "ghi_nguon" trong anh-mang.json, chép vào cuối mô tả bài đăng.
Từ khóa: viết tiếng Anh. Cảnh có người thì thêm "vietnamese"/"vietnam"/"asian" (script tự thêm nếu thiếu, trừ khi --khong-them-chau-a).
"""
import argparse, io, json, os, re, sys, urllib.parse, urllib.request

from PIL import Image, ImageDraw, ImageOps

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import PhongCach, font  # noqa: E402

UA = {"User-Agent": "TISA-dao-dien/1.0 (video editing assistant)"}
OK_LIC = {"cc0", "pdm", "by", "by-sa"}


def lay(url, t=40):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t) as r: return r.read()


def openverse(q, huong, n):
    ar = {"doc": "tall", "ngang": "wide"}.get(huong, "")
    u = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode(
        {"q": q, "license_type": "commercial", "page_size": min(40, n * 3), "mature": "false", **({"aspect_ratio": ar} if ar else {})})
    try:
        d = json.loads(lay(u))
    except Exception as e:  # noqa: BLE001
        print("! Openverse:", str(e)[:120]); return []
    ra = []
    for x in d.get("results", []):
        if (x.get("license") or "").lower() not in OK_LIC: continue
        if max(x.get("width") or 0, x.get("height") or 0) < 800: continue
        ra.append({"nguon": "openverse", "ma": x["id"][:8], "url": x["url"], "tieu_de": x.get("title"), "tac_gia": x.get("creator"),
                   "giay_phep": f"CC {x['license'].upper()} {x.get('license_version') or ''}".strip().replace("CC CC0", "CC0").replace("CC PDM", "Public Domain"),
                   "link_goc": x.get("foreign_landing_url"), "rong": x.get("width"), "cao": x.get("height")})
    return ra


def commons(q, n):
    u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(
        {"action": "query", "generator": "search", "gsrsearch": f"filetype:bitmap {q}", "gsrnamespace": 6, "gsrlimit": min(40, n * 3),
         "prop": "imageinfo", "iiprop": "url|extmetadata|size", "iiurlwidth": 1800, "format": "json"})
    try:
        d = json.loads(lay(u))
    except Exception as e:  # noqa: BLE001
        print("! Commons:", str(e)[:120]); return []
    ra = []
    for p in (d.get("query") or {}).get("pages", {}).values():
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata") or {}
        lic = (md.get("LicenseShortName", {}).get("value") or "").strip()
        if not re.search(r"CC0|Public domain|CC BY(-SA)? \d", lic, re.I) or re.search(r"\bNC\b|ND", lic): continue
        if max(ii.get("width") or 0, ii.get("height") or 0) < 900: continue
        tg = re.sub(r"<[^>]+>", "", md.get("Artist", {}).get("value") or "").strip()
        ra.append({"nguon": "commons", "ma": str(p.get("pageid")), "url": ii.get("thumburl") or ii.get("url"), "tieu_de": p.get("title"),
                   "tac_gia": tg[:80], "giay_phep": lic, "link_goc": ii.get("descriptionurl"), "rong": ii.get("width"), "cao": ii.get("height")})
    return ra


def tim(a):
    os.makedirs(a.ra, exist_ok=True); jp = os.path.join(a.ra, "anh-mang.json")
    cu = json.load(open(jp, encoding="utf-8")) if os.path.exists(jp) else []
    da = {x["url"] for x in cu}
    for q in a.tu_khoa:
        q0 = q
        if not a.khong_them_chau_a and not re.search(r"vietnam|asian|saigon|hanoi|ho chi minh", q, re.I): q += " vietnam"
        ds = openverse(q, a.huong, a.so)
        if len(ds) < a.so: ds += commons(q, a.so)
        if len(ds) < a.so and q != q0:  # thêm "vietnam" mà ít kết quả: tìm lại từ khóa gốc (nhớ loại ảnh người Tây khi xem)
            ds += openverse(q0, a.huong, a.so) + commons(q0, a.so)
        moi = 0
        for x in ds:
            if moi >= a.so or x["url"] in da: continue
            try:
                im = Image.open(io.BytesIO(lay(x["url"], 60))).convert("RGB")
            except Exception:  # noqa: BLE001
                continue
            im = ImageOps.exif_transpose(im); im.thumbnail((2000, 2000)); stt = len(cu) + 1
            ten = f"{stt:02d}-{x['nguon']}-{x['ma']}.jpg"; im.save(os.path.join(a.ra, ten), quality=92)
            x.update(tep=ten, tu_khoa=q, so=stt, kho=f"{im.width}x{im.height}",
                     ghi_nguon=None if re.search(r"CC0|Public", x["giay_phep"], re.I) else f"Ảnh: {x['tac_gia'] or 'không rõ'} · {x['giay_phep']} · {x['link_goc']}")
            cu.append(x); da.add(x["url"]); moi += 1
        print(f"'{q}': lấy {moi} ảnh")
    json.dump(cu, open(jp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    luoi(a.ra, cu)


def luoi(thu, ds):
    ds = [x for x in ds if not x.get("loai")]
    if not ds: print("Chưa có ảnh nào."); return
    pc = PhongCach(); cot = 4; w, h = 300, 300; hang = (len(ds) + cot - 1) // cot
    o = Image.new("RGB", (cot * w, hang * h), "black"); d = ImageDraw.Draw(o)
    for i, x in enumerate(ds):
        im = Image.open(os.path.join(thu, x["tep"])).convert("RGB"); im.thumbnail((w, h))
        o.paste(im, ((i % cot) * w + (w - im.width) // 2, (i // cot) * h + (h - im.height) // 2))
        d.rectangle(((i % cot) * w, (i // cot) * h, (i % cot) * w + 56, (i // cot) * h + 34), fill=(0, 0, 0))
        d.text(((i % cot) * w + 6, (i // cot) * h + 4), str(x["so"]), font=font(pc, "dam", 26), fill=(255, 220, 0))
    o.save(os.path.join(thu, "xem-nhanh.jpg"), quality=85)
    print("Xem nhanh:", os.path.join(thu, "xem-nhanh.jpg"), f"({len(ds)} ảnh). Ghi nguồn:", os.path.join(thu, "anh-mang.json"))


def loai(a):
    jp = os.path.join(a.ra, "anh-mang.json"); ds = json.load(open(jp, encoding="utf-8"))
    bo = {int(v) for v in a.loai.split(",") if v.strip()}
    for x in ds:
        if x["so"] in bo:
            x["loai"] = a.ly_do or "không hợp"
            if os.path.exists(os.path.join(a.ra, x["tep"])): os.remove(os.path.join(a.ra, x["tep"]))
    json.dump(ds, open(jp, "w", encoding="utf-8"), ensure_ascii=False, indent=1); luoi(a.ra, ds)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--tu-khoa", action="append", default=[]); ap.add_argument("--huong", default="", choices=["", "doc", "ngang"])
    ap.add_argument("--so", type=int, default=6); ap.add_argument("--ra", required=True)
    ap.add_argument("--khong-them-chau-a", action="store_true"); ap.add_argument("--loai", default=""); ap.add_argument("--ly-do", default="")
    a = ap.parse_args()
    loai(a) if a.loai else tim(a)
