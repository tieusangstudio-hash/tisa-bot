"""V4.54: tải video (và ảnh) từ máy lên tài khoản quảng cáo Facebook để chạy quảng cáo.

Ba đường, cộng sự chọn theo `tisa_qc_ket_noi`:
  1. MCP Meta Ads (đường chính): cộng sự gọi ads_create_upload_url -> công cụ này gửi tệp (op=gui_mcp, tự chia
     khúc 16 MiB, nối lại khi đứt) -> ads_finalize_upload -> ads_get_ad_videos chờ "ready".
  2. API (tài khoản nối bằng mã truy cập ở trang Quảng Cáo): op=gui_api tải thẳng lên /act_<id>/advideos theo
     cách tải nối tiếp của Meta, op=trang_thai đọc trạng thái xử lý.
  1b. Link tạm: op=chia_se mở link công khai ngắn hạn cho đúng một tệp -> ads_creative_upload_media(URL).
  3. Trình duyệt: không qua công cụ này (skill dq-chay-qc-tren-trinh-duyet).
op=tim tìm video trong máy, op=kiem soát tệp theo chuẩn Meta, op=chuan_hoa nén lại thành MP4 H.264 khi tệp quá nặng.
Tệp chỉ được gửi tới máy chủ của Meta; không ghi mã truy cập ra đâu cả.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

import tisa_quang_cao as Q

DUOI_VIDEO = {".mp4": "video/mp4", ".mov": "video/quicktime", ".m4v": "video/mp4"}
DUOI_ANH = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif"}
KHUC = 16 * 1024 * 1024
TRAN_MCP_VIDEO = 500 * 1024 * 1024
TRAN_MCP_ANH = 30 * 1024 * 1024
TRAN_API = 4 * 1024 ** 3
# Chỉ gửi tệp tới máy chủ của Meta. Địa chỉ tải lên do ads_create_upload_url cấp phải thuộc các miền này.
MIEN_META = ("facebook.com", "fb.com", "meta.com", "fbcdn.net", "facebook.net", "instagram.com", "metaads.com")
GRAPH_VIDEO = os.getenv("TISA_QC_FB_VIDEO_GOC", "https://graph-video.facebook.com")


def _home() -> Path:
    return Path.home().resolve()


def _thu_muc_tim() -> list:
    h = _home()
    ds = [h / "Downloads", h / "Desktop", h / "Movies", h / "Documents"]
    goc = Path(__file__).resolve().parent.parent
    ds += [p / "attachments" for p in (goc / "brains").glob("*")]
    ds += [p / "04-ket-qua" for p in (goc / "brains").glob("*")]
    ds += [goc / "server" / "trinh-dung", goc / "data"]
    return [p for p in ds if p.is_dir()]


def _mb(n: float) -> str:
    return "%.1f MB" % (n / 1024 / 1024)


def _duong(duong_dan: str) -> Path:
    p = Path(os.path.expanduser(str(duong_dan or "").strip().strip('"').strip("'")))
    if not str(p) or str(p) == ".":
        raise ValueError("Thiếu đường dẫn tệp (duong_dan).")
    p = p.resolve()
    if not p.is_file():
        raise ValueError("Không thấy tệp: %s" % p)
    if p.suffix.lower() not in DUOI_VIDEO and p.suffix.lower() not in DUOI_ANH:
        raise ValueError("Chỉ nhận video .mp4 .mov .m4v hoặc ảnh .jpg .png .gif, tệp này là %s." % (p.suffix or "không đuôi"))
    if _home() not in p.parents:
        raise ValueError("Chỉ gửi tệp nằm trong thư mục người dùng của máy này.")
    return p


def _ffmpeg() -> str:
    try:
        import tisa_video
        return tisa_video.tim_ffmpeg() or ""
    except Exception:  # noqa: BLE001
        return ""


def _do(p: Path) -> dict:
    """Đọc thời lượng, khung hình, mã hóa bằng ffmpeg -i. Không có ffmpeg thì trả rỗng."""
    ff = _ffmpeg()
    if not ff:
        return {}
    try:
        r = subprocess.run([ff, "-hide_banner", "-i", str(p)], capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.TimeoutExpired):
        return {}
    s = r.stderr
    kq = {}
    if (m := re.search(r"Duration: (\d+):(\d+):([\d.]+)", s)):
        kq["giay"] = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
    if (m := re.search(r"Video: (\w+)[^\n]*?, (\d{2,5})x(\d{2,5})", s)):
        kq["ma_hoa"], kq["rong"], kq["cao"] = m[1], int(m[2]), int(m[3])
        if re.search(r"rotate\s*:\s*-?90|displaymatrix: rotation of -?90", s):
            kq["rong"], kq["cao"] = kq["cao"], kq["rong"]
    if (m := re.search(r"Audio: (\w+)", s)):
        kq["am_thanh"] = m[1]
    return kq


def _ti_le(r: int, c: int) -> str:
    if not r or not c:
        return ""
    x = r / c
    for ten, v in (("9:16", 9 / 16), ("4:5", 4 / 5), ("1:1", 1.0), ("16:9", 16 / 9), ("2:3", 2 / 3), ("4:3", 4 / 3)):
        if abs(x - v) < 0.03:
            return ten
    return "%d:%d" % (r, c)


def kiem(duong_dan: str) -> dict:
    p = _duong(duong_dan)
    co = p.stat().st_size
    la_video = p.suffix.lower() in DUOI_VIDEO
    mime = (DUOI_VIDEO if la_video else DUOI_ANH)[p.suffix.lower()]
    tt = {"duong_dan": str(p), "ten": p.name, "mime": mime, "kich_thuoc": co, "loai": "video" if la_video else "anh"}
    tt.update(_do(p))
    canh, loi = [], []
    tran = TRAN_MCP_VIDEO if la_video else TRAN_MCP_ANH
    if co > TRAN_API or not la_video and co > TRAN_MCP_ANH:
        loi.append("Tệp %s vượt giới hạn của Meta." % _mb(co))
    elif co > tran:
        canh.append("Tệp %s, đường MCP chỉ nhận tới %s: dùng op=chuan_hoa để nén, hoặc tải qua API/trình duyệt." % (_mb(co), _mb(tran)))
    if la_video:
        g = tt.get("giay")
        if g is not None and g < 1:
            loi.append("Video ngắn hơn 1 giây, Meta không nhận.")
        elif g and g > 241 * 60:
            loi.append("Video dài hơn 241 phút, Meta không nhận.")
        elif g and g > 90:
            canh.append("Video dài %d giây: Reels và Stories nên dưới 60 giây; video dài hợp bảng tin hơn." % g)
        tl = _ti_le(tt.get("rong", 0), tt.get("cao", 0))
        tt["ti_le"] = tl
        if tl and tl not in ("9:16", "4:5", "1:1", "16:9"):
            canh.append("Khung %s lạ: nên 9:16 (Reels, Stories), 4:5 hoặc 1:1 (bảng tin)." % tl)
        if tt.get("rong") and min(tt["rong"], tt["cao"]) < 600:
            canh.append("Độ phân giải thấp (%dx%d): nên tối thiểu 1080 chiều ngang với video dọc." % (tt["rong"], tt["cao"]))
        if tt.get("ma_hoa") and tt["ma_hoa"] not in ("h264", "hevc", "h265"):
            canh.append("Mã hóa %s: nên H.264 (op=chuan_hoa đổi giúp)." % tt["ma_hoa"])
        if tt.get("giay") and "am_thanh" not in tt:
            canh.append("Video không có tiếng: quảng cáo có tiếng thường giữ người xem tốt hơn.")
    tt["canh_bao"], tt["loi"] = canh, loi
    tt["dat"] = not loi
    return tt


def kiem_chu(duong_dan: str) -> str:
    t = kiem(duong_dan)
    d = ["TỆP: %s · %s · %s" % (t["ten"], t["mime"], _mb(t["kich_thuoc"])),
         "file_name=%s mime_type=%s file_size=%d (dùng nguyên các giá trị này cho ads_create_upload_url)" % (t["ten"], t["mime"], t["kich_thuoc"])]
    if t.get("giay") is not None:
        d.append("Thời lượng %.1f giây · khung %sx%s (%s) · mã hóa %s · tiếng: %s" % (
            t["giay"], t.get("rong", "?"), t.get("cao", "?"), t.get("ti_le") or "?", t.get("ma_hoa", "?"), t.get("am_thanh", "không có")))
    for x in t["loi"]:
        d.append("❌ " + x)
    for x in t["canh_bao"]:
        d.append("⚠️ " + x)
    d.append("ĐẠT, tải lên được." if t["dat"] else "KHÔNG ĐẠT, chưa tải lên.")
    return "\n".join(d)


def tim(tu_khoa: str = "", so: int = 10) -> str:
    tk = (tu_khoa or "").lower().strip()
    gap = []
    for g in _thu_muc_tim():
        for f in g.rglob("*"):
            if f.suffix.lower() in DUOI_VIDEO and f.is_file() and (not tk or tk in f.name.lower()) and "/." not in str(f):
                try:
                    gap.append((f.stat().st_mtime, f))
                except OSError:
                    pass
    gap.sort(reverse=True)
    if not gap:
        return "KHONG_THAY: không thấy video %sở Tải về, Màn hình, Phim, Tài liệu, tệp đính kèm chat, kết quả Bộ Não. Nhờ anh/chị gửi tệp vào khung chat hoặc cho đường dẫn." % (("có chữ \"%s\" " % tu_khoa) if tk else "")
    d = ["VIDEO GẦN ĐÂY (%d, mới nhất trước):" % min(len(gap), so)]
    for i, (t, f) in enumerate(gap[: max(1, min(int(so or 10), 30))], 1):
        d.append("%d. %s · %s · %s · %s" % (i, f.name, _mb(f.stat().st_size), time.strftime("%d/%m %H:%M", time.localtime(t)), f))
    return "\n".join(d)


def chuan_hoa(duong_dan: str, toi_da_mb: int = 450) -> str:
    """Nén lại thành MP4 H.264 + AAC, cạnh dài tối đa 1920, đặt moov ở đầu tệp. Không đè tệp gốc."""
    p = _duong(duong_dan)
    if p.suffix.lower() not in DUOI_VIDEO:
        raise ValueError("chuan_hoa chỉ dành cho video.")
    ff = _ffmpeg()
    if not ff:
        raise ValueError("Máy chưa có ffmpeg để nén video.")
    t = _do(p)
    ra = p.with_name(p.stem + "-fb.mp4")
    lenh = [ff, "-y", "-hide_banner", "-loglevel", "error", "-i", str(p),
            "-vf", "scale='if(gt(iw,ih),min(1920,iw),-2)':'if(gt(iw,ih),-2,min(1920,ih))'",
            "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"]
    if t.get("giay"):
        # bitrate vừa trần dung lượng, không quá 8 Mb/s
        bit = int(min(8000, max(800, (toi_da_mb * 8 * 1024 * 0.92) / t["giay"] - 128)))
        lenh += ["-crf", "23", "-maxrate", "%dk" % bit, "-bufsize", "%dk" % (bit * 2)]
    else:
        lenh += ["-crf", "23"]
    r = subprocess.run(lenh + [str(ra)], capture_output=True, text=True, timeout=1800)
    if r.returncode or not ra.is_file():
        raise ValueError("Nén không được: %s" % (r.stderr or "")[-300:])
    return "ĐÃ NÉN: %s (%s, gốc %s)\n%s" % (ra, _mb(ra.stat().st_size), _mb(p.stat().st_size), kiem_chu(str(ra)))


# ---------------------------------------------------------------- đường 1: MCP Meta Ads
def _mien_meta(url: str) -> bool:
    u = urllib.parse.urlparse(url)
    h = (u.hostname or "").lower()
    return u.scheme == "https" and any(h == m or h.endswith("." + m) for m in MIEN_META)


def _gui(url: str, headers: dict, body: bytes | None, method: str = "POST", thu: int = 300):
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=thu) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def gui_mcp(duong_dan: str, upload_url: str, upload_headers) -> str:
    p = _duong(duong_dan)
    if not _mien_meta(upload_url):
        raise ValueError("upload_url không phải địa chỉ của Meta, không gửi tệp. Lấy upload_url từ ads_create_upload_url.")
    if isinstance(upload_headers, str):
        try:
            upload_headers = json.loads(upload_headers)
        except ValueError:
            raise ValueError("upload_headers phải là đối tượng JSON y như ads_create_upload_url trả về.")
    if not isinstance(upload_headers, dict) or not upload_headers:
        raise ValueError("Thiếu upload_headers (đúng như ads_create_upload_url trả về).")
    h = {str(k): str(v) for k, v in upload_headers.items() if str(k).lower() not in ("offset", "content-length", "host")}
    h["Content-Type"] = "application/octet-stream"
    co = p.stat().st_size
    if str(h.get("X-Entity-Length") or co) != str(co):
        raise ValueError("Kích thước tệp (%d) khác X-Entity-Length (%s): xin upload_url mới với file_size=%d." % (co, h.get("X-Entity-Length"), co))
    off, thu_lai = 0, 0
    with p.open("rb") as f:
        while True:
            f.seek(off)
            khuc = f.read(KHUC if co > 50 * 1024 * 1024 else co)
            st, raw = _gui(upload_url, dict(h, Offset=str(off)), khuc)
            if st == 200:
                try:
                    tok = json.loads(raw).get("completion_token")
                except ValueError:
                    tok = None
                if not tok:
                    raise ValueError("Meta trả 200 nhưng không có completion_token: %s" % raw[:200])
                return ("ĐÃ GỬI XONG %s (%s).\ncompletion_token=%s\nBước kế: ads_finalize_upload(ad_account_id=<cùng tài khoản>, completion_token=<trên>) "
                        "MỘT lần; video thì ads_get_ad_videos(video_ids=[video_id]) tới khi status.video_status=ready rồi mới tạo creative.") % (p.name, _mb(co), tok)
            if st == 206:
                off = min(co, off + len(khuc))
                thu_lai = 0
                continue
            if st == 412:
                m = re.search(r"\d+", raw)
                off = int(m.group()) if m else off
                continue
            thu_lai += 1
            if thu_lai > 3:
                raise ValueError("Meta trả lỗi %s khi gửi tệp: %s" % (st, raw[:300]))
            hs, hr = _gui(upload_url, {"Authorization": h.get("Authorization", "")}, None, "GET", 60)
            try:
                off = int(json.loads(hr).get("offset")) if hs == 200 else off
            except (ValueError, TypeError):
                pass
            time.sleep(2 * thu_lai)


# ---------------------------------------------------------------- đường 2: API của tài khoản đã nối
def _tk_fb(tk_id: str = "") -> tuple:
    ds = [t for t in (Q._doc_tk().get("tai_khoan") or []) if t.get("nen") == "facebook"]
    if tk_id:
        ds = [t for t in ds if t.get("id") == tk_id or str(t.get("ma_tk") or "").replace("act_", "") == str(tk_id).replace("act_", "")]
    if not ds:
        raise ValueError("Chưa có tài khoản Facebook nối bằng API ở trang Quảng Cáo. Dùng đường MCP hoặc trình duyệt.")
    if len(ds) > 1 and not tk_id:
        raise ValueError("Có %d tài khoản Facebook, ghi rõ tk_id: %s" % (len(ds), ", ".join("%s (%s)" % (t.get("ten") or t["id"], t.get("ma_tk")) for t in ds)))
    tk = ds[0]
    ma = str(tk.get("ma_tk") or "")
    return tk, (ma if ma.startswith("act_") else "act_" + ma), Q._bi_mat(tk).get("token", ""), tk.get("phien_ban") or Q.FB_PHIEN_BAN


def _multipart(truong: dict, tep: tuple | None) -> tuple:
    b = "----tisa" + uuid.uuid4().hex
    out = bytearray()
    for k, v in truong.items():
        out += ("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (b, k, v)).encode()
    if tep:
        ten, du_lieu = tep
        out += ("--%s\r\nContent-Disposition: form-data; name=\"video_file_chunk\"; filename=\"%s\"\r\nContent-Type: application/octet-stream\r\n\r\n" % (b, ten)).encode()
        out += du_lieu + b"\r\n"
    out += ("--%s--\r\n" % b).encode()
    return bytes(out), "multipart/form-data; boundary=" + b


def _graph(url: str, truong: dict, tep: tuple | None = None) -> dict:
    body, ct = _multipart(truong, tep)
    st, raw = _gui(url, {"Content-Type": ct, "User-Agent": "tisa-bot-quang-cao/1"}, body)
    try:
        j = json.loads(raw)
    except ValueError:
        j = {"raw": raw[:300]}
    if st >= 400 or (isinstance(j, dict) and j.get("error")):
        raise ValueError(Q._loi_fb(j if isinstance(j, dict) else {}) or "Facebook báo lỗi %s: %s" % (st, raw[:200]))
    return j


def gui_api(duong_dan: str, tk_id: str = "", tieu_de: str = "") -> str:
    p = _duong(duong_dan)
    if p.suffix.lower() not in DUOI_VIDEO:
        raise ValueError("gui_api chỉ tải video; ảnh dùng đường MCP hoặc trình duyệt.")
    tk, act, token, ver = _tk_fb(tk_id)
    co = p.stat().st_size
    if co > TRAN_API:
        raise ValueError("Tệp quá 4 GB, nén lại bằng op=chuan_hoa.")
    url = "%s/%s/%s/advideos" % (GRAPH_VIDEO, ver, act)
    j = _graph(url, {"upload_phase": "start", "file_size": co, "access_token": token})
    phien, vid = j.get("upload_session_id"), j.get("video_id")
    a, b = int(j.get("start_offset", 0)), int(j.get("end_offset", 0))
    with p.open("rb") as f:
        while a < b:
            f.seek(a)
            khuc = f.read(b - a)
            for lan in range(3):
                try:
                    j = _graph(url, {"upload_phase": "transfer", "upload_session_id": phien, "start_offset": a, "access_token": token}, (p.name, khuc))
                    break
                except ValueError:
                    if lan == 2:
                        raise
                    time.sleep(3 * (lan + 1))
            a, b = int(j.get("start_offset", b)), int(j.get("end_offset", b))
    _graph(url, {"upload_phase": "finish", "upload_session_id": phien, "title": tieu_de or p.stem, "access_token": token})
    return ("ĐÃ TẢI LÊN %s (%s) vào tài khoản %s.\nvideo_id=%s\nMeta đang xử lý: gọi op=trang_thai video_id=%s (hoặc ads_get_ad_videos) tới khi ready "
            "rồi mới tạo creative.") % (p.name, _mb(co), tk.get("ten") or act, vid, vid)


def trang_thai(video_id: str, tk_id: str = "") -> str:
    vid = re.sub(r"\D", "", str(video_id or ""))
    if not vid:
        raise ValueError("Thiếu video_id.")
    tk, act, token, ver = _tk_fb(tk_id)
    j = Q._http("GET", "%s/%s/%s?%s" % (Q.FB_GOC, ver, vid, urllib.parse.urlencode({"fields": "status,title,length,picture", "access_token": token})))
    if (m := Q._loi_fb(j)):
        raise ValueError(m)
    st = (j.get("status") or {}).get("video_status") or "?"
    return "VIDEO %s · %s · %s giây · trạng thái: %s%s" % (vid, j.get("title") or "", j.get("length") or "?", st,
        "\nẢnh bìa (dùng làm image_url khi tạo creative): %s" % j.get("picture") if st == "ready" and j.get("picture") else
        "" if st != "ready" else "")


# ---------------------------------------------------------------- đường 1b: link tạm cho ads_creative_upload_media (URL)
# MCP Meta Ads có công cụ tải bằng link công khai. Máy chủ mở một máy phục vụ riêng chỉ phát đúng các tệp được chia,
# dưới đường dẫn ngẫu nhiên, qua đường hầm nhanh cloudflared riêng (không đụng tới đường hầm Truy cập từ xa của bảng
# điều khiển), tự tắt sau vài chục phút.
import secrets
import socket
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

_CS = {"tep": {}, "may": None, "cf": None, "url": "", "het": 0.0, "hen": None}
_CS_KHOA = threading.Lock()


def _don_khi_thoat():
    pr = _CS.get("cf")
    if pr and pr.poll() is None:
        pr.kill()


import atexit  # noqa: E402
atexit.register(_don_khi_thoat)


class _Phat(BaseHTTPRequestHandler):
    def log_message(self, *a):  # noqa: D401
        pass

    def _tep(self):
        tok = self.path.split("?")[0].strip("/").split("/")[0]
        t = _CS["tep"].get(tok)
        return t if t and time.time() < _CS["het"] else None

    def do_HEAD(self):
        self._tra(chi_dau=True)

    def do_GET(self):
        self._tra()

    def _tra(self, chi_dau=False):
        t = self._tep()
        if not t:
            self.send_response(404)
            self.end_headers()
            return
        p, co = t["p"], t["co"]
        a, b, ma = 0, co - 1, 200
        if (m := re.match(r"bytes=(\d*)-(\d*)", self.headers.get("Range") or "")):
            if m[1]:
                a, b = int(m[1]), int(m[2]) if m[2] else co - 1
            elif m[2]:
                a = max(0, co - int(m[2]))
            b, ma = min(b, co - 1), 206
        self.send_response(ma)
        self.send_header("Content-Type", t["mime"])
        self.send_header("Content-Length", str(b - a + 1))
        self.send_header("Accept-Ranges", "bytes")
        if ma == 206:
            self.send_header("Content-Range", "bytes %d-%d/%d" % (a, b, co))
        self.end_headers()
        if chi_dau:
            return
        with p.open("rb") as f:
            f.seek(a)
            con = b - a + 1
            while con > 0:
                k = f.read(min(1024 * 1024, con))
                if not k:
                    break
                try:
                    self.wfile.write(k)
                except OSError:
                    return
                con -= len(k)


def _mo_duong_ham(phut: int) -> str:
    if _CS["cf"] and _CS["cf"].poll() is None and _CS["url"]:
        _CS["het"] = max(_CS["het"], time.time() + phut * 60)
        return _CS["url"]
    import remote_tunnel as R
    cf = R.find_binary() or R.install_binary()
    if not cf:
        raise ValueError("Máy chưa có cloudflared để tạo link tạm.")
    may = ThreadingHTTPServer(("127.0.0.1", 0), _Phat)
    threading.Thread(target=may.serve_forever, daemon=True).start()
    with socket.socket() as so:
        so.bind(("127.0.0.1", 0))
        cong_do = so.getsockname()[1]
    pr = subprocess.Popen([cf, "tunnel", "--no-autoupdate", "--metrics", "127.0.0.1:%d" % cong_do,
                           "--url", "http://127.0.0.1:%d" % may.server_address[1]],
                          stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    url, han = "", time.time() + 45
    while time.time() < han and not url:
        dong = pr.stderr.readline()
        if not dong and pr.poll() is not None:
            break
        url = R.parse_quick_url(dong)
    if not url:
        pr.kill()
        may.shutdown()
        raise ValueError("Không mở được link tạm qua Cloudflare (mạng chặn hoặc Cloudflare chậm). Dùng trình duyệt để tải video lên.")
    threading.Thread(target=lambda: [None for _ in iter(pr.stderr.readline, "")], daemon=True).start()
    _CS.update(may=may, cf=pr, url=url, het=time.time() + phut * 60)
    han = time.time() + 90
    while time.time() < han:  # tên mới cần vài chục giây mới phân giải được
        if R.edge_ready("127.0.0.1:%d" % cong_do):
            try:
                socket.getaddrinfo(urllib.parse.urlparse(url).hostname, 443)
                break
            except OSError:
                pass
        time.sleep(3)
    return url


def _hen_tat():
    if _CS["hen"]:
        _CS["hen"].cancel()
    con = max(5, _CS["het"] - time.time())
    _CS["hen"] = threading.Timer(con, dung_chia_se)
    _CS["hen"].daemon = True
    _CS["hen"].start()


def chia_se(duong_dan: str, phut: int = 30) -> str:
    p = _duong(duong_dan)
    phut = max(5, min(int(phut or 30), 120))
    with _CS_KHOA:
        goc = _mo_duong_ham(phut)
        tok = secrets.token_urlsafe(24)
        mime = (DUOI_VIDEO.get(p.suffix.lower()) or DUOI_ANH[p.suffix.lower()])
        _CS["tep"][tok] = {"p": p, "co": p.stat().st_size, "mime": mime}
        _hen_tat()
    link = "%s/%s/%s" % (goc, tok, urllib.parse.quote(re.sub(r"[^\w.-]", "-", p.name)))
    da_thong = False
    for _ in range(10):
        try:
            st, _r = _gui(link, {"Range": "bytes=0-0", "User-Agent": "tisa-bot-kiem"}, None, "GET", 20)
            if st in (200, 206):
                da_thong = True
                break
        except (urllib.error.URLError, OSError):
            pass
        time.sleep(4)
    return ("LINK TẠM (%s, tự tắt sau %d phút, chỉ phát đúng tệp này):\n%s\n%s\nBước kế: ads_creative_upload_media(ad_account_id=..., upload_source=URL, "
            "media_type=%s, media_url=<link trên>, name=<tên dễ nhận>) rồi ads_get_ad_videos(video_ids=[video_id]) tới khi ready; xong gọi op=dung_chia_se.") % (
        p.name, phut, link, "Đã thử mở được từ Internet." if da_thong else "⚠️ Chưa mở thử được từ Internet, đợi 30 giây rồi mới đưa cho Meta.",
        "VIDEO" if p.suffix.lower() in DUOI_VIDEO else "IMAGE")


def dung_chia_se() -> str:
    with _CS_KHOA:
        n = len(_CS["tep"])
        _CS["tep"].clear()
        if _CS["cf"]:
            try:
                _CS["cf"].terminate()
                _CS["cf"].wait(5)
            except Exception:  # noqa: BLE001
                _CS["cf"].kill()
        if _CS["may"]:
            _CS["may"].shutdown()
        if _CS["hen"]:
            _CS["hen"].cancel()
        _CS.update(may=None, cf=None, url="", het=0.0, hen=None)
    return "Đã tắt link tạm (%d tệp)." % n


# ---------------------------------------------------------------- công cụ cho cộng sự
def dang_ky_hub(add) -> None:
    import asyncio

    async def _video(a):
        op = str(a.get("op") or "").strip()
        try:
            if op == "tim":
                return await asyncio.to_thread(tim, str(a.get("tu_khoa") or ""), int(a.get("so") or 10))
            if op == "kiem":
                return await asyncio.to_thread(kiem_chu, a.get("duong_dan"))
            if op == "chuan_hoa":
                return await asyncio.to_thread(chuan_hoa, a.get("duong_dan"), int(a.get("toi_da_mb") or 450))
            if op == "gui_mcp":
                return await asyncio.to_thread(gui_mcp, a.get("duong_dan"), str(a.get("upload_url") or ""), a.get("upload_headers"))
            if op == "chia_se":
                return await asyncio.to_thread(chia_se, a.get("duong_dan"), int(a.get("phut") or 30))
            if op == "dung_chia_se":
                return await asyncio.to_thread(dung_chia_se)
            if op == "gui_api":
                return await asyncio.to_thread(gui_api, a.get("duong_dan"), str(a.get("tk_id") or ""), str(a.get("tieu_de") or ""))
            if op == "trang_thai":
                return await asyncio.to_thread(trang_thai, a.get("video_id"), str(a.get("tk_id") or ""))
            return "LOI: op phải là tim, kiem, chuan_hoa, chia_se, dung_chia_se, gui_mcp, gui_api hoặc trang_thai."
        except (ValueError, Q.LoiNenTang) as e:
            return "LOI: %s" % e

    add("tisa_qc_tai_video",
        "Tải video/ảnh trong máy lên tài khoản quảng cáo Facebook để chạy quảng cáo. op=tim (tìm video gần đây trong máy, tu_khoa), "
        "op=kiem (soát tệp theo chuẩn Meta, trả file_name/mime_type/file_size cho ads_create_upload_url), op=chuan_hoa (nén thành MP4 H.264, không đè gốc), "
        "op=gui_mcp (gửi tệp tới upload_url + upload_headers mà ads_create_upload_url của MCP Meta Ads trả về, tự chia khúc, trả completion_token; "
        "sau đó gọi ads_finalize_upload), op=chia_se (mở link công khai TẠM cho đúng tệp này, tự tắt sau `phut` phút, để đưa vào "
        "ads_creative_upload_media upload_source=URL), op=dung_chia_se (tắt link tạm), op=gui_api (tài khoản Facebook nối bằng API: tải thẳng, trả video_id), op=trang_thai (video_id: processing/ready). "
        "Chỉ gửi tới máy chủ Meta. Tải lên không tiêu tiền, không bật quảng cáo.",
        {"op": {"type": "string", "description": "tim | kiem | chuan_hoa | chia_se | dung_chia_se | gui_mcp | gui_api | trang_thai"},
         "phut": {"type": "integer", "description": "chia_se: số phút link sống, mặc định 30, tối đa 120"},
         "duong_dan": {"type": "string", "description": "Đường dẫn đầy đủ tới tệp trong máy"},
         "tu_khoa": {"type": "string"}, "so": {"type": "integer"},
         "upload_url": {"type": "string", "description": "gui_mcp: upload_url từ ads_create_upload_url"},
         "upload_headers": {"type": "object", "description": "gui_mcp: upload_headers từ ads_create_upload_url, giữ nguyên"},
         "tk_id": {"type": "string", "description": "gui_api/trang_thai: mã tài khoản khi có nhiều tài khoản"},
         "tieu_de": {"type": "string"}, "video_id": {"type": "string"},
         "toi_da_mb": {"type": "integer", "description": "chuan_hoa: dung lượng mục tiêu, mặc định 450"}},
        ["op"], _video, effect="write")
