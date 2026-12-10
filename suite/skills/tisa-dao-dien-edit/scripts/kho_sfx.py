#!/usr/bin/env python3
"""Dựng KHO SFX chọn lọc từ thư mục hiệu ứng âm thanh của người dùng.

    python kho_sfx.py --tu <thư mục wav gốc>          # mặc định: ~/TISABot/server/video/_kho/sfx

Làm gì: chọn những tiếng hợp với motion graphic (bỏ tiếng nấu ăn, tiếng dài lê thê),
cắt khoảng lặng đầu, cắt đuôi + fade, cân âm lượng theo RMS, đo "đỉnh" (lúc tiếng vang mạnh nhất)
để bộ dựng canh đỉnh trùng đúng khoảnh khắc graphic chạm chỗ.
Ra: assets/sfx/kho/<nhom>-<so>.wav + assets/sfx/kho.json
"""
import argparse, json, os, subprocess, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import ASSETS, SR, ffmpeg  # noqa: E402

# nhóm -> danh sách (số thứ tự file gốc, độ dài tối đa giây)
CHON = {
    "vut":        [(10, .5), (73, .5), (8, .7), (30, .7), (106, .45)],        # whoosh nhanh, nhẹ
    "vut-sau":    [(75, 1.0), (82, 1.3), (74, .6), (17, 1.0), (20, .5)],      # whoosh trầm, điện ảnh
    "pop":        [(28, .3), (92, .25), (5, .2), (58, .35)],
    "click":      [(2, .25), (29, .3), (67, .25), (69, .25)],
    "ting":       [(16, .8), (66, .45), (3, 1.0), (26, 1.2)],
    "lap-lanh":   [(13, 1.0), (59, 1.4), (55, 1.0), (43, .7)],
    "dap":        [(15, .8), (25, .9), (81, 1.1), (41, .35), (94, .45)],
    "dap-tram":   [(80, 1.4), (40, 1.8), (49, 2.0)],
    "glitch":     [(4, .6), (70, .7), (51, .7), (53, .9)],
    "cong-nghe":  [(47, .6), (71, .75), (72, 1.2), (96, .9)],
    "chup":       [(12, .25), (39, .28), (76, .45), (23, 1.2)],
    "go-phim":    [(68, .6), (9, 2.0)],
    "tang":       [(79, 1.4), (33, 1.2), (78, 1.1), (44, 2.2)],
    "thanh-cong": [(34, .9), (101, 1.0), (100, .65), (104, 1.5), (37, 1.2)],
    "canh-bao":   [(35, .6), (11, .4), (102, 1.2), (64, 1.0)],
    "tien":       [(1, .8), (99, .75)],
    "giay":       [(14, .55), (19, .6)],
    "dien-anh":   [(105, 1.45), (21, 1.6), (52, 1.6), (27, 1.4), (50, 1.2), (61, .7)],
    "chem":       [(31, .9), (62, .8), (48, .55)],
    "vui":        [(98, .75), (42, .6), (7, .9), (6, .95), (38, 1.1), (36, 1.4)],
    "film":       [(77, .65)],
}
# mức so với giọng (dB, sau khi cân RMS): whoosh/ click nhỏ, dấu ấn to hơn
MUC = {"vut": -3, "vut-sau": -2, "pop": -1, "click": -4, "ting": -3, "lap-lanh": -4, "dap": 0, "dap-tram": 0,
       "glitch": -3, "cong-nghe": -4, "chup": -3, "go-phim": -6, "tang": -4, "thanh-cong": -3, "canh-bao": -3,
       "tien": -2, "giay": -3, "dien-anh": -2, "chem": -3, "vui": -2, "film": -3}


def doc(p):
    r = subprocess.run([ffmpeg(), "-v", "error", "-i", p, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy()


def ghi(p, a):
    subprocess.run([ffmpeg(), "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s16le", p],
                   input=a.astype(np.float32).tobytes(), check=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tu", default=os.path.expanduser("~/TISABot/server/video/_kho/sfx"))
    a = ap.parse_args()
    goc = {int(f[:3]): os.path.join(a.tu, f) for f in os.listdir(a.tu) if f[:3].isdigit() and f.endswith(".wav")}
    ra = os.path.join(ASSETS, "sfx", "kho"); os.makedirs(ra, exist_ok=True)
    ds = {}
    for nhom, ls in CHON.items():
        for i, (so, dai) in enumerate(ls, 1):
            if so not in goc: print("! thiếu file gốc số", so); continue
            x = doc(goc[so]); m = np.abs(x).max(axis=1)
            if not len(m) or m.max() <= 0: continue
            on = int(np.argmax(m > m.max() * 0.04)); on = max(0, on - int(0.004 * SR))
            x = x[on:on + int(dai * SR)]
            fo = min(len(x) // 3, int(0.12 * SR))
            if fo > 0: x[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2
            x[:int(0.002 * SR)] *= np.linspace(0, 1, int(0.002 * SR))[:, None]
            mm = np.abs(x).max(axis=1); hop = int(0.02 * SR)
            env = np.array([mm[j:j + hop].max() for j in range(0, len(mm), hop)])
            dinh = float(np.argmax(env) * hop / SR)
            act = x[mm > mm.max() * 0.05]; rms = float(np.sqrt((act ** 2).mean())) if len(act) else 1e-3
            g = 10 ** ((-20 + MUC.get(nhom, -3)) / 20) / max(rms, 1e-4)
            pk = np.abs(x).max() * g
            if pk > 10 ** (-3 / 20): g *= 10 ** (-3 / 20) / pk
            x = x * g
            ten = f"{nhom}-{i}"; ghi(os.path.join(ra, ten + ".wav"), x)
            ds[ten] = {"nhom": nhom, "dinh": round(dinh, 3), "dai": round(len(x) / SR, 3), "goc": os.path.basename(goc[so])}
    json.dump({"ghi_chu": "SFX chọn lọc từ kho của người dùng. Mức đã cân sẵn: dung.py không cân lại theo đỉnh.",
               "quyen": "kho của chủ (chưa rõ giấy phép từng tiếng) — xác nhận trước khi phát hành gói cho người khác",
               "sfx": ds}, open(os.path.join(ASSETS, "sfx", "kho.json"), "w"), ensure_ascii=False, indent=1)
    print(f"Xong {len(ds)} tiếng -> {ra}")


if __name__ == "__main__":
    main()
