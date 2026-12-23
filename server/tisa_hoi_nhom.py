"""tisa_hoi_nhom.py - Menu Hội nhóm Facebook (V4.xx, Đợt 1): quản lý nhóm, kho bài, đăng theo đợt trên trình duyệt TISA, nhật ký.

Facebook đã đóng đường đăng bài vào hội nhóm qua API (2024), nên việc đăng làm trên trình duyệt TISA (tisa_browser) đúng như cộng sự
"Hải Hội Nhóm Facebook" đang làm qua chat, chỉ khác là chạy theo các bước cố định (không tốn AI mỗi nhóm) và anh theo dõi trên một trang.

Dữ liệu ở bộ não chính, thư mục 02-kien-thuc/hoi-nhom-facebook/ (dùng chung với cộng sự Hải):
  - danh-sach-nhom.csv   : sổ nhóm (giữ nguyên cột của skill dq-hoi-nhom-facebook)
  - nhat-ky-dang.csv     : mỗi lần đăng một dòng (gio,nhom,link_nhom,trang_thai,link_bai,ghi_chu)
  - hoi-nhom.json        : kho bài, các đợt đăng, cài đặt, nhật ký chi tiết
  - bai/<mã bài>/        : ảnh anh tải lên cho bài

Rào chắn (giữ nguyên rào của tisa_browser, không gỡ):
  - Chỉ bấm "Đăng" sau khi anh bấm "Duyệt và chạy" một đợt cụ thể (đúng bài, đúng danh sách nhóm, đúng số lượng). Khi trình duyệt TISA
    trả CAN_DUYET cho bước trên facebook.com trong lúc đợt đó đang chạy, menu duyệt thay anh bước đó và ghi nhật ký trình duyệt.
  - Giới hạn mỗi ngày, mỗi lượt, nghỉ ngẫu nhiên giữa hai nhóm; thấy Facebook báo chặn/hạn chế/xác minh thì dừng cả đợt và khoá 24 giờ.
  - Mật khẩu, mã xác thực, CAPTCHA: không đụng, đợt dừng chờ anh.
  - Nút Dừng ngay của trình duyệt TISA vẫn có hiệu lực.
"""
from __future__ import annotations

import asyncio
import builtins
import unicodedata
import urllib.parse
import csv
import io
import json
import random
import re
import subprocess
import sys
import threading
import time
import uuid
from pathlib import Path

from fastapi import Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse

ROOT = Path(__file__).resolve().parent.parent
D: dict = {}
_khoa = threading.RLock()
COT_NHOM = ["link_nhom", "ten_nhom", "thanh_vien", "chu_de", "da_tham_gia", "cho_phep_dang", "can_duyet_bai", "ghi_chu", "cap_nhat"]
COT_NK = ["gio", "nhom", "link_nhom", "trang_thai", "link_bai", "ghi_chu"]
DUOI_ANH = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".gif", ".jfif", ".pjpeg", ".pjp", ".bmp", ".avif", ".tif", ".tiff"}
DUOI_DOI = {".jfif", ".pjpeg", ".pjp", ".bmp", ".avif", ".tif", ".tiff"}      # Windows hay lưu ảnh web thành .jfif, Paint lưu .bmp: đổi sang .jpg trước khi đưa lên Facebook
ND_TOI_DA = 20000          # trước đây cắt im lặng ở 6000 chữ, bài dài mất phần cuối (thường là số điện thoại)
DUOI_VIDEO = {".mp4", ".mov", ".m4v", ".webm", ".avi", ".mkv", ".3gp"}
VIDEO_TOI_DA = 2 * 1024 * 1024 * 1024      # Facebook nhận video lớn hơn, nhưng tải qua trình duyệt lâu và dễ đứt; 2GB là vừa


def la_video(ten) -> bool:
    return Path(str(ten)).suffix.lower() in DUOI_VIDEO
MIEN_FB = ["facebook.com"]          # chỉ duyệt theo đợt các bước trên những tên miền này
CAI_DAT_GOC = {"tai_khoan": "", "xoay_tk": [], "toi_da_ngay": 20, "toi_da_luot": 10, "nghi_tu": 3, "nghi_den": 6, "cach_ngay": 2,
               "toi_da_xin_ngay": 10, "toi_da_nhan_ngay": 15, "toi_da_tra_loi_ngay": 30, "nghi_nhan_tu": 2, "nghi_nhan_den": 5,
               "tu_tra_loi": "co", "thong_tin_tra_loi": "", "tu_ten_ca_nhan": "co"}
TT_TEN = {"da_tra_loi": "Đã trả lời", "cho": "Chờ", "dang": "Đang đăng", "da_dang": "Đã lên", "da_hen": "Đã hẹn giờ trên Fanpage", "cho_duyet": "Chờ quản trị viên duyệt", "thu_ok": "Thử xong (chưa bấm Đăng)",
          "chua_tham_gia": "Chưa tham gia nhóm", "khong_xem": "Không xem được nhóm", "bi_chan": "Facebook chặn/hạn chế", "loi": "Lỗi", "bo_qua": "Bỏ qua",
          "can_anh": "Cần anh xử lý", "dung": "Đã dừng giữa chừng", "chua_ro": "Chưa chắc đã lên, anh xem lại",
          # Đợt 2, 3
          "moi": "Mới tìm thấy", "da_xin": "Đã gửi yêu cầu, chờ duyệt", "da_vao": "Đã vào nhóm", "can_tra_loi": "Cần anh xem nhóm này", "trong_so": "Đã có trong sổ",
          "duyet": "Đã duyệt, chờ gửi", "da_gui": "Đã gửi tin", "trung": "Đã nhắn trước đây", "bo": "Đã bỏ", "khong_nhan_duoc": "Không có nút Nhắn tin", "xong": "Xong"}

# Trạng thái chạy (trong bộ nhớ): một việc một lúc (đăng theo đợt hoặc lấy nhóm đã tham gia).
_viec = {"loai": "", "dot": "", "buoc": "", "dung": False, "bat_dau": 0.0, "nhom": "", "nghi_den": 0.0, "duyet_dot": "", "task": None}


# ---------------------------------------------------------------- lưu trữ
def print(*a, **k) -> None:  # noqa: A001
    """(23/12/2026) Ghi sổ máy chủ không bao giờ được làm chết việc đang chạy. Windows ghi tisa.log bằng bảng mã cũ (cp1252/cp1258): in chữ
    Việt là văng UnicodeEncodeError, đợt đăng dừng ngay trước khi mở Facebook mà không hiện lý do (tái hiện được trên Windows thật)."""
    try:
        builtins.print(*a, **k)
    except Exception:  # noqa: BLE001
        try:
            builtins.print(*(str(x).encode("ascii", "backslashreplace").decode("ascii") for x in a), **k)
        except Exception:  # noqa: BLE001
            pass


def _kien_nhan(viec, giay: float = 4.0):
    """(23/12/2026) Đọc/ghi tệp sổ, gặp lỗi khoá tệp thì chờ một chút rồi làm lại. Trên Windows, tệp đang được chương trình khác mở (trang Hội nhóm
    đang đọc, phần mềm diệt virus đang quét, OneDrive đang chép) thì thay tệp bị từ chối trong tích tắc; máy Mac không có chuyện này."""
    het, nghi = time.time() + giay, 0.02
    while True:
        try:
            return viec()
        except FileNotFoundError:
            raise
        except OSError:
            if time.time() >= het:
                raise
            time.sleep(nghi)
            nghi = min(nghi * 1.6, 0.4)


def _doc_chu(f: Path) -> str:
    """Đọc tệp chữ của sổ. Excel trên Windows hay lưu lại .csv bằng bảng mã cũ hoặc thêm dấu BOM ở đầu: vẫn đọc được, không làm hỏng cả trang."""
    b = _kien_nhan(f.read_bytes)
    for ma in ("utf-8-sig", "utf-16" if b[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig", "cp1258"):
        try:
            return b.decode(ma)
        except UnicodeError:
            continue
    return b.decode("cp1252", "replace")


def _thay_tep(f: Path, chu: str) -> None:
    """Ghi cả tệp: viết ra tệp tạm rồi thay vào chỗ cũ (đứt giữa chừng không mất sổ). Windows không cho thay vì có chương trình đang mở
    tệp thì chờ rồi thử lại; vẫn không được thì ghi thẳng vào tệp đó."""
    tam = f.with_suffix(".tmp")
    chu = chu.encode("utf-8", "replace").decode("utf-8")      # nửa ký tự biểu tượng (dán từ phần mềm cũ) không được làm hỏng việc lưu
    try:
        _kien_nhan(lambda: tam.write_text(chu, encoding="utf-8"), 2.0)
        _kien_nhan(lambda: tam.replace(f), 1.5)
    except OSError:
        _kien_nhan(lambda: f.write_text(chu, encoding="utf-8"), 3.0)


class SoBan(ValueError):
    """Sổ đang bị chương trình khác giữ, đọc hoặc ghi không được. Là ValueError để trang Hội nhóm hiện đúng câu này cho người dùng."""


def _thu_muc(brain: str = "brain") -> Path:
    p = Path(D["brain_root"](brain)) / "02-kien-thuc" / "hoi-nhom-facebook"
    p.mkdir(parents=True, exist_ok=True)
    return p


def _doc_json(brain="brain") -> dict:
    f = _thu_muc(brain) / "hoi-nhom.json"
    d = {}
    if f.is_file():
        for lan in range(6):
            try:
                d = json.loads(_kien_nhan(lambda: f.read_text(encoding="utf-8")))
                break
            except FileNotFoundError:
                break
            except OSError as e:
                # không được coi là sổ trống: lần ghi kế tiếp sẽ xoá sạch bài, đợt đăng và lịch của anh
                raise SoBan("Sổ Hội nhóm (hoi-nhom.json) đang bị chương trình khác giữ nên TISA chưa đọc được. Anh thử lại sau vài giây. (%s)" % type(e).__name__)
            except ValueError:
                if lan < 5:
                    time.sleep(0.1)          # có thể gặp đúng lúc tệp đang được ghi dở
                    continue
                try:                         # tệp hỏng thật: cất một bản để cứu, rồi mới dùng sổ trống
                    giu = f.with_name("hoi-nhom.hong-%s.json" % time.strftime("%Y%m%d-%H%M%S", time.localtime(f.stat().st_mtime)))
                    if not giu.exists():
                        giu.write_bytes(f.read_bytes())
                        print("[tisa_hoi_nhom] sổ hoi-nhom.json hỏng, đã cất bản cũ ở %s" % giu.name)
                except OSError:
                    pass
    if not isinstance(d, dict):
        d = {}
    d.setdefault("bai", [])
    d.setdefault("dot", [])
    d.setdefault("nhat_ky", [])
    d.setdefault("nhom_them", {})
    d["cai_dat"] = dict(CAI_DAT_GOC, **(d.get("cai_dat") or {}))
    d.setdefault("khoa_den", 0)
    d.setdefault("lich", [])
    d.setdefault("nhom_tim", [])
    d.setdefault("khach", [])
    d.setdefault("binh_luan", [])
    d.setdefault("nhom_loai", {})   # nhóm anh đã xoá vì không hợp: link -> {ten, luc}; Lấy nhóm / Tìm nhóm không tự thêm lại, không chọn để đăng
    d.setdefault("danh_muc", [])   # tên danh mục nhóm theo công việc (vd "Máy ảnh Fuji"); nhóm nào thuộc mục nào ghi ở nhom_them[link]["danh_muc"]
    return d


def _dau_xoa(d: dict, khoa: str, song: bool = False) -> None:
    """Dấu xoá/khôi phục cho bộ gộp hai máy (tisa_nhieu_may): số dương = đã xoá lúc đó, số âm = tạo lại lúc đó. Bên mới hơn thắng."""
    d.setdefault("da_xoa", {})[khoa] = (-1 if song else 1) * time.time()


def _ghi_json(d: dict, brain="brain") -> None:
    d["nhat_ky"] = d["nhat_ky"][-3000:]
    d["dot"] = d["dot"][-200:]
    d["nhom_tim"] = d.get("nhom_tim", [])[-500:]
    d["khach"] = d.get("khach", [])[-1500:]
    f = _thu_muc(brain) / "hoi-nhom.json"
    try:
        _thay_tep(f, json.dumps(d, ensure_ascii=False, indent=1))
    except OSError as e:
        raise SoBan("TISA không ghi được sổ Hội nhóm (hoi-nhom.json): tệp đang bị chương trình khác giữ hoặc ổ đĩa đầy. (%s)" % type(e).__name__)


def _chuan_link(u: str) -> str:
    u = str(u or "").strip()
    m = re.search(r"facebook\.com/groups/([^/?#\s]+)", u)
    return ("https://www.facebook.com/groups/%s/" % m.group(1)) if m else ""


def _doc_nhom(brain="brain") -> list:
    f = _thu_muc(brain) / "danh-sach-nhom.csv"
    if not f.is_file():
        return []
    try:
        chu = _doc_chu(f)
    except FileNotFoundError:
        return []
    except OSError as e:
        raise SoBan("TISA chưa đọc được sổ nhóm (danh-sach-nhom.csv) vì tệp đang bị chương trình khác giữ. Nếu anh đang mở tệp này bằng Excel thì đóng lại. (%s)" % type(e).__name__)
    out, thay = [], set()
    dau = (chu.splitlines() or [""])[0]
    ngan = ";" if dau.count(";") > dau.count(",") else "\t" if dau.count("\t") > dau.count(",") else ","      # Excel tiếng Việt lưu .csv bằng dấu chấm phẩy
    for r in csv.DictReader(io.StringIO(chu, newline=""), delimiter=ngan):
        link = _chuan_link(r.get("link_nhom"))
        if not link or link in thay:
            continue
        thay.add(link)
        out.append({k: str(r.get(k) or "").strip() for k in COT_NHOM} | {"link_nhom": link})
    return out


def _ghi_nhom(ds: list, brain="brain") -> None:
    f = _thu_muc(brain) / "danh-sach-nhom.csv"
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=COT_NHOM, extrasaction="ignore")
    w.writeheader()
    for r in ds:
        w.writerow({k: r.get(k, "") for k in COT_NHOM})
    try:
        _thay_tep(f, buf.getvalue())
    except OSError:
        raise SoBan("TISA chưa lưu được sổ nhóm vì tệp danh-sach-nhom.csv đang mở ở chương trình khác (thường là Excel). Anh đóng tệp đó rồi làm lại.")


_NK_CHO: dict = {}          # bộ não -> các dòng nhật ký chưa ghi được vào .csv vì tệp đang mở trong Excel; lần sau ghi bù


def _ghi_nk_csv(dong: dict, brain="brain") -> None:
    """Nhật ký .csv chỉ để anh mở xem (sổ chính là hoi-nhom.json): Excel đang mở tệp thì giữ dòng lại ghi sau, KHÔNG được làm dừng đợt đăng."""
    f = _thu_muc(brain) / "nhat-ky-dang.csv"
    cho = _NK_CHO.setdefault(str(brain), [])
    cho.append(dong)
    try:
        moi = not f.is_file()
        with f.open("a", encoding="utf-8", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=COT_NK, extrasaction="ignore")
            if moi:
                w.writeheader()
            w.writerows(cho)
        cho.clear()
    except OSError as e:
        del cho[:-500]
        print("[tisa_hoi_nhom] nhat-ky-dang.csv đang mở ở chương trình khác, còn %d dòng chờ ghi (%s)" % (len(cho), type(e).__name__))


_DN_CHO: dict = {}          # bộ não -> người đã nhắn chưa ghi được vào da-nhan-tin.csv


def _ghi_da_nhan(x: dict, chien_dich: str, brain="brain") -> None:
    """Ghi người vừa nhắn vào da-nhan-tin.csv. Tệp đang mở trong Excel thì giữ lại ghi sau: tin đã gửi rồi, không được để lượt gửi chết giữa chừng."""
    f = _thu_muc(brain) / "da-nhan-tin.csv"
    cho = _DN_CHO.setdefault(str(brain), [])
    cho.append([x.get("ho_so", ""), x.get("ten", ""), x.get("nhom", ""), time.strftime("%Y-%m-%d %H:%M"), chien_dich, "da_gui", ""])
    try:
        moi = not f.is_file()
        with f.open("a", encoding="utf-8", newline="") as fh:
            w = csv.writer(fh)
            if moi:
                w.writerow(["link_ca_nhan", "ten", "nhom_gap", "ngay_nhan", "chien_dich", "trang_thai", "phan_hoi"])
            w.writerows(cho)
        cho.clear()
    except OSError as e:
        print("[tisa_hoi_nhom] da-nhan-tin.csv đang mở ở chương trình khác, còn %d dòng chờ ghi (%s)" % (len(cho), type(e).__name__))


def _hom_nay() -> str:
    return time.strftime("%Y-%m-%d")


def _da_dang_hom_nay(d: dict, tk=None) -> int:
    """Số nhóm đã lên hôm nay; tk != None thì chỉ đếm của tài khoản đó (dòng cũ không ghi tk tính cho tài khoản mặc định)."""
    n = _hom_nay()
    mac = d["cai_dat"].get("tai_khoan") or ""
    return sum(1 for x in d["nhat_ky"] if str(x.get("luc", "")).startswith(n) and x.get("loai") != "trang" and x.get("tt") in ("da_dang", "cho_duyet", "chua_ro")
               and (tk is None or (x.get("tk") or mac) == tk))


def _thong_ke_bai(d: dict) -> dict:
    """Mỗi bài: đã lên bao nhiêu nhóm (đăng thật), bao nhiêu đợt, lần đăng gần nhất."""
    r: dict = {}
    for dot in d["dot"]:
        t = r.setdefault(dot.get("bai_id", ""), {"nhom": 0, "dot": 0, "cuoi": "", "loi": 0})
        t["dot"] += 1
        if dot.get("thu"):
            continue
        for v in (dot.get("kq") or {}).values():
            if v.get("tt") in ("da_dang", "cho_duyet"):
                t["nhom"] += 1
                t["cuoi"] = max(t["cuoi"], str(v.get("luc") or ""))
            elif v.get("tt") in ("loi", "bi_chan"):
                t["loi"] += 1
    return r


def _dem_tk_hom_nay(d: dict) -> dict:
    n, mac, r = _hom_nay(), d["cai_dat"].get("tai_khoan") or "", {}
    for x in d["nhat_ky"]:
        if str(x.get("luc", "")).startswith(n) and x.get("loai") != "trang" and x.get("tt") in ("da_dang", "cho_duyet", "chua_ro"):
            k = x.get("tk") or mac
            r[k] = r.get(k, 0) + 1
    return r


def _ds_xoay(d: dict) -> list:
    """Các tài khoản anh tick để xoay tua, đúng thứ tự, chỉ giữ trình duyệt còn tồn tại."""
    try:
        co = {x["id"] for x in _B().ds_ho_so()}
    except Exception:  # noqa: BLE001
        co = set()
    return [x for x in (d["cai_dat"].get("xoay_tk") or []) if x in co]


def _gioi_han_ngay(d: dict, tk_dot: str) -> int:
    """Giới hạn nhóm/ngày cho cả menu: xoay tua thì mỗi tài khoản được đúng mức ở Cài đặt, nên tổng nhân theo số tài khoản."""
    n = len(_ds_xoay(d)) if tk_dot == "xoay" else 1
    return int(d["cai_dat"]["toi_da_ngay"]) * max(1, n)


def _ten_nhom(link: str, ds: list) -> str:
    for r in ds:
        if r["link_nhom"] == link:
            return r.get("ten_nhom") or link
    return link


# ---------------------------------------------------------------- nhóm
def ds_nhom(brain="brain") -> list:
    with _khoa:
        ds = _doc_nhom(brain)
        d = _doc_json(brain)
    them = d["nhom_them"]
    ds = [r for r in ds if r["link_nhom"] not in d["nhom_loai"]]
    for r in ds:
        x = them.get(r["link_nhom"]) or {}
        r["lan_cuoi"] = x.get("lan_cuoi", "")
        r["so_lan"] = int(x.get("so_lan") or 0)
        r["tt_cuoi"] = x.get("tt_cuoi", "")
        r["da_tham_gia"] = _tg_that(r, x)
        r["bo_qua"] = bool(x.get("bo_qua"))
        r["danh_muc"] = x.get("danh_muc", "") if x.get("danh_muc", "") in d["danh_muc"] else ""
    return ds


def dua_vao_so(yc: dict, brain="brain") -> dict:
    """(V4.53, chủ 12/12) Nhóm đã xin vào / đã vào ở thẻ Tìm nhóm mà chưa nằm trong Sổ nhóm: anh bấm đưa vào sổ, chọn luôn danh mục.
    Nhóm anh từng xoá (Nhóm đã loại) mà anh chọn lại thì bỏ khỏi mục loại, vì anh tự chọn = muốn dùng lại."""
    links = [l for l in dict.fromkeys(_chuan_link(x) for x in (yc.get("links") or [])[:500]) if l]
    if not links:
        raise ValueError("Chọn nhóm cần đưa vào sổ.")
    ten = re.sub(r"\s+", " ", str(yc.get("danh_muc") or "")).strip()[:60]
    with _khoa:
        d = _doc_json(brain)
        if ten:
            cu = next((x for x in d["danh_muc"] if _bo_dau(x) == _bo_dau(ten)), None)
            if cu is None:
                if len(d["danh_muc"]) >= 50:
                    raise ValueError("Tối đa 50 danh mục.")
                d["danh_muc"].append(ten)
                _dau_xoa(d, "dm:" + ten, song=True)
                cu = ten
            ten = cu
        tim = {x["link"]: x for x in d["nhom_tim"]}
        ds = _doc_nhom(brain)
        co = {x["link_nhom"]: x for x in ds}
        them = 0
        for l in links:
            d["nhom_loai"].pop(l, None)
            if ten:
                d["nhom_them"].setdefault(l, {})["danh_muc"] = ten
            if l in co:
                continue
            x = tim.get(l) or {}
            tt = x.get("tt", "")
            ds.append({kk: "" for kk in COT_NHOM} | {"link_nhom": l, "ten_nhom": x.get("ten", ""), "chu_de": x.get("tu_khoa", ""),
                       "da_tham_gia": "co" if tt == "da_vao" else ("da_xin" if tt in ("da_xin", "can_tra_loi") else ""),
                       "thanh_vien": (re.search(r"([\d.,]+\s*[KkMmN]?)\s*(thành viên|members)", x.get("meta", "")) or [None, ""])[1],
                       "cap_nhat": _hom_nay(), "ghi_chu": "đưa vào sổ từ thẻ Tìm nhóm"})
            them += 1
        _ghi_nhom(ds, brain)
        _ghi_json(d, brain)
    return {"ok": True, "them": them, "co_san": len(links) - them, "danh_muc": ten}


# ---------------------------------------------------------------- danh mục nhóm (theo công việc)
# Lưu trong hoi-nhom.json, KHÔNG thêm cột vào danh-sach-nhom.csv vì cộng sự Hải đọc chung sổ đó.
def danh_muc(yc: dict, brain="brain") -> dict:
    viec = str(yc.get("viec") or "")
    ten = re.sub(r"\s+", " ", str(yc.get("ten") or "")).strip()[:60]
    with _khoa:
        d = _doc_json(brain)
        ds = d["danh_muc"]
        if viec == "them":
            if not ten:
                raise ValueError("Nhập tên danh mục.")
            if any(_bo_dau(x) == _bo_dau(ten) for x in ds):
                raise ValueError("Đã có danh mục này.")
            if len(ds) >= 50:
                raise ValueError("Tối đa 50 danh mục.")
            ds.append(ten)
            _dau_xoa(d, "dm:" + ten, song=True)
        elif viec == "doi_ten":
            moi = re.sub(r"\s+", " ", str(yc.get("ten_moi") or "")).strip()[:60]
            if ten not in ds or not moi:
                raise ValueError("Không tìm thấy danh mục hoặc tên mới trống.")
            if moi != ten and any(x != ten and _bo_dau(x) == _bo_dau(moi) for x in ds):
                raise ValueError("Đã có danh mục tên này.")
            ds[ds.index(ten)] = moi
            if moi != ten:
                _dau_xoa(d, "dm:" + ten)
                _dau_xoa(d, "dm:" + moi, song=True)
                d.setdefault("doi_ten_dm", {})[ten] = moi
            for x in d["bai"] + d["lich"]:
                if x.get("danh_muc") == ten:
                    x["danh_muc"] = moi
            for x in d["nhom_them"].values():
                if x.get("danh_muc") == ten:
                    x["danh_muc"] = moi
        elif viec == "xoa":
            if ten not in ds:
                raise ValueError("Không tìm thấy danh mục.")
            ds.remove(ten)
            _dau_xoa(d, "dm:" + ten)
            for x in d["bai"] + d["lich"]:
                if x.get("danh_muc") == ten:
                    x["danh_muc"] = ""
            for x in d["nhom_them"].values():
                if x.get("danh_muc") == ten:
                    x.pop("danh_muc", None)
        elif viec == "gan":
            if ten and ten not in ds:
                raise ValueError("Không tìm thấy danh mục.")
            links = [_chuan_link(l) for l in (yc.get("links") or [])][:500]
            for l in links:
                if not l:
                    continue
                x = d["nhom_them"].setdefault(l, {})
                if ten:
                    x["danh_muc"] = ten
                else:
                    x.pop("danh_muc", None)
        elif viec == "sap_xep":
            moi = [x for x in (yc.get("ds") or []) if x in ds]
            d["danh_muc"] = moi + [x for x in ds if x not in moi]
        else:
            raise ValueError("Việc không hợp lệ.")
        _ghi_json(d, brain)
    return {"ok": True, "danh_muc": d["danh_muc"]}


def luu_nhom(yc: dict, brain="brain") -> dict:
    link = _chuan_link(yc.get("link_nhom"))
    if not link:
        raise ValueError("Link nhóm phải có dạng facebook.com/groups/...")
    with _khoa:
        ds = _doc_nhom(brain)
        r = next((x for x in ds if x["link_nhom"] == link), None)
        if r is None:
            r = {k: "" for k in COT_NHOM} | {"link_nhom": link}
            ds.append(r)
        for k in ("ten_nhom", "chu_de", "ghi_chu", "thanh_vien", "da_tham_gia"):
            if k in yc:
                r[k] = str(yc.get(k) or "").strip()[:200]
        r["cap_nhat"] = _hom_nay()
        _ghi_nhom(ds, brain)
        if "bo_qua" in yc:
            d = _doc_json(brain)
            d["nhom_them"].setdefault(link, {})["bo_qua"] = bool(yc.get("bo_qua"))
            _ghi_json(d, brain)
    return {"ok": True}


def them_nhieu_nhom(van_ban: str, chu_de: str = "", brain="brain", danh_muc_ten: str = "") -> dict:
    links = []
    for m in re.finditer(r"facebook\.com/groups/[^\s,;\"'<>]+", str(van_ban or "")):
        l = _chuan_link(m.group(0))
        if l and l not in links:
            links.append(l)
    with _khoa:
        ds = _doc_nhom(brain)
        co = {x["link_nhom"] for x in ds}
        moi = [l for l in links if l not in co]
        d0 = _doc_json(brain)
        if any(l in d0["nhom_loai"] for l in links):   # anh tự dán link lại = muốn dùng lại nhóm đó
            for l in links:
                d0["nhom_loai"].pop(l, None)
            _ghi_json(d0, brain)
        for l in moi:
            ds.append({k: "" for k in COT_NHOM} | {"link_nhom": l, "chu_de": str(chu_de or "")[:80], "cap_nhat": _hom_nay(), "ghi_chu": "anh thêm tay"})
        _ghi_nhom(ds, brain)
        if danh_muc_ten:
            d = _doc_json(brain)
            if danh_muc_ten in d["danh_muc"]:
                for l in links:      # cả nhóm đã có trong sổ cũng được xếp vào danh mục vừa chọn
                    d["nhom_them"].setdefault(l, {})["danh_muc"] = danh_muc_ten
                _ghi_json(d, brain)
    return {"ok": True, "them": len(moi), "trung": len(links) - len(moi)}


def xoa_nhom(link, brain="brain") -> dict:
    """Xoá một hoặc nhiều nhóm khỏi sổ và ghi vào danh sách "đã loại" để Lấy nhóm đã tham gia / Tìm nhóm không thêm lại,
    đợt đăng và lịch không chọn tới. Không rời nhóm trên Facebook."""
    links = [_chuan_link(l) for l in (link if isinstance(link, list) else [link])][:500]
    links = [l for l in links if l]
    if not links:
        raise ValueError("Chưa chọn nhóm nào để xoá.")
    with _khoa:
        ds = _doc_nhom(brain)
        d = _doc_json(brain)
        ten = {x["link_nhom"]: x.get("ten_nhom", "") for x in ds}
        dong = {x["link_nhom"]: x for x in ds}
        for x in d["nhom_tim"]:
            ten.setdefault(x["link"], x.get("ten", ""))
            if x["link"] in links:
                x["tt"] = "bo"
        for l in links:
            cu = d["nhom_loai"].get(l) or {}
            d["nhom_loai"][l] = {"ten": ten.get(l, "") or cu.get("ten", ""), "luc": time.strftime("%Y-%m-%d %H:%M"),
                                 "dong": dong.get(l) or cu.get("dong") or {}}   # giữ nguyên dòng sổ để khôi phục đủ
        _ghi_nhom([x for x in ds if x["link_nhom"] not in links], brain)
        _ghi_json(d, brain)
    return {"ok": True, "xoa": len(links)}


def khoi_phuc_nhom(links, brain="brain") -> dict:
    """Đưa nhóm đã loại về lại sổ nhóm."""
    links = [_chuan_link(l) for l in (links if isinstance(links, list) else [links])][:500]
    with _khoa:
        d = _doc_json(brain)
        ds = _doc_nhom(brain)
        co = {x["link_nhom"] for x in ds}
        n = 0
        for l in links:
            x = d["nhom_loai"].pop(l, None)
            if x is None:
                continue
            n += 1
            if l not in co:
                ds.append({k: "" for k in COT_NHOM} | {"ten_nhom": x.get("ten", ""), "ghi_chu": "khôi phục từ nhóm đã loại"} | (x.get("dong") or {}) | {"link_nhom": l, "cap_nhat": _hom_nay()})
        _ghi_nhom(ds, brain)
        _ghi_json(d, brain)
    return {"ok": True, "khoi_phuc": n}


# ---------------------------------------------------------------- bài
def _sach_duong(tm) -> str:
    """Đường dẫn anh dán vào: "Sao chép dưới dạng đường dẫn" của Windows bọc trong ngoặc kép, có khi là file:///."""
    tm = str(tm or "").strip().strip("\"'\u201c\u201d\u2018\u2019\u202a\u200b").strip()
    if tm.lower().startswith("file://"):
        tm = urllib.parse.unquote(tm[7:])
        tm = tm[1:] if re.match(r"/[A-Za-z]:", tm) else tm
    return tm


def _tep_thu_muc(tm, brain="brain") -> tuple:
    """([ảnh, video trong thư mục anh chỉ], lý do nếu không lấy được). Thư mục sai, bị Windows cấm đọc hay ổ đã rút ra thì KHÔNG được làm hỏng cả trang."""
    tm = _sach_duong(tm)
    if not tm:
        return [], ""
    try:
        p = Path(tm).expanduser()
        if not p.is_absolute():
            p = Path(D["brain_root"](brain)) / tm
        if p.is_file():          # anh dán thẳng một tệp ảnh
            return ([p], "") if p.suffix.lower() in (DUOI_ANH | DUOI_VIDEO) else ([], "Tệp này không phải ảnh hay video: %s" % p.name)
        if not p.is_dir():
            return [], "Không thấy thư mục %s trên máy đang chạy TISA BOT." % tm
        ds = sorted(f for f in p.iterdir() if f.suffix.lower() in (DUOI_ANH | DUOI_VIDEO) and not f.name.startswith(".") and f.is_file())
        return ds, "" if ds else "Thư mục này không có ảnh hay video nào (TISA không lấy trong thư mục con)."
    except PermissionError:
        return [], "Máy không cho TISA đọc thư mục %s. Anh chép ảnh sang thư mục khác rồi chọn lại." % tm
    except (OSError, ValueError, RuntimeError) as e:
        return [], "Không đọc được thư mục ảnh (%s)." % type(e).__name__


def _anh_cua_bai(b: dict, brain="brain") -> list:
    """[(tên, đường dẫn)] ảnh của bài: ảnh tải lên trước (theo thứ tự anh xếp), rồi ảnh trong thư mục anh chỉ."""
    out, thay = [], set()
    goc = _thu_muc(brain) / "bai" / b["id"]
    for ten in b.get("anh") or []:
        f = goc / ten
        if f.is_file() and ten not in thay:
            out.append((ten, f))
            thay.add(ten)
    for f in _tep_thu_muc(b.get("thu_muc_anh"), brain)[0]:
        if f.name not in thay:
            out.append((f.name, f))
            thay.add(f.name)
    tt = [str(x) for x in (b.get("thu_tu_anh") or [])]
    # chưa xếp tay thì video đứng trước ảnh (1 video rồi nhiều ảnh phía sau, như bài Facebook thường thấy)
    out.sort(key=lambda x: (tt.index(x[0]) if x[0] in tt else len(tt), 0 if x[0] in tt or la_video(x[0]) else 1))
    return out[:15]


def _thieu_tep(b: dict, brain="brain") -> list:
    """Tên ảnh/video anh đã tải lên cho bài nhưng tệp không có trên máy này (ví dụ video trên 90MB không đồng bộ sang máy kia)."""
    goc = _thu_muc(brain) / "bai" / b["id"]
    return [t for t in (b.get("anh") or []) if not (goc / t).is_file()]


def thu_tu_anh(bid: str, ds: list, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        b = next((x for x in d["bai"] if x["id"] == bid), None)
        if b is None:
            raise ValueError("Không còn bài này.")
        co = [t for t, _f in _anh_cua_bai(b, brain)]
        b["thu_tu_anh"] = [x for x in dict.fromkeys(str(y) for y in ds or []) if x in co] + [x for x in co if x not in ds]
        _ghi_json(d, brain)
    return {"ok": True}


def _bai_ra(b: dict, brain="brain") -> dict:
    ds = _anh_cua_bai(b, brain)
    mb = {}
    for t, f in ds:
        if la_video(t):
            try:
                mb[t] = round(f.stat().st_size / 1048576, 1)
            except OSError:
                pass
    return dict(b, ds_anh=[t for t, _f in ds], ds_video=[t for t, _f in ds if la_video(t)], co_mb=mb, thieu_tep=_thieu_tep(b, brain),
                loi_thu_muc=_tep_thu_muc(b.get("thu_muc_anh"), brain)[1] if b.get("thu_muc_anh") else "")


def luu_bai(yc: dict, brain="brain") -> dict:
    nd = str(yc.get("noi_dung") or "").strip()
    nhap = bool(yc.get("nhap")) and len(nd) < 10          # thêm hình trước, chữ viết sau: giữ bài ở dạng nháp để hình có chỗ nằm
    if len(nd) < 10 and not nhap:
        raise ValueError("Bài chưa có nội dung. Anh viết hoặc dán nội dung vào ô Nội dung bài rồi bấm Lưu." if not nd else "Nội dung bài quá ngắn, cần ít nhất 10 chữ cái.")
    if len(nd) > ND_TOI_DA:
        raise ValueError("Bài dài %d chữ cái, quá giới hạn %d. Anh rút gọn rồi lưu lại." % (len(nd), ND_TOI_DA))
    with _khoa:
        d = _doc_json(brain)
        b = next((x for x in d["bai"] if x["id"] == yc.get("id")), None)
        if b is None and yc.get("id"):
            raise ValueError("Bài này đã bị xoá (có thể ở máy khác hoặc tab khác). Anh chép nội dung, bấm + Bài mới rồi dán lại.")
        if b is None:
            b = {"id": uuid.uuid4().hex[:8], "tao": time.strftime("%Y-%m-%d %H:%M"), "anh": [], "bien_the": []}
            d["bai"].append(b)
        b["ten"] = str(yc.get("ten") or "").strip()[:80] or ("Bài nháp %s" % time.strftime("%H:%M %d/%m") if nhap else nd.splitlines()[0][:80])
        if nhap:
            b["nhap"] = True
        else:
            b.pop("nhap", None)
        b["noi_dung"] = nd
        b["thu_muc_anh"] = _sach_duong(yc.get("thu_muc_anh"))[:400]
        if isinstance(yc.get("bien_the"), list):
            b["bien_the"] = [str(x).strip()[:ND_TOI_DA] for x in yc["bien_the"] if str(x).strip()][:5]
        if isinstance(yc.get("anh"), list):
            b["anh"] = [str(x) for x in yc["anh"] if str(x) in (b.get("anh") or [])]
        if "danh_muc" in yc:
            b["danh_muc"] = str(yc.get("danh_muc") or "") if str(yc.get("danh_muc") or "") in d["danh_muc"] else ""
        b["sua"] = time.strftime("%Y-%m-%d %H:%M")
        _ghi_json(d, brain)
    return {"ok": True, "bai": _bai_ra(b, brain)}


def bai_danh_muc(yc: dict, brain="brain") -> dict:
    """Xếp một hoặc nhiều bài vào danh mục (rỗng = chưa phân loại). Dùng chung danh mục với sổ nhóm."""
    ten = str(yc.get("danh_muc") or "")
    ids = set(str(x) for x in (yc.get("ids") or [yc.get("id")]) if x)
    with _khoa:
        d = _doc_json(brain)
        if ten and ten not in d["danh_muc"]:
            raise ValueError("Không tìm thấy danh mục.")
        n = 0
        for b in d["bai"]:
            if b["id"] in ids:
                b["danh_muc"] = ten
                n += 1
        _ghi_json(d, brain)
    return {"ok": True, "n": n}


def xoa_bai(bid: str, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        d["bai"] = [x for x in d["bai"] if x["id"] != bid]
        _dau_xoa(d, "bai:" + bid)
        _ghi_json(d, brain)
    return {"ok": True}


def _doi_anh(tu: Path, ra: Path, ten: str) -> str:
    """Ảnh Facebook không nhận chắc (.jfif, .bmp, .avif, .tif) hoặc đuôi lạ: đổi sang .jpg, ảnh có nền trong suốt thì .png. Trả đuôi mới."""
    try:
        from PIL import Image, ImageOps
        with Image.open(tu) as im:
            if im.format in ("JPEG", "MPO"):
                return ".jpg"                    # đã là JPEG thật, chỉ sai đuôi: giữ nguyên từng byte
            if im.format in ("PNG", "GIF", "WEBP"):
                return "." + im.format.lower()
            icc = im.info.get("icc_profile")
            im = ImageOps.exif_transpose(im)
            trong = im.mode in ("RGBA", "LA", "PA") and im.convert("RGBA").getchannel("A").getextrema()[0] < 250
            if trong:
                im.convert("RGBA").save(ra, "PNG")
                return ".png"
            im.convert("RGB").save(ra, "JPEG", quality=93, **({"icc_profile": icc} if icc else {}))
            return ".jpg"
    except Exception as e:  # noqa: BLE001
        print("[tisa_hoi_nhom doi anh] %s: %s" % (type(e).__name__, str(e)[:120]))
        raise ValueError("Không đọc được ảnh %s. TISA nhận ảnh jpg, jfif, png, webp, heic, gif, bmp, avif, tif và video mp4, mov, m4v, webm." % (ten or ""))


def them_anh(bid: str, ten: str, du_lieu, brain="brain") -> dict:
    """Thêm một ảnh hoặc video vào bài. du_lieu là bytes hoặc tệp đang mở (video lớn được chép thẳng ra ổ, không đọc hết vào bộ nhớ)."""
    duoi = Path(ten).suffix.lower()
    vd = duoi in DUOI_VIDEO
    la = duoi not in DUOI_ANH and not vd          # đuôi lạ hoặc không có đuôi: vẫn thử mở như ảnh, mở được thì nhận
    if isinstance(du_lieu, (bytes, bytearray)):
        co = len(du_lieu)
    else:
        du_lieu.seek(0, 2)
        co = du_lieu.tell()
        du_lieu.seek(0)
    if not co:
        raise ValueError("Tệp rỗng.")
    if not vd and co > 25 * 1024 * 1024:
        raise ValueError("Ảnh quá 25MB.")
    if vd and co > VIDEO_TOI_DA:
        raise ValueError("Video quá 2GB. Anh nén nhỏ lại (xuất 1080p) rồi tải lên.")
    with _khoa:
        d = _doc_json(brain)
        b = next((x for x in d["bai"] if x["id"] == bid), None)
        if b is None:
            raise ValueError("Không còn bài này.")
        if len(b.get("anh") or []) >= 15:
            raise ValueError("Mỗi bài tối đa 15 ảnh và video.")
        if vd and sum(1 for x in b.get("anh") or [] if la_video(x)) >= 3:
            raise ValueError("Mỗi bài tối đa 3 video.")
        goc = _thu_muc(brain) / "bai" / bid
        goc.mkdir(parents=True, exist_ok=True)
        ma = "%02d-%s" % (len(b.get("anh") or []) + 1, uuid.uuid4().hex[:6])
    tam = goc / (ma + ".dang-tai")
    try:
        if isinstance(du_lieu, (bytes, bytearray)):
            tam.write_bytes(du_lieu)
        else:
            import shutil
            with open(tam, "wb") as g:
                shutil.copyfileobj(du_lieu, g, 4 * 1024 * 1024)
        if la or duoi in DUOI_DOI:
            duoi = _doi_anh(tam, goc / (ma + ".doi"), ten)
        ten_moi = ma + duoi
        nguon = goc / (ma + ".doi") if (goc / (ma + ".doi")).is_file() else tam
        try:
            _kien_nhan(lambda: nguon.replace(goc / ten_moi), 4.0)
        except OSError:          # phần mềm diệt virus giữ tệp vừa ghi, không cho đổi tên: chép sang tên mới
            _kien_nhan(lambda: (goc / ten_moi).write_bytes(nguon.read_bytes()), 4.0)
    except OSError as e:
        raise ValueError("Máy không cho TISA cất tệp này (%s). Thường do phần mềm diệt virus hoặc OneDrive đang giữ tệp, hoặc ổ đĩa đầy: anh thử lại sau vài giây." % type(e).__name__)
    finally:
        for x in (tam, goc / (ma + ".doi")):
            try:
                x.unlink(missing_ok=True)
            except OSError:
                pass
    with _khoa:
        d = _doc_json(brain)
        b = next((x for x in d["bai"] if x["id"] == bid), None)
        if b is None:
            (goc / ten_moi).unlink(missing_ok=True)
            raise ValueError("Không còn bài này.")
        cu = [t for t, _f in _anh_cua_bai(b, brain)]
        b.setdefault("anh", []).append(ten_moi)
        if vd:      # video mới đứng sau các video đã có, trước mọi ảnh
            k = sum(1 for t in cu if la_video(t))
            b["thu_tu_anh"] = cu[:k] + [ten_moi] + cu[k:]
        elif b.get("thu_tu_anh"):
            b["thu_tu_anh"] = cu + [ten_moi]
        _ghi_json(d, brain)
    return {"ok": True, "ten": ten_moi, "video": vd}


def bo_anh(bid: str, ten: str, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        b = next((x for x in d["bai"] if x["id"] == bid), None)
        if b and ten in (b.get("anh") or []):
            b["anh"].remove(ten)
            try:
                (_thu_muc(brain) / "bai" / bid / ten).unlink()
            except OSError:
                pass
            _ghi_json(d, brain)
    return {"ok": True}


def tep_anh(bid: str, ten: str, brain="brain"):
    d = _doc_json(brain)
    b = next((x for x in d["bai"] if x["id"] == bid), None)
    if not b:
        return None
    for t, f in _anh_cua_bai(b, brain):
        if t == ten:
            return f
    return None


async def ai_bien_the(bid: str, brain="brain") -> dict:
    d = _doc_json(brain)
    b = next((x for x in d["bai"] if x["id"] == bid), None)
    if not b:
        raise ValueError("Không còn bài này.")
    if not D.get("ask"):
        raise ValueError("Bộ não chính chưa sẵn sàng để viết.")
    he = ("Bạn viết lại bài đăng hội nhóm Facebook bằng tiếng Việt cho chủ doanh nghiệp. Giữ ĐÚNG mọi sự thật trong bài gốc: giá, diện tích, địa chỉ, "
          "số điện thoại, ưu đãi, thời hạn. Không thêm thông tin, cam kết hay ưu đãi mới. Không dùng dấu gạch ngang dài.")
    cau = ("BÀI GỐC:\n" + b["noi_dung"] + "\n\nViết 3 bản khác nhau để đăng ở các nhóm khác nhau (tránh Facebook coi là bài trùng): đổi câu mở đầu, "
           "thứ tự ý, cách nói; độ dài tương đương bài gốc; giữ xuống dòng dễ đọc; giữ số điện thoại và lời kêu gọi cuối bài. "
           'Trả lời DUY NHẤT một JSON: {"ban": ["bản 1", "bản 2", "bản 3"]}')
    kq = await D["ask"](he, cau)
    m = re.search(r"\{.*\}", kq or "", re.S)
    try:
        ban = [str(x).strip() for x in json.loads(m.group(0)).get("ban", []) if str(x).strip()][:3] if m else []
    except ValueError:
        ban = []
    if not ban:
        raise ValueError("AI chưa viết được, thử lại.")
    return {"ok": True, "ban": ban}


async def ai_viet_lai(noi_dung: str, yeu_cau: str = "") -> dict:
    nd = str(noi_dung or "").strip()
    if len(nd) < 10:
        raise ValueError("Viết nội dung bài trước rồi nhờ AI viết lại.")
    if not D.get("ask"):
        raise ValueError("Bộ não chính chưa sẵn sàng để viết.")
    he = ("Bạn là người viết bài bán hàng cho hội nhóm Facebook ở Việt Nam. Viết lại bài cho hấp dẫn, dễ đọc trên điện thoại: câu mở đầu gây chú ý, "
          "ý chính rõ, xuống dòng ngắn, vài biểu tượng cảm xúc vừa phải, lời kêu gọi cuối bài rõ ràng. Giữ ĐÚNG mọi sự thật trong bài gốc: giá, diện tích, "
          "địa chỉ, số điện thoại, ưu đãi, thời hạn. Không thêm thông tin, cam kết hay ưu đãi mới. Không dùng dấu gạch ngang dài. Không viết hoa toàn bộ câu.")
    cau = "BÀI GỐC:\n" + nd[:ND_TOI_DA] + ("\n\nANH MUỐN: " + str(yeu_cau)[:400] if str(yeu_cau or "").strip() else "") + "\n\nChỉ trả lời bài đã viết lại, không giải thích."
    kq = str(await D["ask"](he, cau) or "").strip()
    kq = re.sub(r"^```[a-z]*\n?|\n?```$", "", kq).strip()
    if len(kq) < 10:
        raise ValueError("AI chưa viết được, thử lại.")
    return {"ok": True, "noi_dung": kq}


async def _ai_ban_rieng(noi_dung: str, nhom: list) -> dict:
    """Mỗi nhóm một bản chữ khác nhau (giữ đúng sự thật), hợp với tên và chủ đề nhóm. Trả {link: bản}.
    Mỗi nhóm hỏi AI một lượt riêng, trả chữ thường (không JSON): bài dài viết 5 bản một lần dễ bị cắt cụt nên trước đây hay rơi về bản chung."""
    if not D.get("ask") or not nhom:
        return {}
    he = ("Bạn viết lại bài đăng hội nhóm Facebook bằng tiếng Việt thành một bản KHÁC HẲN bài gốc (câu mở đầu, thứ tự ý, cách nói, biểu tượng) để Facebook "
          "không coi là bài trùng, hợp với tên và chủ đề nhóm. Giữ ĐÚNG mọi sự thật: giá, diện tích, địa chỉ, số điện thoại, ưu đãi, thời hạn. "
          "Không thêm thông tin hay cam kết mới. Không dùng dấu gạch ngang dài. Xuống dòng ngắn dễ đọc. Độ dài tương đương bài gốc.")
    sem = asyncio.Semaphore(3)
    out = {}

    async def mot(i, x):
        # (23/12/2026) Ghép chữ bằng dấu cộng, KHÔNG đưa bài của khách vào khuôn "%": bài có "100% linen" làm cả đợt "Mỗi nhóm một bản" dừng ở 0 nhóm.
        cau = ("BÀI GỐC:\n" + noi_dung[:5000] + "\n\nNHÓM: " + str(x.get("ten_nhom") or x["link_nhom"]) + " (chủ đề: " + str(x.get("chu_de") or "") + ")\nĐây là bản số " + str(i + 1) +
               ", phải khác các bản khác.\n\nChỉ trả lời bài đã viết lại, không giải thích, không tiêu đề kiểu 'Bản cho nhóm'.")
        async with sem:
            for lan in range(2):
                try:
                    kq = str(await asyncio.wait_for(D["ask"](he, cau), 240) or "").strip()
                    kq = re.sub(r"^```[a-z]*\n?|\n?```$", "", kq).strip()
                    if len(kq) >= max(30, len(noi_dung) // 4):
                        out[x["link_nhom"]] = kq[:ND_TOI_DA]
                        return
                    print("[tisa_hoi_nhom ai_ban_rieng] %s: AI trả quá ngắn (%d chữ)" % (x["link_nhom"], len(kq)))
                except Exception as e:  # noqa: BLE001
                    print("[tisa_hoi_nhom ai_ban_rieng] %s lần %d: %s: %s" % (x["link_nhom"], lan + 1, type(e).__name__, e))
    # Một nhóm viết hỏng hay AI chậm thì nhóm đó dùng bản chung, không kéo đổ cả đợt; tối đa 8 phút cho mọi nhóm.
    ds = [asyncio.ensure_future(mot(i, x)) for i, x in enumerate(nhom)]
    han, con, xong = time.time() + 480, set(ds), set()
    try:
        while con and time.time() < han and not (_viec["loai"] == "dang" and _viec["dung"]):      # bấm Dừng thì dừng ngay, không chờ AI viết xong
            _x, con = await asyncio.wait(con, timeout=1)
            xong |= _x
    except asyncio.CancelledError:
        for t in ds:
            t.cancel()
        raise
    for t in con:
        t.cancel()
    for t in xong:
        if not t.cancelled() and t.exception() is not None:
            print("[tisa_hoi_nhom ai_ban_rieng] %s: %s" % (type(t.exception()).__name__, t.exception()))
    return out


_dang_viet_ban: dict = {}      # đợt -> số lượt AI đang viết bản riêng (em Hân chờ viết xong mới đưa thẻ xin đồng ý)


async def ai_ban_rieng_dot(did: str, brain="brain") -> dict:
    _dang_viet_ban[did] = _dang_viet_ban.get(did, 0) + 1
    try:
        return await _viet_ban_dot(did, brain)
    finally:
        _dang_viet_ban[did] -= 1        # để lại số 0: biết là đợt này đã viết xong một lần, dù được hay không


async def _viet_ban_dot(did: str, brain="brain") -> dict:
    d = _doc_json(brain)
    dot = next((x for x in d["dot"] if x["id"] == did), None)
    if not dot:
        raise ValueError("Không còn đợt này.")
    b = next((x for x in d["bai"] if x["id"] == dot["bai_id"]), None)
    if not b:
        raise ValueError("Không còn bài của đợt này.")
    if not D.get("ask"):
        raise ValueError("Bộ não chính chưa sẵn sàng để viết.")
    so = {x["link_nhom"]: x for x in _doc_nhom(brain)}
    con = [l for l in dot["nhom"] if dot["kq"].get(l, {}).get("tt") in ("cho", "loi", "can_anh")]
    ban = await _ai_ban_rieng(b["noi_dung"], [so.get(l) or {"link_nhom": l} for l in con])
    if not ban:
        raise ValueError("AI chưa viết được, thử lại.")
    with _khoa:
        d = _doc_json(brain)
        dot = next((x for x in d["dot"] if x["id"] == did), None)
        if dot:
            dot.setdefault("ban_rieng", {}).update(ban)
            _ghi_json(d, brain)
    return {"ok": True, "so": len(ban)}


def sua_ban_rieng(did: str, link: str, noi_dung: str, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        dot = next((x for x in d["dot"] if x["id"] == did), None)
        if not dot or link not in dot["nhom"]:
            raise ValueError("Không còn đợt hoặc nhóm này.")
        nd = str(noi_dung or "").strip()
        if nd:
            dot.setdefault("ban_rieng", {})[link] = nd[:ND_TOI_DA]
        else:
            dot.get("ban_rieng", {}).pop(link, None)
        _ghi_json(d, brain)
    return {"ok": True}


# ---------------------------------------------------------------- đợt đăng
def tao_dot(yc: dict, brain="brain") -> dict:
    with _khoa:
        return _tao_dot(yc, brain)


def _tao_dot(yc: dict, brain="brain") -> dict:
    if True:
        d = _doc_json(brain)
        b = next((x for x in d["bai"] if x["id"] == yc.get("bai_id")), None)
        if not b:
            raise ValueError("Chọn bài trước.")
        if len(str(b.get("noi_dung") or "").strip()) < 10:
            raise ValueError("Bài \"%s\" chưa có nội dung. Mở bài ở thẻ Bài viết, dán nội dung rồi lưu lại trước khi đăng." % b.get("ten", ""))
        ds = {x["link_nhom"] for x in _doc_nhom(brain)} - set(d["nhom_loai"])
        nhom = []
        for l in yc.get("nhom") or []:
            l = _chuan_link(l)
            if l and l in ds and l not in nhom:
                nhom.append(l)
        if not nhom:
            raise ValueError("Chọn ít nhất một nhóm.")
        toi_da = int(d["cai_dat"]["toi_da_luot"])
        if yc.get("tk") == "xoay":
            nx = len(_ds_xoay(d))
            if nx < 2:
                raise ValueError("Xoay tua cần ít nhất 2 tài khoản được tick ở Cài đặt > Tài khoản Facebook.")
            toi_da *= nx
        if len(nhom) > toi_da:
            raise ValueError("Mỗi lượt tối đa %d nhóm (đổi ở Cài đặt). Đang chọn %d." % (toi_da, len(nhom)))
        dot = {"id": uuid.uuid4().hex[:8], "bai_id": b["id"], "ten_bai": b.get("ten", ""), "nhom": nhom, "thu": bool(yc.get("thu")),
               "tao": time.strftime("%Y-%m-%d %H:%M"), "trang_thai": "cho_duyet", "kq": {l: {"tt": "cho"} for l in nhom}}
        if yc.get("tu_lich"):
            dot["tu_lich"] = str(yc["tu_lich"])
        if yc.get("tk"):
            dot["tk"] = str(yc["tk"])[:40]
        if yc.get("ai_rieng"):
            dot["ai_rieng"] = True
        if str(yc.get("danh_muc") or "") in d["danh_muc"]:
            dot["danh_muc"] = str(yc["danh_muc"])
        dot["stt"] = 1 + max([x.get("stt") or i + 1 for i, x in enumerate(d["dot"])] or [0])   # số thứ tự cố định của đợt
        d["dot"].append(dot)
        _ghi_json(d, brain)
    return {"ok": True, "dot": dot}


def dang_that(did: str, brain="brain") -> dict:
    """Đợt chạy thử đã soạn ổn: tạo đợt ĐĂNG THẬT cùng bài, cùng tài khoản, cùng các nhóm (bỏ nhóm báo chưa tham gia / không xem được),
    giữ nguyên bản chữ từng nhóm anh đã xem, rồi chạy luôn (anh đã bấm xác nhận ở hộp Duyệt đăng bài thật)."""
    with _khoa:
        d = _doc_json(brain)
        g = next((x for x in d["dot"] if x["id"] == did), None)
        if not g:
            raise ValueError("Không còn đợt này.")
        if not g.get("thu"):
            raise ValueError("Đợt này đã là đợt đăng thật.")
        nhom = [l for l in g["nhom"] if (g["kq"].get(l) or {}).get("tt") not in ("chua_tham_gia", "khong_xem", "bi_chan")]
        if not nhom:
            raise ValueError("Không còn nhóm nào đăng được trong đợt thử này.")
    moi = _tao_dot({"bai_id": g["bai_id"], "nhom": nhom, "thu": False, "tk": g.get("tk", ""), "ai_rieng": g.get("ai_rieng")}, brain)["dot"]
    with _khoa:
        d = _doc_json(brain)
        for x in d["dot"]:
            if x["id"] == moi["id"]:
                x["ban_rieng"] = {l: v for l, v in (g.get("ban_rieng") or {}).items() if l in nhom}
                x["tu_thu"] = did
        _ghi_json(d, brain)
    duyet_chay(moi["id"], brain)
    return {"ok": True, "dot": moi["id"], "so": len(nhom)}


def xoa_dot(did: str, brain="brain") -> dict:
    with _khoa:
        if _viec["dot"] == did and _viec["loai"]:
            raise ValueError("Đợt đang chạy, bấm Dừng trước.")
        d = _doc_json(brain)
        d["dot"] = [x for x in d["dot"] if x["id"] != did]
        _ghi_json(d, brain)
    return {"ok": True}


def luu_cai_dat(yc: dict, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        c = d["cai_dat"]
        for k, lo, hi in (("toi_da_ngay", 1, 30), ("toi_da_luot", 1, 15), ("nghi_tu", 1, 30), ("nghi_den", 1, 60), ("cach_ngay", 0, 30),
                          ("toi_da_xin_ngay", 1, 20), ("toi_da_nhan_ngay", 1, 30), ("toi_da_tra_loi_ngay", 1, 60), ("nghi_nhan_tu", 1, 30), ("nghi_nhan_den", 1, 60)):
            if k in yc:
                try:
                    c[k] = max(lo, min(hi, int(yc[k])))
                except (TypeError, ValueError):
                    pass
        if c["nghi_den"] < c["nghi_tu"]:
            c["nghi_den"] = c["nghi_tu"]
        if c["nghi_nhan_den"] < c["nghi_nhan_tu"]:
            c["nghi_nhan_den"] = c["nghi_nhan_tu"]
        if "tu_tra_loi" in yc:
            c["tu_tra_loi"] = "khong" if str(yc.get("tu_tra_loi")) == "khong" else "co"
        if "tu_ten_ca_nhan" in yc:
            c["tu_ten_ca_nhan"] = "khong" if str(yc.get("tu_ten_ca_nhan")) == "khong" else "co"
        if "thong_tin_tra_loi" in yc:
            c["thong_tin_tra_loi"] = str(yc.get("thong_tin_tra_loi") or "").strip()[:1500]
        if "tai_khoan" in yc:
            c["tai_khoan"] = str(yc.get("tai_khoan") or "")[:40]
        if "xoay_tk" in yc:
            ds_x = []
            for x in yc.get("xoay_tk") or []:
                x = str(x)[:40]
                if x and x not in ds_x:
                    ds_x.append(x)
            c["xoay_tk"] = ds_x[:10]
        if yc.get("mo_khoa_tk"):
            d.get("khoa_tk", {}).pop(str(yc["mo_khoa_tk"]), None)
        if yc.get("mo_khoa"):
            d["khoa_tk"] = {}
            d["khoa_den"] = 0
        _ghi_json(d, brain)
    return {"ok": True, "cai_dat": c}


# ---------------------------------------------------------------- trình duyệt
def _B():
    import tisa_browser
    return tisa_browser


def trinh_duyet() -> dict:
    try:
        B = _B()
        cur = B.hs_dang_dung()
        ds = [{"id": x["id"], "ten": x.get("ten", ""), "ngoai": x.get("loai") == "ngoai", "dang_dung": x["id"] == cur} for x in B.ds_ho_so()]
        return {"ok": True, "ds": ds, "dang_dung": cur, "muc": B.muc_hien_tai()}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": "Trình duyệt TISA chưa sẵn sàng: %s" % str(e)[:120], "ds": []}


def _tk_dung(tk: str = "", brain="brain") -> str:
    """Trình duyệt (tài khoản Facebook) dùng cho việc này: của đợt/lịch, không có thì tài khoản mặc định của menu, cuối cùng là trình duyệt TISA BOT đang dùng."""
    B = _B()
    co = {x["id"] for x in B.ds_ho_so()}
    for x in (tk, _doc_json(brain)["cai_dat"].get("tai_khoan")):
        if x and x in co:
            return x
    return B.hs_dang_dung()


def ds_tai_khoan(brain="brain") -> dict:
    B = _B()
    mac = _tk_dung("", brain)
    ghim = _ghim_chrome()
    ds, hs = [], B.ds_ho_so()
    if len(hs) > 1:
        from concurrent.futures import ThreadPoolExecutor
        with ThreadPoolExecutor(min(8, len(hs))) as nhieu:      # dò cùng lúc: nhiều tài khoản cũng chỉ chờ bằng một
            dong = list(nhieu.map(B._dong_hs, hs))
    else:
        dong = [B._dong_hs(x) for x in hs]
    for x, y in zip(hs, dong):
        ds.append({"id": x["id"], "ten": x.get("ten", ""), "ngoai": x.get("loai") == "ngoai", "ho_so_chrome": (x.get("ten_ho_so_chrome") or ((ghim.get("ten") or ghim.get("thu_muc") or "") if not ghim.get("rieng") else "")) if x.get("loai") == "ngoai" else "",
                   "chrome_rieng": bool(x.get("thu_muc_chrome")), "nhap_tu": y.get("nhap_tu", ""), "dang_chay": bool(y.get("dang_chay")),
                   "mac_dinh": x["id"] == mac, "fb": _fb_dn.get(x["id"], ""), "ngam": bool(x.get("ngam") or x.get("khung")), "khung": bool(x.get("khung"))})
    return {"ok": True, "ds": ds, "mac_dinh": mac}


_fb_dn: dict = {}   # id trình duyệt -> "co" / "khong" (lần kiểm gần nhất)


async def kiem_fb(tk: str) -> dict:
    B = _B()
    if tk not in {x["id"] for x in B.ds_ho_so()}:
        raise ValueError("Không còn trình duyệt này.")
    tok = B._HS.set(tk)
    try:
        ds = await B.trang_da_dang_nhap(tk)
    finally:
        B._HS.reset(tok)
    co = any(x["mien"] == "facebook.com" and x["phien"] for x in ds)
    _fb_dn[tk] = "co" if co else "khong"
    return {"ok": True, "fb": _fb_dn[tk], "dang_chay": bool(ds) or B._cong_mo(B._cong(tk))}


def _ghim_chrome() -> dict:
    try:
        import tisa_chong_chen as CC
        return CC.doc_da_chon() or {}
    except Exception:  # noqa: BLE001
        return {}


async def dung_ho_so_chrome(thu_muc: str, brain="brain") -> dict:
    """Dùng LUÔN một hồ sơ Chrome anh đã đăng nhập sẵn (không chép, không tạo trình duyệt mới): hồ sơ đó thành MỘT thẻ tài khoản riêng trong menu
    (nhiều hồ sơ = nhiều tài khoản, xoay tua được), đặt làm mặc định và mở tab Facebook trong đúng hồ sơ. Chrome hỏi "Cho phép gỡ lỗi từ xa" thì anh bấm Cho phép."""
    import tisa_chong_chen as CC
    B = _B()
    if _viec["loai"]:
        raise ValueError("Đang có việc chạy, chờ xong hoặc bấm Dừng.")
    h = next((x for x in CC.liet_ke_ho_so() if x["thu_muc"] == thu_muc), None)
    if not h:
        raise ValueError("Không thấy hồ sơ Chrome này trên máy.")
    x = B.tao_ho_so_chrome_rieng(h["thu_muc"], h.get("ten") or h["thu_muc"], h.get("email", ""))
    if not x.get("ok"):
        raise ValueError(x.get("loi") or "Không thêm được hồ sơ này.")
    with _khoa:
        d = _doc_json(brain)
        d["cai_dat"]["tai_khoan"] = x["id"]
        _ghi_json(d, brain)
    _fb_dn.pop(x["id"], None)
    tok = B._HS.set(x["id"])
    try:
        kq = await asyncio.wait_for(B.mo_trinh_duyet("https://www.facebook.com/", x["id"]), 90)
    except asyncio.TimeoutError:
        kq = {"ok": False, "loi": "Chrome chưa trả lời sau 90 giây. Nếu Chrome hỏi \"Cho phép gỡ lỗi từ xa\" anh bấm Cho phép rồi bấm Mở để đăng nhập."}
    except Exception as e:  # noqa: BLE001
        kq = {"ok": False, "loi": str(e)[:200]}
    finally:
        B._HS.reset(tok)
    return {"ok": True, "id": x["id"], "co_san": bool(x.get("co_san")), "mo_duoc": bool(kq.get("ok")), "tin": str(kq.get("loi") or "")[:300], "ten": x["ten"]}


async def xoa_tai_khoan(tk: str, brain="brain") -> dict:
    """Xoá một tài khoản (trình duyệt) khỏi menu. Trình duyệt riêng của TISA: xoá luôn bản đăng nhập TISA đã chép (không đụng Chrome gốc của anh).
    "Chrome của anh": chỉ bỏ khỏi danh sách, dữ liệu Chrome giữ nguyên."""
    B = _B()
    if tk not in {x["id"] for x in B.ds_ho_so()}:
        raise ValueError("Không còn trình duyệt này.")
    if _viec["loai"]:
        raise ValueError("Đang có việc chạy, chờ xong hoặc bấm Dừng rồi mới xoá.")
    r = await B.xoa_ho_so(tk)
    if not r.get("ok"):
        raise ValueError(r.get("loi") or "Không xoá được.")
    with _khoa:
        d = _doc_json(brain)
        c = d["cai_dat"]
        if c.get("tai_khoan") == tk:
            c["tai_khoan"] = ""
        c["xoay_tk"] = [x for x in (c.get("xoay_tk") or []) if x != tk]
        _ghi_json(d, brain)
    _fb_dn.pop(tk, None)
    return {"ok": True}


async def _cho_dong(tk: str, giay: float = 15) -> None:
    B = _B()
    bd = time.time()
    while time.time() - bd < giay and B._cong_mo(B._cong(tk)):
        await asyncio.sleep(0.5)


async def _dat_tk(tk: str) -> None:
    """(V4.59) Chọn trình duyệt cho việc này, và đưa nó về đúng chế độ anh chọn: bật Chạy ngầm mà cửa sổ đăng nhập còn mở thì đóng cửa sổ đó
    (lệnh mở trang kế tiếp tự bật lại không cửa sổ, đăng nhập giữ nguyên); tắt Chạy ngầm mà đang chạy ngầm thì đóng để bật lại có cửa sổ."""
    B = _B()
    B._HS.set(tk)
    try:
        x = next((y for y in B.ds_ho_so() if y["id"] == tk), None)
        if hasattr(B, "_HS_RIENG"):
            # Trình duyệt riêng của TISA, hoặc thẻ MỘT hồ sơ Chrome cụ thể (vd "QUẢNG CÁO FB TISA" = Profile 2): giữ đúng tài khoản này cho việc. Không giữ thì
            # mỗi lệnh trình duyệt kéo về trình duyệt mặc định (hồ sơ Chrome ghim, vd "TiSa"), tab vừa mở đúng Profile 2 bị coi là sai hồ sơ (SAI_HO_SO) và cả đợt dừng
            # (chủ báo 14/12, đợt #8). Thẻ "Chrome của anh" chung: để trống, chạy y như trước.
            B._HS_RIENG.set(tk if x and (x.get("loai") != "ngoai" or x.get("thu_muc_chrome")) else "")
        hoi = getattr(B, "dang_chay_ngam", None)
        if not x or not hoi or x.get("loai") == "ngoai" or x.get("khung"):
            return
        muon = bool(x.get("ngam"))
        dang = await asyncio.to_thread(hoi, tk)
        if dang is None or dang == muon:
            return
        _viec["buoc"] = "Chuyển trình duyệt sang chạy ngầm (đóng cửa sổ, đăng nhập giữ nguyên)" if muon else "Mở lại trình duyệt có cửa sổ"
        await B.dong_trinh_duyet(tk)
        await _cho_dong(tk)
        B._HS.set(tk)
    except Exception as e:  # noqa: BLE001
        _dau_vet("doi che do trinh duyet loi: %s" % str(e)[:120])


async def dat_ngam(tk: str, bat: bool) -> dict:
    B = _B()
    if tk not in {x["id"] for x in B.ds_ho_so()}:
        raise ValueError("Không còn trình duyệt này.")
    if _viec["loai"]:
        raise ValueError("Đang có việc chạy, chờ xong hoặc bấm Dừng rồi mới đổi.")
    if not hasattr(B, "dat_chay_ngam"):
        raise ValueError("Tính năng này cần khởi động lại TISA BOT mới chạy.")
    r = B.dat_chay_ngam(tk, bool(bat))
    if not r.get("ok"):
        raise ValueError(r.get("loi") or "Không đổi được.")
    return {"ok": True, "ngam": bool(bat)}


async def mo_tai_khoan(tk: str) -> dict:
    """Mở facebook.com trong trình duyệt này để anh tự đăng nhập (mật khẩu, mã xác thực do anh gõ).
    (V4.59) Trình duyệt bật Chạy ngầm: vẫn hiện cửa sổ để anh đăng nhập (đang chạy ngầm thì đóng rồi bật lại có cửa sổ)."""
    B = _B()
    if tk not in {x["id"] for x in B.ds_ho_so()}:
        raise ValueError("Không còn trình duyệt này.")
    if _viec["loai"]:
        raise ValueError("Đang có việc chạy, chờ xong hoặc bấm Dừng.")
    xh = next((y for y in B.ds_ho_so() if y["id"] == tk), {})
    ngam = bool(xh.get("ngam")) and xh.get("loai") != "ngoai" and not xh.get("khung")
    if ngam and getattr(B, "dang_chay_ngam", None) and await asyncio.to_thread(B.dang_chay_ngam, tk):
        await B.dong_trinh_duyet(tk)
        await _cho_dong(tk)
    # Gọi thẳng hàm mở cửa sổ của ĐÚNG trình duyệt này (chưa chạy thì bật lên, chạy rồi thì đưa lên trước và mở tab Facebook).
    # Trước đây đi qua lệnh "open" chung: lệnh đó có thể rơi vào tab đang làm của trình duyệt khác nên anh bấm mà không thấy gì mở.
    tok = B._HS.set(tk)
    try:
        r = await asyncio.wait_for(B.mo_trinh_duyet("https://www.facebook.com/", tk, hien=True) if ngam else B.mo_trinh_duyet("https://www.facebook.com/", tk), 60)
    except asyncio.TimeoutError:
        raise ValueError("Trình duyệt không mở được sau 1 phút. Anh bấm Mở để đăng nhập lại.")
    finally:
        B._HS.reset(tok)
    if not r.get("ok"):
        raise ValueError(r.get("loi") or "Không mở được trình duyệt này.")
    return {"ok": True, "da_mo": bool(r.get("da_mo")), "ngam": ngam}


async def _lam(op: str, a: dict) -> str:
    """Một lệnh trình duyệt qua đúng cổng của tisa_browser (giữ mọi rào chắn). CAN_DUYET trên facebook.com trong lúc một đợt anh đã duyệt
    đang chạy thì duyệt bước đó theo đợt (ghi nhật ký trình duyệt), rồi làm lại đúng lệnh đó."""
    B = _B()
    if _viec["dung"]:
        raise _Dung("Anh đã bấm Dừng.")
    _dau_vet("lam " + op)
    if op == "open":
        await _noi_chrome()            # để ngoài mốc 200 giây bên dưới: chờ anh bấm Cho phép không tính là treo
        try:
            rieng = await asyncio.wait_for(_mo_tab_rieng(str(a.get("url") or "")), 200)
        except asyncio.TimeoutError:
            # 20/12/2026: trước đây lỗi này lọt ra ngoài thành "Quá 10 phút", đợt nhảy tiếp từng nhóm và nhóm nào cũng treo (đợt #18).
            raise _Dung("Chrome của anh không trả lời (máy ngủ, Chrome đang tắt, hoặc hộp \"Cho phép gỡ lỗi từ xa?\" chưa ai bấm). Anh mở Chrome, bấm Cho phép nếu Chrome hỏi, rồi bấm Chạy tiếp.")
        if rieng:
            await _kiem_ten_trang(str(a.get("url") or ""))
            return "ok"
    try:
        r = await asyncio.wait_for(B.thuc_hien(op, a), 180)
    except asyncio.TimeoutError:
        raise _Loi("Trình duyệt không trả lời lệnh %s sau 3 phút." % op)
    if r.startswith("CAN_DUYET") and _viec["duyet_dot"] and re.search(r"trên (?:[a-z0-9-]+\.)*(%s) \(" % "|".join(re.escape(x) for x in MIEN_FB), r):
        m = re.search(r'duyet_id="([0-9a-f]+)"', r)
        if m:
            B.quyet_dinh(m.group(1), True)
            mh = re.search(r"trên (\S+) \(", r)
            B._ghi_nk({"op": "duyet", "ket_qua": "duyệt theo đợt", "mo_ta": "Menu Hội nhóm: đợt %s anh đã bấm Duyệt và chạy" % _viec["duyet_dot"],
                       "host": mh.group(1) if mh else ""})
            r = await asyncio.wait_for(B.thuc_hien(op, dict(a, duyet_id=m.group(1))), 180)
    if r.startswith(("DA_DUNG", "CAN_NGUOI_DUNG", "BI_CHAN")):
        raise _Dung(r.split(":", 1)[-1].strip()[:200])
    if r.startswith("KHOA_TRINH_DUYET"):
        raise _Loi(r[:200])
    if r.startswith("CAN_DUYET"):
        raise _Loi("Trình duyệt cần anh duyệt bước này: " + r[10:160])
    if "SAI_HO_SO" in r[:20]:
        raise _Dung("Tab đang làm không chắc thuộc hồ sơ Chrome anh đã chọn, TISA dừng cả đợt để không đăng nhầm tài khoản. Anh bấm chạy lại, TISA sẽ mở tab mới đúng hồ sơ.")
    if r.startswith(("LOI", "CHUA_MO", "CHAM_LAI")):
        if r.startswith("CHAM_LAI"):
            await asyncio.sleep(8)
            return await _lam(op, a)
        raise _Loi(r[:220])
    if op == "open":
        await _kiem_ten_trang(str(a.get("url") or ""))
    return r


_TB_TEN_TRANG = ("Facebook của tài khoản này đang dùng tên một Trang, không phải tên cá nhân của anh. Đăng hoặc gửi bằng tên Trang thì TISA không lấy được link bài, "
                 "không đọc được bình luận, nên TISA dừng, chưa đăng hay gửi gì. Anh mở Facebook trong đúng trình duyệt của tài khoản này, bấm ảnh đại diện góc phải, "
                 "chọn tên cá nhân của anh, rồi bấm chạy lại.")


_JS_DANG_LA = r"""(() => { const m = document.documentElement.innerHTML.match(/"USER_ID":"(\d+)"/); return m ? m[1] : ""; })()"""   # Facebook đang coi trang này là của ai (mã tài khoản hoặc mã Trang)
_tra_ten: dict = {}   # id trình duyệt -> cookie i_user đã gỡ (chỉ giữ trong bộ nhớ), xong việc thì đặt lại để anh vẫn đang ở Trang như trước


async def _doc_ten_fb(p) -> tuple:
    """(đang dùng tên Trang?, cookie i_user, mã tài khoản cá nhân). Không ghi giá trị ra đâu."""
    r = await p.gui("Network.getCookies", {"urls": ["https://www.facebook.com/"]}, 10)
    ck = {str(c.get("name")): c for c in (r.get("cookies") or [])}
    iu, cu = ck.get("i_user") or {}, str((ck.get("c_user") or {}).get("value") or "")
    return bool(iu.get("value") and cu and str(iu["value"]) != cu), iu, cu


async def _ve_ten_ca_nhan(p, iu: dict, cu: str, url: str) -> bool:
    """Chuyển Facebook từ tên Trang về tên cá nhân: gỡ cookie i_user (dấu "đang dùng Trang"), tải lại trang rồi KIỂM LẠI. True = chắc chắn đã là tên cá nhân."""
    B = _B()
    await p.gui("Network.deleteCookies", {"name": "i_user", "domain": iu.get("domain") or ".facebook.com", "path": iu.get("path") or "/"}, 10)
    _tra_ten.setdefault(B._hs(), iu)
    await B._di_toi(p, url)
    await B._doi_tai(p)
    if (await _doc_ten_fb(p))[0]:
        return False
    la = str(await p.js(_JS_DANG_LA) or "")
    return not la or la == cu


async def _tra_ten_trang() -> None:
    """Việc xong: đặt lại tên Trang anh đang dùng trước đó. Có việc khác đã chạy tiếp thì để việc đó trả khi xong."""
    for hs, iu in list(_tra_ten.items()):
        if _viec["loai"]:
            return
        B = _B()
        tok = B._HS.set(hs)
        try:
            t = await B._trang_hien_tai()
            async with B._Phien(t["webSocketDebuggerUrl"]) as p:
                trang, _i, cu = await _doc_ten_fb(p)
                if cu and not trang:
                    y = {k: iu[k] for k in ("name", "value", "domain", "path", "secure", "httpOnly", "sameSite") if iu.get(k) not in (None, "")}
                    if float(iu.get("expires") or -1) > time.time():
                        y["expires"] = iu["expires"]
                    await p.gui("Network.setCookie", y, 10)
            _dau_vet("da tra lai ten Trang")
        except Exception as e:  # noqa: BLE001
            _dau_vet("khong tra lai duoc ten Trang (%s)" % str(e)[:80])
        finally:
            B._HS.reset(tok)
            _tra_ten.pop(hs, None)


def _giu_thuc() -> str:
    """(22/12/2026) Tối 19/12 và 20/12 lịch chạy đúng lúc máy đang ngủ: Chrome không trả lời, cả đợt lỗi "Quá 10 phút ở bước Nối Chrome". Giữ máy thức suốt lúc
    có việc Hội nhóm; đợt của lịch thì đánh thức cả màn hình để Chrome chạy và hiện hộp xin phép. Máy gập nắp đang chạy pin thì macOS vẫn ngủ, không giữ được."""
    try:
        import tisa_thuc_giac as TG
        ma = TG.giu("Menu Hội nhóm: %s" % (_viec.get("loai") or "việc"), 12 * 60)
        if _viec.get("tu_lich") and sys.platform == "darwin":
            subprocess.Popen(["/usr/bin/caffeinate", "-u", "-t", "10"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return ma
    except Exception:  # noqa: BLE001
        return ""


def _tha_thuc(ma: str) -> None:
    try:
        import tisa_thuc_giac as TG
        TG.tha(ma)
    except Exception:  # noqa: BLE001
        pass


async def _boc_viec(coro) -> None:
    ma = await asyncio.to_thread(_giu_thuc)
    try:
        await coro
    finally:
        if ma:
            await asyncio.to_thread(_tha_thuc, ma)
        if _tra_ten:
            try:
                await asyncio.wait_for(_tra_ten_trang(), 60)
            except Exception:  # noqa: BLE001
                pass


async def _kiem_ten_trang(url: str) -> None:
    """(V4.61, chủ chốt 14/12: đăng nhóm bằng TÊN CÁ NHÂN) Mỗi lần mở Facebook thì xem đang dùng tên cá nhân hay đã chuyển sang một Trang. Facebook ghi Trang đang
    dùng vào cookie i_user (khác c_user = tài khoản cá nhân). Chỉ xem có hay không, không ghi giá trị cookie ra đâu. Không đọc được thì bỏ qua, chạy như cũ.
    (20/12/2026) Đang dùng tên Trang thì TỰ chuyển về tên cá nhân rồi làm tiếp, xong việc trả lại Trang (tắt được ở Cài đặt). Trước đây dừng cả đợt: anh hay dùng
    Trang nên lịch ngày nào cũng mở nhóm rồi đứng im. Chuyển không được, hoặc giữa chừng anh đổi lại sang Trang, thì dừng, không đăng nhầm tên."""
    if not re.match(r"^https://(?:[a-z0-9-]+\.)*facebook\.com/", url or ""):
        return
    B = _B()
    khoa = "%s|%s" % (_viec.get("bat_dau"), B._hs())
    try:
        t = await B._trang_hien_tai()
        async with B._Phien(t["webSocketDebuggerUrl"]) as p:
            trang, iu, cu = await _doc_ten_fb(p)
            _dau_vet("kiem ten trang: %s" % ("DANG DUNG TEN TRANG" if trang else "ten ca nhan" if cu else "chua dang nhap"))
            if not trang:
                return
            tu_chuyen = _doc_json()["cai_dat"].get("tu_ten_ca_nhan") != "khong"
            if tu_chuyen and _viec.get("da_chuyen_ten") != khoa:
                _viec["da_chuyen_ten"] = khoa
                _viec["buoc"] = "Facebook đang dùng tên Trang, chuyển về tên cá nhân của anh"
                if await _ve_ten_ca_nhan(p, iu, cu, url):
                    _dau_vet("da chuyen ve ten ca nhan")
                    return
    except Exception as e:  # noqa: BLE001
        _dau_vet("kiem ten trang: khong doc duoc (%s)" % str(e)[:80])
        if _viec.get("da_chuyen_ten") != khoa:
            return
        raise _Dung("TISA chưa chuyển được Facebook về tên cá nhân nên dừng, chưa đăng hay gửi gì. Anh bấm ảnh đại diện góc phải Facebook, chọn tên cá nhân, rồi bấm Chạy tiếp.")
    raise _Dung(_TB_TEN_TRANG)


def _chrome_dang_chay(trinh: str) -> bool:
    """Chrome (Edge, Brave) có đang chạy trên máy không. Không hỏi được thì coi là đang chạy (không tự mở)."""
    import tisa_browser_ngoai as N
    try:
        if sys.platform == "darwin":
            return subprocess.run(["/usr/bin/pgrep", "-x", N.TEN.get(trinh, "Google Chrome")], capture_output=True, timeout=5).returncode == 0
        if sys.platform == "win32":
            exe = {"edge": "msedge.exe", "brave": "brave.exe"}.get(trinh, "chrome.exe")
            r = subprocess.run(["tasklist", "/FI", "IMAGENAME eq " + exe], capture_output=True, text=True, timeout=10, creationflags=0x08000000)
            return exe in (r.stdout or "").lower()
    except Exception:  # noqa: BLE001
        pass
    return True


async def _noi_chrome() -> None:
    """Nối "Chrome của anh" trước khi làm. Chrome đang tắt thì mở lại đúng hồ sơ anh đã chọn; Chrome hỏi xin phép mà chưa ai bấm, hoặc máy vừa ngủ dậy, thì thử lại
    vài lần (đợt của lịch kiên nhẫn hơn vì có thể anh chưa ngồi máy). Hết cách mới dừng đợt, các nhóm giữ nguyên "Chờ" chứ không ghi lỗi từng nhóm."""
    B = _B()
    if not B._ngoai():
        return
    k = B._kn()
    if k.ws is not None:
        return
    import tisa_browser_ngoai as N
    lan_max, nghi, mo_lai = (5, 60, False) if _viec.get("tu_lich") else (3, 8, False)
    for lan in range(1, lan_max + 1):
        if _viec["dung"]:
            raise _Dung("Anh đã bấm Dừng.")
        _viec["buoc"] = "Nối Chrome của anh%s: nếu Chrome hỏi \"Cho phép gỡ lỗi từ xa?\" (Allow remote debugging) anh bấm Cho phép (Allow)" % ("" if lan == 1 else " (lần %d/%d)" % (lan, lan_max))
        _dau_vet("noi chrome lan %d" % lan)
        if await k.noi(90):
            return
        if k.loi == "CHUA_BAT":
            if mo_lai or k.trinh != "chrome" or await asyncio.to_thread(_chrome_dang_chay, k.trinh):
                break                         # Chrome đang mở mà công tắc gỡ lỗi chưa bật: chờ thêm cũng vô ích (Edge, Brave thì TISA không tự mở)
            mo_lai = True
            _viec["buoc"] = "Chrome đang tắt, TISA mở lại đúng hồ sơ của anh"
            try:
                import tisa_chong_chen as CC
                await asyncio.to_thread(CC.mo_chrome, "", "https://www.facebook.com/", True, False)
            except Exception as e:  # noqa: BLE001
                _dau_vet("mo chrome loi: %s" % str(e)[:80])
            for _ in range(50):
                if _viec["dung"] or await asyncio.to_thread(N.doc_cong, k.trinh):
                    break
                await asyncio.sleep(0.5)
            continue
        if lan < lan_max:
            for _ in range(nghi):
                if _viec["dung"]:
                    raise _Dung("Anh đã bấm Dừng.")
                await asyncio.sleep(1)
    if k.loi == "CHUA_BAT":
        raise _Dung("Chrome của anh đang tắt, hoặc chưa bật cho TISA điều khiển. Anh mở Chrome, vào chrome://inspect/#remote-debugging, bật ô Allow, rồi bấm Chạy tiếp.")
    if k.loi == "CHUA_CHO_PHEP":
        raise _Dung("Chrome hỏi \"Cho phép gỡ lỗi từ xa?\" mà chưa ai bấm sau %d lần thử (máy có thể đang khoá màn hình). Anh bấm Chạy tiếp rồi bấm Cho phép trên Chrome." % lan_max)
    if "403" in str(k.loi):
        raise _Dung("Chrome của anh từ chối cho TISA nối vào sau %d lần thử: có thể anh đã bấm Huỷ (Cancel) ở hộp xin phép, hoặc Chrome đang ở màn hình chọn hồ sơ / đăng nhập. "
                    "Anh mở một cửa sổ Chrome bình thường, bấm Chạy tiếp, rồi bấm Cho phép (Allow)." % lan_max)
    raise _Dung("Chưa nối được Chrome của anh sau %d lần thử (%s). Anh mở lại Chrome rồi bấm Chạy tiếp." % (lan_max, str(k.loi or "không rõ lý do")[:80]))


async def _mo_tab_rieng(url: str) -> bool:
    """Chrome của anh có chọn hồ sơ: lệnh open của trình duyệt dùng lại tab Facebook BẤT KỲ đang mở (có thể của hồ sơ khác, hoặc tab từ trước khi TISA khởi
    động lại) nên bị cổng SAI_HO_SO chặn, đợt nhảy qua từng nhóm mà không đăng. Ở đây: chưa có tab tin được thì mở tab mới bằng đúng hồ sơ (TISA ghi nhận
    tab đó), có rồi thì chuyển trang ngay trong tab đó. Chỉ cho trang Facebook. Trả False để đi đường open thường."""
    B = _B()
    if not B._ngoai() or not re.match(r"^https://(?:[a-z0-9-]+\.)*facebook\.com/", url):
        return False
    try:
        import tisa_chong_chen as CC
        if not CC.doc_da_chon():
            return False
    except Exception:  # noqa: BLE001
        return False
    tab = B._lay_tab()
    ds = await asyncio.to_thread(B._trang_dang_co)
    t = next((x for x in ds if tab and x["id"] == tab), None)
    ket, moi = "", t is None or bool(B._tab_sai_ho_so(tab))
    if not moi:
        try:
            async with B._Phien(t["webSocketDebuggerUrl"]) as p:
                loi_mang = await B._di_toi(p, url)
                await B._doi_tai(p)
            if loi_mang:
                raise _Loi("Chrome không tải được Facebook (%s). Anh kiểm tra mạng rồi bấm Chạy tiếp." % loi_mang)
        except B.TabKet:
            # 22/12/2026: tab đứng (hộp "Rời khỏi trang?" chặn). Trước đây cứ gửi lệnh vào tab chết nên MỌI nhóm sau đều lỗi (đợt #22). Giờ bỏ tab đó, mở tab mới.
            _dau_vet("tab dung, mo tab moi")
            ket, moi = tab, True
    if moi:
        tid = await B._tab_moi_ho_so_chrome(url)
        if not tid:
            raise _Dung("Chưa mở được tab Facebook trong đúng hồ sơ Chrome anh đã chọn. Anh mở Chrome hồ sơ đó rồi bấm chạy lại.")
        B._ghi_nk({"op": "open", "ket_qua": "tab mới đúng hồ sơ", "mo_ta": "Menu Hội nhóm: " + url[:120], "host": urllib.parse.urlparse(url).netloc})
        if ket:
            await B._bo_tab_ket(ket)
        await asyncio.sleep(3)
        return True
    B._ghi_nk({"op": "open", "ket_qua": "ok", "mo_ta": "Menu Hội nhóm: " + url[:120], "host": urllib.parse.urlparse(url).netloc})
    return True


class _Dung(Exception):
    pass


class _Loi(Exception):
    pass


async def _js(code: str, timeout: float = 20.0):
    _dau_vet("js")
    try:
        return await asyncio.wait_for(_js_that(code, timeout), timeout + 150)
    except asyncio.TimeoutError:
        raise _Loi("Trình duyệt không trả lời (đọc trang) sau %d giây." % int(timeout + 150))


async def _js_that(code: str, timeout: float):
    B = _B()
    t = await B._trang_hien_tai()
    async with B._Phien(t["webSocketDebuggerUrl"]) as p:
        return await p.js(code, timeout=timeout)


async def _cuon(ti_le: float, cho_tu: float, cho_den: float) -> None:
    """Cuộn rồi CHỜ trang tải thêm bài NGAY TRONG một kết nối có giả lập tiêu điểm. Tab TISA thường nằm sau tab anh đang xem: Chrome coi tab đó là ẩn,
    Facebook không tải thêm bài khi cuộn (mỗi nhóm chỉ đọc được 3 bài đầu). Giả lập tiêu điểm chỉ có hiệu lực khi còn kết nối, nên giữ kết nối suốt lúc chờ."""
    _dau_vet("cuon")

    async def lam():
        B = _B()
        t = await B._trang_hien_tai()
        async with B._Phien(t["webSocketDebuggerUrl"]) as p:
            if ti_le:
                await p.js("window.scrollBy(0, Math.round(window.innerHeight * %s)); true" % float(ti_le))
            het = time.time() + random.uniform(cho_tu, cho_den)
            while time.time() < het and not _viec["dung"]:
                await asyncio.sleep(0.3)
    try:
        await asyncio.wait_for(lam(), cho_den + 90)
    except asyncio.TimeoutError:
        raise _Loi("Trình duyệt không trả lời (cuộn trang) sau %d giây." % int(cho_den + 90))


_JS_DEM_BAI = r"""(() => { const arts = [...document.querySelectorAll('[role=article]')].filter(a => !a.parentElement.closest('[role=article]'));
  const that = arts.filter(a => a.querySelector('h2 a[href], h3 a[href], h4 a[href], strong a[href]'));
  const cho = arts.filter(a => a.querySelector('[role=progressbar], [aria-busy=true], [data-visualcompletion=loading-state]') || !(a.innerText || '').trim());
  const bo = x => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase().trim();
  const nut = [...document.querySelectorAll('[role=button], a[role=link], button')].map(e => bo(e.getAttribute('aria-label') || e.innerText));
  // Chưa đăng nhập: không có cookie c_user VÀ trang hiện chỗ đăng nhập (cả hai cùng đúng mới tính, tránh báo nhầm).
  const chua_dn = !/(^|;\s*)c_user=/.test(document.cookie) && (!!document.querySelector('a[href*="/login"], form[action*="login"], input[name=email], input[name=pass]') || nut.some(t => /^(dang nhap|log in)$/.test(t)));
  const tham_gia = nut.some(t => /^(tham gia nhom|join group)$/.test(t));
  return {n: that.length, n_khung: arts.length, n_cho: cho.length, chua_dn: chua_dn, tham_gia: tham_gia, an: document.visibilityState, tieu_de: (document.title || '').slice(0, 80),
          url: location.href.slice(0, 120), mau: arts[0] ? (arts[0].innerText || '').replace(/\s+/g, ' ').trim().slice(0, 80) : ''}; })()"""


async def _cho_bai(giay: float = 15.0) -> dict:
    """(V4.19) Làm NGẦM, không đưa tab lên trước: chờ trang Facebook hiện bài trong tab TISA đang nằm sau trang anh đang xem.
    Giữ MỘT kết nối có giả lập tiêu điểm suốt lúc chờ (Chrome coi tab là đang hiện), báo cho trang biết nó đang hiện;
    nửa thời gian mà vẫn chưa có bài thì tải lại trang NGAY TRONG kết nối đó để trang dựng lại như tab đang xem. Trả về {n, an, tieu_de, url, tai_lai}."""
    _dau_vet("cho_bai")
    bao_hien = "document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); window.dispatchEvent(new Event('pageshow')); true"

    async def lam():
        B = _B()
        t = await B._trang_hien_tai()
        async with B._Phien(t["webSocketDebuggerUrl"]) as p:
            try:
                await p.js(bao_hien)
            except Exception:  # noqa: BLE001
                pass
            bd, kq, tai_lai = time.time(), {}, False
            while not _viec["dung"]:
                try:
                    kq = await p.js(_JS_DEM_BAI) or {}
                except Exception:  # noqa: BLE001  (trang đang tải lại)
                    kq = {}
                if kq.get("n") or kq.get("chua_dn"):
                    break
                if not kq.get("n_khung") and not kq.get("n_cho") and kq.get("tham_gia") and time.time() - bd >= 4:
                    break                         # chưa tham gia nhóm riêng tư: không có bài để chờ
                if not tai_lai and time.time() - bd >= giay / 2:
                    tai_lai = True
                    _viec["buoc"] = "Trang chưa hiện bài, tải lại ngầm"
                    try:
                        await p.gui("Page.reload", {}, 15)
                    except Exception:  # noqa: BLE001
                        pass
                    bd = time.time()
                elif tai_lai and time.time() - bd >= giay:
                    break
                await asyncio.sleep(1.0)
            if kq.get("n"):
                await asyncio.sleep(1.5)          # cho bài đầu vẽ xong chữ
            kq["tai_lai"] = tai_lai
            return kq
    try:
        return await asyncio.wait_for(lam(), giay * 2 + 60)
    except Exception:  # noqa: BLE001  (chỉ là bước chờ: lỗi thì bỏ qua, đọc bài như cũ)
        return {}

def _dau_vet(viec: str) -> None:
    """Ghi bước trình duyệt gần nhất ra tệp nhỏ để biết đợt kẹt ở đâu (chỉ ghi chữ bước, không ghi nội dung trang)."""
    try:
        (Path(_B().DIR) / "hoi-nhom-dau-vet.txt").write_text(
            "%s | %s | buoc=%s | nhom=%s\n" % (time.strftime("%Y-%m-%d %H:%M:%S"), viec, _viec.get("buoc", ""), _viec.get("nhom", "")), encoding="utf-8")
    except Exception:  # noqa: BLE001
        pass


async def _chup(ten: str) -> str:
    _dau_vet("chup " + ten)
    if not re.search(r"\d{6}$", ten):
        ten += time.strftime("-%H%M%S")          # mỗi lần lỗi một ảnh riêng, dòng nhật ký cũ không bị ảnh mới đè lên
    try:
        return await asyncio.wait_for(_chup_that(ten), 40)
    except Exception:  # noqa: BLE001
        return ""


async def _chup_that(ten: str) -> str:
    B = _B()
    try:
        t = await B._trang_hien_tai()
        async with B._Phien(t["webSocketDebuggerUrl"]) as p:
            return await B._chup(p, ten)
    except Exception:  # noqa: BLE001
        return ""


# Đánh dấu một phần tử để lệnh click/type/upload của trình duyệt TISA dùng số [1]. `tim` là biểu thức JS trả về phần tử hoặc null.
def _js_danh_dau(tim: str) -> str:
    return "(() => { const e = (%s); if (!e) return false; window.__tisa = window.__tisa || {}; window.__tisa.marks = [e]; return true; })()" % tim


_JS_BO = r"""const bo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();"""
_JS_TRANG = r"""(() => { %s const t = bo(document.body ? document.body.innerText : '').slice(0, 20000);
  const co = (...ds) => ds.some(x => t.includes(bo(x)));
  const dlg = [...document.querySelectorAll('[role=dialog]')];
  return {
    chan: co('tạm thời bị chặn', 'you\'re temporarily blocked', 'hành động này bị hạn chế', 'this action is restricted', 'we limit how often', 'chúng tôi giới hạn tần suất',
             'tài khoản của bạn đã bị hạn chế', 'your account has been restricted', 'xác nhận danh tính', 'confirm your identity', 'đi ngược lại tiêu chuẩn cộng đồng', 'goes against our community standards'),
    dang_nhap: !!document.querySelector('input[name=pass], input[type=password]') || location.pathname.startsWith('/login'),
    captcha: !!document.querySelector('iframe[src*="captcha"], iframe[src*="recaptcha"]'),
    khong_xem: co('nội dung này hiện không hiển thị', 'this content isn\'t available', 'trang này không hiển thị', 'không xem được nội dung'),
    tham_gia: [...document.querySelectorAll('[role=button],[aria-label]')].some(e => /^(tham gia nhom|join group)$/.test(bo(e.getAttribute('aria-label') || e.innerText).trim())),
    composer: [...document.querySelectorAll('[role=button]')].some(e => /ban viet gi di|viet gi do|write something|ban dang nghi gi/.test(bo(e.innerText))),
    hop_soan: dlg.some(d => d.querySelector('[contenteditable=true][role=textbox]')),
    ten: (document.querySelector('h1') || {}).innerText || '',
    thanh_vien: ((t.match(/([\d.,]+\s*[kmn]?)\s*(thanh vien|members)/) || [])[1] || '').trim(),
    url: location.href }; })()""" % _JS_BO

_TIM_O_SOAN = r"""[...document.querySelectorAll('[role=button]')].find(e => /ban viet gi di|viet gi do|write something|ban dang nghi gi/.test(bo(e.innerText)))"""
_TIM_O_CHU = r"""(() => { const d = [...document.querySelectorAll('[role=dialog]')].reverse().find(d => d.querySelector('[contenteditable=true][role=textbox]'));
  return d ? d.querySelector('[contenteditable=true][role=textbox]') : null; })()"""
_HOP = r"""[...document.querySelectorAll('[role=dialog]')].reverse().find(d => d.querySelector('[contenteditable=true][role=textbox]'))"""
_TIM_FILE = r"""(() => { const d = %s; if (!d) return null; return d.querySelector('input[type=file][accept*=image], input[type=file]') ||
  document.querySelector('input[type=file][accept*=image][multiple]'); })()""" % _HOP
_TIM_NUT_ANH = r"""(() => { const d = %s; if (!d) return null; return [...d.querySelectorAll('[role=button],[aria-label]')].find(e =>
  /^(anh\/video|photo\/video|anh|photo)$/.test(bo(e.getAttribute('aria-label') || '').trim())); })()""" % _HOP
_TIM_NUT_DANG = r"""(() => { const d = %s; if (!d) return null; return [...d.querySelectorAll('[role=button],[aria-label]')].find(e =>
  /^(dang|post)$/.test(bo(e.getAttribute('aria-label') || e.innerText).trim()) && e.getAttribute('aria-disabled') !== 'true'); })()""" % _HOP
_DEM_ANH = r"""(() => { const d = %s; if (!d) return {anh: 0, tai: 0};
  const vd = d.querySelectorAll('video').length;
  const thay = d.querySelectorAll('img[src^="blob:"], img[src*="scontent"], [style*="blob:"]').length + vd;
  let pt = ''; for (const e of d.querySelectorAll('div,span')) { if (e.children.length) continue; const m = (e.innerText || '').trim().match(/^(\d{1,3})\s?%%$/); if (m && +m[1] < 100) { pt = m[1] + '%%'; break; } }
  let them = 0;  /* nhiều ảnh thì Facebook chỉ hiện vài ô, ô cuối ghi "+10": cộng phần ẩn đó */
  for (const e of d.querySelectorAll('div,span')) { if (e.children.length) continue; const m = (e.innerText || '').trim().match(/^\+\s?(\d{1,3})$/); if (m) them = Math.max(them, +m[1]); }
  return {anh: thay + them, thay: thay, them: them, video: vd, pt: pt, tai: d.querySelectorAll('[role=progressbar]').length}; })()""" % _HOP


def _js_voi_bo(bieu: str) -> str:
    return "(() => { %s return (%s); })()" % (_JS_BO, bieu)


async def _danh_dau(tim: str) -> bool:
    return bool(await _js("(() => { %s %s })()" % (_JS_BO, "return " + _js_danh_dau(tim) + ";")))


async def _go_nhieu_dong(text: str, xoa: bool = True) -> None:
    """Gõ bài nhiều dòng vào ô đã đánh dấu [1]. Khung soạn của Facebook bỏ qua cả khúc chữ có ký tự xuống dòng, nên gõ từng dòng và xuống dòng bằng
    Shift+Enter (xuống dòng, không gửi). Dòng đầu đi qua lệnh type của trình duyệt TISA (giữ rào chắn), các dòng sau gõ tiếp tại con trỏ."""
    dong = str(text or "").replace("\r\n", "\n").replace("\r", "\n").strip("\n").split("\n")
    await _lam("type", {"id": 1, "text": dong[0] if dong[0].strip() else " ", "xoa": xoa})
    if len(dong) == 1:
        return
    B = _B()
    t = await B._trang_hien_tai()
    async with B._Phien(t["webSocketDebuggerUrl"]) as p:
        for d in dong[1:]:
            if _viec["dung"]:
                raise _Dung("Anh đã bấm Dừng.")
            for kieu in ("keyDown", "keyUp"):
                ev = {"type": kieu, "key": "Enter", "code": "Enter", "windowsVirtualKeyCode": 13, "nativeVirtualKeyCode": 13, "modifiers": 8}
                if kieu == "keyDown":
                    ev["text"] = ev["unmodifiedText"] = "\r"
                await p.gui("Input.dispatchKeyEvent", ev)
            await asyncio.sleep(random.uniform(0.3, 0.5))      # chờ khung soạn xử lý xong dòng mới rồi mới gõ tiếp (gõ dồn thì chữ chèn sai chỗ)
            for k in range(0, len(d), 40):
                await p.gui("Input.insertText", {"text": d[k:k + 40]})
                await asyncio.sleep(random.uniform(0.12, 0.25))


async def _phim(p, key: str, code: str, ma: int, modifiers: int = 0, commands: list = None) -> None:
    for kieu in ("keyDown", "keyUp"):
        ev = {"type": kieu, "key": key, "code": code, "windowsVirtualKeyCode": ma, "nativeVirtualKeyCode": ma, "modifiers": modifiers}
        if commands and kieu == "keyDown":
            ev["commands"] = commands
        await p.gui("Input.dispatchKeyEvent", ev)


async def _xoa_o_go(tim: str) -> None:
    """Xoá sạch ô đã đánh dấu bằng phím thật (Chọn tất cả rồi Xoá), để khung soạn của Facebook tự cập nhật đúng."""
    await _js("(() => { %s const e = (%s); if (e) e.focus(); return !!e; })()" % (_JS_BO, tim))
    B = _B()
    t = await B._trang_hien_tai()
    async with B._Phien(t["webSocketDebuggerUrl"]) as p:
        for _ in range(2):
            await _phim(p, "a", "KeyA", 65, 4, ["selectAll"])    # Cmd+A (máy Mac)
            await _phim(p, "a", "KeyA", 65, 2, ["selectAll"])    # Ctrl+A (máy khác)
            await asyncio.sleep(0.2)
            await _phim(p, "Backspace", "Backspace", 8)
            await asyncio.sleep(0.4)


_JS_DAN = r"""(async () => { %s const e = (%s); if (!e) return 'khong_o';
  e.focus(); const s = getSelection(); const r = document.createRange(); r.selectNodeContents(e); r.collapse(false); s.removeAllRanges(); s.addRange(r);
  await new Promise(x => setTimeout(x, 300));
  const dt = new DataTransfer(); dt.setData('text/plain', %s);
  e.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true}));
  await new Promise(x => setTimeout(x, 800)); return 'ok'; })()"""


async def _nhap_bai(noi_dung: str, tim: str) -> tuple:
    """Đưa cả bài vào khung soạn MỘT LẦN như anh dán (Cmd+V): khung soạn của Facebook tự xuống dòng đúng, không chèn lộn chỗ như khi gõ từng dòng.
    Kiểm lại chữ; chưa khớp thì xoá sạch, gõ chậm từng dòng rồi kiểm lần nữa. Trả (khớp?, tỉ lệ giống)."""
    nd = str(noi_dung or "").replace("\r\n", "\n").replace("\r", "\n").strip("\n")
    tl = 0.0
    for cach in ("dan", "go"):
        if _viec["dung"]:
            raise _Dung("Anh đã bấm Dừng.")
        if not await _danh_dau(tim):
            return False, tl
        _viec["buoc"] = "Đưa chữ vào khung soạn" if cach == "dan" else "Chữ chưa khớp, xoá và gõ chậm từng dòng"
        await _xoa_o_go(tim)
        if cach == "dan":
            kq = await _js(_JS_DAN % (_JS_BO, tim, json.dumps(nd, ensure_ascii=False)), timeout=15)
            _B()._ghi_nk({"op": "type", "ket_qua": "ok" if kq == "ok" else str(kq), "mo_ta": "Menu Hội nhóm: dán %d ký tự vào khung soạn" % len(nd)})
        else:
            await _danh_dau(tim)
            await _go_nhieu_dong(nd, False)
        await asyncio.sleep(random.uniform(1.5, 2.5))
        khop, tl = await _kiem_chu(tim, nd)
        if khop:
            return True, tl
    return False, tl


def _chu_gon(x: str) -> str:
    return re.sub(r"\s+", "", unicodedata.normalize("NFC", str(x or "")))


async def _kiem_chu(tim: str, mong: str) -> tuple:
    """(khớp?, tỉ lệ giống) giữa chữ đang có trong ô soạn và bài cần đăng (bỏ qua khoảng trắng, xuống dòng)."""
    import difflib
    co = await _js("(() => { %s const e = (%s); return e ? (e.innerText || e.value || '') : ''; })()" % (_JS_BO, tim)) or ""
    a, b = _chu_gon(co), _chu_gon(mong)
    tl = difflib.SequenceMatcher(None, a, b, autojunk=False).ratio() if (a or b) else 1.0
    return (tl >= 0.97 and abs(len(a) - len(b)) <= max(3, len(b) // 50)), tl


async def _cho(bieu: str, giay: float) -> bool:
    t0 = time.time()
    while time.time() - t0 < giay:
        if _viec["dung"]:
            raise _Dung("Anh đã bấm Dừng.")
        try:
            if await _js(_js_voi_bo(bieu), timeout=8):
                return True
        except Exception:  # noqa: BLE001
            pass
        await asyncio.sleep(1)
    return False


_JS_LOI_TEP = r"""(() => { const d = %s; if (!d) return ''; for (const e of d.querySelectorAll('div,span')) { if (e.closest('[contenteditable=true]')) continue;
  const t = (e.innerText || '').trim(); if (t && t.length < 220 && /khong the tai (file|tep|anh|video|len)|khong tai duoc (file|tep|anh|video)|could ?n.t (be )?upload|can.t upload|failed to upload/.test(bo(t))) return t.replace(/\s+/g, ' '); }
  return ''; })()""" % _HOP
# Sau khi bấm Đăng: hộp soạn còn mở không, nút Đăng còn bấm được không. Facebook đang đăng thì hộp vẫn mở nhưng nút Đăng mờ đi.
_JS_DANG_TOI_DAU = r"""({hop: !!(%s), nut: !!(%s)})""" % (_HOP, _TIM_NUT_DANG)


def _anh_gon(ds: list) -> list:
    """(22/12/2026) Thu gọn ảnh trước khi đưa lên Facebook: cạnh dài tối đa 2048 px (đúng cỡ Facebook giữ lại), nén JPEG. 12 ảnh gốc 43MB làm Facebook quay
    "Đang đăng" rất lâu và có lúc báo "Không thể tải file". Ảnh gốc của anh giữ nguyên, bản gọn nằm ở thư mục tạm. Ảnh nào không thu được thì dùng ảnh gốc."""
    import hashlib
    try:
        from PIL import Image, ImageOps
        goc = Path(_B().DIR) / "hoi-nhom-anh"
        goc.mkdir(parents=True, exist_ok=True)
        for cu in goc.glob("*/*.jpg"):          # bản tạm của chính TISA, quá 7 ngày thì dọn
            if time.time() - cu.stat().st_mtime > 7 * 86400:
                cu.unlink(missing_ok=True)
                try:
                    cu.parent.rmdir()
                except OSError:
                    pass
    except Exception:  # noqa: BLE001
        return list(ds)
    ra = []
    for f in ds:
        try:
            st = f.stat()
            doi = f.suffix.lower() in DUOI_DOI
            if la_video(f.name) or (not doi and (f.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp") or st.st_size < 700 * 1024)):
                ra.append(f)
                continue
            m = goc / hashlib.sha1(("%s|%d|%d" % (f, st.st_size, int(st.st_mtime))).encode()).hexdigest()[:12] / (f.stem + ".jpg")
            if not m.is_file():
                with Image.open(f) as im:
                    if getattr(im, "is_animated", False):
                        ra.append(f)
                        continue
                    icc = im.info.get("icc_profile")
                    im = ImageOps.exif_transpose(im)
                    if im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info:
                        a = im.convert("RGBA")
                        if not doi and a.getchannel("A").getextrema()[0] < 250:      # ảnh trong suốt thật: giữ nguyên tệp gốc
                            ra.append(f)
                            continue
                        im = a
                    im = im.convert("RGB")
                    im.thumbnail((2048, 2048), Image.LANCZOS)
                    m.parent.mkdir(parents=True, exist_ok=True)
                    tam = m.with_suffix(".tam")
                    im.save(tam, "JPEG", quality=90, optimize=True, **({"icc_profile": icc} if icc else {}))
                    _kien_nhan(lambda: tam.replace(m), 4.0)
            ra.append(m if doi or m.stat().st_size < st.st_size else f)
        except Exception as e:  # noqa: BLE001
            print("[tisa_hoi_nhom anh gon] %s: %s" % (f.name, str(e)[:120]))
            ra.append(f)
    return ra


def _han_dang(anh: list) -> int:
    """Số giây tối đa chờ Facebook đăng xong sau khi bấm Đăng: ít nhất 3 phút, thêm 6 giây mỗi MB ảnh (tối đa 15 phút), có video thì cộng giờ của video."""
    mb = sum(f.stat().st_size for f in anh if f.is_file() and not la_video(f.name)) / 1048576
    return int(min(900, max(180, 90 + mb * 6))) + _cho_video(anh)


def _cho_video(anh: list) -> int:
    """Số giây tối đa chờ Facebook tải video lên: 3 giây mỗi MB, ít nhất 3 phút, nhiều nhất 30 phút. Không có video thì 0."""
    mb = sum(f.stat().st_size for f in anh if la_video(f.name) and f.is_file()) / 1048576
    return 0 if not mb else int(min(1800, max(180, mb * 3)))


async def _cho_trang_nhom(giay: float = 15.0) -> dict:
    """Chờ trang nhóm hiện đủ để quyết (ô soạn bài, chỗ đăng nhập, nút Tham gia...). Mạng chậm mà đọc một lần thì báo nhầm "không thấy ô soạn"."""
    t0, tt = time.time(), {}
    while True:
        if _viec["dung"]:
            raise _Dung("Anh đã bấm Dừng.")
        tt = await _js(_JS_TRANG) or {}
        if any(tt.get(k) for k in ("composer", "hop_soan", "dang_nhap", "captcha", "chan", "khong_xem")) or time.time() - t0 >= giay \
                or (tt.get("tham_gia") and time.time() - t0 >= 4):
            return tt
        await asyncio.sleep(1)


def _ghi_bam_dang(link: str, brain="brain") -> None:
    """Ghi vào sổ NGAY TRƯỚC khi bấm Đăng. Máy tắt hay lỗi giữa chừng thì lần sau đối chiếu với Facebook trước, không đăng trùng."""
    _viec["da_bam"] = True
    with _khoa:
        d = _doc_json(brain)
        dot = next((x for x in d["dot"] if x["id"] == _viec.get("dot")), None)
        if dot and link in dot["kq"]:
            dot["kq"][link]["bam_dang"] = time.strftime("%Y-%m-%d %H:%M:%S")
            _ghi_json(d, brain)


async def _cho_dang_xong(han: int) -> str:
    """Đã bấm Đăng: chờ tới khi hộp soạn đóng. "xong" / "dang_do" (hết giờ mà Facebook vẫn quay "Đang đăng") / "khong_bam" (nút Đăng vẫn sáng, Facebook không nhận).
    Trước đây chỉ chờ 40 giây rồi bỏ đi giữa lúc Facebook đang tải ảnh: bài hỏng, tab đứng, các nhóm sau lỗi theo (đợt #22).
    Anh bấm Dừng lúc này thì vẫn chờ thêm tối đa 1 phút để biết bài đã lên chưa."""
    t0, sang, bam_lai, loi = time.monotonic(), 0, False, 0
    while time.monotonic() - t0 < han:
        if _viec["dung"]:
            han = min(han, int(time.monotonic() - t0) + 60) if not _viec.get("dung_cho") else han
            _viec["dung_cho"] = True
        try:
            x = await _js(_js_voi_bo(_JS_DANG_TOI_DAU), timeout=8) or {}
            loi = 0
        except Exception:  # noqa: BLE001  (trang bận lúc đang tải ảnh lên)
            loi += 1
            if loi >= 6:
                return "dang_do"
            await asyncio.sleep(3)
            continue
        if not x.get("hop"):
            return "xong"
        sang = sang + 1 if x.get("nut") else 0
        if sang >= 15:                     # nút Đăng vẫn sáng suốt 15 lần đọc: cú bấm không ăn, chưa gửi gì
            if bam_lai or _viec["dung"]:
                return "khong_bam"
            bam_lai, sang = True, 0
            if await _danh_dau(_TIM_NUT_DANG):
                await _lam("click", {"id": 1})
        _viec["buoc"] = "Facebook đang đăng bài, đã chờ %d giây" % (time.monotonic() - t0)
        await asyncio.sleep(1)
    return "dang_do"


async def _dang_mot_nhom(link: str, noi_dung: str, anh: list, thu: bool, brain="brain") -> tuple:
    """Đăng một nhóm. Trả (trạng thái, ghi chú, ảnh chụp)."""
    _viec["buoc"] = "Mở nhóm"
    await _lam("open", {"url": link})
    await asyncio.sleep(random.uniform(2.5, 4.5))
    tt = await _cho_trang_nhom()
    if tt.get("hop_soan"):          # hộp soạn của lần trước còn mở trên tab này: tải lại cho sạch, không gõ chồng
        await _lam("reload", {})
        await asyncio.sleep(random.uniform(3.0, 4.5))
        tt = await _cho_trang_nhom()
        if tt.get("hop_soan"):
            return "loi", "Hộp soạn bài cũ vẫn còn trên trang nhóm. Anh đóng hộp đó rồi chạy lại.", await _chup("hoi-nhom-hop-cu")
    if tt.get("dang_nhap"):
        return "can_anh", "Facebook đòi đăng nhập: anh đăng nhập trong trình duyệt TISA rồi chạy lại.", await _chup("hoi-nhom-dang-nhap")
    if tt.get("captcha") or tt.get("chan"):
        return "bi_chan", "Facebook báo chặn, hạn chế hoặc xác minh.", await _chup("hoi-nhom-chan")
    if tt.get("khong_xem"):
        return "khong_xem", "Facebook báo không xem được nhóm.", ""
    if tt.get("tham_gia") and not tt.get("composer"):
        return "chua_tham_gia", "Anh chưa tham gia nhóm này.", ""
    if not tt.get("composer"):
        await _lam("scroll", {"huong": "down", "so": 1})
        await asyncio.sleep(1.5)
        tt = await _js(_JS_TRANG)
        if not tt.get("composer"):
            _viec["khong_lai"] = True
            return "loi", "Không thấy ô \"Bạn viết gì đi\" (nhóm có thể không cho thành viên đăng).", await _chup("hoi-nhom-khong-o-soan")
    _viec["buoc"] = "Mở ô soạn bài"
    for lan in (1, 2):
        if not await _danh_dau(_TIM_O_SOAN):
            return "loi", "Mất ô soạn bài.", await _chup("hoi-nhom-khong-o-soan")
        await _lam("click", {"id": 1})
        if await _cho("!!" + _HOP, 12):
            break
    else:
        return "loi", "Bấm ô soạn bài nhưng hộp soạn không mở.", await _chup("hoi-nhom-hop-soan")
    await asyncio.sleep(random.uniform(1.0, 2.0))
    _viec["buoc"] = "Gõ nội dung"
    if not await _danh_dau(_TIM_O_CHU):
        return "loi", "Không thấy ô gõ chữ trong hộp soạn.", ""
    khop, tl = await _nhap_bai(noi_dung, _TIM_O_CHU)
    if not khop:
        if True:
            return "loi", "Chữ gõ vào khung soạn không khớp bài (giống %d%%), TISA không bấm Đăng." % int(tl * 100), await _chup("hoi-nhom-chu-sai")
    so_vd = sum(1 for f in anh if la_video(f.name))
    ten_tep = ("%d video, %d ảnh" % (so_vd, len(anh) - so_vd)) if so_vd else ("%d ảnh" % len(anh))
    if anh:
        _viec["buoc"] = "Thêm " + ten_tep
        if not await _danh_dau(_TIM_FILE):
            if await _danh_dau(_TIM_NUT_ANH):
                await _lam("click", {"id": 1})
                await asyncio.sleep(1.5)
        if not await _danh_dau(_TIM_FILE):
            return "loi", "Không thấy chỗ thêm ảnh trong hộp soạn.", await _chup("hoi-nhom-khong-o-anh")
        for k, f in enumerate(anh):
            if not await _danh_dau(_TIM_FILE):
                return "loi", "Mất ô thêm ảnh ở ảnh %d." % (k + 1), ""
            await _lam("upload", {"id": 1, "path": str(f)})
            _viec["buoc"] = "Thêm %s %d/%d" % ("video" if la_video(f.name) else "ảnh", k + 1, len(anh))
            await asyncio.sleep(random.uniform(4.0, 6.0) if la_video(f.name) else random.uniform(1.2, 2.2))
        han = 120 + _cho_video(anh)
        t0, ok, yen = time.time(), False, 0
        while time.time() - t0 < han:
            if _viec["dung"]:
                raise _Dung("Anh đã bấm Dừng.")
            dem = await _js(_js_voi_bo(_DEM_ANH))
            tep = await _js(_js_voi_bo(_JS_LOI_TEP))
            if tep:
                return "loi", "Facebook không nhận tệp: %s" % str(tep)[:160], await _chup("hoi-nhom-tep-loi")
            _viec["buoc"] = ("Chờ Facebook tải video lên" + (" (%s)" % dem["pt"] if dem.get("pt") else "") + ", đã chờ %d giây" % (time.time() - t0)) if so_vd else "Chờ ảnh tải xong"
            dang_tai = int(dem.get("tai") or 0) or dem.get("pt")
            # video: Facebook có khi không hiện khung xem trước như ảnh, nên chỉ cần đủ ô ảnh và hết thanh tải, giữ yên 3 lần liền
            du = int(dem.get("anh") or 0) >= len(anh) - (so_vd if so_vd and int(dem.get("video") or 0) == 0 else 0)
            yen = yen + 1 if du and not dang_tai else 0
            if yen >= (3 if so_vd else 1):
                ok = True
                break
            await asyncio.sleep(3 if so_vd else 2)
        if not ok:
            return "loi", ("Video/ảnh chưa tải xong sau %d phút (thấy %s/%d tệp)." % (han // 60, dem.get("anh"), len(anh))), await _chup("hoi-nhom-anh-chua-xong")
    await asyncio.sleep(random.uniform(1.5, 3.0))
    t0 = time.time()
    while True:                       # nút Đăng còn mờ trong lúc Facebook xử lý ảnh: chờ, không báo lỗi ngay
        tep = await _js(_js_voi_bo(_JS_LOI_TEP)) if anh else ""
        if tep:
            return "loi", "Facebook không nhận tệp: %s" % str(tep)[:160], await _chup("hoi-nhom-tep-loi")
        if await _danh_dau(_TIM_NUT_DANG):
            break
        if _viec["dung"]:
            raise _Dung("Anh đã bấm Dừng.")
        if time.time() - t0 > 60:
            return "loi", "Nút Đăng vẫn mờ sau 1 phút, Facebook chưa cho đăng.", await _chup("hoi-nhom-nut-dang")
        _viec["buoc"] = "Chờ nút Đăng sáng lên"
        await asyncio.sleep(2)
    if thu:
        anh_chup = await _chup("hoi-nhom-thu-%s" % time.strftime("%H%M%S"))
        _viec["buoc"] = "Thử xong, đóng hộp soạn"
        await _lam("press", {"key": "Escape"})
        await asyncio.sleep(1.5)
        if await _danh_dau(r"""[...document.querySelectorAll('[role=dialog] [role=button],[role=dialog] [aria-label]')].find(e => /^(bo|discard|roi khoi trang|leave)$/.test(bo(e.getAttribute('aria-label') || e.innerText).trim()))"""):
            await _lam("click", {"id": 1})
        return "thu_ok", "Đã soạn đủ chữ và %s, chưa bấm Đăng (chạy thử)." % ten_tep, anh_chup
    _viec["buoc"] = "Bấm Đăng"
    if _viec["dung"]:
        raise _Dung("Anh đã bấm Dừng.")
    _ghi_bam_dang(link, brain)
    han = _han_dang(anh)
    await _lam("click", {"id": 1})
    kq = await _cho_dang_xong(han)
    if kq != "xong":
        anh_chup = await _chup("hoi-nhom-chua-dong")
        tt = await _js(_JS_TRANG) or {}
        if tt.get("chan"):
            return "bi_chan", "Facebook báo chặn hoặc hạn chế khi bấm Đăng.", anh_chup
        return "chua_ro", ("Facebook vẫn quay \"Đang đăng\" sau %d phút." % max(1, han // 60) if kq == "dang_do" and not _viec["dung"] else
                           "Anh bấm Dừng lúc Facebook đang đăng dở." if kq == "dang_do" else "Đã bấm Đăng nhưng Facebook không nhận."), anh_chup
    await asyncio.sleep(3)
    tt = await _js(_JS_TRANG)
    anh_chup = await _chup("hoi-nhom-%s" % time.strftime("%H%M%S"))
    if tt.get("chan"):
        return "bi_chan", "Facebook báo chặn hoặc hạn chế sau khi đăng.", anh_chup
    cho = await _js(_js_voi_bo("/dang cho phe duyet|cho quan tri vien|pending|cho duyet/.test(bo(document.body.innerText.slice(0, 20000)))"))
    if cho:
        return "cho_duyet", "Nhóm cần quản trị viên duyệt bài.", anh_chup
    return "da_dang", "", anh_chup


async def _lay_link_bai(link: str, cho_duyet: bool) -> str:
    """Đăng xong: lấy link bài vừa đăng để anh bấm vào kiểm tra. Bài chờ duyệt chưa có link công khai: trả trang "Bài chờ duyệt" của anh trong nhóm.
    Không lấy được thì trả trang "Bài của anh" trong nhóm (bài mới nằm trên cùng)."""
    goc = link.rstrip("/")
    if cho_duyet:
        return goc + "/my_pending_content/"
    _viec["buoc"] = "Lấy link bài vừa đăng"
    m = re.search(r"/groups/([^/?#]+)", goc)
    await asyncio.sleep(random.uniform(3, 5))
    await _lam("open", {"url": goc + "/my_posted_content/"})
    for _ in range(4):
        await asyncio.sleep(3)
        ds = [x for x in (await _js(_JS_BAI_CUA_TOI) or []) if not m or "/groups/%s/" % m.group(1) in x]
        if ds:
            return ds[0]
        await _lam("scroll", {"huong": "down", "so": 1})
    return goc + "/my_posted_content/"


_JS_TIM_BAI_CUA_TOI = r"""(() => { %s const g = s => bo(s).replace(/[^a-z0-9]+/g, ''), dau = "@DAU@", mau = /\/groups\/([^/?#]+)\/(?:posts|permalink)\/(\d+|pfbid[0-9A-Za-z]+)/;
  const ma = c => new Set([...c.querySelectorAll('a[href*="/groups/"]')].map(a => ((a.getAttribute('href') || '').match(mau) || [])[2]).filter(Boolean));
  const chu = document.body ? document.body.innerText.slice(0, 200000) : '', links = [];
  for (const a of [...document.querySelectorAll('a[href*="/groups/"]')].slice(0, 200)) {
    const m = (a.getAttribute('href') || '').match(mau); if (!m) continue; const l = 'https://www.facebook.com/groups/' + m[1] + '/posts/' + m[2] + '/'; if (links.includes(l)) continue;
    for (let c = a.parentElement, k = 0; c && c !== document.body && k < 40; c = c.parentElement, k++) { if (ma(c).size > 1) break; if (g(c.innerText).includes(dau)) { links.push(l); break; } } }
  return {co: g(chu).includes(dau), links: links, so_bai: ma(document).size, trong: /(chua|khong) (co|dang) bai|ban chua (co|dang)|khong co (bai|noi dung)|no posts|haven.t (posted|shared)|nothing to show/.test(bo(chu)),
    hong: !!document.querySelector('input[name=pass]') || /noi dung nay hien khong hien thi|this content isn.t available/.test(bo(chu)), url: location.href}; })()""" % _JS_BO


def _dau_bai(noi_dung: str) -> str:
    """40 chữ và số đầu bài (bỏ dấu, biểu tượng, khoảng trắng) để nhận ra bài trên trang "Bài của anh"."""
    return re.sub(r"[^a-z0-9]+", "", _bo_dau(noi_dung))[:40]


async def _doi_chieu(link: str, noi_dung: str, brain="brain") -> tuple:
    """Đã bấm Đăng mà không chắc bài lên chưa: mở "Bài của anh" và "Bài chờ duyệt" trong nhóm để xem. Trả (trạng thái, ghi chú, link bài):
    da_dang / cho_duyet = thấy bài; khong = chắc chắn chưa có; chua_ro = không dám chắc. Chỉ xem, không đăng hay sửa gì."""
    goc, dau = link.rstrip("/"), _dau_bai(noi_dung)
    khong_chac = "TISA không dám đăng lại vì sợ trùng. Anh bấm \"Xem bài\" để kiểm: chưa lên thì bấm Chạy tiếp hoặc tạo đợt mới cho nhóm này."
    cu = [x for x in _doc_json(brain)["nhat_ky"] if x.get("link") == link and not x.get("thu") and x.get("tt") in ("da_dang", "cho_duyet", "chua_ro")]
    biet = {str(x.get("link_bai") or "").rstrip("/") for x in cu}
    cu_mo_ho = any(not re.search(r"/(posts|permalink)/", str(x.get("link_bai") or "")) for x in cu if x.get("tt") != "cho_duyet")
    if len(dau) < 12:
        return "chua_ro", khong_chac, goc + "/my_posted_content/"
    _viec["buoc"] = "Kiểm trong \"Bài của anh\" xem bài đã lên chưa"
    await asyncio.sleep(random.uniform(4, 7))
    chac = True
    for duoi, tt in (("/my_posted_content/", "da_dang"), ("/my_pending_content/", "cho_duyet")):
        x: dict = {}
        await _lam("open", {"url": goc + duoi})
        for _ in range(5):
            await asyncio.sleep(2.5)
            x = await _js(_JS_TIM_BAI_CUA_TOI.replace("@DAU@", dau)) or {}
            if x.get("co") or x.get("hong"):
                break
            if not x.get("trong"):
                await _lam("scroll", {"huong": "down", "so": 1})
        moi = [l for l in x.get("links") or [] if l.rstrip("/") not in biet]
        if x.get("co") and tt == "da_dang":
            if moi and not cu_mo_ho:
                return "da_dang", "TISA kiểm lại thấy bài đã lên nhóm.", moi[0]
            if not moi and x.get("links"):
                continue                      # chỉ thấy bài cũ đã ghi sổ từ trước: chưa phải bài lần này
            return ("chua_ro", "Thấy bài giống nhưng có thể là bài lần trước. " + khong_chac, moi[0] if moi else goc + duoi) if cu else ("da_dang", "TISA kiểm lại thấy bài đã lên nhóm.", goc + duoi)
        if x.get("co"):
            return ("chua_ro", "Thấy bài giống đang chờ duyệt nhưng có thể là bài lần trước. " + khong_chac, goc + duoi) if any(y.get("tt") == "cho_duyet" for y in cu) \
                else ("cho_duyet", "Nhóm cần quản trị viên duyệt bài.", goc + duoi)
        if x.get("hong") or not (x.get("trong") or x.get("so_bai")):
            chac = False                      # trang không hiện gì rõ ràng: không được kết luận là chưa lên
    return ("khong", "", "") if chac else ("chua_ro", khong_chac, goc + "/my_posted_content/")


def _loi_de_doc(e: Exception) -> tuple:
    """(câu lỗi anh đọc hiểu, lỗi do trình duyệt / mạng?). Lỗi do trình duyệt thì nhóm sau cũng sẽ lỗi, không nên chạy tiếp cả đợt."""
    s = str(e)
    if isinstance(e, _B().TabKet) or "không trả lời" in s or "tab đang đứng" in s:
        return "Tab Facebook bị đứng, không nhận lệnh.", True
    if re.search(r"mất kết nối|chưa nối được|chưa có trang nào|CHUA_MO|URLError|Connection ?refused|ConnectionClosed|ConnectionReset|no close frame", s, re.I):
        return "Mất kết nối với trình duyệt giữa chừng.", True
    if "Máy chưa có Chrome" in s or "không mở được trình duyệt" in s.lower():
        return re.sub(r"^LOI:\s*", "", s)[:240], True
    if isinstance(e, asyncio.TimeoutError):
        return "Facebook trả lời quá lâu.", True
    if "không tải được Facebook" in s:
        return s[:240], True
    s = re.sub(r"^LOI:\s*", "", s)
    return (s[:240] if isinstance(e, _Loi) else "%s: %s" % (type(e).__name__, s[:200])), False


async def _dang_chac(did: str, link: str, noi_dung: str, anh: list, thu: bool, bam_truoc: bool, brain="brain") -> tuple:
    """Đăng một nhóm và tự chữa lỗi. Trả (trạng thái, ghi chú, ảnh chụp, link bài).
    - Lỗi TRƯỚC khi bấm Đăng (tab đứng, trang tải dở, Facebook không nhận ảnh...): tự làm lại một lần.
    - ĐÃ bấm Đăng mà không rõ kết quả: chỉ đối chiếu với Facebook, không bấm Đăng lần nữa.
    - Lượt trước đã bấm Đăng mà chưa ghi kết quả (máy tắt, anh bấm Dừng): đối chiếu trước, chắc chắn chưa lên mới đăng."""
    _viec.update(da_bam=False, loi_may=False, dung_cho=False)
    if bam_truoc and not thu:
        tt, ghi, lb = await asyncio.wait_for(_doi_chieu(link, noi_dung, brain), 240)
        if tt != "khong":
            return tt, ghi, "", lb
    han = 600 + _cho_video(anh) * 2 + _han_dang(anh)
    tt, ghi, anh_chup = "loi", "", ""
    for lan in (1, 2):
        _viec.update(da_bam=False, loi_may=False, khong_lai=False)
        anh_chup = ""
        try:
            tt, ghi, anh_chup = await asyncio.wait_for(_dang_mot_nhom(link, noi_dung, anh, thu, brain), han)
        except asyncio.TimeoutError:
            tt, ghi, anh_chup = "loi", "Quá %d phút ở bước \"%s\"." % (han // 60, _viec.get("buoc", "")), await _chup("hoi-nhom-qua-gio")
        except _Dung:
            if not _viec["da_bam"]:
                raise
            tt, ghi = "chua_ro", "Đợt dừng lúc vừa bấm Đăng."
        except Exception as e:  # noqa: BLE001
            tt = "loi"
            ghi, _viec["loi_may"] = _loi_de_doc(e)
            if not _viec["loi_may"]:
                anh_chup = await _chup("hoi-nhom-loi")
        if _viec["da_bam"] and tt in ("loi", "chua_ro"):
            try:
                t2, g2, lb = await asyncio.wait_for(_doi_chieu(link, noi_dung, brain), 240)
            except Exception:  # noqa: BLE001  (kể cả anh bấm Dừng: không kiểm được thì nói là chưa rõ, không đoán)
                t2, g2, lb = "chua_ro", "Anh bấm \"Xem bài\" để kiểm bài đã lên chưa.", link.rstrip("/") + "/my_posted_content/"
            if t2 == "khong":
                return "loi", ghi + " TISA đã kiểm, bài chưa lên nhóm. Bấm Chạy tiếp để đăng lại.", anh_chup, ""
            return t2, ((ghi + " ") if t2 == "chua_ro" else "") + g2, anh_chup, lb
        if tt != "loi" or lan == 2 or _viec["dung"] or _viec["khong_lai"]:
            break
        _dau_vet("loi tam, lam lai: %s" % ghi[:80])
        _viec["buoc"] = "Lỗi tạm (%s) TISA làm lại lần 2" % ghi[:90]
        await asyncio.sleep(random.uniform(5, 9))
    if tt == "loi":
        ghi += " Đã thử lại 1 lần vẫn lỗi." if lan == 2 and not _viec["dung"] else ""
    return tt, ghi, anh_chup, ""


def _ghi_kq(did: str, link: str, tt: str, ghi_chu: str, anh: str, brain="brain", link_bai: str = "", tk: str = "") -> None:
    with _khoa:
        d = _doc_json(brain)
        ds = _doc_nhom(brain)
        ten = _ten_nhom(link, ds)
        dot = next((x for x in d["dot"] if x["id"] == did), None)
        if dot:
            bam = (dot["kq"].get(link) or {}).get("bam_dang")
            dot["kq"][link] = {"tt": tt, "ghi_chu": ghi_chu, "luc": time.strftime("%Y-%m-%d %H:%M"), "anh": anh}
            if bam and tt in ("cho", "dang", "chua_ro"):          # chưa có kết quả chắc chắn: giữ dấu "đã bấm Đăng" để lần sau đối chiếu trước
                dot["kq"][link]["bam_dang"] = bam
            if link_bai:
                dot["kq"][link]["link_bai"] = link_bai
            if tk:
                dot["kq"][link]["tk"] = tk
        if tt != "cho":
            d["nhat_ky"].append({"luc": time.strftime("%Y-%m-%d %H:%M:%S"), "dot": did, "link": link, "ten": ten, "tt": tt, "ghi_chu": ghi_chu,
                                 "anh": anh, "thu": bool(dot and dot.get("thu")), "link_bai": link_bai, "tk": tk or _viec.get("tk_dang", "")})
            x = d["nhom_them"].setdefault(link, {})
            x["tt_cuoi"] = tt
            if tt == "chua_ro":
                x["lan_cuoi"] = time.strftime("%Y-%m-%d %H:%M")          # có thể đã lên: lịch tự đăng cho nhóm này nghỉ, tránh trùng
            if tt in ("da_dang", "cho_duyet"):
                x["lan_cuoi"] = time.strftime("%Y-%m-%d %H:%M")
                x["so_lan"] = int(x.get("so_lan") or 0) + 1
        _ghi_json(d, brain)
        if tt not in ("cho", "thu_ok"):
            _ghi_nk_csv({"gio": time.strftime("%Y-%m-%d %H:%M"), "nhom": ten, "link_nhom": link, "trang_thai": tt, "link_bai": link_bai,
                         "ghi_chu": ("menu Hội nhóm, đợt %s. " % did) + ghi_chu}, brain)
        if tt == "chua_tham_gia" or tt == "da_dang" or tt == "cho_duyet":
            r = next((x for x in ds if x["link_nhom"] == link), None)
            if r:
                r["da_tham_gia"] = "khong" if tt == "chua_tham_gia" else "co"
                if tt == "cho_duyet":
                    r["can_duyet_bai"] = "co"
                r["cap_nhat"] = _hom_nay()
                try:
                    _ghi_nhom(ds, brain)
                except SoBan as e:          # bài đã đăng và đã ghi vào sổ chính; sổ nhóm đang mở trong Excel thì bỏ qua, không dừng cả đợt
                    print("[tisa_hoi_nhom] %s" % e)


async def _chay_dot(did: str, brain="brain") -> None:
    B = _B()
    ly_dung = ""          # vì sao đợt dừng giữa chừng: ghi vào đợt để màn Đăng bài hiện ngay, không để anh thấy "Còn chờ" mà không biết vì sao
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        d = _doc_json(brain)
        dot = next((x for x in d["dot"] if x["id"] == did), None)
        b = next((x for x in d["bai"] if dot and x["id"] == dot["bai_id"]), None)
        if not dot or not b:
            return
        anh = [f for _t, f in _anh_cua_bai(b, brain)]
        thieu = _thieu_tep(b, brain)
        if thieu:
            _viec["kq_lay_nhom"] = ("Chưa chạy: bài \"%s\" có %d ảnh/video chưa có trên máy này (%s). Video trên 90MB không đồng bộ giữa hai máy: "
                                    "anh chạy đợt này trên máy đã tải video lên, hoặc tải lại video ở máy này." % (b.get("ten", ""), len(thieu), ", ".join(thieu[:3])))
            ly_dung = _viec["kq_lay_nhom"]
            return
        await _noi_chrome()            # chưa nối được thì dừng ngay ở đây, chưa nhóm nào bị ghi lỗi
        if anh:
            _viec["buoc"] = "Thu gọn ảnh cho Facebook tải nhanh"
            anh = await asyncio.to_thread(_anh_gon, anh)
        ban = [b["noi_dung"]] + [x for x in (b.get("bien_the") or []) if x.strip()]
        rieng = dict(dot.get("ban_rieng") or {})
        if dot.get("ai_rieng"):
            thieu = [l for l in dot["nhom"] if l not in rieng and dot["kq"].get(l, {}).get("tt") in ("cho", "dang", "loi", "can_anh")]
            if thieu:
                _viec["buoc"] = "AI viết bản riêng cho %d nhóm" % len(thieu)
                so = {x["link_nhom"]: x for x in _doc_nhom(brain)}
                try:
                    moi = await _ai_ban_rieng(b["noi_dung"], [so.get(l) or {"link_nhom": l} for l in thieu])
                except Exception as e:  # noqa: BLE001  (viết bản riêng hỏng kiểu gì cũng vẫn đăng, dùng bản chung và ghi rõ ở từng nhóm)
                    moi = {}
                    print("[tisa_hoi_nhom ai_ban_rieng] %s: %s" % (type(e).__name__, e))
                if moi:
                    rieng.update(moi)
                    with _khoa:
                        d2 = _doc_json(brain)
                        for x in d2["dot"]:
                            if x["id"] == did:
                                x.setdefault("ban_rieng", {}).update(moi)
                        _ghi_json(d2, brain)
        con = [l for l in dot["nhom"] if dot["kq"].get(l, {}).get("tt") in ("cho", "dang", "loi", "can_anh")]
        xoay = dot.get("tk") == "xoay"
        so_nhom = {x["link_nhom"]: x for x in _doc_nhom(brain)}
        _hang_bd([((so_nhom.get(l) or {}).get("ten_nhom") or l, l) for l in con])
        da_thu: dict = {}          # xoay tua: link -> các tài khoản đã thử mà chưa ở trong nhóm
        hang = list(con)
        k = -1
        loi_lien = 0               # số nhóm lỗi liền nhau: lỗi mãi thì dừng, không chạy hỏng cả đợt
        while hang:
            link = hang.pop(0)
            k += 1
            if _viec["dung"]:
                ly_dung = "Anh đã bấm Dừng."
                break
            d = _doc_json(brain)
            c = d["cai_dat"]
            tk_nay = ""
            vua = _vua_dang(d, dot, link) if dot.get("tu_lich") and not dot.get("thu") else ""
            if vua:
                _ghi_kq(did, link, "bo_qua", "Bài này đã lên nhóm này lúc %s, TISA không đăng trùng." % vua, "", brain)
                continue
            if xoay:
                tk_nay = _tk_xoay_ke(d, link, da_thu.get(link, []), bool(dot.get("thu")), brain)
                if not tk_nay:
                    ly = "Không còn tài khoản xoay tua nào dùng được cho nhóm này (đủ giới hạn ngày, đang khoá, hoặc chưa tham gia nhóm)."
                    _ghi_kq(did, link, "chua_tham_gia" if da_thu.get(link) else "bo_qua", ly, "", brain)
                    continue
                await _dat_tk(tk_nay)
                _viec["tk_dang"] = tk_nay
            elif not dot.get("thu") and _da_dang_hom_nay(d, _tk_dung(dot.get("tk", ""), brain)) >= int(c["toi_da_ngay"]):
                _ghi_kq(did, link, "bo_qua", "Đủ %d nhóm hôm nay (giới hạn ở Cài đặt). Chạy lại đợt này vào ngày mai." % c["toi_da_ngay"], "", brain)
                continue
            if time.time() < float(d.get("khoa_den") or 0):
                _ghi_kq(did, link, "bo_qua", "Đang khoá 24 giờ vì Facebook vừa báo chặn.", "", brain)
                continue
            _viec["nhom"] = _ten_nhom(link, _doc_nhom(brain)) + ((" · " + _ten_tk(tk_nay)) if tk_nay else "")
            cu = next((x["kq"].get(link) or {} for x in d["dot"] if x["id"] == did), {})
            _ghi_kq(did, link, "dang", "", "", brain, tk=tk_nay)
            _hang_toi(con.index(link) if link in con else 0, len(con), _viec["nhom"], link)
            noi_dung = rieng.get(link) or ban[k % len(ban)]
            link_bai = ""
            try:
                tt, ghi, anh_chup, link_bai = await _dang_chac(did, link, noi_dung, anh, bool(dot.get("thu")),
                                                                  bool(cu.get("bam_dang")) or "hộp soạn chưa đóng" in str(cu.get("ghi_chu") or ""), brain)
            except _Dung as e:
                ly_dung = str(e)
                _ghi_kq(did, link, "cho", "Dừng: %s" % e, "", brain)
                break
            except Exception as e:  # noqa: BLE001  (lỗi ở bước đối chiếu lượt trước: chưa bấm gì, giữ nguyên dấu để lần sau kiểm lại)
                tt, anh_chup = "chua_ro" if cu.get("bam_dang") else "loi", ""
                ghi, _viec["loi_may"] = _loi_de_doc(e)
            if xoay and tt in ("chua_tham_gia", "khong_xem"):
                # tài khoản này chưa ở trong nhóm: ghi nhớ, thử ngay tài khoản kế tiếp cho đúng nhóm này
                with _khoa:
                    d2 = _doc_json(brain)
                    kx = d2["nhom_them"].setdefault(link, {}).setdefault("tk_khong", [])
                    if tk_nay not in kx:
                        kx.append(tk_nay)
                    _ghi_json(d2, brain)
                da_thu.setdefault(link, []).append(tk_nay)
                hang.insert(0, link)
                k -= 1
                continue
            if dot.get("ai_rieng") and link not in rieng and tt in ("da_dang", "cho_duyet", "thu_ok"):
                ghi = ((ghi + " ") if ghi else "") + "AI chưa viết được bản riêng nên dùng bản chung."
            if tt in ("da_dang", "cho_duyet") and not link_bai:
                try:
                    link_bai = await asyncio.wait_for(_lay_link_bai(link, tt == "cho_duyet"), 90)
                except Exception:  # noqa: BLE001  (kể cả _Dung: bài ĐÃ lên rồi, phải ghi kết quả trước, không thì lần sau đăng trùng)
                    link_bai = link.rstrip("/") + ("/my_pending_content/" if tt == "cho_duyet" else "/my_posted_content/")
            _ghi_kq(did, link, tt, ghi, anh_chup, brain, link_bai, tk=tk_nay)
            _hang_kq(tt, ghi)
            if xoay and tt == "bi_chan" and len(_ds_xoay(_doc_json(brain))) > 1:
                # chỉ khoá riêng tài khoản bị chặn 24 giờ, các tài khoản khác đăng tiếp
                with _khoa:
                    d2 = _doc_json(brain)
                    d2.setdefault("khoa_tk", {})[tk_nay] = time.time() + 24 * 3600
                    _ghi_json(d2, brain)
                continue
            if tt in ("bi_chan", "can_anh"):
                ly_dung = ghi
                if tt == "bi_chan":
                    with _khoa:
                        d = _doc_json(brain)
                        d["khoa_den"] = time.time() + 24 * 3600
                        _ghi_json(d, brain)
                break
            loi_lien = loi_lien + 1 if tt in ("loi", "chua_ro") else 0 if tt in ("da_dang", "cho_duyet", "thu_ok") else loi_lien
            if hang and not _viec["dung"] and loi_lien >= (2 if _viec.get("loi_may") else 3):
                ly_dung = ("TISA dừng đợt vì %d nhóm liền nhau đều lỗi, chạy tiếp chỉ hỏng thêm. Lỗi gần nhất: %s Còn %d nhóm chưa đăng, anh xem trình duyệt Facebook rồi bấm Chạy tiếp."
                           % (loi_lien, ghi if ghi.endswith(".") else ghi + ".", len(hang)))
                break
            if hang and tt in ("da_dang", "cho_duyet", "thu_ok", "chua_ro"):
                nghi = random.uniform(float(c["nghi_tu"]), float(c["nghi_den"])) * 60 if not dot.get("thu") else random.uniform(8, 15)
                _viec["buoc"] = "Nghỉ trước nhóm kế tiếp"
                _viec["nghi_den"] = time.time() + nghi
                while time.time() < _viec["nghi_den"] and not _viec["dung"]:
                    await asyncio.sleep(1)
                _viec["nghi_den"] = 0.0
        if _viec["dung"] and not ly_dung:
            ly_dung = "Anh đã bấm Dừng."
    except _Dung as e:
        ly_dung = str(e)
    except Exception as e:  # noqa: BLE001
        ly_dung = "TISA gặp lỗi lúc chạy đợt (%s: %s). Anh bấm Chạy tiếp để thử lại." % (type(e).__name__, str(e)[:160])
        print("[tisa_hoi_nhom dot %s] %s: %s" % (did, type(e).__name__, e))
    finally:
        _viec["ly_dung"] = ly_dung
        if ly_dung:
            _viec["kq_lay_nhom"] = ly_dung
        try:
            with _khoa:
                d = _doc_json(brain)
                dot = next((x for x in d["dot"] if x["id"] == did), None)
                if dot:
                    dot["ly_dung"] = ly_dung
                    xong = all(v.get("tt") not in ("cho", "dang") for v in dot["kq"].values())
                    for v in dot["kq"].values():
                        if v.get("tt") == "dang":
                            v["tt"] = "cho"
                    dot["trang_thai"] = "xong" if xong else "dung"
                    _ghi_json(d, brain)
        except Exception as e:  # noqa: BLE001  (không ghi được sổ cũng phải trả máy về rảnh, không thì kẹt chữ "đang chạy" mãi)
            _viec["kq_lay_nhom"] = str(e)[:200]
            print("[tisa_hoi_nhom ket dot %s] %s: %s" % (did, type(e).__name__, e))
        _xong_viec()
        _viec.update(tk_dang="")


def _vua_dang(d: dict, dot: dict, link: str) -> str:
    """Đợt của lịch: bài này đã lên nhóm này trong số ngày nghỉ ở Cài đặt (đợt khác, hoặc máy kia đăng) thì trả giờ đã đăng, rỗng = chưa."""
    moc = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(time.time() - int(d["cai_dat"].get("cach_ngay") or 0) * 86400))
    cung_bai = {x["id"] for x in d["dot"] if x.get("bai_id") == dot.get("bai_id") and not x.get("thu")}
    for x in reversed(d["nhat_ky"]):
        if str(x.get("luc") or "") < moc:
            break
        if x.get("link") == link and x.get("tt") in ("da_dang", "cho_duyet", "chua_ro") and x.get("dot") in cung_bai:
            return str(x.get("luc"))[:16]
    return ""


def _may() -> tuple:
    """(mã máy, tên máy) khi đang bật Nhiều máy; ("", "") khi chỉ có một máy."""
    try:
        import tisa_nhieu_may as NM
        if NM.dang_bat():
            return str(NM.cau_hinh().get("may_id") or ""), NM.ten_may()
    except Exception:  # noqa: BLE001
        pass
    return "", ""


def _lich_cua_may_nay(L: dict) -> bool:
    """Sổ Hội nhóm chép qua lại giữa các máy nên trước 20/12/2026 máy nào cũng tự chạy cùng một lịch: mỗi giờ ra hai đợt trùng nhau.
    Giờ lịch chỉ chạy ở máy anh đã bấm Bật. Lịch cũ chưa ghi máy thì để máy giữ vai Lịch chạy."""
    ma = _may()[0]
    if not ma:
        return True
    if L.get("may"):
        return L["may"] == ma
    import tisa_nhieu_may as NM
    return "lich" in NM.vai_dang_giu()


def _ten_tk(tk: str) -> str:
    try:
        return next((x.get("ten") or tk for x in _B().ds_ho_so() if x["id"] == tk), tk)
    except Exception:  # noqa: BLE001
        return tk


def _tk_xoay_ke(d: dict, link: str, bo: list, thu: bool, brain="brain") -> str:
    """Tài khoản kế tiếp theo vòng xoay (tk1 -> tk2 -> tk3 -> tk1...), nhớ vị trí qua các đợt. Bỏ tài khoản: đã thử nhóm này mà chưa tham gia,
    từng báo chưa ở trong nhóm, đang khoá vì Facebook chặn, hoặc đủ giới hạn nhóm/ngày của riêng nó (đăng thử không tính giới hạn)."""
    ds = _ds_xoay(d)
    if not ds:
        return ""
    khong = set((d["nhom_them"].get(link) or {}).get("tk_khong") or [])
    khoa = d.get("khoa_tk") or {}
    tro = int(d.get("xoay_tro") or 0)
    hop = []
    for i in range(len(ds)):
        tk = ds[(tro + i) % len(ds)]
        if tk in bo or time.time() < float(khoa.get(tk) or 0):
            continue
        if not thu and _da_dang_hom_nay(d, tk) >= int(d["cai_dat"]["toi_da_ngay"]):
            continue
        hop.append(tk)
    if not hop:
        return ""
    chon = next((x for x in hop if x not in khong), hop[0])   # ưu tiên tài khoản chưa từng báo "chưa tham gia" nhóm này
    with _khoa:
        d2 = _doc_json(brain)
        d2["xoay_tro"] = (ds.index(chon) + 1) % len(ds)
        _ghi_json(d2, brain)
    return chon


def duyet_chay(did: str, brain="brain", tu_lich: bool = False) -> dict:
    with _khoa:
        if _viec["loai"]:
            raise ValueError("Đang có việc chạy (%s). Chờ xong hoặc bấm Dừng." % ("đăng đợt" if _viec["loai"] == "dang" else "lấy nhóm"))
        d = _doc_json(brain)
        dot = next((x for x in d["dot"] if x["id"] == did), None)
        if not dot:
            raise ValueError("Không còn đợt này.")
        if not any(v.get("tt") in ("cho", "loi", "can_anh", "chua_ro") for v in dot["kq"].values()):
            raise ValueError("Đợt này không còn nhóm nào để đăng.")
        if not dot.get("thu") and time.time() < float(d.get("khoa_den") or 0):
            raise ValueError("Đang khoá đăng tới %s vì Facebook vừa báo chặn. Mở khoá ở Cài đặt nếu anh chắc chắn." % time.strftime("%H:%M %d/%m", time.localtime(d["khoa_den"])))
        for v in dot["kq"].values():
            if v.get("tt") == "chua_ro":
                v["bam_dang"] = v.get("bam_dang") or v.get("luc") or "?"      # chạy tiếp thì đối chiếu "Bài của anh" trước, chắc chắn chưa lên mới đăng lại
            if v.get("tt") in ("loi", "can_anh", "chua_ro"):
                v["tt"] = "cho"
        dot["trang_thai"] = "dang_chay"
        dot["ly_dung"] = ""
        dot["may_ten"] = _may()[1]
        dot["duyet_luc"] = time.strftime("%Y-%m-%d %H:%M")
        _ghi_json(d, brain)
        _viec.update(loai="dang", dot=did, buoc="Bắt đầu", dung=False, bat_dau=time.time(), duyet_dot=did, tk=dot.get("tk", ""), ly_dung="", tu_lich=bool(tu_lich))
    _viec["kq_lay_nhom"] = ""
    _viec["task"] = asyncio.get_running_loop().create_task(_boc_viec(_chay_dot(did, brain)))
    return {"ok": True}


def dung() -> dict:
    if _viec["loai"]:
        _viec["dung"] = True
    return {"ok": True}


# ---------------------------------------------------------------- lấy nhóm đã tham gia
_JS_LAY_NHOM = r"""(() => { const bo_qua = /^(joins|feed|discover|create|notifications|search|your_groups|categories|learning_content|you|me)$/;
  const out = {};
  for (const a of document.querySelectorAll('a[href*="/groups/"]')) {
    const m = (a.getAttribute('href') || '').match(/\/groups\/([^/?#]+)\/?(\?|#|$)/); if (!m || bo_qua.test(m[1])) continue;
    const ten = (a.innerText || a.getAttribute('aria-label') || '').trim().split('\n')[0];
    if (!out[m[1]] || (!out[m[1]] && ten)) out[m[1]] = out[m[1]] || '';
    if (ten && ten.length > (out[m[1]] || '').length && ten.length < 160) out[m[1]] = ten; }
  return out; })()"""


async def _lay_nhom(brain="brain") -> None:
    B = _B()
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        _viec["buoc"] = "Mở trang Nhóm đã tham gia"
        await _lam("open", {"url": "https://www.facebook.com/groups/joins/?nav_source=tab"})
        await asyncio.sleep(4)
        tt = await _js(_JS_TRANG)
        if tt.get("dang_nhap"):
            _viec["kq"] = "Facebook đòi đăng nhập: anh đăng nhập trong trình duyệt TISA rồi bấm lại."
            return
        gom, im = {}, 0
        for vong in range(40):
            if _viec["dung"]:
                break
            moi = await _js(_JS_LAY_NHOM) or {}
            truoc = len(gom)
            for k, v in moi.items():
                if v or k not in gom:
                    gom[k] = v or gom.get(k, "")
            _viec["buoc"] = "Đang đọc danh sách: %d nhóm" % len(gom)
            im = im + 1 if len(gom) == truoc else 0
            if im >= 3:
                break
            await _cuon(0.9, 1.6, 2.6)
        with _khoa:
            ds = _doc_nhom(brain)
            co = {x["link_nhom"]: x for x in ds}
            loai = _doc_json(brain)["nhom_loai"]
            them = bo_loai = 0
            for k, ten in gom.items():
                l = "https://www.facebook.com/groups/%s/" % k
                if l in loai:
                    bo_loai += 1
                    continue
                if l in co:
                    co[l]["da_tham_gia"] = "co"
                    if ten and not co[l].get("ten_nhom"):
                        co[l]["ten_nhom"] = ten
                    co[l]["cap_nhat"] = _hom_nay()
                else:
                    ds.append({k2: "" for k2 in COT_NHOM} | {"link_nhom": l, "ten_nhom": ten, "da_tham_gia": "co", "cap_nhat": _hom_nay(),
                                                            "ghi_chu": "lấy từ Nhóm đã tham gia"})
                    them += 1
            if len(gom) >= 5:
                thay = {"https://www.facebook.com/groups/%s/" % k for k in gom}
                tt_them = _doc_json(brain)["nhom_them"]
                for x in ds:
                    # nhóm vừa đăng lên được thì chắc chắn đã tham gia, danh sách đọc thiếu không hạ xuống "không thấy"
                    if (tt_them.get(x["link_nhom"]) or {}).get("tt_cuoi") in ("da_dang", "cho_duyet"):
                        continue
                    if x["link_nhom"] not in thay and x.get("da_tham_gia") == "co":
                        x["da_tham_gia"] = "khong_thay"
            _ghi_nhom(ds, brain)
            d3 = _doc_json(brain)
            if _bo_dau_chua_vao(d3, ["https://www.facebook.com/groups/%s/" % k for k in gom]):
                _ghi_json(d3, brain)
        _viec["kq"] = "Đọc được %d nhóm đã tham gia, thêm mới %d nhóm vào sổ." % (len(gom), them) + (
            " Bỏ qua %d nhóm anh đã xoá (nằm ở mục Nhóm đã loại)." % bo_loai if bo_loai else "")
    except (_Dung, _Loi) as e:
        _viec["kq"] = "Chưa lấy xong: %s" % e
    except Exception as e:  # noqa: BLE001
        _viec["kq"] = "Lỗi: %s: %s" % (type(e).__name__, str(e)[:160])
    finally:
        kq = _viec.get("kq", "")
        _viec.update(loai="", dot="", buoc="", nhom="", duyet_dot="", dung=False, task=None)
        _viec["kq_lay_nhom"] = "Lấy nhóm đã tham gia: " + kq if kq else ""


def bat_lay_nhom(brain="brain") -> dict:
    with _khoa:
        if _viec["loai"]:
            raise ValueError("Đang có việc chạy, chờ xong hoặc bấm Dừng.")
        _viec.update(loai="lay_nhom", buoc="Bắt đầu", dung=False, bat_dau=time.time(), kq="", tk="")
    _viec["task"] = asyncio.get_running_loop().create_task(_boc_viec(_lay_nhom(brain)))
    return {"ok": True}


# ================================================================ Đợt 2: lịch tự đăng, xoay vòng nhóm, tìm nhóm, xin vào nhóm
def _dem_hom_nay(d: dict, loai: str) -> int:
    n = _hom_nay()
    tt = {"xin": ("da_xin", "da_vao", "can_tra_loi"), "nhan": ("da_gui",)}[loai]
    return sum(1 for x in d["nhat_ky"] if x.get("loai") == loai and str(x.get("luc", "")).startswith(n) and x.get("tt") in tt)


def _ghi_nk_khac(loai: str, link: str, ten: str, tt: str, ghi_chu: str = "", anh: str = "", brain="brain") -> None:
    with _khoa:
        d = _doc_json(brain)
        d["nhat_ky"].append({"luc": time.strftime("%Y-%m-%d %H:%M:%S"), "loai": loai, "link": link, "ten": ten, "tt": tt, "ghi_chu": ghi_chu, "anh": anh})
        _ghi_json(d, brain)


def _bo_dau(s: str) -> str:
    import unicodedata
    s = unicodedata.normalize("NFD", str(s or "")).replace("đ", "d").replace("Đ", "D")
    return "".join(c for c in s if unicodedata.category(c) != "Mn").lower()


def _bo_dau_chua_vao(d: dict, links) -> int:
    """Facebook cho thấy đã ở trong nhóm: gỡ kết quả cũ "Chưa tham gia nhóm / Không xem được" để nhóm được chọn đăng lại. Trước đây dấu này ở lại mãi,
    anh vào nhóm rồi mà TISA vẫn loại nhóm khỏi danh sách đăng (chủ báo 22/12/2026)."""
    n = 0
    for l in links:
        x = d["nhom_them"].get(l) or {}
        if x.get("tt_cuoi") in ("chua_tham_gia", "khong_xem"):
            x["tt_cuoi"] = ""
            n += 1
        x.pop("tk_khong", None)
    return n


def _tg_that(r: dict, x: dict) -> str:
    """(V4.71, chủ 16/12) Tình trạng tham gia dùng để quyết: "Không thấy trong nhóm đã tham gia" chỉ là đọc danh sách chưa đủ
    (danh sách Facebook tải dở, hoặc nhóm do tài khoản khác trong xoay tua tham gia). Lần đăng gần nhất đã lên / chờ QTV duyệt
    là bằng chứng chắc hơn nên tính là đã tham gia; lần đăng sau nếu thật sự đã rời nhóm thì TISA tự ghi chưa tham gia."""
    tg = r.get("da_tham_gia") or ""
    return "co" if tg == "khong_thay" and x.get("tt_cuoi") in ("da_dang", "cho_duyet") else tg


def _dang_duoc(r: dict, x: dict) -> bool:
    """Nhóm còn đăng được: không ghi chắc là chưa tham gia, không bị anh bỏ qua, lần trước không báo chưa tham gia / không xem được."""
    return _tg_that(r, x) not in ("khong", "khong_thay", "da_xin") and not x.get("bo_qua") and x.get("tt_cuoi") not in ("chua_tham_gia", "khong_xem")


def _chon_nhom_xoay(d: dict, ds: list, loc: str, n: int, chon=None, danh_muc: str = "") -> list:
    """Nhóm nên đăng lượt này: đã tham gia, không bị bỏ qua, khớp bộ lọc, đã nghỉ đủ ngày; nhóm lâu chưa đăng nhất lên trước."""
    c = d["cai_dat"]
    moc = time.strftime("%Y-%m-%d %H:%M", time.localtime(time.time() - float(c.get("cach_ngay") or 0) * 86400))
    them = d["nhom_them"]
    tu = [_bo_dau(x).strip() for x in re.split(r"[,;\n]", loc or "") if x.strip()]
    out = []
    for r in ds:
        x = them.get(r["link_nhom"]) or {}
        if not _dang_duoc(r, x) or r["link_nhom"] in d["nhom_loai"]:
            continue
        if chon and r["link_nhom"] not in chon:
            continue
        if danh_muc and not chon and x.get("danh_muc") != danh_muc:
            continue
        if tu and not any(t in _bo_dau(r.get("ten_nhom", "") + " " + r.get("chu_de", "")) for t in tu):
            continue
        if x.get("lan_cuoi") and x["lan_cuoi"] > moc:
            continue
        out.append((x.get("lan_cuoi") or "", r["link_nhom"]))
    out.sort()
    return [l for _k, l in out[:max(0, n)]]


def goi_y_nhom(loc: str = "", n: int = 0, brain="brain", chon=None) -> dict:
    d = _doc_json(brain)
    return {"ok": True, "nhom": _chon_nhom_xoay(d, _doc_nhom(brain), loc, n or int(d["cai_dat"]["toi_da_luot"]), set(chon or []) or None)}


def luu_lich(yc: dict, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        ids = {b["id"] for b in d["bai"]}
        bai = [x for x in (yc.get("bai_ids") or []) if x in ids]
        if not bai:
            raise ValueError("Chọn ít nhất một bài cho lịch.")
        rong = [b.get("ten", "") for b in d["bai"] if b["id"] in bai and len(str(b.get("noi_dung") or "").strip()) < 10]
        if rong:
            raise ValueError("Bài \"%s\" chưa có nội dung. Mở bài ở thẻ Bài viết, dán nội dung rồi lưu lại trước." % rong[0])
        gio = []
        sai = []
        for g in yc.get("gio") or []:
            m = re.fullmatch(r"(\d{1,2})(?:[:hHgG.](\d{1,2})?)?", re.sub(r"\s+", "", str(g)))
            if m and int(m.group(1)) < 24 and int(m.group(2) or 0) < 60:
                gio.append("%02d:%02d" % (int(m.group(1)), int(m.group(2) or 0)))
            elif str(g).strip():
                sai.append(str(g).strip())
        if sai:
            raise ValueError("Giờ không hiểu: %s. Viết dạng 7:00 hoặc 20h." % ", ".join(sai))
        gio = sorted(set(gio))
        if len(gio) > 4:
            raise ValueError("Tối đa 4 giờ mỗi ngày.")
        if not gio:
            raise ValueError("Thêm ít nhất một giờ đăng, dạng 09:00.")
        so = max(1, min(int(d["cai_dat"]["toi_da_luot"]) * (max(1, len(_ds_xoay(d))) if yc.get("tk") == "xoay" else 1), int(yc.get("so_nhom") or 5)))
        gh = _gioi_han_ngay(d, str(yc.get("tk") or ""))
        if so * len(gio) > gh:
            raise ValueError("%d giờ x %d nhóm = %d nhóm mỗi ngày, quá giới hạn %d nhóm/ngày ở Cài đặt." % (len(gio), so, so * len(gio), gh))
        thu = sorted({int(x) for x in (yc.get("thu_trong_tuan") or [0, 1, 2, 3, 4, 5, 6]) if str(x).isdigit() and 0 <= int(x) <= 6})
        L = next((x for x in d["lich"] if x["id"] == yc.get("id")), None)
        if L is None:
            L = {"id": uuid.uuid4().hex[:8], "tao": time.strftime("%Y-%m-%d %H:%M"), "da_chay": {}, "bat": False}
            d["lich"].append(L)
        so_nhom_co = {x["link_nhom"] for x in _doc_nhom(brain)}
        L.update(nhom_chon=[_chuan_link(x) for x in (yc.get("nhom_chon") or []) if _chuan_link(x) in so_nhom_co][:300],
                 tk=str(yc.get("tk") or "")[:40], ai_rieng=bool(yc.get("ai_rieng")),
                 danh_muc=str(yc.get("danh_muc") or "") if str(yc.get("danh_muc") or "") in d["danh_muc"] else "")
        L.update(ten=str(yc.get("ten") or "Lịch đăng")[:60], bai_ids=bai, loc=str(yc.get("loc") or "")[:200], so_nhom=so, gio=gio, thu_trong_tuan=thu or list(range(7)),
                 so_ngay=max(1, min(60, int(yc.get("so_ngay") or 14))))
        L["sua"] = time.strftime("%Y-%m-%d %H:%M:%S")
        bat = bool(yc.get("bat"))
        if bat and not L.get("bat"):
            L["bat_luc"] = time.strftime("%Y-%m-%d %H:%M")
            L["het_han"] = time.time() + L["so_ngay"] * 86400
            L["may"], L["may_ten"] = _may()
        L["bat"] = bat
        _ghi_json(d, brain)
    return {"ok": True, "lich": L}


def xoa_lich(lid: str, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        d["lich"] = [x for x in d["lich"] if x["id"] != lid]
        _dau_xoa(d, "lich:" + lid)
        _ghi_json(d, brain)
    return {"ok": True}


def _den_gio_lich(brain="brain"):
    """(lịch, khoá giờ) đến lượt chạy, hoặc None. Giờ đã qua quá 60 phút (máy tắt) thì bỏ, không chạy bù dồn."""
    now = time.time()
    lt = time.localtime(now)
    d = _doc_json(brain)
    doi = False
    for L in d["lich"]:
        if not L.get("bat") or not _lich_cua_may_nay(L):
            continue
        if float(L.get("het_han") or 0) and now > float(L["het_han"]):
            L["bat"] = False
            L["ghi_chu"] = "Hết hạn %d ngày, tự tắt. Bật lại nếu anh muốn chạy tiếp." % L.get("so_ngay", 14)
            doi = True
            continue
        if lt.tm_wday not in (L.get("thu_trong_tuan") or range(7)):
            continue
        for g in L.get("gio") or []:
            h, m = map(int, g.split(":"))
            moc = time.mktime(lt[:3] + (h, m, 0) + lt[6:])
            khoa = time.strftime("%Y-%m-%d ", lt) + g
            if moc <= now < moc + 3600 and khoa not in (L.get("da_chay") or {}):
                if doi:
                    _ghi_json(d, brain)
                return L, khoa
    if doi:
        _ghi_json(d, brain)
    return None


def _chay_lich_mot(L: dict, khoa: str, brain="brain") -> str:
    with _khoa:
        d = _doc_json(brain)
        L2 = next((x for x in d["lich"] if x["id"] == L["id"]), None)
        if not L2:
            return "mất lịch"
        con = (_gioi_han_ngay(d, "xoay") - sum(_da_dang_hom_nay(d, t) for t in _ds_xoay(d))) if L2.get("tk") == "xoay" \
            else int(d["cai_dat"]["toi_da_ngay"]) - _da_dang_hom_nay(d, _tk_dung(L2.get("tk", ""), brain))
        ghi = ""
        if time.time() < float(d.get("khoa_den") or 0):
            ghi = "khoá vì Facebook báo chặn"
        elif con <= 0:
            ghi = "đủ giới hạn ngày"
        nhom = [] if ghi else _chon_nhom_xoay(d, _doc_nhom(brain), "" if L2.get("nhom_chon") else L2.get("loc", ""), min(int(L2["so_nhom"]), con), set(L2.get("nhom_chon") or []) or None,
                                         L2.get("danh_muc", "") if L2.get("danh_muc") in d["danh_muc"] else "")
        if not ghi and not nhom:
            ghi = "không còn nhóm đủ ngày nghỉ" + (" trong danh mục " + L2["danh_muc"] if L2.get("danh_muc") else "")
        if ghi:
            L2.setdefault("da_chay", {})[khoa] = "bỏ: " + ghi
            _ghi_json(d, brain)
            return ghi
        so_lan = len([v for v in (L2.get("da_chay") or {}).values() if not str(v).startswith("bỏ")])
        bai_id = L2["bai_ids"][so_lan % len(L2["bai_ids"])]
        dot = _tao_dot({"bai_id": bai_id, "nhom": nhom, "tu_lich": L2["id"], "tk": L2.get("tk", ""), "ai_rieng": L2.get("ai_rieng"), "danh_muc": L2.get("danh_muc", "")}, brain)["dot"]
        d = _doc_json(brain)
        L2 = next((x for x in d["lich"] if x["id"] == L["id"]), None)
        L2.setdefault("da_chay", {})[khoa] = dot["id"]
        L2["da_chay"] = dict(list(L2["da_chay"].items())[-60:])
        _ghi_json(d, brain)
    duyet_chay(dot["id"], brain, tu_lich=True)
    return "chạy đợt %s" % dot["id"]


def _don_dot_do_dang(brain="brain") -> int:
    """Máy tắt hoặc TISA BOT khởi động lại lúc đợt đang chạy: đợt đó kẹt chữ "đang chạy" mãi. Chuyển sang Đã dừng kèm lý do để anh bấm Chạy tiếp. Chỉ đợt của máy này."""
    n, may = 0, _may()[1]
    with _khoa:
        if _viec["loai"] == "dang":
            return 0
        d = _doc_json(brain)
        for x in d["dot"]:
            if x.get("trang_thai") != "dang_chay" or (may and x.get("may_ten") and x["may_ten"] != may):
                continue
            for v in x["kq"].values():
                if v.get("tt") == "dang":
                    v["tt"] = "cho"
            con = any(v.get("tt") == "cho" for v in x["kq"].values())
            x["trang_thai"] = "dung" if con else "xong"
            if con:
                x["ly_dung"] = "TISA BOT khởi động lại (hoặc máy tắt) lúc đợt đang chạy. Anh bấm Chạy tiếp để đăng các nhóm còn lại."
            n += 1
        if n:
            _ghi_json(d, brain)
    return n


async def _vong_lich() -> None:
    await asyncio.sleep(20)
    try:
        await asyncio.to_thread(_don_dot_do_dang)
    except Exception as e:  # noqa: BLE001
        print("[tisa_hoi_nhom don dot] %s: %s" % (type(e).__name__, e))
    while True:
        try:
            import tisa_tai_khoan             # máy phụ của tài khoản tisaagent.com: máy chính lo lịch, hai máy cùng đăng là trùng bài
            if not _viec["loai"] and not tisa_tai_khoan.la_may_phu():
                x = await asyncio.to_thread(_den_gio_lich)
                if x:
                    _chay_lich_mot(x[0], x[1])
        except Exception as e:  # noqa: BLE001
            print("[tisa_hoi_nhom lich] %s: %s" % (type(e).__name__, e))
        await asyncio.sleep(30)


# ---- tìm nhóm theo từ khoá
_JS_TIM_NHOM = r"""(() => { %s const out = {};
  for (const a of document.querySelectorAll('a[href*="/groups/"]')) {
    const m = (a.getAttribute('href') || '').match(/\/groups\/([^/?#]+)\/?(\?|#|$)/); if (!m || /^(joins|feed|discover|create|search|notifications)$/.test(m[1])) continue;
    const ten = (a.innerText || '').trim().split('\n')[0]; if (!ten || ten.length > 160) continue;
    let c = a; for (let k = 0; k < 7 && c.parentElement; k++) { c = c.parentElement; if (/thanh vien|members/.test(bo(c.innerText))) break; }
    // leo tiếp tới cả khung của nhóm này (nút Đã tham gia nằm cạnh phần chữ), dừng ngay trước khung có nhóm khác
    const mot = e => new Set([...e.querySelectorAll('a[href*="/groups/"]')].map(x => ((x.getAttribute('href') || '').match(/\/groups\/([^/?#]+)/) || [])[1])).size <= 1;
    for (let k = 0; k < 5 && c.parentElement && c.parentElement !== document.body && mot(c.parentElement); k++) c = c.parentElement;
    const dong = String(c.innerText || '').split('\n').map(x => x.trim()).filter(x => x && x !== ten && /thanh vien|members|bai viet|posts|cong khai|rieng tu|public|private/.test(bo(x)));
    const nut = bo(c.innerText);
    if (!out[m[1]]) out[m[1]] = {ten: ten, meta: dong.slice(0, 2).join(' · ').slice(0, 160), da_vao: /(^|\n)(da tham gia|joined)(\n|$)/.test(nut)}; }
  return out; })()""" % _JS_BO


async def _ai_tu_khoa_khac(tu_khoa: str, da_thu: list) -> list:
    """Từ khoá anh gõ ra ít nhóm (gõ sai, quá hẹp, chữ lạ): AI đề xuất 3 đến 4 từ khoá người Việt hay đặt tên nhóm Facebook."""
    if not D.get("ask"):
        return []
    he = "Bạn giúp tìm hội nhóm Facebook ở Việt Nam. Trả lời DUY NHẤT JSON."
    cau = ("Người dùng tìm nhóm Facebook bằng từ khoá \"%s\" nhưng ra rất ít nhóm. Các từ khoá đã thử: %s. "
           "Đề xuất 4 từ khoá KHÁC, ngắn (2 đến 5 chữ), đúng cách người Việt đặt tên nhóm Facebook cùng chủ đề (sửa chính tả, viết đầy đủ tên thương hiệu, "
           "dùng chữ hay gặp như 'mua bán', 'hội', 'cộng đồng', 'chợ', 'cho thuê', tên khu vực nếu có). Không lặp từ khoá đã thử. "
           'JSON: {"tu_khoa": ["...", "...", "...", "..."]}' % (tu_khoa, ", ".join(da_thu)))
    try:
        kq = await D["ask"](he, cau)
        m = re.search(r"\{.*\}", kq or "", re.S)
        ds = json.loads(m.group(0)).get("tu_khoa") if m else []
    except Exception as e:  # noqa: BLE001
        print("[tisa_hoi_nhom tu_khoa_khac] %s" % e)
        return []
    cu = {_bo_dau(x).strip() for x in da_thu}
    ra = []
    for x in ds or []:
        x = re.sub(r"\s+", " ", str(x)).strip()[:60]
        if x and _bo_dau(x) not in cu and x not in ra:
            ra.append(x)
    return ra[:4]


async def _tim_mot_tu_khoa(tu_khoa: str, so: int, gom: dict) -> str:
    """Tìm nhóm bằng một từ khoá, gom vào `gom` (mã nhóm -> thông tin, kèm từ khoá tìm ra). Trả "" hoặc chữ lỗi đăng nhập."""
    import urllib.parse
    await _lam("open", {"url": "https://www.facebook.com/search/groups/?q=" + urllib.parse.quote(tu_khoa)})
    await _cuon(0, 3.5, 5)
    tt = await _js(_JS_TRANG)
    if tt.get("dang_nhap"):
        return "Tìm nhóm: Facebook đòi đăng nhập, anh đăng nhập trong trình duyệt TISA rồi tìm lại."
    im = 0
    for _v in range(15):
        if _viec["dung"]:
            break
        moi = await _js(_JS_TIM_NHOM) or {}
        truoc = len(gom)
        for k, v in moi.items():
            gom.setdefault(k, dict(v, tu_khoa=tu_khoa))
        _viec["buoc"] = "\"%s\": đã thấy %d nhóm" % (tu_khoa, len(gom))
        if len(gom) >= so:
            break
        im = im + 1 if len(gom) == truoc else 0
        if im >= 3:
            break
        await _cuon(0.9, 1.8, 3.0)
    return ""


async def _tim_nhom(tu_khoa: str, so: int, brain="brain", danh_muc_ten: str = "") -> None:
    B = _B()
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        gom, da_thu, ai_them = {}, [tu_khoa], []
        loi = await _tim_mot_tu_khoa(tu_khoa, so, gom)
        if loi:
            _viec["kq_lay_nhom"] = loi
            return
        # Ra ít nhóm: AI đề xuất từ khoá tương tự rồi tự tìm tiếp, không bắt anh gõ đúng từng chữ.
        it = min(8, max(3, so // 3))
        if len(gom) < it and not _viec["dung"]:
            _viec["buoc"] = "Từ khoá ra ít nhóm, AI đang nghĩ từ khoá tương tự"
            for tk2 in await _ai_tu_khoa_khac(tu_khoa, da_thu):
                if _viec["dung"] or len(gom) >= so:
                    break
                da_thu.append(tk2)
                ai_them.append(tk2)
                await asyncio.sleep(random.uniform(4, 8))
                loi = await _tim_mot_tu_khoa(tk2, so, gom)
                if loi:
                    break
        with _khoa:
            d = _doc_json(brain)
            so_co = {x["link_nhom"]: x for x in _doc_nhom(brain)}
            cu = {x["link"]: x for x in d["nhom_tim"]}
            them = vao_so = 0
            dm = danh_muc_ten if danh_muc_ten in d["danh_muc"] else ""
            ds_so = None
            for k, v in list(gom.items())[:so]:
                l = "https://www.facebook.com/groups/%s/" % k
                if l in d["nhom_loai"]:
                    continue   # nhóm anh đã xoá vì không hợp: không đưa lại
                if dm:
                    # Xếp luôn vào danh mục: nhóm nào vào sổ (đã tham gia, xin vào được) là nằm sẵn đúng danh mục.
                    d["nhom_them"].setdefault(l, {})["danh_muc"] = dm
                if v.get("da_vao") and l not in so_co:
                    # Nhóm anh đã ở trong sẵn: đưa thẳng vào sổ nhóm để đăng được ngay.
                    if ds_so is None:
                        ds_so = _doc_nhom(brain)
                    tv = (re.search(r"([\d.,]+\s*[KkMmN]?)\s*(thành viên|members)", v.get("meta", "")) or [None, ""])[1]
                    ds_so.append({kk: "" for kk in COT_NHOM} | {"link_nhom": l, "ten_nhom": v["ten"], "chu_de": v.get("tu_khoa") or tu_khoa, "da_tham_gia": "co", "thanh_vien": tv,
                                                               "cap_nhat": _hom_nay(), "ghi_chu": "tìm bằng menu Hội nhóm"})
                    so_co[l] = ds_so[-1]
                    vao_so += 1
                if l in cu:
                    cu[l].update(meta=v["meta"] or cu[l].get("meta", ""), tu_khoa=v.get("tu_khoa") or tu_khoa)
                    continue
                tt2 = "da_vao" if v.get("da_vao") else ("trong_so" if l in so_co else "moi")
                d["nhom_tim"].append({"link": l, "ten": v["ten"], "meta": v["meta"], "tu_khoa": v.get("tu_khoa") or tu_khoa, "tt": tt2, "luc": time.strftime("%Y-%m-%d %H:%M")})
                them += 1
            if ds_so is not None:
                _ghi_nhom(ds_so, brain)
            _ghi_json(d, brain)
        _viec["kq_lay_nhom"] = ("Tìm \"%s\": thấy %d nhóm, %d nhóm mới vào danh sách tìm được." % (tu_khoa, len(gom), them) +
                                 (" Từ khoá anh gõ ra ít nhóm nên AI tìm thêm bằng: %s." % ", ".join("\"%s\"" % x for x in ai_them) if ai_them else "") +
                                 (" %d nhóm anh đã ở trong được đưa vào sổ nhóm." % vao_so if vao_so else "") +
                                 (" Tất cả xếp vào danh mục \"%s\"." % dm if dm else ""))
    except (_Dung, _Loi) as e:
        _viec["kq_lay_nhom"] = "Tìm nhóm chưa xong: %s" % e
    except Exception as e:  # noqa: BLE001
        _viec["kq_lay_nhom"] = "Tìm nhóm lỗi: %s: %s" % (type(e).__name__, str(e)[:160])
    finally:
        _xong_viec()


# ---- Tiến độ từng việc cho người dùng xem: danh sách các lượt (nhóm/tin/bình luận), lượt nào xong, đang làm, còn chờ, ước tính còn bao lâu
_UOC = {"xin_vao": (30, 105), "kiem_lai_xin": (8, 10), "dang": (120, 0), "nhan_tin": (45, 0), "quet": (90, 0), "quet_bl": (60, 0), "tra_loi": (45, 60)}


def _hang_bd(ten_ds: list) -> None:
    """Đặt sẵn danh sách lượt (tên, link) lúc bắt đầu việc để người dùng thấy trước cả hàng."""
    _viec["hang"] = [{"ten": t, "link": l, "tt": "cho"} for t, l in ten_ds][:200]


def _hang_toi(k: int, n: int, ten: str, link: str = "") -> None:
    """Bắt đầu lượt thứ k (0-based) trong n lượt."""
    h = _viec.get("hang") or []
    if len(h) != n:
        h = [{"ten": "Lượt %d" % (i + 1), "link": "", "tt": "cho"} for i in range(min(n, 200))]
        _viec["hang"] = h
    i = next((j for j, x in enumerate(h) if link and x.get("link") == link), k)
    for x in h:
        if x["tt"] == "dang":
            x["tt"] = "xong"
            x["giay"] = round(time.time() - x.get("bd", time.time()))
    if 0 <= i < len(h):
        h[i].update(ten=ten or h[i]["ten"], tt="dang", bd=time.time())
        if link:
            h[i]["link"] = link
        _viec["hang_i"] = i


def _hang_kq(tt: str, ghi: str = "") -> None:
    h = _viec.get("hang") or []
    i = _viec.get("hang_i", -1)
    if 0 <= i < len(h):
        h[i].update(tt=tt, ghi=str(ghi or "")[:320], giay=round(time.time() - h[i].get("bd", time.time())))


def _uoc_con(c: dict) -> int:
    """Ước tính số giây còn lại: lượt còn lại x (thời gian trung bình một lượt + nghỉ trung bình giữa hai lượt)."""
    h = _viec.get("hang") or []
    if not h:
        return 0
    moi, nghi = _UOC.get(_viec["loai"], (60, 0))
    if _viec["loai"] == "dang":
        nghi = (float(c["nghi_tu"]) + float(c["nghi_den"])) * 30
    elif _viec["loai"] == "nhan_tin":
        nghi = (float(c["nghi_nhan_tu"]) + float(c["nghi_nhan_den"])) * 30
    xong = [x["giay"] for x in h if x["tt"] not in ("cho", "dang") and x.get("giay")]
    if xong:
        moi = sum(xong) / len(xong)
    cho = sum(1 for x in h if x["tt"] == "cho")
    dang = next((x for x in h if x["tt"] == "dang"), None)
    con = cho * (moi + nghi)
    if dang:
        con += max(10, moi - (time.time() - dang.get("bd", time.time())))
    if _viec["nghi_den"]:
        con += max(0, _viec["nghi_den"] - time.time())
    return int(con)


def _xong_viec():
    if _viec.get("noi_tiep"):       # đang chạy chuỗi việc tự động (đọc bình luận -> trả lời -> nhắn khách): bước con xong chưa phải xong cả việc
        return
    for x in _viec.get("hang") or []:
        if x.get("tt") == "dang":
            x["tt"] = "dung" if _viec.get("dung") else "xong"
            x["giay"] = round(time.time() - x.get("bd", time.time()))
    if _viec.get("loai"):
        _viec["viec_cuoi"] = {"loai": _viec["loai"], "bat_dau": _viec.get("bat_dau", 0), "xong": time.time(), "hang": _viec.get("hang") or [],
                              "kq": _viec.get("kq_lay_nhom", ""), "dung": bool(_viec.get("dung")), "ly_dung": _viec.get("ly_dung", "") if _viec["loai"] == "dang" else ""}
    _viec.update(loai="", dot="", buoc="", nhom="", duyet_dot="", dung=False, nghi_den=0.0, task=None, tien_do="", hang=[], hang_i=-1, tu_lich=False)


def _bat(loai: str, coro, duyet: str = "") -> dict:
    with _khoa:
        if _viec["loai"]:
            raise ValueError("Đang có việc khác chạy. Chờ xong hoặc bấm Dừng.")
        _viec.update(loai=loai, buoc="Bắt đầu", dung=False, bat_dau=time.time(), duyet_dot=duyet, kq_lay_nhom="", tien_do="", tk="", hang=[], hang_i=-1)
    _viec["task"] = asyncio.get_running_loop().create_task(_boc_viec(coro))
    return {"ok": True}


def bat_tim_nhom(tu_khoa: str, so: int = 30, danh_muc_ten: str = "") -> dict:
    tu_khoa = str(tu_khoa or "").strip()[:80]
    if len(tu_khoa) < 2:
        raise ValueError("Nhập từ khoá tìm nhóm.")
    return _bat("tim_nhom", _tim_nhom(tu_khoa, max(5, min(60, int(so or 30))), "brain", str(danh_muc_ten or "")))


def sua_nhom_tim(link: str, tt: str, brain="brain") -> dict:
    with _khoa:
        d = _doc_json(brain)
        for x in d["nhom_tim"]:
            if x["link"] == link:
                x["tt"] = tt if tt in ("moi", "bo") else x["tt"]
        _ghi_json(d, brain)
    return {"ok": True}


# ---- xin vào nhóm
_JS_NUT_THAM_GIA = r"""[...document.querySelectorAll('[role=button],[aria-label]')].find(e => /^(tham gia nhom|join group)$/.test(bo(e.getAttribute('aria-label') || e.innerText).trim()))"""


# (V4.68) Chỉ xét hộp thoại ĐANG HIỆN của việc tham gia. Trước đây mọi [role=dialog] có ô gõ chữ / ô chọn đều bị coi là "câu hỏi tham gia"
# (ô chat Messenger, hộp "Tham gia với tư cách" cá nhân hay Trang, hộp nội quy...), nên nhóm không hỏi gì vẫn báo "anh tự trả lời".
_JS_DLG = r"""const hienE = e => { if (!e || e.closest('[aria-hidden=true]')) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 40 && r.height > 40 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const laChat = d => /nhan tin|tin nhan|messenger|chat|message|tro chuyen/.test(bo(d.getAttribute('aria-label') || '')) || !!d.querySelector('a[href*="/messages/"], [aria-label*="Messenger"]');
  const dlgs = () => [...document.querySelectorAll('[role=dialog]')].filter(d => hienE(d) && !laChat(d));
  const nutTrong = (d, re) => [...d.querySelectorAll('[role=button], button, [aria-label]')].reverse().find(e => re.test(bo(e.getAttribute('aria-label') || e.innerText).trim().replace(/\s+/g, ' ')) && e.getAttribute('aria-disabled') !== 'true' && hienE2(e));
  const hienE2 = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const oHoi = d => [...d.querySelectorAll('textarea, input[type=text], [role=textbox][contenteditable=true], input[type=radio], [role=radio], input[type=checkbox], [role=checkbox]')].filter(e => hienE2(e) || e.type === 'radio' || e.type === 'checkbox');"""

# Hộp thoại đang mở sau khi bấm Tham gia: loại gì.
#   tu_cach: Facebook hỏi tham gia bằng trang cá nhân hay bằng Trang anh quản lý  -> chọn trang cá nhân
#   quy_tac: hộp nội quy chỉ có nút Đồng ý                                        -> bấm Đồng ý
#   hoi:     câu hỏi tham gia thật (có ô trả lời + nút Gửi hoặc chữ "câu hỏi")
_JS_LOAI_HOP = r"""(() => { %s %s
  for (const d of dlgs().reverse()) {
    const t = bo(d.innerText || '').replace(/\s+/g, ' ');
    const o = oHoi(d);
    if (/tham gia (nhom )?(voi|bang) tu cach|join (this group |group )?as|chon (cach|tu cach) tham gia|tham gia voi ten/.test(t) && d.querySelector('input[type=radio], [role=radio]'))
      return {loai: 'tu_cach', chu: t.slice(0, 300)};
    if (o.length && (/cau hoi|tra loi|answer|question|quy tac|rules|noi quy/.test(t) || nutTrong(d, /^(gui|submit|gui cau tra loi|submit answers|gui yeu cau)$/)))
      return {loai: 'hoi', chu: t.slice(0, 300), so_o: o.length};
    if (!o.filter(e => !/checkbox/.test(e.type || e.getAttribute('role') || '')).length && nutTrong(d, /^(toi dong y|dong y|i agree|agree|dong y va tiep tuc|tiep tuc|continue)$/)
        && /quy tac|noi quy|rules|nhom|group/.test(t))
      return {loai: 'quy_tac', chu: t.slice(0, 300)};
  }
  return null; })()"""

_JS_NUT_TU_CACH = r"""(() => { %s %s
  const d = dlgs().reverse().find(d => /tham gia (nhom )?(voi|bang) tu cach|join (this group |group )?as|chon (cach|tu cach) tham gia|tham gia voi ten/.test(bo(d.innerText || '').replace(/\s+/g, ' ')));
  if (!d) return null;
  if (window.__tisaBuoc === 'chon') { const r = [...d.querySelectorAll('input[type=radio], [role=radio]')]; return r[0] || null; }
  return nutTrong(d, /^(tham gia nhom|tham gia|join group|join|tiep|tiep tuc|next|continue|gui|submit|xong|done)$/) || null; })()"""

_JS_NUT_DONG_Y = r"""(() => { %s %s
  for (const d of dlgs().reverse()) { const n = nutTrong(d, /^(toi dong y|dong y|i agree|agree|dong y va tiep tuc|tiep tuc|continue)$/); if (n) return n; }
  return null; })()"""

# (V4.68) Tình trạng thành viên của ANH ở nhóm đang mở, đọc theo nút ở đầu trang nhóm (không đoán theo ô "Bạn viết gì đi").
_JS_TT_NHOM = r"""(() => { %s
  const nut = [...document.querySelectorAll('[role=main] [role=button], [role=main] [aria-label], [role=button], [aria-label]')];
  const chuNut = e => bo(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ');
  const hien = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const co = re => nut.some(e => hien(e) && re.test(chuNut(e)));
  const t = bo(document.body ? document.body.innerText : '').slice(0, 30000);
  return {
    cho: co(/^(huy yeu cau|cancel request|da gui yeu cau|request sent|dang cho( phe)?( duyet)?|pending|da yeu cau|requested)$/)
         || /yeu cau tham gia cua ban dang (cho|duoc)|your request to join (is pending|has been sent)|da gui yeu cau tham gia|cho quan tri vien (phe )?duyet yeu cau/.test(t),
    vao: co(/^(da tham gia|joined|thanh vien|ban la thanh vien)$/),
    tham_gia: co(/^(tham gia nhom|join group)$/),
    composer: [...document.querySelectorAll('[role=button]')].some(e => /ban viet gi di|viet gi do|write something|ban dang nghi gi/.test(bo(e.innerText))),
    url: location.href }; })()"""

_JS_HOP_HOI = r"""(() => { %s %s
  const dlg = dlgs().reverse().find(d => oHoi(d).length);
  if (!dlg) return null;
  const hien = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return (r.width > 2 && r.height > 2 && s.visibility !== 'hidden') || e.type === 'radio' || e.type === 'checkbox'; };
  const nhan = e => { const a = (e.getAttribute('aria-label') || e.getAttribute('placeholder') || '').trim(); if (a && !/^(viet cau tra loi|write an answer|nhap cau tra loi)/.test(bo(a))) return a;
    let n = e; for (let k = 0; k < 7 && n; k++) { n = n.parentElement; if (!n || n === dlg) break; const t = (n.innerText || '').trim(); if (t.length > 3) return t.slice(0, 300); } return a; };
  const nhanChon = e => { const id = e.id && dlg.querySelector('label[for="' + e.id + '"]'); if (id) return id.innerText.trim();
    const l = e.closest('label'); if (l) return l.innerText.trim(); return (e.getAttribute('aria-label') || (e.parentElement && e.parentElement.innerText) || '').trim(); };
  window.__tisaHoi = []; const ds = []; const nhomChon = new Map();
  for (const e of dlg.querySelectorAll('textarea, input[type=text], [role=textbox][contenteditable=true]')) { if (!hien(e)) continue;
    window.__tisaHoi.push(e); ds.push({i: window.__tisaHoi.length - 1, loai: 'chu', hoi: nhan(e)}); }
  for (const e of dlg.querySelectorAll('input[type=radio], [role=radio]')) {
    const g = e.name || (e.closest('[role=radiogroup]') || (e.parentElement && e.parentElement.parentElement && e.parentElement.parentElement.parentElement) || e);
    if (!nhomChon.has(g)) { window.__tisaHoi.push([]); const q = {i: window.__tisaHoi.length - 1, loai: 'chon', hoi: nhan(e.closest('[role=radiogroup]') || e), lua_chon: []}; nhomChon.set(g, q); ds.push(q); }
    const q = nhomChon.get(g); window.__tisaHoi[q.i].push(e); q.lua_chon.push(nhanChon(e).slice(0, 120)); }
  for (const e of dlg.querySelectorAll('input[type=checkbox], [role=checkbox]')) {
    window.__tisaHoi.push(e); ds.push({i: window.__tisaHoi.length - 1, loai: 'tick', hoi: nhanChon(e).slice(0, 300) || nhan(e), da: !!(e.checked || e.getAttribute('aria-checked') === 'true')}); }
  return {ds: ds, chu: (dlg.innerText || '').slice(0, 3500)}; })()"""

_JS_NUT_GUI_HOI = r"""(() => { %s %s
  const dlg = dlgs().reverse().find(d => oHoi(d).length); if (!dlg) return null;
  return [...dlg.querySelectorAll('[role=button], button')].reverse().find(e => /^(gui|submit|gui cau tra loi|submit answers|tham gia nhom|join group|xong|done)$/.test(bo(e.getAttribute('aria-label') || e.innerText).trim())
    && e.getAttribute('aria-disabled') !== 'true') || null; })()"""


async def _ai_tra_loi_nhom(hop: dict, ten_nhom: str, brain="brain") -> list:
    """AI soạn câu trả lời cho câu hỏi tham gia nhóm từ THÔNG TIN anh ghi ở Cài đặt (và bài trong kho để biết anh làm nghề gì). Không bịa số điện thoại, email, tên.
    Trả [{"i", "chu"|"chon"|"tick"}]."""
    d = _doc_json(brain)
    tt = d["cai_dat"].get("thong_tin_tra_loi") or ""
    nen = (d["bai"][-1]["noi_dung"] if d["bai"] else "")[:800]
    ds = hop.get("ds") or []
    if D.get("ask"):
        he = ("Bạn điền câu hỏi tham gia hội nhóm Facebook thay cho chủ tài khoản (người Việt). Trả lời ngắn, tự nhiên, lịch sự, đúng ý câu hỏi. "
              "CHỈ dùng thông tin trong mục THÔNG TIN CHỦ và NGHỀ CỦA CHỦ. Không bịa số điện thoại, email, tên thật, địa chỉ, con số. Câu hỏi đòi số điện thoại/email/link mà THÔNG TIN CHỦ không có thì trả lời "
              "\"Mình xin phép gửi qua tin nhắn khi admin cần\". Ô đồng ý nội quy, cam kết không spam thì tick. Câu chọn một đáp án thì chọn đáp án đúng nhất với chủ, không có đáp án hợp thì chọn đáp án trung tính nhất.")
        cau = ("NHÓM: %s\nTHÔNG TIN CHỦ: %s\nNGHỀ CỦA CHỦ (theo bài đang đăng): %s\n\nTOÀN BỘ CHỮ TRONG HỘP CÂU HỎI:\n%s\n\nCÁC Ô CẦN ĐIỀN:\n%s\n\n"
               "Trả lời DUY NHẤT JSON: {\"tra_loi\": [{\"i\": 0, \"chu\": \"câu trả lời\"}, {\"i\": 1, \"chon\": 0}, {\"i\": 2, \"tick\": true}]} (chon là số thứ tự đáp án, tính từ 0)."
               % (ten_nhom, tt or "(chưa ghi)", nen or "(chưa có)", str(hop.get("chu") or "")[:3000],
                  json.dumps(ds, ensure_ascii=False)[:3000]))
        try:
            kq = await D["ask"](he, cau)
            m = re.search(r"\{.*\}", kq or "", re.S)
            r = [x for x in (json.loads(m.group(0)).get("tra_loi") or []) if isinstance(x, dict)] if m else []
            if r:
                return r
        except Exception as e:  # noqa: BLE001
            print("[tisa_hoi_nhom ai_tra_loi] %s" % e)
    # Không có AI: điền câu chung chung đúng sự thật, tick đồng ý nội quy, câu chọn thì chỉ chọn đáp án đồng ý/có.
    chung = (tt[:300] if tt else "Mình tham gia để học hỏi, trao đổi kinh nghiệm và cập nhật thông tin. Mình cam kết tuân thủ nội quy nhóm.")
    ra = []
    for q in ds:
        if q["loai"] == "chu":
            ra.append({"i": q["i"], "chu": chung})
        elif q["loai"] == "tick":
            ra.append({"i": q["i"], "tick": True})
        else:
            j = next((k for k, t in enumerate(q.get("lua_chon") or []) if re.search(r"dong y|co\b|yes|agree|chap nhan", _bo_dau(t))), None)
            if j is not None:
                ra.append({"i": q["i"], "chon": j})
    return ra


async def _tra_loi_hop_hoi(ten_nhom: str, brain="brain") -> tuple:
    """Hộp câu hỏi tham gia đang mở: đọc câu hỏi, AI soạn trả lời, điền từng ô như người thật, bấm Gửi. Trả (tt, ghi_chú)."""
    hop = await _js(_JS_HOP_HOI % (_JS_BO, _JS_DLG))
    if not hop or not hop.get("ds"):
        return "can_tra_loi", "Thấy hộp câu hỏi nhưng không đọc được ô trả lời."
    _viec["buoc"] = "AI soạn câu trả lời câu hỏi tham gia"
    tl = await _ai_tra_loi_nhom(hop, ten_nhom, brain)
    theo = {q["i"]: q for q in hop["ds"]}
    da_dien = 0
    for r in tl:
        try:
            q = theo.get(int(r.get("i", -1)))
        except (TypeError, ValueError):
            continue
        if not q:
            continue
        if q["loai"] == "chu" and str(r.get("chu") or "").strip():
            _viec["buoc"] = "Điền câu trả lời %d/%d" % (da_dien + 1, len(hop["ds"]))
            if await _danh_dau("window.__tisaHoi[%d]" % q["i"]):
                await _lam("click", {"id": 1})
                await asyncio.sleep(random.uniform(0.6, 1.2))
                await _danh_dau("window.__tisaHoi[%d]" % q["i"])
                await _lam("type", {"id": 1, "text": str(r["chu"]).strip()[:500]})
                da_dien += 1
        elif q["loai"] == "tick" and r.get("tick") and not q.get("da"):
            if await _danh_dau("window.__tisaHoi[%d]" % q["i"]):
                await _lam("click", {"id": 1})
                da_dien += 1
        elif q["loai"] == "chon":
            try:
                j = int(r.get("chon"))
            except (TypeError, ValueError):
                continue
            if 0 <= j < len(q.get("lua_chon") or []) and await _danh_dau("window.__tisaHoi[%d][%d]" % (q["i"], j)):
                await _lam("click", {"id": 1})
                da_dien += 1
        await asyncio.sleep(random.uniform(1.0, 2.2))
    if not da_dien:
        return "can_tra_loi", "AI chưa điền được câu trả lời nào."
    _viec["buoc"] = "Gửi câu trả lời"
    await asyncio.sleep(random.uniform(1.5, 3))
    if not await _danh_dau(_JS_NUT_GUI_HOI % (_JS_BO, _JS_DLG)):
        return "can_tra_loi", "Đã điền %d ô nhưng không thấy nút Gửi." % da_dien
    await _lam("click", {"id": 1})
    await asyncio.sleep(random.uniform(3, 5))
    con = await _js("(() => { %s %s return dlgs().some(d => /bat buoc|required|vui long tra loi|please answer/.test(bo(d.innerText)) && oHoi(d).length); })()" % (_JS_BO, _JS_DLG))
    if con:
        await _lam("press", {"key": "Escape"})
        return "can_tra_loi", "Đã điền nhưng nhóm còn câu bắt buộc chưa nhận, anh xem lại nhóm này."
    return "da_xin", "AI đã tự trả lời %d câu hỏi tham gia và gửi yêu cầu." % da_dien


async def _doc_tt_nhom() -> dict:
    return await _js(_JS_TT_NHOM % _JS_BO) or {}


def _tt_tu_trang(t: dict) -> str:
    """vao / cho / chua (còn nút Tham gia nhóm) / "" (chưa rõ)."""
    if t.get("cho"):
        return "cho"
    if t.get("vao"):
        return "vao"
    if t.get("tham_gia"):
        return "chua"
    return ""


async def _bam(bieu: str) -> bool:
    if not await _danh_dau(bieu):
        return False
    await _lam("click", {"id": 1})
    return True


async def _xin_mot_nhom(l: str, ten: str, d: dict, brain="brain") -> tuple:
    """(V4.68) Xin vào MỘT nhóm. Kết quả lấy theo nút Facebook hiện ở đầu trang nhóm SAU KHI TẢI LẠI trang ("Hủy yêu cầu" = đã gửi, chờ duyệt;
    "Đã tham gia" = đã vào; còn "Tham gia nhóm" = Facebook chưa nhận), không đoán theo ô viết bài như trước (báo "đã vào" mà thật ra đang chờ duyệt)."""
    await _lam("open", {"url": l})
    await asyncio.sleep(random.uniform(3, 5))
    t = await _js(_JS_TRANG)
    if t.get("dang_nhap") or t.get("chan") or t.get("captcha"):
        return ("bi_chan", "Facebook báo chặn hoặc hạn chế.") if t.get("chan") else ("can_anh", "Facebook đòi đăng nhập hoặc xác minh.")
    if t.get("khong_xem"):
        return "loi", "Facebook báo nhóm này không xem được (nhóm đã ẩn, bị xoá, hoặc anh bị chặn khỏi nhóm)."
    tt0 = _tt_tu_trang(await _doc_tt_nhom())
    if tt0 == "cho":
        return "da_xin", "Đã gửi yêu cầu từ trước, đang chờ quản trị viên duyệt."
    if tt0 == "vao":
        return "da_vao", "Anh đã ở trong nhóm."
    if tt0 != "chua" or not await _danh_dau(_JS_NUT_THAM_GIA):
        return "loi", "Không thấy nút Tham gia nhóm (trang nhóm chưa tải xong hoặc Facebook đổi giao diện)."
    _viec["buoc"] = "Bấm Tham gia nhóm"
    await _lam("click", {"id": 1})
    da_tl, ghi_hoi = 0, ""
    # Sau khi bấm: Facebook có thể mở lần lượt vài hộp (tham gia bằng tên nào, nội quy, câu hỏi). Xử lý từng hộp, tối đa 4 lần.
    for _ in range(4):
        hop = None
        for _ in range(6):                     # chờ hộp hiện (tối đa ~9 giây), không có hộp thì thôi
            await asyncio.sleep(1.5)
            hop = await _js(_JS_LOAI_HOP % (_JS_BO, _JS_DLG))
            if hop:
                break
            if _tt_tu_trang(await _doc_tt_nhom()) in ("cho", "vao"):
                break
        if not hop:
            break
        _dau_vet("hop tham gia: %s" % hop.get("loai"))
        if hop["loai"] == "tu_cach":
            _viec["buoc"] = "Chọn tham gia bằng trang cá nhân"
            await _js("window.__tisaBuoc = 'chon'")
            await _bam(_JS_NUT_TU_CACH % (_JS_BO, _JS_DLG))
            await asyncio.sleep(random.uniform(0.8, 1.5))
            await _js("window.__tisaBuoc = ''")
            if not await _bam(_JS_NUT_TU_CACH % (_JS_BO, _JS_DLG)):
                await _lam("press", {"key": "Escape"})
                return "can_tra_loi", "Facebook hỏi tham gia bằng trang cá nhân hay bằng Trang, TISA không bấm được. Anh mở nhóm chọn trang cá nhân rồi bấm Tham gia."
        elif hop["loai"] == "quy_tac":
            _viec["buoc"] = "Đồng ý nội quy nhóm"
            await asyncio.sleep(random.uniform(1, 2))
            await _bam(_JS_NUT_DONG_Y % (_JS_BO, _JS_DLG))
        else:
            if d["cai_dat"].get("tu_tra_loi", "co") == "khong":
                await _lam("press", {"key": "Escape"})
                return "can_tra_loi", "Nhóm hỏi câu hỏi tham gia (đang tắt tự trả lời ở Cài đặt): anh mở nhóm trả lời rồi gửi."
            tt_h, ghi_hoi = await _tra_loi_hop_hoi(ten, brain)
            if tt_h != "da_xin":
                return tt_h, ghi_hoi
            da_tl += 1
    # Tải lại trang nhóm, đọc nút ở đầu trang để biết chắc.
    _viec["buoc"] = "Kiểm tra lại tình trạng trong nhóm"
    await asyncio.sleep(random.uniform(2, 3))
    await _lam("open", {"url": l})
    await asyncio.sleep(random.uniform(3, 4.5))
    t = await _js(_JS_TRANG)
    if t.get("chan"):
        return "bi_chan", "Facebook báo chặn hoặc hạn chế khi xin vào nhóm."
    tt1 = _tt_tu_trang(await _doc_tt_nhom())
    if tt1 == "cho":
        return "da_xin", (ghi_hoi + " " if ghi_hoi else "") + "Facebook hiện \"Hủy yêu cầu\": đã gửi, chờ quản trị viên duyệt."
    if tt1 == "vao":
        return "da_vao", (ghi_hoi + " " if ghi_hoi else "") + "Facebook hiện \"Đã tham gia\"."
    if tt1 == "chua":
        return "loi", "Đã bấm Tham gia nhưng Facebook chưa nhận: trang nhóm vẫn còn nút Tham gia nhóm. Anh mở nhóm xem có hộp nào cần bấm không."
    return "da_xin", (ghi_hoi + " " if ghi_hoi else "") + "Không còn nút Tham gia nhóm nhưng chưa đọc được chữ xác nhận, anh bấm Kiểm tra lại sau."


async def _xin_vao(links: list, brain="brain") -> None:
    B = _B()
    d0 = _doc_json(brain)
    _hang_bd([(next((y.get("ten") for y in d0["nhom_tim"] if y["link"] == l), l), l) for l in links])
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        for k, l in enumerate(links):
            if _viec["dung"]:
                break
            d = _doc_json(brain)
            if _dem_hom_nay(d, "xin") >= int(d["cai_dat"]["toi_da_xin_ngay"]):
                _viec["kq_lay_nhom"] = "Đủ %d nhóm xin vào hôm nay, dừng." % d["cai_dat"]["toi_da_xin_ngay"]
                break
            x = next((y for y in d["nhom_tim"] if y["link"] == l), {"ten": l})
            _viec["nhom"] = x.get("ten", l)
            _viec["tien_do"] = "%d/%d" % (k + 1, len(links))
            _hang_toi(k, len(links), x.get("ten", l), l)
            tt, ghi = "loi", ""
            try:
                tt, ghi = await _xin_mot_nhom(l, x.get("ten", l), d, brain)
            except _Dung:
                break
            except Exception as e:  # noqa: BLE001
                tt, ghi = "loi", str(e)[:200]
            _hang_kq(tt, ghi)
            with _khoa:
                d = _doc_json(brain)
                for y in d["nhom_tim"]:
                    if y["link"] == l:
                        y["tt"], y["ghi_chu"] = tt, ghi
                if tt == "da_vao":
                    _bo_dau_chua_vao(d, [l])
                _ghi_json(d, brain)
                if tt in ("da_xin", "da_vao", "can_tra_loi"):
                    ds = _doc_nhom(brain)
                    r = next((y for y in ds if y["link_nhom"] == l), None)
                    if r is None:
                        r = {kk: "" for kk in COT_NHOM} | {"link_nhom": l, "ten_nhom": x.get("ten", ""), "chu_de": x.get("tu_khoa", ""), "ghi_chu": "tìm bằng menu Hội nhóm"}
                        ds.append(r)
                    r["da_tham_gia"] = "co" if tt == "da_vao" else "da_xin"
                    r["thanh_vien"] = r.get("thanh_vien") or (re.search(r"([\d.,]+\s*[KkMmN]?)\s*(thành viên|members)", x.get("meta", "")) or [None, ""])[1]
                    r["cap_nhat"] = _hom_nay()
                    _ghi_nhom(ds, brain)
            _ghi_nk_khac("xin", l, x.get("ten", l), tt, ghi, "", brain)
            if tt == "bi_chan":
                with _khoa:
                    d = _doc_json(brain)
                    d["khoa_den"] = time.time() + 24 * 3600
                    _ghi_json(d, brain)
                break
            if tt == "can_anh":
                break
            if k < len(links) - 1:
                _viec["buoc"] = "Nghỉ trước nhóm kế tiếp"
                _viec["nghi_den"] = time.time() + random.uniform(60, 150)
                while time.time() < _viec["nghi_den"] and not _viec["dung"]:
                    await asyncio.sleep(1)
                _viec["nghi_den"] = 0.0
        if not _viec.get("kq_lay_nhom"):
            _viec["kq_lay_nhom"] = "Xin vào nhóm xong lượt này. Xem kết quả ở thẻ Tìm nhóm."
    finally:
        _xong_viec()


_TT_KIEM_LAI = ("da_xin", "da_vao", "can_tra_loi", "loi")


async def _kiem_lai_xin(links: list, brain="brain") -> None:
    """(V4.68) Mở lại từng nhóm đã xin (chỉ đọc, không bấm gì), đọc nút ở đầu trang nhóm rồi sửa tình trạng cho đúng: đang chờ duyệt, đã vào,
    hay chưa vào (Facebook không nhận / quản trị viên từ chối: trả về "Mới tìm thấy" để chọn xin lại). Sổ nhóm cập nhật theo."""
    d0 = _doc_json(brain)
    _hang_bd([(next((y.get("ten") for y in d0["nhom_tim"] if y["link"] == l), l), l) for l in links])
    dem = {"da_vao": 0, "da_xin": 0, "moi": 0, "khac": 0}
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        for k, l in enumerate(links):
            if _viec["dung"]:
                break
            x = next((y for y in _doc_json(brain)["nhom_tim"] if y["link"] == l), {"ten": l})
            _viec["nhom"] = x.get("ten", l)
            _viec["tien_do"] = "%d/%d" % (k + 1, len(links))
            _viec["buoc"] = "Mở nhóm, đọc tình trạng"
            _hang_toi(k, len(links), x.get("ten", l), l)
            try:
                await _lam("open", {"url": l})
                await asyncio.sleep(random.uniform(3, 5))
                t = await _js(_JS_TRANG)
                if t.get("dang_nhap") or t.get("chan") or t.get("captcha"):
                    _hang_kq("can_anh", "Facebook đòi đăng nhập, xác minh hoặc báo hạn chế: dừng kiểm tra.")
                    _viec["kq_lay_nhom"] = "Dừng: Facebook đòi đăng nhập, xác minh hoặc báo hạn chế."
                    break
                tt = _tt_tu_trang(await _doc_tt_nhom())
            except _Dung:
                break
            except Exception as e:  # noqa: BLE001
                _hang_kq("loi", str(e)[:200])
                dem["khac"] += 1
                continue
            moi, ghi, so = {"cho": ("da_xin", "Kiểm tra lại %s: Facebook hiện \"Hủy yêu cầu\", đang chờ quản trị viên duyệt." % _hom_nay(), "da_xin"),
                            "vao": ("da_vao", "Kiểm tra lại %s: đã ở trong nhóm." % _hom_nay(), "co"),
                            "chua": ("moi", "Kiểm tra lại %s: chưa vào và không có yêu cầu nào đang chờ (Facebook chưa nhận hoặc quản trị viên đã từ chối). Chọn để xin lại." % _hom_nay(), "khong")
                            }.get(tt, (None, "Kiểm tra lại %s: chưa đọc được tình trạng." % _hom_nay(), None))
            dem[moi if moi else "khac"] += 1
            _hang_kq(moi or "loi", ghi)
            with _khoa:
                d = _doc_json(brain)
                for y in d["nhom_tim"]:
                    if y["link"] == l:
                        if moi:
                            y["tt"] = moi
                        y["ghi_chu"] = ghi
                if moi == "da_vao":
                    _bo_dau_chua_vao(d, [l])
                _ghi_json(d, brain)
                if so:
                    ds = _doc_nhom(brain)
                    r = next((y for y in ds if y["link_nhom"] == l), None)
                    if r is not None and r.get("da_tham_gia") != so:
                        r["da_tham_gia"] = so
                        r["cap_nhat"] = _hom_nay()
                        _ghi_nhom(ds, brain)
            if k < len(links) - 1:
                _viec["buoc"] = "Nghỉ trước nhóm kế tiếp"
                _viec["nghi_den"] = time.time() + random.uniform(6, 14)
                while time.time() < _viec["nghi_den"] and not _viec["dung"]:
                    await asyncio.sleep(1)
                _viec["nghi_den"] = 0.0
        if not _viec.get("kq_lay_nhom"):
            _viec["kq_lay_nhom"] = "Kiểm tra lại xong: %d nhóm đã vào, %d nhóm đang chờ duyệt, %d nhóm chưa vào (đã trả về Mới tìm thấy để xin lại)%s." % (
                dem["da_vao"], dem["da_xin"], dem["moi"], ", %d nhóm chưa đọc được" % dem["khac"] if dem["khac"] else "")
    finally:
        _xong_viec()


def bat_kiem_lai_xin(links: list, brain="brain") -> dict:
    d = _doc_json(brain)
    co = {x["link"] for x in d["nhom_tim"] if x.get("tt") in _TT_KIEM_LAI}
    links = [l for l in dict.fromkeys(_chuan_link(x) for x in links or []) if l and l in co][:40]
    if not links:
        raise ValueError("Không có nhóm đã xin nào để kiểm tra lại.")
    return _bat("kiem_lai_xin", _kiem_lai_xin(links, brain))


def bat_xin_vao(links: list, brain="brain", danh_muc_ten: str = "") -> dict:
    with _khoa:       # nhóm trong sổ mà lúc đăng báo chưa tham gia (nút "Xin vào nhóm" ở Nhật ký): đưa vào danh sách xin
        d, so = _doc_json(brain), {x["link_nhom"]: x for x in _doc_nhom(brain)}
        co = {x["link"] for x in d["nhom_tim"]}
        links = list(dict.fromkeys(_chuan_link(x) for x in links or []))
        moi = [l for l in links if l and l not in co and l in so and ((d["nhom_them"].get(l) or {}).get("tt_cuoi") == "chua_tham_gia" or so[l].get("da_tham_gia") in ("khong", "khong_thay"))]
        for l in moi:
            d["nhom_tim"].append({"link": l, "ten": so[l].get("ten_nhom") or l, "meta": so[l].get("thanh_vien", ""), "tu_khoa": so[l].get("chu_de", ""), "tt": "moi", "luc": time.strftime("%Y-%m-%d %H:%M")})
            co.add(l)
        if moi:
            _ghi_json(d, brain)
    links = [l for l in links if l and l in co]
    if not links:
        raise ValueError("Chọn nhóm cần xin vào.")
    ten = re.sub(r"\s+", " ", str(danh_muc_ten or "")).strip()[:60]
    if ten:
        # xếp các nhóm sắp xin vào đúng danh mục công việc (chưa có thì tạo mới), để vào được là nằm sẵn đúng chỗ khi chọn nhóm đăng
        with _khoa:
            d = _doc_json(brain)
            cu = next((x for x in d["danh_muc"] if _bo_dau(x) == _bo_dau(ten)), None)
            if cu is None:
                if len(d["danh_muc"]) >= 50:
                    raise ValueError("Tối đa 50 danh mục.")
                d["danh_muc"].append(ten)
                _dau_xoa(d, "dm:" + ten, song=True)
                cu = ten
            for l in links:
                d["nhom_them"].setdefault(l, {})["danh_muc"] = cu
            _ghi_json(d, brain)
    con = int(d["cai_dat"]["toi_da_xin_ngay"]) - _dem_hom_nay(d, "xin")
    if con <= 0:
        raise ValueError("Hôm nay đã xin vào đủ %d nhóm (giới hạn ở Cài đặt)." % d["cai_dat"]["toi_da_xin_ngay"])
    if len(links) > con:
        raise ValueError("Hôm nay chỉ còn xin được %d nhóm, đang chọn %d." % (con, len(links)))
    if time.time() < float(d.get("khoa_den") or 0):
        raise ValueError("Đang khoá vì Facebook vừa báo chặn.")
    return _bat("xin_vao", _xin_vao(links, brain), duyet="xin-vao")


# ================================================================ Đợt 3: khách tiềm năng, nhắn tin có duyệt
_JS_BAI = r"""(() => { %s const out = [];
  const arts = [...document.querySelectorAll('[role=article]')].filter(a => !a.parentElement.closest('[role=article]'));
  for (const a of arts) {
    const tac = a.querySelector('h2 a[href], h3 a[href], h4 a[href], strong a[href]'); if (!tac) continue;
    const href = tac.getAttribute('href') || ''; const uid = (href.match(/\/user\/(\d+)/) || [])[1];
    let ho_so = uid ? 'https://www.facebook.com/profile.php?id=' + uid : (href.match(/^https:\/\/www\.facebook\.com\/(?!groups)([^/?#]+)/) || [])[0] || '';
    const bl = a.querySelector('a[href*="/posts/"], a[href*="/permalink/"]');
    const msg = a.querySelector('[data-ad-rendering-role="story_message"], [data-ad-preview="message"], [data-ad-comet-preview="message"]');
    const chu = (msg ? msg.innerText : a.innerText).trim().replace(/\n{3,}/g, '\n\n').slice(0, 900);
    const lb = bl ? bl.href.split('?')[0] : '';
    out.push({ten: tac.innerText.trim().slice(0, 80), ho_so: ho_so, link_bai: lb, chu: chu, nguon: 'bai'});
    // Bình luận đang hiện dưới bài (người hỏi giá, hỏi còn không, nói đang cần): cũng là khách tiềm năng.
    for (const c of a.querySelectorAll('[role=article]')) {
      const ct = c.querySelector('a[href*="facebook.com/"][role=link] span, a[href^="/"][role=link] span'); const ca = ct && ct.closest('a');
      const cchu = [...c.querySelectorAll('div[dir=auto]')].map(e => e.innerText.trim()).filter(Boolean).join(' ').slice(0, 500);
      if (!ca || !cchu) continue;
      const ch = ca.getAttribute('href') || ''; const cid = (ch.match(/\/user\/(\d+)/) || ch.match(/[?&]id=(\d+)/) || [])[1];
      const chs = cid ? 'https://www.facebook.com/profile.php?id=' + cid : ((new URL(ch, location.origin)).href.match(/^https:\/\/www\.facebook\.com\/(?!groups)([^/?#]+)/) || [])[0] || '';
      out.push({ten: ct.innerText.trim().slice(0, 80), ho_so: chs, link_bai: lb, chu: cchu, nguon: 'binh_luan', duoi_bai: chu.slice(0, 160)}); } }
  return out; })()""" % _JS_BO


async def _ai_cham(ds: list, muc_tieu: str, nen: str) -> list:
    if not D.get("ask") or not ds:
        return []
    he = ("Bạn lọc khách tiềm năng từ bài đăng hội nhóm Facebook cho một chủ doanh nghiệp Việt Nam. Chỉ dựa trên nội dung bài, không đoán thông tin cá nhân. "
          "Tin nhắn mời phải lịch sự, ngắn (2 đến 3 câu), nhắc đúng điều họ đăng, không hứa điều chủ chưa nói, không dùng dấu gạch ngang dài, không chèn link.")
    cau = ("CHỦ CẦN: " + (muc_tieu or "tìm khách có nhu cầu với sản phẩm dưới đây") + "\nSẢN PHẨM/DỊCH VỤ CỦA CHỦ: " + (nen or "(chưa có)")[:1500] +
           "\n\nCÁC BÀI VÀ BÌNH LUẬN (i | người viết | nội dung):\n" + "\n".join("%d | %s | %s" % (i, x["ten"], (("[BÌNH LUẬN dưới bài: " + x.get("duoi_bai", "")[:120].replace("\n", " ") + "] ") if x.get("nguon") == "binh_luan" else "") + x["chu"][:500].replace("\n", " ")) for i, x in enumerate(ds)) +
           "\n\nHiểu theo Ý, không cần đúng chữ: người viết 'kiếm', 'có ai biết chỗ nào', 'xin giá', 'ib', 'còn không ạ', 'quan tâm' đều có thể là khách. "
           "BÌNH LUẬN hỏi giá, hỏi còn không, xin thông tin dưới bài bán/cho thuê của người khác là khách đang có nhu cầu đúng ngành chủ.\n"
           "Với mỗi bài hoặc bình luận, phân loại: khach (người đang cần mua, thuê, tìm dịch vụ đúng thứ chủ có), moi_gioi (môi giới, người bán cùng ngành, có thể hợp tác giới thiệu khách), "
           "khac (không liên quan). Chấm diem 0 đến 100 mức đáng nhắn. Trả lời DUY NHẤT JSON: "
           '{"kq": [{"i": 0, "loai": "khach", "diem": 80, "ly_do": "1 câu", "tin_nhan": "tin nhắn mời"}]} chỉ gồm bài loai khach hoặc moi_gioi.')
    kq = await D["ask"](he, cau)
    m = re.search(r"\{.*\}", kq or "", re.S)
    try:
        return [x for x in (json.loads(m.group(0)).get("kq") or []) if isinstance(x, dict)] if m else []
    except ValueError:
        return []


async def _ai_soan_tin(ids: list, muc_tieu: str = "", brain="brain") -> int:
    """AI soạn tin nhắn mời cho các khách (theo id) đang chưa có tin. Người đăng nhiều/môi giới: tin mời hợp tác; khách: tin mời đúng nhu cầu họ đăng."""
    if not D.get("ask"):
        raise ValueError("Máy này chưa có AI để soạn tin, anh tự viết tin rồi bấm Duyệt và gửi.")
    d = _doc_json(brain)
    ds = [x for x in d["khach"] if x["id"] in set(ids) and not str(x.get("tin_nhan") or "").strip()][:40]
    if not ds:
        return 0
    nen = (d["bai"][-1]["noi_dung"] if d["bai"] else "")[:1500]
    he = ("Bạn soạn tin nhắn Messenger đầu tiên gửi người lạ trong hội nhóm Facebook, cho một chủ doanh nghiệp Việt Nam. Tin lịch sự, ngắn 2 đến 3 câu, xưng mình/anh chị, "
          "nhắc đúng điều họ đã đăng, nói ngắn mình có gì phù hợp, kết bằng một câu hỏi mở. Không hứa điều chủ chưa nói, không bịa giá, không chèn link, không dùng dấu gạch ngang dài.")
    cau = ("CHỦ CẦN: %s\nSẢN PHẨM/DỊCH VỤ CỦA CHỦ: %s\n\nNGƯỜI CẦN NHẮN (i | loại | tên | nhóm | bài họ đăng):\n%s\n\n"
           "loại khach = người đang cần mua/thuê: mời đúng nhu cầu. loại moi_gioi hoặc dang_nhieu = môi giới/người bán cùng ngành: mời kết nối, hợp tác giới thiệu khách cho nhau.\n"
           'Trả lời DUY NHẤT JSON: {"tin": [{"i": 0, "tin_nhan": "..."}]}'
           % (muc_tieu or "tìm khách cho sản phẩm dưới đây", nen or "(chưa có)",
              "\n".join("%d | %s | %s | %s | %s" % (i, x.get("loai", ""), x.get("ten", ""), x.get("nhom", ""), str(x.get("chu", ""))[:400].replace("\n", " ")) for i, x in enumerate(ds))))
    kq = await D["ask"](he, cau)
    m = re.search(r"\{.*\}", kq or "", re.S)
    try:
        tl = [r for r in (json.loads(m.group(0)).get("tin") or []) if isinstance(r, dict)] if m else []
    except ValueError:
        tl = []
    tin = {}
    for r in tl:
        try:
            j = int(r.get("i", -1))
        except (TypeError, ValueError):
            continue
        if 0 <= j < len(ds) and str(r.get("tin_nhan") or "").strip():
            tin[ds[j]["id"]] = str(r["tin_nhan"]).strip()[:800]
    with _khoa:
        d = _doc_json(brain)
        for x in d["khach"]:
            if x["id"] in tin and not str(x.get("tin_nhan") or "").strip():
                x["tin_nhan"] = tin[x["id"]]
        _ghi_json(d, brain)
    return len(tin)


def _khoa_kh(x: dict) -> str:
    """Khoá chống trùng một khách: bài đăng theo link bài; bình luận theo link bài + người + chữ (một bài có nhiều bình luận)."""
    if x.get("khoa"):
        return x["khoa"]
    if x.get("nguon") == "binh_luan":
        return "%s#bl#%s#%s" % (x.get("link_bai", ""), x.get("ho_so") or x.get("ten", ""), str(x.get("chu", ""))[:60])
    return x.get("link_bai") or (x.get("ho_so", "") + str(x.get("chu", ""))[:60])


def _da_nhan(brain="brain") -> set:
    f = _thu_muc(brain) / "da-nhan-tin.csv"
    ra = {str(r[0]).strip().rstrip("/") for r in _DN_CHO.get(str(brain), [])}
    if f.is_file():
        try:          # cột đầu là link; Excel lưu lại thì đổi dấu ngăn cột và bảng mã, vẫn phải đọc ra để không nhắn trùng
            ra |= {re.split(r"[,;\t]", dong, maxsplit=1)[0].strip(' "').rstrip("/") for dong in _doc_chu(f).splitlines()[1:]}
        except FileNotFoundError:
            pass
        except OSError as e:
            raise SoBan("TISA chưa đọc được sổ người đã nhắn (da-nhan-tin.csv) vì tệp đang bị chương trình khác giữ. Anh đóng tệp đó rồi làm lại. (%s)" % type(e).__name__)
    ra.discard("")
    return ra


async def _loc_va_luu(bai: list, gom: list, tu: list, tu_khoa: str, muc_tieu: str, brain="brain"):
    """Một nhóm vừa đọc xong: AI chấm bài và bình luận, thêm người cần mua (và người đăng nhiều) vào Khách tiềm năng, lưu ngay.
    Trả về (số cái khớp từ khoá, số cái AI đọc, danh sách id khách mới)."""
    khop = [x for x in bai if not tu or any(t in _bo_dau(x["chu"]) for t in tu)]
    loc = (khop + [x for x in bai if x not in khop])[:120] if D.get("ask") else khop
    nen = ""
    try:
        d0 = _doc_json(brain)
        nen = d0["bai"][-1]["noi_dung"] if d0["bai"] else ""
    except Exception:  # noqa: BLE001
        pass
    cham = {}
    if D.get("ask"):
        y = (muc_tieu or "") + ((" (ý anh gõ: %s. Đây chỉ là ý, hiểu theo nghĩa, không cần bài có đúng chữ)" % tu_khoa) if tu_khoa else "")
        for i in range(0, len(loc), 30):
            if _viec["dung"]:
                break
            try:
                for r in await _ai_cham(loc[i:i + 30], y, nen):
                    j = int(r.get("i", -1))
                    if 0 <= j < 30 and i + j < len(loc):
                        cham[i + j] = r
            except Exception as e:  # noqa: BLE001
                print("[tisa_hoi_nhom ai_cham] %s" % e)
    dem = {}
    for x in gom:
        if x["ho_so"] and x.get("nguon", "bai") == "bai":
            dem[x["ho_so"]] = dem.get(x["ho_so"], 0) + 1
    da = _da_nhan(brain)
    moi = []
    with _khoa:
        d = _doc_json(brain)
        co = {x.get("khoa") or _khoa_kh(x) for x in d["khach"]}
        for j, x in enumerate(loc):
            r = cham.get(j)
            if D.get("ask") and (not r or int(r.get("diem") or 0) < 40):
                continue
            khoa = _khoa_kh(x)
            if khoa in co:
                continue
            co.add(khoa)
            d["khach"].append({"id": uuid.uuid4().hex[:8], "khoa": khoa, "nguon": x.get("nguon", "bai"), "ten": x["ten"], "ho_so": x["ho_so"], "nhom": x["nhom"], "link_nhom": x["link_nhom"],
                               "link_bai": x["link_bai"], "chu": x["chu"][:600], "duoi_bai": str(x.get("duoi_bai") or "")[:300], "loai": (r or {}).get("loai", "khach"), "diem": int((r or {}).get("diem") or 50),
                               "ly_do": str((r or {}).get("ly_do") or "Khớp từ khoá")[:200], "so_bai": dem.get(x["ho_so"], 1),
                               "tin_nhan": str((r or {}).get("tin_nhan") or "")[:800], "tt": "trung" if x["ho_so"].rstrip("/") in da else "moi",
                               "luc": time.strftime("%Y-%m-%d %H:%M")})
            moi.append(d["khach"][-1]["id"])
        # người đăng nhiều (đếm trên mọi bài đã đọc tới giờ) mà chưa có trong danh sách: thêm dạng môi giới để anh cân nhắc mời hợp tác
        for hs, n in dem.items():
            if n < 2 or any(x["ho_so"] == hs for x in d["khach"]):
                continue
            x = next(y for y in gom if y["ho_so"] == hs and y.get("nguon", "bai") == "bai")
            d["khach"].append({"id": uuid.uuid4().hex[:8], "ten": x["ten"], "ho_so": hs, "nhom": x["nhom"], "link_nhom": x["link_nhom"], "link_bai": x["link_bai"],
                               "chu": x["chu"][:600], "loai": "dang_nhieu", "diem": min(90, 40 + n * 10), "ly_do": "Đăng %d bài trong các bài vừa đọc" % n, "so_bai": n,
                               "tin_nhan": "", "tt": "trung" if hs.rstrip("/") in da else "moi", "luc": time.strftime("%Y-%m-%d %H:%M")})
            moi.append(d["khach"][-1]["id"])
        if moi:
            _ghi_json(d, brain)
    return len(khop), len(loc) if D.get("ask") else 0, moi



async def _quet_khach(links: list, tu_khoa: str, muc_tieu: str, so_bai: int, brain="brain") -> None:
    B = _B()
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        ds_nhom = _doc_nhom(brain)
        tu = [_bo_dau(x).strip() for x in re.split(r"[,;\n]", tu_khoa or "") if x.strip()]
        gom, dung_vi = [], ""
        tong_khop = tong_doc = them = 0
        _viec["kh_them"] = 0
        for k, l in enumerate(links):
            if _viec["dung"]:
                break
            ten_nhom = _ten_nhom(l, ds_nhom)
            _viec["nhom"], _viec["tien_do"] = ten_nhom, "%d/%d" % (k + 1, len(links))
            _hang_toi(k, len(links), ten_nhom)
            _viec["buoc"] = "Đọc bài mới trong nhóm"
            await _lam("open", {"url": l + "?sorting_setting=CHRONOLOGICAL"})
            await _cuon(0, 3, 5)
            t = await _js(_JS_TRANG)
            if t.get("dang_nhap") or t.get("chan") or t.get("captcha"):
                dung_vi = "Quét dừng ở nhóm %s: Facebook đòi đăng nhập, xác minh hoặc báo chặn. " % ten_nhom
                break
            # (V4.19) Tab TISA nằm sau trang anh đang xem: Facebook có khi không vẽ bài nào cho tab chưa từng hiện. Chờ bài hiện NGẦM
            # (không đưa tab lên trước, anh cứ làm việc khác).
            _viec["buoc"] = "Chờ nhóm hiện bài"
            chan_doan = await _cho_bai(16)
            if chan_doan.get("chua_dn"):
                _hang_kq("loi", "tài khoản đang dùng chưa đăng nhập Facebook")
                dung_vi = ("Quét dừng: hồ sơ Chrome của tài khoản đang dùng CHƯA ĐĂNG NHẬP Facebook (Facebook chỉ hiện khung trống). "
                           "Anh bấm \"Mở để đăng nhập\", đăng nhập Facebook trong cửa sổ đó, rồi quét lại. ")
                break
            bai, thay, im, cho_lai = [], set(), 0, False
            for _v in range(40):
                if _viec["dung"]:
                    break
                for x in await _js(_JS_BAI) or []:
                    khoa = _khoa_kh(x) if (x.get("nguon") == "binh_luan" or x["link_bai"]) else (x["ten"] + x["chu"][:80])
                    if khoa not in thay and x["chu"]:
                        thay.add(khoa)
                        bai.append(dict(x, nhom=ten_nhom, link_nhom=l))
                _viec["buoc"] = "Đọc được %d bài" % len(bai)
                if len(bai) >= so_bai:
                    break
                n0 = len(bai)
                await _cuon(0.85, 1.8, 3.2)
                im = im + 1 if len(bai) == n0 else 0
                if im >= 3 and not bai and not cho_lai and not _viec["dung"]:
                    # Chưa đọc được bài nào: chờ thêm một lượt (có tải lại ngầm) rồi đọc tiếp, Facebook có khi vẽ bài chậm ở tab nằm sau.
                    cho_lai, im = True, 0
                    _viec["buoc"] = "Nhóm vẽ bài chậm, mở lại nhóm (không xếp theo bài mới) và chờ thêm"
                    await _lam("open", {"url": l})
                    chan_doan = await _cho_bai(20)
                    continue
                if im >= 3:
                    break
            bai = bai[:so_bai]
            gom += bai
            # (V4.18) Lọc và LƯU NGAY sau từng nhóm: anh thấy khách hiện dần trong lúc quét, bấm Dừng giữa chừng cũng không mất.
            if bai and not _viec["dung"]:
                _viec["buoc"] = "AI đọc %d bài và bình luận để tìm khách" % len(bai)
                n_khop, n_doc, moi_nhom = await _loc_va_luu(bai, gom, tu, tu_khoa, muc_tieu, brain)
                tong_khop += n_khop
                tong_doc += n_doc
                them += len(moi_nhom)
                _viec["kh_them"] = them
                if moi_nhom and D.get("ask") and not _viec["dung"]:
                    _viec["buoc"] = "AI soạn tin nhắn cho %d khách mới" % len(moi_nhom)
                    try:
                        await _ai_soan_tin(moi_nhom, muc_tieu, brain)
                    except Exception as e:  # noqa: BLE001
                        print("[tisa_hoi_nhom soan_tin] %s" % e)
                _hang_kq("xong", "đọc %d bài và bình luận, thêm %d khách" % (len(bai), len(moi_nhom)))
            elif not bai and not _viec["dung"]:
                # (V4.20) Chỉ báo LỖI khi lỗi thật; nhóm không có bài hay chưa tham gia thì ghi đúng như vậy.
                cd = chan_doan
                if cd.get("tham_gia") and not cd.get("n_khung"):
                    _hang_kq("bo_qua", "chưa tham gia nhóm này nên Facebook ẩn bài; anh xin vào nhóm (thẻ Tìm nhóm) rồi quét sau")
                elif not cd.get("n_khung") and not cd.get("n_cho") and cd:
                    _hang_kq("xong", "nhóm chưa có bài mới nào để đọc, không có khách")
                else:
                    anh = await _chup("quet-loi")
                    _hang_kq("loi", "Facebook không tải xong bài (%d khung bài vẫn đang tải sau khi chờ và mở lại nhóm; %s). Anh mở nhóm này trong Chrome xem có hiện bài không%s"
                             % (cd.get("n_khung", 0), {"hidden": "tab ẩn", "visible": "tab đang hiện"}.get(cd.get("an"), "?"),
                                ("; ảnh chụp: " + anh) if anh else ""))
            if k < len(links) - 1 and not _viec["dung"]:
                await asyncio.sleep(random.uniform(20, 45))
        _viec["kq_lay_nhom"] = dung_vi + "Quét %d nhóm: đọc %d bài và bình luận, %d cái có chữ giống từ khoá, AI hiểu ý và đọc %d cái, thêm %d người vào Khách tiềm năng (đã soạn sẵn tin nhắn, anh xem rồi bấm Duyệt và gửi)." % (
            len(links), len(gom), tong_khop, tong_doc, them)
        if gom and not them:
            _viec["kq_lay_nhom"] += (" Trong các bài vừa đọc chưa thấy ai đang cần mua: nhóm này chủ yếu là bài đăng bán/cho thuê. Anh thử quét nhóm khác, hoặc ghi rõ ô \"Anh đang tìm khách thế nào\"."
                                     if D.get("ask") else " Không bài nào có từ khoá anh nhập, anh thử từ khoá khác (ví dụ: cần thuê, tìm, ai có).")
    except (_Dung, _Loi) as e:
        _viec["kq_lay_nhom"] = "Quét chưa xong: %s" % e
    except Exception as e:  # noqa: BLE001
        _viec["kq_lay_nhom"] = "Quét lỗi: %s: %s" % (type(e).__name__, str(e)[:160])
    finally:
        _xong_viec()


def bat_quet(yc: dict, brain="brain") -> dict:
    ds = {x["link_nhom"] for x in _doc_nhom(brain)}
    links = [l for l in dict.fromkeys(_chuan_link(x) for x in yc.get("nhom") or []) if l in ds][:10]
    if not links:
        raise ValueError("Chọn nhóm cần quét (tối đa 10 nhóm mỗi lần).")
    return _bat("quet", _quet_khach(links, str(yc.get("tu_khoa") or ""), str(yc.get("muc_tieu") or "")[:300], max(10, min(60, int(yc.get("so_bai") or 30))), brain))


# Giai đoạn chăm sóc sau khi đã nhắn (anh tự cập nhật để theo dõi khách tới đâu).
GIAI_DOAN = {"": "Chưa theo dõi", "da_hoi_dap": "Khách đã trả lời", "quan_tam": "Quan tâm", "hen": "Hẹn gặp, gọi lại", "chot": "Đã chốt", "khong_hop": "Không hợp"}


def sua_khach(yc: dict, brain="brain") -> dict:
    ids = set(str(i) for i in (yc.get("ids") or [])[:1000]) | ({str(yc.get("id"))} if yc.get("id") else set())
    with _khoa:
        d = _doc_json(brain)
        for x in d["khach"]:
            if x["id"] in ids:
                if "tin_nhan" in yc:
                    x["tin_nhan"] = str(yc["tin_nhan"] or "")[:800]
                if (yc.get("tt"), x.get("tt")) in (("bo", "moi"), ("moi", "bo")):   # bỏ người chưa nhắn, hoặc lấy lại người đã bỏ
                    x["tt"] = yc["tt"]
                if yc.get("tt") == "tay" and x.get("tt") == "moi":   # (V4.64) anh tự nhắn bằng Messenger: chuyển sang Đã nhắn, ghi sổ để không nhắn trùng
                    x["tt"], x["nhan_tay"], x["gui_luc"] = "da_gui", True, time.strftime("%Y-%m-%d %H:%M")
                    if x.get("ho_so"):
                        _ghi_da_nhan(x, "menu-hoi-nhom-tay", brain)
                if "giai_doan" in yc and yc["giai_doan"] in GIAI_DOAN:
                    x["giai_doan"] = yc["giai_doan"]
                    x["cap_nhat_cs"] = time.strftime("%Y-%m-%d %H:%M")
                if "ghi_chu_anh" in yc:
                    x["ghi_chu_anh"] = str(yc["ghi_chu_anh"] or "")[:500]
                if "hen" in yc:
                    h = str(yc["hen"] or "")[:10]
                    x["hen"] = h if re.fullmatch(r"\d{4}-\d{2}-\d{2}", h) else ""
        _ghi_json(d, brain)
    return {"ok": True}


def xuat_khach_csv(brain="brain") -> str:
    d = _doc_json(brain)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["ten", "link_ca_nhan", "loai", "diem", "nhom", "link_bai", "ly_do", "trang_thai", "luc", "giai_doan", "hen", "ghi_chu_anh", "tin_nhan"])
    for x in d["khach"]:
        w.writerow([x["ten"], x["ho_so"], x["loai"], x["diem"], x["nhom"], x["link_bai"], x["ly_do"], TT_TEN.get(x["tt"], x["tt"]), x["luc"],
                    GIAI_DOAN.get(x.get("giai_doan", ""), ""), x.get("hen", ""), x.get("ghi_chu_anh", ""), x.get("tin_nhan", "")])
    return "﻿" + buf.getvalue()


_JS_NUT_NHAN = r"""[...document.querySelectorAll('[role=button],[aria-label]')].find(e => /^(nhan tin|message)$/.test(bo(e.getAttribute('aria-label') || e.innerText).trim()))"""
_JS_O_NHAN = r"""[...document.querySelectorAll('[role=textbox][contenteditable=true]')].filter(e => /tin nhan|message|aa/.test(bo(e.getAttribute('aria-label') || e.getAttribute('aria-placeholder') || ''))).pop() || null"""


async def _nhan_tin(ids: list, brain="brain") -> None:
    B = _B()
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        for k, kid in enumerate(ids):
            if _viec["dung"]:
                break
            d = _doc_json(brain)
            c = d["cai_dat"]
            if _dem_hom_nay(d, "nhan") >= int(c["toi_da_nhan_ngay"]):
                _viec["kq_lay_nhom"] = "Đủ %d tin hôm nay, dừng." % c["toi_da_nhan_ngay"]
                break
            x = next((y for y in d["khach"] if y["id"] == kid), None)
            if not x or x["tt"] != "duyet":
                continue
            _viec["nhom"], _viec["tien_do"] = x["ten"], "%d/%d" % (k + 1, len(ids))
            _hang_toi(k, len(ids), x["ten"])
            tt, ghi = "loi", ""
            if x["ho_so"].rstrip("/") in _da_nhan(brain):
                tt, ghi = "trung", "Đã nhắn người này trước đây."
            else:
                try:
                    _viec["buoc"] = "Mở trang cá nhân"
                    await _lam("open", {"url": x["ho_so"]})
                    await asyncio.sleep(random.uniform(3, 5))
                    t = await _js(_JS_TRANG)
                    if t.get("dang_nhap") or t.get("chan") or t.get("captcha"):
                        tt, ghi = ("bi_chan", "Facebook báo chặn hoặc hạn chế.") if t.get("chan") else ("can_anh", "Facebook đòi đăng nhập hoặc xác minh.")
                    elif not await _danh_dau(_JS_NUT_NHAN):
                        tt, ghi = "khong_nhan_duoc", "Trang cá nhân không có nút Nhắn tin."
                    else:
                        await _lam("click", {"id": 1})
                        if not await _cho("!!(" + _JS_O_NHAN + ")", 15):
                            tt, ghi = "loi", "Bấm Nhắn tin nhưng khung chat không mở."
                        else:
                            await asyncio.sleep(random.uniform(1.5, 2.5))
                            await _danh_dau(_JS_O_NHAN)
                            _viec["buoc"] = "Gõ tin"
                            await _go_nhieu_dong(x["tin_nhan"], True)
                            await asyncio.sleep(random.uniform(1.0, 2.0))
                            await _lam("press", {"key": "Enter"})
                            await asyncio.sleep(3)
                            dau = _bo_dau(x["tin_nhan"])[:25]
                            con = await _js(_js_voi_bo("(() => { const o = %s; return o ? bo(o.innerText).trim() : ''; })()" % _JS_O_NHAN))
                            thay = await _js(_js_voi_bo("bo(document.body.innerText).includes(%s)" % json.dumps(dau)))
                            t = await _js(_JS_TRANG)
                            if t.get("chan"):
                                tt, ghi = "bi_chan", "Facebook báo chặn khi gửi tin."
                            elif thay and not con:
                                tt = "da_gui"
                            else:
                                tt, ghi = "loi", "Chưa thấy tin đã gửi trong khung chat."
                            await _chup("hoi-nhom-tin-%s" % time.strftime("%H%M%S"))
                            await _lam("press", {"key": "Escape"})
                except _Dung:
                    break
                except Exception as e:  # noqa: BLE001
                    tt, ghi = "loi", str(e)[:200]
            with _khoa:
                d = _doc_json(brain)
                for y in d["khach"]:
                    if y["id"] == kid:
                        y["tt"], y["ghi_chu"] = tt, ghi
                        if tt == "da_gui":
                            y["gui_luc"] = time.strftime("%Y-%m-%d %H:%M")
                _ghi_json(d, brain)
                if tt == "da_gui":
                    _ghi_da_nhan(x, "menu-hoi-nhom", brain)
            _ghi_nk_khac("nhan", x["ho_so"], x["ten"], tt, ghi, "", brain)
            if tt in ("bi_chan", "can_anh"):
                if tt == "bi_chan":
                    with _khoa:
                        d = _doc_json(brain)
                        d["khoa_den"] = time.time() + 24 * 3600
                        _ghi_json(d, brain)
                break
            if k < len(ids) - 1:
                _viec["buoc"] = "Nghỉ trước người kế tiếp"
                _viec["nghi_den"] = time.time() + random.uniform(float(c["nghi_nhan_tu"]), float(c["nghi_nhan_den"])) * 60
                while time.time() < _viec["nghi_den"] and not _viec["dung"]:
                    await asyncio.sleep(1)
                _viec["nghi_den"] = 0.0
        if not _viec.get("kq_lay_nhom"):
            _viec["kq_lay_nhom"] = "Gửi tin xong lượt này. Xem kết quả ở thẻ Khách tiềm năng."
    finally:
        with _khoa:     # người đã duyệt mà chưa tới lượt (bấm Dừng, đủ giới hạn) quay về "mới" để lần sau anh duyệt lại
            d = _doc_json(brain)
            for y in d["khach"]:
                if y["tt"] == "duyet":
                    y["tt"] = "moi"
            _ghi_json(d, brain)
        _xong_viec()


def bat_nhan_tin(yc: dict, brain="brain") -> dict:
    ids = [str(x) for x in yc.get("ids") or []]
    tin = yc.get("tin") or {}
    with _khoa:
        d = _doc_json(brain)
        c = d["cai_dat"]
        con = int(c["toi_da_nhan_ngay"]) - _dem_hom_nay(d, "nhan")
        if con <= 0:
            raise ValueError("Hôm nay đã gửi đủ %d tin (giới hạn ở Cài đặt)." % c["toi_da_nhan_ngay"])
        if len(ids) > con:
            raise ValueError("Hôm nay chỉ còn gửi được %d tin, đang chọn %d." % (con, len(ids)))
        if time.time() < float(d.get("khoa_den") or 0):
            raise ValueError("Đang khoá vì Facebook vừa báo chặn.")
        chon = []
        for x in d["khach"]:
            if x["id"] in ids and x["tt"] == "moi":
                if str(tin.get(x["id"]) or "").strip():
                    x["tin_nhan"] = str(tin[x["id"]]).strip()[:800]
                if len(x.get("tin_nhan", "")) < 10:
                    raise ValueError("Tin cho %s còn trống hoặc quá ngắn." % x["ten"])
                if not x.get("ho_so"):
                    raise ValueError("Không có link trang cá nhân của %s." % x["ten"])
                x["tt"] = "duyet"
                chon.append(x["id"])
        if not chon:
            raise ValueError("Chọn người cần nhắn (người chưa nhắn).")
        _ghi_json(d, brain)
    return _bat("nhan_tin", _nhan_tin(chon, brain), duyet="nhan-tin")


# ================================================================ Bình luận trên bài của anh: đọc, AI soạn trả lời, anh duyệt rồi mới gửi
_JS_BAI_CUA_TOI = r"""(() => { const out = [];
  for (const a of document.querySelectorAll('a[href*="/groups/"]')) {
    const m = (a.getAttribute('href') || '').match(/\/groups\/([^/?#]+)\/(posts|permalink)\/(\d+|pfbid[0-9A-Za-z]+)/);      // (V4.63) Facebook dần dùng mã bài pfbid...
    if (m) { const l = 'https://www.facebook.com/groups/' + m[1] + '/posts/' + m[3] + '/'; if (!out.includes(l)) out.push(l); } }
  return out.slice(0, 8); })()"""

_JS_BINH_LUAN = r"""(() => { %s
  const main = document.querySelector('[role=dialog] [role=article]') ? document.querySelector('[role=dialog]') : document;
  const tac = (() => { const h = main.querySelector('h2 a, h3 a, h2 strong, h3 strong'); return h ? (h.innerText || '').trim() : ''; })();
  const arts = [...main.querySelectorAll('[role=article]')].filter(a => /^(binh luan|comment|phan hoi|reply)/.test(bo(a.getAttribute('aria-label') || '')));
  const out = []; let cuoi = null;
  for (const a of arts) {
    const nhan = bo(a.getAttribute('aria-label') || ''), la_tl = /^(phan hoi|reply)/.test(nhan);
    const lk = a.querySelector('a[href*="facebook.com/"], a[href^="/"]');
    let ten = ''; for (const x of a.querySelectorAll('a span, a strong')) { const t = (x.innerText || '').trim(); if (t && t.length < 80) { ten = t; break; } }
    const chu = [...a.querySelectorAll('div[dir=auto], span[dir=auto]')].map(x => (x.innerText || '').trim()).filter(x => x && x !== ten).filter((x, i, ds) => ds.indexOf(x) === i).join('\n').slice(0, 800);
    if (la_tl) { if (cuoi && tac && ten === tac) cuoi.da_tl = true; continue; }
    if (!ten || !chu || (tac && ten === tac)) { cuoi = null; continue; }
    // (V4.64) giữ id của link profile.php?id=… và /user/123 (trước cắt mất "?id=" nên link hồ sơ hỏng); lấy link mở thẳng bình luận (comment_id)
    const h = lk ? lk.href : '', uid = (h.match(/\/user\/(\d+)/) || h.match(/[?&]id=(\d+)/) || [])[1];
    const ho_so = uid ? 'https://www.facebook.com/profile.php?id=' + uid : (h.match(/^https:\/\/www\.facebook\.com\/(?!groups)([^/?#]+)/) || [])[0] || '';
    const ca = a.querySelector('a[href*="comment_id="]'), cid = ca ? (ca.href.match(/comment_id=(\d+)/) || [])[1] : '';
    const lb = location.href.split('?')[0];
    cuoi = {ten: ten, chu: chu, ho_so: ho_so, link_bl: cid && /\/(posts|permalink)\//.test(lb) ? lb + '?comment_id=' + cid : '', da_tl: false}; out.push(cuoi); }
  return {tac: tac, ds: out.slice(0, 40)}; })()""" % _JS_BO


def _js_tim_bl(ten: str, chu: str) -> str:
    return r"""(() => { const ten = %s, dau = bo(%s);
  for (const a of document.querySelectorAll('[role=article]')) {
    const nhan = bo(a.getAttribute('aria-label') || ''); if (!/^(binh luan|comment)/.test(nhan)) continue;
    if (!bo(a.innerText).includes(dau) || !(a.innerText || '').includes(ten)) continue;
    for (const b of a.querySelectorAll('[role=button], span, div')) { const t = bo((b.innerText || '').trim()); if (t === 'phan hoi' || t === 'reply') { b.scrollIntoView({block: 'center'}); return b; } } }
  return null; })()""" % (json.dumps(ten), json.dumps(chu[:40]))


_JS_O_GO = "(() => { const a = document.activeElement; if (a && a.isContentEditable) return a; const ds = [...document.querySelectorAll('[contenteditable=true][role=textbox]')]; return ds.length ? ds[ds.length - 1] : null; })()"


def _bai_da_dang(brain="brain", so_ngay: int = 7, nhom=None) -> list:
    """Nhóm anh đã đăng bài thật trong mấy ngày qua (để vào trang 'nội dung của bạn' trong nhóm)."""
    d = _doc_json(brain)
    moc = time.strftime("%Y-%m-%d %H:%M", time.localtime(time.time() - so_ngay * 86400))
    ds = []
    for x in reversed(d["nhat_ky"]):
        if x.get("tt") in ("da_dang", "cho_duyet") and x.get("loai") != "trang" and not x.get("thu") and str(x.get("luc") or "") >= moc and x.get("link") and x["link"] not in ds:
            ds.append(x["link"])
    if nhom:
        ds = [l for l in dict.fromkeys(list(nhom))]
    return ds[:10]


async def _ai_tra_loi(bai: str, ds: list) -> list:
    if not D.get("ask") or not ds:
        return []
    he = ("Bạn trả lời bình luận dưới bài đăng hội nhóm Facebook thay chủ doanh nghiệp, bằng tiếng Việt, lịch sự, ngắn (1 đến 3 câu), xưng em gọi anh/chị. "
          "Chỉ dùng thông tin có trong bài: giá, diện tích, địa chỉ, ưu đãi; không bịa thêm. Khách hỏi giá hoặc chi tiết thì trả lời đúng theo bài và mời nhắn tin để tư vấn. "
          "Bình luận rác, quảng cáo của người khác, hoặc không cần trả lời thì để nen_tra_loi=false. Không dùng dấu gạch ngang dài.")
    cau = ("BÀI ĐĂNG:\n" + bai[:3000] + "\n\nBÌNH LUẬN:\n" + "\n".join("%d. %s: %s" % (i, x["ten"], x["chu"][:400].replace("\n", " ")) for i, x in enumerate(ds)) +
           '\n\nThêm: la_khach=true nếu người bình luận có nhu cầu thật (hỏi giá, hỏi còn không, xin thông tin, nói đang cần, "ib", "quan tâm"); khi đó soạn tin_nhan là tin Messenger '
           'riêng 2 đến 3 câu: chào, nhắc họ vừa hỏi dưới bài, đưa thông tin chính đúng theo bài, mời trao đổi thêm.'
           '\n\nTrả lời DUY NHẤT một JSON: {"kq": [{"i": số, "nen_tra_loi": true/false, "tra_loi": "câu trả lời", "ly_do": "ngắn", "la_khach": true/false, "tin_nhan": "tin nhắn riêng hoặc rỗng"}]}')
    try:
        kq = await D["ask"](he, cau)
        m = re.search(r"\{.*\}", kq or "", re.S)
        return json.loads(m.group(0)).get("kq", []) if m else []
    except Exception as e:  # noqa: BLE001
        print("[tisa_hoi_nhom ai_tra_loi] %s" % e)
        return []


def _la_link_bai(u: str) -> bool:
    """Link mở thẳng một bài (không phải trang 'bài của anh' hay 'bài chờ duyệt' của nhóm)."""
    return bool(re.search(r"/(posts|permalink)/|story_fbid=|multi_permalinks=", str(u or "")))


def bai_da_dang_that(brain="brain", d=None) -> list:
    """Các bài anh đã đăng THẬT qua các đợt (không tính chạy thử), mới nhất trước: để đọc bình luận nối tiếp đúng bài đã đăng."""
    d = d or _doc_json(brain)
    da_doc = d.get("bl_doc") or {}
    dem = {}
    for x in d["binh_luan"]:
        dem[x.get("link_bai", "")] = dem.get(x.get("link_bai", ""), 0) + 1
    ra = []
    for i, x in enumerate(d["dot"]):
        if x.get("thu"):
            continue
        for l, r in (x.get("kq") or {}).items():
            if r.get("tt") not in ("da_dang", "cho_duyet") or not r.get("link_bai"):
                continue
            lb = r["link_bai"]
            ra.append({"dot": x["id"], "stt": x.get("stt") or i + 1, "ten_bai": x.get("ten_bai", ""), "bai_id": x.get("bai_id", ""), "link_nhom": l,
                       "link_bai": lb, "tt": r["tt"], "luc": r.get("luc", ""), "thang": _la_link_bai(lb),
                       "doc_luc": da_doc.get(lb, ""), "so_bl": dem.get(lb, 0)})
    ra.sort(key=lambda y: y["luc"], reverse=True)
    return ra[:200]


async def _quet_bl(nhom: list, brain="brain", bai: list = None) -> None:
    """Đọc bình luận. `bai`: các bài đã đăng thật anh chọn ({link_nhom, link_bai, bai_id}) - mở thẳng từng bài;
    không có thì như cũ: vào trang 'bài của anh' trong từng nhóm `nhom`."""
    B = _B()
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        so_nhom = _doc_nhom(brain)
        d0 = _doc_json(brain)
        nen_chung = "\n\n".join(b["noi_dung"] for b in d0["bai"][-3:])
        noi_dung_bai = {b["id"]: b.get("noi_dung", "") for b in d0["bai"]}
        them = doc = 0
        khong_bai = []   # (V4.63) nhóm mở trang "bài của anh" mà không thấy bài nào: báo rõ, không im lặng thành "0 bình luận"
        viec = []      # [(link_nhom, [link bài] hoặc None, nội dung bài cho AI)]
        if bai:
            for x in bai:
                l = x["link_nhom"]
                nd = noi_dung_bai.get(x.get("bai_id", ""), "") or nen_chung
                if _la_link_bai(x["link_bai"]):
                    viec.append((l, [x["link_bai"]], nd))
                elif not any(v[0] == l and v[1] is None for v in viec):
                    viec.append((l, None, nd))
        else:
            viec = [(l, None, nen_chung) for l in nhom]
        for k, (l, ds_bai, nen) in enumerate(viec):
            if _viec["dung"]:
                break
            ten_nhom = _ten_nhom(l, so_nhom)
            _viec["nhom"], _viec["tien_do"] = ten_nhom, "%d/%d" % (k + 1, len(viec))
            _hang_toi(k, len(viec), ten_nhom)
            if ds_bai is None:
                _viec["buoc"] = "Mở bài của anh trong nhóm"
                await _lam("open", {"url": l.rstrip("/") + "/my_posted_content/"})
                await _cuon(0, 1.5, 2.5)
                await _cho_bai(16)
                t = await _js(_JS_TRANG)
                if t.get("dang_nhap") or t.get("chan") or t.get("captcha"):
                    _viec["kq_lay_nhom"] = "Dừng ở nhóm %s: Facebook đòi đăng nhập, xác minh hoặc báo chặn. " % ten_nhom
                    break
                bai_ds = (await _js(_JS_BAI_CUA_TOI) or [])[:5]
                if not bai_ds:
                    khong_bai.append(ten_nhom)
            else:
                bai_ds = ds_bai
            for lb in bai_ds:
                if _viec["dung"]:
                    break
                _viec["buoc"] = "Đọc bình luận"
                await _lam("open", {"url": lb})
                await _cho_bai(16)
                for _i in range(3):
                    await _cuon(0.8, 1.2, 2.2)
                r = await _js(_JS_BINH_LUAN) or {}
                ds = [x for x in r.get("ds") or [] if not x.get("da_tl")]
                doc += len(r.get("ds") or [])
                with _khoa:
                    dd = _doc_json(brain)
                    co = {x["khoa"] for x in dd["binh_luan"]}
                    dd.setdefault("bl_doc", {})[lb] = time.strftime("%Y-%m-%d %H:%M")   # đã đọc bài này lúc nào (hiện ở danh sách bài)
                    _ghi_json(dd, brain)
                moi = [x for x in ds if (lb + x["ten"] + x["chu"][:60]) not in co]
                if not moi:
                    continue
                _viec["buoc"] = "AI soạn trả lời %d bình luận" % len(moi)
                kq = {int(y.get("i", -1)): y for y in await _ai_tra_loi(nen, moi) if str(y.get("i", "")).lstrip("-").isdigit()}
                with _khoa:
                    d = _doc_json(brain)
                    da_kh = {_khoa_kh(k) for k in d["khach"]}
                    for i, x in enumerate(moi):
                        y = kq.get(i) or {}
                        if y.get("la_khach") and x.get("ho_so") and str(y.get("tin_nhan") or "").strip():
                            kk = {"nguon": "binh_luan", "link_bai": lb, "ho_so": x.get("ho_so", ""), "ten": x["ten"], "chu": x["chu"]}
                            if _khoa_kh(kk) not in da_kh:
                                d["khach"].append({"id": uuid.uuid4().hex[:8], "khoa": _khoa_kh(kk), "nguon": "binh_luan", "ten": x["ten"], "ho_so": x["ho_so"], "nhom": ten_nhom,
                                                   "link_nhom": l, "link_bai": lb, "chu": x["chu"][:600], "loai": "khach", "diem": 80, "ly_do": "Bình luận dưới bài của anh: " + str(y.get("ly_do") or "")[:150],
                                                   "so_bai": 1, "tin_nhan": str(y["tin_nhan"]).strip()[:800], "tt": "trung" if x["ho_so"].rstrip("/") in _da_nhan(brain) else "moi",
                                                   "link_bl": x.get("link_bl", ""), "luc": time.strftime("%Y-%m-%d %H:%M")})
                                _viec.setdefault("kh_moi", []).append(d["khach"][-1]["id"])
                        d["binh_luan"].append({"id": uuid.uuid4().hex[:8], "khoa": lb + x["ten"] + x["chu"][:60], "link_bai": lb, "nhom": ten_nhom, "link_nhom": l,
                                               "ten": x["ten"], "ho_so": x.get("ho_so", ""), "link_bl": x.get("link_bl", ""), "chu": x["chu"], "tra_loi": str(y.get("tra_loi") or "")[:800],
                                               "ly_do": str(y.get("ly_do") or "")[:200], "tt": "moi" if y.get("nen_tra_loi", True) else "bo",
                                               "luc": time.strftime("%Y-%m-%d %H:%M")})
                        _viec.setdefault("bl_moi", []).append(d["binh_luan"][-1]["id"])
                        them += 1
                    d["binh_luan"] = d["binh_luan"][-1500:]
                    _ghi_json(d, brain)
                await asyncio.sleep(random.uniform(6, 12))
            if k < len(viec) - 1:
                await asyncio.sleep(random.uniform(15, 30))
        _viec["kq_lay_nhom"] = _viec.get("kq_lay_nhom", "") + "Đọc bình luận %d %s: thấy %d bình luận, thêm %d bình luận mới vào danh sách." % (
            len(viec), "bài/nhóm" if bai else "nhóm", doc, them)
        if khong_bai:
            _viec["kq_lay_nhom"] += (" Không thấy bài nào của anh ở %d nhóm (%s): trang \"bài của anh\" trong nhóm trống. Thường là bài đăng bằng tên một Trang (chỉ đọc được "
                                     "bài đăng bằng tên cá nhân), bài còn chờ quản trị viên duyệt, hoặc đã bị xoá." % (len(khong_bai), ", ".join(khong_bai[:5]) + ("…" if len(khong_bai) > 5 else "")))
    except _Dung as e:
        _viec["kq_lay_nhom"] = "Đọc bình luận chưa xong: %s" % e
    except Exception as e:  # noqa: BLE001
        _viec["kq_lay_nhom"] = "Đọc bình luận lỗi: %s: %s" % (type(e).__name__, str(e)[:160])
    finally:
        _xong_viec()


async def _bl_tu_dong(nhom: list, brain="brain", bai: list = None, nhan_khach: bool = True) -> None:
    """Tự động hoá trọn: đọc bình luận -> AI trả lời luôn các bình luận nên trả lời -> nhắn tin riêng cho người bình luận có nhu cầu.
    Vẫn giữ nhịp an toàn và giới hạn mỗi ngày ở Cài đặt; Facebook báo chặn thì dừng như mọi việc khác."""
    _viec.update(noi_tiep=True, bl_moi=[], kh_moi=[])
    kq = []
    try:
        await _quet_bl(nhom, brain, bai)
        kq.append(_viec.get("kq_lay_nhom", ""))
        d = _doc_json(brain)
        con = int(d["cai_dat"]["toi_da_tra_loi_ngay"]) - _dem_bl_hom_nay(d)
        ids = []
        with _khoa:
            d = _doc_json(brain)
            for x in d["binh_luan"]:
                if x["id"] in set(_viec.get("bl_moi") or []) and x["tt"] == "moi" and len(str(x.get("tra_loi") or "").strip()) >= 2 and len(ids) < max(0, con):
                    x["tt"] = "duyet"
                    ids.append(x["id"])
            _ghi_json(d, brain)
        if ids and not _viec["dung"] and time.time() >= float(d.get("khoa_den") or 0):
            _viec.update(loai="tra_loi", duyet_dot="tra-loi-tu-dong", kq_lay_nhom="")
            await _tra_loi_bl(ids, brain)
            kq.append(_viec.get("kq_lay_nhom", "") or "AI đã trả lời %d bình luận." % len(ids))
        if nhan_khach and not _viec["dung"]:
            with _khoa:
                d = _doc_json(brain)
                con2 = int(d["cai_dat"]["toi_da_nhan_ngay"]) - _dem_hom_nay(d, "nhan")
                kid = []
                for x in d["khach"]:
                    if x["id"] in set(_viec.get("kh_moi") or []) and x["tt"] == "moi" and x.get("ho_so") and len(str(x.get("tin_nhan") or "")) >= 10 and len(kid) < max(0, con2):
                        x["tt"] = "duyet"
                        kid.append(x["id"])
                _ghi_json(d, brain)
            if kid and time.time() >= float(d.get("khoa_den") or 0):
                _viec.update(loai="nhan_tin", duyet_dot="nhan-tin-tu-dong", kq_lay_nhom="")
                await _nhan_tin(kid, brain)
                kq.append(_viec.get("kq_lay_nhom", "") or "Đã nhắn %d khách." % len(kid))
    except Exception as e:  # noqa: BLE001
        kq.append("Tự động dừng: %s" % str(e)[:160])
    finally:
        _viec["noi_tiep"] = False
        _viec["kq_lay_nhom"] = " ".join(x for x in kq if x).strip()
        _viec["loai"] = _viec.get("loai") or "quet_bl"
        _xong_viec()


def bat_quet_bl(yc: dict, brain="brain") -> dict:
    tu_dong = bool(yc.get("tu_dong"))
    if yc.get("bai"):
        chon = set(str(x) for x in yc["bai"])
        bai = [x for x in bai_da_dang_that(brain) if x["link_bai"] in chon][:60]
        if not bai:
            raise ValueError("Chọn bài đã đăng cần đọc bình luận.")
        if tu_dong:
            return _bat("quet_bl", _bl_tu_dong([], brain, bai, yc.get("nhan_khach", True) is not False), duyet="bl-tu-dong")
        return _bat("quet_bl", _quet_bl([], brain, bai))
    so = {x["link_nhom"] for x in _doc_nhom(brain)}
    chon = [_chuan_link(x) for x in (yc.get("nhom") or [])]
    nhom = _bai_da_dang(brain, max(1, min(30, int(yc.get("so_ngay") or 7))), [l for l in chon if l in so] or None)
    if not nhom:
        raise ValueError("Chưa có nhóm nào anh đăng bài thật trong mấy ngày qua. Chọn nhóm cần đọc bình luận.")
    if tu_dong:
        return _bat("quet_bl", _bl_tu_dong(nhom, brain, None, yc.get("nhan_khach", True) is not False), duyet="bl-tu-dong")
    return _bat("quet_bl", _quet_bl(nhom, brain))


def sua_bl(yc: dict, brain="brain") -> dict:
    ids = set(str(i) for i in (yc.get("ids") or [])[:1000]) | ({str(yc.get("id"))} if yc.get("id") else set())
    with _khoa:
        d = _doc_json(brain)
        for x in d["binh_luan"]:
            if x["id"] in ids and not (yc.get("tt") == "bo" and x.get("tt") == "da_tra_loi"):
                if "tra_loi" in yc:
                    x["tra_loi"] = str(yc["tra_loi"] or "")[:800]
                if yc.get("tt") in ("moi", "bo"):
                    x["tt"] = yc["tt"]
                if yc.get("tt") == "tay" and x.get("tt") in ("moi", "duyet"):   # (V4.64) anh tự trả lời trên Facebook: không tính vào giới hạn ngày của TISA
                    x["tt"], x["tay_luc"] = "da_tra_loi", time.strftime("%Y-%m-%d %H:%M")
        _ghi_json(d, brain)
    return {"ok": True}


async def _tra_loi_bl(ids: list, brain="brain") -> None:
    B = _B()
    try:
        await _dat_tk(_tk_dung(_viec.get("tk", ""), brain))
        for k, bid in enumerate(ids):
            if _viec["dung"]:
                break
            d = _doc_json(brain)
            x = next((y for y in d["binh_luan"] if y["id"] == bid), None)
            if not x or x["tt"] != "duyet":
                continue
            if _dem_bl_hom_nay(d) >= int(d["cai_dat"]["toi_da_tra_loi_ngay"]):
                _viec["kq_lay_nhom"] = "Đủ %d trả lời hôm nay, dừng. " % d["cai_dat"]["toi_da_tra_loi_ngay"]
                break
            _viec["nhom"], _viec["tien_do"], _viec["buoc"] = x["ten"], "%d/%d" % (k + 1, len(ids)), "Mở bài"
            _hang_toi(k, len(ids), x["ten"])
            tt, ghi = "loi", ""
            try:
                await _lam("open", {"url": x["link_bai"]})
                await asyncio.sleep(random.uniform(3, 5))
                t = await _js(_JS_TRANG)
                if t.get("dang_nhap") or t.get("chan") or t.get("captcha"):
                    tt, ghi = ("bi_chan", "Facebook báo chặn hoặc hạn chế.") if t.get("chan") else ("can_anh", "Facebook đòi đăng nhập hoặc xác minh.")
                else:
                    thay = False
                    for _i in range(6):
                        if await _danh_dau(_js_tim_bl(x["ten"], x["chu"])):
                            thay = True
                            break
                        await _cuon(0.8, 1.2, 2.0)
                    if not thay:
                        tt, ghi = "loi", "Không tìm thấy bình luận này (có thể đã bị xoá hoặc ẩn)."
                    else:
                        _viec["buoc"] = "Bấm Phản hồi"
                        await _lam("click", {"id": 1})
                        await asyncio.sleep(random.uniform(1.5, 2.5))
                        if not await _danh_dau(_JS_O_GO):
                            tt, ghi = "loi", "Bấm Phản hồi nhưng không thấy ô gõ."
                        else:
                            _viec["buoc"] = "Gõ trả lời"
                            await _go_nhieu_dong(x["tra_loi"], False)
                            await asyncio.sleep(random.uniform(1.0, 2.0))
                            await _lam("press", {"key": "Enter"})
                            await asyncio.sleep(4)
                            dau = _bo_dau(x["tra_loi"])[:25]
                            con = await _js(_js_voi_bo("(() => { const o = %s; return o ? bo(o.innerText).trim() : ''; })()" % _JS_O_GO))
                            co = await _js(_js_voi_bo("bo(document.body.innerText).includes(%s)" % json.dumps(dau)))
                            t = await _js(_JS_TRANG)
                            if t.get("chan"):
                                tt, ghi = "bi_chan", "Facebook báo chặn khi trả lời."
                            elif co and dau not in (con or ""):
                                tt = "da_tra_loi"
                            else:
                                tt, ghi = "loi", "Chưa thấy câu trả lời hiện ra."
                            await _chup("hoi-nhom-bl-%s" % time.strftime("%H%M%S"))
            except _Dung:
                break
            except Exception as e:  # noqa: BLE001
                tt, ghi = "loi", str(e)[:200]
            with _khoa:
                d = _doc_json(brain)
                for y in d["binh_luan"]:
                    if y["id"] == bid:
                        y["tt"], y["ghi_chu"] = tt, ghi
                        if tt == "da_tra_loi":
                            y["tl_luc"] = time.strftime("%Y-%m-%d %H:%M")
                _ghi_json(d, brain)
            _ghi_nk_khac("tra_loi", x["link_bai"], x["ten"], tt, ghi, "", brain)
            if tt in ("bi_chan", "can_anh"):
                if tt == "bi_chan":
                    with _khoa:
                        d = _doc_json(brain)
                        d["khoa_den"] = time.time() + 86400
                        _ghi_json(d, brain)
                _viec["kq_lay_nhom"] = "Dừng: " + ghi + " "
                break
            if k < len(ids) - 1:
                await _nghi(random.uniform(40, 90))
        _viec["kq_lay_nhom"] = _viec.get("kq_lay_nhom", "") + "Trả lời bình luận xong lượt này."
    except Exception as e:  # noqa: BLE001
        _viec["kq_lay_nhom"] = "Trả lời bình luận lỗi: %s: %s" % (type(e).__name__, str(e)[:160])
    finally:
        with _khoa:
            d = _doc_json(brain)
            for y in d["binh_luan"]:
                if y["tt"] == "duyet":
                    y["tt"] = "moi"
            _ghi_json(d, brain)
        _xong_viec()


async def _nghi(giay: float) -> None:
    _viec["buoc"] = "Nghỉ trước bình luận kế tiếp"
    _viec["nghi_den"] = time.time() + giay
    while time.time() < _viec["nghi_den"] and not _viec["dung"]:
        await asyncio.sleep(1)
    _viec["nghi_den"] = 0.0


def _dem_bl_hom_nay(d: dict) -> int:
    n = _hom_nay()
    return len([x for x in d["binh_luan"] if x.get("tt") == "da_tra_loi" and str(x.get("tl_luc") or "").startswith(n)])


def bat_tra_loi(yc: dict, brain="brain") -> dict:
    ids = [str(x) for x in yc.get("ids") or []]
    sua = yc.get("tra_loi") or {}
    with _khoa:
        d = _doc_json(brain)
        if time.time() < float(d.get("khoa_den") or 0):
            raise ValueError("Đang khoá vì Facebook vừa báo chặn. Mở khoá ở Cài đặt nếu anh chắc chắn.")
        con = int(d["cai_dat"]["toi_da_tra_loi_ngay"]) - _dem_bl_hom_nay(d)
        chon = []
        for x in d["binh_luan"]:
            if x["id"] in ids and x["tt"] == "moi":
                if x["id"] in sua:
                    x["tra_loi"] = str(sua[x["id"]] or "")[:800]
                if len(x["tra_loi"].strip()) < 2:
                    raise ValueError("Bình luận của %s chưa có câu trả lời." % x["ten"])
                chon.append(x["id"])
        if not chon:
            raise ValueError("Chọn bình luận cần trả lời.")
        if len(chon) > con:
            raise ValueError("Hôm nay chỉ còn trả lời được %d bình luận, đang chọn %d." % (max(0, con), len(chon)))
        for x in d["binh_luan"]:
            if x["id"] in chon:
                x["tt"] = "duyet"
        _ghi_json(d, brain)
    return _bat("tra_loi", _tra_loi_bl(chon, brain), duyet="tra-loi")


# ---------------------------------------------------------------- tổng quan
def tong_quan(brain="brain") -> dict:
    d = _doc_json(brain)
    nhom = ds_nhom(brain)
    _so_link = {x["link_nhom"] for x in nhom}
    # Số thứ tự đợt theo thứ tự tạo (đợt đầu tiên là 1), giữ nguyên khi xoá bớt đợt cũ hiển thị; trang Báo cáo đợt nhóm theo ngày.
    dots = list(reversed([dict(x, stt=x.get("stt") or i + 1) for i, x in enumerate(d["dot"])][-150:]))
    return {"ok": True, "nhom": nhom, "bai": [_bai_ra(b, brain) for b in reversed(d["bai"])], "dot": dots, "cai_dat": d["cai_dat"],
            "hom_nay": _da_dang_hom_nay(d), "khoa_den": d.get("khoa_den") or 0,
            "khoa_tk": {k: v for k, v in (d.get("khoa_tk") or {}).items() if float(v or 0) > time.time()}, "xoay_tro": int(d.get("xoay_tro") or 0),
            "tk_hom_nay": _dem_tk_hom_nay(d), "bai_tk": _thong_ke_bai(d), "viec": trang_thai_viec(), "trinh_duyet": trinh_duyet(),
            "nhat_ky": list(reversed(d["nhat_ky"][-800:])), "tt_ten": TT_TEN, "danh_muc": d["danh_muc"],
            "nhom_loai": [{"ten": v.get("ten", ""), "luc": v.get("luc", ""), "link": k} for k, v in sorted(d["nhom_loai"].items(), key=lambda kv: kv[1].get("luc", ""), reverse=True)], "giai_doan": GIAI_DOAN, "bai_that": bai_da_dang_that(brain, d),
            "lich": d["lich"], "nhom_tim": [dict(x, danh_muc=(d["nhom_them"].get(x["link"]) or {}).get("danh_muc", ""), o_so=x["link"] in _so_link) for x in reversed(d["nhom_tim"][-300:])], "khach": list(reversed(d["khach"][-500:])),
            "xin_hom_nay": _dem_hom_nay(d, "xin"), "nhan_hom_nay": _dem_hom_nay(d, "nhan"),
            "binh_luan": list(reversed(d["binh_luan"][-400:])), "tl_hom_nay": _dem_bl_hom_nay(d), "nhom_da_dang": _bai_da_dang(brain, 7)}


def trang_thai_viec() -> dict:
    return {"loai": _viec["loai"], "dot": _viec["dot"], "buoc": _viec["buoc"], "nhom": _viec["nhom"], "dung": _viec["dung"],
            "nghi_con": max(0, int(_viec["nghi_den"] - time.time())) if _viec["nghi_den"] else 0,
            "kq_cuoi": _viec.get("kq_lay_nhom", ""), "tien_do": _viec.get("tien_do", ""),
            "bat_dau": _viec.get("bat_dau", 0) if _viec["loai"] else 0, "hang": [{k: v for k, v in x.items() if k != "bd"} | ({"da": int(time.time() - x["bd"])} if x.get("tt") == "dang" and x.get("bd") else {})
                                                                          for x in (_viec.get("hang") or [])] if _viec["loai"] else [],
            "uoc_con": _uoc_con(_doc_json()["cai_dat"]) if _viec["loai"] and _viec.get("hang") else 0,
            "viec_cuoi": _viec.get("viec_cuoi") or {}, "kh_them": _viec.get("kh_them", 0) if _viec["loai"] == "quet" else 0}


# ---------------------------------------------------------------- đường dẫn web
def gan(app, **deps) -> None:
    D.update(deps)
    trang = ROOT / "dashboard" / "tisa-hoi-nhom.html"

    def _loi(e, ma=400):
        return JSONResponse({"ok": False, "error": str(e)}, status_code=ma)

    def _loi_la(e):
        """Lỗi ngoài dự kiến: người dùng phải thấy lý do (trước đây chỉ hiện "Máy chủ trả lỗi 500"), sổ máy chủ ghi đủ để sửa."""
        import traceback
        print("[tisa_hoi_nhom] %s" % traceback.format_exc()[-1500:])
        if isinstance(e, PermissionError):
            return _loi("Máy không cho TISA đọc hoặc ghi tệp. Thường do phần mềm diệt virus, OneDrive hoặc Excel đang giữ tệp: anh thử lại sau vài giây.", 500)
        if isinstance(e, OSError):
            return _loi("Máy báo lỗi tệp hoặc ổ đĩa: %s. Anh xem ổ đĩa còn trống không rồi thử lại." % (e.strerror or type(e).__name__), 500)
        return _loi("TISA gặp lỗi lạ: %s: %s. Anh chụp dòng này gửi Học Viện TISA giúp." % (type(e).__name__, str(e)[:160]), 500)

    @app.get("/tisa-hoi-nhom/")
    async def _trang(request: Request):
        try:
            import tisa_trang_nhanh
            return tisa_trang_nhanh.tep(request, trang)
        except OSError:
            return HTMLResponse("Thiếu trang Hội nhóm", status_code=500)

    @app.get("/tisa-hoi-nhom/api/tong-quan")
    async def _tq():
        try:
            return await asyncio.to_thread(tong_quan)
        except ValueError as e:          # sổ đang bị chương trình khác giữ: báo đúng lý do, trang tự hỏi lại sau
            return _loi(e, 503)
        except Exception as e:  # noqa: BLE001
            return _loi_la(e)

    @app.get("/tisa-hoi-nhom/api/viec")
    async def _v(trang: str = "", an: int = 0):
        ra = {"ok": True, "viec": trang_thai_viec()}
        if trang:                       # trang còn mở: em Hân có việc cần bấm thì trang nhận qua đây (tisa_hoi_nhom_tay.py)
            import tisa_hoi_nhom_tay as TAY
            TAY.trang_goi(trang, bool(an))
            ra["tay"] = TAY.cho(trang)
        return ra

    async def _goi(fn, *a):
        try:
            return await asyncio.to_thread(fn, *a)
        except ValueError as e:
            return _loi(e)
        except Exception as e:  # noqa: BLE001
            return _loi_la(e)

    @app.post("/tisa-hoi-nhom/api/nhom/luu")
    async def _nl(request: Request):
        return await _goi(luu_nhom, await request.json())

    @app.post("/tisa-hoi-nhom/api/nhom/them")
    async def _nt(request: Request):
        y = await request.json()
        return await _goi(them_nhieu_nhom, y.get("van_ban", ""), y.get("chu_de", ""), "brain", str(y.get("danh_muc") or ""))

    @app.post("/tisa-hoi-nhom/api/nhom/vao-so")
    async def _nvs(request: Request):
        return await _goi(dua_vao_so, await request.json())

    @app.post("/tisa-hoi-nhom/api/danh-muc")
    async def _dm(request: Request):
        return await _goi(danh_muc, await request.json())

    @app.post("/tisa-hoi-nhom/api/nhom/xoa")
    async def _nx(request: Request):
        y = await request.json()
        return await _goi(xoa_nhom, y.get("links") or y.get("link_nhom", ""))

    @app.post("/tisa-hoi-nhom/api/nhom/khoi-phuc")
    async def _nkp(request: Request):
        y = await request.json()
        return await _goi(khoi_phuc_nhom, y.get("links") or y.get("link_nhom", ""))

    @app.post("/tisa-hoi-nhom/api/nhom/lay-da-tham-gia")
    async def _lay():
        try:
            return bat_lay_nhom()
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/bai/luu")
    async def _bl(request: Request):
        return await _goi(luu_bai, await request.json())

    @app.post("/tisa-hoi-nhom/api/bai/danh-muc")
    async def _bdm(request: Request):
        return await _goi(bai_danh_muc, await request.json())

    @app.post("/tisa-hoi-nhom/api/bai/xoa")
    async def _bx(request: Request):
        return await _goi(xoa_bai, (await request.json()).get("id", ""))

    @app.post("/tisa-hoi-nhom/api/bai/anh")
    async def _ba(request: Request):
        form = await request.form()
        f = form.get("tep")
        if f is None or not hasattr(f, "read"):
            return _loi("Thiếu tệp ảnh.")
        return await _goi(them_anh, str(form.get("id") or ""), f.filename or "anh.jpg", f.file)

    @app.post("/tisa-hoi-nhom/api/bai/bo-anh")
    async def _bba(request: Request):
        y = await request.json()
        return await _goi(bo_anh, y.get("id", ""), y.get("ten", ""))

    @app.get("/tisa-hoi-nhom/api/anh")
    async def _xa(bai: str = "", ten: str = ""):
        f = await asyncio.to_thread(tep_anh, bai, ten)
        if not f:
            return _loi("Không có ảnh.", 404)
        return FileResponse(str(f), headers={"cache-control": "private, max-age=3600"})

    @app.post("/tisa-hoi-nhom/api/bai/ai")
    async def _bai_ai(request: Request):
        try:
            return await ai_bien_the((await request.json()).get("id", ""))
        except ValueError as e:
            return _loi(e)
        except Exception as e:  # noqa: BLE001
            return _loi("AI chưa viết được: %s" % str(e)[:160], 502)

    @app.post("/tisa-hoi-nhom/api/dot/tao")
    async def _dt(request: Request):
        return await _goi(tao_dot, await request.json())

    @app.post("/tisa-hoi-nhom/api/dot/dang-that")
    async def _dthat(request: Request):
        try:
            return dang_that(str((await request.json()).get("id") or ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/dot/duyet-chay")
    async def _dc(request: Request):
        try:
            return duyet_chay((await request.json()).get("id", ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/dot/xoa")
    async def _dx(request: Request):
        return await _goi(xoa_dot, (await request.json()).get("id", ""))

    @app.post("/tisa-hoi-nhom/api/dung")
    async def _dg():
        return dung()

    @app.post("/tisa-hoi-nhom/api/cai-dat")
    async def _cd(request: Request):
        return await _goi(luu_cai_dat, await request.json())

    @app.post("/tisa-hoi-nhom/api/trinh-duyet")
    async def _td(request: Request):
        y = await request.json()
        try:
            r = _B().chon_ho_so(str(y.get("id") or ""))
        except Exception as e:  # noqa: BLE001
            return _loi(str(e)[:160])
        return r if isinstance(r, dict) else {"ok": True}

    @app.on_event("startup")
    async def _khoi_lich():
        asyncio.get_running_loop().create_task(_vong_lich())

    @app.post("/tisa-hoi-nhom/api/bai/thu-tu-anh")
    async def _tta(request: Request):
        y = await request.json()
        return await _goi(thu_tu_anh, str(y.get("id") or ""), y.get("ds") or [])

    @app.post("/tisa-hoi-nhom/api/bai/ai-viet-lai")
    async def _avl(request: Request):
        y = await request.json()
        try:
            return await ai_viet_lai(y.get("noi_dung", ""), y.get("yeu_cau", ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/dot/ai-ban-rieng")
    async def _abr(request: Request):
        try:
            return await ai_ban_rieng_dot(str((await request.json()).get("id") or ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/dot/sua-ban")
    async def _sbr(request: Request):
        y = await request.json()
        return await _goi(sua_ban_rieng, str(y.get("id") or ""), str(y.get("link") or ""), str(y.get("noi_dung") or ""))

    @app.get("/tisa-hoi-nhom/api/tai-khoan")
    async def _tkds():
        try:
            return await asyncio.to_thread(ds_tai_khoan)      # dò từng trình duyệt mất tới 0,6 giây mỗi cái trên Windows: không để cả máy chủ đứng chờ
        except Exception as e:  # noqa: BLE001
            return _loi(e, 500)

    @app.get("/tisa-hoi-nhom/api/tai-khoan/chrome")
    async def _tkch():
        try:
            return {"ok": True, "ds": _B().nguon_chrome(), "da_them": {x["thu_muc_chrome"]: x["id"] for x in _B().ds_ho_so() if x.get("thu_muc_chrome")}}
        except Exception as e:  # noqa: BLE001
            return _loi(e, 500)

    @app.post("/tisa-hoi-nhom/api/tai-khoan/tao")
    async def _tktao(request: Request):
        y = await request.json()
        B = _B()
        if y.get("nguon") and y.get("thu_muc"):
            r = await B.nhap_chrome(str(y["nguon"]), str(y["thu_muc"]), str(y.get("ten") or ""))
        else:
            r = B.tao_ho_so(str(y.get("ten") or "Facebook"))
        if not r.get("ok"):
            return _loi(r.get("loi") or "Không tạo được.")
        return r

    @app.post("/tisa-hoi-nhom/api/tai-khoan/doi-ten")
    async def _tkdt(request: Request):
        y = await request.json()
        r = _B().doi_ten_ho_so(str(y.get("id") or ""), str(y.get("ten") or ""))
        return r if r.get("ok") else _loi(r.get("loi") or "Không đổi được tên.")

    @app.post("/tisa-hoi-nhom/api/tai-khoan/kiem")
    async def _tkk(request: Request):
        try:
            return await kiem_fb(str((await request.json()).get("id") or ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/tai-khoan/dung-chrome")
    async def _tkdc(request: Request):
        try:
            return await dung_ho_so_chrome(str((await request.json()).get("thu_muc") or ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/tai-khoan/xoa")
    async def _tkxoa(request: Request):
        try:
            return await xoa_tai_khoan(str((await request.json()).get("id") or ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/tai-khoan/ngam")
    async def _tkngam(request: Request):
        try:
            y = await request.json()
            return await dat_ngam(str(y.get("id") or ""), bool(y.get("bat")))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/tai-khoan/mo")
    async def _tkmo(request: Request):
        try:
            return await mo_tai_khoan(str((await request.json()).get("id") or ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/binh-luan/quet")
    async def _blq(request: Request):
        try:
            return bat_quet_bl(await request.json())
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/binh-luan/sua")
    async def _bls(request: Request):
        return await _goi(sua_bl, await request.json())

    @app.post("/tisa-hoi-nhom/api/binh-luan/tra-loi")
    async def _bltl(request: Request):
        try:
            return bat_tra_loi(await request.json())
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/goi-y-nhom")
    async def _gyn(request: Request):
        y = await request.json()
        return await _goi(goi_y_nhom, str(y.get("loc") or ""), int(y.get("so") or 0), "brain", y.get("chon") or None)

    @app.post("/tisa-hoi-nhom/api/lich/luu")
    async def _ll(request: Request):
        return await _goi(luu_lich, await request.json())

    @app.post("/tisa-hoi-nhom/api/lich/xoa")
    async def _lx(request: Request):
        return await _goi(xoa_lich, (await request.json()).get("id", ""))

    @app.post("/tisa-hoi-nhom/api/tim-nhom")
    async def _tn(request: Request):
        y = await request.json()
        try:
            return bat_tim_nhom(y.get("tu_khoa", ""), y.get("so") or 30, y.get("danh_muc") or "")
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/tim-nhom/sua")
    async def _tns(request: Request):
        y = await request.json()
        return await _goi(sua_nhom_tim, y.get("link", ""), y.get("tt", ""))

    @app.post("/tisa-hoi-nhom/api/xin-vao/kiem-lai")
    async def _xvkl(request: Request):
        try:
            y = await request.json()
            return bat_kiem_lai_xin(y.get("nhom") or [], "brain")
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/xin-vao")
    async def _xv(request: Request):
        try:
            y = await request.json()
            return bat_xin_vao(y.get("nhom") or [], "brain", str(y.get("danh_muc") or ""))
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/quet")
    async def _qk(request: Request):
        try:
            return bat_quet(await request.json())
        except ValueError as e:
            return _loi(e)

    @app.post("/tisa-hoi-nhom/api/khach/ai-soan")
    async def _khsoan(request: Request):
        y = await request.json()
        try:
            n = await _ai_soan_tin([str(i) for i in (y.get("ids") or [])][:40], str(y.get("muc_tieu") or "")[:300])
            return {"ok": True, "so": n}
        except ValueError as e:
            return _loi(e)
        except Exception as e:  # noqa: BLE001
            return _loi("AI chưa soạn được: %s" % str(e)[:160], 500)

    @app.post("/tisa-hoi-nhom/api/khach/sua")
    async def _ks(request: Request):
        return await _goi(sua_khach, await request.json())

    @app.post("/tisa-hoi-nhom/api/nhan-tin")
    async def _nt2(request: Request):
        try:
            return bat_nhan_tin(await request.json())
        except ValueError as e:
            return _loi(e)

    @app.get("/tisa-hoi-nhom/api/khach.csv")
    async def _kcsv():
        from fastapi.responses import Response
        return Response(await asyncio.to_thread(xuat_khach_csv), media_type="text/csv; charset=utf-8",
                        headers={"content-disposition": 'attachment; filename="khach-tiem-nang.csv"'})

    @app.get("/tisa-hoi-nhom/api/anh-chup")
    async def _ac(f: str = ""):
        B = _B()
        p = (B.ANH / Path(str(f)).name)
        if not p.is_file() or p.suffix.lower() != ".jpg":
            return _loi("Không có ảnh.", 404)
        return FileResponse(str(p))
