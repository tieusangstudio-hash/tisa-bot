/* Coach 1:1 V3.86: trang lộ trình 10 chặng.
   Dữ liệu học viên nằm ở 3 khóa trong cùng kho của bảng sơ đồ (máy trung tâm của thầy):
     hs_main  { v, f: {mã trường: chữ}, nop: {chặng: lúc nộp}, bc: báo cáo chẩn đoán, bc_luc }   học viên ghi (thầy cũng sửa được)
     hs_duyet { c: {chặng: {tt: "qua"|"sua", luc, loi}} }                                            chỉ thầy ghi
     hs_chat  { m: [{t, r: "u"|"a", x, by, k}] }                                                      hội thoại với Trợ lý Coach
   Ghi kèm seq cũ (base); ai ghi trên bản cũ thì nhận conflict, trang lấy bản mới rồi đè lại đúng những ô mình vừa sửa. */
(function () {
  "use strict";
  var CFG = window.COACH_BOARD || {}, DL = window.COACH_DL, TC = window.CoachTC, BCV = window.CoachBaoCao;
  var ADMIN = !!CFG.admin, BASE = CFG.base || "/tisa-coach/api/board", Q = CFG.q || "";
  var NGUOI = CFG.nguoi || {};
  var KEYS = ["hs_main", "hs_duyet", "hs_chat"];
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function bayGio() { return new Date().toISOString(); }
  function luc(iso) {
    if (!iso) return "";
    var d = new Date(iso); if (isNaN(d)) return "";
    var s = (Date.now() - d) / 1000;
    if (s < 60) return "vừa xong"; if (s < 3600) return Math.floor(s / 60) + " phút trước"; if (s < 86400) return Math.floor(s / 3600) + " giờ trước";
    return d.toLocaleDateString("vi-VN") + " " + d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }
  function toast(t, loi) {
    var d = document.createElement("div"); d.textContent = t; if (loi) d.className = "loi";
    $("ca-toast").appendChild(d); setTimeout(function () { d.remove(); }, loi ? 5200 : 3000);
  }

  // ------------------------------------------------------------------ kho đồng bộ
  function rong(k) { return k === "hs_main" ? { v: 1, f: {}, nop: {} } : k === "hs_duyet" ? { c: {} } : { m: [] }; }
  var D = { hs_main: rong("hs_main"), hs_duyet: rong("hs_duyet"), hs_chat: rong("hs_chat") };
  var SEQ = { hs_main: 0, hs_duyet: 0, hs_chat: 0 };
  var BAN = { hs_main: {}, hs_duyet: {}, hs_chat: {} };   // đường dẫn đã sửa chưa lưu -> số lần sửa
  var dem = 0, head = 0, chiXem = false, dangLuu = {}, hen = {}, peer = null, tinhTrang = "ok";

  function api(duong, opt) {
    return fetch(BASE + "/" + duong, Object.assign({ credentials: "same-origin", cache: "no-store", headers: { "content-type": "application/json" } }, opt || {}))
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "Máy chủ trả lỗi " + r.status }; }).then(function (j) { j._st = r.status; return j; }); });
  }
  // đường dẫn 2 tầng "nhánh|khóa" (khóa có thể chứa dấu chấm), "bc|" là cả nhánh bc
  function layP(o, p) { var i = p.indexOf("|"), a = p.slice(0, i), b = p.slice(i + 1); return b ? (o[a] || {})[b] : o[a]; }
  function datP(o, p, v) {
    var i = p.indexOf("|"), a = p.slice(0, i), b = p.slice(i + 1);
    if (!b) { if (v === undefined) delete o[a]; else o[a] = v; return; }
    if (!o[a] || typeof o[a] !== "object") o[a] = {};
    if (v === undefined || v === null) delete o[a][b]; else o[a][b] = v;
  }
  function docV(v, k) { try { var o = JSON.parse(v); return o && typeof o === "object" ? o : rong(k); } catch (e) { return rong(k); } }
  function gopChat(a, b) {
    var m = {}, ra = [];
    (a.m || []).concat(b.m || []).forEach(function (x) { if (x && x.t) m[x.t + x.r + (x.by || "")] = x; });
    Object.keys(m).forEach(function (k) { ra.push(m[k]); });
    ra.sort(function (x, y) { return x.t < y.t ? -1 : x.t > y.t ? 1 : 0; });
    return { m: ra.slice(-300) };
  }
  function nenLai(k, srv) { // lấy bản máy chủ, đè lại những gì mình đang sửa
    if (k === "hs_chat") { D[k] = gopChat(srv, D[k]); return; }
    var moi = JSON.parse(JSON.stringify(srv || rong(k)));
    Object.keys(BAN[k]).forEach(function (p) { datP(moi, p, layP(D[k], p)); });
    D[k] = moi;
  }
  function dat(k, p, v) {
    if (chiXem) return;
    datP(D[k], p, v);
    BAN[k][p] = ++dem;
    hienTinhTrang("luu");
    clearTimeout(hen[k]); hen[k] = setTimeout(function () { luu(k); }, 700);
  }
  function luu(k) {
    if (dangLuu[k]) { dangLuu[k] = 2; return; }
    var chup = {}; Object.keys(BAN[k]).forEach(function (p) { chup[p] = BAN[k][p]; });
    if (!Object.keys(chup).length) return;
    dangLuu[k] = 1;
    api("put", { method: "POST", body: JSON.stringify({ items: [{ k: k, v: JSON.stringify(D[k]), base: SEQ[k] }] }) }).then(function (j) {
      var lai = dangLuu[k] === 2; dangLuu[k] = 0;
      if (!j.ok) {
        if (j._st === 403 && j.readOnly) { chiXem = true; veTatCa(); }
        hienTinhTrang("loi"); toast(j.error || "Chưa lưu được, đang thử lại…", true);
        setTimeout(function () { luu(k); }, 4000); return;
      }
      var ap = (j.applied || []).filter(function (x) { return x.k === k; })[0];
      var xung = (j.conflicts || []).filter(function (x) { return x.k === k; })[0];
      if (ap) {
        SEQ[k] = ap.seq;
        Object.keys(chup).forEach(function (p) { if (BAN[k][p] === chup[p]) delete BAN[k][p]; });
      } else if (xung) {
        SEQ[k] = xung.seq; nenLai(k, docV(xung.v, k)); lai = true;
      } else if ((j.rejected || []).length) {
        toast("Máy chủ từ chối lưu (" + (j.rejected[0].why || "") + ").", true);
        Object.keys(chup).forEach(function (p) { delete BAN[k][p]; });
      }
      if (lai || Object.keys(BAN[k]).length) luu(k);
      else if (!KEYS.some(function (x) { return Object.keys(BAN[x]).length; })) hienTinhTrang("ok");
    }, function () { dangLuu[k] = 0; hienTinhTrang("loi"); setTimeout(function () { luu(k); }, 4000); });
  }
  function hienTinhTrang(s) {
    tinhTrang = s; var el = $("ca-st"); el.dataset.s = s;
    el.querySelector("span").textContent = s === "ok" ? "Đã lưu" : s === "luu" ? "Đang lưu…" : "Mất kết nối";
  }
  function napLan1() {
    return api("sync?since=999999999999&ping=1").then(function (j) {
      if (!j.ok) throw j;
      head = j.head || 0; chiXem = !!j.readOnly; peer = j.peerSeen;
      return api("get?keys=" + KEYS.join(","));
    }).then(function (j) {
      if (!j.ok) throw j;
      (j.items || []).forEach(function (it) { if (it.v) { D[it.k] = docV(it.v, it.k); SEQ[it.k] = it.seq; } });
    });
  }
  var canVe = false;
  function hoi() {
    return api("sync?since=" + head + "&ping=1").then(function (j) {
      if (!j.ok) { if (j._st === 403 || j._st === 503) hienTinhTrang("loi"); return; }
      peer = j.peerSeen; hienPeer();
      var doi = false;
      (j.items || []).forEach(function (it) {
        if (KEYS.indexOf(it.k) < 0 || it.seq <= SEQ[it.k]) return;
        var v = it.v ? docV(it.v, it.k) : rong(it.k);
        if (Object.keys(BAN[it.k]).length || it.k === "hs_chat") nenLai(it.k, v); else D[it.k] = v;
        SEQ[it.k] = it.seq; doi = true;
      });
      head = j.seq || head;
      if (tinhTrang === "loi" && !KEYS.some(function (x) { return Object.keys(BAN[x]).length; })) hienTinhTrang("ok");
      if (doi) { canVe = true; veNeuRanh(); }
      if (j.more) return hoi();
    }, function () { hienTinhTrang("loi"); });
  }
  function veNeuRanh() {
    if (!canVe) return;
    var a = document.activeElement;
    veThanhSo(); veLoTrinh(); veTroLy();
    if (a && $("ca-bai").contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return; // đang gõ: chờ rời ô rồi vẽ lại
    canVe = false; veBai();
  }
  function hienPeer() {
    var el = $("ca-peer"), t = peer ? (Date.now() - new Date(peer)) / 1000 : 1e9;
    el.hidden = !(t < 90);
    el.querySelector("span").textContent = ADMIN ? "Học viên đang mở" : "Thầy đang xem";
  }

  // ------------------------------------------------------------------ trạng thái chặng
  function F(ma) { var v = (D.hs_main.f || {})[ma]; return v == null ? "" : String(v); }
  function datF(ma, v) { dat("hs_main", "f|" + ma, v === "" ? undefined : v); }
  function trangThai() {
    var nop = D.hs_main.nop || {}, c = D.hs_duyet.c || {}, st = {}, hien = 10;
    for (var n = 1; n <= 10; n++) {
      var d = c[n] || {}, np = nop[n] || "";
      var s = { nop: np, d: d };
      s.qua = n === 1 ? !!np : d.tt === "qua";
      s.cho = n > 1 && !!np && (!d.luc || np > d.luc);
      s.sua = !s.cho && d.tt === "sua";
      s.mo = n === 1 || st[n - 1].qua;
      st[n] = s;
    }
    for (n = 1; n <= 10; n++) if (!st[n].qua) { hien = n; break; }
    st.hien = hien;
    st.soQua = Object.keys(st).filter(function (k) { return +k && st[k].qua; }).length;
    return st;
  }
  var CHON = null, TAB = "lt";

  // ------------------------------------------------------------------ hồ sơ cho AI
  function vaoTC() {
    var bd, cd;
    try { bd = JSON.parse(F("tc.bd") || "null"); } catch (e) { bd = null; }
    try { cd = JSON.parse(F("tc.cd") || "null"); } catch (e) { cd = null; }
    var sp; try { sp = JSON.parse(F("tc.sp") || "null"); } catch (e) { sp = null; }
    return { che_do: F("tc.che_do") || "mot", don_vi: F("tc.don_vi") || "sản phẩm", sp: sp || [{ ten: "", gia: "", von: "", ty: "" }, { ten: "", gia: "", von: "", ty: "" }, { ten: "", gia: "", von: "", ty: "" }],
      ln: F("tc.ln"), gia: F("tc.gia"), von: F("tc.von"), sp_don: F("tc.sp_don") || "1", chot: F("tc.chot") || "20", ngay: F("tc.ngay") || "30",
      dt_hien_tai: F("tc.dt_ht"), bd: bd || DL.CP_BIEN_DOI.map(function (r, i) { return Object.assign({ qc: i === DL.CP_BIEN_DOI.length - 1 }, r); }), cd: cd || DL.CP_CO_DINH.slice() };
  }
  function soCauDaTL() { return DL.CAU_HOI.filter(function (q) { return F("cd." + q.id).trim(); }).length; }
  function hoSo(kieu) {
    var st = trangThai(), out = ["Học viên: " + (CFG.ten || "")];
    out.push("Tiến độ: đang ở chặng " + st.hien + "; đã qua " + st.soQua + "/10 chặng.");
    var tatCa = kieu === "phong_van";
    var cau = DL.CAU_HOI.filter(function (q) { return tatCa || F("cd." + q.id).trim(); }).map(function (q) {
      return "[" + q.id + "] " + q.hoi + "\n→ " + (F("cd." + q.id).trim() || "(chưa trả lời)");
    });
    out.push("BỘ CÂU HỎI CHẨN ĐOÁN" + (tatCa ? "" : " (các câu đã trả lời)") + ":\n" + (cau.join("\n") || "(chưa trả lời câu nào)"));
    var o = TC.tinh(vaoTC());
    if (!o.thieu.length) out.push("BẢNG TÀI CHÍNH (chặng 3, tính bằng công thức):\n" + TC.tomTat(o) + "\nCảnh báo: " + o.canh_bao.map(function (c) { return c.t; }).join(" | "));
    if (F("tc.cam_ket")) out.push("CAM KẾT MỖI NGÀY: " + F("tc.cam_ket"));
    var bc = D.hs_main.bc;
    if (bc && kieu !== "bao_cao") {
      out.push("BÁO CÁO CHẨN ĐOÁN ĐÃ LẬP: " + (bc.tom_tat || "") +
        "\nThiếu sót: " + (bc.thieu_sot || []).map(function (x) { return x.van_de; }).join("; ") +
        "\nHệ thống ưu tiên: " + (bc.he_thong || []).filter(function (x) { return x.uu_tien === 1; }).map(function (x) { return x.ten + " (chặng " + x.chang + ")"; }).join("; "));
    }
    for (var n = 4; n <= 10; n++) if (F("bai." + n).trim()) out.push("BÀI LÀM CHẶNG " + n + ":\n" + F("bai." + n).trim().slice(0, 2500));
    var c = D.hs_duyet.c || {};
    Object.keys(c).forEach(function (n) { if (c[n].loi) out.push("Thầy nhận xét chặng " + n + ": " + c[n].loi); });
    return out.join("\n\n");
  }

  // ------------------------------------------------------------------ vẽ: thanh số liệu, lộ trình
  function veThanhSo() {
    var o = TC.tinh(vaoTC()), st = trangThai(), H = TC.hienTien, S = TC.hienSo, P = TC.hienPt;
    var td = '<div class="o td" data-di="' + st.hien + '"><small>Tiến độ lộ trình</small><b>' + st.soQua + '/10 chặng</b><div class="bar"><i style="width:' + st.soQua * 10 + '%"></i></div></div>';
    if (o.thieu.length || !o.sp_can) { $("ca-so").innerHTML = td + '<div class="goi">Hoàn thành chặng 3 (Mục tiêu tài chính) để thấy các con số mục tiêu ở đây.</div>'; return; }
    var oo = [["Lợi nhuận mục tiêu", H(o.ln) + "/th"], ["Doanh thu cần", H(o.dt_can) + "/th"], ["Cần bán", S(o.sp_can) + " " + (o.dv === "sản phẩm" ? "sp" : o.dv)],
      ["Đơn mỗi ngày", S(o.don_ngay)], ["Tỷ suất lợi nhuận", P(o.ty_suat_ln)], ["Hòa vốn", S(o.hoa_von_sp) + " sp"], ["QC tối đa / đơn", H(o.cpa_hoa_von)]];
    $("ca-so").innerHTML = td + oo.map(function (x) { return '<div class="o" data-di="3"><small>' + x[0] + "</small><b>" + x[1] + "</b></div>"; }).join("");
  }
  function veLoTrinh() {
    var st = trangThai();
    $("ca-lt").innerHTML = "<h3>Lộ trình 10 chặng</h3>" + DL.CHANG.map(function (c) {
      var s = st[c.so], cls = s.qua ? "qua" : s.cho ? "cho" : s.sua ? "sua" : c.so === st.hien ? "dang" : !s.mo ? "khoa" : "";
      var so = s.qua ? "✓" : !s.mo ? "🔒" : c.so;
      var nhan = s.cho ? '<span class="nhan cho">Chờ thầy duyệt</span>' : s.sua ? '<span class="nhan sua">Thầy yêu cầu sửa</span>' : "";
      return '<button class="ca-st ' + cls + '" data-ch="' + c.so + '"' + (c.so === CHON ? ' aria-current="true"' : "") + '><span class="so">' + so + "</span><span><b>" + esc(c.ten) + "</b><small>" + esc(c.ngan) + "</small>" + nhan + "</span></button>";
    }).join("");
  }

  // ------------------------------------------------------------------ vẽ: khu làm bài
  function suaDuoc(n) { var st = trangThai(); return !chiXem && (ADMIN || st[n].mo); }
  function dauChang(c) {
    return '<div class="ch-dau"><div class="k">Chặng ' + c.so + "/10</div><h2>" + esc(c.ten) + "</h2><p>" + esc(c.muc_tieu) + "</p>" +
      c.dau_ra.map(function (x) { return '<span class="ch-chip">✓ ' + esc(x) + "</span>"; }).join("") + "</div>";
  }
  function veBai() {
    var st = trangThai(); if (!CHON) CHON = st.hien;
    var c = DL.CHANG[CHON - 1], h = dauChang(c);
    if (!st[CHON].mo && !ADMIN) h += '<div class="ch-khoa">🔒 Chặng này mở khi thầy duyệt xong chặng trước. Anh/chị xem trước nội dung được, chưa làm bài được.</div>';
    if (chiXem) h += '<div class="ch-khoa">Chương trình đã kết thúc, lộ trình chỉ để xem lại.</div>';
    h += CHON === 1 ? veC1() : CHON === 2 ? veC2() : CHON === 3 ? veC3() : veCChung(CHON);
    if (CHON > 1) h += veChan(CHON);
    $("ca-bai-in").innerHTML = h;
    if (CHON === 3) veKetQuaTC();
    $("ca-bai").scrollTop = 0;
  }
  function veC1() {
    var st = trangThai();
    var luoi = DL.CHANG.map(function (c) { return '<div class="gt-o"><span class="s">Chặng ' + c.so + "</span><b>" + esc(c.ten) + "</b><small>" + esc(c.ngan) + "</small></div>"; }).join("");
    return '<div class="gt-hero"><h2>Chào mừng ' + esc(CFG.ten || "anh/chị") + " đến Coach 1:1 🎯</h2><p>Mười chặng đi từ hiểu doanh nghiệp, đặt mục tiêu bằng con số, tới xây đủ hệ thống marketing, bán hàng, chăm sóc khách và đo lường. Mỗi chặng đều có AI làm cùng và thầy duyệt trước khi sang chặng sau.</p></div>" +
      '<div class="the"><h3>Lộ trình 10 chặng</h3><div class="gt-luoi">' + luoi + "</div></div>" +
      '<div class="gt-hai"><div class="the"><h3>🧭 Trợ lý Coach 1:1</h3><p class="goi-y">Ở cột bên phải. Đọc toàn bộ hồ sơ, số liệu và bài làm của anh/chị để hướng dẫn: phỏng vấn, giải thích, soát số, nhắc việc tiếp theo. Hỏi gì cũng được, càng cụ thể càng tốt.</p></div>' +
      '<div class="the"><h3>🤖 Cộng sự TISA AGENT</h3><p class="goi-y">Nằm trong mục Đội Quân AI của TISA BOT. Là người làm: viết bài, thiết kế ảnh, làm video, lên quảng cáo, chăm khách. Từ chặng 6, lộ trình tạo cộng sự mang sẵn thương hiệu, khách hàng và mục tiêu của anh/chị.</p></div></div>' +
      '<div class="the" style="margin-top:14px"><h3>Cách làm mỗi chặng</h3><div class="gt-buoc"><div><b>1. Làm bài</b>Điền phiếu, có hướng dẫn và ví dụ ở từng ô.</div><div><b>2. Nhờ AI</b>Bấm ✨ ở từng phần hoặc hỏi Trợ lý bên phải.</div><div><b>3. Nộp bài</b>Bấm "Nộp cho thầy duyệt" cuối chặng.</div><div><b>4. Thầy duyệt</b>Thầy cho qua hoặc góp ý sửa, rồi mở chặng sau.</div></div></div>' +
      (ADMIN ? "" : '<div class="hanh-dong">' + (st[1].qua ? '<span class="ch-chip">✓ Đã bắt đầu ' + esc(luc(st[1].nop)) + '</span><button class="ca-btn chinh" data-di="2">Sang chặng 2 →</button>'
        : '<button class="ca-btn chinh" data-lam="bat-dau"' + (chiXem ? " disabled" : "") + ">Em đã hiểu, bắt đầu chặng 2 →</button>") + "</div>");
  }
  function veC2() {
    var sua = suaDuoc(2), da = soCauDaTL(), tong = DL.CAU_HOI.length;
    var h = '<div class="the"><h3>Bộ câu hỏi chẩn đoán<span class="dem">' + da + "/" + tong + ' câu</span></h3><div class="tien"><i style="width:' + Math.round(da * 100 / tong) + '%"></i></div>' +
      '<p class="goi-y">Trả lời càng cụ thể (có số) thì báo cáo càng đúng. Ngại gõ thì bấm Phỏng vấn: trợ lý hỏi từng câu, anh/chị trả lời tự nhiên, trợ lý tự điền vào đây.</p>' +
      (sua && !ADMIN ? '<div class="hanh-dong"><button class="ca-btn chinh" data-lam="phong-van">🎙 Phỏng vấn cùng trợ lý</button></div>' : "") + "</div>";
    DL.NHOM.forEach(function (g) {
      var qs = DL.CAU_HOI.filter(function (q) { return q.nhom === g.id; });
      var xong = qs.filter(function (q) { return F("cd." + q.id).trim(); }).length;
      h += '<div class="the"><h3>' + g.id + ". " + esc(g.ten) + '<span class="dem">' + xong + "/" + qs.length + "</span></h3>" + qs.map(function (q) {
        var v = F("cd." + q.id), o;
        if (q.kieu === "chon") o = '<select data-f="cd.' + q.id + '"' + (sua ? "" : " disabled") + '><option value="">Chọn…</option>' + q.chon.map(function (x) { return "<option" + (x === v ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>";
        else o = '<textarea rows="2" data-f="cd.' + q.id + '" placeholder="Ví dụ: ' + esc(q.vi_du || "") + '"' + (sua ? "" : " disabled") + ">" + esc(v) + "</textarea>";
        return '<div class="cau"><label><span class="ma">' + q.id.toUpperCase() + "</span><span>" + esc(q.hoi) + "</span>" + (v.trim() ? '<span class="xong">✓</span>' : "") + "</label>" + o +
          '<div class="hang"><p class="goi-y">' + esc(q.goi_y || "") + "</p>" + (sua && !ADMIN ? '<button class="ai-nho" data-ai-cau="' + q.id + '">✨ Nhờ AI gợi ý</button>' : "") + "</div></div>";
      }).join("") + "</div>";
    });
    var bc = D.hs_main.bc;
    h += '<div class="the"><h3>📊 Báo cáo chẩn đoán</h3>';
    if (bc) {
      h += '<p class="goi-y">Lập lúc ' + esc(luc(D.hs_main.bc_luc)) + '. Sửa câu trả lời xong có thể lập lại.</p><div class="hanh-dong" style="margin-bottom:12px"><a class="ca-btn chinh" href="/tisa-coach/bao-cao' + Q + '" target="_blank" rel="noopener">Mở bản đẹp, tải PDF</a>' +
        (sua ? '<button class="ca-btn vien" data-lam="bao-cao">Lập lại báo cáo</button>' : "") + '<span id="bc-cho"></span></div><div class="bc-khung">' + BCV.ve(bc, ngCanh()) + "</div>";
    } else {
      h += '<p class="goi-y">Trả lời xong (ít nhất 15 câu), bấm nút dưới: AI phân tích chuyên sâu, chấm điểm 8 mảng, chỉ ra thiếu sót, cách tăng doanh thu, giảm chi phí và các hệ thống cần áp dụng. Mất khoảng 1 đến 2 phút.</p>' +
        '<div class="hanh-dong"><button class="ca-btn chinh" data-lam="bao-cao"' + (sua ? "" : " disabled") + '>📊 Phân tích và lập báo cáo</button><span id="bc-cho"></span></div>';
    }
    return h + "</div>";
  }
  function ngCanh() { var o = TC.tinh(vaoTC()); return { ten: CFG.ten, dn: F("cd.a1"), nganh: F("cd.a2"), luc: D.hs_main.bc_luc, tc: o.sp_can ? o : null, TC: TC }; }

  function veC3() {
    var sua = suaDuoc(3), v = vaoTC(), dis = sua ? "" : " disabled";
    function o(ma, nhan, goi, md) {
      var val = F("tc." + ma);
      return '<div><label>' + nhan + '</label><input data-tc="' + ma + '" value="' + esc(val) + '" placeholder="' + esc(md || "") + '"' + dis + ' inputmode="decimal"><div class="doc" data-doc="' + ma + '"></div>' + (goi ? '<p class="goi-y">' + goi + "</p>" : "") + "</div>";
    }
    var b1 = F("cd.b1");
    var nhieu = v.che_do === "nhieu", dv = esc(v.don_vi);
    var h = '<div class="the"><h3>1. Mục tiêu và sản phẩm</h3>' +
      '<div class="che-do"><button data-chedo="mot" aria-pressed="' + !nhieu + '"' + dis + '><b>Một hoặc vài sản phẩm</b><small>Dùng giá bán, giá vốn trung bình hoặc của sản phẩm chủ lực</small></button>' +
      '<button data-chedo="nhieu" aria-pressed="' + nhieu + '"' + dis + '><b>Nhiều sản phẩm hoặc dịch vụ</b><small>Điền bảng từng nhóm, máy tự tính trung bình và chia số cần bán cho từng nhóm</small></button></div>' +
      '<p class="goi-y">Gõ số kiểu nào cũng được: 100tr, 500k, 1,2 tỷ, 480.000.</p><div class="o-nhap">' +
      '<div><label>Đơn vị tính</label><input data-tc="don_vi" list="ds-dv" value="' + dv + '"' + dis + '><datalist id="ds-dv"><option>sản phẩm</option><option>đơn hàng</option><option>lượt khách</option><option>liệu trình</option><option>suất ăn</option><option>khóa học</option><option>hợp đồng</option></datalist><p class="goi-y">Bán hàng: sản phẩm. Dịch vụ: lượt khách hoặc liệu trình.</p></div>' +
      o("ln", "Mục tiêu lợi nhuận mỗi tháng", "Số tiền thật sự muốn giữ lại sau khi trừ hết chi phí.", "Ví dụ 100tr") +
      (nhieu ? "" : o("gia", "Giá bán trung bình 1 " + dv, "", "Ví dụ 500k") +
      o("von", "Giá vốn 1 " + dv, "Tiền nhập hàng hoặc chi phí trực tiếp làm ra 1 " + dv + " (dịch vụ: vật tư + hoa hồng kỹ thuật viên).", "Ví dụ 250k")) +
      o("sp_don", "Số sản phẩm trung bình mỗi đơn", "Khách mua 1 món thì để 1.", "1") +
      o("chot", "Tỷ lệ chốt đơn (%)", "Trong 100 khách hỏi có bao nhiêu người mua. Chưa biết thì để 20.", "20") +
      o("ngay", "Số ngày bán mỗi tháng", "", "30") +
      o("dt_ht", "Doanh thu hiện tại mỗi tháng", b1 ? "Chặng 2 anh/chị ghi: " + esc(b1) : "Để so mục tiêu với hiện tại.", "Ví dụ 180tr") +
      "</div></div>";
    if (nhieu) h += '<div class="the"><h3>Bảng sản phẩm, dịch vụ</h3><p class="goi-y">Nhiều mã hàng thì gom thành 3 đến 7 nhóm có giá gần nhau (ví dụ: Áo, Quần, Set bộ, Phụ kiện). Cột "Số bán / tháng": điền số bán mỗi tháng hiện tại, hoặc tỷ lệ % ước lượng. Máy tự quy ra tỷ trọng để tính giá trung bình.</p>' +
      '<table class="tb" id="tb-sp"><thead><tr><td>Tên sản phẩm hoặc nhóm</td><td class="gt">Giá bán</td><td class="gt">Giá vốn</td><td class="gt">Số bán / tháng</td><td class="gt">Tỷ trọng · lãi góp</td><td></td></tr></thead><tbody>' + v.sp.map(function (r, i) {
        return '<tr data-i="' + i + '"><td><input data-sp="ten" value="' + esc(r.ten) + '"' + dis + ' placeholder="Ví dụ: Áo linen"></td><td class="gt"><input data-sp="gia" value="' + esc(r.gia) + '"' + dis + ' placeholder="480k" inputmode="decimal"></td>' +
          '<td class="gt"><input data-sp="von" value="' + esc(r.von) + '"' + dis + ' placeholder="280k" inputmode="decimal"></td><td class="gt"><input data-sp="ty" value="' + esc(r.ty) + '"' + dis + ' placeholder="200 hoặc 50%" inputmode="decimal"></td>' +
          '<td class="gt sp-lg" data-sp-lg="' + i + '"></td><td class="x">' + (sua ? '<button class="xoa" data-xoa="sp" title="Xóa dòng">×</button>' : "") + "</td></tr>";
      }).join("") + '</tbody><tfoot><tr><td colspan="6" id="sp-tb"></td></tr></tfoot></table>' + (sua ? '<button class="ca-btn nho vien" data-them="sp" style="margin-top:6px">+ Thêm sản phẩm, nhóm</button>' : "") + "</div>";
    h += '<div class="the"><h3>2. Chi phí biến đổi (tính trên mỗi sản phẩm)</h3><p class="goi-y">Chi phí tăng theo mỗi sản phẩm bán ra: vận chuyển, đóng gói, phí sàn, hoa hồng, quảng cáo… Khoản nào tính theo % giá bán thì chọn "%".</p>' +
      '<table class="tb" id="tb-bd"><tbody>' + v.bd.map(function (r, i) {
        return '<tr data-i="' + i + '"><td><input data-bd="ten" value="' + esc(r.ten) + '"' + dis + '></td><td class="kieu"><select data-bd="kieu"' + dis + '><option value="tien"' + (r.kieu !== "pt" ? " selected" : "") + '>đồng / sp</option><option value="pt"' + (r.kieu === "pt" ? " selected" : "") + '>% giá bán</option></select></td>' +
          '<td class="gt"><input data-bd="gt" value="' + esc(r.gt) + '" placeholder="' + (r.kieu === "pt" ? "Ví dụ 5" : "Ví dụ 20k") + '"' + dis + ' inputmode="decimal"></td><td class="x">' + (sua ? '<button class="xoa" data-xoa="bd" title="Xóa dòng">×</button>' : "") + "</td></tr>";
      }).join("") + "</tbody></table>" + (sua ? '<button class="ca-btn nho vien" data-them="bd" style="margin-top:6px">+ Thêm khoản</button>' : "") + "</div>";
    h += '<div class="the"><h3>3. Chi phí cố định (mỗi tháng)</h3><p class="goi-y">Phải trả hằng tháng dù bán được hay không. Nhớ tính cả lương của chính mình.</p>' +
      '<table class="tb" id="tb-cd"><tbody>' + v.cd.map(function (r, i) {
        return '<tr data-i="' + i + '"><td><input data-cd="ten" value="' + esc(r.ten) + '"' + dis + '></td><td class="gt"><input data-cd="gt" value="' + esc(r.gt) + '" placeholder="Ví dụ 15tr"' + dis + ' inputmode="decimal"></td><td class="x">' + (sua ? '<button class="xoa" data-xoa="cd" title="Xóa dòng">×</button>' : "") + "</td></tr>";
      }).join("") + '</tbody><tfoot><tr><td>Tổng chi phí cố định</td><td class="gt" id="cd-tong"></td><td></td></tr></tfoot></table>' + (sua ? '<button class="ca-btn nho vien" data-them="cd" style="margin-top:6px">+ Thêm khoản</button>' : "") + "</div>";
    h += '<div class="the"><h3>4. Kết quả tự tính<span class="dem"><button class="ai-nho" data-lam="soat-tc">✨ AI soát bảng</button></span></h3><div id="tc-kq"></div></div>';
    h += '<div class="the"><h3>5. Cam kết mỗi ngày</h3><p class="goi-y">Từ bảng trên, ghi con số anh/chị cam kết làm mỗi ngày. Thầy và trợ lý sẽ bám theo con số này ở các chặng sau.</p>' +
      '<textarea rows="3" data-f="tc.cam_ket" style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:9px 11px"' + dis + ' placeholder="Ví dụ: Mỗi ngày bán 34 đơn, có 170 khách hỏi, đăng 7 video">' + esc(F("tc.cam_ket")) + "</textarea>" +
      (sua ? '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn nho vien" data-lam="dien-cam-ket">Điền theo bảng</button></div>' : "") + "</div>";
    return h;
  }
  function veKetQuaTC() {
    var o = TC.tinh(vaoTC()), H = TC.hienTien, S = TC.hienSo, P = TC.hienPt, el = $("tc-kq");
    document.querySelectorAll("[data-doc]").forEach(function (d) {
      var ma = d.getAttribute("data-doc"), raw = F("tc." + ma);
      if (!raw) { d.textContent = ""; return; }
      if (ma === "chot" || ma === "sp_don" || ma === "ngay") { var p = TC.docPt(raw); d.textContent = p == null ? "Chưa đọc được số" : ""; return; }
      var t = TC.docTien(raw); d.textContent = t == null ? "Chưa đọc được số" : "= " + S(t) + "đ";
    });
    if ($("cd-tong")) $("cd-tong").textContent = H(o.cd);
    if ($("sp-tb")) {
      var tr = o.tron;
      $("sp-tb").textContent = tr ? "Trung bình theo tỷ trọng: giá bán " + H(tr.gia) + ", giá vốn " + H(tr.von) + " mỗi " + o.dv : "Điền ít nhất 1 dòng có giá bán.";
      document.querySelectorAll("[data-sp-lg]").forEach(function (td) { td.textContent = ""; });
      (o.theo_sp || (tr ? tr.dong.map(function (d) { return { ten: d.ten, ty_le: d.tl }; }) : [])).forEach(function (d, i) {
        var cells = document.querySelectorAll("[data-sp-lg]"), idx = 0;
        // dòng hợp lệ theo thứ tự; tìm ô ứng với dòng có giá bán
        var rows = vaoTC().sp, k = -1;
        for (var j = 0; j < rows.length; j++) { var g = TC.docTien(rows[j].gia); if (g != null && g > 0) { k++; if (k === i) { idx = j; break; } } }
        var td = document.querySelector('[data-sp-lg="' + idx + '"]');
        if (td) td.textContent = P(d.ty_le) + (d.lai_gop != null ? " · " + H(d.lai_gop) : "");
      });
    }
    if (!el) return;
    if (o.thieu.length) { el.innerHTML = '<p class="goi-y">Cần nhập: ' + o.thieu.join(", ") + ".</p>"; veThanhSo(); return; }
    var cb = o.canh_bao.map(function (c) { return '<div class="cb ' + c.muc + '">' + esc(c.t) + "</div>"; }).join("");
    if (!o.sp_can) { el.innerHTML = cb; veThanhSo(); return; }
    var kq = [["Doanh thu cần / tháng", H(o.dt_can), H(o.dt_ngay) + " mỗi ngày", 1], ["Cần bán (" + o.dv + ")", S(o.sp_can), S(o.sp_ngay) + " mỗi ngày"], [o.dv === "sản phẩm" ? "Số đơn mỗi ngày" : o.dv.charAt(0).toUpperCase() + o.dv.slice(1) + " mỗi ngày", S(o.don_ngay), S(o.don_can) + " / tháng"],
      ["Tỷ suất lợi nhuận", P(o.ty_suat_ln), "lợi nhuận / doanh thu"], ["Điểm hòa vốn", S(o.hoa_von_sp) + " sp", H(o.hoa_von_dt) + " doanh thu"], ["Khách hỏi cần / ngày", S(o.khach_ngay), "tỷ lệ chốt " + TC.chu1(o.chot) + "%"]];
    var ct = [["Lãi góp mỗi " + o.dv, H(o.lai_gop), "Giá bán − giá vốn − chi phí biến đổi (" + P(o.ty_le_lai_gop) + " giá bán)"],
      ["Chi phí biến đổi mỗi " + o.dv, H(o.von + o.bd_sp), "Giá vốn " + H(o.von) + " + khác " + H(o.bd_sp) + " (" + P(o.ty_le_bd) + " giá bán)"],
      ["Chi phí cố định mỗi " + o.dv, H(o.cd_moi_sp), "Chi phí cố định chia đều cho " + S(o.sp_can) + " " + o.dv],
      ["Giá thành đầy đủ mỗi " + o.dv, H(o.gia_thanh), "Biến đổi + phần cố định"],
      ["Số " + o.dv + " cần bán", S(o.sp_can), "(Lợi nhuận " + H(o.ln) + " + cố định " + H(o.cd) + ") ÷ lãi góp " + H(o.lai_gop)],
      ["Tổng chi phí / tháng", H(o.tong_chi), "Doanh thu cần − lợi nhuận"],
      ["Biên an toàn", P(o.an_toan), "Bán hụt bao nhiêu % so với mục tiêu thì về hòa vốn"],
      ["Quảng cáo tối đa mỗi đơn", H(o.cpa_hoa_von), "Chi quá mức này cho 1 đơn là lỗ đơn đó (ROAS hòa vốn " + (o.roas_hoa_von ? TC.chu1(o.roas_hoa_von) : "–") + ")"],
      ["Khách tiềm năng cần / tháng", S(o.khach_can), S(o.don_can) + " đơn ÷ tỷ lệ chốt " + TC.chu1(o.chot) + "%"]];
    if (o.gap_hien_tai) ct.push(["So với hiện tại", "gấp " + TC.chu1(o.gap_hien_tai) + " lần", "Doanh thu cần ÷ doanh thu hiện tại"]);
    el.innerHTML = '<div class="kq-luoi">' + kq.map(function (x) { return '<div class="kq' + (x[3] ? " noi" : "") + '"><small>' + x[0] + "</small><b>" + x[1] + "</b><em>" + x[2] + "</em></div>"; }).join("") + "</div>" +
      cb + '<table class="ct">' + ct.map(function (x) { return "<tr><td>" + x[0] + "</td><td>" + x[1] + "</td><td>" + esc(x[2]) + "</td></tr>"; }).join("") + "</table>" +
      (o.theo_sp ? '<h3 style="margin:16px 0 8px;font-size:15px">Mỗi tháng cần bán theo từng nhóm</h3><table class="ct">' + o.theo_sp.map(function (d) {
        return "<tr><td>" + esc(d.ten || "(chưa đặt tên)") + "</td><td>" + S(d.sl) + " " + esc(o.dv) + "</td><td>" + P(d.ty_le) + " tỷ trọng · doanh thu " + H(d.dt) + " · lãi góp " + H(d.lai_gop) + "/" + esc(o.dv) + "</td></tr>";
      }).join("") + "</table>" : "") +
      '<h3 style="margin:16px 0 8px;font-size:15px">3 kịch bản</h3><div class="kb">' + o.kich_ban.map(function (k) {
        return '<div class="' + (k.he_so === 1 ? "giua" : "") + '"><small>' + k.ten + " (" + Math.round(k.he_so * 100) + "% sản lượng)</small><b>" + H(k.ln) + "</b><small>lợi nhuận · " + S(k.sp) + " sp · " + H(k.dt) + " doanh thu</small></div>";
      }).join("") + "</div>";
    veThanhSo();
  }
  function veCChung(n) {
    var sua = suaDuoc(n), c = DL.CHANG[n - 1];
    return '<div class="the"><h3>Công cụ của chặng</h3><p class="goi-y">Công cụ AI chuyên sâu của chặng này (quét thị trường bằng Apify, tạo cộng sự trong Đội Quân AI…) đang được hoàn thiện. Trong lúc chờ, anh/chị làm bài ở ô dưới và hỏi Trợ lý Coach bên phải: trợ lý đã đọc hồ sơ, bảng tài chính và báo cáo chẩn đoán của anh/chị.</p>' +
      (sua && !ADMIN ? '<div class="hanh-dong"><button class="ca-btn vien" data-hoi="Hướng dẫn em làm chặng ' + n + " (" + esc(c.ten) + ') theo đúng doanh nghiệp của em: cần làm những bước nào, đầu ra là gì?">✨ Hướng dẫn em làm chặng này</button></div>' : "") + "</div>" +
      (F("bai." + n).trim() && !SUA_BAI[n] ? '<div class="the"><h3>Bài làm chặng ' + n + (sua ? '<span class="dem"><button class="ai-nho" data-sua-bai="' + n + '">✏️ Sửa bài làm</button></span>' : "") + '</h3><div class="bai-xem">' + md(F("bai." + n)) + "</div></div>"
        : '<div class="the bai"><h3>Bài làm chặng ' + n + (F("bai." + n).trim() ? '<span class="dem"><button class="ai-nho" data-sua-bai="' + n + '">👁 Xem bản đẹp</button></span>' : "") + '</h3><textarea data-f="bai.' + n + '"' + (sua ? "" : " disabled") + ' placeholder="Ghi kết quả, link, con số của chặng này…">' + esc(F("bai." + n)) + "</textarea></div>");
  }
  var SUA_BAI = {};
  function veChan(n) {
    var st = trangThai(), s = st[n], d = s.d || {};
    if (ADMIN) {
      var tt = s.cho ? "Học viên đã nộp " + luc(s.nop) + ", chờ thầy duyệt." : s.qua ? "✓ Thầy đã cho qua " + luc(d.luc) + "." : s.sua ? "Thầy đã yêu cầu sửa " + luc(d.luc) + "." : s.nop ? "Học viên đã nộp " + luc(s.nop) + "." : "Học viên chưa nộp chặng này.";
      return '<div class="ch-chan ' + (s.cho ? "cho" : s.qua ? "qua" : s.sua ? "sua" : "") + '"><div class="tt">' + esc(tt) + "</div>" +
        '<textarea id="duyet-loi" rows="2" placeholder="Nhận xét cho học viên (không bắt buộc khi cho qua)">' + esc(d.loi || "") + "</textarea>" +
        '<div class="hanh-dong"><button class="ca-btn xanh" data-duyet="qua">✓ Cho qua chặng ' + n + '</button><button class="ca-btn vien" data-duyet="sua">↩ Yêu cầu sửa</button></div></div>';
    }
    if (chiXem) return "";
    if (!s.mo) return "";
    if (s.cho) return '<div class="ch-chan cho"><div class="tt">⏳ Đã nộp ' + esc(luc(s.nop)) + ", chờ thầy duyệt.</div><p class=\"goi-y\" style=\"margin:0\">Vẫn sửa bài được; thầy sẽ xem bản mới nhất.</p></div>";
    if (s.qua) return '<div class="ch-chan qua"><div class="tt">✓ Thầy đã cho qua chặng này' + (d.luc ? " " + esc(luc(d.luc)) : "") + ".</div>" + (d.loi ? '<p style="margin:0 0 8px">Thầy nhận xét: ' + esc(d.loi) + "</p>" : "") +
      (n < 10 ? '<button class="ca-btn chinh" data-di="' + (n + 1) + '">Sang chặng ' + (n + 1) + " →</button>" : "") + "</div>";
    return '<div class="ch-chan ' + (s.sua ? "sua" : "") + '">' + (s.sua ? '<div class="tt">Thầy yêu cầu sửa: ' + esc(d.loi || "xem lại bài") + "</div>" : '<div class="tt">Làm xong thì nộp để thầy duyệt và mở chặng sau.</div>') +
      '<button class="ca-btn chinh" data-lam="nop">' + (s.sua ? "Nộp lại cho thầy" : "Nộp cho thầy duyệt") + "</button></div>";
  }

  // ------------------------------------------------------------------ trợ lý
  var PV = false, dangHoi = false;
  function md(t) {
    var dong = esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").split(/\n/), out = [], ul = false;
    dong.forEach(function (l) {
      var hh = l.match(/^\s*#{1,4}\s+(.*)/);
      if (hh) { if (ul) { out.push("</ul>"); ul = false; } out.push("<p><b>" + hh[1] + "</b></p>"); return; }
      var m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
      if (m) { if (!ul) { out.push("<ul>"); ul = true; } out.push("<li>" + m[1] + "</li>"); return; }
      if (ul) { out.push("</ul>"); ul = false; }
      if (l.trim()) out.push("<p>" + l + "</p>");
    });
    if (ul) out.push("</ul>");
    return out.join("");
  }
  function veTroLy() {
    var m = D.hs_chat.m || [];
    var ds = m.length ? m.map(function (x) { return '<div class="tl-tn ' + (x.r === "u" ? "u" : "a") + '">' + (x.r === "u" ? esc(x.x).replace(/\n/g, "<br>") : md(x.x)) + "<small>" + esc((x.r === "u" ? (x.by && x.by !== "chu" ? x.by + " · " : "") : "Trợ lý · ") + luc(x.t)) + "</small></div>"; }).join("")
      : '<div class="tl-trong">' + (ADMIN ? "Học viên chưa trò chuyện với trợ lý." : "Chào " + esc(CFG.ten || "anh/chị") + "! Em là Trợ lý Coach 1:1, đã đọc hồ sơ của anh/chị. Hỏi em bất cứ điều gì về chặng đang làm nhé.") + "</div>";
    if (dangHoi) ds += '<div class="tl-tn a cho">Trợ lý đang soạn trả lời…</div>';
    var el = $("tl-ds"), cuoi = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    el.innerHTML = ds; if (cuoi || dangHoi) el.scrollTop = el.scrollHeight;
    $("tl-pv").hidden = !PV;
    if (ADMIN) return;
    var n = CHON || trangThai().hien, chip = ["Bước tiếp theo em nên làm gì?"];
    if (n === 2) chip = ["Phỏng vấn em", "Câu nào em trả lời còn sơ sài?", "Bước tiếp theo em nên làm gì?"];
    else if (n === 3) chip = ["Soát bảng tài chính", "Làm sao đạt mục tiêu dễ hơn?", "Giải thích lãi góp và hòa vốn"];
    else if (n > 3) chip = ["Hướng dẫn em làm chặng này", "Bước tiếp theo em nên làm gì?"];
    $("tl-chip").innerHTML = chip.map(function (c) { return "<button>" + esc(c) + "</button>"; }).join("");
  }
  function moTroLy() { $("ca-tl").classList.add("mo"); setTimeout(function () { $("tl-o").focus(); }, 50); }
  function gui(text, kieu) {
    if (ADMIN || chiXem || dangHoi) return;
    kieu = kieu || (PV ? "phong_van" : "chat");
    text = String(text || "").trim();
    if (!text && kieu === "chat") return;
    var by = NGUOI.loai === "phu" ? (NGUOI.ten || NGUOI.dn || "phu") : "chu";
    var lichSu = (D.hs_chat.m || []).slice(-12).map(function (x) { return { r: x.r, x: x.x }; });
    if (text) { D.hs_chat.m = (D.hs_chat.m || []).concat([{ t: bayGio(), r: "u", x: text, by: by, k: kieu }]); dat("hs_chat", "m|", D.hs_chat.m); }
    dangHoi = true; veTroLy(); moTroLy();
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: CHON || trangThai().hien, lich_su: lichSu, cau_hoi: text }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        dangHoi = false;
        if (!j.ok) { toast(j.error || "Trợ lý chưa trả lời được.", true); veTroLy(); return; }
        D.hs_chat.m = (D.hs_chat.m || []).concat([{ t: bayGio(), r: "a", x: j.tra_loi || "", by: by, k: kieu }]); dat("hs_chat", "m|", D.hs_chat.m);
        var cn = j.cap_nhat || {}, ids = Object.keys(cn).filter(function (id) { return DL.CAU_HOI.some(function (q) { return q.id === id; }); });
        if (ids.length) {
          ids.forEach(function (id) { datF("cd." + id, cn[id]); });
          toast("Đã điền " + ids.length + " câu: " + ids.map(function (x) { return x.toUpperCase(); }).join(", "));
          if (CHON === 2) { canVe = true; veNeuRanh(); }
          veThanhSo();
        }
        veTroLy();
      }, function () { dangHoi = false; toast("Mất kết nối, chưa hỏi được trợ lý.", true); veTroLy(); });
  }

  // ------------------------------------------------------------------ việc
  function lapBaoCao() {
    if (soCauDaTL() < 15 && !confirm("Mới trả lời " + soCauDaTL() + " câu. Báo cáo sẽ kém chính xác. Vẫn lập báo cáo?")) return;
    var cho = $("bc-cho"); if (cho) cho.innerHTML = '<span class="dang-cho">AI đang phân tích, khoảng 1 đến 2 phút…</span>';
    document.querySelectorAll('[data-lam="bao-cao"]').forEach(function (b) { b.disabled = true; });
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kieu: "bao_cao", ho_so: hoSo("bao_cao"), chang: 2 }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok || !j.bao_cao) { toast(j.error || "Chưa lập được báo cáo.", true); veBai(); return; }
        dat("hs_main", "bc|", j.bao_cao); dat("hs_main", "bc_luc|", bayGio());
        toast("Đã lập báo cáo chẩn đoán."); veBai();
        setTimeout(function () { var k = document.querySelector(".bc-khung"); if (k) k.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
      }, function () { toast("Mất kết nối, chưa lập được báo cáo.", true); veBai(); });
  }
  function nop() {
    var n = CHON;
    if (n === 2 && !D.hs_main.bc && !confirm("Chưa lập báo cáo chẩn đoán. Vẫn nộp?")) return;
    if (n === 3 && !TC.tinh(vaoTC()).sp_can) { toast("Bảng tài chính chưa tính ra số cần bán. Nhập đủ mục tiêu, giá bán, giá vốn.", true); return; }
    dat("hs_main", "nop|" + n, bayGio()); toast("Đã nộp chặng " + n + ". Thầy duyệt xong sẽ mở chặng sau."); veTatCa();
  }
  function duyet(tt) {
    var n = CHON, loi = ($("duyet-loi") || {}).value || "";
    if (tt === "sua" && !loi.trim()) { toast("Ghi nhận xét để học viên biết cần sửa gì.", true); $("duyet-loi").focus(); return; }
    dat("hs_duyet", "c|" + n, { tt: tt, luc: bayGio(), loi: loi.trim().slice(0, 2000) });
    toast(tt === "qua" ? "Đã cho qua chặng " + n + "." : "Đã gửi yêu cầu sửa chặng " + n + ".");
    veTatCa();
  }
  function luuBang(loai) { // đọc lại bảng chi phí từ ô nhập
    var rows = [], cu = vaoTC()[loai];
    document.querySelectorAll("#tb-" + loai + " tbody tr").forEach(function (tr, i) {
      var r = { ten: tr.querySelector('[data-' + loai + '="ten"]').value, gt: tr.querySelector('[data-' + loai + '="gt"]').value };
      if (loai === "bd") { r.kieu = tr.querySelector('[data-bd="kieu"]').value; if (cu[i] && cu[i].qc) r.qc = true; }
      rows.push(r);
    });
    datF("tc." + loai, JSON.stringify(rows));
  }
  function luuSp() {
    var rows = [];
    document.querySelectorAll("#tb-sp tbody tr").forEach(function (tr) {
      var r = {}; ["ten", "gia", "von", "ty"].forEach(function (k) { r[k] = tr.querySelector('[data-sp="' + k + '"]').value; }); rows.push(r);
    });
    datF("tc.sp", JSON.stringify(rows));
  }
  function camKetTheoBang() {
    var o = TC.tinh(vaoTC()); if (!o.sp_can) { toast("Bảng chưa đủ số.", true); return; }
    var t = TC.camKet(o);
    datF("tc.cam_ket", t); var el = document.querySelector('[data-f="tc.cam_ket"]'); if (el) el.value = t;
  }
  function veTatCa() { veThanhSo(); veLoTrinh(); veBai(); veTroLy(); }
  function chonChang(n) { CHON = Math.max(1, Math.min(10, n)); moTab("lt"); veTatCa(); }
  function moTab(t) {
    TAB = t;
    document.querySelectorAll("#ca-tabs button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tab === t ? "true" : "false"); });
    $("ca-main").hidden = t !== "lt"; $("ca-map").hidden = t !== "sd"; $("ca-full").hidden = t !== "sd";
    if (t !== "sd") phongTo(false);
    if (t === "sd" && !$("ca-map").firstChild) { var f = document.createElement("iframe"); f.src = "/tisa-coach/so-do" + Q; f.title = "Bảng sơ đồ"; f.allow = "fullscreen; clipboard-write"; $("ca-map").appendChild(f); }
  }

  // Sơ đồ toàn màn hình: thử chế độ toàn màn hình thật của trình duyệt; không được (khung chặn) thì vẫn phóng sơ đồ hết cửa sổ.
  var thatSu = false;
  function phongTo(bat) {
    var app = document.querySelector(".ca-app");
    if (bat) {
      app.classList.add("phong-to"); $("ca-thoat").hidden = false;
      var de = document.documentElement, rq = de.requestFullscreen || de.webkitRequestFullscreen;
      if (rq && !document.fullscreenElement) { try { var p = rq.call(de); thatSu = true; if (p && p.catch) p.catch(function () { thatSu = false; }); } catch (e) { thatSu = false; } }
    } else {
      app.classList.remove("phong-to"); $("ca-thoat").hidden = true;
      if (thatSu && (document.fullscreenElement || document.webkitFullscreenElement)) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
      thatSu = false;
    }
  }

  // ------------------------------------------------------------------ gắn sự kiện
  function ganSuKien() {
    $("ca-tabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) moTab(b.dataset.tab); });
    $("ca-lt").addEventListener("click", function (e) { var b = e.target.closest("[data-ch]"); if (b) chonChang(+b.dataset.ch); });
    $("ca-so").addEventListener("click", function (e) { var b = e.target.closest("[data-di]"); if (b) chonChang(+b.dataset.di); });
    var bai = $("ca-bai");
    bai.addEventListener("input", function (e) {
      var t = e.target;
      if (t.dataset.f) { datF(t.dataset.f, t.value); if (/^cd\./.test(t.dataset.f)) { veThanhSo(); } if (t.dataset.f === "tc.cam_ket") return; }
      if (t.dataset.tc) { datF("tc." + t.dataset.tc, t.value); veKetQuaTC(); }
      if (t.dataset.bd) { luuBang("bd"); veKetQuaTC(); }
      if (t.dataset.cd) { luuBang("cd"); veKetQuaTC(); }
      if (t.dataset.sp) { luuSp(); veKetQuaTC(); }
    });
    bai.addEventListener("change", function (e) { var t = e.target; if (t.tagName === "SELECT" && t.dataset.f) datF(t.dataset.f, t.value); if (t.dataset.bd === "kieu") { luuBang("bd"); veKetQuaTC(); } });
    bai.addEventListener("focusout", function () { setTimeout(veNeuRanh, 50); });
    bai.addEventListener("click", function (e) {
      var b = e.target.closest("button,a"); if (!b) return;
      if (b.dataset.di) { chonChang(+b.dataset.di); return; }
      var lam = b.dataset.lam;
      if (lam === "bat-dau") { dat("hs_main", "nop|1", bayGio()); chonChang(2); toast("Bắt đầu thôi! Chặng 2: chẩn đoán doanh nghiệp."); return; }
      if (lam === "phong-van") { PV = true; veTroLy(); gui("", "phong_van"); return; }
      if (lam === "bao-cao") { lapBaoCao(); return; }
      if (lam === "nop") { nop(); return; }
      if (lam === "soat-tc") { if (ADMIN) { toast("Học viên bấm nút này để hỏi trợ lý."); return; } gui("Soát giúp em bảng mục tiêu tài chính.", "soat_tc"); return; }
      if (lam === "dien-cam-ket") { camKetTheoBang(); return; }
      if (b.dataset.duyet) { duyet(b.dataset.duyet); return; }
      if (b.dataset.suaBai) { var nn = +b.dataset.suaBai; SUA_BAI[nn] = !SUA_BAI[nn]; veBai(); return; }
      if (b.dataset.hoi) { gui(b.dataset.hoi, "chat"); return; }
      if (b.dataset.aiCau) {
        var q = DL.CAU_HOI.filter(function (x) { return x.id === b.dataset.aiCau; })[0];
        gui("Giúp em trả lời câu " + q.id.toUpperCase() + ": \"" + q.hoi + "\". Gợi ý cách trả lời từ những gì em đã ghi trong hồ sơ, rồi hỏi thêm em những thông tin còn thiếu.", "chat"); return;
      }
      if (b.dataset.chedo) { datF("tc.che_do", b.dataset.chedo === "nhieu" ? "nhieu" : ""); veBai(); veThanhSo(); return; }
      if (b.dataset.them) { var v = vaoTC()[b.dataset.them]; v.push(b.dataset.them === "bd" ? { ten: "", kieu: "tien", gt: "" } : b.dataset.them === "sp" ? { ten: "", gia: "", von: "", ty: "" } : { ten: "", gt: "" }); datF("tc." + b.dataset.them, JSON.stringify(v)); veBai(); return; }
      if (b.dataset.xoa) { var i = +b.closest("tr").dataset.i, v2 = vaoTC()[b.dataset.xoa]; v2.splice(i, 1); datF("tc." + b.dataset.xoa, JSON.stringify(v2)); veBai(); return; }
    });
    $("tl-chip").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var t = b.textContent;
      if (t === "Phỏng vấn em") { PV = true; gui("", "phong_van"); return; }
      if (t === "Soát bảng tài chính") { gui("Soát giúp em bảng mục tiêu tài chính.", "soat_tc"); return; }
      gui(t, "chat");
    });
    $("tl-dung").addEventListener("click", function () { PV = false; veTroLy(); toast("Đã dừng phỏng vấn. Hỏi gì cứ nhắn trợ lý nhé."); });
    var o = $("tl-o");
    function guiO() { var t = o.value; o.value = ""; o.style.height = ""; gui(t); }
    $("tl-gui").addEventListener("click", guiO);
    o.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); guiO(); } });
    o.addEventListener("input", function () { o.style.height = ""; o.style.height = Math.min(140, o.scrollHeight) + "px"; });
    $("ca-tl-mo").addEventListener("click", moTroLy);
    $("ca-full").addEventListener("click", function () { phongTo(true); });
    $("ca-thoat").addEventListener("click", function () { phongTo(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.querySelector(".ca-app.phong-to") && !document.fullscreenElement) phongTo(false); });
    document.addEventListener("fullscreenchange", function () { if (thatSu && !document.fullscreenElement) { thatSu = false; phongTo(false); } });
    $("tl-x").addEventListener("click", function () { $("ca-tl").classList.remove("mo"); });
    window.addEventListener("beforeunload", function (e) { if (KEYS.some(function (k) { return Object.keys(BAN[k]).length; })) { e.preventDefault(); e.returnValue = ""; } });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) hoi(); });
  }

  // Học viên mẫu: thầy chuyển qua lại giữa giao diện thầy và giao diện học viên, làm lại hoặc khôi phục bài mẫu.
  function veThanhMau() {
    var el = $("ca-thu"), id = CFG.hv, thu = !!CFG.thu_hv;
    el.hidden = false; el.className = "ca-thu" + (thu ? " hv" : "");
    el.innerHTML = (thu ? "👁 <span>Thầy đang xem <b>giao diện học viên</b> của bài mẫu. Mọi thứ giống hệt học viên thấy: làm bài, hỏi trợ lý, phỏng vấn, nộp chặng.</span>"
      : "🧪 <span><b>Học viên mẫu.</b> Chuyển sang giao diện học viên để thử làm bài như học viên thật.</span>") +
      '<span class="sp"></span><a class="ca-btn nho ' + (thu ? "" : "chinh") + '" href="/tisa-coach/?hv=' + id + (thu ? "" : "&xem=hv") + '">' + (thu ? "← Về giao diện thầy (duyệt chặng)" : "👁 Xem như học viên") + "</a>" +
      '<button class="ca-btn nho xanh" data-mau="day_du">📘 Xem bài hoàn chỉnh 10 chặng</button>' +
      '<button class="ca-btn nho" data-mau="tu_dau">Làm lại từ chặng 1</button><button class="ca-btn nho" data-mau="khoi_phuc">Bài mẫu đang làm dở</button>';
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mau]"); if (!b) return;
      var tuDau = b.dataset.mau === "tu_dau", dayDu = b.dataset.mau === "day_du";
      if (!confirm(tuDau ? "Xóa sạch bài của học viên mẫu này để thử lại từ chặng 1?" : dayDu ? "Bật bài HOÀN CHỈNH cả 10 chặng (đã qua hết) cho học viên mẫu này? Bài đang làm của mẫu sẽ được thay." :
        "Đưa học viên mẫu này về bài mẫu đang làm dở (đã làm chặng 2, 3, chờ duyệt chặng 3)?")) return;
      fetch("/tisa-coach/api/admin/hv/" + id + "/mau", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ tu_dau: tuDau, day_du: dayDu }) })
        .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) { toast(j.error || "Chưa làm được.", true); return; } KEYS.forEach(function (k) { BAN[k] = {}; }); location.reload(); });
    });
  }
  function batDau() {
    var nm = CFG.ten || "";
    $("ca-title").firstChild.nodeValue = ADMIN ? "Lộ trình của " + (nm || "học viên") : "Coach 1:1" + (nm ? " · " + nm : "");
    document.title = (ADMIN ? "Lộ trình của " + (nm || "học viên") : "Coach 1:1") + " | TISA BOT";
    if (CFG.mau) veThanhMau();
    if (CFG.thu_hv) $("ca-back").hidden = false;
    if (ADMIN) { $("ca-back").hidden = false; $("tl-go").hidden = true; $("tl-chip").hidden = true; $("tl-chi").hidden = false; }
    if (NGUOI.loai === "phu") {
      var out = $("ca-out"); out.hidden = false; out.textContent = "⎋ " + (NGUOI.ten || "Đăng xuất");
      out.addEventListener("click", function () { if (confirm("Đăng xuất khỏi Coach 1:1?")) fetch("/tisa-coach/dang-xuat", { method: "POST", credentials: "same-origin" }).then(function () { location.href = "/tisa-coach/dang-nhap"; }); });
    }
    ganSuKien();
    napLan1().then(function () {
      $("ca-tai").remove(); hienTinhTrang("ok"); hienPeer();
      CHON = trangThai().hien; veTatCa();
      if (chiXem) toast("Chương trình đã kết thúc, lộ trình chỉ để xem.");
      setInterval(hoi, 4000);
    }, function (j) {
      $("ca-tai").innerHTML = "<div><h2>Chưa mở được lộ trình</h2><p>" + esc((j && j.error) || "Không kết nối được máy trung tâm.") + '</p><button class="ca-btn chinh" onclick="location.reload()">Thử lại</button></div>';
    });
  }
  batDau();
})();
