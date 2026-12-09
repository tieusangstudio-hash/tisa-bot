"""Link cố định cho TISA BOT bằng API Cloudflare (V4.20).

Chủ dặn 09/12/2026: học viên/nhân viên ở nhà phải vào được bằng một link đẹp, cố định theo tên miền của chủ
(vd https://nhanvien.hocvientisa.com/nv/). Không bắt chủ tự vào Zero Trust tạo tunnel bằng tay, và không để link
tự đổi mỗi lần khởi động lại như link tạm trycloudflare.

Chủ chỉ dán một khoá API Cloudflare (API Token) một lần và gõ tên miền con. TISA BOT tự:
  1. đọc danh sách tên miền (zone) khoá được quyền,
  2. tạo (hoặc dùng lại) một tunnel tên "tisabot-<tên miền con>" do Cloudflare quản cấu hình,
  3. trỏ tên miền con đó về TISA BOT trên máy này (ingress),
  4. tạo/sửa bản ghi DNS CNAME <tên miền con> -> <tunnel>.cfargotunnel.com (có bật proxy),
  5. lấy token chạy tunnel và bật Truy cập từ xa ở chế độ token (remote_tunnel.py lo phần chạy cloudflared).

Chạy lại với cùng tên miền con là an toàn: tunnel và bản ghi DNS được dùng lại, không đẻ thêm.

Khoá API KHÔNG được lưu: chỉ dùng trong lượt gọi rồi bỏ. Cái được lưu là token chạy tunnel (đã mã hoá như trước,
config._SECRET_PATHS), đủ để cloudflared chạy lại sau mỗi lần khởi động.

Quyền khoá cần: Account > Cloudflare Tunnel > Edit, Zone > DNS > Edit, Zone > Zone > Read.
"""
from __future__ import annotations

import os
import re

import httpx

API = os.getenv("TISA_CF_API", "https://api.cloudflare.com/client/v4").rstrip("/")
TIMEOUT = 25

NHAN_RE = re.compile(r"^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$")


class LoiCF(Exception):
    """Lỗi đọc được cho chủ (tiếng Việt)."""


def _goi_y_quyen() -> str:
    return ("Khoá cần đủ 3 quyền: Account › Cloudflare Tunnel › Edit, Zone › DNS › Edit, Zone › Zone › Read "
            "(và chọn đúng tên miền ở mục Zone Resources).")


def _dich_loi(j: dict, viec: str) -> str:
    loi = (j or {}).get("errors") or []
    ma = {int(e.get("code") or 0) for e in loi if isinstance(e, dict)}
    chu = "; ".join(str(e.get("message") or "") for e in loi if isinstance(e, dict))[:300]
    if ma & {10000, 9109, 6003, 6111, 1000}:
        return "Khoá API Cloudflare không hợp lệ hoặc thiếu quyền khi %s. %s" % (viec, _goi_y_quyen())
    return "Cloudflare báo lỗi khi %s: %s" % (viec, chu or "không rõ lý do")


async def _cf(c: httpx.AsyncClient, method: str, path: str, viec: str, **kw):
    try:
        r = await c.request(method, API + path, **kw)
    except httpx.HTTPError as e:
        raise LoiCF("Không nối được tới Cloudflare khi %s (%s). Kiểm tra mạng rồi thử lại." % (viec, type(e).__name__))
    try:
        j = r.json()
    except Exception:
        raise LoiCF("Cloudflare trả lời lạ khi %s (mã %s)." % (viec, r.status_code))
    if r.status_code >= 400 or not j.get("success", False):
        raise LoiCF(_dich_loi(j, viec))
    return j.get("result")


def _client(api_token: str) -> httpx.AsyncClient:
    t = (api_token or "").strip()
    if t.lower().startswith("bearer "):
        t = t[7:].strip()
    if not t or len(t) < 20 or any(ch.isspace() for ch in t):
        raise LoiCF("Dán khoá API Cloudflare (API Token) vào trước. Khoá là một chuỗi dài, không có dấu cách.")
    return httpx.AsyncClient(timeout=TIMEOUT, headers={"Authorization": "Bearer " + t},
                             trust_env=False, follow_redirects=False)


async def ds_ten_mien(api_token: str) -> list:
    """[{id, ten, account_id, trang_thai}] các tên miền khoá này thấy."""
    async with _client(api_token) as c:
        kq = await _cf(c, "GET", "/zones", "đọc danh sách tên miền", params={"per_page": 50})
    out = []
    for z in kq or []:
        acc = (z.get("account") or {}).get("id") or ""
        if z.get("id") and z.get("name") and acc:
            out.append({"id": z["id"], "ten": z["name"], "account_id": acc, "trang_thai": z.get("status") or ""})
    if not out:
        raise LoiCF("Khoá này không thấy tên miền nào. " + _goi_y_quyen())
    return out


def chuan_nhan(nhan: str) -> str:
    n = (nhan or "").strip().lower().strip(".")
    if not NHAN_RE.match(n):
        raise LoiCF("Tên miền con chỉ gồm chữ thường không dấu, số và dấu gạch ngang, vd: nhanvien, hocvien, tisabot.")
    return n


async def cai_dat(api_token: str, zone_id: str, nhan: str, dich: str, ghi_de: bool = False) -> dict:
    """Tạo hoặc dùng lại tunnel + DNS cho <nhan>.<tên miền>. Trả {hostname, tunnel_id, token, tunnel_moi, dns}."""
    nhan = chuan_nhan(nhan)
    async with _client(api_token) as c:
        z = await _cf(c, "GET", "/zones/%s" % zone_id, "đọc tên miền đã chọn")
        acc = ((z or {}).get("account") or {}).get("id")
        if not acc:
            raise LoiCF("Không đọc được tài khoản Cloudflare của tên miền này.")
        host = "%s.%s" % (nhan, z["name"])
        ten_tunnel = "tisabot-" + host.replace(".", "-")[:50]

        # 1. Tunnel: dùng lại nếu đã có (bấm lần hai, hay cài lại máy), không thì tạo mới.
        cu = await _cf(c, "GET", "/accounts/%s/cfd_tunnel" % acc, "tìm tunnel cũ",
                       params={"name": ten_tunnel, "is_deleted": "false"})
        tunnel_moi = not cu
        if cu:
            tid = cu[0]["id"]
        else:
            moi = await _cf(c, "POST", "/accounts/%s/cfd_tunnel" % acc, "tạo tunnel",
                            json={"name": ten_tunnel, "config_src": "cloudflare"})
            tid = moi["id"]

        # 2. Cấu hình: tên miền con -> TISA BOT trên máy này; còn lại trả 404.
        await _cf(c, "PUT", "/accounts/%s/cfd_tunnel/%s/configurations" % (acc, tid), "trỏ tên miền về máy này",
                  json={"config": {"ingress": [{"hostname": host, "service": dich, "originRequest": {}},
                                               {"service": "http_status:404"}]}})

        # 3. DNS: CNAME về tunnel, bật proxy (đám mây cam).
        dich_dns = "%s.cfargotunnel.com" % tid
        ds = await _cf(c, "GET", "/zones/%s/dns_records" % zone_id, "đọc bản ghi DNS", params={"name": host})
        ban_ghi = {"type": "CNAME", "name": host, "content": dich_dns, "proxied": True, "ttl": 1,
                   "comment": "TISA BOT - truy cập từ xa"}
        if ds:
            khac = [r for r in ds if not (r.get("type") == "CNAME" and r.get("content") == dich_dns)]
            if khac and not ghi_de:
                r0 = khac[0]
                raise LoiCF("Tên %s đang dùng cho việc khác (bản ghi %s → %s). Chọn tên miền con khác, hoặc tick "
                            "\"Ghi đè\" nếu chắc chắn bỏ bản ghi cũ." % (host, r0.get("type"), r0.get("content")))
            # Bỏ các bản ghi thừa trước (A và AAAA không đứng chung với CNAME), rồi sửa bản ghi đầu thành CNAME.
            for r in ds[1:]:
                await _cf(c, "DELETE", "/zones/%s/dns_records/%s" % (zone_id, r["id"]), "xoá bản ghi DNS cũ")
            await _cf(c, "PUT", "/zones/%s/dns_records/%s" % (zone_id, ds[0]["id"]), "sửa bản ghi DNS", json=ban_ghi)
            dns = "sua"
        else:
            await _cf(c, "POST", "/zones/%s/dns_records" % zone_id, "tạo bản ghi DNS", json=ban_ghi)
            dns = "tao"

        # 4. Token để cloudflared trên máy này chạy tunnel.
        tok = await _cf(c, "GET", "/accounts/%s/cfd_tunnel/%s/token" % (acc, tid), "lấy token chạy tunnel")
        if not isinstance(tok, str) or not tok.startswith("eyJ"):
            raise LoiCF("Cloudflare không trả token chạy tunnel.")
    return {"hostname": host, "tunnel_id": tid, "token": tok, "tunnel_moi": tunnel_moi, "dns": dns}


# ---------------------------------------------------------------- V4.20: đăng nhập Cloudflare, không phải dán khoá
# Chủ dặn 09/12: đừng bắt dán khoá API. `cloudflared tunnel login` mở trang Cloudflare, chủ chọn tên miền rồi bấm
# Authorize; cloudflared ghi ~/.cloudflared/cert.pem. Có tệp đó thì cloudflared tự tạo tunnel, trỏ DNS và lấy token.
# Tunnel tạo kiểu này do máy quản cấu hình, nên lúc chạy phải kèm --url (remote_tunnel đọc cờ "chay_url").

import base64 as _b64
import json as _json
import subprocess as _sp
import threading as _th
import time as _time
from pathlib import Path as _P

URL_DANG_NHAP_RE = re.compile(r"https://dash\.cloudflare\.com/argotunnel\S+")
_DN = {"proc": None, "url": "", "dong": [], "luc": 0.0}
_DN_LOCK = _th.Lock()


def duong_cert() -> _P:
    return _P(os.path.expanduser("~")) / ".cloudflared" / "cert.pem"


def doc_cert(p: _P = None) -> dict:
    """{zone_id, account_id, api_token} trong cert.pem, hoặc {} khi chưa có / đọc không được. api_token không đưa ra ngoài."""
    p = p or duong_cert()
    try:
        chu = p.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return {}
    for m in re.finditer(r"-----BEGIN [A-Z ]*TOKEN-----(.+?)-----END", chu, re.S):
        raw = "".join(m.group(1).split())
        try:
            d = _json.loads(_b64.b64decode(raw + "=" * (-len(raw) % 4)).decode("utf-8"))
        except Exception:
            continue
        if isinstance(d, dict) and d.get("zoneID") and d.get("apiToken"):
            return {"zone_id": str(d["zoneID"]), "account_id": str(d.get("accountID") or ""),
                    "api_token": str(d["apiToken"])}
    return {}


def _env_khong_token() -> dict:
    env = dict(os.environ)
    env.pop("TUNNEL_TOKEN", None)
    return env


def bat_dau_dang_nhap(binary: str, cho: float = 25.0) -> dict:
    """Chạy `cloudflared tunnel login` nền, trả {url} để chủ mở. Đã có cert thì trả {co_san: True}."""
    if doc_cert():
        return {"co_san": True}
    with _DN_LOCK:
        p = _DN["proc"]
        if p is not None and p.poll() is None and _DN["url"]:
            return {"url": _DN["url"]}
        if p is not None and p.poll() is None:
            p.kill()
        _DN.update(proc=None, url="", dong=[], luc=_time.time())
        try:
            p = _sp.Popen([binary, "tunnel", "login"], stdout=_sp.PIPE, stderr=_sp.STDOUT, stdin=_sp.DEVNULL,
                          text=True, bufsize=1, env=_env_khong_token(), **_kw_an())
        except OSError as e:
            raise LoiCF("Không chạy được cloudflared để đăng nhập (%s)." % e)
        _DN["proc"] = p

        def doc():
            for dong in p.stdout:
                dong = dong.strip()
                if dong:
                    _DN["dong"] = (_DN["dong"] + [dong])[-30:]
                    m = URL_DANG_NHAP_RE.search(dong)
                    if m and not _DN["url"]:
                        _DN["url"] = m.group(0)
        _th.Thread(target=doc, name="cf-login", daemon=True).start()
    het = _time.time() + cho
    while _time.time() < het:
        if _DN["url"]:
            return {"url": _DN["url"]}
        if doc_cert():
            return {"co_san": True}
        if p.poll() is not None:
            break
        _time.sleep(0.3)
    raise LoiCF("cloudflared không đưa ra trang đăng nhập. %s" % (" ".join(_DN["dong"][-2:])[:300]))


def _kw_an() -> dict:
    try:
        import winproc
        return {"creationflags": winproc.no_window()}
    except Exception:
        return {}


async def thong_tin_dang_nhap() -> dict:
    """{co_cert, ten_mien, dang_cho}: ten_mien đọc qua API bằng khoá trong cert (được thì điền sẵn, không thì để chủ gõ)."""
    c = doc_cert()
    p = _DN["proc"]
    dang_cho = bool(p is not None and p.poll() is None)
    if not c:
        return {"co_cert": False, "dang_cho": dang_cho, "url": _DN["url"] if dang_cho else ""}
    ten = ""
    try:
        async with _client(c["api_token"]) as cl:
            z = await _cf(cl, "GET", "/zones/%s" % c["zone_id"], "đọc tên miền đã chọn")
            ten = str((z or {}).get("name") or "")
    except Exception:
        ten = ""
    return {"co_cert": True, "dang_cho": False, "ten_mien": ten}


def _chay(binary: str, args: list, viec: str, timeout: float = 60):
    try:
        r = _sp.run([binary, "tunnel", "--origincert", str(duong_cert())] + args, capture_output=True, text=True,
                    timeout=timeout, env=_env_khong_token(), stdin=_sp.DEVNULL, **_kw_an())
    except _sp.TimeoutExpired:
        raise LoiCF("Cloudflare không trả lời khi %s (quá %d giây). Thử lại sau." % (viec, timeout))
    except OSError as e:
        raise LoiCF("Không chạy được cloudflared khi %s (%s)." % (viec, e))
    return r.returncode, (r.stdout or "") + (r.stderr or "")


def cai_dat_bang_cert(binary: str, nhan: str, ten_mien: str, ghi_de: bool = False) -> dict:
    """Tạo/dùng lại tunnel, trỏ DNS, lấy token bằng cert.pem. Trả {hostname, tunnel_id, token, tunnel_moi}."""
    if not doc_cert():
        raise LoiCF("Chưa đăng nhập Cloudflare trên máy này. Bấm «Đăng nhập Cloudflare» trước.")
    nhan = chuan_nhan(nhan)
    tm = (ten_mien or "").strip().lower().strip(".")
    if tm.startswith("http"):
        tm = re.sub(r"^https?://", "", tm).split("/")[0]
    if not re.match(r"^[a-z0-9-]+(\.[a-z0-9-]+)+$", tm):
        raise LoiCF("Gõ tên miền gốc đã chọn lúc đăng nhập Cloudflare, vd: hocvientisa.com")
    host = "%s.%s" % (nhan, tm)
    ten_tunnel = "tisabot-" + host.replace(".", "-")[:50]

    ma, ra = _chay(binary, ["list", "-o", "json", "-n", ten_tunnel], "tìm tunnel cũ")
    tid = ""
    if ma == 0:
        try:
            ds = _json.loads(ra[ra.find("["):]) if "[" in ra else []
            ds = [t for t in ds if t.get("name") == ten_tunnel]
            tid = ds[0]["id"] if ds else ""
        except Exception:
            tid = ""
    tunnel_moi = not tid
    if not tid:
        ma, ra = _chay(binary, ["create", "-o", "json", ten_tunnel], "tạo tunnel")
        m = re.search(r'"id"\s*:\s*"([0-9a-f-]{36})"', ra) or re.search(r"\bwith id ([0-9a-f-]{36})", ra)
        if ma != 0 or not m:
            raise LoiCF("Cloudflare không tạo được tunnel: %s" % ra.strip()[-300:])
        tid = m.group(1)

    args = ["route", "dns"] + (["--overwrite-dns"] if ghi_de else []) + [tid, host]
    ma, ra = _chay(binary, args, "trỏ tên miền về máy này")
    if ma != 0:
        thap = ra.lower()
        if "already exists" in thap or "record with that host already exists" in thap:
            raise LoiCF("Tên %s đang dùng cho việc khác trên Cloudflare. Chọn tên miền con khác, hoặc tick "
                        "\"Ghi đè\" nếu chắc chắn bỏ bản ghi cũ." % host)
        if "zone" in thap and ("not" in thap or "invalid" in thap):
            raise LoiCF("Tên miền %s không khớp tên miền đã chọn lúc đăng nhập Cloudflare." % tm)
        raise LoiCF("Cloudflare không trỏ được tên miền: %s" % ra.strip()[-300:])

    ma, ra = _chay(binary, ["token", tid], "lấy token chạy tunnel")
    m = re.search(r"eyJ[A-Za-z0-9+/_=-]{40,}", ra)
    if ma != 0 or not m:
        raise LoiCF("Cloudflare không trả token chạy tunnel: %s" % ra.strip()[-200:])
    return {"hostname": host, "tunnel_id": tid, "token": m.group(0), "tunnel_moi": tunnel_moi}
