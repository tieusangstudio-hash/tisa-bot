"""Giọng ChatGPT đọc thành tiếng cho một trang của TISA BOT (23/12/2026, chủ: "sử dụng giọng nói của ChatGPT để trả lời").

Dùng gói ChatGPT người dùng đã nối (cùng đường với "Nói là làm": Codex app-server, realtime v3, WebRTC). Ở đây ChatGPT chỉ làm MIỆNG:
trình duyệt gửi một luồng im lặng thay cho micro nên không có tiếng nào của người dùng đi ra ngoài, và ChatGPT không tự nói gì ngoài câu được đưa.
Âm thanh đi thẳng OpenAI -> trình duyệt, máy chủ chỉ chuyển gói bắt tay và đưa câu. Máy chưa nối ChatGPT thì trang tự dùng giọng dự phòng.
"""
from __future__ import annotations

import asyncio
import json
import re
import shutil
import tempfile
import time
import uuid

from fastapi import Request
from fastapi.responses import JSONResponse, StreamingResponse

NGHI = 240.0           # giây không đọc câu nào thì cúp, đỡ tốn lượt của gói ChatGPT; câu sau tự nối lại
DAI = 420              # một câu đưa cho ChatGPT dài nhất bấy nhiêu chữ cái, trang tự cắt câu dài thành nhiều đoạn
NHAC = """You are only the VOICE of a Vietnamese assistant named Hân, a warm, cheerful young woman. You never think, answer, greet, comment or ask anything by yourself.
The microphone is silent. Ignore every sound. Stay completely silent until you are given a line to say.
When you are given a line, say exactly that line once, word for word, in natural lively Vietnamese at a slightly fast conversational pace. Never add, drop, translate or explain a word. Then stay silent again."""
MOI = [{"role": "user", "text": "Chào em, anh là người Việt. Em chỉ đọc đúng câu được đưa, bằng tiếng Việt, không nói thêm."}, {"role": "assistant", "text": "Dạ."}]
_MO: dict = {}          # id -> Mieng đang mở
_NGHI_LOI = {"den": 0.0, "chu": ""}      # ChatGPT vừa báo hết lượt, chưa đăng nhập: nghỉ một lúc, khỏi bắt người dùng chờ nối lại mỗi câu


class Mieng:
    def __init__(self, giong: str, home: str = "", getter=None):
        self.id, self.giong, self.home = uuid.uuid4().hex[:12], giong, home
        self.q: asyncio.Queue = asyncio.Queue()
        self.srv = self.kenh = self.sdp = None
        self.tid = self.cwd = ""
        self.dong_, self.luc, self.nen = False, time.monotonic(), set()
        if getter is None:
            import codex_realtime
            getter = codex_realtime.get_app_server
        self.getter = getter

    def _chay(self, c):
        t = asyncio.ensure_future(c)
        self.nen.add(t)
        t.add_done_callback(self.nen.discard)

    async def _gui(self, k, p, han=8):
        try:
            await self.srv.request(k, p, timeout=han)
            return True
        except Exception:  # noqa: BLE001
            return False

    async def mo(self, sdp: str) -> str:
        self.srv = await (self.getter(self.home) if self.home else self.getter())
        self.cwd = tempfile.mkdtemp(prefix="tisa-giong-")
        r = await self.srv.request("thread/start", {"ephemeral": True, "cwd": self.cwd, "sandbox": "read-only", "approvalPolicy": "never", "developerInstructions": "Reply only: [FINAL]"}, timeout=30)
        self.tid = str((r.get("thread") or {}).get("id") or "")
        if not self.tid:
            raise RuntimeError("Codex không mở được luồng")
        self.kenh = self.srv.subscribe(self.tid)
        self.sdp = asyncio.get_running_loop().create_future()
        self._chay(self._nghe())
        await self.srv.request("thread/realtime/start", {
            "threadId": self.tid, "version": "v3", "outputModality": "audio", "transport": {"type": "webrtc", "sdp": sdp}, "prompt": NHAC, "initialItems": MOI, "voice": self.giong,
            "includeStartupContext": False, "clientManagedHandoffs": True, "delegationAckFiller": False, "flushTranscriptTailOnSessionEnd": False,
            "realtimeStartInstructions": "Do no work. Reply only: [FINAL]"}, timeout=25)
        return await asyncio.wait_for(self.sdp, 20)

    async def _nghe(self):
        while not self.dong_:
            try:
                m = await asyncio.wait_for(self.kenh.get(), 15)
            except asyncio.TimeoutError:
                if time.monotonic() - self.luc > NGHI:
                    self.q.put_nowait({"t": "nghi", "ly_do": "im_lau"})
                    return
                continue
            k, p = str(m.get("method") or ""), m.get("params") or {}
            if k in ("thread/realtime/transcript/delta", "thread/realtime/transcript/done") and p.get("role") == "assistant":
                self.luc = time.monotonic()
                self.q.put_nowait({"t": "chu", "d": str(p.get("delta") or "")[:200]} if k.endswith("delta") else {"t": "xong_cau", "chu": str(p.get("text") or "")[:600]})
            elif k == "turn/started":            # Codex tự mở một lượt nghĩ: chặn, ở đây chỉ cần giọng
                t = str((p.get("turn") or {}).get("id") or p.get("turnId") or "")
                if t:
                    self._chay(self._gui("turn/interrupt", {"threadId": self.tid, "turnId": t}))
            elif k == "thread/realtime/sdp":
                if not self.sdp.done():
                    self.sdp.set_result(str(p.get("sdp") or ""))
            elif k in ("thread/realtime/error", "thread/realtime/closed", "_exit"):
                chu = str(p.get("message") or p.get("reason") or "Codex đã thoát")
                if not self.sdp.done():
                    self.sdp.set_exception(RuntimeError(chu))
                else:
                    self.q.put_nowait({"t": "nghi", "ly_do": "ngat", "chu": chu[:200]})
                return

    async def doc(self, chu: str) -> bool:
        self.luc = time.monotonic()
        return bool(chu) and not self.dong_ and await self._gui("thread/realtime/appendSpeech", {"threadId": self.tid, "text": chu})

    async def dong(self):
        if self.dong_:
            return
        self.dong_ = True
        _MO.pop(self.id, None)
        if self.srv is not None and self.tid:
            await self._gui("thread/realtime/stop", {"threadId": self.tid})
            try:
                self.srv.unsubscribe(self.tid)
            except Exception:  # noqa: BLE001
                pass
        for t in list(self.nen):
            if t is not asyncio.current_task():
                t.cancel()
        if self.cwd:
            shutil.rmtree(self.cwd, ignore_errors=True)


def _noi_la_lam():
    import tisa_noi_la_lam
    return tisa_noi_la_lam


def tinh_trang() -> dict:
    """ChatGPT đọc được chưa và đang chọn giọng nào (dùng chung lựa chọn với "Nói là làm")."""
    try:
        import codex_realtime
        import config
        co, ly = codex_realtime.realtime_available(config.read_settings())
    except Exception:  # noqa: BLE001
        co, ly = False, "loi"
    if co and time.time() < _NGHI_LOI["den"]:
        co, ly = False, _NGHI_LOI["chu"]
    chu = {"no_cli": "Máy này chưa cài phần ChatGPT (Codex). Mở trang Models, nối ChatGPT.", "no_login": "Chưa nối ChatGPT. Mở trang Models, nối ChatGPT.", "locked": "Tài khoản ChatGPT đang tạm khoá, xem ở trang Models.",
           "loi": "Chưa dùng được giọng ChatGPT trên máy này."}.get(ly, ly)
    try:
        g, ds = _noi_la_lam()._giong(), list(_noi_la_lam().T.GIONG)
    except Exception:  # noqa: BLE001
        g, ds = "juniper", ["juniper"]
    return {"ok": True, "co": bool(co), "ly_do": "" if co else chu, "giong": g, "cac_giong": ds}


def _loi(e) -> str:
    s = "%s %s" % (type(e).__name__, e)
    if re.search(r"usage.?limit|quota|credits|rate.?limit", s, re.I):
        _NGHI_LOI.update(den=time.time() + 900, chu="Gói ChatGPT đang hết lượt giọng nói")
        return _NGHI_LOI["chu"]
    if re.search(r"401|unauthor|log ?in|sign ?in|token", s, re.I):
        _NGHI_LOI.update(den=time.time() + 120, chu="ChatGPT chưa đăng nhập hoặc đã hết hạn, nối lại ở trang Models")
        return _NGHI_LOI["chu"]
    print("[giong_chatgpt] %s" % s[:300])
    return "ChatGPT trả lời chậm quá" if re.search(r"Timeout", s) else "Chưa mở được giọng ChatGPT"


def gan(app, goc: str) -> None:
    """Gắn các đường <goc>/giong, <goc>/giong/song, <goc>/giong/doc, <goc>/giong/dong."""
    async def than(request) -> dict:
        try:
            d = await request.json()
            return d if isinstance(d, dict) else {}
        except Exception:  # noqa: BLE001
            return {}

    @app.get(goc + "/giong")
    async def _tt():
        return JSONResponse(await asyncio.to_thread(tinh_trang), headers={"cache-control": "no-store"})

    @app.post(goc + "/giong")
    async def _chon(request: Request):
        g = str((await than(request)).get("giong") or "")
        tt = await asyncio.to_thread(tinh_trang)
        if g not in tt["cac_giong"]:
            return JSONResponse({"ok": False, "error": "Không có giọng này."}, status_code=400)
        try:
            await asyncio.to_thread(lambda: _noi_la_lam()._ghi(giong=g))
        except Exception as e:  # noqa: BLE001
            return JSONResponse({"ok": False, "error": str(e)[:160]}, status_code=500)
        return {"ok": True, "giong": g}

    @app.post(goc + "/giong/song")
    async def _song(request: Request):
        """Trình duyệt mở giọng ChatGPT. Trả dòng sự kiện tới khi trang đóng; dòng đầu là gói bắt tay âm thanh."""
        d = await than(request)
        sdp = str(d.get("sdp") or "")
        tt = await asyncio.to_thread(tinh_trang)
        if not tt["co"] or not sdp:
            return JSONResponse({"ok": False, "error": tt["ly_do"] or "Thiếu gói bắt tay."}, status_code=409)
        for cu in list(_MO.values())[:-2]:           # mỗi trang một miệng; nhiều hơn ba là trang cũ quên đóng
            asyncio.ensure_future(cu.dong())
        try:
            home = await asyncio.to_thread(_noi_la_lam()._tai_khoan)
        except Exception:  # noqa: BLE001
            home = ""
        g = str(d.get("giong") or "")
        m = Mieng(g if g in tt["cac_giong"] else tt["giong"], home)
        _MO[m.id] = m

        async def dong():
            try:
                try:
                    yield json.dumps({"t": "sdp", "id": m.id, "sdp": await m.mo(sdp)}) + "\n"
                except Exception as e:  # noqa: BLE001
                    yield json.dumps({"t": "nghi", "ly_do": "loi", "chu": _loi(e)}, ensure_ascii=False) + "\n"
                    return
                while True:
                    try:
                        x = await asyncio.wait_for(m.q.get(), 12)
                    except asyncio.TimeoutError:
                        x = {"t": "song"}
                    yield json.dumps(x, ensure_ascii=False) + "\n"
                    if x["t"] == "nghi":
                        return
            finally:
                asyncio.ensure_future(m.dong())
        return StreamingResponse(dong(), media_type="application/x-ndjson", headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"})

    @app.post(goc + "/giong/doc")
    async def _doc(request: Request):
        d = await than(request)
        m = _MO.get(str(d.get("id") or ""))
        chu = re.sub(r"\s+", " ", str(d.get("chu") or "")).strip()[:DAI]
        return {"ok": bool(m and await m.doc(chu))}
