/* TISA BOT Coach 1:1 | Khung Hỏi AI theo từng ô của sơ đồ (V3.85).
   Bấm một ô trên sơ đồ rồi mở Hỏi AI: AI đọc cả sơ đồ và nhánh từ mục tiêu gốc xuống ô đó nên trả lời đúng ngữ cảnh.
   Nút nhanh: Bẻ nhỏ mục tiêu (gợi ý ô con, tích chọn rồi thêm thẳng vào sơ đồ), Soát số, Gợi ý hệ thống.
   Câu trả lời lưu được vào ghi chú của ô (ghi chú có sẵn của bộ vẽ). Lịch sử hỏi lưu ở khóa mmai_<mã sơ đồ>, đồng bộ lên máy trung tâm. */
(function () {
  "use strict";
  var CFG = window.COACH_BOARD || {};
  var A = null, el = null, open = false, ro = false, busy = false, lastSig = "", tick = 0;
  var KIEU = { hoi: "Hỏi", be_nho: "Bẻ nhỏ mục tiêu", soat_so: "Soát số", he_thong: "Gợi ý hệ thống" };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var toast = function (m, k) { if (window.TisaUI && window.TisaUI.toast) window.TisaUI.toast(m, k || "ok"); };
  var by = function () { var n = CFG.nguoi || {}; return CFG.admin ? "Thầy" : (n.ten || "Học viên"); };

  function st() { return A && A.S ? A.S() : null; }
  function doc() { var s = st(); return s && s.doc; }
  function parents(d) { var P = {}; Object.keys(d.nodes || {}).forEach(function (id) { (d.nodes[id].ch || []).forEach(function (c) { P[c] = id; }); }); return P; }
  function plain(t) { return String(t || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); }
  function pathOf(d, id) { var P = parents(d), out = [], guard = 0; while (id && d.nodes[id] && guard++ < 40) { out.unshift(plain(d.nodes[id].t) || "(ô trống)"); id = P[id]; } return out; }
  function outline(d) {
    var P = parents(d), lines = [], seen = {};
    function walk(id, lv) { if (seen[id] || !d.nodes[id] || lines.length > 400) return; seen[id] = 1; var n = d.nodes[id]; lines.push(new Array(lv + 1).join("  ") + "- " + (plain(n.t) || "(trống)") + (n.note ? " [có ghi chú]" : "")); (n.ch || []).forEach(function (c) { walk(c, lv + 1); }); }
    walk(d.rootId, 0);
    Object.keys(d.nodes).forEach(function (id) { if (!P[id] && id !== d.rootId) walk(id, 0); });
    var s = lines.join("\n"); return s.length > 9000 ? s.slice(0, 9000) + "\n…" : s;
  }
  function aiKey(d) { return "mmai_" + d.id; }
  function hist(d, id) { var v = window.TisaStore.get(aiKey(d)); return (v && v.n && Array.isArray(v.n[id])) ? v.n[id] : []; }
  function saveHist(d, id, item) {
    if (ro) return;
    var cur = window.TisaStore.get(aiKey(d)); var v = cur && cur.n ? JSON.parse(JSON.stringify(cur)) : { n: {} };
    var arr = v.n[id] || (v.n[id] = []); arr.push(item); v.n[id] = arr.slice(-60);
    window.TisaStore.set(aiKey(d), v);
  }

  function md(s) {
    var h = esc(s).replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>");
    return h.split(/\n/).map(function (l) {
      var m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
      return m ? '<div class="cai-li">' + (/^\s*\d/.test(l) ? esc(l.match(/^\s*(\d+[.)])/)[1]) + " " : "• ") + m[1] + "</div>" : (l.trim() ? "<p>" + l + "</p>" : "");
    }).join("");
  }

  function build() {
    el = document.createElement("aside"); el.className = "cai"; el.hidden = true; el.setAttribute("aria-label", "Hỏi AI");
    el.innerHTML = '<div class="cai-head"><b>✨ Hỏi AI</b><span class="cai-sub">theo ô đang chọn</span><button type="button" class="cai-x" aria-label="Đóng">×</button></div>' +
      '<div class="cai-ctx"></div>' +
      '<div class="cai-quick"><button type="button" data-k="be_nho">Bẻ nhỏ mục tiêu</button><button type="button" data-k="soat_so">Soát số</button><button type="button" data-k="he_thong">Gợi ý hệ thống</button></div>' +
      '<div class="cai-list" aria-live="polite"></div>' +
      '<form class="cai-form"><textarea rows="2" placeholder="Hỏi về ô này, ví dụ: chi phí quảng cáo tối đa là bao nhiêu?"></textarea><button type="submit">Gửi</button></form>';
    document.querySelector(".bd-main").appendChild(el);
    el.querySelector(".cai-x").onclick = function () { toggle(false); };
    el.querySelectorAll(".cai-quick button").forEach(function (b) { b.onclick = function () { ask(b.dataset.k, ""); }; });
    var ta = el.querySelector("textarea");
    el.querySelector(".cai-form").onsubmit = function (e) { e.preventDefault(); var q = ta.value.trim(); if (!q) { ta.focus(); return; } ask("hoi", q); ta.value = ""; };
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); el.querySelector(".cai-form").requestSubmit(); } e.stopPropagation(); });
    ta.addEventListener("keyup", function (e) { e.stopPropagation(); });
    el.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
    el.addEventListener("wheel", function (e) { e.stopPropagation(); }, { passive: true });
    el.querySelector(".cai-list").addEventListener("click", onListClick);
  }

  function toggle(on) {
    open = on == null ? !open : !!on; el.hidden = !open;
    var b = document.getElementById("bd-ai"); if (b) b.setAttribute("aria-pressed", open ? "true" : "false");
    document.body.classList.toggle("cai-on", open);
    if (open) { var s0 = st(); if (s0 && s0.panelOpen && A.syncUI) { s0.panelOpen = false; A.syncUI(); } }
    if (open) { lastSig = ""; render(); var s = st(); if (s && !s.sel) toast("Bấm chọn một ô trên sơ đồ để hỏi AI về ô đó."); }
  }

  function sel() { var s = st(), d = s && s.doc; if (!d) return null; var id = s.sel && d.nodes[s.sel] ? s.sel : d.rootId; return { d: d, id: id, n: d.nodes[id], chosen: !!(s.sel && d.nodes[s.sel]) }; }

  function render() {
    if (!open || !el) return;
    var x = sel(); if (!x) return;
    var path = pathOf(x.d, x.id);
    el.querySelector(".cai-ctx").innerHTML = '<div class="cai-path">' + path.map(function (p, i) { return '<span class="' + (i === path.length - 1 ? "on" : "") + '">' + esc(p.length > 60 ? p.slice(0, 60) + "…" : p) + "</span>"; }).join('<i>›</i>') + "</div>" +
      (x.chosen ? "" : '<div class="cai-hint">Đang hỏi về mục tiêu gốc. Bấm một ô khác trên sơ đồ để hỏi riêng ô đó.</div>');
    var list = hist(x.d, x.id), box = el.querySelector(".cai-list");
    if (!list.length && !busy) box.innerHTML = '<div class="cai-empty"><b>Chưa hỏi gì ở ô này.</b><br>Gợi ý: bấm <b>Bẻ nhỏ mục tiêu</b> để AI chia ô này thành các mục tiêu phụ, hoặc <b>Soát số</b> để kiểm tra phép tính trên nhánh.</div>';
    else box.innerHTML = list.map(function (h, i) { return item(h, i); }).join("") + (busy ? '<div class="cai-wait"><span></span>AI đang nghĩ…</div>' : "");
    box.scrollTop = box.scrollHeight;
    el.querySelectorAll(".cai-quick button, .cai-form button, .cai-form textarea").forEach(function (b) { b.disabled = busy || ro; });
    if (ro) el.querySelector("textarea").placeholder = "Bảng đang ở chế độ chỉ xem.";
  }
  function item(h, i) {
    var head = (h.k && h.k !== "hoi" ? '<span class="cai-tag">' + esc(KIEU[h.k] || h.k) + "</span> " : "") + esc(h.q || "");
    var muc = Array.isArray(h.muc) && h.muc.length ? '<div class="cai-muc">' + h.muc.map(function (m, j) { return '<label><input type="checkbox" data-i="' + i + '" data-j="' + j + '" checked> ' + esc(m) + "</label>"; }).join("") +
      (ro ? "" : '<button type="button" class="cai-b" data-act="add" data-i="' + i + '">Thêm thành nhánh con</button>') + "</div>" : "";
    var t = new Date(h.t); var when = isFinite(t) ? t.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "";
    return '<div class="cai-it"><div class="cai-q">' + (head || esc(KIEU[h.k] || "")) + '<small>' + esc(h.by || "") + (when ? " · " + when : "") + "</small></div>" +
      (h.err ? '<div class="cai-err">' + esc(h.err) + "</div>" : (Array.isArray(h.muc) && h.muc.length ? "" : '<div class="cai-a">' + md(h.a) + "</div>") + muc +
      (ro || !h.a ? "" : '<div class="cai-acts"><button type="button" class="cai-b ghost" data-act="note" data-i="' + i + '">Lưu vào ghi chú</button><button type="button" class="cai-b ghost" data-act="copy" data-i="' + i + '">Chép</button></div>')) + "</div>";
  }

  function onListClick(e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var x = sel(); if (!x) return; var h = hist(x.d, x.id)[+b.dataset.i]; if (!h) return;
    if (b.dataset.act === "copy") { (navigator.clipboard ? navigator.clipboard.writeText(h.a || "") : Promise.reject()).then(function () { toast("Đã chép."); }, function () { toast("Không chép được.", "error"); }); return; }
    if (b.dataset.act === "note") {
      var txt = Array.isArray(h.muc) && h.muc.length ? h.muc.map(function (m) { return "- " + m; }).join("\n") : String(h.a || "");
      txt = txt.replace(/\*\*([^*\n]+)\*\*/g, "$1");
      A.pushUndo(); var n = x.d.nodes[x.id]; n.note = (n.note ? n.note.replace(/\s+$/, "") + "\n\n" : "") + "AI (" + (KIEU[h.k] || "Hỏi") + "): " + txt;
      A.refresh(); A.touch(); A.syncUI(); toast("Đã lưu vào ghi chú của ô. Bấm biểu tượng 📝 trên ô để xem."); return;
    }
    if (b.dataset.act === "add") {
      var picks = []; el.querySelectorAll('input[data-i="' + b.dataset.i + '"]').forEach(function (c) { if (c.checked) picks.push(h.muc[+c.dataset.j]); });
      if (!picks.length) { toast("Chưa tích mục nào.", "error"); return; }
      var N = x.d.nodes, P = N[x.id]; A.pushUndo();
      picks.forEach(function (t) { var id = A.newNodeId(); var n = { id: id, t: t, ch: [] }; if (x.id === x.d.rootId) { n.col = A.nextBranchColor(); n.sd = A.lighterSide(); } N[id] = n; P.ch.push(id); });
      delete P.cl; A.reindex(); A.refresh(); A.touch(); toast("Đã thêm " + picks.length + " nhánh con.");
    }
  }

  function ask(kieu, q) {
    if (busy || ro) return; var x = sel(); if (!x) return;
    var d = x.d, n = x.n, prev = hist(d, x.id).filter(function (h) { return h.a && !h.err; }).slice(-4).map(function (h) { return { q: h.q || KIEU[h.k], a: h.a }; });
    var body = { kieu: kieu, cau_hoi: q, nut: plain(n.t), duong: pathOf(d, x.id), ghi_chu: n.note || "", con: (n.ch || []).map(function (c) { return plain((d.nodes[c] || {}).t); }), so_do: outline(d), lich_su: prev };
    busy = true; render();
    var started = Date.now();
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "Máy trả về không đúng dạng (" + r.status + ")." }; }); })
      .then(function (j) {
        var it = { t: Date.now(), by: by(), k: kieu, q: q || "" };
        if (j.ok) { it.a = String(j.tra_loi || "").slice(0, 8000); if (Array.isArray(j.muc) && j.muc.length) it.muc = j.muc.slice(0, 10); }
        else it.err = j.error || "AI chưa trả lời được.";
        busy = false;
        if (it.err) { toast(it.err, "error"); var tmp = hist(d, x.id).concat([it]); renderTemp(tmp); return; }
        saveHist(d, x.id, it); lastSig = ""; render();
        if (Date.now() - started > 8000 && document.hidden) toast("AI đã trả lời ở ô " + plain(n.t).slice(0, 40));
      })
      .catch(function () { busy = false; toast("Mất kết nối, chưa hỏi được AI.", "error"); render(); });
  }
  function renderTemp(list) { var box = el.querySelector(".cai-list"); box.innerHTML = list.map(function (h, i) { return item(h, i); }).join(""); box.scrollTop = box.scrollHeight; el.querySelectorAll(".cai-quick button, .cai-form button, .cai-form textarea").forEach(function (b) { b.disabled = ro; }); }

  function watch() {
    var s = st(); if (!s || !open) return;
    var d = s.doc; var v = d ? window.TisaStore.get(aiKey(d)) : null;
    var sig = (d ? d.id : "") + "|" + (s.sel || "") + "|" + (v && v.n && s.sel && v.n[s.sel] ? v.n[s.sel].length : 0) + "|" + (d && s.sel && d.nodes[s.sel] ? plain(d.nodes[s.sel].t) : "") + "|" + busy;
    if (sig !== lastSig) { lastSig = sig; render(); }
  }

  window.CoachAI = {
    start: function (o) {
      A = window.MindMapApp && window.MindMapApp.coach; if (!A) return;
      ro = !!(o && o.readOnly); build();
      var b = document.getElementById("bd-ai"); if (b) { b.hidden = false; b.onclick = function () { toggle(); }; }
      clearInterval(tick); tick = setInterval(watch, 350);
      if (window.TisaStore.onChange) window.TisaStore.onChange(function (k) { if (String(k).indexOf("mmai_") === 0) lastSig = ""; });
      try { if (localStorage.getItem("coach-ai-open") === "1" && window.innerWidth > 900) toggle(true); } catch (e) { /* bỏ qua */ }
      window.addEventListener("beforeunload", function () { try { localStorage.setItem("coach-ai-open", open ? "1" : "0"); } catch (e) { /* bỏ qua */ } });
    }
  };
})();
