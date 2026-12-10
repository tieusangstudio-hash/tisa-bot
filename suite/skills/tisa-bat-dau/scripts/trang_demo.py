#!/usr/bin/env python3
"""Sinh trang xem mẫu (demo.html) cho lệnh "Bắt đầu" của bộ Video Chuyên Gia TISA.

Trang là MỘT file HTML tĩnh, mở bằng trình duyệt bất kỳ (máy tính hoặc điện thoại), không cần mạng.
Mỗi mẫu một thẻ: số, tên, dải màu, video demo 30 giây (chỉ tải khi bấm xem), nút xem ảnh graphic,
dòng "hợp với...". Tự quét MỌI thư mục `tisa-edit-*` nên thêm mẫu 16, 17... là có trên trang.

Cách dùng:
    python trang_demo.py                         # quét thư mục cha của skill tisa-bat-dau, ghi tisa-bat-dau/demo.html
    python trang_demo.py --goc /duong/dan/skills # chỉ định thư mục chứa các skill tisa-edit-*
    python trang_demo.py --ra ~/Desktop/mau.html # ghi chỗ khác (đường dẫn tới video tự tính lại)
    python trang_demo.py --mo                    # sinh xong mở luôn trình duyệt

Video, ảnh được trỏ bằng đường dẫn TƯƠNG ĐỐI từ file HTML, nên chép cả thư mục `skills` sang máy khác vẫn xem được.
Chỉ dùng thư viện có sẵn của Python.
"""
import argparse
import html
import json
import os
import re
import struct
import subprocess
import sys
import webbrowser
from urllib.parse import quote

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GOC_MAC_DINH = os.path.dirname(SKILL)

AM = {"manh": "Âm thanh mạnh", "dien-anh": "Âm thanh điện ảnh", "cong-nghe": "Âm thanh công nghệ", "am": "Âm thanh ấm"}


def doc_json(p):
    try:
        with open(p, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def doc_text(p):
    try:
        with open(p, encoding="utf-8") as f:
            return f.read()
    except Exception:
        return ""


def co_anh_jpg(p):
    """(rộng, cao) của ảnh JPEG/PNG, đọc thẳng phần đầu tệp (không cần Pillow). Không đọc được thì None."""
    try:
        with open(p, "rb") as f:
            dau = f.read(26)
            if dau[:8] == b"\x89PNG\r\n\x1a\n":
                w, h = struct.unpack(">II", dau[16:24])
                return w, h
            if dau[:2] != b"\xff\xd8":
                return None
            f.seek(2)
            while True:
                b = f.read(1)
                while b and b != b"\xff":
                    b = f.read(1)
                while b == b"\xff":
                    b = f.read(1)
                if not b:
                    return None
                m = b[0]
                if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    f.read(3)
                    h, w = struct.unpack(">HH", f.read(4))
                    return w, h
                dai = struct.unpack(">H", f.read(2))[0]
                f.seek(dai - 2, 1)
    except Exception:
        return None


def hop_voi(skill_md, pc):
    m = re.search(r"Hợp(?: với)?:\s*([^.\"]+)", skill_md)
    if m:
        return m.group(1).strip()
    for k in ("hop_voi", "hop", "dung_cho"):
        if isinstance(pc.get(k), str) and pc[k].strip():
            return pc[k].strip()
        if isinstance(pc.get(k), list) and pc[k]:
            return ", ".join(map(str, pc[k]))
    mo = str(pc.get("mo_ta") or "").strip()
    return (mo[:140] + "…") if len(mo) > 140 else mo


def ten_tu_slug(slug):
    phan = re.sub(r"^tisa-edit-\d+-?", "", slug).replace("-", " ").strip()
    return phan.title() if phan else slug


def mau_hex(x, mac_dinh):
    x = str(x or "").strip()
    return x if re.fullmatch(r"#[0-9A-Fa-f]{3}([0-9A-Fa-f]{3})?", x) else mac_dinh


def do_sang(hx):
    hx = hx.lstrip("#")
    if len(hx) == 3:
        hx = "".join(c * 2 for c in hx)
    r, g, b = int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16)
    return (r * 299 + g * 587 + b * 114) / 1000


def tron(a, b, t):
    """Trộn 2 màu hex: t=0 ra a, t=1 ra b."""
    def rgb(h):
        h = h.lstrip("#")
        h = "".join(c * 2 for c in h) if len(h) == 3 else h
        return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    x, y = rgb(a), rgb(b)
    return "#%02X%02X%02X" % tuple(int(round(x[i] + (y[i] - x[i]) * t)) for i in range(3))


def url_tuong_doi(dich, thu_muc_html):
    rel = os.path.relpath(dich, thu_muc_html).replace(os.sep, "/")
    return "/".join(quote(p) for p in rel.split("/"))


def quet(goc, thu_muc_html):
    ds = []
    for ten in sorted(os.listdir(goc)):
        d = os.path.join(goc, ten)
        m = re.match(r"^tisa-edit-(\d+)(?:-|$)", ten)
        if not (m and os.path.isdir(d)):
            continue
        pc = doc_json(os.path.join(d, "phong-cach.json"))
        md = doc_text(os.path.join(d, "SKILL.md"))
        demo = os.path.join(d, "demo")
        tep = {k: os.path.join(demo, v) for k, v in (("video", "demo.mp4"), ("graphic", "graphic.jpg"), ("anh", "anh.jpg"))}
        co = {k: os.path.isfile(p) and os.path.getsize(p) > 0 for k, p in tep.items()}
        kich = co_anh_jpg(tep["anh"]) if co["anh"] else None
        cd = pc.get("chuyen_dong") if isinstance(pc.get("chuyen_dong"), dict) else {}
        ds.append({
            "so": int(m.group(1)), "slug": ten, "ma": "tisa-edit-%02d" % int(m.group(1)),
            "ten": str(pc.get("ten") or ten_tu_slug(ten)),
            "hop": hop_voi(md, pc),
            "mau": [mau_hex(pc.get("mau_chinh"), "#E50914"), mau_hex(pc.get("mau_phu"), "#FFFFFF"),
                    mau_hex(pc.get("mau_toi"), "#111111"), mau_hex(pc.get("mau_sang"), "#FFFFFF")],
            "nen_sang": mau_hex(pc.get("mau_nen"), ""),
            "am": AM.get(str(cd.get("am") or ""), ""),
            "video": url_tuong_doi(tep["video"], thu_muc_html) if co["video"] else "",
            "graphic": url_tuong_doi(tep["graphic"], thu_muc_html) if co["graphic"] else "",
            "anh": url_tuong_doi(tep["anh"], thu_muc_html) if co["anh"] else "",
            "ti_le": "%d / %d" % kich if kich else "16 / 9",
            "thieu": [k for k, v in co.items() if not v],
        })
    ds.sort(key=lambda x: (x["so"], x["slug"]))
    return ds


CSS = """
*{box-sizing:border-box;margin:0;padding:0}
:root{--nen:#0d0f14;--the:#161a22;--chu:#f2f4f8;--mo:#9aa3b2;--vien:#262c38}
html{-webkit-text-size-adjust:100%}
body{background:var(--nen);color:var(--chu);font-family:"Be Vietnam Pro",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.45}
header{padding:28px 18px 12px;max-width:1280px;margin:0 auto}
h1{font-size:clamp(22px,4.6vw,34px);font-weight:800;letter-spacing:-.01em}
h1 b{color:#ffb000}
.dan{color:var(--mo);margin-top:8px;font-size:15px;max-width:760px}
.buoc{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.buoc span{background:#1d2230;border:1px solid var(--vien);border-radius:999px;padding:6px 12px;font-size:13px}
.buoc span b{color:#ffb000;margin-right:4px}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;padding:10px 18px 40px;max-width:1280px;margin:0 auto}
.the{background:var(--the);border:1px solid var(--vien);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.dau{display:flex;align-items:center;gap:12px;padding:12px 14px}
.so{flex:none;width:46px;height:46px;border-radius:12px;display:grid;place-items:center;font-size:22px;font-weight:900}
.ten{font-size:17px;font-weight:800;line-height:1.2}
.ma{font-size:12px;opacity:.75;margin-top:2px}
.khung{position:relative;background:#000}
.khung video{display:block;width:100%;height:auto;max-height:70vh;background:#000;object-fit:contain}
.chua{display:grid;place-items:center;color:var(--mo);font-size:14px;background:#0a0c10;text-align:center;padding:12px}
.than{padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px;flex:1}
.mau{display:flex;gap:6px;align-items:center}
.mau i{width:22px;height:22px;border-radius:6px;border:1px solid rgba(255,255,255,.18)}
.mau small{color:var(--mo);font-size:12px;margin-left:6px}
.hop{font-size:14px}
.hop b{color:var(--mo);font-weight:600}
.nut{display:flex;gap:8px;margin-top:auto;flex-wrap:wrap}
.nut button,.nut a{flex:1 1 120px;border:0;border-radius:10px;padding:11px 12px;font:inherit;font-size:14px;font-weight:700;cursor:pointer;text-align:center;text-decoration:none}
.nut .phu{background:#232938;color:var(--chu)}
.nut .phu[disabled]{opacity:.4;cursor:default}
#phong{position:fixed;inset:0;background:rgba(0,0,0,.88);display:none;align-items:center;justify-content:center;padding:14px;z-index:9;flex-direction:column;gap:10px}
#phong.mo{display:flex}
#phong img{max-width:100%;max-height:86vh;border-radius:10px}
#phong p{color:#ddd;font-size:14px}
#bao{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#ffb000;color:#111;font-weight:800;padding:10px 16px;border-radius:999px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:10}
#bao.hien{opacity:1}
footer{color:var(--mo);font-size:12px;text-align:center;padding:0 18px 28px}
@media (max-width:420px){main{grid-template-columns:1fr;padding:8px 10px 30px}header{padding:20px 12px 8px}}
"""

JS = """
const vs=[...document.querySelectorAll('video')];
vs.forEach(v=>v.addEventListener('play',()=>vs.forEach(o=>{if(o!==v)o.pause()})));
const phong=document.getElementById('phong'),hinh=phong.querySelector('img'),chu=phong.querySelector('p');
function xem(src,ten){hinh.src=src;chu.textContent=ten+' (bấm ra ngoài để đóng)';phong.classList.add('mo')}
phong.addEventListener('click',()=>{phong.classList.remove('mo');hinh.removeAttribute('src')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')phong.click()});
const bao=document.getElementById('bao');
function chon(so){const t=String(so);const xong=()=>{bao.textContent='Đã chép số '+t+'. Dán vào khung chat rồi gửi.';bao.classList.add('hien');setTimeout(()=>bao.classList.remove('hien'),2600)};
 if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(xong,()=>{bao.textContent='Gõ số '+t+' vào khung chat';bao.classList.add('hien');setTimeout(()=>bao.classList.remove('hien'),2600)})}
 else{const o=document.createElement('textarea');o.value=t;document.body.appendChild(o);o.select();try{document.execCommand('copy')}catch(e){}o.remove();xong()}}
"""


def the_html(m):
    e = html.escape
    chinh, phu, toi, sang = m["mau"]
    chu_so = "#111" if do_sang(chinh) > 150 else "#fff"
    nen_dau = m["nen_sang"] or toi
    nen_cuoi = tron(nen_dau, chinh, 0.35)
    chu_dau = "#111" if do_sang(nen_dau) > 150 else "#fff"
    if m["video"]:
        poster = (' poster="%s"' % e(m["anh"])) if m["anh"] else ""
        khung = ('<video controls playsinline preload="none"%s style="aspect-ratio:%s">'
                 '<source src="%s" type="video/mp4">Trình duyệt chưa phát được video này.</video>') % (poster, m["ti_le"], e(m["video"]))
    elif m["anh"]:
        khung = '<img src="%s" alt="" loading="lazy" style="display:block;width:100%%;aspect-ratio:%s;object-fit:cover">' % (e(m["anh"]), m["ti_le"])
    else:
        khung = '<div class="chua" style="aspect-ratio:%s">Video xem thử đang được dựng</div>' % m["ti_le"]
    if m["graphic"]:
        nut_g = ('<button class="phu" type="button" data-src="%s" data-ten="Mẫu %d · %s" '
                 'onclick="xem(this.dataset.src,this.dataset.ten)">Xem graphic</button>') % (e(m["graphic"]), m["so"], e(m["ten"]))
    else:
        nut_g = '<button class="phu" type="button" disabled>Graphic đang làm</button>'
    am = ('<small>%s</small>' % e(m["am"])) if m["am"] else ""
    hop = ('<p class="hop"><b>Hợp với:</b> %s</p>' % e(m["hop"])) if m["hop"] else ""
    return """<article class="the" id="mau-%d">
 <div class="dau" style="background:linear-gradient(120deg,%s 0%%,%s 100%%);color:%s">
  <div class="so" style="background:%s;color:%s">%d</div>
  <div><div class="ten">%s</div><div class="ma">%s</div></div>
 </div>
 <div class="khung">%s</div>
 <div class="than">
  <div class="mau"><i style="background:%s"></i><i style="background:%s"></i><i style="background:%s"></i><i style="background:%s"></i>%s</div>
  %s
  <div class="nut">%s<button type="button" onclick="chon(%d)" style="background:%s;color:%s">Chọn mẫu %d</button></div>
 </div>
</article>""" % (m["so"], nen_dau, nen_cuoi, chu_dau, chinh, chu_so, m["so"], e(m["ten"]), e(m["ma"]),
                  khung, chinh, phu, toi, sang, am, hop, nut_g, m["so"], chinh, chu_so, m["so"])


def trang(ds):
    so_ds = ", ".join(str(m["so"]) for m in ds)
    return """<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Chọn mẫu edit video · Học Viện TISA</title>
<style>%s</style>
</head>
<body>
<header>
 <h1>Chọn <b>mẫu edit</b> cho video của bạn</h1>
 <p class="dan">Bấm ▶ để xem video 30 giây của từng mẫu. Bấm "Xem graphic" để xem các khung chữ, hình của mẫu. Ưng mẫu nào thì <b>gõ số của mẫu đó vào khung chat</b>.</p>
 <div class="buoc"><span><b>1</b>Xem mẫu</span><span><b>2</b>Gõ số mẫu</span><span><b>3</b>Trả lời vài câu</span><span><b>4</b>Gửi video</span><span><b>5</b>Duyệt đề xuất</span></div>
</header>
<main>
%s
</main>
<footer>%d mẫu: %s · Chưa chọn được thì gõ "AI chọn" · Học Viện TISA</footer>
<div id="phong"><img alt=""><p></p></div>
<div id="bao"></div>
<script>%s</script>
</body>
</html>
""" % (CSS, "\n".join(the_html(m) for m in ds), len(ds), html.escape(so_ds), JS)


def mo_trinh_duyet(p):
    try:
        if sys.platform == "darwin":
            subprocess.run(["open", p], check=False)
        elif os.name == "nt":
            os.startfile(p)  # noqa
        else:
            webbrowser.open("file://" + p)
    except Exception:
        print("Không tự mở được. Mở tay file:", p)


class DinhDang(argparse.RawDescriptionHelpFormatter):
    def add_usage(self, usage, actions, groups, prefix=None):
        return super().add_usage(usage, actions, groups, prefix or "Cách gọi: ")


def main():
    ap = argparse.ArgumentParser(description="Sinh trang xem mẫu demo.html (lưới thẻ các mẫu tisa-edit-*).",
                                 formatter_class=DinhDang, add_help=False,
                                 epilog="Ví dụ: python trang_demo.py --mo")
    ap._optionals.title = "Tham số"
    ap.add_argument("-h", "--help", action="help", help="hiện hướng dẫn này rồi thoát")
    ap.add_argument("--goc", default=GOC_MAC_DINH, help="thư mục chứa các skill tisa-edit-* (mặc định: thư mục cha của tisa-bat-dau)")
    ap.add_argument("--ra", default=os.path.join(SKILL, "demo.html"), help="nơi ghi file HTML (mặc định: tisa-bat-dau/demo.html)")
    ap.add_argument("--mo", action="store_true", help="sinh xong mở luôn bằng trình duyệt")
    a = ap.parse_args()

    goc = os.path.abspath(os.path.expanduser(a.goc))
    ra = os.path.abspath(os.path.expanduser(a.ra))
    if not os.path.isdir(goc):
        raise SystemExit("Không thấy thư mục: %s" % goc)
    os.makedirs(os.path.dirname(ra), exist_ok=True)
    ds = quet(goc, os.path.dirname(ra))
    if not ds:
        raise SystemExit("Không thấy mẫu nào (thư mục tisa-edit-*) trong %s. Dùng --goc trỏ đúng thư mục skills." % goc)
    with open(ra, "w", encoding="utf-8") as f:
        f.write(trang(ds))

    print("XONG: %s" % ra)
    print("Có %d mẫu: %s" % (len(ds), ", ".join(str(m["so"]) for m in ds)))
    thieu = [(m["so"], m["thieu"]) for m in ds if m["thieu"]]
    ten_tep = {"video": "video demo", "graphic": "ảnh graphic", "anh": "ảnh bìa"}
    for so, t in thieu:
        print("  Mẫu %d còn thiếu: %s" % (so, ", ".join(ten_tep[x] for x in t)))
    if not thieu:
        print("Mẫu nào cũng đủ video, ảnh graphic, ảnh bìa.")
    print("Danh sách cho tin nhắn: " + " · ".join("%d %s" % (m["so"], m["ten"]) for m in ds))
    if a.mo:
        mo_trinh_duyet(ra)


if __name__ == "__main__":
    main()
