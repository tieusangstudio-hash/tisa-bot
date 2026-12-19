#!/usr/bin/env python3
"""Đo NHỊP (phách) của một bài nhạc, chỉ dùng numpy + ffmpeg.

  python nhip_nhac.py BAI.mp3 [--bpm 112] [--cache THU_MUC]     # in bpm, số phách, vài phách đầu

Cách đo: biên độ khởi âm (spectral flux theo 40 dải) -> tự tương quan tìm nhịp (bpm gợi ý trong kho-nhac.json giúp
chọn đúng quãng tám) -> quy hoạch động dò từng phách (Ellis 2007) -> tinh chỉnh dưới khung -> phách mạnh (đầu ô nhịp)
ước theo nhóm 4: pha nào có tiếng trầm (trống cái, bass) mạnh nhất là phách 1.
Kết quả (giây tính từ đầu tệp): {"bpm", "chu_ky", "phach": [...], "phach_manh": [...], "pha_manh", "nang_luong": [...], "do_ro"}.
"do_ro" < 1.3: nhạc không rõ phách (piano tự do, ambient) -> cắt theo phách vẫn được nhưng không "đã tai" bằng bài có trống.
"""
import argparse, hashlib, json, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import doc_am  # noqa: E402

PHIEN_BAN = 4
SR = 22050
HOP = 256
NFFT = 1024
FR = SR / HOP  # khung onset mỗi giây (~86)


def _dai_mel(n_bin, so_dai=40, fmin=30.0, fmax=11000.0):
    """Ma trận gom phổ thành các dải tam giác cách đều theo thang mel."""
    mel = lambda f: 2595 * np.log10(1 + f / 700.0)
    imel = lambda m: 700 * (10 ** (m / 2595.0) - 1)
    bien = imel(np.linspace(mel(fmin), mel(fmax), so_dai + 2))
    f = np.arange(n_bin) * SR / NFFT
    M = np.zeros((so_dai, n_bin), np.float32)
    for i in range(so_dai):
        a, b, c = bien[i], bien[i + 1], bien[i + 2]
        M[i] = np.clip(np.minimum((f - a) / max(b - a, 1e-6), (c - f) / max(c - b, 1e-6)), 0, None)
    return M, bien[1:-1]


def bien_khoi_am(y):
    """-> (onset toàn dải, onset dải trầm < 200 Hz, rms từng khung), mỗi khung cách HOP mẫu, khung căn giữa."""
    y = np.pad(y.astype(np.float32), NFFT // 2)
    n = 1 + (len(y) - NFFT) // HOP
    if n < 8:
        return np.zeros(0), np.zeros(0), np.zeros(0)
    win = np.hanning(NFFT).astype(np.float32)
    M, tam = _dai_mel(NFFT // 2 + 1)
    tram = tam < 200
    S = np.empty((n, M.shape[0]), np.float32); rms = np.empty(n, np.float32)
    khung = np.lib.stride_tricks.as_strided(y, shape=(n, NFFT), strides=(y.strides[0] * HOP, y.strides[0]))
    np.seterr(all="ignore")  # numpy 2.x trên Mac (Accelerate) hay báo nhầm "divide by zero in matmul"
    for i in range(0, n, 2048):  # theo khối cho đỡ tốn bộ nhớ
        k = khung[i:i + 2048]
        mag = np.abs(np.fft.rfft(k.astype(np.float64) * win, axis=1))
        S[i:i + 2048] = mag @ M.T.astype(np.float64)
        rms[i:i + 2048] = np.sqrt((k ** 2).mean(1))
    S = np.log1p(100.0 * S / (S.max() + 1e-9))
    d = np.maximum(0, np.diff(S, axis=0, prepend=S[:1]))
    on, on_tram = d.sum(1), d[:, tram].sum(1)

    def chuan(x):  # bỏ nền trôi chậm (~0,4 s), giữ phần nhô lên
        w = int(0.4 * FR) | 1
        nen = np.convolve(np.pad(x, w // 2, mode="edge"), np.ones(w) / w, "valid")
        x = np.maximum(0, x - nen)
        return x / (x.std() + 1e-9)
    return chuan(on), chuan(on_tram), rms


def uoc_tempo(on, bpm_goi_y=None):
    """Tự tương quan + lược hài: trả chu kỳ phách tính bằng khung (số thực)."""
    n = len(on); x = on - on.mean()
    F = np.fft.rfft(x, 2 * n)
    ac = np.fft.irfft(F * np.conj(F))[:n]
    ac = ac / (ac[0] + 1e-9)
    lo, hi = int(FR * 60 / 220), min(n // 3, int(FR * 60 / 50))
    lag = np.arange(lo, hi)
    diem = ac[lag].copy()
    for h, w in ((2, 0.5), (3, 0.33), (4, 0.25)):  # phách thật thì bội của nó cũng tuần hoàn
        l2 = lag * h; ok = l2 < n
        diem[ok] += w * ac[l2[ok]]
    bpm = 60 * FR / lag
    tam, sigma = (float(bpm_goi_y), 0.3) if bpm_goi_y else (115.0, 0.9)
    diem = diem * np.exp(-0.5 * (np.log2(bpm / tam) / sigma) ** 2)
    i = int(np.argmax(diem))
    if 0 < i < len(diem) - 1:  # nội suy parabol cho chu kỳ lẻ khung
        a, b, c = diem[i - 1], diem[i], diem[i + 1]
        d = 0.5 * (a - c) / (a - 2 * b + c) if (a - 2 * b + c) != 0 else 0
        return float(lag[i] + np.clip(d, -0.5, 0.5))
    return float(lag[i])


def do_phach_dp(on, P, chat=100.0):
    """Quy hoạch động: mỗi phách vừa trùng khởi âm mạnh vừa cách phách trước gần đúng P khung."""
    n = len(on)
    sig = max(1.0, P / 32)
    g = np.exp(-0.5 * (np.arange(-int(3 * sig), int(3 * sig) + 1) / sig) ** 2)
    loc = np.convolve(on, g / g.sum(), "same")
    lui = np.arange(-int(round(2 * P)), -int(round(P / 2)) + 1)
    phat = -chat * np.log(-lui / P) ** 2
    diem = loc.copy(); truoc = -np.ones(n, np.int64)
    for i in range(n):
        j = i + lui; ok = j >= 0
        if not ok.any(): continue
        c = diem[j[ok]] + phat[ok]; k = int(np.argmax(c))
        if c[k] > 0:
            diem[i] = loc[i] + c[k]; truoc[i] = j[ok][k]
    # điểm kết: cực đại trong khoảng 1 chu kỳ cuối
    duoi = int(min(n, max(2, round(P))))
    i = n - duoi + int(np.argmax(diem[n - duoi:]))
    b = []
    while i >= 0:
        b.append(i); i = truoc[i]
    b = np.array(b[::-1], float)
    # tinh chỉnh dưới khung theo đỉnh onset gần nhất
    out = []
    for f in b.astype(int):
        if 0 < f < n - 1:
            a, c0, c = loc[f - 1], loc[f], loc[f + 1]
            den = a - 2 * c0 + c
            out.append(f + (np.clip(0.5 * (a - c) / den, -0.5, 0.5) if den < 0 else 0))
        else:
            out.append(float(f))
    return np.array(out), loc


def _do_mot_lan(on, on_tram, rms, bpm_goi_y):
    P = uoc_tempo(on, bpm_goi_y)
    fb, loc = do_phach_dp(on, P)
    # bỏ phách rơi vào đoạn im lặng đầu/cuối bài
    nguong = 10 ** (-45 / 20) * (np.percentile(rms, 95) + 1e-9)
    fb = np.array([f for f in fb if rms[min(len(rms) - 1, int(round(f)))] > nguong])
    # bỏ phách "đoán thêm" ở hai đầu (DP kéo dài lưới qua chỗ không còn tiếng gõ)
    if len(fb) > 8:
        mt = np.median(loc[np.round(fb).astype(int)])
        while len(fb) > 8 and loc[int(round(fb[-1]))] < 0.15 * mt: fb = fb[:-1]
        while len(fb) > 8 and loc[int(round(fb[0]))] < 0.15 * mt: fb = fb[1:]
    # đưa nhịp về khoảng dễ cắt 70–160 bpm: nhanh quá thì lấy cách một (giữ pha có tiếng trầm mạnh), chậm quá thì chèn giữa
    def tai(x, f): return np.array([x[min(len(x) - 1, max(0, int(round(v))))] for v in f])
    if len(fb) > 16 and 60 * FR / P >= 160:
        k = int(np.argmax([tai(on_tram, fb[j::2]).mean() + 0.5 * tai(on, fb[j::2]).mean() for j in (0, 1)]))
        fb = fb[k::2]; P *= 2
    elif len(fb) > 4 and 60 * FR / P < 70:
        fb = np.sort(np.concatenate([fb, (fb[:-1] + fb[1:]) / 2])); P /= 2
    if len(fb) > 4: P = float(np.median(np.diff(fb)))
    lech = -0.006  # log-flux bắt sườn lên sớm ~6 ms so với tiếng gõ (đo bằng trống tổng hợp) -> bù lại
    t = fb / FR - lech
    t = t[t >= 0]
    # phách mạnh: pha (0..3) có trung bình onset trầm + onset chung lớn nhất
    fb = (t + lech) * FR
    s_tram, s_chung = tai(on_tram, fb), tai(on, fb)
    pha = int(np.argmax([s_tram[k::4].mean() + 0.5 * s_chung[k::4].mean() if len(s_tram[k::4]) else -1 for k in range(4)]))
    # độ rõ phách: onset tại phách / onset trung bình
    do_ro = float(tai(loc, fb).mean() / (loc.mean() + 1e-9))
    return t, P, pha, do_ro, fb


def do_nhip(duong, bpm_goi_y=None, cache=None):
    """Đo phách của tệp nhạc; có cache theo (tên, cỡ, giờ sửa, bpm gợi ý)."""
    st = os.stat(duong)
    khoa = hashlib.md5(f"{os.path.basename(duong)}|{st.st_size}|{int(st.st_mtime)}|{bpm_goi_y}|{PHIEN_BAN}".encode()).hexdigest()[:10]
    pc = None
    if cache:
        os.makedirs(cache, exist_ok=True)
        pc = os.path.join(cache, f"nhip-{os.path.splitext(os.path.basename(duong))[0]}-{khoa}.json")
        if os.path.exists(pc):
            return json.load(open(pc, encoding="utf-8"))
    y = doc_am(duong, sr=SR, kenh=1)
    if len(y) < SR * 2:
        raise SystemExit(f"Không đọc được nhạc (hoặc quá ngắn): {duong}")
    on, on_tram, rms = bien_khoi_am(y)
    # chạy 2 lần (theo bpm gợi ý và tự do), giữ lần có phách trùng khởi âm mạnh hơn: bpm trong kho có khi lệch 3:2 / 4:3
    kq_ds = [_do_mot_lan(on, on_tram, rms, g) for g in dict.fromkeys([bpm_goi_y, None])]
    t, P, pha, do_ro, fb = max(kq_ds, key=lambda r: r[3])
    bpm_khac = sorted({round(60 * FR / r[1], 1) for r in kq_ds if r is not None} - {round(60 * FR / P, 1)})
    # năng lượng mỗi phách (rms trung bình tới phách kế) để chọn đoạn sôi động
    nl = []
    for i in range(len(fb)):
        a = int(fb[i]); b = int(fb[i + 1]) if i + 1 < len(fb) else a + int(P)
        nl.append(float(rms[a:max(a + 1, b)].mean()) if a < len(rms) else 0.0)
    nl = np.array(nl); nl = nl / (nl.max() + 1e-9)
    kq = {"tep": os.path.basename(duong), "bpm": round(60 * FR / P, 2), "chu_ky": round(P / FR, 5),
          "phach": [round(float(v), 4) for v in t], "pha_manh": pha,
          "phach_manh": [round(float(v), 4) for v in t[pha::4]],
          "nang_luong": [round(float(v), 3) for v in nl], "do_ro": round(do_ro, 2),
          "dai": round(len(y) / SR, 2), "bpm_goi_y": bpm_goi_y, "bpm_khac": bpm_khac, "phien_ban": PHIEN_BAN}
    if pc:
        json.dump(kq, open(pc, "w", encoding="utf-8"), ensure_ascii=False)
    return kq


def bpm_trong_kho(ten):
    """bpm ghi trong assets/nhac/kho-nhac.json (nếu tệp thuộc kho)."""
    p = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "nhac", "kho-nhac.json")
    try:
        for b in json.load(open(p, encoding="utf-8"))["bai"]:
            if b["tep"] == os.path.basename(ten): return b.get("bpm") or None
    except Exception:
        pass
    return None


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("tep"); ap.add_argument("--bpm", type=float); ap.add_argument("--cache")
    x = ap.parse_args()
    kq = do_nhip(x.tep, x.bpm or bpm_trong_kho(x.tep), x.cache)
    print(f"{kq['tep']}: {kq['bpm']} bpm (gợi ý {kq['bpm_goi_y']}), {len(kq['phach'])} phách, độ rõ {kq['do_ro']}, "
          f"phách mạnh pha {kq['pha_manh']}")
    print("8 phách đầu:", kq["phach"][:8]); print("phách mạnh đầu:", kq["phach_manh"][:4])
