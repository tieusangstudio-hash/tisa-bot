"""tisa_sao_luu.py - Sao lưu dữ liệu TISA BOT lên Google Drive và khôi phục (V4.53, chủ yêu cầu 12/12/2026).

Chủ: "backup dữ liệu bộ não hệ thống tisabot những data quan trọng lên drive để trường hợp bị vấn đề hư máy tính không bị mất
data ... cho phép cài thời gian backup ... không nhất thiết mỗi lần phải xuất lại toàn bộ data từ đầu, up gói đầu, hôm nay có
những gì mới thì cập nhật lên những cái mới ... có khu vực tải file drive về đưa vô là tự động nhận toàn bộ thông tin".

Cách làm (một CHUỖI sao lưu = một thư mục trên Drive):
  - Gói 1 (gói gốc) chứa mọi tệp quan trọng. Mỗi lần sau chỉ đóng gói tệp MỚI hoặc ĐÃ ĐỔI kể từ lần trước (gói thêm).
    Gói lớn được chia thành nhiều phần (mỗi phần tối đa ~1 GB) để tải lên, tải về dễ, đứt mạng thì tải tiếp.
  - Mỗi gói là tệp .zip bình thường, có tệp mô tả `_tisa_sao_luu.json` bên trong (phần cuối của gói giữ danh sách đầy đủ mọi tệp
    tại thời điểm đó). Khôi phục = giải lần lượt gói 1, 2, 3... rồi chỉ giữ các tệp có trong danh sách của gói mới nhất.
  - Tên tệp trên Drive: goi-0001-phan-01.zip ... Đổi máy: tải cả thư mục chuỗi về (Drive cho tải thư mục thành .zip), thả vào
    trang Sao lưu là xong; hoặc đăng nhập Drive rồi bấm Khôi phục từ Drive.
  - Cơ sở dữ liệu SQLite được chụp bằng API backup của sqlite (không chép tệp đang ghi dở).

Nhóm dữ liệu (chủ bật tắt được): Dữ liệu hệ thống (STATE_DIR, trừ mã nguồn), Bộ não (trừ kết quả, skill), Kết quả và video,
Skill và công cụ trong bộ não. KHÔNG sao lưu: mã nguồn (bản cập nhật lo), khóa và token (tệp bắt đầu bằng dấu chấm ở STATE_DIR,
tên có token/secret/cookie), hồ sơ trình duyệt có phiên đăng nhập, thư mục cài lại được (node_modules, .venv, .git, cache).
Sau khi khôi phục, anh đăng nhập lại các kết nối (Drive, Facebook, Zalo...).

Khôi phục an toàn: giải vào thư mục chờ `STATE_DIR/.khoi-phuc-cho/`, rồi TISA BOT tự khởi động lại; lúc khởi động (trước khi mở
cơ sở dữ liệu) `ap_dung_khoi_phuc_cho()` mới đặt tệp vào chỗ thật. Tệp hệ thống cũ bị thay được cất ở sao-luu/truoc-khoi-phuc/.

Dùng chung kết nối Google Drive với Kho tư liệu (tisa_drive.py, tisa_kho_drive.py): không có thao tác xóa trên Drive.
Cấu hình và sổ ở STATE_DIR/sao-luu/ (cau-hinh.json, trang-thai.json, chi-muc.json).
"""
from __future__ import annotations

import json
import os
import re
import shutil
import socket
import sqlite3
import subprocess
import sys
import threading
import time
import zipfile
from pathlib import Path

try:
    import config as _cfg
    STATE_DIR = Path(_cfg.STATE_DIR)
except Exception:  # noqa: BLE001
    STATE_DIR = Path(os.getenv("TISA_STATE_DIR") or Path(__file__).resolve().parent)

DIR = STATE_DIR / "sao-luu"
CHO = STATE_DIR / ".khoi-phuc-cho"
REPO = Path(__file__).resolve().parent.parent
BRAINS = Path(os.getenv("BRAINS_DIR", str(REPO / "brains")))
MO_TA = "_tisa_sao_luu.json"
PHAN_TOI_DA = int(os.getenv("TISA_SAO_LUU_PHAN_MB", "1024")) * 1024 * 1024
GOI_TOI_DA = 60          # quá số gói này trong một chuỗi thì tự làm gói gốc mới (khôi phục không phải giải quá nhiều gói)

NHOM = {"he_thong": "Dữ liệu hệ thống", "bo_nao": "Bộ não", "ket_qua": "Kết quả và video", "skill": "Skill và công cụ"}
NHOM_MO_TA = {
    "he_thong": "Lịch sử chat, việc, nhóm Đội Quân, khách hàng, Hội nhóm, cài đặt, cộng sự... (cơ sở dữ liệu của TISA BOT)",
    "bo_nao": "Kiến thức, ghi nhớ, hồ sơ doanh nghiệp, văn phòng AI, tệp đính kèm",
    "ket_qua": "Thành phẩm đội AI làm (04-ket-qua) và dự án video",
    "skill": "Skill và công cụ đã cài trong bộ não (kể cả skill anh tự tạo)",
}
BO_THU_MUC = {"__pycache__", "node_modules", ".git", ".venv", "venv", ".pytest_cache", ".mypy_cache", ".Trash", ".cache"}
BO_MAY = {"cache", ".staging", "cat-khi-cap-nhat", "bin", "connector-home", "trinh-duyet", "local-ear", "sao-luu", ".khoi-phuc-cho",
          "branding-cache", "tmp", "temp", "thung-rac-tisa", "tai-khoan"}   # V4.65: thùng rác TISA (tisa_don_dep) không lên Drive
DUOI_BO = (".log", ".pyc", ".pyo", ".part", ".tmp", ".orig", ".lock", "-wal", "-shm", "-journal", ".swp")
TEN_BAO_MAT = re.compile(r"token|secret|cookie|credential|password|mat-khau|\.key$|\.pem$", re.I)
DUOI_SQLITE = (".sqlite3", ".sqlite", ".db")
DUOI_NEN_SAN = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".mp4", ".mov", ".m4v", ".webm", ".mkv", ".mp3", ".m4a", ".aac",
                ".ogg", ".opus", ".zip", ".gz", ".tgz", ".bz2", ".xz", ".7z", ".rar", ".pdf", ".docx", ".xlsx", ".pptx", ".woff", ".woff2"}

_khoa = threading.Lock()
_viec = {"loai": "", "buoc": "", "phan_tram": 0, "bat_dau": 0.0, "dung": False}
_luong = {"lich": None}


class Dung(Exception):
    pass


# ---------------------------------------------------------------- tệp cấu hình, trạng thái
def _doc(p: Path, md):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return md


def _ghi(p: Path, d) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    tam = p.with_name(p.name + ".tmp")
    tam.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tam, p)


def cau_hinh() -> dict:
    c = _doc(DIR / "cau-hinh.json", {})
    c.setdefault("bat", False)
    c.setdefault("che_do", "ngay")        # ngay: mỗi ngày lúc `gio` · gio: mỗi `moi_gio` giờ · tuan: mỗi tuần vào `thu` lúc `gio`
    c.setdefault("gio", "02:00")
    c.setdefault("moi_gio", 6)
    c.setdefault("thu", 0)                # 0 = thứ Hai ... 6 = Chủ nhật (time.localtime().tm_wday)
    c.setdefault("thu_muc", {})           # {id, ten, duong}: thư mục Drive anh chọn
    c.setdefault("nhom", {k: True for k in NHOM})
    for k in NHOM:
        c["nhom"].setdefault(k, True)
    return c


def luu_cau_hinh(yc: dict) -> dict:
    c = cau_hinh()
    if "bat" in yc:
        c["bat"] = bool(yc["bat"])
    if yc.get("che_do") in ("ngay", "gio", "tuan"):
        c["che_do"] = yc["che_do"]
    if "gio" in yc:
        g = str(yc["gio"] or "").strip()
        m = re.fullmatch(r"(\d{1,2})[:hH.]?(\d{2})?", g)
        if not m or int(m.group(1)) > 23 or int(m.group(2) or 0) > 59:
            raise ValueError("Giờ chưa đúng, viết dạng 02:00 hoặc 23:30.")
        c["gio"] = "%02d:%02d" % (int(m.group(1)), int(m.group(2) or 0))
    if "moi_gio" in yc:
        c["moi_gio"] = max(1, min(168, int(yc["moi_gio"] or 6)))
    if "thu" in yc:
        c["thu"] = max(0, min(6, int(yc["thu"] or 0)))
    if isinstance(yc.get("nhom"), dict):
        for k in NHOM:
            if k in yc["nhom"]:
                c["nhom"][k] = bool(yc["nhom"][k])
        if not any(c["nhom"].values()):
            raise ValueError("Chọn ít nhất một nhóm dữ liệu để sao lưu.")
    if isinstance(yc.get("thu_muc"), dict) and yc["thu_muc"].get("id"):
        ma = re.sub(r"[^A-Za-z0-9_-]", "", str(yc["thu_muc"]["id"]))
        if ma != (c["thu_muc"] or {}).get("id"):
            c["thu_muc"] = {"id": ma, "ten": str(yc["thu_muc"].get("ten") or "")[:200], "duong": str(yc["thu_muc"].get("duong") or "")[:400]}
    _ghi(DIR / "cau-hinh.json", c)
    return c


def _tt() -> dict:
    t = _doc(DIR / "trang-thai.json", {})
    t.setdefault("chuoi", {})            # {ma, ten, id_drive, goi, nhom, thu_muc}: chuỗi đang ghi tiếp
    t.setdefault("lich_su", [])
    t.setdefault("lan_cuoi", 0)
    t.setdefault("lan_cuoi_ok", 0)
    t.setdefault("loi", "")
    return t


def _ghi_tt(t: dict) -> None:
    t["lich_su"] = t["lich_su"][-60:]
    _ghi(DIR / "trang-thai.json", t)


def _buoc(buoc: str, pt: int | None = None) -> None:
    _viec["buoc"] = buoc
    if pt is not None:
        _viec["phan_tram"] = max(0, min(100, int(pt)))
    if _viec["dung"]:
        raise Dung()


# ---------------------------------------------------------------- quét tệp
def _da_theo_doi() -> set:
    """Tệp mã nguồn (git theo dõi) trong STATE_DIR: không sao lưu, bản cập nhật lo."""
    try:
        r = subprocess.run(["git", "-C", str(REPO), "ls-files", "-z", "--", str(STATE_DIR)], capture_output=True, timeout=60)
        if r.returncode == 0:
            goc = REPO.resolve()
            return {str((goc / x).resolve()) for x in r.stdout.decode("utf-8", "replace").split("\0") if x}
    except Exception:  # noqa: BLE001
        pass
    return set()


def _bo_tep(ten: str) -> bool:
    return ten == ".DS_Store" or ten.endswith(DUOI_BO) or ".truoc-" in ten or ten.startswith("~$")


def _dau_thoi_gian(p: Path, st) -> int:
    t = st.st_mtime_ns
    if p.suffix in DUOI_SQLITE:     # ghi vào WAL không đổi giờ của tệp chính
        for duoi in ("-wal", "-shm"):
            try:
                t = max(t, os.stat(str(p) + duoi).st_mtime_ns)
            except OSError:
                pass
    return t


def nhom_cua(khoa: str) -> str:
    if khoa.startswith("may/"):
        return "ket_qua" if khoa.startswith("may/video/") else "he_thong"
    phan = khoa.split("/")
    top = phan[2] if len(phan) > 3 else ""
    if top == "04-ket-qua":
        return "ket_qua"
    if top in ("skills", "tools"):
        return "skill"
    return "bo_nao"


def quet(nhom_bat: dict | None = None) -> dict:
    """khóa -> [dung_luong, dau_thoi_gian, đường dẫn thật]. Khóa: may/<đường trong STATE_DIR>, nao/<đường trong thư mục brains>."""
    nhom_bat = nhom_bat or {k: True for k in NHOM}
    out: dict = {}
    if nhom_bat.get("he_thong") or nhom_bat.get("ket_qua"):
        ma = _da_theo_doi()
        goc = STATE_DIR.resolve()
        for cha, dirs, files in os.walk(goc):
            rel_cha = os.path.relpath(cha, goc)
            o_goc = rel_cha == "."
            dirs[:] = [x for x in dirs if x not in BO_THU_MUC and not (o_goc and (x in BO_MAY or x.startswith(".")))]
            for ten in files:
                if _bo_tep(ten) or ten.endswith((".py", ".pyw")):
                    continue
                if o_goc and (ten.startswith(".") or TEN_BAO_MAT.search(ten)):
                    continue
                if TEN_BAO_MAT.search(ten) and ten.endswith((".json", ".txt", ".env")):
                    continue
                p = Path(cha) / ten
                if str(p) in ma or p.is_symlink():
                    continue
                k = "may/" + (ten if o_goc else rel_cha.replace(os.sep, "/") + "/" + ten)
                if not nhom_bat.get(nhom_cua(k)):
                    continue
                try:
                    st = p.stat()
                except OSError:
                    continue
                out[k] = [st.st_size, _dau_thoi_gian(p, st), str(p)]
    if BRAINS.is_dir() and (nhom_bat.get("bo_nao") or nhom_bat.get("ket_qua") or nhom_bat.get("skill")):
        goc = BRAINS.resolve()
        for cha, dirs, files in os.walk(goc):
            dirs[:] = [x for x in dirs if x not in BO_THU_MUC]
            rel_cha = os.path.relpath(cha, goc)
            for ten in files:
                if _bo_tep(ten):
                    continue
                p = Path(cha) / ten
                if p.is_symlink():
                    continue
                k = "nao/" + (ten if rel_cha == "." else rel_cha.replace(os.sep, "/") + "/" + ten)
                if not nhom_bat.get(nhom_cua(k)):
                    continue
                try:
                    st = p.stat()
                except OSError:
                    continue
                out[k] = [st.st_size, _dau_thoi_gian(p, st), str(p)]
    return out


def uoc_tinh() -> dict:
    """Số tệp và dung lượng từng nhóm (cho trang biết gói gốc nặng bao nhiêu)."""
    ds = quet({k: True for k in NHOM})
    kq = {k: {"so_tep": 0, "dung_luong": 0, "ten": NHOM[k], "mo_ta": NHOM_MO_TA[k]} for k in NHOM}
    for k, v in ds.items():
        g = kq[nhom_cua(k)]
        g["so_tep"] += 1
        g["dung_luong"] += v[0]
    cu = _doc(DIR / "chi-muc.json", {}).get("tep") or {}
    bat = cau_hinh()["nhom"]
    moi = sum(1 for k, v in ds.items() if bat.get(nhom_cua(k)) and (cu.get(k) or [None, None])[:2] != v[:2])
    return {"ok": True, "nhom": kq, "thay_doi": moi if cu else None}


# ---------------------------------------------------------------- đóng gói
def _chup_sqlite(src: Path, dich: Path) -> bool:
    try:
        a = sqlite3.connect("file:%s?mode=ro" % src.as_posix(), uri=True, timeout=30)
        b = sqlite3.connect(str(dich))
        try:
            a.backup(b)
        finally:
            b.close()
            a.close()
        return True
    except Exception:  # noqa: BLE001
        try:
            dich.unlink(missing_ok=True)
        except OSError:
            pass
        return False


def _dong_goi(khoa_ds: list, ds: dict, thu_muc: Path, ten_goc: str, mo_ta: dict) -> list:
    """Ghi các tệp vào các phần .zip (mỗi phần <= PHAN_TOI_DA). Trả danh sách đường dẫn phần. Phần cuối giữ mô tả đầy đủ."""
    thu_muc.mkdir(parents=True, exist_ok=True)
    chup = thu_muc / "_chup"
    chup.mkdir(exist_ok=True)
    phan: list = []
    z = None
    co = 0
    loi_doc: list = []
    tong = max(1, sum(ds[k][0] for k in khoa_ds))
    da = 0

    def mo_phan():
        nonlocal z, co
        p = thu_muc / ("%s-phan-%02d.zip" % (ten_goc, len(phan) + 1))
        phan.append(p)
        z = zipfile.ZipFile(p, "w", allowZip64=True)
        co = 0

    def ghi_mo_ta(cuoi: bool):
        m = dict(mo_ta, phan=len(phan), cuoi=cuoi)
        if not cuoi:
            m.pop("chi_muc", None)
            m.pop("xoa", None)
        else:
            m["so_phan"] = len(phan)
            m["loi_doc"] = loi_doc[:200]
        z.writestr(MO_TA, json.dumps(m, ensure_ascii=False))

    mo_phan()
    for i, k in enumerate(khoa_ds):
        if i % 200 == 0:
            _buoc("Đóng gói %d/%d tệp" % (i, len(khoa_ds)), 5 + 45 * da / tong)
        size, _, duong = ds[k]
        p = Path(duong)
        if co and co + size > PHAN_TOI_DA:
            ghi_mo_ta(False)
            z.close()
            mo_phan()
        nguon = p
        tam = None
        if p.suffix in DUOI_SQLITE:
            tam = chup / ("%d.sqlite" % i)
            if _chup_sqlite(p, tam):
                nguon = tam
            else:
                tam = None
        kieu = zipfile.ZIP_STORED if p.suffix.lower() in DUOI_NEN_SAN or size < 512 else zipfile.ZIP_DEFLATED
        try:
            z.write(str(nguon), arcname=k, compress_type=kieu)
            co += size
        except (OSError, ValueError) as e:
            loi_doc.append("%s: %s" % (k, type(e).__name__))
        finally:
            if tam is not None:
                tam.unlink(missing_ok=True)
        da += size
    ghi_mo_ta(True)
    z.close()
    shutil.rmtree(chup, ignore_errors=True)
    mo_ta["loi_doc"] = loi_doc
    return phan


# ---------------------------------------------------------------- Drive
def _drive():
    import tisa_drive as D
    return D, D.Drive()


def _thu_muc_chuoi(t: dict, c: dict, moi: bool) -> dict:
    """Thư mục Drive của chuỗi đang ghi. moi=True: tạo chuỗi mới (gói gốc)."""
    D, d = _drive()
    ch = t.get("chuoi") or {}
    if not moi and ch.get("id_drive") and ch.get("thu_muc") == c["thu_muc"].get("id"):
        return ch
    goc = d.tao_thu_muc("TISA BOT - Sao lưu (%s)" % (socket.gethostname().split(".")[0] or "may"), c["thu_muc"]["id"])
    ten = "Chuoi-" + time.strftime("%Y%m%d-%H%M")
    f = d.tao_thu_muc(ten, goc["id"])
    try:
        d._goi("POST", D.UPLOAD + "/files", params={"uploadType": "multipart", "supportsAllDrives": "true"},
               headers={"Content-Type": "multipart/related; boundary=tisa"},
               data=("--tisa\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
                     json.dumps({"name": "DOC-TRUOC.txt", "parents": [f["id"]]}) + "\r\n--tisa\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n" +
                     "Bản sao lưu TISA BOT.\nKhôi phục: mở TISA BOT > Sao lưu dữ liệu > Khôi phục. Có thể tải cả thư mục này về (Drive nén thành .zip)"
                     " rồi thả vào ô Khôi phục từ tệp.\nGói 1 là gói gốc, các gói sau chỉ chứa phần mới. Đừng xóa bớt gói ở giữa.\n"
                     "\r\n--tisa--\r\n").encode("utf-8"))
    except Exception:  # noqa: BLE001
        pass
    return {"ma": ten, "ten": ten, "id_drive": f["id"], "goi": 0, "thu_muc": c["thu_muc"]["id"], "nhom": dict(c["nhom"]),
            "bat_dau": time.time()}


def sao_luu(lam_lai_goc: bool = False, ly_do: str = "tay") -> dict:
    """Một lần sao lưu: gói gốc nếu chưa có chuỗi, không thì gói thêm (chỉ tệp mới, tệp đổi)."""
    c = cau_hinh()
    if not (c["thu_muc"] or {}).get("id"):
        raise ValueError("Chưa chọn thư mục Drive để lưu bản sao.")
    t = _tt()
    ch = t.get("chuoi") or {}
    chi_muc = _doc(DIR / "chi-muc.json", {})
    moi = (lam_lai_goc or not ch.get("id_drive") or ch.get("thu_muc") != c["thu_muc"]["id"] or ch.get("nhom") != c["nhom"]
           or int(ch.get("goi") or 0) >= GOI_TOI_DA or chi_muc.get("chuoi") != ch.get("ma"))
    _buoc("Đang xem tệp nào mới, tệp nào đổi", 2)
    ds = quet(c["nhom"])
    cu = {} if moi else (chi_muc.get("tep") or {})
    doi = sorted(k for k, v in ds.items() if (cu.get(k) or [None, None])[:2] != v[:2])
    xoa = sorted(k for k in cu if k not in ds)
    if not moi and not doi and not xoa:
        t.update(lan_cuoi=time.time(), lan_cuoi_ok=time.time(), loi="")
        t["lich_su"].append({"luc": time.time(), "loai": "khong_doi", "so_tep": 0, "dung_luong": 0, "ly_do": ly_do})
        _ghi_tt(t)
        return {"ok": True, "khong_doi": True}
    _buoc("Đang mở thư mục trên Drive", 4)
    ch = _thu_muc_chuoi(t, c, moi)
    so = int(ch.get("goi") or 0) + 1
    ten_goc = "goi-%04d" % so
    lan = "%s-%d" % (ten_goc, int(time.time()))
    mo_ta = {"tisa_sao_luu": 1, "chuoi": ch["ma"], "goi": so, "lan": lan, "loai": "goc" if so == 1 else "them",
             "luc": time.strftime("%Y-%m-%d %H:%M:%S"), "may": socket.gethostname(), "ban": _ban(),
             "nhom": c["nhom"], "chi_muc": {k: v[:2] for k, v in ds.items()}, "xoa": xoa}
    tam = DIR / "tam" / lan
    try:
        phan = _dong_goi(doi, ds, tam, ten_goc, mo_ta)
        D, d = _drive()
        tong = max(1, sum(p.stat().st_size for p in phan))
        da = 0
        for i, p in enumerate(phan):
            _buoc("Tải lên Drive phần %d/%d" % (i + 1, len(phan)), 50 + 48 * da / tong)
            size = p.stat().st_size

            def tien(n, _t=None, _da=da):
                _buoc("Tải lên Drive phần %d/%d" % (i + 1, len(phan)), 50 + 48 * (_da + n) / tong)
            d.tai_len(str(p), ch["id_drive"], p.name, tien_do=tien)
            da += size
        ch["goi"] = so
        ch["cap_nhat"] = time.time()
        t["chuoi"] = ch
        _ghi(DIR / "chi-muc.json", {"chuoi": ch["ma"], "goi": so, "tep": {k: v[:2] for k, v in ds.items()}})
        t.update(lan_cuoi=time.time(), lan_cuoi_ok=time.time(), loi="")
        t["lich_su"].append({"luc": time.time(), "loai": mo_ta["loai"], "goi": so, "so_tep": len(doi), "so_xoa": len(xoa),
                             "dung_luong": tong, "so_phan": len(phan), "ly_do": ly_do, "loi_doc": len(mo_ta.get("loi_doc") or [])})
        _ghi_tt(t)
        _buoc("Xong", 100)
        return {"ok": True, "goi": so, "so_tep": len(doi), "dung_luong": tong, "so_phan": len(phan)}
    finally:
        shutil.rmtree(tam, ignore_errors=True)


def _ban() -> str:
    try:
        return json.loads((REPO / "TISA_BAN.json").read_text(encoding="utf-8")).get("hien_tai", "")
    except Exception:  # noqa: BLE001
        return ""


# ---------------------------------------------------------------- chạy nền, lịch
def _chay(loai: str, ham, *a) -> None:
    with _khoa:
        if _viec["loai"]:
            raise ValueError("Đang có việc %s chạy, chờ xong đã." % ("sao lưu" if _viec["loai"] == "sao_luu" else "khôi phục"))
        _viec.update(loai=loai, buoc="Bắt đầu", phan_tram=0, bat_dau=time.time(), dung=False, kq=None)

    def chay():
        try:
            _viec["kq"] = ham(*a)
        except Dung:
            _viec["kq"] = {"ok": False, "error": "Đã dừng giữa chừng."}
        except Exception as e:  # noqa: BLE001
            msg = str(e).replace("LOI: ", "").replace("LOI_DANG_NHAP: ", "")[:300] or type(e).__name__
            _viec["kq"] = {"ok": False, "error": msg}
            if loai == "sao_luu":
                t = _tt()
                t.update(lan_cuoi=time.time(), loi=msg)
                t["lich_su"].append({"luc": time.time(), "loai": "loi", "loi": msg})
                _ghi_tt(t)
            print("[tisa_sao_luu] %s lỗi: %s" % (loai, msg), file=sys.stderr)
        finally:
            _viec.update(loai="", dung=False)
    threading.Thread(target=chay, name="tisa-sao-luu-" + loai, daemon=True).start()


def chay_sao_luu(lam_lai_goc: bool = False, ly_do: str = "tay") -> dict:
    _chay("sao_luu", sao_luu, bool(lam_lai_goc), ly_do)
    return {"ok": True}


def _den_gio(c: dict, t: dict, bay_gio: float) -> bool:
    cuoi = float(t.get("lan_cuoi") or 0)
    if c["che_do"] == "gio":
        return bay_gio - cuoi >= c["moi_gio"] * 3600
    h, m = (int(x) for x in c["gio"].split(":"))
    lt = time.localtime(bay_gio)
    moc = time.mktime((lt.tm_year, lt.tm_mon, lt.tm_mday, h, m, 0, 0, 0, -1))
    if c["che_do"] == "tuan":
        moc -= ((lt.tm_wday - c["thu"]) % 7) * 86400
    if moc > bay_gio:
        moc -= 7 * 86400 if c["che_do"] == "tuan" else 86400
    # mốc gần nhất đã qua mà lần chạy cuối trước mốc -> chạy (máy tắt lúc 2 giờ thì bật lên chạy bù)
    return cuoi < moc


def _vong_lich() -> None:
    time.sleep(90)
    while True:
        try:
            c = cau_hinh()
            if c["bat"] and (c["thu_muc"] or {}).get("id") and not _viec["loai"] and not CHO.joinpath("SAN_SANG.json").exists():
                t = _tt()
                bay_gio = time.time()
                if _den_gio(c, t, bay_gio):
                    # lỗi thì thử lại sau 30 phút, không dồn dập
                    if t.get("loi") and bay_gio - float(t.get("lan_cuoi") or 0) < 1800:
                        pass
                    else:
                        chay_sao_luu(False, "lich")
        except Exception as e:  # noqa: BLE001
            print("[tisa_sao_luu] lịch: %s: %s" % (type(e).__name__, e), file=sys.stderr)
        time.sleep(60)


def bat_lich() -> None:
    if _luong["lich"] is None:
        _luong["lich"] = threading.Thread(target=_vong_lich, name="tisa-sao-luu-lich", daemon=True)
        _luong["lich"].start()


# ---------------------------------------------------------------- khôi phục
def _gom_zip(nguon: Path, dich: Path) -> list:
    """Tìm các gói TISA trong `nguon` (tệp hoặc thư mục): gói thật nằm thẳng, hoặc nằm trong .zip Drive tải cả thư mục về.
    Gói trong .zip ngoài được chép ra `dich`. Trả danh sách đường dẫn gói."""
    out = []
    ds = [nguon] if nguon.is_file() else [p for p in nguon.rglob("*.zip")]
    for p in ds:
        try:
            with zipfile.ZipFile(p) as z:
                ten = z.namelist()
                if MO_TA in ten:
                    out.append(p)
                    continue
                for n in ten:
                    if re.search(r"(^|/)goi-\d{4}-phan-\d{2}\.zip$", n):
                        dich.mkdir(parents=True, exist_ok=True)
                        q = dich / ("%s__%s" % (p.stem[:40], Path(n).name))
                        with z.open(n) as a, open(q, "wb") as b:
                            shutil.copyfileobj(a, b, 1024 * 1024)
                        out.append(q)
        except (zipfile.BadZipFile, OSError):
            continue
    return out


def _doc_mo_ta(p: Path) -> dict | None:
    try:
        with zipfile.ZipFile(p) as z:
            return json.loads(z.read(MO_TA))
    except Exception:  # noqa: BLE001
        return None


def kiem_goi(goi_ds: list) -> dict:
    """Xếp các phần theo chuỗi, gói, phần. Chọn chuỗi mới nhất đủ gói. Trả {chuoi, goi:[[phan...]...], loi, chi_muc}."""
    theo: dict = {}
    for p in goi_ds:
        m = _doc_mo_ta(p)
        if not m or m.get("tisa_sao_luu") != 1:
            continue
        theo.setdefault(m["chuoi"], {}).setdefault(int(m["goi"]), []).append((m, p))
    if not theo:
        raise ValueError("Không thấy gói sao lưu TISA BOT nào trong tệp đã đưa vào (tệp có tên dạng goi-0001-phan-01.zip).")
    ma = max(theo, key=lambda k: (k, max(theo[k])))
    goi = theo[ma]
    ket: list = []
    loi: list = []
    chi_muc = None
    xoa_cuoi = []
    for so in range(1, max(goi) + 1):
        if so not in goi:
            loi.append("Thiếu gói %d" % so)
            break
        # một gói có thể bị tải lên hai lần (lần đầu đứt): lấy lần có phần cuối, mới nhất
        lan_ok = [m["lan"] for m, _ in goi[so] if m.get("cuoi")]
        if not lan_ok:
            loi.append("Gói %d thiếu phần cuối" % so)
            break
        lan = sorted(lan_ok)[-1]
        phan = sorted([(m, p) for m, p in goi[so] if m["lan"] == lan], key=lambda x: x[0]["phan"])
        cuoi = [m for m, _ in phan if m.get("cuoi")][0]
        so_phan = int(cuoi.get("so_phan") or len(phan))
        if [m["phan"] for m, _ in phan] != list(range(1, so_phan + 1)):
            loi.append("Gói %d thiếu phần (có %d/%d)" % (so, len(phan), so_phan))
            break
        ket.append([p for _, p in phan])
        chi_muc = cuoi.get("chi_muc") or {}
        xoa_cuoi = cuoi.get("xoa") or []
    return {"chuoi": ma, "goi": ket, "loi": loi, "chi_muc": chi_muc or {}, "so_goi": len(ket), "xoa": xoa_cuoi,
            "luc": _doc_mo_ta(ket[-1][-1]).get("luc", "") if ket else ""}


def _an_toan(khoa: str) -> bool:
    return (khoa.startswith("may/") or khoa.startswith("nao/")) and ".." not in khoa.split("/") and not khoa.startswith(("may//", "nao//")) \
        and "\\" not in khoa and "\0" not in khoa


def _giai_vao_cho(kq: dict) -> dict:
    """Giải lần lượt các gói vào CHO (gói sau đè gói trước), giữ đúng các tệp trong danh sách của gói cuối."""
    if kq["loi"] and not kq["goi"]:
        raise ValueError("; ".join(kq["loi"]))
    shutil.rmtree(CHO, ignore_errors=True)
    CHO.mkdir(parents=True)
    tong = max(1, sum(len(g) for g in kq["goi"]))
    n = 0
    for g in kq["goi"]:
        for p in g:
            n += 1
            _buoc("Giải nén phần %d/%d" % (n, tong), 50 + 40 * n / tong)
            with zipfile.ZipFile(p) as z:
                for info in z.infolist():
                    k = info.filename
                    if k == MO_TA or info.is_dir() or not _an_toan(k):
                        continue
                    dich = CHO / k
                    dich.parent.mkdir(parents=True, exist_ok=True)
                    with z.open(info) as a, open(dich, "wb") as b:
                        shutil.copyfileobj(a, b, 1024 * 1024)
    giu = set(kq["chi_muc"])
    thieu = []
    for k in giu:
        if _an_toan(k) and not (CHO / k).is_file():
            thieu.append(k)
    for cha, _, files in os.walk(CHO):
        for ten in files:
            k = os.path.relpath(os.path.join(cha, ten), CHO).replace(os.sep, "/")
            if k not in giu:
                os.unlink(os.path.join(cha, ten))
    _ghi(CHO / "SAN_SANG.json", {"luc": time.time(), "brains": str(BRAINS), "state": str(STATE_DIR), "chuoi": kq["chuoi"],
                                 "so_goi": kq["so_goi"], "so_tep": len(giu) - len(thieu), "thieu": thieu[:50], "luc_sao_luu": kq["luc"]})
    return {"ok": True, "so_tep": len(giu) - len(thieu), "thieu": len(thieu), "so_goi": kq["so_goi"], "luc_sao_luu": kq["luc"],
            "canh_bao": kq["loi"]}


def _ket_thuc_khoi_phuc(kq: dict) -> dict:
    _buoc("Khởi động lại TISA BOT để đặt dữ liệu vào chỗ", 95)
    try:
        import tisa_khoi_dong_lai
        tisa_khoi_dong_lai.hen_khoi_dong_lai("khôi phục bản sao lưu")
        kq["khoi_dong_lai"] = True
    except Exception:  # noqa: BLE001
        kq["khoi_dong_lai"] = False
    _buoc("Xong, đang khởi động lại", 100)
    return kq


def khoi_phuc_tu_tep(nguon: str) -> dict:
    p = Path(str(nguon or "")).expanduser()
    if not p.exists():
        raise ValueError("Không thấy tệp hoặc thư mục: %s" % p)
    _buoc("Đang đọc các gói sao lưu", 5)
    goi = _gom_zip(p, DIR / "nhan" / "trong")
    kq = kiem_goi(goi)
    _buoc("Đủ %d gói, bắt đầu giải" % kq["so_goi"], 45)
    r = _giai_vao_cho(kq)
    shutil.rmtree(DIR / "nhan", ignore_errors=True)
    return _ket_thuc_khoi_phuc(r)


def _tim_chuoi_drive(d, D, ma: str) -> str:
    """Từ thư mục anh chọn ra thư mục chuỗi mới nhất: chính nó (có goi-*.zip), hoặc Chuoi-* mới nhất bên trong (tìm 2 cấp)."""
    ds = d.liet_ke(ma)
    if any(re.match(r"goi-\d{4}-phan-\d{2}\.zip$", f.get("name", "")) for f in ds):
        return ma
    chuoi = sorted([f for f in ds if f.get("mimeType") == D.FOLDER and f.get("name", "").startswith("Chuoi-")], key=lambda f: f["name"])
    if chuoi:
        return chuoi[-1]["id"]
    for f in ds:
        if f.get("mimeType") == D.FOLDER and f.get("name", "").startswith("TISA BOT - Sao lưu"):
            con = sorted([x for x in d.liet_ke(f["id"]) if x.get("mimeType") == D.FOLDER and x.get("name", "").startswith("Chuoi-")],
                         key=lambda x: x["name"])
            if con:
                return con[-1]["id"]
    raise ValueError("Thư mục này không có bản sao lưu TISA BOT (thư mục Chuoi-... chứa các tệp goi-0001-phan-01.zip).")


def khoi_phuc_tu_drive(ma: str) -> dict:
    import tisa_kho_drive as K
    D, d = _drive()
    ma = re.sub(r"[^A-Za-z0-9_-]", "", str(ma or "")) or (cau_hinh()["thu_muc"] or {}).get("id", "")
    if not ma:
        raise ValueError("Chọn thư mục Drive chứa bản sao lưu.")
    _buoc("Đang tìm bản sao lưu trên Drive", 3)
    cid = _tim_chuoi_drive(d, D, ma)
    tep = {}
    for f in d.liet_ke(cid):
        if re.match(r"goi-\d{4}-phan-\d{2}\.zip$", f.get("name", "")):
            if f["name"] not in tep or f.get("modifiedTime", "") > tep[f["name"]].get("modifiedTime", ""):
                tep[f["name"]] = f
    if not tep:
        raise ValueError("Thư mục chuỗi chưa có gói nào.")
    dich = DIR / "nhan" / "drive"
    dich.mkdir(parents=True, exist_ok=True)
    tong = max(1, sum(int(f.get("size") or 0) for f in tep.values()))
    da = 0
    for i, (ten, f) in enumerate(sorted(tep.items())):
        _buoc("Tải về từ Drive %d/%d" % (i + 1, len(tep)), 5 + 38 * da / tong)
        q = dich / ten
        if not (q.is_file() and q.stat().st_size == int(f.get("size") or -1)):
            K._tai_tep(d, f["id"], q, "", int(f.get("size") or 0))
        da += int(f.get("size") or 0)
    kq = kiem_goi(sorted(dich.glob("*.zip")))
    r = _giai_vao_cho(kq)
    shutil.rmtree(DIR / "nhan", ignore_errors=True)
    return _ket_thuc_khoi_phuc(r)


def chay_khoi_phuc(nguon: str = "", ma_drive: str = "") -> dict:
    if ma_drive:
        _chay("khoi_phuc", khoi_phuc_tu_drive, ma_drive)
    else:
        _chay("khoi_phuc", khoi_phuc_tu_tep, nguon)
    return {"ok": True}


def ap_dung_khoi_phuc_cho() -> dict | None:
    """Gọi LÚC KHỞI ĐỘNG, trước khi mở cơ sở dữ liệu (main.py). Đặt tệp trong .khoi-phuc-cho vào chỗ thật rồi dọn."""
    co = CHO / "SAN_SANG.json"
    if not co.is_file():
        return None
    try:
        m = json.loads(co.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        m = {}
    brains = Path(m.get("brains") or BRAINS)
    cat = DIR / "truoc-khoi-phuc" / time.strftime("%Y%m%d-%H%M%S")
    n = loi = 0
    for cha, _, files in os.walk(CHO):
        for ten in files:
            src = Path(cha) / ten
            k = os.path.relpath(src, CHO).replace(os.sep, "/")
            if k == "SAN_SANG.json" or not _an_toan(k):
                continue
            dich = (STATE_DIR / k[4:]) if k.startswith("may/") else (brains / k[4:])
            try:
                dich.parent.mkdir(parents=True, exist_ok=True)
                if k.startswith("may/") and dich.exists():
                    # tệp hệ thống cũ cất lại (nhỏ), để lỡ khôi phục nhầm vẫn còn bản trước
                    cat_dich = cat / k[4:]
                    cat_dich.parent.mkdir(parents=True, exist_ok=True)
                    os.replace(dich, cat_dich)
                if dich.suffix in DUOI_SQLITE:
                    for duoi in ("-wal", "-shm", "-journal"):
                        try:
                            os.unlink(str(dich) + duoi)
                        except OSError:
                            pass
                try:
                    os.replace(src, dich)
                except OSError:
                    shutil.copy2(src, dich)
                n += 1
            except Exception:  # noqa: BLE001
                loi += 1
    shutil.rmtree(CHO, ignore_errors=True)
    kq = {"luc": time.time(), "so_tep": n, "loi": loi, "luc_sao_luu": m.get("luc_sao_luu", ""), "chuoi": m.get("chuoi", ""),
          "cat_ban_cu": str(cat) if cat.exists() else ""}
    try:
        _ghi(DIR / "khoi-phuc-ket-qua.json", kq)
        # sổ sao lưu của máy này không còn khớp dữ liệu vừa thay: lần sau làm gói gốc mới
        (DIR / "chi-muc.json").unlink(missing_ok=True)
    except Exception:  # noqa: BLE001
        pass
    print("[tisa_sao_luu] đã khôi phục %d tệp (%d lỗi) từ bản sao lưu %s" % (n, loi, m.get("luc_sao_luu", "")), file=sys.stderr)
    return kq


# ---------------------------------------------------------------- trạng thái cho trang
def trang_thai() -> dict:
    c = cau_hinh()
    t = _tt()
    ket_noi = {"buoc": "chua_client"}
    try:
        import tisa_kho_drive as K
        tk = K.trang_thai()
        ket_noi = {"buoc": tk.get("buoc", ""), "email": tk.get("email", "")}
        if ket_noi["buoc"] == "da_ket_noi" and not ket_noi["email"]:
            ket_noi["email"] = K.tai_khoan()     # đọc thật từ Drive (tài khoản đang được ghi vào)
    except Exception:  # noqa: BLE001
        pass
    kp = _doc(DIR / "khoi-phuc-ket-qua.json", None)
    return {"ok": True, "cau_hinh": c, "chuoi": t.get("chuoi") or {}, "lan_cuoi": t["lan_cuoi"], "lan_cuoi_ok": t["lan_cuoi_ok"],
            "loi": t["loi"], "lich_su": list(reversed(t["lich_su"][-30:])), "ket_noi": ket_noi, "nhom_ten": NHOM, "nhom_mo_ta": NHOM_MO_TA,
            "viec": {"loai": _viec["loai"], "buoc": _viec["buoc"], "phan_tram": _viec["phan_tram"], "kq": _viec.get("kq")},
            "lan_toi": _lan_toi(c, t), "khoi_phuc": kp, "cho_khoi_dong": CHO.joinpath("SAN_SANG.json").exists()}


def _lan_toi(c: dict, t: dict) -> float:
    if not c["bat"]:
        return 0
    bay_gio = time.time()
    for phut in range(0, 8 * 24 * 60, 15):
        x = bay_gio + phut * 60
        if _den_gio(c, dict(t, lan_cuoi=max(float(t.get("lan_cuoi") or 0), bay_gio - 1)), x):
            return x
    return 0


# ---------------------------------------------------------------- đường API
def gan(app, brains_dir: str = "") -> None:
    global BRAINS
    from fastapi import Request, UploadFile, File
    from fastapi.responses import HTMLResponse, JSONResponse
    globals()["Request"] = Request
    globals()["UploadFile"] = UploadFile
    if brains_dir:
        BRAINS = Path(brains_dir)

    def loi(e, ma=400):
        return JSONResponse({"ok": False, "error": str(e).replace("LOI: ", "")[:300]}, status_code=ma)

    async def body(request) -> dict:
        try:
            b = await request.json()
            return b if isinstance(b, dict) else {}
        except Exception:  # noqa: BLE001
            return {}

    @app.get("/tisa-sao-luu/")
    async def _trang():
        p = Path(__file__).resolve().parent.parent / "dashboard" / "tisa-sao-luu.html"
        try:
            return HTMLResponse(p.read_text(encoding="utf-8"), headers={"cache-control": "no-cache"})
        except OSError:
            return HTMLResponse("Thiếu trang Sao lưu", status_code=500)

    @app.get("/tisa-sao-luu/api/trang-thai")
    async def _tt_api():
        import asyncio
        return await asyncio.to_thread(trang_thai)

    @app.get("/tisa-sao-luu/api/uoc-tinh")
    async def _ut():
        import asyncio
        return await asyncio.to_thread(uoc_tinh)

    @app.post("/tisa-sao-luu/api/cai-dat")
    async def _cd(request: Request):
        try:
            return {"ok": True, "cau_hinh": luu_cau_hinh(await body(request))}
        except (ValueError, TypeError) as e:
            return loi(e)

    @app.post("/tisa-sao-luu/api/sao-luu")
    async def _sl(request: Request):
        b = await body(request)
        try:
            return chay_sao_luu(bool(b.get("lam_lai_goc")), "tay")
        except ValueError as e:
            return loi(e)

    @app.post("/tisa-sao-luu/api/dung")
    async def _dung():
        if _viec["loai"]:
            _viec["dung"] = True
        return {"ok": True}

    @app.post("/tisa-sao-luu/api/khoi-phuc")
    async def _kp(request: Request):
        b = await body(request)
        try:
            return chay_khoi_phuc(str(b.get("duong_dan") or ""), str(b.get("drive") or ""))
        except ValueError as e:
            return loi(e)

    @app.post("/tisa-sao-luu/api/nhan-tep")
    async def _nhan(request: Request):
        """Nhận các tệp anh chọn (gói goi-...zip, hoặc .zip Drive tải cả thư mục). Lưu vào sao-luu/nhan/tep, rồi tự khôi phục."""
        form = await request.form()
        tep = [v for v in form.getlist("tep") if hasattr(v, "read")]
        if not tep:
            return loi("Chưa chọn tệp nào.")
        if _viec["loai"]:
            return loi("Đang có việc khác chạy, chờ xong đã.")
        dich = DIR / "nhan" / "tep"
        shutil.rmtree(dich, ignore_errors=True)
        dich.mkdir(parents=True)
        for i, f in enumerate(tep):
            ten = re.sub(r"[^A-Za-z0-9._ -]", "_", os.path.basename(str(f.filename or "tep.zip")))[:120] or "tep.zip"
            with open(dich / ("%03d-%s" % (i, ten)), "wb") as out:
                while True:
                    buf = await f.read(4 * 1024 * 1024)
                    if not buf:
                        break
                    out.write(buf)
        try:
            return chay_khoi_phuc(str(dich), "")
        except ValueError as e:
            return loi(e)

    bat_lich()
