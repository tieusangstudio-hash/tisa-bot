#!/usr/bin/env python3
"""Ảnh bìa (nguyên tắc 6): chọn khung đẹp + 4 mẫu khác hẳn nhau, tách người khỏi nền, chữ KHÔNG che đầu.

1) Ứng viên:  python bia.py ung-vien --vao video.mp4 --du-an DU_AN [--so 16]
   -> DU_AN/bia/ung-vien.jpg (có số giây + điểm nét). AI MỞ ẢNH, chọn khung mắt mở, miệng không méo.
2) Làm bìa:   python bia.py lam --vao video.mp4 --du-an DU_AN --giay 2.0 \
                 --tieu-de "1 MÌNH|LÀM 5 VIỆC?" --phu "GIAO HẾT CHO|AI AGENT" \
                 --viec "Viết bài:viet,Dựng video:video,Quảng cáo:loa,Trả lời khách:chat" --so 5 [--phong-cach pc.json] [--mau studio,chia-doi,toi-gian,so-lon]
   -> DU_AN/bia/bia_<mau>.jpg + bia/ghep.jpg (4 mẫu cạnh nhau, khung xanh = vùng hiện trên lưới 3:4)
3) Đủ bìa 3 nền tảng từ 1 mẫu đã chọn (TikTok 1080x1920, Facebook, YouTube 1280x720) + ảnh kiểm khung cắt:
   python bia.py nen-tang --vao video.mp4 --du-an DU_AN --giay 2.0 --tieu-de "..|.." --phu "..|.." --mau studio
   -> DU_AN/bia/nen-tang/bia-tiktok.jpg, bia-facebook.jpg, bia-youtube.jpg, kiem-cat.jpg
4) Chèn bìa vào khung đầu (0,1 s) của thành phẩm, để TikTok/Reels/Shorts lấy khung đầu làm bìa:
   python bia.py chen --vao DU_AN/xuat/thanh-pham_1080x1920.mp4 --du-an DU_AN --bia DU_AN/bia/bia_studio.jpg
   -> DU_AN/xuat/thanh-pham_1080x1920_bia.mp4 (không mã hóa lại video chính, chạy vài giây)
"""
import argparse, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import SR, PhongCach, chay, doc_khung, ffmpeg, font, icon, mot_khung, tham_so_video, thong_tin  # noqa: E402
from tach_nen import TachNen  # noqa: E402

W, H = 1080, 1920


def ung_vien(a):
    info = thong_tin(a.vao); T = info["thoi_luong"]; ds = []
    for t in np.linspace(0.4, T - 0.4, a.so):
        for f in doc_khung(a.vao, 360, 640, ss=float(t)):
            g = np.asarray(Image.fromarray(f).convert("L"), float)
            net = float(np.var(g[1:-1, 1:-1] * 4 - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]))
            ds.append((t, net, Image.fromarray(f))); break
    pc = PhongCach(); cot = 8; hang = (len(ds) + cot - 1) // cot
    bang = Image.new("RGB", (cot * 360, hang * 640)); d = ImageDraw.Draw(bang)
    for i, (t, net, im) in enumerate(ds):
        x, y = (i % cot) * 360, (i // cot) * 640; bang.paste(im, (x, y))
        d.rectangle((x, y, x + 250, y + 40), fill=(0, 0, 0)); d.text((x + 8, y + 6), f"{t:.1f}s  nét {net:.0f}", font=font(pc, "vua", 24), fill=(255, 230, 0))
    os.makedirs(os.path.join(a.du_an, "bia"), exist_ok=True); p = os.path.join(a.du_an, "bia", "ung-vien.jpg")
    bang.save(p, quality=85); print("Ảnh ứng viên:", p, "-> mở ảnh, chọn khung mắt mở, miệng khép/cười, mặt nét.")


def cat_nguoi(a):
    im = mot_khung(a.vao, a.giay, W, H).convert("RGB")
    im = ImageEnhance.Contrast(im).enhance(1.06); im = ImageEnhance.Color(im).enhance(1.05)
    tn = TachNen(); mn = tn.mat_na(np.asarray(im))
    if mn is None: raise SystemExit("Không tách được người (thiếu onnxruntime/OpenCV) -> chỉ làm được mẫu 'so-lon'.")
    m = Image.fromarray((np.clip((mn - 0.27) / 0.6, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))
    p = im.convert("RGBA"); p.putalpha(m)
    bb = m.point(lambda v: 255 if v > 128 else 0).getbbox()
    p = p.crop((0, bb[1], W, H)) if bb else p
    return im, p


def phong(p, s): return p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS)


def vien(p, px, mau):
    a = p.getchannel("A").filter(ImageFilter.MaxFilter(px * 2 + 1)); o = Image.new("RGBA", p.size, mau[:3] + (0,)); o.putalpha(a); o.alpha_composite(p); return o


def bong(p, blur=30, op=150, dy=20):
    s = Image.new("RGBA", (p.width + 200, p.height + 200), (0, 0, 0, 0))
    a = p.getchannel("A").point(lambda v: int(v * op / 255)).filter(ImageFilter.GaussianBlur(blur))
    sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(a); s.alpha_composite(sh, (100, 100 + dy)); s.alpha_composite(p, (100, 100)); return s


def chu(d, xy, t, f, fill, sw=0):
    d.text(xy, t, font=f, fill=fill, anchor="mm", stroke_width=sw, stroke_fill=(10, 10, 10))


def vua(pc, vai, t, co, rmax):
    while co > 20 and font(pc, vai, co).getlength(t) > rmax: co -= 4
    return font(pc, vai, co)


def the_chu(pc, t, co, nen, mau, xoay=0):
    f = vua(pc, "dam", t, co, 900); w = int(f.getlength(t)) + 72; h = int(f.size * 1.25) + 36
    c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(c); d.rounded_rectangle((0, 0, w - 1, h - 1), 18, fill=nen)
    d.text((w / 2, h / 2 + 2), t, font=f, fill=mau, anchor="mm")
    return c.rotate(xoay, resample=Image.BICUBIC, expand=True) if xoay else c


def dat_nguoi(nen, p, y_chu_duoi, s=1.0, them=0):
    """Đặt người sát đáy, nhưng đỉnh đầu luôn thấp hơn khối chữ >= 60 px (chữ không che đầu)."""
    q = p; x = 540 - q.width / 2; y = H - q.height + them
    dinh = y + 100  # bong() thêm lề 100
    if dinh < y_chu_duoi + 60: y += (y_chu_duoi + 60 - dinh)
    nen.alpha_composite(q, (int(x), int(y)))


def lam(a, cat=None):
    pc = PhongCach(a.phong_cach); RED = pc.mau("mau_chinh"); BK = pc.mau("mau_toi"); WH = pc.mau("mau_sang")
    goc, nguoi = cat or cat_nguoi(a)
    td = (a.tieu_de or "TIÊU ĐỀ|VIDEO").split("|"); ph = (a.phu or "|").split("|") + [""]
    viec = [v.split(":") for v in a.viec.split(",")] if a.viec else []
    os.makedirs(os.path.join(a.du_an, "bia"), exist_ok=True); ra = []
    mau = a.mau.split(",")
    if "studio" in mau:
        im = Image.new("RGBA", (W, H), BK); g = Image.new("L", (W, H), 0); ImageDraw.Draw(g).ellipse((-200, 700, 1280, 2100), fill=255)
        r = Image.new("RGBA", (W, H), RED); r.putalpha(g.filter(ImageFilter.GaussianBlur(160)).point(lambda v: int(v * .85))); im.alpha_composite(r)
        st = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(st)
        for i in range(-4, 14): x = i * 140; ds.polygon([(x, H), (x + 40, H), (x + 640, 0), (x + 600, 0)], fill=(255, 255, 255, 14))
        im.alpha_composite(st); d = ImageDraw.Draw(im)
        f1 = vua(pc, "dam", td[0], 200, 960); chu(d, (540, 410), td[0], f1, WH, 8)
        y_duoi = 410 + f1.size * 0.5
        if len(td) > 1:
            c = the_chu(pc, td[1], 112, RED, WH, -3); im.alpha_composite(c, (540 - c.width // 2, 600 - c.height // 2)); y_duoi = 600 + c.height / 2
        dat_nguoi(im, bong(vien(phong(nguoi, 1.08), 10, WH), 40, 170), y_duoi)
        for (v, (x, y, rr)) in zip(viec[:4], [(175, 900, 6), (905, 850, -6), (150, 1090, -5), (915, 1050, 5)]):
            f = font(pc, "vua", 40); w = int(f.getlength(v[0])) + 110; h = 84
            c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); dc = ImageDraw.Draw(c); dc.rounded_rectangle((0, 0, w - 1, h - 1), 42, fill=WH)
            e = icon(v[1], 46) if len(v) > 1 else None
            if e: c.alpha_composite(e, (20, 19))
            dc.text((80, h / 2 + 2), v[0], font=f, fill=BK, anchor="lm"); dc.line((14, h / 2, w - 14, h / 2), fill=RED, width=7)
            c = c.rotate(rr, resample=Image.BICUBIC, expand=True); im.alpha_composite(c, (int(x - c.width / 2), int(y - c.height / 2)))
        if ph[0] or ph[1]:
            im.alpha_composite(Image.new("RGBA", (W, H - 1380), BK[:3] + (245,)), (0, 1380)); d = ImageDraw.Draw(im); d.rectangle((0, 1380, W, 1390), fill=RED)
            e = icon(a.icon, 120)
            x0 = 250 if e else 110
            if e: im.alpha_composite(e, (110, 1425))
            d.text((x0, 1450), ph[0], font=vua(pc, "vua", ph[0], 56, 900 - x0), fill=(220, 220, 220, 255), anchor="lm")
            d.text((x0 - 2, 1528), ph[1], font=vua(pc, "dam", ph[1], 104, 1000 - x0), fill=RED, anchor="lm")
        ra.append(("studio", im))
    if "chia-doi" in mau:
        im = Image.new("RGBA", (W, H), BK); d = ImageDraw.Draw(im); d.rectangle((0, 0, W, 1060), fill=RED)
        f1 = vua(pc, "dam", td[0], 150, 980); chu(d, (540, 400), td[0], f1, WH)
        if len(td) > 1: chu(d, (540, 580), td[1], vua(pc, "dam", td[1], 220, 980), BK)
        dat_nguoi(im, bong(phong(nguoi, 1.0), 30, 200), 580 + 100, them=-0)
        d = ImageDraw.Draw(im); d.rectangle((0, 1380, W, H), fill=BK)
        if ph[0]: chu(d, (540, 1450), ph[0], vua(pc, "vua", ph[0], 64, 960), WH)
        if ph[1]:
            c = the_chu(pc, ph[1], 84, RED, WH); im.alpha_composite(c, (540 - c.width // 2, 1545 - c.height // 2))
        ra.append(("chia-doi", im))
    if "toi-gian" in mau:
        im = Image.new("RGBA", (W, H), (246, 246, 244, 255)); d = ImageDraw.Draw(im)
        for x in range(0, W, 60): d.line((x, 0, x, H), fill=(228, 228, 226), width=2)
        for y in range(0, H, 60): d.line((0, y, W, y), fill=(228, 228, 226), width=2)
        d.ellipse((140, 700, 940, 1500), fill=RED)
        t1 = ph[1] or td[-1]; chu(d, (540, 410), t1, vua(pc, "dam", t1, 180, 960), BK); d.rectangle((250, 510, 830, 528), fill=RED)
        t2 = " ".join(td) if ph[1] else "";
        if t2: chu(d, (540, 595), t2.lower() if len(t2) > 18 else t2, vua(pc, "thuong", t2, 58, 940), (60, 60, 60, 255))
        dat_nguoi(im, bong(phong(nguoi, 0.98), 35, 120, 30), 635)
        if viec:
            c = Image.new("RGBA", (900, 200), (0, 0, 0, 0)); dc = ImageDraw.Draw(c); dc.rounded_rectangle((0, 0, 899, 199), 34, fill=BK)
            n = min(5, len(viec))
            for i, v in enumerate(viec[:5]):
                e = icon(v[1], 96) if len(v) > 1 else None
                if e: c.alpha_composite(e, (int(450 - n * 80 + i * 160 + 32), 52))
            im.alpha_composite(bong(c, 25, 120), (-10, 1300))
        ra.append(("toi-gian", im))
    if "so-lon" in mau:
        z = 1.15; ax, ay = 550, 900
        bg = goc.resize((W, H), Image.LANCZOS, box=(ax - ax / z, ay - ay / z, ax - ax / z + W / z, ay - ay / z + H / z)).convert("RGBA")
        g = Image.new("L", (1, H))
        for y in range(H): g.putpixel((0, y), int(200 * max(0, (y - 1000) / 600) ** 1.2) if y > 1000 else int(215 * max(0, (640 - y) / 640) ** 0.8))
        dk = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dk.putalpha(g.resize((W, H))); bg.alpha_composite(dk); im = bg; d = ImageDraw.Draw(im)
        chu(d, (540, 380), td[0], vua(pc, "dam", td[0], 108, 960), WH, 6)
        chu(d, (250, 1300), a.so or "1", font(pc, "dam", 560), RED, 14)
        if len(td) > 1: chu(d, (700, 1200), td[1], vua(pc, "dam", td[1], 150, 560), WH, 8)
        if ph[1]:
            c = the_chu(pc, ("→ " if ph[0] else "") + " ".join(p for p in ph if p), 80, RED, WH); im.alpha_composite(c, (540 - c.width // 2, 1540 - c.height // 2))
        ra.append(("so-lon", im))
    for ten, im in ra:
        im.convert("RGB").save(os.path.join(a.du_an, "bia", f"bia_{ten}.jpg"), quality=94)
    gh = Image.new("RGB", (len(ra) * 560, 1000), "white"); dg = ImageDraw.Draw(gh)
    for i, (ten, im) in enumerate(ra):
        t = im.convert("RGB").resize((540, 960)); ImageDraw.Draw(t).rectangle((0, 120, 539, 840), outline=(0, 220, 255), width=3)
        gh.paste(t, (i * 560, 40)); dg.text((i * 560 + 8, 4), f"MẪU {ten.upper()}", font=font(pc, "dam", 30), fill=(0, 0, 0))
    gh.save(os.path.join(a.du_an, "bia", "ghep.jpg"), quality=88)
    print("Bìa:", ", ".join(os.path.join(a.du_an, "bia", f"bia_{t}.jpg") for t, _ in ra), "| xem nhanh: bia/ghep.jpg")
    return ra


def bia_youtube(a, pc, goc, nguoi, td, ph):
    """Ảnh thu nhỏ YouTube 1280x720: XẾP LẠI bố cục ngang (không cắt từ bìa dọc). Người bên phải, chữ bên trái;
    góc dưới phải để trống chữ (YouTube che bằng thời lượng)."""
    YW, YH = 1280, 720; RED = pc.mau("mau_chinh"); BK = pc.mau("mau_toi"); WH = pc.mau("mau_sang")
    nen = goc.convert("RGB"); s = YW / nen.width; nen = nen.resize((YW, int(nen.height * s)), Image.LANCZOS)
    y0 = max(0, min(nen.height - YH, int(nen.height * 0.22))); nen = nen.crop((0, y0, YW, y0 + YH)).filter(ImageFilter.GaussianBlur(14))
    im = ImageEnhance.Brightness(nen).enhance(0.55).convert("RGBA")
    g = Image.new("L", (YW, 1)); [g.putpixel((x, 0), int(235 * max(0.0, 1 - x / 820) ** 0.9)) for x in range(YW)]
    lop = Image.new("RGBA", (YW, YH), BK[:3] + (0,)); lop.putalpha(g.resize((YW, YH))); im.alpha_composite(lop)
    vt = Image.new("RGBA", (YW, YH), (0, 0, 0, 0)); ImageDraw.Draw(vt).ellipse((620, 60, 1380, 900), fill=RED[:3] + (150,))
    im.alpha_composite(vt.filter(ImageFilter.GaussianBlur(90)))
    bb = nguoi.getchannel("A").getbbox() or (0, 0, nguoi.width, nguoi.height)
    p = nguoi.crop((bb[0], 0, bb[2], nguoi.height)); k = 690 / p.height; p = phong(p, k)
    if p.width > 620: p = phong(p, 620 / p.width)
    p = bong(vien(p, 6, WH), 25, 170)
    im.alpha_composite(p, (int(1000 - p.width / 2), int(YH - p.height + 100 + 40)))
    d = ImageDraw.Draw(im); x0 = 56
    f1 = vua(pc, "dam", td[0], 132, 640); d.text((x0, 170), td[0], font=f1, fill=WH, anchor="lm", stroke_width=6, stroke_fill=(10, 10, 10))
    y = 170 + f1.size * 0.62
    if len(td) > 1:
        c = the_chu(pc, td[1], 104, RED, WH, -2)
        if c.width > 660: c = phong(c, 660 / c.width)
        im.alpha_composite(c, (x0 - 10, int(y))); y += c.height + 18
    t3 = " ".join(x for x in ph if x)
    if t3: d.text((x0, y + 40), t3, font=vua(pc, "vua", t3, 54, 640), fill=WH, anchor="lm", stroke_width=3, stroke_fill=(10, 10, 10))
    return im.convert("RGB")


# ---------------------------------------------------------------- bìa ẢNH THẬT / ẢNH AI: chỉ đặt chữ, không tách nền
def phu_kin(im, w, h, tam_y=0.42):
    """Thu/phóng cho phủ kín w x h rồi cắt; tam_y = vị trí giữ lại theo chiều dọc (0 trên .. 1 dưới)."""
    s = max(w / im.width, h / im.height); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x = (im.width - w) // 2; y = int(max(0, min(im.height - h, im.height * tam_y - h / 2))); return im.crop((x, y, x + w, y + h))


def tim_mat(im):
    from tach_nen import hop_mat_cv2
    m = hop_mat_cv2(np.asarray(im.convert("RGB")))
    if m is None:
        try:
            from tach_nen import hop_mat
            m = hop_mat(TachNen().mat_na(np.asarray(im.convert("RGB"))))
        except Exception:  # noqa: BLE001
            m = None
    W_, H_ = im.size
    return m or (int(W_ * 0.3), int(H_ * 0.3), int(W_ * 0.7), int(H_ * 0.55))


def chu_bong(im, xy, t, f, fill, anchor="mm"):
    """Chữ trắng có bóng mềm (tự nhiên hơn viền đen dày)."""
    b = Image.new("RGBA", im.size, (0, 0, 0, 0)); ImageDraw.Draw(b).text((xy[0], xy[1] + 6), t, font=f, fill=(0, 0, 0, 190), anchor=anchor)
    im.alpha_composite(b.filter(ImageFilter.GaussianBlur(9)))
    ImageDraw.Draw(im).text(xy, t, font=f, fill=fill, anchor=anchor, stroke_width=2, stroke_fill=(20, 20, 20))


def dat_chu(anh, pc, td, ph, vi_tri="tu-dong"):
    """Đặt tiêu đề tiếng Việt lên ảnh thật/ảnh AI: né mặt, nằm trong vùng an toàn (dọc: lưới 3:4 + bảng tin 4:5;
    ngang: chừa góc dưới phải), lớp tối mềm phía sau chữ. td = [dòng 1, dòng 2 (thẻ màu)], ph = dòng nhỏ."""
    im = anh.convert("RGBA"); W_, H_ = im.size; RED = pc.mau("mau_chinh"); WH = pc.mau("mau_sang")
    td = [x for x in td if x]; ph = " ".join(x for x in ph if x)
    x0, y0, x1, y1 = tim_mat(im)
    if H_ > W_:  # dọc 1080x1920
        tren = vi_tri == "tren" or (vi_tri == "tu-dong" and (y0 >= 640 or (1920 - y1) < 560))
        f1 = vua(pc, "dam", td[0], 176, 960) if td else None
        the = the_chu(pc, td[1], 108, RED, WH, -2) if len(td) > 1 else None
        if the is not None and the.width > 980: the = phong(the, 980 / the.width)
        cao = (f1.size * 1.1 if f1 else 0) + (the.height + 10 if the is not None else 0) + (70 if ph else 0)
        y = 330 if tren else min(1600 - cao, max(y1 + 60, 1180))
        g = Image.new("L", (1, H_))
        for yy in range(H_):
            v = (1 - (yy - (y + cao)) / 260) if tren else ((yy - (y - 260)) / 260)
            g.putpixel((0, yy), int(200 * max(0.0, min(1.0, v)) ** 1.3))
        lop = Image.new("RGBA", (W_, H_), (8, 8, 8, 0)); lop.putalpha(g.resize((W_, H_))); im.alpha_composite(lop)
        if f1: chu_bong(im, (540, y + f1.size * 0.55), td[0], f1, WH); y += f1.size * 1.1
        if the is not None: im.alpha_composite(the, (540 - the.width // 2, int(y))); y += the.height + 10
        if ph: chu_bong(im, (540, y + 36), ph, vua(pc, "vua", ph, 58, 940), WH)
    else:  # ngang 1280x720
        trai = vi_tri == "trai" or (vi_tri == "tu-dong" and (x0 + x1) / 2 >= W_ / 2)
        rong = max(420, (x0 - 70) if trai else (W_ - x1 - 70)); rong = min(rong, 700)
        xa = 54 if trai else W_ - 54 - rong
        g = Image.new("L", (W_, 1))
        for xx in range(W_):
            v = (1 - (xx - (xa + rong)) / 300) if trai else ((xx - (xa - 300)) / 300)
            g.putpixel((xx, 0), int(215 * max(0.0, min(1.0, v)) ** 1.2))
        lop = Image.new("RGBA", (W_, H_), (8, 8, 8, 0)); lop.putalpha(g.resize((W_, H_))); im.alpha_composite(lop)
        y = 120
        if td:
            f1 = vua(pc, "dam", td[0], 128, rong); d = ImageDraw.Draw(im)
            chu_bong(im, (xa, y + f1.size * 0.55), td[0], f1, WH, "lm"); y += f1.size * 1.12
        if len(td) > 1:
            c = the_chu(pc, td[1], 100, RED, WH, -2)
            if c.width > rong + 20: c = phong(c, (rong + 20) / c.width)
            im.alpha_composite(c, (xa - 8, int(y))); y += c.height + 10
        if ph: chu_bong(im, (xa, y + 34), ph, vua(pc, "vua", ph, 50, rong), WH, "lm")
    return im.convert("RGB")


def ngang_tu_doc(doc_im):
    """Không có ảnh AI khổ ngang: nền = ảnh dọc phóng mờ tối, người = vùng đầu-vai của ảnh dọc đặt bên phải, mép hòa mềm."""
    x0, y0, x1, y1 = tim_mat(doc_im); cy = (y0 + y1) / 2
    nen = ImageEnhance.Brightness(phu_kin(doc_im, 1280, 720, tam_y=cy / doc_im.height).filter(ImageFilter.GaussianBlur(28))).enhance(0.6)
    h = min(doc_im.height, int((y1 - y0) * 3.4)); top = int(max(0, min(doc_im.height - h, y0 - (y1 - y0) * 0.6)))
    w = min(doc_im.width, int(h * 0.95)); cx = (x0 + x1) / 2; left = int(max(0, min(doc_im.width - w, cx - w / 2)))
    nguoi = doc_im.crop((left, top, left + w, top + h)).resize((int(720 * w / h), 720), Image.LANCZOS)
    m = Image.new("L", nguoi.size, 255); dm = ImageDraw.Draw(m)
    for i in range(140): dm.line((i, 0, i, nguoi.height), fill=int(255 * i / 140))
    nen.paste(nguoi, (1280 - nguoi.width, 0), m); return nen


def nen_tang(a):
    """Một lần đủ bìa 3 nền tảng: bia-tiktok.jpg (1080x1920, chữ nằm trong lưới 3:4), bia-facebook.jpg
    (Reels 1080x1920 trong vùng 4:5; video ngang thì 1280x720), bia-youtube.jpg (1280x720 xếp lại) + kiem-cat.jpg."""
    pc = PhongCach(a.phong_cach)
    td = (a.tieu_de or "TIÊU ĐỀ|VIDEO").split("|"); ph = (a.phu or "|").split("|") + [""]
    od = os.path.join(a.du_an, "bia", "nen-tang"); os.makedirs(od, exist_ok=True)
    if a.anh_doc:  # ảnh thật / ảnh AI (khuyên dùng): chỉ đặt chữ
        ten = os.path.basename(a.anh_doc); goc = Image.open(a.anh_doc).convert("RGB")
        doc = dat_chu(phu_kin(goc, W, H), pc, td, [x for x in ph if x])
        yt = dat_chu(phu_kin(Image.open(a.anh_ngang).convert("RGB"), 1280, 720) if a.anh_ngang else ngang_tu_doc(phu_kin(goc, W, H)),
                     pc, td, [x for x in ph if x])
    else:  # mẫu vẽ có tách nền (dự phòng)
        cat = cat_nguoi(a); ten = a.mau.split(",")[0]; ra = lam(a, cat); doc = ra[0][1].convert("RGB")
        yt = bia_youtube(a, pc, cat[0], cat[1], td, ph)
    doc.save(os.path.join(od, "bia-tiktok.jpg"), quality=94)
    (doc if thong_tin(a.vao)["khung"] == "doc" else yt).save(os.path.join(od, "bia-facebook.jpg"), quality=94)
    q = 92
    while True:
        yt.save(os.path.join(od, "bia-youtube.jpg"), quality=q)
        if os.path.getsize(os.path.join(od, "bia-youtube.jpg")) < 1.9e6 or q < 60: break
        q -= 8
    # ảnh kiểm: khung cắt lưới TikTok 3:4 (vàng) + bảng tin Facebook 4:5 (xanh) + thu nhỏ YouTube
    kc = Image.new("RGB", (540 + 40 + 640, 980), "white"); dk = ImageDraw.Draw(kc)
    t = doc.resize((540, 960)); dt = ImageDraw.Draw(t)
    dt.rectangle((0, 120, 539, 840), outline=(255, 200, 0), width=4); dt.rectangle((2, 142, 537, 817), outline=(0, 200, 255), width=4)
    kc.paste(t, (0, 20)); kc.paste(yt.resize((640, 360)), (580, 20))
    f = font(pc, "vua", 22)
    dk.text((580, 400), "Vàng = lưới TikTok 3:4 · Xanh = bảng tin Facebook 4:5", font=f, fill=(0, 0, 0))
    dk.text((580, 432), "Chữ và mặt phải nằm TRONG cả hai khung.", font=f, fill=(0, 0, 0))
    dk.text((580, 470), "YouTube 1280x720 (góc dưới phải trống)", font=f, fill=(0, 0, 0))
    kc.save(os.path.join(od, "kiem-cat.jpg"), quality=88)
    print("Bìa 3 nền tảng (" + ten + "):", ", ".join(os.path.join(od, f) for f in ("bia-tiktok.jpg", "bia-facebook.jpg", "bia-youtube.jpg")),
          "| ảnh kiểm:", os.path.join(od, "kiem-cat.jpg"))


def chen(a):
    """Ghép 0,1 s ảnh bìa (tiếng câm) vào trước video. Nối dạng MPEG-TS để giữ nguyên video chính (không nén lại)."""
    info = thong_tin(a.vao); W, H = info["rong"], info["cao"]; fps = 25 if abs(info["fps"] - 25) < 1 else 30
    so = max(1, -(-round(a.giay_bia * fps * 1000) // 1000)); goc = os.path.splitext(a.vao)[0]  # làm tròn lên: 25 khung/s -> 3 khung
    ra = a.ra or goc + "_bia.mp4"; tam = os.path.join(a.du_an, "tam"); os.makedirs(tam, exist_ok=True)
    b_mp4, b_ts, v_ts = (os.path.join(tam, f) for f in ("bia-dau.mp4", "bia-dau.ts", "chinh.ts"))
    chay([ffmpeg(), "-v", "error", "-y", "-loop", "1", "-framerate", str(fps), "-i", a.bia,
          "-f", "lavfi", "-i", f"anullsrc=r={SR}:cl=stereo", "-frames:v", str(so), "-t", f"{so / fps:.3f}",
          "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H},setsar=1,format=yuv420p"]
         + tham_so_video(14) + ["-r", str(fps), "-g", str(fps), "-c:a", "aac", "-b:a", "320k", "-ar", str(SR), "-ac", "2", b_mp4])
    try:
        for x, y in ((b_mp4, b_ts), (a.vao, v_ts)):
            chay([ffmpeg(), "-v", "error", "-y", "-i", x, "-c", "copy", "-bsf:v", "h264_mp4toannexb", "-f", "mpegts", y])
        chay([ffmpeg(), "-v", "error", "-y", "-i", f"concat:{b_ts}|{v_ts}", "-c", "copy", "-bsf:a", "aac_adtstoasc", "-movflags", "+faststart", ra])
        ok = abs(thong_tin(ra)["thoi_luong"] - info["thoi_luong"] - so / fps) < 0.15
    except SystemExit:
        ok = False
    if not ok:  # dự phòng: nối bằng bộ lọc (nén lại video, chậm hơn)
        chay([ffmpeg(), "-v", "error", "-y", "-i", b_mp4, "-i", a.vao, "-filter_complex",
              f"[0:v]fps={fps},setsar=1[v0];[1:v]fps={fps},setsar=1[v1];[v0][0:a][v1][1:a]concat=n=2:v=1:a=1[v][a]",
              "-map", "[v]", "-map", "[a]"] + tham_so_video(17) + ["-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", ra])
    for f in (b_mp4, b_ts, v_ts):
        if os.path.exists(f): os.remove(f)
    print(f"XONG BÌA: {ra} ({os.path.getsize(ra) / 1e6:.1f} MB, {thong_tin(ra)['thoi_luong']:.2f} giây, bìa {so} khung đầu)")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("viec_lam", choices=["ung-vien", "lam", "chen", "nen-tang"])
    ap.add_argument("--vao", required=True); ap.add_argument("--du-an", required=True); ap.add_argument("--so", default=None)
    ap.add_argument("--giay", type=float, default=1.0); ap.add_argument("--tieu-de"); ap.add_argument("--phu"); ap.add_argument("--viec")
    ap.add_argument("--icon", default="robot"); ap.add_argument("--phong-cach"); ap.add_argument("--mau", default="studio,chia-doi,toi-gian,so-lon")
    ap.add_argument("--bia"); ap.add_argument("--giay-bia", type=float, default=0.1); ap.add_argument("--ra")
    ap.add_argument("--anh-doc"); ap.add_argument("--anh-ngang")
    a = ap.parse_args()
    if a.viec_lam == "chen":
        chen(a)
    elif a.viec_lam == "nen-tang":
        nen_tang(a)
    elif a.viec_lam == "ung-vien":
        a.so = int(a.so or 16); ung_vien(a)
    else:
        lam(a)
