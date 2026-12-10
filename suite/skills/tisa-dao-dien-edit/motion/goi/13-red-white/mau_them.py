#!/usr/bin/env python3
"""Mẫu thêm cho bộ Đỏ–Trắng (M19–M40) để đủ 26 kiểu graphic chung, cùng ngôn ngữ engine.py:
giấy #F8F5F0, mực #242124, đỏ #C81024, chữ Be Vietnam Pro + Lora nghiêng, thẻ mực bo góc, dấu tick đỏ.
Chuyển động có chiều sâu: lật trục X/Y (phối cảnh thật bằng biến đổi PERSPECTIVE), nảy quá đà, trượt có quán tính.

Mẫu ở đây tự co theo khổ (vẽ thẳng ở khung ra, s = cạnh ngắn / 1080), không qua khung ảo dọc của ve.py.
props["compact"] = True: bản phủ nhỏ (thẻ giấy sát đáy) khi đang chiếu cảnh quay màn hình;
áp dụng cho cả mẫu gốc M03/M15 (cắt phần chữ của engine đặt lên thẻ giấy).
Nạp module này sẽ thêm hàng vào E.TEMPLATES và bọc E.frame.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import engine as E

T = E.THEME
RED, INK, PAPER, WHITE, MUTED = T['red'], T['ink'], T['paper'], T['white'], T['muted']
rgba = E.rgba


# ---------------- tiện ích ----------------
def ez(x):
    return E.ease(x)


def P(t, d=0., l=.32):
    return ez((t - d) / l)


def nay(t, d=0., l=.5):
    """nảy quá đà (back-out) 0→1."""
    x = max(0., min(1., (t - d) / l)); c = 1.9
    return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2


def lop(w, h):
    return Image.new('RGBA', (max(1, int(w)), max(1, int(h))))


def mo(im, a):
    if a >= .999: return im
    im = im.copy(); im.putalpha(im.getchannel('A').point(lambda x: int(x * max(0., a)))); return im


def dan(dst, src, x, y):
    x, y = int(round(x)), int(round(y)); sx, sy = max(0, -x), max(0, -y)
    w = min(src.width - sx, dst.width - max(0, x)); h = min(src.height - sy, dst.height - max(0, y))
    if w <= 0 or h <= 0: return
    dst.alpha_composite(src.crop((sx, sy, sx + w, sy + h)), (max(0, x), max(0, y)))


def _he(dst, src):
    A, B = [], []
    for (x, y), (X, Y) in zip(dst, src):
        A.append([x, y, 1, 0, 0, 0, -X * x, -X * y]); B.append(X)
        A.append([0, 0, 0, x, y, 1, -Y * x, -Y * y]); B.append(Y)
    return np.linalg.solve(np.array(A, float), np.array(B, float)).tolist()


def xoay3d(im, rx=0., ry=0., px=None, py=None, tieu=2400):
    """Xoay lớp ảnh phẳng quanh trục X/Y (độ) có phối cảnh; trả lớp cùng cỡ (đã đệm lề)."""
    if abs(rx) < .2 and abs(ry) < .2: return im
    a, b = math.radians(rx), math.radians(ry)
    if abs(math.cos(a)) < .04 or abs(math.cos(b)) < .04: return lop(im.width, im.height)
    w, h = im.size; px = w / 2 if px is None else px; py = h / 2 if py is None else py; pts = []
    for x, y in ((0, 0), (w, 0), (w, h), (0, h)):
        X, Y, Z = x - px, y - py, 0.
        X, Z = X * math.cos(b) + Z * math.sin(b), -X * math.sin(b) + Z * math.cos(b)
        Y, Z = Y * math.cos(a) - Z * math.sin(a), Y * math.sin(a) + Z * math.cos(a)
        k = tieu / max(1., tieu + Z); pts.append((px + X * k, py + Y * k))
    try: he = _he(pts, [(0, 0), (w, 0), (w, h), (0, h)])
    except np.linalg.LinAlgError: return im
    return im.transform((w, h), Image.PERSPECTIVE, he, Image.BICUBIC)


def dat(dst, el, cx, cy, sc=1., rot=0., rx=0., ry=0., a=1., goc_x=.5, goc_y=.5):
    """Đặt phần tử (tâm cx, cy) với co giãn / xoay phẳng / lật 3D; goc_x/goc_y = vị trí trục lật trong phần tử (0..1)."""
    if el is None or a <= .01: return
    if rx or ry:
        m = int(max(el.size) * .3); big = lop(el.width + 2 * m, el.height + 2 * m); big.alpha_composite(el, (m, m))
        el = xoay3d(big, rx, ry, m + el.width * goc_x, m + el.height * goc_y)
    if abs(sc - 1) > .005 and sc > .01: el = el.resize((max(1, int(el.width * sc)), max(1, int(el.height * sc))), Image.Resampling.BICUBIC)
    if rot: el = el.rotate(rot, Image.Resampling.BICUBIC, expand=True)
    dan(dst, mo(el, a), cx - el.width / 2, cy - el.height / 2)


def boc(text, kind, size, maxw, maxh, lh=1.2, nho=14):
    """Xuống dòng theo từ + thu cỡ cho vừa khung maxw×maxh. Trả (font, các dòng, cao 1 dòng)."""
    text = str(text or ''); s = max(nho, int(size))
    while True:
        f = E.font(s, kind); dong = []
        for para in text.split('\n'):
            cur = ''
            for w in para.split():
                th = (cur + ' ' + w).strip()
                if not cur or f.getlength(th) <= maxw: cur = th
                else: dong.append(cur); cur = w
            dong.append(cur)
        if (all(f.getlength(x) <= maxw for x in dong) and len(dong) * s * lh <= maxh) or s <= nho: return f, dong, s * lh
        s = max(nho, int(s * .93))


def chu(d, text, box, size, kind='bold', color=INK, align='center', valign='center', lh=1.2, a=255, bong=False):
    """Vẽ chữ nhiều dòng gọn trong box (x0,y0,x1,y1). Trả khung thật của chữ."""
    if not text: return (box[0], box[1], box[0], box[1])
    x0, y0, x1, y1 = box; f, dong, lp = boc(text, kind, size, x1 - x0, y1 - y0, lh)
    th = len(dong) * lp; y = y0 if valign == 'top' else (y0 + y1 - th) / 2 if valign == 'center' else y1 - th
    rong = 0
    for i, l in enumerate(dong):
        yy = y + i * lp + lp / 2; rong = max(rong, f.getlength(l))
        xx, an = ((x0 + x1) / 2, 'mm') if align == 'center' else ((x0, 'lm') if align == 'left' else (x1, 'rm'))
        if bong: d.text((xx + 2, yy + 3), l, font=f, fill=(0, 0, 0, int(a * .6)), anchor=an)
        d.text((xx, yy), l, font=f, fill=rgba(color, a) if isinstance(color, str) else color, anchor=an)
    cx = (x0 + x1) / 2 if align == 'center' else (x0 + rong / 2 if align == 'left' else x1 - rong / 2)
    return (cx - rong / 2, y, cx + rong / 2, y + th)


def the(w, h, mau, r, a=255, bong=True, vien=None, vw=0):
    """Thẻ bo góc có bóng mềm (lớp riêng, lề 0)."""
    m = int(max(8, r)); im = lop(w + 2 * m, h + 2 * m)
    if bong:
        sh = lop(w + 2 * m, h + 2 * m); ImageDraw.Draw(sh).rounded_rectangle((m, m + m * .4, m + w, m + h + m * .4), r, fill=(0, 0, 0, 70))
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(m * .5)))
    ImageDraw.Draw(im).rounded_rectangle((m, m, m + w, m + h), r, fill=rgba(mau, a), outline=rgba(vien) if vien else None, width=int(vw))
    return im, m


def anh(p, w, h, cover=True):
    try: im = Image.open(p).convert('RGBA')
    except Exception: return None
    if cover:
        k = max(w / im.width, h / im.height); im = im.resize((max(1, int(im.width * k)), max(1, int(im.height * k))), Image.Resampling.LANCZOS)
        x, y = (im.width - w) // 2, (im.height - h) // 2; return im.crop((x, y, x + int(w), y + int(h)))
    im.thumbnail((int(w), int(h)), Image.Resampling.LANCZOS); return im


def tick(d, cx, cy, r, p, mau=RED, w=8):
    """Dấu tick đỏ vẽ dần (p 0..1)."""
    a, b, c = (cx - r * .5, cy), (cx - r * .12, cy + r * .38), (cx + r * .55, cy - r * .42)
    if p <= 0: return
    if p < .4: d.line([a, (a[0] + (b[0] - a[0]) * p / .4, a[1] + (b[1] - a[1]) * p / .4)], fill=rgba(mau), width=int(w)); return
    q = (p - .4) / .6; d.line([a, b, (b[0] + (c[0] - b[0]) * q, b[1] + (c[1] - b[1]) * q)], fill=rgba(mau), width=int(w), joint='curve')


class K:
    def __init__(self, w, h, t, dur, p):
        self.w, self.h, self.t, self.dur, self.p = w, h, t, dur, p
        self.s = min(w, h) / 1080; self.ngang = w > h; self.im = lop(w, h); self.d = ImageDraw.Draw(self.im)
        self.cp = bool(p.get('compact'))

    def hien(self, i, n):
        """Giây xuất hiện của mục i (theo lời nói nếu có)."""
        ds = self.p.get('hien') or []
        if i < len(ds) and ds[i] is not None: return max(0., float(ds[i]))
        return .35 + i * max(.18, min(.6, (self.dur - 1.3) / max(1, n)))


# ================= LỚP PHỦ =================
def m_tu_khoa(k):  # M19: thẻ giấy chữ đỏ đậm, gạch đỏ quét dưới, lật lên trục X, nghiêng nhẹ
    s, p, t = k.s, k.p, k.t; mw = k.w * (.8 if k.ngang else .86)
    f, dong, lp = boc(p.get('title', ''), 'black', 92 * s, mw - 80 * s, 300 * s)
    bw = max(f.getlength(x) for x in dong) + 80 * s; bh = len(dong) * lp + 70 * s
    el, m = the(bw, bh, PAPER, 14 * s); d = ImageDraw.Draw(el)
    chu(d, p.get('title', ''), (m + 40 * s, m + 22 * s, m + bw - 40 * s, m + bh - 40 * s), 92 * s, 'black', RED)
    q = P(t, .3, .4); d.rectangle((m + 40 * s, m + bh - 30 * s, m + 40 * s + (bw - 80 * s) * q, m + bh - 20 * s), fill=rgba(RED))
    a = P(t, 0, .45)
    dat(k.im, el, k.w / 2, k.h * .7, rot=2 * a, rx=(1 - a) * 75, a=min(1, a * 2), goc_y=1)


def m_canh_bao(k):  # M20: tấm mực viền đỏ trên, tam giác đỏ "!", rung tắt dần
    s, p, t = k.s, k.p, k.t; bw = k.w * (.78 if k.ngang else .88); bh = 200 * s
    el, m = the(bw, bh, INK, 18 * s, 245); d = ImageDraw.Draw(el)
    d.rounded_rectangle((m, m, m + bw, m + 12 * s), 6 * s, fill=rgba(RED))
    cx, cy, r = m + 100 * s, m + bh / 2 + 6 * s, 62 * s; q = P(t, .15, .35)
    d.polygon([(cx, cy - r), (cx + r * 1.1, cy + r * .8), (cx - r * 1.1, cy + r * .8)], fill=rgba(RED, 255 * q))
    d.rectangle((cx - 7 * s, cy - r * .45, cx + 7 * s, cy + r * .25), fill=rgba(WHITE, 255 * q)); d.rectangle((cx - 7 * s, cy + r * .42, cx + 7 * s, cy + r * .6), fill=rgba(WHITE, 255 * q))
    chu(d, p.get('title', ''), (m + 200 * s, m + 26 * s, m + bw - 40 * s, m + bh - 14 * s), 74 * s, 'black', WHITE, 'left')
    a = P(t, 0, .3); rung = math.sin(t * 46) * 22 * s * max(0, 1 - t / .7)
    dat(k.im, el, k.w / 2 + rung, k.h * .72, sc=1.15 - .15 * a, a=a)


def _icon_vao(el, p, cx, cy, d_):
    ic = anh(p['icon'], d_, d_, cover=False) if p.get('icon') else None
    if ic is not None: dan(el, ic, cx - ic.width / 2, cy - ic.height / 2); return True
    return False


def m_the_icon(k):  # M21: đồng xu trắng lật 180° chứa icon, chữ trắng bên phải, gạch đỏ
    s, p, t = k.s, k.p, k.t; o = 210 * s; tw = k.w * (.62 if k.ngang else .62)
    coin = lop(o, o); d = ImageDraw.Draw(coin); a = P(t, 0, .6)
    if a > .5:
        d.ellipse((0, 0, o - 1, o - 1), fill=rgba(WHITE)); d.ellipse((8 * s, 8 * s, o - 8 * s, o - 8 * s), outline=rgba(RED), width=int(5 * s))
        if not _icon_vao(coin, p, o / 2, o / 2, int(o * .56)): tick(d, o / 2, o / 2, o * .32, 1, w=12 * s)
    else: d.ellipse((0, 0, o - 1, o - 1), fill=rgba(RED))
    tong = o + 40 * s + tw; x0 = (k.w - tong) / 2; cy = k.h * .7
    dat(k.im, coin, x0 + o / 2, cy, ry=(a / .5) * 90 if a <= .5 else -((1 - a) / .5) * 90, a=min(1, a * 3))
    txt = lop(tw, 300 * s); dt = ImageDraw.Draw(txt); b = P(t, .3, .4)
    r1 = chu(dt, p.get('label', ''), (0, 0, tw, 70 * s), 50 * s, 'bold', WHITE, 'left', bong=True)
    r2 = chu(dt, p.get('title', ''), (0, 80 * s, tw, 250 * s), 84 * s, 'black', WHITE, 'left', bong=True)
    dt.rectangle((0, r2[3] + 10 * s, (r2[2] - r2[0]) * P(t, .55, .4), r2[3] + 20 * s), fill=rgba(RED))
    dat(k.im, txt, x0 + o + 40 * s + tw / 2 - (1 - b) * 60 * s, cy, a=b)


def m_bong_thoai(k):  # M22: bóng thoại giấy trắng có đuôi, chữ mực, nảy + lật trục X, trôi nhẹ
    s, p, t = k.s, k.p, k.t; mw = k.w * (.7 if k.ngang else .84)
    f, dong, lp = boc(p.get('title', ''), 'bold', 72 * s, mw - 100 * s, 320 * s)
    bw = max(f.getlength(x) for x in dong) + 110 * s; bh = len(dong) * lp + 80 * s
    el = lop(bw + 40 * s, bh + 90 * s); d = ImageDraw.Draw(el); phai = p.get('tail', 'phai') != 'trai'
    sh = lop(el.width, el.height); ImageDraw.Draw(sh).rounded_rectangle((20 * s, 30 * s, 20 * s + bw, 30 * s + bh), 44 * s, fill=(0, 0, 0, 80))
    el.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14 * s)))
    d.rounded_rectangle((20 * s, 20 * s, 20 * s + bw, 20 * s + bh), 44 * s, fill=rgba(WHITE))
    tx = 20 * s + (bw * .72 if phai else bw * .28)
    d.polygon([(tx - 34 * s, 18 * s + bh), (tx + 34 * s, 18 * s + bh), (tx + (40 if phai else -40) * s, 20 * s + bh + 70 * s)], fill=rgba(WHITE))
    d.rectangle((20 * s + 44 * s, 20 * s, 20 * s + 44 * s + 60 * s, 26 * s), fill=rgba(RED))
    chu(d, p.get('title', ''), (60 * s, 46 * s, bw - 20 * s, 20 * s + bh - 26 * s), 72 * s, 'bold', INK)
    a = nay(t, 0, .55)
    dat(k.im, el, k.w / 2, k.h * .33 + math.sin(t * 2.4) * 6 * s, sc=.55 + .45 * a, rx=(1 - min(1, a)) * 40, a=min(1, P(t, 0, .2)), goc_y=1)


def m_dau_moc(k):  # M23: con dấu viền đỏ đôi, đóng mạnh từ to xuống, vòng dư ảnh lan ra
    s, p, t = k.s, k.p, k.t; mw = k.w * (.72 if k.ngang else .84)
    f, dong, lp = boc(str(p.get('title', '')).upper(), 'black', 110 * s, mw - 110 * s, 320 * s)
    bw = max(f.getlength(x) for x in dong) + 110 * s; bh = len(dong) * lp + 80 * s
    el = lop(bw + 20 * s, bh + 20 * s); d = ImageDraw.Draw(el); o = 10 * s
    d.rectangle((o, o, o + bw, o + bh), fill=(255, 255, 255, 225), outline=rgba(RED), width=int(9 * s))
    d.rectangle((o + 18 * s, o + 18 * s, o + bw - 18 * s, o + bh - 18 * s), outline=rgba(RED), width=int(3 * s))
    chu(d, str(p.get('title', '')).upper(), (o + 50 * s, o + 30 * s, o + bw - 50 * s, o + bh - 30 * s), 110 * s, 'black', RED)
    q = P(t, 0, .2); xo = float(p.get('tilt', -7))
    if t > .18:
        e = P(t, .18, .5); vong = lop(el.width, el.height); ImageDraw.Draw(vong).rectangle((o, o, o + bw, o + bh), outline=rgba(RED, 160), width=int(5 * s))
        dat(k.im, vong, k.w / 2, k.h * .5, sc=1 + e * .3, rot=xo, a=1 - e)
    dat(k.im, el, k.w / 2, k.h * .5, sc=1.9 - .9 * q, rot=xo, a=min(1, q * 2))


def m_trich_dan(k):  # M24: thẻ giấy vạch đỏ trái, ngoặc kép đỏ Lora, dòng mực đậm + dòng Lora nghiêng; mở bản lề trái
    s, p, t = k.s, k.p, k.t; bw = k.w * (.62 if k.ngang else .86); bh = 330 * s
    el, m = the(bw, bh, PAPER, 20 * s); d = ImageDraw.Draw(el)
    d.rectangle((m, m + 20 * s, m + 10 * s, m + bh - 20 * s), fill=rgba(RED))
    d.text((m + 46 * s, m - 30 * s), '“', font=E.font(190 * s, 'italic'), fill=rgba(RED))
    chu(d, p.get('title', ''), (m + 60 * s, m + 90 * s, m + bw - 50 * s, m + 210 * s), 66 * s, 'bold', INK, 'left')
    chu(d, p.get('subtitle', ''), (m + 60 * s, m + 210 * s, m + bw - 50 * s, m + bh - 24 * s), 48 * s, 'italic', RED, 'left')
    a = P(t, 0, .55)
    dat(k.im, el, k.w / 2, k.h * .7, ry=-(1 - a) * 75, a=min(1, a * 2), goc_x=0)


def m_go_chu(k):  # M25: dải giấy, chữ mực gõ từng ký tự, con trỏ đỏ, xoay nhẹ trục Y khi vào
    s, p, t = k.s, k.p, k.t; txt = str(p.get('title', '')); bw = k.w * (.74 if k.ngang else .88)
    f, dong, lp = boc(txt, 'bold', 64 * s, bw - 100 * s, 260 * s, 1.3); bh = len(dong) * lp + 70 * s
    el, m = the(bw, bh, PAPER, 16 * s, 245); d = ImageDraw.Draw(el)
    toc = max(18, len(txt) / max(.8, k.dur - 1.1)); n = int(max(0, t - .3) * toc); dem = 0; y = m + 35 * s
    for i, l in enumerate(dong):
        vis = l[:max(0, n - dem)]; dem += len(l) + 1
        d.text((m + 50 * s, y + lp / 2), vis, font=f, fill=rgba(INK), anchor='lm')
        if (n - dem < 0 and n - (dem - len(l) - 1) >= 0) or (i == len(dong) - 1 and n >= dem - 1):
            cx = m + 50 * s + f.getlength(vis) + 6 * s
            if n < len(txt) or int(t * 2.6) % 2: d.rectangle((cx, y + lp * .15, cx + 7 * s, y + lp * .85), fill=rgba(RED))
        y += lp
    a = P(t, 0, .45)
    dat(k.im, el, k.w / 2 - (1 - a) * 80 * s, k.h * .72, ry=(1 - a) * -30, a=a)


def m_emoji(k):  # M26: icon 3D trong đồng tròn trắng, vòng đỏ vẽ dần, nảy quá đà, chấm đỏ bay quanh
    s, p, t = k.s, k.p, k.t; o = 330 * s; el = lop(o + 60 * s, o + 60 * s); d = ImageDraw.Draw(el); c0 = el.width / 2
    d.ellipse((c0 - o / 2, c0 - o / 2, c0 + o / 2, c0 + o / 2), fill=rgba(WHITE, 240))
    q = P(t, .1, .7); d.arc((c0 - o / 2 - 14 * s, c0 - o / 2 - 14 * s, c0 + o / 2 + 14 * s, c0 + o / 2 + 14 * s), -90, -90 + 360 * q, fill=rgba(RED), width=int(10 * s))
    if not _icon_vao(el, p, c0, c0, int(o * .62)): chu(d, p.get('title') or '!', (c0 - o / 3, c0 - o / 3, c0 + o / 3, c0 + o / 3), 200 * s, 'black', RED)
    a = nay(t, 0, .6)
    dat(k.im, el, k.w / 2, k.h * .42 + math.sin(t * 3) * 8 * s, sc=max(.05, a), rot=(1 - min(1, a)) * 30)
    for i in range(3):
        g = t * 2.2 + i * 2.1; r = o * .62
        dat(k.im, _cham(14 * s), k.w / 2 + math.cos(g) * r, k.h * .42 + math.sin(g) * r, a=P(t, .4 + i * .1, .3))


def _cham(r):
    im = lop(2 * r, 2 * r); ImageDraw.Draw(im).ellipse((0, 0, 2 * r - 1, 2 * r - 1), fill=rgba(RED)); return im


def m_mui_ten(k):  # M27: mũi tên đỏ khối nhún theo hướng chỉ, nhãn trắng gạch đỏ
    s, p, t = k.s, k.p, k.t; h_ = p.get('dir', 'xuong'); L = 230 * s; W_ = 64 * s
    mt = lop(L + 40 * s, 2 * W_ + 60 * s); d = ImageDraw.Draw(mt); cy = mt.height / 2
    d.rectangle((10 * s, cy - W_ * .38, L - 80 * s, cy + W_ * .38), fill=rgba(RED))
    d.polygon([(L - 110 * s, cy - W_), (L + 20 * s, cy), (L - 110 * s, cy + W_)], fill=rgba(RED))
    goc = {'phai': 0, 'xuong': -90, 'trai': 180, 'len': 90}.get(h_, -90); nhun = math.sin(t * 7) * 16 * s * P(t, .3, .3)
    dx, dy = {'phai': (1, 0), 'xuong': (0, 1), 'trai': (-1, 0), 'len': (0, -1)}.get(h_, (0, 1))
    tw = k.w * (.6 if k.ngang else .8); txt = lop(tw, 220 * s); dt = ImageDraw.Draw(txt)
    r = chu(dt, p.get('title', ''), (0, 0, tw, 180 * s), 80 * s, 'black', WHITE, bong=True)
    dt.rectangle((r[0], r[3] + 6 * s, r[0] + (r[2] - r[0]) * P(t, .3, .4), r[3] + 16 * s), fill=rgba(RED))
    a = P(t, 0, .4); cx, cy0 = k.w / 2, k.h * .45; tw_ = r[2] - r[0]
    off = (L / 2 + 140 * s) if dx == 0 else (tw_ / 2 + L / 2 + 60 * s)
    dat(k.im, txt, cx, cy0, a=a)
    dat(k.im, mt.rotate(goc, Image.Resampling.BICUBIC, expand=True), cx + dx * (off + nhun), cy0 + dy * (off + nhun), a=a, sc=.6 + .4 * a)


def m_cta(k):  # M28: nút mực bo tròn có nút phát đỏ, con trỏ trắng bấm xuống, dòng Lora dưới; lật lên trục X
    s, p, t = k.s, k.p, k.t; mw = k.w * (.62 if k.ngang else .84)
    f, dong, lp = boc(p.get('title', ''), 'black', 70 * s, mw - 230 * s, 200 * s)
    bw = max(f.getlength(x) for x in dong) + 230 * s; bh = max(150 * s, len(dong) * lp + 60 * s)
    el, m = the(bw, bh, INK, bh / 2); d = ImageDraw.Draw(el); r = bh * .36; cx = m + bh / 2
    d.ellipse((cx - r, m + bh / 2 - r, cx + r, m + bh / 2 + r), fill=rgba(RED))
    d.polygon([(cx - r * .3, m + bh / 2 - r * .42), (cx + r * .5, m + bh / 2), (cx - r * .3, m + bh / 2 + r * .42)], fill=rgba(WHITE))
    chu(d, p.get('title', ''), (m + bh, m + 20 * s, m + bw - 50 * s, m + bh - 20 * s), 70 * s, 'black', WHITE, 'left')
    a = P(t, 0, .5); bam = .95 if 1.1 < t < 1.3 else 1.; cy = k.h * .68
    dat(k.im, el, k.w / 2, cy, sc=bam, rx=(1 - a) * 80, a=min(1, a * 2), goc_y=1)
    if p.get('subtitle'):
        tx = lop(k.w * .9, 90 * s); chu(ImageDraw.Draw(tx), p['subtitle'], (0, 0, tx.width, tx.height), 46 * s, 'italic', WHITE, bong=True)
        dat(k.im, tx, k.w / 2, cy + bh / 2 + 90 * s, a=P(t, .45, .4))
    tro = lop(70 * s, 90 * s); ImageDraw.Draw(tro).polygon([(4 * s, 4 * s), (4 * s, 70 * s), (22 * s, 54 * s), (34 * s, 84 * s), (46 * s, 78 * s), (34 * s, 50 * s), (58 * s, 50 * s)],
                                                          fill=rgba(WHITE), outline=rgba(INK), width=int(3 * s))
    q = P(t, .5, .55); dat(k.im, tro, k.w / 2 + bw * .32 + (1 - q) * 200 * s, cy + 40 * s + (1 - q) * 160 * s, a=q)


def m_thong_bao(k):  # M29: thẻ thông báo trắng rơi từ trên, lật trục X, ô ứng dụng đỏ chữ tắt
    s, p, t = k.s, k.p, k.t; bw = k.w * (.56 if k.ngang else .9); bh = 230 * s
    el, m = the(bw, bh, WHITE, 36 * s); d = ImageDraw.Draw(el); o = 130 * s
    d.rounded_rectangle((m + 34 * s, m + 50 * s, m + 34 * s + o, m + 50 * s + o), 30 * s, fill=rgba(RED))
    app = str(p.get('app') or 'App'); viet = ''.join(x[0] for x in app.split())[:2].upper()
    d.text((m + 34 * s + o / 2, m + 50 * s + o / 2), viet, font=E.font(60 * s, 'black'), fill=rgba(WHITE), anchor='mm')
    x0 = m + 34 * s + o + 30 * s
    d.text((x0, m + 46 * s), app.upper(), font=E.font(26 * s, 'regular'), fill=rgba(MUTED), anchor='lm')
    d.text((m + bw - 36 * s, m + 46 * s), 'vừa xong', font=E.font(26 * s, 'regular'), fill=rgba(MUTED), anchor='rm')
    chu(d, p.get('title', ''), (x0, m + 66 * s, m + bw - 36 * s, m + 120 * s), 44 * s, 'bold', INK, 'left')
    chu(d, p.get('subtitle', ''), (x0, m + 120 * s, m + bw - 36 * s, m + bh - 20 * s), 36 * s, 'regular', INK, 'left', valign='top')
    a = nay(t, 0, .6)
    dat(k.im, el, k.w / 2, k.h * .16 - (1 - min(1, a)) * 260 * s, rx=-(1 - min(1, a)) * 50, a=min(1, P(t, 0, .25)), goc_y=0)


def m_the_anh(k):  # M30: khung ảnh giấy trắng, ghim đỏ, chú thích Lora; xoay vào trục Y
    s, p, t = k.s, k.p, k.t; bw = k.w * (.5 if k.ngang else .8); ih = bw * .62; bh = ih + 130 * s
    el, m = the(bw, bh, WHITE, 10 * s); d = ImageDraw.Draw(el); pad = 22 * s
    im = anh(p['image'], bw - 2 * pad, ih) if p.get('image') else None
    if im is not None: dan(el, im, m + pad, m + pad)
    else:
        d.rectangle((m + pad, m + pad, m + bw - pad, m + pad + ih), fill=rgba(T['grid']))
        d.text((m + bw / 2, m + pad + ih / 2), 'ẢNH', font=E.font(70 * s, 'black'), fill=rgba(WHITE), anchor='mm')
    chu(d, p.get('title', ''), (m + pad, m + pad + ih + 10 * s, m + bw - pad, m + bh - 14 * s), 50 * s, 'italic', INK)
    d.ellipse((m + bw / 2 - 20 * s, m - 6 * s, m + bw / 2 + 20 * s, m + 34 * s), fill=rgba(RED))
    a = P(t, 0, .7)
    dat(k.im, el, k.w / 2, k.h * .45, rot=-2 - (1 - a) * 6, ry=(1 - a) * 40, sc=.85 + .15 * a, a=min(1, a * 2))


def m_chu_sau(k):  # M31: chữ khổng lồ đậm (dòng 1 trắng, dòng 2 đỏ), mỗi dòng dâng lên sau mặt nạ
    s, p, t = k.s, k.p, k.t; ds = str(p.get('title', '')).split('\n'); kk = .45 if k.cp else 1.
    mw = k.w * (.94 if not k.cp else .7); y = k.h * (.06 if k.ngang else .12) if not k.cp else k.h * .06
    for i, l in enumerate(ds[:2]):
        f, dong, lp = boc(l, 'black', (360 if i == 0 else 250) * s * kk, mw, (480 if i == 0 else 300) * s * kk, 1.02)
        el = lop(mw, len(dong) * lp + 20 * s); d = ImageDraw.Draw(el)
        for j, x in enumerate(dong): d.text((mw / 2, j * lp + lp / 2), x, font=f, fill=rgba(WHITE if i == 0 else RED), anchor='mm')
        a = P(t, i * .2, .6); off = (1 - a) * el.height; mask = lop(el.width, el.height); dan(mask, el, 0, off)
        dan(k.im, mask, (k.w - mw) / 2, y); y += el.height


# ================= CẢNH BẢNG (toàn màn / bản phủ nhỏ) =================
def _tieu_de(k, box, size=72):
    d = k.d; s = k.s; p = k.p; x0, y0, x1, y1 = box; a = int(255 * P(k.t, 0, .35))
    if p.get('label'):
        chu(d, p['label'], (x0, y0, x1, y0 + (y1 - y0) * .32), 34 * s, 'regular', INK, a=a); y0 += (y1 - y0) * .32
    chu(d, p.get('title', ''), (x0, y0, x1, y1), size * s, 'bold', INK, a=a)


def _khung(k):
    """Vùng vẽ + cờ hướng: bản phủ nhỏ = dải ngang."""
    s = k.s
    if k.cp: return (40 * s, 30 * s, k.w - 40 * s, k.h - 30 * s)
    return (k.w * .08, k.h * (.1 if k.ngang else .14), k.w * .92, k.h * (.9 if k.ngang else .86))


def m_checklist(k):  # M32: danh sách tick đỏ vẽ dần, dòng mực, kẻ mảnh; mục trượt vào có quán tính
    s, p, t = k.s, k.p, k.t; ds = p.get('items') or []; n = max(1, len(ds)); x0, y0, x1, y1 = _khung(k)
    th = (y1 - y0) * (.2 if not k.cp else .22) if p.get('title') else 0
    if th: _tieu_de(k, (x0, y0, x1, y0 + th), 66 if k.cp else 80)
    cols = (n if n <= 3 else math.ceil(n / 2)) if k.cp else (2 if k.ngang and n > 4 else 1); rows = math.ceil(n / cols)
    cw = (x1 - x0) / cols; rh = min((150 if k.cp else 210) * s, (y1 - y0 - th) / rows); yb = y0 + th + (y1 - y0 - th - rh * rows) / 2
    for i, it in enumerate(ds):
        hx = k.hien(i, n); a = P(t, hx, .4); c, r = i % cols, i // cols; X = x0 + c * cw; Y = yb + r * rh
        if a <= 0: continue
        el = lop(cw - 20 * s, rh); d = ImageDraw.Draw(el)
        d.line((rh * .9, rh - 2 * s, el.width, rh - 2 * s), fill=rgba(T['grid']), width=max(1, int(2 * s)))
        tick(d, rh * .42, rh / 2, rh * .32, P(t, hx + .15, .35), w=max(3, 9 * s))
        chu(d, str(it), (rh * .9, 6 * s, el.width - 10 * s, rh - 8 * s), (52 if k.cp else 76) * s, 'regular', INK, 'left')
        dan(k.im, mo(el, a), X + (1 - a) * -70 * s, Y)


def m_the_viec(k):  # M33: lưới thẻ mực đánh số, lật trục Y từng thẻ như lật bài
    s, p, t = k.s, k.p, k.t; ds = p.get('items') or []; n = max(1, len(ds)); x0, y0, x1, y1 = _khung(k)
    th = (y1 - y0) * .2 if p.get('title') else 0
    if th: _tieu_de(k, (x0, y0, x1, y0 + th), 66 if k.cp else 80)
    cols = min(n, 3 if n != 4 else 4) if k.cp else ((n if n <= 4 else 3) if k.ngang else 2); rows = math.ceil(n / cols); g = 24 * s
    cw = (x1 - x0 - g * (cols - 1)) / cols; ch = min(cw * (.75 if k.ngang or k.cp else 1.),  (y1 - y0 - th - g * (rows - 1)) / rows); yb = y0 + th + (y1 - y0 - th - rows * ch - g * (rows - 1)) / 2
    for i, it in enumerate(ds):
        hx = k.hien(i, n); a = P(t, hx, .45)
        if a <= 0: continue
        el, m = the(cw, ch, INK if a > .5 else RED, 18 * s); d = ImageDraw.Draw(el)
        if a > .5:
            d.text((m + 26 * s, m + 32 * s), f'0{i + 1}', font=E.font(30 * s, 'regular'), fill=rgba(WHITE, 200), anchor='lm')
            d.rectangle((m + 26 * s, m + 56 * s, m + 70 * s, m + 62 * s), fill=rgba(RED))
            chu(d, str(it), (m + 26 * s, m + 70 * s, m + cw - 26 * s, m + ch - 20 * s), (46 if k.cp else 66) * s, 'bold', WHITE, 'left')
        c, r = i % cols, i // cols
        dat(k.im, el, x0 + c * (cw + g) + cw / 2, yb + r * (ch + g) + ch / 2, ry=-((1 - a) / .5) * 90 if a > .5 else (a / .5) * 90, a=1)


def m_the_nhom(k):  # M34: khối đầu mục (thanh đỏ nhãn + tiêu đề mực) + danh sách gạch đỏ theo thước đỏ dọc
    s, p, t = k.s, k.p, k.t; ds = p.get('items') or []; n = max(1, len(ds)); x0, y0, x1, y1 = _khung(k); doc = not k.ngang and not k.cp
    if doc: hb, lb = (x0, y0, x1, y0 + (y1 - y0) * .3), (x0 + 30 * s, y0 + (y1 - y0) * .36, x1, y1)
    else: xm = x0 + (x1 - x0) * (.38 if not k.cp else .34); hb, lb = (x0, y0, xm - 30 * s, y1), (xm + 30 * s, y0, x1, y1)
    a = P(t, 0, .45); hd = lop(hb[2] - hb[0], hb[3] - hb[1]); d = ImageDraw.Draw(hd)
    lab = p.get('label', '')
    if lab:
        f = E.font(40 * s, 'bold'); tw = f.getlength(lab) + 34 * s; cy = hd.height * (.28 if not doc else .2)
        d.rectangle((0, cy - 34 * s, tw, cy + 34 * s), fill=rgba(RED)); d.text((17 * s, cy), lab, font=f, fill=rgba(WHITE), anchor='lm')
    chu(d, p.get('title', ''), (0, hd.height * (.4 if not doc else .38), hd.width, hd.height * .95), (90 if k.cp else 120) * s, 'black', INK, 'left', valign='top')
    dat(k.im, hd, (hb[0] + hb[2]) / 2, (hb[1] + hb[3]) / 2, ry=-(1 - a) * 70, a=a, goc_x=0)
    rh = min((150 if not k.cp else 110) * s, (lb[3] - lb[1]) / n); yb = (lb[1] + lb[3]) / 2 - rh * n / 2
    k.d.rectangle((lb[0], yb, lb[0] + 8 * s, yb + rh * n * P(t, .2, .8)), fill=rgba(RED))
    for i, it in enumerate(ds):
        hx = k.hien(i, n); b = P(t, hx, .4)
        if b <= 0: continue
        el = lop(lb[2] - lb[0], rh); de = ImageDraw.Draw(el)
        de.rectangle((8 * s, rh / 2 - 4 * s, 8 * s + 44 * s * b, rh / 2 + 4 * s), fill=rgba(RED))
        chu(de, str(it), (80 * s, 4 * s, el.width - 10 * s, rh - 4 * s), (50 if k.cp else 62) * s, 'bold', INK, 'left')
        dan(k.im, mo(el, b), lb[0] + (1 - b) * 60 * s, yb + i * rh)


def m_so_do(k):  # M35: tâm tròn đỏ, nan mực vẽ dần ra thẻ giấy viền mực đặt quanh elip
    s, p, t = k.s, k.p, k.t; ds = p.get('items') or []; n = max(1, len(ds)); x0, y0, x1, y1 = _khung(k)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; rx, ry = (x1 - x0) * .36, (y1 - y0) * (.36 if k.ngang or k.cp else .3)
    hub = min(x1 - x0, y1 - y0) * (.32 if k.cp else .28); cw, ch = ((300 if k.cp else 380) * s, (100 if k.cp else 130) * s)
    goc = lambda i: (math.pi if i == 0 else 0) if n == 2 else -math.pi / 2 + i * 2 * math.pi / n + (math.pi / 4 if n == 4 else 0)  # noqa: E731
    for i in range(len(ds)):
        q = P(t, k.hien(i, n) - .2, .35); ex, ey = cx + math.cos(goc(i)) * rx, cy + math.sin(goc(i)) * ry
        if q > 0: k.d.line((cx, cy, cx + (ex - cx) * q, cy + (ey - cy) * q), fill=rgba(INK), width=int(5 * s))
    a = nay(t, 0, .5); hb = lop(hub, hub); d = ImageDraw.Draw(hb); d.ellipse((0, 0, hub - 1, hub - 1), fill=rgba(RED))
    if not _icon_vao(hb, p, hub / 2, hub / 2, int(hub * .55)): chu(d, p.get('title') or '•', (hub * .14, hub * .2, hub * .86, hub * .8), 70 * s, 'black', WHITE)
    dat(k.im, hb, cx, cy, sc=max(.05, a))
    for i, it in enumerate(ds):
        b = P(t, k.hien(i, n), .4)
        if b <= 0: continue
        el, m = the(cw, ch, PAPER, 16 * s, vien=INK, vw=4 * s); chu(ImageDraw.Draw(el), str(it), (m + 18 * s, m + 10 * s, m + cw - 18 * s, m + ch - 10 * s), (44 if k.cp else 52) * s, 'bold', INK)
        ex = min(x1 - cw / 2, max(x0 + cw / 2, cx + math.cos(goc(i)) * rx)); ey = min(y1 - ch / 2, max(y0 + ch / 2, cy + math.sin(goc(i)) * ry))
        dat(k.im, el, ex, ey, rx=(1 - b) * 70, sc=.8 + .2 * b, a=min(1, b * 2))


def m_dong_tg(k):  # M36: các mốc là thẻ xếp bậc thang (lên dần), lật trục X vào gần cùng lúc, mốc đang nói chuyển đỏ
    s, p, t = k.s, k.p, k.t; ds = p.get('items') or []; n = max(1, len(ds)); x0, y0, x1, y1 = _khung(k)
    th = (y1 - y0) * .16 if p.get('label') else 0
    if th: chu(k.d, p['label'], (x0, y0, x1, y0 + th), (60 if k.cp else 76) * s, 'bold', INK, a=int(255 * P(t, 0, .3)))
    cur = -1
    for i in range(len(ds)):
        if t >= k.hien(i, n): cur = i
    doc = not k.ngang and not k.cp; g = 18 * s
    if doc: cw, ch = (x1 - x0) * .66, min(300 * s, (y1 - y0 - th - g * (n - 1)) / n); y_doc = y0 + th + (y1 - y0 - th - n * ch - g * (n - 1)) / 2
    else: cw, ch = (x1 - x0 - g * (n - 1)) / n, min((200 if k.cp else 300) * s, (y1 - y0 - th) * (.62 if k.cp else .55))
    for i, it in enumerate(ds):
        nhan, txt = (it.get('nhan', ''), it.get('chu', '')) if isinstance(it, dict) else ('', str(it))
        vao = P(t, i * .08, .45); on = i == cur; qua = i < cur
        el, m = the(cw, ch, RED if on else INK, 16 * s, 255 if (on or qua) else 150); d = ImageDraw.Draw(el)
        d.text((m + 24 * s, m + 44 * s), str(nhan or i + 1), font=E.font((44 if k.cp else 60) * s, 'black'), fill=rgba(WHITE, 255 if (on or qua) else 170), anchor='lm')
        chu(d, txt, (m + 24 * s, m + 84 * s, m + cw - 20 * s, m + ch - 16 * s), (44 if k.cp else 62) * s, 'bold', WHITE, 'left', a=255 if (on or qua) else 170)
        if doc: X = x0 + (x1 - x0 - cw) * i / max(1, n - 1) + cw / 2; Y = y_doc + i * (ch + g) + ch / 2
        else:
            X = x0 + i * (cw + g) + cw / 2; bac = (y1 - y0 - th - ch) * (.0 if k.cp else .8)
            Y = y1 - ch / 2 - (bac * i / max(1, n - 1) if not k.cp else (y1 - y0 - th - ch) / 2) - (0 if not k.cp else 0)
        dat(k.im, el, X, Y - (8 * s if on else 0), rx=(1 - vao) * -85, a=min(1, vao * 2), goc_y=0, sc=1.03 if on else 1)


def m_dem_so(k):  # M37: số mực đếm lên trong vòng đỏ quét theo tiến độ, đơn vị đỏ, nhãn Lora
    s, p, t = k.s, k.p, k.t; x0, y0, x1, y1 = _khung(k); v = float(p.get('number', 0)); tu = float(p.get('from', 0))
    le = int(p.get('le', 0)); q = P(t, .2, 1.4); cur = tu + (v - tu) * q
    so = f"{cur:,.{le}f}".replace(',', '§').replace('.', ',').replace('§', '.'); dv = str(p.get('unit', ''))
    R = min(x1 - x0, y1 - y0) * (.42 if k.cp else .36)
    cx, cy = (x0 + R + 20 * s, (y0 + y1) / 2) if k.cp else ((x0 + x1) / 2, y0 + (y1 - y0) * (.42 if k.ngang else .4))
    k.d.ellipse((cx - R, cy - R, cx + R, cy + R), outline=rgba(T['grid']), width=int(14 * s))
    k.d.arc((cx - R, cy - R, cx + R, cy + R), -90, -90 + 360 * q, fill=rgba(RED), width=int(14 * s))
    f, _, _ = boc(so + dv, 'black', 230 * s, R * 1.5, R * .9)
    tw = f.getlength(so); f2 = E.font(f.size * .45, 'black'); tw2 = f2.getlength(dv)
    k.d.text((cx - (tw + tw2) / 2, cy), so, font=f, fill=rgba(INK), anchor='lm'); k.d.text((cx - (tw + tw2) / 2 + tw + 6 * s, cy + f.size * .18), dv, font=f2, fill=rgba(RED), anchor='lm')
    b = int(255 * P(t, .6, .4))
    if k.cp: chu(k.d, p.get('title', ''), (cx + R + 60 * s, y0, x1, y1), 60 * s, 'italic', INK, 'left', a=b)
    else: chu(k.d, p.get('title', ''), (x0, cy + R + 40 * s, x1, min(y1, cy + R + 260 * s)), 76 * s, 'italic', INK, a=b)


def m_so_sanh(k):  # M38: thẻ mực trái (✕ xám) và thẻ đỏ phải (✓ trắng) mở bản lề khi tới lượt
    s, p, t = k.s, k.p, k.t; x0, y0, x1, y1 = _khung(k); L, R = p.get('left') or {}, p.get('right') or {}
    th = (y1 - y0) * .16 if p.get('title') else 0
    if th: _tieu_de(k, (x0, y0, x1, y0 + th), 60 if k.cp else 76)
    doc = not k.ngang and not k.cp; g = 40 * s
    cw, ch = ((x1 - x0), (y1 - y0 - th - g) / 2) if doc else ((x1 - x0 - g) / 2, (y1 - y0 - th) * .96)
    hien = p.get('compare', 1.2)
    for j, S in enumerate((L, R)):
        el, m = the(cw, ch, RED if j else INK, 22 * s); d = ImageDraw.Draw(el); ds = (S.get('items') or [])[:5]
        d.text((m + 34 * s, m + 44 * s), 'SAU' if j else 'TRƯỚC', font=E.font(28 * s, 'regular'), fill=rgba(WHITE, 210), anchor='lm')
        chu(d, S.get('title', ''), (m + 34 * s, m + 70 * s, m + cw - 30 * s, m + 70 * s + ch * .22), (54 if k.cp else 70) * s, 'black', WHITE, 'left')
        ih = min((70 if k.cp else 96) * s, (ch - ch * .22 - 110 * s) / max(1, len(ds)))
        for i, x in enumerate(ds):
            yy = m + 90 * s + ch * .22 + i * ih + ih / 2
            if j: tick(d, m + 54 * s, yy, ih * .3, P(t, hien + .3 + i * .15, .3), WHITE, 6 * s)
            else: d.line((m + 40 * s, yy - 12 * s, m + 64 * s, yy + 12 * s), fill=rgba(MUTED), width=int(5 * s)); d.line((m + 64 * s, yy - 12 * s, m + 40 * s, yy + 12 * s), fill=rgba(MUTED), width=int(5 * s))
            chu(d, str(x), (m + 90 * s, yy - ih / 2, m + cw - 30 * s, yy + ih / 2), (40 if k.cp else 50) * s, 'bold', WHITE if j else (220, 214, 210, 255), 'left')
        X = x0 + cw / 2 + (0 if doc else j * (cw + g)); Y = y0 + th + ch / 2 + (j * (ch + g) if doc else 0)
        if j: a = P(t, hien, .55); dat(k.im, el, X, Y, **({'rx': -(1 - a) * 90, 'goc_y': 0} if doc else {'ry': -(1 - a) * 95, 'goc_x': 0}), a=1 if a > 0 else 0)
        else: a = P(t, 0, .4); dat(k.im, el, X - (1 - a) * 60 * s, Y, a=a)


def m_bieu_do(k):  # M39: cột mực mọc lên có nảy, cột cuối đỏ, số đậm trên đỉnh, nhãn dưới chân
    s, p, t = k.s, k.p, k.t; ds = p.get('items') or []; n = max(1, len(ds)); x0, y0, x1, y1 = _khung(k)
    th = (y1 - y0) * .16 if p.get('title') else 0
    if th: _tieu_de(k, (x0, y0, x1, y0 + th), 60 if k.cp else 76)
    vs = [float(x.get('value', 0) or 0) for x in ds]; mx = max([abs(v) for v in vs] + [1e-9]); dv = str(p.get('unit', ''))
    lab = (60 if k.cp else 110) * s; top = (60 if k.cp else 100) * s; base = y1 - lab; hmax = base - (y0 + th) - top
    cw = (x1 - x0) / n; bw = min(cw * .56, 220 * s)
    k.d.line((x0, base, x0 + (x1 - x0) * P(t, 0, .4), base), fill=rgba(INK), width=int(5 * s))
    for i, v in enumerate(vs):
        a = min(1.08, nay(t, k.hien(i, n), .7)); h = abs(v) / mx * hmax * max(0, a); cx = x0 + cw * (i + .5)
        if a > 0: k.d.rectangle((cx - bw / 2, base - h, cx + bw / 2, base), fill=rgba(RED if i == n - 1 else INK))
        le = len(str(ds[i].get('value', '')).split('.')[1]) if '.' in str(ds[i].get('value', '')) and not str(ds[i].get('value', '')).endswith('.0') else 0
        so = f"{v * min(1, max(0, a)):,.{le}f}".replace(',', '§').replace('.', ',').replace('§', '.') + dv
        b = int(255 * min(1, max(0, a)))
        chu(k.d, so, (cx - cw / 2, base - h - top, cx + cw / 2, base - h - 8 * s), (50 if k.cp else 72) * s, 'black', RED if i == n - 1 else INK, a=b)
        chu(k.d, str(ds[i].get('label', '')), (cx - cw / 2 + 6 * s, base + 10 * s, cx + cw / 2 - 6 * s, y1), (34 if k.cp else 44) * s, 'regular', INK, a=b)


def m_so_lon(k):  # M40: số khổng lồ đỏ rơi xuống lật trục X có nảy, gạch mực dày, nhãn mực đậm trượt lên
    s, p, t = k.s, k.p, k.t; x0, y0, x1, y1 = _khung(k); so = str(p.get('title', '')); nh = str(p.get('subtitle', ''))
    if k.cp: nb, lb = (x0, y0, x0 + (x1 - x0) * .42, y1), (x0 + (x1 - x0) * .46, y0, x1, y1)
    else: nb, lb = (x0, y0, x1, y0 + (y1 - y0) * .68), (x0, y0 + (y1 - y0) * .72, x1, y1)
    f, _, _ = boc(so, 'black', 640 * s, nb[2] - nb[0], nb[3] - nb[1], 1.0)
    el = lop(nb[2] - nb[0], nb[3] - nb[1]); d = ImageDraw.Draw(el); d.text((el.width / 2, el.height / 2), so, font=f, fill=rgba(RED), anchor='mm')
    a = nay(t, 0, .6); dat(k.im, el, (nb[0] + nb[2]) / 2, (nb[1] + nb[3]) / 2, rx=(1 - min(1, a)) * -80, sc=.7 + .3 * a, a=min(1, P(t, 0, .2)), goc_y=1)
    q = P(t, .35, .45); bx = (lb[0] + lb[2]) / 2 if not k.cp else lb[0]
    tx = lop(lb[2] - lb[0], lb[3] - lb[1]); dt = ImageDraw.Draw(tx)
    r = chu(dt, nh, (0, 30 * s, tx.width, tx.height), (70 if k.cp else 84) * s, 'black', INK, 'left' if k.cp else 'center', valign='center' if k.cp else 'top')
    w_ = (r[2] - r[0]) * P(t, .5, .4); cx0 = r[0] if k.cp else (r[0] + r[2]) / 2 - (r[2] - r[0]) / 2
    dt.rectangle((cx0, r[1] - 22 * s, cx0 + w_, r[1] - 10 * s), fill=rgba(INK))
    dan(k.im, mo(tx, q), lb[0], lb[1] + (1 - q) * 60 * s)


MAU = {  # id: (tên, kiểu, lớp phủ?, hàm)
    'M19': ('Từ khóa thẻ giấy', 'tag', True, m_tu_khoa), 'M20': ('Cảnh báo tấm mực', 'warn', True, m_canh_bao),
    'M21': ('Đồng xu icon', 'icon-coin', True, m_the_icon), 'M22': ('Bóng thoại giấy', 'bubble', True, m_bong_thoai),
    'M23': ('Con dấu đỏ', 'stamp', True, m_dau_moc), 'M24': ('Trích dẫn thẻ giấy', 'quote-card', True, m_trich_dan),
    'M25': ('Gõ chữ', 'type', True, m_go_chu), 'M26': ('Icon nảy', 'emoji', True, m_emoji),
    'M27': ('Mũi tên khối', 'arrow', True, m_mui_ten), 'M28': ('Nút hành động', 'button', True, m_cta),
    'M29': ('Thông báo', 'notify', True, m_thong_bao), 'M30': ('Khung ảnh', 'photo', True, m_the_anh),
    'M31': ('Chữ sau người', 'behind', True, m_chu_sau),
    'M32': ('Checklist tick đỏ', 'list-check', False, m_checklist), 'M33': ('Lưới thẻ việc', 'task-grid', False, m_the_viec),
    'M34': ('Nhóm việc', 'group', False, m_the_nhom), 'M35': ('Sơ đồ nhánh', 'hub', False, m_so_do),
    'M36': ('Bậc thang mốc', 'stairs', False, m_dong_tg), 'M37': ('Vòng đếm số', 'ring-count', False, m_dem_so),
    'M38': ('So sánh bản lề', 'versus', False, m_so_sanh), 'M39': ('Biểu đồ cột', 'bars', False, m_bieu_do),
    'M40': ('Số lớn rơi', 'big-number', False, m_so_lon),
}
TU_CO = set(MAU)  # mẫu tự co theo khổ, vẽ thẳng ở khung ra


def _bao(im, t, dur, w, h, s):
    """Vào/ra chung: phóng nhẹ + mờ dần cuối."""
    vao = P(t, 0, .22); ra = P(t, max(.25, dur - .22), .2); a = vao * (1 - ra)
    if a < .999: im.putalpha(im.getchannel('A').point(lambda x: int(x * a)))
    return im


def _the_nho(noi, k):
    """Đặt nội dung (đã vẽ trong dải) lên thẻ giấy sát đáy khung ra."""
    s = k['s']; w, h = k['w'], k['h']; bw, bh = noi.size
    el, m = the(bw, bh, PAPER, 24 * s, 246); ImageDraw.Draw(el).rounded_rectangle((m, m, m + 12 * s, m + bh), 6 * s, fill=rgba(RED))
    el.alpha_composite(noi, (m, m)); out = lop(w, h); a = P(k['t'], 0, .45)
    dat(out, el, w / 2, h - h * .06 - bh / 2, rx=(1 - a) * 30, a=a, goc_y=1)
    return out


def _dai(w, h, s):
    return (int(min(w * .72, 1320 * s)) if w > h else int(w * .92)), int((430 if w > h else 400) * s)


_frame_goc = E.frame


def frame(template, t, duration=3, w=1080, h=1920, props=None, transparent=None):
    props = props or {}
    if template not in MAU:
        if not props.get('compact'): return _frame_goc(template, t, duration, w, h, props, transparent)
        # mẫu gốc (M03/M15…) ở bản phủ nhỏ: vẽ trong suốt khổ dọc, cắt phần chữ, đặt lên dải thẻ giấy
        s = min(w, h) / 1080; g = _frame_goc(template, t, duration, int(1080 * s), int(1920 * s), {k: v for k, v in props.items() if k != 'compact'}, True)
        bb = _frame_goc(template, min(duration * .6, 1.5), duration, int(1080 * s), int(1920 * s), {k: v for k, v in props.items() if k != 'compact'}, True).getbbox()
        dw, dh = _dai(w, h, s)
        if bb: g = g.crop(bb)
        k_ = min((dw - 60 * s) / max(1, g.width), (dh - 40 * s) / max(1, g.height), 1.2)
        g = g.resize((max(1, int(g.width * k_)), max(1, int(g.height * k_))), Image.Resampling.LANCZOS)
        noi = lop(dw, dh); dan(noi, g, (dw - g.width) / 2, (dh - g.height) / 2)
        return _bao(_the_nho(noi, {'s': s, 'w': w, 'h': h, 't': t}), t, duration, w, h, s)
    ten, kieu, phu, ham = MAU[template]; s = min(w, h) / 1080
    if props.get('compact') and not phu:
        dw, dh = _dai(w, h, s); kk = K(dw, dh, t, duration, props); kk.s = s; ham(kk)
        return _bao(_the_nho(kk.im, {'s': s, 'w': w, 'h': h, 't': t}), t, duration, w, h, s)
    kk = K(w, h, t, duration, props); ham(kk); im = _bao(kk.im, t, duration, w, h, s)
    tsp = phu if transparent is None else transparent
    if not tsp:
        bg = E.background(w, h, 'paper').copy(); bg.alpha_composite(im); return bg
    return im


E.frame = frame
for _id, (_ten, _kieu, _phu, _) in MAU.items():
    if not any(r[0] == _id for r in E.TEMPLATES): E.TEMPLATES.append((_id, _ten, _kieu, _phu, {}))
