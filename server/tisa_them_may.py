"""tisa_them_may.py - Thêm một máy phụ bằng MỘT lệnh, và bật Nhiều máy bằng MỘT nút (V5.11, chủ 25/12/2026).

Chủ: "làm sao nó đơn giản nhanh chóng nhất có thể để thêm 1 máy làm máy phụ nữa... các ít bước càng tốt và bấm vô là nó tự làm tự triển khai".

Trước đây: cài TISA BOT ở máy phụ, vào Nhiều máy, chọn máy phụ, tạo dòng ghép ở máy chính (gõ mật khẩu bộ não, chờ đóng cả gói), chép sang, gõ mật
khẩu lần nữa. Gói mang cả bộ não và mọi thứ trong thư mục cài, máy của chủ là 33 GB.

Giờ:
  1. Máy chính bấm Thêm máy: có ngay một lệnh. Lệnh mang địa chỉ Trạm, mã ghép dùng một lần (15 phút) và một khóa chỉ dùng cho lần ghép này.
  2. Máy mới dán lệnh: tự cài TISA BOT (có rồi thì cập nhật), tự ghép, tự nhận, tự mở TISA BOT. Không gõ mật khẩu nào.
Trong lúc đó máy chính đóng GÓI NHẸ (cài đặt, khóa API, kết nối, tin nhắn; của chủ khoảng 230 MB) gửi lên Trạm. Bộ não không nằm trong gói: máy mới
kéo thẳng từ Trạm bằng nhiều luồng, thứ cần dùng trước (cộng sự, kỹ năng, trí nhớ, wiki) về trước, kết quả cũ về sau.

Khóa bộ não đi trong ĐUÔI NIÊM PHONG của gói, khóa bằng khóa của lần ghép. Trạm chỉ thấy mã ghép, không bao giờ thấy khóa đó, nên cầm được cả gói lẫn
Trạm vẫn không mở được. Máy mới không cần biết mật khẩu bộ não.

Mã Trạm (tram/tram-tisa.js) KHÔNG đổi: Trạm đã dựng từ trước dùng được luôn, không phải dựng lại."""
from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import secrets
import shutil
import struct
import threading
import time
import urllib.parse
from pathlib import Path

import tisa_chuyen_may as cm
import tisa_nhieu_may as nm

try:    # cấp module: FastAPI đọc chú thích kiểu dạng chuỗi theo tên toàn cục
    from fastapi import Request
except Exception:  # noqa: BLE001
    Request = None

LOI_MOI = nm.NM / "loi-moi.json"         # máy chính: lời mời đang mở
CHO_GHEP = nm.NM / "cho-ghep.json"       # máy mới: đã dùng mã, chờ nhận cài đặt (lệnh cài ghi tệp này)
TU_GOI = nm.NM / "tu-goi.json"           # máy mới: các tệp bộ não đến cùng gói
THE_VAO = nm.NM / "the-vao.json"         # máy mới: thẻ vào thẳng một lần
CHU_CAI = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
DAI_KHOA = 26                            # 26 ký tự trong 31 chữ: gần 129 bit
HAN_MOI = 15 * 60                        # bằng hạn mã ghép của Trạm
DAU_DUOI = b"TISAMOI1"
LUONG_KEO = 32                           # tệp nhỏ: kéo nhiều luồng (đo 25/12: 8 luồng 14 tệp/giây, 24 luồng 53, 48 luồng 100)
LUONG_KEO_TO = 4                         # tệp từ 3 MB: ít luồng để không ăn hết bộ nhớ
TEP_TO = 3 * 1024 * 1024
CHO_DAT = 30 * 60
NAO_NHO = 300 * 1024                     # (V5.13) cộng sự, trí nhớ, kỹ năng: tệp tới mức này đi thẳng trong gói, to hơn thì về sau qua Trạm

_moi = {}            # trạng thái đóng gói của lời mời (không ghi khóa)
_tu_thu = {}         # {tên gói: số lần tự gửi lại}
_nhan = {}           # trạng thái nhận trên máy mới
_bat = {}            # trạng thái nút Bật Nhiều máy
_khoa_moi_lock = threading.Lock()


# ================================================================ gói nhẹ
_BO_TRANG_THAI = {"accounts", "trinh-duyet", "local-ear", "nhieu-may", "chuyen-may", "sao-luu", "video", "kich_hoat", "tai-khoan",
                  "cat-khi-cap-nhat", "bin", "branding-cache", "thung-rac-tisa", "temp", ".khoi-phuc-cho", "logs", "packs-staging"}
_BO_THU_MUC = {"node_modules", ".git", "_npx", "_cacache", "_logs", ".npm", "code cache", "gpucache", "service worker", "cache", "thung-rac"}
_BO_TEP = {"usage_index.db", "memory_index.db"}        # dựng lại được từ dữ liệu còn lại
_RE_BAN_CU_TM = re.compile(r"(^|[._-])(sao-luu|truoc-)", re.I)
_RE_BAN_CU_TEP = re.compile(r"\.(bak|orig|sao-luu|truoc)([-.]|$)|\.hong$", re.I)
_DUOI_NANG = (".mp4", ".mov", ".mkv", ".webm", ".avi", ".wav", ".mp3", ".m4a", ".zip", ".tar", ".gz", ".tgz", ".dmg", ".pkg", ".exe", ".psd",
              ".onnx", ".safetensors", ".pt")
_NANG_CHU, _NANG_KHAC, _NANG_PT = 60 * 1024 * 1024, 5 * 1024 * 1024, 300 * 1024


def vao_goi_nhe(ten: str, kich_thuoc: int) -> bool:
    """Tệp này có đi cùng máy mới không. `ten` là tên trong gói Chuyển máy. Bộ não: chỉ phần cần dùng ngay (cộng sự, trí nhớ, kỹ năng, tệp nhỏ)
    đi trong gói, để máy chính không phải đưa từng tệp lên Trạm xong mới thêm được máy; phần còn lại máy mới nhận sau qua Trạm.
    Bỏ: video, sao lưu, hồ sơ trình duyệt, bản cũ, thứ dựng lại được, thư mục riêng của anh/chị để trong thư mục cài (web, video...)."""
    dau, _, rel = ten.partition("/")
    if not rel:
        return False
    if dau == "bo-nao":
        rel = nm._nfc(rel)
        return kich_thuoc <= NAO_NHO and uu_tien(rel) <= 1 and nm._duoc_dong_bo(rel, kich_thuoc)
    phan = rel.split("/")
    f = phan[-1].lower()
    if dau == "goc" and phan[0] not in (".env", "_mcp"):
        return False
    if dau == "trang-thai" and len(phan) > 1 and (phan[0].lower() in _BO_TRANG_THAI or _RE_BAN_CU_TM.search(phan[0])):
        return False
    if any(x.lower() in _BO_THU_MUC for x in phan[:-1]) or f in _BO_TEP or _RE_BAN_CU_TEP.search(f):
        return False
    if f.endswith(cm.DUOI_SQLITE):
        return True                                    # tin nhắn, khách hàng, bảng việc: không bao giờ bỏ vì nặng
    if f.endswith(_DUOI_NANG):
        return kich_thuoc <= _NANG_PT
    return kich_thuoc <= (_NANG_CHU if f.endswith(cm.DUOI_CHU + cm.DUOI_MA_NGUON) or f.startswith(".") else _NANG_KHAC)


# ================================================================ đuôi niêm phong
def _khoa_duoi(khoa_moi: str) -> bytes:
    return hashlib.sha256(b"tisa-nm-moi:" + khoa_moi.encode()).digest()


def dong_duoi(khoa_moi: str, d: dict) -> bytes:
    ct = nm.ma_hoa(_khoa_duoi(khoa_moi), json.dumps(d, ensure_ascii=False).encode(), b"duoi")
    return ct + struct.pack(">I", len(ct)) + DAU_DUOI


def doc_duoi(tep: Path, khoa_moi: str) -> dict:
    """Đọc phần đuôi máy chính gắn vào gói. Sai khóa, tệp cụt hay bị sửa đều ném lỗi."""
    loi = ValueError("Gói cài đặt tải về chưa đủ hoặc không đúng lệnh này. Lấy lệnh mới ở máy chính rồi chạy lại.")
    try:
        with open(tep, "rb") as f:
            f.seek(-(4 + len(DAU_DUOI)), os.SEEK_END)
            cuoi = f.read()
            if cuoi[4:] != DAU_DUOI:
                raise loi
            n = struct.unpack(">I", cuoi[:4])[0]
            if not 0 < n < 1024 * 1024:
                raise loi
            f.seek(-(4 + len(DAU_DUOI) + n), os.SEEK_END)
            ct = f.read(n)
        return json.loads(nm.giai_ma(_khoa_duoi(khoa_moi), ct, b"duoi").decode())
    except ValueError:
        raise
    except Exception as e:  # noqa: BLE001 - InvalidTag, OSError
        raise loi from e


# ================================================================ lời mời (máy chính)
_RE_MOI = re.compile(r"(https?://[A-Za-z0-9.:-]+)/?#([A-Za-z0-9]{8})\.([A-Z0-9]{%d})(?![A-Za-z0-9])" % DAI_KHOA)


def tach_loi_moi(chu: str):
    """Tìm lời mời trong chuỗi dán vào (nguyên cả lệnh cũng được): (trạm, mã, khóa). Không có thì None."""
    m = _RE_MOI.search(str(chu or ""))
    return (nm.chuan_tram(m.group(1)), m.group(2).upper(), m.group(3)) if m else None


def dong_moi(m: dict) -> str:
    return "%s#%s.%s" % (nm.cau_hinh().get("tram"), m["ma"], nm._giai_may(m["khoa"]))


def nguon_cai() -> str:
    """Nơi máy mới lấy lệnh cài: cùng kho GitHub với máy này. Biến TISA_NGUON_CAI chỉ để thử."""
    n = os.getenv("TISA_NGUON_CAI", "").strip().rstrip("/")
    return n or "https://raw.githubusercontent.com/%s/main/packaging" % nm.kho_ma_nguon()


def lenh(dong: str) -> dict:
    """Lệnh dán vào máy mới. Bản Windows không dùng dấu $ nên dán vào Command Prompt hay PowerShell đều chạy."""
    n = nguon_cai()
    return {"mac": "curl -fsSL %s/macos/them-may.sh | bash -s -- '%s'" % (n, dong),
            "win": "powershell -NoProfile -ExecutionPolicy Bypass -Command \"& ([scriptblock]::Create((irm %s/windows/them-may.ps1))) '%s'\"" % (n, dong)}


def _con_han(m) -> bool:
    return bool(m) and not m.get("may_moi") and time.time() < float(m.get("het") or 0) - 60


def tao_loi_moi() -> dict:
    """Bấm Thêm máy. Trả lệnh NGAY, phần đóng gói chạy ở luồng nền. Bấm lại khi lệnh còn hạn thì trả lại đúng lệnh đó."""
    if not nm.dang_bat():
        raise ValueError("Máy này chưa bật Nhiều máy.")
    with _khoa_moi_lock:
        m = nm._doc(LOI_MOI, {}) or {}
        import tisa_chon_dong_bo as chon
        khong_chat = "chat" in chon.bo()
        dung_tiep = _con_han(m) and float(m["het"]) - time.time() > 180 and bool(m.get("khong_chat")) == khong_chat      # đổi ý về lịch sử chat thì gói lại
        if _dang_loi(m) and (dung_tiep or m.get("may_moi")):
            _chay_dong_goi()                                         # Thử lại: máy mới chỉ chờ đúng gói này, lệnh đã đưa cũng gắn với nó
            return trang_thai_moi()
        if dung_tiep:
            return trang_thai_moi()
        if m.get("goi") and not m.get("may_moi"):
            _xoa_goi(m["goi"])                                       # lệnh cũ không ai dùng: bỏ gói đi, không để trên Trạm
        d = nm._goi("POST", "/goi/bat-dau", {})
        g = nm._goi("POST", "/ma-ghep", {"goi": d["ten"]})
        khoa = "".join(secrets.choice(CHU_CAI) for _ in range(DAI_KHOA))
        m = {"ma": g["ma"], "het": time.time() + HAN_MOI, "luc": time.time(), "goi": d["ten"], "upload_id": d["upload_id"],
             "khoa": nm._ma_hoa_may(khoa), "da_co": [x["id"] for x in ((nm._tt.get("nhip") or {}).get("may") or [])], "xong_goi": False,
             "khong_chat": khong_chat}
        nm._ghi(LOI_MOI, m)
    nm.nhat_ky("moi_may_moi", goi=d["ten"])
    _chay_dong_goi()
    return trang_thai_moi()


def _dang_loi(m: dict) -> bool:
    """Gói của lời mời này gửi lỗi và còn gửi lại được."""
    return bool(m.get("goi")) and not m.get("xong_goi") and _moi.get("goi") == m["goi"] and _moi.get("gd") == "loi" and bool(nm._giai_may(m.get("khoa") or ""))


def _co_goi(ten: str) -> bool:
    """Gói đã nằm đủ trên Trạm chưa. Lần trước có khi gửi xong rồi mới mất mạng, chưa kịp nghe Trạm trả lời."""
    try:
        with nm._goi("GET", "/goi?ten=" + urllib.parse.quote(ten), tra_tho=True, cho=30):
            return True
    except nm.LoiTram:
        return False


def _chay_dong_goi() -> None:
    m = nm._doc(LOI_MOI, {}) or {}
    if not m.get("goi") or m.get("xong_goi") or (_moi.get("dang_chay") and _moi.get("goi") == m["goi"]):
        return
    _moi.clear()
    _moi.update(goi=m["goi"], gd="dong_goi", phan_tram=0, chu="Đang gom cộng sự, kỹ năng, khóa API, kết nối...", loi="", dang_chay=True)

    def bao(gd, pt, chu):
        if _moi.get("goi") == m["goi"]:
            _moi.update(gd=gd, phan_tram=int(pt), chu=chu)

    def chay():
        try:
            _dong_goi_nhe(m, bao)
            c = nm._doc(LOI_MOI, {}) or {}
            if c.get("goi") == m["goi"]:
                c["xong_goi"] = True
                nm._ghi(LOI_MOI, c)
            if _moi.get("goi") == m["goi"]:
                _moi.update(gd="xong", phan_tram=100, chu="Đã gửi xong sang máy mới", dang_chay=False)
        except Exception as e:  # noqa: BLE001
            nm.nhat_ky("loi_goi_nhe", loi=f"{type(e).__name__}: {e}"[:300])
            if _moi.get("goi") == m["goi"]:
                _moi.update(gd="loi", loi=str(e)[:300], dang_chay=False, luc_loi=time.time())
    threading.Thread(target=chay, name="tisa-nm-goi-nhe", daemon=True).start()


def _dong_goi_nhe(m: dict, bao) -> None:
    """(V5.13) Không đợi bộ não lên Trạm nữa. Phần cần dùng ngay nằm trong gói; phần còn lại vòng đồng bộ gửi ở chế độ nền, nhường mạng cho gói này."""
    nm._tt["nhuong"] = True
    try:
        _dong_goi_nhe_lam(m, bao)
    finally:
        nm._tt.pop("nhuong", None)
        nm._thuc.set()


def _dong_goi_nhe_lam(m: dict, bao) -> None:
    import tisa_chon_dong_bo as chon
    khoa = nm._giai_may(m["khoa"])
    if not khoa:
        raise ValueError("Không đọc lại được lời mời. Bấm Thêm máy lần nữa để lấy lệnh mới.")
    if _co_goi(m["goi"]):
        return
    cm.VIEC.mkdir(parents=True, exist_ok=True)
    tep = cm.VIEC / f"goi-nhe-{secrets.token_hex(4)}.tisapack"
    try:
        khong_chat = bool(m.get("khong_chat"))
        kq = cm.dong_goi(khoa, tep, bao=lambda pt, chu: bao("dong_goi", pt * 0.4, "Đang gom cộng sự, kỹ năng, khóa API, kết nối..."),
                         loc=lambda ten, k: vao_goi_nhe(ten, k) and not (khong_chat and ten == "trang-thai/conversations.db"))
        c = nm.cau_hinh()
        duoi = {"tram": c["tram"], "muoi": c.get("muoi") or "", "mau_kiem": c.get("mau_kiem") or "", "ban": cm._ban(), "tu_may": nm.ten_may(),
                "khoa_nao": base64.b64encode(nm._khoa_nao()).decode(), "kich_hoat": _kich_hoat_cua_nhom(),
                "chon": {"bo": sorted(chon.bo()), "luc": chon.dau_hieu()}}
        with open(tep, "ab") as f:
            f.write(dong_duoi(khoa, duoi))
        nm.nhat_ky("goi_nhe", so_tep=kq.get("so_tep"), dung_luong=tep.stat().st_size)
        nm._tai_goi_len(tep, lambda pt, chu: bao("gui", 40 + pt * 0.6, "Đang gửi sang máy mới, %d%%" % pt), m["goi"], m["upload_id"])
    finally:
        for p in (tep, Path(str(tep) + ".dang-tao")):
            try:
                p.unlink()
            except OSError:
                pass


def _kich_hoat_cua_nhom() -> dict:
    """Máy phụ dùng theo kích hoạt của máy chính. Máy cấp mã của chủ: cả nhóm dùng được. Máy học viên: máy phụ tự đăng ký bằng thông tin đã điền
    ở máy chính, vẫn theo luật tối đa 2 máy của máy chủ cấp mã."""
    try:
        import tisa_kich_hoat as kh
        if kh.la_may_chu() or kh.trong_nhom_chu():
            return {"nhom_chu": True}
        tt = kh.trang_thai_may().get("thong_tin") or {}
        return {"thong_tin": {k: str(tt.get(k) or "") for k in ("ten", "sdt", "email", "khoa", "nguon", "nghe")}} if tt.get("sdt") else {}
    except Exception:  # noqa: BLE001
        return {}


def luat_so_may() -> dict:
    """Cho trang nói trước: học viên mở bằng số điện thoại hoặc mã thì mỗi người dùng 2 máy, máy thứ ba phải chờ Admin. Máy của chủ và máy
    dùng tài khoản tisaagent.com không theo luật này nên trả {}. tu_mo = máy mới tự mở được, không thì nhập lại mã Admin đã gửi."""
    try:
        import tisa_kich_hoat as kh
        import tisa_tai_khoan as tk
        if not kh.cau_hinh()["bat"] or kh.la_may_chu() or kh.trong_nhom_chu() or tk.da_noi() or not kh.mo_cach_cu():
            return {}
        return {"toi_da": kh.SO_MAY, "tu_mo": bool((kh.trang_thai_may().get("thong_tin") or {}).get("sdt"))}
    except Exception:  # noqa: BLE001
        return {}


def _xoa_goi(ten: str) -> None:
    try:
        nm._goi("POST", "/goi/xoa", {"ten": ten}, cho=20)
    except nm.LoiTram:
        pass


def canh_loi_moi() -> None:
    """Sau mỗi nhịp ở máy chính: máy nào vừa ghép bằng lời mời này, dọn gói khi xong hoặc khi lệnh hết hạn mà không ai dùng."""
    with _khoa_moi_lock:
        m = nm._doc(LOI_MOI, {}) or {}
        if not m:
            return
        may = {x["id"]: x for x in ((nm._tt.get("nhip") or {}).get("may") or [])}
        t = time.time()
        if not m.get("may_moi"):
            moi = [x for i, x in may.items() if i not in (m.get("da_co") or []) and i != nm.cau_hinh().get("may_id")]
            if moi:
                m["may_moi"] = moi[-1]["id"]
                nm._ghi(LOI_MOI, m)
                nm.nhat_ky("may_moi_da_ghep", may=moi[-1].get("ten"))
            elif t > float(m.get("het") or 0) + 90:
                _bo_loi_moi(m)
            else:
                _tu_gui_lai(m, t)
            return
        x = may.get(m["may_moi"])
        if x is not None and _dang_loi(m):
            if "bộ não" in str(x.get("ban") or "") or (x.get("ban") and not dang_lam(x) and x.get("dang_bat")):
                m["xong_goi"] = True                                 # máy mới đã nhận gói rồi, lỗi chỉ là máy này không nghe được câu trả lời
                nm._ghi(LOI_MOI, m)
                _moi.update(gd="xong", phan_tram=100, chu="Đã gửi xong sang máy mới", loi="", dang_chay=False)
            else:
                _tu_gui_lai(m, t)
        if x is None or t - float(m["luc"]) > 86400:
            _bo_loi_moi(m)
        elif not dang_lam(x) and x.get("dang_bat"):
            if not m.get("luc_xong"):
                m["luc_xong"] = t
                nm._ghi(LOI_MOI, m)
            elif t - m["luc_xong"] > 600:
                _bo_loi_moi(m)
        elif m.get("luc_xong"):
            m.pop("luc_xong")
            nm._ghi(LOI_MOI, m)


def _tu_gui_lai(m: dict, t: float) -> None:
    """Có mạng lại (vừa nhịp được) thì tự gửi tiếp, không đợi ai bấm Thử lại."""
    if _dang_loi(m) and t - float(_moi.get("luc_loi") or t) > 45 and _tu_thu.get(m["goi"], 0) < 10:
        _tu_thu[m["goi"]] = _tu_thu.get(m["goi"], 0) + 1
        _chay_dong_goi()


def _bo_loi_moi(m: dict) -> None:
    _xoa_goi(m.get("goi") or "")
    try:
        LOI_MOI.unlink()
    except OSError:
        pass
    if _moi.get("goi") == m.get("goi"):
        _moi.clear()


def huy_loi_moi() -> None:
    with _khoa_moi_lock:
        m = nm._doc(LOI_MOI, {}) or {}
        if m and not m.get("may_moi"):
            _bo_loi_moi(m)


def dang_lam(may: dict) -> bool:
    """Máy đang cài hoặc đang nhận dữ liệu báo tiến độ trong ô phiên bản của nhịp ("Đang nhận bộ não 45%")."""
    return str(may.get("ban") or "").startswith("Đang")


def trang_thai_moi() -> dict:
    m = nm._doc(LOI_MOI, {}) or {}
    if not m:
        return {}
    ra = {"het": m.get("het"), "may_moi": m.get("may_moi") or "", "con_han": _con_han(m), "xong_goi": bool(m.get("xong_goi")),
          "goi": {k: _moi.get(k) for k in ("gd", "phan_tram", "chu", "loi")} if _moi else {}}
    if _con_han(m):
        dong = dong_moi(m)
        ra.update(lenh=lenh(dong), dong=dong)
    return ra


# ================================================================ máy mới: nhận
def dat_the_vao(the: str) -> None:
    if len(str(the or "")) >= 20:
        nm._ghi(THE_VAO, {"bam": hashlib.sha256(str(the).encode()).hexdigest(), "het": time.time() + 3 * 3600})


def dung_the_vao(the: str) -> bool:
    d = nm._doc(THE_VAO, {}) or {}
    ok = bool(d.get("bam")) and time.time() < float(d.get("het") or 0) and \
        secrets.compare_digest(str(d["bam"]), hashlib.sha256(str(the or "").encode()).hexdigest())
    if ok:
        try:
            THE_VAO.unlink()                    # dùng đúng một lần
        except OSError:
            return False
    return ok


def ghep_bang_loi_moi(chu: str, ten: str = "", the: str = "") -> dict:
    """Máy đã có TISA BOT: dán lệnh vào trang Nhiều máy. Dùng mã ngay rồi nhận ở luồng nền."""
    x = tach_loi_moi(chu)
    if not x:
        raise ValueError("Chưa thấy lệnh thêm máy. Chép nguyên lệnh ở máy chính rồi dán lại.")
    if nm.dang_bat():
        raise ValueError("Máy này đã ở trong Nhiều máy rồi.")
    tram, ma, khoa = x
    ten = re.sub(r"\s+", " ", ten or nm._ten_may_he() or "Máy phụ").strip()[:60]
    d = nm._goi("POST", "/ghep", {"ma": ma, "ten": ten, "he": nm._he(), "ban": "Đang chuẩn bị"}, tram=tram, xac_thuc=False)
    nm._ghi(CHO_GHEP, {"tram": tram, "may_id": d["may_id"], "khoa": d["khoa"], "goi": d.get("goi") or "", "khoa_moi": khoa, "ten": ten, "luc": time.time(),
                      "the": the if len(the) >= 32 else ""})      # trang đang mở vào thẳng lại sau khi máy khởi động lại
    chay_nhan()
    return {"ok": True}


def chay_nhan() -> bool:
    """Có tệp chờ ghép thì bắt đầu nhận (một luồng mỗi lúc)."""
    if _nhan.get("dang_chay") or not CHO_GHEP.is_file():
        return False
    _nhan.clear()
    _nhan.update(dang_chay=True, gd="cho_goi", phan_tram=0, chu="Đang nối với máy chính...", loi="")

    def chay():
        try:
            _nhan_ghep()
            if cm.DANH_DAU.is_file():
                _nhan.update(gd="khoi_dong_lai", phan_tram=100, chu="Đang khởi động lại để dùng cài đặt mới...", dang_chay=False)
            else:
                _nhan.clear()                                # đã ghép từ trước, không có gì phải nhận
        except Exception as e:  # noqa: BLE001
            nm.nhat_ky("loi_nhan_goi_nhe", loi=f"{type(e).__name__}: {e}"[:300])
            _nhan.update(gd="loi", loi=str(e)[:300], dang_chay=False)
    threading.Thread(target=chay, name="tisa-nm-nhan", daemon=True).start()
    return True


def _nhan_ghep() -> None:
    d = nm._doc(CHO_GHEP, {}) or {}
    if not d.get("may_id") or not d.get("khoa_moi") or not d.get("goi"):
        raise ValueError("Thiếu thông tin ghép. Lấy lệnh mới ở máy chính rồi chạy lại.")
    if d.get("the"):
        dat_the_vao(d["the"])
    if nm.dang_bat():
        if nm.cau_hinh().get("may_id") == d["may_id"]:
            CHO_GHEP.unlink()
            return
        raise ValueError("Máy này đang ở trong một nhóm Nhiều máy khác. Tách ra trước rồi chạy lại lệnh.")
    quyen = {"tram": nm.chuan_tram(d["tram"]), "xac_thuc": False, "them_h": {"Authorization": "Bearer %s.%s" % (d["may_id"], d["khoa"])}}
    dem = {"luc": 0.0}

    def bao(gd, pt, chu, ngan=""):
        _nhan.update(gd=gd, phan_tram=int(pt), chu=chu)
        if time.time() - dem["luc"] > 5:                     # máy chính thấy tiến độ của máy này
            dem["luc"] = time.time()
            try:
                return nm._goi("POST", "/nhip", {"dia_chi": "", "ban": (ngan or "Đang nhận cài đặt %d%%" % pt)[:30], "he": nm._he(), "ten": d.get("ten") or ""},
                               cho=15, **quyen)
            except nm.LoiTram as e:
                if e.ma == 401:
                    raise ValueError("Máy này đã bị gỡ khỏi nhóm. Lấy lệnh mới ở máy chính rồi chạy lại.") from e
        return None

    cm.VIEC.mkdir(parents=True, exist_ok=True)
    tep = cm.VIEC / ("nhan-%s.tisapack" % re.sub(r"[^a-z0-9]", "", d["goi"])[:20])
    duoi = None
    if tep.is_file():
        try:
            duoi = doc_duoi(tep, d["khoa_moi"])              # lần trước đã tải đủ
        except ValueError:
            pass
    het = time.time() + 6 * 3600
    while duoi is None:
        try:
            nm._tai_goi_ve(d["goi"], tep, lambda pt, chu: bao("tai", 5 + pt * 0.55, "Đang tải cộng sự, kỹ năng, khóa API, kết nối về máy này..."), **quyen)
            duoi = doc_duoi(tep, d["khoa_moi"])
        except nm.LoiTram as e:
            if e.ma == 401:
                raise ValueError("Máy này đã bị gỡ khỏi nhóm. Lấy lệnh mới ở máy chính rồi chạy lại.") from e
            if time.time() > het:
                raise ValueError("Máy chính chưa gửi cài đặt sang. Mở máy chính, vào Nhiều máy, bấm Thêm máy lấy lệnh mới.") from e
            if e.ma not in (0, 404) and e.ma < 500:
                raise
            n = bao("cho_goi", 3, "Máy chính đang gom dữ liệu để gửi sang...", "Đang chờ máy chính gửi")
            if n and not any(m.get("dang_bat") for m in (n.get("may") or []) if m.get("id") != d["may_id"]):
                _nhan["chu"] = "Máy chính đang tắt hoặc mất mạng. Bật lại là tự làm tiếp."
            time.sleep(4)
        except ValueError:
            try:
                tep.unlink()
            except OSError:
                pass
            raise
    bao("giai_nen", 62, "Đang mở gói cài đặt...")
    cm.nhan(tep, d["khoa_moi"], bao=lambda pt, chu: bao("giai_nen", 62 + pt * 0.33, "Đang mở gói cài đặt..."))
    nm._luu_noi(quyen["tram"], d["may_id"], d["khoa"], base64.b64decode(duoi["khoa_nao"]), (d.get("ten") or "Máy phụ")[:60],
                {"muoi": duoi.get("muoi") or "", "mau_kiem": duoi.get("mau_kiem") or "", "moi_ghep": True, "ghep_nhe": True, "nhan_ban": True,
                 "cho_ap_goi": True, "tu_may": duoi.get("tu_may") or "", "kich_hoat": nm._ma_hoa_may(json.dumps(duoi.get("kich_hoat") or {}))})
    nm._ghi(nm.VAI_TT, {"giu": [], "da_tat": {}, "luc": time.time()})
    import tisa_chon_dong_bo as chon
    cs = duoi.get("chon") or {}
    nm._ghi(chon.TEP, {"bo": chon._sach(cs.get("bo")), "luc": float(cs.get("luc") or 0), "da_day": float(cs.get("luc") or 0)})      # theo lựa chọn của nhóm
    nao = Path("\\\\?\\" + os.path.abspath(cm.CHO / "bo-nao")) if os.name == "nt" else cm.CHO / "bo-nao"      # tên tiếng Việt lồng nhiều tầng dài quá 260 ký tự
    nm._ghi(TU_GOI, [nm._nfc((Path(g) / f).relative_to(nao).as_posix()) for g, _, fs in os.walk(nao) for f in fs])
    try:
        nm.DONG_BO.unlink()                                 # máy từng ở nhóm khác: sổ đồng bộ cũ không dùng được cho nhóm này
    except OSError:
        pass
    nm.nhat_ky("ghep_nhe", tram=quyen["tram"], tu_may=duoi.get("tu_may"))
    try:
        cm.hen_ap_dung(khoi_dong_lai=True, dong_y_quay_lai=True, dong_y_ban_cu=True)
    except Exception:
        for p in (nm.CAU_HINH, nm.VAI_TT, cm.DANH_DAU):      # chưa hẹn được: bỏ sổ vừa ghi, tệp chờ ghép còn đó nên chạy lại là làm tiếp
            try:
                p.unlink()
            except OSError:
                pass
        raise
    CHO_GHEP.unlink()
    _xoa_goi(d["goi"])
    for p in (tep,):
        try:
            p.unlink()
        except OSError:
            pass


def trang_thai_nhan() -> dict:
    """Cho lệnh cài hỏi và cho trang Nhiều máy trên máy mới."""
    if _nhan.get("dang_chay") or _nhan.get("gd") in ("loi", "khoi_dong_lai"):
        return {k: _nhan.get(k) for k in ("gd", "phan_tram", "chu", "loi")}
    if CHO_GHEP.is_file():
        return {"gd": "cho_goi", "phan_tram": 0, "chu": "Đang nối với máy chính...", "loi": ""}
    if not nm.dang_bat():
        return {"gd": "khong_co", "phan_tram": 0, "chu": "", "loi": ""}
    if nm.cau_hinh().get("cho_ap_goi"):
        if cm.DANH_DAU.is_file():
            return {"gd": "khoi_dong_lai", "phan_tram": 100, "chu": "Đang khởi động lại để dùng cài đặt mới...", "loi": ""}
        return {"gd": "loi", "phan_tram": 0, "chu": "", "loi": "Chưa đặt được cài đặt của máy chính vào máy này. Tách máy này ra rồi thêm lại bằng lệnh mới."}
    return {"gd": "xong", "phan_tram": 100, "chu": "Đã ghép xong", "loi": "", "keo": nm._tt.get("keo_dau") or {}}


def khi_khoi_dong() -> None:
    """Gọi cuối nm.khi_khoi_dong(), mỗi lần máy chủ TISA BOT khởi động."""
    def lam():
        time.sleep(2)
        try:
            chay_nhan()
            if nm.dang_bat():
                _kich_hoat_theo_nhom()
                if (nm._doc(LOI_MOI, {}) or {}).get("goi"):
                    _chay_dong_goi()                       # đang gửi dở thì máy chính khởi động lại: gửi lại từ đầu, lệnh đã đưa vẫn dùng được
        except Exception as e:  # noqa: BLE001
            nm.nhat_ky("loi_them_may_khoi_dong", loi=f"{type(e).__name__}: {e}"[:200])
    threading.Thread(target=lam, name="tisa-nm-them-may", daemon=True).start()


def _kich_hoat_theo_nhom() -> None:
    c = nm.cau_hinh()
    if not c.get("kich_hoat"):
        return
    import tisa_kich_hoat as kh
    d = json.loads(nm._giai_may(c["kich_hoat"]) or "{}")
    if d.get("nhom_chu") or not d.get("thong_tin") or kh.da_kich_hoat():
        return
    r = kh.dang_ky(d["thong_tin"])
    nm.nhat_ky("kich_hoat_theo_may_chinh", ok=bool(r.get("kich_hoat")), loi=str(r.get("error") or "")[:120])


# ================================================================ máy mới: kéo bộ não lần đầu
def uu_tien(remote: str) -> int:
    """0: cộng sự, trí nhớ, hồ sơ, sổ việc và phần mô tả kỹ năng. 1: phần còn lại của kỹ năng. 2: ghi chú, tệp trong chat. 3: kết quả cũ."""
    import tisa_chon_dong_bo as chon
    n = chon.nhom_cua(remote)
    if n == "ky_nang":
        return 0 if remote.lower().endswith("/skill.md") else 1
    return {"cong_su": 0, "ket_qua": 3}.get(n, 2)


def keo_lan_dau(khoa: bytes, db: dict, chi_muc: dict) -> dict:
    """Máy vừa ghép bằng lời mời: đưa cả bộ não của nhóm về. Khác vòng đồng bộ thường ở ba chỗ:
      - lấy hết danh sách rồi tải theo thứ tự cần dùng, nhiều luồng;
      - tệp máy này đang có mà khác hoặc không có trên Trạm thì CẤT RIÊNG (thư mục _truoc-khi-ghep-... cạnh bộ não), không đẩy lên nhóm, không xóa;
      - đứt giữa chừng thì lần sau làm tiếp, tệp đã về không tải lại."""
    import tisa_chon_dong_bo as chon
    goc, ten_map, goi = db.setdefault("goc", {}), db.setdefault("ten", {}), db.setdefault("goi", {})
    nm._tt["keo_dau"] = {"xong": 0, "tong": 0, "chu": "Đang xem danh sách bộ não..."}
    nm._tt["tien_do"] = "Đang nhận bộ não"
    hang, seq = {}, 0
    while True:
        trang = nm._goi("GET", f"/tep?sau={seq}", cho=60).get("tep") or []
        for r in trang:
            seq = max(seq, int(r["seq"]))
            hang[nm._nfc(r["duong_dan"])] = r
        if len(trang) < 1000:
            break
    dia, nguoc = {}, {v: k for k, v in ten_map.items()}
    for rel, x in nm.quet_nao().items():
        dia[nguoc.get(rel, rel)] = (rel, x)
    can, so = [], {"keo": 0, "day": 0, "xoa": 0, "xung_dot": 0, "giong": 0, "loi": 0, "cat": 0}
    lan_dau = not db.get("da_cat")
    con_giu = set()
    if lan_dau:                                    # tệp đến cùng gói: nhớ dấu, để biết tệp nào máy chính chưa kịp gửi lên Trạm và tệp nào đã bị sửa ở đây
        tu_goi = set(nm._doc(TU_GOI, []) or [])
        for remote, (rel, x) in dia.items():
            if rel in tu_goi:
                con_giu.add(rel)
                try:
                    goi[remote] = nm._bam_tep(khoa, x[0], x[1], x[2], chi_muc, rel)
                except OSError:
                    pass
        db["goi_luc"] = time.time()
    for remote, r in hang.items():
        if remote.startswith(nm.TIEN_TO_CAU_HINH):
            try:
                chon.nhan(khoa, r, goc) if remote == chon.TREN_TRAM else nm._nhan_cau_hinh(khoa, r, goc)
            except Exception as e:  # noqa: BLE001
                nm.nhat_ky("loi_nhan_cau_hinh", tep=remote, loi=str(e)[:150])
    bo_nhom, dau_chon = chon.bo(), chon.dau_hieu()
    for remote, r in hang.items():
        if remote.startswith(nm.TIEN_TO_CAU_HINH) or r.get("xoa") or not chon.di(remote, bo_nhom):
            continue
        local = nm._local_cua(remote, ten_map)
        if local != remote:
            ten_map[remote] = local
        co = dia.get(remote) or (dia.get(local) if local != remote else None)
        dau = ""
        if co:
            try:
                dau = nm._bam_tep(khoa, co[1][0], co[1][1], co[1][2], chi_muc, co[0])
            except OSError:
                co = None
        if co and dau == r["bam"]:
            goc[remote] = r["bam"]
            goi.pop(remote, None)
            so["giong"] += 1
            con_giu.add(co[0])
            continue
        if co and not lan_dau and goc.get(remote):
            con_giu.add(co[0])                     # đã nhận từ lần trước rồi sửa ở máy này: giữ, vòng đồng bộ thường lo tiếp
            continue
        can.append((r, remote, local))
    if lan_dau:
        so["cat"] = _cat_rieng([rel for rel, _ in dia.values() if rel not in con_giu])
        db["da_cat"] = True
    tong = len(can) + so["giong"]
    can.sort(key=lambda t: (uu_tien(t[1]), int(t[0]["seq"])))
    het_gap = sum(1 for t in can if uu_tien(t[1]) <= 1)

    def luu():
        db.update({"goc": goc, "ten": ten_map})
        nm._ghi(nm.DONG_BO, db)
        nm._ghi(nm.CHI_MUC, chi_muc)

    def bao(xong):
        gap = xong >= het_gap
        nm._tt["keo_dau"] = {"xong": xong + so["giong"], "tong": tong, "gap_xong": gap,
                             "chu": "Cộng sự, kỹ năng, trí nhớ đã về đủ. Đang nhận nốt kết quả cũ." if gap else "Đang nhận cộng sự, kỹ năng, trí nhớ trước."}
        nm._tt["tien_do"] = "Đang nhận bộ não %d%%" % min(99, (xong + so["giong"]) * 100 // max(tong, 1))

    def tai(t):
        r, remote, _ = t
        for lan in range(5):
            try:
                b = nm.giai_ma(khoa, nm._tai_noi_dung(r["bam"]), b"tep")
                break
            except nm.LoiTram as e:
                if e.ma not in (0, 429) and e.ma < 500 or lan == 4:
                    raise
                time.sleep(3 * (lan + 1))
        if nm.dau_tep(khoa, b) != r["bam"]:
            raise ValueError("dấu tệp không khớp")
        return nm.tra_ve(remote, b)

    luu()
    bao(0)
    da, mang = 0, 0
    doi_chon = lambda: chon.dau_hieu() != dau_chon
    dung = lambda: mang >= 40 or not nm.dang_bat() or doi_chon()                 # đứt mạng hoặc hết lượt trong ngày: nghỉ, lần sau làm tiếp
    nho = [t for t in can if int(t[0].get("kich_thuoc") or 0) < TEP_TO]
    to = [t for t in can if int(t[0].get("kich_thuoc") or 0) >= TEP_TO]
    for ds, luong in ((nho, LUONG_KEO), (to, LUONG_KEO_TO)):
        for (r, remote, local), kq in nm._song_song(tai, ds, dung=dung, luong=luong):
            da += 1
            if isinstance(kq, Exception):
                so["loi"] += 1
                if isinstance(kq, nm.LoiTram) and (kq.ma in (0, 429) or kq.ma >= 500):
                    mang += 1
                elif so["loi"] <= 50:
                    nm.nhat_ky("loi_keo", tep=remote, loi=str(kq)[:150])
                continue
            p = nm.BRAINS_DIR / local
            try:
                if p.is_file() and nm.dau_tep(khoa, nm.chuan_hoa(local, p.read_bytes())) not in (r["bam"], goi.get(remote)):
                    nm._cat_xung_dot(p, local)                     # vừa có người tạo tệp này trên máy mới
                nm._ghi_tep_nao(p, kq)
                stt = p.stat()
                chi_muc[local] = [stt.st_size, stt.st_mtime_ns, r["bam"]]
                goc[remote] = r["bam"]
                goi.pop(remote, None)
                so["keo"] += 1
            except OSError as e:
                so["loi"] += 1
                nm.nhat_ky("loi_keo", tep=remote, loi=str(e)[:150])
            if da % 25 == 0:
                bao(da)
            if da % 1500 == 0:
                luu()
    luu()
    if doi_chon() and not mang and nm.dang_bat():
        so["con_lai"] = True                       # vừa đổi phần được chọn: tính lại danh sách rồi làm tiếp ngay
        return so
    if mang or not nm.dang_bat():
        nm._tt["keo_dau"]["chu"] = "Mạng chập chờn, sẽ tự nhận tiếp."
        so["con_lai"] = True
        return so
    so["cho_them"] = nm._con_cho(db)
    db.update({"seq": seq, "luc": time.time(), "so": so})
    db.pop("da_cat", None)
    luu()
    chon.xong_moi_bat(chon.lay_moi_bat())
    try:
        TU_GOI.unlink()
    except OSError:
        pass
    c = nm.cau_hinh()
    for k in ("ghep_nhe", "moi_ghep"):
        c.pop(k, None)
    nm._ghi(nm.CAU_HINH, c)
    nm._tt["dong_bo"] = {**so, "luc": time.time()}
    nm._tt.pop("tien_do", None)
    nm._tt["keo_dau"] = {"xong": tong, "tong": tong, "gap_xong": True, "het": True, "chu": "Đã nhận xong. Máy chính gửi thêm gì thì tự về tiếp."}
    nm.nhat_ky("keo_lan_dau_xong", **so)
    return so


def _cat_rieng(ds: list) -> int:
    if not ds:
        return 0
    noi = nm.BRAINS_DIR.parent / ("_truoc-khi-ghep-" + time.strftime("%Y%m%d-%H%M%S"))
    n = 0
    for rel in ds:
        dich = noi / rel
        try:
            dich.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(nm.BRAINS_DIR / rel), str(dich))
            n += 1
        except OSError as e:
            nm.nhat_ky("loi_cat_rieng", tep=rel, loi=str(e)[:120])
    nm.nhat_ky("cat_rieng_truoc_khi_ghep", so=n, noi=str(noi))
    return n


# ================================================================ bật Nhiều máy bằng một nút
def tao_mat_khau() -> str:
    am = ["ba", "ca", "da", "ga", "ha", "ka", "la", "ma", "na", "sa", "ta", "va", "bo", "co", "do", "ho", "lo", "mo", "no", "so", "to", "vo", "bi", "di", "li",
          "mi", "ni", "si", "ti", "vi", "bu", "cu", "du", "hu", "lu", "mu", "nu", "su", "tu", "vu"]
    khuc = ["".join(secrets.choice(am) for _ in range(3)) for _ in range(4)]
    return "Tisa-" + "-".join(khuc) + "-%04d" % secrets.randbelow(10000)


def mat_khau_da_cat() -> str:
    return nm._giai_may(nm.cau_hinh().get("mk_nao") or "")


def bat_dau_bat(token: str = "", mat_khau: str = "", ten_mien: str = "", tu_xa: bool = False) -> dict:
    """Một nút: xin quyền Cloudflare (bấm Allow), dựng Trạm bằng API, máy này làm máy chính, bộ não tự lên."""
    if nm.dang_bat():
        raise ValueError("Máy này đã bật Nhiều máy rồi.")
    if CHO_GHEP.is_file():
        raise ValueError("Máy này đang nhận dữ liệu từ máy chính.")
    if _bat.get("dang_chay"):
        return trang_thai_bat()
    if mat_khau and len(mat_khau) < 8:
        raise ValueError("Mật khẩu bộ não cần ít nhất 8 ký tự.")
    if token:
        import tisa_tram_cf
        tisa_tram_cf.CF(token)                 # sai dạng thì báo ngay
    _bat.clear()
    _bat.update(dang_chay=True, gd="quyen", phan_tram=2, chu="Đang bắt đầu...", link="", ma="", loi="", huy=False)
    threading.Thread(target=_lam_bat, args=(token, mat_khau or tao_mat_khau(), ten_mien, tu_xa), name="tisa-nm-bat", daemon=True).start()
    return trang_thai_bat()


def trang_thai_bat() -> dict:
    return {k: _bat.get(k) for k in ("dang_chay", "gd", "phan_tram", "chu", "link", "ma", "loi")} if _bat else {}


class _Huy(Exception):
    pass


def _lam_bat(token: str, mat_khau: str, ten_mien: str, tu_xa: bool) -> None:
    import tisa_cf_dang_nhap as dn
    import tisa_tram_cf as tcf
    phien = None

    def dat(gd, pt=None, chu=None, **k):
        if _bat.get("huy"):
            raise _Huy()
        _bat["gd"] = gd
        if pt is not None:
            _bat["phan_tram"] = int(pt)
        if chu is not None:
            _bat["chu"] = chu
        _bat.update(k)

    try:
        tu_dat = False
        if not token:
            token = nm._lay_token_dat()
            tu_dat = bool(token)
        if not token:
            phien = dn.Phien(nm.NM / "cf-tam")
            try:
                token = phien.dang_nhap(bao=lambda chu, link="", ma="": dat("dang_nhap", 6, chu, link=link, ma=ma), dung=lambda: bool(_bat.get("huy")), tu_xa=tu_xa)
            except dn.LoiDangNhap as e:
                if _bat.get("huy"):
                    raise _Huy() from e
                nm.nhat_ky("cf_dang_nhap_hong", loi=str(e)[:200])
                phien.xong()
                phien = None
                # Không xin quyền thẳng được: trang nhờ Đạt Đấu Nối thao tác trên trình duyệt của máy. Chìa khóa vừa cất xong là tự làm tiếp.
                dat("cho_dat", 8, "Đạt Đấu Nối đang lấy quyền Cloudflare trên trình duyệt của máy này. Chỉ cần đăng nhập Cloudflare khi được hỏi.", link="", ma="")
                het = time.time() + CHO_DAT
                while not token:
                    if time.time() > het:
                        raise ValueError("Chưa lấy được quyền Cloudflare. " + str(e)) from e
                    time.sleep(3)
                    dat("cho_dat")
                    token = nm._lay_token_dat()
                tu_dat = True
        kq, het = None, time.time() + CHO_DAT
        while kq is None:
            try:
                kq = tcf.dung(token, ten_mien, bao=lambda pt, chu: dat("dung", 10 + pt * 0.6, chu, link="", ma=""))
            except tcf.LoiCF as e:
                if getattr(e, "ma", 0) != 10042 or time.time() > het:
                    raise
                # Cloudflare bắt chủ tài khoản tự bật kho R2 một lần (có thể hỏi thẻ, gói miễn phí 10 GB). Bật xong là tự làm tiếp.
                dat("cho_r2", 30, "Tài khoản Cloudflare chưa bật kho R2. Mở trang, bấm bật gói miễn phí 10 GB. Bật xong ở đây tự làm tiếp.",
                    link="https://dash.cloudflare.com/?to=/:account/r2/overview", ma="")
                for _ in range(10):
                    time.sleep(1)
                    dat("cho_r2")
        dat("dung", 75, "Đang chờ Trạm sẵn sàng...")
        for _ in range(40):
            try:
                nm._goi("GET", "/chao", tram=kq["tram"], xac_thuc=False, cho=15)
                break
            except nm.LoiTram:
                time.sleep(3)
                dat("dung")
        dat("dung", 90, "Đang đặt máy này làm máy chính...")
        nm.khoi_tao(kq["tram"], kq["quan_tri"], mat_khau, them={"mk_nao": nm._ma_hoa_may(mat_khau)})
        if tu_dat:
            nm._bo_token_dat()
        _bat.update(gd="xong", phan_tram=100, chu="Xong. Bộ não đang tự lên Trạm.", link="", ma="", dang_chay=False)
    except _Huy:
        _bat.clear()
    except Exception as e:  # noqa: BLE001
        nm.nhat_ky("loi_bat_nhieu_may", loi=f"{type(e).__name__}: {e}"[:300])
        _bat.update(gd="loi", loi=str(e)[:400], link="", ma="", dang_chay=False)
    finally:
        if phien:
            phien.xong()


# ================================================================ đường dẫn
def gan(app, tai_may=None, cap_phien=None) -> None:
    from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse

    def loi(e, ma=400):
        return JSONResponse({"ok": False, "loi": str(e)}, status_code=ma)

    async def than(req):
        try:
            d = await req.json()
            return d if isinstance(d, dict) else {}
        except Exception:  # noqa: BLE001
            return {}

    def o_day(req) -> bool:
        try:
            return bool(tai_may(req)) if tai_may else not cm.truy_cap(req)["qua_ten_mien"]
        except Exception:  # noqa: BLE001
            return False

    async def chay(ham, *a, **k):
        import asyncio
        return await asyncio.to_thread(ham, *a, **k)

    @app.post("/tisa-nhieu-may/api/them-may")
    async def _them_may():
        try:
            return {"ok": True, "moi": await chay(tao_loi_moi)}
        except (ValueError, nm.LoiTram) as e:
            return loi(e)

    @app.get("/tisa-nhieu-may/api/chon")
    async def _xem_chon():
        import tisa_chon_dong_bo as chon
        return await chay(chon.cho_trang)

    @app.post("/tisa-nhieu-may/api/chon")
    async def _dat_chon(req: Request):
        """Phần nào của bộ não đi theo giữa các máy. {"bo": [nhóm bỏ tick]}; nhóm bắt buộc không bỏ được."""
        import tisa_chon_dong_bo as chon
        b = await than(req)
        if not isinstance(b.get("bo"), list):
            return loi("Thiếu lựa chọn.")
        ra = await chay(chon.dat, [str(x) for x in b["bo"]])
        nm._thuc.set()                             # làm ngay, không đợi vòng 2 phút
        return {"ok": True, **ra}

    @app.post("/tisa-nhieu-may/api/huy-moi")
    async def _huy_moi():
        await chay(huy_loi_moi)
        return {"ok": True}

    @app.post("/tisa-nhieu-may/api/bat")
    async def _bat_nm(req: Request):
        b = await than(req)
        try:
            return {"ok": True, "bat_may": await chay(bat_dau_bat, str(b.get("token") or "").strip(), str(b.get("mat_khau") or ""),
                                                      str(b.get("ten_mien") or ""), not o_day(req))}
        except Exception as e:  # noqa: BLE001 - ValueError, LoiCF
            return loi(e)

    @app.post("/tisa-nhieu-may/api/bat-huy")
    async def _bat_huy():
        _bat["huy"] = True
        if not _bat.get("dang_chay"):
            _bat.clear()
        return {"ok": True}

    @app.post("/tisa-nhieu-may/api/mat-khau")
    async def _mat_khau():
        """Mật khẩu khôi phục bộ não do máy tự đặt. Trả khi bấm Hiện, không nằm trong tình trạng để khỏi lộ qua ảnh chụp trang."""
        m = mat_khau_da_cat()
        return {"ok": True, "mat_khau": m} if m else loi("Mật khẩu bộ não do anh/chị tự đặt lúc bật, máy không cất lại.")

    @app.post("/tisa-nhieu-may/api/nhan-moi")
    async def _nhan_moi(req: Request):
        """Máy đã có TISA BOT: dán lệnh thêm máy vào trang này thay vì chạy trong cửa sổ lệnh."""
        b = await than(req)
        if not o_day(req) and not b.get("xac_nhan_may"):
            return loi("Trang này đang mở từ xa. Mở TISA BOT ngay trên máy muốn thêm rồi dán lại.")
        try:
            return await chay(ghep_bang_loi_moi, str(b.get("dong") or ""), str(b.get("ten") or ""),
                              str(b.get("the") or "") if o_day(req) else "")
        except (ValueError, nm.LoiTram) as e:
            return loi(e)

    # ---- đường của lệnh cài: không cần đăng nhập, nhưng chỉ trả lời khi gọi ngay trên máy này
    @app.post("/tisa-nhieu-may/nhan/tu-ghep")
    async def _tu_ghep(req: Request):
        if not o_day(req):
            return loi("Chỉ dùng ngay trên máy này.", 403)
        if _nhan.get("gd") == "loi" and CHO_GHEP.is_file():
            _nhan.clear()
        chay_nhan()
        return {"ok": True, **trang_thai_nhan()}

    @app.get("/tisa-nhieu-may/nhan/tu-ghep")
    async def _tu_ghep_tt(req: Request):
        if not o_day(req):
            return loi("Chỉ dùng ngay trên máy này.", 403)
        return {"ok": True, **trang_thai_nhan()}

    @app.get("/tisa-nhieu-may/nhan/vao")
    async def _vao(req: Request, the: str = ""):
        if cap_phien and o_day(req) and dung_the_vao(the):
            r = RedirectResponse("/", status_code=303)
            r.headers["Cache-Control"] = "no-store"
            r.headers["Referrer-Policy"] = "no-referrer"
            return cap_phien(req, r)
        return RedirectResponse("/", status_code=303) if nm.dang_bat() else HTMLResponse("Liên kết đã dùng hoặc hết hạn.", status_code=403)
