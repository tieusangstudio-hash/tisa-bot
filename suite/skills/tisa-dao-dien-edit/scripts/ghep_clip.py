#!/usr/bin/env python3
"""Dạng 2 – CLIP GHÉP: nối nhiều clip (mỗi clip lấy đoạn A–B đẹp nhất) thành 1 video gốc, rồi dựng tiếp bằng dung.py.

  python ghep_clip.py --du-an DU_AN --ds DU_AN/ds-clip.json [--khung doc|ngang] [--chuyen 0.25]
ds-clip.json:  [{"file": "clip/1.mp4", "a": 0.8, "b": 4.2}, {"file": "clip/2.mov", "a": 1.0, "b": 3.5, "chuyen": "mo"}, ...]
  chuyen (cảnh vào): "cat" (cắt thẳng) | "mo" (hòa tan) | "trai" / "phai" (lướt)  — mặc định "mo" nếu --chuyen > 0
Ra: DU_AN/nguon/ghep.mp4 (luôn có rãnh tiếng; clip không tiếng được thêm tiếng câm) + DU_AN/nguon/ghep-moc.json (mốc từng clip trên video ghép).
Gợi ý A–B: python ghep_clip.py --goi-y clip.mp4  (in đoạn ổn định, ít rung nhất)
"""
import argparse, json, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import chay, doc_json, doc_khung, ffmpeg, ghi_json, tham_so_video, thong_tin  # noqa: E402


def goi_y(p):
    info = thong_tin(p); f = [x.astype(np.int16) for x in doc_khung(p, 64, int(64 * info["cao"] / max(1, info["rong"])), fps=10)]
    d = np.array([np.abs(f[i] - f[i - 1]).mean() for i in range(1, len(f))])
    net = np.array([np.var(np.diff(x.mean(2), axis=1)) for x in f[1:]])
    if len(d) < 15:
        print(json.dumps({"a": 0.0, "b": info["thoi_luong"]})); return
    w = 20; diem = []
    for i in range(0, len(d) - w):
        rung = d[i:i + w].std(); nh = net[i:i + w].mean(); diem.append((rung / (nh ** 0.5 + 1e-6), i))
    _, i = min(diem)
    print(json.dumps({"a": round(max(0.3, i / 10), 2), "b": round(min(info["thoi_luong"] - 0.2, (i + w) / 10 + 1.5), 2),
                      "ghi_chu": "đoạn chuyển động đều + nét nhất; vẫn phải xem ảnh khung để xác nhận"}, ensure_ascii=False))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--du-an"); ap.add_argument("--ds"); ap.add_argument("--khung", default="doc")
    ap.add_argument("--chuyen", type=float, default=0.25); ap.add_argument("--fps", type=int, default=30); ap.add_argument("--goi-y")
    x = ap.parse_args()
    if x.goi_y:
        return goi_y(x.goi_y)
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
    # nối có chuyển cảnh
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


if __name__ == "__main__":
    main()
