"""tisa_browser.py - Trình duyệt TISA (V2.98): một cửa sổ Chrome (hoặc Edge) riêng của TISA BOT mà AI Agent điều khiển như người thật.

Người dùng mở cửa sổ này, TỰ đăng nhập các trang cần dùng (mật khẩu, mã xác thực do người dùng gõ, TISA BOT không nhận), rồi giao việc cho agent:
agent nhìn trang, tự tìm nút, di chuột, bấm, gõ, cuộn, chờ, kiểm tra kết quả. Dùng cho việc không có MCP hay API (tạo Fanpage, đăng bài, lấy mã...).

Cách làm: Chrome chạy với hồ sơ riêng (thư mục dữ liệu bền, không chung Chrome cá nhân) và cổng điều khiển chỉ nghe 127.0.0.1. TISA BOT nói chuyện
với nó bằng giao thức DevTools (websockets, không cần cài thêm gì, không tải trình duyệt). Agent gọi hai công cụ của hub:
  - tisa_browser_look (chỉ xem): open, look, screenshot, tabs, status
  - tisa_browser_do   (thao tác): click, type, press, scroll, select, upload, wait, wait_user, back, forward, reload, new_tab, switch_tab, close_tab

Rào chắn (nằm TRONG công cụ, agent không tự gỡ được):
  - Ô mật khẩu, mã xác thực, số thẻ, CAPTCHA: agent KHÔNG gõ, chỉ chờ người dùng làm (op wait_user).
  - Thanh toán, nạp tiền, mua: agent không bấm; người dùng tự bấm bước cuối. Trang ngân hàng, ví, sàn coin: mọi thao tác bị chặn.
  - Đăng công khai, gửi, xóa, đổi bảo mật, đăng ký tài khoản: tool trả "CAN_DUYET", người dùng bấm Duyệt trong TISA BOT (đường /trinh-duyet/duyet,
    sau đăng nhập), agent gọi lại với duyet_id. Mã duyệt dùng một lần, 10 phút, khớp đúng việc.
  - Nút Dừng ngay: mọi thao tác ngừng cho tới khi người dùng cho tiếp tục. Nhật ký từng bước.
  - Cổng điều khiển không bật --remote-allow-origins nên trang web trong trình duyệt không nối được vào cổng này.
"""
from __future__ import annotations

import asyncio
import base64
import contextvars
import json
import os
import random
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

import tisa_bieu_mau as BM

try:   # đứng ở đầu tệp: FastAPI đọc chú thích kiểu theo tên toàn cục
    from fastapi import Request
except Exception:  # noqa: BLE001
    Request = None

try:
    import config as _cfg
    STATE_DIR = Path(_cfg.STATE_DIR)
except Exception:  # noqa: BLE001
    STATE_DIR = Path(os.getenv("TISA_STATE_DIR") or Path(__file__).resolve().parent)

DIR = STATE_DIR / "trinh-duyet"
HOSO = DIR / "ho-so"
ANH = DIR / "anh"
TEP_NK = DIR / "nhat-ky.jsonl"
CONG = int(os.getenv("TISA_BROWSER_PORT") or 9335)
HEADLESS = os.getenv("TISA_BROWSER_HEADLESS") == "1"
_HS_RIENG = contextvars.ContextVar("tisa_hs_rieng", default="")      # (V4.59) menu (vd Hội nhóm) đã chọn ĐÚNG trình duyệt này cho việc của nó: không tự đổi sang Chrome đã ghim
_CHE_DO_MO: dict = {}      # (V4.59) mã trình duyệt -> True nếu lần bật gần nhất là chạy ngầm (không cửa sổ)
HIEU_LUC_DUYET = 10 * 60
TOI_DA_MOT_PHUT = 45

_khoa = threading.RLock()
_tt = {"dung": False, "cho_nguoi": None, "tab": "", "hoso": "chinh", "muc": "toan_quyen", "muc_den": 0.0}
_HS = contextvars.ContextVar("tisa_hoso", default="")      # trình duyệt đang được thao tác trong lượt gọi này
# (V3.43) Mỗi ô chat có tab riêng: AI ở ô chat nào chỉ làm trên tab của ô đó; khung Trình duyệt cạnh ô chat chỉ hiện tab của ô đó.
_CHAT = contextvars.ContextVar("tisa_chat_tab", default=None)      # khung Trình duyệt đặt; None = đọc từ lượt chat (turn_context)
_tab_chat: dict = {}           # mã phiên chat -> {"tab": tab đang làm, "tabs": [các tab của ô chat]}
TEP_HS = DIR / "ho-so.json"
CONG_DAU, CONG_CUOI = CONG, CONG + 64
MUC = ("hoi_het", "quan_trong", "toan_quyen")
TEP_MUC = DIR / "muc.json"
_mien_toi: set = set()
_duyet: dict = {}
_nhip: list = []

# ---------------------------------------------------------------- phân loại hành động
_DANG_NHAP = re.compile(r"đăng nhập|dang nhap|log ?in|sign ?in|đăng nhập bằng", re.I)
_BI_MAT = re.compile(r"mật khẩu|mat khau|password|passcode|\botp\b|mã xác (thực|minh|nhận)|ma xac (thuc|minh|nhan)|verification code|security code|"
                     r"\bcvv\b|\bcvc\b|số thẻ|so the|card number|authenticator|mã 2fa|two[- ]factor", re.I)
_TIEN = re.compile(r"thanh toán|thanh toan|\bpay\b|pay now|place order|mua ngay|đặt hàng|dat hang|buy now|checkout|nạp tiền|nap tien|top ?up|"
                   r"nâng cấp gói|nang cap goi|upgrade plan|confirm payment|xác nhận thanh toán|purchase|subscribe|đăng ký gói|add payment|thêm thẻ|them the", re.I)
_XOA = re.compile(r"\bxóa\b|\bxoá\b|\bxoa\b|\bdelete\b|\bremove\b|hủy gói|huy goi|cancel subscription|deactivate|vô hiệu hóa|gỡ bỏ|close account|đóng tài khoản|dong tai khoan|"
                  r"unpublish|permanently", re.I)
_BAO_MAT = re.compile(r"đổi mật khẩu|doi mat khau|change password|đổi email|add admin|thêm quản trị|them quan tri|cấp quyền|cap quyen|grant access|authorize|"
                      r"cho phép truy cập|disconnect|revoke|thu hồi|tắt xác thực|two-step|transfer ownership|chuyển quyền", re.I)
_RA_NGOAI = re.compile(r"\bđăng\b|\bdang bai\b|publish|\bpost\b|\bgửi\b|\bgui\b|\bsend\b|submit|\bshare\b|chia sẻ|chia se|tweet|\breply\b|trả lời|bình luận|"
                       r"\bcomment\b|gửi yêu cầu|xác nhận|\bconfirm\b|tạo trang|create page|\binvite\b|\bmời\b|đăng ký|dang ky|sign ?up|register|"
                       r"create account|tạo tài khoản|tạo quảng cáo|create ad|boost|đẩy bài|schedule|lên lịch|\bapply\b|áp dụng", re.I)
_MIEN_CHAN = re.compile(r"(^|\.)(vietcombank|vcbdigibank|techcombank|bidv|vietinbank|agribank|mbbank|tpb|tpbank|vpbank|sacombank|hdbank|ocb|msb|eximbank|shb|"
                        r"vib|seabank|acb|lienvietpostbank|ncb|scb|abbank|bacabank|baovietbank|momo|zalopay|vnpay|shopeepay|viettelmoney|paypal|payoneer|wise|"
                        r"binance|coinbase|kraken|bybit|okx|kucoin|metamask|trustwallet|stripe)\.", re.I)
_MIEN_CHAN_PATH = re.compile(r"(ebank|internet-?banking|ibanking|\.bank\.|/checkout|/payment|/thanh-toan|/pay/)", re.I)
_CAPTCHA_JS = ("!!document.querySelector('iframe[src*=\"recaptcha\"],iframe[src*=\"hcaptcha\"],iframe[src*=\"turnstile\"],iframe[src*=\"captcha\"],"
               ".g-recaptcha,.h-captcha,.cf-turnstile,#captcha,[class*=\"captcha\" i]')")


def phan_loai(ngu_canh: dict) -> tuple[str, str]:
    """(loại, mô tả). Loại: vo_hai, bi_mat, tien, chan, can_duyet. Văn bản ngữ cảnh gồm tên nút, nhãn, nút gửi của biểu mẫu."""
    host = str(ngu_canh.get("host") or "")
    url = str(ngu_canh.get("url") or "")
    if _MIEN_CHAN.search(host) or _MIEN_CHAN_PATH.search(url):
        return "chan", "Trang ngân hàng, ví, cổng thanh toán hoặc sàn coin: agent không thao tác ở đây, anh tự làm."
    ten = " ".join(str(ngu_canh.get(k) or "") for k in ("ten", "nhan", "gui"))
    tag, kieu, ac = str(ngu_canh.get("tag") or ""), str(ngu_canh.get("kieu") or "").lower(), str(ngu_canh.get("ac") or "").lower()
    if tag in ("input", "textarea") and (kieu == "password" or ac in ("one-time-code", "cc-number", "cc-csc", "cc-exp", "current-password", "new-password")
                                         or _BI_MAT.search(ten)):
        return "bi_mat", "Ô mật khẩu, mã xác thực hoặc số thẻ: người dùng tự nhập."
    if ngu_canh.get("captcha"):
        return "bi_mat", "Trang có CAPTCHA: người dùng tự giải."
    if _DANG_NHAP.search(ten) and not _RA_NGOAI.search(re.sub(_DANG_NHAP, "", ten)):
        return "vo_hai", "Đăng nhập"
    if _TIEN.search(ten):
        return "tien", "Bước tiền bạc (thanh toán, mua, nạp, nâng gói): người dùng tự bấm."
    if _XOA.search(ten):
        return "can_duyet", "Xóa hoặc gỡ bỏ"
    if _BAO_MAT.search(ten):
        return "can_duyet", "Đổi bảo mật hoặc cấp quyền"
    if _RA_NGOAI.search(ten):
        return "can_duyet", "Việc ra ngoài (đăng, gửi, nộp, tạo, đăng ký)"
    return "vo_hai", ""


# ---------------------------------------------------------------- nhiều trình duyệt (mỗi trình duyệt một hồ sơ riêng, đăng nhập tài khoản riêng)
def chat_hien_tai() -> str:
    """Mã phiên của ô chat đang gọi ("" ngoài ô chat: kênh khác, lịch, việc nền không giao từ ô chat: dùng tab chung như cũ).

    Việc nền giao TỪ một ô chat (anh nói qua ChatGPT Live "mở Facebook giúp anh", việc Kanban, Đang làm nền) chạy ở lượt không có session_id
    nhưng mang chat_id "web:<mã phiên>" (WEB_CHAT_PREFIX của main.py). Trước đây lượt đó rơi vào tab chung nên khung Trình duyệt cạnh ô chat
    (đi theo tab của ô chat) không bao giờ thấy AI làm gì (thấy 22/11/2026). Nay lấy mã phiên từ chat_id đó, AI và khung cùng một ô chat."""
    v = _CHAT.get()
    if v is not None:
        return str(v)
    try:
        import turn_context
        t = turn_context.current() or {}
        sid = str(t.get("session_id") or "")
        if not sid:
            cid = str(t.get("chat_id") or "")
            if cid.startswith("web:"):
                sid = cid[len("web:"):]
            elif cid.startswith("voice:"):
                # Việc anh giao bằng giọng nói (ChatGPT Live, ask_tisa): mã lượt là "voice:<mã phiên>" hoặc "voice:<mã phiên>:<mã việc>".
                # Trước đây không nhận ra nên lượt này coi như không thuộc ô chat nào: AI rơi về Chrome đã ghim, khung đứng yên (thấy 23/11/2026).
                sid = cid[len("voice:"):].split(":", 1)[0]
        return sid
    except Exception:  # noqa: BLE001
        return ""


def _luu_tab_chat() -> None:
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        (DIR / "tab-theo-chat.json").write_text(json.dumps(_tab_chat, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def _nap_tab_chat() -> None:
    try:
        d = json.loads((DIR / "tab-theo-chat.json").read_text(encoding="utf-8"))
        if isinstance(d, dict):
            for k, v in d.items():
                if not isinstance(v, dict):
                    continue
                e = {"tab": str(v.get("tab") or ""), "tabs": [str(x) for x in v.get("tabs") or []][-20:]}
                # Phải nạp cả hs (trình duyệt gắn với ô chat) và luc: trước đây bỏ mất hai trường này nên sau MỖI lần khởi động lại, ô chat coi như chưa gắn trình duyệt
                # nào, anh mở lại khung thì gan_hs_chat XÓA SẠCH tab AI đã mở (thấy 22/11/2026: Facebook, YouTube biến khỏi khung).
                if v.get("hs"):
                    e["hs"] = str(v["hs"])
                try:
                    if v.get("luc"):
                        e["luc"] = float(v["luc"])
                except (TypeError, ValueError):
                    pass
                _tab_chat[str(k)] = e
    except (OSError, ValueError):
        pass


def _lay_tab(c=None) -> str:
    c = chat_hien_tai() if c is None else c
    with _khoa:
        return (_tab_chat.get(c) or {}).get("tab", "") if c else (_tt.get("tab") or "")


def _dat_tab(tid: str, c=None) -> None:
    c = chat_hien_tai() if c is None else c
    with _khoa:
        if not c:
            _tt["tab"] = tid
            return
        e = _tab_chat.setdefault(c, {"tab": "", "tabs": []})
        e["tab"] = tid
        if tid and tid not in e["tabs"]:
            e["tabs"] = (e["tabs"] + [tid])[-20:]
        if len(_tab_chat) > 300:          # giữ gọn: bỏ các ô chat cũ nhất
            for k in list(_tab_chat)[:len(_tab_chat) - 300]:
                _tab_chat.pop(k, None)
    _luu_tab_chat()


def hs_cua_chat(c=None) -> str:
    """Trình duyệt riêng của ô chat (gắn khi anh mở khung Trình duyệt ở ô chat đó); rỗng = dùng trình duyệt anh đã chọn như cũ."""
    c = chat_hien_tai() if c is None else c
    if not c:
        return ""
    with _khoa:
        h = (_tab_chat.get(c) or {}).get("hs", "")
    return h if h and any(x["id"] == h for x in _doc_hs()["ds"]) else ""


_XEM: dict = {}          # mã phiên chat -> lúc trang dashboard hỏi gần nhất (trang đang mở đúng ô chat đó, 3 giây một lần)


def danh_dau_xem(c: str) -> None:
    if c:
        _XEM[c] = time.time()
        if len(_XEM) > 200:
            for k in sorted(_XEM, key=_XEM.get)[:100]:
                _XEM.pop(k, None)


def dang_xem(c: str, giay: float = 60) -> bool:
    """Anh đang mở đúng ô chat này trên dashboard (trang vừa hỏi trong `giay` giây): có người ngồi xem khung Trình duyệt bên phải."""
    return bool(c) and time.time() - _XEM.get(c, 0) < giay


def _doi_mac_dinh_khung() -> None:
    """Một lần (22/11/2026): các ô chat cũ đang gắn \"Chrome của anh\" (do thử nghiệm hoặc ghim cũ) thì bỏ gắn, để mặc định là khung Trình duyệt riêng.
    Anh vẫn chọn lại Chrome của anh bất cứ lúc nào ở danh sách trình duyệt trong khung; lựa chọn đó được giữ."""
    co = DIR / "da-doi-mac-dinh-khung"
    try:
        if co.exists():
            return
        ngoai = {x["id"] for x in _doc_hs()["ds"] if x.get("loai") == "ngoai"}
        doi = False
        with _khoa:
            for e in _tab_chat.values():
                if e.get("hs") in ngoai:
                    e.pop("hs", None)
                    e["tab"], e["tabs"] = "", []
                    doi = True
        if doi:
            _luu_tab_chat()
        DIR.mkdir(parents=True, exist_ok=True)
        co.write_text("1", encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass


def chat_vua_dung(c: str, giay: float = 120) -> bool:
    """AI của ô chat này vừa dùng trình duyệt (trong 2 phút)."""
    with _khoa:
        return bool(c) and time.time() - float((_tab_chat.get(c) or {}).get("luc") or 0) < giay


def gan_hs_chat(c: str, hs: str) -> None:
    if not c:
        return
    with _khoa:
        e = _tab_chat.setdefault(c, {"tab": "", "tabs": []})
        if not e.get("hs"):
            e["hs"] = hs                          # chưa biết ô chat này gắn trình duyệt nào: ghi nhận, KHÔNG xóa tab đang có (tab không còn thì tab_cua_chat tự bỏ)
        elif e.get("hs") != hs:
            e["hs"], e["tab"], e["tabs"] = hs, "", []        # đổi sang trình duyệt KHÁC thật sự: tab cũ không còn thuộc trình duyệt mới
    _luu_tab_chat()


def ho_so_khung() -> str:
    """(V3.43) Trình duyệt chạy ngầm dành cho khung Trình duyệt cạnh ô chat: không hiện cửa sổ, không lẫn với tab Chrome anh đang mở.
    Anh đăng nhập tài khoản ngay trong khung; đăng nhập được giữ lại trong trình duyệt này."""
    x = next((y for y in _doc_hs()["ds"] if y.get("khung")), None)
    if x:
        return x["id"]
    kq = tao_ho_so("Trình duyệt ô chat", {"khung": True})
    return kq.get("id", "") if kq.get("ok") else ""


def _ua_thuong(exe: str) -> str:
    """Chrome chạy ngầm tự xưng HeadlessChrome nên nhiều trang (Google, Facebook) chặn đăng nhập: xưng như Chrome thường cùng số bản."""
    ban = ""
    try:
        if os.name == "nt":
            goc = Path(exe).parent
            ban = next((p.name for p in goc.iterdir() if p.is_dir() and re.match(r"^\d+\.\d+\.\d+\.\d+$", p.name)), "")
        else:
            r = subprocess.run([exe, "--version"], capture_output=True, text=True, timeout=8)
            m = re.search(r"(\d+)\.\d+\.\d+\.\d+", r.stdout or "")
            ban = m.group(0) if m else ""
    except Exception:  # noqa: BLE001
        pass
    chinh = (ban.split(".")[0] if ban else "") or "142"
    he = "Windows NT 10.0; Win64; x64" if os.name == "nt" else "Macintosh; Intel Mac OS X 10_15_7"
    return "Mozilla/5.0 (%s) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/%s.0.0.0 Safari/537.36" % (he, chinh)


def chu_cua_tab(tid: str) -> str:
    with _khoa:
        return next((k for k, v in _tab_chat.items() if tid in (v.get("tabs") or [])), "")


def tab_cua_chat(ds: list, c=None) -> list:
    """Trong ô chat: chỉ các tab của ô chat đó (còn mở). Ngoài ô chat: mọi tab."""
    c = chat_hien_tai() if c is None else c
    if not c:
        return ds
    with _khoa:
        cua = set((_tab_chat.get(c) or {}).get("tabs") or [])
    return [t for t in ds if t["id"] in cua and not la_bang_tisa(t.get("url"))]


def _doc_hs() -> dict:
    try:
        d = json.loads(TEP_HS.read_text(encoding="utf-8"))
        if isinstance(d.get("ds"), list) and d["ds"]:
            return d
    except (OSError, ValueError):
        pass
    return {"ds": [{"id": "chinh", "ten": "Trình duyệt 1", "cong": CONG}], "dang_dung": "chinh"}


def _luu_hs(d: dict) -> None:
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        TEP_HS.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def ds_ho_so() -> list:
    return list(_doc_hs()["ds"])


def hs_dang_dung() -> str:
    d = _doc_hs()
    return d.get("dang_dung") if any(x["id"] == d.get("dang_dung") for x in d["ds"]) else d["ds"][0]["id"]


def _hs() -> str:
    h = _HS.get() or hs_dang_dung()
    return h if any(x["id"] == h for x in _doc_hs()["ds"]) else hs_dang_dung()


def tim_ho_so(ten_hoac_id: str):
    """Tìm trình duyệt theo mã, tên đầy đủ hoặc số thứ tự ('2', 'trình duyệt 2')."""
    t = str(ten_hoac_id or "").strip().lower()
    if not t:
        return None
    ds = ds_ho_so()
    for x in ds:
        if t in (x["id"].lower(), x["ten"].lower()):
            return x
    m = re.search(r"(\d+)\s*$", t)
    if m and 1 <= int(m.group(1)) <= len(ds):
        return ds[int(m.group(1)) - 1]
    for x in ds:
        if t in x["ten"].lower():
            return x
    return None


def _cong(hs: str = "") -> int:
    h = hs or _hs()
    return next((int(x["cong"]) for x in _doc_hs()["ds"] if x["id"] == h), CONG)


def _ten_hs(hs: str = "") -> str:
    h = hs or _hs()
    return next((x["ten"] for x in _doc_hs()["ds"] if x["id"] == h), "Trình duyệt")


CONG_NGOAI = 1        # (V3.02) trình duyệt "ngoài" = Chrome anh đang mở TISA BOT: không có cổng riêng, đi qua tisa_browser_ngoai


def _ngoai(hs: str = "") -> str:
    """Mã loại trình duyệt (chrome, edge, brave) nếu đây là trình duyệt anh đang dùng; rỗng nếu là trình duyệt riêng của TISA."""
    h = hs or _hs()
    x = next((y for y in _doc_hs()["ds"] if y["id"] == h), None)
    return str(x.get("trinh") or "chrome") if (x and x.get("loai") == "ngoai") else ""


def _kn(hs: str = ""):
    import tisa_browser_ngoai as N
    return N.ket_noi(_ngoai(hs) or "chrome")


def tao_ho_so_ngoai(trinh: str) -> dict:
    """Thêm (hoặc lấy lại) mục "Chrome đang mở TISA BOT". Không tạo hồ sơ, không mở tiến trình nào."""
    import tisa_browser_ngoai as N
    trinh = trinh if trinh in N.TEN else "chrome"
    d = _doc_hs()
    x = next((y for y in d["ds"] if y.get("loai") == "ngoai" and y.get("trinh") == trinh and not y.get("thu_muc_chrome")), None)
    if x:
        return {"ok": True, "id": x["id"], "ten": x["ten"]}
    if len(d["ds"]) >= 10:
        return {"ok": False, "loi": "Tối đa 10 trình duyệt."}
    ma = "ngoai-" + trinh
    ten = "%s của anh" % {"chrome": "Chrome", "edge": "Edge", "brave": "Brave"}.get(trinh, "Chrome")
    d["ds"].append({"id": ma, "ten": ten[:40], "cong": CONG_NGOAI, "loai": "ngoai", "trinh": trinh})
    _luu_hs(d)
    _ghi_nk({"op": "ho_so", "ket_qua": "đã thêm", "mo_ta": "Dùng %s của anh" % N.TEN.get(trinh, trinh)})
    return {"ok": True, "id": ma, "ten": ten[:40]}


def tao_ho_so_chrome_rieng(thu_muc: str, ten_ho_so: str, email: str = "") -> dict:
    """(V4.17) Một hồ sơ Chrome anh đã đăng nhập thành MỘT tài khoản riêng (không chép gì, không mở cổng mới): mọi lệnh của tài khoản này
    mở tab bằng `chrome --profile-directory=<thu_muc>` trong Chrome đang chạy. Đã có thì trả lại thẻ cũ."""
    d = _doc_hs()
    x = next((y for y in d["ds"] if y.get("loai") == "ngoai" and y.get("thu_muc_chrome") == thu_muc), None)
    if x:
        return {"ok": True, "id": x["id"], "ten": x["ten"], "co_san": True}
    if len(d["ds"]) >= 20:
        return {"ok": False, "loi": "Tối đa 20 tài khoản trình duyệt."}
    ma = "chrome-" + re.sub(r"[^a-z0-9]+", "-", thu_muc.lower()).strip("-")
    d["ds"].append({"id": ma, "ten": (ten_ho_so or thu_muc)[:40], "cong": CONG_NGOAI, "loai": "ngoai", "trinh": "chrome",
                    "thu_muc_chrome": thu_muc, "ten_ho_so_chrome": (ten_ho_so or thu_muc)[:60], "email_chrome": email[:80]})
    _luu_hs(d)
    _ghi_nk({"op": "ho_so", "ket_qua": "đã thêm", "mo_ta": "Dùng hồ sơ Chrome %s làm một tài khoản" % (ten_ho_so or thu_muc)})
    return {"ok": True, "id": ma, "ten": (ten_ho_so or thu_muc)[:40], "co_san": False}


def tao_ho_so(ten: str = "", extra: dict | None = None) -> dict:
    d = _doc_hs()
    if len(d["ds"]) >= 10:
        return {"ok": False, "loi": "Tối đa 10 trình duyệt."}
    dung = {int(x["cong"]) for x in d["ds"]}
    cong = next((c for c in range(CONG_DAU, CONG_CUOI) if c not in dung and not _cong_mo(c)), 0)
    if not cong:
        return {"ok": False, "loi": "Hết cổng trống."}
    n = len(d["ds"]) + 1
    ma = "tk%d" % int(time.time() * 1000 % 10 ** 8)
    ten = re.sub(r"\s+", " ", str(ten or "").strip())[:40] or "Trình duyệt %d" % n
    if any(x["ten"].lower() == ten.lower() for x in d["ds"]):
        ten = "%s (%d)" % (ten, n)
    muc = {"id": ma, "ten": ten, "cong": cong}
    if extra:
        muc.update(extra)
    d["ds"].append(muc)
    _luu_hs(d)
    _ghi_nk({"op": "ho_so", "ket_qua": "đã tạo", "mo_ta": "Tạo trình duyệt mới: %s" % ten})
    return {"ok": True, "id": ma, "ten": ten}


def doi_ten_ho_so(ma: str, ten: str) -> dict:
    d = _doc_hs()
    ten = re.sub(r"\s+", " ", str(ten or "").strip())[:40]
    x = next((x for x in d["ds"] if x["id"] == ma), None)
    if not x or not ten:
        return {"ok": False, "loi": "Không đổi được tên."}
    if any(y["ten"].lower() == ten.lower() and y["id"] != ma for y in d["ds"]):
        return {"ok": False, "loi": "Đã có trình duyệt tên này."}
    x["ten"] = ten
    _luu_hs(d)
    return {"ok": True}


def chon_ho_so(ma: str) -> dict:
    d = _doc_hs()
    if not any(x["id"] == ma for x in d["ds"]):
        return {"ok": False, "loi": "Không có trình duyệt này."}
    d["dang_dung"] = ma
    _luu_hs(d)
    with _khoa:
        _tt["hoso"], _tt["tab"] = ma, ""
        for v in _tab_chat.values():
            v["tab"] = ""
    return {"ok": True}


async def xoa_ho_so(ma: str) -> dict:
    d = _doc_hs()
    if len(d["ds"]) <= 1:
        return {"ok": False, "loi": "Phải còn ít nhất một trình duyệt."}
    x = next((x for x in d["ds"] if x["id"] == ma), None)
    if not x:
        return {"ok": False, "loi": "Không có trình duyệt này."}
    tok = _HS.set(ma)
    try:
        await dong_trinh_duyet()
    finally:
        _HS.reset(tok)
    await asyncio.sleep(0.8)
    d["ds"] = [y for y in d["ds"] if y["id"] != ma]
    if d.get("dang_dung") == ma:
        d["dang_dung"] = d["ds"][0]["id"]
        with _khoa:
            _tt["hoso"] = d["dang_dung"]
    _luu_hs(d)
    if x.get("loai") != "ngoai":       # trình duyệt của anh: chỉ bỏ khỏi danh sách, không đụng dữ liệu Chrome
        shutil.rmtree(HOSO / ma, ignore_errors=True)       # xóa hồ sơ đăng nhập của trình duyệt này (chỉ dữ liệu của chính trình duyệt TISA)
    _ghi_nk({"op": "ho_so", "ket_qua": "đã xóa", "mo_ta": "Xóa trình duyệt %s và các đăng nhập của nó" % x["ten"]})
    return {"ok": True}


# ---------------------------------------------------------------- dùng hồ sơ Chrome (Edge, Brave) anh đã có: không phải đăng nhập lại
def _nguon_trinh_duyet() -> list:
    """Các trình duyệt Chrome có trên máy: (mã, tên, thư mục dữ liệu, tệp chạy)."""
    h = Path.home()
    if sys.platform == "darwin":
        a = h / "Library" / "Application Support"
        c = [("chrome", "Google Chrome", a / "Google" / "Chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"),
             ("edge", "Microsoft Edge", a / "Microsoft Edge", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"),
             ("brave", "Brave", a / "BraveSoftware" / "Brave-Browser", "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"),
             ("chromium", "Chromium", a / "Chromium", "/Applications/Chromium.app/Contents/MacOS/Chromium")]
    elif os.name == "nt":
        la = Path(os.environ.get("LOCALAPPDATA") or (h / "AppData" / "Local"))
        pf = [os.environ.get("PROGRAMFILES", ""), os.environ.get("PROGRAMFILES(X86)", ""), str(la)]
        def exe(*rel):
            return next((str(Path(x) / Path(*rel)) for x in pf if x and (Path(x) / Path(*rel)).exists()), "")
        c = [("chrome", "Google Chrome", la / "Google" / "Chrome" / "User Data", exe("Google", "Chrome", "Application", "chrome.exe")),
             ("edge", "Microsoft Edge", la / "Microsoft" / "Edge" / "User Data", exe("Microsoft", "Edge", "Application", "msedge.exe")),
             ("brave", "Brave", la / "BraveSoftware" / "Brave-Browser" / "User Data", exe("BraveSoftware", "Brave-Browser", "Application", "brave.exe"))]
    else:
        a = h / ".config"
        c = [("chrome", "Google Chrome", a / "google-chrome", shutil.which("google-chrome") or ""), ("chromium", "Chromium", a / "chromium", shutil.which("chromium") or ""),
             ("edge", "Microsoft Edge", a / "microsoft-edge", shutil.which("microsoft-edge") or ""), ("brave", "Brave", a / "BraveSoftware" / "Brave-Browser", shutil.which("brave-browser") or "")]
    return [x for x in c if x[2].is_dir() and (x[2] / "Local State").is_file() and x[3] and Path(x[3]).exists()]


def _dang_mo(goc: Path) -> bool:
    for ten in ("SingletonLock", "lockfile", "SingletonSocket"):
        if os.path.lexists(goc / ten):
            return True
    return False


def nguon_chrome() -> list:
    """Danh sách hồ sơ có sẵn để anh chọn (tên, email, thư mục). Không đọc mật khẩu hay cookie."""
    out = []
    for ma, ten, goc, exe in _nguon_trinh_duyet():
        try:
            ls = json.loads((goc / "Local State").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        hs = []
        for thu_muc, v in sorted((ls.get("profile", {}).get("info_cache") or {}).items()):
            if not (goc / thu_muc).is_dir():
                continue
            hs.append({"thu_muc": thu_muc, "ten": str(v.get("name") or v.get("gaia_name") or thu_muc)[:60], "email": str(v.get("user_name") or "")[:80],
                       "co_cookie": any((goc / thu_muc / r).is_file() for r in ("Network/Cookies", "Cookies"))})
        if hs:
            out.append({"ma": ma, "ten": ten, "dang_mo": _dang_mo(goc), "ho_so": hs})
    return out


_SAO_CHEP = ("Network/Cookies", "Network/Cookies-journal", "Cookies", "Cookies-journal", "Local Storage", "Session Storage")


def _sao_chep_dang_nhap(goc: Path, thu_muc: str, dich: Path) -> dict:
    """Chép phần ĐĂNG NHẬP của một hồ sơ (cookie, Local Storage, Session Storage) sang hồ sơ của trình duyệt TISA.
    Không chép mật khẩu đã lưu, thẻ, lịch sử, tiện ích. Hồ sơ gốc chỉ được đọc, không sửa."""
    nguon = goc / thu_muc
    d = dich / "Default"
    if dich.exists():
        shutil.rmtree(dich, ignore_errors=True)
    d.mkdir(parents=True, exist_ok=True)
    try:
        # Local State gốc liệt kê cả chục hồ sơ và có thể bật "hỏi chọn hồ sơ khi mở": Chrome sẽ mở màn hình chọn hồ sơ thay vì cửa sổ làm việc.
        # Chỉ giữ khóa giải mã cookie (os_crypt) và một hồ sơ Default, tắt màn hình chọn hồ sơ.
        ls = json.loads((goc / "Local State").read_text(encoding="utf-8"))
        toi_thieu = {"os_crypt": ls.get("os_crypt") or {}, "profile": {"last_used": "Default", "last_active_profiles": ["Default"], "picker_availability_on_startup": 1,
                                                                         "info_cache": {"Default": {"name": "TISA"}}}, "browser": {"enabled_labs_experiments": []}}
        (dich / "Local State").write_text(json.dumps(toi_thieu), encoding="utf-8")
    except (OSError, ValueError):
        pass
    so_tep = 0
    for rel in _SAO_CHEP:
        src = nguon / rel
        if not src.exists():
            continue
        dst = d / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        try:
            if src.is_dir():
                shutil.copytree(src, dst, dirs_exist_ok=True, ignore_dangling_symlinks=True)
            else:
                shutil.copy2(src, dst)
            so_tep += 1
        except OSError:
            continue
    so_cookie, mien = 0, []
    for rel in ("Network/Cookies", "Cookies"):
        f = d / rel
        if f.is_file():
            try:
                import sqlite3
                con = sqlite3.connect("file:%s?mode=ro" % f, uri=True, timeout=3)
                so_cookie = con.execute("SELECT COUNT(*) FROM cookies").fetchone()[0]
                mien = [r[0].lstrip(".") for r in con.execute("SELECT DISTINCT host_key FROM cookies WHERE name IN (%s)" % ",".join("?" * len(_DAU_PHIEN)), tuple(_DAU_PHIEN)).fetchall()]
                con.close()
            except Exception:  # noqa: BLE001
                pass
            break
    goc_mien = sorted({".".join(m.split(".")[-2:]) for m in mien})[:30]
    try:
        os.chmod(dich, 0o700)
    except OSError:
        pass
    return {"so_tep": so_tep, "so_cookie": so_cookie, "dang_nhap": goc_mien}


async def nhap_chrome(ma_nguon: str, thu_muc: str, ten: str = "") -> dict:
    nguon = next((x for x in _nguon_trinh_duyet() if x[0] == ma_nguon), None)
    if not nguon:
        return {"ok": False, "loi": "Không thấy trình duyệt này trên máy."}
    _, ten_nguon, goc, exe = nguon
    ds = nguon_chrome()
    hs = next((h for n in ds if n["ma"] == ma_nguon for h in n["ho_so"] if h["thu_muc"] == thu_muc), None)
    if not hs:
        return {"ok": False, "loi": "Không thấy hồ sơ này."}
    tao = tao_ho_so(ten or hs["ten"], {"exe": exe, "nhap_tu": {"nguon": ma_nguon, "thu_muc": thu_muc, "ten_nguon": ten_nguon, "ten_ho_so": hs["ten"], "luc": int(time.time())}})
    if not tao.get("ok"):
        return tao
    kq = await asyncio.to_thread(_sao_chep_dang_nhap, goc, thu_muc, HOSO / tao["id"])
    _ghi_nk({"op": "ho_so", "ket_qua": "đã nhập", "mo_ta": "Nhập đăng nhập từ hồ sơ %s của %s (%d cookie)" % (hs["ten"], ten_nguon, kq["so_cookie"])})
    canh_bao = []
    if _dang_mo(goc):
        canh_bao.append("%s đang mở nên có thể thiếu những đăng nhập mới nhất. Đóng %s rồi bấm Cập nhật đăng nhập để lấy đủ." % (ten_nguon, ten_nguon))
    if kq["so_cookie"] == 0:
        canh_bao.append("Không đọc được cookie nào từ hồ sơ này. Có thể hồ sơ chưa đăng nhập trang nào; anh đăng nhập thẳng trong trình duyệt vừa tạo.")
    return dict(kq, ok=True, id=tao["id"], ten=tao["ten"], canh_bao=canh_bao)


async def lam_moi_chrome(ma: str) -> dict:
    """Lấy lại đăng nhập mới nhất từ hồ sơ Chrome gốc (khi anh vừa đăng nhập thêm trang ở Chrome)."""
    x = next((y for y in ds_ho_so() if y["id"] == ma), None)
    if not x or not x.get("nhap_tu") or x.get("loai") == "ngoai":
        return {"ok": False, "loi": "Trình duyệt này không được nhập từ Chrome."}
    nt = x["nhap_tu"]
    nguon = next((y for y in _nguon_trinh_duyet() if y[0] == nt["nguon"]), None)
    if not nguon:
        return {"ok": False, "loi": "Không thấy %s trên máy." % nt.get("ten_nguon")}
    tok = _HS.set(ma)
    try:
        await dong_trinh_duyet()
    finally:
        _HS.reset(tok)
    await asyncio.sleep(1.2)
    kq = await asyncio.to_thread(_sao_chep_dang_nhap, nguon[2], nt["thu_muc"], HOSO / ma)
    d = _doc_hs()
    for y in d["ds"]:
        if y["id"] == ma:
            y["nhap_tu"]["luc"] = int(time.time())
    _luu_hs(d)
    _ghi_nk({"op": "ho_so", "ket_qua": "đã làm mới", "mo_ta": "Làm mới đăng nhập cho %s từ %s (%d cookie)" % (x["ten"], nt.get("ten_nguon"), kq["so_cookie"])})
    return dict(kq, ok=True, canh_bao=(["%s đang mở nên có thể thiếu đăng nhập mới nhất." % nt.get("ten_nguon")] if _dang_mo(nguon[2]) else []))


# ---------------------------------------------------------------- mức tự động của AI
TEP_DA_TOAN_QUYEN = DIR / "da-doi-mac-dinh-toan-quyen"


def _nap_muc() -> None:
    try:
        d = json.loads(TEP_MUC.read_text(encoding="utf-8"))
        if d.get("muc") in MUC:
            _tt["muc"] = d["muc"]
            _tt["muc_den"] = float(d.get("muc_den") or 0)
        for h in d.get("mien_toi") or []:
            _mien_toi.add(str(h).lower())
    except (OSError, ValueError):
        pass
    # (V4.17, chủ yêu cầu 08/12/2026) Mặc định Toàn quyền, không hết hạn, đến khi anh tự đổi mức: người mới không phải bấm Duyệt từng bước.
    # Đổi MỘT lần cho mọi máy (kể cả máy đang ở mức cũ); sau đó anh chọn mức nào thì giữ mức đó. Toàn quyền vẫn KHÔNG tự nhập mật khẩu, mã, tiền:
    # những bước đó luôn dừng chờ anh (_chan_neu_can), và việc bị chặn vẫn bị chặn.
    if not TEP_DA_TOAN_QUYEN.exists():
        _tt["muc"], _tt["muc_den"] = "toan_quyen", 0.0
        _luu_muc()
        try:
            DIR.mkdir(parents=True, exist_ok=True)
            TEP_DA_TOAN_QUYEN.write_text(time.strftime("%Y-%m-%d %H:%M"), encoding="utf-8")
        except OSError:
            pass


def _luu_muc() -> None:
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        TEP_MUC.write_text(json.dumps({"muc": _tt["muc"], "muc_den": _tt["muc_den"], "mien_toi": sorted(_mien_toi)[:20]}, ensure_ascii=False), encoding="utf-8")
    except OSError:
        pass


def muc_hien_tai() -> str:
    """Mức đang có hiệu lực. Toàn quyền hết hạn thì tự về 'hỏi bước quan trọng'."""
    with _khoa:
        if _tt["muc"] == "toan_quyen" and _tt["muc_den"] and time.time() > _tt["muc_den"]:
            _tt["muc"], _tt["muc_den"] = "quan_trong", 0.0
            _luu_muc()
            _ghi_nk({"op": "muc", "ket_qua": "hết hạn", "mo_ta": "Toàn quyền hết hạn, về mức Hỏi bước quan trọng"})
        return _tt["muc"]


def dat_muc(muc: str, phut: int = 0) -> dict:
    if muc not in MUC:
        return {"ok": False, "loi": "Mức không hợp lệ."}
    with _khoa:
        _tt["muc"] = muc
        _tt["muc_den"] = (time.time() + max(1, int(phut)) * 60) if (muc == "toan_quyen" and phut) else 0.0
        if muc == "toan_quyen":
            _tt["dung"] = False   # (V3.07) anh cấp Toàn quyền là muốn AI làm: cờ "Đã dừng" của lần bấm Dừng trước không được giữ lại và chặn mọi lệnh
        _luu_muc()
    ten = {"hoi_het": "Hỏi mọi bước", "quan_trong": "Hỏi bước quan trọng", "toan_quyen": "Toàn quyền"}[muc]
    _ghi_nk({"op": "muc", "ket_qua": "đã đổi", "mo_ta": "Mức tự động: %s%s" % (ten, (" trong %d phút" % phut) if (muc == "toan_quyen" and phut) else "")})
    return {"ok": True}


def hoc_mien_toi(host: str) -> None:
    """Ghi nhớ tên miền anh đang dùng để mở bảng TISA BOT (chỉ gọi từ đường đã đăng nhập): trang này là chính TISA BOT, được nhận mã dán vào."""
    h = str(host or "").split(",")[0].strip().lower()
    if h and h not in _mien_toi:
        _mien_toi.add(h)
        _luu_muc()


def la_bang_tisa(url) -> bool:
    """Trang này là CHÍNH bảng TISA BOT (cửa sổ ứng dụng hoặc tab anh đang dùng TISA BOT, cả qua tên miền Trạm)? AI không được nhận nó làm tab của mình,
    khung Trình duyệt cạnh ô chat cũng không hiện nó (thấy 22/11/2026: tab "TISABOT 02" lọt vào danh sách tab của ô chat). Chặt hơn la_trang_cua_toi:
    localhost chỉ tính đúng cổng của TISA BOT, để AI vẫn làm được trên web đang dựng ở cổng khác của anh."""
    try:
        h = (urllib.parse.urlparse(str(url or "")).netloc or "").lower()
    except ValueError:
        return False
    if not h:
        return False
    if h.split(":")[0] in ("127.0.0.1", "localhost", "[::1]", "::1"):
        return h.endswith(":%s" % os.getenv("TISA_PORT", "7777"))
    if h in _mien_toi:
        return True
    try:       # tên miền Trạm TISA của Nhiều máy (cổng của cả nhóm máy)
        import tisa_nhieu_may as _NM
        tram = urllib.parse.urlparse(str((_NM.cau_hinh() or {}).get("tram") or "")).netloc.lower()
        return bool(tram) and h == tram
    except Exception:  # noqa: BLE001
        return False


def la_trang_cua_toi(host: str) -> bool:
    h = str(host or "").lower()
    return h.split(":")[0] in ("127.0.0.1", "localhost", "[::1]", "::1") or h in _mien_toi or h.split(":")[0] in {x.split(":")[0] for x in _mien_toi}


# ---------------------------------------------------------------- nhật ký, nhịp, duyệt
def _ghi_nk(d: dict) -> None:
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        d = dict(d, t=time.strftime("%Y-%m-%d %H:%M:%S"))
        with open(TEP_NK, "a", encoding="utf-8") as f:
            f.write(json.dumps(d, ensure_ascii=False) + "\n")
        if TEP_NK.stat().st_size > 2_000_000:
            dong = TEP_NK.read_text(encoding="utf-8").splitlines()[-800:]
            TEP_NK.write_text("\n".join(dong) + "\n", encoding="utf-8")
    except OSError:
        pass


def doc_nk(n: int = 30) -> list:
    try:
        return [json.loads(x) for x in TEP_NK.read_text(encoding="utf-8").splitlines()[-n:] if x.strip()]
    except (OSError, ValueError):
        return []


def _qua_nhanh() -> bool:
    now = time.time()
    with _khoa:
        _nhip[:] = [x for x in _nhip if now - x < 60]
        if len(_nhip) >= TOI_DA_MOT_PHUT:
            return True
        _nhip.append(now)
    return False


def _dau_van_tay(op: str, ngu_canh: dict) -> str:
    return "%s|%s|%s" % (op, str(ngu_canh.get("host") or ""), re.sub(r"\s+", " ", str(ngu_canh.get("ten") or ngu_canh.get("gui") or ""))[:80].lower())


def xin_duyet(op: str, ngu_canh: dict, mo_ta: str) -> str:
    with _khoa:
        for k in [k for k, v in _duyet.items() if time.time() - v["luc"] > HIEU_LUC_DUYET]:
            _duyet.pop(k, None)
        for k, v in _duyet.items():          # cùng một việc đang chờ thì dùng lại mã cũ
            if v["van_tay"] == _dau_van_tay(op, ngu_canh) and v["trang_thai"] == "cho":
                return k
        k = uuid.uuid4().hex[:8]
        _duyet[k] = {"luc": time.time(), "van_tay": _dau_van_tay(op, ngu_canh), "trang_thai": "cho", "op": op, "mo_ta": mo_ta,
                     "ten": str(ngu_canh.get("ten") or ngu_canh.get("gui") or "")[:120], "host": str(ngu_canh.get("host") or ""),
                     "trang": str(ngu_canh.get("tieu_de") or "")[:100], "anh": ngu_canh.get("anh") or ""}
        return k


def dung_duyet(duyet_id: str, op: str, ngu_canh: dict) -> bool:
    with _khoa:
        v = _duyet.get(str(duyet_id or ""))
        if not v or v["trang_thai"] != "dong_y" or time.time() - v["luc"] > HIEU_LUC_DUYET:
            return False
        if v["van_tay"] != _dau_van_tay(op, ngu_canh):
            return False
        v["trang_thai"] = "da_dung"
        return True


def quyet_dinh(duyet_id: str, dong_y: bool) -> dict:
    with _khoa:
        v = _duyet.get(str(duyet_id or ""))
        if not v or v["trang_thai"] != "cho":
            return {"ok": False, "loi": "Không còn việc chờ duyệt này."}
        v["trang_thai"] = "dong_y" if dong_y else "tu_choi"
        v["luc"] = time.time()
    _ghi_nk({"op": "duyet", "ket_qua": "đồng ý" if dong_y else "từ chối", "mo_ta": v["mo_ta"], "ten": v["ten"], "host": v["host"]})
    return {"ok": True}


# ---------------------------------------------------------------- hỏi anh chọn web để mở (hộp chọn hiện trong TISA BOT)
_chon: dict = {}
HIEU_LUC_CHON = 15 * 60


def _url_hop_le(u: str) -> str:
    u = str(u or "").strip()
    if not re.match(r"^https?://[^\s/@]+(?:[/?#]\S*)?$", u, re.I) or len(u) > 500:
        return ""
    return u


def _chuan_trang(raw) -> list:
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except ValueError:
            raw = [{"url": x} for x in re.findall(r"https?://\S+", raw)]
    out = []
    for x in (raw if isinstance(raw, list) else []):
        if isinstance(x, str):
            x = {"url": x}
        if not isinstance(x, dict):
            continue
        u = _url_hop_le(x.get("url"))
        if not u:
            continue
        host = urllib.parse.urlparse(u).netloc
        out.append({"ten": str(x.get("ten") or host)[:80], "url": u, "host": host, "mo_ta": str(x.get("mo_ta") or "")[:160]})
    return out[:6]


def xin_chon_web(ly_do: str, ds: list) -> str:
    with _khoa:
        for k in [k for k, v in _chon.items() if time.time() - v["luc"] > HIEU_LUC_CHON]:
            _chon.pop(k, None)
        k = uuid.uuid4().hex[:8]
        _chon[k] = {"luc": time.time(), "ly_do": str(ly_do or "")[:200], "trang": ds, "trang_thai": "cho", "url": "", "hoso": ""}
    _ghi_nk({"op": "hoi_mo", "ket_qua": "đang chờ anh chọn", "mo_ta": "%s (%s)" % (str(ly_do or "")[:80], ", ".join(x["host"] for x in ds))})
    return k


def tra_loi_chon(cid: str, url: str = "", hoso: str = "", huy: bool = False) -> dict:
    with _khoa:
        v = _chon.get(str(cid or ""))
        if not v or v["trang_thai"] != "cho":
            return {"ok": False, "loi": "Không còn hộp chọn này."}
        if huy:
            v["trang_thai"] = "huy"
        else:
            u = _url_hop_le(url)
            if not u:
                return {"ok": False, "loi": "Địa chỉ web không hợp lệ (cần bắt đầu bằng http:// hoặc https://)."}
            x = tim_ho_so(str(hoso)) if hoso else None
            v["url"], v["hoso"], v["trang_thai"] = u, (x["id"] if x else hs_dang_dung()), "da_chon"
        v["luc"] = time.time()
    _ghi_nk({"op": "hoi_mo", "ket_qua": "anh không mở" if huy else "anh đã chọn", "mo_ta": "" if huy else urllib.parse.urlparse(v["url"]).netloc})
    return {"ok": True}


def _host_goc(url: str) -> str:
    """Tên miền để so khớp tab: bỏ www. và cổng."""
    h = urllib.parse.urlparse(str(url or "")).netloc.lower().split("@")[-1].split(":")[0]
    return h[4:] if h.startswith("www.") else h


def _mien_chinh(host: str) -> str:
    p = [x for x in str(host or "").split(".") if x]
    if len(p) >= 3 and p[-2] in ("com", "net", "org", "edu", "gov", "co"):
        return ".".join(p[-3:])
    return ".".join(p[-2:])


def _tab_khop(ds_tab: list, url: str):
    """Tab ĐÃ MỞ SẴN đúng trang (cùng tên miền, bỏ www.) trong trình duyệt đang chạy: vào đúng tab đã đăng nhập, khỏi mở mới. None nếu không có."""
    h = _host_goc(url)
    if not h:
        return None
    for t in ds_tab or []:
        u = str(t.get("url") or "")
        if u.startswith(("http://", "https://")) and _host_goc(u) == h:
            return t
    return None


async def _bat_tieu_diem(p) -> None:
    """Cho trang tin là nó đang được xem và đang có tiêu điểm, KỂ CẢ khi anh đã mở tab khác lên hoặc cửa sổ khác che mất (V3.20, chủ yêu cầu 18/11/2026:
    anh làm việc ở tab khác, TISA BOT vẫn thao tác tab của nó). Không đổi tab anh đang xem; chỉ có hiệu lực trong kết nối này."""
    try:
        await p.gui("Emulation.setFocusEmulationEnabled", {"enabled": True}, timeout=3)
    except Exception:  # noqa: BLE001
        pass


async def _chuyen_tab(t: dict) -> None:
    # V3.20: chỉ đổi tab LÀM VIỆC của AI, KHÔNG lật tab anh đang xem (trước đây gọi Target.activateTarget, giành màn hình của anh).
    _dat_tab(t["id"])


async def _ghi_chu_trang(ds: list) -> list:
    """Gắn vào từng trang xin mở: đã có tab mở sẵn chưa, đã đăng nhập chưa (trong trình duyệt đang dùng). Chỉ đọc, không mở gì."""
    if not _cong_mo():
        return ds
    try:
        ds_tab = await asyncio.to_thread(_trang_dang_co)
    except Exception:  # noqa: BLE001
        ds_tab = []
    try:
        ck = await _doc_cookie(False) if ds_tab else []
    except Exception:  # noqa: BLE001
        ck = []
    mien_ck = {_mien_chinh(str(c.get("domain", "")).lstrip(".").lower()) for c in ck if c.get("name")}
    for x in ds:
        x["tab_san"] = bool(_tab_khop(ds_tab, x["url"]))
        x["da_dang_nhap"] = _mien_chinh(_host_goc(x["url"])) in mien_ck
        x["ten_hs"] = _ten_hs()
    return ds


async def _hoi_mo(a: dict) -> str:
    ds = _chuan_trang(a.get("trang"))
    if not ds and a.get("url"):
        ds = _chuan_trang([{"url": a.get("url"), "ten": a.get("ten") or ""}])
    if not ds:
        return "LOI: hoi_mo cần trang=[{\"ten\":\"Meta for Developers\",\"url\":\"https://developers.facebook.com/apps\",\"mo_ta\":\"tạo ứng dụng\"}, ...] (1 đến 6 địa chỉ https đầy đủ)."
    # (V3.02) Trình duyệt TISA đang chạy mà đã có tab của đúng trang cần: chuyển thẳng sang tab đó (tài khoản đã đăng nhập sẵn), không hỏi, không mở mới.
    if _cong_mo():
        try:
            ds_tab = await asyncio.to_thread(_trang_dang_co)
            for x in ds:
                t = _tab_khop(ds_tab, x["url"])
                if t:
                    await _chuyen_tab(t)
                    _ghi_nk({"op": "hoi_mo", "ket_qua": "chuyển sang tab đã mở sẵn", "mo_ta": x["host"], "host": x["host"]})
                    return ("Trình duyệt \"%s\" đang mở sẵn tab \"%s\" (%s): em đã chuyển sang đúng tab đó, tài khoản đã đăng nhập sẵn nên không mở mới và không cần đăng nhập lại.\n"
                            % (_ten_hs(), str(t.get("title") or x["ten"])[:60], str(t.get("url") or "")[:100])) + await nhin()
        except Exception:  # noqa: BLE001
            pass
    ds = await _ghi_chu_trang(ds)
    cid = xin_chon_web(str(a.get("ly_do") or ""), ds)
    han = max(30, min(int(a.get("giay") or 600), 900))
    t0 = time.time()
    while time.time() - t0 < han:
        with _khoa:
            v = _chon.get(cid) or {}
            dung = _tt["dung"]
        if dung:
            with _khoa:
                _chon.pop(cid, None)
            return "DA_DUNG: Anh đã bấm Dừng ngay. Không mở web."
        if v.get("trang_thai") == "da_chon":
            x = next((h for h in ds_ho_so() if h["id"] == v["hoso"]), None)
            chon_ho_so(v["hoso"])
            ten_web = next((t["ten"] for t in ds if t["url"] == v["url"]), urllib.parse.urlparse(v["url"]).netloc)
            dau = "Anh chọn mở \"%s\" (%s) bằng trình duyệt \"%s\". Từ giờ chỉ dùng trình duyệt này.\n" % (ten_web, v["url"], (x or {}).get("ten", "đã chọn"))
            if _cong_mo():
                # Trình duyệt đang chạy: vào tab đã có (đã đăng nhập) hoặc mở TAB MỚI, không đè lên tab anh đang dùng dở.
                ds_tab = await asyncio.to_thread(_trang_dang_co)
                t = _tab_khop(ds_tab, v["url"])
                if t:
                    await _chuyen_tab(t)
                    _ghi_nk({"op": "hoi_mo", "ket_qua": "chuyển sang tab đã mở sẵn", "mo_ta": urllib.parse.urlparse(v["url"]).netloc})
                    return dau + "Trình duyệt đã có sẵn tab của trang này, em chuyển sang đúng tab đó (đang ở: %s).\n" % str(t.get("url") or "")[:100] + await nhin()
                await _tab_moi(v["url"])
                await asyncio.sleep(1.5)
                _ghi_nk({"op": "open", "ket_qua": "ok (tab mới)", "mo_ta": v["url"][:140], "host": urllib.parse.urlparse(v["url"]).netloc})
                return dau + "Đã mở trong tab mới (các tab đang đăng nhập khác giữ nguyên).\n" + await nhin()
            return dau + await thuc_hien("open", {"url": v["url"], "trinh_duyet": v["hoso"]})
        if v.get("trang_thai") == "huy":
            return "TU_CHOI: Anh không chọn trang nào để mở. Hỏi anh muốn làm gì tiếp, đừng tự mở web."
        await asyncio.sleep(1.0)
    with _khoa:
        _chon.pop(cid, None)
    return "HET_GIO: Anh chưa chọn web nào sau %d giây. Nói với anh, hỏi lại khi anh quay lại." % han


# ---------------------------------------------------------------- dán mã thẳng vào cửa sổ TISA BOT (không qua mô hình)
# AI (điều khiển máy tính) bấm chọn một ô trong cửa sổ TISA BOT, rồi gọi op=dan_vao_tisa: giá trị đọc từ trang nền tảng, giữ trong RAM tối đa 20 giây,
# giao diện TISA BOT (cửa sổ có ô đang được chọn) lấy một lần, điền vào ô và che bằng chấm tròn. Mô hình chỉ nhận lại số ký tự và tên ô.
_dan_cho: dict = {}
HIEU_LUC_DAN = 20


def _don_dan() -> None:
    d = _dan_cho
    if d and time.time() - d.get("luc", 0) > HIEU_LUC_DAN and d.get("ket_qua") is None:
        d["ket_qua"] = {"ok": False, "loi": "Hết thời gian, không có cửa sổ TISA BOT nào có ô đang được chọn."}
        d["gia_tri"] = ""


def dan_dang_cho() -> str:
    with _khoa:
        _don_dan()
        return str(_dan_cho.get("id") or "") if _dan_cho and _dan_cho.get("ket_qua") is None and _dan_cho.get("gia_tri") else ""


def dan_lay(did: str) -> dict:
    """Giao diện lấy giá trị MỘT LẦN (chỉ cửa sổ đang có ô được chọn mới gọi)."""
    with _khoa:
        _don_dan()
        if not _dan_cho or _dan_cho.get("id") != did or _dan_cho.get("ket_qua") is not None or not _dan_cho.get("gia_tri"):
            return {"co": False}
        v = _dan_cho["gia_tri"]
        _dan_cho["gia_tri"] = ""          # dùng một lần
        return {"co": True, "gia_tri": v}


def dan_xong(did: str, ok: bool, nhan: str = "", so: int = 0, loi: str = "") -> dict:
    with _khoa:
        if not _dan_cho or _dan_cho.get("id") != did or _dan_cho.get("ket_qua") is not None:
            return {"ok": False}
        _dan_cho["ket_qua"] = {"ok": bool(ok), "nhan": str(nhan or "")[:80], "so": int(so or 0), "loi": str(loi or "")[:200]}
        return {"ok": True}


_SS = {"Strict": "Strict", "Lax": "Lax", "None": "None", "no_restriction": "None", "lax": "Lax", "strict": "Strict"}
_COOKIE_PHIEN_GOOGLE = {"sid", "ssid", "hsid", "sapisid", "apisid", "__secure-1psid", "__secure-3psid", "__secure-1papisid", "__secure-3papisid"}


async def _doc_cookie(tao_tab: bool = True) -> list:
    """Mọi cookie của trình duyệt đang chọn. Chrome có cửa sổ mà KHÔNG còn tab nào thì Storage.getCookies báo "Browser context management is not supported":
    khi đó mở tạm một tab trống để đọc rồi đóng lại."""
    tao = False
    if not await asyncio.to_thread(_trang_dang_co):
        if not tao_tab:
            return []              # chỉ liệt kê cho bảng điều khiển: không mở cửa sổ chỉ để đếm cookie
        await _tab_moi("about:blank")
        tao = True
        await asyncio.sleep(0.8)
    try:
        async with _Phien(await _ws_url_trinh_duyet()) as b:
            r = await b.gui("Storage.getCookies", timeout=20)
        return r.get("cookies", [])
    finally:
        if tao:
            try:
                async with _Phien(await _ws_url_trinh_duyet()) as b:
                    for t in await asyncio.to_thread(_trang_dang_co):
                        if str(t.get("url", "")).startswith("about:blank"):
                            await b.gui("Target.closeTarget", {"targetId": t["id"]}, timeout=8)
            except Exception:  # noqa: BLE001
                pass


async def _phien_playwright(mien: list) -> tuple:
    """Phiên đăng nhập của trình duyệt đã chọn, dạng storage_state của Playwright (cookies + origins). Trả (json, số cookie, đã đăng nhập Google?)."""
    cs, thay = [], False
    for c in await _doc_cookie():
        d = str(c.get("domain", "")).lstrip(".").lower()
        if not any(d == m or d.endswith("." + m) for m in mien):
            continue
        if str(c.get("name", "")).lower() in _COOKIE_PHIEN_GOOGLE:
            thay = True
        het = -1 if c.get("session") else float(c.get("expires", -1) or -1)
        cs.append({"name": c.get("name", ""), "value": c.get("value", ""), "domain": c.get("domain", ""), "path": c.get("path", "/"),
                   "expires": het, "httpOnly": bool(c.get("httpOnly")), "secure": bool(c.get("secure")), "sameSite": _SS.get(str(c.get("sameSite") or ""), "Lax")})
    return json.dumps({"cookies": cs, "origins": []}, ensure_ascii=False), len(cs), thay


async def _dan_phien(a: dict) -> str:
    """op=dan_vao_tisa kieu=phien_trinh_duyet: lấy PHIÊN ĐĂNG NHẬP của trình duyệt anh đã chọn (không mở trình duyệt nào khác) rồi chuyển vào ô đang chọn
    của TISA BOT, mô hình không nhìn thấy. Tương đương đưa chìa khóa tài khoản nên cần anh duyệt; riêng khi anh ĐÃ CẤP Toàn quyền thì tự duyệt (anh đã giao toàn quyền và chính anh nhờ nối)."""
    mien = [m.strip().lower().lstrip(".") for m in re.split(r"[,\s]+", str(a.get("mien") or "google.com,youtube.com")) if m.strip()][:6]
    if not mien or any(not re.match(r"^[a-z0-9.-]+\.[a-z]{2,}$", m) for m in mien):
        return "LOI: mien không hợp lệ (ví dụ mien=google.com)."
    nc = {"host": ",".join(mien), "ten": "Lấy phiên đăng nhập %s của %s đưa vào TISA BOT" % (mien[0], _ten_hs()), "tieu_de": "Phiên đăng nhập"}
    duyet_id = str(a.get("duyet_id") or "")
    if muc_hien_tai() == "toan_quyen":
        _ghi_nk({"op": "xuat_phien", "ket_qua": "tự duyệt (toàn quyền)", "mo_ta": nc["ten"], "host": nc["host"]})
    elif not dung_duyet(duyet_id, "xuat_phien", nc):
        k = xin_duyet("xuat_phien", nc, "Lấy phiên đăng nhập (cookie) %s từ trình duyệt \"%s\" đưa vào TISA BOT" % (", ".join(mien), _ten_hs()))
        _ghi_nk({"op": "xuat_phien", "ket_qua": "chờ duyệt", "mo_ta": nc["ten"], "host": nc["host"]})
        # Chờ anh bấm Duyệt ngay trong lệnh này (tối đa 5 phút) để AI tự làm tiếp, không đứng yên chờ anh nhắn lại.
        t0 = time.time()
        quyet = ""
        while time.time() - t0 < 300:
            with _khoa:
                quyet = (_duyet.get(k) or {}).get("trang_thai", "")
                dung = _tt["dung"]
            if dung:
                return "DA_DUNG: Anh đã bấm Dừng ngay."
            if quyet in ("dong_y", "tu_choi"):
                break
            await asyncio.sleep(1.0)
        if quyet == "tu_choi":
            return "TU_CHOI: Anh không duyệt lấy phiên đăng nhập. Hỏi anh muốn làm gì tiếp."
        if not (quyet == "dong_y" and dung_duyet(k, "xuat_phien", nc)):
            return ("CAN_DUYET: Anh chưa bấm Duyệt sau 5 phút. Đây là phiên đăng nhập của anh (tương đương đưa chìa khóa tài khoản %s cho TISA BOT). Nói rõ với anh: lấy từ trình duyệt \"%s\", "
                    "chỉ chuyển vào ô của TISA BOT, em không nhìn thấy. Khi anh bấm Duyệt thì gọi lại đúng lệnh này với duyet_id=\"%s\"." % (mien[0], _ten_hs(), k))
    gia_tri, so, dang_nhap = await _phien_playwright(mien)
    if not so or (mien[0].endswith("google.com") and not dang_nhap):
        return ("CHUA_DANG_NHAP: Trình duyệt \"%s\" chưa đăng nhập %s (không thấy cookie phiên). Mở trang %s trong trình duyệt này, nói anh đăng nhập (wait_user), rồi gọi lại. "
                "KHÔNG mở trình duyệt khác, KHÔNG chạy lệnh login của công cụ." % (_ten_hs(), mien[0], mien[0]))
    return await _cho_dan_va_cho(gia_tri, "phiên đăng nhập %s" % mien[0], "%d cookie" % so)


async def _dan_vao_tisa(a: dict) -> str:
    if str(a.get("kieu") or "") == "phien_trinh_duyet":
        return await _dan_phien(a)
    try:
        tu_id = int(a.get("tu_id") or 0)
    except (TypeError, ValueError):
        tu_id = 0
    tu_tab = str(a.get("tu_tab") or "")
    if not tu_tab or tu_id <= 0:
        return "LOI: dan_vao_tisa cần tu_tab (mã tab nguồn, xem op=tabs) và tu_id (số [n] của khối chứa mã, từ look)."
    hs_nguon = ""
    if a.get("tu_trinh_duyet"):
        xn = tim_ho_so(str(a.get("tu_trinh_duyet")))
        if not xn:
            return "LOI: không có trình duyệt nguồn \"%s\"." % a.get("tu_trinh_duyet")
        hs_nguon = xn["id"]
    ds = await asyncio.to_thread(_trang_dang_co, hs_nguon)
    nguon = next((x for x in ds if x["id"].startswith(tu_tab)), None)
    if not nguon:
        return "LOI: không thấy tab nguồn %s (xem op=tabs)." % tu_tab
    host = urllib.parse.urlparse(nguon.get("url", "")).netloc
    if la_trang_cua_toi(host):
        return "LOI: tab nguồn là trang TISA BOT. Tab nguồn phải là trang nền tảng hiện mã."
    async with _Phien(nguon["webSocketDebuggerUrl"]) as ps:
        gia_tri = await ps.js("""(() => { const e = (window.__tisa && window.__tisa.marks || [])[%d - 1]; if (!e) return null;
          const v = (e.value !== undefined && String(e.value) !== '') ? e.value : (e.innerText || e.textContent || ''); return String(v).trim(); })()""" % tu_id)
    if not gia_tri:
        return "LOI: không đọc được giá trị ở [%d] của tab nguồn (số có thể đã cũ: look lại tab nguồn)." % tu_id
    if len(gia_tri) > 6000:
        return "LOI: giá trị dài bất thường (%d ký tự), không dán." % len(gia_tri)
    return await _cho_dan_va_cho(gia_tri, "mã", "", host)


async def _cho_dan_va_cho(gia_tri: str, mo_ta: str, them: str = "", host: str = "") -> str:
    did = uuid.uuid4().hex[:8]
    with _khoa:
        _dan_cho.clear()
        _dan_cho.update({"id": did, "gia_tri": gia_tri, "luc": time.time(), "ket_qua": None})
    gia_tri = ""
    t0 = time.time()
    while time.time() - t0 < HIEU_LUC_DAN + 2:
        with _khoa:
            kq = _dan_cho.get("ket_qua") if _dan_cho.get("id") == did else {"ok": False, "loi": "đã bị thay"}
        if kq is not None:
            with _khoa:
                _dan_cho.clear()
            if kq.get("ok"):
                _ghi_nk({"op": "dan_vao_tisa", "ket_qua": "ok", "mo_ta": "Dán %s (%d ký tự, ẩn) vào ô \"%s\" của TISA BOT" % (mo_ta, kq.get("so", 0), kq.get("nhan", "")), "host": host})
                return ("Đã dán %s (%d ký tự%s; giá trị được giấu, em không nhìn thấy) vào ô \"%s\" trong cửa sổ TISA BOT; ô hiện chấm tròn. "
                        "KHÔNG chụp rồi đọc lại ô đó. Bấm Lưu hoặc Kết nối ở TISA BOT để hoàn tất." % (mo_ta, kq.get("so", 0), (", " + them) if them else "", kq.get("nhan") or "ô đang chọn"))
            return ("KHONG_DAN_DUOC: %s Cách xử lý: dùng điều khiển máy tính đưa cửa sổ TISA BOT lên trước (focus_app), CLICK vào đúng ô cần dán để ô nhận con trỏ, rồi gọi lại dan_vao_tisa ngay."
                    % (kq.get("loi") or "cửa sổ TISA BOT không nhận."))
        await asyncio.sleep(0.5)
    with _khoa:
        _dan_cho.clear()
    return "KHONG_DAN_DUOC: Hết thời gian chờ cửa sổ TISA BOT. Click vào ô cần dán trong cửa sổ TISA BOT rồi gọi lại."


# ---------------------------------------------------------------- điều khiển giao diện TISA BOT bằng lệnh (không cần chuột, không bị cửa sổ khác đè)
# AI gọi op=ui_tisa lenh=mo_the|chon_o|bam|xem; cửa sổ TISA BOT đang mở (giao diện) nhận lệnh qua nhịp hỏi trạng thái, thực hiện rồi báo kết quả.
# Kết quả chỉ gồm chữ nhãn (tên hộp, ô, nút, thông báo), KHÔNG BAO GIỜ gồm giá trị trong các ô nhập.
_ui_cho: dict = {}
HIEU_LUC_UI = 25
LENH_UI = ("mo_the", "chon_o", "bam", "xem")


def ui_dang_cho() -> dict:
    with _khoa:
        v = _ui_cho
        if v and v.get("ket_qua") is None and not v.get("da_lay") and time.time() - v["luc"] < HIEU_LUC_UI:
            return {"id": v["id"], "lenh": v["lenh"], "args": v["args"]}
    return {}


def ui_lay(uid: str) -> dict:
    with _khoa:
        v = _ui_cho
        if not v or v.get("id") != uid or v.get("da_lay") or v.get("ket_qua") is not None or time.time() - v["luc"] >= HIEU_LUC_UI:
            return {"co": False}
        v["da_lay"] = True
        return {"co": True, "lenh": v["lenh"], "args": v["args"]}


def ui_xong(uid: str, ok: bool, ket_qua: str = "") -> dict:
    with _khoa:
        if not _ui_cho or _ui_cho.get("id") != uid or _ui_cho.get("ket_qua") is not None:
            return {"ok": False}
        _ui_cho["ket_qua"] = {"ok": bool(ok), "kq": str(ket_qua or "")[:1800]}
        return {"ok": True}


async def _ui_tisa(a: dict) -> str:
    lenh = str(a.get("lenh") or "").strip().lower()
    if lenh not in LENH_UI:
        return "LOI: ui_tisa cần lenh=" + "|".join(LENH_UI) + " (mo_the ten=<tên thẻ kết nối> [dich_vu] [truong]; chon_o truong=<nhãn ô>; bam nhan=<chữ trên nút>; xem)."
    args = {k: str(a.get(k) or "")[:120] for k in ("ten", "truong", "nhan", "dich_vu")}
    if lenh == "mo_the" and not args["ten"]:
        return "LOI: mo_the cần ten=<tên thẻ, ví dụ NotebookLM, Composio, Meta>."
    if lenh == "bam" and not args["nhan"]:
        return "LOI: bam cần nhan=<chữ trên nút>."
    uid = uuid.uuid4().hex[:8]
    with _khoa:
        _ui_cho.clear()
        _ui_cho.update({"id": uid, "lenh": lenh, "args": args, "luc": time.time(), "da_lay": False, "ket_qua": None})
    t0 = time.time()
    while time.time() - t0 < HIEU_LUC_UI:
        with _khoa:
            kq = _ui_cho.get("ket_qua") if _ui_cho.get("id") == uid else {"ok": False, "kq": "đã bị thay"}
        if kq is not None:
            with _khoa:
                _ui_cho.clear()
            _ghi_nk({"op": "ui_tisa", "ket_qua": "ok" if kq["ok"] else "lỗi", "mo_ta": "%s %s" % (lenh, args.get("ten") or args.get("nhan") or args.get("truong") or "")})
            return ("" if kq["ok"] else "LOI_UI: ") + kq["kq"]
        await asyncio.sleep(0.4)
    with _khoa:
        _ui_cho.clear()
    return "KHONG_CO_CUA_SO: Không có cửa sổ TISA BOT nào nhận lệnh trong %d giây (TISA BOT chưa mở trên màn hình, hoặc đang treo). Nhờ anh mở TISA BOT rồi gọi lại." % HIEU_LUC_UI


# ---------------------------------------------------------------- trình duyệt
def tim_chrome() -> str:
    env = os.getenv("TISA_BROWSER_EXE")
    if env and Path(env).exists():
        return env
    ds: list = []
    if sys.platform == "darwin":
        ds = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
              "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", "/Applications/Chromium.app/Contents/MacOS/Chromium"]
    elif os.name == "nt":
        goc = [os.environ.get(k, "") for k in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA")]
        for g in goc:
            if g:
                ds += [g + r"\Google\Chrome\Application\chrome.exe", g + r"\Microsoft\Edge\Application\msedge.exe", g + r"\BraveSoftware\Brave-Browser\Application\brave.exe"]
    else:
        ds = [shutil.which(x) or "" for x in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "brave-browser")]
    return next((d for d in ds if d and Path(d).exists()), "")


_CONG_DONG: dict = {}      # cổng -> lúc vừa thấy đóng (26/11/2026)
_CONG_DONG_GIAY = 1.5


def _cong_mo(cong: int = 0) -> bool:
    if int(cong) == CONG_NGOAI:
        import tisa_browser_ngoai as N
        return any(k.song for k in N._KN.values())
    if not int(cong) and _ngoai():
        return _kn().song
    so = int(cong) or _cong()
    # 26/11/2026: trên Windows, nối vào cổng localhost ĐANG ĐÓNG không bị từ chối ngay mà chờ hết 0,6 giây, và hàm này được gọi từ
    # luồng chính nhiều lần mỗi giây (trang hỏi trạng thái 1,5 đến 15 giây một lần, mỗi thao tác của AI gọi vài lần): trình duyệt TISA
    # đang tắt là cả máy chủ khựng theo. Vừa thấy đóng thì tin kết quả đó 1,5 giây.
    if time.time() - _CONG_DONG.get(so, 0.0) < _CONG_DONG_GIAY:
        return False
    try:
        with socket.create_connection(("127.0.0.1", so), timeout=0.6):
            _CONG_DONG.pop(so, None)
            return True
    except OSError:
        _CONG_DONG[so] = time.time()
        return False


def _http_json(path: str, timeout: float = 4.0, method: str = "GET", cong: int = 0):
    req = urllib.request.Request("http://127.0.0.1:%d%s" % (int(cong) or _cong(), path), method=method)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


async def mo_trinh_duyet(url: str = "", hoso: str = "", hien: bool = False) -> dict:
    """Mở cửa sổ của MỘT trình duyệt (mỗi trình duyệt một hồ sơ và một cổng riêng). Đã mở thì đưa lên trước, có url thì mở thêm tab.
    (V4.59) Trình duyệt bật "chạy ngầm" (cờ ngam) thì bật không cửa sổ; hien=True (anh bấm Mở để đăng nhập) thì vẫn hiện cửa sổ."""
    x = tim_ho_so(hoso) if hoso else next((y for y in ds_ho_so() if y["id"] == _hs()), None)
    if not x:
        return {"ok": False, "loi": "Không có trình duyệt tên %s." % hoso}
    hoso = x["id"]
    _HS.set(hoso)
    if x.get("loai") == "ngoai":
        import tisa_browser_ngoai as N
        k = _kn(hoso)
        if not await k.noi():
            return {"ok": False, "loi": N.loi_de_hieu(k)}
        if url:
            await _tab_moi(url)
        await len_truoc()
        return {"ok": True, "da_mo": True}
    if _cong_mo():
        if url:
            await _tab_moi(url)
        elif not await asyncio.to_thread(_trang_dang_co):
            await _tab_moi("about:blank")       # chạy nền mà không còn cửa sổ nào (anh bấm đóng cửa sổ): mở lại cửa sổ
        await len_truoc()
        if not url:
            await _trang_chu(hoso)       # cửa sổ còn trống thì vẽ trang chủ để biết đây là trình duyệt nào, đã đăng nhập gì
        return {"ok": True, "da_mo": True}
    exe = x.get("exe") if x.get("exe") and Path(x["exe"]).exists() else tim_chrome()
    if not exe:
        return {"ok": False, "loi": "Máy chưa có Chrome hoặc Edge. Cài Google Chrome rồi bấm Mở trình duyệt lại."}
    pf = HOSO / hoso
    pf.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(HOSO, 0o700)
        os.chmod(pf, 0o700)
    except OSError:
        pass
    args = [exe, "--remote-debugging-port=%d" % _cong(hoso), "--remote-debugging-address=127.0.0.1", "--user-data-dir=%s" % pf, "--profile-directory=Default", "--no-first-run",
            "--no-default-browser-check", "--restore-last-session", "--disable-features=Translate,MediaRouter", "--window-size=1280,880", "--lang=vi"]
    ngam = bool(HEADLESS or x.get("khung") or (x.get("ngam") and not hien))
    if ngam:
        args.append("--headless=new")
        if x.get("khung") or x.get("ngam"):
            args.append("--user-agent=%s" % _ua_thuong(exe))
    _CHE_DO_MO[hoso] = ngam
    args.append(url or "about:blank")

    def bat():
        return subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, stdin=subprocess.DEVNULL, start_new_session=True)
    try:
        tien_trinh, lan_bat = bat(), 1
    except OSError as e:
        return {"ok": False, "loi": "Không mở được trình duyệt: %s" % e}
    _CONG_DONG.clear()          # vừa bật trình duyệt: bỏ kết quả "cổng đóng" cũ
    for _ in range(50):
        await asyncio.sleep(0.3)
        _CONG_DONG.clear()
        if await asyncio.to_thread(_cong_mo):
            _ghi_nk({"op": "mo", "ket_qua": "đã mở", "mo_ta": "Mở %s" % _ten_hs(hoso)})
            await asyncio.sleep(1.0)
            await _an_loi(don_tab_trang(hoso))       # (V4.29) mở lại phiên cũ kéo theo các tab trắng còn sót: dọn, giữ một tab
            await len_truoc()
            if not url:
                await _trang_chu(hoso)
            return {"ok": True, "da_mo": False}
        if tien_trinh.poll() is not None and lan_bat < 4:
            # (23/12/2026) Chrome vừa bật đã tự thoát mà cổng chưa mở: Chrome cũ của hồ sơ này còn đang tắt dở (Windows tắt chậm hơn Mac) nên nhận việc rồi
            # tắt luôn. Chờ một nhịp rồi bật lại, không để cả đợt đăng dừng vì "trình duyệt chưa sẵn sàng".
            lan_bat += 1
            await asyncio.sleep(1.5)
            try:
                tien_trinh = bat()
            except OSError as e:
                return {"ok": False, "loi": "Không mở được trình duyệt: %s" % e}
    if tien_trinh.poll() is not None:
        return {"ok": False, "loi": "Cửa sổ Chrome của trình duyệt \"%s\" đang mở sẵn theo cách TISA không điều khiển được. Anh đóng hết các cửa sổ Chrome đó (hoặc khởi động lại máy) rồi chạy lại." % _ten_hs(hoso)}
    return {"ok": False, "loi": "Trình duyệt chưa sẵn sàng. Máy có màn hình không? Thử bấm Mở trình duyệt lại."}


_TRANG_NHANH = [("Facebook", "https://www.facebook.com/"), ("Meta Business Suite", "https://business.facebook.com/"), ("Quảng cáo Facebook", "https://adsmanager.facebook.com/"),
                ("Google", "https://www.google.com/"), ("YouTube", "https://studio.youtube.com/"), ("TikTok", "https://www.tiktok.com/"), ("Zalo OA", "https://oa.zalo.me/"), ("Canva", "https://www.canva.com/")]


async def _trang_chu(hs: str = "") -> None:
    """Trình duyệt mới mở chỉ có trang trắng nên trông như đứng yên. Vẽ trang chủ riêng: tên trình duyệt, các trang đã đăng nhập, lối vào nhanh."""
    import html as _h
    if _ngoai(hs):
        return
    try:
        await asyncio.sleep(1.2)
        ds = await asyncio.to_thread(_trang_dang_co, hs)
        if not ds or ds[0].get("url") not in ("about:blank", "chrome://new-tab-page/", "chrome://newtab/"):
            return
        dn = await trang_da_dang_nhap(hs)
        ten = _h.escape(_ten_hs(hs))
        co = [x for x in dn if x.get("phien")][:30]
        chips = "".join('<a href="https://%s/">%s</a>' % (_h.escape(x["mien"]), _h.escape(x["mien"])) for x in co) or "<p class='m'>Chưa thấy trang nào đã đăng nhập. Mở trang bên dưới và đăng nhập.</p>"
        nhanh = "".join('<a class="n" href="%s">%s</a>' % (u, _h.escape(t)) for t, u in _TRANG_NHANH)
        trang = ("<!doctype html><meta charset=utf-8><title>TISA · %s</title><style>body{font:16px system-ui,sans-serif;margin:0;padding:44px 6vw;background:#f4f6fc;color:#1b2350}"
                 "@media(prefers-color-scheme:dark){body{background:#101636;color:#e6eaff}a{background:#1c2552!important;color:#e6eaff!important}}h1{margin:0 0 6px;font-size:30px}.m{color:#6b7599}"
                 "div{display:flex;flex-wrap:wrap;gap:10px;margin:12px 0 28px}a{padding:10px 16px;border-radius:999px;background:#fff;color:#1b2350;text-decoration:none;font-weight:600;border:1px solid #d6dcf0}"
                 "a.n{background:#ff6b35;border-color:#ff6b35;color:#fff!important}h2{font-size:14px;letter-spacing:.06em;text-transform:uppercase;color:#6b7599;margin:26px 0 0}</style>"
                 "<h1>Trình duyệt: %s</h1><p class='m'>Cửa sổ này do TISA BOT điều khiển. Anh đăng nhập tại đây, AI dùng lại phiên đăng nhập.</p>"
                 "<h2>Đã đăng nhập</h2><div>%s</div><h2>Mở nhanh</h2><div>%s</div>") % (ten, ten, chips, nhanh)
        url = "data:text/html;charset=utf-8;base64," + base64.b64encode(trang.encode("utf-8")).decode()
        async with _Phien(ds[0]["webSocketDebuggerUrl"]) as p:
            await p.gui("Page.navigate", {"url": url}, timeout=10)
    except Exception:  # noqa: BLE001 - trang chủ chỉ để dễ nhìn, lỗi thì bỏ qua
        pass


def _pid_cong(cong: int) -> int:
    """Mã tiến trình của đúng cửa sổ trình duyệt đang giữ cổng điều khiển này (máy có thể đang mở thêm Chrome cá nhân)."""
    try:
        if os.name == "nt":
            r = subprocess.run(["powershell", "-NoProfile", "-Command", "(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match 'remote-debugging-port=%d ' -and $_.CommandLine -notmatch '--type=' } | Select-Object -First 1).ProcessId" % cong],
                               capture_output=True, text=True, timeout=8)
        else:
            r = subprocess.run(["pgrep", "-f", "remote-debugging-port=%d " % cong], capture_output=True, text=True, timeout=5)
        for x in (r.stdout or "").split():
            if x.strip().isdigit():
                return int(x.strip())
    except Exception:  # noqa: BLE001
        pass
    return 0


def _kich_hoat(pid: int) -> None:
    """Đưa cửa sổ của tiến trình này lên trước. Không dùng tên ứng dụng vì có thể kích hoạt nhầm Chrome cá nhân của anh."""
    try:
        if sys.platform == "darwin":
            import ctypes.util
            objc = ctypes.cdll.LoadLibrary(ctypes.util.find_library("objc"))
            ctypes.cdll.LoadLibrary("/System/Library/Frameworks/AppKit.framework/AppKit")
            objc.objc_getClass.restype = ctypes.c_void_p
            objc.objc_getClass.argtypes = [ctypes.c_char_p]
            objc.sel_registerName.restype = ctypes.c_void_p
            objc.sel_registerName.argtypes = [ctypes.c_char_p]
            msg = objc.objc_msgSend
            msg.restype, msg.argtypes = ctypes.c_void_p, [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int]
            app = msg(objc.objc_getClass(b"NSRunningApplication"), objc.sel_registerName(b"runningApplicationWithProcessIdentifier:"), pid)
            if app:
                msg.restype, msg.argtypes = ctypes.c_bool, [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong]
                msg(app, objc.sel_registerName(b"activateWithOptions:"), 3)      # bỏ qua ứng dụng khác | mọi cửa sổ
        elif os.name == "nt":
            subprocess.run(["powershell", "-NoProfile", "-Command", "(New-Object -ComObject WScript.Shell).AppActivate(%d)" % pid], capture_output=True, timeout=8)
    except Exception:  # noqa: BLE001
        pass


async def len_truoc() -> None:
    """Đưa cửa sổ trình duyệt TISA lên trước (chỉ có MỘT trình duyệt dùng chung, anh đăng nhập mọi tài khoản vào đây)."""
    try:
        ds = await asyncio.to_thread(_trang_dang_co)
        if _ngoai():
            tab = _lay_tab()
            ds = [t for t in ds if t["id"] == tab]       # Chrome của anh: chỉ đưa lên tab AI đang dùng, không lật tab khác
        if ds:
            async with _Phien(ds[0]["webSocketDebuggerUrl"]) as p:
                await p.gui("Page.bringToFront", timeout=5)
    except Exception:  # noqa: BLE001
        pass
    if not HEADLESS and not _ngoai() and not _CHE_DO_MO.get(_hs()):
        pid = await asyncio.to_thread(_pid_cong, _cong())
        if pid:
            await asyncio.to_thread(_kich_hoat, pid)


def _trang_dang_co(hs: str = "") -> list:
    if _ngoai(hs):
        return _kn(hs).ds_trang()
    try:
        return [t for t in _http_json("/json/list", cong=_cong(hs)) if t.get("type") == "page" and not str(t.get("url", "")).startswith(("devtools://", "chrome-extension://"))]
    except Exception:  # noqa: BLE001
        return []


async def _ws_url_trinh_duyet() -> str:
    if _ngoai():
        return "ngoai:%s:" % _ngoai()
    return (await asyncio.to_thread(_http_json, "/json/version")).get("webSocketDebuggerUrl", "")


class _Phien:
    """Một kết nối DevTools tới MỘT trang (hoặc tới trình duyệt khi ws là cấp trình duyệt)."""

    def __new__(cls, ws_url: str = ""):
        if str(ws_url).startswith("ngoai:"):      # (V3.02) Chrome anh đang mở TISA BOT: đi qua một kết nối chung (tisa_browser_ngoai)
            import tisa_browser_ngoai as N
            return N.PhienNgoai(ws_url)
        return super().__new__(cls)

    def __init__(self, ws_url: str):
        self.url = ws_url
        self.ws = None
        self.id = 0
        self.cho: dict = {}
        self.tac_vu = None
        self._ham_sk = None

    def nghe_su_kien(self, ham) -> None:
        """(22/12/2026) Nhận sự kiện của tab này (vd hộp "Rời khỏi trang?") trong lúc phiên còn mở."""
        self._ham_sk = ham

    async def __aenter__(self):
        import websockets
        self.ws = await websockets.connect(self.url, max_size=60 * 2 ** 20, ping_interval=None, open_timeout=8)
        self.tac_vu = asyncio.create_task(self._nghe())
        if "/devtools/page/" in str(self.url):
            await _bat_tieu_diem(self)
        return self

    async def __aexit__(self, *a):
        try:
            if self.tac_vu:
                self.tac_vu.cancel()
            if self.ws:
                await self.ws.close()
        except Exception:  # noqa: BLE001
            pass

    async def _nghe(self):
        try:
            async for m in self.ws:
                d = json.loads(m)
                if "id" not in d:
                    if self._ham_sk:
                        try:
                            self._ham_sk(d.get("method", ""), d.get("params") or {})
                        except Exception:  # noqa: BLE001
                            pass
                    continue
                f = self.cho.pop(d.get("id"), None)
                if f and not f.done():
                    f.set_result(d)
        except Exception:  # noqa: BLE001
            for f in self.cho.values():
                if not f.done():
                    f.set_exception(RuntimeError("mất kết nối trình duyệt"))

    async def gui(self, method: str, params: dict | None = None, timeout: float = 20.0):
        self.id += 1
        i = self.id
        f = asyncio.get_running_loop().create_future()
        self.cho[i] = f
        await self.ws.send(json.dumps({"id": i, "method": method, "params": params or {}}))
        try:
            d = await asyncio.wait_for(f, timeout)
        except asyncio.TimeoutError:
            self.cho.pop(i, None)
            if method.startswith("Runtime."):      # hộp thoại alert chặn trang: đóng rồi báo
                try:
                    await asyncio.wait_for(self._gui_nhanh("Page.handleJavaScriptDialog", {"accept": True}), 2)
                except Exception:  # noqa: BLE001
                    pass
            raise RuntimeError("trình duyệt không trả lời (%s)" % method)
        if "error" in d:
            raise RuntimeError(str(d["error"].get("message") or d["error"])[:200])
        return d.get("result") or {}

    async def _gui_nhanh(self, method, params):
        self.id += 1
        await self.ws.send(json.dumps({"id": self.id, "method": method, "params": params}))

    async def js(self, bieu_thuc: str, tham_chieu: bool = False, timeout: float = 20.0):
        r = await self.gui("Runtime.evaluate", {"expression": bieu_thuc, "returnByValue": not tham_chieu, "awaitPromise": True, "userGesture": True}, timeout)
        if r.get("exceptionDetails"):
            raise RuntimeError("lỗi trang: " + str((r["exceptionDetails"].get("exception") or {}).get("description") or r["exceptionDetails"].get("text"))[:200])
        return r["result"] if tham_chieu else (r.get("result") or {}).get("value")


class TabKet(RuntimeError):
    """Tab đứng hẳn: Chrome không nhận lệnh nào của tab này nữa (thường vì hộp "Rời khỏi trang?" đang chặn). Chỉ còn cách bỏ tab, mở tab mới."""


async def _canh_roi_trang(p) -> list:
    """(22/12/2026, chủ báo đợt đăng nhóm lỗi hàng loạt "trình duyệt không trả lời (Page.navigate)") Trang đang có bài soạn dở thì Chrome hỏi "Rời khỏi trang?".
    Hộp đó chặn CẢ tab: lệnh chuyển trang và mọi lệnh sau đều treo, nhóm sau lỗi theo nhóm trước. Phải bật nghe TRƯỚC khi chuyển trang mới đóng được hộp
    (hộp đã hiện rồi mới nối vào thì Chrome trả "No dialog is showing"). Gọi hàm này ngay trước lệnh chuyển, tải lại trang; hiệu lực tới khi đóng phiên p.
    Trả danh sách loại hộp đã gặp. Tab đã đứng từ trước: ném TabKet."""
    gap: list = []
    viec: set = set()

    async def dong(kieu: str):
        try:       # rời trang, thông báo: đồng ý. Hộp hỏi có / không và hộp đòi gõ chữ: bấm Huỷ, không đồng ý thay anh.
            await p.gui("Page.handleJavaScriptDialog", {"accept": kieu in ("beforeunload", "alert")}, timeout=5)
        except Exception:  # noqa: BLE001
            pass

    def nghe(me, pr):
        if me == "Page.javascriptDialogOpening":
            gap.append(str(pr.get("type") or ""))
            t = asyncio.get_running_loop().create_task(dong(gap[-1]))
            viec.add(t)
            t.add_done_callback(viec.discard)

    p.nghe_su_kien(nghe)
    try:
        await p.gui("Page.enable", {}, timeout=10)
    except RuntimeError as e:
        if "không trả lời" in str(e):
            raise TabKet("tab đang đứng, không nhận lệnh")
        raise
    return gap


async def _di_toi(p, url: str, toi_da: float = 30.0) -> str:
    """Chuyển trang trong tab của phiên p, tự đồng ý hộp "Rời khỏi trang?". Trả lỗi mạng của Chrome (vd net::ERR_INTERNET_DISCONNECTED), rỗng = ổn.
    Tab không trả lời: ném TabKet để nơi gọi bỏ tab, mở tab mới."""
    await _canh_roi_trang(p)
    try:
        r = await p.gui("Page.navigate", {"url": url}, timeout=toi_da)
    except RuntimeError as e:
        if "không trả lời" in str(e):
            raise TabKet("trình duyệt không trả lời (Page.navigate)")
        raise
    loi = str(r.get("errorText") or "")
    return "" if loi == "net::ERR_ABORTED" else loi


async def _bo_tab_ket(tid: str) -> bool:
    """Đóng tab đã đứng, CHỈ khi tab do TISA BOT mở (Chrome của anh: không bao giờ đóng tab anh tự mở). Gọi sau khi đã có tab mới để không đóng tab cuối."""
    if not tid:
        return False
    if _ngoai() and not (chu_cua_tab(tid) or tid in (_tt.get("tab_ho_so") or {})):
        return False
    try:
        async with _Phien(await _ws_url_trinh_duyet()) as b:
            await b.gui("Target.closeTarget", {"targetId": tid}, timeout=8)
    except Exception:  # noqa: BLE001
        return False
    _ghi_nk({"op": "bo_tab_ket", "ket_qua": "ok", "mo_ta": "Tab bị đứng, TISA BOT đóng và làm tiếp ở tab mới"})
    return True


async def _di_toi_tab(t: dict, url: str) -> None:
    """Chuyển tab t sang url. Tab đứng thì mở tab mới (thành tab đang làm) rồi bỏ tab đứng."""
    try:
        async with _Phien(t["webSocketDebuggerUrl"]) as p:
            await _di_toi(p, url)
            await _doi_tai(p)
    except TabKet:
        await _tab_moi(url)
        await asyncio.sleep(2.0)
        await _bo_tab_ket(t["id"])


async def _trang_hien_tai() -> dict:
    ds = await asyncio.to_thread(_trang_dang_co)
    if not ds:
        raise RuntimeError("Trình duyệt chưa có trang nào. Gọi tisa_browser_look op=open với url.")
    tab = _lay_tab()
    for t in ds:
        if t.get("id") == tab:
            sai = _tab_sai_ho_so(tab)
            if sai:
                raise RuntimeError(sai)
            return t
    if chat_hien_tai():
        raise RuntimeError("Ô chat này chưa có tab trình duyệt riêng (mỗi ô chat làm trên tab của riêng nó). Gọi tisa_browser_look op=open url=... để mở tab "
                           "cho ô chat này, hoặc op=tabs rồi switch_tab sang tab của ô chat này.")
    if _ngoai():
        raise RuntimeError("Đang dùng %s, chưa chọn tab nào để làm. Gọi op=tabs rồi op=switch_tab tab=<mã>, hoặc op=open url=... (mở tab mới). "
                           "Không tự đụng vào tab anh đang dùng." % _ten_hs())
    return ds[0]


def _tab_sai_ho_so(tab: str) -> str:
    """Anh đã chọn hồ sơ Chrome mà tab đang làm KHÔNG phải tab TISA mở trong hồ sơ đó thì chặn (V3.20, chủ báo 18/11/2026: chọn hồ sơ xong AI vẫn làm ở Chrome khác).
    Chrome không cho biết tab thuộc hồ sơ nào, nên chỉ tin tab do chính TISA BOT mở bằng --profile-directory. Rỗng = được làm."""
    try:
        import tisa_chong_chen as CC
        g = CC.doc_da_chon()
    except Exception:  # noqa: BLE001
        return ""
    if not g or not _ngoai():
        return ""
    with _khoa:
        ok = (_tt.get("tab_ho_so") or {}).get(tab) == g.get("thu_muc")
        xn = tab in (_tt.get("tab_xac_nhan") or set())
    if ok or (xn and not g.get("rieng")):     # thẻ hồ sơ Chrome riêng: chỉ tin tab TISA mở trong đúng hồ sơ đó
        return ""
    return ("SAI_HO_SO: Anh đã chọn Chrome hồ sơ \"%s\" nhưng tab em đang làm không phải tab TISA BOT mở trong hồ sơ đó (Chrome không cho biết tab thuộc hồ sơ nào, có thể là tab của hồ sơ khác). "
            "Em DỪNG, không thao tác. Gọi op=mo_chrome (bỏ trống ho_so) hoặc op=open url=... để mở tab mới trong ĐÚNG hồ sơ rồi làm tiếp ở tab đó." % (g.get("ten") or g.get("thu_muc")))


async def ap_dung_ho_so_chrome(url: str = "about:blank") -> dict:
    """Anh vừa chọn hồ sơ Chrome (bấm ở hộp chọn, hoặc AI gọi mo_chrome): LÀM NGAY, không chỉ ghi nhớ. Chọn trình duyệt "Chrome của anh" thay vì trình duyệt riêng của TISA,
    bỏ tab đang làm (có thể ở hồ sơ khác), mở một tab trong ĐÚNG hồ sơ và chọn tab đó. Trả {"ok", "tab", "tin"}."""
    import tisa_chong_chen as CC
    g = CC.doc_da_chon()
    if not g:
        return {"ok": False, "tin": "Chưa chọn hồ sơ Chrome."}
    x = tao_ho_so_ngoai("chrome")
    if not x.get("ok"):
        return {"ok": False, "tin": "Không chọn được Chrome của anh làm trình duyệt đang dùng."}
    chon_ho_so(x["id"])                       # đồng thời bỏ tab đang làm
    _HS.set(x["id"])
    with _khoa:
        _tt["tab_ho_so"] = {}
        _tt["tab_xac_nhan"] = set()
    k = _kn()
    tid = await _tab_moi_ho_so_chrome(url) if await k.noi() else None
    if not tid:
        kq = await asyncio.to_thread(CC.mo_chrome, g["thu_muc"], "" if url == "about:blank" else url, True, False)
        _ghi_nk({"op": "mo_chrome", "ket_qua": "đã mở" if str(kq).startswith("Đã mở") else "lỗi", "mo_ta": "Mở Chrome hồ sơ %s" % (g.get("ten") or g["thu_muc"])})
        if not str(kq).startswith("Đã mở"):
            return {"ok": False, "tin": kq}
        for _ in range(16):
            if await k.noi():
                break
            await asyncio.sleep(0.5)
        if not await k.noi():
            import tisa_browser_ngoai as N
            return {"ok": False, "tin": "Đã mở Chrome hồ sơ %s nhưng chưa điều khiển được: %s" % (g.get("ten") or g["thu_muc"], N.loi_de_hieu(k))}
        return {"ok": True, "tab": "", "tin": "Đã mở Chrome hồ sơ %s. Mở trang bằng op=open url=... (tab mới trong đúng hồ sơ)." % (g.get("ten") or g["thu_muc"])}
    return {"ok": True, "tab": tid, "tin": "Đã mở tab mới trong Chrome hồ sơ %s và chọn làm tab đang làm." % (g.get("ten") or g["thu_muc"])}


async def _tab_moi_ho_so_chrome(url: str):
    """Chrome anh đang dùng có nhiều hồ sơ: Target.createTarget không chọn được hồ sơ nên tab có thể rơi vào hồ sơ khác. Khi anh đã chọn hồ sơ Chrome,
    mở bằng `chrome --profile-directory=<hồ sơ đã chọn> <url>` (Chrome đang chạy tự nhận) rồi bắt đúng tab mới. Trả mã tab hoặc None (dùng đường cũ)."""
    try:
        import tisa_chong_chen as CC
    except Exception:  # noqa: BLE001
        return None
    g = CC.doc_da_chon()
    if not g or not _ngoai() or not (re.match(r"^https?://", url or "") or url == "about:blank"):
        return None
    truoc = {t["id"] for t in await asyncio.to_thread(_trang_dang_co)}
    kq = await asyncio.to_thread(CC.mo_chrome, "", url, True, False)
    if not kq.startswith("Đã mở"):
        return None
    host = urllib.parse.urlparse(url).netloc
    for _ in range(24):
        await asyncio.sleep(0.5)
        moi = [t for t in await asyncio.to_thread(_trang_dang_co) if t["id"] not in truoc and not la_bang_tisa(t.get("url")) and (host in str(t.get("url", "")) or str(t.get("url", "")).startswith("chrome://newtab"))]
        if moi:
            _dat_tab(moi[0]["id"])
            with _khoa:
                _tt.setdefault("tab_ho_so", {})[moi[0]["id"]] = g.get("thu_muc")       # tab này CHẮC CHẮN thuộc hồ sơ đã chọn
            return moi[0]["id"]
    # V4.04: Chrome đã mở tab thật mà chưa khớp địa chỉ (trang chuyển hướng, đang tải): nhận bất kỳ tab mới nào, đừng mở thêm tab thứ hai.
    moi = [t for t in await asyncio.to_thread(_trang_dang_co) if t["id"] not in truoc and not la_bang_tisa(t.get("url"))]
    if moi:
        _dat_tab(moi[-1]["id"])
        with _khoa:
            _tt.setdefault("tab_ho_so", {})[moi[-1]["id"]] = g.get("thu_muc")
        return moi[-1]["id"]
    return ""   # đã mở bằng Chrome nhưng chưa thấy tab: KHÔNG được mở tab khác (trước đây sinh 2 tab mỗi lần)


_TRANG_CHU_B64 = "PCFkb2N0eXBlIGh0bWw+PG1ldGEgY2hhcnNldD11dGYtOD48dGl0bGU+VElT"     # đầu base64 của trang chủ TISA (_trang_chu) vẽ lên tab trống


def _la_tab_trang(t: dict) -> bool:
    """Tab trống: about:blank, Tab mới của Chrome/Edge, hoặc trang chủ TISA vẽ lên tab trống."""
    u = str(t.get("url") or "")
    return (u in ("", "about:blank") or u.startswith(("chrome://newtab", "chrome://new-tab-page", "edge://newtab", "brave://newtab"))
            or u.startswith("data:text/html;charset=utf-8;base64," + _TRANG_CHU_B64))


def _tab_dang_giu() -> set:
    """Tab không được lấy hay đóng: tab đang làm của ô chat có người xem trong 10 phút, tab đang chiếu trên khung Trình duyệt."""
    giu = set()
    with _khoa:
        for c, v in _tab_chat.items():
            if v.get("tab") and dang_xem(c, 600):
                giu.add(v["tab"])
        if _tt.get("tab"):
            giu.add(_tt["tab"])
    K = sys.modules.get("tisa_khung_trinh_duyet")
    if K is not None:
        try:
            giu |= {k for k, v in getattr(K, "_CHU_CO", {}).items() if v is not None}
            giu |= {v[0] for v in getattr(K, "_VUA_MO", {}).values() if v and v[0]}
        except Exception:  # noqa: BLE001
            pass
    return giu


def _tab_trang_ranh(ds: list, c: str) -> list:
    """(V4.29) Tab trống dùng lại được cho ô chat c, thay vì mở thêm tab trắng mới (lỗi mọc nhiều tab trắng 10/12/2026).
    Chrome của anh: chỉ dùng lại tab trống DO TISA BOT mở (không đụng tab trống anh tự mở), và đúng hồ sơ Chrome đã chọn."""
    ngoai = bool(_ngoai())
    ghim = ""
    if ngoai:
        try:
            import tisa_chong_chen as CC
            ghim = (CC.doc_da_chon() or {}).get("thu_muc", "")
        except Exception:  # noqa: BLE001
            ghim = ""
    giu = _tab_dang_giu()
    hien = _lay_tab(c) if c else ""
    out = []
    for t in ds:
        if not _la_tab_trang(t) or not t.get("webSocketDebuggerUrl"):
            continue
        chu = chu_cua_tab(t["id"])
        if ngoai and not chu:
            continue
        if ngoai and ghim and (_tt.get("tab_ho_so") or {}).get(t["id"]) != ghim:      # không chắc thuộc hồ sơ đã chọn: dùng lại sẽ vướng SAI_HO_SO
            continue
        if t["id"] in giu and t["id"] != hien:
            continue
        out.append(t)
    out.sort(key=lambda t: 0 if chu_cua_tab(t["id"]) == c else 1)       # ưu tiên tab trống của chính ô chat này
    return out


def _nhan_tab(tid: str, c: str) -> None:
    """Chuyển tab sang ô chat c (bỏ khỏi danh sách tab của ô chat cũ)."""
    with _khoa:
        for k, v in _tab_chat.items():
            if k != c and tid in (v.get("tabs") or []):
                v["tabs"] = [x for x in v["tabs"] if x != tid]
                if v.get("tab") == tid:
                    v["tab"] = ""
    _dat_tab(tid, c)


async def don_tab_trang(hs: str = "", giu_lai: int = 1) -> int:
    """(V4.29) Đóng tab trống thừa (do TISA BOT mở rồi bỏ đó), chỉ giữ lại `giu_lai` tab trống dự phòng.
    Chrome của anh: chỉ đóng tab trống TISA BOT mở. Không đóng tab đang làm của ô chat có người xem, không đóng tab duy nhất của cửa sổ."""
    try:
        ds = await asyncio.to_thread(_trang_dang_co, hs)
    except Exception:  # noqa: BLE001
        return 0
    ngoai = bool(_ngoai(hs))
    giu = _tab_dang_giu()
    trang = [t for t in ds if _la_tab_trang(t) and t["id"] not in giu and (not ngoai or chu_cua_tab(t["id"]))]
    if len(trang) <= giu_lai:
        return 0
    bo = trang[giu_lai:] if len(ds) > len(trang) else trang[max(giu_lai, 1):]
    if not bo:
        return 0
    da = 0
    try:
        async with _Phien(await _ws_url_trinh_duyet()) as b:
            for t in bo:
                try:
                    await b.gui("Target.closeTarget", {"targetId": t["id"]}, timeout=6)
                    da += 1
                except Exception:  # noqa: BLE001
                    pass
    except Exception:  # noqa: BLE001
        return da
    if da:
        dong = {t["id"] for t in bo}
        with _khoa:
            for v in _tab_chat.values():
                if any(x in dong for x in v.get("tabs") or []):
                    v["tabs"] = [x for x in v["tabs"] if x not in dong]
                    if v.get("tab") in dong:
                        v["tab"] = ""
        _luu_tab_chat()
        _ghi_nk({"op": "don_tab_trang", "ket_qua": "đã đóng %d" % da, "mo_ta": "Đóng tab trắng thừa"})
    return da


def _don_nen(hs: str = "") -> None:
    try:
        asyncio.get_running_loop().create_task(_an_loi(don_tab_trang(hs)))
    except RuntimeError:
        pass


async def _an_loi(co) -> None:
    try:
        await co
    except Exception:  # noqa: BLE001
        pass


async def _tab_moi(url: str) -> str:
    c = chat_hien_tai()
    try:
        ranh = _tab_trang_ranh(await asyncio.to_thread(_trang_dang_co), c)
    except Exception:  # noqa: BLE001
        ranh = []
    if ranh:
        t = ranh[0]
        try:
            if url and url != "about:blank":
                async with _Phien(t["webSocketDebuggerUrl"]) as p:
                    await p.gui("Page.navigate", {"url": url}, timeout=10)
            _nhan_tab(t["id"], c)
            _don_nen()
            return t["id"]
        except Exception:  # noqa: BLE001
            pass          # tab trống đó hỏng: mở tab mới như cũ
    ma_ghim = await _tab_moi_ho_so_chrome(url)
    if ma_ghim:
        return ma_ghim
    if ma_ghim == "":
        raise RuntimeError("Đã mở tab trong Chrome nhưng TISA BOT chưa nhận ra tab đó. Đợi vài giây rồi thử lại, không cần mở thêm tab.")
    co_trang = bool(await asyncio.to_thread(_trang_dang_co))
    async with _Phien(await _ws_url_trinh_duyet()) as b:
        r = await b.gui("Target.createTarget", {"url": url, "newWindow": not co_trang, **({"background": True} if co_trang else {})})     # anh đã đóng hết cửa sổ (Chrome vẫn chạy nền): mở lại cửa sổ mới
    _dat_tab(r.get("targetId", ""))
    _don_nen()
    return r.get("targetId", "")


# ---------------------------------------------------------------- mắt: nhìn trang
_JS_NHIN = r"""(() => { TEN_JS
  const q = 'a[href],button,input,select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=radio],[role=switch],[role=option],[role=combobox],[contenteditable=""],[contenteditable=true],[onclick],[tabindex]:not([tabindex="-1"]),code,pre,kbd,samp,input[readonly],textarea[readonly]';
  const hien = e => { const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false; const s = getComputedStyle(e);
    if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0) return false; return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const marks = [], out = [];
  for (const e of document.querySelectorAll(q)) {
    if (!hien(e)) continue; const r = e.getBoundingClientRect(); marks.push(e);
    let host = '', path = ''; if (e.href) { try { const u = new URL(e.href, location.href); host = u.host; path = u.pathname.slice(0, 40); } catch (x) {} }
    out.push({i: marks.length, tag: e.tagName.toLowerCase(), role: e.getAttribute('role') || '', type: e.type || '', name: ten(e), host, path,
      value: giaO(e), ...them(e), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2),
      off: __o.tat(e), on: __o.chon(e) === true});
    if (out.length >= 110) break;
  }
  window.__tisa = {marks};
  const rac = CAPTCHA_JS || /xác minh bạn là người|verify you are human|i'm not a robot|tôi không phải người máy/i.test(document.body ? document.body.innerText.slice(0, 4000) : '');
  return {url: location.href, title: document.title, captcha: !!rac,
    text: (document.body ? document.body.innerText : '').replace(/\n{3,}/g, '\n\n').slice(0, 3200),
    scroll: {y: Math.round(scrollY), h: document.documentElement.scrollHeight, vh: innerHeight}, els: out};
})()""".replace("CAPTCHA_JS", _CAPTCHA_JS).replace("TEN_JS", BM.JS_TEN)

_JS_TIM = r"""((q, vai, toi_da) => { TEN_JS
  const sel = 'a[href],button,input,select,textarea,summary,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=radio],[role=switch],[role=option],[role=combobox],[contenteditable=""],[contenteditable=true],[onclick],[tabindex]:not([tabindex="-1"])';
  const bo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/\s+/g, ' ').trim();
  const can = bo(q), vt = bo(vai);
  const thay = e => { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') return false; const r = e.getBoundingClientRect(); return r.width >= 3 && r.height >= 3; };
  const marks = [], out = [];
  for (const e of document.querySelectorAll(sel)) {
    if (!thay(e)) continue;
    const n = ten(e); if (!n || !(bo(n).includes(can) || bo(tenCu(e)).includes(can) || (__o.laO(e) && bo(__o.goiY(e)).includes(can)))) continue;
    const loai = e.getAttribute('role') || e.tagName.toLowerCase();
    if (vt && !bo(loai + ' ' + (e.type || '')).includes(vt)) continue;
    const r = e.getBoundingClientRect(); marks.push(e);
    let host = ''; if (e.href) { try { host = new URL(e.href, location.href).host; } catch (x) {} }
    out.push({i: marks.length, tag: e.tagName.toLowerCase(), role: e.getAttribute('role') || '', type: e.type || '', name: n, host,
      value: giaO(e), ...them(e), off: __o.tat(e), on: __o.chon(e) === true,
      ngoai: !(r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth)});
    if (out.length >= toi_da) break;
  }
  if (marks.length) window.__tisa = {marks};
  return {url: location.href, title: document.title, els: out};
})""".replace("TEN_JS", BM.JS_TEN)

# (V4.60) Mạng xã hội: chăm kênh như một nhân sự. Gửi bình luận, tin nhắn, đăng bài phải giãn cách như người; nền tảng báo hạn chế thì DỪNG ngay.
_MXH = re.compile(r"(^|\.)(facebook\.com|messenger\.com|instagram\.com|threads\.net|threads\.com|tiktok\.com|youtube\.com|zalo\.me|chat\.zalo\.me|x\.com|twitter\.com)$", re.I)
_NUT_GUI_MXH = re.compile(r"^\s*(đăng|đăng bài|đăng ngay|gửi|gửi ngay|trả lời|phản hồi|post|send|reply|publish|share now|chia sẻ ngay|bình luận)\s*$", re.I)
_GIAN_CACH_MXH = (8.0, 18.0)       # giây tối thiểu giữa 2 lần gửi trên cùng một mạng xã hội (ngẫu nhiên trong khoảng)
_lan_gui_mxh: dict = {}             # host gọn -> lúc gửi gần nhất
# (V4.73) Trần số lần gửi trên MỖI mạng xã hội cho việc chăm kênh (cộng sự Chăm Sóc YouTube, TikTok, Trực Live Facebook): giãn cách thôi chưa đủ,
# gửi đều tay suốt nhiều giờ vẫn bị nền tảng coi là máy. Không áp cho việc của menu Hội nhóm (nó có lịch và giới hạn riêng).
try:
    _TRAN_GIO_MXH = max(1, int(os.getenv("TISA_MXH_TRAN_GIO") or 60))
    _TRAN_NGAY_MXH = max(1, int(os.getenv("TISA_MXH_TRAN_NGAY") or 300))
except ValueError:
    _TRAN_GIO_MXH, _TRAN_NGAY_MXH = 60, 300
TEP_DEM_MXH = DIR / "mxh-dem-gui.json"
DIR_LIVE = DIR / "truc-live"          # (V4.73) sổ ca trực live: mỗi buổi live một tệp .json, tổng kết ra .md cạnh nó
# (V4.73) op=gui_live đã xin duyệt MỘT lần cho cả câu (thẻ duyệt hiện đúng câu sẽ gửi); bước gõ và nhấn Enter bên trong không xin lại.
_BO_QUA_DUYET = contextvars.ContextVar("tisa_bo_qua_duyet_live", default=False)
_JS_HAN_CHE = r"""(() => { const bo = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const thay = e => { if (!e.getClientRects().length) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const ds = ['tạm thời bị chặn', 'you\'re temporarily blocked', 'you are temporarily blocked', 'hành động này bị hạn chế', 'this action is restricted', 'we limit how often',
    'chúng tôi giới hạn tần suất', 'tài khoản của bạn đã bị hạn chế', 'your account has been restricted', 'bị hạn chế', 'restricted', 'xác nhận danh tính', 'confirm your identity',
    'đi ngược lại tiêu chuẩn cộng đồng', 'goes against our community standards', 'có vẻ như bạn đã lạm dụng', 'it looks like you were misusing', 'bạn đang bình luận quá nhanh',
    'commenting too fast', 'bạn đang gửi quá nhanh', 'sending too fast', 'quá nhiều yêu cầu', 'too many requests', 'thử lại sau', 'try again later', 'không thể đăng bình luận',
    'couldn\'t post comment', 'unable to post', 'không gửi được', 'failed to send', 'đã xảy ra lỗi', 'something went wrong'].map(bo);
  for (const e of document.querySelectorAll('[role=dialog],[role=alertdialog],[role=alert],[role=status],[aria-live],[class*=toast i],[class*=snackbar i],[data-e2e*=toast],[data-e2e*=error]')) {
    if (!thay(e)) continue;
    const chu = (e.innerText || '').replace(/\s+/g, ' ').trim();
    if (chu && chu.length < 600 && ds.some(x => bo(chu).includes(x))) return chu.slice(0, 220);
  }
  return ''; })()"""


def _host_mxh(host: str) -> str:
    """Tên gọn của mạng xã hội (facebook.com, tiktok.com...) nếu host là mạng xã hội; rỗng nếu không."""
    h = str(host or "").lower().split(":")[0]
    m = _MXH.search(h)
    return m.group(2).lower() if m else ""


def _dem_gui_mxh() -> dict:
    """Sổ đếm lần gửi trên mạng xã hội trong 24 giờ qua: {host gọn: [lúc gửi, ...]}."""
    try:
        d = json.loads(TEP_DEM_MXH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        d = {}
    moc = time.time() - 86400
    return {k: [t for t in v if isinstance(t, (int, float)) and t > moc] for k, v in (d if isinstance(d, dict) else {}).items()}


def _vuot_tran_mxh(host: str) -> str:
    """Đã gửi đủ trần giờ/ngày trên mạng xã hội này thì trả câu dặn AI dừng (chưa bấm gì); chưa thì rỗng. Việc của menu Hội nhóm không tính."""
    g = _host_mxh(host)
    if not g or _HS_RIENG.get():
        return ""
    ds = _dem_gui_mxh().get(g, [])
    bay_gio = time.time()
    gio = [t for t in ds if bay_gio - t < 3600]
    if len(gio) >= _TRAN_GIO_MXH:
        cho = max(1, int((min(gio) + 3600 - bay_gio) / 60) + 1)
        ly_do = "đã gửi %d lần trên %s trong 1 giờ qua (trần %d lần mỗi giờ)" % (len(gio), g, _TRAN_GIO_MXH)
    elif len(ds) >= _TRAN_NGAY_MXH:
        cho = max(1, int((min(ds) + 86400 - bay_gio) / 60) + 1)
        ly_do = "đã gửi %d lần trên %s trong 24 giờ qua (trần %d lần mỗi ngày)" % (len(ds), g, _TRAN_NGAY_MXH)
    else:
        return ""
    _ghi_nk({"op": "tran_gui", "ket_qua": "dừng", "mo_ta": ly_do, "host": host})
    return ("TRAN_GUI_MXH: Em CHƯA bấm gửi. Lý do: %s. Gửi nhiều hơn dễ bị %s coi là máy và khóa tính năng. Dừng gửi trên %s khoảng %d phút; "
            "trong lúc đó gom các câu đã soạn vào danh sách chờ (kèm link bình luận hoặc tên khách) để anh xem hoặc tự dán, rồi báo anh. "
            "Không đổi cách để vượt trần (không đổi tài khoản, không dùng nút khác)." % (ly_do, g, g, cho))


def _ghi_gui_mxh(host: str) -> None:
    g = _host_mxh(host)
    if not g or _HS_RIENG.get():
        return
    try:
        d = _dem_gui_mxh()
        d.setdefault(g, []).append(time.time())
        DIR.mkdir(parents=True, exist_ok=True)
        TEP_DEM_MXH.write_text(json.dumps(d), encoding="utf-8")
    except OSError:
        pass


async def _gian_cach_gui_mxh(host: str) -> None:
    """Trước khi bấm gửi/đăng trên mạng xã hội: chờ cho đủ khoảng cách với lần gửi trước (gửi dồn dập là lý do Facebook, TikTok khóa tính năng)."""
    g = _host_mxh(host)
    if not g:
        return
    con = _lan_gui_mxh.get(g, 0.0) + random.uniform(*_GIAN_CACH_MXH) - time.time()
    if con > 0:
        await asyncio.sleep(min(con, 25.0))
    _lan_gui_mxh[g] = time.time()


async def _canh_bao_han_che(p: "_Phien", host: str) -> str:
    """Sau khi gửi trên mạng xã hội: nền tảng hiện thông báo hạn chế hoặc lỗi gửi thì trả câu dặn AI dừng; không thì rỗng."""
    if not _host_mxh(host):
        return ""
    try:
        await asyncio.sleep(1.2)
        k = await p.js(_JS_HAN_CHE, timeout=5)
    except Exception:  # noqa: BLE001
        return ""
    if not k:
        return ""
    _ghi_nk({"op": "han_che", "ket_qua": "nền tảng báo", "mo_ta": str(k)[:200], "host": host})
    return ("\nNEN_TANG_BAO_LOI: %s hiện thông báo: \"%s\". Có thể lần gửi này KHÔNG thành công. Kiểm tra lại bằng op=look. Nếu là hạn chế, chặn tạm thời hoặc gửi quá nhanh thì DỪNG mọi việc "
            "gửi, bình luận, nhắn tin, đăng bài trên %s ngay, không thử lại, không đổi cách để vượt qua. Báo anh nguyên văn thông báo, những gì đã gửi được và chưa gửi được (kèm nội dung "
            "đã soạn để anh tự dán), rồi chờ anh. Gửi tiếp dồn dập lúc này dễ làm tài khoản bị khóa lâu hơn." % (_host_mxh(host), _che(str(k))[:220], _host_mxh(host)))


# (V4.60) Ô soạn kiểu contenteditable (Facebook dùng Lexical, TikTok dùng Draft.js): KHÔNG dùng execCommand để xóa (Draft.js bị phá cấu trúc nên chữ gõ sau không vào,
# Lexical bỏ qua nên gõ lại bị dính chữ cũ). Chọn toàn bộ chữ trong ô rồi nhấn Backspace thật, trình soạn tự xử lý.
_JS_DANG_CHON = "(() => { let e = document.activeElement; while (e && e.shadowRoot && e.shadowRoot.activeElement) e = e.shadowRoot.activeElement; return e; })()"
_JS_GOC_O_SOAN = "(() => { let e = " + _JS_DANG_CHON + "; if (!e || !e.isContentEditable) return null; while (e.parentElement && e.parentElement.isContentEditable) e = e.parentElement; return e; })()"
_JS_CHON_HET_O_SOAN = ("(() => { const e = %s; if (!e) return false; if (!(e.innerText || '').trim()) return false; const s = getSelection(), r = document.createRange(); "
                       "r.selectNodeContents(e); s.removeAllRanges(); s.addRange(r); return true; })()" % _JS_GOC_O_SOAN)
_JS_CHU_O_SOAN = "(() => { const e = %s; return e ? (e.innerText || '') : null; })()" % _JS_GOC_O_SOAN


def _gon_chu(s: str) -> str:
    return re.sub(r"\s+", "", str(s or "")).lower()


_JS_SAU = r"""(() => {
  const thay = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 20 && r.height > 20 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const hop = [...document.querySelectorAll('[role=dialog],[role=alertdialog],[aria-modal=true],dialog[open]')].filter(thay).pop();
  const a = document.activeElement; const tenA = a && a !== document.body ? (a.getAttribute('aria-label') || a.placeholder || a.name || a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  return {url: location.href, title: document.title, hop: hop ? (hop.getAttribute('aria-label') || hop.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 180) : '', dang: tenA};
})()"""


async def _sau_thao_tac(p: "_Phien", url_truoc: str, tieu_de_truoc: str) -> str:
    """(V3.45) Sau khi bấm/nhấn: tóm tắt NGẮN điều vừa đổi (trang, hộp thoại, ô đang chọn) để AI khỏi đọc lại cả trang (~1.000-3.000 token) mỗi bước."""
    try:
        d = await p.js(_JS_SAU, timeout=5)
    except Exception:  # noqa: BLE001
        return " Gọi look để xem trang."
    ph = []
    if str(d.get("url") or "") != str(url_truoc or "") or str(d.get("title") or "") != str(tieu_de_truoc or ""):
        ph.append("Trang đã đổi: \"%s\" (%s)" % (str(d.get("title") or "")[:70], urllib.parse.urlparse(str(d.get("url") or "")).netloc))
    else:
        ph.append("Vẫn ở trang cũ")
    if d.get("hop"):
        ph.append("hộp thoại đang mở: \"%s\"" % _che(d["hop"]))
    if d.get("dang"):
        ph.append("đang chọn: \"%s\"" % _che(d["dang"]))
    return " %s. Cần nút tiếp theo: op=tim chu=... (rẻ); cần xem cả trang: op=look." % "; ".join(ph)


async def tim(a: dict) -> str:
    """op=tim chu=<chữ trên nút/ô> [vai_tro=button|link|input...]: tìm trong CẢ trang (kể cả phần chưa cuộn tới), trả vài dòng [n] để bấm/gõ. Rẻ hơn look nhiều."""
    chu = str(a.get("chu") or a.get("text") or a.get("ten") or "").strip()
    if not chu:
        return "LOI: op=tim cần chu=<chữ trên nút hoặc ô>, ví dụ chu=\"Đăng\"."
    t = await _trang_hien_tai()
    async with _Phien(t["webSocketDebuggerUrl"]) as p:
        d = await p.js("(%s)(%s,%s,15)" % (_JS_TIM, json.dumps(chu, ensure_ascii=False), json.dumps(str(a.get("vai_tro") or ""), ensure_ascii=False)))
    if not d.get("els"):
        return "KHONG_THAY: trang \"%s\" không có nút/ô nào chứa \"%s\". Thử chữ ngắn hơn, bỏ dấu, hoặc op=look." % (str(d.get("title") or "")[:60], chu)
    return ("Tìm \"%s\" trên \"%s\" (số chỉ đúng cho lần tìm này; bấm: tisa_browser_do op=click id=n):\n" % (chu, str(d.get("title") or "")[:60])) + \
        "\n".join(_dong_phan_tu(e, False) for e in d["els"])


# 26/11/2026 (chủ yêu cầu): con trỏ của TISA BOT trên trang web là MŨI TÊN CHUỘT màu cam viền trắng (giống con trỏ cam trên máy tính),
# đầu mũi tên chỉ đúng điểm bấm, nhấn nhẹ mỗi lần bấm. Trước đây là một chấm tròn cam.
_JS_CON_TRO = r"""((x, y, nhan) => { let c = document.getElementById('__tisa_cur');
  if (!c) { c = document.createElement('div'); c.id = '__tisa_cur';
    c.style.cssText = 'position:fixed;z-index:2147483647;width:30px;height:30px;pointer-events:none;transition:left .3s,top .3s,transform .12s;transform-origin:3px 2px;left:' + x + 'px;top:' + y + 'px;margin:-2px 0 0 -3px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))';
    c.innerHTML = '<svg width="30" height="30" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg"><path d="M3 2 L3 24 L8.6 18.6 L12.4 27.2 L16.2 25.6 L12.5 17.2 L20.6 17.2 Z" fill="#ff6b35" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    const b = document.createElement('div'); b.id = '__tisa_bar';
    b.style.cssText = 'position:fixed;z-index:2147483647;left:50%;top:8px;transform:translateX(-50%);background:#172f72;color:#fff;font:600 13px system-ui,sans-serif;padding:6px 16px;border-radius:999px;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.3)';
    document.documentElement.appendChild(b); }
  requestAnimationFrame(() => { c.style.left = x + 'px'; c.style.top = y + 'px'; });
  clearTimeout(window.__tisaN); window.__tisaN = setTimeout(() => { c.style.transform = 'scale(.82)'; setTimeout(() => { c.style.transform = 'scale(1)'; }, 140); }, 320);
  document.getElementById('__tisa_bar').textContent = 'TISA BOT đang thao tác: ' + nhan;
  clearTimeout(window.__tisaT); window.__tisaT = setTimeout(() => { for (const id of ['__tisa_bar', '__tisa_cur']) { const e = document.getElementById(id); if (e) e.remove(); } }, 5000); })"""


_MA_DAI = re.compile(r"[A-Za-z0-9_\-\.\~\+/=]{24,}")


def _che(txt: str) -> str:
    """Che chuỗi giống mã bí mật (token, khóa API, đường dẫn MCP kèm khóa) trước khi đưa cho mô hình. Muốn chuyển mã thì dùng op=dan_ma, giá trị không qua mô hình."""
    def f(m):
        x = m.group(0)
        return "⟦mã ẩn %d ký tự⟧" % len(x) if ((re.search(r"[0-9]", x) and re.search(r"[A-Za-z]", x)) or len(x) >= 60) else x
    return _MA_DAI.sub(f, str(txt or ""))


def _dong_phan_tu(e: dict, chi_tiet: bool = True) -> str:
    loai = {"a": "liên kết", "button": "nút", "input": "ô nhập", "textarea": "ô nhập dài", "select": "danh sách chọn", "summary": "mục gập"}.get(e["tag"], e.get("role") or e["tag"])
    if e["tag"] == "input" and e.get("type") in ("checkbox", "radio", "submit", "button", "file", "password", "search", "email", "tel", "number", "date"):
        loai += " " + e["type"]
    s = '[%d] %s "%s"' % (e["i"], loai, _che(e["name"]))
    if e.get("value") and (e["tag"] in ("input", "textarea", "select") or "bb" in e) and e["value"] != e["name"] and e.get("type") not in ("checkbox", "radio"):
        s += ' (đang có: "%s")' % _che(e["value"])
    if e.get("bb"):
        s += " *bắt buộc"
    if e.get("gy"):
        s += " (gợi ý: %s)" % _che(e["gy"])
    if e.get("loi"):
        s += " (TRANG BÁO LỖI: %s)" % _che(e["loi"])[:120]
    if e.get("on"):
        s += " (đã chọn)"
    if e.get("off"):
        s += " (tắt)"
    if e.get("host"):
        s += " -> %s%s" % (e["host"], (e.get("path") or "") if chi_tiet else "")
    if e.get("ngoai"):
        s += " (ngoài màn hình, bấm vẫn được)"
    return s + ("  @%d,%d" % (e["x"], e["y"]) if chi_tiet and "x" in e else "")


async def nhin(chi_tiet: bool = False) -> str:
    """(V3.45) Mặc định bản GỌN: không toạ độ, liên kết chỉ ghi tên miền, bỏ dòng chữ trùng tên nút, chữ trang tối đa 1.800 ký tự
    (đo 22/11: ít hơn 31-44% token). chi_tiet=True: như cũ (toạ độ, đường dẫn, 3.200 ký tự)."""
    t = await _trang_hien_tai()
    async with _Phien(t["webSocketDebuggerUrl"]) as p:
        d = await p.js(_JS_NHIN)
    if not chi_tiet:
        ten = {str(e.get("name") or "").strip() for e in d["els"] if e.get("name")}
        d["text"] = "\n".join(x for x in str(d.get("text") or "").splitlines() if x.strip() and x.strip() not in ten)[:1800]
    host = urllib.parse.urlparse(d["url"]).netloc
    phan_loai_trang = phan_loai({"host": host, "url": d["url"]})[0]
    dong = ["TRÌNH DUYỆT ĐANG DÙNG: %s" % _ten_hs(),
            "TRANG: %s | %s" % (d["title"][:100], d["url"][:200]),
            "Cuộn: %d/%d (cao màn hình %d)" % (d["scroll"]["y"], d["scroll"]["h"], d["scroll"]["vh"])]
    if phan_loai_trang == "chan":
        dong.append("TRANG BỊ CHẶN: ngân hàng, ví, cổng thanh toán hoặc sàn coin. Agent chỉ đọc, mọi thao tác do anh tự làm.")
    if d.get("captcha"):
        dong.append("CÓ CAPTCHA hoặc kiểm tra người máy: dừng lại, gọi tisa_browser_do op=wait_user ly_do=\"giải CAPTCHA\" cho anh giải.")
    dong.append("CHỮ TRÊN TRANG (rút gọn; chuỗi giống mã bí mật được che, muốn chuyển mã thì dùng op=dan_ma):\n" + _che(d["text"]))
    dong.append("PHẦN TỬ TƯƠNG TÁC (gọi theo số trong ngoặc vuông; số chỉ đúng cho lần look này):")
    dong += [_dong_phan_tu(e, chi_tiet) for e in d["els"]] or ["(không thấy nút hay ô nhập nào trong màn hình này, thử cuộn)"]
    if not chi_tiet and len(d["els"]) > 12:
        dong.append("(Bản gọn. Tìm một nút: op=tim chu=...; toạ độ, đường dẫn: op=look chi_tiet=true)")
    return "\n".join(dong)


# ---------------------------------------------------------------- tay: thao tác
_PHIM = {"Enter": (13, "\r"), "Tab": (9, ""), "Escape": (27, ""), "Backspace": (8, ""), "Delete": (46, ""), "ArrowDown": (40, ""), "ArrowUp": (38, ""),
         "ArrowLeft": (37, ""), "ArrowRight": (39, ""), "PageDown": (34, ""), "PageUp": (33, ""), "Home": (36, ""), "End": (35, ""), "Space": (32, " ")}


async def _ngu_canh_phan_tu(p: _Phien, i: int) -> dict:
    """Tới phần tử [i]: trang vẽ lại thì tìm lại đúng phần tử đó, cuộn tới ngay (không trôi), chọn điểm bấm không bị lớp khác che (24/12/2026)."""
    return await p.js("(%s)(%d,%s)" % (BM.JS_TOI, int(i), _CAPTCHA_JS))


def _tu_choi_bam(nc: dict, i: int) -> str:
    """Lệnh của AI: nút đang mờ hoặc đang bị che thì nói thật vì sao, không bấm lung tung."""
    ten = str(nc.get("nhan_o") or nc.get("ten") or "")[:70]
    if nc.get("che") and nc.get("xo_che"):
        _ghi_nk({"op": "click", "ket_qua": "bị che", "ten": ten, "host": nc.get("host", ""), "mo_ta": "danh sách gợi ý đang xổ"})
        return ("BI_CHE: [%d] \"%s\" đang bị danh sách của ô phía trên xổ xuống che: \"%s\". CHƯA bấm. Chọn một dòng trong danh sách đó trước (op=look hoặc op=tim để lấy số), "
                "không có dòng nào đúng thì nhấn Escape cho nó đóng lại." % (i, ten, _che(str(nc["che"]))))
    if nc.get("che"):
        _ghi_nk({"op": "click", "ket_qua": "bị che", "ten": ten, "host": nc.get("host", ""), "mo_ta": str(nc["che"])[:120]})
        return ("BI_CHE: [%d] \"%s\" đang bị lớp này che: \"%s\". CHƯA bấm. Xử lý lớp đó trước (đọc nó, bấm nút của nó hoặc đóng lại, hay nhấn Escape), rồi bấm lại."
                % (i, ten, _che(str(nc["che"]))))
    if nc.get("tat"):
        _ghi_nk({"op": "click", "ket_qua": "đang mờ", "ten": ten, "host": nc.get("host", "")})
        return ("NUT_MO: [%d] \"%s\" đang mờ, bấm không có tác dụng nên em chưa bấm.%s" %
                (i, ten, (" Trang còn thiếu: " + _che("; ".join(nc["thieu"])) + ". Điền xong rồi bấm.") if nc.get("thieu") else " Trang có thể đang tải hoặc còn bước chưa xong: chờ chút (op=wait) hoặc xem lại bằng op=bieu_mau."))
    return ""


async def _chuot(p: _Phien, x: int, y: int, nhan: str) -> None:
    try:
        await p.js("(%s)(%d,%d,%s)" % (_JS_CON_TRO, x, y, json.dumps(("[%s] %s" % (_ten_hs(), nhan))[:70], ensure_ascii=False)), timeout=5)
    except RuntimeError:
        pass
    await p.gui("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": x, "y": y})
    await asyncio.sleep(random.uniform(0.25, 0.55))
    await p.gui("Input.dispatchMouseEvent", {"type": "mousePressed", "x": x, "y": y, "button": "left", "clickCount": 1})
    await asyncio.sleep(random.uniform(0.05, 0.14))
    await p.gui("Input.dispatchMouseEvent", {"type": "mouseReleased", "x": x, "y": y, "button": "left", "clickCount": 1})


async def _chup(p: _Phien, ten: str = "") -> str:
    r = await p.gui("Page.captureScreenshot", {"format": "jpeg", "quality": 62})
    ANH.mkdir(parents=True, exist_ok=True)
    f = ANH / ((ten or time.strftime("%Y%m%d-%H%M%S")) + ".jpg")
    f.write_bytes(base64.b64decode(r["data"]))
    for x in sorted(ANH.glob("*.jpg"))[:-60]:      # giữ 60 ảnh mới nhất
        try:
            x.unlink()
        except OSError:
            pass
    return str(f)


def _chan_neu_can(op: str, nc: dict, duyet_id: str):
    """None nếu được làm; ngược lại chuỗi trả cho agent."""
    loai, mo_ta = phan_loai(nc)
    muc = muc_hien_tai()
    if loai == "vo_hai":
        if muc == "hoi_het" and op in ("click", "type", "select", "upload", "press_enter", "press"):
            loai, mo_ta = "can_duyet", "Bước thao tác (mức Hỏi mọi bước)"
        else:
            return None
    if loai == "can_duyet" and muc == "toan_quyen":
        _ghi_nk({"op": op, "ket_qua": "tự duyệt (toàn quyền)", "mo_ta": mo_ta, "ten": nc.get("ten", ""), "host": nc.get("host", "")})
        return None
    if loai == "chan":
        _ghi_nk({"op": op, "ket_qua": "chặn", "mo_ta": mo_ta, "ten": nc.get("ten", ""), "host": nc.get("host", "")})
        return "BI_CHAN: " + mo_ta
    if loai in ("bi_mat", "tien"):
        _ghi_nk({"op": op, "ket_qua": "chờ người dùng", "mo_ta": mo_ta, "ten": nc.get("ten", ""), "host": nc.get("host", "")})
        return ("CAN_NGUOI_DUNG: %s Dừng ở đây, nói với anh việc cần làm rồi gọi tisa_browser_do op=wait_user ly_do=\"...\" để chờ anh làm xong. "
                "Không tự nhập, không tìm cách vòng." % mo_ta)
    if _BO_QUA_DUYET.get():
        return None
    if dung_duyet(duyet_id, op, nc):
        return None
    k = xin_duyet(op, nc, mo_ta)
    _ghi_nk({"op": op, "ket_qua": "chờ duyệt", "mo_ta": mo_ta, "ten": nc.get("ten", ""), "host": nc.get("host", "")})
    return ("CAN_DUYET: %s: \"%s\" trên %s (mức tự động hiện tại: %s). Anh phải bấm Duyệt trong TISA BOT (có thẻ nổi, anh cũng có thể chọn Duyệt và cho AI tự làm tiếp). "
            "Nói rõ với anh sẽ làm gì rồi gọi lại đúng lệnh này với duyet_id=\"%s\" sau khi anh duyệt. Chưa duyệt thì KHÔNG làm." %
            (mo_ta, nc.get("ten") or nc.get("gui") or "", nc.get("host", ""), {"hoi_het": "hỏi mọi bước", "quan_trong": "hỏi bước quan trọng"}.get(muc, muc), k))


def _doi_trinh_duyet(a: dict) -> str:
    """AI xin đổi trình duyệt đã chọn: LUÔN cần anh bấm Duyệt (đổi trình duyệt là đổi tài khoản đang đăng nhập), kể cả khi đang Toàn quyền."""
    x = tim_ho_so(str(a.get("trinh_duyet") or a.get("ten") or ""))
    if not x:
        return "LOI: không có trình duyệt đó. Các trình duyệt hiện có: %s." % ", ".join(y["ten"] for y in ds_ho_so())
    if x["id"] == hs_dang_dung():
        return "Trình duyệt \"%s\" đang là trình duyệt đã chọn rồi." % x["ten"]
    try:
        import tisa_chong_chen as _CC
        g = _CC.doc_da_chon()
        if g and _ngoai() and x.get("loai") != "ngoai":
            return ("KHOA_HO_SO: Anh đã chọn Chrome hồ sơ \"%s\" cho TISA BOT dùng, em không chuyển sang trình duyệt riêng của TISA \"%s\" (đó là cửa sổ trình duyệt khác, chưa đăng nhập tài khoản của anh). "
                    "Cần làm trong một hồ sơ Chrome khác của anh thì gọi op=mo_chrome ho_so=<tên hồ sơ Chrome>." % (g.get("ten") or g.get("thu_muc"), x["ten"]))
    except Exception:  # noqa: BLE001
        pass
    nc = {"host": "Trình duyệt TISA", "url": "", "tag": "", "ten": ("doi_trinh_duyet: %s" % x["ten"])[:100], "tieu_de": "chọn trình duyệt"}
    if not dung_duyet(str(a.get("duyet_id") or ""), "doi_trinh_duyet", nc):
        k = xin_duyet("doi_trinh_duyet", nc, "Đổi trình duyệt TISA BOT đang dùng từ \"%s\" sang \"%s\"" % (_ten_hs(hs_dang_dung()), x["ten"]))
        return ("CAN_DUYET: Đổi trình duyệt đang dùng sang \"%s\" (tài khoản đăng nhập khác). Anh phải bấm Duyệt trong TISA BOT. Gọi lại op=doi_trinh_duyet trinh_duyet=\"%s\" "
                "duyet_id=\"%s\" sau khi anh duyệt." % (x["ten"], x["ten"], k))
    chon_ho_so(x["id"])
    _ghi_nk({"op": "doi_trinh_duyet", "ket_qua": "đã đổi", "mo_ta": "Đã đổi sang %s sau khi anh duyệt" % x["ten"]})
    return "Đã đổi sang trình duyệt \"%s\"." % x["ten"]


async def _mo_chrome_ho_so(a: dict) -> str:
    """op=mo_chrome ho_so=<tên> [url=...]: anh nói "mở Google Chrome hồ sơ X" thì làm ĐÚNG việc đó trong MỘT lệnh (V3.20, chủ báo 18/11/2026).

    Lỗi cũ: AI không có lệnh nào gắn "hồ sơ Chrome thật của anh" với "trình duyệt TISA đang điều khiển", nên nó đổi sang trình duyệt RIÊNG của TISA (TK QC FB...)
    hoặc mở Chrome mà không điều khiển được trang. Nay: tìm đúng hồ sơ (kể cả chữ Chrome hiện ở menu hồ sơ), ghim làm hồ sơ đang dùng, chọn "Chrome của anh",
    mở trang trong ĐÚNG hồ sơ đó, chọn tab đó làm tab đang làm. Đổi hồ sơ và cấp Toàn quyền 2 giờ cần anh bấm Duyệt (tự duyệt nếu đang Toàn quyền)."""
    import tisa_chong_chen as CC
    ten = str(a.get("ho_so") or a.get("ten") or "").strip()
    url = str(a.get("url") or "").strip()
    ds = await asyncio.to_thread(CC.liet_ke_ho_so)
    if not ds:
        return "LOI: không đọc được danh sách hồ sơ Chrome (máy chưa cài Google Chrome, hoặc Chrome chưa mở lần nào)."
    liet = "; ".join("%s (%s)" % (x.get("hien_thi") or x["thu_muc"], x.get("email") or "chưa đăng nhập") for x in ds)
    ghim = CC.doc_da_chon()
    if ten:
        h = CC.tim_ho_so(ten, ds)
        if not h:
            return ("LOI: không thấy đúng MỘT hồ sơ Chrome tên \"%s\" (không có, hoặc có nhiều hồ sơ giống nhau). Các hồ sơ có: %s. "
                    "Hỏi anh đúng hồ sơ nào, hoặc dùng đúng chữ ở menu hồ sơ của Chrome." % (ten, liet))
    elif ghim:
        h = CC.tim_ho_so(ghim["thu_muc"], ds)
    else:
        return "CHUA_CHON: Anh chưa nói hồ sơ Chrome nào. Hỏi anh dùng hồ sơ nào rồi gọi op=mo_chrome ho_so=<tên>. Các hồ sơ có: %s." % liet
    if not h:
        return "LOI: hồ sơ Chrome đã chọn không còn. Các hồ sơ có: %s." % liet
    if url and not re.match(r"^https?://[^\s]+$", url):
        return "LOI: url phải bắt đầu bằng http:// hoặc https://."
    ten_h = "%s (%s)" % (h.get("hien_thi") or h["thu_muc"], h.get("email") or "chưa đăng nhập")
    doi_ghim = not ghim or ghim.get("thu_muc") != h["thu_muc"]
    chua_toan = muc_hien_tai() != "toan_quyen"
    if doi_ghim or chua_toan:
        nc = {"host": "Google Chrome", "url": "", "tag": "", "ten": ("mo_chrome: %s" % h["thu_muc"])[:100], "tieu_de": "mở hồ sơ Chrome"}
        if chua_toan and not dung_duyet(str(a.get("duyet_id") or ""), "mo_chrome", nc):
            k = xin_duyet("mo_chrome", nc, "Mở Google Chrome hồ sơ \"%s\" và cho TISA BOT điều khiển các trang trong hồ sơ đó (Toàn quyền 2 giờ, không xóa tệp)" % ten_h)
            _ghi_nk({"op": "mo_chrome", "ket_qua": "chờ duyệt", "mo_ta": "Mở Chrome hồ sơ %s" % ten_h})
            return ("CAN_DUYET: Mở Chrome hồ sơ \"%s\" và để AI điều khiển 2 giờ. Anh bấm Duyệt trong TISA BOT. Nói anh biết em sẽ mở đúng hồ sơ này, rồi gọi lại "
                    "op=mo_chrome ho_so=\"%s\" url=\"%s\" duyet_id=\"%s\" sau khi anh duyệt." % (ten_h, ten or h["thu_muc"], url, k))
        if doi_ghim:
            CC.dat_da_chon(h["thu_muc"], ds)
            _ghi_nk({"op": "mo_chrome", "ket_qua": "đã chọn", "mo_ta": "Chọn hồ sơ Chrome %s" % ten_h})
        if chua_toan:
            dat_muc("toan_quyen", 120)
            try:
                import tisa_desktop as _TD
                _TD.dat_muc("toan_quyen", 120)
            except Exception:  # noqa: BLE001
                pass
    x = tao_ho_so_ngoai("chrome")
    if not x.get("ok"):
        return "LOI: không chọn được Chrome của anh làm trình duyệt đang dùng (%s)." % (x.get("loi") or "lỗi lạ")
    chon_ho_so(x["id"])            # trình duyệt đang dùng = Chrome của anh (đúng cái anh đang đăng nhập), KHÔNG phải trình duyệt riêng của TISA
    _HS.set(x["id"])
    k = _kn()
    tid = None
    if url and await k.noi():
        tid = await _tab_moi_ho_so_chrome(url)
    # Các tab có sẵn TRƯỚC khi mở: chỉ nhận tab MỚI làm tab của ô chat (nhận nhầm tab cũ của anh ở hồ sơ khác là lỗi thấy 22/11/2026).
    truoc = {t["id"] for t in await asyncio.to_thread(_trang_dang_co)} if (k.song and not tid) else None
    if not tid:
        kq = await asyncio.to_thread(CC.mo_chrome, h["thu_muc"], url, True, False)
        if not str(kq).startswith("Đã mở"):
            return kq
        for _ in range(16):          # Chrome vừa mở: chờ nối
            if await k.noi():
                break
            await asyncio.sleep(0.5)
    if not await k.noi():
        import tisa_browser_ngoai as N
        return ("Đã mở Chrome hồ sơ %s%s nhưng CHƯA điều khiển được trang: %s" % (ten_h, (" tại " + url) if url else "", N.loi_de_hieu(k)))
    if not tid and url:
        host = urllib.parse.urlparse(url).netloc
        for vong in range(16):
            await asyncio.sleep(0.5)
            co_host = [t for t in await asyncio.to_thread(_trang_dang_co) if host in str(t.get("url", "")) and not la_bang_tisa(t.get("url"))]
            moi = [t for t in co_host if truoc is None or t["id"] not in truoc]
            if not moi and truoc is not None and vong >= 12:
                moi = co_host[-1:]           # Chrome dùng lại tab đã mở sẵn đúng trang này: nhận tab đó (không bao giờ nhận bảng TISA BOT)
            if moi:
                _dat_tab(moi[-1]["id"])
                with _khoa:
                    _tt.setdefault("tab_ho_so", {})[moi[-1]["id"]] = h["thu_muc"]
                tid = moi[-1]["id"]
                break
    _ghi_nk({"op": "mo_chrome", "ket_qua": "đã mở", "mo_ta": "Chrome hồ sơ %s%s" % (ten_h, (": " + url[:80]) if url else "")})
    if tid:
        t = next((y for y in await asyncio.to_thread(_trang_dang_co) if y["id"] == tid), {})
        return ("Đã mở Chrome hồ sơ %s và đang điều khiển tab \"%s\" (%s). Trình duyệt đang dùng: Chrome của anh, đúng hồ sơ này, quyền Toàn quyền. "
                "Gọi tisa_browser_look để xem trang rồi tisa_browser_do để làm. KHÔNG đổi sang trình duyệt riêng của TISA." % (ten_h, str(t.get("title") or "")[:50], str(t.get("url") or url)[:80]))
    return ("Đã mở Chrome hồ sơ %s. Trình duyệt đang dùng: Chrome của anh. Gọi op=tabs rồi switch_tab tab=<mã> để chọn tab cần làm (hoặc op=open url=... để mở trang mới "
            "trong đúng hồ sơ này)." % ten_h)


def _luot_dau_noi() -> bool:
    """Lượt này là của cộng sự Đạt Đấu Nối (nối MCP/API): host phân giải agent từ phiên đã lưu, không lấy từ lời model."""
    try:
        import turn_context
        return str(((turn_context.current() or {}).get("agent") or {}).get("slug") or "") == "tisa-dau-noi"
    except Exception:  # noqa: BLE001
        return False


def _gan_theo_cai_dat_dau_noi(c: str) -> bool:
    """Ô chat của Đạt Đấu Nối chưa gắn trình duyệt: gắn theo lựa chọn anh đã lưu ở Cài đặt (① chạy ngầm / ② một hồ sơ Chrome đã đăng nhập đúng tài khoản cần nối).
    Chưa lưu gì thì thôi (mặc định như mọi ô chat). Trả True nếu đã gắn."""
    try:
        import tisa_dau_noi as _DN
        st = _DN.doc_trinh_duyet()
        if st["loai"] == "rieng":
            k = ho_so_khung()
            if k:
                gan_hs_chat(c, k)
                _ghi_nk({"op": "dau_noi_trinh_duyet", "ket_qua": "đã gắn", "mo_ta": "Đạt Đấu Nối: trình duyệt riêng chạy ngầm"})
                return True
        elif st["loai"] == "chrome":
            import tisa_chong_chen as _CC
            r = _CC.dat_da_chon(st["ho_so"])
            if r.get("ok"):
                x = tao_ho_so_ngoai("chrome")
                if x.get("ok"):
                    gan_hs_chat(c, x["id"])
                    _ghi_nk({"op": "dau_noi_trinh_duyet", "ket_qua": "đã gắn", "mo_ta": "Đạt Đấu Nối: Chrome hồ sơ %s" % (st.get("ten") or st["ho_so"])})
                    return True
    except Exception:  # noqa: BLE001
        pass
    return False


def _khung_rieng_cua_chat() -> str:
    """Tên trình duyệt riêng của khung nếu ô chat đang gọi đã gắn với khung Trình duyệt bên phải (trình duyệt chạy ngầm), ngược lại rỗng."""
    ban = hs_cua_chat()
    if not ban:
        return ""
    x = next((y for y in _doc_hs()["ds"] if y["id"] == ban), {})
    return str(x.get("ten") or "Trình duyệt ô chat") if x.get("khung") else ""


async def thuc_hien(op: str, a: dict) -> str:
    """Cổng vào của mọi lệnh trình duyệt. Ô chat đã mở khung Trình duyệt bên phải thì MỌI trang đều mở trong khung (22/11/2026, chủ chốt):
    lệnh mở Chrome ngoài / đổi trình duyệt bị đổi hướng, không còn mở cửa sổ Chrome ở ngoài khung nữa. Muốn dùng Chrome thật của chủ thì chủ
    chọn \"Chrome của anh\" ở danh sách trình duyệt ngay trong khung (khi đó ô chat gắn với Chrome và lệnh mở Chrome chạy bình thường)."""
    op = str(op or "").strip().lower()
    a = dict(a or {})
    ghi = ""
    c0 = chat_hien_tai()
    if not c0 and op in ("open", "mo_chrome", "doi_trinh_duyet"):
        try:      # chẩn đoán: lượt này không thuộc ô chat nào (kênh, mã lượt) để lần sau biết thêm đường gọi nào chưa được nhận
            import turn_context
            _t = turn_context.current() or {}
            _ghi_nk({"op": "khung_khong_ro_chat", "ket_qua": "bỏ qua", "mo_ta": "kenh=%s chat_id=%s" % (str(_t.get("kenh") or "")[:12], str(_t.get("chat_id") or "")[:30])})
        except Exception:  # noqa: BLE001
            pass
    if c0 and not hs_cua_chat(c0) and _luot_dau_noi():
        _gan_theo_cai_dat_dau_noi(c0)          # đúng trình duyệt/hồ sơ Chrome anh chọn cho việc nối, kể cả khi giao việc không qua nút Nhờ TISA BOT
    if c0 and dang_xem(c0) and not hs_cua_chat(c0):
        # Anh đang mở đúng ô chat này trên dashboard mà chưa chọn trình duyệt nào cho nó: mặc định là khung Trình duyệt riêng bên phải
        # (trước đây rơi về Chrome của anh nếu từng ghim, AI mở cửa sổ Chrome ngoài còn khung đứng yên).
        k0 = ho_so_khung()
        if k0:
            gan_hs_chat(c0, k0)
            _ghi_nk({"op": "khung_mac_dinh", "ket_qua": "đã gắn", "mo_ta": "Ô chat đang xem dùng khung Trình duyệt riêng"})
    ten_khung = _khung_rieng_cua_chat() if op in ("mo_chrome", "doi_trinh_duyet") else ""
    if ten_khung:
        if op == "doi_trinh_duyet":
            return ("KHOA_TRINH_DUYET: Ô chat này đang dùng khung Trình duyệt bên phải (\"%s\"). Không đổi trình duyệt bằng lệnh. Làm tiếp ngay trong khung; "
                    "anh cần Chrome thật của anh thì anh chọn \"Chrome của anh\" ở danh sách trình duyệt trong khung." % ten_khung)
        url = str(a.get("url") or "").strip()
        ghi = ("[Ô chat này có khung Trình duyệt bên phải (\"%s\"): em làm ngay trong khung, KHÔNG mở Chrome ngoài. Anh thấy mọi thao tác ở khung cạnh ô chat.]" % ten_khung)
        if not url:
            return ghi + " Cần mở trang nào thì gọi op=open url=... (tisa_browser_look), rồi tisa_browser_look / tisa_browser_do để làm tiếp."
        op, a = "open", {"url": url}
        _ghi_nk({"op": "mo_chrome", "ket_qua": "đổi hướng", "mo_ta": "Mở trong khung thay vì Chrome ngoài: %s" % url[:100]})
    kq = await _thuc_hien_trong(op, a)
    return (ghi + "\n" + kq) if ghi else kq


async def _thuc_hien_trong(op: str, a: dict) -> str:
    op = str(op or "").strip().lower()
    a = a or {}
    chon = a.get("trinh_duyet") or a.get("browser") or ""
    if op == "doi_trinh_duyet":
        return _doi_trinh_duyet(a)
    if op == "mo_chrome":
        return await _mo_chrome_ho_so(a)
    if op == "tao_trinh_duyet":
        return _lenh_tao_trinh_duyet(a)
    if op == "chay_ngam":
        return _lenh_chay_ngam(a)
    c_goi = chat_hien_tai()
    if c_goi:
        with _khoa:      # khung Trình duyệt trên trang đang mở ô chat này tự hiện lên để anh thấy bot đang làm gì (không ghi đĩa)
            _tab_chat.setdefault(c_goi, {"tab": "", "tabs": []})["luc"] = time.time()
    ban = hs_cua_chat()
    if ban:
        # (V3.43) Ô chat này đã mở khung Trình duyệt: AI của ô chat làm trong trình duyệt ngầm của khung (anh thấy và điều khiển được ở khung bên phải).
        x = tim_ho_so(str(chon)) if chon else None
        if chon and x and x["id"] != ban and op != "profiles":
            return ("KHOA_TRINH_DUYET: Ô chat này dùng trình duyệt của khung Trình duyệt bên phải (\"%s\"), anh thấy và điều khiển được ở đó. Làm tiếp ở đó "
                    "(bỏ tham số trinh_duyet). Anh đăng nhập tài khoản ngay trong khung nếu trang đòi." % _ten_hs(ban))
        chon = ""
    if ban:
        pass
    elif op not in ("profiles", "status") and not _ngoai() and not _HS_RIENG.get():
        # Anh đã ghim hồ sơ Chrome THẬT mà trình duyệt đang dùng lại là bản riêng của TISA (vd "TK QC FB" nhập cookie từ hồ sơ cũ): tự về "Chrome của anh" (V3.20).
        try:
            import tisa_chong_chen as _CC
            if _CC.doc_da_chon():
                x = tao_ho_so_ngoai("chrome")
                if x.get("ok"):
                    chon_ho_so(x["id"])
                    _HS.set(x["id"])
                    _ghi_nk({"op": "mo_chrome", "ket_qua": "tự về Chrome của anh", "mo_ta": "Đã ghim hồ sơ Chrome nên không dùng trình duyệt riêng của TISA"})
        except Exception:  # noqa: BLE001
            pass
    if chon:
        x = tim_ho_so(str(chon))
        if not x:
            return "LOI: không có trình duyệt \"%s\". Các trình duyệt hiện có: %s." % (chon, ", ".join("%s" % y["ten"] for y in ds_ho_so()))
        if x["id"] != hs_dang_dung() and op != "profiles":
            # (18/11/2026) Anh ĐÃ CHỌN một trình duyệt cho TISA BOT dùng: mỗi lệnh không được tự nhảy sang trình duyệt/hồ sơ khác (có thể chưa đăng nhập).
            _ghi_nk({"op": "khoa_trinh_duyet", "ket_qua": "từ chối đổi", "mo_ta": "Xin dùng \"%s\" trong khi anh đã chọn \"%s\"" % (x["ten"], _ten_hs(hs_dang_dung()))})
            return ("KHOA_TRINH_DUYET: Anh đã chọn trình duyệt \"%s\" cho TISA BOT dùng nên em không chuyển sang \"%s\". Làm tiếp bằng trình duyệt đã chọn (bỏ tham số trinh_duyet). "
                    "Cần trình duyệt khác thì hỏi anh, rồi gọi op=doi_trinh_duyet trinh_duyet=\"%s\" (anh phải bấm Duyệt)." % (_ten_hs(hs_dang_dung()), x["ten"], x["ten"]))
        _HS.set(x["id"])
    else:
        rieng = _HS_RIENG.get()          # (V4.59) menu Hội nhóm đã chọn tài khoản cho việc của nó: giữ đúng tài khoản đó, không kéo về trình duyệt mặc định
        _HS.set(ban or (rieng if rieng and any(y["id"] == rieng for y in ds_ho_so()) else "") or hs_dang_dung())
    if op == "profiles":
        cur = hs_dang_dung()
        return "Các trình duyệt (mỗi cái đăng nhập tài khoản riêng):\n" + "\n".join("- %s%s: %s" % (y["ten"], " (đang dùng mặc định)" if y["id"] == cur else "", _tt_ho_so(y)) for y in ds_ho_so()) + \
            "\nTISA BOT chỉ dùng trình duyệt anh đã chọn (đánh dấu ở trên); không tự nhảy sang cái khác. Cần đổi: op=doi_trinh_duyet trinh_duyet=<tên> (anh phải bấm Duyệt)."
    with _khoa:
        dung = _tt["dung"]
    if dung and op not in ("status", "tabs"):
        return "DA_DUNG: Anh đã bấm Dừng ngay. Không thao tác tiếp. Nói anh bấm nút Cho AI làm tiếp trong cửa sổ trợ lý nổi (hoặc nhắn \"làm tiếp\"), rồi mới làm."
    if op == "ui_tisa":
        return await _ui_tisa(a)
    if op == "hoi_mo":
        return await _hoi_mo(a)
    if op == "status":
        return json.dumps(await asyncio.to_thread(trang_thai), ensure_ascii=False)
    if op == "tong_ket_live":
        import tisa_truc_live as TL
        url_ht = ""
        if not a.get("ca") and _cong_mo():
            try:
                url_ht = str((await _trang_hien_tai()).get("url") or "")
            except Exception:  # noqa: BLE001
                url_ht = ""
        return await asyncio.to_thread(TL.tong_ket, a, DIR_LIVE, url_ht, TL.nen_tu_url(url_ht))
    if _ngoai() and not _kn().song:
        import tisa_browser_ngoai as N
        if not await _kn().noi():
            return N.loi_de_hieu(_kn())
    if op == "dan_vao_tisa":
        if not _cong_mo():
            return "CHUA_MO: %s chưa mở, không có trang nguồn để lấy mã." % _ten_hs()
        return await _dan_vao_tisa(a)
    if op not in ("open", "tabs") and not _cong_mo():
        return "CHUA_MO: %s chưa mở. Gọi tisa_browser_look op=open url=... (cửa sổ sẽ hiện trên máy anh), hoặc nhờ anh bấm Mở trình duyệt." % _ten_hs()
    if op in ("click", "type", "press", "scroll", "select", "upload", "dan_ma", "back", "forward", "reload", "new_tab", "open", "gui_live", "dien_bieu_mau") and _qua_nhanh():
        return "CHAM_LAI: Thao tác quá nhanh (tối đa %d lần mỗi phút để giống người thật và không bị nền tảng khóa). Chờ vài giây rồi làm tiếp." % TOI_DA_MOT_PHUT
    try:
        if op == "open":
            url = str(a.get("url") or "").strip()
            if not re.match(r"^https?://", url):
                url = "https://" + url if url and "." in url else ""
            if not url:
                return "LOI: thiếu url (ví dụ https://www.facebook.com)."
            r = await mo_trinh_duyet(url if not _cong_mo() else "")
            if not r.get("ok"):
                return "LOI: " + r["loi"]
            if r.get("da_mo") or _cong_mo():
                ds_tab = await asyncio.to_thread(_trang_dang_co) if _trang_dang_co() else []
                t_san = _tab_khop([x for x in tab_cua_chat(ds_tab) if not _tab_sai_ho_so(x["id"])], url)      # (V4.29) bỏ tab không chắc thuộc hồ sơ Chrome đã chọn: dùng nó là vướng SAI_HO_SO rồi dừng      # (V3.02) đã có tab đúng trang (đã đăng nhập): dùng lại tab đó thay vì đè lên tab khác
                if t_san is not None:
                    await _chuyen_tab(t_san)
                    if str(t_san.get("url") or "").split("#")[0].rstrip("/") != url.split("#")[0].rstrip("/"):
                        await _di_toi_tab(t_san, url)
                    t = t_san
                elif _ngoai():
                    t = None          # Chrome của anh: luôn mở tab mới, không đè lên tab anh đang dùng
                elif chat_hien_tai() and not any(x["id"] == _lay_tab() for x in ds_tab):
                    t = None          # ô chat này chưa có tab: mở tab mới riêng cho ô chat, không đè tab của ô chat khác
                else:
                    t = await _trang_hien_tai() if _trang_dang_co() else None
                if t_san is not None:
                    pass
                elif t is None:
                    await _tab_moi(url)
                    await asyncio.sleep(2.0)       # chờ tab mới tải trước khi nhìn
                else:
                    await _di_toi_tab(t, url)
            else:
                await asyncio.sleep(1.5)
            _ghi_nk({"op": "open", "ket_qua": "ok", "mo_ta": url[:140], "host": urllib.parse.urlparse(url).netloc})
            return await nhin()
        if op == "look":
            return await nhin(bool(a.get("chi_tiet")))
        if op == "tim":
            return await tim(a)
        if op == "bieu_mau":
            return await bieu_mau()
        if op == "doc_live":
            import tisa_truc_live as TL
            t = await _trang_hien_tai()
            async with _Phien(t["webSocketDebuggerUrl"]) as p:
                kq = await TL.doc_live(p, a, DIR_LIVE)
            _ghi_nk({"op": "doc_live", "ket_qua": "ok", "mo_ta": kq.split("\n", 1)[0][:160], "host": urllib.parse.urlparse(str(t.get("url") or "")).netloc})
            return kq
        if op == "tabs":
            ds = tab_cua_chat(await asyncio.to_thread(_trang_dang_co))
            tab = _lay_tab() or ("" if (_ngoai() or chat_hien_tai()) else (ds[0]["id"] if ds else ""))
            return "\n".join("%s %s | %s | %s" % ("*" if t["id"] == tab else " ", t["id"][:8], t.get("title", "")[:60], t.get("url", "")[:100]) for t in ds) or "(chưa có tab nào%s)" % (" của ô chat này, mở bằng op=open url=..." if chat_hien_tai() else "")
        if op == "screenshot":
            t = await _trang_hien_tai()
            async with _Phien(t["webSocketDebuggerUrl"]) as p:
                f = await _chup(p)
            return "Ảnh chụp màn hình đã lưu: %s (ảnh gửi kèm ngay bên dưới để nhìn bố cục; nếu không thấy ảnh thì nói thật là chưa nhìn được, đừng đoán).\n\u27e6ANH:%s\u27e7" % (f, f)
        t = await _trang_hien_tai()
        async with _Phien(t["webSocketDebuggerUrl"]) as p:
            return await _thao_tac(op, a, p, t)
    except RuntimeError as e:
        _ghi_nk({"op": op, "ket_qua": "lỗi", "mo_ta": str(e)[:160]})
        return "LOI: %s" % e
    except Exception as e:  # noqa: BLE001
        _ghi_nk({"op": op, "ket_qua": "lỗi", "mo_ta": "%s: %s" % (type(e).__name__, str(e)[:140])})
        return "LOI: %s: %s" % (type(e).__name__, str(e)[:200])


async def _doi_tai(p: _Phien, toi_da: float = 15.0) -> None:
    t0 = time.time()
    await asyncio.sleep(0.6)
    while time.time() - t0 < toi_da:
        try:
            if await p.js("document.readyState", timeout=4) == "complete":
                break
        except RuntimeError:
            pass
        await asyncio.sleep(0.4)
    await asyncio.sleep(0.5)


async def _dan_ma(a: dict, p_dich: _Phien, t_dich: dict) -> str:
    """Chép một giá trị (mã API, token, đường dẫn MCP...) từ một ô hoặc khối chữ ở tab NGUỒN rồi dán vào ô của TISA BOT ở tab hiện tại.
    Giá trị đi thẳng từ trang này sang trang kia, KHÔNG BAO GIỜ trả về cho mô hình và không ghi vào nhật ký. Chỉ dán được vào trang của chính TISA BOT."""
    host_dich = urllib.parse.urlparse(t_dich.get("url", "")).netloc
    if not la_trang_cua_toi(host_dich):
        return ("BI_CHAN: dan_ma chỉ dán vào trang của chính TISA BOT (127.0.0.1, localhost hoặc tên miền anh đang dùng để mở TISA BOT). Tab hiện tại là %s. "
                "Chuyển sang tab TISA BOT (switch_tab), look để lấy số ô, rồi gọi lại." % (host_dich or "trống"))
    tu_tab = str(a.get("tu_tab") or "")
    try:
        tu_id, den_id = int(a.get("tu_id") or 0), int(a.get("id") or 0)
    except (TypeError, ValueError):
        tu_id = den_id = 0
    if not tu_tab or tu_id <= 0 or den_id <= 0:
        return "LOI: dan_ma cần tu_tab (mã tab nguồn, xem op=tabs), tu_id (số [n] ở tab nguồn, từ look) và id (số [n] của ô đích ở tab hiện tại)."
    hs_nguon = ""
    if a.get("tu_trinh_duyet"):
        xn = tim_ho_so(str(a.get("tu_trinh_duyet")))
        if not xn:
            return "LOI: không có trình duyệt nguồn \"%s\"." % a.get("tu_trinh_duyet")
        hs_nguon = xn["id"]
    ds = await asyncio.to_thread(_trang_dang_co, hs_nguon)
    nguon = next((x for x in ds if x["id"].startswith(tu_tab)), None)
    if not nguon:
        return "LOI: không thấy tab nguồn %s (xem op=tabs)." % tu_tab
    if nguon["id"] == t_dich["id"] and not hs_nguon:
        return "LOI: tab nguồn và tab đích trùng nhau."
    async with _Phien(nguon["webSocketDebuggerUrl"]) as ps:
        gia_tri = await ps.js("""(() => { const e = (window.__tisa && window.__tisa.marks || [])[%d - 1]; if (!e) return null;
          const v = (e.value !== undefined && String(e.value) !== '') ? e.value : (e.innerText || e.textContent || ''); return String(v).trim(); })()""" % tu_id)
    if not gia_tri:
        return "LOI: không đọc được giá trị ở ô [%d] của tab nguồn (số có thể đã cũ: look lại tab nguồn)." % tu_id
    if len(gia_tri) > 6000:
        return "LOI: giá trị dài bất thường (%d ký tự), không dán." % len(gia_tri)
    nc = await _ngu_canh_phan_tu(p_dich, den_id)
    if nc.get("loi"):
        return "LOI: " + nc["loi"]
    if nc.get("tag") not in ("input", "textarea"):
        return "LOI: ô đích [%d] không phải ô nhập." % den_id
    if re.search(r"login|dang-nhap|signin|auth", t_dich.get("url", ""), re.I) or nc.get("ac") in ("current-password", "new-password"):
        return "BI_CHAN: đây là trang đăng nhập TISA BOT, không dán mã vào đây. Anh tự đăng nhập, rồi mở đúng trang kết nối."
    await _chuot(p_dich, nc["x"], nc["y"], "dán mã (ẩn)")
    await p_dich.js("""(() => { const e = document.activeElement; if (e) { if (e.select) e.select(); document.execCommand('selectAll'); document.execCommand('delete'); } })()""", timeout=5)
    await p_dich.gui("Input.insertText", {"text": gia_tri})
    _ghi_nk({"op": "dan_ma", "ket_qua": "ok", "mo_ta": "Dán mã (%d ký tự, ẩn) từ %s vào TISA BOT" % (len(gia_tri), urllib.parse.urlparse(nguon.get("url", "")).netloc),
             "ten": nc.get("ten", ""), "host": host_dich})
    return "Đã chuyển %d ký tự (giá trị được giấu, em không nhìn thấy) vào ô [%d] \"%s\". Bấm nút Lưu hoặc Kiểm tra của TISA BOT để hoàn tất." % (len(gia_tri), den_id, nc.get("ten", ""))


_KEYCHAIN_CAM = {"mo-khoa"}      # mật khẩu mở khóa máy: chỉ anh tự thêm bằng lệnh security, AI không bao giờ ghi mục này


async def _luu_keychain(a: dict, t_nguon: dict) -> str:
    """Chép một giá trị (khóa API, client secret, refresh token) từ ô hoặc khối chữ ở tab NGUỒN thẳng vào macOS Keychain, mục tisa-bot-<ten>.
    Giá trị đi từ trang vào Keychain, KHÔNG BAO GIỜ trả về cho mô hình, không vào nhật ký, không vào tệp. truong=<khóa> thì gộp vào JSON của mục đó
    (ví dụ ten=drive-client truong=client_id rồi truong=client_secret). Cần anh duyệt (trừ khi đang Toàn quyền)."""
    import re as _re
    ten = str(a.get("ten") or "").strip().lower()
    truong = str(a.get("truong") or "").strip()
    if not _re.fullmatch(r"[a-z0-9-]{2,40}", ten) or ten in _KEYCHAIN_CAM:
        return "LOI: ten của mục Keychain chỉ gồm chữ thường, số, dấu gạch (ví dụ drive-client, bunny, heygen); mục mo-khoa bị cấm: mật khẩu máy anh tự thêm."
    if truong and not _re.fullmatch(r"[a-zA-Z0-9_]{1,40}", truong):
        return "LOI: truong không hợp lệ."
    tu_tab = str(a.get("tu_tab") or "")
    try:
        tu_id = int(a.get("tu_id") or 0)
    except (TypeError, ValueError):
        tu_id = 0
    if not tu_tab or tu_id <= 0:
        return "LOI: luu_keychain cần tu_tab (mã tab nguồn, op=tabs) và tu_id (số [n] của khối chứa giá trị, từ look) và ten."
    nc = {"host": "Keychain", "url": "", "tag": "", "ten": ("luu_keychain: tisa-bot-%s%s" % (ten, (" / " + truong) if truong else ""))[:100], "tieu_de": "keychain"}
    if muc_hien_tai() != "toan_quyen" and not dung_duyet(str(a.get("duyet_id") or ""), "luu_keychain", nc):
        k = xin_duyet("luu_keychain", nc, "Cất một khóa vào Keychain của máy (mục tisa-bot-%s)" % ten)
        _ghi_nk({"op": "luu_keychain", "ket_qua": "chờ duyệt", "mo_ta": "mục tisa-bot-" + ten, "ten": truong, "host": "Keychain"})
        return ("CAN_DUYET: Cất một khóa vào Keychain (mục tisa-bot-%s). Giá trị không hiện ra. Anh phải bấm Duyệt trong TISA BOT; gọi lại đúng lệnh này với duyet_id=\"%s\" sau khi anh duyệt." % (ten, k))
    ds = await asyncio.to_thread(_trang_dang_co)
    nguon = next((x for x in ds if x["id"].startswith(tu_tab)), None)
    if not nguon:
        return "LOI: không thấy tab nguồn %s (xem op=tabs)." % tu_tab
    async with _Phien(nguon["webSocketDebuggerUrl"]) as ps:
        gia_tri = await ps.js("""(() => { const e = (window.__tisa && window.__tisa.marks || [])[%d - 1]; if (!e) return null;
          const v = (e.value !== undefined && String(e.value) !== '') ? e.value : (e.innerText || e.textContent || ''); return String(v).trim(); })()""" % tu_id)
    if not gia_tri:
        return "LOI: không đọc được giá trị ở ô [%d] của tab nguồn (look lại tab nguồn)." % tu_id
    if len(gia_tri) > 6000:
        return "LOI: giá trị dài bất thường (%d ký tự), không cất." % len(gia_tri)
    import tisa_keychain as KC
    dich_vu = "tisa-bot-" + ten
    if truong:
        try:
            d = json.loads(KC.doc(dich_vu) or "{}")
            if not isinstance(d, dict):
                d = {}
        except ValueError:
            d = {}
        d[truong] = gia_tri
        ok = KC.luu(dich_vu, json.dumps(d))
    else:
        ok = KC.luu(dich_vu, gia_tri)
    gia_tri = ""
    _ghi_nk({"op": "luu_keychain", "ket_qua": "ok" if ok else "lỗi", "mo_ta": "Cất 1 giá trị (ẩn) vào Keychain mục %s%s" % (dich_vu, (" trường " + truong) if truong else ""), "ten": truong, "host": "Keychain"})
    return ("Đã cất giá trị (ẩn, em không nhìn thấy) vào Keychain, mục %s%s." % (dich_vu, (" trường " + truong) if truong else "")) if ok else "LOI: không ghi được vào Keychain (máy khóa Keychain, hoặc không phải macOS)."


async def _gui_live(a: dict, p: "_Phien", t: dict) -> str:
    """(V4.73) op=gui_live text=... [tra_loi_cho="12,15"]: gõ MỘT bình luận vào ô bình luận của trang live đang mở rồi gửi.
    Xin duyệt một lần cho đúng câu này (theo mức tự động), rồi đi đúng đường gõ + Enter có giãn cách, trần gửi và bắt cảnh báo hạn chế."""
    import tisa_truc_live as TL
    text = re.sub(r"\s+", " ", str(a.get("text") or "")).strip()
    if not text:
        return "LOI: op=gui_live cần text=<câu bình luận>."
    url, host = str(t.get("url") or ""), urllib.parse.urlparse(str(t.get("url") or "")).netloc
    tran = _vuot_tran_mxh(host)
    if tran:
        return tran
    o = await p.js(TL.JS_O_BINH_LUAN, timeout=8) or {}
    nen = str(o.get("nen") or "")
    if not nen:
        return "KHONG_PHAI_LIVE: tab đang mở không phải trang TikTok, Facebook hay YouTube. Mở trang live rồi gửi lại."
    gh = TL.GIOI_HAN_CHU.get(nen, 1000)
    if len(text) > gh:
        return "LOI: bình luận live %s tối đa %d ký tự, câu này %d ký tự. CHƯA gửi. Viết ngắn lại rồi gửi lại." % (nen, gh, len(text))
    if o.get("loi") == "khung_yt":
        return ("LOI: YouTube đặt ô chat trong khung nhúng của trang xem video nên em không gõ được ở đây. Mở khung chat riêng "
                "https://www.youtube.com/live_chat?is_popout=1&v=<mã video> (op=open), rồi gửi lại.")
    if o.get("loi"):
        return ("KHONG_THAY_O_BINH_LUAN: không thấy ô gõ bình luận live (live chưa cho bình luận, tài khoản chưa đăng nhập, chủ live tắt bình luận, hoặc giao diện vừa đổi). "
                "CHƯA gửi gì. Gọi op=look xem trang; thấy ô thì dùng op=type id=<ô> text=... rồi op=press key=Enter.")
    nc = await _ngu_canh_phan_tu(p, 1)
    if nc.get("loi"):
        return "LOI: " + nc["loi"]
    nc_gui = {"host": host, "url": url, "tieu_de": t.get("title", ""), "tag": "", "ten": "Gửi bình luận live: " + text[:70], "gui": "Gửi", "captcha": nc.get("captcha")}
    kq = _chan_neu_can("gui_live", nc_gui, str(a.get("duyet_id") or ""))
    if kq:
        return kq
    tok = _BO_QUA_DUYET.set(True)
    try:
        r1 = await _thao_tac("type", {"id": 1, "text": text}, p, t)
        if not r1.startswith("Đã gõ"):
            return r1
        r2 = await _thao_tac("press", {"key": "Enter"}, p, t)
    finally:
        _BO_QUA_DUYET.reset(tok)
    if not r2.startswith("Đã nhấn"):
        return r2
    TL.nho_da_gui(nen, text)
    with TL._khoa:
        so = TL.SoCa(DIR_LIVE, TL.khoa_ca(url, nen))
        so.d.setdefault("nen", nen)
        n = so.danh_dau_tra_loi(TL._doc_so_ds(a.get("tra_loi_cho")), text)
        so.luu()
    _ghi_nk({"op": "gui_live", "ket_qua": "ok", "ten": text[:80], "host": host})
    return ("Đã gửi bình luận live (%d ký tự)%s." % (len(text), ", đánh dấu đã trả lời %d bình luận" % n if n else "")) + r2[len("Đã nhấn Enter."):]


async def _dien_bieu_mau(a: dict, p: _Phien, t: dict) -> str:
    """op=dien_bieu_mau cac_o=[{id, text | value | chon}]: điền nhiều ô MỘT lượt, mỗi ô đi đúng đường an toàn của type/select/click, đọc lại từng ô.
    Không bao giờ bấm nút gửi. Gặp bước cần anh (mật khẩu, duyệt) thì dừng tại đó và nói đã làm tới đâu."""
    ds = BM.cac_o(a)
    if not ds:
        return "LOI: op=dien_bieu_mau cần cac_o=[{\"id\": 3, \"text\": \"...\"}, {\"id\": 5, \"value\": \"mục trong danh sách\"}, {\"id\": 7, \"chon\": true}] (id lấy từ tisa_browser_look op=bieu_mau)."
    dong, dung, hong = [], 0, 0
    for k, o in enumerate(ds):
        with _khoa:
            if _tt["dung"]:
                dong.append("DA_DUNG: Anh đã bấm Dừng ngay.")
                break
        i = int(o.get("id") or 0) if str(o.get("id") or "").strip().isdigit() else 0
        cho_chon = False
        b = {"id": i, "_ai": True, "sua": bool(o.get("sua") or a.get("sua")), "ly_do": o.get("ly_do") or a.get("ly_do") or "", "duyet_id": a.get("duyet_id") or ""}
        nc = await _ngu_canh_phan_tu(p, i) if i > 0 else {"loi": "thiếu id"}
        if nc.get("loi"):
            kq = "LOI: " + nc["loi"]
        elif nc.get("kieu") == "file":
            kq = "LOI: ô tải tệp thì dùng op=upload id=%d path=..." % i
        elif nc.get("chon") is not None:
            muon = o.get("chon", o.get("value", o.get("text", True)))
            b["chon"] = str(muon).strip().lower() not in ("false", "0", "không", "khong", "off", "bỏ", "bo", "")
            kq = await _thao_tac("click", b, p, t)
        elif nc.get("tag") == "select" or (nc.get("tag") not in ("input", "textarea") and nc.get("vai") in ("combobox", "listbox")):
            b["value"] = str(o.get("value") if o.get("value") is not None else o.get("text") or "")
            kq = await _thao_tac("select", b, p, t)
        elif nc.get("tag") not in ("input", "textarea", "") and nc.get("vai") not in ("textbox", "searchbox", "spinbutton"):
            kq = "LOI: [%d] không phải ô nhập (đó là %s \"%s\"). Xem lại op=bieu_mau." % (i, nc.get("tag"), str(nc.get("ten") or "")[:50])
        else:
            b["text"] = str(o.get("text") if o.get("text") is not None else o.get("value") or "")
            kq = await _thao_tac("type", b, p, t)
            if nc.get("xo") and kq.startswith("Đã gõ"):
                async def bam(bx, by, bten):
                    await _chuot(p, int(bx), int(by), bten)
                cach, bao = await BM.chon_goi_y(p, i, b["text"], bam)
                if cach == "chon":
                    kq = "Đã chọn đúng dòng gợi ý." + bao
                elif cach == "can_chon":
                    cho_chon = True
        ten = str(nc.get("nhan_o") or nc.get("ten") or "")[:60]
        on = kq.startswith(("O_DUNG_ROI", "Đã chọn", "Mục ")) or ("ĐÚNG" in kq and kq.startswith("Đã gõ")) or (kq.startswith("Đã bấm") and nc.get("chon") is not None) or kq.startswith("GIU_NGUYEN")
        on = on and not cho_chon
        dung, hong = dung + (1 if on else 0), hong + (0 if on else 1)
        dong.append("%s [%d] %s: %s" % ("✓" if on else "✗", i, ten, kq))
        if cho_chon:          # danh sách đang xổ che các ô dưới: phải chọn dòng trước, điền tiếp lúc này là gõ nhầm ô
            dong.append("CHỌN DÒNG GỢI Ý TRƯỚC (op=click id=<số dòng>), rồi gọi tiếp op=dien_bieu_mau cho các ô còn lại%s." % (": " + ", ".join("[%s]" % z.get("id") for z in ds[k + 1:]) if k + 1 < len(ds) else ""))
            break
        if kq.startswith(("CAN_DUYET", "CAN_NGUOI_DUNG", "BI_CHAN", "DA_DUNG", "BI_CHE", "TRAN_GUI")):
            if k + 1 < len(ds):
                dong.append("(dừng ở đây, còn %d ô chưa điền)" % (len(ds) - k - 1))
            break
    _ghi_nk({"op": "dien_bieu_mau", "ket_qua": "%d đúng, %d cần xem" % (dung, hong), "mo_ta": "%d ô" % len(ds), "host": urllib.parse.urlparse(str(t.get("url") or "")).netloc})
    return ("Điền biểu mẫu: %d ô đúng%s. Ô có dấu ✓ là XONG, không điền lại.\n" % (dung, ", %d ô cần xem lại" % hong if hong else "")) + "\n".join(dong)


async def bieu_mau() -> str:
    """op=bieu_mau: đọc cả biểu mẫu (kể cả phần chưa cuộn tới): nhãn, hướng dẫn, bắt buộc, đang có gì, chọn trong danh sách nào, trang báo lỗi gì."""
    t = await _trang_hien_tai()
    async with _Phien(t["webSocketDebuggerUrl"]) as p:
        d = await p.js(BM.JS_BIEU_MAU.replace("CAPTCHA_JS", _CAPTCHA_JS))
    if phan_loai({"host": urllib.parse.urlparse(str(d.get("url") or "")).netloc, "url": str(d.get("url") or "")})[0] == "chan":
        return "TRANG BỊ CHẶN: ngân hàng, ví, cổng thanh toán hoặc sàn coin. Mọi thao tác ở đây do anh tự làm."
    return BM.bieu_mau_chu(d, chat_hien_tai(), _che)


async def _thao_tac(op: str, a: dict, p: _Phien, t: dict) -> str:
    duyet_id = str(a.get("duyet_id") or "")
    if op == "gui_live":
        return await _gui_live(a, p, t)
    if op == "dien_bieu_mau":
        return await _dien_bieu_mau(a, p, t)
    if op in ("click", "type", "select", "upload"):
        i = int(a.get("id") or 0)
        if i <= 0 and op == "click" and a.get("x") is not None and a.get("y") is not None:
            nc = {"host": urllib.parse.urlparse(t.get("url", "")).netloc, "url": t.get("url", ""), "tag": "", "ten": str(a.get("ly_do") or "bấm theo tọa độ"), "tieu_de": t.get("title", "")}
            nc["captcha"] = bool(await p.js(_CAPTCHA_JS))
            x, y = int(a["x"]), int(a["y"])
        else:
            if i <= 0:
                return "LOI: thiếu id (số trong ngoặc vuông của tisa_browser_look)."
            nc = await _ngu_canh_phan_tu(p, i)
            if nc.get("loi"):
                return "LOI: " + nc["loi"]
            x, y = nc["x"], nc["y"]
            if a.get("_ai") and op in ("click", "type", "select"):
                tc = _tu_choi_bam(nc, i)
                if tc:
                    return tc
        if op == "type" and nc.get("tag") not in ("input", "textarea", "") and not str(a.get("text") or ""):
            return "LOI: thiếu text."
        loai_op = "type" if op == "type" else op
        if op == "type" and nc.get("tag") in ("input", "textarea"):
            nc2 = dict(nc, gui="")            # gõ chữ không bị coi là gửi; chỉ chặn ô bí mật
            kq = _chan_neu_can("type", nc2, duyet_id) if (phan_loai(nc2)[0] in ("bi_mat", "chan") or muc_hien_tai() == "hoi_het") else None
        else:
            kq = _chan_neu_can(loai_op, nc, duyet_id)
        if kq:
            return kq
        if op == "click":
            gui_mxh = bool(_host_mxh(nc.get("host", "")) and _NUT_GUI_MXH.match(str(nc.get("ten") or "")))
            if gui_mxh:
                tran = _vuot_tran_mxh(nc.get("host", ""))
                if tran:
                    return tran
                await _gian_cach_gui_mxh(nc.get("host", ""))
                _ghi_gui_mxh(nc.get("host", ""))
            if a.get("_ai") and a.get("chon") is not None and nc.get("chon") is not None and bool(a["chon"]) == bool(nc["chon"]):
                return "O_DUNG_ROI: \"%s\" %s rồi, em không bấm lại." % (str(nc.get("nhan_o") or nc.get("ten") or "")[:80], "đang được chọn" if nc["chon"] else "đang bỏ chọn")
            await _chuot(p, x, y, str(nc.get("ten") or nc.get("nhan_o") or "bấm")[:50])
            await _doi_tai(p, 5)
            _ghi_nk({"op": "click", "ket_qua": "ok", "ten": nc.get("ten", ""), "host": nc.get("host", "")})
            canh = await _canh_bao_han_che(p, nc.get("host", "")) if gui_mxh else ""
            tt = ""
            if i > 0 and nc.get("chon") is not None:
                d2 = await BM.doc_lai(p, i)
                if d2.get("chon") is not None:
                    tt = " Giờ mục này %s." % ("ĐANG CHỌN" if d2["chon"] else "chưa chọn")
            sau = await _sau_thao_tac(p, nc.get("url", ""), nc.get("tieu_de", ""))
            if tt and "Vẫn ở trang cũ" in sau:
                sau = ""
            return ("Đã bấm [%s] \"%s\"." % (i or "%d,%d" % (x, y), (nc.get("nhan_o") if tt else "") or nc.get("ten", "") or nc.get("nhan_o", ""))) + tt + sau + canh
        if op == "type":
            if a.get("_ai"):
                tc = BM.truoc_khi_go(chat_hien_tai(), nc, str(a.get("text") or ""), a)
                if tc:
                    _ghi_nk({"op": "type", "ket_qua": tc.split(":", 1)[0].lower(), "ten": str(nc.get("nhan_o") or nc.get("ten") or "")[:80], "host": nc.get("host", "")})
                    return tc
            await _chuot(p, x, y, "gõ: " + str(a.get("text") or "")[:30])
            o_soan = nc.get("tag") not in ("input", "textarea")
            if o_soan:
                await asyncio.sleep(0.25)          # ô soạn (Draft.js, Lexical) cần một nhịp để nhận con trỏ sau khi bấm
                loai_o = await p.js("(() => { const e = " + _JS_DANG_CHON + "; if (!e) return ''; if (e.isContentEditable) return 'soan'; "
                                    "const t = (e.tagName || '').toLowerCase(); return (t === 'input' || t === 'textarea' || t === 'iframe') ? 'nhap' : ''; })()", timeout=5)
                if loai_o == "nhap":
                    o_soan = False                 # bấm vào khung bọc, con trỏ vào ô nhập thường: gõ như ô nhập
                elif loai_o != "soan":
                    return ("LOI: bấm vào [%s] nhưng con trỏ không vào ô gõ chữ nào (ô có thể đang bị che hoặc chưa mở). CHƯA gõ gì. Gọi op=tim chu=\"Viết bình luận\" (hoặc chữ "
                            "trong ô) hay op=look để lấy đúng số của ô rồi gõ lại." % i)
            elif a.get("_ai") and not await BM.vao_o(p, i):
                return "LOI: bấm vào ô [%s] \"%s\" nhưng con trỏ không vào ô đó, nên CHƯA gõ gì (gõ lúc này là nhầm sang ô khác). Gọi op=look xem trang đang hiện gì đè lên." % (i, nc.get("nhan_o") or nc.get("ten", ""))
            if a.get("xoa", True):
                if o_soan:
                    if await p.js(_JS_CHON_HET_O_SOAN, timeout=5):
                        for kieu in ("keyDown", "keyUp"):
                            await p.gui("Input.dispatchKeyEvent", {"type": kieu, "key": "Backspace", "code": "Backspace", "windowsVirtualKeyCode": 8})
                        await asyncio.sleep(0.2)
                else:
                    await p.js("""(() => { const e = document.activeElement; if (e) { if (e.select) e.select(); document.execCommand('selectAll'); document.execCommand('delete'); } })()""", timeout=5)
            text = str(a.get("text") or "")
            for khuc in [text[k:k + 40] for k in range(0, len(text), 40)] or [""]:
                if khuc:
                    await p.gui("Input.insertText", {"text": khuc})
                await asyncio.sleep(random.uniform(0.04, 0.16))
            if o_soan and _gon_chu(text):
                await asyncio.sleep(0.3)
                hien = await p.js(_JS_CHU_O_SOAN, timeout=5)
                if hien is not None and _gon_chu(text)[:30] not in _gon_chu(hien):
                    _ghi_nk({"op": "type", "ket_qua": "lỗi", "ten": nc.get("ten", ""), "host": nc.get("host", ""), "mo_ta": "ô không nhận chữ"})
                    return ("LOI: đã gõ %d ký tự nhưng ô [%s] không nhận đủ chữ (trong ô hiện có: \"%s\"). CHƯA gửi gì. Gọi op=look xem ô, bấm lại đúng ô soạn rồi gõ lại; "
                            "không nhấn Enter hay bấm Gửi khi ô chưa có đúng nội dung." % (len(text), i, _che(str(hien).strip())[:120]))
            _ghi_nk({"op": "type", "ket_qua": "ok", "ten": nc.get("ten", ""), "host": nc.get("host", ""), "mo_ta": "gõ %d ký tự" % len(text)})
            if a.get("enter"):
                return "Đã gõ %d ký tự vào [%s]. Muốn gửi thì gọi op=press key=Enter (có thể cần duyệt)." % (len(text), i)
            bao = ""
            if not o_soan and nc.get("tag") in ("input", "textarea") and a.get("_ai"):
                _, bao = await BM.sau_khi_go(p, i, nc, text, chat_hien_tai(), noi_them=not a.get("xoa", True))
            return "Đã gõ %d ký tự vào [%s] \"%s\"." % (len(text), i, nc.get("nhan_o") or nc.get("ten", "")) + _che(bao)
        if op == "select":
            async def bam(bx, by, bten):
                await _chuot(p, int(bx), int(by), bten)
            ok, bao = await BM.chon(p, i, str(a.get("value") or a.get("text") or ""), nc, bam)
            _ghi_nk({"op": "select", "ket_qua": "ok" if ok else "không thấy", "ten": nc.get("nhan_o") or nc.get("ten", ""), "host": nc.get("host", "")})
            return _che(bao)
        if op == "upload":
            f = Path(str(a.get("path") or "")).expanduser()
            if not f.is_file():
                return "LOI: không thấy tệp %s" % f
            obj = await p.js("(window.__tisa.marks || [])[%d - 1]" % i, tham_chieu=True)
            await p.gui("DOM.setFileInputFiles", {"files": [str(f)], "objectId": obj["objectId"]})
            _ghi_nk({"op": "upload", "ket_qua": "ok", "ten": f.name, "host": nc.get("host", "")})
            return "Đã chọn tệp %s vào ô tải lên [%d]." % (f.name, i)
    if op == "dan_ma":
        return await _dan_ma(a, p, t)
    if op == "luu_keychain":
        return await _luu_keychain(a, t)
    if op == "press":
        key = str(a.get("key") or "Enter")
        ctx = await p.js("""(() => { const e = document.activeElement || document.body; const f = e.closest && e.closest('form,[role=dialog],dialog');
          const nut = f ? [...f.querySelectorAll('button[type=submit],input[type=submit],button:not([type]),[role=button]')].map(b => (b.innerText || b.value || '').trim()).filter(Boolean).slice(0, 4).join(' | ') : '';
          return {tag: (e.tagName || '').toLowerCase(), kieu: e.type || '', ac: e.autocomplete || '', ten: (e.getAttribute && e.getAttribute('aria-label')) || e.name || '', gui: nut,
            host: location.host, url: location.href, tieu_de: document.title, captcha: %s}; })()""" % _CAPTCHA_JS)
        if key == "Enter":
            kq = _chan_neu_can("press_enter", dict(ctx, ten=ctx.get("gui") or ctx.get("ten")), duyet_id)
            if kq:
                return kq
        gui_mxh = key == "Enter" and bool(_host_mxh(ctx.get("host", ""))) and ctx.get("tag") != "input"     # Enter trong ô soạn bình luận/tin nhắn = gửi; ô tìm kiếm thì không
        if gui_mxh:
            tran = _vuot_tran_mxh(ctx.get("host", ""))
            if tran:
                return tran
            await _gian_cach_gui_mxh(ctx.get("host", ""))
            _ghi_gui_mxh(ctx.get("host", ""))
        ma, ky_tu = _PHIM.get(key, (0, key if len(key) == 1 else ""))
        for kieu in ("keyDown", "keyUp"):
            await p.gui("Input.dispatchKeyEvent", {"type": kieu, "key": key, "code": key, "windowsVirtualKeyCode": ma, "text": ky_tu if kieu == "keyDown" else ""})
        await _doi_tai(p, 5)
        _ghi_nk({"op": "press", "ket_qua": "ok", "ten": key, "host": ctx.get("host", "")})
        canh = await _canh_bao_han_che(p, ctx.get("host", "")) if gui_mxh else ""
        return ("Đã nhấn %s." % key) + await _sau_thao_tac(p, ctx.get("url", ""), ctx.get("tieu_de", "")) + canh
    if op == "scroll":
        huong = str(a.get("huong") or a.get("direction") or "down").lower()
        px = int(a.get("px") or 600)
        await p.gui("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": 400, "y": 300, "deltaX": 0, "deltaY": px if huong in ("down", "xuong") else -px})
        await asyncio.sleep(0.5)
        _ghi_nk({"op": "scroll", "ket_qua": "ok", "ten": huong})
        return "Đã cuộn %s %dpx. Gọi look để thấy phần mới." % (huong, px)
    if op in ("back", "forward", "reload"):
        h = await p.gui("Page.getNavigationHistory")
        await _canh_roi_trang(p)               # trang có bài soạn dở: tự đồng ý hộp "Rời khỏi trang?", không để tab đứng
        if op == "reload":
            await p.gui("Page.reload")
        else:
            i = h["currentIndex"] + (-1 if op == "back" else 1)
            if i < 0 or i >= len(h["entries"]):
                return "LOI: không còn trang để %s." % op
            await p.gui("Page.navigateToHistoryEntry", {"entryId": h["entries"][i]["id"]})
        await _doi_tai(p)
        return "Đã %s. Gọi look để xem trang." % op
    if op == "wait":
        ms = min(max(int(a.get("ms") or 1500), 200), 15000)
        cho = str(a.get("text") or "")
        t0 = time.time()
        while True:
            await asyncio.sleep(0.5)
            if cho and cho.lower() in str(await p.js("document.body ? document.body.innerText : ''", timeout=5)).lower():
                return "Thấy chữ \"%s\" trên trang." % cho
            if time.time() - t0 >= ms / 1000:
                return "Đã chờ %.1f giây%s." % (ms / 1000, (" nhưng chưa thấy chữ \"%s\"" % cho) if cho else "")
    if op == "wait_user":
        ly_do = str(a.get("ly_do") or "làm bước cần anh")[:600]
        toi_da = min(max(int(a.get("giay") or 180), 10), 600)
        cho = str(a.get("text") or "")
        url0 = t.get("url", "")
        with _khoa:
            _tt["cho_nguoi"] = {"ly_do": ly_do, "luc": time.time()}
        _ghi_nk({"op": "wait_user", "ket_qua": "đang chờ anh", "mo_ta": ly_do, "host": urllib.parse.urlparse(url0).netloc})
        try:      # (18/11/2026) báo anh một tin ngắn (dashboard, Zalo) để anh làm giúp dù đang ở xa máy
            import tisa_bao_anh
            tisa_bao_anh.bao("TISA BOT đang chờ anh trên trình duyệt: %s. Anh làm giúp em rồi em tự làm tiếp." % ly_do)
        except Exception:  # noqa: BLE001
            pass
        try:
            t0 = time.time()
            while time.time() - t0 < toi_da:
                await asyncio.sleep(1.5)
                with _khoa:
                    if _tt["dung"]:
                        return "DA_DUNG: Anh đã bấm Dừng ngay."
                    if _tt.pop("nguoi_xong", False):          # (V3.04) anh bấm "Tôi làm xong rồi" ở cửa sổ trợ lý nổi
                        return "Anh báo đã làm xong (bấm Tôi làm xong rồi). Gọi look để kiểm tra trang."
                try:
                    now = await p.js("({u: location.href, t: document.body ? document.body.innerText.slice(0, 6000) : ''})", timeout=5)
                except RuntimeError:
                    continue
                if cho and cho.lower() in now["t"].lower():
                    return "Anh đã làm xong (thấy chữ \"%s\"). Gọi look để xem trang." % cho
                if not cho and now["u"] != url0 and time.time() - t0 > 4:
                    return "Trang đã đổi sang %s, có vẻ anh đã làm xong. Gọi look để kiểm tra." % now["u"][:120]
            return "HET_GIO: Chờ %d giây mà chưa thấy anh làm xong. Hỏi anh lại trong khung chat." % toi_da
        finally:
            with _khoa:
                _tt["cho_nguoi"] = None
    if op == "new_tab":
        url = str(a.get("url") or "about:blank")
        await _tab_moi(url)
        _ghi_nk({"op": "new_tab", "ket_qua": "ok", "mo_ta": url[:120]})
        return "Đã mở tab mới. Gọi look để xem."
    if op == "switch_tab":
        k = str(a.get("tab") or "")
        ds = await asyncio.to_thread(_trang_dang_co)
        m = next((x for x in ds if x["id"].startswith(k)), None)
        if not m:
            return "LOI: không thấy tab %s (xem op=tabs)." % k
        chu = chu_cua_tab(m["id"])
        if chat_hien_tai() and chu and chu != chat_hien_tai():
            return "LOI: tab %s là của ô chat khác. Mỗi ô chat chỉ làm trên tab của mình: mở tab mới bằng op=open url=..." % k
        _dat_tab(m["id"])
        with _khoa:
            if a.get("xac_nhan"):
                _tt.setdefault("tab_xac_nhan", set()).add(m["id"])
        sai = _tab_sai_ho_so(m["id"])
        if sai:
            _dat_tab("")
            return sai + " (Nếu anh xác nhận tab này đúng hồ sơ thì gọi lại switch_tab kèm xac_nhan=true.)"
        if a.get("hien"):          # chỉ khi anh muốn XEM tab đó (hien=true) mới lật tab trên màn hình
            async with _Phien(await _ws_url_trinh_duyet()) as b:
                await b.gui("Target.activateTarget", {"targetId": m["id"]})
        return "Đã chuyển sang làm việc ở tab %s (tab anh đang xem KHÔNG bị đổi; AI vẫn thao tác được tab này dù nó đang bị che hay ở sau tab khác)." % m.get("title", "")[:50]
    if op == "close_tab":
        async with _Phien(await _ws_url_trinh_duyet()) as b:
            await b.gui("Target.closeTarget", {"targetId": t["id"]})
        _dat_tab("")
        return "Đã đóng tab."
    return "LOI: op không hợp lệ: %s" % op


# ---------------------------------------------------------------- trạng thái cho bảng điều khiển
_DAU_PHIEN = {"c_user", "xs", "sessionid", "sid", "ssid", "auth_token", "li_at", "oauth_token", "session", "token", "access_token", "zpsid", "zpw_sek", "sapisid", "__secure-1psid", "login"}


def _tt_ho_so(y: dict) -> str:
    if y.get("loai") == "ngoai":
        return "trình duyệt anh đang mở TISA BOT, có sẵn các tài khoản anh đã đăng nhập; %s" % ("đã nối" if _kn(y["id"]).song else "chưa nối (lần đầu làm việc Chrome sẽ hỏi anh Cho phép)")
    return ("đang mở" if _cong_mo(y["cong"]) else "chưa mở") + (", chạy ngầm" if y.get("ngam") else "")


def _dong_hs(x: dict) -> dict:
    d = {"id": x["id"], "ten": x["ten"], "nhap_tu": (x.get("nhap_tu") or {}).get("ten_nguon", "")}
    if x.get("loai") == "ngoai":
        import tisa_browser_ngoai as N
        n = N.trang_thai(x.get("trinh") or "chrome")
        d.update(loai="ngoai", trinh=n["trinh"], ten_trinh=n["ten_trinh"], tinh_trang=n["tinh_trang"], dang_chay=n["tinh_trang"] == "da_noi", loi_noi=n["loi"] in ("CHUA_CHO_PHEP", "MAT_KET_NOI") or n["loi"].startswith("LOI"))
    else:
        d["dang_chay"] = _cong_mo(x["cong"])
    return d


def trang_thai(hs: str = "") -> dict:
    if hs:
        _HS.set(hs)
    mo = _cong_mo()
    out = {"dang_chay": mo, "chrome": Path(tim_chrome()).name if tim_chrome() else "", "dung": _tt["dung"], "hoso": _hs(), "muc": muc_hien_tai(), "muc_den": _tt["muc_den"],
           "cho_nguoi": _tt["cho_nguoi"], "trang": [], "cho_duyet": [], "cho_chon": [], "cho_dan": bool(dan_dang_cho()), "cho_ui": bool(ui_dang_cho()), "nhat_ky": doc_nk(14),
           "trang_tisa": ["http://127.0.0.1:%s" % os.getenv("TISA_PORT", "7777")] + ["https://" + h for h in sorted(_mien_toi) if h.split(":")[0] not in ("127.0.0.1", "localhost")],
           "ho_so_ds": [_dong_hs(x) for x in ds_ho_so()], "hoso_dang_dung": hs_dang_dung(), "hoso_xem": _hs(), "ten_xem": _ten_hs()}
    if mo:
        out["trang"] = [{"id": t["id"][:8], "tieu_de": t.get("title", "")[:70], "host": urllib.parse.urlparse(t.get("url", "")).netloc} for t in _trang_dang_co()][:8]
        out["khong_cua_so"] = not out["trang"]
    with _khoa:
        for k, v in _duyet.items():
            if v["trang_thai"] == "cho" and time.time() - v["luc"] < HIEU_LUC_DUYET:
                out["cho_duyet"].append({"id": k, "op": v["op"], "mo_ta": v["mo_ta"], "ten": v["ten"], "host": v["host"], "trang": v["trang"]})
        for k, v in _chon.items():
            if v["trang_thai"] == "cho" and time.time() - v["luc"] < HIEU_LUC_CHON:
                out["cho_chon"].append({"id": k, "ly_do": v["ly_do"], "trang": v["trang"]})
    return out


async def trang_da_dang_nhap(hs: str = "") -> list:
    """Tên miền có phiên đăng nhập (chỉ tên miền và số cookie, không bao giờ giá trị)."""
    if hs:
        _HS.set(hs)
    if not _cong_mo():
        return []
    try:
        ck = await _doc_cookie(False)
    except Exception:  # noqa: BLE001
        return []
    ds: dict = {}
    for c in ck:
        d = str(c.get("domain", "")).lstrip(".")
        ph = d.split(".")
        # com.vn, co.uk...: tên miền gốc gồm 3 phần (a.com.vn), không để chỉ còn "com.vn"
        goc = ".".join(ph[-3:]) if (len(ph) >= 3 and len(ph[-1]) == 2 and ph[-2] in ("com", "net", "org", "gov", "edu", "co", "ac")) else (".".join(ph[-2:]) if len(ph) >= 2 else d)
        e = ds.setdefault(goc, {"mien": goc, "so": 0, "phien": False})
        e["so"] += 1
        if str(c.get("name", "")).lower() in _DAU_PHIEN:
            e["phien"] = True
    return sorted(ds.values(), key=lambda x: (not x["phien"], -x["so"]))[:40]


async def dong_trinh_duyet(hs: str = "") -> dict:
    if hs:
        _HS.set(hs)
    if _ngoai():
        await _kn().ngat()       # Chrome của anh: chỉ ngắt kết nối, KHÔNG đóng Chrome
        _ghi_nk({"op": "dong", "ket_qua": "đã ngắt", "mo_ta": "Ngắt khỏi %s" % _ten_hs()})
        return {"ok": True}
    if not _cong_mo():
        return {"ok": True}
    try:
        async with _Phien(await _ws_url_trinh_duyet()) as b:
            await b.gui("Browser.close", timeout=5)
    except Exception:  # noqa: BLE001
        pass
    _ghi_nk({"op": "dong", "ket_qua": "đã đóng", "mo_ta": "Đóng %s" % _ten_hs()})
    return {"ok": True}


def dat_chay_ngam(ma: str, bat: bool) -> dict:
    """(V4.59) Bật/tắt chạy ngầm cho MỘT trình duyệt riêng của TISA: lần bật sau trình duyệt chạy không cửa sổ (đăng nhập giữ nguyên vì cùng hồ sơ).
    Chrome thật của anh không chạy ngầm được (đó là cửa sổ Chrome anh đang dùng). Không đóng trình duyệt đang mở: việc tiếp theo tự chuyển chế độ."""
    d = _doc_hs()
    x = next((y for y in d["ds"] if y["id"] == ma), None)
    if not x:
        return {"ok": False, "loi": "Không có trình duyệt này."}
    if x.get("loai") == "ngoai":
        return {"ok": False, "loi": "Chrome thật của anh luôn hiện cửa sổ, không chạy ngầm được. Muốn chạy ngầm, tạo một trình duyệt riêng của TISA rồi bật Chạy ngầm cho nó."}
    if x.get("khung"):
        return {"ok": True}         # trình duyệt của khung ô chat vốn đã chạy ngầm
    if bat:
        x["ngam"] = True
    else:
        x.pop("ngam", None)
    _luu_hs(d)
    _ghi_nk({"op": "ho_so", "ket_qua": "bật chạy ngầm" if bat else "tắt chạy ngầm", "mo_ta": "%s: %s" % (x["ten"], "chạy ngầm, không hiện cửa sổ" if bat else "hiện cửa sổ như thường")})
    return {"ok": True}


def _lenh_tao_trinh_duyet(a: dict) -> str:
    """(V4.73) op=tao_trinh_duyet ten=<tên>: tạo MỘT trình duyệt riêng của TISA cho một tài khoản (YouTube, TikTok, Facebook...). Đã có tên đó thì dùng lại.
    Chỉ tạo hồ sơ trống trên máy anh, không mở trang nào, không đăng nhập hộ."""
    ten = re.sub(r"\s+", " ", str(a.get("ten") or a.get("trinh_duyet") or "").strip())[:40]
    if not ten:
        return "LOI: thiếu ten (ví dụ ten=\"TikTok - Shop A\")."
    x = tim_ho_so(ten)
    if x and x.get("ten", "").lower() == ten.lower():
        return ("Đã có trình duyệt \"%s\" (%s), dùng lại cái này. Muốn làm việc bằng nó: op=doi_trinh_duyet trinh_duyet=\"%s\" (anh bấm Duyệt)." % (x["ten"], _tt_ho_so(x), x["ten"]))
    r = tao_ho_so(ten)
    if not r.get("ok"):
        return "LOI: " + str(r.get("loi") or "không tạo được trình duyệt.")
    return ("Đã tạo trình duyệt \"%s\" (hồ sơ trống, chưa đăng nhập). Bước tiếp: op=doi_trinh_duyet trinh_duyet=\"%s\" (anh bấm Duyệt), op=open trang đăng nhập, "
            "op=wait_user để anh tự đăng nhập trong cửa sổ hiện ra. Đăng nhập xong mới bật chạy ngầm: op=chay_ngam bat=true." % (r["ten"], r["ten"]))


def _lenh_chay_ngam(a: dict) -> str:
    """(V4.73) op=chay_ngam bat=true|false [trinh_duyet=<tên>]: bật/tắt chạy ngầm (không cửa sổ) cho một trình duyệt riêng của TISA. Bỏ trống trinh_duyet = trình duyệt đang dùng."""
    ten = str(a.get("trinh_duyet") or "").strip()
    x = tim_ho_so(ten) if ten else next((y for y in ds_ho_so() if y["id"] == hs_dang_dung()), None)
    if not x:
        return "LOI: không có trình duyệt \"%s\". Các trình duyệt hiện có: %s." % (ten, ", ".join(y["ten"] for y in ds_ho_so()))
    v = a.get("bat", True)
    bat = v if isinstance(v, bool) else str(v).strip().lower() not in ("false", "0", "tat", "tắt", "khong", "không", "no", "off")
    r = dat_chay_ngam(x["id"], bat)
    if not r.get("ok"):
        return "LOI: " + str(r.get("loi") or "không đổi được.")
    if bat:
        return ("Đã bật chạy ngầm cho \"%s\": lần mở sau trình duyệt chạy không cửa sổ, đăng nhập giữ nguyên. Cần anh đăng nhập lại hay giải xác minh thì "
                "op=chay_ngam bat=false trước để cửa sổ hiện ra." % x["ten"])
    return "Đã tắt chạy ngầm cho \"%s\": lần mở sau sẽ hiện cửa sổ để anh thấy và thao tác." % x["ten"]


def dang_chay_ngam(hs: str):
    """(V4.59) Trình duyệt riêng này đang mở ở chế độ chạy ngầm? True / False; None nếu chưa mở hoặc không biết được."""
    x = next((y for y in _doc_hs()["ds"] if y["id"] == hs), None)
    if not x or x.get("loai") == "ngoai" or not _cong_mo(int(x["cong"])):
        return None
    if hs in _CHE_DO_MO:
        return bool(_CHE_DO_MO[hs])
    if os.name == "nt":
        return None
    pid = _pid_cong(int(x["cong"]))
    if not pid:
        return None
    try:
        r = subprocess.run(["ps", "-o", "command=", "-p", str(pid)], capture_output=True, text=True, timeout=5)
        return "--headless" in (r.stdout or "")
    except Exception:  # noqa: BLE001
        return None


# ---------------------------------------------------------------- đăng ký vào hub và máy chủ
_MO_TA_NHIN = ("Trình duyệt riêng của TISA BOT trên máy anh (anh đăng nhập sẵn các trang). op=open url=... mở trang (tự bật cửa sổ nếu chưa mở); op=look xem trang hiện tại (bản gọn: "
               "chữ và danh sách nút, ô nhập đánh số [n]; chi_tiet=true thêm toạ độ, đường dẫn); TIẾT KIỆM TOKEN (V3.45): gặp BIỂU MẪU (từ 2 ô trở lên) thì op=bieu_mau: đọc MỌI ô kèm nhãn, hướng dẫn, bắt buộc, đang có gì, chọn trong danh sách nào, lỗi trang báo; đọc hiểu xong mới điền; biết cần nút/ô nào thì op=tim chu=\"Đăng\" [vai_tro=button] (tìm cả phần chưa cuộn tới, chỉ trả vài dòng [n], rẻ hơn look nhiều); sau click/press công cụ đã tóm tắt trang đổi gì, chỉ look lại khi thật cần; op=screenshot chụp màn hình; op=tabs liệt kê tab; op=status; op=profiles liệt kê các trình duyệt (mỗi cái đăng nhập tài khoản riêng, ví dụ Facebook 1, Facebook 2); chọn cái cần dùng bằng trinh_duyet=<tên hoặc số>. TRỰC LIVE (V4.73): op=doc_live [cho=15] [cu_phap=\"chốt|c \"] [da_tra_loi=\"12,15\"] đọc bình luận MỚI trên trang live đang mở (TikTok live, video live Facebook, khung chat YouTube), chờ tối đa cho giây, đã phân loại (chốt đơn, xin nhắn riêng, hỏi, chê, chào, rác), đánh số #, tự ghi sổ ca; gọi lặp lại để trực, chỉ trả bình luận chưa đọc; op=tong_ket_live tóm tắt ca (chốt đơn kèm SĐT, câu chưa trả lời) ra tệp .md. Dùng khi việc không có MCP hay API và phải thao tác trên "
               "web. Làm theo kỹ năng dq-trinh-duyet. Agent không nhập mật khẩu, mã xác thực, CAPTCHA, không thanh toán.")
_MO_TA_LAM = ("Điều khiển trình duyệt TISA như người thật. KHI ANH NÓI \"mở Google Chrome hồ sơ X\": gọi MỘT lệnh op=mo_chrome ho_so=<tên> [url=...] (ho_so đúng chữ menu hồ sơ Chrome, ví dụ Sang (TIÊU SANG QUẢNG CÁO)): nó mở ĐÚNG hồ sơ Chrome thật của anh, chọn làm trình duyệt đang dùng, chọn tab đó, cấp Toàn quyền 2 giờ sau khi anh duyệt; KHÔNG dùng doi_trinh_duyet sang trình duyệt riêng của TISA và KHÔNG mở Chrome mới. op=dien_bieu_mau cac_o=[{id,text}|{id,value}|{id,chon}] điền nhiều ô MỘT lượt, tự đọc lại từng ô (✓ = đúng rồi, KHÔNG điền lại; không tự bấm gửi); op=click id=n (hoặc x,y); op=type id=n text=... (tự bỏ qua nếu ô đã đúng, tự đọc lại sau khi gõ; ô đã có chữ khác thì phải kèm sua=true ly_do; xoa=false để gõ nối thêm); op=press key=Enter|Tab|Escape...; "
              "op=scroll huong=down|up px=600; op=select id=n value=... (cả danh sách <select> lẫn menu tự vẽ; khớp nhiều mục thì công cụ không đoán mà liệt kê); op=upload id=n path=...; op=wait ms=... text=...; op=wait_user ly_do=... (chờ anh đăng nhập, nhập mã, giải CAPTCHA); op=ui_tisa lenh=mo_the ten=<tên thẻ> [dich_vu] [truong] | chon_o truong=<nhãn ô> | bam nhan=<chữ trên nút> | xem (điều khiển thẳng giao diện TISA BOT: mở trang Kết nối, mở thẻ, chọn ô, bấm nút; KHÔNG cần chuột; kết quả chỉ là chữ nhãn, không có giá trị trong ô); op=dan_vao_tisa tu_tab=<mã tab nguồn> tu_id=<số khối mã> (dán mã vào Ô ĐANG ĐƯỢC CHỌN trong cửa sổ TISA BOT; trước đó dùng điều khiển máy tính click vào ô cần dán; giá trị em không nhìn thấy); op=dan_vao_tisa kieu=phien_trinh_duyet mien=google.com (lấy PHIÊN ĐĂNG NHẬP của chính trình duyệt đã chọn, dạng storage_state, dán vào ô đang chọn; cần anh duyệt; dùng cho kết nối đòi cookie phiên như NotebookLM, cần anh duyệt trừ khi đang Toàn quyền; KHÔNG chạy lệnh login mở trình duyệt khác); op=hoi_mo ly_do=... trang=[{ten,url,mo_ta}] (nếu trình duyệt TISA đang chạy và ĐÃ CÓ SẴN tab của đúng trang thì tự chuyển sang tab đó, tài khoản đã đăng nhập sẵn, không hỏi; chưa có tab thì hiện hộp cho anh CHỌN web và trình duyệt, rồi mở trong TAB MỚI; dùng trước khi mở một web mới của nền tảng, và luôn xem op=tabs trước để tận dụng tab đã đăng nhập); "
              "op=tao_trinh_duyet ten=<tên> (tạo trình duyệt riêng cho MỘT tài khoản mạng xã hội, ví dụ \"TikTok - Shop A\"); op=chay_ngam bat=true|false [trinh_duyet=<tên>] (bật chạy ngầm SAU KHI anh đã đăng nhập; cần anh thao tác thì tắt trước); "
              "op=gui_live text=... [tra_loi_cho=\"<số #>\"] (gửi MỘT bình luận vào ô bình luận của trang live đang mở: tự tìm ô, gõ, Enter, giãn cách, trần gửi, xin duyệt đúng câu đó theo mức tự động; TikTok tối đa 150 ký tự, YouTube 200; YouTube phải mở khung chat riêng live_chat?is_popout=1&v=...); op=luu_keychain tu_tab tu_id ten=<tên mục> [truong=<khóa JSON>] (cất khóa API/token từ trang nền tảng thẳng vào Keychain, giá trị không hiện ra; cần anh duyệt); op=dan_ma tu_tab=<mã tab nguồn> tu_id=<số ô nguồn> id=<số ô đích> (chép mã API, token từ trang nền tảng sang ô của TISA BOT mà em không nhìn thấy giá trị; chỉ dán vào trang TISA BOT); op=back|forward|reload|new_tab url|switch_tab tab|close_tab. Mọi lần bấm phải sau một lần look (số n chỉ đúng cho lần look gần nhất). Việc đăng, gửi, xóa, đổi bảo mật trả CAN_DUYET: "
              "xin anh duyệt rồi gọi lại với duyet_id. CHĂM KÊNH MẠNG XÃ HỘI (Facebook, TikTok, YouTube, Messenger): trả lời bình luận, tin nhắn, đăng bài như một nhân sự: đọc và phân loại "
              "trước, soạn câu trả lời, gõ rồi kiểm tra ô có đúng chữ mới gửi (op=type tự báo LOI nếu ô không nhận chữ, khi đó CHƯA gửi gì); mỗi lần gửi công cụ tự giãn cách vài giây; "
              "kết quả có NEN_TANG_BAO_LOI hoặc TRAN_GUI_MXH (đủ trần gửi giờ/ngày) thì dừng việc gửi trên nền tảng đó và báo anh, không thử lại, không đổi cách để vượt. TikTok: mở video bằng cách bấm từ trang hồ sơ hoặc "
              "TikTok Studio, mở thẳng đường dẫn video có thể bị TikTok trả 403. Facebook cá nhân: đăng bài, ảnh qua ô \"Bạn đang nghĩ gì?\" (op=upload vào ô chọn ảnh). "
              "Làm theo kỹ năng dq-trinh-duyet.")


def _ban_tay() -> str:
    """Hai việc của cùng cuộc gọi không được bấm chồng lên nhau trên một trang (tisa_mot_viec.giu_tay). "" = được làm."""
    try:
        import tisa_mot_viec
        import turn_context
        t = turn_context.current() or {}
        return tisa_mot_viec.giu_tay(chat_hien_tai(), str(t.get("chat_id") or t.get("session_id") or ""))
    except Exception:  # noqa: BLE001 - chỉ là lớp giữ trật tự, hỏng thì làm như cũ
        return ""


def dang_ky_hub(add, vault_root=None) -> None:
    async def _nhin(args):
        a = args or {}
        op = str(a.get("op") or "look").lower()
        if op not in ("open", "look", "screenshot", "tabs", "status", "profiles", "tim", "bieu_mau", "doc_live", "tong_ket_live"):
            return "LOI: op của tisa_browser_look chỉ là open, look, tim, bieu_mau, screenshot, tabs, status, profiles, doc_live, tong_ket_live. Thao tác bấm, gõ dùng tisa_browser_do."
        ban = _ban_tay() if op == "open" else ""
        return ban or await thuc_hien(op, a)

    async def _lam(args):
        a = args or {}
        op = str(a.get("op") or "").lower()
        if op in ("open", "look", "screenshot", "tabs", "status", "profiles", "tim", "bieu_mau", "doc_live", "tong_ket_live", ""):
            return "LOI: op của tisa_browser_do: dien_bieu_mau, click, type, press, scroll, select, upload, gui_live, dan_ma, wait, wait_user, hoi_mo, dan_vao_tisa, ui_tisa, doi_trinh_duyet, mo_chrome, tao_trinh_duyet, chay_ngam, luu_keychain, back, forward, reload, new_tab, switch_tab, close_tab. Đọc live: tisa_browser_look op=doc_live."
        ban = _ban_tay() if op in ("click", "type", "press", "select", "upload", "dien_bieu_mau", "back", "forward", "reload", "close_tab", "scroll") else ""
        return ban or await thuc_hien(op, dict(a, _ai=True))

    add("tisa_browser_look", _MO_TA_NHIN,
        {"op": {"type": "string", "description": "bieu_mau | tim | look | open | screenshot | tabs | status | profiles (mặc định look)"}, "url": {"type": "string"},
         "chu": {"type": "string", "description": "op=tim: chữ trên nút, liên kết hoặc ô cần tìm (không phân biệt dấu)"}, "vai_tro": {"type": "string", "description": "op=tim: button, link, input, textarea, checkbox..."},
         "chi_tiet": {"type": "boolean", "description": "op=look: true = bản đầy đủ có toạ độ và đường dẫn (tốn token hơn)"},
         "cho": {"type": "integer", "description": "op=doc_live: số giây chờ bình luận mới (0-22, mặc định 15)"}, "dau": {"type": "integer", "description": "op=doc_live lần đầu: lấy bao nhiêu bình luận có sẵn gần nhất (mặc định 10)"},
         "cu_phap": {"type": "string", "description": "op=doc_live: cú pháp chốt đơn của anh, cách nhau bằng |, ví dụ \"chốt|c |lấy\" (nhớ cho cả ca)"},
         "da_tra_loi": {"type": "string", "description": "op=doc_live: các số # đã trả lời bằng cách khác (vd nhắn riêng), cách nhau dấu phẩy"},
         "ca": {"type": "string", "description": "op=tong_ket_live: tên sổ ca (bỏ trống = ca của trang đang mở hoặc ca gần nhất)"},
         "trinh_duyet": {"type": "string", "description": "tên hoặc số của trình duyệt cần dùng (xem op=profiles); bỏ trống = trình duyệt mặc định"}},
        [], _nhin, effect="write")
    add("tisa_browser_do", _MO_TA_LAM,
        {"op": {"type": "string"}, "id": {"type": "integer", "description": "số [n] từ look, tim hoặc bieu_mau"},
         "cac_o": {"type": "array", "items": {"type": "object"}, "description": "op=dien_bieu_mau: các ô cần điền, mỗi mục {id, text} cho ô nhập, {id, value} cho danh sách chọn, {id, chon: true|false} cho ô tích"},
         "sua": {"type": "boolean", "description": "true = cố ý thay nội dung ô đã có chữ (chỉ khi anh bảo sửa hoặc đã tra ra giá trị cũ sai), kèm ly_do"}, "x": {"type": "integer"}, "y": {"type": "integer"},
         "text": {"type": "string"}, "key": {"type": "string"}, "value": {"type": "string"}, "path": {"type": "string"}, "url": {"type": "string"},
         "huong": {"type": "string"}, "px": {"type": "integer"}, "ms": {"type": "integer"}, "giay": {"type": "integer"}, "ho_so": {"type": "string", "description": "op=mo_chrome: tên hồ sơ Chrome THẬT của anh (đúng chữ menu hồ sơ Chrome, ví dụ Sang (TIÊU SANG QUẢNG CÁO), hoặc tên hồ sơ, email)"}, "xac_nhan": {"type": "boolean", "description": "switch_tab: true = anh đã xác nhận tab này đúng hồ sơ Chrome đã chọn"}, "hien": {"type": "boolean", "description": "switch_tab: true = lật tab đó lên màn hình cho anh xem; mặc định false = chỉ đổi tab AI làm việc, không đổi tab anh đang xem"}, "tab": {"type": "string"}, "bat": {"type": "boolean", "description": "chay_ngam: true = bật chạy ngầm, false = tắt"},
         "ly_do": {"type": "string"}, "lenh": {"type": "string", "description": "ui_tisa: mo_the | chon_o | bam | xem"}, "ten": {"type": "string"}, "truong": {"type": "string"}, "nhan": {"type": "string"}, "dich_vu": {"type": "string"}, "kieu": {"type": "string", "description": "dan_vao_tisa: phien_trinh_duyet = lấy phiên đăng nhập của trình duyệt đã chọn"}, "mien": {"type": "string", "description": "phien_trinh_duyet: tên miền, ví dụ google.com"}, "trang": {"type": "array", "items": {"type": "object"}, "description": "hoi_mo: các web đề xuất cho anh chọn, mỗi mục {ten, url, mo_ta}"}, "duyet_id": {"type": "string"}, "tra_loi_cho": {"type": "string", "description": "gui_live: các số # bình luận câu này trả lời (từ op=doc_live), cách nhau dấu phẩy"}, "xoa": {"type": "boolean"}, "tu_tab": {"type": "string"}, "tu_id": {"type": "integer"},
         "trinh_duyet": {"type": "string", "description": "BỎ TRỐNG: dùng trình duyệt anh đã chọn. Khác với cái đã chọn thì bị KHOA_TRINH_DUYET (đổi bằng op=doi_trinh_duyet, anh phải duyệt)"}, "tu_trinh_duyet": {"type": "string", "description": "dan_ma: trình duyệt chứa trang nguồn"}},
        ["op"], _lam, effect="write")


def gan(app) -> None:
    @app.get("/trinh-duyet/trang-thai")
    async def tb_trang_thai(request: Request, nhe: int = 0, hoso: str = ""):
        from fastapi.responses import JSONResponse
        hoc_mien_toi(request.headers.get("x-forwarded-host") or request.headers.get("host") or "")
        x = tim_ho_so(hoso) if hoso else None
        hs = x["id"] if x else ""
        d = await asyncio.to_thread(trang_thai, hs)      # 26/11/2026: luồng phụ (nối cổng, đọc danh sách tab, đọc nhật ký)
        d["da_dang_nhap"] = await trang_da_dang_nhap(hs) if (d["dang_chay"] and not nhe) else []
        return JSONResponse(d)

    @app.post("/trinh-duyet/mo")
    async def tb_mo(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        url = str((d or {}).get("url") or "")
        if url and not re.match(r"^https?://", url):
            url = ""
        return JSONResponse(await mo_trinh_duyet(url, str((d or {}).get("hoso") or "")))

    @app.post("/trinh-duyet/dong")
    async def tb_dong(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        x = tim_ho_so(str((d or {}).get("hoso") or "")) if (d or {}).get("hoso") else None
        return JSONResponse(await dong_trinh_duyet(x["id"] if x else ""))

    @app.get("/trinh-duyet/nguon-chrome")
    async def tb_nguon():
        from fastapi.responses import JSONResponse
        return JSONResponse({"nguon": await asyncio.to_thread(nguon_chrome)})

    @app.post("/trinh-duyet/nhap-chrome")
    async def tb_nhap(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        return JSONResponse(await nhap_chrome(str((d or {}).get("nguon") or ""), str((d or {}).get("thu_muc") or ""), str((d or {}).get("ten") or "")))

    @app.post("/trinh-duyet/lam-moi-chrome")
    async def tb_lam_moi(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        return JSONResponse(await lam_moi_chrome(str((d or {}).get("id") or "")))

    @app.post("/trinh-duyet/ho-so")
    async def tb_ho_so(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        h = str((d or {}).get("hanh") or "tao")
        if h == "tao":
            return JSONResponse(tao_ho_so(str((d or {}).get("ten") or "")))
        if h == "doi_ten":
            return JSONResponse(doi_ten_ho_so(str((d or {}).get("id") or ""), str((d or {}).get("ten") or "")))
        if h == "chon":
            return JSONResponse(chon_ho_so(str((d or {}).get("id") or "")))
        if h == "xoa":
            return JSONResponse(await xoa_ho_so(str((d or {}).get("id") or "")))
        return JSONResponse({"ok": False, "loi": "Hành động không hợp lệ."})

    @app.post("/trinh-duyet/ngoai")
    async def tb_ngoai(request: Request):
        """(V3.02) Dùng Chrome anh đang mở TISA BOT. hanh=them (thêm vào danh sách và chọn), noi (nối, Chrome hỏi Cho phép), ngat, kiem (chỉ xem)."""
        from fastapi.responses import JSONResponse
        import tisa_browser_ngoai as N
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        trinh = str((d or {}).get("trinh") or "chrome")
        h = str((d or {}).get("hanh") or "kiem")
        if h == "them":
            kq = tao_ho_so_ngoai(trinh)
            if kq.get("ok"):
                chon_ho_so(kq["id"])
                if N.doc_cong(trinh):
                    asyncio.create_task(N.ket_noi(trinh).noi())       # nối nền: Chrome hiện hộp hỏi, bảng tự cập nhật
            return JSONResponse(dict(kq, **N.trang_thai(trinh)))
        if h == "noi":
            if not N.doc_cong(trinh):
                return JSONResponse(dict(N.trang_thai(trinh), ok=False))
            asyncio.create_task(N.ket_noi(trinh).noi())
            await asyncio.sleep(0.3)
            return JSONResponse(dict(N.trang_thai(trinh), ok=True))
        if h == "ngat":
            await N.ket_noi(trinh).ngat()
        return JSONResponse(dict(N.trang_thai(trinh), ok=True))

    @app.post("/trinh-duyet/muc")
    async def tb_muc(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        try:
            phut = int((d or {}).get("phut") or 0)
        except (TypeError, ValueError):
            phut = 0
        return JSONResponse(dat_muc(str((d or {}).get("muc") or ""), max(0, min(phut, 24 * 60))))

    @app.post("/trinh-duyet/dung")
    async def tb_dung():
        from fastapi.responses import JSONResponse
        with _khoa:
            _tt["dung"] = True
        _ghi_nk({"op": "dung", "ket_qua": "đã dừng", "mo_ta": "Anh bấm Dừng ngay"})
        return JSONResponse({"ok": True})

    @app.post("/trinh-duyet/nguoi-xong")
    async def tb_nguoi_xong():
        """Anh báo "em làm xong rồi" (cửa sổ trợ lý nổi): AI đang wait_user thì làm tiếp ngay, không phải chờ trang đổi."""
        from fastapi.responses import JSONResponse
        with _khoa:
            co = bool(_tt.get("cho_nguoi"))
            if co:
                _tt["nguoi_xong"] = True
        return JSONResponse({"ok": True, "dang_cho": co})

    @app.post("/trinh-duyet/tiep-tuc")
    async def tb_tiep_tuc():
        from fastapi.responses import JSONResponse
        with _khoa:
            _tt["dung"] = False
        _ghi_nk({"op": "tiep", "ket_qua": "cho làm tiếp", "mo_ta": "Anh cho agent làm tiếp"})
        return JSONResponse({"ok": True})

    @app.post("/trinh-duyet/duyet")
    async def tb_duyet(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        return JSONResponse(quyet_dinh(str((d or {}).get("id") or ""), bool((d or {}).get("ok"))))

    @app.get("/trinh-duyet/ui-cho")
    async def tb_ui_cho():
        from fastapi.responses import JSONResponse
        return JSONResponse(ui_dang_cho())

    @app.post("/trinh-duyet/ui-lay")
    async def tb_ui_lay(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        return JSONResponse(ui_lay(str((d or {}).get("id") or "")))

    @app.post("/trinh-duyet/ui-xong")
    async def tb_ui_xong(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        d = d or {}
        return JSONResponse(ui_xong(str(d.get("id") or ""), bool(d.get("ok")), str(d.get("kq") or "")))

    @app.get("/trinh-duyet/dan-cho")
    async def tb_dan_cho():
        from fastapi.responses import JSONResponse
        return JSONResponse({"id": dan_dang_cho()})

    @app.post("/trinh-duyet/dan-lay")
    async def tb_dan_lay(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        return JSONResponse(dan_lay(str((d or {}).get("id") or "")), headers={"Cache-Control": "no-store"})

    @app.post("/trinh-duyet/dan-xong")
    async def tb_dan_xong(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        d = d or {}
        return JSONResponse(dan_xong(str(d.get("id") or ""), bool(d.get("ok")), str(d.get("nhan") or ""), d.get("so") or 0, str(d.get("loi") or "")))

    @app.post("/trinh-duyet/chon")
    async def tb_chon(request: Request):
        from fastapi.responses import JSONResponse
        try:
            d = await request.json()
        except Exception:  # noqa: BLE001
            d = {}
        d = d or {}
        return JSONResponse(tra_loi_chon(str(d.get("id") or ""), str(d.get("url") or ""), str(d.get("hoso") or ""), bool(d.get("huy"))))

    @app.get("/trinh-duyet/nhat-ky")
    async def tb_nk(n: int = 60):
        from fastapi.responses import JSONResponse
        return JSONResponse({"nhat_ky": doc_nk(max(1, min(int(n), 300)))})


_nap_muc()
_nap_tab_chat()
_doi_mac_dinh_khung()
