"""tisa_noi_web.py - "Nói là làm": những câu hay nói khi đang ở trình duyệt, làm ngay không cần hỏi AI.

- Đang ở trang tìm của Shopee, Google, YouTube: "giá thấp trước", "dưới 300 ngàn thôi", "của hãng DJI", "trang sau", "bán chạy", "tìm hình ảnh"... sửa thẳng địa chỉ của trang đang mở.
- "mở cái đầu tiên", "xem sản phẩm thứ hai", "bấm video thứ 3": mở đúng kết quả đó, ngay trên thẻ đang mở.
- "qua tab Shopee": chuyển sang thẻ đang có.
Cũng có phép tính, giờ và ngày: trả lời ngay.
"""
from __future__ import annotations

import datetime as dt
import re
from fractions import Fraction
from urllib.parse import parse_qsl, quote, urlencode, urlsplit, urlunsplit

import tisa_noi_lenh as L

_THU = {"dau tien": 1, "dau": 1, "thu nhat": 1, "nhat": 1, "hai": 2, "nhi": 2, "ba": 3, "bon": 4, "tu": 4, "nam": 5, "sau": 6, "bay": 7, "tam": 8, "chin": 9, "muoi": 10}
_LOAI = r"(?:cai|ket qua|san pham|mon|video|clip|bai|bai viet|trang|link|lien ket|con|mau|quan|ao|chuyen|muc|dong)"
_KQ = re.compile(r"(?:mo|bam|nhan|click|chon|vao|vo|xem|coi|lay)(?: (?:vao|vo|cho|xem|thu))*(?: %s)+(?: (?:do|nay))? (?:(?:o )?(?:thu|so) )?(dau tien|dau|nhat|hai|nhi|ba|bon|tu|nam|sau|bay|tam|chin|muoi|\d{1,2})(?: (?:tien|do|ay|kia))?" % _LOAI)
_THE = re.compile(r"(?:(?:quay|tro) (?:lai|ve)|(?:chuyen |doi )?(?:qua|sang|ve|toi|vo|vao)|mo lai|chuyen|chon|bam(?: vao| vo)?)(?: lai)? (?:cai )?(?:tab|tap|the) (.+)")


def _sua(url: str, them: dict, bo=()) -> str:
    u = urlsplit(url)
    q = [(a, b) for a, b in parse_qsl(u.query, keep_blank_values=True) if a not in them and a not in bo]
    return urlunsplit((u.scheme, u.netloc, u.path, urlencode(q + [(a, b) for a, b in them.items() if b not in (None, "")], quote_via=quote), ""))


def _web(url, chu, ngay=True):
    """`ngay=False`: câu có thể còn nói tiếp ("của hãng D..."), đợi nghe hết."""
    return {"loai": "web", "gt": url, "chu": chu, "ngay": ngay}


def thu_tu(cau: str):
    """"mở sản phẩm thứ hai" -> 2. None nếu không phải."""
    m = _KQ.fullmatch(L.khong_dau(L.loc_dem(cau)))
    if not m:
        return None
    return int(m.group(1)) if m.group(1).isdigit() else _THU[m.group(1)]


def ten_the(cau: str) -> str:
    """"qua tab Shopee đi" -> "shopee"."""
    m = _THE.fullmatch(L.khong_dau(L.loc_dem(cau)))
    if not m or re.match(r"(?:ke|tiep|sau|truoc|moi|khac|ben|nay|do|cu|dau|cuoi|thu)\b", m.group(1)) or len(m.group(1).split()) > 5:
        return ""
    return m.group(1)


def hieu(cau: str, url: str):
    """Việc làm ngay theo trang đang mở, None nếu không rõ."""
    goc = L.loc_dem(cau)
    k = L.khong_dau(goc)
    if not k or len(k) > 90 or not url:
        return None
    u = urlsplit(url)
    may, q = re.sub(r"^(?:www|m)\.", "", u.netloc.lower()), dict(parse_qsl(u.query))
    gon = re.sub(r"^(?:em )?(?:loc|chon|xep|sap xep|xem|hien|lay|coi|tim|doi(?: qua| sang)?|chuyen(?: qua| sang)?|cho)(?: (?:theo|cho|lai|ra|xem|lay))* ", "", k)
    if re.search(r"\bbao nhieu\b|\b(?:tai|vi|lam) sao\b|\b(?:la|co) gi\b|^(?:trang nay|o day|trong nay|trong day|cai nay)\b", k) or re.search(r"\bnao\b.*\b(?:vay|the|ha|nhi)\b", k):
        return None             # câu hỏi về nội dung trang: để AI đọc trang rồi trả lời
    sau = re.fullmatch(r"(?:(?:qua|sang|xem|toi|mo) )?trang (?:sau|ke|ke tiep|tiep|tiep theo|(\d{1,2})|hai|ba)", k)
    if may == "shopee.vn" and u.path == "/search" and q.get("keyword"):
        if re.search(r"\bgia (?:tu )?(?:thap|re)\b|\bre (?:nhat|truoc)\b|^(?:may )?(?:cai )?re hon$|\btu thap (?:den|toi|len) cao\b", gon):
            return _web(_sua(url, {"sortBy": "price", "order": "asc"}, ("page",)), "Xếp giá từ thấp lên cao")
        if re.search(r"\bgia (?:tu )?cao\b|\b(?:mac|dat) (?:nhat|truoc)\b|\btu cao (?:den|toi|xuong) thap\b", gon):
            return _web(_sua(url, {"sortBy": "price", "order": "desc"}, ("page",)), "Xếp giá từ cao xuống thấp")
        if re.search(r"\bban chay\b|\bnhieu nguoi mua\b|\bmua nhieu\b", gon):
            return _web(_sua(url, {"sortBy": "sales"}, ("page", "order")), "Xếp theo bán chạy")
        if re.fullmatch(r"(?:hang |san pham |cai )?moi nhat", gon):
            return _web(_sua(url, {"sortBy": "ctime"}, ("page", "order")), "Xếp theo mới nhất")
        if sau:
            n = int(sau.group(1) or {"hai": 2, "ba": 3}.get(k.split()[-1], 0)) or int(q.get("page") or 0) + 2
            return {"loai": "sang", "gt": _sua(url, {"page": str(n - 1)}), "nhan": r"shopee\.vn/search\?.*[?&]page=%d(?:&|$)" % (n - 1), "chu": "Qua trang %d" % n}       # mở thẳng địa chỉ trang 2 thì Shopee tự trả về trang đầu, phải bấm nút của nó
        c, gia, thap = L.loc_tim(re.sub(r"^(?:em\s+)?(?:lọc|chọn|tìm|xem|lấy)\s+", "", goc, flags=re.I))
        if gia and re.fullmatch(r"(?:(?:thoi|loc|chon|lay|gia|tam|khoang|loai|cai|may|nhung|con|nao|co|nguoi ta|la|duoc|tro xuong|tro lai|tro len|do)\s*)*", L.khong_dau(c)):
            thap = thap or "tro len" in k
            return _web(_sua(url, {"minPrice" if thap else "maxPrice": str(gia)}, ("page",)), "Lọc giá %s %s đồng" % ("từ" if thap else "tối đa", format(gia, ",").replace(",", ".")), False)
        m = re.fullmatch(r"(?:(?:là|lấy|chọn|tìm|muốn|loại|cái)\s+)*(?:của\s+)?(?:cái\s+)?(hãng|thương\s+hiệu|hiệu|màu|size|cỡ|loại)\s+(.{1,30})", goc, re.I)
        if m and len(m.group(2).split()) <= 4:
            la_hang = re.match(r"hãng|thương|hiệu|loại", m.group(1), re.I)
            them = L.nfc(m.group(2)) if la_hang else L.nfc(m.group(1) + " " + m.group(2))
            cu = L.nfc(q["keyword"])
            if la_hang is None:         # đổi màu, đổi cỡ: thay cái cũ chứ không cộng dồn
                cu = re.sub(r"\s+%s\s+\S+" % m.group(1), "", cu, flags=re.I)
            if L.khong_dau(them) not in L.khong_dau(cu):
                return _web(_sua(url, {"keyword": cu + " " + them}, ("page",)), "Tìm \"%s %s\" trên Shopee" % (cu, them), False)
    if re.fullmatch(r"google\.[a-z.]+", may) and u.path == "/search" and q.get("q"):
        c = {"q": q["q"]}
        x = re.fullmatch(r"(?:tab |muc |phan )?(hinh anh|hinh|anh|video|clip|tin tuc|tat ca|ban do)(?: (?:cua no|do|di))?", gon)
        if x:
            dich = "https://www.google.com/"
            ten = x.group(1)
            if ten == "ban do":
                return _web(dich + "maps/search/" + quote(q["q"]), "Xem bản đồ")
            them = {"hinh anh": {"udm": "2"}, "hinh": {"udm": "2"}, "anh": {"udm": "2"}, "video": {"udm": "7"}, "clip": {"udm": "7"}, "tin tuc": {"tbm": "nws"}, "tat ca": {}}[ten]
            return _web(dich + "search?" + urlencode(dict(c, **them), quote_via=quote), "Xem %s" % {"hinh": "hình ảnh", "anh": "hình ảnh", "hinh anh": "hình ảnh", "clip": "video", "video": "video", "tin tuc": "tin tức", "tat ca": "tất cả"}[ten])
        if sau:
            n = int(sau.group(1) or {"hai": 2, "ba": 3}.get(k.split()[-1], 0)) or int(q.get("start") or 0) // 10 + 2
            return _web(_sua(url, {"start": str((n - 1) * 10)}), "Qua trang %d" % n)
    if may == "youtube.com" and u.path == "/results" and q.get("search_query"):
        if re.search(r"\bmoi nhat\b", gon) and len(gon.split()) <= 4:
            return _web(_sua(url, {"sp": "CAI="}), "Xếp theo mới nhất")
        if re.search(r"\bnhieu (?:luot xem|view|nguoi xem)\b|\bxem nhieu\b", gon):
            return _web(_sua(url, {"sp": "CAM="}), "Xếp theo lượt xem")
    return None


_MAU = ((r"shopee\.vn", r"-i\.\d+\.\d+|/product/\d+/\d+"), (r"youtube\.com", r"/watch\?v=|/shorts/[\w-]{6,}"), (r"lazada\.vn", r"/products/"), (r"tiki\.vn", r"-p\d+\.html"), (r"tiktok\.com", r"/video/\d+"),
        (r"vnexpress\.net|tuoitre\.vn|thanhnien\.vn|dantri\.com\.vn|znews\.vn|kenh14\.vn", r"\d{5,}\.(?:html|htm|chn)"))


def biet(url: str) -> bool:
    """Trang này em biết đâu là kết quả để "mở cái thứ hai"."""
    u = urlsplit(url or "")
    return any(re.search(a, u.netloc.lower()) for a, _ in _MAU) or bool(re.search(r"(?:^|\.)google\.", u.netloc.lower()) and u.path == "/search")


def ket_qua(lien: list, url: str) -> list:
    """[(tên, địa chỉ)] các kết quả trên trang, đúng thứ tự, không trùng. [] khi không biết trang này."""
    may = urlsplit(url).netloc.lower()
    mau = next((b for a, b in _MAU if re.search(a, may)), None)
    gg = bool(re.search(r"(?:^|\.)google\.", may)) and urlsplit(url).path == "/search"
    ra, co = [], set()
    if not mau and not gg:
        return []
    for ten, u, o in lien:
        s = urlsplit(u or "")
        if s.scheme not in ("http", "https") or o[2] < 40:
            continue
        if gg:
            boc = bool(re.search(r"(?:^|\.)google\.", s.netloc)) and s.path in ("/goto", "/url")         # Google gói địa chỉ thật bên trong; kết quả chính có tên miền trong tên, liên kết phụ thì không
            if boc and not re.search(r"https?:|\b[\w-]+\.(?:com|vn|net|org|edu|gov|io|info|co|me|tv|asia)\b|·|›|@", ten):
                continue
            if not boc and re.search(r"(?:^|\.)(?:google|googleadservices|gstatic|googleusercontent)\.", s.netloc) or len(L.nfc(ten)) < 12:
                continue
            khoa = s.netloc + s.path + (s.query[:200] if boc else "")
        else:
            if not re.search(mau, u):
                continue
            khoa = (re.search(r"(?:i\.|product/)(\d+[./]\d+)|v=([\w-]+)|(?:shorts|video)/([\w-]+)", u) or [s.path])[0]
        if khoa in co:
            continue
        co.add(khoa)
        ra.append((L.nfc(ten), u))
    return ra


# ---------------------------------------------------------------- phép tính, giờ, ngày
_SO = {"khong": 0, "linh": 0, "le": 0, "mot": 1, "hai": 2, "ba": 3, "bon": 4, "tu": 4, "nam": 5, "lam": 5, "sau": 6, "bay": 7, "tam": 8, "chin": 9}
_PHEP = {"cong": "+", "+": "+", "tru": "-", "-": "-", "nhan": "*", "x": "*", "*": "*", "×": "*", "chia": "/", "/": "/", ":": "/", "÷": "/"}


def _doc_so(tu: list):
    """["1234"] | ["mot","hai","ba"] | ["nam","tram","ngan"] -> số. None nếu không phải số."""
    if not tu:
        return None
    if all(re.fullmatch(r"\d+(?:\.\d+)?", t) for t in tu):
        return Fraction("".join(tu)) if len(tu) == 1 or all("." not in t for t in tu) else None
    if all(t in _SO for t in tu) and (len(tu) == 1 or len(tu) > 1):
        return Fraction("".join(str(_SO[t]) for t in tu))
    tong = nhom = 0
    so = None
    for t in tu:
        if re.fullmatch(r"\d+(?:\.\d+)?", t):
            so = Fraction(t)
        elif t in ("linh", "le"):
            so = None
        elif t in _SO:
            so = Fraction(_SO[t]) if so is None else so * 10 + _SO[t]
        elif t in ("muoi",):
            nhom, so = nhom + (so if so else 1) * 10, None
        elif t in ("tram",):
            nhom, so = nhom + (so if so is not None else 1) * 100, None
        elif t in ("ngan", "nghin", "k", "trieu", "ty", "ti"):
            nhom += so or 0
            tong += (nhom or 1) * {"trieu": 10 ** 6, "ty": 10 ** 9, "ti": 10 ** 9}.get(t, 1000)
            nhom, so = 0, None
        else:
            return None
    return Fraction(tong + nhom + (so or 0))


def _viet(x: Fraction) -> str:
    if x.denominator == 1:
        return format(int(x), ",").replace(",", ".")
    s = ("%.6f" % float(x)).rstrip("0")
    a, b = s.split(".")
    return format(int(a), ",").replace(",", ".") + "," + b


def phep_tinh(cau: str):
    """"em nhập phép tính 1234 nhân 5678 đi" -> {"phim": "1234*5678", "noi": "1.234 nhân 5.678 bằng 7.006.652", "bam": True}. None nếu không phải."""
    c = " " + L.loc_dem(cau).lower() + " "
    c = re.sub(r"(?<=\d)[.](?=\d{3}(?!\d))", "", c)
    c = re.sub(r"(?<=\d),(?=\d)", ".", c)
    c = re.sub(r"(?<=\d)\s*([x×*:÷/+])\s*(?=\d)", r" \1 ", c)
    c = re.sub(r"(?<=\d)\s*-\s*(?=\d)", " - ", c)
    k = [L.khong_dau(t) if not re.fullmatch(r"[\d.]+|[x×*:÷/+\-]", t) else t for t in re.findall(r"\d+(?:\.\d+)?|[^\W\d]+|[×*:÷/+\-]", c)]
    s = " ".join(k)
    bam = bool(re.search(r"\b(?:nhap|bam|go|danh|may tinh)\b", s))
    s = re.sub(r"^(?:em |giup |anh |cho |thu |hay )*(?:(?:mo|lay|dung|tren|vao|trong) (?:ung dung )?may tinh (?:roi |ra )?)?(?:(?:nhap|bam|go|danh|tinh|lam)(?: di| vao| vo| giup| cho| anh| em)* )*(?:(?:cai )?(?:phep tinh|phep|bai toan|so)(?: la)? )?", "", s)
    s = re.sub(r"(?: (?:thi )?(?:bang (?:may|bao nhieu|nhieu)|la (?:may|bao nhieu)|ra (?:may|bao nhieu)|bang|di|em|anh|nhe|xem|ha|vay|giup|cho|coi|tren may tinh|trong may tinh|la))+$", "", s)
    phan, dau, tam = [], [], []
    for t in s.split():
        if t in _PHEP:
            phan.append(tam)
            dau.append(_PHEP[t])
            tam = []
        else:
            tam.append(t)
    phan.append(tam)
    if not dau or len(dau) > 8:
        return None
    so = [_doc_so(p) for p in phan]
    if any(x is None for x in so):
        return None
    cong, cd = [so[0]], []              # nhân chia trước, cộng trừ sau
    for d, x in zip(dau, so[1:]):
        if d == "*":
            cong[-1] *= x
        elif d == "/":
            if x == 0:
                return {"phim": "", "noi": "Không chia cho 0 được anh ơi.", "bam": False}
            cong[-1] /= x
        else:
            cong.append(x)
            cd.append(d)
    kq = cong[0]
    for d, x in zip(cd, cong[1:]):
        kq = kq + x if d == "+" else kq - x

    def go(x):
        return str(int(x)) if x.denominator == 1 else _viet(x).replace(".", "")
    ten = {"+": "cộng", "-": "trừ", "*": "nhân", "/": "chia"}
    return {"phim": go(so[0]) + "".join(d + go(x) for d, x in zip(dau, so[1:])), "bam": bam,
            "noi": _viet(so[0]) + "".join(" %s %s" % (ten[d], _viet(x)) for d, x in zip(dau, so[1:])) + " bằng " + _viet(kq) + "."}


_THU_NGAY = ("Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy", "Chủ nhật")


def gio_ngay(cau: str, nay=None) -> str:
    k = L.khong_dau(L.loc_dem(cau))
    n = nay or dt.datetime.now()
    if re.fullmatch(r"(?:bay gio |gio )?(?:la )?may gio(?: roi)?(?: (?:em|vay|ta|ha|rồi|roi))*", k):
        return "Bây giờ là %d giờ %02d phút." % (n.hour, n.minute)
    m = re.fullmatch(r"(?:(hom nay|ngay mai|mai|hom qua) )?(?:la )?(?:thu may|ngay may|ngay bao nhieu|ngay may thang may|thu may ngay may)(?: (?:em|vay|ta|ha|roi))*", k)
    if m:
        d = n + dt.timedelta(days={"ngay mai": 1, "mai": 1, "hom qua": -1}.get(m.group(1), 0))
        return "%s là %s, ngày %d tháng %d năm %d." % ({"ngay mai": "Ngày mai", "mai": "Ngày mai", "hom qua": "Hôm qua"}.get(m.group(1), "Hôm nay"), _THU_NGAY[d.weekday()].lower(), d.day, d.month, d.year)
    return ""
