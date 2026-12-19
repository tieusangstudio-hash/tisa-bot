#!/usr/bin/env python3
"""Dạng 2 – NHIỀU CLIP GHÉP (học viên gửi 20–30 clip ngắn, thường không lời). Quy trình: references/nhieu-clip.md

1) XEM: duyệt mọi clip, đo chất lượng, chọn đoạn A–B đẹp, làm ảnh lưới để AI mở xem nội dung
   python ghep_clip.py xem --thu-muc DU_AN/nguon/clip --du-an DU_AN [--giay-toi-da 50]
   Ra: DU_AN/clip-xem.json (mỗi clip: giây, khung, tiếng/lời nói, rung, nét, sáng, A–B, điểm, cảnh báo)
       DU_AN/clip-luoi.jpg (+ clip-luoi-2.jpg… nếu > 30 clip), DU_AN/clip-xem/NN.jpg (khung giữa từng clip)
2) AI viết DU_AN/ds-clip.json theo mạch mở–thân–kết (chép "ds_nhap" trong clip-xem.json rồi xếp lại):
   [{"file": "nguon/clip/IMG_1.mp4"}, {"file": "nguon/clip/IMG_7.mov", "a": 1.2, "b": 5.0, "chuyen": "mo"}, ...]
   Khóa tuỳ chọn mỗi clip: a, b (giữ đúng đoạn này) · phach (số phách riêng) · chuyen "cat"|"mo" (cảnh vào)
   · toc (0.5 = chậm một nửa, hợp clip 60 khung/giây) · x, y (0..1: chỗ cắt khung khi clip khác chiều, 0.5 = giữa)
3) THEO NHẠC: cắt đúng phách, chuyển cảnh trên phách, kết slowmotion + tối dần + nhạc nhỏ dần
   python ghep_clip.py theo-nhac --du-an DU_AN --ds DU_AN/ds-clip.json --nhac 41-san-pham-energizing.mp3
          [--do-dai 30] [--moi-canh 2|4|8] [--nhip nhanh|vua|cham] [--khung doc|ngang] [--nhac-tu dau|soi|GIÂY]
          [--chuyen tu-dong|cat|mo] [--giu-tieng-goc -20] [--giay-toi-da 50]
   Ra: DU_AN/nguon/ghep-nhac.mp4 (đã có nhạc) + DU_AN/nguon/ghep-moc.json (mốc từng cảnh, phách, gợi ý kế hoạch)
4) KIỂM: python ghep_clip.py kiem-nhip --du-an DU_AN  (dò điểm cắt thật trong video, đo lại phách từ tiếng, in sai lệch ms)
Lệnh nặng in "ĐANG DỞ" khi hết --giay-toi-da: chạy lại đúng lệnh đó (đã lưu tiến độ) đến khi in "XONG".

Lệnh cũ vẫn dùng được:
  python ghep_clip.py --du-an DU_AN --ds DU_AN/ds-clip.json [--khung doc|ngang] [--chuyen 0.25]   # nối, giữ tiếng gốc
  python ghep_clip.py --goi-y clip.mp4                                                            # in đoạn A–B đẹp
"""
import argparse, hashlib, json, os, re, sys, time
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import (ASSETS, SR, chay, do_loudness, doc_am, doc_json, doc_khung, ffmpeg, ghi_json,  # noqa: E402
                   ghi_wav, tham_so_video, thong_tin)
import nhip_nhac  # noqa: E402

DUOI = (".mp4", ".mov", ".m4v")
PHIEN_BAN_XEM = 3


# ======================================================================
# Tiện ích
def sap_tu_nhien(s):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r"(\d+)", s)]


def tuong_doi(p, du_an):
    p = os.path.abspath(p); g = os.path.abspath(du_an)
    return os.path.relpath(p, g) if p.startswith(g + os.sep) else p


def tim_tep(f, du_an):
    if os.path.isabs(f) and os.path.exists(f): return f
    for g in (os.path.join(du_an, f), os.path.join(du_an, "nguon", "clip", f), os.path.join(du_an, "nguon", f)):
        if os.path.exists(g): return g
    raise SystemExit(f"Không thấy clip: {f}")


def khoa_tep(p, *them):
    st = os.stat(p)
    return hashlib.md5("|".join(map(str, (os.path.abspath(p), st.st_size, int(st.st_mtime)) + them)).encode()).hexdigest()[:10]


def lay_nhac(ten, du_an=None):
    """Tìm tệp nhạc: đường dẫn có sẵn -> nhac.lay (kho TISA BOT, assets/nhac, đã tải, tải Drive) -> tìm tạm tại chỗ."""
    for p in (ten, os.path.join(du_an or "", ten)):
        if p and os.path.isfile(p): return os.path.abspath(p)
    try:
        from nhac import lay  # công cụ kho nhạc chung (scripts/nhac.py)
        p = lay(ten)
        if p and os.path.exists(p): return p
    except SystemExit:
        raise
    except Exception:  # noqa: BLE001
        pass
    skill = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    noi = [os.environ.get("TISA_KHO", ""), os.path.expanduser("~/TISABot/server/video/_kho"),
           os.path.join(skill, "..", "..", "..", "server", "video", "_kho")]
    for g in [os.path.join(x, "nhac", ten) for x in noi if x] + [os.path.join(ASSETS, "nhac", ten)]:
        if os.path.isfile(g): return os.path.abspath(g)
    dm = os.path.join(ASSETS, "nhac", "kho-nhac.json")
    bai = next((b for b in doc_json(dm)["bai"] if ten in (b["tep"], b["ten"], os.path.splitext(b["tep"])[0])), None) if os.path.exists(dm) else None
    if bai and bai.get("drive_id"):
        import urllib.request
        ra = os.path.join(du_an or ".", "nhac", bai["tep"]); os.makedirs(os.path.dirname(ra), exist_ok=True)
        url = f"https://drive.usercontent.google.com/download?id={bai['drive_id']}&export=download&confirm=t"
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=120) as r:
            d = r.read()
        if len(d) > 10000 and not d[:15].lower().startswith(b"<!doctype html"):
            open(ra, "wb").write(d); return ra
    raise SystemExit(f"Không tìm thấy nhạc '{ten}'. Xem: python scripts/nhac.py ds")


class DongHo:
    def __init__(self, toi_da):
        self.t0 = time.time(); self.toi_da = toi_da

    def het(self):
        return bool(self.toi_da) and time.time() - self.t0 > self.toi_da

    def __str__(self):
        return f"{time.time() - self.t0:.1f} s"


def lam_muot(x, w):
    if len(x) < 3 or w < 2: return x.copy()
    w = min(w, len(x))
    return np.convolve(np.pad(x, (w // 2, w - 1 - w // 2), mode="edge"), np.ones(w) / w, "valid")


# ======================================================================
# 1) XEM CLIP
def do_hinh(p, info):
    """Đọc khung nhỏ: rung (lệch pha từng cặp khung), lia máy, độ nét (phương sai Laplace), độ sáng, cắt trong clip."""
    dur = max(0.1, info["thoi_luong"]); fa = 8.0 if dur <= 40 else max(2.0, 320.0 / dur)
    if info["rong"] >= info["cao"]:
        w = 256; h = max(32, int(round(256 * info["cao"] / max(1, info["rong"]) / 2)) * 2)
    else:
        h = 256; w = max(32, int(round(256 * info["rong"] / max(1, info["cao"]) / 2)) * 2)
    win = np.outer(np.hanning(h), np.hanning(w)).astype(np.float32)
    sang, net, dich, khac = [], [], [], []
    F0 = g0 = None
    for f in doc_khung(p, w, h, fps=fa):
        g = f.astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
        sang.append(float(g.mean()))
        lap = 4 * g[1:-1, 1:-1] - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]
        net.append(float(lap.var()))
        F = np.fft.rfft2((g - g.mean()) * win)
        if F0 is not None:
            R = F * np.conj(F0); R /= np.abs(R) + 1e-6
            r = np.fft.irfft2(R, s=g.shape)
            iy, ix = np.unravel_index(int(np.argmax(r)), r.shape)

            def tinh(c, n, lay):
                a, b, d = lay(c - 1), lay(c), lay(c + 1); m = a - 2 * b + d
                v = c + (0.5 * (a - d) / m if m < 0 else 0)
                return v - n if v > n / 2 else v
            dy = tinh(iy, h, lambda k: r[k % h, ix]); dx = tinh(ix, w, lambda k: r[iy, k % w])
            dich.append((dx, dy)); khac.append(float(np.abs(g - g0).mean()))
        F0, g0 = F, g
    n = len(sang)
    if n == 0:
        raise SystemExit(f"Không đọc được hình: {p}")
    d = np.array(dich) if dich else np.zeros((0, 2))
    kh = np.array(khac)
    # cắt cảnh bên trong clip (clip đã dựng sẵn): khác biệt vọt lên
    cat = []
    if len(kh) > 4:
        md = np.median(kh)
        for i in np.where((kh > max(18.0, 4 * md)))[0]:
            cat.append(round((i + 1) / fa, 2))
    if len(d):
        muot = np.stack([lam_muot(d[:, 0], 5), lam_muot(d[:, 1], 5)], 1)
        rung = np.hypot(*(d - muot).T) / max(w, h) * 100           # % cạnh dài, mỗi bước khung phân tích
        lia = np.hypot(*muot.T) * fa / max(w, h) * 100              # % cạnh dài mỗi giây
        if cat:  # bước đi qua điểm cắt không phải rung
            for c in cat:
                i = int(round(c * fa)) - 1
                rung[max(0, i - 2):i + 3] = np.median(rung)
    else:
        rung = lia = np.zeros(0)
    return {"fa": fa, "sang": np.array(sang), "net": np.array(net), "rung": rung, "lia": lia, "cat": cat, "w": w, "h": h}


def chon_ab(hinh, dur, dai=6.0):
    """Đoạn A–B đẹp nhất: nét, ít rung, đủ sáng, không vắt qua điểm cắt; bỏ 0,3 s đầu / 0,2 s cuối (lúc bấm máy)."""
    fa = hinh["fa"]; n = len(hinh["sang"])
    a0, b0 = min(0.3, dur * 0.1), max(min(dur - 0.2, dur * 0.95), min(0.3, dur * 0.1) + 0.1)
    L = min(dai, b0 - a0)
    nw = max(1, int(round(L * fa)))
    i0, i1 = int(np.ceil(a0 * fa)), max(int(np.ceil(a0 * fa)), int(np.floor(b0 * fa)) - nw)
    net = np.log1p(hinh["net"]); rung = np.concatenate([[0], hinh["rung"]]) if len(hinh["rung"]) else np.zeros(n)
    sang = hinh["sang"]; phat_sang = np.maximum(0, 45 - sang) + np.maximum(0, sang - 220)
    best = None
    for i in range(i0, min(i1, n - 1) + 1):
        j = min(n, i + nw)
        s = net[i:j].mean() - 1.6 * rung[i:j].mean() - 0.03 * phat_sang[i:j].mean()
        if any(i / fa < c < j / fa for c in hinh["cat"]): s -= 5
        if best is None or s > best[0]: best = (s, i)
    i = best[1] if best else 0
    a = max(a0, i / fa); b = min(b0, a + L)
    j0, j1 = int(a * fa), max(int(a * fa) + 1, int(b * fa))
    return round(a, 2), round(b, 2), {
        "rung": round(float(rung[j0:j1].mean()), 3), "net": round(float(hinh["net"][j0:j1].mean()), 1),
        "sang": round(float(sang[j0:j1].mean()), 1)}


def do_tieng(p, info):
    """Ước có lời nói không (chưa nghe thật): lời nói ngắt quãng nên nhiều khung năng lượng thấp (> 0,4; nhạc/tiếng nền
    thường < 0,3) và gần như không có tiếng trầm < 150 Hz (nhạc có bass, trống cái)."""
    if not info["co_tieng"]:
        return {"ranh": False, "loai": "khong-tieng"}
    sr = 16000
    a = doc_am(p, t=min(info["thoi_luong"], 90), sr=sr, kenh=1)
    if len(a) < sr // 2:
        return {"ranh": True, "loai": "im-lang", "db": None}
    db = float(10 * np.log10((a ** 2).mean() + 1e-12))
    if db < -55:
        return {"ranh": True, "loai": "im-lang", "db": round(db, 1)}
    n, hop = 400, 160
    k = 1 + (len(a) - n) // hop
    fr = np.lib.stride_tricks.as_strided(a, shape=(k, n), strides=(a.strides[0] * hop, a.strides[0]))
    with np.errstate(all="ignore"):
        pw = np.abs(np.fft.rfft(fr.astype(np.float64) * np.hanning(n), axis=1)) ** 2
    f = np.fft.rfftfreq(n, 1 / sr)
    tong = pw.sum(1) + 1e-12
    song = 10 * np.log10(tong) > 10 * np.log10(tong).max() - 30
    tram = float(np.median((pw[:, f < 150].sum(1) / tong)[song])) if song.any() else 0.0
    thap = float((tong < 0.5 * lam_muot(tong, 100)).mean())  # dưới nửa trung bình cục bộ 1 s
    diem = 0.55 * float(np.clip((thap - 0.25) / 0.25, 0, 1)) + 0.45 * float(np.clip((0.15 - tram) / 0.1, 0, 1))
    loai = "co-loi-noi" if diem >= 0.7 else ("co-the-co-loi" if diem >= 0.45 else "tieng-nen")
    return {"ranh": True, "loai": loai, "db": round(db, 1), "diem_loi_noi": round(diem, 2),
            "ty_le_thap": round(thap, 2), "ty_le_tram": round(tram, 3)}


def khung_giua(p, info, giay, canh=420):
    if info["rong"] >= info["cao"]:
        w = canh; h = max(2, int(round(canh * info["cao"] / max(1, info["rong"]) / 2)) * 2)
    else:
        h = canh; w = max(2, int(round(canh * info["rong"] / max(1, info["cao"]) / 2)) * 2)
    for f in doc_khung(p, w, h, ss=max(0.0, giay)):
        return Image.fromarray(f)
    for f in doc_khung(p, w, h):
        return Image.fromarray(f)
    return Image.new("RGB", (w, h), (40, 40, 40))


def phan_tich_clip(p):
    info = thong_tin(p)
    hinh = do_hinh(p, info)
    a, b, ab = chon_ab(hinh, info["thoi_luong"])
    return info, hinh, a, b, ab


def goi_y(p):
    """Lệnh cũ --goi-y: in đoạn A–B đẹp nhất của 1 clip."""
    info, hinh, a, b, ab = phan_tich_clip(p)
    print(json.dumps({"a": a, "b": b, **ab, "ghi_chu": "đoạn nét + ít rung nhất; vẫn phải xem ảnh khung để xác nhận"}, ensure_ascii=False))


def _font(co):
    for f in ("BeVietnamPro-Bold.ttf", "Montserrat-Bold.ttf"):
        p = os.path.join(ASSETS, "fonts", f)
        if os.path.exists(p): return ImageFont.truetype(p, co)
    return ImageFont.load_default()


def ve_luoi(ds, du_an, moi_anh=30):
    """Ảnh lưới: mỗi ô 1 khung giữa A–B + số thứ tự, giây, khung, A–B, cảnh báo. Trả danh sách tệp."""
    ra = []
    f1, f2 = _font(24), _font(19)
    for so_anh, k in enumerate(range(0, len(ds), moi_anh)):
        nhom = ds[k:k + moi_anh]
        cot = 4 if len(nhom) <= 12 else 6
        o, chu = 300, 70
        hang = (len(nhom) + cot - 1) // cot
        im = Image.new("RGB", (cot * (o + 10) + 10, hang * (o + chu + 10) + 10), (18, 18, 18))
        d = ImageDraw.Draw(im)
        for i, c in enumerate(nhom):
            x = 10 + (i % cot) * (o + 10); y = 10 + (i // cot) * (o + chu + 10)
            d.rectangle([x, y, x + o, y + o], fill=(40, 40, 40))
            try:
                t = Image.open(os.path.join(du_an, c["anh"])).convert("RGB"); t.thumbnail((o, o))
                im.paste(t, (x + (o - t.width) // 2, y + (o - t.height) // 2))
            except Exception:  # noqa: BLE001
                pass
            nhan = f"#{c['so']:02d}"
            d.rectangle([x, y, x + 62, y + 34], fill=(229, 9, 20)); d.text((x + 6, y + 3), nhan, font=f1, fill="white")
            d.text((x, y + o + 4), f"{c['thoi_luong']:.1f}s · {'dọc' if c['khung'] == 'doc' else 'ngang'} · A–B {c['a']:.1f}–{c['b']:.1f}",
                   font=f2, fill=(235, 235, 235))
            cb = ", ".join(c["canh_bao"]) if c["canh_bao"] else "ổn"
            while d.textlength(cb, font=f2) > o and len(cb) > 4: cb = cb[:-2].rstrip(" ,") + "…"
            d.text((x, y + o + 30), cb, font=f2,
                   fill=(255, 170, 60) if c["canh_bao"] else (120, 220, 120))
        ten = "clip-luoi.jpg" if so_anh == 0 else f"clip-luoi-{so_anh + 1}.jpg"
        im.save(os.path.join(du_an, ten), quality=86); ra.append(ten)
    return ra


def lenh_xem(x):
    du_an = x.du_an; thu_muc = x.thu_muc or os.path.join(du_an, "nguon", "clip")
    ds = sorted([f for f in os.listdir(thu_muc) if f.lower().endswith(DUOI) and not f.startswith(".")], key=sap_tu_nhien)
    if not ds:
        raise SystemExit(f"Không có clip (mp4/mov/m4v) trong {thu_muc}")
    os.makedirs(os.path.join(du_an, "clip-xem"), exist_ok=True)
    p_td = os.path.join(du_an, "clip-xem", "tien-do.json")
    td = doc_json(p_td) if os.path.exists(p_td) else {}
    dh = DongHo(x.giay_toi_da); moi = 0
    for i, f in enumerate(ds):
        p = os.path.join(thu_muc, f); k = khoa_tep(p, PHIEN_BAN_XEM)
        if k in td: continue
        if dh.het():
            print(f"ĐANG DỞ: đã xem {len(td)}/{len(ds)} clip sau {dh}. Chạy lại đúng lệnh này để xem tiếp.")
            return
        info, hinh, a, b, ab = phan_tich_clip(p)
        tieng = do_tieng(p, info)
        anh = os.path.join("clip-xem", f"{i + 1:02d}.jpg")
        khung_giua(p, info, (a + b) / 2).save(os.path.join(du_an, anh), quality=88)
        td[k] = {"file": tuong_doi(p, du_an), "thoi_luong": round(info["thoi_luong"], 2), "khung": info["khung"],
                 "rong": info["rong"], "cao": info["cao"], "fps": info["fps"], "tieng": tieng,
                 "a": a, "b": b, "doan_ab": ab, "rung": round(float(np.mean(hinh["rung"])) if len(hinh["rung"]) else 0, 3),
                 "lia": round(float(np.median(hinh["lia"])) if len(hinh["lia"]) else 0, 2),
                 "net": round(float(np.median(hinh["net"])), 1), "sang": round(float(np.mean(hinh["sang"])), 1),
                 "cat_trong_clip": hinh["cat"], "anh": anh}
        ghi_json(p_td, td); moi += 1
        print(f"  #{i + 1:02d} {f}: {info['thoi_luong']:.1f}s {info['khung']} A–B {a}–{b} tiếng={tieng['loai']} ({dh})", flush=True)
    # tổng hợp theo đúng thứ tự tên tệp
    kq = []
    for i, f in enumerate(ds):
        c = dict(td[khoa_tep(os.path.join(thu_muc, f), PHIEN_BAN_XEM)]); c["so"] = i + 1; c["anh"] = os.path.join("clip-xem", f"{i + 1:02d}.jpg")
        kq.append(c)
    net_tv = float(np.median([c["doan_ab"]["net"] for c in kq])) or 1.0
    for c in kq:
        ab = c["doan_ab"]; cb = []
        if c["tieng"]["loai"] == "co-loi-noi": cb.append("có lời nói")
        elif c["tieng"]["loai"] == "co-the-co-loi": cb.append("có thể có lời")
        if ab["rung"] > 0.6: cb.append("rung")
        if ab["net"] < 0.35 * net_tv: cb.append("mờ")
        if ab["sang"] < 55: cb.append("tối")
        if ab["sang"] > 225: cb.append("rất sáng")
        if c["thoi_luong"] < 1.5: cb.append("rất ngắn")
        if c["cat_trong_clip"]: cb.append("có cắt bên trong")
        c["canh_bao"] = cb
        # điểm 0–10 so trong bộ clip: nét, vững, sáng vừa
        s = 5 + 2.2 * np.clip(np.log2(max(ab["net"], 1e-3) / net_tv), -1.5, 1.5) - 3.0 * min(1.5, ab["rung"] / 0.6) \
            - (2 if ab["sang"] < 55 or ab["sang"] > 225 else 0) + (1 if c["thoi_luong"] >= 3 else 0)
        c["diem"] = round(float(np.clip(s, 0, 10)), 1)
    luoi = ve_luoi(kq, du_an)
    out = {"thu_muc": tuong_doi(thu_muc, du_an), "so_clip": len(kq), "tong_giay": round(sum(c["thoi_luong"] for c in kq), 1),
           "doc": sum(c["khung"] == "doc" for c in kq), "ngang": sum(c["khung"] != "doc" for c in kq),
           "co_loi_noi": [c["so"] for c in kq if c["tieng"]["loai"] == "co-loi-noi"], "luoi": luoi,
           "giai_thich": "a,b = đoạn đẹp nhất (giây trong clip); rung = % cạnh dài mỗi bước khung (> 0,6 là rung tay rõ); "
                         "net = độ nét (so trong bộ); sang 0–255; diem 0–10 so trong bộ clip; tiếng.loai: khong-tieng / im-lang / "
                         "tieng-nen / co-the-co-loi / co-loi-noi (ước bằng năng lượng, chưa nghe thật)",
           "clip": kq,
           "ds_nhap": [{"file": c["file"]} for c in kq]}
    ghi_json(os.path.join(du_an, "clip-xem.json"), out)
    print(f"XONG: {len(kq)} clip ({out['tong_giay']} giây, {out['doc']} dọc / {out['ngang']} ngang) sau {dh}.")
    print("  Mở ảnh lưới:", ", ".join(os.path.join(du_an, l) for l in luoi))
    print("  Chi tiết:", os.path.join(du_an, "clip-xem.json"), "-> viết ds-clip.json theo mạch mở–thân–kết")


# ======================================================================
# 3) GHÉP THEO NHẠC
NHIP_MUC_TIEU = {"nhanh": 1.7, "vua": 2.4, "cham": 3.6}


def so_phach_toi_da(giay, P):
    """Số phách lớn nhất một clip dài `giay` (giây ra) phủ được; cho phép làm chậm <= 15% để chạm phách gần nhất."""
    f = giay / P; n = int(np.floor(f + 1e-6)); r = int(round(f))
    if r > n and r * P <= giay * 1.15: n = r
    return max(1, n)


def doc_ds(p, du_an):
    d = doc_json(p)
    d = d.get("clip", d.get("ds", [])) if isinstance(d, dict) else d
    xem = {}
    px = os.path.join(du_an, "clip-xem.json")
    if os.path.exists(px):
        for c in doc_json(px).get("clip", []):
            xem[os.path.abspath(tim_tep(c["file"], du_an))] = c
    ra = []
    for c in d:
        c = {"file": c} if isinstance(c, str) else dict(c)
        c["_p"] = tim_tep(c["file"], du_an); c["_xem"] = xem.get(os.path.abspath(c["_p"]))
        ra.append(c)
    return ra


def chia_phach(cs, m, ngan_sach, P, bo_qua):
    """Chia số phách cho từng cảnh: giữa m phách, mở/kết dài hơn; khớp ngân sách --do-dai; tổng là bội 4 (kết trên phách mạnh)."""
    mo = 2 * m if m <= 4 else m + 4
    buoc = max(1, m // 2); toi_thieu = 1 if m <= 2 else 2
    for i, c in enumerate(cs):
        c["toi_da"] = so_phach_toi_da(c["_dai_co"] / c["_toc"], P)
        muon = c.get("phach") or (mo if i in (0, len(cs) - 1) else m)
        c["n"] = max(1, min(int(muon), c["toi_da"]))
    tong = lambda: sum(c["n"] for c in cs)
    la_dau_cuoi = lambda c: c is cs[0] or c is cs[-1]
    if ngan_sach:
        while tong() > ngan_sach:
            giua = [c for c in cs[1:-1] if not c.get("phach") and c["n"] - buoc >= toi_thieu]
            if giua:
                c = max(giua, key=lambda c: (c["n"], -c["_diem"])); c["n"] -= buoc; continue
            dc = [c for c in (cs[0], cs[-1]) if c["n"] > m and not c.get("phach")]
            if dc:
                dc[0]["n"] = max(m, dc[0]["n"] - buoc); continue
            if len(cs) > 2:  # quá nhiều clip cho độ dài này: bỏ clip giữa điểm thấp nhất
                c = min(cs[1:-1], key=lambda c: c["_diem"]); cs.remove(c)
                bo_qua.append({"file": c["file"], "ly_do": "không đủ thời lượng (điểm thấp nhất)"}); continue
            break
        while tong() < ngan_sach:
            con = [c for c in cs if c["toi_da"] > c["n"] and not c.get("phach")]
            if not con: break
            c = min(con, key=lambda c: (c["n"] / (mo if la_dau_cuoi(c) else m), -c["_diem"]))
            c["n"] += min(buoc, c["toi_da"] - c["n"], ngan_sach - tong())
    if m >= 4:  # giữ điểm cắt rơi vào phách 1 hoặc 3 của ô nhịp: clip ngắn làm lệch 1 phách thì cảnh sau bù lại
        cong = 0
        for i, c in enumerate(cs[:-1]):
            cong += c["n"]
            if cong % 2:
                sau = cs[i + 1]
                if sau["toi_da"] > sau["n"] and not sau.get("phach"): sau["n"] += 1
                elif sau["n"] - 1 >= toi_thieu and not sau.get("phach"): sau["n"] -= 1
    du = tong() % 4
    if du:  # kết đúng phách mạnh: thêm cho đủ ô nhịp, không được thì bớt
        can = 4 - du
        for c in [cs[-1]] + sorted(cs[:-1], key=lambda c: -c["_diem"]):
            if c["toi_da"] - c["n"] >= can and (not ngan_sach or tong() + can <= ngan_sach + 2):
                c["n"] += can; can = 0; break
        if can:
            for c in sorted(cs, key=lambda c: -c["n"]):
                if c["n"] - du >= toi_thieu:
                    c["n"] -= du; break
    return cs


def chon_diem_dau(nh, kieu, do_dai):
    """Giây bắt đầu nhạc: luôn là một phách mạnh."""
    pm = nh["phach_manh"] or nh["phach"]
    if kieu in (None, "", "dau"):
        return pm[0]
    if kieu == "soi":
        ph = np.array(nh["phach"]); nl = np.array(nh["nang_luong"]); best = (-1, pm[0])
        so = max(4, int(do_dai / nh["chu_ky"]))
        for t in pm:
            i = int(np.searchsorted(ph, t - 1e-3))
            if i + so > len(ph): break
            s = nl[i:i + so].mean()
            if s > best[0]: best = (s, t)
        return best[1]
    t = float(kieu)
    return min(pm, key=lambda v: abs(v - t))


def lenh_theo_nhac(x):
    du_an = x.du_an; dh = DongHo(x.giay_toi_da)
    W, H = (1080, 1920) if x.khung == "doc" else (1920, 1080); fps = x.fps
    cs = doc_ds(x.ds, du_an)
    if len(cs) < 2: raise SystemExit("ds-clip.json cần ít nhất 2 clip.")
    # --- nhạc + phách
    pn = lay_nhac(x.nhac, du_an)
    nh = nhip_nhac.do_nhip(pn, x.bpm or nhip_nhac.bpm_trong_kho(pn), cache=os.path.join(du_an, "nhip"))
    P = nh["chu_ky"]
    if nh["do_ro"] < 1.3:
        print(f"! Bài này phách không rõ (độ rõ {nh['do_ro']}): cắt theo lưới nhịp {nh['bpm']} bpm, nên nghe lại.")
    S = chon_diem_dau(nh, x.nhac_tu, x.do_dai or 30)
    B = [t - S for t in nh["phach"] if t >= S - 1e-6]
    # --- số phách mỗi cảnh
    m = x.moi_canh or min((2, 4, 8), key=lambda k: abs(np.log(k * P / NHIP_MUC_TIEU[x.nhip])))
    for i, c in enumerate(cs):
        info = thong_tin(c["_p"]); c["_info"] = info; dur = info["thoi_luong"]
        if "a" in c or "b" in c:  # người/AI chỉ định: giữ đúng đoạn
            lo, hi = float(c.get("a", 0)), float(c.get("b", dur)); uu = (lo + hi) / 2
        else:  # lấy cả clip (bỏ mép), ưu tiên quanh đoạn đẹp của bước xem
            lo, hi = min(0.25, dur * 0.1), max(min(0.25, dur * 0.1) + 0.1, dur - 0.12)
            xa = c["_xem"]; uu = (xa["a"] + xa["b"]) / 2 if xa else (lo + hi) / 2
        c["_lo"], c["_hi"], c["_uu"] = lo, min(hi, dur - 0.04), uu
        c["_dai_co"] = max(0.1, c["_hi"] - lo)
        c["_toc"] = float(c.get("toc", x.cham_cuoi if i == len(cs) - 1 else 1.0))
        c["_diem"] = (c["_xem"] or {}).get("diem", 5.0)
    bo_qua = []
    ngan_sach = None
    if x.do_dai:
        ngan_sach = max(4, int(round(x.do_dai / P / 4)) * 4)
    chia_phach(cs, m, ngan_sach, P, bo_qua)
    if len(cs) > 1: cs[-1]["_toc"] = float(cs[-1].get("toc", x.cham_cuoi))
    K = [0]
    for c in cs: K.append(K[-1] + c["n"])
    if K[-1] >= len(B):
        raise SystemExit(f"Bài nhạc không đủ dài từ giây {S:.1f} ({len(B)} phách, cần {K[-1] + 1}). Chọn --nhac-tu sớm hơn hoặc bài dài hơn.")
    T = [B[k] for k in K]
    F = [int(round(t * fps)) for t in T]
    # --- chuyển cảnh
    d = max(2, x.hoa_tan); lan_mo = -9
    for i, c in enumerate(cs):
        if i == 0: c["_vao"] = "cat"; continue
        k = c.get("chuyen") if c.get("chuyen") in ("cat", "mo") else (x.chuyen if x.chuyen in ("cat", "mo") else None)
        if k is None:  # thỉnh thoảng hòa tan: đầu câu nhạc (16 phách) hoặc vào cảnh kết
            k = "mo" if (i == len(cs) - 1 or (K[i] % 16 == 0 and i - lan_mo >= 4)) else "cat"
        if k == "mo": lan_mo = i
        c["_vao"] = k
    for i, c in enumerate(cs):
        c["_pre"] = d // 2 if c["_vao"] == "mo" else 0
        c["_post"] = (d - d // 2) if i + 1 < len(cs) and cs[i + 1]["_vao"] == "mo" else 0
        c["_N"] = F[i + 1] - F[i] + c["_pre"] + c["_post"]
        can = c["_N"] / fps * c["_toc"]
        if can <= c["_dai_co"] + 1e-6:
            c["_toc_that"] = c["_toc"]; c["_tu"] = float(np.clip(c["_uu"] - can / 2, c["_lo"], c["_hi"] - can))
        else:  # clip ngắn hơn cảnh: lấy hết, làm chậm nhẹ để chạm phách
            c["_toc_that"] = c["_dai_co"] / (c["_N"] / fps); c["_tu"] = c["_lo"]; can = c["_dai_co"]
        c["_can"] = can
    # --- dựng từng mảnh (lưu tiến độ): lõi mỗi cảnh + mảnh hòa tan d khung ở chỗ chuyển "mo"; nối bằng concat chép luồng
    tam = os.path.join(du_an, "tam-ghep"); os.makedirs(tam, exist_ok=True)
    tong_f = F[-1]; Tt = tong_f / fps; toi = min(x.toi_dan, Tt / 3)
    h1, h2 = d // 2, d - d // 2

    def chuoi(c):  # lọc hình của 1 clip: tốc độ, phủ kín khung (không méo), nội suy khi chậm, đúng fps
        ts = c["_toc_that"]; cx, cy = float(c.get("x", 0.5)), float(c.get("y", 0.5))
        vf = (f"setpts=(PTS-STARTPTS)/{ts:.5f}," if abs(ts - 1) > 1e-3 else "setpts=PTS-STARTPTS,") + \
             f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}:(iw-{W})*{cx:.3f}:(ih-{H})*{cy:.3f},setsar=1"
        if ts < 0.95 and c["_info"]["fps"] < 48 and x.noi_khung:
            vf += f",minterpolate=fps={fps}:mi_mode=mci:mc_mode=aobmc:vsbmc=1"
        return vf + f",fps={fps},tpad=stop_mode=clone:stop_duration=2,format=yuv420p"

    def vao_clip(c, k, so):  # đầu vào: clip c từ khung thứ k của cảnh (tính cả phần đệm hòa tan), đủ cho `so` khung ra
        ts = c["_toc_that"]
        return ["-ss", f"{c['_tu'] + k / fps * ts:.4f}", "-t", f"{so / fps * ts + 0.4:.4f}", "-i", c["_p"]]

    manh, fade_trong = [], False
    for i, c in enumerate(cs):
        L = F[i + 1] - F[i]
        vao_mo = c["_vao"] == "mo"; ra_mo = i + 1 < len(cs) and cs[i + 1]["_vao"] == "mo"
        so = L - (h2 if vao_mo else 0) - (h1 if ra_mo else 0)
        vf = chuoi(c)
        if i == len(cs) - 1 and so / fps >= toi + 0.05:  # tối dần nằm gọn trong cảnh cuối: làm luôn ở đây
            vf += f",fade=t=out:st={so / fps - toi:.4f}:d={toi:.4f}"; fade_trong = True
        if so > 0:
            manh.append((f"canh-{i + 1:02d}", c, vao_clip(c, d if vao_mo else 0, so) + ["-an", "-vf", vf, "-frames:v", str(so)],
                         f"cảnh {i + 1:02d}/{len(cs)}: {os.path.basename(c['_p'])} {c['n']} phách ({L / fps:.2f}s)"
                         + (f" chậm {c['_toc_that']:.2f}x" if abs(c["_toc_that"] - 1) > 0.01 else "")))
        if ra_mo:
            nx = cs[i + 1]
            fcx = (f"[0:v]{chuoi(c)},trim=end_frame={d}[a];[1:v]{chuoi(nx)},trim=end_frame={d}[b];"
                   f"[a][b]blend=all_expr=A*(1-(N+0.5)/{d})+B*((N+0.5)/{d}),format=yuv420p[v]")
            manh.append((f"hoa-tan-{i + 1:02d}", c, vao_clip(c, c["_pre"] + L - h1, d) + vao_clip(nx, 0, d)
                         + ["-filter_complex", fcx, "-map", "[v]", "-an", "-frames:v", str(d)], f"hòa tan {d} khung vào cảnh {i + 2:02d}"))
    # mảnh không dùng B-frame (pts = dts, không edit list) để nối chép luồng không rơi khung
    ma_manh = tham_so_video(14, nhanh=True) + (["-bf", "0"] if "libx264" in tham_so_video(14, nhanh=True) else [])
    tep = []
    for ten, c, cmd, mo_ta in manh:
        out = os.path.join(tam, f"{ten}-{khoa_tep(c['_p'], ' '.join(cmd + ma_manh), W, H, fps)}.mp4"); tep.append(out)
        if os.path.exists(out): continue
        if dh.het():
            print(f"ĐANG DỞ: đã dựng {len(tep) - 1}/{len(manh)} mảnh sau {dh}. Chạy lại đúng lệnh này.")
            return
        tmp = out + ".tam.mp4"
        chay([ffmpeg(), "-v", "error", "-y"] + cmd + ma_manh + ["-r", str(fps), tmp])
        os.replace(tmp, out)
        print(f"  {mo_ta} ({dh})", flush=True)
    # --- tiếng: nhạc từ phách mạnh S + (tuỳ chọn) tiếng gốc nhỏ; tối dần + nhạc nhỏ dần cùng lúc
    N = int(round(Tt * SR))
    m_ = doc_am(pn, ss=S, t=Tt + 0.2)[:N]
    if len(m_) < N: m_ = np.concatenate([m_, np.zeros((N - len(m_), 2), np.float32)])
    lu = do_loudness(pn, ss=S, t=Tt)["lufs"] or -14.0
    am = m_ * 10 ** ((x.muc_nhac - lu) / 20)
    if x.giu_tieng_goc is not None:
        r_nhac = float(np.sqrt((am ** 2).mean()) + 1e-9)
        for i, c in enumerate(cs):
            if not c["_info"]["co_tieng"] or abs(c["_toc_that"] - 1) > 0.02: continue
            a = doc_am(c["_p"], ss=c["_tu"], t=c["_can"])
            if not len(a): continue
            r = float(np.sqrt((a ** 2).mean())) + 1e-9
            a = a * (r_nhac * 10 ** (x.giu_tieng_goc / 20) / r)
            vao = max(int(0.02 * SR), int(c["_pre"] / fps * SR)); ra = max(int(0.02 * SR), int(c["_post"] / fps * SR))
            a[:vao] *= np.linspace(0, 1, min(vao, len(a)))[:, None][:len(a[:vao])]
            if len(a) > ra: a[-ra:] *= np.linspace(1, 0, ra)[:, None]
            i0 = int(round((F[i] - c["_pre"]) / fps * SR)); i1 = min(N, i0 + len(a))
            if i0 < N: am[i0:i1] += a[:i1 - i0]
    th = np.arange(N) / SR
    env = np.clip(th / 0.01, 0, 1) * np.where(th > Tt - toi, 0.5 * (1 + np.cos(np.pi * np.clip((th - (Tt - toi)) / toi, 0, 1))), 1.0)
    am = am * env[:, None].astype(np.float32)
    dinh = float(np.abs(am).max())
    if dinh > 0.89:  # chặn đỉnh mềm từng đoạn 10 ms (chừa chỗ cho AAC)
        b = int(0.01 * SR); n = (len(am) + b - 1) // b
        pk = np.abs(np.pad(am, ((0, n * b - len(am)), (0, 0)))).max(1).reshape(n, b).max(1)
        g = np.minimum(1.0, 0.89 / np.maximum(pk, 1e-9)); g = np.minimum(g, np.roll(g, 1)); g = np.minimum(g, np.roll(g, -1))
        am = am * np.repeat(lam_muot(g, 3), b)[:len(am), None]
    p_am = os.path.join(tam, "am.wav"); ghi_wav(p_am, am)
    # --- nối các mảnh (cùng mã hóa, đúng số khung) + gắn tiếng
    ds_noi = os.path.join(tam, "noi.txt")
    with open(ds_noi, "w", encoding="utf-8") as f:
        for t in tep: f.write("file '" + os.path.abspath(t).replace("'", "'\\''") + "'\n")
    os.makedirs(os.path.join(du_an, "nguon"), exist_ok=True); ra = os.path.join(du_an, "nguon", "ghep-nhac.mp4")
    # mã hóa lại 1 lần (không chép luồng): chép luồng làm mốc thời gian quay về 0 ở mỗi mảnh khi công cụ khác đọc (dung.py cắt hụt)
    vf = [] if fade_trong else ["-vf", f"fade=t=out:st={Tt - toi:.4f}:d={toi:.4f}"]  # (đừng dùng setpts=N/..: rơi khung)
    chay([ffmpeg(), "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", ds_noi, "-i", p_am, "-map", "0:v", "-map", "1:a"]
         + vf + ["-frames:v", str(tong_f)] + tham_so_video(14, nhanh=True) + ["-r", str(fps), "-c:a", "aac", "-b:a", "256k",
          "-movflags", "+faststart", ra])
    # --- mốc
    lech = [abs(F[i] / fps - T[i]) * 1000 for i in range(len(T))]
    canh = [{"so": i + 1, "file": c["file"], "tu": round(F[i] / fps, 3), "den": round(F[i + 1] / fps, 3), "phach": c["n"],
             "phach_tu": K[i], "vao": c["_vao"], "clip_tu": round(c["_tu"], 3), "clip_den": round(c["_tu"] + c["_can"], 3),
             "toc": round(c["_toc_that"], 3)} for i, c in enumerate(cs)]
    moc = {"video": "nguon/ghep-nhac.mp4", "tong": round(Tt, 3), "fps": fps, "khung": x.khung,
           "nhac": {"tep": os.path.basename(pn), "duong_dan": pn, "bpm": nh["bpm"], "do_ro": nh["do_ro"], "tu_giay": round(S, 3),
                    "muc_lufs": x.muc_nhac, "phach_moi_canh": m},
           "canh": canh, "phach": [round(t, 3) for t in B if t <= Tt + 1e-6],
           "phach_manh": [round(B[k], 3) for k in range(0, len(B), 4) if B[k] <= Tt + 1e-6],
           "ket": {"cham": round(cs[-1]["_toc_that"], 3), "toi_dan_tu": round(Tt - toi, 3), "het": round(Tt, 3)},
           "bo_qua": bo_qua, "sai_lech_cat_ms": {"tb": round(float(np.mean(lech)), 1), "max": round(float(np.max(lech)), 1)},
           "goi_y_ke_hoach": {"nguon": "nguon/ghep-nhac.mp4", "khung": x.khung, "toc_do": 1.0, "bo": [],
                              "giong": {"loc_on": "tat", "lufs": -14}, "nhac": None, "phu_de": {"bat": False},
                              "ket": {"slowmo": 0, "duoi": 0}, "do_hoa": [], "sfx_them": []},
           "neu_long_tieng": {"ghi_chu": "tiếng video bị thay bằng giọng đọc -> cho dung.py chơi lại đúng bài từ đúng phách mạnh này",
                              "nhac": {"file": pn, "bat_dau": round(S, 3), "muc": -12}}}
    ghi_json(os.path.join(du_an, "nguon", "ghep-moc.json"), moc)
    print(f"XONG: {ra} ({Tt:.2f} giây, {len(cs)} cảnh, nhạc {os.path.basename(pn)} {nh['bpm']} bpm từ giây {S:.2f}, "
          f"{m} phách/cảnh) sau {dh}.")
    print(f"  Điểm cắt lệch phách (do làm tròn khung {fps}/s): TB {np.mean(lech):.1f} ms, max {np.max(lech):.1f} ms")
    if bo_qua: print("  ! Bỏ bớt:", ", ".join(b["file"] for b in bo_qua))
    print("  Mốc + phách:", os.path.join(du_an, "nguon", "ghep-moc.json"), "-> dựng tiếp bằng dung.py (xem goi_y_ke_hoach)")


# ======================================================================
# 4) KIỂM NHỊP: dò điểm cắt thật trong video + đo lại phách từ tiếng của chính video
def lenh_kiem_nhip(x):
    du_an = x.du_an
    moc = doc_json(os.path.join(du_an, "nguon", "ghep-moc.json"))
    v = os.path.join(du_an, x.video or moc.get("video", "nguon/ghep-nhac.mp4"))
    fps = moc["fps"]; info = thong_tin(v)
    w, h = (54, 96) if info["cao"] > info["rong"] else (96, 54)
    prev, dk = None, []
    for f in doc_khung(v, w, h):
        g = f.astype(np.float32).mean(2)
        if prev is not None: dk.append(float(np.abs(g - prev).mean()))
        prev = g
    dk = np.array(dk); md = float(np.median(dk)) + 1e-6
    cao = dk > max(6.0, 4 * md)
    cat = []
    i = 0
    while i < len(dk):  # nhóm khung liền nhau (hòa tan) -> lấy tâm theo trọng số
        if cao[i]:
            j = i
            while j + 1 < len(dk) and cao[j + 1]: j += 1
            idx = np.arange(i, j + 1); wgt = dk[i:j + 1]
            cat.append(float((idx + 1) @ wgt / wgt.sum()) / fps if j > i else (i + 1) / fps)
            i = j + 1
        else:
            i += 1
    cat = [t for t in cat if t < moc["ket"]["toi_dan_tu"] - 0.05]  # bỏ phần tối dần
    tam = os.path.join(du_an, "tam-ghep"); os.makedirs(tam, exist_ok=True)
    wav = os.path.join(tam, "kiem-am.wav")
    chay([ffmpeg(), "-v", "error", "-y", "-i", v, "-vn", "-ac", "2", "-ar", "44100", wav])
    nh2 = nhip_nhac.do_nhip(wav, moc["nhac"]["bpm"])
    ph_ke = np.array(moc["phach"]); ph_do = np.array(nh2["phach"]); P = 60 / moc["nhac"]["bpm"]
    ke = [c["tu"] for c in moc["canh"][1:]]
    cat_a = np.array(cat)
    def gan(ds, ref): return np.array([float(np.min(np.abs(ref - t))) for t in ds]) * 1000 if len(ds) and len(ref) else np.array([])
    # điểm cắt thật trong hình ứng với từng điểm cắt kế hoạch (trong 0,15 s)
    khop = [float(cat_a[np.argmin(np.abs(cat_a - t))]) for t in ke if len(cat_a) and np.min(np.abs(cat_a - t)) < 0.15]
    l_ke, l_do = gan(khop, ph_ke), gan(khop, ph_do)
    l_hinh = gan(khop, np.array(ke))
    khac = len(cat) - len(khop)
    print(f"Video: {v} ({info['thoi_luong']:.2f}s, {info['fps']:.0f} khung/s)")
    print(f"  Điểm cắt kế hoạch thấy được trong hình: {len(khop)}/{len(ke)}"
          + (f" (lệch so với kế hoạch TB {l_hinh.mean():.1f} ms)" if len(l_hinh) else ""))
    if len(l_ke):
        print(f"  Lệch phách (phách đo từ tệp nhạc): TB {l_ke.mean():.1f} ms, max {l_ke.max():.1f} ms")
        print(f"  Lệch phách (phách đo LẠI từ tiếng của chính video, {nh2['bpm']} bpm): TB {l_do.mean():.1f} ms, max {l_do.max():.1f} ms")
    if len(khop) < len(ke):
        print("  ! Có điểm cắt không thấy trong hình (2 cảnh liền nhau quá giống nhau?) — xem ảnh khung quanh:",
              [t for t in ke if not len(cat_a) or np.min(np.abs(cat_a - t)) >= 0.15])
    if khac > 0:
        print(f"  ({khac} chỗ hình đổi mạnh bên trong cảnh: chuyển động nhanh / clip có cắt sẵn — không tính)")
    print("XONG")
    return {"cat": cat, "khop": khop, "lech_ke": l_ke.tolist(), "lech_do": l_do.tolist()}


# ======================================================================
# Lệnh cũ: nối giữ tiếng gốc
def noi_cu(x):
    W, H = (1080, 1920) if x.khung == "doc" else (1920, 1080)
    ds = doc_json(x.ds); vao, fc = [], []
    for i, c in enumerate(ds):
        p = c["file"] if os.path.isabs(c["file"]) else os.path.join(x.du_an, c["file"]); info = thong_tin(p)
        a, b = float(c.get("a", 0)), float(c.get("b", info["thoi_luong"])); c["_d"] = b - a
        vao += ["-ss", f"{a:.3f}", "-t", f"{b - a:.3f}", "-i", p]
        fc.append(f"[{i}:v]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={x.fps},setsar=1,format=yuv420p[v{i}]")
        if info["co_tieng"]:
            fc.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo[a{i}]")
        else:
            fc.append(f"anullsrc=r=48000:cl=stereo,atrim=0:{b - a:.3f}[a{i}]")
    lv, la, t, moc = "v0", "a0", ds[0]["_d"], [{"file": ds[0]["file"], "tu": 0.0, "den": round(ds[0]["_d"], 3)}]
    for i in range(1, len(ds)):
        kieu = ds[i].get("chuyen", "mo" if x.chuyen > 0 else "cat"); d = min(x.chuyen, ds[i]["_d"] / 3, ds[i - 1]["_d"] / 3) if kieu != "cat" else 0
        if d > 0:
            tr = {"mo": "fade", "trai": "slideleft", "phai": "slideright"}.get(kieu, "fade")
            fc.append(f"[{lv}][v{i}]xfade=transition={tr}:duration={d:.3f}:offset={t - d:.3f}[x{i}]")
            fc.append(f"[{la}][a{i}]acrossfade=d={d:.3f}[y{i}]")
        else:
            fc.append(f"[{lv}][{la}][v{i}][a{i}]concat=n=2:v=1:a=1[x{i}][y{i}]")
        moc.append({"file": ds[i]["file"], "tu": round(t - d, 3), "den": round(t - d + ds[i]["_d"], 3)})
        lv, la, t = f"x{i}", f"y{i}", t - d + ds[i]["_d"]
    os.makedirs(os.path.join(x.du_an, "nguon"), exist_ok=True); ra = os.path.join(x.du_an, "nguon", "ghep.mp4")
    chay([ffmpeg(), "-v", "error", "-y", *vao, "-filter_complex", ";".join(fc), "-map", f"[{lv}]", "-map", f"[{la}]"]
         + tham_so_video(14, nhanh=True) + ["-c:a", "aac", "-b:a", "256k", ra])
    ghi_json(os.path.join(x.du_an, "nguon", "ghep-moc.json"), moc)
    print(f"Video ghép: {ra} ({t:.2f} giây, {len(ds)} clip). Mốc từng clip: nguon/ghep-moc.json -> dùng làm 'nguon' trong ke-hoach.json")


def main():
    if len(sys.argv) > 1 and sys.argv[1] in ("xem", "theo-nhac", "kiem-nhip"):
        viec = sys.argv.pop(1)
        ap = argparse.ArgumentParser(prog=f"ghep_clip.py {viec}")
        ap.add_argument("--du-an", required=True); ap.add_argument("--giay-toi-da", type=float, default=None)
        if viec == "xem":
            ap.add_argument("--thu-muc")
            return lenh_xem(ap.parse_args())
        if viec == "kiem-nhip":
            ap.add_argument("--video")
            return lenh_kiem_nhip(ap.parse_args())
        ap.add_argument("--ds", required=True); ap.add_argument("--nhac", required=True)
        ap.add_argument("--do-dai", type=float, default=None, help="giây mong muốn (làm tròn tới ô nhịp)")
        ap.add_argument("--moi-canh", type=int, choices=[2, 4, 8], default=None, help="số phách mỗi cảnh giữa (mặc định tự chọn theo --nhip)")
        ap.add_argument("--nhip", choices=list(NHIP_MUC_TIEU), default="vua", help="nhanh ~1,7 s/cảnh · vua ~2,4 s · cham ~3,6 s")
        ap.add_argument("--khung", choices=["doc", "ngang"], default="doc"); ap.add_argument("--fps", type=int, default=30)
        ap.add_argument("--nhac-tu", default="dau", help="dau | soi (đoạn sôi động nhất) | số giây (tự bám phách mạnh gần nhất)")
        ap.add_argument("--bpm", type=float, default=None, help="bpm gợi ý nếu bài ngoài kho")
        ap.add_argument("--chuyen", choices=["tu-dong", "cat", "mo"], default="tu-dong")
        ap.add_argument("--hoa-tan", type=int, default=4, help="số khung hòa tan (4–5)")
        ap.add_argument("--cham-cuoi", type=float, default=0.7, help="tốc độ cảnh kết (0.7 = chậm 30%%)")
        ap.add_argument("--toi-dan", type=float, default=1.5, help="giây tối dần + nhạc nhỏ dần ở cuối")
        ap.add_argument("--muc-nhac", type=float, default=-14, help="độ lớn nhạc (LUFS)")
        ap.add_argument("--giu-tieng-goc", type=float, default=None, help="giữ tiếng gốc clip, dB so với nhạc (vd -20); bỏ trống = tắt")
        ap.add_argument("--khong-noi-khung", dest="noi_khung", action="store_false", help="cảnh chậm không nội suy khung (nhanh hơn)")
        return lenh_theo_nhac(ap.parse_args())
    ap = argparse.ArgumentParser(); ap.add_argument("--du-an"); ap.add_argument("--ds"); ap.add_argument("--khung", default="doc")
    ap.add_argument("--chuyen", type=float, default=0.25); ap.add_argument("--fps", type=int, default=30); ap.add_argument("--goi-y")
    x = ap.parse_args()
    if x.goi_y:
        return goi_y(x.goi_y)
    if not (x.du_an and x.ds):
        ap.error("cần --du-an và --ds (hoặc dùng: xem / theo-nhac / kiem-nhip)")
    noi_cu(x)


if __name__ == "__main__":
    main()
