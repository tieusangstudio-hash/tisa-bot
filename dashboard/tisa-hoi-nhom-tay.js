/* tisa-hoi-nhom-tay.js: con chuột màu cam của em Hân trên trang Hội nhóm (23/12/2026).
   Máy chủ (server/tisa_hoi_nhom_tay.py) gửi danh sách bước, tệp này đi chuột tới đúng nút, gõ chữ, tick nhóm, bấm nút của trang y như người dùng tự làm.
   Không có đường nào làm thay ngoài nút của trang: nút nào trang đang khoá thì chuột cũng không bấm được, và báo lại đúng lý do trang đang ghi.
   Trang tisa-hoi-nhom.html đưa vào window.HNTrang = { tab, nap, don, dangSoan, luuDo... }. */
(function () {
  "use strict";
  var T = window.HNTrang, GOC = "/tisa-hoi-nhom/api/noi/tay/";
  if (!T || !T.don) return;
  var ID = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  var S = { viec: null, dung: false, loi: "", xong: 0, ma: "", x: innerWidth / 2, y: innerHeight / 2, nhipLuc: 0, i: 0, chu: "", hoi: {} };
  var THE = { nhom: 0, tim: 0, bai: 1, dot: 2, lich: 2, khach: 3, bl: 3, nk: 4 };

  var CSS = [
    ".hnt-chuot { position: fixed; left: 0; top: 0; z-index: 60; pointer-events: none; opacity: 0; transition: transform .3s cubic-bezier(.3,.7,.3,1), opacity .2s; will-change: transform; }",
    ".hnt-chuot.hien { opacity: 1; } .hnt-chuot svg { display: block; filter: drop-shadow(0 2px 5px rgba(0,0,0,.4)); transition: transform .1s; transform-origin: 4px 3px; } .hnt-chuot.nhan svg { transform: scale(.8); }",
    ".hnt-chuot span { position: absolute; left: 24px; top: 24px; max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; background: #172f72; color: #fff; font: 700 12px/1.4 system-ui, sans-serif; padding: 4px 11px; border-radius: 999px; box-shadow: 0 4px 12px rgba(0,0,0,.28); } .hnt-chuot.trai span { left: auto; right: 6px; }",
    ".hnt-vien { position: fixed; z-index: 59; pointer-events: none; border: 3px solid #ff6b35; border-radius: 12px; opacity: 0; transition: opacity .15s; box-shadow: 0 0 0 5px rgba(255,107,53,.2); } .hnt-vien.hien { opacity: 1; }",
    ".hnt-thanh { position: fixed; left: 50%; top: 12px; transform: translateX(-50%); z-index: 61; display: none; align-items: center; gap: 12px; max-width: calc(100vw - 24px); padding: 8px 8px 8px 16px; border-radius: 999px; background: #172f72; color: #fff; font-size: 13.5px; font-weight: 600; box-shadow: 0 10px 30px rgba(10,20,60,.35); }",
    ".hnt-thanh.hien { display: flex; } .hnt-thanh i { width: 9px; height: 9px; border-radius: 50%; background: #ff6b35; flex: none; animation: hntNhay 1s infinite alternate; } @keyframes hntNhay { to { opacity: .3; } }",
    ".hnt-thanh span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .hnt-thanh button { flex: none; border: 0; border-radius: 999px; padding: 7px 15px; font-weight: 800; background: #ff6b35; color: #fff; cursor: pointer; } .hnt-thanh.rung { animation: hntRung .3s; } @keyframes hntRung { 25% { margin-left: -8px; } 75% { margin-left: 8px; } }",
    "@media (min-width: 1180px) { body.hnn-mo .hnt-thanh { left: calc(50% - 205px); max-width: calc(100vw - 450px); } }",
    "@media (max-width: 620px) { body.hnt-lam .hnn.mo { inset: auto 0 0 0; height: 46vh; border-radius: 18px 18px 0 0; } body.hnt-lam.hnn-mo .wrap { padding-bottom: 48vh; } }"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  function tao(cls, html) { var e = document.createElement("div"); e.className = cls; e.innerHTML = html || ""; document.body.appendChild(e); return e; }
  var C = tao("hnt-chuot", '<svg width="32" height="32" viewBox="0 0 30 30" aria-hidden="true"><path d="M3 2 L3 24 L8.6 18.6 L12.4 27.2 L16.2 25.6 L12.5 17.2 L20.6 17.2 Z" fill="#ff6b35" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/></svg><span></span>');
  var V = tao("hnt-vien"), B = tao("hnt-thanh", '<i></i><span role="status"></span><button type="button" data-hnt-dung>Dừng</button>');

  function kin() { return document.hidden || !innerWidth || !document.documentElement.clientWidth; }      // trang đang bị che: vẫn làm, chỉ bỏ phần diễn
  function gui(viec, y) {
    return fetch(GOC + viec, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign({ ma: S.ma, trang: ID, an: document.hidden }, y || {})) })
      .then(function (r) { return r.ok ? r.json() : {}; }, function () { return null; });
  }
  function nhip(ep) {
    if (!ep && Date.now() - S.nhipLuc < 700) return Promise.resolve();
    S.nhipLuc = Date.now();
    return gui("nhip", { i: S.i, chu: S.chu }).then(function (r) { if (r && r.dung) S.dung = true; });
  }
  function DUNG() { var e = new Error("dung"); e.dung = true; return e; }
  function ngu(ms) {      // trang ẩn thì trình duyệt hãm đồng hồ còn 1 giây một nhịp: dùng chính lượt gọi máy chủ để nghỉ
    if (S.dung) return Promise.reject(DUNG());
    return (document.hidden ? nhip(true) : new Promise(function (k) { setTimeout(k, ms); })).then(function () { nhip(); if (S.dung) throw DUNG(); });
  }
  function thay(e) { if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function tim(css) { var ds; try { ds = document.querySelectorAll(css); } catch (x) { return null; } for (var i = 0; i < ds.length; i++) if (thay(ds[i])) return ds[i]; return kin() ? ds[0] || null : (ds[0] && ds[0].type === "file" ? ds[0] : ds[0] || null); }
  async function doi(css, ms, dk) { var het = Date.now() + (ms || 6000), e; do { e = tim(css); if (e && (!dk || dk(e))) return e; await ngu(120); } while (Date.now() < het); return tim(css); }
  function noi(chu) { S.chu = chu; B.querySelector("span").textContent = "Em Hân đang thao tác: " + chu; }

  async function toi(css, nhan, nhanh) {      // đưa chuột tới chỗ cần bấm, cuộn nếu nó nằm ngoài màn hình
    var e = tim(css); if (!e || kin()) return e;
    var g = e.type === "checkbox" && e.closest("label") || e, r = g.getBoundingClientRect(), duoi = document.body.classList.contains("hnn-mo") && innerWidth <= 620 ? innerHeight * .5 : innerHeight;
    if (r.top < 70 || r.bottom > duoi - 30 || (g.closest(".chon-nhom,.tl-khung,.ds-khung") && !trongKhung(g))) { g.scrollIntoView({ block: duoi < innerHeight ? "start" : "center", behavior: "instant" }); if (duoi < innerHeight) scrollBy(0, -90); await ngu(60); e = tim(css); if (!e) return e; g = e.type === "checkbox" && e.closest("label") || e; }
    r = (e.type === "checkbox" ? e : g).getBoundingClientRect();
    var x = r.left + Math.min(r.width / 2, 130), y = r.top + Math.min(r.height / 2, 60), xa = Math.hypot(x - S.x, y - S.y), giay = Math.max(.09, Math.min(nhanh ? .16 : .42, xa / 1500));
    S.x = x; S.y = y; r = g.getBoundingClientRect();
    C.style.transitionDuration = giay + "s, .2s"; C.classList.add("hien"); C.classList.toggle("trai", x > innerWidth - 290); C.style.transform = "translate(" + (x - 4) + "px," + (y - 3) + "px)"; C.querySelector("span").textContent = nhan || "Hân";
    V.style.cssText = "left:" + (r.left - 5) + "px;top:" + (r.top - 5) + "px;width:" + (r.width + 4) + "px;height:" + (r.height + 4) + "px"; V.classList.add("hien");
    await ngu(giay * 1000 + (nhanh ? 20 : 90));
    return tim(css);
  }
  function trongKhung(e) { var k = e.closest(".chon-nhom,.tl-khung,.ds-khung"); if (!k) return true; var a = e.getBoundingClientRect(), b = k.getBoundingClientRect(); return a.top >= b.top + 30 && a.bottom <= b.bottom; }
  async function nhanXuong(nhanh) { if (kin()) return; C.classList.add("nhan"); await ngu(nhanh ? 30 : 90); C.classList.remove("nhan"); }
  function khong(b, them) { return new Error("Em không thấy " + (b.n ? "\"" + b.n + "\"" : "chỗ cần bấm") + " trên trang" + (them ? ". " + them : ".")); }
  function lyDo() { var e = document.querySelector("#soan-lich .loi-l"); if (e) return e.innerText.replace(/\s+/g, " ").trim(); return ""; }

  async function buoc(b) {
    if (b.co && !document.querySelector(b.co)) return;
    if (b.tru && document.querySelector(b.tru)) return;
    if (b.n) noi(b.n);
    var e, i, k;
    if (b.l === "don") { T.don(b.k, b); return ngu(40); }
    if (b.l === "nap") { await T.nap(); return; }
    if (b.l === "giu") { k = await T.luuDo(b); if (k) throw new Error(k); return; }
    if (b.l === "the") {
      noi("mở thẻ " + ({ nhom: "Nhóm", bai: "Bài viết", dot: "Đăng bài", lich: "Lịch tự đăng", khach: "Khách", bl: "Bình luận", nk: "Nhật ký", cd: "Cài đặt" }[b.t] || b.t));
      if (T.tab() === b.t) { await toi("#tabs .on", "Hân"); return; }
      e = b.t === "cd" ? '#tabs [data-tab="cd"]' : '#tabs button[role="tab"]:nth-of-type(' + (THE[b.t] + 1) + ")";
      await toi(e, "Hân"); await nhanXuong(); if ((e = tim(e))) e.click(); await ngu(120);
      if (T.tab() !== b.t) { k = '.chuyen [data-tab="' + b.t + '"]'; await toi(k, "Hân"); await nhanXuong(); if ((e = tim(k))) e.click(); await ngu(120); }
      if (T.tab() !== b.t) throw new Error("Em chưa mở được thẻ cần làm trên trang.");
      return;
    }
    if (b.l === "cho") { var het = Date.now() + (b.ms || 8000); while (!!document.querySelector(b.o) === !!b.mat) { if (Date.now() > het) { if (b.qua) return; throw S.loi ? new Error(S.loi) : khong(b); } await ngu(150); } return; }
    if (b.l === "mo_muc") {      // danh sách nhóm xem "Tất cả" chia theo danh mục: mở các mục có nhóm cần chọn
      for (i = 0; i < b.ds.length; i++) { k = '[data-mo-dm-dot="' + CSS_(b.ds[i]) + '"]'; e = tim(k); if (e && e.querySelector(".cn-mui") && e.querySelector(".cn-mui").textContent === "▸") { await toi(k, "Hân", true); await nhanXuong(true); if ((e = tim(k))) e.click(); await ngu(60); } }
      return;
    }
    if (b.l === "tich_dung") {
      var ds = Array.prototype.map.call(document.querySelectorAll(b.o), function (x) { return [x.getAttribute(b.a), x.checked]; }), co = {}, thieu = b.ds.slice();
      ds.forEach(function (x) { co[x[0]] = 1; }); thieu = thieu.filter(function (x) { return !co[x]; });
      if (thieu.length) throw khong(b, "Thiếu " + thieu.length + " mục.");
      for (i = 0; i < ds.length; i++) { if (!ds[i][0] || (b.ds.indexOf(ds[i][0]) >= 0) === ds[i][1]) continue; await tichO({ o: "[" + b.a + '="' + CSS_(ds[i][0]) + '"]', v: !ds[i][1], n: b.n, nhanh: true }); }
      return;
    }
    if (b.l === "hop") { b = Object.assign({ o: '.hop [data-hop="1"]' }, b); e = await doi(b.o, 4000); if (!e) throw S.loi ? new Error(S.loi) : khong(b); await ngu(kin() ? 0 : 450); await toi(b.o, "Hân"); await nhanXuong(); if (!(e = tim(b.o))) throw khong(b); S.loi = ""; e.click(); await ngu(120); return; }
    if (b.l === "tich") return tichO(b);
    e = await doi(b.o, b.ms || (b.qua ? 700 : 6000), b.l === "bam" ? function (x) { return !x.disabled; } : null);
    if (!e) { if (b.qua) return; throw S.loi ? new Error(S.loi) : khong(b); }
    if (b.l === "tro") { await toi(b.o, "Hân"); await ngu(b.ms || 900); return; }
    if (b.l === "bam") {
      if (e.disabled) { if (b.qua) return; await toi(b.o, "Hân"); throw new Error("Nút \"" + (b.n || e.textContent.trim()) + "\" đang khoá." + (lyDo() ? " " + lyDo() : b.khoa ? " " + b.khoa : "")); }
      await toi(b.o, "Hân", b.nhanh); await nhanXuong(b.nhanh); e = tim(b.o); if (!e) throw khong(b); S.loi = ""; e.click(); await ngu(b.nhanh ? 40 : 140); return;
    }
    if (b.l === "chon") {
      await toi(b.o, "Hân"); e = tim(b.o); if (!e) throw khong(b); if (e.value === b.v) return;
      await nhanXuong(); e = tim(b.o); e.value = b.v;
      if (e.value !== b.v) throw new Error("Trong ô \"" + (b.n || "") + "\" không có lựa chọn em cần. Anh chị tải lại trang rồi nói em làm lại nhé.");
      e.dispatchEvent(new Event("change", { bubbles: true })); await ngu(100); return;
    }
    if (b.l === "go") {
      await toi(b.o, "Hân"); await nhanXuong(); e = tim(b.o); if (!e) throw khong(b);
      if (e.value !== b.v) {
        var n = kin() ? 1 : Math.max(1, Math.min(34, Math.ceil(b.v.length / 4)));
        for (i = 1; i <= n; i++) { e = tim(b.o); if (!e) throw khong(b); e.value = i === n ? b.v : b.v.slice(0, Math.round(b.v.length * i / n)); if (e.tagName === "TEXTAREA") e.scrollTop = e.scrollHeight; e.dispatchEvent(new Event("input", { bubbles: true })); if (n > 1) await ngu(32); }
        e = tim(b.o); if (!e) throw khong(b); if (e.value !== b.v) e.value = b.v;
        e.dispatchEvent(new Event("change", { bubbles: true })); await ngu(90);
      }
      return;
    }
  }
  function CSS_(s) { return String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\a "); }
  async function tichO(b) {
    var e = await doi(b.o, b.ms || 5000); if (!e) throw khong(b);
    if (e.checked === b.v) { if (!b.nhanh) await toi(b.o, "Hân"); return; }
    if (e.disabled) throw new Error("Ô \"" + (b.n || "") + "\" đang khoá, chưa chọn được.");
    await toi(b.o, "Hân", b.nhanh); await nhanXuong(b.nhanh); e = tim(b.o); if (!e) throw khong(b); if (e.checked !== b.v) e.click(); await ngu(b.nhanh ? 30 : 90);
    e = tim(b.o); if (e && e.checked !== b.v) throw new Error("Em tick ô \"" + (b.n || "") + "\" mà trang chưa nhận.");
  }

  async function chay(ma, r) {
    S.viec = r; S.ma = ma; S.dung = false; S.loi = ""; S.i = 0; S.xong = 0; noi(r.ten); B.classList.add("hien"); document.body.classList.add("hnt-lam");
    var ok = true, loi = "";
    try {
      await T.nap();
      for (S.i = 0; S.i < r.buoc.length; S.i++) { await nhip(); if (S.dung) throw DUNG(); await buoc(r.buoc[S.i]); }
      if (S.loi) throw new Error(S.loi);      // cú bấm cuối bị trang hoặc máy chủ từ chối ngay
    } catch (e) { ok = false; loi = e.dung ? "Anh chị bảo dừng." : e.message || String(e); if (!e.dung) console.warn("[Hân]", r.ten, "bước", S.i, loi); }
    S.viec = null; S.xong = Date.now(); S.loi = "";
    B.classList.remove("hien"); document.body.classList.remove("hnt-lam"); V.classList.remove("hien"); setTimeout(function () { if (!S.viec) C.classList.remove("hien"); }, 1100);
    for (var lan = 0; lan < 4; lan++) { if (await gui("xong", { ok: ok, loi: loi })) break; await new Promise(function (k) { setTimeout(k, 700); }); }
    if (ok) hoiTiep(8);
  }
  function hoiTiep(con) {      // làm xong một lượt thường có lượt kế ngay (lập đợt xong thì mở đợt cho xem): hỏi sát vài giây, khỏi đứng chờ
    if (S.viec || !con) return;
    setTimeout(function () { if (S.viec) return; fetch("/tisa-hoi-nhom/api/noi/tay/cho?" + window.TISATay.hoi(), { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (r) { if (r.tay) nhan(r.tay); hoiTiep(con - 1); }).catch(function () {}); }, 450);
  }
  function nhan(ma) {      // máy chủ báo có lượt bấm đang chờ
    if (!ma || S.viec || S.hoi[ma]) return;
    S.hoi[ma] = 1; setTimeout(function () { delete S.hoi[ma]; }, 1200);
    fetch(GOC + "nhan", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ma: ma, trang: ID, an: document.hidden }) }).then(function (r) { return r.json(); })
      .then(function (r) { if (r && r.nhan && !S.viec) chay(ma, r); }).catch(function () {});
  }
  function dungLai() { if (!S.viec) return; S.dung = true; noi("đang dừng lại"); fetch("/tisa-hoi-nhom/api/noi/dung", { method: "POST", credentials: "same-origin" }).catch(function () {}); }

  // Lúc chuột cam đang làm thì cú bấm của người dùng ngoài khung nói chuyện bị giữ lại, khỏi chọn nhầm nhóm giữa chừng. Muốn tự làm thì bấm Dừng.
  function cua(e) { var t = e.target; return !!(t && t.closest && t.closest(".hnn,.hnt-thanh")); }
  ["pointerdown", "mousedown", "mouseup", "click", "dblclick", "paste", "drop", "beforeinput"].forEach(function (k) {
    window.addEventListener(k, function (e) {
      if (!S.viec || !e.isTrusted || cua(e)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if (k === "click") { B.classList.remove("rung"); void B.offsetWidth; B.classList.add("rung"); }
    }, true);
  });
  window.addEventListener("keydown", function (e) {
    if (!S.viec || !e.isTrusted) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); dungLai(); return; }
    if (cua(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  B.querySelector("button").addEventListener("click", dungLai);
  window.addEventListener("pagehide", function () { try { navigator.sendBeacon(GOC + "roi", new Blob([JSON.stringify({ trang: ID })], { type: "application/json" })); } catch (x) {} });

  window.addEventListener("tisa-khung-hien", function () { hoiTiep(6); });      // khung TISA BOT vừa đưa trang này ra trước mặt: hỏi ngay có việc chờ bấm không

  window.TISATay = {
    id: ID, nhan: nhan, dung: dungLai, dang: function () { return !!S.viec; },
    loi: function (m) {      // trang vừa báo lỗi: trong lúc bấm thì nhớ để nói lại, vừa bấm xong mà máy chủ từ chối thì báo thêm
      if (S.viec) { S.loi = String(m || ""); return; }
      if (S.xong && Date.now() - S.xong < 12000) gui("xong", { ok: false, loi: String(m || "") });
    },
    hoi: function () { return "trang=" + ID + (document.hidden ? "&an=1" : ""); }
  };
})();
