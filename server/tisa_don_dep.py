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

V4.69 (chủ duyệt bản yêu cầu "Quản trị và dọn dẹp dữ liệu dư thừa trong Second Brain", 15/12/2026)
==================================================================================================
6. Chỉ cách ly/xóa sau khi được duyệt ĐÚNG THẨM QUYỀN. Hai cách duyệt:
   - LUẬT DUYỆT SẴN: chủ duyệt một lần trên trang Dọn dẹp (tệp tạm quá hạn, dữ liệu làm dở quá hạn, bản bỏ của việc đã
     xong). Mục khớp luật được tự cách ly vào thùng rác. Chế độ "Duyệt tay hết" tắt mọi luật.
   - ĐỀ XUẤT CHỜ DUYỆT: mọi thứ khác (AI muốn dọn, bản nháp theo tên, tệp trùng lặp hoàn toàn) chỉ vào danh sách đề xuất
     kèm đường dẫn, dung lượng, lý do; chủ bấm Duyệt hoặc Giữ lại. AI KHÔNG tự duyệt được (trang Dọn dẹp chỉ chủ vào,
     nhân viên bị chặn; công cụ hub không có op duyệt). Công tắc Quyền xóa tệp là quyền có thời hạn chủ cấp: còn bật thì
     AI làm ngay.
7. XÓA HẲN khỏi ổ đĩa luôn chờ chủ duyệt (mục hết hạn giữ chỉ được liệt kê), trừ khi chủ bật luật tự xóa khi hết hạn.
8. SỔ BẢN CHÍNH THỨC: sản phẩm cuối của việc đã xong là chinh_thuc, việc còn chờ duyệt là cho_duyet. AI tra op=kiem_tra
   trước khi dùng lại tệp cũ: bản bị loại, chờ dọn, đã vào thùng rác thì không dùng làm tham chiếu; có bản chính thức
   mới hơn thì dùng bản đó.
9. Trạng thái: gốc, chính thức, chờ duyệt, trung gian, bị loại, huấn luyện, kiểm định, bằng chứng, tạm, hệ thống, chưa xác
   định (giữ nguyên). Cách ly xong thì so dung lượng bản trong thùng rác với bản gốc (kiểm khôi phục được).
"""
from __future__ import annotations

import asyncio
import hashlib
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
TEP_DE_XUAT = DIR / "de-xuat.json"          # đề xuất dọn chờ chủ duyệt + mục chủ bảo giữ lại
TEP_BAM = DIR / "bam.json"                  # dấu nội dung tệp (tìm tệp trùng), khóa theo đường dẫn + cỡ + giờ sửa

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
    # V4.69: luật duyệt sẵn. che_do "luat": mục khớp luật đang bật được tự cách ly; "duyet_tay": mọi thứ chờ chủ duyệt.
    "che_do": "luat",
    "luat_tam": True,               # tệp/thư mục tạm quá tam_sau_ngay
    "luat_lam_tiep": True,          # thư mục làm dở quá lam_tiep_sau_ngay
    "xoa_han_khi_het_han": False,   # tắt: mục hết hạn giữ trong thùng rác chờ chủ duyệt xóa hẳn
    "de_xuat_dinh_ky": True,        # vòng định kỳ rà bản nháp, tệp trùng, bản bị loại và lập danh sách đề xuất
    "luat_duyet": "",               # ai duyệt bộ luật, lúc nào (hệ thống ghi khi chủ lưu)
}
LUAT_KHOA = ("che_do", "tu_don", "don_sau_viec", "luat_tam", "luat_lam_tiep", "xoa_han_khi_het_han")
DE_XUAT_TOI_DA = 3000
TRUNG_TOI_THIEU = 100_000           # tệp nhỏ hơn mức này không tìm trùng
TRUNG_GIAY = 60.0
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
    "cho_duyet": "Sản phẩm chờ chủ duyệt (giữ nguyên tới khi duyệt)",
    "huan_luyen": "Dữ liệu huấn luyện (lưu riêng)",
    "kiem_dinh": "Dữ liệu và hồ sơ kiểm định (lưu riêng)",
    "nghien_cuu": "Bằng chứng thực nghiệm, nghiên cứu (lưu riêng)",
    "tam": "Cache, tệp tạm (theo thời hạn)",
    "he_thong": "Tệp hệ thống, kỹ năng, bộ nhớ, sao lưu (bảo toàn)",
    "khac": "Chưa xác định (giữ nguyên)",
}
BAO_VE = ("goc", "chinh_thuc", "cho_duyet", "huan_luyen", "kiem_dinh", "nghien_cuu", "he_thong")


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


def dat_chinh_sach(moi: dict, boi: str = "chủ") -> dict:
    with _khoa:
        cs = chinh_sach()
        for k, v in (moi or {}).items():
            if k not in MAC_DINH or k == "luat_duyet":
                continue
            if k == "che_do":
                if str(v) in ("luat", "duyet_tay"):
                    cs[k] = str(v)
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
        if any(k in LUAT_KHOA for k in (moi or {})):
            cs["luat_duyet"] = "%s, %s" % (str(boi or "chủ")[:40], time.strftime("%H:%M %d/%m/%Y"))
        _ghi_json(TEP_CS, cs)
    _nk({"hanh_dong": "chinh_sach", "mo_ta": "Đổi chính sách dọn dẹp: " + ", ".join(sorted((moi or {}).keys()))[:200]})
    return cs


def _luat(ten: str, cs: dict | None = None) -> bool:
    """Luật duyệt sẵn `ten` đang có hiệu lực (chế độ luật, công tắc tổng bật, luật đó bật)."""
    cs = cs or chinh_sach()
    return bool(cs.get("luat_duyet")) and cs.get("che_do") == "luat" and bool(cs.get("tu_don")) and bool(cs.get(ten))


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
_HL_RE = re.compile(r"(^|-)(huan-luyen|training|train|dataset|datasets|du-lieu-hoc|fine-tune|finetune|lora)(-|$)")
_KD_RE = re.compile(r"(^|-)(kiem-dinh|validation|validate|val|eval|evals|evaluation|benchmark|test-set|testset|ho-so-kiem-dinh)(-|$)")


def _loai_nc(a: str) -> tuple:
    """(loai, tên) của dữ liệu huấn luyện / kiểm định / bằng chứng theo tên đã bỏ dấu, ("", "") nếu không phải."""
    if _HL_RE.search(a):
        return "huan_luyen", "dữ liệu huấn luyện"
    if _KD_RE.search(a):
        return "kiem_dinh", "dữ liệu hoặc hồ sơ kiểm định"
    if _NC_RE.search(a):
        return "nghien_cuu", "bằng chứng thực nghiệm hoặc nghiên cứu"
    return "", ""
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
        # dấu AI tự ghi chỉ được BẢO VỆ thêm, không bao giờ làm tệp thành "dọn được" (chống AI tự mở đường dọn)
        if m and m.get("loai") in LOAI and (m["loai"] in BAO_VE or not _dau_cua_ai(m)):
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
        lnc, tnc = _loai_nc(a)
        if lnc:
            return {"loai": lnc, "bao_ve": True, "ly_do": "%s (%s)" % (tnc, x)}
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
    lnc, tnc = _loai_nc(goc_ten)
    if lnc:
        return {"loai": lnc, "bao_ve": True, "ly_do": "tên tệp là " + tnc}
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


def _dau_cua_ai(m: dict) -> bool:
    """Dấu vòng đời do AI tự ghi (op=danh_dau). Dấu cũ chưa có nguồn: của hệ thống nếu do một việc hoặc chủ ghi."""
    n = m.get("nguon")
    if n:
        return n == "ai"
    return not str(m.get("boi") or "").startswith(("việc ", "chủ"))


def danh_dau(duong: list, loai: str, viec: str = "", boi: str = "", nguon: str = "he_thong") -> dict:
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
            vd[k] = {"loai": loai, "viec": str(viec or "")[:40], "boi": str(boi or "")[:60], "t": time.time(),
                     "nguon": nguon if nguon in ("he_thong", "ai", "chu") else "ai"}
            xong.append(k)
        if len(vd) > VONG_DOI_TOI_DA:
            for k in sorted(vd, key=lambda x: float(vd[x].get("t") or 0))[: len(vd) - VONG_DOI_TOI_DA]:
                vd.pop(k, None)
        _ghi_json(TEP_VONG_DOI, vd)
    return {"ok": True, "da_danh_dau": xong, "bo_qua": bo, "loai": loai}


def _bo_dau(ds: list) -> None:
    with _khoa:
        vd = _vong_doi()
        for k in ds:
            vd.pop(_khoa_duong(k), None)
        _ghi_json(TEP_VONG_DOI, vd)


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


_TU_TEN = re.compile(r"[^\s\"'<>()\[\]{}\\/|`=,;:?#&*]+")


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
    # tên không có dấu cách/dấu ngăn: tách từ trong tài liệu rồi tra bảng (nhanh với hàng trăm ứng viên); tên có dấu cách
    # hoặc đường dẫn tương đối: so bằng mẫu
    don = {t for t in tim if _TU_TEN.fullmatch(t)}
    kho = [t for t in tim if t not in don]
    mau = re.compile("|".join(re.escape(t) for t in sorted(kho, key=len, reverse=True))) if kho else None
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
            gap = {t for t in _TU_TEN.findall(noi) if t in don} if don else set()
            if mau is not None:
                gap |= set(mau.findall(noi))
            for m in gap:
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
                bo_qua_phu_thuoc: bool = False, viec: str = "", xoa_han_luon: bool = False, chi_kiem: bool = False,
                ly_do_theo: dict | None = None, phu_thuoc_giay: float = PHU_THUOC_GIAY, can_kiem_het: bool = False) -> dict:
    """Chuyển tệp/thư mục vào thùng rác TISA. Trả {ok, xong:[...], bo_qua:[...], tong}.
    chi_kiem=True: chạy đủ mọi kiểm tra rồi dừng, trả {se_chuyen:[...], bo_qua, thong_tin} (không chuyển gì).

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
                r, h = phu_thuoc(ds, nao, giay=phu_thuoc_giay)
                dung.update(r)
                het = het and h
        moi = []
        for k in con:
            if k in dung:
                bo.append({"duong": k, "ly_do": "còn được nhắc trong %s (có thể đang dùng). Chủ xác nhận vẫn dọn thì gọi lại với bo_qua_phu_thuoc=true" % dung[k]})
            elif (tu_dong or can_kiem_het) and not het and os.path.isfile(k):
                bo.append({"duong": k, "ly_do": "bộ não quá lớn, chưa kiểm hết chỗ nhắc tới tệp; để lại cho an toàn"})
            else:
                moi.append(k)
        con = moi
    if chi_kiem:
        return {"ok": True, "se_chuyen": con, "bo_qua": bo, "thong_tin": {k: thong_tin[k][0] for k in con}}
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
               "loai": pl["loai"], "ly_do": str((ly_do_theo or {}).get(k) or ly_do or pl["ly_do"] or "")[:300], "boi": str(boi or "")[:60],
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
            # kiểm khôi phục được: bản trong thùng rác phải đủ như bản gốc lúc chuyển
            kt_moi = _kich_thuoc(Path(dich)) if os.path.lexists(dich) else -1
            muc["kiem_khoi_phuc"] = "ok" if kt_moi == kt else "lệch dung lượng (%s / %s)" % (kt_moi, kt)
            if muc["kiem_khoi_phuc"] != "ok":
                _nk({"hanh_dong": "canh_bao", "duong": that, "mo_ta": "bản trong thùng rác lệch dung lượng với bản gốc", "id": ma})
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


# ---------------------------------------------------------------- đề xuất chờ duyệt (V4.69)
def _doc_dx() -> dict:
    d = _doc_json(TEP_DE_XUAT, {})
    if not isinstance(d, dict):
        d = {}
    if not isinstance(d.get("cho"), list):
        d["cho"] = []
    if not isinstance(d.get("giu"), dict):
        d["giu"] = {}
    return d


def de_xuat(muc: list, nguon: str, boi: str = "", viec: str = "") -> dict:
    """Thêm đề xuất dọn chờ chủ duyệt. muc: [(đường dẫn, lý do)]. Bỏ qua tệp không còn, vùng cấm, vùng bảo vệ, và tệp chủ
    đã bảo giữ lại. Không chuyển gì."""
    them, tong_moi = 0, 0
    vd = _vong_doi()
    with _giu_khoa():
        d = _doc_dx()
        theo = {x.get("duong"): x for x in d["cho"]}
        for mm in muc or []:
            duong, ly_do = mm[0], mm[1]
            giu_ban = _khoa_duong(mm[2]) if len(mm) > 2 and mm[2] else ""
            k = _khoa_duong(duong)
            if not os.path.lexists(k) or k in d["giu"] or _cam(k):
                continue
            pl = phan_loai(k, vd)
            if pl["bao_ve"]:
                continue
            kt = _kich_thuoc(Path(k))
            if k in theo:
                theo[k].update({"ly_do": str(ly_do or theo[k].get("ly_do") or "")[:300], "kich_thuoc": kt,
                                "sua": _moi_nhat(Path(k)), "giu": giu_ban or theo[k].get("giu") or ""})
                continue
            x = {"id": uuid.uuid4().hex[:10], "duong": k, "ten": os.path.basename(k), "kich_thuoc": kt,
                 "thu_muc": os.path.isdir(k) and not os.path.islink(k), "loai": pl["loai"],
                 "ly_do": str(ly_do or pl["ly_do"] or "")[:300], "nguon": nguon, "boi": str(boi or "")[:60],
                 "viec": str(viec or "")[:40], "nao": nao_cua(k), "t": time.time(), "sua": _moi_nhat(Path(k)), "giu": giu_ban}
            d["cho"].append(x)
            theo[k] = x
            them += 1
            tong_moi += kt
        d["cho"] = d["cho"][-DE_XUAT_TOI_DA:]
        _ghi_json(TEP_DE_XUAT, d)
        tong = len(d["cho"])
    if them:
        _nk({"hanh_dong": "de_xuat", "mo_ta": "%d đề xuất dọn mới (%s), nguồn %s" % (them, _dl(tong_moi), nguon),
             "kich_thuoc": tong_moi, "boi": boi, "viec": viec})
    return {"them": them, "dung_luong_moi": tong_moi, "tong": tong}


def ds_de_xuat() -> list:
    """Đề xuất còn chờ (bỏ những tệp đã không còn trên đĩa)."""
    with _giu_khoa():
        d = _doc_dx()
        con = [x for x in d["cho"] if os.path.lexists(str(x.get("duong") or ""))]
        if len(con) != len(d["cho"]):
            d["cho"] = con
            _ghi_json(TEP_DE_XUAT, d)
    return con


def duyet_de_xuat(ids, boi: str = "chủ") -> dict:
    """Chủ duyệt: đưa các đề xuất (ids hoặc "tat_ca") vào thùng rác TISA. Chạy lại đủ kiểm tra an toàn lúc duyệt, một lượt
    chung cho cả đợt; chưa kiểm hết chỗ còn dùng tệp thì để lại tệp đó."""
    ds = ds_de_xuat()
    chon_ma = None if ids == "tat_ca" else {str(x) for x in ids or [] if str(x or "").strip()}
    chon = [x for x in ds if chon_ma is None or x["id"] in chon_ma]
    xong, bo = [], []
    theo_viec: dict = {}
    for x in chon:
        # tệp đã đổi sau khi đề xuất (vd bản cuối mới ghi đè đúng chỗ đó), hoặc bản giữ không còn giống: không chuyển
        k = x["duong"]
        doi = ""
        if "sua" in x and (_kich_thuoc(Path(k)) != int(x.get("kich_thuoc") or 0) or abs(_moi_nhat(Path(k)) - float(x["sua"] or 0)) > 2):
            doi = "tệp đã đổi sau khi đề xuất, không chuyển (lần rà sau sẽ đề xuất lại nếu vẫn thừa)"
        elif x.get("giu"):
            try:
                if not os.path.isfile(x["giu"]) or _bam_tep(x["giu"]) != _bam_tep(k):
                    doi = "bản giữ lại không còn hoặc không còn giống hệt, không chuyển"
            except OSError:
                doi = "không đọc được để so với bản giữ lại, không chuyển"
        if doi:
            bo.append({"id": x["id"], "duong": k, "ly_do": doi})
            continue
        theo_viec.setdefault(str(x.get("viec") or ""), []).append(x)
    for viec, nhom in theo_viec.items():
        theo_duong = {_khoa_duong(x["duong"]): x for x in nhom}
        kq = dua_vao_rac([x["duong"] for x in nhom], boi=boi, viec=viec, phu_thuoc_giay=180, can_kiem_het=True,
                         ly_do_theo={k: "chủ duyệt đề xuất: " + str(x.get("ly_do") or "") for k, x in theo_duong.items()})
        for m in kq.get("xong") or []:
            x = theo_duong.get(_khoa_duong(m["goc"]))
            xong.append(dict(m, de_xuat=x["id"] if x else ""))
        for b in kq.get("bo_qua") or []:
            x = theo_duong.get(_khoa_duong(b.get("duong") or ""))
            if x:
                bo.append({"id": x["id"], "duong": x["duong"], "ly_do": b.get("ly_do") or "không chuyển được"})
    da = {m["de_xuat"] for m in xong}
    loi = {b["id"]: b["ly_do"] for b in bo}
    with _giu_khoa():
        d = _doc_dx()
        moi = []
        for x in d["cho"]:
            if x.get("id") in da:
                continue
            if x.get("id") in loi:
                x["loi_lan_duyet"] = str(loi[x["id"]])[:200]
            moi.append(x)
        d["cho"] = moi
        _ghi_json(TEP_DE_XUAT, d)
    if chon:
        _nk({"hanh_dong": "duyet_de_xuat", "mo_ta": "duyệt %d đề xuất: %d vào thùng rác, %d để lại" % (len(chon), len(xong), len(bo)),
             "kich_thuoc": sum(int(m.get("kich_thuoc") or 0) for m in xong), "boi": boi})
    return {"ok": True, "xong": xong, "bo_qua": bo, "tong": sum(int(m.get("kich_thuoc") or 0) for m in xong)}


def giu_lai(ids, boi: str = "chủ") -> dict:
    """Chủ bảo giữ lại: bỏ khỏi đề xuất và không đề xuất lại tệp đó nữa."""
    chon_ma = {str(x) for x in ids or [] if str(x or "").strip()}
    n = 0
    with _giu_khoa():
        d = _doc_dx()
        moi = []
        for x in d["cho"]:
            if x.get("id") in chon_ma:
                d["giu"][x["duong"]] = time.time()
                n += 1
            else:
                moi.append(x)
        d["cho"] = moi
        if len(d["giu"]) > 20000:
            for k in sorted(d["giu"], key=lambda z: d["giu"][z])[: len(d["giu"]) - 20000]:
                d["giu"].pop(k, None)
        _ghi_json(TEP_DE_XUAT, d)
    if n:
        _nk({"hanh_dong": "giu_lai", "mo_ta": "chủ giữ lại %d mục, không đề xuất lại" % n, "boi": boi})
    return {"ok": True, "giu": n}


def cho_xoa_han() -> list:
    """Mục thùng rác đã hết hạn giữ mà chưa được duyệt xóa hẳn."""
    bay_gio = time.time()
    return [m for m in _so_rac() if float(m.get("het_han") or 0) <= bay_gio]


# ---------------------------------------------------------------- tệp trùng lặp hoàn toàn (V4.69)
def _bam_tep(k: str) -> str:
    h = hashlib.blake2b(digest_size=20)
    with open(k, "rb") as fh:
        while True:
            b = fh.read(1 << 20)
            if not b:
                break
            h.update(b)
    return h.hexdigest()


def trung_lap(nao: str, giay: float = TRUNG_GIAY) -> list:
    """[(bản trùng, bản giữ)] của ảnh/video/âm thanh trùng NỘI DUNG hoàn toàn trong một bộ não. Bản giữ: bản trong vùng
    bảo vệ, rồi bản đã chốt, rồi bản cũ nhất. Bản trong vùng bảo vệ không bao giờ là bản trùng để dọn."""
    het = time.time() + giay
    theo_co: dict = {}
    for dp, dn, fn in os.walk(nao):
        dn[:] = [d for d in dn if not d.startswith(".")]
        for f in fn:
            if not f.lower().endswith(DUOI_PHUONG_TIEN):
                continue
            k = os.path.join(dp, f)
            try:
                st = os.lstat(k)
            except OSError:
                continue
            if os.path.islink(k) or st.st_size < TRUNG_TOI_THIEU or st.st_size > 4e9:
                continue
            if any(re.fullmatch(r"(\d+-)?attachments?", _ascii(x)) for x in re.split(r"[\\/]+", os.path.relpath(dp, nao))):
                continue    # ảnh đính kèm của hội thoại: lịch sử chat còn trỏ tới, không tìm trùng ở đây
            theo_co.setdefault(st.st_size, []).append((_khoa_duong(k), st.st_mtime))
    bam_cu = _doc_json(TEP_BAM, {})
    bam_cu = bam_cu if isinstance(bam_cu, dict) else {}
    bam_moi: dict = {}
    theo_bam: dict = {}
    for co, ds in theo_co.items():
        if len(ds) < 2:
            continue
        for k, mt in ds:
            khoa = "%s|%d|%d" % (k, co, int(mt))
            h = bam_cu.get(khoa)
            if not h:
                if time.time() > het:
                    continue
                try:
                    h = _bam_tep(k)
                except OSError:
                    continue
            bam_moi[khoa] = h
            theo_bam.setdefault(h, []).append((k, mt))
    try:
        _ghi_json(TEP_BAM, dict(list({**{x: y for x, y in bam_cu.items() if not x.startswith(_khoa_duong(nao))}, **bam_moi}.items())[-60000:]))
    except OSError:
        pass
    vd = _vong_doi()
    out = []
    for h, ds in theo_bam.items():
        if len(ds) < 2:
            continue
        pl = {k: phan_loai(k, vd) for k, _mt in ds}
        xep = sorted(ds, key=lambda x: (not pl[x[0]]["bao_ve"], pl[x[0]]["loai"] in ("tam", "trung_gian", "bo"), x[1]))
        giu = xep[0][0]
        if pl[giu]["loai"] in ("tam", "trung_gian", "bo"):
            continue        # bản giữ cũng là nháp/tạm: không đề xuất bản nào, kẻo mất cả hai
        for k, _mt in xep[1:]:
            if not pl[k]["bao_ve"]:
                out.append((k, giu))
    return out


# ---------------------------------------------------------------- sổ bản chính thức, kiểm tra trước khi dùng (V4.69)
def danh_dau_trang_thai(k: str, vd: dict, so_rac: list | None = None, dx: list | None = None) -> dict:
    """Trạng thái một tệp để AI biết có được dùng làm nguồn/tham chiếu không."""
    if not os.path.lexists(k):
        for m in so_rac if so_rac is not None else _so_rac():
            if _khoa_duong(m.get("goc") or "") == k:
                return {"trang_thai": "da_loai", "dung_duoc": False,
                        "ghi_chu": "đã vào Thùng rác TISA ngày %s (%s): bản bị loại, không dùng làm tham chiếu"
                                   % (time.strftime("%d/%m", time.localtime(float(m.get("t") or 0))), m.get("ly_do") or "")}
        return {"trang_thai": "khong_co", "dung_duoc": False, "ghi_chu": "không có trên đĩa"}
    for x in dx if dx is not None else ds_de_xuat():
        if x.get("duong") == k:
            return {"trang_thai": "cho_don", "dung_duoc": False,
                    "ghi_chu": "đang trong danh sách đề xuất dọn (%s): không dùng làm tham chiếu" % (x.get("ly_do") or "")}
    m = vd.get(k) or {}
    pl = phan_loai(k, vd)
    lo = pl["loai"]
    if m.get("loai") == "bo":
        return {"trang_thai": "bi_loai", "dung_duoc": False, "ghi_chu": "người làm đã ghi là bản bỏ: không dùng"}
    if lo == "chinh_thuc":
        return {"trang_thai": "chinh_thuc", "dung_duoc": True, "ghi_chu": "bản chính thức đã duyệt"}
    if lo == "cho_duyet":
        return {"trang_thai": "cho_duyet", "dung_duoc": False,
                "ghi_chu": "sản phẩm còn chờ chủ duyệt: chỉ dùng khi chủ cho phép hoặc khi đang làm tiếp đúng việc đó"}
    if lo == "trung_gian":
        return {"trang_thai": "trung_gian", "dung_duoc": False, "ghi_chu": "bản trung gian/nháp (%s): không dùng làm bản chính" % pl["ly_do"]}
    if lo == "tam":
        return {"trang_thai": "tam", "dung_duoc": False, "ghi_chu": "tệp tạm: không dùng làm nguồn"}
    if lo in ("goc", "he_thong", "huan_luyen", "kiem_dinh", "nghien_cuu"):
        return {"trang_thai": lo, "dung_duoc": True, "ghi_chu": LOAI[lo]}
    return {"trang_thai": "chua_xac_dinh", "dung_duoc": None, "ghi_chu": "chưa xác định trạng thái: hỏi chủ nếu định dùng làm bản chính"}


def kiem_tra(duong: list, vault_root: str = "") -> list:
    """Trước khi dùng lại tệp cũ: trạng thái từng tệp + bản chính thức mới hơn cùng tên gốc (nếu có)."""
    vd = _vong_doi()
    so, dx = _so_rac(), ds_de_xuat()
    out = []
    for d in duong or []:
        p = Path(str(d).strip()).expanduser()
        if not p.is_absolute() and vault_root:
            p = Path(vault_root) / p
        k = _khoa_duong(p)
        tt = danh_dau_trang_thai(k, vd, so, dx)
        # bản chính thức mới hơn của cùng một món (cùng thư mục, cùng đuôi, cùng tên gốc khi bỏ đuôi phiên bản)
        g = _goc_phien_ban(os.path.basename(k)) or os.path.splitext(os.path.basename(k))[0].lower()
        thu_muc, duoi = os.path.dirname(k), os.path.splitext(k)[1].lower()
        moi = []
        for x, m in vd.items():
            if m.get("loai") == "chinh_thuc" and x != k and os.path.dirname(x) == thu_muc and \
                    os.path.splitext(x)[1].lower() == duoi and os.path.exists(x):
                gx = _goc_phien_ban(os.path.basename(x)) or os.path.splitext(os.path.basename(x))[0].lower()
                if gx == g:
                    moi.append((float(m.get("t") or 0), x))
        if moi:
            tt["ban_chinh_thuc_moi"] = sorted(moi)[-1][1]
            if tt["trang_thai"] != "chinh_thuc" or sorted(moi)[-1][0] > float((vd.get(k) or {}).get("t") or 0):
                tt["ghi_chu"] += "; có bản chính thức khác của cùng món: dùng %s" % tt["ban_chinh_thuc_moi"]
        out.append(dict(tt, duong=k))
    return out


def ban_chinh_thuc(tim: str = "", vault_root: str = "", gioi_han: int = 100) -> list:
    """Sổ bản chính thức (và bản chờ duyệt) trong bộ não, lọc theo từ khóa trong đường dẫn."""
    vd = _vong_doi()
    nao = _khoa_duong(vault_root) if vault_root else ""
    tu = _ascii(str(tim or "")).lower().strip()
    out = []
    for k, m in vd.items():
        if m.get("loai") not in ("chinh_thuc", "cho_duyet") or not os.path.exists(k):
            continue
        if nao and not _trong(k, nao):
            continue
        if tu and tu not in _ascii(k).lower():
            continue
        out.append({"duong": k, "trang_thai": m["loai"], "viec": m.get("viec") or "", "boi": m.get("boi") or "",
                    "luc": time.strftime("%d/%m/%Y", time.localtime(float(m.get("t") or 0)))})
    out.sort(key=lambda x: x["duong"])
    return out[: max(1, int(gioi_han or 100))]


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


def _thoi_diem(v):
    """Giờ (giây) từ số hoặc chuỗi ISO; None nếu không đọc được."""
    if v in (None, ""):
        return None
    try:
        return float(v)
    except (TypeError, ValueError):
        pass
    try:
        from datetime import datetime
        d = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
        return d.timestamp()
    except (TypeError, ValueError):
        return None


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
        vd0 = _vong_doi()
        ds_cuoi = sorted(k for k in cuoi if os.path.isfile(k) and k.lower().endswith(DUOI_PHUONG_TIEN))
        if status == "done":
            danh_dau(ds_cuoi, "chinh_thuc", viec=tid, boi="việc " + tid)
        else:   # việc chờ duyệt: không hạ bản đã chính thức xuống "chờ duyệt"
            danh_dau([k for k in ds_cuoi if (vd0.get(k) or {}).get("loai") != "chinh_thuc"], "cho_duyet", viec=tid, boi="việc " + tid)
    # chỉ ảnh, video, âm thanh, tệp tạm (và thư mục người làm tự ghi là bản bỏ); tên còn nhắc trong báo cáo thì giữ
    bo = {k: v for k, v in bo.items()
          if k not in cuoi and os.path.lexists(k)
          and (os.path.isdir(k) and v.startswith("người làm") or k.lower().endswith(DUOI_PHUONG_TIEN + DUOI_TAM))
          and (v.startswith("người làm") or os.path.basename(k) not in nhac_ten)}
    vd = _vong_doi()
    bo = {k: v for k, v in bo.items() if not phan_loai(k, vd)["bao_ve"]}   # bản đã chốt, tư liệu gốc: bỏ qua lặng lẽ
    if not bo:
        return ""
    # tệp có từ trước khi việc bắt đầu (vd tệp của chủ bị ghi nhầm vào [[BO ...]]) không bao giờ tự dọn: chỉ đề xuất
    bd = _thoi_diem(task.get("created_at"))
    khac_nguon = {k: v for k, v in bo.items() if bd is None or _moi_nhat(Path(k)) < bd - 5}
    bo = {k: v for k, v in bo.items() if k not in khac_nguon}
    if khac_nguon:
        de_xuat([(k, v + " (tệp có từ trước việc này nên chờ anh duyệt)") for k, v in sorted(khac_nguon.items())],
                 "sau_viec", boi="việc " + tid, viec=tid)
    if not bo:
        if khac_nguon:
            return ("🧹 Có %d tệp người làm ghi là bản bỏ nhưng có từ trước việc này (%s): đã đưa vào đề xuất chờ anh duyệt ở trang "
                    "Dọn dẹp, chưa chuyển gì." % (len(khac_nguon), _dl(sum(_kich_thuoc(Path(k)) for k in khac_nguon))))
        return ""
    tong = sum(_kich_thuoc(Path(k)) for k in bo)
    if status == "review":
        danh_dau(sorted(bo), "trung_gian", viec=tid, boi="việc " + tid)
        if _luat("don_sau_viec", cs):
            return ("🧹 Có %d tệp nháp/bản bị thay (%s). Anh duyệt việc xong, TISA BOT đưa chúng vào Thùng rác TISA theo luật anh "
                    "đã duyệt sẵn (khôi phục được %d ngày)." % (len(bo), _dl(tong), cs["giu_thung_rac_ngay"]))
        return ("🧹 Có %d tệp nháp/bản bị thay (%s). Anh duyệt việc xong, chúng vào danh sách đề xuất dọn ở trang Dọn dẹp để anh duyệt."
                % (len(bo), _dl(tong)))
    if not _luat("don_sau_viec", cs):
        de_xuat(sorted(bo.items()), "sau_viec", boi="việc " + tid, viec=tid)
        return ("🧹 Có %d tệp nháp/bản bị thay (%s) chờ anh duyệt dọn ở trang Dọn dẹp (/tisa-don-dep/ → Đề xuất chờ duyệt)."
                % (len(bo), _dl(tong)))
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
    dong = ("🧹 Theo luật anh đã duyệt, đã đưa %d tệp nháp/bản bị thay (%s) vào Thùng rác TISA, giữ %d ngày%s. Sản phẩm cuối giữ "
            "nguyên và đã ghi vào sổ bản chính thức." % (len(xong), _dl(tong), cs["giu_thung_rac_ngay"],
                                                       " rồi tự xóa hẳn" if _luat("xoa_han_khi_het_han", cs) else ", hết hạn thì chờ anh duyệt xóa hẳn"))
    if bo_qua:
        dong += " Để lại %d tệp vì còn được dùng hoặc thuộc vùng bảo vệ." % len(bo_qua)
    dong += " Cần lấy lại: nhắn \"khôi phục tệp đã dọn của việc %s\" hoặc mở trang Dọn dẹp." % tid
    return dong


# ---------------------------------------------------------------- vòng tự dọn định kỳ
def _ap_luat_hay_de_xuat(ds: list, luat: str, ly_do: str, tom_khoa: str, tom: dict, cs: dict, viec: str = "") -> None:
    """Mục khớp luật đang bật: cách ly ngay (tự động). Luật tắt hoặc chế độ duyệt tay: vào đề xuất chờ chủ duyệt."""
    if not ds:
        return
    if _luat(luat, cs):
        kq = dua_vao_rac(ds, ly_do=ly_do, boi="tự dọn theo luật đã duyệt", tu_dong=True, viec=viec)
        tom[tom_khoa] += kq["xong"]
        tom["bo_qua"] += len(kq["bo_qua"])
    else:
        tom["de_xuat_moi"] += de_xuat([(k, ly_do) for k in ds], "dinh_ky", boi="rà định kỳ", viec=viec)["them"]


_NHAP_RO_RE = re.compile(r"(^|-)(draft|drafts|test|old|reject|rejected|preview)(-|$)")   # chữ Việt so CÓ DẤU (_NHAP_VN_RE)


def _nhap_ro_rang(nao: str, cs: dict) -> list:
    """[(đường dẫn, lý do)] ảnh/video/âm thanh rõ là bản nháp, đã cũ hơn tam_sau_ngay: tên có chữ nháp/thử/cũ/lỗi, hoặc là
    phiên bản vN khi cùng thư mục có phiên bản cao hơn của cùng món. Tài liệu (zip, pptx, pdf...) không đề xuất theo tên."""
    out = []
    vd = _vong_doi()
    moc = time.time() - cs["tam_sau_ngay"] * 86400
    for dp, dn, fn in os.walk(nao):
        dn[:] = [d for d in dn if not d.startswith(".")]
        if _khoa_duong(dp) != _khoa_duong(nao) and phan_loai(dp, vd, de_duyet=True)["bao_ve"]:
            dn[:] = []
            continue
        ban: dict = {}
        for f in fn:
            m = re.search(r"(?:^|[-_ .])v(\d{1,3})$", os.path.splitext(f)[0], re.I)
            if m and f.lower().endswith(DUOI_PHUONG_TIEN):
                g = (_goc_phien_ban(f), os.path.splitext(f)[1].lower())
                ban.setdefault(g, []).append((int(m.group(1)), f))
        for f in fn:
            if not f.lower().endswith(DUOI_PHUONG_TIEN):
                continue
            k = os.path.join(dp, f)
            try:
                if os.stat(k).st_mtime > moc:
                    continue
            except OSError:
                continue
            pl = phan_loai(k, vd)
            if pl["bao_ve"]:
                continue
            stem = os.path.splitext(f)[0]
            ten_vn = re.sub(r"[-_.]+", " ", unicodedata.normalize("NFC", stem.lower()))
            if _NHAP_RO_RE.search(_ascii(stem)) or _NHAP_VN_RE.search(ten_vn):
                out.append((k, "tên tệp là bản nháp, bản thử hoặc bản cũ"))
                continue
            m = re.search(r"(?:^|[-_ .])v(\d{1,3})$", stem, re.I)
            if m:
                cung = ban.get((_goc_phien_ban(f), os.path.splitext(f)[1].lower())) or []
                cao = max(cung)
                if cao[0] > int(m.group(1)):
                    out.append((k, "phiên bản cũ, cùng thư mục đã có %s" % cao[1]))
    return out


def _vong_mot_nao(nao: str, cs: dict, tom: dict, bay_gio: float, chi_xem: bool) -> None:
    if not os.path.isdir(nao):
        return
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
        return
    _ap_luat_hay_de_xuat(ung_tam, "luat_tam", "tệp tạm quá %d ngày" % cs["tam_sau_ngay"], "tam", tom, cs)
    _ap_luat_hay_de_xuat(ung_lt, "luat_lam_tiep", "dữ liệu làm dở không đụng tới quá %d ngày" % cs["lam_tiep_sau_ngay"],
                         "lam_tiep", tom, cs)
    # rà định kỳ, CHỈ lập đề xuất: bản nháp theo tên đã cũ, bản người làm ghi bỏ còn sót, tệp trùng hoàn toàn
    if cs["de_xuat_dinh_ky"]:
        nhap_ds: list = []
        try:
            nhap_ds = _nhap_ro_rang(nao, cs)
            tom["de_xuat_moi"] += de_xuat(nhap_ds, "dinh_ky", boi="rà định kỳ")["them"]
        except Exception as e:  # noqa: BLE001
            print("[tisa_don_dep] rà bản nháp: %s: %s" % (type(e).__name__, e), file=sys.stderr)
        bo_sot = [(k, "người làm đã ghi là bản bỏ") for k, m in _vong_doi().items()
                  if m.get("loai") == "bo" and _trong(k, nao) and os.path.lexists(k)
                  and bay_gio - float(m.get("t") or bay_gio) > 86400]
        tom["de_xuat_moi"] += de_xuat(bo_sot, "dinh_ky", boi="rà định kỳ")["them"]
        try:
            tl = trung_lap(nao)
            # bản chép đang được trang/tài liệu của một dự án dùng thì không đề xuất (dọn đi là hỏng dự án đó)
            dung, het = phu_thuoc([k for k, _g in tl], nao, giay=180) if tl else ({}, True)
            tl = [(k, g) for k, g in tl if k not in dung] if het else []   # chưa kiểm hết chỗ dùng: lượt này không đề xuất
            dang_dx = {x["duong"] for x in ds_de_xuat()} | {_khoa_duong(k) for k, _l in nhap_ds}
            tl = [(k, g) for k, g in tl if g not in dang_dx]                 # bản giữ đang chờ dọn: không đề xuất bản kia
            tom["trung_lap"] += len(tl)
            tom["de_xuat_moi"] += de_xuat([(k, "trùng nội dung hoàn toàn với " + os.path.relpath(g, nao), g) for k, g in tl],
                                          "trung_lap", boi="rà định kỳ")["them"]
        except Exception as e:  # noqa: BLE001
            print("[tisa_don_dep] tìm trùng: %s: %s" % (type(e).__name__, e), file=sys.stderr)


def _vong_viec(tf, cs: dict, tom: dict) -> None:
    if tf is None:
        return
    theo_viec: dict = {}
    len_chot: list = []
    for k, m in _vong_doi().items():
        if not m.get("viec") or not os.path.exists(k):
            continue
        if m.get("loai") == "trung_gian" and not _dau_cua_ai(m):   # chỉ dấu do sau_viec ghi
            theo_viec.setdefault(m["viec"], []).append(k)
        elif m.get("loai") == "cho_duyet":
            len_chot.append((m["viec"], k))
    trang: dict = {}

    def tt(tid):
        if tid not in trang:
            try:
                t = tf.store.get(tid)
            except Exception:  # noqa: BLE001
                t = None
            trang[tid] = str((t or {}).get("status") or "")
        return trang[tid]
    for tid, ds in theo_viec.items():
        if tt(tid) == "done":
            _ap_luat_hay_de_xuat(ds, "don_sau_viec", "bản nháp của việc đã duyệt xong", "trung_gian_viec", tom, cs, viec=tid)
        elif tt(tid) == "archived":     # việc bị xóa: không coi là đã duyệt, chủ quyết từng tệp
            tom["de_xuat_moi"] += de_xuat([(k, "bản nháp của việc đã bị xóa khỏi bảng việc") for k in ds], "dinh_ky",
                                          boi="rà định kỳ", viec=tid)["them"]
            _bo_dau(ds)
    chot, huy = {}, []
    for tid, k in len_chot:
        if tt(tid) == "done":
            chot.setdefault(tid, []).append(k)
        elif tt(tid) == "archived":
            huy.append(k)
    for tid, ds in chot.items():
        danh_dau(ds, "chinh_thuc", viec=tid, boi="việc %s được duyệt" % tid)
    if huy:
        _bo_dau(huy)        # sản phẩm của việc bị xóa: không thành chính thức, trạng thái chưa xác định


def vong_don(chi_xem: bool = False) -> dict:
    """Một lượt rà định kỳ: mục khớp luật duyệt sẵn thì cách ly vào thùng rác, còn lại lập đề xuất chờ chủ duyệt (bản nháp
    theo tên, bản bị loại, tệp trùng hoàn toàn); xóa hẳn mục hết hạn chỉ khi chủ bật luật đó; kiểm dung lượng.
    chi_xem=True thì chỉ liệt kê ứng viên của luật tạm/làm dở, không chuyển, không đề xuất gì."""
    cs = chinh_sach()
    tom = {"het_han": {}, "tam": [], "lam_tiep": [], "trung_gian_viec": [], "canh_bao": [], "bo_qua": 0,
           "de_xuat_moi": 0, "cho_xoa_han": [], "trung_lap": 0}
    if not chi_xem:
        if _luat("xoa_han_khi_het_han", cs):
            tom["het_han"] = xoa_han(None, boi="tự xóa hẳn theo luật đã duyệt", het_han=True)
        else:
            tom["cho_xoa_han"] = [m["id"] for m in cho_xoa_han()]
    bay_gio = time.time()
    for nao in cac_nao():
        try:
            _vong_mot_nao(nao, cs, tom, bay_gio, chi_xem)
        except Exception as e:  # noqa: BLE001  một bộ não lỗi (đĩa đầy, quyền...) không làm dừng cả lượt
            print("[tisa_don_dep] rà %s: %s: %s" % (nao, type(e).__name__, e), file=sys.stderr)
    # việc nền: chủ đã duyệt xong (done/archived) thì bản trung gian theo luật hoặc vào đề xuất; bản chờ duyệt thành chính thức
    if not chi_xem:
        try:
            import tasks as _tasks
            tf = _tasks.current()
        except Exception:  # noqa: BLE001
            tf = None
        try:
            _vong_viec(tf, cs, tom)
        except Exception as e:  # noqa: BLE001
            print("[tisa_don_dep] rà việc: %s: %s" % (type(e).__name__, e), file=sys.stderr)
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
            dx = ds_de_xuat()
            if tom.get("de_xuat_moi") and dx:
                await _bao("📋 Có %d đề xuất dọn dẹp chờ anh duyệt (%s): bản nháp cũ, bản bị loại, tệp trùng. Mở Dọn dẹp và Thùng rác "
                           "(/tisa-don-dep/) → Đề xuất chờ duyệt để xem đường dẫn, lý do rồi bấm Duyệt hoặc Giữ lại."
                           % (len(dx), _dl(sum(int(x.get("kich_thuoc") or 0) for x in dx))), "don-dep-de-xuat:%s" % ngay)
            hh = cho_xoa_han()
            if hh:
                await _bao("🗑️ %d mục trong Thùng rác TISA đã hết hạn giữ (%s), chờ anh duyệt xóa hẳn để trả dung lượng ổ đĩa. "
                           "Mở Dọn dẹp và Thùng rác (/tisa-don-dep/)." % (len(hh), _dl(sum(int(m.get("kich_thuoc") or 0) for m in hh))),
                           "don-dep-het-han:%s" % ngay)
        except Exception as e:  # noqa: BLE001
            print("[tisa_don_dep] vòng dọn: %s: %s" % (type(e).__name__, e), file=sys.stderr)
        await asyncio.sleep(VONG_GIAY)


# ---------------------------------------------------------------- công cụ hub
MO_TA = (
    "Dọn tệp an toàn, sổ bản chính thức và dung lượng (thùng rác TISA, khôi phục được). DÙNG CÔNG CỤ NÀY mỗi khi chủ bảo "
    "xóa, dọn, bỏ tệp: KHÔNG dùng rm, del, Remove-Item, Delete trong Finder/Explorer (bị chặn \"Blocked by Policy\", và "
    "xóa thẳng thì không khôi phục được). "
    "TRƯỚC KHI DÙNG LẠI ảnh/video/tài liệu của việc cũ làm nguồn hay tham chiếu: op=kiem_tra duong=[...]. Chỉ dùng tệp "
    "dung_duoc=true; có ban_chinh_thuc_moi thì dùng bản đó; bản bị loại, chờ dọn, đã vào thùng rác thì KHÔNG dùng; chưa "
    "xác định thì hỏi chủ. op=ban_chinh_thuc [tim=từ khóa]: sổ sản phẩm chính thức đã duyệt và bản chờ duyệt. "
    "op=quet [duong]: liệt kê tệp dọn được theo loại kèm dung lượng, không chuyển gì. "
    "op=dua_vao_rac duong=[...] ly_do=...: nếu chủ đang bật Quyền xóa tệp thì chuyển ngay vào thùng rác TISA; nếu không, tệp "
    "tạm khớp luật chủ đã duyệt sẵn được chuyển, còn lại vào DANH SÁCH ĐỀ XUẤT chờ chủ duyệt (trang Dọn dẹp /tisa-don-dep/). "
    "Báo chủ đúng kết quả: đã chuyển gì, đã gửi đề xuất gì, cần chủ bấm Duyệt ở đâu. AI không tự duyệt được. Vùng bảo vệ "
    "(tư liệu gốc, thương hiệu, kỹ năng, bộ nhớ, sao lưu, bản chính thức, bản chờ duyệt, dữ liệu huấn luyện/kiểm định) và "
    "tệp ngoài bộ não cần chủ bật Quyền xóa. Tệp đang mở hoặc còn được tệp khác nhắc tới thì bị bỏ qua kèm lý do. "
    "op=de_xuat: xem đề xuất đang chờ duyệt. op=thung_rac: xem thùng rác. op=khoi_phuc id=[...] (mã mục hoặc mã việc): "
    "trả tệp về chỗ cũ. op=xoa_han id=[...]|tat_ca=true: xóa hẳn, cần Quyền xóa đang bật. "
    "op=danh_dau duong=[...] loai=goc|chinh_thuc|cho_duyet|trung_gian|bo|huan_luyen|kiem_dinh|nghien_cuu|tam|he_thong "
    "[viec=<mã việc>]: ghi trạng thái tệp. Bản nháp/bản bỏ của việc nền đánh dấu loai=bo (hoặc ghi [[BO <đường dẫn>]] "
    "trong báo cáo), sản phẩm cuối nêu rõ đường dẫn trong báo cáo. op=dung_luong, op=nhat_ky. op=chinh_sach: xem luật "
    "dọn dẹp (đổi luật chỉ chủ làm trên trang, hoặc khi chủ đang bật Quyền xóa tệp). Báo chủ con số thật công cụ trả về."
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

    boi = ("AI (%s)" % str(a.get("boi"))[:40]) if a.get("boi") else "AI"     # AI không tự ghi được "chủ ..."
    if op == "quet":
        kq = quet(str(a.get("duong") or ""), vault_root, int(a.get("gioi_han") or 80))
        if kq.get("ok"):
            for lo in kq["nhom"].values():
                lo["dung_luong"] = _dl(lo["dung_luong"])
                for t in lo["tep"]:
                    t["kich_thuoc"] = _dl(t["kich_thuoc"])
            kq["bao_ve_dung_luong"] = _dl(kq["bao_ve_dung_luong"])
        return json.dumps(kq, ensure_ascii=False)[:14000]
    if op in ("dua_vao_rac", "don", "xoa") and _quyen_xoa_giay() <= 0:
        # V4.69: không có quyền chủ cấp lúc này thì AI không tự quyết: tệp tạm khớp luật đã duyệt thì chuyển, còn lại đề xuất
        duong = ds("duong") or ds("paths")
        if not duong:
            return "LOI: cần duong=[đường dẫn tệp hoặc thư mục]."
        if a.get("xoa_han_luon"):
            return "LOI: Xóa hẳn ngay cần chủ bật Quyền xóa tệp (Điều khiển của AI → Máy tính → Quyền xóa tệp)."
        kt = dua_vao_rac(duong, vault_root=vault_root, bo_qua_phu_thuoc=bool(a.get("bo_qua_phu_thuoc")), chi_kiem=True)
        ly = str(a.get("ly_do") or "")
        moc_tam = time.time() - chinh_sach()["tam_sau_ngay"] * 86400
        tam = [k for k in kt.get("se_chuyen") or [] if _luat("luat_tam") and phan_loai(k, {})["loai"] == "tam"
               and _moi_nhat(Path(k)) < moc_tam]
        con = [k for k in kt.get("se_chuyen") or [] if k not in tam]
        kq_tam = dua_vao_rac(tam, ly_do=ly or "tệp tạm quá hạn (luật chủ đã duyệt)", boi=boi, vault_root=vault_root,
                             tu_dong=True) if tam else {"xong": [], "bo_qua": []}
        # tệp tạm luật chưa cho cách ly (vd vừa sửa) thì cũng thành đề xuất, không rơi mất
        da = {_khoa_duong(x["goc"]) for x in kq_tam["xong"]}
        con += [k for k in tam if k not in da and os.path.lexists(k)]
        kq_tam["bo_qua"] = []
        dx = de_xuat([(k, ly or kt["thong_tin"][k]["ly_do"]) for k in con], "ai", boi=boi, viec=str(a.get("viec") or ""))
        tong_dx = sum(_kich_thuoc(Path(k)) for k in con)
        return json.dumps({
            "ok": True,
            "da_chuyen_vao_thung_rac": [{"ten": x["ten"], "kich_thuoc": _dl(x["kich_thuoc"]), "id": x["id"]} for x in kq_tam["xong"]],
            "da_gui_de_xuat": len(con), "dung_luong_de_xuat": _dl(tong_dx),
            "bo_qua": (kt.get("bo_qua") or []) + (kq_tam.get("bo_qua") or []),
            "huong_dan": ("Đã gửi %d mục (%s) vào danh sách đề xuất dọn dẹp, CHƯA chuyển. Báo chủ: mở Dọn dẹp và Thùng rác "
                          "(/tisa-don-dep/) → Đề xuất chờ duyệt, bấm Duyệt (vào thùng rác, khôi phục được) hoặc Giữ lại; hoặc "
                          "chủ bật Quyền xóa tệp rồi bảo AI làm lại. Không tự xóa bằng cách khác." % (len(con), _dl(tong_dx)))
            if con else "Không có mục nào cần chủ duyệt."}, ensure_ascii=False)[:12000]
    if op in ("dua_vao_rac", "don", "xoa"):
        duong = ds("duong") or ds("paths")
        if not duong:
            return "LOI: cần duong=[đường dẫn tệp hoặc thư mục]."
        kq = dua_vao_rac(duong, ly_do=str(a.get("ly_do") or ""), boi=boi, vault_root=vault_root,
                         bo_qua_phu_thuoc=bool(a.get("bo_qua_phu_thuoc")), viec=str(a.get("viec") or ""),
                         xoa_han_luon=bool(a.get("xoa_han_luon")))
        if kq.get("ok"):
            kq["huong_dan"] = ("Chủ đang bật Quyền xóa tệp nên đã chuyển ngay vào Thùng rác TISA, khôi phục được (op=khoi_phuc). "
                               "Dung lượng ổ đĩa chỉ giải phóng thật khi xóa hẳn (op=xoa_han khi Quyền xóa còn bật, hoặc chủ duyệt "
                               "trên trang Dọn dẹp).")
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
        return json.dumps(danh_dau(ds("duong") or ds("paths"), str(a.get("loai") or ""), viec=str(a.get("viec") or ""), boi=boi,
                                   nguon="ai"), ensure_ascii=False)[:6000]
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
    if op == "kiem_tra":
        duong = ds("duong") or ds("paths")
        if not duong:
            return "LOI: cần duong=[các tệp định dùng lại]."
        return json.dumps({"tep": kiem_tra(duong, vault_root)}, ensure_ascii=False)[:12000]
    if op == "ban_chinh_thuc":
        return json.dumps({"ban": ban_chinh_thuc(str(a.get("tim") or ""), vault_root, int(a.get("gioi_han") or 100))},
                          ensure_ascii=False)[:12000]
    if op == "de_xuat":
        dx = ds_de_xuat()
        return json.dumps({"so_muc": len(dx), "dung_luong": _dl(sum(int(x.get("kich_thuoc") or 0) for x in dx)),
                           "muc": [{"ten": x["ten"], "duong": x["duong"], "kich_thuoc": _dl(x.get("kich_thuoc")),
                                    "ly_do": x.get("ly_do")} for x in dx[-80:]],
                           "ghi_chu": "Chỉ chủ duyệt được, ở trang Dọn dẹp và Thùng rác (/tisa-don-dep/)."}, ensure_ascii=False)[:12000]
    if op == "chinh_sach":
        dat = a.get("dat")
        if isinstance(dat, str):
            try:
                dat = json.loads(dat)
            except ValueError:
                dat = None
        if isinstance(dat, dict) and dat and _quyen_xoa_giay() <= 0:
            return ("LOI: Luật dọn dẹp do chủ duyệt: chủ đổi ở trang Dọn dẹp và Thùng rác (/tisa-don-dep/), hoặc bật Quyền xóa tệp "
                    "rồi bảo AI đổi.")
        cs = dat_chinh_sach(dat, boi="AI khi chủ bật Quyền xóa") if isinstance(dat, dict) and dat else chinh_sach()
        return json.dumps({"chinh_sach": cs, "quyen_xoa_con_giay": _quyen_xoa_giay(),
                           "giai_thich": {"che_do": "luat = mục khớp luật duyệt sẵn tự cách ly, duyet_tay = mọi thứ chờ chủ duyệt",
                                          "luat_tam": "luật: tệp tạm quá hạn", "luat_lam_tiep": "luật: dữ liệu làm dở quá hạn",
                                          "xoa_han_khi_het_han": "luật: tự xóa hẳn mục hết hạn giữ (tắt = chờ chủ duyệt)",
                                          "de_xuat_dinh_ky": "rà định kỳ và lập đề xuất", "luat_duyet": "ai duyệt luật, lúc nào",
                                          "tu_don": "công tắc tổng của luật duyệt sẵn", "don_sau_viec": "luật: bản bỏ của việc nền đã xong",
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
    return ("LOI: op của tisa_don_dep: kiem_tra, ban_chinh_thuc, quet, dua_vao_rac, de_xuat, thung_rac, khoi_phuc, xoa_han, "
            "danh_dau, dung_luong, chinh_sach, nhat_ky.")


def dang_ky_hub(add, vault_root=None) -> None:
    ghi_nho_nao(vault_root)

    async def _chay(args):
        return await asyncio.to_thread(chay, args or {}, str(vault_root or ""))

    add("tisa_don_dep", MO_TA, {
        "op": {"type": "string", "description": "kiem_tra | ban_chinh_thuc | quet | dua_vao_rac | de_xuat | thung_rac | khoi_phuc | xoa_han | danh_dau | dung_luong | chinh_sach | nhat_ky"},
        "tim": {"type": "string", "description": "op=ban_chinh_thuc: từ khóa trong đường dẫn"},
        "duong": {"type": "array", "items": {"type": "string"}, "description": "đường dẫn tệp/thư mục (tuyệt đối, hoặc tương đối với bộ não); op=quet: một thư mục"},
        "ly_do": {"type": "string", "description": "vì sao dọn (ghi vào nhật ký)"},
        "id": {"type": "array", "items": {"type": "string"}, "description": "mã mục thùng rác hoặc mã việc nền (op=khoi_phuc, xoa_han)"},
        "tat_ca": {"type": "boolean", "description": "op=xoa_han: dọn sạch thùng rác"},
        "loai": {"type": "string", "description": "op=danh_dau: goc | chinh_thuc | cho_duyet | trung_gian | bo | huan_luyen | kiem_dinh | nghien_cuu | tam | he_thong"},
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
                    "dung_luong": dung_luong(), "nhat_ky": list(reversed(nhat_ky(60))), "loai": LOAI,
                    "de_xuat": list(reversed(ds_de_xuat())), "cho_xoa_han": [m["id"] for m in cho_xoa_han()],
                    "ban_chinh_thuc": ban_chinh_thuc("", "", 300)}
        return JSONResponse(await asyncio.to_thread(lam))

    @app.post("/tisa-don-dep/api/chinh-sach")
    async def _cs(request: Request):
        return JSONResponse({"ok": True, "chinh_sach": dat_chinh_sach(await body(request), boi="chủ trên trang Dọn dẹp")})

    @app.middleware("http")
    async def _chi_tu_trang(request: Request, call_next):
        # Nút ghi của trang Dọn dẹp chỉ nhận lời gọi từ chính trang trong trình duyệt (có Origin trùng máy chủ). Lệnh
        # curl/script của AI không gửi Origin nên bị chặn: AI xin dọn qua op=de_xuat, không tự bấm duyệt thay chủ.
        if request.method == "POST" and request.scope.get("path", "").startswith("/tisa-don-dep/api/"):
            o = request.headers.get("origin") or ""
            h = request.headers.get("host") or ""
            hop = False
            if o and o != "null":
                try:
                    import web_security as _ws      # cùng luật Origin của cổng CSRF chung (kể cả link Cloudflare, proxy)
                    hop = _ws.host_only(o) == _ws.host_only(h) or _ws.host_only(o) in _ws.allowed_web_hosts()
                except Exception:  # noqa: BLE001
                    hop = o.split("://", 1)[-1].rstrip("/") == h
            if not hop:
                return JSONResponse({"ok": False, "loi": "Chỉ bấm được từ trang Dọn dẹp trong trình duyệt."}, status_code=403)
        return await call_next(request)

    @app.post("/tisa-don-dep/api/duyet")
    async def _duyet(request: Request):
        b = await body(request)
        ids = "tat_ca" if b.get("tat_ca") else [str(x) for x in b.get("id") or []]
        return JSONResponse(await asyncio.to_thread(duyet_de_xuat, ids, "chủ duyệt trên trang"))

    @app.post("/tisa-don-dep/api/giu-lai")
    async def _giu(request: Request):
        b = await body(request)
        return JSONResponse(await asyncio.to_thread(giu_lai, [str(x) for x in b.get("id") or []], "chủ trên trang"))

    @app.post("/tisa-don-dep/api/xoa-het-han")
    async def _xhh():
        return JSONResponse(await asyncio.to_thread(xoa_han, None, "chủ duyệt trên trang", "chủ duyệt xóa hẳn mục hết hạn", True))

    @app.post("/tisa-don-dep/api/danh-dau")
    async def _dd(request: Request):
        b = await body(request)
        return JSONResponse(await asyncio.to_thread(danh_dau, [str(x) for x in b.get("duong") or []], str(b.get("loai") or ""),
                                                    "", "chủ trên trang", "chu"))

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
