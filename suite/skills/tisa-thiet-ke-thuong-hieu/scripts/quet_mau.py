#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Quét mẫu thiết kế trên mạng (Dribbble, Behance, Canva, Pinterest, Freepik, Unsplash), tải ảnh thu nhỏ về,
ghép 1 bảng đánh số + tệp link nguồn để khách chọn "thích mẫu số 3, 7".

  python scripts/quet_mau.py <dự án> --chu-de "real estate logo"
  python scripts/quet_mau.py <dự án> --chu-de "spa facebook cover" --nguon canva,pinterest --so 8
  python scripts/quet_mau.py --ra /tmp/tk --chu-de "coffee brand identity"

--chu-de: viết tiếng Anh cho ra nhiều mẫu (thêm loại ấn phẩm: logo, brand identity, business card, facebook cover,
          instagram post, poster, packaging, youtube thumbnail). Pinterest nhận cả tiếng Việt.
--nguon:  dribbble, behance, canva, pinterest, freepik, unsplash (mặc định 4 nguồn đầu)
--so:     số mẫu lấy mỗi nguồn (mặc định 6)

Ra: 02-phong-cach/tham-khao/<chủ đề>/  gồm NN-nguon.jpg, bang-tham-khao.png, nguon.md (số, tên mẫu, link gốc).
Mẫu chỉ để THAM KHẢO hướng (bố cục, màu, kiểu chữ). Không sao chép logo, ảnh, chữ của người khác vào sản phẩm.
"""
from __future__ import annotations

import argparse
import html
import io
import re
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

from _chung import font_google_url, in_ra, slug, tim_chrome, xuat_html

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
q_gach = lambda q: re.sub(r"\s+", "-", q.strip().lower())
q_ma = lambda q: urllib.parse.quote(q.strip())

NGUON = {
    "dribbble": dict(url=lambda q: f"https://dribbble.com/search/{q_gach(q)}", anh=r"cdn\.dribbble\.com/userupload",
                     link=r'href="(/shots/\d+[^"#?]*)"', goc="https://dribbble.com"),
    "behance": dict(url=lambda q: f"https://www.behance.net/search/projects/{q_ma(q)}", anh=r"mir-s3-cdn-cf\.behance\.net/projects",
                    link=r'href="(/gallery/\d+/[^"?#]*)', goc="https://www.behance.net", sau=True),
    "canva": dict(url=lambda q: f"https://www.canva.com/templates/search/{q_gach(q)}/", anh=r"template\.canva\.com",
                  link=r'href="(/templates/[A-Za-z0-9_-]+/?)"', goc="https://www.canva.com"),
    "pinterest": dict(url=lambda q: f"https://www.pinterest.com/search/pins/?q={q_ma(q)}", anh=r"i\.pinimg\.com/(?:236x|474x|736x)",
                      link=r'href="(/pin/\d+/?)"', goc="https://www.pinterest.com"),
    "freepik": dict(url=lambda q: f"https://www.freepik.com/search?format=search&query={q_ma(q)}", anh=r"img\.(?:magnific|freepik)\.com",
                    link=r'href="(https://www\.freepik\.com/(?:free|premium)-[^"]+)"', goc=""),
    "unsplash": dict(url=lambda q: f"https://unsplash.com/s/photos/{q_gach(q)}", anh=r"images\.unsplash\.com/photo-",
                     link=r'href="(/photos/[^"?#]+)"', goc="https://unsplash.com"),
}


def tai_trang(url: str) -> str:
    chrome = tim_chrome()[0]
    try:
        r = subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-first-run", "--hide-scrollbars", f"--user-agent={UA}",
                            "--window-size=1440,2400", "--virtual-time-budget=15000", "--dump-dom", url],
                           capture_output=True, timeout=90)
        return r.stdout.decode("utf-8", "ignore")
    except subprocess.TimeoutExpired:
        return ""


def _thuoc_tinh(the: str, ten: str) -> str:
    m = re.search(rf'\s{ten}="([^"]*)"', the)
    return html.unescape(m.group(1)) if m else ""


def _chon_anh(the: str) -> str:
    for k in ("data-srcset", "srcset"):
        ss = _thuoc_tinh(the, k)
        if ss:
            ds = []
            for phan in ss.split(","):
                p = phan.strip().split()
                if not p:
                    continue
                w = int(re.sub(r"\D", "", p[1]) or 0) if len(p) > 1 and p[1].endswith("w") else (int(float(p[1][:-1]) * 300) if len(p) > 1 and p[1].endswith("x") else 0)
                ds.append((w, p[0]))
            if ds:
                vua = [x for x in ds if x[0] <= 900]
                return (max(vua) if vua else min(ds))[1]
    for k in ("src", "data-src"):
        s = _thuoc_tinh(the, k)
        if s.startswith("http"):
            return s
    return ""


def tach(trang: str, cfg: dict, so: int, url_tim: str) -> list[dict]:
    links = [(m.start(), m.group(1)) for m in re.finditer(cfg["link"], trang)]
    ra, da = [], set()
    for m in re.finditer(r"<img\b[^>]*>", trang):
        the = m.group(0)
        a = _chon_anh(the)
        if not a or not re.search(cfg["anh"], a):
            continue
        khoa = a.split("?")[0]
        if khoa in da:
            continue
        da.add(khoa)
        truoc = [l for p, l in links if p < m.start() and m.start() - p < 6000]
        sau = [l for p, l in links if p > m.start() and p - m.start() < 3000]
        if cfg.get("sau"):
            l = sau[0] if sau else (truoc[-1] if truoc else "")
        else:
            l = truoc[-1] if truoc else (sau[0] if sau else "")
        link = (cfg["goc"] + l if l.startswith("/") else l) or url_tim
        ten = _thuoc_tinh(the, "alt").strip()
        ra.append({"anh": a, "link": html.unescape(link), "ten": "" if ten.lower() in ("", "ghim", "pin") else ten})
        if len(ra) >= so:
            break
    return ra


def tai_anh(url: str, ra: Path) -> bool:
    try:
        from PIL import Image
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Referer": url.split("/")[0] + "//" + url.split("/")[2] + "/"})
        with urllib.request.urlopen(req, timeout=25) as r:  # noqa: S310
            if not r.headers.get("Content-Type", "").startswith("image"):
                return False
            du_lieu = r.read(8_000_000)
        im = Image.open(io.BytesIO(du_lieu)).convert("RGB")
        im.thumbnail((900, 900))
        im.save(ra, "JPEG", quality=88)
        return True
    except Exception:  # noqa: BLE001
        return False


def ghep_bang(muc: list[dict], ra: Path, tieu_de: str):
    cot = 4
    W = 1920
    o_w = (W - 80 - (cot - 1) * 24) // cot
    o_h = int(o_w * .78)
    hang = -(-len(muc) // cot)
    H = 140 + hang * (o_h + 64 + 24) + 30
    o = "".join(f'<div class="o"><div class="k"><img src="{Path(x["tep"]).resolve().as_uri()}"><div class="so">{i}</div></div>'
                f'<div class="t"><b>{html.escape(x["nguon"].capitalize())}</b> · {html.escape(x["ten"][:48])}</div></div>'
                for i, x in enumerate(muc, 1))
    trang = f'''<!doctype html><html lang="vi"><head><meta charset="utf-8"><style>@import url("{font_google_url(["Be Vietnam Pro"])}");
*{{margin:0;box-sizing:border-box}}body{{width:{W}px;height:{H}px;background:#F1EFEA;font-family:"Be Vietnam Pro";padding:36px 40px}}
h1{{font-size:40px;margin-bottom:26px;color:#1b1b1b}}h1 span{{font-weight:400;color:#777;font-size:26px;margin-left:14px}}
.luoi{{display:grid;grid-template-columns:repeat({cot},minmax(0,1fr));gap:24px}}
.k{{height:{o_h}px;border-radius:16px;overflow:hidden;position:relative;background:#ddd}}.k img{{width:100%;height:100%;object-fit:cover}}
.so{{position:absolute;left:14px;top:12px;width:52px;height:52px;border-radius:50%;background:#1b1b1b;color:#fff;font-size:26px;font-weight:700;display:flex;align-items:center;justify-content:center;border:3px solid #fff}}
.t{{height:56px;padding-top:10px;font-size:19px;color:#444;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}}</style></head>
<body><h1>{html.escape(tieu_de)}<span>mẫu tham khảo, không sao chép</span></h1><div class="luoi">{o}</div></body></html>'''
    h = ra.with_suffix(".tmp.html")
    h.write_text(trang, encoding="utf-8")
    xuat_html(h, ra, W, H)
    h.unlink()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("du_an", nargs="?")
    ap.add_argument("--chu-de", required=True)
    ap.add_argument("--nguon", default="dribbble,behance,canva,pinterest")
    ap.add_argument("--so", type=int, default=6)
    ap.add_argument("--ra", default="")
    a = ap.parse_args()
    if a.ra:
        d = Path(a.ra)
    elif a.du_an:
        d = Path(a.du_an) / "02-phong-cach" / "tham-khao" / slug(a.chu_de)
    else:
        ap.error("cần thư mục dự án hoặc --ra")
    d.mkdir(parents=True, exist_ok=True)
    muc = []
    for ten in [x.strip() for x in a.nguon.split(",") if x.strip()]:
        if ten not in NGUON:
            in_ra(f"Bỏ qua nguồn lạ: {ten}. Có: {', '.join(NGUON)}")
            continue
        cfg = NGUON[ten]
        url = cfg["url"](a.chu_de)
        in_ra(f"Đang quét {ten}...")
        ds = tach(tai_trang(url), cfg, a.so, url)
        dat = 0
        for x in ds:
            tep = d / f"{len(muc) + 1:02d}-{ten}.jpg"
            if tai_anh(x["anh"], tep):
                x.update(tep=str(tep), nguon=ten)
                muc.append(x)
                dat += 1
        in_ra(f"  {ten}: {dat} mẫu" + ("" if dat else " (trang chặn máy quét hoặc không có kết quả: mở link trong trình duyệt)"))
        if not dat:
            (d / f"_mo-tay-{ten}.txt").write_text(url, encoding="utf-8")
    if not muc:
        raise SystemExit("Không lấy được mẫu nào. Thử chủ đề tiếng Anh khác, hoặc dùng trình duyệt (dq-trinh-duyet) mở các link tìm kiếm.")
    ghep_bang(muc, d / "bang-tham-khao.png", f"Mẫu tham khảo: {a.chu_de}")
    dong = [f"# Mẫu tham khảo: {a.chu_de}", "", "Chỉ để tham khảo hướng thiết kế. Không sao chép logo, ảnh, chữ của người khác.", "",
            "| Số | Nguồn | Tên mẫu | Link |", "|---|---|---|---|"]
    dong += [f"| {i} | {x['nguon']} | {x['ten'].replace('|', '/')[:80]} | {x['link']} |" for i, x in enumerate(muc, 1)]
    dong += ["", "Tìm thêm: " + " · ".join(NGUON[n]["url"](a.chu_de) for n in NGUON)]
    (d / "nguon.md").write_text("\n".join(dong) + "\n", encoding="utf-8")
    in_ra(f"✓ {len(muc)} mẫu: {d / 'bang-tham-khao.png'}\n✓ link gốc: {d / 'nguon.md'}")


if __name__ == "__main__":
    main()
