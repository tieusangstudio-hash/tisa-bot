/* TISA BOT Coach 1:1 (V3.85) lấy từ Bảng chung Coach 1:1 của hocvientisa.com; thêm khóa mmai_<id> (lịch sử Hỏi AI theo ô)
   và bản sao trên máy học viên (banSao: máy trung tâm chưa kết nối thì mở bản lưu gần nhất ở chế độ chỉ xem).
   Coach 1:1 | Bảng sơ đồ chung: kho dữ liệu thay cho TisaStore của công cụ sơ đồ (tool.hocvientisa.com).
   Cùng giao diện get / set / del / keys / onChange như bản gốc nên bộ vẽ sơ đồ chạy nguyên, chỉ khác nơi lưu:
   - Mỗi học viên có MỘT bảng trên máy chủ (D1). Học viên và giảng viên cùng mở là cùng một bảng.
   - Gần thời gian thực: hỏi máy chủ 1,5 giây một lần (chậm lại khi tab ẩn hoặc không ai thao tác).
   - Hai người sửa cùng lúc: máy chủ báo xung đột, trình duyệt gộp 3 bên (BoardCore.mergeDoc) rồi ghi lại, không ai mất chữ.
   - Ảnh nặng chỉ tải khi sơ đồ cần. Bảng ở trạng thái "chỉ xem" (hết thời gian học) thì không ghi gì lên máy chủ.
   Cấu hình: window.COACH_BOARD = { base: "/api/coach/board" | "/api/admin/coach/students/<id>/board", scope: "<chuỗi riêng>" } */
(function () {
  "use strict";
  var C = window.BoardCore;
  var CFG = window.COACH_BOARD || {};
  var BASE = String(CFG.base || "");
  var KEY_RE = /^[A-Za-z0-9_-]{1,150}$/;
  var LOCAL_ONLY = { mm_last: 1 };            // nhớ sơ đồ đang mở: của riêng từng người, không đồng bộ
  var recs = new Map();                        // khóa -> {v, str, raw, seq, dirty, ver}
  var listeners = new Set(), stateFns = new Set(), peerFns = new Set();
  var banSao = false, since = 0, readOnly = false, student = "", role = "", state = "loading", peerOnline = false;
  var pushTimer = 0, pushing = false, pollTimer = 0, pollBusy = false, started = false, stopped = false;
  var lastActivity = Date.now(), lastPing = 0, imgQ = new Set(), imgBusy = false, retryAt = 0, errN = 0;
  var conflictN = Object.create(null);

  function valid(k) { return typeof k === "string" && KEY_RE.test(k); }
  function parse(s) { if (s === null || s === undefined) return null; try { return JSON.parse(s); } catch (e) { return null; } }
  function setState(s) { if (s === state) return; state = s; stateFns.forEach(function (f) { try { f(s); } catch (e) { console.error(e); } }); }
  function fire(k) { listeners.forEach(function (f) { try { f(k); } catch (e) { console.error(e); } }); }
  function rec(k) { var r = recs.get(k); if (!r) { r = { v: null, str: null, raw: null, seq: 0, dirty: false, ver: 0 }; recs.set(k, r); } return r; }
  function dirtyCount() { var n = 0; recs.forEach(function (r) { if (r.dirty) n++; }); return n; }

  /* ---------- gọi máy chủ ---------- */
  function api(path, method, body, keepalive) {
    var o = { method: method || "GET", credentials: "same-origin", headers: {}, cache: "no-store" };
    if (body !== undefined) { o.headers["Content-Type"] = "application/json"; o.body = JSON.stringify(body); }
    if (keepalive) o.keepalive = true;
    return fetch(BASE + "/" + path, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }

  /* ---------- gộp khi hai người cùng sửa ---------- */
  function mergeValue(k, base, local, remote) {
    if (local === null || local === undefined) return null;                    // mình xóa thì xóa
    if (remote === null || remote === undefined) return local;                 // bên kia xóa nhưng mình đang sửa: giữ bản của mình
    if (k === "mm_index") return C.mergeById(base, local, remote, "updated");
    if (k === "mm_folders") return C.mergeById(base, local, remote, "u");
    if (k.indexOf("mmimg_") === 0) return local;
    if (k.indexOf("mmai_") === 0) return mergeAi(base, local, remote);
    return C.mergeDoc(base, local, remote);
  }

  /* Lịch sử Hỏi AI: {n: {mãÔ: [{t, by, q, a}]}}. Gộp hai bên theo từng lượt hỏi (t + by), không ai mất câu hỏi. */
  function mergeAi(base, local, remote) {
    var out = { n: {} }, all = [local, remote];
    all.forEach(function (v) {
      var n = v && v.n; if (!n || typeof n !== "object") return;
      Object.keys(n).forEach(function (id) {
        var arr = Array.isArray(n[id]) ? n[id] : [], cur = out.n[id] || (out.n[id] = []);
        arr.forEach(function (x) { if (!x || !x.t) return; var key = x.t + "|" + (x.by || ""); if (!cur.some(function (y) { return y.t + "|" + (y.by || "") === key; })) cur.push(x); });
      });
    });
    /* lượt bên mình đã xóa thì bỏ: có trong base, không còn trong local */
    var bn = base && base.n || {}, ln = local && local.n || {};
    Object.keys(out.n).forEach(function (id) {
      var bk = (bn[id] || []).map(function (y) { return y.t + "|" + (y.by || ""); });
      var lk = (ln[id] || []).map(function (y) { return y.t + "|" + (y.by || ""); });
      out.n[id] = out.n[id].filter(function (y) { var key = y.t + "|" + (y.by || ""); return !(bk.indexOf(key) >= 0 && lk.indexOf(key) < 0); })
        .sort(function (a, b) { return a.t - b.t; }).slice(-60);
      if (!out.n[id].length) delete out.n[id];
    });
    return out;
  }

  /* ---------- giao diện kho (giống TisaStore) ---------- */
  function get(k) {
    var r = recs.get(k); if (!r || r.v === null) return null;
    if (r.v === undefined) { wantImg(k); return null; }
    if (r.inc === undefined) r.inc = r.str;          // lần đầu bộ vẽ đọc khóa này: mốc "bộ vẽ đã thấy"
    return r.v;
  }
  function set(k, v) {
    if (!valid(k)) return;
    var r = rec(k); r.v = v; r.ver++;
    if (LOCAL_ONLY[k]) { try { localStorage.setItem("coachboard:" + (CFG.scope || "") + ":" + k, JSON.stringify(v)); } catch (e) { /* bộ nhớ có thể bị chặn */ } return; }
    if (readOnly) return;
    var str = JSON.stringify(v), mine = str;
    /* Bộ vẽ không nhận bản mới của người kia khi đang gõ hoặc đang sửa dở, nên bản nó ghi có thể thiếu phần người kia vừa thêm.
       Gộp 3 bên với mốc r.inc (bản bộ vẽ đã thấy lần trước) để không ghi đè mất phần của người kia. */
    /* V4.24: chỉ gộp khi bản trên máy chủ có phần của NGƯỜI KHÁC (r.khac). Trước đây bản lưu của chính mình còn đang gửi
       (r.raw chưa kịp mới) cũng bị coi là "người kia đổi", nên nhánh vừa thêm bị xóa và chữ vừa gõ bị mất khi mạng chậm. */
    if (r.khac && r.inc !== undefined && r.inc !== null && r.raw !== null && r.raw !== undefined && k.indexOf("mmimg_") !== 0 && !sameEssence(k, r.inc, r.raw)) {
      var merged = mergeValue(k, parse(r.inc), v, parse(r.raw));
      if (merged !== null && merged !== undefined) {
        v = merged; r.v = v; str = JSON.stringify(v);
        if (!sameEssence(k, mine, str)) setTimeout(function () { fire(k); }, 450);   // cho bộ vẽ nạp phần vừa gộp khi nó rảnh
      }
    }
    r.inc = mine; r.khac = false;
    if (r.raw !== null && r.raw !== undefined && sameEssence(k, r.raw, str)) { r.str = str; return; }   // chỉ đổi khung nhìn: không đồng bộ
    r.str = str; r.dirty = true; schedulePush(250);
  }
  function del(k) {
    var r = recs.get(k); if (!r) return;
    if (LOCAL_ONLY[k]) { r.v = null; try { localStorage.removeItem("coachboard:" + (CFG.scope || "") + ":" + k); } catch (e) { /* bỏ qua */ } return; }
    if (readOnly) return;
    if (r.seq === 0 && r.raw === null) { recs.delete(k); return; }               // chưa từng lên máy chủ
    r.v = null; r.str = null; r.dirty = true; r.ver++; schedulePush(250);
  }
  function keys(prefix) { prefix = prefix || ""; var o = []; recs.forEach(function (r, k) { if (r.v !== null && k.indexOf(prefix) === 0) o.push(k); }); return o; }
  function onChange(fn) { listeners.add(fn); return function () { listeners.delete(fn); }; }
  function sameEssence(k, a, b) { if (a === b) return true; try { return C.eq(C.essence(k, JSON.parse(a)), C.essence(k, JSON.parse(b))); } catch (e) { return false; } }

  /* ---------- ghi lên máy chủ ---------- */
  function schedulePush(ms) { if (pushTimer) return; pushTimer = setTimeout(function () { pushTimer = 0; push(false); }, ms); }
  function order(k) { return k.indexOf("mmimg_") === 0 ? 0 : k === "mm_index" ? 2 : k === "mm_folders" ? 3 : 1; }
  function push(keepalive) {
    if (pushing || readOnly || stopped) return Promise.resolve();
    if (retryAt > Date.now() && !keepalive) { schedulePush(Math.max(300, retryAt - Date.now())); return Promise.resolve(); }
    var list = [], total = 0;
    recs.forEach(function (r, k) { if (r.dirty && !LOCAL_ONLY[k]) list.push([k, r]); });
    if (!list.length) { if (state === "saving") setState("saved"); return Promise.resolve(); }
    list.sort(function (a, b) { return order(a[0]) - order(b[0]); });
    var items = [], sent = [];
    for (var i = 0; i < list.length && items.length < 10; i++) {
      var k = list[i][0], r = list[i][1], n = r.str === null ? 0 : r.str.length;
      if (items.length && total + n > 1200000) break;
      if (keepalive && total + n > 60000) break;
      total += n; items.push({ k: k, v: r.str, base: r.seq }); sent.push({ k: k, ver: r.ver, str: r.str });
      r.gui = (r.gui || []).concat([r.str]).slice(-6);                            // nhớ bản mình đã gửi: máy chủ dội lại thì không coi là của người khác
    }
    pushing = true; setState("saving");
    return api("put", "POST", { items: items }, keepalive).then(function (res) {
      pushing = false;
      if (res._status === 403 && res.readOnly) { goReadOnly(); return; }
      if (res._status === 401) { setState("auth"); stopped = true; return; }
      if (!res.ok) { errN++; retryAt = Date.now() + Math.min(15000, 1500 * errN); setState(res._status === 0 ? "offline" : "error"); schedulePush(2000); return; }
      errN = 0; retryAt = 0;
      var rej = {}; (res.rejected || []).forEach(function (x) { rej[x.k] = x.why; });
      (res.applied || []).forEach(function (a) {
        var s = sent.filter(function (x) { return x.k === a.k; })[0], r = recs.get(a.k); if (!r || !s) return;
        r.seq = a.seq; r.raw = s.str; if (r.ver === s.ver) r.dirty = false; delete conflictN[a.k];
      });
      (res.conflicts || []).forEach(function (c) {
        var r = recs.get(c.k); if (!r) return;
        conflictN[c.k] = (conflictN[c.k] || 0) + 1;
        var base = parse(r.raw), remote = parse(c.v), local = r.v === undefined ? null : r.v;
        var merged = mergeValue(c.k, base, local, remote);
        r.seq = c.seq; r.raw = c.v; r.khac = true; r.v = merged; r.str = merged === null ? null : JSON.stringify(merged); r.ver++;
        r.dirty = !(r.str === c.v || (r.str !== null && c.v !== null && sameEssence(c.k, c.v, r.str)));
        if (conflictN[c.k] > 12) r.dirty = false;                                   // tránh vòng lặp vô hạn nếu hai bên cứ ghi đè nhau
        fire(c.k);
      });
      Object.keys(rej).forEach(function (k) {
        var r = recs.get(k); if (r) { r.dirty = false; }
        if (window.TisaUI && window.TisaUI.toast) window.TisaUI.toast(rej[k] === "quá lớn" ? "Có phần quá nặng để lưu (thường là ảnh lớn). Hãy dùng ảnh nhỏ hơn." : "Có một phần không lưu được (" + rej[k] + ").", "error", 5000);
      });
      if (dirtyCount()) schedulePush(60); else setState("saved");
    }).catch(function () { pushing = false; errN++; retryAt = Date.now() + Math.min(15000, 1500 * errN); setState("offline"); schedulePush(2500); });
  }

  /* ---------- nhận thay đổi từ người kia ---------- */
  function applyItems(items) {
    (items || []).forEach(function (it) {
      var k = it.k; if (!valid(k) || LOCAL_ONLY[k]) return;
      var r = recs.get(k); if (r && it.seq <= r.seq) return;                       // bản của chính mình dội lại
      r = rec(k);
      if (it.img) { r.seq = it.seq; r.v = undefined; r.str = null; r.raw = null; r.dirty = false; if (r.want) wantImg(k); return; }
      if (r.gui && it.v !== undefined && r.gui.indexOf(it.v) >= 0) { r.seq = it.seq; r.raw = it.v; return; }   // bản của mình về trước khi máy chủ trả lời lệnh ghi
      var remote = parse(it.v); r.khac = true;
      if (!r.dirty) { r.v = remote; r.str = it.v === undefined ? null : it.v; r.raw = r.str; r.seq = it.seq; fire(k); return; }
      var merged = mergeValue(k, parse(r.raw), r.v, remote);
      r.raw = it.v === undefined ? null : it.v; r.seq = it.seq; r.v = merged; r.str = merged === null ? null : JSON.stringify(merged); r.ver++;
      fire(k); schedulePush(60);
    });
  }
  function goReadOnly() {
    readOnly = true; pushTimer && clearTimeout(pushTimer); pushTimer = 0;
    recs.forEach(function (r) { r.dirty = false; }); setState("readonly");
  }

  /* ---------- ảnh: tải khi cần ---------- */
  function wantImg(k) { var r = rec(k); r.want = true; imgQ.add(k); if (!imgBusy) setTimeout(fetchImgs, 30); }
  function fetchImgs() {
    if (imgBusy || !imgQ.size || stopped) return; imgBusy = true;
    var ks = Array.from(imgQ).slice(0, 8); ks.forEach(function (k) { imgQ.delete(k); });
    api("get?keys=" + encodeURIComponent(ks.join(",")), "GET").then(function (j) {
      imgBusy = false;
      var got = {};
      (j.items || []).forEach(function (x) { got[x.k] = 1; var r = rec(x.k); if (r.v !== undefined && r.v !== null) return; r.v = parse(x.v); r.raw = x.v; r.str = x.v; r.seq = Math.max(r.seq, x.seq || 0); r.want = false; fire(x.k); });
      ks.forEach(function (k) { if (!got[k]) { var r = recs.get(k); if (r) { r.want = false; if (r.v === undefined) r.v = null; } } });
      if (imgQ.size) setTimeout(fetchImgs, 30);
    }).catch(function () { imgBusy = false; ks.forEach(function (k) { imgQ.add(k); }); setTimeout(fetchImgs, 4000); });
  }

  /* ---------- hỏi máy chủ định kỳ ---------- */
  function visible() { return !document.hidden; }
  function nextDelay() {
    if (!visible()) return 10000;
    var idle = Date.now() - lastActivity;
    return idle < 30000 ? 1500 : idle < 180000 ? 3000 : 6000;
  }
  function poll() {
    if (pollBusy || stopped) return Promise.resolve();
    pollBusy = true;
    var ping = visible() && Date.now() - lastPing > 5000;
    return api("sync?since=" + since + (ping ? "&ping=1" : ""), "GET").then(function (j) {
      pollBusy = false;
      if (j._status === 401) { setState("auth"); stopped = true; return j; }
      if (!j.ok) { if (state !== "saving") setState(j._status === 0 ? "offline" : "error"); return j; }
      if (ping) lastPing = Date.now();
      if (j.banSao) banSao = true;
      if (j.readOnly && !readOnly) goReadOnly();
      student = j.student || student; role = j.role || role;
      applyItems(j.items); since = Math.max(since, j.seq || 0);
      var online = false;
      if (j.peerSeen) { var age = Date.parse(j.now) - Date.parse(j.peerSeen); online = isFinite(age) && age < 16000; }
      if (online !== peerOnline) { peerOnline = online; peerFns.forEach(function (f) { try { f(online); } catch (e) { console.error(e); } }); }
      if (state === "offline" || state === "error" || state === "loading") setState(readOnly ? "readonly" : dirtyCount() ? "saving" : "saved");
      return j;
    }).catch(function () { pollBusy = false; if (state !== "saving") setState("offline"); return { ok: false, _status: 0 }; });
  }
  function loop() {
    if (stopped) return;
    clearTimeout(pollTimer);
    pollTimer = setTimeout(function () { poll().then(function (j) { if (j && j.more) { setTimeout(loop, 0); return; } loop(); }); }, nextDelay());
  }

  /* ---------- khởi động: tải toàn bộ bảng rồi mới cho bộ vẽ chạy ---------- */
  function start() {
    if (started) return Promise.resolve();
    started = true; stopped = false; bindLifecycle();
    try { var last = localStorage.getItem("coachboard:" + (CFG.scope || "") + ":mm_last"); if (last) { var r = rec("mm_last"); r.v = JSON.parse(last); } } catch (e) { /* bỏ qua */ }
    function step() {
      return poll().then(function (j) {
        if (!j || !j.ok) { started = false; var e = new Error((j && j.error) || "Không tải được bảng."); e.status = j ? j._status : 0; throw e; }
        if (j.more) return step();
        setState(readOnly ? "readonly" : "saved");
        loop();
      });
    }
    return step();
  }
  var bound = false;
  function bindLifecycle() {
    if (bound) return; bound = true;
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (ev) { window.addEventListener(ev, function () { lastActivity = Date.now(); }, { passive: true, capture: true }); });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { if (dirtyCount()) push(true); }
      else { lastActivity = Date.now(); clearTimeout(pollTimer); poll().then(loop); }
    });
    window.addEventListener("pagehide", function () { if (dirtyCount()) push(true); });
    window.addEventListener("online", function () { retryAt = 0; clearTimeout(pollTimer); poll().then(loop); if (dirtyCount()) schedulePush(100); });
    window.addEventListener("beforeunload", function (e) { if (!readOnly && dirtyCount() && !stopped) { e.preventDefault(); e.returnValue = "Còn thay đổi chưa lưu lên bảng chung. Bạn có chắc muốn rời trang?"; return e.returnValue; } });
  }
  function flush() { clearTimeout(pushTimer); pushTimer = 0; return push(false); }
  function hasDocs() { var n = 0; recs.forEach(function (r, k) { if (r.v !== null && /^mm_/.test(k) && k !== "mm_last" && k !== "mm_index" && k !== "mm_folders") n++; }); return n > 0; }

  window.TisaBoard = {
    start: start, bindLifecycle: bindLifecycle, flush: flush, hasDocs: hasDocs,
    onState: function (f) { stateFns.add(f); f(state); return function () { stateFns.delete(f); }; },
    onPeer: function (f) { peerFns.add(f); f(peerOnline); return function () { peerFns.delete(f); }; },
    info: function () { return { banSao: banSao, readOnly: readOnly, student: student, role: role, state: state, dirty: dirtyCount(), since: since }; },
    refresh: function () { clearTimeout(pollTimer); return poll().then(loop); }
  };
  window.TisaStore = { valid: valid, get: get, set: set, del: del, keys: keys, onChange: onChange, clear: function () {}, isCloud: function () { return true; } };
})();
