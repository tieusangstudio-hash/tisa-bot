"""tisa_youtube.py - (V4.73) YouTube bằng API chính thức của Google cho cộng sự Chăm Sóc YouTube.

Làm được qua API: đọc bình luận kênh / video (kể cả đang chờ duyệt), trả lời, kiểm duyệt (cho hiện, giữ lại, từ chối, chặn người),
chat live (tìm chat đang live, đọc, gửi, chặn tạm hoặc vĩnh viễn), số liệu kênh (YouTube Analytics), danh sách video, sửa tiêu đề / mô tả / thẻ video,
sửa mô tả và từ khóa kênh, tải ảnh bìa kênh. KHÔNG làm được qua API (vẫn dùng Trình duyệt TISA): thả tim, ghim bình luận, đổi tên kênh, handle, ảnh đại diện.

Khóa: mỗi kênh một refresh_token, cất chung trong Keychain mục `tisa-bot-youtube` dạng {"kenh": {<channel id>: {...}}, "mac_dinh": <channel id>}.
OAuth client (client_id, client_secret loại Desktop app): mục `tisa-bot-youtube-client`; chưa có thì dùng lại `tisa-bot-drive-client` (cùng dự án Google Cloud,
anh chỉ cần bật thêm YouTube Data API v3 và YouTube Analytics API). Đăng nhập: cổng 127.0.0.1 chờ Google chuyển về, như tisa_drive.

Hạn mức: YouTube Data API mặc định 10.000 điểm mỗi ngày (theo giờ Thái Bình Dương). Đọc 1 điểm, ghi 50 điểm, đọc chat live 5 điểm.
Công cụ tự đếm điểm đã dùng mỗi ngày (ước tính) và giữ dư 1.000 điểm, gần hết thì từ chối việc ghi để không làm hỏng việc khác trong ngày.
Chỉ dùng thư viện chuẩn. Địa chỉ API đổi được bằng TISA_YT_API / TISA_YT_UPLOAD / TISA_YT_ANALYTICS / TISA_YT_TOKEN / TISA_YT_AUTH (kiểm thử dùng máy chủ giả).
"""
from __future__ import annotations

import hashlib
import json
import mimetypes
import os
import re
import socket
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

try:
    import config as _cfg
    STATE_DIR = Path(_cfg.STATE_DIR)
except Exception:  # noqa: BLE001
    STATE_DIR = Path(os.getenv("TISA_STATE_DIR") or Path(__file__).resolve().parent)

DIR = STATE_DIR / "youtube"
DICH_VU = "tisa-bot-youtube"
DICH_VU_CLIENT = "tisa-bot-youtube-client"
DICH_VU_CLIENT_DRIVE = "tisa-bot-drive-client"
API = os.environ.get("TISA_YT_API", "https://www.googleapis.com/youtube/v3")
UPLOAD = os.environ.get("TISA_YT_UPLOAD", "https://www.googleapis.com/upload/youtube/v3")
ANALYTICS = os.environ.get("TISA_YT_ANALYTICS", "https://youtubeanalytics.googleapis.com/v2")
TOKEN_URL = os.environ.get("TISA_YT_TOKEN", "https://oauth2.googleapis.com/token")
AUTH_URL = os.environ.get("TISA_YT_AUTH", "https://accounts.google.com/o/oauth2/v2/auth")
SCOPE = "https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/yt-analytics.readonly"
try:
    HAN_MUC = max(1000, int(os.getenv("TISA_YT_HAN_MUC") or 10000))
except ValueError:
    HAN_MUC = 10000
GIU_DU = 1000
TRAN_TRA_LOI_NGAY = 150          # câu trả lời bình luận + tin chat live mỗi kênh mỗi ngày (một kênh nhỏ, vừa là đủ, và giữ hạn mức cho việc khác)
DIEM = {"doc": 1, "ghi": 50, "chat_doc": 5, "anh_bia": 50}
THU_LAI = 5
_lock = threading.RLock()
_dn: dict = {"ket_qua": "", "kenh": ""}


class LoiYT(Exception):
    pass


def _kc():
    import tisa_keychain
    return tisa_keychain


# ---------------------------------------------------------------- khóa
def _doc_kho() -> dict:
    try:
        d = json.loads(_kc().doc(DICH_VU) or "{}")
    except ValueError:
        d = {}
    d.setdefault("kenh", {})
    return d


def _luu_kho(d: dict) -> bool:
    return bool(_kc().luu(DICH_VU, json.dumps(d, ensure_ascii=False)))


def _client() -> tuple[str, str, str]:
    for dv in (DICH_VU_CLIENT, DICH_VU_CLIENT_DRIVE):
        try:
            c = json.loads(_kc().doc(dv) or "{}")
        except ValueError:
            c = {}
        if c.get("client_id") and c.get("client_secret"):
            return c["client_id"], c["client_secret"], dv
    return "", "", ""


def ds_kenh() -> list:
    d = _doc_kho()
    return [{"id": k, "ten": v.get("ten", ""), "handle": v.get("handle", ""), "mac_dinh": k == d.get("mac_dinh")} for k, v in d["kenh"].items()]


def _chon_kenh(ten_hoac_id: str = "") -> tuple[str, dict]:
    d = _doc_kho()
    if not d["kenh"]:
        raise LoiYT("CHUA_KET_NOI: Chưa nối kênh YouTube nào bằng API. Gọi tisa_youtube_do op=dang_nhap (anh bấm Cho phép trên trang Google, chọn đúng kênh). "
                    "Trong lúc chưa nối, làm bằng Trình duyệt TISA như cũ.")
    q = str(ten_hoac_id or "").strip().lower().lstrip("@")
    if q:
        for k, v in d["kenh"].items():
            if q in (k.lower(), str(v.get("ten", "")).lower(), str(v.get("handle", "")).lower().lstrip("@")):
                return k, v
        raise LoiYT("LOI: không có kênh \"%s\" trong các kênh đã nối: %s." % (ten_hoac_id, ", ".join("%s (%s)" % (v.get("ten"), k) for k, v in d["kenh"].items())))
    k = d.get("mac_dinh") if d.get("mac_dinh") in d["kenh"] else next(iter(d["kenh"]))
    return k, d["kenh"][k]


# ---------------------------------------------------------------- hạn mức (ước tính, theo ngày giờ Thái Bình Dương như Google)
TEP_DIEM = DIR / "han-muc.json"


def _ngay_google() -> str:
    try:
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo("America/Los_Angeles")).strftime("%Y-%m-%d")
    except Exception:  # noqa: BLE001
        return (datetime.now(timezone.utc) - timedelta(hours=8)).strftime("%Y-%m-%d")


def _doc_diem() -> dict:
    try:
        d = json.loads(TEP_DIEM.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        d = {}
    if d.get("ngay") != _ngay_google():
        d = {"ngay": _ngay_google(), "diem": 0, "tra_loi": {}}
    return d


def _ghi_diem(d: dict) -> None:
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        TEP_DIEM.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def _tieu_diem(n: int, kenh: str = "", tra_loi: bool = False) -> None:
    with _lock:
        d = _doc_diem()
        d["diem"] = int(d.get("diem") or 0) + int(n)
        if tra_loi and kenh:
            d["tra_loi"][kenh] = int(d["tra_loi"].get(kenh) or 0) + 1
        _ghi_diem(d)


def _kiem_diem(n: int, kenh: str = "", tra_loi: bool = False) -> None:
    with _lock:
        d = _doc_diem()
    if int(d.get("diem") or 0) + n > HAN_MUC - GIU_DU:
        raise LoiYT("HET_HAN_MUC: Hôm nay đã dùng khoảng %d/%d điểm hạn mức YouTube API (giữ dư %d). Ngừng việc ghi bằng API đến 14 hoặc 15 giờ chiều giờ Việt Nam "
                    "(Google đặt lại hạn mức lúc nửa đêm giờ Thái Bình Dương). Việc gấp thì làm bằng Trình duyệt TISA, vẫn trong trần gửi." % (d.get("diem", 0), HAN_MUC, GIU_DU))
    if tra_loi and int(d["tra_loi"].get(kenh) or 0) >= TRAN_TRA_LOI_NGAY:
        raise LoiYT("TRAN_GUI_MXH: Kênh này đã gửi %d câu trả lời và tin chat qua API hôm nay (trần %d). Dừng gửi, gom câu còn lại vào danh sách chờ cho anh." % (
            d["tra_loi"].get(kenh), TRAN_TRA_LOI_NGAY))


# ---------------------------------------------------------------- HTTP
def _http(method: str, url: str, headers: dict | None = None, data: bytes | None = None, timeout: int = 60):
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers or {}), e.read() or b""


_LY_DO = {
    "quotaExceeded": "HET_HAN_MUC: Google báo đã hết hạn mức YouTube API hôm nay. Ngừng việc API đến khi Google đặt lại (khoảng 14-15 giờ chiều giờ Việt Nam).",
    "commentsDisabled": "Video này đã tắt bình luận.",
    "forbidden": "Tài khoản không có quyền làm việc này trên kênh hoặc video này.",
    "insufficientPermissions": "Quyền đã cấp chưa đủ: đăng nhập lại (op=dang_nhap) và tick đủ các ô quyền trên trang Google.",
    "liveChatEnded": "Buổi live đã kết thúc, chat đã đóng.",
    "liveChatDisabled": "Buổi live này tắt chat.",
    "rateLimitExceeded": "Gửi quá nhanh, Google tạm chặn. Dừng gửi vài phút.",
    "processingFailure": "YouTube xử lý lỗi, thử lại sau ít phút.",
    "accessNotConfigured": "Dự án Google Cloud chưa bật API này: vào console.cloud.google.com > APIs & Services > Library, bật YouTube Data API v3 và YouTube Analytics API.",
    "SERVICE_DISABLED": "Dự án Google Cloud chưa bật API này: vào console.cloud.google.com > APIs & Services > Library, bật YouTube Data API v3 và YouTube Analytics API.",
}


class YT:
    def __init__(self, kenh_id: str, k: dict):
        self.kenh = kenh_id
        self._k = k
        self._tok = ""
        self._het = 0.0

    def token(self) -> str:
        if self._tok and time.time() < self._het - 60:
            return self._tok
        k = self._k
        body = urllib.parse.urlencode({"client_id": k["client_id"], "client_secret": k["client_secret"], "refresh_token": k["refresh_token"],
                                       "grant_type": "refresh_token"}).encode()
        st, _, raw = _http("POST", TOKEN_URL, {"Content-Type": "application/x-www-form-urlencoded"}, body, 30)
        try:
            d = json.loads(raw or b"{}")
        except ValueError:
            d = {}
        if st != 200 or not d.get("access_token"):
            raise LoiYT("LOI_DANG_NHAP: Google từ chối làm mới quyền cho kênh %s (%s). Ứng dụng Google còn ở chế độ thử nghiệm thì quyền tự hết sau 7 ngày: "
                        "gọi op=dang_nhap để anh bấm Cho phép lại." % (k.get("ten") or self.kenh, d.get("error") or st))
        self._tok, self._het = d["access_token"], time.time() + int(d.get("expires_in") or 3600)
        return self._tok

    def goi(self, method: str, url: str, *, params=None, body=None, data=None, headers=None, diem: int = 1, timeout: int = 60) -> dict:
        if params:
            url += ("&" if "?" in url else "?") + urllib.parse.urlencode({k: v for k, v in params.items() if v not in (None, "")})
        st, raw = 0, b""
        for lan in range(THU_LAI):
            h = {"Authorization": "Bearer " + self.token()}
            h.update(headers or {})
            payload = data
            if body is not None:
                payload = json.dumps(body).encode()
                h["Content-Type"] = "application/json; charset=UTF-8"
            try:
                st, _, raw = _http(method, url, h, payload, timeout)
            except (urllib.error.URLError, socket.timeout, ConnectionError, OSError):
                st, raw = 599, b""
            if st == 401 and lan == 0:
                self._tok = ""
                continue
            if st in (500, 502, 503, 504, 599):
                time.sleep(min(0.5 * (2 ** lan), 8))
                continue
            break
        if url.startswith(API) or url.startswith(UPLOAD):
            _tieu_diem(diem)
        try:
            d = json.loads(raw or b"{}")
        except ValueError:
            d = {}
        if st >= 400:
            e = d.get("error") or {}
            ly = ""
            for x in (e.get("errors") or []) + (e.get("details") or []):
                ly = str(x.get("reason") or "")
                if ly:
                    break
            if ly == "quotaExceeded":
                with _lock:
                    dd = _doc_diem()
                    dd["diem"] = HAN_MUC
                    _ghi_diem(dd)
            raise LoiYT("LOI_YOUTUBE %s%s: %s" % (st, (" " + ly) if ly else "", _LY_DO.get(ly) or str(e.get("message") or raw[:200])[:240]))
        return d


def _ket_noi(ten_hoac_id: str = "") -> YT:
    k, v = _chon_kenh(ten_hoac_id)
    return YT(k, v)


# ---------------------------------------------------------------- đăng nhập (một kênh mỗi lần; tài khoản nhiều kênh thì Google hỏi chọn kênh)
def dang_nhap_bat_dau(chuyen_huong_cong: int = 0, tgian_cho: int = 300) -> dict:
    client_id, client_secret, nguon = _client()
    if not client_id:
        raise LoiYT("THIEU_CLIENT: Chưa có OAuth client Google (client_id, client_secret). Giao Đạt Đấu Nối làm theo dq-ho-tro-ket-noi phần YouTube: "
                    "tạo OAuth client loại Desktop app, cất vào Keychain mục %s." % DICH_VU_CLIENT)
    state = hashlib.sha1(os.urandom(16)).hexdigest()[:20]
    kc = _kc()

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):  # noqa: D401
            pass

        def do_GET(self):  # noqa: N802
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            ok, ten = False, ""
            if q.get("state", [""])[0] == state and q.get("code"):
                body = urllib.parse.urlencode({"code": q["code"][0], "client_id": client_id, "client_secret": client_secret,
                                               "redirect_uri": "http://127.0.0.1:%d" % self.server.server_port, "grant_type": "authorization_code"}).encode()
                st, _, raw = _http("POST", TOKEN_URL, {"Content-Type": "application/x-www-form-urlencoded"}, body, 30)
                try:
                    d = json.loads(raw or b"{}")
                except ValueError:
                    d = {}
                if st == 200 and d.get("refresh_token") and d.get("access_token"):
                    st2, _, raw2 = _http("GET", API + "/channels?part=snippet&mine=true", {"Authorization": "Bearer " + d["access_token"]}, None, 30)
                    _tieu_diem(1)
                    try:
                        ch = (json.loads(raw2 or b"{}").get("items") or [{}])[0]
                    except ValueError:
                        ch = {}
                    if st2 == 200 and ch.get("id"):
                        sn = ch.get("snippet") or {}
                        ten = sn.get("title", "")
                        with _lock:
                            kho = _doc_kho()
                            kho["kenh"][ch["id"]] = {"ten": ten, "handle": sn.get("customUrl", ""), "client_id": client_id, "client_secret": client_secret,
                                                     "refresh_token": d["refresh_token"], "luc": time.strftime("%Y-%m-%d %H:%M"), "client_tu": nguon}
                            kho.setdefault("mac_dinh", ch["id"])
                            if kho["mac_dinh"] not in kho["kenh"]:
                                kho["mac_dinh"] = ch["id"]
                            ok = _luu_kho(kho)
                        _dn["kenh"] = ten
                    else:
                        _dn["loi"] = "Tài khoản Google này chưa có kênh YouTube, hoặc dự án chưa bật YouTube Data API v3."
                _dn["ket_qua"] = "ok" if ok else "that_bai"
            else:
                _dn["ket_qua"] = "that_bai"
                _dn["loi"] = str(q.get("error", [""])[0])
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(("<h3>%s</h3>" % (("Xong, đã nối kênh %s. Anh quay lại TISA BOT." % ten) if ok else "Chưa nối được, quay lại TISA BOT xem lý do.")).encode())

    sv = HTTPServer(("127.0.0.1", chuyen_huong_cong), H)
    port = sv.server_port
    _dn.update({"ket_qua": "cho", "kenh": "", "loi": ""})

    def chay():
        sv.timeout = 1.0
        t0 = time.time()
        while _dn["ket_qua"] == "cho" and time.time() - t0 < tgian_cho:
            sv.handle_request()
        if _dn["ket_qua"] == "cho":
            _dn["ket_qua"] = "het_gio"
        sv.server_close()

    threading.Thread(target=chay, daemon=True, name="tisa-youtube-dn").start()
    url = AUTH_URL + "?" + urllib.parse.urlencode({"client_id": client_id, "redirect_uri": "http://127.0.0.1:%d" % port, "response_type": "code", "scope": SCOPE,
                                                    "access_type": "offline", "prompt": "consent select_account", "include_granted_scopes": "true", "state": state})
    return {"url": url, "cong": port, "client_tu": nguon}


# ---------------------------------------------------------------- việc
def _ngan(s: str, n: int = 300) -> str:
    return re.sub(r"\s+", " ", str(s or "")).strip()[:n]


def _phan_loai(text: str) -> str:
    try:
        import tisa_truc_live as TL
        return TL.phan_loai(text, [])[0]
    except Exception:  # noqa: BLE001
        return ""


def binh_luan(y: YT, a: dict) -> dict:
    so = max(1, min(100, int(a.get("so") or 30)))
    p = {"part": "snippet,replies", "maxResults": so, "order": "time", "textFormat": "plainText"}
    if a.get("video"):
        p["videoId"] = _ma_video(str(a["video"]))
    else:
        p["allThreadsRelatedToChannelId"] = y.kenh
    if a.get("cho_duyet"):
        p["moderationStatus"] = "heldForReview"
    if a.get("tu_khoa"):
        p["searchTerms"] = str(a["tu_khoa"])[:100]
    if a.get("trang"):
        p["pageToken"] = str(a["trang"])
    d = y.goi("GET", API + "/commentThreads", params=p, diem=1)
    ra = []
    for i, t in enumerate(d.get("items") or [], 1):
        top = ((t.get("snippet") or {}).get("topLevelComment") or {})
        s = top.get("snippet") or {}
        tra = [r for r in ((t.get("replies") or {}).get("comments") or []) if ((r.get("snippet") or {}).get("authorChannelId") or {}).get("value") == y.kenh]
        cua_minh = ((s.get("authorChannelId") or {}).get("value") == y.kenh)
        ra.append({"so": i, "ma": top.get("id") or t.get("id"), "video": s.get("videoId") or (t.get("snippet") or {}).get("videoId", ""),
                   "ten": _ngan(s.get("authorDisplayName"), 60), "noi_dung": _ngan(s.get("textDisplay") or s.get("textOriginal"), 400),
                   "luc": str(s.get("publishedAt") or "")[:16].replace("T", " "), "thich": s.get("likeCount", 0),
                   "so_tra_loi": (t.get("snippet") or {}).get("totalReplyCount", 0), "kenh_da_tra_loi": bool(tra) or cua_minh, "cua_kenh": cua_minh,
                   "nhan": _phan_loai(s.get("textOriginal") or s.get("textDisplay") or "")})
    out = {"kenh": y._k.get("ten"), "so_binh_luan": len(ra), "binh_luan": ra, "trang_sau": d.get("nextPageToken", "")}
    if a.get("chua_tra_loi"):
        out["binh_luan"] = [x for x in ra if not x["kenh_da_tra_loi"]]
        out["so_binh_luan"] = len(out["binh_luan"])
    return out


def _ma_video(s: str) -> str:
    s = str(s or "").strip()
    m = re.search(r"(?:v=|youtu\.be/|/live/|/shorts/|/embed/)([A-Za-z0-9_-]{11})", s)
    return m.group(1) if m else s


def tra_loi(y: YT, ma: str, text: str) -> dict:
    d = y.goi("POST", API + "/comments", params={"part": "snippet"}, body={"snippet": {"parentId": ma, "textOriginal": text}}, diem=DIEM["ghi"])
    _tieu_diem(0, y.kenh, tra_loi=True)
    return {"da_tra_loi": True, "ma_tra_loi": d.get("id", ""), "cho_binh_luan": ma}


def kiem_duyet(y: YT, ma: str, trang_thai: str, chan: bool) -> dict:
    p = {"id": ma, "moderationStatus": trang_thai}
    if chan and trang_thai == "rejected":
        p["banAuthor"] = "true"
    y.goi("POST", API + "/comments/setModerationStatus", params=p, diem=DIEM["ghi"])
    return {"ok": True, "binh_luan": ma, "trang_thai": trang_thai, "chan_nguoi_viet": bool(chan and trang_thai == "rejected")}


def tim_chat_live(y: YT, video: str = "") -> dict:
    if video:
        d = y.goi("GET", API + "/videos", params={"part": "snippet,liveStreamingDetails", "id": _ma_video(video)}, diem=1)
        it = (d.get("items") or [{}])[0]
        lc = (it.get("liveStreamingDetails") or {}).get("activeLiveChatId", "")
        return {"video": it.get("id", _ma_video(video)), "tieu_de": (it.get("snippet") or {}).get("title", ""), "live_chat": lc,
                "dang_live": bool(lc), "ghi_chu": "" if lc else "Video này không có chat live đang mở (chưa live, đã hết live, hoặc tắt chat)."}
    d = y.goi("GET", API + "/liveBroadcasts", params={"part": "snippet,status", "broadcastStatus": "active", "broadcastType": "all", "maxResults": 5}, diem=1)
    ds = [{"video": b.get("id"), "tieu_de": (b.get("snippet") or {}).get("title", ""), "live_chat": (b.get("snippet") or {}).get("liveChatId", "")} for b in d.get("items") or []]
    return {"dang_live": ds, "ghi_chu": "" if ds else "Kênh không có buổi live nào đang phát."}


TEP_CHAT = DIR / "chat-live-trang.json"


def doc_chat(y: YT, live_chat: str) -> dict:
    try:
        tt = json.loads(TEP_CHAT.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        tt = {}
    p = {"liveChatId": live_chat, "part": "snippet,authorDetails", "maxResults": 200}
    if tt.get(live_chat):
        p["pageToken"] = tt[live_chat]
    d = y.goi("GET", API + "/liveChat/messages", params=p, diem=DIEM["chat_doc"])
    tt[live_chat] = d.get("nextPageToken", "")
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        TEP_CHAT.write_text(json.dumps(tt), encoding="utf-8")
    except OSError:
        pass
    ra = []
    for m in d.get("items") or []:
        s, au = m.get("snippet") or {}, m.get("authorDetails") or {}
        if au.get("channelId") == y.kenh:
            continue
        ra.append({"ma": m.get("id"), "ten": _ngan(au.get("displayName"), 60), "kenh_nguoi": au.get("channelId", ""), "noi_dung": _ngan(s.get("displayMessage"), 300),
                   "loai": s.get("type", ""), "luc": str(s.get("publishedAt") or "")[11:19], "nhan": _phan_loai(s.get("displayMessage") or "")})
    cho = int(d.get("pollingIntervalMillis") or 5000)
    return {"tin_moi": ra, "so": len(ra), "doc_lai_sau_giay": max(10, round(cho / 1000)),
            "ghi_chu": "Mỗi lần đọc tốn 5 điểm hạn mức. Trực cả buổi nên đọc bằng Trình duyệt TISA (op=doc_live, không tốn hạn mức), API dùng để gửi và chặn."}


def gui_chat(y: YT, live_chat: str, text: str) -> dict:
    d = y.goi("POST", API + "/liveChat/messages", params={"part": "snippet"},
              body={"snippet": {"liveChatId": live_chat, "type": "textMessageEvent", "textMessageDetails": {"messageText": text}}}, diem=DIEM["ghi"])
    _tieu_diem(0, y.kenh, tra_loi=True)
    return {"da_gui": True, "ma": d.get("id", "")}


def chan_chat(y: YT, live_chat: str, kenh_nguoi: str, giay: int) -> dict:
    sn = {"liveChatId": live_chat, "type": "temporary" if giay > 0 else "permanent", "bannedUserDetails": {"channelId": kenh_nguoi}}
    if giay > 0:
        sn["banDurationSeconds"] = int(giay)
    y.goi("POST", API + "/liveChat/bans", params={"part": "snippet"}, body={"snippet": sn}, diem=DIEM["ghi"])
    return {"ok": True, "chan": kenh_nguoi, "kieu": "tạm %d giây" % giay if giay > 0 else "vĩnh viễn trong chat của kênh"}


def tim_nguoi_chat(y: YT, live_chat: str, ten: str) -> str:
    d = y.goi("GET", API + "/liveChat/messages", params={"liveChatId": live_chat, "part": "authorDetails", "maxResults": 500}, diem=DIEM["chat_doc"])
    q = str(ten or "").strip().lower().lstrip("@")
    for m in reversed(d.get("items") or []):
        au = m.get("authorDetails") or {}
        if str(au.get("displayName") or "").strip().lower().lstrip("@") == q:
            return au.get("channelId", "")
    return ""


def so_lieu(y: YT, ngay: int) -> dict:
    ngay = max(1, min(365, int(ngay or 28)))
    den = datetime.now().date() - timedelta(days=1)
    tu = den - timedelta(days=ngay - 1)
    ch = y.goi("GET", API + "/channels", params={"part": "statistics,snippet", "id": y.kenh}, diem=1)
    st = ((ch.get("items") or [{}])[0].get("statistics") or {})
    out = {"kenh": y._k.get("ten"), "tu": str(tu), "den": str(den), "tong_hien_tai": {"nguoi_dang_ky": st.get("subscriberCount"), "luot_xem": st.get("viewCount"), "so_video": st.get("videoCount")}}
    chi = "views,estimatedMinutesWatched,averageViewDuration,subscribersGained,subscribersLost,likes,comments,shares"
    try:
        r = y.goi("GET", ANALYTICS + "/reports", params={"ids": "channel==MINE", "startDate": str(tu), "endDate": str(den), "metrics": chi}, diem=0)
        hang = (r.get("rows") or [[0] * 8])[0]
        out["trong_ky"] = dict(zip(["luot_xem", "phut_xem", "giay_xem_tb", "dang_ky_moi", "huy_dang_ky", "thich", "binh_luan", "chia_se"], hang))
        r2 = y.goi("GET", ANALYTICS + "/reports", params={"ids": "channel==MINE", "startDate": str(tu), "endDate": str(den), "metrics": "views,estimatedMinutesWatched,subscribersGained",
                                                          "dimensions": "video", "sort": "-views", "maxResults": 10}, diem=0)
        top = r2.get("rows") or []
        ten_vid = {}
        if top:
            v = y.goi("GET", API + "/videos", params={"part": "snippet", "id": ",".join(x[0] for x in top)}, diem=1)
            ten_vid = {x["id"]: (x.get("snippet") or {}).get("title", "") for x in v.get("items") or []}
        out["video_noi_bat"] = [{"video": x[0], "tieu_de": ten_vid.get(x[0], ""), "luot_xem": x[1], "phut_xem": x[2], "dang_ky_moi": x[3]} for x in top]
        r3 = y.goi("GET", ANALYTICS + "/reports", params={"ids": "channel==MINE", "startDate": str(tu), "endDate": str(den), "metrics": "views",
                                                          "dimensions": "insightTrafficSourceType", "sort": "-views"}, diem=0)
        out["nguon_xem"] = {x[0]: x[1] for x in r3.get("rows") or []}
    except LoiYT as e:
        out["loi_so_lieu"] = str(e)
    return out


def video_ds(y: YT, so: int) -> dict:
    ch = y.goi("GET", API + "/channels", params={"part": "contentDetails", "id": y.kenh}, diem=1)
    up = (((ch.get("items") or [{}])[0].get("contentDetails") or {}).get("relatedPlaylists") or {}).get("uploads", "")
    if not up:
        return {"video": [], "ghi_chu": "Kênh chưa có video."}
    pl = y.goi("GET", API + "/playlistItems", params={"part": "contentDetails", "playlistId": up, "maxResults": max(1, min(50, int(so or 20)))}, diem=1)
    ids = [x["contentDetails"]["videoId"] for x in pl.get("items") or [] if x.get("contentDetails")]
    if not ids:
        return {"video": []}
    v = y.goi("GET", API + "/videos", params={"part": "snippet,statistics,status", "id": ",".join(ids)}, diem=1)
    return {"video": [{"video": x["id"], "tieu_de": (x.get("snippet") or {}).get("title", ""), "dang_luc": str((x.get("snippet") or {}).get("publishedAt", ""))[:10],
                       "che_do": (x.get("status") or {}).get("privacyStatus", ""), "luot_xem": (x.get("statistics") or {}).get("viewCount"),
                       "binh_luan": (x.get("statistics") or {}).get("commentCount"), "live": (x.get("snippet") or {}).get("liveBroadcastContent", "")} for x in v.get("items") or []]}


def video_sua(y: YT, ma: str, a: dict) -> dict:
    v = y.goi("GET", API + "/videos", params={"part": "snippet", "id": _ma_video(ma)}, diem=1)
    it = (v.get("items") or [None])[0]
    if not it:
        raise LoiYT("LOI: không thấy video %s trên kênh." % ma)
    sn = it["snippet"]
    cu = {"tieu_de": sn.get("title", ""), "mo_ta": sn.get("description", "")[:300], "the": sn.get("tags", [])}
    moi = {"title": sn.get("title", ""), "description": sn.get("description", ""), "categoryId": sn.get("categoryId", "22"), "tags": sn.get("tags", [])}
    for k_a, k_y in (("tieu_de", "title"), ("mo_ta", "description")):
        if a.get(k_a) is not None and str(a.get(k_a)) != "":
            moi[k_y] = str(a[k_a])
    if a.get("the") is not None and str(a.get("the")) != "":
        moi["tags"] = [x.strip() for x in str(a["the"]).split(",") if x.strip()][:30]
    for k in ("defaultLanguage", "defaultAudioLanguage"):
        if sn.get(k):
            moi[k] = sn[k]
    if len(moi["title"]) > 100:
        raise LoiYT("LOI: tiêu đề YouTube tối đa 100 ký tự (đang %d)." % len(moi["title"]))
    y.goi("PUT", API + "/videos", params={"part": "snippet"}, body={"id": it["id"], "snippet": moi}, diem=DIEM["ghi"])
    return {"ok": True, "video": it["id"], "truoc": cu, "sau": {"tieu_de": moi["title"], "mo_ta": moi["description"][:300], "the": moi["tags"]}}


def kenh_sua(y: YT, a: dict) -> dict:
    ch = y.goi("GET", API + "/channels", params={"part": "brandingSettings", "id": y.kenh}, diem=1)
    bs = ((ch.get("items") or [{}])[0].get("brandingSettings") or {})
    c = dict(bs.get("channel") or {})
    truoc = {"mo_ta": c.get("description", ""), "tu_khoa": c.get("keywords", "")}
    if a.get("mo_ta") is not None and str(a.get("mo_ta")) != "":
        if len(str(a["mo_ta"])) > 1000:
            raise LoiYT("LOI: mô tả kênh tối đa 1.000 ký tự.")
        c["description"] = str(a["mo_ta"])
    if a.get("tu_khoa") is not None and str(a.get("tu_khoa")) != "":
        c["keywords"] = str(a["tu_khoa"])[:500]
    giu = {k: c[k] for k in ("description", "keywords", "defaultLanguage", "country", "unsubscribedTrailer") if c.get(k)}
    body = {"id": y.kenh, "brandingSettings": {"channel": giu}}
    if (bs.get("image") or {}).get("bannerExternalUrl"):
        body["brandingSettings"]["image"] = {"bannerExternalUrl": bs["image"]["bannerExternalUrl"]}
    y.goi("PUT", API + "/channels", params={"part": "brandingSettings"}, body=body, diem=DIEM["ghi"])
    return {"ok": True, "truoc": truoc, "sau": {"mo_ta": giu.get("description", ""), "tu_khoa": giu.get("keywords", "")},
            "ghi_chu": "Tên kênh, handle và ảnh đại diện không đổi được qua API: làm bằng Trình duyệt TISA trong YouTube Studio."}


def anh_bia(y: YT, duong_dan: str) -> dict:
    f = Path(str(duong_dan or "")).expanduser()
    if not f.is_file():
        raise LoiYT("LOI: không thấy tệp ảnh %s." % f)
    if f.stat().st_size > 6 * 1024 * 1024:
        raise LoiYT("LOI: ảnh bìa YouTube tối đa 6 MB.")
    mime = mimetypes.guess_type(str(f))[0] or "image/png"
    if mime not in ("image/png", "image/jpeg"):
        raise LoiYT("LOI: ảnh bìa phải là PNG hoặc JPG (2560x1440 khuyên dùng, tối thiểu 2048x1152).")
    d = y.goi("POST", UPLOAD + "/channelBanners/insert", params={"uploadType": "media"}, data=f.read_bytes(), headers={"Content-Type": mime}, diem=DIEM["anh_bia"], timeout=120)
    url = d.get("url", "")
    if not url:
        raise LoiYT("LOI: YouTube không trả địa chỉ ảnh bìa.")
    ch = y.goi("GET", API + "/channels", params={"part": "brandingSettings", "id": y.kenh}, diem=1)
    c = (((ch.get("items") or [{}])[0].get("brandingSettings") or {}).get("channel") or {})
    giu = {k: c[k] for k in ("description", "keywords", "defaultLanguage", "country", "unsubscribedTrailer") if c.get(k)}
    y.goi("PUT", API + "/channels", params={"part": "brandingSettings"}, body={"id": y.kenh, "brandingSettings": {"channel": giu, "image": {"bannerExternalUrl": url}}},
          diem=DIEM["ghi"])
    return {"ok": True, "anh": f.name, "ghi_chu": "YouTube cần vài phút để ảnh bìa mới hiện ở trang kênh. Kiểm lại bằng trình duyệt sau 5 phút."}


# ---------------------------------------------------------------- công cụ cho hub: tisa_youtube_do
TEP_NK = DIR / "youtube-nhat-ky.jsonl"
_OP_DOC = ("trang_thai", "kenh", "binh_luan", "tim_live", "doc_chat", "so_lieu", "video", "dang_nhap_xem")
_OP_GHI = ("tra_loi", "kiem_duyet", "gui_chat", "chan_chat", "video_sua", "kenh_sua", "anh_bia", "dang_nhap", "chon_kenh", "bo_kenh")


def _nk(kenh: str, op: str, kq: str, tom_tat: str = "") -> None:
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        with open(TEP_NK, "a", encoding="utf-8") as f:
            f.write(json.dumps({"luc": time.strftime("%Y-%m-%d %H:%M:%S"), "kenh": kenh[:40], "op": op, "ket_qua": kq[:40], "tom_tat": tom_tat[:160]}, ensure_ascii=False) + "\n")
    except OSError:
        pass


def _muc() -> str:
    try:
        import tisa_browser as B
        return B.muc_hien_tai()
    except Exception:  # noqa: BLE001
        return "quan_trong"


def _duyet(a: dict, op: str, mo_ta: str):
    """None = được làm; chuỗi CAN_DUYET = chờ anh bấm Duyệt. Dùng chung mức tự động và thẻ duyệt của Trình duyệt TISA (Toàn quyền thì tự làm)."""
    try:
        import tisa_browser as B
    except Exception:  # noqa: BLE001
        return "LOI: thiếu mô-đun duyệt."
    if B.muc_hien_tai() == "toan_quyen":
        return None
    nc = {"host": "YouTube API", "url": "", "tag": "", "ten": mo_ta[:100], "tieu_de": "youtube"}
    if B.dung_duyet(str(a.get("duyet_id") or ""), "youtube_" + op, nc):
        return None
    k = B.xin_duyet("youtube_" + op, nc, mo_ta)
    return ("CAN_DUYET: %s. Anh phải bấm Duyệt trong TISA BOT (thẻ duyệt hiện đúng nội dung). Nói rõ với anh rồi gọi lại đúng lệnh này với duyet_id=\"%s\" sau khi anh duyệt. "
            "Chưa duyệt thì KHÔNG làm." % (mo_ta, k))


def _tom(d) -> str:
    return json.dumps(d, ensure_ascii=False)[:6000]


def _cho_phep(turn, op: str) -> tuple[bool, str, str]:
    """Anh nhắn từ dashboard / Zalo của anh: làm hết (việc ghi vẫn theo mức duyệt). Việc nền anh giao trên bảng: chỉ đọc; trả lời được khi anh đang để Toàn quyền."""
    try:
        import tisa_mo_khoa as MK
        ok, kenh, ly = MK.kiem_kenh(turn)
    except Exception:  # noqa: BLE001
        return False, "không rõ", "Thiếu mô-đun kiểm kênh."
    if ok:
        return True, kenh, ""
    viec_nen = isinstance(turn, dict) and str(turn.get("job") or "").startswith("kanban:") and not turn.get("bot_id")
    if viec_nen and (op in _OP_DOC or (op in ("tra_loi", "gui_chat") and _muc() == "toan_quyen")):
        return True, "việc nền " + str(turn.get("job"))[:30], ""
    return False, kenh, ly


def thuc_hien(a: dict, turn) -> str:
    op = str(a.get("op") or "trang_thai").lower()
    ok, kenh_goi, ly = _cho_phep(turn, op)
    if not ok:
        _nk(kenh_goi, op, "từ chối", ly[:80])
        return ("TU_CHOI: Việc YouTube này chỉ làm khi chính anh nhắn từ dashboard TISA BOT hoặc Zalo của anh (việc nền trên bảng chỉ được đọc; "
                "trả lời được khi anh để Toàn quyền). %s" % ly)
    try:
        if op == "trang_thai":
            cid, _, nguon = _client()
            dd = _doc_diem()
            return _tom({"co_oauth_client": bool(cid), "client_tu": nguon, "kenh_da_noi": ds_kenh(), "han_muc_hom_nay": {"da_dung_uoc_tinh": dd.get("diem", 0), "tong": HAN_MUC,
                         "tra_loi_moi_kenh": dd.get("tra_loi", {}), "tran_tra_loi_kenh_ngay": TRAN_TRA_LOI_NGAY},
                         "khong_lam_duoc_qua_api": "thả tim, ghim bình luận, đổi tên kênh, handle, ảnh đại diện: dùng Trình duyệt TISA"})
        if op == "dang_nhap":
            k = _duyet(a, "dang_nhap", "Cho TISA BOT quyền quản lý bình luận, chat live, video và xem số liệu của kênh YouTube (OAuth, khóa cất trong Keychain)")
            if k:
                return k
            r = dang_nhap_bat_dau()
            _nk(kenh_goi, op, "bắt đầu", r.get("client_tu", ""))
            return ("Mở địa chỉ này bằng Trình duyệt TISA của ĐÚNG tài khoản Google sở hữu kênh (tisa_browser_look op=open url=...). Trên trang Google: chọn tài khoản, "
                    "chọn đúng KÊNH nếu tài khoản có nhiều kênh, tick đủ các ô quyền, bấm Cho phép. Gặp \"Google chưa xác minh ứng dụng này\" thì bấm Nâng cao rồi "
                    "Đi tới (ứng dụng của chính anh). Đây là bước người thật làm: gọi tisa_browser_do op=wait_user ly_do=\"bấm Cho phép trên trang Google\". "
                    "Xong gọi tisa_youtube_do op=dang_nhap_xem. Địa chỉ (hết hạn sau 5 phút): %s" % r["url"])
        if op == "dang_nhap_xem":
            kq = _dn.get("ket_qua") or "chua_bat_dau"
            return {"ok": "Đã nối kênh YouTube \"%s\" (khóa nằm trong Keychain). Kênh khác thì gọi op=dang_nhap lần nữa và chọn kênh đó." % _dn.get("kenh"),
                    "cho": "Đang chờ anh bấm Cho phép trên trang Google.",
                    "that_bai": "Chưa nối được: %s Gọi op=dang_nhap làm lại." % (_dn.get("loi") or "Google không trả mã hoặc mã sai."),
                    "het_gio": "Hết giờ chờ. Gọi op=dang_nhap làm lại.", "chua_bat_dau": "Chưa bắt đầu đăng nhập."}.get(kq, kq)
        if op == "kenh":
            return _tom({"kenh_da_noi": ds_kenh()})
        if op == "chon_kenh":
            k, v = _chon_kenh(str(a.get("kenh") or ""))
            with _lock:
                d = _doc_kho()
                d["mac_dinh"] = k
                _luu_kho(d)
            return "Kênh mặc định giờ là \"%s\" (%s)." % (v.get("ten"), k)
        if op == "bo_kenh":
            k, v = _chon_kenh(str(a.get("kenh") or ""))
            m = _duyet(a, "bo_kenh", "Gỡ kết nối API của kênh YouTube \"%s\" khỏi TISA BOT (không ảnh hưởng kênh)" % v.get("ten"))
            if m:
                return m
            with _lock:
                d = _doc_kho()
                d["kenh"].pop(k, None)
                if d.get("mac_dinh") == k:
                    d["mac_dinh"] = next(iter(d["kenh"]), "")
                _luu_kho(d)
            return "Đã gỡ kết nối kênh \"%s\". Muốn thu hồi hẳn quyền thì anh vào myaccount.google.com/permissions." % v.get("ten")
        if op not in _OP_DOC + _OP_GHI:
            return ("LOI: op của tisa_youtube_do: trang_thai, dang_nhap, dang_nhap_xem, kenh, chon_kenh, bo_kenh, binh_luan, tra_loi, kiem_duyet, tim_live, doc_chat, gui_chat, "
                    "chan_chat, so_lieu, video, video_sua, kenh_sua, anh_bia.")
        y = _ket_noi(str(a.get("kenh") or ""))
        ten_kenh = str(y._k.get("ten") or y.kenh)
        if op == "binh_luan":
            r = binh_luan(y, a)
            _nk(kenh_goi, op, "ok", "%d bình luận" % r["so_binh_luan"])
            return _tom(r)
        if op == "tra_loi":
            ma, text = str(a.get("ma") or "").strip(), str(a.get("text") or "").strip()
            if not ma or not text:
                return "LOI: op=tra_loi cần ma=<mã bình luận từ op=binh_luan> và text=<câu trả lời>."
            if len(text) > 1000:
                return "LOI: câu trả lời quá dài (%d ký tự). Viết 2 đến 3 câu." % len(text)
            _kiem_diem(DIEM["ghi"], y.kenh, tra_loi=True)
            k = _duyet(a, "tra_loi", "Trả lời bình luận YouTube trên kênh %s: %s" % (ten_kenh, text[:70]))
            if k:
                return k
            r = tra_loi(y, ma, text)
            _nk(kenh_goi, op, "ok", text[:80])
            return _tom(r)
        if op == "kiem_duyet":
            ma, tt = str(a.get("ma") or "").strip(), str(a.get("trang_thai") or "").strip()
            tt = {"hien": "published", "cho_duyet": "heldForReview", "giu": "heldForReview", "tu_choi": "rejected", "an": "rejected"}.get(tt, tt)
            if not ma or tt not in ("published", "heldForReview", "rejected"):
                return "LOI: op=kiem_duyet cần ma=<mã bình luận> và trang_thai=hien|cho_duyet|tu_choi [chan=true để chặn người viết khỏi kênh]."
            _kiem_diem(DIEM["ghi"])
            mo = {"published": "Cho hiện", "heldForReview": "Giữ lại chờ duyệt", "rejected": "Từ chối (ẩn)"}[tt]
            k = _duyet(a, "kiem_duyet", "%s bình luận %s trên kênh %s%s" % (mo, ma[:16], ten_kenh, " VÀ CHẶN người viết" if a.get("chan") else ""))
            if k:
                return k
            r = kiem_duyet(y, ma, tt, bool(a.get("chan")))
            _nk(kenh_goi, op, "ok", "%s %s" % (tt, ma[:20]))
            return _tom(r)
        if op == "tim_live":
            return _tom(tim_chat_live(y, str(a.get("video") or "")))
        if op in ("doc_chat", "gui_chat", "chan_chat"):
            lc = str(a.get("live_chat") or "").strip()
            if not lc:
                t = tim_chat_live(y, str(a.get("video") or ""))
                lc = t.get("live_chat") or ((t.get("dang_live") or [{}])[0].get("live_chat", "") if isinstance(t.get("dang_live"), list) else "")
                if not lc:
                    return "KHONG_CO_LIVE: %s" % (t.get("ghi_chu") or "Không tìm thấy chat live đang mở.")
            if op == "doc_chat":
                _kiem_diem(DIEM["chat_doc"])
                r = doc_chat(y, lc)
                r["live_chat"] = lc
                return _tom(r)
            if op == "gui_chat":
                text = str(a.get("text") or "").strip()
                if not text:
                    return "LOI: op=gui_chat cần text=<tin nhắn>."
                if len(text) > 200:
                    return "LOI: tin chat live YouTube tối đa 200 ký tự (đang %d). Viết ngắn lại." % len(text)
                _kiem_diem(DIEM["ghi"], y.kenh, tra_loi=True)
                k = _duyet(a, "gui_chat", "Gửi chat live YouTube trên kênh %s: %s" % (ten_kenh, text[:70]))
                if k:
                    return k
                r = gui_chat(y, lc, text)
                try:
                    import tisa_truc_live as TL
                    TL.nho_da_gui("youtube", text)
                except Exception:  # noqa: BLE001
                    pass
                _nk(kenh_goi, op, "ok", text[:80])
                return _tom(r)
            nguoi = str(a.get("kenh_nguoi") or "").strip()
            if not nguoi and a.get("ten"):
                _kiem_diem(DIEM["chat_doc"])
                nguoi = tim_nguoi_chat(y, lc, str(a["ten"]))
                if not nguoi:
                    return "LOI: không thấy người tên \"%s\" trong chat gần đây. Gọi op=doc_chat để lấy kenh_nguoi." % a["ten"]
            if not nguoi:
                return "LOI: op=chan_chat cần kenh_nguoi=<mã kênh người cần chặn> hoặc ten=<tên hiển thị trong chat>, [giay=300] (0 = chặn vĩnh viễn)."
            giay = int(a.get("giay") if a.get("giay") is not None else 300)
            _kiem_diem(DIEM["ghi"])
            k = _duyet(a, "chan_chat", "Chặn %s người %s khỏi chat live kênh %s" % ("tạm %d giây" % giay if giay > 0 else "VĨNH VIỄN", a.get("ten") or nguoi, ten_kenh))
            if k:
                return k
            r = chan_chat(y, lc, nguoi, giay)
            _nk(kenh_goi, op, "ok", "%s %s" % (r["kieu"], nguoi[:24]))
            return _tom(r)
        if op == "so_lieu":
            r = so_lieu(y, int(a.get("ngay") or 28))
            _nk(kenh_goi, op, "ok", "%s ngày" % (a.get("ngay") or 28))
            return _tom(r)
        if op == "video":
            return _tom(video_ds(y, int(a.get("so") or 20)))
        if op == "video_sua":
            ma = str(a.get("video") or a.get("ma") or "").strip()
            if not ma or not any(str(a.get(x) or "") for x in ("tieu_de", "mo_ta", "the")):
                return "LOI: op=video_sua cần video=<mã hoặc link> và ít nhất một trong tieu_de, mo_ta, the (thẻ cách nhau dấu phẩy)."
            _kiem_diem(DIEM["ghi"] + 1)
            k = _duyet(a, "video_sua", "Sửa video %s trên kênh %s: %s" % (_ma_video(ma), ten_kenh, "; ".join("%s=%s" % (x, str(a[x])[:40]) for x in ("tieu_de", "mo_ta", "the") if a.get(x))))
            if k:
                return k
            r = video_sua(y, ma, a)
            _nk(kenh_goi, op, "ok", r["video"])
            return _tom(r)
        if op == "kenh_sua":
            if not any(str(a.get(x) or "") for x in ("mo_ta", "tu_khoa")):
                return "LOI: op=kenh_sua cần mo_ta=<mô tả kênh, tối đa 1.000 ký tự> và/hoặc tu_khoa=<từ khóa kênh>. Tên, handle, ảnh đại diện: dùng trình duyệt."
            _kiem_diem(DIEM["ghi"] + 1)
            k = _duyet(a, "kenh_sua", "Sửa thông tin kênh %s: %s" % (ten_kenh, "; ".join("%s=%s" % (x, str(a[x])[:50]) for x in ("mo_ta", "tu_khoa") if a.get(x))))
            if k:
                return k
            r = kenh_sua(y, a)
            _nk(kenh_goi, op, "ok")
            return _tom(r)
        if op == "anh_bia":
            p = str(a.get("duong_dan") or "")
            _kiem_diem(DIEM["anh_bia"] + DIEM["ghi"] + 1)
            k = _duyet(a, "anh_bia", "Thay ảnh bìa kênh %s bằng %s" % (ten_kenh, Path(p).name))
            if k:
                return k
            r = anh_bia(y, p)
            _nk(kenh_goi, op, "ok", Path(p).name)
            return _tom(r)
        return "LOI: op chưa hỗ trợ."
    except LoiYT as e:
        _nk(kenh_goi, op, "lỗi", str(e)[:120])
        return str(e)
    except Exception as e:  # noqa: BLE001
        _nk(kenh_goi, op, "lỗi", "%s: %s" % (type(e).__name__, str(e)[:80]))
        return "LOI: %s: %s" % (type(e).__name__, str(e)[:200])


MO_TA = ("YouTube BẰNG API CHÍNH THỨC của Google (không bấm giao diện, không bị coi là máy tự thao tác). op=trang_thai (đã nối kênh nào, hạn mức hôm nay); "
         "op=dang_nhap / dang_nhap_xem (nối MỘT kênh mỗi lần, anh bấm Cho phép trên trang Google; nhiều kênh thì nối lần lượt); op=kenh, op=chon_kenh kenh=<tên|mã> (kênh mặc định), "
         "mọi lệnh nhận kenh=<tên|mã> để chọn kênh; "
         "op=binh_luan [video=<mã|link>] [cho_duyet=true] [chua_tra_loi=true] [tu_khoa] [so=30] (bình luận mới nhất của cả kênh, đã phân loại, có ma để trả lời, kenh_da_tra_loi); "
         "op=tra_loi ma=<mã bình luận> text=... (trả lời dưới bình luận, đứng tên kênh); op=kiem_duyet ma trang_thai=hien|cho_duyet|tu_choi [chan=true]; "
         "op=tim_live [video] (tìm chat live đang mở); op=doc_chat [live_chat|video] (tốn 5 điểm/lần: trực cả buổi thì đọc bằng tisa_browser_look op=doc_live); "
         "op=gui_chat text=... (tối đa 200 ký tự); op=chan_chat ten=<tên trong chat>|kenh_nguoi=<mã> [giay=300, 0 = vĩnh viễn]; "
         "op=so_lieu [ngay=28] (lượt xem, phút xem, đăng ký mới, video nổi bật, nguồn xem); op=video [so=20]; op=video_sua video tieu_de|mo_ta|the; "
         "op=kenh_sua mo_ta|tu_khoa; op=anh_bia duong_dan=<PNG/JPG 2560x1440>. Việc ghi (trả lời, kiểm duyệt, chat, sửa) xin duyệt đúng nội dung theo mức tự động của Trình duyệt TISA "
         "(Toàn quyền thì tự làm). Hạn mức 10.000 điểm/ngày: đọc 1, ghi 50; trần %d câu trả lời mỗi kênh mỗi ngày; HET_HAN_MUC hoặc TRAN_GUI_MXH thì dừng ghi và báo anh. "
         "KHÔNG làm được qua API: thả tim, ghim bình luận, đổi tên kênh, handle, ảnh đại diện (dùng Trình duyệt TISA). Chưa nối (CHUA_KET_NOI) thì làm bằng trình duyệt như cũ. "
         "Làm theo kỹ năng tisa-cham-youtube." % TRAN_TRA_LOI_NGAY)


def dang_ky_hub(add, vault_root=None) -> None:
    import asyncio

    async def _lam(args):
        try:
            import turn_context
            turn = turn_context.current()
        except Exception:  # noqa: BLE001
            turn = None
        return await asyncio.to_thread(thuc_hien, args or {}, turn)

    add("tisa_youtube_do", MO_TA,
        {"op": {"type": "string"}, "kenh": {"type": "string", "description": "tên hoặc mã kênh đã nối; bỏ trống = kênh mặc định"},
         "video": {"type": "string", "description": "mã video hoặc link"}, "ma": {"type": "string", "description": "mã bình luận (từ op=binh_luan)"},
         "text": {"type": "string"}, "trang_thai": {"type": "string", "description": "kiem_duyet: hien | cho_duyet | tu_choi"}, "chan": {"type": "boolean"},
         "cho_duyet": {"type": "boolean"}, "chua_tra_loi": {"type": "boolean"}, "tu_khoa": {"type": "string"}, "so": {"type": "integer"}, "trang": {"type": "string"},
         "live_chat": {"type": "string"}, "ten": {"type": "string"}, "kenh_nguoi": {"type": "string"}, "giay": {"type": "integer"}, "ngay": {"type": "integer"},
         "tieu_de": {"type": "string"}, "mo_ta": {"type": "string"}, "the": {"type": "string"}, "duong_dan": {"type": "string"}, "duyet_id": {"type": "string"}},
        ["op"], _lam, effect="write")
