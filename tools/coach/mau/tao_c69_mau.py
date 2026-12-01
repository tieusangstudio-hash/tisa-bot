#!/usr/bin/env python3
"""Thêm phần chặng 6 đến 9 có cấu trúc (bộ nhận diện, cộng sự, kế hoạch leadpage + trang HTML, CRM, kế hoạch quảng cáo)
vào bản HOÀN CHỈNH của 3 học viên mẫu, do AI thật làm. Chạy sau tao_c45_mau.py:
    python tools/coach/mau/tao_c69_mau.py http://127.0.0.1:7777"""
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import httpx

from tao_hoc_vien_mau import ho_so

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "..", "src", "hoc-vien-mau.json")
URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:7777").rstrip("/")
NODE = os.environ.get("NODE") or os.path.expanduser("~/.tisa/node/bin/node")


def pheu(f):
    js = """const fs=require('fs'),vm=require('vm'),path=require('path');const S=process.argv[1];const c={window:{}};vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(S,'coach-du-lieu.js'),'utf8'),c);vm.runInContext(fs.readFileSync(path.join(S,'tai-chinh.js'),'utf8'),c);
const T=c.window.CoachTC,DL=c.window.COACH_DL,f=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const j=(k,d)=>{try{return JSON.parse(f[k]||'null')||d}catch(e){return d}};
const bd=j('tc.bd',DL.CP_BIEN_DOI);const o=T.tinh({che_do:f['tc.che_do']||'mot',don_vi:f['tc.don_vi']||'sản phẩm',sp:j('tc.sp',[]),ln:f['tc.ln'],gia:f['tc.gia'],von:f['tc.von'],sp_don:f['tc.sp_don']||'1',chot:f['tc.chot']||'20',ngay:f['tc.ngay']||'30',dt_hien_tai:f['tc.dt_ht'],bd:bd,cd:j('tc.cd',DL.CP_CO_DINH)});
let qc=0;bd.forEach(r=>{if(r.qc)qc=T.docTien(r.gt)||0});const d=T.macDinhPheu(f['cd.a2']);
const r=T.pheu(o,{pt0:f['c5.pt0']||d.pt0,view_don:f['c5.view_don']||d.view_don,view_video:f['c5.view_video']||d.view_video,so_kenh:f['c5.so_kenh']||d.so_kenh,cpa:f['c5.cpa']||d.cpa,qc_sp:qc});
process.stdout.write(T.tomTatPheu(r));"""
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as t:
        json.dump(f, t, ensure_ascii=False)
    return subprocess.check_output([NODE, "-e", js, os.path.join(HERE, "..", "src"), t.name]).decode("utf-8")


def hoi(c, kieu, hs, chang):
    for _ in range(3):
        r = c.post(URL + "/tisa-coach/api/hoi", json={"kieu": kieu, "ho_so": hs, "chang": chang}).json()
        print("  ", kieu, "ok" if r.get("ok") else r.get("error"), flush=True)
        if r.get("ok"):
            return r.get("ket_qua") if kieu != "leadpage_html" else r.get("html")
    raise SystemExit("AI không làm được " + kieu)


def mot(m):
    c = httpx.Client(timeout=900)
    hm = m["day_du"]["hs_main"]
    f, x = hm["f"], hm.setdefault("x", {})
    goc = ho_so(f, m["ten"], hm["bc"])["ho_so"] + "\n\nPHỄU CHẶNG 5 (tính bằng công thức):\n" + pheu(f)
    them = lambda *ks: "".join("\n\n%s: %s" % (k.upper(), json.dumps(x[k], ensure_ascii=False)[:5000]) for k in ks if x.get(k))  # noqa: E731
    x["c6"] = hoi(c, "thuong_hieu", goc + them("c4", "c5_kenh", "c5_dt"), 6)
    x["c7"] = hoi(c, "leadpage", goc + them("c4", "c5_kenh", "c6"), 7)
    x["c7_html"] = re.sub(r"<script[\s\S]*?</script>", "", hoi(c, "leadpage_html", goc + them("c6", "c7"), 7), flags=re.I)
    x["c8"] = hoi(c, "crm", goc + them("c4", "c6", "c7"), 8)
    x["c9"] = hoi(c, "quang_cao", goc + them("c4", "c5_kenh", "c6", "c7"), 9)
    return m


def main():
    ds = json.load(open(FILE, encoding="utf-8"))
    with ThreadPoolExecutor(3) as ex:
        ds = list(ex.map(mot, ds))
    with open(FILE, "w", encoding="utf-8") as fh:
        json.dump(ds, fh, ensure_ascii=False, indent=1)
    print("Đã ghi", os.path.normpath(FILE))


if __name__ == "__main__":
    main()
