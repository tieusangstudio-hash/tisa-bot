"""tisa_noi_tai.py - TAI và MIỆNG của "Nói là làm" (chủ yêu cầu 20/12/2026: nhanh như Skydive, giọng ChatGPT chứ không phải giọng máy).

Một cuộc gọi ChatGPT Live (gói ChatGPT, qua Codex app-server, âm thanh WebRTC thẳng từ trình duyệt) chỉ để NGHE và NÓI:
  - nghe: chữ về từng tiếng trong lúc người dùng còn đang nói. Câu ngắn rõ nghĩa làm ngay sau khoảng 0,3 giây im; câu cần AI thì AI bắt đầu nghĩ TRƯỚC
    trong lúc chờ biết chắc người dùng đã nói xong (handoff của ChatGPT Live).
  - nói: đọc đúng từng chữ câu TISA BOT đưa (appendSpeech). Ngoài ra chỉ tự trả lời chuyện phiếm.
Việc trên máy KHÔNG do ChatGPT Live làm: nó chỉ chuyển lời, tisa_noi_la_lam làm và giữ mọi rào an toàn.

Đo 20/12/2026 (giọng tổng hợp tiếng Việt, 12 câu): chữ cuối về 0,7 đến 0,8 giây sau khi dứt lời, handoff 0,8 đến 1,8 giây, tiếng trả lời 0,8 đến 1,0 giây sau khi đưa chữ.
"""
from __future__ import annotations

import asyncio
import difflib
import os
import re
import shutil
import sys
import tempfile
import time

import tisa_noi_lenh as L

GIONG = ["juniper", "maple", "spruce", "ember", "vale", "breeze", "arbor", "sol", "cove"]
# Lời dặn nguyên văn này cùng delegationAckFiller=False là kết quả so năm cách, mỗi cách 6 đến 18 câu (20/12/2026): giao đủ 18/18 và không nói thừa câu nào.
# Cách khác (dài hơn, thêm ví dụ, nhắc im bằng appendText) thì sau mỗi lệnh nó nói "Để em..." khi việc đã xong. Sửa thì phải đo lại.
NHAC = """You operate the user's computer by voice. The user speaks Vietnamese. ALWAYS listen for Vietnamese and speak only Vietnamese (em/anh), never any other language.
Every request to do something on the computer (open, click, type, scroll, search, close, send, read the screen...), every yes or no, every "thôi" or "dừng lại" must be DELEGATED immediately, silently, without saying anything first. Do not ask questions, do not chat, do not announce. After delegating stay silent until you are given a line to say, then say exactly that line.
Only a general-knowledge question or small talk that needs no computer is answered by you, in one short sentence.
The tool answers through the screen, not through you. An acknowledgement such as "Để em...", "Vâng", "Dạ" after delegating is an error.
Every sound you hear is Vietnamese. If it seems to be English or is unclear, it is misheard Vietnamese: say exactly "Anh nói lại giúp em." Your very first words and all others are Vietnamese."""
# ChatGPT Live không có ô chọn ngôn ngữ: mồi sẵn một lượt tiếng Việt thì nó nghe và đáp tiếng Việt từ câu đầu. Không mồi, "hê lô em" là nó đáp tiếng Pháp rồi tiếng Anh.
# Kể tên ứng dụng hay dùng để khỏi nghe Shopee thành Spotify. Đo 20/12/2026: 17 câu, 2 lượt, toàn tiếng Việt, giao lệnh đủ.
MOI = [{"role": "user", "text": "Chào em, anh là người Việt, anh chỉ nói tiếng Việt. Anh hay kêu em mở Shopee, Zalo, Facebook, YouTube, TikTok, CapCut, Canva, Chrome, Google, máy tính, thư mục."},
       {"role": "assistant", "text": "Dạ, em nghe anh đây."}]
_DAU_VIET = re.compile(r"[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]", re.I)
_CHU_LA = re.compile(r"\b(?:the|you|your|what|would|like|hi|hello|hey|how|can|could|help|thanks|thank|sure|okay|here|with|work|today|listening|are|is|bonjour|je|vous|comment|puis|hola|puedo|ayudar|hallo|ich)\b", re.I)
_CHU_NGOAI = re.compile(r"[\u0400-\u04ff\u0e00-\u0e7f\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0600-\u06ff]")


def tieng_la(s: str) -> bool:
    """Câu ChatGPT Live vừa nói là tiếng nước ngoài. Câu Việt dài hơn vài tiếng luôn có dấu; tên riêng ("YouTube", "ok") thì không tính."""
    s = L.nfc(s)
    return bool(_CHU_NGOAI.search(s)) or (not _DAU_VIET.search(s.replace("é", "").replace("è", "").replace("ê", "").replace("à", "").replace("ô", "")) and len(_CHU_LA.findall(s)) >= 2)

IM_NGAY = 0.30      # giây im sau chữ cuối: câu làm được ngay bằng luật
IM_NGHI = 0.22      # bắt đầu cho AI nghĩ trước
IM_LAM = 1.00       # (21/12/2026: 1,30 -> 1,00, chủ "giao việc nói chuyện còn chậm") ChatGPT Live không chuyển lời mà câu rõ là một lệnh: tự làm, không để rơi mất
NH_NGAY = 0.22      # đường nghe nhanh (trình duyệt, chữ về khoảng 0,1 giây sau khi dứt lời): câu làm được bằng luật
NH_AI = 0.60        # (21/12/2026: 0,75 -> 0,60) câu cần AI: AI đã nghĩ từ giây 0,25, tới đây coi như nói xong; nói tiếp mà máy chưa làm bước nào thì làm lại theo câu đầy đủ
NH_DO = 1.50
IM_DO = 1.60        # câu còn dở ("mở Zalo rồi...")
NGU = 300.0         # giây không ai nói gì thì cúp cho đỡ tốn lượt
_DO = re.compile(r"(^|\s)(và|rồi|là|thì|cho|với|của|vào|nhắn|gửi|mở|tìm|gõ|bấm|viết|trong|ở|tên|đến|tới|cái|nút|trang|chữ|số|chọn|về|bán|mua|một|những|các|mấy|của|bằng|từ|ra|kéo|đưa|hạ|đóng|tắt|bật|em|anh|giúp|cuộn|lấy)$", re.I)
_NOI_TIEP = re.compile(r"^\s*(?:rồi|và|xong|sau đó|tiếp theo|xong rồi|rồi sau đó)\b[\s,]*", re.I)


def ghep_duoi(buf: str, ca: str) -> str:
    """ChatGPT Live chuyển lời khi chữ cuối chưa kịp về theo đường chữ: lấy phần của câu đầy đủ `ca` bắt đầu từ chỗ `buf` bắt đầu."""
    b, c = L.khong_dau(buf).split(), str(ca or "").split()
    if not b:
        return ""
    k = [L.khong_dau(x) for x in c]
    for i in range(len(k) - len(b), -1, -1):
        if k[i:i + len(b)] == b:
            return " ".join(c[i:])
    return L.nfc(buf)


def _la_dung(c: str) -> bool:
    """Câu (hoặc câu cuối trong lời vừa nghe) là "dừng lại", "thôi dừng lại đi"."""
    x = [y for y in re.split(r"[.!?]+", c) if y.strip()]
    y = re.sub(r"^\s*thôi[\s,]+(?=dừng|ngừng|ngưng)", "", x[-1], flags=re.I) if x else ""
    return bool(y and L._DUNG.fullmatch(L.gon_cau(y)))


def _do(*a):
    if os.getenv("TISA_NOI_DO"):
        print("[tai] %.2f" % (time.time() % 1000), *a, file=sys.stderr, flush=True)


_KY = re.compile(r"\b(?:dong|tat|thoat|xoa|bo)\b")        # "đóng cửa sổ" có thể còn "... Zalo": đợi thêm chút


class Tai:
    """Gom chữ thành câu và quyết định LÚC NÀO làm. Không biết gì về mạng hay máy: nhận `viec` có bat_dau_nghe, la_ngay, nghi_truoc, lam, dung, tra_loi, dang_hoi."""

    def __init__(self, viec, ui):
        self.v, self.ui = viec, ui
        self.buf, self.luc, self.hen = "", 0.0, None
        self.cuoi, self.cuoi_luc = "", 0.0      # câu vừa làm, để bỏ chữ đuôi về trễ và lời chuyển trùng
        self.da_dung = False
        self.nh = {"luc": -99.0, "doan": "", "so": -1, "chu": "", "xong": [], "lam_luc": -99.0, "luat": False, "hen": None, "bo": [], "toan": [], "noi": None, "im": 0.0}     # đường nghe nhanh; bo = các chữ đã làm xong trong đoạn đang nghe
        self.may_noi = False                    # ChatGPT Live tự trả lời câu này (chuyện phiếm): đừng coi là lệnh

    # ---- đường nghe nhanh: chữ của trình duyệt, cả câu tới lúc này
    def co_nhanh(self) -> bool:
        return time.monotonic() - self.nh["luc"] < 5.0

    def trung(self, c: str) -> bool:
        """Câu `c` (tới trễ qua ChatGPT Live) chính là (các) câu đường nhanh vừa làm."""
        moi = [x for t, x in self.nh["xong"] if time.monotonic() - t < 7.0]
        if not moi:
            return False
        a = L.khong_dau(L.loc_dem(c)).split()
        for x in [" ".join(moi)] + moi:
            b = L.khong_dau(L.loc_dem(x)).split()
            if not a or not b or difflib.SequenceMatcher(None, " ".join(a), " ".join(b)).ratio() > 0.62 or sum(w in b for w in a) >= 0.75 * len(a):
                return True
        return False

    def _ghi_lam(self, c, luat):
        """Nhớ câu vừa làm ở đường nhanh và chỗ đã làm tới trong đoạn đang nghe."""
        n, t = self.nh, time.monotonic()
        n["xong"] = [x for x in n["xong"] if t - x[0] < 7.0] + [(t, c)]
        n.update(lam_luc=t, luat=luat, bo=n["toan"], chu="", hen=None)

    def _con_lai(self, t: list) -> list:
        """Phần nói thêm sau khi một đoạn đã được làm ("cuộn xuống" đã làm, đoạn thành "cuộn xuống bấm nút lưu"). Trình duyệt hay sửa lại chữ cũ nên so gần đúng quanh chỗ cắt."""
        bo = self.nh["bo"]
        if not bo:
            return t
        cu, tot, k0 = " ".join(bo[-8:]).lower(), -9.0, len(bo)
        for k in range(max(0, len(bo) - 4), min(len(t), len(bo) + 4) + 1):
            d = difflib.SequenceMatcher(None, " ".join(t[max(0, k - 8):k]).lower(), cu).ratio() - 0.015 * abs(k - len(bo))
            if d > tot:
                tot, k0 = d, k
        self.nh["bo"] = t[:k0]
        return t[k0:]

    def tieng(self, noi: bool):
        """Micro báo người dùng đang phát ra tiếng hay vừa im."""
        self.nh["noi"], self.nh["im"] = noi, time.monotonic()
        _do("tieng", noi)

    async def _doi_im(self, lau: float):
        """Đợi tới khi đã im `lau` giây. Phòng ồn (tiếng không bao giờ dứt) thì đợi tối đa hơn 1 giây."""
        het = time.monotonic() + 1.2
        while self.nh["noi"] is not None and time.monotonic() < het and (self.nh["noi"] or time.monotonic() - self.nh["im"] < lau):
            await asyncio.sleep(0.02)

    def nghe_nhanh(self, doan: str, c: str, so: int, xong: bool):
        n = self.nh
        if doan != n["doan"]:
            if not c:
                return
            n.update(doan=doan, so=-1, chu="", bo=[], toan=[])
            self.da_dung = False
        if so <= n["so"]:
            return                              # gói tới trễ, đã có chữ mới hơn
        if time.monotonic() - n["luc"] > 1.5:
            self.buf = ""                       # câu mới: bỏ chữ của ChatGPT Live còn sót từ câu trước
        n["so"], n["luc"] = so, time.monotonic()
        n["toan"] = c.split()
        _do("nghe", c, "| bo:", " ".join(n["bo"]))
        c = " ".join(self._con_lai(n["toan"]))
        if not c:
            return
        if not n["chu"]:
            self.may_noi = False
            self.v.bat_dau_nghe()
        doi = c != n["chu"]
        n["chu"] = c
        if _la_dung(c) and not self.da_dung and not self.v.dang_hoi():
            self.da_dung = True
            self.v.dung()
        if doi:
            self.ui({"t": "nghe", "chu": L.sua_nghe(c)})
        if doi or (xong and n["hen"] is None):
            if n["hen"]:
                n["hen"].cancel()
            n["hen"] = asyncio.ensure_future(self._cho_nhanh(c))

    async def _cho_nhanh(self, c):
        do_ = bool(_DO.search(c.strip(" .,!?")))
        if self.v.dang_hoi():
            await asyncio.sleep(NH_NGAY)
            if L.tra_loi_hoi(c) is not None:
                return self._giao_nhanh(c, True)
        elif not do_:
            await asyncio.sleep(NH_NGAY - 0.05)
            if await self.v.la_ngay(c):
                await asyncio.sleep(0.2 if _KY.search(L.khong_dau(c)) else 0.05)
                await self._doi_im(0.2)
                return self._giao_nhanh(c, True)
            self.v.nghi_truoc(c)
        await asyncio.sleep(NH_DO - NH_NGAY if do_ else NH_AI - NH_NGAY)
        await self._doi_im(0.5)
        if not self.may_noi and (L.la_lenh(c) or self.da_dung):
            self._giao_nhanh(c, False)

    def _giao_nhanh(self, c, luat):
        self._ghi_lam(c, luat)
        self._giao(c, "nhanh")

    async def _doi_chieu(self):
        """ChatGPT Live nghe ra khác ("Shopee" chứ không phải "sport") và câu đó làm được ngay, trong lúc AI còn chưa làm bước nào: theo ChatGPT Live."""
        await asyncio.sleep(0.2)
        await self._doi_im(0.3)
        c, n = L.nfc(self.buf), self.nh
        moi_lam = time.monotonic() - n["lam_luc"] < 4.0
        if not c or (moi_lam and n["luat"]) or _DO.search(c.strip(" .,!?")) or self.v.dang_hoi() or not await self.v.la_ngay(c):
            return
        if moi_lam and not self.v.chua_lam():
            return
        if n["hen"]:
            n["hen"].cancel()
        self._ghi_lam(c, True)
        self._giao(c, "live sửa")

    def chu(self, d: str):
        """Một mẩu chữ vừa nghe được."""
        cu, self.luc = self.luc, time.monotonic()
        if self.buf and self.luc - cu > 3.0:
            self.buf = ""                       # lời bâng quơ từ lâu, không dính vào câu mới
        if not self.buf.strip():
            if not d.strip():
                return
            duoi = L.khong_dau(d)
            if self.luc - self.cuoi_luc < 1.0 and (not duoi or (" " + self.cuoi).endswith(" " + duoi)):
                return                          # đuôi của câu vừa làm
            if not self.co_nhanh():
                self.may_noi = self.da_dung = False
                self.v.bat_dau_nghe()
        self.buf += d
        c = L.nfc(self.buf)
        if self.co_nhanh():                     # đường nhanh đang lo: chữ này chỉ để đối chiếu và để dành khi đường nhanh hỏng
            if self.hen:
                self.hen.cancel()
            self.hen = asyncio.ensure_future(self._doi_chieu())
            return
        if not self.da_dung and _la_dung(c) and not self.v.dang_hoi():
            self.da_dung = True                 # dừng NGAY từ tiếng đầu, không đợi hết câu; nói tiếp "thôi, mở cái khác" thì phần sau vẫn là lệnh
            self.v.dung()
        self.ui({"t": "nghe", "chu": L.sua_nghe(c)})
        self._hen(c, het=not d.strip() or bool(re.search(r"[.!?]\s*$", d)))

    def _hen(self, c, het=False):
        if self.hen:
            self.hen.cancel()
        self.hen = asyncio.ensure_future(self._cho(c, het))

    async def _cho(self, c, het):
        do_ = bool(_DO.search(c.strip(" .,!?")))
        if self.v.dang_hoi():
            await asyncio.sleep(0.15 if het else IM_NGAY)
            if L.tra_loi_hoi(c) is not None:
                return self._giao(self._lay(), "im")
        elif not do_:
            await asyncio.sleep(0.12 if het else IM_NGHI)
            ngay = await self.v.la_ngay(c)
            if ngay:
                await asyncio.sleep(0 if het else IM_NGAY - IM_NGHI)
                return self._giao(self._lay(), "im")
            self.v.nghi_truoc(c)
        # (21/12/2026) chữ đã chốt câu (có dấu chấm) và câu là lệnh: làm sau 0,35 giây, khỏi chờ đủ 1 giây im
        await asyncio.sleep(IM_DO if do_ else (0.35 if het and L.la_lenh(c) else IM_LAM - IM_NGHI))
        if not self.may_noi and (L.la_lenh(c) or self.da_dung):
            self._giao(self._lay(), "im lau")

    def _lay(self) -> str:
        c, self.buf = L.nfc(self.buf), ""
        self.cuoi, self.cuoi_luc = L.khong_dau(c), time.monotonic()
        if self.hen and self.hen is not asyncio.current_task():
            self.hen.cancel()
        self.hen = None
        return c

    def chuyen_loi(self, ca: str):
        """ChatGPT Live báo: người dùng nói xong, đây là việc cần làm."""
        c = ghep_duoi(self.buf, ca)
        if not c:
            return                              # câu này đã làm từ trước khi lời chuyển tới
        n = self.nh
        if self.trung(c):
            self.buf = ""
            return
        if self.co_nhanh():
            if n["hen"]:
                n["hen"].cancel()
            if n["chu"] and any(time.monotonic() - t < 7.0 for t, _ in n["xong"]):
                c = n["chu"]                    # phần đầu câu đã làm rồi, chỉ còn phần này
            self._ghi_lam(c, False)
        self.buf = c
        self._giao(self._lay(), "chuyen")

    def may_tra_loi(self):
        """ChatGPT Live tự trả lời: câu vừa rồi là chuyện phiếm, không phải lệnh (trừ khi nó rõ ràng là lệnh)."""
        if self.nh["chu"] and not L.la_lenh(self.nh["chu"]):
            self.may_noi = True
            self.nh["bo"] = self.nh["toan"]
            self.nh["chu"] = ""
        if self.buf.strip() and not L.la_lenh(self.buf):
            self.may_noi = True
            self._lay()

    def _giao(self, c, nguon):
        if not c or (L.chi_dem(c) and not self.v.dang_hoi()):
            return                              # "giúp anh" về trễ: đuôi của câu vừa làm
        _do("GIAO", nguon, "|", c)
        self.ui({"t": "nghe", "chu": L.sua_nghe(c), "xong": True})
        if _la_dung(c):
            return None if self.da_dung else self.v.dung()
        if self.da_dung:
            c = re.sub(r"^\s*(?:thôi|dừng lại|dừng|ngừng|ngưng)\b[\s,.]*", "", c, flags=re.I)
            if not c or L._DUNG.fullmatch(L.gon_cau(c)) or not L.la_lenh(c):
                return
        if self.v.dang_hoi():
            r = L.tra_loi_hoi(c)
            if r is not None:
                return self.v.tra_loi(r)
            if not L.la_lenh(c):
                return self.ui({"t": "nhac", "chu": "Anh nói \"có\" hoặc \"không\" giúp em."})
        elif L.tra_loi_hoi(c) is not None and len(c.split()) <= 4:
            return                              # "ừ", "ok em" khi không hỏi gì
        self.v.lam(c, bool(_NOI_TIEP.match(c)))


class Phien:
    """Một cuộc gọi ChatGPT Live."""

    def __init__(self, viec, ui, giong="juniper", home="", getter=None):
        self.ui, self.giong, self.home = ui, giong if giong in GIONG else GIONG[0], home
        self.tai = Tai(viec, ui)
        self.viec = viec
        self.srv = self.q = None
        self.tid = self.cwd = ""
        self.sdp = None
        self.dong_ = False
        self.hang, self.t_noi, self.noi_task = [], 0.0, None
        self.hoat_dong = time.monotonic()
        self.nen: set = set()
        self.tam_dung = False                   # (22/12/2026) anh bấm "Tạm dừng mic": micro đã câm, chữ nào lọt về cũng bỏ, việc đang làm vẫn chạy
        if getter is None:
            import codex_realtime
            getter = codex_realtime.get_app_server
        self.getter = getter

    def nghe_nhanh(self, doan, c, so, xong):
        if self.tam_dung:
            return
        self.hoat_dong = time.monotonic()
        if c and self._tieng_vong(c):
            return
        self.da_nghe = self.da_nghe or bool(c)
        self.tai.nghe_nhanh(doan, c, so, xong)

    def tieng(self, noi):
        self.tai.tieng(noi)

    def _tieng_vong(self, c) -> bool:
        """Micro nghe lại chính câu em vừa nói qua loa."""
        if time.monotonic() - max(self.t_noi, self._dua_luc) > 4.0:
            return False
        a = L.khong_dau(c)
        return len(a.split()) >= 2 and any(len(x) > 6 and (a in x or difflib.SequenceMatcher(None, a, x[:len(a) + 6]).ratio() > 0.72) for x in (L.khong_dau(self.vua_noi), L.khong_dau(self.loi_no)))

    def _chay(self, c):
        t = asyncio.ensure_future(c)
        self.nen.add(t)
        t.add_done_callback(self.nen.discard)
        return t

    async def mo(self, sdp: str) -> str:
        self.srv = await (self.getter(self.home) if self.home else self.getter())
        self.cwd = tempfile.mkdtemp(prefix="tisa-noi-")
        r = await self.srv.request("thread/start", {"ephemeral": True, "cwd": self.cwd, "sandbox": "read-only", "approvalPolicy": "never", "developerInstructions": "Reply only: [FINAL]"}, timeout=30)
        self.tid = str((r.get("thread") or {}).get("id") or "")
        if not self.tid:
            raise RuntimeError("Codex không mở được luồng")
        self.q = self.srv.subscribe(self.tid)
        self.sdp = asyncio.get_running_loop().create_future()
        self._chay(self._doc())
        await self.srv.request("thread/realtime/start", {
            "threadId": self.tid, "version": "v3", "outputModality": "audio", "transport": {"type": "webrtc", "sdp": sdp}, "prompt": NHAC, "initialItems": MOI, "voice": self.giong,
            "includeStartupContext": False, "clientManagedHandoffs": True, "delegationAckFiller": False, "flushTranscriptTailOnSessionEnd": False,
            "realtimeStartInstructions": "Do no work. Reply only: [FINAL]"}, timeout=25)
        return await asyncio.wait_for(self.sdp, 20)

    async def _doc(self):
        while True:
            try:
                m = await asyncio.wait_for(self.q.get(), 20)
            except asyncio.TimeoutError:
                if time.monotonic() - self.hoat_dong > NGU and not self.viec.ban():
                    self.ui({"t": "nghi", "ly_do": "im_lau"})
                continue
            k, p = str(m.get("method") or ""), m.get("params") or {}
            if k == "thread/realtime/transcript/delta":
                d = str(p.get("delta") or "")
                if p.get("role") == "user" and self.tam_dung:
                    pass
                elif p.get("role") == "user":
                    self.hoat_dong = time.monotonic()
                    self.da_nghe = self.da_nghe or bool(d.strip())
                    self.tai.chu(d)
                elif d:
                    if time.monotonic() - self.t_noi > 1.5:
                        self.ui({"t": "dang_noi"})
                        self.tu_noi = not self._vua_dua()
                        if self.tu_noi and not self.da_nghe:
                            self.tu_noi = False     # anh chưa nói gì mà nó tự mở lời ("Em là ChatGPT."): tắt loa, không hiện
                            self.ui({"t": "cam_loa", "co": True})
                        elif self.tu_noi and time.monotonic() - self.t_chuyen < 7 and self.t_chuyen > self.tai.luc - 1.0:
                            self.tu_noi = False     # việc đã giao rồi mà nó vẫn nói thêm "để em làm nhé": lời này tới trễ hơn việc, tắt loa một câu
                            self.ui({"t": "cam_loa", "co": True})
                        elif self.tu_noi:
                            self.tai.may_tra_loi()
                        self.loi_no, self.la = "", False
                    self.loi_no += d
                    if self.tu_noi and not self.la and tieng_la(self.loi_no):
                        self.la = True
                        self.ui({"t": "cam_loa", "co": True})
                    self.t_noi = self.hoat_dong = time.monotonic()
            elif k == "thread/realtime/transcript/done":
                if p.get("role") == "assistant" and self.tu_noi:
                    if self.la or tieng_la(p.get("text")):
                        self.tu_noi = False
                        self.ui({"t": "noi_xong", "chu": "Em nghe chưa rõ, anh nói lại giúp em."})
                    else:
                        self.ui({"t": "noi_xong", "chu": L.nfc(p.get("text"))})
                if p.get("role") == "assistant":
                    self.loi_no, self.la = "", False
            elif k == "thread/realtime/itemAdded":
                it = p.get("item") or {}
                if it.get("type") == "handoff_request" and not self.tam_dung:
                    self.t_chuyen = time.monotonic()
                    self.tai.chuyen_loi(str(it.get("input_transcript") or ""))
            elif k == "turn/started":           # mỗi lần chuyển lời Codex tự mở một lượt: chặn, việc do TISA BOT làm
                t = str((p.get("turn") or {}).get("id") or p.get("turnId") or "")
                if t:
                    self._chay(self._im("turn/interrupt", {"threadId": self.tid, "turnId": t}))
            elif k == "thread/realtime/sdp":
                if not self.sdp.done():
                    self.sdp.set_result(str(p.get("sdp") or ""))
            elif k in ("thread/realtime/error", "thread/realtime/closed", "_exit"):
                if self.dong_:
                    return
                chu = str(p.get("message") or p.get("reason") or "Codex đã thoát")
                if not self.sdp.done():
                    self.sdp.set_exception(RuntimeError(chu))
                else:
                    self.ui({"t": "nghi", "ly_do": "ngat", "chu": chu[:200]})
                return

    async def _im(self, k, p):
        try:
            await self.srv.request(k, p, timeout=8)
        except Exception:  # noqa: BLE001
            pass

    # ---- nói
    _dua_luc = 0.0
    tu_noi = False
    loi_no, la, da_nghe, vua_noi = "", False, False, ""
    t_chuyen = -99.0

    def _vua_dua(self) -> bool:
        return time.monotonic() - self._dua_luc < 4.0

    def noi(self, chu: str):
        chu = L.nfc(chu)[:420]
        if chu and not self.dong_ and self.tid:
            self.hang.append(chu)
            if self.noi_task is None or self.noi_task.done():
                self.noi_task = self._chay(self._xa())

    def im(self):
        self.hang.clear()

    async def _xa(self):
        while self.hang and not self.dong_:
            t = time.monotonic()
            while time.monotonic() - t < 12 and (time.monotonic() - self.t_noi < 0.7 or time.monotonic() - self._dua_luc < 1.4):
                await asyncio.sleep(0.05)       # đang đọc câu trước: đưa thêm lúc này là hai câu trộn vào nhau
            if not self.hang or self.dong_:
                return
            chu = self.hang.pop(0)
            self._dua_luc = time.monotonic()
            self.vua_noi = chu
            self.ui({"t": "cam_loa", "co": False})
            await self._im("thread/realtime/appendSpeech", {"threadId": self.tid, "text": chu})

    async def dong(self):
        if self.dong_:
            return
        self.dong_ = True
        self.hang.clear()
        for h in (self.tai.hen, self.tai.nh["hen"]):
            if h:
                h.cancel()
        if self.srv is not None and self.tid:
            await self._im("thread/realtime/stop", {"threadId": self.tid})
            try:
                self.srv.unsubscribe(self.tid)
            except Exception:  # noqa: BLE001
                pass
        for t in list(self.nen):
            if t is not asyncio.current_task():
                t.cancel()
        if self.cwd:
            shutil.rmtree(self.cwd, ignore_errors=True)


def loi_de_hieu(s: str) -> str:
    if re.search(r"usage.?limit|quota|credits|rate.?limit", s, re.I):
        return "Gói ChatGPT đang hết lượt giọng nói"
    if re.search(r"401|unauthor|log ?in|sign ?in|token", s, re.I):
        return "ChatGPT chưa đăng nhập hoặc đã hết hạn (nối lại ở trang Models)"
    if re.search(r"TimeoutError|giây", s):
        return "ChatGPT trả lời chậm quá"
    print("[noi_la_lam] ChatGPT Live: %s" % s[:300], file=sys.stderr)
    return "Chưa mở được giọng ChatGPT"
