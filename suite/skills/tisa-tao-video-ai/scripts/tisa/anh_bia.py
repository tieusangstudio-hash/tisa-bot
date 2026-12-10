#!/usr/bin/env python3
"""Ảnh bìa video: AI tự THIẾT KẾ từng bìa theo thể loại (tệp JSON), script chỉ VẼ đúng thiết kế. Không có mẫu cố định.

  anh_bia.py khung --video dung/master.mp4 -o giao/bia/khung.jpg      # tờ 12 khung ứng viên có số giây, nhìn rồi chọn khung biểu cảm nhất
  anh_bia.py font [--nhom tieu_de|khong_chan|co_chan|viet_tay] [--xem -o giao/bia/font.jpg]   # font có dấu tiếng Việt trong kho
  anh_bia.py ve giao/bia/p1.json giao/bia/p2.json giao/bia/p3.json -o giao/bia     # vẽ 3 phương án + tờ chọn bia-chon.jpg
  anh_bia.py gan --video giao/ban-cuoi.mp4 --bia giao/bia/bia-2.png -o giao/ban-cuoi-co-bia.mp4   # gắn vào khung đầu

Cách viết tệp thiết kế: references/tisa/anh-bia.md. Tọa độ x, y là tỉ lệ 0–1 của khung; cỡ (co, day, dem, bo…) là điểm ảnh
trên khung rộng 1080 (tự co giãn theo khung khác). Màu "#rrggbb" hoặc "#rrggbbaa".
Cần Pillow và ffmpeg (đặt biến FFMPEG nếu ffmpeg không nằm trong PATH).
"""
import argparse
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

FF = os.environ.get("FFMPEG") or shutil.which("ffmpeg") or "ffmpeg"
GOC = Path(__file__).resolve().parents[2]
THU_MUC_FONT = [Path(p) for p in os.environ.get("TISA_FONT_DIR", "").split(os.pathsep) if p] + [
    Path.home() / ".tisa-video" / "kho" / "font",
    Path.home() / "TISABot" / "server" / "video" / "_kho" / "font",
    Path("/System/Library/Fonts/Supplemental"), Path("/Library/Fonts"), Path.home() / "Library" / "Fonts",
    Path("C:/Windows/Fonts"), Path("/usr/share/fonts/truetype")]
KHUNG = {"doc": (1080, 1920), "ngang": (1920, 1080), "vuong": (1080, 1080), "4:5": (1080, 1350)}
# Vùng an toàn khung dọc: tránh cột nút bên phải, chữ mô tả ở đáy (TikTok/Reels), và lưới trang cá nhân cắt 3:4 ở giữa.
AN_TOAN = {"doc": (0.05, 0.125, 0.85, 0.78)}


# ---------------------------------------------------------------- tiện ích
def loi(msg):
    sys.exit("LỖI: " + msg)


def mau(s, mo=None):
    from PIL import ImageColor
    if isinstance(s, (list, tuple)):
        c = tuple(int(v) for v in s) + ((255,) if len(s) == 3 else ())
    else:
        s = str(s).strip()
        if re.fullmatch(r"#[0-9a-fA-F]{8}", s):
            c = tuple(int(s[i:i + 2], 16) for i in (1, 3, 5, 7))
        else:
            c = ImageColor.getrgb(s)
            c = c + ((255,) if len(c) == 3 else ())
    if mo is not None:
        c = c[:3] + (int(c[3] * float(mo)),)
    return c


def co_dau_viet(f):
    from PIL import ImageFont
    try:
        ft = ImageFont.truetype(str(f), 40)
        trong = ft.getmask("\uffff").getbbox()
        return all(ft.getmask(c).getbbox() and ft.getmask(c).getbbox() != trong for c in "ỗỮặĐờựẫ")
    except Exception:  # noqa: BLE001
        return False


_FONT_CACHE = {}


def tim_font(ten):
    """Tên font trong kho (vd "dtphudu-black", "svn-gilroy-heavy") hoặc đường dẫn tệp."""
    ten = str(ten or "svn-gilroy-black")
    if ten in _FONT_CACHE:
        return _FONT_CACHE[ten]
    if Path(os.path.expanduser(ten)).is_file():
        p = Path(os.path.expanduser(ten))
    else:
        k = ten.lower().rsplit(".", 1)[0] if ten.lower().endswith((".ttf", ".otf")) else ten.lower()
        p = None
        for d in THU_MUC_FONT:
            if not d.is_dir():
                continue
            tep = [f for f in d.rglob("*") if f.suffix.lower() in (".ttf", ".otf")]
            p = next((f for f in tep if f.stem.lower() == k), None) or next((f for f in tep if f.stem.lower().startswith(k)), None)
            if p:
                break
        if not p:
            loi("không thấy font '%s'. Xem danh sách: anh_bia.py font. Kho font tải bằng tai_kho.py tai --phan font." % ten)
    if not co_dau_viet(p):
        print("CẢNH BÁO: font %s thiếu dấu tiếng Việt, chữ có dấu sẽ lỗi. Đổi font khác." % p.name, file=sys.stderr)
    _FONT_CACHE[ten] = str(p)
    return str(p)


def do_dai(video):
    r = subprocess.run([FF, "-i", str(video)], capture_output=True, text=True).stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r)
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else 0.0


def lay_khung(video, t, ra):
    subprocess.run([FF, "-v", "error", "-y", "-ss", "%.2f" % t, "-i", str(video), "-frames:v", "1", "-q:v", "2", str(ra)],
                   capture_output=True)
    return Path(ra).exists()


def khung_net(video, tam, giay=4.0):
    from PIL import Image, ImageFilter, ImageStat
    tot, diem, t = None, -1.0, 0.3
    het = min(giay, max(0.5, do_dai(video) - 0.2))
    while t <= het:
        p = Path(tam) / ("k_%.1f.jpg" % t)
        if lay_khung(video, t, p):
            im = Image.open(p).convert("L")
            w, h = im.size
            s = ImageStat.Stat(im.crop((w // 4, h // 8, w * 3 // 4, h * 5 // 8)).filter(ImageFilter.FIND_EDGES)).var[0]
            if s > diem:
                tot, diem = p, s
        t += 0.5
    return tot


# ---------------------------------------------------------------- nền
def lam_nen(nen, W, H, tam):
    from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
    nen = nen or {}
    nguon = None
    if nen.get("anh"):
        nguon = os.path.expanduser(nen["anh"])
    elif nen.get("video"):
        if nen.get("giay") is not None:
            nguon = Path(tam) / "nen.jpg"
            if not lay_khung(os.path.expanduser(nen["video"]), float(nen["giay"]), nguon):
                loi("không lấy được khung giây %s" % nen["giay"])
        else:
            nguon = khung_net(os.path.expanduser(nen["video"]), tam)
    if nguon:
        im = Image.open(nguon).convert("RGB")
        if nen.get("lat"):
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        phong = max(1.0, float(nen.get("phong", 1.0)))
        tl = max(W / im.width, H / im.height) * phong
        im = im.resize((round(im.width * tl), round(im.height * tl)), Image.LANCZOS)
        fx, fy = (nen.get("tam") or [0.5, 0.5])
        x = int(min(max(0, im.width * fx - W / 2), im.width - W))
        y = int(min(max(0, im.height * fy - H / 2), im.height - H))
        im = im.crop((x, y, x + W, y + H))
    elif nen.get("chuyen_mau"):
        c1, c2 = mau(nen["chuyen_mau"][0]), mau(nen["chuyen_mau"][1])
        goc = math.radians(float(nen.get("goc", 90)))
        im = Image.new("RGB", (W, H))
        px = im.load()
        dx, dy = math.cos(goc), math.sin(goc)
        L = abs(W * dx) + abs(H * dy)
        for yy in range(0, H, 2):
            for xx in range(0, W, 2):
                t = min(1, max(0, ((xx - W / 2) * dx + (yy - H / 2) * dy) / L + 0.5))
                c = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))
                for a in (0, 1):
                    for b in (0, 1):
                        if xx + a < W and yy + b < H:
                            px[xx + a, yy + b] = c
    else:
        im = Image.new("RGB", (W, H), mau(nen.get("mau", "#14102e"))[:3])
    if nen.get("mo"):
        im = im.filter(ImageFilter.GaussianBlur(float(nen["mo"])))
    for k, cls in (("sang", ImageEnhance.Brightness), ("bao_hoa", ImageEnhance.Color), ("tuong_phan", ImageEnhance.Contrast)):
        if nen.get(k) is not None:
            im = cls(im).enhance(float(nen[k]))
    im = im.convert("RGBA")
    if nen.get("phu_mau"):
        im = Image.alpha_composite(im, Image.new("RGBA", (W, H), mau(nen["phu_mau"], nen.get("phu_do_mo", 0.35))))
    return im


# ---------------------------------------------------------------- lớp
def lop_phu(can, L, W, H):
    """Phủ màu hoặc chuyển màu lên cả khung/một phía: {"loai":"phu","chuyen_mau":["#000000dd","#00000000"],"huong":"duoi","cao":0.5}"""
    from PIL import Image, ImageDraw
    if L.get("chuyen_mau"):
        c1, c2 = mau(L["chuyen_mau"][0]), mau(L["chuyen_mau"][1])
        huong = L.get("huong", "duoi")
        dai = H if huong in ("duoi", "tren") else W
        n = int(dai * float(L.get("cao", 0.5)))
        lp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lp)
        for i in range(n):
            t = i / max(1, n - 1)
            c = tuple(int(c1[j] + (c2[j] - c1[j]) * t) for j in range(4))
            if huong == "duoi":
                d.line([(0, H - 1 - i), (W, H - 1 - i)], fill=c)
            elif huong == "tren":
                d.line([(0, i), (W, i)], fill=c)
            elif huong == "trai":
                d.line([(i, 0), (i, H)], fill=c)
            else:
                d.line([(W - 1 - i, 0), (W - 1 - i, H)], fill=c)
        return Image.alpha_composite(can, lp)
    return Image.alpha_composite(can, Image.new("RGBA", (W, H), mau(L.get("mau", "#000000"), L.get("do_mo", 0.4))))


def lop_vien_toi(can, L, W, H):
    from PIL import Image, ImageDraw, ImageFilter
    m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).ellipse((-W * 0.25, -H * 0.15, W * 1.25, H * 1.15), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(W * 0.12))
    toi = Image.new("RGBA", (W, H), mau(L.get("mau", "#000000"), L.get("do_mo", 0.6)))
    toi.putalpha(Image.eval(m, lambda v: int((255 - v) * float(L.get("do_mo", 0.6)))))
    return Image.alpha_composite(can, toi)


def lop_hat(can, L, W, H):
    from PIL import Image
    nh = Image.effect_noise((W, H), float(L.get("do", 24))).convert("RGBA")
    nh.putalpha(int(255 * float(L.get("do_mo", 0.08))))
    return Image.alpha_composite(can, nh)


def dan(can, lp, x, y, neo="mm"):
    """Dán lớp lp sao cho điểm neo (l/m/r + t/m/b) của nó nằm ở (x, y)."""
    from PIL import Image
    ox = {"l": 0, "m": lp.width / 2, "r": lp.width}[neo[0]]
    oy = {"t": 0, "m": lp.height / 2, "b": lp.height}[neo[1]]
    tam = Image.new("RGBA", can.size, (0, 0, 0, 0))
    tam.paste(lp, (int(x - ox), int(y - oy)), lp)
    return Image.alpha_composite(can, tam), (int(x - ox), int(y - oy), int(x - ox) + lp.width, int(y - oy) + lp.height)


def co_bong(lp, bong, k):
    """bong: [dx, dy, độ nhòe, "#màu"] -> lớp có bóng đổ."""
    from PIL import Image, ImageFilter
    dx, dy, nhoe, c = float(bong[0]) * k, float(bong[1]) * k, float(bong[2]) * k, mau(bong[3] if len(bong) > 3 else "#00000099")
    pad = int(abs(dx) + abs(dy) + nhoe * 2 + 4)
    ra = Image.new("RGBA", (lp.width + pad * 2, lp.height + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", lp.size, c)
    sh.putalpha(lp.getchannel("A").point(lambda v: v * c[3] // 255))
    ra.paste(sh, (int(pad + dx), int(pad + dy)), sh)
    ra = ra.filter(ImageFilter.GaussianBlur(nhoe)) if nhoe else ra
    ra.paste(lp, (pad, pad), lp)
    return ra


def tach_tu(chu):
    """'SON LÌ *12 TIẾNG*' -> mỗi dòng là [(từ, có nhấn)]; dấu * bật/tắt phần nhấn, xuống dòng bằng \\n."""
    dong = []
    for d in str(chu).split("\n"):
        tu = []
        for i, doan in enumerate(d.split("*")):
            for w in doan.split():
                if tu and all(c in "?!.,:;…%)»\"'" for c in w) and not doan.startswith(" "):
                    tu[-1] = (tu[-1][0] + w, tu[-1][1])   # "page*?" -> "page?" không rớt dòng
                else:
                    tu.append((w, i % 2 == 1))
        dong.append(tu)
    return dong


def lop_chu(can, L, W, H, k):
    """{"loai":"chu","chu":"...*nhấn*...","font":"...","co":120,"mau":"#fff","mau_nhan":"#ffe600","kieu_nhan":"mau|khoi|gach",
        "vien":[8,"#000"],"bong":[0,8,18,"#00000099"],"x":0.5,"y":0.3,"neo":"mm","canh":"giua","rong":0.86,"xoay":-3,
        "gian_dong":1.05,"gian_chu":0,"hoa":true,"nen_chu":{"mau":"#e5262b","dem":[24,12],"bo":14,"kieu":"khoi|tung_dong"},"do_mo":1}"""
    from PIL import Image, ImageDraw, ImageFont
    co = max(8, int(float(L.get("co", 110)) * k))
    tep_font = tim_font(L.get("font"))
    chu = str(L.get("chu", ""))
    if L.get("hoa"):
        chu = chu.upper()
    rong_max = float(L.get("rong", 0.86)) * W
    nhap = ImageDraw.Draw(Image.new("RGBA", (4, 4)))
    gc = float(L.get("gian_chu", 0)) * k
    while co > 12:   # từ dài nhất phải lọt khung, không thì tự co chữ
        ft = ImageFont.truetype(tep_font, co)
        if max([nhap.textlength(w, font=ft) + gc * len(w) for d in tach_tu(chu) for w, _ in d] + [0]) <= rong_max:
            break
        co = int(co * 0.94)
    vien_w = int(float((L.get("vien") or [0])[0]) * k)
    vien_c = mau((L.get("vien") or [0, "#000000"])[1]) if vien_w else None
    c_chinh, c_nhan = mau(L.get("mau", "#ffffff")), mau(L.get("mau_nhan", L.get("mau", "#ffe600")))
    kieu_nhan = L.get("kieu_nhan", "mau")
    def dai(s):
        return nhap.textlength(s, font=ft) + gc * max(0, len(s) - 1)

    sp = dai(" ") + gc * 2
    dong = []
    for d in tach_tu(chu):
        hien, rhien = [], 0.0
        for w, n in d:
            wl = dai(w)
            if hien and rhien + sp + wl > rong_max:
                dong.append((hien, rhien))
                hien, rhien = [], 0.0
            rhien += (sp if hien else 0) + wl
            hien.append((w, n, wl))
        dong.append((hien, rhien))
    asc, desc = ft.getmetrics()
    gd = float(L.get("gian_dong", 1.05))
    if kieu_nhan == "khoi" and "*" in chu:
        gd = max(gd, 1.16)   # khối nhấn cần chỗ cho dấu tiếng Việt, không đè dòng trên
    cao_dong = int((asc + desc) * gd)
    nc = L.get("nen_chu") or {}
    dem = [float(v) * k for v in (nc.get("dem") or [0, 0])] if nc else [0, 0]
    pad = int(vien_w + co * 0.35 + max(dem))
    rong_khoi = int(max([r for _, r in dong] + [1]))
    lp = Image.new("RGBA", (rong_khoi + pad * 2, cao_dong * len(dong) + pad * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(lp)
    canh = L.get("canh", "giua")
    bo = float(nc.get("bo", 12)) * k if nc else 0
    if nc and nc.get("kieu", "khoi") == "khoi":
        d.rounded_rectangle((pad - dem[0], pad - dem[1], pad + rong_khoi + dem[0], pad + cao_dong * len(dong) + dem[1] - (cao_dong - asc - desc)),
                            radius=bo, fill=mau(nc.get("mau", "#000000")))
    for i, (tu, r) in enumerate(dong):
        x0 = pad + {"trai": 0, "giua": (rong_khoi - r) / 2, "phai": rong_khoi - r}[canh]
        y0 = pad + i * cao_dong
        if nc and nc.get("kieu") == "tung_dong" and tu:
            d.rounded_rectangle((x0 - dem[0], y0 - dem[1] * 0.5, x0 + r + dem[0], y0 + asc + desc + dem[1] * 0.5), radius=bo,
                                fill=mau(nc.get("mau", "#000000")))
        x = x0
        for j, (w, n, wl) in enumerate(tu):
            if n and kieu_nhan == "khoi":
                tren = y0 + d.textbbox((0, 0), "ẤẨỖ", font=ft)[1]   # cùng một đỉnh cho cả dòng, chừa chỗ dấu
                noi = sp if j + 1 < len(tu) and tu[j + 1][1] else 0
                d.rounded_rectangle((x - co * 0.12, tren - co * 0.08, x + wl + noi + co * 0.12, y0 + asc + desc * 0.55), radius=co * 0.12,
                                    fill=c_nhan)
            if n and kieu_nhan == "gach":
                d.rounded_rectangle((x - co * 0.05, y0 + asc * 0.72, x + wl + co * 0.05, y0 + asc + desc * 0.3), radius=co * 0.1,
                                    fill=c_nhan)
            fill = c_nhan if (n and kieu_nhan == "mau") else (mau(L.get("mau_chu_nhan", "#ffffff")) if n and kieu_nhan == "khoi" else c_chinh)
            if gc:
                xx = x
                for ch in w:
                    d.text((xx, y0), ch, font=ft, fill=fill, stroke_width=vien_w, stroke_fill=vien_c)
                    xx += nhap.textlength(ch, font=ft) + gc
            else:
                d.text((x, y0), w, font=ft, fill=fill, stroke_width=vien_w, stroke_fill=vien_c)
            x += wl + sp
    lp = lp.crop(lp.getbbox() or (0, 0, 1, 1))
    if L.get("bong"):
        lp = co_bong(lp, L["bong"], k)
    if L.get("xoay"):
        lp = lp.rotate(float(L["xoay"]), resample=Image.BICUBIC, expand=True)
    if L.get("do_mo") is not None:
        lp.putalpha(lp.getchannel("A").point(lambda v: int(v * float(L["do_mo"]))))
    return dan(can, lp, float(L.get("x", 0.5)) * W, float(L.get("y", 0.5)) * H, L.get("neo", "mm"))


def lop_hinh(can, L, W, H, k):
    """dang: chu_nhat | tron | vong | sao | mui_ten | duong."""
    from PIL import Image, ImageDraw
    dang = L.get("dang", "chu_nhat")
    fill = mau(L["mau"], L.get("do_mo")) if L.get("mau") else None
    vw = int(float((L.get("vien") or [0])[0]) * k)
    vc = mau((L.get("vien") or [0, "#ffffff"])[1]) if vw else None
    if dang in ("mui_ten", "duong"):
        lp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(lp)
        x1, y1 = L["tu"][0] * W, L["tu"][1] * H
        x2, y2 = L["den"][0] * W, L["den"][1] * H
        day = max(2, int(float(L.get("day", 14)) * k))
        c = mau(L.get("mau", "#ffe600"))
        cong = float(L.get("cong", 0))
        pts = []
        for i in range(31):
            t = i / 30
            mx, my = (x1 + x2) / 2 - (y2 - y1) * cong, (y1 + y2) / 2 + (x2 - x1) * cong
            pts.append(((1 - t) ** 2 * x1 + 2 * (1 - t) * t * mx + t * t * x2, (1 - t) ** 2 * y1 + 2 * (1 - t) * t * my + t * t * y2))
        d.line(pts, fill=c, width=day, joint="curve")
        if dang == "mui_ten":
            ax, ay = pts[-1]
            bx, by = pts[-4]
            g = math.atan2(ay - by, ax - bx)
            m = day * 3.2
            d.polygon([(ax + math.cos(g) * day, ay + math.sin(g) * day),
                       (ax - math.cos(g - 0.5) * m, ay - math.sin(g - 0.5) * m),
                       (ax - math.cos(g + 0.5) * m, ay - math.sin(g + 0.5) * m)], fill=c)
        if L.get("bong"):
            lp = co_bong(lp, L["bong"], k)
            return dan(can, lp, W / 2, H / 2)
        return Image.alpha_composite(can, lp), None
    cx, cy = float(L.get("x", 0.5)) * W, float(L.get("y", 0.5)) * H
    if dang in ("tron", "vong", "sao"):
        r = float(L.get("r", 0.12)) * W
        lp = Image.new("RGBA", (int(r * 2 + vw * 2 + 4), int(r * 2 + vw * 2 + 4)), (0, 0, 0, 0))
        d = ImageDraw.Draw(lp)
        o = vw + 2
        if dang == "sao":
            n = int(L.get("so_canh", 14))
            pts = [(o + r + math.cos(math.pi * i / n) * (r if i % 2 == 0 else r * 0.8), o + r + math.sin(math.pi * i / n) * (r if i % 2 == 0 else r * 0.8))
                   for i in range(2 * n)]
            d.polygon(pts, fill=fill, outline=vc, width=vw)
        else:
            d.ellipse((o, o, o + 2 * r, o + 2 * r), fill=None if dang == "vong" else fill, outline=vc or (fill if dang == "vong" else None),
                      width=vw or (int(8 * k) if dang == "vong" else 0))
    else:
        w, h = float(L.get("rong", 0.5)) * W, float(L.get("cao", 0.1)) * H
        lp = Image.new("RGBA", (int(w + vw * 2 + 4), int(h + vw * 2 + 4)), (0, 0, 0, 0))
        ImageDraw.Draw(lp).rounded_rectangle((vw + 2, vw + 2, vw + 2 + w, vw + 2 + h), radius=float(L.get("bo", 0)) * k, fill=fill,
                                             outline=vc, width=vw)
    if L.get("bong"):
        lp = co_bong(lp, L["bong"], k)
    if L.get("xoay"):
        lp = lp.rotate(float(L["xoay"]), resample=Image.BICUBIC, expand=True)
    return dan(can, lp, cx, cy, L.get("neo", "mm"))


def lop_anh(can, L, W, H, k):
    """Ảnh sản phẩm/nhân vật/logo: {"loai":"anh","tep":"...","x":0.7,"y":0.6,"rong":0.4,"tron":false,"bo":24,"vien":[8,"#fff"],"bong":[...],"xoay":6}"""
    from PIL import Image, ImageDraw
    im = Image.open(os.path.expanduser(L["tep"])).convert("RGBA")
    if L.get("cat"):   # [x0, y0, x1, y1] tỉ lệ của ảnh gốc, cắt lấy phần cần dùng
        c = L["cat"]
        im = im.crop((int(c[0] * im.width), int(c[1] * im.height), int(c[2] * im.width), int(c[3] * im.height)))
    if L.get("tron"):   # cắt vuông quanh điểm "tam" (mặc định giữa) trước khi thu nhỏ
        s = min(im.size)
        fx, fy = L.get("tam") or [0.5, 0.5]
        x = int(min(max(0, im.width * fx - s / 2), im.width - s))
        y = int(min(max(0, im.height * fy - s / 2), im.height - s))
        im = im.crop((x, y, x + s, y + s))
    rong = float(L.get("rong", 0.4)) * W
    im = im.resize((int(rong), int(im.height * rong / im.width)), Image.LANCZOS)
    m = Image.new("L", im.size, 0)
    if L.get("tron"):
        s = min(im.size)
        im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width - s) // 2 + s, (im.height - s) // 2 + s))
        m = Image.new("L", im.size, 0)
        ImageDraw.Draw(m).ellipse((0, 0, s - 1, s - 1), fill=255)
    else:
        ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=float(L.get("bo", 0)) * k, fill=255)
    a = im.getchannel("A")
    from PIL import ImageChops
    im.putalpha(ImageChops.multiply(a, m))
    vw = int(float((L.get("vien") or [0])[0]) * k)
    if vw:
        ra = Image.new("RGBA", (im.width + vw * 2, im.height + vw * 2), (0, 0, 0, 0))
        d = ImageDraw.Draw(ra)
        c = mau(L["vien"][1])
        if L.get("tron"):
            d.ellipse((0, 0, ra.width - 1, ra.height - 1), fill=c)
        else:
            d.rounded_rectangle((0, 0, ra.width - 1, ra.height - 1), radius=float(L.get("bo", 0)) * k + vw, fill=c)
        ra.paste(im, (vw, vw), im)
        im = ra
    if L.get("bong"):
        im = co_bong(im, L["bong"], k)
    if L.get("xoay"):
        im = im.rotate(float(L["xoay"]), resample=Image.BICUBIC, expand=True)
    return dan(can, im, float(L.get("x", 0.5)) * W, float(L.get("y", 0.5)) * H, L.get("neo", "mm"))


def ve_mot(tk, ra, xem_an_toan=False):
    from PIL import Image, ImageDraw
    khung = tk.get("khung", "doc")
    W, H = KHUNG.get(khung, KHUNG["doc"])
    k = min(W, H) / 1080
    canh_bao = []
    with tempfile.TemporaryDirectory() as tam:
        can = lam_nen(tk.get("nen"), W, H, tam)
        for i, L in enumerate(tk.get("lop") or []):
            loai = L.get("loai")
            if loai == "phu":
                can = lop_phu(can, L, W, H)
            elif loai == "vien_toi":
                can = lop_vien_toi(can, L, W, H)
            elif loai == "hat":
                can = lop_hat(can, L, W, H)
            elif loai in ("chu", "hinh", "anh"):
                can, hop = {"chu": lop_chu, "hinh": lop_hinh, "anh": lop_anh}[loai](can, L, W, H, k)
                if loai == "chu" and hop and khung in AN_TOAN:
                    x0, y0, x1, y1 = AN_TOAN[khung]
                    if hop[0] < x0 * W - 2 or hop[2] > x1 * W + 2 or hop[1] < y0 * H - 2 or hop[3] > y1 * H + 2:
                        canh_bao.append("lớp %d (chữ \"%s\") ra ngoài vùng an toàn: đáy/phải bị nút và mô tả che, "
                                        "lưới trang cá nhân cắt mất" % (i + 1, str(L.get("chu", ""))[:24]))
            else:
                canh_bao.append("lớp %d: loại '%s' không có, bỏ qua" % (i + 1, loai))
    Path(ra).parent.mkdir(parents=True, exist_ok=True)
    can.convert("RGB").save(ra, quality=95)
    if xem_an_toan and khung in AN_TOAN:
        x0, y0, x1, y1 = AN_TOAN[khung]
        xem = can.copy()
        d = ImageDraw.Draw(xem)
        d.rectangle((x0 * W, y0 * H, x1 * W, y1 * H), outline=(0, 255, 120, 255), width=4)
        xem.convert("RGB").save(str(ra).rsplit(".", 1)[0] + "-vung.jpg", quality=85)
    return canh_bao


# ---------------------------------------------------------------- lệnh
def lenh_ve(a):
    from PIL import Image, ImageDraw, ImageFont
    nhieu = len(a.thiet_ke) > 1
    ra_list = []
    for i, f in enumerate(a.thiet_ke, 1):
        tk = json.loads(Path(f).read_text(encoding="utf-8"))
        ra = str(Path(a.o) / ("bia-%d.png" % i)) if nhieu or not a.o.lower().endswith((".png", ".jpg")) else a.o
        cb = ve_mot(tk, ra, a.vung)
        print("XONG:", ra, "|", tk.get("y_do", ""))
        for c in cb:
            print("  CẢNH BÁO:", c)
        ra_list.append(ra)
    if nhieu:
        anh = [Image.open(p).convert("RGB") for p in ra_list]
        h = 960
        anh = [x.resize((int(x.width * h / x.height), h), Image.LANCZOS) for x in anh]
        to = Image.new("RGB", (sum(x.width for x in anh) + 30 * (len(anh) + 1), h + 150), (245, 243, 238))
        d = ImageDraw.Draw(to)
        ft = ImageFont.truetype(tim_font("svn-gilroy-black") if _co_font("svn-gilroy-black") else tim_font("arial bold"), 64)
        x = 30
        for i, im in enumerate(anh, 1):
            to.paste(im, (x, 30))
            # bản thu nhỏ cỡ lưới trang cá nhân để kiểm chữ còn đọc được
            nho = im.resize((im.width // 4, im.height // 4), Image.LANCZOS)
            to.paste(nho, (x + im.width - nho.width - 12, 30 + h - nho.height - 12))
            d.rectangle((x + im.width - nho.width - 12, 30 + h - nho.height - 12, x + im.width - 12, 30 + h - 12), outline="white", width=3)
            d.text((x + im.width / 2, h + 90), "Bìa %d" % i, font=ft, fill=(20, 16, 46), anchor="mm")
            x += im.width + 30
        p = Path(a.o) / "bia-chon.jpg"
        to.save(p, quality=90)
        print("TỜ CHỌN:", p, "(góc dưới mỗi bìa là bản thu nhỏ như trên lưới trang cá nhân)")


def _co_font(ten):
    try:
        tim_font(ten)
        return True
    except SystemExit:
        return False


def lenh_khung(a):
    from PIL import Image, ImageDraw, ImageFont
    dai = do_dai(a.video)
    if not dai:
        loi("không đọc được video")
    het = min(dai - 0.1, a.giay or dai)
    n = a.so
    ts = [round(0.2 + (het - 0.2) * i / max(1, n - 1), 1) for i in range(n)]
    with tempfile.TemporaryDirectory() as tam:
        anh = []
        for t in ts:
            p = Path(tam) / ("%.1f.jpg" % t)
            if lay_khung(a.video, t, p):
                anh.append((t, Image.open(p).convert("RGB")))
        if not anh:
            loi("không lấy được khung nào")
        w0 = 300
        anh = [(t, im.resize((w0, int(im.height * w0 / im.width)), Image.LANCZOS)) for t, im in anh]
        h0 = anh[0][1].height
        cot = 6 if anh[0][1].width < h0 else 4
        hang = math.ceil(len(anh) / cot)
        to = Image.new("RGB", (cot * (w0 + 12) + 12, hang * (h0 + 12) + 12), (20, 16, 46))
        d = ImageDraw.Draw(to)
        ft = ImageFont.truetype(tim_font("svn-gilroy-black") if _co_font("svn-gilroy-black") else tim_font("arial bold"), 30)
        for i, (t, im) in enumerate(anh):
            x, y = 12 + (i % cot) * (w0 + 12), 12 + (i // cot) * (h0 + 12)
            to.paste(im, (x, y))
            d.rounded_rectangle((x + 8, y + 8, x + 118, y + 52), radius=8, fill=(229, 38, 43))
            d.text((x + 63, y + 30), "%.1fs" % t, font=ft, fill="white", anchor="mm")
        Path(a.o).parent.mkdir(parents=True, exist_ok=True)
        to.save(a.o, quality=88)
    print("XONG:", a.o, "| các giây:", ", ".join("%.1f" % t for t, _ in anh))
    print("Chọn khung có biểu cảm rõ, mắt nhìn ống kính, sản phẩm thấy rõ; ghi vào thiết kế: \"nen\": {\"video\": ..., \"giay\": <số giây>}")


def lenh_font(a):
    from PIL import Image, ImageDraw, ImageFont
    muc = json.loads((GOC / "kho-data" / "muc-luc-font.json").read_text(encoding="utf-8"))
    co = {}
    for d in THU_MUC_FONT[:3]:
        if d.is_dir():
            for f in d.rglob("*"):
                if f.suffix.lower() in (".ttf", ".otf"):
                    co.setdefault(f.name, f)
    ds = []
    for x in muc:
        if a.nhom and x.get("nhom") != a.nhom:
            continue
        f = co.get(x["tep"])
        if f and co_dau_viet(f) and f.stem not in {g.stem for _, g in ds}:
            ds.append((x.get("nhom"), f))
    if not co:
        loi("chưa có kho font trên máy. Chạy: tai_kho.py tai --phan font")
    for nhom, f in ds:
        print("%-11s %s" % (nhom, f.stem))
    print("Tổng %d font có dấu tiếng Việt." % len(ds))
    if a.xem:
        hang = 70
        to = Image.new("RGB", (1400, hang * len(ds) + 20), "white")
        d = ImageDraw.Draw(to)
        nho = ImageFont.truetype(tim_font("arial") if _co_font("arial") else str(ds[0][1]), 20)
        for i, (nhom, f) in enumerate(ds):
            y = 10 + i * hang
            d.text((10, y + 22), f.stem[:26], font=nho, fill=(120, 120, 120))
            d.text((330, y + 8), "Sắc màu rực rỡ ĐẸP LỘNG LẪY 2026", font=ImageFont.truetype(str(f), 46), fill=(20, 16, 46))
        Path(a.o).parent.mkdir(parents=True, exist_ok=True)
        to.save(a.o, quality=85)
        print("XEM:", a.o)


def lenh_gan(a):
    """Ghép bìa làm khung đầu. Lấy đúng kích thước, fps của video; tiếng được đệm im lặng bằng độ dài khung bìa."""
    info = subprocess.run([FF, "-i", a.video], capture_output=True, text=True).stderr
    m = re.search(r"Video:.*?(\d{2,5})x(\d{2,5}).*?(\d+(?:\.\d+)?) fps", info)
    if not m:
        loi("không đọc được kích thước/fps của video.")
    W, H, fps = int(m.group(1)), int(m.group(2)), float(m.group(3))
    so_khung = max(1, round(a.giay * fps)) if a.giay else 1
    dai = so_khung / fps
    loc = ("[1:v]scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,setsar=1,fps=%s,format=yuv420p,trim=end_frame=%d[b];"
           "[0:v]setsar=1,format=yuv420p[v];" % (W, H, W, H, fps, so_khung))
    if "Audio:" in info:
        loc += "[0:a]adelay=%d:all=1[a];[b][v]concat=n=2:v=1:a=0[vo]" % round(dai * 1000)
        ra = ["-map", "[vo]", "-map", "[a]", "-c:a", "aac", "-b:a", "192k"]
    else:
        loc += "[b][v]concat=n=2:v=1:a=0[vo]"
        ra = ["-map", "[vo]"]
    r = subprocess.run([FF, "-v", "error", "-y", "-i", a.video, "-loop", "1", "-i", a.bia, "-filter_complex", loc, *ra,
                        "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", str(fps),
                        "-movflags", "+faststart", a.o], capture_output=True, text=True)
    if r.returncode:
        loi("ffmpeg: " + r.stderr[-600:])
    print("XONG:", a.o, "| bìa dài %d khung (%.3f giây), video %dx%d %.2f fps" % (so_khung, dai, W, H, fps))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="lenh", required=True)
    p = sp.add_parser("khung", help="tờ khung ứng viên có số giây")
    p.add_argument("--video", required=True)
    p.add_argument("--so", type=int, default=12)
    p.add_argument("--giay", type=float, default=0, help="chỉ lấy trong N giây đầu (mặc định cả video)")
    p.add_argument("-o", required=True)
    p.set_defaults(f=lenh_khung)
    p = sp.add_parser("font", help="liệt kê font có dấu tiếng Việt")
    p.add_argument("--nhom", choices=["tieu_de", "khong_chan", "co_chan", "viet_tay"])
    p.add_argument("--xem", action="store_true", help="vẽ tờ xem mẫu chữ")
    p.add_argument("-o", default="font-xem.jpg")
    p.set_defaults(f=lenh_font)
    p = sp.add_parser("ve", help="vẽ bìa từ tệp thiết kế JSON")
    p.add_argument("thiet_ke", nargs="+")
    p.add_argument("-o", required=True, help="tệp .png (1 thiết kế) hoặc thư mục (nhiều thiết kế)")
    p.add_argument("--vung", action="store_true", help="xuất thêm ảnh có khung vùng an toàn để tự kiểm")
    p.set_defaults(f=lenh_ve)
    p = sp.add_parser("gan", help="gắn bìa vào khung đầu video")
    p.add_argument("--video", required=True)
    p.add_argument("--bia", required=True)
    p.add_argument("--giay", type=float, default=0, help="độ dài bìa (mặc định 1 khung hình)")
    p.add_argument("-o", required=True)
    p.set_defaults(f=lenh_gan)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
