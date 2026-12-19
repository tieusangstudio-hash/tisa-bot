#!/usr/bin/env python3
"""Ảnh bìa (nguyên tắc 6): chọn khung đẹp + 4 mẫu khác hẳn nhau, tách người khỏi nền, chữ KHÔNG che đầu.

1) Ứng viên:  python bia.py ung-vien --vao video.mp4 --du-an DU_AN [--so 16]
   -> DU_AN/bia/ung-vien.jpg (có số giây + điểm nét). AI MỞ ẢNH, chọn khung mắt mở, miệng không méo.
2) Làm bìa:   python bia.py lam --vao video.mp4 --du-an DU_AN --giay 2.0 \
                 --tieu-de "1 MÌNH|LÀM 5 VIỆC?" --phu "GIAO HẾT CHO|AI AGENT" \
                 --viec "Viết bài:viet,Dựng video:video,Quảng cáo:loa,Trả lời khách:chat" --so 5 [--phong-cach pc.json] [--mau studio,chia-doi,toi-gian,so-lon]
   -> DU_AN/bia/bia_<mau>.jpg + bia/ghep.jpg (4 mẫu cạnh nhau, khung xanh = vùng hiện trên lưới 3:4)
"""
import argparse, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import PhongCach, doc_khung, font, icon, mot_khung, thong_tin  # noqa: E402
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


def lam(a):
    pc = PhongCach(a.phong_cach); RED = pc.mau("mau_chinh"); BK = pc.mau("mau_toi"); WH = pc.mau("mau_sang")
    goc, nguoi = cat_nguoi(a)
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
        f1 = vua(pc, "dam", td[0], 210, 960); chu(d, (540, 335), td[0], f1, WH, 8)
        y_duoi = 335 + f1.size * 0.5
        if len(td) > 1:
            c = the_chu(pc, td[1], 116, RED, WH, -3); im.alpha_composite(c, (540 - c.width // 2, 530 - c.height // 2)); y_duoi = 530 + c.height / 2
        dat_nguoi(im, bong(vien(phong(nguoi, 1.08), 10, WH), 40, 170), y_duoi)
        for (v, (x, y, rr)) in zip(viec[:4], [(175, 900, 6), (905, 850, -6), (150, 1090, -5), (915, 1050, 5)]):
            f = font(pc, "vua", 40); w = int(f.getlength(v[0])) + 110; h = 84
            c = Image.new("RGBA", (w, h), (0, 0, 0, 0)); dc = ImageDraw.Draw(c); dc.rounded_rectangle((0, 0, w - 1, h - 1), 42, fill=WH)
            e = icon(v[1], 46) if len(v) > 1 else None
            if e: c.alpha_composite(e, (20, 19))
            dc.text((80, h / 2 + 2), v[0], font=f, fill=BK, anchor="lm"); dc.line((14, h / 2, w - 14, h / 2), fill=RED, width=7)
            c = c.rotate(rr, resample=Image.BICUBIC, expand=True); im.alpha_composite(c, (int(x - c.width / 2), int(y - c.height / 2)))
        if ph[0] or ph[1]:
            im.alpha_composite(Image.new("RGBA", (W, H - 1450), BK[:3] + (245,)), (0, 1450)); d = ImageDraw.Draw(im); d.rectangle((0, 1450, W, 1460), fill=RED)
            e = icon(a.icon, 120)
            x0 = 250 if e else 110
            if e: im.alpha_composite(e, (110, 1500))
            d.text((x0, 1530), ph[0], font=vua(pc, "vua", ph[0], 56, 900 - x0), fill=(220, 220, 220, 255), anchor="lm")
            d.text((x0 - 2, 1608), ph[1], font=vua(pc, "dam", ph[1], 104, 1000 - x0), fill=RED, anchor="lm")
        ra.append(("studio", im))
    if "chia-doi" in mau:
        im = Image.new("RGBA", (W, H), BK); d = ImageDraw.Draw(im); d.rectangle((0, 0, W, 1060), fill=RED)
        f1 = vua(pc, "dam", td[0], 150, 980); chu(d, (540, 340), td[0], f1, WH)
        if len(td) > 1: chu(d, (540, 520), td[1], vua(pc, "dam", td[1], 230, 980), BK)
        dat_nguoi(im, bong(phong(nguoi, 1.0), 30, 200), 520 + 100, them=-0)
        d = ImageDraw.Draw(im); d.rectangle((0, 1440, W, H), fill=BK)
        if ph[0]: chu(d, (540, 1520), ph[0], vua(pc, "vua", ph[0], 64, 960), WH)
        if ph[1]:
            c = the_chu(pc, ph[1], 84, RED, WH); im.alpha_composite(c, (540 - c.width // 2, 1620 - c.height // 2))
        ra.append(("chia-doi", im))
    if "toi-gian" in mau:
        im = Image.new("RGBA", (W, H), (246, 246, 244, 255)); d = ImageDraw.Draw(im)
        for x in range(0, W, 60): d.line((x, 0, x, H), fill=(228, 228, 226), width=2)
        for y in range(0, H, 60): d.line((0, y, W, y), fill=(228, 228, 226), width=2)
        d.ellipse((140, 700, 940, 1500), fill=RED)
        t1 = ph[1] or td[-1]; chu(d, (540, 350), t1, vua(pc, "dam", t1, 190, 960), BK); d.rectangle((250, 455, 830, 473), fill=RED)
        t2 = " ".join(td) if ph[1] else "";
        if t2: chu(d, (540, 540), t2.lower() if len(t2) > 18 else t2, vua(pc, "thuong", t2, 58, 940), (60, 60, 60, 255))
        dat_nguoi(im, bong(phong(nguoi, 0.98), 35, 120, 30), 580)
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
        chu(d, (540, 300), td[0], vua(pc, "dam", td[0], 108, 960), WH, 6)
        chu(d, (250, 1300), a.so or "1", font(pc, "dam", 560), RED, 14)
        if len(td) > 1: chu(d, (700, 1200), td[1], vua(pc, "dam", td[1], 150, 560), WH, 8)
        if ph[1]:
            c = the_chu(pc, ("→ " if ph[0] else "") + " ".join(p for p in ph if p), 80, RED, WH); im.alpha_composite(c, (540 - c.width // 2, 1590 - c.height // 2))
        ra.append(("so-lon", im))
    for ten, im in ra:
        im.convert("RGB").save(os.path.join(a.du_an, "bia", f"bia_{ten}.jpg"), quality=94)
    gh = Image.new("RGB", (len(ra) * 560, 1000), "white"); dg = ImageDraw.Draw(gh)
    for i, (ten, im) in enumerate(ra):
        t = im.convert("RGB").resize((540, 960)); ImageDraw.Draw(t).rectangle((0, 120, 539, 840), outline=(0, 220, 255), width=3)
        gh.paste(t, (i * 560, 40)); dg.text((i * 560 + 8, 4), f"MẪU {ten.upper()}", font=font(pc, "dam", 30), fill=(0, 0, 0))
    gh.save(os.path.join(a.du_an, "bia", "ghep.jpg"), quality=88)
    print("Bìa:", ", ".join(os.path.join(a.du_an, "bia", f"bia_{t}.jpg") for t, _ in ra), "| xem nhanh: bia/ghep.jpg")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("viec_lam", choices=["ung-vien", "lam"])
    ap.add_argument("--vao", required=True); ap.add_argument("--du-an", required=True); ap.add_argument("--so", default=None)
    ap.add_argument("--giay", type=float, default=1.0); ap.add_argument("--tieu-de"); ap.add_argument("--phu"); ap.add_argument("--viec")
    ap.add_argument("--icon", default="robot"); ap.add_argument("--phong-cach"); ap.add_argument("--mau", default="studio,chia-doi,toi-gian,so-lon")
    a = ap.parse_args()
    if a.viec_lam == "ung-vien":
        a.so = int(a.so or 16); ung_vien(a)
    else:
        lam(a)
