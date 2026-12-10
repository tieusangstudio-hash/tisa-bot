#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kho font Việt hóa của Học Viện TISA: tải về máy, lập danh mục, in bảng mẫu, sinh CSS để dựng thiết kế.

  python scripts/kho_font.py tai                 # tải kho từ Google Drive của TISA (chỉ tải tệp còn thiếu), rồi lập danh mục
  python scripts/kho_font.py danh-muc            # lập lại danh mục (đọc tên font, kiểm đủ dấu tiếng Việt)
  python scripts/kho_font.py liet-ke [loai|mã hướng]  # khong-chan | co-chan | viet-tay | trang-tri | hoa-tiet | vd sang-trong-cao-cap
  python scripts/kho_font.py mau [--ra <thư mục>]  # in bảng mẫu font ra ảnh PNG theo nhóm (để học viên chọn)
  python scripts/kho_font.py css "SVN-Gilroy" "iCiel Brush Up"   # @font-face để dán vào HTML (nhận cả mã: css K05 V12)
  python scripts/kho_font.py tim "iCiel Brush Up"                # đường dẫn tệp font (để Pillow vẽ chữ)

Kho nằm ở ~/.tisa-thiet-ke/kho-font/ (dùng chung mọi bộ não). Đọc tên và bảng ký tự bằng fontTools
(tự cài vào ~/.tisa-thiet-ke/py nếu thiếu). Phân loại, cảm giác, giấy phép lấy từ data/kho-font-phan-loai.csv.
"""
from __future__ import annotations

import argparse
import html
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

from _chung import DATA, GOC_SKILL, doc_csv, in_ra, xuat_html

KHO = Path.home() / ".tisa-thiet-ke" / "kho-font"
GOC = KHO / "goc"
DANH_MUC = KHO / "danh-muc.json"
PY = Path.home() / ".tisa-thiet-ke" / "py"
DRIVE_KHO = "1fn-3WW322fGseF6WLU1wp3QoEWpv_VNP"   # thư mục font của Học Viện TISA (chia sẻ bằng link)
VN = "ẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼẾỀỂỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪỬỮỰỲỴỶỸĐƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹđơư"
TEN_LOAI = {"khong-chan": "Không chân (sans)", "co-chan": "Có chân (serif)", "viet-tay": "Viết tay, thư pháp",
            "trang-tri": "Trang trí, tiêu đề", "hoa-tiet": "Họa tiết, khung viền (không gõ chữ)"}


def _fonttools():
    if PY.is_dir():
        sys.path.insert(0, str(PY))
    try:
        from fontTools.ttLib import TTFont  # noqa: F401
    except ImportError:
        in_ra("Đang cài fontTools (một lần)...")
        PY.mkdir(parents=True, exist_ok=True)
        subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "--target", str(PY), "fonttools"], check=False)
        sys.path.insert(0, str(PY))
    from fontTools.ttLib import TTFont
    return TTFont


# ------------------------------------------------------------------ tải
def tai(thu_muc_drive=DRIVE_KHO):
    GOC.mkdir(parents=True, exist_ok=True)
    url = f"https://drive.google.com/embeddedfolderview?id={thu_muc_drive}"
    s = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=60).read().decode("utf-8", "ignore")
    ds = re.findall(r'<a href="https://drive.google.com/file/d/([\w-]+)[^"]*"[^>]*>.*?<div class="flip-entry-title">(.*?)</div>', s, re.S)
    ds = [(i, html.unescape(t)) for i, t in ds if t.lower().endswith((".ttf", ".otf"))]
    if not ds:
        in_ra("Không đọc được danh sách tệp trên Drive (thư mục chưa chia sẻ bằng link, hoặc mất mạng).")
        return
    moi = 0
    for i, ten in ds:
        ten = re.sub(r'[\\/:*?"<>|]', "_", ten)
        p = GOC / ten
        if p.exists() and p.stat().st_size > 0:
            continue
        try:
            dl = urllib.request.urlopen(f"https://drive.google.com/uc?export=download&id={i}", timeout=120).read()
            if dl[:4] in (b"OTTO", b"\x00\x01\x00\x00", b"true", b"ttcf"):
                p.write_bytes(dl)
                moi += 1
        except Exception as e:  # noqa: BLE001
            in_ra(f"  bỏ qua {ten}: {e}")
    in_ra(f"Kho có {len(ds)} tệp font trên Drive, vừa tải thêm {moi}.")
    lap_danh_muc()


# ------------------------------------------------------------------ danh mục
def _phan_loai():
    bang = {}
    p = DATA / "kho-font-phan-loai.csv"
    if p.exists():
        for h in doc_csv("kho-font-phan-loai.csv"):
            bang[h["ho_font"].lower()] = h
    return bang


def lap_danh_muc():
    TTFont = _fonttools()
    pl = _phan_loai()
    ho = {}
    for f in sorted(GOC.glob("*")):
        if f.suffix.lower() not in (".ttf", ".otf"):
            continue
        try:
            t = TTFont(str(f), lazy=True)
            n = t["name"]
            fam = (n.getDebugName(16) or n.getDebugName(1) or f.stem).strip()
            kieu = (n.getDebugName(17) or n.getDebugName(2) or "Regular").strip()
            cm = t.getBestCmap() or {}
            phu = round(sum(ord(c) in cm for c in VN) / len(VN), 2)
            os2 = t["OS/2"] if "OS/2" in t else None
            dam = int(getattr(os2, "usWeightClass", 400) or 400)
            nghieng = bool(os2 and (os2.fsSelection & 1)) or bool(re.search(r"italic|oblique", kieu, re.I))
        except Exception as e:  # noqa: BLE001
            in_ra(f"  không đọc được {f.name}: {e}")
            continue
        # tên họ ghi kiểu (vd "iCiel Ciao Bella" kiểu "Flowers") là font họa tiết riêng: tách ra
        rieng = f"{fam} {kieu}".lower()
        if rieng in pl:
            fam, kieu = f"{fam} {kieu}", "Regular"
        g = ho.setdefault(fam, {"ho_font": fam, "kieu": {}, "vn": 0.0})
        khoa = f"{kieu}|{dam}|{int(nghieng)}"
        cu = g["kieu"].get(khoa)
        if cu is None or (f.suffix.lower() == ".otf" and not cu["tep"].endswith(".otf")):
            g["kieu"][khoa] = {"ten": kieu, "dam": dam, "nghieng": nghieng, "tep": str(f), "vn": phu}
        g["vn"] = max(g["vn"], phu)
    ra = []
    for fam, g in sorted(ho.items(), key=lambda x: x[0].lower()):
        info = pl.get(fam.lower(), {})
        if info.get("loai") != "hoa-tiet" and g["vn"] >= 0.95:   # bỏ kiểu họa tiết lẫn trong họ chữ (không gõ được tiếng Việt)
            g["kieu"] = {k: v for k, v in g["kieu"].items() if v["vn"] >= 0.9}
        ra.append({"ho_font": fam, "loai": info.get("loai") or "chua-phan-loai",
                   "cam_giac": info.get("cam_giac", ""), "hop_phong_cach": info.get("hop_phong_cach", ""),
                   "giay_phep": info.get("giay_phep") or "chua-ro", "ghi_chu": info.get("ghi_chu", ""),
                   "du_dau_tieng_viet": g["vn"] >= 0.95,
                   "kieu": sorted(g["kieu"].values(), key=lambda k: (k["nghieng"], k["dam"]))})
    DANH_MUC.write_text(json.dumps(ra, ensure_ascii=False, indent=1), encoding="utf-8")
    du = sum(1 for x in ra if x["du_dau_tieng_viet"])
    in_ra(f"Danh mục: {len(ra)} họ font, {du} họ gõ đủ dấu tiếng Việt. Lưu ở {DANH_MUC}")
    chua = [x["ho_font"] for x in ra if x["loai"] == "chua-phan-loai"]
    if chua:
        in_ra("Chưa phân loại (thêm vào data/kho-font-phan-loai.csv): " + ", ".join(chua))
    return ra


def doc_danh_muc():
    if not DANH_MUC.exists():
        if any(GOC.glob("*.?tf")):
            return lap_danh_muc()
        in_ra("Chưa có kho font trên máy. Chạy: python scripts/kho_font.py tai")
        sys.exit(3)
    return json.loads(DANH_MUC.read_text(encoding="utf-8"))


def co_ma():
    """[(mã, họ font)] theo đúng thứ tự in trên bảng mẫu: K01.. không chân, C.. có chân, V.. viết tay, T.. trang trí, H.. họa tiết."""
    ds = [x for x in doc_danh_muc() if x["du_dau_tieng_viet"] or x["loai"] == "hoa-tiet"]
    kq = []
    for loai in TEN_LOAI:
        for i, x in enumerate([x for x in ds if x["loai"] == loai], 1):
            kq.append((f"{loai[:1].upper()}{i:02d}", x))
    return kq


def tim_ho(ten):
    ma = {m: x for m, x in co_ma()}
    if ten.upper() in ma:
        return ma[ten.upper()]
    for x in doc_danh_muc():
        if x["ho_font"].lower() == ten.lower():
            return x
    return None


def css(ho_ds: list[str]) -> str:
    """@font-face cho các họ font trong kho (họ nào không có trong kho thì bỏ qua: dùng Google Fonts)."""
    dong = []
    for ten in ho_ds:
        x = tim_ho(ten)
        if not x:
            continue
        if x["ho_font"] != ten:
            dong.append(f"/* {ten} = {x['ho_font']} */")
        for k in x["kieu"]:
            u = Path(k["tep"]).resolve().as_uri()
            fmt = "opentype" if k["tep"].lower().endswith(".otf") else "truetype"
            dong.append(f'@font-face{{font-family:"{x["ho_font"]}";src:url("{u}") format("{fmt}");'
                        f'font-weight:{k["dam"]};font-style:{"italic" if k["nghieng"] else "normal"};font-display:block}}')
    return "\n".join(dong)


# ------------------------------------------------------------------ bảng mẫu
NHAN_GP = {"tu-do": ("Dùng thương mại tự do", "#1B7F4B"), "can-mua": ("Thương mại cần mua bản quyền", "#B3261E"),
           "chua-ro": ("Chưa rõ giấy phép", "#8A6D00")}


def mau(ra: Path, loai_chon=None):
    ds = [x for x in doc_danh_muc() if x["du_dau_tieng_viet"] or x["loai"] == "hoa-tiet"]
    if loai_chon == "chua-phan-loai":   # dùng khi thêm font mới: in hết font chưa phân loại để xem rồi phân loại
        ds = [x for x in doc_danh_muc() if x["loai"] == "chua-phan-loai"]
        TEN_LOAI["chua-phan-loai"] = "Chưa phân loại"
    ra.mkdir(parents=True, exist_ok=True)
    tao = []
    for loai, ten_loai in TEN_LOAI.items():
        if loai_chon and loai != loai_chon:
            continue
        nhom = [x for x in ds if x["loai"] == loai]
        for trang in range(0, len(nhom), 10):
            phan = nhom[trang: trang + 10]
            the = []
            for i, x in enumerate(phan, trang + 1):
                k = min(x["kieu"], key=lambda k: (k["nghieng"], abs(k["dam"] - 500)))
                gp, mau_gp = NHAN_GP.get(x["giay_phep"], NHAN_GP["chua-ro"])
                fam = html.escape(x["ho_font"])
                if loai == "hoa-tiet":
                    mau1, mau2 = "abcdefghijklm", "nopqrstuvwxyz ABCDEFGHIJ"
                else:
                    mau1, mau2 = "Thương Hiệu Việt", "Chất lượng tạo niềm tin · Ắ Ặ Ể Ộ Ợ Ữ đ 2026"
                the.append(f'''<div class="the"><div class="dau"><b>{loai[:1].upper()}{i:02d}. {fam}</b>
<span>{len(x["kieu"])} kiểu · {html.escape(x["cam_giac"] or "")}</span><i style="background:{mau_gp}">{gp}</i></div>
<div class="m1" style="font-family:'{fam}';font-weight:{k["dam"]}">{mau1}</div>
<div class="m2" style="font-family:'{fam}';font-weight:{k["dam"]}">{mau2}</div></div>''')
            cao = 150 + ((len(phan) + 1) // 2) * 265
            trang_html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
{css([x["ho_font"] for x in phan])}
body{{margin:0;width:1600px;height:{cao}px;background:#F6F4EF;font-family:Helvetica,Arial,sans-serif;color:#1d1d1f}}
h1{{margin:0;padding:40px 48px 10px;font-size:34px}} h1 small{{font-weight:400;color:#777;font-size:20px;margin-left:12px}}
.luoi{{display:grid;grid-template-columns:1fr 1fr;gap:20px;padding:10px 48px}}
.the{{background:#fff;border-radius:16px;padding:22px 26px;height:200px;box-sizing:border-box;overflow:hidden;box-shadow:0 1px 3px #0001}}
.dau{{display:flex;gap:10px;align-items:center;font-size:17px}} .dau span{{color:#777;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.dau i{{font-style:normal;color:#fff;font-size:13px;padding:3px 9px;border-radius:20px;white-space:nowrap}}
.m1{{font-size:64px;line-height:1.25;margin-top:14px;white-space:nowrap;overflow:hidden}}
.m2{{font-size:26px;color:#444;white-space:nowrap;overflow:hidden}}
</style></head><body><h1>Kho font TISA · {ten_loai}<small>trang {trang // 10 + 1}, mã {loai[:1].upper()}xx</small></h1>
<div class="luoi">{"".join(the)}</div></body></html>'''
            ten = f"mau-font-{loai}-{trang // 10 + 1}"
            p_html = ra / f"{ten}.html"
            p_html.write_text(trang_html, encoding="utf-8")
            xuat_html(p_html, ra / f"{ten}.png", 1600, cao)
            p_html.unlink()
            tao.append(str(ra / f"{ten}.png"))
    in_ra(f"Đã in {len(tao)} trang mẫu font:")
    for t in tao:
        in_ra("  " + t)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("lenh", choices=["tai", "danh-muc", "liet-ke", "mau", "css", "tim"])
    ap.add_argument("tham_so", nargs="*")
    ap.add_argument("--ra", help="thư mục ra cho bảng mẫu (mặc định: mau-font/ trong skill)")
    ap.add_argument("--drive", default=DRIVE_KHO, help="ID thư mục Google Drive chứa font")
    a = ap.parse_args()
    if a.lenh == "tai":
        tai(a.drive)
    elif a.lenh == "danh-muc":
        lap_danh_muc()
    elif a.lenh == "liet-ke":
        loc = a.tham_so[0] if a.tham_so else None
        for m, x in co_ma():
            if not loc or x["loai"] == loc or loc in x["hop_phong_cach"]:
                dam = sorted({k["dam"] for k in x["kieu"]})
                in_ra(f'- {m} {x["ho_font"]} [{x["loai"]}] độ đậm {dam} · {x["cam_giac"]} · hợp: {x["hop_phong_cach"]} · giấy phép: {x["giay_phep"]}')
    elif a.lenh == "mau":
        mau(Path(a.ra) if a.ra else GOC_SKILL / "mau-font", a.tham_so[0] if a.tham_so else None)
    elif a.lenh == "css":
        in_ra(css(a.tham_so))
    elif a.lenh == "tim":
        for ten in a.tham_so:
            x = tim_ho(ten)
            in_ra(json.dumps(x["kieu"] if x else None, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
