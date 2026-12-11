"""Trang xem 15 mẫu edit video (bộ Video Chuyên Gia) — /tisa-video/mau-edit/  (V4.43, V4.44)

Trang là MỘT tệp làm sẵn trong skill: skills/tisa-bat-dau/trang-mau.html, chứa sẵn mã graphic thật của từng mẫu, phông,
ảnh và video nền (V4.44): mở là chạy, không gọi thêm tệp nào, không vẽ video, không chạy lệnh gì.
Có trên mọi máy TISA BOT. Cộng sự gửi link TƯƠNG ĐỐI (/tisa-video/mau-edit/) nên mở bằng localhost, IP, tên miền
hay Cloudflare đều đúng địa chỉ đang dùng.

Chỉ phát: tisa-bat-dau/trang-mau.html, và tisa-edit-*/demo/* (video demo cho mẫu nhân bản 16+ chưa có graphic HTML).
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
       "media-src 'self' blob: data:; font-src 'self' data:; connect-src 'self' data: blob:; form-action 'none'; frame-ancestors 'self'")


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
            h["cache-control"] = "private, max-age=86400"
        return FileResponse(f, media_type=KIEU.get(duoi, "application/octet-stream"), headers=h)
