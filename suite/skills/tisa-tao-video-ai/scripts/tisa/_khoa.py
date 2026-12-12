"""Mã dùng chung cho script TISA: đọc khóa, gọi HTTP bằng thư viện chuẩn (không cần cài thêm gói)."""
import json
import mimetypes
import os
import secrets
import stat
import sys
import urllib.error
import urllib.request
from pathlib import Path

THU_MUC = Path.home() / ".tisa-video"
TEP_KHOA = THU_MUC / "khoa.env"
KHOA = ["GEMINI_API_KEY", "SNAPGEN_API_KEY", "ELEVENLABS_API_KEY", "HEYGEN_API_KEY"]
MAU_TEP_KHOA = """# Khóa API cho TISA Tạo Video AI. Dán khóa sau dấu =, không thêm dấu nháy, lưu tệp.
# Tệp này chỉ nằm trên máy anh/chị. KHÔNG gửi tệp này hay khóa vào khung chat.
# Gemini (ảnh, phân tích video mẫu, Veo): https://aistudio.google.com
GEMINI_API_KEY=
# SnapGen (Veo, Omni, Nano Banana theo credit): https://snapgen.ai
SNAPGEN_API_KEY=
# ElevenLabs (giọng cố định): https://elevenlabs.io
ELEVENLABS_API_KEY=
# HeyGen (avatar nói bằng giọng cố định): https://app.heygen.com
HEYGEN_API_KEY=
"""


def _doc_tep():
    ra = {}
    if TEP_KHOA.exists():
        for dong in TEP_KHOA.read_text(encoding="utf-8").splitlines():
            dong = dong.strip()
            if not dong or dong.startswith("#") or "=" not in dong:
                continue
            k, v = dong.split("=", 1)
            v = v.strip().strip('"').strip("'")
            if v:
                ra[k.strip()] = v
    return ra


def lay_khoa(ten, bat_buoc=True):
    v = (os.environ.get(ten) or "").strip() or _doc_tep().get(ten, "")
    if not v and bat_buoc:
        sys.exit("Chưa có khóa %s. Chạy: tao_ai.py mo-tep-khoa rồi dán khóa vào tệp %s" % (ten, TEP_KHOA))
    return v


def an_khoa(v):
    return ("…" + v[-4:]) if v else "chưa có"


def tao_tep_khoa():
    THU_MUC.mkdir(parents=True, exist_ok=True)
    if not TEP_KHOA.exists():
        TEP_KHOA.write_text(MAU_TEP_KHOA, encoding="utf-8")
    try:
        os.chmod(TEP_KHOA, stat.S_IRUSR | stat.S_IWUSR)
    except OSError:
        pass
    return TEP_KHOA


def goi(url, phuong="GET", dau=None, json_gui=None, du_lieu=None, cho=120):
    """Gọi HTTP, trả (mã, bytes). Không ném lỗi với mã >= 400 để báo lỗi dễ hiểu."""
    dau = dict(dau or {})
    dau.setdefault("User-Agent", "TISA-Video/1.0")
    if json_gui is not None:
        du_lieu = json.dumps(json_gui).encode("utf-8")
        dau["Content-Type"] = "application/json"
    rq = urllib.request.Request(url, data=du_lieu, headers=dau, method=phuong)
    try:
        with urllib.request.urlopen(rq, timeout=cho) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()
    except urllib.error.URLError as e:
        sys.exit("Không kết nối được %s (%s). Kiểm tra mạng; Claude trên web thường chặn mạng ra ngoài." % (url.split("/")[2], e.reason))


def json_cua(b):
    try:
        return json.loads(b.decode("utf-8") or "{}")
    except ValueError:
        return {"_tho": b[:300].decode("utf-8", "replace")}


def loai_theo_noi_dung(du):
    """Loại tệp theo NỘI DUNG (SnapGen kiểm cả nội dung: ảnh JPEG đặt tên .png bị từ chối INVALID_FILE_CONTENT)."""
    h = du[:16]
    if h.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if h.startswith(b"\x89PNG"):
        return "image/png"
    if h[:4] == b"RIFF" and h[8:12] == b"WEBP":
        return "image/webp"
    if h[:4] == b"GIF8":
        return "image/gif"
    if h[4:8] == b"ftyp":
        return "video/quicktime" if h[8:10] == b"qt" else "video/mp4"
    if h.startswith(b"\x1aE\xdf\xa3"):
        return "video/webm"
    return ""


def da_phan(truong, tep=None):
    """Mã hóa multipart/form-data. truong: list (tên, giá trị). tep: list (tên trường, đường dẫn)."""
    ranh = "----tisa" + secrets.token_hex(8)
    phan = []
    for k, v in truong:
        phan.append(("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (ranh, k, v)).encode("utf-8"))
    for k, duong in tep or []:
        duong = Path(duong)
        du = duong.read_bytes()
        loai = loai_theo_noi_dung(du) or mimetypes.guess_type(duong.name)[0] or "application/octet-stream"
        phan.append(("--%s\r\nContent-Disposition: form-data; name=\"%s\"; filename=\"%s\"\r\nContent-Type: %s\r\n\r\n"
                     % (ranh, k, duong.name, loai)).encode("utf-8") + du + b"\r\n")
    phan.append(("--%s--\r\n" % ranh).encode("utf-8"))
    return b"".join(phan), "multipart/form-data; boundary=" + ranh


def ghi(duong, b):
    duong = Path(duong)
    duong.parent.mkdir(parents=True, exist_ok=True)
    duong.write_bytes(b)
    return duong


def doc_prompt(p):
    """-p nhận chữ hoặc đường dẫn tệp .txt."""
    if p and Path(p).is_file():
        return Path(p).read_text(encoding="utf-8").strip()
    return (p or "").strip()
