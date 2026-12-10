#!/usr/bin/env python3
"""NHÂN BẢN MẪU: từ một video mẫu -> mẫu phong cách mới tisa-edit-<số>-<màu>-<công-dụng>, dùng như 15 mẫu sẵn có.
Phần máy làm được. Phần mắt (soi ảnh, sửa phong-cach.json) do AI làm theo skill tisa-nhan-ban-mau.

  1. tai   --link URL --ra DU_AN/mau                 tải video mẫu bằng yt-dlp (nếu máy có)
  2. khung --vao mau.mp4 --ra DU_AN/mau               đo (gọi hoc_mau.py do) + 9-khung.jpg + mau-nhan.json
  3. nhap  --do DU_AN/mau                             viết phong-cach.json nháp từ số đo (số mẫu kế tiếp, tên, màu, chuyển động, âm)
         -> AI mở canh.jpg, moi-giay.jpg, 9-khung.jpg, bang-mau.png rồi sửa phong-cach.json
  4. kiem  --phong-cach DU_AN/mau/phong-cach.json     kiểm đủ khóa, kiểu chuyển động hợp lệ
  5. demo  --phong-cach ... [--doc | --ca-hai]        tạo demo-phong-cach/<ten>/ rồi dựng demo 30 giây + so-sanh.jpg
  6. skill --phong-cach ...                           cài vào assets/phong-cach/, vẽ ảnh 26 graphic, sinh skills/<ten>/
  7. xoa   --ten tisa-edit-16                         gỡ một mẫu nhân bản (chỉ số 16 trở lên)

Chỉ học PHONG CÁCH (nhịp, màu, kiểu chữ, cách dùng hiệu ứng). Không lấy logo, hình, nhạc, chữ, người của video mẫu.
"""
import argparse, colorsys, glob, json, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image, ImageDraw

SCRIPTS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPTS)
from chung import ASSETS, doc_json, doc_khung, font, ghi_json, mot_khung, thong_tin, PhongCach  # noqa: E402
from chuyen_dong import TG_CHUYEN, TG_RA, TG_VAO  # noqa: E402

LOI = os.path.dirname(SCRIPTS)                                       # skills/tisa-dao-dien-edit
GOC = os.environ.get("TISA_DAO_DIEN_GOC") or os.path.dirname(os.path.dirname(LOI))  # thư mục gói tisa-dao-dien-video
DEMO = os.path.join(GOC, "demo-phong-cach")
XUAT = os.path.join(DEMO, "xuat")
TAO_SKILL = os.path.join(GOC, "cong-cu", "tao-skill-mau.py")
PC_DIR = os.path.join(ASSETS, "phong-cach")

BA_D = {"lat-3d", "nghieng-3d", "day-sau", "xoay-3d", "bung-3d", "the-bai", "ban-le-tren", "ban-le-trai", "dong-xu", "nhay-3d"}
NEN = ("soc", "luoi", "chuyen-mau", "cham", "video-mo", "mau")
NHAC = ("kien-thuc", "vlog", "bds", "san-pham")
AM = ("manh", "dien-anh", "cong-nghe", "am")
KHOA = ("ten", "ten_goi", "mo_ta", "mau_chinh", "mau_phu", "mau_toi", "mau_sang", "mau_chu_toi", "quy_tac",
        "font_dam", "font_vua", "font_thuong", "font_nhe", "nen", "phu_de", "nhac", "chuyen_dong")
KHOA_CD = ("vao", "ra", "chuyen_canh", "tho", "nhip", "am", "quet_sang", "do_quet", "bong")

# bộ chuyển động theo "chất âm": thứ tự xen 3D / 2D để 6 kiểu đầu luôn trộn
BO_VAO = {"manh": ["dap", "bung-3d", "truot-phai", "the-bai", "bat", "nhay-3d", "xoay-3d", "dong-xu"],
          "cong-nghe": ["glitch", "nghieng-3d", "mo-giua", "ban-le-trai", "truot-trai", "lat-3d", "day-sau", "xoay-3d"],
          "dien-anh": ["day-sau", "phong-mo", "lat-3d", "mo-man", "ban-le-tren", "fade", "dong-xu", "nghieng-3d"],
          "am": ["bat", "nhay-3d", "roi", "bung-3d", "lat", "ban-le-tren", "phong-mo", "dong-xu"]}
BO_RA = {"manh": ["truot-ra", "thu"], "cong-nghe": ["glitch-ra", "lat-3d-ra"], "dien-anh": ["lui-sau", "mo"], "am": ["thu", "roi-xuong"]}
BO_CHUYEN = {"manh": ["whip-phai", "flash", "zoom-xuyen"], "cong-nghe": ["glitch", "whip-doc", "zoom-blur"],
             "dien-anh": ["zoom-blur", "lo-sang", "nhuom"], "am": ["lo-sang", "whip-phai", "nhuom"]}
FONT_BO = {"manh": ("BeVietnamPro-Black.ttf", "BeVietnamPro-ExtraBold.ttf"), "cong-nghe": ("BeVietnamPro-Black.ttf", "BeVietnamPro-ExtraBold.ttf"),
           "dien-anh": ("Anton-Regular.ttf", "BeVietnamPro-ExtraBold.ttf"), "am": ("BeVietnamPro-Black.ttf", "BarlowCondensed-Black.ttf")}
CONG_DUNG = {"manh": ("nhip-nhanh", "Nhịp Nhanh", "video bán hàng, review nhanh, hook mạnh, khuyến mãi"),
             "cong-nghe": ("huong-dan", "Hướng Dẫn", "hướng dẫn công cụ, công nghệ, AI, thao tác phần mềm"),
             "dien-anh": ("sang-trong", "Sang Trọng", "thương hiệu cá nhân, case study, nội dung cao cấp"),
             "am": ("chia-se", "Chia Sẻ", "chia sẻ kinh nghiệm, đời sống, giảng giải nhẹ nhàng")}
TEN_MAU = {"do": "Đỏ", "cam": "Cam", "vang": "Vàng", "xanh-la": "Xanh Lá", "xanh-ngoc": "Xanh Ngọc", "xanh": "Xanh Dương",
           "tim": "Tím", "hong": "Hồng", "den": "Đen", "navy": "Navy", "kem": "Kem", "trang": "Trắng", "xam": "Xám"}
AM_TA = {"manh": "mạnh, dứt khoát", "dien-anh": "điện ảnh, sang", "cong-nghe": "công nghệ, glitch", "am": "ấm, vui nhẹ"}


def kep(x, a=0.0, b=1.0): return max(a, min(b, x))
def hex_(c): return "#%02X%02X%02X" % tuple(int(round(v)) for v in c[:3])
def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def hls(h): return colorsys.rgb_to_hls(*(v / 255 for v in rgb(h)))
def tu_hls(h, l, s): return hex_([v * 255 for v in colorsys.hls_to_rgb(h, l, s)])


def chay_py(args, **kw):
    r = subprocess.run([sys.executable] + args, **kw)
    if r.returncode != 0: raise SystemExit(f"Lỗi khi chạy: {' '.join(args[:3])} (mã {r.returncode})")
    return r


# ------------------------------------------------------------------ 1. tải
def tim_ytdlp():
    for c in (os.environ.get("YTDLP"), shutil.which("yt-dlp"), os.path.expanduser("~/TISABot/.venv/bin/yt-dlp")):
        if c and os.path.exists(c): return [c]
    try:
        import yt_dlp  # noqa: F401
        return [sys.executable, "-m", "yt_dlp"]
    except Exception:
        return None


def tai(a):
    if not re.match(r"^https?://\S+$", a.link or ""):
        raise SystemExit("Link không hợp lệ. Dán link video công khai bắt đầu bằng https://")
    yt = tim_ytdlp()
    if not yt:
        raise SystemExit("KHONG_CO_YTDLP: máy chưa có công cụ tải video (yt-dlp). Nhờ người dùng tải video mẫu về máy rồi gửi file.")
    os.makedirs(a.ra, exist_ok=True)
    for f in glob.glob(os.path.join(a.ra, "mau-tai.*")): os.remove(f)
    lenh = yt + ["--no-playlist", "--no-progress", "--restrict-filenames", "--max-filesize", "300M", "--match-filter", "duration < 600",
                 "-f", "bv*[height<=1080]+ba/b[height<=1080]/b", "--merge-output-format", "mp4", "-o", os.path.join(a.ra, "mau-tai.%(ext)s")]
    ff = shutil.which("ffmpeg") or os.path.expanduser("~/tisa_work/bin/ffmpeg")
    if os.path.exists(ff): lenh += ["--ffmpeg-location", ff]
    r = subprocess.run(lenh + ["--", a.link], capture_output=True, text=True, timeout=900)
    tep = sorted([p for p in glob.glob(os.path.join(a.ra, "mau-tai.*")) if p.lower().endswith((".mp4", ".mov", ".webm", ".mkv", ".m4v"))],
                 key=os.path.getsize, reverse=True)
    if r.returncode != 0 or not tep:
        dong = [x for x in (r.stderr or r.stdout).splitlines() if "ERROR" in x]
        ly_do = dong[-1].split("ERROR:", 1)[-1].strip()[:240] if dong else "không rõ"
        if re.search(r"login|log in|cookies|private|registered", ly_do, re.I): ly_do = "video cần đăng nhập hoặc không công khai"
        raise SystemExit(f"Không tải được video ({ly_do}). Nhờ người dùng tải video về máy rồi gửi file.")
    dich = os.path.join(a.ra, "mau.mp4")
    if tep[0] != dich: shutil.move(tep[0], dich)
    open(os.path.join(a.ra, "nguon.txt"), "w", encoding="utf-8").write(a.link.strip() + "\n")
    print("Đã tải:", dich, f"({os.path.getsize(dich) / 1e6:.1f} MB)")


# ------------------------------------------------------------------ 2. đo + ảnh soi
def mau_nhan(path, toi_da=90):
    """Màu nhấn (chữ, graphic) đếm theo diện tích điểm ảnh rực, bỏ màu da; màu tối và màu sáng phổ biến."""
    info = thong_tin(path); w = 96; h = max(2, int(w * info["cao"] / max(1, info["rong"])))
    fps = min(1.0, toi_da / max(1.0, info["thoi_luong"]))
    px = [f.reshape(-1, 3)[::2] for f in doc_khung(path, w, h, fps=round(fps, 3))]
    if not px: raise SystemExit("Không đọc được khung hình của video mẫu.")
    X = np.concatenate(px).astype(float) / 255
    mx, mn = X.max(1), X.min(1); L = (mx + mn) / 2; d = mx - mn
    S = np.where(d < 1e-6, 0, d / (1 - np.abs(2 * L - 1) + 1e-6))
    r, g, b = X[:, 0], X[:, 1], X[:, 2]
    H = np.where(mx == r, ((g - b) / (d + 1e-6)) % 6, np.where(mx == g, (b - r) / (d + 1e-6) + 2, (r - g) / (d + 1e-6) + 4)) / 6
    da = (H > 5 / 360) & (H < 45 / 360) & (S < 0.72) & (L > 0.3) & (L < 0.85)        # vùng màu da người -> không tính là màu nhấn
    ruc = (S > 0.45) & (L > 0.28) & (L < 0.85) & ~da
    from hoc_mau import kmeans
    ung = []
    if ruc.sum() >= 60:
        c, tl = kmeans(X[ruc] * 255, min(6, int(ruc.sum() // 10)))
        for ci, ti in zip(c, tl):
            if ti <= 0: continue
            hh, ll, ss = hls(hex_(ci)); do_ruc = (max(ci) - min(ci)) / 255     # độ rực: màu đậm thắng màu pastel (ánh đèn, tường)
            ung.append({"hex": hex_(ci), "ti_le": round(float(ti * ruc.mean()), 4), "sac_do": round(hh * 360), "bao_hoa": round(ss, 2), "diem": float(ti * do_ruc)})
        ung.sort(key=lambda m: -m["diem"])
    nhan = ung[0]["hex"] if ung else None
    nhan2 = None
    if nhan:
        h0 = hls(nhan)[0]
        for m in ung[1:]:
            dh = abs(m["sac_do"] / 360 - h0); dh = min(dh, 1 - dh)
            if dh > 0.12 and m["ti_le"] > 0.002: nhan2 = m["hex"]; break

    def cum(mask, k=3):
        if mask.sum() < 30: return None
        c, tl = kmeans(X[mask] * 255, k); return hex_(c[int(np.argmax(tl))])
    toi = cum(L < 0.22); sang = cum((L > 0.8) & (S < 0.35))
    return {"nhan": nhan, "nhan2": nhan2, "toi": toi, "sang": sang,
            "ti_le_ruc": round(float(ruc.mean()), 4), "ti_le_sang": round(float((L > 0.75).mean()), 4), "ti_le_toi": round(float((L < 0.22).mean()), 4),
            "ung_vien_nhan": [{k: v for k, v in m.items() if k != "diem"} for m in ung[:6]]}


def chin_khung(path, ra):
    info = thong_tin(path); T = info["thoi_luong"]; doc = info["cao"] > info["rong"]
    tw, th = (240, 426) if doc else (400, 225)
    pc = PhongCach(); L = Image.new("RGB", (3 * tw, 3 * (th + 26)), (17, 17, 17)); dr = ImageDraw.Draw(L)
    for i, t in enumerate(np.linspace(T * 0.05, T * 0.95, 9)):
        x, y = (i % 3) * tw, (i // 3) * (th + 26)
        for f in doc_khung(path, tw, th, ss=float(t)):
            L.paste(Image.fromarray(f), (x, y)); break
        dr.text((x + 6, y + th + 4), f"{t:.1f}s", font=font(pc, "vua", 16), fill=(255, 255, 255))
    L.save(ra, quality=88)


def khung(a):
    if not os.path.exists(a.vao): raise SystemExit(f"Không thấy video mẫu: {a.vao}")
    os.makedirs(a.ra, exist_ok=True)
    chay_py([os.path.join(SCRIPTS, "hoc_mau.py"), "do", "--vao", a.vao, "--ra", a.ra])
    chin_khung(a.vao, os.path.join(a.ra, "9-khung.jpg"))
    m = mau_nhan(a.vao); ghi_json(os.path.join(a.ra, "mau-nhan.json"), m)
    print("Màu nhấn:", m["nhan"], m["nhan2"], "· tối:", m["toi"], "· sáng:", m["sang"])
    print("Ảnh để AI soi:", *(os.path.join(a.ra, f) for f in ("9-khung.jpg", "canh.jpg", "moi-giay.jpg", "bang-mau.png")))


# ------------------------------------------------------------------ 3. nháp phong-cach.json
def so_ke_tiep():
    so = [15]
    for p in glob.glob(os.path.join(PC_DIR, "tisa-edit-*.json")) + glob.glob(os.path.join(GOC, "skills", "tisa-edit-*")) + \
            glob.glob(os.path.join(DEMO, "tisa-edit-*")):
        m = re.match(r"tisa-edit-(\d+)-", os.path.basename(p))
        if m: so.append(int(m.group(1)))
    return "%02d" % (max(so) + 1)


def ten_mau_sac(h):
    hh, ll, ss = hls(h); d = hh * 360
    if ss < 0.18: return "trang" if ll > 0.75 else ("den" if ll < 0.25 else "xam")
    for gioi, ten in ((15, "do"), (40, "cam"), (68, "vang"), (160, "xanh-la"), (195, "xanh-ngoc"), (255, "xanh"), (290, "tim"), (340, "hong"), (361, "do")):
        if d < gioi: return ten
    return "do"


def chon_6(bo, lech, cam=()):
    ds = bo[lech % len(bo):] + bo[:lech % len(bo)]; chon = ds[:6]
    if sorted(chon) in [sorted(c) for c in cam]: chon = ds[1:7]          # không trùng hẳn bộ vào của mẫu có sẵn
    if sum(k in BA_D for k in chon) < 3: chon = [k for k in ds if k in BA_D][:3] + [k for k in ds if k not in BA_D][:3]
    if sum(k not in BA_D for k in chon) < 2: chon = [k for k in ds if k in BA_D][:4] + [k for k in ds if k not in BA_D][:2]
    return chon


def nhap(a):
    pt = doc_json(os.path.join(a.do, "phan-tich-mau.json"))
    p_mau = os.path.join(a.do, "mau-nhan.json")
    mn = doc_json(p_mau) if os.path.exists(p_mau) else mau_nhan(pt["video"])
    nh = pt["nhip"]; T = pt["thong_tin"]["thoi_luong"]
    c10 = float(nh["canh_moi_10_giay"]); cd = float(pt.get("chuyen_dong_tb") or 0); md = float(pt.get("mat_do_dinh_am_moi_10_giay") or 0)
    sang_tb = float(pt.get("do_sang_tb") or 100)
    E = round(0.5 * kep((c10 - 1) / 4) + 0.25 * kep((cd - 3) / 9) + 0.25 * kep((md - 1) / 7), 2)   # năng lượng 0..1
    # màu
    nhan = mn.get("nhan") or "#F2C14E"; hh, ll, ss = hls(nhan)
    if ll < 0.4 or ll > 0.7: nhan = tu_hls(hh, kep(ll, 0.42, 0.65), max(ss, 0.6))
    phu = mn.get("nhan2") or "#FFFFFF"
    toi = mn.get("toi") or "#111216"; th_, tl_, ts_ = hls(toi); toi = tu_hls(th_, min(tl_, 0.08), min(ts_, 0.6))
    sang = mn.get("sang") or "#FFFFFF"; sh, sl, ss_ = hls(sang); sang = tu_hls(sh, max(sl, 0.95), min(ss_, 0.3))
    sang_nen = sang_tb > 150 or mn.get("ti_le_sang", 0) > 0.35         # video mẫu nền sáng
    sac = hh * 360; lanh = 165 <= sac <= 260
    # chất âm
    if E >= 0.62: am = "cong-nghe" if (lanh and E < 0.75) else "manh"
    elif lanh: am = "cong-nghe"
    elif (E < 0.38 or 38 <= sac <= 60) and not sang_nen: am = "dien-anh"
    else: am = "am"
    am = a.am or am
    cu = [doc_json(f).get("chuyen_dong", {}).get("vao", []) for f in glob.glob(os.path.join(PC_DIR, "tisa-edit-*.json"))]
    vao = chon_6(BO_VAO[am], int(E * 10), cu)
    nhip = round(kep(1.25 - 0.45 * E, 0.8, 1.25), 2)
    nen = "cham" if sang_nen else ("luoi" if am == "cong-nghe" else ("soc" if am == "manh" else "chuyen-mau"))
    nhac = "san-pham" if (am == "manh" and E >= 0.75) else ("vlog" if am == "am" else ("bds" if sang_nen and E < 0.35 else "kien-thuc"))
    f_dam, f_vua = FONT_BO[am]
    # tên
    so = a.so.strip().zfill(2) if a.so else so_ke_tiep()
    m1 = a.mau_ten or ten_mau_sac(nhan)
    m2 = ("kem" if sang_nen else ("navy" if (hls(toi)[2] > 0.3 and 195 <= hls(toi)[0] * 360 <= 260) else "den"))
    mau_slug = m1 if m1 == m2 or a.mau_ten else f"{m1}-{m2}"
    cd_slug, cd_dep, hop = CONG_DUNG[am]
    if a.cong_dung: cd_slug = re.sub(r"[^a-z0-9-]", "", a.cong_dung.lower().replace(" ", "-"))
    ten_goi = f"tisa-edit-{so}-{mau_slug}-{cd_slug}"
    dep = a.ten_dep or " ".join([TEN_MAU.get(x, x.title()) for x in ([m1] if a.mau_ten or m1 == m2 else [m1, m2])] +
                                [cd_dep if not a.cong_dung else cd_slug.replace("-", " ").title()])
    nguon_txt = os.path.join(a.do, "nguon.txt")
    nguon_mau = open(nguon_txt, encoding="utf-8").read().strip() if os.path.exists(nguon_txt) else os.path.basename(pt["video"])
    nguoi = (pt.get("nguoi") or {}).get("ti_le_nguoi_trong_khung")
    sfx = "dày: graphic nào, chuyển cảnh nào cũng có tiếng" if md >= 5 else ("vừa: tiếng ở graphic chính và chuyển cảnh" if md >= 2 else "thưa: chỉ ở hook, số liệu, CTA")
    qt = [f"Nhịp: video mẫu {nh['so_canh']} cảnh trong {T:.0f} giây, trung bình {nh['do_dai_canh_tb']:.1f} giây/cảnh "
          f"(khoảng {c10:g} cảnh mỗi 10 giây). Đổi bố cục, zoom hoặc graphic với nhịp tương đương.",
          f"Màu nhấn {nhan} cho từ khóa, số liệu và graphic chính; {phu} làm màu phụ; nền tối {toi}" + (", nền graphic sáng (kem/trắng)." if sang_nen else "."),
          f"Hiệu ứng âm thanh {sfx} (video mẫu khoảng {md:g} đỉnh âm mỗi 10 giây).",
          "Hook 0–3 giây: chữ lớn màu nhấn + SFX, nói thẳng lợi ích hoặc kết quả.",
          ("Phụ đề kiểu ô màu nhấn trên từ đang nói, tối đa 4 chữ một hàng." if E >= 0.5 else "Phụ đề theo cụm ý, từ đang nói đổi màu nhấn, tối đa 2 dòng.")]
    if nguoi:
        qt.append(f"Người nói chiếm khoảng {nguoi * 100:.0f}% khung: giữ người to, graphic đặt cạnh hoặc trên đầu, không che mặt.")
    d = {"ten": dep, "ten_goi": ten_goi, "nguon": "nhân bản từ video mẫu (skill tisa-nhan-ban-mau)",
         "mo_ta": f"Phong cách {dep}: nhấn {nhan} trên nền {'sáng' if sang_nen else 'tối'} {toi}, nhịp "
                  f"{'nhanh' if nhip < 0.95 else ('chậm' if nhip > 1.05 else 'vừa')}, âm thanh {AM_TA[am]}. Học từ video mẫu {os.path.basename(nguon_mau)}.",
         "hop_voi": hop,
         "mau_chinh": nhan, "mau_phu": phu, "mau_toi": toi, "mau_sang": sang, "mau_chu_toi": toi,
         "quy_tac": qt,
         "font_dam": f_dam, "font_vua": f_vua, "font_thuong": "BeVietnamPro-Bold.ttf", "font_nhe": "BeVietnamPro-SemiBold.ttf",
         "nen": nen, "phu_de": {"kieu": "hop" if E >= 0.5 else "chu"}, "nhac": nhac,
         "chuyen_dong": {"vao": vao, "ra": BO_RA[am], "chuyen_canh": BO_CHUYEN[am], "tho": True, "nhip": nhip, "am": am,
                         "quet_sang": True, "do_quet": 0.6 if am == "dien-anh" else 0.45, "bong": True}}
    if sang_nen:
        d["mau_nen"] = tu_hls(sh, 0.95, min(max(ss_, 0.25), 0.5)) if mn.get("sang") else "#F8F5EC"; d["kieu_the"] = "sang"
    d["nguon_mau"] = nguon_mau
    d["khac_biet"] = [f"Phông chữ của video mẫu chưa có trong bộ: dùng {f_dam.split('.')[0]} gần nhất, đủ dấu tiếng Việt.",
                      f"Nhạc, giọng, logo của video mẫu không chép: dùng nhạc '{nhac}' có sẵn của bộ.",
                      "(AI soi ảnh rồi ghi thêm: hiệu ứng nào lõi chưa có, thay bằng gì.)"]
    d["so_do"] = {"nang_luong": E, "canh_tb_giay": nh["do_dai_canh_tb"], "canh_moi_10_giay": c10, "chuyen_dong_tb": cd,
                  "do_sang_tb": sang_tb, "dinh_am_moi_10_giay": md, "nguoi_trong_khung": nguoi,
                  "mau_mau": [x for x in (mn.get("nhan"), mn.get("nhan2"), mn.get("toi"), mn.get("sang")) if x]}
    d["nhap"] = True
    d["can_soi"] = ["phụ đề: vị trí, chữ hoa/thường, ô màu hay đổi màu chữ -> phu_de.kieu (hop|chu)",
                    "kiểu chữ tiêu đề: đậm/cao hẹp/có chân/nghiêng -> font_dam, font_vua",
                    "graphic hay dùng, nền graphic toàn màn hình -> nen, quy_tac",
                    "chuyển cảnh, zoom, cách mở đầu và kết -> chuyen_dong, quy_tac",
                    "màu nhấn máy đo có đúng màu chữ/graphic không (hay là áo, đồ vật) -> mau_chinh, mau_phu"]
    ra = a.ra or os.path.join(a.do, "phong-cach.json"); ghi_json(ra, d)
    print(json.dumps({k: d[k] for k in ("ten", "ten_goi", "mau_chinh", "mau_phu", "mau_toi", "nen", "nhac")}, ensure_ascii=False))
    print("Chuyển động:", d["chuyen_dong"])
    print(f"Năng lượng {E} (0 chậm – 1 nhanh). File nháp: {ra}")
    print("BƯỚC TIẾP: AI mở 9-khung.jpg, canh.jpg, moi-giay.jpg, bang-mau.png, sửa các mục trong 'can_soi', viết lại quy_tac, khac_biet; rồi chạy 'kiem'.")


# ------------------------------------------------------------------ 4. kiểm
def kiem_d(d):
    loi, nhac_nho = [], []
    for k in KHOA:
        if k not in d: loi.append(f"thiếu khóa {k}")
    if not re.match(r"^tisa-edit-\d{2,3}-[a-z0-9]+(-[a-z0-9]+)+$", d.get("ten_goi", "")):
        loi.append("ten_goi phải dạng tisa-edit-<số>-<màu>-<công-dụng>, chữ thường không dấu")
    for k in ("mau_chinh", "mau_phu", "mau_toi", "mau_sang", "mau_chu_toi", "mau_nen"):
        if k in d and not re.match(r"^#[0-9A-Fa-f]{6}$", str(d[k])): loi.append(f"{k} phải là mã màu #RRGGBB")
    for k in ("font_dam", "font_vua", "font_thuong", "font_nhe"):
        if k in d and not (os.path.exists(os.path.join(ASSETS, "fonts", d[k])) or os.path.isabs(d[k]) and os.path.exists(d[k])):
            loi.append(f"{k}: không có phông {d[k]} trong assets/fonts")
    if d.get("nen") not in NEN: loi.append(f"nen phải là một trong {NEN}")
    if d.get("nhac") not in NHAC: loi.append(f"nhac phải là một trong {NHAC}")
    if (d.get("phu_de") or {}).get("kieu") not in ("hop", "chu"): loi.append("phu_de.kieu phải là hop hoặc chu")
    if not isinstance(d.get("quy_tac"), list) or len(d.get("quy_tac", [])) < 3: nhac_nho.append("quy_tac nên có 5–8 câu cụ thể")
    cd = d.get("chuyen_dong") or {}
    for k in KHOA_CD:
        if k not in cd: loi.append(f"thiếu chuyen_dong.{k}")
    for k, bo in (("vao", TG_VAO), ("ra", TG_RA), ("chuyen_canh", TG_CHUYEN)):
        sai = [x for x in cd.get(k, []) if x not in bo]
        if sai: loi.append(f"chuyen_dong.{k} có kiểu lạ {sai}; hợp lệ: {sorted(bo)}")
    vao = cd.get("vao", [])
    if len(vao) != 6: nhac_nho.append(f"chuyen_dong.vao nên có 6 kiểu (đang {len(vao)})")
    if sum(x in BA_D for x in vao) < 3 or sum(x not in BA_D for x in vao) < 2: nhac_nho.append("vao nên trộn ≥3 kiểu 3D và ≥2 kiểu 2D")
    if cd.get("am") not in AM: loi.append(f"chuyen_dong.am phải là một trong {AM}")
    if not 0.7 <= float(cd.get("nhip", 1)) <= 1.35: nhac_nho.append("chuyen_dong.nhip nên trong 0.8–1.25")
    if d.get("nhap"): nhac_nho.append("còn cờ 'nhap': AI chưa soi ảnh xong (xóa khóa 'nhap' và 'can_soi' khi đã sửa)")
    if not d.get("hop_voi"): nhac_nho.append("thiếu hop_voi (dùng cho mô tả skill)")
    return loi, nhac_nho


def kiem(a):
    loi, nn = kiem_d(doc_json(a.phong_cach))
    for x in loi: print("LỖI:", x)
    for x in nn: print("Nhắc:", x)
    print("ĐẠT" if not loi else "CHƯA ĐẠT")
    if loi: sys.exit(1)


def nap_dat(p):
    d = doc_json(p); loi, nn = kiem_d(d)
    for x in nn: print("Nhắc:", x)
    if loi: raise SystemExit("phong-cach.json chưa đạt:\n- " + "\n- ".join(loi))
    return d


# ------------------------------------------------------------------ 5. demo
def mau01(doc):
    for p in sorted(glob.glob(os.path.join(DEMO, "tisa-edit-01-*"))):
        if p.endswith("-doc") == doc and os.path.exists(os.path.join(p, "ke-hoach.json")): return p
    raise SystemExit("Thiếu demo mẫu 01 trong demo-phong-cach/ (cần bộ đầy đủ tisa-dao-dien-video).")


def tao_thu_muc_demo(d, p_pc, doc):
    goc = mau01(doc); ten = d["ten_goi"] + ("-doc" if doc else ""); thu = os.path.join(DEMO, ten)
    os.makedirs(thu, exist_ok=True)
    for f in ("broll", "loi.json", "nguon", "phan-tich.json"):
        dich = os.path.join(thu, f)
        if not os.path.lexists(dich) and os.path.lexists(os.path.join(goc, f)):
            os.symlink(os.path.realpath(os.path.join(goc, f)), dich)
    shutil.copy(p_pc, os.path.join(thu, "phong-cach.json"))
    kh = doc_json(os.path.join(goc, "ke-hoach.json"))
    kh["phong_cach"] = "phong-cach.json"      # file phong cách cạnh kế hoạch: dựng được trước khi cài vào bộ
    kh.setdefault("nhac", {"muc": -18})["file"] = d.get("nhac", "kien-thuc")
    ghi_json(os.path.join(thu, "ke-hoach.json"), kh)
    return thu, os.path.join(XUAT, ten + ".mp4")


def dung_demo(thu, ra):
    os.makedirs(XUAT, exist_ok=True)
    with open(os.path.join(thu, "log.txt"), "w") as lg:
        r = subprocess.run([sys.executable, os.path.join(SCRIPTS, "dung.py"), "--du-an", ".", "--ke-hoach", "ke-hoach.json", "--ra", ra],
                           cwd=thu, stdout=lg, stderr=subprocess.STDOUT)
    duoi = open(os.path.join(thu, "log.txt"), encoding="utf-8", errors="ignore").read().strip().splitlines()
    return r.returncode == 0 and os.path.exists(ra), (duoi[-1] if duoi else "")


def o_anh(path, t, tw, th):
    o = Image.new("RGB", (tw, th), (24, 24, 24))
    try:
        im = mot_khung(path, t); im.thumbnail((tw, th)); o.paste(im, ((tw - im.width) // 2, (th - im.height) // 2))
    except SystemExit:
        pass
    return o


def so_sanh(d, video_mau, demo, ra):
    """Ảnh so sánh: hàng trên video mẫu, hàng dưới bản mới, kèm dải màu."""
    tw, th = 400, 225; pc = PhongCach(); f1, f2 = font(pc, "dam", 30), font(pc, "thuong", 18)
    L = Image.new("RGB", (4 * tw + 50, 2 * (th + 60) + 150), (17, 17, 17)); dr = ImageDraw.Draw(L)
    hang = []
    if video_mau and os.path.exists(video_mau):
        T = thong_tin(video_mau)["thoi_luong"]; hang.append(("VIDEO MẪU", video_mau, [T * x for x in (.15, .38, .62, .85)]))
    if demo and os.path.exists(demo): hang.append((f"BẢN MỚI · {d['ten_goi']}", demo, [3.0, 10.6, 13.6, 22.0]))
    for r_, (nhan, v, ts) in enumerate(hang):
        y = 10 + r_ * (th + 60); dr.text((10, y), nhan, font=f1, fill=(255, 255, 255))
        for i, t in enumerate(ts): L.paste(o_anh(v, t, tw, th), (10 + i * (tw + 10), y + 44))
    y = 10 + 2 * (th + 60)
    for j, (nhan, ds) in enumerate((("Màu đo từ mẫu", (d.get("so_do") or {}).get("mau_mau", [])),
                                    ("Màu bản mới", [d[k] for k in ("mau_chinh", "mau_phu", "mau_toi", "mau_sang", "mau_nen") if k in d]))):
        x0 = 10 + j * (2 * tw + 20); dr.text((x0, y), nhan, font=f2, fill=(200, 200, 200))
        for i, m in enumerate(ds):
            dr.rectangle([x0 + i * 120, y + 30, x0 + i * 120 + 110, y + 90], fill=m, outline=(90, 90, 90))
            dr.text((x0 + i * 120, y + 96), m, font=f2, fill=(200, 200, 200))
    L.save(ra, quality=88); return ra


def bang_so_sanh(d):
    s = d.get("so_do") or {}; cd = d["chuyen_dong"]; E = s.get("nang_luong")
    dong = [("Nhịp cắt", f"{s.get('canh_tb_giay', '?')} giây/cảnh ({s.get('canh_moi_10_giay', '?')} cảnh/10 giây)",
             f"chuyển động ×{cd['nhip']} ({'nhanh' if cd['nhip'] < 0.95 else ('chậm, sang' if cd['nhip'] > 1.05 else 'vừa')}); nhịp cắt demo theo kế hoạch chung"),
            ("Năng lượng", f"{E} (0 chậm – 1 nhanh)", f"chất âm {cd['am']} ({AM_TA.get(cd['am'], '')})"),
            ("Màu", ", ".join(s.get("mau_mau", [])) or "?", f"nhấn {d['mau_chinh']} · phụ {d['mau_phu']} · tối {d['mau_toi']}" + (f" · nền {d['mau_nen']}" if d.get("mau_nen") else "")),
            ("Độ sáng", f"{s.get('do_sang_tb', '?')} / 255", f"nền graphic {d['nen']}"),
            ("Âm thanh", f"{s.get('dinh_am_moi_10_giay', '?')} đỉnh âm/10 giây", f"SFX nhóm {cd['am']}, nhạc '{d['nhac']}' của bộ"),
            ("Xuất hiện", "(AI soi ảnh)", ", ".join(cd["vao"])),
            ("Chuyển cảnh", "(AI soi ảnh)", ", ".join(cd["chuyen_canh"])),
            ("Phụ đề", "(AI soi ảnh)", "ô màu nhấn" if d["phu_de"]["kieu"] == "hop" else "chữ đổi màu nhấn"),
            ("Chữ tiêu đề", "(AI soi ảnh)", d["font_dam"].split(".")[0])]
    print("\n| Mục | Video mẫu | Bản mới |\n|---|---|---|")
    for a_, b_, c_ in dong: print(f"| {a_} | {b_} | {c_} |")
    for k in d.get("khac_biet", []): print("- Chưa giống:", k)


def demo(a):
    d = nap_dat(a.phong_cach)
    if not os.path.isdir(DEMO): raise SystemExit("Không thấy thư mục demo-phong-cach/ (cần bộ đầy đủ tisa-dao-dien-video).")
    kieu = [False, True] if a.ca_hai else [bool(a.doc)]
    viec = [tao_thu_muc_demo(d, a.phong_cach, k) for k in kieu]
    for thu, _ in viec: print("Thư mục demo:", thu)
    if a.chi_tao: return
    with ThreadPoolExecutor(len(viec)) as ex:
        kq = list(ex.map(lambda v: dung_demo(*v), viec))
    for (thu, ra), (ok, dong) in zip(viec, kq):
        print(dong if ok else f"LỖI khi dựng {ra} (xem {os.path.join(thu, 'log.txt')}): {dong}")
    if not all(ok for ok, _ in kq): sys.exit(1)
    p_do = os.path.join(os.path.dirname(os.path.abspath(a.phong_cach)), "phan-tich-mau.json")
    video_mau = doc_json(p_do)["video"] if os.path.exists(p_do) else None
    anh = so_sanh(d, video_mau, viec[0][1], os.path.join(os.path.dirname(os.path.abspath(a.phong_cach)), "so-sanh.jpg"))
    print("Ảnh so sánh:", anh)
    bang_so_sanh(d)


# ------------------------------------------------------------------ 6. sinh skill
def skill(a):
    d = nap_dat(a.phong_cach); ten = d["ten_goi"]; so = ten.split("-")[2]
    if int(so) <= 15: raise SystemExit("Số 01–15 là mẫu gốc, không ghi đè. Mẫu nhân bản dùng số 16 trở lên.")
    trung = [p for p in glob.glob(os.path.join(PC_DIR, f"tisa-edit-{so}-*.json")) if os.path.basename(p) != ten + ".json"]
    if trung: raise SystemExit(f"Số {so} đã có mẫu khác: {trung[0]}. Đổi số trong ten_goi.")
    for k in ("nhap", "can_soi"): d.pop(k, None)
    dich = os.path.join(PC_DIR, ten + ".json"); ghi_json(dich, d)
    os.makedirs(os.path.join(PC_DIR, "xem"), exist_ok=True)
    chay_py([os.path.join(SCRIPTS, "xem_mau.py"), "--ra", os.path.join(PC_DIR, "xem", ten + "-graphic.jpg"), "--phong-cach", dich], capture_output=True)
    if not os.path.exists(TAO_SKILL): raise SystemExit("Thiếu cong-cu/tao-skill-mau.py (cần bộ đầy đủ tisa-dao-dien-video).")
    chay_py([TAO_SKILL, "--chi", so])
    for thu in (os.path.join(DEMO, ten), os.path.join(DEMO, ten + "-doc")):
        if os.path.isdir(thu): shutil.copy(dich, os.path.join(thu, "phong-cach.json"))
    ra = os.path.join(GOC, "skills", ten)
    print("Đã cài mẫu:", dich, "\nSkill mới:", ra)
    if not os.path.exists(os.path.join(ra, "demo", "demo.mp4")): print("Nhắc: chưa có demo/demo.mp4 — chạy 'demo' trước rồi chạy lại 'skill'.")
    print(f'Dùng: trong ke-hoach.json đặt "phong_cach": "tisa-edit-{so}"')


# ------------------------------------------------------------------ 7. gỡ
def xoa(a):
    m = re.match(r"^(?:tisa-edit-)?(\d{2,3})", a.ten.strip())
    if not m: raise SystemExit("Ghi số hoặc tên mẫu, vd 16 hoặc tisa-edit-16")
    so = m.group(1).zfill(2)
    if int(so) <= 15: raise SystemExit("Không gỡ 15 mẫu gốc.")
    ds = glob.glob(os.path.join(PC_DIR, f"tisa-edit-{so}-*.json")) + glob.glob(os.path.join(PC_DIR, "xem", f"tisa-edit-{so}-*")) + \
        glob.glob(os.path.join(GOC, "skills", f"tisa-edit-{so}-*")) + glob.glob(os.path.join(DEMO, f"tisa-edit-{so}-*")) + \
        glob.glob(os.path.join(XUAT, f"tisa-edit-{so}-*"))
    for p in ds:
        shutil.rmtree(p) if os.path.isdir(p) and not os.path.islink(p) else os.remove(p)
        print("Đã gỡ:", p)
    if not ds: print("Không có gì để gỡ cho số", so)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="lenh", required=True)
    p = sp.add_parser("tai"); p.add_argument("--link", required=True); p.add_argument("--ra", required=True)
    p = sp.add_parser("khung"); p.add_argument("--vao", required=True); p.add_argument("--ra", required=True)
    p = sp.add_parser("nhap"); p.add_argument("--do", required=True, help="thư mục đã chạy 'khung'"); p.add_argument("--ra")
    p.add_argument("--so", help="số mẫu, mặc định số kế tiếp"); p.add_argument("--mau-ten", help="phần màu trong tên, vd xanh-la")
    p.add_argument("--cong-dung", help="phần công dụng trong tên, vd review-nhanh"); p.add_argument("--ten-dep", help="tên hiển thị có dấu")
    p.add_argument("--am", choices=AM, help="ép chất âm")
    p = sp.add_parser("kiem"); p.add_argument("--phong-cach", required=True)
    p = sp.add_parser("demo"); p.add_argument("--phong-cach", required=True); p.add_argument("--doc", action="store_true", help="bản dọc 9:16")
    p.add_argument("--ca-hai", action="store_true", help="dựng cả ngang và dọc"); p.add_argument("--chi-tao", action="store_true", help="chỉ tạo thư mục, không dựng")
    p = sp.add_parser("skill"); p.add_argument("--phong-cach", required=True)
    p = sp.add_parser("xoa"); p.add_argument("--ten", required=True)
    a = ap.parse_args()
    {"tai": tai, "khung": khung, "nhap": nhap, "kiem": kiem, "demo": demo, "skill": skill, "xoa": xoa}[a.lenh](a)
