"""Kích hoạt TISA BOT theo học viên (V4.30).

Hai vai:
- MÁY CHỦ CẤP MÃ (M1 Max, M4 Pro của Học Viện): giữ danh sách học viên, tự so khớp, cấp mã, khoá/mở, đồng bộ với nhau.
- MÁY HỌC VIÊN: lần đầu phải điền Họ tên, SĐT, Email, Tên khoá học. Khớp danh sách thì tự kích hoạt; không khớp thì
  nhắn Zalo Admin xin mã. Kích hoạt xong máy dùng mãi, KHÔNG cần máy chủ bật. Chỉ khi máy học viên có mạng, hỏi được
  máy chủ và Admin đã bấm Khoá (hoặc mã đã chuyển sang máy khác) thì máy đó mới bị khoá.

Bật/tắt toàn bộ: tệp server/tisa_kich_hoat.json (bản trên GitHub được đọc lại mỗi 6 giờ). Chưa có địa chỉ máy chủ nào
hoặc "bat": false thì cổng không chặn ai.

Biến môi trường để thử: TISA_KICH_HOAT_MAY_CHU (danh sách địa chỉ, phân cách dấu phẩy), TISA_KICH_HOAT_MAY_ID.
Biến máy này thành máy chủ đầu tiên: python server/tisa_kich_hoat.py lam-may-chu
"""
from __future__ import annotations

import hashlib
import json
import os
import platform
import re
import secrets
import socket
import sqlite3
import subprocess
import sys
import threading
import time
import unicodedata
import uuid
from pathlib import Path
from typing import Optional

from fastapi import Request

ROOT = Path(__file__).resolve().parent.parent
STATE_DIR = Path(os.getenv("TISA_STATE_DIR", str(Path(__file__).parent)))
THU_MUC = STATE_DIR / "kich_hoat"
TEP_MAY = THU_MUC / "may.json"            # trạng thái máy học viên
TEP_MAY_CHU = THU_MUC / "may_chu.json"    # có tệp này = máy chủ cấp mã
TEP_DB = THU_MUC / "hoc_vien.db"
TEP_DS_CACHE = THU_MUC / "dia_chi.json"   # danh sách máy chủ đã biết (từ GitHub, từ máy chủ trả về)
TEP_CAU_HINH = Path(__file__).parent / "tisa_kich_hoat.json"
TEP_KHOA_KY = THU_MUC / "khoa_ky.json"    # khoá ký mã (chỉ máy chủ). Khoá công khai nằm trong tisa_kich_hoat.json
URL_GITHUB = "https://raw.githubusercontent.com/tieusangstudio-hash/tisa-bot/main/server/tisa_kich_hoat.json"
UA = "TISA-BOT-kich-hoat"
ZALO_MAC_DINH = "0768068994"

TT_NHAN = {"da_dong_tien": "Đã đăng ký, chưa cài", "cho_duyet": "Chờ duyệt", "da_cap_ma": "Đã cấp mã",
           "dang_dung": "Đang dùng", "khoa": "Đã khoá"}
COT = ("id", "ten", "sdt", "email", "khoa", "trang_thai", "may_id", "may_ten", "token_hash", "ma_hash", "ma_hien",
       "ma_loai", "ma_het", "kich_hoat_luc", "lan_cuoi", "phien_ban", "ghi_chu", "tao_luc", "sua_luc", "xoa", "token_cu", "nguon", "hoc_phi", "nghe", "tu_dang_ky",
       "may2_id", "may2_ten", "token2_hash", "may2_luc", "may2_cuoi", "khoa_luc")
SO_MAY = 2   # mỗi học viên dùng chung 1 mã trên tối đa 2 máy (máy chính + máy phụ)

_khoa_ghi = threading.Lock()
D: dict = {}


# ------------------------------------------------------------------ tiện ích
def _doc(p: Path, mac_dinh=None):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return mac_dinh


_DOI_MAY = [0.0]   # lúc may.json đổi lần cuối: cổng bỏ bộ nhớ đệm, vào/khoá có hiệu lực ngay


def _ghi(p: Path, d) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(p.suffix + ".tmp")
    tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, p)
    if p.name == "may.json":
        _DOI_MAY[0] = time.time()


def _bam(s: str) -> str:
    return hashlib.sha256(("tisa-kh|" + str(s or "")).encode()).hexdigest()


def bo_dau(s) -> str:
    s = unicodedata.normalize("NFD", str(s or "")).replace("đ", "d").replace("Đ", "D")
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s).split())


def chuan_sdt(s) -> str:
    d = re.sub(r"\D", "", str(s or ""))
    if d.startswith("84") and len(d) in (11, 12):
        d = "0" + d[2:]
    if len(d) == 9 and not d.startswith("0"):
        d = "0" + d
    return d


def sdt_hop_le(s) -> bool:
    return bool(re.fullmatch(r"0\d{9,10}", chuan_sdt(s)))


def _khoa_gon(s) -> str:
    return re.sub(r"^(khoa hoc|khoa)\s*", "", bo_dau(s)).replace(" ", "")


def khop_ten(a, b) -> bool:
    a, b = bo_dau(a), bo_dau(b)
    if not a or not b:
        return False
    if a == b:
        return True
    ta, tb = a.split(), b.split()
    ngan, dai = (ta, tb) if len(ta) <= len(tb) else (tb, ta)
    if len(ngan) >= 2 and set(ngan) <= set(dai):
        return True
    return ta[-1] == tb[-1]   # cùng tên gọi (chữ cuối), SĐT đã khớp tuyệt đối


def khop_khoa(goc, nhap) -> bool:
    g, n = _khoa_gon(goc), _khoa_gon(nhap)
    if not g:
        return True
    if not n:
        return False
    return g == n or g in n or n in g


def tao_ma() -> str:
    bang = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "TS-" + "".join(secrets.choice(bang) for _ in range(4)) + "-" + "".join(secrets.choice(bang) for _ in range(4))


def chuan_ma(s) -> str:
    m = re.search(r"TS-?([A-Z0-9]{4})-?([A-Z0-9]{4})", str(s or "").upper().replace(" ", ""))
    return f"TS-{m.group(1)}-{m.group(2)}" if m else ""


MA_KY_RE = re.compile(r"TSK1\.[A-Za-z0-9_-]{8,400}\.[A-Za-z0-9_-]{80,90}")


def _b64e(b: bytes) -> str:
    import base64
    return base64.urlsafe_b64encode(b).decode().rstrip("=")


def _b64d(t: str) -> bytes:
    import base64
    return base64.urlsafe_b64decode(t + "=" * (-len(t) % 4))


def _khoa_rieng(tao: bool = False):
    """Khoá ký Ed25519 của máy chủ. tao=True: chưa có thì tạo (chỉ trên máy chủ)."""
    try:
        from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
        d = _doc(TEP_KHOA_KY, {}) or {}
        if d.get("rieng"):
            return Ed25519PrivateKey.from_private_bytes(_b64d(d["rieng"]))
        if not tao or not la_may_chu():
            return None
        from cryptography.hazmat.primitives import serialization as se
        k = Ed25519PrivateKey.generate()
        rieng = k.private_bytes(se.Encoding.Raw, se.PrivateFormat.Raw, se.NoEncryption())
        cong = k.public_key().public_bytes(se.Encoding.Raw, se.PublicFormat.Raw)
        THU_MUC.mkdir(parents=True, exist_ok=True)
        _ghi(TEP_KHOA_KY, {"rieng": _b64e(rieng), "cong": _b64e(cong), "tao_luc": time.time()})
        try:
            os.chmod(TEP_KHOA_KY, 0o600)
        except OSError:
            pass
        return k
    except Exception:  # noqa: BLE001
        return None


def khoa_cong_ds() -> list:
    goc = _doc(TEP_CAU_HINH, {}) or {}
    gh = (_doc(TEP_DS_CACHE, {}) or {}).get("github") or {}
    ds = [str(x) for x in list(goc.get("khoa_cong") or []) + list(gh.get("khoa_cong") or []) if x]
    cong = (_doc(TEP_KHOA_KY, {}) or {}).get("cong")
    if cong:
        ds.append(cong)
    ds += [str(x) for x in ((_doc(TEP_MAY_CHU, {}) or {}).get("khoa_cong_ban") or []) if x]
    return list(dict.fromkeys(ds))


def _cong_cua_toi() -> str:
    """Khoá công khai của máy chủ này (tạo khoá ký nếu chưa có)."""
    _khoa_rieng(tao=True)
    return str((_doc(TEP_KHOA_KY, {}) or {}).get("cong") or "")


def _nhan_khoa_ban(cong) -> None:
    """Lưu khoá công khai của máy chủ đã ghép (32 byte), để kiểm mã do máy kia cấp."""
    try:
        cong = str(cong or "")
        if len(_b64d(cong)) != 32:
            return
    except Exception:  # noqa: BLE001
        return
    d = _doc(TEP_MAY_CHU, {}) or {}
    ds = list(d.get("khoa_cong_ban") or [])
    if cong not in ds and cong != (_doc(TEP_KHOA_KY, {}) or {}).get("cong"):
        d["khoa_cong_ban"] = (ds + [cong])[-6:]
        _ghi(TEP_MAY_CHU, d)


def ky_ma(hid: str, het: float, loai: str = "kich_hoat", tao: bool = False) -> str:
    k = _khoa_rieng(tao)
    if not k or not hid:
        return ""
    tai = json.dumps({"i": hid, "e": int(het or 0), "l": "d" if loai == "doi_may" else "k"}, separators=(",", ":")).encode()
    return "TSK1." + _b64e(tai) + "." + _b64e(k.sign(tai))


def tach_ma_ky(chu) -> str:
    m = MA_KY_RE.search(str(chu or ""))
    return m.group(0) if m else ""


_ma_ky_dung: dict = {}


def doc_ma_ky(ma_ky: str, gia_han: float = 0) -> Optional[dict]:
    """Kiểm chữ ký bằng khoá công khai (không cần mạng). Trả {"i","e","l"} hoặc None."""
    ma_ky = tach_ma_ky(ma_ky)
    if not ma_ky:
        return None
    try:
        from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
        _, a, b = ma_ky.split(".")
        tai, ky = _b64d(a), _b64d(b)
        p = _ma_ky_dung.get(ma_ky)
        if p is None:
            for cong in khoa_cong_ds():
                try:
                    Ed25519PublicKey.from_public_bytes(_b64d(cong)).verify(ky, tai)
                    p = json.loads(tai)
                    break
                except Exception:  # noqa: BLE001
                    continue
            if not isinstance(p, dict) or not p.get("i"):
                return None
            _ma_ky_dung[ma_ky] = p
        if float(p.get("e") or 0) + gia_han < time.time():
            return None
        return p
    except Exception:  # noqa: BLE001
        return None


def phien_ban() -> str:
    d = _doc(ROOT / "TISA_BAN.json", {}) or {}
    return "V" + str(d.get("hien_tai") or "?")


_may_id_cache = ""


def may_id() -> str:
    global _may_id_cache
    if os.getenv("TISA_KICH_HOAT_MAY_ID"):
        return os.getenv("TISA_KICH_HOAT_MAY_ID", "")[:40]
    if _may_id_cache:
        return _may_id_cache
    goc = ""
    try:
        if Path("/.dockerenv").exists() or os.getenv("TISA_KICH_HOAT_MA_TEP"):
            # Docker/VPS: machine-id thường không có, địa chỉ card mạng đổi khi dựng lại container (mỗi lần cập nhật
            # image). Dùng mã ngẫu nhiên lưu trên ổ dữ liệu, ổ này giữ nguyên qua các lần cập nhật.
            tep = THU_MUC / "may_goc.txt"
            try:
                goc = tep.read_text().strip() if tep.exists() else ""
                if not goc:
                    THU_MUC.mkdir(parents=True, exist_ok=True)
                    goc = "vps-" + uuid.uuid4().hex
                    tep.write_text(goc)
            except OSError:
                goc = ""
        elif sys.platform == "darwin":
            out = subprocess.run(["ioreg", "-rd1", "-c", "IOPlatformExpertDevice"], capture_output=True, text=True, timeout=5).stdout
            m = re.search(r'IOPlatformUUID"\s*=\s*"([^"]+)"', out)
            goc = m.group(1) if m else ""
        elif os.name == "nt":
            import winreg  # type: ignore
            k = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Cryptography", 0,
                               winreg.KEY_READ | getattr(winreg, "KEY_WOW64_64KEY", 0))
            goc = str(winreg.QueryValueEx(k, "MachineGuid")[0])
        else:
            for p in ("/etc/machine-id", "/var/lib/dbus/machine-id"):
                if Path(p).exists():
                    goc = Path(p).read_text().strip()
                    break
    except Exception:  # noqa: BLE001
        goc = ""
    if not goc:
        goc = "node-%x" % uuid.getnode()
    _may_id_cache = hashlib.sha256(("tisa-may|" + goc).encode()).hexdigest()[:32]
    return _may_id_cache


def ten_may() -> str:
    try:
        return re.sub(r"[^\w .\-]", "", socket.gethostname())[:60] or platform.node()[:60]
    except Exception:  # noqa: BLE001
        return "?"


# ------------------------------------------------------------------ cấu hình, vai của máy
def cau_hinh() -> dict:
    """Gộp tệp trong code + bản GitHub đã lưu + địa chỉ máy chủ trả về. Trả {bat, may_chu: [..], zalo}."""
    goc = _doc(TEP_CAU_HINH, {}) or {}
    cache = _doc(TEP_DS_CACHE, {}) or {}
    gh = cache.get("github") or {}
    # Công tắc là "bat_v2": máy còn bản cũ (V4.75) chỉ đọc "bat" (luôn để false) nên không bao giờ bị cổng chặn.
    bat = bool(gh.get("bat_v2", goc.get("bat_v2", False))) if gh else bool(goc.get("bat_v2", False))
    ds: list = []
    env = [x.strip().rstrip("/") for x in os.getenv("TISA_KICH_HOAT_MAY_CHU", "").split(",") if x.strip()]
    if env:
        ds, bat = env, True
    else:
        for x in list(cache.get("tu_may_chu") or []) + list(gh.get("may_chu") or []) + list(goc.get("may_chu") or []):
            x = str(x or "").strip().rstrip("/")
            if x.startswith("http") and x not in ds:
                ds.append(x)
    zalo = str(gh.get("zalo") or goc.get("zalo") or ZALO_MAC_DINH)
    return {"bat": bat and bool(ds), "may_chu": ds[:6], "zalo": zalo}


def la_may_chu() -> bool:
    d = _doc(TEP_MAY_CHU, {}) or {}
    return bool(d.get("la_may_chu"))


def cho_tu_dung() -> bool:
    """True (mặc định): học viên nhập thông tin xong là dùng được ngay, không cần mã; Admin xem rồi tự khoá người nghi.
    False: chế độ chặt — không khớp danh sách thì vào Chờ duyệt, Admin cấp mã."""
    d = _doc(TEP_MAY_CHU, {}) or {}
    return bool(d.get("cho_tu_dung", True))


def khop_sdt() -> bool:
    """True (mặc định): SĐT đã có trong danh sách (chưa khoá) thì tự mở, khỏi mã.
    Dùng cho học viên cũ cài lại máy mới: SĐT trùng là mở luôn."""
    d = _doc(TEP_MAY_CHU, {}) or {}
    return bool(d.get("khop_sdt", True))


def may_da_dung() -> bool:
    """Máy ĐÃ CÀI & dùng TISA BOT từ trước (không phải bản tải mới tinh).
    Dựa vào các tệp dữ liệu lúc chạy đã tồn tại và cũ hơn ~2 ngày (bản clone mới chưa có)."""
    try:
        base = Path(os.getenv("TISA_STATE_DIR", str(Path(__file__).parent)))
        moc = []
        for ten in (".secret_key", ".auth_stamp.json", ".hub_token", "accounts", "agent-desktop", ".sessions.json"):
            p = base / ten
            try:
                if p.exists():
                    moc.append(p.stat().st_mtime)
            except OSError:
                pass
        return bool(moc) and (time.time() - min(moc)) > 172800
    except Exception:  # noqa: BLE001
        return False


def mc() -> dict:
    return _doc(TEP_MAY_CHU, {}) or {}


def trang_thai_may() -> dict:
    return _doc(TEP_MAY, {}) or {}


def _tai_khoan():
    try:
        import tisa_tai_khoan
        return tisa_tai_khoan.mo_khoa() if tisa_tai_khoan.cau_hinh()["bat"] else None
    except Exception:  # noqa: BLE001
        return None


def _ly_do_tai_khoan() -> str:
    try:
        import tisa_tai_khoan
        return str(tisa_tai_khoan.doc().get("ly_do") or "")
    except Exception:  # noqa: BLE001
        return ""


def mo_cach_cu() -> bool:
    """Máy đã mở bằng cách cũ: điền thông tin học viên hoặc nhập mã Admin gửi."""
    s = trang_thai_may()
    if s.get("khoa") or s.get("may_id") != may_id():
        return False
    if s.get("token"):
        return True
    cg = s.get("cho_gui")
    if isinstance(cg, dict) and cg.get("mo", True):
        return True
    return bool(s.get("ma_ky")) and doc_ma_ky(s["ma_ky"], gia_han=3650 * 86400) is not None


def trong_nhom_chu() -> bool:
    """Máy phụ ghép vào Nhiều máy mà máy chính là máy cấp mã (máy của chủ): dùng được luôn, khỏi đăng ký (V5.11). Dấu này nằm trong đuôi niêm phong
    của gói máy chính gửi, tách máy ra khỏi nhóm là hết."""
    try:
        import tisa_nhieu_may as nm
        c = nm.cau_hinh()
        return bool(c.get("bat") and c.get("kich_hoat")) and bool(json.loads(nm._giai_may(c["kich_hoat"]) or "{}").get("nhom_chu"))
    except Exception:  # noqa: BLE001
        return False


def da_kich_hoat() -> bool:
    if la_may_chu() or trong_nhom_chu():
        return True
    if os.getenv("TISA_BAN_THU") == "1":      # bản thử cạnh bản chính: theo đúng bản chính trên máy này (tisa_ban_thu.py)
        import tisa_ban_thu
        return tisa_ban_thu.duoc_dung()
    if not cau_hinh()["bat"]:
        return True
    s = trang_thai_may()
    # Đăng nhập tài khoản tisaagent.com (tisa_tai_khoan.py) là đủ, không cần điền thông tin hay nhập mã. Admin tạm khoá ở đâu cũng là khoá.
    tk = _tai_khoan()
    if tk is False or (s.get("khoa") and s.get("may_id") == may_id()):
        return False
    return bool(tk) or mo_cach_cu()


# ------------------------------------------------------------------ kho học viên (máy chủ)
def _db() -> sqlite3.Connection:
    THU_MUC.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(str(TEP_DB), timeout=10)
    c.row_factory = sqlite3.Row
    c.execute("""CREATE TABLE IF NOT EXISTS hv (id TEXT PRIMARY KEY, ten TEXT, sdt TEXT, email TEXT, khoa TEXT,
        trang_thai TEXT, may_id TEXT, may_ten TEXT, token_hash TEXT, ma_hash TEXT, ma_hien TEXT, ma_loai TEXT,
        ma_het REAL, kich_hoat_luc REAL, lan_cuoi REAL, phien_ban TEXT, ghi_chu TEXT, tao_luc REAL, sua_luc REAL,
        xoa INTEGER DEFAULT 0)""")
    c.execute("CREATE INDEX IF NOT EXISTS hv_sdt ON hv(sdt)")
    # token_cu: token máy cũ khi đổi máy; nguon: khách của ai (Học Viện TISA / người tiếp thị); hoc_phi: tổng đã đóng
    # may2_*/token2_hash: máy thứ hai của cùng học viên (chung 1 mã, không khoá máy thứ nhất)
    # nghe: ngành nghề học viên tự điền. tu_dang_ky=1: khách tự đăng ký, chưa đối chiếu danh sách đóng tiền
    for cot, kieu in (("token_cu", "TEXT"), ("nguon", "TEXT"), ("hoc_phi", "REAL"), ("nghe", "TEXT"), ("tu_dang_ky", "INTEGER"), ("may2_id", "TEXT"), ("may2_ten", "TEXT"),
                      ("token2_hash", "TEXT"), ("may2_luc", "REAL"), ("may2_cuoi", "REAL"), ("khoa_luc", "REAL")):
        try:
            c.execute("ALTER TABLE hv ADD COLUMN %s %s" % (cot, kieu))
        except sqlite3.OperationalError:
            pass
    for ten, cots in BANG.items():
        c.execute("CREATE TABLE IF NOT EXISTS %s (id TEXT PRIMARY KEY, %s)" % (ten, ", ".join(x + " " + ("REAL" if x in SO else "TEXT") for x in cots if x != "id")))
    return c


# Bảng phụ (V4.30): đơn bán hàng của nhân viên, nhân viên bán hàng, khoản thu học phí. Cùng kiểu id + sua_luc để đồng bộ.
BANG = {
    "don": ["id", "nv_id", "nv_ten", "ten", "sdt", "email", "khoa", "so_tien", "anh", "ghi_chu", "trang_thai", "ly_do",
            "hv_id", "tao_luc", "xu_ly_luc", "sua_luc", "xoa"],
    "nvb": ["id", "ten", "sdt", "token_hash", "khoa", "tao_luc", "sua_luc", "xoa"],
    "thu": ["id", "hv_id", "so_tien", "luc", "loai", "don_id", "nv_ten", "ghi_chu", "sua_luc", "xoa"],
}
SO = {"so_tien", "tao_luc", "xu_ly_luc", "sua_luc", "xoa", "khoa", "luc"}


def _luu_bang(c, ten: str, r: dict) -> dict:
    r = dict(r)
    r["sua_luc"] = max(time.time(), float(r.get("sua_luc") or 0) + 0.001)
    r.setdefault("xoa", 0)
    cot = [k for k in BANG[ten] if k in r]
    c.execute("INSERT OR REPLACE INTO %s (%s) VALUES (%s)" % (ten, ",".join(cot), ",".join("?" * len(cot))), [r[k] for k in cot])
    return r


def _ghi_thu(c, hv_id: str, so_tien: float, loai: str, don_id: str = "", nv_ten: str = "", ghi: str = "") -> None:
    if not so_tien:
        return
    _luu_bang(c, "thu", {"id": uuid.uuid4().hex[:12], "hv_id": hv_id, "so_tien": float(so_tien), "luc": time.time(),
                         "loai": loai, "don_id": don_id, "nv_ten": nv_ten, "ghi_chu": ghi[:200]})


def _so_tien(v) -> float:
    """1.500.000 / 1,500,000 / 1500000 / 1.5tr / 2 triệu / 500k đều thành số đồng."""
    if isinstance(v, (int, float)):
        return max(0.0, float(round(v)))
    m = re.match(r"^\s*([\d.,]+)\s*([^\d\s]*)", str(v or "").lower())
    if not m:
        return 0.0
    so, don_vi = m.group(1), bo_dau(m.group(2)).replace(" ", "")
    try:
        if don_vi in ("tr", "trieu", "m", "cu"):
            return float(round(float(so.replace(",", ".")) * 1_000_000))
        if don_vi in ("k", "nghin", "ngan"):
            return float(round(float(so.replace(",", ".")) * 1000))
        return float(int(re.sub(r"\D", "", so) or 0))
    except ValueError:
        return 0.0


def _luu(c, r: dict) -> dict:
    r = dict(r)
    r["sua_luc"] = max(time.time(), float(r.get("sua_luc") or 0) + 0.001)
    r.setdefault("tao_luc", time.time())
    r.setdefault("xoa", 0)
    cot = [k for k in COT if k in r]
    c.execute("INSERT OR REPLACE INTO hv (%s) VALUES (%s)" % (",".join(cot), ",".join("?" * len(cot))), [r[k] for k in cot])
    return r


def _mot(c, sql, tham=()) -> Optional[dict]:
    x = c.execute(sql, tham).fetchone()
    return dict(x) if x else None


def _cong_khai(r: dict) -> dict:
    return {k: r.get(k) for k in ("id", "ten", "sdt", "email", "khoa", "trang_thai", "may_ten", "ma_hien", "ma_loai",
                                  "ma_het", "kich_hoat_luc", "lan_cuoi", "phien_ban", "ghi_chu", "tao_luc", "nguon", "hoc_phi", "nghe", "tu_dang_ky",
                                  "may2_ten", "may2_luc", "may2_cuoi")} | {"so_may": (1 if r.get("token_hash") else 0) + (1 if r.get("token2_hash") else 0),
        "nhan": TT_NHAN.get(r.get("trang_thai"), r.get("trang_thai")),
        "ma_ky": ky_ma(r.get("id"), r.get("ma_het"), r.get("ma_loai") or "kich_hoat") if r.get("ma_hien") and r.get("ma_het") else ""}


def them_hoc_vien(ds: list) -> dict:
    """Admin thêm học viên đã đóng tiền. Trùng SĐT thì cập nhật tên/khoá/email, không đụng trạng thái đang dùng."""
    moi = sua = 0
    loi = []
    with _khoa_ghi, _db() as c:
        for x in ds:
            ten = str(x.get("ten") or "").strip()[:80]
            sdt = chuan_sdt(x.get("sdt"))
            if not ten or not sdt_hop_le(sdt):
                loi.append(f"{ten or '?'} {x.get('sdt') or ''}".strip())
                continue
            khoa = str(x.get("khoa") or "").strip()[:60]
            email = str(x.get("email") or "").strip()[:120]
            nguon = str(x.get("nguon") or "").strip()[:80]
            nghe = str(x.get("nghe") or "").strip()[:80]
            hp = _so_tien(x.get("hoc_phi")) if str(x.get("hoc_phi") or "").strip() else None
            cu = _mot(c, "SELECT * FROM hv WHERE sdt=? AND xoa=0 AND trang_thai!='cho_duyet' ORDER BY tao_luc LIMIT 1", (sdt,))
            if cu:
                cu.update(ten=ten, khoa=khoa or cu.get("khoa"), email=email or cu.get("email"), nguon=nguon or cu.get("nguon"), nghe=nghe or cu.get("nghe"), tu_dang_ky=0)
                if hp is not None and hp != float(cu.get("hoc_phi") or 0):
                    _ghi_thu(c, cu["id"], hp - float(cu.get("hoc_phi") or 0), "tay", ghi="Cập nhật học phí")
                    cu["hoc_phi"] = hp
                _luu(c, cu)
                sua += 1
            else:
                hid = uuid.uuid4().hex[:12]
                _luu(c, {"id": hid, "ten": ten, "sdt": sdt, "email": email, "khoa": khoa,
                         "trang_thai": "da_dong_tien", "nguon": nguon, "nghe": nghe, "hoc_phi": hp or 0,
                         "ghi_chu": str(x.get("ghi_chu") or "")[:200]})
                if hp:
                    _ghi_thu(c, hid, hp, "tay", ghi="Học phí khi thêm học viên")
                moi += 1
            # Học viên đã đăng ký trước khi có tên trong danh sách: bỏ dòng chờ duyệt, lần kiểm tra sau sẽ tự khớp.
            for cd in c.execute("SELECT * FROM hv WHERE sdt=? AND trang_thai='cho_duyet' AND xoa=0", (sdt,)).fetchall():
                cd = dict(cd)
                cd["xoa"] = 1
                _luu(c, cd)
    return {"ok": True, "moi": moi, "sua": sua, "loi": loi}


def _cap_token(c, r: dict, may: str, ten_may_: str, pb: str) -> str:
    tk = secrets.token_urlsafe(32)
    if r.get("token_hash") and r.get("may_id") and r.get("may_id") != may:
        r["token_cu"] = ",".join(([x for x in str(r.get("token_cu") or "").split(",") if x] + [r["token_hash"]])[-10:])
    r.update(token_hash=_bam(tk), may_id=may, may_ten=ten_may_, trang_thai="dang_dung",
             kich_hoat_luc=time.time(), lan_cuoi=time.time(), phien_ban=pb)
    if r.get("token2_hash"):   # đủ 2 máy thì mã hết dùng; còn 1 chỗ thì máy thứ hai nhập lại đúng mã đó được
        r.update(ma_hash=None, ma_hien=None, ma_loai=None, ma_het=None)
    _luu(c, r)
    return tk


def _bo_token(r: dict, h: str) -> None:
    if h:
        r["token_cu"] = ",".join(([x for x in str(r.get("token_cu") or "").split(",") if x] + [h])[-10:])


def _cap_token2(c, r: dict, may: str, ten_may_: str) -> str:
    """Máy thứ hai của học viên: cấp token riêng, máy thứ nhất vẫn dùng bình thường."""
    tk = secrets.token_urlsafe(32)
    if r.get("token2_hash") and r.get("may2_id") != may:
        _bo_token(r, r["token2_hash"])
    r.update(token2_hash=_bam(tk), may2_id=may, may2_ten=ten_may_, may2_luc=time.time(), may2_cuoi=time.time())
    if r.get("token_hash"):
        r.update(ma_hash=None, ma_hien=None, ma_loai=None, ma_het=None)
    _luu(c, r)
    return tk


def _vao_may(c, r: dict, may: str, tm: str, pb: str, ep: bool) -> Optional[str]:
    """Cho máy `may` dùng tài khoản r. Còn chỗ (tối đa SO_MAY máy) thì cấp; hết chỗ mà ep (nhập mã Admin gửi)
    thì thay máy lâu không online nhất (máy đó bị khoá ở lần kiểm tra sau). Trả token, hoặc None nếu hết chỗ."""
    if r["trang_thai"] != "dang_dung" or not r.get("token_hash") or r.get("may_id") == may:
        return _cap_token(c, r, may, tm, pb)
    if r.get("may2_id") == may or not r.get("token2_hash"):
        return _cap_token2(c, r, may, tm)
    if not ep:
        return None
    if float(r.get("may2_cuoi") or 0) <= float(r.get("lan_cuoi") or 0):
        return _cap_token2(c, r, may, tm)
    return _cap_token(c, r, may, tm, pb)


def hub_dang_ky(b: dict) -> dict:
    ten = str(b.get("ten") or "").strip()[:80]
    sdt = chuan_sdt(b.get("sdt"))
    email = str(b.get("email") or "").strip()[:120]
    khoa = str(b.get("khoa") or "").strip()[:60]
    gioi_thieu = str(b.get("nguon") or "").strip()[:80]
    nghe = str(b.get("nghe") or "").strip()[:80]
    may = str(b.get("may_id") or "")[:40]
    tm = re.sub(r"[^\w .\-]", "", str(b.get("may_ten") or ""))[:60]
    pb = str(b.get("phien_ban") or "")[:20]
    cu = bool(b.get("cu"))   # máy đã cài TISA BOT từ trước (không phải bản tải mới tinh)
    if not ten or not sdt_hop_le(sdt) or not khoa or not may:
        return {"ok": False, "error": "Vui lòng điền đủ Họ tên, Số điện thoại và Tên khoá học."}
    with _khoa_ghi, _db() as c:
        ung = [dict(x) for x in c.execute("SELECT * FROM hv WHERE sdt=? AND xoa=0 AND trang_thai!='cho_duyet'", (sdt,)).fetchall()]
        # 1) SĐT đang bị khoá -> chặn (dù máy cũ hay mới)
        if any(r["trang_thai"] == "khoa" for r in ung):
            return _cho_duyet(c, ten, sdt, email, khoa, may, tm, pb, gioi_thieu, nghe, "SĐT này đang bị khoá")
        # 2) Khớp người đã có trong danh sách: khớp tên+khoá, HOẶC bật "khớp SĐT" thì chỉ cần trùng SĐT
        #    -> cấp token ngay, khỏi mã (giữ luật 2 máy). Áp dụng cho cả máy mới cài lại.
        hop_le = [r for r in ung if r["trang_thai"] in ("da_dong_tien", "da_cap_ma", "dang_dung")]
        if hop_le:
            kh = [r for r in hop_le if khop_ten(r.get("ten"), ten) and khop_khoa(r.get("khoa"), khoa)]
            if kh or khop_sdt():
                r = (kh or hop_le)[0]
                if email and not r.get("email"):
                    r["email"] = email
                if gioi_thieu and not r.get("nguon"):
                    r["nguon"] = gioi_thieu
                if nghe and not r.get("nghe"):
                    r["nghe"] = nghe
                tk = _vao_may(c, r, may, tm, pb, ep=False)
                if tk:
                    return {"ok": True, "kich_hoat": True, "token": tk, "hv": {"id": r["id"], "ten": r["ten"]}}
                # khớp nhưng đã đủ 2 máy -> hướng dẫn xin đổi máy (không tự mở máy thứ 3)
                return _cho_duyet(c, ten, sdt, email, khoa, may, tm, pb, gioi_thieu, nghe,
                                  "SĐT này đã dùng trên máy chính %s và máy phụ %s, có thể xin đổi máy" % (r.get("may_ten") or "?", r.get("may2_ten") or "?"))
        # 3) Máy ĐÃ CÀI từ trước (cũ) + đang bật "cho dùng ngay" -> dùng ngay, gắn nhãn Tự đăng ký
        if cho_tu_dung() and cu:
            r = _mot(c, "SELECT * FROM hv WHERE sdt=? AND xoa=0 AND tu_dang_ky=1 ORDER BY tao_luc LIMIT 1", (sdt,))                 or {"id": uuid.uuid4().hex[:12], "trang_thai": "da_dong_tien", "hoc_phi": 0, "tu_dang_ky": 1}
            r.update(ten=ten, sdt=sdt, email=email or r.get("email") or "", khoa=khoa, tu_dang_ky=1,
                     nguon=gioi_thieu or r.get("nguon") or "", nghe=nghe or r.get("nghe") or "")
            tk = _vao_may(c, r, may, tm, pb, ep=False)
            if tk:
                return {"ok": True, "kich_hoat": True, "token": tk, "hv": {"id": r["id"], "ten": r["ten"]}}
            return _cho_duyet(c, ten, sdt, email, khoa, may, tm, pb, gioi_thieu, nghe,
                              "Đã dùng trên 2 máy, có thể xin đổi máy")
        # 4) Máy mới cài / không khớp danh sách -> Chờ duyệt, Admin cấp mã
        ghi = ("Máy mới cài — chờ Admin cấp mã" if not cu
               else ("SĐT có trong danh sách nhưng tên/khoá không khớp (%s, %s)" % (ung[0].get("ten"), ung[0].get("khoa")) if ung else ""))
        return _cho_duyet(c, ten, sdt, email, khoa, may, tm, pb, gioi_thieu, nghe, ghi)


def _cho_duyet(c, ten, sdt, email, khoa, may, tm, pb, gioi_thieu, nghe, ghi) -> dict:
    cd = _mot(c, "SELECT * FROM hv WHERE trang_thai='cho_duyet' AND xoa=0 AND (sdt=? OR may_id=?) ORDER BY sua_luc DESC LIMIT 1", (sdt, may))
    r = cd or {"id": uuid.uuid4().hex[:12], "trang_thai": "cho_duyet"}
    r.update(ten=ten, sdt=sdt, email=email, khoa=khoa, may_id=may, may_ten=tm, phien_ban=pb, lan_cuoi=time.time(), ghi_chu=ghi,
             nguon=gioi_thieu or r.get("nguon") or "", nghe=nghe or r.get("nghe") or "")
    _luu(c, r)
    return {"ok": True, "kich_hoat": False, "cho_duyet": True}


def hub_nhap_ma(b: dict) -> dict:
    ky = tach_ma_ky(b.get("ma_ky"))
    ma = chuan_ma(b.get("ma"))
    may = str(b.get("may_id") or "")[:40]
    bao_lai = bool(b.get("bao_lai"))   # máy đã mở bằng mã có chữ ký lúc máy chủ tắt, nay báo về
    if (not ma and not ky) or not may:
        return {"ok": False, "error": "Mã không đúng dạng. Mã có dạng TS-XXXX-XXXX."}
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM hv WHERE ma_hash=? AND xoa=0", (_bam(ma),)) if ma else None
        if r and r.get("ma_het") and float(r["ma_het"]) < time.time():
            r = None
        qua_ma, p_ky = bool(r), None
        if not r and ky:
            p = p_ky = doc_ma_ky(ky, gia_han=(90 * 86400 if bao_lai else 0))
            if p:
                r = _mot(c, "SELECT * FROM hv WHERE id=? AND xoa=0", (p["i"],))
                if not r:
                    return {"ok": False, "go": True, "error": "Tài khoản đã bị gỡ. Nhắn Admin để được hỗ trợ."}
        if not r:
            return {"ok": False, "error": "Mã không đúng hoặc đã hết hạn. Nhắn Admin để nhận mã mới."}
        if r["trang_thai"] == "khoa" and not _ma_sau_khoa(r, qua_ma, p_ky):
            return {"ok": False, "khoa": True, "error": "Tài khoản đang tạm dừng. Nhắn Admin để được hỗ trợ."}
        tk = _vao_may(c, r, may, re.sub(r"[^\w .\-]", "", str(b.get("may_ten") or ""))[:60], str(b.get("phien_ban") or "")[:20], ep=True)
        for cd in c.execute("SELECT * FROM hv WHERE sdt=? AND trang_thai='cho_duyet' AND xoa=0 AND id!=?", (r.get("sdt"), r["id"])).fetchall():
            cd = dict(cd)
            cd["xoa"] = 1
            _luu(c, cd)
    return {"ok": True, "kich_hoat": True, "token": tk, "hv": {"id": r["id"], "ten": r["ten"]}}


HAN_MA = 7 * 86400   # mã Admin cấp dùng được 7 ngày (cap_ma)


def _ma_sau_khoa(r: dict, qua_ma: bool, p_ky: Optional[dict]) -> bool:
    """V4.81: học viên đang khoá mà Admin cấp mã MỚI (sau lúc khoá) thì nhập mã đó là mở khoá luôn.
    Mã cấp trước lúc khoá đã bị xoá khi khoá (dat_khoa), nên mã ngắn còn khớp chắc chắn là mã mới.
    Mã có chữ ký (dùng khi máy chủ kia chưa kịp đồng bộ): so giờ cấp (hết hạn - 7 ngày) với giờ khoá."""
    if qua_ma:
        return True
    khoa_luc = float(r.get("khoa_luc") or 0)
    if not p_ky or not khoa_luc:
        return False
    return float(p_ky.get("e") or 0) - HAN_MA > khoa_luc


def hub_kiem_tra(b: dict) -> dict:
    tk = str(b.get("token") or "")
    may = str(b.get("may_id") or "")[:40]
    if not tk:
        return {"ok": True, "trang_thai": "khong_ro"}
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM hv WHERE token_hash=?", (_bam(tk),))
        r2 = None if r else _mot(c, "SELECT * FROM hv WHERE token2_hash=?", (_bam(tk),))
        if r2:
            if r2.get("xoa"):
                return {"ok": True, "trang_thai": "khoa", "ly_do": "Tài khoản đã bị gỡ."}
            if r2["trang_thai"] == "khoa":
                return {"ok": True, "trang_thai": "khoa", "ly_do": "Tài khoản đang tạm dừng."}
            if r2.get("may2_id") and r2["may2_id"] != may:
                return {"ok": True, "trang_thai": "khoa", "ly_do": "Tài khoản đã chuyển sang máy khác."}
            r2["may2_cuoi"] = time.time()
            _luu(c, r2)
            return {"ok": True, "trang_thai": "ok", "ten": r2.get("ten")}
        if not r:
            if _mot(c, "SELECT id FROM hv WHERE token_cu LIKE ?", ("%" + _bam(tk) + "%",)):
                return {"ok": True, "trang_thai": "khoa", "ly_do": "Tài khoản đã chuyển sang máy khác."}
            return {"ok": True, "trang_thai": "khong_ro"}   # có thể máy chủ dự phòng chưa đồng bộ: không khoá
        if r.get("xoa"):
            return {"ok": True, "trang_thai": "khoa", "ly_do": "Tài khoản đã bị gỡ."}
        if r["trang_thai"] == "khoa":
            return {"ok": True, "trang_thai": "khoa", "ly_do": "Tài khoản đang tạm dừng."}
        if r.get("may_id") and r["may_id"] != may:
            return {"ok": True, "trang_thai": "khoa", "ly_do": "Tài khoản đã chuyển sang máy khác."}
        r.update(lan_cuoi=time.time(), phien_ban=str(b.get("phien_ban") or r.get("phien_ban") or "")[:20])
        _luu(c, r)
    return {"ok": True, "trang_thai": "ok", "ten": r.get("ten")}


def cap_ma(hid: str, loai: str = "kich_hoat") -> dict:
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM hv WHERE id=? AND xoa=0", (hid,))
        if not r:
            return {"ok": False, "error": "Không tìm thấy học viên."}
        ma = tao_ma()
        r.update(ma_hash=_bam(ma), ma_hien=ma, ma_loai=loai, ma_het=time.time() + HAN_MA)
        if r["trang_thai"] in ("cho_duyet", "da_dong_tien"):
            r["trang_thai"] = "da_cap_ma" if r["trang_thai"] == "da_dong_tien" else "cho_duyet"
        _luu(c, r)
    return {"ok": True, "ma": ma, "ma_ky": ky_ma(r["id"], r["ma_het"], loai, tao=True), "hv": _cong_khai(r)}


def dat_khoa(hid: str, khoa: bool) -> dict:
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM hv WHERE id=? AND xoa=0", (hid,))
        if not r:
            return {"ok": False, "error": "Không tìm thấy học viên."}
        if khoa:
            r["trang_thai"] = "khoa"
            # Mã gửi trước lúc khoá hết hiệu lực; muốn mở lại thì bấm Mở khoá hoặc cấp mã mới.
            r.update(khoa_luc=time.time(), ma_hash=None, ma_hien=None, ma_loai=None, ma_het=None)
        else:
            r["trang_thai"] = "dang_dung" if r.get("token_hash") else "da_dong_tien"
        _luu(c, r)
    return {"ok": True, "hv": _cong_khai(r)}


def sua_hv(hid: str, b: dict) -> dict:
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM hv WHERE id=? AND xoa=0", (hid,))
        if not r:
            return {"ok": False, "error": "Không tìm thấy học viên."}
        for k in ("ten", "email", "khoa", "ghi_chu", "nguon", "nghe"):
            if k in b:
                r[k] = str(b.get(k) or "").strip()[:200]
        if "sdt" in b:
            if not sdt_hop_le(b.get("sdt")):
                return {"ok": False, "error": "Số điện thoại không đúng."}
            r["sdt"] = chuan_sdt(b.get("sdt"))
        if "hoc_phi" in b:
            hp = _so_tien(b.get("hoc_phi"))
            if hp != float(r.get("hoc_phi") or 0):
                _ghi_thu(c, r["id"], hp - float(r.get("hoc_phi") or 0), "tay", ghi="Sửa học phí")
                r["hoc_phi"] = hp
        if b.get("go_may2") and r.get("token2_hash"):
            _bo_token(r, r["token2_hash"])
            r.update(token2_hash=None, may2_id=None, may2_ten=None, may2_luc=None, may2_cuoi=None)
        if b.get("duyet") and r["trang_thai"] == "cho_duyet":
            r["trang_thai"] = "da_dong_tien" if not r.get("token_hash") else "dang_dung"
            r["ghi_chu"] = ""
        _luu(c, r)
    return {"ok": True, "hv": _cong_khai(r)}


def xoa_hv(hid: str) -> dict:
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM hv WHERE id=?", (hid,))
        if not r:
            return {"ok": False, "error": "Không tìm thấy học viên."}
        r["xoa"] = 1
        _luu(c, r)
    return {"ok": True}


def hang_loat(ids: list, viec: str, gia_tri: str = "") -> dict:
    n = 0
    for hid in [str(x) for x in ids if x][:2000]:
        if viec == "khoa":
            j = dat_khoa(hid, True)
        elif viec == "mo":
            j = dat_khoa(hid, False)
        elif viec == "xoa":
            j = xoa_hv(hid)
        elif viec in ("nguon", "khoa_hoc"):
            j = sua_hv(hid, {"nguon" if viec == "nguon" else "khoa": gia_tri})
        else:
            return {"ok": False, "error": "Việc không hợp lệ."}
        n += 1 if j.get("ok") else 0
    return {"ok": True, "so": n}


def ds_hv() -> list:
    with _db() as c:
        return [_cong_khai(dict(x)) for x in c.execute("SELECT * FROM hv WHERE xoa=0 ORDER BY sua_luc DESC").fetchall()]


# ------------------------------------------------------------------ nhân viên bán hàng và đơn (chủ xác nhận tiền)
TT_DON = {"cho": "Chờ xác nhận tiền", "da_nhan": "Đã nhận tiền", "tra_lai": "Trả lại", "huy": "Đã huỷ"}


def ds_nvb() -> list:
    with _db() as c:
        nv = [dict(x) for x in c.execute("SELECT * FROM nvb WHERE xoa=0 ORDER BY tao_luc").fetchall()]
        for n in nv:
            n.pop("token_hash", None)
            r = c.execute("SELECT COUNT(*), SUM(CASE WHEN trang_thai='da_nhan' THEN so_tien ELSE 0 END), "
                          "SUM(CASE WHEN trang_thai='cho' THEN 1 ELSE 0 END), SUM(CASE WHEN trang_thai='da_nhan' THEN 1 ELSE 0 END) "
                          "FROM don WHERE nv_id=? AND xoa=0", (n["id"],)).fetchone()
            n.update(so_don=r[0] or 0, doanh_so=r[1] or 0, cho=r[2] or 0, da_nhan=r[3] or 0)
    return nv


def them_nvb(ten: str, sdt: str) -> dict:
    ten = str(ten or "").strip()[:60]
    if not ten:
        return {"ok": False, "error": "Nhập tên nhân viên."}
    tk = secrets.token_urlsafe(24)
    with _khoa_ghi, _db() as c:
        r = _luu_bang(c, "nvb", {"id": uuid.uuid4().hex[:10], "ten": ten, "sdt": chuan_sdt(sdt), "token_hash": _bam(tk),
                                 "khoa": 0, "tao_luc": time.time()})
    return {"ok": True, "id": r["id"], "token": tk}


def link_moi_nvb(nid: str) -> dict:
    tk = secrets.token_urlsafe(24)
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM nvb WHERE id=? AND xoa=0", (nid,))
        if not r:
            return {"ok": False, "error": "Không tìm thấy nhân viên."}
        r["token_hash"] = _bam(tk)
        _luu_bang(c, "nvb", r)
    return {"ok": True, "token": tk}


def dat_nvb(nid: str, khoa: Optional[bool] = None, xoa: bool = False) -> dict:
    with _khoa_ghi, _db() as c:
        r = _mot(c, "SELECT * FROM nvb WHERE id=? AND xoa=0", (nid,))
        if not r:
            return {"ok": False, "error": "Không tìm thấy nhân viên."}
        if khoa is not None:
            r["khoa"] = 1 if khoa else 0
        if xoa:
            r["xoa"] = 1
        _luu_bang(c, "nvb", r)
    return {"ok": True}


def nvb_tu_token(tk: str) -> Optional[dict]:
    if not tk:
        return None
    with _db() as c:
        r = _mot(c, "SELECT * FROM nvb WHERE token_hash=? AND xoa=0", (_bam(tk),))
    if not r or r.get("khoa"):
        return None
    return r


def _don_cong_khai(r: dict, kem_anh: bool = False) -> dict:
    d = {k: r.get(k) for k in BANG["don"] if k not in ("anh", "sua_luc", "xoa")}
    d["co_anh"] = bool(r.get("anh"))
    d["nhan"] = TT_DON.get(r.get("trang_thai"), r.get("trang_thai"))
    if kem_anh:
        d["anh"] = r.get("anh")
    return d


def tao_don(nv: dict, b: dict) -> dict:
    ten = str(b.get("ten") or "").strip()[:80]
    sdt = chuan_sdt(b.get("sdt"))
    khoa = str(b.get("khoa") or "").strip()[:60]
    tien = _so_tien(b.get("so_tien"))
    anh = str(b.get("anh") or "")
    if not ten or not sdt_hop_le(sdt) or not khoa:
        return {"ok": False, "error": "Điền đủ tên khách, số điện thoại và khoá học."}
    if tien <= 0:
        return {"ok": False, "error": "Nhập số tiền khách đã chuyển."}
    if anh and (not anh.startswith("data:image/") or len(anh) > 3_000_000):
        return {"ok": False, "error": "Ảnh chuyển khoản không hợp lệ hoặc quá lớn."}
    with _khoa_ghi, _db() as c:
        r = _luu_bang(c, "don", {"id": uuid.uuid4().hex[:12], "nv_id": nv["id"], "nv_ten": nv["ten"], "ten": ten, "sdt": sdt,
                                 "email": str(b.get("email") or "").strip()[:120], "khoa": khoa, "so_tien": tien, "anh": anh,
                                 "ghi_chu": str(b.get("ghi_chu") or "").strip()[:300], "trang_thai": "cho", "tao_luc": time.time()})
    return {"ok": True, "don": _don_cong_khai(r)}


def ds_don(nv_id: str = "") -> list:
    with _db() as c:
        if nv_id:
            q = c.execute("SELECT * FROM don WHERE xoa=0 AND nv_id=? ORDER BY tao_luc DESC", (nv_id,))
        else:
            q = c.execute("SELECT * FROM don WHERE xoa=0 ORDER BY tao_luc DESC")
        return [_don_cong_khai(dict(x)) for x in q.fetchall()]


def anh_don(did: str) -> str:
    with _db() as c:
        r = _mot(c, "SELECT anh FROM don WHERE id=?", (did,))
    return (r or {}).get("anh") or ""


def xac_nhan_don(did: str) -> dict:
    """Chủ đã thấy tiền vào: đưa khách vào danh sách (khách của nhân viên bán), cộng học phí, ghi khoản thu."""
    with _khoa_ghi, _db() as c:
        d = _mot(c, "SELECT * FROM don WHERE id=? AND xoa=0", (did,))
        if not d:
            return {"ok": False, "error": "Không tìm thấy đơn."}
        if d["trang_thai"] == "da_nhan":
            return {"ok": False, "error": "Đơn này đã xác nhận rồi."}
        h = _mot(c, "SELECT * FROM hv WHERE sdt=? AND xoa=0 AND trang_thai!='cho_duyet' ORDER BY tao_luc LIMIT 1", (d["sdt"],))
        if h:
            h.update(khoa=h.get("khoa") or d["khoa"], email=h.get("email") or d.get("email"), nguon=h.get("nguon") or d["nv_ten"],
                     hoc_phi=float(h.get("hoc_phi") or 0) + float(d["so_tien"] or 0))
            _luu(c, h)
        else:
            h = _luu(c, {"id": uuid.uuid4().hex[:12], "ten": d["ten"], "sdt": d["sdt"], "email": d.get("email") or "", "khoa": d["khoa"],
                         "trang_thai": "da_dong_tien", "nguon": d["nv_ten"], "hoc_phi": float(d["so_tien"] or 0)})
        for cd in c.execute("SELECT * FROM hv WHERE sdt=? AND trang_thai='cho_duyet' AND xoa=0", (d["sdt"],)).fetchall():
            cd = dict(cd)
            cd["xoa"] = 1
            _luu(c, cd)
        _ghi_thu(c, h["id"], float(d["so_tien"] or 0), "don", don_id=d["id"], nv_ten=d["nv_ten"], ghi="Đơn " + d["khoa"])
        d.update(trang_thai="da_nhan", hv_id=h["id"], xu_ly_luc=time.time(), ly_do="")
        _luu_bang(c, "don", d)
    return {"ok": True, "hv_id": h["id"]}


def tra_lai_don(did: str, ly_do: str, huy: bool = False, nv_id: str = "") -> dict:
    with _khoa_ghi, _db() as c:
        d = _mot(c, "SELECT * FROM don WHERE id=? AND xoa=0", (did,))
        if not d or (nv_id and d["nv_id"] != nv_id):
            return {"ok": False, "error": "Không tìm thấy đơn."}
        if d["trang_thai"] == "da_nhan":
            return {"ok": False, "error": "Đơn đã xác nhận nhận tiền, không đổi được."}
        d.update(trang_thai="huy" if huy else "tra_lai", ly_do=str(ly_do or "")[:200], xu_ly_luc=time.time())
        _luu_bang(c, "don", d)
    return {"ok": True}


def ds_thu() -> list:
    with _db() as c:
        return [dict(x) for x in c.execute("SELECT id, hv_id, so_tien, luc, loai, don_id, nv_ten, ghi_chu FROM thu WHERE xoa=0 ORDER BY luc DESC").fetchall()]


# ------------------------------------------------------------------ đồng bộ 2 máy chủ
def hub_dong_bo(b: dict) -> dict:
    khoa = str(b.get("khoa") or "")
    if not la_may_chu() or not khoa or not secrets.compare_digest(_bam(khoa), _bam(mc().get("khoa_dong_bo") or "-")):
        return {"ok": False, "error": "Sai khoá đồng bộ."}
    tu = float(b.get("tu") or 0)
    _nhan_khoa_ban(b.get("khoa_cong"))
    nhan = b.get("hang") or []
    if nhan:
        tron(nhan)
    tron_bang(b.get("bang") or {})
    with _db() as c:
        hang = [dict(x) for x in c.execute("SELECT * FROM hv WHERE sua_luc>?", (tu,)).fetchall()]
        bang = {t: [dict(x) for x in c.execute("SELECT * FROM %s WHERE sua_luc>?" % t, (tu,)).fetchall()] for t in BANG}
    return {"ok": True, "hang": hang, "bang": bang, "luc": time.time(), "dia_chi": mc().get("dia_chi") or [], "khoa_cong": _cong_cua_toi()}


def tron_bang(bang: dict) -> None:
    with _khoa_ghi, _db() as c:
        for t, hang in (bang or {}).items():
            if t not in BANG:
                continue
            for r in hang or []:
                if not isinstance(r, dict) or not r.get("id"):
                    continue
                cu = _mot(c, "SELECT sua_luc FROM %s WHERE id=?" % t, (r["id"],))
                if cu and float(cu["sua_luc"] or 0) >= float(r.get("sua_luc") or 0):
                    continue
                cot = [k for k in BANG[t] if k in r]
                c.execute("INSERT OR REPLACE INTO %s (%s) VALUES (%s)" % (t, ",".join(cot), ",".join("?" * len(cot))), [r[k] for k in cot])


def tron(hang: list) -> int:
    n = 0
    with _khoa_ghi, _db() as c:
        for r in hang:
            if not isinstance(r, dict) or not r.get("id"):
                continue
            cu = _mot(c, "SELECT sua_luc FROM hv WHERE id=?", (r["id"],))
            if cu and float(cu["sua_luc"] or 0) >= float(r.get("sua_luc") or 0):
                continue
            cot = [k for k in COT if k in r]
            c.execute("INSERT OR REPLACE INTO hv (%s) VALUES (%s)" % (",".join(cot), ",".join("?" * len(cot))), [r[k] for k in cot])
            n += 1
    return n


def _dong_bo_mot_lan() -> None:
    d = mc()
    if not d.get("la_may_chu"):
        return
    moc = d.get("moc_dong_bo") or {}
    for url in list(d.get("ban") or []):
        try:
            import httpx
            tu = float(moc.get(url) or 0)
            mg = float((d.get("moc_gui") or {}).get(url) or 0)
            with _db() as c:
                gui = [dict(x) for x in c.execute("SELECT * FROM hv WHERE sua_luc>?", (mg,)).fetchall()]
                gui_bang = {t: [dict(x) for x in c.execute("SELECT * FROM %s WHERE sua_luc>?" % t, (mg,)).fetchall()] for t in BANG}
            r = httpx.post(url.rstrip("/") + "/tisa-kich-hoat/hub/dong-bo", json={"khoa": d.get("khoa_dong_bo"), "tu": tu, "hang": gui, "bang": gui_bang, "khoa_cong": _cong_cua_toi()},
                           headers={"user-agent": UA}, timeout=30)
            j = r.json()
            if j.get("ok"):
                _nhan_khoa_ban(j.get("khoa_cong"))
                tron(j.get("hang") or [])
                tron_bang(j.get("bang") or {})
                d2 = mc()
                d2.setdefault("moc_dong_bo", {})[url] = float(j.get("luc") or 0) - 5
                d2.setdefault("moc_gui", {})[url] = time.time() - 5
                d2.setdefault("lan_dong_bo", {})[url] = {"luc": time.time(), "ok": True}
                for x in j.get("dia_chi") or []:
                    if x and x not in (d2.get("dia_chi_ban") or []):
                        d2.setdefault("dia_chi_ban", []).append(x)
                _ghi(TEP_MAY_CHU, d2)
            else:
                d2 = mc()
                d2.setdefault("lan_dong_bo", {})[url] = {"luc": time.time(), "ok": False, "loi": str(j.get("error") or "")[:120]}
                _ghi(TEP_MAY_CHU, d2)
        except Exception as e:  # noqa: BLE001
            d2 = mc()
            d2.setdefault("lan_dong_bo", {})[url] = {"luc": time.time(), "ok": False, "loi": type(e).__name__}
            _ghi(TEP_MAY_CHU, d2)


def lam_may_chu(dia_chi: Optional[list] = None, khoa_dong_bo: str = "", ban: Optional[list] = None) -> dict:
    d = mc()
    d.update(la_may_chu=True, khoa_dong_bo=khoa_dong_bo or d.get("khoa_dong_bo") or secrets.token_urlsafe(32))
    if dia_chi is not None:
        d["dia_chi"] = dia_chi
    if ban:
        d["ban"] = sorted(set((d.get("ban") or []) + ban))
    d.setdefault("zalo", ZALO_MAC_DINH)
    _ghi(TEP_MAY_CHU, d)
    _db().close()
    return d


def dia_chi_cho_hoc_vien() -> list:
    d = mc()
    ds = []
    for x in list(d.get("dia_chi") or []) + list(d.get("dia_chi_ban") or []):
        if x and x not in ds:
            ds.append(x)
    return ds


# ------------------------------------------------------------------ máy học viên gọi máy chủ
def _goi_may_chu(duong: str, b: dict, timeout: float = 12) -> dict:
    import httpx
    loi = ""
    for url in cau_hinh()["may_chu"]:
        try:
            r = httpx.post(url.rstrip("/") + duong, json=b, headers={"user-agent": UA}, timeout=timeout)
            if r.status_code in (401, 403, 404, 405) or r.status_code >= 500:
                loi = "HTTP %s" % r.status_code
                continue
            j = r.json()
            if isinstance(j, dict):
                j["_may_chu"] = url
                ds = [x for x in (j.get("dia_chi") or []) if isinstance(x, str) and x.startswith("http")]
                if ds:
                    cache = _doc(TEP_DS_CACHE, {}) or {}
                    cache["tu_may_chu"] = ds[:6]
                    _ghi(TEP_DS_CACHE, cache)
                return j
        except Exception as e:  # noqa: BLE001
            loi = type(e).__name__
    return {"ok": False, "mat_ket_noi": True, "error": "Chưa kết nối được máy chủ TISA (%s). Kiểm tra mạng rồi thử lại." % (loi or "không có địa chỉ")}


def _luu_kich_hoat(j: dict, thong_tin: dict) -> None:
    s = trang_thai_may()
    s.update(token=j["token"], may_id=may_id(), hv_id=(j.get("hv") or {}).get("id"), ten=(j.get("hv") or {}).get("ten"),
             kich_hoat_luc=time.time(), khoa=False, ly_do="", kiem_tra_luc=time.time(), thong_tin=thong_tin)
    s.pop("cho_duyet", None)
    _ghi(TEP_MAY, s)


def dang_ky(b: dict) -> dict:
    tt = {k: str(b.get(k) or "").strip()[:120] for k in ("ten", "sdt", "email", "khoa", "nguon", "nghe")}
    if not tt["ten"] or not sdt_hop_le(tt["sdt"]) or not tt["khoa"]:
        return {"ok": False, "error": "Vui lòng điền đủ Họ tên, Số điện thoại (10 số) và Tên khoá học."}
    if tt["email"] and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", tt["email"]):
        return {"ok": False, "error": "Email chưa đúng."}
    j = _goi_may_chu("/tisa-kich-hoat/hub/dang-ky", dict(tt, may_id=may_id(), may_ten=ten_may(), phien_ban=phien_ban(), cu=may_da_dung()))
    if j.get("ok") and j.get("kich_hoat") and j.get("token"):
        _luu_kich_hoat(j, tt)
        return {"ok": True, "kich_hoat": True, "ten": (j.get("hv") or {}).get("ten")}
    if j.get("ok"):
        s = trang_thai_may()
        s.pop("cho_gui", None)
        s["cho_duyet"] = dict(tt, luc=time.time())
        _ghi(TEP_MAY, s)
        return {"ok": True, "kich_hoat": False, "cho_duyet": True, "zalo": cau_hinh()["zalo"]}
    if j.get("mat_ket_noi") and may_da_dung():
        # Máy đã cài từ trước, máy chủ đang tắt/mất mạng: cho dùng tiếp, giữ thông tin, vòng nền tự gửi lại.
        s = trang_thai_may()
        s.update(cho_gui=dict(tt, luc=time.time(), mo=True), may_id=may_id(), thong_tin=tt)
        _ghi(TEP_MAY, s)
        return {"ok": True, "kich_hoat": True, "ten": tt["ten"], "tam": True}
    if j.get("mat_ket_noi"):
        # Máy mới cài, máy chủ đang tắt: giữ thông tin, hiện màn nhắn Zalo lấy mã. Vòng nền tự gửi thông tin về sau.
        s = trang_thai_may()
        s.update(cho_gui=dict(tt, luc=time.time(), mo=False), cho_duyet=dict(tt, luc=time.time()))
        _ghi(TEP_MAY, s)
        return {"ok": True, "kich_hoat": False, "cho_duyet": True, "zalo": cau_hinh()["zalo"]}
    return j


def _gui_lai() -> None:
    """Gửi lại thông tin đã điền lúc máy chủ tắt. Mất kết nối thì để lần sau, không bao giờ chặn oan."""
    s = trang_thai_may()
    tt = s.get("cho_gui")
    if not isinstance(tt, dict) or s.get("token"):
        return
    mo = bool(tt.get("mo", True))
    tt = {k: tt.get(k, "") for k in ("ten", "sdt", "email", "khoa", "nguon", "nghe")}
    j = _goi_may_chu("/tisa-kich-hoat/hub/dang-ky", dict(tt, may_id=may_id(), may_ten=ten_may(), phien_ban=phien_ban(), cu=mo or may_da_dung()))
    if j.get("ok") and j.get("kich_hoat") and j.get("token"):
        _luu_kich_hoat(j, tt)
        s = trang_thai_may()
        s.pop("cho_gui", None)
        _ghi(TEP_MAY, s)
    elif j.get("ok"):
        s = trang_thai_may()
        s.pop("cho_gui", None)
        s["cho_duyet"] = dict(tt, luc=time.time())
        _ghi(TEP_MAY, s)


def nhap_ma(b: dict) -> dict:
    chu = str(b.get("ma") or "")[:3000]
    ky = tach_ma_ky(chu)
    ma = chuan_ma(chu.replace(ky, " ") if ky else chu)
    if not ma and not ky:
        return {"ok": False, "error": "Chưa thấy mã. Anh/chị dán nguyên tin nhắn Admin gửi (hoặc mã dạng TS-XXXX-XXXX)."}
    j = _goi_may_chu("/tisa-kich-hoat/hub/nhap-ma", {"ma": ma, "ma_ky": ky, "may_id": may_id(), "may_ten": ten_may(), "phien_ban": phien_ban()})
    if j.get("ok") and j.get("token"):
        _luu_kich_hoat(j, (trang_thai_may().get("cho_duyet") or {}))
        s = trang_thai_may()
        for k in ("ma_ky", "cho_gui", "cho_duyet"):
            s.pop(k, None)
        _ghi(TEP_MAY, s)
        return {"ok": True, "kich_hoat": True, "ten": (j.get("hv") or {}).get("ten")}
    if j.get("mat_ket_noi"):
        if not ky:
            return {"ok": False, "error": "Máy chủ TISA đang nghỉ. Anh/chị dán NGUYÊN tin nhắn Admin gửi (có dòng mã đầy đủ TSK1...) để kích hoạt ngay."}
        if not doc_ma_ky(ky):
            return {"ok": False, "error": "Mã không đúng hoặc đã hết hạn. Nhắn Admin để nhận mã mới."}
        # Mã có chữ ký hợp lệ: mở ngay, không cần máy chủ. Vòng nền tự báo về khi máy chủ mở lại.
        s = trang_thai_may()
        tt = s.get("cho_duyet") or s.get("thong_tin") or {}
        s.update(ma_ky=ky, ma_ky_luc=time.time(), may_id=may_id(), khoa=False, ly_do="", thong_tin=tt)
        s.pop("cho_duyet", None)
        _ghi(TEP_MAY, s)
        return {"ok": True, "kich_hoat": True, "ten": tt.get("ten") or "", "tam": True}
    return j


def _bao_ma_ky() -> None:
    """Máy đã mở bằng mã có chữ ký lúc máy chủ tắt: báo về để Admin thấy và khoá được. Mất kết nối thì để lần sau."""
    s = trang_thai_may()
    ky = s.get("ma_ky")
    if not ky or s.get("token"):
        return
    j = _goi_may_chu("/tisa-kich-hoat/hub/nhap-ma", {"ma_ky": ky, "bao_lai": True, "may_id": may_id(), "may_ten": ten_may(), "phien_ban": phien_ban()})
    if j.get("ok") and j.get("token"):
        _luu_kich_hoat(j, s.get("thong_tin") or {})
        s = trang_thai_may()
        for k in ("ma_ky", "cho_gui"):
            s.pop(k, None)
        _ghi(TEP_MAY, s)
    elif j.get("khoa") or j.get("go"):
        s = trang_thai_may()
        s.update(khoa=True, ly_do=str(j.get("error") or ""))
        s.pop("ma_ky", None)
        _ghi(TEP_MAY, s)
    # lỗi khác (vd máy chủ dự phòng chưa có khoá): giữ nguyên, không bao giờ khoá oan


def kiem_tra() -> dict:
    s = trang_thai_may()
    if not s.get("token"):
        return {"ok": True, "trang_thai": "chua"}
    j = _goi_may_chu("/tisa-kich-hoat/hub/kiem-tra", {"token": s["token"], "may_id": may_id(), "phien_ban": phien_ban()})
    s = trang_thai_may()
    s["kiem_tra_luc"] = time.time()
    if j.get("trang_thai") == "khoa":
        s.update(khoa=True, ly_do=str(j.get("ly_do") or ""))
    elif j.get("trang_thai") == "ok":
        s.update(khoa=False, ly_do="")
    _ghi(TEP_MAY, s)   # mất kết nối / không rõ: giữ nguyên, không bao giờ khoá oan
    return j


def _lay_github() -> None:
    try:
        import httpx
        r = httpx.get(URL_GITHUB, headers={"user-agent": UA}, timeout=15)
        if r.status_code == 200:
            j = r.json()
            if isinstance(j, dict):
                cache = _doc(TEP_DS_CACHE, {}) or {}
                cache["github"] = {"bat_v2": bool(j.get("bat_v2")), "may_chu": list(j.get("may_chu") or [])[:6], "zalo": j.get("zalo"),
                                   "khoa_cong": [str(x) for x in (j.get("khoa_cong") or [])][:4], "luc": time.time()}
                _ghi(TEP_DS_CACHE, cache)
    except Exception:  # noqa: BLE001
        pass


def _vong_nen() -> None:
    time.sleep(20)
    lan_gh = lan_kt = lan_gl = 0.0
    while True:
        try:
            now = time.time()
            if la_may_chu():
                _dong_bo_mot_lan()
            else:
                if now - lan_gh > 6 * 3600:
                    lan_gh = now
                    _lay_github()
                s = trang_thai_may()
                if (s.get("cho_gui") or s.get("ma_ky")) and not s.get("token") and now - lan_gl > 600:
                    lan_gl = now
                    if s.get("ma_ky"):
                        _bao_ma_ky()
                    else:
                        _gui_lai()
                # Hỏi máy chủ mỗi 10 phút và ngay khi khởi động: Admin khoá/mở có hiệu lực nhanh.
                # Mất kết nối thì kiem_tra() giữ nguyên trạng thái, không khoá oan.
                if s.get("token") and now - lan_kt > 600:
                    lan_kt = now
                    kiem_tra()
        except Exception:  # noqa: BLE001
            pass
        time.sleep(60)


# ------------------------------------------------------------------ cộng sự đọc danh sách
HE_THONG_AI = """Bạn là cộng sự nhập danh sách học viên của Học Viện TISA. Admin dán tin nhắn, bảng, danh sách lộn xộn.
Hãy trích ra TẤT CẢ học viên. Chỉ trả về JSON thuần, không giải thích, dạng:
{"hoc_vien":[{"ten":"Họ và tên có dấu","sdt":"0xxxxxxxxx","email":"","khoa":"Tên khoá học","hoc_phi":0,"nguon":"người giới thiệu/tiếp thị liên kết nếu có, không có thì để trống","nghe":"ngành nghề / công việc nếu có, không có thì để trống"}],"ghi_chu":"câu ngắn nếu có dòng không đọc được"}
Quy tắc: số điện thoại đổi +84 thành 0, bỏ dấu cách. hoc_phi là số tiền đã đóng tính bằng đồng (1,5tr = 1500000), không có thì 0. Không bịa thông tin. Dòng thiếu tên khoá học thì dùng khoá chung admin cho (nếu có)."""


def _doc_tho(text: str, khoa_chung: str) -> list:
    ra = []
    for dong in re.split(r"[\r\n]+", text or ""):
        m = re.search(r"(\+?84|0)[\s.\-]?\d{2,3}[\s.\-]?\d{3}[\s.\-]?\d{3,4}", dong)
        if not m:
            continue
        sdt = chuan_sdt(m.group(0))
        em = re.search(r"[^@\s,;]+@[^@\s,;]+\.[a-z]{2,}", dong, re.I)
        kh = re.search(r"\b(K\s?\d{1,3}[A-Z]?)\b", dong, re.I)
        con = dong.replace(m.group(0), " ")
        if em:
            con = con.replace(em.group(0), " ")
        if kh:
            con = con.replace(kh.group(0), " ")
        ten = " ".join(re.sub(r"^[\s\d.)\-–:|,;]+", "", re.sub(r"[|,;\t]+", " ", con)).split()).strip(" -–:")
        ra.append({"ten": ten.title() if ten.islower() else ten, "sdt": sdt, "email": em.group(0) if em else "",
                   "khoa": (kh.group(1).upper().replace(" ", "") if kh else khoa_chung)})
    return ra


# ---- đọc tệp đính kèm cho cộng sự: ảnh (bộ não nhìn ảnh), Excel, CSV, Word, PDF, văn bản
DUOI_ANH = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".heic", ".bmp")


def _giai_ma_chu(b: bytes) -> str:
    for enc in ("utf-8-sig", "utf-16", "cp1258", "latin-1"):
        try:
            t = b.decode(enc)
            if enc != "utf-16" or "\x00" not in t:
                return t
        except UnicodeDecodeError:
            continue
    return ""


def _doc_xlsx(b: bytes) -> str:
    import io
    import zipfile
    import xml.etree.ElementTree as ET
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    z = zipfile.ZipFile(io.BytesIO(b))
    chung = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).iter(ns + "si"):
            chung.append("".join(t.text or "" for t in si.iter(ns + "t")))
    ra = []
    for ten in sorted(n for n in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml$", n)):
        for row in ET.fromstring(z.read(ten)).iter(ns + "row"):
            o = []
            for c in row.iter(ns + "c"):
                v = c.find(ns + "v")
                if c.get("t") == "s" and v is not None:
                    o.append(chung[int(v.text)] if int(v.text) < len(chung) else "")
                elif c.get("t") == "inlineStr":
                    o.append("".join(t.text or "" for t in c.iter(ns + "t")))
                else:
                    o.append(v.text if v is not None and v.text else "")
            if any(x.strip() for x in o):
                ra.append(" | ".join(o))
        ra.append("")
    return "\n".join(ra)


def _doc_docx(b: bytes) -> str:
    import io
    import zipfile
    x = zipfile.ZipFile(io.BytesIO(b)).read("word/document.xml").decode("utf-8", "ignore")
    x = re.sub(r"</w:p>|</w:tr>", "\n", x)
    x = re.sub(r"</w:tc>", " | ", x)
    return re.sub(r"<[^>]+>", "", x)


def _doc_pdf(b: bytes) -> str:
    import io
    from pypdf import PdfReader
    return "\n".join((pg.extract_text() or "") for pg in PdfReader(io.BytesIO(b)).pages[:30])


def doc_tep(ten: str, b: bytes) -> str:
    d = Path(ten.lower()).suffix
    if d in (".xlsx", ".xlsm"):
        return _doc_xlsx(b)
    if d == ".docx":
        return _doc_docx(b)
    if d == ".pdf":
        return _doc_pdf(b)
    if d in (".xls", ".doc"):
        raise ValueError("tệp %s đời cũ, anh lưu lại thành .xlsx/.docx hoặc chụp ảnh gửi em" % d)
    return _giai_ma_chu(b)


async def doc_dinh_kem(tep: list) -> tuple:
    """Trả (chữ đọc được, danh sách lỗi). Ảnh đưa bộ não nhìn ảnh chép lại, tệp khác đọc thẳng trên máy."""
    import asyncio
    import base64
    chu, loi, anh = [], [], []
    tam = THU_MUC / "tam"
    tam.mkdir(parents=True, exist_ok=True)
    try:
        for t in (tep or [])[:12]:
            ten = re.sub(r"[^\w .\-]", "_", str(t.get("ten") or "tep"))[:80]
            try:
                raw = str(t.get("data") or "")
                b = base64.b64decode(raw.split(",", 1)[1] if raw.startswith("data:") else raw)
            except Exception:  # noqa: BLE001
                loi.append(ten + ": không đọc được dữ liệu")
                continue
            if len(b) > 15_000_000:
                loi.append(ten + ": tệp quá lớn (tối đa 15MB)")
                continue
            if Path(ten.lower()).suffix in DUOI_ANH or str(t.get("data") or "").startswith("data:image/"):
                p = tam / (uuid.uuid4().hex + (Path(ten).suffix.lower() or ".jpg"))
                p.write_bytes(b)
                anh.append(p)
                continue
            try:
                noi = await asyncio.to_thread(doc_tep, ten, b)
                chu.append("--- Tệp %s ---\n%s" % (ten, noi[:30000]))
            except Exception as e:  # noqa: BLE001
                loi.append("%s: %s" % (ten, str(e)[:120] or type(e).__name__))
        if anh:
            xem = D.get("xem_anh")
            if not xem:
                loi.append("Chưa có bộ não nhìn được ảnh")
            else:
                kq = await xem([str(p) for p in anh], "Đây là ảnh chụp danh sách học viên (bảng, tin nhắn, sổ tay, hoá đơn chuyển khoản). "
                               "Chép lại NGUYÊN VĂN mọi dòng có tên người, số điện thoại, email, khoá học, số tiền, người giới thiệu. "
                               "Mỗi học viên một dòng, giữ đúng dấu tiếng Việt và đủ chữ số điện thoại. Không bình luận.")
                if kq.get("text"):
                    chu.append("--- Chữ trong ảnh ---\n" + kq["text"])
                else:
                    loi.append("Không đọc được ảnh: " + "; ".join(kq.get("errors") or [])[:200])
    finally:
        for p in anh:
            try:
                p.unlink()
            except OSError:
                pass
    return "\n\n".join(chu), loi


async def cong_su_doc(text: str, khoa_chung: str = "", nguon_chung: str = "", tep: Optional[list] = None) -> dict:
    loi_tep = []
    if tep:
        them, loi_tep = await doc_dinh_kem(tep)
        text = (str(text or "") + "\n\n" + them).strip()
    text = str(text or "")[:40000]
    ask = D.get("ask")
    ds, ghi, ai = [], "", False
    if ask:
        try:
            out = await ask(HE_THONG_AI, ("Khoá học chung: %s\n" % khoa_chung if khoa_chung else "")
                            + ("Nguồn khách chung: %s\n" % nguon_chung if nguon_chung else "") + "\n" + text)
            m = re.search(r"\{.*\}", out or "", re.S)
            j = json.loads(m.group(0)) if m else {}
            ds = [x for x in (j.get("hoc_vien") or []) if isinstance(x, dict)]
            ghi = str(j.get("ghi_chu") or "")
            ai = True
        except Exception:  # noqa: BLE001
            ds = []
    if not ds:
        ds = _doc_tho(text, khoa_chung)
        ai = False
    sach = []
    for x in ds:
        sach.append({"ten": str(x.get("ten") or "").strip()[:80], "sdt": chuan_sdt(x.get("sdt")),
                     "email": str(x.get("email") or "").strip()[:120], "khoa": str(x.get("khoa") or khoa_chung or "").strip()[:60],
                     "nguon": str(x.get("nguon") or nguon_chung or "").strip()[:80], "nghe": str(x.get("nghe") or "").strip()[:80], "hoc_phi": _so_tien(x.get("hoc_phi") or 0)})
    for x in sach:
        x["hop_le"] = bool(x["ten"]) and sdt_hop_le(x["sdt"])
    if loi_tep:
        ghi = (ghi + " " if ghi else "") + "Tệp chưa đọc được: " + "; ".join(loi_tep)
    return {"ok": True, "hoc_vien": sach, "ghi_chu": ghi, "ai": ai}


# ------------------------------------------------------------------ cổng chặn (ASGI)
_CHO_QUA = ("/tisa-kich-hoat/", "/tisa-tai-khoan/", "/auth/", "/update", "/version", "/health", "/static/", "/brand-", "/favicon.ico",
            "/pet-icon", "/robots.txt", "/tls-check")
# Đường máy gọi máy / khách bên ngoài gọi vào. Máy chỉ CHƯA ĐIỀN thông tin (không bị khoá) thì vẫn cho chạy, để tự trả
# lời Messenger, đồng bộ Nhiều máy, form web của học viên không đứt và Meta không tự tắt webhook. Bị khoá thì chặn hết.
_CHO_QUA_NEN = ("/hooks/", "/tisa-nhieu-may/nhan/", "/tisa-web/thu/", "/tisa-web/trang/", "/tisa-web/crm-form/", "/s/",
                "/tisa-coach/")


class CongKichHoat:
    """Máy chưa kích hoạt: mọi trang chuyển về /tisa-kich-hoat/, API trả 403, WebSocket đóng. Chưa đăng nhập thì
    để _auth_guard xử lý như cũ (màn đăng nhập). Đặt ngoài cùng."""

    def __init__(self, app):
        self.app = app
        self._cache = (0.0, True)

    def _ok(self) -> bool:
        t, v = self._cache
        if time.time() - t < 3 and t > _DOI_MAY[0]:
            return v
        try:
            v = da_kich_hoat()
        except Exception:  # noqa: BLE001
            v = True
        self._cache = (time.time(), v)
        return v

    async def __call__(self, scope, receive, send):
        if scope.get("type") not in ("http", "websocket") or self._ok():
            return await self.app(scope, receive, send)
        path = scope.get("path") or ""
        if path.startswith(_CHO_QUA) or path == "/auth":
            return await self.app(scope, receive, send)
        if path.startswith(_CHO_QUA_NEN):
            try:
                bi_khoa = bool(trang_thai_may().get("khoa"))
            except Exception:  # noqa: BLE001
                bi_khoa = False
            if not bi_khoa:
                return await self.app(scope, receive, send)
        if scope["type"] == "websocket":
            await send({"type": "websocket.close", "code": 4403})
            return
        # Chưa đăng nhập (khi có cổng đăng nhập): để màn đăng nhập hiện bình thường.
        try:
            from starlette.requests import Request
            req = Request(scope)
            dang_nhap = D.get("dang_nhap")
            if dang_nhap and not dang_nhap(req):
                return await self.app(scope, receive, send)
            accept = req.headers.get("accept", "")
        except Exception:  # noqa: BLE001
            accept = ""
        if scope.get("method") == "GET" and (path == "/" or "text/html" in accept):
            from starlette.responses import RedirectResponse
            from urllib.parse import quote
            tiep = path if (path.startswith("/") and not path.startswith("//") and not path.startswith("/tisa-kich-hoat")) else "/"
            return await RedirectResponse("/tisa-kich-hoat/" + ("?tiep=" + quote(tiep, safe="/") if tiep != "/" else ""),
                                          status_code=302)(scope, receive, send)
        from starlette.responses import JSONResponse
        return await JSONResponse({"error": "TISA BOT cần nhập thông tin để tiếp tục sử dụng.", "kich_hoat": True},
                                  status_code=403)(scope, receive, send)


def _co_tai_khoan() -> bool:
    """Có hiện đăng nhập tài khoản tisaagent.com trên máy này không (nút ở màn kích hoạt, mục Tài khoản TISA trên menu).
    Chủ chốt 21/12/2026: tài khoản chỉ dành cho học viên mới. Máy chủ của Học Viện và máy đã mở theo cách cũ không thấy gì đổi."""
    try:
        import tisa_tai_khoan
        if not tisa_tai_khoan.cau_hinh()["bat"] or la_may_chu():
            return False
        return tisa_tai_khoan.da_noi() or not mo_cach_cu()
    except Exception:  # noqa: BLE001
        return False


# ------------------------------------------------------------------ gắn vào app
_thu: dict = {}


def _han_che(ip: str, so: int = 20, giay: int = 900) -> bool:
    now = time.time()
    ds = [t for t in _thu.get(ip, []) if now - t < giay]
    if len(ds) >= so:
        _thu[ip] = ds
        return True
    ds.append(now)
    _thu[ip] = ds
    return False


def _ban_thu() -> dict:
    try:
        import tisa_ban_thu as bt
        return {"ban_thu": bt.la_ban_thu(), "ban_thu_mo": bt.ho_tro() and not bt.la_ban_thu()}
    except Exception:  # noqa: BLE001
        return {}


def gan(app, **deps) -> None:
    D.update(deps)
    import asyncio
    from fastapi.responses import HTMLResponse, JSONResponse
    trang = ROOT / "dashboard" / "tisa-kich-hoat.html"
    chu = deps.get("chu") or (lambda r: True)

    def loi(e, ma=400):
        return JSONResponse({"ok": False, "error": str(e)}, status_code=ma)

    async def doc(request):
        try:
            b = await request.json()
            return b if isinstance(b, dict) else {}
        except Exception:  # noqa: BLE001
            return {}

    def ip_cua(request):
        return request.headers.get("cf-connecting-ip") or (request.client.host if request.client else "?")

    async def chay(fn, *a):
        return await asyncio.to_thread(fn, *a)

    @app.get("/tisa-kich-hoat/")
    async def _trang():
        try:
            return HTMLResponse(trang.read_text(encoding="utf-8"), headers={"cache-control": "no-cache"})
        except OSError:
            return HTMLResponse("Thiếu trang", status_code=500)

    # ---- máy này
    @app.get("/tisa-kich-hoat/api/trang-thai")
    async def _tt(request: Request):
        if not chu(request):
            return loi("Cần đăng nhập.", 401)
        s = trang_thai_may()
        ch = cau_hinh()
        out = {"ok": True, "may_chu": la_may_chu(), "da_kich_hoat": da_kich_hoat(), "bat": ch["bat"], "zalo": ch["zalo"],
               "phien_ban": phien_ban(), "ten_may": ten_may(), "tai_khoan": _co_tai_khoan(), "may_cu": may_da_dung(), **_ban_thu(),
               "thu": bool(os.getenv("TISA_KICH_HOAT_MAY_CHU")),   # đang trỏ sang máy chủ cấp mã để thử
               "may": {"ten": s.get("ten"), "kich_hoat_luc": s.get("kich_hoat_luc"), "khoa": bool(s.get("khoa")) or _tai_khoan() is False,
                       "ly_do": s.get("ly_do") or _ly_do_tai_khoan(), "cho_duyet": s.get("cho_duyet"), "co_token": bool(s.get("token")),
                       "dung_may": s.get("may_id") == may_id() if s.get("token") else None}}
        if la_may_chu():
            d = mc()
            out["mc"] = {"dia_chi": d.get("dia_chi") or [], "ban": d.get("ban") or [], "lan_dong_bo": d.get("lan_dong_bo") or {},
                         "zalo": d.get("zalo") or ZALO_MAC_DINH, "cho_tu_dung": bool(d.get("cho_tu_dung", True)),
                         "khop_sdt": bool(d.get("khop_sdt", True))}
        return JSONResponse(out)

    @app.post("/tisa-kich-hoat/api/dang-ky")
    async def _dk(request: Request):
        if not chu(request):
            return loi("Cần đăng nhập.", 401)
        if la_may_chu():
            return loi("Máy này là máy chủ cấp mã, không cần đăng ký.")
        return JSONResponse(await chay(dang_ky, await doc(request)))

    @app.post("/tisa-kich-hoat/api/nhap-ma")
    async def _nm(request: Request):
        if not chu(request):
            return loi("Cần đăng nhập.", 401)
        return JSONResponse(await chay(nhap_ma, await doc(request)))

    @app.post("/tisa-kich-hoat/api/kiem-tra")
    async def _kt(request: Request):
        if not chu(request):
            return loi("Cần đăng nhập.", 401)
        j = await chay(kiem_tra)
        return JSONResponse({"ok": True, "ket_qua": j, "da_kich_hoat": da_kich_hoat()})

    # ---- máy chủ: quản lý
    def quan_tri(request) -> Optional[JSONResponse]:
        if not chu(request) or request.scope.get("tisa_nv"):
            return loi("Chỉ chủ máy mới quản lý được.", 403)
        if not la_may_chu():
            return loi("Máy này không phải máy chủ cấp mã.", 404)
        return None

    @app.get("/tisa-kich-hoat/api/ds")
    async def _ds(request: Request):
        e = quan_tri(request)
        return e or JSONResponse({"ok": True, "hoc_vien": await chay(ds_hv), "nhan": TT_NHAN})

    @app.post("/tisa-kich-hoat/api/them")
    async def _them(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        return JSONResponse(await chay(them_hoc_vien, [x for x in (b.get("hoc_vien") or []) if isinstance(x, dict)][:2000]))

    @app.post("/tisa-kich-hoat/api/sua")
    async def _sua(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        return JSONResponse(await chay(sua_hv, str(b.get("id") or ""), b))

    @app.post("/tisa-kich-hoat/api/cap-ma")
    async def _cm(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        return JSONResponse(await chay(cap_ma, str(b.get("id") or ""), "doi_may" if b.get("doi_may") else "kich_hoat"))

    @app.post("/tisa-kich-hoat/api/khoa")
    async def _kh(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        return JSONResponse(await chay(dat_khoa, str(b.get("id") or ""), bool(b.get("khoa"))))

    @app.post("/tisa-kich-hoat/api/hang-loat")
    async def _hl(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        return JSONResponse(await chay(hang_loat, list(b.get("ids") or []), str(b.get("viec") or ""), str(b.get("gia_tri") or "")[:80]))

    @app.post("/tisa-kich-hoat/api/xoa")
    async def _xoa(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        return JSONResponse(await chay(xoa_hv, str(b.get("id") or "")))

    @app.post("/tisa-kich-hoat/api/cong-su")
    async def _cs(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        tep = [x for x in (b.get("tep") or []) if isinstance(x, dict)]
        return JSONResponse(await cong_su_doc(str(b.get("text") or ""), str(b.get("khoa_chung") or ""), str(b.get("nguon_chung") or ""), tep))

    # ---- đơn bán hàng, nhân viên bán hàng, doanh thu (chỉ chủ)
    @app.get("/tisa-kich-hoat/api/don")
    async def _don(request: Request):
        e = quan_tri(request)
        return e or JSONResponse({"ok": True, "don": await chay(ds_don), "nvb": await chay(ds_nvb), "thu": await chay(ds_thu)})

    @app.get("/tisa-kich-hoat/api/don/anh")
    async def _don_anh(request: Request, id: str = ""):
        e = quan_tri(request)
        return e or JSONResponse({"ok": True, "anh": await chay(anh_don, id)})

    @app.post("/tisa-kich-hoat/api/don/xu-ly")
    async def _don_xl(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        did = str(b.get("id") or "")
        if b.get("viec") == "nhan":
            return JSONResponse(await chay(xac_nhan_don, did))
        if b.get("viec") == "tra_lai":
            return JSONResponse(await chay(tra_lai_don, did, str(b.get("ly_do") or "")))
        return loi("Việc không hợp lệ.")

    @app.post("/tisa-kich-hoat/api/nvb")
    async def _nvb(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        v = b.get("viec")
        if v == "them":
            return JSONResponse(await chay(them_nvb, b.get("ten"), b.get("sdt")))
        if v == "link_moi":
            return JSONResponse(await chay(link_moi_nvb, str(b.get("id") or "")))
        if v in ("khoa", "mo"):
            return JSONResponse(await chay(dat_nvb, str(b.get("id") or ""), v == "khoa"))
        if v == "xoa":
            return JSONResponse(await chay(lambda: dat_nvb(str(b.get("id") or ""), xoa=True)))
        return loi("Việc không hợp lệ.")

    # ---- trang của nhân viên bán hàng (vào bằng link riêng, không cần tài khoản TISA BOT)
    trang_ban = ROOT / "dashboard" / "tisa-ban-hang.html"

    @app.get("/tisa-kich-hoat/ban/")
    async def _ban_trang():
        try:
            return HTMLResponse(trang_ban.read_text(encoding="utf-8"), headers={"cache-control": "no-cache", "x-robots-tag": "noindex"})
        except OSError:
            return HTMLResponse("Thiếu trang", status_code=500)

    def nv_cua(request) -> Optional[dict]:
        if not la_may_chu():
            return None
        if _han_che("ban|" + ip_cua(request), 300):
            return None
        return nvb_tu_token(request.headers.get("x-tisa-ban", ""))

    @app.get("/tisa-kich-hoat/ban/api/toi")
    async def _ban_toi(request: Request):
        nv = await chay(nv_cua, request)
        if not nv:
            return loi("Link không còn dùng được. Nhờ Admin gửi link mới.", 403)
        khoa = sorted({h.get("khoa") for h in await chay(ds_hv) if h.get("khoa")})
        return JSONResponse({"ok": True, "ten": nv["ten"], "don": await chay(ds_don, nv["id"]), "khoa_hoc": khoa})

    @app.post("/tisa-kich-hoat/ban/api/don")
    async def _ban_don(request: Request):
        nv = await chay(nv_cua, request)
        if not nv:
            return loi("Link không còn dùng được. Nhờ Admin gửi link mới.", 403)
        return JSONResponse(await chay(tao_don, nv, await doc(request)))

    @app.post("/tisa-kich-hoat/ban/api/huy")
    async def _ban_huy(request: Request):
        nv = await chay(nv_cua, request)
        if not nv:
            return loi("Link không còn dùng được.", 403)
        b = await doc(request)
        return JSONResponse(await chay(lambda: tra_lai_don(str(b.get("id") or ""), "Nhân viên huỷ", huy=True, nv_id=nv["id"])))

    @app.post("/tisa-kich-hoat/api/cai-dat")
    async def _cd(request: Request):
        e = quan_tri(request)
        if e:
            return e
        b = await doc(request)
        d = mc()
        if "dia_chi" in b:
            d["dia_chi"] = [x.strip().rstrip("/") for x in (b.get("dia_chi") or []) if str(x).strip().startswith("http")][:4]
        if "ban" in b:
            d["ban"] = [x.strip().rstrip("/") for x in (b.get("ban") or []) if str(x).strip().startswith("http")][:3]
        if b.get("zalo"):
            d["zalo"] = re.sub(r"[^\d+]", "", str(b["zalo"]))[:15]
        if "cho_tu_dung" in b:
            d["cho_tu_dung"] = bool(b.get("cho_tu_dung"))
        if "khop_sdt" in b:
            d["khop_sdt"] = bool(b.get("khop_sdt"))
        _ghi(TEP_MAY_CHU, d)
        return JSONResponse({"ok": True})

    @app.post("/tisa-kich-hoat/api/ma-ghep")
    async def _mg(request: Request):
        e = quan_tri(request)
        if e:
            return e
        d = mc()
        ma = tao_ma().replace("TS-", "GHEP-")
        d["ma_ghep"] = {"hash": _bam(ma), "het": time.time() + 900}
        _ghi(TEP_MAY_CHU, d)
        return JSONResponse({"ok": True, "ma": ma, "het_sau_phut": 15})

    @app.post("/tisa-kich-hoat/api/ghep")
    async def _ghep(request: Request):
        """Máy này xin làm máy chủ dự phòng của một máy chủ đang chạy (cần mã ghép do máy chủ kia tạo)."""
        if not chu(request) or request.scope.get("tisa_nv"):
            return loi("Chỉ chủ máy.", 403)
        b = await doc(request)
        url = str(b.get("url") or "").strip().rstrip("/")
        cua_toi = str(b.get("dia_chi_may_nay") or "").strip().rstrip("/")
        if not url.startswith("http"):
            return loi("Nhập địa chỉ máy chủ đang chạy (https://...).")

        def _lam():
            import httpx
            r = httpx.post(url + "/tisa-kich-hoat/hub/ghep", json={"ma": str(b.get("ma") or "").strip().upper(), "url": cua_toi},
                           headers={"user-agent": UA}, timeout=20)
            return r.json()
        try:
            j = await chay(_lam)
        except Exception as ex:  # noqa: BLE001
            return loi("Không kết nối được máy chủ kia (%s)." % type(ex).__name__, 502)
        if not j.get("ok"):
            return loi(j.get("error") or "Ghép không được.")
        dc = [x for x in [cua_toi] if x.startswith("http")]
        await chay(lambda: lam_may_chu(dia_chi=dc + list(j.get("dia_chi") or []), khoa_dong_bo=j["khoa_dong_bo"], ban=[url]))
        await chay(_dong_bo_mot_lan)
        return JSONResponse({"ok": True})

    # ---- máy chủ: đường công khai cho máy học viên (tự giới hạn số lần thử)
    @app.post("/tisa-kich-hoat/hub/dang-ky")
    async def _h_dk(request: Request):
        if not la_may_chu():
            return loi("Không phải máy chủ cấp mã.", 404)
        if _han_che(ip_cua(request), 30):
            return loi("Thử quá nhiều lần, vui lòng đợi 15 phút.", 429)
        j = await chay(hub_dang_ky, await doc(request))
        j["dia_chi"] = dia_chi_cho_hoc_vien()
        return JSONResponse(j)

    @app.post("/tisa-kich-hoat/hub/nhap-ma")
    async def _h_nm(request: Request):
        if not la_may_chu():
            return loi("Không phải máy chủ cấp mã.", 404)
        if _han_che("ma|" + ip_cua(request), 12):
            return loi("Nhập sai quá nhiều lần, vui lòng đợi 15 phút.", 429)
        j = await chay(hub_nhap_ma, await doc(request))
        j["dia_chi"] = dia_chi_cho_hoc_vien()
        return JSONResponse(j)

    @app.post("/tisa-kich-hoat/hub/kiem-tra")
    async def _h_kt(request: Request):
        if not la_may_chu():
            return loi("Không phải máy chủ cấp mã.", 404)
        if _han_che("kt|" + ip_cua(request), 60):
            return loi("Quá nhiều lần.", 429)
        j = await chay(hub_kiem_tra, await doc(request))
        j["dia_chi"] = dia_chi_cho_hoc_vien()
        return JSONResponse(j)

    @app.post("/tisa-kich-hoat/hub/dong-bo")
    async def _h_db(request: Request):
        if _han_che("db|" + ip_cua(request), 120):
            return loi("Quá nhiều lần.", 429)
        return JSONResponse(await chay(hub_dong_bo, await doc(request)))

    @app.post("/tisa-kich-hoat/hub/ghep")
    async def _h_ghep(request: Request):
        if not la_may_chu():
            return loi("Không phải máy chủ cấp mã.", 404)
        if _han_che("ghep|" + ip_cua(request), 8):
            return loi("Thử quá nhiều lần.", 429)
        b = await doc(request)
        d = mc()
        g = d.get("ma_ghep") or {}
        if not g or float(g.get("het") or 0) < time.time() or not secrets.compare_digest(_bam(str(b.get("ma") or "").upper()), g.get("hash") or ""):
            return loi("Mã ghép sai hoặc đã hết hạn.")
        d.pop("ma_ghep", None)
        if not d.get("khoa_dong_bo"):
            d["khoa_dong_bo"] = secrets.token_urlsafe(32)
        u = str(b.get("url") or "").strip().rstrip("/")
        if u.startswith("http"):
            d["ban"] = sorted(set((d.get("ban") or []) + [u]))
            d["dia_chi_ban"] = sorted(set((d.get("dia_chi_ban") or []) + [u]))
        _ghi(TEP_MAY_CHU, d)
        return JSONResponse({"ok": True, "khoa_dong_bo": d["khoa_dong_bo"], "dia_chi": d.get("dia_chi") or []})

    app.add_middleware(CongKichHoat)
    threading.Thread(target=_vong_nen, name="tisa-kich-hoat", daemon=True).start()


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "lam-may-chu":
        d = lam_may_chu(dia_chi=[x for x in sys.argv[2:] if x.startswith("http")] or None)
        print("Máy này đã là máy chủ cấp mã. Địa chỉ cho học viên:", d.get("dia_chi") or "(chưa đặt)")
    else:
        print(__doc__)
