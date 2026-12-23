"""tisa_phan_quyen.py - phân quyền nhân viên trên giao diện chính của TISA BOT.

Chủ (admin) cấp cho từng nhân viên từng menu ở 4 mức: Ẩn / Xem / Dùng / Cài đặt. Nhân viên đăng nhập ở /nv/ rồi bấm
"Mở TISA BOT" là vào đúng giao diện chính, nhưng chỉ thấy các menu được cấp, và MÁY CHỦ cũng chặn mọi đường còn lại.

Cách chặn (mặc định là CHẶN):
  - Middleware này đứng ngoài `_auth_guard` của main.py. Yêu cầu có phiên chủ (`tisa_session`) thì đi thẳng như cũ.
  - Yêu cầu chỉ có cookie nhân viên (`tisa_nv`): tra bảng QUY_TAC (menu, phương thức, đường, mức cần). Khớp và nhân viên
    đủ mức thì gắn `request.scope["tisa_nv"]` cho `_auth_guard` cho qua; còn lại trả 403. Đường nào không có trong bảng
    là không được, kể cả khi sau này TISA BOT thêm đường mới.
  - CHI_ADMIN: các phần không bao giờ cấp được (tài khoản và quyền, mật khẩu, khoá API, cập nhật/khôi phục, xoá bộ não,
    AI chạy lệnh trên máy, gói AI). Kiểm TRƯỚC bảng quy tắc nên không quy tắc nào mở nhầm được.
  - WebSocket (trò chuyện, terminal) vẫn đòi phiên chủ (web_security.WebSocketGuard), nhân viên không mở được.
  - AI do nhân viên bấm chỉ chạy ở bot mức Gợi ý / Đọc tài liệu: bot được chủ cho chạy lệnh thì nhân viên không bấm thử,
    không nhờ trả lời được; nhân viên cũng không đổi được mức quyền công cụ của bot.
Mọi thao tác ghi (được làm hay bị chặn) của nhân viên ghi vào nhật ký theo ngày (STATE_DIR/tisa_nhan_vien/nhat-ky/).
"""
import json
import re
import sys
import threading
import time
from datetime import datetime
from urllib.parse import parse_qs

from fastapi import Request
from fastapi.responses import JSONResponse, Response

import config as cfgmod
import tisa_nhan_vien as nvm

AN, XEM, DUNG, CAI = 0, 1, 2, 3
TEN_MUC = ["Ẩn", "Xem", "Dùng", "Cài đặt"]

# Các menu cấp được ở đợt này. `trang`: id trang trên thanh bên hiện ra khi mức >= Xem. `toi_da`: mức cao nhất có nghĩa.
MENU = [
    # V4.21 (chủ 09/12/2026): ba mục đầu thanh bên. Hỏi nhanh / Hỏi chuyên gia chỉ Ẩn hoặc Dùng (`cac_muc`), lưu ở
    # nv["hoi_nhanh"] / nv["chuyen_gia"] (danh sách chuyên gia) như trang Hỏi đáp /nv/ vẫn dùng; quyen_cua tự suy ra.
    {"id": "hoi_nhanh", "ten": "Hỏi nhanh", "trang": ["chat"], "toi_da": DUNG, "cac_muc": [AN, DUNG],
     "muc": ["Không thấy", "", "Hỏi bộ não ngay trong TISA BOT (AI chỉ đọc, không chạy lệnh trên máy)"]},
    {"id": "chuyen_gia", "ten": "Hỏi chuyên gia", "trang": ["workspace"], "toi_da": DUNG, "cac_muc": [AN, DUNG],
     "muc": ["Không thấy", "", "Hỏi các chuyên gia được chọn bên dưới"]},
    {"id": "du_an", "ten": "Giao dự án", "trang": ["dq-du-an"], "toi_da": CAI,
     "muc": ["Không thấy", "Xem dự án, tiến độ, kết quả của đội", "Thêm: giao dự án mới, nhắn trao đổi, gửi tệp cho cộng sự",
             "Thêm: duyệt kết quả, góp ý sửa, đánh dấu xong"]},
    {"id": "chatbot", "ten": "Chatbot và Hộp thư", "trang": ["conversations"], "toi_da": CAI,
     "muc": ["Không thấy", "Đọc tin khách, nhật ký bot", "Thêm: trả lời khách, ghi chú, nhờ bot soạn",
             "Thêm: sửa cấu hình bot được giao, nhãn, tin mẫu"]},
    {"id": "viec", "ten": "Việc", "trang": ["tasks"], "toi_da": CAI,
     "muc": ["Không thấy", "Xem bảng việc", "Thêm: đánh dấu xong, sửa việc của mình",
             "Thêm: xoá, chuyển việc, dừng nhắc lịch"]},
    {"id": "ket_qua", "ten": "Kết quả Đội Quân", "trang": ["dq-ket-qua"], "toi_da": XEM,
     "muc": ["Không thấy", "Xem kết quả các cộng sự đã làm"]},
    {"id": "bo_nao", "ten": "Bộ não (tài liệu)", "trang": ["files"], "toi_da": CAI,
     "muc": ["Không thấy", "Đọc tài liệu", "Thêm: sửa, tải lên (cần Lưu vào bộ não: Được lưu)", "Thêm: xoá tài liệu"]},
    # Đợt 2
    {"id": "quang_cao", "ten": "Quảng cáo", "trang": ["dq-quang-cao"], "toi_da": CAI,
     "muc": ["Không thấy", "Xem số liệu, báo cáo, lịch, tệp", "Thêm: nhờ AI viết bài, làm ảnh/video, phiếu, hồ sơ, tải tệp",
             "Thêm: mục tiêu, chọn tài khoản kho, đồng bộ số, soạn thay đổi chiến dịch (chưa chạy thật)"]},
    {"id": "coach", "ten": "Coach 1:1", "trang": ["dq-coach"], "toi_da": CAI,
     "muc": ["Không thấy", "Xem lộ trình, bài làm", "Thêm: làm bài, hỏi AI coach, tải ảnh",
             "Thêm: quản lý học viên, duyệt chặng, đưa trang lên web"]},
    {"id": "doi_ngu", "ten": "Đội ngũ Đội Quân", "trang": ["dq-doi-ngu"], "toi_da": XEM,
     "muc": ["Không thấy", "Xem sơ đồ đội, hồ sơ cộng sự"]},
    {"id": "nang_luc", "ten": "Kỹ năng và Plugin", "trang": ["skills", "plugins"], "toi_da": XEM,
     "muc": ["Không thấy", "Xem kỹ năng, plugin đã cài"]},
    {"id": "web", "ten": "Quản lý web", "trang": ["dq-web"], "toi_da": CAI,
     "muc": ["Không thấy", "Xem danh sách web, khách để lại thông tin", "Thêm: kiểm tra web còn chạy",
             "Thêm: thêm, sửa, xoá web trong danh sách"]},
    {"id": "chia_se", "ten": "Link chia sẻ", "trang": ["share"], "toi_da": CAI,
     "muc": ["Không thấy", "Xem link chia sẻ tài liệu trong vùng bộ não được cấp",
             "Thêm: (như Xem)", "Thêm: tạo, đổi tên, thu hồi link tài liệu trong vùng được cấp"]},
]
MENU_ID = {m["id"]: m for m in MENU}

# Cột menu bên trái đúng thứ tự giao diện chính (console.js RAIL_GROUPS, tisa-doi-quan.js), cho trang Tài khoản nhân viên
# vẽ bảng phân quyền và hình xem trước. Mỗi mục: (id trang, tên, icon, menu quyền | None, lý do khi không cấp được).
_AD = "Chỉ admin"
THANH_BEN = [
    {"nhom": "", "muc": [
        ("chat", "Hỏi nhanh", "tisa-hoi-nhanh", "hoi_nhanh", ""),
        ("workspace", "Hỏi chuyên gia", "tisa-chuyen-gia", "chuyen_gia", ""),
        ("dq-du-an", "Giao dự án", "tisa-du-an", "du_an", ""),
    ]},
    {"nhom": "Đội Quân AI", "con": True, "muc": [
        ("dq-ket-qua", "Kết quả", "tisa-ket-qua", "ket_qua", ""),
        ("dq-doi-ngu", "Đội ngũ", "tisa-team", "doi_ngu", ""),
    ]},
    {"nhom": "", "muc": [
        ("conversations", "Chatbot", "tisa-truc-khach", "chatbot", ""),
        ("dq-quang-cao", "Quảng Cáo", "tisa-quang-cao", "quang_cao", ""),
        ("dq-hoi-nhom", "Hội nhóm", "tisa-hoi-nhom", None, "Chưa cấp được ở bản này"),
        ("dq-cuoc-hop", "Cuộc họp", "tisa-cuoc-hop", None, _AD + ": ghi âm cuộc họp"),
        ("dq-coach", "Coach 1:1", "tisa-coach", "coach", ""),
    ]},
    {"nhom": "Bộ não", "icon": "tisa-nao", "muc": [
        ("home", "Mạng nơ-ron", "tisa-do-thi", None, _AD + ": thấy toàn bộ bộ não"),
        ("dq-ho-so", "Hồ sơ của anh", "tisa-ho-so", None, _AD),
        ("files", "Tệp tin", "tisa-tep", "bo_nao", ""),
        ("learn", "Tự học", "tisa-tu-hoc", None, _AD + ": đổi cách AI làm việc"),
        ("dq-nap-kien-thuc", "Nạp kiến thức", "tisa-nap", None, _AD + ": ghi thẳng vào bộ não"),
        ("dq-kho", "Kho tư liệu", "tisa-kho-tu-lieu", None, "Chưa cấp được ở bản này"),
    ]},
    {"nhom": "Năng lực", "icon": "tisa-nang-luc", "muc": [
        ("skills", "Kỹ năng", "tisa-ky-nang", "nang_luc", ""),
        ("plugins", "Công cụ", "tisa-cong-cu", "nang_luc", ""),
        ("terminal", "Terminal", "tisa-terminal", None, _AD + ": chạy lệnh trên máy"),
        ("teams", "Team", "tisa-team", None, _AD),
        ("browser", "Trình duyệt", "tisa-web", None, _AD + ": AI điều khiển trình duyệt"),
    ]},
    {"nhom": "Việc", "icon": "tisa-viec", "muc": [
        ("tasks", "Nhiệm vụ", "tisa-danh-sach", "viec", ""),
        ("webhooks", "Tích hợp", "tisa-webhook", None, _AD + ": khoá bí mật"),
    ]},
    {"nhom": "Kết nối", "icon": "tisa-ket-noi", "muc": [
        ("dq-web", "Quản lý web", "tisa-web", "web", ""),
        ("mcp", "Kết nối", "tisa-cam", None, _AD + ": khoá API"),
        ("packs", "TISA Store", "tisa-kho", None, _AD + ": cài thêm vào máy"),
        ("channels", "Kênh Admin", "tisa-kenh", None, _AD),
        ("logins", "Cookies", "tisa-cookie", None, _AD + ": phiên đăng nhập"),
    ]},
    {"nhom": "Hệ thống", "icon": "tisa-he-thong", "muc": [
        ("models", "Models", "tisa-model", None, _AD + ": gói AI"),
        ("settings", "Cài đặt", "tisa-cai-dat", None, _AD),
        ("share", "Link chia sẻ", "tisa-chia-se", "chia_se", ""),
        ("account", "Tài khoản", "tisa-tai-khoan", None, _AD + ": mật khẩu"),
        ("dq-nhan-vien", "Tài khoản nhân viên", "tisa-tai-khoan", None, _AD + ": phân quyền"),
        ("dq-chuyen-may", "Chuyển máy chủ", "tisa-chuyen-may", None, _AD),
        ("dq-nhieu-may", "Nhiều máy", "tisa-nhieu-may", None, _AD),
        ("dq-sao-luu", "Sao lưu dữ liệu", "tisa-sao-luu", None, _AD),
    ]},
]


# V4.22 (chủ 09/12/2026): hai kiểu tài khoản nhân viên.
#   "hoi_dap":  chỉ trang Hỏi đáp /nv/ (AI chỉ đọc bộ não), không vào giao diện chính.
#   "nang_cao": vào thẳng giao diện chính, dùng y như admin các mục admin bật trên cột menu (khung chat chính, chuyển
#               công ty, giao việc cộng sự, trình duyệt AI...). Mục dưới đây KHÔNG bao giờ bật được, và máy chủ vẫn chặn
#               tài khoản, mật khẩu, khoá API, cập nhật/khôi phục, xoá bộ não, tài khoản nhân viên (NC_CHAN).
KIEU = ("hoi_dap", "nang_cao")
NC_KHOA = {
    "models": _AD + ": gói AI, khoá API", "settings": _AD + ": khoá API, cài đặt máy", "mcp": _AD + ": khoá API",
    "logins": _AD + ": phiên đăng nhập", "packs": _AD + ": cài thêm vào máy", "channels": _AD + ": kênh của admin",
    "webhooks": _AD + ": khoá bí mật", "account": _AD + ": mật khẩu", "dq-nhan-vien": _AD + ": phân quyền",
    "dq-chuyen-may": _AD, "dq-nhieu-may": _AD, "dq-cuoc-hop": _AD + ": ghi âm cuộc họp", "dq-tai-khoan": _AD, "dq-ban-thu": _AD,
}
NC_TAT_MAC_DINH = ["dq-coach"]          # Coach 1:1 mặc định tắt với nhân viên, admin bật mới có


def nc_bat_duoc():
    return [t for g in THANH_BEN for t, *_ in g["muc"] if t not in NC_KHOA]


def thanh_ben():
    return [{"nhom": g["nhom"], "con": bool(g.get("con")), "icon": g.get("icon", ""),
             "muc": [{"trang": t, "ten": ten, "icon": ic, "menu": m, "khoa": ly, "nc_khoa": NC_KHOA.get(t, "")}
                     for t, ten, ic, m, ly in g["muc"]]}
            for g in THANH_BEN]


def kieu_cua(nv):
    return "nang_cao" if nv.get("kieu") == "nang_cao" else "hoi_dap"


def nc_trang(nv):
    tat = nv.get("nc_tat")
    tat = set(NC_TAT_MAC_DINH if not isinstance(tat, list) else tat)
    return [t for t in nc_bat_duoc() if t not in tat]
LUU = ("khong", "duyet", "co")

# (menu, phương thức, đường dạng regex khớp trọn, mức cần)
_Q = [
    # Chatbot và Hộp thư
    ("chatbot", "GET", r"/conversations(/.*)?", XEM),
    ("chatbot", "GET", r"/channels/accounts", XEM),
    ("chatbot", "GET", r"/chatbots(/chats|/zalo-labels)?", XEM),
    ("chatbot", "GET", r"/chatbots/[^/]+/(log|reply-policy)", XEM),
    ("chatbot", "POST", r"/conversations/\d+/(read|unread|pin|tags|reply|private-reply|note|draft|ai-reply)", DUNG),
    ("chatbot", "POST", r"/conversations/\d+/(mode|ai|hide)", CAI),
    ("chatbot", "POST|DELETE", r"/conversations/(tags|quick-replies)(/[^/]+)?", CAI),
    ("chatbot", "POST", r"/chatbots/[^/]+/(update|enable|groups|people|try|reply-policy/.+)", CAI),
    # Việc
    ("viec", "GET", r"/(kanban(/health|/task/show)?|viec/all|watch|reminders|incidents|loops/log|my-tasks(/calendar)?"
                    r"|tasks/(stats|bots)|schedules/this-machine|teams/unread|sessions/unread-summary|agents"
                    r"|doiquanagent/api/db/tasks)", XEM),
    ("viec", "POST", r"/my-tasks(/(check|uncheck|mark|move|update|restore))?", DUNG),
    ("viec", "POST", r"/(kanban/hint/dismiss|incidents/resolve|tasks/stats/minutes)", DUNG),
    ("viec", "POST", r"/my-tasks/(delete|project|project/delete)", CAI),
    ("viec", "POST", r"/kanban/task/(move|delete|cancel)", CAI),
    ("viec", "POST", r"/reminders/(cancel|pause|skip|stop)", CAI),
    # Kết quả Đội Quân (bảng Đội Quân là ứng dụng riêng sau /doiquanagent: chỉ cho đọc)
    ("ket_qua", "GET", r"/doiquanagent(/.*)?", XEM),
    # Giao dự án (V4.21): cũng là bảng Đội Quân. Dùng = tạo dự án MỚI, nhắn trao đổi, gửi tệp (xet() kiểm thêm: không ghi đè
    # dự án có sẵn, không gửi lệnh mở/nối thư mục, tạo phòng ban, kỹ năng). Cài đặt = sửa dự án (duyệt, góp ý, xong).
    ("du_an", "GET", r"/doiquanagent(/.*)?", XEM),
    ("du_an", "POST", r"/tisa-doi-quan/tieu-de", XEM),   # rút gọn tên việc để hiện trên bảng (chỉ đọc, có bộ nhớ đệm)
    ("du_an", "POST", r"/doiquanagent/api/(db/messages|assets)", DUNG),
    ("du_an", "PUT", r"/doiquanagent/api/db/results/job-[a-z0-9]{4,20}", DUNG),
    ("du_an", "PATCH", r"/doiquanagent/api/db/(results|messages)/[\w-]{1,60}", CAI),
    # Bộ não
    ("bo_nao", "GET", r"/files/(list|read|raw|download|search|resolve|zip|tree-prefs|md-hong|mdindex)", XEM),
    ("bo_nao", "POST", r"/files/(write|upload|mkdir|rename|taskadd|taskcheck|tree-prefs)", DUNG),
    ("bo_nao", "POST", r"/files/delete", CAI),
    # Quảng cáo. Phần giao việc cho cộng sự Đội Quân (giao-viec, giao-sang-tao, tu-van, so-mcp/bat-dau) không có ở đây:
    # cộng sự chạy được lệnh trên máy. Thêm/xoá tài khoản, bật cho ghi, chạy thay đổi thật trên chiến dịch: chỉ admin.
    ("quang_cao", "GET", r"/tisa-quang-cao/(api/(tong-quan|tai-khoan|du-kien|xuat\.csv|kho|kho/tai-khoan|bai|khung"
                         r"|goi-y-target|ket-noi|tep|tep/[^/]+|phieu|ho-so|ai/tang|ai/doi-hinh|cong-su|thao-tac/nhat-ky"
                         r"|phan-tich-link|so-mcp|so-mcp/ket-qua/[^/]+|tu-van/[^/]+|giao-viec/[^/]+|giao-sang-tao/[^/]+))?", XEM),
    ("quang_cao", "POST", r"/tisa-quang-cao/api/(ai/(viet|anh|video|bao-cao|toi-uu|y-tuong|chi-dao)|phieu|ho-so|tai-len)", DUNG),
    ("quang_cao", "POST", r"/tisa-quang-cao/api/(muc-tieu|kho/chon|kho/dong-bo|thao-tac/chuan-bi|tai-khoan/[^/]+/kiem-tra"
                          r"|phieu/[^/]+/xoa|ho-so/[^/]+/xoa|tep/[^/]+/xoa)", CAI),
    # Coach 1:1 (tiền tố công khai, cổng này vẫn xét cho nhân viên; xem gan()). Bảng: sync/get là đọc, put là ghi.
    ("coach", "GET", r"/tisa-coach/(|so-do|bao-cao|tai-nguyen/[^/]+|api/(trang-thai|models|web/khach|web/dem|th/ve-san-sang"
                     r"|board/(sync|get)|admin/hv|admin/hv/[^/]+/board/(sync|get)))", XEM),
    ("coach", "POST", r"/tisa-coach/api/board/(sync|get)", XEM),
    ("coach", "POST", r"/tisa-coach/api/(board/put|hoi|goi-giong|san-pham/doc|th/doc-anh|th/ve-anh|apify/quet"
                      r"|apify/nghien-cuu|bo-nao)", DUNG),
    ("coach", "POST", r"/tisa-coach/api/admin/hv/[^/]+/board/(sync|get)", XEM),
    ("coach", "POST", r"/tisa-coach/api/(admin/hv|admin/hv/[^/]+|admin/hv/[^/]+/(bo-chang|mau|board/put)|admin/mau"
                      r"|web/dang)", CAI),
    # Đội ngũ: bảng Đội Quân chỉ đọc (cùng đường với Kết quả; có một trong hai là được).
    ("doi_ngu", "GET", r"/doiquanagent(/.*)?", XEM),
    # Kỹ năng và Plugin: chỉ xem. Sửa kỹ năng là đổi cách AI của chủ làm việc (AI đó chạy được lệnh): chỉ admin.
    ("nang_luc", "GET", r"/(skills|skills/get|plugins|plugins/inspect)", XEM),
    # Quản lý web. Đổi khoá nhận form, chạy/cài mẫu web, đăng nhập mẫu, Cloudflare: chỉ admin.
    ("web", "GET", r"/tisa-web/(|api/(ds|tim|khach|mau))", XEM),
    ("web", "POST", r"/tisa-web/api/kiem-tra", DUNG),
    ("web", "POST", r"/tisa-web/api/(luu|xoa)", CAI),
    # Link chia sẻ: chỉ link tài liệu trong vùng bộ não được cấp (link hội thoại là của chủ).
    ("chia_se", "GET", r"/share/(list|of|qr)", XEM),
    ("chia_se", "POST", r"/share/(create|rename|revoke)", CAI),
]
QUY_TAC = [(m, set(pt.split("|")), re.compile(d + r"\Z"), can) for m, pt, d, can in _Q]

# Không bao giờ cấp cho nhân viên, dù mức gì. Kiểm trước QUY_TAC.
CHI_ADMIN = re.compile(
    r"/(auth|tisa-nv|backup|update|restore|claude|runtime|plan-accounts|oauth|terminal|logins|account|provider|models"
    r"|connect|hub|token|tokens|api-keys|tisa-chuyen-may|tisa-nhieu-may|tisa-sao-luu|tisa-tai-khoan|brains/(delete|new|import|export|default)"
    r"|kanban/(run|task/retry|task/grant|task/followup|task/answer|orchestration|purge|clear|stop)|loops/(run-now|toggle)"
    r"|reminders/(run-now|scripts)|chatbots/[^/]+/delete|chatbots/verify-token|channels/accounts/.+|settings/.+)(/.*)?\Z")

# Cần cho giao diện chính khởi động, không lộ gì của chủ (chỉ GET). /settings đi qua bộ lọc _loc_settings.
KHOI_DONG = re.compile(
    r"/(settings|config|background|trinh-duyet/khung/chat|github/icons|i18n/.*|brand-.*|pet-icon|favicon\.ico"
    r"|app-version|tisa-ban|tisa-giao-dien\.(json|css)|tisa-kenh/an|ui/order|pet/menu|push/presence|files/tree-prefs)\Z")
# POST vô hại lúc mở trang. /batch: mỗi lượt đọc bên trong lại đi qua chính app với cookie của người gọi (read_batch.py),
# nên lại qua cổng này từng lượt một.
GHI_KHOI_DONG = re.compile(r"/(client-errors|push/presence|batch)\Z")
# Giao diện tự ghi lúc mở trang (sở thích, đã đọc thông báo...). Đó là đồ của chủ: trả "được" mà không ghi gì.
GHI_GIA = re.compile(r"/(settings|ui/order|notifications/read|files/tree-prefs|sessions/pin-order|star-nudge/check)\Z")

# Cài đặt nhân viên được đọc: ngôn ngữ, múi giờ, tên và logo. Mọi khoá, token, kênh, sao lưu, mô hình thì không.
_SETTINGS_GIU = ("workspace_name", "branding", "locale", "locale_fmt", "lang_list", "ui_lang_list", "dashboard")

_khoa = threading.Lock()


# ---------------------------------------------------------------- dữ liệu quyền của một nhân viên

def _muc_hop_le(m, v):
    try:
        v = max(AN, min(m["toi_da"], int(v or 0)))
    except (TypeError, ValueError):
        return AN
    co = m.get("cac_muc")
    if co and v not in co:
        v = max([x for x in co if x <= v] or [AN])
    return v


def quyen_cua(nv):
    q = dict(nv.get("quyen")) if isinstance(nv.get("quyen"), dict) else {}
    q["hoi_nhanh"] = DUNG if nv.get("hoi_nhanh") else AN
    q["chuyen_gia"] = DUNG if nv.get("chuyen_gia") else AN
    return {m["id"]: _muc_hop_le(m, q.get(m["id"])) for m in MENU}


def trang_cua(nv):
    """Trang trên cột menu nhân viên thấy. Kiểu Hỏi đáp: không có (chỉ dùng trang /nv/)."""
    if kieu_cua(nv) == "nang_cao":
        return nc_trang(nv)
    return []


def lam_sach(d, cu=None):
    """Dữ liệu quyền chủ gửi lên -> dữ liệu lưu. Gọi từ /tisa-nv/api/luu."""
    q = d.get("quyen") if isinstance(d.get("quyen"), dict) else {}
    # hoi_nhanh / chuyen_gia lưu ở nv["hoi_nhanh"], nv["chuyen_gia"] (tisa_nhan_vien.py), không lưu trùng ở đây.
    quyen = {m["id"]: _muc_hop_le(m, q.get(m["id"])) for m in MENU if m["id"] not in ("hoi_nhanh", "chuyen_gia")}
    luu = str(d.get("luu_bo_nao") or "khong")
    gio = str(d.get("gio") or "").strip()
    if gio and not re.match(r"^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$", gio):
        raise ValueError("Giờ làm việc dạng 08:00-18:00.")
    han = str(d.get("het_han") or "").strip()
    if han and not re.match(r"^\d{4}-\d{2}-\d{2}$", han):
        raise ValueError("Ngày hết hạn dạng năm-tháng-ngày.")
    thu_muc = []
    for x in d.get("bo_nao_thu_muc") or []:
        x = str(x).strip().strip("/").replace("\\", "/")
        if x and ".." not in x.split("/") and x not in thu_muc:
            thu_muc.append(x[:200])
    kieu = str(d.get("kieu") or "hoi_dap")
    duoc = set(nc_bat_duoc())
    nc_tat = [t for t in (d.get("nc_tat") if isinstance(d.get("nc_tat"), list) else NC_TAT_MAC_DINH) if t in duoc]
    return {"kieu": kieu if kieu in KIEU else "hoi_dap", "nc_tat": nc_tat,
            "quyen": quyen, "luu_bo_nao": luu if luu in LUU else "khong", "gio": gio, "het_han": han,
            "bo_nao_thu_muc": thu_muc[:50], "goi_y": str(d.get("goi_y") or "")[:40]}


def con_hieu_luc(nv):
    """(được dùng không, lý do). Hết hạn tài khoản hoặc ngoài giờ làm việc thì không."""
    now = datetime.now(nvm.VN)
    han = str(nv.get("het_han") or "")
    if han and now.strftime("%Y-%m-%d") > han:
        return False, "Tài khoản đã hết hạn (%s). Hỏi quản lý của bạn." % han
    gio = str(nv.get("gio") or "")
    if gio:
        tu, _, den = gio.partition("-")
        hm = now.strftime("%H:%M")
        trong = (tu <= hm < den) if tu <= den else (hm >= tu or hm < den)
        if not trong:
            return False, "Ngoài giờ làm việc (%s). Quay lại trong giờ nhé." % gio
    return True, ""


# ---------------------------------------------------------------- nhật ký

def _tep_nhat_ky(ngay):
    return nvm.KHO / "nhat-ky" / ("%s.jsonl" % ngay)


def ghi_nhat_ky(nv, viec, chi_tiet="", kq="ok"):
    ngay = datetime.now(nvm.VN).strftime("%Y-%m-%d")
    p = _tep_nhat_ky(ngay)
    dong = {"t": time.time(), "nv": nv.get("id"), "ten": nv.get("ten") or nv.get("user"), "viec": viec,
            "ct": str(chi_tiet)[:300], "kq": kq}
    try:
        p.parent.mkdir(parents=True, exist_ok=True)
        with _khoa, open(p, "a", encoding="utf-8") as f:
            f.write(json.dumps(dong, ensure_ascii=False) + "\n")
    except OSError:
        pass


def doc_nhat_ky(ngay, nv_id="", gioi_han=1000):
    p = _tep_nhat_ky(ngay)
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", ngay or "") or not p.exists():
        return []
    out = []
    for dong in p.read_text(encoding="utf-8").splitlines():
        try:
            x = json.loads(dong)
        except ValueError:
            continue
        if not nv_id or x.get("nv") == nv_id:
            out.append(x)
    return out[-gioi_han:]


def ngay_co_nhat_ky():
    d = nvm.KHO / "nhat-ky"
    return sorted((p.stem for p in d.glob("*.jsonl")), reverse=True)[:120] if d.is_dir() else []


_TEN_VIEC = [
    (r"/conversations/\d+/(reply|private-reply)", "Trả lời khách"),
    (r"/conversations/\d+/ai-reply", "Nhờ bot trả lời khách"),
    (r"/conversations/\d+/note", "Ghi chú hội thoại"),
    (r"/chatbots/[^/]+/update", "Sửa cấu hình bot"),
    (r"/chatbots/[^/]+/try", "Thử bot"),
    (r"/my-tasks.*", "Cập nhật việc"),
    (r"/kanban/.*", "Cập nhật bảng việc"),
    (r"/files/write", "Sửa tài liệu bộ não"),
    (r"/files/upload", "Tải tài liệu lên bộ não"),
    (r"/files/delete", "Xoá tài liệu bộ não"),
    (r"/files/(mkdir|rename)", "Sắp xếp tài liệu bộ não"),
    (r"/tisa-quang-cao/api/ai/.*", "Nhờ AI làm nội dung quảng cáo"),
    (r"/tisa-quang-cao/api/.*", "Cập nhật Quảng cáo"),
    (r"/tisa-coach/api/(board|admin/hv/[^/]+/board)/put", "Lưu bài Coach"),
    (r"/tisa-coach/api/(hoi|goi-giong|th/.*|san-pham/doc)", "Hỏi AI Coach"),
    (r"/tisa-coach/api/.*", "Cập nhật Coach"),
    (r"/tisa-web/api/.*", "Cập nhật Quản lý web"),
    (r"/share/.*", "Cập nhật link chia sẻ"),
]


def _ten_viec(method, path):
    for d, ten in _TEN_VIEC:
        if re.match(d + r"\Z", path):
            return ten
    return "%s %s" % (method, path)


# ---------------------------------------------------------------- kiểm từng yêu cầu

def _duong(request):
    m = sys.modules.get("main")
    f = getattr(m, "duong_dan_router", None)
    try:
        return f(request) if f else request.url.path
    except Exception:  # noqa: BLE001
        return request.url.path


def _cong_khai(path):
    m = sys.modules.get("main")
    exact = getattr(m, "_AUTH_PUBLIC_EXACT", ())
    prefix = getattr(m, "_AUTH_PUBLIC_PREFIX", ())
    return path in exact or any(path.startswith(p) for p in prefix)


def _coach_xet(path):
    """Coach 1:1 nằm ở tiền tố công khai (học viên, máy trung tâm gọi bằng mã thiết bị), nhưng nhân viên vào thì cổng
    này vẫn xét. Chỉ các đường đăng nhập tài khoản phụ và cổng /hub/ (mã thiết bị riêng) để Coach tự xử như cũ."""
    return path.startswith("/tisa-coach/") and not path.startswith(("/tisa-coach/hub/", "/tisa-coach/dang-"))


def _coach_bat():
    try:
        import tisa_coach
        return bool(tisa_coach.da_kich_hoat())
    except Exception:  # noqa: BLE001
        return False


def _bot(bot_id):
    try:
        import chatbot_store
        return next((b for b in chatbot_store.list_bots() if b.get("id") == bot_id), None)
    except Exception:  # noqa: BLE001
        return None


def _bot_an_toan(b):
    """Bot chỉ được AI do nhân viên bấm chạy khi mức công cụ là Gợi ý hoặc Đọc tài liệu và không có ngoại lệ nâng mức."""
    if not b or str(b.get("muc_quyen") or "suggest") not in ("suggest", "read_docs"):
        return False
    try:
        import chatbot_store
        return not chatbot_store.ngoai_le_nang(b)
    except Exception:  # noqa: BLE001
        return True


def _json_hay_chuoi(v):
    if isinstance(v, str):
        try:
            return json.loads(v) if v.strip() else []
        except ValueError:
            return v
    return v


def _sua_bot_nhay_cam(b, ts):
    """Form Sửa bot gửi lại ĐỦ mọi trường. Nhân viên được sửa câu chữ, giờ trực, người được trả lời...; còn mức quyền
    công cụ, ngoại lệ nâng quyền, cộng sự (Agent) trả lời, bộ não và kênh gắn với bot thì phải giữ nguyên như admin đặt."""
    if not b:
        return "Không tìm thấy Chatbot này."
    if "muc_quyen" in ts and str(ts["muc_quyen"] or "") != str(b.get("muc_quyen") or "suggest"):
        return "Mức quyền công cụ của bot chỉ admin đổi."
    if "ngoai_le" in ts and (_json_hay_chuoi(ts["ngoai_le"]) or []) != (b.get("ngoai_le") or []):
        return "Ngoại lệ quyền của bot chỉ admin đổi."
    ag = b.get("agent") if isinstance(b.get("agent"), dict) else {}
    hien = {"agent_slug": ag.get("slug") or "", "agent_brain": ag.get("brain") or b.get("brain") or "",
            "brain": b.get("brain") or ag.get("brain") or ""}
    for k, ten in (("agent_slug", "cộng sự trả lời"), ("agent_brain", "bộ não của bot"), ("brain", "bộ não của bot")):
        if k in ts and str(ts[k] or "").strip() and str(ts[k]).strip() != str(hien[k]):
            return "Đổi %s chỉ admin làm được." % ten
    if "account_ids" in ts:
        moi = set(x.strip() for x in str(ts["account_ids"] or "").split(",") if x.strip())
        cu = set(str(a.get("id") if isinstance(a, dict) else a) for a in (b.get("accounts") or []))
        if moi != cu:
            return "Gắn hay gỡ kênh của bot chỉ admin làm được."
    return None


def _bot_cua_hoi_thoai(conv_id):
    try:
        import conversations
        c = conversations.chi_tiet(int(conv_id)) or {}
        return str(c.get("bot_id") or "")
    except Exception:  # noqa: BLE001
        return ""


class Vung:
    """Vùng tài liệu nhân viên được chạm: gốc bộ não chính, hoặc các thư mục admin tích chọn trong đó. Tính bằng
    đường TUYỆT ĐỐI vì trang Bộ não tính đường từ "trần duyệt", mà chạy trên máy chủ không bắt đăng nhập thì trần là cả
    ổ đĩa (main._files_ceiling): nhân viên không bao giờ được ra ngoài bộ não."""

    def __init__(self, nv):
        from pathlib import Path
        m = sys.modules.get("main")
        self.tran = Path(m._files_root("brain")).resolve()
        self.goc = Path(m._brain_root("brain")).resolve()
        self.thu_muc = list(nv.get("bo_nao_thu_muc") or [])
        self.cho = [(self.goc / f).resolve() for f in self.thu_muc] or [self.goc]

    def tuyet_doi(self, rel):
        return (self.tran / str(rel or "").strip().replace("\\", "/").lstrip("/")).resolve()

    def tuyet_doi_doc(self, rel):
        """Như _safe_serve_path: thử theo trần trước, không có thì theo gốc bộ não."""
        a = self.tuyet_doi(rel)
        return a if a.exists() else (self.goc / str(rel or "").strip().replace("\\", "/").lstrip("/")).resolve()

    def trong(self, a):
        return any(a == c or c in a.parents for c in self.cho)

    def duyet_duoc(self, a):
        """Trong vùng, hoặc là thư mục cha trên đường đi xuống vùng."""
        return self.trong(a) or any(a in c.parents for c in self.cho)

    def loc(self, d):
        """Lọc câu trả lời /files/list (mục chỉ có `name`, thư mục ở `path` của câu trả lời) và /files/search
        (mục có `path`). Mục không xác định được chỗ thì bỏ."""
        goc = d.get("path") if isinstance(d, dict) and isinstance(d.get("path"), str) else None

        def giu(x):
            p = x.get("path") or x.get("rel")
            if not p and goc is not None and x.get("name"):
                p = goc.rstrip("/") + "/" + x["name"]
            return bool(p) and self.duyet_duoc(self.tuyet_doi_doc(p))
        return _loc_ds(d, giu)


async def _tham_so(request):
    """Tham số của yêu cầu: query, cộng form/JSON của POST. Đọc thân xong thì route phía sau vẫn đọc lại được
    (Starlette giữ bản đã đọc cho các tầng sau)."""
    out = {k: v[-1] for k, v in parse_qs(request.url.query or "").items()}
    if request.method != "GET":
        ct = request.headers.get("content-type", "")
        try:
            if "application/json" in ct:
                d = json.loads((await request.body()) or b"{}")
                if isinstance(d, dict):
                    out.update({k: v for k, v in d.items()})
            elif "form" in ct:
                await request.body()
                f = await request.form()
                out.update({k: v for k, v in f.items() if isinstance(v, str)})
                out["_co_file"] = any(not isinstance(v, str) for v in f.values())
        except Exception:  # noqa: BLE001
            pass
    return out


async def xet(nv, request, method, path):
    """None = cho qua; còn lại là câu báo lý do bị chặn."""
    if CHI_ADMIN.match(path):
        return "Phần này chỉ admin dùng được."
    q = quyen_cua(nv)
    menu, thieu = None, None
    for m, pts, d, can in QUY_TAC:
        if method in pts and d.match(path):
            if q.get(m, 0) >= can:
                menu = m
                break
            thieu = thieu or (m, can)
    if menu is None:
        if thieu:
            m, can = thieu
            return "Bạn được cấp mức «%s» ở %s, việc này cần mức «%s»." % (TEN_MUC[q.get(m, 0)], MENU_ID[m]["ten"], TEN_MUC[can])
        return "Bạn chưa được cấp quyền dùng phần này."
    ts = await _tham_so(request)
    ds_bot = set(nv.get("chatbot") or [])
    if menu == "chatbot":
        mb = re.match(r"/chatbots/([^/]+)/", path)
        if mb and mb.group(1) not in ("chats", "zalo-labels"):
            if mb.group(1) not in ds_bot:
                return "Bạn chưa được giao Chatbot này."
            if path.endswith("/update"):
                ly = _sua_bot_nhay_cam(_bot(mb.group(1)), ts)
                if ly:
                    return ly
            if path.endswith("/try") and not _bot_an_toan(_bot(mb.group(1))):
                return "Bot này được phép chạy lệnh trên máy nên chỉ admin thử được."
        mc = re.match(r"/conversations/(\d+)(/|\Z)", path)
        if mc:
            bid = _bot_cua_hoi_thoai(mc.group(1))
            if bid not in ds_bot:
                return "Hội thoại này thuộc Chatbot bạn chưa được giao."
            if path.endswith("/ai-reply") and not _bot_an_toan(_bot(bid)):
                return "Bot của hội thoại này được phép chạy lệnh trên máy nên chỉ admin nhờ trả lời được."
    if menu == "bo_nao":
        if str(ts.get("brain") or "brain") != "brain":
            return "Bạn chỉ được dùng bộ não chính."
        if method != "GET":
            luu = nv.get("luu_bo_nao") or "khong"
            if luu == "duyet":
                return "Bạn chỉ được đề xuất lưu: dùng nút «Đề xuất lưu vào bộ não» ở trang Hỏi đáp, admin duyệt mới vào bộ não."
            if luu != "co":
                return "Bạn không được lưu gì vào bộ não (admin tắt để bộ não không bị nhiễu)."
        vung = Vung(nv)
        p = ts.get("path")
        if ts.get("folder"):
            return "Hãy chọn thư mục bạn được cấp."
        if path in ("/files/md-hong", "/files/mdindex", "/files/md-hong/sua"):
            if vung.thu_muc:
                return "Bạn chỉ được xem các thư mục admin cấp."
        elif path == "/files/list":
            # như main: không có path là gốc bộ não; có thì theo _safe_serve_path (trần trước, rồi gốc bộ não)
            if p and not vung.duyet_duoc(vung.tuyet_doi_doc(p)):
                return "Bạn chỉ được xem bộ não và các thư mục admin cấp."
        elif path == "/files/search":
            pass                                   # kết quả lọc sau khi trả về
        elif path in ("/files/read", "/files/raw", "/files/download", "/files/zip", "/files/resolve"):
            if not vung.trong(vung.tuyet_doi_doc(p or "")):
                return "Bạn chỉ được xem các thư mục admin cấp."
        elif path == "/files/mkdir":
            if not vung.trong(vung.tuyet_doi((p or "").rstrip("/") + "/x")):
                return "Bạn chỉ được tạo thư mục trong thư mục admin cấp."
        elif not vung.trong(vung.tuyet_doi(p or "")):
            return "Bạn chỉ được dùng các thư mục admin cấp."
    if menu == "du_an":
        ly = await _xet_du_an(method, path, ts)
        if ly:
            return ly
    if menu == "web" and path == "/tisa-web/api/luu" and str(ts.get("thu_muc") or "").strip():
        if not ts.get("id") or str(ts.get("thu_muc")).strip().strip("/") != _thu_muc_web(ts.get("id")):
            return "Thư mục mã nguồn của web chỉ admin đặt."
    if menu == "chia_se":
        vung = Vung(nv)
        if path == "/share/create":
            if str(ts.get("brain") or "brain") != "brain":
                return "Bạn chỉ được chia sẻ tài liệu trong bộ não chính."
            if not vung.trong(vung.tuyet_doi_doc(ts.get("path") or "")):
                return "Bạn chỉ được chia sẻ tài liệu trong các thư mục admin cấp."
        elif path == "/share/of":
            if not vung.trong(vung.tuyet_doi_doc(ts.get("path") or "")):
                return "Bạn chỉ được xem các thư mục admin cấp."
        elif path in ("/share/rename", "/share/revoke", "/share/qr"):
            if not _link_trong_vung(vung, str(ts.get("token") or "")):
                return "Link này không thuộc vùng tài liệu bạn được cấp."
    return None


# Tin nhân viên được gửi lên bảng: hỏi, nhờ làm giúp, trả lời câu cộng sự hỏi. Các loại còn lại mở/nối thư mục trên máy,
# tạo phòng ban, tạo kỹ năng, nạp kiến thức: chỉ admin.
_TIN_DUOC = {"", "hoi", "lam-giup", "tra-loi", "ask", "task"}


async def _xet_du_an(method, path, ts):
    if path == "/doiquanagent/api/db/messages":
        if str(ts.get("from") or "chu") != "chu" or str(ts.get("kind") or "") not in _TIN_DUOC:
            return "Loại tin này chỉ admin gửi được."
    elif method == "PUT":
        if str(ts.get("status") or "") != "hang-doi" or ts.get("demo"):
            return "Bạn chỉ được giao dự án mới."
        vid = path.rsplit("/", 1)[-1]
        import asyncio
        try:
            import tisa_quang_cao_giao_viec as G
            cu = await asyncio.to_thread(G._bang, "GET", "/api/db/results/" + vid)
        except Exception:  # noqa: BLE001  (không có trên bảng: _bang báo lỗi 404)
            cu = None
        if isinstance(cu, dict) and (cu.get("title") or cu.get("task") or cu.get("status")):
            return "Dự án này đã có, bạn chỉ được giao dự án mới."
    return None


def _thu_muc_web(wid):
    try:
        import tisa_web
        w = next((x for x in tisa_web._ds() if x.get("id") == wid), None)
        return str((w or {}).get("thu_muc") or "").strip().strip("/")
    except Exception:  # noqa: BLE001
        return None


def _link_trong_vung(vung, token):
    """Link chia sẻ là của một tài liệu trong vùng nhân viên được cấp (link hội thoại thì không bao giờ)."""
    try:
        import share_store
        b = share_store.get(token)
    except Exception:  # noqa: BLE001
        return False
    if not b or share_store.is_conversation(b) or str(b.get("brain") or "brain") != "brain":
        return False
    return vung.trong(vung.tuyet_doi_doc(b.get("path") or ""))


# ---------------------------------------------------------------- lọc câu trả lời

def _loc_settings(d, nv):
    if not isinstance(d, dict):
        return d
    out = {k: d[k] for k in _SETTINGS_GIU if k in d}
    out["auth"] = {"username": nv.get("ten") or nv.get("user"), "has_password": True}
    out["model"] = {}
    out["setup_done"] = True                     # không mở màn thiết lập lần đầu cho nhân viên
    out["star_nudge"] = {"state": "done"}
    return out


def _loc_ds(d, giu):
    """Lọc mọi danh sách đối tượng trong câu trả lời theo hàm giu(x)."""
    if isinstance(d, list):
        return [x for x in d if not isinstance(x, dict) or giu(x)]
    if isinstance(d, dict):
        return {k: (_loc_ds(v, giu) if isinstance(v, list) else v) for k, v in d.items()}
    return d


async def _doc_than(resp):
    body = b""
    async for c in resp.body_iterator:
        body += c if isinstance(c, bytes) else c.encode("utf-8")
    if "gzip" in resp.headers.get("content-encoding", ""):
        import gzip
        body = gzip.decompress(body)
    return body


def _tra_lai(resp, body):
    h = {k: v for k, v in resp.headers.items() if k.lower() not in ("content-length", "etag", "content-encoding")}
    return Response(body, status_code=resp.status_code, headers=h, media_type=resp.media_type)


async def _loc_json(resp, ham):
    if resp.status_code != 200 or "json" not in resp.headers.get("content-type", ""):
        return resp
    body = await _doc_than(resp)
    try:
        d = ham(json.loads(body))
        body = json.dumps(d, ensure_ascii=False).encode("utf-8")
    except Exception:  # noqa: BLE001
        body = b'{"ok": false, "error": "Kh\\u00f4ng l\\u1ecdc \\u0111\\u01b0\\u1ee3c d\\u1eef li\\u1ec7u"}'
    return _tra_lai(resp, body)


def thong_tin_giao_dien(nv):
    q = quyen_cua(nv)
    return {"id": nv.get("id"), "ten": nv.get("ten") or nv.get("user"), "quyen": q, "trang": trang_cua(nv),
            "hoi_dap": bool(nv.get("hoi_nhanh") or nv.get("chuyen_gia")), "luu_bo_nao": nv.get("luu_bo_nao") or "khong",
            "ten_muc": TEN_MUC, "nang_cao": kieu_cua(nv) == "nang_cao",
            "coach": ("dq-coach" in trang_cua(nv)) and _coach_bat()}


def _ban(ten):
    """Mã phiên bản của một tệp trong dashboard (theo giờ sửa) để trình duyệt không giữ bản cũ."""
    try:
        return "%x" % int((nvm.ROOT / "dashboard" / ten).stat().st_mtime)
    except OSError:
        return "0"


# Đặt lớp trên <html> NGAY khi trang bắt đầu dựng (trước CSS và JS của trang), để phần bị giấu không kịp hiện:
# tisa-nv, nv-<menu>-xem|dung|cai theo mức, nv-bo_nao-ghi|xoa khi được lưu vào bộ não, tnv-he-thong khi có Link chia sẻ.
_LOP_JS = ('(function(N){var c=document.documentElement.classList,t=["xem","dung","cai"],q=N.quyen||{};'
           'if(N.nang_cao){c.add("tisa-nv-nc");return;}c.add("tisa-nv");'
           'for(var m in q){for(var i=0;i<q[m]&&i<3;i++)c.add("nv-"+m+"-"+t[i]);}'
           'if(N.luu_bo_nao==="co"){if(q.bo_nao>=2)c.add("nv-bo_nao-ghi");if(q.bo_nao>=3)c.add("nv-bo_nao-xoa");}'
           'if((N.trang||[]).indexOf("share")>=0)c.add("tnv-he-thong");})(window.TISA_NV);')


def _dau_head(html):
    """Chỗ chèn: ngay sau thẻ <head ...> (trước mọi CSS, JS của trang); không có thì đầu trang."""
    m = re.search(r"<head[^>]*>", html, re.I)
    return m.end() if m else 0


def _json_nv(nv):
    return json.dumps(thong_tin_giao_dien(nv), ensure_ascii=False).replace("</", "<\\/")


def _chen_trang(html, nv):
    # Coach 1:1 hiện trên thanh bên theo cờ localStorage (tisa-coach-cai-dat.js); nhân viên được cấp thì bật cờ trước.
    dau = ('<script>window.TISA_NV=%s;%sif(window.TISA_NV.coach){try{localStorage.setItem("tisa-coach-on","1")}catch(e){}}</script>'
           '<link rel="stylesheet" href="/static/tisa-nv-che.css?v=%s">' % (_json_nv(nv), _LOP_JS, _ban("tisa-nv-che.css")))
    cuoi = '<script src="/static/tisa-nv-che.js?v=%s" defer></script>' % _ban("tisa-nv-che.js")
    i = _dau_head(html)
    html = html[:i] + dau + html[i:]
    j = html.find("</head>")
    return html[:j] + cuoi + html[j:] if j >= 0 else html + cuoi


# Trang chạy trong khung của giao diện chính: bảng Đội Quân (Kết quả, Đội ngũ), Quảng cáo, Quản lý web, Coach 1:1.
_KHUNG = re.compile(r"/(doiquanagent|tisa-quang-cao|tisa-web|tisa-coach)(/.*)?\Z")


def _chen_khung(html, nv):
    chen = ('<script>window.TISA_NV=%s;%s</script><script src="/static/tisa-nv-khung.js?v=%s"></script>'
            % (_json_nv(nv), _LOP_JS, _ban("tisa-nv-khung.js")))
    i = _dau_head(html)
    return html[:i] + chen + html[i:]


# ---------------------------------------------------------------- kiểu Nâng cao

# Không bao giờ cho nhân viên Nâng cao, mọi phương thức: tài khoản, mật khẩu, quyền nhân viên, khoá API, sao lưu,
# cập nhật/khôi phục, chuyển máy, tạo/xoá/nhập/xuất bộ não.
NC_CHAN = re.compile(
    r"/(auth|tisa-nv|tisa-chuyen-may|tisa-nhieu-may|tisa-sao-luu|tisa-tai-khoan|account|api-keys|token|tokens|backup|restore|update|plan-accounts"
    r"|oauth|provider|brains/(delete|new|import|export|default)|chatbots/verify-token|chatbots/[^/]+/delete)(/.*)?\Z")
# Xem được (giao diện cần) nhưng không đổi được: cài đặt máy, gói AI, kết nối khoá API, cookies, cài thêm, kênh admin.
NC_CHAN_GHI = re.compile(
    r"/(settings|models|claude|runtime|connect|hub|logins|mcp|packs|webhooks|channels/accounts)(/.*)?\Z")
# Mục admin TẮT trên cột menu thì máy chủ chặn luôn đường của mục đó: (trang, phương thức | None = mọi, đường).
_NC_DUONG = [
    ("conversations", None, r"/(conversations|chatbots)(/.*)?"),
    ("dq-quang-cao", None, r"/tisa-quang-cao(/.*)?"),
    ("dq-hoi-nhom", None, r"/tisa-hoi-nhom(/.*)?"),
    ("dq-cuoc-hop", None, r"/tisa-cuoc-hop(/.*)?"),
    ("dq-web", None, r"/tisa-web(/.*)?"),
    ("terminal", None, r"/terminal(/.*)?"),
    ("browser", "POST|PUT|PATCH|DELETE", r"/trinh-duyet/.*"),
    ("teams", "POST|PUT|PATCH|DELETE", r"/teams/.*"),
    ("files", "POST|PUT|PATCH|DELETE", r"/files/.*"),
    ("share", "POST|PUT|PATCH|DELETE", r"/share/.*"),
    ("tasks", "POST|PUT|PATCH|DELETE", r"/(kanban|my-tasks|reminders)(/.*)?"),
    ("skills", "POST|PUT|PATCH|DELETE", r"/skills(/.*)?"),
    ("plugins", "POST|PUT|PATCH|DELETE", r"/plugins(/.*)?"),
]
NC_DUONG = [(t, set(pt.split("|")) if pt else None, re.compile(d + r"\Z")) for t, pt, d in _NC_DUONG]
# Không ghi nhật ký: giao diện tự gửi liên tục.
_NC_KHONG_GHI = re.compile(r"/(client-errors|push/presence|batch|tisa-doi-quan/tieu-de|doiquanagent/api/.*)\Z")


def xet_nang_cao(nv, method, path):
    """None = cho qua; còn lại là câu báo lý do bị chặn."""
    if method == "GET" and path == "/provider/models":
        return None          # V4.35: danh sách model để nhân viên chọn ở khung chat (chỉ đọc)
    if NC_CHAN.match(path):
        return "Phần này chỉ admin dùng được (tài khoản, mật khẩu, khoá API, cập nhật, bộ não)."
    if method != "GET" and NC_CHAN_GHI.match(path):
        return "Chỉ admin đổi được cài đặt, gói AI và kết nối."
    trang = set(nc_trang(nv))
    if _coach_xet(path) and "dq-coach" not in trang:
        return "Admin chưa bật Coach 1:1 cho bạn."
    if path.startswith("/doiquanagent") and not trang & {"dq-du-an", "dq-ket-qua", "dq-doi-ngu"}:
        return "Admin chưa bật Đội Quân AI cho bạn."
    for t, pts, d in NC_DUONG:
        if t not in trang and (pts is None or method in pts) and d.match(path):
            return "Admin chưa bật mục này cho bạn."
    return None


def ws_duoc(ws, loai):
    """WebSocket của nhân viên Nâng cao: loai "chat" (khung chat chính, gọi thoại) hoặc "terminal"."""
    try:
        nv = nvm._nv_cua(ws)
        if not nv or kieu_cua(nv) != "nang_cao" or not con_hieu_luc(nv)[0]:
            return False
        trang = set(nc_trang(nv))
        ok = bool(trang & {"chat", "workspace"}) if loai == "chat" else loai in trang
        if ok:
            ghi_nhat_ky(nv, "Mở khung chat chính" if loai == "chat" else "Mở Terminal", "", kq="ok")
        return ok
    except Exception:  # noqa: BLE001
        return False


# ---------------------------------------------------------------- V4.30: lịch sử chat riêng từng nhân viên Nâng cao
# Chủ 10/12: "nhân sự không thấy tin nhắn của admin; admin có nút mở tin nhắn của nhân sự". Mỗi cuộc trò chuyện của khung
# chat chính / trang Cộng sự mà nhân viên mở được ghi chủ là nhân viên đó (TEP_CUOC). Nhân viên chỉ thấy, mở, gửi vào
# cuộc của mình; admin không thấy cuộc của nhân viên trong lịch sử của mình, xem ở trang Nhân viên (nút Tin nhắn).
TEP_CUOC = nvm.KHO / "cuoc-chat-chinh.json"
_khoa_cuoc = threading.Lock()
_cuoc = None
_SID_RE = re.compile(r"^/sessions/([^/]+)(?:/|$)")
_SID_KHONG = {"search", "unread-summary", "new", "pin-order"}


def _bang_cuoc():
    global _cuoc
    if _cuoc is None:
        d = nvm._doc(TEP_CUOC, {})
        _cuoc = d if isinstance(d, dict) else {}
    return _cuoc


def chu_cuoc(sid):
    """Id nhân viên sở hữu cuộc trò chuyện, "" nếu là của admin (hoặc chưa ai)."""
    if not sid:
        return ""
    with _khoa_cuoc:
        return str(_bang_cuoc().get(str(sid)) or "")


def nhan_cuoc(sid, nv_id):
    sid = str(sid or "").strip()
    if not sid or not nv_id:
        return
    with _khoa_cuoc:
        b = _bang_cuoc()
        if b.get(sid):
            return
        b[sid] = nv_id
        nvm._ghi(TEP_CUOC, b)


def cuoc_cua(nv_id):
    with _khoa_cuoc:
        return [k for k, v in _bang_cuoc().items() if v == nv_id]


def co_cuoc_nv():
    with _khoa_cuoc:
        return bool(_bang_cuoc())


def _store():
    m = sys.modules.get("main")
    return m.get_store() if m else None


def cuoc_duoc(nv, sid, nhan=True):
    """Nhân viên dùng được cuộc này không. Cuộc chưa có trong kho (trang vừa tạo id mới) thì nhận làm của nhân viên."""
    sid = str(sid or "").strip()
    if not sid:
        return True
    chu = chu_cuoc(sid)
    if chu:
        return chu == nv["id"]
    try:
        st = _store()
        if st is not None and st.get_session(sid):
            return False             # cuộc có sẵn, không ai nhận: của admin
    except Exception:  # noqa: BLE001
        return False
    if nhan:
        nhan_cuoc(sid, nv["id"])
    return True


def nv_cua_ws(ws):
    """Nhân viên Nâng cao đang dùng WebSocket này (None nếu là admin hay kết nối ảo của máy chủ)."""
    try:
        ck = getattr(ws, "cookies", None) or {}
        if not ck.get(nvm.COOKIE) or cfgmod.valid_session(ck.get("tisa_session", "")):
            return None
        nv = nvm._nv_cua(ws)
        return nv if nv and kieu_cua(nv) == "nang_cao" else None
    except Exception:  # noqa: BLE001
        return None


def loc_goi_ws(nv_id, obj):
    """Gói gửi xuống trang của nhân viên: bỏ gói thuộc cuộc của người khác; hello chỉ giữ lượt đang chạy của mình.
    Trả None = không gửi."""
    if not isinstance(obj, dict):
        return obj
    sid = obj.get("session_id")
    if sid and chu_cuoc(sid) != nv_id:
        return None
    if obj.get("type") == "hello":
        obj = dict(obj)
        for k in ("running", "resumes"):
            if isinstance(obj.get(k), list):
                obj[k] = [x for x in obj[k] if not isinstance(x, dict) or chu_cuoc(x.get("session_id")) == nv_id]
    return obj


def _sua_limit(request, ra=500):
    """Lọc danh sách sau khi lấy: xin nhiều hơn để vẫn đủ số dòng trang cần. Trả limit gốc."""
    qs = parse_qs(request.scope.get("query_string", b"").decode("latin-1"), keep_blank_values=True)
    try:
        goc = int((qs.get("limit") or ["50"])[0])
    except ValueError:
        goc = 50
    qs["limit"] = [str(max(goc, ra))]
    from urllib.parse import urlencode
    request.scope["query_string"] = urlencode(qs, doseq=True).encode("latin-1")
    return goc


async def loc_lich_su(request, call_next, path, giu):
    """GET /sessions, /sessions/search: chỉ giữ cuộc giu(sid) True."""
    if path == "/sessions":
        goc = _sua_limit(request)
        resp = await call_next(request)
        return await _loc_json(resp, lambda d: {**d, "sessions": [x for x in (d.get("sessions") or [])
                                                                    if giu(x.get("id"))][:goc]})
    goc = _sua_limit(request, 200)
    resp = await call_next(request)
    return await _loc_json(resp, lambda d: {**d, "results": [x for x in (d.get("results") or [])
                                                              if giu(x.get("session_id"))][:goc]})


# ---------------------------------------------------------------- gắn vào app

def gan(app):

    async def _nang_cao(request, call_next, nv, method, path):
        if path == "/":
            resp = await call_next(request)
            if resp.status_code != 200 or "html" not in resp.headers.get("content-type", ""):
                return resp
            body = await _doc_than(resp)
            return _tra_lai(resp, _chen_trang(body.decode("utf-8", "replace"), nv).encode("utf-8"))
        if method == "POST" and GHI_GIA.match(path) and path != "/notifications/read":
            return JSONResponse({"ok": True})      # sở thích giao diện của admin: nhân viên không ghi đè
        ly_do = xet_nang_cao(nv, method, path)
        if ly_do:
            if method != "GET":
                ghi_nhat_ky(nv, _ten_viec(method, path), ly_do, kq="chan")
            return JSONResponse({"ok": False, "error": ly_do, "nv_chan": True}, status_code=403)
        request.scope["tisa_nv"] = nv["id"]
        # V4.30: lịch sử chat riêng
        if method == "GET" and path in ("/sessions", "/sessions/search"):
            return await loc_lich_su(request, call_next, path, lambda sid: chu_cuoc(sid) == nv["id"])
        if path == "/sessions/unread-summary":
            return JSONResponse({"ok": True, "chat": 0, "workspace": 0})
        if path == "/sessions/pin-order":
            return JSONResponse({"ok": True})
        m_sid = _SID_RE.match(path)
        if m_sid and m_sid.group(1) not in _SID_KHONG and not cuoc_duoc(nv, m_sid.group(1)):
            return JSONResponse({"error": "not found"}, status_code=404)
        resp = await call_next(request)
        if method == "POST" and path == "/sessions/new" and resp.status_code == 200:
            body = await _doc_than(resp)
            try:
                nhan_cuoc(json.loads(body).get("id"), nv["id"])
            except Exception:  # noqa: BLE001
                pass
            resp = _tra_lai(resp, body)
        if method != "GET" and not _NC_KHONG_GHI.match(path):
            ghi_nhat_ky(nv, _ten_viec(method, path), "", kq="ok" if resp.status_code < 400 else "loi %d" % resp.status_code)
        return resp

    @app.middleware("http")
    async def _tisa_phan_quyen_mw(request: Request, call_next):
        if request.method == "POST" and request.url.path == "/auth/login" and request.cookies.get(nvm.COOKIE):
            # admin đăng nhập trên trình duyệt đang có phiên nhân viên: bỏ phiên nhân viên (mỗi trình duyệt một tài khoản)
            resp = await call_next(request)
            if resp.status_code == 200:
                resp.delete_cookie(nvm.COOKIE, path="/")
                resp.delete_cookie(nvm.COOKIE, path="/nv")
            return resp
        if not request.cookies.get(nvm.COOKIE) or cfgmod.valid_session(request.cookies.get("tisa_session", "")):
            # admin: lịch sử của admin không lẫn cuộc của nhân viên (xem ở trang Nhân viên, nút Tin nhắn)
            if request.method == "GET" and request.url.path in ("/sessions", "/sessions/search"):
                xem = request.query_params.get("nv_xem") or ""
                if xem:          # ô "Lịch sử của" trong cột lịch sử: cuộc của một nhân viên
                    return await loc_lich_su(request, call_next, request.url.path, lambda sid: chu_cuoc(sid) == xem)
                if co_cuoc_nv():
                    return await loc_lich_su(request, call_next, request.url.path, lambda sid: not chu_cuoc(sid))
            return await call_next(request)
        path = _duong(request)
        method = request.method.upper()
        if method == "HEAD":
            method = "GET"
        if path.startswith("/nv/") or path == "/nv" or (_cong_khai(path) and path not in ("/", "/auth/status")
                                                         and not _coach_xet(path)):
            return await call_next(request)
        nv = nvm._nv_cua(request)
        if not nv:
            return await call_next(request)      # phiên nhân viên hết: để cổng đăng nhập xử như người lạ
        ok, ly_do = con_hieu_luc(nv)
        if not ok:
            if path == "/":
                return Response(status_code=302, headers={"location": "/nv/"})
            return JSONResponse({"ok": False, "error": ly_do, "nv_chan": True}, status_code=403)
        if path == "/auth/status":
            return JSONResponse({"needs_setup": False, "auth_required": True, "require_login": True, "authed": True,
                                 "setup_locked": False, "totp_enabled": False, "totp_broken": False,
                                 "totp_recovery_left": None, "totp_suggested": False,
                                 "username": nv.get("ten") or nv.get("user"), "nhan_vien": True})
        if kieu_cua(nv) == "nang_cao":
            return await _nang_cao(request, call_next, nv, method, path)
        if path != "/":
            # Kiểu Hỏi đáp chỉ dùng trang /nv/ (đi riêng ở trên), không gọi gì của giao diện chính.
            return JSONResponse({"ok": False, "error": "Tài khoản của bạn chỉ dùng trang Hỏi đáp.", "nv_chan": True},
                                status_code=403)
        if path == "/":
            if not trang_cua(nv):
                return Response(status_code=302, headers={"location": "/nv/"})
            resp = await call_next(request)
            if resp.status_code != 200 or "html" not in resp.headers.get("content-type", ""):
                return resp
            body = await _doc_than(resp)
            return _tra_lai(resp, _chen_trang(body.decode("utf-8", "replace"), nv).encode("utf-8"))
        if (method == "GET" and KHOI_DONG.match(path)) or (method == "POST" and GHI_KHOI_DONG.match(path)):
            request.scope["tisa_nv"] = nv["id"]
            resp = await call_next(request)
            if path == "/settings":
                resp = await _loc_json(resp, lambda d: _loc_settings(d, nv))
            return resp
        if method == "POST" and GHI_GIA.match(path):
            return JSONResponse({"ok": True})
        ly_do = await xet(nv, request, method, path)
        if ly_do:
            # Lượt đọc bị chặn phần lớn là giao diện tự hỏi lúc mở trang: không ghi kẻo nhật ký ngập. Lượt ghi thì ghi.
            if method != "GET":
                ghi_nhat_ky(nv, _ten_viec(method, path), ly_do, kq="chan")
            return JSONResponse({"ok": False, "error": ly_do, "nv_chan": True}, status_code=403)
        request.scope["tisa_nv"] = nv["id"]
        resp = await call_next(request)
        if method != "GET":
            ghi_nhat_ky(nv, _ten_viec(method, path), "", kq="ok" if resp.status_code < 400 else "loi %d" % resp.status_code)
        elif path == "/chatbots":
            ds_bot = set(nv.get("chatbot") or [])
            resp = await _loc_json(resp, lambda d: _loc_ds(d, lambda x: "id" not in x or x.get("id") in ds_bot))
        elif path == "/conversations":
            ds_bot = set(nv.get("chatbot") or [])
            resp = await _loc_json(resp, lambda d: _loc_ds(d, lambda x: "bot_id" not in x or str(x.get("bot_id") or "") in ds_bot))
        elif path in ("/files/list", "/files/search"):
            vung = Vung(nv)
            resp = await _loc_json(resp, vung.loc)
        elif path == "/share/list":
            vung = Vung(nv)
            resp = await _loc_json(resp, lambda d: _loc_ds(d, lambda x: "token" not in x or (
                (x.get("loai") or "file") == "file" and str(x.get("brain") or "brain") == "brain"
                and vung.trong(vung.tuyet_doi_doc(x.get("path") or "")))))
        elif _KHUNG.match(path) and "html" in resp.headers.get("content-type", "") and resp.status_code == 200:
            body = await _doc_than(resp)
            resp = _tra_lai(resp, _chen_khung(body.decode("utf-8", "replace"), nv).encode("utf-8"))
        elif path == "/tisa-web/api/ds":
            # khoá nhận form của từng web: ai có khoá là gửi khách giả vào được, nên nhân viên không thấy
            resp = await _loc_json(resp, lambda d: _loc_ds(d, lambda x: x.pop("khoa", None) or True))
        return resp
