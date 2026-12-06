/* Nhiều công ty trong một bộ não (V4.06): thanh chọn công ty ở trang Cộng sự và cửa sổ "Nhân bản đội sang công ty khác".
   Máy chủ: server/cong_ty.py (/cong-ty...). Trang Cộng sự (workspace.js) gọi window.TISACongTy. */
(function () {
  "use strict";
  var DS = [];          // [{slug, ten, nganh, goc, so_cong_su}]
  var daTai = false;

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  async function goi(url, body) {
    var r = await fetch(url, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {});
    var j = {};
    try { j = await r.json(); } catch (e) { j = {}; }
    if (!r.ok || j.ok === false) throw new Error(j.error || j.detail || ("Lỗi " + r.status));
    return j;
  }
  async function tai(brain) {
    var j = await goi("/cong-ty?brain=" + encodeURIComponent(brain || "brain"));
    DS = j.ds || []; daTai = true;
    return DS;
  }
  function tenCua(slug) {
    var c = DS.find(function (x) { return x.slug === (slug || ""); });
    return c ? c.ten : (slug || "");
  }
  function nhieu() { return DS.length > 1; }

  // ---------- nhãn và thanh lọc ----------
  function nhanHtml(a) {
    // Chỉ cộng sự của công ty THÊM mới mang nhãn: đội gốc (đa số) để thẻ gọn như cũ.
    if (!a || a.system || !nhieu() || !a.cong_ty) return "";
    return '<span class="ct-nhan" title="Công ty: ' + esc(tenCua(a.cong_ty)) + '">' + esc(tenCua(a.cong_ty)) + '</span>';
  }
  function hopLoc(a, loc) {
    if (loc == null || loc === "*" || !a || a.system || !nhieu()) return true;
    if (daTai && !DS.some(function (c) { return c.slug === loc; })) return true;   // công ty đã lọc không còn: hiện hết
    return (a.cong_ty || "") === loc;
  }
  function thanhHtml(loc, agents) {
    var dem = {};
    (agents || []).forEach(function (a) { if (!a.system) { var k = a.cong_ty || ""; dem[k] = (dem[k] || 0) + 1; } });
    var chips = "";
    if (nhieu()) {
      chips = '<button type="button" class="ct-chip ct-chip-tq" data-ct-tong-quan title="Xem cùng lúc mọi công ty: đội, chatbot, việc, hồ sơ">Tổng quan</button>' +
        DS.map(function (c) {
          return '<button type="button" class="ct-chip' + (loc === c.slug ? " on" : "") + '" data-ct-loc="' + esc(c.slug) + '" title="' + (loc === c.slug ? "Bấm lần nữa để xem cộng sự mọi công ty" : "Chỉ xem cộng sự của công ty này") + '">' +
            esc(c.ten) + ' <b>' + (dem[c.slug] || 0) + '</b></button>';
        }).join("");
    }
    return '<div class="ct-thanh">' +
      '<div class="ct-chips">' + (chips || '<span class="ct-goi-y">Một công ty. Bấm Nhân bản đội để chạy thêm công ty.</span>') + '</div>' +
    '</div>';
  }

  // ---------- cửa sổ ----------
  var W = null;   // trạng thái cửa sổ đang mở
  function dong() { var o = document.getElementById("ctModal"); if (o) o.remove(); W = null; }
  function khung(noiDung, chan) {
    var o = document.getElementById("ctModal");
    if (!o) {
      o = document.createElement("div"); o.id = "ctModal"; o.className = "ct-modal";
      o.innerHTML = '<div class="ct-hop" role="dialog" aria-modal="true" aria-label="Nhân bản đội sang công ty khác"></div>';
      o.addEventListener("mousedown", function (e) { if (e.target === o && !(W && W.dangChay)) dong(); });
      document.body.appendChild(o);
    }
    var hop = o.querySelector(".ct-hop");
    var buoc = W ? W.buoc : 1;
    var cuon = hop.querySelector(".ct-than") ? hop.querySelector(".ct-than").scrollTop : 0;
    hop.innerHTML =
      '<div class="ct-dau"><b>Nhân bản đội sang công ty khác</b><button type="button" class="ct-x" data-ct-dong aria-label="Đóng">×</button></div>' +
      '<ol class="ct-buoc">' + ["Công ty đích", "Chọn cộng sự", "Kiến thức mang theo", "Xem trước"].map(function (t, i) {
        return '<li class="' + (i + 1 === buoc ? "on" : i + 1 < buoc ? "xong" : "") + '"><span>' + (i + 1) + '</span>' + t + '</li>';
      }).join("") + '</ol>' +
      '<div class="ct-than">' + noiDung + '</div>' +
      '<div class="ct-chan">' + chan + '</div>';
    hop.setAttribute("aria-label", "Nhân bản đội sang công ty khác");   // tieuDe() đổi lại cho các cửa sổ khác
    var than = hop.querySelector(".ct-than");
    if (W && W.giuCuon) than.scrollTop = cuon;
    if (W) W.giuCuon = false;
    hop.querySelectorAll("[data-ct-dong]").forEach(function (b) { b.onclick = function () { if (!(W && W.dangChay)) dong(); }; });
    return hop;
  }
  function baoLoi(hop, msg) {
    var b = hop.querySelector(".ct-loi");
    if (b) { b.textContent = msg; b.hidden = !msg; }
  }

  async function moNhanBan(opt) {
    opt = opt || {};
    W = { brain: opt.brain || "brain", agents: (opt.agents || []).filter(function (a) { return !a.system; }),
          workflows: opt.workflows || [], onDone: opt.onDone, buoc: 1, dich: null, chon: {}, ten: {}, kt: null,
          giu: {}, giuTL: false, pl: null, qt: {}, thay: [], dangChay: false, ld: {} };
    (opt.chon || []).forEach(function (s) { W.chon[s] = true; });
    khung('<div class="ct-dang">Đang tải danh sách công ty…</div>', "");
    try { await tai(W.brain); } catch (e) { khung('<div class="ct-loi">' + esc(e.message) + '</div>', '<button type="button" class="ct-nut2" data-ct-dong>Đóng</button>'); return; }
    // Mở từ Cài đặt đội: công ty đích đã biết, vào thẳng bước chọn cộng sự (chỉ cộng sự của đội KHÁC).
    if (opt.dich != null && DS.some(function (c) { return c.slug === opt.dich; })) {
      W.dich = opt.dich;
      W.agents = W.agents.filter(function (a) { return (a.cong_ty || "") !== opt.dich; });
      veBuoc2(); return;
    }
    veBuoc1();
  }

  // Bước 1: công ty đích
  function veBuoc1() {
    W.buoc = 1;
    var ds = DS.map(function (c) {
      return '<label class="ct-the' + (W.dich === c.slug ? " on" : "") + '"><input type="radio" name="ctDich" value="' + esc(c.slug) + '"' + (W.dich === c.slug ? " checked" : "") + '>' +
        '<b>' + esc(c.ten) + '</b><small>' + (c.goc ? "Công ty gốc của bộ não" : (esc(c.nganh) || "Thư mục " + esc(c.thu_muc))) + ' · ' + (c.so_cong_su || 0) + ' cộng sự</small></label>';
    }).join("");
    var hop = khung(
      '<p class="ct-mo">Mỗi công ty có thư mục riêng trong bộ não (hồ sơ, kiến thức, kết quả). Đội mới chạy song song với đội cũ, không công ty nào phải dừng.</p>' +
      '<div class="ct-luoi">' + ds + '</div>' +
      '<div class="ct-tao"><b>Hoặc tạo công ty mới</b>' +
        '<div class="ct-hang"><input id="ctTen" placeholder="Tên công ty, ví dụ: Quay Dựng Media" maxlength="60">' +
        '<input id="ctNganh" placeholder="Ngành (không bắt buộc)" maxlength="120">' +
        '<button type="button" class="ct-nut2" id="ctTao">Tạo công ty</button></div></div>' +
      '<div class="ct-loi" hidden></div>',
      '<span></span><button type="button" class="ct-nut" id="ctTiep1"' + (W.dich == null ? " disabled" : "") + '>Tiếp: chọn cộng sự</button>');
    hop.querySelectorAll('input[name="ctDich"]').forEach(function (r) { r.onchange = function () { W.dich = r.value; veBuoc1(); }; });
    hop.querySelector("#ctTao").onclick = async function () {
      var ten = hop.querySelector("#ctTen").value.trim(), nganh = hop.querySelector("#ctNganh").value.trim();
      if (ten.length < 2) { baoLoi(hop, "Nhập tên công ty (ít nhất 2 ký tự)."); return; }
      this.disabled = true;
      try { var j = await goi("/cong-ty/tao", { brain: W.brain, ten: ten, nganh: nganh }); await tai(W.brain); W.dich = j.cong_ty.slug; veBuoc1(); }
      catch (e) { this.disabled = false; baoLoi(hop, e.message); }
    };
    hop.querySelector("#ctTiep1").onclick = function () { if (W.dich != null) veBuoc2(); };
  }

  // Bước 2: chọn cộng sự (theo phòng) và quy trình đi kèm
  function phongCua(a) {
    var tg = (a.tags || []).filter(function (t) { return t !== "Đội Quân AI"; });
    return tg[0] || "Chưa xếp phòng";
  }
  function veBuoc2() {
    W.buoc = 2;
    var tenDich = tenCua(W.dich);
    var nhom = {};
    W.agents.forEach(function (a) { var p = phongCua(a); (nhom[p] = nhom[p] || []).push(a); });
    var soChon = Object.keys(W.chon).filter(function (k) { return W.chon[k]; }).length;
    var html = '<p class="ct-mo">Tick cộng sự muốn nhân bản sang <b>' + esc(tenDich) + '</b>. Bản gốc giữ nguyên, không bị đụng tới.</p>' +
      '<div class="ct-hang ct-nho"><button type="button" class="ct-nut2" data-ct-all="1">Chọn tất cả</button><button type="button" class="ct-nut2" data-ct-all="0">Bỏ chọn</button>' +
      '<span class="ct-dem">Đã chọn ' + soChon + ' cộng sự</span></div>';
    Object.keys(nhom).sort().forEach(function (p) {
      var ds = nhom[p], du = ds.every(function (a) { return W.chon[a.slug]; });
      html += '<div class="ct-phong"><label class="ct-phong-dau"><input type="checkbox" data-ct-phong="' + esc(p) + '"' + (du ? " checked" : "") + '> ' + esc(p) + ' <small>' + ds.length + '</small></label>' +
        ds.map(function (a) {
          var c = W.chon[a.slug];
          return '<div class="ct-cs' + (c ? " on" : "") + '"><label><input type="checkbox" data-ct-cs="' + esc(a.slug) + '"' + (c ? " checked" : "") + '>' +
            '<span><b>' + esc(a.name) + '</b><small>' + esc(a.role || "") + (nhieu() ? ' · ' + esc(tenCua(a.cong_ty)) : "") + '</small></span></label>' +
            (c ? '<input class="ct-ten-moi" data-ct-ten="' + esc(a.slug) + '" value="' + esc(W.ten[a.slug] || (a.name + " (" + tenDich + ")").slice(0, 60)) + '" maxlength="60" title="Tên của bản sao">' : "") +
          '</div>';
        }).join("") + '</div>';
    });
    // Quy trình: chỉ chọn được khi mọi cộng sự trong quy trình đều đang được chọn.
    var qt = W.workflows.map(function (w) {
      var can = (w.steps || []).map(function (s) { return s.agent; }).concat((w.steps || []).map(function (s) { return s.verify_agent; }))
        .concat((w.nodes || []).map(function (s) { return s.agent; })).filter(Boolean);
      can = can.filter(function (x, i) { return can.indexOf(x) === i; });
      var thieu = can.filter(function (s) { return !W.chon[s]; });
      if (!can.length) return "";
      if (thieu.length) delete W.qt[w.slug];
      return '<label class="ct-qt' + (thieu.length ? " tat" : "") + '"><input type="checkbox" data-ct-qt="' + esc(w.slug) + '"' + (W.qt[w.slug] ? " checked" : "") + (thieu.length ? " disabled" : "") + '>' +
        '<span><b>' + esc(w.name || w.slug) + '</b><small>' + (thieu.length ? "Cần chọn thêm: " + esc(thieu.map(function (s) { var a = W.agents.find(function (x) { return x.slug === s; }); return a ? a.name : s; }).join(", ")) : can.length + " cộng sự, đủ người") + '</small></span></label>';
    }).join("");
    if (qt) html += '<div class="ct-phong"><div class="ct-phong-dau">Quy trình đi kèm (không bắt buộc)</div>' + qt + '</div>';
    html += '<div class="ct-loi" hidden></div>';
    var hop = khung(html, '<button type="button" class="ct-nut2" id="ctLui">Quay lại</button><button type="button" class="ct-nut" id="ctTiep2"' + (soChon ? "" : " disabled") + '>Tiếp: chọn kiến thức</button>');
    function ve() { W.giuCuon = true; veBuoc2(); }
    hop.querySelectorAll("[data-ct-cs]").forEach(function (c) { c.onchange = function () { W.chon[c.dataset.ctCs] = c.checked; W.kt = null; ve(); }; });
    hop.querySelectorAll("[data-ct-phong]").forEach(function (c) { c.onchange = function () { (nhom[c.dataset.ctPhong] || []).forEach(function (a) { W.chon[a.slug] = c.checked; }); W.kt = null; ve(); }; });
    hop.querySelectorAll("[data-ct-all]").forEach(function (b) { b.onclick = function () { var on = b.dataset.ctAll === "1"; W.agents.forEach(function (a) { W.chon[a.slug] = on; }); W.kt = null; ve(); }; });
    hop.querySelectorAll("[data-ct-ten]").forEach(function (i) { i.oninput = function () { W.ten[i.dataset.ctTen] = i.value; }; });
    hop.querySelectorAll("[data-ct-qt]").forEach(function (c) { c.onchange = function () { W.qt[c.dataset.ctQt] = c.checked; }; });
    hop.querySelector("#ctLui").onclick = veBuoc1;
    hop.querySelector("#ctTiep2").onclick = function () { veBuoc3(); };
  }

  // Bước 3: kiến thức mang theo
  function dsChon() { return W.agents.filter(function (a) { return W.chon[a.slug]; }); }
  async function veBuoc3() {
    W.buoc = 3;
    if (!W.kt) {
      khung('<div class="ct-dang">Đang đọc ghi nhớ và bài học của ' + dsChon().length + ' cộng sự…</div>', "");
      try {
        var j = await goi("/cong-ty/kien-thuc", { brain: W.brain, slugs: dsChon().map(function (a) { return a.slug; }) });
        W.kt = j.agents || []; W.pl = null; W.giu = {};
      } catch (e) { khung('<div class="ct-loi">' + esc(e.message) + '</div>', '<button type="button" class="ct-nut2" id="ctLui">Quay lại</button>'); document.getElementById("ctLui").onclick = veBuoc2; return; }
      // Mặc định: luật anh dặn và bài học GIỮ, chờ AI xếp lại; AI xếp xong thì mục "riêng công ty cũ" chuyển sang quên.
      W.kt.forEach(function (a) { a.muc.forEach(function (m) { W.giu[a.slug + ":" + m.id] = true; }); });
      var tenCu = W.kt.length ? tenCua(W.kt[0].cong_ty) : "";
      if (tenCu === "Công ty gốc") tenCu = "";   // công ty gốc chưa đặt tên: không có tên thật để AI dò
      if (!W.thay.length && tenCu) W.thay = [[tenCu, tenCua(W.dich)]];
      if (!W.thay.length) W.thay = [["", tenCua(W.dich)]];
      phanLoai(tenCu);
      W.tenCu = tenCu;
      W.kt.forEach(function (a) { W.ld[a.slug] = { che: "ai", trang: "cho" }; });
      vietLaiTatCa();
    }
    veBuoc3Than();
  }
  // Lời dặn (vai trò, cách làm) của cộng sự cũ thường chứa sản phẩm, giá, lịch của công ty cũ: AI viết lại bản chung.
  var dangViet = 0;
  function vietLaiTatCa() {
    if (!W) return;
    W.kt.forEach(function (a) {
      var ld = W.ld[a.slug];
      if (!ld || ld.che !== "ai" || ld.trang !== "cho" || dangViet >= 3) return;
      dangViet++; ld.trang = "dang";
      var w = W;
      goi("/cong-ty/viet-lai", { brain: w.brain, slug: a.slug, ten_cu: w.tenCu || "", ten_moi: tenCua(w.dich),
                                 nganh: (DS.find(function (c) { return c.slug === w.dich; }) || {}).nganh || "" })
        .then(function (j) { ld.trang = "xong"; ld.role = j.role; ld.body = j.body; ld.dai = j.do_dai_cu; ld.sot = j.con_sot || []; })
        .catch(function (e) { ld.trang = "loi"; ld.loi = e.message; })
        .then(function () { dangViet--; if (W === w) { vietLaiTatCa(); if (W.buoc === 3) { W.giuCuon = true; veBuoc3Than(); } } });
    });
  }
  function loiDanHtml(a) {
    var ld = W.ld[a.slug] || { che: "giu" };
    var h = '<div class="ct-ld"><div class="ct-ld-dau"><b>Lời dặn (vai trò, cách làm)</b> <small>' + (a.loi_dan || 0).toLocaleString("vi-VN") + ' ký tự</small>' +
      '<label><input type="radio" name="ld_' + esc(a.slug) + '" data-ct-ld="' + esc(a.slug) + '" value="ai"' + (ld.che === "ai" ? " checked" : "") + '> AI viết lại bản chung</label>' +
      '<label><input type="radio" name="ld_' + esc(a.slug) + '" data-ct-ld="' + esc(a.slug) + '" value="giu"' + (ld.che === "giu" ? " checked" : "") + '> Giữ nguyên</label></div>';
    if (ld.che === "giu") return h + '<div class="ct-ld-chu">Giữ nguyên lời dặn cũ: sản phẩm, giá, lịch của công ty cũ nếu có trong lời dặn sẽ theo sang.</div></div>';
    if (ld.trang === "dang" || ld.trang === "cho") return h + '<div class="ct-ld-chu">AI đang viết lại bản chung (bỏ sản phẩm, giá, lịch, địa chỉ của công ty cũ, giữ vai trò và cách làm)…</div></div>';
    if (ld.trang === "loi") return h + '<div class="ct-ld-chu loi">' + esc(ld.loi) + ' <button type="button" class="ct-nut3" data-ct-ld-lai="' + esc(a.slug) + '">Thử lại</button></div></div>';
    return h + '<div class="ct-ld-chu">Bản viết lại (anh sửa thẳng được):</div>' +
      ((ld.sot || []).length ? '<div class="ct-ld-chu loi">Còn sót, anh xem lại: ' + esc(ld.sot.join(", ")) + '</div>' : "") +
      '<input class="ct-ld-vai" data-ct-ld-vai="' + esc(a.slug) + '" value="' + esc(ld.role || "") + '" title="Vai trò">' +
      '<textarea class="ct-ld-than" data-ct-ld-than="' + esc(a.slug) + '" rows="8">' + esc(ld.body || "") + '</textarea></div>';
  }
  async function phanLoai(tenCu) {
    var items = [];
    W.kt.forEach(function (a) { a.muc.forEach(function (m) { items.push({ id: a.slug + ":" + m.id, text: m.text }); }); });
    if (!items.length) { W.pl = { ket_qua: {}, nguon: "rong" }; if (W && W.buoc === 3) veBuoc3Than(); return; }
    W.pl = { dang: true };
    try {
      var j = await goi("/cong-ty/phan-loai", { items: items, ten_cu: tenCu || "" });
      if (!W) return;
      W.pl = j;
      Object.keys(j.ket_qua || {}).forEach(function (k) { W.giu[k] = j.ket_qua[k].loai === "chung"; });
    } catch (e) { if (W) W.pl = { loi: e.message, ket_qua: {} }; }
    if (W && W.buoc === 3) { W.giuCuon = true; veBuoc3Than(); }
  }
  function veBuoc3Than() {
    var pl = W.pl || {}, kq = pl.ket_qua || {};
    var tongGiu = 0, tong = 0;
    var html = '<p class="ct-mo">Kỹ năng, phòng, model và ảnh đại diện <b>luôn</b> được chép. <b>Lời dặn</b> mặc định để AI viết lại bản chung (bỏ sản phẩm, giá, lịch của công ty cũ). <b>Ghi nhớ</b>: tick là mang theo, bỏ tick là cộng sự mới quên.</p>';
    if (pl.dang) html += '<div class="ct-ai">AI đang xếp từng ghi nhớ vào "cách làm chung" hay "riêng công ty cũ"… (anh vẫn tick tay được)</div>';
    else if (pl.loi) html += '<div class="ct-ai loi">Chưa xếp được bằng AI (' + esc(pl.loi) + '). Mặc định đang giữ hết, anh bỏ tick những dòng riêng của công ty cũ.</div>';
    else if (pl.nguon && pl.nguon !== "rong") html += '<div class="ct-ai xong">' + (pl.nguon === "doan" ? "Em đã đoán theo từ khoá" : "AI đã xếp xong") + ': dòng <b>chung</b> được giữ, dòng <b>riêng công ty cũ</b> bị bỏ tick. Anh xem lại rồi tick theo ý mình.' + (pl.ghi_chu ? " " + esc(pl.ghi_chu) : "") + '</div>';
    W.kt.forEach(function (a) {
      var dsM = a.muc.map(function (m) {
        var k = a.slug + ":" + m.id, g = !!W.giu[k], loai = kq[k] ? kq[k].loai : "";
        tong++; if (g) tongGiu++;
        return '<label class="ct-muc' + (g ? " giu" : "") + '"><input type="checkbox" data-ct-giu="' + esc(k) + '"' + (g ? " checked" : "") + '>' +
          '<span>' + (loai ? '<i class="ct-loai ' + loai + '">' + (loai === "chung" ? "Chung" : "Riêng cty cũ") + '</i>' : "") +
          '<i class="ct-nguon">' + (m.nguon === "luat" ? "Luật anh dặn" : "Bài học") + '</i>' + esc(m.text) +
          (kq[k] && kq[k].ly_do ? ' <small>' + esc(kq[k].ly_do) + '</small>' : "") + '</span></label>';
      }).join("");
      var giuA = a.muc.filter(function (m) { return W.giu[a.slug + ":" + m.id]; }).length;
      var moSan = W.moKt ? !!W.moKt[a.slug] : (W.kt.length <= 2);
      html += '<details class="ct-kt" data-ct-kt="' + esc(a.slug) + '"' + (moSan ? " open" : "") + '><summary><b>' + esc(a.ten) + '</b> <small>giữ ' + giuA + '/' + a.muc.length + ' ghi nhớ' + (a.tai_lieu ? " · " + a.tai_lieu + " tài liệu đính kèm" : "") + '</small>' +
        (a.muc.length ? '<span class="ct-hang ct-nho"><button type="button" class="ct-nut3" data-ct-ag="' + esc(a.slug) + '" data-v="1">Giữ hết</button><button type="button" class="ct-nut3" data-ct-ag="' + esc(a.slug) + '" data-v="0">Quên hết</button></span>' : "") +
        '</summary>' + loiDanHtml(a) + (dsM || '<div class="ct-trong">Cộng sự này chưa có ghi nhớ nào.</div>') + '</details>';
    });
    html += '<label class="ct-muc ct-tl"><input type="checkbox" id="ctTL"' + (W.giuTL ? " checked" : "") + '><span><b>Mang theo tài liệu đính kèm của công ty cũ</b> (thường nên bỏ: tài liệu sản phẩm, bảng giá của công ty cũ). Bỏ tick thì anh gắn tài liệu công ty mới sau.</span></label>';
    html += '<div class="ct-thay"><b>Đổi tên trong lời dặn và ghi nhớ được giữ</b><small>Ví dụ đổi tên công ty, tên thương hiệu cũ sang mới. Để trống ô "cũ" thì bỏ qua.</small>' +
      W.thay.map(function (c, i) { return '<div class="ct-hang"><input data-ct-thay="' + i + '" data-v="0" value="' + esc(c[0]) + '" placeholder="Chữ cũ (ví dụ: Học Viện TISA)"><span>→</span><input data-ct-thay="' + i + '" data-v="1" value="' + esc(c[1]) + '" placeholder="Chữ mới"></div>'; }).join("") +
      (W.thay.length < 6 ? '<button type="button" class="ct-nut3" id="ctThemThay">+ Thêm cặp chữ</button>' : "") + '</div>';
    html += '<div class="ct-loi" hidden></div>';
    var hop = khung(html, '<button type="button" class="ct-nut2" id="ctLui">Quay lại</button><span class="ct-dem">Giữ ' + tongGiu + '/' + tong + ' ghi nhớ</span><button type="button" class="ct-nut" id="ctTiep3">Tiếp: xem trước</button>');
    function ve() { W.giuCuon = true; veBuoc3Than(); }
    hop.querySelectorAll("[data-ct-giu]").forEach(function (c) { c.onchange = function () { W.giu[c.dataset.ctGiu] = c.checked; ve(); }; });
    hop.querySelectorAll("[data-ct-ag]").forEach(function (b) {
      b.onclick = function (e) { e.preventDefault(); var a = W.kt.find(function (x) { return x.slug === b.dataset.ctAg; }); a.muc.forEach(function (m) { W.giu[a.slug + ":" + m.id] = b.dataset.v === "1"; }); ve(); };
    });
    hop.querySelector("#ctTL").onchange = function () { W.giuTL = this.checked; };
    hop.querySelectorAll("[data-ct-kt]").forEach(function (d) { d.addEventListener("toggle", function () { W.moKt = W.moKt || {}; hop.querySelectorAll("[data-ct-kt]").forEach(function (x) { W.moKt[x.dataset.ctKt] = x.open; }); }); });
    hop.querySelectorAll("[data-ct-ld]").forEach(function (r) { r.onchange = function () {
      var ld = W.ld[r.dataset.ctLd] = W.ld[r.dataset.ctLd] || { trang: "cho" }; ld.che = r.value;
      if (ld.che === "ai" && (ld.trang === "loi" || !ld.trang)) ld.trang = "cho";
      vietLaiTatCa(); ve(); }; });
    hop.querySelectorAll("[data-ct-ld-lai]").forEach(function (b) { b.onclick = function (e) { e.preventDefault(); W.ld[b.dataset.ctLdLai].trang = "cho"; vietLaiTatCa(); ve(); }; });
    hop.querySelectorAll("[data-ct-ld-vai]").forEach(function (i) { i.oninput = function () { W.ld[i.dataset.ctLdVai].role = i.value; }; });
    hop.querySelectorAll("[data-ct-ld-than]").forEach(function (i) { i.oninput = function () { W.ld[i.dataset.ctLdThan].body = i.value; }; });
    hop.querySelectorAll("[data-ct-thay]").forEach(function (i) { i.oninput = function () { W.thay[+i.dataset.ctThay][+i.dataset.v] = i.value; }; });
    var them = hop.querySelector("#ctThemThay"); if (them) them.onclick = function () { W.thay.push(["", ""]); ve(); };
    hop.querySelector("#ctLui").onclick = veBuoc2;
    hop.querySelector("#ctTiep3").onclick = veBuoc4;
  }

  // Bước 4: xem trước và nhân bản
  function veBuoc4() {
    W.buoc = 4;
    var ds = dsChon(), tenDich = tenCua(W.dich);
    var qt = Object.keys(W.qt).filter(function (k) { return W.qt[k]; });
    var html = '<p class="ct-mo">Sắp tạo <b>' + ds.length + ' cộng sự mới</b> cho <b>' + esc(tenDich) + '</b>' + (qt.length ? " và " + qt.length + " quy trình" : "") + '.</p>' +
      '<table class="ct-bang"><tr><th>Bản gốc</th><th>Cộng sự mới</th><th>Lời dặn</th><th>Ghi nhớ giữ</th></tr>' +
      ds.map(function (a) {
        var k = (W.kt || []).find(function (x) { return x.slug === a.slug; }) || { muc: [] };
        var g = k.muc.filter(function (m) { return W.giu[a.slug + ":" + m.id]; }).length;
        var ld = W.ld[a.slug] || {}, ldChu = ld.che === "giu" ? "Giữ nguyên" : ld.trang === "xong" ? "AI viết lại" : ld.trang === "loi" ? "<span class=\"ct-do\">Lỗi, sẽ giữ nguyên</span>" : "<span class=\"ct-do\">Đang viết…</span>";
        return '<tr><td>' + esc(a.name) + '</td><td><b>' + esc(W.ten[a.slug] || (a.name + " (" + tenDich + ")").slice(0, 60)) + '</b></td><td>' + ldChu + '</td><td>' + g + '/' + k.muc.length + '</td></tr>';
      }).join("") + '</table>' +
      '<ul class="ct-luu-y"><li>Công tắc <b>Auto</b> của cộng sự mới đang <b>tắt</b>, và cộng sự mới <b>chưa trực page hay Zalo nào</b>. Anh dạy xong, gắn kênh ở trang Chatbot rồi mới bật.</li>' +
      '<li>Hồ sơ công ty mới nằm ở <code>cong-ty/' + esc(W.dich || "") + '/01-ho-so/ho-so-doanh-nghiep.md</code>: điền một lần, cả đội mới cùng đọc.</li>' +
      '<li>Lần nhân bản này có phiếu: làm sai thì bấm Huỷ, bản sao chuyển vào 99-luu-tru (không xoá cứng).</li></ul>' +
      '<div class="ct-loi" hidden></div>';
    if (!W.dich) html = html.replace('<li>Hồ sơ công ty mới', '<li hidden>');
    var chuaXong = ds.filter(function (a) { var ld = W.ld[a.slug] || {}; return ld.che === "ai" && ld.trang !== "xong"; });
    if (chuaXong.length) html = '<div class="ct-ai loi">' + chuaXong.length + ' cộng sự chưa có lời dặn viết lại (' + esc(chuaXong.map(function (a) { return a.name; }).join(", ")) + '). Nhân bản bây giờ thì những cộng sự này giữ nguyên lời dặn cũ. Anh có thể quay lại chờ AI viết xong.</div>' + html;
    var hop = khung(html, '<button type="button" class="ct-nut2" id="ctLui">Quay lại</button><button type="button" class="ct-nut" id="ctLam">Nhân bản ' + ds.length + ' cộng sự</button>');
    hop.querySelector("#ctLui").onclick = function () { veBuoc3(); };
    hop.querySelector("#ctLam").onclick = async function () {
      var nut = this; nut.disabled = true; nut.textContent = "Đang nhân bản…"; W.dangChay = true;
      var giu = Object.keys(W.giu).filter(function (k) { return W.giu[k]; });
      try {
        var j = await goi("/cong-ty/nhan-ban", {
          brain: W.brain, cong_ty: W.dich,
          agents: ds.map(function (a) { return { slug: a.slug, ten: (W.ten[a.slug] || (a.name + " (" + tenDich + ")")).slice(0, 60) }; }),
          giu: giu, giu_tai_lieu: W.giuTL, quy_trinh: qt,
          loi_dan: ds.reduce(function (o, a) { var ld = W.ld[a.slug] || {}; if (ld.che === "ai" && ld.trang === "xong" && (ld.body || "").trim()) o[a.slug] = { role: ld.role || "", body: ld.body }; return o; }, {}),
          thay: W.thay.filter(function (c) { return c[0] && c[0].trim(); })
        });
        W.dangChay = false;
        veXong(j);
      } catch (e) { W.dangChay = false; nut.disabled = false; nut.textContent = "Thử lại"; baoLoi(hop, e.message); }
    };
  }
  function veXong(j) {
    var p = j.phieu || {}, done = W.onDone, brain = W.brain;
    W.buoc = 5;
    var hop = khung('<div class="ct-xong"><b>Đã nhân bản ' + (p.agents || []).length + ' cộng sự' + ((p.quy_trinh || []).length ? " và " + p.quy_trinh.length + " quy trình" : "") + ' cho ' + esc(p.ten_cong_ty) + '.</b></div>' +
      '<ul class="ct-luu-y">' + (p.agents || []).map(function (a) { return '<li>' + esc(a.ten) + ' <small>(giữ ' + a.giu_ghi_nho + ' ghi nhớ' + (a.giu_bai_hoc ? ", " + a.giu_bai_hoc + " bài học" : "") + ')</small></li>'; }).join("") + '</ul>' +
      ((j.loi || []).length ? '<div class="ct-ai loi">' + j.loi.map(esc).join("<br>") + '</div>' : "") +
      '<p class="ct-mo">Việc tiếp theo: mở <code>cong-ty/' + esc(p.cong_ty || "") + '/01-ho-so/ho-so-doanh-nghiep.md</code> điền hồ sơ công ty, rồi gắn page, Zalo cho từng cộng sự ở trang Chatbot.</p>',
      '<button type="button" class="ct-nut2" id="ctHuy">Huỷ lần nhân bản này</button><button type="button" class="ct-nut" data-ct-dong>Xong</button>');
    if (!p.cong_ty) hop.querySelector(".ct-than p:last-child").hidden = true;
    hop.querySelector("#ctHuy").onclick = async function () {
      if (!window.confirm("Huỷ lần nhân bản này? Các cộng sự và quy trình vừa tạo sẽ được chuyển vào 99-luu-tru.")) return;
      this.disabled = true;
      try { await goi("/cong-ty/huy", { brain: brain, phieu: p.id }); dong(); if (done) done({ huy: true }); }
      catch (e) { this.disabled = false; window.alert(e.message); }
    };
    if (done) done(j);
  }

  // ---------- chuyển một cộng sự sang công ty khác ----------
  async function moChuyen(a, brain, onDone) {
    try { await tai(brain); } catch (e) { window.alert(e.message); return; }
    W = { buoc: 0 };
    var hop = khung('<p class="ct-mo">Chuyển <b>' + esc(a.name) + '</b> sang công ty khác (chỉ đổi nhãn: cộng sự sẽ làm việc trong thư mục và hồ sơ của công ty mới, kinh nghiệm giữ nguyên).</p>' +
      '<div class="ct-luoi">' + DS.map(function (c) {
        return '<label class="ct-the' + ((a.cong_ty || "") === c.slug ? " on" : "") + '"><input type="radio" name="ctChuyen" value="' + esc(c.slug) + '"' + ((a.cong_ty || "") === c.slug ? " checked" : "") + '><b>' + esc(c.ten) + '</b><small>' + (c.so_cong_su || 0) + ' cộng sự</small></label>';
      }).join("") + '</div><div class="ct-loi" hidden></div>',
      '<span></span><button type="button" class="ct-nut" id="ctLuuChuyen">Lưu</button>');
    hop.querySelector(".ct-buoc").hidden = true;
    hop.querySelector(".ct-dau b").textContent = "Công ty của cộng sự";
    hop.querySelector("#ctLuuChuyen").onclick = async function () {
      var r = hop.querySelector('input[name="ctChuyen"]:checked'); if (!r) return;
      try { await goi("/cong-ty/gan", { brain: brain, slug: a.slug, cong_ty: r.value }); dong(); if (onDone) onDone(); }
      catch (e) { baoLoi(hop, e.message); }
    };
  }

  // ---------- Đợt 3: cập nhật bản sao từ bản gốc ----------
  function tieuDe(hop, t) { hop.querySelector(".ct-buoc").hidden = true; hop.querySelector(".ct-dau b").textContent = t; hop.setAttribute("aria-label", t); }
  async function moCapNhat(a, brain, onDone) {
    W = { buoc: 0 };
    tieuDe(khung('<div class="ct-dang">Đang so ' + esc(a.name) + ' với bản gốc…</div>', ""), "Cập nhật từ bản gốc");
    var x;
    try { await tai(brain); x = await goi("/cong-ty/cap-nhat/xem", { brain: brain, slug: a.slug }); }
    catch (e) { tieuDe(khung('<div class="ct-loi">' + esc(e.message) + '</div>', '<span></span><button type="button" class="ct-nut2" data-ct-dong>Đóng</button>'), "Cập nhật từ bản gốc"); return; }
    var C = { giu: {}, sk: {}, pl: null };
    x.muc.forEach(function (m) { C.giu[m.id] = true; });
    x.ky_nang.forEach(function (s) { C.sk[s] = true; });
    var tenCu = x.goc.cong_ty && x.goc.cong_ty !== "Công ty gốc" ? x.goc.cong_ty : "";
    var tenMoi = tenCua(a.cong_ty);
    function ve() {
      if (!W || W.buoc !== 0) return;
      var kq = (C.pl && C.pl.ket_qua) || {};
      var co = x.muc.length || x.ky_nang.length;
      var html = '<p class="ct-mo">So <b>' + esc(x.ten) + '</b> với bản gốc <b>' + esc(x.goc.ten) + '</b>' + (x.goc.cong_ty ? " (" + esc(x.goc.cong_ty) + ")" : "") +
        ': dưới đây là những điều bản gốc học thêm ' + (x.co_moc ? "từ lúc nhân bản hoặc lần cập nhật trước" : "mà bản sao chưa có") +
        '. Lời dặn và hồ sơ công ty của bản sao giữ nguyên.</p>';
      if (!co) html += '<div class="ct-ai xong">Bản sao đã có đủ mọi điều bản gốc biết. Không có gì mới để cập nhật.</div>';
      if (x.loi_dan_doi) html += '<div class="ct-ai">Lời dặn của bản gốc đã được sửa từ lúc nhân bản. Phần này không tự chép (lời dặn bản sao đã viết riêng cho ' + esc(tenMoi) + '): anh mở bản gốc xem phần mới, cần thì dặn thêm cho bản sao.</div>';
      if (x.muc.length) {
        if (C.pl && C.pl.dang) html += '<div class="ct-ai">AI đang xếp từng điều vào "cách làm chung" hay "riêng công ty cũ"… (anh vẫn tick tay được)</div>';
        else if (C.pl && C.pl.loi) html += '<div class="ct-ai loi">Chưa xếp được bằng AI (' + esc(C.pl.loi) + '). Anh bỏ tick những dòng riêng của công ty cũ.</div>';
        else if (C.pl) html += '<div class="ct-ai xong">Dòng <b>chung</b> được tick sẵn, dòng <b>riêng công ty cũ</b> (giá, số điện thoại, tài khoản…) bị bỏ tick.</div>';
        html += '<div class="ct-kt"><div class="ct-hang ct-nho"><b>Kinh nghiệm mới (' + x.muc.length + ')</b><span class="ct-dem"></span><button type="button" class="ct-nut3" data-cn-tat="1">Giữ hết</button><button type="button" class="ct-nut3" data-cn-tat="0">Bỏ hết</button></div>' +
          x.muc.map(function (m) {
            var g = !!C.giu[m.id], loai = kq[m.id] ? kq[m.id].loai : "";
            return '<label class="ct-muc' + (g ? " giu" : "") + '"><input type="checkbox" data-cn-giu="' + esc(m.id) + '"' + (g ? " checked" : "") + '><span>' +
              (loai ? '<i class="ct-loai ' + loai + '">' + (loai === "chung" ? "Chung" : "Riêng cty cũ") + '</i>' : "") +
              '<i class="ct-nguon">' + (m.nguon === "luat" ? "Luật anh dặn" : "Bài học") + '</i>' + esc(m.text) +
              (kq[m.id] && kq[m.id].ly_do ? ' <small>' + esc(kq[m.id].ly_do) + '</small>' : "") + '</span></label>';
          }).join("") + '</div>';
      }
      if (x.ky_nang.length) {
        html += '<div class="ct-kt"><b>Kỹ năng mới của bản gốc (' + x.ky_nang.length + ')</b>' + x.ky_nang.map(function (s) {
          return '<label class="ct-muc' + (C.sk[s] ? " giu" : "") + '"><input type="checkbox" data-cn-sk="' + esc(s) + '"' + (C.sk[s] ? " checked" : "") + '><span><code>' + esc(s) + '</code></span></label>';
        }).join("") + '</div>';
      }
      if (tenCu && co) html += '<p class="ct-mo"><small>Chữ "' + esc(tenCu) + '" trong các dòng được giữ sẽ đổi thành "' + esc(tenMoi) + '".</small></p>';
      html += '<div class="ct-loi" hidden></div>';
      var soGiu = x.muc.filter(function (m) { return C.giu[m.id]; }).length, soSk = x.ky_nang.filter(function (s) { return C.sk[s]; }).length;
      var hop = khung(html, co ? '<button type="button" class="ct-nut2" data-ct-dong>Để sau</button><span class="ct-dem">Mang ' + soGiu + ' điều' + (x.ky_nang.length ? ", " + soSk + " kỹ năng" : "") + '</span><button type="button" class="ct-nut" id="ctCnAp">Cập nhật</button>'
        : '<span></span><button type="button" class="ct-nut" data-ct-dong>Đóng</button>');
      tieuDe(hop, "Cập nhật " + x.ten + " từ bản gốc");
      hop.querySelectorAll("[data-cn-giu]").forEach(function (c) { c.onchange = function () { C.giu[c.dataset.cnGiu] = c.checked; W.giuCuon = true; ve(); }; });
      hop.querySelectorAll("[data-cn-sk]").forEach(function (c) { c.onchange = function () { C.sk[c.dataset.cnSk] = c.checked; W.giuCuon = true; ve(); }; });
      hop.querySelectorAll("[data-cn-tat]").forEach(function (b) { b.onclick = function () { x.muc.forEach(function (m) { C.giu[m.id] = b.dataset.cnTat === "1"; }); W.giuCuon = true; ve(); }; });
      var ap = hop.querySelector("#ctCnAp");
      if (ap) ap.onclick = async function () {
        ap.disabled = true; W.dangChay = true;
        try {
          var j = await goi("/cong-ty/cap-nhat/ap", { brain: brain, slug: x.slug, giu: x.muc.filter(function (m) { return C.giu[m.id]; }).map(function (m) { return m.id; }),
            ky_nang: x.ky_nang.filter(function (s) { return C.sk[s]; }), thay: tenCu ? [[tenCu, tenMoi]] : [] });
          W.dangChay = false; W.buoc = 1; xong(j.phieu || {});
        } catch (e) { W.dangChay = false; ap.disabled = false; baoLoi(hop, e.message); }
      };
    }
    function xong(p) {
      var hop = khung('<div class="ct-xong"><b>Đã cập nhật ' + esc(p.ten) + '.</b></div><ul class="ct-luu-y"><li>Mang sang ' + p.so_muc + ' điều kinh nghiệm' + ((p.ky_nang || []).length ? ", " + p.ky_nang.length + " kỹ năng" : "") + '.</li>' +
        (p.bo_qua ? '<li>Bỏ qua ' + p.bo_qua + ' điều (lần sau không hỏi lại; muốn lấy lại thì vào Cài đặt đội > Thiết lập).</li>' : "") + '</ul>',
        '<button type="button" class="ct-nut2" id="ctCnHuy">Hoàn tác</button><button type="button" class="ct-nut" data-ct-dong>Xong</button>');
      tieuDe(hop, "Cập nhật từ bản gốc");
      hop.querySelector("#ctCnHuy").onclick = async function () {
        this.disabled = true;
        try { await goi("/cong-ty/cap-nhat/huy", { brain: brain, phieu: p.id }); dong(); if (onDone) onDone(); }
        catch (e) { this.disabled = false; window.alert(e.message); }
      };
      if (onDone) onDone();
    }
    ve();
    if (x.muc.length) {
      C.pl = { dang: true }; ve();
      try {
        var j = await goi("/cong-ty/phan-loai", { items: x.muc.map(function (m) { return { id: m.id, text: m.text }; }), ten_cu: tenCu });
        C.pl = j;
        Object.keys(j.ket_qua || {}).forEach(function (k) { C.giu[k] = j.ket_qua[k].loai === "chung"; });
      } catch (e) { C.pl = { loi: e.message }; }
      if (W) W.giuCuon = true;
      ve();
    }
  }

  // ---------- Đợt 3: tổng quan các công ty ----------
  function moBangCongTy(slug, trang) {
    try { localStorage.setItem("dq.congTy", slug || ""); } catch (e) {}
    var DQ = window.TISADoiQuan;
    if (!DQ) return;
    var f = DQ.khung && DQ.khung();
    DQ.mo(trang || "ban-lam-viec", trang === "ket-qua" ? "dq-ket-qua" : "dq-du-an");
    // Bảng đọc công ty đang chọn lúc tải trang: tải lại để đổi đúng công ty.
    try { if (f && f.getAttribute("src")) f.contentWindow.location.reload(); } catch (e) {}
  }
  async function moTongQuan(opt) {
    opt = opt || {};
    var brain = opt.brain || "brain", rs = opt.rs || {};
    W = { buoc: 0 };
    tieuDe(khung('<div class="ct-dang">Đang tổng hợp các công ty…</div>', ""), "Tổng quan các công ty");
    var j;
    try { await tai(brain); j = await goi("/cong-ty/tong-quan?brain=" + encodeURIComponent(brain)); }
    catch (e) { tieuDe(khung('<div class="ct-loi">' + esc(e.message) + '</div>', '<span></span><button type="button" class="ct-nut2" data-ct-dong>Đóng</button>'), "Tổng quan các công ty"); return; }
    var html = '<div class="ct-tq">' + (j.ds || []).map(function (c) {
      var auto = c.slugs.filter(function (s) { var r = rs[s]; return r && r.enabled && r.status === "active"; }).length;
      var v = c.viec, hs = c.ho_so || {};
      var hsTxt = !hs.xet ? "Dùng hồ sơ chung của bộ não" : !hs.co ? '<span class="ct-do">Chưa có tệp hồ sơ</span>'
        : hs.thieu.length ? '<span class="ct-do">Còn trống: ' + esc(hs.thieu.join(", ")) + '</span>' : "Đã điền đủ";
      return '<section class="ct-tq-the">' +
        '<div class="ct-tq-dau"><b>' + esc(c.ten) + '</b>' + (c.goc ? '<span class="ct-nhan goc">gốc</span>' : "") + (c.nganh ? '<small>' + esc(c.nganh) + '</small>' : "") + '</div>' +
        '<dl class="ct-tq-so">' +
          '<div><dt>Cộng sự</dt><dd>' + c.slugs.length + ' <small>' + auto + ' bật Auto</small></dd></div>' +
          '<div><dt>Chatbot</dt><dd>' + c.bot_bat + '/' + c.bot + ' <small>đang bật</small></dd></div>' +
          '<div><dt>Việc đang làm</dt><dd>' + (v ? v.dang : "—") + '</dd></div>' +
          '<div><dt>Chờ anh duyệt</dt><dd' + (v && v.cho_duyet ? ' class="ct-do"' : "") + '>' + (v ? v.cho_duyet : "—") + '</dd></div>' +
        '</dl>' +
        '<div class="ct-tq-dong"><span>Hồ sơ công ty:</span> ' + hsTxt + '</div>' +
        (c.cap_nhat ? '<div class="ct-tq-dong"><span>Bản gốc có điều mới:</span> ' + c.cap_nhat + ' bản sao nên cập nhật (menu ⋯ của cộng sự > Cập nhật từ bản gốc)</div>' : "") +
        // 03/12/2026 (chủ máy: "bố cục lại cho gọn"): hai hàng nút gom vào MỘT chân thẻ bám đáy, nên các thẻ cạnh nhau
        // luôn thẳng hàng dù nội dung dài ngắn khác nhau. 3 nút chia đều bề ngang; Cài đặt / Xoá đội ở hàng mảnh bên dưới.
        '<div class="ct-tq-chan"><div class="ct-tq-nut">' +
          '<button type="button" class="ct-nut2" data-tq-doi=""' + esc(c.slug) + '">Xem đội</button>' +
          '<button type="button" class="ct-nut2" data-tq-bang="' + esc(c.slug) + '" data-trang="ket-qua">Kết quả</button>' +
          '<button type="button" class="ct-nut" data-tq-bang="' + esc(c.slug) + '" data-trang="ban-lam-viec">Giao việc</button>' +
        '</div>' +
        '<div class="ct-hang ct-tq-cd">' +
          '<button type="button" class="ct-nut3" data-tq-cai="' + esc(c.slug) + '">' + (window.ic ? window.ic("settings") : "") + 'Cài đặt đội</button>' +
          (c.goc ? "" : '<button type="button" class="ct-nut3 ct-xoa" data-tq-xoa="' + esc(c.slug) + '">Xoá đội</button>') +
        '</div></div></section>';
    }).join("") + '</div>' + (j.ds.some(function (c) { return c.viec === null; }) ? '<p class="ct-mo"><small>Số việc đọc từ Bảng giao việc trên máy này; bảng đặt ngoài (Cloudflare) thì chưa đếm được.</small></p>' : "");
    var daXoa = [];
    try { daXoa = (await goi("/cong-ty/da-xoa?brain=" + encodeURIComponent(brain))).ds || []; } catch (e) { daXoa = []; }
    if (daXoa.length) html += '<div class="ct-tl"><b>Đội đã xoá</b><small class="ct-mo">Cất trong 99-luu-tru, khôi phục được.</small>' + daXoa.map(function (p) {
      return '<div class="ct-hang"><span style="flex:1">' + esc(p.ten) + ' · ' + (p.agents || []).length + ' cộng sự · xoá lúc ' + esc(p.luc) + '</span>' +
        '<button type="button" class="ct-nut2" data-tq-kp="' + esc(p.id) + '">Khôi phục</button></div>';
    }).join("") + '</div>';
    html += '<div class="ct-loi" hidden></div>';
    var hop = khung(html, '<button type="button" class="ct-nut2" data-tq-moi>+ Tạo đội mới</button><button type="button" class="ct-nut2" data-ct-dong>Đóng</button>');
    tieuDe(hop, "Tổng quan các công ty");
    var theo = {}; (j.ds || []).forEach(function (c) { theo[c.slug] = c; });
    hop.querySelectorAll("[data-tq-cai]").forEach(function (b) { b.onclick = function () { moCaiDat(theo[b.dataset.tqCai], opt); }; });
    hop.querySelectorAll("[data-tq-xoa]").forEach(function (b) { b.onclick = function () { moXoaDoi(theo[b.dataset.tqXoa], opt); }; });
    hop.querySelector("[data-tq-moi]").onclick = function () { moNhanBan({ brain: brain, agents: opt.agents || [], workflows: opt.workflows || [], onDone: opt.onDone }); };
    hop.querySelectorAll("[data-tq-kp]").forEach(function (b) {
      b.onclick = async function () {
        b.disabled = true;
        try {
          var k = await goi("/cong-ty/khoi-phuc", { brain: brain, phieu: b.dataset.tqKp });
          await veLai(opt);
          if (k.bo_qua && k.bo_qua.length) alert("Đã khôi phục. Giữ nguyên bản đang có cho: " + k.bo_qua.join(", ") + ".");
          moTongQuan(opt);
        } catch (e) { b.disabled = false; baoLoi(hop, e.message); }
      };
    });
    hop.querySelectorAll("[data-tq-doi]").forEach(function (b) { b.onclick = function () { dong(); if (opt.onLoc) opt.onLoc(b.dataset.tqDoi); }; });
    hop.querySelectorAll("[data-tq-bang]").forEach(function (b) { b.onclick = function () { dong(); moBangCongTy(b.dataset.tqBang, b.dataset.trang); }; });
  }

  // ---------- Cài đặt đội (V4.06): sửa thông tin, thành viên, thêm từ đội khác, thiết lập lại, xoá đội ----------
  function veLai(opt) { return opt.onDone ? Promise.resolve(opt.onDone()).catch(function () {}) : Promise.resolve(); }
  function agentsMoi(opt) { return (opt.layAgents ? opt.layAgents() : opt.agents) || []; }
  // Logo công ty (03/12/2026): ảnh lưu ở máy chủ, `logo` là dấu phiên bản (đổi ảnh thì đổi, trình duyệt tải lại).
  function logoUrl(brain, c) {
    return c && c.logo ? "/cong-ty/logo?brain=" + encodeURIComponent(brain || "brain") + "&slug=" + encodeURIComponent(c.slug || "") + "&v=" + encodeURIComponent(c.logo) : "";
  }
  function chuTat(ten) { return String(ten || "").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0); }).join("").toUpperCase(); }
  // Thu ảnh về tối đa 256px (giữ tỉ lệ) rồi gửi dạng PNG: logo chỉ hiện nhỏ, ảnh gốc vài MB làm chậm cả danh sách.
  function docLogo(tep) {
    return new Promise(function (ok, loi) {
      if (!tep || !/^image\/(png|jpeg|webp|gif)$/.test(tep.type)) { loi(new Error("Logo cần là ảnh PNG, JPG, WEBP hoặc GIF.")); return; }
      var fr = new FileReader();
      fr.onerror = function () { loi(new Error("Không đọc được ảnh.")); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { loi(new Error("Ảnh bị lỗi, chọn ảnh khác.")); };
        im.onload = function () {
          var k = Math.min(1, 256 / Math.max(im.width, im.height)), cv = document.createElement("canvas");
          cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k));
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          ok(cv.toDataURL("image/png"));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(tep);
    });
  }
  function moCaiDat(c, opt) {
    if (!c) return;
    var brain = opt.brain || "brain", ag = agentsMoi(opt).filter(function (a) { return !a.system; });
    W = { buoc: 0 };
    var cua = ag.filter(function (a) { return (a.cong_ty || "") === c.slug; });
    var khac = ag.filter(function (a) { return (a.cong_ty || "") !== c.slug; });
    var dsKhac = DS.filter(function (x) { return x.slug !== c.slug; });
    var nhomKhac = {};
    khac.forEach(function (a) { var k = a.cong_ty || ""; (nhomKhac[k] = nhomKhac[k] || []).push(a); });
    var html =
      '<div class="ct-tl"><b>Thông tin công ty</b>' +
        '<div class="ct-logo-hang"><span class="ct-logo-xem">' + (c.logo ? '<img src="' + esc(logoUrl(brain, c)) + '" alt="">' : esc(chuTat(c.ten))) + '</span>' +
          '<div class="ct-logo-nut"><div class="ct-hang"><button type="button" class="ct-nut2" id="cdLogo">' + (c.logo ? "Đổi logo" : "Gắn logo") + '</button>' +
          (c.logo ? '<button type="button" class="ct-nut3 ct-xoa" id="cdBoLogo">Bỏ logo</button>' : "") + '</div>' +
          '<small class="ct-goi-y">Ảnh PNG, JPG hoặc WEBP, nên là ảnh vuông.</small></div>' +
          '<input type="file" id="cdLogoTep" accept="image/png,image/jpeg,image/webp,image/gif" hidden></div>' +
        '<div class="ct-hang"><input id="cdTen" maxlength="60" value="' + esc(c.ten) + '" placeholder="Tên công ty">' +
        (c.goc ? "" : '<input id="cdNganh" maxlength="120" value="' + esc(c.nganh || "") + '" placeholder="Ngành">') +
        '<button type="button" class="ct-nut" id="cdLuu">Lưu</button></div>' +
        '<small class="ct-goi-y">' + (c.goc ? "Công ty gốc dùng hồ sơ chung của bộ não." : "Thư mục: " + esc(c.thu_muc)) + '</small>' +
      '</div>' +
      '<div class="ct-tl"><b>Thành viên đội (' + cua.length + ')</b>' +
        (cua.length ? cua.map(function (a) {
          return '<div class="ct-cs"><label><span><b>' + esc(a.name || a.slug) + '</b><small>' + esc(a.role || a.slug) + '</small></span></label>' +
            '<button type="button" class="ct-nut2" data-cd-tl="' + esc(a.slug) + '" title="Chọn lại ghi nhớ, lời dặn, tài liệu cho riêng cộng sự này">Thiết lập</button>' +
            (dsKhac.length ? '<select class="ct-chon" data-cd-chuyen="' + esc(a.slug) + '"><option value="">Chuyển sang đội…</option>' +
              dsKhac.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.ten) + '</option>'; }).join("") + '</select>' : "") + '</div>';
        }).join("") : '<div class="ct-trong">Đội chưa có cộng sự nào. Thêm ở mục dưới.</div>') +
      '</div>' +
      '<div class="ct-tl"><b>Thêm cộng sự từ đội khác</b>' +
        '<small class="ct-goi-y" style="white-space:normal">Nhân bản: tạo bản sao, đội kia giữ nguyên người. Chuyển: đưa hẳn cộng sự sang đội này.</small>' +
        '<div class="ct-hang"><button type="button" class="ct-nut" id="cdNhanBan">Nhân bản từ đội khác…</button></div>' +
        (khac.length ? '<div class="ct-hang"><select id="cdChon" class="ct-chon" style="flex:1"><option value="">Chọn cộng sự để chuyển vào…</option>' +
          Object.keys(nhomKhac).map(function (k) {
            return '<optgroup label="' + esc(tenCua(k)) + '">' + nhomKhac[k].map(function (a) { return '<option value="' + esc(a.slug) + '">' + esc(a.name || a.slug) + '</option>'; }).join("") + '</optgroup>';
          }).join("") + '</select><button type="button" class="ct-nut2" id="cdChuyenVao">Chuyển vào</button></div>' : "") +
      '</div>' +
      (c.goc ? "" :
        '<div class="ct-tl"><b>Thiết lập lại</b><div class="ct-hang"><span class="ct-goi-y" style="flex:1;white-space:normal">Làm lại hồ sơ công ty từ mẫu trống. Bản cũ cất ở 01-ho-so/_cu/.</span>' +
          '<button type="button" class="ct-nut2" id="cdLamLai">Làm lại hồ sơ</button></div></div>' +
        '<div class="ct-tl ct-nguy"><b>Xoá đội</b><div class="ct-hang"><span class="ct-goi-y" style="flex:1;white-space:normal">Cất cả đội (' + cua.length + ' cộng sự, quy trình, thư mục công ty) vào lưu trữ. Khôi phục được ở Tổng quan.</span>' +
          '<button type="button" class="ct-nut2 ct-xoa" id="cdXoa">Xoá đội này</button></div></div>') +
      '<div class="ct-loi" hidden></div>';
    var hop = khung(html, '<button type="button" class="ct-nut2" id="cdVe">← Tổng quan</button><button type="button" class="ct-nut2" data-ct-dong>Đóng</button>');
    tieuDe(hop, "Cài đặt đội: " + c.ten);
    var lai = async function () {
      await veLai(opt);
      try { await tai(brain); var j = await goi("/cong-ty/tong-quan?brain=" + encodeURIComponent(brain)); c = (j.ds || []).find(function (x) { return x.slug === c.slug; }) || c; } catch (e) { /* giữ c cũ */ }
      moCaiDat(c, opt);
    };
    hop.querySelector("#cdVe").onclick = function () { moTongQuan(opt); };
    var tepLogo = hop.querySelector("#cdLogoTep");
    hop.querySelector("#cdLogo").onclick = function () { tepLogo.click(); };
    tepLogo.onchange = async function () {
      var tep = tepLogo.files && tepLogo.files[0]; if (!tep) return;
      var b = hop.querySelector("#cdLogo"); b.disabled = true; b.textContent = "Đang lưu…";
      try { var anh = await docLogo(tep); var j = await goi("/cong-ty/logo", { brain: brain, slug: c.slug, anh: anh }); c.logo = j.cong_ty.logo; await lai(); }
      catch (e) { b.disabled = false; b.textContent = c.logo ? "Đổi logo" : "Gắn logo"; baoLoi(hop, e.message); }
    };
    var boLogo = hop.querySelector("#cdBoLogo");
    if (boLogo) boLogo.onclick = async function () {
      boLogo.disabled = true;
      try { await goi("/cong-ty/logo", { brain: brain, slug: c.slug, anh: "" }); c.logo = ""; await lai(); }
      catch (e) { boLogo.disabled = false; baoLoi(hop, e.message); }
    };
    hop.querySelector("#cdLuu").onclick = async function () {
      var b = this, ten = hop.querySelector("#cdTen").value.trim(), ng = hop.querySelector("#cdNganh");
      if (ten.length < 2) { baoLoi(hop, "Tên công ty cần ít nhất 2 ký tự."); return; }
      b.disabled = true;
      try { var j = await goi("/cong-ty/sua", { brain: brain, slug: c.slug, ten: ten, nganh: ng ? ng.value.trim() : null }); c.ten = j.cong_ty.ten; c.nganh = j.cong_ty.nganh; await lai(); }
      catch (e) { b.disabled = false; baoLoi(hop, e.message); }
    };
    hop.querySelectorAll("[data-cd-chuyen]").forEach(function (sel) {
      sel.onchange = async function () {
        if (sel.selectedIndex === 0) return;
        sel.disabled = true;
        try { await goi("/cong-ty/gan", { brain: brain, slug: sel.dataset.cdChuyen, cong_ty: sel.value }); await lai(); }
        catch (e) { sel.disabled = false; baoLoi(hop, e.message); }
      };
    });
    hop.querySelectorAll("[data-cd-tl]").forEach(function (b) {
      b.onclick = function () { var a = cua.find(function (x) { return x.slug === b.dataset.cdTl; }); if (a) moThietLap(a, c, opt); };
    });
    hop.querySelector("#cdNhanBan").onclick = function () {
      moNhanBan({ brain: brain, agents: agentsMoi(opt), workflows: opt.workflows || [], dich: c.slug, onDone: opt.onDone });
    };
    var cv = hop.querySelector("#cdChuyenVao");
    if (cv) cv.onclick = async function () {
      var s = hop.querySelector("#cdChon").value; if (!s) { baoLoi(hop, "Chọn một cộng sự trước."); return; }
      cv.disabled = true;
      try { await goi("/cong-ty/gan", { brain: brain, slug: s, cong_ty: c.slug }); await lai(); }
      catch (e) { cv.disabled = false; baoLoi(hop, e.message); }
    };
    var ll = hop.querySelector("#cdLamLai");
    if (ll) ll.onclick = async function () {
      if (ll.dataset.chac !== "1") { ll.dataset.chac = "1"; ll.textContent = "Bấm lần nữa để làm lại"; return; }
      ll.disabled = true;
      try { await goi("/cong-ty/lam-lai-ho-so", { brain: brain, slug: c.slug }); ll.textContent = "Đã làm lại hồ sơ"; }
      catch (e) { ll.disabled = false; baoLoi(hop, e.message); }
    };
    var xd = hop.querySelector("#cdXoa");
    if (xd) xd.onclick = function () { moXoaDoi(c, opt); };
  }

  // ---------- Thiết lập lại một cộng sự sau khi đã tạo công ty: cùng giao diện bước 3 nhân bản (Kiến thức mang theo) ----------
  async function moThietLap(a, c, opt) {
    var brain = opt.brain || "brain";
    var TD = "Thiết lập: " + (a.name || a.slug);
    W = { buoc: 0 };
    var veCaiDat = function () { moCaiDat(c, opt); };
    tieuDe(khung('<div class="ct-dang">Đang đọc ghi nhớ, lời dặn và tài liệu của ' + esc(a.name || a.slug) + '…</div>', ""), TD);
    var x;
    try { await tai(brain); x = await goi("/cong-ty/thiet-lap/xem", { brain: brain, slug: a.slug }); }
    catch (e) {
      var h0 = khung('<div class="ct-loi">' + esc(e.message) + '</div>', '<button type="button" class="ct-nut2" id="tlVe">← Cài đặt đội</button><span></span>');
      tieuDe(h0, TD); h0.querySelector("#tlVe").onclick = veCaiDat; return;
    }
    var tenCu = x.goc && x.goc.cong_ty && x.goc.cong_ty !== "Công ty gốc" && x.goc.cong_ty !== x.cong_ty.ten ? x.goc.cong_ty : "";
    var T = { giu: {}, ld: { che: "giu" }, tl: false, sk: {}, thay: [[tenCu, x.cong_ty.ten || tenCua(c.slug)]], pl: null, mo: true };
    x.muc_goc.concat(x.muc_rieng).forEach(function (m) { T.giu[m.id] = !!m.da_co; });
    var muc = x.muc_goc.concat(x.muc_rieng);
    var cho = W;
    function vietLai() {
      T.ld.trang = "dang"; ve();
      goi("/cong-ty/viet-lai", { brain: brain, slug: x.goc ? x.goc.slug : x.slug, ten_cu: x.goc ? tenCu : "", ten_moi: x.cong_ty.ten || c.ten, nganh: x.cong_ty.nganh || c.nganh || "" })
        .then(function (j) {
          // Viết từ lời dặn bản gốc: tên bản gốc trong bài đổi thành tên cộng sự này.
          var doi = function (t) { return x.goc && x.goc.ten && x.goc.ten !== x.ten ? String(t || "").split(x.goc.ten).join(x.ten) : String(t || ""); };
          T.ld.trang = "xong"; T.ld.role = doi(j.role); T.ld.body = doi(j.body); T.ld.sot = j.con_sot || [];
        })
        .catch(function (e) { T.ld.trang = "loi"; T.ld.loi = e.message; })
        .then(function () { if (W === cho) { W.giuCuon = true; ve(); } });
    }
    function loiDan() {
      var ld = T.ld;
      var h = '<div class="ct-ld"><div class="ct-ld-dau"><b>Lời dặn (vai trò, cách làm)</b> <small>' + (x.loi_dan || 0).toLocaleString("vi-VN") + ' ký tự</small>' +
        '<label><input type="radio" name="tl_ld" data-tl-ld value="ai"' + (ld.che === "ai" ? " checked" : "") + '> AI viết lại bản chung</label>' +
        '<label><input type="radio" name="tl_ld" data-tl-ld value="giu"' + (ld.che === "giu" ? " checked" : "") + '> Giữ nguyên</label></div>';
      if (ld.che === "giu") return h + '<div class="ct-ld-chu">Giữ nguyên lời dặn ' + esc(x.ten) + ' đang dùng.</div></div>';
      if (ld.trang === "dang") return h + '<div class="ct-ld-chu">AI đang viết lại bản chung' + (x.goc ? " từ bản gốc " + esc(x.goc.ten) : "") + ' cho ' + esc(x.cong_ty.ten || c.ten) + ' (bỏ sản phẩm, giá, lịch, địa chỉ của công ty cũ, giữ vai trò và cách làm)…</div></div>';
      if (ld.trang === "loi") return h + '<div class="ct-ld-chu loi">' + esc(ld.loi) + ' <button type="button" class="ct-nut3" id="tlLdLai">Thử lại</button></div></div>';
      return h + '<div class="ct-ld-chu">Bản viết lại (anh sửa thẳng được):</div>' +
        ((ld.sot || []).length ? '<div class="ct-ld-chu loi">Còn sót, anh xem lại: ' + esc(ld.sot.join(", ")) + '</div>' : "") +
        '<input class="ct-ld-vai" id="tlVai" value="' + esc(ld.role || "") + '" title="Vai trò">' +
        '<textarea class="ct-ld-than" id="tlThan" rows="8">' + esc(ld.body || "") + '</textarea></div>';
    }
    function dong1(m) {
      var g = !!T.giu[m.id], kq = (T.pl && T.pl.ket_qua) || {}, loai = kq[m.id] ? kq[m.id].loai : "";
      return '<label class="ct-muc' + (g ? " giu" : "") + '"><input type="checkbox" data-tl-giu="' + esc(m.id) + '"' + (g ? " checked" : "") + (m.khoa ? " disabled" : "") + '>' +
        '<span>' + (loai ? '<i class="ct-loai ' + loai + '">' + (loai === "chung" ? "Chung" : "Riêng cty cũ") + '</i>' : "") +
        '<i class="ct-nguon">' + (m.nguon === "luat" ? "Luật anh dặn" : "Bài học") + '</i>' +
        (m.id.indexOf("g:") === 0 && !m.da_co ? '<i class="ct-nguon">Chưa có</i>' : "") + esc(m.text) +
        (m.khoa ? ' <small>(trong kho bài học, quên ở trang Tự học)</small>' : "") +
        (kq[m.id] && kq[m.id].ly_do ? ' <small>' + esc(kq[m.id].ly_do) + '</small>' : "") + '</span></label>';
    }
    function ve() {
      if (W !== cho) return;
      var giu = muc.filter(function (m) { return T.giu[m.id]; }).length;
      var them = muc.filter(function (m) { return T.giu[m.id] && !m.da_co; }).length, quen = muc.filter(function (m) { return !T.giu[m.id] && m.da_co; }).length;
      var html = '<p class="ct-mo">Chọn lại cho riêng <b>' + esc(x.ten) + '</b> ở ' + esc(x.cong_ty.ten || c.ten) + ', lúc nào cũng được. <b>Ghi nhớ</b>: tick là có, bỏ tick là quên' +
        (x.goc ? ', kể cả điều lúc nhân bản anh chưa chọn (bản gốc: <b>' + esc(x.goc.ten) + '</b>' + (x.goc.cong_ty ? ", " + esc(x.goc.cong_ty) : "") + ')' : "") + '. Lưu xong vẫn hoàn tác được.</p>';
      var pl = T.pl || {};
      if (pl.dang) html += '<div class="ct-ai">AI đang xếp từng ghi nhớ vào "cách làm chung" hay "riêng công ty cũ"… (anh vẫn tick tay được)</div>';
      else if (pl.loi) html += '<div class="ct-ai loi">Chưa xếp được bằng AI (' + esc(pl.loi) + '). Anh tick theo ý mình.</div>';
      else if (pl.nguon && pl.nguon !== "rong") html += '<div class="ct-ai xong">' + (pl.nguon === "doan" ? "Em đã đoán theo từ khoá" : "AI đã xếp xong") + ': dòng <b>chung</b> và dòng <b>riêng công ty cũ</b> được gắn nhãn. Dòng đã có vẫn giữ, dòng chưa có thì anh tick để thêm.</div>';
      var dsG = x.muc_goc.map(dong1).join(""), dsR = x.muc_rieng.map(dong1).join("");
      html += '<details class="ct-kt" id="tlKt"' + (T.mo ? " open" : "") + '><summary><b>' + esc(x.ten) + '</b> <small>giữ ' + giu + '/' + muc.length + ' ghi nhớ' +
        (x.tai_lieu_goc ? " · bản gốc có " + x.tai_lieu_goc + " tài liệu đính kèm" : "") + '</small>' +
        (muc.length ? '<span class="ct-hang ct-nho"><button type="button" class="ct-nut3" data-tl-tat="1">Giữ hết</button><button type="button" class="ct-nut3" data-tl-tat="0">Quên hết</button></span>' : "") +
        '</summary>' + loiDan() +
        (dsG ? (x.muc_rieng.length ? '<div class="ct-trong">Từ bản gốc ' + esc(x.goc.ten) + '</div>' : "") + dsG : "") +
        (dsR ? '<div class="ct-trong">' + esc(x.ten) + ' tự có ở ' + esc(x.cong_ty.ten || c.ten) + '</div>' + dsR : "") +
        (muc.length ? "" : '<div class="ct-trong">Cộng sự này chưa có ghi nhớ nào.</div>') + '</details>';
      if (x.tai_lieu_thieu) html += '<label class="ct-muc ct-tl"><input type="checkbox" id="tlTL"' + (T.tl ? " checked" : "") + '><span><b>Mang theo tài liệu đính kèm của công ty cũ</b> (' + x.tai_lieu_thieu + ' tài liệu bản gốc chưa có ở đây; thường nên bỏ: tài liệu sản phẩm, bảng giá của công ty cũ).</span></label>';
      if (x.ky_nang.length) html += '<div class="ct-kt"><b>Kỹ năng bản gốc chưa có (' + x.ky_nang.length + ')</b>' + x.ky_nang.map(function (s) {
        return '<label class="ct-muc' + (T.sk[s] ? " giu" : "") + '"><input type="checkbox" data-tl-sk="' + esc(s) + '"' + (T.sk[s] ? " checked" : "") + '><span><code>' + esc(s) + '</code></span></label>';
      }).join("") + '</div>';
      html += '<div class="ct-thay"><b>Đổi tên trong lời dặn và ghi nhớ được thêm</b><small>Ví dụ đổi tên công ty, tên thương hiệu cũ sang mới. Để trống ô "cũ" thì bỏ qua.</small>' +
        T.thay.map(function (p, i) { return '<div class="ct-hang"><input data-tl-thay="' + i + '" data-v="0" value="' + esc(p[0]) + '" placeholder="Chữ cũ (ví dụ: Học Viện TISA)"><span>→</span><input data-tl-thay="' + i + '" data-v="1" value="' + esc(p[1]) + '" placeholder="Chữ mới"></div>'; }).join("") +
        (T.thay.length < 6 ? '<button type="button" class="ct-nut3" id="tlThemThay">+ Thêm cặp chữ</button>' : "") + '</div>';
      html += '<div class="ct-hang"><span class="ct-goi-y" style="flex:1;white-space:normal">Muốn tự sửa vai trò, lời dặn, kỹ năng hoặc gắn tài liệu mới trong bộ não:</span><button type="button" class="ct-nut3" id="tlSua">Mở trình sửa cộng sự</button></div>';
      html += '<div class="ct-loi" hidden></div>';
      var doi = them || quen || T.ld.che === "ai" || T.tl || Object.keys(T.sk).some(function (k) { return T.sk[k]; });
      var hop = khung(html, '<button type="button" class="ct-nut2" id="tlVe">← Cài đặt đội</button><span class="ct-dem">Giữ ' + giu + '/' + muc.length + ' ghi nhớ' +
        (them ? " · thêm " + them : "") + (quen ? " · quên " + quen : "") + '</span><button type="button" class="ct-nut" id="tlLuu"' + (doi && !(T.ld.che === "ai" && T.ld.trang !== "xong") ? "" : " disabled") + '>Lưu thiết lập</button>');
      tieuDe(hop, TD);
      function lai() { W.giuCuon = true; ve(); }
      hop.querySelector("#tlVe").onclick = function () { if (!W.dangChay) veCaiDat(); };
      var kt = hop.querySelector("#tlKt"); if (kt) kt.addEventListener("toggle", function () { T.mo = kt.open; });
      hop.querySelectorAll("[data-tl-giu]").forEach(function (i) { i.onchange = function () { T.giu[i.dataset.tlGiu] = i.checked; lai(); }; });
      hop.querySelectorAll("[data-tl-tat]").forEach(function (b) { b.onclick = function (e) { e.preventDefault(); muc.forEach(function (m) { if (!m.khoa) T.giu[m.id] = b.dataset.tlTat === "1"; }); lai(); }; });
      hop.querySelectorAll("[data-tl-ld]").forEach(function (r) { r.onchange = function () { T.ld.che = r.value; if (r.value === "ai" && T.ld.trang !== "xong" && T.ld.trang !== "dang") vietLai(); else lai(); }; });
      var ll = hop.querySelector("#tlLdLai"); if (ll) ll.onclick = function (e) { e.preventDefault(); vietLai(); };
      var vai = hop.querySelector("#tlVai"); if (vai) vai.oninput = function () { T.ld.role = vai.value; };
      var than = hop.querySelector("#tlThan"); if (than) than.oninput = function () { T.ld.body = than.value; };
      var tl = hop.querySelector("#tlTL"); if (tl) tl.onchange = function () { T.tl = tl.checked; lai(); };
      hop.querySelectorAll("[data-tl-sk]").forEach(function (i) { i.onchange = function () { T.sk[i.dataset.tlSk] = i.checked; lai(); }; });
      hop.querySelectorAll("[data-tl-thay]").forEach(function (i) { i.oninput = function () { T.thay[+i.dataset.tlThay][+i.dataset.v] = i.value; }; });
      var tt = hop.querySelector("#tlThemThay"); if (tt) tt.onclick = function () { T.thay.push(["", ""]); lai(); };
      hop.querySelector("#tlSua").onclick = function () {
        if (!window.TISAStudio || !window.TISAStudio.editAgent) { baoLoi(hop, "Trình sửa cộng sự chưa tải xong, thử lại sau giây lát."); return; }
        var ag = agentsMoi(opt).find(function (y) { return y.slug === a.slug; }) || a;
        dong(); window.TISAStudio.editAgent(ag, { onSaved: function () { return veLai(opt); } });
      };
      hop.querySelector("#tlLuu").onclick = async function () {
        var b = this; b.disabled = true; W.dangChay = true;
        try {
          var j = await goi("/cong-ty/thiet-lap/ap", { brain: brain, slug: x.slug,
            giu: muc.filter(function (m) { return T.giu[m.id]; }).map(function (m) { return m.id; }),
            loi_dan: T.ld.che === "ai" && T.ld.trang === "xong" ? { role: T.ld.role || "", body: T.ld.body || "" } : null,
            tai_lieu: T.tl, ky_nang: x.ky_nang.filter(function (s) { return T.sk[s]; }),
            thay: T.thay.filter(function (p) { return p[0] && p[0].trim(); }) });
          W.dangChay = false; await veLai(opt); xong(j.phieu || {});
        } catch (e) { W.dangChay = false; b.disabled = false; baoLoi(hop, e.message); }
      };
    }
    function xong(p) {
      var ds = [];
      if (p.so_muc) ds.push("Thêm " + p.so_muc + " ghi nhớ từ bản gốc.");
      if (p.so_quen) ds.push("Quên " + p.so_quen + " ghi nhớ.");
      if (p.loi_dan) ds.push("Lời dặn mới đã thay lời dặn cũ.");
      if (p.tai_lieu) ds.push("Thêm " + p.tai_lieu + " tài liệu đính kèm của bản gốc.");
      if ((p.ky_nang || []).length) ds.push("Thêm " + p.ky_nang.length + " kỹ năng.");
      var hop = khung('<div class="ct-xong"><b>Đã lưu thiết lập cho ' + esc(p.ten || x.ten) + '.</b></div><ul class="ct-luu-y">' + ds.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + '</ul>',
        '<button type="button" class="ct-nut2" id="tlHuy">Hoàn tác</button><button type="button" class="ct-nut" id="tlXong">Xong</button>');
      tieuDe(hop, TD);
      hop.querySelector("#tlXong").onclick = veCaiDat;
      hop.querySelector("#tlHuy").onclick = async function () {
        this.disabled = true;
        try { await goi("/cong-ty/cap-nhat/huy", { brain: brain, phieu: p.id }); await veLai(opt); moThietLap(a, c, opt); }
        catch (e) { this.disabled = false; window.alert(e.message); }
      };
    }
    ve();
    var can = x.muc_goc.filter(function (m) { return !m.da_co; });
    if (can.length) {
      T.pl = { dang: true }; ve();
      try { T.pl = await goi("/cong-ty/phan-loai", { items: can.map(function (m) { return { id: m.id, text: m.text }; }), ten_cu: tenCu }); }
      catch (e) { T.pl = { loi: e.message }; }
      if (W === cho) { W.giuCuon = true; ve(); }
    }
  }

  function moXoaDoi(c, opt) {
    if (!c || c.goc) return;
    var brain = opt.brain || "brain";
    W = { buoc: 0 };
    var html = '<p class="ct-xong">Xoá đội <b>' + esc(c.ten) + '</b>?</p>' +
      '<ul class="ct-luu-y">' +
        '<li>' + (c.slugs || []).length + ' cộng sự của đội nghỉ việc, được cất vào <code>99-luu-tru/xoa-cong-ty/</code> cùng ghi nhớ.</li>' +
        '<li>Quy trình của đội và thư mục <code>' + esc(c.thu_muc || ("cong-ty/" + c.slug)) + '</code> (hồ sơ, kết quả) cất theo.</li>' +
        (c.bot ? '<li class="ct-do">Đội có ' + c.bot + ' chatbot: chatbot sẽ không còn cộng sự trả lời khách. Nên tắt chatbot trước.</li>' : "") +
        '<li>Đội khác không bị ảnh hưởng. Khôi phục được ở Tổng quan > Đội đã xoá (cộng sự về lại ở trạng thái tắt Auto).</li>' +
      '</ul>' +
      '<p class="ct-mo">Gõ tên công ty để xác nhận: <b>' + esc(c.ten) + '</b></p>' +
      '<div class="ct-hang"><input id="xdTen" autocomplete="off" placeholder="' + esc(c.ten) + '"></div>' +
      '<div class="ct-loi" hidden></div>';
    var hop = khung(html, '<button type="button" class="ct-nut2" id="xdHuy">Huỷ</button><button type="button" class="ct-nut ct-nut-xoa" id="xdOk" disabled>Xoá đội</button>');
    tieuDe(hop, "Xoá đội");
    var ok = hop.querySelector("#xdOk"), o = hop.querySelector("#xdTen");
    o.oninput = function () { ok.disabled = o.value.trim().toLowerCase() !== String(c.ten).trim().toLowerCase(); };
    o.focus();
    hop.querySelector("#xdHuy").onclick = function () { moTongQuan(opt); };
    ok.onclick = async function () {
      ok.disabled = true; W.dangChay = true;
      try {
        await goi("/cong-ty/xoa", { brain: brain, slug: c.slug });
        W.dangChay = false;
        try { if (localStorage.getItem("dq.congTy") === c.slug) localStorage.removeItem("dq.congTy"); } catch (e) {}
        await veLai(opt);
        moTongQuan(opt);
      } catch (e) { W.dangChay = false; ok.disabled = false; baoLoi(hop, e.message); }
    };
  }

  window.TISACongTy = { tai: tai, ds: function () { return DS; }, daTai: function () { return daTai; }, tenCua: tenCua,
    nhieu: nhieu, nhanHtml: nhanHtml, hopLoc: hopLoc, thanhHtml: thanhHtml, moNhanBan: moNhanBan, moChuyen: moChuyen,
    moCapNhat: moCapNhat, moTongQuan: moTongQuan, moBangCongTy: moBangCongTy,
    moCaiDat: moCaiDat, logoUrl: logoUrl };
})();
