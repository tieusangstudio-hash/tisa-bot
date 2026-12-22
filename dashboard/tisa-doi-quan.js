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
    khung.appendChild(iframe);
    // Khung thứ hai cho trang riêng của TISA (Tài khoản nhân viên): bảng vẫn giữ trạng thái khi qua lại.
    khac = document.createElement("iframe");
    khac.title = "TISA BOT";
    khac.hidden = true;
    khac.setAttribute("allow", "microphone; clipboard-write; autoplay; fullscreen");   // V3.04: trang Quảng Cáo, Hồ sơ... cần ghi âm
    khung.appendChild(khac);
    // Điện thoại: mic bấm trong Coach, Hồ sơ... cũng phải báo để cuộc họp đang ghi nhường micro (tisa-mic-chung.js).
    [iframe, khac].forEach(function (f) { f.addEventListener("load", function () { try { if (window.TISAMicChung) TISAMicChung.canh(f.contentWindow); } catch (e) {} }); });
    document.body.appendChild(khung);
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
    if (khac) khac.hidden = true;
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
  var KHOA_TRANG = "tisa.trang.trong";
  function trongKhac() { try { var l = khac.contentWindow.location; return l.origin === location.origin ? l.pathname + l.search + l.hash : ""; } catch (e) { return ""; } }
  function luuTrong() { if (!dangMo || !khac || khac.hidden) return; var u = trongKhac(); if (u) try { sessionStorage.setItem(KHOA_TRANG, JSON.stringify({ muc: mucTrang, url: u })); } catch (e) {} }
  window.addEventListener("pagehide", luuTrong);
  var mucTrang = "", activeLucMo = null;
  function ghiActive() { try { activeLucMo = String(nav().active || ""); } catch (e) { activeLucMo = null; } }
  function moTrang(url, muc) {
    dung();
    var laHop = muc === "dq-cuoc-hop";
    if (laHop) { if (!dungHop().getAttribute("src")) hop.src = url; }
    else if (!khac.getAttribute("src")) { // lần mở đầu của tab: trang trước khi tải lại đang ở đâu thì vào đúng chỗ đó
      try { var c = JSON.parse(sessionStorage.getItem(KHOA_TRANG) || "null"); if (c && c.muc === muc && String(c.url || "").indexOf(url) === 0) url = c.url; } catch (e) {}
    }
    mucTrang = muc || "";
    if (!laHop && khac.getAttribute("src") !== url) khac.src = url;
    dangMo = true;
    khung.hidden = false;
    iframe.hidden = true;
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

  function dong() {
    if (!dangMo) return;
    dangMo = false;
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
    if (!d || d.giai_doan === "xong") { if (cu) cu.remove(); return; }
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
