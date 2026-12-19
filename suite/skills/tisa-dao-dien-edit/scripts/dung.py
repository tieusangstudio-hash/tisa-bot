#!/usr/bin/env python3
"""Trình dựng theo kế hoạch (ke-hoach.json). Mẫu kế hoạch: references/ke-hoach-mau.json.

  python dung.py --du-an DU_AN --ke-hoach DU_AN/ke-hoach.json --xem 2,8,15     # ảnh xem trước (kèm vạch an toàn)
  python dung.py --du-an DU_AN --ke-hoach DU_AN/ke-hoach.json                  # dựng hết
  python dung.py ... --giay-toi-da 50     # dựng từng phần (máy đám mây giới hạn thời gian); chạy lại lệnh đến khi báo XONG
  python dung.py ... --lam-lai            # xóa tạm, dựng lại từ đầu

Mọi mốc trong kế hoạch tính theo giây của VIDEO GỐC. Script tự đổi sang mốc sau cắt + tăng tốc.
"""
import argparse, glob, hashlib, json, math, os, subprocess, sys, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import (ASSETS, SR, PhongCach, chay, doc_am, doc_json, doc_khung, do_loudness, ffmpeg, font, ghep_an_toan, lang_noi,  # noqa
                   ghi_json, ghi_wav, tham_so_video, thong_tin)
from do_hoa import MAU, ease_back, ease_out, kep, ve_nen  # noqa: E402
import chuyen_dong as cd  # noqa: E402
import motion_goc as mgoc  # noqa: E402
from tach_nen import TachNen, hop_mat, hop_mat_cv2  # noqa: E402

KHOA_THOI_GIAN = {"tu", "den", "chay_tu", "chay_den", "gach_tu", "doi_tu", "ve_tu", "hien_tu"}
SFX_MAC_DINH = {"tieu-de": "vut-sau", "tu-khoa": "pop-vut", "the-viec": None, "dau-moc": "dap-manh", "the-icon": "phep-mau",
                "buoc": "vut-nhe", "trich-dan": "vut-sau", "checklist": "vut-nhe", "so-do-nhanh": "vut-sau", "the-nhom": "vut-nhe",
                "dem-so": "xu", "so-sanh": "vut-nhe", "ten-chuc-danh": "vut-nhe", "mui-ten": "pop", "bieu-do-cot": "ve-but",
                "dong-thoi-gian": "vut-nhe", "chu-sau-nguoi": "vut-sau", "canh-bao": "sai", "bong-thoai": "pop", "thong-bao": "ting",
                "go-chu": "bam-chuot", "emoji-noi": "pop", "nut-cta": "ting-lap-lanh", "the-anh": "chup-anh", "so-lon-nhan": "dap-manh"}
SFX_CON = {"checklist": "bam-chuot", "the-viec": "pop", "the-nhom": "pop", "dong-thoi-gian": "pop"}
XOAY_SFX = {"pop": ["pop", "pop-vut"], "vut-nhe": ["vut-nhe", "chuyen-mo"], "ting": ["ting", "ting-lap-lanh"], "bam-chuot": ["bam-chuot"]}
NHAC = {"kien-thuc": "kien-thuc-inspiration.mp3", "vlog": "vlog-motions.mp3", "bds": "bds-romantic-inspiration.mp3",
        "san-pham": "san-pham-funkeriffic.mp3"}


# ======================================================================
class KeHoach:
    def __init__(self, du_an, duong):
        self.du_an = du_an
        self.kh = doc_json(duong)
        # mã = kế hoạch + mã nguồn bộ dựng: sửa code (né mặt, mẫu graphic…) thì khung cũ không được dùng lại
        h = hashlib.md5(json.dumps(self.kh, sort_keys=True).encode())
        for f in ("dung.py", "do_hoa.py", "chung.py", "chuyen_dong.py", "motion_goc.py"):
            fp = os.path.join(os.path.dirname(os.path.abspath(__file__)), f)
            if os.path.exists(fp): h.update(open(fp, "rb").read())
        for fp in (os.path.join(ASSETS, "sfx", "kho.json"), self.duong(self.kh["phong_cach"]) if isinstance(self.kh.get("phong_cach"), str) else ""):
            if fp and os.path.exists(fp): h.update(open(fp, "rb").read())
        self.ma = h.hexdigest()[:10]
        kh = self.kh
        self.nguon = self.duong(kh["nguon"])
        self.info = thong_tin(self.nguon)
        doc = self.info["khung"] == "doc" if kh.get("khung") in (None, "tu-dong") else kh["khung"] == "doc"
        self.W, self.H = (1080, 1920) if doc else (1920, 1080)
        self.doc = doc; self.s = 1.0 if doc else 1.0
        self.fps = kh.get("fps") or (25 if abs(self.info["fps"] - 25) < 1 else 30)
        self.FR = 1 / self.fps
        self.toc = float(kh.get("toc_do", 1.0))
        self.pc = PhongCach(self.duong(kh["phong_cach"]) if isinstance(kh.get("phong_cach"), str) else kh.get("phong_cach"))
        self.ma = hashlib.md5((self.ma + json.dumps(self.pc.d, sort_keys=True)).encode()).hexdigest()[:10]
        if self.pc.d.get("goi_goc"):  # bộ graphic gốc đổi nguồn -> dựng lại khung
            self.ma = hashlib.md5((self.ma + mgoc.ma_goi(self.pc.d["goi_goc"])).encode()).hexdigest()[:10]
        a, b = kh.get("pham_vi", [0, self.info["thoi_luong"]])
        b = min(b, self.info["thoi_luong"])
        bo = kh.get("bo", [])
        if bo == "tu-dong":
            bo = doc_json(os.path.join(du_an, "phan-tich.json")).get("goi_y_bo", [])
        bo = sorted([list(x) for x in bo if x[1] > a and x[0] < b])
        giu, cur = [], a
        for x, y in bo:
            if x > cur: giu.append((cur, x))
            cur = max(cur, y)
        if cur < b: giu.append((cur, b))
        giu = self.cat_dau(giu)
        self.giu = [(self.q(x), self.q(y)) for x, y in giu if self.q(y) - self.q(x) >= self.FR]
        self.cuoi_noi = self.giu[-1][1] if self.giu else b  # mốc hết lời trước khi thêm đuôi hơi thở
        self.them_duoi()
        self.cum = []; c = 0
        for x, y in self.giu: self.cum.append(c); c += y - x
        self.cuoi_goc = self.giu[-1][1]
        self.loi_out = c / self.toc
        ket = kh.get("ket") or {"slowmo": 2.0}
        self.ket = float(ket.get("slowmo", 0) or 0); self.mo_ve = ket.get("mo_ve", "den")
        self.tong = self.loi_out + self.ket
        self.so_khung = int(round(self.tong * self.fps))

    def cat_dau(self, giu):
        """Vào clip là nói ngay: bỏ im lặng trước chữ đầu tiên (chừa 0,06 s). Chỉ làm khi video có lời (loi.json).
        Cố ý muốn giữ khoảng lặng mở đầu: "mo_dau": {"cat_lang": false}."""
        self.lang, self.dau_lang = [], None
        lp = self.duong(self.kh.get("loi", "loi.json")); md = self.kh.get("mo_dau") or {}
        if not giu or not os.path.exists(lp) or not any(sg.get("w") for sg in doc_json(lp)): return giu
        self.lang = lang_noi(self.nguon)
        if md.get("cat_lang") is False: return giu
        dau = giu[0][0]
        while giu:
            x, y = giu[0]
            hit = next((l for l in self.lang if l[0] <= x + 0.1 < l[1]), None)
            if not hit: break
            moi = hit[1] - 0.06
            if moi >= y - 0.1 and len(giu) > 1: giu = giu[1:]; continue  # cả đoạn đầu không có lời
            if moi - x > 0.1 and moi < y - 0.1: giu = [(moi, y)] + giu[1:]
            break
        if giu[0][0] - dau > 0.1:
            self.dau_lang = (dau, giu[0][0]); print(f"   Mở đầu: bỏ {giu[0][0] - dau:.2f} giây im lặng, vào là nói ngay")
        return giu

    def moc_chu(self, b, e):
        """Mốc chữ sau khi cắt. Chữ rơi vào chỗ đã cắt: nếu chỗ đó là im lặng (máy bóc lời ghi mốc lệch) hoặc chữ còn
        kéo sang đoạn giữ thì dời tới đầu đoạn kế; chữ nằm trong đoạn cố ý bỏ (nói vấp) thì trả None."""
        if any(x - 0.02 <= b < y for x, y in self.giu): return b
        ke = next((x for x, _ in self.giu if x > b), None)
        if ke is None: return None
        if self.dau_lang and self.dau_lang[0] - 0.02 <= b < self.dau_lang[1]: return ke
        truoc = max([y for _, y in self.giu if y <= b] or [self.giu[0][0]])
        if ke <= truoc: return None
        im = sum(max(0.0, min(ke, l[1]) - max(truoc, l[0])) for l in self.lang)
        return ke if im >= 0.8 * (ke - truoc) or e > ke + 0.05 else None

    def them_duoi(self):
        """Kết mềm: giữ thêm hơi thở sau chữ cuối (mặc định 0,35 s) để giọng không bị cắt cụt; không lấn sang chữ kế tiếp."""
        ket = self.kh.get("ket") or {}
        duoi = float(ket.get("duoi", 0.35)) if isinstance(ket, dict) else 0.35
        if not self.giu or duoi <= 0: return
        x, y = self.giu[-1]; them = min(duoi, self.info["thoi_luong"] - 0.04 - y)
        lp = self.duong(self.kh.get("loi", "loi.json"))
        if them > 0 and lp and os.path.exists(lp):
            try:
                sau = [w[0] for sg in doc_json(lp) for w in sg.get("w", []) if w[0] > y + 0.01]
                if sau: them = min(them, min(sau) - y - 0.05)
            except Exception:
                pass
        if them > self.FR: self.giu[-1] = (x, self.q(y + them))

    def duong(self, p):
        return p if (p is None or os.path.isabs(p)) else os.path.join(self.du_an, p)

    def q(self, t):
        return round(t / self.FR) * self.FR if hasattr(self, "FR") else t

    def O(self, t):
        """giây gốc -> giây thành phẩm"""
        if t is None: return None
        if t >= self.cuoi_goc: return self.loi_out + (t - self.cuoi_goc)
        for (x, y), c in zip(self.giu, self.cum):
            if t <= y: return (c + max(0.0, t - x)) / self.toc
        return self.loi_out

    def doi_moc(self, d):
        if isinstance(d, dict):
            return {k: (self.O(v) if k in KHOA_THOI_GIAN and isinstance(v, (int, float)) else self.doi_moc(v)) for k, v in d.items()}
        if isinstance(d, list):
            return [self.doi_moc(v) for v in d]
        return d


# ======================================================================
def dung_nen(k, tam):
    """Cắt + tăng tốc + xử lý giọng -> tam/nen.mov (hình) + tam/giong.wav; đoạn kết slowmotion -> tam/ket.mov"""
    kh = k.kh; fc = []; n = len(k.giu)
    for i, (x, y) in enumerate(k.giu):
        fc.append(f"[0:v]trim={x:.4f}:{y:.4f},setpts=PTS-STARTPTS[v{i}]")
        dr = min(0.25, (y - x) / 2) if i == n - 1 else 0.02  # câu cuối: giọng nhỏ dần 0,25 s, không tắt cụt
        fc.append(f"[0:a]atrim={x:.4f}:{y:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={max(0, y - x - dr):.4f}:d={dr:.3f}[a{i}]")
    fc.append("".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a]")
    vf = f"[v]setpts=PTS/{k.toc},fps={k.fps},scale={k.W}:{k.H}:force_original_aspect_ratio=increase:flags=lanczos,crop={k.W}:{k.H}[vo]"
    giong = kh.get("giong", {})
    loc = {"tat": "", "nhe": ",afftdn=nr=8:nf=-45", "vua": ",afftdn=nr=14:nf=-40"}.get(giong.get("loc_on", "tat"), "")
    tempo = f"atempo={k.toc}," if abs(k.toc - 1) > 1e-3 else ""
    af = f"[a]{tempo}highpass=f=75{loc},loudnorm=I={giong.get('lufs', -14)}:TP=-1.5:LRA=9,aresample={SR}[ao]"
    if not k.info["co_tieng"]:
        raise SystemExit("Video gốc không có tiếng.")
    fc += [vf, af]
    chay([ffmpeg(), "-v", "error", "-y", "-i", k.nguon, "-filter_complex", ";".join(fc), "-map", "[vo]", "-map", "[ao]"]
         + tham_so_video(12, nhanh=True) + ["-g", str(k.fps), "-c:a", "pcm_s16le", os.path.join(tam, "nen.mov")])
    chay([ffmpeg(), "-v", "error", "-y", "-i", os.path.join(tam, "nen.mov"), "-vn", "-ac", "2", "-ar", str(SR), os.path.join(tam, "giong.wav")])
    if k.ket > 0:
        con = max(0.0, k.info["thoi_luong"] - k.cuoi_goc - 0.05)
        doan, ss = min(0.4, con), k.cuoi_goc
        if doan < 0.12:  # quay dừng ngay sau câu cuối: lấy 0,4 s cuối (lúc đã nói xong) làm chậm, không để hình đứng im
            ss = max(k.giu[-1][0], k.cuoi_goc - 0.4); doan = k.cuoi_goc - ss
        if doan >= 0.12:
            he = k.ket / doan
            chay([ffmpeg(), "-v", "error", "-y", "-ss", f"{ss:.3f}", "-t", f"{doan:.3f}", "-i", k.nguon, "-an", "-vf",
                  f"setpts=PTS*{he:.3f},minterpolate=fps={k.fps}:mi_mode=mci:mc_mode=aobmc:vsbmc=1,"
                  f"scale={k.W}:{k.H}:force_original_aspect_ratio=increase,crop={k.W}:{k.H}"] + tham_so_video(12, nhanh=True)
                 + [os.path.join(tam, "ket.mov")])


def do_mat(k, tam):
    """Khung mặt trung vị trên vài khung của nen.mov (tọa độ khung thành phẩm, chưa zoom)."""
    p = os.path.join(tam, "mat.json")
    if os.path.exists(p):
        return doc_json(p)
    tn = TachNen(); hs = []
    moc = np.linspace(0.3, max(0.4, k.loi_out - 0.3), 6)
    for t in moc:
        for f in doc_khung(os.path.join(tam, "nen.mov"), k.W, k.H, ss=float(t)):
            b = hop_mat_cv2(f) or hop_mat(tn.mat_na(f)); tn.lam_lai()
            if b: hs.append(b)
            break
    if hs:
        m = np.median(np.array(hs), 0).astype(int).tolist()
    else:
        m = [int(k.W * 0.35), int(k.H * 0.3), int(k.W * 0.65), int(k.H * 0.5)]
    d = {"hop": m, "cach_tach": tn.cach, "uoc_luong": not hs}
    ghi_json(p, d)
    return d


# ======================================================================
class BRoll:
    """Đọc khung B-roll (video hoặc ảnh) theo thời gian thành phẩm."""
    def __init__(self, k, it, w, h):
        self.k, self.it, self.w, self.h = k, it, int(w), int(h)
        self.file = k.duong(it["file"]); self.gen = None; self.t_cuoi = None
        self.anh = None
        if self.file.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
            self.anh = Image.open(self.file).convert("RGB"); sw, sh = self.anh.size
        else:
            tt = thong_tin(self.file); sw, sh = tt.get("rong") or self.w, tt.get("cao") or self.h
        # khung lệch tỉ lệ nhiều (vd quay màn hình ngang đưa vào video dọc): đặt TRỌN hình, nền mờ phía sau,
        # thay vì cắt mất hai bên. "vua": "lap" để ép lấp đầy như cũ.
        self.vua = it.get("vua", "tu-dong") != "lap" and abs(math.log((sw / max(1, sh)) / (self.w / max(1, self.h)))) > 0.35

    def khung(self, t):
        tu = self.it["tu_out"]; dt = t - tu
        if self.anh is not None:
            a = self.anh; z = 1.04 + 0.06 * kep(dt / max(0.5, self.it["den_out"] - tu))
            if self.vua:
                nen = a.resize((max(1, a.width // 10), max(1, a.height // 10))).resize((self.w, self.h), Image.BILINEAR).filter(ImageFilter.GaussianBlur(24))
                sc = min(self.w / a.width, self.h / a.height) * min(z, 1.03); b = a.resize((int(a.width * sc), int(a.height * sc)), Image.LANCZOS)
                nen.paste(b, ((self.w - b.width) // 2, (self.h - b.height) // 2)); return np.asarray(nen)
            sc = max(self.w / a.width, self.h / a.height) * z
            b = a.resize((int(a.width * sc) + 1, int(a.height * sc) + 1), Image.BILINEAR)
            return np.asarray(b.crop(((b.width - self.w) // 2, (b.height - self.h) // 2, (b.width - self.w) // 2 + self.w, (b.height - self.h) // 2 + self.h)))
        if self.gen is None or self.t_cuoi is None or abs(t - self.t_cuoi - self.k.FR) > 1e-3:
            ss = float(self.it.get("bat_dau", 0)) + max(0.0, dt)
            vf = (f"split[a][b];[b]scale={self.w}:{self.h}:force_original_aspect_ratio=increase,crop={self.w}:{self.h},boxblur=28:2,eq=brightness=-0.06[bg];"
                  f"[a]scale={self.w}:{self.h}:force_original_aspect_ratio=decrease:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2") if self.vua else None
            self.gen = doc_khung(self.file, self.w, self.h, ss=ss, fps=self.k.fps, vf=vf)
            self.f = None
        self.t_cuoi = t
        try:
            self.f = next(self.gen)
        except StopIteration:
            pass
        return self.f if self.f is not None else np.zeros((self.h, self.w, 3), np.uint8)


def bo_tron(anh, r=40):
    m = Image.new("L", anh.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, anh.width, anh.height), r, fill=255)
    a = anh.convert("RGBA"); a.putalpha(m); return a


# ======================================================================
class TrinhDung:
    def __init__(self, k, tam):
        self.k = k; self.tam = tam; kh = k.kh; W, H = k.W, k.H
        self.mat = do_mat(k, tam)["hop"]
        self.tn = None
        # graphic
        self.gr = []
        for i, g in enumerate(kh.get("do_hoa", [])):
            if g.get("mau") not in MAU and not str(g.get("mau", "")).startswith("goc:"):
                print("! bỏ mẫu không có:", g.get("mau")); continue
            if g["tu"] >= k.cuoi_noi - 0.1: print("! bỏ graphic nằm sau câu cuối:", g.get("mau"), g["tu"]); continue
            gg = dict(g); gg["id"] = i
            gg["tu_out"] = k.O(g["tu"]); gg["den_out"] = k.O(g.get("den", g["tu"] + 3))
            if g.get("den", 0) >= k.cuoi_noi - 0.5: gg["den_out"] = k.tong + 1  # sát câu cuối: giữ đến hết
            gg["nd"] = k.doi_moc(g.get("noi_dung", {}))
            if g["mau"] in ("tieu-de", "tu-khoa") and "kieu" not in gg["nd"] and k.pc.d.get("kieu_the"):
                gg["nd"]["kieu"] = k.pc.d["kieu_the"]
            gg["sau"] = bool(g.get("sau_nguoi", MAU[g["mau"]]["sau_nguoi"] if g["mau"] in MAU else False))
            self.gr.append(gg)
        self.br = []
        for b in kh.get("broll", []):
            if b["tu"] >= k.cuoi_noi - 0.1: continue
            bb = dict(b); bb["tu_out"] = k.O(b["tu"]); bb["den_out"] = k.O(b["den"])
            if bb["den_out"] - bb["tu_out"] < 1.99: print(f"! B-roll {b['file']} ngắn hơn 2 giây (nguyên tắc 13)")
            kieu = b.get("kieu", "the")
            w, h = (W, H) if kieu in ("full", "sau-nguoi") else ((W * 0.86, W * 0.86 * 9 / 16) if k.doc else (W * 0.46, W * 0.46 * 9 / 16))
            if kieu == "nua-tren": w, h = W, H / 2
            bb["doc"] = BRoll(k, bb, w, h); self.br.append(bb)
        self.bc = []
        for b in kh.get("bo_cuc", []):
            if b["tu"] >= k.cuoi_noi - 0.1: continue
            bb = dict(b); bb["tu_out"] = k.O(b["tu"]); bb["den_out"] = k.O(b["den"]) if b.get("den", 0) < k.cuoi_noi - 0.5 else k.tong + 1
            if str(bb.get("nen", "")).startswith("broll:"):
                bb["br"] = BRoll(k, {"file": bb["nen"][6:], "tu_out": bb["tu_out"], "den_out": bb["den_out"], "bat_dau": b.get("bat_dau", 0)}, W, H if bb.get("kieu") != "chia-doi" else H / 2)
            self.bc.append(bb)
        # motion graphic GỐC của phong cách (Remotion, motion/goi/<bo>) — thiếu Node thì tự dùng graphic vẽ sẵn
        # graphic rơi đúng lúc đang chiếu cảnh quay màn hình / B-roll toàn khung: không cho phủ kín (che mất thao tác thật)
        vung_br = [(b["tu_out"], b["den_out"]) for b in self.br if b.get("kieu") in ("full", "sau-nguoi")] + \
                  [(b["tu_out"], b["den_out"]) for b in self.bc if "br" in b]
        for g in self.gr:
            dai = max(0.01, min(g["den_out"], k.tong) - g["tu_out"])
            trung = sum(max(0.0, min(g["den_out"], y) - max(g["tu_out"], x)) for x, y in vung_br)
            g["tren_broll"] = trung / dai >= 0.5
        self.mg = mgoc.MotionGoc(k, tam); self.mg.chuan_bi(self.gr)
        for g in [g for g in self.gr if g["mau"].startswith("goc:") and not self.mg.co(g)]:
            print(f"! bỏ graphic {g['mau']}: phong cách này không có bộ gốc hoặc vẽ lỗi"); self.gr.remove(g)
        # chuyển động theo phong cách: kiểu vào/ra cho từng graphic + chuyển cảnh ở mỗi lần đổi cảnh
        self.ho = cd.ho_so(k.pc); nhip = float(self.ho.get("nhip", 1.0)); da_dung = []
        for i, g in enumerate(self.gr):
            rong = self.mg.co(g) and not self.mg.full(g) and (self.mg.ds[g["id"]]["hop"][2] - self.mg.ds[g["id"]]["hop"][0]) > 0.8 * k.W
            g["rong"] = rong  # lớp gốc trải gần hết bề ngang: chỉ dùng kiểu vào 2D, không lật/xoay cả khối
            if g.get("vao") in cd.TG_VAO: vk = g["vao"]
            elif rong:  # lớp trải rộng: chỉ kiểu 2D, vẫn xoay vòng ít dùng nhất cho khỏi nhàm
                ung = list(dict.fromkeys([x for x in self.ho["vao"] if x in cd.VAO_2D] + list(cd.VAO_2D)))
                vk = min([x for x in ung if not da_dung or x != da_dung[-1]], key=lambda x: (da_dung.count(x), ung.index(x)))
            else: vk = cd.chon_vao(self.ho, g["mau"], da_dung, i)
            rk = g.get("ra") if g.get("ra") in cd.TG_RA else ("mo" if rong else self.ho["ra"][i % len(self.ho["ra"])])
            g["vao_k"], g["ra_k"] = vk, rk; da_dung.append(vk)
            g["tg_vao"] = cd.TG_VAO[vk] * nhip; g["tg_ra"] = cd.TG_RA[rk] * nhip
            g["sfx_k"] = (self.mg.ds[g["id"]].get("sfx") if self.mg.co(g) else None) or cd.sfx_cho(self.ho, g["mau"], vk)
        self.chuyen = []
        moc = set()
        for b in self.bc: moc.update([round(b["tu_out"], 3), round(b["den_out"], 3)])
        for b in self.br:
            if b.get("kieu") == "full": moc.update([round(b["tu_out"], 3), round(b["den_out"], 3)])
        for g in self.gr:
            if self.mg.full(g): moc.update([round(g["tu_out"], 3), round(min(g["den_out"], k.tong), 3)])
        bo_chuyen = self.ho.get("chuyen_canh") or []
        for j, T in enumerate(sorted(x for x in moc if 0.4 < x < k.tong - 0.6)):
            if not bo_chuyen: break
            ghi = [b.get("chuyen") for b in self.bc + self.br if abs(b["tu_out"] - T) < 0.01 and b.get("chuyen")]
            kieu = ghi[0] if ghi else bo_chuyen[j % len(bo_chuyen)]
            if kieu != "cat": self.chuyen.append((T, kieu))
        self.zk = [(k.O(t), z) for t, z in kh.get("zoom", [])]
        fx = self.mat; self.tam_zoom = kh.get("tam_zoom") or [(fx[0] + fx[2]) / 2, (fx[1] + fx[3]) / 2]
        self.phu_de = self.chuan_bi_phu_de()
        self.canh_bao = set(); self.vt_cache = {}; self.hcn = {}; self.bo_lop = False
        self.can_tach = any(g["sau"] for g in self.gr) or any(b.get("kieu") == "sau-nguoi" for b in self.br) or \
            any(b.get("kieu") == "nen-thay" for b in self.bc)
        if self.can_tach:
            self.tn = TachNen()
            if self.tn.cach == "khong":
                print("! Không tách được chủ thể (thiếu onnxruntime và OpenCV). Lớp 'sau người' sẽ vẽ như lớp thường.")
        self.giai_chong()

    # ---------------- phụ đề ----------------
    def chuan_bi_phu_de(self):
        k = self.k; pdk = dict(k.pc.d["phu_de"]); pdk.update(k.kh.get("phu_de", {}))
        self.pd = pdk
        if not pdk.get("bat", True): return []
        p = k.duong(k.kh.get("loi", "loi.json"))
        if not os.path.exists(p): print("! Chưa có loi.json, bỏ phụ đề"); return []
        sua = pdk.get("sua", {}); n = pdk.get("tu_toi_da") or (4 if k.doc else 7)
        ws = []
        for sg in doc_json(p):
            for b, e, w in sg["w"]:
                b = k.moc_chu(b, e)
                if b is not None:
                    w = w.strip(); w = sua.get(w, sua.get(w.rstrip(",.?!"), w) + (w[-1] if w[-1:] in ",.?!" and w.rstrip(",.?!") in sua else "")) if sua else w
                    if w: ws.append([k.O(b), w])
        i = 0
        while i < len(ws):  # nhiều chữ dồn cùng một mốc: trải đều tới chữ kế tiếp
            j = i + 1
            while j < len(ws) and ws[j][0] <= ws[i][0] + 1e-6: j += 1
            if j - i > 1:
                het = min(ws[j][0] if j < len(ws) else k.loi_out, ws[i][0] + 0.3 * (j - i))
                for n_, m in enumerate(range(i, j)): ws[m][0] = ws[m][0] + (het - ws[i][0]) * n_ / (j - i) if m > i else ws[m][0]
            i = j
        nhom, g = [], []
        for i, x in enumerate(ws):
            g.append(x)
            if len(g) == n or x[1][-1] in ",.?!" or i == len(ws) - 1: nhom.append(g); g = []
        ds = []
        for i, g in enumerate(nhom):
            en = nhom[i + 1][0][0] if i + 1 < len(nhom) else k.loi_out
            ds.append((g[0][0], min(en, g[0][0] + 6), [(b, w.rstrip(",.?!") if pdk.get("bo_dau", True) else w) for b, w in g]))
        return ds

    def ve_phu_de(self, img, t, y=None):
        pc = self.k.pc; pdk = self.pd
        for st, en, g in self.phu_de:
            if not (st <= t < en): continue
            d = ImageDraw.Draw(img); co = pdk.get("co", 72) * (1 if self.k.doc else 0.9)
            f = font(pc, "dam", co); sp = 20
            wl = [f.getlength(w) for _, w in g]; tot = sum(wl) + sp * (len(g) - 1); mx = self.k.W * 0.84
            if tot > mx:
                f = font(pc, "dam", co * mx / tot); wl = [f.getlength(w) for _, w in g]; tot = sum(wl) + sp * (len(g) - 1)
            act = max([i for i, (b, _) in enumerate(g) if b <= t + 0.02] or [0])
            yy = y or self.y_pd(t) or pdk.get("y") or (1455 if self.k.doc else 950)
            x = (self.k.W - tot) / 2; al = int(255 * kep((t - st) / 0.12)); hh = f.size
            for i, (_, w) in enumerate(g):
                if i == act:
                    if pdk.get("kieu", "hop") == "hop":
                        d.rounded_rectangle((x - 14, yy - hh * 0.72, x + wl[i] + 14, yy + hh * 0.62), 16, fill=pc.mau("mau_chinh"))
                        d.text((x, yy), w, font=f, fill=pc.mau("mau_chu_nhan", al), anchor="lm")
                    else:
                        d.text((x, yy), w, font=f, fill=pc.mau("mau_chinh", al), anchor="lm", stroke_width=pdk.get("vien", 7), stroke_fill=(10, 10, 10, al))
                else:
                    d.text((x, yy), w, font=f, fill=(255, 255, 255, al), anchor="lm", stroke_width=pdk.get("vien", 7), stroke_fill=(10, 10, 10, al))
                x += wl[i] + sp

    # ---------------- zoom ----------------
    def zoom(self, t):
        zk = self.zk
        if not zk: return 1.0
        if t <= zk[0][0]: return zk[0][1]
        if t >= zk[-1][0]: return zk[-1][1]
        for (a, za), (b, zb) in zip(zk, zk[1:]):
            if a <= t <= b:
                p = (t - a) / (b - a) if b > a else 1; p = p * p * (3 - 2 * p); return za + (zb - za) * p
        return 1.0

    def ap_zoom(self, f, z):
        if z <= 1.001: return f
        W, H = self.k.W, self.k.H; ax, ay = self.tam_zoom
        x0 = ax - ax / z; y0 = ay - ay / z
        return np.asarray(Image.fromarray(f).resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + W / z, y0 + H / z)))

    def mat_sau_zoom(self, z):
        ax, ay = self.tam_zoom; x0 = ax - ax / z; y0 = ay - ay / z; m = self.mat
        return [(m[0] - x0) * z, (m[1] - y0) * z, (m[2] - x0) * z, (m[3] - y0) * z]

    # ---------------- bố cục ----------------
    def bo_cuc(self, t):
        for b in self.bc:
            if b["tu_out"] <= t < b["den_out"]: return b
        return None

    def vung_noi_dung(self, bc):
        """(y_tren, y_duoi) vùng đặt graphic."""
        H = self.k.H
        if not self.k.doc: return (60, H - 160)
        if bc and bc.get("kieu") == "tron-goc": return (260, self.y_tron(bc) - bc.get("co", 420) / 2 - 30)
        if bc and bc.get("kieu") == "chia-doi": return (260, H / 2 - 20)
        return (260, 1380)

    def y_tron(self, bc):
        D = bc.get("co", 420 if self.k.doc else 330)
        return (self.pd.get("y") or 1455) - 75 - D / 2 if self.k.doc else self.k.H - 60 - D / 2

    def khung_tron(self, bc):
        """Vùng cắt người nói cho khung tròn: cỡ 3/4 (đầu + vai + ngực), mặt NGAY TÂM ngang,
        mắt ở khoảng 40% từ trên xuống, không cắt sát mắt/cằm. Thiếu chỗ thì thu vùng cắt
        để vẫn giữ người ở giữa, không đẩy người lệch khung. Chạy đúng cả 16:9 và 9:16."""
        W, H = self.k.W, self.k.H; m = self.mat
        fw, fh = m[2] - m[0], m[3] - m[1]; fcx, fcy = (m[0] + m[2]) / 2, (m[1] + m[3]) / 2
        side = max(fh, fw) * bc.get("do_rong", 3.3)            # đầu chiếm ~30% đường kính
        side = max(min(side, W, H), max(fh, fw) * 2.3)         # không bao giờ cận quá (đầu ≤ 43%)
        x0 = fcx - side / 2                                      # mặt luôn chính giữa (thiếu thì lấp nền mờ)
        y0 = min(max(0, fcy - side * 0.40), max(0, H - side))    # mặt ở ~40% chiều cao khung tròn
        return x0, y0, side

    def ve_tron(self, img, f_goc, bc, t):
        W, H = self.k.W, self.k.H; D = int(bc.get("co", 420 if self.k.doc else 330)); m = self.mat
        x0, y0, side = self.khung_tron(bc)
        goc = Image.fromarray(f_goc); box = (int(x0), int(y0), int(x0 + side), int(y0 + side))
        if box[0] < 0 or box[1] < 0 or box[2] > W or box[3] > H:  # vùng cắt lố mép: lấp nền mờ, người vẫn ở giữa
            l, t_, r, b_ = max(0, -box[0]), max(0, -box[1]), max(0, box[2] - W), max(0, box[3] - H)
            arr = np.pad(np.asarray(goc), ((t_, b_), (l, r), (0, 0)), mode="edge")
            x0p, y0p = box[0] + l, box[1] + t_
            nen = Image.fromarray(arr[y0p:y0p + box[3] - box[1], x0p:x0p + box[2] - box[0]]).filter(ImageFilter.GaussianBlur(28))
            nen.paste(goc.crop((max(0, box[0]), max(0, box[1]), min(W, box[2]), min(H, box[3]))), (l, t_))
            a = nen.resize((D, D), Image.LANCZOS).convert("RGBA")
        else:
            a = goc.crop(box).resize((D, D), Image.LANCZOS).convert("RGBA")
        mk = Image.new("L", (D, D), 0); ImageDraw.Draw(mk).ellipse((0, 0, D - 1, D - 1), fill=255); a.putalpha(mk)
        p = ease_back(kep((t - bc["tu_out"]) / 0.35)); sc = 0.5 + 0.5 * p
        R = int(D / 2 + 14); o = Image.new("RGBA", (2 * R + 40, 2 * R + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(o)
        d.ellipse((20 + 6, 20 + 14, 20 + 2 * R + 6, 20 + 2 * R + 14), fill=(0, 0, 0, 110)); o = o.filter(ImageFilter.GaussianBlur(10)); d = ImageDraw.Draw(o)
        d.ellipse((20, 20, 20 + 2 * R, 20 + 2 * R), fill=self.k.pc.mau("mau_chinh")); d.ellipse((26, 26, 14 + 2 * R, 14 + 2 * R), fill=(255, 255, 255, 255))
        o.alpha_composite(a, (20 + R - D // 2, 20 + R - D // 2))
        cxo, cyo, ktl = self.cho_tron(bc); sc *= ktl
        if sc < 0.999: o = o.resize((int(o.width * sc), int(o.height * sc)), Image.BILINEAR)
        ghep_an_toan(img, o, cxo - o.width / 2, cyo - o.height / 2)

    def the_thu(self, f, s_, gx, gy):
        """Graphic toàn màn hình thu nhỏ thành thẻ bo góc có bóng, nền là chính nó làm mờ (chừa chỗ cho khung tròn)."""
        W, H = self.k.W, self.k.H
        v = np.asarray(f.convert("RGB")); e = max(8, int(min(W, H) * 0.03))
        vien = np.concatenate([v[:e].reshape(-1, 3), v[-e:].reshape(-1, 3), v[:, :e].reshape(-1, 3), v[:, -e:].reshape(-1, 3)])
        mau = tuple(int(c * 0.9) for c in np.median(vien, axis=0))  # màu nền của chính graphic, tối nhẹ cho thẻ nổi lên
        nen = Image.new("RGBA", (W, H), mau + (255,))
        gw, gh = int(W * s_), int(H * s_); the = f.resize((gw, gh), Image.LANCZOS)
        if not hasattr(self, "_mk_thu") or self._mk_thu.size != (gw, gh):
            mk = Image.new("L", (gw, gh), 0); ImageDraw.Draw(mk).rounded_rectangle((0, 0, gw - 1, gh - 1), 30, fill=255); self._mk_thu = mk
            bo = Image.new("RGBA", (gw + 120, gh + 120), (0, 0, 0, 0))
            ImageDraw.Draw(bo).rounded_rectangle((60, 74, 60 + gw, 74 + gh), 30, fill=(0, 0, 0, 120)); self._bong_thu = bo.filter(ImageFilter.GaussianBlur(22))
        the.putalpha(self._mk_thu)
        nen.alpha_composite(self._bong_thu, (int(gx) - 60, int(gy) - 60)); nen.alpha_composite(the, (int(gx), int(gy)))
        return nen

    def cho_tron(self, bc):
        """Chỗ đặt khung tròn người nói: mặc định góc trong kế hoạch (duoi-phai); nếu graphic toàn màn hình
        hiện sau khung tròn có chữ/thẻ ở góc đó thì dời sang góc trống nhất (đo độ chi tiết ảnh) để không che chữ."""
        if not hasattr(self, "_tron"): self._tron = {}
        khoa = round(bc["tu_out"], 3)
        if khoa in self._tron: return self._tron[khoa]
        W, H = self.k.W, self.k.H; D = int(bc.get("co", 420 if self.k.doc else 330)); R = D / 2 + 14
        mt, mp = (60, 150) if self.k.doc else (80, 80)
        y_duoi = self.y_tron(bc); y_tren = (250 if self.k.doc else 50) + R
        ung = {"duoi-phai": (W - mp - D / 2, y_duoi), "duoi-trai": (mt + D / 2, y_duoi),
               "tren-phai": (W - mp - D / 2, y_tren), "tren-trai": (mt + D / 2, y_tren)}
        tl = {}
        if self.k.doc:  # 9:16 còn khoảng trống sát đáy: khung nhỏ lại 80% (vẫn đủ 3/4 người), phụ đề tự dời lên trên
            k8 = 0.8; R8 = R * k8; y_thap = H - 100 - R8
            ung.update({"day-phai": (W - mp - D * k8 / 2, y_thap), "day-trai": (mt + D * k8 / 2, y_thap)})
            tl = {"day-phai": k8, "day-trai": k8}
        mac = bc.get("goc", "duoi-phai") if bc.get("goc") in ung else "duoi-phai"
        anh = []
        for g in self.gr:
            if not self.mg.full(g): continue
            a, b = max(g["tu_out"], bc["tu_out"]), min(g["den_out"], bc["den_out"], self.k.tong)
            if b - a < 0.2: continue
            for f in (0.45, 0.85):
                anh.append(np.asarray(self.mg.khung_full(g, a + (b - a) * f).convert("L"), dtype=np.float32))
        kq = (*ung[mac], 1.0)
        if anh:
            # che chữ (nhiều cạnh) tệ hơn che nền thẻ trơn -> trọng số độ phủ thấp
            diem = {ten: self.chi_tiet(anh, (cx - R * tl.get(ten, 1) - 16, cy - R * tl.get(ten, 1) - 16,
                                             cx + R * tl.get(ten, 1) + 16, cy + R * tl.get(ten, 1) + 16), 0.15) - (0.004 if ten == mac else 0)
                    for ten, (cx, cy) in ung.items()}
            tot = min(diem, key=diem.get); kq = (*ung[tot], tl.get(tot, 1.0))
            if os.environ.get("TISA_DIEM_TRON"): print("  điểm khung tròn:", {k_: round(v_, 4) for k_, v_ in diem.items()})
            if diem[tot] + (0.004 if tot == mac else 0) > 0.005:
                # góc nào cũng vướng chữ/thẻ -> thu graphic thành thẻ bo góc, chừa hẳn một ô trống cho khung tròn
                if self.k.doc:
                    s_ = 0.66; gx, gy = (W - W * s_) / 2, 70; ktl = 0.7; kq = (W / 2, H - 60 - R * ktl, ktl)
                else:
                    s_ = 0.76; gx, gy = 40, 36; ktl = 1.0; kq = ((gx + W * s_ + W) / 2, gy + H * s_ / 2, ktl)
                if not hasattr(self, "_thu"): self._thu = {}
                self._thu[khoa] = (s_, gx, gy)
                print(f"  khung tròn {bc['tu_out']:.1f}s: góc nào cũng có chữ -> thu graphic toàn màn hình thành thẻ, khung tròn đứng riêng")
            if tot != mac: print(f"  khung tròn {bc['tu_out']:.1f}s: dời từ {mac} sang {tot} để không che chữ của graphic toàn màn hình")
        self._tron[khoa] = kq
        return kq

    # ---------------- né mặt ----------------
    def vung_dau(self, mat_z):
        """Vùng cấm = mặt + tóc + lề hai bên (nguyên tắc 19)."""
        fx0, fy0, fx1, fy1 = mat_z; fw, fh = fx1 - fx0, fy1 - fy0
        return fx0 - fw * 0.12, fy0 - fh * 0.28, fx1 + fw * 0.12, fy1 + fh * 0.06

    def day_noi_dung(self):
        """Đáy vùng đặt graphic: luôn nằm trên dòng phụ đề."""
        return (1455 - 70) if self.k.doc else (self.k.H - 190)

    def ne_mat(self, x, y, w, h, mat_z, nhan=""):
        """Né mặt và tóc (nguyên tắc 19). Thứ tự thử:
        1) không chạm thì giữ nguyên;
        2) dời sang khoảng trống bên trái/phải đầu (giữ cỡ, hoặc thu nhỏ tối đa còn 80%);
        3) nằm gọn phía trên đầu (thu nhỏ tối đa còn 75%);
        4) dưới cằm nhưng không chạm phụ đề.
        Trả (x, y, ti_le, cach)."""
        W = self.k.W
        hx0, hy0, hx1, hy1 = self.vung_dau(mat_z)
        top = 250 if self.k.doc else 40
        le_t, le_p = (60, 150) if self.k.doc else (80, 80)
        day = self.day_noi_dung()

        def cham(cx, cy, ww, hh):
            return cx - ww / 2 < hx1 and cx + ww / 2 > hx0 and cy - hh / 2 < hy1 and cy + hh / 2 > hy0

        def kep_y(cy, hh):
            return min(max(cy, top + hh / 2), day - hh / 2)

        if not cham(x, y, w, h):
            return x, y, 1.0, ""
        ben = [(le_t, hx0), (hx1, W - le_p)]
        ben.sort(key=lambda b: abs((b[0] + b[1]) / 2 - x))
        for a, b in ben:
            rong = b - a - 20
            if rong <= 0: continue
            sc = min(1.0, rong / w)
            # khổ ngang: hai bên người còn rộng -> chữ lớn thà thu còn 60% đứng cạnh người còn hơn đè lên ngực/cằm
            if sc >= (0.6 if not self.k.doc else 0.8) and h * sc <= day - top:
                cx = (a + b) / 2 if sc < 1 else min(max(x, a + 10 + w / 2), b - 10 - w / 2)
                return cx, kep_y(y, h * sc), sc, "dời sang bên"
        cho_tren = hy0 - top
        if cho_tren >= h * 0.75:
            sc = min(1.0, cho_tren / h); return x, top + h * sc / 2, sc, "đưa lên trên đầu"
        sc = min(1.0, max(0.5, (day - hy1) / h)); return x, hy1 + h * sc / 2, sc, "dời xuống dưới cằm"

    def ne_mat_sau(self, x, y, w, h, mat_z):
        """Graphic SAU người (chữ khổng lồ sau đầu): được nằm sau tóc nhưng mép dưới không quá trán,
        để chữ không bao quanh mắt–mũi–miệng. Trả (x, y, ti_le, cach)."""
        hx0, hy0, hx1, hy1 = self.vung_dau(mat_z); top = 250 if self.k.doc else 30
        # chữ sau người: tóc/đầu chỉ được lấp mép dưới (tối đa 22% chiều cao chữ) để vẫn đọc trọn từng dòng
        def day_cho(hh): return hy0 + 0.22 * hh
        if y + h / 2 <= day_cho(h) or x + w / 2 < hx0 or x - w / 2 > hx1:
            return x, y, 1.0, ""
        if day_cho(h) - h >= top:
            return x, day_cho(h) - h / 2, 1.0, "đưa lên trên đầu"
        sc = min(1.0, max(0.5, (hy0 - top) / (h * 0.78)))
        if top + h * sc > hy0 + 0.3 * h * sc: self._sau_hong = True  # vẫn bị đầu che nhiều: cho ra trước người
        return x, top + h * sc / 2, sc, "thu nhỏ trên đầu"

    # ---------------- graphic ----------------
    def vi_tri(self, g, sp, bc, mat_z):
        W, H = self.k.W, self.k.H; vt = g.get("vi_tri", "tren"); y0, y1 = self.vung_noi_dung(bc)
        if isinstance(vt, list):
            x, y = vt[0], vt[1]
        else:
            x = W / 2
            if "trai" in vt: x = (60 if self.k.doc else 80) + sp.width / 2
            if "phai" in vt: x = W - (150 if self.k.doc else 80) - sp.width / 2
            if vt.startswith("tren"): y = y0 + sp.height / 2 - 20
            elif vt.startswith("duoi"): y = y1 - sp.height / 2 + 20
            else: y = (y0 + y1) / 2
            if self.k.doc and not g["sau"]:
                x = min(max(x, 50 + sp.width / 2), W - 140 - sp.width / 2)
        sc = 1.0
        # né mặt (nguyên tắc 19) khi bố cục thường — áp dụng cả khi đặt tọa độ tay và cả graphic sau người
        if (bc is None or bc.get("kieu") in ("thuong", "nen-thay")) and not g.get("cho_phep_de_mat"):
            if g["sau"]:
                x2, y2, sc, cach = self.ne_mat_sau(x, y, sp.width, sp.height, mat_z)
            else:
                x2, y2, sc, cach = self.ne_mat(x, y, sp.width, sp.height, mat_z)
            if cach and g["id"] not in self.canh_bao:
                self.canh_bao.add(g["id"]); print(f"! graphic #{g['id']} '{g['mau']}' chạm mặt -> tự {cach} (cỡ {sc:.0%})")
            x, y = x2, y2
        return x, y, sc

    def cho(self, g, bc):
        """Chốt chỗ đặt graphic MỘT lần cho cả đoạn hiện (không nhảy chỗ): né mặt ở mọi mức zoom trong đoạn,
        rồi tránh đè lên graphic khác đang hiện cùng lúc (graphic hiện trước giữ chỗ). Kết quả không phụ thuộc
        thứ tự dựng nên các phần dựng song song luôn khớp nhau. Trả (x, y, tỉ lệ, rộng đo)."""
        khoa = (g["id"], bc.get("kieu") if bc else None)
        if khoa in self.vt_cache: return self.vt_cache[khoa]
        a, b = g["tu_out"], g["den_out"]
        hop = [self.mat_sau_zoom(self.zoom(a + (min(b, self.k.tong) - a) * i / 6)) for i in range(7)]
        mat_gop = [min(m[0] for m in hop), min(m[1] for m in hop), max(m[2] for m in hop), max(m[3] for m in hop)]
        if self.mg.co(g):
            d = self.mg.ds[g["id"]]; cx, cy = (d["hop"][0] + d["hop"][2]) / 2, (d["hop"][1] + d["hop"][3]) / 2
            x0, y0, x1, y1 = d["hop_nd"]; nx, ny, nw, nh = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
            if d.get("vi_tri") == "ke-hoach" and isinstance(g.get("vi_tri"), list):
                nx, ny = g["vi_tri"]; cx, cy = nx, ny
            g2 = dict(g); g2["vi_tri"] = [nx, ny]
            to = self.co_doc_duoc(g, nw, nh)
            x2, y2, sc = self.vi_tri(g2, Image.new("L", (max(1, int(nw * to)), max(1, int(nh * to)))), bc, mat_gop)
            sc *= to
            kq = [x2 + (cx - nx) * sc, y2 + (cy - ny) * sc, sc, None]; tam_, rw, rh = (x2, y2), nw * sc, nh * sc
        else:
            rmax = self.k.W - ((60 + 150) if self.k.doc else 160)
            sp_do = MAU[g["mau"]]["ham"](g["nd"], self.k.pc, max(a, b - 0.3), self.k.s * g.get("co", 1.0))
            if sp_do.width > rmax and not g["sau"]:
                sp_do = sp_do.resize((int(rmax), int(sp_do.height * rmax / sp_do.width)), Image.BILINEAR)
            x, y, sc = self.vi_tri(g, sp_do, bc, mat_gop)
            kq = [x, y, sc, sp_do.width]; tam_, rw, rh = (x, y), sp_do.width * sc, sp_do.height * sc
        if not g["sau"] and not g.get("rong") and not g.get("cho_phep_chong"):
            dy = self.tranh_chong(g, tam_, rw, rh, mat_gop)
            kq[1] += dy; tam_ = (tam_[0], tam_[1] + dy)
        if not g["sau"] and not g.get("cho_phep_chong") and self.phu_de:
            dy = self.ne_phu_de(g, tam_, rw, rh, mat_gop)
            kq[1] += dy; tam_ = (tam_[0], tam_[1] + dy)
        self.hcn[g["id"]] = (tam_[0] - rw / 2, tam_[1] - rh / 2, tam_[0] + rw / 2, tam_[1] + rh / 2)
        self.vt_cache[khoa] = tuple(kq)
        return self.vt_cache[khoa]

    CHU_NOI = ("tieu-de", "chu-khoa-2-tang", "tu-khoa", "ten-chuc-danh", "bong-thoai", "trich-dan", "dau-moc",
               "canh-bao", "the-icon", "go-chu")

    def co_doc_duoc(self, g, nw, nh):
        """Graphic chữ gốc quá nhỏ (khó đọc trên điện thoại) -> phóng tới cỡ tối thiểu, tối đa 1,7 lần,
        không rộng quá 62% khung ngang / 82% khung dọc."""
        if g["sau"] or g["mau"] not in self.CHU_NOI or nh <= 1: return 1.0
        W, H = self.k.W, self.k.H
        can = (0.075 * H) if self.k.doc else (0.12 * H)
        rmax = W * (0.82 if self.k.doc else 0.62)
        return max(1.0, min(1.7, can / nh, rmax / max(1, nw)))

    def bang_pd(self):
        """Khung dòng phụ đề (x0, y0, x1, y1)."""
        yy = self.pd.get("y") or (1455 if self.k.doc else 950); co = self.pd.get("co", 72) * (1 if self.k.doc else 0.9)
        return (self.k.W * 0.08, yy - co * 0.8 - 26, self.k.W * 0.92, yy + co * 0.7)  # chừa khoảng thở trên phụ đề

    def ne_phu_de(self, g, tam_, rw, rh, mat_z):
        """Graphic chạm dòng phụ đề: nhích lên ngay trên phụ đề nếu không chạm mặt; không được thì đánh dấu
        để phụ đề nhường chỗ (ẩn) trong lúc graphic hiện. Trả độ dời dọc."""
        b = self.bang_pd(); x0, y0, x1, y1 = tam_[0] - rw / 2, tam_[1] - rh / 2, tam_[0] + rw / 2, tam_[1] + rh / 2
        if not (x0 < b[2] and x1 > b[0] and y0 < b[3] and y1 > b[1]): return 0.0
        dy = b[1] - 14 - y1; hx = self.vung_dau(mat_z); top = 250 if self.k.doc else 40
        n0, n1 = y0 + dy, y1 + dy
        cham_mat = x0 < hx[2] and x1 > hx[0] and n0 < hx[3] and n1 > hx[1]
        if n0 >= top and not cham_mat and -dy <= max(220, rh * 0.8): return dy
        g["an_pd"] = True
        return 0.0

    def chu_trung_pd(self):
        """Graphic chữ nhắc đúng lời đang đọc (>= 60% chữ của graphic có trong phụ đề cùng lúc) -> phụ đề nhường,
        tránh một câu hiện hai lần chồng chéo."""
        import unicodedata
        def tu(x): return [w for w in "".join(c.lower() if c.isalnum() or c.isspace() else " " for c in unicodedata.normalize("NFC", x)).split() if w]
        for g in self.gr:
            if g["sau"] or g["mau"] not in self.CHU_NOI or g.get("an_pd"): continue
            chu = tu(" ".join(str(v) for v in g["nd"].values() if isinstance(v, str)))
            if len(chu) < 2: continue
            noi = set(tu(" ".join(w for st, en, ws in self.phu_de for b, w in ws if g["tu_out"] - 0.6 <= b <= g["den_out"])))
            if sum(w in noi for w in chu) / len(chu) >= 0.6: g["an_pd"] = True

    def nhuong_pd(self):
        """Cắt phụ đề ở những đoạn có graphic được ưu tiên (an_pd): chữ nào bắt đầu trong đoạn đó thì ẩn,
        phần còn lại của dòng tách thành dòng con trước/sau đoạn ẩn."""
        kh = sorted((g["tu_out"], min(g["den_out"], self.k.tong)) for g in self.gr if g.get("an_pd"))
        if not kh: return
        def trong(t): return any(a - 0.05 <= t < b for a, b in kh)
        out = []
        for st, en, ws in self.phu_de:
            nhom, cur = [], []
            for b, w in ws:
                if trong(b):
                    if cur: nhom.append(cur); cur = []
                else: cur.append((b, w))
            if cur: nhom.append(cur)
            for c in nhom:
                s0 = st if c[0] is ws[0] else c[0][0]
                e0 = min([en] + [a for a, _ in kh if a > s0])
                if e0 - s0 > 0.05: out.append((s0, e0, c))
        self.phu_de = out
        print(f"  phụ đề nhường chỗ cho {len(kh)} graphic chữ (không để chữ đè chữ)")

    @staticmethod
    def chi_tiet(anh, box, w_phu=0.5):
        """Độ chi tiết (tỉ lệ điểm có cạnh chữ/thẻ) trong vùng box của các ảnh xám."""
        x0, y0, x1, y1 = [int(v) for v in box]; s = 0.0; n = 0
        for a_ in anh:
            v = a_[max(0, y0):max(0, y1), max(0, x0):max(0, x1)]
            if v.size < 4: continue
            canh = float((np.abs(np.diff(v, axis=1)) > 22).mean() + (np.abs(np.diff(v, axis=0)) > 22).mean())
            phu = float((np.abs(v - np.median(a_)) > 26).mean())  # thẻ phẳng (ít cạnh) vẫn bị tính
            s += canh + w_phu * phu; n += 1
        return s / max(1, n)

    def y_pd(self, t):
        """Tung độ phụ đề riêng tại t (đang tránh chữ của graphic toàn màn hình) hoặc None = chỗ mặc định."""
        for a, b, y in getattr(self, "pd_vung", []):
            if a <= t < b: return y
        return None

    def pd_tranh_full(self):
        """Graphic toàn màn hình có chữ/thẻ nằm đúng dòng phụ đề -> phụ đề lên mép trên nếu ở đó trống,
        không thì phụ đề nhường chỗ (graphic đó đã là chữ). Dòng phụ đề được tách đúng mốc đầu/cuối graphic."""
        self.pd_vung = []
        if not self.phu_de: return
        W, H = self.k.W, self.k.H; b0 = self.bang_pd(); cao = b0[3] - b0[1]
        y_mac = self.pd.get("y") or (1455 if self.k.doc else 950)
        y_tren = (250 if self.k.doc else 40) + cao * 0.55 + 10
        b_tren = (b0[0], y_tren - (y_mac - b0[1]), b0[2], y_tren + (b0[3] - y_mac))
        for g in self.gr:
            if not self.mg.full(g): continue
            a, b = g["tu_out"], min(g["den_out"], self.k.tong)
            if b - a < 0.3: continue
            anh = [np.asarray(self.mg.khung_full(g, a + (b - a) * f).convert("L"), dtype=np.float32) for f in (0.35, 0.65, 0.92)]
            # ô ứng viên: mép trên, rồi sát đáy; không được trùng khung tròn người nói đang hiện
            tron = []
            for bc in self.bc:
                if bc.get("kieu") == "tron-goc" and bc["tu_out"] < b and bc["den_out"] > a:
                    cx, cy, ktl = self.cho_tron(bc); R = int(bc.get("co", 420 if self.k.doc else 330)) * ktl / 2 + 30
                    tron.append((cx - R, cy - R, cx + R, cy + R))
            if any(getattr(self, "_thu", {}).get(round(bc["tu_out"], 3)) for bc in self.bc
                   if bc.get("kieu") == "tron-goc" and bc["tu_out"] < b and bc["den_out"] > a): continue  # graphic đã thu thành thẻ
            if self.chi_tiet(anh, b0) < 0.035 and not any(b0[0] < r[2] and b0[2] > r[0] and b0[1] < r[3] and b0[3] > r[1] for r in tron): continue
            y_day = H - (90 if self.k.doc else 30) - (b0[3] - y_mac)
            y = -1
            for yc in (y_tren, y_day):
                bb = (b0[0], yc - (y_mac - b0[1]), b0[2], yc + (b0[3] - y_mac))
                if any(bb[0] < r[2] and bb[2] > r[0] and bb[1] < r[3] and bb[3] > r[1] for r in tron): continue
                if self.chi_tiet(anh, bb) < 0.02: y = yc; break
            self.pd_vung.append((a, b, y))
            print(f"  phụ đề {a:.1f}-{b:.1f}s: " + (("lên mép trên" if y == y_tren else "xuống sát đáy") if y > 0 else "nhường chỗ") + " để không đè chữ của graphic toàn màn hình")
        if not self.pd_vung: return
        an = [(a, b) for a, b, y in self.pd_vung if y < 0]
        moc = sorted({a for a, _, _ in self.pd_vung} | {b for _, b, _ in self.pd_vung})
        out = []
        for st, en, ws in self.phu_de:
            cat = [st] + [m for m in moc if st < m < en] + [en]
            for s0, e0 in zip(cat, cat[1:]):
                c = [(bt, w) for bt, w in ws if s0 - 0.001 <= bt < e0] if s0 > st else [(bt, w) for bt, w in ws if bt < e0]
                if not c or e0 - s0 < 0.12: continue
                if any(a <= s0 + 0.01 < b for a, b in an): continue
                out.append((s0, e0, c))
        self.phu_de = out

    def ne_full(self, g, rg):
        """Graphic chữ hiện cùng lúc graphic toàn màn hình và đè lên phần chữ/thẻ của nó -> lùi tới khi graphic toàn
        màn hình hết (nếu còn >= 1,2 giây), không thì rút sớm trước nó, không thì bỏ hẳn (người nói đang bị che, nhãn vô nghĩa)."""
        for f in self.gr:
            if not self.mg.full(f) or not self.mg.co(f): continue
            if not (f["tu_out"] < g["den_out"] - 0.13 and f["den_out"] > g["tu_out"] + 0.13): continue
            x0, y0, x1, y1 = self.mg.ds[f["id"]].get("hop_nd") or (0, 0, 0, 0); kc = 24
            if not (rg[0] < x1 + kc and rg[2] > x0 - kc and rg[1] < y1 + kc and rg[3] > y0 - kc): continue
            if g["den_out"] - f["den_out"] >= 1.2:
                g["tu_out"] = f["den_out"]
                if self.mg.co(g): self.mg.ds[g["id"]]["a"] = g["tu_out"]
                print(f"  graphic #{g['id']} '{g['mau']}': lùi tới {g['tu_out']:.1f}s để không đè graphic toàn màn hình #{f['id']}")
            elif f["tu_out"] - g["tu_out"] >= 1.0:
                g["den_out"] = f["tu_out"] + 0.12
                print(f"  graphic #{g['id']} '{g['mau']}': rút sớm trước graphic toàn màn hình #{f['id']}")
            else:
                g["tu_out"] = g["den_out"] = self.k.tong + 1
                print(f"  graphic #{g['id']} '{g['mau']}': bỏ vì trùng graphic toàn màn hình #{f['id']} (người nói đang bị che)")
            return True
        return False

    def giai_chong(self):
        """Không để graphic che nhau khó đọc: xếp chỗ thử cho mọi lớp phủ; hai lớp hiện cùng lúc mà vẫn đè nhau
        (kể cả lớp trải rộng) hoặc quá 2 lớp cùng lúc -> lớp trước rút lui đúng lúc lớp sau vào (giao nhau 0,12 giây).
        Lớp sau vào quá sát (dưới 0,7 giây) thì lùi lớp sau cho lớp trước kịp đọc. Chạy trong __init__ nên mọi phần
        dựng song song và xuat_lop.py đều ra cùng một lịch."""
        for g in [g for g in self.gr if g["sau"]]:  # chữ sau người mà trên đầu không đủ chỗ (hay gặp ở 9:16) -> ra trước
            self._sau_hong = False; self.vt_cache.clear(); self.cho(g, self.bo_cuc(g["tu_out"] + 1e-3))
            if self._sau_hong:
                g["sau"] = False; print(f"  graphic #{g['id']} '{g['mau']}': trên đầu không đủ chỗ, đưa ra trước người cho dễ đọc")
        self.vt_cache.clear(); self.hcn.clear()
        ds = sorted([g for g in self.gr if not g["sau"] and not self.mg.full(g) and not g.get("cho_phep_chong")],
                    key=lambda g: (g["tu_out"], g["id"]))
        kc = 16; sua = 0
        for _ in range(4):
            self.vt_cache.clear(); self.hcn.clear(); doi = False
            for g in ds: self.cho(g, self.bo_cuc(g["tu_out"] + 1e-3))
            for j, g in enumerate(ds):
                if g["tu_out"] > self.k.tong: continue
                ve = [h for h in ds[:j] if h["den_out"] > g["tu_out"] + 0.13 and h["tu_out"] <= self.k.tong]
                rg = self.hcn.get(g["id"])
                if g["mau"] in self.CHU_NOI and rg and self.ne_full(g, rg): doi = True; sua += 1; continue
                if not ve: continue
                de = [h for h in ve if rg and (r := self.hcn.get(h["id"])) and
                      rg[0] < r[2] + kc and rg[2] > r[0] - kc and rg[1] < r[3] + kc and rg[3] > r[1] - kc]
                if g["mau"] in self.CHU_NOI:  # hai khối chữ lớn cùng lúc là rối mắt: chữ trước nhường chữ sau
                    de += [h for h in ve if h not in de and h["mau"] in self.CHU_NOI]
                con = [h for h in ve if h not in de]
                if len(con) >= 2: de += sorted(con, key=lambda h: h["tu_out"])[:len(con) - 1]
                for h in de:
                    if g["tu_out"] - h["tu_out"] < 0.7 and g["den_out"] - (h["tu_out"] + 0.7) >= 1.0:
                        g["tu_out"] = h["tu_out"] + 0.7
                        if self.mg.co(g): self.mg.ds[g["id"]]["a"] = g["tu_out"]
                    moi = max(h["tu_out"] + 0.7, g["tu_out"] + 0.12)
                    if moi < h["den_out"] - 0.01:
                        h["den_out"] = moi; doi = True; sua += 1
            if not doi: break
            ds.sort(key=lambda g: (g["tu_out"], g["id"]))
        self.vt_cache.clear(); self.hcn.clear()
        self.chu_trung_pd()
        self.nhuong_pd()
        self.pd_tranh_full()
        if sua: print(f"  giải chồng: {sua} lần cho graphic trước rút lui để graphic sau không bị che")

    def tranh_chong(self, g, tam_, rw, rh, mat_z):
        """Độ dời dọc để graphic không đè graphic hiện trước nó (cùng lúc trên màn hình)."""
        top = 250 if self.k.doc else 40; day = self.day_noi_dung(); kc = 24
        truoc = []
        for h in self.gr:
            if h is g or h["sau"] or self.mg.full(h) or h.get("rong"): continue
            if not (h["tu_out"] < g["tu_out"] or (h["tu_out"] == g["tu_out"] and h["id"] < g["id"])): continue
            if h["den_out"] <= g["tu_out"] + 0.05: continue
            self.cho(h, self.bo_cuc(h["tu_out"] + 1e-3)); r = self.hcn.get(h["id"])
            if r: truoc.append(r)
        hx0, hy0, hx1, hy1 = self.vung_dau(mat_z)

        def dung_do(cy):
            x0, y0, x1, y1 = tam_[0] - rw / 2, cy - rh / 2, tam_[0] + rw / 2, cy + rh / 2
            if y0 < top - 1 or y1 > day + 1: return True
            if x0 < hx1 and x1 > hx0 and y0 < hy1 and y1 > hy0: return True
            return any(x0 < r[2] + kc and x1 > r[0] - kc and y0 < r[3] + kc and y1 > r[1] - kc for r in truoc)
        if not dung_do(tam_[1]): return 0.0
        ung = [tam_[1]]
        for r in truoc:
            ung += [r[3] + kc + rh / 2, r[1] - kc - rh / 2]
        ung = sorted(set(ung), key=lambda c: abs(c - tam_[1]))
        for c in ung:
            if not dung_do(c): return c - tam_[1]
        return 0.0

    def ve_gr(self, img, t, sau, bc, mat_z):
        for g in self.gr:
            if g["sau"] != sau: continue
            if not (g["tu_out"] <= t <= g["den_out"]): continue
            if sau is False and self.bo_lop and self.la_lop(g): continue  # xuất lớp: graphic này thành lớp riêng
            self.ve_1(img, g, t, bc, mat_z)

    def la_lop(self, g):
        """Graphic tách được thành lớp trong suốt riêng (Trình dựng): lớp phủ thường, không phải toàn màn hình / sau người."""
        return not g["sau"] and not self.mg.full(g)

    def ve_1(self, img, g, t, bc, mat_z):
        if True:
            a, b = g["tu_out"], g["den_out"]
            if self.mg.co(g):
                if self.mg.full(g): return
                self.ve_gr_goc(img, g, t, bc, mat_z); return
            sp = MAU[g["mau"]]["ham"](g["nd"], self.k.pc, t, self.k.s * g.get("co", 1.0))
            rmax = self.k.W - ((60 + 150) if self.k.doc else 160)  # vùng an toàn trái/phải (nguyên tắc 20)
            if sp.width > rmax and not g["sau"]:
                sp = sp.resize((int(rmax), int(sp.height * rmax / sp.width)), Image.BILINEAR)
            # Chốt vị trí MỘT lần cho cả đoạn graphic hiện: đo bằng khung lúc graphic đã bung đủ (thẻ/checklist đã hiện hết)
            # và vùng mặt gộp ở mọi mức zoom trong đoạn -> graphic không nhảy chỗ, không chạm mặt lúc zoom vào.
            x, y, sc0, rong_do = self.cho(g, bc)
            if sp.width > rong_do * 1.02 and sc0 < 1: sc0 *= rong_do / sp.width
            # chuyển động: vào → (thở) → ra, theo phong cách
            if abs(sc0 - 1) > 0.001: sp = sp.resize((max(1, int(sp.width * sc0)), max(1, int(sp.height * sc0))), Image.BILINEAR)
            s_ = self.k.s if self.k.doc else 0.9
            p = (t - a) / max(0.05, g["tg_vao"]); dx = dy = 0.0
            if p < 1: sp, dx, dy = cd.vao(g["vao_k"], sp, p, s_, g["id"])
            elif self.ho.get("tho", True) and not g["sau"]:
                dx, dy = cd.tho(t - a, s_, g["id"])
            tr = g["tg_ra"]
            if b - t < tr and b < self.k.tong:
                sp, dx2, dy2 = cd.ra(g["ra_k"], sp, 1 - (b - t) / tr, s_, g["id"]); dx += dx2; dy += dy2
            sp = self.lam_dep(sp, g, t)
            x += dx; y += dy
            ghep_an_toan(img, sp, x - sp.width / 2, y - sp.height / 2)

    def lam_dep(self, sp, g, t):
        """Nâng cấp sau khi graphic chạm chỗ: ánh sáng quét 1 lần + bóng chiều sâu (theo phong cách)."""
        if g.get("rong") or g["sau"]: return sp
        s_ = self.k.s if self.k.doc else 0.9; a = g["tu_out"]
        q = (t - a - g["tg_vao"] * 0.85) / 0.75
        if self.ho.get("quet_sang", True) and 0 < q < 1: sp = cd.quet_sang(sp, q, manh=float(self.ho.get("do_quet", .5)))
        if self.ho.get("bong", True): sp = cd.bong(sp, min(1.0, (t - a) / max(.05, g["tg_vao"])), s_)
        return sp

    def lot_nen(self, sp, g, d, sc0):
        """Lót nền mờ mềm sau chữ trần (chữ sáng -> nền tối, chữ tối -> nền sáng) để chữ nổi trên video rối
        mà không thành thẻ cứng. Nền đi cùng graphic nên vào/ra/3D đều khớp, xuất lớp cũng có."""
        if not hasattr(self, "_lot"): self._lot = {}
        khoa = (g["id"], sp.size)
        x0, y0, x1, y1 = d["hop_nd"]; le = 0.35 * (y1 - y0) * sc0 + 18; pad = int(le * 1.6)
        if khoa not in self._lot:
            hx0, hy0 = d["hop"][0], d["hop"][1]
            bx = [(x0 - hx0) * sc0 + pad, (y0 - hy0) * sc0 + pad, (x1 - hx0) * sc0 + pad, (y1 - hy0) * sc0 + pad]
            m = Image.new("L", (sp.width + 2 * pad, sp.height + 2 * pad), 0)
            ImageDraw.Draw(m).rounded_rectangle((bx[0] - le, bx[1] - le * 0.6, bx[2] + le, bx[3] + le * 0.6), int(le), fill=118 if d.get("chu_sang", True) else 150)
            m = m.filter(ImageFilter.GaussianBlur(max(6, le * 0.55)))
            nen = Image.new("RGBA", m.size, (8, 8, 12, 255) if d.get("chu_sang", True) else (250, 248, 244, 255)); nen.putalpha(m)
            self._lot[khoa] = nen
        o = self._lot[khoa].copy(); o.alpha_composite(sp, (pad, pad)); return o  # nới khung đều 4 phía: tâm không đổi

    def ve_gr_goc(self, img, g, t, bc, mat_z):
        """Graphic gốc của bộ phong cách: giữ thiết kế + chuyển động bên trong của anh/chị,
        lõi chỉ chọn chỗ (né mặt), thêm kiểu vào 3D, thở, ánh sáng quét, bóng."""
        a, b = g["tu_out"], g["den_out"]; d = self.mg.ds[g["id"]]
        sp, (cx, cy) = self.mg.khung(g, t)
        x, y, sc0, _ = self.cho(g, bc)
        if abs(sc0 - 1) > 0.001: sp = sp.resize((max(1, int(sp.width * sc0)), max(1, int(sp.height * sc0))), Image.BILINEAR)
        if d.get("tran") and g["mau"] in self.CHU_NOI and not g["sau"]: sp = self.lot_nen(sp, g, d, sc0)
        s_ = self.k.s if self.k.doc else 0.9
        p = (t - a) / max(0.05, g["tg_vao"]); dx = dy = 0.0
        if p < 1: sp, dx, dy = cd.vao(g["vao_k"], sp, p, s_, g["id"])
        elif self.ho.get("tho", True) and not g["sau"] and not g.get("rong"): dx, dy = cd.tho(t - a, s_, g["id"])
        if b - t < g["tg_ra"] and b < self.k.tong:
            sp, dx2, dy2 = cd.ra(g["ra_k"], sp, 1 - (b - t) / g["tg_ra"], s_, g["id"]); dx += dx2; dy += dy2
        sp = self.lam_dep(sp, g, t)
        ghep_an_toan(img, sp, x + dx - sp.width / 2, y + dy - sp.height / 2)

    # ---------------- 1 khung ----------------
    def khung(self, i, f_nen):
        k = self.k; W, H = k.W, k.H; t = i / k.fps
        bc = self.bo_cuc(t); kieu = bc.get("kieu", "thuong") if bc else "thuong"
        z = self.zoom(t); fz = self.ap_zoom(f_nen, z); mat_z = self.mat_sau_zoom(z)
        br_full = [b for b in self.br if b["tu_out"] <= t < b["den_out"] and b.get("kieu") == "full"]
        br_sau = [b for b in self.br if b["tu_out"] <= t < b["den_out"] and b.get("kieu") == "sau-nguoi"]
        br_the = [b for b in self.br if b["tu_out"] <= t < b["den_out"] and b.get("kieu") in ("the", None)]
        can_mn = (kieu == "nen-thay" or br_sau or any(g["sau"] and g["tu_out"] <= t <= g["den_out"] for g in self.gr)) and self.tn and self.tn.cach != "khong"
        mn = self.tn.mat_na(fz) if can_mn else None

        if kieu == "tron-goc" or kieu == "chia-doi":
            img = self.nen(bc, t, f_nen)
        elif kieu == "nen-thay" and mn is not None:
            img = self.nen(bc, t, f_nen)
        else:
            img = Image.fromarray(fz).convert("RGBA")
        if br_sau and mn is not None:
            b = br_sau[-1]; img = Image.fromarray(b["doc"].khung(t)).convert("RGBA")
        # lớp sau người
        if any(g["sau"] for g in self.gr):
            self.ve_gr(img, t, True, bc, mat_z)
        if (kieu == "nen-thay" or br_sau or any(g["sau"] and g["tu_out"] <= t <= g["den_out"] for g in self.gr)) and kieu not in ("tron-goc", "chia-doi"):
            if mn is not None:
                nguoi = Image.fromarray(fz).convert("RGBA"); nguoi.putalpha(Image.fromarray((mn * 255).astype(np.uint8)))
                img.alpha_composite(nguoi)
            elif kieu == "thuong":
                pass
        if kieu == "chia-doi":
            m = self.mat; cy = (m[1] + m[3]) / 2
            y0 = int(min(max(0, cy - 220), H - H / 2)); duoi = Image.fromarray(f_nen).crop((0, y0, W, y0 + H // 2))
            img.paste(duoi, (0, H // 2))
        if br_full:
            img = Image.fromarray(br_full[-1]["doc"].khung(t)).convert("RGBA")
        gr_full = [g for g in self.gr if self.mg.full(g) and g["tu_out"] <= t < min(g["den_out"], k.tong)]
        if gr_full:  # graphic gốc toàn màn hình (graphic break): thay khung, giọng vẫn chạy
            img = self.mg.khung_full(gr_full[-1], t).convert("RGBA")
            if kieu == "tron-goc" and bc is not None:
                self.cho_tron(bc); thu = getattr(self, "_thu", {}).get(round(bc["tu_out"], 3))
                if thu: img = self.the_thu(img, *thu)
        for b in br_the:
            fr = Image.fromarray(b["doc"].khung(t)); p = ease_out(kep((t - b["tu_out"]) / 0.3))
            card = Image.new("RGBA", (fr.width + 16, fr.height + 16), (255, 255, 255, 255)); card = bo_tron(card, 36)
            card.alpha_composite(bo_tron(fr, 28), (8, 8))
            y_top, y_bot = self.vung_noi_dung(bc)
            vt = b.get("vi_tri", "tren"); cy = y_top + card.height / 2 if vt == "tren" else (y_bot - card.height / 2 if vt == "duoi" else (y_top + y_bot) / 2)
            cx, cy, scb = (W / 2, cy, 1.0) if kieu in ("tron-goc", "chia-doi") else self.ne_mat(W / 2, cy, card.width, card.height, mat_z)[:3]
            if scb < 0.999: card = card.resize((int(card.width * scb), int(card.height * scb)), Image.BILINEAR)
            if t > b["den_out"] - 0.2: card.putalpha(card.getchannel("A").point(lambda v: int(v * kep((b["den_out"] - t) / 0.2))))
            ghep_an_toan(img, card, cx - card.width / 2 + (1 - p) * W, cy - card.height / 2)
        if kieu == "tron-goc":
            self.ve_tron(img, f_nen, bc, t)
        self.ve_gr(img, t, False, bc, mat_z)
        for T, kieu in self.chuyen:
            h = cd.TG_CHUYEN.get(kieu, .16)
            if abs(t - T) < h:
                mau = k.pc.mau("mau_chinh") if kieu == "nhuom" else (255, 255, 255)
                img = Image.fromarray(cd.chuyen_canh(kieu, np.asarray(img.convert("RGB")), (t - T) / h, mau)).convert("RGBA")
                break
        if t < k.loi_out and not self.bo_lop:
            self.ve_phu_de(img, t)
        out = img.convert("RGB")
        dm = min(1.8, k.ket + 0.2) if k.ket > 0 else 0  # tối dần mềm, bắt đầu ngay sau câu cuối
        if dm and t > k.tong - dm:
            mau = (0, 0, 0) if self.mo_ve() == "den" else (255, 255, 255)
            p = kep((k.tong - t) / dm); p = p * p * (3 - 2 * p)
            out = Image.blend(Image.new("RGB", (W, H), mau), out, p)
        return out

    def mo_ve(self):
        return self.k.mo_ve

    def nen(self, bc, t, f_goc):
        nen = bc.get("nen") or self.k.pc.d.get("nen", "soc")
        if "br" in bc:
            fr = bc["br"].khung(t); im = Image.new("RGBA", (self.k.W, self.k.H), (0, 0, 0, 255))
            im.paste(Image.fromarray(fr), (0, 0)); return im
        if str(nen).startswith("anh:"):
            return ve_nen("anh", self.k.pc, self.k.W, self.k.H, t, anh=self.k.duong(nen[4:]))
        return ve_nen(nen, self.k.pc, self.k.W, self.k.H, t, khung=f_goc)


# ======================================================================
def bao_nhac(k, giong, N, nh):
    """Đường âm lượng nhạc nền: hạ nhẹ khi đang nói, lên lại khi ngừng >= 0,6 s, mở đầu vào 0,5 s;
    hết lời thì nhạc lên nhẹ rồi nhỏ dần đến đúng lúc hình tối hẳn."""
    hop = int(0.05 * SR); n = N // hop + 1; th = np.arange(n) * 0.05
    g = giong[:, 0] if giong.ndim > 1 else giong
    g = np.concatenate([g[:n * hop], np.zeros(max(0, n * hop - len(g)), np.float32)])
    rms = np.sqrt((g.reshape(n, hop) ** 2).mean(1))
    co = rms[rms > 1e-5]
    noi = rms > (np.percentile(co, 90) * 10 ** (-26 / 20) if len(co) else 1)
    i = 0
    while i < n:  # khoảng lặng ngắn (< 0,6 s) vẫn tính là đang nói
        if not noi[i]:
            j = i
            while j < n and not noi[j]: j += 1
            if 0 < i and j < n and (j - i) * 0.05 < 0.6: noi[i:j] = True
            i = j
        else: i += 1
    duc = 10 ** (-float(nh.get("ha_khi_noi", 3.5)) / 20)
    muc = np.where(noi, duc, 1.0).astype(np.float32)
    L, T = k.loi_out, k.tong
    muc[th >= L] = 10 ** (float(nh.get("len_khi_ket", 2)) / 20) if k.ket > 0 else 1.0
    w = np.ones(7) / 7; muc = np.convolve(np.pad(muc, 3, mode="edge"), w, "valid")  # lên xuống mượt ~0,35 s
    muc *= np.clip(th / 0.5, 0, 1)
    if k.ket > 0:
        giu = L + min(0.5, k.ket * 0.25); x = np.clip((th - giu) / max(0.3, T - giu), 0, 1)
    else:
        x = np.clip((th - (L - 0.3)) / max(0.3, T + 0.1 - (L - 0.3)), 0, 1)
    muc *= 0.5 * (1 + np.cos(np.pi * x))
    return np.interp(np.arange(N) / SR, th, muc).astype(np.float32)


def gioi_han(mix, tran=0.89):
    """Chặn đỉnh từng đoạn ngắn (thay cho hạ nhỏ cả bài khi có 1 tiếng động to)."""
    b = int(0.01 * SR); n = (len(mix) + b - 1) // b
    x = np.abs(np.pad(mix, ((0, n * b - len(mix)), (0, 0)))).max(1).reshape(n, b).max(1)
    gg = np.minimum(1.0, tran / np.maximum(x, 1e-9))
    if gg.min() >= 1.0: return mix
    gg = np.min(np.stack([np.roll(gg, s) for s in range(-3, 4)]), 0)  # đón trước/nhả sau 30 ms
    gg = np.convolve(np.pad(gg, 2, mode="edge"), np.ones(5) / 5, "valid")
    gg = np.minimum(gg, np.min(np.stack([np.roll(gg, s) for s in range(-1, 2)]), 0))
    return mix * np.repeat(gg, b)[:len(mix), None]


def them_sfx_lien_tuc(k, td, ev):
    """Tiếng động liên tục: zoom, B-roll toàn màn hình, vào đoạn kết, vút lên trước lời kêu gọi;
    đoạn nào > 4 s không có tiếng thì thêm tiếng nhẹ ở đầu câu phụ đề."""
    for (a, za), (b, zb) in zip(td.zk, td.zk[1:]):
        if zb - za >= 0.03 and a < k.loi_out - 0.3: ev.append(("vut", a + 0.05, -9))
    for b in td.br:
        if b.get("kieu") == "full":
            ev.append(("vut-sau", b["tu_out"], -4))
            if b["den_out"] < k.loi_out - 0.3: ev.append(("vut", b["den_out"], -8))
    for g in td.gr:
        if g["mau"] == "nut-cta" and g["tu_out"] > 1.5: ev.append(("tang", g["tu_out"], -8))
    if k.ket > 0: ev.append(("vut-sau", k.loi_out + 0.05, -7))
    if k.kh.get("sfx_lap_cho_trong", True):
        moc = sorted(t for _, t, _ in ev if 0 <= t <= k.loi_out)
        cau = [st for st, _, _ in td.phu_de]
        bien = [0.4] + moc + [k.loi_out - 0.3]; luan = 0
        for a, b in zip(bien, bien[1:]):
            if b - a <= 4.0: continue
            last = a
            for st in cau:
                if st - last >= 2.5 and b - st >= 1.5:
                    ev.append((("vut", "pop")[luan % 2], st, -11)); luan += 1; last = st
    return ev


def tron_am(k, td, tam, tach=False):
    """tach=True (xuất lớp): ghi thêm nhac.wav, sfx.json (từng tiếng: tệp, giây, độ lớn) để Trình dựng sửa từng lớp."""
    giong = doc_am(os.path.join(tam, "giong.wav"))
    N = int((k.tong + 0.1) * SR); mix = np.zeros((N, 2), np.float32); mix[:min(N, len(giong))] += giong[:N]
    nh = k.kh.get("nhac", {"file": "kien-thuc", "muc": -12})
    if nh and nh.get("file"):
        f = nh["file"]; f = os.path.join(ASSETS, "nhac", NHAC[f]) if f in NHAC else k.duong(f)
        if not os.path.exists(f):  # tên bài trong kho nhạc 94 bài (assets/nhac/kho-nhac.json): tự tìm / tải
            import nhac as kho_nhac
            f = kho_nhac.lay(nh["file"]) or os.path.join(ASSETS, "nhac", NHAC["kien-thuc"])
        lu = do_loudness(f, t=60)["lufs"] or -14
        muc_giong = k.kh.get("giong", {}).get("lufs", -14)
        g = 10 ** ((muc_giong + nh.get("muc", -18) - lu) / 20)
        m = doc_am(f, ss=nh.get("bat_dau", 0))
        if len(m) == 0: print("! không đọc được nhạc", f)
        else:
            while len(m) < N:  # nối vòng có hòa âm 1.5 s
                xf = int(1.5 * SR); w = np.linspace(0, 1, xf)[:, None]
                m = np.concatenate([m[:-xf], m[-xf:] * (1 - w) + m[:xf] * w, m[xf:]])
            m = m[:N] * g; env = bao_nhac(k, giong, N, nh)
            mix += m * env[:, None]
            if tach: ghi_wav(os.path.join(tam, "nhac.wav"), np.clip(m * env[:, None], -1, 1))
    # SFX — ưu tiên KHO chọn lọc (assets/sfx/kho.json): canh "đỉnh" tiếng trùng lúc graphic chạm chỗ
    kho = doc_json(os.path.join(ASSETS, "sfx", "kho.json"))["sfx"] if os.path.exists(os.path.join(ASSETS, "sfx", "kho.json")) else {}
    nhom = {}
    for ten_, v in kho.items(): nhom.setdefault(v["nhom"], []).append(ten_)
    ev = []  # (tên/nhóm, giây chạm, dB)
    for g in td.gr:
        if g.get("sfx") is False: continue
        ten = g.get("sfx") or (g["sfx_k"] if nhom else SFX_MAC_DINH.get(g["mau"]))
        cham = g["tu_out"] + g["tg_vao"] * cd.CHAM.get(g["vao_k"], .3)
        if ten: ev.append((ten, cham, g.get("sfx_db", 0)))
        con = g.get("sfx_con", (cd.SFX_CON if nhom else SFX_CON).get(g["mau"]))
        if con:
            for m_ in g["nd"].get("muc", []) + g["nd"].get("moc", []):
                if isinstance(m_, dict) and m_.get("tu") is not None: ev.append((con, m_["tu"] + .08, -3))
        if g["mau"] == "checklist" and g["nd"].get("doi_tu") is not None: ev.append(("thanh-cong" if nhom else "dung", g["nd"]["doi_tu"], -4))
    for T, kieu in td.chuyen: ev.append((cd.SFX_CHUYEN.get(kieu, "vut-sau") if nhom else "vut-sau", T, -1))
    for b in td.br:
        if b.get("kieu") != "full": ev.append((b.get("sfx", "vut" if nhom else "vut-nhe"), b["tu_out"] + .15, -2))
    for s_ in k.kh.get("sfx_them", []): ev.append((s_["ten"], k.O(s_["tu"]), s_.get("db", 0)))
    if nhom: them_sfx_lien_tuc(k, td, ev)
    ev.sort(key=lambda x: x[1]); dem = {}; cuoi = {}; ds_sfx = []
    CU_SANG_KHO = {"vut-nhe": "vut", "pop-vut": "vut", "dap-manh": "dap", "bam-chuot": "click", "ting-lap-lanh": "lap-lanh",
                   "phep-mau": "lap-lanh", "xu": "tien", "sai": "canh-bao", "chup-anh": "chup", "ve-but": "giay",
                   "chuyen-mo": "vut-sau", "dung": "thanh-cong", "ket-follow": "ting"}
    for ten, t, db in ev:
        if nhom and ten in CU_SANG_KHO and ten not in kho: ten = CU_SANG_KHO[ten]
        if ten in nhom:  # xoay vòng trong nhóm, không lặp tiếng vừa dùng
            ds = nhom[ten]; dem[ten] = dem.get(ten, -1) + 1; ten = ds[dem[ten] % len(ds)]
        if ten in kho:
            if cuoi.get(ten, -9) > t - 0.12: continue  # 2 tiếng giống nhau quá sát: bỏ bớt
            cuoi[ten] = t
            p = os.path.join(ASSETS, "sfx", "kho", ten + ".wav"); a = doc_am(p)
            if not len(a): continue
            a = a * 10 ** ((db + k.kh.get("sfx_muc", 0)) / 20); t0 = t - kho[ten]["dinh"]
        else:
            bien = XOAY_SFX.get(ten, [ten]); dem[ten] = dem.get(ten, -1) + 1; ten2 = bien[dem[ten] % len(bien)]
            p = os.path.join(ASSETS, "sfx", ten2 + ".wav") if not os.path.exists(str(ten2)) else ten2
            if not os.path.exists(p): print("! thiếu SFX", ten2); continue
            a = doc_am(p); pk = np.abs(a).max() if len(a) else 0
            if pk <= 0: continue
            a = a / pk * 10 ** ((-14 + db + k.kh.get("sfx_muc", 0)) / 20); t0 = t
        if tach: ds_sfx.append({"tep": p, "t": round(t0, 3), "cat": round(max(0.0, -t0), 3), "gain": round(float(np.abs(a).max() / max(1e-6, np.abs(doc_am(p)).max())), 3) if len(a) else 1, "dai": round(len(a) / SR, 3)})
        if t0 < 0: a = a[int(-t0 * SR):]; t0 = 0
        i0 = int(t0 * SR); i1 = min(N, i0 + len(a))
        if i0 < N: mix[i0:i1] += a[:i1 - i0]
    pk = np.abs(mix).max()
    if not tach:
        mix = gioi_han(mix)
        tg = sorted(t for _, t, _ in ev if 0 <= t <= k.loi_out)
        trong = max([b - a for a, b in zip([0.0] + tg, tg + [k.loi_out])] or [0])
        print(f"   Tiếng động: {len(ds_sfx) if tach else len(tg)} tiếng, khoảng trống dài nhất {trong:.1f} giây", flush=True)
    elif pk > 0.89: mix *= 0.89 / pk
    if tach:
        ghi_json(os.path.join(tam, "sfx.json"), {"he_so": round(float(min(1.0, 0.89 / pk)) if pk > 0 else 1.0, 4), "ds": ds_sfx}); return
    ghi_wav(os.path.join(tam, "tron.wav"), mix)


# ======================================================================
def nguon_khung(k, tam, tu_khung):
    """Sinh khung nền theo thứ tự, bắt đầu từ khung tu_khung."""
    so_nen = int(round(k.loi_out * k.fps)); t0 = tu_khung / k.fps; last = None
    if tu_khung < so_nen:
        for f in doc_khung(os.path.join(tam, "nen.mov"), k.W, k.H, ss=t0 if tu_khung else None):
            last = f; yield f
    ket = os.path.join(tam, "ket.mov")
    if os.path.exists(ket):
        ss = max(0.0, t0 - k.loi_out) if tu_khung >= so_nen else None
        for f in doc_khung(ket, k.W, k.H, ss=ss):
            last = f; yield f
    if last is None:
        for f in doc_khung(os.path.join(tam, "nen.mov"), k.W, k.H, ss=max(0, k.loi_out - 0.2)):
            last = f
    while True:
        yield last


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--du-an", required=True); ap.add_argument("--ke-hoach")
    ap.add_argument("--xem"); ap.add_argument("--huong-dan", action="store_true", help="vẽ vạch vùng an toàn + khung mặt lên ảnh xem")
    ap.add_argument("--giay-toi-da", type=float, default=0); ap.add_argument("--lam-lai", action="store_true")
    ap.add_argument("--ra")
    x = ap.parse_args()
    du_an = os.path.abspath(x.du_an); kh_path = x.ke_hoach or os.path.join(du_an, "ke-hoach.json")
    k = KeHoach(du_an, kh_path); tam = os.path.join(du_an, "tam"); os.makedirs(tam, exist_ok=True)
    td_path = os.path.join(tam, "tien-do.json")
    td_cu = doc_json(td_path) if os.path.exists(td_path) else {}
    khoa_cat = json.loads(json.dumps([k.giu, k.toc, k.kh.get("giong"), k.ket, k.fps, k.W]))
    can_nen = x.lam_lai or not os.path.exists(os.path.join(tam, "nen.mov")) or td_cu.get("cat") != khoa_cat
    t_bat_dau = time.time()
    if can_nen:
        for f in glob.glob(os.path.join(tam, "*")):
            if os.path.isfile(f) and not f.endswith("mat.json"): os.remove(f)
        if os.path.exists(os.path.join(tam, "mat.json")) and x.lam_lai: os.remove(os.path.join(tam, "mat.json"))
        print("1/3 Cắt, tăng tốc, xử lý giọng…", flush=True); dung_nen(k, tam)
        td_cu = {"cat": khoa_cat}; ghi_json(td_path, td_cu)
    td = TrinhDung(k, tam)
    print(f"Thành phẩm dự kiến: {k.tong:.2f} giây, {k.so_khung} khung {k.W}x{k.H}@{k.fps}. Tách chủ thể: {td.tn.cach if td.tn else 'không cần'}. Mặt: {td.mat}", flush=True)

    if x.xem:
        thu = os.path.join(du_an, "xem"); os.makedirs(thu, exist_ok=True)
        for s in x.xem.split(","):
            t = float(s); i = int(t * k.fps)
            f = next(nguon_khung(k, tam, i)); img = td.khung(i, f)
            if x.huong_dan:
                d = ImageDraw.Draw(img); W, H = k.W, k.H
                if k.doc: d.line((0, 250, W, 250), fill=(0, 255, 255), width=3); d.line((0, H - 400, W, H - 400), fill=(0, 255, 255), width=3); d.line((W - 140, 0, W - 140, H), fill=(0, 255, 255), width=3)
                bc = td.bo_cuc(t)
                if not bc or bc.get("kieu") in ("thuong", "nen-thay"):
                    m = td.mat_sau_zoom(td.zoom(t)); d.rectangle(m, outline=(255, 255, 0), width=4)
            p = os.path.join(thu, f"xem_{t:06.2f}.jpg"); img.save(p, quality=88); print("ảnh xem:", p)
        return

    # dựng âm thanh một lần
    if not os.path.exists(os.path.join(tam, "tron.wav")) or td_cu.get("ma_am") != k.ma:
        print("2/3 Trộn giọng + nhạc + hiệu ứng âm thanh…", flush=True); tron_am(k, td, tam); td_cu["ma_am"] = k.ma
    if td_cu.get("ma") != k.ma:
        for f in glob.glob(os.path.join(tam, "phan_*.mp4")): os.remove(f)
        td_cu.update(ma=k.ma, xong=0, phan=[])
    ghi_json(td_path, td_cu)
    i = td_cu.get("xong", 0)
    if i < k.so_khung:
        print(f"3/3 Dựng khung {i}/{k.so_khung}…", flush=True)
        ten_phan = os.path.join(tam, f"phan_{len(td_cu['phan']):03d}.mp4")
        enc = subprocess.Popen([ffmpeg(), "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{k.W}x{k.H}", "-r", str(k.fps), "-i", "-"]
                               + tham_so_video(17) + [ten_phan], stdin=subprocess.PIPE)
        nguon = nguon_khung(k, tam, i); dau = i
        while i < k.so_khung:
            enc.stdin.write(td.khung(i, next(nguon)).tobytes()); i += 1
            if i % 50 == 0: print(f"   khung {i}/{k.so_khung}", flush=True)
            if x.giay_toi_da and time.time() - t_bat_dau > x.giay_toi_da: break
        enc.stdin.close(); enc.wait()
        td_cu["phan"].append(os.path.basename(ten_phan)); td_cu["xong"] = i; ghi_json(td_path, td_cu)
        if i < k.so_khung:
            print(f"CHƯA XONG: {i}/{k.so_khung} khung ({100 * i / k.so_khung:.0f}%). Chạy lại đúng lệnh này để dựng tiếp."); return
    ra = x.ra or os.path.join(du_an, "xuat", f"thanh-pham_{k.W}x{k.H}.mp4"); os.makedirs(os.path.dirname(ra), exist_ok=True)
    ds = os.path.join(tam, "ds.txt")
    open(ds, "w").write("".join(f"file '{os.path.join(tam, p)}'\n" for p in td_cu["phan"]))
    chay([ffmpeg(), "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", ds, "-i", os.path.join(tam, "tron.wav"), "-map", "0:v", "-map", "1:a",
          "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", "-shortest", ra])
    print(f"XONG: {ra} ({os.path.getsize(ra) / 1e6:.1f} MB, {k.tong:.2f} giây)")


if __name__ == "__main__":
    main()
