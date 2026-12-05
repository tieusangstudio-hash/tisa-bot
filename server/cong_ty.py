"""Nhiều công ty trong MỘT bộ não (V4.06, Đợt 1).

Chủ kinh doanh nhiều công ty cùng lúc: mỗi công ty một đội cộng sự, chạy song song (mỗi cộng sự trực page, Zalo của công ty
mình). Không đổi bộ não: trong bộ não có thư mục `cong-ty/<slug>/` cho từng công ty mới, cùng khung thư mục. Dữ liệu đang
có của bộ não là "công ty gốc" (không di chuyển gì, nên không có gì chạy sai sau khi cập nhật).

- Cộng sự mang nhãn `cong_ty: <slug>` trong frontmatter (không có nhãn = công ty gốc). Lời dặn của cộng sự có khối
  "Công ty bạn phụ trách": hồ sơ công ty đó, thư mục làm việc, và luật không đụng dữ liệu công ty khác.
- Nhân bản đội sang công ty khác: chọn cộng sự, chọn kinh nghiệm giữ lại (AI xếp sẵn "cách làm chung" và "riêng công ty
  cũ"), chọn quy trình đi kèm. Mỗi lần nhân bản có phiếu, huỷ được (chuyển bản sao vào 99-luu-tru, không xoá cứng).
- Công cụ đọc/ghi tệp của hub chặn cộng sự đọc thư mục của công ty khác khi lượt chạy biết là cộng sự nào.
"""
from __future__ import annotations

import asyncio
import json
import re
import shutil
import threading
import time
import unicodedata
from pathlib import Path, PurePosixPath

from fastapi import Request   # ở mức mô-đun: có `from __future__ import annotations` thì FastAPI phải tìm được tên này
from fastapi.responses import FileResponse, JSONResponse

GOC = "cong-ty"
TEP_META = "cong-ty.json"
TEP_GOC = "_goc.json"
THU_MUC_PHIEU = "_phieu"
KHUNG = (
    ("01-ho-so", "Hồ sơ doanh nghiệp: giới thiệu, sản phẩm và giá, khách hàng, chính sách, giọng thương hiệu."),
    ("02-kien-thuc", "Kiến thức đã chắt lọc của công ty: câu hỏi thường gặp, kịch bản tư vấn, quy trình nội bộ."),
    ("03-tai-lieu-tho", "Tài liệu thô chưa xử lý: tệp khách gửi, ghi chú họp, số liệu xuất ra."),
    ("04-ket-qua", "Kết quả cộng sự làm ra cho công ty này: bài viết, báo cáo, kịch bản, thiết kế."),
    ("05-du-an", "Từng dự án đang chạy của công ty, mỗi dự án một thư mục."),
)
HO_SO_TOI_DA = 3500
TEN_TOI_DA = 60
_khoa = threading.Lock()
D: dict = {}   # phụ thuộc do main.py gắn vào (gan)


# ------------------------------------------------------------------ tiện ích

def _ascii(s: str) -> str:
    s = (s or "").replace("đ", "d").replace("Đ", "D")
    s = unicodedata.normalize("NFD", s)
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def _gon(s, n=TEN_TOI_DA) -> str:
    return " ".join(str(s or "").split())[:n]


def slug_hop_le(s) -> bool:
    return bool(re.fullmatch(r"[a-z0-9][a-z0-9-]{0,47}", str(s or "")))


def _ghi_json(p: Path, d) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    t = p.with_name(p.name + ".tmp")
    t.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    t.replace(p)


def _doc_json(p: Path, mac_dinh=None):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return mac_dinh


# ------------------------------------------------------------------ danh sách công ty

def ten_goc(root) -> str:
    d = _doc_json(Path(root) / GOC / TEP_GOC, {}) or {}
    return _gon(d.get("ten")) or "Công ty gốc"


# ------------------------------------------------------------------ logo (03/12/2026, chủ máy: "cho phép gắn logo")
# Logo nằm trong thư mục của công ty (cong-ty/<slug>/logo.<đuôi>); công ty gốc dùng cong-ty/_goc/ (thư mục bắt đầu
# bằng "_" nên danh_sach bỏ qua). Chỉ nhận ảnh raster (png, jpg, webp, gif): SVG có thể mang mã chạy nên không nhận.
LOGO_DUOI = {"png": "image/png", "jpg": "image/jpeg", "webp": "image/webp", "gif": "image/gif"}
LOGO_TOI_DA = 1_500_000


def _thu_muc_logo(root, slug) -> Path:
    return Path(root) / GOC / (str(slug) if slug else "_goc")


def tep_logo(root, slug) -> Path | None:
    tm = _thu_muc_logo(root, slug)
    for duoi in LOGO_DUOI:
        p = tm / ("logo." + duoi)
        if p.is_file():
            return p
    return None


def _ban_logo(root, slug) -> str:
    p = tep_logo(root, slug)
    return str(int(p.stat().st_mtime)) if p else ""


def luu_logo(root, slug, anh) -> dict:
    """anh: data URL (data:image/png;base64,...) để đặt logo, hoặc rỗng để bỏ logo."""
    import base64
    slug = str(slug or "")
    if slug and (not slug_hop_le(slug) or not (Path(root) / GOC / slug).is_dir()):
        raise ValueError("Không còn công ty này.")
    tm = _thu_muc_logo(root, slug)
    anh = str(anh or "")
    if anh:
        m = re.match(r"^data:image/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=\s]+)$", anh)
        if not m:
            raise ValueError("Logo cần là ảnh PNG, JPG, WEBP hoặc GIF.")
        try:
            du_lieu = base64.b64decode(m.group(2), validate=False)
        except Exception:
            raise ValueError("Ảnh logo bị lỗi, chọn ảnh khác.")
        if not du_lieu or len(du_lieu) > LOGO_TOI_DA:
            raise ValueError("Ảnh logo cần nhỏ hơn 1,5 MB.")
        duoi = "jpg" if m.group(1).startswith("jp") else m.group(1)
    with _khoa:
        for d in LOGO_DUOI:
            (tm / ("logo." + d)).unlink(missing_ok=True)
        if anh:
            tm.mkdir(parents=True, exist_ok=True)
            (tm / ("logo." + duoi)).write_bytes(du_lieu)
    return tim(root, slug)


def danh_sach(root) -> list:
    """[{slug, ten, nganh, goc, thu_muc, logo}], công ty gốc (slug rỗng) đứng đầu. logo = dấu phiên bản ảnh, rỗng nếu chưa có."""
    root = Path(root)
    ds = [{"slug": "", "ten": ten_goc(root), "nganh": "", "goc": True, "thu_muc": "", "logo": _ban_logo(root, "")}]
    g = root / GOC
    if g.is_dir():
        for p in sorted(g.iterdir()):
            if not p.is_dir() or p.name.startswith(("_", ".")) or not slug_hop_le(p.name):
                continue
            m = _doc_json(p / TEP_META, {}) or {}
            ds.append({"slug": p.name, "ten": _gon(m.get("ten")) or p.name, "nganh": _gon(m.get("nganh"), 120),
                       "goc": False, "thu_muc": "%s/%s" % (GOC, p.name), "tao_luc": m.get("tao_luc", ""),
                       "logo": _ban_logo(root, p.name)})
    return ds


def tim(root, slug) -> dict | None:
    slug = str(slug or "")
    return next((c for c in danh_sach(root) if c["slug"] == slug), None)


def _mau_ho_so(ten, nganh) -> str:
    return (f"# Hồ sơ doanh nghiệp: {ten}\n\n"
            "Cộng sự của công ty này đọc tệp này TRƯỚC khi làm việc. Điền càng đủ, cộng sự trả lời khách càng đúng.\n\n"
            f"## Tên và ngành\n- Tên: {ten}\n- Ngành: {nganh or '(điền ngành nghề)'}\n\n"
            "## Sản phẩm, dịch vụ và giá\n- (tên sản phẩm: giá, điểm nổi bật)\n\n"
            "## Khách hàng mục tiêu\n- (họ là ai, đang gặp vấn đề gì)\n\n"
            "## Kênh bán và liên hệ\n- Fanpage, Zalo, website, số điện thoại, địa chỉ\n\n"
            "## Chính sách\n- Giao hàng, đổi trả, bảo hành, thanh toán\n\n"
            "## Giọng thương hiệu và xưng hô\n- (ví dụ: xưng em, gọi anh chị, thân thiện, không dùng từ lóng)\n\n"
            "## Điều tuyệt đối không làm\n- (ví dụ: không hứa giảm giá khi chưa hỏi chủ)\n")


def tao(root, ten, nganh="") -> dict:
    ten, nganh = _gon(ten), _gon(nganh, 120)
    if len(ten) < 2:
        raise ValueError("Tên công ty cần ít nhất 2 ký tự.")
    root = Path(root)
    with _khoa:
        for c in danh_sach(root):
            if c["ten"].casefold() == ten.casefold():
                raise ValueError("Đã có công ty tên \"%s\"." % ten)
        goc = (_ascii(ten)[:40].strip("-") or "cong-ty")
        if not goc[0].isalnum():
            goc = "ct-" + goc
        slug, n = goc, 2
        while (root / GOC / slug).exists():
            slug, n = "%s-%d" % (goc, n), n + 1
        tm = root / GOC / slug
        for ten_tm, mo_ta in KHUNG:
            (tm / ten_tm).mkdir(parents=True, exist_ok=True)
            (tm / ten_tm / "README.md").write_text("# %s\n\n%s\n" % (ten_tm, mo_ta), encoding="utf-8")
        (tm / "01-ho-so" / "ho-so-doanh-nghiep.md").write_text(_mau_ho_so(ten, nganh), encoding="utf-8")
        _ghi_json(tm / TEP_META, {"ten": ten, "nganh": nganh, "tao_luc": time.strftime("%Y-%m-%d %H:%M")})
    return tim(root, slug)


def doi_ten(root, slug, ten) -> dict:
    ten = _gon(ten)
    if len(ten) < 2:
        raise ValueError("Tên công ty cần ít nhất 2 ký tự.")
    root = Path(root)
    with _khoa:
        if not slug:
            _ghi_json(root / GOC / TEP_GOC, {"ten": ten})
        else:
            p = root / GOC / str(slug) / TEP_META
            if not slug_hop_le(slug) or not p.parent.is_dir():
                raise ValueError("Không còn công ty này.")
            m = _doc_json(p, {}) or {}
            m["ten"] = ten
            _ghi_json(p, m)
    return tim(root, slug)


# ------------------------------------------------------------------ cộng sự theo công ty

def cua(meta) -> str:
    v = str((meta or {}).get("cong_ty") or "").strip()
    return v if slug_hop_le(v) else ""


def ho_so(root, slug, toi_da=HO_SO_TOI_DA) -> str:
    """Chữ trong 01-ho-so của công ty (bỏ README), cắt gọn để đưa vào lời dặn."""
    if not slug:
        return ""
    tm = Path(root) / GOC / slug / "01-ho-so"
    if not tm.is_dir():
        return ""
    ra, con = [], toi_da
    for f in sorted(tm.rglob("*.md")):
        if f.name.lower() == "readme.md" or con <= 0:
            continue
        try:
            t = f.read_text(encoding="utf-8", errors="replace").strip()
        except OSError:
            continue
        if t:
            t = t[:con]
            ra.append(t)
            con -= len(t)
    return "\n\n".join(ra)


def tep_ho_so(root, slug) -> list:
    """Đường dẫn tương đối (so với bộ não) các tệp hồ sơ của công ty: chatbot đọc làm tài liệu."""
    if not slug:
        return []
    tm = Path(root) / GOC / slug / "01-ho-so"
    if not tm.is_dir():
        return []
    return ["%s/%s/01-ho-so/%s" % (GOC, slug, f.relative_to(tm).as_posix())
            for f in sorted(tm.rglob("*.md")) if f.name.lower() != "readme.md"][:20]


def khoi_prompt(root, meta) -> str:
    """Khối thêm vào lời dặn cộng sự. Công ty gốc mà chưa có công ty nào khác: rỗng (y như trước)."""
    try:
        ds = danh_sach(root)
    except OSError:
        return ""
    slug = cua(meta)
    khac = [c for c in ds if c["slug"] and c["slug"] != slug]
    if not slug:
        if not khac:
            return ""
        return ("\n\n# CÔNG TY BẠN PHỤ TRÁCH: %s (công ty gốc của bộ não)\n"
                "- Thư mục `%s/` chứa dữ liệu của các công ty KHÁC (%s), do đội khác phụ trách. KHÔNG đọc, KHÔNG ghi, "
                "KHÔNG dùng thông tin trong đó khi làm việc cho công ty của bạn.\n"
                "- Ngoại lệ duy nhất: việc giao từ Bảng giao việc có ghi `cong_ty` (sự kiện hoặc `lay JOB` có `doanh_nghiep.cong_ty`). "
                "Khi đó chỉ được đọc hồ sơ và ghi kết quả trong đúng `%s/<slug của việc>/`, chỉ chia việc cho người trong `doi` của việc, "
                "và dùng hồ sơ của công ty đó thay cho hồ sơ công ty gốc.\n"
                % (ds[0]["ten"], GOC, ", ".join(c["ten"] for c in khac), GOC))
    ct = next((c for c in ds if c["slug"] == slug), None)
    if not ct:
        return ("\n\n# CÔNG TY BẠN PHỤ TRÁCH\n- Bạn được gắn với công ty `%s` nhưng thư mục của công ty này không còn. Báo chủ "
                "gắn lại công ty cho bạn trước khi trả lời về sản phẩm, giá, khách.\n" % slug)
    tm = ct["thu_muc"]
    hs = ho_so(root, slug)
    L = ["\n\n# === CÔNG TY BẠN PHỤ TRÁCH: %s%s ===" % (ct["ten"], (" (%s)" % ct["nganh"]) if ct["nganh"] else ""),
         "- Bạn làm việc cho công ty này. Mọi câu trả lời về sản phẩm, giá, khách, chính sách, thương hiệu là của %s." % ct["ten"],
         "- Thư mục làm việc của bạn: `%s/` (hồ sơ ở `%s/01-ho-so/`, kiến thức `%s/02-kien-thuc/`, tài liệu thô "
         "`%s/03-tai-lieu-tho/`, kết quả ghi vào `%s/04-ket-qua/`, dự án ở `%s/05-du-an/`)." % (tm, tm, tm, tm, tm, tm),
         "- KHÔNG dùng hồ sơ, sản phẩm, giá, khách của công ty khác. Các thư mục gốc của bộ não (01-ho-so, 02-kien-thuc, "
         "03-tai-lieu-tho, 04-ket-qua, 05-du-an ở ngoài `%s/`) là của %s, không phải của bạn; thư mục `%s/<công ty khác>/` "
         "cũng vậy. Kỹ năng (skills) thì dùng chung được." % (GOC, ds[0]["ten"], GOC),
         "- Hồ sơ của chủ (xưng hô, ngôn ngữ) vẫn áp dụng; phần nghề nghiệp, sản phẩm trong hồ sơ của chủ là của công ty "
         "gốc, khi trái với hồ sơ dưới đây thì theo hồ sơ dưới đây.",
         "- Hồ sơ còn thiếu điều khách hỏi thì nói thật là chưa có thông tin, hỏi lại chủ, KHÔNG lấy của công ty khác bù vào."]
    if hs:
        L.append("\n## Hồ sơ doanh nghiệp %s (từ `%s/01-ho-so/`)\n%s" % (ct["ten"], tm, hs))
    else:
        L.append("- Hồ sơ doanh nghiệp của công ty này còn trống: nhắc chủ điền `%s/01-ho-so/ho-so-doanh-nghiep.md`." % tm)
    return "\n".join(L) + "\n"


def chan(root, meta, rel) -> str:
    """Câu từ chối khi cộng sự (meta) đụng thư mục của công ty khác; rỗng khi được phép."""
    try:
        s = str(rel or "").replace("\\", "/").strip()
        if not s:
            return ""
        p = Path(s)
        if p.is_absolute():
            try:
                p = p.resolve().relative_to(Path(root).resolve())
            except (OSError, ValueError):
                return ""
        parts = [x for x in PurePosixPath(p.as_posix()).parts if x not in ("", ".")]
    except Exception:  # noqa: BLE001
        return ""
    if len(parts) < 2 or parts[0] != GOC or parts[1].startswith(("_", ".")):
        return ""
    mine = cua(meta)
    if parts[1] == mine:
        return ""
    ten = (tim(root, parts[1]) or {}).get("ten") or parts[1]
    return ("ERROR: '%s' thuộc công ty %s, không phải công ty bạn phụ trách nên bạn không được đọc hay ghi ở đó. "
            "Chỉ làm việc trong thư mục công ty của bạn%s." % (rel, ten, (" (`%s/%s/`)" % (GOC, mine)) if mine else ""))


# ------------------------------------------------------------------ kiến thức của cộng sự (để chọn giữ / quên)

def _tach_memory(text: str) -> list:
    """MEMORY.md -> [(tiêu đề mục, dòng)] (mỗi gạch đầu dòng hay đoạn là một mục)."""
    out, muc = [], ""
    for dong in (text or "").splitlines():
        s = dong.strip()
        if not s:
            continue
        if s.startswith("#"):
            muc = s
            continue
        out.append((muc, s[2:].strip() if s.startswith(("- ", "* ")) else s))
    return out


def kien_thuc(brain, slugs) -> dict:
    """{agents: [{slug, ten, cong_ty, tai_lieu, muc: [{id, nguon, nhom, text}]}]}"""
    agents_dir = Path(D["agents_dir"](brain))
    ra = []
    for slug in slugs:
        f = agents_dir / (Path(str(slug)).name + ".md")
        if not f.is_file():
            continue
        meta, _body = D["read_md"](f)
        muc = []
        mem = Path(D["memory_dir"](brain)) / "agents" / f.stem / "MEMORY.md"
        try:
            text = mem.read_text(encoding="utf-8") if mem.is_file() else ""
        except OSError:
            text = ""
        for i, (nhom, dong) in enumerate(_tach_memory(text)):
            nguon = "luat" if "luật" in nhom.lower() else "bai_hoc"
            muc.append({"id": "m%d" % i, "nguon": nguon, "nhom": nhom, "text": dong[:600]})
        for r in D["bai_hoc"](brain, f.stem):
            muc.append({"id": "l%s" % r["id"], "nguon": "bai_hoc", "nhom": "kho", "scope": r.get("scope", ""),
                        "kind": r.get("kind", "method"), "text": str(r.get("text") or "")[:600]})
        tl = (meta or {}).get("assets") or {}
        so_tl = 0
        if isinstance(tl, dict):
            so_tl = sum(len(v) for v in tl.values() if isinstance(v, list))
        elif isinstance(tl, list):
            so_tl = len(tl)
        ra.append({"slug": f.stem, "ten": str(meta.get("name") or f.stem), "role": str(meta.get("role") or ""),
                   "cong_ty": cua(meta), "tai_lieu": so_tl, "muc": muc, "loi_dan": len(_tach_khoi(_body)[1])})
    return {"agents": ra}


_DAU_HIEU_RIENG = re.compile(
    r"(\d[\d.,]*\s*(k|đ|vnđ|vnd|tr|triệu|nghìn|ngàn)\b|giá|học phí|khuyến mãi|ưu đãi|slot|khai giảng|lịch lớp|ngày \d|/\d{1,2}/|"
    r"\d{1,2}/\d{1,2}|fanpage|page |zalo oa|hotline|số điện thoại|địa chỉ|thương hiệu|logo|avatar|voiceid|khách hàng của|"
    r"khóa |khoá |sản phẩm)", re.I)


# Dấu hiệu CHẮC CHẮN là dữ kiện riêng của công ty cũ (số điện thoại, số tài khoản, số tiền, link, email, ngày tháng):
# luôn xếp "riêng" dù AI xếp gì, để không bao giờ mang số liên hệ hay tài khoản ngân hàng của công ty này sang công ty kia.
_CHAC_RIENG = re.compile(
    r"(\b0\d{2,3}[ .\-]?\d{3}[ .\-]?\d{3,4}\b|\+?84[ .\-]?\d{2,3}[ .\-]?\d{3}[ .\-]?\d{3,4}|\b\d{8,}\b|"
    r"\b\d{1,3}([.,]\d{3})+\s*(đ|đồng|vnđ|vnd|k)?\b|\b\d+\s*(k|đ|tr|triệu|nghìn|ngàn)\b|https?://|www\.|\b[\w.-]+@[\w-]+\.\w+|"
    r"\b[\w-]+\.(com|vn|net|org|io)\b|\b\d{1,2}/\d{1,2}(/\d{2,4})?\b|stk|số tài khoản|ngân hàng|vpbank|vietcombank|"
    r"techcombank|mbbank|acb|bidv|agribank|momo|zalo\s*\d)", re.I)


def _doan(items, ten_cu) -> dict:
    """Xếp không cần AI: có tên công ty cũ hay dấu hiệu sản phẩm, giá, lịch, kênh thì là riêng."""
    ten_cu = (ten_cu or "").strip().lower()
    out = {}
    for it in items:
        t = str(it.get("text") or "")
        rieng = (ten_cu and ten_cu in t.lower()) or bool(_DAU_HIEU_RIENG.search(t)) or bool(_CHAC_RIENG.search(t))
        out[str(it.get("id"))] = {"loai": "rieng" if rieng else "chung", "ly_do": "đoán theo từ khoá"}
    return out


_HE_THONG_PL = (
    "Bạn giúp chủ doanh nghiệp nhân bản một cộng sự AI sang làm cho MỘT CÔNG TY KHÁC (khác thương hiệu, khác sản phẩm, "
    "có thể khác người đại diện). Với từng ghi nhớ của cộng sự, chọn:\n"
    "- \"chung\": CHỈ là kỹ thuật, tiêu chuẩn chất lượng hay quy trình làm việc mà công ty nào cũng dùng y nguyên được, "
    "không cần sửa chữ nào. Ví dụ: \"cắt hết đoạn nói lặp, chỉ giữ lần nói cuối\", \"video dọc xuất 9:16 1080x1920, chữ "
    "nằm trong vùng an toàn\", \"xuất Full HD 30fps\", \"luôn lập phương án dựng trước khi làm\".\n"
    "- \"rieng\": có BẤT KỲ chi tiết nào của công ty cũ: tên công ty, thương hiệu, tên sản phẩm, khoá học, lớp, giá, "
    "lịch, ngày, ưu đãi, số slot, fanpage hay kênh cụ thể, TÊN NGƯỜI (người đại diện, người nói, cách xưng hô theo tên), "
    "tên avatar, tên giọng đọc, voiceId, màu và phông thương hiệu, mẫu ảnh bìa riêng, tên công cụ hay bot riêng của công ty.\n"
    "Khi phân vân, hay ghi nhớ trộn cả hai, thì chọn \"rieng\" (chủ sẽ xem lại và tick giữ nếu muốn). Trả về DUY NHẤT một "
    "JSON: {\"<id>\": {\"loai\": \"chung\"|\"rieng\", \"ly_do\": \"<tối đa 12 chữ>\"}, ...} đủ mọi id.")


async def phan_loai(items, ten_cu="") -> dict:
    items = [{"id": str(x.get("id")), "text": str(x.get("text") or "")[:500]} for x in (items or []) if x.get("id")][:300]
    if not items:
        return {"ket_qua": {}, "nguon": "rong"}
    ask = D.get("ask")
    if ask is None:
        try:
            import tisa_quang_cao_ai as A
            ask = A._ASK
        except Exception:  # noqa: BLE001
            ask = None
    doan = _doan(items, ten_cu)
    if ask is None:
        return {"ket_qua": doan, "nguon": "doan", "ghi_chu": "Chưa nối được AI nên em đoán theo từ khoá, anh xem lại giúp."}
    kq, loi = {}, []
    sem = asyncio.Semaphore(3)   # tối đa 3 lượt AI cùng lúc: nhanh mà không dồn máy

    async def _lo(lo):
        cau = ("Công ty cũ: %s\n\nGHI NHỚ:\n%s" % (ten_cu or "(không rõ tên)",
                                                   "\n".join("%s: %s" % (x["id"], x["text"]) for x in lo)))
        async with sem:
            try:
                raw = await asyncio.wait_for(ask(_HE_THONG_PL, cau), 150)
                m = re.search(r"\{.*\}", raw or "", re.S)
                j = json.loads(m.group(0)) if m else {}
                for x in lo:
                    v = j.get(x["id"]) if isinstance(j, dict) else None
                    if isinstance(v, dict) and v.get("loai") in ("chung", "rieng"):
                        kq[x["id"]] = {"loai": v["loai"], "ly_do": _gon(v.get("ly_do"), 80)}
            except Exception as e:  # noqa: BLE001
                loi.append(str(e)[:120] or type(e).__name__)

    await asyncio.gather(*[_lo(items[i:i + 40]) for i in range(0, len(items), 40)])
    loi = loi[0] if loi else ""
    for k, v in doan.items():
        kq.setdefault(k, v)
    # Có nguyên tên công ty cũ, hay số điện thoại, số tài khoản, số tiền, link, ngày tháng thì chắc chắn là riêng.
    ten_thuong = (ten_cu or "").strip().lower()
    for x in items:
        if kq.get(x["id"], {}).get("loai") == "rieng":
            continue
        if len(ten_thuong) >= 3 and ten_thuong in x["text"].lower():
            kq[x["id"]] = {"loai": "rieng", "ly_do": "có tên công ty cũ"}
        elif _CHAC_RIENG.search(x["text"]):
            kq[x["id"]] = {"loai": "rieng", "ly_do": "có số liên hệ, tài khoản, giá, link hay ngày"}
    return {"ket_qua": kq, "nguon": "ai" if not loi else "ai_mot_phan",
            "ghi_chu": ("AI trả lời thiếu một phần (%s), phần còn lại em đoán theo từ khoá." % loi) if loi else ""}


# ------------------------------------------------------------------ viết lại lời dặn thành bản chung

LOI_DAN_DOC_TOI_DA = 120_000
_HE_THONG_VL = (
    "Bạn viết lại LỜI DẶN (system prompt) của một cộng sự AI để nhân bản sang làm cho MỘT CÔNG TY KHÁC. Lời dặn cũ trộn "
    "hai thứ: (1) vai trò, giọng nói, cách làm, kỹ năng nghề (tư vấn, chốt sale, dựng video, viết bài...), và (2) dữ "
    "kiện của công ty cũ (tên công ty, thương hiệu, sản phẩm, khoá học, giá, học phí, ưu đãi, lịch, địa chỉ, số điện "
    "thoại, tên người, fanpage, nhóm Zalo, link, câu trả lời mẫu nhắc sản phẩm cũ).\n"
    "Viết lời dặn MỚI:\n"
    "- GIỮ phần (1): vai trò, tính cách, giọng nhắn, quy trình làm việc, kỹ thuật nghề, luật ứng xử chung. Viết gọn, "
    "có đề mục, tối đa khoảng 6.000 ký tự.\n"
    "- BỎ HẾT phần (2). Chỗ nào cần dữ kiện công ty thì ghi rõ: đọc hồ sơ công ty (thư mục hồ sơ của công ty mình) để "
    "lấy sản phẩm, giá, lịch, địa chỉ; hồ sơ chưa có thì nói sẽ hỏi lại, không tự bịa.\n"
    "- Không nhắc tên công ty cũ, không chép lại bất kỳ con số giá, ngày, địa chỉ nào của công ty cũ.\n"
    "- Tên cộng sự (tên người như \"Hằng\") được giữ nếu là tên vai.\n"
    "Trả về ĐÚNG khuôn sau, không thêm gì khác:\n"
    "VAI_TRO: <một câu mô tả vai, không nhắc sản phẩm cụ thể của công ty cũ>\n"
    "===LOI_DAN===\n"
    "<lời dặn mới, markdown>")


def _tach_khoi(body):
    from tisa_team_sync import BAT_DAU, KET_THUC
    m = re.search(re.escape(BAT_DAU) + r".*?" + re.escape(KET_THUC), body or "", re.S)
    if not m:
        return "", (body or "").strip()
    return m.group(0), ((body[:m.start()] + body[m.end():]).strip())


async def viet_lai(brain, slug, ten_cu="", ten_moi="", nganh="") -> dict:
    from tisa_team_sync import read_agent
    f = Path(D["agents_dir"](brain)) / (Path(str(slug)).name + ".md")
    if not f.is_file():
        return {"ok": False, "error": "Không còn cộng sự này."}
    cur = await asyncio.to_thread(read_agent, f)
    _khoi, than = _tach_khoi(cur["body"])
    vai = str(cur["meta"].get("role") or "")
    ask = D.get("ask")
    if ask is None:
        try:
            import tisa_quang_cao_ai as A
            ask = A._ASK
        except Exception:  # noqa: BLE001
            ask = None
    if ask is None:
        return {"ok": False, "error": "Chưa nối được AI (đăng nhập Claude hoặc ChatGPT trong TISA BOT) nên chưa viết lại được."}
    cau = ("Công ty cũ: %s\nCông ty mới: %s%s\nTên cộng sự: %s\nVai trò cũ: %s\n\nLỜI DẶN CŨ:\n%s" % (
        ten_cu or "(không rõ tên)", ten_moi or "(công ty mới)", (" - ngành: %s" % nganh) if nganh else "",
        cur["meta"].get("name") or slug, vai, than[:LOI_DAN_DOC_TOI_DA]))
    try:
        raw = await asyncio.wait_for(ask(_HE_THONG_VL, cau), 300)
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": "AI chưa viết lại được (%s)." % (str(e)[:120] or type(e).__name__)}
    raw = str(raw or "").strip()
    m = re.search(r"VAI_TRO:\s*(.*?)\n\s*=+\s*LOI_DAN\s*=+\s*\n(.*)", raw, re.S)
    if not m:
        return {"ok": False, "error": "AI trả lời sai khuôn, bấm Thử lại."}
    vai_moi, than_moi = _gon(m.group(1), 300), m.group(2).strip()
    if len(than_moi) < 80:
        return {"ok": False, "error": "Bản viết lại quá ngắn, bấm Thử lại."}
    # Soát lại: số điện thoại, số tài khoản, số tiền, link, email, tên công ty cũ còn sót thì báo chủ xem.
    sot = []
    for m2 in re.finditer(r"\b0\d{2,3}[ .\-]?\d{3}[ .\-]?\d{3,4}\b|\b\d{8,}\b|\b\d{1,3}([.,]\d{3})+\s*(đ|đồng|vnđ|vnd)?|"
                          r"https?://\S+|www\.\S+|\b[\w.-]+@[\w-]+\.\w+", than_moi + "\n" + vai_moi, re.I):
        sot.append(m2.group(0)[:40])
    if ten_cu and len(ten_cu) >= 3 and ten_cu.lower() in (than_moi + vai_moi).lower():
        sot.insert(0, ten_cu)
    return {"ok": True, "role": vai_moi, "body": than_moi[:20000], "do_dai_cu": len(than), "do_dai_moi": len(than_moi),
            "con_sot": list(dict.fromkeys(sot))[:12]}


# ------------------------------------------------------------------ nhân bản đội

def _thay_chu(text, cap) -> str:
    for cu, moi in cap:
        if cu:
            text = re.sub(r"(?<!\w)" + re.escape(cu) + r"(?!\w)", lambda _m, m=moi: m, text, flags=re.I)
    return text


def _doi_slug_quy_trinh(meta: dict, map_slug: dict) -> list:
    """Đổi slug cộng sự trong quy trình; trả các slug không có trong map (thiếu người)."""
    thieu = []
    for khoa in ("steps", "nodes"):
        for st in meta.get(khoa) or []:
            if not isinstance(st, dict):
                continue
            for k in ("agent", "verify_agent"):
                v = str(st.get(k) or "").strip()
                if not v:
                    continue
                if v in map_slug:
                    st[k] = map_slug[v]
                else:
                    thieu.append(v)
    if isinstance(meta.get("agent"), str) and meta["agent"] in map_slug:
        meta["agent"] = map_slug[meta["agent"]]
    return sorted(set(thieu))


def nhan_ban(brain, yeu_cau: dict) -> dict:
    """yeu_cau: {cong_ty, agents: [{slug, ten}], giu: [id mục kiến thức, dạng "<slug>:<id>"], giu_tai_lieu: bool,
    quy_trinh: [slug], thay: [[cũ, mới]]}. Chép, không động vào bản gốc."""
    import yaml
    import tisa_nhan_ban
    from tisa_team_sync import read_agent

    root = Path(D["brain_root"](brain))
    dich = str(yeu_cau.get("cong_ty") or "")
    ct = tim(root, dich)
    if ct is None:
        return {"ok": False, "error": "Chưa chọn công ty đích, hoặc công ty đó không còn."}
    ds_agent = [a for a in (yeu_cau.get("agents") or []) if isinstance(a, dict) and a.get("slug")][:60]
    if not ds_agent:
        return {"ok": False, "error": "Chưa chọn cộng sự nào để nhân bản."}
    giu = set(str(x) for x in (yeu_cau.get("giu") or []))
    giu_tl = bool(yeu_cau.get("giu_tai_lieu"))
    cap = [(_gon(c[0], 120), _gon(c[1], 120)) for c in (yeu_cau.get("thay") or [])
           if isinstance(c, (list, tuple)) and len(c) == 2 and _gon(c[0], 120)][:10]
    agents_dir = Path(D["agents_dir"](brain))
    mem_dir = Path(D["memory_dir"](brain))
    wf_dir = Path(D["workflows_dir"](brain))
    phieu = {"id": time.strftime("%Y%m%d-%H%M%S"), "luc": time.strftime("%Y-%m-%d %H:%M"), "cong_ty": dich,
             "ten_cong_ty": ct["ten"], "agents": [], "quy_trinh": [], "trang_thai": "xong"}
    map_slug, loi = {}, []
    with D["lock"]:
        for a in ds_agent:
            slug = Path(str(a["slug"])).name
            goc = agents_dir / (slug + ".md")
            if not goc.is_file():
                loi.append("Không còn cộng sự %s." % slug)
                continue
            ten = _gon(a.get("ten")) or ("%s (%s)" % (str(read_agent(goc)["meta"].get("name") or slug), ct["ten"]))[:TEN_TOI_DA]
            kq = tisa_nhan_ban.nhan_ban(agents_dir, slug, ten)
            if not kq.get("ok"):
                loi.append("%s: %s" % (slug, kq.get("error")))
                continue
            moi = kq["slug"]
            map_slug[slug] = moi
            f = agents_dir / (moi + ".md")
            cur = read_agent(f)
            meta, body = dict(cur["meta"]), cur["body"]
            if dich:
                meta["cong_ty"] = dich
            else:
                meta.pop("cong_ty", None)
            meta["nhan_ban_tu"] = slug
            if not giu_tl:
                meta.pop("assets", None)
            ld = (yeu_cau.get("loi_dan") or {}).get(slug)
            if isinstance(ld, dict) and len(str(ld.get("body") or "").strip()) >= 80:
                # Lời dặn đã được viết lại thành bản chung (chủ xem và sửa ở bước 3): thay thân, giữ khối đồng bộ Đội Quân.
                khoi, _cu = _tach_khoi(body)
                body = ((khoi + "\n\n") if khoi else "") + str(ld["body"]).strip()[:20000] + "\n"
                if _gon(ld.get("role"), 300):
                    meta["role"] = _gon(ld.get("role"), 300)
            if cap:
                body = _thay_ngoai_khoi(body, cap)   # khối đồng bộ Đội Quân giữ nguyên
            f.write_text("---\n" + yaml.safe_dump(meta, allow_unicode=True, sort_keys=False).strip() + "\n---\n" + body,
                         encoding="utf-8")
            # Kinh nghiệm: chỉ những mục chủ tick giữ.
            mem_cu = mem_dir / "agents" / slug / "MEMORY.md"
            try:
                text = mem_cu.read_text(encoding="utf-8") if mem_cu.is_file() else ""
            except OSError:
                text = ""
            nhom: dict = {}
            for i, (tieu_de, dong) in enumerate(_tach_memory(text)):
                if "%s:m%d" % (slug, i) in giu:
                    nhom.setdefault(tieu_de or "## Ghi nhớ", []).append(_thay_chu(dong, cap))
            mem_moi = mem_dir / "agents" / moi / "MEMORY.md"
            mem_moi.parent.mkdir(parents=True, exist_ok=True)
            mem_moi.write_text("\n\n".join(td + "\n" + "\n".join("- " + d for d in ds) for td, ds in nhom.items())
                               + ("\n" if nhom else ""), encoding="utf-8")
            so_bh = 0
            ds_bh = [r for r in D["bai_hoc"](brain, slug) if "%s:l%s" % (slug, r["id"]) in giu]
            if ds_bh:
                try:
                    so_bh = D["chep_bai_hoc"](brain, moi, [dict(r, text=_thay_chu(str(r.get("text") or ""), cap)) for r in ds_bh])
                except Exception as e:  # noqa: BLE001
                    loi.append("%s: chưa chép được bài học (%s)" % (ten, str(e)[:80]))
            try:
                ghi_moc(brain, moi, slug)     # Đợt 3: mốc để sau này chỉ mời phần bản gốc học THÊM
            except Exception as e:  # noqa: BLE001
                loi.append("%s: chưa ghi được mốc cập nhật (%s)" % (ten, str(e)[:80]))
            phieu["agents"].append({"goc": slug, "moi": moi, "ten": ten, "giu_ghi_nho": sum(len(v) for v in nhom.values()),
                                    "giu_bai_hoc": so_bh})
        for wslug in (yeu_cau.get("quy_trinh") or [])[:40]:
            wslug = Path(str(wslug)).name
            src = wf_dir / (wslug + ".md")
            if not src.is_file():
                continue
            meta, body = D["read_md"](src)
            meta = json.loads(json.dumps(meta, ensure_ascii=False, default=str))
            thieu = _doi_slug_quy_trinh(meta, map_slug)
            if thieu:
                loi.append("Quy trình \"%s\" chưa nhân bản vì thiếu cộng sự: %s." % (meta.get("name") or wslug, ", ".join(thieu)))
                continue
            goc_slug = (_ascii(ct["slug"] or "goc") + "-" + wslug)[:60].strip("-")
            ws, n = goc_slug, 2
            while (wf_dir / (ws + ".md")).exists():
                ws, n = "%s-%d" % (goc_slug, n), n + 1
            meta.update(slug=ws, name=_gon("%s (%s)" % (meta.get("name") or wslug, ct["ten"]), 90),
                        updated=time.strftime("%Y-%m-%d"), nhan_ban_tu=wslug)
            if dich:
                meta["cong_ty"] = dich
            else:
                meta.pop("cong_ty", None)
            D["write_md"](wf_dir / (ws + ".md"), meta, _thay_chu(body, cap))
            phieu["quy_trinh"].append({"goc": wslug, "moi": ws, "ten": meta["name"]})
        phieu["loi"] = loi
        if phieu["agents"] or phieu["quy_trinh"]:
            n = 2
            while (root / GOC / THU_MUC_PHIEU / (phieu["id"] + ".json")).exists():
                phieu["id"] = time.strftime("%Y%m%d-%H%M%S") + "-%d" % n
                n += 1
            _ghi_json(root / GOC / THU_MUC_PHIEU / (phieu["id"] + ".json"), phieu)
    return {"ok": bool(phieu["agents"]), "phieu": phieu, "loi": loi,
            "error": "; ".join(loi) if not phieu["agents"] else ""}


def _thay_ngoai_khoi(body, cap) -> str:
    from tisa_team_sync import BAT_DAU, KET_THUC
    m = re.search(re.escape(BAT_DAU) + r".*?" + re.escape(KET_THUC), body, re.S)
    if not m:
        return _thay_chu(body, cap)
    return _thay_chu(body[:m.start()], cap) + m.group(0) + _thay_chu(body[m.end():], cap)


def ds_phieu(brain) -> list:
    tm = Path(D["brain_root"](brain)) / GOC / THU_MUC_PHIEU
    if not tm.is_dir():
        return []
    ra = [_doc_json(p, None) for p in sorted(tm.glob("*.json"), reverse=True)[:30]]
    return [p for p in ra if isinstance(p, dict)]


def huy(brain, phieu_id) -> dict:
    """Huỷ một lần nhân bản: chuyển bản sao (cộng sự, ghi nhớ, quy trình) vào 99-luu-tru/huy-nhan-ban, không xoá cứng."""
    if not re.fullmatch(r"[0-9-]{8,20}", str(phieu_id or "")):
        return {"ok": False, "error": "Mã phiếu không hợp lệ."}
    root = Path(D["brain_root"](brain))
    pf = root / GOC / THU_MUC_PHIEU / (phieu_id + ".json")
    phieu = _doc_json(pf, None)
    if not isinstance(phieu, dict):
        return {"ok": False, "error": "Không còn phiếu nhân bản này."}
    if phieu.get("trang_thai") == "da_huy":
        return {"ok": True, "phieu": phieu}
    kho = root / "99-luu-tru" / "huy-nhan-ban" / phieu_id
    agents_dir = Path(D["agents_dir"](brain))
    mem_dir = Path(D["memory_dir"](brain))
    wf_dir = Path(D["workflows_dir"](brain))
    with D["lock"]:
        for a in phieu.get("agents") or []:
            moi = Path(str(a.get("moi") or "")).name
            if not moi:
                continue
            for src, dst in ((agents_dir / (moi + ".md"), kho / "agents" / (moi + ".md")),
                             (mem_dir / "agents" / moi, kho / "memory" / moi)):
                if src.exists():
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    shutil.move(str(src), str(dst))
            try:
                D["nghi"](brain, moi)
            except Exception:  # noqa: BLE001
                pass
        for w in phieu.get("quy_trinh") or []:
            moi = Path(str(w.get("moi") or "")).name
            src = wf_dir / (moi + ".md")
            if moi and src.exists():
                (kho / "workflows").mkdir(parents=True, exist_ok=True)
                shutil.move(str(src), str(kho / "workflows" / (moi + ".md")))
        phieu["trang_thai"] = "da_huy"
        phieu["huy_luc"] = time.strftime("%Y-%m-%d %H:%M")
        _ghi_json(pf, phieu)
    return {"ok": True, "phieu": phieu}


def gan_cong_ty(brain, slug, cong_ty) -> dict:
    import yaml
    from tisa_team_sync import read_agent
    root = Path(D["brain_root"](brain))
    if cong_ty and tim(root, cong_ty) is None:
        return {"ok": False, "error": "Không còn công ty này."}
    f = Path(D["agents_dir"](brain)) / (Path(str(slug)).name + ".md")
    with D["lock"]:
        if not f.is_file():
            return {"ok": False, "error": "Không còn cộng sự này."}
        cur = read_agent(f)
        meta = dict(cur["meta"])
        if cong_ty:
            meta["cong_ty"] = cong_ty
        else:
            meta.pop("cong_ty", None)
        f.write_text("---\n" + yaml.safe_dump(meta, allow_unicode=True, sort_keys=False).strip() + "\n---\n" + cur["body"],
                     encoding="utf-8")
    return {"ok": True}


# ------------------------------------------------------------------ Đợt 3: cập nhật bản sao từ bản gốc

TEP_MOC = "_tu-goc.json"          # memory/agents/<bản sao>/_tu-goc.json: những gì bản gốc đã có lúc nhân bản hoặc lần cập nhật trước
THU_MUC_CAP_NHAT = "cap-nhat"     # cong-ty/_phieu/cap-nhat/<id>.json + <id>/ (bản lưu để hoàn tác)


def _bam(t) -> str:
    import hashlib
    return hashlib.sha1(re.sub(r"\s+", " ", str(t or "")).strip().lower().encode("utf-8")).hexdigest()[:16]


def _than_loi_dan(f: Path) -> str:
    try:
        _meta, body = D["read_md"](f)
    except Exception:  # noqa: BLE001
        return ""
    return _tach_khoi(body)[1]


def ghi_moc(brain, moi, goc) -> None:
    """Chụp mốc bản gốc cho bản sao: các mục kinh nghiệm, kỹ năng và lời dặn bản gốc đang có. Lần cập nhật sau chỉ mời phần mới hơn mốc."""
    agents_dir = Path(D["agents_dir"](brain))
    fg = agents_dir / (goc + ".md")
    if not fg.is_file():
        return
    meta, _b = D["read_md"](fg)
    kt = kien_thuc(brain, [goc])["agents"]
    muc = kt[0]["muc"] if kt else []
    _ghi_json(Path(D["memory_dir"](brain)) / "agents" / moi / TEP_MOC, {
        "goc": goc, "luc": time.strftime("%Y-%m-%d %H:%M"), "da_biet": sorted({_bam(x["text"]) for x in muc}),
        "ky_nang": [str(s) for s in (meta.get("skills") or [])], "loi_dan": _bam(_than_loi_dan(fg))})


def xem_cap_nhat(brain, slug) -> dict:
    """Điều bản gốc mới học thêm từ lúc nhân bản (hoặc lần cập nhật trước) mà bản sao chưa có."""
    root = Path(D["brain_root"](brain))
    agents_dir = Path(D["agents_dir"](brain))
    slug = Path(str(slug or "")).name
    f = agents_dir / (slug + ".md")
    if not f.is_file():
        return {"ok": False, "error": "Không còn cộng sự này."}
    meta, _b = D["read_md"](f)
    goc = Path(str(meta.get("nhan_ban_tu") or "")).name
    fg = agents_dir / (goc + ".md")
    if not goc or not fg.is_file():
        return {"ok": False, "error": "Cộng sự này không phải bản nhân bản, hoặc bản gốc không còn."}
    meta_g, _bg = D["read_md"](fg)
    moc = _doc_json(Path(D["memory_dir"](brain)) / "agents" / slug / TEP_MOC, None)
    if not (isinstance(moc, dict) and moc.get("goc") == goc):
        moc = None
    kt = {a["slug"]: a for a in kien_thuc(brain, [goc, slug])["agents"]}
    cua_goc = (kt.get(goc) or {}).get("muc") or []
    cua_sao = {_bam(x["text"]) for x in (kt.get(slug) or {}).get("muc") or []}
    da_biet = set(moc.get("da_biet") or []) if moc else set()
    moi = [x for x in cua_goc if _bam(x["text"]) not in da_biet and _bam(x["text"]) not in cua_sao]
    sk_sao = [str(s) for s in (meta.get("skills") or [])]
    sk_moc = set(moc.get("ky_nang") or []) if moc else set()
    ky_nang = [str(s) for s in (meta_g.get("skills") or []) if str(s) not in sk_sao and str(s) not in sk_moc]
    ct_g = tim(root, cua(meta_g)) or {}
    return {"ok": True, "slug": slug, "ten": str(meta.get("name") or slug), "co_moc": bool(moc),
            "goc": {"slug": goc, "ten": str(meta_g.get("name") or goc), "cong_ty": ct_g.get("ten") or ""},
            "muc": moi, "ky_nang": ky_nang,
            "loi_dan_doi": bool(moc and moc.get("loi_dan") and moc["loi_dan"] != _bam(_than_loi_dan(fg)))}


def _chen_memory(text: str, tieu_de: str, dong: list) -> str:
    """Thêm các dòng vào cuối mục `tieu_de` của MEMORY.md, không đụng phần còn lại. Chưa có mục thì thêm mục ở cuối."""
    L = (text or "").splitlines()
    i = next((k for k, s in enumerate(L) if s.strip() == tieu_de), None)
    moi = ["- " + d for d in dong]
    if i is None:
        L = (L + [""] if L and L[-1].strip() else L) + [tieu_de] + moi
    else:
        j = next((k for k in range(i + 1, len(L)) if L[k].strip().startswith("#")), len(L))
        while j > i + 1 and not L[j - 1].strip():
            j -= 1
        L[j:j] = moi
    return "\n".join(L).rstrip() + "\n"


def _bo_muc(text: str, tieu_de: str) -> str:
    """Bỏ mục `tieu_de` (tới tiêu đề kế tiếp) khỏi MEMORY.md."""
    L = (text or "").splitlines()
    i = next((k for k, s in enumerate(L) if s.strip() == tieu_de), None)
    if i is None:
        return text or ""
    j = next((k for k in range(i + 1, len(L)) if L[k].strip().startswith("#")), len(L))
    return "\n".join(L[:i] + L[j:]).rstrip() + ("\n" if L[:i] + L[j:] else "")


def ap_cap_nhat(brain, slug, giu, ky_nang, cap=None) -> dict:
    """Mang các mục chủ tick (và kỹ năng mới) từ bản gốc sang bản sao. Có phiếu và bản lưu để hoàn tác."""
    import yaml
    from tisa_team_sync import read_agent
    xem = xem_cap_nhat(brain, slug)
    if not xem.get("ok"):
        return xem
    slug = xem["slug"]
    root = Path(D["brain_root"](brain))
    agents_dir = Path(D["agents_dir"](brain))
    mem_dir = Path(D["memory_dir"](brain)) / "agents" / slug
    giu = {str(x) for x in (giu or [])}
    cap = [(_gon(c[0], 120), _gon(c[1], 120)) for c in (cap or []) if isinstance(c, (list, tuple)) and len(c) == 2 and _gon(c[0], 120)][:10]
    chon = [x for x in xem["muc"] if x["id"] in giu]
    sk = [s for s in (ky_nang or []) if s in xem["ky_nang"]]
    pid = time.strftime("%Y%m%d-%H%M%S")
    tm = root / GOC / THU_MUC_PHIEU / THU_MUC_CAP_NHAT
    n = 2
    while (tm / (pid + ".json")).exists():
        pid = time.strftime("%Y%m%d-%H%M%S") + "-%d" % n
        n += 1
    luu = tm / pid
    f = agents_dir / (slug + ".md")
    mem = mem_dir / "MEMORY.md"
    moc_f = mem_dir / TEP_MOC
    with D["lock"]:
        luu.mkdir(parents=True, exist_ok=True)
        for src in (f, mem, moc_f):
            if src.is_file():
                shutil.copy2(src, luu / src.name)
        if chon:
            luat = [_thay_chu(x["text"], cap) for x in chon if x.get("nguon") == "luat"]
            bai = [_thay_chu(x["text"], cap) for x in chon if x.get("nguon") != "luat"]
            try:
                text = mem.read_text(encoding="utf-8") if mem.is_file() else ""
            except OSError:
                text = ""
            if luat:
                text = _chen_memory(text, "## Luật chủ dặn", luat)
            if bai:
                text = _chen_memory(text, "## Bài học (tự học)", bai)
            mem.parent.mkdir(parents=True, exist_ok=True)
            mem.write_text(text, encoding="utf-8")
        if sk:
            cur = read_agent(f)
            meta = dict(cur["meta"])
            meta["skills"] = list(dict.fromkeys([str(s) for s in (meta.get("skills") or [])] + sk))
            f.write_text("---\n" + yaml.safe_dump(meta, allow_unicode=True, sort_keys=False).strip() + "\n---\n" + cur["body"],
                         encoding="utf-8")
        # Mốc mới: mọi thứ vừa mời (giữ hay bỏ) coi như đã xem, lần sau không mời lại.
        moc = _doc_json(moc_f, None) if xem["co_moc"] else None
        if not isinstance(moc, dict):
            kt = kien_thuc(brain, [slug])["agents"]
            moc = {"goc": xem["goc"]["slug"], "da_biet": [_bam(x["text"]) for x in (kt[0]["muc"] if kt else [])], "ky_nang": [], "loi_dan": ""}
        meta_g, _bg = D["read_md"](agents_dir / (xem["goc"]["slug"] + ".md"))
        moc["da_biet"] = sorted(set(moc.get("da_biet") or []) | {_bam(x["text"]) for x in xem["muc"]})
        moc["ky_nang"] = [str(s) for s in (meta_g.get("skills") or [])]
        moc["loi_dan"] = _bam(_than_loi_dan(agents_dir / (xem["goc"]["slug"] + ".md")))
        moc["luc"] = time.strftime("%Y-%m-%d %H:%M")
        _ghi_json(moc_f, moc)
        phieu = {"id": pid, "loai": "cap_nhat", "luc": time.strftime("%Y-%m-%d %H:%M"), "slug": slug, "ten": xem["ten"],
                 "goc": xem["goc"]["slug"], "so_muc": len(chon), "ky_nang": sk, "bo_qua": len(xem["muc"]) - len(chon),
                 "co_tep": [p.name for p in luu.iterdir()], "trang_thai": "xong"}
        _ghi_json(tm / (pid + ".json"), phieu)
    return {"ok": True, "phieu": phieu}


# ------------------------------------------------------------------ Thiết lập lại một cộng sự (sau khi đã tạo công ty)
# Cùng cách làm với bước 3 nhân bản: mọi ghi nhớ bản gốc (tick là có, bỏ tick là quên), ghi nhớ cộng sự tự học ở công ty
# này, lời dặn (giữ hay AI viết lại bản chung), tài liệu đính kèm bản gốc, đổi tên. Lưu một lần, có phiếu để hoàn tác.

def _giong(a, b) -> bool:
    """Hai ghi nhớ là một (bản sao có thể đã đổi tên công ty khi nhân bản)."""
    import difflib
    a, b = re.sub(r"\s+", " ", str(a or "")).strip().lower(), re.sub(r"\s+", " ", str(b or "")).strip().lower()
    if not a or not b:
        return False
    return a == b or difflib.SequenceMatcher(None, a, b).ratio() >= 0.8


def _ds_tai_lieu(tl) -> list:
    if isinstance(tl, dict):
        return [x for v in tl.values() if isinstance(v, list) for x in v]
    return list(tl) if isinstance(tl, list) else []


def _gop_tai_lieu(cua_sao, cua_goc):
    """Thêm tài liệu bản gốc mà bản sao chưa có, giữ nguyên dạng (dict theo nhóm hay list)."""
    def k(x):
        return json.dumps(x, sort_keys=True, ensure_ascii=False, default=str)
    if isinstance(cua_goc, dict):
        ra = dict(cua_sao) if isinstance(cua_sao, dict) else ({"docs": list(cua_sao)} if isinstance(cua_sao, list) and cua_sao else {})
        for nhom, ds in cua_goc.items():
            if not isinstance(ds, list):
                continue
            cu = list(ra.get(nhom) or [])
            co = {k(x) for x in cu}
            ra[nhom] = cu + [x for x in ds if k(x) not in co]
        return ra
    if isinstance(cua_goc, list):
        if isinstance(cua_sao, dict):
            ra = dict(cua_sao)
            co = {k(x) for x in _ds_tai_lieu(cua_sao)}
            them = [x for x in cua_goc if k(x) not in co]
            if them:
                ra["docs"] = list(ra.get("docs") or []) + them
            return ra
        cu = list(cua_sao or [])
        co = {k(x) for x in cu}
        return cu + [x for x in cua_goc if k(x) not in co]
    return cua_sao


def xem_thiet_lap(brain, slug) -> dict:
    root = Path(D["brain_root"](brain))
    agents_dir = Path(D["agents_dir"](brain))
    slug = Path(str(slug or "")).name
    f = agents_dir / (slug + ".md")
    if not slug or not f.is_file():
        return {"ok": False, "error": "Không còn cộng sự này."}
    meta, _b = D["read_md"](f)
    goc = Path(str(meta.get("nhan_ban_tu") or "")).name
    fg = agents_dir / (goc + ".md") if goc else None
    co_goc = bool(fg and fg.is_file())
    kt = {a["slug"]: a for a in kien_thuc(brain, [slug] + ([goc] if co_goc else []))["agents"]}
    sao = (kt.get(slug) or {}).get("muc") or []
    da_khop = set()
    muc_goc = []
    if co_goc:
        for x in (kt.get(goc) or {}).get("muc") or []:
            m = next((y for y in sao if y["id"] not in da_khop and _giong(x["text"], y["text"])), None)
            if m:
                da_khop.add(m["id"])
            muc_goc.append(dict(x, id="g:" + x["id"], da_co=bool(m), khoa=bool(m and m["id"].startswith("l"))))
    muc_rieng = [dict(y, id="s:" + y["id"], da_co=True, khoa=y["id"].startswith("l")) for y in sao if y["id"] not in da_khop]
    meta_g = D["read_md"](fg)[0] if co_goc else {}
    tl_goc = _ds_tai_lieu(meta_g.get("assets"))
    co_tl = {json.dumps(x, sort_keys=True, ensure_ascii=False, default=str) for x in _ds_tai_lieu(meta.get("assets"))}
    tl_thieu = [x for x in tl_goc if json.dumps(x, sort_keys=True, ensure_ascii=False, default=str) not in co_tl]
    sk_sao = [str(s) for s in (meta.get("skills") or [])]
    ct = tim(root, cua(meta)) or {}
    ct_g = (tim(root, cua(meta_g)) or {}) if co_goc else {}
    return {"ok": True, "slug": slug, "ten": str(meta.get("name") or slug), "role": str(meta.get("role") or ""),
            "loi_dan": len(_than_loi_dan(f)), "cong_ty": {"slug": ct.get("slug") or "", "ten": ct.get("ten") or "", "nganh": ct.get("nganh") or ""},
            "goc": ({"slug": goc, "ten": str(meta_g.get("name") or goc), "cong_ty": ct_g.get("ten") or ""} if co_goc else None),
            "muc_goc": muc_goc, "muc_rieng": muc_rieng, "tai_lieu_thieu": len(tl_thieu), "tai_lieu_goc": len(tl_goc),
            "ky_nang": [str(s) for s in (meta_g.get("skills") or []) if str(s) not in sk_sao]}


def _bo_dong_memory(text: str, bo: set) -> str:
    """Bỏ các mục (số thứ tự như _tach_memory) khỏi MEMORY.md, giữ nguyên phần còn lại."""
    out, i = [], 0
    for dong in (text or "").splitlines():
        s = dong.strip()
        if s and not s.startswith("#"):
            if i in bo:
                i += 1
                continue
            i += 1
        out.append(dong)
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).rstrip() + "\n"


def ap_thiet_lap(brain, slug, yc: dict) -> dict:
    """yc: {giu: [id], loi_dan: {role, body} | None, tai_lieu: bool, ky_nang: [..], thay: [[cũ, mới]]}."""
    import yaml
    from tisa_team_sync import read_agent
    xem = xem_thiet_lap(brain, slug)
    if not xem.get("ok"):
        return xem
    slug = xem["slug"]
    root = Path(D["brain_root"](brain))
    agents_dir = Path(D["agents_dir"](brain))
    mem_dir = Path(D["memory_dir"](brain)) / "agents" / slug
    giu = {str(x) for x in (yc.get("giu") or [])}
    cap = [(_gon(c[0], 120), _gon(c[1], 120)) for c in (yc.get("thay") or [])
           if isinstance(c, (list, tuple)) and len(c) == 2 and _gon(c[0], 120)][:10]
    them = [x for x in xem["muc_goc"] if not x["da_co"] and x["id"] in giu]
    quen = [x for x in xem["muc_goc"] + xem["muc_rieng"] if x["da_co"] and not x["khoa"] and x["id"] not in giu]
    # id của mục trong bản sao (m<i>) cần bỏ: mục riêng thì có sẵn; mục bản gốc thì dò lại mục khớp trong bản sao
    kt_sao = (kien_thuc(brain, [slug])["agents"] or [{}])[0].get("muc") or []
    bo, dung = set(), set()
    for x in quen:
        if x["id"].startswith("s:"):
            bo.add(int(x["id"][3:]))
            dung.add(x["id"][2:])
        else:
            m = next((y for y in kt_sao if y["id"].startswith("m") and y["id"] not in dung and _giong(x["text"], y["text"])), None)
            if m:
                bo.add(int(m["id"][1:]))
                dung.add(m["id"])
    ld = yc.get("loi_dan") if isinstance(yc.get("loi_dan"), dict) else None
    if ld and len(str(ld.get("body") or "").strip()) < 80:
        return {"ok": False, "error": "Lời dặn viết lại quá ngắn, anh xem lại hoặc chọn Giữ nguyên."}
    sk = [s for s in (yc.get("ky_nang") or []) if s in xem["ky_nang"]]
    tl = bool(yc.get("tai_lieu")) and xem["tai_lieu_thieu"] > 0
    pid = time.strftime("%Y%m%d-%H%M%S")
    tm = root / GOC / THU_MUC_PHIEU / THU_MUC_CAP_NHAT
    n = 2
    while (tm / (pid + ".json")).exists():
        pid = time.strftime("%Y%m%d-%H%M%S") + "-%d" % n
        n += 1
    luu = tm / pid
    f = agents_dir / (slug + ".md")
    mem = mem_dir / "MEMORY.md"
    moc_f = mem_dir / TEP_MOC
    with D["lock"]:
        luu.mkdir(parents=True, exist_ok=True)
        for src in (f, mem, moc_f):
            if src.is_file():
                shutil.copy2(src, luu / src.name)
        if them or bo:
            try:
                text = mem.read_text(encoding="utf-8") if mem.is_file() else ""
            except OSError:
                text = ""
            if bo:
                text = _bo_dong_memory(text, bo)
            luat = [_thay_chu(x["text"], cap) for x in them if x.get("nguon") == "luat"]
            bai = [_thay_chu(x["text"], cap) for x in them if x.get("nguon") != "luat"]
            if luat:
                text = _chen_memory(text, "## Luật chủ dặn", luat)
            if bai:
                text = _chen_memory(text, "## Bài học (tự học)", bai)
            mem.parent.mkdir(parents=True, exist_ok=True)
            mem.write_text(text, encoding="utf-8")
        if ld or sk or tl:
            cur = read_agent(f)
            meta, body = dict(cur["meta"]), cur["body"]
            if ld:
                khoi, _cu = _tach_khoi(body)
                body = ((khoi + "\n\n") if khoi else "") + str(ld["body"]).strip()[:20000] + "\n"
                if _gon(ld.get("role"), 300):
                    meta["role"] = _gon(ld.get("role"), 300)
                if cap:
                    body = _thay_ngoai_khoi(body, cap)
            if sk:
                meta["skills"] = list(dict.fromkeys([str(s) for s in (meta.get("skills") or [])] + sk))
            if tl:
                meta_g = D["read_md"](agents_dir / (xem["goc"]["slug"] + ".md"))[0]
                meta["assets"] = _gop_tai_lieu(meta.get("assets"), meta_g.get("assets"))
            f.write_text("---\n" + yaml.safe_dump(meta, allow_unicode=True, sort_keys=False).strip() + "\n---\n" + body,
                         encoding="utf-8")
        if xem["goc"]:
            # Mốc: mọi điều bản gốc đang có coi như đã xem, nút "Cập nhật từ bản gốc" chỉ mời điều bản gốc học sau lúc này.
            fg = agents_dir / (xem["goc"]["slug"] + ".md")
            moc = _doc_json(moc_f, None)
            if not (isinstance(moc, dict) and moc.get("goc") == xem["goc"]["slug"]):
                moc = {"goc": xem["goc"]["slug"], "da_biet": [], "ky_nang": [], "loi_dan": ""}
            moc["da_biet"] = sorted(set(moc.get("da_biet") or []) | {_bam(x["text"]) for x in xem["muc_goc"]})
            moc["ky_nang"] = [str(s) for s in (D["read_md"](fg)[0].get("skills") or [])]
            moc["loi_dan"] = _bam(_than_loi_dan(fg))
            moc["luc"] = time.strftime("%Y-%m-%d %H:%M")
            mem_dir.mkdir(parents=True, exist_ok=True)
            _ghi_json(moc_f, moc)
        phieu = {"id": pid, "loai": "thiet_lap", "luc": time.strftime("%Y-%m-%d %H:%M"), "slug": slug, "ten": xem["ten"],
                 "goc": (xem["goc"] or {}).get("slug", ""), "so_muc": len(them), "so_quen": len(bo), "ky_nang": sk,
                 "loi_dan": bool(ld), "tai_lieu": xem["tai_lieu_thieu"] if tl else 0,
                 "co_tep": [p.name for p in luu.iterdir()], "trang_thai": "xong"}
        _ghi_json(tm / (pid + ".json"), phieu)
    return {"ok": True, "phieu": phieu}


def huy_cap_nhat(brain, pid) -> dict:
    """Trả bản sao về đúng như trước lần cập nhật (lời dặn, ghi nhớ, mốc)."""
    if not re.fullmatch(r"[0-9-]{8,20}", str(pid or "")):
        return {"ok": False, "error": "Mã phiếu không hợp lệ."}
    tm = Path(D["brain_root"](brain)) / GOC / THU_MUC_PHIEU / THU_MUC_CAP_NHAT
    phieu = _doc_json(tm / (pid + ".json"), None)
    if not isinstance(phieu, dict):
        return {"ok": False, "error": "Không còn phiếu cập nhật này."}
    if phieu.get("trang_thai") == "da_huy":
        return {"ok": True, "phieu": phieu}
    slug = Path(str(phieu.get("slug") or "")).name
    dich = {slug + ".md": Path(D["agents_dir"](brain)) / (slug + ".md"),
            "MEMORY.md": Path(D["memory_dir"](brain)) / "agents" / slug / "MEMORY.md",
            TEP_MOC: Path(D["memory_dir"](brain)) / "agents" / slug / TEP_MOC}
    co = set(phieu.get("co_tep") or [])
    with D["lock"]:
        for ten, p in dich.items():
            if ten in co and (tm / pid / ten).is_file():
                shutil.copy2(tm / pid / ten, p)
            elif ten != slug + ".md" and p.is_file():
                p.unlink()      # trước lần cập nhật chưa có tệp này (MEMORY.md hoặc mốc): bỏ đi cho đúng như cũ
        phieu["trang_thai"] = "da_huy"
        phieu["huy_luc"] = time.strftime("%Y-%m-%d %H:%M")
        _ghi_json(tm / (pid + ".json"), phieu)
    return {"ok": True, "phieu": phieu}


# ------------------------------------------------------------------ Đợt 3: tổng quan nhiều công ty

def _tach_muc_ho_so(text) -> dict:
    """{tiêu đề mục ##: [dòng có chữ]}"""
    out, muc = {}, None
    for dong in (text or "").splitlines():
        if dong.startswith("## "):
            muc = dong[3:].strip()
            out.setdefault(muc, [])
        elif muc and dong.strip():
            out[muc].append(re.sub(r"\s+", " ", dong.strip()))
    return out


def _ho_so_thieu(root, slug) -> dict:
    """Mục nào của hồ sơ công ty còn y nguyên chữ mẫu lúc tạo công ty. Công ty gốc dùng hồ sơ của bộ não nên không xét."""
    if not slug:
        return {"xet": False}
    tep = Path(root) / GOC / slug / "01-ho-so" / "ho-so-doanh-nghiep.md"
    try:
        text = tep.read_text(encoding="utf-8")
    except OSError:
        return {"xet": True, "co": False, "thieu": []}
    ct = tim(root, slug) or {}
    mau = _tach_muc_ho_so(_mau_ho_so(ct.get("ten") or slug, ct.get("nganh") or ""))
    thieu = [muc for muc, dong in _tach_muc_ho_so(text).items()
             if muc != "Tên và ngành" and (not dong or (muc in mau and set(dong) <= set(mau[muc])))]   # tên, ngành điền sẵn lúc tạo
    return {"xet": True, "co": True, "thieu": thieu[:8]}


def _viec_bang() -> dict | None:
    """{slug công ty: {dang, cho_duyet, xong}} đọc thẳng (chỉ đọc) bảng giao việc trên máy. Bảng đặt ngoài: None."""
    import os
    import sqlite3
    p = Path(os.getenv("DOI_QUAN_HOME") or (Path.home() / ".doi-quan-ai")) / "board.sqlite"
    if not p.is_file():
        return None
    try:
        con = sqlite3.connect("file:%s?mode=ro" % p.as_posix(), uri=True, timeout=3)
        try:
            rows = con.execute("SELECT json_extract(data,'$.congTy'), json_extract(data,'$.status'), count(*) FROM docs "
                               "WHERE col='results' AND coalesce(json_extract(data,'$.demo'),0) IN (0,'false') GROUP BY 1,2").fetchall()
        finally:
            con.close()
    except sqlite3.Error:
        return None
    out: dict = {}
    for ct, st, n in rows:
        d = out.setdefault(str(ct or ""), {"dang": 0, "cho_duyet": 0, "xong": 0})
        st = str(st or "")
        if st == "xong" or st == "dung":
            d["xong"] += n
        elif st == "cho-duyet":
            d["cho_duyet"] += n
        else:
            d["dang"] += n
    return out


def tong_quan(brain) -> dict:
    root = Path(D["brain_root"](brain))
    ds = danh_sach(root)
    theo = {c["slug"]: dict(c, slugs=[], ban_sao=[], cap_nhat=0, bot=0, bot_bat=0) for c in ds}
    for f in sorted(Path(D["agents_dir"](brain)).glob("*.md")):
        if f.stem.startswith("_") or f.stem == "tisa-core":
            continue
        meta, _b = D["read_md"](f)
        c = theo.get(cua(meta))
        if c is None:
            continue
        c["slugs"].append(f.stem)
        if meta.get("nhan_ban_tu"):
            c["ban_sao"].append(f.stem)
    for c in theo.values():
        for s in c["ban_sao"][:40]:
            try:
                x = xem_cap_nhat(brain, s)
                if x.get("ok") and (x["muc"] or x["ky_nang"]):
                    c["cap_nhat"] += 1
            except Exception:  # noqa: BLE001
                pass
    cua_slug = {s: k for k, c in theo.items() for s in c["slugs"]}
    try:
        for slug, bat in D["ds_bot"](brain):
            k = cua_slug.get(slug)
            if k is not None:
                theo[k]["bot"] += 1
                theo[k]["bot_bat"] += 1 if bat else 0
    except Exception:  # noqa: BLE001
        pass
    viec = _viec_bang()
    for k, c in theo.items():
        c["viec"] = (viec or {}).get(k, {"dang": 0, "cho_duyet": 0, "xong": 0}) if viec is not None else None
        c["ho_so"] = _ho_so_thieu(root, k)
    return {"ok": True, "ds": [theo[c["slug"]] for c in ds]}


# ------------------------------------------------------------------ cài đặt đội: sửa thông tin, xoá đội, khôi phục

THU_MUC_XOA = "xoa-cong-ty"       # cong-ty/_phieu/xoa-cong-ty/<id>.json; đồ đã xoá nằm ở 99-luu-tru/xoa-cong-ty/<id>/


def sua(root, slug, ten, nganh=None) -> dict:
    """Đổi tên (và ngành) công ty; dòng "- Tên:" / "- Ngành:" trong hồ sơ đổi theo."""
    ct = doi_ten(root, slug, ten)
    if not slug:
        return ct
    root = Path(root)
    tm = root / GOC / str(slug)
    with _khoa:
        m = _doc_json(tm / TEP_META, {}) or {}
        if nganh is not None:
            m["nganh"] = _gon(nganh, 120)
            _ghi_json(tm / TEP_META, m)
        hs = tm / "01-ho-so" / "ho-so-doanh-nghiep.md"
        try:
            t = hs.read_text(encoding="utf-8")
            t2 = re.sub(r"(?m)^(# Hồ sơ doanh nghiệp:).*$", lambda x: x.group(1) + " " + m.get("ten", ""), t, count=1)
            t2 = re.sub(r"(?m)^(- Tên:).*$", lambda x: x.group(1) + " " + m.get("ten", ""), t2, count=1)
            if nganh is not None:
                t2 = re.sub(r"(?m)^(- Ngành:).*$", lambda x: x.group(1) + " " + (m.get("nganh") or "(điền ngành nghề)"), t2, count=1)
            if t2 != t:
                hs.write_text(t2, encoding="utf-8")
        except OSError:
            pass
    return tim(root, slug)


def _ds_cua(brain, slug):
    """(cộng sự, quy trình) đang mang nhãn công ty `slug`."""
    ag, wf = [], []
    for f in sorted(Path(D["agents_dir"](brain)).glob("*.md")):
        if not f.stem.startswith("_") and cua(D["read_md"](f)[0]) == slug:
            ag.append(f.stem)
    for f in sorted(Path(D["workflows_dir"](brain)).glob("*.md")):
        if not f.stem.startswith("_") and cua(D["read_md"](f)[0]) == slug:
            wf.append(f.stem)
    return ag, wf


def xoa_cong_ty(brain, slug) -> dict:
    """Xoá cả đội của một công ty: cộng sự, ghi nhớ, quy trình và thư mục công ty chuyển vào 99-luu-tru/xoa-cong-ty/<id>/
    (không xoá cứng), có phiếu để khôi phục. Công ty gốc không xoá được."""
    slug = str(slug or "")
    if not slug or not slug_hop_le(slug):
        return {"ok": False, "error": "Công ty gốc của bộ não không xoá được."}
    root = Path(D["brain_root"](brain))
    ct = tim(root, slug)
    if ct is None:
        return {"ok": False, "error": "Không còn công ty này."}
    pid = time.strftime("%Y%m%d-%H%M%S")
    while (root / GOC / THU_MUC_PHIEU / THU_MUC_XOA / (pid + ".json")).exists():
        pid += "-2"
    kho = root / "99-luu-tru" / THU_MUC_XOA / pid
    agents_dir, mem_dir, wf_dir = Path(D["agents_dir"](brain)), Path(D["memory_dir"](brain)), Path(D["workflows_dir"](brain))
    phieu = {"id": pid, "luc": time.strftime("%Y-%m-%d %H:%M"), "cong_ty": slug, "ten": ct["ten"], "nganh": ct.get("nganh", ""),
             "agents": [], "quy_trinh": [], "trang_thai": "da_xoa"}

    def _don(src, dst):
        if src.exists():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(src), str(dst))
            return True
        return False

    with D["lock"]:
        ag, wf = _ds_cua(brain, slug)
        for a in ag:
            ten = str(D["read_md"](agents_dir / (a + ".md"))[0].get("name") or a)
            _don(agents_dir / (a + ".md"), kho / "agents" / (a + ".md"))
            _don(mem_dir / "agents" / a, kho / "memory" / a)
            try:
                D["nghi"](brain, a)
            except Exception:  # noqa: BLE001
                pass
            phieu["agents"].append({"slug": a, "ten": ten})
        for w in wf:
            ten = str(D["read_md"](wf_dir / (w + ".md"))[0].get("name") or w)
            _don(wf_dir / (w + ".md"), kho / "workflows" / (w + ".md"))
            phieu["quy_trinh"].append({"slug": w, "ten": ten})
        _don(root / GOC / slug, kho / "cong-ty" / slug)
        _ghi_json(root / GOC / THU_MUC_PHIEU / THU_MUC_XOA / (pid + ".json"), phieu)
    return {"ok": True, "phieu": phieu}


def ds_da_xoa(brain) -> list:
    tm = Path(D["brain_root"](brain)) / GOC / THU_MUC_PHIEU / THU_MUC_XOA
    if not tm.is_dir():
        return []
    ra = [_doc_json(p, None) for p in sorted(tm.glob("*.json"), reverse=True)[:20]]
    return [p for p in ra if isinstance(p, dict) and p.get("trang_thai") == "da_xoa"]


def khoi_phuc(brain, pid) -> dict:
    """Đưa đội đã xoá về lại. Tên nào đã bị dùng lại trong lúc đó thì giữ bản đang có, báo lại để chủ biết."""
    if not re.fullmatch(r"[0-9-]{8,24}", str(pid or "")):
        return {"ok": False, "error": "Mã phiếu không hợp lệ."}
    root = Path(D["brain_root"](brain))
    pf = root / GOC / THU_MUC_PHIEU / THU_MUC_XOA / (pid + ".json")
    phieu = _doc_json(pf, None)
    if not isinstance(phieu, dict) or phieu.get("trang_thai") != "da_xoa":
        return {"ok": False, "error": "Không còn đội đã xoá này để khôi phục."}
    kho = root / "99-luu-tru" / THU_MUC_XOA / pid
    agents_dir, mem_dir, wf_dir = Path(D["agents_dir"](brain)), Path(D["memory_dir"](brain)), Path(D["workflows_dir"](brain))
    slug, bo_qua = phieu["cong_ty"], []

    def _ve(src, dst, ten):
        if not src.exists():
            return
        if dst.exists():
            bo_qua.append(ten)
            return
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(src), str(dst))

    with D["lock"]:
        _ve(kho / "cong-ty" / slug, root / GOC / slug, "thư mục công ty " + slug)
        for a in phieu.get("agents") or []:
            _ve(kho / "agents" / (a["slug"] + ".md"), agents_dir / (a["slug"] + ".md"), a.get("ten") or a["slug"])
            _ve(kho / "memory" / a["slug"], mem_dir / "agents" / a["slug"], "ghi nhớ của " + (a.get("ten") or a["slug"]))
        for w in phieu.get("quy_trinh") or []:
            _ve(kho / "workflows" / (w["slug"] + ".md"), wf_dir / (w["slug"] + ".md"), w.get("ten") or w["slug"])
        phieu["trang_thai"] = "da_khoi_phuc"
        phieu["khoi_phuc_luc"] = time.strftime("%Y-%m-%d %H:%M")
        phieu["bo_qua"] = bo_qua
        _ghi_json(pf, phieu)
    return {"ok": True, "phieu": phieu, "bo_qua": bo_qua}


def lam_lai_ho_so(root, slug) -> dict:
    """Thiết lập lại hồ sơ công ty về mẫu trống; bản cũ cất sang 01-ho-so/_cu/<giờ>.md."""
    if not slug or not slug_hop_le(slug):
        return {"ok": False, "error": "Hồ sơ công ty gốc là hồ sơ chung của bộ não, sửa ở trang Hồ sơ."}
    root = Path(root)
    ct = tim(root, slug)
    if ct is None:
        return {"ok": False, "error": "Không còn công ty này."}
    hs = root / GOC / slug / "01-ho-so" / "ho-so-doanh-nghiep.md"
    with _khoa:
        if hs.is_file():
            cu = hs.parent / "_cu" / (time.strftime("%Y%m%d-%H%M%S") + ".md")
            cu.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(hs, cu)
        hs.parent.mkdir(parents=True, exist_ok=True)
        hs.write_text(_mau_ho_so(ct["ten"], ct.get("nganh")), encoding="utf-8")
    return {"ok": True, "tep": "%s/%s/01-ho-so/ho-so-doanh-nghiep.md" % (GOC, slug)}


# ------------------------------------------------------------------ cộng sự tạo từ Coach 1:1 (V4.06)

def hoan_thien_cong_su(brain, yc: dict) -> dict:
    """Sau khi trang Coach tạo cộng sự bằng POST /agents: gắn công ty, lưu tệp kiến thức vào thư mục công ty và gắn vào
    Tài liệu của cộng sự, ghi "điều cần nhớ" vào MEMORY.md. yc: {slug, cong_ty, tai_lieu: {ten, noi_dung}, ghi_nho: [..], chang}."""
    slug = Path(str(yc.get("slug") or "")).name
    if not slug:
        return {"ok": False, "error": "Thiếu cộng sự."}
    root = Path(D["brain_root"](brain))
    cty = str(yc.get("cong_ty") or "")
    if cty and tim(root, cty) is None:
        return {"ok": False, "error": "Không còn công ty này."}
    fa = Path(D["agents_dir"](brain)) / (slug + ".md")
    if not fa.is_file():
        return {"ok": False, "error": "Không còn cộng sự này."}
    cap_nhat = bool(yc.get("giu_cong_ty"))
    if cap_nhat:   # cập nhật cộng sự đã có: giữ công ty đang gắn, tệp kiến thức lưu theo công ty đó
        cty = cua(D["read_md"](fa)[0])
    loi = []
    if cty and not yc.get("giu_cong_ty"):
        kq = gan_cong_ty(brain, slug, cty)
        if not kq.get("ok"):
            loi.append(kq.get("error") or "chưa gắn được công ty")
    tl = yc.get("tai_lieu") if isinstance(yc.get("tai_lieu"), dict) else {}
    noi_dung = str(tl.get("noi_dung") or "").strip()[:30000]
    rel = ""
    if noi_dung:
        ten_tep = (_ascii(tl.get("ten") or "") or "kien-thuc")[:50]
        rel = "%s02-kien-thuc/cong-su/%s-%s.md" % (("%s/%s/" % (GOC, cty)) if cty else "", slug, ten_tep)
        if cap_nhat:  # cập nhật: ghi đè tệp Coach đã đính kèm trước đó, không sinh tệp thứ hai khi AI đặt tên khác
            cu = sorted((x for x in (root / rel).parent.glob(slug + "-*.md")
                         if "nguon: Coach 1:1" in x.read_text(encoding="utf-8", errors="ignore")[:300]),
                        key=lambda x: x.stat().st_mtime, reverse=True) if (root / rel).parent.is_dir() else []
            if cu:
                rel = cu[0].relative_to(root).as_posix()
        f = root / rel
        try:
            f.parent.mkdir(parents=True, exist_ok=True)
            chang = _gon(yc.get("chang"), 40)
            f.write_text("---\nnguon: Coach 1:1%s\ncong_su: %s\ntao_luc: %s\n---\n\n%s\n" % (
                (" chặng " + chang) if chang else "", slug, time.strftime("%Y-%m-%d %H:%M"), noi_dung), encoding="utf-8")
            if D.get("them_tai_lieu"):
                D["them_tai_lieu"](brain, slug, rel, _gon(tl.get("ten"), 80) or "Kiến thức")
        except Exception as e:  # noqa: BLE001
            loi.append("chưa lưu được tệp kiến thức (%s)" % str(e)[:80])
    gn = [_gon(x, 300) for x in (yc.get("ghi_nho") or []) if _gon(x, 300)][:15]
    if gn:
        mf = Path(D["memory_dir"](brain)) / "agents" / slug / "MEMORY.md"
        try:
            mf.parent.mkdir(parents=True, exist_ok=True)
            cu = mf.read_text(encoding="utf-8") if mf.is_file() else ""
            td = "## Sự thật đã chốt (từ Coach 1:1)"
            if cap_nhat:  # bài đã đổi: thay hẳn mục này, các mục khác cộng sự tự ghi vẫn giữ
                mf.write_text(_chen_memory(_bo_muc(cu, td), td, gn), encoding="utf-8")
            else:
                co = {ln.strip()[2:].strip().casefold() for ln in cu.splitlines() if ln.strip().startswith("- ")}
                gn = [x for x in gn if x.casefold() not in co]
                if gn:
                    mf.write_text(_chen_memory(cu, td, gn), encoding="utf-8")
        except OSError as e:
            loi.append("chưa ghi được điều cần nhớ (%s)" % str(e)[:80])
    return {"ok": True, "tep": rel, "loi": loi}


# ------------------------------------------------------------------ đường dẫn web

def gan(app, **deps) -> None:
    D.update(deps)

    def _loi(e, ma=400):
        return JSONResponse({"ok": False, "error": str(e)}, status_code=ma)

    def _ds(brain):
        root = D["brain_root"](brain)
        ds = danh_sach(root)
        dem: dict = {}
        for f in Path(D["agents_dir"](brain)).glob("*.md"):
            meta, _b = D["read_md"](f)
            dem[cua(meta)] = dem.get(cua(meta), 0) + 1
        for c in ds:
            c["so_cong_su"] = dem.get(c["slug"], 0)
        return {"ok": True, "ds": ds}

    @app.get("/cong-ty")
    async def _danh_sach(brain: str = "brain"):
        return await asyncio.to_thread(_ds, brain)

    @app.post("/cong-ty/tao")
    async def _tao(request: Request):
        d = await request.json()
        try:
            ct = await asyncio.to_thread(tao, D["brain_root"](d.get("brain") or "brain"), d.get("ten"), d.get("nganh"))
        except ValueError as e:
            return _loi(e)
        return {"ok": True, "cong_ty": ct}

    @app.post("/cong-ty/doi-ten")
    async def _doi_ten(request: Request):
        d = await request.json()
        try:
            ct = await asyncio.to_thread(doi_ten, D["brain_root"](d.get("brain") or "brain"), str(d.get("slug") or ""), d.get("ten"))
        except ValueError as e:
            return _loi(e)
        return {"ok": True, "cong_ty": ct}

    @app.post("/cong-ty/logo")
    async def _luu_logo(request: Request):
        d = await request.json()
        try:
            ct = await asyncio.to_thread(luu_logo, D["brain_root"](d.get("brain") or "brain"), str(d.get("slug") or ""), d.get("anh"))
        except ValueError as e:
            return _loi(e)
        return {"ok": True, "cong_ty": ct}

    @app.get("/cong-ty/logo")
    async def _xem_logo(brain: str = "brain", slug: str = ""):
        p = await asyncio.to_thread(tep_logo, D["brain_root"](brain), slug if (not slug or slug_hop_le(slug)) else "-")
        if not p:
            return _loi("Chưa có logo.", 404)
        return FileResponse(str(p), media_type=LOGO_DUOI[p.suffix[1:]], headers={"Cache-Control": "private, max-age=86400"})

    @app.post("/cong-ty/gan")
    async def _gan(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(gan_cong_ty, d.get("brain") or "brain", str(d.get("slug") or ""), str(d.get("cong_ty") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/kien-thuc")
    async def _kien_thuc(request: Request):
        d = await request.json()
        return await asyncio.to_thread(kien_thuc, d.get("brain") or "brain", [str(x) for x in (d.get("slugs") or [])][:60])

    @app.post("/cong-ty/phan-loai")
    async def _phan_loai(request: Request):
        d = await request.json()
        return await phan_loai(d.get("items") or [], str(d.get("ten_cu") or ""))

    @app.post("/cong-ty/viet-lai")
    async def _viet_lai(request: Request):
        d = await request.json()
        kq = await viet_lai(d.get("brain") or "brain", str(d.get("slug") or ""), str(d.get("ten_cu") or ""),
                            str(d.get("ten_moi") or ""), str(d.get("nganh") or ""))
        return kq if kq.get("ok") else JSONResponse(kq, status_code=400)

    @app.post("/cong-ty/nhan-ban")
    async def _nhan_ban(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(nhan_ban, d.get("brain") or "brain", d)
        return kq if kq.get("ok") else JSONResponse(kq, status_code=400)

    @app.get("/cong-ty/phieu")
    async def _phieu(brain: str = "brain"):
        return {"ok": True, "ds": await asyncio.to_thread(ds_phieu, brain)}

    @app.post("/cong-ty/huy")
    async def _huy(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(huy, d.get("brain") or "brain", str(d.get("phieu") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/cap-nhat/xem")
    async def _cn_xem(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(xem_cap_nhat, d.get("brain") or "brain", str(d.get("slug") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/cap-nhat/ap")
    async def _cn_ap(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(ap_cap_nhat, d.get("brain") or "brain", str(d.get("slug") or ""),
                                     [str(x) for x in (d.get("giu") or [])], [str(x) for x in (d.get("ky_nang") or [])], d.get("thay"))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/thiet-lap/xem")
    async def _tl_xem(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(xem_thiet_lap, d.get("brain") or "brain", str(d.get("slug") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/thiet-lap/ap")
    async def _tl_ap(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(ap_thiet_lap, d.get("brain") or "brain", str(d.get("slug") or ""), d)
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/cap-nhat/huy")
    async def _cn_huy(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(huy_cap_nhat, d.get("brain") or "brain", str(d.get("phieu") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.get("/cong-ty/tong-quan")
    async def _tong_quan(brain: str = "brain"):
        return await asyncio.to_thread(tong_quan, brain)

    @app.post("/cong-ty/sua")
    async def _sua(request: Request):
        d = await request.json()
        try:
            ct = await asyncio.to_thread(sua, D["brain_root"](d.get("brain") or "brain"), str(d.get("slug") or ""),
                                         d.get("ten"), d.get("nganh"))
        except ValueError as e:
            return _loi(e)
        return {"ok": True, "cong_ty": ct}

    @app.post("/cong-ty/xoa")
    async def _xoa(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(xoa_cong_ty, d.get("brain") or "brain", str(d.get("slug") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.get("/cong-ty/da-xoa")
    async def _da_xoa(brain: str = "brain"):
        return {"ok": True, "ds": await asyncio.to_thread(ds_da_xoa, brain)}

    @app.post("/cong-ty/khoi-phuc")
    async def _khoi_phuc(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(khoi_phuc, d.get("brain") or "brain", str(d.get("phieu") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/lam-lai-ho-so")
    async def _lam_lai(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(lam_lai_ho_so, D["brain_root"](d.get("brain") or "brain"), str(d.get("slug") or ""))
        return kq if kq.get("ok") else _loi(kq.get("error"))

    @app.post("/cong-ty/hoan-thien-cong-su")
    async def _hoan_thien(request: Request):
        d = await request.json()
        kq = await asyncio.to_thread(hoan_thien_cong_su, d.get("brain") or "brain", d)
        return kq if kq.get("ok") else _loi(kq.get("error"))
