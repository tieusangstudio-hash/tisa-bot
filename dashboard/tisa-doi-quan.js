/* tisa-doi-quan.js - các trang của Đội Quân AI (/doiquanagent) mở ngay trong khung TISA BOT.
   Thanh menu TISA BOT là menu duy nhất: "Giao dự án" ở khối trên cùng, nhóm "Đội Quân AI" (Văn phòng, Tiến độ, Kết quả,
   Đội ngũ, Cài đặt đội), "Nạp kiến thức" và "Kho tư liệu" trong nhóm Bộ não. Mỗi mục là một `launch` (tisa-icons.js)
   gọi TISADoiQuan.mo(trang, mục). Bảng giữ nguyên trạng thái khi qua lại các trang khác; menu riêng của bảng bị ẩn
   (tisa-doi-quan-nhung.js). Bảng báo lại khi tự chuyển trang để menu tô đúng mục, và nhờ mở chat Cộng Sự khi cần. */
(function () {
  "use strict";
  var HASH = "#doiquan";
  var khung = null, iframe = null, khac = null, hop = null, dangMo = false;

  function nav() { try { return window.Alpine && Alpine.store("nav"); } catch (e) { return null; } }
  // Trang của bảng -> mục trên thanh menu (để tô sáng).
  function mucCua(trang) {
    var t = String(trang || ""), M = window.TISA_DQ_MUC || {}, goc = t.split("/")[0];
    return M[t] || M[goc] || "";
  }

  function dung() {
    if (khung) return;
    khung = document.createElement("div");
    khung.id = "tisaDoiQuanKhung";
    khung.className = "tisa-dq-khung";
    khung.hidden = true;
    iframe = document.createElement("iframe");
    iframe.title = "Đội Quân AI";
    iframe.setAttribute("allow", "microphone; clipboard-write; autoplay; fullscreen");
    khung.appendChild(iframe); lapKhung(iframe); iframe.__an = true;
    // Khung thứ hai cho trang riêng của TISA (Tài khoản nhân viên): bảng vẫn giữ trạng thái khi qua lại.
    khac = chung = khungMoi();
    document.body.appendChild(khung);
  }
  function khungMoi() {
    var f = document.createElement("iframe");
    f.title = "TISA BOT";
    f.hidden = true;
    f.setAttribute("allow", "microphone; clipboard-write; autoplay; fullscreen");   // V3.04: trang Quảng Cáo, Hồ sơ... cần ghi âm
    khung.appendChild(f); lapKhung(f); f.__an = true;
    return f;
  }
  function lapKhung(f) {
    f.addEventListener("load", function () {
      // Điện thoại: mic bấm trong Coach, Hồ sơ... cũng phải báo để cuộc họp đang ghi nhường micro (tisa-mic-chung.js).
      try { if (window.TISAMicChung) TISAMicChung.canh(f.contentWindow); } catch (e) {}
      canhTrang(f);
    });
  }

  /* (23/12/2026, chủ: "tải trang chậm") Các trang hay qua lại được GIỮ nguyên khi chuyển menu, bấm lại là hiện ngay, chữ đang gõ và chỗ đang xem còn nguyên.
     Trang đang giữ mà bị che thì coi như ẩn (document.hidden = true) nên tự nghỉ hỏi máy chủ; hiện lại thì trang nhận sự kiện "tisa-khung-hien" để lấy số mới.
     Trang bị che mà còn bật micro hoặc đang phát tiếng thì bỏ luôn như trước, không để nghe hay nói ngầm. Các trang ít dùng khác vẫn tải mới mỗi lần mở. */
  var GIU = { "/tisa-hoi-nhom/": 1, "/tisa-quang-cao/": 1, "/tisa-coach/": 1, "/tisa-web/": 1, "/tisa-nhieu-may/": 1 }, kho = {}, chung = null, lanDau = true;
  function goc(url) { return String(url || "").split(/[?#]/)[0]; }
  function canhTrang(f) {
    try {
      var w = f.contentWindow, d = w.document; if (d.__tisaCanh || w.location.origin !== location.origin) return;
      d.__tisaCanh = true;      // cửa sổ trống ban đầu có thể được dùng lại cho trang thật, nên phần "ẩn" gắn theo từng tài liệu
      Object.defineProperty(d, "hidden", { configurable: true, get: function () { return !!f.__an || document.hidden; } });
      Object.defineProperty(d, "visibilityState", { configurable: true, get: function () { return f.__an || document.hidden ? "hidden" : "visible"; } });
      if (w.__tisaCanh) return;
      var T = w.__tisaCanh = { mic: new Set(), phat: new Set() };
      [w.SpeechRecognition, w.webkitSpeechRecognition].forEach(function (SR) {
        var p = SR && SR.prototype; if (!p || !p.start || p.start.__canh) return; var g = p.start;
        p.start = function () { var r = this; T.mic.add(r); r.addEventListener("end", function () { T.mic.delete(r); }, { once: true }); return g.apply(r, arguments); }; p.start.__canh = true;
      });
      var md = w.navigator.mediaDevices, gu = md && md.getUserMedia;
      if (gu) { w.__tisaMdGiu = md; md.getUserMedia = function (c) { return gu.call(md, c).then(function (l) { l.getTracks().forEach(function (t) { T.mic.add(t); }); return l; }); }; }
      var pp = w.HTMLMediaElement.prototype, pl = pp.play; pp.play = function () { T.phat.add(this); return pl.apply(this, arguments); };
    } catch (e) {}
  }
  function conTieng(f) {
    try {
      var T = f.contentWindow.__tisaCanh, co = false; if (!T) return false;
      T.mic.forEach(function (x) { if (x.readyState === undefined || x.readyState === "live") co = true; });
      T.phat.forEach(function (x) { if (!x.paused && !x.ended && !x.muted) co = true; });
      return co;
    } catch (e) { return false; }
  }
  function dangBan(f) { try { return !!(f.contentWindow.TISATay && f.contentWindow.TISATay.dang()); } catch (e) { return false; } }      // em Hân đang bấm dở trên trang Hội nhóm
  function boKhung(f) { Object.keys(kho).forEach(function (k) { if (kho[k] === f) delete kho[k]; }); if (f !== chung) f.remove(); else f.removeAttribute("src"); }
  function che(f, an) {
    if (!f || !!f.__an === an) return;
    f.__an = an;
    if (!f.getAttribute("src")) return;
    try { var w = f.contentWindow; canhTrang(f); w.dispatchEvent(new w.CustomEvent(an ? "tisa-khung-an" : "tisa-khung-hien", { detail: { giay: f.__luc ? (Date.now() - f.__luc) / 1000 : 0 } })); w.document.dispatchEvent(new w.Event("visibilitychange")); } catch (e) {}
    f.__luc = Date.now();
    if (!an) return;
    if (f !== iframe && f !== chung) setTimeout(function () { if (f.__an && conTieng(f) && !dangBan(f)) boKhung(f); }, 500);
  }
  function cheHet(tru) { [iframe, chung].concat(Object.keys(kho).map(function (k) { return kho[k]; })).forEach(function (f) { if (f) { if (f !== tru && f !== iframe) f.hidden = true; che(f, f !== tru); } }); }
  function khungCho(url) {
    var p = goc(url), f = GIU[p] ? kho[p] : chung;
    if (!GIU[p]) return f;
    if (!f) {
      f = kho[p] = khungMoi(); f.__luc = Date.now();
      var tran = window.matchMedia && matchMedia("(max-width: 860px)").matches ? 2 : Object.keys(GIU).length, ds = Object.keys(kho).filter(function (k) { return k !== p && !dangBan(kho[k]); }).sort(function (a, b) { return (kho[a].__luc || 0) - (kho[b].__luc || 0); });
      while (Object.keys(kho).length > tran && ds.length) boKhung(kho[ds.shift()]);
    }
    return f;
  }
  // Khung thứ ba chỉ dành cho Ghi chú cuộc họp: đang ghi âm mà mở trang khác thì khung này ẩn đi chứ không bị thay, nên
  // vẫn ghi tiếp (trang tự hiện viên "Đang ghi" trên thanh đầu trang). Hai khung kia đổi trang là mất trang cũ.
  function dungHop() {
    if (hop) return hop;
    hop = document.createElement("iframe");
    hop.title = "Ghi chú cuộc họp";
    hop.hidden = true;
    hop.setAttribute("allow", "microphone; display-capture; screen-wake-lock; clipboard-write; autoplay");
    khung.appendChild(hop);
    return hop;
  }
  // TISA BOT bị tải lại giữa lúc đang ghi cuộc họp (bấm F5, cập nhật bản mới, trình duyệt tự nạp lại) thì khung ghi mất theo.
  // Dựng lại khung ở nền ngay lúc mở trang: trang Cuộc họp tự ghi tiếp, hoặc hiện viên "Cuộc họp ghi dở" cho người bấm.
  function dungLaiHop() {
    try {
      if (!sessionStorage.getItem("tisa-hop-tab") && !localStorage.getItem("tisa-hop-dang-ghi") && !localStorage.getItem("tisa-hop-cho-ket")) return;
      dung(); if (!dungHop().getAttribute("src")) hop.src = "/tisa-cuoc-hop/";
    } catch (e) {}
  }
  if (document.body) dungLaiHop(); else document.addEventListener("DOMContentLoaded", dungLaiHop);

  // Đặt trang đang mở của TISA BOT là mục dq-... : thanh menu tự tô đúng mục, và bất kỳ lần chuyển trang nào khác của
  // TISA BOT (thanh menu, thông báo, linh vật, liên kết trong chat) đều đổi giá trị này nên khung tự đóng (xem theoDoi).
  function datMuc(muc) {
    var s = nav();
    if (!s || !muc) return;
    s.active = muc;
    // Mở thẳng bằng đường dẫn thì nhóm chứa mục chưa bung: bung đúng nhóm đó.
    try {
      var g = (s.groups || []).filter(function (x) { return !x.ghim && x.items.some(function (it) { return it.id === muc; }); })[0];
      if (g) s.openGroup = g.label;
    } catch (e) {}
  }

  function mo(trang, muc) {
    dung();
    trang = trang || "ban-lam-viec";
    var dich = "#" + trang;
    if (!iframe.src) iframe.src = "/doiquanagent/?nhung=1" + dich;
    else {
      try { if (iframe.contentWindow.location.hash !== dich) iframe.contentWindow.location.hash = dich; }
      catch (e) { iframe.src = "/doiquanagent/?nhung=1" + dich; }
    }
    dangMo = true;
    khung.hidden = false;
    iframe.hidden = false;
    cheHet(iframe);
    if (hop) hop.hidden = true;
    document.body.classList.add("tisa-dq-mo");
    // Điện thoại: đóng ngăn kéo menu vừa bấm.
    document.body.classList.remove("nav-open");
    var nen = document.getElementById("navBackdrop"); if (nen) nen.hidden = true;
    datMuc(muc || mucCua(trang));
    var h = HASH + "/" + trang;
    if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
  }

  // Mở một trang riêng của TISA (không phải bảng) trong cùng khung, ví dụ /tisa-nv/.
  // V4.08: tải lại trang (F5) khi đang ở trang riêng (Coach 1:1, Quảng Cáo...) thì mở lại đúng trang đó, đúng chỗ đang xem
  // bên trong: địa chỉ ghi #p=<mục> (console.js mở lại mục khi tải), chỗ đang xem trong khung lưu ở sessionStorage của tab.
  var KHOA_TRANG = "tisa.trang.trong", KHOA_HAY = "tisa.trang.hay";
  function trongKhac() { try { var l = khac.contentWindow.location; return l.origin === location.origin ? l.pathname + l.search + l.hash : ""; } catch (e) { return ""; } }
  function luuTrong() { if (!dangMo || !khac || khac.hidden) return; var u = trongKhac(); if (u) try { sessionStorage.setItem(KHOA_TRANG, JSON.stringify({ muc: mucTrang, url: u })); } catch (e) {} }
  window.addEventListener("pagehide", luuTrong);
  var mucTrang = "", activeLucMo = null;
  function ghiActive() { try { activeLucMo = String(nav().active || ""); } catch (e) { activeLucMo = null; } }
  function moTrang(url, muc) {
    dung();
    var laHop = muc === "dq-cuoc-hop";
    luuTrong();
    if (laHop) { if (!dungHop().getAttribute("src")) hop.src = url; }
    else {
      khac = khungCho(url);
      if (GIU[goc(url)]) try { localStorage.setItem(KHOA_HAY, JSON.stringify({ u: goc(url), t: Date.now() })); } catch (e) {}
      if (lanDau) { // lần mở đầu của tab: trang trước khi tải lại đang ở đâu thì vào đúng chỗ đó
        lanDau = false;
        try { var c = JSON.parse(sessionStorage.getItem(KHOA_TRANG) || "null"); if (c && c.muc === muc && String(c.url || "").indexOf(url) === 0) url = c.url; } catch (e) {}
      }
      datTrang(khac, url);
    }
    mucTrang = muc || "";
    dangMo = true;
    khung.hidden = false;
    iframe.hidden = true;
    cheHet(laHop ? null : khac);
    khac.hidden = laHop;
    if (hop) hop.hidden = !laHop;
    document.body.classList.add("tisa-dq-mo");
    document.body.classList.remove("nav-open");
    var nen = document.getElementById("navBackdrop"); if (nen) nen.hidden = true;
    datMuc(muc);
    ghiActive();               // sau datMuc: mục vừa tô (vd Hỏi nhanh của nhân viên) không làm khung tự đóng
    var h = muc ? "#p=" + muc : "";
    if (location.hash !== h) history.replaceState(null, "", location.pathname + location.search + h);
  }

  function datTrang(f, url) {
    var cu = f.getAttribute("src") || "", neo = url.indexOf("#") >= 0 ? url.slice(url.indexOf("#")) : "";
    if (cu === url) return;
    if (cu && GIU[goc(url)] && cu.split("#")[0] === url.split("#")[0]) {      // trang đang giữ sẵn: chỉ đổi mục bên trong khi nơi gọi có chỉ rõ
      if (neo) try { f.contentWindow.location.hash = neo; } catch (e) { f.src = url; }
      return;
    }
    f.src = url;
  }

  function dong() {
    if (!dangMo) return;
    luuTrong();
    dangMo = false;
    cheHet(null);
    activeLucMo = null;
    khung.hidden = true;
    document.body.classList.remove("tisa-dq-mo");
    if (mucTrang && location.hash === "#p=" + mucTrang) history.replaceState(null, "", location.pathname + location.search);
    mucTrang = "";
    if (location.hash.indexOf(HASH) === 0) history.replaceState(null, "", location.pathname + location.search);
  }

  function moTrangDq(trang) { mo(trang, mucCua(trang) || "dq-du-an"); }
  window.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !e.data || !e.data.tisaDoiQuan) return;
    var d = e.data, s = nav();
    // V4.08: chỉ nghe bảng khi bảng đang hiện; bảng nạp ngầm sau trang riêng (Coach, Quảng Cáo) không kéo menu về Giao dự án
    if (d.tisaDoiQuan === "trang") {            // bảng tự chuyển trang (nút "Làm ngay", liên kết trong bảng)
      if (dangMo && iframe && !iframe.hidden && e.source === iframe.contentWindow) { datMuc(mucCua(d.trang)); history.replaceState(null, "", location.pathname + location.search + HASH + "/" + d.trang); }
      return;
    }
    if (d.tisaDoiQuan === "mo-chat") {
      dong();
      var slug = String(d.slug || "");
      if (slug && window.TISAOpenCongSu && window.TISAOpenCongSu("agent:" + slug)) return;
      if (s) s.go("workspace");
      return;
    }
    if (d.tisaDoiQuan === "soan" && s) {       // trang con (Quản lý web) soạn sẵn yêu cầu vào ô Hỏi nhanh, chủ xem rồi bấm gửi
      dong();
      s.go("chat");
      var chu = String(d.text || "").slice(0, 4000);
      setTimeout(function () {
        var o = document.getElementById("chatInput");
        if (!o) return;
        o.value = chu;
        o.dispatchEvent(new Event("input", { bubbles: true }));
        o.focus();
      }, 250);
      return;
    }
    if (d.tisaDoiQuan === "mo-trang" && s) {   // trang bảng đã chuyển sang TISA BOT (Bộ não)
      dong();
      s.go(String(d.trang || "home"));
    }
  });

  function theoHash() {
    var h = location.hash || "";
    if (h === HASH || h.indexOf(HASH + "/") === 0) mo(h.slice(HASH.length + 1) || "ban-lam-viec");
  }
  window.addEventListener("hashchange", theoHash);
  // Chờ Alpine dựng thanh menu rồi mới mở theo địa chỉ (để tô đúng mục).
  var lan = 0;
  (function cho() {
    if ((nav() && document.querySelector(".rail .rail-item")) || lan++ > 60) { theoHash(); return; }
    setTimeout(cho, 100);
  })();
  // Nạp ngầm bảng (ẩn) sau vài giây trên máy tính: số "Cần anh" ở thanh menu đúng ngay, và bấm vào mở tức thì. Điện thoại không nạp trước cho nhẹ.
  (function tienTai() {
    if (window.matchMedia && window.matchMedia("(max-width: 860px)").matches) return;
    setTimeout(function () {
      try { dung(); if (!iframe.getAttribute("src")) iframe.src = "/doiquanagent/?nhung=1#ban-lam-viec"; } catch (e) {}
    }, 3500);
    // Trang riêng hay mở nhất gần đây (Hội nhóm, Quảng Cáo...): nạp sẵn lúc máy rảnh, bấm lần đầu cũng hiện ngay.
    setTimeout(function () {
      (window.requestIdleCallback || setTimeout)(function () {
        try { var c = JSON.parse(localStorage.getItem(KHOA_HAY) || "null"); if (document.hidden || !c || !GIU[c.u] || kho[c.u] || Date.now() - c.t > 7 * 864e5) return; dung(); datTrang(khungCho(c.u), c.u); } catch (e) {}
      });
    }, 6500);
  })();
  // TISA BOT chuyển sang trang của nó (giá trị active không còn là dq-...): đóng khung bảng.
  (function theoDoi() {
    if (!(window.Alpine && Alpine.effect && nav())) { setTimeout(theoDoi, 200); return; }
    Alpine.effect(function () {
      var a = String(nav().active || "");
      // V4.21: chỉ đóng khi trang của TISA BOT ĐỔI sau lúc mở khung. Nhân viên vào thẳng Hỏi nhanh (mở khung trước khi
      // bộ theo dõi này dựng xong) thì lần chạy đầu không được đóng khung vừa mở.
      if (dangMo && a.indexOf("dq-") !== 0 && a !== activeLucMo) dong();
    });
  })();

  // Trang Quảng Cáo (và các trang riêng khác) nhờ trợ lý hoặc mở trang Kết nối: nhận tin nhắn từ khung con cùng nguồn.
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (e.origin !== location.origin || !d || typeof d !== "object") return;
    if (d.tisa === "hoi-tro-ly" && typeof d.text === "string") {
      dong();
      try { nav().go("chat"); } catch (x) {}
      var lan = 0;
      (function dien() {
        var o = document.getElementById("chatInput");
        if (o && o.offsetParent !== null) {
          o.value = d.text.slice(0, 6000);
          o.dispatchEvent(new Event("input", { bubbles: true }));
          o.focus();
        } else if (lan++ < 400) setTimeout(dien, 250);
      })();
    } else if (d.tisa === "mo-doi-quan") {
      try { moTrangDq(String(d.trang || "tien-do")); } catch (x) {}
    } else if (d.tisa === "mo-ket-noi") {
      dong();
      try { nav().go("mcp"); } catch (x) {}
    }
  });

  window.TISADoiQuan = { mo: mo, moTrang: moTrang, dong: dong, khung: function () { return iframe; } };
})();

/* Khung Giao dự án + Đội Quân AI trên thanh menu (V2.75, chủ chọn Mẫu 4A ngày 10/11/2026).
   Nút "+ Giao" mở Bàn làm việc và đặt con trỏ vào ô giao việc. 3 ô số đếm việc trên Bảng giao việc theo đúng cách trang
   Tiến độ chia cột: Đang làm (chưa xong, chưa chờ duyệt), Chờ duyệt, Đã xong; bấm vào mở trang Tiến độ.
   Bảng không bật hoặc không đọc được thì ẩn hàng số, phần còn lại vẫn dùng bình thường. */
(function () {
  "use strict";
  var dangDoc = false;

  function moBang(trang, muc) {
    if (window.TISADoiQuan) window.TISADoiQuan.mo(trang, muc);
  }

  function datConTro() {
    var lan = 0;
    (function thu() {
      var f = window.TISADoiQuan && window.TISADoiQuan.khung && window.TISADoiQuan.khung();
      var o = null;
      try { o = f && f.contentDocument && f.contentDocument.getElementById("demo-input"); } catch (e) {}
      if (o && o.offsetParent !== null) { try { o.focus(); o.scrollIntoView({ block: "center" }); } catch (e) {} return; }
      if (lan++ < 40) setTimeout(thu, 150);
    })();
  }

  function giao() { moBang("ban-lam-viec", "dq-du-an"); datConTro(); }
  function xem(k) {
    if (k === "dang") moBang("ket-qua/bang", "dq-ket-qua");
    else if (k === "xong") moBang("ket-qua", "dq-ket-qua");
    else moBang("ban-lam-viec", "dq-du-an");
  }

  function dem(docs) {
    var c = { dang: 0, duyet: 0, xong: 0 };
    (docs || []).forEach(function (d) {
      var s = String((d && (d.status || (d.data && d.data.status))) || "");
      if (s === "xong") c.xong++;
      else if (s === "duyet") c.duyet++;
      else c.dang++;
    });
    return c;
  }

  // Số "Cần anh" trên mục menu: bảng báo số chính xác (cùng cách đếm với trang Cần anh); chưa có thì tạm lấy số việc chờ duyệt.
  // 23/11 (chủ): hai số riêng. Kết quả = số việc CHỜ ANH DUYỆT (đếm theo việc, mọi ngày, khớp ô "Chờ anh duyệt" trong Kết quả);
  // Giao dự án = việc anh phải làm + việc bị kẹt. Bảng cũ chỉ báo canAnh (tổng) thì không gắn gì cho Giao dự án.
  var boDem = null, soHien = null, soLam = null;
  function ganDem(muc, n) {
    var b = document.querySelector('.rail-item[data-page="' + muc + '"]');
    if (!b) return;
    if (n > 0) b.setAttribute("data-dem", n > 99 ? "99+" : String(n)); else b.removeAttribute("data-dem");
  }
  function datDem(n, lam) {
    soHien = n;
    if (lam !== undefined) soLam = lam;
    ganDem("dq-ket-qua", n);
    ganDem("dq-du-an", 0);     // 23/11 (chủ): nút Giao dự án không hiện số, chỉ Kết quả báo
  }
  window.addEventListener("message", function (e) {
    var d = e.data;
    if (e.origin !== location.origin || !d || d.tisaDoiQuan !== "dem") return;
    if (d.duyetViec === undefined) return;     // bảng cũ chỉ báo tổng: bỏ qua để số không nhảy qua lại
    boDem = Number(d.duyetViec) || 0;
    datDem(boDem, Number(d.lam) || 0);
  });
  setInterval(function () { if (soHien !== null) datDem(soHien, soLam === null ? undefined : soLam); }, 2500);   // menu dựng lại thì gắn số lại
  function ve(c) { if (c && boDem === null) datDem(c.duyet); }

  function doc() {
    if (dangDoc || document.hidden || !document.getElementById("tisaKhungGiao")) return;
    dangDoc = true;
    fetch("/doiquanagent/api/db/tasks", { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { ve(dem(j && j.docs)); })
      .catch(function () { ve(null); })
      .then(function () { dangDoc = false; });
  }

  // Thu gọn 5 mục Đội Quân AI (mẫu 1): nhớ trong trình duyệt này, mở lại vẫn giữ.
  var KHOA_GON = "tisa_khung_giao_gon";
  function apGon(gon) {
    var k = document.getElementById("tisaKhungGiao"), t = document.getElementById("tkgThanh");
    if (!k) return;
    k.classList.toggle("thu-gon", !!gon);
    if (t) t.setAttribute("aria-expanded", gon ? "false" : "true");
  }
  function thuGon() {
    var k = document.getElementById("tisaKhungGiao");
    var gon = !(k && k.classList.contains("thu-gon"));
    apGon(gon);
    try { localStorage.setItem(KHOA_GON, gon ? "1" : "0"); } catch (e) {}
  }
  (function choKhung() {
    if (!document.getElementById("tisaKhungGiao")) { setTimeout(choKhung, 150); return; }
    var gon = false;
    try { gon = localStorage.getItem(KHOA_GON) === "1"; } catch (e) {}
    apGon(gon);
  })();

  setInterval(function () { doc(); }, 60000);
  window.TISAKhungGiao = { giao: giao, xem: xem, doc: doc, dem: dem, thuGon: thuGon };
  var lan = 0;
  (function cho() {
    if (document.getElementById("tisaKhungGiao")) { doc(); return; }
    if (lan++ < 80) setTimeout(cho, 150);
  })();
  setInterval(doc, 45000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) doc(); });
  // Bảng vừa đổi trang hoặc vừa giao xong việc: đếm lại sau một nhịp.
  window.addEventListener("message", function (e) {
    if (e.origin === location.origin && e.data && e.data.tisaDoiQuan) setTimeout(doc, 1500);
  });
})();

/* Thanh nhắc khi máy này vừa nhận dữ liệu từ máy cũ và đang CHẠY THỬ: hướng người dùng thử cho kỹ rồi mới chuyển tên miền. */
(function () {
  "use strict";
  function ve(d) {
    var cu = document.getElementById("tisaThuBanner");
    if (!d || d.giai_doan === "xong" || d.tai_khoan) { if (cu) cu.remove(); return; }   // tai_khoan: máy phụ của tài khoản TISA, không phải chạy thử
    try { if (sessionStorage.getItem("tisa-thu-an") === d.giai_doan) return; } catch (e) {}
    if (cu) return;
    var b = document.createElement("div"); b.id = "tisaThuBanner"; b.setAttribute("role", "status");
    b.style.cssText = "position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9000;max-width:min(720px,94vw);display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 14px;border-radius:14px;background:#4c1d95;color:#fff;font:600 14px/1.4 system-ui,sans-serif;box-shadow:0 14px 40px -12px rgba(0,0,0,.5)";
    b.innerHTML = '<span>🧪 Máy này đang <b>chạy thử</b> sau khi chuyển. Máy cũ vẫn chạy bình thường, chưa chuyển tên miền.</span>' +
      '<button type="button" id="tisaThuMo" style="border:0;border-radius:10px;padding:7px 12px;font-weight:800;cursor:pointer;background:#fbbf24;color:#1f1300">Xem hướng dẫn thử</button>' +
      '<button type="button" id="tisaThuDong" aria-label="Ẩn" style="border:0;background:transparent;color:#fff;font-size:16px;cursor:pointer">✕</button>';
    document.body.appendChild(b);
    document.getElementById("tisaThuMo").onclick = function () { b.remove(); if (window.TISADoiQuan) window.TISADoiQuan.moTrang("/tisa-chuyen-may/", "dq-chuyen-may"); };
    document.getElementById("tisaThuDong").onclick = function () { try { sessionStorage.setItem("tisa-thu-an", d.giai_doan); } catch (e) {} b.remove(); };
  }
  function doc() {
    fetch("/tisa-chuyen-may/api/che-do-thu", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.ok) ve(j.che_do_thu); }).catch(function () {});
  }
  setTimeout(doc, 3500);
})();
