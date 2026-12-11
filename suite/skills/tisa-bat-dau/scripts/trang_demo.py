#!/usr/bin/env python3
"""Sinh trang xem mẫu (trang-mau.html) cho lệnh "Bắt đầu" của bộ Video Chuyên Gia TISA.

Trang là MỘT file HTML chứa sẵn mọi thứ (mã graphic, phông, ảnh, video nền): mở bằng trình duyệt bất kỳ (máy tính hoặc
điện thoại), qua TISA BOT ở địa chỉ nào cũng được, tải về mở cũng được, không cần mạng, không gọi tệp nào khác.
Mỗi mẫu một thẻ: số, tên, dải màu, khung 9:16 có người nói làm nền và BỘ GRAPHIC THẬT của mẫu chạy ngay bằng HTML
(đóng gói sẵn bằng cong-cu/trang-mau-html/dung_trang.py), nút từng kiểu graphic, nút xem lớn, dòng "hợp với...".
Tự quét MỌI thư mục `tisa-edit-*`: mẫu nhân bản 16, 17... chưa có bộ graphic HTML thì hiện video demo nếu có.
Trang đã sinh sẵn (trang-mau.html) và đi kèm bộ skill: KHÔNG cần chạy lại mỗi lần gửi link.

Cách dùng:
    python trang_demo.py                         # quét thư mục cha của skill tisa-bat-dau, ghi tisa-bat-dau/trang-mau.html
    python trang_demo.py --goc /duong/dan/skills # chỉ định thư mục chứa các skill tisa-edit-*
    python trang_demo.py --ra ~/Desktop/mau.html # ghi chỗ khác
    python trang_demo.py --html <thu-muc>        # lấy mã graphic từ thư mục đóng gói (máy làm bộ); không có thì
                                                 # dùng lại phần graphic đã nhúng trong trang-mau.html cũ
    python trang_demo.py --mo                    # sinh xong mở luôn trình duyệt

Mẫu nhân bản (16+) chưa có bộ graphic HTML thì hiện video demo của mẫu (đường dẫn tương đối tới tisa-edit-*/demo/).
Chỉ dùng thư viện có sẵn của Python.
"""
import argparse
import base64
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


NHAN = {"tieu-de": "Tiêu đề mở đầu", "ten-chuc-danh": "Tên + chức danh", "dem-so": "Đếm số", "buoc": "Bước",
        "so-sanh": "So sánh", "checklist": "Danh sách tick", "canh-bao": "Cảnh báo", "nut-cta": "Nút kêu gọi",
        "tu-khoa": "Từ khóa", "the-viec": "Thẻ việc", "dau-moc": "Dấu mộc", "the-icon": "Thẻ biểu tượng",
        "trich-dan": "Trích dẫn", "so-do-nhanh": "Sơ đồ nhánh", "the-nhom": "Thẻ nhóm", "mui-ten": "Mũi tên",
        "bieu-do-cot": "Biểu đồ cột", "dong-thoi-gian": "Dòng thời gian", "chu-sau-nguoi": "Chữ sau người",
        "bong-thoai": "Bong bóng thoại", "thong-bao": "Thông báo", "go-chu": "Gõ chữ", "emoji-noi": "Biểu tượng nổi",
        "the-anh": "Thẻ ảnh", "so-lon-nhan": "Số lớn", "chu-khoa-2-tang": "Chữ khóa 2 tầng"}


def quet(goc, thu_muc_html, co_bo):
    """co_bo: tên các bộ graphic đã có mã nhúng trong trang."""
    ds = []
    for ten in sorted(os.listdir(goc)):
        d = os.path.join(goc, ten)
        m = re.match(r"^tisa-edit-(\d+)(?:-|$)", ten)
        if not (m and os.path.isdir(d)):
            continue
        pc = doc_json(os.path.join(d, "phong-cach.json"))
        md = doc_text(os.path.join(d, "SKILL.md"))
        bo = str(pc.get("goi_goc") or "").strip()
        co = bool(bo) and bo in co_bo
        video = os.path.join(d, "demo", "demo.mp4")
        bia = os.path.join(d, "demo", "anh.jpg")
        cd = pc.get("chuyen_dong") if isinstance(pc.get("chuyen_dong"), dict) else {}
        ds.append({
            "so": int(m.group(1)), "slug": ten, "ma": "tisa-edit-%02d" % int(m.group(1)),
            "ten": str(pc.get("ten") or ten_tu_slug(ten)),
            "hop": hop_voi(md, pc),
            "mau": [mau_hex(pc.get("mau_chinh"), "#E50914"), mau_hex(pc.get("mau_phu"), "#FFFFFF"),
                    mau_hex(pc.get("mau_toi"), "#111111"), mau_hex(pc.get("mau_sang"), "#FFFFFF")],
            "nen_sang": mau_hex(pc.get("mau_nen"), ""),
            "am": AM.get(str(cd.get("am") or ""), ""),
            "bo": bo if co else "",
            "js": bo if co else "",
            # mẫu nhân bản (16+) chưa có bộ graphic chạy HTML: dùng video demo nếu có
            "video": url_tuong_doi(video, thu_muc_html) if os.path.isfile(video) and not co else "",
            # video ngang 30 giây có âm thanh (đã dựng sẵn, đi kèm bộ skill): chế độ xem mặc định
            "ngang": url_tuong_doi(video, thu_muc_html) if os.path.isfile(video) else "",
            "bia": url_tuong_doi(bia, thu_muc_html) if os.path.isfile(bia) else "",
        })
    ds.sort(key=lambda x: (x["so"], x["slug"]))
    return ds


MOC_DAU, MOC_CUOI = "<!--TISA-TAI-NGUYEN:DAU-->", "<!--TISA-TAI-NGUYEN:CUOI-->"
MIME = {".ttf": "font/ttf", ".otf": "font/otf", ".woff": "font/woff", ".woff2": "font/woff2", ".png": "image/png",
        ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".webp": "image/webp", ".gif": "image/gif",
        ".mp4": "video/mp4", ".json": "application/json"}


def data_url(p):
    with open(p, "rb") as f:
        b = f.read()
    loai = "font/woff2" if b[:4] == b"wOF2" else MIME.get(os.path.splitext(p)[1].lower(), "application/octet-stream")
    return "data:%s;base64,%s" % (loai, base64.b64encode(b).decode("ascii"))


def khoi_ma(ten, ma):
    """Mã JS cất nguyên trong <script type="text/plain">, trang nạp khi cần (mẫu nào hiện ra mới chạy mã mẫu đó)."""
    ma = re.sub(r"</(script)", r"<\\/\1", ma, flags=re.I).replace("<!--", "<\\!--")
    return '<script type="text/plain" id="js-%s">%s</script>' % (html.escape(ten), ma)


def tai_nguyen_tu_thu_muc(mh):
    """Phần nhúng (mã + phông + ảnh + nền) từ thư mục đóng gói của dung_trang.py. Trả (khối HTML, tên các bộ) hoặc None."""
    if not os.path.isfile(os.path.join(mh, "chay.js")):
        return None
    phan, co, tep = [khoi_ma("chay", doc_text(os.path.join(mh, "chay.js")))], set(), {}
    for f in sorted(os.listdir(mh)):
        if f.endswith(".js") and f != "chay.js":
            co.add(f[:-3]); phan.append(khoi_ma(f[:-3], doc_text(os.path.join(mh, f))))
    for goc_, _, fs in os.walk(mh):
        for f in fs:
            if f.startswith(".") or f.endswith(".js"):
                continue
            k = os.path.relpath(os.path.join(goc_, f), mh).replace(os.sep, "/")
            if k.startswith("tep/"):
                k = k[4:]                       # tep/<bo>/public/... -> <bo>/public/... (khóa staticFile)
            elif not (k.startswith("nen.") or k.endswith(".webp")):
                continue
            tep[k] = data_url(os.path.join(goc_, f))
    # cùng một phông dùng ở nhiều bộ: nhúng một lần, các khóa trỏ chung
    duy, so, chi = [], {}, {}
    for k, v in tep.items():
        if v not in so:
            so[v] = len(duy); duy.append(v)
        chi[k] = so[v]
    phan.append("<script>window.TISA_TEP=(function(u,m){var o={};for(var k in m)o[k]=u[m[k]];return o})(%s,%s);</script>"
                % (json.dumps(duy, separators=(",", ":")), json.dumps(chi, separators=(",", ":"))))
    return MOC_DAU + "\n" + "\n".join(phan) + "\n" + MOC_CUOI, co


def tai_nguyen_tu_trang_cu(p):
    """Dùng lại phần đã nhúng trong trang-mau.html cũ (máy học viên không có thư mục đóng gói)."""
    t = doc_text(p)
    i, j = t.find(MOC_DAU), t.find(MOC_CUOI)
    if i < 0 or j < i:
        return None
    khoi = t[i:j + len(MOC_CUOI)]
    return khoi, set(re.findall(r'<script type="text/plain" id="js-([^"]+)">', khoi)) - {"chay"}


CSS = """
*{box-sizing:border-box;margin:0;padding:0}
:root{--nen:#0d0f14;--the:#161a22;--chu:#f2f4f8;--mo:#9aa3b2;--vien:#262c38}
html{-webkit-text-size-adjust:100%}
body{background:var(--nen);color:var(--chu);font-family:"Be Vietnam Pro",-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;line-height:1.45}
header{padding:28px 18px 12px;max-width:1320px;margin:0 auto}
h1{font-size:clamp(22px,4.6vw,34px);font-weight:800;letter-spacing:-.01em}
h1 b{color:#ffb000}
.dan{color:var(--mo);margin-top:8px;font-size:15px;max-width:820px}
.dan b{color:var(--chu)}
.buoc{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.buoc span{background:#1d2230;border:1px solid var(--vien);border-radius:999px;padding:6px 12px;font-size:13px}
.buoc span b{color:#ffb000;margin-right:4px}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;padding:10px 18px 40px;max-width:1320px;margin:0 auto}
.che{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.che button{font:inherit;font-size:14px;font-weight:700;padding:10px 16px;border-radius:12px;border:1px solid var(--vien);background:#1d2230;color:var(--chu);cursor:pointer}
.che button.on{background:#ffb000;border-color:#ffb000;color:#111}
.che small{display:block;font-weight:500;font-size:12px;opacity:.75}
.ngang{position:relative;aspect-ratio:16/9;background:#000 center/cover}
.ngang video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}
/* khung ngang: tối đa 2 cột, giữa màn hình, video to dễ xem; không bao giờ tràn ngang */
body.che-ngang main{grid-template-columns:repeat(2,minmax(0,1fr));max-width:1200px;gap:20px}
.the{min-width:0}
body.che-ngang header{max-width:1200px}
body.che-ngang .the.co-ngang .san,body.che-ngang .the.co-ngang .chips{display:none}
body.che-doc .the .ngang{display:none}
.the{background:var(--the);border:1px solid var(--vien);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.dau{display:flex;align-items:center;gap:12px;padding:12px 14px}
.so{flex:none;width:44px;height:44px;border-radius:12px;display:grid;place-items:center;font-size:21px;font-weight:900}
.ten{font-size:16px;font-weight:800;line-height:1.2}
.ma{font-size:12px;opacity:.75;margin-top:2px}
.san{position:relative;aspect-ratio:9/16;background:#000 var(--anh-nen,none) center/cover;overflow:hidden;cursor:zoom-in}
.san video.nen{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.san video.demo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}
.lop{position:absolute;inset:0;pointer-events:none}
.dang{position:absolute;left:8px;bottom:8px;background:rgba(0,0,0,.62);backdrop-filter:blur(4px);color:#fff;font-size:12px;font-weight:700;padding:4px 9px;border-radius:999px;pointer-events:none}
.to{position:absolute;right:8px;top:8px;background:rgba(0,0,0,.55);color:#fff;border:0;border-radius:999px;font:inherit;font-size:12px;font-weight:700;padding:5px 10px;cursor:pointer}
.cho{position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-size:13px;text-align:center;padding:14px;background:rgba(0,0,0,.35);pointer-events:none}
.than{padding:12px 14px 14px;display:flex;flex-direction:column;gap:10px;flex:1}
.mau{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.mau i{width:20px;height:20px;border-radius:6px;border:1px solid rgba(255,255,255,.18)}
.mau small{color:var(--mo);font-size:12px;margin-left:6px}
.hop{font-size:13.5px}
.hop b{color:var(--mo);font-weight:600}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chips button{background:#1f2431;color:#cdd3de;border:1px solid var(--vien);border-radius:999px;padding:4px 9px;font:inherit;font-size:12px;cursor:pointer}
.chips button.on{background:var(--c,#ffb000);color:var(--cc,#111);border-color:transparent;font-weight:700}
.chips .them{background:transparent;color:var(--mo);border-style:dashed}
.nut{display:flex;gap:8px;margin-top:auto}
.nut button{flex:1;border:0;border-radius:10px;padding:11px 12px;font:inherit;font-size:14px;font-weight:800;cursor:pointer}
#phong{position:fixed;inset:0;background:rgba(0,0,0,.9);display:none;z-index:9;padding:12px;gap:16px;align-items:center;justify-content:center}
#phong.mo{display:flex}
#phong .san{height:min(92vh,1100px);width:auto;cursor:default;border-radius:14px;flex:none}
#phong .ben{width:min(360px,40vw);display:flex;flex-direction:column;gap:12px;max-height:92vh;overflow:auto}
#phong h2{font-size:20px}
#phong .dong{position:absolute;right:14px;top:10px;background:#232938;color:#fff;border:0;border-radius:999px;width:38px;height:38px;font-size:20px;cursor:pointer;z-index:2}
#bao{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);background:#ffb000;color:#111;font-weight:800;padding:10px 16px;border-radius:999px;opacity:0;transition:opacity .2s;pointer-events:none;z-index:10}
#bao.hien{opacity:1}
footer{color:var(--mo);font-size:12px;text-align:center;padding:0 18px 28px}
@media (max-width:760px){#phong{flex-direction:column;justify-content:flex-start;overflow:auto}#phong .san{height:auto;width:min(92vw,56vh)}#phong .ben{width:100%;max-height:none}}
@media (max-width:760px){body.che-ngang main{grid-template-columns:1fr}}
@media (max-width:420px){main{grid-template-columns:1fr 1fr;gap:10px;padding:8px 8px 30px}header{padding:20px 12px 8px}.than{padding:10px}.chips{display:none}.hop{display:none}.ten{font-size:14px}.so{width:36px;height:36px;font-size:17px}.dau{padding:10px}}
"""

JS = r"""
const NHAN=__NHAN__, DS=__DS__;
// mọi thứ đã nhúng trong trang: window.TISA_TEP (phông, ảnh, nền), <script type="text/plain" id="js-..."> (mã graphic)
const TEP=k=>(window.TISA_TEP||{})[k]||k;
let NEN_MP4=TEP('nen.mp4');
if((window.TISA_TEP||{})['nen.jpg'])document.documentElement.style.setProperty('--anh-nen','url("'+TEP('nen.jpg')+'")');
if(NEN_MP4.startsWith('data:'))fetch(NEN_MP4).then(r=>r.blob()).then(b=>{NEN_MP4=URL.createObjectURL(b)}).catch(()=>{});
function nenVao(v){if(v&&!v.getAttribute('src'))v.src=NEN_MP4}
const daNap={};
function napJS(ten){if(!daNap[ten])daNap[ten]=new Promise((ok,loi)=>{const b=document.getElementById('js-'+ten);if(!b){loi(new Error('thiếu '+ten));return}
 const s=document.createElement('script');s.textContent=b.textContent;document.head.appendChild(s);ok()});return daNap[ten]}
async function napBo(m){await napJS('chay');await napJS(m.js);const ds=(window.TISA_DS||{})[m.bo];if(!ds)throw new Error('thiếu dữ liệu '+m.bo);return ds}
// bộ vẽ sẵn thành ảnh động (bộ 13): chạy lần lượt từng ảnh. Mỗi lần hiện phải là một địa chỉ MỚI (blob), vì trình duyệt
// dùng chung một lượt chạy cho mọi ảnh cùng địa chỉ: hiện lại sẽ đứng ở khung cuối (trống).
const BLOB={};let soAnh=0,blobCu=[];
async function anhMoi(u){if(u.startsWith('data:')&&!window.fetch)return u;try{if(!BLOB[u])BLOB[u]=fetch(u).then(r=>{if(!r.ok)throw 0;return r.blob()});const b=await BLOB[u];
 const x=URL.createObjectURL(b);blobCu.push(x);if(blobCu.length>6)URL.revokeObjectURL(blobCu.shift());return x}
 catch(e){delete BLOB[u];return u.startsWith('data:')?u:u+'?n='+(++soAnh)}}
function ganAnh(el,ds,opt){const giay=(opt&&opt.giay)||3.5;let i=0,t0=0,chay=false,hen=0,dung_o=0;
 const k=document.createElement('div');k.style.cssText='position:absolute;left:0;top:0;width:1080px;height:1920px;transform-origin:0 0';el.appendChild(k);
 const co=()=>{k.style.transform='scale('+(el.clientWidth/1080)+')'};co();const ro=new ResizeObserver(co);ro.observe(el);
 function ve(){k.innerHTML='';const d=ds[i];const w=document.createElement('div');const st=window.TISA_CHAY.dat(d)||{position:'absolute',inset:0};Object.assign(w.style,st);w.style.inset='0';
  const im=document.createElement('img');anhMoi(TEP(d.anh)).then(u=>{im.src=u});im.style.cssText='position:absolute;left:0;top:0;width:1080px;height:1920px';w.appendChild(im);k.appendChild(w)}
 function toi(){clearTimeout(hen);if(!chay)return;const con=giay*1000-(performance.now()-t0);hen=setTimeout(()=>{i=(i+1)%ds.length;t0=performance.now();ve();toi()},Math.max(0,con))}
 ve();const api={giay,den(j){i=j;t0=performance.now();ve();toi()},dung(){if(chay){chay=false;dung_o=performance.now()-t0;clearTimeout(hen)}},
  chay(){if(!chay){chay=true;t0=performance.now()-dung_o;toi()}},dangChay:()=>chay,khung:()=>Math.round((i*giay+Math.min(giay,(performance.now()-t0)/1000))*30),go(){chay=false;clearTimeout(hen);ro.disconnect();k.remove()}};
 if(!opt||opt.autoPlay!==false)api.chay();return api}
function gan(m,el,ds,opt){return ds[0]&&ds[0].anh?ganAnh(el,ds,opt):window.TISA_CHAY.gan(m.bo,el,ds,opt)}
function chipHTML(ds,het){return ds.map((d,i)=>'<button type="button" data-i="'+i+'"'+(!het&&i>=8?' hidden':'')+'>'+(NHAN[d.mau]||d.mau)+'</button>').join('')+(!het&&ds.length>8?'<button type="button" class="them">+'+(ds.length-8)+' kiểu khác</button>':'')}
function noiChip(box,P){box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;e.stopPropagation();
 if(b.classList.contains('them')){box.querySelectorAll('[hidden]').forEach(x=>x.hidden=false);b.remove();return}
 const p=P();if(p){p.den(+b.dataset.i);p.chay()}})}
function dangXem(o){if(!o.P)return;const i=Math.min(o.ds.length-1,Math.floor(o.P.khung()/(o.P.giay*30)));if(i===o.i)return;o.i=i;
 if(o.nhan)o.nhan.textContent=(i+1)+'/'+o.ds.length+' · '+(NHAN[o.ds[i].mau]||o.ds[i].mau);
 if(o.chips)o.chips.querySelectorAll('button[data-i]').forEach(b=>b.classList.toggle('on',+b.dataset.i===i))}
const the=[];
DS.forEach((m,j)=>{const el=document.getElementById('mau-'+m.so);if(!el||!m.js)return;const san=el.querySelector('.san');
 const o={m,san,lop:san.querySelector('.lop'),nhan:san.querySelector('.dang'),chips:el.querySelector('.chips'),cho:san.querySelector('.cho'),nen:san.querySelector('video.nen'),hien:false,P:null,ds:null,i:-1};
 the.push(o);noiChip(o.chips,()=>o.P);san.addEventListener('click',()=>moLon(m));});
async function batThe(o){if(o.P||o.dang)return;o.dang=1;try{o.ds=await napBo(o.m);o.chips.innerHTML=chipHTML(o.ds,false);
  o.P=gan(o.m,o.lop,o.ds,{autoPlay:o.hien});o.cho.remove()}catch(e){o.cho.textContent='Chưa tải được graphic. Tải lại trang để thử lại.'}o.dang=0}
const io=new IntersectionObserver(es=>es.forEach(e=>{const o=the.find(x=>x.san===e.target);if(!o)return;o.hien=e.intersectionRatio>=.45;
 if(o.hien){batThe(o);o.P&&o.P.chay();if(o.nen){nenVao(o.nen);o.nen.play().catch(()=>{})}}else{o.P&&o.P.dung();o.nen&&o.nen.pause()}}),{threshold:[0,.45]});
the.forEach(o=>io.observe(o.san));
setInterval(()=>{the.forEach(o=>o.hien&&dangXem(o));lon&&dangXem(lon)},250);
// xem lớn
const phong=document.getElementById('phong');let lon=null;
async function moLon(m){dongLon();the.forEach(o=>{o.P&&o.P.dung();o.nen&&o.nen.pause()});
 const chinh=m.mau[0],cs=sang(chinh)>150?'#111':'#fff';
 phong.innerHTML='<button class="dong" type="button" aria-label="Đóng">×</button><div class="san"><video class="nen" muted loop playsinline autoplay src="'+NEN_MP4+'"></video><div class="lop"></div><div class="dang"></div><div class="cho">Đang tải graphic…</div></div>'+
  '<div class="ben"><h2>Mẫu '+m.so+' · '+m.ten+'</h2><p class="hop">'+(m.hop?'<b>Hợp với:</b> '+m.hop:'')+'</p><p style="color:#9aa3b2;font-size:13px">Bấm từng kiểu để xem graphic đó.</p><div class="chips" style="--c:'+chinh+';--cc:'+cs+'"></div><div class="nut"><button type="button" style="background:'+chinh+';color:'+cs+'">Chọn mẫu '+m.so+'</button></div></div>';
 phong.classList.add('mo');document.body.style.overflow='hidden';
 const san=phong.querySelector('.san'),lop=san.querySelector('.lop');lon={m,nhan:san.querySelector('.dang'),chips:phong.querySelector('.chips'),P:null,ds:null,i:-1};const o=lon;
 phong.querySelector('.dong').onclick=dongLon;phong.querySelector('.nut button').onclick=()=>chon(m.so);noiChip(o.chips,()=>o.P);
 try{o.ds=await napBo(m);if(lon!==o)return;o.chips.innerHTML=chipHTML(o.ds,true);o.P=gan(m,lop,o.ds,{});san.querySelector('.cho').remove()}
 catch(e){san.querySelector('.cho').textContent='Chưa tải được graphic.'}}
function dongLon(){if(!lon)return;lon.P&&lon.P.go();lon=null;phong.classList.remove('mo');phong.innerHTML='';document.body.style.overflow='';
 the.forEach(o=>{if(o.hien){o.P&&o.P.chay();o.nen&&o.nen.play().catch(()=>{})}})}
phong.addEventListener('click',e=>{if(e.target===phong)dongLon()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')dongLon()});
function sang(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const r=parseInt(h.substr(0,2),16),g=parseInt(h.substr(2,2),16),b=parseInt(h.substr(4,2),16);return(r*299+g*587+b*114)/1000}
// hai cách xem: video ngang có âm thanh (mặc định) và graphic dọc chạy ngay
function doiChe(c){document.body.classList.toggle('che-ngang',c==='ngang');document.body.classList.toggle('che-doc',c!=='ngang');
 document.querySelectorAll('.che button').forEach(b=>b.classList.toggle('on',b.dataset.che===c));
 if(c!=='ngang')document.querySelectorAll('.ngang video').forEach(v=>v.pause())}
document.querySelectorAll('.che button').forEach(b=>b.addEventListener('click',()=>doiChe(b.dataset.che)));
// mỗi lúc chỉ một video ngang phát tiếng
document.addEventListener('play',e=>{if(e.target.closest&&e.target.closest('.ngang'))document.querySelectorAll('.ngang video').forEach(v=>{if(v!==e.target)v.pause()})},true);
const bao=document.getElementById('bao');
function chon(so){const t=String(so);const hien=s=>{bao.textContent=s;bao.classList.add('hien');setTimeout(()=>bao.classList.remove('hien'),2600)};
 const xong=()=>hien('Đã chép số '+t+'. Dán vào khung chat rồi gửi.');
 if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(xong,()=>hien('Gõ số '+t+' vào khung chat'))}
 else{const o=document.createElement('textarea');o.value=t;document.body.appendChild(o);o.select();try{document.execCommand('copy')}catch(e){}o.remove();xong()}}
"""


def the_html(m):
    e = html.escape
    chinh, phu, toi, sang = m["mau"]
    chu_so = "#111" if do_sang(chinh) > 150 else "#fff"
    nen_dau = m["nen_sang"] or toi
    nen_cuoi = tron(nen_dau, chinh, 0.35)
    chu_dau = "#111" if do_sang(nen_dau) > 150 else "#fff"
    if m["js"]:
        san = ('<div class="san"><video class="nen" muted loop playsinline preload="none"></video><div class="lop"></div><div class="dang"></div>'
               '<div class="cho">Đang tải graphic…</div><button class="to" type="button">⤢ Xem lớn</button></div>')
    elif m["video"]:
        san = ('<div class="san" style="cursor:default"><video class="demo" controls playsinline preload="none" src="%s"></video></div>' % e(m["video"]))
    else:
        san = '<div class="san" style="cursor:default"><div class="cho">Mẫu này chưa có graphic xem thử</div></div>'
    if m.get("ngang"):
        san = ('<div class="ngang"%s><video controls playsinline preload="none"%s src="%s"></video></div>'
               % ((' style="background-image:url(%s)"' % e(m["bia"])) if m.get("bia") else "",
                  (' poster="%s"' % e(m["bia"])) if m.get("bia") else "", e(m["ngang"]))) + "\n " + san
    am = ('<small>%s</small>' % e(m["am"])) if m["am"] else ""
    hop = ('<p class="hop"><b>Hợp với:</b> %s</p>' % e(m["hop"])) if m["hop"] else ""
    return """<article class="the%s" id="mau-%d">
 <div class="dau" style="background:linear-gradient(120deg,%s 0%%,%s 100%%);color:%s">
  <div class="so" style="background:%s;color:%s">%d</div>
  <div><div class="ten">%s</div><div class="ma">%s</div></div>
 </div>
 %s
 <div class="than">
  <div class="mau"><i style="background:%s"></i><i style="background:%s"></i><i style="background:%s"></i><i style="background:%s"></i>%s</div>
  %s
  <div class="chips" style="--c:%s;--cc:%s"></div>
  <div class="nut"><button type="button" onclick="chon(%d)" style="background:%s;color:%s">Chọn mẫu %d</button></div>
 </div>
</article>""" % (" co-ngang" if m.get("ngang") else "", m["so"], nen_dau, nen_cuoi, chu_dau, chinh, chu_so, m["so"], e(m["ten"]), e(m["ma"]),
                  san, chinh, phu, toi, sang, am, hop, chinh, chu_so, m["so"], chinh, chu_so, m["so"])


def trang(ds, khoi):
    so_ds = ", ".join(str(m["so"]) for m in ds)
    du = [{k: m[k] for k in ("so", "ten", "bo", "js", "hop", "mau")} for m in ds]
    js = JS.replace("__NHAN__", json.dumps(NHAN, ensure_ascii=False)).replace("__DS__", json.dumps(du, ensure_ascii=False))
    js = js.replace("</", "<\\/")
    co_ngang = any(m.get("ngang") for m in ds)
    che = ('<div class="che"><button type="button" data-che="ngang" class="on">🎬 Xem video mẫu (khung ngang, có âm thanh)'
           '<small>Clip thật 30 giây: graphic, hiệu ứng, âm thanh của mẫu</small></button>'
           '<button type="button" data-che="doc">⚡ Xem nhanh graphic (khung dọc)<small>26 kiểu graphic của mẫu chạy ngay, không tiếng</small></button></div>'
           ) if co_ngang else ""
    trang_ = """<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Chọn mẫu edit video · Học Viện TISA</title>
<style>%s</style>
</head>
<body class="__LOP__">
<header>
 <h1>Chọn <b>mẫu edit</b> cho video của bạn</h1>
 <p class="dan">Mỗi mẫu là <b>một bộ graphic riêng</b> (chữ, khung, con số, biểu đồ, hiệu ứng, âm thanh). Bấm ▶ để xem <b>clip mẫu khung ngang có âm thanh</b>, hoặc chuyển sang <b>xem nhanh graphic khung dọc</b>. Ưng mẫu nào thì <b>gõ số của mẫu đó vào khung chat</b>.</p>
 __CHE__
 <div class="buoc"><span><b>1</b>Xem mẫu</span><span><b>2</b>Gõ số mẫu</span><span><b>3</b>Trả lời vài câu</span><span><b>4</b>Gửi video</span><span><b>5</b>Duyệt đề xuất</span></div>
</header>
<main>
%s
</main>
<footer>%d mẫu: %s · Chưa chọn được thì gõ "gợi ý" hoặc "AI chọn" · Học Viện TISA</footer>
<div id="phong"></div>
<div id="bao"></div>
%s
<script>%s</script>
</body>
</html>
""" % (CSS, "\n".join(the_html(m) for m in ds), len(ds), html.escape(so_ds), khoi or "", js)
    return trang_.replace("__CHE__", che).replace("__LOP__", "che-ngang" if co_ngang else "che-doc")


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
    ap = argparse.ArgumentParser(description="Sinh trang xem mẫu trang-mau.html (lưới thẻ các mẫu tisa-edit-*).",
                                 formatter_class=DinhDang, add_help=False,
                                 epilog="Ví dụ: python trang_demo.py --mo")
    ap._optionals.title = "Tham số"
    ap.add_argument("-h", "--help", action="help", help="hiện hướng dẫn này rồi thoát")
    ap.add_argument("--goc", default=GOC_MAC_DINH, help="thư mục chứa các skill tisa-edit-* (mặc định: thư mục cha của tisa-bat-dau)")
    ap.add_argument("--ra", default=os.path.join(SKILL, "trang-mau.html"), help="nơi ghi file HTML (mặc định: tisa-bat-dau/trang-mau.html)")
    ap.add_argument("--html", default="", help="thư mục đóng gói graphic (cong-cu/trang-mau-html/mau-html); bỏ trống thì dùng lại phần nhúng của trang cũ")
    ap.add_argument("--mo", action="store_true", help="sinh xong mở luôn bằng trình duyệt")
    a = ap.parse_args()

    goc = os.path.abspath(os.path.expanduser(a.goc))
    ra = os.path.abspath(os.path.expanduser(a.ra))
    if not os.path.isdir(goc):
        raise SystemExit("Không thấy thư mục: %s" % goc)
    os.makedirs(os.path.dirname(ra), exist_ok=True)
    tn = tai_nguyen_tu_thu_muc(os.path.abspath(os.path.expanduser(a.html))) if a.html else None
    if tn is None:
        tn = tai_nguyen_tu_trang_cu(ra) or tai_nguyen_tu_trang_cu(os.path.join(SKILL, "trang-mau.html"))
    if tn is None:
        print("! Không có phần graphic nhúng (thiếu --html và trang-mau.html cũ): trang chỉ hiện video demo nếu có.")
    khoi, co_bo = tn or ("", set())
    ds = quet(goc, os.path.dirname(ra), co_bo)
    if not ds:
        raise SystemExit("Không thấy mẫu nào (thư mục tisa-edit-*) trong %s. Dùng --goc trỏ đúng thư mục skills." % goc)
    with open(ra, "w", encoding="utf-8") as f:
        f.write(trang(ds, khoi))

    print("XONG: %s (%d KB, một tệp, mở là chạy)" % (ra, os.path.getsize(ra) // 1024))
    print("Có %d mẫu: %s" % (len(ds), ", ".join(str(m["so"]) for m in ds)))
    thieu = [m["so"] for m in ds if not m["js"]]
    if thieu:
        print("Mẫu chưa có graphic chạy HTML (dùng video demo nếu có): " + ", ".join(map(str, thieu)))
    else:
        print("Mẫu nào cũng có graphic chạy HTML.")
    print("Danh sách cho tin nhắn: " + " · ".join("%d %s" % (m["so"], m["ten"]) for m in ds))
    if a.mo:
        mo_trinh_duyet(ra)


if __name__ == "__main__":
    main()
