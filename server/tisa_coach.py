"""Coach 1:1 trong TISA BOT (V3.85): bảng sơ đồ tư duy học theo mục tiêu, có AI hỏi đáp theo từng ô.

Ẩn mặc định. Chủ máy vào Cài đặt, nhập mã kích hoạt thì mục "Coach 1:1" mới hiện trên thanh bên trái.

Ba vai của một máy TISA BOT:
  - "trung_tam": máy chủ của anh Sang. Nhập MÃ QUẢN TRỊ (chỉ lưu dạng băm ở đây). Tài khoản quản trị mặc định
    là tieusang: tạo học viên, cấp mỗi học viên một mã, mở bảng của bất kỳ học viên, đổi trạng thái học.
    Giữ bảng sơ đồ gốc của mọi học viên (bảng board/board_meta).
  - "hoc_vien": máy của học viên. Nhập mã học viên + địa chỉ máy trung tâm. Bảng sơ đồ đọc/ghi thẳng lên máy
    trung tâm (máy này chuyển tiếp, giữ thêm một bản sao để xem khi mất kết nối). Chủ máy là TÀI KHOẢN CHỦ;
    chủ tạo được TÀI KHOẢN PHỤ cho nhân viên học cùng: họ mở TISA BOT của chủ, đăng nhập ở /tisa-coach/dang-nhap
    và chỉ vào được Coach 1:1 (dùng chung AI của máy chủ học viên).
  - "": chưa kích hoạt, mọi đường của Coach (trừ trang trạng thái) trả 404 cho trang.

Đồng bộ bảng: cùng giao thức với Bảng chung Coach 1:1 trên hocvientisa.com (academy/worker/coachBoard.ts):
kho khóa/giá trị (mm_index, mm_<id>, mmimg_<id>, mm_folders, và mmai_<id> là lịch sử hỏi AI), mỗi lần ghi
tăng seq, ghi kèm base, ai ghi trên bản cũ thì nhận conflict để trình duyệt gộp 3 bên rồi ghi lại.

Đường của máy trung tâm cho máy học viên gọi: /tisa-coach/hub/... (không cần cookie, tự kiểm mã thiết bị).
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import threading
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Awaitable, Callable, Dict, Optional

from fastapi import Request  # ở cấp module: chú thích kiểu dạng chuỗi (__future__) phải tra ra được Request

ROOT = Path(__file__).resolve().parent.parent
TRANG = ROOT / "dashboard" / "tisa-coach"
try:
    import config as _cfg
    STATE_DIR = Path(_cfg.STATE_DIR)
except Exception:  # noqa: BLE001
    STATE_DIR = Path(os.getenv("TISA_STATE_DIR") or Path(__file__).resolve().parent)

# Mã quản trị: chỉ giữ bản băm. Đổi mã thì đặt TISA_COACH_ADMIN_SHA256 (băm của "tisa-coach:" + mã viết hoa bỏ dấu gạch).
ADMIN_SHA256 = os.getenv("TISA_COACH_ADMIN_SHA256", "").strip().lower() or "d4a2819bce46a057f0559259e50ec11e96d7c33546393a2c004d62933aa1dc8f"
ADMIN_TEN = "tieusang"

KEY_RE = re.compile(r"^[A-Za-z0-9_-]{1,150}$")
MAX_VALUE = 900_000
MAX_PUT_ITEMS = 20
MAX_KEYS = 1200
SYNC_LIMIT = 80
GET_LIMIT = 8
MAX_BODY = 1_600_000
COOKIE_PHU = "tisa_coach_phu"
PHIEN_NGAY = 30
CHU_MA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def key_ok(k: str) -> bool:
    if not isinstance(k, str) or not KEY_RE.match(k):
        return False
    if k in ("mm_index", "mm_folders"):
        return True
    if k.startswith("mm_") and k != "mm_last":
        return True
    # V4.00: lộ trình học viên tự làm cho công ty khác (tối đa 5, không qua thầy duyệt): hs2_main..hs6_chat, danh sách ở hs_lt
    return (k.startswith("mmimg_") or k.startswith("mmai_") or k in HS_KEYS or k == "hs_lt"
            or re.match(r"^hs[2-6]_(main|chat)$", k) is not None)


# Lộ trình 11 chặng (V3.86, V3.94 thêm Tư vấn và chốt sale): hồ sơ học viên (hs_main), thầy duyệt chặng (hs_duyet, chỉ quản trị ghi), hội thoại trợ lý (hs_chat).
HS_KEYS = ("hs_main", "hs_duyet", "hs_chat")
CHI_QUAN_TRI = ("hs_duyet",)
# V3.97 lộ trình 12 chặng. Dữ liệu (nộp, duyệt, bài làm) theo MÃ chặng cố định; THU_TU là thứ tự hiển thị theo mã.
# Mã 1..11 là số chặng của bản 11 chặng cũ, 12 là chặng mới "Phễu sản phẩm 0đ-1đ-3đ-10đ".
TEN_MA = {1: "Khởi động", 2: "Chẩn đoán doanh nghiệp", 4: "Chân dung khách hàng", 12: "Phễu sản phẩm 0đ-1đ-3đ-10đ", 3: "Mục tiêu tài chính",
          6: "Thương hiệu và sản xuất nội dung", 5: "Hệ thống marketing đa kênh", 7: "Leadpage", 10: "Tư vấn và chốt sale",
          8: "CRM, chăm sóc và bán thêm", 9: "Chạy quảng cáo", 11: "Đo lường và tối ưu"}
THU_TU = [1, 2, 4, 12, 3, 6, 5, 7, 10, 8, 9, 11]
SO_CHANG = len(THU_TU)
TEN_CHANG = [TEN_MA[m] for m in THU_TU]          # theo số thứ tự hiển thị 1..12
# 6 giai đoạn chuyển giao của lộ trình (số chặng hiển thị), giống GIAI_DOAN ở coach-app.js; kế hoạch 90 ngày bám theo đây
GIAI_DOAN = [("Hiểu doanh nghiệp", (1, 2)), ("Khách hàng và sản phẩm", (3, 4)), ("Con số mục tiêu", (5,)), ("Thương hiệu và kéo khách", (6, 7, 8)),
             ("Chốt và giữ khách", (9, 10)), ("Tăng tốc và tối ưu", (11, 12))]
KH90_THANG = [(1, (0, 1, 2)), (2, (3,)), (3, (4, 5))]  # tháng -> chỉ số giai đoạn


def _kh90_khung() -> str:
    dong = []
    for th, gds in KH90_THANG:
        dong.append("Tháng %d: " % th + "; ".join("giai đoạn %d %s (chặng %s)" % (g + 1, GIAI_DOAN[g][0], ", ".join(
            "%d %s" % (c, TEN_CHANG[c - 1]) for c in GIAI_DOAN[g][1])) for g in gds))
    return "\n".join(dong)


KHONG_BO = (1, 2)   # Khởi động và Chẩn đoán luôn phải làm


def ds_bo(duyet: Any) -> set:
    """Các mã chặng thầy đã bỏ cho học viên này (hs_duyet.bo = {mã: {luc}}), V3.97."""
    b = duyet.get("bo") if isinstance(duyet, dict) and isinstance(duyet.get("bo"), dict) else {}
    ra = set()
    for k in b:
        try:
            m = int(k)
        except (TypeError, ValueError):
            continue
        if m in THU_TU and m not in KHONG_BO:
            ra.add(m)
    return ra


def so_cua(ma: int) -> int:
    """Số thứ tự hiển thị của một mã chặng."""
    return THU_TU.index(ma) + 1 if ma in THU_TU else ma


def doi_ban(main: Any, duyet: Any) -> tuple:
    """V3.94 chèn chặng 10 "Tư vấn và chốt sale": dữ liệu bản cũ (v < 2) có chặng 10 là Đo lường, chuyển sang 11.
    Cùng cách với doiBan() trong coach-app.js; chỉ đổi bản sao để đọc, trình duyệt ghi lại bản mới khi lưu."""
    def doi(m, a, b):
        if isinstance(m, dict) and a in m and b not in m:
            m[b] = m.pop(a)
    main = json.loads(json.dumps(main)) if isinstance(main, dict) else {}
    duyet = json.loads(json.dumps(duyet)) if isinstance(duyet, dict) else {}
    if not (isinstance(main.get("v"), (int, float)) and main.get("v") >= 2):
        doi(main.get("nop"), "10", "11")
        doi(main.get("f"), "bai.10", "bai.11")
        main["v"] = 2
    if not (isinstance(duyet.get("v"), (int, float)) and duyet.get("v") >= 2):
        doi(duyet.get("c"), "10", "11")
        duyet["v"] = 2
    return main, duyet


def _ngay_tu(iso: Any) -> Optional[float]:
    try:
        t = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
        return (datetime.now(timezone.utc) - t).total_seconds() / 86400
    except Exception:  # noqa: BLE001
        return None


def tien_do(main: Any, duyet: Any, mo_luc: Any = None, theo_doi: bool = False) -> dict:
    """Trạng thái lộ trình, cùng cách tính với coach-app.js. Chặng 1 tự qua khi học viên bấm bắt đầu; các chặng khác thầy cho qua."""
    main, duyet = doi_ban(main, duyet)
    nop = main.get("nop") if isinstance(main.get("nop"), dict) else {}
    c = duyet.get("c") if isinstance(duyet.get("c"), dict) else {}
    bo = ds_bo(duyet)
    qua, cho = [], []
    for n in [x for x in THU_TU if x not in bo]:
        d = c.get(str(n)) if isinstance(c.get(str(n)), dict) else {}
        np_ = str(nop.get(str(n)) or "")
        if n == 1 and np_:
            qua.append(n)
            continue
        if d.get("tt") == "qua":
            qua.append(n)
        if np_ and (not d.get("luc") or np_ > str(d.get("luc"))):
            cho.append(n)
    hien = next((n for n in THU_TU if n not in qua and n not in bo), THU_TU[-1])
    # Cờ cho thầy (V3.92): chỉ tính với học viên thật đã nối máy (theo_doi).
    co = []
    if theo_doi:
        nmo = _ngay_tu(mo_luc) if mo_luc else None
        if nmo is None:
            co.append({"muc": "vang", "t": "Chưa mở lộ trình lần nào"})
        elif nmo >= 7:
            co.append({"muc": "do", "t": "%d ngày chưa mở lộ trình" % int(nmo)})
        for n in [x for x in THU_TU[1:] if x not in bo]:
            d = c.get(str(n)) if isinstance(c.get(str(n)), dict) else {}
            np_ = str(nop.get(str(n)) or "")
            if d.get("tt") == "sua" and not (np_ and np_ > str(d.get("luc") or "")):
                nn = _ngay_tu(d.get("luc"))
                if nn is not None and nn >= 3:
                    co.append({"muc": "vang", "t": "Chặng %d thầy yêu cầu sửa %d ngày, chưa nộp lại" % (so_cua(n), int(nn))})
        x = main.get("x") if isinstance(main.get("x"), dict) else {}
        tuan = ((x.get("c10") or {}).get("tuan") or []) if isinstance(x.get("c10"), dict) else []
        tuan = [t for t in tuan if isinstance(t, dict)]
        if tuan:
            cuoi = sorted(tuan, key=lambda t: str(t.get("tu") or ""))[-1]
            try:
                pt = float(cuoi.get("pt_dt"))
                if pt < 0.7:
                    co.append({"muc": "do", "t": "Tuần %s chỉ đạt %d%% doanh thu kế hoạch" % ("/".join(reversed(str(cuoi.get("tu") or "")[5:10].split("-"))), round(pt * 100))})
            except (TypeError, ValueError):
                pass
            nt = _ngay_tu(cuoi.get("luc"))
            if nt is not None and nt >= 9:
                co.append({"muc": "vang", "t": "%d ngày chưa nhập số tuần" % int(nt)})
        elif THU_TU[-2] in qua:
            co.append({"muc": "vang", "t": "Tới chặng đo lường nhưng chưa nhập số tuần nào"})
    buoi = [b for b in (duyet.get("buoi") or []) if isinstance(b, dict)] if isinstance(duyet.get("buoi"), list) else []
    tong = SO_CHANG - len(bo)
    return {"chang": so_cua(hien), "ma_chang": hien, "ten_chang": TEN_MA.get(hien, ""), "tong": tong, "so_qua": len(qua), "cho_duyet": [so_cua(x) for x in cho],
            "bo": sorted(bo, key=so_cua),
            "phan_tram": round(len(qua) * 100 / max(1, tong)), "co": co[:5],
            "buoi_gan": max((str(b.get("luc") or "") for b in buoi), default="") or None, "so_buoi": len(buoi)}


def _iso() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%fZ")[:-4] + "Z"


def _bam(s: str) -> str:
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def chuan_ma(ma: str) -> str:
    return "".join(c for c in str(ma or "").upper() if c.isalnum())


def la_ma_quan_tri(ma: str) -> bool:
    n = chuan_ma(ma)
    return bool(n) and hmac.compare_digest(_bam("tisa-coach:" + n), ADMIN_SHA256)


def tao_ma_hv() -> str:
    g = lambda: "".join(secrets.choice(CHU_MA) for _ in range(4))  # noqa: E731
    return "HV-%s-%s-%s" % (g(), g(), g())


def _mk_bam(mk: str, muoi: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", mk.encode("utf-8"), bytes.fromhex(muoi), 200_000).hex()


# ------------------------------------------------------------------ kho
class Kho:
    def __init__(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.path = path
        self.lock = threading.RLock()
        self.db = sqlite3.connect(str(path), check_same_thread=False, isolation_level=None)
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.executescript("""
        CREATE TABLE IF NOT EXISTS cau_hinh(k TEXT PRIMARY KEY, v TEXT);
        CREATE TABLE IF NOT EXISTS hv(id INTEGER PRIMARY KEY AUTOINCREMENT, ten TEXT NOT NULL, lien_he TEXT DEFAULT '',
          ghi_chu TEXT DEFAULT '', trang_thai TEXT DEFAULT 'dang_hoc', ma_cho TEXT, ma_hash TEXT, token_hash TEXT,
          may TEXT DEFAULT '', kich_hoat_luc TEXT, tao_luc TEXT, thanh_vien TEXT DEFAULT '[]', thay_luc TEXT);
        CREATE TABLE IF NOT EXISTS board(sid INTEGER NOT NULL, k TEXT NOT NULL, v TEXT, seq INTEGER NOT NULL,
          updatedAt TEXT NOT NULL, updatedBy TEXT NOT NULL DEFAULT '', PRIMARY KEY(sid,k));
        CREATE INDEX IF NOT EXISTS board_seq ON board(sid,seq);
        CREATE TABLE IF NOT EXISTS board_meta(sid INTEGER PRIMARY KEY, seq INTEGER NOT NULL DEFAULT 0, learnerSeen TEXT, adminSeen TEXT);
        CREATE TABLE IF NOT EXISTS guong(k TEXT PRIMARY KEY, v TEXT, seq INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS phu(id INTEGER PRIMARY KEY AUTOINCREMENT, dn TEXT UNIQUE NOT NULL, ten TEXT DEFAULT '',
          muoi TEXT NOT NULL, mk TEXT NOT NULL, khoa INTEGER DEFAULT 0, tao_luc TEXT);
        CREATE TABLE IF NOT EXISTS phien(th TEXT PRIMARY KEY, phu_id INTEGER NOT NULL, het REAL NOT NULL);
        """)

    def q(self, sql: str, args=()) -> list:
        with self.lock:
            return [dict(r) for r in self.db.execute(sql, args).fetchall()]

    def one(self, sql: str, args=()) -> Optional[dict]:
        with self.lock:
            r = self.db.execute(sql, args).fetchone()
            return dict(r) if r else None

    def run(self, sql: str, args=()) -> int:
        with self.lock:
            cur = self.db.execute(sql, args)
            return cur.rowcount if cur.rowcount is not None else 0

    # cấu hình
    def get(self, k: str, mac_dinh: str = "") -> str:
        r = self.one("SELECT v FROM cau_hinh WHERE k=?", (k,))
        return r["v"] if r and r["v"] is not None else mac_dinh

    def set(self, k: str, v: Optional[str]) -> None:
        if v is None:
            self.run("DELETE FROM cau_hinh WHERE k=?", (k,))
        else:
            self.run("INSERT INTO cau_hinh(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", (k, str(v)))

    def vai(self) -> str:
        return self.get("vai")

    # ---------------- bảng sơ đồ (cùng giao thức coachBoard.ts) ----------------
    def _meta(self, sid: int) -> None:
        self.run("INSERT OR IGNORE INTO board_meta(sid,seq) VALUES(?,0)", (sid,))

    def board_sync(self, sid: int, since: int, ping: bool, role: str, read_only: bool, ten: str) -> dict:
        with self.lock:
            self._meta(sid)
            t = _iso()
            if ping:
                self.run("UPDATE board_meta SET %s=? WHERE sid=?" % ("adminSeen" if role == "admin" else "learnerSeen"), (t, sid))
            meta = self.one("SELECT seq,learnerSeen,adminSeen FROM board_meta WHERE sid=?", (sid,)) or {}
            head = int(meta.get("seq") or 0)
            rows = self.q("SELECT k,v,seq,updatedBy FROM board WHERE sid=? AND seq>? ORDER BY seq LIMIT ?", (sid, since, SYNC_LIMIT + 1))
        more = len(rows) > SYNC_LIMIT
        page = rows[:SYNC_LIMIT]
        items = [({"k": r["k"], "seq": r["seq"], "by": r["updatedBy"], "img": 1} if r["k"].startswith("mmimg_") and r["v"] is not None
                  else {"k": r["k"], "v": r["v"], "seq": r["seq"], "by": r["updatedBy"]}) for r in page]
        upto = page[-1]["seq"] if more else head
        peer = meta.get("learnerSeen") if role == "admin" else meta.get("adminSeen")
        return {"ok": True, "seq": upto, "head": head, "more": more, "items": items, "readOnly": read_only, "role": role,
                "student": ten, "peerSeen": peer or None, "now": t}

    def board_get(self, sid: int, keys: list) -> dict:
        keys = [k for k in keys if k][:GET_LIMIT]
        for k in keys:
            if not key_ok(k):
                raise ValueError("Khóa không hợp lệ.")
        if not keys:
            return {"ok": True, "items": []}
        with self.lock:  # V4.08: trả kèm head cùng lúc đọc để trang tải sync và get song song mà không lỡ bản ghi
            m = self.one("SELECT seq FROM board_meta WHERE sid=?", (sid,)) or {}
            rows = self.q("SELECT k,v,seq FROM board WHERE sid=? AND k IN (%s)" % ",".join("?" * len(keys)), (sid, *keys))
        return {"ok": True, "head": int(m.get("seq") or 0), "items": [{"k": r["k"], "v": r["v"], "seq": r["seq"]} for r in rows]}

    def board_doc(self, sid: int, k: str) -> Any:
        r = self.one("SELECT v FROM board WHERE sid=? AND k=?", (sid, k))
        try:
            return json.loads(r["v"]) if r and r["v"] else None
        except Exception:  # noqa: BLE001
            return None

    def board_put(self, sid: int, items: list, by: str, cam: tuple = ()) -> dict:
        applied, conflicts, rejected = [], [], []
        t = _iso()
        with self.lock:
            self._meta(sid)
            count = int((self.one("SELECT COUNT(*) n FROM board WHERE sid=? AND v IS NOT NULL", (sid,)) or {}).get("n") or 0)
            for it in (items or [])[:MAX_PUT_ITEMS]:
                it = it if isinstance(it, dict) else {}
                k = str(it.get("k") or "")
                try:
                    base = max(0, int(float(it.get("base") or 0)))
                except (TypeError, ValueError):
                    base = 0
                if not key_ok(k) or k in cam:
                    rejected.append({"k": k, "why": "khóa"})
                    continue
                v = it.get("v")
                if v is not None:
                    if not isinstance(v, str):
                        rejected.append({"k": k, "why": "dữ liệu"})
                        continue
                    if len(v) > MAX_VALUE:
                        rejected.append({"k": k, "why": "quá lớn"})
                        continue
                cur = self.one("SELECT seq,v FROM board WHERE sid=? AND k=?", (sid, k))
                if not cur and v is not None and count >= MAX_KEYS:
                    rejected.append({"k": k, "why": "đầy"})
                    continue
                if cur and int(cur["seq"]) > base:
                    conflicts.append({"k": k, "v": cur["v"], "seq": int(cur["seq"])})
                    continue
                self.run("UPDATE board_meta SET seq=seq+1 WHERE sid=?", (sid,))
                seq = int(self.one("SELECT seq FROM board_meta WHERE sid=?", (sid,))["seq"])
                self.run("INSERT INTO board(sid,k,v,seq,updatedAt,updatedBy) VALUES(?,?,?,?,?,?) "
                         "ON CONFLICT(sid,k) DO UPDATE SET v=excluded.v,seq=excluded.seq,updatedAt=excluded.updatedAt,updatedBy=excluded.updatedBy",
                         (sid, k, v, seq, t, by))
                applied.append({"k": k, "seq": seq})
                if not cur and v is not None:
                    count += 1
        return {"ok": True, "applied": applied, "conflicts": conflicts, "rejected": rejected}

    def board_dem(self, sid: int) -> dict:
        r = self.one("SELECT COUNT(*) n, MAX(updatedAt) u FROM board WHERE sid=? AND v IS NOT NULL AND k LIKE 'mm\\_%' ESCAPE '\\' "
                     "AND k NOT IN ('mm_index','mm_folders')", (sid,)) or {}
        h = self.one("SELECT MAX(updatedAt) u FROM board WHERE sid=? AND k IN ('hs_main','hs_chat')", (sid,)) or {}
        m = self.one("SELECT learnerSeen,adminSeen FROM board_meta WHERE sid=?", (sid,)) or {}
        return {"so_do": int(r.get("n") or 0), "sua_luc": max(r.get("u") or "", h.get("u") or "") or None, "hv_mo_luc": m.get("learnerSeen")}

    # ---------------- bản sao trên máy học viên ----------------
    def guong_ghi(self, items: list) -> None:
        with self.lock:
            for it in items or []:
                if not isinstance(it, dict) or not key_ok(str(it.get("k") or "")) or it.get("img"):
                    continue
                self.run("INSERT INTO guong(k,v,seq) VALUES(?,?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v,seq=excluded.seq "
                         "WHERE excluded.seq>=guong.seq", (it["k"], it.get("v"), int(it.get("seq") or 0)))

    def guong_doc(self, ten: str) -> dict:
        rows = self.q("SELECT k,v,seq FROM guong WHERE v IS NOT NULL ORDER BY seq")
        head = max([r["seq"] for r in rows] or [0])
        return {"ok": True, "seq": head, "head": head, "more": False, "items": [{"k": r["k"], "v": r["v"], "seq": r["seq"], "by": ""} for r in rows],
                "readOnly": True, "role": "learner", "student": ten, "peerSeen": None, "now": _iso(), "banSao": True}

    # ---------------- tài khoản phụ ----------------
    def phu_ds(self) -> list:
        return self.q("SELECT id,dn,ten,khoa,tao_luc FROM phu ORDER BY id")

    def phu_tao(self, dn: str, ten: str, mk: str) -> dict:
        muoi = secrets.token_hex(16)
        self.run("INSERT INTO phu(dn,ten,muoi,mk,tao_luc) VALUES(?,?,?,?,?)", (dn, ten, muoi, _mk_bam(mk, muoi), _iso()))
        return self.one("SELECT id,dn,ten,khoa,tao_luc FROM phu WHERE dn=?", (dn,))

    def phu_doi_mk(self, pid: int, mk: str) -> None:
        muoi = secrets.token_hex(16)
        self.run("UPDATE phu SET muoi=?, mk=? WHERE id=?", (muoi, _mk_bam(mk, muoi), pid))
        self.run("DELETE FROM phien WHERE phu_id=?", (pid,))

    def phu_xoa(self, pid: int) -> None:
        self.run("DELETE FROM phien WHERE phu_id=?", (pid,))
        self.run("DELETE FROM phu WHERE id=?", (pid,))

    def phu_dang_nhap(self, dn: str, mk: str) -> Optional[str]:
        r = self.one("SELECT id,muoi,mk,khoa FROM phu WHERE dn=?", (dn,))
        if not r or r["khoa"]:
            _mk_bam(mk, secrets.token_hex(16))  # tốn cùng thời gian, không lộ tên đăng nhập có tồn tại hay không
            return None
        if not hmac.compare_digest(_mk_bam(mk, r["muoi"]), r["mk"]):
            return None
        th = secrets.token_urlsafe(32)
        self.run("DELETE FROM phien WHERE het<?", (time.time(),))
        self.run("INSERT INTO phien(th,phu_id,het) VALUES(?,?,?)", (_bam(th), r["id"], time.time() + PHIEN_NGAY * 86400))
        return th

    def phu_tu_phien(self, th: str) -> Optional[dict]:
        if not th:
            return None
        r = self.one("SELECT p.id,p.dn,p.ten,p.khoa,s.het FROM phien s JOIN phu p ON p.id=s.phu_id WHERE s.th=?", (_bam(th),))
        if not r or r["khoa"] or r["het"] < time.time():
            return None
        return r

    def phien_xoa(self, th: str) -> None:
        if th:
            self.run("DELETE FROM phien WHERE th=?", (_bam(th),))


_kho: Optional[Kho] = None


def kho() -> Kho:
    global _kho
    if _kho is None:
        _kho = Kho(Path(os.getenv("TISA_COACH_DB") or (STATE_DIR / "coach" / "coach.db")))
    return _kho


def da_kich_hoat() -> bool:
    try:
        return kho().vai() in ("trung_tam", "hoc_vien", "quan_tri_phu")
    except Exception:  # noqa: BLE001
        return False


def phu_tu_request(request) -> Optional[dict]:
    """Tài khoản phụ đang đăng nhập (cookie riêng của Coach). Chỉ có ý nghĩa ở máy học viên."""
    try:
        if kho().vai() != "hoc_vien":
            return None
        return kho().phu_tu_phien(request.cookies.get(COOKIE_PHU, ""))
    except Exception:  # noqa: BLE001
        return None


# ------------------------------------------------------------------ AI
HE_THONG_AI = """Bạn là trợ lý Coach 1:1 của Học Viện TISA, giúp chủ doanh nghiệp nhỏ học kinh doanh bằng sơ đồ tư duy:
đi từ MỤC TIÊU LỚN (thường là lợi nhuận mỗi tháng) chia xuống mục tiêu phụ (doanh thu, số sản phẩm, số khách, số lượt tiếp cận),
rồi ráp các HỆ THỐNG vào (xây dựng đa kênh, leadpage thu data, CRM chăm khách, quảng cáo, quy trình giao việc cho AI).
Cách trả lời:
- Tiếng Việt có dấu, xưng "em", gọi người hỏi là "anh/chị". Ngắn gọn, đi thẳng vào việc, dùng gạch đầu dòng khi liệt kê.
- Luôn bám vào đúng ô đang hỏi và nhánh từ mục tiêu gốc xuống ô đó. Dùng số liệu có sẵn trên sơ đồ; tính toán thì ghi rõ phép tính.
- Thấy số trên sơ đồ tính sai hoặc mâu thuẫn thì chỉ ra nhẹ nhàng và đưa con số đúng.
- Không bịa số liệu thị trường; cần giả định thì nói rõ là giả định.
- Không dùng dấu gạch ngang dài. Không dùng markdown bảng."""

_ask: Optional[Callable[[str, str], Awaitable[str]]] = None
_sem = asyncio.Semaphore(2)
# V4.08: trước đây không giới hạn thời gian: một lượt AI kẹt giữ chỗ trong _sem mãi, mọi nút AI sau đó (gợi ý cộng sự...) xoay không dừng.
AI_TOI_DA = float(os.getenv("TISA_COACH_AI_TIMEOUT") or 600)   # giây một lượt AI
CHO_CHO = float(os.getenv("TISA_COACH_AI_CHO") or 120)          # giây chờ tới lượt khi đã có 2 việc AI đang chạy


class AiQuaLau(Exception):
    pass


class AiBan(Exception):
    pass


class _ChoLuot:
    """Thay `async with _sem`: chờ tới lượt tối đa CHO_CHO giây, quá thì báo bận (không treo)."""
    async def __aenter__(self):
        try:
            await asyncio.wait_for(_sem.acquire(), timeout=CHO_CHO)
        except asyncio.TimeoutError:
            raise AiBan()

    async def __aexit__(self, *a):
        _sem.release()
        return False


def cho_luot() -> _ChoLuot:
    return _ChoLuot()


# V4.08: tốc độ. Mỗi lần gọi máy trung tâm trước đây mở kết nối HTTPS mới (bắt tay TLS ~0,1 đến 0,2 giây qua Internet);
# máy quản trị phụ và máy học viên gọi máy trung tâm liên tục (mở bài, đồng bộ mỗi vài giây) nên giữ sẵn một kết nối dùng lại.
_KHACH = {"c": None}


def khach_trung_tam():
    import httpx
    c = _KHACH["c"]
    if c is None or c.is_closed:
        c = httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0), follow_redirects=False,
                              limits=httpx.Limits(max_keepalive_connections=8, max_connections=16, keepalive_expiry=120.0))
        _KHACH["c"] = c
    return c


def _cat(s: Any, n: int) -> str:
    s = str(s or "").strip()
    return s if len(s) <= n else s[:n] + "…"


def dung_cau_hoi(b: dict) -> tuple:
    kieu = str(b.get("kieu") or "hoi")
    duong = [_cat(x, 300) for x in (b.get("duong") or [])][:12]
    nut = _cat(b.get("nut"), 400)
    ghi_chu = _cat(b.get("ghi_chu"), 3000)
    con = [_cat(x, 200) for x in (b.get("con") or [])][:30]
    so_do = _cat(b.get("so_do"), 9000)
    cau = _cat(b.get("cau_hoi"), 3000)
    lich_su = [x for x in (b.get("lich_su") or []) if isinstance(x, dict)][-4:]
    p = []
    if so_do:
        p.append("TOÀN BỘ SƠ ĐỒ (thụt lề theo cấp):\n" + so_do)
    p.append("NHÁNH TỪ GỐC XUỐNG Ô ĐANG HỎI:\n" + " > ".join(duong or [nut]))
    p.append("Ô ĐANG HỎI: " + (nut or "(chưa chọn ô)"))
    if con:
        p.append("CÁC Ô CON HIỆN CÓ: " + "; ".join(con))
    if ghi_chu:
        p.append("GHI CHÚ CỦA Ô:\n" + ghi_chu)
    if lich_su:
        p.append("CÁC LẦN HỎI TRƯỚC Ở Ô NÀY:\n" + "\n".join("Hỏi: %s\nĐáp: %s" % (_cat(x.get("q"), 400), _cat(x.get("a"), 800)) for x in lich_su))
    if kieu == "be_nho":
        p.append("VIỆC: Bẻ nhỏ ô đang hỏi thành 3 đến 7 mục tiêu phụ hoặc bước cụ thể, đo được, không trùng ô con hiện có. "
                 + (("Yêu cầu thêm: " + cau + ". ") if cau else "")
                 + "Trả lời DUY NHẤT một mảng JSON các chuỗi, mỗi chuỗi dưới 12 từ, viết hoa chữ đầu, có số nếu được. "
                 'Ví dụ: ["Doanh thu cần đạt: 500tr / tháng", "Số đơn cần bán: 1.000 đơn"]')
    elif kieu == "soat_so":
        p.append("VIỆC: Soát lại mọi con số và phép tính trong nhánh của ô đang hỏi (và các ô con). Liệt kê từng chỗ sai kèm số đúng; "
                 "chỗ nào đúng thì nói gọn là đúng. Cuối cùng gợi ý 1 đến 2 con số còn thiếu nên điền thêm."
                 + ((" Lưu ý thêm: " + cau) if cau else ""))
    elif kieu == "he_thong":
        p.append("VIỆC: Gợi ý các hệ thống cần ráp vào để đạt ô này (đa kênh, leadpage, CRM, quảng cáo, quy trình AI...), mỗi hệ thống "
                 "1 đến 2 dòng: làm gì, chỉ số cần theo dõi. Ưu tiên cái làm trước." + ((" Lưu ý thêm: " + cau) if cau else ""))
    else:
        p.append("CÂU HỎI: " + (cau or "Giải thích ô này và bước tiếp theo nên làm."))
    return kieu, "\n\n".join(p)


def tach_danh_sach(text: str) -> list:
    s = str(text or "")
    m = re.search(r"\[[\s\S]*\]", s)
    if m:
        try:
            arr = json.loads(m.group(0))
            out = [re.sub(r"\s+", " ", str(x)).strip()[:160] for x in arr if str(x).strip()]
            if out:
                return out[:10]
        except Exception:  # noqa: BLE001
            pass
    dong = [re.sub(r"^\s*(?:[-*•]|\d+[.)])\s*", "", x).strip() for x in s.splitlines()]
    return [d[:160] for d in dong if d and len(d) < 200][:10]


HE_THONG_COACH = """Bạn là Trợ lý Coach 1:1 của Học Viện TISA: một cố vấn kinh doanh giỏi, thực tế, đồng hành cùng chủ doanh nghiệp
nhỏ tại Việt Nam qua lộ trình 12 chặng: 1 Khởi động, 2 Chẩn đoán doanh nghiệp, 3 Chân dung khách hàng (các tệp khách, nỗi đau, khao khát),
4 Phễu sản phẩm 0đ-1đ-3đ-10đ (quà miễn phí, sản phẩm mở đầu giá thấp, sản phẩm chính, gói cao cấp), 5 Mục tiêu tài chính,
6 Thương hiệu và sản xuất nội dung (ảnh, video, video quảng cáo), 7 Hệ thống marketing đa kênh (kênh, nội dung, phễu 0 đồng và trả phí),
8 Leadpage, 9 Tư vấn và chốt sale (kịch bản trả lời khách, xử lý từ chối, chốt đơn, chatbot), 10 CRM, chăm sóc và bán thêm (đưa khách lên bậc cao hơn),
11 Chạy quảng cáo (chỉ khi leadpage, kịch bản chốt và CRM đã sẵn sàng), 12 Đo lường và tối ưu.
Học viên vừa học vừa triển khai bằng TISA BOT: các cộng sự AI (TISA AGENT, trong mục Đội Quân AI) làm thay phần việc như viết bài,
thiết kế, làm video, lên quảng cáo, chăm khách. Thầy coach duyệt từng chặng rồi mới mở chặng sau.
Nguyên tắc:
- Tiếng Việt có dấu. Học viên phần lớn là chủ doanh nghiệp 35 đến 50 tuổi, lớn tuổi hơn thầy: luôn lịch sự, tôn trọng như nói với người lớn.
  Gọi học viên là "anh/chị" (biết rõ là anh hay chị thì gọi đúng). KHÔNG BAO GIỜ xưng "em" và không gọi học viên là "em", "bạn".
  Hạn chế tự xưng; khi cần thì xưng "Trợ lý". Thẳng thắn, đi thẳng vào việc, câu ngắn, không suồng sã.
- Luôn dựa vào HỒ SƠ HỌC VIÊN được cung cấp, cá nhân hóa theo ngành, số liệu và mục tiêu của họ. Không hỏi lại điều hồ sơ đã có.
- Trước khi trả lời, đọc bài làm của MỌI CHẶNG TRƯỚC trong hồ sơ (chẩn đoán, tài chính, chân dung khách hàng, kênh, thương hiệu, leadpage, CRM,
  quảng cáo, kịch bản tư vấn, số tuần, nhận xét và việc thầy giao) và nối với chặng đang làm: dùng đúng con số, khách hàng, giọng văn, kênh đã chốt,
  không đề xuất trái với điều học viên đã làm, chỉ ra chỗ chặng trước còn thiếu nếu ảnh hưởng tới chặng này.
- Con số trong BẢNG TÀI CHÍNH đã tính bằng công thức, tin được. Tự tính thêm thì ghi rõ phép tính. Giả định thì nói rõ là giả định.
- Không bịa số liệu thị trường. Không dùng dấu gạch ngang dài. Không dùng bảng markdown.
- Câu trả lời tự do kết thúc bằng một việc cụ thể nên làm tiếp."""

MANG_CHAM = ["Sản phẩm và giá", "Tài chính và lợi nhuận", "Khách hàng và thị trường", "Marketing và thu hút khách",
             "Bán hàng và chốt đơn", "Chăm sóc và giữ chân khách", "Nhân sự và vận hành", "Hệ thống, công nghệ và AI"]
KIEU_COACH = ("chat", "luyen_sale", "tu_van", "phong_van", "bao_cao", "soat_tc", "chan_dung", "doi_thu", "kenh", "thuong_hieu", "leadpage", "leadpage_html", "crm", "quang_cao",
              "tuan", "tom_tat_coach", "the_ai", "giai_phap", "trien_khai", "goi_y_bai", "goi_y_nc", "goi_y_tk", "goi_y_cau",
              "th_goi_y", "th_lam", "th_cong_su", "nd_ap", "nd_goi_y", "nd_ke_hoach",
              "lp_goi_y", "lp_ke_hoach", "lp_html", "lp_sua",
              "qc_mau", "qc_soi", "qc_toi_uu", "cs_chang", "bc_trao_doi")  # V4.06: cs_chang = cộng sự từ chặng (tisa_coach_cs.py)  # V4.08: chặng 11, 12 (tisa_coach_qc.py)  # V4.06: bộ trang chặng 8 (tisa_coach_trang.py)
CONG_SU_JSON = ('"cong_su": [{"ten": "tên cộng sự (ví dụ: Content Mộc An)", "vai_tro": "1 dòng", "viec": "việc giao hằng ngày, hằng tuần", '
                '"huong_dan": "bản hướng dẫn đầy đủ cho cộng sự AI này: bối cảnh doanh nghiệp, khách hàng, giọng văn, quy trình, tiêu chuẩn đầu ra, '
                'những điều không được làm (200 đến 400 chữ)"}]')

# V3.99: chặng 6 (Thương hiệu và sản xuất nội dung) chia thành từng phần. Mỗi phần: học viên ghi mong muốn (hoặc bấm AI gợi ý rồi
# chọn), AI làm 5 phương án, học viên chọn 1. Phần sau đọc phần đã chọn trước đó (nằm trong hồ sơ, mục BỘ NHẬN DIỆN ĐÃ CHỐT).
# Khóa: (tên phần, việc của phần, khung JSON của MỘT phương án).
FONT_VIET = ("Be Vietnam Pro, Montserrat, Inter, Roboto, Open Sans, Nunito, Mulish, Lexend, Quicksand, Raleway, Josefin Sans, "
             "Oswald, Baloo 2, Comfortaa, Playfair Display, Lora, Merriweather, Noto Serif, Cormorant Garamond, EB Garamond, Prata, "
             "Dancing Script, Pacifico, Lobster, Patrick Hand")
PHAN_TH = {
    "dinh_vi": ("NỀN TẢNG VÀ ĐỊNH VỊ THƯƠNG HIỆU",
                "sứ mệnh, tầm nhìn, giá trị cốt lõi, tính cách thương hiệu, câu định vị (dành cho ai, là gì, khác biệt nhờ đâu), "
                "điểm khác đối thủ và lời hứa với khách",
                '{"ten": "tên ngắn của hướng này", "vi_sao": "vì sao hợp doanh nghiệp và khách, 1 câu", "su_menh": "", "tam_nhin": "", '
                '"gia_tri": ["3 đến 4 giá trị, mỗi giá trị kèm nửa câu giải thích"], "tinh_cach": "tính cách thương hiệu như một con người", '
                '"dinh_vi": "câu định vị", "khac_doi_thu": "", "loi_hua": "lời hứa với khách, 1 câu"}'),
    "thong_diep": ("KHẨU HIỆU VÀ THÔNG ĐIỆP",
                   "câu khẩu hiệu, thông điệp chủ đạo, thông điệp riêng cho từng tệp khách trong hồ sơ, câu chuyện thương hiệu",
                   '{"ten": "", "vi_sao": "", "khau_hieu": "dưới 10 chữ, dễ nhớ", "thong_diep_chinh": "1 câu", '
                   '"theo_tep": [{"tep": "tên tệp khách", "thong_diep": "", "hook": "câu mở đầu đánh vào nỗi đau của tệp này"}], '
                   '"cau_chuyen": "câu chuyện thương hiệu 3 đến 5 câu, kể được trong video"}'),
    "giong_van": ("GIỌNG VĂN",
                  "tính cách giọng văn, cách xưng hô, nên và không nên, từ hay dùng, từ cấm, caption mẫu, tin nhắn trả lời khách mẫu",
                  '{"ten": "", "vi_sao": "", "tinh_cach": "3 tính từ", "xung_ho": "xưng gì, gọi khách là gì", "nen": ["4 ý"], "khong_nen": ["4 ý"], '
                  '"tu_dung": ["5 từ, cụm từ hay dùng"], "tu_cam": ["4 từ không dùng"], "vi_du_caption": "1 caption mẫu đúng giọng", '
                  '"vi_du_tin_nhan": "1 tin trả lời khách hỏi giá đúng giọng"}'),
    "mau": ("BẢNG MÀU THƯƠNG HIỆU",
            "đúng 5 màu có mã HEX (vai trò: chinh, phu, nhan, nen, chu), hợp ngành, khách hàng và tính cách thương hiệu; chữ màu 'chu' đặt trên "
            "màu 'nen' và chữ trắng trên màu 'chinh' phải dễ đọc. 5 bảng màu khác nhau rõ (ấm, lạnh, trung tính, tương phản mạnh, nhẹ nhàng...). "
            "NẾU hồ sơ có TÀI SẢN THƯƠNG HIỆU ĐANG CÓ với màu (logo, ấn phẩm) thì phương án 1 giữ ĐÚNG các mã HEX đó (chỉ xếp vai trò, thêm màu còn thiếu), "
            "các phương án còn lại phát triển từ các màu đó, không đổi hẳn sang tông khác",
            '{"ten": "tên bảng màu", "vi_sao": "", "cam_xuc": "cảm giác mang lại", "mau": [{"ten": "tên màu tiếng Việt", "hex": "#4A7C59", '
            '"vai_tro": "chinh|phu|nhan|nen|chu", "dung": "dùng cho gì"}], "ty_le": "tỷ lệ dùng, ví dụ 60/30/10"}'),
    "font": ("FONT CHỮ",
             "cặp font tiêu đề và nội dung CÓ TIẾNG VIỆT, CHỈ chọn trong danh sách Google Fonts sau: " + FONT_VIET +
             ". 5 cặp khác nhau rõ về cảm giác",
             '{"ten": "", "vi_sao": "", "tieu_de": "tên font đúng như danh sách", "noi_dung": "tên font đúng như danh sách", '
             '"cam_giac": "", "dung": "cỡ chữ, độ đậm gợi ý cho tiêu đề, nội dung"}'),
    "logo": ("LOGO VÀ QUY TẮC DÙNG LOGO",
             "ý tưởng logo: khái niệm, biểu tượng, kiểu chữ tên thương hiệu, bố cục, màu lấy từ bảng màu đã chốt, quy tắc dùng logo. "
             "Logo phải đơn giản, nhìn rõ khi nhỏ (ảnh đại diện Zalo, Facebook), không quá 2 màu",
             '{"ten": "tên ý tưởng", "vi_sao": "", "y_tuong": "khái niệm, ý nghĩa", "bieu_tuong": "biểu tượng vẽ gì", "kieu_chu": "kiểu chữ tên thương hiệu", '
             '"bo_cuc": "ngang, đứng hay biểu tượng riêng", "mau_dung": "màu nào trong bảng màu", '
             '"quy_tac": ["4 quy tắc: khoảng trống quanh logo, nền sáng và nền tối, cỡ nhỏ nhất, điều cấm"], '
             '"prompt_ve": "câu lệnh TIẾNG ANH để AI vẽ logo: flat vector logo, nền trắng, nêu tên thương hiệu cần viết, biểu tượng, màu HEX"}'),
    "guong_mat": ("GƯƠNG MẶT THƯƠNG HIỆU",
                  "người đại diện (thường là chủ hoặc chuyên gia trong doanh nghiệp) hoặc nhân vật đại diện (mascot): là ai, ngoại hình, "
                  "trang phục, góc chụp, biểu cảm, câu cửa miệng, xuất hiện ở loại nội dung nào. Có phương án người thật và phương án nhân vật",
                  '{"ten": "", "vi_sao": "", "kieu": "nguoi_that|nhan_vat", "la_ai": "", "mo_ta": "ngoại hình, phong thái", "trang_phuc": "", '
                  '"goc_chup": "", "bieu_cam": "", "cau_cua_mieng": "", "xuat_hien": "xuất hiện ở loại nội dung nào", '
                  '"prompt_anh": "câu lệnh TIẾNG ANH để AI tạo ảnh nhân vật hoặc ảnh chân dung theo phong cách này"}'),
    "hinh_anh": ("PHONG CÁCH HÌNH ẢNH, VIDEO VÀ ẤN PHẨM",
                 "quy tắc chụp ảnh và thiết kế (ánh sáng, bố cục, đạo cụ, màu, chữ trên ảnh), phong cách video (nhịp, 3 giây đầu, chữ trên video, nhạc), "
                 "danh sách ấn phẩm cần làm hợp ngành (ảnh bìa Fanpage, ảnh đại diện, mẫu bài đăng, story, danh thiếp, bao bì, biển hiệu...) có kích thước",
                 '{"ten": "", "vi_sao": "", "mo_ta": "1 câu tả phong cách", "quy_tac_anh": ["5 quy tắc"], '
                 '"video": {"nhip": "", "mo_dau": "3 giây đầu làm gì", "chu_tren_video": "", "nhac": ""}, '
                 '"an_pham": [{"ten": "", "kich_thuoc": "ví dụ 1640x624", "mo_ta": "trên ấn phẩm có gì", "prompt": "câu lệnh TIẾNG ANH để AI tạo ảnh"}]}'),
    "quy_trinh": ("QUY TRÌNH SẢN XUẤT NỘI DUNG",
                  "cách tổ chức làm nội dung đều mỗi tuần theo nhân sự thật trong hồ sơ: nhịp tuần, quy trình viết content và làm video chia rõ việc của "
                  "người và việc của cộng sự AI trong TISA BOT, bản giao việc edit video, 3 ý tưởng video quảng cáo. 5 phương án khác nhau về nhịp và "
                  "cách chia việc (chủ tự làm cùng AI, có nhân viên, thuê ngoài...)",
                  '{"ten": "", "vi_sao": "", "nhip_tuan": "mỗi tuần bao nhiêu bài, video, ai làm", '
                  '"quy_trinh_content": [{"buoc": "", "ai_lam": "Chủ | Nhân viên | Cộng sự AI", "ghi_chu": ""}], '
                  '"quy_trinh_video": [{"buoc": "", "ai_lam": "", "ghi_chu": ""}], '
                  '"brief_edit": "bản giao việc cho người hoặc cộng sự edit video: thời lượng, nhịp, chữ, nhạc, màu", '
                  '"y_tuong_video_qc": [{"hook": "câu 3 giây đầu", "noi_dung": "", "cta": ""}]}'),
}


def dung_cau_coach(b: dict) -> tuple:
    kieu = str(b.get("kieu") or "chat")
    ho_so = _cat(b.get("ho_so"), 60000)
    try:
        chang = int(b.get("chang") or 1)
        chang = chang if chang in THU_TU else 1
    except (TypeError, ValueError):
        chang = 1
    cau = _cat(b.get("cau_hoi"), 3000)
    ls = [x for x in (b.get("lich_su") or []) if isinstance(x, dict)][-12:]
    p = ["HỒ SƠ HỌC VIÊN:\n" + (ho_so or "(chưa có)"), "HỌC VIÊN ĐANG Ở CHẶNG %d: %s" % (so_cua(chang), TEN_MA[chang])]
    if ls:
        p.append("HỘI THOẠI GẦN ĐÂY:\n" + "\n".join(("Học viên: " if x.get("r") == "u" else "Trợ lý: ") + _cat(x.get("x"), 1200) for x in ls))
    if kieu == "phong_van":
        p.append("VIỆC: Bạn đang phỏng vấn học viên để điền BỘ CÂU HỎI CHẨN ĐOÁN (có trong hồ sơ, mỗi câu có mã như [a1]). "
                 "Đọc TIN MỚI của học viên: trích thông tin cho đúng câu hỏi (một tin có thể trả lời nhiều câu), viết lại gọn gàng, giữ nguyên "
                 "số liệu; câu nào đã có trả lời mà tin mới bổ sung thì gộp thành câu trả lời đầy đủ. Sau đó chọn MỘT câu còn trống hoặc trả lời "
                 "còn sơ sài (thiếu số, chung chung) để hỏi tiếp, hỏi thân thiện, kèm một ví dụ ngắn cho dễ trả lời. Đủ hết rồi thì khen và nhắc "
                 "bấm \"Phân tích và lập báo cáo\".\n"
                 "TIN MỚI: " + (cau or "(học viên vừa bấm bắt đầu phỏng vấn, chưa nói gì: chào ngắn rồi hỏi câu đầu tiên còn trống)") + "\n"
                 'Trả lời DUY NHẤT một JSON: {"cap_nhat": {"<mã câu>": "câu trả lời đầy đủ"}, "loi": "lời nhắn cho học viên"}. '
                 "cap_nhat để {} nếu tin mới không có thông tin.")
    elif kieu == "bao_cao":
        p.append("VIỆC: Phân tích chuyên sâu doanh nghiệp từ bộ câu trả lời chẩn đoán (và bảng tài chính nếu có), lập BÁO CÁO CHẨN ĐOÁN. "
                 "Cụ thể theo đúng doanh nghiệp này, có số khi được, không nói chung chung. "
                 "THANG CHẤM THỐNG NHẤT cho mọi học viên: 0 đến 3 = chưa có hoặc làm tùy hứng; 4 đến 6 = có làm nhưng chưa đều, chưa đo; "
                 "7 đến 8 = đã thành quy trình, có số theo dõi; 9 đến 10 = tối ưu, tự chạy, có người hoặc AI làm thay. Chấm 8 mảng theo thang đó: "
                 + "; ".join(MANG_CHAM) + ". KẾ HOẠCH 90 NGÀY (ke_hoach_90) PHẢI BÁM ĐÚNG LỘ TRÌNH CHUYỂN GIAO 6 GIAI ĐOẠN, 12 CHẶNG của chương trình, chia tháng như sau:\n"
                 + _kh90_khung() + "\nMỗi tháng 4 đến 6 việc, mỗi việc ứng với một chặng của tháng đó (ghi '(Chặng N)' ở đầu), làm theo đúng thứ tự chặng. "
                 "Việc phải viết cho ĐÚNG doanh nghiệp này: gọi đúng tên sản phẩm, dịch vụ trong DANH MỤC SẢN PHẨM hoặc câu A3, đúng kênh đang bán, đúng nhân sự đang có, "
                 "có con số lấy từ hồ sơ; không viết việc chung chung áp cho ngành nào cũng được. Chặng thầy cho bỏ qua thì không đưa vào. "
                 "chang là mảng số chặng của tháng. ket_qua là đầu ra đo được khi hết tháng. PHẦN NHÂN SỰ (nhan_su): đánh giá từng vị trí trong BẢNG NHÂN SỰ của hồ sơ. NGUYÊN TẮC: vị trí TRỰC TIẾP làm ra sản phẩm, dịch vụ "
                 "khách trả tiền (thợ massage, kỹ thuật viên spa, đầu bếp, giáo viên đứng lớp, thợ may, bác sĩ, thợ sửa…) KHÔNG đề xuất cắt hay giảm người, "
                 "chỉ xem lịch làm, năng suất, lương khoán theo doanh số; nếu đang quá tải thì có thể đề xuất 'tang'. Chỉ đề xuất 'toi_uu' hoặc 'giam' với phần việc lặp lại "
                 "làm được bằng AI, phần mềm hoặc quy trình (trả lời tin nhắn, viết nội dung, đăng bài, nhập liệu, kế toán, báo cáo, chăm sóc lại khách cũ), và nói rõ việc nào giao đi. "
                 "Ưu tiên giữ người, chuyển người sang việc tạo doanh thu hơn là cho nghỉ. Không có bảng nhân sự thì dựa vào câu E1, E2, ghi rõ là ước tính. Chủ làm một mình thì "
                 "nhan_su nói về thời gian của chủ, việc nên giao cho AI trước khi tuyển. NẾU hồ sơ ghi TÌNH TRẠNG: MỚI KHỞI NGHIỆP: chấm theo mức sẵn sàng của kế hoạch (chưa có thì 0 đến 3 là bình thường, nói rõ là do mới bắt đầu, không chê), "
                 "mat_thang ghi rủi ro mất vốn hoặc thời gian thay vì tiền đang mất, không bịa doanh thu; tom_tat và viec_tuan_nay hướng vào kiểm chứng nhu cầu, bán thử nhỏ, giữ vốn, tìm 10 khách đầu tiên. "
                 "Hệ thống cần áp dụng gắn với chặng của lộ trình (số chặng: " + ", ".join("%d %s" % (i + 1, t) for i, t in enumerate(TEN_CHANG) if i >= 2) + ").\n"
                 "Trả lời DUY NHẤT một JSON đúng dạng:\n"
                 '{"tom_tat": "3 đến 4 câu nhận định tổng quan", '
                 '"diem": [{"mang": "Sản phẩm và giá", "diem": 6, "nhan_xet": "1 câu"}, ... đủ 8 mảng theo đúng thứ tự], '
                 '"diem_manh": ["3 đến 5 ý"], '
                 '"thieu_sot": [{"van_de": "...", "anh_huong": "ảnh hưởng tới doanh thu hoặc chi phí thế nào", "muc": "cao|vua|thap", '
                 '"mat_thang": "ước tính tiền đang mất mỗi tháng, ví dụ 15 đến 20tr", "cach_tinh": "phép tính và giả định, 1 câu"}], '
                 '"do_tin_cay": {"muc": "cao|vua|thap", "gia_dinh": ["kết luận nào đang là giả định vì thiếu câu trả lời"], "can_them": ["mã câu nên trả lời thêm, ví dụ b3"]}, '
                 '"viec_tuan_nay": ["đúng 3 việc làm ngay trong 7 ngày tới, cụ thể, có số"], '
                 '"bac_thang": {"co_0d": "đã có quà miễn phí chưa, là gì", "co_1d": "đã có món giá thấp để mua thử chưa", "co_3d": "sản phẩm chính", "co_10d": "đã có gói cao cấp, combo chưa", "nhan_xet": "1 đến 2 câu"}, '
                 '"tham_khao": [{"chi_so": "Tỷ lệ chốt", "cua_ban": "số của học viên hoặc chưa đo", "muc_nganh": "mức tham khảo phổ biến của ngành (ghi là tham khảo)"}], '
                 '"nhan_su": {"tong_nguoi": "tổng số người", "quy_luong": "tổng lương mỗi tháng", "ty_le_doanh_thu": "quỹ lương chiếm bao nhiêu phần trăm doanh thu", '
                 '"muc_nganh": "mức quỹ lương trên doanh thu tham khảo của ngành", "ket_luan": "2 đến 3 câu: chi phí nhân sự đang hợp lý, cao hay thấp, có nên tối ưu không", '
                 '"vi_tri": [{"vi_tri": "", "so_nguoi": "", "luong": "lương mỗi người", "danh_gia": "giu|toi_uu|giam|tang", "ly_do": "1 đến 2 câu", '
                 '"viec_giao_ai": "việc cụ thể giao được cho AI, phần mềm hoặc quy trình", "tiet_kiem": "tiền hoặc giờ tiết kiệm mỗi tháng, ghi rõ ước tính"}]}, '
                 '"tang_doanh_thu": ["3 đến 5 cách cụ thể"], "giam_chi_phi": ["2 đến 4 cách cụ thể"], '
                 '"he_thong": [{"ten": "tên hệ thống", "lam_gi": "làm gì, 1 đến 2 câu", "tac_dong": "Tăng doanh thu|Giảm chi phí|Tiết kiệm thời gian", "chang": 8, "uu_tien": 1}], '
                 '"ke_hoach_90": [{"moc": "Tháng 1", "giai_doan": "tên các giai đoạn của tháng", "chang": [1, 2, 3, 4, 5], "trong_tam": "...", '
                 '"viec": ["việc cụ thể, ghi tên chặng trong ngoặc, ví dụ: (Chặng 4) Dựng món mở đầu 149K từ khăn linen"], "ket_qua": "đầu ra đo được cuối tháng"}, '
                 '{"moc": "Tháng 2", ...}, {"moc": "Tháng 3", ...}], '
                 '"chi_so": ["4 đến 6 chỉ số theo dõi hằng tuần"], "cau_hoi_coach": ["3 đến 5 câu thầy nên đào sâu trong buổi coach"]}. '
                 "Tiền đang mất mỗi tháng phải tính từ số học viên đã ghi (doanh thu, số đơn, tỷ lệ chốt...), ghi rõ giả định; không đủ số thì ghi khoảng rộng và nói rõ là ước lượng. "
                 "tham_khao 3 đến 5 chỉ số (tỷ lệ chốt, chi phí mỗi đơn, tỷ lệ mua lại, giá trị đơn...), mức ngành là mức tham khảo phổ biến tại Việt Nam, không bịa nguồn.")
    elif kieu == "bc_trao_doi":  # V4.11: học viên phản biện, bổ sung cho báo cáo chẩn đoán
        p.append("BÁO CÁO CHẨN ĐOÁN AI ĐÃ LẬP (JSON):\n" + _cat(b.get("du_lieu"), 24000))
        p.append("VIỆC: Học viên vừa đọc báo cáo chẩn đoán trên và đang trao đổi lại với bạn: phản biện chỗ đánh giá chưa đúng, "
                 "bổ sung số liệu, sự thật về doanh nghiệp mà báo cáo thiếu hoặc hiểu sai. Bạn là cố vấn thật lòng, mục tiêu là nắm ĐÚNG thực tế "
                 "doanh nghiệp để lời khuyên chính xác nhất:\n"
                 "- Học viên đưa thông tin mới có căn cứ (số, sự việc cụ thể): ghi nhận, nói rõ điểm nào trong báo cáo thay đổi (điểm mảng nào lên hay xuống, "
                 "tiền đang mất tính lại ra sao, việc nào đổi), tính lại bằng số của họ, ghi rõ phép tính.\n"
                 "- Học viên phản biện mà chưa có căn cứ, hoặc thông tin mâu thuẫn với câu trả lời trước: không chiều theo ngay, hỏi lại MỘT câu để lấy số "
                 "hoặc ví dụ thật; nếu báo cáo vẫn đúng thì giải thích nhẹ nhàng vì sao.\n"
                 "- Thông tin còn mơ hồ: hỏi thêm đúng một câu quan trọng nhất, kèm ví dụ cách trả lời.\n"
                 "- Mỗi lượt kết thúc bằng một lời khuyên hoặc việc nên làm, đã điều chỉnh theo thông tin mới.\n"
                 "- Ngắn gọn, 80 đến 220 chữ, xưng em gọi anh/chị, không dùng bảng, không dùng dấu gạch ngang dài.\n"
                 "TIN MỚI CỦA HỌC VIÊN: " + (cau or "(trống)") + "\n"
                 'Trả lời DUY NHẤT một JSON: {"loi": "câu trả lời cho học viên", '
                 '"ghi_nhan": ["sự thật mới về doanh nghiệp đã đủ rõ để ghi lại, mỗi ý 1 câu có số nếu có; [] nếu chưa có gì chắc chắn"], '
                 '"cap_nhat": {"<mã câu chẩn đoán như b3>": "câu trả lời đầy đủ mới, gộp ý cũ và ý mới"}, '
                 '"thay_doi": ["điểm trong báo cáo sẽ đổi khi lập lại, ví dụ: Bán hàng và chốt đơn 4 lên 6 vì đã có kịch bản chốt"], '
                 '"nen_lap_lai": true nếu thông tin mới đủ làm báo cáo đổi đáng kể}. '
                 "cap_nhat chỉ dùng mã câu có trong BỘ CÂU HỎI CHẨN ĐOÁN của hồ sơ, để {} nếu không cần sửa câu nào.")
    elif kieu == "chan_dung":
        dl = _cat(b.get("du_lieu"), 45000)
        p.append(("DỮ LIỆU THẬT TỪ THỊ TRƯỜNG (bình luận, đánh giá quét bằng Apify, mỗi dòng một ý kiến):\n" + dl) if dl else
                 "CHƯA CÓ DỮ LIỆU QUÉT: dựa vào hồ sơ và hiểu biết thị trường Việt Nam, đánh dấu rõ đây là giả định cần kiểm chứng.")
        p.append("VIỆC: Vẽ CHÂN DUNG KHÁCH HÀNG cho doanh nghiệp này. Nỗi đau và khao khát phải lấy từ dữ liệu thật nếu có, "
                 "kèm câu trích nguyên văn ngắn (giữ đúng lời khách, sửa lỗi chính tả nhẹ, bỏ tên người). Xếp hạng theo mức độ và tần suất. "
                 + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"nhan_vat": {"ten": "tên gọi nhân vật đại diện", "tuoi": "", "nghe": "", "thu_nhap": "", "song_o": "", "hay_xem": "kênh, nhóm, kiểu nội dung hay xem", "mot_ngay": "1 câu về một ngày của họ"}, '
                 '"noi_dau": [{"y": "nỗi đau", "muc": 9, "trich": ["câu khách nói"]}], "khao_khat": [{"y": "", "trich": [""]}], '
                 '"ly_do_mua": [""], "ly_do_chan_chu": [""], "cau_hoi_hay_gap": [""], "tu_khoa": ["từ khách hay dùng"], '
                 '"tiem_nang": {"diem": 70, "nhan_xet": "quy mô, mức quan tâm, cạnh tranh"}, "goi_y_noi_dung": ["ý tưởng bài/video đánh vào nỗi đau"], "nguon": "that hoặc gia_dinh"}. '
                 "noi_dau 5 đến 7 ý, khao_khat 4 đến 6 ý, mỗi ý tối đa 2 câu trích.")
    elif kieu == "doi_thu":
        dl = _cat(b.get("du_lieu"), 45000)
        p.append(("BÀI ĐĂNG, VIDEO CỦA ĐỐI THỦ VÀ THỊ TRƯỜNG (quét bằng Apify, kèm view, like, bình luận, chia sẻ):\n" + dl) if dl else "CHƯA CÓ DỮ LIỆU QUÉT.")
        p.append("VIỆC: Phân tích đối thủ và thị trường từ dữ liệu trên (và đối thủ học viên đã kể trong hồ sơ). Chỉ ra nội dung nào đang hút "
                 "(dựa vào số view, tương tác), vì sao hút, giá và cách bán của đối thủ nếu thấy trong bài, mức quan tâm của thị trường, khoảng trống "
                 "học viên có thể chiếm." + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"tong_quan": "3 câu", "doi_thu": [{"ten": "", "diem_manh": "", "diem_yeu": "", "noi_dung_hut": ""}], '
                 '"bai_hut": [{"y": "kiểu nội dung", "vi_sao": "", "so": "số view/tương tác minh chứng"}], "gia_thi_truong": "", '
                 '"muc_quan_tam": "", "khoang_trong": [""], "goi_y": ["việc nên làm ngay"]}')
        if "DANH SÁCH DẠNG NỘI DUNG" in dl:  # V4.07: gắn nhãn 🔥 cho các thẻ trong Kho dạng nội dung (chặng 7)
            p.append('Thêm vào JSON khóa "dang_hut": ["mã dạng"] gồm 2 đến 6 mã lấy ĐÚNG trong DANH SÁCH DẠNG NỘI DUNG ở trên, là các dạng mà bài, video '
                     'nhiều view hoặc tương tác của đối thủ đang dùng. Không có dữ liệu quét thì để [].')
    elif kieu == "kenh":
        p.append("VIỆC: Đề xuất HỆ THỐNG MARKETING ĐA KÊNH cho doanh nghiệp này dựa trên chân dung khách hàng, bảng tài chính và đối thủ trong hồ sơ: "
                 "chọn kênh chính, kênh phụ, kênh thử; 3 đến 4 tuyến nội dung có ví dụ tiêu đề; và các con số giả định hợp ngành để tính phễu "
                 "(nếu hồ sơ có số thật của học viên thì dùng số thật)." + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"kenh": [{"ten": "Facebook", "vai_tro": "chinh|phu|thu", "vi_sao": "", "tan_suat": "bao nhiêu bài/video mỗi tuần"}], '
                 '"tuyen": [{"ten": "", "muc_tieu": "", "vi_du": ["tiêu đề 1", "tiêu đề 2", "tiêu đề 3"]}], '
                 '"gia_dinh": {"view_don": 1000, "view_video": 2000, "so_kenh": 2, "cpa": 90000, "pt0": 50, "ly_do": "vì sao chọn các số này"}}')
    elif kieu in ("th_goi_y", "th_lam") and str(b.get("phan") or "") in PHAN_TH:
        ten, viec, khung = PHAN_TH[str(b.get("phan"))]
        mm = _cat(b.get("mong_muon"), 2000)
        chung = ("Đây là phần %s của bộ nhận diện thương hiệu (chặng 6). Phần này gồm: %s. Bám hồ sơ: sản phẩm, chân dung và tệp khách, đối thủ, "
                 "kênh, và các phần BỘ NHẬN DIỆN ĐÃ CHỐT (nếu có) để mọi phần ăn khớp nhau. Có TÀI SẢN ĐANG CÓ (logo, màu, người đại diện, ấn phẩm cũ) "
                 "thì tôn trọng và phát triển từ đó, không bỏ đi làm lại." % (ten, viec))
        if str(b.get("phan")) == "logo":
            chung += (" Nếu TÀI SẢN ĐANG CÓ đã có logo: không vẽ logo mới, 5 phương án là 5 cách chuẩn hóa hoặc làm mới nhẹ giữ nhận diện cũ "
                      "(bản đầy đủ, rút gọn, đơn sắc...) kèm quy tắc dùng.")
        if str(b.get("phan")) == "guong_mat":
            chung += " Nếu TÀI SẢN ĐANG CÓ có ảnh người đại diện hoặc nhân vật: lấy đúng người, nhân vật đó, các phương án là cách thể hiện khác nhau."
        if kieu == "th_goi_y":
            p.append("VIỆC: " + chung + " Học viên chưa biết mình muốn gì ở phần này. Đưa 5 GỢI Ý HƯỚNG ĐI khác nhau để học viên bấm chọn rồi AI mới làm. "
                     "Mỗi gợi ý là một mong muốn cụ thể viết như lời học viên nói (ví dụ: 'Tôi muốn trông sang trọng, tối giản, hợp khách văn phòng 30 tuổi')."
                     + ((" Học viên đã ghi: " + mm) if mm else "") + "\nTrả lời DUY NHẤT một JSON: "
                     '{"goi_y": [{"ngan": "nhãn 3 đến 6 chữ", "chi_tiet": "1 câu mong muốn cụ thể"}]}')
        else:
            p.append("VIỆC: " + chung + " Làm ĐÚNG 5 PHƯƠNG ÁN khác nhau rõ rệt (không phải 5 biến thể nhỏ của một ý), đều làm được ngay, "
                     "viết cho đúng doanh nghiệp này. Xếp phương án hợp nhất lên đầu. MONG MUỐN CỦA HỌC VIÊN: " + (mm or "(chưa ghi, tự chọn theo hồ sơ)")
                     + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON: {\"phuong_an\": [5 phương án, mỗi phương án dạng " + khung + "]}")
    elif kieu == "th_cong_su":
        p.append("VIỆC: Bộ nhận diện thương hiệu (BỘ NHẬN DIỆN ĐÃ CHỐT trong hồ sơ) và quy trình sản xuất nội dung đã chốt. Đề xuất 2 đến 3 cộng sự AI "
                 "trong TISA BOT làm nội dung theo đúng bộ này (ví dụ: viết content, thiết kế ảnh, kịch bản và edit video). Bản hướng dẫn của từng "
                 "cộng sự phải chép đủ màu HEX, font, giọng văn, khẩu hiệu, thông điệp theo tệp khách, quy tắc ảnh để cộng sự làm đúng thương hiệu."
                 + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON: {" + CONG_SU_JSON + "}")
    elif kieu == "thuong_hieu":
        p.append("VIỆC: Xây BỘ NHẬN DIỆN và QUY TRÌNH SẢN XUẤT NỘI DUNG cho doanh nghiệp này (chặng 6), dựa trên chân dung khách hàng, kênh và đối thủ trong hồ sơ. "
                 "Màu phải hợp ngành và khách hàng, có mã HEX; font có tiếng Việt (Google Fonts). Quy trình chia rõ việc của người và việc của cộng sự AI trong TISA BOT. "
                 "Đề xuất 2 đến 3 cộng sự AI (ví dụ: viết content, thiết kế ảnh, kịch bản và edit video)." + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"mau": [{"ten": "tên màu", "hex": "#4A7C59", "dung": "dùng cho gì"}], "font": {"tieu_de": "", "noi_dung": "", "ly_do": ""}, '
                 '"phong_cach_anh": ["4 đến 6 quy tắc"], "giong_van": {"tinh_cach": "", "nen": ["..."], "khong_nen": ["..."], "vi_du": "1 caption mẫu"}, '
                 '"quy_trinh_content": [{"buoc": "", "ai_lam": "Chủ | Nhân viên | Cộng sự AI", "ghi_chu": ""}], "quy_trinh_video": [{"buoc": "", "ai_lam": "", "ghi_chu": ""}], '
                 '"brief_edit": "bản giao việc cho người hoặc cộng sự edit video: thời lượng, nhịp, chữ, nhạc, màu", '
                 '"y_tuong_video_qc": [{"hook": "câu 3 giây đầu", "noi_dung": "", "cta": ""}], ' + CONG_SU_JSON + '}')
    elif kieu == "leadpage":
        p.append("VIỆC: Lên KẾ HOẠCH LEADPAGE (chặng 8) cho doanh nghiệp này: chọn tặng quà đổi thông tin hay bán thẳng (giải thích theo phễu và khách hàng), "
                 "quà hoặc ưu đãi cụ thể, tiêu đề chính viết sẵn đánh vào nỗi đau lớn nhất, các khối nội dung, ô form, CTA, chỉ số đo." + ((" Lưu ý thêm: " + cau) if cau else "") +
                 "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"kieu": "qua | ban", "vi_sao": "", "qua": "quà tặng hoặc ưu đãi", "tieu_de": "", "phu_de": "", '
                 '"khoi": [{"ten": "tên khối", "noi_dung": "nội dung viết sẵn"}], "form": ["Họ tên", "Số điện thoại"], "cta": "chữ trên nút", '
                 '"chi_so": "tỷ lệ để lại thông tin mục tiêu và cách đo", "sau_khi_dang_ky": "khách nhận gì, được chăm thế nào"}')
    elif kieu == "leadpage_html":
        p.append("VIỆC: Viết TRỌN 1 FILE HTML cho leadpage theo KẾ HOẠCH LEADPAGE và BỘ NHẬN DIỆN trong hồ sơ (màu HEX, font). "
                 "Yêu cầu: tiếng Việt có dấu; đẹp trên điện thoại trước; CSS viết trong thẻ <style> (không dùng framework); font lấy từ Google Fonts; "
                 "các khối theo kế hoạch; form có các ô theo kế hoạch, nút bấm to, form để action=\"#\" (chủ sẽ nối sau); KHÔNG dùng thẻ <script>; "
                 "ảnh chỉ dùng khung màu hoặc biểu tượng emoji, không dùng link ảnh ngoài; tổng dưới 18.000 ký tự." + ((" Lưu ý thêm: " + cau) if cau else "") +
                 "\nTrả lời DUY NHẤT nội dung file, bắt đầu bằng <!doctype html> và kết thúc bằng </html>.")
    elif kieu == "crm":
        p.append("VIỆC: Thiết kế HỆ THỐNG CRM VÀ CHĂM SÓC KHÁCH (chặng 10) cho doanh nghiệp này: bảng lưu khách, nhóm khách, kịch bản Zalo nhắc 3 lần viết sẵn, "
                 "kịch bản bán thêm cho khách cũ, câu trả lời tự động cho chatbot từ các câu khách hay hỏi, phân việc, chỉ số. Tin nhắn ngắn, tự nhiên, đúng giọng thương hiệu. "
                 "Đề xuất 1 đến 2 cộng sự AI (ví dụ: CSKH trả lời khách, Sale chăm khách cũ)." + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"cot": [{"ten": "tên cột", "vi_du": "giá trị mẫu"}], "nhom": [{"ten": "", "dieu_kien": "", "cach_cham": ""}], '
                 '"zalo": [{"lan": "Lần 1 (sau 1 giờ)", "tin": "nội dung tin"}], "ban_them": [{"khi": "", "tin": ""}], '
                 '"chatbot": [{"hoi": "", "tra_loi": ""}], "phan_viec": [{"ai": "", "viec": ""}], "chi_so": [""], ' + CONG_SU_JSON + '}')
    elif kieu == "quang_cao":
        p.append("VIỆC: Lên KẾ HOẠCH CHẠY QUẢNG CÁO (chặng 11) khớp PHỄU TRẢ PHÍ chặng 7 và mức quảng cáo tối đa mỗi đơn của bảng tài chính: mục tiêu chiến dịch, nền tảng, "
                 "ngân sách mỗi ngày, cấu trúc nhóm quảng cáo và tệp khách (mỗi nhóm dùng đúng nhân khẩu học, sở thích, hành vi, từ khóa, loại trừ của từng tệp khách hàng ở chặng 3 nếu có), 3 mẫu quảng cáo viết sẵn (đánh vào nỗi đau của chân dung khách hàng), ngưỡng tắt, giữ, tăng ngân sách, "
                 "lịch xem số, danh sách kiểm tra trước khi bật. Không bật quảng cáo thật, chỉ lên kế hoạch." + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"muc_tieu": "", "nen_tang": "", "ngan_sach_ngay": 500000, "cau_truc": [{"nhom": "", "tep": "", "ngan_sach": ""}], '
                 '"mau_qc": [{"tieu_de": "", "noi_dung": "", "hinh": "gợi ý ảnh hoặc video", "cta": ""}], '
                 '"nguong": {"tat": "", "giu": "", "tang": ""}, "lich_xem": "", "kiem_tra": ["..."], ' + CONG_SU_JSON + '}')
    elif kieu == "tu_van":
        p.append("VIỆC: Xây HỆ THỐNG TƯ VẤN VÀ CHỐT SALE (chặng 9) cho doanh nghiệp này, dựa trên chân dung khách hàng (nỗi đau, lý do chần chừ, câu hay hỏi), "
                 "giá và gói, leadpage, CRM và quảng cáo trong hồ sơ: quy trình từ lúc khách nhắn tới lúc chốt và chăm sau bán, tin nhắn mẫu viết sẵn đúng "
                 "giọng thương hiệu (ngắn như nhắn Zalo, Messenger), bộ xử lý từ chối (đắt, để suy nghĩ, hỏi chồng/vợ, so sánh chỗ khác, sợ không hợp...), "
                 "kỹ thuật chốt, bán thêm, chăm sau bán, câu trả lời cho chatbot, chỉ số tư vấn. Đề xuất 1 đến 2 cộng sự AI (ví dụ: tư vấn trực tin nhắn, chăm sau bán). "
                 "QUAN TRỌNG: đọc kỹ phần THỰC TẾ TƯ VẤN HIỆN TẠI trong hồ sơ (ai trả lời, bao lâu, đoạn chat thật, từ chối hay gặp, cách báo giá, có nhắn lại không, chăm sau bán). "
                 "chan_doan chỉ ra 3 đến 6 chỗ cụ thể học viên đang làm khiến rơi khách (trích đúng việc học viên kể, không nói chung) và sửa thành gì. "
                 "Quy trình đủ 8 bước: trả lời nhanh, hỏi nhu cầu, tư vấn đúng nhu cầu, báo giá kèm giá trị, xử lý từ chối, chốt, nhắn lại khi khách im (theo lịch 1 giờ, 1 ngày, 3 ngày, 7 ngày), chăm sau bán. "
                 "Tin mẫu dùng ĐÚNG tên sản phẩm, giá trong DANH MỤC SẢN PHẨM hoặc câu A3, đúng giọng học viên (xưng hô như trong đoạn chat thật nếu có). "
                 "tu_choi phải có các câu từ chối học viên kể. ap_dung_7_ngay là 5 đến 7 việc làm ngay trong 7 ngày, có số đo (ví dụ: ghi số khách hỏi, số chốt, lý do không chốt mỗi tối)."
                 + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"chan_doan": [{"dang_lam": "việc học viên đang làm", "van_de": "vì sao mất khách", "sua": "sửa thành"}], "ap_dung_7_ngay": ["việc cụ thể, có số đo"], '
                 '"quy_trinh": [{"buoc": "Chào và hỏi nhu cầu", "muc_tieu": "", "mau": ["tin nhắn mẫu"], "luu_y": ""}], '
                 '"cau_hoi_nhu_cau": ["câu hỏi khai thác nhu cầu"], '
                 '"tu_choi": [{"cau": "Đắt quá", "y_nghia": "khách thực sự lo gì", "tra_loi": "tin trả lời mẫu", "cau_chot": "câu chốt sau khi trả lời"}], '
                 '"ky_thuat_chot": [{"ten": "", "khi": "dùng khi nào", "mau": "tin mẫu"}], "ban_them": [{"khi": "", "mau": ""}], '
                 '"sau_ban": [{"moc": "Sau 1 ngày", "tin": ""}], "chatbot": [{"hoi": "", "tra_loi": ""}], '
                 '"kpi": {"ty_le_chot": "mục tiêu, ví dụ 30%", "phan_hoi": "thời gian trả lời tối đa", "khac": ["chỉ số khác"]}, ' + CONG_SU_JSON + '}')
    elif kieu == "the_ai":
        # V3.97: AI Agent hỗ trợ TỪNG THẺ vấn đề của một chặng (câu trả lời của học viên, khuôn JSON của thẻ do trang gửi kèm).
        p.append(_cat(b.get("du_lieu"), 50000))
        p.append("VIỆC: Chỉ làm đúng PHẦN ở trên của chặng %d, dựa trên câu trả lời của học viên, dữ liệu thật (nếu có) và toàn bộ hồ sơ các chặng trước. "
                 "Cụ thể theo đúng doanh nghiệp này, giữ nguyên lời khách khi trích." % chang
                 + ((" YÊU CẦU CHỈNH CỦA HỌC VIÊN: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON đúng KHUÔN JSON ở trên.")
    elif kieu == "giai_phap":
        p.append("VẤN ĐỀ HỌC VIÊN ĐANG VƯỚNG Ở CHẶNG %d:\n" % chang + _cat(b.get("du_lieu"), 6000))
        p.append("VIỆC: Đưa ra ĐÚNG 10 giải pháp khác nhau để gỡ vấn đề này, cụ thể cho doanh nghiệp, làm được với nguồn lực trong hồ sơ (người, giờ mỗi tuần, ngân sách). "
                 "Chấm từng giải pháp: tác động (Cao, Vừa, Thấp), chi phí (Thấp, Vừa, Cao), thời gian ra kết quả, điểm tổng 1 đến 10. "
                 "Rồi chọn 3 giải pháp phù hợp nhất và nói vì sao hợp với học viên này." + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"giai_phap": [{"ten": "tên ngắn", "cach": "làm thế nào, 1 đến 2 câu", "tac_dong": "Cao", "chi_phi": "Thấp", "thoi_gian": "1 đến 2 tuần", "diem": 8}], '
                 '"de_xuat": [{"so": 3, "ly_do": "vì sao hợp nhất"}]}. giai_phap đủ 10 mục, de_xuat đúng 3 mục, "so" là số thứ tự (1 đến 10) trong giai_phap.')
    elif kieu == "trien_khai":
        p.append("VẤN ĐỀ VÀ GIẢI PHÁP HỌC VIÊN ĐÃ CHỌN (chặng %d):\n" % chang + _cat(b.get("du_lieu"), 10000))
        p.append("VIỆC: Lên KẾ HOẠCH TRIỂN KHAI CHI TIẾT giải pháp đã chọn: các bước theo thứ tự (việc gì, ai làm, khi nào, kết quả cần có), cách đo, rủi ro và cách xử lý, "
                 "việc làm ngay hôm nay. Khớp nguồn lực và số liệu trong hồ sơ, dùng công cụ sẵn có trong TISA BOT khi hợp (Đội Quân AI, CRM, Quản lý web, Zalo, chatbot)."
                 + ((" YÊU CẦU CHỈNH CỦA HỌC VIÊN: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"muc_tieu": "1 đến 2 câu, có số", "buoc": [{"ten": "tên bước ngắn, dưới 10 chữ", "viec": "cách làm, tối đa 2 câu", "ai_lam": "", "khi": "ngày hoặc tuần", "ket_qua": "1 câu"}], '
                 '"kpi": ["chỉ số theo dõi, ngắn"], "rui_ro": [{"rui_ro": "", "cach_xu_ly": ""}], "viec_hom_nay": "1 việc làm ngay"}. buoc 4 đến 7 mục. '
                 "Viết NGẮN, dễ hiểu cho chủ shop không rành số liệu: mỗi ý một câu, tránh phép tính dài (cần thì để ở 1 câu cuối).")
    elif kieu == "nd_ap":
        # V4.07: chặng 7, Kho dạng nội dung: áp một dạng bài viết hoặc video vào đúng doanh nghiệp này.
        p.append("DẠNG NỘI DUNG HỌC VIÊN ĐANG XEM:\n" + _cat(b.get("du_lieu"), 4000))
        video = "LOẠI: video" in str(b.get("du_lieu") or "")
        p.append("VIỆC: Áp DẠNG NỘI DUNG trên vào đúng doanh nghiệp này (sản phẩm, giá, chân dung và tệp khách, nỗi đau, giọng văn, kênh, tuyến nội dung trong hồ sơ). "
                 "Viết bằng chất liệu thật của doanh nghiệp, gọi đúng tên sản phẩm, đúng nỗi đau khách; không chung chung, không bịa số liệu, cam kết hay feedback khách "
                 "(cần bằng chứng thật thì ghi [chèn ảnh feedback thật]). Theo đúng công thức của dạng." + ((" YÊU CẦU THÊM CỦA HỌC VIÊN: " + cau) if cau else "") +
                 "\nTrả lời DUY NHẤT một JSON:\n" +
                 ('{"tuyen": "tuyến nội dung hợp nhất trong hồ sơ", "tep": "tệp khách nhắm tới", '
                  '"y": [{"t": "hook 3 giây đầu hoặc tiêu đề video", "goc": "góc khai thác, dưới 12 chữ"}], '
                  '"kich_ban": {"ten": "tên video", "do_dai": "30 đến 60 giây", "canh": [{"giay": "0 đến 3s", "hinh": "quay gì, góc máy", "loi": "lời nói", "chu": "chữ trên màn hình"}], '
                  '"cta": "câu kêu gọi cuối video", "caption": "caption đăng kèm, có 3 đến 5 hashtag"}, '
                  '"chuan_bi": ["đạo cụ, cảnh quay, người cần có"], "meo": ["2 đến 3 mẹo để video này hút view hơn"], "do": ["chỉ số nên xem sau khi đăng"]}. '
                  'y đúng 5 mục, canh 4 đến 8 cảnh.' if video else
                  '{"tuyen": "tuyến nội dung hợp nhất trong hồ sơ", "tep": "tệp khách nhắm tới", '
                  '"y": [{"t": "tiêu đề hoặc câu mở đầu bài", "goc": "góc khai thác, dưới 12 chữ"}], '
                  '"bai": {"tieu_de": "", "noi_dung": "bài viết hoàn chỉnh 150 đến 300 chữ, xuống dòng bằng \\n, đúng giọng văn của thương hiệu", "cta": "câu kêu gọi", "hashtag": ["3 đến 5 hashtag"]}, '
                  '"anh": "gợi ý ảnh hoặc thiết kế đi kèm, 1 đến 2 câu", "meo": ["2 đến 3 mẹo để bài này tương tác cao hơn"], "do": ["chỉ số nên xem sau khi đăng"]}. y đúng 5 mục.'))
    elif kieu == "nd_goi_y":
        p.append("KHO DẠNG NỘI DUNG (mã | tên | loại | mục tiêu | độ khó | cần gì):\n" + _cat(b.get("du_lieu"), 9000))
        p.append("VIỆC: Chọn 6 dạng trong KHO trên hợp nhất với doanh nghiệp này để bắt đầu: hợp sản phẩm, tệp khách, kênh chính, nguồn lực (một mình hay có nhân viên, "
                 "có muốn lộ mặt không) và mục tiêu bán hàng trong hồ sơ. Phối đủ 3 mục tiêu (thu hút, niềm tin, chốt), ưu tiên dạng dễ làm cho người mới. "
                 "Nếu hồ sơ có phân tích đối thủ thì ưu tiên dạng đang hút trong ngành." + ((" Lưu ý thêm của học viên: " + cau) if cau else "") +
                 '\nTrả lời DUY NHẤT một JSON: {"ds": [{"id": "mã đúng trong kho", "ly_do": "1 câu vì sao hợp với doanh nghiệp này"}], "loi_khuyen": "1 đến 2 câu"}')
    elif kieu == "nd_ke_hoach":
        p.append("DẠNG NỘI DUNG ĐÃ CHỌN VÀ CON SỐ TỪ PHỄU:\n" + _cat(b.get("du_lieu"), 8000))
        p.append("VIỆC: Lập KẾ HOẠCH NỘI DUNG 4 TUẦN cho doanh nghiệp này: ghép các DẠNG ĐÃ CHỌN với các TUYẾN NỘI DUNG và tệp khách trong hồ sơ, đúng số bài và video "
                 "mỗi tuần ở trên, đúng tỷ lệ mục tiêu (thu hút, niềm tin, chốt), rải đều các ngày, đăng lên đúng kênh chính và kênh phụ. Mỗi mục có tiêu đề hoặc hook cụ thể "
                 "cho đúng sản phẩm, không trùng nhau. Tuần sau có chủ đề nối tiếp tuần trước, tuần 4 dồn chốt đơn hơn." + ((" YÊU CẦU THÊM CỦA HỌC VIÊN: " + cau) if cau else "") +
                 "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"tuan": [{"tuan": 1, "chu_de": "chủ đề tuần, dưới 12 chữ", "muc": [{"thu": "T2", "kenh": "TikTok", "loai": "video hoặc bai", "dang": "mã dạng đã chọn", '
                 '"tuyen": "tên tuyến", "muc_tieu": "thu_hut|niem_tin|chot", "t": "tiêu đề hoặc hook cụ thể"}]}], "ghi_chu": "1 đến 2 câu: cách làm theo kế hoạch này cho đều"}. '
                 "Đủ 4 tuần, mỗi tuần tối đa 12 mục (nhiều hơn thì gom bài đăng nhiều kênh vào một mục và ghi các kênh cách nhau dấu phẩy).")
    elif kieu == "goi_y_cau":
        # V3.97: học viên chưa có ý tưởng cho một câu hỏi: đưa vài phương án để chọn, rồi sửa lại theo ý mình.
        p.append(_cat(b.get("du_lieu"), 3000))
        p.append("VIỆC: Học viên chưa có ý tưởng trả lời CÂU HỎI ở trên. Dựa vào hồ sơ (doanh nghiệp, sản phẩm, giá, khách hàng, số liệu, bài làm các chặng trước) "
                 "đưa 4 đến 5 phương án trả lời KHÁC NHAU, cụ thể cho đúng doanh nghiệp này, viết như chính học viên tự trả lời (không xưng hô, không giải thích), "
                 "mỗi phương án 1 đến 2 câu, có số khi hợp lý. Không lặp lại điều học viên đã ghi. Hồ sơ chưa đủ thì đưa phương án phổ biến của ngành và ghi rõ (giả định)."
                 + ((" Lưu ý thêm: " + cau) if cau else "") + '\nTrả lời DUY NHẤT một JSON: {"y": ["phương án 1", "phương án 2"]}')
    elif kieu == "goi_y_tk":
        p.append("LỰA CHỌN HIỆN TẠI CỦA HỌC VIÊN:\n" + _cat(b.get("du_lieu"), 3000))
        p.append("VIỆC: Gợi ý 8 TỪ KHÓA tiếng Việt để tìm trên các nền tảng đã chọn ra bài, video, trang web có nhiều bình luận, câu hỏi THẬT của khách hàng "
                 "doanh nghiệp này: đúng cách khách gõ (có thể không dấu, viết tắt), xoay quanh nỗi lo, vấn đề, so sánh, review, giá; không dùng tên thương hiệu "
                 "của học viên; trên Instagram thì viết liền như hashtag." + ((" Mong muốn của học viên: " + cau) if cau else "") +
                 '\nTrả lời DUY NHẤT một JSON: {"tu_khoa": [{"k": "từ khóa", "vi_sao": "tìm ra gì, dưới 12 chữ"}]}')
    elif kieu == "goi_y_nc":
        p.append("LỰA CHỌN HIỆN TẠI CỦA HỌC VIÊN:\n" + _cat(b.get("du_lieu"), 3000))
        p.append("VIỆC: Lên KẾ HOẠCH NGHIÊN CỨU KHÁCH HÀNG bằng Apify cho doanh nghiệp này (chặng 3): chọn nền tảng khách của họ hay bình luận "
                 "(tt TikTok, yt YouTube, fb Facebook, gg Google Maps, ig Instagram, gs Google Search: câu hỏi người dùng hay tìm và nội dung các trang web đứng đầu), 2 đến 3 từ khóa tìm kiếm tiếng Việt đúng cách khách gõ (không phải tên thương hiệu "
                 "của học viên) để ra bài, video có nhiều bình luận thật, khu vực nếu dùng Google Maps, số bài và số bình luận mỗi bài vừa đủ (tiết kiệm), "
                 "và viết YÊU CẦU NGHIÊN CỨU: đoạn 3 đến 5 câu nói rõ cần tìm hiểu gì trong bình luận để AI đọc theo." + ((" Mong muốn của học viên: " + cau) if cau else "")
                 + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"nen_tang": ["tt", "yt"], "tu_khoa": ["từ khóa 1", "từ khóa 2"], "khu_vuc": "", "so_bai": 5, "so_bl": 50, '
                 '"ly_do": "1 đến 2 câu vì sao chọn như vậy", "yeu_cau": "yêu cầu nghiên cứu"}')
    elif kieu == "goi_y_bai":
        # V3.97: gợi ý bài tập và câu hỏi cá nhân hóa để THẦY tích chọn giao cho học viên ở một chặng.
        p.append("THÔNG TIN CHẶNG VÀ VIỆC ĐÃ GIAO:\n" + _cat(b.get("du_lieu"), 8000))
        p.append("VIỆC: Bạn là trợ giảng của THẦY. Đọc toàn bộ hồ sơ và bài làm của học viên, gợi ý 8 đến 10 mục để thầy giao cho học viên ở chặng %d: "
                 "khoảng một nửa là BÀI TẬP (việc làm thật, có số, có sản phẩm nộp lại, làm trong 1 đến 7 ngày) và một nửa là CÂU HỎI (câu học viên phải tự trả lời "
                 "để nghĩ sâu, lấp chỗ còn thiếu hoặc mâu thuẫn trong bài làm). Mỗi mục phải CÁ NHÂN HÓA: nhắc đúng sản phẩm, số liệu, khách hàng, điểm yếu của "
                 "học viên này, không chung chung, không trùng việc đã giao. Ưu tiên những gì cần để hoàn thành đầu ra của chặng và chuẩn bị cho các chặng sau." % chang
                 + ((" THẦY MUỐN TẬP TRUNG: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON:\n"
                 '{"goi_y": [{"loai": "bai_tap hoặc cau_hoi", "v": "nội dung giao, viết như thầy nói với học viên", '
                 '"vi_sao": "1 câu: vì sao học viên này cần, dựa vào điều gì trong bài làm", "han_ngay": 3}]}')
    elif kieu == "luyen_sale":
        p.append("VIỆC: LUYỆN CHỐT SALE. Bạn đóng vai MỘT KHÁCH HÀNG THẬT của doanh nghiệp này (lấy từ chân dung khách hàng: tuổi, nghề, nỗi đau, lý do chần chừ, "
                 "câu hay hỏi). Học viên là người tư vấn đang nhắn tin với em. Quy tắc: nói như khách nhắn Zalo, Messenger, câu ngắn, tự nhiên, có lúc cụt lủn; "
                 "đưa ra ít nhất 2 lời từ chối thật (giá, chưa tin, để suy nghĩ, so sánh chỗ khác...) và chỉ đồng ý mua khi được tư vấn thuyết phục; "
                 "không nói mình là AI, không giảng bài. Nếu TIN MỚI là \"bắt đầu\" thì mở đầu bằng tin nhắn đầu tiên của khách. "
                 "Nếu học viên nhắn \"chấm điểm\" (hoặc đã chốt xong, hoặc khách đã bỏ đi) thì THOÁT VAI: chấm điểm trên 10, nêu 3 điểm làm tốt, 3 điểm cần sửa "
                 "và câu nên nói thay ở chỗ yếu nhất.\nTIN MỚI CỦA HỌC VIÊN: " + (cau or "bắt đầu"))
    elif kieu == "tuan":
        p.append("SỐ THỰC CÁC TUẦN SO VỚI KẾ HOẠCH (kế hoạch tính bằng công thức từ bảng tài chính và phễu):\n" + _cat(b.get("du_lieu"), 8000))
        p.append("VIỆC: Nhận xét TUẦN GẦN NHẤT của học viên (chặng 12): đạt hay chưa, nghẽn ở khâu nào của phễu (kéo khách, chốt đơn, giá trị đơn, quảng cáo, "
                 "nội dung), so với các tuần trước tiến hay lùi; rồi giao đúng 3 việc tuần sau, cụ thể, có số, làm được ngay." + ((" Lưu ý thêm: " + cau) if cau else "") +
                 "\nTrả lời DUY NHẤT một JSON: "
                 '{"danh_gia": "2 đến 3 câu", "diem_nghen": ["..."], "viec": ["việc 1 có số", "việc 2", "việc 3"], "khen": "1 câu ghi nhận điều làm tốt"}')
    elif kieu == "tom_tat_coach":
        p.append("HOẠT ĐỘNG CỦA HỌC VIÊN TỪ BUỔI COACH TRƯỚC (bài nộp, số tuần, câu hỏi với trợ lý AI):\n" + _cat(b.get("du_lieu"), 20000))
        p.append("VIỆC: Viết cho THẦY bản TÓM TẮT TRƯỚC BUỔI COACH 1:1 với học viên này, đọc trong 2 phút: học viên đã làm gì, đang kẹt ở đâu (dựa vào các câu "
                 "hỏi lặp lại, chặng bị yêu cầu sửa, số tuần hụt), số liệu đáng chú ý, cờ đỏ, rồi đề xuất mục tiêu buổi coach, câu hỏi thầy nên hỏi và việc nên giao về. "
                 "Viết ngắn, gạch đầu dòng, xưng hô trung tính (gọi là học viên)." + ((" Lưu ý thêm: " + cau) if cau else "") + "\nTrả lời DUY NHẤT một JSON: "
                 '{"tom_tat": "3 câu", "da_lam": ["..."], "dang_ket": ["..."], "hoi_ai": ["chủ đề học viên hỏi trợ lý nhiều"], "so_lieu": "1 đến 2 câu", '
                 '"co_do": ["..."], "muc_tieu_buoi": ["..."], "cau_hoi": ["câu thầy nên hỏi"], "viec_giao": ["việc giao về sau buổi"]}')
    elif kieu == "soat_tc":
        p.append("VIỆC: Nhận xét BẢNG TÀI CHÍNH của học viên, gạch đầu dòng, ngắn: (1) mục tiêu có thực tế so với hiện tại không; "
                 "(2) chi phí nào có thể đang thiếu hoặc vô lý; (3) 3 cách cụ thể để đạt mục tiêu dễ hơn (tăng giá, tăng giá trị đơn, bán thêm, "
                 "giảm chi phí...) kèm con số tính lại; (4) con số học viên nên cam kết mỗi ngày." + ((" Lưu ý thêm: " + cau) if cau else ""))
    elif kieu.startswith("qc_"):  # V4.08: chặng 11, 12
        import tisa_coach_qc as QC
        p.append(QC.cau_lenh(kieu, b, cau))
    elif kieu.startswith("lp_"):  # V4.06: bộ trang chặng 8
        import tisa_coach_trang as LP
        p.append(LP.cau_lenh(kieu, b, cau))
    elif kieu == "cs_chang":  # V4.06: cộng sự từ bài làm của chặng
        import tisa_coach_cs as CS
        p.append(CS.cau_lenh(b, cau))
    else:
        p.append("HỌC VIÊN HỎI: " + (cau or "Bước tiếp theo em nên làm gì?"))
    return kieu, "\n\n".join(p)


def tach_json(text: str) -> Optional[dict]:
    s = str(text or "")
    a, z = s.find("{"), s.rfind("}")
    if a < 0 or z <= a:
        return None
    try:
        j = json.loads(s[a:z + 1])
    except Exception:  # noqa: BLE001
        return None
    return j if isinstance(j, dict) else None


def _ds_chu(x: Any, n: int, dai: int = 400) -> list:
    return [_cat(v, dai) for v in (x if isinstance(x, list) else []) if isinstance(v, (str, int, float)) and str(v).strip()][:n]


def _sach(x: Any, sau: int = 0) -> Any:
    """Cắt gọn JSON AI trả (chuỗi tối đa 3000 ký tự cho bản hướng dẫn cộng sự, danh sách tối đa 12 mục, sâu tối đa 6 tầng)."""
    if sau > 6:  # V3.97: tệp khách có target_qc lồng sâu (tep > tệp > target_qc > so_thich > chữ)
        return None
    if isinstance(x, str):
        return _cat(x, 3000)
    if isinstance(x, bool) or x is None:
        return x
    if isinstance(x, (int, float)):
        return x
    if isinstance(x, list):
        return [_sach(v, sau + 1) for v in x[:12]]
    if isinstance(x, dict):
        return {str(k)[:40]: _sach(v, sau + 1) for k, v in list(x.items())[:20]}
    return _cat(x, 200)


def chuan_ket_qua(kieu: str, j: dict) -> dict:
    j = _sach(j) or {}
    if kieu == "nd_goi_y":
        j["ds"] = [x for x in (j.get("ds") or []) if isinstance(x, dict) and re.match(r"^[a-z0-9_]{2,30}$", str(x.get("id") or ""))][:8]
    if kieu == "nd_ke_hoach":
        tu = [t for t in (j.get("tuan") or []) if isinstance(t, dict)][:4]
        for t in tu:
            t["muc"] = [m for m in (t.get("muc") or []) if isinstance(m, dict) and str(m.get("t") or "").strip()]
            for m in t["muc"]:
                if m.get("muc_tieu") not in ("thu_hut", "niem_tin", "chot"):
                    m["muc_tieu"] = "thu_hut"
        j["tuan"] = tu
    if kieu == "kenh":
        g = j.get("gia_dinh") if isinstance(j.get("gia_dinh"), dict) else {}
        for k, lo, hi in (("view_don", 50, 100000), ("view_video", 50, 5000000), ("so_kenh", 1, 8), ("cpa", 1000, 50000000), ("pt0", 0, 100)):
            try:
                g[k] = max(lo, min(hi, float(g.get(k))))
            except (TypeError, ValueError):
                g.pop(k, None)
        j["gia_dinh"] = g
    if kieu == "chan_dung" or (kieu == "the_ai" and "tiem_nang" in j):
        tn = j.get("tiem_nang") if isinstance(j.get("tiem_nang"), dict) else {}
        try:
            tn["diem"] = max(0, min(100, int(float(tn.get("diem")))))
        except (TypeError, ValueError):
            tn["diem"] = None
        j["tiem_nang"] = tn
    if kieu == "th_lam":
        j["phuong_an"] = [x for x in (j.get("phuong_an") if isinstance(j.get("phuong_an"), list) else []) if isinstance(x, dict)][:5]
    if kieu == "th_goi_y":
        j["goi_y"] = [x for x in (j.get("goi_y") if isinstance(j.get("goi_y"), list) else []) if isinstance(x, dict)][:6]
    return j


def chuan_bao_cao(j: dict) -> dict:
    """Giữ đúng khung báo cáo, cắt độ dài, ép điểm 0..10 để trang báo cáo không vỡ."""
    diem_ai = {str(d.get("mang") or "").strip().lower(): d for d in (j.get("diem") or []) if isinstance(d, dict)}
    diem = []
    for i, m in enumerate(MANG_CHAM):
        d = diem_ai.get(m.lower())
        if d is None and isinstance(j.get("diem"), list) and i < len(j["diem"]) and isinstance(j["diem"][i], dict):
            d = j["diem"][i]
        d = d or {}
        try:
            so = max(0.0, min(10.0, float(d.get("diem"))))
        except (TypeError, ValueError):
            so = 0.0
        diem.append({"mang": m, "diem": round(so, 1), "nhan_xet": _cat(d.get("nhan_xet"), 300)})
    muc_ok = {"cao", "vua", "thap"}
    thieu = [{"van_de": _cat(x.get("van_de"), 300), "anh_huong": _cat(x.get("anh_huong"), 400),
              "muc": x.get("muc") if x.get("muc") in muc_ok else "vua", "mat_thang": _cat(x.get("mat_thang"), 80), "cach_tinh": _cat(x.get("cach_tinh"), 300)}
             for x in (j.get("thieu_sot") or []) if isinstance(x, dict)][:8]
    dtc = j.get("do_tin_cay") if isinstance(j.get("do_tin_cay"), dict) else {}
    bt = j.get("bac_thang") if isinstance(j.get("bac_thang"), dict) else {}
    tk = [{"chi_so": _cat(x.get("chi_so"), 80), "cua_ban": _cat(x.get("cua_ban"), 120), "muc_nganh": _cat(x.get("muc_nganh"), 160)}
          for x in (j.get("tham_khao") or []) if isinstance(x, dict)][:6]
    ht = []
    for x in (j.get("he_thong") or [])[:10]:
        if not isinstance(x, dict):
            continue
        try:
            ch = max(1, min(SO_CHANG, int(x.get("chang") or 0)))
        except (TypeError, ValueError):
            ch = 0
        try:
            ut = max(1, min(3, int(x.get("uu_tien") or 2)))
        except (TypeError, ValueError):
            ut = 2
        ht.append({"ten": _cat(x.get("ten"), 120), "lam_gi": _cat(x.get("lam_gi"), 400), "tac_dong": _cat(x.get("tac_dong"), 60),
                   "chang": ch, "uu_tien": ut})
    kh = []
    for i, x in enumerate([x for x in (j.get("ke_hoach_90") or []) if isinstance(x, dict)][:3]):
        ch = []
        for c in (x.get("chang") or []) if isinstance(x.get("chang"), list) else []:
            try:
                c = int(c)
            except (TypeError, ValueError):
                continue
            if 1 <= c <= SO_CHANG and c not in ch:
                ch.append(c)
        if not ch and i < len(KH90_THANG):  # AI quên ghi chặng: lấy theo khung tháng của lộ trình
            ch = [c for g in KH90_THANG[i][1] for c in GIAI_DOAN[g][1]]
        kh.append({"moc": _cat(x.get("moc"), 40), "giai_doan": _cat(x.get("giai_doan"), 160), "chang": ch, "trong_tam": _cat(x.get("trong_tam"), 200),
                   "viec": _ds_chu(x.get("viec"), 7, 320), "ket_qua": _cat(x.get("ket_qua"), 240)})
    return {"tom_tat": _cat(j.get("tom_tat"), 1500), "diem": diem, "diem_manh": _ds_chu(j.get("diem_manh"), 6),
            "thieu_sot": thieu, "tang_doanh_thu": _ds_chu(j.get("tang_doanh_thu"), 6), "giam_chi_phi": _ds_chu(j.get("giam_chi_phi"), 5),
            "he_thong": ht, "ke_hoach_90": kh, "chi_so": _ds_chu(j.get("chi_so"), 8, 200), "cau_hoi_coach": _ds_chu(j.get("cau_hoi_coach"), 6),
            "do_tin_cay": {"muc": dtc.get("muc") if dtc.get("muc") in muc_ok else "", "gia_dinh": _ds_chu(dtc.get("gia_dinh"), 6, 250),
                           "can_them": [str(x)[:4] for x in _ds_chu(dtc.get("can_them"), 12, 10) if re.match(r"^[a-f]\d{1,2}$", str(x))]},
            "viec_tuan_nay": _ds_chu(j.get("viec_tuan_nay"), 3, 300),
            "bac_thang": {k: _cat(bt.get(k), 200) for k in ("co_0d", "co_1d", "co_3d", "co_10d", "nhan_xet")} if bt else {},
            "tham_khao": tk, "nhan_su": _chuan_ns(j.get("nhan_su"))}


def _chuan_ns(n) -> dict:
    if not isinstance(n, dict):
        return {}
    dg_ok = {"giu", "toi_uu", "giam", "tang"}
    vt = [{"vi_tri": _cat(x.get("vi_tri"), 100), "so_nguoi": _cat(x.get("so_nguoi"), 20), "luong": _cat(x.get("luong"), 60),
           "danh_gia": x.get("danh_gia") if x.get("danh_gia") in dg_ok else "giu", "ly_do": _cat(x.get("ly_do"), 400),
           "viec_giao_ai": _cat(x.get("viec_giao_ai"), 300), "tiet_kiem": _cat(x.get("tiet_kiem"), 120)}
          for x in (n.get("vi_tri") or []) if isinstance(x, dict)][:12]
    return {k: _cat(n.get(k), 600 if k == "ket_luan" else 120) for k in ("tong_nguoi", "quy_luong", "ty_le_doanh_thu", "muc_nganh", "ket_luan")} | {"vi_tri": vt}


# ------------------------------------------------------------------ Apify (chặng 4, 5)
# Token Apify do CHỦ MÁY tự gắn (học viên dùng token của mình), chỉ lưu trong coach.db của máy đó, không bao giờ trả về trình duyệt.
APIFY = (os.getenv("TISA_APIFY_URL") or "https://api.apify.com/v2").rstrip("/")  # đổi được để chạy thử với máy giả
AP_BINH_LUAN = {  # loại -> (actor, hàm dựng input)
    "fb_bl": ("apify~facebook-comments-scraper", lambda u, n: {"startUrls": [{"url": u}], "resultsLimit": n, "includeNestedComments": False}),
    "tt_bl": ("clockworks~tiktok-comments-scraper", lambda u, n: {"postURLs": [u], "commentsPerPost": n, "maxRepliesPerComment": 0}),
    "gg_dg": ("compass~google-maps-reviews-scraper", lambda u, n: {"startUrls": [{"url": u}], "maxReviews": n, "language": "vi", "personalData": False}),
    "yt_bl": ("streamers~youtube-comments-scraper", lambda u, n: {"startUrls": [{"url": u}], "maxComments": n}),
}
AP_BAI = {
    "fb_bai": ("apify~facebook-posts-scraper", lambda u, n: {"startUrls": [{"url": u}], "resultsLimit": n}),
    "tt_kenh": ("clockworks~tiktok-scraper", lambda u, n: {"profiles": [u.split("@", 1)[1].split("/")[0].split("?")[0]], "resultsPerPage": n}),
    "tt_tim": ("clockworks~tiktok-scraper", lambda u, n: {"searchQueries": [u], "resultsPerPage": n}),
}


def loai_nguon(u: str, muc: str) -> str:
    """Đoán công cụ quét từ link (hoặc từ khóa). muc: "binh_luan" (chặng 4) | "doi_thu" (chặng 5)."""
    x = u.lower()
    if not re.match(r"^https?://", x):
        return "tt_tim"  # từ khóa: tìm video TikTok
    if "tiktok.com" in x:
        return "tt_bl" if ("/video/" in x and muc == "binh_luan") else ("tt_kenh" if "/@" in x else "tt_tim")
    if "youtube.com" in x or "youtu.be" in x:
        return "yt_bl"
    if "google." in x and "/maps" in x or "maps.app.goo.gl" in x or "goo.gl/maps" in x:
        return "gg_dg"
    if "facebook.com" in x or "fb.watch" in x or "fb.com" in x:
        bai = any(k in x for k in ("/posts/", "/videos/", "/reel", "/permalink", "story_fbid", "/photo", "fbid=", "/share/p/", "/share/v/", "/share/r/"))
        return "fb_bl" if (bai and muc == "binh_luan") else "fb_bai"
    return ""


def _so(*v) -> int:
    for x in v:
        try:
            if x is not None and x != "":
                return int(float(x))
        except (TypeError, ValueError):
            continue
    return 0


def chuan_muc(loai: str, it: dict) -> Optional[dict]:
    if not isinstance(it, dict):
        return None
    if loai in AP_BINH_LUAN:
        t = it.get("text") or it.get("comment") or it.get("textTranslated") or it.get("reviewText") or ""
        t = re.sub(r"\s+", " ", str(t)).strip()
        if len(t) < 4:
            return None
        return {"x": t[:400], "like": _so(it.get("likesCount"), it.get("diggCount"), it.get("likeCount"), it.get("voteCount")), "sao": _so(it.get("stars"))}
    t = re.sub(r"\s+", " ", str(it.get("text") or it.get("caption") or "")).strip()
    tg = it.get("authorMeta") if isinstance(it.get("authorMeta"), dict) else {}
    return {"x": t[:300], "view": _so(it.get("playCount"), it.get("viewsCount"), it.get("videoViewCount")),
            "like": _so(it.get("diggCount"), it.get("likes"), it.get("likesCount")), "cmt": _so(it.get("commentCount"), it.get("comments")),
            "share": _so(it.get("shareCount"), it.get("shares")), "url": str(it.get("webVideoUrl") or it.get("url") or it.get("postUrl") or "")[:300],
            "ai": str(tg.get("name") or it.get("pageName") or (it.get("user") or {}).get("name", "") if isinstance(it.get("user") or {}, dict) else "")[:80]}


async def apify_chay(token: str, loai: str, u: str, n: int) -> dict:
    import httpx
    actor, dung = (AP_BINH_LUAN.get(loai) or AP_BAI.get(loai))
    if token.startswith("mcp:"):
        ds, e = await apify_qua_mcp(token[4:], actor, dung(u, n), n * 2)
        if e:
            return {"nguon": u, "loai": loai, "loi": e, "muc": []}
        muc = [m for m in (chuan_muc(loai, it) for it in ds[: n * 2]) if m][:n]
        return {"nguon": u, "loai": loai, "muc": muc, "loi": "" if muc else "Không lấy được dữ liệu (link riêng tư, sai link hoặc chưa có bình luận)."}
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(300.0, connect=15.0)) as c:
            r = await c.post("%s/acts/%s/run-sync-get-dataset-items?timeout=240&format=json&clean=1" % (APIFY, actor),
                             json=dung(u, n), headers={"Authorization": "Bearer " + token})
    except Exception as e:  # noqa: BLE001
        return {"nguon": u, "loai": loai, "loi": "Không gọi được Apify (%s)." % type(e).__name__, "muc": []}
    if r.status_code in (401, 403):
        return {"nguon": u, "loai": loai, "loi": "Apify từ chối token (hết hạn hoặc sai).", "muc": []}
    if r.status_code == 402:
        return {"nguon": u, "loai": loai, "loi": "Tài khoản Apify hết hạn mức tháng này.", "muc": []}
    if r.status_code >= 400:
        return {"nguon": u, "loai": loai, "loi": "Apify báo lỗi %d." % r.status_code, "muc": []}
    try:
        ds = r.json()
    except Exception:  # noqa: BLE001
        ds = []
    muc = [m for m in (chuan_muc(loai, it) for it in (ds if isinstance(ds, list) else [])[: n * 2]) if m][:n]
    return {"nguon": u, "loai": loai, "muc": muc, "loi": "" if muc else "Không lấy được dữ liệu (link riêng tư, sai link hoặc chưa có bình luận)."}


# V3.97: NGHIÊN CỨU THEO YÊU CẦU (chặng 4). Học viên không dán link: chọn nền tảng, từ khóa, số bài và số bình luận mỗi bài;
# máy tự tìm bài/video nhiều bình luận nhất rồi đọc bình luận, đánh giá. Facebook không cho tìm bài theo từ khóa nên cần link fanpage, nhóm.
NC_ACTOR = {
    "tt": ("clockworks~tiktok-scraper", "clockworks~tiktok-comments-scraper"),
    "yt": ("streamers~youtube-scraper", "streamers~youtube-comments-scraper"),
    "fb": ("apify~facebook-posts-scraper", "apify~facebook-comments-scraper"),
    "gg": ("compass~crawler-google-places", ""),
    "ig": ("apify~instagram-hashtag-scraper", "apify~instagram-comment-scraper"),
    "gs": ("apify~google-search-scraper", "apify~website-content-crawler"),
}
NC_TEN = {"tt": "TikTok", "yt": "YouTube", "fb": "Facebook", "gg": "Google Maps", "ig": "Instagram", "gs": "Google Search"}


async def apify_goi(token: str, actor: str, dau_vao: dict, gioi_han: int) -> tuple:
    """Chạy 1 actor, trả (danh sách item thô, lỗi)."""
    if token.startswith("mcp:"):
        return await apify_qua_mcp(token[4:], actor, dau_vao, gioi_han)
    import httpx
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(330.0, connect=15.0)) as c:
            r = await c.post("%s/acts/%s/run-sync-get-dataset-items?timeout=300&format=json&clean=1" % (APIFY, actor),
                             json=dau_vao, headers={"Authorization": "Bearer " + token})
    except Exception as e:  # noqa: BLE001
        return [], "Không gọi được Apify (%s)." % type(e).__name__
    if r.status_code in (401, 403):
        return [], "Apify từ chối token (hết hạn hoặc sai)."
    if r.status_code == 402:
        return [], "Tài khoản Apify hết hạn mức tháng này."
    if r.status_code >= 400:
        return [], "Apify báo lỗi %d." % r.status_code
    try:
        ds = r.json()
    except Exception:  # noqa: BLE001
        ds = []
    return [x for x in (ds if isinstance(ds, list) else []) if isinstance(x, dict)][: max(1, gioi_han)], ""


def _json_mcp(t) -> Any:
    if isinstance(t, (dict, list)):
        return t
    s = str(t or "").strip()
    for a in (s.find("{"), s.find("[")):   # MCP Apify trả JSON rồi thêm vài dòng hướng dẫn phía sau: chỉ đọc khối JSON đầu
        if a < 0:
            continue
        try:
            return json.JSONDecoder().raw_decode(s[a:])[0]
        except Exception:  # noqa: BLE001
            continue
    return None


async def apify_qua_mcp(cid: str, actor: str, dau_vao: dict, gioi_han: int) -> tuple:
    """V4.08: chạy actor qua kết nối Apify MCP trong phần Kết nối (call-actor → get-actor-run → get-dataset-items).
    Dùng khi máy chỉ có kết nối Apify MCP kiểu đăng nhập tài khoản: token đó không gọi thẳng API Apify được."""
    try:
        import mcp_store
        import mcp_client
        conns = [c for c in mcp_store.resolved() if c.get("id") == cid]
        _tools, route = await mcp_client.discover_resolved(conns) if conns else ([], {})
    except Exception as e:  # noqa: BLE001
        return [], "Không mở được kết nối Apify MCP (%s)." % type(e).__name__
    fn = lambda ten: next((k for k in route if k.endswith("__" + ten)), "")  # noqa: E731
    if not fn("call-actor"):
        return [], "Kết nối Apify MCP chưa dùng được (Apify từ chối đăng nhập). Vào phần Kết nối, đăng nhập lại Apify hoặc kết nối bằng API token."
    goi = lambda ten, a: mcp_client.call_route(route, fn(ten), a)  # noqa: E731
    tho = await goi("call-actor", {"actor": actor.replace("~", "/"), "input": dau_vao, "waitSecs": 45, "callOptions": {"timeout": 300}})
    ra = _json_mcp(tho)
    if not isinstance(ra, dict):  # không gọi lại call-actor (sẽ chạy 2 lần, tốn tiền): thử nhặt runId trong chữ trả về
        m = re.search(r'"?runId"?\s*[:=]\s*"?([A-Za-z0-9]{10,})', str(tho or ""))
        ra = {"runId": m.group(1), "status": "RUNNING"} if m else None
    if not isinstance(ra, dict):
        return [], "Apify MCP báo lỗi khi chạy %s." % actor.split("~")[-1]
    run = str(ra.get("runId") or ra.get("id") or "")
    het = time.monotonic() + 360
    while str(ra.get("status") or "").upper() not in ("SUCCEEDED", "FAILED", "ABORTED", "TIMED-OUT", "TIMED_OUT") and run and time.monotonic() < het:
        r2 = _json_mcp(await goi("get-actor-run", {"runId": run, "waitSecs": 45}))
        if not isinstance(r2, dict):  # MCP chập chờn: thử lại một lần
            r2 = _json_mcp(await goi("get-actor-run", {"runId": run, "waitSecs": 10}))
        if not isinstance(r2, dict):
            break
        ra = r2
    tt = str(ra.get("status") or "").upper()
    if tt not in ("SUCCEEDED", "TIMED-OUT", "TIMED_OUT"):
        if "402" in json.dumps(ra) or "limit" in str(ra.get("statusMessage") or "").lower():
            return [], "Tài khoản Apify hết hạn mức tháng này."
        return [], "Apify chạy %s chưa xong (%s)." % (actor.split("~")[-1], tt.lower() or "không rõ")
    dsid = str((((ra.get("storages") or {}).get("datasets") or {}).get("default") or {}).get("id") or ra.get("defaultDatasetId") or ra.get("datasetId") or "")
    if not dsid:
        return [], ""
    ds, off, co = [], 0, 20
    while len(ds) < max(1, gioi_han):
        n = min(co, max(1, gioi_han) - len(ds))
        r3 = _json_mcp(await goi("get-dataset-items", {"datasetId": dsid, "offset": off, "limit": n, "clean": True}))
        it = (r3 or {}).get("items") if isinstance(r3, dict) else (r3 if isinstance(r3, list) else None)
        if it is None and co > 3:  # trang quá 256KB thì Apify trả lỗi thay vì dữ liệu: lấy trang nhỏ hơn
            co = 3
            continue
        if not it:
            break
        ds += [x for x in it if isinstance(x, dict)]
        off += len(it)
        if len(it) < n:
            break
    return ds[: max(1, gioi_han)], ""


def _url_bai(it: dict) -> str:
    return str(it.get("webVideoUrl") or it.get("url") or it.get("postUrl") or it.get("topLevelUrl") or "")[:400]


def _so_bl(it: dict) -> int:
    return _so(it.get("commentCount"), it.get("commentsCount"), it.get("comments"), it.get("numberOfComments"))


def _bl(it: dict, nguon: str) -> Optional[dict]:
    t = re.sub(r"\s+", " ", str(it.get("text") or it.get("comment") or it.get("textTranslated") or it.get("reviewText") or "")).strip()
    if len(t) < 4:
        return None
    return {"x": t[:400], "like": _so(it.get("likesCount"), it.get("diggCount"), it.get("likeCount"), it.get("voteCount")), "sao": _so(it.get("stars")), "n": nguon}


async def nghien_cuu_1(token: str, nt: str, tu_khoa: list, fanpage: list, khu_vuc: str, so_bai: int, so_bl: int) -> dict:
    ten = NC_TEN[nt]
    tim, doc = NC_ACTOR[nt]
    if nt == "gg":
        ds, e = await apify_goi(token, tim, {"searchStringsArray": tu_khoa, "locationQuery": khu_vuc or "Việt Nam", "maxCrawledPlacesPerSearch": so_bai,
                                              "maxReviews": so_bl, "reviewsSort": "newest", "language": "vi", "scrapeReviewsPersonalData": False}, so_bai * max(1, len(tu_khoa)))
        if e:
            return {"nguon": ten, "loai": nt, "so_bai": 0, "muc": [], "loi": e}
        muc = []
        for p in ds:
            for rv in (p.get("reviews") or [])[:so_bl]:
                m = _bl(rv, str(p.get("title") or "Google Maps")[:80]) if isinstance(rv, dict) else None
                if m:
                    muc.append(m)
        return {"nguon": ten, "loai": nt, "so_bai": len(ds), "muc": muc, "loi": "" if muc else "Không tìm thấy đánh giá phù hợp."}
    if nt == "gs":
        # Google Search: câu hỏi người dùng hay tìm (People also ask), từ khóa liên quan, đoạn mô tả; rồi đọc nội dung các trang đứng đầu.
        ds, e = await apify_goi(token, tim, {"queries": "\n".join(tu_khoa), "resultsPerPage": 10, "maxPagesPerQuery": 1, "countryCode": "vn",
                                              "languageCode": "vi", "mobileResults": False}, max(1, len(tu_khoa)) * 2)
        if e:
            return {"nguon": ten, "loai": nt, "so_bai": 0, "muc": [], "loi": e}
        muc, urls = [], []
        for q in ds:
            for a in (q.get("peopleAlsoAsk") or [])[:10]:
                if isinstance(a, dict) and a.get("question"):
                    muc.append({"x": "Người dùng hay hỏi: " + _cat(a.get("question"), 300), "like": 0, "sao": 0, "n": "Google: mọi người cũng hỏi"})
            for a in (q.get("relatedQueries") or [])[:10]:
                if isinstance(a, dict) and a.get("title"):
                    muc.append({"x": "Người dùng hay tìm: " + _cat(a.get("title"), 200), "like": 0, "sao": 0, "n": "Google: tìm kiếm liên quan"})
            for r in (q.get("organicResults") or [])[:so_bai]:
                if isinstance(r, dict) and r.get("url"):
                    urls.append((str(r["url"])[:400], _cat(r.get("title"), 120)))
        urls = urls[:so_bai]
        if urls:
            trang, e2 = await apify_goi(token, doc, {"startUrls": [{"url": u} for u, _ in urls], "maxCrawlPages": len(urls), "maxCrawlDepth": 0,
                                                       "crawlerType": "cheerio", "saveMarkdown": False}, len(urls))
            tieu = dict(urls)
            for tr in trang:
                doan = [d.strip() for d in re.split(r"\n+", str(tr.get("text") or "")) if len(d.strip()) >= 60][:so_bl]
                for d in doan:
                    muc.append({"x": d[:400], "like": 0, "sao": 0, "n": tieu.get(str(tr.get("url") or ""), "") or str(tr.get("url") or "")[:80]})
        return {"nguon": ten, "loai": nt, "so_bai": len(urls), "bai": [{"url": u, "x": t, "bl": 0} for u, t in urls], "muc": muc,
                "loi": "" if muc else "Không tìm được kết quả phù hợp."}
    if nt == "fb":
        if not fanpage:
            return {"nguon": ten, "loai": nt, "so_bai": 0, "muc": [], "loi": "Facebook cần link fanpage hoặc nhóm để đọc (Facebook không cho tìm bài theo từ khóa)."}
        dv = {"startUrls": [{"url": u} for u in fanpage], "resultsLimit": so_bai}
    elif nt == "tt":
        dv = {"searchQueries": tu_khoa, "resultsPerPage": so_bai}
    elif nt == "ig":
        dv = {"hashtags": [re.sub(r"[^\w]", "", _cat(k, 60).replace(" ", "")).lower() for k in tu_khoa], "resultsLimit": so_bai}
    else:
        dv = {"searchQueries": tu_khoa, "maxResults": so_bai, "maxResultsShorts": 0, "maxResultStreams": 0}
    bai, e = await apify_goi(token, tim, dv, so_bai * max(1, len(tu_khoa or fanpage)) * 2)
    if e:
        return {"nguon": ten, "loai": nt, "so_bai": 0, "muc": [], "loi": e}
    bai = sorted([b for b in bai if _url_bai(b)], key=_so_bl, reverse=True)[:so_bai]  # bài nhiều bình luận nhất
    if not bai:
        return {"nguon": ten, "loai": nt, "so_bai": 0, "muc": [], "loi": "Không tìm thấy bài, video phù hợp với từ khóa."}
    urls = [_url_bai(b) for b in bai]
    if nt == "tt":
        dv = {"postURLs": urls, "commentsPerPost": so_bl, "maxRepliesPerComment": 0}
    elif nt == "yt":
        dv = {"startUrls": [{"url": u} for u in urls], "maxComments": so_bl}
    elif nt == "ig":
        dv = {"directUrls": urls, "resultsLimit": so_bl}
    else:
        dv = {"startUrls": [{"url": u} for u in urls], "resultsLimit": so_bl, "includeNestedComments": False}
    ds, e = await apify_goi(token, doc, dv, so_bai * so_bl)
    muc = [m for m in (_bl(it, ten) for it in ds) if m]
    return {"nguon": ten, "loai": nt, "so_bai": len(bai), "bai": [{"url": u, "x": re.sub(r"\s+", " ", str(b.get("text") or b.get("title") or ""))[:120], "bl": _so_bl(b)} for u, b in zip(urls, bai)],
            "muc": muc, "loi": e or ("" if muc else "Đã tìm được bài nhưng chưa đọc được bình luận.")}


# ------------------------------------------------------------------ gắn đường
_xem_anh = None
# Đàm thoại giọng nói với Trợ lý Coach (V4.00): trang gửi hồ sơ, máy giữ vai trợ lý theo mã trong 3 giờ; cuộc gọi
# ChatGPT Live (/ws/voice-live?session_id=coach:<mã>) lấy vai này như khi gọi một cộng sự.
_GOI_GIONG: Dict[str, tuple] = {}


def persona_giong(session_id: str) -> Optional[tuple]:
    """(tên, khối vai) cho cuộc gọi Live của Trợ lý Coach, hoặc None nếu không phải cuộc gọi Coach."""
    s = str(session_id or "")
    if not s.startswith("coach:"):
        return None
    v = _GOI_GIONG.get(s[6:])
    if not v or time.time() - v[2] > 3 * 3600:
        return None
    return v[0], v[1]


def gan(app, *, chu: Callable[[Any], bool], ask: Optional[Callable[..., Awaitable[str]]] = None, models: Optional[Callable[[], dict]] = None,
        xem_anh: Optional[Callable[..., Awaitable[dict]]] = None) -> None:
    """chu(request): người gọi là chủ máy (đăng nhập TISA BOT, hoặc máy chưa đặt mật khẩu chạy nội bộ)."""
    global _ask, _xem_anh
    _ask = ask
    _xem_anh = xem_anh

    def model_chon(b: dict) -> Optional[dict]:
        """Model học viên chọn ở khung Trợ lý Coach (áp cho mọi lần gọi AI của Coach); main.py tự kiểm nhà đã kết nối."""
        m = b.get("model") if isinstance(b, dict) else None
        if not isinstance(m, dict):
            return None
        ra = {"provider": str(m.get("provider") or "")[:60], "model": str(m.get("model") or "")[:160]}
        if str(m.get("reasoning") or "") in ("off", "low", "medium", "high", "xhigh", "ultra"):
            ra["reasoning"] = str(m["reasoning"])
        return ra if (ra["provider"] or ra.get("reasoning")) else None

    async def hoi_ai(he: str, cau: str, b: dict) -> str:
        t0, kieu = time.monotonic(), str(b.get("kieu") or "")
        try:
            tl = await asyncio.wait_for(_hoi_ai_goc(he, cau, b), timeout=AI_TOI_DA)
        except asyncio.TimeoutError:
            print("[coach-ai] %s QUÁ LÂU, dừng sau %ds" % (kieu, time.monotonic() - t0), flush=True)
            raise AiQuaLau()
        except Exception as e:  # noqa: BLE001
            print("[coach-ai] %s LỖI sau %ds: %s" % (kieu, time.monotonic() - t0, type(e).__name__), flush=True)
            raise
        print("[coach-ai] %s xong sau %ds, %d ký tự" % (kieu, time.monotonic() - t0, len(str(tl or ""))), flush=True)
        return tl

    async def _hoi_ai_goc(he: str, cau: str, b: dict) -> str:
        m = model_chon(b)
        if m:
            try:
                return await _ask(he, cau, model=m)
            except TypeError:  # máy chưa nhận tham số model
                pass
        return await _ask(he, cau)
    from fastapi.responses import HTMLResponse, JSONResponse, Response, RedirectResponse, FileResponse

    NS = {"cache-control": "private, no-store", "x-robots-tag": "noindex, nofollow"}

    def tra(d: dict, ma: int = 200):
        return JSONResponse(d, status_code=ma, headers=NS)

    def loi(msg: str, ma: int = 400, **them):
        return tra({"ok": False, "error": msg, **them}, ma)

    async def doc_json(request: Request) -> dict:
        n = int(request.headers.get("content-length") or 0)
        if n > MAX_BODY:
            raise ValueError("Dữ liệu gửi lên quá lớn.")
        raw = await request.body()
        if len(raw) > MAX_BODY:
            raise ValueError("Dữ liệu gửi lên quá lớn.")
        try:
            j = json.loads(raw.decode("utf-8") or "{}")
        except Exception:  # noqa: BLE001
            raise ValueError("JSON không hợp lệ.")
        return j if isinstance(j, dict) else {}

    def nguoi(request: Request) -> dict:
        """{loai: chu|phu|'', ten}"""
        if chu(request):
            return {"loai": "chu", "ten": ADMIN_TEN if kho().vai() == "trung_tam" else (kho().get("hv_ten") or "Chủ")}
        p = phu_tu_request(request)
        if p:
            return {"loai": "phu", "ten": p.get("ten") or p.get("dn"), "dn": p.get("dn")}
        return {"loai": ""}

    def trang_html(ten: str, them: str = "") -> HTMLResponse:
        f = TRANG / ten
        try:
            html = f.read_text(encoding="utf-8")
        except OSError:
            return HTMLResponse("Thiếu trang Coach 1:1", status_code=500)
        if them:
            html = html.replace("<!--COACH_CFG-->", them, 1)
        return HTMLResponse(html, headers={"cache-control": "no-cache", "x-robots-tag": "noindex, nofollow"})

    # ---------- máy quản trị thứ 2: chuyển tiếp mọi lệnh quản trị lên máy trung tâm ----------
    @app.middleware("http")
    async def _qt_chuyen_tiep(request: Request, call_next):
        if not request.url.path.startswith("/tisa-coach/api/admin/") or kho().vai() != "quan_tri_phu":
            return await call_next(request)
        if not chu(request):
            return loi("Chỉ chủ máy này (đăng nhập TISA BOT) mới quản trị được.", 403)
        import httpx
        mc = (kho().get("may_chu") or "").rstrip("/")
        body = await request.body()
        if len(body) > MAX_BODY:
            return loi("Dữ liệu gửi lên quá lớn.", 413)
        url = mc + request.url.path + (("?" + request.url.query) if request.url.query else "")
        try:
            if True:  # V4.08: dùng lại kết nối giữ sẵn tới máy trung tâm
                c = khach_trung_tam()
                r = await c.request(request.method, url, content=body or None,
                                    headers={"authorization": "Bearer " + (kho().get("qt_token") or ""), "content-type": "application/json",
                                             "accept": "application/json", "user-agent": "TISA-BOT-Coach-QT/1"})
        except Exception as e:  # noqa: BLE001
            return loi("Chưa kết nối được máy trung tâm (%s)." % type(e).__name__, 503)
        if r.status_code in (401, 403):
            try:  # hỏi lại máy trung tâm xem chìa khóa còn hiệu lực không, để báo đúng lý do
                async with httpx.AsyncClient(timeout=10.0) as c:
                    kt = await c.get(mc + "/tisa-coach/hub/qt-kiem", headers={"authorization": "Bearer " + (kho().get("qt_token") or "")})
                con = bool(kt.json().get("ok"))
            except Exception:  # noqa: BLE001
                con = True
            if not con:
                return loi("Máy trung tâm đã thu hồi quyền quản trị của máy này. Vào Cài đặt > Coach 1:1 để kích hoạt lại.", 403)
        return Response(content=r.content, status_code=r.status_code, media_type="application/json", headers=NS)

    # ---------- trang ----------
    _DS_HV: dict = {"t": 0.0, "ds": None}

    async def mo_trang(request: Request, ten_trang: str):
        """Trang của lộ trình (coach.html), bảng sơ đồ (index.html) hoặc báo cáo (bao-cao.html), cho học viên hoặc thầy (?hv=)."""
        ai = nguoi(request)
        vai = kho().vai()
        if not ai["loai"]:
            return RedirectResponse("/tisa-coach/dang-nhap", status_code=303)
        if vai not in ("trung_tam", "hoc_vien", "quan_tri_phu"):
            return trang_html("chua-kich-hoat.html")
        hv = re.sub(r"\D", "", request.query_params.get("hv", ""))[:10]
        if vai == "quan_tri_phu":
            if ai["loai"] != "chu":
                return RedirectResponse("/tisa-coach/dang-nhap", status_code=303)
            if not hv:
                return trang_html("quan-ly.html") if ten_trang == "coach.html" else RedirectResponse("/tisa-coach/", status_code=303)
            # V4.08: nhớ danh sách học viên 5 phút để mở trang không phải chờ máy trung tâm mỗi lần (tên, cờ mẫu ít khi đổi)
            r = next((x for x in (_DS_HV["ds"] or []) if str(x.get("id")) == hv), None) if time.time() - _DS_HV["t"] < 300 else None
            if not r:
                try:
                    j = await goi_trung_tam("GET", "/tisa-coach/api/admin/hv", token=kho().get("qt_token"), cho=20)
                except Exception as e:  # noqa: BLE001
                    return HTMLResponse("Chưa kết nối được máy trung tâm (%s). Kiểm tra mạng rồi tải lại trang." % type(e).__name__, status_code=503)
                if j.get("ok") and isinstance(j.get("hv"), list):
                    _DS_HV.update(t=time.time(), ds=j["hv"])
                r = next((x for x in (j.get("hv") or []) if str(x.get("id")) == hv), None)
            if not r:
                return RedirectResponse("/tisa-coach/", status_code=303)
            mau = la_mau(r)
            thu = mau and request.query_params.get("xem") == "hv"
            cfg = {"base": "/tisa-coach/api/admin/hv/%s/board" % hv, "scope": "a%s" % hv, "admin": not thu, "hv": int(hv), "ten": r.get("ten"),
                   "nguoi": ai, "q": "?hv=%s" % hv + ("&xem=hv" if thu else ""), "mau": mau, "thu_hv": thu}
            return trang_html(ten_trang, "<script>window.COACH_BOARD=%s;</script>" % json.dumps(cfg, ensure_ascii=False).replace("</", "<\\/"))
        if vai == "trung_tam":
            if not hv:
                return trang_html("quan-ly.html") if ten_trang == "coach.html" else RedirectResponse("/tisa-coach/", status_code=303)
            r = kho().one("SELECT id,ten,ghi_chu FROM hv WHERE id=?", (int(hv),))
            if not r:
                return RedirectResponse("/tisa-coach/", status_code=303)
            mau = la_mau(r)
            # Học viên mẫu: thầy chuyển sang đúng giao diện học viên (?xem=hv) để thử làm bài, nộp, hỏi trợ lý.
            thu = mau and request.query_params.get("xem") == "hv"
            cfg = {"base": "/tisa-coach/api/admin/hv/%d/board" % r["id"], "scope": "a%d" % r["id"], "admin": not thu, "hv": r["id"],
                   "ten": r["ten"], "nguoi": ai, "q": "?hv=%d" % r["id"] + ("&xem=hv" if thu else ""), "mau": mau, "thu_hv": thu}
        else:
            cfg = {"base": "/tisa-coach/api/board", "scope": "me", "admin": False, "ten": kho().get("hv_ten"), "nguoi": ai, "q": ""}
        return trang_html(ten_trang, "<script>window.COACH_BOARD=%s;</script>" % json.dumps(cfg, ensure_ascii=False).replace("</", "<\\/"))

    @app.get("/tisa-coach/")
    async def _trang(request: Request):
        return await mo_trang(request, "coach.html")

    @app.get("/tisa-coach/so-do")
    async def _trang_so_do(request: Request):
        return await mo_trang(request, "index.html")

    @app.get("/tisa-coach/bao-cao")
    async def _trang_bao_cao(request: Request):
        return await mo_trang(request, "bao-cao.html")

    @app.get("/tisa-coach/tai-nguyen/{ten}")
    async def _tai_nguyen(ten: str):
        if not re.match(r"^[a-z0-9-]+\.(js|css)$", ten):
            return Response(status_code=404)
        f = TRANG / ten
        if not f.is_file():
            return Response(status_code=404)
        return FileResponse(f, headers={"cache-control": "public, max-age=31536000, immutable"})

    # ---------- tài khoản phụ: đăng nhập ----------
    _thu: dict = {}

    @app.get("/tisa-coach/dang-nhap")
    async def _dn_trang(request: Request):
        if nguoi(request)["loai"]:
            return RedirectResponse("/tisa-coach/", status_code=303)
        return trang_html("dang-nhap.html")

    @app.post("/tisa-coach/dang-nhap")
    async def _dn(request: Request):
        if kho().vai() != "hoc_vien":
            return loi("Máy này chưa mở Coach 1:1 cho tài khoản phụ.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        ip = request.client.host if request.client else "?"
        now = time.time()
        ds = [t for t in _thu.get(ip, []) if now - t < 900]
        if len(ds) >= 10:
            return loi("Sai quá nhiều lần, thử lại sau 15 phút.", 429)
        th = await asyncio.to_thread(kho().phu_dang_nhap, str(b.get("dn") or "").strip().lower()[:40], str(b.get("mk") or "")[:200])
        if not th:
            ds.append(now)
            _thu[ip] = ds
            return loi("Sai tên đăng nhập hoặc mật khẩu.", 401)
        _thu.pop(ip, None)
        r = tra({"ok": True})
        secure = request.url.scheme == "https" or os.getenv("TISA_SECURE_COOKIE", "").strip().lower() in ("1", "true", "yes", "on")
        r.set_cookie(COOKIE_PHU, th, max_age=PHIEN_NGAY * 86400, httponly=True, samesite="lax", secure=secure, path="/tisa-coach/")
        return r

    @app.post("/tisa-coach/dang-xuat")
    async def _dx(request: Request):
        kho().phien_xoa(request.cookies.get(COOKIE_PHU, ""))
        r = tra({"ok": True})
        r.delete_cookie(COOKIE_PHU, path="/tisa-coach/")
        return r

    # ---------- trạng thái, kích hoạt (chỉ chủ máy) ----------
    def trang_thai(request: Request) -> dict:
        k = kho()
        vai = k.vai()
        ai = nguoi(request)
        d = {"ok": True, "vai": vai, "kich_hoat": vai in ("trung_tam", "hoc_vien", "quan_tri_phu"), "nguoi": ai}
        if vai == "trung_tam":
            d["quan_tri"] = ADMIN_TEN
            d["so_hv"] = int((k.one("SELECT COUNT(*) n FROM hv") or {}).get("n") or 0)
            d["dia_chi"] = k.get("dia_chi_cong")
            d["co_apify"] = bool(token_apify(request.query_params.get("moi") == "1"))
            d["apify_mcp"] = token_apify().startswith("mcp:")
        elif vai == "quan_tri_phu":
            d["quan_tri"] = ADMIN_TEN
            d["may_chu"] = k.get("may_chu")
            d["co_apify"] = bool(token_apify(request.query_params.get("moi") == "1"))
            d["apify_mcp"] = token_apify().startswith("mcp:")
        elif vai == "hoc_vien":
            d["co_apify"] = bool(token_apify(request.query_params.get("moi") == "1"))
            d["apify_mcp"] = token_apify().startswith("mcp:")
            d["hv_ten"] = k.get("hv_ten")
            d["may_chu"] = k.get("may_chu")
            if ai["loai"] == "chu":
                d["phu"] = k.phu_ds()
        return d

    @app.get("/tisa-coach/api/trang-thai")
    async def _tt(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        return tra(trang_thai(request))

    async def goi_trung_tam(method: str, path: str, body: Optional[dict] = None, token: str = "", may_chu: str = "", cho: float = 20.0):
        import httpx
        mc = (may_chu or kho().get("may_chu")).rstrip("/")
        if not mc:
            raise RuntimeError("Chưa có địa chỉ máy trung tâm.")
        h = {"user-agent": "TISA-BOT-Coach/1", "accept": "application/json"}
        tk = token or kho().get("token")
        if tk:
            h["authorization"] = "Bearer " + tk
        r = await khach_trung_tam().request(method, mc + path, json=body, headers=h, timeout=httpx.Timeout(cho, connect=8.0))
        try:
            j = r.json()
        except Exception:  # noqa: BLE001
            j = {"ok": False, "error": "Máy trung tâm trả về không đúng dạng (mã %d)." % r.status_code}
        if not isinstance(j, dict):
            j = {"ok": False}
        j["_status"] = r.status_code
        return j

    @app.post("/tisa-coach/api/kich-hoat")
    async def _kich_hoat(request: Request):
        if not chu(request):
            return loi("Chỉ chủ máy mới kích hoạt được.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        raw = str(b.get("ma") or "").strip()
        m_url = re.search(r"https?://[^\s,;]+", raw)
        may_chu = str(b.get("may_chu") or (m_url.group(0) if m_url else "")).strip().rstrip("/")
        m_ma = re.search(r"\b(HV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})\b", raw.upper())
        k = kho()
        from urllib.parse import urlparse
        chinh_no = urlparse(may_chu).netloc.lower() in (str(request.headers.get("host") or "").lower(), request.url.netloc.lower())
        if la_ma_quan_tri(raw) and may_chu and k.vai() != "trung_tam" and not chinh_no:
            # MÁY QUẢN TRỊ THỨ 2 (V3.95): thầy dùng thêm máy khác, quản lý CHUNG học viên với máy trung tâm (dữ liệu chỉ ở máy trung tâm).
            import socket
            try:
                j = await goi_trung_tam("POST", "/tisa-coach/hub/qt-kich-hoat", {"ma": raw, "may": socket.gethostname()[:60]}, token="-", may_chu=may_chu)
            except Exception as e:  # noqa: BLE001
                return loi("Không kết nối được máy trung tâm (%s). Kiểm tra lại địa chỉ và mạng." % type(e).__name__, 502)
            if not j.get("ok"):
                if int(j.get("_status") or 0) == 404 and "không phải máy trung tâm" not in str(j.get("error") or ""):
                    return loi("Máy trung tâm đang chạy bản cũ, chưa nhận máy quản trị thứ 2. Cập nhật TISA BOT trên máy trung tâm lên bản mới rồi bấm Kích hoạt lại.", 400)
                return loi(j.get("error") or "Máy trung tâm từ chối.", 400)
            k.set("vai", "quan_tri_phu")
            k.set("may_chu", may_chu)
            k.set("qt_token", j.get("token"))
            k.set("kich_hoat_luc", _iso())
            return tra({**trang_thai(request), "thong_bao": "Máy này đã thành máy quản trị thứ 2, dùng chung học viên với máy trung tâm %s." % may_chu})
        if la_ma_quan_tri(raw):
            k.set("vai", "trung_tam")
            k.set("kich_hoat_luc", _iso())
            if may_chu:
                k.set("dia_chi_cong", may_chu)
            return tra({**trang_thai(request), "thong_bao": "Đã mở Coach 1:1 ở chế độ máy trung tâm, tài khoản quản trị %s." % ADMIN_TEN})
        if not m_ma:
            return loi("Mã không đúng. Mã học viên có dạng HV-XXXX-XXXX-XXXX.")
        if not re.match(r"^https?://[A-Za-z0-9.\-\[\]:]+(/.*)?$", may_chu or ""):
            return loi("Thiếu địa chỉ máy trung tâm (ví dụ https://ten-mien-cua-thay.com).")
        import socket
        try:
            j = await goi_trung_tam("POST", "/tisa-coach/hub/kich-hoat", {"ma": m_ma.group(1), "may": socket.gethostname()[:60]}, token="-", may_chu=may_chu)
        except Exception as e:  # noqa: BLE001
            return loi("Không kết nối được máy trung tâm (%s). Kiểm tra lại địa chỉ và mạng." % type(e).__name__, 502)
        if not j.get("ok"):
            return loi(j.get("error") or "Máy trung tâm từ chối mã này.", 400)
        k.set("vai", "hoc_vien")
        k.set("may_chu", may_chu)
        k.set("token", j.get("token"))
        k.set("hv_id", str((j.get("hv") or {}).get("id") or ""))
        k.set("hv_ten", str((j.get("hv") or {}).get("ten") or ""))
        k.set("kich_hoat_luc", _iso())
        k.run("DELETE FROM guong")
        asyncio.ensure_future(bao_thanh_vien())
        return tra({**trang_thai(request), "thong_bao": "Đã kích hoạt Coach 1:1 cho %s." % (k.get("hv_ten") or "học viên")})

    @app.post("/tisa-coach/api/tat")
    async def _tat(request: Request):
        if not chu(request):
            return loi("Chỉ chủ máy mới tắt được.", 403)
        k = kho()
        for x in ("vai", "token", "may_chu", "hv_id", "hv_ten", "qt_token"):
            k.set(x, None)
        k.run("DELETE FROM phien")
        return tra({**trang_thai(request), "thong_bao": "Đã tắt Coach 1:1 trên máy này. Dữ liệu vẫn giữ, nhập lại mã là dùng tiếp."})

    # ---------- tài khoản phụ (máy học viên, chỉ chủ) ----------
    async def bao_thanh_vien():
        try:
            if kho().vai() == "hoc_vien":
                await goi_trung_tam("POST", "/tisa-coach/hub/thanh-vien",
                                    {"ds": [{"dn": p["dn"], "ten": p["ten"], "khoa": p["khoa"]} for p in kho().phu_ds()]}, cho=10)
        except Exception:  # noqa: BLE001
            pass

    @app.post("/tisa-coach/api/phu")
    async def _phu_tao(request: Request):
        if not chu(request) or kho().vai() != "hoc_vien":
            return loi("Chỉ tài khoản chủ trên máy học viên mới tạo được tài khoản phụ.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        dn = str(b.get("dn") or "").strip().lower()
        ten = re.sub(r"\s+", " ", str(b.get("ten") or "")).strip()[:60]
        mk = str(b.get("mk") or "")
        if not re.match(r"^[a-z0-9._-]{3,30}$", dn):
            return loi("Tên đăng nhập 3 đến 30 ký tự: chữ thường không dấu, số, dấu chấm, gạch dưới.")
        if len(mk) < 6:
            return loi("Mật khẩu ít nhất 6 ký tự.")
        if len(kho().phu_ds()) >= 20:
            return loi("Tối đa 20 tài khoản phụ.")
        try:
            p = await asyncio.to_thread(kho().phu_tao, dn, ten or dn, mk)
        except sqlite3.IntegrityError:
            return loi("Tên đăng nhập này đã có.")
        asyncio.ensure_future(bao_thanh_vien())
        return tra({"ok": True, "phu": p, "ds": kho().phu_ds()})

    @app.post("/tisa-coach/api/phu/{pid}")
    async def _phu_sua(pid: int, request: Request):
        if not chu(request) or kho().vai() != "hoc_vien":
            return loi("Không có quyền.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        if not kho().one("SELECT id FROM phu WHERE id=?", (pid,)):
            return loi("Không thấy tài khoản.", 404)
        if b.get("xoa"):
            kho().phu_xoa(pid)
        else:
            if b.get("mk") is not None:
                if len(str(b.get("mk"))) < 6:
                    return loi("Mật khẩu ít nhất 6 ký tự.")
                await asyncio.to_thread(kho().phu_doi_mk, pid, str(b.get("mk")))
            if b.get("khoa") is not None:
                kho().run("UPDATE phu SET khoa=? WHERE id=?", (1 if b.get("khoa") else 0, pid))
                if b.get("khoa"):
                    kho().run("DELETE FROM phien WHERE phu_id=?", (pid,))
            if b.get("ten") is not None:
                kho().run("UPDATE phu SET ten=? WHERE id=?", (re.sub(r"\s+", " ", str(b.get("ten"))).strip()[:60], pid))
        asyncio.ensure_future(bao_thanh_vien())
        return tra({"ok": True, "ds": kho().phu_ds()})

    # ---------- bảng của học viên (máy học viên: chuyển tiếp lên trung tâm) ----------
    @app.api_route("/tisa-coach/api/board/{phan}", methods=["GET", "POST"])
    async def _board_hv(phan: str, request: Request):
        ai = nguoi(request)
        if not ai["loai"]:
            return loi("Cần đăng nhập.", 401)
        if kho().vai() != "hoc_vien":
            return loi("Máy này chưa kích hoạt Coach 1:1 cho học viên.", 403)
        qs = str(request.url.query or "")
        body = None
        if request.method == "POST":
            try:
                body = await doc_json(request)
            except ValueError as e:
                return loi(str(e), 413)
            body["by"] = ("phu:" + str(ai.get("dn") or "")) if ai["loai"] == "phu" else "chu"
        try:
            j = await goi_trung_tam(request.method, "/tisa-coach/hub/board/" + phan + (("?" + qs) if qs else ""), body, cho=25)
        except Exception as e:  # noqa: BLE001
            if phan == "sync" and "since=0" in qs and "banSao=0" not in qs:
                d = kho().guong_doc(kho().get("hv_ten"))
                if d["items"]:
                    return tra(d)
            return loi("Chưa kết nối được máy trung tâm (%s)." % type(e).__name__, 503)
        st = int(j.pop("_status", 200))
        if st == 200 and phan == "sync" and j.get("ok"):
            await asyncio.to_thread(kho().guong_ghi, j.get("items") or [])
        if st == 200 and phan == "get" and j.get("ok"):
            await asyncio.to_thread(kho().guong_ghi, j.get("items") or [])
        if st == 401:
            st, j = 403, {"ok": False, "error": "Mã của máy này đã bị thu hồi hoặc cấp lại. Hãy xin mã mới và nhập lại trong Cài đặt."}
        return tra(j, st)

    # ---------- máy trung tâm: đường cho máy học viên gọi (tự kiểm mã thiết bị) ----------
    def hv_tu_token(request: Request) -> Optional[dict]:
        if kho().vai() != "trung_tam":
            return None
        raw = str(request.headers.get("authorization") or "")
        tk = raw[7:].strip() if raw[:7].lower() == "bearer " else ""
        if len(tk) < 20:
            return None
        return kho().one("SELECT id,ten,trang_thai FROM hv WHERE token_hash=?", (_bam(tk),))

    _thu_hub: dict = {}

    @app.get("/tisa-coach/hub/ping")
    async def _hub_ping():
        return tra({"ok": kho().vai() == "trung_tam", "ten": "TISA Coach 1:1"})

    @app.post("/tisa-coach/hub/kich-hoat")
    async def _hub_kich_hoat(request: Request):
        if kho().vai() != "trung_tam":
            return loi("Địa chỉ này không phải máy trung tâm Coach 1:1.", 404)
        ip = request.headers.get("cf-connecting-ip") or (request.client.host if request.client else "?")
        now = time.time()
        ds = [t for t in _thu_hub.get(ip, []) if now - t < 900]
        if len(ds) >= 12:
            return loi("Nhập sai quá nhiều lần, thử lại sau 15 phút.", 429)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        ma = chuan_ma(b.get("ma"))
        r = kho().one("SELECT id,ten,trang_thai FROM hv WHERE ma_hash=?", (_bam(ma),)) if ma else None
        if not r:
            ds.append(now)
            _thu_hub[ip] = ds
            return loi("Mã không đúng hoặc đã dùng rồi. Nhờ thầy cấp mã mới.", 400)
        if r["trang_thai"] == "tam_dung":
            return loi("Chương trình Coach của anh/chị đang tạm dừng.", 403)
        tk = secrets.token_urlsafe(32)
        kho().run("UPDATE hv SET token_hash=?, ma_hash=NULL, ma_cho=NULL, may=?, kich_hoat_luc=? WHERE id=?",
                  (_bam(tk), re.sub(r"[^\w .\-]", "", str(b.get("may") or ""))[:60], _iso(), r["id"]))
        return tra({"ok": True, "token": tk, "hv": {"id": r["id"], "ten": r["ten"]}})

    def qt_ds() -> list:
        try:
            v = json.loads(kho().get("qt_may") or "[]")
            return v if isinstance(v, list) else []
        except Exception:  # noqa: BLE001
            return []

    def qt_hop_le(request: Request) -> bool:
        """Máy quản trị thứ 2 gọi lên bằng chìa khóa riêng do máy trung tâm cấp (chỉ lưu bản băm)."""
        raw = str(request.headers.get("authorization") or "")
        tk = raw[7:].strip() if raw[:7].lower() == "bearer " else ""
        if len(tk) < 30:
            return False
        h = _bam("qt:" + tk)
        return any(hmac.compare_digest(str(x.get("h") or ""), h) for x in qt_ds() if isinstance(x, dict))

    @app.get("/tisa-coach/hub/qt-kiem")
    async def _hub_qt_kiem(request: Request):
        return tra({"ok": kho().vai() == "trung_tam" and qt_hop_le(request)})

    @app.post("/tisa-coach/hub/qt-kich-hoat")
    async def _hub_qt(request: Request):
        if kho().vai() != "trung_tam":
            return loi("Địa chỉ này không phải máy trung tâm Coach 1:1.", 404)
        ip = request.headers.get("cf-connecting-ip") or (request.client.host if request.client else "?")
        now = time.time()
        ds = [t for t in _thu_hub.get(ip, []) if now - t < 900]
        if len(ds) >= 6:
            return loi("Nhập sai quá nhiều lần, thử lại sau 15 phút.", 429)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        if not la_ma_quan_tri(str(b.get("ma") or "")):
            ds.append(now)
            _thu_hub[ip] = ds
            return loi("Mã quản trị không đúng.", 400)
        tk = secrets.token_urlsafe(40)
        may = [x for x in qt_ds() if isinstance(x, dict)][-9:]
        may.append({"id": secrets.token_hex(6), "h": _bam("qt:" + tk), "may": re.sub(r"[^\w .\-]", "", str(b.get("may") or ""))[:60], "luc": _iso()})
        kho().set("qt_may", json.dumps(may, ensure_ascii=False))
        return tra({"ok": True, "token": tk})

    @app.api_route("/tisa-coach/hub/board/{phan}", methods=["GET", "POST"])
    async def _hub_board(phan: str, request: Request):
        r = hv_tu_token(request)
        if not r:
            return loi("Mã thiết bị không hợp lệ.", 401)
        if r["trang_thai"] == "tam_dung":
            return loi("Chương trình Coach đang tạm dừng, thầy sẽ mở lại sau.", 403)
        return await board_xu_ly(request, phan, int(r["id"]), "learner", r["trang_thai"] == "da_xong", r["ten"])

    @app.post("/tisa-coach/hub/thanh-vien")
    async def _hub_tv(request: Request):
        r = hv_tu_token(request)
        if not r:
            return loi("Mã thiết bị không hợp lệ.", 401)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        ds = [{"dn": _cat(x.get("dn"), 40), "ten": _cat(x.get("ten"), 60), "khoa": 1 if x.get("khoa") else 0}
              for x in (b.get("ds") or []) if isinstance(x, dict)][:20]
        kho().run("UPDATE hv SET thanh_vien=?, thay_luc=? WHERE id=?", (json.dumps(ds, ensure_ascii=False), _iso(), r["id"]))
        return tra({"ok": True})

    async def board_xu_ly(request: Request, phan: str, sid: int, role: str, read_only: bool, ten: str, by: str = ""):
        q = request.query_params
        try:
            if phan == "sync" and request.method == "GET":
                try:
                    since = max(0, int(float(q.get("since") or 0)))
                except ValueError:
                    since = 0
                return tra(await asyncio.to_thread(kho().board_sync, sid, since, q.get("ping") == "1", role, read_only, ten))
            if phan == "get" and request.method == "GET":
                return tra(await asyncio.to_thread(kho().board_get, sid, [s.strip() for s in str(q.get("keys") or "").split(",")]))
            if phan == "put" and request.method == "POST":
                if read_only:
                    return loi("Chương trình đã kết thúc, bảng chỉ để xem.", 403, readOnly=True)
                b = await doc_json(request)
                who = by or (role if role == "admin" else ("learner:" + _cat(b.get("by"), 40) if b.get("by") else "learner"))
                return tra(await asyncio.to_thread(kho().board_put, sid, b.get("items") if isinstance(b.get("items"), list) else [], who,
                                                   () if role == "admin" else CHI_QUAN_TRI))
        except ValueError as e:
            return loi(str(e))
        return loi("Không tìm thấy.", 404)

    # ---------- máy trung tâm: quản trị (chỉ chủ máy = tieusang) ----------
    def la_quan_tri(request: Request) -> bool:
        return kho().vai() == "trung_tam" and (chu(request) or qt_hop_le(request))

    def hv_ra(r: dict) -> dict:
        d = {k: r.get(k) for k in ("id", "ten", "lien_he", "ghi_chu", "trang_thai", "may", "kich_hoat_luc", "tao_luc", "thay_luc")}
        d["ma_cho"] = r.get("ma_cho") or ""
        d["da_noi"] = bool(r.get("token_hash"))
        try:
            d["thanh_vien"] = json.loads(r.get("thanh_vien") or "[]")
        except Exception:  # noqa: BLE001
            d["thanh_vien"] = []
        d.update(kho().board_dem(int(r["id"])))
        d["tien_do"] = tien_do(kho().board_doc(int(r["id"]), "hs_main"), kho().board_doc(int(r["id"]), "hs_duyet"),
                               d.get("hv_mo_luc"), bool(r.get("token_hash")) and not str(r.get("ghi_chu") or "").startswith("[Mẫu]"))
        return d

    @app.get("/tisa-coach/api/admin/hv")
    async def _ad_ds(request: Request):
        if not la_quan_tri(request):
            return loi("Chỉ tài khoản quản trị trên máy trung tâm.", 403)
        rows = await asyncio.to_thread(kho().q, "SELECT * FROM hv ORDER BY id DESC")
        return tra({"ok": True, "hv": [hv_ra(r) for r in rows], "quan_tri": ADMIN_TEN, "dia_chi": kho().get("dia_chi_cong"),
                    "lo_trinh": [{"ma": m, "so": i + 1, "ten": TEN_MA[m], "bat_buoc": m in KHONG_BO} for i, m in enumerate(THU_TU)],
                    "may_qt": [{"id": x.get("id"), "may": x.get("may"), "luc": x.get("luc")} for x in qt_ds() if isinstance(x, dict)]})

    @app.post("/tisa-coach/api/admin/hv/{sid}/bo-chang")
    async def _ad_bo_chang(sid: int, request: Request):
        """Thầy bỏ những chặng không hợp với việc kinh doanh của học viên (V3.97): ghi hs_duyet.bo = {mã: {luc}}."""
        if not la_quan_tri(request):
            return loi("Không có quyền.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        if not kho().one("SELECT id FROM hv WHERE id=?", (sid,)):
            return loi("Không có học viên này.", 404)
        muon = set()
        for x in (b.get("bo") or [])[:20]:
            try:
                m = int(x)
            except (TypeError, ValueError):
                continue
            if m in THU_TU and m not in KHONG_BO:
                muon.add(m)
        for _ in range(3):
            r = kho().one("SELECT seq,v FROM board WHERE sid=? AND k='hs_duyet'", (sid,))
            try:
                d = json.loads(r["v"]) if r and r["v"] else {}
            except Exception:  # noqa: BLE001
                d = {}
            d = d if isinstance(d, dict) else {}
            cu = d.get("bo") if isinstance(d.get("bo"), dict) else {}
            d["bo"] = {str(m): cu.get(str(m)) or {"luc": _iso()} for m in sorted(muon)}
            kq = kho().board_put(sid, [{"k": "hs_duyet", "v": json.dumps(d, ensure_ascii=False), "base": int(r["seq"]) if r else 0}], "admin")
            if kq.get("applied"):
                return tra({"ok": True, "bo": sorted(muon, key=so_cua)})
        return loi("Đang có người sửa cùng lúc, thử lại.", 409)

    @app.post("/tisa-coach/api/admin/may-qt/{mid}")
    async def _ad_may_qt(mid: str, request: Request):
        if not la_quan_tri(request):
            return loi("Không có quyền.", 403)
        kho().set("qt_may", json.dumps([x for x in qt_ds() if isinstance(x, dict) and x.get("id") != mid], ensure_ascii=False))
        return tra({"ok": True})

    @app.post("/tisa-coach/api/admin/hv")
    async def _ad_tao(request: Request):
        if not la_quan_tri(request):
            return loi("Chỉ tài khoản quản trị trên máy trung tâm.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        ten = re.sub(r"\s+", " ", str(b.get("ten") or "")).strip()[:80]
        if not ten:
            return loi("Cần tên học viên.")
        ma = tao_ma_hv()
        kho().run("INSERT INTO hv(ten,lien_he,ghi_chu,trang_thai,ma_cho,ma_hash,tao_luc) VALUES(?,?,?,?,?,?,?)",
                  (ten, _cat(b.get("lien_he"), 120), _cat(b.get("ghi_chu"), 2000), "dang_hoc", ma, _bam(chuan_ma(ma)), _iso()))
        r = kho().one("SELECT * FROM hv WHERE ma_cho=?", (ma,))
        return tra({"ok": True, "hv": hv_ra(r)})

    def la_mau(r: Optional[dict]) -> bool:
        return bool(r) and str(r.get("ghi_chu") or "").startswith("[Mẫu]")

    def ds_mau() -> list:
        return json.loads((TRANG / "hoc-vien-mau.json").read_text(encoding="utf-8"))

    @app.post("/tisa-coach/api/admin/hv/{sid}/mau")
    async def _ad_mau_lai(sid: int, request: Request):
        """Học viên mẫu: làm lại từ chặng 1 (xóa sạch bài), khôi phục bài mẫu ban đầu (chờ duyệt chặng 3),
        hoặc bật bài HOÀN CHỈNH cả lộ trình (day_du) để học viên thấy làm xong lộ trình sẽ ra sao."""
        if not la_quan_tri(request):
            return loi("Không có quyền.", 403)
        r = kho().one("SELECT id,ten,ghi_chu FROM hv WHERE id=?", (sid,))
        if not la_mau(r):
            return loi("Chỉ làm được với học viên mẫu.", 400)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        goc = None
        if not b.get("tu_dau"):
            goc = next((m for m in ds_mau() if m.get("ten") == r["ten"]), None)
            if goc is None:
                return loi("Không thấy bài mẫu gốc của học viên này.", 404)
            if b.get("day_du"):
                if not goc.get("day_du"):
                    return loi("Bài mẫu này chưa có bản hoàn chỉnh.", 404)
                goc = {**goc, **goc["day_du"]}
        now, items = time.time(), []
        for k in HS_KEYS:
            cur = kho().one("SELECT seq FROM board WHERE sid=? AND k=?", (sid, k))
            v = json.dumps(_gio_mau(goc[k], now), ensure_ascii=False) if goc and goc.get(k) else None
            if v is None and not cur:
                continue
            items.append({"k": k, "v": v, "base": int(cur["seq"]) if cur else 0})
        kho().board_put(sid, items, "mau")
        return tra({"ok": True})

    def _gio_mau(x: Any, now: float) -> Any:
        """"@-72h" (thêm "+1" là cộng 1 giây) -> giờ thật dạng ISO giống trình duyệt, để thứ tự nộp/duyệt đúng."""
        if isinstance(x, dict):
            return {k: _gio_mau(v, now) for k, v in x.items()}
        if isinstance(x, list):
            return [_gio_mau(v, now) for v in x]
        m = re.match(r"^@-(\d+)h(?:\+(\d+))?$", x) if isinstance(x, str) else None
        if not m:
            return x
        t = now - int(m.group(1)) * 3600 + int(m.group(2) or 0)
        return datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"

    @app.post("/tisa-coach/api/admin/mau")
    async def _ad_mau(request: Request):
        """Thêm 3 học viên mẫu (ít sản phẩm, nhiều sản phẩm, dịch vụ) có sẵn bài làm và báo cáo, để thầy làm ví dụ khi coach."""
        if not la_quan_tri(request):
            return loi("Chỉ tài khoản quản trị trên máy trung tâm.", 403)
        try:
            ds = ds_mau()
        except Exception:  # noqa: BLE001
            return loi("Thiếu bộ học viên mẫu.", 500)
        now, them = time.time(), []
        for m in ds:
            if kho().one("SELECT id FROM hv WHERE ten=? AND ghi_chu LIKE '[Mẫu]%'", (m["ten"],)):
                continue
            kho().run("INSERT INTO hv(ten,lien_he,ghi_chu,trang_thai,tao_luc) VALUES(?,?,?,?,?)", (m["ten"], "", m["ghi_chu"], "dang_hoc", _iso()))
            sid = int(kho().one("SELECT MAX(id) id FROM hv")["id"])
            items = [{"k": k, "v": json.dumps(_gio_mau(m[k], now), ensure_ascii=False), "base": 0} for k in HS_KEYS if m.get(k)]
            kho().board_put(sid, items, "mau")
            them.append(m["ten"])
        return tra({"ok": True, "them": them})

    @app.post("/tisa-coach/api/admin/dia-chi")
    async def _ad_dc(request: Request):
        if not la_quan_tri(request):
            return loi("Không có quyền.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        dc = str(b.get("dia_chi") or "").strip().rstrip("/")
        if dc and not re.match(r"^https?://[A-Za-z0-9.\-\[\]:]+$", dc):
            return loi("Địa chỉ dạng https://ten-mien.com (không có đường dẫn phía sau).")
        kho().set("dia_chi_cong", dc or None)
        return tra({"ok": True, "dia_chi": dc})

    @app.post("/tisa-coach/api/admin/hv/{sid}")
    async def _ad_sua(sid: int, request: Request):
        if not la_quan_tri(request):
            return loi("Không có quyền.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        r = kho().one("SELECT * FROM hv WHERE id=?", (sid,))
        if not r:
            return loi("Không thấy học viên.", 404)
        if b.get("xoa"):
            kho().run("DELETE FROM board WHERE sid=?", (sid,))
            kho().run("DELETE FROM board_meta WHERE sid=?", (sid,))
            kho().run("DELETE FROM hv WHERE id=?", (sid,))
            return tra({"ok": True, "xoa": True})
        if b.get("ma_moi"):
            ma = tao_ma_hv()
            kho().run("UPDATE hv SET ma_cho=?, ma_hash=?, token_hash=NULL, may='' WHERE id=?", (ma, _bam(chuan_ma(ma)), sid))
        for f, n in (("ten", 80), ("lien_he", 120), ("ghi_chu", 2000)):
            if b.get(f) is not None:
                v = re.sub(r"\s+", " ", str(b.get(f))).strip()[:n] if f != "ghi_chu" else str(b.get(f))[:n]
                if f == "ten" and not v:
                    return loi("Tên không được trống.")
                kho().run("UPDATE hv SET %s=? WHERE id=?" % f, (v, sid))
        if b.get("trang_thai") in ("dang_hoc", "tam_dung", "da_xong"):
            kho().run("UPDATE hv SET trang_thai=? WHERE id=?", (b.get("trang_thai"), sid))
        return tra({"ok": True, "hv": hv_ra(kho().one("SELECT * FROM hv WHERE id=?", (sid,)))})

    @app.api_route("/tisa-coach/api/admin/hv/{sid}/board/{phan}", methods=["GET", "POST"])
    async def _ad_board(sid: int, phan: str, request: Request):
        if not la_quan_tri(request):
            return loi("Chỉ tài khoản quản trị trên máy trung tâm.", 403 if nguoi(request)["loai"] else 401)
        r = kho().one("SELECT id,ten FROM hv WHERE id=?", (sid,))
        if not r:
            return loi("Không thấy học viên.", 404)
        return await board_xu_ly(request, phan, sid, "admin", False, r["ten"], by="admin")

    # ---------- Apify: token của chủ máy, quét bình luận / bài đối thủ ----------
    def token_ket_noi(moi: bool = False) -> str:
        """Token Apify học viên đã kết nối ở phần KẾT NỐI của TISA BOT (apify_ket_noi.py), không hỏi lại."""
        try:
            import apify_ket_noi
            return apify_ket_noi.tim_token(moi)
        except Exception:  # noqa: BLE001
            return ""

    def token_apify(moi: bool = False) -> str:
        tk = token_ket_noi(moi) or kho().get("apify_token") or os.getenv("APIFY_TOKEN", "").strip()
        if tk:
            return tk
        try:  # V4.08: chỉ có kết nối Apify MCP (đăng nhập tài khoản) thì chạy actor qua MCP
            import apify_ket_noi
            cid = apify_ket_noi.ket_noi_mcp()
        except Exception:  # noqa: BLE001
            cid = ""
        return ("mcp:" + cid) if cid else ""

    @app.post("/tisa-coach/api/apify/token")
    async def _ap_token(request: Request):
        if not chu(request):
            return loi("Chỉ chủ máy mới gắn được token Apify.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        tk = str(b.get("token") or "").strip()
        if not tk:
            kho().set("apify_token", None)
            return tra({"ok": True, "co_apify": bool(token_apify())})
        if not re.match(r"^[A-Za-z0-9_\-]{20,200}$", tk):
            return loi("Token Apify không đúng dạng. Copy Personal API token tại console.apify.com/settings/integrations.")
        import httpx
        try:
            async with httpx.AsyncClient(timeout=15) as c:
                r = await c.get(APIFY + "/users/me", headers={"Authorization": "Bearer " + tk})
        except Exception as e:  # noqa: BLE001
            return loi("Không gọi được Apify (%s). Kiểm tra mạng rồi thử lại." % type(e).__name__, 502)
        if r.status_code != 200:
            return loi("Apify từ chối token này. Copy lại Personal API token rồi thử lại.")
        kho().set("apify_token", tk)
        return tra({"ok": True, "co_apify": True})

    _sem_ap = asyncio.Semaphore(1)

    @app.post("/tisa-coach/api/apify/quet")
    async def _ap_quet(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        tk = token_apify()
        if not tk:
            return loi("TISA BOT trên máy này chưa kết nối Apify. Vào phần Kết nối, kết nối Apify rồi thử lại.", 400, can_token=True)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        muc = "doi_thu" if b.get("muc") == "doi_thu" else "binh_luan"
        ds = [re.sub(r"\s+", " ", str(x)).strip()[:300] for x in (b.get("nguon") or []) if str(x).strip()][:6]
        if not ds:
            return loi("Chưa có link hoặc từ khóa nào để quét.")
        try:
            n = max(10, min(150 if muc == "binh_luan" else 30, int(b.get("so") or (80 if muc == "binh_luan" else 15))))
        except (TypeError, ValueError):
            n = 60
        viec = []
        for u in ds:
            lo = loai_nguon(u, muc)
            if not lo:
                viec.append(None)
                continue
            if muc == "doi_thu" and lo in AP_BINH_LUAN:
                lo = "fb_bai" if lo == "fb_bl" else lo
            viec.append((lo, u))
        async with _sem_ap:
            kq = await asyncio.gather(*[apify_chay(tk, v[0], v[1], n) if v else asyncio.sleep(0, {"nguon": u, "loai": "", "muc": [], "loi": "Chưa nhận ra loại link này."})
                                        for v, u in zip(viec, ds)])
        return tra({"ok": True, "muc": muc, "kq": kq})

    @app.post("/tisa-coach/api/apify/nghien-cuu")
    async def _ap_nghien_cuu(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        tk = token_apify()
        if not tk:
            return loi("TISA BOT trên máy này chưa kết nối Apify. Vào phần Kết nối, kết nối Apify rồi thử lại.", 400, can_token=True)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        nts = [x for x in (b.get("nen_tang") or []) if x in NC_ACTOR][:6]
        sach = lambda a, n: [re.sub(r"\s+", " ", str(x)).strip()[:200] for x in (a or []) if str(x).strip()][:n]  # noqa: E731
        kw, fp = sach(b.get("tu_khoa"), 3), [u for u in sach(b.get("fanpage"), 3) if re.match(r"^https?://", u)]
        if not nts:
            return loi("Chọn ít nhất 1 nền tảng.")
        if not kw and any(x != "fb" for x in nts):
            return loi("Nhập ít nhất 1 từ khóa hoặc chủ đề.")
        so_bai, so_bl = max(1, min(20, _so(b.get("so_bai")) or 5)), max(10, min(200, _so(b.get("so_bl")) or 50))
        async with _sem_ap:
            kq = await asyncio.gather(*[nghien_cuu_1(tk, nt, kw, fp, str(b.get("khu_vuc") or "")[:100], so_bai, so_bl) for nt in nts])
        return tra({"ok": True, "kq": list(kq)})

    # ---------- đồng bộ bài làm Coach vào Bộ não của học viên ----------
    # Trang lộ trình dựng sẵn các file markdown (mỗi chặng một file); máy học viên ghi vào <bộ não>/02-kien-thuc/coach-1-1/
    # để cộng sự AI, Hỏi nhanh và mọi việc thật sau này dùng lại đúng dữ liệu đã học.
    def thu_muc_bo_nao() -> Path:
        import sys as _sys
        for ten in ("main", "__main__"):
            m = _sys.modules.get(ten)
            if m is not None and hasattr(m, "_brain_root"):
                try:
                    return Path(m._brain_root("brain")) / "02-kien-thuc" / "coach-1-1"
                except Exception:  # noqa: BLE001
                    break
        return Path(os.getenv("BRAINS_DIR") or (ROOT / "brains")) / "Brain Default" / "02-kien-thuc" / "coach-1-1"

    # ---------- danh mục sản phẩm, dịch vụ (chặng 2, V3.97) ----------
    # Học viên dán chữ, tải tệp (PDF, Excel, Word, CSV) hoặc dán link trang sản phẩm; máy bóc chữ, AI soạn thành bảng
    # danh mục: danh mục, tên, công dụng, giá bán, giá vốn, đơn vị. Tệp không lưu lại, chỉ đọc để lấy chữ.
    SP_TOI_DA_BODY = 60_000_000

    def _chu_tu_html(h: str) -> str:
        h = re.sub(r"(?is)<(script|style|noscript|svg|nav|footer)[^>]*>.*?</\1>", " ", h)
        h = re.sub(r"(?i)<br\s*/?>|</(p|div|li|tr|h[1-6])>", "\n", h)
        h = re.sub(r"<[^>]+>", " ", h)
        import html as _html
        h = _html.unescape(h)
        return re.sub(r"[ \t]+", " ", re.sub(r"\n\s*\n+", "\n", h)).strip()

    def _host_an_toan(url: str) -> bool:
        import ipaddress
        import socket
        from urllib.parse import urlparse
        u = urlparse(url)
        if u.scheme not in ("http", "https") or not u.hostname:
            return False
        try:
            for fam, _, _, _, addr in socket.getaddrinfo(u.hostname, None):
                ip = ipaddress.ip_address(addr[0])
                if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast or ip.is_unspecified:
                    return False
        except Exception:  # noqa: BLE001
            return False
        return True

    async def _doc_link(url: str) -> tuple:
        import httpx
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(20.0, connect=8.0), follow_redirects=False,
                                         headers={"User-Agent": "Mozilla/5.0 (TISA BOT Coach)"}) as c:
                for _ in range(4):
                    if not await asyncio.to_thread(_host_an_toan, url):
                        return "", "Link không hợp lệ hoặc trỏ vào mạng nội bộ."
                    r = await c.get(url)
                    if r.status_code in (301, 302, 303, 307, 308) and r.headers.get("location"):
                        url = str(httpx.URL(url).join(r.headers["location"]))
                        continue
                    if r.status_code >= 400:
                        return "", "Trang báo lỗi %d." % r.status_code
                    return _chu_tu_html(r.text[:2_000_000])[:25000], ""
        except Exception as e:  # noqa: BLE001
            return "", "Không mở được trang (%s)." % type(e).__name__
        return "", "Trang chuyển hướng quá nhiều lần."

    def _doc_tep(ten: str, raw: bytes) -> tuple:
        import tempfile
        duoi = os.path.splitext(ten.lower())[1]
        if duoi in (".csv", ".txt", ".md", ".tsv"):
            for enc in ("utf-8-sig", "utf-16", "cp1258", "latin-1"):
                try:
                    return raw.decode(enc)[:40000], ""
                except Exception:  # noqa: BLE001
                    continue
            return "", "Không đọc được bảng mã của tệp."
        if duoi not in (".pdf", ".docx", ".xlsx", ".xlsm"):
            return "", "Chưa đọc được loại tệp này (dùng PDF, Excel .xlsx, Word .docx, CSV, TXT)."
        try:
            import doc_text
        except Exception:  # noqa: BLE001
            return "", "Máy chưa có bộ đọc tệp."
        with tempfile.TemporaryDirectory() as d:
            fp = os.path.join(d, "tep" + duoi)
            with open(fp, "wb") as f:
                f.write(raw)
            try:
                t = doc_text.extract(fp) or ""
            except Exception as e:  # noqa: BLE001
                return "", "Không đọc được tệp (%s)." % type(e).__name__
        if t.startswith("ERROR:") or not t.strip():
            return "", ("Không thấy chữ trong tệp. Nếu là ảnh chụp hoặc bản scan, hãy dán chữ vào ô trên."
                        if not t.strip() or duoi == ".pdf" else "Tệp bị hỏng hoặc đang khóa mật khẩu.")
        return t[:40000], ""

    @app.post("/tisa-coach/api/san-pham/doc")
    async def _sp_doc(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        if _ask is None:
            return loi("AI của máy này chưa sẵn sàng.", 503)
        if int(request.headers.get("content-length") or 0) > SP_TOI_DA_BODY:
            return loi("Tệp quá lớn (tổng tối đa khoảng 40MB mỗi lần).")
        try:
            b = json.loads(await request.body())
        except Exception:  # noqa: BLE001
            return loi("Dữ liệu gửi lên không đúng dạng.")
        import base64
        nguon, khuc = [], []
        chu = _cat(b.get("chu"), 30000)
        if chu:
            khuc.append("### Chữ học viên dán\n" + chu)
            nguon.append({"ten": "Chữ dán", "ky_tu": len(chu), "loi": ""})
        for t in (b.get("tep") or [])[:10]:
            if not isinstance(t, dict):
                continue
            ten = str(t.get("ten") or "tep")[:120]
            try:
                raw = base64.b64decode(str(t.get("b64") or ""), validate=False)
            except Exception:  # noqa: BLE001
                nguon.append({"ten": ten, "ky_tu": 0, "loi": "Tệp hỏng."})
                continue
            noi, e = await asyncio.to_thread(_doc_tep, ten, raw)
            nguon.append({"ten": ten, "ky_tu": len(noi), "loi": e})
            if noi:
                khuc.append("### Tệp: %s\n%s" % (ten, noi))
        anh = [t for t in (b.get("anh") or []) if isinstance(t, dict)][:20]
        if anh:
            import tempfile
            with tempfile.TemporaryDirectory() as d:
                duong, ten_anh = [], []
                for i, t in enumerate(anh):
                    ten = str(t.get("ten") or "anh")[:120]
                    duoi = os.path.splitext(ten)[1].lower()
                    duoi = duoi if duoi in (".jpg", ".jpeg", ".png", ".webp", ".gif") else ".jpg"
                    try:
                        raw = base64.b64decode(str(t.get("b64") or ""), validate=False)
                    except Exception:  # noqa: BLE001
                        raw = b""
                    if not raw:
                        nguon.append({"ten": ten, "ky_tu": 0, "loi": "Ảnh hỏng."})
                        continue
                    fp = os.path.join(d, "anh%02d%s" % (i + 1, duoi))
                    with open(fp, "wb") as f:
                        f.write(raw)
                    duong.append(fp)
                    ten_anh.append(ten)
                if duong and _xem_anh is None:
                    nguon.append({"ten": "%d ảnh" % len(duong), "ky_tu": 0, "loi": "Máy này chưa đọc được ảnh."})
                elif duong:
                    try:
                        kq = await _xem_anh(duong, "Đây là ảnh học viên chụp về sản phẩm, dịch vụ của doanh nghiệp mình (ảnh sản phẩm, bảng giá, menu, "
                                            "tờ rơi, ảnh chụp màn hình trang bán hàng). Chép lại CHÍNH XÁC mọi chữ, tên sản phẩm, giá, quy cách, "
                                            "khuyến mãi thấy trong ảnh. Với ảnh sản phẩm không có chữ: tả sản phẩm là gì, chất liệu, màu, kiểu dáng, "
                                            "đóng gói. Không đoán giá khi ảnh không ghi. Viết tiếng Việt.")
                    except Exception as e:  # noqa: BLE001
                        kq = {"ok": False, "errors": [type(e).__name__]}
                    if kq.get("ok"):
                        khuc.append("### Nội dung %d ảnh học viên tải lên (%s)\n%s" % (len(duong), ", ".join(ten_anh)[:300], kq.get("text", "")))
                        nguon.append({"ten": "%d ảnh" % len(duong), "ky_tu": len(kq.get("text", "")), "loi": ""})
                    else:
                        nguon.append({"ten": "%d ảnh" % len(duong), "ky_tu": 0, "loi": ("AI chưa xem được ảnh: " + "; ".join(kq.get("errors") or []))[:300]})
        for u in [str(x).strip() for x in (b.get("link") or []) if str(x).strip()][:10]:
            noi, e = await _doc_link(u[:500])
            nguon.append({"ten": u[:120], "ky_tu": len(noi), "loi": e})
            if noi:
                khuc.append("### Trang: %s\n%s" % (u[:200], noi))
        if not khuc:
            return tra({"ok": False, "error": "Chưa đọc được nội dung nào để phân tích.", "nguon": nguon})
        phan = max(6000, 90000 // len(khuc))  # chia đều chỗ cho từng nguồn, tệp sau không bị cắt mất
        du = "\n\n".join(x[:phan] for x in khuc)[:90000]
        cu = b.get("hien_co") if isinstance(b.get("hien_co"), list) else []
        cau_lenh = ("HỒ SƠ HỌC VIÊN:\n" + _cat(b.get("ho_so"), 20000) + "\n\nTÀI LIỆU SẢN PHẨM HỌC VIÊN CUNG CẤP:\n" + du +
                    (("\n\nDANH MỤC ĐANG CÓ (gộp vào, không lặp sản phẩm trùng tên):\n" + json.dumps(cu, ensure_ascii=False)[:8000]) if cu else "") +
                    "\n\nVIỆC: Soạn DANH MỤC SẢN PHẨM, DỊCH VỤ của doanh nghiệp từ tài liệu trên. Gom theo danh mục, xếp theo mức giá từ thấp tới cao trong "
                    "từng danh mục. Chỉ ghi thông tin CÓ trong tài liệu, không bịa; giá vốn không có thì để trống. Giá ghi gọn (ví dụ 480K, 1,2tr). "
                    "Sau đó liệt kê những thông tin còn thiếu để học viên điền thêm (ví dụ giá vốn của sản phẩm nào, sản phẩm nào bán chạy).\n"
                    'Trả lời DUY NHẤT một JSON: {"san_pham": [{"danh_muc": "", "ten": "", "cong_dung": "công dụng, lợi ích chính, 1 câu", '
                    '"gia_ban": "", "gia_von": "", "don_vi": "cái, bộ, buổi, liệu trình...", "ghi_chu": "size, biến thể, ưu đãi nếu có"}], '
                    '"thieu": ["thông tin còn thiếu"], "tom_tat": "1 đến 2 câu về danh mục"}. Tối đa 60 sản phẩm.')
        try:
            async with cho_luot():
                tl = await hoi_ai(HE_THONG_COACH, cau_lenh, b)
        except Exception as e:  # noqa: BLE001
            return tra({"ok": False, "error": "AI chưa soạn được (%s). Thử lại sau ít phút." % type(e).__name__, "nguon": nguon})
        j = tach_json(str(tl or "")) or {}
        ds = []
        for x in (j.get("san_pham") or [])[:60]:
            if isinstance(x, dict) and str(x.get("ten") or "").strip():
                ds.append({k: _cat(x.get(k), 400 if k in ("cong_dung", "ghi_chu") else 120) for k in ("danh_muc", "ten", "cong_dung", "gia_ban", "gia_von", "don_vi", "ghi_chu")})
        if not ds:
            return tra({"ok": False, "error": "AI chưa tìm ra sản phẩm nào trong tài liệu. Kiểm tra lại tệp hoặc dán thêm chữ.", "nguon": nguon})
        return tra({"ok": True, "san_pham": ds, "thieu": _ds_chu(j.get("thieu"), 10, 200), "tom_tat": _cat(j.get("tom_tat"), 400), "nguon": nguon})

    # ---------- điền bộ câu hỏi chẩn đoán từ Bộ Não Thứ 2 (V3.97) ----------
    # Học viên đã học khóa MKT AI Agent thường có sẵn hồ sơ doanh nghiệp trong Bộ não. Máy đọc (chỉ ĐỌC) các tệp nói về doanh nghiệp,
    # sản phẩm, khách hàng, tài chính rồi nhờ AI điền nháp các câu chẩn đoán; học viên xem lại, chọn câu muốn dùng rồi mới ghi vào bài.
    TU_KHOA_DN = ("ho-so", "ho so", "doanh-nghiep", "doanh nghiep", "san-pham", "san pham", "dich-vu", "khach", "chan-dung", "gia-ban", "bang-gia", "offer",
                  "doi-thu", "kenh", "marketing", "tai-chinh", "doanh-thu", "loi-nhuan", "muc-tieu", "thuong-hieu", "nhan-su", "quy-trinh", "ban-hang",
                  "business", "brand", "product", "customer", "overview", "tong-quan")

    def _khong_dau(t: str) -> str:
        import unicodedata
        t = unicodedata.normalize("NFD", t.replace("đ", "d").replace("Đ", "D"))
        return "".join(c for c in t if unicodedata.category(c) != "Mn").lower()

    def bo_nao_ung_vien() -> list:
        ra, thay = [], set()

        def them(p, nguon):
            try:
                p = Path(p).expanduser().resolve()
            except (OSError, RuntimeError):
                return
            if str(p) in thay or not p.is_dir():
                return
            thay.add(str(p))
            ra.append({"duong_dan": str(p), "ten": p.name, "nguon": nguon})
        try:
            them(thu_muc_bo_nao().parents[1], "Bộ não đang dùng trong TISA BOT")
        except Exception:  # noqa: BLE001
            pass
        try:
            import tisa_ho_so as H
            for x in H.ung_vien():
                them(x.get("duong_dan"), x.get("nguon") or "Máy này")
        except Exception:  # noqa: BLE001
            pass
        return ra

    def gom_bo_nao(v: Path, toi_da: int = 42000) -> tuple:
        import tisa_ho_so as H
        text, da = H.thu_thap(v, 16000)
        khuc, dung, ung, dem = ([text] if text else []), len(text or ""), [], 0
        for f in v.rglob("*.md"):
            dem += 1
            if dem > 5000:
                break
            try:
                rel = f.relative_to(v)
            except ValueError:
                continue
            if len(rel.parts) > 5 or "coach-1-1" in rel.parts or any(x.startswith(".") for x in rel.parts) or str(rel) in da:
                continue
            ten = _khong_dau(str(rel))
            diem = sum(1 for k in TU_KHOA_DN if k in ten)
            if diem:
                ung.append((diem, str(rel)))
        for _, rel in sorted(ung, key=lambda x: -x[0])[:16]:
            if dung >= toi_da:
                break
            t = H._doc_tep(v / rel, min(3500, toi_da - dung))
            if t:
                khuc.append("### %s\n%s" % (rel, t))
                da.append(rel)
                dung += len(t)
        return "\n\n".join(khuc), da

    @app.get("/tisa-coach/api/models")
    async def _models(request: Request):
        """Các model đã kết nối trên máy này (như thanh model của khung chat) để chọn cho Trợ lý Coach."""
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if models is None:
            return tra({"ok": True, "providers": [], "main": {}})
        try:
            d = await asyncio.to_thread(models)
        except Exception as e:  # noqa: BLE001
            return loi("Chưa đọc được danh sách model (%s)." % type(e).__name__, 502)
        return tra({"ok": True, "providers": d.get("providers") or [], "main": d.get("main") or {}})

    @app.get("/tisa-coach/api/bo-nao/ds")
    async def _bn_ds(request: Request):
        if nguoi(request)["loai"] != "chu":
            return loi("Chỉ chủ máy mới đọc được Bộ não của máy này.", 403)
        return tra({"ok": True, "ds": await asyncio.to_thread(bo_nao_ung_vien)})

    @app.post("/tisa-coach/api/bo-nao/dien")
    async def _bn_dien(request: Request):
        if nguoi(request)["loai"] != "chu":
            return loi("Chỉ chủ máy mới đọc được Bộ não của máy này.", 403)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        if _ask is None:
            return loi("AI của máy này chưa sẵn sàng.", 503)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        ds = await asyncio.to_thread(bo_nao_ung_vien)
        muon = str(b.get("duong_dan") or "")
        chon = next((x for x in ds if x["duong_dan"] == muon), None) or (ds[0] if ds and not muon else None)
        if not chon:
            return loi("Không tìm thấy Bộ não này trên máy.")
        text, da = await asyncio.to_thread(gom_bo_nao, Path(chon["duong_dan"]))
        if len(text.strip()) < 200:
            return loi("Bộ não \"%s\" chưa có thông tin doanh nghiệp để điền (chưa thấy hồ sơ, sản phẩm, khách hàng...)." % chon["ten"])
        cau = [x for x in (b.get("cau") or []) if isinstance(x, dict) and re.match(r"^[a-z]\d{1,2}$", str(x.get("id") or ""))][:40]
        if not cau:
            return loi("Thiếu danh sách câu hỏi.")
        dong = []
        for x in cau:
            d = "[%s] %s" % (x["id"], _cat(x.get("hoi"), 300))
            if isinstance(x.get("chon"), list) and x["chon"]:
                d += "\n   (CHỈ chọn đúng một trong: %s)" % " | ".join(_cat(o, 80) for o in x["chon"][:10])
            dong.append(d)
        cau_lenh = ("DỮ LIỆU TỪ BỘ NÃO THỨ 2 CỦA HỌC VIÊN (kho tri thức học viên đã tự xây ở khóa MKT AI Agent, mỗi phần có tên tệp):\n" + text +
                    "\n\nBỘ CÂU HỎI CHẨN ĐOÁN:\n" + "\n".join(dong) +
                    "\n\nVIỆC: Điền câu trả lời cho các câu hỏi CHỈ từ thông tin CÓ trong dữ liệu trên, viết như chính học viên trả lời: ngắn gọn, cụ thể, giữ nguyên "
                    "con số, tên sản phẩm, giá. Câu nào dữ liệu không nói tới thì KHÔNG điền (đưa mã câu vào thieu), tuyệt đối không bịa hay đoán. "
                    "Không đưa vào: số tài khoản, mật khẩu, khóa API, token, số điện thoại, địa chỉ nhà riêng.\n"
                    'Trả lời DUY NHẤT một JSON: {"cap_nhat": {"a1": "câu trả lời"}, "thieu": ["mã câu chưa có thông tin"], "nguon": {"a1": "tên tệp lấy thông tin"}}')
        try:
            async with cho_luot():
                tl = await hoi_ai(HE_THONG_COACH, cau_lenh, b)
        except Exception as e:  # noqa: BLE001
            return loi("AI chưa đọc được Bộ não (%s). Thử lại sau ít phút." % type(e).__name__, 502)
        j = tach_json(str(tl or "")) or {}
        hop = {x["id"]: x for x in cau}
        cn = {}
        for k, v in (j.get("cap_nhat") or {}).items() if isinstance(j.get("cap_nhat"), dict) else []:
            q = hop.get(str(k))
            v = _cat(v, 1500)
            if not q or not v:
                continue
            if isinstance(q.get("chon"), list) and q["chon"] and v not in q["chon"]:
                continue
            cn[str(k)] = v
        ng = j.get("nguon") if isinstance(j.get("nguon"), dict) else {}
        return tra({"ok": True, "bo_nao": chon["ten"], "tep": da[:30], "cap_nhat": cn,
                    "nguon": {k: _cat(ng.get(k), 160) for k in cn if ng.get(k)},
                    "thieu": [str(x) for x in (j.get("thieu") or []) if str(x) in hop][:40]})

    @app.post("/tisa-coach/api/bo-nao")
    async def _bo_nao(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if kho().vai() != "hoc_vien":
            return tra({"ok": True, "bo_qua": True})  # chỉ máy học viên mới ghi vào bộ não của chính học viên
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        tep = b.get("tep") if isinstance(b.get("tep"), dict) else {}
        goc = thu_muc_bo_nao()
        lt = b.get("lt")
        if isinstance(lt, int) and 2 <= lt <= 6:   # lộ trình tự làm (công ty khác) ghi thư mục riêng, không lẫn với lộ trình thầy coach
            goc = goc.parent / ("coach-1-1-lo-trinh-%d" % lt)

        def ghi():
            goc.mkdir(parents=True, exist_ok=True)
            n = 0
            for ten, noi in list(tep.items())[:15]:
                if not re.match(r"^[a-z0-9-]{1,48}\.md$", str(ten)) or not isinstance(noi, str):
                    continue
                f = goc / ten
                noi = noi[:120000]
                if f.is_file() and f.read_text(encoding="utf-8", errors="ignore") == noi:
                    continue
                tam = f.with_suffix(".md.tmp")
                tam.write_text(noi, encoding="utf-8")
                tam.replace(f)
                n += 1
            return n

        n = await asyncio.to_thread(ghi)
        return tra({"ok": True, "ghi": n, "thu_muc": "02-kien-thuc/coach-1-1"})

    # ---------- chặng 7, 8: dùng nền "Quản lý web" có sẵn của TISA BOT (tisa_web + tisa_web_mau) ----------
    # Leadpage AI dựng được phát ở /tisa-web/trang/<slug>/ và gom khách qua /tisa-web/thu/<khoa> của chính TISA BOT học viên,
    # nên trang và danh sách khách hiện luôn trong mục Quản lý web; sau khóa học, học viên tiếp tục dùng đúng chỗ đó.
    _GUI_FORM = ('<script>(function(){var U="/tisa-web/thu/%s",R=%s;document.addEventListener("submit",function(e){var f=e.target;e.preventDefault();'
                 'var d={};f.querySelectorAll("input,select,textarea").forEach(function(i,n){if(/^(submit|button|hidden)$/.test(i.type))return;'
                 'var k=i.name||i.id||i.getAttribute("placeholder")||("o"+n);d[k]=i.value;});d._gotcha="";'
                 'fetch(U,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(d)}).then(function(r){'
                 'if(r.ok&&R){location.href=R;return;}'
                 'f.innerHTML=r.ok?\'<p style="padding:16px;font-weight:700">Cảm ơn anh/chị! Bên em sẽ liên hệ sớm.</p>\':\'<p style="padding:16px">Chưa gửi được, anh/chị thử lại giúp em.</p>\';});},true);})();</script>')

    def cong_khai(request: Request) -> str:
        try:
            import remote_tunnel
            st = remote_tunnel.MANAGER.status()
            if st.get("enabled") and st.get("url"):
                return st["url"].rstrip("/")
        except Exception:  # noqa: BLE001
            pass
        host = (request.headers.get("host") or "").split(":")[0]
        return ("https://" + request.headers.get("host")) if host and host not in ("127.0.0.1", "localhost", "::1") else ""

    @app.post("/tisa-coach/api/web/dang")
    async def _web_dang(request: Request):
        if not chu(request):
            return loi("Chỉ chủ máy (đăng nhập TISA BOT) mới đưa trang lên được.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        html = str(b.get("html") or "")
        if "<html" not in html.lower() or len(html) > 300000:
            return loi("Chưa có trang để đưa lên. Bấm AI dựng trang trước.")
        ten = re.sub(r"\s+", " ", str(b.get("ten") or "Leadpage")).strip()[:80] or "Leadpage"
        try:
            import tisa_web as W
            import tisa_web_mau as M
        except Exception as e:  # noqa: BLE001
            return loi("Máy này chưa có phần Quản lý web (%s)." % type(e).__name__, 500)
        html = re.sub(r"<script[\s\S]*?</script>", "", html, flags=re.I)
        # V4.06: bộ trang chặng 8, khách gửi form xong chuyển sang trang kế tiếp (chỉ trang của chính Quản lý web)
        sau = str(b.get("sau") or "")
        sau = sau if re.match(r"^/tisa-web/trang/[\w-]{1,80}/$", sau) else ""
        loai_t = re.sub(r"\s+", " ", str(b.get("loai") or "")).strip()[:60]

        def lam():
            with W._KHOA:
                ds = W._ds()
                w = W._tim(ds, b.get("webid")) if b.get("webid") else None
                if w is None:
                    w = {"id": "web_" + secrets.token_hex(5), "tao": W._bay_gio(), "khoa": secrets.token_urlsafe(18),
                         "slug": W._khong_dau(ten), "lich_su": [], "nen_tang": "TISA BOT",
                         "ghi_chu": "Coach 1:1 chặng Leadpage" + ((" · " + loai_t) if loai_t else "")}
                    ds.append(w)
                    W._luu_ds(ds)
                khoa = w["khoa"]
            trang_html_ = re.sub(r"</body>", (_GUI_FORM % (khoa, json.dumps(sau))) + "</body>", html, count=1, flags=re.I) if re.search(r"</body>", html, re.I) else html + (_GUI_FORM % (khoa, json.dumps(sau)))
            with M._KHOA:
                d = M._mac_dinh(M._doc())
                t = next((x for x in d["trang"] if x.get("id") == b.get("trang_id")), None) if b.get("trang_id") else None
                bo = M._tim(d["bo"], (t or {}).get("bo") or "bo1") or d["bo"][0]
                g = M._goc(bo)
                if t is None:
                    con = "coach-" + secrets.token_hex(3)
                    slug, dung = M._khong_dau(ten), {x.get("slug") for x in d["trang"]}
                    while slug in dung:
                        slug += "-" + secrets.token_hex(2)
                    t = {"id": "lead-" + secrets.token_hex(4), "bo": bo["id"], "ten": ten, "thu_muc_con": con, "slug": slug, "tao": M._bay_gio()}
                    d["trang"].append(t)
                    M._ghi(d)
                thu = g / t["thu_muc_con"]
                thu.mkdir(parents=True, exist_ok=True)
                (thu / "index.html").write_text(trang_html_, encoding="utf-8")
            return w, t

        w, t = await asyncio.to_thread(lam)
        duong = "/tisa-web/trang/%s/" % t["slug"]
        goc = cong_khai(request)
        with W._KHOA:
            ds = W._ds()
            ww = W._tim(ds, w["id"])
            if ww is not None:
                ww.update(ten=ten, link=(goc + duong) if goc else duong, thu_muc="", cap_nhat=W._bay_gio())
                W._luu_ds(ds)
        return tra({"ok": True, "webid": w["id"], "trang_id": t["id"], "slug": t["slug"], "duong": duong, "url": (goc + duong) if goc else ""})

    @app.get("/tisa-coach/api/web/dem")
    async def _web_dem(request: Request):
        """V4.06: số khách để lại thông tin của từng trang trong bộ trang (đếm dòng tệp khach-<id>.jsonl)."""
        if not chu(request):
            return loi("Chỉ chủ máy xem được.", 403)
        ids = [re.sub(r"[^\w]", "", x)[:40] for x in request.query_params.get("ids", "").split(",")][:20]
        dem = {}
        try:
            import tisa_web as W
            for wid in ids:
                p = W.KHO / ("khach-%s.jsonl" % wid)
                if wid:
                    dem[wid] = sum(1 for d in p.read_text(encoding="utf-8").splitlines() if d.strip()) if p.is_file() else 0
        except Exception:  # noqa: BLE001
            pass
        return tra({"ok": True, "dem": dem})

    @app.get("/tisa-coach/api/web/khach")
    async def _web_khach(request: Request):
        if not chu(request):
            return loi("Chỉ chủ máy xem được.", 403)
        wid = re.sub(r"[^\w]", "", request.query_params.get("id", ""))[:40]
        try:
            import tisa_web as W
            p = W.KHO / ("khach-%s.jsonl" % wid)
            dong = p.read_text(encoding="utf-8").splitlines()[-200:] if wid and p.is_file() else []
        except Exception:  # noqa: BLE001
            dong = []
        ds = []
        for x in reversed(dong):
            try:
                ds.append(json.loads(x))
            except Exception:  # noqa: BLE001
                continue
        return tra({"ok": True, "khach": ds[:100], "tong": len(dong)})

    # ---------- hỏi AI theo ô ----------
    @app.post("/tisa-coach/api/goi-giong")
    async def _goi_giong(request: Request):
        """Chuẩn bị cuộc đàm thoại ChatGPT Live với Trợ lý Coach: nhận hồ sơ học viên, trả mã cuộc gọi."""
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        for k in [k for k, v in _GOI_GIONG.items() if time.time() - v[2] > 3 * 3600]:
            _GOI_GIONG.pop(k, None)
        ma = secrets.token_urlsafe(12)
        khoi = (HE_THONG_COACH + "\n\nĐANG ĐÀM THOẠI BẰNG GIỌNG NÓI: trả lời ngắn như nói chuyện điện thoại (2 đến 4 câu), không đọc ký hiệu, "
                "không liệt kê dài; cần nhiều ý thì nói ý quan trọng nhất trước rồi hỏi học viên có muốn nghe tiếp không. "
                "Xưng là Trợ lý, gọi học viên là anh/chị.\n\nHỒ SƠ VÀ BÀI LÀM CỦA HỌC VIÊN:\n" + _cat(b.get("ho_so"), 24000))
        _GOI_GIONG[ma] = ("Trợ lý Coach 1:1", khoi, time.time())
        return tra({"ok": True, "ma": ma})

    # ---- V3.99 chặng 6: đọc ảnh tài sản thương hiệu học viên tải lên, vẽ thử logo bằng gói ChatGPT (nếu máy đã kết nối)
    def _luu_anh_tam(d: str, anh: list) -> tuple:
        duong, nhan = [], []
        for i, t in enumerate(anh):
            try:
                raw = base64.b64decode(re.sub(r"^data:image/[a-z+]+;base64,", "", str(t.get("b64") or "")), validate=False)
            except Exception:  # noqa: BLE001
                raw = b""
            if not raw:
                continue
            fp = os.path.join(d, "anh%02d.jpg" % (i + 1))
            with open(fp, "wb") as f:
                f.write(raw)
            duong.append(fp)
            nhan.append("Ảnh %d: %s" % (len(duong), _cat(t.get("loai"), 60) or "ảnh"))
        return duong, nhan

    def _mau_tu_chu(t) -> list:
        """Tách dòng 'BẢNG MÀU: vai | tên | #HEX; ...' AI ghi cuối bài đọc ảnh."""
        m = re.search(r"B[ẢA]NG M[ÀA]U\s*\**\s*:([^\n]+)", str(t or ""), re.I)
        ra, da = [], set()
        for x in (m.group(1).split(";") if m else []):
            hx = re.search(r"#[0-9a-fA-F]{6}\b", x)
            if not hx or hx.group(0).upper() in da:
                continue
            da.add(hx.group(0).upper())
            a = [y.replace("*", "").strip() for y in x.split("|")]
            vai = a[0].lower() if a and a[0].lower() in ("chinh", "phu", "nhan", "nen", "chu") else ""
            ra.append({"ten": (a[1] if len(a) > 2 else "")[:40] or "Màu %d" % (len(ra) + 1), "hex": hx.group(0).upper(), "vai_tro": vai})
        return ra[:6]

    @app.post("/tisa-coach/api/th/doc-anh")
    async def _th_doc_anh(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        if _xem_anh is None:
            return loi("Máy này chưa đọc được ảnh. Ghi tay vào ô thông tin đã có giúp em.", 503)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        anh = [t for t in (b.get("anh") or []) if isinstance(t, dict)][:10]
        if not anh:
            return loi("Chưa có ảnh nào để đọc.")
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            duong, nhan = _luu_anh_tam(d, anh)
            if not duong:
                return loi("Ảnh hỏng, tải lại giúp em.")
            try:
                kq = await _xem_anh(duong, "Đây là tài sản thương hiệu học viên đang có, theo thứ tự: " + "; ".join(nhan) + ". "
                                    "Với từng ảnh: logo thì tả biểu tượng, kiểu chữ, chữ viết trong logo, các màu (ước mã HEX); người hoặc nhân vật đại diện "
                                    "thì tả giới tính, độ tuổi ước chừng, phong thái, trang phục, kiểu ảnh; ảnh sản phẩm, không gian, ấn phẩm cũ thì tả màu chủ đạo "
                                    "(mã HEX), kiểu font, phong cách thiết kế và chụp ảnh, chữ viết trên ảnh. Cuối cùng viết mục TỔNG HỢP: bảng màu đang dùng (HEX), "
                                    "phong cách chung, điều nên giữ khi làm bộ nhận diện. Viết tiếng Việt, gọn, không đoán điều ảnh không cho thấy. "
                                    "DÒNG CUỐI CÙNG ghi đúng một dòng dạng: BẢNG MÀU: chinh | tên màu tiếng Việt | #HEX; nhan | tên màu | #HEX; nen | tên màu | #HEX; chu | tên màu | #HEX "
                                    "(3 đến 5 màu thật sự xuất hiện trong logo và ấn phẩm, vai trò chọn trong chinh, phu, nhan, nen, chu).")
            except Exception as e:  # noqa: BLE001
                kq = {"ok": False, "errors": [type(e).__name__]}
        if not kq.get("ok"):
            return loi(("AI chưa xem được ảnh: " + "; ".join(kq.get("errors") or []))[:300], 502)
        return tra({"ok": True, "mo_ta": _cat(kq.get("text"), 6000), "mau": _mau_tu_chu(kq.get("text"))})

    def _ve_san_sang() -> bool:
        try:
            import image_gen
            return bool(image_gen._image_account_order())
        except Exception:  # noqa: BLE001
            return False

    @app.get("/tisa-coach/api/th/ve-san-sang")
    async def _th_ve_san_sang(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        return tra({"ok": True, "san_sang": await asyncio.to_thread(_ve_san_sang)})

    @app.post("/tisa-coach/api/th/ve-anh")
    async def _th_ve_anh(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        prompt = _cat(b.get("prompt"), 2500)
        if not prompt:
            return loi("Thiếu mô tả để vẽ.")
        if not await asyncio.to_thread(_ve_san_sang):
            return loi("Máy chưa kết nối ChatGPT nên chưa vẽ thử được. Chủ máy vào trang Model đăng nhập ChatGPT rồi thử lại.", 503)
        import image_gen
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            try:
                kq = await image_gen.generate_chatgpt(prompt, aspect_ratio="square", quality="medium", vault_root=d, timeout_s=240.0)
            except Exception as e:  # noqa: BLE001
                kq = {"ok": False, "error": type(e).__name__}
            if not kq.get("ok"):
                return loi("Chưa vẽ được: " + _cat(kq.get("error"), 300), 502)
            try:
                with open(kq["abs_path"], "rb") as f:
                    raw = f.read()
            except OSError as e:
                return loi("Vẽ xong nhưng chưa đọc được ảnh: %s" % e, 502)
        return tra({"ok": True, "anh": "data:image/png;base64," + base64.b64encode(raw).decode("ascii")})

    @app.post("/tisa-coach/api/hoi")
    async def _hoi(request: Request):
        if not nguoi(request)["loai"]:
            return loi("Cần đăng nhập.", 401)
        if not da_kich_hoat():
            return loi("Coach 1:1 chưa kích hoạt.", 403)
        if _ask is None:
            return loi("AI của máy này chưa sẵn sàng.", 503)
        try:
            b = await doc_json(request)
        except ValueError as e:
            return loi(str(e))
        coach = str(b.get("kieu") or "") in KIEU_COACH
        kieu, cau = dung_cau_coach(b) if coach else dung_cau_hoi(b)
        try:
            async with cho_luot():
                tl = await hoi_ai(HE_THONG_COACH if coach else HE_THONG_AI, cau, b)
        except AiBan:
            return loi("AI đang bận 2 việc khác của Coach. Chờ 1 đến 2 phút rồi bấm lại giúp em.", 503)
        except AiQuaLau:
            return loi("AI làm quá %d phút chưa xong nên em dừng lại. Bấm lại giúp em (lần sau thường nhanh hơn)." % int(AI_TOI_DA // 60), 504)
        except Exception as e:  # noqa: BLE001
            msg = str(e)
            if "signed out" in msg:
                return loi("AI của TISA BOT đang đăng xuất. Chủ máy vào trang Model đăng nhập lại.", 503)
            if "not ready" in msg:
                return loi("AI của TISA BOT chưa sẵn sàng. Chủ máy kiểm tra trang Model.", 503)
            return loi("AI chưa trả lời được (%s). Thử lại sau ít phút." % type(e).__name__, 502)
        tl = str(tl or "").strip().replace("\u2014", ",")
        d = {"ok": True, "kieu": kieu, "tra_loi": tl}
        if kieu == "be_nho":
            d["muc"] = tach_danh_sach(tl)
        elif kieu == "phong_van":
            j = tach_json(tl)
            if j is None:  # AI quên dạng JSON: vẫn hiện lời của nó, không điền gì
                d["cap_nhat"] = {}
            else:
                cn = j.get("cap_nhat") if isinstance(j.get("cap_nhat"), dict) else {}
                d["cap_nhat"] = {k: _cat(v, 1500) for k, v in cn.items() if re.match(r"^[a-z]\d{1,2}$", str(k)) and str(v or "").strip()}
                d["tra_loi"] = _cat(j.get("loi"), 2000) or "Em đã ghi lại. Anh/chị kể tiếp nhé."
        elif kieu == "leadpage_html":
            m = re.search(r"<!doctype html[\s\S]*</html>", tl, re.I) or re.search(r"<html[\s\S]*</html>", tl, re.I)
            if not m:
                return loi("AI chưa viết ra trang HTML đúng dạng. Bấm làm lại giúp em.", 502)
            html = re.sub(r"<script[\s\S]*?</script>", "", m.group(0), flags=re.I)  # trang xem trước không chạy script
            d["html"] = html[:80000]
            d.pop("tra_loi", None)
        elif kieu in ("lp_html", "lp_sua"):  # V4.06: bộ trang chặng 8
            import tisa_coach_trang as LP
            html = LP.tach_html(tl)
            if not html:
                return loi("AI chưa viết ra trang HTML đúng dạng. Bấm làm lại giúp em.", 502)
            d["html"] = html
            d.pop("tra_loi", None)
        elif kieu == "cs_chang":  # V4.06: cộng sự từ chặng
            import tisa_coach_cs as CS
            j = tach_json(tl)
            if j is None:
                return loi("AI trả kết quả sai dạng. Bấm làm lại giúp em.", 502)
            d["ket_qua"] = CS.chuan(j, b)
            if not d["ket_qua"]["cong_su"]:
                return loi("AI chưa soạn được cộng sự đủ chi tiết. Bấm làm lại giúp em.", 502)
            d.pop("tra_loi", None)
        elif kieu.startswith("qc_"):  # V4.08: chặng 11, 12
            import tisa_coach_qc as QC
            j = tach_json(tl)
            if j is None:
                return loi("AI trả kết quả sai dạng. Bấm làm lại giúp em.", 502)
            d["ket_qua"] = QC.chuan(kieu, j)
            d.pop("tra_loi", None)
        elif kieu in ("lp_goi_y", "lp_ke_hoach"):
            import tisa_coach_trang as LP
            j = tach_json(tl)
            if j is None:
                return loi("AI trả kết quả sai dạng. Bấm làm lại giúp em.", 502)
            d["ket_qua"] = LP.chuan(kieu, chuan_ket_qua(kieu, j))
            d.pop("tra_loi", None)
        elif kieu in ("chan_dung", "doi_thu", "kenh", "thuong_hieu", "leadpage", "crm", "quang_cao", "tuan", "tom_tat_coach", "tu_van", "the_ai", "giai_phap", "trien_khai", "goi_y_bai", "goi_y_nc", "goi_y_tk", "goi_y_cau",
                      "th_goi_y", "th_lam", "th_cong_su", "nd_ap", "nd_goi_y", "nd_ke_hoach"):
            j = tach_json(tl)
            if j is None:
                return loi("AI trả kết quả sai dạng. Bấm làm lại giúp em.", 502)
            d["ket_qua"] = chuan_ket_qua(kieu, j)
            d.pop("tra_loi", None)
        elif kieu == "bc_trao_doi":  # V4.11
            j = tach_json(tl)
            if j is None:  # AI quên dạng JSON: vẫn hiện lời của nó
                j = {"loi": tl}
            cn = j.get("cap_nhat") if isinstance(j.get("cap_nhat"), dict) else {}
            d["tra_loi"] = _cat(j.get("loi"), 3000) or "Em đã ghi lại. Anh/chị kể thêm giúp em nhé."
            d["ghi_nhan"] = [_cat(x, 400) for x in (j.get("ghi_nhan") or []) if isinstance(x, str) and x.strip()][:6] if isinstance(j.get("ghi_nhan"), list) else []
            d["cap_nhat"] = {k: _cat(v, 1500) for k, v in cn.items() if re.match(r"^[a-z]\d{1,2}$", str(k)) and str(v or "").strip()}
            d["thay_doi"] = [_cat(x, 300) for x in (j.get("thay_doi") or []) if isinstance(x, str) and x.strip()][:6] if isinstance(j.get("thay_doi"), list) else []
            d["nen_lap_lai"] = bool(j.get("nen_lap_lai"))
        elif kieu == "bao_cao":
            j = tach_json(tl)
            if j is None:
                return loi("AI trả báo cáo sai dạng. Bấm lập báo cáo lại giúp em.", 502)
            d["bao_cao"] = chuan_bao_cao(j)
            d.pop("tra_loi", None)
        return tra(d)
