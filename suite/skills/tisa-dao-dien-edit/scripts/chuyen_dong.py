#!/usr/bin/env python3
"""Thư viện CHUYỂN ĐỘNG: hiệu ứng xuất hiện / biến mất của graphic + chuyển cảnh mượt + chọn SFX ăn khớp.

- vao(kieu, anh, p, s, hat)  -> (anh_moi, dx, dy)     p: 0→1 trong thời gian vào
- ra(kieu, anh, q, s, hat)   -> (anh_moi, dx, dy)     q: 0→1 trong thời gian ra
- chuyen_canh(kieu, khung, e, mau) -> khung           e: -1→0 (trước mốc) → 1 (sau mốc)
Mỗi phong cách khai báo bộ chuyển động riêng (assets/phong-cach/*.json, khóa "chuyen_dong").
"""
import math, random
import numpy as np
from PIL import Image, ImageFilter


def kep(x):
    return max(0.0, min(1.0, x))


def e_out(p, n=3):
    return 1 - (1 - kep(p)) ** n


def e_expo(p):
    p = kep(p); return 1.0 if p >= 1 else 1 - 2 ** (-10 * p)


def lo_xo(p, tan=7.0, giam=5.5):
    """Lò xo: 0 → vượt quá → về 1 (spring)."""
    p = kep(p)
    return 1 - math.exp(-giam * p) * math.cos(tan * p) if p < 1 else 1.0


def nay(p):
    """Rơi nảy (bounce out)."""
    p = kep(p); n1, d1 = 7.5625, 2.75
    if p < 1 / d1: return n1 * p * p
    if p < 2 / d1: p -= 1.5 / d1; return n1 * p * p + .75
    if p < 2.5 / d1: p -= 2.25 / d1; return n1 * p * p + .9375
    p -= 2.625 / d1; return n1 * p * p + .984375


# ---------------- thao tác ảnh RGBA ----------------
def alpha(im, a):
    if a >= 0.999: return im
    im = im.copy(); im.putalpha(im.getchannel("A").point(lambda v: int(v * max(0.0, a)))); return im


def co_gian(im, kx, ky=None):
    ky = kx if ky is None else ky
    if abs(kx - 1) < 0.004 and abs(ky - 1) < 0.004: return im
    return im.resize((max(1, int(im.width * kx)), max(1, int(im.height * ky))), Image.BILINEAR)


def mo(im, r):
    if r < 0.6: return im
    pad = int(r * 2.2)
    c = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0)); c.alpha_composite(im, (pad, pad))
    return c.filter(ImageFilter.GaussianBlur(r))


def nhoe(im, dx, dy):
    """Nhòe chuyển động theo hướng (dx, dy) px."""
    L = int(max(abs(dx), abs(dy)))
    if L < 3: return im
    n = min(9, max(3, L // 6)); pad_x, pad_y = int(abs(dx)) + 2, int(abs(dy)) + 2
    a = np.zeros((im.height + 2 * pad_y, im.width + 2 * pad_x, 4), np.float32)
    src = np.asarray(im, np.float32); src[..., :3] *= src[..., 3:4] / 255.0
    for i in range(n):
        f = i / (n - 1) - 0.5; ox, oy = int(round(pad_x + dx * f)), int(round(pad_y + dy * f))
        a[oy:oy + im.height, ox:ox + im.width] += src
    a /= n; al = np.maximum(a[..., 3:4], 1e-3); a[..., :3] = a[..., :3] * 255.0 / al
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def man(im, p, huong="phai", mem=0.18):
    """Mở màn: lộ dần theo hướng, mép mềm."""
    w, h = im.size
    if huong in ("phai", "trai"):
        x = np.linspace(0, 1, w, dtype=np.float32)
        if huong == "trai": x = 1 - x
        m = np.clip((p * (1 + mem) - x) / mem, 0, 1)[None, :].repeat(h, 0)
    elif huong == "giua":
        x = np.abs(np.linspace(-1, 1, w, dtype=np.float32))
        m = np.clip((p * (1 + mem) - x) / mem, 0, 1)[None, :].repeat(h, 0)
    else:
        y = np.linspace(0, 1, h, dtype=np.float32)
        if huong == "len": y = 1 - y
        m = np.clip((p * (1 + mem) - y) / mem, 0, 1)[:, None].repeat(w, 1)
    a = np.asarray(im.getchannel("A"), np.float32) * m
    im = im.copy(); im.putalpha(Image.fromarray(a.astype(np.uint8))); return im


def tach_mau(im, d, hat=0):
    """Tách kênh RGB + cắt lát lệch (glitch)."""
    d = int(d)
    if d < 1: return im
    a = np.asarray(im).copy(); out = a.copy()
    out[..., 0] = np.roll(a[..., 0], d, 1); out[..., 2] = np.roll(a[..., 2], -d, 1)
    out[..., 3] = np.maximum(np.maximum(np.roll(a[..., 3], d, 1), np.roll(a[..., 3], -d, 1)), a[..., 3])
    r = random.Random(hat)
    for _ in range(4):
        y0 = r.randint(0, max(1, a.shape[0] - 8)); hh = r.randint(4, max(5, a.shape[0] // 6))
        out[y0:y0 + hh] = np.roll(out[y0:y0 + hh], r.randint(-3, 3) * d, 1)
    return Image.fromarray(out, "RGBA")


# ---------------- 3D: phối cảnh, quét sáng, bóng chiều sâu ----------------
def _he_so(dich, nguon):
    """Hệ số PERSPECTIVE của PIL: ánh xạ điểm ĐÍCH -> điểm NGUỒN (4 cặp góc)."""
    A, B = [], []
    for (x, y), (u, v) in zip(dich, nguon):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); B.append(v)
    return np.linalg.solve(np.array(A, np.float64), np.array(B, np.float64)).tolist()


def xoay3d(im, ry=0.0, rx=0.0, rz=0.0, tieu=2.2, truc=(0.5, 0.5)):
    """Xoay ảnh trong không gian 3D quanh trục đi qua `truc` (tỉ lệ), chiếu phối cảnh.
    ry: quanh trục dọc (lật trái/phải), rx: quanh trục ngang (ngả trước/sau), rz: trong mặt phẳng. Đơn vị độ.
    tieu: khoảng cách camera tính theo cạnh lớn của ảnh (nhỏ = phối cảnh mạnh)."""
    if abs(ry) < .3 and abs(rx) < .3 and abs(rz) < .3 and tuple(truc) == (0.5, 0.5): return im
    w, h = im.size; f = max(w, h) * tieu; cx, cy = w * truc[0], h * truc[1]
    a, b, c = math.radians(rx), math.radians(ry), math.radians(rz)
    Rx = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]])
    Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Rz = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    R = Rz @ Ry @ Rx
    goc = [(0, 0), (w, 0), (w, h), (0, h)]; chieu = []
    for x, y in goc:
        X, Y, Z = R @ np.array([x - cx, y - cy, 0.0]); k = f / max(f * .15, f + Z); chieu.append((X * k, Y * k))
    xs = [p[0] for p in chieu]; ys = [p[1] for p in chieu]
    x0, y0 = math.floor(min(xs)), math.floor(min(ys)); W2, H2 = int(math.ceil(max(xs) - x0)) + 2, int(math.ceil(max(ys) - y0)) + 2
    dich = [(x - x0, y - y0) for x, y in chieu]
    out = im.transform((max(1, W2), max(1, H2)), Image.PERSPECTIVE, _he_so(dich, goc), Image.BICUBIC)
    # giữ tâm trục cố định: đặt ảnh mới vào khung có tâm trùng tâm cũ
    tx, ty = -x0, -y0  # vị trí trục trong ảnh mới
    c2 = Image.new("RGBA", (int(2 * max(tx, W2 - tx)), int(2 * max(ty, H2 - ty))), (0, 0, 0, 0))
    c2.paste(out, (int(c2.width / 2 - tx), int(c2.height / 2 - ty)))
    return c2


def quet_sang(im, p, goc=20.0, rong=0.22, manh=0.55):
    """Dải sáng chéo lướt qua phần có hình (p: 0→1). Chỉ sáng trên vùng alpha."""
    if p <= 0 or p >= 1: return im
    w, h = im.size; a = np.asarray(im, np.float32)
    xx = np.arange(w, dtype=np.float32)[None, :] / max(1, w); yy = np.arange(h, dtype=np.float32)[:, None] / max(1, h)
    t = math.tan(math.radians(goc)); u = xx + yy * t * h / max(1, w)
    tam = -rong + p * (1 + t * h / max(1, w) + 2 * rong)
    k = np.clip(1 - np.abs(u - tam) / rong, 0, 1) ** 2 * manh
    a[..., :3] = a[..., :3] + (255 - a[..., :3]) * k[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGBA")


def bong(im, do_sau=1.0, s=1.0, mau=(0, 0, 0), dam=0.45):
    """Bóng đổ mềm phía dưới-phải: tạo cảm giác lớp nổi khỏi video (độ sâu 0→1)."""
    if do_sau <= 0.02: return im
    r = max(2, int(16 * s * do_sau)); dx, dy = int(8 * s * do_sau), int(18 * s * do_sau); pad = r * 2 + max(dx, dy)
    c = Image.new("RGBA", (im.width + 2 * pad, im.height + 2 * pad), (0, 0, 0, 0))
    sh = Image.new("RGBA", im.size, mau + (0,)); sh.putalpha(im.getchannel("A").point(lambda v: int(v * dam)))
    c.alpha_composite(sh, (pad + dx, pad + dy)); c = c.filter(ImageFilter.GaussianBlur(r)); c.alpha_composite(im, (pad, pad))
    return c


# ---------------- HIỆU ỨNG VÀO ----------------
# thời lượng chuẩn (giây) — nhân với "nhip" của phong cách
TG_VAO = {"bat": .42, "truot-trai": .45, "truot-phai": .45, "truot-len": .45, "truot-xuong": .45, "phong-mo": .5,
          "mo-man": .5, "mo-giua": .45, "lat": .45, "roi": .6, "xoay": .5, "glitch": .35, "dap": .3, "fade": .3,
          "lat-3d": .6, "nghieng-3d": .6, "day-sau": .6, "xoay-3d": .65, "bung-3d": .55, "the-bai": .6,
          "ban-le-tren": .65, "ban-le-trai": .6, "dong-xu": .7, "nhay-3d": .6}
TG_RA = {"mo": .25, "thu": .25, "phong-ra": .3, "truot-ra": .3, "truot-ra-trai": .3, "dong-man": .3, "glitch-ra": .22, "roi-xuong": .3, "lat-3d-ra": .32, "lui-sau": .32}
# kiểu vào không xoay/lật cả khối (dùng cho lớp gốc trải gần hết bề ngang)
VAO_2D = ("mo-man", "truot-len", "phong-mo", "fade", "mo-giua")
# khoảnh khắc graphic "chạm chỗ" (tỉ lệ thời gian vào) — SFX canh đỉnh vào đây
CHAM = {"bat": .3, "truot-trai": .3, "truot-phai": .3, "truot-len": .3, "truot-xuong": .3, "phong-mo": .35, "mo-man": .4,
        "mo-giua": .35, "lat": .3, "roi": .4, "xoay": .35, "glitch": .2, "dap": .35, "fade": .3,
        "lat-3d": .35, "nghieng-3d": .35, "day-sau": .4, "xoay-3d": .35, "bung-3d": .3, "the-bai": .35,
        "ban-le-tren": .35, "ban-le-trai": .35, "dong-xu": .45, "nhay-3d": .4}


def vao(kieu, im, p, s=1.0, hat=0):
    if p >= 1: return im, 0, 0
    if kieu == "bat":
        k = 0.55 + 0.45 * lo_xo(p, 9, 6.5)
        return alpha(co_gian(mo(im, 6 * (1 - p) if p < .25 else 0), k), kep(p * 4)), 0, 0
    if kieu.startswith("truot"):
        L = 150 * s; e = e_expo(p); v = (1 - e) * L
        dx, dy = {"truot-trai": (-v, 0), "truot-phai": (v, 0), "truot-len": (0, v), "truot-xuong": (0, -v)}[kieu]
        vt = L * 10 * 2 ** (-10 * p) * 0.035
        bl = nhoe(im, vt if dx else 0, vt if dy else 0)
        return alpha(bl, kep(p * 3)), dx, dy
    if kieu == "phong-mo":
        e = e_out(p, 3)
        return alpha(mo(co_gian(im, 1.35 - .35 * e), 16 * (1 - e)), kep(p * 2.5)), 0, 0
    if kieu == "mo-man":
        e = e_out(p, 3)
        return man(im, e, "phai"), -40 * s * (1 - e), 0
    if kieu == "mo-giua":
        e = e_out(p, 3)
        return co_gian(man(im, e, "giua"), 1.0, .88 + .12 * e), 0, 0
    if kieu == "lat":
        k = lo_xo(p, 8, 6)
        return alpha(co_gian(im, 1.0, max(.02, k)), kep(p * 4)), 0, 0
    if kieu == "roi":
        return alpha(im.rotate(6 * (1 - kep(p * 1.4)), Image.BICUBIC, expand=True), kep(p * 5)), 0, -260 * s * (1 - nay(p))
    if kieu == "xoay":
        k = lo_xo(p, 7, 6)
        return alpha(co_gian(im, .7 + .3 * k).rotate(-14 * (1 - k), Image.BICUBIC, expand=True), kep(p * 3)), 0, 0
    if kieu == "glitch":
        a = 1.0 if int(p * 14) % 3 else 0.55
        return alpha(tach_mau(im, 22 * s * (1 - p), hat + int(p * 20)), a * kep(p * 5)), int(math.sin(p * 40) * 10 * s * (1 - p)), 0
    if kieu == "dap":
        if p < .45:
            e = e_out(p / .45, 2); return alpha(co_gian(im, 1.9 - .9 * e), kep(p * 6)), 0, 0
        r = random.Random(hat + int(p * 30)); a = 12 * s * (1 - (p - .45) / .55)
        return im, r.uniform(-a, a), r.uniform(-a, a)
    if kieu == "lat-3d":      # lật quanh trục dọc như mở cửa, lò xo
        k = lo_xo(p, 7, 6); return alpha(xoay3d(im, ry=-82 * (1 - k)), kep(p * 3)), 0, 0
    if kieu == "nghieng-3d":  # ngả từ sau ra trước quanh mép dưới, như tấm biển dựng lên
        k = lo_xo(p, 7, 6.5); return alpha(xoay3d(im, rx=70 * (1 - k)), kep(p * 3)), 0, 30 * s * (1 - k)
    if kieu == "day-sau":     # bay từ sâu trong màn hình ra, mờ -> nét, bóng lớn dần
        e = e_out(p, 4); im2 = mo(co_gian(xoay3d(im, rx=18 * (1 - e), ry=-10 * (1 - e)), .45 + .55 * e), 10 * (1 - e))
        return alpha(im2, kep(p * 2.5)), 0, 60 * s * (1 - e)
    if kieu == "xoay-3d":     # xoay xoắn 3 trục rồi khóa vào chỗ
        k = lo_xo(p, 6.5, 5.5); return alpha(xoay3d(im, ry=-60 * (1 - k), rx=25 * (1 - k), rz=-12 * (1 - k)), kep(p * 3)), 0, 0
    if kieu == "bung-3d":     # bung từ phẳng (nằm ngang) dựng lên + nảy cỡ
        k = lo_xo(p, 9, 6.5); return alpha(co_gian(xoay3d(im, rx=-75 * (1 - k)), .8 + .2 * k), kep(p * 4)), 0, 0
    if kieu == "ban-le-tren":  # treo bản lề mép trên, rủ xuống rồi đung đưa dừng lại
        k = lo_xo(p, 8, 5); return alpha(xoay3d(im, rx=-95 * (1 - k), truc=(0.5, 0.0)), kep(p * 4)), 0, -im.height / 2
    if kieu == "ban-le-trai":  # mở như cánh cửa bản lề mép trái
        k = lo_xo(p, 7, 5.5); return alpha(xoay3d(im, ry=95 * (1 - k), truc=(0.0, 0.5)), kep(p * 4)), -im.width / 2, 0
    if kieu == "dong-xu":      # lật đồng xu 180°: thấy mặt sau tối rồi lật ra mặt trước
        k = lo_xo(p, 6, 5); g = 180 * (1 - k)
        if g > 90:
            mat_sau = im.transpose(Image.FLIP_LEFT_RIGHT); mat_sau = Image.blend(mat_sau, Image.new("RGBA", im.size, (0, 0, 0, 0)), 0)
            a_ = np.asarray(mat_sau, np.float32); a_[..., :3] *= .45; mat_sau = Image.fromarray(a_.astype(np.uint8), "RGBA")
            return alpha(xoay3d(mat_sau, ry=g - 180), kep(p * 4)), 0, 0
        return xoay3d(im, ry=g), 0, 0
    if kieu == "nhay-3d":      # bật từ dưới lên, ngả 3D rồi nảy về
        k = nay(p); return alpha(xoay3d(co_gian(im, .7 + .3 * k), rx=40 * (1 - k)), kep(p * 4)), 0, 180 * s * (1 - k)
    if kieu == "the-bai":     # lướt vào như lá bài: trượt ngang + lật nghiêng
        e = e_expo(p); k = lo_xo(p, 7, 6)
        return alpha(xoay3d(im, ry=50 * (1 - k), rz=8 * (1 - k)), kep(p * 3)), 220 * s * (1 - e), 0
    return alpha(im, p), 0, 0


def ra(kieu, im, q, s=1.0, hat=0):
    if q <= 0: return im, 0, 0
    q = kep(q); e = q * q
    if kieu == "lat-3d-ra": return alpha(xoay3d(im, ry=75 * e), 1 - q), 0, 0
    if kieu == "lui-sau": return alpha(mo(co_gian(xoay3d(im, rx=-15 * e), 1 - .4 * e), 8 * e), 1 - q), 0, -30 * s * e
    if kieu == "thu": return alpha(co_gian(im, 1 - .4 * e), 1 - q), 0, 0
    if kieu == "phong-ra": return alpha(mo(co_gian(im, 1 + .18 * e), 10 * e), 1 - q), 0, 0
    if kieu in ("truot-ra", "truot-ra-trai"):
        d = (1 if kieu == "truot-ra" else -1) * 260 * s * e
        return alpha(nhoe(im, abs(d) * .25, 0), 1 - q), d, 0
    if kieu == "roi-xuong": return alpha(im, 1 - q), 0, 160 * s * e
    if kieu == "dong-man": return man(im, 1 - e, "trai"), 0, 0
    if kieu == "glitch-ra": return alpha(tach_mau(im, 20 * s * q, hat + int(q * 20)), (1 - q) * (1.0 if int(q * 12) % 2 else .5)), 0, 0
    return alpha(co_gian(im, 1 - .05 * e), 1 - q), 0, 0


def tho(t, s=1.0, hat=0):
    """Chuyển động 'thở' khi graphic đang đứng: trôi 2–4 px, rất nhẹ."""
    ph = hat * 1.7
    return math.sin(t * 1.5 + ph) * 2.5 * s, math.sin(t * 1.1 + ph * .7) * 3.5 * s


# ---------------- CHUYỂN CẢNH ----------------
TG_CHUYEN = {"whip-trai": .16, "whip-phai": .16, "whip-doc": .16, "zoom-blur": .18, "flash": .14, "glitch": .14, "nhuom": .2,
             "lia-3d": .22, "xoay-nhoe": .2, "zoom-xuyen": .2, "lo-sang": .22}


def _dich(a, dx, dy):
    """Dịch khung, phần trống lấy mép (không lộ viền đen)."""
    H, W = a.shape[:2]; dx, dy = int(dx), int(dy)
    xs = np.clip(np.arange(W) - dx, 0, W - 1); ys = np.clip(np.arange(H) - dy, 0, H - 1)
    return a[ys][:, xs]


def _nhoe_khung(a, L, doc=False):
    L = int(L)
    if L < 4: return a
    n = 7; acc = np.zeros(a.shape, np.float32)
    for i in range(n):
        o = int((i / (n - 1) - .5) * L); acc += _dich(a, 0 if doc else o, o if doc else 0)
    return (acc / n).astype(np.uint8)


def chuyen_canh(kieu, khung, e, mau=(255, 255, 255)):
    """khung: np.uint8 HxWx3. e ∈ [-1, 1]: <0 là cảnh cũ sắp đi, >0 là cảnh mới vừa đến, 0 = mốc cắt."""
    a = np.asarray(khung); H, W = a.shape[:2]; m = 1 - abs(e)  # độ mạnh, đỉnh tại mốc
    if kieu in ("whip-trai", "whip-phai", "whip-doc"):
        sg = -1 if kieu == "whip-trai" else 1; doc = kieu == "whip-doc"; D = (H if doc else W) * .35
        d = -sg * D * (1 + e) ** 2 if e < 0 else sg * D * (1 - e) ** 2
        b = _dich(a, 0 if doc else d, d if doc else 0)
        return _nhoe_khung(b, (H if doc else W) * .22 * m, doc)
    if kieu == "zoom-blur":
        z = 1 + .22 * m ** 1.5; acc = np.zeros(a.shape, np.float32); im = Image.fromarray(a); n = 5
        for i in range(n):
            zz = z * (1 + .025 * i * m); w, h = W / zz, H / zz
            acc += np.asarray(im.resize((W, H), Image.BILINEAR, box=((W - w) / 2, (H - h) / 2, (W + w) / 2, (H + h) / 2)), np.float32)
        return (acc / n).astype(np.uint8)
    if kieu == "lia-3d":       # khung lia quanh trục dọc như cánh cửa xoay, có nhòe
        an = 38 * (m ** 1.6) * (-1 if e < 0 else 1)
        im = xoay3d(Image.fromarray(a).convert("RGBA"), ry=an, tieu=1.6)
        nen = Image.fromarray(_nhoe_khung(a, W * .25 * m)).convert("RGBA").filter(ImageFilter.GaussianBlur(18))
        k = min(1.0, W / im.width, H / im.height); im = co_gian(im, k)
        nen.alpha_composite(im, ((W - im.width) // 2, (H - im.height) // 2))
        return _nhoe_khung(np.asarray(nen.convert("RGB")), W * .12 * m)
    if kieu == "xoay-nhoe":    # xoay + phóng nhòe quanh tâm
        im = Image.fromarray(a); acc = np.zeros(a.shape, np.float32); n = 5; g = 9 * m * (-1 if e < 0 else 1)
        for i in range(n):
            z = 1 + .15 * m + .02 * i * m
            acc += np.asarray(im.rotate(g * (i + 1) / n, Image.BILINEAR).resize((W, H), Image.BILINEAR, box=((W - W / z) / 2, (H - H / z) / 2, (W + W / z) / 2, (H + H / z) / 2)), np.float32)
        return (acc / n).astype(np.uint8)
    if kieu == "zoom-xuyen":   # lao xuyên vào cảnh: cảnh cũ phóng vụt, cảnh mới từ xa lao tới
        z = (1 + 1.2 * (1 + e) ** 2) if e < 0 else (1 + .5 * (1 - e) ** 2); im = Image.fromarray(a); acc = np.zeros(a.shape, np.float32); n = 6
        for i in range(n):
            zz = z * (1 + .04 * i * m); acc += np.asarray(im.resize((W, H), Image.BILINEAR, box=((W - W / zz) / 2, (H - H / zz) / 2, (W + W / zz) / 2, (H + H / zz) / 2)), np.float32)
        b = acc / n; k = m ** 3 * .35
        return (b * (1 - k) + 255 * k).astype(np.uint8)
    if kieu == "lo-sang":      # lóa sáng như ánh đèn lướt qua ống kính (theo màu nhấn)
        xx = np.linspace(0, 1, W, dtype=np.float32)[None, :]; tam = .5 + .9 * e
        k = (np.clip(1 - np.abs(xx - tam) / .35, 0, 1) ** 2 * .9 + m ** 3 * .35)[..., None]
        return (a.astype(np.float32) * (1 - k) + np.array(mau[:3], np.float32) * k).astype(np.uint8)
    if kieu == "flash":
        k = m ** 2 * .85
        return (a.astype(np.float32) * (1 - k) + np.array(mau[:3], np.float32) * k).astype(np.uint8)
    if kieu == "nhuom":
        k = m ** 1.5 * .7
        return (a.astype(np.float32) * (1 - k) + np.array(mau[:3], np.float32) * k).astype(np.uint8)
    if kieu == "glitch":
        d = int(36 * m); b = a.copy()
        if d > 0:
            b[..., 0] = np.roll(a[..., 0], d, 1); b[..., 2] = np.roll(a[..., 2], -d, 1)
            r = random.Random(int(e * 100))
            for _ in range(7):
                y0 = r.randint(0, H - 20); hh = r.randint(10, H // 8)
                b[y0:y0 + hh] = np.roll(b[y0:y0 + hh], int(r.randint(-80, 80) * m), 1)
        return b
    return a


# ---------------- CHỌN theo phong cách ----------------
MAC_DINH = {"vao": ["bat", "truot-len", "mo-man", "phong-mo", "lat"], "ra": ["mo", "thu"],
            "chuyen_canh": ["whip-phai", "zoom-blur", "flash"], "tho": True, "nhip": 1.0, "am": "manh"}
# mẫu có kiểu vào "tự nhiên" của nó (đặt trước bộ của phong cách)
HOP_MAU = {"dau-moc": ["dap"], "so-lon-nhan": ["dap", "phong-mo"], "go-chu": ["mo-man", "mo-giua"], "ten-chuc-danh": ["mo-man"],
           "canh-bao": ["glitch", "dap"], "bong-thoai": ["bat"], "emoji-noi": ["bat", "roi"], "nut-cta": ["bat", "roi"],
           "chu-sau-nguoi": ["phong-mo", "truot-len"], "chu-khoa-2-tang": ["phong-mo", "mo-giua", "truot-len"],
           "tieu-de": ["mo-man", "dap", "truot-phai", "phong-mo"], "dem-so": ["phong-mo", "glitch"], "so-sanh": ["mo-giua", "lat"],
           "the-anh": ["xoay", "roi", "phong-mo"], "thong-bao": ["truot-xuong", "bat"], "trich-dan": ["mo-man", "phong-mo", "xoay"]}

BAT_BUOC = {"dau-moc": ["dap"], "go-chu": ["mo-man"]}

# SFX: kiểu vào -> nhóm âm (kho), theo "chất âm" của phong cách
SFX_VAO = {"bat": "pop", "truot-trai": "vut", "truot-phai": "vut", "truot-len": "vut", "truot-xuong": "vut", "phong-mo": "vut-sau",
           "mo-man": "vut", "mo-giua": "vut", "lat": "click", "roi": "dap", "xoay": "vut", "glitch": "glitch", "dap": "dap", "fade": "vut",
           "lat-3d": "vut-sau", "nghieng-3d": "vut", "day-sau": "vut-sau", "xoay-3d": "vut-sau", "bung-3d": "pop", "the-bai": "vut",
           "ban-le-tren": "click", "ban-le-trai": "vut", "dong-xu": "vut-sau", "nhay-3d": "pop"}
CHAT_AM = {
    "dien-anh":  {"bat": "click", "dap": "dap-tram", "mo-man": "chem", "roi": "dap-tram", "lat": "click", "mo-giua": "vut-sau"},
    "cong-nghe": {"bat": "click", "lat": "cong-nghe", "mo-giua": "cong-nghe", "phong-mo": "vut-sau", "mo-man": "vut"},
    "manh":      {"mo-man": "chem", "xoay": "vut-sau"},
    "am":        {"roi": "pop", "lat": "pop", "dap": "dap", "glitch": "click", "phong-mo": "lap-lanh"},
}
SFX_MAU = {"go-chu": "go-phim", "nut-cta": "lap-lanh", "canh-bao": "canh-bao", "dem-so": "cong-nghe", "the-anh": "chup",
           "so-lon-nhan": "dap-tram", "thong-bao": "ting", "chu-sau-nguoi": "vut-sau", "bieu-do-cot": "tang"}
SFX_CON = {"checklist": "click", "the-viec": "pop", "the-nhom": "pop", "dong-thoi-gian": "click", "so-do-nhanh": "pop"}
SFX_CHUYEN = {"whip-trai": "vut-sau", "whip-phai": "vut-sau", "whip-doc": "vut", "zoom-blur": "vut-sau", "flash": "chup",
              "glitch": "glitch", "nhuom": "vut-sau",
              "lia-3d": "vut-sau", "xoay-nhoe": "vut", "zoom-xuyen": "vut-sau", "lo-sang": "lap-lanh"}


def ho_so(pc):
    d = dict(MAC_DINH); d.update(pc.d.get("chuyen_dong", {}) if hasattr(pc, "d") else {}); return d


def chon_vao(ho, mau, da, i):
    """Chọn kiểu vào: kiểu hợp với mẫu (nếu phong cách có), rồi kiểu ÍT DÙNG NHẤT trong video,
    không lặp kiểu vừa dùng -> xem cả video không thấy nhàm. `da`: danh sách kiểu đã dùng (hoặc 1 kiểu)."""
    da = list(da or []) if isinstance(da, (list, tuple)) else ([da] if da else [])
    bo = ho["vao"]; hop = [k for k in HOP_MAU.get(mau, []) if k in bo]
    if not hop and mau in BAT_BUOC: return BAT_BUOC[mau][0]
    ung = [k for k in (hop or bo) if not da or k != da[-1]] or [k for k in bo if not da or k != da[-1]] or bo
    if hop:  # mẫu có kiểu hợp: vẫn trộn thêm kiểu ít dùng của phong cách cho khỏi lặp
        it = min(da.count(k) for k in ung)
        if it >= 2: ung = [k for k in bo if (not da or k != da[-1])] or ung
    return min(ung, key=lambda k: (da.count(k), (bo.index(k) - i) % len(bo) if k in bo else 99))


def sfx_cho(ho, mau, kieu_vao):
    if mau in SFX_MAU: return SFX_MAU[mau]
    return CHAT_AM.get(ho.get("am", "manh"), {}).get(kieu_vao, SFX_VAO.get(kieu_vao, "vut"))
