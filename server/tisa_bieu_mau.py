"""Hiểu biểu mẫu trên trang web và điền đúng một lần (chủ báo 24/12/2026).

Chủ: "tạo hồ sơ Google Maps doanh nghiệp thì nó chưa hiểu chỗ đó nhập cái gì, nó làm đại; điền rồi sửa tới sửa lui, đang đúng lại sửa thành sai;
con chuột cam không biết bấm như thế nào". Nguyên nhân trong máy:
  - công cụ không đưa cho AI nhãn thật của ô (thẻ label, chữ hướng dẫn, dấu bắt buộc, lỗi trang báo), ô đã có chữ thì chữ đó còn bị lấy làm TÊN ô;
  - lệnh gõ luôn xóa chữ cũ rồi gõ lại, không biết ô đã đúng, không đọc lại sau khi gõ;
  - trang vẽ lại thì số [n] trỏ vào phần tử đã mất, chuột bấm vào góc trang.

Tệp này giữ phần JS và luật; tisa_browser.py gọi vào. Các luật TỪ CHỐI (không sửa ô đã đúng, nút đang mờ, bị che) chỉ áp cho lệnh của AI
(a["_ai"]), không áp cho máy đăng nhóm và Trình dựng video vốn tự gọi thẳng.
"""
from __future__ import annotations

import asyncio
import json
import re
import threading
import time
import unicodedata

# ---------------------------------------------------------------- hiểu một ô: nhãn, hướng dẫn, giá trị, lỗi
JS_O = r"""const __o = (() => {
  const gon = s => String(s || '').replace(/[\u200b\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
  const O = 'input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=reset]):not([type=image]),textarea,select,[contenteditable=""],[contenteditable=true],[role=combobox],[role=textbox],[role=searchbox],[role=spinbutton],[role=checkbox],[role=radio],[role=switch]';
  const vai = e => (e.getAttribute('role') || '').toLowerCase();
  const tich = e => /^(checkbox|radio)$/.test(e.type || '') || /^(checkbox|radio|switch|menuitemcheckbox|menuitemradio)$/.test(vai(e));
  const laO = e => { try { return e.matches(O); } catch (x) { return false; } };
  const hien = e => { const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none'; };
  const chuSach = n => { try { const c = n.cloneNode(true); c.querySelectorAll('input,select,textarea,button,option,script,style,svg,[role=listbox],[role=combobox],[contenteditable]').forEach(x => x.remove()); return gon(c.textContent); } catch (x) { return ''; } };
  const theoId = (e, a) => gon((e.getAttribute(a) || '').split(/\s+/).map(i => { const g = e.getRootNode(); const x = i && g.getElementById ? g.getElementById(i) : null; return x && x !== e ? (chuSach(x) || gon(x.innerText)) : ''; }).join(' '));
  const canh = e => { let n = e;
    for (let k = 0; k < 4 && n.parentElement && n.parentElement !== document.body; k++) { const cha = n.parentElement;
      if ([...cha.querySelectorAll(O)].filter(x => x !== e && !e.contains(x)).length === 0) { const t = chuSach(cha); if (t && t.length <= 90) return t; if (t) return ''; }
      else { let s = n.previousElementSibling; while (s && !gon(s.textContent)) s = s.previousElementSibling; if (s && !s.querySelector(O) && !laO(s)) { const t = chuSach(s); if (t && t.length <= 90) return t; } return ''; }
      n = cha; }
    return ''; };
  const nhan = e => { const l = e.labels && e.labels.length ? gon([...e.labels].map(chuSach).join(' ')) : '';
    return (theoId(e, 'aria-labelledby') || gon(e.getAttribute('aria-label')) || l || gon(e.placeholder || e.getAttribute('aria-placeholder') || e.getAttribute('data-placeholder')) || canh(e) || gon(e.title) || gon(e.getAttribute('name'))).slice(0, 110); };
  const giaTri = e => { if (e.type === 'password') return ''; if (tich(e)) return '';
    if (e.tagName === 'SELECT') return gon([...e.selectedOptions].map(o => o.value === '' && /^(--|chọn|select|choose)/i.test(gon(o.text)) ? '' : o.text).join(', '));
    if (/^(INPUT|TEXTAREA)$/.test(e.tagName)) return String(e.value || '');
    const t = gon(e.getAttribute('aria-valuetext') || e.innerText); return vai(e) === 'combobox' && /^(--|chọn|select|choose)(\s|$)/i.test(t) && t.length < 40 ? '' : t; };
  const chon = e => tich(e) ? (e.checked === true || e.getAttribute('aria-checked') === 'true') : null;
  const tat = e => !!e.disabled || e.getAttribute('aria-disabled') === 'true';
  const goiY = e => { const n = nhan(e), t = [theoId(e, 'aria-describedby'), gon(e.placeholder || e.getAttribute('aria-placeholder')), gon(e.title)].filter(x => x && x !== n); return [...new Set(t)].join(' | ').slice(0, 170); };
  const loi = e => { const sai = e.getAttribute('aria-invalid') === 'true'; let t = sai ? (theoId(e, 'aria-errormessage') || theoId(e, 'aria-describedby')) : theoId(e, 'aria-errormessage');
    if (!t) { let n = e.parentElement; for (let k = 0; k < 4 && n && n !== document.body; k++, n = n.parentElement) { if ([...n.querySelectorAll(O)].some(x => x !== e && !e.contains(x))) break;
      const x = [...n.querySelectorAll('[role=alert],[class*="error" i],[class*="invalid" i],[class*="loi-" i]')].find(y => y !== e && !y.contains(e) && hien(y) && gon(y.innerText)); if (x) { t = gon(x.innerText); break; } } }
    if (!t && !sai) { try { if (e.matches(':user-invalid')) t = gon(e.validationMessage) || 'trang báo ô này chưa đúng'; } catch (x) {} }
    return (t || (sai ? 'trang báo ô này chưa đúng' : '')).slice(0, 160); };
  const batBuoc = e => !!e.required || e.getAttribute('aria-required') === 'true' || /\*\s*$|^\s*\*|\((?:bắt buộc|required)\)/i.test(nhan(e) + '');
  const nhom = e => { const f = e.closest('fieldset,[role=radiogroup],[role=group]'); if (!f) return ''; const g = f.querySelector('legend'); return (theoId(f, 'aria-labelledby') || gon(f.getAttribute('aria-label')) || (g ? gon(g.innerText) : '')).slice(0, 90); };
  const khoa = e => gon([nhan(e), e.getAttribute('name') || '', /\d{3,}|[:«]/.test(e.id || '') ? '' : (e.id || '')].join('|')).toLowerCase().slice(0, 160);
  const xoTen = e => /^(combobox)$/.test(vai(e)) || !!e.getAttribute('aria-autocomplete') || !!e.getAttribute('aria-haspopup') || !!e.getAttribute('list');
  const sau = (goc, q) => { const ra = []; const di = g => { for (const e of g.querySelectorAll('*')) { try { if (e.matches(q)) ra.push(e); } catch (x) {} if (e.shadowRoot) di(e.shadowRoot); } }; di(goc); return ra; };
  const hopThoai = () => [...document.querySelectorAll('[role=dialog],[role=alertdialog],[aria-modal=true],dialog[open]')].filter(hien).pop() || null;
  return {gon, O, vai, tich, laO, hien, chuSach, nhan, giaTri, chon, tat, goiY, loi, batBuoc, nhom, khoa, xoTen, sau, hopThoai};
})();"""

# tên hiện cho AI ở look và tim: ô nhập thì lấy NHÃN, không lấy chữ đang nằm trong ô
JS_TEN = JS_O + r"""
  const tenCu = e => (e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || e.title || e.alt || e.getAttribute('name') || '').trim().replace(/\s+/g, ' ').slice(0, 90);
  const ten = e => __o.laO(e) ? (__o.nhan(e) || tenCu(e)).slice(0, 90) : tenCu(e);
  const giaO = e => e.type === 'password' ? '' : (__o.laO(e) && !__o.tich(e) ? __o.giaTri(e) : String(e.value || '')).replace(/\s+/g, ' ').slice(0, 80);
  const them = e => __o.laO(e) ? {loi: __o.loi(e), bb: __o.batBuoc(e), gy: __o.goiY(e).slice(0, 70)} : {};"""

JS_BIEU_MAU = r"""(() => { """ + JS_O + r"""
  const goc = (() => { const h = __o.hopThoai(); return h && __o.sau(h, __o.O).length ? h : document; })();
  const marks = [], o = [], nut = [], daNhan = new Set();
  for (const e of __o.sau(goc, __o.O)) {
    const tich = __o.tich(e), tep = e.type === 'file'; let m = e;
    if (e.parentElement && e.parentElement.closest('[contenteditable=true],[contenteditable=""]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) continue;
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && e.querySelector('input:not([type=hidden]),textarea,select')) continue;
    if (!__o.hien(e) || (tich && +getComputedStyle(e).opacity === 0)) { const l = e.labels && [...e.labels].find(__o.hien); if (l && tich) m = l; else if (!tep) continue; }
    if (daNhan.has(m)) continue; daNhan.add(m);
    marks.push(m); const r = m.getBoundingClientRect();
    o.push({i: marks.length, tag: e.tagName.toLowerCase(), kieu: e.type || '', vai: __o.vai(e), nhan: __o.nhan(e), nhom: __o.nhom(e), goi_y: __o.goiY(e), bat_buoc: __o.batBuoc(e), gia_tri: __o.giaTri(e).slice(0, 200),
      chon: __o.chon(e), tat: __o.tat(e), chi_doc: !!e.readOnly, loi: __o.loi(e), xo: __o.xoTen(e), toi_da: e.maxLength > 0 && e.maxLength < 5000 ? e.maxLength : 0, khoa: __o.khoa(e),
      lua_chon: e.tagName === 'SELECT' ? [...e.options].map(x => __o.gon(x.text)).filter(Boolean).slice(0, 80) : [], so_lua_chon: e.tagName === 'SELECT' ? e.options.length : 0});
    if (o.length >= 80) break;
  }
  for (const e of __o.sau(goc, 'button,input[type=submit],input[type=button],[role=button],a[role=button]')) {
    if (!__o.hien(e) || __o.laO(e)) continue; const t = __o.gon(e.innerText || e.value || e.getAttribute('aria-label')); if (!t || t.length > 60) continue;
    marks.push(e); nut.push({i: marks.length, ten: t, tat: __o.tat(e)}); if (nut.length >= 25) break;
  }
  window.__tisa = {marks};
  const chung = goc === document ? (document.querySelector('main,[role=main],form') || document.body) : goc;
  const tieu = [...(goc === document ? document : goc).querySelectorAll('h1,h2,h3,[role=heading],legend')].filter(__o.hien).map(x => __o.gon(x.innerText)).filter(Boolean).slice(0, 8);
  return {url: location.href, title: document.title, hop: goc !== document, tieu, chu: String(chung ? chung.innerText || '' : '').replace(/\n{2,}/g, '\n').slice(0, 1500), o, nut, captcha: CAPTCHA_JS};
})()"""

# ---------------------------------------------------------------- tới một phần tử theo số: trang vẽ lại thì tìm lại, bị che thì nói thật
JS_TOI = r"""((i, captcha) => { """ + JS_O + r"""
  const m = (window.__tisa && window.__tisa.marks) || []; let e = m[i - 1];
  const mat = {loi: 'Số ' + i + ' không còn trên trang (trang vừa vẽ lại). Gọi tisa_browser_look op=tim hoặc op=look lại để lấy số mới.'};
  if (!e) return mat;
  if (!e.isConnected) {
    const dau = x => [x.tagName, x.getAttribute('role') || '', x.type || '', x.getAttribute('name') || '', x.getAttribute('aria-label') || '', x.getAttribute('placeholder') || '', x.getAttribute('href') || '', __o.gon(x.textContent).slice(0, 80)].join('|');
    const c = dau(e), ds = [...document.querySelectorAll(e.tagName)].filter(x => dau(x) === c && __o.hien(x));
    const theo = e.id ? document.getElementById(e.id) : null;
    const x = theo && theo.tagName === e.tagName ? theo : (ds.length === 1 ? ds[0] : null);
    if (!x) return mat; e = m[i - 1] = x; }
  if (!__o.hien(e)) { const l = e.labels && [...e.labels].find(__o.hien); let c = l || e.parentElement; for (let k = 0; !l && k < 3 && c && !__o.hien(c); k++) c = c.parentElement;
    if (!c || c === document.body || c === document.documentElement || !__o.hien(c)) { if (e.type !== 'file') return {loi: 'Phần tử [' + i + '] đang bị ẩn trên trang nên không bấm được. Gọi op=look để xem trang đang hiện gì.'}; } else e = m[i - 1] = c; }
  try { e.scrollIntoView({block: 'center', inline: 'center', behavior: 'instant'}); } catch (x) { e.scrollIntoView({block: 'center', inline: 'center'}); }
  const r = e.getBoundingClientRect(); const f = e.closest('form,[role=dialog],dialog');
  const nut = f ? [...f.querySelectorAll('button,input[type=submit],[role=button]')].map(b => (b.innerText || b.value || '').trim()).filter(Boolean).slice(0, 6).join(' | ') : '';
  const trai = Math.max(r.left, 0), phai = Math.min(r.right, innerWidth), tren = Math.max(r.top, 0), duoi = Math.min(r.bottom, innerHeight);
  const tam = [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]; let diem = tam, che = '';
  const trung = (x, y) => { let h = document.elementFromPoint(x, y); while (h && h.shadowRoot && h.shadowRoot.elementFromPoint(x, y) && h.shadowRoot.elementFromPoint(x, y) !== h) h = h.shadowRoot.elementFromPoint(x, y); return h; };
  const chan = h => { if (!h || h === e || e.contains(h) || h.contains(e) || (e.labels && [...e.labels].some(l => l.contains(h)))) return null;
    for (let n = h; n && n !== document.body && n !== document.documentElement; n = n.parentElement || (n.getRootNode() && n.getRootNode().host)) { if (n.contains(e)) return null;
      const v = (n.getAttribute && n.getAttribute('role')) || '', s = getComputedStyle(n); if (/dialog|listbox|^menu$/.test(v) || (n.classList && n.classList.contains('pac-container')) || n.tagName === 'DIALOG' || (n.getAttribute && n.getAttribute('aria-modal') === 'true') || s.position === 'fixed' || s.position === 'sticky') return n; }
    return null; };
  let xo_che = false;
  if (phai > trai && duoi > tren) {
    const thu = [tam, [Math.round(trai + (phai - trai) * .25), tam[1]], [Math.round(trai + (phai - trai) * .75), tam[1]], [tam[0], Math.round(tren + (duoi - tren) * .25)], [tam[0], Math.round(tren + (duoi - tren) * .8)]].filter(d => d[0] >= 0 && d[1] >= 0 && d[0] < innerWidth && d[1] < innerHeight);
    const kq = thu.map(d => chan(trung(d[0], d[1]))); const k = kq.findIndex(x => !x);
    if (k < 0 && kq.length) xo_che = /listbox|^menu$/.test((kq[0].getAttribute && kq[0].getAttribute('role')) || '') || !!(kq[0].classList && kq[0].classList.contains('pac-container'));
    if (k >= 0) diem = thu[k]; else if (kq.length) che = __o.gon(kq[0].getAttribute('aria-label') || kq[0].innerText).slice(0, 140) || 'một lớp nổi trên trang'; }
  const loiNutMo = __o.tat(e) && !__o.laO(e) ? __o.sau(f || document, __o.O).filter(x => __o.hien(x) && (__o.loi(x) || (__o.batBuoc(x) && !__o.tich(x) && !__o.giaTri(x)))).slice(0, 8).map(x => (__o.nhan(x) || 'ô không tên') + (__o.loi(x) ? ' (' + __o.loi(x) + ')' : ' (còn trống)')) : [];
  const laO = __o.laO(e);
  return {x: diem[0], y: diem[1], tag: e.tagName.toLowerCase(), kieu: e.type || '', ac: e.autocomplete || '',
    ten: (e.getAttribute('aria-label') || e.innerText || e.value || e.placeholder || e.title || e.name || '').trim().replace(/\s+/g, ' ').slice(0, 100),
    nhan: (e.labels && e.labels[0] ? e.labels[0].innerText : '') + ' ' + (e.placeholder || '') + ' ' + (e.name || '') + ' ' + (e.id || ''),
    gui: nut, host: location.host, url: location.href, tieu_de: document.title, captcha,
    vai: __o.vai(e), nhan_o: laO ? __o.nhan(e) : '', gia_tri: laO ? __o.giaTri(e).slice(0, 4000) : '', loi_o: laO ? __o.loi(e) : '', khoa_o: laO ? __o.khoa(e) : '', chi_doc: !!e.readOnly,
    chon: __o.chon(e), tat: __o.tat(e), thieu: loiNutMo, che, xo_che, xo: laO && __o.xoTen(e),
    o_tim: e.type === 'search' || __o.vai(e) === 'searchbox' || !!e.closest('[role=search]') || /(^|[\s_-])(search|tìm|tim kiem|query|q)([\s_-]|$)/i.test((e.getAttribute('name') || '') + ' ' + (e.id || '') + ' ' + (laO ? __o.nhan(e) : ''))};
})"""

_JS_DOC_LAI = r"""((i) => { """ + JS_O + r""" const e = ((window.__tisa || {}).marks || [])[i - 1]; if (!e) return null;
  return {gia_tri: __o.laO(e) ? __o.giaTri(e) : null, loi: __o.laO(e) ? __o.loi(e) : '', chon: __o.chon(e), mo: e.getAttribute('aria-expanded'), duoc: e.getAttribute('aria-selected') || e.getAttribute('aria-pressed'), khoa: __o.laO(e) ? __o.khoa(e) : ''}; })"""

# sau khi bấm vào ô, con trỏ có thật sự nằm trong ô đó không (gợi ý của ô trước xổ xuống che mất thì cú bấm rơi vào danh sách, chữ gõ nhầm ô trước)
_JS_VAO_O = r"""((i) => { const e = ((window.__tisa || {}).marks || [])[i - 1]; if (!e) return 'mat';
  const dang = () => { let a = document.activeElement; while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement; return a; };
  const dung = () => { const a = dang(); if (!a || a === document.body) return false; if (a === e || e.contains(a) || a.contains(e)) return true; if (!/^(INPUT|TEXTAREA)$/.test(a.tagName) && !a.isContentEditable) return false;
    const x = a.getBoundingClientRect(), y = e.getBoundingClientRect(), cx = y.left + y.width / 2, cy = y.top + y.height / 2; return cx > x.left && cx < x.right && cy > x.top && cy < x.bottom; };
  if (dung()) return 'dung'; try { e.focus({preventScroll: true}); } catch (x) {} return dung() ? 'dung' : 'sai'; })"""


async def vao_o(p, i: int) -> bool:
    try:
        return await p.js("(%s)(%d)" % (_JS_VAO_O, int(i)), timeout=5) == "dung"
    except Exception:  # noqa: BLE001
        return True


_JS_DAT = r"""((i, v) => { const e = ((window.__tisa || {}).marks || [])[i - 1]; if (!e) return false; const P = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement : HTMLInputElement;
  try { e.focus(); Object.getOwnPropertyDescriptor(P.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); return true; } catch (x) { return false; } })"""

_JS_BO = r"""const bo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const dau = s => String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  // đúng y chữ > đúng khi bỏ dấu > bắt đầu bằng > có chứa; mức nào có HAI mục khớp thì không đoán
  const khop = (ds, v) => { const a = dau(v), b = bo(v); for (const f of [x => dau(x.t) === a || dau(x.v) === a, x => b && bo(x.t) === b, x => b && (' ' + bo(x.t) + ' ').startsWith(' ' + b + ' '), x => b && (' ' + bo(x.t) + ' ').includes(' ' + b + ' ')]) {
    const k = ds.filter(f); if (k.length === 1) return {chon: k[0]}; if (k.length > 1) return {nhieu: k.slice(0, 12).map(x => x.t)}; } return {}; };"""

JS_CHON = r"""((i, v) => { """ + _JS_BO + r""" const e = ((window.__tisa || {}).marks || [])[i - 1]; if (!e || e.tagName !== 'SELECT') return {khong_phai: true};
  const ds = [...e.options].map((o, k) => ({t: o.text.replace(/\s+/g, ' ').trim(), v: o.value, k})); const r = khop(ds, v);
  if (!r.chon) return {nhieu: r.nhieu || null, co: ds.map(x => x.t).filter(Boolean).slice(0, 60), tong: ds.length};
  if (e.selectedIndex === r.chon.k) return {ok: true, san: true, chu: r.chon.t};
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(e, r.chon.v); if (e.selectedIndex !== r.chon.k) e.selectedIndex = r.chon.k;
  e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true}));
  return {ok: e.selectedIndex === r.chon.k, chu: e.options[e.selectedIndex] ? e.options[e.selectedIndex].text.trim() : ''}; })"""

# các dòng gợi ý đang xổ ra dưới ô; ghi thêm vào cuối bảng số (số cũ vẫn đúng)
_JS_GOI_Y = r"""((i, v) => { """ + JS_O + _JS_BO + r""" window.__tisa = window.__tisa || {marks: []}; const m = window.__tisa.marks, e = m[i - 1];
  const id = e ? (e.getAttribute('aria-controls') || e.getAttribute('aria-owns') || '') : ''; const hop = id ? id.split(/\s+/).map(x => document.getElementById(x)).filter(Boolean) : [];
  const q = '[role=option],[role=menuitemradio],.pac-item'; let ds = hop.flatMap(h => [...h.querySelectorAll(q + ',li')]).filter(__o.hien);
  if (!ds.length) ds = __o.sau(document, '[role=listbox] [role=option],[role=option],.pac-item,[role=menu] [role=menuitemradio],[role=listbox] li').filter(__o.hien);
  ds = [...new Set(ds)].filter(x => !ds.some(y => y !== x && x.contains(y))).filter(x => !(e && x.contains(e)));
  const ra = []; for (const x of ds) { const t = __o.gon(x.innerText || x.getAttribute('aria-label')); if (!t) continue; let k = m.indexOf(x) + 1; if (!k) { m.push(x); k = m.length; } ra.push({i: k, t: t.slice(0, 140), v: x.getAttribute('data-value') || ''}); if (ra.length >= 60) break; }
  const r = v ? khop(ra, v) : {}; return {ds: ra.slice(0, 12), tong: ra.length, chon: r.chon ? r.chon.i : 0, chu: r.chon ? r.chon.t : '', dung_y: r.chon ? (dau(r.chon.t) === dau(v) || bo(r.chon.t) === bo(v)) : false, nhieu: r.nhieu || null}; })"""


def _j(x) -> str:
    return json.dumps(x, ensure_ascii=False)


# ---------------------------------------------------------------- so chữ
def gon_so(s) -> str:
    """Chữ để so: bỏ khoảng trắng, dấu câu, hoa thường (số điện thoại 0909 123 456 = 0909123456). Giữ dấu tiếng Việt."""
    return re.sub(r"[\W_]+", "", unicodedata.normalize("NFC", str(s or "")).lower())


def giong(a, b) -> bool:
    """Chữ trong ô đã đúng nội dung cần điền."""
    x, y = gon_so(a), gon_so(b)
    if x == y:
        return bool(x) or not (str(a or "").strip() or str(b or "").strip())
    sx, sy = re.sub(r"\D", "", str(a or "")), re.sub(r"\D", "", str(b or ""))
    if len(sx) >= 8 and len(sy) >= 8 and x == sx and y == sy:          # số điện thoại có hoặc không có mã nước, số 0 đầu
        return sx[-8:] == sy[-8:] and abs(len(sx) - len(sy)) <= 2
    return False


# ---------------------------------------------------------------- sổ ô đã điền của từng ô chat
_khoa = threading.Lock()
_SO: dict = {}          # (ô chat, trang, khóa ô) -> {"gt", "luc", "lan"}
HAN_SO = 1800.0
SUA_TOI_DA = 3


def _khoa_so(chat, nc):
    return (str(chat or ""), str(nc.get("host") or ""), str(nc.get("khoa_o") or nc.get("khoa") or ""))


def ghi_so(chat, nc, gia_tri) -> None:
    k = _khoa_so(chat, nc)
    if not k[2].strip("|"):
        return
    with _khoa:
        cu = _SO.get(k)
        lan = (cu["lan"] + 1) if cu and time.time() - cu["luc"] < HAN_SO and not giong(cu["gt"], gia_tri) else (cu["lan"] if cu else 0)
        _SO[k] = {"gt": str(gia_tri or ""), "luc": time.time(), "lan": lan}
        if len(_SO) > 1500:
            for x in sorted(_SO, key=lambda y: _SO[y]["luc"])[:500]:
                _SO.pop(x, None)


def doc_so(chat, nc):
    with _khoa:
        x = _SO.get(_khoa_so(chat, nc))
        return dict(x) if x and time.time() - x["luc"] < HAN_SO else None


def truoc_khi_go(chat, nc, text, a) -> str:
    """"" = cứ gõ. Có chữ = câu trả cho AI, KHÔNG gõ (ô đã đúng rồi, hoặc AI đang định sửa một ô đã đúng)."""
    if a.get("xoa") is False or nc.get("tag") not in ("input", "textarea") or nc.get("kieu") == "password" or nc.get("o_tim"):
        return ""
    dang, ten = str(nc.get("gia_tri") or ""), str(nc.get("nhan_o") or nc.get("ten") or "")[:80]
    if dang.strip() and giong(dang, text):
        ghi_so(chat, nc, dang)
        return "O_DUNG_ROI: ô \"%s\" đang có đúng \"%s\" rồi, em không gõ lại. Làm ô tiếp theo." % (ten, dang.strip()[:80]) + (" Trang đang báo lỗi ở ô này: %s" % nc["loi_o"] if nc.get("loi_o") else "")
    if nc.get("chi_doc"):
        return "LOI: ô \"%s\" chỉ cho xem, không gõ được. Thường phải bấm vào ô rồi chọn trong lịch hoặc danh sách hiện ra." % ten
    if not dang.strip() or nc.get("loi_o"):
        return ""
    so = doc_so(chat, nc)
    if so and so["lan"] >= SUA_TOI_DA:
        return ("DUNG_SUA: ô \"%s\" đã bị sửa %d lần, sửa nữa dễ thành sai. Giữ \"%s\", làm phần còn lại; nếu chưa chắc giá trị nào đúng thì hỏi anh." % (ten, so["lan"], dang.strip()[:80]))
    if a.get("sua"):
        return ""
    if so and giong(so["gt"], dang):
        return ("GIU_NGUYEN: ô \"%s\" em đã điền \"%s\" và trang không báo lỗi, nên KHÔNG đổi thành \"%s\". Chỉ khi anh bảo sửa, hoặc đã tra ra bằng chứng giá trị cũ sai, mới gọi lại lệnh này kèm "
                "sua=true ly_do=\"...\"." % (ten, dang.strip()[:80], str(text)[:80]))
    if nc.get("tag") == "input" and not nc.get("xo"):
        return ("DANG_CO_SAN: ô \"%s\" đang có sẵn \"%s\" (anh hoặc trang đã điền), em chưa đụng vào. Đúng rồi thì để nguyên; cần thay bằng \"%s\" thì gọi lại kèm sua=true ly_do=\"...\"."
                % (ten, dang.strip()[:80], str(text)[:80]))
    return ""


async def doc_lai(p, i: int) -> dict:
    try:
        return await p.js("(%s)(%d)" % (_JS_DOC_LAI, int(i)), timeout=5) or {}
    except Exception:  # noqa: BLE001 - chỉ để báo lại, hỏng thì thôi
        return {}


async def goi_y(p, i: int, cho: float = 0.0, muon: str = "") -> dict:
    """Các dòng gợi ý đang xổ ra cho ô [i]; chờ tối đa `cho` giây."""
    het = time.monotonic() + cho
    while True:
        try:
            d = await p.js("(%s)(%d,%s)" % (_JS_GOI_Y, int(i), _j(muon)), timeout=5) or {}
        except Exception:  # noqa: BLE001
            d = {}
        if d.get("ds") or time.monotonic() >= het:
            return d
        await asyncio.sleep(0.15)


def dong_goi_y(d: dict) -> str:
    ds = d.get("ds") or []
    if not ds:
        return ""
    return " Trang đang gợi ý %d dòng, chọn đúng dòng bằng op=click id=n: %s%s." % (d.get("tong") or len(ds), "; ".join("[%d] %s" % (x["i"], x["t"][:90]) for x in ds[:8]), "..." if len(ds) > 8 else "")


async def sau_khi_go(p, i: int, nc: dict, text: str, chat: str, noi_them: bool = False) -> tuple:
    """Đọc lại ô vừa gõ. (đúng chưa, câu báo thêm). Trang không nhận thì đặt lại một lần bằng cách của trình duyệt rồi đọc lại."""
    await asyncio.sleep(0.12)
    d = await doc_lai(p, i)
    if d.get("gia_tri") is None:
        return True, ""
    if noi_them:
        return True, ""
    # chỉ đặt lại khi trang KHÔNG nhận gì (ô trống hoặc y như cũ). Trang tự cắt bớt, tự định dạng thì tôn trọng trang và báo cho AI.
    if not giong(d["gia_tri"], text) and not nc.get("xo") and (not gon_so(d["gia_tri"]) or gon_so(d["gia_tri"]) == gon_so(nc.get("gia_tri"))):
        try:
            await p.js("(%s)(%d,%s)" % (_JS_DAT, int(i), _j(text)), timeout=5)
        except Exception:  # noqa: BLE001
            pass
        await asyncio.sleep(0.12)
        d = await doc_lai(p, i) or d
    co = str(d.get("gia_tri") or "")
    dung = giong(co, text)
    if dung or nc.get("xo"):
        ghi_so(chat, dict(nc, khoa_o=d.get("khoa") or nc.get("khoa_o")), co)
    bao = " Đã đọc lại: ô đang có \"%s\", ĐÚNG." % co.strip()[:80] if dung else " CHÚ Ý: đọc lại thấy ô đang có \"%s\", khác nội dung cần điền (trang tự đổi, cắt bớt hoặc không nhận). Xem gợi ý của ô rồi quyết định, không gõ lặp y như cũ." % co.strip()[:120]
    if d.get("loi"):
        bao += " Trang báo lỗi ở ô này: %s" % str(d["loi"])[:160]
    if nc.get("xo"):
        g = await goi_y(p, i, 1.1, text)
        if g.get("ds") and dung:
            bao = " Ô đang có \"%s\" nhưng CHƯA chọn dòng gợi ý nào." % co.strip()[:80] + (" Trang báo lỗi ở ô này: %s" % str(d["loi"])[:160] if d.get("loi") else "")
        bao += dong_goi_y(g)
    return dung, bao


async def chon_goi_y(p, i: int, muon: str, bam) -> tuple:
    """Ô có gợi ý vừa gõ xong: có đúng MỘT dòng trùng chữ thì chọn luôn. ("chon"|"can_chon"|"khong_co", câu báo)."""
    g = await goi_y(p, i, 0.0, muon)
    if not g.get("ds"):
        return "khong_co", ""
    if g.get("chon") and g.get("dung_y"):
        v = await p.js("(%s)(%d,false)" % (JS_TOI, int(g["chon"]))) or {}
        if not v.get("loi"):
            await bam(v["x"], v["y"], str(g.get("chu") or "")[:40])
            await asyncio.sleep(0.35)
            return "chon", " Đã chọn dòng gợi ý \"%s\"." % str(g.get("chu") or "")[:100]
    return "can_chon", ""


async def chon(p, i: int, muon: str, nc: dict, bam) -> tuple:
    """Chọn một mục trong danh sách: thẻ select, hoặc menu tự vẽ (bấm mở, tìm đúng dòng, bấm). (được chưa, câu báo). `bam(x, y, tên)` bấm chuột thật."""
    d = await p.js("(%s)(%d,%s)" % (JS_CHON, int(i), _j(muon))) or {}
    if not d.get("khong_phai"):
        if d.get("ok"):
            return True, ("Mục \"%s\" đã được chọn sẵn, không đổi gì." if d.get("san") else "Đã chọn \"%s\".") % d.get("chu", "")
        if d.get("nhieu"):
            return False, "LOI: \"%s\" khớp nhiều mục, em không đoán: %s. Gọi lại với đúng chữ của một mục." % (muon, "; ".join(d["nhieu"]))
        return False, "LOI: không có lựa chọn khớp \"%s\". Danh sách có %d mục: %s%s" % (muon, d.get("tong") or 0, "; ".join((d.get("co") or [])[:40]), "..." if (d.get("tong") or 0) > 40 else "")
    if giong(nc.get("gia_tri"), muon) and str(nc.get("gia_tri") or "").strip():
        return True, "Mục \"%s\" đã được chọn sẵn, không đổi gì." % str(nc["gia_tri"]).strip()[:80]
    g = await goi_y(p, i, 0.0, muon)
    if not g.get("ds"):
        await bam(nc["x"], nc["y"], "mở danh sách " + str(nc.get("nhan_o") or "")[:30])
        g = await goi_y(p, i, 1.8, muon)
    if not g.get("ds"):
        return False, "LOI: bấm vào ô nhưng không thấy danh sách nào xổ ra. Gọi op=look xem trang đang hiện gì."
    if not g.get("chon"):
        if g.get("nhieu"):
            return False, "LOI: \"%s\" khớp nhiều mục, em không đoán: %s. Bấm đúng dòng bằng op=click." % (muon, "; ".join(g["nhieu"])) + dong_goi_y(g)
        return False, "LOI: danh sách không có mục \"%s\"." % muon + dong_goi_y(g)
    v = await p.js("(%s)(%d,false)" % (JS_TOI, int(g["chon"]))) or {}
    if v.get("loi"):
        return False, "LOI: " + v["loi"]
    await bam(v["x"], v["y"], str(g.get("chu") or "")[:40])
    await asyncio.sleep(0.35)
    return True, "Đã chọn \"%s\"." % str(g.get("chu") or "")[:100]


# ---------------------------------------------------------------- đọc cả biểu mẫu thành chữ cho AI
_LOAI = {"checkbox": "ô tích", "radio": "chọn một", "switch": "công tắc", "file": "tải tệp lên", "date": "ngày", "time": "giờ", "number": "số", "tel": "điện thoại", "email": "email", "url": "đường dẫn",
         "password": "mật khẩu (anh tự nhập)", "search": "ô tìm"}


def loai_o(e: dict) -> str:
    if e.get("tag") == "select":
        return "danh sách chọn"
    x = _LOAI.get(e.get("kieu") or "") or _LOAI.get(e.get("vai") or "")
    if x:
        return x
    if e.get("vai") == "combobox" and e.get("tag") not in ("input", "textarea"):
        return "danh sách chọn (tự vẽ)"
    return ("ô nhập dài" if e.get("tag") == "textarea" or e.get("tag") not in ("input",) else "ô nhập") + (" có gợi ý xổ ra" if e.get("xo") else "")


def bieu_mau_chu(d: dict, chat: str, che=lambda s: s) -> str:
    dong = ["BIỂU MẪU trên \"%s\"%s | %s" % (str(d.get("title") or "")[:80], " (trong hộp thoại đang mở)" if d.get("hop") else "", str(d.get("url") or "")[:160])]
    if d.get("captcha"):
        dong.append("CÓ CAPTCHA: tới bước đó thì gọi op=wait_user cho anh giải.")
    if d.get("tieu"):
        dong.append("Tiêu đề: " + " > ".join(x[:90] for x in d["tieu"]))
    if d.get("chu"):
        dong.append("Chữ hướng dẫn trên trang:\n" + che(d["chu"])[:1300])
    dong.append("CÁC Ô (đọc hết, hiểu từng ô cần gì rồi mới điền; điền nhiều ô một lần bằng tisa_browser_do op=dien_bieu_mau):")
    nhom, thieu = None, []
    for e in d.get("o") or []:
        if e.get("nhom") and e["nhom"] != nhom:
            dong.append("— %s" % e["nhom"])
        nhom = e.get("nhom") or None
        so = doc_so(chat, {"host": _host(d.get("url")), "khoa": e.get("khoa")})
        s = "[%d] %s \"%s\"" % (e["i"], loai_o(e), che(e.get("nhan") or "(không có nhãn)"))
        if e.get("bat_buoc"):
            s += " *bắt buộc"
        if e.get("chon") is not None:
            s += " = ĐANG CHỌN" if e["chon"] else " = chưa chọn"
        elif str(e.get("gia_tri") or "").strip():
            s += " = \"%s\"" % che(str(e["gia_tri"]).strip()[:140])
            if so and giong(so["gt"], e["gia_tri"]) and not e.get("loi"):
                s += " (em đã điền, đúng: giữ nguyên)"
        elif e.get("kieu") != "file":
            s += " = (trống)"
            if e.get("bat_buoc"):
                thieu.append(e.get("nhan") or "[%d]" % e["i"])
        if e.get("goi_y"):
            s += " | gợi ý: " + che(e["goi_y"])
        if e.get("toi_da"):
            s += " | tối đa %d ký tự" % e["toi_da"]
        if e.get("lua_chon"):
            ds = e["lua_chon"]
            s += " | chọn trong: %s%s" % ("; ".join(x[:50] for x in ds[:30]), "... (%d mục)" % e.get("so_lua_chon", 0) if e.get("so_lua_chon", 0) > 30 else "")
        if e.get("tat"):
            s += " (đang mờ)"
        if e.get("chi_doc"):
            s += " (chỉ xem)"
        if e.get("loi"):
            s += " | TRANG BÁO LỖI: " + che(e["loi"])
        dong.append(s)
    if not d.get("o"):
        dong.append("(trang này không có ô nhập nào; xem trang bằng op=look)")
    if d.get("nut"):
        dong.append("NÚT: " + "; ".join("[%d] %s%s" % (x["i"], x["ten"], " (đang mờ)" if x.get("tat") else "") for x in d["nut"]))
    if thieu:
        dong.append("Còn trống mà bắt buộc: " + "; ".join(str(x)[:60] for x in thieu[:12]))
    return "\n".join(dong)


def _host(url) -> str:
    m = re.match(r"^[a-z]+://([^/?#]+)", str(url or ""), re.I)
    return m.group(1) if m else ""


def cac_o(a: dict) -> list:
    """Tham số cac_o của op=dien_bieu_mau: mảng {id, text | value | chon}, hoặc chuỗi JSON."""
    x = a.get("cac_o") or a.get("o") or []
    if isinstance(x, str):
        try:
            x = json.loads(x)
        except ValueError:
            return []
    if isinstance(x, dict):
        x = [dict(v, id=k) if isinstance(v, dict) else {"id": k, "text": v} for k, v in x.items()]
    return [y for y in x if isinstance(y, dict)][:40]
