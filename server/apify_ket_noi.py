"""Token Apify dùng chung cho cả TISA BOT, lấy từ phần KẾT NỐI (V3.93).

Chủ máy kết nối Apify một lần ở phần Kết nối (thẻ Apify, hoặc "Theo dõi Facebook (Apify)" với ô apify_token).
Từ đó mọi nơi cần Apify dùng lại token này, không hỏi lại:
  - Coach 1:1 (quét bình luận, đối thủ) gọi `tim_token()`.
  - Các kỹ năng AI chạy công cụ Apify (apify CLI, kỹ năng apify-ultimate-scraper, nghiên cứu đối thủ...) đọc biến môi trường
    APIFY_TOKEN: `dong_bo_env()` đặt biến đó trong tiến trình TISA BOT, nên mọi tiến trình con (bộ não AI, terminal, công cụ) có sẵn.
Chủ máy tự đặt APIFY_TOKEN riêng thì giữ nguyên của chủ. Gỡ kết nối thì biến do TISA BOT đặt cũng được gỡ theo.
Token chỉ đọc trong máy chủ, không bao giờ trả ra trình duyệt hay in ra log.
"""
from __future__ import annotations

import asyncio
import os
import re
import time

_dem = {"t": 0.0, "v": ""}
_cua_ta = {"v": ""}   # giá trị APIFY_TOKEN do TISA BOT đặt (để biết lúc nào được gỡ)


def _quet() -> str:
    try:
        import mcp_store
    except Exception:  # noqa: BLE001 - chạy riêng lẻ, không có kho kết nối
        return ""
    ung_vien = []
    try:
        ds = mcp_store.list_connections()
    except Exception:  # noqa: BLE001
        return ""
    for c in ds:
        if not c.get("enabled"):
            continue
        ten = ("%s %s" % (c.get("connector_id") or "", c.get("label") or "")).lower()
        try:
            sec = mcp_store.connection_secrets(c.get("id")) or {}
        except Exception:  # noqa: BLE001
            continue
        for k, v in sec.items():
            v = str(v or "").strip()
            if not v:
                continue
            v = v[7:].strip() if v.lower().startswith("bearer ") else v
            if v.startswith("apify_api_"):
                ung_vien.insert(0, v)  # đúng dạng token Apify: ưu tiên
            elif (("apify" in ten or "facebook-monitor" in ten or "apify" in str(k).lower()) and "token" in str(k).lower()
                  and re.match(r"^[A-Za-z0-9_\-]{20,200}$", v)):
                ung_vien.append(v)
    # V3.99: kết nối "Apify MCP" (mcp.apify.com) dán token vào tiêu đề Authorization hoặc biến môi trường: token nằm ở
    # headers/env của kết nối chứ không ở secrets, trước đây bộ dò bỏ sót nên Coach báo "chưa kết nối Apify".
    try:
        for c in mcp_store.resolved():
            ten = ("%s %s %s" % (c.get("connector_id") or "", c.get("label") or "", c.get("url") or "")).lower()
            nguon = list((c.get("headers") or {}).items()) + list((c.get("env") or {}).items())
            for k, v in nguon:
                v = str(v or "").strip()
                v = v[7:].strip() if v.lower().startswith("bearer ") else v
                if v.startswith("apify_api_"):
                    ung_vien.insert(0, v)
                elif "apify" in ten and ("authorization" in str(k).lower() or "token" in str(k).lower()) and re.match(r"^[A-Za-z0-9_\-]{20,200}$", v):
                    ung_vien.append(v)
    except Exception:  # noqa: BLE001 - kho kết nối lỗi thì dùng cái đã tìm được
        pass
    return ung_vien[0] if ung_vien else ""


def ket_noi_mcp() -> str:
    """V4.08: id kết nối "Apify MCP" (mcp.apify.com) đang bật, kể cả kiểu đăng nhập tài khoản (OAuth) không có API token.
    Coach 1:1 dùng nó để chạy actor QUA MCP khi máy không có API token (tisa_coach.apify_qua_mcp). Kết nối đăng nhập
    tài khoản được ưu tiên sau kết nối dán token vì token gọi thẳng API nhanh hơn."""
    try:
        import mcp_store
        ds = [c for c in mcp_store.resolved() if "apify" in str(c.get("url") or "").lower() and str(c.get("transport") or "") in ("http", "sse", "streamable-http", "")]
        bat = {c.get("id") for c in mcp_store.list_connections() if c.get("enabled")}
    except Exception:  # noqa: BLE001
        return ""
    ds = [c for c in ds if c.get("id") in bat and c.get("url")]
    ds.sort(key=lambda c: 0 if (c.get("headers") or {}).get("Authorization") else 1)
    return str(ds[0].get("id") or "") if ds else ""


def tim_token(moi: bool = False) -> str:
    """Token Apify đang kết nối (nhớ 60 giây)."""
    if not moi and time.time() - _dem["t"] < 60:
        return _dem["v"]
    v = _quet()
    _dem.update(t=time.time(), v=v)
    return v


def dong_bo_env() -> None:
    tk = tim_token(moi=True)
    cur = os.environ.get("APIFY_TOKEN", "")
    if cur and cur != _cua_ta["v"]:
        return  # chủ máy tự đặt: tôn trọng
    if tk:
        os.environ["APIFY_TOKEN"] = tk
        _cua_ta["v"] = tk
    elif cur and cur == _cua_ta["v"]:
        os.environ.pop("APIFY_TOKEN", None)
        _cua_ta["v"] = ""


def gan(app) -> None:
    """Đồng bộ ngay lúc bật máy chủ và mỗi 2 phút (bắt kịp khi chủ kết nối, đổi hay gỡ Apify)."""
    try:
        dong_bo_env()
    except Exception:  # noqa: BLE001
        pass

    async def _vong():
        while True:
            await asyncio.sleep(120)
            try:
                await asyncio.to_thread(dong_bo_env)
            except Exception:  # noqa: BLE001
                pass

    @app.on_event("startup")
    async def _bat():
        asyncio.ensure_future(_vong())
