"""tisa_noi_lenh.py - "Nói là làm": phần THUẦN (không đụng máy): hiểu câu lệnh ngắn tiếng Việt, đọc dòng lệnh của AI, rào an toàn.

Cách làm (đọc trước câu ngắn bằng luật, AI viết mỗi dòng một lệnh rồi chạy ngay khi dòng đó vừa xong) học theo dự án freefall của
walidboulanouar (giấy phép MIT); toàn bộ mã ở đây viết riêng cho TISA BOT. Mô-đun chạy thật: tisa_noi_la_lam.py.
"""
from __future__ import annotations

import difflib
import re
import unicodedata
import urllib.parse

# ---------------------------------------------------------------- chữ
_CAU_DAU = re.compile(r"^(?:(?:tisa(?:\s*bot)?|ti\s*sa(?:\s*b[oóô]t)?|em\s+ơi|bạn\s+ơi|này|ơi|ok|ừ|rồi|em|bạn|hãy|giúp|cho|anh|tôi|mình|chị|làm\s+ơn|vui\s+lòng|nhờ|muốn|cần|bây\s+giờ|giờ|giùm|dùm|hộ|thử|dạ|à|alo|a\s+lô|hey)[\s,.!]+)+", re.I)
_DEM = re.compile(r"(?:[\s,.!?]*\b(?:nhé|nha|đi|giúp|giùm|dùm|anh|em|cho|với|ạ|nào|luôn|ngay|hộ|tôi|mình|chị|ơi|dạ|à|ờ|ừm|được|không|cái|coi|rồi|và|thì|là|nhờ|này|đó|cảm ơn|cám ơn)\b)+[\s,.!?]*", re.I)
_CAU_CUOI = re.compile(r"(?:[\s,.!?]+(?:nhé|nha|nhá|đi|(?:giúp|giùm|dùm|hộ|cho)\s+(?:anh|tôi|mình|chị)|giúp|giùm|dùm|hộ|với|em|ạ|nào|luôn|ngay|cái|coi|được\s+(?:không|hông|ko)|ơi))+[\s.!?]*$", re.I)

_XEN = re.compile(r"^(mở|bật|tắt|đóng|vào|bấm|nhấn|ấn|click|chọn|tìm|cuộn|kéo|xem|gõ|chuyển)\s+(?:lại\s+)?(?:giúp|giùm|dùm|hộ|cho)\s+(?:anh|tôi|mình|chị|em)\s+(?:cái\s+)?(?=\S)", re.I)


def nfc(s) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", str(s or ""))).strip()


def khong_dau(s) -> str:
    s = unicodedata.normalize("NFD", str(s or "").lower().replace("đ", "d").replace("Đ", "d"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", s)).strip()


def gon_cau(cau: str) -> str:
    """Bỏ lời gọi đầu câu ("em ơi", "giúp anh") và đuôi ("nhé", "đi"), giữ nguyên phần việc."""
    c = nfc(cau).strip(" .,!?;:")
    c2 = _CAU_DAU.sub("", c).strip(" .,!?")
    c2 = _CAU_CUOI.sub("", c2).strip(" .,!?")
    c2 = _XEN.sub(r"\1 ", c2)                                 # "mở giùm anh Shopee", "bấm cho anh nút Lưu"
    c2 = re.sub(r"^(mở\s+.+?)\s+(?:lên|ra)$", r"\1", c2, flags=re.I)      # "mở Shopee lên"
    return c2 or c


# ---------------------------------------------------------------- tên ứng dụng, trang web
TEN_GOI = {       # cách nói (không dấu) -> tên ứng dụng (Mac, Windows)
    "chrome": ("Google Chrome", "Google Chrome"), "google chrome": ("Google Chrome", "Google Chrome"), "co rom": ("Google Chrome", "Google Chrome"), "crom": ("Google Chrome", "Google Chrome"), "co ro m": ("Google Chrome", "Google Chrome"),
    "trinh duyet": ("Google Chrome", "Google Chrome"), "safari": ("Safari", ""), "zalo": ("Zalo", "Zalo"), "gia lo": ("Zalo", "Zalo"), "da lo": ("Zalo", "Zalo"), "za lo": ("Zalo", "Zalo"), "ra lo": ("Zalo", "Zalo"),
    "capcut": ("CapCut", "CapCut"), "cap cut": ("CapCut", "CapCut"), "cap cat": ("CapCut", "CapCut"), "telegram": ("Telegram", "Telegram"), "zoom": ("zoom.us", "Zoom"),
    "may tinh bo tui": ("Calculator", "Calculator"), "may tinh": ("Calculator", "Calculator"), "ghi chu": ("Notes", "Sticky Notes"), "lich": ("Calendar", "Calendar"), "anh": ("Photos", "Photos"),
    "ban do": ("Maps", "Maps"), "nhac": ("Music", ""), "cai dat": ("System Settings", "Settings"), "cai dat he thong": ("System Settings", "Settings"), "finder": ("Finder", "File Explorer"),
    "tep": ("Finder", "File Explorer"), "thu muc": ("Finder", "File Explorer"), "quan ly tep": ("Finder", "File Explorer"), "xem truoc": ("Preview", ""), "word": ("Microsoft Word", "Word"), "excel": ("Microsoft Excel", "Excel"),
    "powerpoint": ("Microsoft PowerPoint", "PowerPoint"), "terminal": ("Terminal", "Terminal"), "chat gpt": ("ChatGPT", "ChatGPT"), "notepad": ("TextEdit", "Notepad"), "soan van ban": ("TextEdit", "Notepad"),
}
TRANG = {
    "facebook": "https://www.facebook.com/", "phay buc": "https://www.facebook.com/", "fb": "https://www.facebook.com/", "messenger": "https://www.messenger.com/", "youtube": "https://www.youtube.com/", "diu tup": "https://www.youtube.com/", "you tube": "https://www.youtube.com/",
    "google": "https://www.google.com/", "gu gol": "https://www.google.com/", "gmail": "https://mail.google.com/", "g mail": "https://mail.google.com/", "tiktok": "https://www.tiktok.com/", "tik tok": "https://www.tiktok.com/", "instagram": "https://www.instagram.com/",
    "google drive": "https://drive.google.com/", "drive": "https://drive.google.com/", "google maps": "https://maps.google.com/", "google sheet": "https://sheets.google.com/", "google sheets": "https://sheets.google.com/", "google docs": "https://docs.google.com/", "canva": "https://www.canva.com/",
    "shopee": "https://shopee.vn/", "sport": "https://shopee.vn/", "score": "https://shopee.vn/", "scot": "https://shopee.vn/", "scotte": "https://shopee.vn/", "sopi": "https://shopee.vn/", "so pi": "https://shopee.vn/", "sop pi": "https://shopee.vn/", "shop pi": "https://shopee.vn/", "shopi": "https://shopee.vn/", "shoppe": "https://shopee.vn/", "soap pi": "https://shopee.vn/", "lazada": "https://www.lazada.vn/", "tiki": "https://tiki.vn/", "chat gpt web": "https://chatgpt.com/", "bao vnexpress": "https://vnexpress.net/", "vnexpress": "https://vnexpress.net/", "threads": "https://www.threads.net/", "business suite": "https://business.facebook.com/", "trinh quan ly quang cao": "https://adsmanager.facebook.com/",
}
TIM_O = {"google": "https://www.google.com/search?q=", "gu gol": "https://www.google.com/search?q=", "youtube": "https://www.youtube.com/results?search_query=", "you tube": "https://www.youtube.com/results?search_query=", "diu tup": "https://www.youtube.com/results?search_query=", "facebook": "https://www.facebook.com/search/top?q=",
         "tiktok": "https://www.tiktok.com/search?q=", "tik tok": "https://www.tiktok.com/search?q=", "shopee": "https://shopee.vn/search?keyword=", "sport": "https://shopee.vn/search?keyword=", "score": "https://shopee.vn/search?keyword=", "scot": "https://shopee.vn/search?keyword=", "scotte": "https://shopee.vn/search?keyword=", "shopi": "https://shopee.vn/search?keyword=", "sopi": "https://shopee.vn/search?keyword=", "shoppe": "https://shopee.vn/search?keyword=", "ban do": "https://www.google.com/maps/search/", "google maps": "https://www.google.com/maps/search/"}


def tim_ung_dung(ten: str, da_cai: list, mac: bool = True):
    """Câu nói "gia lô" -> ("app", "Zalo") | ("web", url) | None. `da_cai`: tên ứng dụng có trên máy. Không chắc thì None (để AI lo)."""
    k = khong_dau(re.sub(r"^(?:(?:cái|ứng dụng|phần mềm|app|trang web|trang|web|kênh|mạng|tab|táp|tap|tao|ta|thẻ|màn hình|trình duyệt(?=\s))\s+)+", "", nfc(ten), flags=re.I))
    if not k:
        return None
    co = {khong_dau(x): x for x in da_cai}
    if k in co:
        return "app", co[k]
    if k in TEN_GOI:
        x = TEN_GOI[k][0 if mac else 1]
        if x and (khong_dau(x) in co or not da_cai):
            return "app", co.get(khong_dau(x), x)
    if k in TRANG:
        return "web", TRANG[k]
    dau = [v for kk, v in co.items() if len(k) >= 4 and k != "store" and (kk.startswith(k + " ") or kk.endswith(" " + k))]
    if len(dau) == 1:
        return "app", dau[0]
    if len(k) >= 5:
        g = difflib.get_close_matches(k, list(co), n=2, cutoff=0.86)
        if len(g) == 1:
            return "app", co[g[0]]
    return None


# ---------------------------------------------------------------- câu ngắn làm ngay
_SO = {"một": 1, "hai": 2, "ba": 3, "bốn": 4, "năm": 5}
_PHIM_NOI = {"enter": "enter", "en tơ": "enter", "en ter": "enter", "esc": "escape", "escape": "escape", "ét kếp": "escape", "tab": "tab", "space": "space", "dấu cách": "space", "phím cách": "space",
             "mũi tên lên": "up", "mũi tên xuống": "down", "mũi tên trái": "left", "mũi tên phải": "right", "xóa lùi": "backspace", "backspace": "backspace"}
_DON = [      # (luật, hành động) - khớp CẢ câu sau khi đã gọn
    (r"(?:mở\s+)?(?:một\s+)?(?:tab|táp|thẻ)\s+mới|mở\s+thêm\s+(?:một\s+)?(?:tab|táp|thẻ)", ("phim", "mod+t", "Mở tab mới", True)),
    (r"(?:đóng|tắt)\s+(?:cái\s+)?(?:tab|táp|thẻ)(?:\s+(?:này|lại))?", ("phim", "mod+w", "Đóng tab", True)),
    (r"(?:mở\s+lại\s+(?:tab|táp|thẻ)\s+vừa\s+đóng)", ("phim", "mod+shift+t", "Mở lại tab vừa đóng", True)),
    (r"(?:(?:qua|sang|chuyển|chuyển\s+sang)\s+)?(?:tab|táp|thẻ)\s+(?:kế|kế\s+tiếp|tiếp|tiếp\s+theo|sau|bên\s+phải)", ("phim", "ctrl+tab", "Sang tab kế", True)),
    (r"(?:(?:qua|sang|chuyển|chuyển\s+sang|về)\s+)?(?:tab|táp|thẻ)\s+(?:trước|trước\s+đó|bên\s+trái)", ("phim", "ctrl+shift+tab", "Về tab trước", True)),
    (r"(?:quay|trở|lùi)\s+(?:lại|về)(?:\s+(?:trang\s+)?trước)?|về\s+trang\s+trước", ("phim", "LUI", "Quay lại trang trước", True)),
    (r"(?:tiến\s+tới|đi\s+tới|tới\s+trang\s+sau|trang\s+kế\s+tiếp\s+trong\s+lịch\s+sử)", ("phim", "TIEN", "Tới trang sau", True)),
    (r"(?:(?:tải|nạp)\s+lại|load(?:\s+lại)?|làm\s+mới)(?:\s+trang)?(?:\s+(?:này|web))?|refresh|f\s*5", ("phim", "mod+r", "Tải lại trang", True)),
    (r"(?:đóng|tắt)\s+(?:cái\s+)?cửa\s+sổ(?:\s+(?:này|đó|lại|đi))*", ("phim", "mod+w", "Đóng cửa sổ", False)),
    (r"(?:ẩn|hạ|thu|thu\s+nhỏ|dẹp)\s+(?:hết\s+)?(?:(?:mấy|các|những|tất\s+cả|hết)\s+)+(?:cái\s+)?(?:màn\s+hình|cửa\s+sổ|ứng\s+dụng)(?:\s+(?:khác|kia|còn\s+lại|đó|này))?(?:\s+(?:xuống|đi|lại))*", ("phim", "ANKHAC", "Ẩn các cửa sổ khác", False)),
    (r"hoàn\s+tác|undo|quay\s+lại\s+bước\s+trước", ("phim", "mod+z", "Hoàn tác", False)),
    (r"làm\s+lại(?:\s+bước\s+vừa\s+hoàn\s+tác)?|redo", ("phim", "REDO", "Làm lại", False)),
    (r"(?:sao\s+chép|copy|cóp\s*pi)(?:\s+(?:lại|chữ\s+này|phần\s+này))?", ("phim", "mod+c", "Sao chép", False)),
    (r"(?:dán|paste)(?:\s+(?:vào|vào\s+đây|ra\s+đây))?", ("phim", "mod+v", "Dán", False)),
    (r"(?:chọn|bôi\s+đen)\s+(?:tất\s+cả|hết|toàn\s+bộ)", ("phim", "mod+a", "Chọn tất cả", False)),
    (r"lưu(?:\s+(?:lại|tệp|file))?", ("phim", "mod+s", "Lưu", False)),
    (r"phóng\s+to(?:\s+(?:trang|chữ|lên))?", ("phim", "mod+=", "Phóng to", True)),
    (r"thu\s+nhỏ(?:\s+(?:trang|chữ|lại))?", ("phim", "mod+-", "Thu nhỏ", True)),
    (r"(?:lên|về|kéo\s+lên|cuộn\s+lên)\s+đầu\s+trang", ("phim", "DAU", "Lên đầu trang", False)),
    (r"(?:xuống|kéo\s+xuống|cuộn\s+xuống|tới)\s+cuối\s+trang", ("phim", "CUOI", "Xuống cuối trang", False)),
    (r"tăng\s+(?:âm\s+lượng|tiếng)|(?:mở|cho)\s+tiếng\s+(?:to|lớn)(?:\s+lên)?", ("tieng", "len", "Tăng âm lượng", False)),
    (r"giảm\s+(?:âm\s+lượng|tiếng)|(?:mở|cho|vặn)\s+tiếng\s+nhỏ(?:\s+lại)?", ("tieng", "xuong", "Giảm âm lượng", False)),
    (r"tắt\s+(?:tiếng|âm\s+thanh)", ("tieng", "tat", "Tắt tiếng", False)),
    (r"(?:bật|mở)\s+(?:tiếng|âm\s+thanh)", ("tieng", "bat", "Bật tiếng", False)),
]
_DON = [(re.compile(r"(?:%s)" % rx, re.I), v) for rx, v in _DON]
_DUNG = re.compile(r"(?:dừng|ngưng|ngừng|stop|thôi)(?:\s+(?:lại|lại\s+đi|ngay|ngay\s+lại|việc|việc\s+này|không\s+làm\s+nữa))?", re.I)
_CUON = re.compile(r"(?:cuộn|kéo|lướt|trượt|lăn)\s*(?:trang\s+)?(xuống|lên)(?:\s+(?:dưới|trên))?(?:\s+(một\s+chút|chút|một\s+tí|tí|tí\s+nữa|chút\s+nữa|nữa|thêm|thêm\s+nữa|nhiều|thật\s+nhiều|mạnh))?|(xuống|lên)\s+(?:dưới|trên|tí|chút|tí\s+nữa|chút\s+nữa|nữa)", re.I)
_LAP = re.compile(r"(?:làm\s+)?(?:nữa|tiếp\s+nữa|thêm\s+nữa|lần\s+nữa)", re.I)
_MO = re.compile(r"(?:mở|bật|khởi\s+động|vào|vô|chuyển\s+sang|chuyển\s+qua|sang|qua)\s+(.+)", re.I)
_TIM = re.compile(r"(?:tìm|tìm\s+kiếm|search|tra)\s+(.+?)\s+(?:trên|ở|trong|bằng)\s+(.+)|(?:lên|vào|mở)\s+(.+?)\s+(?:tìm|tìm\s+kiếm|search|tra)\s+(.+)", re.I)
_TIM_NOI = re.compile(r"(?:tìm|tìm\s+kiếm|search|tra)(?:\s+kiếm)?\s+(?:(?:giúp|giùm|cho)\s+(?:anh|chị|em|tôi|mình)\s+)?(?:(?:trên|ở|bằng|trong)\s+)?(google|youtube|shopee)\s+(?!(?:ads|map|maps|drive|docs|sheet|sheets|dịch|form|forms|chrome|shorts|premium)\b)(.{2,80})", re.I)
_BAM = re.compile(r"(?:bấm|nhấn|ấn|nhấp|click|kích|chọn)\s+(?:(?:vào|vô)\s+)?(?:(?:cái\s+)?(?:nút|ô|mục|thẻ|tab|chữ|liên\s+kết|link|đường\s+dẫn)\s+)?(.+)", re.I)
_PHIM = re.compile(r"(?:bấm|nhấn|ấn)\s+(?:phím\s+)?(.+)", re.I)
_GO = re.compile(r"(?:gõ|đánh|nhập)(?:\s+(?:chữ|dòng|câu|là))?\s+(.+)", re.I)
_TACH = re.compile(r"\s*(?:,\s*)?(?:\brồi\b|\bxong\b|\bsau\s+đó\b|\btiếp\s+theo\b|\bvà\s+sau\s+đó\b)\s*", re.I)
_PHUC_TAP = re.compile(r"\b(?:rồi|sau đó|và|vào ô|trong ô|để|nếu|tất cả các|từng)\b|[;:]", re.I)
_VI_TRI = re.compile(r"\b(?:đầu tiên|thứ|số \d|cuối cùng|bên trái|bên phải|ở trên|ở dưới|đó|này|kia|ấy|màu)\b", re.I)


_CS_DONG_TU = re.compile(r"\b(?:keo|doi|di chuyen|dich|dua|chuyen|day|dat|de|cam|xep|canh|phong|mo rong|thu|ha|an|bat|mo|cho|(?:full|toan|day|kin)(?: ca)? man hinh)\b")
_CS_VI_TRI = [(re.compile(r), v) for r, v in (
    (r"goc (?:tren (?:ben )?trai|(?:ben )?trai (?:o )?(?:phia )?tren)", "goc_tren_trai"), (r"goc (?:tren (?:ben )?phai|(?:ben )?phai (?:o )?(?:phia )?tren)", "goc_tren_phai"),
    (r"goc (?:duoi (?:ben )?trai|(?:ben )?trai (?:o )?(?:phia )?duoi)", "goc_duoi_trai"), (r"goc (?:duoi (?:ben )?phai|(?:ben )?phai (?:o )?(?:phia )?duoi)", "goc_duoi_phai"),
    (r"nua (?:man hinh )?(?:ben )?trai", "nua_trai"), (r"nua (?:man hinh )?(?:ben )?phai", "nua_phai"),
    (r"(?:chinh )?(?:giua|trung tam|chinh giua)\b", "giua"),
    (r"^(?!.*\b(?:chup|quay|ghi|thoat|dung|bo|tat|khoi|khong|huy)\b).*\b(?:het|day|toan|kin|full)(?: ca)? man hinh", "day"),
    (r"(?:phong|mo) (?:to |rong )?.*(?:het|day|toan|kin|full) (?:ca )?man hinh|phong to (?:cai )?(?:cua so|ung dung|app)|phong to (?:cai |khuon |khung )?(?:man hinh|khung hinh)\b(?! .*\bchu\b)|(?:cua so|ung dung|app).* (?:day|toan|kin|het) man hinh", "day"),
    (r"\b(?:thu nho|thu|ha|an|dep) (?:bot |gon )?(?:cai )?(?:man hinh|cua so|ung dung|app|trinh duyet|trang)\b|\b(?:thu nho|ha|an|dep) .*\b(?:xuong|di|lai|gon)\b|^(?:thu nho|ha|an) \S", "nho"),
    (r"(?:ben|qua|sang|phia|mep|canh) (?:ben )?trai", "trai"), (r"(?:ben|qua|sang|phia|mep|canh) (?:ben )?phai", "phai"),
    (r"(?:len|phia|sat|mep) (?:phia |mep |canh )?tren", "tren"), (r"(?:xuong|phia|sat|mep) (?:phia |mep |canh )?duoi", "duoi"))]
VI_TRI_CS = {"giua": "ra giữa màn hình", "trai": "sang trái", "phai": "sang phải", "tren": "lên trên", "duoi": "xuống dưới", "nua_trai": "vào nửa trái", "nua_phai": "vào nửa phải", "day": "đầy màn hình", "nho": "thu nhỏ",
             "goc_tren_trai": "vào góc trên trái", "goc_tren_phai": "vào góc trên phải", "goc_duoi_trai": "vào góc dưới trái", "goc_duoi_phai": "vào góc dưới phải"}


def cua_so_lenh(cau: str, da_cai: list, mac: bool = True):
    """"kéo ứng dụng máy tính qua chính giữa màn hình", "đưa Chrome sang nửa trái": dời cửa sổ. None nếu không rõ là nói về cửa sổ."""
    k = khong_dau(gon_cau(cau))
    if not _CS_DONG_TU.search(k) or re.search(r"\b(?:go|nhan tin|viet|gui|tim|dang|bam|nhan|chon|tab|thanh truot|nut|chuot phai|tep|file|anh|hinh anh|(?<!khung )(?<!cua so )video)\b", k) or len(k) > 150:
        return None
    k = re.sub(r"\bman hinh (?:cua )?(?:cai )?may tinh\b|\b(?:tren|cua) (?:cai )?may tinh\b", "man hinh", k)
    k = re.sub(r"\bben tay (?=trai|phai)", "ben ", k)
    k = re.sub(r"\b(len|xuong)( (?:cai )?goc)(?= (?:ben )?(?:trai|phai)\b(?! (?:o )?(?:phia )?(?:tren|duoi)))", lambda m: m.group(1) + m.group(2) + (" tren" if m.group(1) == "len" else " duoi"), k)
    vt = next((v for rx, v in _CS_VI_TRI if rx.search(k)), None)
    if not vt:
        return None
    if vt == "nho" and re.search(r"\b(?:tieng|am luong|gia|nhac|may cai|may|cac|nhung|het|tat ca|khac)\b", re.sub(r"\bmay tinh\b", "", k)):
        return None             # "hạ tiếng xuống", "ẩn mấy cửa sổ khác" là việc khác
    app, dau = None, -1         # ứng dụng được nhắc SAU CÙNG: "cái thư mục, cái ứng dụng máy tính kéo qua giữa" là nói máy tính
    co = {khong_dau(x): x for x in da_cai}
    for ten in {**{a: (b[0 if mac else 1]) for a, b in TEN_GOI.items()}, **co}.items():
        if len(ten[0]) >= 3 and ten[1] and ten[0] not in ("anh", "tep", "lich"):
            for m in re.finditer(r"\b%s\b" % re.escape(ten[0]), k):
                if m.end() > dau:
                    app, dau = ten[1], m.end()
    if not app and "con chuot" in k and not re.search(r"\b(?:cua so|ung dung|app)\b", k):
        return None
    if not app and not re.search(r"\b(?:cua so|ung dung|app|no|trang nay|cai nay|trinh duyet|khung(?: video| hinh| xem| nay| do| phat)?)\b", k) and not (vt in ("giua", "day", "nho") and "man hinh" in k):
        return None
    if not app and vt == "nho" and not re.search(r"\b(?:cua so|ung dung|man hinh|trinh duyet|trang nay)\b", k):
        return None
    return {"loai": "cs", "gt": vt, "app": app or "", "chu": "%s %s" % ("Kéo" if vt not in ("day", "nho") else "Cho", (app or "cửa sổ này") + " " + VI_TRI_CS[vt])}


_DONG_LOI = re.compile(r"\s+(?:cho\s+(?:nó\s+)?(?:gọn|nhanh|dễ|lẹ|trống|rộng|đẹp)(?:\s+\S+){0,3}|(?:đang\s+)?còn\s+(?:đó\s+)?mà|chứ\s+sao|sao\s+lâu.*)$", re.I)
_LOT = re.compile(r"(?<!\S)(?:(?:giúp|giùm|dùm|hộ|cho)\s+(?:anh|tôi|mình|chị|em)|của\s+(?:anh|tôi|mình|chị|em)|nè|nha|nhé|á|ha|hen|mà|với|luôn|đi|kìa|giùm|dùm)(?!\S)", re.I)
_VAO_DE = re.compile(r"^(?:ý\s+(?:anh\s+)?là|tức\s+là|không\s+phải|(?:bấm|nhấn|click)\s+(?:vô|vào)\s+(?=mở\b)|(?:lấy|cầm|dùng)\s+(?:con\s+)?chuột\s+(?:của\s+anh\s+)?(?:em\s+)?(?:cầm\s+)?(?=kéo|đưa|dời|bấm|nhấn))[\s,]*", re.I)


def loc_dem(cau: str) -> str:
    """Lời nói tự nhiên lẫn nhiều tiếng đệm: "Em em hạ màn hình Chrome này xuống đi cho nó gọn" -> "hạ màn hình Chrome này xuống". Chỉ dùng khi câu nguyên văn không khớp luật nào."""
    c = nfc(cau).strip(" .,!?;:")
    for _ in range(2):
        c = _CAU_DAU.sub("", c + " ").strip(" .,!?")
        c = _VAO_DE.sub("", c)
    c = re.sub(r"(xuống|đi|lại|lên|qua|gọn)\s+cho\s+nó(?:\s+\S+){1,2}$", r"\1", _DONG_LOI.sub("", c), flags=re.I)
    c = nfc(re.sub(r"\s*[.,!?]+\s*", " ", _LOT.sub(" ", c))).strip()
    return re.sub(r"(?:\s+(?:anh|chị|em))+$", "", c)


def _mot(cau: str, da_cai: list, mac: bool):
    x = _mot_goc(cau, da_cai, mac)
    if x and x["loai"] == "bam_ten" and re.match(r"mở\s", x["gt"], re.I):     # "bấm vô mở cho anh tab Facebook"
        x = None
    if x is None and not re.search(r"\b(?:gõ|nhập|viết|nhắn|điền)\b", nfc(cau), re.I):       # câu có nội dung cần gõ thì giữ nguyên từng chữ
        c = loc_dem(cau)
        if c and c != gon_cau(cau):
            x = _mot_goc(c, da_cai, mac)
            if x and x["loai"] == "bam_ten":        # đã bỏ bớt chữ: tên nút có thể thiếu, để AI
                x = None
    return x


def la_tam_dung_mic(cau: str) -> bool:
    """(22/12/2026, chủ) "tạm dừng mic", "tắt mic đi", "dừng nghe nha": chỉ câm micro, việc đang làm vẫn chạy."""
    return bool(re.fullmatch(r"(?:em |may |tisa(?: bot)? )?(?:tam dung|tat|ngung|dung|nghi|khoa|tam tat|tam ngung|tam nghi|tat tieng)(?: cai)? (?:mic|micro|mai|mai cro|mi cro|nghe)"
                             r"(?: (?:di|lai|nha|nhe|giup anh|giup em|cho anh|mot chut|chut|da|mot lat|lat|nua|tam))*", khong_dau(gon_cau(cau))))


def _mot_goc(cau: str, da_cai: list, mac: bool):
    c = gon_cau(cau)
    if re.fullmatch(r"(?:an|cat|thu|thu gon|thu nho|giau)(?: cai)? (?:khung|bang)(?: (?:noi la lam|lenh|nay|chat|noi))*(?: (?:di|lai|xuong|vao))*", khong_dau(c)):
        return {"loai": "khung", "gt": "an", "chu": "Ẩn khung, em vẫn nghe"}
    if la_tam_dung_mic(c):
        return {"loai": "khung", "gt": "tam_dung", "chu": "Tạm dừng mic, bấm nút mic để nghe lại"}      # (22/12/2026) việc đang làm vẫn chạy
    if not c:
        return None
    x = cua_so_lenh(c, da_cai, mac)
    if x:
        return x
    if _DUNG.fullmatch(c):
        return {"loai": "dung", "chu": "Dừng"}
    for rx, v in _DON:
        if rx.fullmatch(c):
            return {"loai": v[0], "gt": v[1], "chu": v[2], "chi_web": v[3]}
    m = _CUON.fullmatch(c)
    if m:
        huong = (m.group(1) or m.group(3)).lower()
        muc = (m.group(2) or "").lower()
        n = 4 if ("chút" in muc or "tí" in muc or (m.group(3) and not m.group(1))) else 25 if ("nhiều" in muc or "mạnh" in muc) else 10
        return {"loai": "cuon", "gt": n if huong == "xuống" else -n, "chu": "Cuộn " + huong}
    if _LAP.fullmatch(c):
        return {"loai": "lap", "chu": "Làm lại lần nữa"}
    m = _TIM.fullmatch(c)
    if m:
        chu, noi = (m.group(1), m.group(2)) if m.group(1) else (m.group(4), m.group(3))
        goc = TIM_O.get(khong_dau(noi))
        if goc and chu and not re.search(r"\brồi\b|\bsau đó\b", chu, re.I):
            u, chu = dia_chi_tim(khong_dau(noi), chu.strip())
            return {"loai": "web", "gt": u, "chu": "Tìm \"%s\" trên %s" % (chu, nfc(noi))}
    m = _TIM_NOI.fullmatch(c)
    if m:                       # "tìm google học viện TISA", "tìm trên youtube nhạc thư giãn"
        u, chu = dia_chi_tim(khong_dau(m.group(1)), m.group(2).strip())
        return {"loai": "web", "gt": u, "chu": "Tìm \"%s\" trên %s" % (chu, nfc(m.group(1)).capitalize())}
    m = _PHIM.fullmatch(c)
    if m and m.group(1).lower() in _PHIM_NOI:
        k = _PHIM_NOI[m.group(1).lower()]
        return {"loai": "phim", "gt": k, "chu": "Nhấn " + k, "chi_web": False}
    m = _MO.fullmatch(c)
    if m and not _PHUC_TAP.search(m.group(1)) and len(m.group(1)) <= 40:
        x = tim_ung_dung(m.group(1), da_cai, mac)
        if x:
            return {"loai": "mo" if x[0] == "app" else "web", "gt": x[1], "chu": "Mở %s" % nfc(m.group(1))}
        return None
    m = _BAM.fullmatch(c)
    if m and not _PHUC_TAP.search(m.group(1)) and not _VI_TRI.search(m.group(1)) and len(m.group(1)) <= 60:
        return {"loai": "bam_ten", "gt": nfc(m.group(1)), "chu": "Bấm \"%s\"" % nfc(m.group(1))}
    m = _GO.fullmatch(nfc(cau).strip(" .")) or _GO.fullmatch(c)
    if m and not _PHUC_TAP.search(m.group(1)) and not re.search(r"\b(?:vào|ở)\b", m.group(1), re.I):
        return {"loai": "go", "gt": m.group(1).strip(), "chu": "Gõ \"%s\"" % m.group(1).strip()[:60]}
    return None


# Trình duyệt nghe "Shopee" ra "sport", "score", "scotte", "spotte", "so bì"...
_SHOPEE = re.compile(r"(\b(?:trên|ở|mở|vào|vô|trang|web|app|qua|sang)\s+)(?:(?!spotify)s[cp]o(?:r|t)\w{0,3}|shop\s?(?:pi|bi|py|ee|pe)|s[oóôố]p?\s?(?:pi|bì|bi|py|pee|pe)|shopp?[ei])(?=\s|$|[.,!?])", re.I)


# "CapCut" hay bị nghe thành "cấp cút", "cấp tích", "các cấp", "cắp cúp"
_CAPCUT = re.compile(r"(\b(?:trong|ở|mở|vào|vô|app|ứng\s+dụng|qua|sang|bên|phần\s+mềm|tắt|đóng|kéo|hạ)\s+(?:cái\s+)?)(?:(?:cấp|cáp|cắp|cặp|cập|cạp|kép|kẹp|cáp|cap|cab|cát)\s*(?:cắt|cút|cụt|cấp|tích|cát|cúp|cốt|cut|cat|cot|cup|kút|két|tắt|cất)|các\s+cấp|cá\s+cược\s+cut)(?=\s|$|[.,!?])", re.I)


# (21/12/2026, chủ: "phát âm tiếng Anh sai, tiếng Việt sai chính tả thì sửa lại ngay để chữ hiện ra đúng tiếng Việt")
# Sổ sửa lỗi nghe: chạy tức thì, không chờ AI. Chỉ những cụm KHÔNG thể là tiếng Việt bình thường, hoặc chỉ sửa khi đứng sau chữ gợi ý.
_SO_NGHE = [(re.compile(r, re.I), d) for r, d in (
    (r"\b(?:du|diu|yu|giu|you)\s*(?:túp|tút|tub|tube|túp bờ|tíu)\b", "YouTube"),
    (r"\b(?:phây|phê|phay|face|phết)\s*(?:búc|bút|book|bốc)\b", "Facebook"),
    (r"\b(?:gu|gú|gúc|goo)\s*(?:gồ|gơ|gô|gle|gồ gồ)\s+(?:đrai|đờ rai|drai|đrái|dai|drive)\b", "Google Drive"),
    (r"\b(?:gu gồ|gúc gồ|gu gơ|gúc gơ|google)\s+(?:sít|sít xờ|shit|sheet|sheets)\b", "Google Sheets"),
    (r"\b(?:gu gồ|gúc gồ|gu gơ|gúc gơ)\b", "Google"),
    (r"\b(?:gờ meo|gi meo|g meo|g mail|gờ mail|gi mail|dê meo)\b", "Gmail"),
    (r"\b(?:cờ rôm|crôm|cờ-rôm|crom|chrôm|crome)\b", "Chrome"),
    (r"\b(?:phai đơ|pai đơ|fai đơ|phai-đơ|fai đờ)\b", "Finder"),
    (r"\b(?:quích|quick|quíc|quit|quých)\s*(?:tham|thai|tim|time|thầm|tai)\b", "QuickTime"),
    (r"\b(?:ti tốc|tik tok|tíc tốc|tích tóc|tic toc|tiktok)\b", "TikTok"),
    (r"\b(?:ken va|can va|căn va|kén va|canva)\b", "Canva"),
    (r"\b(?:chát|chat)\s*(?:gờ pi ti|gi pi ti|gì pi ti|gpt|g p t|pi ti|ghi pi ti|dê pê tê)\b", "ChatGPT"),
    (r"\b(?:ếch xeo|ếch xel|ếch cel|ex cel|ếch sồ|ếch xồ|ếc xeo)\b", "Excel"),
    (r"\b(?:pao pòi|pao poi|power point|pao pời|pao-pòi)\b", "PowerPoint"),
    (r"\b(?:mét xen giơ|mét sen giơ|me xen go|mét-xen-giơ|mét xen dơ)\b", "Messenger"),
    (r"\b(?:in xờ ta|in sta|in xta|in sờ ta)(?:\s*(?:gram|gam|gờ ram))?\b", "Instagram"),
    (r"\b(?:lây da|la da đa|lây za đa|lây-da-đa|la za đa)\b", "Lazada"),
    (r"\b(?:sờ pô ti phai|xờ pô ti phai|spo ti phai|spotiphai)\b", "Spotify"),
    (r"\b(?:tê lê gram|tê-lê-gram|te le gram|tê lê gờ ram)\b", "Telegram"),
    (r"\b(?:nô sần|nốt sần|nô-sần)\b(?=\s|$)", "Notion"),
    (r"\b(?:ai phôn|ai-phôn|ai phone)\b", "iPhone"),
    (r"\b(?:ai pát|ai-pát|ai pad)\b", "iPad"),
    (r"\b(?:mác búc|mác bút|mắc búc|mác-búc)\b", "MacBook"),
    (r"\b(?:pi đi ép|pê đê ép|pi-đi-ép|bi đi ép)\b", "PDF"),
    (r"\b(?:vi đi ô|vi-đi-ô|vi đê ô|vi deo|vi đeo|vi đi o)\b", "video"),
    (r"\b(?:pôn đơ|phôn đơ|fôn đơ|phon đơ|pôn-đơ|fôn đờ)\b", "folder"),
    (r"\b(?:cờ líc|cờ lích|cờ-lích|clích|cơ lích)\b", "click"),
    (r"\b(?:cóp pi|cốp pi|cop pi|cóp-pi|cốp-pi)\b", "copy"),
    (r"\b(?:đao lốt|đao lốc|đao-lốt|đao lót)\b", "download"),
    (r"\b(?:ấp lốt|úp lốt|ắp lốt|ấp-lốt|úp lót)\b", "upload"),
    (r"\b(?:ếch pót|ếch xờ pót|ét pót|ếch-pót|ích pót|ếch pọt)\b", "export"),
    (r"\b(?:tem pờ lết|tem lết|tem-lết|tem pơ lết)\b", "template"),
    (r"\b(?:pờ ri viu|pri viu|bờ ri viu|pri-viu)\b", "preview"),
    (r"\b(?:sết ting|xét tinh|sét tinh|xét ting|sét-ting)\b", "setting"),
    (r"\b(?:ri lốt|ri lót|ri-lốt|rì lốt)\b", "reload"),
    (r"\b(?:lốc ao|lóc ao|lốc-ao|lốc au)\b", "log out"),
    (r"\b(?:lốc in|lóc in|lốc-in)\b", "log in"),
    (r"\b(?:phun|phul|phu)\s+(?:màn hình|sờ crin|xờ crin|sờ-crin|screen)\b", "full màn hình"),
    (r"\b(?:ca líp|cờ líp|clíp)\b", "clip"),
    (r"\b(?:lô gô|lo gô|lô-gô|lo go)\b", "logo"),
    (r"\b(?:mi crô|mai crô|mai-crô|mi-crô)\b", "micro"),
    (r"\b(?:oát sáp|goát sáp|oát-sáp|wát sáp)\b", "WhatsApp"),
    (r"\b(?:gia lô|za lô|zalô|da lô)\b(?=\s|$|[.,!?])", "Zalo"),
)]
# chữ chỉ đổi khi đứng sau động từ gợi ý ("đóng táp" là tab, còn "tạp hóa" vẫn giữ)
_SO_NGHE_SAU = [(re.compile(r, re.I), d) for r, d in (
    (r"(\b(?:đóng|tắt|mở|qua|sang|chuyển|cái|mấy|các|những|thêm)\s+(?:cái\s+|mấy\s+)?)(?:táp|tắp|tép|téc|ta b)\b", r"\1tab"),
    (r"(\b(?:cái|mở|lưu|tải|gửi|xóa|đổi tên|kéo|chọn|tệp|những|mấy|các)\s+)(?:phai|phai lơ|phải lơ|phài)\b(?!\s+(?:không|ko|chứ|rồi|nè|á)\b)", r"\1file"),
    (r"(\b(?:mở|vào|họp|app|ứng dụng|link|phòng)\s+)(?:xôm|zôm|zum|dum)\b", r"\1Zoom"),
    (r"(\b(?:mở|vào|app|ứng dụng|trong|qua|sang)\s+)(?:quơ|qươ|uơ|guốt|quớt)\b", r"\1Word"),
)]
_HOC = {"f": None, "t": 0.0, "ds": []}


def _so_da_hoc():
    """Những chữ anh đã sửa em ("không phải X mà là Y"): dieu-khien-may/sua-chu-da-hoc.json {sai: đúng}."""
    from pathlib import Path
    if _HOC["f"] is None:
        _HOC["f"] = Path(__file__).resolve().parent / "dieu-khien-may" / "sua-chu-da-hoc.json"
    try:
        t = _HOC["f"].stat().st_mtime
    except OSError:
        return []
    if t != _HOC["t"]:
        try:
            import json as _j
            d = _j.loads(_HOC["f"].read_text(encoding="utf-8"))
            _HOC["ds"] = [(re.compile(r"(?<!\w)%s(?!\w)" % re.escape(nfc(k)), re.I), nfc(v)) for k, v in d.items() if k and v][:500]
        except (OSError, ValueError):
            _HOC["ds"] = []
        _HOC["t"] = t
    return _HOC["ds"]


def hoc_sua(sai: str, dung: str) -> bool:
    """Ghi nhớ một cặp chữ nghe sai -> đúng. Chỉ cụm ngắn (1 đến 5 tiếng), khác nhau thật."""
    import json as _j
    sai, dung = nfc(sai).strip(" .,!?\"'“”").lower(), nfc(dung).strip(" .,!?\"'“”")
    if not sai or not dung or len(sai.split()) > 5 or len(dung.split()) > 6 or khong_dau(sai) == khong_dau(dung).lower() and sai == dung.lower():
        return False
    if sai in ("không", "có", "là", "anh", "em", "cái", "này", "đó") or len(sai) < 2:
        return False
    _so_da_hoc()
    f = _HOC["f"]
    try:
        d = _j.loads(f.read_text(encoding="utf-8")) if f.exists() else {}
    except (OSError, ValueError):
        d = {}
    d[sai] = dung
    try:
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(_j.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    except OSError:
        return False
    _HOC["t"] = 0.0
    return True


_SUA_LOI = re.compile(r"(?:^|[,.]\s*)(?:không phải|ko phải|hông phải|chứ không phải)\s+(?:là\s+|chữ\s+)?[\"“]?(.{2,30}?)[\"”]?\s*(?:,\s*)?(?:mà\s+là|mà|là|ý anh là|anh nói là)\s+[\"“]?(.{2,30}?)[\"”]?\s*(?:đó|nha|nhé|á|em|đâu)?\s*[.!?]?$", re.I)
_SUA_LOI2 = re.compile(r"^(?:em\s+)?(?:sửa|ghi|nhớ)\s+(?:lại\s+)?(?:chữ|từ)\s+[\"“]?(.{2,30}?)[\"”]?\s+(?:thành|là)\s+[\"“]?(.{2,30}?)[\"”]?\s*(?:đi|nha|nhé|giùm|giúp)?\s*[.!?]?$", re.I)


def bat_sua_loi(cau: str):
    """"không phải tích tốc mà là TikTok", "sửa chữ ken va thành Canva" -> (sai, đúng) hoặc None."""
    c = nfc(cau).strip()
    m = _SUA_LOI2.search(c) or _SUA_LOI.search(c)
    return (m.group(1).strip(), m.group(2).strip()) if m else None


def sua_nghe(cau: str) -> str:
    """Chữa những chữ hay bị máy nghe nhầm: tên app, web, từ tiếng Anh, chữ anh đã dạy."""
    c = _CAPCUT.sub(r"\1CapCut", _SHOPEE.sub(r"\1Shopee", nfc(cau)))
    if not c:
        return c
    for r, d in _so_da_hoc():
        c = r.sub(d, c)
    for r, d in _SO_NGHE:
        c = r.sub(d, c)
    for r, d in _SO_NGHE_SAU:
        c = r.sub(d, c)
    return re.sub(r"\s{2,}", " ", c)


def trong_app(cau: str, da_cai: list, mac: bool = True):
    """"bấm tạo dự án trong CapCut" -> ("tạo dự án", "CapCut"). None nếu không phải."""
    c = loc_dem(cau)
    m = re.fullmatch(r"(.{3,40}?)\s+(?:trong|ở|trên|bên|của)\s+(?:(?:cái|app|ứng\s+dụng|phần\s+mềm)\s+)*(.{2,30})", c, re.I)
    if not m or _PHUC_TAP.search(m.group(1)) or _VI_TRI.search(m.group(1)) or re.match(r"(?:mở|tìm|gõ|nhập|viết|nhắn|gửi|đóng|tắt|kéo|cuộn|xem|đọc|có|là|màn)\b", m.group(1), re.I):
        return None
    a = tim_ung_dung(m.group(2), da_cai, mac)
    b = re.sub(r"^(?:bấm|nhấn|ấn|nhấp|click|chọn)\s+(?:(?:vào|vô)\s+)?(?:(?:cái\s+)?(?:nút|ô|mục|chữ)\s+)?", "", m.group(1), flags=re.I)
    return (b, a[1]) if a and a[0] == "app" and len(b) >= 3 else None


def theo_am(cau: str, ds: list):
    """Nói trống tên một thứ trên màn hình mà máy nghe sai vài âm ("tạo dáng" là "Tạo dự án"). Chỉ khi có đúng một thứ gần giống."""
    c = re.sub(r"^(?:bấm|nhấn|ấn|nhấp|click|chọn|mở|vào)\s+(?:(?:vào|vô)\s+)?(?:(?:cái\s+)?(?:nút|ô|mục|chữ)\s+)?", "", loc_dem(cau), flags=re.I)
    e = tim_gan_am(c, ds) if len(c.split()) <= 6 else None
    return {"loai": "bam_ten", "gt": nfc(e["ten"]), "chu": "Bấm \"%s\"" % nfc(e["ten"])} if e else None


def tim_gan_am(ten: str, ds: list):
    k = khong_dau(ten).replace(" ", "")
    if len(k) < 6:
        return None
    x = {}
    for e in ds:
        t = khong_dau(e.get("ten")).replace(" ", "")
        if t and not e.get("tat") and abs(len(t) - len(k)) <= 3 and _VAI_BAM.search(str(e.get("vai") or "")):
            d = difflib.SequenceMatcher(None, k, t).ratio()
            if d >= 0.8 and d > x.get(t, (0, None))[0]:
                x[t] = (d, e)
    ds2 = sorted(x.values(), key=lambda y: -y[0])
    return ds2[0][1] if ds2 and (len(ds2) == 1 or ds2[0][0] - ds2[1][0] >= 0.07) else None


_NHO = re.compile(r"(?:hãy\s+)?(?:ghi\s+nhớ|nhớ\s+(?:giùm|giúp|dùm|cho|kỹ|là|rằng|nè))(?:\s+(?:là|rằng|giùm|giúp|dùm|anh|cho|nhé|nha|giùm\s+anh))*\s*[:,]?\s+(.{3,240})", re.I)
_NHO_DS = re.compile(r"(?:em\s+)?(?:đang\s+|còn\s+)?nhớ\s+(?:được\s+)?(?:những\s+)?(?:gì|cái\s+gì|điều\s+gì)(?:\s+về\s+anh)?(?:\s+(?:rồi|vậy|thế|hả|em))*|(?:đọc|kể)\s+(?:lại\s+)?(?:những\s+)?(?:điều|cái)\s+em\s+(?:đang\s+)?nhớ", re.I)
_QUEN = re.compile(r"(?:hãy\s+)?(?:quên|xóa\s+nhớ|bỏ\s+nhớ)(?:\s+(?:đi|giùm|giúp|dùm))*\s+(?:(?:điều|chuyện|vụ|cái)\s+)?(?:là\s+)?(.{2,200})", re.I)
# (22/12/2026, chủ: "bấm vô thư mục cho thuê" mà máy bấm bừa) "bấm vô / vào / vô thư mục X" cũng là mở thư mục, như "mở thư mục X"
_MO_TEP = re.compile(r"(?:mở|bật|xem|coi|(?:bấm|nhấn|click|nhấp)\s+(?:đúp\s+)?(?:vào|vô)|vào|vô)\s+(?:(?:giúp|giùm|dùm|cho)\s+(?:anh|em|mình|chị|tôi)\s+)?(?:luôn\s+)?(?:cái\s+)?"
                     r"(tệp|file|tập\s+tin|thư\s+mục|folder|video|clip|ảnh|hình|nhạc|bài\s+nhạc|tài\s+liệu)\s+(.{2,120})", re.I)
_NOI_TEP = re.compile(r"desktop|màn\s+hình\s+chính|download|tải\s+về|thư\s+mục|documents|tài\s+liệu|movies|pictures|mới\s+nhất|vừa\s+(?:tải|quay|chụp|lưu)|gần\s+(?:nhất|đây)|mới\s+(?:tải|lưu)|\.\w{2,4}\b", re.I)
_QUAY = [(re.compile(r"(?:dừng|ngừng|ngưng|tắt|kết\s+thúc|xong)\s+(?:việc\s+)?(?:quay|ghi)(?:\s+(?:lại\s+)?(?:video\s+)?màn\s+hình)?|quay\s+xong(?:\s+rồi)?", re.I), "dung", "Dừng quay màn hình"),
         (re.compile(r"(?:bắt\s+đầu\s+)?(?:quay\s+(?:video\s+)?màn\s+hình|quay\s+lại\s+video\s+màn\s+hình|ghi\s+(?:lại\s+)?(?:video\s+)?màn\s+hình|quay\s+screen)(?:\s+(?:máy\s+tính|lại|này))*", re.I), "bat", "Quay màn hình"),
         (re.compile(r"chụp\s+(?:lại\s+)?(?:cửa\s+sổ|cái|ứng\s+dụng|trang)\s+(?:này|đang\s+mở|trước\s+mặt)(?:\s+(?:gửi|cho|đưa)\s+anh(?:\s+xem)?)?", re.I), "chup_cs", "Chụp cửa sổ đang mở"),
         (re.compile(r"chụp\s+(?:lại\s+)?(?:ảnh\s+)?màn\s+hình(?:\s+(?:máy\s+tính|lại|này))*(?:\s+(?:gửi|cho|đưa)\s+anh(?:\s+xem)?)?", re.I), "chup", "Chụp màn hình")]


_GIAO = re.compile(r"\bnhắc\s+(?:anh|tôi|mình|em|chị)\b|\bhẹn\s+(?:giờ|lịch)\b|\bđặt\s+(?:lịch|lời\s+nhắc|báo\s+thức)\b|\b(?:mỗi|hằng|hàng)\s+(?:ngày|sáng|tối|tuần|tháng)\b|"
                   r"\b(?:email|e-mail|mail|gmail|hộp\s+thư)\b|\blịch\s+(?:hôm\s+nay|ngày\s+mai|mai|chiều\s+nay|sáng\s+nay|tối\s+nay|tuần\s+này|tuần\s+sau|làm\s+việc|họp)\b|\b(?:google\s+)?drive\b|"
                   r"\b(?:quảng\s+cáo|ads|chiến\s+dịch)\b.*\b(?:bao\s+nhiêu|thế\s+nào|ra\s+sao|hôm\s+qua|hôm\s+nay|tuần|tháng|chi\s+phí|tốn|kết\s+quả|báo\s+cáo|hiệu\s+quả)\b|\bdoanh\s+thu\b|"
                   r"\bđơn\s+hàng\s+(?:hôm\s+nay|mới|hôm\s+qua|tuần)\b|\b(?:khách|data|lead)\s+(?:mới|hôm\s+nay|hôm\s+qua)\b|\bcrm\b|"
                   r"\b(?:viết|soạn|làm)\s+(?:(?:giúp|giùm|dùm|cho)\s+anh\s+)?(?:một\s+|cái\s+|1\s+)?(?:bài|caption|kịch\s+bản|email|nội\s+dung|landing|trang\s+bán|kế\s+hoạch|báo\s+cáo)\b|"
                   r"\bnhờ\s+(?:cộng\s+sự|đội\s+quân|team|bộ\s+não)\b|\bnghiên\s+cứu\b|\bphân\s+tích\b|\btổng\s+hợp\b", re.I)
_KHONG_GIAO = re.compile(r"^(?:mở|vào|vô|bấm|nhấn|chọn|đóng|tắt|qua|sang|cuộn)\b|\b(?:gõ|nhập|điền|dán)\b|\b(?:trang|màn\s+hình|cửa\s+sổ|khung)\s+(?:này|đang\s+mở)\b|\bở\s+đây\b|\btrên\s+này\b", re.I)


# (21/12) "kết nối Gmail", "nối Fanpage giùm anh": mở đúng thẻ ở trang Kết nối và bấm "⚡ Kết nối tự động" (nối nhanh được thì không cần AI, khó thì giao Đạt Đấu Nối).
# Chỉ nhận tên dịch vụ có trong danh sách, để "kết nối wifi", "nối hai clip" không bị hiểu nhầm.
# (21/12) Gmail, Lịch, Drive, Docs, Sheets, Tasks đều đi thẻ "Google Workspace" bản chính chủ: một lần đăng nhập có cả 9 dịch vụ (trang Personal mode
# của Google tự bật API, khỏi màn hình đồng ý). Thẻ Gmail/Lịch/Tasks cũ là bản Developer Preview phải ghi danh chương trình thử nghiệm, đã ẩn với kết nối mới.
_DICH_VU = [(r"gmail|g\s*mail|hộp\s+thư\s+google|(?:google\s+)?(?:calendar|lịch(?:\s+google)?)", "Google Workspace"),
            (r"google\s+ads|quảng\s+cáo\s+google", "Google Ads"), (r"(?:google\s+)?analytics|ga\s*4", "Google Analytics"),
            (r"(?:google\s+)?search\s+console", "Google Search Console"),
            (r"google\s+drive|drive|google\s+docs|docs|google\s+workspace|workspace|google|(?:google\s+)?(?:sheets?|trang\s+tính)|google\s+slides?|danh\s+bạ\s+google", "Google Workspace"), (r"google\s+maps?|bản\s+đồ\s+google", "Google Maps"),
            (r"google\s+tasks?", "Google Workspace"), (r"google\s+keep|keep", "Google Keep"), (r"notebook\s*lm|notebook", "Google NotebookLM"),
            (r"cloudflare|cờ\s*lao\s*phe", "Cloudflare (đăng nhập web)"), (r"zalo(?:\s+cá\s+nhân)?", "Zalo"), (r"zalo\s+oa|zalo\s+official", "Zalo OA"),
            (r"botcake", "Botcake"), (r"composio", "Composio"), (r"asana", "Asana"), (r"substack", "Substack"),
            (r"meta\s+ads|quảng\s+cáo\s+(?:facebook|meta)|facebook\s+ads", "Meta Ads"),
            (r"fan\s*page|trang\s+facebook|facebook|messenger|meta|instagram|threads", "Kết nối Meta"),
            (r"tik\s*tok", "TikTok"), (r"telegram", "Telegram"), (r"hey\s*gen", "HeyGen"), (r"canva", "Canva"), (r"github", "GitHub")]
_KET_NOI = re.compile(r"(?:hãy\s+)?(?:kết\s+nối|đấu\s+nối|nối|liên\s+kết|cài\s+đặt\s+kết\s+nối|cài\s+kết\s+nối)\s+(?:(?:giúp|giùm|dùm|cho)\s+anh\s+)?(?:với\s+)?(?:cái\s+|tài\s+khoản\s+)?"
                      r"(.{2,40}?)(?:\s+(?:vô|vào|với)\s+tisa(?:\s*bot)?)?(?:\s+(?:giúp|giùm|dùm|cho)\s+anh)?(?:\s+(?:đi|nhé|nha|với|luôn))*", re.I)


def dich_vu_ket_noi(cau: str) -> str:
    """Tên thẻ ở trang Kết nối nếu câu là "kết nối <dịch vụ>", không thì ""."""
    m = _KET_NOI.fullmatch(re.sub(r"^(?:em|anh)\s+", "", gon_cau(cau), flags=re.I))
    if not m:
        return ""
    ten = m.group(1).strip(" .,")
    for rx, the in _DICH_VU:
        if re.fullmatch(rx, ten, re.I):
            return the
    return ""


def viec_rieng(cau: str):
    """Việc của "Nói là làm" không bấm gì trên màn hình: nhớ điều anh dặn, mở tệp/thư mục theo tên, quay và chụp màn hình. None nếu không phải."""
    c = gon_cau(cau)
    if not c:
        return None
    the = dich_vu_ket_noi(c)
    if the:
        return {"loai": "ketnoi", "gt": the, "chu": "Kết nối %s" % ("Fanpage (Meta)" if the == "Kết nối Meta" else the)}
    if _NHO_DS.fullmatch(c):
        return {"loai": "nho_ds", "chu": "Đọc điều em đang nhớ"}
    m = _QUEN.fullmatch(c)
    if m:
        return {"loai": "quen", "gt": m.group(1).strip(" .,"), "chu": "Quên điều đã nhớ"}
    m = _NHO.fullmatch(re.sub(r"^(?:em|anh)\s+(?=(?:hãy\s+)?(?:ghi\s+)?nhớ)", "", c, flags=re.I))
    if m:
        return {"loai": "nho", "gt": m.group(1).strip(" .,"), "chu": "Ghi nhớ"}
    for rx, gt, chu in _QUAY:
        if rx.fullmatch(c):
            return {"loai": "quay", "gt": gt, "chu": chu}
    if _GIAO.search(c) and not _KHONG_GIAO.search(c) and len(c.split()) >= 3:
        return {"loai": "giao", "gt": nfc(cau).strip(), "chu": "Giao bộ não chính"}
    m = _MO_TEP.fullmatch(c)
    if m:
        loai = khong_dau(m.group(1))
        if loai in ("video", "clip", "anh", "hinh", "nhac", "bai nhac") and not _NOI_TEP.search(m.group(2)):
            return None             # "mở video đầu tiên" trên YouTube: không phải tệp trên máy
        return {"loai": "motep", "gt": ("" if loai in ("tep", "file", "tap tin", "thu muc", "folder", "tai lieu") else m.group(1) + " ") + m.group(2).strip(" .,"),
                "thu_muc": loai in ("thu muc", "folder"), "chu": "Mở %s %s" % (m.group(1), m.group(2).strip(" .,")[:60])}
    return None


def tuc_thi(cau: str, da_cai: list = (), mac: bool = True):
    """Danh sách việc làm NGAY không cần AI, hoặc None (gửi cho AI). Câu nhiều bước chỉ nhận khi MỌI bước đều rõ."""
    cau = c = sua_nghe(cau)
    if not c or len(c) > 160:
        return None
    x = viec_rieng(c)
    if x:
        return [x]
    x = _mot(c, list(da_cai), mac)
    if x:
        return [x]
    k = khong_dau(c)
    m = re.search(r"\b(?:ha|an|thu nho|dep|thu)\b.*\b(?:man hinh|cua so|ung dung)\b.*\b(?:chua lai|de lai|de thay|giu lai|chi de|chi con|con moi)\b(.*)", k)
    if m:                       # "hạ mấy cái màn hình xuống, chừa lại ứng dụng máy tính thôi"
        app = tim_ung_dung(re.sub(r"\b(?:cai|ung dung|la|thoi|moi|chu|di|lai|app|minh|no)\b", " ", m.group(1)), da_cai, mac)
        if app and app[0] == "app":
            return [{"loai": "mo", "gt": app[1], "chu": "Mở %s" % app[1]}, {"loai": "phim", "gt": "ANKHAC", "chu": "Ẩn các cửa sổ khác", "chi_web": False}]
    m = re.fullmatch(r"((?:mở|bật|vào|vô)\s+.{2,40}?)\s+(?:ra\s+|lên\s+)?((?:bấm|nhấn|click|chọn)\s+.{2,60})", loc_dem(c), re.I)       # "mở CapCut bấm tạo dự án": thiếu chữ "rồi" vẫn hiểu
    if m and not _TACH.search(m.group(1)):
        a, b = _mot(m.group(1), list(da_cai), mac), _BAM.fullmatch(re.sub(r"\s+(?:anh\s+)?(?:mở\s+)?sẵn\s+rồi.*$", "", m.group(2), flags=re.I))
        if a and a["loai"] in ("mo", "web") and b and not _PHUC_TAP.search(b.group(1)) and not _VI_TRI.search(b.group(1)):
            return [a, {"loai": "bam_ten", "gt": nfc(b.group(1)), "chu": "Bấm \"%s\"" % nfc(b.group(1))}]
    phan = [p for p in _TACH.split(c) if p.strip()]
    if not 2 <= len(phan) <= 5:
        return None
    ra = [_mot(p, list(da_cai), mac) for p in phan]
    return ra if all(ra) and not any(r["loai"] in ("dung", "lap") for r in ra) else None


def tim_gan_dung(ten: str, ds: list):
    """Nói thiếu vài chữ: "chợ máy ảnh Fujifilm" là "Chợ mua bán máy ảnh Fujifilm". Đủ ba tiếng, đúng thứ tự, và CHỈ MỘT thứ trên màn hình chứa đủ; không thì None."""
    k = khong_dau(ten).split()
    if len(k) < 3 or sum(map(len, k)) < 9:
        return None
    x = []
    for e in ds:
        t = khong_dau(e.get("ten")).split()
        if e.get("tat") or len(t) > 2.5 * len(k) + 2 or not _VAI_BAM.search(str(e.get("vai") or "")):
            continue
        it = iter(t)
        if all(a in it for a in k):
            x.append((e, " ".join(t)))
    if x and len({t for _, t in x}) > 1:        # "X" và "X Nhóm của bạn" là một thứ hiện hai lần
        ngan = min((t for _, t in x), key=len)
        if not all(t.startswith(ngan) for _, t in x):
            return None
    return min(x, key=lambda y: len(y[1]))[0] if x else None


_VAI_BAM = re.compile(r"button|link|tab|menu|check|radio|cell|row|item|switch|option|field|combo|text|image", re.I)


def tim_phan_tu(ten: str, ds: list):
    """Phần tử khớp tên đã nói. Chỉ trả khi KHỚP DUY NHẤT; không chắc thì None (để AI chọn)."""
    k = khong_dau(ten)
    if not k:
        return None
    cd = [(e, khong_dau(e.get("ten"))) for e in ds if e.get("ten") and _VAI_BAM.search(str(e.get("vai") or "")) and not e.get("tat")]
    for loc in (lambda t: t == k, lambda t: len(k) >= 3 and t.startswith(k + " "), lambda t: len(k) >= 5 and (" " + k + " ") in (" " + t + " ")):
        x = [e for e, t in cd if loc(t)]
        if len(x) > 1:      # cùng một nút hiện hai lần (nhãn và nút bọc ngoài): coi là một nếu cùng chỗ
            o = [e.get("o") or {} for e in x]
            if all(o) and all(abs(a["x"] - o[0]["x"]) < 24 and abs(a["y"] - o[0]["y"]) < 24 for a in o):
                x = x[:1]
        if len(x) == 1:
            return x[0]
        if x:
            return None
    k2 = k.replace(" ", "")     # nhãn nằm trong một dòng chữ bị đọc dính, dấu cách sai: "Chú thích Bỏlóc Điều chỉnh"
    x = [e for e, t in cd if str(e.get("ma") or "").startswith("@chu") and len(k2) >= 5 and k2 in t.replace(" ", "")]
    return tim_gan_dung(ten, ds) or (x[0] if len(x) == 1 else None) or tim_gan_am(ten, ds)


_DONG_TU = re.compile(r"(?:mở|bật|tắt|đóng|thoát|vào|vô|ẩn|hạ|dời|đưa|cầm|lấy|ra|qua|sang|về|lên|xuống|chuyển|bấm|nhấn|ấn|nhấp|click|kích|chọn|bỏ|gõ|đánh|nhập|điền|viết|soạn|tìm|tra|search|lọc|cuộn|kéo|lướt|trượt|lăn|đọc|xem|coi|kiểm\s+tra|"
                      r"gửi|gởi|nhắn|trả\s+lời|bình\s+luận|đăng|gọi|lưu|tải|copy|sao\s+chép|dán|cắt|xóa|xoá|hủy|huỷ|hoàn\s+tác|quay\s+lại|trở\s+lại|lùi|tiến|phóng|thu|tăng|giảm|phát|dừng|chạy|tạo|thêm|sửa|đổi|đặt|"
                      r"di\s+chuyển|sắp\s+xếp|chụp|in|load|refresh|màn\s+hình|tab|táp|cái\s+(?:đầu|thứ|cuối|kia|này)|nữa|tiếp|làm)\b", re.I)


def chi_dem(cau: str) -> bool:
    """Chỉ toàn tiếng đệm ("giúp anh", "nhé em"): đuôi của câu vừa làm, không phải lệnh."""
    return not nfc(cau).strip(" .,!?") or bool(_DEM.fullmatch(nfc(cau)))


def la_lenh(cau: str) -> bool:
    """Câu này rõ là bảo làm việc trên máy (dùng khi ChatGPT Live không chuyển lời), khác với chuyện phiếm hay người khác nói vọng vào."""
    return bool(_DONG_TU.match(gon_cau(cau)))


_XEN_TU = {"u", "uh", "uhm", "um", "a", "à", "ờ", "ừ", "ừm", "ừa", "ờ ha", "vâng", "dạ", "ok", "oke", "okay", "okê", "được", "được rồi", "đúng", "đúng rồi", "phải",
           "nè", "đó", "đây", "đấy", "kìa", "kia", "hả", "hử", "hen", "ha", "nha", "nhé", "nhá", "ơi", "em", "anh", "ông", "bà", "chị", "tôi", "mình", "đi", "luôn", "với", "nữa", "thôi", "giùm", "dùm", "giúp", "cho",
           "làm", "tiếp", "tiếp tục", "cứ", "nhanh", "lẹ", "lên", "cảm", "ơn", "cám", "thanh", "kiu", "thank", "thanks", "hay", "quá", "tốt", "giỏi", "ngon", "rồi", "alo", "này", "cái", "đúng", "vậy", "thế", "đang", "chờ", "đợi", "xíu", "chút", "tí", "xong", "chưa", "sao", "tới", "đâu"}
_XEN_LENH = re.compile(r"\b(?:dừng|ngừng|hủy|huỷ|không\s+phải|sai|nhầm|lại|quay|mở|bấm|nhấn|tìm|gõ|tắt|đóng|xóa|xoá|gửi|stop)\b")


def la_noi_xen(cau: str) -> bool:
    """Câu nói xen lúc em đang làm ("nè", "đó", "làm tiếp đi", "cảm ơn", "ừ đúng rồi"): không phải lệnh mới, đừng dừng việc đang làm.
    Có chữ ra lệnh hay sửa ("dừng", "không phải", "sai rồi", "mở", "bấm"...) thì không tính."""
    c = nfc(cau).lower().strip(" .,!?;:")
    if not c or len(c.split()) > 7:
        return False
    if _XEN_LENH.search(c):
        return False
    tu = re.findall(r"[^\s,.!?;:]+", c)
    return bool(tu) and all(t in _XEN_TU for t in tu)


_VAO = re.compile(r"(?:bấm|nhấn|ấn|nhấp|click|kích|chọn|xem|mở|vào|vô|qua|sang|chuyển\s+sang|chuyển\s+qua|đi\s+tới|tới)\s+(?:(?:vào|vô)\s+)?(?:(?:cái\s+)?(?:nút|ô|mục|thẻ|tab|phần|trang|menu|chữ)\s+)?(.+)", re.I)
_TIM_CHO = re.compile(r"(?:tìm|tìm\s+kiếm|search|tra)(?:\s+kiếm)?\s+(.+)", re.I)
_TIM_SAU = re.compile(r"(.{2,60}?)\s+(?:em\s+)?(?:tìm|kiếm|search|tra)(?:\s+kiếm)?(?:\s+(?:giúp|giùm|cho|đi|anh|với|nha|xem|thử))*", re.I)      # "đồ thời trang nam em tìm giúp anh"
_O_DIA_CHI = re.compile(r"địa\s+chỉ|address|^(?:tìm|search)\s+(?:kiếm\s+)?(?:thẻ|tab)", re.I)   # ô của chính trình duyệt


def theo_ten(cau: str, ds: list):
    """"xem khách hàng", "vào báo giá", hoặc nói trống tên nút: có ĐÚNG MỘT thứ bấm được mang đúng tên đó thì trả việc bấm, khỏi hỏi AI."""
    c = gon_cau(cau)
    m = _VAO.fullmatch(c)
    for ten in ([m.group(1)] if m else []) + [c]:
        k = khong_dau(ten)
        if not k or len(k) < 2 or len(ten) > 60:
            continue
        x = [e for e in ds if khong_dau(e.get("ten")) == k and re.search(r"button|link|tab|menu|check|radio|switch|cell|row|^item$", str(e.get("vai") or ""), re.I) and not e.get("tat")]
        if x and all(e.get("o") for e in x):     # nhãn và nút bọc ngoài cùng chỗ: coi là một
            x = [e for i, e in enumerate(x) if not any(abs(e["o"]["x"] - y["o"]["x"]) < 24 and abs(e["o"]["y"] - y["o"]["y"]) < 24 for y in x[:i])]
        if len(x) == 1:
            return {"loai": "bam_ten", "gt": nfc(x[0]["ten"]), "chu": "Bấm \"%s\"" % nfc(x[0]["ten"])}
        if x:
            return None
    return None


_KEO_THA = re.compile(r"(?:lấy\s+(?:con\s+)?chuột\s+)?(?:cầm\s+|nắm\s+)?(?:kéo|thả|chuyển|đưa)\s+(?:cái\s+)?(.+?)\s+(?:(?:rồi\s+)?(?:thả|bỏ|đặt)\s+)?(?:vào|vô|sang|qua|tới|đến|lên)\s+(?:trong\s+)?(?:cái\s+)?(.+)", re.I)
_GO_O = re.compile(r"(?:gõ|đánh|nhập|điền|ghi)\s+(?:vào|vô)\s+(?:cái\s+)?ô\s+(.+?)\s+(?:chữ|là|dòng|câu|số)\s+(.+)|(?:ô)\s+(.+?)\s+(?:gõ|đánh|nhập|điền|ghi)\s+(?:chữ\s+|là\s+|số\s+)?(.+)", re.I)


def keo_go(cau: str, ds: list):
    """"kéo thẻ Lan thả vào cột Đã chốt", "gõ vào ô tìm kiếm chữ máy ảnh": hai thứ đều khớp DUY NHẤT trên màn hình thì làm luôn, khỏi hỏi AI. Trả việc kèm mã phần tử, None nếu chưa chắc."""
    c = gon_cau(cau)
    m = _GO_O.fullmatch(c)
    if m:
        o, chu = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        o, chu = (y.strip(" \"“”'.,") for y in (o, chu))
        if _PHUC_TAP.search(chu) or re.search(r"\b(?:enter|gửi|tìm)\b", chu, re.I):
            return None
        e = tim_phan_tu(o, [x for x in ds if re.search(r"text|search|combo", str(x.get("vai") or ""), re.I)])
        return {"loai": "go", "so": e["so"], "gt": chu, "chu": "Gõ \"%s\"" % chu[:60]} if e else None
    m = _KEO_THA.fullmatch(c)
    if m:
        bo = lambda s: re.sub(r"^(?:cái|thẻ|mục|tệp|file|ô)\s+", "", s, flags=re.I)
        a, b = (tim_phan_tu(x, ds) or tim_phan_tu(bo(x), ds) for x in m.groups())
        if a and b and a["so"] != b["so"] and a.get("o") and b.get("o"):
            return {"loai": "keo", "so": a["so"], "ten": a["ten"], "so2": b["so"], "ten2": b["ten"]}
    return None


_GIA = re.compile(r"(?:(?:có\s+)?(?:giá|tầm|khoảng|cỡ)\s+)*(dưới|không\s+quá|tối\s+đa|trên|từ)?\s*(?:(?:giá|tầm|khoảng|cỡ)\s+)*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(triệu|tr|nghìn|ngàn|k|đồng|đ|vnđ)?(?:\s*(?:đồng|đ|vnđ))?(?=\s|$)", re.I)


def loc_tim(chu: str):
    """"cái áo nào mà 500.000đ đẹp đẹp á" -> ("áo đẹp", 500000, False): thứ cần tìm, giá, và giá đó là mức thấp nhất hay cao nhất."""
    c, gia, thap = " %s " % nfc(chu), 0, False
    m = next((m for m in _GIA.finditer(c) if m.group(3) or re.search(r"[.,]\d{3}", m.group(2)) or re.search(r"giá|dưới", m.group(0), re.I)), None)
    if m:
        so, dv = m.group(2), (m.group(3) or "").lower()
        n = float(re.sub(r"[.,]", "", so)) if re.fullmatch(r"\d{1,3}(?:[.,]\d{3})+", so) else float(so.replace(",", "."))
        n *= {"triệu": 1e6, "tr": 1e6, "nghìn": 1e3, "ngàn": 1e3, "k": 1e3}.get(dv, 1)
        n = n * 1000 if n < 1000 else n
        gia, thap = int(n), bool(re.fullmatch(r"trên|từ", m.group(1) or "", re.I))
        c = c[:m.start()] + " " + c[m.end():]
    c = re.sub(r"(?<!\S)(?:nào\s+mà|nào\s+đó|gì\s+đó|gì\s+mà|mà|á|ấy|đó|nha|nhé|nè|đi|với|giúp|giùm|cho\s+(?:anh|em|tôi|mình|chị))(?!\S)", " ", c, flags=re.I)
    c = re.sub(r"(?<!\S)(\S+)\s+\1(?!\S)", r"\1", nfc(c), flags=re.I)
    c = re.sub(r"^(?:(?:những|mấy|các|một|cái|chiếc|con|sản\s+phẩm)\s+)+|\s+(?:cho|nào|có|là|thì|giá|của|khoảng|tầm)$", "", nfc(c), flags=re.I)
    return nfc(c), gia, thap


def dia_chi_tim(noi: str, chu: str):
    """(địa chỉ trang tìm, chữ để hiện). Shopee nhận thêm khoảng giá."""
    chu = re.sub(r"^(?:(?:(?:giúp|giùm|dùm|cho)\s+)?(?:anh|chị|em|tôi|mình)\s+(?=\S+\s+\S)|(?:giúp|giùm|dùm)\s+)+(?:cái\s+|mấy\s+cái\s+)?", "", nfc(chu), flags=re.I) or chu
    chu = re.sub(r"(?:\s+(?:đi|ra|lên|xem|coi|nha|nhé|á|với|em|anh))+$", "", chu, flags=re.I) or chu
    c, gia, thap = loc_tim(chu) if "shopee" in TIM_O[noi] else (nfc(chu), 0, False)
    c = c or nfc(chu)
    if "shopee" in TIM_O[noi]:
        c = re.sub(r"\bthời\s+gian\b", "thời trang", c, flags=re.I)      # nghe nhầm, không ai tìm mua "thời gian"
    return TIM_O[noi] + urllib.parse.quote(c) + ("&%s=%d" % ("minPrice" if thap else "maxPrice", gia) if gia else ""), c + (" %s %s đồng" % ("từ" if thap else "tối đa", format(gia, ",").replace(",", ".")) if gia else "")


def tim_lai(cau: str, truoc) -> list | None:
    """"tìm trên Shopee" ngay sau "tìm áo thun": tìm lại đúng thứ vừa tìm ở trang đó."""
    m = re.fullmatch(r"(?:tìm|search|tra)(?:\s+(?:nó|cái\s+đó|lại))?\s+(?:trên|ở|trong|bên)\s+(.+?)(?:\s+(?:á|đó|kìa|chứ|mà))*", gon_cau(cau), re.I)
    goc = TIM_O.get(khong_dau(m.group(1))) if m else None
    if not goc:
        return None
    for c in reversed(list(truoc or [])[-2:]):
        n = _TIM.fullmatch(gon_cau(c))
        chu = (n.group(1) or n.group(4)) if n else (_TIM_CHO.fullmatch(gon_cau(c)) or [None, ""])[1]
        chu = re.sub(r"^(?:(?:những|mấy|các)\s+)?sản\s+phẩm\s+", "", nfc(chu), flags=re.I)
        if chu and not _PHUC_TAP.search(chu) and len(chu.split()) <= 9:
            u, chu = dia_chi_tim(khong_dau(m.group(1)), chu)
            return [{"loai": "web", "gt": u, "chu": "Tìm \"%s\" trên %s" % (chu, nfc(m.group(1)))}]
    return None


def trang_tim(tieu_de: str) -> str:
    """Tiêu đề cửa sổ trình duyệt -> tên trang có địa chỉ tìm riêng ("shopee", "youtube"...), "" nếu không phải."""
    t = khong_dau(tieu_de)
    return next((x for x in ("shopee", "youtube", "tiktok", "facebook") if re.search(r"\b%s\b" % x, t)), "")


def tieu_de_that(t: str) -> str:
    """Bỏ đuôi quảng cáo trong tiêu đề trang tìm của sàn bán hàng ("áo thun Giá Tốt | Mua ngay | Shopee Việt Nam"): nó không phải bước thanh toán."""
    return re.sub(r"\|\s*mua\s+(?:ngay|và\s+bán)[^|]*(?=\|\s*shopee)", "", nfc(t), flags=re.I)


def tim_tai_cho(cau: str, ds: list, trinh_duyet: bool = False, tieu_de: str = ""):
    """"tìm áo mưa" khi cửa sổ có đúng một ô tìm kiếm: gõ và Enter luôn. Trình duyệt không có ô tìm nào trong trang thì tìm bằng Google. Không chắc thì None."""
    m = _TIM_CHO.fullmatch(gon_cau(cau)) or _TIM_SAU.fullmatch(gon_cau(cau))
    if not m:
        return None
    chu = re.sub(r"^(?:(?:giúp|giùm|cho|dùm)\s+(?:anh|chị|em|tôi|mình)|xem)\s+", "", nfc(m.group(1)), flags=re.I)
    if m.re is _TIM_SAU and re.search(r"\b(?:sao|đang|lần|không|chưa|vậy|lại|muốn|nếu|khi|để|bấm|mở|gõ)\b", chu, re.I):
        return None
    if re.fullmatch(r"(?:chưa|xong|gì|đâu|sao|nữa|lại|tiếp|được|ra)(?:\s+(?:chưa|không|gì|đi|vậy|rồi|ta|hả|đâu))*", chu, re.I):
        return None             # "em tìm chưa", "tìm gì vậy": hỏi chứ không phải bảo tìm chữ đó
    noi = trang_tim(tieu_de) if trinh_duyet else ""
    if noi and len(chu.split()) <= 9 and not re.search(r"\b(?:nhóm|bạn bè|trang này|bài viết|bình luận|người|tin nhắn)\b", chu, re.I) and not _PHUC_TAP.search(chu) and not _VI_TRI.search(chu) and not re.search(r"\b(?:trên|ở|trong|bằng|từ|của|giá)\b", chu, re.I):
        chu = re.sub(r"^(?:(?:những|mấy|các)\s+)?sản\s+phẩm\s+", "", chu, flags=re.I)
        u, chu = dia_chi_tim(noi, chu)
        return [{"loai": "web", "gt": u, "chu": "Tìm \"%s\" trên %s" % (chu, noi.capitalize())}]
    if noi == "facebook" and re.match(r"nhóm\s+\S", chu, re.I) and len(chu.split()) <= 9:
        return [{"loai": "web", "gt": "https://www.facebook.com/search/groups/?q=" + urllib.parse.quote(re.sub(r"^nhóm\s+", "", chu, flags=re.I)), "chu": "Tìm %s trên Facebook" % chu}]
    if len(chu.split()) > 6 or _PHUC_TAP.search(chu) or _VI_TRI.search(chu) or re.match(r"(?:cái|những|mấy|các|xem|cho|hiểu|lại|giúp|chỗ|nút|ô|file|tệp)\b", chu, re.I) or re.search(r"\b(?:trên|ở|trong|bằng|từ|của)\b", chu, re.I):
        return None
    o = [e for e in ds if re.search(r"text ?field|search|combo", str(e.get("vai") or ""), re.I) and _O_TIM.search(nfc(e.get("ten"))) and not _O_DIA_CHI.search(nfc(e.get("ten"))) and not e.get("tat")]
    if len(o) == 1:
        chu = re.sub(r"^(?:anh|chị|cô|chú|bác|em|bạn)\s+(?=[A-ZĐÀ-Ỹ])", "", chu)
        return [{"loai": "go", "so": o[0]["so"], "gt": chu}, {"loai": "phim", "gt": "enter", "chu": "Tìm"}]
    if not o and trinh_duyet and not noi:
        return [{"loai": "web", "gt": TIM_O["google"] + urllib.parse.quote(chu), "chu": "Tìm \"%s\" trên Google" % chu}]
    return None


# ---------------------------------------------------------------- dòng lệnh của AI
_DONG = re.compile(r"^\s*(?:[-*`]+\s*)?(bam2|bam|phai|diem2|diemphai|diem|chi|keodiem|keo|cuaso|go|phim|cuon|motep|mo|menu|tg|web|ve|tep|lk|nho|cho|noi|xem|nhin|xong|giao|hieu|sua|timanh|dananh)\b\s*(.*?)\s*`*\s*$", re.I)


def _chuoi(s: str) -> str:
    s = s.strip()
    m = re.match(r'^["“](.*)["”]$', s, re.S)
    return (m.group(1) if m else s).replace('\\"', '"').replace("\\n", "\n")


def doc_dong(dong: str):
    """Một dòng AI viết -> {loai, ...} hoặc None (chữ thừa, bỏ qua)."""
    m = _DONG.match(nfc(dong))
    if not m:
        return None
    v, r = m.group(1).lower(), m.group(2)
    if v == "menu":
        return {"loai": "menu", "gt": _chuoi(r), "chu": "Menu %s" % _chuoi(r)[:60]} if ">" in _chuoi(r) else None
    if v == "tg":
        n = re.match(r"^(\d+(?:[.,]\d+)?)\s*(chon)?", r.strip(), re.I)
        return {"loai": "tg", "gt": float(n.group(1).replace(",", ".")), "chon": bool(n.group(2)), "chu": "Tới giây %s" % n.group(1)} if n else None
    if v == "nho":
        return {"loai": "nho", "gt": _chuoi(r), "chu": "Ghi nhớ"} if _chuoi(r) else None
    if v in ("hieu", "sua"):          # (21/12/2026) hieu "<câu người dùng viết lại đúng chính tả>" "<việc em sẽ làm>"; sua "<chữ nghe sai>" "<chữ đúng>"
        n = re.findall(r'["“]([^"”]*)["”]', r)
        if len(n) >= 2:
            return {"loai": v, "cau": n[0].strip(), "gt": n[1].strip()}
        return {"loai": v, "cau": "", "gt": _chuoi(r)} if v == "hieu" and _chuoi(r) else None
    if v == "motep":
        return {"loai": "motep", "gt": _chuoi(r), "chu": "Mở %s" % _chuoi(r)[:60]} if _chuoi(r) else None
    if v == "lk":
        return {"loai": "lk", "gt": _chuoi(r)} if _chuoi(r) else None
    if v == "tep":
        return {"loai": "tep", "gt": _chuoi(r)} if _chuoi(r) else None
    if v == "timanh":         # (22/12/2026) lên mạng tìm ảnh, tải về máy
        return {"loai": "timanh", "gt": _chuoi(r)} if _chuoi(r) else None
    if v == "dananh":         # dán ảnh vừa tải (hoặc tệp ảnh có tên đó) vào ô đang soạn
        return {"loai": "dananh", "gt": _chuoi(r) if r.strip() else ""}
    if v in ("bam", "bam2", "phai"):
        n = re.match(r"^[#\[]?e?(\d+)\]?\s*(.*)$", r, re.I)
        return {"loai": "bam", "so": int(n.group(1)), "ten": _chuoi(n.group(2)), "kieu": {"bam2": "doi", "phai": "phai"}.get(v, "")} if n else None
    if v in ("diem", "diem2", "diemphai"):
        n = re.match(r"^(\d+)[,\s]+(\d+)\s*(.*)$", r)
        return {"loai": "diem", "x": int(n.group(1)), "y": int(n.group(2)), "ten": _chuoi(n.group(3)), "kieu": {"diem2": "doi", "diemphai": "phai"}.get(v, "")} if n else None
    if v == "chi":            # chỉ chỗ cho người dùng, không bấm: chi e12 "Lưu" hoặc chi 300 420 "Lưu"
        n = re.match(r"^[#\[]?e(\d+)\]?\s*(.*)$", r, re.I)
        if n:
            return {"loai": "chi", "so": int(n.group(1)), "ten": _chuoi(n.group(2))}
        n = re.match(r"^(\d+)[,\s]+(\d+)\s*(.*)$", r)
        return {"loai": "chi", "x": int(n.group(1)), "y": int(n.group(2)), "ten": _chuoi(n.group(3))} if n else None
    if v == "cuaso":
        n = re.match(r"^([a-z_]+)\s*(.*)$", r, re.I)
        return {"loai": "cs", "gt": n.group(1).lower(), "app": _chuoi(n.group(2))} if n and n.group(1).lower() in VI_TRI_CS else None
    if v == "keo":
        n = re.match(r'^[#\[]?e?(\d+)\]?\s*(["“][^"”]*["”])?\s+[#\[]?e?(\d+)\]?\s*(["“][^"”]*["”])?\s*$', r, re.I)
        return {"loai": "keo", "so": int(n.group(1)), "ten": _chuoi(n.group(2) or ""), "so2": int(n.group(3)), "ten2": _chuoi(n.group(4) or "")} if n else None
    if v == "keodiem":
        n = re.match(r"^(\d+)[,\s]+(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*(.*)$", r)
        return {"loai": "keodiem", "x": int(n.group(1)), "y": int(n.group(2)), "x2": int(n.group(3)), "y2": int(n.group(4)), "ten": _chuoi(n.group(5))} if n else None
    if v == "go":
        n = re.match(r'^[#\[]?e?(\d+)\]?\s+(["“].*)$', r, re.S)
        if n:
            return {"loai": "go", "so": int(n.group(1)), "gt": _chuoi(n.group(2))}
        return {"loai": "go", "gt": _chuoi(r)} if r else None
    if v == "phim":
        return {"loai": "phim", "gt": r.lower().replace(" ", "")} if r else None
    if v == "cuon":
        n = re.match(r"^(xuong|xuống|len|lên)(?:\s+(\d+))?", r, re.I)
        if not n:
            return None
        k = min(40, int(n.group(2) or 10))
        return {"loai": "cuon", "gt": k if n.group(1).lower().startswith("x") else -k}
    if v == "web":
        u = _chuoi(r)
        u = u if re.match(r"^https?://", u, re.I) else "https://" + u
        return {"loai": "web", "gt": u} if re.match(r"^https?://[^\s/@]+\.[^\s@]+$", u) and len(u) < 900 else None
    if v == "ve":
        import tisa_noi_ve as VE
        x = VE.doc_lenh(r)
        return VE.viec(x) if x else None
    if v == "cho":
        n = re.match(r"^(\d+(?:[.,]\d+)?)", r)
        return {"loai": "cho", "gt": min(8.0, float(n.group(1).replace(",", ".")) if n else 1.0)}
    if v in ("xem", "nhin"):
        return {"loai": v}
    if not r and v != "xong":
        return None
    return {"loai": v, "gt": _chuoi(r)}


# ---------------------------------------------------------------- rào an toàn (tên nút tiếng Việt và tiếng Anh)
# "cam": tiền bạc, mật khẩu -> AI không bấm, người dùng tự bấm. "hoi": hỏi lại rồi mới bấm, kể cả khi đang để Toàn quyền, vì nghe nhầm một chữ là không rút lại được.
_CAM = re.compile(r"thanh\s*toán|đặt\s+hàng|đặt\s+mua|mua\s+(?:ngay|hàng)|chuyển\s+(?:khoản|tiền)|nạp\s+(?:tiền|thẻ|quỹ)|rút\s+tiền|đặt\s+lệnh|đặt\s+cọc|quyên\s+góp|\bpay\b|pay\s+now|check\s*out|buy\s+now|\bbuy\b|purchase|"
                  r"place\s+(?:your\s+)?order|transfer|withdraw|deposit|donate|top\s*up|subscribe\s+now|start\s+(?:free\s+)?trial|nâng\s+cấp\s+gói|gia\s+hạn\s+gói", re.I)
_HOI = re.compile(r"\bgửi\b|\bgởi\b|\bsend\b|\bxóa\b|\bxoá\b|\bdelete\b|\bremove\b|\berase\b|\bgỡ\b|\bđăng(?!\s*(?:nhập|ký))\b|\bxuất\s+bản\b|\bpublish\b|\bpost\b|\btweet\b|\bchia\s+sẻ\b|\bshare\b|\bđăng\s+xuất\b|\blog\s*out\b|\bsign\s*out\b|"
                  r"\bxác\s+nhận\b|\bconfirm\b|\bđồng\s+ý\b|\bchấp\s+nhận\b|\bcho\s+phép\b|\ballow\b|\baccept\b|\bagree\b|\bauthorize\b|\bapprove\b|\bphê\s+duyệt\b|\bđăng\s+ký\b|\bsign\s*up\b|\bsubmit\b|\bnộp\b|\bhoàn\s+tất\b|\binstall\b|\bgỡ\s+cài\b|"
                  r"\bhủy\s+(?:đơn|kết\s+bạn|theo\s+dõi|đăng|gói|lịch)|\bhuỷ\s+(?:đơn|kết\s+bạn|theo\s+dõi|đăng|gói|lịch)|\bunfriend\b|\bunfollow\b|\bunsubscribe\b|\brời\s+(?:nhóm|khỏi)\b|\bleave\b|\bchặn\b|\bblock\b|\breport\b|\bbáo\s+cáo\s+(?:bài|người)|\bkết\s+bạn\b|\badd\s+friend\b|"
                  r"\bgọi\s+(?:thoại|video|điện|ngay)\b|\bstart\s+call\b|\bformat\b|\breset\b|\bđặt\s+lại\b|\bdiscard\b|\bkhông\s+lưu\b|\bdon'?t\s+save\b|\bghi\s+đè\b|\breplace\b|\boverwrite\b|\bdọn\b|\bđổ\s+rác\b|\bthùng\s+rác\b|\btrash\b|\bmove\s+to\s+bin\b|\bempty\b|\bthu\s+hồi\b|\btắt\s+máy\b|\bkhởi\s+động\s+lại\b|\brestart\b|\bshut\s*down\b|"
                  r"\bbật\s+(?:chiến\s+dịch|quảng\s+cáo)|\btạo\s+(?:chiến\s+dịch|quảng\s+cáo)|\blên\s+lịch\b|\bschedule\b|\bapply\b|\báp\s+dụng\b", re.I)
# Phần mềm dựng phim, ảnh, thiết kế: xóa, cắt, thay, áp dụng hiệu ứng là thao tác dựng bình thường, có Hoàn tác (Cmd+Z), khỏi hỏi (chủ dặn 21/12).
# Vẫn hỏi khi xóa cả dự án, xóa vĩnh viễn, đổ thùng rác, không lưu, đăng, gửi, chia sẻ.
_APP_DUNG = re.compile(r"capcut|剪映|jianying|premiere|final\s*cut|davinci|resolve|imovie|after\s*effects|filmora|descript|vegas|kdenlive|shotcut|"
                       r"photoshop|lightroom|illustrator|pixelmator|affinity|canva|figma|sketch|keynote|powerpoint|garageband|logic\s*pro|audition|audacity|motion|compressor", re.I)
_DUNG_THUONG = re.compile(r"\b(?:xóa|xoá|delete|remove|erase|gỡ|replace|thay\s+thế|ghi\s+đè|apply|áp\s+dụng|reset|đặt\s+lại|đồng\s+ý|ok|xác\s+nhận|confirm|chấp\s+nhận|accept)\b", re.I)
_DUNG_QUAN_TRONG = re.compile(r"dự\s+án|project|bản\s+nháp|draft|vĩnh\s+viễn|permanent|thùng\s+rác|trash|\bbin\b|tệp|file|thư\s+mục|folder|tài\s+khoản|account|"
                              r"không\s+lưu|don'?t\s+save|discard|đăng(?!\s*nhập)|publish|xuất\s+bản|gửi|send|chia\s+sẻ|share|upload|tải\s+lên|đăng\s+xuất|log\s*out|sign\s*out|cài|install", re.I)


def la_app_dung(app: str) -> bool:
    return bool(_APP_DUNG.search(str(app or "")))


_MAT_KHAU = re.compile(r"mật\s*khẩu|password|passcode|\bpin\b|\botp\b|mã\s+xác\s+(?:minh|thực)|verification\s+code|số\s+thẻ|card\s+number|\bcvv\b|\bcvc\b|secure", re.I)
_O_TIM = re.compile(r"tìm|search|địa\s+chỉ|address|url|lọc|filter", re.I)
_NOI_NHAN = re.compile(r"messages|\bmail\b|outlook|zalo|telegram|slack|whatsapp|messenger|discord|teams|skype|viber|signal|facebook|instagram|tiktok|threads|linkedin|gmail|hộp thư|inbox|comment|bình luận|chatgpt|claude|gemini", re.I)
_APP_LENH = re.compile(r"terminal|iterm|warp|powershell|^cmd|command prompt|konsole|hyper|ghostty|kitty|alacritty|wezterm|pwsh|conhost", re.I)


def rui_ro_bam(ten: str, vai: str = "", app: str = "") -> tuple[str, str]:
    """(mức, câu nói): mức "" = bấm được, "hoi" = hỏi lại, "cam" = người dùng tự bấm. `app`: phần mềm dựng phim thì xóa, cắt, thay là bình thường."""
    t = nfc(ten)
    if _MAT_KHAU.search(str(vai or "")):
        return "", ""             # chỉ đưa con trỏ vào ô, chưa gõ gì
    la_nut = bool(re.search(r"button|menu|switch|check|radio", str(vai or ""), re.I))
    dung = la_app_dung(app)
    if not t:
        return ("hoi", "Nút này không có tên, em không chắc nó làm gì. Anh cho bấm không?") if la_nut and not dung else ("", "")
    if len(t) > 48 and not la_nut:      # tiêu đề bài viết, email dài chỉ là liên kết mở ra xem
        return "", ""
    if len(t) > 120:
        t = t[:120]
    if _CAM.search(t):
        return "cam", "Nút \"%s\" liên quan tới tiền, anh tự bấm giúp em." % t[:60]
    if _HOI.search(t):
        if dung and not _DUNG_QUAN_TRONG.search(t) and not _HOI.search(_DUNG_THUONG.sub(" ", t)):
            return "", ""
        return "hoi", "Em bấm \"%s\" nhé?" % t[:60]
    return "", ""


def rui_ro_phim(phim: str, app: str, tieu_de: str, o_go: str = "") -> tuple[str, str]:
    k = set(str(phim or "").lower().split("+"))
    goc = str(phim or "").lower().split("+")[-1]
    mod = k & {"cmd", "ctrl", "mod", "win", "command", "control"}
    noi = "%s %s" % (app, tieu_de)
    if goc in ("enter", "return"):
        if _APP_LENH.search(app or ""):
            return "hoi", "Em chạy lệnh này trong %s nhé?" % app
        if _CAM.search(tieu_de_that(tieu_de)):
            return "cam", "Trang này đang ở bước thanh toán, anh tự bấm giúp em."
        if _O_TIM.search(o_go or ""):
            return "", ""
        if mod or _NOI_NHAN.search(noi):
            return "hoi", "Nhấn Enter ở đây có thể gửi đi luôn. Em nhấn nhé?"
    if goc in ("q", "f4") and (mod or "alt" in k):
        return "hoi", "Em thoát %s nhé?" % (app or "ứng dụng này")
    if goc in ("delete", "backspace", "forwarddelete") and mod and not la_app_dung(app):
        return "hoi", "Em nhấn phím xóa nhé?"
    return "", ""


def rui_ro_go(chu: str, app: str, vai: str = "", ten: str = "") -> tuple[str, str]:
    if _MAT_KHAU.search(str(vai or "")) or _MAT_KHAU.search(nfc(ten)):
        return "cam", "Ô này là mật khẩu hoặc mã bảo mật, anh tự gõ giúp em."
    if _APP_LENH.search(app or ""):
        return "hoi", "Em gõ \"%s\" vào %s nhé?" % (chu[:60], app)
    return "", ""


_CO = re.compile(r"(?:ừ|ờ|ừm|ok|oke|okay|có|được|đồng\s+ý|làm\s+đi|bấm\s+đi|gửi\s+đi|xóa\s+đi|đăng\s+đi|đúng\s+rồi|đúng|phải|yes|cứ\s+làm|làm\s+luôn|tiếp\s+tục|duyệt)(?:[\s,.!]+(?:em|đi|rồi|luôn|nhé|ok|bấm\s+đi|làm\s+đi|gửi\s+đi))*", re.I)
_KHONG = re.compile(r"(?:không|khoan|đừng|thôi|hủy|huỷ|no|chưa|dừng|stop|bỏ)\b.*", re.I)


_CO_DAU = re.compile(r"(?:ừ|ừa|ờ|ừm|ok|oke|okay|okela|được|đồng\s+ý|vâng|đúng\s+rồi|chắc\s+chắn|cứ\s+làm|làm\s+đi|làm\s+luôn|duyệt|yes|có(?=[\s,.!]+(?:em|đi|làm|bấm|gửi|xóa|đăng|mở|luôn|rồi|nhé|chen|ok)\b))(?:[\s,.!]+|$)", re.I)
_CO_NHUNG = re.compile(r"\b(?:không|đừng|khoan|hủy|huỷ|chưa|nhưng|mà\s+khoan|dừng|thôi)\b", re.I)


def tra_loi_hoi(cau: str):
    """Câu đáp khi đang hỏi lại: True (đồng ý) | False (không) | None (không rõ).
    Nói dài vẫn hiểu: "ừ, em mở lên giùm anh đi", "ok làm luôn đi em", "có, em bấm đi" là đồng ý; có "không, đừng, khoan" là không chắc."""
    c = re.sub(r"^(?:em\s+ơi|em|anh\s+nói|à|ờ\s+thì)[\s,]+", "", nfc(cau).strip(" .,!?"), flags=re.I)
    if _KHONG.match(c):
        return False
    if _CO.fullmatch(c):
        return True
    if _CO_DAU.match(c) and not _CO_NHUNG.search(c) and len(c.split()) <= 14:
        return True
    return None


# (21/12/2026, chủ: "phần hội thoại kêu gì làm đó cho nhanh, đừng hỏi lại, Shopee đừng mở 2-3 tab") Đàm thoại (ChatGPT Live) giao MỌI việc cho bộ não chính:
# chậm, hay hỏi lại, mở trang bằng lệnh "mở link" nên mỗi câu một thẻ mới. Câu nào là lệnh ĐIỀU KHIỂN MÁY thì đưa cho "Nói là làm" (làm tiếp trên thẻ đang mở).
# Câu hỏi số liệu, báo cáo, soạn bài, nhắc hẹn, kết nối... vẫn để bộ não chính.
_DK_DAU = re.compile(r"(?:bấm|nhấn|ấn|nhấp|click|kích|cuộn|kéo|lướt|trượt|gõ|đánh\s+chữ|nhập|điền|dán|quay\s+(?:lại|về)|lùi\s+lại|trở\s+(?:lại|về)|tiến\s+tới|đóng|"
                     r"phóng\s+to|thu\s+nhỏ|chọn|tua|tạm\s+dừng|phát|chuyển\s+(?:sang|qua)|làm\s+mới|tải\s+lại|refresh|chụp\s+màn\s+hình|hạ|ẩn|mở|bật|tắt|vào|vô|lên)\b", re.I)
_DK_TIM = re.compile(r"(?:tìm|tìm\s+kiếm|search|tra|kiếm)\b", re.I)
_DK_NOI = re.compile(r"\b(?:shopee|lazada|tiki|youtube|google|facebook|tiktok|zalo|chrome|safari|cốc\s*cốc|web|website|trang|tab|thẻ|cửa\s+sổ|màn\s+hình|nhạc|video|clip|bài\s+hát|"
                     r"capcut|finder|ứng\s+dụng|app|mẫu|sản\s+phẩm|nút|ô|link|liên\s+kết|kết\s+quả|vé)\b", re.I)
_DK_KHONG = re.compile(r"doanh\s+(?:thu|số)|báo\s+cáo|số\s+liệu|thống\s+kê|lợi\s+nhuận|chi\s+phí|ngân\s+sách|đơn\s+hàng|khách\s+hàng|\blead\b|chiến\s+dịch|\bcamp\b|quảng\s+cáo|"
                       r"soạn|viết\s+(?:bài|giúp|cho)|lên\s+kế\s+hoạch|kế\s+hoạch|nhắc|hẹn\s+giờ|đặt\s+lịch|lịch\s+(?:hẹn|làm|họp)|email|hộp\s+thư|ghi\s+nhớ|phân\s+tích|tổng\s+hợp|"
                       r"kết\s+nối|đấu\s+nối|nối\s+\S|cộng\s+sự|giao\s+việc|đăng\s+bài|trả\s+lời\s+khách|tin\s+nhắn\s+khách", re.I)


# (22/12/2026) Câu hỏi về CHÍNH màn hình ("em thấy gì", "quan sát giúp anh"): Nói là làm chụp cửa sổ cho AI nhìn, kể cả trong cuộc gọi Đàm thoại.
HOI_MAN = re.compile(r"(?:nhìn|thấy|xem|coi|quan sát|kiểm tra|soi|đọc)\b.{0,25}\b(?:màn hình|cửa sổ|trang này|trang đó|ở đây|chỗ này|trên đó)"
                      r"|(?:màn hình|cửa sổ|trang)\b.{0,20}\b(?:có gì|đang có|đang hiện|đang mở|thế nào|ra sao|bị gì|lỗi gì)"
                      r"|\b(?:em|mày)\s+(?:có\s+)?(?:thấy|nhìn thấy|nhìn được|xem được)\b|\bđang (?:mở|hiện|làm) (?:gì|cái gì)\b|\bquan sát\b", re.I)

def la_dieu_khien(cau: str, trinh_duyet: bool = False) -> bool:
    """Câu nói trong Đàm thoại là lệnh điều khiển máy (mở web/app, tìm trên trang, bấm, cuộn, gõ, mở nhạc...). `trinh_duyet`: cửa sổ đang làm là trình duyệt
    (khi đó "tìm đồng hồ nam tầm 1 triệu" là tìm ngay trên trang đó)."""
    c = gon_cau(re.sub(r"^(?:(?:đúng\s+rồi|đúng|vâng|ừa?|ờ|ok|oke|okay|được|rồi|thế|vậy\s+thì|thì)[\s,.!]+)+", "", sua_nghe(nfc(cau)).strip(), flags=re.I))
    if not c or len(c.split()) > 28 or _DK_KHONG.search(c):
        return False
    if dich_vu_ket_noi(c) or _GIAO.search(c):
        return False
    if _DUNG.fullmatch(c) or _CUON.match(c):
        return True
    if _DK_DAU.match(c) or HOI_MAN.search(c):
        return True
    if _DK_TIM.match(c) or _TIM_SAU.fullmatch(c):
        return trinh_duyet or bool(_DK_NOI.search(c))
    return False
