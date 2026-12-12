#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tạo ảnh bằng SnapGen (Nano Banana 3, tới 4K; SnapGen đã bỏ Nano Banana Pro 12/2026) với ẢNH THẬT làm tham chiếu để giữ đúng nhân vật, sản phẩm.

  python scripts/tao_anh_snapgen.py "<prompt tiếng Anh>" --ra anh/ket-qua.png [--ti-le 4:5] [--do-phan-giai 2K]
         [--anh-mau anh/nguoi-that.jpg anh/san-pham.png] [--model nano-banana-3 | nano-banana-2.1 | nano-banana-2-lite] [--phong-cach Photorealistic]
  python scripts/tao_anh_snapgen.py --so-du          # xem còn bao nhiêu credit (không tốn)
  python scripts/tao_anh_snapgen.py --cho <mã> --ra anh/x.png   # chờ tiếp một lượt đã gửi (không tốn thêm)

SnapGen thỉnh thoảng kẹt ở hàng chờ (đứng 1% nhiều phút, chưa trừ credit). Quá --cho-toi-da giây (mặc định 300)
thì script dừng, in mã lượt; chuyển sang ChatGPT Image cho kịp, lúc sau xem lại bằng --cho <mã>.

TỐN CREDIT THẬT (~3 credit ảnh 1K, nhiều hơn với 2K/4K): chỉ chạy khi học viên đã duyệt số ảnh.
Khóa: biến SNAPGEN_API_KEY hoặc khóa đã dán ở TISA BOT > Kết nối > snapgen. Không in khóa.
Ảnh tham chiếu trên máy được tải lên SnapGen (miễn phí, link sống 7 ngày) rồi gửi kèm lệnh tạo.
SnapGen hay đổi model: script tự kiểm tài liệu docs.snapgen.ai mỗi 7 ngày (kiem_snapgen.py của skill tisa-tao-video-ai,
miễn phí), đổi luật thì in BÁO HỌC VIÊN. Model bị bỏ trả 400 MODEL_NOT_SUPPORTED_BY_GOOGLE, không trừ credit.
"""
from __future__ import annotations

import argparse
import sys
import time
import urllib.request
from pathlib import Path

SERVER = Path.home() / "TISABot" / "server"
BASE = "https://api.snapgen.ai/uapi/v1"
TI_LE = {"1:1", "16:9", "9:16", "3:4", "4:3"}  # SnapGen chỉ nhận 5 tỉ lệ này; 4:5 thì dùng 3:4 rồi cắt


def _mo_dun():
    if not SERVER.exists():
        raise SystemExit("Không thấy TISA BOT trên máy này. SnapGen chỉ dùng được trong TISA BOT (hoặc qua công cụ snapgen_tao_anh).")
    sys.path.insert(0, str(SERVER))
    import tisa_video_broll_ai as sg  # noqa: E402
    k = sg.lay_khoa(SERVER)
    if not k:
        raise SystemExit("Chưa có khóa SnapGen. Vào TISA BOT > Kết nối > snapgen để dán API key.")
    return sg, k


def _kiem_api_dinh_ky():
    d = Path(__file__).resolve().parents[2] / "tisa-tao-video-ai" / "scripts" / "tisa"
    if not (d / "kiem_snapgen.py").is_file():
        return
    try:
        sys.path.insert(0, str(d))
        import kiem_snapgen  # noqa: E402
        kiem_snapgen.kiem_dinh_ky(7)
    except Exception:  # noqa: BLE001
        pass


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("prompt", nargs="?")
    ap.add_argument("--ra")
    ap.add_argument("--ti-le", default="1:1")
    ap.add_argument("--do-phan-giai", default="2K", choices=["1K", "2K", "4K"])
    ap.add_argument("--anh-mau", nargs="*", default=[])
    ap.add_argument("--model", default="nano-banana-3")
    ap.add_argument("--phong-cach", default="Photorealistic")
    ap.add_argument("--so-du", action="store_true")
    ap.add_argument("--cho", default="", help="mã lượt đã gửi, chỉ chờ và tải về")
    ap.add_argument("--cho-toi-da", type=int, default=300)
    a = ap.parse_args()
    sg, khoa = _mo_dun()
    import httpx
    if a.so_du:
        d = sg.so_du(khoa)
        print({k: v for k, v in (d or {}).items() if "key" not in str(k).lower()})
        return
    if a.cho:
        if not a.ra:
            ap.error("cần --ra")
        _tai(sg, khoa, a.cho, Path(a.ra), a.cho_toi_da)
        return
    if not (a.prompt and a.ra):
        ap.error("cần prompt và --ra")
    _kiem_api_dinh_ky()
    refs = []
    for f in a.anh_mau:
        url, _ = sg.tai_len(khoa, Path(f))
        refs.append(url)
    truong = [("prompt", a.prompt), ("model", a.model), ("aspect_ratio", a.ti_le if a.ti_le in TI_LE else {"4:5": "3:4", "5:4": "4:3", "2:3": "3:4", "3:2": "4:3"}.get(a.ti_le, "1:1")),
              ("resolution", a.do_phan_giai)]
    if a.phong_cach:
        truong.append(("style", a.phong_cach))
    truong += [("file_urls", u) for u in refs[:4]]
    with httpx.Client(timeout=120) as c:
        r = c.post(BASE + "/generate_image", headers=sg._h(khoa), files=[(k, (None, str(v))) for k, v in truong])
    if r.status_code >= 400:
        raise SystemExit(sg._loi_api(r))
    d = r.json() or {}
    uid = str(d.get("uuid") or d.get("id") or (d.get("data") or {}).get("uuid") or "")
    if not uid:
        raise SystemExit("SnapGen không trả mã lượt tạo.")
    print(f"Đang tạo (mã {uid}), thường 20 đến 120 giây...", flush=True)
    _tai(sg, khoa, uid, Path(a.ra), a.cho_toi_da)


def _tai(sg, khoa, uid, ra: Path, cho_toi_da: int):
    try:
        link, _ = sg.cho_link(khoa, uid, cho_toi_da=cho_toi_da)
    except RuntimeError as e:
        raise SystemExit(f"{e} Mã lượt: {uid}. Chuyển sang ChatGPT Image cho kịp; sau xem lại: --cho {uid} --ra {ra}")
    ra.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(link, ra)  # noqa: S310
    # SnapGen hay trả JPEG: đổi đuôi cho khớp nội dung
    dau = ra.read_bytes()[:4]
    if dau.startswith(b"\xff\xd8") and ra.suffix.lower() == ".png":
        moi = ra.with_suffix(".jpg")
        ra.rename(moi)
        ra = moi
    print(f"Đã lưu {ra}")


if __name__ == "__main__":
    t = time.time()
    main()
