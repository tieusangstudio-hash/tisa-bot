"""tisa_tai_khoan.py - Đăng nhập TISA BOT bằng tài khoản ở tisaagent.com (chủ duyệt 20/12/2026).

Chủ: "công cụ cài đặt trên máy tính của học viên chạy trên học viên, nhưng tên miền và tài khoản thì của trên web của mình".
Dữ liệu và mọi việc AI vẫn nằm trên máy này. Trang tài khoản (gọi là Cổng) chỉ lo: ai đang dùng, máy nào là MÁY CHÍNH, địa chỉ
riêng ten.tisaagent.com, và két dự phòng (gói đã mã hoá ở máy này rồi mới gửi đi).

Ba trạng thái của một máy:
  - máy chính: trực khách, chạy lịch, giữ địa chỉ web, cất két mỗi đêm. Mỗi tài khoản chỉ có một.
  - máy phụ: dùng chat bình thường nhưng kênh, lịch, Zalo, bảng giao việc đám mây đều tạm dừng (dùng lại chế độ cách ly của
    tisa_chuyen_may), nên hai máy không đá văng kết nối của nhau.
  - chưa chọn: vừa đăng nhập khi tài khoản đã có máy chính khác. Giữ nguyên mọi thứ như cũ tới khi anh/chị chọn.

Nguyên tắc: Cổng tắt hay mất mạng thì máy này chạy tiếp y như cũ, không bao giờ khoá oan. Chỉ câu trả lời rõ ràng của Cổng
(Admin tạm khoá, máy bị gỡ, máy khác lên thay) mới đổi gì ở đây. Hết hạn gói chỉ dừng địa chỉ web và két, TISA BOT vẫn dùng được.

Đăng nhập không gõ mật khẩu vào TISA BOT: mở trình duyệt sang Cổng, bấm Đồng ý, Cổng đưa trình duyệt quay về 127.0.0.1 kèm số
xác nhận. Người khác gửi link dụ đồng ý thì máy của họ không có số đó.

Vào thẳng (V5.07, chủ báo 23/12/2026: học viên gõ email tisaagent.com vào màn đăng nhập của máy nên luôn sai, lại không thấy nút nối):
trang /tisa-tai-khoan/ mở được khi chưa đăng nhập TISA BOT. Người ngồi trước chính máy đó, máy mới còn mật khẩu có sẵn hoặc máy đã nối đúng
tài khoản này, đồng ý trên tisaagent.com xong là vào luôn. Xem kieu_vao().

Cấu hình: server/tisa_tai_khoan.json. Trạng thái: STATE_DIR/tai-khoan/trang-thai.json (không đi theo gói chuyển máy).
Biến để thử: TISA_TAI_KHOAN_CONG (địa chỉ Cổng), TISA_KICH_HOAT_MAY_ID (dấu máy).
"""
from __future__ import annotations

import contextlib
import hashlib
import json
import os
import platform
import re
import secrets
import shutil
import sys
import threading
import time
from pathlib import Path

try:    # cấp module: FastAPI đọc chú thích kiểu dạng chuỗi theo tên toàn cục
    from fastapi import Request
except Exception:  # noqa: BLE001 - chạy từ dòng lệnh
    Request = None

import tisa_chuyen_may as cm

THU_MUC = cm.STATE_DIR / "tai-khoan"
TEP = THU_MUC / "trang-thai.json"
TEP_CAU_HINH = Path(__file__).parent / "tisa_tai_khoan.json"
NHIP_THUONG = 120
NHIP_NHANH = 15               # lúc đang đổi máy chính hoặc có người mở trang
GIO_CAT = (1, 6)              # cất két trong khoảng 1 đến 6 giờ sáng; máy hay tắt đêm thì quá 30 giờ là cất luôn

# Két chỉ giữ phần nhẹ. Video, kết quả, trình duyệt, tệp dựng lại được: không cất.
KET_BO_TIEN_TO = tuple("trang-thai/" + x + "/" for x in (
    "accounts",                # đăng nhập các tài khoản AI phụ: mỗi máy một lượt đăng nhập riêng
    "trinh-duyet", "local-ear", "nhieu-may", "chuyen-may", "sao-luu", "video", "kich_hoat", "tai-khoan", "cat-khi-cap-nhat", "bin",
    "branding-cache", "thung-rac-tisa", "temp", ".khoi-phuc-cho"))
KET_BO_THU_MUC = {"04-ket-qua", "03 - ket qua", "output", "node_modules", ".git", "cache", "code cache", "gpucache", "service worker",
                  "cachestorage", "crashpad", "shadercache", "grshadercache", "dawncache", "optimization_guide_model_store", "component_crx_cache"}
KET_NANG_CHU = 60 * 1024 * 1024
KET_NANG_KHAC = 3 * 1024 * 1024
DUOI_CHU = cm.DUOI_CHU + cm.DUOI_SQLITE + (".py", ".js", ".html", ".css", ".sh", ".docx", ".xlsx", ".pdf")

_khoa = threading.RLock()
_khoa_nhip = threading.Lock()
_noi: dict = {}                # lượt đăng nhập đang chờ (chỉ trong bộ nhớ)
_vao_xong: dict = {}           # lượt vào từ màn đăng nhập vừa đồng ý xong, đợi trình duyệt đó nhận phiên
MK_GOC = "123456"              # mật khẩu có sẵn của bản cài (env.example), ai cũng biết
_mk_goc = {"dau": None, "goc": False}
_viec = {"loai": "", "chu": "", "phan_tram": 0, "loi": "", "xong": ""}
_mo_trang = [0.0]
_loi_ve = [""]                 # vì sao lần quay về gần nhất không vào được, để trang nói rõ
_danh_thuc = threading.Event()
_cache = {"mt": None, "d": {}}


# ------------------------------------------------------------------ trạng thái
def cau_hinh() -> dict:
    try:
        d = json.loads(TEP_CAU_HINH.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        d = {}
    moi = (os.getenv("TISA_TAI_KHOAN_CONG") or "").strip()
    cong = (moi or str(d.get("cong") or "")).rstrip("/")
    if not re.match(r"https://[\w.-]+$|http://(127\.0\.0\.1|localhost):\d+$", cong):
        cong = ""
    return {"bat": bool(cong) and (bool(moi) or bool(d.get("bat"))), "cong": cong}


def doc() -> dict:
    """Trạng thái máy này. Nhớ theo giờ sửa tệp vì cổng kích hoạt hỏi ở mỗi yêu cầu."""
    with _khoa:
        try:
            mt = TEP.stat().st_mtime_ns
        except OSError:
            return {}
        if mt != _cache["mt"]:
            try:
                d = json.loads(TEP.read_text(encoding="utf-8"))
                _cache.update(mt=mt, d=d if isinstance(d, dict) else {})
            except (OSError, ValueError):
                return dict(_cache["d"])
        return json.loads(json.dumps(_cache["d"]))


def ghi(**doi) -> dict:
    """Đổi vài mục rồi ghi. Giá trị None = xoá mục đó."""
    with _khoa:
        d = doc()
        for k, v in doi.items():
            if v is None:
                d.pop(k, None)
            else:
                d[k] = v
        THU_MUC.mkdir(parents=True, exist_ok=True)
        tam = TEP.with_suffix(".tmp")
        tam.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
        try:
            os.chmod(tam, 0o600)
        except OSError:
            pass
        os.replace(tam, TEP)
        _cache["mt"] = None
        if "khoa" in doi or "bi_khoa" in doi:
            try:        # vào hay bị khoá có hiệu lực ngay, không đợi cổng kích hoạt hết 3 giây nhớ tạm
                import tisa_kich_hoat
                tisa_kich_hoat._DOI_MAY[0] = time.time()
            except Exception:  # noqa: BLE001
                pass
        return d


def nhat_ky(chu: str) -> None:
    try:
        THU_MUC.mkdir(parents=True, exist_ok=True)
        p = THU_MUC / "nhat-ky.log"
        if p.exists() and p.stat().st_size > 400_000:
            os.replace(p, THU_MUC / "nhat-ky.cu.log")
        with open(p, "a", encoding="utf-8") as f:
            f.write(time.strftime("%Y-%m-%d %H:%M:%S ") + str(chu)[:400] + "\n")
    except OSError:
        pass


def da_noi() -> bool:
    return bool(doc().get("khoa"))


def _may_chu():
    """Phần máy chủ 24/7 (tisa_may_chu.py). Bản nào chưa có tệp đó thì None, phần tài khoản vẫn chạy đủ."""
    try:
        import tisa_may_chu
        return tisa_may_chu
    except ImportError:
        return None


def la_may_phu() -> bool:
    """Máy này đang là máy phụ của một tài khoản: lịch riêng của máy (đăng hội nhóm...) phải đứng yên, máy chính lo."""
    return not _nhieu_may_lo() and doc().get("vai_ap") == "phu"


def bo_token_xoay() -> list:
    """Bỏ các đăng nhập MCP có token xoay (HeyGen, SnapGen, Canva...) khỏi máy này. Hai máy dùng chung là đá văng nhau (luật V4.67)."""
    import tisa_nhieu_may as nm
    p = cm.STATE_DIR / ".oauth_mcp.json"
    try:
        d = json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    moi = nm._oauth_bo_xoay(d)
    bo = sorted(set(d) - set(moi))
    if bo:
        tam = p.with_name(p.name + ".tmp")
        tam.write_text(json.dumps(moi, ensure_ascii=False, indent=1), encoding="utf-8")
        os.chmod(tam, 0o600)
        os.replace(tam, p)
        nhat_ky("bỏ đăng nhập dùng riêng từng máy: " + ", ".join(bo)[:200])
    return bo


def can_dang_nhap_lai() -> list:
    """Tên các kết nối máy này phải đăng nhập riêng, bỏ những cái đã đăng nhập xong hoặc đã xóa."""
    ids = doc().get("can_dang_nhap_lai") or []
    if not ids:
        return []
    try:
        import mcp_store
        import oauth_mcp
        kho = oauth_mcp._load()
        ds = {c["id"]: c for c in mcp_store.list_connections()}
        con = [i for i in ids if i in ds and not (kho.get(i) or {}).get("access_token")]
        if con != ids:
            ghi(can_dang_nhap_lai=con or None)
        return [str(ds[i].get("label") or ds[i].get("connector_id") or i)[:40] for i in con]
    except Exception:  # noqa: BLE001 - chỉ là dòng nhắc
        return []


def bo_dang_nhap_ai() -> None:
    """Dữ liệu lấy từ két có cả đăng nhập ChatGPT của máy kia. OpenAI huỷ mã cũ mỗi lần gia hạn, nên hai máy chung một đăng nhập là một máy
    bị văng. Máy vừa nhận dữ liệu bỏ bản chép, đăng nhập lại một lần (cùng tài khoản ChatGPT, hai máy hai lượt đăng nhập thì không sao)."""
    import config as cfgmod
    cfg = cfgmod.read_settings()
    m = cfg.get("model") or {}
    if (m.get("openai_oauth") or {}).get("refresh_token"):
        m["openai_oauth"] = {**{k: "" for k in m["openai_oauth"]}, "expires_at": 0}
        cfgmod.write_settings(cfg)
        nhat_ky("bỏ đăng nhập ChatGPT chép từ máy kia, cần đăng nhập lại trên máy này")


def _giu_rieng() -> None:
    """Vừa đặt dữ liệu của máy chính vào máy này mà máy này vẫn làm máy phụ (V5.08): hai máy cùng chạy, nên mỗi máy phải giữ lượt đăng nhập
    của mình. Trả lại cho máy này những gì nó đã tự đăng nhập, tự nối (lấy từ bản vừa cất ở _truoc-chuyen-may-*), rồi bỏ đăng nhập xoay chép
    từ máy chính. Ghi lại id các kết nối cần đăng nhập riêng ở đây. Chạy lại lần nữa cũng ra đúng kết quả đó."""
    import tisa_nhieu_may as nm
    import secrets_store

    def tep(p) -> dict:
        try:
            d = json.loads(Path(p).read_text(encoding="utf-8"))
            return d if isinstance(d, dict) else {}
        except (OSError, ValueError):
            return {}
    ap = tep(cm.VIEC / "da-ap-dung.json")
    cu, co = Path(ap.get("du_phong") or "/khong-co") / "trang-thai", ap.get("trang_thai_co")

    def hai_ban(ten) -> tuple:
        """(bản của máy này, bản của máy chính). Gói của máy chính không có tệp đó thì tệp đang nằm tại chỗ chính là của máy này."""
        tai_cho = tep(cm.STATE_DIR / ten)
        return (tep(cu / ten), tai_cho) if co is None or ten in co else (tai_cho, {})
    khoa_cu = None
    try:        # khóa mã hoá của máy này vừa đổi theo máy chính: giải bằng khóa cũ, khóa lại bằng khóa đang dùng
        from cryptography.fernet import Fernet
        if (cu / ".secret_key").is_file():
            khoa_cu = Fernet((cu / ".secret_key").read_bytes().strip())
    except Exception:  # noqa: BLE001 - thiếu thư viện hay khóa hỏng: phần mã hoá coi như không trả lại được
        khoa_cu = None

    def doi(x):
        if isinstance(x, dict):
            return {k: doi(v) for k, v in x.items()}
        if isinstance(x, list):
            return [doi(v) for v in x]
        if isinstance(x, str) and x.startswith("enc:") and khoa_cu:
            try:
                return secrets_store.encrypt(khoa_cu.decrypt(x[4:].encode("ascii")).decode("utf-8"))
            except Exception:  # noqa: BLE001 - lần trước làm dở, chỗ này đã khóa bằng khóa mới rồi thì để nguyên
                return x if secrets_store.decrypt(x) else ""
        return x

    def ghi_tep(ten, d):
        for lan in range(4):
            try:
                return nm._ghi(cm.STATE_DIR / ten, d)
            except PermissionError:      # Windows: tệp đang bị phần mềm khác mở
                if lan == 3:
                    raise
                time.sleep(0.3 * (lan + 1))
    minh, chung = hai_ban(".oauth_mcp.json")
    rieng = {k: v for k, v in doi(minh).items() if isinstance(v, dict) and v.get("access_token")}
    thieu = {k for k, v in chung.items() if isinstance(v, dict) and not nm._oauth_di_chung(v) and k not in rieng}
    ghi(can_dang_nhap_lai=sorted(thieu | set(doc().get("can_dang_nhap_lai") or [])) or None)
    if rieng or chung:
        ghi_tep(".oauth_mcp.json", nm._oauth_gop(rieng, chung))
    o_day, gui = hai_ban("mcp_servers.json")
    o_day = doi(o_day)
    if o_day.get("connections"):
        ghi_tep("mcp_servers.json", nm._ket_noi_gop(o_day, gui, {}, rieng)[0])
    gpt = doi((hai_ban("settings.json")[0].get("model") or {}).get("openai_oauth") or {})
    if gpt.get("refresh_token"):
        import config as cfgmod
        cfg = cfgmod.read_settings()
        cfg.setdefault("model", {})["openai_oauth"] = gpt
        cfgmod.write_settings(cfg)
    else:
        bo_dang_nhap_ai()


def mat_khau_goc(cfg=None) -> bool:
    """Máy còn dùng mật khẩu có sẵn của bản cài. Nhớ theo dấu băm vì phép băm cố ý chậm."""
    import config as cfgmod
    cfg = cfg or cfgmod.read_settings()
    a = cfg.get("auth") or {}
    dau = f"{a.get('password_hash')}|{a.get('salt')}"
    if not a.get("password_hash"):
        return False
    if _mk_goc["dau"] != dau:
        _mk_goc.update(goc=bool(cfgmod.verify_password(MK_GOC, cfg)), dau=dau)
    return _mk_goc["goc"]


def kieu_vao() -> str:
    """Người ngồi trước máy này, chưa đăng nhập TISA BOT, có vào bằng tài khoản tisaagent.com được không.
      "moi": máy mới cài, còn mật khẩu có sẵn. "vao": máy đã nối tài khoản, đăng nhập lại đúng tài khoản đó. "": không.
    Máy kích hoạt theo cách cũ, máy bật 2 lớp, máy bị khoá, máy đã đặt mật khẩu riêng mà chưa nối thì vẫn phải qua màn đăng nhập của máy."""
    try:
        import config as cfgmod
        import tisa_kich_hoat as kh
        if not cau_hinh()["bat"] or kh.la_may_chu():
            return ""
        cfg = cfgmod.read_settings()
        if not cfgmod.auth_enabled(cfg) or cfgmod.totp_enabled(cfg) or cfgmod.totp_hong(cfg):
            return ""
        d, s = doc(), kh.trang_thai_may()
        if d.get("bi_khoa") or (s.get("khoa") and s.get("may_id") == kh.may_id()):
            return ""
        if d.get("khoa"):
            return "vao"
        return "moi" if not kh.mo_cach_cu() and mat_khau_goc(cfg) else ""
    except Exception as e:  # noqa: BLE001 - lỗi gì cũng coi như không được, màn đăng nhập của máy vẫn còn đó
        nhat_ky(f"không xét được cách vào: {type(e).__name__}")
        return ""


def la_dia_chi_rieng(host: str) -> bool:
    """Trang đang mở qua tên.tisaagent.com của máy này, kể cả link cũ còn trong hạn giữ sau khi đổi tên."""
    dc, ten = str((doc().get("ham") or {}).get("dia_chi") or "").lower(), str(host or "").lower().split(":")[0]
    return da_noi() and "." in dc and "." in ten and (ten == dc or ten.split(".", 1)[1] == dc.split(".", 1)[1])


def la_chu_may(ten: str) -> bool:
    """Tên gõ ở màn đăng nhập có phải chỉ chủ máy không: để trống, hoặc email của tài khoản đã nối. Học viên chỉ đặt mật khẩu
    cho máy, không ai nói cho họ biết tên có sẵn là admin."""
    ten = str(ten or "").strip().casefold()
    return da_noi() and (not ten or ten == str(((doc().get("nhip") or {}).get("tk") or {}).get("email") or "").strip().casefold())


def chua_dung() -> bool:
    """Máy vừa cài, chưa có tin nhắn nào. Học viên cũ còn hội thoại trên máy thì không bị tự chuyển sang tisaagent.com."""
    p = cm.STATE_DIR / "conversations.db"
    if not p.exists():
        return True
    try:
        import sqlite3
        with contextlib.closing(sqlite3.connect(p.resolve().as_uri() + "?mode=ro", uri=True, timeout=2)) as c:
            return c.execute("SELECT 1 FROM messages LIMIT 1").fetchone() is None
    except Exception:  # noqa: BLE001 - không chắc thì coi như đã dùng
        return False


def man_dang_nhap() -> dict:
    """Cho màn đăng nhập và các tệp mở TISA BOT, chỉ trả khi hỏi ngay trên máy này.
      tisa_tu: máy vừa cài, trình duyệt đi thẳng tới trang nối tài khoản.
      tisa_mo: mở bằng gì. "web" = trình duyệt mặc định, "chrome" / "edge" = trình duyệt đã nối, nơi đang có phiên đăng nhập. "" = như cũ."""
    kieu = kieu_vao()
    tu = kieu == "moi" and chua_dung() and not _dang_ghep_nhieu_may()
    return {"tisa_tk": kieu, "bo_ten": da_noi(), "mat_khau_goc": mat_khau_goc(), "tisa_tu": tu, "tisa_mo": "web" if tu else doc().get("trinh_duyet") or ""}


def ten_trinh_duyet(h) -> str:
    """Trình duyệt vừa nối xong. Brave, Cốc Cốc tự nhận là Chrome trong user-agent, nên chỉ tin sec-ch-ua."""
    nhan = h.get("sec-ch-ua") or ""
    return "edge" if "Microsoft Edge" in nhan else "chrome" if "Google Chrome" in nhan else "web"


def _bam(x: str) -> str:
    return hashlib.sha256(str(x or "").encode()).hexdigest()


def bat_dau_vao(cong_dang_mo: int = 0, nha: str = "") -> tuple:
    """Mở lượt đăng nhập từ màn đăng nhập của máy. Trả (kết quả, thẻ): thẻ nằm trong cookie của đúng trình duyệt đang bấm."""
    kieu = kieu_vao()
    if not kieu:
        raise ValueError("Máy này đăng nhập bằng mật khẩu riêng của máy. Đăng nhập xong rồi vào Hệ thống, mục Tài khoản TISA.")
    kq, the = bat_dau_noi(cong_dang_mo, nha), secrets.token_urlsafe(24)
    _noi.update(vao=kieu, the=_bam(the))
    _vao_xong.clear()
    return kq, the


def dung_the(the: str, dau) -> bool:
    return bool(the) and bool(dau) and secrets.compare_digest(_bam(the), str(dau))


def nhan_phien(the: str) -> bool:
    """Trình duyệt vừa đồng ý có được cấp phiên không. Dùng một lần."""
    if _vao_xong.get("het", 0) < time.time() or not dung_the(the, _vao_xong.get("the")):
        return False
    _vao_xong.clear()
    return True


def _tra_khoa(khoa: str) -> None:
    """Lượt vào không dùng được: báo Cổng bỏ khoá vừa cấp, để tài khoản kia không thừa một máy."""
    try:
        import httpx
        httpx.post(cau_hinh()["cong"] + "/api/may/dang-xuat", json={}, headers={"user-agent": "TISA-BOT", "authorization": "Bearer " + khoa}, timeout=15)
    except Exception:  # noqa: BLE001
        pass


def mo_khoa():
    """Cho cổng kích hoạt: True = đã đăng nhập tài khoản đang hoạt động, False = Admin tạm khoá, None = không dùng tài khoản."""
    d = doc()
    if not d.get("khoa"):
        return None
    return not d.get("bi_khoa")


# ------------------------------------------------------------------ gọi Cổng
class LoiCong(Exception):
    def __init__(self, chu, ma=0, d=None):
        super().__init__(chu)
        self.ma, self.d = ma, d or {}


def _khoa_rieng():
    """Khoá mã hoá riêng của thư mục này. Không dùng chung .secret_key của TISA BOT: lấy két về là .secret_key đổi theo máy cũ,
    dùng chung thì máy mới sẽ không mở được chính khoá đăng nhập của nó."""
    from cryptography.fernet import Fernet
    p = THU_MUC / "khoa-rieng"
    try:
        return Fernet(p.read_bytes().strip())
    except (OSError, ValueError):
        THU_MUC.mkdir(parents=True, exist_ok=True)
        k = Fernet.generate_key()
        fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "wb") as f:
            f.write(k)
        return Fernet(k)


def _khoa_may() -> str:
    try:
        return _khoa_rieng().decrypt((doc().get("khoa") or "").encode()).decode()
    except Exception:  # noqa: BLE001 - khoá hỏng thì Cổng trả 401 thường, màn hình báo đăng nhập lại
        return ""


def goi(duong: str, body=None, cho: float = 20, xac_thuc: bool = True) -> dict:
    import httpx
    cong = cau_hinh()["cong"]
    if not cong:
        raise LoiCong("Phần tài khoản chưa mở.")
    h = {"user-agent": "TISA-BOT"}
    if xac_thuc:
        h["authorization"] = "Bearer " + _khoa_may()
    try:
        r = httpx.request("GET" if body is None else "POST", cong + "/api/may/" + duong, json=body, headers=h, timeout=cho)
        j = r.json()
    except Exception as e:  # noqa: BLE001
        raise LoiCong("Chưa kết nối được trang tài khoản. Kiểm tra mạng rồi thử lại.", 0) from e
    if not isinstance(j, dict):
        raise LoiCong("Trang tài khoản trả lời lạ.", r.status_code)
    if r.status_code >= 400:
        raise LoiCong(str(j.get("error") or "Trang tài khoản báo lỗi %s." % r.status_code), r.status_code, j)
    return j


def _ban() -> str:
    try:
        return "V" + str(json.loads((cm.ROOT / "TISA_BAN.json").read_text(encoding="utf-8")).get("hien_tai") or "")
    except (OSError, ValueError):
        return cm._ban()


def _he() -> str:
    return {"darwin": "Mac", "win32": "Windows"}.get(sys.platform, "Linux")


def _ten_may() -> str:
    """Tên chủ tự đặt, chưa đặt thì lấy tên máy tính (bỏ đuôi .local của Mac cho dễ đọc)."""
    import tisa_kich_hoat
    return doc().get("ten_rieng") or re.sub(r"\.(local|lan|home)$", "", tisa_kich_hoat.ten_may() or platform.node()[:60], flags=re.I)


def dat_ten_may(ten: str) -> dict:
    ten = re.sub(r"\s+", " ", re.sub(r"[^\w .\-]", "", ten)).strip()[:40]
    if len(ten) < 2:
        return {"ok": False, "error": "Tên máy cần ít nhất 2 chữ, ví dụ: Máy văn phòng."}
    ghi(ten_rieng=ten)
    _danh_thuc.set()            # nhịp kế gửi tên mới lên trang tài khoản và các máy còn lại
    return {"ok": True, "ten": ten}


def ten_mien(ten: str, thu: bool = False) -> dict:
    """Đặt tên địa chỉ web ngay trong TISA BOT. thu=True chỉ hỏi còn trống không."""
    j = goi("ten-mien", {"ten": ten, **({"thu": True} if thu else {})})
    if not thu:
        _danh_thuc.set()
    return j


def _cong_may() -> int:
    import remote_tunnel
    return remote_tunnel.local_port()


# ------------------------------------------------------------------ đăng nhập
def bat_dau_noi(cong_dang_mo: int = 0, nha: str = "") -> dict:
    import tisa_kich_hoat
    j = goi("bat-dau", {"dau_may": tisa_kich_hoat.may_id(), "ten": _ten_may(), "he": _he(), "ban": _ban(), "cong": cong_dang_mo or _cong_may()}, xac_thuc=False)
    _noi.clear()
    _noi.update(ma=j["ma"], bi_mat=j["bi_mat"], link=j["link"], het=j["het"], nha=nha)
    return {"ok": True, "ma": j["ma"], "link": j["link"], "het": j["het"]}


def nhan_so(xn: str = "") -> dict:
    """Hỏi Cổng lượt đăng nhập đang chờ. Có số xác nhận đúng thì nhận khoá máy."""
    if not _noi.get("bi_mat"):
        return {"ok": False, "trang_thai": "het", "error": "Lượt đăng nhập đã hết hạn. Bấm Đăng nhập lại."}
    try:
        j = goi("nhan", {"bi_mat": _noi["bi_mat"], **({"xn": xn} if xn else {})}, xac_thuc=False)
    except LoiCong as e:
        return {"ok": False, "trang_thai": "loi", "error": str(e)}
    if j.get("trang_thai") == "het":
        _noi.clear()
    if j.get("trang_thai") != "xong":
        return j
    vao, the = _noi.get("vao"), _noi.get("the")
    _noi.clear()
    if vao:             # từ màn đăng nhập của máy: xét lại lúc nhận, và máy đã nối thì phải đúng tài khoản cũ
        cu = doc()
        if kieu_vao() != vao or (vao == "vao" and j["may_id"] != cu.get("may_id")):
            _tra_khoa(j["khoa"])
            nhat_ky("từ chối một lượt vào bằng tài khoản khác")
            return {"ok": False, "trang_thai": "het", "error": f"Máy này đang nối với tài khoản của {cu.get('ten')}. Đăng nhập đúng tài khoản đó, hoặc dùng mật khẩu riêng của máy."
                    if vao == "vao" else "Máy này vừa đổi cách đăng nhập. Tải lại trang rồi thử lại."}
        _vao_xong.update(the=the, het=time.time() + 180)
    nhan_khoa(j)
    return {"ok": True, "trang_thai": "xong", "ten": j["ten"], "vai": j["vai"]}


def nhan_khoa(j: dict) -> None:
    """Cất khoá máy vừa nhận từ Cổng (đăng nhập bằng trình duyệt, hoặc VPS vào bằng mã cài)."""
    cu = doc()
    ghi(khoa=_khoa_rieng().encrypt(j["khoa"].encode()).decode(), may_id=j["may_id"], ten=j["ten"], noi_luc=time.time(), bi_khoa=None, ly_do=None, da_go=None,
        loi_nhip=None, vai=j["vai"], ham=cu.get("ham") or {"bat": not _co_duong_ham_rieng()},
        chon=True if j["vai"] == "chinh" else cu.get("chon") if cu.get("may_id") == j["may_id"] else None,
        vai_ap=cu.get("vai_ap") if cu.get("may_id") == j["may_id"] else None)
    nhat_ky(f"đã nối tài khoản, vai {j['vai']}")
    _danh_thuc.set()


def ve(ma: str, xn: str) -> dict:
    """Trình duyệt quay về từ Cổng. Chỉ nhận đúng lượt do chính máy này mở."""
    if not _noi.get("ma") or ma != _noi["ma"]:
        return {"ok": False, "error": "Lượt đăng nhập này không phải do TISA BOT trên máy này mở, hoặc đã hết hạn."}
    nha, vao = _noi.get("nha") or "", _noi.get("vao")     # quay về đúng địa chỉ người dùng đang mở (localhost và 127.0.0.1 giữ cookie riêng)
    return {**nhan_so(xn), "nha": nha, "vao": bool(vao)}


def dang_xuat() -> dict:
    """Đăng xuất máy này. Đang là máy phụ thì kênh vẫn tạm dừng tới khi bấm Chạy độc lập."""
    try:
        goi("dang-xuat", {})
    except LoiCong as e:
        if e.ma != 401:
            raise
    _bo_noi("đăng xuất")
    return {"ok": True}


def _bo_noi(ly_do: str) -> None:
    _tat_ham()
    d = doc()
    ghi(khoa=None, khoa_nhom=None, cho_du_lieu=None, vai=None, nhip=None, bi_khoa=None, ly_do=None, ham=None, ket=None, chon=None, trinh_duyet=None, da_go=ly_do, vai_ap=d.get("vai_ap") if cach_ly_cua_ta() else None)
    nhat_ky("bỏ nối: " + ly_do)


# ------------------------------------------------------------------ máy chính / máy phụ
def cach_ly_cua_ta() -> bool:
    d = cm.doc_che_do_thu() or {}
    return bool(d.get("tai_khoan")) and cm.dang_cach_ly()


def _nhieu_may_lo() -> bool:
    """Đang dùng Nhiều máy (Trạm riêng của chủ) thì Nhiều máy chia vai, tài khoản không xen vào."""
    try:
        import tisa_nhieu_may
        return bool(tisa_nhieu_may.dang_bat())
    except Exception:  # noqa: BLE001
        return False


def _dang_ghep_nhieu_may() -> bool:
    """Máy vừa cài bằng lệnh Thêm máy: đang nhận cài đặt từ máy chính, đừng kéo trình duyệt sang trang nối tài khoản."""
    try:
        import tisa_nhieu_may
        import tisa_them_may
        return tisa_nhieu_may.dang_bat() or tisa_them_may.CHO_GHEP.is_file()
    except Exception:  # noqa: BLE001
        return False


def _hen_doi_ca(ly_do: str) -> None:
    import tisa_khoi_dong_lai
    tisa_khoi_dong_lai.hen_khoi_dong_lai(ly_do)


def vai_ap() -> str:
    """Vai máy này ĐANG thật sự chạy (không phải vai Cổng muốn): chỉ 'phu' khi kênh và lịch đã dừng xong."""
    if _nhieu_may_lo():
        return "phu" if doc().get("vai") in ("buong", "phu") else "chinh"
    return str(doc().get("vai_ap") or "")


def _ve_phu() -> None:
    """Nhường quyền: ghi chế độ cách ly rồi khởi động lại. Lúc khởi động, tisa_chuyen_may tắt kênh, lịch, Zalo, bảng đám mây."""
    if cach_ly_cua_ta() or cm.dang_cach_ly():
        if cach_ly_cua_ta() and doc().get("vai_ap") != "phu":
            _hen_doi_ca("tài khoản: về máy phụ")      # lần trước chưa kịp đổi ca
        return
    if _co_duong_ham_rieng():
        ghi(ham_rieng=True)
    _tat_ham()
    cm._luu_che_do_thu({"giai_doan": "thu", "tai_khoan": True, "luc": time.time(), "kenh_tam_tat": []})
    try:        # chuyển sang máy tính khác: token xoay đi theo máy mới. Chuyển sang máy chủ 24/7: token ở lại máy tính này.
        moi = next((m for m in ((doc().get("nhip") or {}).get("may") or []) if m.get("cho") or (m.get("chinh") and m.get("id") != doc().get("may_id"))), {})
        # (V5.08) Chỉ bỏ khi máy mới THẬT SỰ đã lấy dữ liệu từ két (có bản chép). Máy mới bắt đầu trắng thì đăng nhập ở máy này vẫn là của
        # riêng nó, xóa đi là bắt chủ đăng nhập lại oan. `lay`: lúc máy đó lấy két; web bản cũ không gửi thì làm như trước.
        lay = moi.get("lay") if "lay" in moi else time.time()
        if moi and moi.get("loai") != "may_chu" and float(lay or 0) > float(doc().get("bo_token_luc") or 0):
            ghi(can_dang_nhap_lai=bo_token_xoay() or None, bo_token_luc=time.time())
    except Exception as e:  # noqa: BLE001
        nhat_ky(f"chưa dọn được đăng nhập dùng riêng: {type(e).__name__}")
    ghi(vai_ap="dang_buong")
    nhat_ky("nhường máy chính, đang dừng kênh và lịch")
    _hen_doi_ca("tài khoản: về máy phụ")


def _len_chinh() -> None:
    """Cổng xác nhận máy này là máy chính: bật lại những gì chế độ máy phụ đã tắt."""
    d = doc()
    if not cach_ly_cua_ta():
        if d.get("vai_ap") != "chinh" and not cm.dang_cach_ly():
            ghi(vai_ap="chinh", chon=True)
        return
    if d.get("vai_ap") == "dang_len":
        return
    ghi(vai_ap="dang_len", chon=True)
    nhat_ky("lên máy chính, đang bật lại kênh và lịch")
    if d.get("ham_rieng"):
        _bat_lai_ham_rieng()
    cm.chinh_thuc(True, boi="tai_khoan")                 # tự hẹn khởi động lại


def khi_khoi_dong() -> None:
    """Gọi đầu main.py, ngay sau ap_dung_khi_khoi_dong của Chuyển máy (lúc đó cách ly đã áp xong cho lần chạy này)."""
    d = doc()
    if not d:
        return
    if d.get("lay_ket"):
        # Vừa đặt dữ liệu từ két vào máy này: chế độ thử là của mình, để lên máy chính thì tự bật lại.
        ct = cm.doc_che_do_thu() or {}
        if ct.get("giai_doan") in cm.CACH_LY_GD and not ct.get("tai_khoan"):
            ct["tai_khoan"] = True
            cm._luu_che_do_thu(ct)
            phu = bool(d.get("lay_phu"))         # dùng cả hai máy: máy chính vẫn là máy kia
            d = ghi(lay_ket=None, lay_phu=None, lay_ket_xong=time.time(), chon=True, muon_chinh=None if phu else True, cho_du_lieu=None,
                    dang_giu_rieng=phu or None, can_dang_nhap_lai=None)
            if not phu:
                bo_dang_nhap_ai()
            if _may_chu() and _may_chu().la_may_chu():        # HeyGen, SnapGen... ở lại máy tính, nơi dùng chúng để dựng video
                d = ghi(can_dang_nhap_lai=bo_token_xoay() or None)
            nhat_ky("đã đặt dữ liệu từ két vào máy")
        else:
            d = ghi(lay_ket=None, lay_phu=None, ket_loi_luc=time.time(), loi_ket="Chưa đặt được dữ liệu từ két vào máy này. Thử lại, hoặc nhắn Admin hỗ trợ.")
    if d.get("dang_giu_rieng"):          # xong mới bỏ dấu: lỗi giữa chừng (tệp đang khóa) thì lần khởi động sau làm lại
        try:
            _giu_rieng()
            d = ghi(dang_giu_rieng=None)
        except Exception as e:  # noqa: BLE001 - không được chặn TISA BOT khởi động
            nhat_ky(f"chưa trả xong đăng nhập riêng của máy này, lần khởi động sau làm tiếp: {type(e).__name__}")
        cm.ap_cach_ly()                  # danh sách kết nối vừa đổi: tắt lại Zalo ở máy phụ
    if cach_ly_cua_ta():
        ghi(vai_ap="phu")
    elif d.get("vai_ap"):
        ghi(vai_ap="chinh" if d.get("khoa") else None)


# ------------------------------------------------------------------ địa chỉ web
def _cfg_ham() -> dict:
    import remote_tunnel
    return remote_tunnel.section()


def _ham_cua_ta() -> bool:
    h, s = doc().get("ham") or {}, _cfg_ham()
    return bool(h.get("dia_chi")) and s.get("mode") == "token" and s.get("hostname") == h["dia_chi"]


def _co_duong_ham_rieng() -> bool:
    """Máy đã tự mở ra Internet bằng đường khác (tên miền riêng, Tailscale...): không tự ý thay."""
    return bool(_cfg_ham().get("enabled")) and not _ham_cua_ta()


def _tat_ham() -> None:
    if not _ham_cua_ta():
        return
    import config as cfgmod
    import remote_tunnel
    cfgmod.update_settings({remote_tunnel.SETTINGS_KEY: {"enabled": False}})
    remote_tunnel.MANAGER.stop()


def _bat_lai_ham_rieng() -> None:
    import config as cfgmod
    import remote_tunnel
    cfgmod.update_settings({remote_tunnel.SETTINGS_KEY: {"enabled": True}})
    ghi(ham_rieng=None)


def _giu_ham(j: dict) -> None:
    """Máy chính: giữ đường hầm ten.tisaagent.com đúng địa chỉ, đúng khoá. Có gì đổi mới gọi Cổng xin mã."""
    h = doc().get("ham") or {}
    if not h.get("bat") or not j.get("dia_chi_mo"):
        return
    if not (j.get("tk") or {}).get("dich_vu"):
        if _cfg_ham().get("enabled") and _ham_cua_ta():
            _tat_ham()
        return _loi_ham(h, "het_han")
    import config as cfgmod
    import remote_tunnel
    if not cfgmod.auth_enabled() or mat_khau_goc():       # mật khẩu có sẵn ai cũng biết: chưa đổi thì chưa mở ra Internet
        return _loi_ham(h, "can_mat_khau")
    if h.get("dia_chi") and h["dia_chi"] == j.get("dia_chi") and h.get("lan") == j.get("ham_lan") and _ham_cua_ta() and _cfg_ham().get("enabled"):
        return _loi_ham(h, "")
    if _co_duong_ham_rieng() and not h.get("thay"):
        return _loi_ham(h, "dang_dung_duong_khac")
    try:
        r = goi("ham", {"cong": _cong_may()}, cho=60)
    except LoiCong as e:
        nhat_ky(f"chưa lấy được địa chỉ web: {e}")
        return _loi_ham(h, str(e))
    cu = _cfg_ham()
    cung_ham = _ham_cua_ta() and cu.get("enabled") and cu.get("token") == r["ma"] and remote_tunnel.MANAGER.status().get("state") == "running"
    h.update(dia_chi=r["dia_chi"], lan=r["lan"], loi="")
    ghi(ham=h)
    cfgmod.update_settings({remote_tunnel.SETTINGS_KEY: {"enabled": True, "mode": "token", "token": r["ma"], "hostname": r["dia_chi"], "chay_url": False}})
    if not cung_ham:            # chỉ đổi tên thì đường hầm tự nhận tên mới từ Cloudflare, khởi động lại là đứt link cũ lẫn link mới vài giây
        remote_tunnel.MANAGER.start()
    nhat_ky("địa chỉ web " + r["dia_chi"])


def _loi_ham(h: dict, loi: str) -> None:
    if h.get("loi", "") != loi:
        h["loi"] = loi
        ghi(ham=h)


def dat_ham(bat: bool) -> dict:
    h = doc().get("ham") or {}
    if bat:
        h.update(bat=True, thay=True, lan=None)
        ghi(ham=h)
        _danh_thuc.set()
    else:
        _tat_ham()
        h.update(bat=False, thay=False)
        ghi(ham=h)
    return {"ok": True}


# ------------------------------------------------------------------ nhịp báo về Cổng
def nhip() -> dict:
    with _khoa_nhip:
        if not da_noi():
            return {}
        try:
            if doc().get("muon_chinh"):         # vừa lấy két về: xin lên máy chính, máy cũ sẽ được báo nhường
                goi("len-chinh", {"ep": False})
                ghi(muon_chinh=None)
            j = goi("nhip", {"ban": _ban(), "ten": _ten_may(), "cong": _cong_may(), "vai_ap": vai_ap(), "cho_ket": bool(doc().get("cho_du_lieu"))})
        except LoiCong as e:
            if e.ma == 401 and e.d.get("da_go"):
                _bo_noi("Máy này đã bị gỡ khỏi tài khoản.")
            else:
                ghi(loi_nhip=str(e))            # Cổng tắt hay mất mạng: giữ nguyên mọi thứ
            return {}
        if j.get("trang_thai") == "khoa":
            if not doc().get("bi_khoa"):
                nhat_ky("Admin tạm khoá")
                _tat_ham()
            ghi(bi_khoa=True, ly_do=str(j.get("ly_do") or ""), luc_nhip=time.time(), loi_nhip=None)
            return j
        if doc().get("bi_khoa"):
            ghi(bi_khoa=None, ly_do=None)
            nhat_ky("Admin đã mở lại")
        ghi(loi_nhip=None, luc_nhip=time.time(), vai=j["vai"], ten=j["tk"]["ten"],
            nhip={k: j.get(k) for k in ("tk", "dia_chi", "dia_chi_mo", "may", "may_nay", "ket", "zalo", "vai", "ham_lan", "nhom_lan", "loai")})
        if _nhieu_may_lo():
            return j
        if j["vai"] == "chinh":
            _len_chinh()
            if vai_ap() == "chinh":
                _giu_ham(j)
                # Máy chủ 24/7 vừa dựng đang đợi dữ liệu: cất két ngay (mỗi 10 phút tối đa một lần).
                if j.get("xin_ket") and not _viec["loai"] and time.time() - max(float(doc().get("ket_loi_luc") or 0), float((doc().get("ket") or {}).get("lan_cuoi") or 0)) > 600:
                    chay_viec("cat", cat_ket)
        elif j["vai"] == "buong" or (j["vai"] == "phu" and (doc().get("chon") or doc().get("vai_ap") == "chinh")):
            _ve_phu()
        if _may_chu():
            _may_chu().cho_du_lieu(j)
        return j


def len_chinh(ep: bool = False) -> dict:
    j = goi("len-chinh", {"ep": bool(ep)})
    ghi(chon=True, vai=j["vai"])
    _danh_thuc.set()
    return {"ok": True, "vai": j["vai"]}


def lam_may_phu() -> dict:
    ghi(chon=True)
    _danh_thuc.set()
    return {"ok": True}


def chay_doc_lap() -> dict:
    """Máy đã đăng xuất mà kênh còn tạm dừng: bật lại."""
    if da_noi():
        raise LoiCong("Máy này đang nối tài khoản. Bấm Làm máy chính thay vì chạy độc lập.")
    if not cach_ly_cua_ta():
        raise LoiCong("Kênh trên máy này đang chạy rồi.")
    if doc().get("ham_rieng"):
        _bat_lai_ham_rieng()
    cm.chinh_thuc(True, boi="tai_khoan")
    ghi(vai_ap=None, da_go=None)
    return {"ok": True}


# ------------------------------------------------------------------ két dự phòng
def vao_ket(ten: str, kich_thuoc: int) -> bool:
    """Tệp này có vào két không. `ten` là tên trong gói Chuyển máy (goc/, trang-thai/, bo-nao/, doi-quan-home/, doi-quan-env/)."""
    if ten.startswith("goc/") and ten != "goc/.env" and not ten.startswith("goc/_mcp/"):
        return False
    parts = [x.lower() for x in ten.split("/")]
    if any(p in KET_BO_THU_MUC for p in parts[1:-1]):
        return False
    return kich_thuoc <= (KET_NANG_CHU if parts[-1].endswith(DUOI_CHU) or parts[-1].startswith(".") else KET_NANG_KHAC)


def _bao(loai, pt, chu) -> None:
    _viec.update(loai=loai, phan_tram=int(pt), chu=chu, loi="", xong="")


def cat_ket() -> dict:
    """Gói phần nhẹ, mã hoá bằng khoá két của tài khoản, gửi lên Cổng từng phần."""
    import httpx
    tam = THU_MUC / "tam"
    shutil.rmtree(tam, ignore_errors=True)
    tam.mkdir(parents=True)
    goi_tep = tam / "ket.tisapack"
    try:
        khoa = goi("ket-khoa", {})["khoa"]
        cm.dong_goi(khoa, goi_tep, bao=lambda pt, chu: _bao("cat", pt * 0.5, chu), bo_tien_to=KET_BO_TIEN_TO, loc=vao_ket)
        kt = goi_tep.stat().st_size
        h = hashlib.sha256()
        with open(goi_tep, "rb") as f:
            for b in iter(lambda: f.read(1 << 20), b""):
                h.update(b)
        k = goi("ket-bat-dau", {"kich_thuoc": kt, "ban": _ban()})
        url, hd = cau_hinh()["cong"] + "/api/may/ket-phan", {"user-agent": "TISA-BOT", "authorization": "Bearer " + _khoa_may()}
        with open(goi_tep, "rb") as f, httpx.Client(timeout=httpx.Timeout(600, connect=20)) as c:
            for n in range(1, k["so_phan"] + 1):
                phan = f.read(k["co_phan"])
                for lan in range(5):
                    try:
                        r = c.put(url, params={"id": k["id"], "n": n}, content=phan, headers=hd)
                        if r.status_code == 200:
                            break
                        if r.status_code < 500:
                            raise LoiCong(str(r.json().get("error") or "Két không nhận phần %d." % n), r.status_code)
                    except httpx.HTTPError:
                        pass
                    if lan == 4:
                        raise LoiCong("Mạng chập chờn, chưa cất xong. TISA BOT sẽ tự thử lại.")
                    time.sleep(3 * (lan + 1))
                _bao("cat", 50 + 50 * n / k["so_phan"], f"Đã gửi {n}/{k['so_phan']} phần")
        goi("ket-xong", {"id": k["id"], "bam": h.hexdigest()}, cho=120)
        ghi(ket={"lan_cuoi": time.time(), "kich_thuoc": kt}, loi_ket=None)
        nhat_ky(f"đã cất két {kt // 1048576} MB")
        return {"ok": True, "chu": f"Đã cất xong, {max(1, kt // 1048576)} MB."}
    finally:
        shutil.rmtree(tam, ignore_errors=True)


def lay_ket(kid: str, phu: bool = False) -> dict:
    """Lấy một bản trong két về máy này, rồi khởi động lại để đặt dữ liệu vào. Dữ liệu đang có được cất ở _truoc-chuyen-may-*.
    `phu`: dùng cả hai máy, máy này vẫn là máy phụ và không nhận đăng nhập xoay của máy chính. Không thì máy này lên thay máy cũ."""
    phu = bool(phu) and not (_may_chu() and _may_chu().la_may_chu())
    import httpx
    ds = goi("ket-ds")["ds"]
    k = next((x for x in ds if x["id"] == kid), None) if kid else (ds[0] if ds else None)
    if not k:
        raise LoiCong("Két chưa có bản nào. Mở TISA BOT trên máy cũ, bấm Cất ngay, rồi quay lại đây.")
    tam = THU_MUC / "tam"
    shutil.rmtree(tam, ignore_errors=True)
    tam.mkdir(parents=True)
    tep, h = tam / "ket.tisapack", hashlib.sha256()
    try:
        khoa = goi("ket-khoa", {})["khoa"]
        da, hong = 0, 0
        with open(tep, "wb") as f, httpx.Client(timeout=httpx.Timeout(120, connect=20)) as c:
            while da < k["kich_thuoc"]:
                try:
                    with c.stream("GET", cau_hinh()["cong"] + "/api/may/ket-tai", params={"id": k["id"], "tu": da, **({"phu": 1} if phu else {})},
                                  headers={"user-agent": "TISA-BOT", "authorization": "Bearer " + _khoa_may()}) as r:
                        if r.status_code != 200:
                            raise LoiCong("Chưa lấy được bản này từ két (%s)." % r.status_code, r.status_code)
                        for b in r.iter_bytes(1 << 20):
                            f.write(b); h.update(b); da += len(b)
                            _bao("lay", da * 50 / k["kich_thuoc"], f"Đã tải {da // 1048576}/{max(1, k['kich_thuoc'] // 1048576)} MB")
                except httpx.HTTPError:
                    hong += 1
                    if hong > 5:
                        raise LoiCong("Mạng chập chờn, chưa tải xong. Bấm thử lại.")
                    time.sleep(3 * hong)
        if k.get("bam") and h.hexdigest() != k["bam"]:
            raise LoiCong("Bản tải về không khớp, có thể hỏng giữa đường. Bấm thử lại.")
        cm.nhan(tep, khoa, bao=lambda pt, chu: _bao("lay", 50 + pt / 2, chu))
        ghi(lay_ket=k["id"], lay_phu=phu or None, loi_ket=None)
        try:
            cm.hen_ap_dung(khoi_dong_lai=True, dong_y_quay_lai=True)
        except Exception:
            ghi(lay_ket=None, lay_phu=None)
            raise
        nhat_ky("đã tải két về, chờ khởi động lại")
        return {"ok": True, "chu": "Đã lấy xong. TISA BOT đang khởi động lại để đặt dữ liệu vào.", "khoi_dong_lai": True}
    finally:
        shutil.rmtree(tam, ignore_errors=True)


_khoa_viec = threading.Lock()


def chay_viec(loai: str, ham, *a) -> dict:
    """Chạy nền một việc két. Mỗi lúc chỉ một việc."""
    if not _khoa_viec.acquire(blocking=False):
        raise LoiCong("Đang có việc két chạy dở, đợi xong rồi bấm lại.")
    _bao(loai, 0, "Đang chuẩn bị")

    def lam():
        try:
            kq = ham(*a)
            _viec.update(loai="", phan_tram=100, chu="", xong=kq.get("chu") or "Xong")
        except Exception as e:  # noqa: BLE001
            chu = str(e) if isinstance(e, (LoiCong, ValueError)) else f"Gặp lỗi ({type(e).__name__})."
            _viec.update(loai="", chu="", loi=chu, xong="")
            ghi(loi_ket=chu, ket_loi_luc=time.time())
            nhat_ky(f"lỗi két: {type(e).__name__}: {e}")
        finally:
            _khoa_viec.release()
            _danh_thuc.set()
    threading.Thread(target=lam, name="tisa-ket", daemon=True).start()
    return {"ok": True}


def _den_gio_cat(d: dict, nay: float) -> bool:
    if d.get("vai") != "chinh" or d.get("vai_ap") != "chinh" or d.get("bi_khoa") or not ((d.get("nhip") or {}).get("tk") or {}).get("dich_vu"):
        return False
    if nay - float(d.get("ket_loi_luc") or 0) < 3 * 3600 or nay - float(d.get("noi_luc") or nay) < 900:
        return False
    cu = nay - float((d.get("ket") or {}).get("lan_cuoi") or 0)
    return cu > 30 * 3600 or (cu > 18 * 3600 and GIO_CAT[0] <= time.localtime(nay).tm_hour < GIO_CAT[1])


# ------------------------------------------------------------------ vòng nền
def _vong_nen() -> None:
    _danh_thuc.wait(15)
    while True:
        _danh_thuc.clear()
        try:
            if not da_noi() and _may_chu():
                _may_chu().vao_bang_ma()
            if da_noi():
                nhip()
                d = doc()
                if _den_gio_cat(d, time.time()) and os.getenv("TISA_TAI_KHOAN_TU_CAT", "1") != "0":
                    try:
                        chay_viec("cat", cat_ket)
                    except LoiCong:
                        pass
        except Exception as e:  # noqa: BLE001
            nhat_ky(f"lỗi vòng nền: {type(e).__name__}: {e}")
        d = doc()
        nhanh = d.get("vai") in ("cho", "buong") or d.get("vai_ap") in ("dang_buong", "dang_len") or d.get("cho_du_lieu") or d.get("muon_chinh") or time.time() - _mo_trang[0] < 40
        _danh_thuc.wait(NHIP_NHANH if nhanh else NHIP_THUONG)


def _cach_cu() -> bool:
    """Máy đã mở theo cách cũ (điền thông tin, mã của Admin): đăng nhập tài khoản chỉ là thêm, không phải bước bắt buộc."""
    try:
        import tisa_kich_hoat
        return tisa_kich_hoat.mo_cach_cu()
    except Exception:  # noqa: BLE001
        return False


def tinh_trang() -> dict:
    d, ch = doc(), cau_hinh()
    import config as cfgmod
    mc = _may_chu()
    h = d.get("ham") or {}
    duong = {}
    if h.get("bat"):
        try:
            import remote_tunnel
            s = remote_tunnel.MANAGER.status()
            duong = {"trang_thai": s.get("state"), "loi": s.get("error")} if _ham_cua_ta() else {}
        except Exception:  # noqa: BLE001
            duong = {}
    return {"ok": True, "bat": ch["bat"], "cong": ch["cong"], "da_noi": bool(d.get("khoa")), "ten": d.get("ten"), "vai": d.get("vai"), "vai_ap": d.get("vai_ap"),
            "chon": bool(d.get("chon")), "bi_khoa": bool(d.get("bi_khoa")), "ly_do": d.get("ly_do") or "", "da_go": d.get("da_go") or "", "loi_nhip": d.get("loi_nhip") or "",
            "luc_nhip": d.get("luc_nhip"), "nhip": d.get("nhip") or {}, "ham": {k: h.get(k) for k in ("bat", "dia_chi", "loi")}, "duong_ham": duong,
            "co_mat_khau": cfgmod.auth_enabled(), "mat_khau_goc": mat_khau_goc(), "ket": d.get("ket") or {}, "loi_ket": d.get("loi_ket") or "", "lay_ket_xong": d.get("lay_ket_xong"),
            "viec": dict(_viec), "can_dang_nhap_lai": can_dang_nhap_lai(), **(mc.tinh_trang() if mc else {}), "cach_cu": _cach_cu(), "noi_luc": d.get("noi_luc"), "cach_ly": cach_ly_cua_ta(), "nhieu_may": _nhieu_may_lo(), "ten_may": _ten_may(), "ban": _ban(),
            "dang_cho": {"ma": _noi.get("ma"), "link": _noi.get("link"), "het": _noi.get("het")} if _noi.get("ma") and _noi.get("het", 0) > time.time() else None}


# ------------------------------------------------------------------ gắn vào app
def gan(app, chu=None, tai_may=None, cap_phien=None) -> None:
    import asyncio
    from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
    trang = cm.ROOT / "dashboard" / "tisa-tai-khoan.html"
    chu = chu or (lambda r: True)
    tai_may = tai_may or (lambda r: False)

    def loi(e, ma=400):
        return JSONResponse({"ok": False, "error": str(e)}, status_code=ma)

    def cong_va_nha(request) -> tuple:
        ten, o = (request.url.hostname or "").lower(), request.headers.get("origin") or ""          # gọi sau khi đã kiểm cùng gốc
        return request.url.port or 0 if ten in ("127.0.0.1", "localhost") else 0, o if re.match(r"https?://[\w.:-]+$", o) else ""

    async def lam(request, ham, *a):
        if not chu(request) or request.scope.get("tisa_nv"):
            return loi("Chỉ chủ máy dùng được phần này.", 403)
        if not cau_hinh()["bat"]:
            return loi("Phần tài khoản chưa mở.", 404)
        try:
            return JSONResponse(await asyncio.to_thread(ham, *a))
        except (LoiCong, ValueError) as e:
            return loi(e)

    async def than(request) -> dict:
        # Bắt buộc JSON: trang web lạ không gửi được kiểu này sang máy người dùng mà không bị trình duyệt hỏi trước.
        if "application/json" not in (request.headers.get("content-type") or ""):
            return {}
        try:
            b = await request.json()
            return b if isinstance(b, dict) else {}
        except Exception:  # noqa: BLE001
            return {}

    def cung_goc(request) -> bool:
        o = request.headers.get("origin")
        return not o or re.sub(r"^https?://", "", o) == (request.headers.get("x-forwarded-host") or request.headers.get("host") or "")

    @app.get("/tisa-tai-khoan/")
    async def _tk_trang():
        try:
            return HTMLResponse(trang.read_text(encoding="utf-8"), headers={"cache-control": "no-cache"})
        except OSError:
            return HTMLResponse("Thiếu trang", status_code=500)

    @app.get("/tisa-tai-khoan/ve")
    async def _tk_ve(request: Request):
        # Trình duyệt quay về từ Cổng. Đường này mở công khai nên chỉ nhận lượt do chính máy này vừa mở (ma trong bộ nhớ) kèm số xác nhận.
        q = request.query_params
        kq = await asyncio.to_thread(ve, str(q.get("ma") or "")[:12], re.sub(r"\D", "", str(q.get("xn") or ""))[:6])
        _loi_ve[0] = "" if kq.get("ok") else str(kq.get("error") or "")
        return RedirectResponse((kq.get("nha") or "") + "/tisa-tai-khoan/" + ("?loi=1" if not kq.get("ok") else "xong" if kq.get("vao") else "?moi=1"),
                                status_code=302, headers={"referrer-policy": "no-referrer"})

    @app.get("/tisa-tai-khoan/xong")
    async def _tk_xong(request: Request):
        # Vừa đồng ý xong từ màn đăng nhập của máy: đúng trình duyệt đã bấm (thẻ trong cookie) thì cấp phiên, khỏi gõ mật khẩu của máy.
        if not (cap_phien and tai_may(request) and nhan_phien(request.cookies.get("tisa_vao", ""))):
            return RedirectResponse("/", status_code=302)
        ghi(trinh_duyet=ten_trinh_duyet(request.headers))
        r = cap_phien(request, RedirectResponse("/tisa-tai-khoan/?moi=1", status_code=302))
        r.delete_cookie("tisa_vao", path="/tisa-tai-khoan/")
        return r

    @app.post("/tisa-tai-khoan/vao")
    async def _tk_vao(request: Request):
        # Mở công khai: chỉ nhận người ngồi trước chính máy này (không qua tên miền, không qua đường hầm), và kieu_vao() phải cho phép.
        if not cung_goc(request) or request.scope.get("tisa_nv"):
            return loi("Yêu cầu không đến từ TISA BOT.", 403)
        b, the = await than(request), request.cookies.get("tisa_vao", "")
        viec = b.get("viec")
        if viec not in ("xem", "noi", "cho", "so"):
            return loi("Không có việc này.", 404)
        if not (cap_phien and tai_may(request)):
            return JSONResponse({"ok": viec == "xem", "duoc": "", "tai_may": False, "error": "Mở trang này trên chính máy đã cài TISA BOT."})
        cua_toi = dung_the(the, _noi.get("the")) and _noi.get("het", 0) > time.time()
        if viec == "xem":
            kieu = await asyncio.to_thread(kieu_vao)
            import tisa_kich_hoat
            l, _loi_ve[0] = _loi_ve[0], ""
            return JSONResponse({"ok": True, "duoc": kieu, "tai_may": True, "cong": cau_hinh()["cong"], "ten_may": _ten_may(), "loi": l, "zalo": tisa_kich_hoat.cau_hinh().get("zalo") or "",
                                 "ten": doc().get("ten") if kieu == "vao" else None, "dang_cho": {k: _noi.get(k) for k in ("ma", "link", "het")} if cua_toi else None})
        if viec == "noi":
            try:
                kq, moi = await asyncio.to_thread(bat_dau_vao, *cong_va_nha(request))
            except (LoiCong, ValueError) as e:
                return loi(e)
            r = JSONResponse(kq)
            r.set_cookie("tisa_vao", moi, httponly=True, samesite="lax", max_age=1200, path="/tisa-tai-khoan/")
            return r
        kq = {"ok": True, "trang_thai": "cho"}
        if cua_toi:
            kq = await asyncio.to_thread(nhan_so, re.sub(r"\D", "", str(b.get("so") or ""))[:6] if viec == "so" else "")
        elif not dung_the(the, _vao_xong.get("the")):
            return JSONResponse({"ok": False, "trang_thai": "het", "error": "Lượt đăng nhập đã hết hạn. Bấm Đăng nhập lại."})
        if nhan_phien(the):
            ghi(trinh_duyet=ten_trinh_duyet(request.headers))
            r = cap_phien(request, JSONResponse({"ok": True, "trang_thai": "xong"}))
            r.delete_cookie("tisa_vao", path="/tisa-tai-khoan/")
            return r
        return JSONResponse(kq)

    @app.get("/tisa-tai-khoan/api/trang-thai")
    async def _tk_tt(request: Request):
        if not chu(request) or request.scope.get("tisa_nv"):
            return loi("Chỉ chủ máy dùng được phần này.", 403)
        if request.query_params.get("mo") == "1":
            _mo_trang[0] = time.time()
        return JSONResponse(await asyncio.to_thread(tinh_trang))

    @app.post("/tisa-tai-khoan/api/{viec}")
    async def _tk_viec(viec: str, request: Request):
        if not cung_goc(request):
            return loi("Yêu cầu không đến từ TISA BOT.", 403)
        b = await than(request)
        if viec == "noi":
            return await lam(request, bat_dau_noi, *cong_va_nha(request))
        if viec == "ket-lay":
            return await lam(request, chay_viec, "lay", lay_ket, str(b.get("id") or "")[:40], bool(b.get("phu")))
        bang = {"so": (nhan_so, re.sub(r"\D", "", str(b.get("so") or ""))[:6]), "dang-xuat": (dang_xuat,), "len-chinh": (len_chinh, bool(b.get("ep"))), "may-phu": (lam_may_phu,),
                "doc-lap": (chay_doc_lap,), "dia-chi": (dat_ham, bool(b.get("bat"))), "ten-mien": (ten_mien, str(b.get("ten") or "")[:60], bool(b.get("thu"))), "qr": (goi, "qr-dia-chi", {}), "kiem": (goi, "kiem-dia-chi", {}), "ten-may": (dat_ten_may, str(b.get("ten") or "")[:80]), "ket-cat": (chay_viec, "cat", cat_ket), "hoi-ngay": (lambda: {"ok": bool(nhip()) or not da_noi()},)}
        if viec not in bang:
            return loi("Không có việc này.", 404)
        return await lam(request, *bang[viec])

    if _may_chu():
        _may_chu().gan(app)
    if cau_hinh()["bat"]:
        threading.Thread(target=_vong_nen, name="tisa-tai-khoan", daemon=True).start()
