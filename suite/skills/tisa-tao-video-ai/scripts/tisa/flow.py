#!/usr/bin/env python3
"""Điều khiển Google Flow trong Chrome của chính học viên (đã tự đăng nhập) để tự tạo ảnh, clip và tải về.

Không cần cài thêm gì: chỉ dùng Python có sẵn, nói chuyện với Chrome qua cổng gỡ lỗi (CDP).
Chrome mở bằng scripts/mo_chrome.py (mỗi tài khoản một "luồng"); hoặc truyền --cong <số cổng> của một Chrome có cổng gỡ lỗi.

Agent làm theo vòng: nhìn -> làm MỘT thao tác -> nhìn lại để kiểm. Cách làm từng việc: references/tisa/flow-tu-dong.md

  flow.py kiem                         # đúng trang Flow chưa, đã đăng nhập chưa, có CAPTCHA không, đã tạo mấy lần
  flow.py mo https://labs.google/fx/tools/flow
  flow.py nhin [-o man-hinh.png]       # chữ trang + danh sách nút/ô nhập đánh số [n] (+ ảnh chụp để xem)
  flow.py bam 12                       # bấm [12]
  flow.py bam 31 --tao                 # bấm nút TẠO (tốn tín dụng): bắt buộc có --tao, tính vào ngân sách
  flow.py go 7 "prompt ..."            # xóa chữ cũ trong ô [7] rồi gõ (đọc từ tệp: --tep prompts/C01.txt)
  flow.py phim Enter|Escape|Tab
  flow.py cuon xuong|len
  flow.py cho 15 [--chu "Done"]        # chờ N giây, hoặc tới khi trang có chữ
  flow.py dua-anh assets/C01.png       # đưa ảnh vào ô chọn tệp đang mở trên trang (không mở hộp chọn tệp của máy)
  flow.py moc -o .flow-moc.json        # ghi lại ảnh/clip đang có TRƯỚC khi bấm tạo
  flow.py du-an "Ten video"            # TẠO thư mục dự án chuẩn (mọi tệp tải về tự vào đây), in đường dẫn
  flow.py du-an                        # xem dự án đang dùng · --dung <thư mục> để chọn lại dự án cũ
  flow.py tai --canh C01 [--moc .flow-moc.json] [--cho 600]   # bấm nút Tải của Flow, bắt tệp ngay trong trang
                                       #   -> 04-clip-goc/C01-v1.mp4 (ảnh -> 03-anh-khung/C01-v1.png), tự tăng v2, v3
  flow.py xep                          # xếp tệp lạc trong _tai-ve-flow/ vào đúng thư mục
  flow.py ngan-sach 6                  # sau khi học viên nói "OK làm": cho phép tối đa 6 lần bấm tạo
  flow.py sua-video --nguon clip.mp4 --anh 02-nhan-vat/neo.png --tep prompts/C01-sua.txt --canh C01
                                       # sửa video (đổi người/trang phục, giữ chuyển động): thử gflow video edit (chạy ngầm);
                                       #   gflow báo "Flow UI selector drift" (Flow đổi giao diện) mà CHƯA trừ tín dụng thì tự chuyển
                                       #   sang cửa sổ Chrome Google Flow: tải video nguồn + ảnh nhân vật lên, gõ prompt, bấm tạo, tải về.
                                       #   --chi-chrome: bỏ qua gflow · --chi-chuan-bi: dừng trước khi bấm tạo · --bo-tai-len: tệp đã lên rồi
Thêm --luong flow2 để dùng tài khoản khác (mặc định flow1).

Tải về KHÔNG BAO GIỜ bật hộp "Lưu thành" của máy: script bắt tệp ngay trong trang Flow khi nút Tải được bấm (kể cả do 'bam'),
rồi ghi thẳng vào thư mục dự án; tệp tải lạc (không rõ cảnh) vào <dự án>/_tai-ve-flow/.

Rào an toàn (script tự chặn): không gõ vào ô mật khẩu/mã xác thực; không bấm mua, nâng gói, thanh toán, xóa,
chia sẻ, đăng xuất; gặp trang đăng nhập hay CAPTCHA thì dừng (mã thoát 3) để học viên tự làm; không bấm tạo khi
chưa có ngân sách hoặc vừa bấm tạo chưa đầy 2 phút (tránh tạo trùng, mất tín dụng).
Mã thoát: 0 xong · 2 lỗi dùng lệnh · 3 CẦN NGƯỜI DÙNG · 4 bị rào chặn · 5 Flow báo lỗi / hết thời gian chờ.
"""
import argparse
import base64
import hashlib
import json
import os
import re
import socket
import shutil
import struct
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

LUONG = Path.home() / ".autovideo" / "chrome" / "luong.json"
TRANG_THAI = Path.home() / ".tisa-video" / "flow-trang-thai.json"
FLOW = ("labs.google/fx", "flow.google.com")   # Flow đã chuyển sang flow.google.com, giữ cả tên cũ
CAM_BAM = re.compile(r"\b(buy|purchase|upgrade|subscribe|subscription|payment|checkout|billing|add credits|get more credits|"
                     r"delete|remove project|share|publish|sign out|log out)\b|mua|nâng cấp|thanh toán|đăng ký gói|thêm tín dụng|"
                     r"nạp|xóa|xoá|chia sẻ|đăng xuất|công khai", re.I)
NUT_TAO = re.compile(r"\b(create|generate)\b|^tạo$|^tạo\b|arrow_forward|➜|→", re.I)
CO_DOI = 120   # giây tối thiểu giữa hai lần bấm tạo
DU_AN_HIEN_TAI = Path.home() / ".tisa-video" / "du-an-hien-tai.json"
THU_MUC = {          # cấu trúc chuẩn một dự án video: đánh số theo thứ tự làm, ai mở cũng hiểu
    "01-kich-ban": "Kịch bản, lời thoại, prompts/ (prompt từng cảnh)",
    "02-nhan-vat": "Ảnh tham chiếu nhân vật, sản phẩm, logo",
    "03-anh-khung": "Ảnh khung đầu từng cảnh: C01-v1.png ...",
    "04-clip-goc": "Clip Flow/AI tải về: C01-v1.mp4 (không bao giờ ghi đè, bản mới là v2, v3)",
    "05-am-thanh": "Giọng đọc, nhạc nền, hiệu ứng",
    "06-dung": "Bản dựng nháp, mã dự án Trình dựng video",
    "07-thanh-pham": "Video giao khách + ảnh bìa + caption",
    "_tai-ve-flow": "Tệp tải về chưa rõ cảnh (flow.py xep tự xếp)",
    "_tam": "Tệp tạm, xoá được",
}
DUOI_VIDEO = {".mp4", ".mov", ".webm", ".m4v", ".gif"}
DUOI_ANH = {".png", ".jpg", ".jpeg", ".webp"}
DUOI_AM = {".mp3", ".wav", ".m4a", ".aac", ".ogg"}


def thoat(ma, msg):
    print(msg)
    sys.exit(ma)


# ---------------------------------------------------------------- websocket tối giản (đủ cho CDP)
class WS:
    def __init__(self, url, timeout=60):
        u = urllib.parse.urlparse(url)
        self.s = socket.create_connection((u.hostname, u.port or 80), timeout=timeout)
        key = base64.b64encode(os.urandom(16)).decode()
        req = ("GET %s HTTP/1.1\r\nHost: %s:%s\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
               "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n" % (u.path or "/", u.hostname, u.port, key))
        self.s.sendall(req.encode())
        dau = b""
        while b"\r\n\r\n" not in dau:
            c = self.s.recv(4096)
            if not c:
                raise ConnectionError("Chrome đóng kết nối")
            dau += c
        if b" 101 " not in dau.split(b"\r\n", 1)[0]:
            raise ConnectionError("Chrome từ chối kết nối: %s" % dau.split(b"\r\n", 1)[0].decode(errors="ignore"))
        self.du = dau.split(b"\r\n\r\n", 1)[1]

    def _doc(self, n):
        while len(self.du) < n:
            c = self.s.recv(1 << 20)
            if not c:
                raise ConnectionError("mất kết nối Chrome")
            self.du += c
        r, self.du = self.du[:n], self.du[n:]
        return r

    def gui(self, chu, op=1):
        p = chu.encode() if isinstance(chu, str) else chu
        n = len(p)
        dau = bytes([0x80 | op])
        dau += bytes([0x80 | n]) if n < 126 else (bytes([0x80 | 126]) + struct.pack(">H", n) if n < 65536 else bytes([0x80 | 127]) + struct.pack(">Q", n))
        m = os.urandom(4)
        self.s.sendall(dau + m + bytes(b ^ m[i % 4] for i, b in enumerate(p)))

    def nhan(self):
        tin = b""
        while True:
            b1, b2 = self._doc(2)
            op, n = b1 & 0x0F, b2 & 0x7F
            if n == 126:
                n = struct.unpack(">H", self._doc(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self._doc(8))[0]
            p = self._doc(n)
            if op == 9:
                self.gui(p, 10)
                continue
            if op == 8:
                raise ConnectionError("Chrome đóng kết nối")
            tin += p
            if b1 & 0x80:
                return tin.decode("utf-8", errors="replace")


class Trang:
    def __init__(self, cong):
        self.cong = cong
        try:
            with urllib.request.urlopen("http://127.0.0.1:%d/json/list" % cong, timeout=5) as r:
                ds = [t for t in json.loads(r.read().decode()) if t.get("type") == "page"]
        except Exception:  # noqa: BLE001
            thoat(2, "Không nối được Chrome ở cổng %d. Mở trước: python3 scripts/mo_chrome.py flow1 --url https://labs.google/fx/tools/flow" % cong)
        if not ds:
            thoat(2, "Chrome chưa có tab nào.")
        self.tab = next((t for t in ds if any(f in t.get("url", "") for f in FLOW)), ds[0])
        self.ws = WS(self.tab["webSocketDebuggerUrl"])
        self.id = 0
        self.trinh = None
        try:
            self.js(JS_BAT_TAI, 10)                 # nút Tải của Flow bấm lúc nào cũng bị bắt trong trang, không ra hộp "Lưu thành"
        except Exception:  # noqa: BLE001
            pass
        try:                                        # lưới an toàn: tải kiểu khác (không qua link) thì vào _tai-ve-flow, không hỏi chỗ lưu
            g = thu_muc_du_an()
            dich = (g / "_tai-ve-flow") if g.is_dir() else (Path.home() / ".tisa-video" / "tai-ve-flow")
            dich.mkdir(parents=True, exist_ok=True)
            with urllib.request.urlopen("http://127.0.0.1:%d/json/version" % cong, timeout=5) as r:
                self.trinh = WS(json.loads(r.read().decode())["webSocketDebuggerUrl"])
            self.trinh.gui(json.dumps({"id": 1, "method": "Browser.setDownloadBehavior",
                                       "params": {"behavior": "allow", "downloadPath": str(dich), "eventsEnabled": False}}))
            self.trinh.s.settimeout(5)
            self.trinh.nhan()
        except Exception:  # noqa: BLE001
            self.trinh = None

    def goi(self, method, params=None, timeout=60):
        self.id += 1
        self.ws.s.settimeout(timeout)
        self.ws.gui(json.dumps({"id": self.id, "method": method, "params": params or {}}))
        while True:
            m = json.loads(self.ws.nhan())
            if m.get("id") == self.id:
                if "error" in m:
                    raise RuntimeError("%s: %s" % (method, m["error"].get("message")))
                return m.get("result", {})

    def js(self, bieu_thuc, timeout=60, cho=True):
        r = self.goi("Runtime.evaluate", {"expression": bieu_thuc, "returnByValue": True, "awaitPromise": cho}, timeout)
        if r.get("exceptionDetails"):
            raise RuntimeError("JS: %s" % (r["exceptionDetails"].get("exception", {}).get("description") or r["exceptionDetails"].get("text")))
        return r.get("result", {}).get("value")


# ---------------------------------------------------------------- JS đọc trang
JS_CHAN = r"""(() => {
  const host = location.host, t = (document.body ? document.body.innerText : '').slice(0, 6000);
  // Chỉ tính hộp xác minh HIỆN RA thật. Flow nhúng sẵn huy hiệu reCAPTCHA ẩn (.grecaptcha-badge, anchor size=invisible): không phải CAPTCHA.
  const thay = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return r.width > 40 && r.height > 40 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const cap = [...document.querySelectorAll('iframe')].some(f => /recaptcha|hcaptcha|turnstile|challenges\.cloudflare|captcha/i.test(f.src || '')
                 && !f.closest('.grecaptcha-badge') && !/size=invisible/.test(f.src || '') && thay(f))
            || [...document.querySelectorAll('.g-recaptcha,.h-captcha,.cf-turnstile,#captcha')].some(e => !e.closest('.grecaptcha-badge') && thay(e))
            || /verify it.s you|unusual traffic|not a robot|xác minh đó là bạn|lưu lượng truy cập bất thường|tôi không phải là người máy/i.test(t);
  const dn = host.includes('accounts.google.com') || (/\b(Sign in|Đăng nhập)\b/.test(t) && !/New project|Dự án mới|My projects|Dự án của tôi/.test(t.slice(0, 2000)));
  const pct = (t.match(/\b(\d{1,3})\s?%/g) || []).slice(-3).join(', ');
  const loi = /something went wrong|couldn.t generate|failed to generate|generation failed|đã xảy ra lỗi|không thể tạo|tạo không thành công/i.test(t);
  const het = /out of credits|not enough credits|insufficient credits|không đủ tín dụng|hết tín dụng/i.test(t);
  const gt = /\/about\b/.test(location.pathname) || /Tạo bằng Google Flow|Create with Google Flow/.test(t.slice(0, 1500));
  return {url: location.href, tieu_de: document.title, captcha: cap, dang_nhap: !dn, trang_gioi_thieu: gt, tien_do: pct, loi_tao: loi, het_tin_dung: het,
          goi_y: gt ? 'Đang ở trang GIỚI THIỆU Flow: bấm nút "Tạo bằng Google Flow" để vào ứng dụng. Ra trang đăng nhập Google thì học viên tự đăng nhập trong chính cửa sổ này.' : ''};
})()"""

JS_NHIN = r"""(() => {
  document.querySelectorAll('[data-tisa-id]').forEach(e => e.removeAttribute('data-tisa-id'));
  const sel = 'button, a[href], input:not([type=hidden]), textarea, select, [contenteditable="true"], [role=button], [role=menuitem], [role=tab], [role=option], [role=checkbox], [role=radio], [role=switch], [role=combobox], [role=slider], [aria-haspopup]';
  const thay = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const ten = e => {
    let x = (e.getAttribute('aria-label') || '').trim();
    const chu = (e.innerText || '').replace(/\s+/g, ' ').trim();
    if (chu && !x.includes(chu)) x = (x ? x + ' | ' : '') + chu;
    for (const a of ['placeholder', 'title', 'alt', 'name']) if (!x && e.getAttribute(a)) x = e.getAttribute(a);
    if (!x) { const i = e.querySelector('img[alt], i, span[class*=icon], mat-icon, [class*=symbol]'); if (i) x = (i.getAttribute('alt') || i.innerText || '').trim(); }
    if (e.tagName === 'INPUT' && e.type === 'file') x = 'Ô CHỌN TỆP ' + (e.accept || '');
    return x.slice(0, 110);
  };
  const out = []; let n = 0;
  for (const e of document.querySelectorAll(sel)) {
    if (!(thay(e) || (e.tagName === 'INPUT' && e.type === 'file'))) continue;
    n++; e.setAttribute('data-tisa-id', n);
    const loai = e.isContentEditable ? 'ô soạn' : e.tagName === 'TEXTAREA' ? 'ô nhập' : e.tagName === 'INPUT' ? 'ô ' + (e.type || 'text') :
                 e.tagName === 'A' ? 'liên kết' : e.tagName === 'SELECT' ? 'danh sách chọn' : (e.getAttribute('role') || 'nút');
    const tt = [e.disabled || e.getAttribute('aria-disabled') === 'true' ? 'tắt' : '', e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-checked') === 'true' || e.getAttribute('aria-pressed') === 'true' ? 'đang chọn' : '',
                (e.value && e.tagName !== 'BUTTON') ? 'có chữ: ' + String(e.value).slice(0, 60) : ''].filter(Boolean).join(', ');
    out.push('[' + n + '] ' + loai + ': ' + (ten(e) || '(không tên)') + (tt ? '  (' + tt + ')' : ''));
  }
  const media = {video: document.querySelectorAll('video').length, anh: [...document.querySelectorAll('img')].filter(i => i.naturalWidth >= 400).length};
  return {chu: (document.body ? document.body.innerText : '').replace(/\n{3,}/g, '\n\n').slice(0, 2500), ds: out, media};
})()"""

JS_MEDIA = r"""(() => ({
  video: [...document.querySelectorAll('video')].map(v => v.currentSrc || v.src || (v.querySelector('source') || {}).src || '').filter(Boolean),
  anh: [...document.querySelectorAll('img')].filter(i => i.naturalWidth >= 400 && i.naturalHeight >= 400).map(i => i.currentSrc || i.src).filter(Boolean)
}))()"""

JS_TAI = r"""(async (u) => { const r = await fetch(u, {credentials: 'include'}); if (!r.ok) throw new Error('HTTP ' + r.status);
  const b = await r.blob(); return await new Promise((ok, loi) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = loi; f.readAsDataURL(b); }); })"""


# Flow tải bằng URL.createObjectURL(blob) rồi bấm <a download>. Móc này giữ lại blob thay vì để Chrome tải (Chrome có thể hỏi chỗ lưu).
JS_BAT_TAI = r"""(() => { if (window.__tisaBat) return 'co';
  window.__tisaBat = []; const M = new Map();
  const oc = URL.createObjectURL.bind(URL), orv = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (b) => { const u = oc(b); if (b instanceof Blob) M.set(u, b); return u; };
  URL.revokeObjectURL = (u) => { if (!window.__tisaBat.some(x => x.href === u)) { M.delete(u); orv(u); } };
  const giu = (a) => window.__tisaBat.push({href: a.href, ten: a.getAttribute('download') || '', blob: M.get(a.href) || null, luc: Date.now(), lay: false});
  const ac = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) { giu(this); return; } return ac.call(this); };
  document.addEventListener('click', e => { const a = e.target && e.target.closest && e.target.closest('a[download]');
    if (a) { e.preventDefault(); e.stopPropagation(); giu(a); } }, true);
  return 'moi'; })()"""
JS_BAT_DS = r"""(() => (window.__tisaBat || []).map((x, i) => ({i, ten: x.ten || "", lay: !!x.lay, co: (x.blob && x.blob.size) || 0, kieu: (x.blob && x.blob.type) || ''})))()"""
JS_BAT_LAY = r"""(async (i) => { const x = window.__tisaBat[i]; const b = x.blob || await (await fetch(x.href, {credentials: 'include'})).blob();
  const d = await new Promise((ok, loi) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = loi; f.readAsDataURL(b); });
  x.lay = true; x.blob = null; try { URL.revokeObjectURL(x.href); } catch (e) {} return d; })"""
JS_NUT_TAI = r"""(() => { const ok = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const b = [...document.querySelectorAll('button,[role=button]')].filter(ok).find(b => /tải nội dung|tải xuống|^download$|download/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.innerText || '').trim().split('\n')[0]));
  if (!b) return ''; b.click(); return (b.getAttribute('aria-label') || b.innerText || '').slice(0, 60); })()"""
JS_MENU_TAI = r"""((uu) => { const m = [...document.querySelectorAll('[role=menuitem],[role=menuitemradio],[role=option]')].filter(e => e.offsetParent);
  if (!m.length) return null; const ten = m.map(e => e.innerText.replace(/\s+/g, ' ').trim());
  for (const re of uu) { const k = ten.findIndex(t => new RegExp(re, 'i').test(t)); if (k >= 0) { m[k].click(); return ten[k]; } }
  return {chua_chon: ten}; })"""


# ---------------------------------------------------------------- thư mục dự án
def _slug(s):
    import unicodedata
    s = unicodedata.normalize("NFD", str(s)).replace("đ", "d").replace("Đ", "D")
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:60] or "video"


def _goc_mac_dinh():
    if (Path.cwd() / "04-ket-qua").is_dir():            # đang ở Bộ Não (TISA BOT): kết quả vào 04-ket-qua như mọi việc khác
        return Path.cwd() / "04-ket-qua"
    phim = Path.home() / ("Movies" if sys.platform == "darwin" else "Videos")
    return (phim if phim.is_dir() else Path.home()) / "TISA Video"


def tao_cau_truc(goc, ten=""):
    goc = Path(goc)
    for k in THU_MUC:
        (goc / k).mkdir(parents=True, exist_ok=True)
    (goc / "01-kich-ban" / "prompts").mkdir(exist_ok=True)
    p = goc / "00-phieu.md"
    if not p.exists():
        p.write_text("# %s\n\nTạo lúc: %s\n\n## Thư mục\n%s\n\n## Tiến độ\n- [ ] Kịch bản\n- [ ] Nhân vật, ảnh khung\n- [ ] Clip\n- [ ] Giọng, nhạc\n"
                     "- [ ] Dựng\n- [ ] Thành phẩm\n" % (ten or goc.name, time.strftime("%d/%m/%Y %H:%M"),
                                                          "\n".join("- `%s/` %s" % (k, v) for k, v in THU_MUC.items())), encoding="utf-8")
    return goc


def thu_muc_du_an(tao=False):
    """Thư mục dự án đang dùng. Chưa chọn dự án nào thì dùng dự án 'chua-dat-ten' của hôm nay (tạo khi cần), không bao giờ rải tệp ra ngoài."""
    try:
        g = Path(json.loads(DU_AN_HIEN_TAI.read_text(encoding="utf-8"))["thu_muc"])
        if g.is_dir():
            return tao_cau_truc(g) if tao else g
    except Exception:  # noqa: BLE001
        pass
    g = _goc_mac_dinh() / time.strftime("%Y-%m") / (time.strftime("%Y-%m-%d") + "-chua-dat-ten")
    return tao_cau_truc(g) if tao else g


def _nhat_ky(goc, **kv):
    try:
        with open(Path(goc) / "nhat-ky.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps({"luc": time.strftime("%Y-%m-%d %H:%M:%S"), **kv}, ensure_ascii=False) + "\n")
    except Exception:  # noqa: BLE001
        pass


def _ban_moi(thu, ten, duoi):
    """C01 -> C01-v1.mp4, có rồi thì v2, v3 (không ghi đè bản cũ)."""
    n = 1
    while any((thu / ("%s-v%d%s" % (ten, n, d))).exists() for d in (duoi, ".mp4", ".png", ".jpg")):
        n += 1
    return thu / ("%s-v%d%s" % (ten, n, duoi))


def _duoi_cua(ten, kieu):
    d = Path(ten).suffix.lower()
    if d in DUOI_VIDEO | DUOI_ANH | DUOI_AM:
        return ".jpg" if d == ".jpeg" else d
    return {"video/mp4": ".mp4", "video/webm": ".webm", "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp",
            "image/gif": ".gif", "audio/mpeg": ".mp3", "audio/wav": ".wav"}.get(kieu, ".bin")


def _cho_tep(tr, ten, duoi):
    """Thư mục đích theo loại tệp + tên cảnh."""
    goc = thu_muc_du_an(tao=True)
    thu = goc / ("04-clip-goc" if duoi in DUOI_VIDEO else "03-anh-khung" if duoi in DUOI_ANH else "05-am-thanh" if duoi in DUOI_AM else "_tai-ve-flow")
    return goc, thu


def luu_bat(tr, canh="", ra="", chi_moi=True):
    """Ghi mọi tệp đã bắt trong trang ra đĩa. Trả danh sách đường dẫn."""
    ket = []
    for x in tr.js(JS_BAT_DS, 10) or []:
        if x["lay"] and chi_moi:
            continue
        d = tr.js("(%s)(%d)" % (JS_BAT_LAY, x["i"]), 300)
        du = base64.b64decode(d.split(",", 1)[1])
        duoi = _duoi_cua(x["ten"], x["kieu"] or d[5:d.find(";")])
        goc, thu = _cho_tep(tr, canh, duoi)
        if ra:
            f = Path(ra)
            f = f if f.suffix else f.with_suffix(duoi)
        elif canh:
            f = _ban_moi(thu, _slug(canh).upper(), duoi)
        else:
            thu = goc / "_tai-ve-flow"
            f = thu / ("%s-%s%s" % (time.strftime("%H%M%S"), _slug(Path(x["ten"]).stem)[:40], duoi))
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_bytes(du)
        _nhat_ky(goc, viec="tai", tep=str(f), ten_flow=x["ten"], mb=round(len(du) / 1e6, 2), md5=hashlib.md5(du).hexdigest()[:10],
                 trang=tr.js("location.href", 5))
        ket.append(f)
        print("ĐÃ LƯU %s (%.1f MB)" % (f, len(du) / 1e6))
        canh = ""          # nhiều tệp một lần: tệp thứ hai trở đi không nhận nhầm tên cảnh
        ra = ""
    return ket


# ---------------------------------------------------------------- tiện ích
def cong_cua(a):
    if a.cong:
        return a.cong
    try:
        ds = json.loads(LUONG.read_text(encoding="utf-8"))
        return int(ds[a.luong]["cong"])
    except Exception:  # noqa: BLE001
        thoat(2, "Chưa có luồng '%s'. Mở: python3 scripts/mo_chrome.py %s --url https://labs.google/fx/tools/flow" % (a.luong, a.luong))


def _song(cong):
    try:
        with urllib.request.urlopen("http://127.0.0.1:%d/json/version" % cong, timeout=2):
            return True
    except Exception:  # noqa: BLE001
        return False


def dam_bao_chrome(a):
    """Cửa sổ Chrome của luồng đang tắt thì tự bật lại (cửa sổ thật, đúng hồ sơ đã đăng nhập). Không bao giờ chạy ẩn: Google chặn đăng nhập."""
    if a.cong:
        return
    try:
        x = json.loads(LUONG.read_text(encoding="utf-8"))[a.luong]
    except Exception:  # noqa: BLE001
        return
    cong, ho_so = int(x["cong"]), x.get("ho_so")
    if _song(cong) or not ho_so:
        return
    exe = next((c for c in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                            os.path.expandvars(r"%ProgramFiles%\Google\Chrome\Application\chrome.exe"),
                            os.path.expandvars(r"%LocalAppData%\Google\Chrome\Application\chrome.exe"),
                            "/usr/bin/google-chrome") if os.path.exists(c)), None)
    if not exe:
        thoat(2, "Máy chưa có Google Chrome.")
    import subprocess
    Path(ho_so).mkdir(parents=True, exist_ok=True)
    subprocess.Popen([exe, "--remote-debugging-port=%d" % cong, "--remote-debugging-address=127.0.0.1", "--user-data-dir=%s" % ho_so,
                      "--profile-directory=Default", "--no-first-run", "--no-default-browser-check", "--window-size=1280,900",
                      "https://labs.google/fx/tools/flow"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    for _ in range(40):
        time.sleep(0.5)
        if _song(cong):
            print("Đã bật cửa sổ Chrome của luồng %s (cổng %d)." % (a.luong, cong))
            time.sleep(3)
            return
    thoat(2, "Bật Chrome của luồng %s chưa lên. Thử lại sau vài giây." % a.luong)


def doc_tt():
    try:
        return json.loads(TRANG_THAI.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        return {}


def ghi_tt(d):
    TRANG_THAI.parent.mkdir(parents=True, exist_ok=True)
    TRANG_THAI.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")


def kiem_chan(tr, im_lang=False):
    c = tr.js(JS_CHAN, 15)
    if c["captcha"]:
        thoat(3, "CAN_NGUOI: Flow đang hỏi xác minh / CAPTCHA. Học viên tự làm trong cửa sổ Chrome (mo_chrome.py <luồng> --hien), xong báo lại. Không vượt.")
    if not c["dang_nhap"]:
        thoat(3, "CAN_NGUOI: chưa đăng nhập Google. Học viên tự đăng nhập trong cửa sổ Chrome (mo_chrome.py <luồng> --hien), xong báo lại.")
    if c["het_tin_dung"] and not im_lang:
        print("CẢNH BÁO: trang báo hết hoặc thiếu tín dụng. Không mua thay học viên; báo học viên tự quyết.")
    return c


def phan_tu(tr, n):
    r = tr.js("""(() => { const e = document.querySelector('[data-tisa-id="%d"]'); if (!e) return null;
      e.scrollIntoView({block: 'center', inline: 'center'}); const r = e.getBoundingClientRect();
      return {x: r.left + r.width / 2, y: r.top + r.height / 2, ten: ((e.getAttribute('aria-label') || '') + ' ' + (e.innerText || e.value || e.placeholder || '')).replace(/\\s+/g, ' ').trim().slice(0, 120),
              the: e.tagName, kieu: e.type || '', ac: e.autocomplete || '', name: (e.name || '') + ' ' + (e.id || ''), sua: e.isContentEditable || e.tagName === 'TEXTAREA' || e.tagName === 'INPUT'}; })()""" % int(n))
    if not r:
        thoat(2, "Không thấy [%s]. Trang đã đổi: chạy 'flow.py nhin' rồi dùng số mới." % n)
    return r


def chuot(tr, x, y):
    for loai in ("mouseMoved", "mousePressed", "mouseReleased"):
        tr.goi("Input.dispatchMouseEvent", {"type": loai, "x": x, "y": y, "button": "left", "clickCount": 1})
        time.sleep(0.05)


# ---------------------------------------------------------------- lệnh
def l_kiem(a):
    tr = Trang(cong_cua(a))
    c = tr.js(JS_CHAN, 15)
    tt = doc_tt().get(str(cong_cua(a)), {})
    c.update({"cong": cong_cua(a), "dung_flow": any(f in c["url"] for f in FLOW), "ngan_sach": tt.get("ngan_sach", 0), "da_bam_tao": tt.get("da_tao", 0)})
    print(json.dumps(c, ensure_ascii=False, indent=1))
    if c["captcha"] or not c["dang_nhap"]:
        sys.exit(3)


def l_mo(a):
    tr = Trang(cong_cua(a))
    if not re.match(r"^https://([a-z0-9-]+\.)*(labs\.google|google\.com)/", a.url):
        thoat(4, "Chỉ mở trang của Google Flow / labs.google.")
    tr.goi("Page.navigate", {"url": a.url})
    time.sleep(4)
    print("Đã mở:", tr.js("location.href"))


def l_nhin(a):
    tr = Trang(cong_cua(a))
    if a.o:      # chụp trước: kể cả khi phải dừng chờ học viên (trang đăng nhập, CAPTCHA) vẫn có ảnh để chỉ cho họ
        d = tr.goi("Page.captureScreenshot", {"format": "png"}, 30)["data"]
        Path(a.o).parent.mkdir(parents=True, exist_ok=True)
        Path(a.o).write_bytes(base64.b64decode(d))
        print("ẢNH CHỤP:", a.o)
    c = kiem_chan(tr)
    r = tr.js(JS_NHIN, 30)
    print("TRANG: %s | tiến độ: %s | video trên trang: %d | ảnh lớn: %d%s" % (c["url"], c["tien_do"] or "-", r["media"]["video"], r["media"]["anh"],
                                                                            " | FLOW BÁO LỖI TẠO" if c["loi_tao"] else ""))
    print("--- CHỮ TRÊN TRANG ---\n" + r["chu"])
    print("--- NÚT, Ô NHẬP ---\n" + "\n".join(r["ds"]))


def l_bam(a):
    tr = Trang(cong_cua(a))
    kiem_chan(tr)
    e = phan_tu(tr, a.so)
    if CAM_BAM.search(e["ten"]):
        thoat(4, "BI_CHAN: [%s] '%s' là mua/nâng gói/xóa/chia sẻ/đăng xuất. Học viên tự quyết, agent không bấm." % (a.so, e["ten"]))
    la_tao = bool(NUT_TAO.search(e["ten"])) and not re.search(r"google flow|with flow|dự án|project", e["ten"], re.I)   # "Tạo bằng Google Flow", "Dự án mới": chỉ là vào app
    if la_tao and not a.tao:
        thoat(4, "BI_CHAN: [%s] '%s' giống nút TẠO (tốn tín dụng). Kiểm lại ảnh khung đầu, prompt, khung hình, số kết quả = 1; "
                 "chạy 'flow.py moc' rồi bấm lại với --tao." % (a.so, e["ten"]))
    if a.tao:
        d = doc_tt()
        k = str(cong_cua(a))
        t = d.get(k, {})
        if t.get("da_tao", 0) >= t.get("ngan_sach", 0):
            thoat(4, "BI_CHAN: hết ngân sách bấm tạo (%d/%d). Chỉ tăng bằng 'flow.py ngan-sach N' sau khi học viên duyệt số lần tạo." % (t.get("da_tao", 0), t.get("ngan_sach", 0)))
        if time.time() - t.get("lan_cuoi", 0) < CO_DOI and not a.tao_lai:
            thoat(4, "BI_CHAN: vừa bấm tạo %d giây trước. Flow có thể đang dựng: dùng 'flow.py tai ... --cho' để chờ. "
                     "Chắc chắn lần trước thất bại thì thêm --tao-lai." % (time.time() - t.get("lan_cuoi", 0)))
    chuot(tr, e["x"], e["y"])
    if a.tao:
        t["da_tao"] = t.get("da_tao", 0) + 1
        t["lan_cuoi"] = time.time()
        d[k] = t
        ghi_tt(d)
        print("Đã bấm TẠO [%s] '%s' (lần %d/%d trong ngân sách)." % (a.so, e["ten"], t["da_tao"], t["ngan_sach"]))
    else:
        print("Đã bấm [%s] '%s'." % (a.so, e["ten"]))
    time.sleep(1.2)
    if not a.tao:
        time.sleep(1.5)
        if luu_bat(tr):
            print("(Nút vừa bấm là nút Tải: tệp đã vào thư mục dự án, KHÔNG có hộp Lưu. Lần sau dùng 'flow.py tai --canh Cxx' để tệp có tên cảnh.)")


def l_go(a):
    tr = Trang(cong_cua(a))
    kiem_chan(tr)
    e = phan_tu(tr, a.so)
    if e["kieu"] == "password" or e["ac"] in ("one-time-code", "current-password", "new-password") or re.search(r"pass|otp|code|mật khẩu|mã", e["name"] + e["ten"], re.I) and e["the"] == "INPUT":
        thoat(4, "BI_CHAN: ô [%s] là mật khẩu / mã xác thực. Học viên tự nhập." % a.so)
    chu = Path(a.tep).read_text(encoding="utf-8").strip() if a.tep else a.chu
    if not chu:
        thoat(2, "Thiếu chữ cần gõ.")
    tr.js("""(() => { const e = document.querySelector('[data-tisa-id="%d"]'); e.focus();
      if (e.isContentEditable) { const r = document.createRange(); r.selectNodeContents(e); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      else if (e.select) e.select(); return true; })()""" % int(a.so))
    if not a.noi:
        tr.goi("Input.dispatchKeyEvent", {"type": "keyDown", "key": "Delete", "code": "Delete", "windowsVirtualKeyCode": 46})
        tr.goi("Input.dispatchKeyEvent", {"type": "keyUp", "key": "Delete", "code": "Delete", "windowsVirtualKeyCode": 46})
    tr.goi("Input.insertText", {"text": chu})
    time.sleep(0.6)
    co = tr.js("""(() => { const e = document.querySelector('[data-tisa-id="%d"]'); return (e.value !== undefined && e.tagName !== 'DIV' ? e.value : e.innerText) || ''; })()""" % int(a.so))
    khop = chu[:40].strip() in (co or "")
    print("Đã gõ %d ký tự vào [%s]%s." % (len(chu), a.so, "" if khop else " (CHƯA THẤY chữ trong ô: nhìn lại, có thể sai ô)"))


PHIM = {"Enter": 13, "Escape": 27, "Tab": 9, "Backspace": 8, "ArrowDown": 40, "ArrowUp": 38}


def l_phim(a):
    tr = Trang(cong_cua(a))
    kiem_chan(tr)
    k = a.phim
    for t in ("keyDown", "keyUp"):
        p = {"type": t, "key": k, "code": k, "windowsVirtualKeyCode": PHIM.get(k, 0)}
        if k == "Enter" and t == "keyDown":
            p["text"] = "\r"
        tr.goi("Input.dispatchKeyEvent", p)
    print("Đã bấm phím", k)
    time.sleep(0.8)


def l_cuon(a):
    tr = Trang(cong_cua(a))
    w = tr.js("({w: innerWidth, h: innerHeight})")
    tr.goi("Input.dispatchMouseEvent", {"type": "mouseWheel", "x": w["w"] / 2, "y": w["h"] / 2, "deltaX": 0, "deltaY": 800 if a.huong == "xuong" else -800})
    time.sleep(1)
    print("Đã cuộn", a.huong)


def l_cho(a):
    tr = Trang(cong_cua(a))
    het = time.time() + a.giay
    while time.time() < het:
        c = kiem_chan(tr, True)
        if a.chu and a.chu.lower() in (tr.js("document.body ? document.body.innerText : ''") or "").lower():
            print("Đã thấy chữ '%s'." % a.chu)
            return
        if c["loi_tao"]:
            thoat(5, "Flow báo lỗi tạo. Nhìn trang (flow.py nhin -o) để đọc thông báo.")
        time.sleep(min(5, max(0.5, het - time.time())))
    print("Đã chờ %d giây%s. Tiến độ: %s" % (a.giay, " (chưa thấy chữ '%s')" % a.chu if a.chu else "", tr.js(JS_CHAN, 15)["tien_do"] or "-"))


def l_dua_anh(a):
    tr = Trang(cong_cua(a))
    kiem_chan(tr)
    tep = [str(Path(x).expanduser().resolve()) for x in a.tep]
    for t in tep:
        if not Path(t).is_file():
            thoat(2, "Không có tệp " + t)
    chon = ('document.querySelector(\'[data-tisa-id="%d"]\')' % a.o) if a.o else "(() => { const d = [...document.querySelectorAll('input[type=file]')]; return d.length ? d[d.length - 1] : null; })()"
    r = tr.goi("Runtime.evaluate", {"expression": chon})
    oid = (r.get("result") or {}).get("objectId")
    if not oid:
        thoat(5, "Trang chưa có ô chọn tệp. Bấm ô khung đầu / nút Tải lên (Upload) trước. Nếu nó mở hộp chọn tệp của máy: 'flow.py phim Escape' rồi chạy lại lệnh này.")
    tr.goi("DOM.setFileInputFiles", {"files": tep, "objectId": oid})
    print("Đã đưa %d ảnh vào ô tải lên: %s" % (len(tep), ", ".join(Path(t).name for t in tep)))
    time.sleep(2)


def l_moc(a):
    tr = Trang(cong_cua(a))
    m = tr.js(JS_MEDIA, 20)
    Path(a.o).write_text(json.dumps({"luc": time.time(), **m}, ensure_ascii=False), encoding="utf-8")
    print("Đã ghi mốc: %d video, %d ảnh đang có trên trang -> %s" % (len(m["video"]), len(m["anh"]), a.o))


def tai_mot(tr, u, ra):
    if not (u.startswith("blob:") or re.match(r"^https://([a-z0-9-]+\.)*(google|googleusercontent|googleapis|gstatic|googlevideo|labs\.google)(\.com)?/", u)):
        raise RuntimeError("link lạ, không tải: " + u[:80])
    du = None
    if u.startswith("https://"):
        try:
            with urllib.request.urlopen(u, timeout=300) as r:
                du = r.read()
        except Exception:  # noqa: BLE001
            du = None
    if not du or len(du) < 20000:
        d = tr.js("(%s)(%s)" % (JS_TAI, json.dumps(u)), 300)
        du = base64.b64decode(d.split(",", 1)[1])
    if len(du) < 20000:
        raise RuntimeError("tệp quá nhỏ, có thể chưa dựng xong")
    Path(ra).parent.mkdir(parents=True, exist_ok=True)
    Path(ra).write_bytes(du)
    return len(du)


def _tai_anh_nhieu(tr, a):
    """Nhiều ảnh một lần (vd 4 ảnh mẫu nhân vật): lấy thẳng ảnh gốc trên trang, so với mốc."""
    moc = json.loads(Path(a.moc).read_text(encoding="utf-8")) if a.moc else {"anh": []}
    cu = set(moc.get("anh", []))
    het = time.time() + a.cho
    while True:
        c = kiem_chan(tr, True)
        moi = list(dict.fromkeys(u for u in tr.js(JS_MEDIA, 20)["anh"] if u not in cu))
        if len(moi) >= a.so:
            break
        if c["loi_tao"]:
            thoat(5, "Flow báo lỗi tạo. Nhìn trang (flow.py nhin -o) để đọc thông báo; đổi prompt/ảnh rồi mới tạo lại.")
        if time.time() > het:
            thoat(5, "Chờ %d giây chưa thấy đủ %d ảnh mới (thấy %d)." % (a.cho, a.so, len(moi)))
        print("… đang chờ Flow dựng (tiến độ: %s, mới: %d/%d)" % (c["tien_do"] or "-", len(moi), a.so), flush=True)
        time.sleep(10)
    goc = thu_muc_du_an(tao=True)
    for i, u in enumerate(moi[:a.so], 1):
        if "/asb/" in u:
            u = re.sub(r"=[a-z0-9-]*$", "", u) + "=s0"          # bản gốc, không phải ảnh thu nhỏ
        if a.o:
            ra = Path("%s-%d.png" % (a.o.rsplit(".", 1)[0] if Path(a.o).suffix else a.o, i))
        else:
            ra = _ban_moi(goc / "02-nhan-vat", "%s-mau%d" % (_slug(a.canh or "nhan-vat").upper(), i), ".png")
        n = tai_mot(tr, u, ra)
        _nhat_ky(goc, viec="tai_anh", tep=str(ra), mb=round(n / 1e6, 2))
        print("ĐÃ LƯU %s (%.1f MB)" % (ra, n / 1e6))
    print("XONG. Mở ra XEM từng ảnh trước khi nhận.")


def l_tai(a):
    tr = Trang(cong_cua(a))
    if a.loai == "anh" and a.so > 1:
        return _tai_anh_nhieu(tr, a)
    if not a.canh and not a.o:
        thoat(2, "Cần --canh C01 (tự đặt tên, tự vào thư mục dự án) hoặc -o <đường dẫn>.")
    het = time.time() + a.cho
    if luu_bat(tr, a.canh, a.o):                    # agent đã bấm nút Tải trước đó: tệp đang nằm sẵn trong trang
        return print("XONG. Mở ra XEM trước khi nhận.")
    if "/edit/" not in (tr.js("location.href", 5) or ""):
        if not a.moc:
            thoat(2, "Đang ở lưới dự án. Bấm mở clip cần tải (flow.py nhin rồi bam), hoặc truyền --moc <tệp mốc ghi trước khi tạo> để script tự mở clip mới.")
        cu = set(json.loads(Path(a.moc).read_text(encoding="utf-8")).get("anh", []))
        while True:
            c = kiem_chan(tr, True)
            moi = [u for u in tr.js(JS_MEDIA, 20)["anh"] if u not in cu]
            if moi and not c["tien_do"]:
                break
            if c["loi_tao"]:
                thoat(5, "Flow báo lỗi tạo. Nhìn trang (flow.py nhin -o) để đọc thông báo; đổi prompt/ảnh rồi mới tạo lại.")
            if time.time() > het:
                thoat(5, "Chờ %d giây chưa thấy clip mới xong. Tiến độ: %s. Kiểm thư viện Flow trước khi tạo lại." % (a.cho, c["tien_do"] or "-"))
            print("… đang chờ Flow dựng (tiến độ: %s)" % (c["tien_do"] or "-"), flush=True)
            time.sleep(10)
        tr.js("(u => { const i = [...document.querySelectorAll('img')].find(x => (x.currentSrc || x.src) === u); (i.closest('a,button,[role=button]') || i).click(); })(%s)" % json.dumps(moi[0]))
        time.sleep(3)
    uu = {"goc": [r"gốc|original", r"720p"], "1080p": [r"1080", r"gốc|original"], "anh": [r"gốc|original", r"2K"]}[a.co]
    while True:
        c = kiem_chan(tr, True)
        nut = tr.js(JS_NUT_TAI, 10)
        if nut:
            break
        if c["loi_tao"]:
            thoat(5, "Flow báo lỗi tạo clip này.")
        if time.time() > het:
            thoat(5, "Chờ %d giây chưa thấy nút Tải (clip chưa xong?). Tiến độ: %s." % (a.cho, c["tien_do"] or "-"))
        print("… chờ clip xong để tải (tiến độ: %s)" % (c["tien_do"] or "-"), flush=True)
        time.sleep(10)
    time.sleep(1.2)
    chon = tr.js("(%s)(%s)" % (JS_MENU_TAI, json.dumps(uu)), 10)
    if isinstance(chon, dict):
        thoat(5, "Menu tải có các lựa chọn: %s. Chạy lại với --co phù hợp (goc | 1080p | anh)." % ", ".join(chon["chua_chon"]))
    print("Đã bấm Tải%s, đang nhận tệp…" % (" → " + chon if chon else ""), flush=True)
    while True:
        if any(not x["lay"] for x in tr.js(JS_BAT_DS, 10) or []):
            break
        if time.time() > het:
            thoat(5, "Đã bấm Tải nhưng chưa nhận được tệp (Flow có thể đang tăng độ phân giải). Chạy lại 'flow.py tai --canh %s' sau ít phút." % (a.canh or ""))
        time.sleep(2)
    luu_bat(tr, a.canh, a.o)
    print("XONG. Mở ra XEM trước khi nhận (đúng cảnh, đúng người, không phải bản cũ).")


# ---------------------------------------------------------------- sửa video: gflow trước, Flow đổi giao diện thì làm trên Chrome
UI_TROI = re.compile(r"selector drift|ui-selector-drift", re.I)
JS_O_TEP = r"""(() => [...document.querySelectorAll('input[type=file]')].map((e, i) => ({i, accept: (e.accept || '').toLowerCase(), nhieu: !!e.multiple})))()"""
JS_HOI_QUYEN = r"""(() => { const t = [...document.querySelectorAll('[role=dialog],[role=alertdialog],dialog,[aria-modal=true]')]
    .filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed').map(e => (e.innerText || '').replace(/\s+/g, ' ').trim()).join(' | ');
  return /rights? to (use|upload)|have the right|own the rights|permission to use|upload terms|quyền (sử dụng|dùng)|có quyền|bản quyền/i.test(t) ? t.slice(0, 400) : ''; })()"""
JS_O_PROMPT = r"""(() => { const thay = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 40 && r.height > 16 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const ds = [...document.querySelectorAll('textarea, [contenteditable="true"], input[type=text]')].filter(thay).filter(e => !e.disabled);
  if (!ds.length) return null;
  const goi = e => (e.getAttribute('placeholder') || '') + ' ' + (e.getAttribute('aria-label') || '') + ' ' + (e.getAttribute('data-placeholder') || '');
  const e = ds.find(x => /prompt|what do you want|describe|create|edit|mô tả|bạn muốn|câu lệnh|nhập/i.test(goi(x)))
         || ds.sort((x, y) => { const a = x.getBoundingClientRect(), b = y.getBoundingClientRect(); return b.width * b.height - a.width * a.height; })[0];
  document.querySelectorAll('[data-tisa-prompt]').forEach(x => x.removeAttribute('data-tisa-prompt'));
  e.setAttribute('data-tisa-prompt', '1'); e.scrollIntoView({block: 'center'}); e.focus();
  if (e.isContentEditable) { const r = document.createRange(); r.selectNodeContents(e); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } else if (e.select) e.select();
  return goi(e).trim().slice(0, 80) || e.tagName; })()"""
JS_NUT_GUI = r"""(() => { const p = document.querySelector('[data-tisa-prompt]'); const pr = p ? p.getBoundingClientRect() : {left: 0, top: 0, width: 0, height: 0};
  const thay = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 8 && r.height > 8 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const ten = e => ((e.getAttribute('aria-label') || '') + ' ' + (e.innerText || '')).replace(/\s+/g, ' ').trim();
  const ds = [...document.querySelectorAll('button,[role=button]')].filter(thay)
    .filter(e => !(e.disabled || e.getAttribute('aria-disabled') === 'true'))
    .filter(e => /\b(create|generate|send|submit)\b|^tạo\b|^gửi\b|arrow_forward|arrow_upward/i.test(ten(e)) && !/google flow|with flow|project|dự án/i.test(ten(e)));
  if (!ds.length) return null;
  const cx = pr.left + pr.width / 2, cy = pr.top + pr.height / 2;
  const kc = e => { const r = e.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy); };
  const e = ds.sort((a, b) => kc(a) - kc(b))[0], r = e.getBoundingClientRect();
  return {x: r.left + r.width / 2, y: r.top + r.height / 2, ten: ten(e).slice(0, 80)}; })()"""


def _gflow_bin():
    for c in (os.environ.get("GFLOW"), str(Path.home() / ".tisa-video" / "gflow" / "bin" / "gflow"), str(Path.home() / ".local" / "bin" / "gflow"), shutil.which("gflow")):
        if c and Path(c).is_file():
            return c
    return ""


def _gflow(g, args, cho=1200):
    """Chạy gflow luôn ẩn (không bật cửa sổ). Trả (mã thoát, chữ in ra)."""
    env = dict(os.environ, NO_COLOR="1", GFLOW_CLI_BROWSER_VISIBILITY="headless",
               GFLOW_CLI_LEASE_WAIT_SECONDS=os.environ.get("GFLOW_CLI_LEASE_WAIT_SECONDS", "900"))
    try:
        r = subprocess.run([g] + args, capture_output=True, text=True, timeout=cho, env=env)
        return r.returncode, (r.stdout or "") + "\n" + (r.stderr or "")
    except subprocess.TimeoutExpired:
        return 124, "gflow chạy quá %d giây" % cho


def _json_cuoi(s):
    i = (s or "").find("{")
    try:
        return json.loads(s[i:]) if i >= 0 else {}
    except ValueError:
        for dong in reversed((s or "").splitlines()):
            if dong.strip().startswith("{"):
                try:
                    return json.loads(dong)
                except ValueError:
                    pass
    return {}


def _so_du(g):
    """Tín dụng Flow còn lại (gflow credits user, chạy ẩn, miễn phí). Không đọc được thì None."""
    ma, ra = _gflow(g, ["credits", "user", "--json"], 180)
    c = _json_cuoi(ra).get("credits") if ma == 0 else None
    return int(c) if isinstance(c, (int, float)) else None


def _xin_tao(a, ly_do):
    """Rào ngân sách y như 'bam --tao': chỉ tạo khi học viên đã duyệt số lần (flow.py ngan-sach N)."""
    d = doc_tt()
    k = _khoa_ns(a)
    t = d.get(k, {})
    if t.get("da_tao", 0) >= t.get("ngan_sach", 0):
        thoat(4, "BI_CHAN: hết ngân sách tạo (%d/%d). Sửa video tốn tín dụng: chỉ chạy sau khi học viên duyệt, rồi 'flow.py ngan-sach N'." % (t.get("da_tao", 0), t.get("ngan_sach", 0)))
    if time.time() - t.get("lan_cuoi", 0) < CO_DOI and not getattr(a, "tao_lai", False):
        thoat(4, "BI_CHAN: vừa tạo %d giây trước. Chờ kết quả lần trước; chắc chắn thất bại thì thêm --tao-lai." % (time.time() - t.get("lan_cuoi", 0)))
    t["da_tao"] = t.get("da_tao", 0) + 1
    t["lan_cuoi"] = time.time()
    d[k] = t
    ghi_tt(d)
    print("Tính 1 lần tạo vào ngân sách (%s): %d/%d." % (ly_do, t["da_tao"], t["ngan_sach"]))
    return k


def _tra_tao(k):
    """Lần tạo không trừ tín dụng (gflow dừng trước khi gửi): trả lại suất trong ngân sách."""
    d = doc_tt()
    t = d.get(k, {})
    t["da_tao"] = max(0, t.get("da_tao", 0) - 1)
    t["lan_cuoi"] = 0
    d[k] = t
    ghi_tt(d)


def _dich_sua(a):
    if a.o:
        return Path(a.o).expanduser().resolve()
    goc = thu_muc_du_an(tao=True)
    return _ban_moi(goc / "04-clip-goc", _slug(a.canh or "SUA").upper(), ".mp4")


def l_sua_video(a):
    anh = [Path(x).expanduser().resolve() for x in (a.anh or [])]
    for x in anh:
        if not x.is_file() or x.suffix.lower() not in DUOI_ANH:
            thoat(2, "Ảnh nhân vật không đúng: %s" % x)
    if len(anh) > 5:
        thoat(2, "Tối đa 5 ảnh tham chiếu.")
    prompt = Path(a.tep).read_text(encoding="utf-8").strip() if a.tep else (a.prompt or "").strip()
    if not prompt:
        thoat(2, "Thiếu prompt sửa video (-p \"...\" hoặc --tep prompts/C01-sua.txt).")
    nguon = Path(a.nguon).expanduser()
    uuid = re.fullmatch(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", a.nguon or "")
    if not uuid and not (nguon.is_file() and nguon.suffix.lower() in DUOI_VIDEO):
        thoat(2, "Video nguồn phải là tệp video trên máy hoặc mã clip Flow (UUID): %s" % a.nguon)
    ra = _dich_sua(a)
    g = _gflow_bin()

    # ---- 1. gflow video edit (chạy ngầm)
    if not a.chi_chrome and g:
        k = _xin_tao(a, "gflow video edit")
        truoc = _so_du(g)
        args = ["video", "edit", str(nguon.resolve()) if not uuid else a.nguon, prompt, "--out-file", str(ra), "--json"]
        for x in anh:
            args += ["--ref", str(x)]
        if a.model:
            args += ["--model", a.model]
        if a.ti_le and not uuid:
            args += ["--aspect", a.ti_le]
        print("Thử gflow video edit (chạy ngầm, vài phút)…", flush=True)
        ma, chu = _gflow(g, args, a.cho)
        if ma == 0 and ra.is_file():
            _nhat_ky(thu_muc_du_an(tao=True), viec="sua_video", cach="gflow", tep=str(ra))
            return print("ĐÃ LƯU %s\nXONG bằng gflow. Mở ra XEM trước khi nhận." % ra)
        if "accept-upload-terms" in chu:
            _tra_tao(k)
            thoat(3, "CAN_NGUOI: Flow cần CHỦ tài khoản đồng ý điều khoản tải video lên (một lần, chưa tốn tín dụng). "
                     "Chạy 'tao_ai.py gflow-dong-y' để mở sẵn Terminal; chủ tài khoản tự gõ tên hồ sơ gflow. Xong chạy lại lệnh này.")
        if not (ma == 23 or UI_TROI.search(chu)):
            sau = _so_du(g)
            if truoc is not None and sau is not None and sau >= truoc:
                _tra_tao(k)
            thoat(5, "gflow video edit lỗi (mã %s), không phải do Flow đổi giao diện nên KHÔNG chuyển sang Chrome:\n%s" % (ma, chu.strip()[-800:]))
        sau = _so_du(g)
        if truoc is None or sau is None or sau < truoc:
            thoat(5, "gflow báo Flow đổi giao diện (selector drift) nhưng %s. Không làm lại trên Chrome để khỏi trừ tín dụng hai lần: "
                     "mở thư viện Flow xem clip đã có chưa (flow.py nhin), có rồi thì 'flow.py tai --canh %s'."
                  % ("tín dụng đã giảm %s → %s" % (truoc, sau) if (truoc is not None and sau is not None) else "không đọc được số dư để chắc chưa bị trừ",
                     a.canh or "SUA"))
        _tra_tao(k)
        print("gflow báo Flow đổi giao diện sửa video (selector drift), tín dụng chưa đổi (%s). Chuyển sang cửa sổ Chrome Google Flow." % sau, flush=True)
    elif not a.chi_chrome:
        print("Máy chưa cài gflow: làm thẳng trên cửa sổ Chrome Google Flow.", flush=True)

    # ---- 2. Đường dự phòng: cửa sổ Chrome Google Flow (cửa sổ thật, hồ sơ đã đăng nhập)
    if uuid:
        if not g:
            thoat(2, "Nguồn là mã clip Flow mà máy không có gflow để tải về. Đưa tệp video trên máy (--nguon clip.mp4).")
        tam = thu_muc_du_an(tao=True) / "_tam"
        ma, chu = _gflow(g, ["data", "download", a.nguon, "--out", str(tam), "--json"], 600)
        p = _json_cuoi(chu).get("path") or _json_cuoi(chu).get("file") or ""
        if ma != 0 or not p or not Path(p).is_file():
            thoat(5, "Không tải được clip nguồn %s về máy để đưa lên Chrome:\n%s" % (a.nguon, chu.strip()[-400:]))
        nguon = Path(p)
    dam_bao_chrome(a)
    tr = Trang(cong_cua(a))
    c = kiem_chan(tr)
    if not any(f in c["url"] for f in FLOW) or "/project/" not in c["url"]:
        thoat(5, "Cửa sổ Chrome Google Flow chưa mở một dự án (đang ở %s). Mở dự án (flow.py nhin rồi bam 'Dự án mới' hoặc dự án có sẵn), rồi chạy lại "
                 "với --chi-chrome." % c["url"])
    if not a.bo_tai_len:
        o = tr.js(JS_O_TEP, 10) or []
        o_video = next((x for x in o if "video" in x["accept"] or not x["accept"] or "*" in x["accept"]), None)
        if not o_video:
            thoat(5, "Trang chưa có ô tải video lên. Bấm nút thêm/tải lên (+) cạnh ô prompt (flow.py nhin rồi bam), gặp hộp chọn tệp của máy thì "
                     "'flow.py phim Escape', rồi chạy lại với --chi-chrome.")
        def dua(o_tep, tep):
            oid = (tr.goi("Runtime.evaluate", {"expression": "document.querySelectorAll('input[type=file]')[%d]" % o_tep["i"]}).get("result") or {}).get("objectId")
            tr.goi("DOM.setFileInputFiles", {"files": [str(x) for x in tep], "objectId": oid})
        dua(o_video, [nguon.resolve()])
        print("Đã đưa video nguồn lên: %s" % nguon.name, flush=True)
        time.sleep(3)
        for x in anh:
            o = tr.js(JS_O_TEP, 10) or []
            o_anh = next((y for y in reversed(o) if "image" in y["accept"] or not y["accept"] or "*" in y["accept"]), None)
            if not o_anh:
                thoat(5, "Không thấy ô tải ảnh nhân vật lên. Bấm nút thêm ảnh (+) rồi chạy lại với --chi-chrome --bo-tai-len, đưa ảnh bằng 'flow.py dua-anh'.")
            dua(o_anh, [x])
            print("Đã đưa ảnh nhân vật lên: %s" % x.name, flush=True)
            time.sleep(2)
        het = time.time() + 240
        while True:
            hoi = tr.js(JS_HOI_QUYEN, 10)
            if hoi:
                thoat(3, "CAN_NGUOI: Flow hỏi chủ tài khoản có quyền dùng video này không: \"%s\". Chủ tài khoản TỰ đọc và bấm trong cửa sổ "
                         "Chrome Google Flow (agent không bấm thay). Xong chạy lại lệnh này với --chi-chrome --bo-tai-len." % hoi[:200])
            c = kiem_chan(tr, True)
            dang = re.search(r"uploading|đang tải lên|processing video|đang xử lý", tr.js("document.body ? document.body.innerText : ''", 10) or "", re.I)
            if not dang and not c["tien_do"]:
                break
            if time.time() > het:
                thoat(5, "Tải lên chưa xong sau 4 phút (tiến độ %s). Nhìn trang (flow.py nhin -o) rồi chạy lại với --bo-tai-len." % (c["tien_do"] or "-"))
            time.sleep(4)
    ten_o = tr.js(JS_O_PROMPT, 10)
    if not ten_o:
        thoat(5, "Không thấy ô gõ prompt trên trang. Nhìn trang (flow.py nhin -o) rồi gõ bằng 'flow.py go N --tep ...'.")
    tr.goi("Input.dispatchKeyEvent", {"type": "keyDown", "key": "Delete", "code": "Delete", "windowsVirtualKeyCode": 46})
    tr.goi("Input.dispatchKeyEvent", {"type": "keyUp", "key": "Delete", "code": "Delete", "windowsVirtualKeyCode": 46})
    tr.goi("Input.insertText", {"text": prompt})
    time.sleep(0.8)
    co = tr.js("(() => { const e = document.querySelector('[data-tisa-prompt]'); return e ? ((e.value !== undefined && e.tagName !== 'DIV') ? e.value : e.innerText) : ''; })()", 10) or ""
    if prompt[:40].strip() not in co:
        thoat(5, "Gõ prompt vào ô '%s' nhưng chưa thấy chữ. Nhìn trang (flow.py nhin -o) rồi gõ bằng 'flow.py go N --tep ...'." % ten_o)
    print("Đã gõ prompt sửa video (%d ký tự) vào ô '%s'." % (len(prompt), ten_o), flush=True)
    anh_chup = thu_muc_du_an(tao=True) / "_tam" / ("sua-video-%s.png" % time.strftime("%H%M%S"))
    anh_chup.parent.mkdir(parents=True, exist_ok=True)
    anh_chup.write_bytes(base64.b64decode(tr.goi("Page.captureScreenshot", {"format": "png"}, 30)["data"]))
    print("ẢNH CHỤP trước khi tạo: %s (mở ra xem đúng video nguồn, đúng ảnh nhân vật, đúng khung)." % anh_chup)
    if a.chi_chuan_bi:
        return print("DỪNG trước khi bấm tạo (--chi-chuan-bi). Xem ảnh chụp; đúng thì 'flow.py nhin' rồi 'flow.py bam N --tao'.")
    nut = tr.js(JS_NUT_GUI, 10)
    if not nut:
        thoat(5, "Không thấy nút tạo/gửi cạnh ô prompt. Xem ảnh chụp, rồi 'flow.py nhin' và 'flow.py bam N --tao'.")
    if CAM_BAM.search(nut["ten"]):
        thoat(4, "BI_CHAN: nút '%s' giống mua/nâng gói. Agent không bấm." % nut["ten"])
    _xin_tao(a, "sửa video trên Chrome")
    moc = thu_muc_du_an(tao=True) / "_tam" / ".moc-sua-video.json"
    moc.write_text(json.dumps({"luc": time.time(), **tr.js(JS_MEDIA, 20)}, ensure_ascii=False), encoding="utf-8")
    chuot(tr, nut["x"], nut["y"])
    print("Đã bấm '%s'. Chờ Flow dựng rồi tự tải về…" % nut["ten"], flush=True)
    _nhat_ky(thu_muc_du_an(tao=True), viec="sua_video", cach="chrome", nguon=str(nguon), anh=[str(x) for x in anh])
    time.sleep(5)
    l_tai(argparse.Namespace(luong=a.luong, cong=a.cong, canh=(a.canh or "SUA") if not a.o else "", o=a.o or "", loai="video",
                             moc=str(moc), so=1, co="goc", cho=a.cho))


def l_du_an(a):
    if a.dung:
        g = tao_cau_truc(Path(a.dung).expanduser().resolve())
    elif a.ten:
        goc = Path(a.goc).expanduser().resolve() if a.goc else _goc_mac_dinh()
        g = goc / time.strftime("%Y-%m") / (time.strftime("%Y-%m-%d") + "-" + _slug(a.ten))
        print(("Dùng lại dự án đã có: " if g.exists() else "Tạo dự án mới: ") + str(g))
        tao_cau_truc(g, a.ten)
    else:
        g = thu_muc_du_an()
        print("DU_AN: %s%s" % (g, "" if g.is_dir() else " (chưa có: tạo bằng flow.py du-an \"Tên video\")"))
        return
    DU_AN_HIEN_TAI.parent.mkdir(parents=True, exist_ok=True)
    DU_AN_HIEN_TAI.write_text(json.dumps({"thu_muc": str(g), "ten": a.ten or g.name, "luc": time.time()}, ensure_ascii=False), encoding="utf-8")
    _nhat_ky(g, viec="chon_du_an")
    print("DU_AN: %s" % g)
    for k, v in THU_MUC.items():
        print("  %-15s %s" % (k + "/", v))


def l_xep(a):
    g = thu_muc_du_an()
    lac = g / "_tai-ve-flow"
    if not lac.is_dir():
        thoat(2, "Chưa có dự án nào: flow.py du-an \"Tên video\".")
    n = 0
    for f in sorted(lac.iterdir()):
        if not f.is_file() or f.name.startswith(".") or f.suffix in (".crdownload", ".download", ".part"):
            continue
        d = f.suffix.lower()
        thu = g / ("04-clip-goc" if d in DUOI_VIDEO else "03-anh-khung" if d in DUOI_ANH else "05-am-thanh" if d in DUOI_AM else "")
        if thu == g:
            continue
        dich = thu / f.name
        k = 2
        while dich.exists():
            dich = thu / ("%s-%d%s" % (f.stem, k, f.suffix))
            k += 1
        f.rename(dich)
        _nhat_ky(g, viec="xep", tu=f.name, toi=str(dich.relative_to(g)))
        print("%s -> %s" % (f.name, dich.relative_to(g)))
        n += 1
    print("Đã xếp %d tệp. Đổi tên theo cảnh (C01-v1.mp4…) nếu biết tệp nào của cảnh nào." % n)


def _khoa_ns(a):
    """Khoá ngân sách: cổng Chrome của luồng; máy chỉ có gflow (chưa mở Chrome Flow lần nào) thì dùng chung khoá 'gflow'."""
    if a.cong:
        return str(a.cong)
    try:
        return str(int(json.loads(LUONG.read_text(encoding="utf-8"))[a.luong]["cong"]))
    except Exception:  # noqa: BLE001
        return "gflow"


def l_ngan_sach(a):
    d = doc_tt()
    k = _khoa_ns(a)
    t = d.get(k, {})
    t["ngan_sach"] = a.so_lan
    if a.dat_lai:
        t["da_tao"] = 0
    d[k] = t
    ghi_tt(d)
    print("Ngân sách bấm tạo của luồng (cổng %s): %d lần, đã dùng %d." % (k, t["ngan_sach"], t.get("da_tao", 0)))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--luong", default="flow1", help="tên luồng Chrome mở bằng mo_chrome.py")
    ap.add_argument("--cong", type=int, help="cổng gỡ lỗi Chrome (thay cho --luong)")
    sp = ap.add_subparsers(dest="lenh", required=True)
    sp.add_parser("kiem").set_defaults(f=l_kiem)
    p = sp.add_parser("mo"); p.add_argument("url"); p.set_defaults(f=l_mo)
    p = sp.add_parser("nhin"); p.add_argument("-o"); p.set_defaults(f=l_nhin)
    p = sp.add_parser("bam"); p.add_argument("so", type=int); p.add_argument("--tao", action="store_true"); p.add_argument("--tao-lai", action="store_true"); p.set_defaults(f=l_bam)
    p = sp.add_parser("go"); p.add_argument("so", type=int); p.add_argument("chu", nargs="?", default=""); p.add_argument("--tep"); p.add_argument("--noi", action="store_true"); p.set_defaults(f=l_go)
    p = sp.add_parser("phim"); p.add_argument("phim", choices=list(PHIM)); p.set_defaults(f=l_phim)
    p = sp.add_parser("cuon"); p.add_argument("huong", choices=["xuong", "len"]); p.set_defaults(f=l_cuon)
    p = sp.add_parser("cho"); p.add_argument("giay", type=int); p.add_argument("--chu"); p.set_defaults(f=l_cho)
    p = sp.add_parser("dua-anh"); p.add_argument("tep", nargs="+"); p.add_argument("--o", type=int, help="số [n] của ô chọn tệp (mặc định ô cuối)"); p.set_defaults(f=l_dua_anh)
    p = sp.add_parser("moc"); p.add_argument("-o", default=".flow-moc.json"); p.set_defaults(f=l_moc)
    p = sp.add_parser("tai"); p.add_argument("--canh", default="", help="mã cảnh, vd C01: tự đặt tên C01-v1.mp4 trong thư mục dự án")
    p.add_argument("--loai", choices=["video", "anh"], default="video"); p.add_argument("--moc"); p.add_argument("--so", type=int, default=1)
    p.add_argument("--co", choices=["goc", "1080p", "anh"], default="goc", help="bản tải: goc (mặc định, không tốn thêm) | 1080p | anh (ảnh 2K)")
    p.add_argument("--cho", type=int, default=600); p.add_argument("-o", default=""); p.set_defaults(f=l_tai)
    p = sp.add_parser("du-an"); p.add_argument("ten", nargs="?", default=""); p.add_argument("--goc", help="thư mục gốc chứa các dự án")
    p.add_argument("--dung", help="chọn lại một thư mục dự án đã có"); p.set_defaults(f=l_du_an)
    sp.add_parser("xep").set_defaults(f=l_xep)
    p = sp.add_parser("ngan-sach"); p.add_argument("so_lan", type=int); p.add_argument("--dat-lai", action="store_true", help="đếm lại từ 0"); p.set_defaults(f=l_ngan_sach)
    p = sp.add_parser("sua-video", help="sửa video: gflow trước, Flow đổi giao diện thì làm trên cửa sổ Chrome Google Flow")
    p.add_argument("--nguon", required=True, help="video nguồn trên máy, hoặc mã clip Flow (UUID)")
    p.add_argument("--anh", nargs="*", default=[], help="ảnh nhân vật / tham chiếu (tối đa 5)")
    p.add_argument("-p", "--prompt", default=""); p.add_argument("--tep", help="prompt trong tệp .txt")
    p.add_argument("--canh", default="", help="mã cảnh, vd C01 -> 04-clip-goc/C01-vN.mp4"); p.add_argument("-o", default="")
    p.add_argument("--ti-le", choices=["9:16", "16:9"]); p.add_argument("--model", choices=["omni-1.2", "omni-1.2-flash", "omni-flash"])
    p.add_argument("--chi-chrome", action="store_true", help="bỏ qua gflow, làm thẳng trên Chrome")
    p.add_argument("--chi-chuan-bi", action="store_true", help="tải lên + gõ prompt rồi dừng, chưa bấm tạo")
    p.add_argument("--bo-tai-len", action="store_true", help="video/ảnh đã nằm trên trang rồi, không tải lên lại")
    p.add_argument("--tao-lai", action="store_true"); p.add_argument("--cho", type=int, default=1200); p.set_defaults(f=l_sua_video)
    a = ap.parse_args()
    try:
        if a.lenh not in ("ngan-sach", "du-an", "xep", "sua-video"):     # sua-video tự bật Chrome khi phải dùng đường dự phòng
            dam_bao_chrome(a)
        a.f(a)
    except (ConnectionError, socket.timeout, OSError) as e:
        thoat(2, "Mất kết nối Chrome: %s. Kiểm cửa sổ Chrome của luồng còn mở không (mo_chrome.py --liet-ke)." % e)
    except RuntimeError as e:
        thoat(5, "LỖI: %s" % e)


if __name__ == "__main__":
    main()
