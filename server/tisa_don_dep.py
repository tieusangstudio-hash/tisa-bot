"""Dọn dẹp tệp an toàn và vòng đời dữ liệu (V4.65, học viên báo 15/12/2026).

Lỗi gốc
=======
Chị học viên bảo Minh dọn 12 tệp ảnh/video làm hỏng (14,5 MB), đã bật "Quyền xóa tệp 10 phút" mà Minh vẫn không xóa
được: lệnh PowerShell bị chặn với "Blocked by Policy". Hai lớp không nối với nhau:
  - Công tắc Quyền xóa (tisa_desktop.cho_xoa_den) chỉ mở khóa thao tác ĐIỀU KHIỂN MÁY (gõ lệnh xóa vào cửa sổ dòng lệnh,
    phím Delete trong Finder/Explorer). Nó không đi tới công cụ chạy lệnh của engine.
  - Lệnh xóa của engine (Bash/PowerShell của Claude Code, Codex) bị chính lớp an toàn của engine chặn; TISA BOT không có
    chữ "Blocked by Policy" nào. Không nên tắt lớp đó.
Thiếu một đường xóa HỢP LỆ, CÓ PHẠM VI, CÓ KIỂM SOÁT. Module này là đường đó, chạy trong tiến trình TISA BOT (công cụ hub
`tisa_don_dep`), nên engine nào cũng dùng được và không phải đi vòng qua lệnh xóa của hệ điều hành.

Nguyên tắc
==========
1. Dọn = đưa vào THÙNG RÁC TISA (khôi phục được), không xóa hẳn. Thùng rác giữ `giu_thung_rac_ngay` ngày (mặc định 14)
   rồi mới xóa hẳn; có nhật ký từng tệp và dung lượng giải phóng thật.
2. Xóa hẳn NGAY (không chờ hết hạn) cần chủ bật Quyền xóa tệp (công tắc cũ, giờ nối vào đây) hoặc chủ bấm trên trang.
3. Vùng bảo vệ không bao giờ tự dọn: tư liệu gốc, hồ sơ/kiến thức, tài liệu thương hiệu, kỹ năng, bộ nhớ, bản sao lưu,
   lưu trữ, sản phẩm đã chốt, dữ liệu huấn luyện/kiểm định/bằng chứng thực nghiệm, thư mục ẩn của hệ thống. Chủ muốn dọn
   tệp trong vùng này thì phải bật Quyền xóa (đúng ý "quyền có thời hạn do người dùng cấp").
4. Tự dọn (theo chính sách chủ duyệt, bật mặc định, tắt được): bản nháp/bản bị thay của một việc đã XONG, tệp tạm và
   cache quá hạn, dữ liệu làm dở quá lâu. Chỉ đụng tệp ảnh, video, âm thanh, tệp tạm; tệp chữ không bao giờ tự dọn.
5. Trước khi dọn: kiểm tệp có đang mở, vừa sửa, hay còn được tệp khác nhắc tới (dự án dựng video, trang web, báo cáo).
"""
from __future__ import annotations

import asyncio
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import unicodedata
import uuid
from contextlib import contextmanager
from pathlib import Path

try:
    import config as _cfg
    STATE_DIR = Path(_cfg.STATE_DIR)
except Exception:  # noqa: BLE001
    STATE_DIR = Path(os.getenv("TISA_STATE_DIR") or Path(__file__).resolve().parent)

ROOT = Path(__file__).resolve().parent.parent
DIR = STATE_DIR / "don-dep"
TEP_CS = DIR / "chinh-sach.json"
TEP_VONG_DOI = DIR / "vong-doi.json"
TEP_NK = DIR / "nhat-ky.jsonl"
RAC = STATE_DIR / "thung-rac-tisa"          # tisa_chuyen_may.BO_THU_MUC bỏ thư mục này khỏi gói sao lưu
TEP_SO_RAC = RAC / "so.json"

MAC_DINH = {
    "tu_don": True,                 # công tắc tổng của việc tự dọn định kỳ
    "don_sau_viec": True,           # việc nền XONG thì đưa bản nháp/bản bị thay vào thùng rác
    "giu_thung_rac_ngay": 14,       # thùng rác giữ bao lâu rồi mới xóa hẳn
    "tam_sau_ngay": 7,              # tệp tạm, thư mục _tam-*, cache trình duyệt tự động
    "lam_tiep_sau_ngay": 30,        # thư mục làm dở (work, frames, chunks, asr) trong 04-ket-qua
    "canh_bao_dia_trong_gb": 15,    # ổ đĩa còn trống dưới mức này thì báo
    "canh_bao_nao_gb": 30,          # một bộ não nặng hơn mức này thì báo
    "vung_don_them": [],            # thư mục ngoài bộ não chủ cho tự dọn (vd thư mục xuất ảnh của Họa)
    "vung_bao_ve_them": [],         # thư mục chủ muốn khóa hẳn
}
VONG_GIAY = 6 * 3600
DANG_DUNG_GIAY = 10 * 60            # tệp vừa sửa trong 10 phút: coi như đang dùng, tự dọn bỏ qua
VONG_DOI_TOI_DA = 20000
NK_TOI_DA = 4000
PHU_THUOC_TEP_TOI_DA = 40000
PHU_THUOC_GIAY = 25.0

_khoa = threading.RLock()
_NAO_DA_THAY: set = set()

DUOI_ANH = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".heic", ".heif", ".bmp", ".tif", ".tiff", ".avif")
DUOI_VIDEO = (".mp4", ".mov", ".mkv", ".avi", ".webm", ".m4v", ".mpg", ".mpeg", ".wmv", ".flv", ".mts")
DUOI_AM = (".wav", ".mp3", ".m4a", ".aac", ".flac", ".ogg", ".aiff", ".opus")
DUOI_TAM = (".tmp", ".temp", ".part", ".crdownload", ".download", ".partial", ".bak~")
DUOI_PHUONG_TIEN = DUOI_ANH + DUOI_VIDEO + DUOI_AM
DUOI_CHU = (".md", ".html", ".htm", ".json", ".txt", ".css", ".js", ".mjs", ".ts", ".tsx", ".jsx", ".srt", ".vtt", ".xml",
            ".fcpxml", ".edl", ".yaml", ".yml", ".csv", ".py", ".ass")

LOAI = {
    "goc": "Tư liệu gốc (bảo toàn)",
    "chinh_thuc": "Sản phẩm đã chốt (lưu chính thức)",
    "trung_gian": "Sản phẩm trung gian (lưu tạm khi đang làm)",
    "bo": "Bản lỗi, không chọn hoặc đã bị thay (dọn được)",
    "nghien_cuu": "Dữ liệu huấn luyện, kiểm định, bằng chứng (lưu riêng)",
    "tam": "Cache, tệp tạm (theo thời hạn)",
    "he_thong": "Tệp hệ thống, kỹ năng, bộ nhớ, sao lưu (bảo toàn)",
    "khac": "Chưa phân loại",
}
BAO_VE = ("goc", "chinh_thuc", "nghien_cuu", "he_thong")


# ---------------------------------------------------------------- tiện ích
def _ascii(s: str) -> str:
    s = str(s or "").replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def _khoa_duong(p) -> str:
    return os.path.normcase(os.path.abspath(os.path.expanduser(str(p))))


def _trong(con: str, cha: str) -> bool:
    cha = cha.rstrip("\\/")
    return con == cha or con.startswith(cha + os.sep)


def _dl(b) -> str:
    b = float(b or 0)
    if b >= 1e9:
        return "%.1f GB" % (b / 1e9)
    if b >= 1e6:
        return "%.1f MB" % (b / 1e6)
    if b >= 1e3:
        return "%d KB" % round(b / 1e3)
    return "%d B" % b


def _kich_thuoc(p: Path) -> int:
    try:
        if p.is_symlink() or p.is_file():
            return p.lstat().st_size
        tong = 0
        for dp, _dn, fn in os.walk(p):
            for f in fn:
                try:
                    tong += os.lstat(os.path.join(dp, f)).st_size
                except OSError:
                    pass
        return tong
    except OSError:
        return 0


def _moi_nhat(p: Path) -> float:
    """Lần sửa gần nhất của tệp, hoặc của tệp mới nhất trong thư mục."""
    try:
        if not p.is_dir():
            return p.stat().st_mtime
        m = 0.0                         # theo tệp bên trong: giờ sửa của chính thư mục đổi cả khi chỉ đổi tên
        n = 0
        for dp, _dn, fn in os.walk(p):
            for f in fn:
                try:
                    m = max(m, os.stat(os.path.join(dp, f)).st_mtime)
                except OSError:
                    pass
                n += 1
                if n > 20000:
                    return m
        return m or p.stat().st_mtime
    except OSError:
        return time.time()


def _doc_json(p: Path, mac_dinh):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return mac_dinh


def _ghi_json(p: Path, d) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_name("%s.%d-%d.tmp" % (p.name, os.getpid(), threading.get_ident()))
    tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, p)


# ---------------------------------------------------------------- chính sách
def chinh_sach() -> dict:
    d = _doc_json(TEP_CS, {})
    out = dict(MAC_DINH)
    for k, v in (d if isinstance(d, dict) else {}).items():
        if k in MAC_DINH:
            out[k] = v
    return out


def dat_chinh_sach(moi: dict) -> dict:
    with _khoa:
        cs = chinh_sach()
        for k, v in (moi or {}).items():
            if k not in MAC_DINH:
                continue
            if isinstance(MAC_DINH[k], bool):
                cs[k] = bool(v) if not isinstance(v, str) else v.strip().lower() in ("1", "true", "bat", "bật", "on", "co", "có")
            elif isinstance(MAC_DINH[k], int):
                try:
                    cs[k] = max(0, min(int(float(v)), 3650))
                except (TypeError, ValueError):
                    continue
            elif isinstance(MAC_DINH[k], list):
                ds = v if isinstance(v, list) else [x for x in re.split(r"[\n;]+", str(v or "")) if x.strip()]
                cs[k] = [str(Path(str(x).strip()).expanduser()) for x in ds if str(x).strip()][:30]
        if cs["giu_thung_rac_ngay"] < 1:
            cs["giu_thung_rac_ngay"] = 1
        _ghi_json(TEP_CS, cs)
    _nk({"hanh_dong": "chinh_sach", "mo_ta": "Đổi chính sách dọn dẹp: " + ", ".join(sorted((moi or {}).keys()))[:200]})
    return cs


def _quyen_xoa_giay() -> int:
    """Công tắc Quyền xóa tệp (Điều khiển của AI → Máy tính) còn bao nhiêu giây."""
    try:
        import tisa_desktop
        return int(tisa_desktop.cho_xoa_con())
    except Exception:  # noqa: BLE001
        return 0


# ---------------------------------------------------------------- nhật ký
def _nk(d: dict) -> None:
    d = dict(d)
    d.setdefault("t", time.time())
    try:
        DIR.mkdir(parents=True, exist_ok=True)
        with open(TEP_NK, "a", encoding="utf-8") as fh:
            fh.write(json.dumps(d, ensure_ascii=False) + "\n")
        if TEP_NK.stat().st_size > 3_000_000:
            dong = TEP_NK.read_text(encoding="utf-8").splitlines()[-NK_TOI_DA:]
            TEP_NK.write_text("\n".join(dong) + "\n", encoding="utf-8")
    except OSError:
        pass


def nhat_ky(gioi_han: int = 50) -> list:
    try:
        dong = TEP_NK.read_text(encoding="utf-8").splitlines()
    except OSError:
        return []
    out = []
    for x in dong[-max(1, min(int(gioi_han or 50), 500)):]:
        try:
            out.append(json.loads(x))
        except ValueError:
            continue
    return out


def da_giai_phong(ngay: int = 30) -> int:
    """Dung lượng ổ đĩa đã thật sự trả lại (xóa hẳn) trong `ngay` ngày gần đây."""
    moc = time.time() - ngay * 86400
    return sum(int(x.get("kich_thuoc") or 0) for x in nhat_ky(NK_TOI_DA)
               if x.get("hanh_dong") in ("xoa_han", "het_han") and float(x.get("t") or 0) >= moc)


# ---------------------------------------------------------------- bộ não và vùng
_GOC_HE = ("/system", "/usr", "/bin", "/sbin", "/etc", "/library", "/applications", "/private/etc", "/private/var/db",
           "/opt", "c:\\windows", "c:\\program files", "c:\\program files (x86)", "c:\\programdata")


def _brains_dir() -> Path:
    try:
        import default_brain
        return Path(default_brain.brains_dir_from_env())
    except Exception:  # noqa: BLE001
        return Path(os.getenv("BRAINS_DIR") or str(ROOT / "brains"))


def _goc_qua_rong(k: str) -> bool:
    """Thư mục quá rộng để làm bộ não (thư mục nhà, Desktop, gốc ổ đĩa, thư mục hệ thống)."""
    nha = _khoa_duong(Path.home())
    if k == nha or _trong(nha, k) or os.path.dirname(k) == nha:
        return True
    if len([x for x in re.split(r"[\\/]+", k) if x]) <= 2:
        return True
    return any(k.lower() == g or k.lower().startswith(g + os.sep) for g in _GOC_HE)


def ghi_nho_nao(vault_root) -> None:
    if vault_root and os.path.isdir(str(vault_root)):
        k = _khoa_duong(vault_root)
        if not _goc_qua_rong(k):
            _NAO_DA_THAY.add(k)


def cac_nao() -> list:
    out = set(_NAO_DA_THAY)
    bd = _brains_dir()
    try:
        for c in bd.iterdir():
            if c.is_dir() and not c.name.startswith((".", "_")):
                out.add(_khoa_duong(c))
    except OSError:
        pass
    return sorted(out)


def _nao_mac_dinh() -> str:
    try:
        import default_brain
        p = default_brain.path(_brains_dir())
        if p.is_dir():
            return str(p)
    except Exception:  # noqa: BLE001
        pass
    ds = cac_nao()
    return ds[0] if ds else ""


def nao_cua(p) -> str:
    k = _khoa_duong(p)
    for n in sorted(cac_nao(), key=len, reverse=True):
        if _trong(k, n):
            return n
    return ""


_HE_THONG_TEN = {"memory", "skills", "skill", "agents", "agent", "backup", "backups", "sao-luu", "luu-tru", "99-luu-tru",
                 "archive", "archives", "wiki", "mcp", "plugins", "templates", "06-mau", "mau", "00-dashboard",
                 "01-daily-log", "02-weekly-log", "03-monthly-log", "04-future-log", "node-modules", "venv", "git",
                 "xung-dot", "ban-giao", "nhan-them"}
_GOC_RE = re.compile(r"(^|-)(goc|original|originals|raw|nguon|brand|brandkit|thuong-hieu|nhan-dien|logo|logos|tu-lieu|"
                     r"tai-lieu-tho|ho-so|kien-thuc|attachments?|uploads?|anh-khach|tep-khach)(-|$)")
_NC_RE = re.compile(r"(^|-)(huan-luyen|training|train|dataset|datasets|du-lieu-hoc|kiem-dinh|validation|thuc-nghiem|"
                    r"experiment|experiments|bang-chung|evidence|nghien-cuu|research|benchmark|eval|evals)(-|$)")
_CHOT_RE = re.compile(r"(^|-)(final|chot|ban-chot|da-chot|thanh-pham|ban-cuoi|xuat-ban|published|da-dang)(-|$)")
_NHAP_RE = re.compile(r"(^|-)(v\d{1,3}|draft|drafts|test|tmp|temp|old|reject|rejected|copy|preview)$")
# Chữ Việt so CÓ DẤU: bỏ dấu thì "nhập" (đăng nhập, nhập số liệu) trùng "nháp", "bàn cũ" trùng "bản cũ".
_NHAP_VN_RE = re.compile(r"(^|[^\w])(bản nháp|nháp|bản thử|bản cũ|bản lỗi|bị lỗi|bản bỏ|không dùng|bản sao|xem trước)([^\w]|$)")
# Ảnh do AI tạo nằm chung thư mục attachments với ảnh chủ gửi: theo tên/thư mục con thì biết là của AI, không phải tư liệu gốc.
_ANH_AI_RE = re.compile(r"^(tisa-img|codex-|qc-|anh-ai|ai-img|gen-)", re.I)
_ANH_AI_THU_MUC = {"tool-images", "video-reader", "tmp"}
_TAM_THU_MUC = {"tmp", "temp", "cache", ".cache", "caches", "_tam"}
_LAM_TIEP = {"work", "frames", "chunks", "asr", "renders-tam", "_work"}


def _cam(k: str) -> str:
    """Lý do KHÔNG BAO GIỜ được đụng (kể cả chủ đã bật Quyền xóa), "" nếu không cấm."""
    nha = _khoa_duong(Path.home())
    if k in (nha, _khoa_duong(nha + os.sep + "..")):
        return "thư mục nhà của máy"
    if os.path.dirname(k) == nha:
        return "thư mục cấp một của máy (Desktop, Documents, Downloads...)"
    if any(k.lower() == g or k.lower().startswith(g + os.sep) for g in _GOC_HE) and not nao_cua(k):
        return "thư mục hệ thống"
    if len([x for x in re.split(r"[\\/]+", k) if x]) <= 2:
        return "thư mục quá gần gốc ổ đĩa"
    for n in cac_nao():
        if k == n or _trong(n, k):
            return "chính thư mục bộ não"
    for cam in (_khoa_duong(STATE_DIR), _khoa_duong(ROOT), _khoa_duong(RAC), _khoa_duong(_brains_dir())):
        if k == cam or _trong(cam, k):
            return "thư mục của TISA BOT"
    if _trong(k, _khoa_duong(RAC)) or _trong(k, _khoa_duong(DIR)):
        return "thùng rác hoặc sổ dọn dẹp của TISA BOT"
    if _trong(k, _khoa_duong(ROOT)) and not nao_cua(k):
        return "mã chương trình TISA BOT"
    return ""


def _vong_doi() -> dict:
    d = _doc_json(TEP_VONG_DOI, {})
    return d if isinstance(d, dict) else {}


def phan_loai(p, vd: dict | None = None, de_duyet: bool = False) -> dict:
    """{loai, bao_ve, ly_do} của một tệp/thư mục. Đánh dấu tay (vòng đời) thắng luật theo tên."""
    k = _khoa_duong(p)
    vd = _vong_doi() if vd is None else vd
    # đánh dấu của chính tệp hoặc thư mục cha gần nhất
    cha = k
    while True:
        m = vd.get(cha)
        if m and m.get("loai") in LOAI:
            lo = m["loai"]
            if lo in BAO_VE or cha == k:
                return {"loai": lo, "bao_ve": lo in BAO_VE, "ly_do": "đã đánh dấu: " + LOAI[lo]}
        moi = os.path.dirname(cha)
        if moi == cha:
            break
        cha = moi
    cs = chinh_sach()
    for v in cs.get("vung_bao_ve_them") or []:
        if _trong(k, _khoa_duong(v)):
            return {"loai": "goc", "bao_ve": True, "ly_do": "nằm trong vùng chủ khóa"}
    nao = nao_cua(k)
    if nao:
        rel = [x for x in re.split(r"[\\/]+", k[len(nao):]) if x]
    else:
        rel = [x for x in re.split(r"[\\/]+", k) if x][-4:]
    ten = rel[-1] if rel else os.path.basename(k)
    thu_muc = rel[:-1]
    goc_ten = _ascii(os.path.splitext(ten)[0])
    duoi = os.path.splitext(ten)[1].lower()
    for x in thu_muc:
        if x.startswith(".") and x.lower() not in (".playwright-mcp", ".cache"):
            return {"loai": "he_thong", "bao_ve": True, "ly_do": "thư mục ẩn của hệ thống (%s)" % x}
    if de_duyet and re.fullmatch(r"(\d+-)?attachments?", _ascii(ten)):
        # thư mục attachments chứa lẫn ảnh chủ gửi và ảnh AI tạo: đi vào trong, xét từng tệp
        return {"loai": "khac", "bao_ve": False, "ly_do": ""}
    tm_a = [_ascii(x) for x in thu_muc]
    if any(re.fullmatch(r"(\d+-)?attachments?", x) for x in tm_a):
        i = max(j for j, x in enumerate(tm_a) if re.fullmatch(r"(\d+-)?attachments?", x))
        con = tm_a[i + 1:]
        if (_ANH_AI_RE.match(ten) and not con) or (con and con[0] in _ANH_AI_THU_MUC) or (not con and _ascii(ten) in _ANH_AI_THU_MUC):
            return {"loai": "trung_gian", "bao_ve": False, "ly_do": "ảnh/tệp do AI tạo trong attachments (không phải tư liệu gốc)"}
    for x in thu_muc:
        a = _ascii(x)
        if a in _HE_THONG_TEN or x.lower() in ("_backup", "_xung-dot", ".git"):
            return {"loai": "he_thong", "bao_ve": True, "ly_do": "kỹ năng, bộ nhớ, sao lưu hoặc nhật ký (%s)" % x}
        if _NC_RE.search(a):
            return {"loai": "nghien_cuu", "bao_ve": True, "ly_do": "dữ liệu huấn luyện, kiểm định hoặc bằng chứng (%s)" % x}
        if _GOC_RE.search(a):
            return {"loai": "goc", "bao_ve": True, "ly_do": "tư liệu gốc, hồ sơ hoặc tài liệu thương hiệu (%s)" % x}
        if _CHOT_RE.search(a):
            return {"loai": "chinh_thuc", "bao_ve": True, "ly_do": "thư mục sản phẩm đã chốt (%s)" % x}
    if nao and len(rel) == 1 and not de_duyet and not ten.startswith(("_tam", ".playwright-mcp")):
        if os.path.isdir(k) or duoi in (".md", ".json", ".yaml", ".yml"):
            return {"loai": "he_thong", "bao_ve": True, "ly_do": "thư mục hoặc tệp gốc của bộ não"}
    if ten.startswith("."):
        if ten.lower() in (".playwright-mcp",):
            return {"loai": "tam", "bao_ve": False, "ly_do": "trình duyệt tự động để lại"}
        return {"loai": "he_thong", "bao_ve": True, "ly_do": "tệp ẩn của hệ thống"}
    if ten.lower().endswith((".skill", "skill.md")) or ten in ("CLAUDE.md", "AGENTS.md", "GEMINI.md"):
        return {"loai": "he_thong", "bao_ve": True, "ly_do": "kỹ năng hoặc lời dặn của bộ não"}
    if _NC_RE.search(goc_ten):
        return {"loai": "nghien_cuu", "bao_ve": True, "ly_do": "tên tệp là dữ liệu huấn luyện, kiểm định hoặc bằng chứng"}
    if _GOC_RE.search(goc_ten):
        return {"loai": "goc", "bao_ve": True, "ly_do": "tên tệp là tư liệu gốc hoặc tài liệu thương hiệu"}
    if _CHOT_RE.search(goc_ten):
        return {"loai": "chinh_thuc", "bao_ve": True, "ly_do": "tên tệp là bản đã chốt"}
    if duoi in DUOI_TAM or ten.startswith("~$") or ten.startswith(("_tam-", "_tam_")) or ten.lower() in _TAM_THU_MUC:
        return {"loai": "tam", "bao_ve": False, "ly_do": "tệp hoặc thư mục tạm"}
    if any(_ascii(x) in _TAM_THU_MUC or x.lower() in _TAM_THU_MUC or x.startswith(("_tam-", "_tam_")) for x in thu_muc):
        return {"loai": "tam", "bao_ve": False, "ly_do": "nằm trong thư mục tạm hoặc cache"}
    if ten.lower() in _LAM_TIEP or any(x.lower() in _LAM_TIEP for x in thu_muc):
        return {"loai": "trung_gian", "bao_ve": False, "ly_do": "dữ liệu làm dở (work, frames, chunks, asr)"}
    ten_vn = re.sub(r"[-_.]+", " ", unicodedata.normalize("NFC", os.path.splitext(ten)[0].lower()))
    if _NHAP_RE.search(goc_ten) or re.search(r"(^|-)(draft|reject|rejected)(-|$)", goc_ten) or _NHAP_VN_RE.search(ten_vn):
        return {"loai": "trung_gian", "bao_ve": False, "ly_do": "tên tệp giống bản nháp, bản thử hoặc bản cũ"}
    return {"loai": "khac", "bao_ve": False, "ly_do": ""}


def danh_dau(duong: list, loai: str, viec: str = "", boi: str = "") -> dict:
    if loai not in LOAI or loai == "khac":
        return {"ok": False, "loi": "loai phải là một trong: " + ", ".join(k for k in LOAI if k != "khac")}
    xong, bo = [], []
    with _khoa:
        vd = _vong_doi()
        for d in duong or []:
            k = _khoa_duong(d)
            if not os.path.exists(k):
                bo.append({"duong": str(d), "ly_do": "không có trên đĩa"})
                continue
            vd[k] = {"loai": loai, "viec": str(viec or "")[:40], "boi": str(boi or "")[:60], "t": time.time()}
            xong.append(k)
        if len(vd) > VONG_DOI_TOI_DA:
            for k in sorted(vd, key=lambda x: float(vd[x].get("t") or 0))[: len(vd) - VONG_DOI_TOI_DA]:
                vd.pop(k, None)
        _ghi_json(TEP_VONG_DOI, vd)
    return {"ok": True, "da_danh_dau": xong, "bo_qua": bo, "loai": loai}


def _bao_ve_ben_trong(k: str, vd: dict, toi_da: int = 50000) -> str:
    """Lý do giữ nếu trong thư mục `k` có tệp/thư mục con thuộc vùng bảo vệ (theo tên hoặc đã đánh dấu), "" nếu không."""
    for x, m in vd.items():
        if x != k and _trong(x, k) and m.get("loai") in BAO_VE and os.path.exists(x):
            return "%s đã đánh dấu %s" % (os.path.basename(x), LOAI[m["loai"]].split(" (")[0].lower())
    dem = 0
    for dp, dn, fn in os.walk(k):
        for ten in list(dn) + list(fn):
            dem += 1
            if dem > toi_da:
                return "thư mục quá lớn để kiểm hết"
            pl = phan_loai(os.path.join(dp, ten), vd, de_duyet=True)
            if pl["bao_ve"]:
                return "%s: %s" % (ten, pl["ly_do"])
    return ""


# ---------------------------------------------------------------- kiểm trước khi dọn
def _dang_mo(ds: list) -> set:
    """Tệp đang có tiến trình mở (macOS/Linux qua lsof). Windows: lúc chuyển tệp hệ điều hành tự từ chối tệp đang mở."""
    if os.name == "nt" or not ds or not shutil.which("lsof"):
        return set()
    out = set()
    tep = [str(x) for x in ds if os.path.isfile(str(x))][:300]
    for i in range(0, len(tep), 100):
        try:
            r = subprocess.run(["lsof", "-F", "n", "--"] + tep[i:i + 100], capture_output=True, text=True, timeout=10)
            for dong in r.stdout.splitlines():
                if dong.startswith("n"):
                    out.add(_khoa_duong(dong[1:]))
        except (OSError, subprocess.SubprocessError):
            continue
    return out


def _bo_qua_tham_chieu(rel_parts: list) -> bool:
    a = [_ascii(x) for x in rel_parts]
    return any(x.endswith("-log") or x in ("nhan-them", "xung-dot") for x in a) or any(x.startswith(".") for x in rel_parts)


def phu_thuoc(ung_vien: list, nao: str, giay: float = PHU_THUOC_GIAY) -> tuple:
    """({khoá ứng viên: tệp nhắc tới nó}, kiểm_hết?). Tìm tên tệp của ứng viên trong tệp chữ của bộ não (dự án dựng,
    trang web, báo cáo, phụ đề...). Tên quá ngắn (dưới 6 ký tự) thì tìm cả đường dẫn tương đối để khỏi khớp nhầm."""
    if not ung_vien or not nao or not os.path.isdir(nao):
        return {}, True
    tim: dict = {}
    for k in ung_vien:
        ten = os.path.basename(k)
        if len(ten) < 6:
            ten = os.path.relpath(k, nao).replace("\\", "/")
        tim.setdefault(ten, []).append(k)
    mau = re.compile("|".join(re.escape(t) for t in sorted(tim, key=len, reverse=True)))
    bo = {_khoa_duong(x) for x in ung_vien}
    ket: dict = {}
    het = True
    dau = time.time()
    dem = 0
    for dp, dn, fn in os.walk(nao):
        rel = [x for x in re.split(r"[\\/]+", os.path.relpath(dp, nao)) if x and x != "."]
        dn[:] = [d for d in dn if not d.startswith(".") and d not in ("node_modules", "__pycache__")]
        if _bo_qua_tham_chieu(rel):
            continue
        for f in fn:
            if not f.lower().endswith(DUOI_CHU):
                continue
            p = os.path.join(dp, f)
            if _khoa_duong(p) in bo:
                continue
            dem += 1
            if dem > PHU_THUOC_TEP_TOI_DA or time.time() - dau > giay:
                return ket, False
            try:
                if os.path.getsize(p) > 2_000_000:
                    continue
                with open(p, "r", encoding="utf-8", errors="ignore") as fh:
                    noi = fh.read()
            except OSError:
                continue
            for m in set(mau.findall(noi)):
                for k in tim.get(m, []):
                    ket.setdefault(k, os.path.relpath(p, nao))
    return ket, het


# ---------------------------------------------------------------- thùng rác
# Mỗi mục thùng rác là thư mục RAC/<mã>/ gồm tệp đã dọn và `.muc.json` (ghi TRƯỚC khi chuyển). so.json chỉ là bản gộp:
# hỏng, thiếu hay lệch (máy tắt giữa chừng, hai tiến trình cùng ghi) thì dựng lại từ các `.muc.json`.
TEP_MUC = ".muc.json"
_tl = threading.local()


@contextmanager
def _giu_khoa():
    """Khóa trong tiến trình (RLock) và giữa các tiến trình (khóa tệp), gọi lồng được."""
    with _khoa:
        if getattr(_tl, "sau", 0):
            _tl.sau += 1
            try:
                yield
            finally:
                _tl.sau -= 1
            return
        fh = None
        try:
            DIR.mkdir(parents=True, exist_ok=True)
            fh = open(DIR / ".khoa", "a+")
            if os.name == "nt":
                import msvcrt
                fh.seek(0)
                msvcrt.locking(fh.fileno(), msvcrt.LK_LOCK, 1)
            else:
                import fcntl
                fcntl.flock(fh.fileno(), fcntl.LOCK_EX)
        except Exception:  # noqa: BLE001 - không khóa được tệp thì vẫn còn khóa trong tiến trình
            pass
        _tl.sau = 1
        try:
            yield
        finally:
            _tl.sau = 0
            if fh is not None:
                try:
                    if os.name == "nt":
                        import msvcrt
                        fh.seek(0)
                        msvcrt.locking(fh.fileno(), msvcrt.LK_UNLCK, 1)
                    else:
                        import fcntl
                        fcntl.flock(fh.fileno(), fcntl.LOCK_UN)
                except Exception:  # noqa: BLE001
                    pass
                fh.close()


def _doc_muc_le() -> list:
    out = []
    try:
        ds = list(RAC.iterdir())
    except OSError:
        return out
    for d in ds:
        if not d.is_dir():
            continue
        m = _doc_json(d / TEP_MUC, None)
        if isinstance(m, dict) and m.get("id") == d.name:
            out.append(m)
    return out


def _so_rac() -> list:
    """Sổ thùng rác, đã khớp với các thư mục thật trong RAC."""
    with _giu_khoa():
        try:
            so = json.loads(TEP_SO_RAC.read_text(encoding="utf-8"))
            hong = not isinstance(so, list)
        except FileNotFoundError:
            so, hong = [], False
        except (OSError, ValueError):
            so, hong = [], True
        if hong:
            try:
                os.replace(TEP_SO_RAC, TEP_SO_RAC.with_name("so.hong-%d.json" % int(time.time())))
            except OSError:
                pass
        theo_ma = {m["id"]: m for m in so if isinstance(m, dict) and m.get("id")}
        le = {m["id"]: m for m in _doc_muc_le()}
        doi = hong
        for ma, m in le.items():           # mục có trên đĩa mà sổ thiếu (máy tắt giữa chừng): thêm lại
            if ma not in theo_ma and m.get("trang_thai") == "xong" and os.path.lexists(m.get("noi") or ""):
                theo_ma[ma] = m
                doi = True
            elif ma not in theo_ma and m.get("trang_thai") != "xong" and os.path.lexists(m.get("noi") or "") \
                    and not os.path.lexists(m.get("goc") or ""):
                m["trang_thai"] = "xong"   # chuyển xong rồi mới tắt máy: tệp gốc đã đi, bản trong thùng còn
                theo_ma[ma] = m
                doi = True
        for ma in list(theo_ma):            # sổ có mà thư mục không còn: bỏ
            if ma not in le and not os.path.lexists(theo_ma[ma].get("noi") or ""):
                theo_ma.pop(ma)
                doi = True
        ds = sorted(theo_ma.values(), key=lambda m: float(m.get("t") or 0))
        if doi:
            _luu_so_rac(ds)
        return ds


def _luu_so_rac(ds: list) -> None:
    _ghi_json(TEP_SO_RAC, ds)


def _chuyen(nguon: str, dich: str) -> None:
    Path(dich).parent.mkdir(parents=True, exist_ok=True)
    if os.path.lexists(dich):
        raise FileExistsError(dich)
    try:
        os.rename(nguon, dich)           # cùng ổ đĩa: tức thì
    except OSError:
        if os.path.lexists(dich):
            raise
        shutil.move(nguon, dich)         # khác ổ: chép rồi xóa


def _duong_that(that: str) -> str:
    """Đường dẫn thật: thư mục cha đi qua lối tắt (symlink) thì theo tới đích; bản thân lối tắt thì giữ nguyên."""
    return os.path.join(os.path.realpath(os.path.dirname(that)), os.path.basename(that))


# tệp phụ trợ hay đi kèm trong thư mục tạm/làm dở: danh sách ghép video, phụ đề, trang HTML dựng để chụp ảnh, nhật ký
_DUOI_PHU_TRO = (".npy", ".npz", ".txt", ".json", ".log", ".html", ".htm", ".css", ".svg", ".srt", ".vtt", ".ass", ".csv")


def _chi_phuong_tien(k: str, toi_da: int = 50000) -> bool:
    """Thư mục chỉ chứa ảnh, video, âm thanh, tệp tạm và tệp phụ trợ (tự dọn cả thư mục chỉ khi vậy), không có ghi chú
    .md, mã, tài liệu văn phòng, và không thuộc dự án mã (package.json, .git ở trên)."""
    dem = 0
    for dp, dn, fn in os.walk(k):
        if ".git" in dn or "package.json" in fn or "pyproject.toml" in fn:
            return False
        for f in fn:
            dem += 1
            if dem > toi_da:
                return False
            if f in (".DS_Store", "Thumbs.db", "desktop.ini", TEP_MUC):
                continue
            if not f.lower().endswith(DUOI_PHUONG_TIEN + DUOI_TAM + _DUOI_PHU_TRO):
                return False
    cha = os.path.dirname(k)
    nao = nao_cua(k)
    while nao and _trong(cha, nao) and cha != nao:
        if os.path.exists(os.path.join(cha, "package.json")) or os.path.isdir(os.path.join(cha, ".git")):
            return False
        cha = os.path.dirname(cha)
    return True


def dua_vao_rac(duong: list, ly_do: str = "", boi: str = "", vault_root: str = "", tu_dong: bool = False,
                bo_qua_phu_thuoc: bool = False, viec: str = "", xoa_han_luon: bool = False) -> dict:
    """Chuyển tệp/thư mục vào thùng rác TISA. Trả {ok, xong:[...], bo_qua:[...], tong}.

    Luật quyền:
      - Tệp trong một bộ não, không thuộc vùng bảo vệ: dọn được, không cần bật Quyền xóa (khôi phục được).
      - Tệp vùng bảo vệ, hoặc ngoài bộ não và ngoài vùng chủ cho dọn: chỉ khi chủ đang bật Quyền xóa tệp.
      - Tự dọn (tu_dong): chỉ ảnh, video, âm thanh, tệp tạm, thư mục chỉ chứa những thứ đó; không đụng vùng bảo vệ.
      - xoa_han_luon: xóa hẳn ngay sau khi vào thùng rác, cần Quyền xóa đang bật.
    Mọi kiểm tra chạy trên cả đường dẫn đưa vào lẫn đường dẫn thật (qua symlink): một lối tắt trong bộ não trỏ ra
    ngoài không mở đường dọn thư mục bên ngoài.
    """
    ghi_nho_nao(vault_root)
    cs = chinh_sach()
    quyen = _quyen_xoa_giay() > 0
    if xoa_han_luon and not quyen and not tu_dong:
        return {"ok": False, "loi": "Xóa hẳn ngay cần chủ bật Quyền xóa tệp (Điều khiển của AI → Máy tính → Quyền xóa tệp). "
                "Chưa bật thì cứ đưa vào thùng rác (bỏ xoa_han_luon): khôi phục được, tự xóa hẳn sau %d ngày." % cs["giu_thung_rac_ngay"]}
    vd = _vong_doi()
    xong, bo = [], []
    can_kiem, thong_tin = [], {}
    for d in duong or []:
        if not str(d or "").strip():
            continue
        p = Path(str(d).strip()).expanduser()
        if not p.is_absolute() and vault_root:
            p = Path(vault_root) / p
        k0 = _khoa_duong(p)
        if not os.path.lexists(k0):
            bo.append({"duong": str(d), "ly_do": "không có trên đĩa"})
            continue
        that = _duong_that(os.path.abspath(str(p)))
        if os.name == "nt" and not os.path.islink(that):
            try:
                that = str(Path(that).resolve())      # đúng hoa thường trên đĩa để khôi phục đúng tên
            except OSError:
                pass
        k = _khoa_duong(that)
        cam = _cam(k0) or _cam(k)
        if cam:
            bo.append({"duong": k0, "ly_do": "không được đụng: " + cam})
            continue
        pl = phan_loai(k, vd)
        if not pl["bao_ve"] and k != k0:
            pl0 = phan_loai(k0, vd)
            if pl0["bao_ve"]:
                pl = pl0
        nao = nao_cua(k)                    # bộ não theo đường dẫn THẬT
        trong_vung_them = any(_trong(k, _khoa_duong(v)) for v in cs.get("vung_don_them") or [])
        if tu_dong:
            if pl["bao_ve"]:
                bo.append({"duong": k, "ly_do": "vùng bảo vệ: " + pl["ly_do"]})
                continue
            if not (nao or trong_vung_them):
                bo.append({"duong": k, "ly_do": "ngoài bộ não và ngoài vùng chủ cho tự dọn"})
                continue
            if os.path.isfile(k) and not k.lower().endswith(DUOI_PHUONG_TIEN + DUOI_TAM) and pl["loai"] not in ("tam",):
                bo.append({"duong": k, "ly_do": "tự dọn chỉ đụng ảnh, video, âm thanh, tệp tạm"})
                continue
            if os.path.isdir(k) and not os.path.islink(k) and not _chi_phuong_tien(k):
                bo.append({"duong": k, "ly_do": "thư mục có tệp chữ, mã hoặc tệp khác ngoài ảnh/video/tệp tạm: để chủ quyết"})
                continue
            if time.time() - _moi_nhat(Path(k)) < DANG_DUNG_GIAY and not viec:
                bo.append({"duong": k, "ly_do": "vừa sửa trong 10 phút, có thể đang dùng"})
                continue
        else:
            if pl["bao_ve"] and not quyen:
                bo.append({"duong": k, "ly_do": "vùng bảo vệ (%s). Chủ muốn dọn thì bật Quyền xóa tệp rồi gọi lại" % pl["ly_do"]})
                continue
            if not (nao or trong_vung_them) and not quyen:
                bo.append({"duong": k, "ly_do": "ngoài bộ não%s. Chủ bật Quyền xóa tệp, hoặc thêm thư mục này vào vùng cho dọn, rồi gọi lại"
                           % (" (lối tắt trỏ ra ngoài)" if nao_cua(k0) else "")})
                continue
        if os.path.isdir(k) and not os.path.islink(k):
            chan = _bao_ve_ben_trong(k, vd)
            if chan and not (quyen and not tu_dong):
                bo.append({"duong": k, "ly_do": "bên trong có thứ cần giữ (%s). Dọn từng tệp thay vì cả thư mục" % chan})
                continue
        if k in thong_tin:
            continue
        can_kiem.append(k)
        thong_tin[k] = (pl, nao, that)
    # tệp đang mở
    mo = _dang_mo(can_kiem)
    con = []
    for k in can_kiem:
        if k in mo:
            bo.append({"duong": k, "ly_do": "đang được một chương trình mở"})
        else:
            con.append(k)
    # tệp khác còn nhắc tới
    if con and not bo_qua_phu_thuoc:
        theo_nao: dict = {}
        for k in con:
            if os.path.isfile(k):
                theo_nao.setdefault(thong_tin[k][1], []).append(k)
        dung: dict = {}
        het = True
        for nao, ds in theo_nao.items():
            if nao:
                r, h = phu_thuoc(ds, nao)
                dung.update(r)
                het = het and h
        moi = []
        for k in con:
            if k in dung:
                bo.append({"duong": k, "ly_do": "còn được nhắc trong %s (có thể đang dùng). Chủ xác nhận vẫn dọn thì gọi lại với bo_qua_phu_thuoc=true" % dung[k]})
            elif tu_dong and not het and os.path.isfile(k):
                bo.append({"duong": k, "ly_do": "bộ não quá lớn, chưa kiểm hết chỗ nhắc tới tệp; để lại cho an toàn"})
            else:
                moi.append(k)
        con = moi
    # chuyển vào thùng rác: ghi .muc.json và sổ TRƯỚC, chuyển, rồi đánh dấu xong
    giu = max(1, int(cs["giu_thung_rac_ngay"]))
    for k in con:
        pl, nao, that = thong_tin[k]
        ma = time.strftime("%Y%m%d-%H%M%S") + "-" + uuid.uuid4().hex[:6]
        o = RAC / ma
        dich = str(o / os.path.basename(that))
        kt = _kich_thuoc(Path(that))
        la_tm = os.path.isdir(that) and not os.path.islink(that)
        muc = {"id": ma, "goc": that, "noi": dich, "ten": os.path.basename(that), "kich_thuoc": kt, "la_thu_muc": la_tm,
               "loai": pl["loai"], "ly_do": str(ly_do or pl["ly_do"] or "")[:300], "boi": str(boi or "")[:60],
               "viec": str(viec or "")[:40], "nao": nao, "t": time.time(), "het_han": time.time() + giu * 86400,
               "tu_dong": bool(tu_dong), "trang_thai": "dang_chuyen"}
        with _giu_khoa():
            try:
                o.mkdir(parents=True, exist_ok=False)
                _ghi_json(o / TEP_MUC, muc)
            except OSError as e:
                bo.append({"duong": k, "ly_do": "không tạo được chỗ trong thùng rác (%s)" % type(e).__name__})
                continue
            try:
                _chuyen(that, dich)
            except OSError as e:
                # nguồn còn nguyên: bỏ bản chép dở trong thùng rác; nguồn đã đi (chép xong, xóa nguồn lỗi giữa chừng): giữ
                if os.path.lexists(that):
                    if _trong(_khoa_duong(o), _khoa_duong(RAC)) and o != RAC:
                        shutil.rmtree(o, ignore_errors=True)
                    bo.append({"duong": k, "ly_do": "hệ điều hành không cho chuyển (%s): có thể tệp đang mở hoặc ổ đầy" % type(e).__name__})
                    continue
            muc["trang_thai"] = "xong"
            _ghi_json(o / TEP_MUC, muc)
            so = [m for m in _so_rac() if m.get("id") != ma] + [muc]
            _luu_so_rac(so)
        xong.append(muc)
        _nk({"hanh_dong": "dua_vao_rac", "duong": that, "kich_thuoc": kt, "loai": pl["loai"], "ly_do": muc["ly_do"],
             "boi": muc["boi"], "viec": muc["viec"], "tu_dong": bool(tu_dong), "id": ma})
    kq = {"ok": True, "xong": xong, "bo_qua": bo, "tong": sum(x["kich_thuoc"] for x in xong), "giu_ngay": giu}
    if xoa_han_luon and xong:
        kq["xoa_han"] = xoa_han([x["id"] for x in xong], boi=boi, ly_do="chủ bảo xóa hẳn ngay")
    return kq


def _cho_trong(dich: str) -> str:
    """Tên chưa có trên đĩa để khôi phục về (không bao giờ ghi đè)."""
    if not os.path.lexists(dich):
        return dich
    goc, duoi = os.path.splitext(dich)
    for i in range(1, 1000):
        thu = "%s (khôi phục %s%s)%s" % (goc, time.strftime("%d-%m %H%M"), "" if i == 1 else " %d" % i, duoi)
        if not os.path.lexists(thu):
            return thu
    return "%s (khôi phục %s)%s" % (goc, uuid.uuid4().hex[:8], duoi)


def khoi_phuc(ids: list, boi: str = "") -> dict:
    xong, bo = [], []
    muon = {str(x).strip() for x in ids or [] if str(x or "").strip()}   # mã rỗng không khớp mục nào
    if not muon:
        return {"ok": False, "loi": "Thiếu mã mục hoặc mã việc.", "xong": [], "bo_qua": []}
    with _giu_khoa():
        so = _so_rac()
        con = []
        for m in so:
            if m["id"] not in muon and (not m.get("viec") or m.get("viec") not in muon):
                con.append(m)
                continue
            dich = _cho_trong(m["goc"])
            try:
                _chuyen(m["noi"], dich)
                o = Path(m["noi"]).parent
                if _trong(_khoa_duong(o), _khoa_duong(RAC)) and o != RAC:
                    shutil.rmtree(o, ignore_errors=True)
                xong.append({"id": m["id"], "ve": dich, "kich_thuoc": m.get("kich_thuoc", 0)})
                _nk({"hanh_dong": "khoi_phuc", "duong": dich, "kich_thuoc": m.get("kich_thuoc", 0), "boi": boi, "id": m["id"]})
            except OSError as e:
                bo.append({"id": m["id"], "ly_do": "không chuyển về được (%s)" % type(e).__name__})
                con.append(m)
        _luu_so_rac(con)
    for x in muon - {m["id"] for m in so} - {m.get("viec") for m in so if m.get("viec")}:
        bo.append({"id": x, "ly_do": "không có trong thùng rác (có thể đã hết hạn và bị xóa hẳn)"})
    return {"ok": True, "xong": xong, "bo_qua": bo}


def xoa_han(ids, boi: str = "", ly_do: str = "", het_han: bool = False) -> dict:
    """Xóa hẳn mục trong thùng rác. ids="tat_ca" để dọn sạch thùng; het_han=True chỉ xóa mục quá hạn giữ."""
    xong, giai_phong = [], 0
    chon_ma = set() if ids in (None, "tat_ca") else {str(x).strip() for x in ids if str(x or "").strip()}
    with _giu_khoa():
        so = _so_rac()
        con = []
        bay_gio = time.time()
        for m in so:
            chon = (het_han and float(m.get("het_han") or 0) <= bay_gio) or \
                   (not het_han and (ids == "tat_ca" or m["id"] in chon_ma or (m.get("viec") and m.get("viec") in chon_ma)))
            if not chon:
                con.append(m)
                continue
            thu_muc = Path(m["noi"]).parent
            try:
                if thu_muc.exists() and _trong(_khoa_duong(thu_muc), _khoa_duong(RAC)) and _khoa_duong(thu_muc) != _khoa_duong(RAC):
                    shutil.rmtree(thu_muc, ignore_errors=False)
            except OSError:
                con.append(m)
                continue
            giai_phong += int(m.get("kich_thuoc") or 0)
            xong.append(m["id"])
            _nk({"hanh_dong": "het_han" if het_han else "xoa_han", "duong": m["goc"], "kich_thuoc": m.get("kich_thuoc", 0),
                 "boi": boi, "ly_do": ly_do or ("hết %s ngày giữ trong thùng rác" % chinh_sach()["giu_thung_rac_ngay"] if het_han else ""),
                 "id": m["id"]})
        _luu_so_rac(con)
    return {"ok": True, "xong": xong, "giai_phong": giai_phong}


def thung_rac() -> dict:
    so = _so_rac()
    return {"so_muc": len(so), "dung_luong": sum(int(m.get("kich_thuoc") or 0) for m in so),
            "muc": sorted(so, key=lambda m: -float(m.get("t") or 0))}


# ---------------------------------------------------------------- quét gợi ý
def quet(goc: str, vault_root: str = "", gioi_han: int = 300) -> dict:
    """Liệt kê tệp có thể dọn trong `goc` (mặc định bộ não), chia theo loại, KHÔNG chuyển gì. Kèm lý do và dung lượng."""
    ghi_nho_nao(vault_root)
    p = Path(str(goc or vault_root or "")).expanduser()
    if not p.is_absolute() and vault_root:
        p = Path(vault_root) / p
    if not p.is_dir():
        return {"ok": False, "loi": "Không có thư mục %s" % p}
    vd = _vong_doi()
    cs = chinh_sach()
    bay_gio = time.time()
    nhom: dict = {}
    bao_ve_kt = 0
    dem = 0
    for dp, dn, fn in os.walk(p):
        dn[:] = [d for d in dn if not d.startswith(".") or d == ".playwright-mcp"]
        pl_tm = phan_loai(dp, vd, de_duyet=True) if _khoa_duong(dp) != _khoa_duong(p) else None
        if pl_tm and pl_tm["bao_ve"]:
            bao_ve_kt += _kich_thuoc(Path(dp))
            dn[:] = []
            continue
        if pl_tm and pl_tm["loai"] in ("tam", "trung_gian") and (os.path.basename(dp).lower() in _LAM_TIEP | _TAM_THU_MUC
                                                                  or os.path.basename(dp).startswith(("_tam", ".playwright"))):
            tuoi = (bay_gio - _moi_nhat(Path(dp))) / 86400
            nhom.setdefault(pl_tm["loai"], []).append({"duong": dp, "kich_thuoc": _kich_thuoc(Path(dp)), "thu_muc": True,
                                                       "ly_do": pl_tm["ly_do"], "tuoi_ngay": round(tuoi, 1)})
            dn[:] = []
            continue
        for f in fn:
            k = os.path.join(dp, f)
            pl = phan_loai(k, vd)
            if pl["bao_ve"]:
                try:
                    bao_ve_kt += os.path.getsize(k)
                except OSError:
                    pass
                continue
            if pl["loai"] == "khac":
                continue
            try:
                st = os.stat(k)
            except OSError:
                continue
            nhom.setdefault(pl["loai"], []).append({"duong": k, "kich_thuoc": st.st_size, "ly_do": pl["ly_do"],
                                                    "tuoi_ngay": round((bay_gio - st.st_mtime) / 86400, 1)})
            dem += 1
            if dem > 20000:
                break
    out = {}
    for lo, ds in nhom.items():
        ds.sort(key=lambda x: -x["kich_thuoc"])
        out[lo] = {"ten": LOAI[lo], "so_tep": len(ds), "dung_luong": sum(x["kich_thuoc"] for x in ds), "tep": ds[:gioi_han]}
    return {"ok": True, "thu_muc": str(p), "nhom": out, "bao_ve_dung_luong": bao_ve_kt, "chinh_sach": cs}


# ---------------------------------------------------------------- dung lượng
def dung_luong(vault_root: str = "") -> dict:
    ghi_nho_nao(vault_root)
    cs = chinh_sach()
    nao_ds = [vault_root] if vault_root else cac_nao()
    out = {"nao": [], "canh_bao": []}
    for n in nao_ds:
        if not n or not os.path.isdir(n):
            continue
        tong, pt, thu_muc = 0, 0, {}
        for c in Path(n).iterdir():
            kt = _kich_thuoc(c)
            tong += kt
            thu_muc[c.name] = kt
        for dp, dn, fn in os.walk(n):
            dn[:] = [d for d in dn if not d.startswith(".")]
            for f in fn:
                if f.lower().endswith(DUOI_PHUONG_TIEN):
                    try:
                        pt += os.path.getsize(os.path.join(dp, f))
                    except OSError:
                        pass
        lon = sorted(thu_muc.items(), key=lambda x: -x[1])[:8]
        out["nao"].append({"duong": n, "tong": tong, "anh_video_am": pt, "thu_muc_lon": [{"ten": a, "kich_thuoc": b} for a, b in lon]})
        if cs["canh_bao_nao_gb"] and tong > cs["canh_bao_nao_gb"] * 1e9:
            out["canh_bao"].append("Bộ não %s đã %s (ngưỡng %d GB)." % (os.path.basename(n), _dl(tong), cs["canh_bao_nao_gb"]))
    try:
        du = shutil.disk_usage(str(nao_ds[0] if nao_ds and nao_ds[0] else STATE_DIR))
        out["o_dia"] = {"tong": du.total, "trong": du.free, "da_dung": du.used}
        if cs["canh_bao_dia_trong_gb"] and du.free < cs["canh_bao_dia_trong_gb"] * 1e9:
            out["canh_bao"].append("Ổ đĩa chỉ còn trống %s (ngưỡng %d GB)." % (_dl(du.free), cs["canh_bao_dia_trong_gb"]))
    except OSError:
        pass
    tr = thung_rac()
    out["thung_rac"] = {"so_muc": tr["so_muc"], "dung_luong": tr["dung_luong"]}
    out["da_giai_phong_30_ngay"] = da_giai_phong(30)
    return out


# ---------------------------------------------------------------- sau một việc nền
_BO_RE = re.compile(r"\[\[\s*(?:BO|BỎ|BAN_BO|DISCARD)\s+([^\]]+?)\s*\]\]", re.I)
_TRONG_HUYEN = re.compile(r"`([^`\n]{3,400})`")
# Đuôi phiên bản RÕ RÀNG (v1, v2, ver3, lan-2, ban-2, bản 2, lần 2...). Số trơn ("slide-1", "anh-3") là món khác nhau,
# không phải phiên bản: không bao giờ coi là bản bị thay.
_DUOI_BAN = re.compile(r"([-_ .]*(?:v|ver|version|lan|ban|bản|lần|rev|r)[-_ .]?\d{1,3}|[-_ .]+(?:final|chot|chốt|cuoi|cuối|fix|sua|sửa|moi|mới))+$", re.I)


def _mot_duong(raw: str, nao: str) -> str:
    """Một đường dẫn trọn vẹn (kể cả dấu cách) → khóa nếu có đúng tệp đó trên đĩa, "" nếu không."""
    v = str(raw or "").strip().strip("`'\"").strip()
    if len(v) < 3 or "://" in v:
        return ""
    p = Path(v).expanduser()
    c = p if p.is_absolute() else Path(nao) / p
    return _khoa_duong(c) if os.path.lexists(str(c)) else ""


def _duong_trong_bao_cao(text: str, nao: str) -> list:
    """Tệp có thật mà báo cáo nhắc tới: đường dẫn trong `...` lấy nguyên (có dấu cách), còn lại theo mẫu đường dẫn."""
    try:
        from tasks import _PATH_RE
    except Exception:  # noqa: BLE001
        _PATH_RE = re.compile(r"((?:~|/)?[^\s`'\"<>|]*[^\s`'\"<>|.,;:)]\.[A-Za-z0-9]{1,8})")
    out = []
    for raw in _TRONG_HUYEN.findall(text or ""):
        k = _mot_duong(raw, nao)
        if k:
            out.append(k)
    for raw in _PATH_RE.findall(text or ""):
        k = _mot_duong(raw, nao)
        if k:
            out.append(k)
    return out


def _goc_phien_ban(ten: str) -> str:
    """Tên bỏ đuôi phiên bản rõ ràng; "" nếu tên không có đuôi phiên bản."""
    stem = unicodedata.normalize("NFC", os.path.splitext(ten)[0])
    goc = _DUOI_BAN.sub("", stem)
    return goc.lower() if goc != stem and goc else ""


def sau_viec(task: dict) -> str:
    """Việc nền vừa XONG: đánh dấu sản phẩm cuối, dọn những bản mà người làm TỰ GHI là bản bỏ ([[BO ...]] hoặc
    tisa_don_dep op=danh_dau loai=bo) và những phiên bản cũ RÕ RÀNG của một tệp cuối (spa-v1 khi bản cuối là spa-v2).
    Không đoán theo giờ tạo tệp (việc khác chạy song song, ảnh chủ vừa thả vào cùng thư mục). Trả một dòng cho báo cáo.
    Việc chỉ ở 'review' (chờ chủ duyệt) thì chỉ đánh dấu, vòng dọn định kỳ đưa vào thùng rác khi chủ duyệt xong."""
    try:
        return _sau_viec(task)
    except Exception as e:  # noqa: BLE001 - dọn dẹp hỏng không được làm hỏng báo cáo việc
        print("[tisa_don_dep] sau_viec: %s: %s" % (type(e).__name__, e), file=sys.stderr)
        return ""


def _sau_viec(task: dict) -> str:
    nao = str(task.get("brain_root") or "")
    tid = str(task.get("id") or "")
    status = str(task.get("status") or "")
    if not nao or not os.path.isdir(nao) or status not in ("done", "review"):
        return ""
    ghi_nho_nao(nao)
    nao = _khoa_duong(nao)
    cs = chinh_sach()
    meta = task.get("metadata") or {}
    text = str(task.get("result") or "")
    sach = _BO_RE.sub(" ", text)         # đường dẫn trong dấu [[BO ...]] là bản bỏ, không phải sản phẩm cuối
    cuoi = set(_duong_trong_bao_cao(sach, nao))
    ten_cuoi = {os.path.basename(k) for k in cuoi}
    nhac_ten = set(re.findall(r"[^\s`'\"<>|/\\()\[\]]+\.[A-Za-z0-9]{2,5}", sach)) | ten_cuoi
    bo: dict = {}
    for raw in _BO_RE.findall(text):
        k = _mot_duong(raw, nao)          # nguyên văn trong dấu: không khớp đúng tệp thì bỏ qua, không đoán
        if k:
            bo[k] = "người làm ghi là bản bỏ"
    vd = _vong_doi()
    for k, m in vd.items():
        if m.get("viec") == tid and m.get("loai") == "bo" and os.path.lexists(k):
            bo.setdefault(k, "người làm đánh dấu là bản bỏ")
    # phiên bản cũ của tệp cuối: cùng thư mục, cùng đuôi, cùng tên gốc khi bỏ đuôi phiên bản rõ ràng
    goc_cuoi = {(os.path.dirname(k), os.path.splitext(k)[1].lower(), _goc_phien_ban(os.path.basename(k)) or
                 os.path.splitext(os.path.basename(k))[0].lower()) for k in cuoi if os.path.isfile(k)}
    for r in meta.get("acceptance_rounds") or []:
        for f in r.get("paths") or []:
            k = _mot_duong(f, nao)
            if not k or k in cuoi or not os.path.isfile(k):
                continue
            g = _goc_phien_ban(os.path.basename(k))
            if g and (os.path.dirname(k), os.path.splitext(k)[1].lower(), g) in goc_cuoi:
                bo.setdefault(k, "phiên bản cũ của vòng tự sửa trước, đã thay bằng bản cuối")
    # sản phẩm cuối được giữ cho các lần dọn sau
    if cuoi:
        danh_dau(sorted(k for k in cuoi if os.path.isfile(k) and k.lower().endswith(DUOI_PHUONG_TIEN)), "chinh_thuc",
                 viec=tid, boi="việc " + tid)
    # chỉ ảnh, video, âm thanh, tệp tạm (và thư mục người làm tự ghi là bản bỏ); tên còn nhắc trong báo cáo thì giữ
    bo = {k: v for k, v in bo.items()
          if k not in cuoi and os.path.lexists(k)
          and (os.path.isdir(k) and v.startswith("người làm") or k.lower().endswith(DUOI_PHUONG_TIEN + DUOI_TAM))
          and (v.startswith("người làm") or os.path.basename(k) not in nhac_ten)}
    vd = _vong_doi()
    bo = {k: v for k, v in bo.items() if not phan_loai(k, vd)["bao_ve"]}   # bản đã chốt, tư liệu gốc: bỏ qua lặng lẽ
    if not bo:
        return ""
    if status == "review" or not (cs["tu_don"] and cs["don_sau_viec"]):
        danh_dau(sorted(bo), "trung_gian", viec=tid, boi="việc " + tid)
        tong = sum(_kich_thuoc(Path(k)) for k in bo)
        if status == "review":
            return ("🧹 Có %d tệp nháp/bản bị thay (%s). Anh duyệt xong, TISA BOT tự đưa chúng vào Thùng rác TISA (khôi phục được %d ngày)."
                    % (len(bo), _dl(tong), cs["giu_thung_rac_ngay"]))
        return ("🧹 Có %d tệp nháp/bản bị thay (%s) chưa dọn vì anh đang tắt tự dọn sau việc. Bảo em \"dọn tệp nháp của việc %s\" là xong."
                % (len(bo), _dl(tong), tid))
    nhom: dict = {}
    for k, v in bo.items():
        nhom.setdefault(v, []).append(k)
    xong, bo_qua = [], []
    for ly_do, ds in nhom.items():
        kq = dua_vao_rac(ds, ly_do=ly_do, boi="tự dọn sau việc", tu_dong=True, viec=tid)
        xong += kq["xong"]
        bo_qua += kq["bo_qua"]
    if not xong:
        return ""
    tong = sum(x["kich_thuoc"] for x in xong)
    dong = ("🧹 Đã đưa %d tệp nháp/bản bị thay (%s) vào Thùng rác TISA, giữ %d ngày rồi tự xóa hẳn. Sản phẩm cuối giữ nguyên."
            % (len(xong), _dl(tong), cs["giu_thung_rac_ngay"]))
    if bo_qua:
        dong += " Để lại %d tệp vì còn được dùng hoặc thuộc vùng bảo vệ." % len(bo_qua)
    dong += " Cần lấy lại: nhắn \"khôi phục tệp đã dọn của việc %s\" hoặc mở trang Dọn dẹp." % tid
    return dong


# ---------------------------------------------------------------- vòng tự dọn định kỳ
def vong_don(chi_xem: bool = False) -> dict:
    """Một lượt dọn định kỳ: xóa hẳn mục quá hạn trong thùng rác, dọn tệp tạm và dữ liệu làm dở quá hạn, dọn bản trung gian
    của việc đã xong, kiểm dung lượng. Trả tóm tắt; chi_xem=True thì chỉ đếm, không chuyển gì."""
    cs = chinh_sach()
    tom = {"het_han": {}, "tam": [], "lam_tiep": [], "trung_gian_viec": [], "canh_bao": [], "bo_qua": 0}
    if not chi_xem:
        tom["het_han"] = xoa_han(None, boi="tự dọn định kỳ", het_han=True)
    if cs["tu_don"]:
        bay_gio = time.time()
        for nao in cac_nao():
            if not os.path.isdir(nao):
                continue
            vd = _vong_doi()
            ung_tam, ung_lt = [], []
            for c in Path(nao).iterdir():
                if (c.name.startswith(("_tam-", "_tam_")) or c.name == ".playwright-mcp") and \
                        bay_gio - _moi_nhat(c) > cs["tam_sau_ngay"] * 86400:
                    ung_tam.append(str(c))
            for dp, dn, fn in os.walk(nao):
                rel = os.path.relpath(dp, nao)
                dn[:] = [d for d in dn if not d.startswith(".") and not (rel == "." and d.startswith("_tam"))]
                if rel != "." and phan_loai(dp, vd, de_duyet=True)["bao_ve"]:
                    dn[:] = []
                    continue
                for d in list(dn):
                    if d.lower() in _TAM_THU_MUC or d.startswith(("_tam-", "_tam_")):
                        k = os.path.join(dp, d)
                        if bay_gio - _moi_nhat(Path(k)) > cs["tam_sau_ngay"] * 86400:
                            ung_tam.append(k)
                        dn.remove(d)
                        continue
                    if d.lower() in _LAM_TIEP and cs["lam_tiep_sau_ngay"]:
                        k = os.path.join(dp, d)
                        if bay_gio - _moi_nhat(Path(k)) > cs["lam_tiep_sau_ngay"] * 86400:
                            ung_lt.append(k)
                        dn.remove(d)
                for f in fn:
                    if f.lower().endswith(DUOI_TAM) or f.startswith("~$"):
                        k = os.path.join(dp, f)
                        try:
                            if bay_gio - os.stat(k).st_mtime > max(2, cs["tam_sau_ngay"]) * 86400:
                                ung_tam.append(k)
                        except OSError:
                            pass
            if chi_xem:
                tom["tam"] += ung_tam
                tom["lam_tiep"] += ung_lt
                continue
            if ung_tam:
                kq = dua_vao_rac(ung_tam, ly_do="tệp tạm quá %d ngày" % cs["tam_sau_ngay"], boi="tự dọn định kỳ", tu_dong=True)
                tom["tam"] += kq["xong"]
                tom["bo_qua"] += len(kq["bo_qua"])
            if ung_lt:
                kq = dua_vao_rac(ung_lt, ly_do="dữ liệu làm dở không đụng tới quá %d ngày" % cs["lam_tiep_sau_ngay"],
                                 boi="tự dọn định kỳ", tu_dong=True)
                tom["lam_tiep"] += kq["xong"]
                tom["bo_qua"] += len(kq["bo_qua"])
        # bản trung gian của việc nền: chủ đã duyệt xong (done/archived) thì dọn
        if cs["don_sau_viec"] and not chi_xem:
            try:
                import tasks as _tasks
                tf = _tasks.current()
            except Exception:  # noqa: BLE001
                tf = None
            if tf is not None:
                theo_viec: dict = {}
                for k, m in _vong_doi().items():
                    if m.get("loai") == "trung_gian" and m.get("viec") and os.path.exists(k):
                        theo_viec.setdefault(m["viec"], []).append(k)
                for tid, ds in theo_viec.items():
                    try:
                        t = tf.store.get(tid)
                    except Exception:  # noqa: BLE001
                        t = None
                    if t and str(t.get("status") or "") in ("done", "archived"):
                        kq = dua_vao_rac(ds, ly_do="bản nháp của việc đã duyệt xong", boi="tự dọn định kỳ", tu_dong=True, viec=tid)
                        tom["trung_gian_viec"] += kq["xong"]
                        tom["bo_qua"] += len(kq["bo_qua"])
    # bỏ dấu vòng đời của tệp không còn
    with _khoa:
        vd = _vong_doi()
        con = {k: v for k, v in vd.items() if os.path.exists(k)}
        if len(con) != len(vd):
            _ghi_json(TEP_VONG_DOI, con)
    try:
        tom["canh_bao"] = dung_luong()["canh_bao"]
    except Exception:  # noqa: BLE001
        pass
    return tom


def _tom_tat_vong(tom: dict) -> str:
    ds = tom.get("tam", []) + tom.get("lam_tiep", []) + tom.get("trung_gian_viec", [])
    if not ds:
        return ""
    if all(isinstance(x, str) for x in ds):
        return "%d mục có thể dọn" % len(ds)
    tong = sum(int(x.get("kich_thuoc") or 0) for x in ds if isinstance(x, dict))
    return "Tự dọn định kỳ: đưa %d mục (%s) vào Thùng rác TISA." % (len(ds), _dl(tong))


def _main_mod():
    for ten in ("main", "__main__"):
        m = sys.modules.get(ten)
        if m is not None and hasattr(m, "_notify_owner"):
            return m
    return None


async def _bao(noi_dung: str, dedup: str, level: str = "info") -> None:
    m = _main_mod()
    if m is None:
        return
    try:
        await m._notify_owner("", noi_dung, kind="system", label="Dọn dẹp và dung lượng", source="don-dep", level=level,
                              group="system", dedup=dedup, in_chat=False)
    except TypeError:
        await m._notify_owner("", noi_dung, kind="system", source="don-dep", level=level, dedup=dedup)
    except Exception as e:  # noqa: BLE001
        print("[tisa_don_dep] báo: %s: %s" % (type(e).__name__, e), file=sys.stderr)


async def vong_nen() -> None:
    await asyncio.sleep(600)            # để máy khởi động xong
    while True:
        try:
            tom = await asyncio.to_thread(vong_don)
            ngay = time.strftime("%Y-%m-%d")
            for cb in tom.get("canh_bao") or []:
                await _bao("⚠️ " + cb + " Mở Dọn dẹp và Thùng rác (/tisa-don-dep/) để xem thư mục nào nặng, hoặc bảo em quét dọn.",
                           "don-dep-canh-bao:%s:%s" % (ngay, cb[:40]), level="warn")
        except Exception as e:  # noqa: BLE001
            print("[tisa_don_dep] vòng dọn: %s: %s" % (type(e).__name__, e), file=sys.stderr)
        await asyncio.sleep(VONG_GIAY)


# ---------------------------------------------------------------- công cụ hub
MO_TA = (
    "Dọn tệp an toàn và quản lý dung lượng (thùng rác TISA, khôi phục được). DÙNG CÔNG CỤ NÀY mỗi khi chủ bảo xóa, dọn, "
    "bỏ tệp (ảnh, video làm hỏng, bản nháp, tệp thừa): KHÔNG dùng rm, del, Remove-Item, Delete trong Finder/Explorer "
    "(lệnh xóa của engine bị chặn \"Blocked by Policy\", và xóa thẳng thì không khôi phục được). "
    "op=quet [duong]: liệt kê tệp dọn được theo loại (bản nháp, tệp tạm, làm dở...) kèm dung lượng, không chuyển gì; "
    "đưa danh sách cho chủ xem trước khi dọn nếu chủ chưa nói rõ tệp nào. "
    "op=dua_vao_rac duong=[...] ly_do=...: chuyển tệp/thư mục vào thùng rác TISA (giữ 14 ngày rồi tự xóa hẳn). Tệp trong "
    "bộ não KHÔNG cần bật Quyền xóa; vùng bảo vệ (tư liệu gốc, thương hiệu, kỹ năng, sao lưu, bản đã chốt, dữ liệu huấn "
    "luyện/kiểm định) và tệp ngoài bộ não cần chủ bật Quyền xóa tệp. Công cụ tự bỏ qua tệp đang mở hoặc còn được tệp khác "
    "nhắc tới và nói lý do; chủ xác nhận vẫn dọn thì gọi lại với bo_qua_phu_thuoc=true. xoa_han_luon=true để xóa hẳn ngay "
    "(cần Quyền xóa đang bật). "
    "op=thung_rac: xem thùng rác. op=khoi_phuc id=[...] (mã mục hoặc mã việc): trả tệp về chỗ cũ. "
    "op=xoa_han id=[...] hoặc tat_ca=true: xóa hẳn khỏi thùng rác, cần Quyền xóa đang bật. "
    "op=danh_dau duong=[...] loai=goc|chinh_thuc|trung_gian|bo|nghien_cuu|tam|he_thong: ghi vòng đời tệp. Người làm việc "
    "nền đánh dấu bản nháp/bản bỏ là loai=bo (truyền viec=<mã việc>), sản phẩm chốt là chinh_thuc; việc xong TISA BOT tự "
    "dọn bản bỏ. op=dung_luong: dung lượng bộ não, ảnh/video, ổ đĩa còn trống, thùng rác, đã giải phóng. "
    "op=chinh_sach [dat={...}]: xem hoặc đổi chính sách tự dọn (chỉ đổi khi chủ bảo). op=nhat_ky: tệp đã dọn, khôi phục, "
    "xóa hẳn. Báo chủ con số thật công cụ trả về (số tệp, dung lượng, chỗ khôi phục)."
)


def _gon_kq(kq: dict) -> str:
    out = dict(kq)
    if "xong" in out:
        out["xong"] = [{"id": x.get("id"), "ten": x.get("ten") or x.get("ve"), "kich_thuoc": _dl(x.get("kich_thuoc"))}
                       if isinstance(x, dict) else x for x in out["xong"]][:100]
    if "tong" in out:
        out["tong"] = _dl(out["tong"])
    return json.dumps(out, ensure_ascii=False)[:12000]


def chay(a: dict, vault_root: str = "") -> str:
    a = a or {}
    op = str(a.get("op") or "").strip().lower()
    ghi_nho_nao(vault_root)

    def ds(k):
        v = a.get(k)
        if isinstance(v, str):
            v = [x for x in re.split(r"[\n]+", v) if x.strip()]
        return [str(x) for x in (v or [])]

    boi = str(a.get("boi") or "AI theo lời chủ")[:60]
    if op == "quet":
        kq = quet(str(a.get("duong") or ""), vault_root, int(a.get("gioi_han") or 80))
        if kq.get("ok"):
            for lo in kq["nhom"].values():
                lo["dung_luong"] = _dl(lo["dung_luong"])
                for t in lo["tep"]:
                    t["kich_thuoc"] = _dl(t["kich_thuoc"])
            kq["bao_ve_dung_luong"] = _dl(kq["bao_ve_dung_luong"])
        return json.dumps(kq, ensure_ascii=False)[:14000]
    if op in ("dua_vao_rac", "don", "xoa"):
        duong = ds("duong") or ds("paths")
        if not duong:
            return "LOI: cần duong=[đường dẫn tệp hoặc thư mục]."
        kq = dua_vao_rac(duong, ly_do=str(a.get("ly_do") or ""), boi=boi, vault_root=vault_root,
                         bo_qua_phu_thuoc=bool(a.get("bo_qua_phu_thuoc")), viec=str(a.get("viec") or ""),
                         xoa_han_luon=bool(a.get("xoa_han_luon")))
        if kq.get("ok"):
            kq["huong_dan"] = ("Đã vào Thùng rác TISA, khôi phục được trong %d ngày (op=khoi_phuc). Dung lượng ổ đĩa chỉ giải "
                               "phóng thật khi xóa hẳn (hết hạn, hoặc op=xoa_han khi chủ bật Quyền xóa)." % kq.get("giu_ngay", 14))
        return _gon_kq(kq) if kq.get("ok") else "LOI: " + kq.get("loi", "")
    if op == "khoi_phuc":
        ids = ds("id") or ds("ids")
        if not ids:
            return "LOI: cần id=[mã mục trong thùng rác, hoặc mã việc nền]."
        return _gon_kq(khoi_phuc(ids, boi=boi))
    if op == "thung_rac":
        tr = thung_rac()
        return json.dumps({"so_muc": tr["so_muc"], "dung_luong": _dl(tr["dung_luong"]),
                           "muc": [{"id": m["id"], "ten": m["ten"], "tu": m["goc"], "kich_thuoc": _dl(m.get("kich_thuoc")),
                                    "ly_do": m.get("ly_do"), "viec": m.get("viec"),
                                    "con_ngay": max(0, round((float(m.get("het_han") or 0) - time.time()) / 86400, 1))}
                                   for m in tr["muc"][:150]]}, ensure_ascii=False)[:14000]
    if op == "xoa_han":
        if _quyen_xoa_giay() <= 0:
            return ("LOI: Xóa hẳn cần chủ bật Quyền xóa tệp (Điều khiển của AI → Máy tính → Quyền xóa tệp), hoặc chủ tự bấm Xóa hẳn ở "
                    "trang Dọn dẹp (/tisa-don-dep/). Không cần thì để thùng rác tự xóa khi hết hạn.")
        ids = "tat_ca" if a.get("tat_ca") else ds("id") or ds("ids")
        if not ids:
            return "LOI: cần id=[...] hoặc tat_ca=true."
        kq = xoa_han(ids, boi=boi, ly_do=str(a.get("ly_do") or "chủ bảo xóa hẳn"))
        return json.dumps({"ok": True, "da_xoa": len(kq["xong"]), "giai_phong": _dl(kq["giai_phong"])}, ensure_ascii=False)
    if op == "danh_dau":
        return json.dumps(danh_dau(ds("duong") or ds("paths"), str(a.get("loai") or ""), viec=str(a.get("viec") or ""), boi=boi),
                          ensure_ascii=False)[:6000]
    if op == "dung_luong":
        kq = dung_luong(vault_root)
        for n in kq["nao"]:
            n["tong"], n["anh_video_am"] = _dl(n["tong"]), _dl(n["anh_video_am"])
            n["thu_muc_lon"] = [{"ten": x["ten"], "kich_thuoc": _dl(x["kich_thuoc"])} for x in n["thu_muc_lon"]]
        if "o_dia" in kq:
            kq["o_dia"] = {k: _dl(v) for k, v in kq["o_dia"].items()}
        kq["thung_rac"]["dung_luong"] = _dl(kq["thung_rac"]["dung_luong"])
        kq["da_giai_phong_30_ngay"] = _dl(kq["da_giai_phong_30_ngay"])
        return json.dumps(kq, ensure_ascii=False)[:8000]
    if op == "chinh_sach":
        dat = a.get("dat")
        if isinstance(dat, str):
            try:
                dat = json.loads(dat)
            except ValueError:
                dat = None
        cs = dat_chinh_sach(dat) if isinstance(dat, dict) and dat else chinh_sach()
        return json.dumps({"chinh_sach": cs, "quyen_xoa_con_giay": _quyen_xoa_giay(),
                           "giai_thich": {"tu_don": "bật/tắt tự dọn định kỳ", "don_sau_viec": "việc nền xong thì dọn bản nháp",
                                          "giu_thung_rac_ngay": "số ngày giữ trong thùng rác", "tam_sau_ngay": "tệp tạm quá bao nhiêu ngày thì dọn",
                                          "lam_tiep_sau_ngay": "thư mục làm dở quá bao nhiêu ngày thì dọn",
                                          "vung_don_them": "thư mục ngoài bộ não chủ cho dọn",
                                          "vung_bao_ve_them": "thư mục chủ khóa hẳn"}}, ensure_ascii=False)
    if op == "nhat_ky":
        nk = nhat_ky(int(a.get("gioi_han") or 40))
        return json.dumps({"da_giai_phong_30_ngay": _dl(da_giai_phong(30)),
                           "dong": [{"luc": time.strftime("%H:%M %d/%m", time.localtime(float(x.get("t") or 0))),
                                     "hanh_dong": x.get("hanh_dong"), "duong": x.get("duong") or x.get("mo_ta"),
                                     "kich_thuoc": _dl(x.get("kich_thuoc")), "ly_do": x.get("ly_do"), "boi": x.get("boi")}
                                    for x in nk]}, ensure_ascii=False)[:12000]
    return "LOI: op của tisa_don_dep: quet, dua_vao_rac, thung_rac, khoi_phuc, xoa_han, danh_dau, dung_luong, chinh_sach, nhat_ky."


def dang_ky_hub(add, vault_root=None) -> None:
    ghi_nho_nao(vault_root)

    async def _chay(args):
        return await asyncio.to_thread(chay, args or {}, str(vault_root or ""))

    add("tisa_don_dep", MO_TA, {
        "op": {"type": "string", "description": "quet | dua_vao_rac | thung_rac | khoi_phuc | xoa_han | danh_dau | dung_luong | chinh_sach | nhat_ky"},
        "duong": {"type": "array", "items": {"type": "string"}, "description": "đường dẫn tệp/thư mục (tuyệt đối, hoặc tương đối với bộ não); op=quet: một thư mục"},
        "ly_do": {"type": "string", "description": "vì sao dọn (ghi vào nhật ký)"},
        "id": {"type": "array", "items": {"type": "string"}, "description": "mã mục thùng rác hoặc mã việc nền (op=khoi_phuc, xoa_han)"},
        "tat_ca": {"type": "boolean", "description": "op=xoa_han: dọn sạch thùng rác"},
        "loai": {"type": "string", "description": "op=danh_dau: goc | chinh_thuc | trung_gian | bo | nghien_cuu | tam | he_thong"},
        "viec": {"type": "string", "description": "mã việc nền liên quan"},
        "bo_qua_phu_thuoc": {"type": "boolean", "description": "chủ đã xác nhận dọn dù tệp còn được nhắc ở nơi khác"},
        "xoa_han_luon": {"type": "boolean", "description": "xóa hẳn ngay, cần Quyền xóa đang bật"},
        "dat": {"type": "object", "description": "op=chinh_sach: các khóa cần đổi"},
        "gioi_han": {"type": "integer"},
    }, ["op"], _chay, effect="write")


# ---------------------------------------------------------------- trang /tisa-don-dep/
def gan(app) -> None:
    from fastapi import Request
    from fastapi.responses import HTMLResponse, JSONResponse
    globals()["Request"] = Request      # `from __future__ import annotations`: FastAPI đọc tên kiểu ở mức mô-đun

    async def body(request) -> dict:
        try:
            b = await request.json()
            return b if isinstance(b, dict) else {}
        except Exception:  # noqa: BLE001
            return {}

    @app.get("/tisa-don-dep/")
    async def _trang():
        p = ROOT / "dashboard" / "tisa-don-dep.html"
        try:
            return HTMLResponse(p.read_text(encoding="utf-8"), headers={"cache-control": "no-cache"})
        except OSError:
            return HTMLResponse("Thiếu trang Dọn dẹp", status_code=500)

    @app.get("/tisa-don-dep/api/trang-thai")
    async def _tt():
        def lam():
            return {"ok": True, "chinh_sach": chinh_sach(), "quyen_xoa_giay": _quyen_xoa_giay(), "thung_rac": thung_rac(),
                    "dung_luong": dung_luong(), "nhat_ky": list(reversed(nhat_ky(60))), "loai": LOAI}
        return JSONResponse(await asyncio.to_thread(lam))

    @app.post("/tisa-don-dep/api/chinh-sach")
    async def _cs(request: Request):
        return JSONResponse({"ok": True, "chinh_sach": dat_chinh_sach(await body(request))})

    @app.post("/tisa-don-dep/api/khoi-phuc")
    async def _kp(request: Request):
        b = await body(request)
        return JSONResponse(await asyncio.to_thread(khoi_phuc, [str(x) for x in b.get("id") or []], "chủ bấm trên trang"))

    @app.post("/tisa-don-dep/api/xoa-han")
    async def _xh(request: Request):
        # chủ tự bấm trên trang của mình: không cần công tắc Quyền xóa (công tắc đó dành cho AI)
        b = await body(request)
        ids = "tat_ca" if b.get("tat_ca") else [str(x) for x in b.get("id") or []]
        return JSONResponse(await asyncio.to_thread(xoa_han, ids, "chủ bấm trên trang", "chủ bấm Xóa hẳn"))

    @app.post("/tisa-don-dep/api/quet")
    async def _q(request: Request):
        b = await body(request)
        nao = str(b.get("duong") or "") or _nao_mac_dinh()
        return JSONResponse(await asyncio.to_thread(quet, nao, nao, 200))

    @app.post("/tisa-don-dep/api/don")
    async def _don(request: Request):
        b = await body(request)
        return JSONResponse(await asyncio.to_thread(dua_vao_rac, [str(x) for x in b.get("duong") or []],
                                                    "chủ chọn trên trang Dọn dẹp", "chủ bấm trên trang", "", False,
                                                    bool(b.get("bo_qua_phu_thuoc"))))

    @app.post("/tisa-don-dep/api/don-ngay")
    async def _dn():
        return JSONResponse(await asyncio.to_thread(vong_don))

    @app.on_event("startup")
    async def _bat_vong():
        if os.environ.get("TISA_BO_QUA_DON_DEP") == "1":
            return
        asyncio.get_running_loop().create_task(vong_nen())
