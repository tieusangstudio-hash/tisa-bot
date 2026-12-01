"""Mẫu tin nhắn lưu sẵn cho Hội thoại của Chatbot (trả lời nhanh bằng ký tự tắt), V3.95.

Chủ và nhân viên gõ "/" + ký tự tắt (vd /dc, /ck, /hp8) trong ô trả lời khách là chèn tin soạn sẵn, giống "Trả lời nhanh"
của Pancake. Lưu một file JSON trong STATE_DIR (dùng chung mọi kênh: Messenger, Zalo, Instagram...).
Biến trong tin: {ten} = tên khách (trình duyệt thay lúc chèn).
"""
from __future__ import annotations

import json
import re
import secrets
import threading
import time
from pathlib import Path
from typing import Any, List, Optional, Tuple

try:
    from config import STATE_DIR
except Exception:  # noqa: BLE001
    STATE_DIR = Path(__file__).resolve().parent

MAX_MAU = 500
MAX_NOI_DUNG = 4000
_lock = threading.RLock()


def _duong() -> Path:
    return Path(STATE_DIR) / "inbox-mau-tin.json"


def chuan_tat(s: Any) -> str:
    """Ký tự tắt: chữ thường không dấu, số, gạch, tối đa 30 ký tự (vd: hp8, chao-chi)."""
    import unicodedata
    t = unicodedata.normalize("NFD", str(s or "").strip().lower().lstrip("/"))
    t = "".join(c for c in t if unicodedata.category(c) != "Mn").replace("đ", "d")
    t = re.sub(r"[^a-z0-9_-]+", "", t)
    return t[:30]


def doc() -> List[dict]:
    with _lock:
        try:
            v = json.loads(_duong().read_text(encoding="utf-8"))
            return [m for m in v if isinstance(m, dict)] if isinstance(v, list) else []
        except Exception:  # noqa: BLE001
            return []


def _ghi(ds: List[dict]) -> None:
    p = _duong()
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps(ds, ensure_ascii=False, indent=1), encoding="utf-8")
    tmp.replace(p)


def luu(tat: Any, noi_dung: Any, mid: str = "") -> Tuple[Optional[dict], str]:
    t = chuan_tat(tat)
    nd = str(noi_dung or "").replace("\r\n", "\n").strip()[:MAX_NOI_DUNG]
    if not t:
        return None, "Cần ký tự tắt (chữ không dấu hoặc số, ví dụ: dc, ck, hp8)."
    if not nd:
        return None, "Tin nhắn còn trống."
    with _lock:
        ds = doc()
        if any(m.get("tat") == t and m.get("id") != mid for m in ds):
            return None, "Ký tự tắt \"%s\" đã có, chọn tên khác." % t
        now = time.time()
        if mid:
            for m in ds:
                if m.get("id") == mid:
                    m.update(tat=t, noi_dung=nd, sua=now)
                    _ghi(ds)
                    return m, ""
            return None, "Không thấy mẫu này nữa."
        if len(ds) >= MAX_MAU:
            return None, "Tối đa %d mẫu." % MAX_MAU
        m = {"id": secrets.token_hex(5), "tat": t, "noi_dung": nd, "dung": 0, "tao": now, "sua": now}
        ds.append(m)
        _ghi(ds)
        return m, ""


def xoa(mid: str) -> bool:
    with _lock:
        ds = doc()
        moi = [m for m in ds if m.get("id") != mid]
        if len(moi) == len(ds):
            return False
        _ghi(moi)
        return True


def da_dung(mid: str) -> None:
    """Đếm số lần dùng để mẫu hay dùng nổi lên đầu gợi ý."""
    with _lock:
        ds = doc()
        for m in ds:
            if m.get("id") == mid:
                m["dung"] = int(m.get("dung") or 0) + 1
                _ghi(ds)
                return


def nhap(ds_moi: Any, de_len: bool = False) -> Tuple[int, int, List[str]]:
    """Nhập nhiều mẫu [{tat, noi_dung}]. de_len: trùng ký tự tắt thì ghi đè; không thì bỏ qua. Trả (thêm, sửa, lỗi)."""
    them = sua = 0
    loi: List[str] = []
    if not isinstance(ds_moi, list):
        return 0, 0, ["Dữ liệu nhập không đúng dạng."]
    for x in ds_moi[:MAX_MAU]:
        if not isinstance(x, dict):
            continue
        t = chuan_tat(x.get("tat") or x.get("shortcut") or x.get("ky_tu_tat"))
        nd = x.get("noi_dung") or x.get("message") or x.get("tin_nhan")
        cu = next((m for m in doc() if m.get("tat") == t), None)
        if cu and not de_len:
            continue
        m, e = luu(t, nd, cu.get("id") if cu else "")
        if m:
            sua += 1 if cu else 0
            them += 0 if cu else 1
        elif e:
            loi.append("%s: %s" % (t or "?", e))
    return them, sua, loi[:20]
