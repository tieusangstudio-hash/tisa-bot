#!/usr/bin/env python3
"""Tạo bộ 17 hiệu ứng âm thanh GỐC (tổng hợp bằng toán, không lấy mẫu của ai) cho bản phát học viên.
Cùng tên với bộ trong assets/sfx nên kế hoạch dùng được ngay.
  python tao_sfx.py THƯ_MỤC_RA
"""
import os, sys, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(2611)


def t_(d):
    return np.arange(int(d * SR)) / SR


def xa(t, tau):
    return np.exp(-t / tau)


def am(f, t, pha=0.0):
    return np.sin(2 * np.pi * f * t + pha)


def quet_tan(f0, f1, d, cong=1.0):
    t = t_(d)
    p = (t / d) ** cong
    f = f0 * (f1 / f0) ** p
    return t, np.sin(2 * np.pi * np.cumsum(f) / SR)


def loc(x, lo, hi):
    F = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.clip((f - lo * .8) / (lo * .2 + 1e-9), 0, 1) * np.clip((hi * 1.2 - f) / (hi * .2), 0, 1)
    return np.fft.irfft(F * m, len(x))


def nhieu(d):
    return rng.standard_normal(int(d * SR))


def vang(x, tre=.037, g=.3, lan=5):
    y = np.r_[x, np.zeros(int(tre * lan * SR) + 1)]
    for k in range(1, lan + 1):
        n = int(tre * k * SR)
        y[n:n + len(x)] += x * g ** k
    return y


def noi(*doan):
    n = max(int(o * SR) + len(x) for o, x in doan)
    y = np.zeros(n)
    for o, x in doan:
        i = int(o * SR)
        y[i:i + len(x)] += x
    return y


def ghi(thu_muc, ten, x, dinh_db=-3.0):
    x = np.asarray(x, np.float64)
    x = x / (np.abs(x).max() + 1e-9) * 10 ** (dinh_db / 20)
    n = int(.003 * SR)
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    st = np.stack([x, x], 1)
    with wave.open(os.path.join(thu_muc, ten + ".wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())
    print(ten, round(len(x) / SR, 2), "s")


def ting_lap_lanh():  # chuỗi chuông cao lấp lánh, đuôi dài: con số quan trọng hiện ra
    x = np.zeros(int(2.0 * SR))
    for i, f in enumerate([2093, 2637, 3136, 4186, 5274]):
        t = t_(1.6)
        tieng = (am(f, t) * xa(t, .35) + .35 * am(f * 2.76, t) * xa(t, .12)) * (1 - i * .1)
        o = int(i * .045 * SR)
        x[o:o + len(t)] += tieng
    t = t_(2.0)
    x += .25 * loc(nhieu(2.0), 7000, 15000) * xa(t, .25) * (1 + .5 * am(23, t))
    return vang(x, .051, .25, 4)


def ting():  # chuông đơn trong
    t = t_(1.0)
    return vang(am(1760, t) * xa(t, .3) + .4 * am(1760 * 2.0, t) * xa(t, .14) + .2 * am(1760 * 3.01, t) * xa(t, .07), .04, .2, 3)


def vut_nhe():  # xoẹt ngắn tần số cao
    d = .35
    t = t_(d)
    p = t / d
    return loc(nhieu(d), 2500, 12000) * np.sin(np.pi * p) ** 2.5


def vut_sau():  # vút trầm, dâng rồi tắt
    d = 1.0
    t = t_(d)
    p = t / d
    nh = loc(nhieu(d), 150, 3000) * (np.clip(p / .55, 0, 1) ** 2) * (1 - np.clip((p - .55) / .45, 0, 1)) ** 1.5
    _, tr = quet_tan(90, 260, d)
    return nh + .25 * tr * np.sin(np.pi * p)


def chuyen_mo():  # vút dài mờ ảo có vang, cho chuyển cảnh nhòe
    d = 1.4
    t = t_(d)
    p = t / d
    nh = loc(nhieu(d), 400, 8000) * np.sin(np.pi * np.clip(p / .7, 0, 1)) ** 2 * (1 - np.clip((p - .7) / .3, 0, 1))
    return vang(nh + .15 * am(880, t) * xa(t, .5) * np.sin(np.pi * p), .07, .35, 5)


def pop():  # bụp tròn
    t, x = quet_tan(900, 300, .12, .5)
    return x * xa(t, .03) + .15 * loc(nhieu(.12), 2000, 8000) * xa(t, .005)


def pop_vut():  # bụp + vút
    return noi((0, vut_nhe() * .7), (.18, pop()))


def bam_chuot():  # tách tách
    d = .09
    t = t_(d)
    k = loc(nhieu(d), 1500, 9000) * xa(t, .004)
    return noi((0, k), (.06, k * .6))


def chup_anh():  # cửa chập máy ảnh
    d = .22
    t = t_(d)
    k1 = loc(nhieu(.06), 800, 9000) * xa(t_(.06), .008)
    k2 = loc(nhieu(.1), 600, 7000) * xa(t_(.1), .015)
    return noi((0, k1), (.09, k2 * .8)) + 0 * t[:1].sum()


def tien():  # chuông két tiền: tách + chuông kép sáng
    t = t_(.9)
    chuong = am(2637, t) * xa(t, .25) + .8 * am(3520, t) * xa(t, .22) + .3 * am(5274, t) * xa(t, .1)
    return noi((0, bam_chuot() * 1.4), (.07, chuong))


def xu():  # nhặt xu kiểu trò chơi: hai nốt vuông
    d = .09
    t = t_(d)
    n1 = np.sign(am(988, t)) * .5
    t2 = t_(.45)
    n2 = np.sign(am(1319, t2)) * .5 * xa(t2, .15)
    return loc(noi((0, n1), (d, n2)), 200, 9000)


def ve_but():  # nét bút quẹt
    d = .5
    t = t_(d)
    p = t / d
    nh = loc(nhieu(d), 3000, 11000) * (1 + .6 * am(37, t)) * np.sin(np.pi * p) ** 1.5
    return nh


def dap_manh():  # đập trầm điện ảnh, tắt dần dài
    t = t_(2.5)
    _, tr = quet_tan(120, 38, 2.5, .3)
    x = tr * xa(t, .45) + .6 * loc(nhieu(2.5), 40, 900) * xa(t, .12) + .4 * loc(nhieu(2.5), 1000, 9000) * xa(t, .03)
    return vang(x, .09, .3, 4)


def ket_follow():  # hai nốt đi lên vui
    t = t_(.9)
    n = lambda f: (am(f, t) * xa(t, .28) + .3 * am(2 * f, t) * xa(t, .1))
    return vang(noi((0, n(1568)), (.12, n(2093))), .05, .2, 3)


def phep_mau():  # chuỗi nốt đi lên lấp lánh + gió
    x = np.zeros(int(1.4 * SR))
    for i, f in enumerate(np.geomspace(1047, 4186, 9)):
        t = t_(.7)
        o = int(i * .055 * SR)
        x[o:o + len(t)] += am(f, t) * xa(t, .18) * (.6 + .4 * i / 8)
    t = t_(1.4)
    x += .3 * loc(nhieu(1.4), 5000, 14000) * np.sin(np.pi * t / 1.4) ** 2
    return vang(x, .045, .25, 4)


def dung():  # đúng: hai nốt sáng
    t = t_(.5)
    n = lambda f: am(f, t) * xa(t, .16) + .25 * am(2 * f, t) * xa(t, .06)
    return noi((0, n(1319)), (.1, n(1976)))


def sai():  # sai: hai nốt trầm ù
    t = t_(.22)
    n = lambda f: np.sign(am(f, t)) * .4 * xa(t, .2)
    return loc(noi((0, n(220)), (.18, n(165))), 60, 4000)


if __name__ == "__main__":
    ra = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(ra, exist_ok=True)
    for ten, f, db in [("ting-lap-lanh", ting_lap_lanh, -5), ("ting", ting, -6), ("vut-nhe", vut_nhe, -6),
                       ("vut-sau", vut_sau, -5), ("chuyen-mo", chuyen_mo, -6), ("pop", pop, -4), ("pop-vut", pop_vut, -5),
                       ("bam-chuot", bam_chuot, -5), ("chup-anh", chup_anh, -5), ("tien", tien, -5), ("xu", xu, -7),
                       ("ve-but", ve_but, -7), ("dap-manh", dap_manh, -3), ("ket-follow", ket_follow, -6),
                       ("phep-mau", phep_mau, -6), ("dung", dung, -6), ("sai", sai, -6)]:
        ghi(ra, ten, f(), db)
