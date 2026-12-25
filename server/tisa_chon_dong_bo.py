"""Chọn phần nào của bộ não đi theo giữa các máy (V5.13).

Chủ 25/12/2026: "máy window tải lên quá nhiều file... cái nào mặc định thì phải có, còn những cái khác người dùng có quyền chọn có tải lên hay
không để đỡ mất thời gian, mà đồng bộ sau từ từ". Từ bản này:
  - Phần BẮT BUỘC (cộng sự, trí nhớ, hồ sơ, lịch, kỹ năng) luôn đi, và đi thẳng trong gói thêm máy (tisa_them_may) chứ không chờ lên Trạm từng tệp.
  - Phần TỰ CHỌN có ô tick. Bỏ tick thì máy này không gửi, không nhận, KHÔNG xóa gì ở đâu cả. Tick lại thì gửi và nhận bù.
  - Lựa chọn là của CẢ NHÓM: đổi ở máy nào thì các máy khác theo (đi qua Trạm như một tệp cấu hình đã mã hóa, bản đổi sau cùng thắng).
  - Chưa từng chọn thì mọi phần đều đi như cũ. Lúc bật Nhiều máy lần đầu, phần tự chọn quá nặng được bỏ tick sẵn.
"""
from __future__ import annotations

import json
import re
import threading
import time
import urllib.parse

import tisa_nhieu_may as nm

TEP = nm.NM / "chon-dong-bo.json"          # {"bo": [...], "luc": lúc đổi, "da_day": lúc đã gửi lên Trạm, "moi_bat": [nhóm vừa tick lại, chờ quét lại]}
TREN_TRAM = nm.TIEN_TO_CAU_HINH + "chon-dong-bo.json"
NANG_TEP, NANG_BYTE = 3000, 300 * 1024 * 1024      # phần tự chọn vượt mức này thì bỏ tick sẵn khi bật lần đầu
NHOM = (
    {"k": "cong_su", "ten": "Cộng sự, trí nhớ, hồ sơ, lịch", "bat_buoc": True},
    {"k": "ky_nang", "ten": "Kỹ năng", "bat_buoc": True},
    {"k": "cai_dat", "ten": "Khóa API, kết nối, khách hàng, cài đặt", "bat_buoc": True},
    {"k": "chat", "ten": "Lịch sử chat", "y": "Chép một lần lúc thêm máy, sau đó mỗi máy chat riêng"},
    {"k": "tep_chat", "ten": "Ảnh, tệp gửi trong chat", "y": "Từng tệp dưới 1 MB"},
    {"k": "tai_lieu", "ten": "Ghi chú, tài liệu, dự án khác", "y": ""},
    {"k": "ket_qua", "ten": "Kết quả đã làm", "y": "Bài viết, ảnh, báo cáo, trang web cộng sự đã làm"},
)
TU_CHON = tuple(x["k"] for x in NHOM if not x.get("bat_buoc"))

_RE_SO = re.compile(r"^\d+\s*[-_.]?\s*")
_KET_QUA = {"04-ket-qua", "03 - ket qua", "ket-qua", "ket qua", "output", "outputs", "exports", "drafts"}
_KY_NANG = {"skills", "ky-nang", "tools"}
_CONG_SU = {"agents", "memory", "wiki", "tisa", "workflows", ".agent", "cong-ty", "ban-giao", "media-tu-van", "van phong ai", "dashboard",
            "daily log", "weekly log", "monthly log", "future log", "ho-so", "ho so", "kien-thuc", "kien thuc"}
_khoa = threading.Lock()
_dem = {}


def nhom_cua(remote: str) -> str:
    """Đường dẫn trong bộ não ("<tên bộ não>/agents/...") thuộc nhóm nào."""
    p = [x.lower() for x in remote.split("/")][1:]
    if len(p) <= 1 or nm._ham_gop(remote):
        return "cong_su"                                   # tệp lẻ ở gốc (AGENTS.md, CLAUDE.md...), sổ lịch, sổ hội nhóm
    dau = _RE_SO.sub("", p[0])
    if dau in _KY_NANG:
        return "ky_nang"
    if any(x in _KET_QUA for x in p[:-1]):
        return "ket_qua"
    if dau in _CONG_SU:
        return "cong_su"
    if re.fullmatch(r"attachments?", dau):
        return "tep_chat"
    return "tai_lieu"


def _doc() -> dict:
    d = nm._doc(TEP, {})
    return d if isinstance(d, dict) else {}


def _sach(bo) -> list:
    return [k for k in TU_CHON if k in set(bo or [])]


def bo() -> set:
    """Các nhóm đang KHÔNG đi theo."""
    return set(_sach(_doc().get("bo")))


def dau_hieu() -> float:
    """Đổi khác nghĩa là lựa chọn vừa đổi: việc gửi, nhận đang chạy dừng lại để làm theo lựa chọn mới."""
    return float(_doc().get("luc") or 0)


def di(remote: str, bo_nhom: set) -> bool:
    return not bo_nhom or nhom_cua(remote) not in bo_nhom


def dat(bo_moi, luc: float = 0) -> dict:
    """Ghi lựa chọn. `luc` có khi nhận từ máy khác."""
    with _khoa:
        d = _doc()
        cu, moi = set(_sach(d.get("bo"))), set(_sach(bo_moi))
        d["moi_bat"] = sorted((set(d.get("moi_bat") or []) | (cu - moi)) - moi)
        d.update(bo=_sach(moi), luc=luc or max(time.time(), float(d.get("luc") or 0) + 1))      # đồng hồ hai máy lệch nhau thì lần đổi sau vẫn thắng
        if luc:
            d["da_day"] = luc
        nm._ghi(TEP, d)
    nm.nhat_ky("chon_dong_bo", bo=d["bo"], tu_may_khac=bool(luc))
    return {"bo": d["bo"]}


def lay_moi_bat() -> set:
    """Nhóm vừa được tick lại: vòng đồng bộ phải xem lại từ đầu danh sách của Trạm."""
    return set(_doc().get("moi_bat") or [])


def xong_moi_bat(ds) -> None:
    with _khoa:
        d = _doc()
        d["moi_bat"] = sorted(set(d.get("moi_bat") or []) - set(ds))
        nm._ghi(TEP, d)


# ================================================================ đi qua Trạm
def day(khoa: bytes, goc: dict) -> bool:
    d = _doc()
    if not d.get("luc") or float(d.get("da_day") or 0) >= float(d["luc"]):
        return False
    noi = json.dumps({"bo": _sach(d.get("bo")), "luc": d["luc"]}).encode()
    b = nm.dau_tep(khoa, noi)
    gui = lambda g: nm._goi("PUT", "/tep?" + urllib.parse.urlencode({"duong_dan": TREN_TRAM, "bam": b, "goc": g}), raw=nm.ma_hoa(khoa, noi, b"tep"), cho=60)
    try:
        gui(goc.get(TREN_TRAM, ""))
    except nm.LoiTram as e:
        if e.ma != 409:
            raise
        gui((e.d or {}).get("bam_tram", ""))
    goc[TREN_TRAM] = b
    with _khoa:
        d2 = _doc()
        d2["da_day"] = d["luc"]
        nm._ghi(TEP, d2)
    return True


def nhan(khoa: bytes, r: dict, goc: dict) -> bool:
    """Lựa chọn của máy khác vừa về. Trả True nếu lựa chọn ở máy này đổi theo."""
    if r.get("xoa") or goc.get(TREN_TRAM) == r["bam"]:
        return False
    d = json.loads(nm.giai_ma(khoa, nm._tai_noi_dung(r["bam"]), b"tep").decode())
    goc[TREN_TRAM] = r["bam"]
    if float(d.get("luc") or 0) <= dau_hieu():
        return False
    doi = set(_sach(d.get("bo"))) != bo()
    dat(d.get("bo"), float(d["luc"]))
    return doi


# ================================================================ số liệu cho trang
def dem(moi: bool = False) -> dict:
    """{nhóm: [số tệp, dung lượng]} của máy này. Nhớ 5 phút vì phải đi hết cây thư mục."""
    if not moi and _dem and time.time() - _dem["luc"] < 300:
        return _dem["so"]
    so = {x["k"]: [0, 0] for x in NHOM}
    for rel, (_, size, _mt) in nm.quet_nao().items():
        x = so[nhom_cua(rel)]
        x[0] += 1
        x[1] += size
    try:
        so["chat"][1] = (nm.STATE_DIR / "conversations.db").stat().st_size
    except OSError:
        pass
    _dem.update(luc=time.time(), so=so)
    return so


def nang(so: dict) -> list:
    return [k for k in TU_CHON if so[k][0] > NANG_TEP or so[k][1] > NANG_BYTE]


def cho_trang() -> dict:
    so, d = dem(), _doc()
    da_chon = bool(d.get("luc")) or nm.dang_bat()
    tat = bo() if da_chon else set(nang(so))
    return {"ok": True, "nhom": [{**x, "chon": x["k"] not in tat, "so_tep": so[x["k"]][0], "dung_luong": so[x["k"]][1], "nang": x["k"] in nang(so)}
                                 for x in NHOM]}


def khi_bat() -> None:
    """Bật Nhiều máy lần đầu mà chưa chọn gì: bỏ tick sẵn phần tự chọn quá nặng."""
    if not _doc().get("luc"):
        dat(nang(dem(True)))
