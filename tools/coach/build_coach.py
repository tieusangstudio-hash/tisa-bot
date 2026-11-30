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
print("Đã ghép vào", os.path.normpath(OUT))
for n in sorted(os.listdir(OUT)):
    print(" ", n, os.path.getsize(os.path.join(OUT, n)))
sys.exit(0)
