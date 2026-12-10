#!/usr/bin/env python3
"""Soát chồng lớp trước khi dựng: graphic che nhau, graphic chạm mặt, graphic đè phụ đề.

    python kiem_chong.py --du-an DU_AN [--ke-hoach ke-hoach.json] [--json]

Cần đã chạy dung.py ít nhất bước 1 (có DU_AN/tam/nen.mov). Không dựng gì, chỉ đo theo đúng chỗ đặt của lõi
(đã qua bước giải chồng). In mỗi chỗ chồng: giây, hai graphic, phần trăm bị che. Thoát mã 1 nếu còn chồng.
"""
import argparse, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dung as D  # noqa: E402


def giao(a, b):
    w = min(a[2], b[2]) - max(a[0], b[0]); h = min(a[3], b[3]) - max(a[1], b[1])
    return max(0, w) * max(0, h)


def dt(r): return max(1, (r[2] - r[0]) * (r[3] - r[1]))


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--du-an", required=True); ap.add_argument("--ke-hoach")
    ap.add_argument("--json", action="store_true"); x = ap.parse_args()
    du_an = os.path.abspath(x.du_an)
    k = D.KeHoach(du_an, x.ke_hoach or os.path.join(du_an, "ke-hoach.json"))
    td = D.TrinhDung(k, os.path.join(du_an, "tam"))
    lop = [g for g in td.gr if not g["sau"] and not td.mg.full(g)]
    loi, da = [], set()
    t = 0.0
    while t < k.tong:
        bc = td.bo_cuc(t)
        hien = [g for g in lop if g["tu_out"] <= t <= min(g["den_out"], k.tong) - 0.12]
        r = {}
        for g in hien:
            td.cho(g, bc); r[g["id"]] = td.hcn.get(g["id"])
        for i, a in enumerate(hien):
            for b in hien[i + 1:]:
                ra, rb = r[a["id"]], r[b["id"]]
                if not ra or not rb: continue
                p = giao(ra, rb) / min(dt(ra), dt(rb))
                khoa = (a["id"], b["id"])
                if p > 0.03 and khoa not in da:
                    da.add(khoa); loi.append({"giay": round(t, 2), "a": f"#{a['id']} {a['mau']}", "b": f"#{b['id']} {b['mau']}", "che": round(p * 100)})
        pd = [(st, en, gg) for st, en, gg in td.phu_de if st <= t < en]
        if pd:
            yy = td.pd.get("y") or (1455 if k.doc else 950); co = td.pd.get("co", 72) * (1 if k.doc else 0.9)
            band = (k.W * 0.1, yy - co * 0.75, k.W * 0.9, yy + co * 0.65)
            for g in hien:
                rg = r.get(g["id"]); khoa = (g["id"], "pd")
                if rg and khoa not in da and giao(rg, band) / dt(band) > 0.02:
                    da.add(khoa); loi.append({"giay": round(t, 2), "a": f"#{g['id']} {g['mau']}", "b": "phụ đề", "che": round(giao(rg, band) / dt(band) * 100)})
        t += 0.1
    if x.json: print(json.dumps(loi, ensure_ascii=False))
    else:
        print(f"{len(lop)} lớp phủ, {len(loi)} chỗ chồng")
        for l in loi: print(f"  {l['giay']:6.2f}s  {l['a']}  ×  {l['b']}  che {l['che']}%")
    sys.exit(1 if loi else 0)


if __name__ == "__main__":
    main()
