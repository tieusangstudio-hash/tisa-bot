#!/usr/bin/env python3
"""B-roll từ mạng: tìm và tải video ngắn MIỄN PHÍ BẢN QUYỀN (dùng thương mại được) từ Pexels và Pixabay.

Ra:
  - các clip tải về trong thư mục --ra (tên 01-pexels-12345.mp4 …)
  - broll-mang.json: nguồn, tác giả, link gốc, giấy phép, độ dài, khổ của từng clip
  - xem-nhanh.jpg: khung GIỮA của mỗi clip ghép thành lưới, có số thứ tự.
    AI PHẢI MỞ ẢNH NÀY RA XEM và loại cảnh người Âu Mỹ, phố Tây, chữ tiếng Anh, lệch tone trước khi dùng.

Từ khóa: AI tự dịch ý câu đang nói sang tiếng Anh (vd "người mua nhà xem giấy tờ" -> "home buyer reviewing documents").
Script tự thêm "vietnamese" / "asian" (thiếu kết quả thì thêm "vietnam"), không lấy cảnh Tây cho đủ số.
Cảnh không có người (màn hình, tiền, biểu đồ) thì thêm --khong-them-chau-a.

Khóa miễn phí qua biến môi trường PEXELS_API_KEY, PIXABAY_API_KEY (có một khóa là chạy được nguồn đó).
Không có khóa: dùng --chi-goi-y để in link tìm tay.

Cách dùng:
  python broll_mang.py --tu-khoa "woman shopping online phone" --huong doc --toi-thieu 4 --so 6 --ra DU_AN/broll-mang
  python broll_mang.py --tu-khoa "coffee shop owner" --tu-khoa "barista latte art" --huong ngang --ra DU_AN/broll-mang
  python broll_mang.py --tu-khoa "counting money closeup" --khong-them-chau-a --ra DU_AN/broll-mang
  python broll_mang.py --ra DU_AN/broll-mang --loai 2,5 --ly-do "người Tây"     # sau khi xem xem-nhanh.jpg
  python broll_mang.py --tu-khoa "family dinner" --chi-goi-y                      # không cần khóa, chỉ in link

Chỉ dùng thư viện có sẵn của Python + ffmpeg (trích khung) + Pillow (ghép lưới). Thiếu Pillow thì bỏ qua ảnh lưới.
Không ghi khóa ra file hay màn hình.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

THU_MUC = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(THU_MUC)
UA = "TISA-Dao-Dien-Video/1.0 (+broll)"

GIAY_PHEP = {
    "pexels": ("Giấy phép Pexels: miễn phí, dùng thương mại được, không bắt buộc ghi nguồn. Không bán lại nguyên clip, "
               "không làm người trong clip trông như đang quảng cáo cho sản phẩm.", "https://www.pexels.com/license/"),
    "pixabay": ("Giấy phép nội dung Pixabay: miễn phí, dùng thương mại được, không bắt buộc ghi nguồn. Không bán lại nguyên clip, "
                "không dùng người/nhãn hiệu nhận ra được theo cách gây hiểu lầm.", "https://pixabay.com/service/license-summary/"),
}
LAY_KHOA = {
    "pexels": ("PEXELS_API_KEY", "vào https://www.pexels.com/api/ → bấm đăng ký (miễn phí) → trang 'Your API Key' → bấm Copy"),
    "pixabay": ("PIXABAY_API_KEY", "đăng ký/đăng nhập https://pixabay.com → mở https://pixabay.com/api/docs/ → khóa hiện sẵn ở mục 'key' (màu xanh)"),
}
TU_CHAU_A = ("vietnam", "vietnamese", "saigon", "hanoi", "asian", "asia", "thai", "thailand", "indonesia", "malaysia",
             "philippin", "filipino", "chinese", "china", "korean", "japanese", "japan", "taiwan", "singapore", "cambodia")
DUOI_VIDEO = (".mp4", ".mov", ".webm", ".m4v")


# ---------------------------------------------------------------- tiện ích
class DinhDang(argparse.RawDescriptionHelpFormatter):
    def add_usage(self, usage, actions, groups, prefix=None):
        return super().add_usage(usage, actions, groups, prefix or "Cách gọi: ")


_FF = []


def tim_ffmpeg():
    """Lấy ffmpeg qua lõi (chung.ffmpeg); lõi không nạp được thì tự tìm."""
    if _FF:
        return _FF[0]
    _FF.append(_tim_ffmpeg())
    return _FF[0]


def _tim_ffmpeg():
    try:
        sys.path.insert(0, THU_MUC)
        import chung  # noqa
        return chung.ffmpeg()
    except BaseException:
        pass
    for u in (os.environ.get("FFMPEG_BIN"), shutil.which("ffmpeg"), os.path.expanduser("~/tisa_work/bin/ffmpeg")):
        if u and os.path.exists(u):
            return u
    try:
        import imageio_ffmpeg  # noqa
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def goi_json(url, headers=None, ten="", timeout=30):
    """GET trả JSON. Lỗi thì báo bằng lời dễ hiểu, KHÔNG in url (Pixabay để khóa trong url)."""
    h = {"User-Agent": UA, "Accept": "application/json"}
    h.update(headers or {})
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        try:
            noi = e.read().decode("utf-8", "replace")[:300].lower()
        except Exception:
            noi = ""
        if e.code in (401, 403) or (e.code == 400 and "key" in noi):
            raise RuntimeError("%s: khóa không đúng hoặc bị khóa. Lấy lại khóa rồi đặt lại biến môi trường." % ten)
        if e.code == 429:
            raise RuntimeError("%s: hết lượt tìm trong giờ này. Chờ khoảng 1 giờ rồi chạy lại." % ten)
        raise RuntimeError("%s báo lỗi %s." % (ten, e.code))
    except urllib.error.URLError:
        raise RuntimeError("%s: không kết nối được mạng." % ten)
    except ValueError:
        raise RuntimeError("%s trả dữ liệu lạ." % ten)


def tai_tep(url, dich, gioi_han_mb=250):
    tam = dich + ".dang-tai"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    n = 0
    with urllib.request.urlopen(req, timeout=120) as r, open(tam, "wb") as f:
        while True:
            khuc = r.read(1 << 20)
            if not khuc:
                break
            n += len(khuc)
            if n > gioi_han_mb * (1 << 20):
                f.close()
                os.remove(tam)
                raise RuntimeError("clip quá lớn (> %d MB)" % gioi_han_mb)
            f.write(khuc)
    os.replace(tam, dich)
    return dich


def khung_giua(video, anh_ra, giay=None, rong=480):
    """Trích 1 khung (mặc định ở giữa clip) ra ảnh JPG. Trả đường dẫn hoặc None."""
    ff = tim_ffmpeg()
    if not ff:
        return None
    if giay is None:
        err = subprocess.run([ff, "-hide_banner", "-i", video], capture_output=True, text=True).stderr
        m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
        dai = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 0
        giay = dai / 2 if dai else 0
    os.makedirs(os.path.dirname(os.path.abspath(anh_ra)), exist_ok=True)
    r = subprocess.run([ff, "-v", "error", "-y", "-ss", "%.2f" % giay, "-i", video, "-frames:v", "1",
                        "-vf", "scale=%d:-2" % rong, "-q:v", "3", anh_ra], capture_output=True, text=True)
    return anh_ra if r.returncode == 0 and os.path.exists(anh_ra) else None


def _font(co):
    try:
        from PIL import ImageFont
    except Exception:
        return None
    for ten in ("BeVietnamPro-Bold.ttf", "Montserrat-Bold.ttf"):
        p = os.path.join(SKILL, "assets", "fonts", ten)
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, co)
            except Exception:
                pass
    try:
        return ImageFont.load_default()
    except Exception:
        return None


def ghep_luoi(muc, anh_ra, huong="doc", tieu_de=""):
    """muc = [{"so", "anh", "nhan"}]. Ghép lưới có số to ở góc để AI/người dùng gọi tên từng ô."""
    try:
        from PIL import Image, ImageDraw
    except Exception:
        print("! Thiếu Pillow nên không ghép được ảnh lưới; mở từng ảnh trong thư mục xem/.")
        return None
    muc = [m for m in muc if m.get("anh") and os.path.exists(m["anh"])]
    if not muc:
        return None
    cw, ch = {"doc": (300, 533), "ngang": (480, 270)}.get(huong, (400, 400))
    cot = min(4 if huong != "ngang" else 3, len(muc))
    hang = (len(muc) + cot - 1) // cot
    le, dau = 10, (56 if tieu_de else 10)
    W, H = cot * (cw + le) + le, dau + hang * (ch + 44 + le)
    nen = Image.new("RGB", (W, H), (18, 20, 26))
    v = ImageDraw.Draw(nen)
    f_to, f_nho = _font(34), _font(17)
    if tieu_de:
        v.text((le + 4, 14), tieu_de[:110], fill=(255, 210, 90), font=_font(22))
    for i, m in enumerate(muc):
        x = le + (i % cot) * (cw + le)
        y = dau + (i // cot) * (ch + 44 + le)
        try:
            im = Image.open(m["anh"]).convert("RGB")
        except Exception:
            continue
        s = min(cw / im.width, ch / im.height)
        im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))))
        nen.paste((0, 0, 0), (x, y, x + cw, y + ch))
        nen.paste(im, (x + (cw - im.width) // 2, y + (ch - im.height) // 2))
        v.rectangle((x, y, x + 58, y + 50), fill=(255, 176, 0))
        v.text((x + 10, y + 5), str(m["so"]), fill=(0, 0, 0), font=f_to)
        v.text((x + 4, y + ch + 10), str(m.get("nhan", ""))[:44], fill=(225, 228, 235), font=f_nho)
    os.makedirs(os.path.dirname(os.path.abspath(anh_ra)), exist_ok=True)
    nen.save(anh_ra, quality=88)
    return anh_ra


# ---------------------------------------------------------------- tìm kiếm
def la_chau_a(chu):
    chu = (chu or "").lower()
    return any(t in chu for t in TU_CHAU_A)


def truy_van(tu_khoa, them_chau_a):
    if not them_chau_a or la_chau_a(tu_khoa):
        return [tu_khoa]
    return [tu_khoa + " vietnamese", tu_khoa + " asian"]


def chon_tep(ds, huong, rong_dich=1080):
    """Chọn bản tải gần Full HD nhất (cạnh ngắn >= 720, không quá 4K cho nhẹ)."""
    tot = [d for d in ds if d.get("link") and d.get("w") and d.get("h")]
    if not tot:
        return None
    def diem(d):
        ngan = min(d["w"], d["h"])
        return (0 if ngan >= 720 else 1, abs(ngan - rong_dich))
    return sorted(tot, key=diem)[0]


def tim_pexels(khoa, q, huong, so_trang):
    p = {"query": q, "per_page": so_trang, "size": "medium"}
    if huong in ("doc", "ngang"):
        p["orientation"] = "portrait" if huong == "doc" else "landscape"
    d = goi_json("https://api.pexels.com/videos/search?" + urllib.parse.urlencode(p), {"Authorization": khoa}, "Pexels")
    ra = []
    for v in d.get("videos") or []:
        tep = [{"link": f.get("link"), "w": f.get("width") or 0, "h": f.get("height") or 0}
               for f in (v.get("video_files") or []) if str(f.get("file_type", "")).startswith("video/")]
        chon = chon_tep(tep, huong)
        if not chon:
            continue
        slug = str(v.get("url") or "")
        user = v.get("user") or {}
        ra.append({"nguon": "pexels", "id": str(v.get("id")), "link": slug, "mo_ta": slug.rstrip("/").split("/")[-1].replace("-", " "),
                   "tac_gia": user.get("name") or "", "link_tac_gia": user.get("url") or "",
                   "dai": float(v.get("duration") or 0), "rong": chon["w"], "cao": chon["h"], "tai": chon["link"],
                   "anh_nho": v.get("image") or ""})
    return ra


def tim_pixabay(khoa, q, huong, so_trang):
    p = {"key": khoa, "q": q[:100], "per_page": max(3, min(200, so_trang)), "safesearch": "true", "video_type": "film"}
    d = goi_json("https://pixabay.com/api/videos/?" + urllib.parse.urlencode(p), None, "Pixabay")
    ra = []
    for v in d.get("hits") or []:
        vs = v.get("videos") or {}
        tep = [{"link": (vs.get(k) or {}).get("url"), "w": (vs.get(k) or {}).get("width") or 0,
                "h": (vs.get(k) or {}).get("height") or 0, "anh": (vs.get(k) or {}).get("thumbnail") or ""}
               for k in ("large", "medium", "small", "tiny")]
        chon = chon_tep(tep, huong)
        if not chon:
            continue
        ra.append({"nguon": "pixabay", "id": str(v.get("id")), "link": v.get("pageURL") or "", "mo_ta": v.get("tags") or "",
                   "tac_gia": v.get("user") or "", "link_tac_gia": "https://pixabay.com/users/%s-%s/" % (v.get("user") or "", v.get("user_id") or ""),
                   "dai": float(v.get("duration") or 0), "rong": chon["w"], "cao": chon["h"], "tai": chon["link"],
                   "anh_nho": chon.get("anh") or ""})
    return ra


def dung_huong(c, huong):
    if huong == "doc":
        return c["cao"] > c["rong"]
    if huong == "ngang":
        return c["rong"] > c["cao"]
    return True


# ---------------------------------------------------------------- các việc
def in_goi_y(tu_khoa, huong, them_chau_a):
    print("LINK TÌM TAY (miễn phí bản quyền, dùng thương mại được). Mở link, chọn clip có người Việt/châu Á, đúng tone, rồi tải về:")
    for kw in tu_khoa:
        for q in truy_van(kw, them_chau_a):
            o = {"doc": "?orientation=portrait", "ngang": "?orientation=landscape"}.get(huong, "")
            print("\n• %s" % q)
            print("  Pexels : https://www.pexels.com/search/videos/%s/%s" % (urllib.parse.quote(q), o))
            print("  Pixabay: https://pixabay.com/videos/search/%s/" % urllib.parse.quote(q))
    print("\nTải xong: bỏ clip vào thư mục dự án (vd DU_AN/broll/) rồi khai trong ke-hoach.json mục \"broll\".")


def bao_thieu_khoa(nguon):
    print("CHƯA CÓ KHÓA để tìm B-roll trên mạng. Khóa miễn phí, lấy trong 2 phút:")
    for n in nguon:
        bien, cach = LAY_KHOA[n]
        print("  • %s: %s" % (n.capitalize(), cach))
    print("\nDán khóa vào máy (thay chữ DAN_KHOA_VAO_DAY):")
    for n in nguon:
        bien = LAY_KHOA[n][0]
        print("  Mac/Linux : echo 'export %s=\"DAN_KHOA_VAO_DAY\"' >> ~/.zshrc && source ~/.zshrc" % bien)
        print("  Windows   : setx %s \"DAN_KHOA_VAO_DAY\"   (rồi mở lại cửa sổ dòng lệnh)" % bien)
    print("\nChưa có khóa thì chạy thêm --chi-goi-y để nhận link tìm tay.")


def viec_tim(a):
    nguon = [n.strip().lower() for n in a.nguon.split(",") if n.strip().lower() in GIAY_PHEP]
    if not nguon:
        raise SystemExit("--nguon chỉ nhận: pexels, pixabay")
    khoa = {n: (os.environ.get(LAY_KHOA[n][0]) or "").strip() for n in nguon}
    co_khoa = [n for n in nguon if khoa[n]]
    if not co_khoa:
        bao_thieu_khoa(nguon)
        sys.exit(2)
    if not a.ra:
        raise SystemExit("Thiếu --ra (thư mục lưu clip), vd --ra DU_AN/broll-mang")
    ra = os.path.abspath(os.path.expanduser(a.ra))
    os.makedirs(os.path.join(ra, "xem"), exist_ok=True)
    them = not a.khong_them_chau_a
    so_trang = max(15, min(80, a.so * 4))
    cu = doc_ds(ra)  # chạy thêm vào cùng thư mục: giữ danh sách cũ, không tải trùng, đánh số tiếp
    bat_dau = max([x["so"] for x in (cu or {}).get("ung_vien", [])] + [0])
    ung, loi = [], []
    da_co = {(x["nguon"], x["id"]) for x in (cu or {}).get("ung_vien", [])}

    def gom(q):
        for n in co_khoa:
            try:
                kq = (tim_pexels if n == "pexels" else tim_pixabay)(khoa[n], q, a.huong, so_trang)
            except RuntimeError as e:
                loi.append(str(e))
                continue
            for c in kq:
                k = (c["nguon"], c["id"])
                if k in da_co or not dung_huong(c, a.huong) or c["dai"] < a.toi_thieu or (a.toi_da and c["dai"] > a.toi_da):
                    continue
                da_co.add(k)
                c["truy_van"] = q
                ung.append(c)

    tv_da_chay = []
    for kw in a.tu_khoa:
        for q in truy_van(kw, them):
            gom(q)
            tv_da_chay.append(q)
        if them and not la_chau_a(kw) and len(ung) < a.so:
            gom(kw + " vietnam")
            tv_da_chay.append(kw + " vietnam")
    for x in sorted(set(loi)):
        print("! " + x)
    if not ung:
        print("Không tìm được clip hợp (đúng hướng, đủ dài, có người châu Á). Thử từ khóa khác, hoặc dùng graphic thay B-roll.")
        print("Không lấy cảnh Tây cho đủ số (luật B-roll người Việt/châu Á).")
        sys.exit(1)

    # ưu tiên clip có chữ Việt Nam/châu Á trong mô tả, rồi độ dài gần 6-12 giây, xen kẽ hai nguồn
    def diem(c):
        return (0 if la_chau_a(c["mo_ta"]) else 1, 0 if 5 <= c["dai"] <= 15 else 1)
    ung.sort(key=diem)
    chon = ung[:a.so]

    ds = []
    for i, c in enumerate(chon, bat_dau + 1):
        ten = "%02d-%s-%s.mp4" % (i, c["nguon"], re.sub(r"[^A-Za-z0-9]", "", c["id"])[:20])
        dich = os.path.join(ra, ten)
        anh = os.path.join(ra, "xem", "%02d.jpg" % i)
        trang_thai = "cho-xem"
        try:
            if not os.path.exists(dich):
                print("Tải %d/%d: %s %s (%.0f giây, %dx%d)…" % (i - bat_dau, len(chon), c["nguon"], c["id"], c["dai"], c["rong"], c["cao"]))
                tai_tep(c["tai"], dich)
            if not khung_giua(dich, anh) and c.get("anh_nho"):
                tai_tep(c["anh_nho"], anh, 10)
        except Exception as e:  # noqa
            print("! Bỏ clip %s %s: %s" % (c["nguon"], c["id"], str(e)[:120]))
            trang_thai = "loi-tai"
        gp = GIAY_PHEP[c["nguon"]]
        ds.append({"so": i, "trang_thai": trang_thai, "tep": ten if trang_thai != "loi-tai" else None,
                   "anh_xem": os.path.relpath(anh, ra) if os.path.exists(anh) else None,
                   "nguon": c["nguon"], "id": c["id"], "link": c["link"], "mo_ta": c["mo_ta"],
                   "tac_gia": c["tac_gia"], "link_tac_gia": c["link_tac_gia"], "giay_phep": gp[0], "link_giay_phep": gp[1],
                   "dai": c["dai"], "rong": c["rong"], "cao": c["cao"], "truy_van": c["truy_van"],
                   "goi_y_chau_a": la_chau_a(c["mo_ta"])})

    if cu:
        ds = cu["ung_vien"] + ds
        tv_da_chay = cu.get("truy_van", []) + tv_da_chay
    du_lieu = {"tao_luc": time.strftime("%Y-%m-%d %H:%M"), "huong": a.huong, "truy_van": tv_da_chay,
               "luu_y": "Mở xem-nhanh.jpg, loại cảnh người Âu Mỹ / bối cảnh nước ngoài / chữ tiếng Anh / lệch tone bằng --loai. "
                        "Ghi nguồn và link từng clip vào bản đề xuất (Phần C).",
               "ung_vien": ds}
    ghi_ds(ra, du_lieu)
    luoi = ve_lai_luoi(ra, du_lieu)
    in_tom_tat(ra, du_lieu, luoi)


def doc_ds(ra):
    p = os.path.join(ra, "broll-mang.json")
    if not os.path.exists(p):
        return None
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def ghi_ds(ra, d):
    with open(os.path.join(ra, "broll-mang.json"), "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=1)


def ve_lai_luoi(ra, d):
    con = [x for x in d["ung_vien"] if x["trang_thai"] == "cho-xem" and x.get("anh_xem")]
    muc = [{"so": x["so"], "anh": os.path.join(ra, x["anh_xem"]),
            "nhan": "%s · %.0fs · %s" % (x["nguon"], x["dai"], "mô tả có châu Á" if x["goi_y_chau_a"] else "cần xem kỹ")} for x in con]
    p = os.path.join(ra, "xem-nhanh.jpg")
    if not muc:
        if os.path.exists(p):
            os.remove(p)
        return None
    return ghep_luoi(muc, p, d.get("huong", "doc"), "B-roll mạng: loại cảnh Tây, lệch tone bằng --loai <số>")


def in_tom_tat(ra, d, luoi):
    con = [x for x in d["ung_vien"] if x["trang_thai"] == "cho-xem"]
    print("\nXONG: %d clip đang chờ xem · thư mục %s" % (len(con), ra))
    for x in con:
        print("  %2d. %-8s %5.1fs %dx%d  %s  (%s)" % (x["so"], x["nguon"], x["dai"], x["rong"], x["cao"], x["tep"], x["mo_ta"][:60]))
    if luoi:
        print("\nBƯỚC TIẾP: MỞ ẢNH %s ra xem." % luoi)
        print("Loại cảnh người Âu Mỹ, phố Tây, chữ tiếng Anh, lệch tone:  python %s --ra \"%s\" --loai 2,5" % (os.path.basename(__file__), ra))
    print("Còn lại dùng được: khai vào ke-hoach.json, vd {\"file\": \"%s/%s\", \"tu\": 12.0, \"den\": 15.0, \"kieu\": \"the\"}"
          % (os.path.basename(ra), con[0]["tep"] if con else "01-pexels-123.mp4"))
    print("Nguồn, tác giả, giấy phép từng clip: %s" % os.path.join(ra, "broll-mang.json"))


def viec_loai(a):
    if not a.ra:
        raise SystemExit("Thiếu --ra (thư mục đã tìm trước đó)")
    ra = os.path.abspath(os.path.expanduser(a.ra))
    d = doc_ds(ra)
    if not d:
        raise SystemExit("Không thấy %s. Chạy tìm trước." % os.path.join(ra, "broll-mang.json"))
    so = {int(x) for x in re.findall(r"\d+", a.loai)}
    os.makedirs(os.path.join(ra, "loai"), exist_ok=True)
    doi = 0
    for x in d["ung_vien"]:
        if x["so"] in so and x["trang_thai"] != "loai":
            x["trang_thai"] = "loai"
            x["ly_do_loai"] = a.ly_do or "không hợp (người/bối cảnh nước ngoài hoặc lệch tone)"
            if x.get("tep") and os.path.exists(os.path.join(ra, x["tep"])):
                os.replace(os.path.join(ra, x["tep"]), os.path.join(ra, "loai", x["tep"]))
                x["tep"] = "loai/" + x["tep"]
            doi += 1
    ghi_ds(ra, d)
    luoi = ve_lai_luoi(ra, d)
    print("Đã loại %d clip (chuyển vào %s)." % (doi, os.path.join(ra, "loai")))
    in_tom_tat(ra, d, luoi)


def main():
    ap = argparse.ArgumentParser(description="Tìm và tải B-roll miễn phí bản quyền từ Pexels, Pixabay (người Việt/châu Á, đúng hướng khung).",
                                 formatter_class=DinhDang, add_help=False,
                                 epilog="Ví dụ: python broll_mang.py --tu-khoa \"woman shopping online phone\" --huong doc --so 6 --ra DU_AN/broll-mang")
    ap._optionals.title = "Tham số"
    ap.add_argument("-h", "--help", action="help", help="hiện hướng dẫn này rồi thoát")
    ap.add_argument("--tu-khoa", action="append", default=[], metavar="CHỮ",
                    help="từ khóa TIẾNG ANH (AI tự dịch ý câu đang nói). Gõ nhiều lần để tìm nhiều cảnh")
    ap.add_argument("--huong", choices=["doc", "ngang", "bat-ky"], default="doc", help="khung clip: doc (9:16), ngang (16:9), bat-ky. Mặc định doc")
    ap.add_argument("--toi-thieu", type=float, default=3, metavar="GIÂY", help="clip ngắn hơn số giây này thì bỏ (mặc định 3)")
    ap.add_argument("--toi-da", type=float, default=60, metavar="GIÂY", help="clip dài hơn thì bỏ cho nhẹ (mặc định 60, 0 = không giới hạn)")
    ap.add_argument("--so", type=int, default=6, help="số clip tải về để xem (mặc định 6)")
    ap.add_argument("--nguon", default="pexels,pixabay", help="nguồn, cách nhau dấu phẩy (mặc định pexels,pixabay)")
    ap.add_argument("--ra", help="thư mục lưu clip, broll-mang.json, xem-nhanh.jpg (vd DU_AN/broll-mang)")
    ap.add_argument("--khong-them-chau-a", action="store_true",
                    help="KHÔNG tự thêm vietnamese/asian vào từ khóa (chỉ cho cảnh không có người: màn hình, tiền, biểu đồ)")
    ap.add_argument("--chi-goi-y", action="store_true", help="không tải gì, chỉ in link tìm tay (không cần khóa)")
    ap.add_argument("--loai", metavar="SỐ", help="loại các clip theo số trên ảnh xem nhanh, vd 2,5 (dùng cùng --ra)")
    ap.add_argument("--ly-do", default="", help="lý do loại, ghi vào broll-mang.json (vd \"người Tây\")")
    a = ap.parse_args()

    if a.loai:
        return viec_loai(a)
    if not a.tu_khoa:
        ap.error("cần ít nhất một --tu-khoa (hoặc --loai để loại clip đã tải)")
    a.so = max(1, min(30, a.so))
    if a.chi_goi_y:
        return in_goi_y(a.tu_khoa, a.huong, not a.khong_them_chau_a)
    viec_tim(a)


if __name__ == "__main__":
    main()
