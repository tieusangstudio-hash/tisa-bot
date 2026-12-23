"""
OAuth 2.1 cho remote MCP server (chuẩn MCP Authorization) - TISA BOT TỰ giữ token,
mọi engine dùng chung, KHÔNG cần mở terminal gõ /mcp như trước.
Luồng: discovery (RFC 9728 / .well-known) → DCR (RFC 7591, nếu server hỗ trợ)
→ authorize PKCE S256 → callback → token → tự refresh.

Store: STATE_DIR/.oauth_mcp.json - token mã hoá qua secrets_store.
Không import mcp_client/mcp_hub (tránh vòng import).
"""
import asyncio
import atexit
import base64
import hashlib
import ipaddress
import json
import os
import re
import secrets as _secrets
import sys
import threading
import time
import urllib.parse

import httpx

import mcp_store
import localefmt
import secrets_store
from config import STATE_DIR
from pathlib import Path

_STORE_PATH = STATE_DIR / ".oauth_mcp.json"
_pending = {}    # state -> {conn_id, verifier, token_endpoint, client_id, redirect_uri, ts}
_PENDING_TTL = 600


# (V5.08, chủ báo 23/12/2026 "MCP hay bị đá văng ra") Kho đăng nhập chỉ được sửa TỪNG kết nối, trên bản vừa đọc lại. Trước đây:
# - đọc hỏng một lúc (Windows đang khóa tệp) thì coi như kho rỗng, lần ghi kế tiếp xóa sạch mọi đăng nhập khác;
# - mở đăng nhập kết nối B đọc cả kho, chờ mạng vài giây rồi ghi bản cũ đè lên, làm mất token A vừa gia hạn trong lúc đó;
# - token vừa gia hạn mà ghi đĩa hỏng thì mất luôn. Token xoay mất là nhà cung cấp thu hồi cả kết nối.
_KHOA_KHO = threading.RLock()
_CHO_GHI = {}        # token đã nhận về mà chưa ghi được xuống đĩa: giữ trong bộ nhớ, dùng luôn, ghi lại ở lần kế
_BAN_TOT = [{}]      # bản đọc được gần nhất, chỉ để hiển thị khi đĩa đọc hỏng một lúc


class KhoHong(OSError):
    """Kho đăng nhập có đó mà chưa đọc được. Không được ghi gì, ghi là mất đăng nhập khác."""


def _doc_kho() -> dict:
    loi = None
    for lan in range(6):
        if lan:
            time.sleep(0.04 * lan)
        try:
            d = json.loads(_STORE_PATH.read_text(encoding="utf-8"))
            d = d if isinstance(d, dict) else {}
            _BAN_TOT[0] = d
            return json.loads(json.dumps(d))
        except FileNotFoundError:
            _BAN_TOT[0] = {}
            return {}
        except (OSError, ValueError) as e:
            loi = e
    if isinstance(loi, ValueError):      # tệp hỏng thật (mất điện, đĩa đầy): cất riêng rồi làm kho mới, để còn đăng nhập lại được
        hong = _STORE_PATH.with_name(f"{_STORE_PATH.name}.hong-{int(time.time())}")
        try:
            os.replace(_STORE_PATH, hong)
            print(f"[oauth kho] tệp đăng nhập hỏng, đã cất sang {hong.name}", file=sys.stderr)
            tot = json.loads(json.dumps(_BAN_TOT[0]))
            if tot:                      # ghi lại ngay: để trống thì lần đọc sau thấy không có tệp và coi như chưa đăng nhập gì
                _save(tot)
            return tot
        except OSError as e:
            loi = e
    raise KhoHong(f"chưa đọc được kho đăng nhập: {type(loi).__name__}")


def _load():
    with _KHOA_KHO:
        try:
            d = _doc_kho()
        except KhoHong as e:
            print(f"[oauth kho] {e}", file=sys.stderr)
            d = json.loads(json.dumps(_BAN_TOT[0]))
        d.update(json.loads(json.dumps(_CHO_GHI)))
        return d


def _sua(conn_id, ham):
    """Sửa MỘT kết nối: đọc lại kho, `ham(mục đang có)` trả mục mới (None = xóa), ghi ngay. Trả mục vừa ghi."""
    with _KHOA_KHO:
        d = _doc_kho()
        d.update(_CHO_GHI)
        moi = ham(dict(d.get(conn_id) or {}))
        if moi is None:
            d.pop(conn_id, None)
            _CHO_GHI.pop(conn_id, None)
        else:
            d[conn_id] = moi
        _save(d)
        _CHO_GHI.clear()
        return moi


def _giu(conn_id, ham):
    """Như _sua, nhưng đĩa chưa ghi được thì giữ trong bộ nhớ: token vừa nhận về không được phép mất."""
    with _KHOA_KHO:
        for lan in range(3):
            try:
                return _sua(conn_id, ham)
            except OSError as e:
                print(f"[oauth kho] {conn_id}: chưa ghi được ({type(e).__name__}), giữ tạm trong bộ nhớ", file=sys.stderr)
                time.sleep(0.1 * (lan + 1))
        _CHO_GHI[conn_id] = ham(dict(_load().get(conn_id) or {}))
        return _CHO_GHI[conn_id]


def _ghi_not() -> None:
    """Còn token chưa xuống đĩa thì ghi nốt."""
    if _CHO_GHI:
        with _KHOA_KHO:
            for k in list(_CHO_GHI)[:1]:
                try:
                    _sua(k, lambda cu: cu)
                except OSError:
                    pass


def _save(d):
    # (V4.37) Ghi nguyên tử: ghi tệp tạm rồi thay. Ghi thẳng làm bảng sức khỏe kết nối (đọc ở luồng khác) có lúc đọc trúng tệp
    # đang ghi dở, thấy rỗng và báo HeyGen, Canva... "mất kết nối" dù token vẫn còn.
    tam = _STORE_PATH.with_name(_STORE_PATH.name + ".tmp")
    with open(tam, "w", encoding="utf-8") as f:
        f.write(json.dumps(d, ensure_ascii=False, indent=1))
        f.flush()
        os.fsync(f.fileno())             # chữ xuống tới đĩa rồi mới thay tệp: mất điện ngay sau đó không ra tệp rỗng
    try:
        os.chmod(tam, 0o600)
    except OSError:
        pass
    for lan in range(8):
        try:
            os.replace(tam, _STORE_PATH)
            break
        except PermissionError:          # Windows: phần mềm diệt virus hoặc luồng khác đang mở tệp
            if lan == 7:
                raise
            time.sleep(0.05 * (lan + 1))
    _BAN_TOT[0] = json.loads(json.dumps(d))


# (V4.37) MỘT bản TISA BOT giữ quyền gia hạn mỗi kết nối OAuth. HeyGen, Canva... đổi refresh token sau mỗi lần gia hạn và coi việc dùng lại
# token cũ là bị đánh cắp: thu hồi CẢ kết nối ("refresh token revoked; re-authorize"). Bản thử chép nguyên STATE_DIR (cùng mã kết nối,
# cùng refresh token) mà chạy song song với bản chính thì hai bản thay nhau gia hạn và HeyGen văng liên tục (chủ báo 10/12/2026).
# Sổ chung ở thư mục nhà ghi bản nào là chủ của từng kết nối: bản đăng nhập gần nhất là chủ; chỉ chủ được gia hạn.
_CHU_PATH = Path.home() / ".tisa" / "oauth-chu.json"
_NHIP_CHU = "_nhip"          # {thư mục trạng thái: lúc còn chạy}. Bản nào im quá lâu thì không còn giữ quyền gia hạn.
_CHU_IM = 45 * 60
_NGU = {"truoc": 0.0, "day": 0.0}      # nhịp cuối của bản này trước khi máy ngủ, và lúc thức dậy


def _con_chay(chu: str, d: dict) -> bool:
    """Bản TISA BOT giữ quyền còn đang chạy không. (V5.08) Trước đây chỉ xét thư mục còn hay mất: bản cũ bỏ không vẫn giữ quyền, bản
    đang dùng không bao giờ gia hạn được, vài giờ sau là văng."""
    goc = Path(chu)
    if chu == _toi():
        return True
    if not goc.exists():
        return False
    try:
        luc = float((d.get(_NHIP_CHU) or {}).get(chu) or 0)
    except (TypeError, ValueError, AttributeError):
        luc = 0
    if luc:
        if time.time() - luc < _CHU_IM:
            return True
        # Máy vừa ngủ dậy thì mọi bản cùng im như nhau: bản giữ quyền còn sống ngay trước lúc ngủ được chờ thêm một nhịp, không bị giành mất.
        return time.time() - _NGU["day"] < 900 and _NGU["truoc"] - luc < _CHU_IM
    # Bản trước V5.08 không báo nhịp: xem dữ liệu của nó có được ghi trong ngày không.
    for ten in ("conversations.db", "conversations.db-wal", "tisa.log", ".oauth_mcp.json"):
        try:
            if time.time() - (goc / ten).stat().st_mtime < 86400:
                return True
        except OSError:
            pass
    return False


def bao_con_chay() -> None:
    """Vòng kiểm kết nối (10 phút) gọi: ghi nhịp của bản này vào sổ chủ, và ghi nốt token chưa xuống đĩa."""
    _ghi_not()
    if _load():
        _so_chu("", {}, chi_nhip=True)


def _toi() -> str:
    try:
        return str(Path(STATE_DIR).resolve())
    except OSError:
        return str(STATE_DIR)


def _khoa_chu(ent, conn_id) -> str:
    return "%s|%s" % (str((ent or {}).get("token_endpoint") or ""), conn_id)


def _so_chu(conn_id, ent, nhan=False, chi_nhip=False) -> str:
    """Chủ của kết nối. nhan=True: ghi bản này làm chủ (sau khi đăng nhập). Chưa có chủ, hoặc chủ cũ không còn trên máy: bản này nhận."""
    try:
        import fcntl
    except ImportError:          # Windows: không có fcntl, bỏ qua (máy học viên thường chỉ một bản)
        return _toi()
    k = _khoa_chu(ent, conn_id)
    try:
        _CHU_PATH.parent.mkdir(parents=True, exist_ok=True)
        with open(_CHU_PATH.with_name("oauth-chu.lock"), "a+") as fk:
            fcntl.flock(fk, fcntl.LOCK_EX)
            try:
                d = json.loads(_CHU_PATH.read_text(encoding="utf-8")) if _CHU_PATH.exists() else {}
            except (OSError, ValueError):
                d = {}
            chu = str(d.get(k) or "")
            nhip = d.get(_NHIP_CHU) if isinstance(d.get(_NHIP_CHU), dict) else {}
            cua_minh = float(nhip.get(_toi()) or 0)
            if cua_minh and time.time() - cua_minh > 1200:
                _NGU.update(truoc=cua_minh, day=time.time())
            doi = chi_nhip or time.time() - cua_minh > 300
            if doi:
                d[_NHIP_CHU] = {**{p: t for p, t in nhip.items() if time.time() - float(t or 0) < 30 * 86400}, _toi(): time.time()}
            if not chi_nhip and (nhan or not chu or not _con_chay(chu, d)):
                d[k] = chu = _toi()
                doi = True
            if doi:
                tam = _CHU_PATH.with_name("oauth-chu.json.tmp")
                tam.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
                os.replace(tam, _CHU_PATH)
            return chu
    except OSError:
        return _toi()


def _conn(conn_id):
    return next((c for c in mcp_store.resolved(enabled_only=False) if c["id"] == conn_id), None)


# ─────────────────────── Scope đã được cấp (chống "xanh mà thiếu quyền") ───────────────────────
# Vì sao tồn tại: Google cấp token theo TỪNG scope, và mỗi tool của server MCP chỉ nhận một
# danh sách scope nhất định. Token thiếu một scope vẫn đăng nhập xanh, tools/list vẫn chạy,
# validate cũng có thể xanh (list_calendars chỉ cần scope danh sách lịch) - nhưng đúng tool cần
# scope đó thì Google trả ACCESS_TOKEN_SCOPE_INSUFFICIENT. Trước đây TISA BOT không lưu scope thật
# nên không phân biệt nổi "chưa đăng nhập" với "đăng nhập rồi mà thiếu quyền", và người dùng xoá
# đi cài lại mãi vẫn dính vì bản thân danh sách scope TISA BOT xin mới là chỗ sai.
_SCOPE_ALIAS = {   # xin bằng tên ngắn, Google trả về dạng URL đầy đủ
    "email": "https://www.googleapis.com/auth/userinfo.email",
    "profile": "https://www.googleapis.com/auth/userinfo.profile",
}
_IDENTITY_SCOPES = {"openid", "https://www.googleapis.com/auth/userinfo.email",
                    "https://www.googleapis.com/auth/userinfo.profile"}


def _norm_scope(s):
    s = (s or "").strip()
    return _SCOPE_ALIAS.get(s, s)


def required_scopes(conn_id):
    """Scope catalog đang xin cho connection này (đã chuẩn hoá tên)."""
    conn = _conn(conn_id) or {}
    auth = (conn.get("connector") or {}).get("auth") or {}
    return [_norm_scope(s) for s in (auth.get("scopes") or []) if str(s).strip()]


def granted_scopes(conn_id):
    """Scope nhà cung cấp THẬT SỰ cấp, đọc từ token response. [] nghĩa là CHƯA BIẾT
    (token lưu trước bản này, hoặc nhà cung cấp không trả trường scope - vd Meta)."""
    ent = _load().get(conn_id) or {}
    return [_norm_scope(s) for s in str(ent.get("scopes") or "").split() if s.strip()]


def scope_report(conn_id):
    """{known, granted, required, missing}. missing = scope catalog xin mà token không có.
    known=False → missing RỖNG: không biết thì không đoán bừa là thiếu (thà bỏ sót còn hơn
    bắt user đăng nhập lại vô cớ). Scope định danh (openid/email) không tính vào missing vì
    chúng chỉ để lấy tên tài khoản, không tool nào chết vì thiếu chúng."""
    granted = granted_scopes(conn_id)
    required = required_scopes(conn_id)
    if not granted:
        return {"known": False, "granted": [], "required": required, "missing": []}
    have = set(granted)
    return {"known": True, "granted": granted, "required": required,
            "missing": [s for s in required if s not in have and s not in _IDENTITY_SCOPES]}


def short_scopes(scopes):
    """Rút gọn scope cho thông báo người đọc: bỏ tiền tố googleapis dài ngoằng."""
    return [str(s).replace("https://www.googleapis.com/auth/", "") for s in (scopes or [])]


# ─────────────────────── Facebook / Meta (BYO app → Graph API) ───────────────────────
# Meta KHÁC OAuth chuẩn: (1) đổi code→token bằng GET (không grant_type), client_secret BẮT BUỘC,
# KHÔNG PKCE ở luồng classic; (2) KHÔNG cấp refresh_token - token dài hạn ~60 ngày lấy bằng
# grant_type=fb_exchange_token; (3) miễn HTTP chỉ cho host 'localhost' (không phải 127.0.0.1).
def _meta_localhost(uri):
    """Ép host redirect về 'localhost' (Meta chỉ miễn HTTP cho localhost, chặn 127.0.0.1)."""
    return (uri or "").replace("://127.0.0.1", "://localhost")


def _la_loopback(host):
    host = (host or "").lower().strip("[]")
    return host == "localhost" or host.endswith(".localhost") or host == "::1" or host.startswith("127.")


def _loopback_ip(uri):
    """http://localhost:7777/... (hoặc [::1], 127.x, *.localhost) -> http://127.0.0.1:7777/... cho luồng MCP tự thêm.

    Chủ báo 11/12/2026: nối HeyGen MCP, 2/7 máy bị "Invalid redirect URI". HeyGen trả mọi lần đăng ký tự động (DCR) về một
    client dùng chung (an1xhCM552m7m1AuY7hLlwzM), chép lại địa chỉ quay về nhưng không đăng ký thật; máy chủ nối được bằng
    http://127.0.0.1:7777. RFC 8252 mục 8.3 cũng khuyên dùng IP vòng lặp, không dùng tên 'localhost'. Trang quay về không
    cần cookie đăng nhập (đối chiếu bằng state), và TISA BOT luôn nghe ở 127.0.0.1, nên đổi host là an toàn."""
    try:
        p = urllib.parse.urlsplit(uri or "")
    except ValueError:
        return uri
    if p.scheme != "http" or not _la_loopback(p.hostname):
        return uri
    return urllib.parse.urlunsplit(p._replace(netloc="127.0.0.1" + (f":{p.port}" if p.port else "")))


def _quay_ve_may_nay():
    """Địa chỉ quay về vòng lặp của chính TISA BOT này (cổng thật nó đang nghe, không phải cổng trình duyệt thấy)."""
    cong = os.getenv("TISA_PORT") or os.getenv("PORT") or "7777"
    return f"http://127.0.0.1:{cong}/connect/oauth/callback"


_CIMD_MO = {}   # gốc https -> (lúc kiểm, mở được?)


async def _cimd_mo_duoc(client_id):
    """Máy chủ đăng nhập có tự tải được tài liệu metadata ở `client_id` không: TISA BOT tự tải thử qua mạng công khai.

    Tên miền riêng / Cloudflare đặt sau lớp chặn (Cloudflare Access, trang mật khẩu, tunnel đã tắt) thì HeyGen không đọc được
    tài liệu và trang xin quyền báo lỗi, TISA BOT không bao giờ nhận được lời báo đó. Kiểm trước, không được thì đi đường
    vòng lặp 127.0.0.1. Nhớ kết quả 10 phút (được) / 2 phút (không được)."""
    now = time.time()
    cu = _CIMD_MO.get(client_id)
    if cu and now - cu[0] < (600 if cu[1] else 120):
        return cu[1]
    ok = False
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=False) as client:
            r = await client.get(client_id, headers={"accept": "application/json"})
            ok = r.status_code == 200 and (r.json() or {}).get("client_id") == client_id
    except Exception as e:      # noqa: BLE001
        print(f"[oauth cimd] không tải được {client_id}: {type(e).__name__}: {e}", file=sys.stderr)
    _CIMD_MO[client_id] = (now, ok)
    return ok


async def _chon_quay_ve(md, redirect_uri):
    """(địa chỉ quay về, cần dán link?) cho máy chủ MCP tự thêm, chạy được với mọi cách mở TISA BOT (11/12/2026).

    - localhost / 127.x / [::1]: dùng http://127.0.0.1:<cổng> (HeyGen chỉ nhận IP vòng lặp).
    - https tên miền công khai (tên miền riêng, Cloudflare): giữ nguyên. Máy chủ đăng nhập nhận Client ID Metadata Document
      thì kiểm tài liệu tải được từ ngoài; không được thì đi vòng lặp như dưới.
    - http IP mạng nội bộ (192.168..., chế độ nhiều máy), http tên miền, https nội bộ (.local): máy chủ đăng nhập không nhận
      http ngoài vòng lặp (OAuth 2.1) và đăng ký tự động kiểu HeyGen chỉ nhận vòng lặp. Dùng http://127.0.0.1:<cổng>; trình
      duyệt ở máy khác sẽ mở trang lỗi có code trong địa chỉ, người dùng dán địa chỉ đó vào TISA BOT (/connect/oauth/dan)."""
    import tisa_oauth_cimd
    uri = _loopback_ip(redirect_uri)
    try:
        host = (urllib.parse.urlsplit(uri).hostname or "").lower()
    except ValueError:
        host = ""
    if _la_loopback(host):
        return uri, False
    if tisa_oauth_cimd.dung_duoc_cimd(uri):
        if not md.get("client_id_metadata_document_supported"):
            return uri, False      # DCR thường: đăng ký đúng địa chỉ https này
        if await _cimd_mo_duoc(tisa_oauth_cimd.client_id_cimd(uri)):
            return uri, False
    return _quay_ve_may_nay(), True



def _meta_token_error(tk, redirect_uri=""):
    e = (tk or {}).get("error") or {}
    msg = e.get("message") or (json.dumps(tk, ensure_ascii=False)[:200] if tk
                               else localefmt.chu("không rõ", "unknown"))
    rd = redirect_uri or "http://localhost:7777/connect/oauth/callback"
    return localefmt.chu(
        f"Facebook từ chối: {msg}. Kiểm tra: (1) 'Valid OAuth Redirect URIs' trong app khớp CHÍNH XÁC "
        f"{rd} (dùng 'localhost' KHÔNG phải 127.0.0.1); (2) App đang ở Development Mode và bạn là "
        f"Admin/Developer/Tester của app; (3) App ID + App Secret dán đúng.",
        f"Facebook refused: {msg}. Check: (1) 'Valid OAuth Redirect URIs' in the app matches EXACTLY "
        f"{rd} (use 'localhost', NOT 127.0.0.1); (2) the app is in Development Mode and you are an "
        f"Admin/Developer/Tester of the app; (3) the App ID + App Secret are pasted correctly.")


async def _meta_longlive_detail(token_endpoint, client_id, client_secret, token):
    """Short-lived token (~1-2 h) to a long-lived one (~60 days) via fb_exchange_token.
    Returns (token dict, "") or (None, Meta's reason) so a failed exchange can be shown, not hidden (#1926)."""
    if not (token_endpoint and client_id and client_secret and token):
        return None, localefmt.chu("thiếu App ID, App secret hoặc mã", "App ID, App secret or token missing")
    try:
        async with httpx.AsyncClient(timeout=20) as client:
            r = await client.get(token_endpoint, params={
                "grant_type": "fb_exchange_token", "client_id": client_id,
                "client_secret": client_secret, "fb_exchange_token": token})
        d = r.json()
        if isinstance(d, dict) and d.get("access_token"):
            return d, ""
        e = (d or {}).get("error") if isinstance(d, dict) else None
        reason = (e or {}).get("message") if isinstance(e, dict) else ""
        return None, str(reason or json.dumps(d, ensure_ascii=False)[:200])
    except Exception as e:
        print(f"[oauth meta longlive] {e}", file=sys.stderr)
        return None, f"{type(e).__name__}: {e}"


async def _meta_longlive(token_endpoint, client_id, client_secret, token):
    """Same exchange, token dict or None (the silent renewal in `_refresh`)."""
    d, _ = await _meta_longlive_detail(token_endpoint, client_id, client_secret, token)
    return d


def _prm_candidates(url):
    """RFC 9728 well-known URIs of a protected resource: the path-inserted one first, then the root one."""
    p = urllib.parse.urlparse(url)
    if p.scheme not in ("http", "https") or not p.netloc:
        return []
    origin = f"{p.scheme}://{p.netloc}"
    path = p.path.rstrip("/")
    return ([origin + "/.well-known/oauth-protected-resource" + path] if path else []) + \
        [origin + "/.well-known/oauth-protected-resource"]


async def _protected_resource(client, metadata_url, **get_kw):
    """(issuer, scopes_supported, resource) from protected resource metadata, or None when there is none. The issuer is
    "" when the metadata names no authorization server. `get_kw` goes to the request (the cross-host hint passes
    follow_redirects=False)."""
    r = await client.get(metadata_url, **get_kw)
    if r.status_code != 200:
        return None
    rm = r.json()
    if not isinstance(rm, dict):
        return None
    servers = rm.get("authorization_servers") or []
    prm_scopes = [str(x) for x in (rm.get("scopes_supported") or []) if str(x).strip()]
    # #939: the canonical resource identifier (RFC 9728) can differ from the transport URL
    # (Spacemail: server https://mcp.spacemail.com/mcp, resource https://mcp.spacemail.com/).
    return (str(servers[0]) if servers else ""), prm_scopes, str(rm.get("resource") or "").strip()


_RESOLVE_TIMEOUT = 10                              # seconds for the address lookup of a cross-host hint
_NAT64 = ipaddress.ip_network("64:ff9b::/96")      # NAT64 well-known prefix: the last 32 bits are an IPv4 address
_DEFAULT_PORTS = {"https": 443, "http": 80}


async def _resolve(host):
    """Addresses `host` resolves to (a seam for tests)."""
    infos = await asyncio.get_running_loop().getaddrinfo(host, 443)
    return {str(i[4][0]) for i in infos}


def _is_public_address(addr):
    """True for a global unicast address. A NAT64 address is judged by the IPv4 address it carries."""
    ip = ipaddress.ip_address(str(addr).split("%", 1)[0])
    if ip.version == 6 and ip in _NAT64:
        ip = ipaddress.IPv4Address(int(ip) & 0xFFFFFFFF)
    return ip.is_global


async def _public_https_url(url):
    """True when `url` is https on the default port, names an ASCII DNS host (no IP literal, no userinfo) and every
    address the host resolves to is public. Guards the fetch of a `resource_metadata` hint on another host (#1343).
    https rules out the plain-http metadata and loopback services an SSRF goes for, and the certificate is checked
    against the name in the hint; the address check covers an internal host with a real certificate. The issuer
    metadata `_discover` fetches next is not checked here (that request predates this change)."""
    try:
        p = urllib.parse.urlsplit(str(url or ""))
        host = p.hostname or ""
        if p.scheme != "https" or not host or not host.isascii() or p.username is not None or p.password is not None:
            return False
        if p.port not in (None, 443):
            return False
        try:
            ipaddress.ip_address(host)
            return False
        except ValueError:
            pass
        addrs = await asyncio.wait_for(_resolve(host), _RESOLVE_TIMEOUT)
        return bool(addrs) and all(_is_public_address(a) for a in addrs)
    except Exception:
        return False


def _same_origin(a, b):
    """Scheme, host and port of two URLs match, default ports filled in."""
    try:
        x, y = urllib.parse.urlsplit(str(a or "")), urllib.parse.urlsplit(str(b or ""))
        return (bool(x.scheme) and x.scheme == y.scheme and bool(x.hostname) and x.hostname == y.hostname
                and (x.port or _DEFAULT_PORTS.get(x.scheme)) == (y.port or _DEFAULT_PORTS.get(y.scheme)))
    except ValueError:
        return False


def _same_resource(a, b):
    """RFC 9728 section 3.3: metadata reached through a `resource_metadata` hint is used only when its `resource` is the
    URL the client called. Scheme and host compare case-insensitively, one trailing slash is ignored, path parameters
    and query must match, the fragment is ignored."""
    try:
        x, y = urllib.parse.urlsplit(str(a or "").strip()), urllib.parse.urlsplit(str(b or "").strip())
    except ValueError:
        return False
    if not (x.scheme and x.netloc and y.scheme and y.netloc):
        return False

    def bare(path):
        return path[:-1] if path.endswith("/") else path
    return ((x.scheme.lower(), x.netloc.lower(), bare(x.path), x.query)
            == (y.scheme.lower(), y.netloc.lower(), bare(y.path), y.query))


async def _discover(url):
    """Tìm authorization server metadata cho 1 MCP url. Trả dict metadata hoặc None."""
    async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
        issuer = None
        www_scope, prm_scopes, prm_resource = "", [], ""
        try:
            r = await client.post(url, json={"jsonrpc": "2.0", "id": 1, "method": "initialize",
                                             "params": {"protocolVersion": "2025-06-18", "capabilities": {},
                                                        "clientInfo": {"name": "tisa-os", "version": "1.0"}}},
                                  headers={"Accept": "application/json, text/event-stream"})
            www = r.headers.get("www-authenticate") or ""
            m = None
            for part in www.split(","):
                if "resource_metadata" in part:
                    m = part.split("=", 1)[-1].strip().strip('"')
            # scope="..." trong WWW-Authenticate: phạm vi máy chủ MCP nói nó CẦN (chuẩn MCP, ưu tiên số một).
            ms = re.search(r'scope="([^"]*)"', www)
            if ms:
                www_scope = ms.group(1).strip()
            # SSRF: a metadata URL the server hands back is fetched as is only on the MCP url's own host. A hint on
            # another host is fetched only under the guards of the branch below (#1343).
            if m:
                mp = urllib.parse.urlparse(m)
                up = urllib.parse.urlparse(url)
                if mp.scheme in ("http", "https") and mp.netloc == up.netloc:
                    prm = await _protected_resource(client, m)
                    if prm:
                        issuer, prm_scopes, prm_resource = prm
                        issuer = issuer or None
                elif (up.scheme == "https" and _same_origin(getattr(r, "url", ""), url)
                      and await _public_https_url(m)):
                    # #1343: the hint may name another host. impact.com serves MCP on mcp.impact.com and its metadata
                    # on app.impact.com, so every candidate on the MCP host is a 404 and the card said there was no
                    # OAuth. RFC 9728 allows this and makes the `resource` value the check: the metadata is used only
                    # when it names the URL called. The 401 must come from the URL the owner typed (a redirect to
                    # another host does not get to pick the sign-in server), and the hint is fetched without
                    # redirects, so it cannot bounce to a host never checked.
                    prm = await _protected_resource(client, m, follow_redirects=False)
                    if prm and _same_resource(prm[2], url):
                        issuer, prm_scopes, prm_resource = prm
                        issuer = issuer or None
        except Exception:
            pass
        if not issuer:
            # No `resource_metadata` hint (CapCut answers `initialize` with 200 and no WWW-Authenticate), or the hint
            # failed: probe the RFC 9728 well-known URIs, as the MCP auth spec (2025-06-18) tells clients to (#1217).
            # Built from the MCP url itself, so the request stays on the origin the owner typed in (same SSRF rule).
            for cand in _prm_candidates(url):
                try:
                    prm = await _protected_resource(client, cand)
                except Exception:
                    continue
                if prm and prm[0]:
                    issuer, prm_scopes, prm_resource = prm
                    break
        def _wk(base):
            """Ứng viên .well-known cho 1 issuer/URL. Issuer CÓ PATH (vd Meta
            https://mcp.facebook.com/ads) thì RFC 8414 đặt metadata dạng CHÈN GIỮA
            host và path (/.well-known/oauth-authorization-server/ads) - thử trước;
            giữ dạng NỐI ĐUÔI làm fallback vì một số server đặt kiểu đó."""
            b = urllib.parse.urlparse(base)
            o = f"{b.scheme}://{b.netloc}"
            path = b.path.rstrip("/")
            if not path:
                return [o + "/.well-known/oauth-authorization-server",
                        o + "/.well-known/openid-configuration"]
            return [o + "/.well-known/oauth-authorization-server" + path,
                    o + "/.well-known/openid-configuration" + path,
                    o + path + "/.well-known/oauth-authorization-server",
                    o + path + "/.well-known/openid-configuration"]

        candidates = []
        if issuer:
            candidates += _wk(issuer)
        p = urllib.parse.urlparse(url)
        origin = f"{p.scheme}://{p.netloc}"
        candidates += _wk(url)          # metadata treo theo path của chính MCP url (không issuer)
        candidates += [origin + "/.well-known/oauth-authorization-server",
                       origin + "/.well-known/openid-configuration"]
        seen = set()
        candidates = [c for c in candidates if not (c in seen or seen.add(c))]
        for c in candidates:
            try:
                r = await client.get(c)
                if r.status_code == 200:
                    md = r.json()
                    if md.get("authorization_endpoint") and md.get("token_endpoint"):
                        md["_www_scope"], md["_prm_scopes"] = www_scope, prm_scopes
                        md["_prm_resource"] = prm_resource
                        return md
            except Exception:
                continue
    return None


# Chọn phạm vi (scope) cho nhánh DISCOVERY (0.175.1). Trước đây TISA BOT xin NGUYÊN danh sách `scopes_supported` của máy chủ
# đăng nhập, tức mọi phạm vi máy đó BIẾT, không phải phạm vi ứng dụng được phép xin. Higgsfield đăng nhập qua Clerk: danh sách
# có `private_metadata`, ứng dụng tự đăng ký (DCR) không được xin, Clerk trả invalid_scope và không kết nối được (chủ repo
# 16/10/2026). Thứ tự theo chuẩn MCP: scope trong WWW-Authenticate của máy chủ MCP, rồi `scopes_supported` của protected
# resource metadata (RFC 9728), cuối cùng mới tới danh sách của máy chủ đăng nhập. Phạm vi nhà cung cấp đã từ chối một lần
# (`blocked_scopes`, ghi lúc nhận invalid_scope) bị bỏ ở mọi nguồn; `scope_omit` = không gửi scope nào.
# #1343: a connection set to read-only (`perm` "readonly") does not ask for the write scope the menu offers (impact.com:
# `mcp:read`, `mcp:write`), so the provider itself refuses writes; the hub's tool-name check stays the main guard.
# Two rules drop a scope at read-only, and only when a scope other than a sign-in one (openid, profile, email,
# offline_access) is left, so a server whose only working scope is a write one still signs in:
#   1. its last segment is a write verb (`write`, `trade`, `manage`, `admin`, `delete`, `send`, `publish`, `transfer`,
#      `withdraw`). Telegram Wallet's MCP offers `perps.trade` next to `perps.readonly`; ending in "write" alone let the
#      trading scope through on a read-only connection.
#   2. it shares a prefix with a read-marked scope (`perps.readonly` next to `perps.execute`): the provider named the
#      read flavour of that family, so the other members are its write side.
# Scopes outside both rules (`repo`, `Mail.ReadWrite`, `rewrite_rules`) are kept: guessing wrong would break a tool.
# Raising the connection above read-only later needs a new sign-in for the write scope; nothing flags that yet.
_WRITE_SCOPE = re.compile(
    r"(?:^|[:._/])(?:write|trade|trading|manage|admin|delete|send|publish|transfer|withdraw)$", re.IGNORECASE)
_READ_SCOPE = re.compile(r"(?:^|[:._/])(?:read|readonly|read_only|read-only)$", re.IGNORECASE)
_SCOPE_TAIL = re.compile(r"[:._/][^:._/]*$")
_SIGN_IN_SCOPES = {"openid", "profile", "email", "offline_access"}   # sign-in only, no tool works with these alone


def _scope_family(scope):
    """`perps.readonly` -> `perps`; a scope with no separator has no family."""
    return _SCOPE_TAIL.sub("", scope) if _SCOPE_TAIL.search(scope) else ""


def _pick_scopes(md, ent, perm=None):
    ent = ent or {}
    if ent.get("scope_omit"):
        return []
    blocked = {str(x) for x in (ent.get("blocked_scopes") or [])}
    for source in (str(md.get("_www_scope") or "").split(), md.get("_prm_scopes") or [], md.get("scopes_supported") or []):
        if source:
            picked = [str(x) for x in source if str(x).strip() and str(x) not in blocked]
            if perm == "readonly":
                read_families = {_scope_family(x) for x in picked if _READ_SCOPE.search(x)} - {""}
                read_only = [x for x in picked if not _WRITE_SCOPE.search(x)
                             and (_READ_SCOPE.search(x) or x.lower() in _SIGN_IN_SCOPES
                                  or _scope_family(x) not in read_families)]
                if any(x.lower() not in _SIGN_IN_SCOPES for x in read_only):
                    return read_only
            return picked
    return []


def canonical_resource(url, prm_resource=""):
    """RFC 8707 `resource` for an MCP server (#939).

    The official MCP SDK sends the `resource` its protected-resource metadata (RFC 9728) declares, not the transport URL.
    Spacemail serves https://mcp.spacemail.com/mcp but declares https://mcp.spacemail.com/, and its authorization server
    answers invalid_target to the transport URL. The declared value is used only when it covers the MCP URL the owner
    entered, the same check the SDK makes (same scheme and host, the URL's path under the declared path); anything else
    falls back to the URL itself, so a server cannot point the grant at another site."""
    url = str(url or "")
    prm_resource = str(prm_resource or "").strip()
    if not prm_resource:
        return url
    if url.rstrip("/") == prm_resource.rstrip("/"):
        return url      # cùng một tài nguyên: giữ đúng địa chỉ MCP chủ nhập, kể cả dấu / cuối (HeyGen)
    try:
        a, r = urllib.parse.urlparse(url), urllib.parse.urlparse(prm_resource)
    except Exception:
        return url
    if r.scheme not in ("http", "https") or r.scheme != a.scheme or r.netloc.lower() != a.netloc.lower():
        return url
    rp = r.path if r.path.endswith("/") else (r.path or "") + "/"
    ap = a.path if a.path.endswith("/") else (a.path or "") + "/"
    if not ap.startswith(rp):
        return url
    return urllib.parse.urlunparse(r._replace(fragment=""))


def _dcr_redirect_mismatch(reg, redirect_uri):
    """True when a registration answer lists its callbacks and TISA BOT's is not among them (#939).

    Some providers answer DCR with a shared, pre-registered client (Spacemail: client_id "starlight.mcp") whose
    allowlist does not hold the callback TISA BOT asked for. Their sign-in page then fails with a generic error and never
    returns to TISA BOT, so the only honest place to say so is here, before sending the owner there."""
    uris = (reg or {}).get("redirect_uris")
    if not isinstance(uris, list) or not uris:
        return False
    return str(redirect_uri) not in {str(u) for u in uris}


def _scope_bi_tu_choi(desc):
    """Tên phạm vi trong lời báo invalid_scope, vd Clerk: "... not allowed to request scope 'private_metadata'"."""
    return [x for x in re.findall(r"""['"`]([A-Za-z0-9_.:/-]+)['"`]""", str(desc or "")) if x.lower() != "scope"]


_SCOPE_THU_LAI = 2   # tự bỏ phạm vi bị từ chối rồi mở lại trang đăng nhập tối đa ngần ấy lần, tránh vòng lặp


async def start_auth(conn_id, redirect_uri, _retry=0, after=None, _bo_client_cu=False):
    """Bắt đầu OAuth cho 1 connection. Trả {ok, url?} hoặc {ok:False, error}.

    2 nhánh:
    - EXPLICIT (connector.auth khai authorize_url + token_url, vd Google): dùng cấu hình khai
      sẵn + client_id/secret user tự tạo (BYO). Dành cho provider KHÔNG hỗ trợ DCR như Google.
    - DISCOVERY (còn lại, vd Meta): tự tìm metadata + tự đăng ký client (DCR) như chuẩn MCP.

    `after`: what the callback does once the token is in, `{"enable": bool, "chat": "web:<sid>", "brain": str}`. A
    sign-in link sent in chat carries it, so the connection switches itself on and the chat that asked hears back."""
    conn = _conn(conn_id)
    if not conn:
        return {"ok": False, "error": localefmt.chu("Kết nối không tồn tại", "Connection does not exist")}
    auth = (conn.get("connector") or {}).get("auth") or {}
    ent = _load().get(conn_id) or {}
    if _bo_client_cu:      # client đang lưu vừa bị máy chủ đăng nhập từ chối: đăng ký client mới
        ent.pop("client_id", None)
    explicit = bool(auth.get("authorize_url") and auth.get("token_url"))
    may_chu = ""
    dan_link = False      # trình duyệt có thể ở máy khác: trang quay về 127.0.0.1 không tới được, người dùng dán link

    if explicit:
        creds = mcp_store.connection_secrets(conn_id)
        client_id = (creds.get("client_id") or "").strip()
        client_secret = creds.get("client_secret") or ""
        if not client_id:
            return {"ok": False, "error": localefmt.chu(
                "Chưa có Client ID. Dán Client ID + Client Secret bạn tạo "
                "ở nhà cung cấp (Google Cloud / Slack app) rồi bấm Kết nối lại.",
                "No Client ID yet. Paste the Client ID + Client Secret you created "
                "at the provider (Google Cloud / Slack app), then press Connect again.")}
        authorize_endpoint = auth["authorize_url"]
        token_endpoint = auth["token_url"]
        scopes = auth.get("scopes") or []
        # Tên param mang scope + dấu ngăn khác nhau theo hãng: Google dùng scope + dấu cách (mặc định),
        # Slack dùng user_scope + dấu phẩy (token người dùng).
        scope_param = auth.get("scope_param") or "scope"
        scope_sep = auth.get("scope_sep") or " "
        extra_params = dict(auth.get("authorize_params") or {})
        # `auth.resource` (RFC 8707): some providers with a pre-registered client still bind the token to a fixed
        # resource that is NOT the transport URL (Asana V2: server /v2/mcp, resource /v2). Declared in the catalog
        # because it cannot be discovered here; authorize, code exchange and refresh all send the same value.
        resource = str(auth.get("resource") or "").strip()
        add_resource = bool(resource)
        provider = (auth.get("provider") or "").strip().lower()
    else:
        if not conn.get("url"):
            return {"ok": False, "error": localefmt.chu("Kết nối không có URL", "The connection has no URL")}
        md = await _discover(conn["url"])
        if not md:
            return {"ok": False, "error": localefmt.chu(
                "Server này không khai OAuth chuẩn MCP (không tìm thấy "
                ".well-known metadata). Dùng API key nếu nhà cung cấp có.",
                "This server does not declare standard MCP OAuth (no "
                ".well-known metadata found). Use an API key if the provider offers one.")}
        authorize_endpoint = md["authorization_endpoint"]
        token_endpoint = md["token_endpoint"]
        redirect_uri, dan_link = await _chon_quay_ve(md, redirect_uri)   # mọi cách mở TISA BOT, xem hàm
        import tisa_oauth_cimd   # Client ID Metadata Document trước, DCR sau, client nhập tay cuối cùng
        may_chu = tisa_oauth_cimd.khoa_may_chu(md, authorize_endpoint)
        client_id, _nguon_client = tisa_oauth_cimd.chon_client(conn_id, md, redirect_uri, ent, authorize_endpoint)
        client_secret = ""
        dcr_detail = ""      # error_description máy chủ trả về khi DCR bị từ chối (để báo minh bạch)
        dcr_mismatch = False
        if not client_id and md.get("registration_endpoint"):
            try:
                async with httpx.AsyncClient(timeout=20) as client:
                    r = await client.post(md["registration_endpoint"], json={
                        "client_name": "TISA BOT", "redirect_uris": [redirect_uri],
                        "grant_types": ["authorization_code", "refresh_token"],
                        "response_types": ["code"], "token_endpoint_auth_method": "none",
                    })
                    if r.status_code in (200, 201):
                        reg = r.json() or {}
                        if _dcr_redirect_mismatch(reg, redirect_uri):
                            dcr_mismatch = True
                        else:
                            client_id = reg.get("client_id", "")
                            tisa_oauth_cimd.luu_client(may_chu, redirect_uri, client_id, "dcr")
                    else:
                        try:
                            dcr_detail = (r.json() or {}).get("error_description", "") or ""
                        except Exception:
                            dcr_detail = ""
            except Exception as e:
                print(f"[oauth dcr] {e}", file=sys.stderr)
        if not client_id:
            _tay = mcp_store.connection_secrets(conn_id) or {}   # (c) client chủ tự nhập trong kết nối
            if str(_tay.get("client_id") or "").strip():
                client_id = str(_tay["client_id"]).strip()
                client_secret = _tay.get("client_secret") or ""
                dcr_mismatch = False
        if dcr_mismatch:
            return {"ok": False, "error": localefmt.chu(
                "Nhà cung cấp trả về một ứng dụng đăng nhập dùng chung không chấp nhận địa chỉ quay về của TISA BOT ("
                + redirect_uri + "). Trang đăng nhập của họ sẽ báo lỗi dù bạn nhập đúng mật khẩu, nên đừng thử lại "
                "mật khẩu. Đây là giới hạn phía nhà cung cấp: cần họ cho tự đăng ký đúng địa chỉ này. Trong lúc chờ, "
                "dùng API key hoặc cách kết nối khác nếu nhà cung cấp có.",
                "The provider answered with a shared sign-in app that does not accept TISA BOT's return address ("
                + redirect_uri + "). Their sign-in page will fail even with the right password, so retrying the "
                "password will not help. This is a provider-side limit: they need to allow registering this address. "
                "Meanwhile, use an API key or another way to connect if the provider offers one.")}
        if not client_id:
            # Máy chủ MCP chỉ nhận ứng dụng được cấp phép sẵn + tắt tự đăng ký (DCR). Với Meta Ads
            # đây là beta giới hạn (allowlist client như ChatGPT/Claude/Perplexity) - không phải lỗi
            # máy user, và dán client_id thủ công cũng không qua được resource server. Báo trung thực.
            msg = localefmt.chu(
                "Máy chủ này chưa cho phép kết nối tự phục vụ: nó chỉ chấp nhận các ứng dụng "
                "được nhà cung cấp cấp phép sẵn và đã TẮT tự đăng ký ứng dụng (DCR). Đây là giới "
                "hạn phía nhà cung cấp (Meta Ads đang mở beta dần theo tài khoản), không phải lỗi "
                "máy bạn - thử lại sau khi tài khoản được mở.",
                "This server does not allow self-service connections yet: it only accepts apps "
                "pre-approved by the provider and has TURNED OFF dynamic client registration (DCR). "
                "This is a provider-side limit (Meta Ads is rolling out its beta account by account), "
                "not a problem with your machine - try again once your account is enabled.")
            if dcr_detail:
                msg += localefmt.chu(f" (máy chủ báo: {dcr_detail})", f" (server says: {dcr_detail})")
            return {"ok": False, "error": msg}
        scopes = _pick_scopes(md, ent, conn.get("perm"))
        scope_param, scope_sep = "scope", " "
        extra_params = {}
        add_resource = True
        resource = canonical_resource(conn["url"], md.get("_prm_resource"))
        provider = ""

    is_meta = provider == "meta"
    if is_meta:
        redirect_uri = _meta_localhost(redirect_uri)   # Meta chỉ miễn HTTP cho 'localhost'
    verifier = _secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    state = _secrets.token_urlsafe(24)
    now = time.time()
    for k in [k for k, v in _pending.items() if now - v["ts"] > _PENDING_TTL]:
        _pending.pop(k, None)
    _pending[state] = {"conn_id": conn_id, "verifier": verifier, "token_endpoint": token_endpoint,
                       "client_id": client_id, "client_secret": client_secret,
                       "redirect_uri": redirect_uri, "provider": provider, "ts": now,
                       "discovery": not explicit, "retry": _retry, "resource": resource, "may_chu": may_chu,
                       "after": dict(after or {})}
    q = {"response_type": "code", "client_id": client_id, "redirect_uri": redirect_uri, "state": state}
    if not is_meta:                   # Meta classic flow KHÔNG dùng PKCE (client_secret đủ)
        q["code_challenge"] = challenge
        q["code_challenge_method"] = "S256"
    if is_meta:
        # Đã cấp quyền một lần rồi thì Facebook đi đường tắt "Tiếp tục với tên X" và KHÔNG hiện
        # lại màn "Chọn nội dung bạn cho phép" - tức là không tick thêm được Trang/tài khoản mới.
        # auth_type=rerequest là cách Meta khai để ép hiện lại đầy đủ hộp thoại quyền.
        # https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow/
        q["auth_type"] = "rerequest"
    if scopes:
        q[scope_param] = scope_sep.join(scopes)
    if add_resource:
        q["resource"] = resource      # RFC 8707 - server bỏ qua nếu không dùng; giá trị chuẩn ở canonical_resource
    q.update(extra_params)            # vd Google: access_type=offline, prompt=consent (để có refresh_token)
    # (V5.08) client_id, token_endpoint, resource nằm trong _pending, chỉ ghi vào kho khi đăng nhập XONG (handle_callback). Trước đây ghi
    # ngay ở đây, nên bấm Kết nối lại rồi đóng trang là đăng nhập đang tốt bị gắn nhầm client mới, lần gia hạn sau văng.
    out = {"ok": True, "url": authorize_endpoint + "?" + urllib.parse.urlencode(q)}
    if dan_link:
        out.update(dan_link=True, quay_ve=redirect_uri)
    return out


# A self-added (custom) connection that answers 401 is usually an OAuth server: the form and the chat tool both used to
# stop at "check your key". These two pieces let both offer the sign-in instead.
async def offers_sign_in(url):
    """True when the MCP `url` publishes OAuth metadata TISA BOT can sign in with (mcp_probe)."""
    try:
        return bool(await _discover(url))
    except Exception:
        return False


_UNAUTHORIZED = re.compile(r"\b401\b|unauthori[sz]ed", re.IGNORECASE)


def looks_unauthorized(error):
    """True when a connection test failed because the server wants credentials (HTTP 401)."""
    return bool(_UNAUTHORIZED.search(str(error or "")))


async def begin_custom_sign_in(conn_id, redirect_uri, after=None):
    """Switch a self-added connection to OAuth and return start_auth's answer ({ok, url} or {ok: False, error}).

    On failure the connection goes back to header auth unless it already holds a token, so the owner's URL and headers
    stay as typed and the edit form opens again (same rule as /connect/oauth/start)."""
    conn = mcp_store.get_connection(conn_id) or {}
    if not conn:
        return {"ok": False, "error": localefmt.chu("Kết nối không tồn tại", "Connection does not exist")}
    previous = conn.get("auth") or "header"
    mcp_store.update_connection(conn_id, {"auth": "oauth"})
    res = await start_auth(conn_id, redirect_uri, after=after)
    if not res.get("ok") and not status(conn_id).get("connected"):
        mcp_store.update_connection(conn_id, {"auth": previous if previous != "oauth" else "header"})
    return res


def _email_from_id_token(idt):
    """Bóc email từ id_token (JWT) Google trả về khi scope có openid+email - để tự đặt tên
    tài khoản. Chỉ đọc payload hiển thị, không cần verify chữ ký (token lấy trực tiếp qua TLS)."""
    try:
        payload = (idt or "").split(".")[1]
        payload += "=" * (-len(payload) % 4)
        data = json.loads(base64.urlsafe_b64decode(payload.encode()))
        return data.get("email") or ""
    except Exception:
        return ""


async def handle_callback(state, code, error="", error_description=""):
    p = _pending.pop(state or "", None)
    if not p:
        return {"ok": False, "error": localefmt.chu("Phiên OAuth không hợp lệ hoặc đã hết hạn - thử lại từ đầu",
                                                    "The OAuth session is invalid or has expired - start again")}
    if error and p.get("discovery") and p.get("retry", 0) < _SCOPE_THU_LAI:
        import tisa_oauth_cimd
        if tisa_oauth_cimd.la_loi_client(error, error_description):   # client đã lưu hỏng: bỏ, đăng ký lại
            tisa_oauth_cimd.bo_client(p.get("may_chu", ""), p["redirect_uri"])
            again = await start_auth(p["conn_id"], p["redirect_uri"], _retry=p.get("retry", 0) + 1, after=p.get("after"),
                                     _bo_client_cu=True)
            if again.get("ok"):
                return {"ok": False, "retry_url": again["url"], "conn_id": p["conn_id"]}
    if error:
        # Nhà cung cấp báo lỗi ngay ở bước xin quyền: KHÔNG có code để đổi. Trước 0.175.1 TISA BOT vẫn đem chuỗi rỗng đi đổi
        # và chỉ hiện "invalid_grant", che mất lỗi thật.
        if error == "invalid_scope" and p.get("discovery") and p.get("retry", 0) < _SCOPE_THU_LAI:
            bad = _scope_bi_tu_choi(error_description)

            def _chan(ent):
                if bad:
                    cu = list(ent.get("blocked_scopes") or [])
                    ent["blocked_scopes"] = cu + [x for x in bad if x not in cu]
                else:
                    ent["scope_omit"] = True   # không biết phạm vi nào sai: thử lại không xin phạm vi nào
                return ent
            _sua(p["conn_id"], _chan)
            again = await start_auth(p["conn_id"], p["redirect_uri"], _retry=p.get("retry", 0) + 1,
                                     after=p.get("after"))
            if again.get("ok"):
                return {"ok": False, "retry_url": again["url"], "conn_id": p["conn_id"]}
        detail = f"{error}: {error_description}" if error_description else error
        return {"ok": False, "conn_id": p["conn_id"], "error": localefmt.chu(
            "Nhà cung cấp từ chối đăng nhập (" + detail[:300] + "). Bấm Kết nối lại để thử từ đầu.",
            "The provider refused the sign-in (" + detail[:300] + "). Press Connect again to start over.")}
    is_meta = (p.get("provider") == "meta")
    try:
        if is_meta:
            # Facebook: đổi code→token bằng GET, KHÔNG grant_type/PKCE, client_secret bắt buộc.
            async with httpx.AsyncClient(timeout=20) as client:
                r = await client.get(p["token_endpoint"], params={
                    "client_id": p["client_id"], "client_secret": p.get("client_secret", ""),
                    "redirect_uri": p["redirect_uri"], "code": code})
            tk = r.json()
            if not (isinstance(tk, dict) and tk.get("access_token")):
                return {"ok": False, "error": _meta_token_error(tk, p["redirect_uri"])}
            # Upgrade to the ~60-day token right away. A short-lived one lasts 1-2 h, and the Page tokens read with it
            # die with it, so falling back to it silently made Page tools stop a few hours later with "Session has
            # expired" (#1926). Refuse the sign-in with Meta's reason instead.
            ll, why = await _meta_longlive_detail(p["token_endpoint"], p["client_id"], p.get("client_secret", ""),
                                                  tk["access_token"])
            if not ll:
                return {"ok": False, "error": localefmt.chu(
                    f"Facebook không cấp mã dài hạn ({why}). Mã ngắn hạn chỉ dùng được 1-2 giờ nên TISA BOT không "
                    f"lưu nó. Kiểm tra App secret khớp đúng app, rồi bấm Kết nối lại.",
                    f"Facebook did not issue a long-lived token ({why}). A short-lived one lasts only 1-2 hours, so "
                    f"TISA BOT does not keep it. Check the App secret belongs to this app, then press Connect again.")}
            tk = ll
        else:
            data = {"grant_type": "authorization_code", "code": code, "redirect_uri": p["redirect_uri"],
                    "client_id": p["client_id"], "code_verifier": p["verifier"]}
            if p.get("client_secret"):   # client bảo mật (vd Google Web app) cần secret khi đổi token
                data["client_secret"] = p["client_secret"]
            if p.get("resource"):
                data["resource"] = p["resource"]
            async with httpx.AsyncClient(timeout=20) as client:
                r = await client.post(p["token_endpoint"], data=data, headers={"Accept": "application/json"})
            tk = r.json()
            if "access_token" not in tk:
                import tisa_oauth_cimd
                if isinstance(tk, dict) and p.get("discovery") and tisa_oauth_cimd.la_loi_client(tk.get("error"), tk.get("error_description")):
                    tisa_oauth_cimd.bo_client(p.get("may_chu", ""), p["redirect_uri"])
                return {"ok": False, "error": localefmt.chu("Đổi code thất bại: ", "Code exchange failed: ")
                        + json.dumps(tk, ensure_ascii=False)[:200]}
    except Exception as e:
        return {"ok": False, "error": localefmt.chu(f"Đổi code thất bại: {type(e).__name__}: {e}",
                                                    f"Code exchange failed: {type(e).__name__}: {e}")}
    store = _load()
    ent = store.get(p["conn_id"]) or {}
    first_auth = not ent.get("access_token")   # lần đăng nhập ĐẦU (chưa từng có token) mới tự đặt tên
    # (V4.42) Nhà cung cấp này đổi refresh token mỗi lần gia hạn (đã thấy ở kết nối này hoặc kết nối khác cùng máy chủ token):
    # giữ dấu "xoay" để chế độ Nhiều máy không chép đăng nhập này sang máy khác (xem tisa_nhieu_may.TOKEN_XOAY).
    if ent.get("xoay") or any(isinstance(v, dict) and v.get("xoay") and v.get("token_endpoint") == p["token_endpoint"]
                              for v in store.values()):
        ent["xoay"] = True
    # Facebook không cấp refresh_token; long-lived ~60 ngày, gia hạn bằng fb_exchange_token (xem _refresh).
    ent.update(client_id=p["client_id"], token_endpoint=p["token_endpoint"])
    if p.get("resource"):
        ent["resource"] = p["resource"]    # the token and refresh requests name the same resource (MCP authorization spec)
    else:
        ent.pop("resource", None)
    ent.update(access_token=secrets_store.encrypt(tk["access_token"]),
               refresh_token=secrets_store.encrypt(tk.get("refresh_token", "")),
               provider=p.get("provider", ""),
               # scope THẬT được cấp (không phải scope đã xin): dùng để phát hiện "đăng nhập
               # xanh nhưng thiếu quyền" mà không phải chờ một tool cụ thể chết. Không phải bí
               # mật (chỉ là danh sách phạm vi) nên lưu thẳng, khỏi mã hoá.
               scopes=str(tk.get("scope") or ""),
               expires_at=time.time() + float(tk.get("expires_in") or (5184000 if is_meta else 3600)))
    ent = _giu(p["conn_id"], lambda cu: ent)
    _LOI_GIA_HAN.pop(p["conn_id"], None)
    if tk.get("refresh_token"):
        await asyncio.to_thread(_so_chu, p["conn_id"], ent, True)       # vừa đăng nhập ở bản này: bản này giữ quyền gia hạn
    return {"ok": True, "conn_id": p["conn_id"], "first_auth": first_auth,
            "email": _email_from_id_token(tk.get("id_token", "")), "after": p.get("after") or {}}


# (V5.08) Vì sao lần gia hạn gần nhất hỏng, để trang Kết nối nói đúng: chỉ khi nhà cung cấp thu hồi thật mới bảo đăng nhập lại.
# kieu: "het" (thu hồi, phải đăng nhập lại) | "tam" (mạng, dịch vụ bận: TISA BOT tự thử lại) | "chu" (bản TISA BOT khác đang giữ).
_LOI_GIA_HAN = {}
_NGHI_HET = 1800      # đăng nhập đã bị thu hồi thì nửa giờ mới hỏi lại một lần, khỏi gọi nhà cung cấp ở mỗi lượt dùng
_LOI_TAM = ("temporarily_unavailable", "server_error", "slow_down", "internal_error", "timeout", "rate_limit", "too_many")


def loi_gia_han(conn_id) -> str:
    return str((_LOI_GIA_HAN.get(conn_id) or {}).get("kieu") or "")


def _ghi_loi(conn_id, kieu, dau="") -> None:
    cu = _LOI_GIA_HAN.get(conn_id) or {}
    lan = int(cu.get("lan") or 0) + 1 if (cu.get("kieu"), cu.get("dau")) == (kieu, dau) else 1
    _LOI_GIA_HAN[conn_id] = {"kieu": kieu, "luc": time.time(), "dau": dau, "lan": lan}


def _dang_nghi(truoc, dau) -> bool:
    """Vừa hỏng với đúng mã này thì khoan gọi nhà cung cấp: bị thu hồi nghỉ nửa giờ; dịch vụ bận nghỉ 3 giây rồi giãn dần tới 2 phút."""
    if not truoc or truoc.get("dau") != dau:
        return False
    nghi = _NGHI_HET if truoc["kieu"] == "het" else min(120, 3 * 2 ** min(truoc["lan"] - 1, 9)) if truoc["kieu"] == "tam" else 0
    return time.time() - truoc["luc"] < nghi


def _bi_thu_hoi(ma_http, tk) -> bool:
    """Nhà cung cấp từ chối hẳn (400, 401 kèm câu trả lời JSON) hay chỉ đang bận. Mỗi hãng đặt tên lỗi một kiểu (invalid_grant,
    invalid_request "refresh token revoked", invalid_token, lỗi bọc trong object...), nên chỉ loại ra các mã tạm thời đã biết."""
    if ma_http not in (400, 401) or not isinstance(tk, dict) or not tk:
        return False
    e = tk.get("error")
    chu = " ".join(str(x) for x in ((e.get("code"), e.get("type"), e.get("status")) if isinstance(e, dict) else (e, tk.get("code")))).lower()
    return not any(x in chu for x in _LOI_TAM)


async def _gui_gia_han(url, data):
    """POST xin token mới. Chỉ gửi lại khi CHẮC là yêu cầu chưa tới nơi (không nối được máy chủ): gửi hai lần một refresh token xoay là
    bị thu hồi."""
    for lan in range(3):
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(30, connect=10)) as client:
                return await client.post(url, data=data, headers={"Accept": "application/json"})
        except (httpx.ConnectError, httpx.ConnectTimeout):
            if lan == 2:
                raise
            await asyncio.sleep(1 + lan)


async def _refresh(conn_id, ent):
    # Facebook: KHÔNG có refresh_token - gia hạn bằng cách re-exchange chính access_token hiện tại
    # qua fb_exchange_token. Hết hạn (~60 ngày) hoặc bị thu hồi thì phải đăng nhập lại.
    if ent.get("provider") == "meta":
        cur = secrets_store.decrypt(ent.get("access_token", ""))
        cs = mcp_store.connection_secrets(conn_id).get("client_secret")
        ll = await _meta_longlive(ent.get("token_endpoint"), ent.get("client_id"), cs, cur)
        if not ll:
            return None
        moi = dict(access_token=secrets_store.encrypt(ll["access_token"]),
                   expires_at=time.time() + float(ll.get("expires_in") or 5184000))
        return _giu(conn_id, lambda kho: {**(kho or ent), **moi})
    rt = secrets_store.decrypt(ent.get("refresh_token", ""))
    if not (rt and ent.get("token_endpoint") and ent.get("client_id")):
        return None
    dau = hashlib.sha256(rt.encode()).hexdigest()[:12]
    truoc = _LOI_GIA_HAN.get(conn_id) or {}
    if _dang_nghi(truoc, dau):
        return None
    chu = await asyncio.to_thread(_so_chu, conn_id, ent)
    if chu != _toi():
        _ghi_loi(conn_id, "chu", dau)
        print(f"[oauth refresh] {conn_id}: kết nối do bản TISA BOT khác giữ ({chu}), bản này không gia hạn để khỏi làm nhà cung cấp thu hồi token",
              file=sys.stderr)
        return None
    try:
        data = {"grant_type": "refresh_token", "refresh_token": rt, "client_id": ent["client_id"]}
        cs = mcp_store.connection_secrets(conn_id).get("client_secret")
        if cs:   # BYO client bảo mật (Google) - refresh cũng cần client_secret
            data["client_secret"] = cs
        if ent.get("resource"):
            data["resource"] = ent["resource"]
        r = await _gui_gia_han(ent["token_endpoint"], data)
        try:
            tk = r.json()
        except ValueError:
            tk = {}
        if not (isinstance(tk, dict) and tk.get("access_token")):
            _ghi_loi(conn_id, "het" if _bi_thu_hoi(r.status_code, tk) else "tam", dau)
            # (V4.42) Trước đây im lặng: kết nối văng mà nhật ký không có dòng nào. Chỉ ghi mã lỗi, không ghi token.
            loi = tk if isinstance(tk, dict) else {}
            print(f"[oauth refresh] {conn_id}: HTTP {r.status_code} {str(loi.get('error') or '')[:60]} "
                  f"{str(loi.get('error_description') or '')[:160]}", file=sys.stderr)
            return None
    except Exception as e:
        _ghi_loi(conn_id, "tam", dau)
        print(f"[oauth refresh] {conn_id}: {type(e).__name__}: {e}", file=sys.stderr)
        return None
    moi = dict(access_token=secrets_store.encrypt(tk["access_token"]), expires_at=time.time() + float(tk.get("expires_in") or 3600))
    if tk.get("scope"):   # Google trả lại scope mỗi lần refresh - giữ bản mới nhất
        moi["scopes"] = str(tk["scope"])
    if tk.get("refresh_token"):
        moi["refresh_token"] = secrets_store.encrypt(tk["refresh_token"])
        if tk["refresh_token"] != rt:
            # (V4.42) Token xoay (SnapGen, HeyGen, Canva): token cũ hết dùng được, ai dùng lại thì nhà cung cấp thu hồi cả kết nối.
            moi["xoay"] = True

    def _nhan(kho):
        # Trong lúc chờ nhà cung cấp mà chủ vừa đăng nhập lại xong thì giữ đăng nhập mới, bỏ kết quả của lượt cũ.
        if kho.get("refresh_token") and secrets_store.decrypt(kho["refresh_token"]) != rt:
            return kho
        return {**(kho or ent), **moi}
    _LOI_GIA_HAN.pop(conn_id, None)
    return _giu(conn_id, _nhan)


# One refresh at a time per connection (0.400.0). Discovery, the health sweep and parallel tool calls all ask for
# headers, and near expiry each of them used to refresh on its own with the SAME refresh token. Providers that rotate
# refresh tokens (Canva: single use) reject the second use, and OAuth 2.1 lets them revoke the whole grant on reuse,
# which is the "Canva lost its connection mid-session" report (owner, 2026-10-29). Callers that queue behind a refresh
# read the token it saved instead of refreshing again.
_refresh_locks: dict = {}


def _bearer(ent) -> dict:
    tok = secrets_store.decrypt((ent or {}).get("access_token", ""))
    return {"Authorization": f"Bearer {tok}"} if tok else {}


# (V5.08) Gia hạn chạy trên MỘT vòng lặp riêng, không ai cắt ngang được. Trước đây nó chạy ngay trong lượt chat: bấm Dừng (hoặc hết giờ chờ)
# đúng lúc yêu cầu đã gửi đi là mã mới mất, mã cũ đã bị nhà cung cấp hủy, lần dùng sau văng. Một vòng lặp cũng là một chỗ khóa duy nhất,
# kể cả khi luồng khác gọi bằng asyncio.run.
_vong = {"loop": None}
_dang_chay = set()
_KHOA_VONG = threading.Lock()


def _vong_rieng():
    with _KHOA_VONG:
        if _vong["loop"] is None:
            loop = asyncio.new_event_loop()
            threading.Thread(target=loop.run_forever, name="tisa-gia-han", daemon=True).start()
            _vong["loop"] = loop
        return _vong["loop"]


async def _chay_tron(coro):
    """Chạy `coro` ở vòng lặp riêng và đợi kết quả. Bên gọi bị hủy thì việc vẫn chạy tới cùng."""
    f = asyncio.run_coroutine_threadsafe(coro, _vong_rieng())
    _dang_chay.add(f)
    f.add_done_callback(_dang_chay.discard)
    return await asyncio.shield(asyncio.wrap_future(f))


def _doi_xong(giay=8) -> None:
    """Tắt hay khởi động lại TISA BOT đúng lúc đang gia hạn: đợi nhận xong mã mới rồi mới tắt."""
    het = time.time() + giay
    while _dang_chay and time.time() < het:
        time.sleep(0.05)
    _ghi_not()


atexit.register(_doi_xong)


async def auth_headers(conn_id, force=False, rejected=""):
    """{"Authorization": "Bearer ..."} cho connection oauth; tự refresh khi sắp hết hạn.

    `force` (0.400.0): the server just answered 401 to the header `rejected` (the full "Bearer ..." value). Refresh
    even though `expires_at` says the token is fresh, unless another caller already replaced that token."""
    ent = _load().get(conn_id)
    if not ent or not ent.get("access_token"):
        return {}
    if not force and time.time() <= float(ent.get("expires_at") or 0) - 60:
        return _bearer(ent)
    return await _chay_tron(_gia_han(conn_id, ent, force, rejected))


async def _gia_han(conn_id, ent, force, rejected):
    lock = _refresh_locks.setdefault(conn_id, asyncio.Lock())
    async with lock:
        ent = _load().get(conn_id) or ent          # someone may have refreshed while we waited
        due = time.time() > float(ent.get("expires_at") or 0) - 60
        replaced = force and _bearer(ent).get("Authorization", "") != rejected
        if due or (force and not replaced):
            ent = await _refresh(conn_id, ent) or ent
    return _bearer(ent)


def credentials_file(conn_id, fmt):
    """Nội dung file credential cho connector STDIO dùng OAuth. Trả chuỗi JSON, hoặc "" nếu chưa
    đăng nhập / thiếu dữ kiện / format không biết.

    Vì sao cần: auth_headers() ở trên phục vụ connector transport=http (nhét Bearer vào header).
    Connector stdio (vd google-ads) chạy tiến trình con và chỉ nhận credential qua FILE + biến môi
    trường. Hàm này bắc cầu giữa hai kiểu đó.

    ĐỒNG BỘ, không gọi mạng: file ADC chứa refresh_token, chính tiến trình con sẽ tự đổi lấy
    access token khi cần. Nên KHÔNG refresh ở đây."""
    if fmt != "google_adc":
        return ""
    ent = _load().get(conn_id) or {}
    rt = secrets_store.decrypt(ent.get("refresh_token", ""))
    if not rt:
        return ""
    sec = mcp_store.connection_secrets(conn_id) or {}
    cid = sec.get("client_id") or ent.get("client_id") or ""
    cs = sec.get("client_secret") or ""
    if not (cid and cs):
        return ""
    # Đúng khuôn file gcloud sinh ra ở ~/.config/gcloud/application_default_credentials.json
    return json.dumps({"type": "authorized_user", "client_id": cid,
                       "client_secret": cs, "refresh_token": rt}, ensure_ascii=False, indent=2)


# What a connector's `oauth_env` may hand to its process. A closed list: the access token is left out on purpose,
# because it dies within the hour and a process given only that would fail an hour after every start.
OAUTH_ENV_PARTS = ("client_id", "client_secret", "refresh_token")


def credentials_env(conn_id, mapping):
    """{ENV_NAME: value} for a STDIO connector that reads its Google sign-in from variables, not from a file.

    `mapping` is the connector's `oauth_env`, e.g. {"refresh_token": "GOOGLE_REFRESH_TOKEN", "client_id":
    "GOOGLE_CLIENT_ID", "client_secret": "GOOGLE_CLIENT_SECRET"}. Why it exists: `credentials_file` covers servers
    that read an ADC file (Google Ads, Analytics), while some servers (Stape's Tag Manager MCP) take the same three
    values as variables and never look at a file.

    All or nothing: without a refresh token (not signed in yet) or without the client pair, it returns {} so the
    process starts unconfigured and says so, instead of half-signed-in. No network: the process refreshes the access
    token itself."""
    if not isinstance(mapping, dict) or not mapping:
        return {}
    ent = _load().get(conn_id) or {}
    rt = secrets_store.decrypt(ent.get("refresh_token", ""))
    if not rt:
        return {}
    sec = mcp_store.connection_secrets(conn_id) or {}
    parts = {"client_id": sec.get("client_id") or ent.get("client_id") or "",
             "client_secret": sec.get("client_secret") or "",
             "refresh_token": rt}
    if not (parts["client_id"] and parts["client_secret"]):
        return {}
    out = {}
    for part, env_name in mapping.items():
        if part in OAUTH_ENV_PARTS and isinstance(env_name, str) and env_name.strip():
            out[env_name.strip()] = parts[part]
    return out


def renewable(ent) -> bool:
    """Whether the end date of this sign-in should be left alone (True) or shown and reminded (False). Only Meta is
    reminded: its ~60-day token can only be re-exchanged while still valid, often with the same end date (issue #1926
    follow-up). Other providers either hold a refresh token or store a guessed one-hour `expires_at` (no `expires_in`
    in their reply) that says nothing about when the sign-in really stops, so reminding them raised false alarms."""
    return (ent or {}).get("provider") != "meta"


def expiry_info(conn_id) -> dict:
    """{"expires_at": seconds, "renewable": bool} of a signed-in OAuth connection, {} when not signed in. Never holds a
    token. A renewable sign-in's `expires_at` is only its short access token (often one hour), not a date to show."""
    ent = _load().get(conn_id) or {}
    if not ent.get("access_token"):
        return {}
    return {"expires_at": float(ent.get("expires_at") or 0), "renewable": renewable(ent)}


async def try_extend(conn_id) -> dict:
    """Try once to push back a non-renewable expiry (Meta: fb_exchange_token while the token is still valid). Returns
    expiry_info afterwards. Shares the per-connection lock with auth_headers so it never races a refresh."""
    ent = _load().get(conn_id)
    if not ent or not ent.get("access_token"):
        return {}
    return await _chay_tron(_noi_han(conn_id, ent))


async def _noi_han(conn_id, ent):
    lock = _refresh_locks.setdefault(conn_id, asyncio.Lock())
    async with lock:
        ent = _load().get(conn_id) or ent
        old_end = float(ent.get("expires_at") or 0)
        if ent.get("provider") == "meta" and time.time() < old_end:
            try:
                cur = secrets_store.decrypt(ent.get("access_token", ""))
                cs = mcp_store.connection_secrets(conn_id).get("client_secret")
                ll = await _meta_longlive(ent.get("token_endpoint"), ent.get("client_id"), cs, cur)
                # Move the end date only when Meta states a real, later one. Without `expires_in` the old code guessed
                # 60 days, which silenced the reminder while the token still died on its old date; and the same
                # remaining time measured again each day would shift the date by seconds and ring the bell daily.
                new_end = time.time() + float(ll["expires_in"]) if ll and ll.get("expires_in") else 0
                if ll and ll.get("access_token") and new_end > old_end + 86400:
                    moi = dict(access_token=secrets_store.encrypt(ll["access_token"]), expires_at=new_end)
                    _giu(conn_id, lambda kho: {**(kho or ent), **moi})
            except Exception as e:  # noqa: BLE001
                print(f"[oauth extend] {type(e).__name__}", file=sys.stderr)
    return expiry_info(conn_id)


def status(conn_id):
    ent = _load().get(conn_id) or {}
    rep = scope_report(conn_id)
    return {"connected": bool(ent.get("access_token")), "expires_at": float(ent.get("expires_at") or 0), "loi": loi_gia_han(conn_id),
            "scopes_known": rep["known"], "scopes_missing": short_scopes(rep["missing"])}


def forget(conn_id):
    _LOI_GIA_HAN.pop(conn_id, None)
    if conn_id in _load():
        _sua(conn_id, lambda cu: None)
    return {"ok": True}
