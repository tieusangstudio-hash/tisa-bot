"""Cuộc gọi Giao tiếp: MỖI LÚC MỘT VIỆC trên màn hình, lời nói thêm gộp vào việc đang làm (chủ báo 24/12/2026).

Chủ: "nói với cộng sự thì nó nhận 2-3 tin rồi chồng chéo lên nhau, trả lời hết cái này đến cái kia, thao tác lộn xộn, điền rồi
sửa tới sửa lui, đang đúng lại sửa thành sai". Nguyên nhân: mỗi đoạn lời nói thành một việc riêng, tối đa 3 bộ não chạy SONG SONG
trên cùng một trang web và cùng một con chuột, không việc nào biết việc kia đang làm gì.

Ở đây là luật cứng ở máy chủ, không trông vào việc model nhớ:

  GomLoi            chờ anh nói hết câu rồi mới giao; các mẩu tới trong lúc chờ gộp thành MỘT yêu cầu.
  chay(...)         chạy một việc của bộ não chính kèm hộp thư: lời anh nói thêm được đưa vào giữa chừng, phần chưa kịp đọc thì
                    làm tiếp ngay sau đó, cuối cùng chỉ MỘT câu trả lời.
  quyet(...)        câu mới tới lúc đang có việc: gộp vào việc đang làm, hay được chạy riêng (chỉ khi rõ ràng không đụng màn hình).
  giu_tay(...)      một trang web tại một thời điểm chỉ một việc được bấm và điền.
  dan_viec_tay()    cách nghĩ khi làm trên màn hình: đọc hiểu cả biểu mẫu, tra cứu chỗ chưa chắc, điền một lần, kiểm một lần, dừng.
"""
from __future__ import annotations

import asyncio
import re
import threading
import time
import unicodedata

import steer_inbox

CHO_IM_S = 1.0          # anh im chừng này mới coi là nói xong một yêu cầu
CHO_IM_NHANH_S = 0.3    # lệnh điều khiển ngắn ("cuộn xuống"): chỉ đợi hết câu
CHO_THEM_S = 0.4        # vừa nhận thêm một mẩu thì đợi thêm chút xem còn mẩu nữa không
CHO_TOI_DA_S = 7.0      # nói liên tục mãi thì cũng phải bắt đầu làm
CHO_NHANH_TOI_DA_S = 2.5
VONG_TOI_DA = 4         # số lần làm tiếp phần lời nói thêm chưa kịp đọc
GIU_TAY_S = 20.0        # việc vừa thao tác trong chừng này giây thì vẫn đang cầm chuột


def _chuan(s) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", str(s or ""))).strip()


def _tu(s) -> str:
    return " ".join(re.findall(r"[^\W_]+", _chuan(s).lower()))


# ---------------------------------------------------------------- hiểu câu nói thuộc loại nào
_TAY = re.compile(
    r"(?<!\w)(?:bấm|nhấn|ấn vào|nhấp|click|kích vào|điền|nhập|gõ|cuộn|lướt xuống|kéo thả|dán vào|tích vào|tick|"
    r"trình duyệt|chrome|safari|trang web|website|trang này|trang đó|tab|biểu mẫu|\bform\b|màn hình|con chuột|cửa sổ|capcut|"
    r"google ?maps?|gg ?maps?|bản đồ|hồ sơ (?:doanh nghiệp|google|kinh doanh)|google (?:business|doanh nghiệp)|"
    r"đăng ký|đăng nhập|xác minh|tải (?:hình|ảnh|tệp|file|video)? ?lên|upload|"
    r"tạo (?:cho \w+ )?(?:(?:cái|một|1) )?(?:tài khoản|trang|fanpage|hồ sơ|chiến dịch|quảng cáo|nhóm|kênh|gian hàng|cửa hàng)|"
    r"(?:mở|vào|vô) (?!rộng)\w+)", re.I)

_DOC_LAP = re.compile(
    r"doanh (?:thu|số)|báo cáo|số liệu|thống kê|lợi nhuận|chi phí|đơn hàng|bao nhiêu (?:đơn|lead|inbox|khách|tiền)|"
    r"(?<!\w)(?:soạn|viết|dịch|tóm tắt|tổng hợp|phân tích|lên kế hoạch|lên ý tưởng|gợi ý|nghiên cứu|tìm hiểu|tra cứu|thiết kế|vẽ|tạo (?:ảnh|hình|video))(?!\w)|"
    r"nhắc (?:anh|chị|em|mình|tôi)|hẹn giờ|đặt lịch|lịch (?:hẹn|làm|họp|hôm nay|ngày mai|tuần này)|thời tiết|hộp thư|ghi nhớ", re.I)

# Đang nói về chính việc dở dang: chỉ trỏ, sửa, bổ sung, trả lời câu em hỏi.
_NOI_VIEC_CU = re.compile(
    r"(?<!\w)(?:đó|này|kia|ấy|trên|vừa rồi|vừa nãy|hồi nãy|lúc nãy|khi nãy|chỗ|ô|mục|bước|phần|dòng|nút|"
    r"sửa|đổi|thay|thêm|bớt|xoá|xóa|nhầm|sai|đúng|chưa đúng|không phải|mà là|ý anh|ý là|tiếp|tiếp tục|xong|rồi)(?!\w)"
    r"|(?<!\w)là (?!bao nhiêu|gì|sao|thế nào|như thế nào|ai|khi nào|mấy)", re.I)

# Việc phải đọc hiểu trang rồi mới làm được: không đưa cho đường làm nhanh "Nói là làm" (nó chỉ hợp từng thao tác lẻ).
_CAN_HIEU = re.compile(
    r"(?:tạo|lập|mở|làm|đăng ký|thiết lập|cài đặt|hoàn thiện|hoàn tất|cập nhật|xác minh)\b.{0,30}\b"
    r"(?:hồ sơ|tài khoản|fanpage|biểu mẫu|form|gian hàng|doanh nghiệp|google ?maps?|gg ?maps?|chiến dịch|quảng cáo)"
    r"|(?:điền|nhập|khai)\b.{0,25}\b(?:thông tin|biểu mẫu|form|địa chỉ|hồ sơ|đầy đủ|giúp|hết|các ô|mấy ô|vào đó|vô đó)"
    r"|(?:đăng ký|xác minh)\b", re.I)


def la_viec_tay(cau) -> bool:
    """Câu này cần thao tác trên trang web hay ứng dụng (bấm, điền, mở trang...)."""
    return bool(_TAY.search(_chuan(cau)))


def la_doc_lap(cau) -> bool:
    """Câu này RÕ RÀNG là việc khác, làm được mà không đụng màn hình (số liệu, soạn bài, nhắc hẹn). Cố ý hẹp: nghi ngờ thì gộp vào
    việc đang làm, vì gộp nhầm chỉ làm chậm một chút còn tách nhầm là hai việc giành nhau con chuột."""
    c = _chuan(cau)
    if len(c.split()) < 3 or la_viec_tay(c) or _NOI_VIEC_CU.search(c):
        return False
    return bool(_DOC_LAP.search(c))


def can_hieu(cau) -> bool:
    return bool(_CAN_HIEU.search(_chuan(cau)))


def buoc_la_tay(buoc) -> bool:
    """Bước đang chạy của bộ não ("⚙ Đang dùng công cụ: tisa_browser_do") có phải đang cầm chuột."""
    b = str(buoc or "").lower()
    return "tisa_browser" in b or "tisa_desktop" in b or "trình duyệt" in b or "computer" in b


# ---------------------------------------------------------------- chờ anh nói hết câu, gộp các mẩu
def gop(cu, moi) -> str:
    """Gộp hai mẩu lời nói thành một yêu cầu, không lặp phần trùng."""
    cu, moi = _chuan(cu), _chuan(moi)
    a, b = _tu(cu), _tu(moi)
    if not a:
        return moi
    if not b or (" %s " % b) in (" %s " % a):
        return cu
    if (" %s " % a) in (" %s " % b):
        return moi
    try:
        import voice_live
        if voice_live.is_extended_request(cu, moi):
            return moi
        if voice_live.is_same_request(cu, moi):
            return cu
    except Exception:  # noqa: BLE001
        pass
    ta, tb = cu.split(), moi.split()
    for n in range(min(len(ta), len(tb), 12), 1, -1):         # đuôi câu trước trùng đầu câu sau: nối liền, bỏ phần lặp
        if _tu(" ".join(ta[-n:])) == _tu(" ".join(tb[:n])):
            return " ".join(ta + tb[n:])
    return cu.rstrip(" .,;") + ". " + moi


def _dau_noi(prov):
    """(chữ đang nghe dở, lúc nghe được lần cuối) của nhà cung cấp giọng, không có thì ("", 0)."""
    chu = str(getattr(prov, "_user_buf", "") or "")
    luc = 0.0
    for ten in ("_user_last_at", "_user_at"):
        try:
            luc = max(luc, float(getattr(prov, ten, 0.0) or 0.0))
        except (TypeError, ValueError):
            pass
    return chu, luc


class GomLoi:
    """Của MỘT cuộc gọi. Mẩu đầu tiên mở cửa sổ chờ; mẩu tới sau trong lúc đó được gộp vào, không thành việc riêng."""

    def __init__(self, dong_ho=time.monotonic):
        self._cau = None
        self._luc = 0.0
        self._bo = False
        self._gio = dong_ho
        self.so_mau = 0          # số mẩu đã gộp của lần chờ gần nhất

    def dang_mo(self) -> bool:
        return self._cau is not None

    def them(self, cau) -> None:
        self._cau = gop(self._cau or "", cau)
        self.so_mau += 1
        self._luc = self._gio()

    def huy(self) -> bool:
        """Anh bảo dừng khi việc còn chưa kịp giao."""
        if self._cau is None:
            return False
        self._bo = True
        return True

    async def cho(self, cau, prov, nhanh=False, con_goi=None) -> str:
        """Chờ anh nói xong rồi trả yêu cầu đã gộp ("" = anh đã bảo thôi). `con_goi()` False (cúp máy) thì giao luôn, không chờ."""
        self._cau, self._luc, self._bo, self.so_mau = _chuan(cau), self._gio(), False, 1
        t0 = self._gio()
        im = CHO_IM_NHANH_S if nhanh else CHO_IM_S
        toi_da = CHO_NHANH_TOI_DA_S if nhanh else CHO_TOI_DA_S
        chu0, luc0 = _dau_noi(prov)
        nghe = max(luc0, t0 if chu0.strip() else 0.0)
        try:
            while not self._bo:
                if con_goi is not None and not con_goi():
                    break
                now = self._gio()
                chu, luc = _dau_noi(prov)
                if chu != chu0:
                    if chu.strip():
                        nghe = now
                    chu0 = chu
                nghe = max(nghe, luc)
                if now - t0 >= toi_da:
                    break
                if now - nghe >= im and (nhanh or now - self._luc >= CHO_THEM_S):
                    break
                await asyncio.sleep(0.05)
            return "" if self._bo else str(self._cau or "")
        finally:
            self._cau = None


def cau_day_du(yeu_cau, vua_noi) -> str:
    """Yêu cầu là một MẨU của câu anh vừa nói thì dùng trọn câu; còn lại giữ yêu cầu model đã viết."""
    yc, vn = _chuan(yeu_cau), _chuan(vua_noi)
    a, b = _tu(yc), _tu(vn)
    if a and b and len(b.split()) > len(a.split()) and (" %s " % a) in (" %s " % b):
        return vn
    return yc or vn


# ---------------------------------------------------------------- sổ việc đang chạy của từng khung chat
_khoa = threading.Lock()
_VIEC: dict = {}         # hộp thư -> {"sid", "yeu_cau", "tay", "luc", "khoa"}


def hop_thu(khoa_mach) -> str:
    return "goi:" + str(khoa_mach or "")


def dang_chay(sid) -> list:
    """Các việc bộ não chính đang làm cho khung chat này do cuộc gọi giao, việc cầm chuột đứng trước."""
    with _khoa:
        ds = [dict(v, hop=h) for h, v in _VIEC.items() if v["sid"] == str(sid)]
    return sorted(ds, key=lambda v: (not v["tay"], v["luc"]))


def dang_lam_tay(sid) -> bool:
    return any(v["tay"] for v in dang_chay(sid))


def ghi_buoc(hop, buoc) -> None:
    """Việc vừa dùng tới trình duyệt hay máy tính: từ giờ nó là việc đang cầm chuột."""
    if buoc_la_tay(buoc):
        with _khoa:
            if hop in _VIEC:
                _VIEC[hop]["tay"] = True


def quyet(sid, cau, toi_da=3) -> tuple:
    """Câu mới trong lúc gọi: ("chay", "") chưa có việc nào | ("gop", hộp thư) đưa vào việc đang làm | ("rieng", "") chạy riêng được."""
    ds = dang_chay(sid)
    luot_go = steer_inbox.INBOX.running(str(sid)) if sid else False      # lượt gõ chữ trong đúng khung chat này đang chạy
    if not ds and not luot_go:
        return "chay", ""
    if len(ds) < toi_da:
        if la_doc_lap(cau):
            return "rieng", ""
        if ds and not luot_go and not any(v["tay"] for v in ds) and la_viec_tay(cau) and not _NOI_VIEC_CU.search(_chuan(cau)):
            return "rieng", ""           # việc đang chạy không đụng màn hình, việc mới mới là việc cầm chuột đầu tiên
    return "gop", (ds[0]["hop"] if ds else str(sid))


LOI_GOP = ("[Anh nói thêm qua cuộc gọi, trong lúc em đang làm] «%s»\n"
           "Đây là lời cho việc em ĐANG làm. Sửa hướng hay bổ sung thì áp dụng từ bước kế tiếp: chỉ đổi đúng chỗ anh nhắc, ô nào đã điền đúng giữ nguyên. "
           "Nếu là việc khác thì làm SAU khi xong phần đang dở, không làm song song trên cùng màn hình. Chỉ trả lời MỘT lần ở cuối, gộp cả hai.")

GOP_ACK = ("Đã chuyển lời anh vào việc đang làm, không mở việc mới. Nói tối đa một câu rất ngắn (ví dụ: em ghi nhận, em làm theo luôn), "
           "không gọi lại ask_tisa cho câu này, kết quả báo một lần khi xong.")
GOP_DAY = ("Việc đang làm còn nhiều lời dặn chưa kịp đọc. Nói một câu ngắn: em đang làm theo các lời anh vừa dặn, anh đợi em chút. "
           "Không gọi lại ask_tisa cho câu này.")


def dua_vao(hop, cau, vua_noi="") -> bool:
    """Đưa lời anh vào việc đang chạy. False = không đưa được (việc vừa xong, hoặc còn quá nhiều lời chưa đọc)."""
    c, v = cau_day_du(cau, vua_noi), _chuan(vua_noi)
    chu = LOI_GOP % c
    if v and len(v) < 600 and _tu(v) not in _tu(c) and _tu(c) not in _tu(v):
        chu += "\nNguyên văn anh vừa nói: «" + v + "»."
    return steer_inbox.INBOX.put(str(hop), chu) is not None


def con_chay(hop) -> bool:
    return steer_inbox.INBOX.running(str(hop))


_SUA_CU_THE = re.compile(r"(?<!\w)(?:là|thành|qua)\s+(?!vậy|thế|được|xong|gì|sao)\S+|mới đúng|(?<!\w)sửa (?:lại )?\S+ \S+", re.I)


def la_sua_giua_chung(cau) -> bool:
    """"Khoan đã, địa chỉ là 12 Nguyễn Huệ": có chữ dừng nhưng thật ra là SỬA thông tin của việc đang làm. Đưa vào việc đó, đừng giết nó."""
    con = re.split(r"[,.;:]", _chuan(cau), maxsplit=1)
    return len(con) == 2 and len(con[1].split()) >= 3 and bool(_SUA_CU_THE.search(con[1])) and not re.search(r"(?<!\w)(?:nữa|việc khác|cái khác)(?!\w)", con[0], re.I)


def lap_nguyen(cu, moi) -> bool:
    """Câu mới nằm trọn trong yêu cầu đang làm (model giao lại đúng câu cũ). Cố ý chặt hơn voice_live.is_same_request: "phường Bến Nghé" sửa thành
    "phường Bến Thành" chỉ khác một chữ nhưng là lời SỬA của anh, không được nuốt."""
    a, b = _tu(cu), _tu(moi)
    return bool(a and b) and (" %s " % b) in (" %s " % a)


async def chay(khoa_mach, sid, yeu_cau, gui, hoi, tay=None):
    """Chạy một việc của bộ não chính, nhận được lời anh nói thêm giữa chừng.

    `hoi(chữ)` chạy đúng một lượt bộ não rồi trả câu trả lời. Hộp thư mở trong CHÍNH task này nên engine tìm thấy nó qua ngữ cảnh.
    Lời chưa kịp đọc khi lượt xong thì chạy tiếp ngay trên cùng mạch; trả về một câu trả lời duy nhất."""
    hop = hop_thu(khoa_mach)
    with _khoa:
        _VIEC[hop] = {"sid": str(sid), "yeu_cau": str(yeu_cau or "")[:300], "khoa": str(khoa_mach or ""), "luc": time.time(),
                      "tay": la_viec_tay(yeu_cau) if tay is None else bool(tay)}
    ket, chu = [], gui
    try:
        for _ in range(VONG_TOI_DA):
            the = steer_inbox.INBOX.open(hop)
            thua = []
            try:
                kq = str(await hoi(chu) or "").strip()
            finally:
                thua = steer_inbox.INBOX.close(hop, "", the)
            if kq and not _la_noop(kq):
                ket.append(kq)
            if not thua:
                break
            chu = steer_inbox.followup_prompt([i["text"] for i in thua])
            if ket:
                chu += "\n\n[Phần em vừa làm xong và sẽ báo anh cùng lúc, không làm lại, không nhắc lại nguyên văn]\n" + ket[-1][:1500]
        return "\n\n".join(ket) or (kq if kq else "")
    finally:
        with _khoa:
            _VIEC.pop(hop, None)


def _la_noop(kq) -> bool:
    try:
        import voice_live
        return voice_live.is_noop_result(kq)
    except Exception:  # noqa: BLE001
        return False


# ---------------------------------------------------------------- một trang chỉ một việc được cầm chuột
_TAY_GIU: dict = {}      # trang (ô chat) -> {"ai": khoá lượt, "luc": giây}


def giu_tay(trang, ai) -> str:
    """Việc `ai` sắp bấm hoặc điền trên trang của ô chat `trang`. "" = được làm; có chữ = một việc khác của cuộc gọi đang cầm chuột ở đó."""
    trang, ai = str(trang or ""), str(ai or "")
    if not trang or not ai:
        return ""
    now = time.time()
    with _khoa:
        song = {v["khoa"] for v in _VIEC.values()}
        g = _TAY_GIU.get(trang)
        if g and g["ai"] != ai and now - g["luc"] < GIU_TAY_S and any(g["ai"] == k or g["ai"].startswith(k + "@") for k in song):
            return ("DANG_BAN: một việc khác anh giao qua cuộc gọi đang thao tác trên chính trang này nên em KHÔNG bấm, KHÔNG điền ở đây (hai việc cùng làm là "
                    "điền chồng lên nhau). Làm phần không cần trang web trước, hoặc trả lời anh là em đợi việc kia xong rồi làm tiếp.")
        _TAY_GIU[trang] = {"ai": ai, "luc": now}
        if len(_TAY_GIU) > 200:
            for k in sorted(_TAY_GIU, key=lambda x: _TAY_GIU[x]["luc"])[:80]:
                _TAY_GIU.pop(k, None)
    return ""


# ---------------------------------------------------------------- cách nghĩ khi làm trên màn hình
DAN_TAY = (
    "[CÁCH LÀM VIỆC TRÊN MÀN HÌNH, làm đúng thứ tự]\n"
    "1. HIỂU TRƯỚC: mở đúng trang rồi đọc cả biểu mẫu một lượt (tisa_browser_look op=bieu_mau): mỗi ô có nhãn gì, gợi ý gì, bắt buộc không, có sẵn gì, chọn trong danh sách nào. "
    "Tự trả lời \"ô này trang cần thông tin gì\" rồi mới điền; không đoán theo vị trí ô.\n"
    "2. LẤY THÔNG TIN THẬT: hồ sơ doanh nghiệp, bộ nhớ, lời anh vừa nói. Chỗ nào chưa chắc (tên phường xã mới, mã bưu chính, danh mục ngành, trang yêu cầu gì) thì TRA TRÊN MẠNG trước. "
    "Từ 01/07/2025 Việt Nam còn 34 tỉnh thành, bỏ cấp quận huyện, nhiều phường xã đã gộp và đổi tên: có địa chỉ cũ thì tra tên phường xã mới, rồi chọn đúng mục mà trang có.\n"
    "3. THIẾU THÌ HỎI MỘT LẦN: gom mọi thứ còn thiếu thành một câu hỏi ngắn. Không bịa số điện thoại, địa chỉ, giờ mở cửa.\n"
    "4. ĐIỀN MỘT LẦN: tisa_browser_do op=dien_bieu_mau điền nhiều ô cùng lúc. Ô có gợi ý xổ ra (địa chỉ, danh mục) thì chọn đúng dòng gợi ý.\n"
    "5. KIỂM MỘT LẦN rồi đi tiếp: ô công cụ báo đã đúng thì KHÔNG điền lại, KHÔNG sửa cho đẹp. Chỉ sửa khi trang báo lỗi ở ô đó hoặc anh bảo sửa. "
    "Bấm mà trang không đổi thì nhìn lại trang tìm nguyên nhân (hộp thoại che, thiếu ô bắt buộc), không bấm lặp.\n"
    "6. Bước cuối có tính gửi đi, đăng, thanh toán thì dừng lại hỏi anh. Báo kết quả một lần, ngắn: đã điền gì, còn thiếu gì.\n\n")


def dan_viec_tay(cau) -> str:
    """Khối dặn cách làm, chỉ gắn cho việc phải đọc hiểu trang."""
    return DAN_TAY if can_hieu(cau) or (la_viec_tay(cau) and len(_chuan(cau).split()) >= 8) else ""


CHI_DU_LIEU = ("[Con chuột và trình duyệt đang bận một việc khác của anh. Việc này làm bằng dữ liệu, tệp và công cụ có sẵn; "
               "KHÔNG dùng tisa_browser_do, tisa_desktop_do.]\n\n")
