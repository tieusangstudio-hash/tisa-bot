#!/usr/bin/env python3
"""Thêm chặng 10 (4 tuần số liệu minh họa, AI nhận xét tuần) và nhật ký 2 buổi coach + tóm tắt trước buổi coach (AI thật)
vào bản HOÀN CHỈNH của 3 học viên mẫu. Chạy sau tao_c69_mau.py:  python tools/coach/mau/tao_c10_mau.py http://127.0.0.1:7777"""
import json
import os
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
HE_SO = [(0.72, 0.8, "Tuần đầu, mới bắt đầu đăng video đều, quảng cáo còn đang thử."), (0.86, 0.9, "Thêm 2 video hút view, chốt đơn chậm buổi tối."),
         (0.97, 1.0, "Cộng sự CSKH trực tin nhắn, tỷ lệ chốt lên."), (1.08, 1.05, "Leadpage chạy, khách cũ quay lại nhờ Zalo nhắc.")]


def ke_hoach(f):
    js = """const fs=require('fs'),vm=require('vm'),path=require('path');const S=process.argv[1];const c={window:{}};vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(S,'coach-du-lieu.js'),'utf8'),c);vm.runInContext(fs.readFileSync(path.join(S,'tai-chinh.js'),'utf8'),c);
const T=c.window.CoachTC,DL=c.window.COACH_DL,f=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const j=(k,d)=>{try{return JSON.parse(f[k]||'null')||d}catch(e){return d}};
const bd=j('tc.bd',DL.CP_BIEN_DOI);const o=T.tinh({che_do:f['tc.che_do']||'mot',don_vi:f['tc.don_vi']||'sản phẩm',sp:j('tc.sp',[]),ln:f['tc.ln'],gia:f['tc.gia'],von:f['tc.von'],sp_don:f['tc.sp_don']||'1',chot:f['tc.chot']||'20',ngay:f['tc.ngay']||'30',dt_hien_tai:f['tc.dt_ht'],bd:bd,cd:j('tc.cd',DL.CP_CO_DINH)});
let qc=0;bd.forEach(r=>{if(r.qc)qc=T.docTien(r.gt)||0});const d=T.macDinhPheu(f['cd.a2']);
const r=T.pheu(o,{pt0:f['c5.pt0']||d.pt0,view_don:f['c5.view_don']||d.view_don,view_video:f['c5.view_video']||d.view_video,so_kenh:f['c5.so_kenh']||d.so_kenh,cpa:f['c5.cpa']||d.cpa,qc_sp:qc});
process.stdout.write(JSON.stringify(T.keHoachTuan(o,r)));"""
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as t:
        json.dump(f, t, ensure_ascii=False)
    return json.loads(subprocess.check_output([NODE, "-e", js, os.path.join(HERE, "..", "src"), t.name]))


def hoi(c, kieu, hs, du):
    for _ in range(3):
        r = c.post(URL + "/tisa-coach/api/hoi", json={"kieu": kieu, "ho_so": hs, "chang": 10, "du_lieu": du}).json()
        print("  ", kieu, "ok" if r.get("ok") else r.get("error"), flush=True)
        if r.get("ok"):
            return r["ket_qua"]
    raise SystemExit("AI không làm được " + kieu)


def mot(m):
    c = httpx.Client(timeout=900)
    hm, hd = m["day_du"]["hs_main"], m["day_du"]["hs_duyet"]
    f, x = hm["f"], hm.setdefault("x", {})
    kh = ke_hoach(f)
    tuan, dong = [], []
    for i, (h, hk, ghi) in enumerate(HE_SO):
        gio = (4 - i) * 168
        t = {"tu": "@-%dh" % gio, "luc": "@-%dh" % (gio - 160), "khach": str(round(kh["khach"] * hk)), "don": str(round(kh["don"] * h)),
             "dt": str(round(kh["dt"] * h / 1000) * 1000), "qc": str(round((kh.get("qc") or 0) * (1.1 - i * 0.05) / 1000) * 1000),
             "video": str(round((kh.get("video") or 0) * (0.7 + i * 0.12))), "ghi": ghi, "kh": kh, "pt_dt": round(h, 3)}
        tuan.append(t)
        dong.append("Tuần %d: khách hỏi %s, đơn %s, doanh thu %s, quảng cáo %s, video %s (đạt %d%% doanh thu kế hoạch). Ghi chú: %s" % (
            i + 1, t["khach"], t["don"], t["dt"], t["qc"], t["video"], round(h * 100), ghi))
    du = "\n".join(dong) + "\nKẾ HOẠCH 1 TUẦN: khách hỏi %d, đơn %d, doanh thu %d" % (kh["khach"], kh["don"], kh["dt"])
    hs = ho_so(f, m["ten"], hm["bc"])["ho_so"] + "\n\nBÀI LÀM CHẶNG 10:\n" + f.get("bai.10", "")[:2500]
    tuan[-1]["ai"] = hoi(c, "tuan", hs, du)
    x["c10"] = {"tuan": tuan}
    hd["buoi"] = [
        {"luc": "@-360h", "ghi": "Chốt bộ nhận diện và quy trình nội dung. Học viên tạo cộng sự Content và CSKH trong Đội Quân AI.",
         "viec": ["Đăng đủ số video theo phễu 2 tuần liền", "Cho cộng sự CSKH trực tin nhắn buổi tối", "Nhập số tuần mỗi thứ Hai"]},
        {"luc": "@-30h", "ghi": "Xem số 4 tuần: doanh thu từ 72% lên 108% kế hoạch. Giữ nhịp video, bắt đầu nhắc khách cũ qua Zalo.",
         "viec": tuan[-1]["ai"].get("viec", [])[:3] or ["Giữ nhịp tuần vừa rồi"]}]
    du2 = "Tính từ buổi coach trước (15 ngày trước). Việc thầy giao: " + "; ".join(hd["buoi"][0]["viec"]) + "\nSố tuần mới:\n" + du + \
          "\nCâu học viên hỏi trợ lý:\n- Video nào nên đăng giờ nào?\n- Khách hỏi giá rồi im thì nhắn gì?\n- Quảng cáo tuần này đắt hơn, có nên tắt không?"
    hd["tt"] = {"luc": "@-2h", "kq": hoi(c, "tom_tat_coach", hs, du2)}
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
