"""V4.54: lấy số điện thoại khách trong CRM làm tệp đối tượng (Custom Audience) để chạy quảng cáo bám đuổi (RMKT)
và làm nguồn cho tệp tương tự (Lookalike).

Nguồn: Web CRM của TISA BOT (mỗi "bộ web" có crm/.local/app.sqlite, mở CHỈ ĐỌC), hoặc tệp CSV anh/chị đưa.
Nhóm: mua (đã trả tiền), tiem_nang (để lại thông tin chưa mua), tat_ca. Lọc theo ngày. Luôn bỏ số trong danh sách
"không liên hệ" của CRM. Số được chuẩn hóa về dạng 84xxxxxxxxx, bỏ trùng.

Đẩy lên Meta:
  - API (tài khoản Facebook nối bằng mã truy cập ở trang Quảng Cáo): op=day_api tạo hoặc thêm vào tệp, số và email
    được băm SHA-256 trên máy trước khi gửi (chuẩn của Meta), không gửi số thô.
  - Không có API: op=xuat ghi tệp CSV riêng tư (chỉ chủ máy đọc được) để tải lên ở Trình quản lý quảng cáo > Đối tượng
    (MCP Meta Ads tạo được tệp rỗng nhưng không thêm người được). Tải xong gọi op=xoa_tep.
Không bao giờ trả số điện thoại ra khung chat: chỉ trả số lượng và đường dẫn tệp.
"""
from __future__ import annotations

import csv
import datetime as _dt
import hashlib
import json
import os
import re
import sqlite3
import urllib.parse
from pathlib import Path

import tisa_quang_cao as Q

KHO_TEP = Q.KHO / "tep-khach"
NHOM = ("mua", "tiem_nang", "tat_ca")


# ---------------------------------------------------------------- chuẩn hóa
def sdt(v) -> str:
    """Số di động Việt Nam về dạng 84 + 9 số. Không hợp lệ trả rỗng."""
    s = re.sub(r"\D", "", str(v or ""))
    if s.startswith("0084"):
        s = s[2:]
    if s.startswith("84") and len(s) == 11:
        pass
    elif s.startswith("0") and len(s) == 10:
        s = "84" + s[1:]
    elif len(s) == 9 and s[0] in "35789":
        s = "84" + s
    else:
        return ""
    return s if s[2] in "35789" else ""


def email(v) -> str:
    e = str(v or "").strip().lower()
    return e if re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", e) else ""


def _ngay(v) -> str:
    """Trả YYYY-MM-DD từ chuỗi ISO hoặc số giây/mili giây."""
    if v in (None, ""):
        return ""
    if isinstance(v, (int, float)) or re.fullmatch(r"\d{10,13}", str(v)):
        n = float(v)
        n = n / 1000 if n > 1e11 else n
        return _dt.datetime.fromtimestamp(n).date().isoformat()
    m = re.match(r"(\d{4}-\d{2}-\d{2})", str(v))
    return m[1] if m else ""


# ---------------------------------------------------------------- đọc CRM
def _ds_crm() -> list:
    ds = []
    try:
        import tisa_web_mau as W
        for b in W._doc().get("bo") or []:
            p = W._goc(b) / "crm" / ".local" / "app.sqlite"
            if p.is_file():
                ds.append((b.get("ten") or b.get("id") or "CRM", p))
    except Exception:  # noqa: BLE001
        pass
    mac_dinh = Path.home() / "Documents" / "TISA-CRM" / "crm" / ".local" / "app.sqlite"
    if mac_dinh.is_file() and all(p.resolve() != mac_dinh.resolve() for _, p in ds):
        ds.append(("Web CRM", mac_dinh))
    return ds


def _bang(c, ten) -> set:
    return {r[1] for r in c.execute("pragma table_info('%s')" % ten)}


def _hang(c, sql) -> list:
    try:
        return c.execute(sql).fetchall()
    except sqlite3.Error:
        return []


def _doc_mot(p: Path) -> tuple:
    """(danh sách {sdt, email, ngay, nhom, nguon}, tập số không liên hệ)."""
    c = sqlite3.connect("file:%s?mode=ro" % p, uri=True)
    c.row_factory = sqlite3.Row
    ra, cam = [], set()
    co = {r[0] for r in c.execute("select name from sqlite_master where type='table'")}

    def them(rows, nhom, nguon, k_sdt="phone", k_mail="email", k_ngay="createdAt"):
        for r in rows:
            k = r.keys()
            ra.append({"sdt": sdt(r[k_sdt]) if k_sdt in k else "", "email": email(r[k_mail]) if k_mail in k else "",
                       "ngay": _ngay(r[k_ngay]) if k_ngay in k else "", "nhom": nhom, "nguon": nguon})

    if "agentDoNotContact" in co:
        for r in _hang(c, "select phone, email from agentDoNotContact"):
            cam |= {x for x in (sdt(r["phone"]), email(r["email"])) if x}
    if "paymentOrders" in co and "users" in co:
        them(_hang(c, "select u.phone, u.email, coalesce(o.paidAt, o.createdAt) as createdAt from paymentOrders o "
                      "join users u on u.id = o.userId where o.status = 'paid'"), "mua", "đơn khóa học")
    if "crmOrders" in co:
        them(_hang(c, "select phone, email, coalesce(paidAt, createdAt) as createdAt from crmOrders "
                      "where paidAt is not null or lower(status) in ('paid','success','completed','da_thanh_toan')"), "mua", "đơn CRM")
        them(_hang(c, "select phone, email, createdAt from crmOrders where paidAt is null and "
                      "lower(coalesce(status,'')) not in ('paid','success','completed','da_thanh_toan')"), "tiem_nang", "đơn chưa trả")
    if "offlineEnrollments" in co and "offlineStudents" in co:
        them(_hang(c, "select s.phone, s.email, e.createdAt from offlineEnrollments e join offlineStudents s on s.id = e.studentId"),
             "mua", "học viên offline")
    if "offlineCheckoutOrders" in co:
        them(_hang(c, "select registrationPhone as phone, registrationEmail as email, createdAt from offlineCheckoutOrders "
                      "where paidTransactionId is not null"), "mua", "đơn offline")
    if "chatbot_sales_orders" in co and "chatbot_leads" in co:
        them(_hang(c, "select l.phone, l.email, coalesce(o.closed_date, o.updated_at) as createdAt from chatbot_sales_orders o "
                      "join chatbot_leads l on l.id = o.lead_id where lower(coalesce(o.status,'')) in ('won','closed','chot','da_chot','paid','thanh_cong')"),
             "mua", "chatbot chốt đơn")
    if "consultationLeads" in co:
        them(_hang(c, "select phone, email, createdAt from consultationLeads"), "tiem_nang", "đăng ký tư vấn")
    if "chatbot_leads" in co:
        them(_hang(c, "select phone, email, created_at from chatbot_leads"), "tiem_nang", "chatbot", k_ngay="created_at")
    if "users" in co:
        them(_hang(c, "select phone, email, createdAt from users where role != 'admin'"), "tiem_nang", "tài khoản học")
    c.close()
    return ra, cam


def _doc_csv(tep: str) -> list:
    p = Path(os.path.expanduser(tep)).resolve()
    if not p.is_file() or p.suffix.lower() not in (".csv", ".txt"):
        raise ValueError("Tệp nguồn phải là .csv (Excel: Lưu thành CSV).")
    ra = []
    with p.open(encoding="utf-8-sig", errors="replace") as f:
        for dong in csv.reader(f):
            s = next((sdt(x) for x in dong if sdt(x)), "")
            e = next((email(x) for x in dong if email(x)), "")
            if s or e:
                ra.append({"sdt": s, "email": e, "ngay": "", "nhom": "tat_ca", "nguon": p.name})
    return ra


def gom(nhom: str = "tat_ca", tu: str = "", den: str = "", tep_nguon: str = "", ngay_gan: int = 0) -> dict:
    nhom = nhom if nhom in NHOM else "tat_ca"
    if ngay_gan:
        tu = (_dt.date.today() - _dt.timedelta(days=int(ngay_gan))).isoformat()
    tu, den = _ngay(tu), _ngay(den)
    hang, cam, nguon_crm = [], set(), []
    if tep_nguon:
        hang = _doc_csv(tep_nguon)
    else:
        for ten, p in _ds_crm():
            try:
                h, c = _doc_mot(p)
            except sqlite3.Error as e:
                raise ValueError("Không đọc được CRM %s: %s" % (ten, e))
            hang += h
            cam |= c
            nguon_crm.append(ten)
        if not nguon_crm:
            raise ValueError("Chưa thấy Web CRM nào trên máy (Quản lý web > Web CRM). Hoặc đưa tệp CSV qua tep_nguon.")
    mua = {x["sdt"] or x["email"] for x in hang if x["nhom"] == "mua"}
    chon, theo_nguon, bo_ngay = {}, {}, 0
    for x in hang:
        khoa = x["sdt"] or x["email"]
        if not khoa or khoa in cam or x["sdt"] in cam or x["email"] in cam:
            continue
        if nhom == "mua" and x["nhom"] != "mua":
            continue
        if nhom == "tiem_nang" and (x["nhom"] != "tiem_nang" or khoa in mua):
            continue
        if (tu or den) and x["ngay"] and (tu and x["ngay"] < tu or den and x["ngay"] > den):
            bo_ngay += 1
            continue
        cu = chon.get(khoa)
        if cu:
            cu["email"] = cu["email"] or x["email"]
            cu["sdt"] = cu["sdt"] or x["sdt"]
            continue
        chon[khoa] = dict(x)
        theo_nguon[x["nguon"]] = theo_nguon.get(x["nguon"], 0) + 1
    ds = list(chon.values())
    return {"ds": ds, "so": len(ds), "co_sdt": sum(1 for x in ds if x["sdt"]), "co_email": sum(1 for x in ds if x["email"]),
            "theo_nguon": theo_nguon, "bo_khong_lien_he": len(cam), "nguon_crm": nguon_crm, "nhom": nhom, "tu": tu, "den": den}


_TEN_NHOM = {"mua": "khách đã mua", "tiem_nang": "khách tiềm năng chưa mua", "tat_ca": "tất cả khách"}


def _mo_ta(g: dict) -> str:
    ky = ("từ %s tới %s" % (g["tu"] or "đầu", g["den"] or "nay")) if (g["tu"] or g["den"]) else "toàn bộ thời gian"
    d = ["TỆP %s · %s · nguồn: %s" % (_TEN_NHOM[g["nhom"]].upper(), ky, ", ".join(g["nguon_crm"]) or "tệp CSV"),
         "%d người (%d có số điện thoại, %d có email)" % (g["so"], g["co_sdt"], g["co_email"])]
    if g["theo_nguon"]:
        d.append("Theo nguồn: " + ", ".join("%s %d" % kv for kv in sorted(g["theo_nguon"].items(), key=lambda kv: -kv[1])))
    if g["bo_khong_lien_he"]:
        d.append("Đã bỏ %d liên hệ trong danh sách không liên hệ của CRM." % g["bo_khong_lien_he"])
    if g["so"] < 100:
        d.append("⚠️ Dưới 100 người: Meta khớp được ít, tệp quá nhỏ để chạy hoặc làm nguồn tương tự (nên từ 1.000 người, tối thiểu 100).")
    return "\n".join(d)


def dem(**k) -> str:
    return _mo_ta(gom(**k))


def xuat(ten: str = "", **k) -> str:
    g = gom(**k)
    if not g["so"]:
        return _mo_ta(g) + "\nKhông có ai để xuất."
    KHO_TEP.mkdir(parents=True, exist_ok=True)
    os.chmod(KHO_TEP, 0o700)
    ten = re.sub(r"[^\w-]", "-", ten or "tep-%s-%s" % (g["nhom"], _dt.date.today().isoformat()))[:60]
    p = KHO_TEP / (ten + ".csv")
    with p.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["phone", "email", "country"])
        for x in g["ds"]:
            w.writerow([x["sdt"], x["email"], "VN"])
    os.chmod(p, 0o600)
    return _mo_ta(g) + ("\nĐÃ XUẤT: %s\nTải lên: Trình quản lý quảng cáo > Đối tượng > Tạo đối tượng > Đối tượng tùy chỉnh > Danh sách khách hàng "
            "(hoặc mở tệp đã tạo bằng MCP > Chỉnh sửa > Thêm khách hàng), chọn tệp này, khớp cột phone, email, country. Xong gọi op=xoa_tep.") % p


def xoa_tep(ten: str = "") -> str:
    if not KHO_TEP.is_dir():
        return "Không có tệp nào."
    ds = [p for p in KHO_TEP.glob("*.csv") if not ten or p.stem == ten]
    for p in ds:
        p.unlink()
    return "Đã xóa %d tệp danh sách khách." % len(ds)


# ---------------------------------------------------------------- đẩy thẳng bằng API
def _bam(v: str) -> str:
    return hashlib.sha256(v.encode()).hexdigest()


def day_api(ten: str = "", tep_id: str = "", tk_id: str = "", **k) -> str:
    import tisa_quang_cao_video as V
    g = gom(**k)
    if not g["so"]:
        return _mo_ta(g) + "\nKhông có ai để đẩy."
    tk, act, token, ver = V._tk_fb(tk_id)
    goc = "%s/%s" % (Q.FB_GOC, ver)
    if not tep_id:
        j = Q._http("POST", "%s/%s/customaudiences" % (goc, act), data={
            "name": ten or "TISA %s %s" % (_TEN_NHOM[g["nhom"]], _dt.date.today().strftime("%d/%m/%Y")),
            "subtype": "CUSTOM", "customer_file_source": "USER_PROVIDED_ONLY",
            "description": "TISA BOT lấy từ CRM: %s" % _TEN_NHOM[g["nhom"]], "access_token": token}, hinh="form")
        if (m := Q._loi_fb(j)):
            if "terms" in json.dumps(j).lower() or "tos" in json.dumps(j).lower():
                m = "Tài khoản chưa đồng ý Điều khoản đối tượng tùy chỉnh: anh/chị mở business.facebook.com/ads/manage/customaudiences/tos và bấm Chấp nhận."
            raise ValueError(m)
        tep_id = j.get("id")
    hang = [[_bam(x["sdt"]) if x["sdt"] else "", _bam(x["email"]) if x["email"] else "", _bam("vn")] for x in g["ds"]]
    nhan = 0
    import random
    phien = random.randint(1, 2 ** 31)
    lo = [hang[i:i + 5000] for i in range(0, len(hang), 5000)]
    for i, l in enumerate(lo, 1):
        j = Q._http("POST", "%s/%s/users" % (goc, tep_id), data={
            "payload": json.dumps({"schema": ["PHONE", "EMAIL", "COUNTRY"], "data": l}),
            "session": json.dumps({"session_id": phien, "batch_seq": i, "last_batch_flag": i == len(lo), "estimated_num_total": len(hang)}),
            "access_token": token}, hinh="form", thu=120)
        if (m := Q._loi_fb(j)):
            raise ValueError("Đã tạo tệp %s nhưng thêm người bị lỗi: %s" % (tep_id, m))
        nhan += int(j.get("num_received") or len(l))
    return _mo_ta(g) + ("\nĐÃ ĐẨY LÊN tệp đối tượng %s: Meta nhận %d dòng (đã băm SHA-256 trên máy). Meta cần 1 đến vài giờ để khớp; "
            "kiểm tra cỡ tệp bằng ads_get_custom_audience trước khi chạy hoặc làm nguồn tương tự.") % (tep_id, nhan)


# ---------------------------------------------------------------- công cụ cho cộng sự
def dang_ky_hub(add) -> None:
    import asyncio

    def _loc(a):
        return {"nhom": str(a.get("nhom") or "tat_ca"), "tu": str(a.get("tu") or ""), "den": str(a.get("den") or ""),
                "tep_nguon": str(a.get("tep_nguon") or ""), "ngay_gan": int(a.get("ngay_gan") or 0)}

    async def _tep(a):
        op = str(a.get("op") or "").strip()
        try:
            if op == "dem":
                return await asyncio.to_thread(dem, **_loc(a))
            if op == "xuat":
                return await asyncio.to_thread(xuat, str(a.get("ten") or ""), **_loc(a))
            if op == "day_api":
                return await asyncio.to_thread(day_api, str(a.get("ten") or ""), str(a.get("tep_id") or ""), str(a.get("tk_id") or ""), **_loc(a))
            if op == "xoa_tep":
                return await asyncio.to_thread(xoa_tep, str(a.get("ten") or ""))
            return "LOI: op phải là dem, xuat, day_api hoặc xoa_tep."
        except (ValueError, Q.LoiNenTang) as e:
            return "LOI: %s" % e

    add("tisa_qc_tep_khach",
        "Lấy khách trong Web CRM của TISA BOT (hoặc tệp CSV) làm tệp đối tượng Facebook để chạy bám đuổi (RMKT) và làm nguồn tương tự (LAL). "
        "nhom = mua (đã trả tiền) | tiem_nang (để lại thông tin chưa mua) | tat_ca; lọc tu/den (YYYY-MM-DD) hoặc ngay_gan (N ngày gần nhất). "
        "Tự chuẩn hóa số 84xxxxxxxxx, bỏ trùng, bỏ danh sách không liên hệ. op=dem (chỉ đếm), op=xuat (tệp CSV riêng tư để tải lên Trình quản lý "
        "quảng cáo, MCP không thêm người vào tệp được), op=day_api (tài khoản nối API: tạo tệp hoặc thêm vào tep_id, băm SHA-256 trước khi gửi), "
        "op=xoa_tep (xóa CSV sau khi tải lên). Không bao giờ trả số điện thoại ra chat.",
        {"op": {"type": "string", "description": "dem | xuat | day_api | xoa_tep"},
         "nhom": {"type": "string", "description": "mua | tiem_nang | tat_ca"},
         "tu": {"type": "string"}, "den": {"type": "string"},
         "ngay_gan": {"type": "integer", "description": "Lấy khách N ngày gần nhất (thay cho tu)"},
         "tep_nguon": {"type": "string", "description": "Đường dẫn tệp CSV khách anh/chị đưa (thay cho CRM)"},
         "ten": {"type": "string", "description": "Tên tệp đối tượng / tệp CSV"},
         "tep_id": {"type": "string", "description": "day_api: thêm vào tệp đối tượng có sẵn"},
         "tk_id": {"type": "string"}},
        ["op"], _tep, effect="write")
