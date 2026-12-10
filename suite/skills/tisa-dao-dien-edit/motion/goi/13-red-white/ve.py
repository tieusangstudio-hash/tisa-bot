#!/usr/bin/env python3
"""Vẽ graphic gốc bộ Đỏ–Trắng (engine.py, Pillow) theo cùng hợp đồng với motion/ve.mjs.
    python ve.py viec.json
viec.json: [{"goi","props","w","h","fps","giay","ra"}]; props = {"templateId": "M01".."M18", label/title/subtitle/items/number,
            "transparent": bool, "hien": [giây xuất hiện của từng mục, tính từ đầu graphic] (tùy)}
Ra: ra/k0000.png… (RGBA) + ra/xong.json.
engine.py vốn thiết kế khổ dọc 1080×1920 (cỡ chữ theo chiều ngang, vị trí theo chiều dọc). Khổ ngang:
vẽ trên khung ảo dọc (cỡ chữ theo chiều cao khung ra) rồi cắt phần nội dung, đặt vào khung ngang.
"""
import json, math, os, shutil, sys
from multiprocessing import Pool
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import engine as E  # noqa: E402
import mau_them as MT  # noqa: E402  (thêm M19–M39 vào E.TEMPLATES + bọc E.frame, phải nạp trước KIEU)

_progress_goc = E.progress
_init_goc = E.Canvas.__init__
_S = None          # cỡ ép cho Canvas (khung ảo khổ ngang)
_DOI_TRE = {}      # độ trễ mặc định của engine -> độ trễ theo lời nói


def _progress(t, delay=0, length=.24):
    return _progress_goc(t, _DOI_TRE.get(round(delay, 3), delay), length)


def _init(self, w, h, t, duration):
    _init_goc(self, w, h, t, duration)
    if _S: self.s = _S


E.progress = _progress
E.Canvas.__init__ = _init

KIEU = {r[0]: (r[2], r[3]) for r in E.TEMPLATES}


def _tre_mac_dinh(kieu, i):
    """Độ trễ engine dùng cho mục i (khóa phải trùng engine.py)."""
    if kieu == "checklist": return [.2 + i * .13]
    if kieu == "comparison": return [.2 + i * .15, .3 + i * .15]
    if kieu == "portfolio": return [.2 + i * .09, .3 + i * .09]
    return []


def _bang_tre(props):
    kieu = KIEU[props["templateId"]][0]; bang = {}
    for i, h in enumerate(props.get("hien") or []):
        if h is None: continue
        for j, d in enumerate(_tre_mac_dinh(kieu, i)):
            bang[round(d, 3)] = max(0.0, float(h)) + j * .1
    return bang


def _chuan(props):
    """Không để chữ mẫu của engine lọt vào video: trường thiếu = rỗng."""
    p = {"label": "", "title": "", "subtitle": ""}
    giu = ("transparent", "templateId") if _tu_co(props) else ("transparent", "hien", "templateId")  # mẫu thêm cần 'hien'
    p.update({k: v for k, v in props.items() if k not in giu})
    if KIEU[props["templateId"]][0] in ("carousel", "checklist", "comparison", "portfolio"): p.setdefault("items", [])
    return p


def _tu_co(props):
    """Mẫu thêm (mau_them.py) và bản phủ nhỏ tự co theo khổ ra: vẽ thẳng, không qua khung ảo dọc."""
    return props.get("templateId") in MT.TU_CO or bool(props.get("compact"))


def _khung_ao(v):
    """Khung vẽ ảo cho khổ ngang: dọc 3:4 (rộng hơn 9:16 để chữ có chỗ), cỡ chữ = chiều cao ra / 1080."""
    k = v["h"] / 1080.0
    return int(round(1440 * k)) // 2 * 2, int(round(1920 * k)) // 2 * 2, k


def _ve_noi_dung(v, t):
    props = v["props"]; tpl = props["templateId"]
    return E.frame(tpl, t, v["giay"], v["_vw"], v["_vh"], _chuan(props), True)


def _nen(v):
    kieu, overlay = KIEU[v["props"]["templateId"]]
    return E.background(v["w"], v["h"], "dark" if overlay else ("grid" if kieu == "hero" else "paper"))


def _mot_khung(arg):
    global _S, _DOI_TRE
    v, i = arg
    t = i / v["fps"]; _DOI_TRE = v["_tre"]
    props = v["props"]; tsp = props.get("transparent", KIEU[props["templateId"]][1])
    if not v["_ngang"]:
        _S = None
        im = E.frame(props["templateId"], t, v["giay"], v["w"], v["h"], _chuan(props), bool(tsp))
    else:
        _S = v["_k"]
        nd = _ve_noi_dung(v, t)
        x0, y0, x1, y1 = v["_hop"]; f = v["_f"]
        nd = nd.crop((x0, y0, x1, y1))
        if f != 1: nd = nd.resize((max(1, round(nd.width * f)), max(1, round(nd.height * f))), Image.Resampling.LANCZOS)
        im = _nen(v).copy() if not tsp else Image.new("RGBA", (v["w"], v["h"]))
        im.alpha_composite(nd, tuple(v["_dat"]))
    im.save(os.path.join(v["ra"], f"k{i:04d}.png"), compress_level=1)
    return i


def _chuan_bi(v):
    v = dict(v); v["fps"] = v.get("fps") or 30
    v["n"] = max(1, int(round(v["giay"] * v["fps"])))
    v["_tre"] = _bang_tre(v["props"]); v["_ngang"] = v["w"] >= v["h"] and not _tu_co(v["props"])
    if v["_ngang"]:
        global _S, _DOI_TRE
        vw, vh, k = _khung_ao(v); v["_vw"], v["_vh"], v["_k"] = vw, vh, k
        _S = k; _DOI_TRE = v["_tre"]
        hop = None
        for f in (.12, .25, .4, .55, .7, .85, .97):  # khung bao chung để nội dung không nhảy
            a = _ve_noi_dung(v, f * v["giay"]).getchannel("A").point(lambda x: 255 if x > 6 else 0).getbbox()
            if a: hop = a if hop is None else (min(hop[0], a[0]), min(hop[1], a[1]), max(hop[2], a[2]), max(hop[3], a[3]))
        hop = hop or (0, 0, vw, vh)
        bw, bh = hop[2] - hop[0], hop[3] - hop[1]
        full = not v["props"].get("transparent", KIEU[v["props"]["templateId"]][1])
        f = min(1.6 if full else 1.2, .9 * v["w"] / bw, .86 * v["h"] / bh)
        if KIEU[v["props"]["templateId"]][0] == "carousel":
            # thanh chữ trượt ngang qua mép màn hình: khung ảo rộng đúng bằng khung ra sau khi phóng
            v["_vw"] = vw = int(round(v["w"] / f)); hop = (0, hop[1], vw, hop[3]); bw = vw
        nw, nh = round(bw * f), round(bh * f)
        cy = v["h"] / 2 if full else min(v["h"] - nh / 2 - .05 * v["h"], max(nh / 2 + .05 * v["h"], (hop[1] + hop[3]) / 2 / vh * v["h"]))
        v["_hop"], v["_f"], v["_dat"] = list(hop), f, [round((v["w"] - nw) / 2), round(cy - nh / 2)]
    return v


def main():
    viec = json.load(open(sys.argv[1], encoding="utf-8"))
    viec = [_chuan_bi(v) for v in viec]
    for v in viec:
        shutil.rmtree(v["ra"], ignore_errors=True); os.makedirs(v["ra"], exist_ok=True)
    cv = [(v, i) for v in viec for i in range(v["n"])]
    with Pool(max(1, min(os.cpu_count() or 2, 10))) as pool:
        for _ in pool.imap_unordered(_mot_khung, cv, chunksize=4): pass
    for v in viec:
        json.dump({"so_khung": v["n"], "fps": v["fps"], "w": v["w"], "h": v["h"]}, open(os.path.join(v["ra"], "xong.json"), "w"))
        sys.stderr.write(f"  {v['goi']} {v['props'].get('templateId')}: {v['n']} khung\n")


if __name__ == "__main__":
    main()
