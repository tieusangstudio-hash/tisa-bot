"""Trang xem 15 mẫu edit video (bộ Video Chuyên Gia) — /tisa-video/mau-edit/  (V4.43)

Trang là tệp tĩnh làm sẵn trong skill: skills/tisa-bat-dau/trang-mau.html. Mỗi mẫu cho BỘ GRAPHIC THẬT chạy ngay bằng HTML
(Remotion Player đã đóng gói sẵn ở skills/tisa-bat-dau/mau-html/), không vẽ video, không cần node, không chạy lệnh gì.
Có trên mọi máy TISA BOT (trước đây đường này nằm trong Trình dựng video nên máy học viên báo 404).

Chỉ phát đúng các tệp trang cần, trong thư mục skills/ của brain có bộ Video Chuyên Gia:
- tisa-bat-dau/trang-mau.html
- tisa-bat-dau/mau-html/**                                (mã chạy graphic, nền người nói, ảnh động bộ 13)
- tisa-dao-dien-edit/motion/goi/<bộ>/public/**            (phông chữ, ảnh của từng bộ graphic)
- tisa-edit-*/demo/*                                      (video demo cho mẫu nhân bản chưa có graphic HTML)
"""
import os
from pathlib import Path
from typing import Optional

from fastapi import Request
from fastapi.responses import FileResponse, HTMLResponse, Response

KIEU = {".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json",
        ".mp4": "video/mp4", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp",
        ".gif": "image/gif", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff",
        ".woff2": "font/woff2"}
# trang tĩnh: chỉ tải tệp của chính nó, không gọi API nào của TISA BOT, không gửi form đi đâu
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self'; form-action 'none'; frame-ancestors 'self'")


def _goc() -> Optional[Path]:
    """Thư mục skills/ của brain có bộ Video Chuyên Gia. Ưu tiên Brain Default."""
    goc = Path(os.getenv("BRAINS_DIR") or (Path(__file__).resolve().parent.parent / "brains"))
    try:
        ds = sorted((p for p in goc.iterdir() if p.is_dir()), key=lambda p: (p.name != "Brain Default", p.name))
    except OSError:
        return None
    for b in ds:
        if (b / "skills" / "tisa-bat-dau" / "trang-mau.html").is_file():
            return (b / "skills").resolve()
    return None


def _hop_le(ph: tuple, duoi: str) -> bool:
    if any(p.startswith(".") for p in ph):
        return False
    if ph == ("tisa-bat-dau", "trang-mau.html"):
        return True
    if len(ph) >= 3 and ph[:2] == ("tisa-bat-dau", "mau-html"):
        return duoi in (".js", ".mp4", ".jpg", ".webp")
    if len(ph) >= 6 and ph[:3] == ("tisa-dao-dien-edit", "motion", "goi") and ph[4] == "public":
        return duoi in (".ttf", ".otf", ".woff", ".woff2", ".png", ".svg", ".json", ".jpg", ".jpeg", ".webp", ".gif")
    if len(ph) == 3 and ph[0].startswith("tisa-edit-") and ph[1] == "demo":
        return duoi in (".mp4", ".jpg", ".jpeg", ".png", ".webp")
    return False


def gan(app, chu):
    @app.get("/tisa-video/mau-edit/{tep:path}")
    async def _mau_edit(tep: str, request: Request):
        if not chu(request):
            return HTMLResponse("Cần đăng nhập TISA BOT.", status_code=401)
        tep = tep.strip("/")
        if not tep:
            return Response(status_code=307, headers={"location": "/tisa-video/mau-edit/tisa-bat-dau/trang-mau.html"})
        goc = _goc()
        if goc is None:
            return HTMLResponse("Chưa cài bộ Video Chuyên Gia (thiếu skills/tisa-bat-dau/trang-mau.html). "
                                "Bấm Cập nhật TISA BOT rồi mở lại.", status_code=404)
        f = (goc / tep).resolve()
        try:
            ph = f.relative_to(goc).parts
        except ValueError:
            return Response(status_code=404)
        duoi = f.suffix.lower()
        if not _hop_le(ph, duoi) or not f.is_file():
            return Response(status_code=404)
        h = {"x-content-type-options": "nosniff"}
        if duoi == ".html":
            h.update({"cache-control": "no-cache", "content-security-policy": CSP})
        else:
            # mã graphic đổi theo bản cập nhật: hỏi lại máy mỗi lần (rẻ, có ETag); ảnh/phông/video giữ 1 ngày
            h["cache-control"] = "no-cache" if duoi == ".js" else "private, max-age=86400"
        return FileResponse(f, media_type=KIEU.get(duoi, "application/octet-stream"), headers=h)
