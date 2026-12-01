/* Hội thoại (Chatbot) V3.95: thẻ phân loại bấm nhanh dưới khung chat + mẫu tin nhắn lưu sẵn (trả lời nhanh bằng ký tự tắt)
   + Cài đặt hội thoại (quản lý thẻ, quản lý mẫu, nhập/xuất, tùy chọn). Giống cách làm của Pancake, cho chủ và nhân viên
   trả lời tin Messenger, Zalo... nhanh hơn.
   - Gõ "/" trong ô trả lời (vd /dc, /ck) hiện danh sách mẫu; ↑ ↓ chọn, Enter hoặc Tab chèn, Esc đóng. {ten} = tên khách.
   - Thanh thẻ: bấm một thẻ để gắn hoặc bỏ thẻ cho khách đang mở (dùng API thẻ sẵn có /conversations/{id}/tags).
   conversations.js gọi: thanhTheHtml(c), nutMauHtml(); và mở window.TISAConvHook = {conv, tags, setTag, taiThe}. */
(function () {
  "use strict";
  var vi = function () { return !(window.TISAI18n && window.TISAI18n.lang && window.TISAI18n.lang() === "en"); };
  var L = function (a, b) { return vi() ? a : b; };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var MAU = null, dangTai = null;
  var TUY = (function () { try { return JSON.parse(localStorage.getItem("tisa-inbox-tuy-chon") || "{}") || {}; } catch (e) { return {}; } })();
  function tuy(k, md) { return TUY[k] === undefined ? md : TUY[k]; }
  function datTuy(k, v) { TUY[k] = v; try { localStorage.setItem("tisa-inbox-tuy-chon", JSON.stringify(TUY)); } catch (e) { /* bỏ qua */ } }
  function hook() { return window.TISAConvHook || {}; }
  function mauToi() { return fetch("/conversations/quick-replies", { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (j) { MAU = (j && j.items) || []; return MAU; }); }
  function taiMau() { if (MAU) return Promise.resolve(MAU); if (!dangTai) dangTai = mauToi().catch(function () { MAU = []; return MAU; }); return dangTai; }
  function goi(url, opt) {
    return fetch(url, Object.assign({ credentials: "same-origin" }, opt || {})).then(function (r) { return r.json().catch(function () { return { ok: false, error: "Lỗi " + r.status }; }); });
  }
  function toast(t, loi) {
    var d = document.createElement("div"); d.className = "imt-toast" + (loi ? " loi" : ""); d.textContent = t; document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, loi ? 4500 : 2200);
  }
  function mauCua(g) { var F = window.TISAConvFilters; return F && F.tagColor ? F.tagColor(g.color) : (g.color || "gray"); }

  // ---------- thanh thẻ dưới khung chat ----------
  function thanhTheHtml(c) {
    if (!tuy("thanh_the", true)) return "";
    var tags = (hook().tags && hook().tags()) || [], on = {};
    ((c && c.tags) || []).forEach(function (g) { on[g.id] = true; });
    return '<div class="ib-thebar" role="toolbar" aria-label="' + esc(L("Thẻ phân loại khách", "Customer tags")) + '">' +
      (tags.length ? tags.map(function (g) {
        return '<button type="button" class="ib-thebtn' + (on[g.id] ? " on" : "") + '" data-c="' + esc(mauCua(g)) + '" data-the="' + g.id + '" aria-pressed="' + !!on[g.id] + '" title="' +
          esc((on[g.id] ? L("Bỏ thẻ ", "Remove tag ") : L("Gắn thẻ ", "Add tag ")) + g.name) + '">' + esc(g.name) + "</button>";
      }).join("") : '<span class="ib-the-rong">' + esc(L("Chưa có thẻ nào.", "No tags yet.")) + "</span>") +
      '<button type="button" class="ib-the-cfg" data-imt="cai-dat-the" title="' + esc(L("Quản lý thẻ phân loại", "Manage tags")) + '">⚙</button></div>';
  }
  function veLaiThanhThe() {
    var c = hook().conv && hook().conv(), bar = document.querySelector(".ht-thread .ib-thebar");
    if (!bar || !c) return;
    var tmp = document.createElement("div"); tmp.innerHTML = thanhTheHtml(c);
    if (tmp.firstChild) bar.replaceWith(tmp.firstChild);
  }
  function nutMauHtml() {
    return '<button type="button" class="s-btn-ghost ib-mau-btn" data-imt="mau" title="' + esc(L("Mẫu tin nhắn lưu sẵn (gõ / để chèn nhanh)", "Saved replies (type / to insert)")) +
      '" aria-label="' + esc(L("Mẫu tin nhắn", "Saved replies")) + '">⚡</button>';
  }

  // ---------- gợi ý mẫu khi gõ "/" ----------
  var GOI = { ta: null, list: [], i: 0, tu: -1, pop: null, cheDo: "" };
  function tenKhach() { var c = hook().conv && hook().conv(); return (c && (c.name || c.display_name || c.customer_name || c.title)) || ""; }
  function dien(nd) { return String(nd || "").replace(/\{ten\}/gi, tenKhach()); }
  function loc(q) {
    q = String(q || "").toLowerCase();
    return (MAU || []).filter(function (m) { return !q || m.tat.indexOf(q) === 0 || m.tat.indexOf(q) >= 0 || m.noi_dung.toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { var A = a.tat.indexOf(q) === 0 ? 0 : 1, B = b.tat.indexOf(q) === 0 ? 0 : 1; return A - B || (b.dung || 0) - (a.dung || 0) || (a.tat < b.tat ? -1 : 1); })
      .slice(0, 50);
  }
  function dongPop() { if (GOI.pop) GOI.pop.remove(); GOI.pop = null; GOI.list = []; GOI.tu = -1; GOI.cheDo = ""; }
  function vePop(ta) {
    if (!GOI.pop) { GOI.pop = document.createElement("div"); GOI.pop.className = "imt-pop"; GOI.pop.setAttribute("role", "listbox"); document.body.appendChild(GOI.pop); }
    var r = ta.getBoundingClientRect(), p = GOI.pop;
    p.style.left = Math.max(8, r.left) + "px"; p.style.width = Math.min(560, Math.max(320, r.width)) + "px"; p.style.bottom = (window.innerHeight - r.top + 8) + "px";
    p.innerHTML = (GOI.cheDo === "nut" ? '<input class="imt-tim" placeholder="' + esc(L("Tìm mẫu theo ký tự tắt hoặc nội dung…", "Search saved replies…")) + '">' : "") +
      '<div class="imt-ds">' + (GOI.list.length ? GOI.list.map(function (m, i) {
        return '<div class="imt-it' + (i === GOI.i ? " on" : "") + '" data-i="' + i + '" role="option"><b>/' + esc(m.tat) + "</b><span>" + esc(m.noi_dung.replace(/\s+/g, " ").slice(0, 140)) + "</span></div>";
      }).join("") : '<div class="imt-rong">' + esc((MAU || []).length ? L("Không có mẫu khớp.", "No match.") : L("Chưa có mẫu nào.", "No saved replies yet.")) + "</div>") + "</div>" +
      '<div class="imt-chan"><span>' + esc(L("↑ ↓ chọn · Enter chèn · Esc đóng", "↑ ↓ choose · Enter insert · Esc close")) + '</span><button type="button" data-imt="cai-dat-mau">' + esc(L("Quản lý mẫu", "Manage")) + "</button></div>";
    var tim = p.querySelector(".imt-tim");
    if (tim) { tim.value = GOI.q || ""; tim.oninput = function () { GOI.q = tim.value; GOI.list = loc(tim.value); GOI.i = 0; vePop(ta); var t2 = GOI.pop && GOI.pop.querySelector(".imt-tim"); if (t2) { t2.focus(); t2.setSelectionRange(t2.value.length, t2.value.length); } };
      tim.onkeydown = function (e) { phimPop(e, ta); }; }
    var on = p.querySelector(".imt-it.on"); if (on) on.scrollIntoView({ block: "nearest" });
  }
  function chen(ta, m) {
    if (!m) return;
    var v = ta.value, nd = dien(m.noi_dung);
    if (GOI.tu >= 0) { var cur = ta.selectionStart; ta.value = v.slice(0, GOI.tu) + nd + v.slice(cur); var pos = GOI.tu + nd.length; ta.setSelectionRange(pos, pos); }
    else { var s = ta.selectionStart || v.length; ta.value = v.slice(0, s) + nd + v.slice(ta.selectionEnd || s); ta.setSelectionRange(s + nd.length, s + nd.length); }
    ta.dispatchEvent(new Event("input", { bubbles: true }));
    dongPop(); ta.focus();
    goi("/conversations/quick-replies", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ da_dung: m.id }) });
    m.dung = (m.dung || 0) + 1;
  }
  function phimPop(e, ta) {
    if (!GOI.pop) return false;
    if (e.key === "ArrowDown") { GOI.i = Math.min(GOI.list.length - 1, GOI.i + 1); vePop(ta); }
    else if (e.key === "ArrowUp") { GOI.i = Math.max(0, GOI.i - 1); vePop(ta); }
    else if ((e.key === "Enter" && !e.shiftKey && !e.isComposing) || e.key === "Tab") { if (!GOI.list.length) return false; chen(ta, GOI.list[GOI.i]); }
    else if (e.key === "Escape") { dongPop(); ta.focus(); }
    else return false;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    return true;
  }
  function laOTraLoi(el) { return el && el.tagName === "TEXTAREA" && el.closest && el.closest(".ht-thread .ib-cin"); }
  document.addEventListener("keydown", function (e) { if (GOI.pop && GOI.ta && (e.target === GOI.ta)) phimPop(e, GOI.ta); }, true);
  document.addEventListener("input", function (e) {
    var ta = e.target;
    if (!laOTraLoi(ta) || !tuy("go_gach", true)) return;
    var truoc = ta.value.slice(0, ta.selectionStart), m = truoc.match(/(^|\s)\/([a-z0-9_-]*)$/i);
    if (!m) { if (GOI.cheDo === "go") dongPop(); return; }
    taiMau().then(function () {
      GOI.ta = ta; GOI.cheDo = "go"; GOI.tu = truoc.length - m[2].length - 1; GOI.list = loc(m[2]); GOI.i = 0;
      if (!GOI.list.length && !(MAU || []).length) { vePop(ta); return; }
      vePop(ta);
    });
  }, true);
  document.addEventListener("mousedown", function (e) {
    var it = e.target.closest && e.target.closest(".imt-pop .imt-it");
    if (it && GOI.ta) { e.preventDefault(); chen(GOI.ta, GOI.list[+it.dataset.i]); return; }
    if (GOI.pop && !(e.target.closest && e.target.closest(".imt-pop, .ib-mau-btn"))) dongPop();
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-imt], .ib-thebtn, .ib-cfgbtn");
    if (!b) return;
    if (b.classList.contains("ib-thebtn")) {
      var c = hook().conv && hook().conv(), id = parseInt(b.dataset.the, 10); if (!c || !hook().setTag) return;
      var on = !b.classList.contains("on"); b.classList.toggle("on", on); b.disabled = true;
      Promise.resolve(hook().setTag(c.id, id, on)).then(function () { veLaiThanhThe(); });
      return;
    }
    if (b.classList.contains("ib-cfgbtn")) { moCaiDat("the"); return; }
    var v = b.dataset.imt;
    if (v === "mau") {
      var ta = document.querySelector(".ht-thread .ib-cin textarea"); if (!ta) return;
      if (GOI.pop && GOI.cheDo === "nut") { dongPop(); return; }
      taiMau().then(function () { GOI.ta = ta; GOI.cheDo = "nut"; GOI.tu = -1; GOI.q = ""; GOI.list = loc(""); GOI.i = 0; vePop(ta); var t = GOI.pop.querySelector(".imt-tim"); if (t) t.focus(); });
    } else if (v === "cai-dat-the") moCaiDat("the");
    else if (v === "cai-dat-mau") { dongPop(); moCaiDat("mau"); }
  });

  // ---------- Cài đặt hội thoại ----------
  var CD = { tab: "the", sua: null, tim: "" };
  function moCaiDat(tab) {
    CD.tab = tab || CD.tab; CD.sua = null;
    var bg = document.querySelector(".imt-cd-nen");
    if (!bg) {
      bg = document.createElement("div"); bg.className = "imt-cd-nen";
      bg.innerHTML = '<div class="imt-cd" role="dialog" aria-modal="true" aria-label="' + esc(L("Cài đặt hội thoại", "Conversation settings")) + '"><div class="imt-cd-dau"><b>⚙ ' + esc(L("Cài đặt hội thoại", "Conversation settings")) +
        '</b><button type="button" class="imt-x" aria-label="' + esc(L("Đóng", "Close")) + '">×</button></div><div class="imt-tabs"></div><div class="imt-cd-than"></div></div>';
      document.body.appendChild(bg);
      bg.addEventListener("mousedown", function (e) { if (e.target === bg) dongCD(); });
      bg.querySelector(".imt-x").onclick = dongCD;
      bg.addEventListener("keydown", function (e) { if (e.key === "Escape") dongCD(); });
    }
    Promise.all([taiMau(), hook().taiThe ? hook().taiThe() : null]).then(veCD);
  }
  function dongCD() { var bg = document.querySelector(".imt-cd-nen"); if (bg) bg.remove(); veLaiThanhThe(); }
  function veCD() {
    var bg = document.querySelector(".imt-cd-nen"); if (!bg) return;
    var TAB = [["the", L("Thẻ phân loại", "Tags")], ["mau", L("Mẫu tin nhắn", "Saved replies")], ["tuy", L("Tùy chọn", "Options")]];
    bg.querySelector(".imt-tabs").innerHTML = TAB.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" class="' + (CD.tab === t[0] ? "on" : "") + '">' + esc(t[1]) + "</button>"; }).join("");
    bg.querySelector(".imt-tabs").onclick = function (e) { var b = e.target.closest("button"); if (b) { CD.tab = b.dataset.tab; CD.sua = null; veCD(); } };
    var than = bg.querySelector(".imt-cd-than");
    than.innerHTML = CD.tab === "the" ? veCDThe() : CD.tab === "mau" ? veCDMau() : veCDTuy();
    ganCD(than);
  }
  var MAU_THE = ["gray", "red", "orange", "yellow", "green", "teal", "blue", "purple", "pink"];
  function chonMau(ten, cur) { return '<select data-f="' + ten + '">' + MAU_THE.map(function (m) { return '<option value="' + m + '"' + (m === cur ? " selected" : "") + ">" + m + "</option>"; }).join("") + "</select>"; }
  function veCDThe() {
    var tags = (hook().tags && hook().tags()) || [];
    return '<p class="imt-goi">' + esc(L("Thẻ dùng để phân loại khách (Tiềm năng, Đã cọc, Chăm sóc lại...). Thẻ hiện ở danh sách hội thoại và trên thanh thẻ dưới khung chat; bấm một thẻ là gắn hoặc bỏ cho khách đang mở. Lọc theo thẻ ở nút lọc của danh sách.",
      "Tags sort customers (Potential, Deposit paid...). They show in the list and on the tag bar under the chat; click a tag to add or remove it.")) + "</p>" +
      '<div class="imt-them"><input data-f="ten" maxlength="40" placeholder="' + esc(L("Tên thẻ mới, ví dụ: TIỀM NĂNG", "New tag name")) + '">' + chonMau("mau", "green") +
      '<button type="button" class="imt-nut chinh" data-v="them-the">+ ' + esc(L("Thêm thẻ", "Add tag")) + "</button></div>" +
      '<div class="imt-bang">' + (tags.length ? tags.map(function (g) {
        return '<div class="imt-hang" data-id="' + g.id + '"><span class="ht-tag ht-tag-on" data-c="' + esc(mauCua(g)) + '"><span class="ht-tag-name">' + esc(g.name) + '</span></span>' +
          '<input data-f="ten" value="' + esc(g.name) + '" maxlength="40">' + chonMau("mau", g.color) + '<small>' + (g.count || 0) + " " + esc(L("khách", "chats")) + "</small>" +
          '<button type="button" class="imt-nut" data-v="luu-the">' + esc(L("Lưu", "Save")) + '</button><button type="button" class="imt-nut do" data-v="xoa-the">' + esc(L("Xóa", "Delete")) + "</button></div>";
      }).join("") : '<div class="imt-rong">' + esc(L("Chưa có thẻ nào.", "No tags yet.")) + "</div>") + "</div>";
  }
  function veCDMau() {
    var ds = (MAU || []).slice().sort(function (a, b) { return (a.tao || 0) - (b.tao || 0); }), q = CD.tim.toLowerCase();
    if (q) ds = ds.filter(function (m) { return m.tat.indexOf(q) >= 0 || m.noi_dung.toLowerCase().indexOf(q) >= 0; });
    var s = CD.sua;
    return '<p class="imt-goi">' + esc(L("Trong ô trả lời khách, gõ / rồi ký tự tắt (ví dụ /dc, /ck) để chèn tin soạn sẵn, hoặc bấm nút ⚡ cạnh ô trả lời. Viết {ten} để tự thay bằng tên khách.",
      "In the reply box type / then the shortcut (e.g. /dc) to insert a saved reply, or click ⚡. Write {ten} for the customer's name.")) + "</p>" +
      '<div class="imt-form"><div class="imt-form-h"><input data-f="tat" maxlength="30" placeholder="' + esc(L("Ký tự tắt, ví dụ: dc", "Shortcut, e.g. dc")) + '" value="' + esc(s ? s.tat : "") + '">' +
      '<span class="imt-goi" style="margin:0">' + esc(s && s.id ? L("Đang sửa mẫu /", "Editing /") + s.tat : L("Mẫu mới", "New reply")) + "</span></div>" +
      '<textarea data-f="noi_dung" rows="4" maxlength="4000" placeholder="' + esc(L("Nội dung tin nhắn, ví dụ: Dạ em chào {ten}, địa chỉ lớp học tại…", "Message text")) + '">' + esc(s ? s.noi_dung : "") + "</textarea>" +
      '<div class="imt-hd"><button type="button" class="imt-nut chinh" data-v="luu-mau">' + esc(s && s.id ? L("Lưu thay đổi", "Save") : "+ " + L("Thêm mẫu", "Add")) + "</button>" +
      (s ? '<button type="button" class="imt-nut" data-v="huy-mau">' + esc(L("Hủy", "Cancel")) + "</button>" : "") + "</div></div>" +
      '<div class="imt-cong"><input data-f="tim" placeholder="' + esc(L("Tìm mẫu…", "Search…")) + '" value="' + esc(CD.tim) + '"><span class="imt-sp"></span>' +
      '<button type="button" class="imt-nut" data-v="xuat">⬇ ' + esc(L("Xuất file", "Export")) + '</button><label class="imt-nut">⬆ ' + esc(L("Nhập file", "Import")) +
      '<input type="file" accept=".csv,.json,.txt" data-v="nhap" hidden></label></div>' +
      '<table class="imt-tb"><thead><tr><td>' + esc(L("STT", "#")) + "</td><td>" + esc(L("Ký tự tắt", "Shortcut")) + "</td><td>" + esc(L("Tin nhắn", "Message")) + "</td><td>" + esc(L("Đã dùng", "Used")) + "</td><td></td></tr></thead><tbody>" +
      (ds.length ? ds.map(function (m, i) {
        return '<tr data-id="' + esc(m.id) + '"><td>' + (i + 1) + "</td><td><b>/" + esc(m.tat) + "</b></td><td>" + esc(m.noi_dung.replace(/\s+/g, " ").slice(0, 160)) + "</td><td>" + (m.dung || 0) +
          '</td><td class="imt-hd"><button type="button" class="imt-nut" data-v="sua-mau">' + esc(L("Sửa", "Edit")) + '</button><button type="button" class="imt-nut do" data-v="xoa-mau">' + esc(L("Xóa", "Delete")) + "</button></td></tr>";
      }).join("") : '<tr><td colspan="5" class="imt-rong">' + esc(L("Chưa có mẫu nào. Thêm mẫu ở trên hoặc nhập file.", "No saved replies yet.")) + "</td></tr>") + "</tbody></table>";
  }
  function veCDTuy() {
    var o = function (k, md, ten, mo) { return '<label class="imt-tuy"><input type="checkbox" data-tuy="' + k + '"' + (tuy(k, md) ? " checked" : "") + "><span><b>" + esc(ten) + "</b><small>" + esc(mo) + "</small></span></label>"; };
    return o("thanh_the", true, L("Hiện thanh thẻ dưới khung chat", "Show the tag bar under the chat"), L("Bấm một thẻ là gắn hoặc bỏ cho khách đang mở.", "Click a tag to add or remove it.")) +
      o("go_gach", true, L("Gõ / để chèn mẫu tin nhắn", "Type / to insert saved replies"), L("Gõ / trong ô trả lời là hiện danh sách mẫu.", "Typing / in the reply box lists saved replies.")) +
      '<p class="imt-goi">' + esc(L("Tùy chọn lưu riêng trên trình duyệt này (mỗi nhân viên tự chỉnh trên máy của mình). Thẻ và mẫu tin nhắn dùng chung cho cả đội.", "Options are saved in this browser. Tags and saved replies are shared.")) + "</p>";
  }
  function ganCD(than) {
    than.querySelectorAll("[data-tuy]").forEach(function (cb) { cb.onchange = function () { datTuy(cb.dataset.tuy, cb.checked); veLaiThanhThe(); toast(L("Đã lưu tùy chọn.", "Saved.")); }; });
    var tim = than.querySelector('[data-f="tim"]');
    if (tim) tim.oninput = function () { CD.tim = tim.value; var pos = tim.selectionStart; veCD(); var t2 = document.querySelector('.imt-cd [data-f="tim"]'); if (t2) { t2.focus(); t2.setSelectionRange(pos, pos); } };
    var file = than.querySelector('input[type="file"]');
    if (file) file.onchange = function () { var f = file.files && file.files[0]; if (f) nhapFile(f); };
    than.onclick = function (e) {
      var b = e.target.closest("button[data-v]"); if (!b) return;
      var v = b.dataset.v, hang = b.closest("[data-id]"), id = hang && hang.dataset.id;
      if (v === "them-the") {
        var box = b.closest(".imt-them"), ten = box.querySelector('[data-f="ten"]').value.trim(); if (!ten) { toast(L("Nhập tên thẻ.", "Enter a name."), true); return; }
        var f = new FormData(); f.append("name", ten); f.append("color", box.querySelector('[data-f="mau"]').value);
        goi("/conversations/tags", { method: "POST", body: f }).then(xongThe);
      } else if (v === "luu-the") {
        var f2 = new FormData(); f2.append("name", hang.querySelector('[data-f="ten"]').value.trim()); f2.append("color", hang.querySelector('[data-f="mau"]').value);
        goi("/conversations/tags/" + id, { method: "POST", body: f2 }).then(xongThe);
      } else if (v === "xoa-the") {
        if (!confirm(L("Xóa thẻ này? Thẻ sẽ được gỡ khỏi mọi khách đang mang nó.", "Delete this tag? It comes off every chat."))) return;
        goi("/conversations/tags/" + id, { method: "DELETE" }).then(xongThe);
      } else if (v === "luu-mau") {
        var fm = b.closest(".imt-form");
        goi("/conversations/quick-replies", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: CD.sua && CD.sua.id || "", tat: fm.querySelector('[data-f="tat"]').value, noi_dung: fm.querySelector('[data-f="noi_dung"]').value }) })
          .then(function (j) { if (!j.ok) { toast(j.error || L("Chưa lưu được.", "Not saved."), true); return; } MAU = j.items; CD.sua = null; toast(L("Đã lưu mẫu.", "Saved.")); veCD(); });
      } else if (v === "huy-mau") { CD.sua = null; veCD(); }
      else if (v === "sua-mau") { CD.sua = (MAU || []).filter(function (m) { return m.id === id; })[0] || null; veCD(); var t = document.querySelector('.imt-cd [data-f="noi_dung"]'); if (t) t.focus(); }
      else if (v === "xoa-mau") {
        if (!confirm(L("Xóa mẫu này?", "Delete this saved reply?"))) return;
        goi("/conversations/quick-replies/" + encodeURIComponent(id), { method: "DELETE" }).then(function (j) { if (j.ok) { MAU = j.items; veCD(); } else toast(j.error, true); });
      } else if (v === "xuat") xuatFile();
    };
  }
  function xongThe(j) {
    if (!j || !j.ok) { toast((j && j.error) || L("Chưa làm được.", "Failed."), true); return; }
    Promise.resolve(hook().taiThe ? hook().taiThe() : null).then(function () { veCD(); veLaiThanhThe(); });
    toast(L("Đã lưu thẻ.", "Saved."));
  }
  function q(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
  function xuatFile() {
    var csv = "﻿ky_tu_tat,tin_nhan\n" + (MAU || []).map(function (m) { return q(m.tat) + "," + q(m.noi_dung); }).join("\n") + "\n";
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = "mau-tin-nhan.csv";
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  function docCsv(t) { // CSV 2 cột (ký tự tắt, tin nhắn), có ngoặc kép và xuống dòng trong ô
    var ra = [], o = "", dong = [], i = 0, trong = false; t = t.replace(/^﻿/, "");
    for (; i < t.length; i++) {
      var ch = t[i];
      if (trong) { if (ch === '"' && t[i + 1] === '"') { o += '"'; i++; } else if (ch === '"') trong = false; else o += ch; }
      else if (ch === '"') trong = true; else if (ch === ",") { dong.push(o); o = ""; } else if (ch === "\n" || ch === "\r") { if (ch === "\r" && t[i + 1] === "\n") i++; dong.push(o); ra.push(dong); dong = []; o = ""; }
      else o += ch;
    }
    if (o || dong.length) { dong.push(o); ra.push(dong); }
    return ra.filter(function (d) { return d.length >= 2 && d[0].trim(); }).filter(function (d, k) { return !(k === 0 && /ky_tu_tat|shortcut|ký tự/i.test(d[0])); }).map(function (d) { return { tat: d[0], noi_dung: d.slice(1).join(",") }; });
  }
  function nhapFile(f) {
    var r = new FileReader();
    r.onload = function () {
      var t = String(r.result || ""), ds;
      try { ds = /^\s*[\[{]/.test(t) ? JSON.parse(t) : docCsv(t); } catch (e) { toast(L("File không đọc được.", "Could not read the file."), true); return; }
      if (ds && !Array.isArray(ds)) ds = ds.items || [];
      var deLen = confirm(L("Nhập " + ds.length + " mẫu. Mẫu trùng ký tự tắt: bấm OK để GHI ĐÈ, Hủy để GIỮ mẫu cũ.", "Import " + ds.length + " replies. OK overwrites same shortcuts, Cancel keeps old ones."));
      goi("/conversations/quick-replies", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nhap: ds, de_len: deLen }) }).then(function (j) {
        if (!j.ok) { toast(j.error || L("Chưa nhập được.", "Import failed."), true); return; }
        MAU = j.items; toast(L("Đã nhập: thêm " + j.them + ", sửa " + j.sua + (j.loi.length ? ", lỗi " + j.loi.length : ""), "Imported")); veCD();
      });
    };
    r.readAsText(f, "utf-8");
  }

  // CSS riêng của phần này
  var css = document.createElement("style");
  css.textContent = [
    ".ib-thebar{display:flex;flex-wrap:wrap;gap:4px;padding:6px 8px 2px;align-items:center}",
    ".ib-thebtn{border:1px solid transparent;border-radius:6px;padding:4px 10px;font-size:12px;font-weight:600;cursor:pointer;background:var(--tag-bg,#eef0f4);color:var(--tag-fg,#444);line-height:1.35;flex:1 1 auto;max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".ib-thebtn.on{background:var(--tag-fg,#444);color:#fff;font-weight:800}",
    ".ib-thebtn.on::before{content:'✓ '}",
    ".ib-thebtn:hover{filter:brightness(.96)}",
    ".ib-thebtn[data-c=gray]{--tag-bg:#e9ebef;--tag-fg:#4b5160}.ib-thebtn[data-c=red]{--tag-bg:#fde2e2;--tag-fg:#b42323}.ib-thebtn[data-c=orange]{--tag-bg:#ffe6d2;--tag-fg:#b5541b}",
    ".ib-thebtn[data-c=yellow]{--tag-bg:#fff1bf;--tag-fg:#8a6200}.ib-thebtn[data-c=green]{--tag-bg:#d9f2e2;--tag-fg:#1d7a45}.ib-thebtn[data-c=teal]{--tag-bg:#d3f1ee;--tag-fg:#11746b}",
    ".ib-thebtn[data-c=blue]{--tag-bg:#dbe8ff;--tag-fg:#2457b8}.ib-thebtn[data-c=purple]{--tag-bg:#ebe1ff;--tag-fg:#6334c9}.ib-thebtn[data-c=pink]{--tag-bg:#fde0f0;--tag-fg:#b02a74}",
    ".ib-the-rong{font-size:12px;color:#888}.ib-the-cfg{border:0;background:none;cursor:pointer;font-size:14px;color:#888;margin-left:2px}",
    ".ib-mau-btn{font-size:16px;min-width:36px}",
    ".ib-cfgbtn{border:1px solid var(--line,#e5e7eb);background:var(--surface,#fff);border-radius:10px;width:38px;height:38px;cursor:pointer;margin-left:6px;font-size:16px;flex:0 0 auto}",
    ".imt-pop{position:fixed;z-index:9999;background:#fff;border:1px solid #e3e6ee;border-radius:12px;box-shadow:0 12px 34px rgba(20,20,50,.18);max-height:360px;display:flex;flex-direction:column;overflow:hidden;color:#222}",
    ".imt-pop .imt-tim{margin:8px;border:1px solid #dde;border-radius:8px;padding:7px 9px;font:inherit}",
    ".imt-ds{overflow-y:auto}.imt-it{display:flex;gap:10px;padding:8px 12px;cursor:pointer;font-size:13.5px;align-items:baseline}",
    ".imt-it b{flex:0 0 auto;color:#4b2fb5;min-width:56px}.imt-it span{color:#444;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".imt-it.on,.imt-it:hover{background:#f3efff}.imt-rong{padding:12px;color:#888;font-size:13px}",
    ".imt-chan{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-top:1px solid #eee;font-size:11.5px;color:#888}",
    ".imt-chan button{border:0;background:none;color:#4b2fb5;font-weight:700;cursor:pointer}",
    ".imt-cd-nen{position:fixed;inset:0;z-index:9998;background:rgba(20,20,40,.35);display:grid;place-items:center;padding:16px}",
    ".imt-cd{background:#fff;color:#222;border-radius:16px;width:min(860px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.25)}",
    ".imt-cd-dau{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid #eee;font-size:16px}",
    ".imt-x{border:0;background:none;font-size:22px;cursor:pointer;color:#888}",
    ".imt-tabs{display:flex;gap:4px;padding:10px 18px 0}.imt-tabs button{border:0;background:#f3f4f8;border-radius:9px 9px 0 0;padding:8px 14px;font-weight:600;cursor:pointer;color:#555}",
    ".imt-tabs button.on{background:#ece6ff;color:#4b2fb5}",
    ".imt-cd-than{padding:14px 18px 18px;overflow-y:auto;border-top:1px solid #eee}",
    ".imt-goi{font-size:13px;color:#666;margin:0 0 10px}",
    ".imt-them,.imt-cong,.imt-hang{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px}",
    ".imt-cd input,.imt-cd select,.imt-cd textarea{border:1px solid #dde;border-radius:8px;padding:7px 9px;font:inherit;background:#fff;color:#222}",
    ".imt-them input{flex:1;min-width:180px}.imt-hang input{flex:1;min-width:140px}.imt-hang small{color:#888;min-width:60px}",
    ".imt-hang{padding:6px 0;border-top:1px dashed #eee}",
    ".imt-nut{border:1px solid #dcd6f5;background:#fff;color:#4b2fb5;border-radius:8px;padding:6px 11px;font-weight:600;cursor:pointer;font-size:13px;white-space:nowrap}",
    ".imt-nut.chinh{background:#6d4ce8;border-color:#6d4ce8;color:#fff}.imt-nut.do{color:#c0392b;border-color:#f1c9c9}",
    ".imt-form{border:1px solid #ece8fb;border-radius:12px;padding:10px;margin-bottom:12px;background:#faf9ff}",
    ".imt-form-h{display:flex;gap:10px;align-items:center;margin-bottom:6px}.imt-form textarea{width:100%;box-sizing:border-box;resize:vertical}",
    ".imt-hd{display:flex;gap:6px;margin-top:6px}.imt-sp{flex:1}.imt-cong input{min-width:200px}",
    ".imt-tb{width:100%;border-collapse:collapse;font-size:13px}.imt-tb td{padding:7px 6px;border-top:1px solid #f0f0f4;vertical-align:top}",
    ".imt-tb thead td{font-weight:700;color:#666;border-top:0}.imt-tb td:nth-child(3){overflow-wrap:anywhere}",
    ".imt-tuy{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px dashed #eee;cursor:pointer}.imt-tuy b{display:block}.imt-tuy small{color:#777}",
    ".imt-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:10000;background:#201a3a;color:#fff;padding:9px 16px;border-radius:12px;font-size:13.5px}",
    ".imt-toast.loi{background:#d64545}",
    "[data-theme=dark] .imt-cd,[data-theme=dark] .imt-pop{background:#1f1f2b;color:#eee;border-color:#333}",
    "[data-theme=dark] .imt-cd input,[data-theme=dark] .imt-cd select,[data-theme=dark] .imt-cd textarea,[data-theme=dark] .imt-nut{background:#2a2a38;color:#eee;border-color:#444}",
    "[data-theme=dark] .imt-form{background:#262634;border-color:#3a3a4a}[data-theme=dark] .imt-it span{color:#ccc}[data-theme=dark] .imt-it.on{background:#33304d}"
  ].join("\n");
  document.head.appendChild(css);

  window.TISAMauThe = { thanhTheHtml: thanhTheHtml, nutMauHtml: nutMauHtml, moCaiDat: moCaiDat, veLaiThanhThe: veLaiThanhThe, taiMau: function () { MAU = null; dangTai = null; return taiMau(); } };
})();
