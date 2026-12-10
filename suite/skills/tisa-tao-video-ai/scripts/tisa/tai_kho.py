#!/usr/bin/env python3
"""Tải kho font / nhạc / hiệu ứng âm thanh của TISA về ~/.tisa-video/kho/.

  tai_kho.py trang-thai
  tai_kho.py tai --phan nhac font               # tải gói zip từ Google Drive (mã trong kho-data/nguon.json)
  tai_kho.py tai --phan sfx --dong-y-sfx        # kho SFX chưa rõ bản quyền: phải đồng ý mới tải
  tai_kho.py tai --tu-thu-muc ~/TISABot/server/video/_kho   # máy có TISA BOT: tạo liên kết, không tải lại
"""
import argparse
import json
import os
import re
import shutil
import sys
import urllib.request
import zipfile
from pathlib import Path

GOC = Path(__file__).resolve().parents[2]
NGUON = GOC / "kho-data" / "nguon.json"
KHO = Path.home() / ".tisa-video" / "kho"
PHAN = ["font", "nhac", "sfx"]


def dem(d):
    return len([x for x in d.iterdir() if x.is_file() and not x.name.startswith(".")]) if d.is_dir() else 0


def trang_thai(_a):
    for p in PHAN:
        d = KHO / p
        print("%-5s %s %s" % (p, ("%d tệp" % dem(d)) if dem(d) else "chưa có", "(liên kết)" if d.is_symlink() else ""))


def _tai_drive(ma, dich):
    """Tải tệp Google Drive công khai (có xử lý trang xác nhận tệp lớn)."""
    url = "https://drive.usercontent.google.com/download?id=%s&export=download&confirm=t" % ma
    rq = urllib.request.Request(url, headers={"User-Agent": "TISA-Video/1.0"})
    with urllib.request.urlopen(rq, timeout=120) as r:
        loai = r.headers.get("Content-Type", "")
        if "text/html" in loai:
            html = r.read(200000).decode("utf-8", "replace")
            m = re.search(r'name="uuid" value="([^"]+)"', html)
            if not m:
                sys.exit("Drive không cho tải tự động (tệp chưa chia sẻ 'Bất kỳ ai có đường liên kết'?).")
            return _tai_url(url + "&uuid=" + m.group(1), dich)
        return _ghi_luong(r, dich)


def _tai_url(url, dich):
    rq = urllib.request.Request(url, headers={"User-Agent": "TISA-Video/1.0"})
    with urllib.request.urlopen(rq, timeout=120) as r:
        return _ghi_luong(r, dich)


def _ghi_luong(r, dich):
    tong = int(r.headers.get("Content-Length") or 0)
    da = 0
    with open(dich, "wb") as f:
        while True:
            k = r.read(1 << 20)
            if not k:
                break
            f.write(k)
            da += len(k)
            if tong:
                print("\r  %d/%d MB" % (da >> 20, tong >> 20), end="", flush=True)
    print()
    return dich


def tai(a):
    KHO.mkdir(parents=True, exist_ok=True)
    phan = a.phan or ["font", "nhac"]
    if "sfx" in phan and not a.dong_y_sfx and not a.tu_thu_muc:
        sys.exit("Kho SFX 106 tệp chưa rõ nguồn/bản quyền. Hỏi học viên; đồng ý thì chạy lại kèm --dong-y-sfx. "
                 "Mặc định đã có 86 SFX Mixkit trong thu-vien-sfx/.")
    if a.tu_thu_muc:
        nguon = Path(os.path.expanduser(a.tu_thu_muc))
        for p in phan:
            if not (nguon / p).is_dir():
                print("bỏ qua %s: không thấy %s" % (p, nguon / p))
                continue
            d = KHO / p
            if d.exists() or d.is_symlink():
                print("%s đã có, giữ nguyên." % p)
                continue
            d.symlink_to(nguon / p, target_is_directory=True)
            print("%s → liên kết tới %s (%d tệp)" % (p, nguon / p, dem(d)))
        return
    cau_hinh = json.loads(NGUON.read_text(encoding="utf-8")) if NGUON.exists() else {}
    for p in phan:
        ma = (cau_hinh.get(p) or {}).get("drive_id", "")
        if not ma:
            print("%s: chưa có mã tải tự động. Tải tay ở %s, giải nén vào %s"
                  % (p, cau_hinh.get("thu_muc_drive", "thư mục Drive của TISA"), KHO / p))
            continue
        if dem(KHO / p):
            print("%s đã có %d tệp, bỏ qua (xóa thư mục để tải lại)." % (p, dem(KHO / p)))
            continue
        z = KHO / ("_%s.zip" % p)
        print("Tải %s…" % p)
        _tai_drive(ma, z)
        tam = KHO / ("_%s_tam" % p)
        with zipfile.ZipFile(z) as zf:
            for ten in zf.namelist():
                if ten.startswith("/") or ".." in Path(ten).parts:
                    sys.exit("Gói zip có đường dẫn lạ, dừng: %s" % ten)
            zf.extractall(tam)
        con = [x for x in tam.iterdir() if not x.name.startswith(("__MACOSX", "."))]
        goc = con[0] if len(con) == 1 and con[0].is_dir() else tam
        shutil.move(str(goc), str(KHO / p))
        shutil.rmtree(tam, ignore_errors=True)
        z.unlink(missing_ok=True)
        print("%s: %d tệp" % (p, dem(KHO / p)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="lenh", required=True)
    sp.add_parser("trang-thai").set_defaults(f=trang_thai)
    p = sp.add_parser("tai")
    p.add_argument("--phan", nargs="*", choices=PHAN)
    p.add_argument("--dong-y-sfx", action="store_true")
    p.add_argument("--tu-thu-muc")
    p.set_defaults(f=tai)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
