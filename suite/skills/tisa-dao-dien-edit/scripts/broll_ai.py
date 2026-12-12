#!/usr/bin/env python3
"""B-roll tạo bằng AI qua SnapGen: video Veo 3.1 Lite, video Omni (đưa ảnh nhân vật/sản phẩm vào cảnh), hoặc ảnh (rẻ).

TỐN CREDIT THẬT. Ba nấc an toàn:
  1. Chạy KHÔNG có --dong-y (hoặc có --uoc-tinh): chỉ in prompt đầy đủ, số clip, credit dự kiến. KHÔNG gọi SnapGen.
  2. Ghi các dòng đó vào bản đề xuất (Phần C) và chờ người dùng gõ DUYỆT.
  3. Sau DUYỆT mới chạy lại với --dong-y. Không tự tạo lại lần 2 khi chưa hỏi.

Prompt tự thêm luật của bộ đạo diễn: người Việt/châu Á, bối cảnh Việt Nam, tone màu lấy từ mẫu phong cách
(--phong-cach tisa-edit-07), khung 9:16 hoặc 16:9, không chữ, không logo, không mặt người Tây.

Khóa: biến môi trường SNAPGEN_API_KEY. Không in, không ghi khóa ra đâu.
Cách gọi SnapGen lấy đúng như TISA BOT (server/tisa_video_broll_ai.py): https://api.snapgen.ai/uapi/v1, header x-api-key,
  /generate_image (nano-banana-2.1) · /video-gen/veo (veo-3.1-lite 8 giây 720p; omni-1.2-flash 3-15 giây) · /uploads · /history/<mã> · /account.
SnapGen hay đổi luật (12/2026 đã bỏ veo-3.1-fast, nano-banana-2/-pro): script tự kiểm tài liệu docs.snapgen.ai mỗi 7 ngày
bằng tisa-tao-video-ai/scripts/tisa/kiem_snapgen.py (miễn phí), đổi thì in BÁO HỌC VIÊN.

Cách dùng:
  python broll_ai.py --phong-cach tisa-edit-07 --khung doc --loai video \\
      --canh "close-up of a young woman checking online orders on her phone in a small Saigon shop" --uoc-tinh
  python broll_ai.py --tep-canh DU_AN/canh-ai.json --phong-cach 12 --khung doc --uoc-tinh
  python broll_ai.py --tep-canh DU_AN/canh-ai.json --phong-cach 12 --khung doc --ra DU_AN/broll-ai --dong-y   # SAU KHI DUYỆT
  python broll_ai.py --so-du                                                                            # xem credit còn lại (miễn phí)

File cảnh (--tep-canh) là danh sách: [{"ten": "chốt đơn", "prompt": "...", "loai": "video|omni|anh", "dai": 6,
  "chuyen_dong": "0-2s: ... Camera: slow push-in", "tu": 12.0, "den": 16.0}]  (tu/den = mốc giây video gốc, để in sẵn dòng ke-hoach).

Ra (khi --dong-y): clip trong --ra, broll-ai.json (prompt, model, mã lượt tạo, tệp), xem-nhanh.jpg (khung giữa mỗi clip).
MỞ xem-nhanh.jpg: méo mặt, sai tay, có chữ lạ, người không phải châu Á thì bỏ và báo người dùng.
"""
import argparse
import colorsys
import glob
import json
import os
import re
import secrets
import subprocess
import sys
import time
import urllib.error
import urllib.request

THU_MUC = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(THU_MUC)
sys.path.insert(0, THU_MUC)
import broll_mang as bm  # noqa: E402  (dùng chung: tìm ffmpeg, trích khung, ghép lưới)

BASE = "https://api.snapgen.ai/uapi/v1"
UA = "TISA-Dao-Dien-Video/1.0 (+broll-ai)"
MO_HINH = {  # loai -> (đường API, model, mô tả)
    "anh": ("/generate_image", "nano-banana-2.1", "Ảnh (nano-banana-2.1), rẻ nhất; script tự làm thành clip chuyển động nhẹ"),
    "video": ("/video-gen/veo", "veo-3.1-lite", "Video Veo 3.1 Lite, 8 giây, 720p"),
    "omni": ("/video-gen/veo", "omni-1.2-flash", "Video Omni 1.2 Flash, 3-15 giây, đưa thẳng ảnh nhân vật/sản phẩm vào cảnh"),
}
CREDIT_ANH = 3          # theo TISA BOT: khoảng 3 credit/ảnh
def gia_omni(giay):
    """Bảng giá Omni 1.2 Flash của SnapGen: 3 credit/giây tới 10 giây, từ giây 11 là 6 credit/giây (15 giây = 60)."""
    g = int(giay)
    return 3 * g if g <= 10 else 30 + 6 * (g - 10)


def kiem_api_dinh_ky():
    """Mỗi 7 ngày đọc lại tài liệu SnapGen (miễn phí). Đổi luật thì kiem_snapgen in BÁO HỌC VIÊN."""
    d = os.path.join(os.path.dirname(SKILL), "tisa-tao-video-ai", "scripts", "tisa")
    if not os.path.isfile(os.path.join(d, "kiem_snapgen.py")):
        return
    try:
        sys.path.insert(0, d)
        import kiem_snapgen  # noqa: E402
        kiem_snapgen.kiem_dinh_ky(7)
    except Exception:  # noqa: BLE001
        pass
LUAT_CUOI = "no Western faces, no English signage, no text, no captions, no logo, no watermark"
AM_TAT = ("Avoid: subtitles, captions, on-screen text, watermark, extra fingers, distorted hands, warped or morphing faces, "
          "identity drift, flicker")
NHAN_TC = "Reference image %d = the person or product to keep exactly (face, hair, outfit, shape, colors, label)."


# ---------------------------------------------------------------- phong cách -> tone màu cho prompt
def tim_phong_cach(ten):
    """Nhận 'tisa-edit-07', '07', '7', tên đầy đủ hoặc đường dẫn .json. Trả (dict, đường dẫn) hoặc (None, None)."""
    if not ten:
        return None, None
    if os.path.isfile(ten):
        with open(ten, encoding="utf-8") as f:
            return json.load(f), ten
    m = re.search(r"(\d+)", ten)
    so = "%02d" % int(m.group(1)) if m else None
    noi = [os.path.join(SKILL, "assets", "phong-cach", "*.json"),
           os.path.join(os.path.dirname(SKILL), "tisa-edit-*", "phong-cach.json")]
    for mau in noi:
        for p in sorted(glob.glob(mau)):
            ten_p = os.path.basename(p)[:-5] if not p.endswith("phong-cach.json") else os.path.basename(os.path.dirname(p))
            if ten_p == ten or (so and ten_p.startswith("tisa-edit-%s" % so)):
                with open(p, encoding="utf-8") as f:
                    return json.load(f), p
    return None, None


def ten_mau(hx):
    hx = str(hx or "").lstrip("#")
    if not re.fullmatch(r"[0-9A-Fa-f]{6}", hx):
        return ""
    r, g, b = (int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    h *= 360
    if s < 0.18 or v < 0.06:
        if v < 0.15:
            return "black"
        if v < 0.45:
            return "charcoal grey"
        return "warm cream" if (r > b + 0.03) else ("white" if v > 0.9 else "light grey")
    if h < 12 or h >= 345:
        n = "red" if v > 0.5 else "deep burgundy"
    elif h < 40:
        n = "orange" if v > 0.6 else "warm brown"
        if s < 0.6 and v > 0.7:
            n = "peach"
    elif h < 62:
        n = "golden yellow" if v > 0.6 else "dark gold"
    elif h < 165:
        n = "green" if v > 0.4 else "deep forest green"
        if 140 <= h and v > 0.6:
            n = "mint teal"
    elif h < 200:
        n = "cyan" if v > 0.55 else "dark teal"
    elif h < 250:
        n = "blue" if v > 0.45 else "deep navy"
    elif h < 290:
        n = "purple" if v > 0.45 else "dark violet"
    else:
        n = "hot pink" if v > 0.6 else "deep plum"
    return n


def do_sang(hx):
    hx = str(hx or "").lstrip("#")
    if not re.fullmatch(r"[0-9A-Fa-f]{6}", hx):
        return 0
    r, g, b = (int(hx[i:i + 2], 16) for i in (0, 2, 4))
    return (r * 299 + g * 587 + b * 114) / 1000


def tone_tu_phong_cach(pc):
    if not pc:
        return ""
    chinh, phu, toi = ten_mau(pc.get("mau_chinh")), ten_mau(pc.get("mau_phu")), ten_mau(pc.get("mau_toi"))
    sang = do_sang(pc.get("mau_nen")) > 200
    nhan = " and ".join(x for x in dict.fromkeys([chinh, phu]) if x and x not in ("white", "black"))
    if sang:
        cau = "bright airy natural light, soft clean %s background tones" % (ten_mau(pc.get("mau_nen")) or "cream")
    else:
        cau = "low-key moody lighting with deep %s shadows" % (re.sub(r"^(deep|dark) ", "", toi) or "dark")
    if nhan:
        cau += ", %s accents in wardrobe, props and practical lights" % nhan
    return "Color grade matching the brand palette: " + cau


# ---------------------------------------------------------------- prompt
def la_chau_a(chu):
    return bm.la_chau_a(chu) or "southeast asian" in (chu or "").lower()


def lam_prompt(canh, pc, khung, loai, co_tham_chieu=False):
    goc = re.sub(r"\s+", " ", str(canh.get("prompt") or "")).strip().rstrip(".")
    phan = []
    if co_tham_chieu and loai != "video":
        phan.append(NHAN_TC % 1 + " Do not redesign anything shown in the reference image.")
    phan.append(goc)
    if not la_chau_a(goc):
        phan.append("Authentic Vietnamese setting; any people shown are Vietnamese (Southeast Asian)")
    else:
        phan.append("Any other people in the scene are Vietnamese")
    cd = str(canh.get("chuyen_dong") or "").strip()
    if loai in ("video", "omni") and cd:
        phan.append(cd.rstrip("."))
    t = tone_tu_phong_cach(pc)
    if t:
        phan.append(t)
    phan.append("vertical 9:16 framing" if khung == "doc" else "horizontal 16:9 framing")
    if loai in ("video", "omni"):
        phan.append("smooth natural physically plausible motion")
        if "dialogue" not in (goc + cd).lower():
            phan.append("No dialogue, no voice, ambient sound only")
        phan.append(AM_TAT)
    phan.append(LUAT_CUOI)
    phan = [p.strip().rstrip(".") for p in phan if p.strip()]
    return ". ".join(p[0].upper() + p[1:] for p in phan)[:1800] + "."


def doc_canh(a):
    ds = []
    if a.tep_canh:
        with open(a.tep_canh, encoding="utf-8") as f:
            j = json.load(f)
        j = j.get("canh", j) if isinstance(j, dict) else j
        for x in j:
            if isinstance(x, str):
                x = {"prompt": x}
            if isinstance(x, dict) and str(x.get("prompt") or "").strip():
                ds.append(x)
    for p in a.canh:
        ds.append({"prompt": p})
    for i, x in enumerate(ds, 1):
        x["loai"] = str(x.get("loai") or a.loai)
        if x["loai"] not in MO_HINH:
            raise SystemExit("Cảnh %d: loai chỉ nhận anh, video, omni" % i)
        x.setdefault("ten", "canh-%02d" % i)
        x["dai"] = 8 if x["loai"] == "video" else (int(max(3, min(15, round(float(x.get("dai") or 5))))) if x["loai"] == "omni" else 0)
    return ds


def dung_tc(x, ds, co_tc):
    """Cảnh nào dùng ảnh tham chiếu: khai "tham_chieu": true, hoặc prompt nhắc "reference".
    Không cảnh nào nói gì thì dùng cho mọi cảnh (người dùng đưa ảnh là muốn có mặt trong B-roll)."""
    if not co_tc:
        return False
    def co(y):
        return y.get("tham_chieu") is True or "reference" in str(y.get("prompt") or "").lower()
    if not any(co(y) or y.get("tham_chieu") is False for y in ds):
        return True
    return co(x)


def uoc_credit(x, co_tc, credit_veo):
    if x["loai"] == "anh":
        return CREDIT_ANH
    if x["loai"] == "omni":
        return gia_omni(x["dai"])
    them = CREDIT_ANH if co_tc else 0  # có ảnh nhân vật: tạo khung đầu bằng ảnh trước rồi mới Veo
    return (credit_veo + them) if credit_veo else None


# ---------------------------------------------------------------- gọi SnapGen
def _loi(code, than):
    m = ""
    try:
        d = json.loads(than)
        if isinstance(d, dict):
            m = str(d.get("message") or d.get("error_message") or d.get("detail") or d.get("error") or "")
    except Exception:
        m = (than or "")[:200]
    if code in (401, 403) or "api_key" in (than or "").lower() or "api key" in m.lower():
        return "Khóa SnapGen không đúng hoặc hết hạn. Lấy lại khóa rồi đặt lại SNAPGEN_API_KEY."
    if code == 402 or "credit" in m.lower():
        return "Tài khoản SnapGen không đủ credit. Nạp thêm ở snapgen.ai rồi thử lại."
    if "MODEL_NOT_SUPPORTED" in (than or ""):
        return ("SnapGen báo lỗi %s MODEL_NOT_SUPPORTED_BY_GOOGLE (không trừ credit): model đã bị bỏ. Chạy "
                "tisa-tao-video-ai/scripts/tisa/kiem_snapgen.py xem model còn dùng được rồi báo học viên." % code)
    return "SnapGen báo lỗi %s: %s" % (code, m[:240])


def goi(khoa, phuong_thuc, duong, truong=None, tep=None, timeout=120):
    h = {"x-api-key": khoa, "Accept": "application/json", "User-Agent": UA}
    du_lieu = None
    if truong is not None or tep is not None:
        ranh = "----tisa" + secrets.token_hex(12)
        khoi = []
        for k, v in (truong or []):
            khoi.append(("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (ranh, k, v)).encode("utf-8"))
        if tep:
            ten, loai, byte = tep
            khoi.append(("--%s\r\nContent-Disposition: form-data; name=\"file\"; filename=\"%s\"\r\nContent-Type: %s\r\n\r\n"
                         % (ranh, ten, loai)).encode("utf-8") + byte + b"\r\n")
        khoi.append(("--%s--\r\n" % ranh).encode())
        du_lieu = b"".join(khoi)
        h["Content-Type"] = "multipart/form-data; boundary=" + ranh
    req = urllib.request.Request(BASE + duong, data=du_lieu, headers=h, method=phuong_thuc)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8") or "{}")
    except urllib.error.HTTPError as e:
        raise RuntimeError(_loi(e.code, e.read().decode("utf-8", "replace")))
    except urllib.error.URLError:
        raise RuntimeError("Không kết nối được SnapGen (kiểm tra mạng).")


def so_du(khoa):
    d = goi(khoa, "GET", "/account", timeout=30)
    return (d.get("user_credit") or {}).get("available_credit"), d.get("plan_id")


def loai_anh(p):
    with open(p, "rb") as f:
        dau = f.read(12)
    if dau.startswith(b"\x89PNG"):
        return "image/png", ".png"
    if dau[:4] == b"RIFF" and dau[8:12] == b"WEBP":
        return "image/webp", ".webp"
    return "image/jpeg", ".jpg"


def tai_len(khoa, p):
    loai, duoi = loai_anh(p)
    with open(p, "rb") as f:
        d = goi(khoa, "POST", "/uploads", tep=(os.path.splitext(os.path.basename(p))[0] + duoi, loai, f.read()))
    u = str(d.get("url") or "")
    if not u.startswith("https://"):
        raise RuntimeError("SnapGen không trả link ảnh tham chiếu.")
    return u


def tao(khoa, loai, prompt, khung, refs=None, dai=0, khung_dau=""):
    duong, model, _ = MO_HINH[loai]
    tl = "9:16" if khung == "doc" else "16:9"
    if loai == "video":
        truong = [("prompt", prompt), ("model", model), ("aspect_ratio", tl), ("resolution", "720p"), ("duration", "8")]
        if khung_dau:
            truong += [("ref_images", khung_dau), ("mode_image", "frame")]
    elif loai == "omni":
        truong = [("prompt", prompt), ("model", model), ("aspect_ratio", tl), ("resolution", "720p"), ("duration", str(dai or 5))]
        if refs:
            truong += [("ref_images", u) for u in refs[:3]] + [("mode_image", "ingredient")]
    else:
        truong = [("prompt", prompt), ("model", model), ("aspect_ratio", tl), ("resolution", "1K"), ("style", "Photorealistic")]
        truong += [("file_urls", u) for u in (refs or [])[:4]]
    try:
        d = goi(khoa, "POST", duong, truong=truong)
    except RuntimeError as e:
        if loai != "video" or "MODEL_NOT_SUPPORTED" not in str(e):
            raise
        # Veo 3.1 Lite bị tạm tắt (400, không trừ credit): Omni 1.2 Flash cùng 8 giây, giữ khung đầu (Omni nhận chế độ frame)
        print("  SnapGen tạm tắt %s, đổi sang omni-1.2-flash 8 giây (%d credit)." % (model, gia_omni(8)))
        d = goi(khoa, "POST", duong, truong=[x for x in truong if x[0] != "model"] + [("model", "omni-1.2-flash")])
    uid = str(d.get("uuid") or d.get("id") or (d.get("data") or {}).get("uuid") or "")
    if not re.fullmatch(r"[A-Za-z0-9_-]{6,80}", uid):
        raise RuntimeError("SnapGen không trả mã lượt tạo.")
    return uid


def _link(h):
    for v in h.get("generated_video") or []:
        if v.get("video_url"):
            return v["video_url"]
    for im in h.get("generated_image") or []:
        u = im.get("image_url") or im.get("file_download_url") or im.get("image_uri")
        if u:
            return u
    g = h.get("generate_result")
    return g if isinstance(g, str) and g.startswith("http") else ""


def cho(khoa, uid, toi_da=900):
    het = time.time() + toi_da
    while True:
        h = goi(khoa, "GET", "/history/" + uid, timeout=60)
        st = h.get("status")
        if st == 2:
            u = _link(h)
            if not u.startswith("https://"):
                raise RuntimeError("SnapGen tạo xong nhưng không có link tải.")
            return u, h
        if st == 3:
            raise RuntimeError("SnapGen tạo lỗi: %s" % (h.get("error_message") or h.get("error_code") or "không rõ"))
        if h.get("status_percentage") is not None:
            print("   … %s%%" % h.get("status_percentage"), flush=True)
        if time.time() > het:
            raise RuntimeError("SnapGen tạo quá lâu. Mã lượt tạo %s, xem lại trong lịch sử SnapGen sau." % uid)
        time.sleep(6)


def anh_thanh_clip(anh, ra, khung, giay=5.0):
    """Ảnh tĩnh -> clip mp4 đẩy máy chậm (Ken Burns) để chèn làm B-roll. Chạy trên máy, không tốn credit."""
    ff = bm.tim_ffmpeg()
    if not ff:
        return None
    W, H = (1080, 1920) if khung == "doc" else (1920, 1080)
    so_khung = int(giay * 30)
    vf = ("scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,scale=%d:%d,"
          "zoompan=z='min(zoom+0.0007,1.10)':d=%d:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=%dx%d:fps=30,format=yuv420p"
          % (W, H, W, H, W * 2, H * 2, so_khung, W, H))
    r = subprocess.run([ff, "-v", "error", "-y", "-loop", "1", "-i", anh, "-vf", vf, "-frames:v", str(so_khung),
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-an", ra], capture_output=True, text=True)
    if r.returncode != 0:  # máy không có libx264
        r = subprocess.run([ff, "-v", "error", "-y", "-loop", "1", "-i", anh, "-vf", vf, "-frames:v", str(so_khung),
                            "-c:v", "mpeg4", "-q:v", "2", "-an", ra], capture_output=True, text=True)
    return ra if r.returncode == 0 and os.path.exists(ra) else None


# ---------------------------------------------------------------- các việc
def bao_thieu_khoa():
    print("CHƯA CÓ KHÓA SnapGen (SNAPGEN_API_KEY). Không gọi SnapGen.")
    print("  • Lấy khóa: đăng nhập snapgen.ai → mục API / API Keys → tạo khóa → Copy.")
    print("  • Dán vào máy (thay DAN_KHOA_VAO_DAY):")
    print("      Mac/Linux : echo 'export SNAPGEN_API_KEY=\"DAN_KHOA_VAO_DAY\"' >> ~/.zshrc && source ~/.zshrc")
    print("      Windows   : setx SNAPGEN_API_KEY \"DAN_KHOA_VAO_DAY\"   (rồi mở lại cửa sổ dòng lệnh)")
    print("  • Trong TISA BOT: dùng mục B-roll AI có sẵn (khóa dán ở Kết nối > snapgen).")
    print("  • Chưa có khóa: đưa prompt ở trên cho người dùng tự tạo trên web SnapGen rồi gửi clip vào.")


def in_uoc_tinh(ds, pc_ten, khung, co_tc, credit_veo, prompts):
    print("ƯỚC TÍNH B-ROLL AI (chưa gọi SnapGen, chưa tốn credit)")
    print("Mẫu màu: %s · khung %s · %d cảnh\n" % (pc_ten or "không chọn (không thêm tone màu)", "dọc 9:16" if khung == "doc" else "ngang 16:9", len(ds)))
    tong, chua_ro = 0, 0
    dem = {}
    for i, (x, p) in enumerate(zip(ds, prompts), 1):
        c = uoc_credit(x, x.get("_tc", co_tc), credit_veo)
        dem[x["loai"]] = dem.get(x["loai"], 0) + 1
        if c is None:
            chua_ro += 1
        else:
            tong += c
        moc = (" · mốc %.1f–%.1fs" % (float(x["tu"]), float(x["den"]))) if x.get("tu") is not None and x.get("den") is not None else ""
        print("%d. [%s] %s%s · %s" % (i, x["loai"], x["ten"], moc, ("~%g credit" % c) if c is not None else "credit: xem bảng giá Veo của SnapGen"))
        if x["loai"] == "omni":
            print("   %s · dài %d giây" % (MO_HINH[x["loai"]][2], x["dai"]))
        elif x["loai"] == "video":
            print("   " + MO_HINH["video"][2])
        print("   Prompt: " + p + "\n")
    ten_loai = {"anh": "ảnh", "video": "clip Veo", "omni": "clip Omni"}
    dong = ", ".join("%d %s" % (n, ten_loai[k]) for k, n in dem.items())
    if chua_ro:
        dong_cr = ("~%g credit + " % tong if tong else "") + "%d clip Veo theo bảng giá SnapGen" % chua_ro
    else:
        dong_cr = "~%g credit" % tong
    print("TỔNG: %s · %s" % (dong, dong_cr))
    if chua_ro:
        print("(Giá Veo chưa ghi cố định trong script: xem trên snapgen.ai, hoặc chạy --so-du trước và sau 1 clip để biết; biết giá thì thêm --credit-veo N.)")
    if co_tc:
        print("Có ảnh nhân vật/sản phẩm (dùng ở cảnh %s): chỉ dùng ảnh của chính người dùng hoặc người đã đồng ý."
              % ", ".join(str(i) for i, x in enumerate(ds, 1) if x.get("_tc")))
    print("\nDòng ghi vào bản đề xuất (Phần C): \"%s, dự kiến %s\"." % (dong, dong_cr))
    print("Chờ người dùng gõ DUYỆT rồi mới chạy lại với --dong-y --ra DU_AN/broll-ai.")


def viec_tao(a, khoa, ds, pc, prompts_khong_tc, co_tc):
    ra = os.path.abspath(os.path.expanduser(a.ra))
    os.makedirs(os.path.join(ra, "xem"), exist_ok=True)
    if len(ds) > a.toi_da_canh:
        raise SystemExit("Có %d cảnh, vượt giới hạn --toi-da-canh %d. Bớt cảnh hoặc tăng giới hạn (sau khi người dùng đồng ý)." % (len(ds), a.toi_da_canh))
    try:
        cr, goi_tk = so_du(khoa)
        print("Số dư SnapGen: %s credit (gói %s)" % (cr, goi_tk))
        can = sum(c for c in (uoc_credit(x, x.get("_tc", co_tc), a.credit_veo) for x in ds) if c)
        if isinstance(cr, (int, float)) and can and cr < can:
            raise SystemExit("Không đủ credit: cần khoảng %d, còn %s. Nạp thêm rồi chạy lại." % (can, cr))
    except RuntimeError as e:
        raise SystemExit(str(e))
    refs = []
    if co_tc:
        for p in a.anh_tham_chieu:
            print("Gửi ảnh tham chiếu %s…" % os.path.basename(p))
            refs.append(tai_len(khoa, p))
    ket = []
    p_json = os.path.join(ra, "broll-ai.json")
    if os.path.exists(p_json):
        with open(p_json, encoding="utf-8") as f:
            ket = json.load(f).get("canh", [])
    bat_dau = max([k.get("so", 0) for k in ket] + [0])
    for i, x in enumerate(ds, bat_dau + 1):
        loai = x["loai"]
        tc = bool(refs) and x.get("_tc", True)
        pr = lam_prompt(x, pc, a.khung, loai, tc)
        muc = {"so": i, "ten": x["ten"], "loai": loai, "model": MO_HINH[loai][1], "prompt": pr, "tu": x.get("tu"), "den": x.get("den"),
               "trang_thai": "dang-tao", "tep": None}
        ket.append(muc)
        print("\n[%d] %s · %s" % (i, x["ten"], MO_HINH[loai][2]))
        try:
            khung_dau = ""
            if loai == "video" and tc:
                print("   Bước 1/2: tạo khung đầu có nhân vật/sản phẩm (ảnh)")
                p_anh = lam_prompt(x, pc, a.khung, "anh", True)
                uid0 = tao(khoa, "anh", p_anh, a.khung, refs)
                khung_dau, _ = cho(khoa, uid0, 300)
                print("   Bước 2/2: Veo dựng chuyển động")
            if khung_dau:
                pr = pr[:-1] + ". Keep the same subject, faces, outfits and products exactly as in the first frame."
                muc["prompt"] = pr
            uid = tao(khoa, loai, pr, a.khung, refs if (tc and loai != "video") else None, x["dai"], khung_dau)
            muc["ma_luot_tao"] = uid
            u, h = cho(khoa, uid, 900 if loai != "anh" else 300)
            ten_goc = re.sub(r"[^a-z0-9-]+", "-", bm_ascii(x["ten"]).lower()).strip("-")[:30] or "canh"
            if loai == "anh":
                anh = os.path.join(ra, "%02d-%s.png" % (i, ten_goc))
                bm.tai_tep(u, anh, 40)
                loai_m, duoi = loai_anh(anh)
                if not anh.endswith(duoi):
                    os.replace(anh, anh[:-4] + duoi)
                    anh = anh[:-4] + duoi
                muc["anh"] = os.path.basename(anh)
                clip = anh_thanh_clip(anh, os.path.join(ra, "%02d-%s.mp4" % (i, ten_goc)), a.khung)
                muc["tep"] = os.path.basename(clip or anh)
            else:
                tep = os.path.join(ra, "%02d-%s.mp4" % (i, ten_goc))
                bm.tai_tep(u, tep)
                muc["tep"] = os.path.basename(tep)
            bm.khung_giua(os.path.join(ra, muc["tep"]), os.path.join(ra, "xem", "%02d.jpg" % i))
            muc["trang_thai"] = "cho-xem"
            print("   XONG: " + muc["tep"])
        except (RuntimeError, OSError) as e:
            muc["trang_thai"] = "loi"
            muc["loi"] = str(e)[:300]
            print("   LỖI: " + muc["loi"])
        with open(p_json, "w", encoding="utf-8") as f:
            json.dump({"tao_luc": time.strftime("%Y-%m-%d %H:%M"), "khung": a.khung, "phong_cach": a.phong_cach, "canh": ket},
                      f, ensure_ascii=False, indent=1)
    xem = [{"so": k["so"], "anh": os.path.join(ra, "xem", "%02d.jpg" % k["so"]), "nhan": "%s · %s" % (k["loai"], k["ten"])}
           for k in ket if k["trang_thai"] == "cho-xem"]
    luoi = bm.ghep_luoi(xem, os.path.join(ra, "xem-nhanh.jpg"), a.khung, "B-roll AI: bỏ cảnh méo mặt, sai tay, có chữ, người không phải châu Á")
    print("\nXONG. Danh sách: %s" % p_json)
    if luoi:
        print("BƯỚC TIẾP: MỞ ẢNH %s ra xem trước khi dùng. Hỏng thì báo người dùng, KHÔNG tự tạo lại khi chưa hỏi." % luoi)
    for k in ket:
        if k["trang_thai"] == "cho-xem" and k.get("tu") is not None:
            print('  {"file": "%s/%s", "tu": %s, "den": %s, "kieu": "full"}' % (os.path.basename(ra), k["tep"], k["tu"], k["den"]))


def bm_ascii(s):
    import unicodedata
    s = str(s).replace("đ", "d").replace("Đ", "D")
    return unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()


class DinhDang(argparse.RawDescriptionHelpFormatter):
    def add_usage(self, usage, actions, groups, prefix=None):
        return super().add_usage(usage, actions, groups, prefix or "Cách gọi: ")


def main():
    ap = argparse.ArgumentParser(description="Tạo B-roll bằng AI qua SnapGen (Veo 3.1 Lite / Omni / ảnh). Mặc định CHỈ ƯỚC TÍNH, "
                                             "chỉ gọi thật khi có --dong-y.",
                                 formatter_class=DinhDang, add_help=False,
                                 epilog="Ví dụ: python broll_ai.py --phong-cach tisa-edit-07 --khung doc --canh \"...\" --uoc-tinh")
    ap._optionals.title = "Tham số"
    ap.add_argument("-h", "--help", action="help", help="hiện hướng dẫn này rồi thoát")
    ap.add_argument("--canh", action="append", default=[], metavar="PROMPT", help="mô tả một cảnh bằng tiếng Anh (gõ nhiều lần cho nhiều cảnh)")
    ap.add_argument("--tep-canh", metavar="JSON", help="file danh sách cảnh [{ten, prompt, loai, dai, chuyen_dong, tu, den}]")
    ap.add_argument("--loai", choices=list(MO_HINH), default="video", help="loại mặc định: video (Veo), omni, anh. Mặc định video")
    ap.add_argument("--phong-cach", metavar="MẪU", default="", help="mẫu để lấy tone màu, vd tisa-edit-07 hoặc 07")
    ap.add_argument("--khung", choices=["doc", "ngang"], default="doc", help="doc (9:16) hoặc ngang (16:9). Mặc định doc")
    ap.add_argument("--anh-tham-chieu", action="append", default=[], metavar="ẢNH",
                    help="ảnh nhân vật/sản phẩm đưa vào cảnh (chỉ ảnh của chính người dùng hoặc người đã đồng ý)")
    ap.add_argument("--ra", metavar="THƯ_MỤC", help="nơi lưu clip (vd DU_AN/broll-ai). Cần khi --dong-y")
    ap.add_argument("--uoc-tinh", action="store_true", help="chỉ in prompt, số lượng, credit dự kiến. KHÔNG gọi SnapGen")
    ap.add_argument("--dong-y", action="store_true", help="GỌI THẬT, TỐN CREDIT. Chỉ dùng sau khi người dùng gõ DUYỆT")
    ap.add_argument("--credit-veo", type=float, default=0, metavar="N", help="giá 1 clip Veo 8 giây nếu biết (để cộng tổng)")
    ap.add_argument("--toi-da-canh", type=int, default=8, metavar="N", help="chặn tạo quá N cảnh một lần (mặc định 8)")
    ap.add_argument("--so-du", action="store_true", help="xem credit còn lại (miễn phí, cần khóa)")
    a = ap.parse_args()

    khoa = (os.environ.get("SNAPGEN_API_KEY") or "").strip()
    if a.so_du:
        if not khoa:
            bao_thieu_khoa()
            sys.exit(2)
        try:
            cr, g = so_du(khoa)
        except RuntimeError as e:
            raise SystemExit(str(e))
        print("Số dư SnapGen: %s credit (gói %s)" % (cr, g))
        return

    ds = doc_canh(a)
    if not ds:
        ap.error("cần --canh hoặc --tep-canh")
    pc, pc_duong = tim_phong_cach(a.phong_cach)
    if a.phong_cach and not pc:
        raise SystemExit("Không thấy mẫu phong cách '%s'. Gõ dạng tisa-edit-07 hoặc 07." % a.phong_cach)
    for p in a.anh_tham_chieu:
        if not os.path.isfile(p):
            raise SystemExit("Không thấy ảnh tham chiếu: %s" % p)
    co_tc = bool(a.anh_tham_chieu)
    pc_ten = ("%s · %s" % (os.path.basename(os.path.dirname(pc_duong)) if pc_duong.endswith("phong-cach.json")
                          else os.path.basename(pc_duong)[:-5], pc.get("ten", ""))) if pc else ""
    for x in ds:
        x["_tc"] = dung_tc(x, ds, co_tc)
    prompts = [lam_prompt(x, pc, a.khung, x["loai"], x["_tc"]) for x in ds]

    if a.uoc_tinh or not a.dong_y:
        kiem_api_dinh_ky()
        in_uoc_tinh(ds, pc_ten, a.khung, co_tc, a.credit_veo, prompts)
        if not a.uoc_tinh:
            print("\n(Chưa có --dong-y nên chỉ ước tính.)")
        if not khoa:
            print("\nLưu ý: máy này chưa có khóa SnapGen (SNAPGEN_API_KEY). Trước khi tạo cần đặt khóa: chạy --so-du để xem hướng dẫn.")
        return
    if not khoa:
        bao_thieu_khoa()
        sys.exit(2)
    if not a.ra:
        raise SystemExit("Thiếu --ra (thư mục lưu clip), vd --ra DU_AN/broll-ai")
    kiem_api_dinh_ky()
    viec_tao(a, khoa, ds, pc, prompts, co_tc)


if __name__ == "__main__":
    main()
