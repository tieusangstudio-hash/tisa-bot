"""Kết nối Meta (Fanpage, Messenger) cho chắc ăn trên máy học viên (V4.06).

Học viên nối Fanpage hỏng khoảng một nửa số máy dù Đại Đấu Nối đã bấm hết các bước. Gốc rễ không nằm ở App ID hay App secret
mà ở địa chỉ HTTPS của máy học viên:
  1. Đa số học viên dùng đường hầm nhanh (*.trycloudflare.com). Tên mới cần vài chục giây mới phân giải được trên Internet.
     Meta gọi thử webhook ngay lúc TISA BOT đăng ký, gặp tên chưa phân giải là báo "không xác minh được URL gọi lại". Bản cũ chỉ
     thử một lần, ghi lỗi vào bảng kiểm tra rồi vẫn báo đã nối: bot im lặng, học viên làm lại từ đầu.
  2. Đường hầm nhanh đổi địa chỉ mỗi lần TISA BOT khởi động lại. Webhook trong app Meta vẫn trỏ địa chỉ cũ đã chết, bot im
     lặng từ hôm sau. Bản cũ chỉ sửa khi học viên tự bấm Sửa ở Trang đã nối.
  3. Lỗi chỉ hiện thoáng qua trên màn hình, Đại Đấu Nối không đọc lại được nên đoán mò và làm lại.

Ở đây:
  - `thong()` gọi chính webhook của máy này qua Internet, giống hệt cách Meta gọi, để biết địa chỉ đã thông chưa.
  - `cho_thong()` đợi tới khi thông (tối đa khoảng 75 giây) trước khi nhờ Meta xác minh.
  - `ghi()` / `doc()` sổ lỗi kết nối Meta (không chứa mã bí mật) để hộp Kết nối Meta và Đại Đấu Nối đọc lại.
  - `can_sua()` quyết định có được tự trỏ lại webhook không. Chỉ sửa khi địa chỉ cũ là đường hầm nhanh ĐÃ CHẾT và địa chỉ mới
    của chính máy này đã thông. Địa chỉ cũ còn sống (máy khác trong Nhiều máy, tên miền riêng) thì không bao giờ đụng tới.
"""
from __future__ import annotations

import asyncio
import json
import secrets
import threading
import time
from pathlib import Path
from urllib.parse import urlparse

import httpx

try:
    from config import STATE_DIR
except Exception:  # noqa: BLE001 - chạy thử riêng lẻ
    STATE_DIR = Path(__file__).parent

SO = Path(STATE_DIR) / "meta-ket-noi.jsonl"
GIU = 80
_khoa = threading.Lock()
DUONG_HAM_NHANH = ".trycloudflare.com"


def ghi(buoc: str, loi: str, **them) -> None:
    """Ghi một lỗi kết nối Meta. Chỉ ghi chữ báo lỗi và mã số công khai (Page ID, App ID), không bao giờ ghi mã bí mật."""
    loi = str(loi or "").strip()
    if not loi:
        return
    dong = {"t": int(time.time()), "buoc": str(buoc or ""), "loi": loi[:600]}
    for k, v in them.items():
        if k in ("page_id", "app_id", "url", "trang", "ok") and v not in (None, ""):
            dong[k] = v if isinstance(v, bool) else str(v)[:200]
    with _khoa:
        try:
            cu = SO.read_text(encoding="utf-8").splitlines() if SO.exists() else []
        except Exception:  # noqa: BLE001
            cu = []
        cu.append(json.dumps(dong, ensure_ascii=False))
        try:
            SO.write_text("\n".join(cu[-GIU:]) + "\n", encoding="utf-8")
        except Exception:  # noqa: BLE001 - không ghi được sổ thì thôi, không làm hỏng việc nối
            pass


def doc(n: int = 8) -> list:
    try:
        dong = SO.read_text(encoding="utf-8").splitlines()
    except Exception:  # noqa: BLE001
        return []
    out = []
    for d in dong[-max(1, int(n)):]:
        try:
            out.append(json.loads(d))
        except Exception:  # noqa: BLE001
            continue
    return list(reversed(out))


def la_duong_ham_nhanh(url: str) -> bool:
    return (urlparse(str(url or "")).hostname or "").endswith(DUONG_HAM_NHANH)


async def thong(webhook_url: str, verify_token: str, client=None) -> dict:
    """Gọi webhook của máy này qua Internet như Meta gọi. {"ok", "trang_thai": thong|cua_may_khac|chet, "loi"}.

    - thong: trả đúng mã thử, Meta sẽ xác minh được.
    - cua_may_khac: địa chỉ còn sống nhưng không phải máy này (sai mã xác minh, 403/404). Không được tự sửa đè.
    - chet: không phân giải được, không nối được, hay Cloudflare báo đường hầm đã tắt (530, 1033, 502...)."""
    url = str(webhook_url or "")
    if not url.startswith("https://"):
        return {"ok": False, "trang_thai": "chet", "loi": "không phải địa chỉ https"}
    thu = secrets.token_hex(8)
    own = client is None
    client = client or httpx.AsyncClient(timeout=12, follow_redirects=False)
    try:
        r = await client.get(url, params={"hub.mode": "subscribe", "hub.verify_token": verify_token, "hub.challenge": thu})
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "trang_thai": "chet", "loi": f"{type(e).__name__}: {e}"[:300]}
    finally:
        if own:
            await client.aclose()
    body = (r.text or "").strip()
    if r.status_code == 200 and body == thu:
        return {"ok": True, "trang_thai": "thong", "loi": ""}
    if r.status_code in (403, 404, 401, 405):
        return {"ok": False, "trang_thai": "cua_may_khac", "loi": f"HTTP {r.status_code}"}
    return {"ok": False, "trang_thai": "chet", "loi": f"HTTP {r.status_code}"}


async def cho_thong(webhook_url: str, verify_token: str, lau: float = 75.0, nghi: float = 6.0) -> dict:
    """Đợi địa chỉ thông (đường hầm vừa bật cần thời gian để tên phân giải được). Trả kết quả lần thử cuối."""
    het = time.time() + max(0.0, lau)
    kq = await thong(webhook_url, verify_token)
    while not kq.get("ok") and kq.get("trang_thai") == "chet" and time.time() < het:
        await asyncio.sleep(nghi)
        kq = await thong(webhook_url, verify_token)
    return kq


def can_sua(url_cu: str, url_moi: str, kq_cu: dict, kq_moi: dict, webhook_app: str) -> bool:
    """Có được tự trỏ webhook app Meta từ url_cu sang url_moi không. Chỉ khi chắc chắn địa chỉ cũ là của máy này và đã chết."""
    if not url_moi.startswith("https://") or url_cu == url_moi:
        return False
    if not kq_moi.get("ok"):
        return False                         # địa chỉ mới chưa thông: sửa bây giờ Meta cũng từ chối
    if not la_duong_ham_nhanh(url_cu):
        return False                         # tên miền riêng hay địa chỉ cố định: không tự đổi
    if kq_cu.get("trang_thai") != "chet":
        return False                         # còn sống: có thể là máy khác trong Nhiều máy
    if webhook_app and webhook_app not in (url_cu, url_moi):
        return False                         # app Meta đang trỏ nơi khác (ai đó đã đổi tay): không đè
    return True


def mo_ta_duong_ham() -> dict:
    """Máy này đang có địa chỉ https nào, kiểu gì. Không lỗi khi chưa bật Truy cập từ xa."""
    try:
        import remote_tunnel as rt
        m = rt.MANAGER
        return {"trang_thai": str(getattr(m, "state", "") or ""), "kieu": str(getattr(m, "mode", "") or "")}
    except Exception:  # noqa: BLE001
        return {"trang_thai": "", "kieu": ""}
