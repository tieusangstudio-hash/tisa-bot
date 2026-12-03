#!/usr/bin/env python3
"""Ghép trang Coach 1:1 của TISA BOT (dashboard/tisa-coach/) từ bộ vẽ sơ đồ của tool.hocvientisa.com.

Giống academy/source/coach-board/build.py của web Học Viện TISA: lấy nguyên khối CSS + script của embed.html (bộ vẽ),
chỉ thay vỏ trang và kho lưu. Khác: mở thêm `MindMapApp.coach` (đọc ô đang chọn, thêm nhánh, lưu ghi chú) cho khung Hỏi AI.

Chạy (cần mã nguồn công cụ, có trong gói mã nguồn web TISA):
    TISA_TOOL_PUBLIC=~/TISABot/web-source-repo/web-phu/tool/public python tools/coach/build_coach.py
Kết quả ghi vào dashboard/tisa-coach/ và được commit sẵn, nên máy cài TISA BOT không cần chạy lại.
"""
import hashlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
TOOL = os.path.expanduser(os.environ.get("TISA_TOOL_PUBLIC") or "~/TISABot/web-source-repo/web-phu/tool/public")
OUT = os.path.join(HERE, "..", "..", "dashboard", "tisa-coach")
rd = lambda p: open(p, encoding="utf-8").read()  # noqa: E731

emb = rd(os.path.join(TOOL, "embed.html")).split("\n")
idx = rd(os.path.join(TOOL, "index.html")).split("\n")


def find(lines, pred, start=0):
    for i in range(start, len(lines)):
        if pred(lines[i]):
            return i
    raise SystemExit("Không tìm thấy mốc trong mã nguồn công cụ (cấu trúc đã đổi?)")


s0 = find(emb, lambda l: l.strip() == "<style>") + 1
s1 = find(emb, lambda l: "Khung xem sơ đồ nhúng" in l, s0)
css = emb[s0:s1]
e1 = find(emb, lambda l: l.strip() == "</style>", s1)
ro = [l for l in emb[s1:e1] if l.startswith("#view-mindmap.mm-embed") or l.startswith("html[data-idle")]
d0 = find(idx, lambda l: l.startswith(".toasts{"))
d1 = find(idx, lambda l: l.startswith(".btn-danger:hover"), d0)
ui_css = idx[d0:d1 + 1]
m0 = find(emb, lambda l: l.strip() == "<script>", find(emb, lambda l: l.strip() == "</script>", find(emb, lambda l: l.strip() == "<script>", e1)))
m1 = find(emb, lambda l: l.strip() == "</script>", m0)
mod = "\n".join(emb[m0 + 1:m1])
XUAT = "window.MindMapApp = { init, onShow, initEmbed, reloadEmbed };"
if mod.count(XUAT) != 1:
    raise SystemExit("Không thấy dòng xuất MindMapApp (bộ vẽ đã đổi?)")
mod = mod.replace(XUAT, "window.MindMapApp = { init, onShow, initEmbed, reloadEmbed, coach: { S: () => S, setSel, pushUndo, reindex, refresh, touch, "
                  "newNodeId, saveNow, syncUI, nextBranchColor, lighterSide } }; /* TISA BOT Coach 1:1: khung Hỏi AI dùng */")
u0 = find(idx, lambda l: l.startswith("window.TisaUI = (() => {"))
u1 = find(idx, lambda l: l == "})();", u0)
tisaui = idx[u0:u1 + 1]
fonts = [l for l in emb if "fonts.googleapis.com/css2" in l][0].strip()

os.makedirs(OUT, exist_ok=True)


def w(name, text):
    open(os.path.join(OUT, name), "w", encoding="utf-8").write(text)
    return hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]


h_css = w("so-do.css", "\n".join(css) + "\n/* ---- chỉ xem ---- */\n" + "\n".join(ro) + "\n/* ---- hộp thoại, thông báo ---- */\n" + "\n".join(ui_css)
          + "\n" + rd(os.path.join(SRC, "shell.css")) + "\n" + rd(os.path.join(SRC, "coach-ai.css")))
h_mm = w("mm.js", mod + "\n")
h_ui = w("tisa-ui.js", "\n".join(tisaui) + "\n")
h = {n: w(n, rd(os.path.join(SRC, n))) for n in ("board-core.js", "board-sync.js", "boot.js", "coach-ai.js")}

html = f"""<!doctype html>
<html lang="vi" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="same-origin">
<meta name="robots" content="noindex,nofollow">
<meta name="color-scheme" content="light">
<title>Coach 1:1 | TISA BOT</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{fonts}
<link rel="stylesheet" href="/tisa-coach/tai-nguyen/so-do.css?v={h_css}">
<!--COACH_CFG-->
</head>
<body>
<div class="bd-app">
  <header class="bd-bar">
    <a class="bd-back" id="bd-back" href="/tisa-coach/" hidden title="Quay lại"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span id="bd-back-t">Quay lại</span></a>
    <span class="bd-logo" aria-hidden="true">S</span>
    <h1 class="bd-title" id="bd-title">Bảng sơ đồ<small>Coach 1:1 · TISA BOT</small></h1>
    <span class="bd-pill" id="bd-peer" hidden role="status"><i></i><span></span></span>
    <span class="bd-pill" id="bd-st" data-s="loading" role="status" aria-live="polite"><i></i><span>Đang tải…</span></span>
    <button type="button" class="bd-ai" id="bd-ai" hidden aria-pressed="false" title="Hỏi AI về ô đang chọn">✨ <span>Hỏi AI</span></button>
    <button type="button" class="bd-out" id="bd-out" hidden title="Đăng xuất">⎋ <span></span></button>
  </header>
  <div class="bd-ro" id="bd-ro" hidden role="status">Chương trình đã kết thúc, bảng chỉ để xem. Anh/chị vẫn mở lại, xem và chụp tài liệu bất cứ lúc nào.</div>
  <main class="bd-main">
    <section id="view-mindmap" aria-label="Bảng sơ đồ tư duy"></section>
    <div class="bd-state" id="bd-state" role="status" aria-live="polite">
      <div class="bd-card"><div class="bd-spin" id="bd-spin" aria-hidden="true"></div><h2 id="bd-st-t">Đang tải bảng…</h2><p id="bd-st-p"></p><button type="button" class="bd-btn" id="bd-st-btn" hidden>Thử lại</button></div>
    </div>
  </main>
</div>
<div class="toasts" id="toasts" aria-live="polite"></div>
<noscript><p style="padding:20px">Cần bật JavaScript để dùng bảng sơ đồ.</p></noscript>
<script src="/tisa-coach/tai-nguyen/tisa-ui.js?v={h_ui}"></script>
<script src="/tisa-coach/tai-nguyen/board-core.js?v={h['board-core.js']}"></script>
<script src="/tisa-coach/tai-nguyen/board-sync.js?v={h['board-sync.js']}"></script>
<script src="/tisa-coach/tai-nguyen/mm.js?v={h_mm}"></script>
<script src="/tisa-coach/tai-nguyen/coach-ai.js?v={h['coach-ai.js']}"></script>
<script src="/tisa-coach/tai-nguyen/boot.js?v={h['boot.js']}"></script>
</body>
</html>
"""
w("index.html", html)

# ---- V3.86: trang lộ trình (coach.html) và trang báo cáo in PDF (bao-cao.html) ----
h2 = {n: w(n, rd(os.path.join(SRC, n))) for n in ("coach-du-lieu.js", "coach-noi-dung.js", "coach-trang.js", "coach-quang-cao.js", "tai-chinh.js", "bao-cao-ve.js", "coach-app.js", "bao-cao-trang.js")}
h_ca = w("coach-app.css", rd(os.path.join(SRC, "coach-app.css")) + "\n" + rd(os.path.join(SRC, "bao-cao.css")) + "\n" + rd(os.path.join(SRC, "coach-noi-dung.css")) + "\n" + rd(os.path.join(SRC, "coach-trang.css")) + "\n" + rd(os.path.join(SRC, "coach-quang-cao.css")))
h_bc = w("bao-cao.css", rd(os.path.join(SRC, "bao-cao.css")))
FONT1 = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap">'
DAU = f"""<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="same-origin">
<meta name="robots" content="noindex,nofollow">
<title>Coach 1:1 | TISA BOT</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{FONT1}
"""
coach = DAU + f"""<link rel="stylesheet" href="/tisa-coach/tai-nguyen/coach-app.css?v={h_ca}">
<!--COACH_CFG-->
</head>
<body>
<div class="ca-app">
  <header class="ca-bar">
    <a class="ca-back" id="ca-back" href="/tisa-coach/" hidden title="Danh sách học viên">‹ <span>Danh sách học viên</span></a>
    <span class="ca-logo" aria-hidden="true">S</span>
    <h1 class="ca-title" id="ca-title">Coach 1:1<small>Lộ trình 12 chặng · TISA BOT</small></h1>
    <div class="ca-tabs" id="ca-tabs" role="group" aria-label="Chế độ xem"><button data-tab="lt" aria-pressed="true">Lộ trình</button><button data-tab="sd" aria-pressed="false">Sơ đồ</button><button data-tab="bc" aria-pressed="false" id="ca-tab-bc" hidden>🧭 Buổi coach</button></div>
    <button class="ca-btn" id="ca-vebd" hidden title="Vẽ lại sơ đồ tổng từ toàn bộ bài làm: mục tiêu, số liệu, khách hàng, kênh, phễu…">🗺 Vẽ bản đồ tổng</button>
    <button class="ca-btn" id="ca-full" hidden title="Sơ đồ chiếm cả màn hình để xem và ghi chú cho tiện">⛶ Toàn màn hình</button>
    <span class="ca-sp"></span>
    <span class="ca-pill peer" id="ca-peer" hidden><i></i><span></span></span>
    <span class="ca-pill" id="ca-st" data-s="luu"><i></i><span>Đang tải…</span></span>
    <button class="ca-btn ca-tl-mo" id="ca-tl-mo">💬 Trợ lý</button>
    <button class="ca-btn" id="ca-out" hidden></button>
  </header>
  <div class="ca-thu" id="ca-thu" hidden></div>
  <div class="ca-so" id="ca-so"></div>
  <div class="ca-main" id="ca-main">
    <nav class="ca-lt" id="ca-lt" aria-label="Lộ trình"></nav>
    <main class="ca-bai" id="ca-bai"><div class="ca-bai-in" id="ca-bai-in"></div></main>
    <button class="tl-tab" id="tl-tab" aria-label="Mở lại Trợ lý Coach"><span class="tl-tab-i">🧭</span><span class="tl-tab-c"><b>Trợ lý Coach</b><small>Hỏi ngay</small></span></button>
    <aside class="ca-tl" id="ca-tl" aria-label="Trợ lý Coach 1:1">
      <div class="tl-keo" id="tl-keo" title="Kéo để chỉnh độ rộng khung trợ lý"></div>
      <div class="tl-dau"><span class="tl-av">🧭</span><div><b>Trợ lý Coach 1:1</b><small>Đã đọc hồ sơ, số liệu và bài làm của anh/chị</small></div><button class="ca-btn nho tl-an" id="tl-an" title="Thu gọn khung trợ lý">»</button><button class="ca-btn nho x" id="tl-x" title="Đóng">×</button></div>
      <div class="tl-pv" id="tl-pv" hidden>🎙 Đang phỏng vấn: trả lời tự nhiên, trợ lý tự điền vào bộ câu hỏi.<button class="ca-btn nho" id="tl-dung">Dừng</button></div>
      <div class="tl-luyen" id="tl-luyen" hidden><span>🎭 Đang luyện chốt sale: trợ lý đóng vai khách, anh/chị tư vấn như thật.</span><button class="ca-btn nho" id="tl-luyen-cham">Chấm điểm</button><button class="ca-btn nho" id="tl-luyen-dung">Dừng</button></div>
      <div class="tl-ds" id="tl-ds" aria-live="polite"></div>
      <div class="tl-chip" id="tl-chip"></div>
      <div class="tl-go" id="tl-go"><textarea id="tl-o" rows="1" placeholder="Nhắn cho trợ lý… (Enter để gửi)"></textarea><div class="tl-go-chan"><div class="tl-model" id="tl-model" hidden></div><span class="tl-noi-tt" id="tl-noi-tt" hidden></span><button class="tl-mic" id="tl-mic" type="button" title="Ghi âm thành chữ" aria-label="Ghi âm thành chữ"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/></svg></button><button class="tl-noi" id="tl-noi" type="button" title="Đàm thoại: nói chuyện trực tiếp với Trợ lý Coach" aria-label="Đàm thoại với Trợ lý Coach"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3"/></svg></button><button class="tl-gui" id="tl-gui" title="Gửi (Enter)" aria-label="Gửi">➤</button></div></div>
      <div class="tl-chi" id="tl-chi" hidden>Đây là hội thoại của học viên với trợ lý. Thầy chỉ xem.</div>
    </aside>
  </div>
  <div class="ca-map" id="ca-map" hidden></div>
  <div class="ca-bc" id="ca-bc" hidden><div class="ca-bai-in" id="ca-bc-in"></div></div>
</div>
<button class="ca-thoat" id="ca-thoat" hidden>✕ Thoát toàn màn hình</button>
<div class="ca-tai" id="ca-tai"><div><div class="ca-quay"></div>Đang mở lộ trình…</div></div>
<div class="ca-toast" id="ca-toast" aria-live="polite"></div>
<script src="/tisa-coach/tai-nguyen/coach-du-lieu.js?v={h2['coach-du-lieu.js']}"></script>
<script src="/tisa-coach/tai-nguyen/tai-chinh.js?v={h2['tai-chinh.js']}"></script>
<script src="/tisa-coach/tai-nguyen/bao-cao-ve.js?v={h2['bao-cao-ve.js']}"></script>
<script src="/tisa-coach/tai-nguyen/coach-noi-dung.js?v={h2['coach-noi-dung.js']}"></script>
<script src="/tisa-coach/tai-nguyen/coach-trang.js?v={h2['coach-trang.js']}"></script>
<script src="/tisa-coach/tai-nguyen/coach-quang-cao.js?v={h2['coach-quang-cao.js']}"></script>
<script src="/tisa-coach/tai-nguyen/coach-app.js?v={h2['coach-app.js']}"></script>
</body>
</html>
"""
w("coach.html", coach)
bao = DAU + f"""<link rel="stylesheet" href="/tisa-coach/tai-nguyen/bao-cao.css?v={h_bc}">
<style>
body{{margin:0;background:#eeebf7;font-family:"Be Vietnam Pro",system-ui,sans-serif}}
.bc-cong{{position:sticky;top:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:center;padding:10px;background:rgba(255,255,255,.92);backdrop-filter:blur(6px);border-bottom:1px solid #e6e1f6}}
.bc-cong button,.bc-cong a{{font:inherit;font-weight:600;border-radius:10px;padding:8px 16px;border:1px solid #d6ccfb;background:#fff;color:#6d4ce8;text-decoration:none;cursor:pointer}}
.bc-cong button{{background:#6d4ce8;color:#fff;border-color:#6d4ce8}}.bc-cong button:disabled{{opacity:.5}}
.bc-cong span{{font-size:12.5px;color:#6b6788}}
#bc-noi{{max-width:900px;margin:20px auto 40px;border-radius:18px;overflow:hidden;box-shadow:0 10px 40px rgba(40,25,110,.12);background:#fff}}
.bc-trong{{padding:40px;text-align:center;color:#6b6788}}
@page{{size:A4;margin:12mm}}
@media print{{body{{background:#fff}}.bc-cong{{display:none}}#bc-noi{{margin:0;max-width:none;box-shadow:none;border-radius:0}}
.bc *{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}}}
</style>
<!--COACH_CFG-->
</head>
<body>
<div class="bc-cong"><button id="bc-in" disabled>⬇ Tải PDF</button><a href="javascript:history.length>1?history.back():window.close()">Quay lại</a><span>Bấm Tải PDF, chọn "Lưu dưới dạng PDF".</span></div>
<div id="bc-noi"><div class="bc-trong">Đang tải báo cáo…</div></div>
<script src="/tisa-coach/tai-nguyen/coach-du-lieu.js?v={h2['coach-du-lieu.js']}"></script>
<script src="/tisa-coach/tai-nguyen/tai-chinh.js?v={h2['tai-chinh.js']}"></script>
<script src="/tisa-coach/tai-nguyen/bao-cao-ve.js?v={h2['bao-cao-ve.js']}"></script>
<script src="/tisa-coach/tai-nguyen/bao-cao-trang.js?v={h2['bao-cao-trang.js']}"></script>
</body>
</html>
"""
w("bao-cao.html", bao)
w("hoc-vien-mau.json", rd(os.path.join(SRC, "hoc-vien-mau.json")))
print("Đã ghép vào", os.path.normpath(OUT))
for n in sorted(os.listdir(OUT)):
    print(" ", n, os.path.getsize(os.path.join(OUT, n)))
sys.exit(0)
