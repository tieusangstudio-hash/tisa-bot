"""tisa_anh_mang.py - "Nói là làm" lên mạng tìm hình, tải về máy rồi dán vào ô đang soạn (chủ yêu cầu 22/12/2026).

Ví dụ: "viết lời chúc Noel lên Facebook, lên mạng tìm tấm hình Noel gắn vô". Trước đây máy chỉ mở trang Pexels rồi kẹt vì
không có cách tải ảnh về và gắn vào bài. Giờ:
  timanh "<từ khóa tiếng Anh>"  tìm trong kho ảnh bản quyền mở (Openverse, Wikimedia Commons; không cần khóa API),
                                ưu tiên ảnh CC0 / phạm vi công cộng (đăng thoải mái, không phải ghi nguồn), tải về
                                Tải về/TISA-anh/, đổi sang JPG gọn (cạnh dài tối đa 2048) và nhớ "tấm vừa tải".
  dananh                        đưa tấm vừa tải vào clipboard dạng ảnh rồi Cmd+V vào ô đang soạn (bài Facebook, tin nhắn,
                                bình luận nhận ảnh dán). Clipboard chữ cũ được trả lại sau khi dán.
Không tải ảnh có bản quyền đóng từ Google Hình ảnh: đăng lên Fanpage dễ bị báo vi phạm.
"""
from __future__ import annotations

import os
import re
import subprocess
import sys
import tempfile
import threading
import time
import unicodedata
from pathlib import Path

MAC = sys.platform == "darwin"
WIN = sys.platform.startswith("win")
_UA = {"User-Agent": "TISA-BOT/1.0 (image search for the user's own posts)"}
_KHOA = threading.Lock()
VUA = {"duong": "", "luc": 0.0, "tu_khoa": "", "nguon": "", "tac_gia": "", "quyen": ""}     # tấm vừa tải, để "dananh" và "tep" dùng
_DA_LAY: dict = {}          # từ khóa -> các link đã lấy: "tìm tấm khác" thì đưa tấm kế tiếp
_KQ: dict = {}              # từ khóa -> (lúc, danh sách): "tấm khác" dùng lại kết quả, khỏi hỏi kho (kho chặn khi hỏi dồn)


def thu_muc() -> Path:
    d = Path.home() / "Downloads" / "TISA-anh"
    d.mkdir(parents=True, exist_ok=True)
    return d


def _khong_dau(s: str) -> str:
    s = unicodedata.normalize("NFD", str(s or "")).replace("đ", "d").replace("Đ", "D")
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def _ten_tep(tu_khoa: str) -> str:
    t = re.sub(r"[^a-z0-9]+", "-", _khong_dau(tu_khoa).lower()).strip("-")[:48] or "anh"
    return "%s-%s.jpg" % (t, time.strftime("%Y%m%d-%H%M%S"))


def _openverse(q: str, mo: bool) -> list:
    import httpx
    p = {"q": q, "page_size": 20, "mature": "false"}       # khách không đăng ký: tối đa 20
    if mo:
        p["license"] = "cc0,pdm"
    else:
        p["license_type"] = "commercial"
    r = httpx.get("https://api.openverse.org/v1/images/", params=p, timeout=15, headers=_UA)
    if r.status_code >= 400:
        return []
    ra = []
    for x in r.json().get("results") or []:
        if x.get("url"):
            ra.append({"url": x["url"], "w": int(x.get("width") or 0), "h": int(x.get("height") or 0), "nguon": str(x.get("source") or "Openverse"),
                       "tac_gia": str(x.get("creator") or "")[:80], "quyen": ("%s %s" % (x.get("license") or "", x.get("license_version") or "")).strip().upper(),
                       "trang": str(x.get("foreign_landing_url") or "")[:300], "ten": str(x.get("title") or "")[:120]})
    return ra


def _wikimedia(q: str) -> list:
    import httpx
    p = {"action": "query", "generator": "search", "gsrsearch": q + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 16,
         "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 1600, "format": "json"}
    for lan in range(3):
        r = httpx.get("https://commons.wikimedia.org/w/api.php", params=p, timeout=15, headers=_UA)
        if r.status_code < 400 and "too-busy" not in r.text[:300]:
            break
        time.sleep(0.8 * (lan + 1))         # "Search is currently too busy": đợi chút rồi hỏi lại
    if r.status_code >= 400:
        return []
    ra = []
    for pg in ((r.json().get("query") or {}).get("pages") or {}).values():
        ii = (pg.get("imageinfo") or [{}])[0]
        if not str(ii.get("mime") or "").startswith("image/") or "svg" in str(ii.get("mime")):
            continue
        md = ii.get("extmetadata") or {}
        quyen = str((md.get("LicenseShortName") or {}).get("value") or "")
        tg = re.sub(r"<[^>]+>", "", str((md.get("Artist") or {}).get("value") or ""))[:80]
        ra.append({"url": ii.get("thumburl") or ii.get("url"), "w": int(ii.get("thumbwidth") or ii.get("width") or 0), "h": int(ii.get("thumbheight") or ii.get("height") or 0),
                   "nguon": "Wikimedia Commons", "tac_gia": tg.strip(), "quyen": quyen.upper(), "trang": str(ii.get("descriptionurl") or "")[:300],
                   "ten": str(pg.get("title") or "")[5:125]})
    return ra


def _diem(x: dict, q: str = "") -> float:
    """Ảnh hợp đăng bài: đúng chủ đề (chữ tìm có trong tên ảnh), đủ nét, không quá dài hay quá dẹt, bản quyền mở nhất."""
    w, h = x["w"] or 1000, x["h"] or 700
    d = min(min(w, h) / 1000.0, 1.0)
    if q:
        ten = set(re.findall(r"[a-z0-9]+", _khong_dau(x.get("ten", "")).lower()))
        chu = [c for c in re.findall(r"[a-z0-9]+", _khong_dau(q).lower()) if len(c) > 2]
        if chu:
            d += 2.0 * sum(1 for c in chu if c in ten or c.rstrip("s") in ten) / len(chu)
    ti = w / max(1, h)
    if not 0.55 <= ti <= 2.1:
        d -= 2
    q = x["quyen"].lower()
    if q.startswith(("cc0", "pdm", "public domain", "pd")):
        d += 1.5
    elif q.startswith("by") and "nc" not in q and "nd" not in q:
        d += 0.5
    return d


def _tai(url: str, dich: Path) -> bool:
    import httpx
    from PIL import Image
    tam = Path(tempfile.mkstemp(prefix="tisa-anh-", suffix=".bin")[1])
    try:
        n = 0
        with httpx.Client(timeout=25, follow_redirects=True, headers=_UA) as c:
            with c.stream("GET", url) as rr:
                if rr.status_code != 200 or not str(rr.headers.get("content-type", "")).startswith("image/"):
                    return False
                with open(tam, "wb") as out:
                    for k in rr.iter_bytes(256 * 1024):
                        n += len(k)
                        if n > 30 * 1024 ** 2:
                            return False
                        out.write(k)
        with Image.open(tam) as im:
            im.load()
            if min(im.size) < 300:
                return False
            im = im.convert("RGB")
            im.thumbnail((2048, 2048))
            im.save(dich, "JPEG", quality=90, optimize=True)
        return True
    except Exception:  # noqa: BLE001
        return False
    finally:
        try:
            tam.unlink()
        except OSError:
            pass


def tim_va_tai(tu_khoa: str) -> dict:
    """Tìm rồi tải một tấm hợp nhất (mỗi lần gọi cùng từ khóa lấy tấm KHÁC). Trả {duong, nguon, tac_gia, quyen, trang} hoặc {loi}."""
    q = re.sub(r"\s+", " ", str(tu_khoa or "")).strip(" \"'.,")[:120]
    if not q:
        return {"loi": "chưa có từ khóa tìm ảnh"}
    k = _khong_dau(q).lower()
    cu = _KQ.get(k)
    ds = list(cu[1]) if cu and time.time() - cu[0] < 3600 else []
    if not ds:
        for f in (lambda: _openverse(q, True), lambda: _wikimedia(q), lambda: _openverse(q, False)):
            try:
                ds += f()
            except Exception:  # noqa: BLE001  mất mạng, kho bận: thử kho kế
                pass
            if len([x for x in ds if _diem(x) > 0.4]) >= 6:
                break
        if ds:
            _KQ[k] = (time.time(), ds)
    if not ds:
        return {"loi": "kho ảnh không trả tấm nào cho \"%s\" (thử từ khóa tiếng Anh khác)" % q}
    da = _DA_LAY.setdefault(k, set())
    ds.sort(key=lambda x: _diem(x, q), reverse=True)
    cho = [x for x in ds if x["url"] not in da] or ds
    dich = thu_muc() / _ten_tep(q)
    for x in cho[:6]:
        da.add(x["url"])
        if _tai(x["url"], dich):
            with _KHOA:
                VUA.update(duong=str(dich), luc=time.time(), tu_khoa=q, nguon=x["nguon"], tac_gia=x["tac_gia"], quyen=x["quyen"])
            return {"duong": str(dich), "nguon": x["nguon"], "tac_gia": x["tac_gia"], "quyen": x["quyen"], "trang": x["trang"]}
    return {"loi": "tải ảnh không được (trang ảnh chặn tải), anh cho em thử từ khóa khác"}


def anh_vua_tai(toi_da_giay: float = 6 * 3600) -> str:
    with _KHOA:
        p, t = VUA["duong"], VUA["luc"]
    return p if p and os.path.isfile(p) and time.time() - t < toi_da_giay else ""


def ghi_nguon() -> str:
    """Dòng ghi nguồn khi giấy phép cần (CC BY...). CC0, phạm vi công cộng thì rỗng."""
    q = VUA["quyen"].lower()
    if not q or q.startswith(("cc0", "pdm", "public domain", "pd")):
        return ""
    return "Ảnh: %s%s (%s)" % (VUA["tac_gia"] or "không rõ tác giả", ", " + VUA["nguon"] if VUA["nguon"] else "", VUA["quyen"])


# ---------------------------------------------------------------- clipboard dạng ảnh
def _png(duong: str) -> str:
    from PIL import Image
    tam = os.path.join(tempfile.gettempdir(), "tisa-dan-anh.png")
    with Image.open(duong) as im:
        im.convert("RGB").save(tam, "PNG")
    return tam


def dat_clipboard_anh(duong: str) -> tuple[bool, bytes | None]:
    """Đưa ảnh vào clipboard để Cmd+V / Ctrl+V. Trả (được không, chữ cũ trong clipboard để trả lại sau)."""
    cu = None
    if MAC:
        import tisa_desktop as D
        try:
            r = subprocess.run([D._lenh_mac("pbpaste")], capture_output=True, timeout=5, env=D._moi_truong_mac())
            cu = r.stdout if r.returncode == 0 and r.stdout else None
        except (OSError, subprocess.SubprocessError):
            cu = None
        png = _png(duong)
        r = subprocess.run([D._lenh_mac("osascript"), "-e", 'set the clipboard to (read (POSIX file "%s") as «class PNGf»)' % png.replace('"', '\\"')],
                           capture_output=True, timeout=15, env=D._moi_truong_mac())
        return r.returncode == 0, cu
    if WIN:
        e = dict(os.environ, TISA_ANH=str(duong))
        lenh = ("Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; "
                "$i=[System.Drawing.Image]::FromFile($env:TISA_ANH); [System.Windows.Forms.Clipboard]::SetImage($i); $i.Dispose()")
        r = subprocess.run(["powershell", "-NoProfile", "-STA", "-Command", lenh], capture_output=True, timeout=20, env=e,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        return r.returncode == 0, None
    return False, None


def tra_clipboard(cu: bytes | None):
    if not cu or not MAC:
        return
    import tisa_desktop as D
    try:
        subprocess.run([D._lenh_mac("pbcopy")], input=cu, timeout=5, env=D._moi_truong_mac())
    except (OSError, subprocess.SubprocessError):
        pass
