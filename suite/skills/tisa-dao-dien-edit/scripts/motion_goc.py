#!/usr/bin/env python3
"""Cầu nối MOTION GRAPHIC GỐC: dùng chính bộ graphic Remotion của từng phong cách (motion/goi/<bo>/).

Mỗi bộ có:
  motion/goi/<bo>/tisa.tsx  — đăng ký composition "TISA" (props của bộ + w/h/fps/giay)
  motion/goi/<bo>/khop.py   — hàm doi(mau, nd, ctx) đổi graphic chung của kế hoạch (tieu-de, checklist…)
                              sang graphic gốc của bộ; trả None nếu bộ không có mẫu hợp (lõi tự vẽ thay).
Kết quả doi(): {"props": {...}, "full": bool, "sfx": "nhóm kho" (tùy), "vi_tri": "goc"|"ke-hoach" (tùy)}

Bộ dựng gọi:
  mg = MotionGoc(k, tam); mg.chuan_bi(danh_sach_graphic)   # vẽ hàng loạt bằng node motion/ve.mjs, có lưu tạm
  mg.co(g) -> bool;  mg.khung(g, t) -> (ảnh RGBA đã cắt gọn, (cx, cy) vị trí gốc)  |  mg.khung_full(g, t) -> RGB
Thiếu Node/Remotion: chuan_bi() báo một dòng và bộ dựng tự quay về graphic vẽ bằng Python.
"""
import hashlib, importlib.util, json, os, shutil, subprocess
from functools import lru_cache
import numpy as np
from PIL import Image

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MOTION = os.path.join(GOC, "motion")


def ma_goi(bo):
    """Mã nguồn của một bộ (để biết khi nào phải vẽ lại)."""
    h = hashlib.md5()
    d = os.path.join(MOTION, "goi", bo)
    for root, _, files in sorted(os.walk(d)):
        if "public" in root.split(os.sep): continue
        for f in sorted(files):
            if f.endswith((".tsx", ".ts", ".py", ".json", ".css")):
                h.update(f.encode()); h.update(open(os.path.join(root, f), "rb").read())
    return h.hexdigest()[:10]


def tim_node():
    nha = os.path.expanduser("~/.tisa-dao-dien/node")
    for p in (os.environ.get("TISA_NODE"), shutil.which("node"), os.path.join(nha, "bin", "node"), os.path.join(nha, "node.exe"),
              os.path.expanduser("~/.local/bin/node"), "/opt/homebrew/bin/node", "/usr/local/bin/node"):
        if p and os.path.exists(p): return p
    return None


def nap_khop(bo):
    p = os.path.join(MOTION, "goi", bo, "khop.py")
    if not os.path.exists(p): return None
    sp = importlib.util.spec_from_file_location(f"khop_{bo.replace('-', '_')}", p)
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m


class MotionGoc:
    def __init__(self, k, tam):
        self.k = k; self.tam = tam
        self.bo = (k.pc.d.get("goi_goc") or "").strip()
        self.bat = bool(self.bo) and k.kh.get("graphic_goc", True) is not False
        self.ds = {}  # id graphic -> thông tin
        self.khop = None
        if self.bat:
            if not os.path.isdir(os.path.join(MOTION, "goi", self.bo)):
                print(f"! Không có bộ graphic gốc '{self.bo}', dùng graphic vẽ sẵn"); self.bat = False
            else:
                self.khop = nap_khop(self.bo)
                if self.khop is None: print(f"! Bộ '{self.bo}' chưa có khop.py, dùng graphic vẽ sẵn"); self.bat = False

    # ---------- vẽ hàng loạt ----------
    def chuan_bi(self, grs):
        if not self.bat: return
        k = self.k; viec = []; ma = ma_goi(self.bo)
        for g in grs:
            a, b = g["tu_out"], min(g["den_out"], k.tong)
            if a >= k.tong - 0.05: continue  # nằm ngoài đoạn dựng (vd demo cắt ngắn): không vẽ
            giay = round(max(1.2, b - a), 3)  # quá ngắn thì chuyển động gốc của mẫu không kịp chạy (một số mẫu lỗi)
            ctx = {"doc": k.doc, "W": k.W, "H": k.H, "giay": giay, "pc": k.pc.d,
                   "ms": (lambda x, a=a: int(round(max(0.0, (x - a)) * 1000))),
                   "mau_chinh": k.pc.d.get("mau_chinh"), "tren_broll": bool(g.get("tren_broll"))}
            try:
                r = self.khop.doi(g["mau"], g["nd"], ctx)
            except Exception as e:  # bộ khớp lỗi -> không làm hỏng cả video
                print(f"! khop {self.bo} lỗi với '{g['mau']}': {e}"); r = None
            if not r: continue
            if g.get("graphic_goc") is False: continue
            if r.get("full") and g.get("tren_broll") and not str(g["mau"]).startswith("goc:"):
                continue  # đang chiếu cảnh quay màn hình: dùng graphic phủ nhỏ thay cho bản phủ kín
            props = dict(r["props"]); props.setdefault("transparent", not r.get("full"))
            khoa = hashlib.md5(json.dumps([self.bo, ma, props, k.W, k.H, k.fps, giay], sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:14]
            thu = os.path.join(self.tam, "goc", khoa)
            self.ds[g["id"]] = {"dir": thu, "full": bool(r.get("full")), "sfx": r.get("sfx"), "vi_tri": r.get("vi_tri", "goc"),
                                "a": a, "giay": giay, "mau_goc": props.get("templateId") or props.get("id")}
            if not os.path.exists(os.path.join(thu, "xong.json")):
                viec.append({"goi": self.bo, "props": props, "w": k.W, "h": k.H, "fps": k.fps, "giay": giay, "ra": thu})
        if viec:
            ve_py = os.path.join(MOTION, "goi", self.bo, "ve.py")
            if os.path.exists(ve_py):  # bộ viết bằng Python (vd Red-White): cùng hợp đồng viec.json
                p = os.path.join(self.tam, "goc-viec.json"); os.makedirs(os.path.dirname(p), exist_ok=True)
                json.dump(viec, open(p, "w"), ensure_ascii=False)
                import sys as _s
                r = subprocess.run([_s.executable, ve_py, p], cwd=os.path.dirname(ve_py), capture_output=True, text=True)
                if r.returncode != 0:
                    print("! Vẽ graphic gốc lỗi (graphic nào thiếu sẽ dùng bản vẽ sẵn):\n" + (r.stderr or r.stdout)[-800:])
                viec = []
        if viec:
            node = tim_node()
            if not node or not os.path.isdir(os.path.join(MOTION, "node_modules", "remotion")):
                print("! Máy chưa có Node/Remotion (chạy: cd motion && npm install) — dùng graphic vẽ sẵn"); self.ds = {}; self.bat = False; return
            p = os.path.join(self.tam, "goc-viec.json"); os.makedirs(os.path.dirname(p), exist_ok=True)
            json.dump(viec, open(p, "w"), ensure_ascii=False)
            print(f"   vẽ {len(viec)} graphic gốc bộ {self.bo}…")
            r = subprocess.run([node, os.path.join(MOTION, "ve.mjs"), p], cwd=MOTION, capture_output=True, text=True)
            if r.returncode != 0:
                print("! Vẽ graphic gốc lỗi (graphic nào thiếu sẽ dùng bản vẽ sẵn):\n" + (r.stderr or r.stdout)[-800:])
            elif " lỗi" in (r.stderr or ""):
                print("\n".join(x for x in r.stderr.splitlines() if "!" in x or "lỗi" in x))
        for gid, d in list(self.ds.items()):
            if not os.path.exists(os.path.join(d["dir"], "xong.json")):
                print(f"! graphic #{gid} ({d.get('mau_goc')}) không vẽ được bằng bộ gốc -> dùng bản vẽ sẵn"); del self.ds[gid]; continue
            info = json.load(open(os.path.join(d["dir"], "xong.json")))
            d["n"] = info["so_khung"]; d["fps"] = info.get("fps", k.fps)
            if not d["full"]: d["hop"], d["hop_nd"] = self._do_hop(d)
        if self.ds: print(f"   graphic gốc: {len(self.ds)}/{len(grs)} graphic dùng bộ {self.bo}")

    def _do_hop(self, d):
        """Khung bao chung cho cả đoạn (để graphic không nhảy cỡ): hop = mọi điểm có hình,
        hop_nd = phần nội dung (bỏ lớp phủ tối mờ) dùng để né mặt."""
        n = d["n"]; mau = sorted(set([int(n * f) for f in (.1, .2, .3, .4, .5, .6, .7, .8, .9)] + [n - 1]))
        hop = None; dem = None; hop_nd = None
        for i in mau:
            a = np.asarray(Image.open(os.path.join(d["dir"], f"k{min(i, n - 1):04d}.png")).convert("RGBA"))
            al = a[..., 3]
            m1 = al > 8
            m2 = (al > 90) & (a[..., :3].max(2) > 45)
            ys, xs = np.nonzero(m1)
            if len(xs):
                bb = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]
                hop = bb if hop is None else [min(hop[0], bb[0]), min(hop[1], bb[1]), max(hop[2], bb[2]), max(hop[3], bb[3])]
            ys, xs = np.nonzero(m2)
            if len(xs):
                bb = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]
                hop_nd = bb if hop_nd is None else [min(hop_nd[0], bb[0]), min(hop_nd[1], bb[1]), max(hop_nd[2], bb[2]), max(hop_nd[3], bb[3])]
            dem = m2.astype(np.uint8) if dem is None else dem + m2
        hop = hop or [0, 0, self.k.W, self.k.H]
        # nội dung = điểm có hình ở >= 30% số khung mẫu: chữ/thẻ đứng yên thì giữ, vệt sáng quét / flash lướt qua thì bỏ,
        # để graphic không bị coi là cao kín màn hình rồi bị đẩy, thu nhỏ, bắt phụ đề ẩn sai
        nd = None
        if dem is not None:
            ys, xs = np.nonzero(dem >= max(2, int(np.ceil(0.3 * len(mau)))))
            if len(xs) > 100: nd = [xs.min(), ys.min(), xs.max() + 1, ys.max() + 1]
        nd = nd or hop_nd
        # chữ trần (không có thẻ nền đặc): đo ở khung đã đứng yên -> lõi lót một lớp nền mờ mềm sau chữ cho dễ đọc
        try:
            a = np.asarray(Image.open(os.path.join(d["dir"], f"k{min(int(n * 0.65), n - 1):04d}.png")).convert("RGBA"))
            x0, y0, x1, y1 = [int(v) for v in (nd or hop)]
            v = a[y0:y1, x0:x1]; al = v[..., 3]
            day = float((al > 200).mean()) if al.size else 1.0
            sang = float(v[..., :3][al > 200].mean()) if (al > 200).any() else 255.0
            d["tran"] = day < 0.42; d["chu_sang"] = sang > 120
        except Exception:
            d["tran"] = False
        nd = nd or hop
        return [int(x) for x in hop], [int(x) for x in nd]

    # ---------- đọc khung ----------
    def co(self, g):
        return g["id"] in self.ds

    def full(self, g):
        return g["id"] in self.ds and self.ds[g["id"]]["full"]

    def _i(self, d, t):
        return min(d["n"] - 1, max(0, int(round((t - d["a"]) * d["fps"]))))

    def khung(self, g, t):
        d = self.ds[g["id"]]; i = self._i(d, t)
        im = _doc_png(d["dir"], i)
        x0, y0, x1, y1 = d["hop"]
        return im.crop((x0, y0, x1, y1)), ((x0 + x1) / 2, (y0 + y1) / 2)

    def khung_full(self, g, t):
        d = self.ds[g["id"]]
        return _doc_png(d["dir"], self._i(d, t)).convert("RGB")


@lru_cache(maxsize=48)
def _doc_png(thu, i):
    return Image.open(os.path.join(thu, f"k{i:04d}.png")).convert("RGBA")
