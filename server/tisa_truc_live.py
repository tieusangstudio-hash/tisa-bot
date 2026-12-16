"""(V4.73) Trực live mạng xã hội cho 3 cộng sự chăm kênh (Chăm Sóc YouTube, Chăm Sóc TikTok, Trực Live Facebook).

Phần lõi chỉ ĐỌC và GHI SỔ, không bấm gì:
- doc_live(): đọc bình luận MỚI trên trang live đang mở (TikTok live, video live Facebook, chat live YouTube kể cả khung popout),
  chờ tối đa vài chục giây cho có bình luận mới (đỡ tốn lượt gọi), đánh dấu bình luận đã đọc ngay trên trang để không đọc trùng,
  phân loại (chốt đơn, hỏi, chê, chào, rác), nhận ra câu của chính mình, ghi sổ ca live.
- tong_ket(): tóm tắt ca (chốt đơn kèm số điện thoại, câu hỏi chưa trả lời), ghi ra tệp markdown.
- tim_o_binh_luan(): tìm ô gõ bình luận live, đặt nó thành phần tử [1] để tisa_browser gõ và gửi qua đúng đường có duyệt, giãn cách, trần gửi.

Không dùng thư viện đọc live không chính thức (TikTokLive, TikTok-Live-Connector là AGPL và đi cổng ngầm): chỉ đọc chữ đang hiện trên trang
anh đã đăng nhập, như một nhân sự ngồi xem live.
"""
from __future__ import annotations

import asyncio
import hashlib
import json
import re
import threading
import time
import unicodedata
import urllib.parse
from pathlib import Path

_khoa = threading.RLock()
_DA_GUI: dict = {}          # nền tảng -> [(lúc, chữ đã gọn)] câu em vừa gửi, để nhận ra bình luận của chính mình
_GIU_DA_GUI = 1800

GIOI_HAN_CHU = {"tiktok": 150, "youtube": 200, "facebook": 1000}

# ---------------------------------------------------------------- đọc trên trang
JS_DOC = r"""((dau) => {
  const hn = location.hostname;
  const nen = /(^|\.)tiktok\.com$/.test(hn) ? 'tiktok' : /(^|\.)facebook\.com$/.test(hn) ? 'facebook' : /(^|\.)youtube\.com$/.test(hn) ? 'youtube' : '';
  const gon = s => String(s || '').replace(/\s+/g, ' ').trim();
  const docs = [document];
  if (nen === 'youtube') { const f = document.querySelector('iframe#chatframe'); try { if (f && f.contentDocument) docs.push(f.contentDocument); } catch (x) {} }
  const tat_ca = sel => { const r = []; for (const d of docs) for (const e of d.querySelectorAll(sel)) r.push(e); return r; };
  let items = [], parse = null;
  if (nen === 'tiktok') {
    items = tat_ca('[data-e2e="chat-message"]');
    parse = e => { const n = e.querySelector('[data-e2e="message-owner-name"]'); const ten = gon(n ? (n.getAttribute('title') || n.innerText) : '');
      let t = gon(e.innerText); if (ten && t.startsWith(ten)) t = gon(t.slice(ten.length)); t = t.replace(/^[:：]\s*/, '');
      return {ten, noi_dung: t, ma: e.getAttribute('data-id') || ''}; };
  } else if (nen === 'youtube') {
    items = tat_ca('yt-live-chat-text-message-renderer, yt-live-chat-paid-message-renderer');
    parse = e => ({ten: gon((e.querySelector('#author-name') || {}).innerText), noi_dung: gon((e.querySelector('#message') || {}).innerText), ma: e.id || '',
      loai: /paid/i.test(e.tagName) ? 'super_chat' : ''});
  } else if (nen === 'facebook') {
    items = tat_ca('div[role=article]').filter(e => /bình luận|phản hồi|comment|reply/i.test(e.getAttribute('aria-label') || ''));
    parse = e => {
      let ten = '';
      for (const a of e.querySelectorAll('a')) { if (a.closest('div[role=article]') !== e) continue; const t = gon(a.innerText);
        if (t && t.length < 80 && !/^\d+\s*(giây|phút|giờ|ngày|tuần|năm|s|m|h|d|w|y)\b/i.test(t)) { ten = t; break; } }
      if (!ten) { const m = (e.getAttribute('aria-label') || '').match(/(?:của|by)\s+(.+?)(?:\s+\d+\s+\S+\s+(?:trước|ago))?$/i); if (m) ten = gon(m[1]); }
      const phan = [];
      for (const d of e.querySelectorAll('div[dir=auto], span[dir=auto]')) {
        if (d.closest('div[role=article]') !== e || d.closest('a') || d.querySelector('div[dir=auto], span[dir=auto]')) continue;
        const t = gon(d.innerText); if (t && t !== ten && !phan.includes(t)) phan.push(t); }
      let ma = ''; const l = [...e.querySelectorAll('a[href*="comment_id="]')].find(a => a.closest('div[role=article]') === e);
      if (l) { const m = l.href.match(/[?&]reply_comment_id=([^&#]+)/) || l.href.match(/[?&]comment_id=([^&#]+)/); if (m) ma = m[1]; }
      return {ten, noi_dung: phan.join(' '), ma}; };
  }
  const st = window.__tisaLive || (window.__tisaLive = {n: 0, moi_cai: true});
  const dau_tien = st.moi_cai; st.moi_cai = false;
  const out = [];
  for (const e of items) {
    if (e.hasAttribute('data-tisa-live')) continue;
    st.n += 1; e.setAttribute('data-tisa-live', String(st.n));
    let r = null; try { r = parse(e); } catch (x) { r = null; }
    if (r && r.noi_dung) out.push(r);
  }
  const chu = gon(((document.body && document.body.innerText) || '').slice(0, 6000));
  const het = /LIVE has ended|LIVE ended|phiên LIVE đã kết thúc|LIVE đã kết thúc|buổi phát trực tiếp đã kết thúc|this live video has ended|video trực tiếp đã kết thúc|live stream ended|chat is disabled|tính năng trò chuyện đã bị tắt|live chat replay|phát lại cuộc trò chuyện trực tiếp/i.test(chu);
  return {nen, url: location.href, title: document.title, dau_tien, moi: dau_tien ? out.slice(-dau) : out, bo_qua_cu: dau_tien ? Math.max(0, out.length - dau) : 0,
    tong_tren_trang: items.length, het, khung_yt: nen === 'youtube' && docs.length > 1};
})"""

# Tìm ô gõ bình luận live; đặt nó làm phần tử [1] (window.__tisa.marks) để lệnh gõ của tisa_browser dùng.
JS_O_BINH_LUAN = r"""(() => {
  const hn = location.hostname;
  const nen = /(^|\.)tiktok\.com$/.test(hn) ? 'tiktok' : /(^|\.)facebook\.com$/.test(hn) ? 'facebook' : /(^|\.)youtube\.com$/.test(hn) ? 'youtube' : '';
  const hien = e => { const r = e.getBoundingClientRect(); if (r.width < 20 || r.height < 8) return false; const s = getComputedStyle(e);
    return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const nhan = e => [e.getAttribute('aria-label'), e.getAttribute('placeholder'), e.getAttribute('aria-placeholder'), e.getAttribute('data-placeholder'),
    e.parentElement && e.parentElement.getAttribute('data-placeholder'), e.closest('[data-e2e]') && e.closest('[data-e2e]').getAttribute('data-e2e')].filter(Boolean).join(' ');
  let ung = [];
  if (nen === 'youtube') {
    if (document.querySelector('iframe#chatframe') && !document.querySelector('yt-live-chat-text-input-field-renderer')) return {nen, loi: 'khung_yt'};
    ung = [...document.querySelectorAll('yt-live-chat-text-input-field-renderer #input[contenteditable], yt-live-chat-text-input-field-renderer [contenteditable]')];
  } else if (nen === 'tiktok') {
    ung = [...document.querySelectorAll('[data-e2e="comment-input"] [contenteditable], [data-e2e="comment-input"] textarea, [data-e2e="live-comment-input"] [contenteditable]')];
  } else if (nen === 'facebook') {
    ung = [...document.querySelectorAll('div[role=textbox][contenteditable=true]')];
  }
  if (!ung.filter(hien).length) {
    const goi = /bình luận|comment|nói gì|say something|chat|trò chuyện|viết|tin nhắn|message|reply|trả lời/i;
    ung = [...document.querySelectorAll('[contenteditable=true],[contenteditable=""],[contenteditable="plaintext-only"],textarea,input[type=text]')].filter(e => goi.test(nhan(e)));
  }
  ung = ung.filter(hien);
  if (nen === 'facebook') { const live = ung.filter(e => /bình luận|comment/i.test(nhan(e))); if (live.length) ung = live; }
  const o = ung.pop();
  if (!o) return {nen, loi: 'khong_thay'};
  window.__tisa = {marks: [o]};
  return {nen, ten: nhan(o).slice(0, 80)};
})()"""


def nen_tu_url(url: str) -> str:
    h = urllib.parse.urlparse(str(url or "")).hostname or ""
    for k in ("tiktok", "facebook", "youtube"):
        if re.search(r"(^|\.)%s\.com$" % k, h):
            return k
    return ""


# ---------------------------------------------------------------- phân loại
def bo_dau(s: str) -> str:
    s = unicodedata.normalize("NFD", str(s or "")).replace("đ", "d").replace("Đ", "D")
    return "".join(c for c in s if unicodedata.category(c) != "Mn").lower()


def _gon(s: str) -> str:
    return re.sub(r"[^0-9a-z]+", "", bo_dau(s))


_SDT = re.compile(r"(?<![\d])(?:\+?84|0)(?:[\s.\-]?\d){9}(?![\d])")
_CHOT_MAC_DINH = [r"\bchot\b", r"\bchoot\b", r"\blay\s*(\d|1|mot|hai|2|ba|3|cai|bo|em|size|sz|mau|ma)\b", r"\bmua\b", r"\bdat\s*(hang|don|mua|1|2|3)\b",
                  r"^\s*c\s*\d", r"\bgiu\s*(cho|hang|don)\b"]
_HOI_GIA = re.compile(r"\bgia\b|bao nhieu|bao nhiu|\bbn\b|\bbnh\b|\bnhiu\b|\bnhieu tien\b|\bprice\b|how much|\bgia sao\b|\bmay k\b|\bmay tram\b|\bmay cu\b")
_HOI_SHIP = re.compile(r"\bship\b|\bgiao\b|\bcod\b|van chuyen|\bphi ship\b|\bfreeship\b|\bnhan hang\b|\bbao lau\b")
_XIN_IB = re.compile(r"(^|\s)(ib|inbox|in box|ibox|nhan tin|check ib|xin link|xin zalo|zalo|cho xin)(\s|$)")
_HOI = re.compile(r"\?|\bko\b.*$|\bkhong\b\s*$|\bk\b\s*$|\bsao\b|\bnao\b|\bdau\b|\bmay\b|\bconsize\b|\bcon\s*(hang|size|mau|khong|ko|k)\b|\bco\s+\w+\s+(ko|khong|k)\b|"
                 r"\bhow\b|\bwhat\b|\bwhere\b|\bwhen\b|\bcan i\b|\bshop oi\b|\bad oi\b|\bchi oi\b|\banh oi\b|\bem oi\b|\bmuon hoi\b|\bcho hoi\b|\btu van\b")
_CHE = re.compile(r"lua dao|\blua\b|\bscam\b|\bfake\b|hang gia|\bdo\s*te\b|\bte qua\b|\bdat qua\b|\bxau qua\b|\bkem chat luong\b|that vong|\bphot\b|\bbom hang\b|\bboc phot\b|tra hang|hoan tien")
_RAC = re.compile(r"https?://|www\.|\.com\b|\.vn\b|t\.me/|bit\.ly|zalo\.me|\bcasino\b|nha cai|ca cuoc|\bbet\b|\bvay tien\b|vay nhanh|kiem tien online|viec nhe luong cao|"
                  r"\bsex\b|\b18\+|\bxxx\b|\bsub cheo\b|\bfollow cheo\b|\btha tim cheo\b|\bfl cheo\b")
_CHAO = re.compile(r"^\s*(hi|hello|helo|alo|chao|xin chao|hey|yo|hii+|chao shop|chao ad|chao moi nguoi)\b|\bdep\b|\bhay\b|\btuyet\b|\blove\b|\bthich\b|\bxinh\b|\bcute\b|"
                   r"\bung ho\b|\b(<3|❤|😍|👍)|\bok\b|\bxin vao\b|\bvao roi\b|\bda vao\b|\bhaha\b|\bhihi\b")

NHAN = {"chot_don": "CHỐT ĐƠN", "xin_ib": "XIN NHẮN RIÊNG", "hoi": "HỎI", "che": "CHÊ, PHÀN NÀN", "chao": "CHÀO, KHEN", "khac": "KHÁC", "rac": "RÁC, LINK LẠ"}
THU_TU = ["chot_don", "xin_ib", "hoi", "che", "chao", "khac", "rac"]


def _sdt_trong(s: str) -> list:
    ra = []
    for m in _SDT.finditer(str(s or "")):
        so = re.sub(r"\D", "", m.group(0))
        if so.startswith("84"):
            so = "0" + so[2:]
        if len(so) == 10 and so[1] in "35789" and so not in ra:
            ra.append(so)
    return ra


def che_sdt(so: str) -> str:
    return so[:3] + "****" + so[-3:] if len(so) >= 7 else so


def _cu_phap(cp) -> list:
    if isinstance(cp, list):
        ds = cp
    else:
        ds = re.split(r"[|,;\n]", str(cp or ""))
    ra = []
    for x in ds:
        x = bo_dau(x).strip()
        if x:
            ra.append(x)
    return ra[:20]


def phan_loai(noi_dung: str, cu_phap: list | None = None, loai_nen: str = "") -> tuple[str, list]:
    """(nhãn, số điện thoại tìm thấy). cu_phap: cú pháp chốt đơn của anh (đã bỏ dấu), ví dụ ["chot", "c "]."""
    s = bo_dau(noi_dung)
    sdt = _sdt_trong(noi_dung)
    if loai_nen == "super_chat":
        return "hoi", sdt
    if _RAC.search(s):
        return "rac", sdt
    for x in (cu_phap or []):
        if (x.endswith(" ") and s.startswith(x)) or (not x.endswith(" ") and re.search(r"(^|[^0-9a-z])" + re.escape(x) + r"([^0-9a-z]|$)", s)):
            return "chot_don", sdt
    if any(re.search(p, s) for p in _CHOT_MAC_DINH):
        return "chot_don", sdt
    if sdt:
        return "chot_don", sdt          # khách để số trong live gần như luôn là muốn mua hoặc cần gọi lại
    if _CHE.search(s):
        return "che", sdt
    if _XIN_IB.search(" " + s + " "):
        return "xin_ib", sdt
    if _HOI_GIA.search(s) or _HOI_SHIP.search(s) or _HOI.search(s):
        return "hoi", sdt
    if _CHAO.search(s) or len(_gon(s)) <= 3:
        return "chao", sdt
    return "khac", sdt


# ---------------------------------------------------------------- câu của chính mình
def nho_da_gui(nen: str, text: str) -> None:
    g = _gon(text)
    if not g:
        return
    now = time.time()
    with _khoa:
        ds = [x for x in _DA_GUI.get(nen, []) if now - x[0] < _GIU_DA_GUI]
        ds.append((now, g))
        _DA_GUI[nen] = ds[-200:]


def la_cua_minh(nen: str, noi_dung: str) -> bool:
    g = _gon(noi_dung)
    if len(g) < 4:
        return False
    now = time.time()
    with _khoa:
        for luc, x in _DA_GUI.get(nen, []):
            if now - luc < _GIU_DA_GUI and (g == x or g.startswith(x[:30]) or x.startswith(g[:30])):
                return True
    return False


# ---------------------------------------------------------------- sổ ca live
def khoa_ca(url: str, nen: str) -> str:
    u = urllib.parse.urlparse(url)
    q = urllib.parse.parse_qs(u.query)
    if nen == "youtube":
        ma = (q.get("v") or [""])[0] or u.path.strip("/").split("/")[-1]
    elif nen == "facebook":
        m = re.search(r"/videos/(?:[^/]+/)?(\d+)", u.path)
        ma = m.group(1) if m else ((q.get("v") or [""])[0] or u.path.strip("/").replace("/", "-"))
    else:
        m = re.search(r"/@([^/]+)", u.path)
        ma = m.group(1) if m else u.path.strip("/").replace("/", "-")
    ma = re.sub(r"[^0-9A-Za-z._-]+", "-", ma)[:60].strip("-") or "live"
    return "%s-%s-%s" % (time.strftime("%Y-%m-%d"), nen or "web", ma)


class SoCa:
    def __init__(self, thu_muc: Path, khoa: str):
        self.tep = Path(thu_muc) / (khoa + ".json")
        self.d = {"khoa": khoa, "bat_dau": time.strftime("%Y-%m-%d %H:%M:%S"), "cu_phap": [], "binh_luan": [], "tra_loi": [], "ma_da_co": []}
        try:
            if self.tep.is_file():
                self.d.update(json.loads(self.tep.read_text(encoding="utf-8")))
        except Exception:  # noqa: BLE001
            pass

    def luu(self) -> None:
        self.tep.parent.mkdir(parents=True, exist_ok=True)
        tam = self.tep.with_suffix(".tmp")
        tam.write_text(json.dumps(self.d, ensure_ascii=False), encoding="utf-8")
        tam.replace(self.tep)

    def them(self, bl: dict) -> dict | None:
        """Ghi một bình luận. Trùng mã (bình luận đã đọc trước khi trang tải lại) thì bỏ, trả None."""
        ma = bl.get("ma") or ("h" + hashlib.sha1(("%s|%s" % (bl.get("ten"), bl.get("noi_dung"))).encode()).hexdigest()[:12])
        if bl.get("ma") or bl.get("_dau_tien"):
            if ma in self.d["ma_da_co"]:
                return None
        self.d["ma_da_co"] = (self.d["ma_da_co"] + [ma])[-3000:]
        so = len(self.d["binh_luan"]) + 1
        x = {"so": so, "luc": time.strftime("%H:%M:%S"), "ten": str(bl.get("ten") or "")[:80], "noi_dung": str(bl.get("noi_dung") or "")[:500],
             "nhan": bl["nhan"], "sdt": bl.get("sdt") or [], "cua_minh": bool(bl.get("cua_minh")), "da_tra_loi": False, "ma": ma}
        self.d["binh_luan"].append(x)
        if len(self.d["binh_luan"]) > 6000:
            self.d["binh_luan"] = self.d["binh_luan"][-6000:]
        return x

    def danh_dau_tra_loi(self, so_ds: list, text: str = "") -> int:
        n = 0
        muc = {int(s) for s in so_ds if str(s).strip().isdigit()}
        for x in self.d["binh_luan"]:
            if x["so"] in muc and not x["da_tra_loi"]:
                x["da_tra_loi"] = True
                n += 1
        if text:
            self.d["tra_loi"].append({"luc": time.strftime("%H:%M:%S"), "text": text[:500], "cho": sorted(muc)})
        return n


def _doc_so_ds(v) -> list:
    if isinstance(v, list):
        return [str(x) for x in v]
    return [x for x in re.split(r"[^\d]+", str(v or "")) if x]


def _dong(x: dict) -> str:
    s = "#%d %s: \"%s\"" % (x["so"], x["ten"] or "(không rõ tên)", x["noi_dung"][:200])
    if x.get("sdt"):
        s += " [SĐT %s, đã ghi sổ]" % ", ".join(che_sdt(t) for t in x["sdt"])
    return s


async def doc_live(p, a: dict, thu_muc: Path) -> str:
    """op=doc_live [cho=15] [dau=10] [cu_phap="chốt|c "] [da_tra_loi="12,15"]: đọc bình luận live mới trên tab đang mở."""
    try:
        cho = max(0, min(22, int(a.get("cho") if a.get("cho") is not None else 15)))
    except (TypeError, ValueError):
        cho = 15
    try:
        dau = max(0, min(30, int(a.get("dau") or 10)))
    except (TypeError, ValueError):
        dau = 10
    t0 = time.time()
    gom: list = []
    d: dict = {}
    luc_co_moi = 0.0
    bo_qua_cu = 0
    dau_tien = False
    while True:
        d = await p.js("(%s)(%d)" % (JS_DOC, dau), timeout=10) or {}
        if not d.get("nen"):
            return ("KHONG_PHAI_LIVE: tab đang mở (%s) không phải trang của TikTok, Facebook hay YouTube. Mở đúng trang live trước: TikTok https://www.tiktok.com/@<id>/live, "
                    "Facebook trang video live, YouTube khung chat riêng https://www.youtube.com/live_chat?is_popout=1&v=<mã video>." % str(d.get("url") or "")[:120])
        if d.get("dau_tien"):
            dau_tien = True
            bo_qua_cu += int(d.get("bo_qua_cu") or 0)
            for x in d.get("moi") or []:
                x["_dau_tien"] = True
        gom += d.get("moi") or []
        if d.get("moi") and not luc_co_moi:
            luc_co_moi = time.time()
        if d.get("het") or dau_tien and not gom and not d.get("tong_tren_trang") and time.time() - t0 > 6:
            break
        if (luc_co_moi and time.time() - luc_co_moi >= 4) or time.time() - t0 >= cho or len(gom) >= 40:
            break
        await asyncio.sleep(2)
    nen = d["nen"]
    with _khoa:
        so = SoCa(thu_muc, khoa_ca(d.get("url") or "", nen))
        if a.get("cu_phap"):
            so.d["cu_phap"] = _cu_phap(a.get("cu_phap"))
        so.d["nen"], so.d["url"] = nen, str(d.get("url") or "")[:300]
        n_tl = so.danh_dau_tra_loi(_doc_so_ds(a.get("da_tra_loi"))) if a.get("da_tra_loi") else 0
        moi = []
        for bl in gom:
            nhan, sdt = phan_loai(bl.get("noi_dung"), so.d["cu_phap"], bl.get("loai") or "")
            bl["nhan"], bl["sdt"] = nhan, sdt
            bl["cua_minh"] = la_cua_minh(nen, bl.get("noi_dung"))
            x = so.them(bl)
            if x:
                if bl.get("loai") == "super_chat":
                    x["noi_dung"] = "[Super Chat] " + x["noi_dung"]
                moi.append(x)
        so.luu()
        tong = len(so.d["binh_luan"])
        chua_tl = [x for x in so.d["binh_luan"] if x["nhan"] in ("chot_don", "xin_ib", "hoi", "che") and not x["da_tra_loi"] and not x["cua_minh"]]
    ten_nen = {"tiktok": "TikTok", "facebook": "Facebook", "youtube": "YouTube"}[nen]
    dong = ["LIVE %s | sổ ca %s | bình luận mới %d (cả ca %d) | đang chờ trả lời %d%s" % (
        ten_nen, so.tep.stem, len(moi), tong, len(chua_tl), (" | vừa đánh dấu đã trả lời %d" % n_tl) if n_tl else "")]
    if not so.d["cu_phap"]:
        dong.append("(Chưa có cú pháp chốt đơn riêng: em đang nhận theo mẫu chung như \"chốt\", \"lấy 2\", \"c1\", số điện thoại. Có cú pháp riêng thì truyền cu_phap=\"...\" một lần.)")
    if dau_tien and bo_qua_cu:
        dong.append("(Lần đọc đầu: trang đã có sẵn %d bình luận cũ hơn, em chỉ lấy %d bình luận gần nhất.)" % (bo_qua_cu, len(moi)))
    if d.get("khung_yt"):
        dong.append("(Đang đọc khung chat trong trang xem video. Muốn trả lời thì mở khung chat riêng https://www.youtube.com/live_chat?is_popout=1&v=<mã video>.)")
    mine = [x for x in moi if x["cua_minh"]]
    nhom: dict = {}
    for x in moi:
        if not x["cua_minh"]:
            nhom.setdefault(x["nhan"], []).append(x)
    da_in = 0
    for k in THU_TU:
        ds = nhom.get(k) or []
        if not ds:
            continue
        dong.append("%s (%d):" % (NHAN[k], len(ds)))
        gioi_han = 25 if k in ("chot_don", "xin_ib", "hoi", "che") else 8
        for x in ds[:gioi_han]:
            dong.append("  " + _dong(x))
            da_in += 1
        if len(ds) > gioi_han:
            dong.append("  ... còn %d bình luận nhóm này đã ghi sổ (op=tong_ket_live để xem)." % (len(ds) - gioi_han))
    if mine:
        dong.append("Câu của chính mình (bỏ qua): %d." % len(mine))
    if not moi:
        dong.append("Chưa có bình luận mới trong %d giây." % int(time.time() - t0) if d.get("tong_tren_trang") or not dau_tien else
                    "KHONG_THAY_KHUNG_BINH_LUAN: không thấy khung bình luận live trên trang. Có thể live chưa bắt đầu, khung bình luận đang ẩn, cần cuộn, hoặc giao diện "
                    "nền tảng vừa đổi. Gọi op=look xem trang; vẫn không thấy thì báo anh.")
    if d.get("het"):
        dong.append("HET_LIVE: trang báo buổi live đã kết thúc hoặc chat đã tắt. Dừng vòng trực, gọi op=tong_ket_live rồi báo cáo ca.")
    elif chua_tl:
        dong.append("Trả lời: tisa_browser_do op=gui_live text=\"...\" tra_loi_cho=\"<số #>\" (công cụ tự tìm ô bình luận, giãn cách, xin duyệt theo mức tự động). "
                    "Không trả lời từng câu chào; gộp nhiều câu hỏi giống nhau vào một câu trả lời. Đọc tiếp: op=doc_live.")
    return "\n".join(dong)


def tong_ket(a: dict, thu_muc: Path, url: str = "", nen: str = "") -> str:
    """op=tong_ket_live [ca=<tên sổ ca>]: tóm tắt ca live, ghi tệp .md cạnh sổ ca."""
    ten = str(a.get("ca") or "").strip()
    if not ten and url and nen:
        ten = khoa_ca(url, nen)
    tep = Path(thu_muc) / (ten + ".json") if ten else None
    if not tep or not tep.is_file():
        ds = sorted(Path(thu_muc).glob("*.json"), key=lambda f: f.stat().st_mtime) if Path(thu_muc).is_dir() else []
        if not ds:
            return "LOI: chưa có sổ ca live nào. Sổ ca được tạo khi gọi op=doc_live trên trang live."
        tep = ds[-1]
    with _khoa:
        so = SoCa(thu_muc, tep.stem)
    bl = [x for x in so.d["binh_luan"] if not x.get("cua_minh")]
    nguoi = {x["ten"] for x in bl if x["ten"]}
    dem = {k: sum(1 for x in bl if x["nhan"] == k) for k in THU_TU}
    chot = [x for x in bl if x["nhan"] == "chot_don"]
    chua = [x for x in bl if x["nhan"] in ("xin_ib", "hoi", "che") and not x["da_tra_loi"]]
    md = ["# Báo cáo ca live %s" % so.d.get("khoa", tep.stem), "",
          "- Nền tảng: %s" % so.d.get("nen", ""), "- Link: %s" % so.d.get("url", ""), "- Bắt đầu đọc: %s" % so.d.get("bat_dau", ""),
          "- Bình luận đọc được: %d, từ %d người" % (len(bl), len(nguoi)), "- Em đã gửi: %d câu" % len(so.d.get("tra_loi") or []),
          "- Theo nhóm: " + ", ".join("%s %d" % (NHAN[k], dem[k]) for k in THU_TU if dem[k]), "",
          "## Khách chốt đơn (%d)" % len(chot), ""]
    md += ["| # | Giờ | Tên | Nội dung | SĐT | Đã trả lời |", "|---|---|---|---|---|---|"]
    md += ["| %d | %s | %s | %s | %s | %s |" % (x["so"], x["luc"], x["ten"].replace("|", "/"), x["noi_dung"][:120].replace("|", "/"), ", ".join(x["sdt"]),
                                              "có" if x["da_tra_loi"] else "chưa") for x in chot] or ["| | | (chưa có) | | | |"]
    md += ["", "## Câu hỏi, nhắn riêng, phàn nàn chưa trả lời (%d)" % len(chua), ""]
    md += ["- #%d %s %s: %s (%s)" % (x["so"], x["luc"], x["ten"], x["noi_dung"][:160], NHAN[x["nhan"]].lower()) for x in chua[:80]] or ["- (không còn)"]
    md += ["", "## Câu em đã gửi", ""] + (["- %s: %s" % (x["luc"], x["text"][:160]) for x in so.d.get("tra_loi") or []] or ["- (chưa gửi câu nào)"])
    md_tep = tep.with_suffix(".md")
    md_tep.write_text("\n".join(md) + "\n", encoding="utf-8")
    ngan = ["TONG_KET_LIVE %s: %d bình luận, %d người, %d chốt đơn, %d câu chưa trả lời, em đã gửi %d câu." % (
        tep.stem, len(bl), len(nguoi), len(chot), len(chua), len(so.d.get("tra_loi") or []))]
    ngan += ["Chốt đơn: " + "; ".join("#%d %s \"%s\"%s" % (x["so"], x["ten"], x["noi_dung"][:60], (" SĐT " + ", ".join(che_sdt(t) for t in x["sdt"])) if x["sdt"] else "")
                                       for x in chot[:30])] if chot else []
    ngan.append("Bản đầy đủ (có số điện thoại đầy đủ để anh gọi chốt đơn): %s. Chép tệp này vào Bộ Não 04-ket-qua/cham-kenh/<nền tảng>/ làm báo cáo ca; "
                "không dán số điện thoại khách lên bình luận công khai." % md_tep)
    return "\n".join(ngan)
