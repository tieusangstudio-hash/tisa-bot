#!/usr/bin/env python3
"""Kho nhạc nền TISA: 94 bài không lời CC0 (dùng thương mại được), chia nhóm tâm trạng, có nhịp (bpm) và độ sôi động.
Danh mục: assets/nhac/kho-nhac.json. Tệp nhạc tìm theo thứ tự: kho của TISA BOT (~/TISABot/server/video/_kho/nhac,
hoặc biến TISA_KHO) -> assets/nhac/ -> ~/.cache/tisa-dao-dien/nhac/ (đã tải) -> tải đúng 1 bài từ Drive công khai của TISA (cần mạng).

  python nhac.py ds [--nhom kien-thuc]                      # liệt kê (nhóm, giây, bpm, sôi động)
  python nhac.py goi-y --nhom san-pham [--do-dai 45] [--so 3] [--soi-dong cao|vua|thap]
  python nhac.py nghe-thu --ten 41-san-pham-energizing.mp3,knowledge-flow.mp3 --ra DU_AN/nhac-thu.mp3
        # mỗi bài 12 giây (đoạn giữa bài), có khoảng lặng, để người dùng nghe trên điện thoại rồi chọn số
  python nhac.py lay --ten knowledge-flow.mp3               # in đường dẫn tệp (tự tải nếu thiếu)

Trong ke-hoach.json: "nhac": {"file": "knowledge-flow.mp3", "muc": -12}  (tên tệp trong kho là đủ).
Nhóm: vlog, kien-thuc, sang-trong, san-pham, soi-dong, cam-xuc, chill (xem "nhom" trong kho-nhac.json).
"""
import argparse, json, os, sys, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import ASSETS, chay, ffmpeg  # noqa: E402

DM = os.path.join(ASSETS, "nhac", "kho-nhac.json")
TAM = os.environ.get("TISA_NHAC_TAM") or os.path.expanduser("~/.cache/tisa-dao-dien/nhac")


def danh_muc():
    return json.load(open(DM, encoding="utf-8"))


def tim_bai(ten):
    for b in danh_muc()["bai"]:
        if ten in (b["tep"], b["ten"], os.path.splitext(b["tep"])[0]): return b
    return None


def lay(ten):
    """Đường dẫn tệp nhạc trong kho (tải từ Drive nếu máy chưa có). Không thấy trong kho thì trả None."""
    if os.path.isabs(ten) and os.path.exists(ten): return ten
    b = tim_bai(ten); tep = b["tep"] if b else ten
    noi = [os.environ.get("TISA_KHO", ""), os.path.expanduser("~/TISABot/server/video/_kho")]
    for g in [os.path.join(x, "nhac", tep) for x in noi if x] + [os.path.join(ASSETS, "nhac", tep), os.path.join(TAM, tep)]:
        if os.path.exists(g) and os.path.getsize(g) > 1000: return g
    if not b or not b.get("drive_id"): return None
    ra = os.path.join(TAM, tep); os.makedirs(os.path.dirname(ra), exist_ok=True)
    url = f"https://drive.usercontent.google.com/download?id={b['drive_id']}&export=download&confirm=t"
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=120) as r: d = r.read()
            if d[:15].lower().startswith(b"<!doctype html") or len(d) < 10000: raise IOError("Drive trả về trang web, không phải tệp nhạc")
            open(ra, "wb").write(d); print(f"   tải nhạc {tep} ({len(d) / 1e6:.1f} MB)", flush=True); return ra
        except Exception as e:  # noqa: BLE001
            loi = e
    print(f"! Không tải được nhạc {tep}: {loi}. Dùng nhạc có sẵn: {sorted(os.listdir(os.path.join(ASSETS, 'nhac')))[:4]}")
    return None


def goi_y(nhom, do_dai=0, so=3, soi_dong=""):
    ds = [b for b in danh_muc()["bai"] if not nhom or b["nhom"] == nhom]
    ds = [b for b in ds if not b["tep"].endswith(("-3.mp3", "-4.mp3")) or b["dai"] > 60]  # bỏ bản cắt quá ngắn
    if do_dai: ds = sorted(ds, key=lambda b: b["dai"] < do_dai + 5)
    if soi_dong:
        muc = {"cao": 0.72, "vua": 0.6, "thap": 0.45}.get(soi_dong, 0.6)
        ds = sorted(ds, key=lambda b: abs((b.get("nang_luong") or 0.6) - muc))
    chon, ten_da = [], set()
    for b in ds:  # mỗi tên bài một bản, rải nhịp khác nhau
        if b["ten"] in ten_da: continue
        if chon and min(abs((b["bpm"] or 0) - (c["bpm"] or 0)) for c in chon) < 6 and len(ds) > so * 2: continue
        chon.append(b); ten_da.add(b["ten"])
        if len(chon) == so: break
    return chon


def nghe_thu(ten, ra, giay=12):
    ds = [lay(t.strip()) for t in ten.split(",") if t.strip()]
    ds = [p for p in ds if p]
    if not ds: raise SystemExit("Không có bài nào để nghe thử.")
    loc, vao = [], []
    for i, p in enumerate(ds):
        vao += ["-ss", "30", "-t", str(giay), "-i", p]
        loc.append(f"[{i}:a]aresample=44100,aformat=channel_layouts=stereo,afade=t=in:d=0.5,afade=t=out:st={giay - 1.2}:d=1.2,apad=pad_dur=0.8[a{i}]")
    loc.append("".join(f"[a{i}]" for i in range(len(ds))) + f"concat=n={len(ds)}:v=0:a=1,loudnorm=I=-16[o]")
    os.makedirs(os.path.dirname(os.path.abspath(ra)), exist_ok=True)
    chay([ffmpeg(), "-v", "error", "-y"] + vao + ["-filter_complex", ";".join(loc), "-map", "[o]", "-b:a", "160k", ra])
    for i, p in enumerate(ds): print(f"  {i + 1}) giây {i * (giay + 0.8):.0f}: {os.path.basename(p)}")
    print("Nghe thử:", ra)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("viec", choices=["ds", "goi-y", "nghe-thu", "lay"])
    ap.add_argument("--nhom", default=""); ap.add_argument("--do-dai", type=float, default=0); ap.add_argument("--so", type=int, default=3)
    ap.add_argument("--soi-dong", default=""); ap.add_argument("--ten", default=""); ap.add_argument("--ra", default="nhac-thu.mp3")
    a = ap.parse_args()
    if a.viec == "ds":
        dm = danh_muc()
        for k, v in dm["nhom"].items(): print(f"# {k}: {v}")
        for b in dm["bai"]:
            if not a.nhom or b["nhom"] == a.nhom: print(f"{b['tep']:<48} {b['nhom']:<11} {b['dai']:>5.0f}s  {b['bpm'] or '?':>3} bpm  sôi động {b.get('nang_luong')}")
    elif a.viec == "goi-y":
        for i, b in enumerate(goi_y(a.nhom, a.do_dai, a.so, a.soi_dong), 1):
            print(f"{i}) {b['tep']} · {b['ten']} · {b['dai']:.0f}s · {b['bpm']} bpm · sôi động {b.get('nang_luong')}")
    elif a.viec == "nghe-thu":
        nghe_thu(a.ten, a.ra)
    else:
        print(lay(a.ten) or "KHÔNG CÓ")
