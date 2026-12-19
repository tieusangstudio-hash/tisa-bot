#!/usr/bin/env python3
"""Tiện ích dùng chung: tìm ffmpeg, đọc thông tin video, đọc khung/âm thanh, phông, icon, màu.
Chỉ cần Python + Pillow + numpy + ffmpeg (hoặc gói imageio-ffmpeg). Chạy được trên máy và hộp chạy mã đám mây."""
import importlib, json, os, re, shutil, subprocess, sys
import numpy as np
from PIL import Image, ImageFont

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(SKILL, "assets")
SR = 48000


# ---------------- ffmpeg ----------------
_FF = None
def ffmpeg():
    global _FF
    if _FF:
        return _FF
    for u in (os.environ.get("FFMPEG_BIN"), shutil.which("ffmpeg")):
        if u and os.path.exists(u):
            _FF = u
            return u
    try:
        _FF = importlib.import_module("imageio_ffmpeg").get_ffmpeg_exe()
        return _FF
    except Exception:
        raise SystemExit("Không tìm thấy ffmpeg. Chạy: python scripts/moi_truong.py --cai")


_ENC = None
def bo_ma_hoa():
    """libx264 nếu có, không thì mpeg4."""
    global _ENC
    if _ENC:
        return _ENC
    ds = subprocess.run([ffmpeg(), "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
    _ENC = "libx264" if "libx264" in ds else ("libopenh264" if "libopenh264" in ds else "mpeg4")
    return _ENC


def tham_so_video(crf=18, nhanh=False):
    e = bo_ma_hoa()
    if e == "libx264":
        return ["-c:v", "libx264", "-crf", str(crf), "-preset", "veryfast" if nhanh else "medium", "-profile:v", "high", "-pix_fmt", "yuv420p"]
    if e == "libopenh264":
        return ["-c:v", "libopenh264", "-b:v", "14M", "-pix_fmt", "yuv420p"]
    return ["-c:v", "mpeg4", "-q:v", "2", "-pix_fmt", "yuv420p"]


def chay(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        raise SystemExit("Lỗi lệnh:\n" + " ".join(map(str, cmd))[:500] + "\n" + r.stderr[-1500:])
    return r


def thong_tin(path):
    """Đọc thông tin video bằng ffmpeg -i (không cần ffprobe)."""
    err = subprocess.run([ffmpeg(), "-hide_banner", "-i", path], capture_output=True, text=True).stderr
    kq = {"duong_dan": path, "co_tieng": "Audio:" in err}
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    kq["thoi_luong"] = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 0
    m = re.search(r"Video:.*?(\d{2,5})x(\d{2,5})", err)
    w, h = (int(m.group(1)), int(m.group(2))) if m else (0, 0)
    m = re.search(r"([\d.]+) fps", err)
    kq["fps"] = float(m.group(1)) if m else 30.0
    rot = 0
    m = re.search(r"rotate\s*:\s*(-?\d+)", err) or re.search(r"rotation of (-?[\d.]+)", err)
    if m:
        rot = int(float(m.group(1))) % 360
    if rot in (90, 270):
        w, h = h, w
    kq.update(rong=w, cao=h, xoay=rot, khung="doc" if h > w else "ngang")
    return kq


def doc_khung(path, w, h, ss=None, t=None, fps=None, vf=None):
    """Sinh từng khung RGB (numpy HxWx3), đã co/cắt lấp đầy w x h."""
    loc = f"scale={w}:{h}:force_original_aspect_ratio=increase:flags=lanczos,crop={w}:{h}"
    if fps:
        loc = f"fps={fps}," + loc
    if vf:
        loc = vf + "," + loc
    cmd = [ffmpeg(), "-v", "error"] + (["-ss", f"{ss:.3f}"] if ss else []) + (["-t", f"{t:.3f}"] if t else []) + \
          ["-i", path, "-vf", loc, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    n = w * h * 3
    try:
        while True:
            b = p.stdout.read(n)
            if len(b) < n:
                break
            yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    finally:
        p.stdout.close()
        p.kill()


def mot_khung(path, giay, w=None, h=None):
    info = thong_tin(path)
    w = w or info["rong"]; h = h or info["cao"]
    for f in doc_khung(path, w, h, ss=max(0, giay)):
        return Image.fromarray(f)
    raise SystemExit(f"Không đọc được khung giây {giay} của {path}")


def doc_am(path, ss=None, t=None, sr=SR, kenh=2, loc=None):
    cmd = [ffmpeg(), "-v", "error"] + (["-ss", str(ss)] if ss else []) + (["-t", str(t)] if t else []) + ["-i", path, "-vn"] + \
          (["-af", loc] if loc else []) + ["-f", "f32le", "-ac", str(kenh), "-ar", str(sr), "-"]
    raw = subprocess.run(cmd, capture_output=True).stdout
    a = np.frombuffer(raw, np.float32).copy()
    return a.reshape(-1, kenh) if kenh > 1 else a


def ghi_wav(path, a, sr=SR):
    import wave
    a = np.clip(a, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(a.shape[1] if a.ndim > 1 else 1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((a * 32767).astype("<i2").tobytes())


def do_loudness(path, ss=None, t=None):
    cmd = [ffmpeg(), "-nostats", "-hide_banner"] + (["-ss", str(ss)] if ss else []) + (["-t", str(t)] if t else []) + \
          ["-i", path, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]
    err = subprocess.run(cmd, capture_output=True, text=True).stderr
    tail = err[err.rfind("Summary:"):]
    g = lambda k: (lambda m: float(m.group(1)) if m else None)(re.search(k + r":\s+(-?[\d.]+)", tail))
    return {"lufs": g("I"), "lra": g("LRA"), "dinh_db": g("Peak")}


def khoang_lang(path, nguong=-40, toi_thieu=0.2, ss=None, t=None):
    cmd = [ffmpeg(), "-nostats", "-hide_banner"] + (["-ss", str(ss)] if ss else []) + (["-t", str(t)] if t else []) + \
          ["-i", path, "-vn", "-af", f"silencedetect=n={nguong}dB:d={toi_thieu}", "-f", "null", "-"]
    err = subprocess.run(cmd, capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    off = ss or 0
    return [(round(max(0, a) + off, 3), round(b + off, 3)) for a, b in zip(st, en)]


def lang_noi(path, toi_thieu=0.2):
    """Khoảng KHÔNG CÓ TIẾNG NÓI [(đầu, cuối)], ngưỡng tự chỉnh theo độ ồn của chính video.
    (Ngưỡng cố định -40 dB bỏ sót hết khi quay ở lớp học, quán, ngoài đường.) Tiếng và nền quá sát nhau
    (vd có nhạc sẵn) thì trả [] vì không dò chắc được."""
    a = doc_am(path, sr=16000, kenh=1); h = 320
    if len(a) < h * 25: return []
    r = 20 * np.log10(np.sqrt((a[:len(a) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-9)
    r = np.convolve(np.pad(r, 1, mode="edge"), np.ones(3) / 3, "valid")
    nen, to = max(float(np.percentile(r, 4)), -70.0), float(np.percentile(r, 90))
    if to - nen < 14 or to < -55: return []
    noi = r > min(max(nen + 0.4 * (to - nen), to - 24), to - 14)
    doan, i = [], 0
    while i < len(noi):  # gom thành đoạn cùng loại
        j = i
        while j < len(noi) and noi[j] == noi[i]: j += 1
        doan.append([bool(noi[i]), i, j]); i = j
    ra = []
    for co, i, j in doan:
        if co and (j - i) * 0.02 < 0.08: co = False  # tiếng lách cách ngắn, không phải lời
        if co: continue
        if ra and i * 0.02 - ra[-1][1] < 0.021 + (0.08 if ra[-1][2] == i else 0): ra[-1][1] = j * 0.02
        else: ra.append([i * 0.02, j * 0.02, 0])
        ra[-1][2] = j
    return [(round(x, 2), round(y, 2)) for x, y, _ in ra if y - x >= toi_thieu]


# ---------------- phong cách ----------------
MAC_DINH = {
    "ten": "Đen Đỏ Trắng",
    "mau_chinh": "#E50914", "mau_phu": "#FFFFFF", "mau_toi": "#0E0E0E", "mau_sang": "#FFFFFF", "mau_chu_toi": "#0E0E0E",
    "mau_xam": "#A5A5A5", "mau_tot": "#16A34A",
    "font_dam": "Montserrat-Black.ttf", "font_vua": "Montserrat-ExtraBold.ttf", "font_thuong": "Montserrat-Bold.ttf",
    "font_nhe": "Montserrat-SemiBold.ttf",
    "bo_goc": 34, "do_bong": 110,
    "phu_de": {"kieu": "hop", "tu_toi_da": None, "co": 72, "vien": 7, "y": None},
}


def hex2rgb(h, a=255):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


class PhongCach:
    def __init__(self, nguon=None):
        d = json.loads(json.dumps(MAC_DINH))
        if isinstance(nguon, str) and not os.path.exists(nguon):  # gọi bằng tên mẫu: "tisa-edit-02" hoặc "02"
            for f in sorted(os.listdir(os.path.join(ASSETS, "phong-cach"))) if os.path.isdir(os.path.join(ASSETS, "phong-cach")) else []:
                ten = os.path.splitext(os.path.basename(nguon))[0]
                if f.endswith(".json") and (f[:-5] == ten or f.startswith(ten + "-") or f.startswith(f"tisa-edit-{ten}-")):
                    nguon = os.path.join(ASSETS, "phong-cach", f); break
        if isinstance(nguon, str) and os.path.exists(nguon):
            nguon = json.load(open(nguon, encoding="utf-8"))
        if isinstance(nguon, dict):
            src = nguon.get("mau_sac", nguon)
            for k, v in src.items():
                if k == "phu_de" and isinstance(v, dict):
                    d["phu_de"].update(v)
                elif k in d or k.startswith("mau_") or k.startswith("font_"):
                    d[k] = v
            if "phu_de" in nguon and isinstance(nguon["phu_de"], dict):
                d["phu_de"].update(nguon["phu_de"])
            for k in ("chuyen_dong", "nen", "ten_goi", "nhac", "bo_goc", "kieu_the", "goi_goc", "mau_nen"):
                if k in nguon: d[k] = nguon[k]
        if "mau_chu_nhan" not in d:  # màu chữ đặt TRÊN nền màu nhấn: nhấn sáng (vàng, cam nhạt, xanh ngọc) thì chữ tối
            r, g, b_ = hex2rgb(d["mau_chinh"])[:3]
            d["mau_chu_nhan"] = d["mau_toi"] if (r * 299 + g * 587 + b_ * 114) / 1000 > 150 else "#FFFFFF"
        self.d = d
        self.thu_muc_font = [os.path.join(ASSETS, "fonts")] + d.get("thu_muc_font", [])

    def mau(self, k, a=255):
        return hex2rgb(self.d[k], a)

    def font_path(self, vai):
        ten = self.d.get(f"font_{vai}", MAC_DINH[f"font_{vai}"])
        if os.path.isabs(ten) and os.path.exists(ten):
            return ten
        for t in self.thu_muc_font:
            p = os.path.join(t, ten)
            if os.path.exists(p):
                return p
        return os.path.join(ASSETS, "fonts", MAC_DINH[f"font_{vai}"])


_FC = {}
def font(pc, vai, co):
    k = (pc.font_path(vai), int(co))
    if k not in _FC:
        _FC[k] = ImageFont.truetype(k[0], int(co))
    return _FC[k]


_IC = {}
def icon(ten, co):
    """Icon 3D Noto (OFL). ten = tên file trong assets/icon không đuôi; hoặc đường dẫn ảnh."""
    k = (ten, int(co))
    if k in _IC:
        return _IC[k]
    p = ten if os.path.exists(str(ten)) else os.path.join(ASSETS, "icon", f"{ten}.png")
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert("RGBA")
    im = im.crop(im.getbbox())
    s = co / max(im.size)
    _IC[k] = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    return _IC[k]


def ds_icon():
    return sorted(f[:-4] for f in os.listdir(os.path.join(ASSETS, "icon")) if f.endswith(".png"))


def ghep_an_toan(nen, anh, x, y):
    """alpha_composite có cắt mép khi ảnh tràn khung."""
    x, y = int(round(x)), int(round(y))
    W, H = nen.size
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(W, x + anh.width), min(H, y + anh.height)
    if x1 <= x0 or y1 <= y0:
        return
    nen.alpha_composite(anh.crop((x0 - x, y0 - y, x1 - x, y1 - y)), (x0, y0))


def doc_json(p):
    return json.load(open(p, encoding="utf-8"))


def ghi_json(p, d):
    os.makedirs(os.path.dirname(os.path.abspath(p)), exist_ok=True)
    json.dump(d, open(p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
