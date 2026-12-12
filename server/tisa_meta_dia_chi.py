"""Một địa chỉ https cố định cho Meta trên mỗi máy (V4.56, chủ 13/12/2026: "cài 10 máy thì 4 máy bị URL bị chặn").

Facebook chỉ cho quay về đúng địa chỉ đã dán trong app Meta (khớp từng ký tự). Bản cũ dựng Địa chỉ quay về và webhook từ CHÍNH
địa chỉ trình duyệt đang mở TISA BOT, nên cùng một máy có thể ra nhiều địa chỉ khác nhau:
  - mở bằng địa chỉ IP (http://1.2.3.4:7777, http://192.168.x.x) thì lấy đường hầm nhanh, đổi sau mỗi lần khởi động lại;
  - mở bằng Trạm workers.dev thì ra https://tram-tisa.<tk>.workers.dev;
  - mở bằng tên miền riêng thì ra https://tenmien.com.
Học viên dán địa chỉ A vào app Meta, lần sau mở bằng cách khác thì TISA BOT gửi địa chỉ B: Facebook báo "URL bị chặn".

Ở đây chọn MỘT địa chỉ cho Meta, không phụ thuộc cách mở trang, theo thứ tự:
  1. địa chỉ đã nối Meta thành công trên máy này (đã ghim, không bao giờ ghim đường hầm nhanh);
  2. Trạm Nhiều máy (workers.dev hay tên miền gắn vào Trạm) khi máy này đang giữ vai "cong" (máy chủ);
  3. tên miền riêng: Cài đặt > Tên miền, biến DOMAIN_NAME trên VPS, tên miền Hostinger tự tìm được;
  4. đường hầm có tên (Link cố định Cloudflare, chế độ token);
  5. địa chỉ https đang mở trang nếu nó cố định và đúng là máy này;
  6. đường hầm nhanh trycloudflare (dùng được nhưng đổi địa chỉ, chỉ là đường lùi);
  7. không có: báo tình huống và cách làm (bật Link cố định, hoặc câu lệnh dán vào Claude Code để gắn https).

Tình huống người dùng thấy (theo cách đang mở TISA BOT và địa chỉ chọn được): "ip", "workers_dev", "ten_mien", "localhost".
Chỉ đọc cài đặt và trạng thái đường hầm, không gọi mạng; kiểm tra thông bằng Internet nằm ở /messenger/chan-doan.
"""
from __future__ import annotations

import ipaddress
import json
import os
import threading
import time
from pathlib import Path
from urllib.parse import urlparse

try:
    from config import STATE_DIR
except Exception:  # noqa: BLE001 - chạy thử riêng lẻ
    STATE_DIR = Path(__file__).parent

# Tệp riêng của máy này, KHÔNG nằm trong danh sách cấu hình Nhiều máy chép sang máy khác (settings.json thì có).
GHIM = Path(STATE_DIR) / "meta-dia-chi.json"
_khoa = threading.Lock()
NHANH = ".trycloudflare.com"
TAILSCALE = ".ts.net"


def _host(url: str) -> str:
    try:
        return (urlparse(str(url or "")).hostname or "").lower()
    except Exception:  # noqa: BLE001
        return ""


def _goc(url: str) -> str:
    """https://host[:port] không dấu / cuối, hay '' khi không phải https."""
    u = str(url or "").strip()
    if not u.startswith("https://"):
        return ""
    p = urlparse(u)
    if not p.hostname:
        return ""
    return "https://" + p.netloc.rstrip("/")


def la_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(str(host or "").strip("[]"))
        return True
    except ValueError:
        return False


def ip_rieng(host: str) -> bool:
    """IP trong nhà (LAN, máy này): không ai ngoài Internet gọi vào được."""
    try:
        a = ipaddress.ip_address(str(host or "").strip("[]"))
        return a.is_private or a.is_loopback or a.is_link_local
    except ValueError:
        return False


def kieu_dia_chi(url: str) -> str:
    """Phân loại một địa chỉ: localhost, ip, duong_ham_nhanh, workers_dev, tailscale, ten_mien, '' (rỗng)."""
    h = _host(url)
    if not h:
        return ""
    if h in ("localhost",) or h.endswith(".localhost"):
        return "localhost"
    if la_ip(h):
        return "localhost" if ip_rieng(h) and h.startswith(("127.", "::1")) else "ip"
    if h.endswith(NHANH):
        return "duong_ham_nhanh"
    if h.endswith(".workers.dev"):
        return "workers_dev"
    if h.endswith(TAILSCALE):
        return "tailscale"
    return "ten_mien"


def co_dinh(url: str) -> bool:
    """Địa chỉ dùng được cho Meta và không đổi theo lần khởi động: https, công khai, không phải đường hầm nhanh."""
    return bool(_goc(url)) and kieu_dia_chi(url) in ("workers_dev", "ten_mien")


# ---- ghim: địa chỉ đã nối Meta thành công trên máy này ----
def doc_ghim() -> str:
    try:
        d = json.loads(GHIM.read_text(encoding="utf-8"))
        return _goc(d.get("dia_chi", ""))
    except Exception:  # noqa: BLE001
        return ""


def ghim(url: str, ly_do: str = "") -> bool:
    """Ghim địa chỉ cố định vừa nối Meta thành công. Đường hầm nhanh, IP, tailscale thì không ghim."""
    g = _goc(url)
    if not g or not co_dinh(g):
        return False
    with _khoa:
        if doc_ghim() == g:
            return True
        try:
            GHIM.write_text(json.dumps({"dia_chi": g, "luc": int(time.time()), "ly_do": str(ly_do)[:120]},
                                       ensure_ascii=False), encoding="utf-8")
            return True
        except Exception:  # noqa: BLE001
            return False


def bo_ghim() -> None:
    with _khoa:
        try:
            GHIM.unlink()
        except FileNotFoundError:
            pass
        except Exception:  # noqa: BLE001
            pass


def ghim_tu_ket_noi_cu(webhook_urls) -> str:
    """Máy đã nối Fanpage từ bản cũ: lấy địa chỉ cố định các Trang đang dùng làm ghim, để Địa chỉ quay về anh đã dán vẫn đúng."""
    if doc_ghim():
        return doc_ghim()
    dem = {}
    for u in webhook_urls or []:
        g = _goc(u)
        if g and co_dinh(g):
            dem[g] = dem.get(g, 0) + 1
    if not dem:
        return ""
    g = max(dem, key=dem.get)
    ghim(g, "từ kết nối Fanpage đã có")
    return g


# ---- các nguồn địa chỉ ----
def _tram() -> dict:
    """{'url', 'la_cong', 'bat'} của Nhiều máy. Máy giữ vai cong là máy Trạm chuyển webhook tới."""
    try:
        import tisa_nhieu_may as nm
        c = nm.cau_hinh()
        bat = bool(c.get("bat") and c.get("tram") and c.get("may_id"))
        return {"url": _goc(c.get("tram", "")) if bat else "", "la_cong": bat and "cong" in nm.vai_dang_giu(), "bat": bat}
    except Exception:  # noqa: BLE001
        return {"url": "", "la_cong": False, "bat": False}


def _ten_mien_cai_dat() -> str:
    try:
        from routes import domain as dm
        return _goc(dm.public_base_url())
    except Exception:  # noqa: BLE001
        pass
    d = str(os.getenv("DOMAIN_NAME", "") or "").strip().lower().replace("https://", "").replace("http://", "").split("/")[0]
    return ("https://" + d) if d and d != "localhost" else ""


def _duong_ham() -> dict:
    try:
        import remote_tunnel as rt
        s = rt.MANAGER.status()
        return {"bat": bool(s.get("enabled")), "che_do": s.get("mode", ""), "trang_thai": s.get("state", ""),
                "url": _goc(s.get("url", "")), "co_mat_khau": bool(s.get("password_set"))}
    except Exception:  # noqa: BLE001
        return {"bat": False, "che_do": "", "trang_thai": "", "url": "", "co_mat_khau": False}


def _cong() -> int:
    try:
        return int(os.getenv("TISA_PORT", "7777"))
    except ValueError:
        return 7777


def _la_vps() -> bool:
    try:
        import deploy_info
        return deploy_info.deploy_mode() == "docker"
    except Exception:  # noqa: BLE001
        return False


# ---- chọn ----
def chon(mo_bang: str = "") -> dict:
    """Chọn địa chỉ Meta cho máy này. mo_bang = địa chỉ trình duyệt đang mở TISA BOT (theo header proxy), có thể rỗng.

    Trả {"dia_chi", "nguon", "kieu", "co_dinh", "tinh_huong", "mo_bang", "kieu_mo", "lech", "may_phu", "duong_ham", "tram"}."""
    mo = str(mo_bang or "").strip().rstrip("/")
    kieu_mo = kieu_dia_chi(mo)
    tram = _tram()
    dh = _duong_ham()
    ung = []
    g = doc_ghim()
    if g:
        # Ghim là địa chỉ Trạm mà máy này không còn là máy chủ: webhook sẽ về máy khác, bỏ qua ghim.
        if not (tram["url"] and _host(g) == _host(tram["url"]) and not tram["la_cong"]):
            ung.append((g, "ghim"))
    if tram["url"] and tram["la_cong"]:
        ung.append((tram["url"], "tram"))
    tm = _ten_mien_cai_dat()
    if tm:
        ung.append((tm, "ten_mien_cai_dat"))
    if dh["che_do"] == "token" and dh["url"]:
        ung.append((dh["url"], "duong_ham_ten"))
    mo_goc = _goc(mo)
    if mo_goc and co_dinh(mo_goc) and not (tram["url"] and _host(mo_goc) == _host(tram["url"]) and not tram["la_cong"]):
        ung.append((mo_goc, "dang_mo"))
    if dh["che_do"] == "quick" and dh["url"]:
        ung.append((dh["url"], "duong_ham_nhanh"))

    dia_chi, nguon = "", ""
    for u, n in ung:
        if _goc(u) and kieu_dia_chi(u) not in ("tailscale", "localhost", "ip"):
            dia_chi, nguon = _goc(u), n
            break
    kieu = kieu_dia_chi(dia_chi)
    # Tình huống anh nhìn thấy: theo cách đang mở; mở bằng localhost thì theo địa chỉ chọn được.
    if kieu_mo in ("ip",):
        tinh_huong = "ip"
    elif kieu_mo == "duong_ham_nhanh":
        tinh_huong = "duong_ham_nhanh"
    elif kieu_mo == "workers_dev" or (kieu_mo in ("localhost", "") and kieu == "workers_dev"):
        tinh_huong = "workers_dev"
    elif kieu_mo == "ten_mien" or (kieu_mo in ("localhost", "") and kieu == "ten_mien"):
        tinh_huong = "ten_mien"
    else:
        tinh_huong = "localhost"
    return {
        "dia_chi": dia_chi, "nguon": nguon, "kieu": kieu, "co_dinh": co_dinh(dia_chi), "tinh_huong": tinh_huong,
        "mo_bang": mo, "kieu_mo": kieu_mo, "lech": bool(mo_goc and dia_chi and mo_goc != dia_chi),
        "may_phu": bool(tram["bat"] and not tram["la_cong"]), "ip_rieng": kieu_mo == "ip" and ip_rieng(_host(mo)),
        "vps": _la_vps(), "duong_ham": dh, "tram": tram["url"], "ghim": g,
    }


def dia_chi(mo_bang: str = "") -> str:
    """Gốc https dùng cho Địa chỉ quay về, webhook, link chính sách. '' khi máy chưa có https: giữ nguyên mo_bang (http) để
    hộp Kết nối Meta khóa nút đăng nhập và hiện tình huống."""
    return chon(mo_bang)["dia_chi"] or str(mo_bang or "").rstrip("/")


# ---- cách xử lý từng tình huống ----
def _ip_gach(host: str) -> str:
    return str(host or "").replace(".", "-").replace(":", "-")


def lenh_claude_code(c: dict) -> str:
    """Câu lệnh dán vào Claude Code để gắn https cố định cho TISA BOT, soạn theo đúng tình huống của máy."""
    cong = _cong()
    mo = c.get("mo_bang") or ""
    host = _host(mo)
    if c.get("tinh_huong") == "ip" and not c.get("ip_rieng"):
        ip = host
        return (
            "Tôi có TISA BOT chạy trên VPS, đang mở bằng địa chỉ IP " + (mo or "http://<IP>:%d" % cong) + " (chưa có https).\n"
            "Facebook (Meta) bắt buộc địa chỉ https cố định để nối Fanpage. Hãy giúp tôi gắn HTTPS, làm từng bước và kiểm tra lại sau mỗi bước:\n"
            "1. SSH vào VPS: ssh root@" + (ip or "<IP>") + " (tôi tự nhập mật khẩu nếu được hỏi).\n"
            "2. Hỏi tôi đã có tên miền riêng chưa. CÓ: hướng dẫn tôi thêm bản ghi A trỏ tên miền (ví dụ bot.tenmien.com) về " + (ip or "IP VPS")
            + ", đợi phân giải xong (dig +short). CHƯA: dùng tên miền miễn phí " + (_ip_gach(ip) or "<ip-gạch-ngang>") + ".sslip.io (tự trỏ về IP này, không cần mua).\n"
            "3. Kiểm tra TISA BOT chạy kiểu nào (docker ps). Nếu đã có sẵn Caddy/Traefik của TISA BOT (docker-compose có gateway) thì chỉ cần đặt biến "
            "DOMAIN_NAME=<tên miền> cho container TISA BOT rồi khởi động lại theo compose. Nếu chưa có: cài Caddy, cấu hình reverse proxy "
            "<tên miền> -> http://127.0.0.1:" + str(cong) + " (Caddy tự lấy chứng chỉ Let's Encrypt), rồi đặt DOMAIN_NAME=<tên miền> cho TISA BOT.\n"
            "4. Mở cổng 80 và 443 (ufw allow 80,443/tcp) và trong tường lửa của nhà cung cấp VPS.\n"
            "5. Kiểm tra: curl -sI https://<tên miền>/ trả về chứng chỉ hợp lệ, và curl -s https://<tên miền>/domain/whoami trả về JSON.\n"
            "6. Báo tôi địa chỉ https cuối cùng. Không xóa dữ liệu TISA BOT, không đổi mật khẩu, không đụng dịch vụ khác trên VPS.")
    return (
        "Tôi có TISA BOT chạy trên máy tính " + ("Mac" if os.name != "nt" else "Windows") + " ở http://localhost:" + str(cong)
        + ". Facebook (Meta) bắt buộc địa chỉ https CỐ ĐỊNH để nối Fanpage (đường hầm nhanh trycloudflare đổi địa chỉ mỗi lần khởi động lại).\n"
        "Hãy giúp tôi tạo đường hầm Cloudflare có tên (named tunnel) trỏ một tên miền con của tôi về TISA BOT, làm từng bước và kiểm tra sau mỗi bước:\n"
        "1. Hỏi tôi tên miền đã thêm vào Cloudflare (ví dụ tenmien.com; mua ở nơi khác thì hướng dẫn tôi đổi nameserver sang Cloudflare trước) "
        "và tên miền con muốn dùng (ví dụ bot.tenmien.com).\n"
        "2. Kiểm tra cloudflared đã có chưa (TISA BOT có sẵn bản trong thư mục bin của nó, hoặc cài bằng brew install cloudflared).\n"
        "3. cloudflared tunnel login (tôi tự đăng nhập và chọn tên miền trên trình duyệt), cloudflared tunnel create tisa-bot, "
        "cloudflared tunnel route dns tisa-bot <tên miền con>.\n"
        "4. Lấy token: cloudflared tunnel token tisa-bot. Rồi trong TISA BOT: Cài đặt > Truy cập từ xa, chọn chế độ Tên miền riêng (token), "
        "dán token, đặt tên miền công khai <tên miền con> trỏ tới http://localhost:" + str(cong) + " (hoặc làm ở Cloudflare Zero Trust > Tunnels > Public Hostname).\n"
        "5. Kiểm tra: curl -s https://<tên miền con>/domain/whoami trả về JSON.\n"
        "6. Báo tôi địa chỉ https cuối cùng. Không xóa tệp, không đổi DNS đang dùng cho việc khác.")


def huong_xu_ly(c: dict, thong: bool = None) -> dict:
    """Câu giải thích tình huống + việc cần làm cho hộp Kết nối Meta. muc: xanh (đủ điều kiện), vang (dùng được nhưng dễ hỏng), do."""
    th, dc = c.get("tinh_huong"), c.get("dia_chi")
    ten_th = {"ip": "Đang mở TISA BOT bằng địa chỉ IP", "workers_dev": "Đang dùng địa chỉ workers.dev (Trạm Cloudflare)",
              "ten_mien": "Đang dùng tên miền riêng", "localhost": "Đang mở TISA BOT ngay trên máy này",
              "duong_ham_nhanh": "Đang mở bằng đường hầm nhanh (trycloudflare)"}.get(th, "")
    viec, muc = [], "xanh"
    if c.get("may_phu") and th == "workers_dev":
        muc = "vang"
        viec.append("Máy này là máy phụ trong Nhiều máy: webhook Meta qua Trạm sẽ về máy chủ. Nối Fanpage trên MÁY CHỦ để bot trả lời đúng.")
    if not dc:
        muc = "do"
        if th == "ip" and not c.get("ip_rieng"):
            viec.append("VPS chưa có https. Bấm \"Chép lệnh cho Claude Code\", dán vào Claude Code để gắn https (có tên miền miễn phí sslip.io nếu chưa mua tên miền).")
        else:
            viec.append("Máy chưa có địa chỉ https. Cách nhanh nhất và không đổi: Cài đặt > Truy cập từ xa > Link cố định (tên miền của anh trên Cloudflare).")
            viec.append("Chưa có tên miền: bấm \"Chép lệnh cho Claude Code\" để được hướng dẫn, hoặc tạm bật Truy cập từ xa kiểu nhanh (địa chỉ đổi mỗi lần khởi động lại).")
    elif not c.get("co_dinh"):
        muc = "vang"
        viec.append("Đang dùng đường hầm nhanh: địa chỉ đổi sau mỗi lần khởi động lại, mỗi lần đăng nhập Facebook lại phải dán lại Địa chỉ quay về. "
                    "Nên bật Link cố định (tên miền riêng) rồi mở lại hộp này.")
    if dc and thong is False:
        muc = "do"
        viec.append("Meta chưa gọi tới được " + dc + ". Đợi 1 phút rồi Kiểm tra lại; tên miền riêng mới tạo thì đợi DNS phân giải (có thể vài phút).")
    if c.get("lech") and dc:
        viec.append("Anh đang mở trang bằng " + c.get("mo_bang", "") + " nhưng TISA BOT luôn dùng " + dc
                    + " cho Meta. Chỉ dán địa chỉ này vào app Meta, mở trang bằng cách nào cũng không bị \"URL bị chặn\" nữa.")
    return {"muc": muc, "ten_tinh_huong": ten_th, "viec": viec,
            "lenh_claude_code": lenh_claude_code(c) if (not dc or not c.get("co_dinh")) else ""}
