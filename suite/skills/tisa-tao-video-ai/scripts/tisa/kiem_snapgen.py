#!/usr/bin/env python3
"""Kiểm lại nguyên tắc gọi API SnapGen (miễn phí, không cần khoá, không tốn credit).

SnapGen hay đổi luật: tắt model (veo-3.1-fast, nano-banana-pro...), đổi độ dài, thêm trường (ref_videos).
Script đọc thẳng tài liệu chính thức docs.snapgen.ai, so với lần kiểm trước, rồi báo bằng tiếng Việt:
  - model nào còn dùng được / mới thêm / bị bỏ, tham số nào thêm / bỏ, trang nào đổi chữ;
  - model mà code TISA đang gọi có còn trong danh sách không (không còn = lần tạo sau sẽ lỗi).

  python3 kiem_snapgen.py            # kiểm ngay, in báo cáo
  python3 kiem_snapgen.py --neu-qua 7  # chỉ kiểm nếu lần trước đã quá 7 ngày (các script SnapGen tự gọi kiểu này)
  python3 kiem_snapgen.py --json     # kết quả dạng JSON

Mã thoát: 0 không đổi · 1 tài liệu đã đổi (đọc báo cáo, báo học viên) · 2 code đang dùng model/tham số SnapGen đã bỏ
· 3 không tải được tài liệu (mạng) · 0 kèm dòng "Chưa tới hạn" khi --neu-qua còn hạn.
Báo cáo mới nhất: ~/.tisa-video/snapgen-api-bao-cao.md · mốc so sánh: ~/.tisa-video/snapgen-api-moc.json
(lần đầu so với mốc gốc đi kèm skill: references/tisa/snapgen-api-moc.json).
"""
import argparse
import base64
import difflib
import gzip
import hashlib
import json
import re
import sqlite3
import sys
import time
import urllib.request
from pathlib import Path

NGUON = "https://docs.snapgen.ai/__nuxt_content/docs/sql_dump.txt"
TRANG_DOC = "https://docs.snapgen.ai"
# Các trang TISA dựa vào: tên ngắn -> đuôi đường dẫn trong tài liệu
TRANG = {
    "video": "video-generation.md",          # POST /video-gen/veo (Veo / Omni)
    "anh": "image-generation.md",            # POST /generate_image
    "tai_len": "file-uploads.md",            # POST /uploads
    "lich_su": "history-apis.md",            # GET /history/<uuid>
    "tai_khoan": "billing-credits.md",       # GET /account
    "loi": "errors.md",
}
TEN_TRANG = {"video": "Tạo video Veo/Omni", "anh": "Tạo ảnh", "tai_len": "Tải tệp lên", "lich_su": "Lịch sử / tải kết quả",
             "tai_khoan": "Tài khoản, credit", "loi": "Mã lỗi"}
LINK = {"video": "/resources/video-generation", "anh": "/resources/image-generation", "tai_len": "/resources/file-uploads",
        "lich_su": "/resources/history-apis", "tai_khoan": "/getting-started/billing-credits", "loi": "/getting-started/errors"}
# Những gì code TISA đang gọi (tao_ai.py, server B-roll, broll_ai.py, tao_anh_snapgen.py). Sửa code thì sửa cả đây.
CODE_DUNG = {
    "video": {"model": ["omni-1.2-flash", "veo-3.1-lite"],
              "tham_so": ["prompt", "model", "resolution", "duration", "aspect_ratio", "mode_image", "ref_images", "ref_videos"]},
    "anh": {"model": ["nano-banana-2.1", "nano-banana-3"],
            "tham_so": ["prompt", "model", "aspect_ratio", "resolution", "style", "file_urls"]},
}
THU_MUC = Path.home() / ".tisa-video"
MOC = THU_MUC / "snapgen-api-moc.json"
BAO = THU_MUC / "snapgen-api-bao-cao.md"
MOC_GOC = Path(__file__).resolve().parents[2] / "references" / "tisa" / "snapgen-api-moc.json"


# ---------------------------------------------------------------- đọc tài liệu
def _chu(n, ra):
    """minimark -> chữ thường; mỗi khối một dòng, mục danh sách bắt đầu bằng '- '."""
    if isinstance(n, str):
        ra.append(n)
        return
    if not isinstance(n, list) or not n:
        return
    the = n[0]
    con = n[2:] if len(n) > 1 and isinstance(n[1], dict) else n[1:]
    if the in ("style", "script"):
        return
    khoi = the in ("p", "li", "h1", "h2", "h3", "h4", "pre", "tr", "blockquote", "td", "th")
    if khoi:
        ra.append("\n- " if the == "li" else "\n")
    if the == "pre" and isinstance(n[1], dict) and n[1].get("code"):
        ra.append(n[1]["code"])
        return
    for c in con:
        _chu(c, ra)
        if the in ("td", "th"):
            ra.append(" | ")


def _tham_so(cay):
    """Tên tham số: đoạn mở đầu bằng `ten` rồi tới nhãn kiểu (string/array/integer...)."""
    ds = []

    def di(n):
        if not isinstance(n, list) or not n:
            return
        con = n[2:] if len(n) > 1 and isinstance(n[1], dict) else n[1:]
        if n[0] == "p" and len(con) >= 3 and isinstance(con[0], list) and con[0][:1] == ["code"] and isinstance(con[2], list) and con[2][:1] == ["span"]:
            t = con[0][-1]
            if isinstance(t, str) and re.fullmatch(r"[a-z_]+", t):
                ds.append(t)
        for c in con:
            di(c)
    di(cay)
    return sorted(set(ds))


def _model(chu):
    """Model trong danh sách 'Available models:' (bỏ phần 'Any other model ... không dùng được')."""
    i = chu.find("Available models")
    if i < 0:
        return []
    ds = []
    for dong in chu[i:].split("\n")[1:]:
        dong = dong.strip()
        if not dong:
            continue
        if not dong.startswith("- "):
            break
        m = re.match(r"- ([a-z0-9][a-z0-9.\-]+)", dong)
        if m:
            ds.append(m.group(1))
    return ds


def tai_tai_lieu(cho=30):
    req = urllib.request.Request(NGUON, headers={"User-Agent": "TISA-kiem-snapgen/1.0"})
    with urllib.request.urlopen(req, timeout=cho) as r:
        tho = r.read().decode("utf-8", "replace").strip()
    lenh = json.loads(gzip.decompress(base64.b64decode(tho)).decode("utf-8"))
    db = sqlite3.connect(":memory:")
    for c in lenh:
        try:
            db.execute(c)
        except sqlite3.Error:
            pass
    ket = {}
    for id_, body in db.execute("SELECT id, body FROM _content_docs"):
        ten = next((k for k, duoi in TRANG.items() if re.search(r"[./]%s$" % re.escape(duoi), id_ or "") and "grok" not in id_), None)
        if not ten or ten in ket:
            continue
        try:
            cay = json.loads(body)
        except (TypeError, ValueError):
            continue
        ra = []
        for n in cay.get("value") or []:
            _chu(n, ra)
        chu = re.sub(r"[ \t]+", " ", "".join(ra))
        chu = "\n".join(d.strip() for d in chu.split("\n") if d.strip())
        ket[ten] = {"hash": hashlib.sha256(chu.encode()).hexdigest()[:16], "model": _model(chu),
                    "tham_so": _tham_so(cay.get("value") or []), "chu": chu}
    if "video" not in ket or "anh" not in ket:
        raise RuntimeError("tài liệu SnapGen đổi cấu trúc, không tìm thấy trang tạo video/ảnh")
    return ket


# ---------------------------------------------------------------- so sánh
def so_sanh(cu, moi):
    dong, doi, hong = [], [], []
    for ten, t in moi.items():
        c = (cu.get("trang") or {}).get(ten)
        if not c:
            continue
        if c.get("hash") == t["hash"]:
            continue
        doi.append(ten)
        dong.append("### %s (%s%s)" % (TEN_TRANG[ten], TRANG_DOC, LINK[ten]))
        them_m = [m for m in t["model"] if m not in c.get("model", [])]
        bo_m = [m for m in c.get("model", []) if m not in t["model"]]
        them_t = [m for m in t["tham_so"] if m not in c.get("tham_so", [])]
        bo_t = [m for m in c.get("tham_so", []) if m not in t["tham_so"]]
        if them_m:
            dong.append("- Model MỚI: " + ", ".join(them_m))
        if bo_m:
            dong.append("- Model BỊ BỎ: " + ", ".join(bo_m))
        if them_t:
            dong.append("- Tham số MỚI: " + ", ".join(them_t))
        if bo_t:
            dong.append("- Tham số BỊ BỎ: " + ", ".join(bo_t))
        if c.get("chu"):
            d = [x for x in difflib.unified_diff(c["chu"].split("\n"), t["chu"].split("\n"), lineterm="", n=0)
                 if x[:1] in "+-" and not x.startswith(("+++", "---"))]
            if d:
                dong.append("- Chữ đổi (%d dòng, - là cũ, + là mới):" % len(d))
                dong += ["    " + x[:220] for x in d[:24]]
                if len(d) > 24:
                    dong.append("    … còn %d dòng, mở trang tài liệu để đọc đủ." % (len(d) - 24))
    for ten, dung in CODE_DUNG.items():
        t = moi.get(ten) or {}
        for m in dung["model"]:
            if t.get("model") and m not in t["model"]:
                hong.append("Code TISA đang gọi model `%s` (%s) nhưng tài liệu không còn liệt kê. Model đang có: %s."
                            % (m, TEN_TRANG[ten], ", ".join(t["model"])))
        for p in dung["tham_so"]:
            if t.get("tham_so") and p not in t["tham_so"]:
                hong.append("Code TISA đang gửi tham số `%s` (%s) nhưng tài liệu không còn nhắc." % (p, TEN_TRANG[ten]))
    return dong, doi, hong


def doc_moc():
    for p in (MOC, MOC_GOC):
        try:
            return json.loads(p.read_text(encoding="utf-8")), p
        except Exception:  # noqa: BLE001
            continue
    return {}, None


def kiem(neu_qua=None, im=False):
    """Trả dict {trang_thai, doi, hong, bao_cao}. neu_qua=N: chỉ kiểm khi lần trước quá N ngày."""
    cu, nguon_moc = doc_moc()
    if neu_qua is not None and nguon_moc == MOC and time.time() - float(cu.get("luc", 0)) < neu_qua * 86400:
        return {"trang_thai": "chua_toi_han", "lan_truoc": cu.get("ngay", "")}
    try:
        moi = tai_tai_lieu()
    except Exception as e:  # noqa: BLE001
        return {"trang_thai": "khong_tai_duoc", "loi": str(e)[:200]}
    dong, doi, hong = so_sanh(cu, moi)
    ngay = time.strftime("%d/%m/%Y %H:%M")
    if doi or hong:
        bc = ["# SnapGen đổi nguyên tắc gọi API (kiểm lúc %s)" % ngay,
              "So với lần kiểm %s." % (cu.get("ngay") or "gốc lúc viết code"), ""]
        if hong:
            bc += ["## CẦN SỬA CODE (lần tạo sau có thể lỗi)"] + ["- " + h for h in hong] + [""]
        bc += (["## Trang tài liệu đã đổi"] + dong if dong else []) + ["",
               "Việc cần làm: đọc kỹ các dòng trên, báo học viên bằng lời dễ hiểu (model nào bỏ/thêm, giá, độ dài), "
               "rồi sửa tao_ai.py / B-roll cho khớp trước khi tạo tiếp. Model bị bỏ: SnapGen trả 400 MODEL_NOT_SUPPORTED_BY_GOOGLE, không trừ credit."]
        bao_cao = "\n".join(bc)
        THU_MUC.mkdir(parents=True, exist_ok=True)
        BAO.write_text(bao_cao + "\n", encoding="utf-8")
    else:
        bao_cao = "SnapGen: nguyên tắc gọi API không đổi so với lần kiểm %s. Model video: %s · ảnh: %s." % (
            cu.get("ngay") or "gốc", ", ".join(moi["video"]["model"]), ", ".join(moi["anh"]["model"]))
    THU_MUC.mkdir(parents=True, exist_ok=True)
    MOC.write_text(json.dumps({"luc": time.time(), "ngay": ngay, "trang": moi}, ensure_ascii=False, indent=1), encoding="utf-8")
    if not im:
        print(bao_cao)
    return {"trang_thai": "hong" if hong else ("doi" if doi else "khong_doi"), "doi": doi, "hong": hong, "bao_cao": bao_cao,
            "model_video": moi["video"]["model"], "model_anh": moi["anh"]["model"]}


def kiem_dinh_ky(ngay=7):
    """Các script SnapGen gọi trước khi tạo: tối đa mỗi `ngay` ngày tải tài liệu một lần (miễn phí, ~1 giây).
    Có đổi thì in báo cáo nổi bật để AI báo học viên; lỗi mạng thì im lặng, không chặn việc tạo."""
    try:
        k = kiem(neu_qua=ngay, im=True)
    except Exception:  # noqa: BLE001
        return None
    if k.get("trang_thai") in ("doi", "hong"):
        print("\n" + "=" * 70 + "\nBÁO HỌC VIÊN: " + k["bao_cao"] + "\n" + "=" * 70 + "\n", file=sys.stderr, flush=True)
    return k


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--neu-qua", type=float, help="chỉ kiểm khi lần trước đã quá N ngày")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--ghi-moc-goc", action="store_true", help="(người bảo trì) ghi mốc gốc đi kèm skill sau khi đã sửa code")
    a = ap.parse_args()
    if a.ghi_moc_goc:
        moi = tai_tai_lieu()
        MOC_GOC.write_text(json.dumps({"luc": time.time(), "ngay": time.strftime("%d/%m/%Y"), "trang": moi}, ensure_ascii=False, indent=1),
                           encoding="utf-8")
        return print("Đã ghi mốc gốc:", MOC_GOC)
    k = kiem(a.neu_qua, im=a.json)
    if a.json:
        print(json.dumps({x: y for x, y in k.items()}, ensure_ascii=False, indent=1))
    elif k["trang_thai"] == "chua_toi_han":
        print("Chưa tới hạn kiểm (lần trước %s)." % k.get("lan_truoc"))
    elif k["trang_thai"] == "khong_tai_duoc":
        print("Không tải được tài liệu SnapGen: %s" % k.get("loi"))
    sys.exit({"khong_doi": 0, "chua_toi_han": 0, "doi": 1, "hong": 2, "khong_tai_duoc": 3}[k["trang_thai"]])


if __name__ == "__main__":
    main()
