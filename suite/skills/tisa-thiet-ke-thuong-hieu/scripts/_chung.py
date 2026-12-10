# -*- coding: utf-8 -*-
"""Phần dùng chung cho các script của skill tisa-thiet-ke-thuong-hieu.

- Tìm trình duyệt (Playwright, rồi Chrome/Edge/Chromium có sẵn) để xuất HTML ra PNG hoặc PDF đúng kích thước.
- Đường dẫn dữ liệu của skill, đọc CSV.
- Không cần cài thêm thư viện ngoài Pillow (chỉ vài script ảnh cần Pillow).

Cách tìm trình duyệt lấy theo scripts/xuat_anh.py của skill /ts-infographic (TISA).
"""
from __future__ import annotations

import csv
import glob
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

GOC_SKILL = Path(__file__).resolve().parent.parent
DATA = GOC_SKILL / "data"
MAU = GOC_SKILL / "mau"


def in_ra(*a):
    print(*a, flush=True)


def doc_csv(ten: str) -> list[dict]:
    p = DATA / ten
    with open(p, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def bo_dau(s: str) -> str:
    """Bỏ dấu tiếng Việt, chữ thường (để so khớp từ khóa)."""
    import unicodedata
    s = unicodedata.normalize("NFD", s or "")
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return s.replace("đ", "d").replace("Đ", "D").lower()


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", bo_dau(s)).strip("-") or "thuong-hieu"


def font_google_url(ho_font: list[str], dam=(400, 500, 600, 700, 800)) -> str:
    """URL CSS Google Fonts có subset tiếng Việt cho danh sách font."""
    phan = []
    for f in dict.fromkeys(x for x in ho_font if x):
        phan.append("family=" + f.replace(" ", "+") + ":wght@" + ";".join(str(d) for d in dam))
    return "https://fonts.googleapis.com/css2?" + "&".join(phan) + "&subset=vietnamese&display=swap"


# ------------------------------------------------------------------ tìm trình duyệt
def _thu_muc_playwright():
    ds = []
    if os.environ.get("PLAYWRIGHT_BROWSERS_PATH"):
        ds.append(os.environ["PLAYWRIGHT_BROWSERS_PATH"])
    if sys.platform == "darwin":
        ds.append(os.path.expanduser("~/Library/Caches/ms-playwright"))
    elif os.name == "nt":
        if os.environ.get("LOCALAPPDATA"):
            ds.append(os.path.join(os.environ["LOCALAPPDATA"], "ms-playwright"))
    else:
        ds += [os.path.expanduser("~/.cache/ms-playwright"), "/opt/pw-browsers", "/ms-playwright"]
    return ds


def tim_chrome(chi_dinh=None) -> list[str]:
    if chi_dinh:
        p = chi_dinh if Path(chi_dinh).exists() else shutil.which(chi_dinh)
        return [p] if p else []
    uv = []
    if os.environ.get("CHROME_PATH"):
        uv.append(os.environ["CHROME_PATH"])
    if sys.platform == "darwin":
        for app in ("Google Chrome", "Microsoft Edge", "Chromium", "Brave Browser", "Google Chrome Canary"):
            uv.append(f"/Applications/{app}.app/Contents/MacOS/{app}")
            uv.append(os.path.expanduser(f"~/Applications/{app}.app/Contents/MacOS/{app}"))
    elif os.name == "nt":
        for g in filter(None, (os.environ.get(k) for k in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"))):
            uv += [os.path.join(g, "Google", "Chrome", "Application", "chrome.exe"),
                   os.path.join(g, "Microsoft", "Edge", "Application", "msedge.exe"),
                   os.path.join(g, "Chromium", "Application", "chrome.exe"),
                   os.path.join(g, "BraveSoftware", "Brave-Browser", "Application", "brave.exe")]
        uv += [shutil.which("chrome"), shutil.which("msedge")]
    else:
        for ten in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser",
                    "microsoft-edge", "microsoft-edge-stable", "brave-browser"):
            uv.append(shutil.which(ten))
        uv += ["/snap/bin/chromium", "/usr/bin/google-chrome", "/usr/bin/chromium"]
    for d in _thu_muc_playwright():
        for mau in ("chromium_headless_shell-*/*/chrome-headless-shell*", "chromium_headless_shell-*/*/headless_shell*",
                    "chromium-*/chrome-mac*/Chromium.app/Contents/MacOS/Chromium", "chromium-*/chrome-linux*/chrome",
                    "chromium-*/chrome-win*/chrome.exe"):
            for p in sorted(glob.glob(os.path.join(d, mau)), reverse=True):
                if not p.endswith((".real", ".pak", ".dat")):
                    uv.append(p)
    kq, da = [], set()
    for p in uv:
        if p and Path(p).is_file() and os.path.realpath(p) not in da:
            da.add(os.path.realpath(p))
            kq.append(p)
    return kq


def _co_playwright() -> bool:
    try:
        import playwright  # noqa: F401
        return True
    except ImportError:
        return False


# ------------------------------------------------------------------ xuất ảnh / PDF
def _chup_playwright(url, out, rong, cao, scale, trong_suot, pdf, chrome_he_thong):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        tr, loi = None, None
        for tuy in [dict(), dict(channel="chrome"), dict(channel="msedge")] + [dict(executable_path=c) for c in chrome_he_thong]:
            try:
                tr = p.chromium.launch(timeout=30000, **tuy)
                break
            except Exception as e:  # noqa: BLE001
                loi = e
        if tr is None:
            raise RuntimeError(f"Playwright không mở được trình duyệt: {loi}")
        trang = tr.new_page(viewport={"width": rong, "height": cao}, device_scale_factor=scale)
        try:
            trang.goto(url, wait_until="networkidle", timeout=30000)
        except Exception:  # noqa: BLE001
            pass
        try:
            trang.evaluate("() => document.fonts ? document.fonts.ready.then(() => true) : true")
        except Exception:  # noqa: BLE001
            pass
        trang.wait_for_timeout(500)
        if pdf:
            trang.pdf(path=str(out), prefer_css_page_size=True, print_background=True)
        else:
            trang.screenshot(path=str(out), clip={"x": 0, "y": 0, "width": rong, "height": cao},
                             omit_background=trong_suot)
        tr.close()


def _chup_chrome(chrome, url, out, rong, cao, scale, trong_suot, pdf, gioi_han=90):
    la_shell = "headless" in Path(chrome).name.lower()
    with tempfile.TemporaryDirectory(prefix="tisa-th-") as ho_so:
        lenh = [chrome, "--headless" if la_shell else "--headless=new", "--disable-gpu", "--hide-scrollbars",
                "--mute-audio", "--no-first-run", "--no-default-browser-check", f"--user-data-dir={ho_so}",
                f"--window-size={rong},{cao}", f"--force-device-scale-factor={scale}",
                "--virtual-time-budget=10000", "--allow-file-access-from-files", "--disable-extensions",
                "--disable-background-networking", "--disable-component-update", "--disable-sync"]
        if sys.platform.startswith("linux") and hasattr(os, "geteuid") and os.geteuid() == 0:
            lenh.append("--no-sandbox")
        if trong_suot:
            lenh.append("--default-background-color=00000000")
        if pdf:
            lenh += [f"--print-to-pdf={Path(out).resolve()}", "--no-pdf-header-footer", "--print-to-pdf-no-header"]
        else:
            lenh.append(f"--screenshot={Path(out).resolve()}")
        lenh.append(url)
        kq = subprocess.run(lenh, capture_output=True, text=True, timeout=gioi_han, encoding="utf-8", errors="ignore")
        if not Path(out).exists() and lenh[1] == "--headless=new":
            lenh[1] = "--headless"
            kq = subprocess.run(lenh, capture_output=True, text=True, timeout=gioi_han, encoding="utf-8", errors="ignore")
        if not Path(out).exists():
            raise RuntimeError(f"{Path(chrome).name} không xuất được tệp. " + (kq.stderr or "")[-300:])


def xuat_html(html: str | Path, out: str | Path, rong: int, cao: int, scale: int = 1,
              trong_suot: bool = False, pdf: bool = False) -> str:
    """Xuất tệp HTML ra PNG (rong x cao px, nhân scale) hoặc PDF (khổ lấy từ @page trong CSS).
    Trả về tên cách đã dùng. Lỗi thì ném LookupError kèm lý do."""
    hp = Path(html)
    try:
        goc = hp.read_text(encoding="utf-8")
        if TU_DONG in goc:   # ô ảnh tự căn theo mặt: chèn JS tính vị trí
            hp.write_text(gan_can_mat(goc), encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        pass
    url = hp.resolve().as_uri()
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    if out.exists():
        out.unlink()
    ds = tim_chrome()
    loi = []
    if _co_playwright():
        try:
            _chup_playwright(url, out, rong, cao, scale, trong_suot, pdf, ds)
            return "Playwright"
        except Exception as e:  # noqa: BLE001
            loi.append(f"Playwright: {str(e)[:200]}")
    for c in ds:
        try:
            _chup_chrome(c, url, out, rong, cao, scale, trong_suot, pdf)
            return Path(c).name
        except Exception as e:  # noqa: BLE001
            loi.append(str(e)[:200])
    if not ds:
        loi.append("không tìm thấy Chrome/Edge/Chromium. Cài Google Chrome hoặc: pip install playwright && python -m playwright install chromium")
    raise LookupError("; ".join(loi))


def can_pillow():
    try:
        import PIL  # noqa: F401
    except ImportError:
        in_ra("Thiếu thư viện Pillow. Chạy bằng Python của TISA BOT (<thư mục TISA BOT>/.venv/bin/python,"
              " Windows: .venv\\Scripts\\python.exe) hoặc cài: python3 -m pip install pillow")
        sys.exit(2)


# ================================================================== tự căn khung theo khuôn mặt
# Ô ảnh nào để vị trí TU_DONG thì lúc xuất, trình duyệt tự tính background-position / object-position
# theo kích thước thật của ô và vị trí khuôn mặt (dò bằng Vision của macOS, lưu đệm cạnh ảnh).
# Mục tiêu: chừa khoảng trên đầu, mặt ở khoảng 40% chiều cao ô, không cắt trán, cằm.
TU_DONG = "49.99% 49.99%"


def tim_mat(anh: str | Path) -> list | None:
    """[x, y, w, h] (0..1, gốc trên-trái) của khuôn mặt lớn nhất; [] nếu không có mặt; None nếu không dò được."""
    import json as _j
    import shutil
    import subprocess
    p = Path(anh)
    if not p.exists():
        return None
    dem = p.parent / ".tieu-diem.json"
    try:
        bo = _j.loads(dem.read_text(encoding="utf-8")) if dem.exists() else {}
    except Exception:  # noqa: BLE001
        bo = {}
    khoa = f"{p.name}:{int(p.stat().st_mtime)}"
    if khoa in bo:
        return bo[khoa]
    if sys.platform != "darwin" or not shutil.which("swift"):
        return None
    try:
        r = subprocess.run(["swift", str(Path(__file__).with_name("tim_mat.swift")), str(p)],
                           capture_output=True, text=True, timeout=90)
        mat = [[float(v) for v in d.split()] for d in r.stdout.split("\n") if d.strip()]
    except Exception:  # noqa: BLE001
        return None
    kq = max(mat, key=lambda a: a[2] * a[3]) if mat else []
    bo[khoa] = kq
    try:
        dem.write_text(_j.dumps(bo, ensure_ascii=False, indent=1), encoding="utf-8")
    except OSError:
        pass
    return kq


_JS_CAN_MAT = r"""<script>(function(){
var M=__MAT__,TD='49.99% 49.99%';
function tinh(el,u,can){var a=M[u];if(!a)return null;var bw=el.clientWidth,bh=el.clientHeight;if(!bw||!bh)return null;
 var s=Math.max(bw/a.w,bh/a.h),dw=a.w*s,dh=a.h*s,ox=dw-bw,oy=dh-bh,f=a.f,px=50,py;
 if(f&&f.length){var cx=f[0]+f[2]/2,cy=f[1]+f[3]/2,dau=f[1]-f[3]*.6,cam=f[1]+f[3]*1.1;
  var tx=(bw/bh>1.3&&bw>=document.documentElement.clientWidth*.9)?.7:.5;
  var offx=cx*dw-tx*bw;offx=Math.max(0,Math.min(ox,offx));px=ox>0?offx/ox*100:50;
  var offy=cy*dh-.4*bh;offy=Math.min(offy,dau*dh-.07*bh);offy=Math.max(offy,Math.min(cam*dh-.97*bh,dau*dh-.02*bh));
  offy=Math.max(0,Math.min(oy,offy));py=oy>0?offy/oy*100:50;}
 else{py=a.h>a.w*1.05?22:40;}
 return px.toFixed(2)+'% '+py.toFixed(2)+'%';}
function chay(){document.querySelectorAll('*').forEach(function(el){var st=el.style;
 if(st.backgroundPosition&&st.backgroundPosition.replace(/\s+/g,' ').indexOf(TD)>=0){var m=(st.backgroundImage||'').match(/url\(["']?([^"')]+)["']?\)\s*$/);
  if(!m){var all=(st.backgroundImage||'').match(/url\(["']?([^"')]+)["']?\)/g);if(all)m=[0,all[all.length-1].replace(/^url\(["']?|["']?\)$/g,'')];}
  if(m){var v=tinh(el,decodeURI(m[1])),ps=st.backgroundPosition.split(',');ps[ps.length-1]=v||'50% 30%';st.backgroundPosition=ps.join(',');}}
 if(el.tagName==='IMG'&&st.objectPosition&&st.objectPosition.indexOf(TD)>=0){var v2=tinh(el,decodeURI(el.getAttribute('src')));st.objectPosition=v2||'50% 30%';}});}
chay();window.addEventListener('load',chay);})();</script>"""


def gan_can_mat(html: str) -> str:
    """Chèn đoạn JS tự căn khung theo mặt vào HTML có ô ảnh để vị trí TU_DONG."""
    import json as _j
    import re as _re
    from urllib.parse import unquote, urlparse
    if TU_DONG not in html:
        return html
    try:
        from PIL import Image
    except ImportError:
        return html.replace(TU_DONG, "50% 30%")
    M = {}
    for u in set(_re.findall(r"file://[^\"')\s]+", html)):
        p = Path(unquote(urlparse(u).path))
        if not p.exists() or p.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp"):
            continue
        try:
            w, h = Image.open(p).size
        except Exception:  # noqa: BLE001
            continue
        M[unquote(u)] = {"w": w, "h": h, "f": tim_mat(p)}
    js = _JS_CAN_MAT.replace("__MAT__", _j.dumps(M, ensure_ascii=False))
    return html.replace("</body>", js + "</body>") if "</body>" in html else html + js
