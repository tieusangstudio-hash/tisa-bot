"""tisa_trang_nhanh.py - gửi các trang riêng của TISA (Hội nhóm, Quảng Cáo, Quản lý web, Nhiều máy) cho nhanh (23/12/2026).

Trước đây mỗi lần bấm menu là đọc lại cả trang (Hội nhóm gần 280 KB) rồi nén và gửi lại từ đầu. Giờ trang được nén sẵn một lần cho mỗi bản, kèm dấu vân tay
(ETag): trình duyệt đã có đúng bản đó thì máy chủ chỉ trả lời "chưa đổi", không gửi lại chữ nào. Sửa tệp là vân tay đổi, nên không bao giờ thấy trang cũ."""
from __future__ import annotations

import gzip
import threading
import zlib
from pathlib import Path

from fastapi.responses import Response

_NHO: dict = {}      # khoá -> (dấu tệp, bản gốc, bản nén, vân tay)
_KHOA = threading.Lock()


def _goi(khoa, dau, lay) -> tuple:
    c = _NHO.get(khoa)
    if c and c[0] == dau:
        return c
    goc = lay()
    c = (dau, goc, gzip.compress(goc, 6, mtime=0), '"%08x-%x"' % (zlib.crc32(goc), len(goc)))
    with _KHOA:
        if len(_NHO) > 40:
            _NHO.clear()
        _NHO[khoa] = c
    return c


def _tra(request, c, them) -> Response:
    h = {"cache-control": "no-cache", "etag": c[3], "vary": "Accept-Encoding", **(them or {})}
    hoi = [x.strip().removeprefix("W/") for x in (request.headers.get("if-none-match") or "").split(",")]
    if c[3] in hoi:
        return Response(status_code=304, headers=h)
    if "gzip" in (request.headers.get("accept-encoding") or "").lower():
        return Response(c[2], media_type="text/html", headers={**h, "content-encoding": "gzip"})
    return Response(c[1], media_type="text/html", headers=h)


def tep(request, duong: Path, them: dict | None = None) -> Response:
    """Một tệp HTML nguyên vẹn. Thiếu tệp thì ném OSError cho nơi gọi tự báo."""
    s = Path(duong).stat()
    return _tra(request, _goi(str(duong), (s.st_mtime_ns, s.st_size), lambda: Path(duong).read_bytes()), them)
