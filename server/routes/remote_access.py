"""Remote access from Settings: turn the built-in Cloudflare Tunnel (0.242.0) or Tailscale serve (0.244.0) on or off.

The tunnel itself lives in remote_tunnel.py. This file only reads the form, enforces the two preconditions (a real
browser session, an admin password) and saves the settings the supervisor reads.
"""
import asyncio
from dataclasses import dataclass
from typing import Callable

from fastapi import APIRouter, Form, Request
from fastapi.responses import JSONResponse

import config as cfgmod
import localefmt
import remote_tunnel
import tisa_cf_ten_mien


@dataclass
class RemoteAccessDeps:
    """`browser_session_error(request)` returns a 403 response when the caller is not a signed-in browser (an API
    token must not be able to put the machine on the Internet), else None. It lives in main as _doi_phien_that."""
    browser_session_error: Callable


_DEPS: RemoteAccessDeps = None


def _err(vi: str, en: str, status: int, **extra):
    return JSONResponse({"ok": False, "error": localefmt.chu(vi, en), **extra}, status_code=status)


def _make_router() -> APIRouter:
    router = APIRouter()

    @router.get("/remote-access/status")
    def remote_access_status():
        return {"ok": True, **remote_tunnel.MANAGER.status()}

    @router.post("/remote-access/enable")
    async def remote_access_enable(request: Request, mode: str = Form("quick"), token: str = Form("")):
        if (loi := _DEPS.browser_session_error(request)) is not None:
            return loi
        if not cfgmod.auth_enabled():
            return _err("Đặt mật khẩu đăng nhập trước (Cài đặt, mục Tài khoản), rồi mới mở TISA BOT ra Internet.",
                        "Set a login password first (Settings, Account), then open TISA BOT to the Internet.",
                        409, need_password=True)
        mode = (mode or "").strip().lower()
        if mode not in remote_tunnel.MODES:
            return _err("Chế độ không hợp lệ.", "Unknown mode.", 400)
        patch = {"enabled": True, "mode": mode}
        if mode == "tailscale":
            # Checked here so the button answers at once; the supervisor still copes if this changes later.
            if not remote_tunnel.MANAGER.tailscale_binary():
                return _err("Máy này chưa cài Tailscale. Cài Tailscale, đăng nhập, rồi bấm Bật lại.",
                            "Tailscale is not installed on this computer. Install it, sign in, then turn this on again.",
                            409, need_tailscale=True)
            info = await asyncio.to_thread(remote_tunnel.MANAGER.tailscale_status, True)
            if info.get("backend") != "Running":
                return _err("Tailscale trên máy này chưa đăng nhập hoặc đang tắt. Mở app Tailscale để đăng nhập trước.",
                            "Tailscale on this computer is signed out or off. Open the Tailscale app and sign in first.",
                            409, need_tailscale_login=True)
        if mode == "token":
            pasted = (token or "").strip()
            tok = remote_tunnel.extract_token(pasted) if pasted else ""
            if pasted and not tok:
                return _err("Không tìm thấy token trong nội dung vừa dán. Hãy dán cả dòng lệnh Cloudflare đưa, "
                            "hoặc chuỗi bắt đầu bằng eyJ.",
                            "No tunnel token found in what you pasted. Paste the whole command Cloudflare shows, "
                            "or the string starting with eyJ.", 400)
            saved = str(remote_tunnel.section().get("token") or "")
            if not tok and not remote_tunnel.token_info(saved):
                return _err("Dán token của tunnel Cloudflare trước.", "Paste your Cloudflare tunnel token first.", 400)
            if tok:
                patch["token"] = tok
                # Token dán tay: tên miền tự tạo trước đó (nếu có) không còn đúng nữa.
                patch["hostname"] = ""
                patch["chay_url"] = False
        cfgmod.update_settings({remote_tunnel.SETTINGS_KEY: patch})
        # start() stops the running tunnel first and waits for it, so keep it off the event loop.
        await asyncio.to_thread(remote_tunnel.MANAGER.start)
        # status() may ask the tailscale CLI (a subprocess), so not on the event loop either.
        return {"ok": True, **(await asyncio.to_thread(remote_tunnel.MANAGER.status))}

    @router.post("/remote-access/disable")
    async def remote_access_disable():
        cfgmod.update_settings({remote_tunnel.SETTINGS_KEY: {"enabled": False}})
        await asyncio.to_thread(remote_tunnel.MANAGER.stop)
        return {"ok": True, **(await asyncio.to_thread(remote_tunnel.MANAGER.status))}

    # V4.20: link cố định theo tên miền riêng, TISA BOT tự tạo tunnel + DNS bằng API Cloudflare (tisa_cf_ten_mien.py).
    async def _than_cf(request: Request):
        if (loi := _DEPS.browser_session_error(request)) is not None:
            return None, loi
        if not cfgmod.auth_enabled():
            return None, _err("Đặt mật khẩu đăng nhập trước (Cài đặt, mục Tài khoản), rồi mới mở TISA BOT ra Internet.",
                              "Set a login password first.", 409, need_password=True)
        try:
            body = await request.json()
        except Exception:
            body = {}
        return (body if isinstance(body, dict) else {}), None

    @router.post("/remote-access/cf/ten-mien")
    async def cf_ten_mien(request: Request):
        body, loi = await _than_cf(request)
        if loi is not None:
            return loi
        try:
            ds = await tisa_cf_ten_mien.ds_ten_mien(str(body.get("api_token") or ""))
        except tisa_cf_ten_mien.LoiCF as e:
            return _err(str(e), str(e), 400)
        return {"ok": True, "ten_mien": [{"id": z["id"], "ten": z["ten"], "trang_thai": z["trang_thai"]} for z in ds]}

    @router.post("/remote-access/cf/cai-dat")
    async def cf_cai_dat(request: Request):
        body, loi = await _than_cf(request)
        if loi is not None:
            return loi
        try:
            kq = await tisa_cf_ten_mien.cai_dat(str(body.get("api_token") or ""), str(body.get("zone_id") or ""),
                                                str(body.get("nhan") or ""), remote_tunnel.local_target(),
                                                bool(body.get("ghi_de")))
        except tisa_cf_ten_mien.LoiCF as e:
            return _err(str(e), str(e), 400)
        # Khoá API không lưu; chỉ lưu token chạy tunnel (mã hoá) và tên miền để hiện link ngay.
        cfgmod.update_settings({remote_tunnel.SETTINGS_KEY: {"enabled": True, "mode": "token", "token": kq["token"],
                                                             "hostname": kq["hostname"], "chay_url": False}})
        await asyncio.to_thread(remote_tunnel.MANAGER.start)
        st = await asyncio.to_thread(remote_tunnel.MANAGER.status)
        url = "https://" + kq["hostname"]
        return {"ok": True, **st, "url": url, "hostname": kq["hostname"], "tunnel_moi": kq["tunnel_moi"], "dns": kq["dns"]}

    # V4.20: không dán khoá. Chủ bấm «Đăng nhập Cloudflare», chọn tên miền, Authorize; cloudflared lo phần còn lại.
    @router.post("/remote-access/cf/dang-nhap")
    async def cf_dang_nhap(request: Request):
        _, loi = await _than_cf(request)
        if loi is not None:
            return loi
        try:
            binary = remote_tunnel.find_binary() or await asyncio.to_thread(remote_tunnel.install_binary)
            kq = await asyncio.to_thread(tisa_cf_ten_mien.bat_dau_dang_nhap, binary)
        except tisa_cf_ten_mien.LoiCF as e:
            return _err(str(e), str(e), 400)
        except RuntimeError as e:
            return _err("Chưa tải được cloudflared: %s" % e, str(e), 500)
        if kq.get("co_san"):
            kq.update(await tisa_cf_ten_mien.thong_tin_dang_nhap())
        return {"ok": True, **kq}

    @router.get("/remote-access/cf/trang-thai")
    async def cf_trang_thai():
        return {"ok": True, **(await tisa_cf_ten_mien.thong_tin_dang_nhap())}

    @router.post("/remote-access/cf/cai-dat-cert")
    async def cf_cai_dat_cert(request: Request):
        body, loi = await _than_cf(request)
        if loi is not None:
            return loi
        try:
            binary = remote_tunnel.find_binary() or await asyncio.to_thread(remote_tunnel.install_binary)
            kq = await asyncio.to_thread(tisa_cf_ten_mien.cai_dat_bang_cert, binary, str(body.get("nhan") or ""),
                                         str(body.get("ten_mien") or ""), bool(body.get("ghi_de")))
        except tisa_cf_ten_mien.LoiCF as e:
            return _err(str(e), str(e), 400)
        except RuntimeError as e:
            return _err("Chưa tải được cloudflared: %s" % e, str(e), 500)
        cfgmod.update_settings({remote_tunnel.SETTINGS_KEY: {"enabled": True, "mode": "token", "token": kq["token"],
                                                             "hostname": kq["hostname"], "chay_url": True}})
        await asyncio.to_thread(remote_tunnel.MANAGER.start)
        st = await asyncio.to_thread(remote_tunnel.MANAGER.status)
        return {"ok": True, **st, "url": "https://" + kq["hostname"], "hostname": kq["hostname"],
                "tunnel_moi": kq["tunnel_moi"]}

    return router


async def _autostart():
    # kill_stray may shell out (tasklist, ps), so keep it off the event loop.
    await asyncio.to_thread(remote_tunnel.MANAGER.autostart)


async def _shutdown():
    await asyncio.to_thread(remote_tunnel.MANAGER.stop, 3, True)


def register(app, deps: RemoteAccessDeps):
    global _DEPS
    _DEPS = deps
    router = _make_router()
    app.include_router(router)
    # Starts the tunnel after a reboot or an update when the owner left it on; stops it with the server.
    app.on_event("startup")(_autostart)
    app.on_event("shutdown")(_shutdown)
    return router
