/* Coach 1:1 V3.86: trang lộ trình (V3.94: 11 chặng, thêm Tư vấn và chốt sale ở chặng 10, Đo lường thành chặng 11).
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
  // V3.97: mỗi chặng có mã cố định (ma, khóa dữ liệu) và số thứ tự hiển thị (so). CHON, st[...], nop, duyệt đều theo mã.
  var THU_TU = DL.CHANG.map(function (c) { return c.ma; });
  function CH(ma) { return DL.CHANG.filter(function (c) { return c.ma === +ma; })[0] || DL.CHANG[0]; }
  function SO(ma) { return (DL.SO_MA || {})[ma] || ma; }
  function sauMa(ma) { var i = THU_TU.indexOf(+ma), bo = (D.hs_duyet || {}).bo || {}; for (i = i + 1; i > 0 && i < THU_TU.length; i++) if (!bo[THU_TU[i]]) return THU_TU[i]; return null; }
  var KEYS = ["hs_main", "hs_duyet", "hs_chat"];
  // V4.00 Lộ trình 2: học viên tự làm thêm 12 chặng cho công ty khác. Bài làm và khung trợ lý lưu ở khóa riêng (hs2_main,
  // hs2_chat), mở sẵn mọi chặng, không cần thầy duyệt. Chỉ ở máy học viên (thầy và chế độ "xem như học viên" luôn là lộ trình 1).
  // Tối đa 5 lộ trình tự làm (số 2 đến 6), danh sách tên ở khóa hs_lt.
  var LT_KEY = "coach-lt" + (CFG.hv ? "-" + CFG.hv : ""), LTN = (!CFG.admin && +localStorage.getItem(LT_KEY)) || 1; if (!(LTN >= 2 && LTN <= 6)) LTN = 1;
  var LT2 = LTN > 1, DS_LT = [], SEQ_LT = 0;
  function W(k) { return LT2 && (k === "hs_main" || k === "hs_chat") ? "hs" + LTN + k.slice(2) : k; }
  function UW(k) { var m = /^hs([2-6])(_main|_chat)$/.exec(k); return m ? "hs" + m[2] : k; }
  // V3.97: model AI chọn ở khung Trợ lý Coach, áp cho MỌI lần gọi AI của trang (trợ lý, nút AI Agent, gợi ý, Bộ não).
  var MODEL = null;
  try { MODEL = JSON.parse(localStorage.getItem("coach-model") || "null"); } catch (e) { MODEL = null; }
  var fetch = function (url, opt) {
    if (MODEL && opt && typeof opt.body === "string" && /\/tisa-coach\/api\/(hoi|bo-nao\/dien|san-pham\/doc)$/.test(String(url))) {
      try { var o = JSON.parse(opt.body); o.model = MODEL; opt = Object.assign({}, opt, { body: JSON.stringify(o) }); } catch (e) { /* để nguyên */ }
    }
    return window.fetch(url, opt);
  };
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
  // Hộp xác nhận trong trang (thay hộp confirm mặc định của trình duyệt cho đẹp và đồng bộ giao diện).
  var XN_QUA = null;
  function xacNhan(noi, ok, opt) {
    opt = opt || {};
    var cu = document.querySelector(".xn-nen"); if (cu) cu.remove();
    var nen = document.createElement("div"); nen.className = "xn-nen";
    nen.innerHTML = '<div class="xn" role="dialog" aria-modal="true"><div class="xn-i' + (opt.nguy ? " nguy" : "") + '">' + (opt.nguy ? "🗑" : "?") + "</div>" +
      "<h4>" + esc(opt.tieu || "Xác nhận") + "</h4>" + (noi ? "<p>" + esc(noi) + "</p>" : "") +
      '<div class="xn-nut"><button class="ca-btn vien" data-xn="huy">Hủy</button><button class="ca-btn ' + (opt.nguy ? "do" : "chinh") + '" data-xn="ok">' + esc(opt.nut || "Đồng ý") + "</button></div></div>";
    var dong = function (lam) { document.removeEventListener("keydown", phim, true); nen.remove(); if (lam) ok(); };
    var phim = function (e) { if (e.key === "Escape") { e.preventDefault(); dong(false); } else if (e.key === "Enter") { e.preventDefault(); dong(true); } };
    nen.addEventListener("click", function (e) { var b = e.target.closest("[data-xn]"); if (b) dong(b.dataset.xn === "ok"); else if (e.target === nen) dong(false); });
    document.addEventListener("keydown", phim, true);
    document.body.appendChild(nen); setTimeout(function () { var o = nen.querySelector('[data-xn="ok"]'); if (o) o.focus(); }, 30);
  }
  function daXN(khoa, noi, chay, opt) { if (XN_QUA === khoa) { XN_QUA = null; return true; } xacNhan(noi, function () { XN_QUA = khoa; chay(); }, opt); return false; }
  function toast(t, loi) {
    var d = document.createElement("div"); d.textContent = t; if (loi) d.className = "loi";
    $("ca-toast").appendChild(d); setTimeout(function () { d.remove(); }, loi ? 5200 : 3000);
  }

  // ------------------------------------------------------------------ kho đồng bộ
  function rong(k) { return k === "hs_main" ? { v: 2, f: {}, nop: {} } : k === "hs_duyet" ? { v: 2, c: {} } : { m: [] }; }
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
  function docV(v, k) { try { var o = JSON.parse(v); return o && typeof o === "object" ? doiBan(k, o) : rong(k); } catch (e) { return rong(k); } }
  // V3.94: chèn chặng 10 "Tư vấn và chốt sale"; bài làm cũ của chặng 10 (Đo lường) chuyển sang chặng 11. Làm lúc đọc, ghi lại khi lưu.
  function doiBan(k, o) {
    function doiKhoa(m, a, b) { if (m && m[a] !== undefined && m[b] === undefined) { m[b] = m[a]; delete m[a]; } }
    if (k === "hs_main" && !(o.v >= 2)) {
      doiKhoa(o.nop, "10", "11"); doiKhoa(o.f, "bai.10", "bai.11");
      if (o.bc && o.bc.he_thong) o.bc.he_thong.forEach(function (x) { if (x.chang === 10) x.chang = 11; });
      o.v = 2;
    }
    if (k === "hs_duyet" && !(o.v >= 2)) { doiKhoa(o.c, "10", "11"); o.v = 2; }
    // V3.97 lộ trình 12 chặng: dữ liệu vẫn theo mã chặng (không đổi), chỉ số chặng trong báo cáo chẩn đoán (hệ thống nên áp dụng) đổi sang số mới.
    if (k === "hs_main" && !(o.v >= 3)) {
      var M = { 3: 5, 4: 3, 5: 7, 7: 8, 8: 10, 9: 11, 10: 9, 11: 12 };
      if (o.bc && o.bc.he_thong) o.bc.he_thong.forEach(function (x) { if (M[x.chang]) x.chang = M[x.chang]; });
      o.v = 3;
    }
    return o;
  }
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
  // ---- đồng bộ bài làm vào Bộ não (máy học viên): mỗi chặng một file markdown, ghi lại 8 giây sau lần sửa cuối ----
  var DB_BN = !ADMIN && !CFG.thu_hv && /\/tisa-coach\/api\/board$/.test(BASE), hBN = null;
  function mdTu(v, sau) {
    sau = sau || 0; var lui = new Array(sau + 1).join("  ");
    if (v == null || v === "") return "";
    if (typeof v !== "object") return String(v);
    if (Array.isArray(v)) return v.map(function (x) { return typeof x === "object" ? lui + "- " + mdTu(x, sau + 1).trim().replace(/\n/g, "\n" + lui + "  ") : lui + "- " + String(x); }).join("\n");
    var nhan = function (k) { var t = k.replace(/_/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };
    return Object.keys(v).map(function (k) { var x = v[k]; if (x == null || x === "" || (Array.isArray(x) && !x.length)) return ""; return typeof x === "object" ? lui + "**" + nhan(k) + "**:\n" + mdTu(x, sau + 1) : lui + "**" + nhan(k) + "**: " + x; }).filter(Boolean).join("\n");
  }
  function tepBoNao() {
    var st = trangThai(), o = TC.tinh(vaoTC()), pr = TC.pheu(o, vaoPheu()), dau = function (t) { return "# " + t + "\n\n_Đồng bộ tự động từ Coach 1:1 (TISA BOT), " + new Date().toLocaleString("vi-VN") + ". Sửa trong Coach 1:1, file này tự cập nhật._\n\n"; };
    var bai = function (n) {
      var gv = (X("gv" + n) || []).filter(function (g) { return (g.van_de || "").trim(); }), gh = X("ghim" + n) || [];
      return (F("bai." + n).trim() ? "\n\n## Bài làm chặng " + SO(n) + "\n\n" + F("bai." + n).trim() : "") +
        (gv.length ? "\n\n## Gỡ vướng\n\n" + gv.map(function (g) { var s = ((g.gp || {}).giai_phap || [])[g.chon]; return "### " + g.van_de + "\n\n" + (s ? "Giải pháp chọn: **" + s.ten + "**. " + (s.cach || "") + "\n\n" : "") + (g.ke_hoach ? mdTu(g.ke_hoach) : ""); }).join("\n\n") : "") +
        (F("ghi." + n).trim() ? "\n\n## Ghi chú\n\n" + F("ghi." + n).trim() : "") +
        (gh.length ? "\n\n## Đã ghim\n\n" + gh.map(function (x) { return "### " + x.ten + "\n\n" + x.md; }).join("\n\n") : "");
    };
    var t = {};
    var bg = buoiCuoi();
    t["00-tong-quan.md"] = dau("Coach 1:1: " + (CFG.ten || "")) + "Tiến độ: " + st.soQua + "/" + st.tong + " chặng, đang ở chặng " + SO(st.hien) + " (" + CH(st.hien).ten + ").\n\n" +
      DL.CHANG.map(function (c) { var s = st[c.ma]; return "- Chặng " + c.so + " " + c.ten + ": " + (s.qua ? "đã qua" : s.cho ? "chờ thầy duyệt" : s.mo ? "đang làm" : "chưa mở"); }).join("\n") +
      (bg ? "\n\n## Việc thầy giao buổi " + ngayVN(bg.luc) + "\n\n" + (bg.viec || []).map(function (x) { return "- " + x; }).join("\n") + (bg.ghi ? "\n\nGhi chú: " + bg.ghi : "") : "") +
      "\n\nCác file khác trong thư mục này là bài làm từng chặng, dùng làm dữ liệu cho công việc thật (viết bài, quảng cáo, tư vấn, chăm khách).";
    t["01-chan-doan-doanh-nghiep.md"] = dau("Chẩn đoán doanh nghiệp") + DL.CAU_HOI.filter(function (q) { return F("cd." + q.id).trim(); }).map(function (q) { return "**" + q.hoi + "**\n" + F("cd." + q.id).trim(); }).join("\n\n") +
      (D.hs_main.bc ? "\n\n## Báo cáo chẩn đoán\n\n" + mdTu(D.hs_main.bc) : "");
    t["02-muc-tieu-tai-chinh.md"] = dau("Mục tiêu tài chính") + (o.sp_can ? TC.tomTat(o) : "Chưa đủ số.") + (F("tc.cam_ket") ? "\n\n**Cam kết mỗi ngày:** " + F("tc.cam_ket") : "") + (!pr.thieu ? "\n\n## Phễu\n\n" + TC.tomTatPheu(pr) : "");
    t["03-chan-dung-khach-hang.md"] = dau("Chân dung khách hàng") + mdTu(X("c4")) + bai(4);
    var dns = X("nhan_su") || [];
    if (dns.length) t["01c-nhan-su-va-luong.md"] = dau("Nhân sự và lương") + "| Vị trí | Số người | Lương mỗi người/tháng | Việc chính | Nhóm việc |\n|---|---|---|---|---|\n" +
      dns.map(function (x) { var l = NS_LOAI.filter(function (y) { return y[0] === x.loai; })[0]; return "| " + [x.vi_tri, x.so_nguoi, x.luong, x.viec, l ? l[1] : ""].map(function (v) { return String(v || "").replace(/\|/g, "/").replace(/\n/g, " "); }).join(" | ") + " |"; }).join("\n");
    var dsp = X("san_pham") || [];
    if (dsp.length) t["01b-danh-muc-san-pham.md"] = dau("Danh mục sản phẩm, dịch vụ") + "| Danh mục | Tên | Công dụng | Giá bán | Giá vốn | Đơn vị |\n|---|---|---|---|---|---|\n" +
      dsp.map(function (x) { return "| " + [x.danh_muc, x.ten, x.cong_dung, x.gia_ban, x.gia_von, x.don_vi].map(function (v) { return String(v || "").replace(/\|/g, "/").replace(/\n/g, " "); }).join(" | ") + " |"; }).join("\n");
    t["11-pheu-san-pham.md"] = dau("Phễu sản phẩm 0đ-1đ-3đ-10đ") + mdTu(X("c_sp")) + bai(12);
    var tho = X("c4_tho");
    if (tho && (tho.muc || []).length) t["12-binh-luan-that-cua-khach.md"] = dau("Bình luận, đánh giá thật của khách") + (tho.yc ? "**Yêu cầu nghiên cứu:**\n" + tho.yc + "\n\n" : "") +
      "Lần nghiên cứu " + new Date(tho.luc).toLocaleString("vi-VN") + ", " + tho.muc.length + " ý kiến (giữ nguyên lời khách, dùng cho nội dung, quảng cáo, tư vấn):\n\n" +
      tho.muc.slice(0, 300).map(function (m) { return "- " + m.x + (m.like ? " (" + m.like + " like)" : "") + (m.n ? " · " + m.n : ""); }).join("\n");
    t["04-kenh-doi-thu-pheu.md"] = dau("Kênh, đối thủ, phễu") + (X("c5_kenh") ? "## Kênh và tuyến nội dung\n\n" + mdTu(X("c5_kenh")) : "") + (X("c5_dt") ? "\n\n## Đối thủ và thị trường\n\n" + mdTu(X("c5_dt")) : "") + (window.CoachND ? CoachND.md() : "") + (F("c5.cam_ket") ? "\n\n**Cam kết:** " + F("c5.cam_ket") : "") + bai(5);
    t["05-thuong-hieu-noi-dung.md"] = dau("Thương hiệu và sản xuất nội dung") + mdTu(X("c6")) + bai(6);
    t["06-leadpage.md"] = dau("Leadpage") + (X("c7_web") ? "**Link:** " + (X("c7_web").url || X("c7_web").duong) + "\n\n" : "") + mdTu(X("c7")) + (window.CoachTrang ? CoachTrang.md() : "") + bai(7);
    t["07-crm-cham-soc-khach.md"] = dau("CRM và chăm sóc khách") + mdTu(X("c8")) + bai(8);
    t["08-quang-cao.md"] = dau("Chạy quảng cáo") + mdTu(X("c9")) + (window.CoachQC ? CoachQC.md() : "") + bai(9);
    t["09-tu-van-chot-sale.md"] = dau("Tư vấn và chốt sale") + mdTu(X("c_tv")) + bai(10);
    t["10-do-luong.md"] = dau("Đo lường và tối ưu") + (dsTuan().length ? duLieuTuan() : "Chưa có số tuần.") + bai(11) +
      ((D.hs_duyet.buoi || []).length ? "\n\n## Nhật ký buổi coach\n\n" + D.hs_duyet.buoi.map(function (x) { return "- " + ngayVN(x.luc) + ": " + (x.ghi || "") + ((x.viec || []).length ? " | Việc giao: " + x.viec.join("; ") : ""); }).join("\n") : "");
    return t;
  }
  function henBoNao() {
    if (!DB_BN) return;
    clearTimeout(hBN); hBN = setTimeout(function () {
      var t; try { t = tepBoNao(); } catch (e) { return; }
      fetch("/tisa-coach/api/bo-nao", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ tep: t, lt: LTN }) }).catch(function () {});
    }, 8000);
  }
  function dat(k, p, v) {
    if (chiXem) return;
    datP(D[k], p, v);
    BAN[k][p] = ++dem;
    if (k !== "hs_chat") henBoNao();
    hienTinhTrang("luu");
    clearTimeout(hen[k]); hen[k] = setTimeout(function () { luu(k); }, 700);
  }
  function luu(k) {
    if (dangLuu[k]) { dangLuu[k] = 2; return; }
    var chup = {}; Object.keys(BAN[k]).forEach(function (p) { chup[p] = BAN[k][p]; });
    if (!Object.keys(chup).length) return;
    dangLuu[k] = 1;
    if (LT2 && k === "hs_duyet") { BAN[k] = {}; dangLuu[k] = 0; return; }
    api("put", { method: "POST", body: JSON.stringify({ items: [{ k: W(k), v: JSON.stringify(D[k]), base: SEQ[k] }] }) }).then(function (j) {
      var lai = dangLuu[k] === 2; dangLuu[k] = 0;
      if (!j.ok) {
        if (j._st === 403 && j.readOnly) { chiXem = true; veTatCa(); }
        hienTinhTrang("loi"); toast(j.error || "Chưa lưu được, đang thử lại…", true);
        setTimeout(function () { luu(k); }, 4000); return;
      }
      var ap = (j.applied || []).filter(function (x) { return x.k === W(k); })[0];
      var xung = (j.conflicts || []).filter(function (x) { return x.k === W(k); })[0];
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
    // V4.08: gọi sync và get CÙNG LÚC (trước đây lần lượt, mỗi lượt qua máy trung tâm mất 0,3 đến 0,9 giây).
    // head lấy số nhỏ hơn giữa hai bên để lượt đồng bộ sau không bỏ sót thay đổi xen giữa hai lần gọi.
    var pS = api("sync?since=999999999999&ping=1"),
      pG = api("get?keys=" + KEYS.filter(function (k) { return !(LT2 && k === "hs_duyet"); }).map(W).join(","));
    return Promise.all([pS, pG]).then(function (r) {
      var s = r[0], j = r[1];
      if (!s.ok) throw s;
      chiXem = !!s.readOnly; peer = s.peerSeen;
      head = typeof j.head === "number" ? Math.min(s.head || 0, j.head) : (s.head || 0);
      if (!j.ok) throw j;
      (j.items || []).forEach(function (it) { var k = UW(it.k); if (it.v && KEYS.indexOf(k) >= 0) { D[k] = docV(it.v, k); SEQ[k] = it.seq; } });
    });
  }
  var canVe = false;
  function hoi() {
    return api("sync?since=" + head + "&ping=1").then(function (j) {
      if (!j.ok) { if (j._st === 403 || j._st === 503) hienTinhTrang("loi"); return; }
      peer = j.peerSeen; hienPeer();
      var doi = false;
      (j.items || []).forEach(function (it) {
        var k = UW(it.k);
        if (W(k) !== it.k || KEYS.indexOf(k) < 0 || (LT2 && k === "hs_duyet") || it.seq <= SEQ[k]) return;
        var v = it.v ? docV(it.v, k) : rong(k);
        if (Object.keys(BAN[k]).length || k === "hs_chat") nenLai(k, v); else D[k] = v;
        SEQ[k] = it.seq; doi = true;
      });
      head = j.seq || head;
      if (tinhTrang === "loi" && !KEYS.some(function (x) { return Object.keys(BAN[x]).length; })) hienTinhTrang("ok");
      if (doi) { canVe = true; veNeuRanh(); henBoNao(); }
      if (j.more) return hoi();
    }, function () { hienTinhTrang("loi"); });
  }
  function veNeuRanh() {
    if (!canVe) return;
    var a = document.activeElement;
    veThanhSo(); veLoTrinh(); veTroLy();
    if (TAB === "bc" && !(a && $("ca-bc").contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName))) veBuoi();
    if (a && $("ca-bai").contains(a) && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return; // đang gõ: chờ rời ô rồi vẽ lại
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
    var nop = D.hs_main.nop || {}, c = D.hs_duyet.c || {}, bo = D.hs_duyet.bo || {}, st = {}, truoc = null, hien = THU_TU[THU_TU.length - 1];
    THU_TU.forEach(function (n) {
      var d = c[n] || {}, np = nop[n] || "";
      var s = { nop: np, d: d, bo: n > 2 && !!bo[n] };   // thầy bỏ chặng này cho học viên (không hợp việc kinh doanh)
      if (LT2) { s.bo = false; s.qua = !!np; s.cho = false; s.sua = false; s.mo = true; st[n] = s; truoc = n; return; }
      s.qua = n === 1 ? !!np : d.tt === "qua";
      s.cho = n > 1 && !!np && (!d.luc || np > d.luc);
      s.sua = !s.cho && d.tt === "sua";
      s.mo = s.bo || truoc === null || st[truoc].qua || s.qua || !!np;   // chặng đã qua hoặc đã nộp thì luôn mở (lộ trình đổi thứ tự)
      st[n] = s; if (!s.bo) truoc = n;                                 // chặng bị bỏ không chặn chặng sau
    });
    for (var i = 0; i < THU_TU.length; i++) if (!st[THU_TU[i]].qua && !st[THU_TU[i]].bo) { hien = THU_TU[i]; break; }
    st.hien = hien;
    st.soQua = THU_TU.filter(function (k) { return st[k].qua && !st[k].bo; }).length;
    st.tong = THU_TU.filter(function (k) { return !st[k].bo; }).length;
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
    out.push("Tiến độ: đang ở chặng " + SO(st.hien) + " (" + CH(st.hien).ten + "); đã qua " + st.soQua + "/" + st.tong + " chặng.");
    var tatCa = kieu === "phong_van";
    if (moiKN()) out.push("TÌNH TRẠNG: MỚI KHỞI NGHIỆP. Học viên đang nghiên cứu và bán thử, chưa có số liệu vận hành (doanh thu, đơn, quảng cáo, nhân sự…). " +
      "Câu bỏ trống là chưa có, không phải quên: không hỏi lại, không chấm trừ, không bịa số. Lời khuyên phải hợp người mới: kiểm chứng nhu cầu trước, bán thử quy mô nhỏ, " +
      "giữ vốn ít, ưu tiên kênh miễn phí và người quen, đặt mốc đo đơn giản (số khách hỏi, số đơn đầu tiên). Khi cần số thì nêu rõ là ước tính và cách kiểm lại.");
    var cau = DL.CAU_HOI.filter(function (q) { return (tatCa && !boQuaKN(q)) || F("cd." + q.id).trim(); }).map(function (q) {
      return "[" + q.id + "] " + hoiCau(q) + "\n→ " + (F("cd." + q.id).trim() || "(chưa trả lời)");
    });
    out.push("BỘ CÂU HỎI CHẨN ĐOÁN" + (tatCa ? "" : " (các câu đã trả lời)") + ":\n" + (cau.join("\n") || "(chưa trả lời câu nào)"));
    var o = TC.tinh(vaoTC());
    if (!o.thieu.length) out.push("BẢNG TÀI CHÍNH (chặng 5, tính bằng công thức):\n" + TC.tomTat(o) + "\nCảnh báo: " + o.canh_bao.map(function (c) { return c.t; }).join(" | "));
    if (F("tc.cam_ket")) out.push("CAM KẾT MỖI NGÀY: " + F("tc.cam_ket"));
    var bc = D.hs_main.bc;
    if (bc && kieu !== "bao_cao") {
      out.push("BÁO CÁO CHẨN ĐOÁN ĐÃ LẬP: " + (bc.tom_tat || "") +
        "\nThiếu sót: " + (bc.thieu_sot || []).map(function (x) { return x.van_de; }).join("; ") +
        "\nHệ thống ưu tiên: " + (bc.he_thong || []).filter(function (x) { return x.uu_tien === 1; }).map(function (x) { return x.ten + " (chặng " + x.chang + ")"; }).join("; "));
    }
    var td = X("bc_td") || {};
    if ((td.bo_sung || []).length) out.push("THÔNG TIN HỌC VIÊN BỔ SUNG, ĐÍNH CHÍNH SAU KHI ĐỌC BÁO CÁO CHẨN ĐOÁN (đã xác nhận qua trao đổi, tin hơn suy đoán cũ):\n" + td.bo_sung.map(function (x) { return "- " + x; }).join("\n"));
    if (kieu === "bao_cao" && (td.m || []).length) out.push("TRAO ĐỔI CỦA HỌC VIÊN VỀ BÁO CÁO LẦN TRƯỚC (đọc kỹ chỗ học viên phản biện, lập lại cho đúng thực tế):\n" + td.m.slice(-14).map(function (x) { return (x.r === "u" ? "Học viên: " : "Trợ lý: ") + String(x.x || "").slice(0, 700); }).join("\n"));
    var c4 = X("c4");
    if (c4 && kieu !== "chan_dung") out.push("CHÂN DUNG KHÁCH HÀNG (chặng 3, " + (c4.nguon === "that" ? "từ dữ liệu thật" : "giả định") + "): " + [(c4.nhan_vat || {}).ten, (c4.nhan_vat || {}).tuoi, (c4.nhan_vat || {}).nghe].filter(Boolean).join(", ") +
      "\nNỗi đau: " + (c4.noi_dau || []).map(function (x) { return x.y; }).join("; ") + "\nKhao khát: " + (c4.khao_khat || []).map(function (x) { return x.y; }).join("; ") + "\nLý do chần chừ: " + (c4.ly_do_chan_chu || []).join("; ") +
      ((c4.tep || []).length ? "\nCÁC TỆP KHÁCH HÀNG:\n" + c4.tep.filter(function (p) { return !p.bo; }).map(function (p, i) { return (i + 1) + ". " + (p.ten || "") + (p.ty_trong ? " (" + p.ty_trong + ")" : "") + ": " + (p.mo_ta || "") +
        "\n   Nỗi đau: " + (p.noi_dau || []).join("; ") + "\n   Khao khát: " + (p.khao_khat || []).join("; ") + "\n   Mong muốn: " + (p.mong_muon || []).join("; ") +
        (p.nhan_khau ? "\n   Nhân khẩu học: " + NK.filter(function (x) { return (p.nhan_khau || {})[x[0]]; }).map(function (x) { return x[1] + " " + p.nhan_khau[x[0]]; }).join("; ") : "") +
        (p.target_qc ? "\n   Target quảng cáo: " + TG.filter(function (x) { return ((p.target_qc || {})[x[0]] || []).length; }).map(function (x) { return x[1] + ": " + p.target_qc[x[0]].join(", "); }).join(" | ") : ""); }).join("\n") : ""));
    if (c4 && (c4.tep || []).length && tepChon(c4).length) out.push("TỆP KHÁCH ƯU TIÊN (chặng 3): " + tepChon(c4).map(function (i) { return c4.tep[i - 1].ten; }).join("; ") +
      ((c4.thong_diep || []).length ? "\nBẢN ĐỒ THÔNG ĐIỆP: " + c4.thong_diep.map(function (x) { return (x.tep || "") + ": \"" + (x.thong_diep_chinh || "") + "\" | Hook: " + (x.hook || []).join(" / ") + " | Gỡ chần chừ: " + (x.go_chan_chu || []).map(function (g) { return g.chan_chu + " → " + g.tra_loi; }).join("; "); }).join("\n") : ""));
    var nsu = X("nhan_su") || [];
    if (nsu.length) { var nt = nsTong(nsu); out.push("BẢNG NHÂN SỰ VÀ LƯƠNG (chặng 2): " + nt.nguoi + " người" + (nt.quy ? ", quỹ lương khoảng " + TC.hienTien(nt.quy) + "/tháng" + (nt.pt != null ? " (khoảng " + nt.pt + "% doanh thu)" : "") : "") + "\n" +
      nsu.map(function (x) { var l = NS_LOAI.filter(function (y) { return y[0] === x.loai; })[0]; return "- " + (x.vi_tri || "?") + ": " + (x.so_nguoi || "?") + " người, lương " + (x.luong || "chưa ghi") + "/người/tháng" + (l ? ", nhóm: " + l[1] : "") + (x.viec ? ". Việc: " + x.viec : ""); }).join("\n")); }
    var crm = (X("c_crm") || {}).chot;
    if (crm && kieu !== "the_ai") out.push("BẢNG CRM ĐÃ CHỐT (chặng " + SO(8) + "): cột " + (crm.cot || []).join(", ") + ". Nhóm khách: " + (crm.nhom || []).join(", ") + ".\nGiai đoạn chăm sóc: " +
      (crm.giai_doan || []).map(function (g) { return (g.ten || "") + (g.nhac_sau ? " (liên hệ lại sau " + g.nhac_sau + " ngày)" : "") + (g.tin_mau ? ": \"" + String(g.tin_mau).slice(0, 160) + "\"" : ""); }).join("; "));
    [10, 8].forEach(function (m) {
      var K9 = khung(m); if (!K9) return;
      K9.the.filter(function (t) { return t.dac_biet === "hoi"; }).forEach(function (t) {
        var d = t.cau.map(function (c) { var v = traLoi(m, t, c).trim(); return v ? "- " + c.hoi + "\n  " + v : ""; }).filter(Boolean);
        if (d.length) out.push(t.ten.toUpperCase() + " (chặng " + SO(m) + ", học viên tự kể):\n" + d.join("\n"));
      });
    });
    var dmsp = X("san_pham") || [];
    if (dmsp.length) out.push("DANH MỤC SẢN PHẨM, DỊCH VỤ (" + dmsp.length + " mục, chặng 2):\n" + dmsp.slice(0, 60).map(function (x) {
      return "- " + (x.danh_muc ? "[" + x.danh_muc + "] " : "") + x.ten + (x.gia_ban ? ": giá " + x.gia_ban : "") + (x.gia_von ? ", vốn " + x.gia_von : "") + (x.don_vi ? "/" + x.don_vi : "") + (x.cong_dung ? ". " + x.cong_dung : "") + ((x.anh || []).length ? " (có " + x.anh.length + " ảnh)" : ""); }).join("\n"));
    var sp = X("c_sp");
    if (sp && kieu !== "pheu_sp") {
      var bac = function (k, nhan) { return (sp[k] || []).map(function (x) { return "- " + nhan + ": " + (x.ten || "") + (x.gia ? " (" + x.gia + ")" : "") + (x.cho_tep ? ", cho " + x.cho_tep : ""); }).join("\n"); };
      out.push("PHỄU SẢN PHẨM (chặng 4):\n" + [bac("b0", "Quà 0đ"), bac("b1", "Mở đầu 1đ"), bac("b3", "Chính 3đ"), bac("b10", "Cao cấp 10đ")].filter(Boolean).join("\n") +
        ((sp.duong || []).length ? "\nĐường chuyển: " + sp.duong.map(function (d) { return (d.tu || "") + " lên " + (d.sang || "") + " (" + (d.ty_le || "?") + "): " + (d.cach || ""); }).join("; ") : ""));
    }
    var kn = X("c5_kenh");
    if (kn && kieu !== "kenh") out.push("KÊNH ĐÃ CHỌN (chặng 7): " + (kn.kenh || []).map(function (k) { return k.ten + " (" + k.vai_tro + ")"; }).join(", ") + "\nTuyến nội dung: " + (kn.tuyen || []).map(function (t) { return t.ten; }).join("; "));
    if (window.CoachND && kieu !== "nd_goi_y") { var ndt = CoachND.tomTat(); if (ndt) out.push(ndt); }
    var dtk = X("c5_dt");
    if (dtk && kieu !== "doi_thu") out.push("ĐỐI THỦ VÀ THỊ TRƯỜNG (chặng 7): " + (dtk.tong_quan || "") + "\nKhoảng trống: " + (dtk.khoang_trong || []).join("; "));
    var pr = TC.pheu(o, vaoPheu());
    if (!pr.thieu && (F("c5.cpa") || F("c5.view_don") || F("c5.pt0") || kn)) out.push("PHỄU CHẶNG 5 (tính bằng công thức):\n" + TC.tomTatPheu(pr));
    if (F("c5.cam_ket")) out.push("CAM KẾT CHẶNG 5: " + F("c5.cam_ket"));
    if (dsTuan().length && kieu !== "tuan") out.push("SỐ THỰC CÁC TUẦN (chặng 12):\n" + duLieuTuan());
    var bgc = buoiCuoi();
    if (bgc && kieu !== "tom_tat_coach") out.push("BUỔI COACH GẦN NHẤT (" + bgc.luc.slice(0, 10) + "): " + (bgc.ghi || "") + "\nViệc thầy giao: " + (bgc.viec || []).join("; "));
    var c6 = X("c6"), tth = tomTatTH();
    if (tth) out.push(tth);
    else if (c6 && kieu !== "thuong_hieu") out.push("BỘ NHẬN DIỆN (chặng 6): màu " + (c6.mau || []).map(function (m) { return m.ten + " " + m.hex + " (" + (m.dung || "") + ")"; }).join("; ") +
      "\nFont: " + ((c6.font || {}).tieu_de || "") + " / " + ((c6.font || {}).noi_dung || "") + "\nGiọng văn: " + ((c6.giong_van || {}).tinh_cach || "") + ". Nên: " + ((c6.giong_van || {}).nen || []).join("; ") + ". Không nên: " + ((c6.giong_van || {}).khong_nen || []).join("; "));
    var c7 = X("c7");
    if (c7) out.push("KẾ HOẠCH LEADPAGE (chặng 8): " + (c7.kieu === "ban" ? "bán thẳng" : "tặng quà đổi thông tin") + ". Quà: " + (c7.qua || "") + "\nTiêu đề: " + (c7.tieu_de || "") + "\nPhụ đề: " + (c7.phu_de || "") +
      "\nCác khối: " + (c7.khoi || []).map(function (x) { return x.ten + ": " + x.noi_dung; }).join("\n") + "\nForm: " + (c7.form || []).join(", ") + "\nNút: " + (c7.cta || "") + (F("c7.link") ? "\nLink: " + F("c7.link") : ""));
    var c8 = X("c8");
    if (c8 && kieu !== "crm") out.push("CRM (chặng 10): nhóm khách " + (c8.nhom || []).map(function (x) { return x.ten; }).join(", ") + "; Zalo nhắc 3 lần đã soạn; chatbot " + (c8.chatbot || []).length + " câu.");
    var ctv = X("c_tv");
    if (ctv && kieu !== "tu_van") out.push("KỊCH BẢN TƯ VẤN VÀ CHỐT SALE (chặng 9, học viên đã chốt): " + (ctv.quy_trinh || []).map(function (b) { return b.buoc + ": " + (b.mau || []).join(" / "); }).join("\n") +
      "\nXử lý từ chối: " + (ctv.tu_choi || []).map(function (t) { return "\"" + t.cau + "\" -> " + t.tra_loi; }).join("\n") + (ctv.kpi ? "\nTỷ lệ chốt mục tiêu: " + (ctv.kpi.ty_le_chot || "") : ""));
    if (X("c7_web")) out.push("LEADPAGE ĐANG CHẠY trên Quản lý web: " + (X("c7_web").url || X("c7_web").duong));
    if (window.CoachTrang) { var lpt = CoachTrang.tomTat(); if (lpt) out.push(lpt); }
    if (window.CoachQC) { var qct = CoachQC.tomTat(); if (qct) out.push(qct); } // V4.08: mẫu quảng cáo đang test, thử nghiệm tối ưu
    var c9 = X("c9");
    if (c9 && kieu !== "quang_cao") out.push("QUẢNG CÁO (chặng 11): " + (c9.muc_tieu || "") + ", " + (c9.nen_tang || "") + ", " + (c9.ngan_sach_ngay || "") + " đồng/ngày. Ngưỡng tắt: " + ((c9.nguong || {}).tat || ""));
    THU_TU.filter(function (n) { return n > 2; }).forEach(function (n) {
      if (F("bai." + n).trim()) out.push("BÀI LÀM CHẶNG " + SO(n) + " (" + CH(n).ten + ")" + ":\n" + F("bai." + n).trim().slice(0, 2500));
      var gvn = (X("gv" + n) || []).filter(function (g) { return (g.van_de || "").trim(); });
      if (gvn.length) out.push("VẤN ĐỀ HỌC VIÊN ĐANG GỠ Ở CHẶNG " + SO(n) + ":\n" + gvn.map(function (g) { var s = ((g.gp || {}).giai_phap || [])[g.chon]; return "- " + g.van_de + (s ? " → đang triển khai: " + s.ten : ""); }).join("\n"));
      if (F("ghi." + n).trim()) out.push("GHI CHÚ CỦA HỌC VIÊN CHẶNG " + SO(n) + ":\n" + F("ghi." + n).trim().slice(0, 1500));
      var gn = (D.hs_duyet.giao || {})[n] || [];
      if (gn.length) out.push("THẦY GIAO RIÊNG CHẶNG " + SO(n) + ":\n" + gn.map(function (v, i) { var k = "c" + n + "_" + (v.id || i), tl = F("gk." + k).trim();
        return "- " + (v.loai === "cau_hoi" ? "[Câu hỏi] " : "[Bài tập] ") + v.v + (F("gx." + k) === "1" ? " (đã xong)" : "") + (tl ? "\n  Học viên trả lời: " + tl.slice(0, 800) : ""); }).join("\n"));
    });
    var boDs = THU_TU.filter(function (n) { return st[n] && st[n].bo; });
    if (boDs.length) out.push("THẦY ĐÃ BỎ CÁC CHẶNG (không phù hợp với doanh nghiệp này, đừng đề xuất làm): " + boDs.map(function (n) { return SO(n) + " " + CH(n).ten; }).join("; "));
    var c = D.hs_duyet.c || {};
    Object.keys(c).forEach(function (n) { if (c[n].loi) out.push("Thầy nhận xét chặng " + SO(+n) + " (" + CH(+n).ten + "): " + c[n].loi); });
    return out.join("\n\n");
  }

  // ------------------------------------------------------------------ vẽ: thanh số liệu, lộ trình
  function veThanhSo() {
    var o = TC.tinh(vaoTC()), st = trangThai(), H = TC.hienTien, S = TC.hienSo, P = TC.hienPt;
    var td = '<div class="o td" data-di="' + st.hien + '"><small>Tiến độ lộ trình</small><b>' + st.soQua + "/" + st.tong + ' chặng</b><div class="bar"><i style="width:' + Math.round(st.soQua * 100 / Math.max(1, st.tong)) + '%"></i></div></div>';
    if (o.thieu.length || !o.sp_can) { $("ca-so").innerHTML = td + '<div class="goi">Hoàn thành chặng 5 (Mục tiêu tài chính) để thấy các con số mục tiêu ở đây.</div>'; return; }
    var oo = [["Lợi nhuận mục tiêu", H(o.ln) + "/th"], ["Doanh thu cần", H(o.dt_can) + "/th"], ["Cần bán", S(o.sp_can) + " " + (o.dv === "sản phẩm" ? "sp" : o.dv)],
      ["Đơn mỗi ngày", S(o.don_ngay)], ["Tỷ suất lợi nhuận", P(o.ty_suat_ln)], ["Hòa vốn", S(o.hoa_von_sp) + " sp"], ["QC tối đa / đơn", H(o.cpa_hoa_von)]];
    $("ca-so").innerHTML = td + oo.map(function (x) { return '<div class="o" data-di="3"><small>' + x[0] + "</small><b>" + x[1] + "</b></div>"; }).join("");
  }
  // Cột lộ trình (V3.97): chia 6 giai đoạn, mỗi chặng một dòng nối bằng đường dọc, màu theo trạng thái.
  var GIAI_DOAN = [["Hiểu doanh nghiệp", [1, 2]], ["Khách hàng và sản phẩm", [3, 4]], ["Con số mục tiêu", [5]], ["Thương hiệu và kéo khách", [6, 7, 8]], ["Chốt và giữ khách", [9, 10]], ["Tăng tốc và tối ưu", [11, 12]]];
  function doiLoTrinh(lt) {
    if (+lt === LTN) return;
    var di = function () { localStorage.setItem(LT_KEY, String(lt)); location.reload(); };
    if (KEYS.some(function (k) { return Object.keys(BAN[k]).length; })) { KEYS.forEach(function (k) { luu(k); }); setTimeout(di, 1500); } else di();
  }
  var LT_TAO = false, LT_SUA = 0;
  function doiTenLT(so, ten) {
    ten = String(ten || "").trim().slice(0, 60);
    if (!ten) { toast("Nhập tên mới cho lộ trình.", true); return; }
    luuDsLT(DS_LT.map(function (x) { return x.so === so ? Object.assign({}, x, { ten: ten }) : x; }), function () { LT_SUA = 0; toast("Đã đổi tên lộ trình."); });
  }
  function luuDsLT(moi, xong) {
    api("put", { method: "POST", body: JSON.stringify({ items: [{ k: "hs_lt", v: JSON.stringify({ ds: moi }), base: SEQ_LT }] }) }).then(function (j) {
      var ap = (j.applied || [])[0], xung = (j.conflicts || [])[0];
      if (ap) { SEQ_LT = ap.seq; DS_LT = moi; if (xong) xong(); veLoTrinh(); return; }
      if (xung) { SEQ_LT = xung.seq; try { DS_LT = (JSON.parse(xung.v) || {}).ds || []; } catch (e) { DS_LT = []; } toast("Danh sách lộ trình vừa đổi ở máy khác, thử lại.", true); veLoTrinh(); return; }
      var tu = (j.rejected || [])[0];
      toast(tu && tu.why === "khóa" ? "Máy trung tâm của thầy chưa lên bản mới nên chưa lưu được lộ trình mới. Thầy cập nhật TISA BOT trên máy trung tâm (Cài đặt, Cập nhật) rồi thử lại." : (j.error || "Chưa lưu được danh sách lộ trình."), true);
    }, function () { toast("Mất kết nối.", true); });
  }
  function taiDsLT() {
    if (CFG.admin) return;
    api("get?keys=hs_lt").then(function (j) {
      var it = (j.items || [])[0]; if (it) { SEQ_LT = it.seq; try { DS_LT = (JSON.parse(it.v) || {}).ds || []; } catch (e) { DS_LT = []; } }
      if (LT2 && !DS_LT.some(function (x) { return x.so === LTN; })) { localStorage.setItem(LT_KEY, "1"); location.reload(); return; }
      veLoTrinh();
    });
  }
  function taoLT(ten) {
    ten = String(ten || "").trim().slice(0, 60);
    if (!ten) { toast("Nhập tên công ty cho lộ trình mới.", true); return; }
    var dung = DS_LT.map(function (x) { return x.so; }), so = [2, 3, 4, 5, 6].filter(function (n) { return dung.indexOf(n) < 0; })[0];
    if (!so) { toast("Đã đủ 5 lộ trình tự làm.", true); return; }
    luuDsLT(DS_LT.concat([{ so: so, ten: ten, luc: bayGio() }]), function () { LT_TAO = false; doiLoTrinh(so); });
  }
  function xoaLT(so) {
    var x = DS_LT.filter(function (y) { return y.so === so; })[0]; if (!x) return;
    if (!daXN("xoa-lt-" + so, "Xóa lộ trình \"" + x.ten + "\" và toàn bộ bài làm, khung trợ lý của lộ trình này. Không khôi phục được.", function () { xoaLT(so); }, { nut: "Xóa lộ trình", tieu: "Xóa lộ trình " + so + "?" })) return;
    api("get?keys=hs" + so + "_main,hs" + so + "_chat").then(function (j) {
      var items = (j.items || []).map(function (it) { return { k: it.k, v: null, base: it.seq }; });
      return items.length ? api("put", { method: "POST", body: JSON.stringify({ items: items }) }) : null;
    }).then(function () { luuDsLT(DS_LT.filter(function (y) { return y.so !== so; }), function () { if (LTN === so) doiLoTrinh(1); else toast("Đã xóa lộ trình."); }); });
  }
  function veChonLT() {
    if (CFG.admin) return "";
    var hien = DS_LT.filter(function (x) { return x.so === LTN; })[0];
    return '<div class="lt-chon"><button class="' + (LT2 ? "" : "on") + '" data-lt="1"><b>Lộ trình 1</b><small>Thầy coach</small></button>' +
      DS_LT.slice().sort(function (a, b) { return a.so - b.so; }).map(function (x) {
        if (LT_SUA === x.so) return '<span class="lt-tao"><input id="lt-ten-sua" data-so="' + x.so + '" value="' + esc(x.ten) + '" maxlength="60"><button class="ca-btn chinh nho" data-lt-luu="' + x.so + '">Lưu</button><button class="ai-nho" data-lt-sua-huy="1">×</button></span>';
        return '<span class="lt-o' + (x.so === LTN ? " on" : "") + '"><button data-lt="' + x.so + '"><b>Lộ trình ' + x.so + "</b><small>" + esc(x.ten) + '</small></button><button class="lt-xoa lt-sua" data-lt-sua="' + x.so + '" title="Đổi tên lộ trình">✎</button><button class="lt-xoa" data-lt-xoa="' + x.so + '" title="Xóa lộ trình này">×</button></span>';
      }).join("") +
      (DS_LT.length < 5 ? (LT_TAO ? '<span class="lt-tao"><input id="lt-ten" placeholder="Tên công ty, ví dụ: Spa Hoa Mai" maxlength="60"><button class="ca-btn chinh nho" data-lt-tao="1">Tạo</button><button class="ai-nho" data-lt-huy="1">×</button></span>'
        : '<button class="lt-moi" data-lt-moi="1">+ Tạo lộ trình mới <small>(còn ' + (5 - DS_LT.length) + ")</small></button>") : "") + "</div>" +
      (hien ? '<p class="lt2-ghi">Lộ trình ' + hien.so + " cho <b>" + esc(hien.ten) + "</b>: mở sẵn 12 chặng, tự làm, không cần thầy duyệt. Gói Coach 1:1 hỗ trợ lộ trình 1.</p>" : "");
  }
  function veLoTrinh() {
    var st = trangThai(), pt = Math.round(st.soQua * 100 / Math.max(1, st.tong));
    var dong = function (c) {
      var s = st[c.ma], cls = s.bo ? "bo" : s.qua ? "qua" : s.cho ? "cho" : s.sua ? "sua" : c.ma === st.hien ? "dang" : !s.mo ? "khoa" : "mo";
      var dau = s.bo ? "⤼" : s.qua ? "✓" : !s.mo ? "🔒" : c.so;
      var nhan = s.bo ? '<span class="nhan bo">Thầy cho bỏ qua</span>' : s.cho ? '<span class="nhan cho">Chờ thầy duyệt</span>' : s.sua ? '<span class="nhan sua">Thầy yêu cầu sửa</span>' : c.ma === st.hien && !s.qua ? '<span class="nhan dang">Đang làm</span>' : "";
      return '<button class="ca-st ' + cls + '" data-ch="' + c.ma + '"' + (c.ma === CHON ? ' aria-current="true"' : "") + ' aria-label="Chặng ' + c.so + ": " + esc(c.ten) + '"><span class="so">' + dau + '</span><span class="nd"><span class="k">Chặng ' + c.so + "</span><b>" + esc(c.ten) + "</b><small>" + esc(c.ngan) + "</small>" + nhan + "</span></button>";
    };
    $("ca-lt").innerHTML = veChonLT() + '<div class="lt-dau"><div class="lt-t"><span>Lộ trình ' + st.tong + ' chặng' + (st.tong < THU_TU.length ? " (thầy bỏ " + (THU_TU.length - st.tong) + ")" : "") + '</span><b>' + st.soQua + "/" + st.tong + '</b></div><div class="lt-bar"><i style="width:' + pt + '%"></i></div></div>' +
      GIAI_DOAN.map(function (g, i) {
        var ds = g[1].map(function (so) { return DL.CHANG[so - 1]; }).filter(Boolean);
        var xong = ds.filter(function (c) { return st[c.ma].qua || st[c.ma].bo; }).length;
        return '<div class="lt-gd' + (xong === ds.length ? " xong" : "") + '"><div class="lt-gd-t"><span>' + (i + 1) + "</span>" + esc(g[0]) + (xong === ds.length ? ' <em>✓</em>' : "") + "</div>" + ds.map(dong).join("") + "</div>";
      }).join("");
  }


  // ------------------------------------------------------------------ vẽ: khu làm bài
  function suaDuoc(n) { var st = trangThai(); return !chiXem && (ADMIN || st[n].mo); }
  function dauChang(c) {
    return '<div class="ch-dau"><div class="k">Chặng ' + c.so + "/" + DL.CHANG.length + "</div><h2>" + esc(c.ten) + "</h2><p>" + esc(c.muc_tieu) + "</p>" +
      c.dau_ra.map(function (x) { return '<span class="ch-chip">✓ ' + esc(x) + "</span>"; }).join("") + "</div>";
  }
  var daVeChang = null;
  // Giữ chỗ đang xem khi vẽ lại (V3.97): nhớ ô vừa bấm, vẽ lại xong kéo ô đó về đúng vị trí cũ trên màn hình.
  // Chạy được cả khi trang cuộn trong khung bài lẫn khi cả cửa sổ cuộn (màn hẹp, phóng to).
  var NEO = null;
  function ganNeo(el) {
    var x = el && el.closest ? el.closest("[data-nc-nt],[data-nc],[data-f],[data-k-ai],[data-tep-sua],[data-tep-xoa],[data-phan],[data-gyo],[data-gyo-chon],[data-gv],[data-gx],[data-tlm],[data-tep-nk],[data-ks-them],[data-ks-xoa],[data-k-sua]") : null;
    if (!x) { NEO = null; return; }
    var a = [].slice.call(x.attributes).filter(function (t) { return /^data-/.test(t.name); })[0];
    NEO = a ? { sel: "[" + a.name + '="' + String(a.value).replace(/"/g, '\\"') + '"]', top: x.getBoundingClientRect().top, luc: Date.now() } : null;
  }
  function veBai() {
    var cuonCu = $("ca-bai").scrollTop, cuaSo = window.scrollY, neo = NEO && Date.now() - NEO.luc < 4000 ? NEO : null;
    var st = trangThai(); if (!CHON) CHON = st.hien;
    var c = CH(CHON), h = dauChang(c);
    var bg = buoiCuoi();
    var KH = khung(CHON) && CHON > 1;
    if (!KH && !ADMIN && bg && (bg.viec || []).length && (Date.now() - new Date(bg.luc)) < 30 * 86400000) h += '<div class="viec-thay">📌 <b>Việc thầy giao buổi coach ' + esc(ngayVN(bg.luc)) + ":</b>" + ul(bg.viec) + "</div>";
    if (st[CHON].bo) h += '<div class="ch-bo">⤼ <b>Thầy đã bỏ chặng này</b> vì chưa phù hợp với việc kinh doanh của ' + (ADMIN ? "học viên" : "anh/chị") + '. Chặng không tính vào tiến độ và không chặn các chặng sau. Vẫn xem được để tham khảo.' +
      (ADMIN ? ' <button class="ai-nho" data-bo-chang="0">Khôi phục chặng này</button>' : "") + "</div>";
    if (!st[CHON].mo && !ADMIN) h += '<div class="ch-khoa">🔒 <b>Thầy chưa giao chặng này.</b> Anh/chị bấm vào xem trước nội dung được nhưng chưa điền được. Thầy cho qua chặng trước thì chặng này tự mở.</div>';
    if (chiXem) h += '<div class="ch-khoa">Chương trình đã kết thúc, lộ trình chỉ để xem lại.</div>';
    if (KH) h += veKhung(CHON, suaDuoc(CHON)); else h += CHON === 1 ? veC1() : CHON === 2 ? veC2() : CHON === 3 ? veC3() : CHON === 4 ? veC4() : CHON === 5 ? veC5() : CHON === 6 ? veC6() : CHON === 7 ? veC7() : CHON === 8 ? veC8() : CHON === 9 ? veC9() : CHON === 10 ? veCTuVan() : CHON === 11 ? veC10() : veCChung(CHON);
    if (CHON > 1 && !KH) h += veChan(CHON);
    $("ca-bai-in").innerHTML = h;
    if (CHON === 3 && $("tc-kq")) veKetQuaTC();
    if (CHON === 5) veKetQuaPheu();
    if (window.CoachND) CoachND.sauVe();
    if (CHON === 8) { if (window.CoachTrang) CoachTrang.taiKhachCRM(); else taiKhachWeb(); }
    if (CHON === 7 && window.CoachTrang) CoachTrang.sauVe();
    else if (CHON === 7 && X("c7_html") && $("lp-xem")) $("lp-xem").srcdoc = X("c7_html");
    // Chỉ cuộn lên đầu khi sang chặng khác; bấm nút trong cùng chặng (thêm dòng, AI làm xong...) giữ nguyên chỗ đang xem.
    if (CHON !== daVeChang) $("ca-bai").scrollTop = 0;
    else {
      $("ca-bai").scrollTop = cuonCu; if (window.scrollY !== cuaSo) window.scrollTo(0, cuaSo);
      if (neo) { try { var moi = $("ca-bai").querySelector(neo.sel); if (moi && !/^\[data-phan/.test(neo.sel)) { var lech = moi.getBoundingClientRect().top - neo.top; if (Math.abs(lech) > 2) { $("ca-bai").scrollTop += lech; if (Math.abs(moi.getBoundingClientRect().top - neo.top) > 2) window.scrollBy(0, moi.getBoundingClientRect().top - neo.top); } } } catch (e) { /* bỏ qua */ } }
    }
    daVeChang = CHON;
  }
  // Chặng 1 Khởi động (V3.97): hành trình 6 giai đoạn nối nhau thay cho lưới ô rời.
  var GD_CT = [
    { icon: "🔍", hoi: "Mình đang đứng ở đâu?", ra: "Báo cáo chấm điểm 8 mảng, biết rõ chỗ đang rò tiền" },
    { icon: "🎯", hoi: "Bán cho ai, bán món gì trước?", ra: "Ít nhất 3 tệp khách và bậc thang sản phẩm 0đ-1đ-3đ-10đ" },
    { icon: "🧮", hoi: "Muốn lãi bao nhiêu, mỗi ngày cần bán mấy đơn?", ra: "Một con số cam kết mỗi ngày, tính bằng công thức" },
    { icon: "📣", hoi: "Làm sao để khách tự tìm đến mình?", ra: "Bộ nhận diện, kênh nội dung đều tay, leadpage có link thật" },
    { icon: "🤝", hoi: "Khách hỏi rồi, chốt thế nào, giữ thế nào?", ra: "Kịch bản chốt sale, chatbot 24/7, CRM bán thêm" },
    { icon: "🚀", hoi: "Đổ tiền quảng cáo sao cho có lãi?", ra: "Quảng cáo có ngưỡng tắt, tăng; báo cáo số thật mỗi tuần" }
  ];
  function veC1() {
    var st = trangThai(), ten = CFG.ten || "anh/chị", cur = CH(st.hien);
    var chipCh = function (so) { var c = DL.CHANG[so - 1]; if (!c) return ""; var s = st[c.ma];
      return '<button class="kd-ch ' + (s.bo ? "bo" : s.qua ? "qua" : c.ma === st.hien ? "dang" : "") + '" data-di="' + c.ma + '"><i>' + (s.qua ? "✓" : c.so) + "</i>" + esc(c.ten) + "</button>"; };
    var gd = GIAI_DOAN.map(function (g, i) {
      var ct = GD_CT[i], xong = g[1].every(function (so) { var c = DL.CHANG[so - 1]; return c && (st[c.ma].qua || st[c.ma].bo); }), dang = g[1].some(function (so) { var c = DL.CHANG[so - 1]; return c && c.ma === st.hien; });
      return '<div class="kd-gd kd-v' + (i + 1) + (xong ? " xong" : dang ? " dang" : "") + '"><div class="kd-gd-dau"><span class="kd-so">' + (xong ? "✓" : i + 1) + '</span><span class="kd-ic">' + ct.icon + "</span></div>" +
        '<div class="kd-gd-ten">Giai đoạn ' + (i + 1) + "</div><h4>" + esc(g[0]) + '</h4><p class="kd-hoi">“' + esc(ct.hoi) + '”</p><div class="kd-chs">' + g[1].map(chipCh).join("") + '</div><div class="kd-ra"><b>Bạn có trong tay</b>' + esc(ct.ra) + "</div></div>";
    }).join("");
    var buoc = [["📖", "Hiểu chặng", "Đọc 2 phút: chặng này giúp gì"], ["✨", "Làm cùng AI", "Trả lời câu hỏi hoặc bấm Gợi ý, AI Agent làm phần nặng"], ["🧩", "Gỡ vướng", "Kẹt chỗ nào, AI đưa 10 cách, chọn 1"], ["📌", "Bài thầy giao", "Hoàn thành bài bắt buộc và bài thầy giao thêm"], ["🏁", "Tổng kết, nộp", "Xem lại một trang, nộp thầy duyệt"], ["✅", "Thầy duyệt", "Cho qua hoặc góp ý, chặng sau tự mở"]];
    return '<div class="kd-hero"><div class="kd-hero-nd"><span class="kd-nhan">Coach 1:1 · TISA BOT</span><h2>Chào ' + esc(ten) + ", cùng xây một cỗ máy bán hàng <em>tự chạy</em> cho doanh nghiệp của mình</h2>" +
      "<p>Không học lý thuyết suông. Mỗi chặng anh/chị làm thật trên chính doanh nghiệp của mình, có AI làm cùng từng bước và thầy duyệt trước khi đi tiếp. Đi hết lộ trình là có đủ khách, sản phẩm, con số, nội dung, kịch bản chốt và quảng cáo chạy được.</p>" +
      '<div class="kd-so-lieu"><div><b>' + st.tong + '</b><small>chặng làm thật</small></div><div><b>6</b><small>giai đoạn</small></div><div><b>1</b><small>trợ lý AI đọc hết hồ sơ</small></div><div><b>1:1</b><small>thầy kèm riêng</small></div></div></div>' +
      (st.hien !== 1 || st[1].qua ? '<button class="kd-tiep" data-di="' + st.hien + '"><small>Đang làm</small><b>Chặng ' + cur.so + ": " + esc(cur.ten) + "</b><span>Vào làm tiếp →</span></button>" : "") + "</div>" +
      '<div class="the kd-hanh-trinh"><h3>🗺 Hành trình 6 giai đoạn</h3><p class="goi-y">Mỗi giai đoạn trả lời một câu hỏi lớn của việc kinh doanh. Làm xong giai đoạn trước thì giai đoạn sau dùng lại kết quả, không phải làm lại từ đầu. Bấm vào chặng để xem.</p>' +
      '<div class="kd-duong">' + gd + "</div>" +
      '<div class="kd-dich"><span>🏆</span><div><b>Đích đến</b>Một hệ thống bán hàng chạy mỗi ngày: khách tự tìm đến qua nội dung và quảng cáo, nhận quà 0đ, mua thử 1đ, được tư vấn chốt đúng kịch bản, chăm lại để mua 3đ và 10đ, và anh/chị nhìn số mỗi tuần để biết chỉnh chỗ nào.</div></div></div>' +
      '<div class="the"><h3>🔁 Mỗi chặng đi qua 6 bước giống nhau</h3><div class="kd-quy">' + buoc.map(function (x, i) { return '<div class="kd-b"><span class="kd-b-ic">' + x[0] + "</span><b>" + (i + 1) + ". " + x[1] + "</b><small>" + x[2] + "</small></div>"; }).join('<span class="kd-mui">→</span>') + "</div></div>" +
      '<div class="the"><h3>👥 Ba người đồng hành cùng anh/chị</h3><div class="kd-doi">' +
      '<div class="kd-n"><span>🧑‍🏫</span><b>Thầy coach</b><small>Duyệt từng chặng, giao bài sát doanh nghiệp, gặp 1:1 định kỳ để gỡ chỗ khó.</small></div><span class="kd-cong">+</span>' +
      '<div class="kd-n"><span>🧭</span><b>Trợ lý Coach</b><small>Ở cột phải, đã đọc hết hồ sơ và bài làm. Hỏi gì cũng được, giải thích, soát số, luyện chốt sale.</small></div><span class="kd-cong">+</span>' +
      '<div class="kd-n"><span>🤖</span><b>Đội Quân AI</b><small>Cộng sự làm thay việc: viết bài, thiết kế, làm video, lên quảng cáo, chăm khách, mang sẵn thương hiệu của anh/chị.</small></div></div></div>' +
      (ADMIN ? "" : '<div class="kd-cta">' + (st[1].qua ? '<span class="ch-chip">✓ Đã bắt đầu ' + esc(luc(st[1].nop)) + '</span><button class="ca-btn chinh" data-di="' + st.hien + '">Vào chặng ' + cur.so + " →</button>"
        : '<p>Sẵn sàng chưa? Chặng đầu tiên chỉ mất khoảng 20 phút: trả lời bộ câu hỏi về doanh nghiệp (điền sẵn được từ Bộ não).</p><button class="ca-btn chinh lon" data-lam="bat-dau"' + (chiXem ? " disabled" : "") + ">Bắt đầu hành trình →</button>") + "</div>");
  }
  // ---- chọn model AI và mức suy nghĩ (nút nhỏ dưới ô nhắn của Trợ lý Coach, giống thanh model của khung chat)
  var MDS = { ds: [], chinh: {} }, MUC = [["off", "Tắt"], ["low", "Low"], ["medium", "Medium"], ["high", "High"], ["xhigh", "X-High"]];
  function tenModel(id) {
    var m = String(id || "").split("/").pop().replace(/-(\d{8})$/, "");
    var c = m.match(/^claude-(opus|sonnet|haiku)-(\d+)-(\d+)/); if (c) return c[1].charAt(0).toUpperCase() + c[1].slice(1) + " " + c[2] + "." + c[3];
    return m.replace(/^gpt-/i, "GPT-").replace(/^gemini-/i, "Gemini ");
  }
  function luuModel() { if (MODEL && (MODEL.provider || MODEL.reasoning)) localStorage.setItem("coach-model", JSON.stringify(MODEL)); else { MODEL = null; localStorage.removeItem("coach-model"); } }
  function veModel() {
    var o = $("tl-model"); if (!o) return;
    var p = MODEL && MODEL.provider ? MDS.ds.filter(function (x) { return x.provider === MODEL.provider; })[0] : null;
    var ten = p ? (MODEL.model ? tenModel(MODEL.model) : p.name) : (MDS.chinh.model ? tenModel(MDS.chinh.model) : (MDS.chinh.name || "Model chính"));
    var muc = (MODEL && MODEL.reasoning) || "medium", mt = (MUC.filter(function (x) { return x[0] === muc; })[0] || MUC[2])[1];
    o.innerHTML = '<div class="tlm-o"><button class="tlm-chip" data-tlm="model"><i></i>' + esc(ten) + (p ? '<span class="tlm-ghim" title="Đang chọn riêng cho Coach">📌</span>' : "") + '<b>▾</b></button><div class="tlm-pop" data-pop="model" hidden>' +
      '<button class="tlm-dong' + (!p ? " chon" : "") + '" data-tlm-chon="">Theo model chính<small>' + esc(MDS.chinh.name || "") + (MDS.chinh.model ? " · " + esc(tenModel(MDS.chinh.model)) : "") + "</small></button>" +
      MDS.ds.map(function (x) {
        var ms = (x.models || []).length ? x.models : [""];
        return '<div class="tlm-nhom">' + esc(x.name) + "</div>" + ms.map(function (m) {
          var v = JSON.stringify({ provider: x.provider, model: m || "" }), ch = p && p.provider === x.provider && (MODEL.model || "") === (m || "");
          return "<button class=\"tlm-dong" + (ch ? " chon" : "") + "\" data-tlm-chon='" + esc(v) + "'>" + esc(m ? tenModel(m) : x.name + " (mặc định)") + (m && tenModel(m) !== m ? "<small>" + esc(m) + "</small>" : "") + "</button>";
        }).join("");
      }).join("") + "</div></div>" +
      '<div class="tlm-o"><button class="tlm-chip muc" data-tlm="muc">' + esc(mt) + '<b>▾</b></button><div class="tlm-pop nho" data-pop="muc" hidden><div class="tlm-nhom">Mức suy nghĩ</div>' +
      MUC.map(function (x) { return '<button class="tlm-dong' + (x[0] === muc ? " chon" : "") + '" data-tlm-muc="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</div></div>" +
      '<span class="tlm-ghi">Áp cho Trợ lý và mọi nút AI trong Coach</span>';
    o.hidden = false;
  }
  function taiModel() {
    var o = $("tl-model"); if (!o) return;
    window.fetch("/tisa-coach/api/models", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) { o.hidden = true; return; }
      MDS.ds = j.providers || []; MDS.chinh = j.main || {};
      if (MODEL && MODEL.provider && !MDS.ds.some(function (p) { return p.provider === MODEL.provider; })) { delete MODEL.provider; delete MODEL.model; luuModel(); }
      veModel();
    }, function () { o.hidden = true; });
    o.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tlm) { var pop = o.querySelector('[data-pop="' + b.dataset.tlm + '"]'), mo = pop.hidden; o.querySelectorAll(".tlm-pop").forEach(function (x) { x.hidden = true; }); pop.hidden = !mo; return; }
      if (b.dataset.tlmChon != null) {
        var v = b.dataset.tlmChon ? JSON.parse(b.dataset.tlmChon) : null, r = MODEL && MODEL.reasoning;
        MODEL = v ? { provider: v.provider, model: v.model } : {}; if (r) MODEL.reasoning = r; luuModel(); veModel();
        toast(v ? "Từ giờ Trợ lý và các gợi ý AI dùng " + (v.model ? tenModel(v.model) : b.textContent) + "." : "Đã về model chính của TISA BOT."); return;
      }
      if (b.dataset.tlmMuc) { MODEL = MODEL || {}; MODEL.reasoning = b.dataset.tlmMuc; luuModel(); veModel(); toast("Mức suy nghĩ: " + b.textContent + "."); }
    });
    document.addEventListener("click", function (e) { if (!o.contains(e.target)) o.querySelectorAll(".tlm-pop").forEach(function (x) { x.hidden = true; }); });
  }
  // ---- chặng 2: điền sẵn từ Bộ Não Thứ 2 (học viên đã học khóa MKT AI Agent có sẵn hồ sơ trong Bộ não)
  var BN = { ds: null, chon: "", dang: false, kq: null, tick: {}, sua: {} };
  function taiDsBoNao() {
    BN.ds = [];
    fetch("/tisa-coach/api/bo-nao/ds", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (j) { BN.ds = (j && j.ds) || []; if (BN.ds.length && !BN.chon) BN.chon = BN.ds[0].duong_dan; if (CHON === 2) veBai(); }, function () { /* máy không đọc được: ẩn nút */ });
  }
  function veBoNaoC2() {
    if (BN.ds === null) { taiDsBoNao(); return ""; }
    if (!BN.ds.length) return "";
    var h = '<div class="the bn-the"><h3>🧠 Điền sẵn từ Bộ Não Thứ 2</h3><p class="goi-y">Anh/chị đã học khóa MKT AI Agent và có hồ sơ doanh nghiệp trong Bộ não? Bấm nút dưới, AI đọc Bộ não rồi điền nháp các câu hỏi. Anh/chị xem lại, chọn câu muốn dùng và sửa nếu cần. Câu nào Bộ não chưa có thì vẫn tự trả lời như bình thường.</p>' +
      '<div class="hanh-dong">' + (BN.ds.length > 1 ? '<select id="bn-chon">' + BN.ds.map(function (x) { return '<option value="' + esc(x.duong_dan) + '"' + (x.duong_dan === BN.chon ? " selected" : "") + ">" + esc(x.ten) + " (" + esc(x.nguon) + ")</option>"; }).join("") + "</select>" : '<span class="goi-y" style="margin:0">Bộ não: <b>' + esc(BN.ds[0].ten) + "</b></span>") +
      '<button class="ca-btn chinh" data-bn="doc"' + (BN.dang ? " disabled" : "") + ">🧠 " + (BN.kq ? "Đọc lại Bộ não" : "Điền từ Bộ não thứ 2") + "</button>" + (BN.dang ? '<span class="dang-cho">AI đang đọc Bộ não, khoảng 1 phút…</span>' : "") + "</div>";
    var k = BN.kq;
    if (k) {
      var ids = Object.keys(k.cap_nhat || {});
      h += '<p class="bn-tom">Bộ não <b>' + esc(k.bo_nao) + "</b> (đã đọc " + (k.tep || []).length + " tệp): điền được <b>" + ids.length + "/" + DL.CAU_HOI.length + "</b> câu." + ((k.thieu || []).length ? " Còn " + k.thieu.length + " câu Bộ não chưa có thông tin, anh/chị tự trả lời." : "") + "</p>";
      if (ids.length) {
        h += ids.map(function (id) {
          var q = DL.CAU_HOI.filter(function (x) { return x.id === id; })[0]; if (!q) return "";
          var cu = F("cd." + id).trim(), ch = BN.tick[id] !== undefined ? BN.tick[id] : !cu, v = BN.sua[id] != null ? BN.sua[id] : k.cap_nhat[id];
          return '<label class="bn-o' + (ch ? " chon" : "") + '"><input type="checkbox" data-bn-tick="' + id + '"' + (ch ? " checked" : "") + "><div><b>" + id.toUpperCase() + ". " + esc(q.hoi) + "</b>" +
            (q.kieu === "chon" ? '<div class="bn-v">' + esc(v) + "</div>" : '<textarea rows="2" data-bn-v="' + id + '">' + esc(v) + "</textarea>") +
            (cu ? '<small class="goi-y">Đang có: ' + esc(cu.slice(0, 160)) + (cu.length > 160 ? "…" : "") + " (tích chọn thì thay bằng câu mới)</small>" : "") +
            ((k.nguon || {})[id] ? '<small class="goi-y">Nguồn: ' + esc(k.nguon[id]) + "</small>" : "") + "</div></label>";
        }).join("") + '<div class="hanh-dong"><button class="ca-btn xanh" data-bn="dung">✓ Dùng các câu đã chọn</button><button class="ca-btn vien" data-bn="bo">Bỏ qua</button></div>';
      }
    }
    return h + "</div>";
  }
  function bnClick(v) {
    if (v === "doc") {
      var sel = $("bn-chon"); if (sel) BN.chon = sel.value;
      BN.dang = true; veBai();
      fetch("/tisa-coach/api/bo-nao/dien", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
        body: JSON.stringify({ duong_dan: BN.chon, cau: DL.CAU_HOI.map(function (q) { return { id: q.id, hoi: q.hoi, chon: q.kieu === "chon" ? q.chon : undefined }; }) }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          BN.dang = false;
          if (!j.ok) { toast(j.error || "Chưa đọc được Bộ não.", true); veBai(); return; }
          BN.kq = j; BN.tick = {}; BN.sua = {};
          toast(Object.keys(j.cap_nhat || {}).length ? "AI đã điền nháp " + Object.keys(j.cap_nhat).length + " câu. Anh/chị xem lại rồi bấm Dùng." : "Bộ não chưa có thông tin cho các câu này.", !Object.keys(j.cap_nhat || {}).length); veBai();
        }, function () { BN.dang = false; toast("Mất kết nối.", true); veBai(); });
      return;
    }
    if (v === "bo") { BN.kq = null; veBai(); return; }
    if (v === "dung") {
      var n = 0;
      Object.keys((BN.kq || {}).cap_nhat || {}).forEach(function (id) {
        var ch = BN.tick[id] !== undefined ? BN.tick[id] : !F("cd." + id).trim(); if (!ch) return;
        var val = String(BN.sua[id] != null ? BN.sua[id] : BN.kq.cap_nhat[id]).trim(); if (!val) return;
        datF("cd." + id, val); n++;
      });
      if (!n) { toast("Chưa chọn câu nào.", true); return; }
      BN.kq = null; toast("Đã điền " + n + " câu từ Bộ não. Anh/chị xem lại từng câu bên dưới và sửa nếu cần."); veBai(); veThanhSo();
    }
  }
  // ---- nút "Gợi ý ý tưởng" cho MỌI câu hỏi: chưa có ý thì AI đưa vài phương án để chọn, có ý rồi thì tự gõ.
  var GYO = {}, GYO_DANG = "";
  function nutGoiY(khoa, hoi, sua) {
    if (!sua || ADMIN) return "";
    var ds = GYO[khoa] || [], el = null;
    var h = '<div class="gyo-hang"><button class="ai-nho gyo-nut" data-gyo="' + esc(khoa) + '" data-gyo-hoi="' + esc(hoi) + '">✨ ' + (ds.length ? "Gợi ý ý khác" : "Chưa có ý tưởng? Gợi ý cho tôi") + "</button>" +
      (GYO_DANG === khoa ? '<span class="dang-cho">AI đang nghĩ…</span>' : ds.length ? '<span class="goi-y" style="margin:0">Bấm ý hợp để thêm vào ô, rồi sửa lại theo ý mình.</span>' : "") + "</div>";
    if (ds.length) h += '<div class="gyo">' + ds.map(function (y, i) { return '<button class="gyo-o" data-gyo-chon="' + esc(khoa) + '" data-gyo-i="' + i + '">+ ' + esc(y) + "</button>"; }).join("") + "</div>";
    return h;
  }
  function oCua(khoa) { return document.querySelector('[data-f="' + khoa + '"]') || document.querySelector('[data-gv="' + khoa + '"]'); }
  function goiYCau(khoa, hoi) {
    var o = oCua(khoa), cu = o ? o.value.trim() : "";
    GYO_DANG = khoa; veBai();
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kieu: "goi_y_cau", ho_so: hoSo("goi_y_cau"), chang: CHON, du_lieu: "CÂU HỎI (chặng " + SO(CHON) + ", " + CH(CHON).ten + "): " + hoi + "\nHỌC VIÊN ĐANG GHI: " + (cu || "(chưa ghi gì)") }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        GYO_DANG = "";
        var y = (((j || {}).ket_qua || {}).y || []).map(function (x) { return String(x || "").trim(); }).filter(Boolean).slice(0, 6);
        if (!j.ok || !y.length) { toast((j && j.error) || "AI chưa gợi ý được, thử lại.", true); veBai(); return; }
        GYO[khoa] = y; veBai();
      }, function () { GYO_DANG = ""; toast("Mất kết nối.", true); veBai(); });
  }
  function chonGoiY(khoa, i) {
    var y = (GYO[khoa] || [])[i], o = oCua(khoa); if (!y || !o) return;
    var cu = o.value.trim(); if (cu.indexOf(y) >= 0) return;
    o.value = cu ? cu + "\n" + y : y; o.dispatchEvent(new Event("input", { bubbles: true }));
    var b = document.querySelector('[data-gyo-chon="' + khoa + '"][data-gyo-i="' + i + '"]'); if (b) { b.classList.add("da"); b.textContent = "✓ " + y; }
  }
  // ---- chặng 2 trong khung 6 tab: mỗi nhóm câu hỏi là một thẻ, báo cáo là thẻ cuối
  // ---- danh mục sản phẩm, dịch vụ (chặng 2): dán chữ, tải tệp, dán link → AI soạn bảng, học viên sửa và điền phần thiếu
  var SP_TEP = [], SP_ANH = [], SP_DANG = false, SP_KQ = null;
  var SP_COT = [["danh_muc", "Danh mục", "Áo, quần…"], ["ten", "Tên sản phẩm, dịch vụ", ""], ["cong_dung", "Công dụng", ""], ["gia_ban", "Giá bán", "480K"], ["gia_von", "Giá vốn", "Chưa có, điền giúp"], ["don_vi", "Đơn vị", "cái, buổi"], ["ghi_chu", "Ghi chú", ""]];
  var SP_MAU = { "Bán lẻ sản phẩm": ["Áo linen cổ V", "Áo, quần, phụ kiện", "cái", "190K", "480K", "Mát, đi làm lịch sự"],
    "Dịch vụ (spa, phòng khám, sửa chữa…)": ["Gội đầu dưỡng sinh", "Chăm sóc tóc, da", "buổi", "60K", "199K", "Thư giãn, giảm đau vai gáy"],
    "Khóa học, sản phẩm số": ["Khóa học quay dựng video", "Khóa học, coaching, ebook", "khóa", "500K", "990K", "Tự quay dựng video bán hàng bằng điện thoại"],
    "Ăn uống (F&B)": ["Cà phê muối", "Đồ uống, món chính", "ly", "12K", "35K", "Vị béo mặn lạ miệng"],
    "B2B, bán sỉ, đại lý": ["Thùng nước 24 chai", "Sỉ, đại lý", "thùng", "95K", "130K", "Giao tận kho, chiết khấu theo số lượng"] };
  var SP_DV = ["cái", "bộ", "khóa", "buổi", "gói", "liệu trình", "tháng", "năm", "phần", "ly", "kg", "thùng", "lượt", "dự án"];
  function spMau() { return SP_MAU[F("cd.a2")] || ["Tên sản phẩm, dịch vụ", "Nhóm sản phẩm", "cái, khóa, buổi…", "500K", "990K", "Giúp khách điều gì"]; }
  function spLai(x) { var b = TC.docTien(x.gia_ban || ""), v = TC.docTien(x.gia_von || ""); if (b == null || v == null || !b) return ""; return TC.hienTien(b - v) + " (" + Math.round((b - v) * 100 / b) + "%)"; }
  function veSanPham(sua) {
    var ds = X("san_pham") || [], thieuVon = ds.filter(function (x) { return !String(x.gia_von || "").trim(); }).length, cach = F("sp.cach") || "tay", m = spMau();
    var dms = []; ds.forEach(function (x) { if (x.danh_muc && dms.indexOf(x.danh_muc) < 0) dms.push(x.danh_muc); });
    var h = "";
    if (sua) {
      h += '<div class="sp-cach"><button class="' + (cach === "tay" ? "on" : "") + '" data-sp-cach="tay">✍️ Tự nhập từng sản phẩm</button><button class="' + (cach === "ai" ? "on" : "") + '" data-sp-cach="ai">✨ Nhờ AI đọc tài liệu, file, link</button></div>';
      if (cach === "tay") h += '<div class="sp-tay"><div class="spt-o">' +
        '<label class="sp-l2"><span>Tên sản phẩm, dịch vụ *</span><input id="spt-ten" placeholder="' + esc(m[0]) + '"></label>' +
        '<label><span>Danh mục</span><input id="spt-dm" list="spt-dms" placeholder="' + esc(m[1]) + '"><datalist id="spt-dms">' + dms.map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist></label>" +
        '<label><span>Đơn vị</span><input id="spt-dv" list="spt-dvs" placeholder="' + esc(m[2]) + '"><datalist id="spt-dvs">' + SP_DV.map(function (x) { return '<option value="' + x + '">'; }).join("") + "</datalist></label>" +
        '<label><span>Giá vốn</span><input id="spt-von" placeholder="' + esc(m[3]) + '" inputmode="decimal"></label>' +
        '<label><span>Giá bán</span><input id="spt-ban" placeholder="' + esc(m[4]) + '" inputmode="decimal"></label>' +
        '<label class="sp-l2"><span>Công dụng, lợi ích chính</span><input id="spt-cd" placeholder="' + esc(m[5]) + '"></label>' +
        '<div class="sp-l4 spt-anh"><span>Ảnh sản phẩm (tối đa 4)</span><div class="spa-o">' + SPT_ANH.map(function (u, j) { return '<span><img src="' + u + '" alt=""><button class="sp-x" data-spt-bo="' + j + '">×</button></span>'; }).join("") +
          (SPT_ANH.length < 4 ? '<label class="spa-them lon" data-sp-tha="spt"><input type="file" accept="image/*" multiple hidden id="spt-anh">＋<small>Thêm ảnh</small></label>' : "") + "</div></div>" +
        '<label class="sp-l4"><span>Ghi chú (combo, quà tặng, thời gian…)</span><input id="spt-gc" placeholder="Không bắt buộc"></label>' +
        '</div><div class="hanh-dong"><button class="ca-btn chinh" data-sp-them-o="1">+ Thêm vào danh mục</button><span class="sp-lai-xem" id="spt-lai"></span><span class="goi-y" style="margin:0">Nhấn Enter để thêm nhanh. Giá ghi kiểu 990K, 1,5tr hay 990.000 đều được.</span></div></div>';
      else h += '<div class="sp-nhap"><label class="kh-cau"><span>Dán bảng giá, mô tả sản phẩm (nếu có)</span><textarea rows="3" data-f="sp.chu" placeholder="' + esc(m[0] + " " + m[4] + ", giá vốn " + m[3]) + '&#10;…">' + esc(F("sp.chu")) + "</textarea></label>" +
        '<div class="sp-ba">' +
        '<div class="sp-khu"><div class="sp-khu-dau">🖼️ <b>Hình ảnh</b><small>' + SP_ANH.length + '/20</small></div><label class="sp-tha" data-sp-tha="anh"><input type="file" id="sp-anh" multiple accept="image/*" hidden><span class="sp-tha-i">＋</span><span>Bấm hoặc kéo thả ảnh vào đây</span><small>Ảnh sản phẩm, bảng giá, menu, tờ rơi, ảnh chụp màn hình. Chọn nhiều ảnh cùng lúc.</small></label>' +
          (SP_ANH.length ? '<div class="sp-anhs">' + SP_ANH.map(function (a, i) { return '<span title="' + esc(a.ten) + '"><img src="' + a.url + '" alt=""><button class="sp-x" data-sp-bo-anh="' + i + '">×</button></span>'; }).join("") + "</div>" : "") + "</div>" +
        '<div class="sp-khu"><div class="sp-khu-dau">📄 <b>Tệp tài liệu</b><small>' + SP_TEP.length + '/10</small></div><label class="sp-tha" data-sp-tha="tep"><input type="file" id="sp-file" multiple accept=".pdf,.xlsx,.xlsm,.docx,.csv,.txt" hidden><span class="sp-tha-i">＋</span><span>Bấm hoặc kéo thả tệp vào đây</span><small>PDF, Excel .xlsx, Word .docx, CSV. Tối đa 10 tệp, mỗi tệp 8MB.</small></label>' +
          (SP_TEP.length ? '<div class="sp-teps">' + SP_TEP.map(function (t, i) { return "<span>📄 " + esc(t.ten) + " <small>" + Math.max(1, Math.round(t.kb)) + 'KB</small><button class="sp-x" data-sp-bo="' + i + '">×</button></span>'; }).join("") + "</div>" : "") + "</div>" +
        '<div class="sp-khu"><div class="sp-khu-dau">🔗 <b>Link trang sản phẩm</b><small>' + dong(F("sp.link")).length + '/10</small></div><textarea class="sp-link" data-f="sp.link" placeholder="Mỗi dòng một link, tối đa 10&#10;https://shop.vn/san-pham&#10;https://fanpage…">' + esc(F("sp.link")) + "</textarea></div>" +
        "</div>" +
        '<div class="hanh-dong"><button class="ca-btn chinh" data-sp-doc="1"' + (SP_DANG ? " disabled" : "") + ">✨ AI đọc và soạn danh mục</button>" + (ds.length ? '<label class="goi-y sp-gop"><input type="checkbox" id="sp-gop" checked> Gộp vào danh mục đang có</label>' : "") +
        (SP_DANG ? '<span class="dang-cho">AI đang đọc tài liệu, khoảng 1 đến 2 phút…</span>' : "") + "</div></div>";
    }
    if (cach === "ai" && SP_KQ && (SP_KQ.nguon || []).length) h += '<ul class="sp-nguon">' + SP_KQ.nguon.map(function (x) { return "<li>" + esc(x.ten) + ": " + (x.loi ? '<span class="loi">' + esc(x.loi) + "</span>" : "đọc được " + (+x.ky_tu || 0).toLocaleString("vi-VN") + " ký tự") + "</li>"; }).join("") + "</ul>";
    if (!ds.length) return h + (sua ? "" : '<p class="goi-y">Chưa có sản phẩm nào.</p>');
    h += '<div class="sp-dau-bang"><b>📋 Danh mục: ' + ds.length + " sản phẩm, dịch vụ</b>" + (thieuVon ? '<span class="sp-thieu">' + thieuVon + " mục chưa có giá vốn, điền vào ô vàng</span>" : '<span class="sp-du">✓ Đủ giá vốn</span>') + "</div>";
    if (cach === "ai" && SP_KQ && SP_KQ.tom_tat) h += '<p class="goi-y">' + esc(SP_KQ.tom_tat) + "</p>";
    if (cach === "ai" && SP_KQ && (SP_KQ.thieu || []).length) h += '<div class="sp-can">📝 <b>Cần anh/chị bổ sung:</b><ul>' + SP_KQ.thieu.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
    var dm = null;
    h += '<div class="ut-cuon"><table class="sp-bang"><tr>' + SP_COT.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th>Lãi gộp</th><th>Ảnh</th><th></th></tr>" + ds.map(function (x, i) {
      var tieu = x.danh_muc && x.danh_muc !== dm ? '<tr class="sp-dm"><td colspan="' + (SP_COT.length + 3) + '">' + esc(x.danh_muc) + "</td></tr>" : ""; dm = x.danh_muc;
      return tieu + "<tr>" + SP_COT.map(function (c) { var v = x[c[0]] || "", thieu = c[0] === "gia_von" && !String(v).trim();
        return '<td class="c-' + c[0] + '"><textarea rows="1" data-spk="' + i + "." + c[0] + '"' + (sua ? "" : " disabled") + (thieu ? ' class="thieu"' : "") + ' placeholder="' + esc(c[2]) + '">' + esc(v) + "</textarea></td>"; }).join("") +
        '<td class="c-lai" id="sp-lai-' + i + '">' + esc(spLai(x)) + '</td><td class="c-anh">' + veAnhO(x.anh, i, sua) + "</td><td>" + (sua ? '<button class="ai-nho tv-xoa" data-sp-xoa="' + i + '" title="Xóa">×</button>' : "") + "</td></tr>";
    }).join("") + "</table></div>" + (function () { var ids = []; ds.forEach(function (x) { (x.anh || []).forEach(function (id) { if (!SPA[id]) ids.push(id); }); }); if (ids.length) setTimeout(function () { taiAnhSp(ids); }, 0); return ""; })() + (sua ? '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn vien nho" data-sp-them="1">+ Thêm dòng trống</button><span class="goi-y" style="margin:0">Bấm vào ô bất kỳ để sửa. Thay đổi tự lưu.</span></div>' : "");
    return h;
  }
  // ---- ảnh từng sản phẩm (nhập tay): mỗi ảnh một khóa "mmimg_sp_…" riêng trên bảng đồng bộ (như ảnh Sơ đồ), hồ sơ chỉ giữ mã ảnh
  var SPA = {}, SPA_DANG = {}, SPT_ANH = [];
  function nenAnh(f, cb) {
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () { var k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", 0.82)); };
      img.onerror = function () { toast("Không mở được ảnh " + f.name + " (ảnh HEIC hãy đổi sang JPG).", true); };
      img.src = r.result;
    };
    r.readAsDataURL(f);
  }
  function anhLoc(files) { return [].slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name); }); }
  function guiAnhSp(url, tt) {
    var id = (tt || "mmimg_sp_") + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    SPA[id] = url;
    return api("put", { method: "POST", body: JSON.stringify({ items: [{ k: id, v: url, base: 0 }] }) }).then(function (j) {
      if (!j || !(j.applied || []).length) { delete SPA[id]; throw new Error((j && j.error) || "Chưa lưu được ảnh"); } return id; });
  }
  function taiAnhSp(ids) {
    var thieu = ids.filter(function (id) { return !SPA[id] && !SPA_DANG[id]; });
    for (var i = 0; i < thieu.length; i += 8) (function (lo) {
      lo.forEach(function (id) { SPA_DANG[id] = 1; });
      api("get?keys=" + lo.map(encodeURIComponent).join(",")).then(function (j) {
        (j.items || []).forEach(function (it) { if (it.v) SPA[it.k] = it.v; });
        lo.forEach(function (id) { var u = SPA[id]; document.querySelectorAll('img[data-spa="' + id + '"]').forEach(function (im) { if (u) im.src = u; else im.closest("span").classList.add("mat"); }); });
      });
    })(thieu.slice(i, i + 8));
  }
  function veAnhO(ds, i, sua) {
    ds = ds || [];
    return '<div class="spa-o">' + ds.map(function (id, j) { return '<span><img data-spa="' + esc(id) + '"' + (SPA[id] ? ' src="' + SPA[id] + '"' : "") + ' alt="">' + (sua ? '<button class="sp-x" data-spa-xoa="' + i + "." + j + '" title="Bỏ ảnh">×</button>' : "") + "</span>"; }).join("") +
      (sua && ds.length < 4 ? '<label class="spa-them" title="Thêm ảnh"><input type="file" accept="image/*" multiple hidden data-spa-them="' + i + '">＋</label>' : "") + "</div>";
  }
  function themAnhDong(i, files) {
    var con = 4 - (((X("san_pham") || [])[i] || {}).anh || []).length, ds = anhLoc(files).slice(0, Math.max(0, con));
    if (!ds.length) { toast("Mỗi sản phẩm tối đa 4 ảnh.", true); return; }
    ds.forEach(function (f) { nenAnh(f, function (url) { guiAnhSp(url).then(function (id) {
      var b = JSON.parse(JSON.stringify(X("san_pham") || [])); if (!b[i]) return; b[i].anh = (b[i].anh || []).concat([id]).slice(0, 4); datX("san_pham", b); veBai();
    }, function (e) { toast(e.message, true); }); }); });
  }
  function giuFormSp() {
    var ids = ["spt-ten", "spt-dm", "spt-dv", "spt-von", "spt-ban", "spt-cd", "spt-gc"], gt = {};
    ids.forEach(function (id) { if ($(id)) gt[id] = $(id).value; }); veBai(); ids.forEach(function (id) { if ($(id) && gt[id] != null) $(id).value = gt[id]; });
  }
  function themAnhForm(files) {
    anhLoc(files).slice(0, Math.max(0, 4 - SPT_ANH.length)).forEach(function (f) { nenAnh(f, function (url) { if (SPT_ANH.length < 4) { SPT_ANH.push(url); giuFormSp(); } }); });
  }
  function themSpTay() {
    var v = function (id) { return ($(id) || {}).value ? $(id).value.trim() : ""; }, ten = v("spt-ten");
    if (!ten) { toast("Nhập tên sản phẩm, dịch vụ trước.", true); if ($("spt-ten")) $("spt-ten").focus(); return; }
    var moi = { danh_muc: v("spt-dm"), ten: ten, cong_dung: v("spt-cd"), gia_ban: v("spt-ban"), gia_von: v("spt-von"), don_vi: v("spt-dv"), ghi_chu: v("spt-gc") }, cho = SPT_ANH.slice();
    SPT_ANH = [];
    if (cho.length) Promise.all(cho.map(guiAnhSp)).then(function (ids) {
      var b = JSON.parse(JSON.stringify(X("san_pham") || [])), k = -1; b.forEach(function (x, j) { if (x.ten === moi.ten && !(x.anh || []).length) k = j; });
      if (k >= 0) { b[k].anh = ids; datX("san_pham", b); veBai(); }
    }, function (e) { toast("Chưa lưu được ảnh: " + e.message, true); });
    var ds = (X("san_pham") || []).slice(), vt = -1;
    if (moi.danh_muc) ds.forEach(function (x, i) { if (x.danh_muc === moi.danh_muc) vt = i; });
    if (vt >= 0) ds.splice(vt + 1, 0, moi); else ds.push(moi);
    datX("san_pham", ds); var giu = moi.danh_muc, dv = moi.don_vi; veBai();
    if ($("spt-dm")) $("spt-dm").value = giu; if ($("spt-dv")) $("spt-dv").value = dv; if ($("spt-ten")) $("spt-ten").focus();
    toast("Đã thêm " + ten + ".");
  }
  function docTepSp(files) {
    var ds = [].slice.call(files || []).slice(0, Math.max(0, 10 - SP_TEP.length)), MAX = 8 * 1024 * 1024;
    if (!ds.length && (files || []).length) { toast("Đã đủ 10 tệp. Bỏ bớt tệp rồi chọn tiếp.", true); return; }
    var tong = SP_TEP.reduce(function (a, t) { return a + t.kb * 1024; }, 0);
    var lon = ds.filter(function (f) { return f.size > MAX; }); if (lon.length) toast("Tệp quá lớn (tối đa 8MB mỗi tệp): " + lon.map(function (f) { return f.name; }).join(", "), true);
    ds.filter(function (f) { if (f.size > MAX) return false; if (tong + f.size > 40 * 1024 * 1024) { toast("Tổng tệp vượt 40MB, bỏ qua " + f.name, true); return false; } tong += f.size; return true; }).forEach(function (f) {
      var r = new FileReader(); r.onload = function () { SP_TEP.push({ ten: f.name, kb: f.size / 1024, b64: String(r.result).split(",")[1] || "" }); veBai(); }; r.readAsDataURL(f);
    });
  }
  function docAnhSp(files) {
    var ds = [].slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name); });
    var con = 20 - SP_ANH.length; if (!con) { toast("Đã đủ 20 ảnh. Bỏ bớt ảnh rồi chọn tiếp.", true); return; }
    if (ds.length > con) toast("Chỉ lấy thêm " + con + " ảnh (tối đa 20).", true);
    ds.slice(0, con).forEach(function (f) {
      var r = new FileReader();
      r.onload = function () {
        var img = new Image();
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          var url = c.toDataURL("image/jpeg", 0.85);
          SP_ANH.push({ ten: f.name.replace(/\.\w+$/, "") + ".jpg", b64: url.split(",")[1], url: url }); veBai();
        };
        img.onerror = function () { toast("Không mở được ảnh " + f.name + " (ảnh HEIC hãy đổi sang JPG).", true); };
        img.src = r.result;
      };
      r.readAsDataURL(f);
    });
  }
  function docSanPham() {
    var chu = F("sp.chu").trim(), link = F("sp.link").split(/\s+/).filter(function (x) { return /^https?:\/\//i.test(x); });
    if (!chu && !SP_TEP.length && !SP_ANH.length && !link.length) { toast("Dán chữ, tải ảnh, tải tệp hoặc dán link trước.", true); return; }
    var gop = $("sp-gop") ? $("sp-gop").checked : false, cu = X("san_pham") || [];
    SP_DANG = true; veBai();
    fetch("/tisa-coach/api/san-pham/doc", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ chu: chu, link: link, tep: SP_TEP.map(function (t) { return { ten: t.ten, b64: t.b64 }; }), anh: SP_ANH.map(function (a) { return { ten: a.ten, b64: a.b64 }; }), ho_so: hoSo("san_pham"), hien_co: gop ? cu : [] }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        SP_DANG = false; SP_KQ = j;
        if (!j.ok) { toast(j.error || "AI chưa soạn được danh mục.", true); veBai(); return; }
        var moi = gop ? cu.concat(j.san_pham.filter(function (x) { return !cu.some(function (y) { return String(y.ten).toLowerCase() === String(x.ten).toLowerCase(); }); })) : j.san_pham;
        datX("san_pham", moi); SP_TEP = []; SP_ANH = []; toast("Đã soạn " + moi.length + " sản phẩm. Kiểm tra và điền phần còn thiếu."); veBai();
      }, function () { SP_DANG = false; toast("Mất kết nối hoặc tệp quá lớn.", true); veBai(); });
  }
  // ---- bảng nhân sự và lương (chặng 2, nhóm E): AI dùng để đánh giá chi phí nhân sự, vị trí nào giữ, tối ưu, giao việc cho AI
  var NS_LOAI = [["truc_tiep", "Trực tiếp làm ra sản phẩm, dịch vụ"], ["ban_hang", "Bán hàng, tư vấn, chăm khách"], ["mkt", "Marketing, nội dung, quảng cáo"],
    ["van_hanh", "Kho, giao hàng, đóng gói"], ["hanh_chinh", "Kế toán, hành chính, nhập liệu"], ["quan_ly", "Quản lý, chủ doanh nghiệp"]];
  var NS_COT = [["vi_tri", "Vị trí, công việc", "Nhân viên massage"], ["so_nguoi", "Số người", "4"], ["luong", "Lương mỗi người/tháng", "8tr"], ["viec", "Việc chính mỗi ngày", "Làm dịch vụ cho khách, dọn phòng"]];
  function nsTong(ds) {
    var nguoi = 0, quy = 0, du = true;
    ds.forEach(function (x) { var n = parseFloat(String(x.so_nguoi || "").replace(",", ".")) || 0, l = TC.docTien(x.luong || ""); nguoi += n; if (l == null) { if (n) du = false; } else quy += n * l; });
    var m = String(F("cd.b1")).match(/\d[\d.,]*\s*(tỷ|ty|tr|triệu|trieu|k|nghìn|ngàn)?/i), dt = m ? TC.docTien(m[0].replace(/triệu|trieu/i, "tr")) : null;
    return { nguoi: nguoi, quy: quy, du: du, pt: dt && quy ? Math.round(quy * 100 / dt) : null };
  }
  function veNhanSu(sua) {
    var ds = X("nhan_su") || [], h = '<div class="cau ns-trong"><label><span class="ma">👥</span><span>Bảng nhân sự và lương' + (boQuaKN({ kn: 1 }) ? ' <em class="tuy-chon kn">🌱 chưa có nhân viên thì bỏ qua</em>' : "") + "</span>" + (ds.length ? '<span class="xong">✓</span>' : "") + "</label>" +
      '<p class="goi-y" style="margin:0 0 10px">Ghi từng vị trí, kể cả chủ doanh nghiệp. Báo cáo sẽ tính quỹ lương trên doanh thu và gợi ý vị trí nào nên giữ, việc nào giao được cho AI. Vị trí trực tiếp làm ra dịch vụ (thợ, kỹ thuật viên, đầu bếp, giáo viên…) không bị đề xuất cắt.</p>';
    if (ds.length) {
      var t = nsTong(ds);
      h += '<div class="ut-cuon"><table class="sp-bang ns-bang"><tr>' + NS_COT.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th>Nhóm việc</th><th></th></tr>" + ds.map(function (x, i) {
        return "<tr>" + NS_COT.map(function (c) { return '<td class="n-' + c[0] + '"><textarea rows="1" data-ns="' + i + "." + c[0] + '"' + (sua ? "" : " disabled") + ' placeholder="' + esc(c[2]) + '">' + esc(x[c[0]] || "") + "</textarea></td>"; }).join("") +
          '<td class="n-loai"><select data-ns="' + i + '.loai"' + (sua ? "" : " disabled") + '><option value="">Chọn…</option>' + NS_LOAI.map(function (l) { return '<option value="' + l[0] + '"' + (x.loai === l[0] ? " selected" : "") + ">" + l[1] + "</option>"; }).join("") + "</select></td>" +
          "<td>" + (sua ? '<button class="ai-nho tv-xoa" data-ns-xoa="' + i + '" title="Xóa">×</button>' : "") + "</td></tr>";
      }).join("") + '<tr class="ns-tong"><td>Tổng</td><td id="ns-nguoi">' + t.nguoi + ' người</td><td id="ns-quy" colspan="4">' + (t.quy ? "Quỹ lương " + TC.hienTien(t.quy) + "/tháng" + (t.pt != null ? " · khoảng " + t.pt + "% doanh thu (theo câu B1)" : "") : "Nhập số người và lương để tự tính quỹ lương") + (t.du ? "" : " · còn dòng chưa ghi lương") + "</td></tr></table></div>";
    }
    h += '<label class="ns-ghi"><span>Ghi chú thêm về nhân sự <em class="tuy-chon">không bắt buộc</em></span><textarea rows="2" data-f="cd.e1"' + (sua ? "" : " disabled") + ' placeholder="Ví dụ: 2 bạn sale làm bán thời gian, thưởng 2% doanh số; vợ phụ đóng gói không lương; sắp tuyển 1 người quay video">' + esc(F("cd.e1")) + "</textarea></label>";
    if (sua) h += '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn vien nho" data-ns-them="1">+ Thêm vị trí</button>' + (ds.length ? "" : '<button class="ai-nho" data-ns-mot="1">Tôi làm một mình</button>') + '<span class="goi-y" style="margin:0">Lương ghi kiểu 8tr, 7.500.000 hay 7,5tr đều được.</span></div>';
    return h + "</div>";
  }
  function capNhatNsTong() { var t = nsTong(X("nhan_su") || []), a = $("ns-nguoi"), b = $("ns-quy"); if (a) a.textContent = t.nguoi + " người"; if (b) b.textContent = t.quy ? "Quỹ lương " + TC.hienTien(t.quy) + "/tháng" + (t.pt != null ? " · khoảng " + t.pt + "% doanh thu (theo câu B1)" : "") + (t.du ? "" : " · còn dòng chưa ghi lương") : "Nhập số người và lương để tự tính quỹ lương"; }
  function veNhomC2(g, sua) {
    return cauNhom(g).map(function (q) {
      if (q.id === "e1") return veNhanSu(sua);
      var v = F("cd." + q.id), o, dm = q.id === "a3" ? '<div class="cau sp-trong"><label><span class="ma">📦</span><span>Danh mục sản phẩm, dịch vụ và giá <em class="tuy-chon">nên có, càng đủ càng tốt</em></span>' + ((X("san_pham") || []).length ? '<span class="xong">✓</span>' : "") + '</label><p class="goi-y" style="margin:0 0 10px">Nhập tay từng món, hoặc để AI đọc ảnh, tệp, link rồi soạn thành bảng. Các chặng sau (phễu sản phẩm, tài chính, nội dung) đọc bảng này.</p>' + veSanPham(sua) + "</div>" : "";
      if (q.kieu === "chon") o = '<select data-f="cd.' + q.id + '"' + (sua ? "" : " disabled") + '><option value="">Chọn…</option>' + q.chon.map(function (x) { return "<option" + (x === v ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>";
      else o = '<textarea rows="2" data-f="cd.' + q.id + '" placeholder="' + (boQuaKN(q) ? "Chưa kinh doanh thì để trống, hoặc ghi con số dự kiến nếu đã tính" : "Ví dụ: " + esc(q.vi_du || "")) + '"' + (sua ? "" : " disabled") + ">" + esc(v) + "</textarea>";
      return dm + '<div class="cau"><label><span class="ma">' + q.id.toUpperCase() + "</span><span>" + esc(hoiCau(q)) + (q.tuy_chon ? ' <em class="tuy-chon">không bắt buộc</em>' : boQuaKN(q) ? ' <em class="tuy-chon kn">🌱 chưa có số liệu thì bỏ qua</em>' : "") + "</span>" + (v.trim() ? '<span class="xong">✓</span>' : "") + "</label>" + o +
        (q.goi_y ? '<div class="hang"><p class="goi-y">' + esc(q.goi_y) + "</p></div>" : "") + (q.kieu === "chon" ? "" : nutGoiY("cd." + q.id, hoiCau(q), sua)) + "</div>";
    }).join("");
  }
  function veBaoCaoC2(sua) {
    var bc = D.hs_main.bc, da = soCauDaTL();
    if (bc) return '<p class="goi-y">Lập lúc ' + esc(luc(D.hs_main.bc_luc)) + '. Sửa hoặc trả lời thêm câu hỏi xong có thể lập lại.</p><div class="hanh-dong" style="margin-bottom:12px"><a class="ca-btn chinh" href="/tisa-coach/bao-cao' + Q + '" target="_blank" rel="noopener">Mở bản đẹp, tải PDF</a>' +
      (sua ? '<button class="ca-btn vien" data-lam="bao-cao">Lập lại báo cáo</button>' : "") + '<span id="bc-cho"></span></div><div class="bc-khung">' + BCV.ve(bc, ngCanh()) + "</div>" + veTraoDoiBC(sua);
    return '<p class="goi-y">Đã trả lời <b>' + da + "</b> câu. Trả lời xong (ít nhất 15 câu), bấm nút dưới: AI chấm 8 mảng, ước tính tiền đang mất, chỉ ra 3 việc làm ngay và các hệ thống cần làm theo từng chặng. Mất khoảng 1 đến 2 phút.</p>" +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-lam="bao-cao"' + (sua ? "" : " disabled") + '>📊 Phân tích và lập báo cáo</button><span id="bc-cho"></span></div>';
  }
  function veC2() {
    var sua = suaDuoc(2), da = soCauDaTL(), tong = DL.CAU_HOI.length;
    var h = '<div class="the"><h3>Bộ câu hỏi chẩn đoán<span class="dem">' + da + "/" + tong + ' câu</span></h3><div class="tien"><i style="width:' + Math.round(da * 100 / tong) + '%"></i></div>' +
      '<p class="goi-y">Trả lời càng cụ thể (có số) thì báo cáo càng đúng. Ngại gõ thì bấm Phỏng vấn: trợ lý hỏi từng câu, anh/chị trả lời tự nhiên, trợ lý tự điền vào đây.</p>' +
      (sua && !ADMIN ? '<div class="hanh-dong"><button class="ca-btn chinh" data-lam="phong-van">🎙 Phỏng vấn cùng trợ lý</button></div>' : "") + "</div>";
    if (sua && !ADMIN) h += veBoNaoC2();
    DL.NHOM.forEach(function (g) {
      var qs = DL.CAU_HOI.filter(function (q) { return q.nhom === g.id; });
      var xong = qs.filter(function (q) { return F("cd." + q.id).trim(); }).length;
      h += '<div class="the"><h3>' + g.id + ". " + esc(g.ten) + '<span class="dem">' + xong + "/" + qs.length + "</span></h3>" + qs.map(function (q) {
        var v = F("cd." + q.id), o;
        if (q.kieu === "chon") o = '<select data-f="cd.' + q.id + '"' + (sua ? "" : " disabled") + '><option value="">Chọn…</option>' + q.chon.map(function (x) { return "<option" + (x === v ? " selected" : "") + ">" + esc(x) + "</option>"; }).join("") + "</select>";
        else o = '<textarea rows="2" data-f="cd.' + q.id + '" placeholder="' + (boQuaKN(q) ? "Chưa kinh doanh thì để trống, hoặc ghi con số dự kiến nếu đã tính" : "Ví dụ: " + esc(q.vi_du || "")) + '"' + (sua ? "" : " disabled") + ">" + esc(v) + "</textarea>";
        return '<div class="cau"><label><span class="ma">' + q.id.toUpperCase() + "</span><span>" + esc(hoiCau(q)) + "</span>" + (v.trim() ? '<span class="xong">✓</span>' : "") + "</label>" + o +
          '<div class="hang"><p class="goi-y">' + esc(q.goi_y || "") + "</p></div>" + (q.kieu === "chon" ? "" : nutGoiY("cd." + q.id, hoiCau(q), sua)) + "</div>";
      }).join("") + "</div>";
    });
    var bc = D.hs_main.bc;
    h += '<div class="the"><h3>📊 Báo cáo chẩn đoán</h3>';
    if (bc) {
      h += '<p class="goi-y">Lập lúc ' + esc(luc(D.hs_main.bc_luc)) + '. Sửa câu trả lời xong có thể lập lại.</p><div class="hanh-dong" style="margin-bottom:12px"><a class="ca-btn chinh" href="/tisa-coach/bao-cao' + Q + '" target="_blank" rel="noopener">Mở bản đẹp, tải PDF</a>' +
        (sua ? '<button class="ca-btn vien" data-lam="bao-cao">Lập lại báo cáo</button>' : "") + '<span id="bc-cho"></span></div><div class="bc-khung">' + BCV.ve(bc, ngCanh()) + "</div>" + veTraoDoiBC(sua);
    } else {
      h += '<p class="goi-y">Trả lời xong (ít nhất 15 câu), bấm nút dưới: AI phân tích chuyên sâu, chấm điểm 8 mảng, chỉ ra thiếu sót, cách tăng doanh thu, giảm chi phí và các hệ thống cần áp dụng. Mất khoảng 1 đến 2 phút.</p>' +
        '<div class="hanh-dong"><button class="ca-btn chinh" data-lam="bao-cao"' + (sua ? "" : " disabled") + '>📊 Phân tích và lập báo cáo</button><span id="bc-cho"></span></div>';
    }
    return h + "</div>";
  }
  function ngCanh() { var o = TC.tinh(vaoTC()); return { ten: CFG.ten, dn: F("cd.a1"), nganh: F("cd.a2"), luc: D.hs_main.bc_luc, tc: o.sp_can ? o : null, TC: TC, thay: ADMIN }; }

  var CT_MO = false;
  function veC3() { // V4.06: chặng Mục tiêu tài chính chia 5 bước, có sơ đồ công thức sống và câu kết quả dễ hiểu
    var sua = suaDuoc(3), v = vaoTC(), dis = sua ? "" : " disabled";
    var nhieu = v.che_do === "nhieu", dv = esc(v.don_vi), b1 = F("cd.b1");
    function o(ma, nhan, goi, md, lon) {
      return '<div class="tc-o' + (lon ? " lon" : "") + '"><label>' + nhan + '</label><input data-tc="' + ma + '" value="' + esc(F("tc." + ma)) + '" placeholder="' + esc(md || "") + '"' + dis + ' inputmode="decimal"><div class="doc" data-doc="' + ma + '"></div>' + (goi ? '<p class="goi-y">' + goi + "</p>" : "") + "</div>";
    }
    function nhanh(ma, ds) { return sua ? '<div class="tc-nhanh">' + ds.map(function (x) { return '<button data-nhanh="' + ma + "|" + esc(x) + '"' + (F("tc." + ma) === x ? ' aria-pressed="true"' : "") + ">" + esc(x) + "</button>"; }).join("") + "</div>" : ""; }
    function buoc(n, tieu, phu) { return '<div class="tc-dau"><span class="tc-so" data-buoc="' + n + '">' + n + '</span><div><h3>' + tieu + "</h3>" + (phu ? '<p class="goi-y">' + phu + "</p>" : "") + "</div></div>"; }
    // Sơ đồ công thức: luôn ở đầu, số tự điền dần khi học viên nhập
    var h = '<div class="the tc-cach"><h3>🧮 Máy tính giúp anh/chị thế nào?</h3><p class="goi-y">Điền 4 bước bên dưới từ trên xuống. Máy tự ra con số phải bán mỗi ngày. Gõ số kiểu nào cũng được: 50tr, 350k, 1,2 tỷ.</p>' +
      '<div class="tc-luong" id="tc-luong"></div></div>';
    // Bước 1
    h += '<div class="the tc-b">' + buoc(1, "Mỗi tháng anh/chị muốn LỜI bao nhiêu?", "Là tiền bỏ túi sau khi đã trừ hết mọi chi phí, kể cả lương của mình.") +
      '<div class="tc-hang">' + o("ln", "Lợi nhuận mong muốn mỗi tháng", "", "Ví dụ 50tr", 1) +
      o("dt_ht", "Hiện tại mỗi tháng bán được bao nhiêu tiền? <small>(không bắt buộc)</small>", b1 ? "Ở chặng chẩn đoán anh/chị ghi: " + esc(b1) : "Để biết mục tiêu gấp mấy lần hiện tại.", "Ví dụ 180tr") + "</div>" +
      nhanh("ln", ["20tr", "30tr", "50tr", "100tr", "200tr"]) + "</div>";
    // Bước 2
    h += '<div class="the tc-b">' + buoc(2, "Anh/chị bán gì, giá bao nhiêu?", "Giá vốn là tiền anh/chị bỏ ra để có 1 sản phẩm: tiền nhập hàng, nguyên liệu. Dịch vụ thì tính vật tư và tiền công kỹ thuật viên.") +
      '<div class="che-do"><button data-chedo="mot" aria-pressed="' + !nhieu + '"' + dis + '><b>🎯 Bán 1 sản phẩm chính</b><small>Hoặc vài món giá gần nhau: điền 1 giá bán, 1 giá vốn trung bình</small></button>' +
      '<button data-chedo="nhieu" aria-pressed="' + nhieu + '"' + dis + '><b>📦 Bán nhiều sản phẩm, dịch vụ</b><small>Giá khác nhau nhiều: điền bảng, máy tự tính trung bình</small></button></div>' +
      (sua && (X("san_pham") || []).length ? '<div class="cb tk-dm">📦 Đã có <b>' + X("san_pham").length + ' sản phẩm, dịch vụ</b> ở Danh mục. <button class="ca-btn chinh nho" data-lam="lay-dm">Lấy từ Danh mục sản phẩm</button></div>' : "") +
      '<div class="tc-dv"><label>Anh/chị tính theo đơn vị nào?</label><div class="tc-dv-h"><input data-tc="don_vi" list="ds-dv" value="' + dv + '"' + dis + '><datalist id="ds-dv"><option>sản phẩm</option><option>đơn hàng</option><option>lượt khách</option><option>liệu trình</option><option>suất ăn</option><option>khóa học</option><option>hợp đồng</option></datalist>' +
      nhanh("don_vi", ["sản phẩm", "đơn hàng", "lượt khách", "liệu trình", "khóa học"]) + "</div></div>";
    if (!nhieu) h += '<div class="tc-hang">' + o("gia", "Giá bán 1 " + dv, "Giá khách trả.", "Ví dụ 350k", 1) + o("von", "Giá vốn 1 " + dv, "Tiền bỏ ra để có 1 " + dv + ".", "Ví dụ 120k", 1) + "</div>" +
      '<div class="tc-lai" id="tc-lai"></div>';
    else h += '<p class="goi-y" style="margin:4px 0 8px">Nhiều mã hàng thì gom 3 đến 7 nhóm giá gần nhau (ví dụ: Áo, Quần, Phụ kiện). Cột <b>Bán / tháng</b>: số bán hiện tại hoặc tỷ lệ % ước lượng, chưa biết thì để trống (máy chia đều).</p>' +
      '<div class="tb-cuon"><table class="tb" id="tb-sp"><thead><tr><td>Tên sản phẩm hoặc nhóm</td><td class="gt">Giá bán</td><td class="gt">Giá vốn</td><td class="gt">Bán / tháng</td><td class="gt">Chiếm · lãi 1 cái</td><td></td></tr></thead><tbody>' + v.sp.map(function (r, i) {
        return '<tr data-i="' + i + '"><td><input data-sp="ten" value="' + esc(r.ten) + '"' + dis + ' placeholder="Ví dụ: Áo linen"></td><td class="gt"><input data-sp="gia" value="' + esc(r.gia) + '"' + dis + ' placeholder="480k" inputmode="decimal"></td>' +
          '<td class="gt"><input data-sp="von" value="' + esc(r.von) + '"' + dis + ' placeholder="280k" inputmode="decimal"></td><td class="gt"><input data-sp="ty" value="' + esc(r.ty) + '"' + dis + ' placeholder="200 hoặc 50%" inputmode="decimal"></td>' +
          '<td class="gt sp-lg" data-sp-lg="' + i + '"></td><td class="x">' + (sua ? '<button class="xoa" data-xoa="sp" title="Xóa dòng">×</button>' : "") + "</td></tr>";
      }).join("") + '</tbody><tfoot><tr><td colspan="6" id="sp-tb"></td></tr></tfoot></table></div>' + (sua ? '<button class="ca-btn nho vien" data-them="sp" style="margin-top:6px">+ Thêm sản phẩm, nhóm</button>' : "");
    h += "</div>";
    // Bước 3
    h += '<div class="the tc-b">' + buoc(3, "Anh/chị tốn những chi phí gì?", "Chia 2 loại. Khoản nào không có thì để trống, không cần xóa.") +
      '<div class="tc-cp"><div class="tc-cp-o"><h4>🛵 Tốn thêm mỗi lần bán</h4><p class="goi-y">Bán càng nhiều càng tốn: giao hàng, đóng gói, phí sàn, hoa hồng. Khoản tính theo phần trăm thì chọn "% giá bán".</p>' +
      '<table class="tb" id="tb-bd"><tbody>' + v.bd.map(function (r, i) {
        return '<tr data-i="' + i + '"><td><input data-bd="ten" value="' + esc(r.ten) + '"' + dis + '></td><td class="kieu"><select data-bd="kieu"' + dis + '><option value="tien"' + (r.kieu !== "pt" ? " selected" : "") + '>đồng / lần bán</option><option value="pt"' + (r.kieu === "pt" ? " selected" : "") + '>% giá bán</option></select></td>' +
          '<td class="gt"><input data-bd="gt" value="' + esc(r.gt) + '" placeholder="' + (r.kieu === "pt" ? "Ví dụ 5" : "Ví dụ 20k") + '"' + dis + ' inputmode="decimal"></td><td class="x">' + (sua ? '<button class="xoa" data-xoa="bd" title="Xóa dòng">×</button>' : "") + "</td></tr>";
      }).join("") + '</tbody><tfoot><tr><td colspan="4" id="bd-tong"></td></tr></tfoot></table>' + (sua ? '<button class="ca-btn nho vien" data-them="bd" style="margin-top:6px">+ Thêm khoản</button>' : "") + "</div>" +
      '<div class="tc-cp-o"><h4>🏠 Phải trả mỗi tháng</h4><p class="goi-y">Không bán được vẫn phải trả: mặt bằng, lương, phần mềm. Nhớ ghi <b>lương của chính mình</b>.</p>' +
      '<table class="tb" id="tb-cd"><tbody>' + v.cd.map(function (r, i) {
        return '<tr data-i="' + i + '"><td><input data-cd="ten" value="' + esc(r.ten) + '"' + dis + '></td><td class="gt"><input data-cd="gt" value="' + esc(r.gt) + '" placeholder="Ví dụ 15tr"' + dis + ' inputmode="decimal"></td><td class="x">' + (sua ? '<button class="xoa" data-xoa="cd" title="Xóa dòng">×</button>' : "") + "</td></tr>";
      }).join("") + '</tbody><tfoot><tr><td>Cộng mỗi tháng</td><td class="gt" id="cd-tong"></td><td></td></tr></tfoot></table>' + (sua ? '<button class="ca-btn nho vien" data-them="cd" style="margin-top:6px">+ Thêm khoản</button>' : "") + "</div></div></div>";
    // Bước 4
    h += '<div class="the tc-b">' + buoc(4, "Anh/chị bán hàng thế nào?", "Chưa biết thì cứ để số có sẵn, sau này có số thật thì sửa lại.") +
      '<div class="tc-hang ba">' + o("chot", "Cứ 100 người hỏi, bao nhiêu người mua?", "Đây là tỷ lệ chốt (%). Chưa biết thì để 20.", "20") +
      o("sp_don", "Mỗi khách mua mấy " + dv + "?", "Thường mua 1 thì để 1.", "1") +
      o("ngay", "Mỗi tháng bán mấy ngày?", "Nghỉ chủ nhật thì ghi 26.", "30") + "</div></div>";
    // Bước 5: kết quả
    h += '<div class="the tc-b tc-kq-the">' + buoc(5, "Kết quả: mỗi ngày anh/chị cần làm gì?") +
      '<div id="tc-kq"></div>' +
      '<details class="tc-ct" id="tc-ct-mo"' + (CT_MO ? " open" : "") + '><summary>📐 Xem cách tính chi tiết, từng sản phẩm và 3 kịch bản</summary><div id="tc-ct"></div></details>' +
      '<div class="hanh-dong" style="margin-top:12px"><button class="ca-btn vien nho" data-lam="tk-bat">📊 ' + (F("tc.tk") === "1" ? "Ẩn bảng thống kê" : "Bảng thống kê theo ngày, tuần, tháng, năm") + '</button><button class="ca-btn vien nho" data-lam="soat-tc">✨ Nhờ AI soát lại số</button></div></div>' +
      '<div class="the tk-the" id="tc-tk" hidden><h3>📊 Bảng thống kê mục tiêu</h3><p class="goi-y">Tự tính lại mỗi khi anh/chị sửa số ở trên. Chép dán vào Google Sheets, Excel, Zalo hoặc tải về.</p><div id="tc-tk-noi"></div></div>';
    // Cam kết
    h += '<div class="the tc-b">' + buoc(6, "Cam kết mỗi ngày", "Ghi con số anh/chị cam kết làm mỗi ngày. Thầy và trợ lý sẽ bám theo con số này ở các chặng sau.") +
      '<textarea rows="3" data-f="tc.cam_ket" style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:9px 11px"' + dis + ' placeholder="Ví dụ: Mỗi ngày bán 23 sản phẩm, có 115 người hỏi, đăng 3 video">' + esc(F("tc.cam_ket")) + "</textarea>" +
      (sua ? '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn nho chinh" data-lam="dien-cam-ket">✍️ Điền sẵn theo kết quả</button></div>' : "") + "</div>";
    return h;
  }
  // ---- V4.03: bảng thống kê mục tiêu tài chính (theo kỳ, theo sản phẩm, chỉ số chính), chép hoặc tải CSV
  var TK_BANG = [];   // các bảng đang hiện, dạng [[tiêu đề], [hàng...]] để chép/tải
  function bangThongKe(o) {
    var H = TC.hienTien, S = TC.hienSo, P = TC.hienPt, dv = o.dv || "sản phẩm", ngay = o.ngay || 30;
    var ky = [["Ngày", 1 / ngay], ["Tuần", 7 / ngay], ["Tháng", 1], ["Quý", 3], ["Năm", 12]];
    var dongKy = [["Doanh thu", function (k) { return H(o.dt_can * k); }], ["Số đơn", function (k) { return S(Math.ceil(o.don_can * k)); }],
      ["Số " + dv, function (k) { return S(Math.ceil(o.sp_can * k)); }]];
    if (o.khach_can != null) dongKy.push(["Khách hỏi cần (chốt " + o.chot + "%)", function (k) { return S(Math.ceil(o.khach_can * k)); }]);
    dongKy.push(["Lợi nhuận", function (k) { return H(o.ln * k); }]);
    var b1 = [["Chỉ tiêu"].concat(ky.map(function (x) { return x[0]; }))].concat(dongKy.map(function (d) { return [d[0]].concat(ky.map(function (x) { return d[1](x[1]); })); }));
    var b2 = o.theo_sp ? [["Sản phẩm, nhóm", "Giá bán", "Giá vốn", "Lãi gộp / " + dv, "% lãi gộp", "Tỷ trọng", "Cần bán / tháng", "Cần bán / ngày", "Doanh thu / tháng"]].concat(o.theo_sp.map(function (d) {
      var lg = d.gia - d.von, chua = !d.von; return [d.ten || "(chưa đặt tên)", H(d.gia), chua ? "chưa nhập" : H(d.von), chua ? "" : H(lg), chua || !d.gia ? "" : P(lg / d.gia), P(d.ty_le), S(d.sl), S(Math.ceil(d.sl / ngay)), H(d.dt)]; })) : null;
    var b3 = [["Chỉ số", "Giá trị"], ["Giá bán trung bình", H(o.gia)], ["Giá vốn trung bình", H(o.von)], ["Lãi gộp mỗi " + dv, H(o.lai_gop)], ["Tỷ lệ lãi gộp", P(o.ty_le_lai_gop)],
      ["Giá thành đầy đủ mỗi " + dv, H(o.gia_thanh)], ["Tổng chi phí cố định / tháng", H(o.cd)], ["Hòa vốn", S(o.hoa_von_sp) + " " + dv + " · " + H(o.hoa_von_dt)],
      ["Biên an toàn", P(o.an_toan)], ["Tỷ suất lợi nhuận", P(o.ty_suat_ln)], ["Quảng cáo tối đa mỗi đơn", H(o.cpa_hoa_von)], ["ROAS hòa vốn", o.roas_hoa_von ? (Math.round(o.roas_hoa_von * 10) / 10) + "" : ""]];
    if (o.gap_hien_tai) b3.push(["Mục tiêu so với doanh thu hiện tại", "gấp " + (Math.round(o.gap_hien_tai * 10) / 10) + " lần"]);
    TK_BANG = [["Mục tiêu theo kỳ", b1]].concat(b2 ? [["Từng sản phẩm, nhóm", b2]] : []).concat([["Chỉ số chính", b3]]);
    var ve = function (b) { return '<div class="ut-cuon"><table class="tk-bang"><tr>' + b[0].map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>" +
      b.slice(1).map(function (r) { return "<tr>" + r.map(function (c, i) { return (i ? "<td>" : "<td><b>") + esc(c) + (i ? "</td>" : "</b></td>"); }).join("") + "</tr>"; }).join("") + "</table></div>"; };
    return TK_BANG.map(function (x) { return "<h4>" + esc(x[0]) + "</h4>" + ve(x[1]); }).join("") +
      '<div class="hanh-dong" style="margin-top:10px"><button class="ca-btn vien nho" data-lam="tk-chep">📋 Chép bảng</button><button class="ca-btn vien nho" data-lam="tk-csv">⬇️ Tải về Excel (CSV)</button></div>';
  }
  function tkChu(sep) { return TK_BANG.map(function (x) { return x[0] + "\n" + x[1].map(function (r) { return r.map(function (c) { c = String(c == null ? "" : c); return sep === "," && /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(sep); }).join("\n"); }).join("\n\n"); }
  function layTuDanhMuc() {
    var dm = (X("san_pham") || []).filter(function (x) { return String(x.ten || "").trim() && String(x.gia_ban || "").trim(); });
    if (!dm.length) { toast("Danh mục sản phẩm ở chặng 2 chưa có món nào có giá bán.", true); return; }
    var cu = [], v = vaoTC(); if (v.che_do === "nhieu") cu = (v.sp || []).filter(function (r) { return String(r.ten || r.gia || "").trim(); });
    var ten = cu.map(function (r) { return String(r.ten).toLowerCase().trim(); });
    var moi = cu.concat(dm.filter(function (x) { var t = String(x.ten).toLowerCase().trim(); if (ten.indexOf(t) >= 0) return false; ten.push(t); return true; }).map(function (x) { return { ten: x.ten, gia: x.gia_ban, von: x.gia_von || "", ty: "" }; }));
    datF("tc.che_do", "nhieu"); datF("tc.sp", JSON.stringify(moi)); veBai();
    toast("Đã lấy " + (moi.length - cu.length) + " sản phẩm từ danh mục. Điền cột Số bán / tháng để máy chia tỷ trọng.");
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
    veLuongTC(o);
    var xong = { 1: o.ln != null, 2: o.gia != null && o.von != null, 3: o.cd > 0, 4: true, 5: !!o.sp_can, 6: !!F("tc.cam_ket").trim() };
    document.querySelectorAll("[data-buoc]").forEach(function (s) { var n = +s.dataset.buoc; s.classList.toggle("xong", !!xong[n]); s.textContent = xong[n] ? "✓" : n; });
    if ($("bd-tong")) $("bd-tong").textContent = o.gia != null ? "Mỗi lần bán tốn thêm " + H(o.bd_sp) : "";
    if ($("tc-lai")) $("tc-lai").innerHTML = o.gia != null && o.von != null ? (o.gia - o.von - o.bd_sp > 0 ? "💰 Mỗi " + esc(o.dv) + " bán ra, anh/chị lãi <b>" + H(o.gia - o.von - o.bd_sp) + "</b> (giá bán − giá vốn − chi phí mỗi lần bán ở bước 3)." :
      '<span style="color:var(--do)">⚠️ Giá bán đang thấp hơn giá vốn cộng chi phí mỗi lần bán: bán càng nhiều càng lỗ.</span>') : "";
    var ctEl = $("tc-ct");
    if (!el) return;
    if (o.thieu.length) { el.innerHTML = '<div class="tc-cho">✏️ Còn thiếu: <b>' + o.thieu.join(", ") + "</b>. Điền xong, kết quả hiện ngay ở đây.</div>"; if (ctEl) ctEl.innerHTML = ""; veThanhSo(); return; }
    var cb = o.canh_bao.map(function (c) { return '<div class="cb ' + c.muc + '">' + esc(c.t) + "</div>"; }).join("");
    if (!o.sp_can) { el.innerHTML = cb; if (ctEl) ctEl.innerHTML = ""; veThanhSo(); return; }
    var dvx = esc(o.dv), spN = Math.ceil(o.sp_ngay), khN = o.khach_ngay != null ? Math.ceil(o.khach_ngay) : null;
    el.innerHTML = '<div class="tc-cau">Để bỏ túi <b>' + H(o.ln) + "</b> mỗi tháng, mỗi ngày anh/chị cần bán khoảng <b>" + S(spN) + " " + dvx + "</b>, tức khoảng <b>" + H(o.dt_ngay) + "</b> doanh thu mỗi ngày" +
      (khN != null ? ". Muốn vậy mỗi ngày cần khoảng <b>" + S(khN) + " người hỏi</b> (cứ 100 người hỏi có " + TC.chu1(o.chot) + " người mua)" : "") + ".</div>" +
      '<div class="kq-luoi tc-4">' + [["Mỗi ngày bán", S(spN) + " " + dvx, S(o.sp_can) + " " + dvx + " mỗi tháng", 1], ["Doanh thu cần mỗi tháng", H(o.dt_can), "gồm cả tiền vốn và chi phí"],
        ["Người hỏi cần mỗi ngày", khN != null ? S(khN) : "–", "từ quảng cáo, bài đăng, giới thiệu"], ["Hòa vốn", S(o.hoa_von_sp) + " " + dvx, "bán đủ số này mỗi tháng là hết lỗ"]].map(function (x) {
        return '<div class="kq' + (x[3] ? " noi" : "") + '"><small>' + x[0] + "</small><b>" + x[1] + "</b><em>" + x[2] + "</em></div>"; }).join("") + "</div>" + cb;
    var ct = [["Lãi mỗi " + o.dv, H(o.lai_gop), "Giá bán − giá vốn − chi phí mỗi lần bán (" + P(o.ty_le_lai_gop) + " giá bán)"],
      ["Chi phí mỗi " + o.dv, H(o.von + o.bd_sp), "Giá vốn " + H(o.von) + " + tốn thêm mỗi lần bán " + H(o.bd_sp)],
      ["Chi phí phải trả mỗi tháng", H(o.cd), "Mặt bằng, lương, phần mềm…"],
      ["Số " + o.dv + " cần bán mỗi tháng", S(o.sp_can), "(Lời muốn có " + H(o.ln) + " + chi phí tháng " + H(o.cd) + ") ÷ lãi mỗi " + o.dv + " " + H(o.lai_gop)],
      ["Giá thành đầy đủ mỗi " + o.dv, H(o.gia_thanh), "Chi phí mỗi " + o.dv + " + phần chi phí tháng chia đều"],
      ["Tỷ suất lợi nhuận", P(o.ty_suat_ln), "Cứ 100 đồng doanh thu thì giữ lại được bao nhiêu"],
      ["Biên an toàn", P(o.an_toan), "Bán hụt bao nhiêu % so với mục tiêu thì về hòa vốn"],
      ["Quảng cáo tối đa mỗi đơn", H(o.cpa_hoa_von), "Chi quá mức này cho 1 đơn là lỗ đơn đó (ROAS hòa vốn " + (o.roas_hoa_von ? TC.chu1(o.roas_hoa_von) : "–") + ")"],
      ["Người hỏi cần mỗi tháng", S(o.khach_can), S(o.don_can) + " đơn ÷ tỷ lệ chốt " + TC.chu1(o.chot) + "%"]];
    if (o.gap_hien_tai) ct.push(["So với hiện tại", "gấp " + TC.chu1(o.gap_hien_tai) + " lần", "Doanh thu cần ÷ doanh thu hiện tại"]);
    if (ctEl) ctEl.innerHTML = '<table class="ct so">' + ct.map(function (x) { return "<tr><td>" + x[0] + "</td><td>" + x[1] + "</td><td>" + esc(x[2]) + "</td></tr>"; }).join("") + "</table>" +
      (o.theo_sp ? '<h4 class="tc-h4">Mỗi tháng cần bán theo từng sản phẩm, nhóm</h4><table class="ct">' + o.theo_sp.map(function (d) {
        return "<tr><td>" + esc(d.ten || "(chưa đặt tên)") + "</td><td>" + S(d.sl) + " " + dvx + "</td><td>" + P(d.ty_le) + " · doanh thu " + H(d.dt) + " · lãi " + H(d.lai_gop) + "/" + dvx + "</td></tr>";
      }).join("") + "</table>" : "") +
      '<h4 class="tc-h4">3 kịch bản</h4><div class="kb">' + o.kich_ban.map(function (k) {
        return '<div class="' + (k.he_so === 1 ? "giua" : "") + '"><small>' + k.ten + " (bán được " + Math.round(k.he_so * 100) + "% mục tiêu)</small><b>" + H(k.ln) + "</b><small>lợi nhuận · " + S(k.sp) + " " + dvx + " · " + H(k.dt) + " doanh thu</small></div>";
      }).join("") + "</div>";
    var tk = $("tc-tk"); if (tk) { tk.hidden = F("tc.tk") !== "1"; if (!tk.hidden) $("tc-tk-noi").innerHTML = bangThongKe(o); }
    veThanhSo();
  }
  function veLuongTC(o) { // 3 dòng phép tính ở đầu chặng, ô nào chưa có số thì hiện dấu ?
    var el = $("tc-luong"); if (!el) return;
    var H = TC.hienTien, S = TC.hienSo, dv = esc(o.dv || "sản phẩm");
    function c(nh, gt, cls) { return '<div class="tc-l-o' + (cls ? " " + cls : "") + (gt == null ? " trong" : "") + '"><small>' + nh + "</small><b>" + (gt == null ? "?" : gt) + "</b></div>"; }
    function d(t) { return '<span class="tc-l-dau">' + t + "</span>"; }
    var lg = o.gia != null && o.von != null ? o.gia - o.von - (o.bd_sp || 0) : null, can = o.ln != null ? o.ln + (o.cd || 0) : null;
    el.innerHTML = '<div class="tc-l-dong">' + c("Lời muốn có (bước 1)", o.ln != null ? H(o.ln) : null) + d("+") + c("Chi phí mỗi tháng (bước 3)", o.cd ? H(o.cd) : null) + d("=") + c("Tiền lãi cần kiếm", can != null ? H(can) : null, "kq") + "</div>" +
      '<div class="tc-l-dong">' + c("Tiền lãi cần kiếm", can != null ? H(can) : null, "kq") + d("÷") + c("Lãi mỗi " + dv + " (bước 2, 3)", lg != null ? H(lg) : null) + d("=") + c("Cần bán mỗi tháng", o.sp_can ? S(o.sp_can) + " " + dv : null, "kq") + "</div>" +
      '<div class="tc-l-dong">' + c("Cần bán mỗi tháng", o.sp_can ? S(o.sp_can) + " " + dv : null, "kq") + d("÷") + c("Số ngày bán (bước 4)", S(o.ngay) + " ngày") + d("=") + c("👉 Mỗi ngày cần bán", o.sp_can ? S(Math.ceil(o.sp_ngay)) + " " + dv : null, "noi") + "</div>";
  }

  // ------------------------------------------------------------------ chặng 4, 5 (đợt 2)
  var AP = { co: false, dang: "" };   // AP.co: máy đã gắn token Apify; AP.dang: việc đang chạy
  function X(k) { return (D.hs_main.x || {})[k]; }
  function datX(k, v) { dat("hs_main", "x|" + k, v); }
  function dong(t) { return String(t || "").split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function oApify() { // token Apify lấy từ phần Kết nối của TISA BOT, trang không hỏi token
    if (AP.co) return '<p class="goi-y" style="margin:0 0 8px">✓ TISA BOT đã kết nối Apify' + (AP.mcp ? " (qua Apify MCP ở phần Kết nối)" : "") + ', quét được ngay.</p>';
    if (!suaDuoc(CHON)) return '<p class="goi-y" style="margin:0 0 8px">Chặng này dùng kết nối Apify ở phần Kết nối của TISA BOT.</p>';
    return '<div class="cb vang" style="margin-bottom:10px"><b>TISA BOT chưa có token Apify.</b> Vào phần <b>Kết nối</b> của TISA BOT, kết nối Apify (thẻ Apify hoặc Apify MCP) (thẻ Apify bằng <b>API token</b> lấy ở console.apify.com, mục Settings, Integrations, hoặc thêm <b>Apify MCP</b> kiểu đăng nhập tài khoản). Coach tự dùng kết nối đó. Xong bấm <button class="ai-nho" data-c45="kiem-apify">Kiểm tra lại</button>. Chưa có Apify vẫn làm được: AI vẽ chân dung dạng giả định.</div>';
  }
  function trangQuet(tho) {
    if (!tho) return "";
    var ds = (tho.nguon || []).map(function (x) { return "<li>" + esc(x.nguon.slice(0, 80)) + ": " + (x.so_bai ? x.so_bai + " bài, video · " : "") + (x.loi && !x.so ? '<span style="color:#b42323">' + esc(x.loi) + "</span>" : "<b>" + x.so + "</b> bình luận" + (x.loi ? ' <span style="color:#b42323">(' + esc(x.loi) + ")</span>" : "")) + "</li>"; }).join("");
    return '<p class="goi-y" style="margin:8px 0 4px">Lần nghiên cứu ' + esc(luc(tho.luc)) + ": <b>" + (tho.muc || []).length + "</b> bình luận, đánh giá.</p><ul class=\"goi-y\" style=\"margin:0 0 6px;padding-left:18px\">" + ds + "</ul>";
  }
  function veC4() {
    var sua = suaDuoc(4), dis = sua ? "" : " disabled", tho = X("c4_tho"), kq = X("c4");
    var h = '<div class="the"><h3>1. Nguồn dữ liệu thật (Apify)</h3>' + oApify() +
      '<p class="goi-y">Mỗi dòng một link: bài viết hoặc video có nhiều bình luận (của mình hay của đối thủ), link Google Maps của cửa hàng đối thủ, video YouTube review. Không có link thì gõ từ khóa (ví dụ: serum rau má), máy tìm video TikTok liên quan. Tối đa 6 dòng.</p>' +
      '<textarea rows="4" data-f="c4.nguon"' + dis + ' style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:9px 11px" placeholder="https://www.facebook.com/…/posts/…\nhttps://www.tiktok.com/@…/video/…\nhttps://maps.app.goo.gl/…">' + esc(F("c4.nguon")) + "</textarea>" +
      '<div class="hanh-dong" style="margin-top:8px"><label class="goi-y" style="margin:0">Mỗi link lấy <select data-f="c4.so"' + dis + ">" + ["50", "100", "150"].map(function (x) { return "<option" + ((F("c4.so") || "100") === x ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select> bình luận</label>" +
      '<button class="ca-btn chinh" data-c45="quet-4"' + (sua && AP.co ? "" : " disabled") + ">🔎 Quét bằng Apify</button>" + (AP.dang === "quet-4" ? '<span class="dang-cho">Apify đang quét, khoảng 1 đến 3 phút…</span>' : "") + "</div>" +
      trangQuet(tho) + (tho && (tho.muc || []).length ? '<details><summary class="goi-y" style="cursor:pointer">Xem 15 bình luận nhiều like nhất</summary><ul class="goi-y">' + tho.muc.slice(0, 15).map(function (m) { return "<li>" + esc(m.x) + (m.like ? " (" + m.like + " like)" : "") + "</li>"; }).join("") + "</ul></details>" : "") + "</div>";
    h += '<div class="the"><h3>2. AI vẽ chân dung khách hàng</h3><p class="goi-y">AI đọc ' + (tho && (tho.muc || []).length ? "<b>" + tho.muc.length + " ý kiến thật</b> vừa quét" : "hồ sơ của anh/chị (chưa có dữ liệu quét nên kết quả là <b>giả định</b>)") + ", gom thành nỗi đau, khao khát, lý do mua kèm câu nói thật của khách.</p>" +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="chan-dung"' + (sua ? "" : " disabled") + ">✨ " + (kq ? "Vẽ lại chân dung" : "AI vẽ chân dung") + "</button>" + (AP.dang === "chan-dung" ? '<span class="dang-cho">AI đang phân tích, khoảng 1 phút…</span>' : "") + "</div>" + (kq ? veChanDung(kq) : "") + "</div>";
    return h + baiLam(4, sua);
  }
  function chip(t, cls) { return '<span class="ch-chip' + (cls ? " " + cls : "") + '">' + esc(t) + "</span>"; }
  function dsTrich(a) { return (a || []).filter(Boolean).map(function (q) { return '<div class="cd-trich">“' + esc(q) + '”</div>'; }).join(""); }
  function veChanDung(k) {
    var nv = k.nhan_vat || {}, tn = k.tiem_nang || {};
    var h = '<div class="cd">' + (k.nguon === "that" ? chip("Từ dữ liệu thật", "xanh") : chip("Giả định, cần kiểm chứng", "vang")) + (X("c4_luc") ? '<span class="goi-y"> · ' + esc(luc(X("c4_luc"))) + "</span>" : "") +
      '<div class="cd-nv"><div class="cd-av">' + esc((nv.ten || "K").trim().charAt(0).toUpperCase()) + "</div><div><b>" + esc(nv.ten || "Khách hàng mục tiêu") + "</b><small>" + esc([nv.tuoi, nv.nghe, nv.thu_nhap, nv.song_o].filter(Boolean).join(" · ")) + "</small>" +
      (nv.hay_xem ? "<small>Hay xem: " + esc(nv.hay_xem) + "</small>" : "") + (nv.mot_ngay ? '<p class="goi-y" style="margin:4px 0 0">' + esc(nv.mot_ngay) + "</p>" : "") + "</div>" +
      (tn.diem != null ? '<div class="cd-tn"><b>' + tn.diem + '</b><small>/100 tiềm năng</small></div>' : "") + "</div>";
    h += '<div class="cd-hai"><div><h4>😣 Nỗi đau</h4>' + (k.noi_dau || []).map(function (x) {
      var m = Math.max(0, Math.min(10, +x.muc || 0));
      return '<div class="cd-y"><div class="cd-yh"><span>' + esc(x.y) + "</span><b>" + (m || "") + '</b></div><div class="tien"><i style="width:' + m * 10 + '%;background:#ef5b5b"></i></div>' + dsTrich(x.trich) + "</div>";
    }).join("") + '</div><div><h4>✨ Khao khát</h4>' + (k.khao_khat || []).map(function (x) { return '<div class="cd-y"><div class="cd-yh"><span>' + esc(x.y) + "</span></div>" + dsTrich(x.trich) + "</div>"; }).join("") + "</div></div>";
    h += '<div class="cd-hai"><div><h4>🛒 Lý do mua</h4><ul>' + (k.ly_do_mua || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></div><div><h4>🤔 Lý do còn chần chừ</h4><ul>' + (k.ly_do_chan_chu || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div></div>";
    if ((k.cau_hoi_hay_gap || []).length) h += "<h4>❓ Câu khách hay hỏi</h4><ul>" + k.cau_hoi_hay_gap.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    if ((k.tu_khoa || []).length) h += "<h4>🔑 Từ khách hay dùng</h4><div>" + k.tu_khoa.map(function (x) { return chip(x); }).join("") + "</div>";
    if (tn.nhan_xet) h += "<h4>📈 Tiềm năng thị trường</h4><p>" + esc(tn.nhan_xet) + "</p>";
    if ((k.goi_y_noi_dung || []).length) h += "<h4>💡 Ý tưởng nội dung đánh vào nỗi đau</h4><ul>" + k.goi_y_noi_dung.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
    return h + "</div>";
  }
  function vaoPheu() {
    var d = TC.macDinhPheu(F("cd.a2")), qc = 0;
    (vaoTC().bd || []).forEach(function (r) { if (r.qc) qc = TC.docTien(r.gt) || 0; });
    return { pt0: F("c5.pt0") || d.pt0, view_don: F("c5.view_don") || d.view_don, view_video: F("c5.view_video") || d.view_video, so_kenh: F("c5.so_kenh") || d.so_kenh, cpa: F("c5.cpa") || d.cpa, qc_sp: qc, md: d };
  }
  function veC5() {
    var sua = suaDuoc(5), dis = sua ? "" : " disabled", kn = X("c5_kenh"), tho = X("c5_dt_tho"), dt = X("c5_dt"), v = vaoPheu(), md0 = v.md;
    var h = '<div class="the"><h3>1. Kênh và tuyến nội dung</h3><p class="goi-y">AI đọc chân dung khách hàng (chặng 3), bảng tài chính và đối thủ để chọn kênh chính, kênh phụ và các tuyến nội dung, kèm số giả định hợp ngành cho phễu bên dưới.</p>' +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="kenh"' + dis + ">✨ " + (kn ? "Đề xuất lại" : "AI đề xuất kênh và tuyến nội dung") + "</button>" + (AP.dang === "kenh" ? '<span class="dang-cho">AI đang đề xuất…</span>' : "") + "</div>";
    if (kn) {
      var VT = { chinh: ["Kênh chính", "xanh"], phu: ["Kênh phụ", ""], thu: ["Thử nghiệm", "vang"] };
      h += '<table class="ct" style="margin-top:10px">' + (kn.kenh || []).map(function (k) { var vt = VT[k.vai_tro] || ["", ""]; return "<tr><td><b>" + esc(k.ten) + "</b> " + chip(vt[0], vt[1]) + "</td><td>" + esc(k.tan_suat || "") + "</td><td>" + esc(k.vi_sao || "") + "</td></tr>"; }).join("") + "</table>" +
        '<div class="tuyen">' + (kn.tuyen || []).map(function (t) { return '<div class="tuyen-o"><b>' + esc(t.ten) + "</b><small>" + esc(t.muc_tieu || "") + "</small><ul>" + (t.vi_du || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>"; }).join("") + "</div>" +
        (kn.gia_dinh && kn.gia_dinh.ly_do ? '<p class="goi-y">Số giả định AI chọn: ' + esc(kn.gia_dinh.ly_do) + (sua ? ' <button class="ai-nho" data-c45="dung-gia-dinh">Dùng các số này cho phễu</button>' : "") + "</p>" : "");
    }
    h += "</div>";
    h += '<div class="the"><h3>2. Đối thủ và thị trường (Apify)</h3>' + oApify() +
      '<p class="goi-y">Mỗi dòng một link fanpage hoặc kênh TikTok của đối thủ, hoặc từ khóa ngành (ví dụ: đầm linen công sở). Máy lấy các bài, video gần đây kèm view, like, bình luận để xem nội dung nào đang hút.</p>' +
      '<textarea rows="3" data-f="c5.nguon_dt"' + dis + ' style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:9px 11px" placeholder="https://www.facebook.com/trang-doi-thu\nhttps://www.tiktok.com/@kenh-doi-thu\nđầm linen công sở">' + esc(F("c5.nguon_dt")) + "</textarea>" +
      '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn chinh" data-c45="quet-5"' + (sua && AP.co ? "" : " disabled") + ">🔎 Quét đối thủ</button>" + (AP.dang === "quet-5" ? '<span class="dang-cho">Apify đang quét…</span>' : "") +
      '<button class="ca-btn vien" data-c45="doi-thu"' + dis + ">✨ AI phân tích đối thủ</button>" + (AP.dang === "doi-thu" ? '<span class="dang-cho">AI đang phân tích…</span>' : "") + "</div>" + trangQuet(tho);
    if (tho && (tho.muc || []).length) h += '<details><summary class="goi-y" style="cursor:pointer">Top 12 bài, video nhiều view và tương tác nhất</summary><table class="ct">' + tho.muc.slice(0, 12).map(function (m) {
      return "<tr><td>" + esc(m.ai || "") + "</td><td>" + (m.view ? TC.hienSo(m.view) + " view" : TC.hienSo(m.like) + " like") + "</td><td>" + esc((m.x || "").slice(0, 120)) + (m.url ? ' <a href="' + esc(m.url) + '" target="_blank" rel="noopener">xem</a>' : "") + "</td></tr>"; }).join("") + "</table></details>";
    if (dt) {
      h += '<div class="cd"><p>' + esc(dt.tong_quan || "") + "</p>" + ((dt.doi_thu || []).length ? '<table class="ct">' + dt.doi_thu.map(function (x) { return "<tr><td><b>" + esc(x.ten) + "</b></td><td>" + esc(x.diem_manh || "") + "</td><td>" + esc(x.diem_yeu || "") + (x.noi_dung_hut ? "<br><i>Hút: " + esc(x.noi_dung_hut) + "</i>" : "") + "</td></tr>"; }).join("") + "</table>" : "") +
        ((dt.bai_hut || []).length ? "<h4>🔥 Nội dung đang hút</h4><ul>" + dt.bai_hut.map(function (x) { return "<li><b>" + esc(x.y) + "</b>: " + esc(x.vi_sao || "") + (x.so ? " (" + esc(x.so) + ")" : "") + "</li>"; }).join("") + "</ul>" : "") +
        (dt.gia_thi_truong ? "<h4>💰 Giá thị trường</h4><p>" + esc(dt.gia_thi_truong) + "</p>" : "") + (dt.muc_quan_tam ? "<h4>📈 Mức quan tâm</h4><p>" + esc(dt.muc_quan_tam) + "</p>" : "") +
        (window.CoachND && (dt.dang_hut || []).filter(CoachND.tenDang).length ? "<h4>🔥 Dạng nội dung đối thủ đang hút</h4><div>" + dt.dang_hut.filter(CoachND.tenDang).map(function (x) { return '<button class="ai-nho" data-c45="nd-mo:' + esc(x) + '">' + esc(CoachND.tenDang(x)) + "</button> "; }).join("") + '</div><p class="goi-y">Các dạng này có dấu 🔥 trong Kho dạng nội dung ở phần 3.</p>' : "") +
        ((dt.khoang_trong || []).length ? "<h4>🎯 Khoảng trống mình chiếm được</h4><ul>" + dt.khoang_trong.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    }
    h += "</div>";
    function o(ma, nhan, goi, mdv) { return '<div><label>' + nhan + '</label><input type="number" min="0" data-f="c5.' + ma + '" value="' + esc(F("c5." + ma)) + '" placeholder="' + esc(mdv) + '"' + dis + '>' + (goi ? '<p class="goi-y">' + goi + "</p>" : "") + "</div>"; }
    var pt = F("c5.pt0") || md0.pt0;
    if (window.CoachND) h += CoachND.veKho(sua); // V4.07: kho dạng nội dung
    h += '<div class="the"><h3>' + (window.CoachND ? 4 : 3) + '. Phễu 0 đồng và phễu trả phí</h3><p class="goi-y">Số đơn cần bán lấy từ bảng tài chính chặng 5. Chưa có số thật thì để trống, máy dùng số giả định hợp ngành (chữ mờ trong ô).</p>' +
      '<label style="font-weight:600;font-size:13.5px">Tỷ lệ đơn từ nguồn 0 đồng (nội dung, khách cũ, giới thiệu): <input type="number" min="0" max="100" data-f="c5.pt0" value="' + esc(F("c5.pt0")) + '" placeholder="' + md0.pt0 + '"' + dis + ' style="width:70px"> %</label>' +
      '<input type="range" min="0" max="100" step="5" data-f="c5.pt0" value="' + esc(pt) + '"' + dis + ' style="width:100%;margin:6px 0 12px">' +
      '<div class="o-nhap">' + o("view_don", "Số view ra 1 đơn", "Chưa biết: bán lẻ thường 800 đến 1.500 view/đơn.", md0.view_don) + o("view_video", "View trung bình 1 video, 1 kênh", "Video tốt nhất của anh/chị được bao nhiêu? Lấy mức trung bình, không lấy mức đỉnh.", md0.view_video) +
      o("so_kenh", "Số kênh đăng cùng 1 video", "Ví dụ đăng cả Facebook Reels, TikTok, YouTube Shorts thì là 3.", md0.so_kenh) + o("cpa", "Chi phí quảng cáo ra 1 đơn (đồng)", "Đã chạy thì lấy số thật (mục D3 chặng 2).", md0.cpa) + "</div>" +
      '<div id="pheu-kq" style="margin-top:12px"></div></div>';
    if (window.CoachND) h += CoachND.veKeHoach(sua); // V4.07: kế hoạch nội dung 4 tuần
    h += '<div class="the"><h3>' + (window.CoachND ? 6 : 4) + '. Cam kết mỗi ngày</h3><textarea rows="2" data-f="c5.cam_ket"' + dis + ' style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:9px 11px" placeholder="Ví dụ: mỗi ngày đăng 2 video lên 3 kênh, chạy quảng cáo 1,3tr">' + esc(F("c5.cam_ket")) + "</textarea>" +
      (sua ? '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn nho vien" data-c45="cam-ket-5">Điền theo phễu</button></div>' : "") + "</div>";
    return h + baiLam(5, sua);
  }
  function veKetQuaPheu() {
    var el = $("pheu-kq"); if (!el) return;
    var o = TC.tinh(vaoTC()), r = TC.pheu(o, vaoPheu()), H = TC.hienTien, S = TC.hienSo;
    if (r.thieu) { el.innerHTML = '<div class="cb vang">Làm xong bảng tài chính chặng 5 (có số đơn cần bán) thì phễu mới tính được.</div>'; return; }
    el.innerHTML = '<div class="pheu-hai"><div class="pheu-o"><h4>🌱 Phễu 0 đồng</h4><b>' + S(r.don0) + " đơn/tháng</b>" +
      "<p>" + S(r.don0) + " đơn × " + S(r.view_don) + " view = <b>" + S(r.view_can) + " view/tháng</b></p><p>Mỗi video " + S(r.view_video) + " view × " + TC.chu1(r.so_kenh) + " kênh = " + S(r.view_moi_video) + " view</p>" +
      '<div class="kq noi"><small>Cần làm</small><b>' + S(r.video_thang) + " video/tháng</b><em>" + TC.chu1(r.video_ngay) + " video mỗi ngày</em></div></div>" +
      '<div class="pheu-o"><h4>💸 Phễu trả phí</h4><b>' + S(r.donP) + " đơn/tháng</b><p>" + S(r.donP) + " đơn × " + H(r.cpa) + " = <b>" + H(r.ngan_sach) + "/tháng</b></p><p>ROAS " + (r.roas ? TC.chu1(r.roas) : "–") + " · mỗi đơn còn lại " + H(r.con_lai_don) + " (tối đa chịu được " + H(o.cpa_hoa_von) + ")</p>" +
      '<div class="kq noi"><small>Ngân sách quảng cáo</small><b>' + H(r.ns_ngay) + " mỗi ngày</b><em>" + H(r.ngan_sach) + " mỗi tháng</em></div></div></div>" +
      '<p style="margin:10px 0 6px">Lợi nhuận ước tính sau quảng cáo: <b>' + H(r.ln_sau_qc) + "</b> (mục tiêu " + H(o.ln) + ")</p>" +
      r.canh_bao.map(function (c) { return '<div class="cb ' + c.muc + '">' + esc(c.t) + "</div>"; }).join("");
  }
  if (window.CoachND) CoachND.gan({ esc: esc, X: X, datX: datX, F: F, toast: toast, veBai: veBai, admin: function () { return ADMIN; },
    sua: function () { return suaDuoc(5); }, dangO: function () { return CHON === 5 && !!(document.getElementById("nd-kho") || document.getElementById("nd-kh")); },
    pheu: function () { try { return TC.pheu(TC.tinh(vaoTC()), vaoPheu()); } catch (e) { return null; } },
    hoiTroLy: function (t) { anTroLy(false); gui(t); },
    hoi: function (kieu, du, cau) { return fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: CHON, du_lieu: du, cau_hoi: cau || "" }) }).then(function (r) { return r.json(); }); } });
  if (window.CoachTrang) CoachTrang.gan({ esc: esc, X: X, datX: datX, F: F, datF: datF, toast: toast, veBai: veBai, luc: luc, taiFile: taiFile, api: api,
    admin: function () { return ADMIN; }, thuHv: function () { return !!CFG.thu_hv; }, sua: function () { return suaDuoc(7); },
    hoi: function (kieu, du, cau) { return fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: 7, du_lieu: du, cau_hoi: cau || "" }) }).then(function (r) { return r.json(); }); } });
  // V4.08: chặng 11 và 12 nâng cấp (coach-quang-cao.js)
  if (window.CoachQC) CoachQC.gan({ esc: esc, X: X, datX: datX, toast: toast, veBai: veBai, bayGio: bayGio, SO: SO, ten: function (m) { return CH(m).ten; },
    tinh: function () { try { return TC.tinh(vaoTC()); } catch (e) { return null; } }, pheu: function () { try { return TC.pheu(TC.tinh(vaoTC()), vaoPheu()); } catch (e) { return null; } },
    xong: function (k) { try { return !!(XONG_CU[k] && XONG_CU[k]()); } catch (e) { return false; } }, dsTuan: function () { return dsTuan(); }, ngayVN: function (d) { return ngayVN(d); },
    hoi: function (kieu, du, cau, ch) { return fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: ch || CHON, du_lieu: du, cau_hoi: cau || "" }) }).then(function (r) { return r.json(); }); } });
  function viecC45(viec, nut) {
    if (window.CoachQC && CoachQC.viec(viec, nut)) return;
    if (window.CoachND && CoachND.viec(viec, nut)) return;
    if (window.CoachTrang && CoachTrang.viec(viec, nut)) return;
    if (viecC69(viec, nut)) return;
    if (viec === "kiem-apify") {
      fetch("/tisa-coach/api/trang-thai?moi=1", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
        AP.co = !!j.co_apify; AP.mcp = !!j.apify_mcp; toast(AP.co ? "Đã thấy kết nối Apify." : "Vẫn chưa thấy token Apify. Kiểm tra phần Kết nối: kết nối Apify đã bật chưa, và có dán API token chưa.", !AP.co); veBai();
      }, function () { toast("Mất kết nối.", true); });
      return;
    }
    if (viec === "quet-4" || viec === "quet-5") {
      var c4 = viec === "quet-4", ns = dong(F(c4 ? "c4.nguon" : "c5.nguon_dt"));
      if (!ns.length) { toast("Dán ít nhất 1 link hoặc từ khóa.", true); return; }
      AP.dang = viec; veBai();
      fetch("/tisa-coach/api/apify/quet", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ muc: c4 ? "binh_luan" : "doi_thu", nguon: ns, so: c4 ? +(F("c4.so") || 100) : 15 }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          AP.dang = "";
          if (!j.ok) { if (j.can_token) AP.co = false; toast(j.error || "Chưa quét được.", true); veBai(); return; }
          var tat = [];
          (j.kq || []).forEach(function (x) { (x.muc || []).forEach(function (m) { m.n = x.nguon; tat.push(m); }); });
          tat.sort(function (a, b) { return ((b.view || 0) + (b.like || 0) * 20) - ((a.view || 0) + (a.like || 0) * 20); });
          var tho = { luc: bayGio(), nguon: (j.kq || []).map(function (x) { return { nguon: x.nguon, loai: x.loai, so: (x.muc || []).length, loi: x.loi || "" }; }), muc: tat.slice(0, c4 ? 300 : 80) };
          datX(c4 ? "c4_tho" : "c5_dt_tho", tho);
          toast("Đã quét được " + tat.length + " mục. Bấm AI " + (c4 ? "vẽ chân dung" : "phân tích đối thủ") + " để phân tích."); veBai();
        }, function () { AP.dang = ""; toast("Mất kết nối khi quét.", true); veBai(); });
      return;
    }
    if (viec === "chan-dung" || viec === "doi-thu" || viec === "kenh") {
      var kieu = viec === "chan-dung" ? "chan_dung" : viec === "doi-thu" ? "doi_thu" : "kenh", du = "";
      if (kieu === "chan_dung") du = ((X("c4_tho") || {}).muc || []).map(function (m) { return "- " + m.x + (m.like ? " [" + m.like + " like]" : "") + (m.sao ? " [" + m.sao + " sao]" : ""); }).join("\n");
      if (kieu === "doi_thu") du = ((X("c5_dt_tho") || {}).muc || []).map(function (m) { return "- [" + (m.ai || "?") + "] " + (m.view ? m.view + " view, " : "") + (m.like || 0) + " like, " + (m.cmt || 0) + " bình luận, " + (m.share || 0) + " chia sẻ: " + (m.x || "").slice(0, 220); }).join("\n");
      if (kieu === "doi_thu" && du && window.CoachND) du += "\n\n" + CoachND.dsMa();
      AP.dang = viec; veBai();
      fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: CHON, du_lieu: du }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          AP.dang = "";
          if (!j.ok || !j.ket_qua) { toast(j.error || "AI chưa làm được, thử lại.", true); veBai(); return; }
          if (kieu === "chan_dung") { if (!du) j.ket_qua.nguon = "gia_dinh"; datX("c4", j.ket_qua); datX("c4_luc", bayGio()); }
          else if (kieu === "doi_thu") datX("c5_dt", j.ket_qua);
          else datX("c5_kenh", j.ket_qua);
          toast("Xong."); veBai(); veTroLy();
        }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
      return;
    }
    if (viec === "dung-gia-dinh") {
      var g = (X("c5_kenh") || {}).gia_dinh || {};
      ["pt0", "view_don", "view_video", "so_kenh", "cpa"].forEach(function (k) { if (g[k] != null) datF("c5." + k, String(Math.round(g[k]))); });
      toast("Đã điền số giả định của AI vào phễu."); veBai(); return;
    }
    if (viec === "cam-ket-5") {
      var r = TC.pheu(TC.tinh(vaoTC()), vaoPheu()); if (r.thieu) { toast("Chưa đủ số để tính phễu.", true); return; }
      var t = "Mỗi ngày: đăng " + Math.ceil(r.video_ngay) + " video (mỗi video lên " + TC.chu1(r.so_kenh) + " kênh), chạy quảng cáo " + TC.hienTien(r.ns_ngay) + ", giữ chi phí ra 1 đơn dưới " + TC.hienTien(r.cpa) + ".";
      datF("c5.cam_ket", t); var el = document.querySelector('[data-f="c5.cam_ket"]'); if (el) el.value = t; return;
    }
  }
  // ------------------------------------------------------------------ chặng 6 đến 9 (đợt 3)
  var AI_CHANG = { 6: ["thuong_hieu", "c6"], 7: ["leadpage", "c7"], 8: ["crm", "c8"], 9: ["quang_cao", "c9"], 10: ["tu_van", "c_tv"] };
  function nutAI(n, nhan, lai, cho) {
    var v = "ai-" + n, sua = suaDuoc(n);
    return '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="' + v + '"' + (sua ? "" : " disabled") + ">✨ " + esc(X(AI_CHANG[n][1]) ? lai : nhan) + "</button>" +
      (AP.dang === v ? '<span class="dang-cho">' + esc(cho || "AI đang làm, khoảng 1 phút…") + "</span>" : "") + "</div>";
  }
  function ul(a) { return (a || []).length ? "<ul>" + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : ""; }
  function nutChep(t) { return ' <button class="ai-nho" data-chep="' + esc(t) + '">Chép</button>'; }
  function veCongSu(n, ds) {
    if (!(ds || []).length) return "";
    var da = X("cong_su") || {};
    return "<h4>🤖 Cộng sự TISA AGENT nên tạo</h4><div class=\"cs-luoi\">" + ds.map(function (c, i) {
      var key = n + ":" + i, tao = da[key];
      return '<div class="cs-o"><b>' + esc(c.ten) + "</b><small>" + esc(c.vai_tro || "") + "</small><p>" + esc(c.viec || "") + "</p>" +
        '<details><summary>Bản hướng dẫn cho cộng sự</summary><div class="cs-hd">' + esc(c.huong_dan || "").replace(/\n/g, "<br>") + "</div></details>" +
        (tao ? '<div class="cb xanh" style="margin:6px 0 0">✓ Đã tạo trong Đội Quân AI ' + esc(luc(tao.luc)) + (tao.ten ? " (" + esc(tao.ten) + ")" : "") + (!ADMIN && !CFG.thu_hv && tao.slug ? ' <button class="ai-nho" data-mo-cs="' + esc(tao.slug) + '">Mở trò chuyện</button>' : "") + "</div>"
          : (ADMIN || CFG.thu_hv ? '<p class="goi-y" style="margin:6px 0 0">Học viên bấm nút tạo trên TISA BOT của họ, cộng sự sẽ nằm trong Đội Quân AI của học viên.</p>' : '<button class="ca-btn nho chinh" data-cong-su="' + key + '"' + (suaDuoc(n) ? "" : " disabled") + ">+ Tạo cộng sự này trong Đội Quân AI</button>")) + "</div>";
    }).join("") + "</div>";
  }
  // ------------------------------------------------------------------ chặng 6 chia phần (V3.99)
  // Mỗi phần: ghi mong muốn (hoặc bấm AI gợi ý rồi chọn) → AI làm 5 phương án → chọn 1 (sửa tay được). Dữ liệu ở X("c6b"):
  // ts (tài sản đang có), gy (gợi ý), pa (5 phương án), chon (phương án đã chọn), cu (chuyển từ bài kiểu cũ). Mỗi lần chọn thì dựng lại
  // X("c6") theo khung cũ để các chặng sau (leadpage, quảng cáo, sơ đồ) và cộng sự AI vẫn đọc như trước.
  var TH_PHAN = DL.TH_PHAN, TH_MO = null, TH_SUA = {}, VE_OK = null;
  var TH_VD = {
    dinh_vi: "Ví dụ: muốn là spa thân thiện cho dân văn phòng, giá vừa phải, khác đối thủ ở chỗ làm nhanh trong giờ nghỉ trưa",
    thong_diep: "Ví dụ: khẩu hiệu ngắn, ấm áp, nhấn vào việc tiết kiệm thời gian",
    giong_van: "Ví dụ: xưng em gọi chị, nhẹ nhàng như người bạn, không dùng từ lóng",
    mau: "Ví dụ: tông xanh lá tự nhiên, sang nhưng không lạnh, tránh màu đỏ",
    font: "Ví dụ: tiêu đề mềm mại sang trọng, nội dung dễ đọc trên điện thoại",
    logo: "Ví dụ: biểu tượng chiếc lá cách điệu, tên thương hiệu viết chữ mảnh",
    guong_mat: "Ví dụ: chủ spa là gương mặt chính, mặc áo trắng, cười tươi, quay ở phòng trị liệu",
    hinh_anh: "Ví dụ: ảnh sáng tự nhiên, nhiều cây xanh, video nhịp chậm thư giãn",
    quy_trinh: "Ví dụ: chủ chỉ có 1 tiếng mỗi ngày, có 1 nhân viên biết quay video bằng điện thoại"
  };
  var TH_KHOA = { ten: "Tên phương án", vi_sao: "Vì sao hợp", su_menh: "Sứ mệnh", tam_nhin: "Tầm nhìn", gia_tri: "Giá trị cốt lõi", tinh_cach: "Tính cách", dinh_vi: "Câu định vị",
    khac_doi_thu: "Khác đối thủ", loi_hua: "Lời hứa với khách", khau_hieu: "Khẩu hiệu", thong_diep_chinh: "Thông điệp chính", theo_tep: "Theo tệp khách", cau_chuyen: "Câu chuyện thương hiệu",
    xung_ho: "Xưng hô", nen: "Nên", khong_nen: "Không nên", tu_dung: "Từ hay dùng", tu_cam: "Từ cấm", vi_du_caption: "Caption mẫu", vi_du_tin_nhan: "Tin nhắn mẫu",
    cam_xuc: "Cảm giác", mau: "Màu", ty_le: "Tỷ lệ dùng", tieu_de: "Font tiêu đề", noi_dung: "Font nội dung", cam_giac: "Cảm giác", dung: "Cách dùng",
    y_tuong: "Ý tưởng", bieu_tuong: "Biểu tượng", kieu_chu: "Kiểu chữ", bo_cuc: "Bố cục", mau_dung: "Màu dùng", quy_tac: "Quy tắc dùng logo", prompt_ve: "Câu lệnh vẽ",
    kieu: "Kiểu", la_ai: "Là ai", mo_ta: "Mô tả", trang_phuc: "Trang phục", goc_chup: "Góc chụp", bieu_cam: "Biểu cảm", cau_cua_mieng: "Câu cửa miệng", xuat_hien: "Xuất hiện ở",
    prompt_anh: "Câu lệnh tạo ảnh", quy_tac_anh: "Quy tắc ảnh", video: "Video", an_pham: "Ấn phẩm", nhip_tuan: "Nhịp mỗi tuần", quy_trinh_content: "Quy trình viết content",
    quy_trinh_video: "Quy trình làm video", brief_edit: "Bản giao việc edit video", y_tuong_video_qc: "Ý tưởng video quảng cáo", tep: "Tệp", hook: "Hook", hex: "Mã màu",
    vai_tro: "Vai trò", nhip: "Nhịp", mo_dau: "3 giây đầu", chu_tren_video: "Chữ trên video", nhac: "Nhạc", kich_thuoc: "Kích thước", prompt: "Câu lệnh", buoc: "Bước",
    ai_lam: "Ai làm", ghi_chu: "Ghi chú", cta: "Kêu gọi", thong_diep: "Thông điệp" };
  var TS_LOAI = [["logo", "Logo"], ["nguoi", "Người hoặc nhân vật đại diện"], ["sp", "Ảnh sản phẩm, không gian"], ["an_pham", "Ấn phẩm, bộ nhận diện cũ"]];
  var VAI_MAU = { chinh: "Màu chính", phu: "Màu phụ", nhan: "Màu nhấn", nen: "Màu nền", chu: "Màu chữ" };
  // Bảng màu lấy từ ảnh tài sản đang có (AI đọc ảnh): dòng "BẢNG MÀU: vai | tên | #HEX; ..." hoặc các mã HEX ở mục TỔNG HỢP
  function mauTS(ts) {
    ts = ts || {}; if ((ts.mau || []).length) return ts.mau;
    var t = String(ts.mo_ta || ""); if (!t) return [];
    var ra = [], da = {}, vai = ["chinh", "phu", "nhan", "nen", "chu"];
    var dong = (t.match(/B[ẢA]NG M[ÀA]U\s*\**\s*:([^\n]+)/i) || [])[1];
    if (dong) dong.split(";").forEach(function (x) {
      var hx = (x.match(/#[0-9a-f]{6}\b/i) || [])[0]; if (!hx || da[hx.toUpperCase()]) return; da[hx.toUpperCase()] = 1;
      var a = x.split("|").map(function (y) { return y.replace(/[*_]/g, "").trim(); }), v = vai.indexOf((a[0] || "").toLowerCase()) >= 0 ? a[0].toLowerCase() : "";
      ra.push({ ten: (a.length > 2 ? a[1] : a.length > 1 && !v ? a[0] : "") || "Màu " + (ra.length + 1), hex: hx.toUpperCase(), vai_tro: v });
    });
    if (!ra.length) {
      var k = t.search(/T[ỔO]NG H[ỢO]P/i), doan = k >= 0 ? t.slice(k) : t, re = /([^\n#:;,|()*\-–]{2,30}?)?\s*[:(\-–]?\s*(#[0-9a-f]{6})\b/gi, m;
      while ((m = re.exec(doan)) && ra.length < 6) { var h = m[2].toUpperCase(); if (da[h]) continue; da[h] = 1; ra.push({ ten: String(m[1] || "").replace(/^[\s•\-\d.]+|[\s(]+$/g, "") || "Màu " + (ra.length + 1), hex: h, vai_tro: "" }); }
    }
    ra = ra.slice(0, 6);
    if (ra.length && !ra.some(function (x) { return x.vai_tro; })) ra[0].vai_tro = "chinh";
    return ra;
  }
  function laMauCu(o) { return !o || o.tu_ts || /đã làm trước đây/i.test(o.ten || ""); }
  function thMauTS(b) { // có màu từ tài sản mà bảng màu đang là bản cũ (hoặc chưa có) thì dùng màu từ tài sản cho đồng bộ
    var ch = b.chon || {}, ds = mauTS(b.ts); if (!ds.length || !laMauCu(ch.mau)) return b;
    var c = {}; Object.keys(b).forEach(function (k) { c[k] = b[k]; }); c.chon = {}; Object.keys(ch).forEach(function (k) { c.chon[k] = ch[k]; });
    c.chon.mau = { ten: "Bảng màu từ tài sản đang có", vi_sao: "Lấy từ logo, ảnh và ấn phẩm anh/chị đã tải lên ở phần 1.", tu_ts: 1, mau: ds };
    return c;
  }
  function boTH() {
    var b = X("c6b"); if (b) return thMauTS(b);
    var c = X("c6"); if (!c || rongGT(c)) return {};
    var ch = {};
    if ((c.mau || []).length) ch.mau = { ten: "Bảng màu đã làm trước đây", mau: c.mau.map(function (m) { return { ten: m.ten, hex: m.hex, dung: m.dung }; }) };
    if (c.font) ch.font = { ten: "Font đã làm trước đây", tieu_de: c.font.tieu_de, noi_dung: c.font.noi_dung, cam_giac: c.font.ly_do };
    if (c.giong_van) ch.giong_van = { ten: "Giọng văn đã làm trước đây", tinh_cach: c.giong_van.tinh_cach, nen: c.giong_van.nen, khong_nen: c.giong_van.khong_nen, vi_du_caption: c.giong_van.vi_du };
    if ((c.phong_cach_anh || []).length) ch.hinh_anh = { ten: "Phong cách ảnh đã làm trước đây", quy_tac_anh: c.phong_cach_anh };
    if ((c.quy_trinh_content || []).length || (c.quy_trinh_video || []).length) ch.quy_trinh = { ten: "Quy trình đã làm trước đây", quy_trinh_content: c.quy_trinh_content, quy_trinh_video: c.quy_trinh_video, brief_edit: c.brief_edit, y_tuong_video_qc: c.y_tuong_video_qc, cong_su: c.cong_su };
    return { chon: ch, cu: 1 };
  }
  function chonTH(p) { return (boTH().chon || {})[p]; }
  function thXong(p) {
    if (p === "tai_san") { var t = boTH().ts || {}; return !!((t.anh || []).length || (t.bo) || F("th.ts.ghi").trim()); }
    return !!chonTH(p) || !!F("th.mm." + p).trim();
  }
  function ttTH(id) { // chữ trạng thái của một phần
    var ch = chonTH(id);
    if (id === "tai_san") return thXong(id) ? ((boTH().ts || {}).bo && !((boTH().ts || {}).anh || []).length ? "Chưa có, bỏ qua" : "✓ Đã có") : "Nên có";
    return ch ? "✓ " + (ch.ten || "Đã chọn") : F("th.mm." + id).trim() ? "✓ Đã trả lời" : ((boTH().pa || {})[id] || []).length ? "Chưa chọn" : "Chưa làm";
  }
  function capNhatTTTH(id) { // gõ ô mong muốn: đổi trạng thái và thanh tiến độ ngay, không vẽ lại trang
    var the = $("th-" + id); if (!the) return;
    var x = thXong(id), tt = the.querySelector(".th-dau .kh-tt"); if (tt) tt.textContent = ttTH(id); the.classList.toggle("xong", x);
    var so = TH_PHAN.filter(function (p) { return thXong(p[0]); }).length, h3 = document.querySelector(".th-dau-the h3"), i = document.querySelector(".th-dau-the .th-tien i");
    if (h3) h3.textContent = "🎨 Bộ nhận diện thương hiệu: " + so + "/" + TH_PHAN.length + " phần"; if (i) i.style.width = Math.round(so / TH_PHAN.length * 100) + "%";
  }
  function setTH(fn) { var b = JSON.parse(JSON.stringify(boTH())); delete b.cu; b.chon = b.chon || {}; fn(b); datX("c6b", b); dongBoC6(b); }
  function dongBoC6(b) { // dựng X("c6") theo khung cũ từ các phần đã chọn
    var ch = b.chon || {}, c = JSON.parse(JSON.stringify(X("c6") || {}));
    if (ch.mau) c.mau = (ch.mau.mau || []).map(function (m) { return { ten: m.ten, hex: m.hex, dung: (VAI_MAU[m.vai_tro] ? VAI_MAU[m.vai_tro] + ": " : "") + (m.dung || "") }; });
    if (ch.font) c.font = { tieu_de: ch.font.tieu_de, noi_dung: ch.font.noi_dung, ly_do: ch.font.cam_giac || "" };
    if (ch.giong_van) c.giong_van = { tinh_cach: ch.giong_van.tinh_cach, nen: ch.giong_van.nen, khong_nen: ch.giong_van.khong_nen, vi_du: ch.giong_van.vi_du_caption };
    if (ch.hinh_anh) { c.phong_cach_anh = ch.hinh_anh.quy_tac_anh; c.an_pham = ch.hinh_anh.an_pham; c.video = ch.hinh_anh.video; }
    if (ch.quy_trinh) { ["quy_trinh_content", "quy_trinh_video", "brief_edit", "y_tuong_video_qc", "nhip_tuan"].forEach(function (k) { if (ch.quy_trinh[k] != null) c[k] = ch.quy_trinh[k]; }); if ((ch.quy_trinh.cong_su || []).length) c.cong_su = ch.quy_trinh.cong_su; }
    ["dinh_vi", "thong_diep", "logo", "guong_mat"].forEach(function (k) { if (ch[k]) c[k] = ch[k]; else delete c[k]; });
    datX("c6", c);
  }
  function phang(v, sau) { // đổi một phương án thành chữ gọn cho hồ sơ AI và cẩm nang
    sau = sau || 0;
    if (v == null) return "";
    if (typeof v !== "object") return String(v);
    if (Array.isArray(v)) return v.map(function (x) { return phang(x, sau + 1); }).filter(Boolean).join(sau ? ", " : "; ");
    return Object.keys(v).filter(function (k) { return k !== "cong_su" && k !== "anh" && !/^prompt/.test(k) && v[k] != null && v[k] !== ""; }).map(function (k) { return (TH_KHOA[k] || k) + ": " + phang(v[k], sau + 1); }).join(sau ? " / " : ". ");
  }
  function tomTatTH() {
    var b = boTH(), ts = b.ts || {}, ra = [];
    if ((ts.anh || []).length || F("th.ts.ghi").trim() || ts.mo_ta) ra.push("TÀI SẢN THƯƠNG HIỆU ĐANG CÓ: " + (ts.anh || []).length + " ảnh (" + TS_LOAI.map(function (l) { var n = (ts.anh || []).filter(function (a) { return a.loai === l[0]; }).length; return n ? n + " " + l[1].toLowerCase() : ""; }).filter(Boolean).join(", ") + ")" +
      (F("th.ts.ghi").trim() ? "\nHọc viên ghi: " + F("th.ts.ghi").trim().slice(0, 1500) : "") + (ts.mo_ta ? "\nAI đọc ảnh tài sản: " + ts.mo_ta.slice(0, 3500) : ""));
    var ch = b.chon || {}, co = TH_PHAN.filter(function (p) { return ch[p[0]]; });
    var mm = TH_PHAN.filter(function (p) { return !ch[p[0]] && F("th.mm." + p[0]).trim(); });
    if (mm.length) ra.push("MONG MUỐN HỌC VIÊN ĐÃ GHI (chưa chọn phương án):\n" + mm.map(function (p) { return "- " + p[2] + ": " + F("th.mm." + p[0]).trim().slice(0, 800); }).join("\n"));
    if (co.length) ra.push("BỘ NHẬN DIỆN ĐÃ CHỐT (chặng 6, học viên đã chọn):\n" + co.map(function (p) { return "- " + p[2] + ": " + phang(ch[p[0]]).slice(0, 1800); }).join("\n"));
    return ra.join("\n");
  }
  // ---- vẽ từng phương án
  function dongTH(nhan, v) { return v ? "<p><b>" + esc(nhan) + ":</b> " + esc(v) + "</p>" : ""; }
  function chipsTH(a) { return (a || []).length ? '<div class="th-chips">' + a.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>" : ""; }
  function hexOk(h) { return /^#[0-9a-f]{6}$/i.test(h || "") ? h : /^#[0-9a-f]{3}$/i.test(h || "") ? h : "#cccccc"; }
  var FONT_DA = {};
  function napFont(ten) {
    ten = String(ten || "").trim(); if (!ten || FONT_DA[ten] || !/^[A-Za-z0-9 ]{2,40}$/.test(ten)) return;
    FONT_DA[ten] = 1; var l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(ten).replace(/%20/g, "+") + ":wght@400;700&subset=vietnamese&display=swap"; document.head.appendChild(l);
  }
  function fontCss(ten, du) { napFont(ten); return "font-family:'" + String(ten || "").replace(/[^A-Za-z0-9 ]/g, "") + "'," + (du || "sans-serif"); }
  function mauVai(ds, vai, thay) { var m = (ds || []).filter(function (x) { return x.vai_tro === vai; })[0]; return m ? hexOk(m.hex) : thay; }
  function bangMauTH(ds) { return '<div class="th-mau">' + (ds || []).map(function (m) { var h = hexOk(m.hex); return '<div><i style="background:' + h + '"></i><b>' + esc(m.ten || "") + "</b><small>" + esc(h) + (VAI_MAU[m.vai_tro] ? " · " + VAI_MAU[m.vai_tro] : "") + "</small></div>"; }).join("") + "</div>"; }
  function bai_mau(mau, font) { // bài đăng mẫu để xem màu và font cùng lúc
    var ch = boTH().chon || {}, f = font || ch.font || {}, m = mau || (ch.mau || {}).mau || [], td = ch.thong_diep || {};
    var chinh = mauVai(m, "chinh", hexOk((m[0] || {}).hex)), nen = mauVai(m, "nen", "#ffffff"), chu = mauVai(m, "chu", "#222222"), nhan = mauVai(m, "nhan", hexOk((m[2] || m[0] || {}).hex));
    return '<div class="th-post" style="background:' + nen + ";color:" + chu + '"><div class="th-post-dau" style="background:' + chinh + ";" + fontCss(f.tieu_de) + '">' + esc(td.khau_hieu || "Khẩu hiệu thương hiệu ở đây") + "</div>" +
      '<p style="' + fontCss(f.noi_dung) + '">' + esc((ch.giong_van || {}).vi_du_caption || "Chữ nội dung bài đăng. Tiếng Việt có dấu: Đặt lịch hôm nay, nhận ưu đãi đặc biệt cho khách mới.") + "</p>" +
      '<span class="th-post-nut" style="background:' + nhan + ";" + fontCss(f.noi_dung) + '">Nhắn tin ngay</span></div>';
  }
  function veTHPA(p, o, ip, sua) {
    var h = "";
    if (p === "dinh_vi") h = dongTH("Câu định vị", o.dinh_vi) + dongTH("Sứ mệnh", o.su_menh) + dongTH("Tầm nhìn", o.tam_nhin) + ((o.gia_tri || []).length ? "<p><b>Giá trị cốt lõi:</b></p>" + ul(o.gia_tri) : "") + dongTH("Tính cách", o.tinh_cach) + dongTH("Khác đối thủ", o.khac_doi_thu) + dongTH("Lời hứa", o.loi_hua);
    else if (p === "thong_diep") h = (o.khau_hieu ? '<div class="th-kh">“' + esc(o.khau_hieu) + "”" + nutChep(o.khau_hieu) + "</div>" : "") + dongTH("Thông điệp chính", o.thong_diep_chinh) +
      (o.theo_tep || []).map(function (t) { return '<div class="tuyen-o"><b>' + esc(t.tep || "") + "</b><small>" + esc(t.thong_diep || "") + "</small>" + (t.hook ? "<small>Hook: " + esc(t.hook) + "</small>" : "") + "</div>"; }).join("") + dongTH("Câu chuyện", o.cau_chuyen);
    else if (p === "giong_van") h = dongTH("Tính cách", o.tinh_cach) + dongTH("Xưng hô", o.xung_ho) + '<div class="cd-hai"><div><b>Nên</b>' + ul(o.nen) + "</div><div><b>Không nên</b>" + ul(o.khong_nen) + "</div></div>" +
      ((o.tu_dung || []).length ? "<p><b>Từ hay dùng</b></p>" + chipsTH(o.tu_dung) : "") + ((o.tu_cam || []).length ? "<p><b>Từ cấm</b></p>" + chipsTH(o.tu_cam) : "") +
      (o.vi_du_caption ? '<div class="cd-trich">' + esc(o.vi_du_caption) + "</div>" : "") + (o.vi_du_tin_nhan ? '<div class="cd-trich">💬 ' + esc(o.vi_du_tin_nhan) + "</div>" : "");
    else if (p === "mau") h = bangMauTH(o.mau) + dongTH("Cảm giác", o.cam_xuc) + dongTH("Tỷ lệ", o.ty_le) + bai_mau(o.mau, null);
    else if (p === "font") h = '<div class="th-font"><b style="' + fontCss(o.tieu_de, "serif") + '">' + esc(o.tieu_de || "") + ": Thương hiệu Việt</b><p style=\"" + fontCss(o.noi_dung) + '">' + esc(o.noi_dung || "") + ": Chất lượng thật, giá đúng, phục vụ tận tâm. Đặt lịch ngay hôm nay.</p></div>" + dongTH("Cảm giác", o.cam_giac) + dongTH("Cách dùng", o.dung) + bai_mau(null, o);
    else if (p === "logo") h = (o.anh ? '<div class="th-logo"><img data-spa="' + esc(o.anh) + '"' + (SPA[o.anh] ? ' src="' + SPA[o.anh] + '"' : "") + ' alt="Logo vẽ thử"><small>Bản vẽ thử của AI, nhờ người thiết kế vẽ lại bản chính.</small></div>' : "") +
      dongTH("Ý tưởng", o.y_tuong) + dongTH("Biểu tượng", o.bieu_tuong) + dongTH("Kiểu chữ", o.kieu_chu) + dongTH("Bố cục", o.bo_cuc) + dongTH("Màu", o.mau_dung) + ((o.quy_tac || []).length ? "<p><b>Quy tắc dùng</b></p>" + ul(o.quy_tac) : "") +
      (sua && ip != null && VE_OK ? '<div class="hanh-dong"><button class="ca-btn vien nho" data-th="ve:' + ip + '">🎨 ' + (o.anh ? "Vẽ lại" : "Vẽ thử") + "</button>" + (AP.dang === "th-ve-" + ip ? '<span class="dang-cho">AI đang vẽ, khoảng 1 phút…</span>' : "") + "</div>" : "") +
      (o.prompt_ve ? "<details><summary>Câu lệnh vẽ (dán vào công cụ tạo ảnh)</summary><div class=\"cs-hd\">" + esc(o.prompt_ve) + nutChep(o.prompt_ve) + "</div></details>" : "");
    else if (p === "guong_mat") h = (o.kieu ? chip(o.kieu === "nhan_vat" ? "Nhân vật đại diện" : "Người thật", "xanh") : "") + dongTH("Là ai", o.la_ai) + dongTH("Mô tả", o.mo_ta) + dongTH("Trang phục", o.trang_phuc) + dongTH("Góc chụp", o.goc_chup) + dongTH("Biểu cảm", o.bieu_cam) +
      dongTH("Câu cửa miệng", o.cau_cua_mieng) + dongTH("Xuất hiện ở", o.xuat_hien) + (o.prompt_anh ? "<details><summary>Câu lệnh tạo ảnh</summary><div class=\"cs-hd\">" + esc(o.prompt_anh) + nutChep(o.prompt_anh) + "</div></details>" : "");
    else if (p === "hinh_anh") { var v = o.video || {}; h = dongTH("Phong cách", o.mo_ta) + ((o.quy_tac_anh || []).length ? "<p><b>Quy tắc ảnh</b></p>" + ul(o.quy_tac_anh) : "") +
      ((v.nhip || v.mo_dau) ? "<p><b>Video</b></p>" + ul([v.nhip && "Nhịp: " + v.nhip, v.mo_dau && "3 giây đầu: " + v.mo_dau, v.chu_tren_video && "Chữ: " + v.chu_tren_video, v.nhac && "Nhạc: " + v.nhac].filter(Boolean)) : "") +
      ((o.an_pham || []).length ? '<p><b>Ấn phẩm cần làm</b></p><table class="ct">' + o.an_pham.map(function (a) { return "<tr><td><b>" + esc(a.ten || "") + "</b><br><small>" + esc(a.kich_thuoc || "") + "</small></td><td>" + esc(a.mo_ta || "") + (a.prompt ? nutChep(a.prompt) : "") + "</td></tr>"; }).join("") + "</table>" : ""); }
    else if (p === "quy_trinh") h = dongTH("Nhịp mỗi tuần", o.nhip_tuan) + ((o.quy_trinh_content || []).length ? "<p><b>✍️ Quy trình viết content</b></p>" + bangBuoc(o.quy_trinh_content) : "") + ((o.quy_trinh_video || []).length ? "<p><b>🎬 Quy trình làm video</b></p>" + bangBuoc(o.quy_trinh_video) : "") +
      (o.brief_edit ? "<details><summary>📋 Bản giao việc edit video</summary><div class=\"cs-hd\">" + esc(o.brief_edit).replace(/\n/g, "<br>") + nutChep(o.brief_edit) + "</div></details>" : "") +
      ((o.y_tuong_video_qc || []).length ? "<p><b>🎯 Ý tưởng video quảng cáo</b></p>" + o.y_tuong_video_qc.map(function (x) { return '<div class="tuyen-o"><b>Hook: ' + esc(x.hook || "") + "</b><small>" + esc(x.noi_dung || "") + "</small>" + (x.cta ? "<small>CTA: " + esc(x.cta) + "</small>" : "") + "</div>"; }).join("") : "");
    if (!h) h = "<p>" + esc(phang(o)) + "</p>";
    return h;
  }
  function veSuaTH(p, o) { // sửa tay phương án đã chọn: chữ, danh sách chữ (mỗi dòng một ý), danh sách nhỏ có nhiều ô
    var h = '<div class="th-sua">';
    Object.keys(o).forEach(function (k) {
      if (k === "cong_su" || k === "anh") return;
      var v = o[k], nhan = TH_KHOA[k] || k;
      if (v == null || typeof v !== "object") h += "<label><span>" + esc(nhan) + '</span><textarea rows="' + (String(v || "").length > 90 ? 3 : 1) + '" data-thv="' + p + "|" + k + '">' + esc(v == null ? "" : v) + "</textarea></label>";
      else if (Array.isArray(v) && v.every(function (x) { return typeof x !== "object"; })) h += "<label><span>" + esc(nhan) + ' <em>mỗi dòng một ý</em></span><textarea rows="' + Math.max(2, v.length) + '" data-thv="' + p + "|" + k + '|ds">' + esc(v.join("\n")) + "</textarea></label>";
      else if (Array.isArray(v)) h += '<div class="th-sua-nhom"><span>' + esc(nhan) + "</span>" + v.map(function (x, i) {
        return '<div class="th-sua-dong">' + Object.keys(x || {}).map(function (f) { return typeof x[f] === "object" ? "" : '<input data-thv="' + p + "|" + k + "." + i + "." + f + '" value="' + esc(x[f] == null ? "" : x[f]) + '" title="' + esc(TH_KHOA[f] || f) + '" placeholder="' + esc(TH_KHOA[f] || f) + '">'; }).join("") + "</div>"; }).join("") + "</div>";
      else h += '<div class="th-sua-nhom"><span>' + esc(nhan) + '</span><div class="th-sua-dong">' + Object.keys(v).map(function (f) { return typeof v[f] === "object" ? "" : '<input data-thv="' + p + "|" + k + "." + f + '" value="' + esc(v[f] == null ? "" : v[f]) + '" title="' + esc(TH_KHOA[f] || f) + '" placeholder="' + esc(TH_KHOA[f] || f) + '">'; }).join("") + "</div></div>";
    });
    return h + "</div>";
  }
  function thGo(t) { // gõ trong ô sửa tay: ghi thẳng vào phương án đã chọn, không vẽ lại trang
    var a = t.dataset.thv.split("|"), p = a[0], duong = a[1].split("."), ds = a[2] === "ds";
    setTH(function (b) {
      var o = b.chon[p]; if (!o) return;
      for (var i = 0; i < duong.length - 1; i++) { o = o[duong[i]]; if (o == null) return; }
      if (p === "mau") delete b.chon.mau.tu_ts;
      o[duong[duong.length - 1]] = ds ? t.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean) : t.value;
    });
    if (p === "mau" || p === "font") { var xem = document.querySelector('[data-th-xem="' + p + '"]'); if (xem) xem.innerHTML = veTHPA(p, chonTH(p)); }
  }
  // ---- tài sản đang có
  function veTaiSan(sua) {
    var ts = boTH().ts || {}, anh = ts.anh || [], h = "";
    h += '<div class="th-ts">' + TS_LOAI.map(function (l) {
      var ds = anh.filter(function (a) { return a.loai === l[0]; });
      return '<div class="th-ts-o"><b>' + esc(l[1]) + '</b><div class="spa-o">' + ds.map(function (a) { return '<span><img data-spa="' + esc(a.id) + '"' + (SPA[a.id] ? ' src="' + SPA[a.id] + '"' : "") + ' alt="">' + (sua ? '<button class="sp-x" data-th="xoa-anh:' + esc(a.id) + '" title="Bỏ ảnh">×</button>' : "") + "</span>"; }).join("") +
        (sua && ds.length < 4 ? '<label class="spa-them" title="Tải ảnh lên"><input type="file" accept="image/*" multiple hidden data-th-anh="' + l[0] + '">＋</label>' : "") + "</div></div>";
    }).join("") + "</div>";
    (function () { var ids = anh.map(function (a) { return a.id; }).filter(function (id) { return !SPA[id]; }); if (ids.length) setTimeout(function () { taiAnhSp(ids); }, 0); })();
    h += '<label class="kh-cau"><span>Thông tin đã có <em class="tuy-chon">không bắt buộc</em></span><textarea rows="2" data-f="th.ts.ghi"' + (sua ? "" : " disabled") + ' placeholder="Ví dụ: tên thương hiệu Mộc An Spa, khẩu hiệu đang dùng, màu xanh lá #4A7C59, link Fanpage, điều muốn giữ lại">' + esc(F("th.ts.ghi")) + "</textarea></label>";
    if (sua) h += '<div class="hanh-dong"><button class="ca-btn chinh" data-th="doc"' + (anh.length ? "" : " disabled") + ">👁 AI đọc tài sản</button>" + (AP.dang === "th-doc" ? '<span class="dang-cho">AI đang xem ảnh, khoảng 1 phút…</span>' : "") +
      (!anh.length && !F("th.ts.ghi").trim() ? '<button class="ca-btn vien" data-th="bo-ts">' + (ts.bo ? "✓ Đã ghi là chưa có gì" : "Chưa có gì, bỏ qua phần này") + "</button>" : "") + "</div>";
    if (ts.mo_ta) h += '<details class="th-doc" open><summary>AI đọc được từ ảnh</summary><div class="cs-hd">' + esc(ts.mo_ta).replace(/\n/g, "<br>") + "</div></details>";
    return h;
  }
  function thThemAnh(loai, files) {
    var ts = boTH().ts || {}, co = (ts.anh || []).filter(function (a) { return a.loai === loai; }).length, ds = anhLoc(files).slice(0, Math.max(0, 4 - co));
    if (!ds.length) { toast("Mỗi loại tối đa 4 ảnh.", true); return; }
    ds.forEach(function (f) { nenAnh(f, function (url) { guiAnhSp(url, "mmimg_th_").then(function (id) {
      setTH(function (b) { b.ts = b.ts || {}; b.ts.anh = (b.ts.anh || []).concat([{ id: id, loai: loai, ten: f.name }]); delete b.ts.bo; }); veBai();
    }, function (e) { toast(e.message, true); }); }); });
  }
  function layAnh(ids) { // dataURL của các ảnh trên bảng đồng bộ
    var thieu = ids.filter(function (id) { return !SPA[id]; });
    var xong = thieu.length ? api("get?keys=" + thieu.map(encodeURIComponent).join(",")).then(function (j) { (j.items || []).forEach(function (it) { if (it.v) SPA[it.k] = it.v; }); }) : Promise.resolve();
    return xong.then(function () { return ids.map(function (id) { return SPA[id] || ""; }); });
  }
  function thDocAnh() {
    var anh = (boTH().ts || {}).anh || []; if (!anh.length) return;
    AP.dang = "th-doc"; veBai();
    layAnh(anh.map(function (a) { return a.id; })).then(function (urls) {
      var gui = anh.map(function (a, i) { var l = TS_LOAI.filter(function (x) { return x[0] === a.loai; })[0]; return { loai: l ? l[1] : a.loai, b64: urls[i] }; }).filter(function (x) { return x.b64; });
      return fetch("/tisa-coach/api/th/doc-anh", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ anh: gui }) }).then(function (r) { return r.json(); });
    }).then(function (j) {
      AP.dang = "";
      if (!j.ok) { toast(j.error || "AI chưa đọc được ảnh.", true); veBai(); return; }
      setTH(function (b) { b.ts = b.ts || {}; b.ts.mo_ta = j.mo_ta; b.ts.mau = j.mau || []; if (!b.ts.mau.length) delete b.ts.mau; var ds = mauTS(b.ts); if (ds.length && laMauCu(b.chon.mau)) b.chon.mau = { ten: "Bảng màu từ tài sản đang có", vi_sao: "Lấy từ logo, ảnh và ấn phẩm anh/chị đã tải lên ở phần 1.", tu_ts: 1, mau: ds }; });
      toast("AI đã đọc xong tài sản" + (mauTS((boTH().ts || {})).length ? ", bảng màu thương hiệu đã lấy theo màu trong ảnh." : ".") + " Các phần sau sẽ dựa vào đó."); veBai(); veTroLy();
    }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
  }
  // ---- một phần
  function veMotPhan(p, i, sua) {
    var id = p[0], xong = thXong(id), mo = TH_MO === id, ch = chonTH(id);
    var tt = ttTH(id);
    var h = '<div class="the th-phan' + (xong ? " xong" : "") + (mo ? " mo" : "") + '" id="th-' + id + '"><button class="th-dau" data-th="mo:' + id + '"><span class="kh-so">' + (i + 1) + "</span><span class=\"th-ten\">" + p[1] + " " + esc(p[2]) + '</span><span class="kh-tt">' + esc(tt) + '</span><span class="th-mui">' + (mo ? "▲" : "▼") + "</span></button>";
    if (!mo) return h + "</div>";
    h += '<p class="goi-y">' + esc(p[3]) + "</p>";
    if (id === "tai_san") return h + veTaiSan(sua) + "</div>";
    var b = boTH(), gy = (b.gy || {})[id] || [], pa = (b.pa || {})[id] || [];
    if (id === "mau" && ((b.ts || {}).anh || []).length && !(b.ts || {}).mo_ta) h += '<p class="goi-y">💡 Anh/chị đã tải ảnh ở phần 1: bấm <b>AI đọc tài sản</b> ở đó để lấy đúng màu đang dùng làm bảng màu thương hiệu.</p>';
    if (sua) {
      h += '<label class="kh-cau"><span>Mong muốn của anh/chị</span><textarea rows="2" data-f="th.mm.' + id + '" placeholder="' + esc(TH_VD[id] || "") + '">' + esc(F("th.mm." + id)) + "</textarea></label>" +
        '<div class="hanh-dong"><button class="ca-btn vien" data-th="gy:' + id + '">💡 AI gợi ý</button><button class="ca-btn chinh" data-th="lam:' + id + '">✨ ' + (pa.length ? "Làm 5 phương án khác" : "AI làm 5 phương án") + "</button>" +
        (AP.dang === "th-gy-" + id ? '<span class="dang-cho">AI đang nghĩ gợi ý…</span>' : AP.dang === "th-lam-" + id ? '<span class="dang-cho">AI đang làm 5 phương án, khoảng 1 đến 2 phút…</span>' : "") + "</div>";
      if (gy.length) h += '<div class="th-gy"><small>Bấm một gợi ý để đưa vào ô mong muốn, rồi bấm "AI làm 5 phương án":</small>' + gy.map(function (g, j) { return '<button class="th-gy-o" data-th="gyc:' + id + ":" + j + '" title="' + esc(g.chi_tiet || "") + '"><b>' + esc(g.ngan || "") + "</b><small>" + esc(g.chi_tiet || "") + "</small></button>"; }).join("") + "</div>";
    }
    if (pa.length) {
      var ci = (b.ci || {})[id];
      h += '<h4 class="th-h">5 phương án để chọn</h4><div class="th-luoi">' + pa.map(function (o, j) {
        var dang = ch && ci === j;
        return '<div class="th-pa' + (dang ? " chon" : "") + '"><div class="th-pa-dau"><b>' + (j + 1) + ". " + esc(o.ten || "Phương án " + (j + 1)) + "</b>" + (o.vi_sao ? "<small>" + esc(o.vi_sao) + "</small>" : "") + "</div>" +
          '<div class="th-pa-than">' + veTHPA(id, o, j, sua) + "</div>" +
          (sua ? '<div class="th-pa-chan">' + (dang ? '<span class="th-dang">✓ Đang dùng</span>' : '<button class="ca-btn chinh nho" data-th="chon:' + id + ":" + j + '">Chọn phương án này</button>') + "</div>" : "") + "</div>";
      }).join("") + "</div>";
    }
    if (ch) {
      var dangSua = !!TH_SUA[id];
      h += '<div class="th-da"><h4>✅ Đã chọn: ' + esc(ch.ten || "") + (sua ? ' <button class="ai-nho" data-th="sua:' + id + '">' + (dangSua ? "✓ Xong" : "✏️ Sửa tay") + "</button>" : "") + "</h4>" +
        (dangSua ? veSuaTH(id, ch) + (id === "mau" || id === "font" ? '<div data-th-xem="' + id + '">' + veTHPA(id, ch) + "</div>" : "") : veTHPA(id, ch, null, false));
      if (id === "quy_trinh") {
        h += sua ? '<div class="hanh-dong"><button class="ca-btn chinh" data-th="cs">🤖 ' + ((ch.cong_su || []).length ? "Đề xuất lại cộng sự AI" : "AI đề xuất cộng sự làm nội dung") + "</button>" + (AP.dang === "th-cs" ? '<span class="dang-cho">AI đang soạn cộng sự…</span>' : "") + "</div>" : "";
        h += veCongSu(6, (X("c6") || {}).cong_su);
      }
      h += "</div>";
    }
    return h + "</div>";
  }
  function veC6() {
    var sua = suaDuoc(6), b = boTH(), so = TH_PHAN.filter(function (p) { return thXong(p[0]); }).length;
    if (sua && ((b.chon || {}).mau || {}).tu_ts) { var hx = function (ds) { return (ds || []).map(function (m) { return String(m.hex || "").toUpperCase(); }).join(","); };
      if (hx((X("c6") || {}).mau) !== hx(b.chon.mau.mau)) dongBoC6(b); } // màu lấy từ tài sản: ghi vào X("c6") cho các chặng sau dùng
    if (VE_OK === null && sua) { VE_OK = false; fetch("/tisa-coach/api/th/ve-san-sang", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { VE_OK = !!j.san_sang; if (VE_OK && TH_MO === "logo") veBai(); }, function () {}); }
    if (TH_MO === null) { var dau = TH_PHAN.filter(function (p) { return !thXong(p[0]); })[0]; TH_MO = dau ? dau[0] : ""; }
    var h = '<div class="the th-dau-the"><h3>🎨 Bộ nhận diện thương hiệu: ' + so + "/" + TH_PHAN.length + " phần</h3>" +
      '<p class="goi-y">Làm lần lượt từ trên xuống: phần sau dựa vào phần đã chọn ở trên nên càng làm càng khớp. Mỗi phần ghi mong muốn (chưa biết thì bấm <b>AI gợi ý</b>), bấm <b>AI làm 5 phương án</b>, chọn 1 rồi sửa tay nếu cần. Đã có sẵn (logo, màu…) thì tải lên ở phần 1, AI sẽ giữ và phát triển từ đó.</p>' +
      (b.cu ? '<p class="goi-y">Bài làm kiểu cũ của anh/chị đã được đưa vào các phần màu, font, giọng văn, hình ảnh và quy trình. Muốn làm mới phần nào thì mở phần đó và bấm AI làm 5 phương án.</p>' : "") +
      '<div class="th-tien"><i style="width:' + Math.round(so / TH_PHAN.length * 100) + '%"></i></div></div>';
    h += TH_PHAN.map(function (p, i) { return veMotPhan(p, i, sua); }).join("");
    h += veCamNang();
    return h + baiLam(6, sua);
  }
  // ---- cẩm nang thương hiệu (tổng hợp các phần đã chọn, tải về để in PDF hoặc gửi người thiết kế)
  function veCamNang() {
    var so = TH_PHAN.filter(function (p) { return p[0] !== "tai_san" && chonTH(p[0]); }).length;
    return '<div class="the th-cn"><h3>📘 Cẩm nang thương hiệu</h3><p class="goi-y">Gom mọi phần đã chọn thành một trang đẹp: gửi người thiết kế, nhân viên, cộng sự AI; mở rồi bấm In để lưu PDF.' + (so ? "" : " Chọn ít nhất một phần để tạo cẩm nang.") + "</p>" +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-th="cn-xem"' + (so ? "" : " disabled") + '>👁 Xem cẩm nang</button><button class="ca-btn vien" data-th="cn-tai"' + (so ? "" : " disabled") + ">⬇ Tải về (HTML)</button></div></div>";
  }
  function camNangHTML() {
    var b = boTH(), ch = b.chon || {}, f = ch.font || {}, m = (ch.mau || {}).mau || [], ts = b.ts || {};
    var chinh = mauVai(m, "chinh", hexOk((m[0] || {}).hex)), ten = (F("th.ts.ghi").match(/tên thương hiệu[:\s]+([^,\n.]+)/i) || [])[1] || CFG.ten || "Thương hiệu";
    var anhId = [ch.logo && ch.logo.anh].concat((ts.anh || []).filter(function (a) { return a.loai === "logo" || a.loai === "nguoi"; }).map(function (a) { return a.id; })).filter(Boolean);
    return layAnh(anhId).then(function () {
      var fnt = [f.tieu_de, f.noi_dung].filter(function (x) { return /^[A-Za-z0-9 ]{2,40}$/.test(x || ""); });
      var css = "body{margin:0;background:#f6f5fb;color:#222;" + (f.noi_dung ? "font-family:'" + f.noi_dung + "',sans-serif;" : "font-family:sans-serif;") + "}main{max-width:880px;margin:0 auto;padding:32px 20px 60px}" +
        "h1,h2{" + (f.tieu_de ? "font-family:'" + f.tieu_de + "',serif;" : "") + "}h1{font-size:40px;margin:0}h2{color:" + chinh + ";border-bottom:2px solid " + chinh + ";padding-bottom:6px;margin-top:36px}" +
        ".bia{background:" + chinh + ";color:#fff;border-radius:18px;padding:36px 28px}.bia p{font-size:20px;margin:10px 0 0}.mau{display:flex;flex-wrap:wrap;gap:12px}.mau div{width:150px}.mau i{display:block;height:80px;border-radius:12px;border:1px solid #0002}" +
        "small{color:#666}.k{background:#fff;border-radius:12px;padding:14px 18px;margin:10px 0;box-shadow:0 1px 3px #0001}.anh{display:flex;gap:12px;flex-wrap:wrap}.anh img{max-height:160px;border-radius:10px;background:#fff;padding:6px}" +
        "table{border-collapse:collapse;width:100%}td{border-bottom:1px solid #eee;padding:6px;vertical-align:top}@media print{body{background:#fff}.k{box-shadow:none;border:1px solid #ddd}}";
      var muc = function (nhan, v) { return v == null || v === "" || (Array.isArray(v) && !v.length) ? "" : "<p><b>" + esc(nhan) + ":</b> " + (Array.isArray(v) ? esc(v.map(function (x) { return typeof x === "object" ? phang(x, 1) : x; }).join("; ")) : esc(typeof v === "object" ? phang(v, 1) : v)) + "</p>"; };
      var phan = function (p) { var o = ch[p[0]], mm = F("th.mm." + p[0]).trim(); if (!o) return mm ? "<h2>" + esc(p[2]) + '</h2><div class="k">' + muc("Mong muốn", mm) + "</div>" : ""; return "<h2>" + esc(p[2]) + '</h2><div class="k">' + Object.keys(o).filter(function (k) { return ["ten", "vi_sao", "cong_su", "anh", "mau"].indexOf(k) < 0 && !/^prompt/.test(k); }).map(function (k) { return muc(TH_KHOA[k] || k, o[k]); }).join("") + "</div>"; };
      var anh = anhId.filter(function (id) { return SPA[id]; }).map(function (id) { return '<img src="' + SPA[id] + '" alt="">'; }).join("");
      var html = '<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cẩm nang thương hiệu ' + esc(ten) + "</title>" +
        (fnt.length ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?' + fnt.map(function (x) { return "family=" + x.replace(/ /g, "+") + ":wght@400;700"; }).join("&") + '&display=swap">' : "") + "<style>" + css + "</style></head><body><main>" +
        '<div class="bia"><small style="color:#fffc">CẨM NANG THƯƠNG HIỆU</small><h1>' + esc(ten) + "</h1>" + ((ch.thong_diep || {}).khau_hieu ? "<p>“" + esc(ch.thong_diep.khau_hieu) + "”</p>" : "") + "</div>" +
        (anh ? '<h2>Logo và hình ảnh đại diện</h2><div class="anh">' + anh + "</div>" : "") +
        (m.length ? "<h2>Bảng màu</h2><div class=\"mau\">" + m.map(function (x) { var hx = hexOk(x.hex); return "<div><i style=\"background:" + hx + '"></i><b>' + esc(x.ten || "") + "</b><br><small>" + esc(hx) + (VAI_MAU[x.vai_tro] ? " · " + VAI_MAU[x.vai_tro] : "") + "<br>" + esc(x.dung || "") + "</small></div>"; }).join("") + "</div>" + ((ch.mau || {}).ty_le ? "<p><small>Tỷ lệ dùng: " + esc(ch.mau.ty_le) + "</small></p>" : "") : "") +
        (f.tieu_de ? '<h2>Font chữ</h2><div class="k"><p style="font-family:\'' + esc(f.tieu_de) + '\';font-size:28px;margin:0">' + esc(f.tieu_de) + ": Tiêu đề tiếng Việt</p><p style=\"font-family:'" + esc(f.noi_dung || "") + "'\">" + esc(f.noi_dung || "") + ": Chữ nội dung, đọc dễ trên điện thoại. Đặt lịch ngay hôm nay.</p>" + muc("Cách dùng", f.dung) + "</div>" : "") +
        TH_PHAN.filter(function (p) { return ["tai_san", "mau", "font"].indexOf(p[0]) < 0; }).map(phan).join("") +
        '<p style="margin-top:40px"><small>Tạo từ Coach 1:1 trên TISA BOT, ' + new Date().toLocaleDateString("vi-VN") + ".</small></p></main></body></html>";
      return { ten: ten, html: html };
    });
  }
  function viecTH(v, nut) {
    var a = v.split(":"), loai = a[0], p = a[1];
    if (loai === "mo") { TH_MO = TH_MO === p ? "" : p; veBai(); setTimeout(function () { var e = $("th-" + p); if (e && TH_MO === p) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); return; }
    if (loai === "sua") { TH_SUA[p] = !TH_SUA[p]; veBai(); return; }
    if (loai === "cn-xem" || loai === "cn-tai") {
      camNangHTML().then(function (r) {
        if (loai === "cn-tai") { taiFile("cam-nang-thuong-hieu.html", r.html, "text/html;charset=utf-8"); return; }
        var w = window.open("", "_blank"); if (!w) { toast("Trình duyệt chặn cửa sổ mới, dùng nút Tải về.", true); return; }
        w.document.open(); w.document.write(r.html); w.document.close();
      }); return;
    }
    if (!suaDuoc(6)) return;
    if (loai === "doc") { thDocAnh(); return; }
    if (loai === "bo-ts") { setTH(function (b) { b.ts = b.ts || {}; b.ts.bo = b.ts.bo ? undefined : 1; }); var sau = TH_PHAN[1]; if ((boTH().ts || {}).bo) TH_MO = sau[0]; veBai(); return; }
    if (loai === "xoa-anh") { var id = v.slice(8); setTH(function (b) { b.ts.anh = (b.ts.anh || []).filter(function (x) { return x.id !== id; }); }); veBai(); return; }
    if (loai === "gyc") {
      var g = (((boTH().gy || {})[p]) || [])[+a[2]]; if (!g) return;
      var cu = F("th.mm." + p).trim(), moi = cu && cu.indexOf(g.chi_tiet) < 0 ? cu + "\n" + g.chi_tiet : g.chi_tiet || cu;
      datF("th.mm." + p, moi); var o = document.querySelector('[data-f="th.mm.' + p + '"]'); if (o) o.value = moi; toast("Đã thêm vào ô mong muốn. Bấm AI làm 5 phương án."); return;
    }
    if (loai === "chon") {
      var j = +a[2], pa = ((boTH().pa || {})[p] || [])[j]; if (!pa) return;
      setTH(function (b) { var cs = (b.chon[p] || {}).cong_su; b.chon[p] = JSON.parse(JSON.stringify(pa)); if (cs && !b.chon[p].cong_su) b.chon[p].cong_su = cs; b.ci = b.ci || {}; b.ci[p] = j; });
      var k = TH_PHAN.map(function (x) { return x[0]; }).indexOf(p), tiep = TH_PHAN.slice(k + 1).filter(function (x) { return !thXong(x[0]); })[0];
      toast("Đã chọn " + (pa.ten || "phương án " + (j + 1)) + "." + (tiep ? " Sang phần " + tiep[2] + "." : ""));
      if (tiep && p !== "quy_trinh") TH_MO = tiep[0];
      veBai(); veTroLy(); if (TH_MO) setTimeout(function () { var e = $("th-" + TH_MO); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80); return;
    }
    if (loai === "ve") { thVe(+p); return; }
    if (loai === "gy" || loai === "lam" || loai === "cs") {
      var kieu = loai === "gy" ? "th_goi_y" : loai === "lam" ? "th_lam" : "th_cong_su", ma = loai === "cs" ? "th-cs" : "th-" + loai + "-" + p;
      if (AP.dang) { toast("AI đang làm việc khác, chờ chút nhé.", true); return; }
      AP.dang = ma; veBai();
      fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
        body: JSON.stringify({ kieu: kieu, phan: p || "quy_trinh", mong_muon: F("th.mm." + (p || "quy_trinh")), ho_so: hoSo(kieu), chang: 6 }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          AP.dang = "";
          if (!j.ok) { toast(j.error || "AI chưa làm được, thử lại.", true); veBai(); return; }
          var k = j.ket_qua || {};
          if (kieu === "th_goi_y") setTH(function (b) { b.gy = b.gy || {}; b.gy[p] = k.goi_y || []; });
          else if (kieu === "th_lam") { if (!(k.phuong_an || []).length) { toast("AI trả kết quả trống, bấm làm lại giúp em.", true); veBai(); return; } setTH(function (b) { b.pa = b.pa || {}; b.pa[p] = k.phuong_an; b.ci = b.ci || {}; delete b.ci[p]; }); }
          else setTH(function (b) { if (b.chon.quy_trinh) b.chon.quy_trinh.cong_su = k.cong_su || []; });
          toast(kieu === "th_lam" ? "Xong 5 phương án. Xem và chọn 1." : "Xong."); veBai(); veTroLy();
        }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
      return;
    }
  }
  function thVe(j) {
    var o = (((boTH().pa || {}).logo) || [])[j]; if (!o) return;
    if (AP.dang) { toast("AI đang làm việc khác, chờ chút nhé.", true); return; }
    var m = ((chonTH("mau") || {}).mau || []).map(function (x) { return x.hex; }).filter(Boolean).join(", ");
    var pr = (o.prompt_ve || ("Flat vector logo. Symbol: " + (o.bieu_tuong || "") + ". Lettering: " + (o.kieu_chu || ""))) + (m ? ". Brand colors: " + m : "") + ". Clean white background, centered, no mockup, no extra text.";
    AP.dang = "th-ve-" + j; veBai();
    fetch("/tisa-coach/api/th/ve-anh", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt: pr }) }).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) { AP.dang = ""; toast(r.error || "Chưa vẽ được.", true); veBai(); return; }
      nenDataUrl(r.anh, function (url) {
        guiAnhSp(url, "mmimg_th_").then(function (id) {
          AP.dang = "";
          setTH(function (b) { if (((b.pa || {}).logo || [])[j]) b.pa.logo[j].anh = id; if (b.chon.logo && (b.ci || {}).logo === j) b.chon.logo.anh = id; });
          toast("Đã vẽ xong bản thử."); veBai();
        }, function (e) { AP.dang = ""; toast(e.message, true); veBai(); });
      });
    }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
  }
  function nenDataUrl(src, cb) {
    var img = new Image();
    img.onload = function () { var k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", 0.86)); };
    img.onerror = function () { cb(src); };
    img.src = src;
  }
  function bangBuoc(a) { return (a || []).length ? '<table class="ct">' + a.map(function (b, i) { return "<tr><td>" + (i + 1) + ". " + esc(String(b.buoc || "").replace(/^\s*\d+[.)]\s*/, "")) + "</td><td>" + esc(b.ai_lam || "") + "</td><td>" + esc(b.ghi_chu || "") + "</td></tr>"; }).join("") + "</table>" : ""; }
  function veC7() {
    if (window.CoachTrang) return CoachTrang.ve(suaDuoc(7)) + baiLam(7, suaDuoc(7)); // V4.06: bộ trang nhiều trang (coach-trang.js)
    var sua = suaDuoc(7), k = X("c7"), html = X("c7_html");
    var h = '<div class="the"><h3>1. Kế hoạch leadpage</h3><p class="goi-y">AI chọn tặng quà đổi thông tin hay bán thẳng theo phễu và khách hàng, viết sẵn tiêu đề, các khối, form, nút bấm.</p>' + nutAI(7, "AI lên kế hoạch leadpage", "Làm lại kế hoạch");
    if (k) h += '<div class="cd">' + chip(k.kieu === "ban" ? "Bán thẳng" : "Tặng quà đổi thông tin", "xanh") + "<p>" + esc(k.vi_sao || "") + "</p>" + (k.qua ? "<p><b>Quà / ưu đãi:</b> " + esc(k.qua) + "</p>" : "") +
      '<div class="lp-dau"><b>' + esc(k.tieu_de || "") + "</b><small>" + esc(k.phu_de || "") + "</small></div>" +
      (k.khoi || []).map(function (x) { return '<div class="tuyen-o" style="margin-bottom:8px"><b>' + esc(x.ten) + "</b><small>" + esc(x.noi_dung || "") + "</small></div>"; }).join("") +
      "<p><b>Form:</b> " + esc((k.form || []).join(", ")) + " · <b>Nút:</b> " + esc(k.cta || "") + "</p>" + (k.chi_so ? "<p><b>Đo:</b> " + esc(k.chi_so) + "</p>" : "") + (k.sau_khi_dang_ky ? "<p><b>Sau khi đăng ký:</b> " + esc(k.sau_khi_dang_ky) + "</p>" : "") + "</div>";
    h += "</div>";
    h += '<div class="the"><h3>2. Dựng trang</h3><p class="goi-y">AI viết trọn trang theo kế hoạch và bộ nhận diện chặng 6. Xem trước ngay, tải file về để đưa lên mạng.</p>' +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="html-7"' + (sua && k ? "" : " disabled") + ">🛠 " + (html ? "Dựng lại trang" : "AI dựng trang") + "</button>" + (AP.dang === "html-7" ? '<span class="dang-cho">AI đang viết trang, khoảng 1 đến 2 phút…</span>' : "") +
      (html ? '<button class="ca-btn vien" data-c45="tai-7">⬇ Tải file HTML</button>' : "") + "</div>" + (!k ? '<p class="goi-y">Lên kế hoạch ở bước 1 trước.</p>' : "") +
      (html ? '<div class="lp-khung"><iframe id="lp-xem" sandbox="" title="Xem trước leadpage"></iframe></div>' +
        '<p class="goi-y">Đưa lên mạng: mở <b>Hỏi nhanh</b> trong TISA BOT, gửi file vừa tải và nhắn "đưa trang này lên mạng bằng Vercel". Form đang để trống chỗ nhận dữ liệu, nhờ TISA BOT nối với Google Sheets hoặc Zalo khi đưa lên.</p>' : "") +
      veDangWeb(sua) +
      '<label style="font-weight:600;font-size:13.5px;display:block;margin-top:8px">Link trang sau khi đưa lên mạng</label><input data-f="c7.link" value="' + esc(F("c7.link")) + '" placeholder="https://…" style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:8px 10px"' + (sua ? "" : " disabled") + "></div>";
    return h + baiLam(7, sua);
  }
  function veC8() {
    var k = X("c8"), h = '<div class="the"><h3>1. Hệ thống CRM và chăm sóc khách</h3><p class="goi-y">AI thiết kế bảng lưu khách, nhóm khách, kịch bản Zalo nhắc 3 lần, kịch bản bán thêm, câu trả lời tự động cho chatbot, và cộng sự AI trực khách.</p>' +
      nutAI(8, "AI thiết kế CRM và kịch bản", "Làm lại");
    if (k) {
      h += '<div class="cd"><h4>📇 Bảng khách hàng <button class="ai-nho" data-c45="csv-8">⬇ Tải bảng (mở bằng Excel, Google Sheets)</button></h4><table class="ct">' + (k.cot || []).map(function (c) { return "<tr><td><b>" + esc(c.ten) + "</b></td><td>" + esc(c.vi_du || "") + "</td></tr>"; }).join("") + "</table>" +
        "<h4>👥 Nhóm khách</h4>" + ((k.nhom || []).length ? '<table class="ct">' + k.nhom.map(function (x) { return "<tr><td><b>" + esc(x.ten) + "</b></td><td>" + esc(x.dieu_kien || "") + "</td><td>" + esc(x.cach_cham || "") + "</td></tr>"; }).join("") + "</table>" : "") +
        "<h4>💬 Kịch bản Zalo nhắc 3 lần</h4>" + (k.zalo || []).map(function (z) { return '<div class="tin"><b>' + esc(z.lan) + nutChep(z.tin) + "</b><div>" + esc(z.tin).replace(/\n/g, "<br>") + "</div></div>"; }).join("") +
        "<h4>🛍 Bán thêm cho khách cũ</h4>" + (k.ban_them || []).map(function (z) { return '<div class="tin"><b>' + esc(z.khi) + nutChep(z.tin) + "</b><div>" + esc(z.tin).replace(/\n/g, "<br>") + "</div></div>"; }).join("") +
        "<h4>🤖 Câu trả lời tự động cho chatbot</h4>" + ((k.chatbot || []).length ? '<table class="ct">' + k.chatbot.map(function (x) { return "<tr><td><b>" + esc(x.hoi) + "</b></td><td>" + esc(x.tra_loi) + "</td></tr>"; }).join("") + "</table>" : "") +
        '<p class="goi-y">Muốn chatbot trả lời thật trên Fanpage, Zalo: vào mục <b>Chatbot</b> của TISA BOT, dán các câu trên vào phần kiến thức.</p>' +
        ((k.phan_viec || []).length ? "<h4>🧭 Phân việc</h4>" + ul(k.phan_viec.map(function (x) { return x.ai + ": " + x.viec; })) : "") + ((k.chi_so || []).length ? "<h4>📊 Chỉ số</h4>" + ul(k.chi_so) : "") +
        veCongSu(8, k.cong_su) + "</div>";
    }
    return h + "</div>" + veKhachWeb() + baiLam(8, suaDuoc(8));
  }
  function veC9() {
    var k = X("c9"), o = TC.tinh(vaoTC()), pr = TC.pheu(o, vaoPheu()), H = TC.hienTien;
    var h = (window.CoachQC ? CoachQC.veSanSang(suaDuoc(9)) : "") + '<div class="the"><h3>1. Ngưỡng tắt, giữ, tăng (tính theo bảng tài chính)</h3>' + (o.cpa_hoa_von ? '<div class="nguong"><div class="do"><b>Tắt</b>chi phí ra 1 đơn trên ' + H(o.cpa_hoa_von) + " (mức tối đa: đơn nào cũng lỗ)</div>" +
      '<div class="vang"><b>Giữ, theo dõi</b>từ ' + H(o.cpa_hoa_von * 0.6) + " đến " + H(o.cpa_hoa_von * 0.8) + "</div>" + '<div class="xanh"><b>Tăng 20% ngân sách</b>dưới ' + H(o.cpa_hoa_von * 0.6) + " liên tục 3 ngày</div></div>" +
      (!pr.thieu ? '<p class="goi-y">Phễu chặng 7: ' + TC.hienSo(pr.donP) + " đơn từ quảng cáo mỗi tháng, ngân sách " + H(pr.ns_ngay) + "/ngày, chi phí ra 1 đơn dự kiến " + H(pr.cpa) + ".</p>" : "") : '<p class="goi-y">Làm xong chặng 5 để có mức quảng cáo tối đa mỗi đơn.</p>') + "</div>";
    h += '<div class="the"><h3>2. Kế hoạch chiến dịch</h3><p class="goi-y">AI lên chiến dịch khớp phễu: mục tiêu, ngân sách, nhóm quảng cáo, tệp khách, 3 mẫu quảng cáo viết sẵn, lịch xem số và danh sách kiểm tra trước khi bật. Quảng cáo thật chỉ bật khi anh/chị tự duyệt.</p>' + nutAI(9, "AI lên kế hoạch quảng cáo", "Làm lại kế hoạch");
    if (k) h += '<div class="cd"><p><b>Mục tiêu:</b> ' + esc(k.muc_tieu || "") + " · <b>Nền tảng:</b> " + esc(k.nen_tang || "") + (k.ngan_sach_ngay ? " · <b>Ngân sách:</b> " + H(+k.ngan_sach_ngay) + "/ngày" : "") + "</p>" +
      ((k.cau_truc || []).length ? '<table class="ct">' + k.cau_truc.map(function (x) { return "<tr><td><b>" + esc(x.nhom) + "</b></td><td>" + esc(x.tep || "") + "</td><td>" + esc(x.ngan_sach || "") + "</td></tr>"; }).join("") + "</table>" : "") +
      "<h4>📝 Mẫu quảng cáo</h4>" + (k.mau_qc || []).map(function (m) { return '<div class="tin"><b>' + esc(m.tieu_de) + nutChep(m.tieu_de + "\n\n" + m.noi_dung) + "</b><div>" + esc(m.noi_dung || "").replace(/\n/g, "<br>") + "</div><small>Hình: " + esc(m.hinh || "") + " · Nút: " + esc(m.cta || "") + "</small></div>"; }).join("") +
      (k.nguong ? "<h4>🚦 Ngưỡng theo AI</h4>" + ul(["Tắt: " + (k.nguong.tat || ""), "Giữ: " + (k.nguong.giu || ""), "Tăng: " + (k.nguong.tang || "")]) : "") +
      (k.lich_xem ? "<h4>🗓 Lịch xem số</h4><p>" + esc(k.lich_xem) + "</p>" : "") + ((k.kiem_tra || []).length ? "<h4>✅ Kiểm tra trước khi bật</h4>" + ul(k.kiem_tra) : "") +
      '<p class="goi-y">Muốn TISA BOT lên chiến dịch thật (để ở trạng thái tạm dừng chờ duyệt): mở mục <b>Quảng Cáo</b> hoặc nhắn Hỏi nhanh "lên camp theo kế hoạch chặng 11".</p>' + veCongSu(9, k.cong_su) + "</div>";
    return h + "</div>" + (window.CoachQC ? CoachQC.veC11(suaDuoc(9)) : "") + baiLam(9, suaDuoc(9));
  }
  // Tạo cộng sự trong Đội Quân AI: trang Coach cùng địa chỉ với TISA BOT của học viên, gọi thẳng POST /agents như trang Đội ngũ.
  // Chỉ chủ máy (đăng nhập TISA BOT) tạo được; cộng sự mang sẵn bản hướng dẫn + bối cảnh doanh nghiệp từ lộ trình.
  function timCongSu(key) { var p = key.split(":"), k = X(AI_CHANG[+p[0]][1]) || {}; return (k.cong_su || [])[+p[1]]; }
  function taoCongSu(key, nut, lan) {
    var c = timCongSu(key); if (!c) return;
    var boiCanh = hoSo("cong_su"); if (boiCanh.length > 9000) boiCanh = boiCanh.slice(0, 9000) + "…";
    var fd = new FormData(), ten = lan ? c.ten + " (Coach)" : c.ten;
    fd.append("name", ten); fd.append("role", c.vai_tro || ""); fd.append("slug", ""); fd.append("brain", "brain"); fd.append("skills", "");
    fd.append("prompt", (c.huong_dan || c.vai_tro || "") + "\n\n## Việc giao\n" + (c.viec || "") + "\n\n## Bối cảnh doanh nghiệp (lấy từ lộ trình Coach 1:1, cập nhật bằng cách tạo lại)\n" + boiCanh);
    fd.append("tags", JSON.stringify(["Đội Quân AI", "Coach 1:1"])); fd.append("reasoning", "medium");
    nut.disabled = true;
    fetch("/agents", { method: "POST", credentials: "same-origin", body: fd }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._st = r.status; return j; }); }).then(function (j) {
      nut.disabled = false;
      if (j._st === 409 && !lan) return taoCongSu(key, nut, 1);
      if (j._st === 401 || j._st === 403) { toast("Chỉ chủ máy (đã đăng nhập TISA BOT) mới tạo được cộng sự.", true); return; }
      if (!j.ok) { toast(j.error || j.detail || "Chưa tạo được cộng sự.", true); return; }
      var da = Object.assign({}, X("cong_su") || {}); da[key] = { slug: j.slug, ten: ten, luc: bayGio() }; datX("cong_su", da);
      toast("Đã tạo cộng sự " + ten + " trong Đội Quân AI."); veBai();
    }, function () { nut.disabled = false; toast("Mất kết nối.", true); });
  }
  function moCongSu(slug) {
    // V4.09: Coach nằm trong khung phủ lên giao diện chính; trước đây cộng sự mở ở trang Cộng sự PHÍA SAU khung nên
    // học viên tưởng nút không chạy. Giờ đóng khung trước rồi mới mở cộng sự.
    try {
      var tp = window.top;
      if (tp && tp !== window && tp.TISAOpenCongSu) {
        if (tp.TISADoiQuan && tp.TISADoiQuan.dong) tp.TISADoiQuan.dong();
        if (tp.TISAOpenCongSu("agent:" + slug) !== false) return;
      }
    } catch (e) { /* khác khung */ }
    window.open("/#cs=" + encodeURIComponent("agent:" + slug), "_blank");
  }
  // ------------------------------------------------------------------ chặng 10: tư vấn và chốt sale (V3.94)
  var SUA_TV = false, MAU_THEM = { quy_trinh: { buoc: "Bước mới", muc_tieu: "", mau: [""], luu_y: "" }, tu_choi: { cau: "", y_nghia: "", tra_loi: "", cau_chot: "" },
    ky_thuat_chot: { ten: "", khi: "", mau: "" }, ban_them: { khi: "", mau: "" }, sau_ban: { moc: "", tin: "" }, chatbot: { hoi: "", tra_loi: "" } };
  function tvDuong(o, duong) { var a = duong.split("."), cha = o; for (var i = 0; i < a.length - 1; i++) { if (cha[a[i]] == null) cha[a[i]] = /^\d+$/.test(a[i + 1]) ? [] : {}; cha = cha[a[i]]; } return { cha: cha, k: a[a.length - 1] }; }
  function tvBan() { return JSON.parse(JSON.stringify(X("c_tv") || {})); }
  var tvHen = null;
  function tvGo(el) {
    var k = tvBan(), d = tvDuong(k, el.dataset.tv); d.cha[d.k] = el.innerText.replace(/\n{3,}/g, "\n\n").trim();
    D.hs_main.x = D.hs_main.x || {}; D.hs_main.x.c_tv = k; clearTimeout(tvHen); tvHen = setTimeout(function () { datX("c_tv", X("c_tv")); }, 600);
  }
  function tvSua(b) {
    if (b.dataset.tvSua) { SUA_TV = !SUA_TV; if (!SUA_TV) { clearTimeout(tvHen); datX("c_tv", X("c_tv")); toast("Đã lưu kịch bản của anh/chị."); } veBai(); return true; }
    if (b.dataset.tvThem) { var k = tvBan(), d = tvDuong(k, b.dataset.tvThem + ".x"), ds = d.cha, ten = b.dataset.tvThem.split(".").pop();
      ds.push(MAU_THEM[ten] ? JSON.parse(JSON.stringify(MAU_THEM[ten])) : ""); datX("c_tv", k); veBai(); return true; }
    if (b.dataset.tvXoa) { var k2 = tvBan(), d2 = tvDuong(k2, b.dataset.tvXoa); if (Array.isArray(d2.cha)) d2.cha.splice(+d2.k, 1); else delete d2.cha[d2.k]; datX("c_tv", k2); veBai(); return true; }
    if (b.dataset.tvAi) {
      var yc = (($("tv-yc") || {}).value || "").trim(); if (!yc) { toast("Gõ điều muốn AI chỉnh trước.", true); return true; }
      AP.dang = "ai-tv"; veBai();
      fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: "tu_van", ho_so: hoSo("tu_van"), chang: 10,
        cau_hoi: "CHỈNH LẠI kịch bản hiện có theo yêu cầu của học viên, giữ nguyên những phần không được nhắc tới. Yêu cầu: " + yc + "\nKỊCH BẢN HIỆN CÓ: " + JSON.stringify(X("c_tv")).slice(0, 12000) }) })
        .then(function (r) { return r.json(); }).then(function (j) { AP.dang = ""; if (!j.ok || !j.ket_qua) { toast(j.error || "AI chưa chỉnh được.", true); veBai(); return; } datX("c_tv", j.ket_qua); toast("AI đã chỉnh theo ý anh/chị."); veBai(); },
          function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
      return true;
    }
    return false;
  }
  function veCTuVan() {
    var sua = suaDuoc(10), k = X("c_tv"), o = TC.tinh(vaoTC()), S = TC.hienSo, P = TC.hienPt;
    var h = "";
    if (o.sp_can) {
      var nhan = ["Như hiện tại", "Nếu chốt giỏi hơn 5%", "Nếu chốt giỏi hơn 10%"];
      var dong = [o.chot, o.chot + 5, o.chot + 10].map(function (c, i) { var kh = Math.ceil(o.don_can / (c / 100)); return "<tr><td><b>Chốt " + TC.chu1(c) + "%</b><br><small>" + nhan[i] + "</small></td><td>" + S(kh) + " khách hỏi mỗi tháng</td><td>" + S(Math.ceil(kh / (o.ngay || 30))) + " khách hỏi mỗi ngày</td></tr>"; }).join("");
      h += '<div class="the"><h3>1. Tỷ lệ chốt quyết định bao nhiêu khách cần kéo về</h3><p class="goi-y">Phần này máy tự tính, không cần điền. Số lấy từ chặng ' + SO(3) + " (Mục tiêu tài chính): cần bán <b>" + S(o.don_can) + " đơn mỗi tháng</b>, tỷ lệ chốt hiện tại <b>" + TC.chu1(o.chot) + "%</b> (cứ 100 người hỏi có " + TC.chu1(o.chot) + " người mua, điền ở bước 4). " +
        "Cách tính: số đơn cần ÷ tỷ lệ chốt = số khách hỏi cần. Tư vấn giỏi hơn thì cần ít khách hỏi hơn, đỡ tiền quảng cáo và công làm nội dung:</p>" +
        '<table class="ct">' + dong + "</table>" + (sua ? '<p class="goi-y" style="margin:8px 0 0">Muốn đổi số đơn hoặc tỷ lệ chốt: <button class="ai-nho" data-chang-di="3">Mở chặng ' + SO(3) + " Mục tiêu tài chính</button></p>" : "") + "</div>";
    }
    h += '<div class="the"><h3>2. Kịch bản tư vấn và chốt sale</h3><p class="goi-y">AI đọc chân dung khách hàng (nỗi đau, lý do chần chừ, câu hay hỏi), giá, leadpage và CRM để viết quy trình từ lúc khách nhắn tới lúc chốt, tin mẫu từng bước, bộ xử lý từ chối, cách chốt, bán thêm, chăm sau bán và câu trả lời cho chatbot.</p>' +
      nutAI(10, "AI viết kịch bản tư vấn và chốt sale", "Viết lại kịch bản") +
      (!k && !theXong(10, khung(10).the[0]) ? '<p class="goi-y">💡 Trả lời thẻ <b>Thực tế tư vấn hiện tại</b> ở trên trước để AI chỉ đúng chỗ đang rơi khách và viết sát cách anh/chị bán.</p>' : "");
    if (k && ((k.chan_doan || []).length || (k.ap_dung_7_ngay || []).length)) h += '<div class="tv-cd">' +
      ((k.chan_doan || []).length ? '<h4>🩺 Chỗ đang rơi khách và cách sửa</h4><div class="ut-cuon"><table class="tk-bang tv-bang"><tr><th>Đang làm</th><th>Vì sao mất khách</th><th>Sửa thành</th></tr>' + k.chan_doan.map(function (x) {
        return "<tr><td>" + esc(x.dang_lam || "") + "</td><td>" + esc(x.van_de || "") + "</td><td><b>" + esc(x.sua || "") + "</b></td></tr>"; }).join("") + "</table></div>" : "") +
      ((k.ap_dung_7_ngay || []).length ? '<h4>🗓 Áp dụng trong 7 ngày</h4><ol class="tv-7">' + k.ap_dung_7_ngay.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol>" : "") + "</div>";
    if (k) {
      var ed = SUA_TV && sua;
      // e(): ô chữ; khi đang "Chỉnh sửa" thì thành ô gõ trực tiếp, lưu vào đúng chỗ trong kịch bản.
      var e = function (duong, t, cls) {
        if (!ed) return '<span class="' + (cls || "") + '">' + esc(t || "").replace(/\n/g, "<br>") + "</span>";
        return '<div class="sua-o ' + (cls || "") + '" contenteditable="true" data-tv="' + duong + '">' + esc(t || "").replace(/\n/g, "<br>") + "</div>";
      };
      var xoa = function (duong) { return ed ? ' <button class="ai-nho tv-xoa" data-tv-xoa="' + duong + '" title="Xóa">×</button>' : ""; };
      var them = function (duong, nhan) { return ed ? '<button class="ai-nho tv-them" data-tv-them="' + duong + '">+ ' + nhan + "</button>" : ""; };
      var chep = function (t) { return ed ? "" : nutChep(t || "") + (sua ? ' <button class="ai-nho" data-tv-sua="1" title="Sửa câu này">✏️ Sửa</button>' : ""); };
      h += '<div class="cd"><div class="tv-thanh"><div class="hanh-dong" style="margin-bottom:8px">' + (sua ? '<button class="ca-btn ' + (ed ? "xanh" : "vien") + '" data-tv-sua="1">' + (ed ? "✓ Xong, lưu lại" : "✏️ Chỉnh sửa theo ý mình") + "</button>" : "") +
        (ed ? '<span class="goi-y" style="margin:0">Bấm vào chữ để sửa, tự lưu khi gõ. Dùng + để thêm, × để xóa.</span>' : "") + "</div>" +
        (sua && !ed ? '<div class="tv-yc"><input id="tv-yc" placeholder="Muốn AI chỉnh gì? Ví dụ: giọng thân mật hơn, thêm câu chốt khi khách hỏi ship, bỏ phần bán thêm…"><button class="ca-btn chinh" data-tv-ai="1">✨ AI chỉnh theo ý mình</button>' + (AP.dang === "ai-tv" ? '<span class="dang-cho">AI đang chỉnh…</span>' : "") + "</div>" : "") + "</div>" +
        "<h4>🧭 Quy trình tư vấn</h4>" + (k.quy_trinh || []).map(function (b, i) {
          return '<div class="tin"><b>' + (i + 1) + ". " + e("quy_trinh." + i + ".buoc", b.buoc) + xoa("quy_trinh." + i) + "</b>" + (b.muc_tieu || ed ? "<small>Mục tiêu: " + e("quy_trinh." + i + ".muc_tieu", b.muc_tieu) + "</small>" : "") +
            (b.mau || []).map(function (m, x) { return '<div class="tv-mau">' + e("quy_trinh." + i + ".mau." + x, m) + chep(m) + xoa("quy_trinh." + i + ".mau." + x) + "</div>"; }).join("") + them("quy_trinh." + i + ".mau", "tin mẫu") +
            (b.luu_y || ed ? "<small>Lưu ý: " + e("quy_trinh." + i + ".luu_y", b.luu_y) + "</small>" : "") + "</div>";
        }).join("") + them("quy_trinh", "bước tư vấn") +
        ((k.cau_hoi_nhu_cau || []).length || ed ? "<h4>❓ Câu hỏi khai thác nhu cầu</h4><ul>" + (k.cau_hoi_nhu_cau || []).map(function (q, x) { return "<li>" + e("cau_hoi_nhu_cau." + x, q) + xoa("cau_hoi_nhu_cau." + x) + "</li>"; }).join("") + "</ul>" + them("cau_hoi_nhu_cau", "câu hỏi") : "") +
        ((k.tu_choi || []).length || ed ? "<h4>🛡 Xử lý từ chối</h4>" + (k.tu_choi || []).map(function (t, x) {
          return '<div class="tin"><b>Khách: “' + e("tu_choi." + x + ".cau", t.cau) + "”" + xoa("tu_choi." + x) + "</b>" + (t.y_nghia || ed ? "<small>Thực ra khách lo: " + e("tu_choi." + x + ".y_nghia", t.y_nghia) + "</small>" : "") +
            '<div class="tv-mau">' + e("tu_choi." + x + ".tra_loi", t.tra_loi) + chep(t.tra_loi) + "</div>" + (t.cau_chot || ed ? '<div class="tv-mau chot">Chốt: ' + e("tu_choi." + x + ".cau_chot", t.cau_chot) + chep(t.cau_chot) + "</div>" : "") + "</div>";
        }).join("") + them("tu_choi", "lời từ chối") : "") +
        ((k.ky_thuat_chot || []).length || ed ? "<h4>🎯 Cách chốt đơn</h4>" + (k.ky_thuat_chot || []).map(function (t, x) { return '<div class="tin"><b>' + e("ky_thuat_chot." + x + ".ten", t.ten) + xoa("ky_thuat_chot." + x) + "</b><small>Dùng khi: " + e("ky_thuat_chot." + x + ".khi", t.khi) + '</small><div class="tv-mau">' + e("ky_thuat_chot." + x + ".mau", t.mau) + chep(t.mau) + "</div></div>"; }).join("") + them("ky_thuat_chot", "cách chốt") : "") +
        ((k.ban_them || []).length || ed ? "<h4>🛍 Bán thêm</h4>" + (k.ban_them || []).map(function (t, x) { return '<div class="tin"><b>' + e("ban_them." + x + ".khi", t.khi) + xoa("ban_them." + x) + '</b><div class="tv-mau">' + e("ban_them." + x + ".mau", t.mau) + chep(t.mau) + "</div></div>"; }).join("") + them("ban_them", "tình huống bán thêm") : "") +
        ((k.sau_ban || []).length || ed ? "<h4>💝 Chăm sau bán</h4>" + (k.sau_ban || []).map(function (t, x) { return '<div class="tin"><b>' + e("sau_ban." + x + ".moc", t.moc) + xoa("sau_ban." + x) + '</b><div class="tv-mau">' + e("sau_ban." + x + ".tin", t.tin) + chep(t.tin) + "</div></div>"; }).join("") + them("sau_ban", "mốc chăm sóc") : "") +
        ((k.chatbot || []).length || ed ? '<h4>🤖 Câu trả lời cho chatbot' + (ed ? "" : ' <button class="ai-nho" data-c45="tai-bot">⬇ Tải bộ câu trả lời</button>') + '</h4><table class="ct">' + (k.chatbot || []).map(function (x, i) { return "<tr><td><b>" + e("chatbot." + i + ".hoi", x.hoi) + "</b></td><td>" + e("chatbot." + i + ".tra_loi", x.tra_loi) + xoa("chatbot." + i) + "</td></tr>"; }).join("") + "</table>" + them("chatbot", "câu hỏi, trả lời") +
          '<p class="goi-y">Cài vào TISA BOT: mở mục <b>Chatbot</b>, dán bộ câu trả lời vào phần kiến thức để chatbot trực Fanpage, Zalo 24/7.</p>' : "") +
        (k.kpi ? "<h4>📊 Chỉ số tư vấn</h4><ul><li>Tỷ lệ chốt mục tiêu: " + e("kpi.ty_le_chot", k.kpi.ty_le_chot) + "</li><li>Trả lời khách trong: " + e("kpi.phan_hoi", k.kpi.phan_hoi) + "</li>" + (k.kpi.khac || []).map(function (q, x) { return "<li>" + e("kpi.khac." + x, q) + xoa("kpi.khac." + x) + "</li>"; }).join("") + "</ul>" : "") +
        (ed ? "" : veCongSu(10, k.cong_su)) + "</div>";
    }
    h += "</div>";
    h += '<div class="the"><h3>3. Luyện chốt sale với khách giả lập</h3><p class="goi-y">AI đóng vai một khách hàng thật của anh/chị (lấy từ chân dung khách hàng), nhắn tin như khách thật và đưa ra lời từ chối. Anh/chị tư vấn trong khung trợ lý bên phải. Nhắn "chấm điểm" để AI thoát vai, chấm điểm và chỉ câu nên nói thay.</p>' +
      (ADMIN ? "" : '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="luyen"' + (sua ? "" : " disabled") + ">🎭 Bắt đầu luyện chốt sale</button></div>") + "</div>";
    return h + baiLam(10, sua);
  }
  // Chặng 7, 8 dùng nền Quản lý web có sẵn: phát trang và gom khách ngay trên TISA BOT của học viên.
  function moQuanLyWeb() { try { if (window.top && window.top.TISADoiQuan) { window.top.TISADoiQuan.moTrang("/tisa-web/", "dq-web"); return; } } catch (e) { /* khác khung */ } window.open("/tisa-web/", "_blank"); }
  function veDangWeb(sua) {
    if (!X("c7_html")) return "";
    var w = X("c7_web");
    if (ADMIN || CFG.thu_hv) return w ? '<p class="goi-y">Trang đã đưa lên Quản lý web của học viên: <b>' + esc(w.url || w.duong) + "</b></p>" : "";
    return '<div class="web-dang"><b>🌐 Đưa lên Quản lý web của TISA BOT</b><p class="goi-y" style="margin:4px 0 8px">Trang chạy ngay trên TISA BOT của anh/chị, khách để lại thông tin được gom vào mục <b>Quản lý web</b> (Kết nối → Quản lý web) và hiện ở chặng 10. Sau khóa học anh/chị dùng tiếp đúng chỗ đó để sửa trang, xem khách.</p>' +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="dang-web"' + (sua ? "" : " disabled") + ">" + (w ? "🔄 Cập nhật trang trên Quản lý web" : "🚀 Đưa trang lên Quản lý web") + "</button>" + (AP.dang === "dang-web" ? '<span class="dang-cho">Đang đưa lên…</span>' : "") +
      '<button class="ca-btn vien" data-c45="mo-web">Mở Quản lý web</button>' + (w ? '<a class="ca-btn vien" href="' + esc(w.duong) + '" target="_blank" rel="noopener">Xem trang</a>' : "") + "</div>" +
      (w ? '<p class="goi-y" style="margin:8px 0 0">Link: <b>' + esc(w.url || (location.origin + w.duong)) + "</b>" + (w.url ? "" : " (chỉ mở được trên máy này; bật Truy cập từ xa để có link công khai)") + "</p>" : "") + "</div>";
  }
  function dangWeb() {
    var w = X("c7_web") || {}, k = X("c7") || {};
    AP.dang = "dang-web"; veBai();
    fetch("/tisa-coach/api/web/dang", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ html: X("c7_html"), ten: (k.tieu_de || "Leadpage").slice(0, 60), webid: w.webid, trang_id: w.trang_id }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        AP.dang = "";
        if (!j.ok) { toast(j.error || "Chưa đưa lên được.", true); veBai(); return; }
        datX("c7_web", { webid: j.webid, trang_id: j.trang_id, slug: j.slug, duong: j.duong, url: j.url, luc: bayGio() });
        if (j.url && !F("c7.link")) datF("c7.link", j.url);
        toast("Đã đưa trang lên Quản lý web."); veBai();
      }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
  }
  function veKhachWeb() {
    if (window.CoachTrang) return CoachTrang.veKhachCRM();
    var w = X("c7_web");
    if (!w) return '<div class="the"><h3>📥 Khách để lại thông tin từ leadpage</h3><p class="goi-y">Đưa leadpage lên Quản lý web ở chặng 8 thì khách để lại thông tin sẽ hiện ở đây và trong mục Quản lý web.</p></div>';
    return '<div class="the"><h3>📥 Khách để lại thông tin từ leadpage<span class="dem"><button class="ai-nho" data-c45="mo-web">Mở Quản lý web</button></span></h3><div id="khach-web"><span class="dang-cho">Đang tải…</span></div></div>';
  }
  function taiKhachWeb() {
    var el = $("khach-web"), w = X("c7_web"); if (!el || !w) return;
    if (ADMIN || CFG.thu_hv) { el.innerHTML = '<p class="goi-y">Danh sách khách nằm trên TISA BOT của học viên (mục Quản lý web).</p>'; return; }
    fetch("/tisa-coach/api/web/khach?id=" + encodeURIComponent(w.webid), { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      var ds = j.khach || [];
      el.innerHTML = ds.length ? '<p class="goi-y">' + j.tong + " khách đã để lại thông tin. Mới nhất ở trên:</p>" + '<table class="ct">' + ds.slice(0, 30).map(function (k) {
        var d = k.du_lieu || {}; return "<tr><td>" + esc(luc(k.luc)) + "</td><td>" + Object.keys(d).map(function (x) { return "<b>" + esc(x) + ":</b> " + esc(d[x]); }).join(" · ") + "</td></tr>"; }).join("") + "</table>"
        : '<p class="goi-y">Chưa có khách nào để lại thông tin. Gửi link leadpage cho khách hoặc chạy quảng cáo về trang là khách hiện ở đây.</p>';
    }, function () { el.innerHTML = '<p class="goi-y">Chưa tải được danh sách khách.</p>'; });
  }
  function taiFile(ten, noi, loai) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([noi], { type: loai })); a.download = ten; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function viecC69(viec, nut) {
    var n = +viec.split("-")[1];
    if (/^ai-/.test(viec) || viec === "html-7") {
      var kieu = viec === "html-7" ? "leadpage_html" : AI_CHANG[n][0];
      AP.dang = viec; veBai();
      fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: n }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          AP.dang = "";
          if (!j.ok) { toast(j.error || "AI chưa làm được, thử lại.", true); veBai(); return; }
          if (kieu === "leadpage_html") datX("c7_html", j.html); else datX(AI_CHANG[n][1], j.ket_qua);
          toast("Xong."); veBai(); veTroLy();
        }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
      return true;
    }
    if (viec === "tai-bot") { taiFile("cau-tra-loi-chatbot.txt", ((X("c_tv") || {}).chatbot || []).map(function (x) { return "Hỏi: " + x.hoi + "\nĐáp: " + x.tra_loi; }).join("\n\n"), "text/plain;charset=utf-8"); return true; }
    if (viec === "luyen") { LUYEN = true; PV = false; veTroLy(); gui("bắt đầu", "luyen_sale"); return true; }
    if (viec === "dang-web") { dangWeb(); return true; }
    if (viec === "mo-web") { moQuanLyWeb(); return true; }
    if (viec === "tai-7") { taiFile("leadpage.html", X("c7_html") || "", "text/html;charset=utf-8"); return true; }
    if (viec === "csv-8") {
      var cot = ((X("c8") || {}).cot || []), q = function (v) { return '"' + String(v || "").replace(/"/g, '""') + '"'; };
      taiFile("bang-khach-hang.csv", "﻿" + cot.map(function (c) { return q(c.ten); }).join(",") + "\n" + cot.map(function (c) { return q(c.vi_du); }).join(",") + "\n", "text/csv;charset=utf-8");
      return true;
    }
    return false;
  }
  // ------------------------------------------------------------------ chặng 10 và buổi coach (đợt 4)
  function ngayVN(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }); }
  function dauTuan(d) { d = new Date(d || Date.now()); var w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return d.toISOString().slice(0, 10); }
  function buoiCuoi() { var b = (D.hs_duyet.buoi || []).slice().sort(function (a, c) { return a.luc < c.luc ? -1 : 1; }); return b[b.length - 1]; }
  function khTuan() { var o = TC.tinh(vaoTC()); return TC.keHoachTuan(o, TC.pheu(o, vaoPheu())); }
  function dsTuan() { return (((X("c10") || {}).tuan) || []).slice().sort(function (a, b) { return a.tu < b.tu ? -1 : 1; }); }
  function lopPt(p) { return p == null ? "" : p < 0.7 ? "do" : p < 0.9 ? "vang" : "xanh"; }
  function bangTuan() {
    var ds = dsTuan(); if (!ds.length) return '<p class="goi-y">Chưa có tuần nào. Nhập số tuần đầu tiên ở trên.</p>';
    var H = TC.hienTien, S = TC.hienSo, P = TC.hienPt, cuoi = ds.slice(-8), maxv = 1;
    cuoi.forEach(function (t) { maxv = Math.max(maxv, TC.docTien(t.dt) || 0, (t.kh || {}).dt || 0); });
    var w = 560, hh = 150, bw = Math.min(46, (w - 20) / cuoi.length - 14), svg = '<svg class="bd-cot" viewBox="0 0 ' + w + " " + (hh + 48) + '" role="img" aria-label="Doanh thu từng tuần so với kế hoạch">';
    cuoi.forEach(function (t, i) {
      var x = 20 + i * ((w - 20) / cuoi.length), v = TC.docTien(t.dt) || 0, k = (t.kh || {}).dt || 0, p = k ? v / k : null;
      var hv = v / maxv * hh, hk = k / maxv * hh, col = p == null ? "#a78bfa" : p < 0.7 ? "#e05a5a" : p < 0.9 ? "#e0a100" : "#1f9d55";
      svg += '<rect x="' + x + '" y="' + (hh - hv + 22) + '" width="' + bw + '" height="' + Math.max(1, hv) + '" rx="5" fill="' + col + '"/>';
      if (k) svg += '<line x1="' + (x - 4) + '" x2="' + (x + bw + 4) + '" y1="' + (hh - hk + 22) + '" y2="' + (hh - hk + 22) + '" stroke="#2a1d63" stroke-width="2" stroke-dasharray="4 3"/>';
      svg += '<text x="' + (x + bw / 2) + '" y="' + (hh + 38) + '" text-anchor="middle" font-size="11" fill="#6b6788">' + ngayVN(t.tu) + "</text>";
      if (p != null) svg += '<text x="' + (x + bw / 2) + '" y="' + (hh - hv + 16) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + col + '">' + Math.round(p * 100) + "%</text>";
    });
    svg += "</svg>";
    return '<p class="goi-y" style="margin:0">Cột: doanh thu thực từng tuần · gạch đứt: kế hoạch tuần.</p>' + svg + '<table class="ct"><tr><td><b>Tuần</b></td><td><b>Khách hỏi</b></td><td><b>Đơn</b></td><td><b>Doanh thu</b></td><td><b>Quảng cáo</b></td><td><b>Video</b></td></tr>' +
      ds.slice().reverse().map(function (t) {
        var r = TC.soTuan(t, t.kh), c = function (k, f) { var p = r.pt[k]; return (r.v[k] == null ? "–" : f(r.v[k])) + (p != null ? ' <span class="pt ' + lopPt(k === "qc" ? null : p) + '">' + Math.round(p * 100) + "%</span>" : ""); };
        return "<tr><td>" + ngayVN(t.tu) + "</td><td>" + c("khach", S) + "</td><td>" + c("don", S) + "</td><td>" + c("dt", H) + "</td><td>" + c("qc", H) + "</td><td>" + c("video", S) + "</td></tr>";
      }).join("") + "</table>";
  }
  function veC10() {
    var sua = suaDuoc(11), dis = sua ? "" : " disabled", kh = khTuan(), H = TC.hienTien, S = TC.hienSo, ds = dsTuan(), cuoi = ds[ds.length - 1];
    var h = '<div class="the"><h3>1. Kế hoạch mỗi tuần</h3>' + (kh ? '<div class="kh-tuan"><div><small>Khách hỏi</small><b>' + S(kh.khach) + "</b></div><div><small>Đơn</small><b>" + S(kh.don) + "</b></div><div><small>Doanh thu</small><b>" + H(kh.dt) + "</b></div><div><small>Quảng cáo</small><b>" + (kh.qc != null ? H(kh.qc) : "–") + "</b></div><div><small>Video</small><b>" + (kh.video != null ? S(kh.video) : "–") + "</b></div></div>" +
      '<p class="goi-y">Lấy từ bảng tài chính (chặng 5) và phễu (chặng 7), nhân 7 ngày.</p>' : '<div class="cb vang">Làm xong chặng 5 và 7 để có kế hoạch tuần.</div>') + "</div>";
    var tu = F("c10.tu") || dauTuan(), cu = ds.filter(function (t) { return t.tu === tu; })[0] || {};
    function o(k, nhan, md) { return '<div><label>' + nhan + '</label><input data-tuan="' + k + '" value="' + esc(cu[k] || "") + '" placeholder="' + esc(md || "") + '"' + dis + ' inputmode="decimal"></div>'; }
    h += '<div class="the"><h3>2. Nhập số thực tuần này</h3><p class="goi-y">Cuối mỗi tuần (hoặc đầu tuần sau), nhập số thật của 7 ngày. Tiền gõ kiểu 45tr, 800k đều được.</p><div class="tuan-nhap">' +
      '<div><label>Tuần bắt đầu (thứ Hai)</label><input type="date" data-tuan-tu value="' + esc(tu) + '"' + dis + "></div>" +
      o("khach", "Khách hỏi", kh ? S(kh.khach) : "") + o("don", "Số đơn", kh ? S(kh.don) : "") + o("dt", "Doanh thu", kh ? H(kh.dt) : "") + o("qc", "Chi quảng cáo", kh && kh.qc != null ? H(kh.qc) : "") + o("video", "Video đã đăng", kh && kh.video != null ? S(kh.video) : "") + "</div>" +
      '<textarea data-tuan="ghi" rows="2" placeholder="Ghi chú tuần: việc đã làm, chuyện bất thường…" style="width:100%;margin-top:8px;border:1px solid #ddd6f3;border-radius:10px;padding:8px 10px"' + dis + ">" + esc(cu.ghi || "") + "</textarea>" +
      '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn chinh" data-c45="luu-tuan"' + dis + ">💾 Lưu số tuần</button></div></div>";
    h += '<div class="the"><h3>3. Theo dõi các tuần</h3>' + bangTuan() + (cuoi ? TC.soTuan(cuoi, cuoi.kh).canh_bao.map(function (c) { return '<div class="cb ' + c.muc + '">Tuần ' + esc(ngayVN(cuoi.tu)) + ": " + esc(c.t) + "</div>"; }).join("") : "") + "</div>";
    h += '<div class="the"><h3>4. AI nhận xét tuần gần nhất</h3><p class="goi-y">AI so số thực với kế hoạch và các tuần trước, chỉ ra chỗ nghẽn trong phễu và giao 3 việc cụ thể cho tuần sau.</p>' +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="ai-tuan"' + (sua && cuoi ? "" : " disabled") + ">✨ AI nhận xét tuần " + (cuoi ? esc(ngayVN(cuoi.tu)) : "") + "</button>" + (AP.dang === "ai-tuan" ? '<span class="dang-cho">AI đang xem số…</span>' : "") + "</div>";
    if (cuoi && cuoi.ai) h += '<div class="cd"><p>' + esc(cuoi.ai.danh_gia || "") + "</p>" + ((cuoi.ai.diem_nghen || []).length ? "<h4>🚧 Chỗ nghẽn</h4>" + ul(cuoi.ai.diem_nghen) : "") + ((cuoi.ai.viec || []).length ? "<h4>✅ 3 việc tuần sau</h4>" + ul(cuoi.ai.viec) : "") + (cuoi.ai.khen ? '<div class="cb xanh">' + esc(cuoi.ai.khen) + "</div>" : "") + "</div>";
    h += "</div>" + (window.CoachQC ? CoachQC.veC12(sua) : "") + veNhatKy(false);
    return h + baiLam(11, sua);
  }
  function veNhatKy(thay) {
    var b = (D.hs_duyet.buoi || []).slice().sort(function (a, c) { return a.luc < c.luc ? 1 : -1; });
    if (!b.length) return thay ? '<p class="goi-y">Chưa ghi buổi coach nào.</p>' : "";
    return (thay ? "" : '<div class="the"><h3>📒 Nhật ký buổi coach với thầy</h3>') + b.map(function (x) { return '<div class="nk"><b>Buổi ' + esc(ngayVN(x.luc)) + "</b>" + (x.ghi ? "<p>" + esc(x.ghi).replace(/\n/g, "<br>") + "</p>" : "") + ((x.viec || []).length ? "<p><b>Việc giao:</b></p>" + ul(x.viec) : "") + "</div>"; }).join("") + (thay ? "" : "</div>");
  }
  function luuTuan() {
    var tu = (document.querySelector("[data-tuan-tu]") || {}).value || dauTuan(), t = { tu: tu, luc: bayGio() };
    document.querySelectorAll("[data-tuan]").forEach(function (el) { t[el.dataset.tuan] = el.value.trim(); });
    if (!t.dt && !t.don) { toast("Nhập ít nhất số đơn hoặc doanh thu.", true); return; }
    var kh = khTuan(); t.kh = kh; var r = TC.soTuan(t, kh); if (r.pt.dt != null) t.pt_dt = Math.round(r.pt.dt * 1000) / 1000;
    var cu = dsTuan().filter(function (x) { return x.tu !== tu; }), xua = dsTuan().filter(function (x) { return x.tu === tu; })[0];
    if (xua && xua.ai) t.ai = xua.ai;
    datX("c10", { tuan: cu.concat([t]).slice(-52) }); datF("c10.tu", ""); toast("Đã lưu số tuần " + ngayVN(tu) + "."); veBai(); veThanhSo();
  }
  function duLieuTuan() {
    return dsTuan().map(function (t) { var r = TC.soTuan(t, t.kh), H = TC.hienTien, S = TC.hienSo, P = TC.hienPt;
      return "Tuần " + t.tu + ": khách hỏi " + S(r.v.khach) + " (" + (r.pt.khach != null ? P(r.pt.khach) : "–") + " KH), đơn " + S(r.v.don) + " (" + (r.pt.don != null ? P(r.pt.don) : "–") + "), doanh thu " + H(r.v.dt) + " (" + (r.pt.dt != null ? P(r.pt.dt) : "–") + "), quảng cáo " + H(r.v.qc) + ", video " + S(r.v.video) +
        (r.chot != null ? ", chốt thực " + P(r.chot) : "") + (r.cpa_tb != null ? ", quảng cáo/đơn " + H(r.cpa_tb) : "") + (t.ghi ? ". Ghi chú: " + t.ghi : ""); }).join("\n") +
      (khTuan() ? "\nKẾ HOẠCH 1 TUẦN: khách hỏi " + TC.hienSo(khTuan().khach) + ", đơn " + TC.hienSo(khTuan().don) + ", doanh thu " + TC.hienTien(khTuan().dt) : "");
  }
  // Tab "Buổi coach" (chỉ thầy): cờ đỏ, tóm tắt trước buổi coach do AI viết, ghi lại buổi coach và việc giao.
  var CO = null;
  function aiTuan() {
    AP.dang = "ai-tuan"; veBai();
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: "tuan", ho_so: hoSo("tuan"), chang: 11, du_lieu: duLieuTuan() }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        AP.dang = "";
        if (!j.ok) { toast(j.error || "AI chưa nhận xét được.", true); veBai(); return; }
        var ds = dsTuan(); ds[ds.length - 1].ai = j.ket_qua; datX("c10", { tuan: ds }); veBai(); veTroLy();
      }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBai(); });
  }
  function veBuoi() {
    var el = $("ca-bc-in"), tt = D.hs_duyet.tt, bg = buoiCuoi();
    if (CO === null) { CO = []; fetch("/tisa-coach/api/admin/hv", { credentials: "same-origin" }).then(function (r) { return r.json(); }).then(function (j) { var h = (j.hv || []).filter(function (x) { return x.id === CFG.hv; })[0]; CO = (h && h.tien_do && h.tien_do.co) || []; veBuoi(); }, function () {}); }
    var h = '<div class="ch-dau"><div class="k">Dành cho thầy</div><h2>Buổi coach với ' + esc(CFG.ten || "học viên") + "</h2><p>" + (bg ? "Buổi gần nhất: " + esc(ngayVN(bg.luc)) + " (" + esc(luc(bg.luc)) + "). " : "Chưa ghi buổi coach nào. ") + "Đọc tóm tắt 2 phút trước buổi, ghi lại buổi sau khi coach; việc giao sẽ hiện trên lộ trình của học viên.</p></div>";
    h += '<div class="the"><h3>🚩 Cờ đỏ</h3><div class="co-ds">' + (CO.length ? CO.map(function (c) { return '<div class="cb ' + c.muc + '">' + esc(c.t) + "</div>"; }).join("") : '<div class="cb xanh">Không có cờ đỏ.</div>') + "</div>" +
      (dsTuan().length ? '<h4 style="margin:12px 0 4px">Số các tuần</h4>' + bangTuan() : "") + "</div>";
    h += '<div class="the"><h3>🧭 Tóm tắt trước buổi coach</h3><p class="goi-y">AI đọc mọi thứ học viên làm từ buổi trước: bài nộp, số tuần, các câu hỏi với trợ lý, rồi viết cho thầy: đã làm gì, kẹt ở đâu, cờ đỏ, mục tiêu buổi, câu nên hỏi, việc nên giao.</p>' +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-bc="tom-tat">✨ ' + (tt ? "Viết lại tóm tắt" : "AI viết tóm tắt") + "</button>" + (AP.dang === "tom-tat" ? '<span class="dang-cho">AI đang đọc, khoảng 1 phút…</span>' : "") + (tt ? '<span class="goi-y" style="margin:0">Viết ' + esc(luc(tt.luc)) + "</span>" : "") + "</div>";
    if (tt && tt.kq) { var k = tt.kq; h += '<div class="cd"><p>' + esc(k.tom_tat || "") + "</p>" + [["✅ Đã làm", k.da_lam], ["🚧 Đang kẹt", k.dang_ket], ["💬 Hay hỏi trợ lý", k.hoi_ai], ["🚩 Cờ đỏ", k.co_do], ["🎯 Mục tiêu buổi", k.muc_tieu_buoi], ["❓ Câu nên hỏi", k.cau_hoi], ["📌 Việc nên giao", k.viec_giao]].map(function (x) { return (x[1] || []).length ? "<h4>" + x[0] + "</h4>" + ul(x[1]) : ""; }).join("") + (k.so_lieu ? "<h4>📊 Số liệu</h4><p>" + esc(k.so_lieu) + "</p>" : "") + "</div>"; }
    h += "</div>";
    h += '<div class="the"><h3>📝 Ghi lại buổi coach</h3><div class="tuan-nhap"><div><label>Ngày coach</label><input type="date" id="bc-ngay" value="' + new Date().toISOString().slice(0, 10) + '"></div></div>' +
      '<label style="font-size:12.5px;font-weight:600;display:block;margin:8px 0 3px">Ghi chú buổi (học viên xem được)</label><textarea id="bc-ghi" rows="3" style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:8px 10px" placeholder="Đã chốt gì, điều chỉnh gì…"></textarea>' +
      '<label style="font-size:12.5px;font-weight:600;display:block;margin:8px 0 3px">Việc giao về (mỗi dòng một việc, hiện trên lộ trình của học viên)</label><textarea id="bc-viec" rows="3" style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:8px 10px"></textarea>' +
      '<div class="hanh-dong" style="margin-top:8px">' + (tt && tt.kq && (tt.kq.viec_giao || []).length ? '<button class="ca-btn vien" data-bc="lay-viec">Lấy việc giao từ tóm tắt</button>' : "") + '<button class="ca-btn chinh" data-bc="luu-buoi">💾 Lưu buổi coach</button></div>' +
      '<h4 style="margin:14px 0 6px">Nhật ký</h4>' + veNhatKy(true) + "</div>";
    el.innerHTML = h;
  }
  function duLieuBuoi() {
    var bg = buoiCuoi(), tu = bg ? bg.luc : new Date(Date.now() - 14 * 86400000).toISOString(), out = ["Tính từ: " + tu + (bg ? " (buổi coach trước)" : " (14 ngày gần nhất, chưa có buổi trước)")];
    if (bg) out.push("Việc thầy giao buổi trước: " + (bg.viec || []).join("; ") + (bg.ghi ? "\nGhi chú buổi trước: " + bg.ghi : ""));
    var nop = D.hs_main.nop || {}, c = D.hs_duyet.c || {};
    Object.keys(nop).forEach(function (n) { if (nop[n] > tu) out.push("Nộp chặng " + SO(+n) + " lúc " + nop[n]); });
    Object.keys(c).forEach(function (n) { if ((c[n].luc || "") > tu) out.push("Thầy " + (c[n].tt === "qua" ? "cho qua" : "yêu cầu sửa") + " chặng " + SO(+n) + (c[n].loi ? ": " + c[n].loi : "")); });
    var tuan = dsTuan().filter(function (t) { return (t.luc || "") > tu; });
    if (tuan.length) out.push("Số tuần mới:\n" + duLieuTuan());
    var hoi = (D.hs_chat.m || []).filter(function (m) { return m.r === "u" && m.t > tu; }).slice(-40).map(function (m) { return "- " + String(m.x).slice(0, 220); });
    out.push("Câu học viên hỏi trợ lý (" + hoi.length + "):\n" + (hoi.join("\n") || "(không có)"));
    return out.join("\n\n");
  }
  function viecBuoi(v, nut) {
    if (v === "tom-tat") {
      AP.dang = "tom-tat"; veBuoi();
      fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: "tom_tat_coach", ho_so: hoSo("tom_tat_coach"), chang: trangThai().hien, du_lieu: duLieuBuoi() }) })
        .then(function (r) { return r.json(); }).then(function (j) { AP.dang = ""; if (!j.ok) { toast(j.error || "AI chưa viết được.", true); veBuoi(); return; } dat("hs_duyet", "tt|", { luc: bayGio(), kq: j.ket_qua }); veBuoi(); }, function () { AP.dang = ""; toast("Mất kết nối.", true); veBuoi(); });
      return;
    }
    if (v === "lay-viec") { $("bc-viec").value = ((D.hs_duyet.tt || {}).kq || {}).viec_giao.join("\n"); return; }
    if (v === "luu-buoi") {
      var ghi = $("bc-ghi").value.trim(), viec = $("bc-viec").value.split(/\n/).map(function (x) { return x.replace(/^[\s\-*•]+/, "").trim(); }).filter(Boolean);
      if (!ghi && !viec.length) { toast("Ghi chú hoặc việc giao còn trống.", true); return; }
      var ng = $("bc-ngay").value, lucB = ng ? new Date(ng + "T" + new Date().toTimeString().slice(0, 8)).toISOString() : bayGio();
      dat("hs_duyet", "buoi|", (D.hs_duyet.buoi || []).concat([{ luc: lucB, ghi: ghi.slice(0, 3000), viec: viec.slice(0, 12) }]));
      toast("Đã lưu buổi coach. Học viên sẽ thấy việc giao trên lộ trình."); veBuoi();
    }
  }
  function veCChung(n) {
    var sua = suaDuoc(n), c = CH(n);
    return '<div class="the"><h3>Công cụ của chặng</h3><p class="goi-y">Công cụ AI chuyên sâu của chặng này (quét thị trường bằng Apify, tạo cộng sự trong Đội Quân AI…) đang được hoàn thiện. Trong lúc chờ, anh/chị làm bài ở ô dưới và hỏi Trợ lý Coach bên phải: trợ lý đã đọc hồ sơ, bảng tài chính và báo cáo chẩn đoán của anh/chị.</p>' +
      (sua && !ADMIN ? '<div class="hanh-dong"><button class="ca-btn vien" data-hoi="Hướng dẫn làm chặng ' + SO(n) + " (" + esc(c.ten) + ') theo đúng doanh nghiệp của tôi: cần làm những bước nào, đầu ra là gì?">✨ Hướng dẫn làm chặng này</button></div>' : "") + "</div>" +
      baiLam(n, sua);
  }
  function baiLam(n, sua) {
    if (BO_BAI) return "";
    return (F("bai." + n).trim() && !SUA_BAI[n] ? '<div class="the"><h3>Bài làm chặng ' + SO(n) + (sua ? '<span class="dem"><button class="ai-nho" data-sua-bai="' + n + '">✏️ Sửa bài làm</button></span>' : "") + '</h3><div class="bai-xem">' + md(F("bai." + n)) + "</div></div>"
        : '<div class="the bai"><h3>Bài làm chặng ' + SO(n) + (F("bai." + n).trim() ? '<span class="dem"><button class="ai-nho" data-sua-bai="' + n + '">👁 Xem bản đẹp</button></span>' : "") + '</h3><textarea data-f="bai.' + n + '"' + (sua ? "" : " disabled") + ' placeholder="Ghi kết quả, link, con số của chặng này…">' + esc(F("bai." + n)) + "</textarea></div>");
  }
  var SUA_BAI = {};
  function veChan(n) {
    var st = trangThai(), s = st[n], d = s.d || {};
    if (ADMIN) {
      var tt = s.cho ? "Học viên đã nộp " + luc(s.nop) + ", chờ thầy duyệt." : s.qua ? "✓ Thầy đã cho qua " + luc(d.luc) + "." : s.sua ? "Thầy đã yêu cầu sửa " + luc(d.luc) + "." : s.nop ? "Học viên đã nộp " + luc(s.nop) + "." : "Học viên chưa nộp chặng này.";
      return '<div class="ch-chan ' + (s.cho ? "cho" : s.qua ? "qua" : s.sua ? "sua" : "") + '"><div class="tt">' + esc(tt) + "</div>" +
        '<textarea id="duyet-loi" rows="2" placeholder="Nhận xét cho học viên (không bắt buộc khi cho qua)">' + esc(d.loi || "") + "</textarea>" +
        '<div class="hanh-dong"><button class="ca-btn xanh" data-duyet="qua">✓ Cho qua chặng ' + SO(n) + '</button><button class="ca-btn vien" data-duyet="sua">↩ Yêu cầu sửa</button>' +
        (n > 2 && !s.bo ? '<button class="ca-btn vien" data-bo-chang="1" title="Chặng không hợp với việc kinh doanh của học viên">⤼ Bỏ chặng này</button>' : "") + "</div></div>";
    }
    if (chiXem) return "";
    if (LT2) return s.qua ? '<div class="ch-chan qua"><div class="tt">✓ Đã đánh dấu xong chặng này (Lộ trình 2, tự làm).</div><div class="hanh-dong"><button class="ca-btn vien" data-lam="bo-xong">Bỏ đánh dấu</button>' +
        (sauMa(n) ? '<button class="ca-btn chinh" data-di="' + sauMa(n) + '">Sang chặng ' + SO(sauMa(n)) + ": " + esc(CH(sauMa(n)).ten) + " →</button>" : "") + "</div></div>"
      : '<div class="ch-chan"><div class="tt">Lộ trình 2 tự làm: không cần thầy duyệt. Làm xong thì đánh dấu để theo dõi tiến độ.</div><button class="ca-btn chinh" data-lam="nop">✓ Đánh dấu xong chặng</button></div>';
    if (!s.mo) return "";
    if (s.bo) return "";
    if (s.cho) return '<div class="ch-chan cho"><div class="tt">⏳ Đã nộp ' + esc(luc(s.nop)) + ", chờ thầy duyệt.</div><p class=\"goi-y\" style=\"margin:0\">Vẫn sửa bài được; thầy sẽ xem bản mới nhất.</p></div>";
    if (s.qua) return '<div class="ch-chan qua"><div class="tt">✓ Thầy đã cho qua chặng này' + (d.luc ? " " + esc(luc(d.luc)) : "") + ".</div>" + (d.loi ? '<p style="margin:0 0 8px">Thầy nhận xét: ' + esc(d.loi) + "</p>" : "") +
      (sauMa(n) ? '<button class="ca-btn chinh" data-di="' + sauMa(n) + '">Sang chặng ' + SO(sauMa(n)) + ": " + esc(CH(sauMa(n)).ten) + " →</button>" : "") + "</div>";
    return '<div class="ch-chan ' + (s.sua ? "sua" : "") + '">' + (s.sua ? '<div class="tt">Thầy yêu cầu sửa: ' + esc(d.loi || "xem lại bài") + "</div>" : '<div class="tt">Làm xong thì nộp để thầy duyệt và mở chặng sau.</div>') +
      '<button class="ca-btn chinh" data-lam="nop">' + (s.sua ? "Nộp lại cho thầy" : "Nộp cho thầy duyệt") + "</button></div>";
  }

  // ------------------------------------------------------------------ khung 6 phần (V3.97, thử ở chặng 4)
  // Mỗi chặng có KHUNG trong coach-du-lieu.js thì vẽ thành 6 tab: hiểu chặng, bài thầy giao, làm cùng AI theo từng
  // thẻ vấn đề, gỡ vướng (10 giải pháp, 3 đề xuất, kế hoạch triển khai), ghi chú, tổng kết. Chặng chưa có KHUNG giữ cách cũ.
  var PHAN = [["hieu", "📖", "Hiểu chặng này", "Hiểu chặng"], ["giao", "📌", "Bài thầy giao", "Bài thầy giao"], ["ai", "✨", "Làm cùng AI Agent", "Làm cùng AI"], ["vuong", "🧩", "Gỡ vướng", "Gỡ vướng"], ["ghi", "📝", "Ghi chú", "Ghi chú"], ["tong", "🏁", "Tổng kết chặng", "Tổng kết"]];
  var NHAN = { nhan_vat: "Nhân vật đại diện", ten: "Tên gọi", tuoi: "Tuổi", nghe: "Nghề", thu_nhap: "Thu nhập", song_o: "Sống ở", hay_xem: "Hay xem", mot_ngay: "Một ngày của họ",
    y: "Ý", muc: "Mức độ (1 đến 10)", trich: "Câu khách nói", noi_dau: "Nỗi đau", khao_khat: "Khao khát", ly_do_mua: "Lý do mua", ly_do_chan_chu: "Lý do còn chần chừ",
    cau_hoi_hay_gap: "Câu khách hay hỏi", tep: "Tệp khách hàng", mo_ta: "Mô tả", ty_trong: "Tỷ trọng", mong_muon: "Mong muốn", cau_noi: "Câu khách nói", tu_khoa: "Từ khách hay dùng", tiem_nang: "Tiềm năng thị trường", diem: "Điểm trên 100", nhan_xet: "Nhận xét", goi_y_noi_dung: "Ý tưởng nội dung",
    muc_tieu: "Mục tiêu", buoc: "Các bước", cho_tep: "Cho tệp", dinh_dang: "Hình thức", giai_quyet: "Giải quyết", chi_phi: "Chi phí", dan_den: "Dẫn sang",
    gia: "Giá", gia_von: "Giá vốn", vi_sao_de_mua: "Vì sao dễ mua", loi_ich: "Lợi ích", gom_gi: "Gồm", vi_sao_dang_tien: "Vì sao đáng tiền", tu: "Từ bậc", sang: "Lên bậc", cach: "Cách", ty_le: "Tỷ lệ", luu_y: "Lưu ý", viec: "Việc", ai_lam: "Ai làm", khi: "Khi nào", ket_qua: "Kết quả cần có", kpi: "Đo bằng", rui_ro: "Rủi ro", cach_xu_ly: "Cách xử lý", viec_hom_nay: "Làm ngay hôm nay" };
  var KHUNG_DANG = "";       // "the:4:nhan_vat", "gp:4:0", "tk:4:0": việc AI đang chạy
  var SUA_K = {};             // đường dẫn đang mở chế độ sửa -> true
  function khung(n) { return (DL.KHUNG || {})[n]; }
  function phanMo(n) { return localStorage.getItem("coach-phan-" + n) || (ADMIN ? "tong" : "hieu"); }
  function moPhan(n, p) { localStorage.setItem("coach-phan-" + n, p); if (p === "hieu") localStorage.setItem("coach-da-doc-" + n, "1"); veBai(); $("ca-bai").scrollTop = 0; }
  function rongGT(v) { return v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length); }
  function cauNhom(g) { return DL.CAU_HOI.filter(function (q) { return q.nhom === g; }); }
  function moiKN() { return F("cd.moi_kn") === "1"; }
  function boQuaKN(q) { return moiKN() && q.kn; }
  function hoiCau(q) { return moiKN() && q.hoi_kn ? q.hoi_kn : q.hoi; }
  function nhomXong(g) { if (g === "E" && !moiKN() && !(X("nhan_su") || []).length) return false; return cauNhom(g).every(function (q) { return q.tuy_chon || boQuaKN(q) || F("cd." + q.id).trim(); }); }
  // V3.98: phần cần xong của các chặng giữ công cụ cũ (thẻ dac_biet "cu")
  function coCongSu(ma) { return Object.keys(X("cong_su") || {}).some(function (k) { return k.indexOf(ma + ":") === 0; }); }
  var XONG_CU = {
    tc_bang: function () { var o = TC.tinh(vaoTC()); return !!(o && o.sp_can > 0); },
    tc_cam_ket: function () { return !!F("tc.cam_ket").trim(); },
    c6: function () { return !rongGT(X("c6")); }, cs6: function () { return coCongSu(6); },
    c5_kenh: function () { return !rongGT(X("c5_kenh")); }, c5_dt: function () { return !rongGT(X("c5_dt")); },
    c5_nd: function () { return !!(window.CoachND && CoachND.xongKho()); }, c5_kh: function () { return !!(window.CoachND && CoachND.xongKH()); },
    c5_pheu: function () { return !!(F("c5.cam_ket").trim() || F("c5.pt0").trim()); },
    c7: function () { return !rongGT(X("c7")) || !!(window.CoachTrang && CoachTrang.xongKH()); }, c7_html: function () { return !!X("c7_html") || !!(window.CoachTrang && CoachTrang.xongTrang()); },
    c7_link: function () { return !!(F("c7.link").trim() || X("c7_web")) || !!(window.CoachTrang && CoachTrang.xongLink()); },
    tv_kich_ban: function () { return !!((X("c_tv") || {}).quy_trinh || []).length; },
    tv_tu_choi: function () { return !!((X("c_tv") || {}).tu_choi || []).length; },
    tv_chatbot: function () { return !!((X("c_tv") || {}).chatbot || []).length && coCongSu(10); },
    c8: function () { return !rongGT(X("c8")); }, cs8: function () { return coCongSu(8); },
    c9: function () { return !rongGT(X("c9")); },
    qc_ss: function () { return !!(window.CoachQC && CoachQC.xongSS()); }, qc_mau: function () { return !!(window.CoachQC && CoachQC.xongMau()); },
    qc_test: function () { return !!(window.CoachQC && CoachQC.xongTest()); }, tu_tn: function () { return !!(window.CoachQC && CoachQC.xongTN()); },
    c10_so: function () { return !!((X("c10") || {}).tuan || []).length; },
    c10_ai: function () { var t = (X("c10") || {}).tuan || []; return !!(t.length && t[t.length - 1].ai); }
  };
  DL.TH_PHAN.forEach(function (p) { XONG_CU["th_" + p[0]] = function () { return thXong(p[0]); }; });
  function theXong(n, t) {
    if (!t) return false;
    if (t.dac_biet === "cu") { try { return !!(XONG_CU[t.kiem] && XONG_CU[t.kiem]()); } catch (e) { return false; } }
    if (t.id === "nhom_tat_ca") return DL.NHOM.every(function (g) { return nhomXong(g.id); });
    if (t.dac_biet === "nhom") return nhomXong(t.nhom);
    if (t.dac_biet === "bao_cao") return !!D.hs_main.bc;
    if (t.dac_biet === "san_pham") return !!(X("san_pham") || []).length;
    if (t.dac_biet === "crm_ap") return F("c_crm.ap") === "1";
    if (t.dac_biet === "apify") return !!((X("c4_tho") || {}).muc || []).length || F("c4.nc.bo") === "1";
    if (t.dac_biet === "hoi") return t.cau.filter(function (c) { return traLoi(n, t, c).trim(); }).length >= 2;
    var k = X(khung(n).luu) || {}; return (t.khoa || []).every(function (x) { return !rongGT(k[x]); });
  }
  // V4.08: học viên đã tự gõ câu trả lời vào thẻ là tính "đã làm" (chưa cần bấm AI), để không báo "Chưa làm" và mở được gợi ý cộng sự.
  function theTraLoi(n, t) { return !!(t && (t.cau || []).some(function (c) { return F("k" + n + "." + t.id + "." + c.id).trim(); })); }
  function theDaLam(n, t) { return theXong(n, t) || theTraLoi(n, t); }
  function ttThe(n, t) {
    if (t.dac_biet === "apify" && F("c4.nc.bo") === "1" && !((X("c4_tho") || {}).muc || []).length) return "Đã bỏ qua";
    return theXong(n, t) ? "✓ Đã có" : theTraLoi(n, t) ? "✓ Đã trả lời" : (t.dac_biet === "apify" || t.tuy_chon) ? "Không bắt buộc" : "Chưa làm";
  }
  var TIEN_TO_CU = { 3: ["tc."], 5: ["c5."], 6: ["th.mm.", "th.ts.ghi"], 7: ["c7."], 8: ["c_crm."], 11: ["c10."] };
  function changCoBai(n) { // chặng đã có nội dung học viên làm: thẻ đã làm, ô bài làm, mong muốn chặng 6
    var K = khung(n); if (!K) return false;
    if (F("bai." + n).trim() || F("ghi." + n).trim() || K.the.some(function (t) { return theDaLam(n, t); })) return true;
    if (viecGiao(n).some(function (v) { return !v.mac_dinh && viecXong(v); })) return true;
    var tt = TIEN_TO_CU[n] || [], f = D.hs_main.f || {}; // ô học viên tự gõ trong công cụ riêng của chặng
    return Object.keys(f).some(function (k) { return tt.some(function (p) { return k.indexOf(p) === 0; }) && String(f[k] == null ? "" : f[k]).trim(); });
  }
  function traLoi(n, t, c) { var v = F("k" + n + "." + t.id + "." + c.id); return v.trim() ? v : c.tu ? F(c.tu) : ""; }
  function duBatBuoc() { return true; } // V3.97: không bắt buộc trả lời trước, chưa có ý thì AI dựa vào hồ sơ
  // Việc thầy giao: việc riêng của chặng (thầy giao ở tab này) và việc của buổi coach gần nhất (hiện ở chặng đang làm).
  function viecGiao(n) {
    var ds = viecMacDinh(n).concat(((D.hs_duyet.giao || {})[n] || []).map(function (v, i) { return { k: "c" + n + "_" + (v.id || i), v: v.v, han: v.han, i: i, rieng: true, loai: v.loai || "bai_tap" }; }));
    var bg = buoiCuoi();
    if (bg && n === trangThai().hien && (Date.now() - new Date(bg.luc)) < 30 * 86400000) (bg.viec || []).forEach(function (v, i) { ds.push({ k: "b" + bg.luc.slice(0, 10) + "_" + i, v: v, buoi: ngayVN(bg.luc) }); });
    return ds;
  }
  function viecXong(v) { return v.mac_dinh ? !!v.xong : F("gx." + v.k) === "1" || !!F("gk." + v.k).trim(); } // V4.08: ghi câu trả lời cũng tính là đã làm
  // Bài bắt buộc mặc định của mọi chặng có khung: làm xong mọi thẻ ở "Làm cùng AI" và gỡ xong mọi vấn đề đã ghi ở "Gỡ vướng".
  function viecMacDinh(n) {
    var K = khung(n); if (!K) return [];
    var ds = K.the.filter(function (t) { return t.dac_biet !== "apify" && !t.tuy_chon; }).map(function (t) { return { k: "md_" + t.id, v: "Làm xong thẻ " + t.icon + " " + t.ten, mac_dinh: true, xong: theDaLam(n, t), phan: "ai", toi: t.id }; });
    (X("gv" + n) || []).forEach(function (g, i) { if ((g.van_de || "").trim()) ds.push({ k: "mdgv_" + i, v: "Gỡ vướng: " + g.van_de, mac_dinh: true, xong: !!g.ke_hoach, phan: "vuong" }); });
    return ds;
  }
  function trangThaiPhan(n) {
    var K = khung(n), ds = viecGiao(n), gv = X("gv" + n) || [];
    var the = K.the.filter(function (t) { return t.dac_biet !== "apify" && !t.tuy_chon; }), xong = the.filter(function (t) { return theDaLam(n, t); }).length;
    var s = trangThai()[n];
    return {
      hieu: localStorage.getItem("coach-da-doc-" + n) ? "✓" : "",
      giao: ds.length ? ds.filter(viecXong).length + "/" + ds.length : "",
      ai: xong + "/" + the.length, aiXong: xong === the.length,
      vuong: gv.length ? gv.filter(function (g) { return g.ke_hoach; }).length + "/" + gv.length : "",
      ghi: (F("ghi." + n).trim() || (X("ghim" + n) || []).length) ? "✓" : "",
      tong: s.qua ? "✓" : s.cho ? "⏳" : ""
    };
  }
  function veKhung(n, sua) {
    var K = khung(n), p = phanMo(n), tt = trangThaiPhan(n), coGiao = viecGiao(n).length || ADMIN;
    if (p === "giao" && !coGiao) p = "hieu";
    if (p === "hieu" && !ADMIN) localStorage.setItem("coach-da-doc-" + n, "1");
    var h = '<div class="kh-tab">' + PHAN.filter(function (x) { return x[0] !== "giao" || coGiao; }).map(function (x, i) {
      var dau = tt[x[0]];
      return '<button class="' + (x[0] === p ? "mo" : "") + (x[0] === "giao" && dau && dau.split("/")[0] !== dau.split("/")[1] ? " can" : "") + '" data-phan="' + x[0] + '"><span class="kh-tab-d"><i>' + (i + 1) + "</i>" + x[1] + '</span><span class="kh-tab-t">' + x[3] + "</span>" + (dau ? "<em>" + dau + "</em>" : '<em class="rong"></em>') + "</button>";
    }).join("") + "</div>";
    h += '<div class="kh-noi">' + (p === "hieu" ? veHieu(n, K) : p === "giao" ? veGiao(n, sua) : p === "ai" ? veAiThe(n, K, sua) : p === "vuong" ? veVuong(n, sua) : p === "ghi" ? veGhi(n, sua) : veTong(n, K, sua)) + "</div>";
    var i = PHAN.map(function (x) { return x[0]; }).filter(function (x) { return x !== "giao" || coGiao; }), vt = i.indexOf(p);
    if (vt < i.length - 1) { var sau = PHAN.filter(function (x) { return x[0] === i[vt + 1]; })[0]; h += '<div class="kh-tiep"><button class="ca-btn vien" data-phan="' + sau[0] + '">Tiếp: ' + sau[1] + " " + sau[2] + " →</button></div>"; }
    return h;
  }
  function chipChang(a) { return a.map(function (x) { var c = CH(x[0]); return '<button class="kh-cc" data-di="' + x[0] + '"><b>Chặng ' + SO(x[0]) + "</b> " + esc(c ? c.ten : "") + "<small>" + esc(x[1]) + "</small></button>"; }).join(""); }
  function veHieu(n, K) {
    var L = K.ly_thuyet, c = CH(n);
    return '<div class="the kh-lt"><h3>📖 Chặng này là gì</h3><p>' + esc(L.la_gi) + "</p>" +
      '<div class="kh-4"><div><h4>🎯 Giúp gì cho kinh doanh</h4>' + ul(L.giup_gi) + "</div><div><h4>🛠 Các việc sẽ làm</h4><ol>" + L.lam_gi.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></div>" +
      "<div><h4>📦 Làm xong có trong tay</h4>" + ul(c.dau_ra) + "</div><div><h4>⚠️ Sai lầm hay gặp</h4>" + ul(L.sai_lam) + "</div></div>" +
      '<h4>🔗 Chặng này nối với cả lộ trình</h4><div class="kh-noi-ch"><div class="cot">' + chipChang(L.lay_tu) + '</div><div class="mui">→</div><div class="cot giua"><b>Chặng ' + SO(n) + "</b>" + esc(c.ten) + '</div><div class="mui">→</div><div class="cot">' + chipChang(L.dua_cho) + "</div></div>" +
      ((L.kien_thuc || []).length ? '<h4 style="margin-top:18px">📚 Kiến thức cần nắm để làm ra kết quả thật</h4><div class="kt-ds">' + L.kien_thuc.map(function (k, i) {
        return '<details class="kt-o"' + (i === 0 ? " open" : "") + "><summary><b>" + (i + 1) + ". " + esc(k.ten) + "</b></summary>" + ul(k.y) + (k.vd ? '<p class="kt-vd">💡 ' + esc(k.vd) + "</p>" : "") + "</details>"; }).join("") + "</div>" : "") +
      '<p class="goi-y" style="margin-top:10px">Bên trái là những gì chặng này dùng lại, bên phải là những chặng sẽ dùng kết quả của chặng này. Làm kỹ chặng này thì các chặng sau nhẹ hơn nhiều.</p></div>';
  }
  var LOAI_GIAO = { bai_tap: ["📝", "Bài tập"], cau_hoi: ["❓", "Câu hỏi"] };
  function veGiao(n, sua) {
    var ds = viecGiao(n), md = ds.filter(function (v) { return v.mac_dinh; }), them = ds.filter(function (v) { return !v.mac_dinh; });
    var h = '<div class="the"><h3>📌 Bài thầy giao' + (ds.length ? '<span class="kh-tt">' + ds.filter(viecXong).length + "/" + ds.length + " xong</span>" : "") + "</h3>";
    if (md.length) h += '<h4 class="giao-h">✅ Bài bắt buộc của chặng</h4><p class="goi-y" style="margin:0 0 8px">Mọi chặng đều phải làm xong các thẻ ở phần Làm cùng AI và gỡ xong các vấn đề đã ghi ở phần Gỡ vướng. Máy tự đánh dấu khi xong.</p>' +
      md.map(function (v) {
        return '<div class="giao-md' + (v.xong ? " xong" : "") + '"><span class="dau">' + (v.xong ? "✓" : "○") + "</span><span>" + esc(v.v) + "</span>" +
          (v.xong ? '<em>Đã xong</em>' : '<button class="ai-nho" data-phan="' + v.phan + '"' + (v.toi ? ' data-toi="' + v.toi + '"' : "") + ">Làm phần này →</button>") + "</div>";
      }).join("");
    h += '<h4 class="giao-h">📝 Thầy giao thêm</h4>';
    if (!them.length) h += '<p class="goi-y">' + (ADMIN ? "Chưa giao thêm gì. Bấm AI gợi ý bên dưới hoặc tự tạo bài." : "Thầy chưa giao thêm bài nào cho chặng này.") + "</p>";
    h += them.map(function (v) {
      var x = viecXong(v), L = LOAI_GIAO[v.loai] || LOAI_GIAO.bai_tap, ch = v.loai === "cau_hoi";
      return '<div class="kh-viec' + (x ? " xong" : "") + '"><label><input type="checkbox" data-gx="' + v.k + '"' + (x ? " checked" : "") + (sua && !ADMIN ? "" : " disabled") + '><span><i class="kh-loai ' + (v.loai || "bai_tap") + '">' + L[0] + " " + L[1] + "</i> " + esc(v.v) + "</span></label>" +
        '<div class="goi-y" style="margin:2px 0 6px 26px">' + (v.buoi ? "Giao ở buổi coach " + esc(v.buoi) : "Giao riêng cho chặng " + SO(n)) + (v.han ? " · hạn " + esc(ngayVN(v.han)) : "") +
        (ADMIN && v.rieng ? ' <button class="ai-nho" data-giao-xoa="' + v.i + '">Xóa</button>' : "") + "</div>" +
        '<textarea class="kh-kq" rows="' + (ch ? 3 : 2) + '" data-f="gk.' + v.k + '"' + (sua && !ADMIN ? "" : " disabled") + ' placeholder="' + (ch ? "Câu trả lời của anh/chị…" : "Kết quả, link, con số của bài này…") + '">' + esc(F("gk." + v.k)) + "</textarea></div>";
    }).join("");
    h += "</div>";
    if (ADMIN) h += veGoiYGiao(n);
    return h;
  }
  // Thầy: AI gợi ý bài tập, câu hỏi cá nhân hóa (lưu ở hs_duyet.goi_y[n]); thầy sửa chữ, tích chọn, giao. Tự tạo bài ở cuối.
  var GOI_Y_CHON = {};
  function veGoiYGiao(n) {
    var g = (D.hs_duyet.goi_y || {})[n] || {}, ds = g.ds || [], dang = KHUNG_DANG === "gy:" + n;
    var h = '<div class="the kh-gy"><h3>✨ AI gợi ý bài cho học viên này</h3><p class="goi-y">AI đọc toàn bộ bài làm của học viên (chẩn đoán, tài chính, các chặng đã làm, ghi chú, vấn đề đang gỡ) rồi gợi ý bài tập và câu hỏi đúng chỗ học viên còn thiếu. Thầy sửa chữ nếu cần, tích chọn rồi bấm giao.</p>' +
      '<div class="kh-sua"><input class="kh-yc" id="gy-yc" placeholder="Thầy muốn tập trung vào gì? (không bắt buộc) Ví dụ: kiểm chứng lại nỗi đau, chuẩn bị cho quảng cáo…"><button class="ca-btn chinh" data-gy-ai="' + n + '">✨ ' + (ds.length ? "Gợi ý lại" : "AI gợi ý bài") + "</button>" + (dang ? '<span class="dang-cho">AI đang đọc bài làm của học viên…</span>' : "") + "</div>";
    if (ds.length) {
      var con = ds.filter(function (x) { return !x.da_giao; });
      h += '<p class="goi-y" style="margin:10px 0 6px">Gợi ý lúc ' + esc(luc(g.luc)) + ". " + (con.length ? "Còn " + con.length + " mục chưa giao." : "Đã giao hết.") + "</p>" + ds.map(function (x, i) {
        var L = LOAI_GIAO[x.loai] || LOAI_GIAO.bai_tap, ch = GOI_Y_CHON[n + ":" + i];
        if (x.da_giao) return '<div class="kh-gy-o da"><span>✓</span><div><i class="kh-loai ' + x.loai + '">' + L[0] + " " + L[1] + "</i> " + esc(x.v) + '<small class="goi-y">Đã giao</small></div></div>';
        return '<label class="kh-gy-o' + (ch ? " chon" : "") + '"><input type="checkbox" data-gy-chon="' + n + ":" + i + '"' + (ch ? " checked" : "") + '><div><select data-gy-loai="' + i + '">' +
          Object.keys(LOAI_GIAO).map(function (k) { return '<option value="' + k + '"' + (x.loai === k ? " selected" : "") + ">" + LOAI_GIAO[k][0] + " " + LOAI_GIAO[k][1] + "</option>"; }).join("") + "</select>" +
          '<textarea rows="2" data-gy-v="' + i + '">' + esc(x.v) + '</textarea><small class="goi-y">💡 ' + esc(x.vi_sao || "") + (x.han_ngay ? " · gợi ý hạn " + x.han_ngay + " ngày" : "") + "</small></div></label>";
      }).join("");
      if (con.length) h += '<div class="kh-giao-moi"><button class="ai-nho" data-gy-tat="' + n + '">Chọn tất cả</button><span class="goi-y" style="margin:0">Hạn:</span><input id="gy-han" type="date"><span class="goi-y" style="margin:0">(để trống thì theo hạn gợi ý)</span><button class="ca-btn chinh" data-gy-giao="' + n + '">📌 Giao các mục đã chọn</button></div>';
    }
    h += '<h4 style="margin:16px 0 6px">➕ Tự tạo bài</h4><div class="kh-giao-moi"><select id="giao-loai">' + Object.keys(LOAI_GIAO).map(function (k) { return '<option value="' + k + '">' + LOAI_GIAO[k][0] + " " + LOAI_GIAO[k][1] + "</option>"; }).join("") +
      '</select><input id="giao-v" placeholder="Nội dung bài tập hoặc câu hỏi cho chặng ' + SO(n) + '…"><input id="giao-han" type="date"><button class="ca-btn chinh" data-giao="' + n + '">+ Giao</button></div>';
    return h + "</div>";
  }
  function idGiao() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function ngaySau(d) { var t = new Date(); t.setDate(t.getDate() + (+d || 3)); return t.toISOString().slice(0, 10); }
  function duLieuGoiY(n) {
    var c = CH(n), K = khung(n), ds = viecGiao(n);
    return "CHẶNG " + n + ": " + c.ten + "\nMục tiêu chặng: " + c.muc_tieu + "\nĐầu ra cần có: " + c.dau_ra.join("; ") +
      (K ? "\nTiến độ các phần làm cùng AI: " + K.the.filter(function (t) { return !t.dac_biet || t.dac_biet === "cu"; }).map(function (t) { return t.ten + (theXong(n, t) ? " (đã có)" : theTraLoi(n, t) ? " (đã trả lời, chưa có kết quả AI)" : " (chưa làm)"); }).join("; ") : "") +
      "\nViệc đã giao (không gợi ý trùng): " + (ds.map(function (v) { return v.v + (viecXong(v) ? " [xong]" : ""); }).join("; ") || "chưa có");
  }
  function goiYGiao(n) {
    KHUNG_DANG = "gy:" + n; veBai();
    goiAI("goi_y_bai", n, duLieuGoiY(n), (($("gy-yc") || {}).value || "").trim(), function (kq) {
      var ds = (kq.goi_y || []).filter(function (x) { return x && x.v; }).map(function (x) { return { loai: x.loai === "cau_hoi" ? "cau_hoi" : "bai_tap", v: String(x.v), vi_sao: x.vi_sao || "", han_ngay: +x.han_ngay || 3 }; });
      GOI_Y_CHON = {}; dat("hs_duyet", "goi_y|" + n, { luc: bayGio(), ds: ds }); toast("AI gợi ý " + ds.length + " mục. Tích chọn rồi bấm giao.");
    });
  }
  function giaoDaChon(n) {
    var g = JSON.parse(JSON.stringify((D.hs_duyet.goi_y || {})[n] || {})), han = ($("gy-han") || {}).value || "", moi = [];
    (g.ds || []).forEach(function (x, i) { if (!x.da_giao && GOI_Y_CHON[n + ":" + i]) { moi.push({ id: idGiao(), loai: x.loai, v: x.v.slice(0, 800), han: han || ngaySau(x.han_ngay), luc: bayGio(), ai: 1 }); x.da_giao = 1; } });
    if (!moi.length) { toast("Tích chọn ít nhất 1 mục.", true); return; }
    dat("hs_duyet", "giao|" + n, ((D.hs_duyet.giao || {})[n] || []).concat(moi)); dat("hs_duyet", "goi_y|" + n, g); GOI_Y_CHON = {};
    toast("Đã giao " + moi.length + " mục cho học viên."); veBai();
  }
  // Ô giá trị: xem đẹp hoặc sửa tại chỗ. duong = "<khóa x>.<đường trong đó>".
  function veGT(v, duong, ed, ten) {
    if (Array.isArray(v)) {
      var mau = v.length && typeof v[0] === "object" ? "o" : "s";
      var h = (mau === "s" ? "<ul class=\"kh-ds\">" : "<div class=\"kh-dso\">") + v.map(function (x, i) {
        var con = veGT(x, duong + "." + i, ed, ten), xoa = ed ? '<button class="ai-nho tv-xoa" data-ks-xoa="' + duong + "." + i + '" title="Xóa">×</button>' : "";
        return mau === "s" ? "<li>" + con + xoa + "</li>" : '<div class="kh-o">' + xoa + con + "</div>";
      }).join("") + (mau === "s" ? "</ul>" : "</div>");
      return h + (ed ? '<button class="ai-nho tv-them" data-ks-them="' + duong + '">+ Thêm</button>' : "");
    }
    if (v && typeof v === "object") return Object.keys(v).map(function (k) {
      if (k === "nguon") return "";
      return '<div class="kh-dong"><span class="kh-nhan">' + esc(NHAN[k] || k) + "</span>" + veGT(v[k], duong + "." + k, ed, k) + "</div>";
    }).join("");
    var t = v == null ? "" : String(v);
    if (ed) return '<div class="sua-o" contenteditable="true" data-ks="' + duong + '">' + esc(t).replace(/\n/g, "<br>") + "</div>";
    return ten === "trich" ? '<span class="cd-trich">“' + esc(t) + "”</span>" : "<span>" + esc(t).replace(/\n/g, "<br>") + "</span>";
  }
  // ---- chặng Phễu sản phẩm: sơ đồ phễu và cách trình bày từng bậc
  var BAC_SP = [["b0", "0đ", "Quà làm quen", "#10B981"], ["b1", "1đ", "Mở đầu", "#0EA5E9"], ["b3", "3đ", "Sản phẩm chính", "#6D4CE8"], ["b10", "10đ", "Cao cấp", "#D946A8"]];
  function veSoDoPheu(k) {
    if (!BAC_SP.some(function (b) { return (k[b[0]] || []).length; })) return "";
    var duong = k.duong || [];
    return '<div class="sp-pheu">' + BAC_SP.map(function (b, i) {
      var ds = k[b[0]] || [], x = ds[0] || {}, d = duong[i - 1];
      return (d ? '<div class="sp-mui">↓ ' + esc(d.ty_le || "") + (d.cach ? " · " + esc(String(d.cach).slice(0, 70)) : "") + "</div>" : "") +
        '<div class="sp-tang" style="width:' + (100 - i * 15) + "%;background:" + b[3] + '"><b>' + b[1] + "</b><span>" + esc(x.ten || b[2]) + (ds.length > 1 ? " +" + (ds.length - 1) : "") + "</span>" + (x.gia ? '<em title="' + esc(x.gia) + '">' + esc(x.gia) + "</em>" : "") + "</div>";
    }).join("") + "</div>";
  }
  function veBacSP(ds) {
    return '<div class="sp-ds">' + (ds || []).map(function (x) {
      x = typeof x === "object" && x ? x : { ten: String(x) };
      return '<div class="sp-o"><div class="sp-dau"><b>' + esc(x.ten || "") + "</b>" + (x.gia ? '<span class="sp-gia">' + esc(x.gia) + "</span>" : "") + "</div>" +
        Object.keys(x).filter(function (k) { return k !== "ten" && k !== "gia" && x[k]; }).map(function (k) { return '<div class="sp-dong"><span>' + esc(NHAN[k] || k) + "</span>" + esc(x[k]) + "</div>"; }).join("") + "</div>";
    }).join("") + "</div>";
  }
  function veDuongSP(k) {
    return '<div class="sp-duong">' + (k.duong || []).map(function (d) {
      return '<div class="sp-b"><div class="sp-b-dau"><span class="sp-tu">' + esc(d.tu || "") + '</span><span class="sp-ten">→</span><span class="sp-tu">' + esc(d.sang || "") + "</span>" + (d.ty_le ? "<b>" + esc(d.ty_le) + "</b>" : "") + (d.khi ? "<small>🗓 " + esc(d.khi) + "</small>" : "") + "</div>" + (d.cach ? "<p>" + esc(d.cach) + "</p>" : "") + "</div>";
    }).join("") + "</div>" + ((k.luu_y || []).length ? "<h5>Lưu ý để phễu chạy</h5>" + ul(k.luu_y) : "");
  }
  function veKQThe(n, t, k) {
    var luu = khung(n).luu, ed = !!SUA_K[luu + ":" + t.id];
    if (!ed && /^b(0|1|3|10)$/.test(t.id)) return veBacSP(k[t.id]);
    if (!ed && t.id === "uu_tien") return veUuTien(k, suaDuoc(n));
    if (n === 8 && !ed && t.id === "tu_van") return veTuVanCRM(k.tu_van);
    if (n === 8 && t.id === "mau") return veMauCRM(k, suaDuoc(n));
    if (n === 8 && t.id === "chot") return veChotCRM(k, suaDuoc(n));
    if (!ed && t.id === "thong_diep") return veThongDiep(k);
    if (!ed && t.id === "duong") return veDuongSP(k);
    if (!ed && t.id === "tep") return '<div class="kh-tep">' + (k.tep || []).map(function (p, i) {
      var cot = function (ten, a, mau) { return '<div><h5>' + ten + "</h5>" + ((a || []).length ? '<ul class="' + mau + '">' + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : '<p class="goi-y">Chưa có</p>') + "</div>"; };
      return '<div class="kh-tep-o' + (p.bo ? " bo" : "") + '"><div class="kh-tep-dau"><div class="cd-av">' + (i + 1) + "</div><div><b>" + esc(p.ten || "Tệp " + (i + 1)) + "</b>" + (p.ty_trong ? ' <span class="ch-chip">' + esc(p.ty_trong) + "</span>" : "") +
        "<small>" + esc([p.nhan_vat, p.mo_ta].filter(Boolean).join(" · ")) + "</small>" + (p.hay_xem ? "<small>Hay xem: " + esc(p.hay_xem) + "</small>" : "") + "</div></div>" +
        '<div class="kh-tep-3">' + cot("😣 Nỗi đau", p.noi_dau, "do") + cot("✨ Khao khát", p.khao_khat, "tim") + cot("🎯 Mong muốn", p.mong_muon, "xanh") + "</div>" + dsTrich(p.cau_noi) + "</div>";
    }).join("") + "</div>";
    if (!ed && t.id === "nhan_vat" && k.nhan_vat) { var nv = k.nhan_vat; return '<div class="cd-nv"><div class="cd-av">' + esc((nv.ten || "K").trim().charAt(0).toUpperCase()) + "</div><div><b>" + esc(nv.ten || "") + "</b><small>" + esc([nv.tuoi, nv.nghe, nv.thu_nhap, nv.song_o].filter(Boolean).join(" · ")) + "</small>" + (nv.hay_xem ? "<small>Hay xem: " + esc(nv.hay_xem) + "</small>" : "") + (nv.mot_ngay ? '<p class="goi-y" style="margin:4px 0 0">' + esc(nv.mot_ngay) + "</p>" : "") + "</div></div>"; }
    if (!ed && t.id === "noi_dau") return '<div class="cd-hai"><div><h4>😣 Nỗi đau</h4>' + (k.noi_dau || []).map(function (x) { var m = Math.max(0, Math.min(10, +x.muc || 0)); return '<div class="cd-y"><div class="cd-yh"><span>' + esc(x.y) + "</span><b>" + (m || "") + '</b></div><div class="tien"><i style="width:' + m * 10 + '%;background:#ef5b5b"></i></div>' + dsTrich(x.trich) + "</div>"; }).join("") +
      '</div><div><h4>✨ Khao khát</h4>' + (k.khao_khat || []).map(function (x) { return '<div class="cd-y"><div class="cd-yh"><span>' + esc(x.y) + "</span></div>" + dsTrich(x.trich) + "</div>"; }).join("") + "</div></div>";
    var o = {}; (t.khoa || []).forEach(function (x) { if (k[x] != null) o[x] = k[x]; });
    return Object.keys(o).map(function (x) { return '<div class="kh-dong"><span class="kh-nhan">' + esc(NHAN[x] || x) + "</span>" + veGT(o[x], luu + "." + x, ed, x) + "</div>"; }).join("");
  }
  function nutSuaAI(khoaSua, chieuAI, sua, dangNay) {
    if (!sua) return "";
    var ed = !!SUA_K[khoaSua];
    return '<div class="kh-sua"><button class="ca-btn ' + (ed ? "xanh" : "vien") + '" data-k-sua="' + khoaSua + '">' + (ed ? "✓ Xong, lưu lại" : "✏️ Chỉnh sửa theo ý mình") + "</button>" +
      (ed ? '<span class="goi-y" style="margin:0">Bấm vào chữ để sửa, tự lưu khi gõ. + để thêm, × để xóa.</span>' :
        '<input class="kh-yc" data-yc="' + chieuAI + '" placeholder="Muốn AI chỉnh gì? Ví dụ: khách trẻ hơn, thêm nỗi đau về giá…"><button class="ca-btn chinh" data-k-chinh="' + chieuAI + '">✨ AI chỉnh theo ý mình</button>') +
      (dangNay ? '<span class="dang-cho">AI đang làm…</span>' : "") + "</div>";
  }
  var VE_CU = { 3: function () { return veC3(); }, 5: function () { return veC5(); }, 6: function () { return veC6(); }, 7: function () { return veC7(); }, 8: function () { return veC8(); },
    9: function () { return veC9(); }, 10: function () { return veCTuVan(); }, 11: function () { return veC10(); } };
  var BO_BAI = false;
  function veAiCu(n, K) {
    var the = K.the, xong = the.filter(function (t) { return theDaLam(n, t); });
    var h = '<div class="cu-thanh">' + the.map(function (t) { var x = theDaLam(n, t); return '<span class="cu-o' + (x ? " xong" : "") + '" id="kt-' + t.id + '"><i>' + (x ? "✓" : t.icon) + "</i>" + esc(t.ten) + (t.tuy_chon ? " <small>nên có</small>" : "") + "</span>"; }).join("") + "</div>";
    var sua = suaDuoc(n);
    the.filter(function (t) { return t.dac_biet === "hoi"; }).forEach(function (t, i) {
      var da = t.cau.filter(function (c) { return traLoi(n, t, c).trim(); }).length;
      h += '<div class="the kh-the' + (theDaLam(n, t) ? " xong" : "") + '" id="kt-' + t.id + '"><h3><span class="kh-so">' + (i + 1) + "</span>" + t.icon + " " + esc(t.ten) + '<span class="kh-tt">' + da + "/" + t.cau.length + " câu</span></h3>" +
        (t.mo_ta ? '<p class="goi-y">' + esc(t.mo_ta) + "</p>" : "") + t.cau.map(function (c) {
          var rieng = F("k" + n + "." + t.id + "." + c.id), tl = traLoi(n, t, c), tuCu = !rieng.trim() && c.tu && tl;
          return '<label class="kh-cau"><span>' + esc(c.hoi) + "</span>" + '<textarea rows="2" data-f="k' + n + "." + t.id + "." + c.id + '"' + (sua ? "" : " disabled") + ' placeholder="Ví dụ: ' + esc(c.vd || "") + '">' + esc(tl) + "</textarea>" +
            (tuCu ? '<small class="kh-tu">↺ Lấy sẵn từ bộ câu hỏi chẩn đoán (chặng 2). Sửa lại nếu cần.</small>' : "") + "</label>" + nutGoiY("k" + n + "." + t.id + "." + c.id, c.hoi, sua);
        }).join("") + "</div>";
    });
    var soHoi = the.filter(function (t) { return t.dac_biet === "hoi"; }).length, cu = "";
    BO_BAI = true; try { cu = VE_CU[n] ? VE_CU[n]() : ""; } finally { BO_BAI = false; }
    // Có thẻ câu hỏi đứng trước (chặng Tư vấn và chốt sale): đánh số tiếp các phần bên dưới, không bắt đầu lại từ 1
    if (soHoi) cu = cu.replace(/<h3>(\d+)\. /g, function (m, so) { return '<h3><span class="kh-so">' + (+so + soHoi) + "</span>"; });
    h += cu;
    return '<p class="goi-y kh-dan">Làm lần lượt từng phần bên dưới, bấm nút AI ở mỗi phần rồi sửa lại theo ý mình. Máy tự đánh dấu phần đã xong (' + xong.length + "/" + the.length + "). Bài làm và nộp chặng ở tab Tổng kết.</p>" + h;
  }
  function veAiThe(n, K, sua) {
    if (K.cu) return veAiCu(n, K);
    var k = X(K.luu) || {}, h = '<p class="goi-y kh-dan">Làm từng thẻ một: trả lời câu hỏi (chưa có ý thì bấm <b>Gợi ý cho tôi</b> để chọn ý; phần đã có ở chặng trước được điền sẵn), bấm <b>AI Agent hỗ trợ</b>, rồi sửa lại theo ý mình. Mỗi thẻ làm xong thì sang thẻ sau.</p>';
    if (K.luu === "c_sp") h += veSoDoPheu(k);
    if (n === 4) h += veBuoc3(n, k, sua);
    if (n === 2) h += '<label class="kn-o' + (moiKN() ? " bat" : "") + '"><input type="checkbox" data-kn="1"' + (moiKN() ? " checked" : "") + (sua ? "" : " disabled") + '><span><b>🌱 Tôi mới khởi nghiệp, đang nghiên cứu và bán thử</b>' +
      "<small>" + (moiKN() ? "Đã bật. " + DL.CAU_HOI.filter(function (q) { return q.kn; }).length + " câu về số liệu vận hành (doanh thu, đơn, quảng cáo, nhân sự…) được bỏ qua. Một số câu đổi sang cách hỏi cho người mới. AI sẽ khuyên theo hướng kiểm chứng ý tưởng và bán thử nhỏ." :
        "Tích vào nếu chưa kinh doanh hoặc chưa có số liệu. Các câu về doanh thu, đơn hàng, quảng cáo, nhân sự sẽ được bỏ qua, AI khuyên theo hướng người mới bắt đầu.") + "</small></span></label>";
    if (n === 2 && sua && !ADMIN) h += '<div class="the c2-cong"><h3>🚀 Làm nhanh hơn</h3><p class="goi-y">Không cần gõ từng câu: điền sẵn từ Bộ não thứ 2, hoặc để trợ lý phỏng vấn, anh/chị trả lời tự nhiên, trợ lý tự điền vào đúng câu.</p><div class="hanh-dong"><button class="ca-btn chinh" data-lam="phong-van">🎙 Phỏng vấn cùng trợ lý</button></div></div>' + veBoNaoC2();
    if (k.nguon) h += '<p style="margin:0 0 10px">' + (k.nguon === "that" ? chip("Kết quả từ dữ liệu thật", "xanh") : chip("Giả định, nên quét dữ liệu thật để kiểm chứng", "vang")) + "</p>";
    return h + K.the.map(function (t, i) {
      var xong = theXong(n, t), id = "the:" + n + ":" + t.id;
      var dau = '<div class="the kh-the' + (theDaLam(n, t) ? " xong" : "") + '" id="kt-' + t.id + '"><h3><span class="kh-so">' + (i + 1) + "</span>" + t.icon + " " + esc(t.ten) + '<span class="kh-tt">' + ttThe(n, t) + "</span></h3><p class=\"goi-y\">" + esc(t.mo_ta) + "</p>";
      if (t.dac_biet === "apify") return dau + veApify4(sua) + "</div>";
      if (t.dac_biet === "crm_ap") return dau + veApDungCRM(sua) + "</div>";
      if (t.dac_biet === "nhom") return dau.replace(/<span class="kh-tt">[^<]*<\/span>/, '<span class="kh-tt">' + cauNhom(t.nhom).filter(function (q) { return F("cd." + q.id).trim(); }).length + "/" + cauNhom(t.nhom).filter(function (q) { return !boQuaKN(q) || F("cd." + q.id).trim(); }).length + " câu</span>") + veNhomC2(t.nhom, sua) + "</div>";
      if (t.dac_biet === "bao_cao") return dau + veBaoCaoC2(sua) + "</div>";
      if (t.dac_biet === "san_pham") return dau + veSanPham(sua) + "</div>";
      if (t.id === "tep") return dau + veTepThe(n, t, k, sua) + "</div>";
      var cau = t.cau.map(function (c) {
        var rieng = F("k" + n + "." + t.id + "." + c.id), tl = traLoi(n, t, c), tuCu = !rieng.trim() && c.tu && tl;
        return '<label class="kh-cau"><span>' + esc(c.hoi) + "" + "</span>" +
          '<textarea rows="2" data-f="k' + n + "." + t.id + "." + c.id + '"' + (sua ? "" : " disabled") + ' placeholder="Ví dụ: ' + esc(c.vd || "") + '">' + esc(tl) + "</textarea>" +
          (tuCu ? '<small class="kh-tu">↺ Lấy sẵn từ bộ câu hỏi chẩn đoán (chặng 2). Sửa lại nếu cần.</small>' : "") + "</label>" + nutGoiY("k" + n + "." + t.id + "." + c.id, c.hoi, sua);
      }).join("");
      var du = true;
      if (n === 4 && (t.id === "uu_tien" || t.id === "thong_diep") && !tepDung(k).length) return dau.replace(/<span class="kh-tt">[^<]*<\/span>/, '<span class="kh-tt">Chờ bước 3</span>') + '<p class="goi-y kh-cho">⏳ Làm bước 3 Dựng các tệp khách hàng trước, bước này tự mở.</p></div>';
      var nut = '<div class="hanh-dong"><button class="ca-btn chinh" data-k-ai="' + t.id + '"' + (sua && du ? "" : " disabled") + ">✨ " + (xong ? "AI Agent làm lại phần này" : "AI Agent hỗ trợ") + "</button>" +
        (KHUNG_DANG === id ? '<span class="dang-cho">AI Agent đang làm, khoảng 1 phút…</span>' : sua && !xong ? '<span class="goi-y" style="margin:0">' + (t.cau.length ? "Trả lời càng kỹ thì kết quả càng sát. Chưa có ý thì cứ bấm, AI dựa vào hồ sơ để làm." : t.goi_y_nut || "AI dựa vào kết quả các bước trước để làm.") + "</span>" : "") + "</div>";
      var kq = xong ? '<div class="kh-kq-the"><div class="kh-kq-dau"><b>Kết quả' + (t.id === "tep" ? " (" + (k.tep || []).length + " tệp)" : "") + '</b><button class="ai-nho" data-ghim="' + t.id + '">📌 Ghim vào ghi chú</button></div>' + veKQThe(n, t, k) +
        (t.id === "tep" && sua && !SUA_K[K.luu + ":tep"] ? '<div class="kh-sua kh-tep-them"><input class="kh-yc" data-yc="tep-them" placeholder="Muốn thêm tệp khách nào? Ví dụ: mẹ bỉm sau sinh da nhạy cảm, khách mua làm quà tặng…"><button class="ca-btn chinh" data-tep-them="1">+ AI thêm tệp khách hàng</button>' + (KHUNG_DANG === "them:" + n + ":tep" ? '<span class="dang-cho">AI Agent đang dựng tệp mới…</span>' : "") + "</div>" : "") +
        nutSuaAI(K.luu + ":" + t.id, t.id, sua, KHUNG_DANG === "chinh:" + n + ":" + t.id) + "</div>" : "";
      if (t.dac_biet === "hoi") return dau + cau + "</div>";
      return dau + cau + nut + kq + "</div>";
    }).join("");
  }
  // ---- nghiên cứu theo yêu cầu (chặng 4): chọn nền tảng, từ khóa, số bài, số bình luận; AI Agent dùng Apify tự tìm và đọc.
  var NC_NT = [
    ["tt", "TikTok", "🎵", "Tìm video theo từ khóa, đọc bình luận. Hợp với khách trẻ, mỹ phẩm, thời trang, đồ ăn."],
    ["yt", "YouTube", "▶️", "Tìm video review, hướng dẫn; bình luận dài, nói rõ lý do."],
    ["fb", "Facebook", "📘", "Đọc bài của fanpage, nhóm anh/chị chỉ định (Facebook không cho tìm theo từ khóa)."],
    ["gg", "Google Maps", "📍", "Đọc đánh giá của các cửa hàng cùng ngành ở khu vực đã chọn. Hợp với dịch vụ, cửa hàng."],
    ["gs", "Google Search", "🔍", "Câu hỏi mọi người hay tìm trên Google và nội dung các trang web, diễn đàn đứng đầu kết quả."],
    ["ig", "Instagram", "📸", "Tìm bài theo hashtag, đọc bình luận. Hợp với làm đẹp, thời trang, ẩm thực, du lịch."],
    ["tu", "Tự dán dữ liệu", "📋", "Dán tin nhắn, bình luận, đánh giá khách anh/chị đang có. Miễn phí, không cần Apify."]
  ];
  // Giá ước tính (USD cho 1.000 kết quả) theo bảng giá các công cụ trên Apify Store; có thể chênh, chỉ để ước lượng.
  var NC_GIA = { tt: [5, 2.5], yt: [5, 2.5], fb: [5, 2.5], gg: [4, 0.6], ig: [2.3, 2.3], gs: [3.5, 0.5] }, TY_GIA = 26000;
  function ncLay() {
    var nt = F("c4.nc.nt") ? F("c4.nc.nt").split(",").filter(Boolean) : [];
    var kw = dong(F("c4.nc.kw")).slice(0, 3), fp = dong(F("c4.nc.fp")).slice(0, 3);
    var sb = Math.max(1, Math.min(20, +F("c4.nc.sb") || 5)), sl = Math.max(10, Math.min(200, +F("c4.nc.sl") || 50));
    return { nt: nt, kw: kw, fp: fp, kv: F("c4.nc.kv").trim(), sb: sb, sl: sl, mong: F("c4.nc.mong").trim() };
  }
  function ncTinh(o) {
    var dong2 = [], tong = 0, tongBl = 0;
    o.nt.forEach(function (k) {
      if (k === "tu") return;
      var nguon = k === "fb" ? Math.max(1, o.fp.length) : Math.max(1, o.kw.length), bai = o.sb * (k === "gg" ? nguon : 1), bl = bai * o.sl;
      var usd = (o.sb * nguon * 2 * NC_GIA[k][0] + bl * NC_GIA[k][1]) / 1000 + 0.02;
      tong += usd; tongBl += bl;
      dong2.push({ k: k, ten: NC_NT.filter(function (x) { return x[0] === k; })[0][1], bai: bai, bl: bl, usd: usd });
    });
    return { dong: dong2, usd: tong, bl: tongBl };
  }
  function tienUSD(u) { return (u < 0.01 ? "dưới 0,01" : u.toFixed(2).replace(".", ",")) + " USD (khoảng " + TC.hienSo(Math.ceil(u * TY_GIA / 100) * 100) + "đ)"; }
  function ncLenh(o) {
    if (!o.nt.length) return "Chọn ít nhất 1 nền tảng để xem câu lệnh.";
    var kw = o.kw.length ? "\"" + o.kw.join("\", \"") + "\"" : "(chưa có từ khóa)";
    var dong3 = o.nt.map(function (k) {
      if (k === "fb") return "• Đọc " + o.sb + " bài nhiều bình luận nhất trên Facebook của " + (o.fp.length ? o.fp.length + " fanpage, nhóm đã dán" : "(chưa dán link fanpage)");
      if (k === "tu") return "• Đọc " + dong(F("c4.nc.tu")).length + " dòng tin nhắn, bình luận, đánh giá anh/chị tự dán";
      if (k === "gs") return "• Tìm trên Google các từ khóa " + kw + ": gom câu hỏi mọi người hay tìm và đọc nội dung " + o.sb + " trang web đứng đầu";
      if (k === "ig") return "• Tìm trên Instagram " + o.sb + " bài nhiều bình luận nhất theo hashtag " + kw;
      if (k === "gg") return "• Tìm trên Google Maps " + o.sb + " cửa hàng cho mỗi từ khóa " + kw + " ở " + (o.kv || "Việt Nam") + ", đọc đánh giá của khách";
      return "• Tìm trên " + NC_NT.filter(function (x) { return x[0] === k; })[0][1] + " " + o.sb + " video nhiều bình luận nhất với từ khóa " + kw;
    });
    return "Nhờ AI Agent:\n" + dong3.join("\n") + "\n• Mỗi bài, video, cửa hàng, trang web đọc tối đa " + o.sl + " bình luận, đánh giá" +
      (o.mong ? "\n• Điều cần tìm hiểu: " + o.mong : "") + "\n• Gom lại nỗi đau, khao khát, mong muốn, lý do mua, lý do chần chừ, câu khách hay hỏi, lời chê đối thủ; giữ nguyên câu khách nói";
  }
  function veNCGia(o) {
    var t = ncTinh(o);
    if (!t.dong.length) return '<p class="goi-y" style="margin:0">Chọn nền tảng để xem chi phí dự tính.</p>';
    return '<table class="ct nc-bang"><tr><th>Nền tảng</th><th>Số bài, video, cửa hàng</th><th>Bình luận tối đa</th><th>Chi phí dự tính</th></tr>' + t.dong.map(function (d) {
      return "<tr><td>" + esc(d.ten) + "</td><td>" + d.bai + "</td><td>" + TC.hienSo(d.bl) + "</td><td>" + tienUSD(d.usd) + "</td></tr>";
    }).join("") + '<tr class="tong"><td>Tổng</td><td></td><td>' + TC.hienSo(t.bl) + "</td><td><b>" + tienUSD(t.usd) + "</b></td></tr></table>" +
      '<p class="goi-y" style="margin:6px 0 0">Giá ước tính theo bảng giá các công cụ trên Apify, thực tế có thể chênh. Tài khoản Apify miễn phí có 5 USD mỗi tháng. Thời gian chạy khoảng 2 đến 5 phút.</p>';
  }
  function capNhatNC() { var o = ncLay(), a = $("nc-gia"), b = $("nc-lenh"); if (a) a.innerHTML = veNCGia(o); if (b) b.textContent = ncLenh(o); var n = document.querySelector('[data-nc="chay"]'); if (n) n.disabled = !ncDuChay(o); }
  function ncDuChay(o) {
    var ap = o.nt.filter(function (k) { return k !== "tu"; }), canKw = ap.some(function (k) { return k !== "fb"; });
    if (!suaDuoc(4) || !o.nt.length) return false;
    if (o.nt.indexOf("tu") >= 0 && !dong(F("c4.nc.tu")).length) return false;
    return !ap.length || (AP.co && (!canKw || o.kw.length) && (ap.indexOf("fb") < 0 || o.fp.length));
  }
  // ---- thẻ tệp khách hàng: học viên tự điền, hoặc AI Agent gợi ý ít nhất 3 tệp, thêm bao nhiêu tệp tùy ý; mỗi tệp có nỗi đau, khao khát, mong muốn riêng
  var TEP_MOI = { ten: "Tệp khách mới", nhan_vat: "", mo_ta: "", ty_trong: "", hay_xem: "", noi_dau: [""], khao_khat: [""], mong_muon: [""], cau_noi: [] };
  // Nhân khẩu học và target quảng cáo của một tệp (dùng cho cộng sự Quảng cáo lên đúng tệp)
  var NK = [["gioi_tinh", "Giới tính"], ["do_tuoi", "Độ tuổi"], ["khu_vuc", "Khu vực"], ["thu_nhap", "Thu nhập"], ["nghe_nghiep", "Nghề nghiệp"], ["hon_nhan", "Hôn nhân"], ["con_cai", "Con cái"], ["hoc_van", "Học vấn"], ["thiet_bi_gio", "Thiết bị, giờ online"]];
  var TG = [["so_thich", "Sở thích (Facebook, TikTok)"], ["hanh_vi", "Hành vi"], ["tu_khoa", "Từ khóa tìm kiếm (Google, TikTok)"], ["loai_tru", "Loại trừ"]];
  function chuTarget(p) {
    var nk = p.nhan_khau || {}, tg = p.target_qc || {};
    return "TỆP: " + (p.ten || "") + "\n" + NK.filter(function (x) { return nk[x[0]]; }).map(function (x) { return x[1] + ": " + nk[x[0]]; }).join("\n") + "\n" +
      TG.filter(function (x) { return (tg[x[0]] || []).length; }).map(function (x) { return x[1] + ": " + tg[x[0]].join(", "); }).join("\n") + (tg.tuong_tu ? "\nTệp tương tự: " + tg.tuong_tu : "");
  }
  function veNkTarget(p, i, sua) {
    var nk = p.nhan_khau || {}, tg = p.target_qc || {};
    var coNk = NK.some(function (x) { return nk[x[0]]; }), coTg = TG.some(function (x) { return (tg[x[0]] || []).length; });
    if (!coNk && !coTg) return "";
    return '<div class="kh-tep-2"><div class="nk"><h5>👤 Nhân khẩu học</h5><table>' + NK.filter(function (x) { return nk[x[0]]; }).map(function (x) { return "<tr><td>" + x[1] + "</td><td>" + esc(nk[x[0]]) + "</td></tr>"; }).join("") + "</table></div>" +
      '<div class="tg"><h5>📢 Target quảng cáo <button class="ai-nho" data-chep="' + esc(chuTarget(p)) + '">Chép target</button></h5>' +
      TG.filter(function (x) { return (tg[x[0]] || []).length; }).map(function (x) { return '<div class="tg-d"><small>' + x[1] + '</small><div class="tg-chips' + (x[0] === "loai_tru" ? " tru" : "") + '">' + tg[x[0]].map(function (v) { return "<span>" + esc(v) + "</span>"; }).join("") + "</div></div>"; }).join("") +
      (tg.tuong_tu ? '<div class="tg-d"><small>Tệp tương tự (lookalike)</small><p>' + esc(tg.tuong_tu) + "</p></div>" : "") + "</div></div>";
  }
  // AI bổ sung nhân khẩu học và target quảng cáo cho các tệp đã có: AI chỉ trả phần thêm theo số thứ tự tệp, máy ghép vào đúng tệp
  // (không bắt AI viết lại cả danh sách tệp dài, tránh sót).
  function boSungNk(n) {
    var K = khung(n), ds = ((X(K.luu) || {}).tep || []);
    if (!ds.length) return;
    var du = "PHẦN: Bổ sung nhân khẩu học và target quảng cáo cho các tệp khách hàng đã có\nCÁC TỆP:\n" + ds.map(function (p, i) {
      return (i + 1) + ". " + (p.ten || "") + " · " + (p.mo_ta || "") + (p.hay_xem ? " · hay xem: " + p.hay_xem : "") + "\n   Nỗi đau: " + (p.noi_dau || []).slice(0, 4).join("; ") + "\n   Mong muốn: " + (p.mong_muon || []).slice(0, 3).join("; ");
    }).join("\n") +
      '\n\nKHUÔN JSON: {"bo_sung": [{"stt": 1, "nhan_khau": {"gioi_tinh": "", "do_tuoi": "", "khu_vuc": "", "thu_nhap": "", "nghe_nghiep": "", "hon_nhan": "", "con_cai": "", "hoc_van": "", "thiet_bi_gio": ""}, ' +
      '"target_qc": {"so_thich": [""], "hanh_vi": [""], "tu_khoa": [""], "loai_tru": [""], "tuong_tu": ""}}]}' +
      "\nYÊU CẦU THÊM: đủ " + ds.length + " mục, stt đúng số thứ tự tệp ở trên. Nhân khẩu học điền đủ các ô (không rõ thì ghi giả định). so_thich 5 đến 8 mục đúng tên sở thích có trên Facebook, TikTok; hanh_vi 2 đến 4; tu_khoa 6 đến 10 từ khóa khách hay gõ; loai_tru 1 đến 3.";
    KHUNG_DANG = "the:" + n + ":tep"; veBai();
    goiAI("the_ai", n, du, "", function (kq) {
      var bs = Array.isArray(kq.bo_sung) ? kq.bo_sung : [], moi = JSON.parse(JSON.stringify(X(K.luu) || {})), dem = 0;
      bs.forEach(function (x, j) {
        var i = (+x.stt || j + 1) - 1, p = (moi.tep || [])[i]; if (!p) return;
        if (x.nhan_khau && typeof x.nhan_khau === "object") p.nhan_khau = x.nhan_khau;
        if (x.target_qc && typeof x.target_qc === "object") p.target_qc = x.target_qc;
        if (p.nhan_khau || p.target_qc) dem++;
      });
      if (!dem) { toast("AI chưa trả được phần bổ sung, bấm lại giúp em.", true); return; }
      datX(K.luu, moi); toast("Đã bổ sung nhân khẩu học và target cho " + dem + "/" + (moi.tep || []).length + " tệp.");
    });
  }
  // ---- chặng 3 (mã 4) theo 5 bước: điều đang biết → dữ liệu thật → tệp → tệp ưu tiên → bản đồ thông điệp
  function tepDung(k) { var ds = (k || X("c4") || {}).tep || [], r = []; ds.forEach(function (p, i) { if (!p.bo) r.push(i + 1); }); return r; }
  function tepChon(k) {
    k = k || X("c4") || {};
    var ds = k.tep || [], ch = F("c4.chon") ? F("c4.chon").split(",").map(Number) : ((k.uu_tien || {}).de_xuat || tepDung(k).slice(0, 1));
    return ch.filter(function (i) { return ds[i - 1] && !ds[i - 1].bo; });
  }
  function ngCanh3(tid, k) {
    var b = khung(4).the.filter(function (x) { return x.id === "biet"; })[0], ds = k.tep || [];
    var out = "\nĐIỀU HỌC VIÊN ĐANG BIẾT:\n" + b.cau.map(function (c) { return "- " + c.hoi + "\n  " + (traLoi(4, b, c).trim() || "(chưa ghi)"); }).join("\n");
    if ((tid === "uu_tien" || tid === "thong_diep") && ds.length) out += "\nCÁC TỆP KHÁCH HÀNG HỌC VIÊN ĐÃ CHỌN (chỉ chấm, làm cho các tệp này, giữ đúng số thứ tự):\n" + ds.map(function (p, i) {
      if (p.bo) return "";
      return (i + 1) + ". " + (p.ten || "") + (p.ty_trong ? " (" + p.ty_trong + ")" : "") + ": " + (p.mo_ta || "") + "\n   Nỗi đau: " + (p.noi_dau || []).join("; ") + "\n   Lý do chần chừ: " + (p.ly_do_chan_chu || []).join("; ");
    }).filter(Boolean).join("\n");
    if (tid === "thong_diep") out += "\nTỆP ƯU TIÊN CẦN LÀM: " + tepChon(k).map(function (i) { return i + ". " + ds[i - 1].ten; }).join("; ") + "\nCHI TIẾT TỆP ƯU TIÊN: " + JSON.stringify(tepChon(k).map(function (i) { return ds[i - 1]; })).slice(0, 6000);
    return out;
  }
  // Các chặng sau vẫn đọc c4.noi_dau, khao_khat, ly_do_mua, ly_do_chan_chu, cau_hoi_hay_gap, nhan_vat: lấy từ tệp ưu tiên.
  function dongBoC4(moi) {
    var ds = moi.tep || []; if (!ds.length) return;
    var ch = tepChon(moi); if (!ch.length) ch = [1];
    var p = ds[ch[0] - 1] || ds[0], gop = function (key) { var r = []; ch.forEach(function (i) { ((ds[i - 1] || {})[key] || []).forEach(function (x) { if (x && r.indexOf(x) < 0) r.push(x); }); }); return r; };
    moi.nhan_vat = { ten: p.nhan_vat || p.ten, nghe: p.mo_ta || "", hay_xem: p.hay_xem || "" };
    if (gop("noi_dau").length) moi.noi_dau = gop("noi_dau").map(function (y, i) { return { y: y, muc: Math.max(5, 9 - i), trich: i === 0 ? (p.cau_noi || []).slice(0, 2) : [] }; });
    if (gop("khao_khat").length) moi.khao_khat = gop("khao_khat").map(function (y) { return { y: y, trich: [] }; });
    if (gop("ly_do_mua").length) moi.ly_do_mua = gop("ly_do_mua");
    if (gop("ly_do_chan_chu").length) moi.ly_do_chan_chu = gop("ly_do_chan_chu");
    if (gop("cau_hoi").length) moi.cau_hoi_hay_gap = gop("cau_hoi");
    var c0 = ((moi.uu_tien || {}).cham || []).filter(function (x) { return +x.stt === ch[0]; })[0];
    if (c0) moi.tiem_nang = { diem: Math.round((+c0.tong || 0) * 10), nhan_xet: (moi.uu_tien || {}).ly_do || c0.nhan_xet || "" };
  }
  var TC5 = [["quy_mo", "Quy mô"], ["chi_tra", "Chi trả"], ["tiep_can", "Dễ tiếp cận"], ["hop_sp", "Hợp sản phẩm"], ["canh_tranh", "Ít cạnh tranh"]];
  function veUuTien(k, sua) {
    var u = k.uu_tien || {}, ds = k.tep || [], ch = tepChon(k), dx = (u.de_xuat || []).map(Number);
    var mau = function (v) { v = +v || 0; return v >= 8 ? "x" : v >= 6 ? "v" : "d"; };
    return '<div class="ut-cuon"><table class="ut-bang"><tr><th></th><th>Tệp</th>' + TC5.map(function (c) { return "<th>" + c[1] + "</th>"; }).join("") + "<th>Tổng</th></tr>" +
      (u.cham || []).map(function (x) { var p = ds[x.stt - 1]; if (!p) return ""; var on = ch.indexOf(+x.stt) >= 0;
        return '<tr class="' + (on ? "chon" : "") + '"><td><input type="checkbox" data-uu-chon="' + x.stt + '"' + (on ? " checked" : "") + (sua ? "" : " disabled") + "></td><td><b>" + esc(p.ten) + "</b>" + (dx.indexOf(+x.stt) >= 0 ? ' <span class="ut-dx">AI đề xuất</span>' : "") + (x.nhan_xet ? "<small>" + esc(x.nhan_xet) + "</small>" : "") + "</td>" +
          TC5.map(function (c) { return '<td><span class="ut-d ' + mau(x[c[0]]) + '">' + esc(x[c[0]] == null ? "" : x[c[0]]) + "</span></td>"; }).join("") + '<td><b class="ut-tong">' + esc(x.tong == null ? "" : x.tong) + "</b></td></tr>";
      }).join("") + "</table></div>" + (u.ly_do ? '<p class="ut-ly">💡 ' + esc(u.ly_do) + "</p>" : "") + '<p class="goi-y" style="margin:4px 0 0">Tích chọn tệp anh/chị muốn tập trung trước (1 đến 2 tệp). Đổi chọn xong bấm làm lại Bản đồ thông điệp.</p>';
  }
  function veThongDiep(k) {
    return '<div class="td-ds">' + (k.thong_diep || []).map(function (x) {
      return '<div class="td-o"><div class="td-tep">' + esc(x.tep || "") + '</div><blockquote>“' + esc(x.thong_diep_chinh || "") + "”" + nutChep(x.thong_diep_chinh || "") + "</blockquote>" +
        '<div class="td-hai"><div><h5>😣 Top nỗi đau</h5>' + (x.noi_dau_top || []).map(function (d) { return '<div class="td-nd"><b>' + esc(d.y || "") + "</b>" + (d.trich ? '<span class="cd-trich">“' + esc(d.trich) + "”</span>" : "") + "</div>"; }).join("") + "</div>" +
        '<div><h5>🎣 5 hook mở đầu</h5><ol class="td-hook">' + (x.hook || []).map(function (h) { return "<li>" + esc(h) + nutChep(h) + "</li>"; }).join("") + "</ol></div></div>" +
        '<h5>🤝 Gỡ chần chừ</h5><div class="td-go">' + (x.go_chan_chu || []).map(function (g) { return "<div><span>" + esc(g.chan_chu || "") + "</span><p>" + esc(g.tra_loi || "") + nutChep(g.tra_loi || "") + "</p></div>"; }).join("") + "</div></div>";
    }).join("") + "</div>";
  }
  function veBuoc3(n, k, sua) {
    var b = khung(n).the, lam = ["tep", "uu_tien", "thong_diep"].filter(function (id) { return !theXong(n, b.filter(function (t) { return t.id === id; })[0]); });
    return '<div class="b3-thanh">' + b.map(function (t, i) { var x = theXong(n, t);
      return (i ? '<span class="b3-mui">→</span>' : "") + '<button class="b3-o' + (x ? " xong" : "") + '" data-phan="ai" data-toi="' + t.id + '"><i>' + (x ? "✓" : i + 1) + "</i>" + esc(t.ten) + "</button>"; }).join("") + "</div>" +
      (sua && lam.length ? '<div class="b3-tiep"><span>Còn ' + lam.length + " bước chưa làm. AI làm liền một mạch, anh/chị xem và sửa sau.</span><button class=\"ca-btn chinh nho\" data-b3-tiep=\"1\"" + (KHUNG_DANG || NC_CHUOI ? " disabled" : "") + ">✨ AI làm tiếp các bước còn lại</button>" + (NC_CHUOI && KHUNG_DANG ? '<span class="dang-cho">Đang làm bước ' + NC_CHUOI + "…</span>" : "") + "</div>" : "");
  }
  function chayB3(ds) {
    var i = 0, chay = function () { if (i >= ds.length) { NC_CHUOI = 0; veBai(); toast("Xong. Anh/chị xem lại từng bước và sửa nếu cần."); return; } var id = ds[i++]; NC_CHUOI = { tep: 3, uu_tien: 4, thong_diep: 5 }[id] || i; aiThe(4, id, "", false, chay); };
    if (!ds.length) return; chay();
  }
  function veTepThe(n, t, k, sua) {
    var luu = khung(n).luu, ds = k.tep || [], dang = KHUNG_DANG === "the:" + n + ":tep" || KHUNG_DANG === "chinh:" + n + ":tep", dangThem = KHUNG_DANG === "them:" + n + ":tep";
    var h = "";
    if (sua) h += '<div class="tep-nut">' + (ds.length ? '<button class="ca-btn chinh" data-tep-ba="1"' + (dang || dangThem ? " disabled" : "") + ">✨ AI Agent gợi ý thêm 3 tệp</button>" : '<button class="ca-btn chinh" data-tep-ai="1"' + (dang ? " disabled" : "") + ">✨ AI Agent dựng 3 tệp khách hàng</button>") +
      '<button class="ca-btn vien" data-tep-moi="1">✍️ Tự thêm tệp</button>' + (ds.length ? '<button class="ai-nho" data-tep-ai="1">Làm lại cả bộ</button>' : "") +
      (dang ? '<span class="dang-cho">AI Agent đang dựng các tệp khách hàng…</span>' : dangThem ? '<span class="dang-cho">AI Agent đang gợi ý thêm tệp…</span>' : "") + "</div>" +
      (ds.length ? '<p class="tep-hd">Tích <b>✓ Dùng tệp này</b> cho tệp phù hợp, bỏ tích hoặc bấm × với tệp không hợp. Bước 4 chỉ chấm các tệp đang được chọn (<b>' + tepDung(k).length + "/" + ds.length + "</b>).</p>" : "") +
      (t.cau.length ? '<details class="tep-them-tt"' + (ds.length ? "" : " open") + '><summary>Thông tin thêm để AI gợi ý sát hơn (không bắt buộc)</summary>' + t.cau.map(function (c) {
        var rieng = F("k" + n + ".tep." + c.id), tl = traLoi(n, t, c), tuCu = !rieng.trim() && c.tu && tl;
        return '<label class="kh-cau"><span>' + esc(c.hoi) + "</span><textarea rows=\"2\" data-f=\"k" + n + ".tep." + c.id + '" placeholder="Ví dụ: ' + esc(c.vd || "") + '">' + esc(tl) + "</textarea>" + (tuCu ? '<small class="kh-tu">↺ Lấy sẵn từ bộ câu hỏi chẩn đoán (chặng 2).</small>' : "") + "</label>" + nutGoiY("k" + n + ".tep." + c.id, c.hoi, sua);
      }).join("") + "</details>" : "");
    if (!ds.length) return h + '<p class="goi-y tep-rong">Chưa có tệp nào. Bấm <b>AI Agent gợi ý 3 tệp</b> để có ngay bản nháp, hoặc <b>Tự thêm tệp</b> để tự điền.</p>';
    var thieuNk = ds.some(function (p) { return !p.nhan_khau || !p.target_qc; });
    if (thieuNk && sua) h += '<div class="tep-bo-sung"><span>Các tệp chưa có <b>nhân khẩu học</b> và <b>target quảng cáo</b>, cộng sự Quảng cáo cần phần này để lên đúng tệp.</span><button class="ca-btn chinh nho" data-tep-nk="1"' + (dang ? " disabled" : "") + ">✨ AI bổ sung cho mọi tệp</button></div>";
    h += '<div class="kh-kq-dau" style="margin-top:12px"><b>' + ds.length + " tệp khách hàng</b>" + (ds.length < 3 ? ' <span class="goi-y" style="margin:0">Nên có ít nhất 3 tệp.</span>' : "") + '<button class="ai-nho" data-ghim="tep">📌 Ghim vào ghi chú</button></div><div class="kh-tep">' + ds.map(function (p, i) {
      var ed = !!SUA_K[luu + ":tep:" + i];
      var cot = function (ten, a) { return "<div><h5>" + ten + "</h5>" + ((a || []).filter(Boolean).length ? "<ul>" + a.filter(Boolean).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : '<p class="goi-y">Chưa có</p>') + "</div>"; };
      var nut = sua ? '<span class="tep-tac"><label class="tep-dung"><input type="checkbox" data-tep-dung="' + i + '"' + (p.bo ? "" : " checked") + "> Dùng tệp này</label><button class=\"ai-nho\" data-tep-sua=\"" + i + '">' + (ed ? "✓ Xong" : "✏️ Sửa") + '</button><button class="ai-nho tv-xoa" data-tep-xoa="' + i + '" title="Xóa tệp">×</button></span>' : "";
      if (ed) return '<div class="kh-tep-o dang-sua"><div class="kh-tep-dau"><div class="cd-av">' + (i + 1) + '</div><b>Đang sửa tệp ' + (i + 1) + "</b>" + nut + "</div>" + veGT(p, luu + ".tep." + i, true, "") + "</div>";
      return '<div class="kh-tep-o' + (p.bo ? " bo" : "") + '"><div class="kh-tep-dau"><div class="cd-av">' + (i + 1) + "</div><div><b>" + esc(p.ten || "Tệp " + (i + 1)) + "</b>" + (p.ty_trong ? ' <span class="ch-chip">' + esc(p.ty_trong) + "</span>" : "") +
        "<small>" + esc([p.nhan_vat, p.mo_ta].filter(Boolean).join(" · ")) + "</small>" + (p.hay_xem ? "<small>Hay xem: " + esc(p.hay_xem) + "</small>" : "") + "</div>" + nut + "</div>" +
        '<div class="kh-tep-3">' + cot("😣 Nỗi đau", p.noi_dau) + cot("✨ Khao khát", p.khao_khat) + cot("🎯 Mong muốn", p.mong_muon) + "</div>" + dsTrich((p.cau_noi || []).filter(Boolean)) +
        (function () { var c4 = X("c4") || {}, lm = p.ly_do_mua || (i === 0 ? c4.ly_do_mua : null), lc = p.ly_do_chan_chu || (i === 0 ? c4.ly_do_chan_chu : null), ch = p.cau_hoi || (i === 0 ? c4.cau_hoi_hay_gap : null);
          return (lm || lc || ch) ? '<div class="kh-tep-3 tep-ld">' + cot("🛒 Vì sao mua", lm) + cot("🤔 Vì sao chần chừ", lc) + cot("❓ Hay hỏi", ch) + "</div>" : ""; })() +
        veNkTarget(p, i, sua) + "</div>";
    }).join("") + "</div>";
    if (sua) h += '<div class="kh-sua kh-tep-them"><input class="kh-yc" data-yc="tep-them" placeholder="Muốn AI thêm tệp nào? Ví dụ: mẹ bỉm sau sinh, khách mua làm quà tặng…"><button class="ca-btn chinh" data-tep-them="1"' + (dangThem ? " disabled" : "") + ">+ AI thêm 1 tệp</button>" + (dangThem ? '<span class="dang-cho">AI Agent đang dựng tệp mới…</span>' : "") + "</div>" +
      '<div class="kh-sua"><input class="kh-yc" data-yc="tep" placeholder="Muốn AI chỉnh cả bộ tệp thế nào? Ví dụ: thêm nỗi đau về giá cho từng tệp…"><button class="ca-btn vien" data-k-chinh="tep">✨ AI chỉnh theo ý mình</button></div>';
    return h;
  }
  function veApify4(sua) {
    var dis = sua ? "" : " disabled", tho = X("c4_tho"), o = ncLay(), gy = X("c4_nc_gy"), coKh = o.nt.length && (o.kw.length || o.nt.join() === "fb" || o.nt.join() === "tu");
    var tom = '<div class="nc-nhanh">' + (coKh ? '<div class="nc-kh"><b>Kế hoạch:</b> ' + esc(o.nt.map(function (k) { return (NC_NT.filter(function (x) { return x[0] === k; })[0] || [0, k])[1]; }).join(", ")) +
        (o.kw.length ? " · từ khóa: " + esc(o.kw.join(", ")) : "") + " · " + o.sb + " bài × " + o.sl + " bình luận · chi phí khoảng <b>" + tienUSD(ncTinh(o).usd) + "</b></div>" : '<p class="goi-y" style="margin:0 0 8px">Bấm nút dưới, AI Agent tự chọn nền tảng, từ khóa và số lượng vừa đủ cho doanh nghiệp của anh/chị, báo chi phí trước khi chạy.</p>') +
      '<div class="hanh-dong">' + (coKh ? '<button class="ca-btn chinh" data-nc="chay"' + (ncDuChay(o) ? "" : " disabled") + ">🔎 Chạy nghiên cứu</button>" : '<button class="ca-btn chinh" data-nc="goi-y"' + dis + ">✨ AI lên kế hoạch nghiên cứu</button>") +
      (coKh ? '<button class="ca-btn vien nho" data-nc="goi-y"' + dis + ">✨ Lên lại kế hoạch</button>" : "") + '<button class="ai-nho" data-nc="bo-qua"' + dis + ">" + (F("c4.nc.bo") === "1" ? "Bỏ chọn bỏ qua" : "Bỏ qua, dùng giả định") + "</button>" +
      (KHUNG_DANG === "nc-gy" ? '<span class="dang-cho">AI Agent đang lên kế hoạch…</span>' : AP.dang === "nc" ? '<span class="dang-cho">Đang tìm và đọc bình luận, khoảng 2 đến 5 phút…</span>' : "") + "</div>" +
      (gy && gy.ly_do ? '<p class="nc-gy">💡 ' + esc(gy.ly_do) + "</p>" : "") + "</div>";
    var h = oApify() + tom + '<details class="nc-tuy"' + (NC_TUY ? " open" : "") + '><summary data-nc-tuy="1">⚙️ Tùy chỉnh nghiên cứu (mong muốn, nền tảng, từ khóa, số lượng, chi phí)</summary>';
    h += '<div class="nc-buoc"><b>1</b><div><h4>Anh/chị muốn tìm hiểu điều gì về khách hàng?</h4><textarea rows="2" data-f="c4.nc.mong"' + dis + ' placeholder="Ví dụ: khách da nhạy cảm sợ gì khi mua serum, hay chê gì ở các thương hiệu khác, cần gì để yên tâm mua">' + esc(o.mong) + "</textarea>" +
      '<div class="hanh-dong" style="margin-top:6px"><button class="ca-btn vien" data-nc="goi-y"' + dis + ">✨ AI Agent gợi ý cách nghiên cứu</button>" + (KHUNG_DANG === "nc-gy" ? '<span class="dang-cho">AI Agent đang lên kế hoạch…</span>' : "") + "</div>" +
      (gy && gy.ly_do ? '<p class="nc-gy">💡 ' + esc(gy.ly_do) + "</p>" : "") + "</div></div>";
    h += '<div class="nc-buoc"><b>2</b><div><h4>Chọn nền tảng để nghiên cứu</h4><div class="nc-nt">' + NC_NT.map(function (x) {
      var c = o.nt.indexOf(x[0]) >= 0;
      return '<label class="nc-o' + (c ? " chon" : "") + '"><input type="checkbox" data-nc-nt="' + x[0] + '"' + (c ? " checked" : "") + dis + '><span class="i">' + x[2] + "</span><span><b>" + x[1] + "</b><small>" + esc(x[3]) + "</small></span></label>";
    }).join("") + "</div></div></div>";
    var tkg = X("c4_nc_tk") || [], kwCo = o.kw.map(function (x) { return x.toLowerCase(); });
    h += '<div class="nc-buoc"><b>3</b><div><h4>Từ khóa, chủ đề khách hay tìm <span class="goi-y" style="font-weight:400">(mỗi dòng một từ khóa, tối đa 3)</span></h4><textarea rows="3" data-f="c4.nc.kw"' + dis + ' placeholder="serum cho da nhạy cảm\nreview serum rau má">' + esc(F("c4.nc.kw")) + "</textarea>" +
      '<div class="hanh-dong" style="margin-top:6px"><button class="ca-btn vien nho" data-nc="tk"' + dis + ">✨ " + (tkg.length ? "Gợi ý từ khóa khác" : "Gợi ý từ khóa") + "</button>" + (KHUNG_DANG === "nc-tk" ? '<span class="dang-cho">AI Agent đang nghĩ từ khóa…</span>' : tkg.length ? '<span class="goi-y" style="margin:0">Bấm từ khóa để thêm vào ô, bấm lần nữa để bỏ.</span>' : "") + "</div>" +
      (tkg.length ? '<div class="nc-tk">' + tkg.map(function (t) { var co = kwCo.indexOf(String(t.k).toLowerCase()) >= 0; return '<button class="nc-tk-o' + (co ? " co" : "") + '" data-nc-tk="' + esc(t.k) + '"' + dis + ">" + (co ? "✓ " : "+ ") + "<b>" + esc(t.k) + "</b>" + (t.vi_sao ? "<small>" + esc(t.vi_sao) + "</small>" : "") + "</button>"; }).join("") + "</div>" : "") +
      (o.nt.indexOf("fb") >= 0 ? '<label class="kh-cau" style="margin-top:8px"><span>Link fanpage hoặc nhóm Facebook (mỗi dòng một link, tối đa 3)</span><textarea rows="2" data-f="c4.nc.fp"' + dis + ' placeholder="https://www.facebook.com/tenfanpage">' + esc(F("c4.nc.fp")) + "</textarea></label>" : "") +
      (o.nt.indexOf("tu") >= 0 ? '<label class="kh-cau" style="margin-top:8px"><span>Dán tin nhắn, bình luận, đánh giá của khách (mỗi dòng một ý, che tên và số điện thoại)</span><textarea rows="5" data-f="c4.nc.tu"' + dis + ' placeholder="Chị 60kg mặc size gì em?\nLần trước mua chỗ khác mặc 1 lần là xù\nShip về Hà Nội mấy ngày shop?">' + esc(F("c4.nc.tu")) + "</textarea></label>" : "") +
      (o.nt.indexOf("gg") >= 0 ? '<label class="kh-cau" style="margin-top:8px"><span>Khu vực tìm cửa hàng trên Google Maps</span><input class="kh-yc" data-f="c4.nc.kv"' + dis + ' value="' + esc(o.kv) + '" placeholder="Ví dụ: Quận 3, TP.HCM"></label>' : "") + "</div></div>";
    h += '<div class="nc-buoc"><b>4</b><div><h4>Số lượng cần đọc</h4><div class="nc-so"><label>Số bài, video mỗi nền tảng<input type="number" min="1" max="20" data-f="c4.nc.sb"' + dis + ' value="' + o.sb + '"></label>' +
      '<label>Số bình luận mỗi bài<input type="number" min="10" max="200" step="10" data-f="c4.nc.sl"' + dis + ' value="' + o.sl + '"></label></div><div id="nc-gia">' + veNCGia(o) + "</div></div></div>";
    h += '<div class="nc-buoc"><b>5</b><div><h4>📋 Câu lệnh AI Agent sẽ chạy</h4><div class="nc-lenh-khung' + (NC_MO ? " mo" : "") + '"><div class="nc-lenh" id="nc-lenh">' + esc(ncLenh(o)) + '</div><button class="nc-mo" data-nc="mo-lenh">' + (NC_MO ? "Thu gọn ▴" : "Xem đầy đủ ▾") + "</button></div>" +
      '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn chinh" data-nc="chay"' + (ncDuChay(o) ? "" : " disabled") + ">🔎 AI Agent bắt đầu nghiên cứu</button>" +
      (AP.dang === "nc" ? '<span class="dang-cho">AI Agent đang tìm và đọc bình luận, khoảng 2 đến 5 phút…</span>' : "") + "</div></div></div>";
    h += "</details>";
    if (tho) h += trangQuet(tho) + ((tho.muc || []).length ? '<details><summary class="goi-y" style="cursor:pointer">Xem 15 bình luận nhiều like nhất</summary><ul class="goi-y">' + tho.muc.slice(0, 15).map(function (m) { return "<li>" + esc(m.x) + (m.like ? " (" + m.like + " like)" : "") + (m.n ? " · " + esc(m.n) : "") + "</li>"; }).join("") + "</ul></details>" + veDungDuLieu(sua) : "");
    return h;
  }
  var NC_MO = false, NC_CHUOI = 0, NC_TUY = false;
  // Sau khi quét: nói rõ dữ liệu lưu ở đâu, dùng làm gì, và cho bấm làm ngay các thẻ dùng dữ liệu này.
  function veDungDuLieu(sua) {
    return '<div class="nc-dung"><b>📦 Dữ liệu này đã lưu vào bài làm và Bộ não của anh/chị</b><p>Các bước sau đọc trực tiếp những bình luận này: dựng tệp khách (nỗi đau, khao khát, lý do mua, chần chừ, câu nói thật), chọn tệp ưu tiên và bản đồ thông điệp. Sau này cộng sự viết nội dung, quảng cáo, tư vấn cũng dùng lại đúng câu chữ của khách.</p>' +
      (sua ? '<div class="hanh-dong"><button class="ca-btn chinh nho" data-nc="ca-4"' + (KHUNG_DANG ? " disabled" : "") + '>✨ AI dựng tệp và làm tiếp các bước từ dữ liệu này</button>' + "</div>" : "") + "</div>";
  }
  function ncClick(v) {
    if (v === "ca-4") { chayB3(["tep", "uu_tien", "thong_diep"]); return; }
    if (v === "bo-qua") { var bo = F("c4.nc.bo") !== "1"; datF("c4.nc.bo", bo ? "1" : ""); veBai();
      if (bo && !((X("c4") || {}).tep || []).length) { toast("AI Agent đang dựng 3 tệp khách hàng từ hồ sơ (giả định)…"); aiThe(4, "tep", "", false, function () { var el = $("kt-tep"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }); }
      return; }
    if (v === "mo-lenh") { NC_MO = !NC_MO; var k = document.querySelector(".nc-lenh-khung"); if (k) { k.classList.toggle("mo", NC_MO); k.querySelector(".nc-mo").textContent = NC_MO ? "Thu gọn ▴" : "Xem đầy đủ ▾"; } return; }
    if (v === "goi-y") {
      var o = ncLay(); KHUNG_DANG = "nc-gy"; veBai();
      goiAI("goi_y_nc", 4, "Nền tảng đang chọn: " + (o.nt.join(", ") || "chưa chọn") + "\nTừ khóa: " + (o.kw.join("; ") || "chưa có") + "\nKhu vực: " + (o.kv || "chưa có"), o.mong, function (kq) {
        var nt = (kq.nen_tang || []).filter(function (x) { return /^(tt|yt|fb|gg|ig|gs)$/.test(x); });
        if (nt.length) datF("c4.nc.nt", nt.join(","));
        if ((kq.tu_khoa || []).length) datF("c4.nc.kw", kq.tu_khoa.slice(0, 3).join("\n"));
        if (kq.khu_vuc) datF("c4.nc.kv", String(kq.khu_vuc));
        if (+kq.so_bai) datF("c4.nc.sb", String(Math.max(1, Math.min(20, +kq.so_bai))));
        if (+kq.so_bl) datF("c4.nc.sl", String(Math.max(10, Math.min(200, +kq.so_bl))));
        if (kq.yeu_cau && !F("c4.nc.mong").trim()) datF("c4.nc.mong", String(kq.yeu_cau));
        datX("c4_nc_gy", { ly_do: kq.ly_do || "", yeu_cau: kq.yeu_cau || "" }); toast("AI Agent đã gợi ý, anh/chị xem và chỉnh lại nếu cần.");
      });
      return;
    }
    if (v === "tk") {
      var o3 = ncLay(); KHUNG_DANG = "nc-tk"; veBai();
      goiAI("goi_y_tk", 4, "Nền tảng đang chọn: " + (o3.nt.map(function (k) { return (NC_NT.filter(function (x) { return x[0] === k; })[0] || [0, k])[1]; }).join(", ") || "chưa chọn") + "\nTừ khóa đang có: " + (o3.kw.join("; ") || "chưa có"), o3.mong, function (kq) {
        var ds = (kq.tu_khoa || []).map(function (x) { return typeof x === "string" ? { k: x } : { k: String(x.k || ""), vi_sao: String(x.vi_sao || "") }; }).filter(function (x) { return x.k.trim(); }).slice(0, 10);
        datX("c4_nc_tk", ds); toast(ds.length ? "Đã có " + ds.length + " từ khóa gợi ý." : "AI chưa gợi ý được, thử lại.", !ds.length);
      });
      return;
    }
    if (v === "chay") {
      var o2 = ncLay(); if (!ncDuChay(o2)) return;
      var ap = o2.nt.filter(function (k) { return k !== "tu"; }), tuDan = o2.nt.indexOf("tu") >= 0 ? dong(F("c4.nc.tu")).slice(0, 400).map(function (x) { return { x: x.slice(0, 400), like: 0, sao: 0, n: "Anh/chị tự dán" }; }) : [];
      var xong = function (kq) {
        var tat = tuDan.slice(); (kq || []).forEach(function (x) { (x.muc || []).forEach(function (m) { tat.push(m); }); });
        tat.sort(function (a, b) { return (b.like || 0) - (a.like || 0); });
        var nguon = (kq || []).map(function (x) { return { nguon: x.nguon, loai: x.loai, so: (x.muc || []).length, so_bai: x.so_bai || 0, loi: x.loi || "" }; });
        if (tuDan.length) nguon.unshift({ nguon: "Tự dán", loai: "tu", so: tuDan.length, so_bai: 0, loi: "" });
        datX("c4_tho", { luc: bayGio(), yc: ncLenh(o2), nguon: nguon, muc: tat.slice(0, 500) });
        toast("Đã có " + tat.length + " bình luận, đánh giá. AI Agent đang dựng 3 tệp khách hàng từ dữ liệu này…"); veBai();
        if (!((X("c4") || {}).tep || []).length) aiThe(4, "tep", "", false, function () { var el = $("kt-tep"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); });
      };
      if (!ap.length) { xong([]); return; }
      var t = ncTinh(o2); if (!daXN("nc", "Chạy nghiên cứu trên " + t.dong.map(function (d) { return d.ten; }).join(", ") + ", đọc tối đa " + TC.hienSo(t.bl) + " bình luận.\nChi phí dự tính: " + tienUSD(t.usd) + " trên tài khoản Apify của anh/chị.\nTiếp tục?", function () { ncClick("chay"); }, { nut: "Chạy nghiên cứu", tieu: "Chạy nghiên cứu bằng Apify" })) return;
      AP.dang = "nc"; veBai();
      fetch("/tisa-coach/api/apify/nghien-cuu", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ nen_tang: ap, tu_khoa: o2.kw, fanpage: o2.fp, khu_vuc: o2.kv, so_bai: o2.sb, so_bl: o2.sl }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          AP.dang = "";
          if (!j.ok) { if (j.can_token) AP.co = false; toast(j.error || "Chưa nghiên cứu được.", true); veBai(); return; }
          xong(j.kq);
        }, function () { AP.dang = ""; toast("Mất kết nối khi nghiên cứu.", true); veBai(); });
    }
  }
  function duLieuThat(n) { return n === 4 ? ((X("c4_tho") || {}).yc ? "YÊU CẦU NGHIÊN CỨU: " + X("c4_tho").yc + "\n" : "") + ((X("c4_tho") || {}).muc || []).map(function (m) { return "- " + m.x + (m.like ? " [" + m.like + " like]" : "") + (m.sao ? " [" + m.sao + " sao]" : "") + (m.n ? " (" + m.n + ")" : ""); }).join("\n") : ""; }
  function goiAI(kieu, n, du, cau, xong) {
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: n, du_lieu: du, cau_hoi: cau || "" }) })
      .then(function (r) { return r.json(); }).then(function (j) { KHUNG_DANG = ""; if (!j.ok || !j.ket_qua) { toast(j.error || "AI chưa làm được, thử lại.", true); veBai(); return; } xong(j.ket_qua); veBai(); veTroLy(); },
        function () { KHUNG_DANG = ""; toast("Mất kết nối.", true); veBai(); });
  }
  function aiThe(n, tid, yc, them, sau) {
    var K = khung(n), t = K.the.filter(function (x) { return x.id === tid; })[0]; if (!t) return;
    var k = X(K.luu) || {}, hien = {}; (t.khoa || []).forEach(function (x) { if (k[x] != null) hien[x] = k[x]; });
    var that = duLieuThat(n);
    var them3 = n === 4 ? ngCanh3(tid, k) : "";
    var du = "PHẦN: " + t.ten + "\nMỤC ĐÍCH: " + t.mo_ta + them3 + "\nCÂU TRẢ LỜI CỦA HỌC VIÊN:\n" + t.cau.map(function (c) { return "- " + c.hoi + "\n  " + (traLoi(n, t, c).trim() || "(chưa trả lời)"); }).join("\n") +
      (that ? "\n\nDỮ LIỆU THẬT TỪ THỊ TRƯỜNG (bình luận, đánh giá quét bằng Apify):\n" + that : "\n\nCHƯA CÓ DỮ LIỆU QUÉT: dựa vào câu trả lời và hiểu biết thị trường Việt Nam, đây là giả định cần kiểm chứng.") +
      (them ? "\n\nCÁC TỆP ĐÃ CÓ (không lặp lại):\n" + JSON.stringify(hien).slice(0, 8000) + (yc === "__3" ? "\n\nVIỆC RIÊNG: dựng THÊM ĐÚNG 3 TỆP KHÁCH HÀNG MỚI, khác hẳn các tệp đã có (khác nhóm tuổi, hoàn cảnh, lý do mua hoặc kênh). Mảng tep chỉ chứa 3 tệp mới." :
          "\n\nVIỆC RIÊNG: chỉ dựng THÊM ĐÚNG 1 TỆP KHÁCH HÀNG MỚI theo mô tả: " + yc + ". Mảng tep chỉ chứa 1 tệp mới đó.") :
        yc && !rongGT(hien) ? "\n\nKẾT QUẢ HIỆN CÓ (chỉnh lại theo yêu cầu, giữ nguyên phần không được nhắc tới):\n" + JSON.stringify(hien).slice(0, 8000) : "") +
      "\n\nKHUÔN JSON: " + t.dang + (t.ghi ? "\nYÊU CẦU THÊM: " + t.ghi : "");
    KHUNG_DANG = (them ? "them:" : yc ? "chinh:" : "the:") + n + ":" + tid; veBai();
    goiAI("the_ai", n, du, them ? "" : yc, function (kq) {
      var moi = JSON.parse(JSON.stringify(X(K.luu) || {}));
      if (them) moi.tep = (moi.tep || []).concat((kq.tep || []).slice(0, yc === "__3" ? 3 : 1));
      else (t.khoa || []).forEach(function (x) { if (kq[x] != null) moi[x] = kq[x]; });
      if (tid === "uu_tien" && moi.uu_tien) datF("c4.chon", (moi.uu_tien.de_xuat || [1]).join(","));
      if (n === 4) dongBoC4(moi);
      if (n === 8 && tid === "tu_van" && moi.tu_van && (moi.tu_van.cong_su || []).length) { var c8 = JSON.parse(JSON.stringify(X("c8") || {})); c8.cong_su = moi.tu_van.cong_su; datX("c8", c8); }
      if (n === 4) moi.nguon = that ? "that" : (moi.nguon === "that" ? "that" : "gia_dinh");
      datX(K.luu, moi); if (n === 4) datX("c4_luc", bayGio());
      toast(them ? (yc === "__3" ? "Đã gợi ý thêm 3 tệp. Bỏ tích hoặc xóa tệp không hợp." : "Đã thêm 1 tệp khách hàng.") : yc ? "AI đã chỉnh theo ý anh/chị." : "Xong phần " + t.ten + ".");
      if (sau) setTimeout(sau, 50);
    });
  }
  // Sửa tại chỗ cho mọi kết quả: data-ks="<khóa x>.<đường>".
  var ksHen = null;
  function ksGoc(duong) { var a = duong.split("."), goc = a.shift(); return { goc: goc, con: a.join(".") }; }
  function ksBan(goc) { return JSON.parse(JSON.stringify(X(goc) || (/^gv/.test(goc) ? [] : {}))); }
  function ksGo(el) {
    var p = ksGoc(el.dataset.ks), b = ksBan(p.goc), d = tvDuong(b, p.con); d.cha[d.k] = el.innerText.replace(/\n{3,}/g, "\n\n").trim();
    if (typeof d.cha[d.k] === "string" && /^(muc|diem)$/.test(d.k) && /^\d+$/.test(d.cha[d.k])) d.cha[d.k] = +d.cha[d.k];
    D.hs_main.x = D.hs_main.x || {}; D.hs_main.x[p.goc] = b; clearTimeout(ksHen); ksHen = setTimeout(function () { datX(p.goc, X(p.goc)); }, 600);
  }
  function ksThem(duong) {
    var p = ksGoc(duong), b = ksBan(p.goc), d = tvDuong(b, p.con + ".x"), ds = d.cha;
    var mau = ds.length ? JSON.parse(JSON.stringify(ds[0])) : "";
    (function rong(o) { if (o && typeof o === "object") Object.keys(o).forEach(function (k) { if (Array.isArray(o[k])) o[k] = typeof o[k][0] === "string" ? [""] : []; else if (typeof o[k] === "object") rong(o[k]); else o[k] = typeof o[k] === "number" ? 5 : ""; }); })(mau);
    ds.push(typeof mau === "object" ? mau : ""); datX(p.goc, b); veBai();
  }
  function ksXoa(duong) { var p = ksGoc(duong), b = ksBan(p.goc), d = tvDuong(b, p.con); if (Array.isArray(d.cha)) d.cha.splice(+d.k, 1); else delete d.cha[d.k]; datX(p.goc, b); veBai(); }
  // ---- gỡ vướng: x.gv<n> = [{id, van_de, anh_huong, da_thu, gp: {giai_phap, de_xuat}, chon, ke_hoach}]
  function veVuong(n, sua) {
    var gv = X("gv" + n) || [];
    var h = '<div class="the"><h3>🧩 Gỡ vướng</h3><p class="goi-y">Ngoài các câu hỏi ở phần Làm cùng AI, chặng này anh/chị còn vướng gì thì ghi vào đây, mỗi vấn đề một thẻ. AI Agent đưa ra 10 giải pháp, chấm điểm và đề xuất 3 cách hợp nhất; anh/chị chọn 1 cách để AI lên kế hoạch triển khai chi tiết.</p>' +
      (sua ? '<button class="ca-btn chinh" data-gv-them="1">+ Thêm vấn đề</button>' : "") + "</div>";
    if (!gv.length) return h + '<p class="goi-y" style="text-align:center">Chưa có vấn đề nào. Ví dụ: "Không biết khách thật sự của mình là ai vì bán cho đủ kiểu người".</p>';
    return h + gv.map(function (g, i) {
      var p = "gp:" + n + ":" + i, q = "tk:" + n + ":" + i, gp = g.gp || {}, dsg = gp.giai_phap || [], de = gp.de_xuat || [];
      var o = '<div class="the kh-vd"><h3><span class="kh-so">' + (i + 1) + "</span>Vấn đề " + (i + 1) + (sua ? '<span class="kh-tt"><button class="ai-nho tv-xoa" data-gv-xoa="' + i + '" title="Xóa vấn đề">×</button></span>' : "") + "</h3>" +
        [["van_de", "Vấn đề đang gặp", "Ví dụ: quảng cáo ra nhiều tin nhắn nhưng khách hỏi giá xong im"], ["anh_huong", "Ảnh hưởng thế nào tới doanh thu, thời gian?", "Ví dụ: mất khoảng 60% khách hỏi, tốn 3 triệu quảng cáo mỗi tuần"], ["da_thu", "Đã thử cách gì rồi?", "Ví dụ: giảm giá 10%, không cải thiện"]].map(function (f) {
          return '<label class="kh-cau"><span>' + f[1] + '</span><textarea rows="2" data-gv="' + i + "." + f[0] + '"' + (sua ? "" : " disabled") + ' placeholder="' + esc(f[2]) + '">' + esc(g[f[0]] || "") + "</textarea></label>" + nutGoiY(i + "." + f[0], f[1].replace(" *", ""), sua);
        }).join("") +
        '<div class="hanh-dong"><button class="ca-btn chinh" data-gv-gp="' + i + '"' + (sua && (g.van_de || "").trim() ? "" : " disabled") + ">✨ " + (dsg.length ? "AI Agent tìm lại 10 giải pháp" : "AI Agent: 10 giải pháp") + "</button>" + (KHUNG_DANG === p ? '<span class="dang-cho">AI Agent đang nghĩ giải pháp, khoảng 1 phút…</span>' : "") + "</div>";
      if (dsg.length) {
        o += '<h4>⭐ 3 giải pháp phù hợp nhất</h4><div class="kh-top3">' + de.slice(0, 3).map(function (d) {
          var s = dsg[(+d.so || 1) - 1] || {}, idx = (+d.so || 1) - 1;
          return '<div class="kh-gp' + (g.chon === idx ? " chon" : "") + '"><b>#' + (idx + 1) + " " + esc(s.ten || "") + "</b><p>" + esc(s.cach || "") + '</p><p class="goi-y">Vì sao hợp: ' + esc(d.ly_do || "") + "</p>" +
            '<div class="kh-diem">Tác động <b>' + esc(s.tac_dong || "") + "</b> · Chi phí <b>" + esc(s.chi_phi || "") + "</b> · " + esc(s.thoi_gian || "") + "</div>" +
            (sua ? '<button class="ca-btn ' + (g.chon === idx ? "xanh" : "vien") + '" data-gv-chon="' + i + ":" + idx + '">' + (g.chon === idx ? "✓ Đang triển khai cách này" : "Chọn cách này") + "</button>" : "") + "</div>";
        }).join("") + "</div>" +
          '<details><summary class="goi-y" style="cursor:pointer">Xem đủ 10 giải pháp và điểm chấm</summary><table class="ct kh-bang"><tr><th>#</th><th>Giải pháp</th><th>Tác động</th><th>Chi phí</th><th>Thời gian</th><th>Điểm</th><th></th></tr>' + dsg.map(function (s, j) {
            return "<tr" + (g.chon === j ? ' class="chon"' : "") + "><td>" + (j + 1) + "</td><td><b>" + esc(s.ten || "") + "</b><br><small>" + esc(s.cach || "") + "</small></td><td>" + esc(s.tac_dong || "") + "</td><td>" + esc(s.chi_phi || "") + "</td><td>" + esc(s.thoi_gian || "") + "</td><td><b>" + esc(s.diem || "") + "</b></td><td>" +
              (sua ? '<button class="ai-nho" data-gv-chon="' + i + ":" + j + '">Chọn</button>' : "") + "</td></tr>";
          }).join("") + "</table></details>";
      }
      if (g.chon != null && dsg[g.chon]) {
        o += '<div class="kh-kq-the"><div class="kh-kq-dau"><b>🚀 Kế hoạch triển khai: ' + esc(dsg[g.chon].ten || "") + "</b>" + (g.ke_hoach ? '<button class="ai-nho" data-ghim="gv:' + i + '">📌 Ghim vào ghi chú</button>' : "") + "</div>" +
          (KHUNG_DANG === q ? '<span class="dang-cho">AI Agent đang lên kế hoạch…</span>' : g.ke_hoach ? (SUA_K["gv" + n + ":" + i] ? veGT(g.ke_hoach, "gv" + n + "." + i + ".ke_hoach", true, "") : veKeHoach(g.ke_hoach)) + nutSuaAI("gv" + n + ":" + i, "gv:" + i, sua, false) :
            (sua ? '<button class="ca-btn chinh" data-gv-tk="' + i + '">✨ AI Agent lên kế hoạch triển khai</button>' : "")) + "</div>";
      }
      return o + "</div>";
    }).join("");
  }
  // Kế hoạch triển khai: trình bày dạng lộ trình từng bước cho dễ đọc (chế độ sửa vẫn dùng ô sửa chung).
  function veKeHoach(k) {
    k = k || {};
    var ds = function (a) { return (Array.isArray(a) ? a : a ? [a] : []).filter(Boolean); };
    var h = "";
    if (k.muc_tieu) h += '<div class="kh-kh-mt"><span>🎯</span><div><b>Mục tiêu</b><p>' + esc(k.muc_tieu) + "</p></div></div>";
    if (k.viec_hom_nay) h += '<div class="kh-kh-nay"><span>⚡</span><div><b>Làm ngay hôm nay</b><p>' + esc(k.viec_hom_nay) + "</p></div></div>";
    var buoc = ds(k.buoc);
    if (buoc.length) h += '<h4 class="kh-kh-h">🗺 Các bước (' + buoc.length + ")</h4><ol class=\"kh-kh-tl\">" + buoc.map(function (b, i) {
      b = typeof b === "object" ? b : { viec: String(b) };
      var ten = String(b.ten || "").trim(), noi = String(b.viec || "").trim();
      if (!ten) { // bản cũ chưa có tên bước: câu đầu làm tên, phần còn lại làm nội dung
        var m = noi.match(/^(.{6,90}?[.:])\s+([\s\S]+)$/);
        if (noi.length > 90 && m) { ten = m[1].replace(/[.:]$/, ""); noi = m[2]; } else { ten = noi; noi = ""; }
      }
      return '<li><div class="kh-kh-so">' + (i + 1) + '</div><div class="kh-kh-bd"><div class="kh-kh-dau"><b>' + esc(ten) + "</b>" + (b.khi ? '<span class="kh-kh-khi">🗓 ' + esc(b.khi) + "</span>" : "") + "</div>" +
        (noi && noi !== ten ? "<p>" + esc(noi) + "</p>" : "") +
        '<div class="kh-kh-chan">' + (b.ai_lam ? "<span>👤 " + esc(b.ai_lam) + "</span>" : "") + (b.ket_qua ? "<span>✅ " + esc(b.ket_qua) + "</span>" : "") + "</div></div></li>";
    }).join("") + "</ol>";
    var kpi = ds(k.kpi);
    if (kpi.length) h += '<h4 class="kh-kh-h">📏 Theo dõi bằng</h4><div class="kh-kh-kpi">' + kpi.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>";
    var rr = ds(k.rui_ro);
    if (rr.length) h += '<h4 class="kh-kh-h">⚠️ Nếu gặp trục trặc</h4><div class="kh-kh-rr">' + rr.map(function (r) { r = typeof r === "object" ? r : { rui_ro: String(r) };
      return "<div><b>" + esc(r.rui_ro || "") + "</b>" + (r.cach_xu_ly ? "<p>→ " + esc(r.cach_xu_ly) + "</p>" : "") + "</div>"; }).join("") + "</div>";
    return '<div class="kh-kh">' + h + "</div>";
  }
  function moTaVD(g) { return "VẤN ĐỀ: " + (g.van_de || "") + "\nẢNH HƯỞNG: " + (g.anh_huong || "(chưa ghi)") + "\nĐÃ THỬ: " + (g.da_thu || "(chưa ghi)"); }
  function aiGiaiPhap(n, i) {
    var gv = X("gv" + n) || [], g = gv[i]; if (!g) return;
    KHUNG_DANG = "gp:" + n + ":" + i; veBai();
    goiAI("giai_phap", n, moTaVD(g), "", function (kq) { var b = ksBan("gv" + n); b[i].gp = kq; delete b[i].chon; delete b[i].ke_hoach; datX("gv" + n, b); toast("Đã có 10 giải pháp. Chọn 1 cách để lên kế hoạch."); });
  }
  function aiTrienKhai(n, i, yc) {
    var gv = X("gv" + n) || [], g = gv[i]; if (!g || g.chon == null) return;
    var s = ((g.gp || {}).giai_phap || [])[g.chon] || {};
    KHUNG_DANG = "tk:" + n + ":" + i; veBai();
    goiAI("trien_khai", n, moTaVD(g) + "\nGIẢI PHÁP ĐÃ CHỌN: " + (s.ten || "") + ". " + (s.cach || "") + (yc && g.ke_hoach ? "\nKẾ HOẠCH HIỆN CÓ (chỉnh theo yêu cầu, giữ phần không được nhắc tới): " + JSON.stringify(g.ke_hoach).slice(0, 6000) : ""), yc, function (kq) {
      var b = ksBan("gv" + n); b[i].ke_hoach = kq; datX("gv" + n, b); toast("Đã có kế hoạch triển khai.");
    });
  }
  // ---- ghi chú: ô tự do ghi.<n> và các mục đã ghim x.ghim<n>
  function textGhim(n, id) {
    if (/^gv:/.test(id)) { var g = (X("gv" + n) || [])[+id.slice(3)] || {}, s = ((g.gp || {}).giai_phap || [])[g.chon] || {}; return { ten: "Kế hoạch: " + (s.ten || ""), md: "Vấn đề: " + (g.van_de || "") + "\n\n" + mdTu(g.ke_hoach) }; }
    var K = khung(n), t = K.the.filter(function (x) { return x.id === id; })[0], k = X(K.luu) || {}, o = {};
    (t.khoa || []).forEach(function (x) { if (k[x] != null) o[x] = k[x]; });
    return { ten: t.ten, md: mdTu(o) };
  }
  function veGhi(n, sua) {
    var gh = X("ghim" + n) || [];
    return '<div class="the"><h3>📝 Ghi chú của anh/chị</h3><p class="goi-y">Ghi lại ý tưởng, điều học được, việc cần nhớ. Ghi chú tự đồng bộ vào Bộ não để dùng cho việc thật, và Trợ lý Coach đọc được.</p>' +
      '<textarea class="kh-ghi" rows="8" data-f="ghi.' + n + '"' + (sua ? "" : " disabled") + ' placeholder="Ví dụ: Khách sợ không vừa size nhất, cần quay video thử đồ cho người 60kg…">' + esc(F("ghi." + n)) + "</textarea></div>" +
      '<div class="the"><h3>📌 Đã ghim (' + gh.length + ")</h3>" + (gh.length ? gh.map(function (x, i) {
        return '<details class="kh-ghim"><summary><b>' + esc(x.ten) + '</b> <span class="goi-y">' + esc(luc(x.luc)) + "</span>" + (sua ? ' <button class="ai-nho tv-xoa" data-ghim-xoa="' + i + '">×</button>' : "") + '</summary><div class="bai-xem">' + md(x.md) + "</div></details>";
      }).join("") : '<p class="goi-y">Bấm 📌 ở kết quả AI để giữ lại ở đây.</p>') + "</div>";
  }
  // ---- tổng kết
  // ------------------------------------------------------------------ cộng sự từ chặng (V4.06)
  // Tab Tổng kết: AI đọc toàn bộ bài của chặng + hồ sơ, đề xuất cộng sự đã cá nhân hoá (lời dặn, tệp kiến thức, kỹ năng có trên máy,
  // điều cần nhớ, câu tự kiểm). Học viên xem, sửa, chọn công ty, bấm Tạo: POST /agents rồi /cong-ty/hoan-thien-cong-su.
  // Bật cho mọi chặng có bài làm (2 đến 12); chặng 1 Khởi động không có bài nên không có cộng sự.
  var CST_BAT = { 2: 1, 4: 1, 12: 1, 3: 1, 6: 1, 5: 1, 7: 1, 10: 1, 8: 1, 9: 1, 11: 1 };
  var CST_TEP = { 2: ["01-chan-doan-doanh-nghiep.md", "01b-danh-muc-san-pham.md", "01c-nhan-su-va-luong.md"], 4: ["03-chan-dung-khach-hang.md", "12-binh-luan-that-cua-khach.md"],
    12: ["11-pheu-san-pham.md"], 3: ["02-muc-tieu-tai-chinh.md"], 6: ["05-thuong-hieu-noi-dung.md"], 5: ["04-kenh-doi-thu-pheu.md"], 7: ["06-leadpage.md"],
    10: ["09-tu-van-chot-sale.md"], 8: ["07-crm-cham-soc-khach.md"], 9: ["08-quang-cao.md"], 11: ["10-do-luong.md"] };
  var CST = { dang: 0, cty: null, kn: null, tao: "", tam: {}, tamDa: {} };
  // Vai thầy (xem bài mẫu, xem như học viên) hay bài chỉ xem thì không ghi được vào bài học viên: giữ kết quả trong trang (CST.tam).
  function cstBo(n) { return (X("cs_tk") || {})[n] || CST.tam[n]; }
  function cstDa() { return Object.assign({}, CST.tamDa, X("cong_su") || {}); }
  function cstLuuBo(b, n) { if (chiXem) { CST.tam[n] = b[n]; return; } datX("cs_tk", b); CST.tam[n] = b[n]; }
  function cstBan() { var b = JSON.parse(JSON.stringify(X("cs_tk") || {})); Object.keys(CST.tam).forEach(function (k) { if (!b[k]) b[k] = JSON.parse(JSON.stringify(CST.tam[k])); }); return b; }
  function cstDuLieu(n) {
    var t = {}; try { t = tepBoNao(); } catch (e) { t = {}; }
    var c = CH(n), K = khung(n) || {};
    return "CHẶNG " + SO(n) + ": " + c.ten + "\nMục tiêu chặng: " + (c.muc_tieu || "") + "\nĐầu ra: " + (c.dau_ra || []).join("; ") +
      (K.ly_thuyet && K.ly_thuyet.lam_gi ? "\nViệc của chặng: " + K.ly_thuyet.lam_gi : "") + "\n\n" +
      (CST_TEP[n] || []).map(function (f) { return t[f] || ""; }).filter(Boolean).join("\n\n---\n\n") +
      // Dữ liệu gốc của chặng: vài chặng lưu thêm ở khoá riêng mà tệp bộ não chưa đọc (ví dụ bảng CRM c_crm, chặng 6 chia phần c6b).
      (function () { var g = [K.luu, n === 6 ? "c6b" : "", n === 8 ? "c8" : "", n === 7 ? "c7_web" : ""].filter(Boolean).map(function (k) { var v = X(k); return v ? "### " + k + "\n" + mdTu(v) : ""; }).filter(Boolean).join("\n\n");
        return g ? "\n\n---\n\n## Dữ liệu gốc của chặng\n" + g.slice(0, 12000) : ""; })() +
      (function () { var K2 = khung(n); if (!K2) return ""; var d = []; K2.the.forEach(function (t) { (t.cau || []).forEach(function (c) { var v = F("k" + n + "." + t.id + "." + c.id).trim(); if (v) d.push("- " + t.ten + " / " + c.hoi + ": " + v.slice(0, 1500)); }); });
        if (n === 6) DL.TH_PHAN.forEach(function (p) { var v = F("th.mm." + p[0]).trim(); if (v) d.push("- " + p[2] + " (mong muốn): " + v.slice(0, 1500)); });
        return d.length ? "\n\n## Câu trả lời học viên tự ghi\n" + d.join("\n").slice(0, 8000) : ""; })() +
      (F("bai." + n).trim() && (CST_TEP[n] || []).every(function (f) { return (t[f] || "").indexOf(F("bai." + n).trim().slice(0, 40)) < 0; }) ? "\n\n## Bài làm\n" + F("bai." + n).trim() : "");
  }
  function cstNapPhu() {
    var p = [];
    if (CST.kn == null) p.push(fetch("/skills?brain=brain", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : { skills: [] }; })
      .then(function (j) { CST.kn = (j.skills || []).filter(function (s) { return s.enabled !== false; }).map(function (s) { return { slug: s.slug, mo_ta: s.description || s.desc || s.name || "" }; }); }, function () { CST.kn = []; }));
    if (CST.cty == null) p.push(fetch("/cong-ty?brain=brain", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : { ds: [] }; })
      .then(function (j) { CST.cty = j.ds || []; }, function () { CST.cty = []; }));
    return Promise.all(p);
  }
  function cstChangXong(n) {
    var K = khung(n); if (!K) return false;
    return changCoBai(n) || K.dau_ra.every(function (d) { var t = K.the.filter(function (x) { return x.id === d[1]; })[0] || (d[1] === "nhom_tat_ca" ? { id: "nhom_tat_ca" } : null); return t && theXong(n, t); });
  }
  // V4.08: trước đây trang chỉ đọc r.json(): máy chủ, đường hầm trả trang lỗi (hết giờ) hay AI trả thiếu thì nút xoay rồi tắt, chỉ một thông báo
  // chớp qua. Giờ đọc an toàn, giới hạn 11 phút, lỗi ghi lại ngay dưới nút (CST.loi) để học viên biết vì sao và bấm lại.
  function cstHoi(n) {
    var ctl = window.AbortController ? new AbortController() : null, hen = ctl ? setTimeout(function () { ctl.abort(); }, 660000) : 0;
    return cstNapPhu().then(function () {
      return fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify({ kieu: "cs_chang", ma: n, chang: n, ho_so: hoSo("cs_chang"), du_lieu: cstDuLieu(n), ky_nang_co: CST.kn || [] }) });
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = JSON.parse(t); } catch (e) { j = null; }
        if (j && typeof j === "object") return j;
        return { ok: false, error: r.status === 524 || r.status === 504 || r.status === 502 ? "Đường truyền ngắt khi đang chờ AI (AI làm lâu hơn đường truyền cho phép). Bấm lại giúp em, hoặc mở Coach ngay trên máy cài TISA BOT." : "Máy chủ trả lỗi " + r.status + ". Bấm lại giúp em." };
      });
    }, function (e) { return { ok: false, error: e && e.name === "AbortError" ? "AI làm quá 11 phút chưa xong nên em dừng chờ. Bấm lại giúp em." : "Mất kết nối tới máy chủ. Kiểm tra mạng rồi bấm lại." }; })
      .then(function (j) {
        clearTimeout(hen);
        var ds = j && j.ok && j.ket_qua && Array.isArray(j.ket_qua.cong_su) ? j.ket_qua.cong_su : [];
        if (j && j.ok && !ds.length) return { ok: false, loi: "AI chưa soạn được cộng sự đủ chi tiết. Bấm lại giúp em." };
        return j && j.ok ? { ok: true, ds: ds } : { ok: false, loi: (j && j.error) || "AI chưa soạn được cộng sự, bấm lại giúp em." };
      });
  }
  function cstGoi(n) {
    CST.dang = n; CST.loi = CST.loi || {}; delete CST.loi[n]; CST.bd = CST.bd || {}; CST.bd[n] = Date.now(); veBai();
    cstHoi(n).then(function (k) {
      if (CST.dang === n) CST.dang = 0;
      if (!k.ok) { CST.loi[n] = k.loi; toast(k.loi, true); veBai(); return; }
      var b = cstBan(); b[n] = { luc: bayGio(), ds: k.ds }; cstLuuBo(b, n); veBai();
      toast("AI đã soạn " + k.ds.length + " cộng sự. Xem, sửa rồi bấm Tạo.");
    }).catch(function (e) { if (CST.dang === n) CST.dang = 0; CST.loi[n] = "Trang gặp lỗi khi hiện kết quả (" + ((e && e.message) || e) + "). Tải lại trang rồi bấm lại."; veBai(); });
  }
  function cstGiaTri(n, i) {
    var o = JSON.parse(JSON.stringify((cstBo(n) || {}).ds[i])), g = function (f) { return document.querySelector('[data-cstf="' + n + ":" + i + ":" + f + '"]'); };
    ["ten", "vai_tro", "huong_dan"].forEach(function (f) { var e = g(f); if (e) o[f] = e.value.trim(); });
    var tl = g("tai_lieu"); if (tl) o.tai_lieu = { ten: (o.tai_lieu || {}).ten, noi_dung: tl.value.trim() };
    var gn = g("ghi_nho"); if (gn) o.ghi_nho = gn.value.split("\n").map(function (x) { return x.replace(/^[-•]\s*/, "").trim(); }).filter(Boolean);
    o.ky_nang = Array.prototype.slice.call(document.querySelectorAll('[data-cstk="' + n + ":" + i + '"]')).filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
    var ct = g("cong_ty"); o.cong_ty = ct ? ct.value : "";
    return o;
  }
  function cstLuuSua(n, i) {
    var b = cstBan(); if (!b[n] || !b[n].ds[i]) return;
    var o = cstGiaTri(n, i); delete o.cong_ty; b[n].ds[i] = o; cstLuuBo(b, n);
  }
  // Gửi một cộng sự lên TISA BOT. capNhat = slug cộng sự đã có (ghi đè lời dặn, vai trò, kỹ năng; giữ công ty, avatar).
  function cstGui(n, i, o, capNhat, lan) {
    lan = lan || 0;
    var phan = [o.huong_dan];
    if ((o.nhiem_vu || []).length) phan.push("## Nhiệm vụ\n" + o.nhiem_vu.map(function (x) { return "- " + x; }).join("\n"));
    if ((o.khong_lam || []).length) phan.push("## Không được làm\n" + o.khong_lam.map(function (x) { return "- " + x; }).join("\n"));
    if ((o.cau_mau || []).length) phan.push("## Chủ thường giao việc kiểu này\n" + o.cau_mau.map(function (x) { return "- " + x; }).join("\n"));
    var fd = new FormData(), ten = lan ? o.ten + " " + (lan + 1) : o.ten;
    fd.append("name", ten); fd.append("role", o.vai_tro || ""); fd.append("slug", capNhat || ""); fd.append("brain", "brain");
    fd.append("skills", (o.ky_nang || []).join(",")); fd.append("prompt", phan.join("\n\n"));
    fd.append("tags", JSON.stringify(["Đội Quân AI", "Coach 1:1", "Chặng " + SO(n)])); fd.append("reasoning", "medium");
    return fetch("/agents", { method: "POST", credentials: "same-origin", body: fd }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._st = r.status; return j; }); }).then(function (j) {
      if (j._st === 409 && !capNhat && lan < 4) return cstGui(n, i, o, "", lan + 1);
      if (j._st === 401 || j._st === 403) return { ok: false, error: "Chỉ chủ máy (đã đăng nhập TISA BOT) mới tạo được cộng sự." };
      var slug = j.slug || capNhat;
      if (!j.ok || !slug) return { ok: false, error: j.error || j.detail || "Chưa tạo được cộng sự." };
      return fetch("/cong-ty/hoan-thien-cong-su", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
        body: JSON.stringify({ brain: "brain", slug: slug, cong_ty: capNhat ? null : (o.cong_ty || ""), giu_cong_ty: !!capNhat, tai_lieu: o.tai_lieu || {}, ghi_nho: o.ghi_nho || [], chang: String(SO(n)) }) })
        .then(function (r) { return r.json().catch(function () { return {}; }); }, function () { return { ok: false, loi: ["mất kết nối khi gắn tài liệu"] }; })
        .then(function (h) {
          var cu = cstDa()["tk" + n + ":" + i] || {};
          var moi = { slug: slug, ten: ten, luc: bayGio(), cong_ty: capNhat ? (cu.cong_ty || "") : (o.cong_ty || "") };
          CST.tamDa["tk" + n + ":" + i] = moi;
          if (!chiXem) { var da = Object.assign({}, X("cong_su") || {}); da["tk" + n + ":" + i] = moi; datX("cong_su", da); }
          var loi = (h.loi || []).concat(h.ok === false && h.error ? [h.error] : []);
          return { ok: true, slug: slug, ten: ten, loi: loi };
        });
    }, function () { return { ok: false, error: "Mất kết nối." }; });
  }
  function cstTao(n, i, nut, capNhat) {
    var o = cstGiaTri(n, i), key = "tk" + n + ":" + i;
    if (!o.ten || o.ten.length < 2) { toast("Đặt tên cho cộng sự trước.", true); return; }
    if ((o.huong_dan || "").length < 100) { toast("Lời dặn quá ngắn.", true); return; }
    cstLuuSua(n, i);
    CST.tao = key; veBai();
    cstGui(n, i, o, capNhat).then(function (k) {
      CST.tao = ""; veBai();
      if (!k.ok) { toast(k.error, true); return; }
      var them = k.loi.length ? " (" + k.loi.join("; ") + ")" : "";
      toast((capNhat ? "Đã cập nhật cộng sự " : "Đã tạo cộng sự ") + k.ten + ". Mở Hỏi chuyên gia để giao việc." + them, !!them);
    });
  }
  function veCsChang(n) {
    if (!CST_BAT[n]) return "";
    var xong = cstChangXong(n), bo = cstBo(n), da = cstDa(), thay = ADMIN || CFG.thu_hv;
    var h = '<h4>🤖 Cộng sự cho chặng này</h4><p class="goi-y">AI đọc toàn bộ bài chặng ' + SO(n) + " và hồ sơ của anh/chị, soạn sẵn cộng sự hiểu đúng doanh nghiệp: vai trò, kỹ năng, lời dặn, tệp kiến thức. Xem, sửa rồi bấm Tạo là cộng sự vào làm việc ngay.</p>";
    if (CST.dang === n || (CST.hang || []).indexOf(n) >= 0) { var gs = CST.dang === n && (CST.bd || {})[n] ? Math.floor((Date.now() - CST.bd[n]) / 1000) : -1;
      h += '<div class="hanh-dong"><span class="dang-cho" data-cst-cho="' + n + '">AI đang đọc bài và soạn cộng sự, thường 1 đến 4 phút' + (gs >= 0 ? " (đã " + Math.floor(gs / 60) + ":" + ("0" + gs % 60).slice(-2) + ")" : "") + "…</span></div>";
      if (CST.dang === n && !CST.dongHo) CST.dongHo = setInterval(function () { var e = document.querySelector('[data-cst-cho="' + CST.dang + '"]'); if (!CST.dang) { clearInterval(CST.dongHo); CST.dongHo = 0; return; } if (e && CST.bd[CST.dang]) { var g = Math.floor((Date.now() - CST.bd[CST.dang]) / 1000); e.textContent = "AI đang đọc bài và soạn cộng sự, thường 1 đến 4 phút (đã " + Math.floor(g / 60) + ":" + ("0" + g % 60).slice(-2) + ")…"; } }, 1000); }
    else h += '<div class="hanh-dong"><button class="ca-btn chinh" data-cst-goi="' + n + '"' + (xong ? "" : " disabled") + ">✨ " + (bo ? "Gợi ý lại cộng sự" : "Gợi ý cộng sự cho chặng này") + "</button>" +
      ((CST.loi || {})[n] ? '<div class="cst-loi">⚠️ ' + esc(CST.loi[n]) + "</div>" : "") +
      (!xong ? '<span class="goi-y" style="margin:0">Trả lời ít nhất một phần ở tab Làm cùng AI (hoặc ghi bài làm) để mở nút này.</span>' : "") + "</div>" +
      (thay ? '<p class="goi-y">Anh/chị đang xem ở vai thầy: cộng sự tạo ở đây sẽ nằm trên TISA BOT của máy này. Học viên tự bấm trên máy của họ thì cộng sự vào máy học viên.</p>' : "");
    if (CST.cty == null && !CST.napDang) { CST.napDang = 1; cstNapPhu().then(function () { CST.napDang = 0; veBai(); }); }
    if (!bo || !(bo.ds || []).length) return '<div class="the cst">' + h + "</div>";
    var cty = CST.cty || [];
    h += bo.ds.map(function (c, i) {
      var key = "tk" + n + ":" + i, tao = da[key], id = n + ":" + i, dang = CST.tao === key;
      // Đã tạo mà sau đó gợi ý lại (bài đổi) thì thẻ mở để cập nhật vào cộng sự cũ.
      var moiHon = tao && bo.luc && tao.luc && bo.luc > tao.luc, khoa = tao && !moiHon;
      var kn = (c.ky_nang || []).filter(function (x, k, a) { return a.indexOf(x) === k; });
      var dis = khoa ? " disabled" : "";
      return '<div class="cst-the">' +
        '<div class="cst-dau"><input class="cst-ten" data-cstf="' + id + ':ten" value="' + esc(c.ten) + '"' + dis + '>' +
          '<input class="cst-vai" data-cstf="' + id + ':vai_tro" value="' + esc(c.vai_tro || "") + '"' + dis + "></div>" +
        (c.mo_ta ? "<p>" + esc(c.mo_ta) + "</p>" : "") +
        '<div class="cst-cot"><div><h5>📋 Nhiệm vụ</h5>' + ul(c.nhiem_vu) + "</div><div><h5>💬 Giao việc kiểu này</h5>" + ul(c.cau_mau) + "</div></div>" +
        "<h5>🧰 Kỹ năng cài sẵn</h5>" + (kn.length ? '<div class="cst-kn">' + kn.map(function (s) { return '<label><input type="checkbox" data-cstk="' + id + '" value="' + esc(s) + '" checked' + dis + "> " + esc(s) + "</label>"; }).join("") + "</div>"
          : '<p class="goi-y">Máy chưa có kỹ năng hợp với việc này. Cộng sự vẫn làm được bằng lời dặn và tệp kiến thức.</p>') +
        ((c.trich_dan || []).length ? '<details><summary>🔎 Dựa trên bài làm của anh/chị</summary>' + ul(c.trich_dan.map(function (x) { return "“" + x + "”"; })) + "</details>" : "") +
        '<details><summary>📜 Lời dặn (prompt) của cộng sự</summary><textarea class="cst-o" rows="12" data-cstf="' + id + ':huong_dan"' + dis + ">" + esc(c.huong_dan || "") + "</textarea></details>" +
        '<details><summary>📚 Tệp kiến thức đính kèm: ' + esc((c.tai_lieu || {}).ten || "") + '</summary><textarea class="cst-o" rows="14" data-cstf="' + id + ':tai_lieu"' + dis + ">" + esc((c.tai_lieu || {}).noi_dung || "") + "</textarea></details>" +
        '<details><summary>🧠 Điều cần nhớ (' + (c.ghi_nho || []).length + ')</summary><textarea class="cst-o" rows="7" data-cstf="' + id + ':ghi_nho"' + dis + ">" + esc((c.ghi_nho || []).map(function (x) { return "- " + x; }).join("\n")) + "</textarea></details>" +
        ((c.tu_kiem || []).length ? '<details><summary>✅ Thử hỏi cộng sự (câu trả lời mẫu)</summary>' + c.tu_kiem.map(function (q) { return '<div class="cst-tk"><b>' + esc(q.hoi) + "</b><p>" + esc(q.tra_loi).replace(/\n/g, "<br>") + "</p></div>"; }).join("") + "</details>" : "") +
        (tao ? '<div class="cb xanh" style="margin:8px 0 0">✓ Đã tạo ' + esc(luc(tao.luc)) + ": " + esc(tao.ten) + (tao.cong_ty ? " · " + esc((cty.filter(function (x) { return x.slug === tao.cong_ty; })[0] || {}).ten || tao.cong_ty) : "") +
            (tao.slug ? ' <button class="ai-nho" data-mo-cs="' + esc(tao.slug) + '">Mở cộng sự</button>' : "") + "</div>" : "") +
        (khoa ? "" : '<div class="cst-tao">' +
            (moiHon ? '<button class="ca-btn chinh" data-cst-cap="' + id + '"' + (dang ? " disabled" : "") + ">" + (dang ? "Đang cập nhật…" : "🔄 Cập nhật vào " + esc(tao.ten)) + "</button>"
              : (cty.length > 1 ? '<label>Vào công ty <select data-cstf="' + id + ':cong_ty">' + cty.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.ten) + "</option>"; }).join("") + "</select></label>" : "") +
                '<button class="ca-btn chinh" data-cst-tao="' + id + '"' + (dang ? " disabled" : "") + ">" + (dang ? "Đang tạo…" : "🚀 Tạo cộng sự") + "</button>") +
            '<button class="ca-btn vien" data-cst-luu="' + id + '">Lưu chỗ đã sửa</button></div>') +
        "</div>";
    }).join("");
    return '<div class="the cst">' + h + "</div>";
  }
  // ---- Đội cộng sự từ cả lộ trình: Tổng kết chặng cuối. Gợi ý các chặng còn thiếu (2 chặng một lúc), tạo cả đội một lần.
  function cstDsChang() { return DL.CHANG.filter(function (c) { return CST_BAT[c.ma] && !(D.hs_duyet.bo || {})[c.ma]; }); }
  function cstGoiP(n) {
    CST.loi = CST.loi || {};
    return cstHoi(n).then(function (k) {
      if (!k.ok) { CST.loi[n] = k.loi; return false; }
      delete CST.loi[n]; var b = cstBan(); b[n] = { luc: bayGio(), ds: k.ds }; cstLuuBo(b, n); return true;
    }).catch(function () { return false; });
  }
  function cstGoiTatCa() {
    var can = cstDsChang().filter(function (c) { return cstChangXong(c.ma) && !cstBo(c.ma); }).map(function (c) { return c.ma; });
    if (!can.length) { toast("Các chặng đã xong đều đã có gợi ý."); return; }
    CST.hang = can.slice(); var hong = 0; veBai();
    var chay = function () {
      var n = CST.hang.shift(); if (n == null) return Promise.resolve();
      return cstGoiP(n).then(function (ok) { if (!ok) hong++; veBai(); return chay(); });
    };
    Promise.all([chay(), chay()]).then(function () { CST.hang = []; veBai(); toast(hong ? "Xong, " + hong + " chặng AI chưa soạn được, bấm gợi ý lại ở chặng đó." : "Đã gợi ý cộng sự cho " + can.length + " chặng.", !!hong); });
  }
  function cstTaoCaDoi() {
    var sel = $("cst-doi-cty"), cty = sel ? sel.value : "", da = cstDa(), viec = [];
    cstDsChang().forEach(function (c) { var bo = cstBo(c.ma); ((bo || {}).ds || []).forEach(function (o, i) { if (!da["tk" + c.ma + ":" + i]) viec.push([c.ma, i, Object.assign({}, o, { cong_ty: cty })]); }); });
    if (!viec.length) { toast("Không còn cộng sự nào chưa tạo.", true); return; }
    CST.doi = "0/" + viec.length; veBai(); var xong = 0, hong = [];
    var buoc = function (k) {
      if (k >= viec.length) { CST.doi = ""; veBai(); toast("Đã tạo " + xong + " cộng sự." + (hong.length ? " Chưa tạo được: " + hong.join(", ") : ""), !!hong.length); return; }
      cstGui(viec[k][0], viec[k][1], viec[k][2]).then(function (r) { if (r.ok) xong++; else hong.push(viec[k][2].ten); CST.doi = (k + 1) + "/" + viec.length; veBai(); buoc(k + 1); });
    };
    buoc(0);
  }
  function veDoiCs() {
    var ds = cstDsChang(), da = cstDa(), cty = CST.cty || [], dem = { tao: 0, cho: 0, thieu: 0, chua: 0 };
    var hang = ds.map(function (c) {
      var bo = cstBo(c.ma), xong = cstChangXong(c.ma), dsCs = (bo || {}).ds || [], t = "";
      if (!xong) { dem.chua++; t = '<span class="cst-tt chua">Chặng chưa xong</span>'; }
      else if (!dsCs.length) { dem.thieu++; t = (CST.hang || []).indexOf(c.ma) >= 0 ? '<span class="cst-tt">AI đang soạn…</span>' : '<span class="cst-tt">Chưa gợi ý</span>'; }
      else t = dsCs.map(function (o, i) { var x = da["tk" + c.ma + ":" + i]; if (x) dem.tao++; else dem.cho++; return '<span class="cst-tt ' + (x ? "da" : "cho") + '">' + (x ? "✓ " : "") + esc(x ? x.ten : o.ten) + "</span>"; }).join(" ");
      return '<div class="cst-hang"><b>Chặng ' + c.so + "</b><span>" + esc(c.ten) + "</span><div>" + t + "</div></div>";
    }).join("");
    var h = '<div class="the cst"><h4>🧑‍🤝‍🧑 Đội cộng sự từ cả lộ trình</h4><p class="goi-y">Mỗi chặng một cộng sự hiểu đúng phần việc đó. Đã tạo ' + dem.tao + ", chờ tạo " + dem.cho + ", chưa gợi ý " + dem.thieu + (dem.chua ? ", " + dem.chua + " chặng chưa xong" : "") + ".</p>" + hang +
      '<div class="cst-tao">' + ((CST.hang || []).length ? '<span class="dang-cho">AI đang soạn cho các chặng còn thiếu…</span>'
        : '<button class="ca-btn vien" data-cst-goi-het="1"' + (dem.thieu ? "" : " disabled") + ">✨ Gợi ý cho " + dem.thieu + " chặng còn thiếu</button>") +
      (CST.doi ? '<span class="dang-cho">Đang tạo cộng sự ' + esc(CST.doi) + "…</span>"
        : (cty.length > 1 ? '<label>Vào công ty <select id="cst-doi-cty">' + cty.map(function (x) { return '<option value="' + esc(x.slug) + '">' + esc(x.ten) + "</option>"; }).join("") + "</select></label>" : "") +
          '<button class="ca-btn chinh" data-cst-tao-het="1"' + (dem.cho ? "" : " disabled") + ">🚀 Tạo cả đội (" + dem.cho + " cộng sự)</button>") + "</div></div>";
    return h;
  }
  function veTong(n, K, sua) {
    var k = X(K.luu) || {}, tt = trangThaiPhan(n), ds = viecGiao(n), gv = X("gv" + n) || [], c = CH(n);
    var h = '<div class="the kh-tong"><h3>🏁 Tổng kết chặng ' + SO(n) + ": " + esc(c.ten) + "</h3>";
    h += "<h4>📦 Đầu ra của chặng</h4>" + K.dau_ra.map(function (d) {
      var t = K.the.filter(function (x) { return x.id === d[1]; })[0] || (d[1] === "nhom_tat_ca" ? { id: "nhom_tat_ca" } : null), ok = t && theDaLam(n, t);
      return '<div class="kh-dr' + (ok ? " ok" : "") + '"><span>' + (ok ? "✓" : "○") + "</span>" + esc(d[0]) + (ok ? "" : ' <button class="ai-nho" data-phan="ai" data-toi="' + d[1] + '">Làm phần này</button>') + "</div>";
    }).join("");
    if (n === 4 && (k.tep || []).length) {
      var chn = tepChon(k), cham = (k.uu_tien || {}).cham || [];
      h += '<h4>👥 So sánh các tệp khách hàng</h4><div class="ut-cuon"><table class="ut-bang tong"><tr><th>Tệp</th><th>Tỷ trọng</th><th>Nỗi đau lớn nhất</th><th>Điểm</th></tr>' + k.tep.map(function (p, i) {
        var c = cham.filter(function (x) { return +x.stt === i + 1; })[0] || {}, on = chn.indexOf(i + 1) >= 0;
        return '<tr class="' + (on ? "chon" : "") + '"><td><b>' + (on ? "★ " : "") + esc(p.ten || "") + "</b></td><td>" + esc(p.ty_trong || "") + "</td><td>" + esc((p.noi_dau || [])[0] || "") + '</td><td><b class="ut-tong">' + esc(c.tong == null ? "" : c.tong) + "</b></td></tr>";
      }).join("") + "</table></div>" + (chn.length ? '<p class="goi-y">★ là tệp ưu tiên. Các chặng sau làm cho tệp này trước.</p>' : "");
      if ((k.thong_diep || []).length) h += "<h4>💬 Bản đồ thông điệp</h4>" + veThongDiep(k);
    }
    if (n === 4 && !(k.tep || []).length && (k.nhan_vat || (k.noi_dau || []).length)) {
      var nv = k.nhan_vat || {}, tn = k.tiem_nang || {};
      h += '<h4>👤 Chân dung trong một khung</h4><div class="kh-anh"><div class="kh-anh-nv"><div class="cd-av">' + esc((nv.ten || "K").trim().charAt(0).toUpperCase()) + "</div><b>" + esc(nv.ten || "Khách hàng") + "</b><small>" + esc([nv.tuoi, nv.nghe, nv.song_o].filter(Boolean).join(" · ")) + "</small>" +
        (tn.diem != null ? '<div class="cd-tn"><b>' + tn.diem + "</b><small>/100 tiềm năng</small></div>" : "") + (k.nguon ? chip(k.nguon === "that" ? "Dữ liệu thật" : "Giả định", k.nguon === "that" ? "xanh" : "vang") : "") + "</div>" +
        '<div><h5>😣 Top nỗi đau</h5>' + ul((k.noi_dau || []).slice(0, 3).map(function (x) { return x.y; })) + "<h5>✨ Khao khát</h5>" + ul((k.khao_khat || []).slice(0, 3).map(function (x) { return x.y; })) + "</div>" +
        "<div><h5>🛒 Vì sao mua</h5>" + ul((k.ly_do_mua || []).slice(0, 3)) + "<h5>🤔 Vì sao chần chừ</h5>" + ul((k.ly_do_chan_chu || []).slice(0, 3)) + "</div></div>";
    }
    if (K.luu === "c_sp" && veSoDoPheu(k)) h += "<h4>🔻 Phễu sản phẩm của anh/chị</h4>" + veSoDoPheu(k);
    if (n === 6) { var tc6 = (boTH().chon || {}), tdn = tc6.thong_diep || {};
      h += "<h4>📘 Cẩm nang thương hiệu</h4>" + (tdn.khau_hieu ? '<div class="th-kh">“' + esc(tdn.khau_hieu) + "”</div>" : "") + ((tc6.mau || {}).mau ? bangMauTH(tc6.mau.mau) : "") +
        '<div class="hanh-dong"><button class="ca-btn chinh" data-th="cn-xem">👁 Xem cẩm nang</button><button class="ca-btn vien" data-th="cn-tai">⬇ Tải về (HTML)</button></div>'; }
    var bc2 = n === 2 ? D.hs_main.bc : null;
    if (bc2) {
      var dm = bc2.diem || [], tb = dm.length ? dm.reduce(function (a, d) { return a + (+d.diem || 0); }, 0) / dm.length : 0;
      var yeu = dm.slice().sort(function (a, b) { return a.diem - b.diem; }).slice(0, 3);
      h += '<h4>📊 Kết quả chẩn đoán</h4><div class="c2-tk"><div class="c2-diem"><b>' + tb.toFixed(1).replace(".", ",") + "</b><small>/10 điểm trung bình</small></div><div><h5>3 mảng yếu nhất</h5>" +
        ul(yeu.map(function (d) { return d.mang + ": " + d.diem + "/10"; })) + "</div><div><h5>⚡ Làm ngay tuần này</h5>" + ul((bc2.viec_tuan_nay || []).length ? bc2.viec_tuan_nay : (bc2.tang_doanh_thu || []).slice(0, 3)) + "</div></div>" +
        ((bc2.thieu_sot || []).some(function (x) { return x.mat_thang; }) ? '<div class="c2-ro">' + bc2.thieu_sot.filter(function (x) { return x.mat_thang; }).slice(0, 3).map(function (x) { return "<span>💸 " + esc(x.van_de) + ": <b>" + esc(x.mat_thang) + "</b>/tháng</span>"; }).join("") + "</div>" : "");
      h += '<h4>📄 Báo cáo chẩn đoán đầy đủ</h4><div class="hanh-dong" style="margin-bottom:10px"><a class="ca-btn chinh" href="/tisa-coach/bao-cao' + Q + '" target="_blank" rel="noopener">Mở bản đẹp, tải PDF</a>' +
        (suaDuoc(2) ? '<button class="ca-btn vien" data-lam="bao-cao">Lập lại báo cáo</button>' : "") + '<span id="bc-cho"></span></div><div class="bc-khung">' + BCV.ve(bc2, ngCanh()) + "</div>" + veTraoDoiBC(suaDuoc(2));
    }
    if (gv.length) h += "<h4>🧩 Vấn đề đã gỡ</h4>" + gv.map(function (g) { var s = ((g.gp || {}).giai_phap || [])[g.chon]; return '<div class="kh-dr' + (g.ke_hoach ? " ok" : "") + '"><span>' + (g.ke_hoach ? "✓" : "○") + "</span>" + esc(g.van_de || "(chưa ghi)") + (s ? " → <b>" + esc(s.ten) + "</b>" : ' <span class="goi-y">chưa chọn giải pháp</span>') + "</div>"; }).join("");
    if (ds.length) h += "<h4>📌 Bài thầy giao</h4>" + ds.map(function (v) { var x = viecXong(v); return '<div class="kh-dr' + (x ? " ok" : "") + '"><span>' + (x ? "✓" : "○") + "</span>" + esc(v.v) + "</div>"; }).join("");
    if (F("ghi." + n).trim() || (X("ghim" + n) || []).length) h += '<h4>📝 Ghi chú</h4><p class="goi-y">' + (F("ghi." + n).trim() ? "Có ghi chú riêng. " : "") + (X("ghim" + n) || []).length + " mục đã ghim. Tất cả đã đồng bộ vào Bộ não.</p>";
    h += '<h4>➡️ Kết quả chặng này sẽ dùng ở</h4><div class="kh-noi-ch nho">' + chipChang(K.ly_thuyet.dua_cho) + "</div></div>";
    h += veCsChang(n);
    if (n === DL.CHANG[DL.CHANG.length - 1].ma) h += veDoiCs();
    return h + baiLam(n, sua) + veChan(n);
  }
  // ---- chặng 10 CRM (mã 8, V4.06): tư vấn, bảng mẫu để chọn, khu chỉnh sửa, áp dụng vào Web CRM của TISA BOT
  var CRM_TT = { new: "Mới đăng ký", contacted: "Đã liên hệ", interested: "Đang quan tâm", student: "Khách đã mua", closed: "Ngừng chăm sóc" };
  var CRM_WEB = null, CRM_WEB_DANG = false;
  function crmBan() { return JSON.parse(JSON.stringify(X("c_crm") || {})); }
  function veBangCRM(m, toiDa) {
    var cot = m.cot || [], vd = (m.vi_du || []).slice(0, toiDa || 3);
    if (!cot.length) return "";
    return '<div class="ut-cuon"><table class="tk-bang crm-xem"><tr>' + cot.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr>" +
      vd.map(function (r) { r = Array.isArray(r) ? r : cot.map(function (c) { return (r || {})[c]; }); return "<tr>" + cot.map(function (_, i) { return "<td>" + esc(r[i] == null ? "" : r[i]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</table></div>";
  }
  function veTuVanCRM(tv) {
    if (!tv) return "";
    var UT = { cao: ["Ưu tiên cao", "do"], vua: ["Vừa", "vang"], thap: ["Thấp", ""] };
    return '<div class="crm-tv">' + (tv.tom_tat ? '<p class="crm-tom">💡 ' + esc(tv.tom_tat) + "</p>" : "") +
      ((tv.dang_mat_khach || []).length ? "<h4>🩺 Đang mất khách ở đâu</h4>" + '<div class="ut-cuon"><table class="tk-bang tv-bang"><tr><th>Khâu</th><th>Vì sao</th><th>Sửa thế nào</th></tr>' + tv.dang_mat_khach.map(function (x) {
        return "<tr><td><b>" + esc(x.cho || "") + "</b></td><td>" + esc(x.vi_sao || "") + "</td><td>" + esc(x.sua || "") + "</td></tr>"; }).join("") + "</table></div>" : "") +
      ((tv.nhom_khach || []).length ? '<h4>👥 Nên chia khách thành ' + tv.nhom_khach.length + ' nhóm</h4><div class="crm-nhom">' + tv.nhom_khach.map(function (x) { var u = UT[x.uu_tien] || UT.vua;
        return '<div><b>' + esc(x.ten || "") + '</b> <span class="crm-ut ' + u[1] + '">' + u[0] + "</span><small>Nhận ra: " + esc(x.dau_hieu || "") + "</small><small>Mục tiêu: " + esc(x.muc_tieu || "") + "</small></div>"; }).join("") + "</div>" : "") +
      ((tv.thong_tin_can_luu || []).length ? '<h4>🗂 Thông tin cần lưu</h4><div class="crm-chip">' + tv.thong_tin_can_luu.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>" : "") +
      ((tv.giai_doan || []).length ? '<h4>🔁 Các giai đoạn chăm sóc</h4><ol class="crm-gd">' + tv.giai_doan.map(function (x) { return "<li><b>" + esc(x.ten || "") + "</b>" + (x.khi_nao ? " · <i>" + esc(x.khi_nao) + "</i>" : "") + (x.viec ? "<br>" + esc(x.viec) : "") + "</li>"; }).join("") + "</ol>" : "") +
      ((tv.ban_them || []).length ? '<h4>⬆️ Bán thêm, mời lên gói cao hơn</h4><div class="ut-cuon"><table class="tk-bang tv-bang"><tr><th>Khách đã mua</th><th>Mời tiếp</th><th>Khi nào</th><th>Cách mời</th></tr>' + tv.ban_them.map(function (x) {
        return "<tr><td>" + esc(x.tu || "") + "</td><td><b>" + esc(x.sang || "") + "</b></td><td>" + esc(x.khi || "") + "</td><td>" + esc(x.cach || "") + "</td></tr>"; }).join("") + "</table></div>" : "") +
      ((tv.chi_so || []).length ? "<h4>📏 Chỉ số theo dõi mỗi tháng</h4>" + ul(tv.chi_so) : "") + "</div>";
  }
  function veMauCRM(k, sua) {
    var ds = k.mau || [], dang = (k.chot || {}).ten;
    if (!ds.length) return "";
    return '<div class="crm-mau">' + ds.map(function (m, i) { var on = dang && dang === m.ten;
      return '<div class="crm-m' + (on ? " on" : "") + '"><div class="crm-m-dau"><b>' + esc(m.ten || "Mẫu " + (i + 1)) + "</b>" + (on ? '<span class="crm-dang">✓ Đang dùng</span>' : "") + "</div>" +
        (m.phu_hop ? '<p class="goi-y" style="margin:4px 0 8px">' + esc(m.phu_hop) + "</p>" : "") +
        '<div class="crm-so"><span>' + (m.cot || []).length + " cột</span><span>" + (m.nhom || []).length + " nhóm khách</span><span>" + (m.giai_doan || []).length + " giai đoạn</span></div>" +
        veBangCRM(m, 3) +
        ((m.giai_doan || []).length ? '<p class="crm-gd-ngan">' + m.giai_doan.map(function (g) { return esc(g.ten || ""); }).join(" → ") + "</p>" : "") +
        (sua ? '<button class="ca-btn ' + (on ? "vien" : "chinh") + ' nho" data-crm-chon="' + i + '">' + (on ? "Chọn lại mẫu này" : "Chọn mẫu này") + "</button>" : "") + "</div>"; }).join("") + "</div>";
  }
  function veChotCRM(k, sua) {
    var c = k.chot; if (!c) return "";
    var dis = sua ? "" : " disabled", o = function (duong, v, ph) { return '<input data-crm="' + duong + '" value="' + esc(v == null ? "" : v) + '"' + dis + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ">"; };
    var dsSua = function (ten, khoa, ds, ph) {
      return "<h4>" + ten + '</h4><div class="crm-ds">' + ds.map(function (x, i) { return '<span class="crm-o">' + o(khoa + "." + i, x, ph) + (sua ? '<button class="ai-nho tv-xoa" data-crm-xoa="' + khoa + "." + i + '" title="Xóa">×</button>' : "") + "</span>"; }).join("") +
        (sua ? '<button class="ca-btn vien nho" data-crm-them="' + khoa + '">+ Thêm</button>' : "") + "</div>";
    };
    return '<div class="crm-sua"><label class="kh-cau"><span>Tên bảng</span>' + o("ten", c.ten, "Ví dụ: CRM khách Spa Hoa Mai") + "</label>" +
      dsSua("🗂 Cột thông tin", "cot", c.cot || [], "Tên cột") + dsSua("👥 Nhóm khách", "nhom", c.nhom || [], "Tên nhóm") +
      '<h4>🔁 Giai đoạn chăm sóc</h4><div class="ut-cuon"><table class="tk-bang crm-gd-bang"><tr><th>Giai đoạn</th><th>Trạng thái trong Web CRM</th><th>Tin nhắn mẫu</th><th>Liên hệ lại sau (ngày)</th><th></th></tr>' +
      (c.giai_doan || []).map(function (g, i) {
        return "<tr><td>" + o("giai_doan." + i + ".ten", g.ten, "Ví dụ: Mới mua") + '</td><td><select data-crm="giai_doan.' + i + '.crm"' + dis + ">" + Object.keys(CRM_TT).map(function (kk) { return '<option value="' + kk + '"' + (g.crm === kk ? " selected" : "") + ">" + CRM_TT[kk] + "</option>"; }).join("") + "</select></td>" +
          '<td><textarea rows="2" data-crm="giai_doan.' + i + '.tin_mau"' + dis + ' placeholder="Tin nhắn gửi khách ở giai đoạn này">' + esc(g.tin_mau || "") + "</textarea></td><td>" + o("giai_doan." + i + ".nhac_sau", g.nhac_sau, "3") + "</td><td>" +
          (sua ? '<button class="ai-nho tv-xoa" data-crm-xoa="giai_doan.' + i + '" title="Xóa">×</button>' : "") + "</td></tr>"; }).join("") + "</table></div>" +
      (sua ? '<button class="ca-btn vien nho" data-crm-them="giai_doan" style="margin-top:6px">+ Thêm giai đoạn</button>' : "") +
      "<h4>👀 Xem trước bảng</h4>" + veBangCRM(c, 5) + "</div>";
  }
  function crmLink(b) { var u = (b.hien && b.hien.link) || b.crm_public; return (u ? String(u).replace(/\/+$/, "") : "http://localhost:" + b.cong_crm); }
  function taiCRMWeb() {
    if (CRM_WEB_DANG || CRM_WEB) return; CRM_WEB_DANG = true;
    fetch("/tisa-web/api/mau", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
      CRM_WEB_DANG = false; CRM_WEB = { bo: (j.bo || []).filter(function (b) { return b.cong_crm; }) }; if (CHON === 8) veBai();
    }, function () { CRM_WEB_DANG = false; CRM_WEB = { bo: [], loi: true }; });
  }
  function veApDungCRM(sua) {
    var c = (X("c_crm") || {}).chot, h = "";
    if (!c) return '<p class="goi-y kh-cho">⏳ Chọn và chỉnh bảng CRM ở bước 4 trước, bước này tự mở.</p>';
    // 1. Web CRM của TISA BOT
    h += '<div class="crm-ap"><h4>🌐 Web CRM nối với TISA BOT</h4>';
    if (ADMIN) h += '<p class="goi-y">Web CRM nằm trên TISA BOT của học viên (mục Kết nối, Quản lý web, Web mẫu có sẵn).</p>';
    else if (!CRM_WEB) { taiCRMWeb(); h += '<p class="goi-y">Đang kiểm tra Web CRM trên máy…</p>'; }
    else if (!CRM_WEB.bo.length) h += '<p class="goi-y">Máy này chưa cài Web CRM. Mở TISA BOT, mục <b>Quản lý web</b>, phần <b>Web mẫu có sẵn</b> để cài Web CRM (nối sẵn chatbot ghi khách vào CRM), rồi quay lại đây. Chưa dùng Web CRM thì dùng bảng tính bên dưới.</p>';
    else h += CRM_WEB.bo.map(function (b) { var l = crmLink(b);
      return '<div class="crm-web"><span class="crm-cham ' + (b.crm_chay ? "chay" : "") + '"></span><b>' + esc(b.ten || "Web CRM") + "</b><small>" + (b.crm_chay ? "Đang chạy · " + esc(l.replace(/^https?:\/\//, "")) : "Chưa chạy: bật ở mục Quản lý web") + "</small>" +
        (b.crm_chay ? '<a class="ca-btn chinh nho" href="' + esc(l) + '/admin" target="_blank" rel="noopener">Mở Web CRM để chăm khách ↗</a>' : "") + "</div>"; }).join("") +
      '<p class="goi-y">Trong Web CRM, mở một khách rồi chọn <b>Trạng thái chăm sóc</b>, ghi chú và <b>ngày liên hệ lại</b> theo bảng dưới. Mỗi sáng lọc <b>Cần liên hệ hôm nay</b> để chăm khách.</p>';
    h += '<div class="ut-cuon"><table class="tk-bang tv-bang"><tr><th>Giai đoạn của anh/chị</th><th>Chọn trong Web CRM</th><th>Tin nhắn gửi khách</th><th>Hẹn liên hệ lại</th></tr>' + (c.giai_doan || []).map(function (g) {
      return "<tr><td><b>" + esc(g.ten || "") + "</b></td><td>" + esc(CRM_TT[g.crm] || "") + "</td><td>" + esc(g.tin_mau || "") + (g.tin_mau ? nutChep(g.tin_mau) : "") + "</td><td>" + (g.nhac_sau ? "Sau " + esc(g.nhac_sau) + " ngày" : "") + "</td></tr>"; }).join("") + "</table></div></div>";
    // 2. bảng tính
    h += '<div class="crm-ap"><h4>📊 Dùng bảng tính (Excel, Google Sheets)</h4><p class="goi-y">Tải bảng gồm các cột đã chốt, vài dòng ví dụ và bảng giai đoạn kèm tin nhắn mẫu. Mở bằng Excel hoặc kéo vào Google Sheets.</p>' +
      '<button class="ca-btn vien nho" data-crm-csv="1">⬇️ Tải bảng CRM (CSV)</button></div>';
    // 3. cộng sự + khách từ trang
    var cs = (X("c8") || {}).cong_su || [];
    if (cs.length) h += '<div class="crm-ap">' + veCongSu(8, cs) + "</div>";
    h += veKhachWeb();
    if (sua) h += '<div class="hanh-dong" style="margin-top:12px"><label class="goi-y crm-xac"><input type="checkbox" data-crm-ap="1"' + (F("c_crm.ap") === "1" ? " checked" : "") + "> Tôi đã áp dụng bảng này (Web CRM hoặc bảng tính) và bắt đầu chăm khách theo giai đoạn</label></div>";
    return h;
  }
  function crmCSV() {
    var c = (X("c_crm") || {}).chot; if (!c) return;
    var q = function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var dong = [(c.cot || []).map(q).join(",")].concat((c.vi_du || []).map(function (r) { r = Array.isArray(r) ? r : []; return (c.cot || []).map(function (_, i) { return q(r[i]); }).join(","); }));
    dong.push("", ["Giai đoạn", "Trạng thái Web CRM", "Tin nhắn mẫu", "Liên hệ lại sau (ngày)"].map(q).join(","));
    (c.giai_doan || []).forEach(function (g) { dong.push([g.ten, CRM_TT[g.crm] || "", g.tin_mau, g.nhac_sau].map(q).join(",")); });
    if ((c.nhom || []).length) { dong.push("", "Nhóm khách"); c.nhom.forEach(function (x) { dong.push(q(x)); }); }
    var blob = new Blob(["﻿" + dong.join("\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "bang-crm.csv"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function crmClick(d) {
    if (d.crmChon != null) { var b = crmBan(), m = (b.mau || [])[+d.crmChon]; if (!m) return true; b.chot = JSON.parse(JSON.stringify(m)); datX("c_crm", b); veBai(); toast("Đã chọn " + (m.ten || "mẫu") + ". Chỉnh lại ở bước 4 cho đúng doanh nghiệp."); setTimeout(function () { var e = $("kt-chot"); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80); return true; }
    if (d.crmThem) { var b2 = crmBan(); b2.chot = b2.chot || {}; var ds = b2.chot[d.crmThem] = b2.chot[d.crmThem] || []; ds.push(d.crmThem === "giai_doan" ? { ten: "", crm: "contacted", tin_mau: "", nhac_sau: "" } : ""); datX("c_crm", b2); veBai(); return true; }
    if (d.crmXoa) { var b3 = crmBan(), p = d.crmXoa.split("."), ds3 = ((b3.chot || {})[p[0]]) || []; ds3.splice(+p[1], 1); datX("c_crm", b3); veBai(); return true; }
    if (d.crmCsv) { crmCSV(); return true; }
    return false;
  }
  function crmGo(t) {
    if (!t.dataset.crm) return false;
    var b = crmBan(); b.chot = b.chot || {}; var p = t.dataset.crm.split("."), o = b.chot;
    for (var i = 0; i < p.length - 1; i++) { var kk = /^\d+$/.test(p[i]) ? +p[i] : p[i]; if (o[kk] == null) o[kk] = /^\d+$/.test(p[i + 1]) ? [] : {}; o = o[kk]; }
    o[/^\d+$/.test(p[p.length - 1]) ? +p[p.length - 1] : p[p.length - 1]] = t.value; datX("c_crm", b); return true;
  }
  function khungClick(b) {
    if (crmClick(b.dataset)) return true;
    var n = CHON, d = b.dataset;
    if (d.phan) { moPhan(n, d.phan); if (d.toi) setTimeout(function () { var el = $("kt-" + d.toi); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); return true; }
    if (d.nc) { ncClick(d.nc); return true; }
    if (d.spDoc) { docSanPham(); return true; }
    if (d.spCach) { datF("sp.cach", d.spCach); veBai(); return true; }
    if (d.spThemO) { themSpTay(); return true; }
    if (d.sptBo != null) { SPT_ANH.splice(+d.sptBo, 1); giuFormSp(); return true; }
    if (d.spaXoa) { var q = d.spaXoa.split("."), bx = JSON.parse(JSON.stringify(X("san_pham") || [])); if (bx[+q[0]]) { bx[+q[0]].anh = (bx[+q[0]].anh || []).filter(function (_, j) { return j !== +q[1]; }); datX("san_pham", bx); veBai(); } return true; }
    if (d.nsThem) { datX("nhan_su", (X("nhan_su") || []).concat([{ vi_tri: "", so_nguoi: "1", luong: "", viec: "", loai: "" }])); veBai(); return true; }
    if (d.nsMot) { datX("nhan_su", [{ vi_tri: "Chủ doanh nghiệp (tự làm tất cả)", so_nguoi: "1", luong: "", viec: "Bán hàng, làm nội dung, chăm khách, giao hàng", loai: "quan_ly" }]); veBai(); return true; }
    if (d.nsXoa != null) { var nx = (X("nhan_su") || []).slice(); nx.splice(+d.nsXoa, 1); datX("nhan_su", nx); veBai(); return true; }
    if (d.spBo != null) { SP_TEP.splice(+d.spBo, 1); veBai(); return true; }
    if (d.spBoAnh != null) { SP_ANH.splice(+d.spBoAnh, 1); veBai(); return true; }
    if (d.spThem) { datX("san_pham", (X("san_pham") || []).concat([{ danh_muc: "", ten: "", cong_dung: "", gia_ban: "", gia_von: "", don_vi: "", ghi_chu: "" }])); veBai(); return true; }
    if (d.spXoa != null) { var sx = (X("san_pham") || []).slice(); sx.splice(+d.spXoa, 1); datX("san_pham", sx); veBai(); return true; }
    if (d.b3Tiep) { var bb = khung(4).the; chayB3(["tep", "uu_tien", "thong_diep"].filter(function (id) { return !theXong(4, bb.filter(function (t) { return t.id === id; })[0]); })); return true; }
    if (d.ncTk) { var ds2 = dong(F("c4.nc.kw")), i2 = ds2.map(function (x) { return x.toLowerCase(); }).indexOf(d.ncTk.toLowerCase());
      if (i2 >= 0) ds2.splice(i2, 1); else { if (ds2.length >= 3) { toast("Tối đa 3 từ khóa. Bỏ bớt 1 từ khóa trước.", true); return true; } ds2.push(d.ncTk); }
      datF("c4.nc.kw", ds2.join("\n")); veBai(); return true; }
    if (d.tepAi) { var cur = (X(khung(n).luu) || {}).tep || []; if (cur.length && !daXN("tepAi", "AI sẽ gợi ý lại cả bộ tệp và thay các tệp hiện có. Muốn giữ tệp cũ thì dùng \"AI thêm 1 tệp\". Tiếp tục?", function () { khungClick(b); }, { nut: "Gợi ý lại", tieu: "Gợi ý lại bộ tệp khách hàng" })) return true; aiThe(n, "tep"); return true; }
    if (d.tepMoi) { var b0 = ksBan(khung(n).luu); b0.tep = (b0.tep || []).concat([JSON.parse(JSON.stringify(TEP_MOI))]); datX(khung(n).luu, b0); SUA_K[khung(n).luu + ":tep:" + (b0.tep.length - 1)] = true; veBai(); return true; }
    if (d.tepSua != null) { var kk = khung(n).luu + ":tep:" + d.tepSua; SUA_K[kk] = !SUA_K[kk]; if (!SUA_K[kk]) { clearTimeout(ksHen); var g0 = khung(n).luu, bb = ksBan(g0); if ((bb.tep || []).length) { var p0 = bb.tep[0]; bb.nhan_vat = { ten: p0.nhan_vat || p0.ten, nghe: p0.mo_ta || "", hay_xem: p0.hay_xem || "" }; } datX(g0, bb); toast("Đã lưu tệp khách hàng."); } veBai(); return true; }
    if (d.tepXoa != null) { if (!daXN("tepXoa" + d.tepXoa, "Tệp này cùng nỗi đau, khao khát, mong muốn của nó sẽ bị xóa.", function () { khungClick(b); }, { nut: "Xóa tệp", tieu: "Xóa tệp khách hàng?", nguy: true })) return true; var b1 = ksBan(khung(n).luu); (b1.tep || []).splice(+d.tepXoa, 1); datX(khung(n).luu, b1); veBai(); return true; }
    if (d.tepNk) { boSungNk(n); return true; }
    if (d.tepBa) { aiThe(n, "tep", "__3", true); return true; }
    if (d.tepThem) { var yt = ((document.querySelector('[data-yc="tep-them"]') || {}).value || "").trim(); if (!yt) { toast("Mô tả tệp khách muốn thêm trước.", true); return true; } aiThe(n, "tep", yt, true); return true; }
    if (d.kAi) { aiThe(n, d.kAi); return true; }
    if (d.kSua) { SUA_K[d.kSua] = !SUA_K[d.kSua]; if (!SUA_K[d.kSua]) { clearTimeout(ksHen); var g = d.kSua.split(":")[0]; datX(g, X(g)); toast("Đã lưu."); } veBai(); return true; }
    if (d.kChinh) { var o = document.querySelector('[data-yc="' + d.kChinh + '"]'), yc = ((o || {}).value || "").trim(); if (!yc) { toast("Gõ điều muốn AI chỉnh trước.", true); return true; }
      if (/^gv:/.test(d.kChinh)) aiTrienKhai(n, +d.kChinh.slice(3), yc); else aiThe(n, d.kChinh, yc); return true; }
    if (d.ksThem) { ksThem(d.ksThem); return true; }
    if (d.ksXoa) { ksXoa(d.ksXoa); return true; }
    if (d.gvThem) { var gv = ksBan("gv" + n); gv.push({ id: Date.now(), van_de: "", anh_huong: "", da_thu: "" }); datX("gv" + n, gv); veBai(); return true; }
    if (d.gvXoa) { if (!daXN("gvXoa" + d.gvXoa, "Vấn đề này cùng 10 giải pháp và kế hoạch triển khai của nó sẽ bị xóa.", function () { khungClick(b); }, { nut: "Xóa vấn đề", tieu: "Xóa vấn đề?", nguy: true })) return true; var g2 = ksBan("gv" + n); g2.splice(+d.gvXoa, 1); datX("gv" + n, g2); veBai(); return true; }
    if (d.gvGp) { aiGiaiPhap(n, +d.gvGp); return true; }
    if (d.gvChon) { var a = d.gvChon.split(":"), g3 = ksBan("gv" + n); if (g3[+a[0]].chon !== +a[1]) { g3[+a[0]].chon = +a[1]; delete g3[+a[0]].ke_hoach; datX("gv" + n, g3); aiTrienKhai(n, +a[0]); } return true; }
    if (d.gvTk) { aiTrienKhai(n, +d.gvTk); return true; }
    if (d.ghim) { var t = textGhim(n, d.ghim), gh = (X("ghim" + n) || []).concat([{ luc: bayGio(), ten: t.ten, md: t.md }]); datX("ghim" + n, gh.slice(-30)); toast("Đã ghim vào Ghi chú."); veBai(); return true; }
    if (d.ghimXoa) { var gh2 = (X("ghim" + n) || []).slice(); gh2.splice(+d.ghimXoa, 1); datX("ghim" + n, gh2); veBai(); return true; }
    if (d.gyAi) { goiYGiao(n); return true; }
    if (d.gyGiao) { giaoDaChon(n); return true; }
    if (d.gyTat) { ((D.hs_duyet.goi_y || {})[n] || { ds: [] }).ds.forEach(function (x, i) { if (!x.da_giao) GOI_Y_CHON[n + ":" + i] = true; }); veBai(); return true; }
    if (d.giao) { var v = ($("giao-v").value || "").trim(); if (!v) { toast("Gõ nội dung bài cần giao.", true); return true; }
      var gi = ((D.hs_duyet.giao || {})[n] || []).concat([{ id: idGiao(), loai: $("giao-loai").value, v: v.slice(0, 800), han: $("giao-han").value || "", luc: bayGio() }]); dat("hs_duyet", "giao|" + n, gi); veBai(); toast("Đã giao việc."); return true; }
    if (d.giaoXoa) { var gi2 = ((D.hs_duyet.giao || {})[n] || []).slice(); gi2.splice(+d.giaoXoa, 1); dat("hs_duyet", "giao|" + n, gi2); veBai(); return true; }
    return false;
  }
  var gvHen = null;
  var gyHen = null;
  function khungGo(t) {
    if (crmGo(t)) return true;
    if (t.dataset.ns) { var a1 = t.dataset.ns.split("."), b1 = JSON.parse(JSON.stringify(X("nhan_su") || [])); if (b1[+a1[0]]) { b1[+a1[0]][a1[1]] = t.value; datX("nhan_su", b1); capNhatNsTong(); } return true; }
    if (/^spt-(von|ban)$/.test(t.id || "")) { var lx = spLai({ gia_ban: $("spt-ban").value, gia_von: $("spt-von").value }); $("spt-lai").textContent = lx ? "Lãi gộp: " + lx : ""; return true; }
    if (/^spt-/.test(t.id || "")) return true;
    if (t.dataset.spk) { var a0 = t.dataset.spk.split("."), b0 = JSON.parse(JSON.stringify(X("san_pham") || [])); if (b0[+a0[0]]) { b0[+a0[0]][a0[1]] = t.value; datX("san_pham", b0); t.classList.toggle("thieu", a0[1] === "gia_von" && !t.value.trim()); var lc = $("sp-lai-" + a0[0]); if (lc) lc.textContent = spLai(b0[+a0[0]]); } return true; }
    if (t.dataset.gyV != null || t.dataset.gyLoai != null) { var n0 = CHON, g0 = JSON.parse(JSON.stringify((D.hs_duyet.goi_y || {})[n0] || { ds: [] })), i0 = +(t.dataset.gyV != null ? t.dataset.gyV : t.dataset.gyLoai);
      if (!g0.ds[i0]) return true; if (t.dataset.gyV != null) g0.ds[i0].v = t.value; else g0.ds[i0].loai = t.value;
      D.hs_duyet.goi_y = D.hs_duyet.goi_y || {}; D.hs_duyet.goi_y[n0] = g0; clearTimeout(gyHen); gyHen = setTimeout(function () { dat("hs_duyet", "goi_y|" + n0, (D.hs_duyet.goi_y || {})[n0]); }, 600); return true; }
    if (t.dataset.ks) { ksGo(t); return true; }
    if (t.dataset.f && /^c4\.nc\./.test(t.dataset.f)) { capNhatNC(); return true; }
    if (t.dataset.gv) { var a = t.dataset.gv.split("."), n = CHON, b = ksBan("gv" + n); if (!b[+a[0]]) return true; b[+a[0]][a[1]] = t.value;
      D.hs_main.x = D.hs_main.x || {}; D.hs_main.x["gv" + n] = b; clearTimeout(gvHen); gvHen = setTimeout(function () { datX("gv" + n, X("gv" + n)); var nut = document.querySelector('[data-gv-gp="' + a[0] + '"]'); if (nut) nut.disabled = !(b[+a[0]].van_de || "").trim(); }, 500); return true; }
    if (t.dataset.f && /^gk\./.test(t.dataset.f)) { var vg = t.closest(".kh-viec"); if (vg) { var cb = vg.querySelector("[data-gx]"), x3 = F("gx." + t.dataset.f.slice(3)) === "1" || !!t.value.trim(); vg.classList.toggle("xong", x3); if (cb) cb.checked = x3; } }
    if (t.dataset.f && /^k\d+\./.test(t.dataset.f)) { var p = t.dataset.f.split("."), nn = +p[0].slice(1), th = khung(nn) && khung(nn).the.filter(function (x) { return x.id === p[1]; })[0];
      if (th) { var nut2 = document.querySelector('[data-k-ai="' + th.id + '"]'); if (nut2) nut2.disabled = !(suaDuoc(nn) && duBatBuoc(nn, th));
        var o2 = $("kt-" + th.id); if (o2) { o2.classList.toggle("xong", theDaLam(nn, th)); var tt2 = o2.querySelector("h3 .kh-tt"); if (tt2 && th.dac_biet !== "hoi") tt2.textContent = ttThe(nn, th); } } }
    return false;
  }

  // ------------------------------------------------------------------ trợ lý
  var PV = false, LUYEN = false, dangHoi = false;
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
      : '<div class="tl-trong">' + (ADMIN ? "Học viên chưa trò chuyện với trợ lý." : "Chào " + esc(CFG.ten || "anh/chị") + "! Trợ lý Coach 1:1 đã đọc hồ sơ của anh/chị. Anh/chị cần hỗ trợ gì ở chặng đang làm, cứ nhắn ở đây.") + "</div>";
    if (dangHoi) ds += '<div class="tl-tn a cho">Trợ lý đang soạn trả lời…</div>';
    var el = $("tl-ds"), cuoi = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    el.innerHTML = ds; if (cuoi || dangHoi) el.scrollTop = el.scrollHeight;
    $("tl-pv").hidden = !PV; $("tl-luyen").hidden = !LUYEN;
    if (ADMIN) return;
    var n = CHON || trangThai().hien, chip = ["Bước tiếp theo nên làm gì?"];
    if (n === 2) chip = ["Phỏng vấn để điền bộ câu hỏi", "Câu nào trả lời còn sơ sài?", "Bước tiếp theo nên làm gì?"];
    else if (n === 3) chip = ["Soát bảng tài chính", "Làm sao đạt mục tiêu dễ hơn?", "Giải thích lãi góp và hòa vốn"];
    else if (n === 10) chip = LUYEN ? ["chấm điểm"] : ["🎭 Luyện chốt sale", "Khách chê đắt thì trả lời sao?", "Khách nói để suy nghĩ thì làm gì?"];
    else if (n > 3) chip = ["Hướng dẫn làm chặng này", "Bước tiếp theo nên làm gì?"];
    $("tl-chip").innerHTML = chip.map(function (c) { return "<button>" + esc(c) + "</button>"; }).join("");
  }
  // ---- giọng nói (V4.00): micro cho mọi ô nhập, micro và chế độ trò chuyện cho Trợ lý
  // Dùng bộ chép lời của TISA BOT (/dictate.js: Web Speech + tai Groq/ChatGPT nếu có, viết lại câu khi dừng);
  // không tải được thì dùng nhận giọng nói của trình duyệt (vi-VN).
  var SVG_MIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8"/></svg>';
  var SR_ = window.SpeechRecognition || window.webkitSpeechRecognition;
  var NAP_D = { xong: false, cho: [] };
  function napDictate(cb) {
    if (window.TISADictate || NAP_D.xong) return cb();
    NAP_D.cho.push(cb); if (NAP_D.cho.length > 1) return;
    var s = document.createElement("script"); s.src = "/static/dictate.js?v=10-chot";
    s.onload = s.onerror = function () { NAP_D.xong = true; var c = NAP_D.cho; NAP_D.cho = []; c.forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }
  function ghiO(el, v) { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }
  function noiGhep(a, b) { a = String(a || ""); b = String(b || "").trim(); return !b ? a : !a ? b : a + (/\s$/.test(a) ? "" : " ") + b; }
  var LOI_MIC = { denied: "Trình duyệt chưa cho dùng micro. Bấm biểu tượng ổ khóa trên thanh địa chỉ, cho phép Micro rồi thử lại.", unsupported: "Trình duyệt này chưa hỗ trợ nhập bằng giọng nói. Dùng Chrome, Edge hoặc Safari.",
    nothing: "Chưa nghe được lời nào. Nói gần micro hơn rồi thử lại.", service: "Máy đang tắt nhận giọng nói (Đọc chính tả). Bật trong Cài đặt hệ thống rồi thử lại." };
  // Chép lời vào một ô: trả về { stop } ; cb.trang(state: "nghe" | "viet" | "xong")
  // Ngữ cảnh cho bước viết lại câu (/stt/fix): câu hỏi của ô đang nhập và chữ đã có trong ô, như khung chat dùng các tin gần nhất.
  function ngCanhO(el) {
    var out = [], c = el.closest && el.closest(".cau, .kh-cau, .the, label, td");
    var hoi = c && c.querySelector ? c.querySelector("label span:not(.ma), :scope > span, h3, h4") : null;
    var t = (hoi && hoi.innerText) || (c && c.closest && c.closest(".the") && c.closest(".the").querySelector("h3") ? c.closest(".the").querySelector("h3").innerText : "") || el.placeholder || "";
    if (t) out.push("Câu hỏi đang trả lời: " + String(t).replace(/\s+/g, " ").trim().slice(0, 300));
    if (el.value.trim()) out.push("Đã viết trước đó: " + el.value.trim().slice(-300));
    return out;
  }
  function vietLaiCau(chu, ngCanh) {
    var D = window.TISADictate;
    if (D && D.polishText) return D.polishText(chu, ngCanh, 15000, false);
    return fetch("/stt/fix", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: chu, final: true, context: ngCanh }) })
      .then(function (r) { return r.json(); }).then(function (d) { return d && d.ok && d.text ? String(d.text) : chu; }, function () { return chu; });
  }
  // Chép lời vào một ô như micro khung chat: chữ hiện ngay khi nói, dừng thì AI viết lại câu cho đúng ngữ cảnh.
  // cb.trang(state "nghe" | "viet" | "xong"), cb.sau(bản nghe gốc, bản đã viết lại). Trả về { stop, huy }.
  function chepLoi(el, cb) {
    cb = cb || {}; var goc = el.value, xong = false, nghe = "", ctl = { stop: function () {}, huy: function () {} }, ngc = ngCanhO(el), daHuy = false;
    var het = function () { if (xong) return; xong = true; if (cb.trang) cb.trang("xong"); };
    ctl.huy = function () { daHuy = true; if (document.body.contains(el)) ghiO(el, goc); ctl.stop(); };
    napDictate(function () {
      var D = window.TISADictate;
      if (D && D.create) {
        var live = !(D.isPhoneUA && D.isPhoneUA());
        var run = D.create({
          // Ô nhắn Trợ lý không khóa: tự sửa chữ thì lần ghi dừng, giữ chữ sửa tay; bấm Enter thì gửi đúng chữ đang hiện (25/12/2026).
          box: function () { return el; },
          onHand: function () { daHuy = true; if (cb.tay) cb.tay(); },
          onText: function (t, cuoi, tin) {
            if (daHuy || !document.body.contains(el)) return;
            if (!cuoi) { nghe = String(t || ""); if (live) ghiO(el, D.joinText(goc, nghe)); return; }
            ghiO(el, D.joinText(goc, t)); if (cb.sau) cb.sau(nghe, String(t || ""), goc, tin);
          },
          onState: function (s) { if (cb.trang) cb.trang(s === "listening" ? "nghe" : s === "transcribing" ? "viet" : "xong"); if (s === "idle") het(); },
          onError: function (c) { if (!daHuy) toast(LOI_MIC[c] || "Micro gặp lỗi (" + c + ").", true); },
          context: function () { return ngc; }
        });
        ctl.stop = function () { try { if (daHuy && run.cancel) run.cancel(); else run.stop(); } catch (e) { het(); } };
        ctl.gui = function () { try { run.send(); } catch (e) { ctl.stop(); } };
        try { run.start(); } catch (e) { toast(LOI_MIC.unsupported, true); het(); }
        return;
      }
      if (!SR_) { toast(LOI_MIC.unsupported, true); het(); return; }
      var r = new SR_(); r.lang = "vi-VN"; r.continuous = true; r.interimResults = true;
      r.onresult = function (e) { var t = ""; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; nghe = t; ghiO(el, noiGhep(goc, t)); };
      r.onerror = function (e) { if (e.error !== "no-speech" && e.error !== "aborted") toast(LOI_MIC[e.error === "not-allowed" ? "denied" : "nothing"] || e.error, true); };
      r.onend = function () {
        if (daHuy || !nghe.trim()) { het(); return; }
        if (cb.trang) cb.trang("viet");
        vietLaiCau(nghe, ngc).then(function (t) { if (!daHuy && document.body.contains(el)) { ghiO(el, noiGhep(goc, t)); if (cb.sau) cb.sau(nghe, t, goc); } het(); });
      };
      ctl.stop = function () { try { r.stop(); } catch (e) { het(); } };
      try { r.start(); if (cb.trang) cb.trang("nghe"); } catch (e) { het(); }
    });
    return ctl;
  }
  // Nút micro nổi ở góc ô đang nhập + thanh ghi âm dưới ô (như khung chat: huỷ, đồng hồ, dừng; xong thì xem lại bản nghe gốc)
  var MIC = { o: null, el: null, chay: null, thanh: null, dong: 0, bd: 0, sau: null, hen: 0 };
  function oMicHop(el) {
    if (!el || el.disabled || (el.readOnly && el !== MIC.el) || el.id === "tl-o" || (el.closest && el.closest("#ca-lt"))) return false;   // cột trái (tên lộ trình) không cần micro
    if (el.tagName === "TEXTAREA") return true;
    return el.tagName === "INPUT" && /^(text|search|)$/.test(el.type || "") && !el.hidden && el.offsetWidth > 120;
  }
  function veThanhMic(tt) {
    var b = MIC.thanh; if (!b) { b = MIC.thanh = document.createElement("div"); b.className = "mic-thanh"; document.body.appendChild(b);
      b.addEventListener("mousedown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function (e) {
        var x = e.target.closest("button"); if (!x) return;
        if (x.dataset.m === "dung" && MIC.chay) MIC.chay.stop();
        else if (x.dataset.m === "huy" && MIC.chay) MIC.chay.huy();
        else if (x.dataset.m === "goc" && MIC.sau && document.body.contains(MIC.sau.el)) { ghiO(MIC.sau.el, noiGhep(MIC.sau.goc, MIC.sau.nghe)); MIC.sau = null; veThanhMic("an"); toast("Đã dùng bản nghe gốc."); }
        else if (x.dataset.m === "dong") { MIC.sau = null; veThanhMic("an"); }
      });
    }
    clearInterval(MIC.dong); clearTimeout(MIC.hen);
    if (tt === "an") { b.style.display = "none"; return; }
    if (tt === "nghe") {
      MIC.bd = Date.now();
      var dh = function () { var s = Math.floor((Date.now() - MIC.bd) / 1000), x = b.querySelector(".mt-gio"); if (x) x.textContent = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); if (s >= 300 && MIC.chay) MIC.chay.stop(); };
      b.innerHTML = '<span class="mt-cham"></span><span class="mt-chu">Đang nghe, cứ nói tự nhiên</span><span class="mt-gio">0:00</span><button data-m="dung" title="Dừng ghi, AI viết lại câu cho đúng">■ Dừng</button><button data-m="huy" class="mt-x" title="Huỷ ghi âm, trả ô về như cũ">×</button>';
      MIC.dong = setInterval(dh, 500);
    } else if (tt === "viet") b.innerHTML = '<span class="mt-sao">✨</span><span class="mt-chu">Đang viết lại câu cho đúng…</span>';
    else if (tt === "sau") {
      b.innerHTML = '<span class="mt-sao">✨</span><span class="mt-chu">Đã viết lại câu cho đúng ngữ cảnh</span><button data-m="goc" title="Thay bằng đúng lời đã nghe">↺ Dùng bản nghe gốc</button><button data-m="dong" class="mt-x">×</button>';
      MIC.hen = setTimeout(function () { MIC.sau = null; veThanhMic("an"); }, 12000);
    }
    b.style.display = "flex"; viTriMic();
  }
  function datMic(el) {
    if (!MIC.o) {
      MIC.o = document.createElement("button"); MIC.o.type = "button"; MIC.o.className = "mic-noi"; MIC.o.title = "Ghi âm thành chữ (bấm lần nữa để dừng)"; MIC.o.innerHTML = SVG_MIC;
      MIC.o.addEventListener("mousedown", function (e) { e.preventDefault(); });
      MIC.o.addEventListener("click", function () {
        if (MIC.chay) { MIC.chay.stop(); return; }
        var el2 = MIC.el; if (!el2) return;
        MIC.sau = null; el2.readOnly = true;
        MIC.chay = chepLoi(el2, {
          trang: function (s) {
            MIC.o.className = "mic-noi" + (s === "nghe" ? " nghe" : s === "viet" ? " viet" : "");
            if (s === "nghe" || s === "viet") veThanhMic(s);
            if (s === "xong") { MIC.chay = null; el2.readOnly = false; veThanhMic(MIC.sau ? "sau" : "an"); viTriMic(); }
          },
          sau: function (nghe, moi, goc) { if (nghe && moi && nghe.trim() !== moi.trim()) MIC.sau = { el: el2, nghe: nghe, goc: goc }; }
        });
      });
      document.body.appendChild(MIC.o);
    }
    if (MIC.chay && MIC.el !== el) return;
    MIC.el = el; viTriMic();
  }
  function viTriMic() {
    var el = MIC.el, o = MIC.o; if (!o) return;
    var b = MIC.thanh, thay = b && b.style.display === "flex", dich = MIC.sau && MIC.sau.el ? MIC.sau.el : el;
    if (!el || !document.body.contains(el)) { if (!MIC.chay) o.style.display = "none"; if (thay && !(MIC.sau && document.body.contains(MIC.sau.el))) b.style.display = "none"; return; }
    var r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) { o.style.display = "none"; } else { o.style.display = "flex"; o.style.top = (r.bottom - 34) + "px"; o.style.left = (r.right - 36) + "px"; }
    if (thay) { var q = dich.getBoundingClientRect(), cao = b.offsetHeight || 36, tren = q.bottom + 6 + cao > innerHeight; b.style.top = (tren ? q.top - cao - 6 : q.bottom + 6) + "px"; b.style.left = Math.max(8, q.right - b.offsetWidth) + "px"; }
  }
  document.addEventListener("focusin", function (e) { if (oMicHop(e.target)) datMic(e.target); });
  document.addEventListener("mouseover", function (e) { if (!MIC.chay && oMicHop(e.target) && document.activeElement !== MIC.el) datMic(e.target); });
  document.addEventListener("focusout", function () { setTimeout(function () { if (!MIC.chay && MIC.o && !oMicHop(document.activeElement)) MIC.o.style.display = "none"; }, 150); });
  window.addEventListener("scroll", viTriMic, true); window.addEventListener("resize", viTriMic);

  // Trợ lý: 🎤 nói thành chữ vào ô nhắn; 🗣 trò chuyện: nói xong tự gửi, trợ lý đọc to câu trả lời rồi nghe tiếp
  var NOI = { bat: false, nghe: null, am: null, chepTL: null };
  function chuDoc(md) { return String(md || "").replace(/```[\s\S]*?```/g, " ").replace(/[*_#>`|]/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\n{2,}/g, ". ").replace(/\s+/g, " ").trim().slice(0, 1800); }
  function capNhatNoi(tt) {
    var b = $("tl-noi"), m = $("tl-mic"); if (b) { b.classList.toggle("bat", NOI.bat); b.title = NOI.bat ? "Đang đàm thoại. Bấm để kết thúc" : "Đàm thoại: nói chuyện trực tiếp với Trợ lý Coach"; }
    var g = $("tl-noi-tt"); if (g) { g.hidden = !NOI.bat; g.textContent = tt || ""; }
    if (m) m.disabled = NOI.bat;
    nutGuiTL();
  }
  // Như khung chat chính: ô nhắn trống thì nút tròn là Đàm thoại, có chữ thì là Gửi (cùng một chỗ).
  function nutGuiTL() {
    var o = $("tl-o"), g = $("tl-gui"), n = $("tl-noi"); if (!o || !g || !n) return;
    var coChu = !!o.value.trim() && !NOI.bat;
    g.style.display = coChu ? "" : "none"; n.style.display = coChu ? "none" : "";
  }
  function ngheTL() {
    if (!NOI.bat) return;
    if (!SR_) { toast(LOI_MIC.unsupported, true); tatNoi(); return; }
    var o = $("tl-o"), r = new SR_(), chu = "";
    r.lang = "vi-VN"; r.continuous = false; r.interimResults = true; NOI.nghe = r;
    r.onresult = function (e) { chu = ""; for (var i = 0; i < e.results.length; i++) chu += e.results[i][0].transcript; if (o) o.value = chu; };
    r.onerror = function (e) { if (e.error === "not-allowed") { toast(LOI_MIC.denied, true); tatNoi(); } };
    r.onend = function () { NOI.nghe = null; if (!NOI.bat) return; if (chu.trim()) { if (o) o.value = ""; capNhatNoi("Trợ lý đang trả lời…"); gui(chu.trim()); } else setTimeout(ngheTL, 300); };
    try { r.start(); capNhatNoi("🎙 Đang nghe… anh/chị cứ nói, ngừng là tự gửi"); } catch (e) { setTimeout(ngheTL, 500); }
  }
  function docTL(md) {
    if (!NOI.bat) return;
    var t = chuDoc(md); if (!t) { ngheTL(); return; }
    capNhatNoi("🔊 Trợ lý đang nói… bấm nút đỏ để kết thúc");
    var tiep = function () { NOI.am = null; if (NOI.bat) ngheTL(); };
    var dungMay = function () {
      if (!window.speechSynthesis) { tiep(); return; }
      var u = new SpeechSynthesisUtterance(t); u.lang = "vi-VN"; u.onend = tiep; u.onerror = tiep; speechSynthesis.cancel(); speechSynthesis.speak(u);
    };
    var a = new Audio("/tts?text=" + encodeURIComponent(t) + "&voice=vi-VN-HoaiMyNeural"); NOI.am = a;
    a.onended = tiep; a.onerror = dungMay;
    a.play().catch(dungMay);
  }
  // Đàm thoại bằng ChatGPT Live như khi gọi cộng sự (voice-live.js của TISA BOT): máy nạp vai Trợ lý Coach kèm hồ sơ.
  // Máy không có đường Live (chưa nối ChatGPT, không có key Live) thì dùng cách cũ: nghe, gửi, đọc to.
  var NAP_L = { xong: false, cho: [] };
  function napLive(cb) {
    if (window.TISAVoiceLive || NAP_L.xong) return cb && cb();
    if (cb) NAP_L.cho.push(cb); if (NAP_L.dang) return; NAP_L.dang = true;
    var s = document.createElement("script"); s.src = "/static/voice-live.js?v=7-g4";
    s.onload = s.onerror = function () { NAP_L.xong = true; var c = NAP_L.cho; NAP_L.cho = []; c.forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }
  function ghiLoiGoi(vai, chu) {
    chu = String(chu || "").trim(); if (!chu) return;
    var by = NGUOI.loai === "phu" ? (NGUOI.ten || NGUOI.dn || "phu") : "chu";
    D.hs_chat.m = (D.hs_chat.m || []).concat([{ t: bayGio(), r: vai === "user" ? "u" : "a", x: chu, by: by, k: "giong" }]); dat("hs_chat", "m|", D.hs_chat.m); veTroLy();
  }
  function goiLive() {
    var L = window.TISAVoiceLive;
    if (!L) { NOI.live = false; ngheTL(); return; }
    try { L.unlock(); } catch (e) {}
    capNhatNoi("📞 Đang nối ChatGPT Live…");
    fetch("/tisa-coach/api/goi-giong", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ ho_so: hoSo("chat") }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!NOI.bat) return;
        if (!j.ok) { toast(j.error || "Chưa mở được cuộc gọi.", true); tatNoi(); return; }
        var daNoi = false;
        NOI.live = true;
        L.start({ sessionId: function () { return "coach:" + j.ma; }, brain: function () { return "brain"; }, language: "vi-VN",
          onReady: function () { daNoi = true; capNhatNoi("🎙 Đang đàm thoại với Trợ lý, cứ nói tự nhiên. Bấm nút đỏ để kết thúc"); },
          onTranscript: function (vai, chu, xong) { if (xong) ghiLoiGoi(vai, chu); },
          onError: function (c) {
            if (!NOI.bat) return;
            if (!daNoi) { NOI.live = false; toast("Máy chưa mở được ChatGPT Live, chuyển sang đàm thoại cơ bản (nghe, trả lời, đọc to).", false); try { L.stop(); } catch (e) {} ngheTL(); return; }
            toast(/^mic/.test(String(c)) ? LOI_MIC.denied : "Cuộc gọi bị ngắt (" + c + ").", true);
          },
          onClosed: function () { if (NOI.bat && NOI.live && daNoi) capNhatNoi("Cuộc gọi tạm nghỉ vì im lặng. Cứ nói để nói tiếp, hoặc bấm nút đỏ để kết thúc"); }
        });
      }, function () { toast("Mất kết nối, chưa mở được cuộc gọi.", true); tatNoi(); });
  }
  function tatNoi() {
    if (NOI.live && window.TISAVoiceLive) { try { window.TISAVoiceLive.release(); } catch (e) {} }
    NOI.live = false;
    NOI.bat = false;
    if (NOI.nghe) { try { NOI.nghe.abort(); } catch (e) {} NOI.nghe = null; }
    if (NOI.am) { try { NOI.am.pause(); } catch (e) {} NOI.am = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
    capNhatNoi("");
  }
  function ganGiongTroLy() {
    var m = $("tl-mic"), n = $("tl-noi"); if (!m || !n) return;
    $("tl-o").addEventListener("input", nutGuiTL); nutGuiTL();
    if (!ADMIN) napLive();
    m.addEventListener("click", function () {
      if (NOI.chepTL) { NOI.chepTL.stop(); return; }
      NOI.guiSau = false; NOI.xemLai = false;
      NOI.chepTL = chepLoi($("tl-o"), {
        tay: function () { NOI.guiSau = false; },
        sau: function (nghe, moi, goc, tin) { NOI.xemLai = !!(tin && tin.changed); },
        trang: function (s) {
          m.classList.toggle("nghe", s === "nghe"); m.classList.toggle("viet", s === "viet"); if (s !== "xong") return;
          var di = NOI.guiSau; NOI.chepTL = null; NOI.guiSau = false; nutGuiTL();
          if (di && NOI.xemLai) toast("Câu vừa được viết thêm phần nói sau. Xem lại rồi bấm Enter."); else if (di) $("tl-gui").click();
        }
      });
    });
    n.addEventListener("click", function () {
      if (ADMIN || chiXem) { toast("Chỉ học viên trò chuyện được với trợ lý.", true); return; }
      if (NOI.bat) { tatNoi(); return; }
      NOI.bat = true; capNhatNoi(); moTroLy(); goiLive();
    });
  }
  function anTroLy(an) { document.querySelector(".ca-app").classList.toggle("an-tl", !!an); localStorage.setItem("coach-tl-an", an ? "1" : "0"); }
  function moTroLy() { $("ca-tl").classList.add("mo"); setTimeout(function () { $("tl-o").focus(); }, 50); }
  function gui(text, kieu) {
    if (ADMIN || chiXem || dangHoi) return;
    kieu = kieu || (LUYEN ? "luyen_sale" : PV ? "phong_van" : "chat");
    text = String(text || "").trim();
    if (!text && kieu === "chat") return;
    var by = NGUOI.loai === "phu" ? (NGUOI.ten || NGUOI.dn || "phu") : "chu";
    var lichSu = (D.hs_chat.m || []).slice(-12).map(function (x) { return { r: x.r, x: x.x }; });
    if (text) { D.hs_chat.m = (D.hs_chat.m || []).concat([{ t: bayGio(), r: "u", x: text, by: by, k: kieu }]); dat("hs_chat", "m|", D.hs_chat.m); }
    dangHoi = true; veTroLy(); moTroLy(); setTimeout(nutGuiTL, 0);
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kieu: kieu, ho_so: hoSo(kieu), chang: CHON || trangThai().hien, lich_su: lichSu, cau_hoi: text }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        dangHoi = false;
        if (!j.ok) { toast(j.error || "Trợ lý chưa trả lời được.", true); veTroLy(); if (NOI.bat && !NOI.live) setTimeout(ngheTL, 800); return; }
        D.hs_chat.m = (D.hs_chat.m || []).concat([{ t: bayGio(), r: "a", x: j.tra_loi || "", by: by, k: kieu }]); dat("hs_chat", "m|", D.hs_chat.m);
        if (NOI.bat && !NOI.live) setTimeout(function () { docTL(j.tra_loi || ""); }, 50);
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
    if (soCauDaTL() < 15 && !daXN("bc", "Mới trả lời " + soCauDaTL() + " câu. Báo cáo sẽ kém chính xác.", lapBaoCao, { nut: "Vẫn lập báo cáo", tieu: "Lập báo cáo chẩn đoán?" })) return;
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
  // V4.11: học viên trao đổi, phản biện, bổ sung cho báo cáo chẩn đoán. Lưu ở x.bc_td = {m:[{r,x,t,gn,cn,td}], bo_sung:[...]}.
  var BCTD = { dang: false, nhap: "" };
  function bcTdMoi() { // trao đổi có thông tin mới sau lần lập báo cáo gần nhất
    var td = X("bc_td") || {}, mc = D.hs_main.bc_luc || "";
    return (td.m || []).filter(function (x) { return x.r === "a" && String(x.t || "") > String(mc) && ((x.gn || []).length || (x.cn || []).length || x.ll); }).length;
  }
  function veTraoDoiBC(sua) {
    if (!D.hs_main.bc) return "";
    var td = X("bc_td") || {}, m = td.m || [], moi = bcTdMoi(), coSua = sua && !ADMIN;
    var h = '<div class="bctd" id="bctd"><div class="bctd-dau"><h4>💬 Trao đổi với AI về báo cáo</h4><p class="goi-y">Chỗ nào AI đánh giá chưa đúng, hoặc còn thiếu số liệu thật, anh/chị nhắn ở đây. AI hỏi lại cho rõ, ghi nhận thông tin mới rồi điều chỉnh lời khuyên. Xong bấm <b>Cập nhật báo cáo</b> để chấm lại theo thực tế.</p></div>';
    h += '<div class="bctd-ds" id="bctd-ds">' + (m.length ? m.map(function (x) {
      var them = "";
      if (x.r === "a" && ((x.gn || []).length || (x.cn || []).length || (x.td || []).length)) them = '<div class="bctd-gn">' +
        ((x.gn || []).length ? "<b>📌 Đã ghi nhận</b><ul>" + x.gn.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>" : "") +
        ((x.cn || []).length ? '<div class="bctd-cn">✏️ Đã sửa câu trả lời: ' + x.cn.map(function (k) { return "<span>" + esc(String(k).toUpperCase()) + "</span>"; }).join("") + "</div>" : "") +
        ((x.td || []).length ? "<b>🔄 Báo cáo sẽ đổi</b><ul>" + x.td.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
      return '<div class="tl-tn ' + (x.r === "u" ? "u" : "a") + '">' + (x.r === "u" ? esc(x.x).replace(/\n/g, "<br>") : md(x.x)) + them + "<small>" + esc((x.r === "u" ? "" : "AI · ") + luc(x.t)) + "</small></div>";
    }).join("") : '<div class="tl-trong">' + (ADMIN ? "Học viên chưa trao đổi về báo cáo." : "Ví dụ: \"Tỷ lệ chốt thật của em là 40% chứ không phải 70%, vì khách hỏi giá rồi im nhiều\", hoặc \"Mảng chăm sóc khách em có làm, mỗi tuần gọi lại khách cũ 2 lần\".") + "</div>") +
      (BCTD.dang ? '<div class="tl-tn a cho">AI đang đọc và trả lời…</div>' : "") + "</div>";
    if ((td.bo_sung || []).length) h += '<details class="bctd-bs"><summary>📒 Thông tin đã bổ sung (' + td.bo_sung.length + ")</summary><ul>" + td.bo_sung.map(function (g, i) { return "<li>" + esc(g) + (coSua ? ' <button class="ai-nho" data-bctd-xoa="' + i + '" title="Bỏ ý này">×</button>' : "") + "</li>"; }).join("") + "</ul></details>";
    if (coSua) h += '<div class="bctd-o"><textarea id="bctd-o" rows="2" placeholder="Nhắn cho AI: chỗ nào chưa đúng, số liệu thật là bao nhiêu… (Enter để gửi, Shift+Enter xuống dòng)"' + (BCTD.dang ? " disabled" : "") + ">" + esc(BCTD.nhap) + '</textarea><button class="ca-btn chinh" data-lam="bctd-gui"' + (BCTD.dang ? " disabled" : "") + ">Gửi</button></div>" +
      (moi ? '<div class="bctd-lai"><span>Có ' + moi + " lượt trao đổi mang thông tin mới chưa đưa vào báo cáo.</span><button class=\"ca-btn vien\" data-lam=\"bao-cao\">🔄 Cập nhật báo cáo theo trao đổi</button></div>" : "");
    return h + "</div>";
  }
  function bcTdVe() { var el = $("bctd"); if (!el) return; var tam = document.createElement("div"); tam.innerHTML = veTraoDoiBC(suaDuoc(2)); el.replaceWith(tam.firstChild); var ds = $("bctd-ds"); if (ds) ds.scrollTop = ds.scrollHeight; }
  function bcTdGui() {
    var o = $("bctd-o"), cau = ((o && o.value) || "").trim(), bc = D.hs_main.bc;
    if (!cau || BCTD.dang || !bc) { if (o) o.focus(); return; }
    var td = JSON.parse(JSON.stringify(X("bc_td") || {})); td.m = td.m || [];
    var ls = td.m.slice(-12).map(function (x) { return { r: x.r, x: x.x }; });
    td.m.push({ r: "u", x: cau.slice(0, 3000), t: bayGio() }); datX("bc_td", td);
    BCTD.dang = true; BCTD.nhap = ""; bcTdVe();
    fetch("/tisa-coach/api/hoi", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
      body: JSON.stringify({ kieu: "bc_trao_doi", ho_so: hoSo("bc_trao_doi"), chang: 2, du_lieu: JSON.stringify(bc), cau_hoi: cau, lich_su: ls }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        BCTD.dang = false;
        if (!j.ok) { toast(j.error || "AI chưa trả lời được, gửi lại giúp em.", true); var t0 = JSON.parse(JSON.stringify(X("bc_td") || {})); if ((t0.m || []).length && t0.m[t0.m.length - 1].r === "u") { BCTD.nhap = t0.m.pop().x; datX("bc_td", t0); } bcTdVe(); return; }
        var t = JSON.parse(JSON.stringify(X("bc_td") || {})); t.m = t.m || []; t.bo_sung = t.bo_sung || [];
        var cn = [];
        Object.keys(j.cap_nhat || {}).forEach(function (k) { if (DL.CAU_HOI.some(function (q) { return q.id === k; })) { datF("cd." + k, j.cap_nhat[k]); cn.push(k); } });
        (j.ghi_nhan || []).forEach(function (g) { if (t.bo_sung.indexOf(g) < 0) t.bo_sung.push(g); });
        t.bo_sung = t.bo_sung.slice(-40);
        t.m.push({ r: "a", x: j.tra_loi || "", t: bayGio(), gn: j.ghi_nhan || [], cn: cn, td: j.thay_doi || [], ll: !!j.nen_lap_lai });
        t.m = t.m.slice(-60); datX("bc_td", t); bcTdVe();
        setTimeout(function () { var o2 = $("bctd-o"); if (o2) o2.focus(); }, 30);
      }, function () { BCTD.dang = false; BCTD.nhap = cau; var t1 = JSON.parse(JSON.stringify(X("bc_td") || {})); if ((t1.m || []).length && t1.m[t1.m.length - 1].r === "u") { t1.m.pop(); datX("bc_td", t1); } toast("Mất kết nối, chưa gửi được.", true); bcTdVe(); });
  }
  function nop() {
    var n = CHON;
    if (LT2) { dat("hs_main", "nop|" + n, bayGio()); toast("Đã đánh dấu xong chặng " + SO(n) + "."); veTatCa(); return; }
    if (n === 2 && !D.hs_main.bc && !daXN("nop", "Chưa lập báo cáo chẩn đoán cho chặng này.", nop, { nut: "Vẫn nộp", tieu: "Nộp chặng 2?" })) return;
    if (n === 3 && !TC.tinh(vaoTC()).sp_can) { toast("Bảng tài chính chưa tính ra số cần bán. Nhập đủ mục tiêu, giá bán, giá vốn.", true); return; }
    dat("hs_main", "nop|" + n, bayGio()); toast("Đã nộp chặng " + SO(n) + ". Thầy duyệt xong sẽ mở chặng sau."); veTatCa();
  }
  function duyet(tt) {
    var n = CHON, loi = ($("duyet-loi") || {}).value || "";
    if (tt === "sua" && !loi.trim()) { toast("Ghi nhận xét để học viên biết cần sửa gì.", true); $("duyet-loi").focus(); return; }
    dat("hs_duyet", "c|" + n, { tt: tt, luc: bayGio(), loi: loi.trim().slice(0, 2000) });
    toast(tt === "qua" ? "Đã cho qua chặng " + SO(n) + "." : "Đã gửi yêu cầu sửa chặng " + SO(n) + ".");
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
  function chonChang(n) { CHON = THU_TU.indexOf(+n) >= 0 ? +n : 1; moTab("lt"); veTatCa(); }
  function moTab(t) {
    TAB = t;
    document.querySelectorAll("#ca-tabs button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tab === t ? "true" : "false"); });
    $("ca-main").hidden = t !== "lt"; $("ca-map").hidden = t !== "sd"; $("ca-bc").hidden = t !== "bc"; if (t === "bc") veBuoi(); $("ca-full").hidden = t !== "sd"; $("ca-vebd").hidden = t !== "sd" || chiXem;
    if (t !== "sd") phongTo(false);
    if (t === "sd" && !$("ca-map").firstChild) { var f = document.createElement("iframe"); f.src = "/tisa-coach/so-do" + Q; f.title = "Bảng sơ đồ"; f.allow = "fullscreen; clipboard-write"; $("ca-map").appendChild(f); }
  }

  // Bản đồ tổng: dựng một sơ đồ (mm_tong) từ toàn bộ bài làm, cùng định dạng bộ vẽ, ghi thẳng vào kho rồi mở trong tab Sơ đồ.
  function gon(t, n) { t = String(t == null ? "" : t).replace(/\*\*/g, "").replace(/^[\s\-*•#]+/, "").replace(/\s+/g, " ").trim(); n = n || 70; return t.length > n ? t.slice(0, n - 1) + "…" : t; }
  function yChinh(text, max) { // các tiêu đề in đậm, không có thì các gạch đầu dòng đầu tiên
    var ls = String(text || "").split(/\n/), h = [];
    ls.forEach(function (l) { var m = l.match(/^\s*\*\*(.+?)\*\*\s*:?\s*$/) || l.match(/^\s*#{1,4}\s+(.*)/); if (m && !/^BÀI LÀM/i.test(m[1])) h.push(gon(m[1], 60)); });
    if (h.length < 2) h = ls.filter(function (l) { return /^\s*[-*•]\s+/.test(l); }).map(function (l) { return gon(l, 70); });
    return h.filter(Boolean).slice(0, max || 5);
  }
  function dungBanDo() {
    var nodes = {}, k = 0, rid = "r0", o = TC.tinh(vaoTC()), H = TC.hienTien, S = TC.hienSo, P = TC.hienPt, bc = D.hs_main.bc, c4 = X("c4"), kn = X("c5_kenh");
    var pr = TC.pheu(o, vaoPheu());
    function add(pid, t, ex) { var id = "t" + (++k), n = { id: id, t: gon(t, 80), ch: [] }; if (ex) for (var x in ex) n[x] = ex[x]; nodes[id] = n; nodes[pid].ch.push(id); return id; }
    function nhanh(t, col, sd, note) { return add(rid, t, { col: col, sd: sd, note: note || undefined }); }
    function chua(pid, n) { add(pid, "Chưa làm: chặng " + SO(n)); }
    nodes[rid] = { id: rid, t: o.sp_can ? "🎯 LỢI NHUẬN " + H(o.ln) + " / THÁNG" : "🎯 MỤC TIÊU LỢI NHUẬN / THÁNG", ch: [], note: [F("tc.cam_ket"), F("c5.cam_ket")].filter(Boolean).join("\n") || undefined };
    var dt = nhanh(o.sp_can ? "DOANH THU CẦN " + H(o.dt_can) + " (" + P(o.ty_suat_ln) + " LỢI NHUẬN)" : "DOANH THU CẦN ĐẠT", "#E2A81C", "r");
    if (o.sp_can) {
      add(dt, "Cần bán " + S(o.sp_can) + " " + o.dv + "/tháng (" + S(o.sp_ngay) + "/ngày)");
      add(dt, "Đơn mỗi ngày: " + S(o.don_ngay) + " · khách hỏi " + S(o.khach_ngay) + "/ngày");
      (o.theo_sp || []).forEach(function (d) { add(dt, (d.ten || "?") + ": " + S(d.sl) + " " + o.dv + " · lãi " + H(d.lai_gop)); });
    } else chua(dt, 3);
    var cp = nhanh("CHI PHÍ VÀ LÃI MỖI " + String(o.dv || "sản phẩm").toUpperCase(), "#EF5B5B", "r");
    if (o.sp_can) {
      add(cp, "Giá bán " + H(o.gia) + " · giá vốn " + H(o.von)); add(cp, "Lãi góp " + H(o.lai_gop) + " (" + P(o.ty_le_lai_gop) + ")");
      add(cp, "Chi phí cố định " + H(o.cd) + "/tháng"); add(cp, "Hòa vốn " + S(o.hoa_von_sp) + " " + o.dv); add(cp, "Quảng cáo tối đa " + H(o.cpa_hoa_von) + "/đơn");
    } else chua(cp, 3);
    var cd = nhanh(bc ? "CHẨN ĐOÁN DOANH NGHIỆP" : "CHẨN ĐOÁN DOANH NGHIỆP", "#6D4CE8", "r", bc ? bc.tom_tat : "");
    if (bc) {
      var tsn = add(cd, "Thiếu sót cần sửa"); (bc.thieu_sot || []).slice(0, 3).forEach(function (x) { add(tsn, x.van_de); });
      var htn = add(cd, "Hệ thống ưu tiên"); (bc.he_thong || []).filter(function (x) { return x.uu_tien === 1; }).slice(0, 3).forEach(function (x) { add(htn, x.ten + " (chặng " + x.chang + ")"); });
    } else chua(cd, 2);
    var kh = nhanh("CHÂN DUNG KHÁCH HÀNG", "#D946A8", "r", F("bai.4"));
    if (c4) {
      var nv = c4.nhan_vat || {}; add(kh, [nv.ten, nv.tuoi, nv.nghe].filter(Boolean).join(", "));
      var nd = add(kh, "Nỗi đau"); (c4.noi_dau || []).slice(0, 3).forEach(function (x) { add(nd, x.y); });
      var kk = add(kh, "Khao khát"); (c4.khao_khat || []).slice(0, 3).forEach(function (x) { add(kk, x.y); });
    } else if (F("bai.4").trim()) yChinh(F("bai.4"), 4).forEach(function (t) { add(kh, t); }); else chua(kh, 4);
    var spx = X("c_sp"), pn = nhanh("PHỄU SẢN PHẨM 0Đ-1Đ-3Đ-10Đ", "#10B981", "r", F("bai.12"));
    if (spx) [["b0", "0đ"], ["b1", "1đ"], ["b3", "3đ"], ["b10", "10đ"]].forEach(function (b) { (spx[b[0]] || []).slice(0, 2).forEach(function (x) { add(pn, b[1] + ": " + (x.ten || "") + (x.gia ? " · " + x.gia : "")); }); });
    else if (F("bai.12").trim()) yChinh(F("bai.12"), 4).forEach(function (t) { add(pn, t); }); else chua(pn, 12);
    var dk = nhanh("XÂY DỰNG ĐA KÊNH", "#E2A81C", "l", F("bai.5"));
    if (kn) {
      (kn.kenh || []).slice(0, 5).forEach(function (x) { add(dk, x.ten + (x.vai_tro === "chinh" ? " (chính)" : x.vai_tro === "thu" ? " (thử)" : "")); });
      var ty = add(dk, "Tuyến nội dung"); (kn.tuyen || []).slice(0, 4).forEach(function (t) { add(ty, t.ten); });
      if (window.CoachND && CoachND.chon().length) { var dnd = add(dk, "Dạng nội dung"); CoachND.chon().slice(0, 6).forEach(function (id) { add(dnd, CoachND.tenDang(id)); }); }
    } else if (F("bai.5").trim()) yChinh(F("bai.5"), 4).forEach(function (t) { add(dk, t); }); else chua(dk, 5);
    if (!pr.thieu) { add(dk, "Phễu 0 đồng: " + S(pr.video_thang) + " video/tháng (" + TC.chu1(pr.video_ngay) + "/ngày)"); add(dk, "Phễu trả phí: " + H(pr.ns_ngay) + "/ngày quảng cáo"); }
    var BAI = [[6, "THƯƠNG HIỆU VÀ NỘI DUNG", "#0EA5E9", "l"], [7, "LEADPAGE", "#EF5B5B", "l"], [8, "CRM", "#14A89A", "l"], [9, "CHẠY QUẢNG CÁO", "#F59E0B", "l"], [10, "TƯ VẤN VÀ CHỐT SALE", "#8B5CF6", "r"], [11, "ĐO LƯỜNG VÀ TỐI ƯU", "#64748B", "r"]], ma = {};
    function cauTruc(n) { // ý chính lấy từ phần AI đã làm ở chặng 6 đến 9 (nếu có)
      var k = X({ 6: "c6", 7: "c7", 8: "c8", 9: "c9", 10: "c_tv" }[n]); if (!k) return [];
      var cs = (k.cong_su || []).map(function (c) { return "Cộng sự: " + c.ten; });
      if (n === 6) return [k.thong_diep && k.thong_diep.khau_hieu ? "Khẩu hiệu: " + k.thong_diep.khau_hieu : "", "Màu: " + (k.mau || []).map(function (m) { return m.ten; }).join(", "), "Font: " + ((k.font || {}).tieu_de || ""), "Giọng văn: " + ((k.giong_van || {}).tinh_cach || "")].filter(Boolean).concat(cs);
      if (n === 7) return [(k.kieu === "ban" ? "Bán thẳng" : "Tặng quà: " + (k.qua || "")), "Tiêu đề: " + (k.tieu_de || "")].concat(F("c7.link") ? ["Link: " + F("c7.link")] : []);
      if (n === 8) return ["Nhóm khách: " + (k.nhom || []).map(function (x) { return x.ten; }).join(", "), "Zalo nhắc 3 lần", "Chatbot " + (k.chatbot || []).length + " câu"].concat(cs);
      if (n === 10) return ["Quy trình " + (k.quy_trinh || []).length + " bước tư vấn", "Xử lý " + (k.tu_choi || []).length + " câu từ chối", k.kpi && k.kpi.ty_le_chot ? "Tỷ lệ chốt mục tiêu: " + k.kpi.ty_le_chot : ""].filter(Boolean).concat(cs);
      if (n === 9) return [(k.muc_tieu || "") + (k.nen_tang ? " · " + k.nen_tang : ""), k.ngan_sach_ngay ? "Ngân sách " + H(+k.ngan_sach_ngay) + "/ngày" : "", o.cpa_hoa_von ? "Tắt khi 1 đơn trên " + H(o.cpa_hoa_von) : ""].filter(Boolean).concat(cs);
      return [];
    }
    BAI.forEach(function (b) { var id = nhanh(b[1], b[2], b[3], F("bai." + b[0])); ma[b[0]] = id; var ys = cauTruc(b[0]); if (!ys.length) ys = yChinh(F("bai." + b[0]), 4); if (ys.length) ys.forEach(function (t) { add(id, t); }); else chua(id, b[0]); });
    var t = Date.now();
    return { v: 1, id: "tong", title: "Bản đồ tổng (tự vẽ từ lộ trình)", layout: "radial", ln: "curve", look: "tidy", rootId: rid, nodes: nodes, strokes: [],
      rels: [{ id: "q1", a: dk, b: ma[7] }, { id: "q2", a: ma[7], b: ma[8] }], view: null, updated: t };
  }
  function veBanDo(lan) {
    var doc = dungBanDo(), nut = $("ca-vebd"); nut.disabled = true;
    api("get?keys=mm_index,mm_tong").then(function (j) {
      if (!j.ok) throw j;
      var seq = {}, idx = [];
      (j.items || []).forEach(function (it) { seq[it.k] = it.seq; if (it.k === "mm_index") { try { idx = JSON.parse(it.v) || []; } catch (e) { idx = []; } } });
      idx = idx.filter(function (x) { return x && x.id !== "tong"; }); idx.unshift({ id: "tong", title: doc.title, updated: doc.updated });
      return api("put", { method: "POST", body: JSON.stringify({ items: [{ k: "mm_tong", v: JSON.stringify(doc), base: seq.mm_tong || 0 }, { k: "mm_index", v: JSON.stringify(idx), base: seq.mm_index || 0 }] }) });
    }).then(function (j) {
      nut.disabled = false;
      if (!j.ok) throw j;
      if ((j.conflicts || []).length && !lan) return veBanDo(1);
      try { localStorage.setItem("coachboard:" + (CFG.scope || "") + ":mm_last", JSON.stringify({ id: "tong" })); } catch (e) { /* bỏ qua */ }
      var f = $("ca-map").querySelector("iframe"); if (f) f.src = "/tisa-coach/so-do" + Q;
      toast("Đã vẽ bản đồ tổng. Mở danh sách sơ đồ để chuyển qua lại với sơ đồ cũ.");
    }).catch(function (j) { nut.disabled = false; toast((j && j.error) || "Chưa vẽ được bản đồ tổng.", true); });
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
    $("ca-lt").addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (t) {
        if (t.dataset.ltXoa) { xoaLT(+t.dataset.ltXoa); return; }
        if (t.dataset.ltSua) { LT_SUA = +t.dataset.ltSua; veLoTrinh(); setTimeout(function () { var i = $("lt-ten-sua"); if (i) { i.focus(); i.select(); } }, 30); return; }
        if (t.dataset.ltSuaHuy) { LT_SUA = 0; veLoTrinh(); return; }
        if (t.dataset.ltLuu) { doiTenLT(+t.dataset.ltLuu, ($("lt-ten-sua") || {}).value); return; }
        if (t.dataset.ltMoi) { LT_TAO = true; veLoTrinh(); setTimeout(function () { if ($("lt-ten")) $("lt-ten").focus(); }, 30); return; }
        if (t.dataset.ltHuy) { LT_TAO = false; veLoTrinh(); return; }
        if (t.dataset.ltTao) { taoLT(($("lt-ten") || {}).value); return; }
        if (t.dataset.lt) { doiLoTrinh(t.dataset.lt); return; }
      }
      var b = e.target.closest("[data-ch]"); if (b) chonChang(+b.dataset.ch);
    });
    $("ca-lt").addEventListener("keydown", function (e) { if (e.target.id === "lt-ten" && e.key === "Enter" && !e.isComposing) { e.preventDefault(); taoLT(e.target.value); }
      if (e.target.id === "lt-ten-sua" && !e.isComposing) { if (e.key === "Enter") { e.preventDefault(); doiTenLT(+e.target.dataset.so, e.target.value); } else if (e.key === "Escape") { LT_SUA = 0; veLoTrinh(); } } });
    taiDsLT();
    $("ca-so").addEventListener("click", function (e) { var b = e.target.closest("[data-di]"); if (b) chonChang(+b.dataset.di); });
    var bai = $("ca-bai");
    bai.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "bctd-o") { BCTD.nhap = t.value; return; }
      if (t.dataset.thv) { thGo(t); return; }
      if (t.dataset.f) { datF(t.dataset.f, t.value); if (/^th\.mm\./.test(t.dataset.f)) capNhatTTTH(t.dataset.f.slice(6)); if (/^cd\./.test(t.dataset.f)) { veThanhSo(); } if (/^c5\.(pt0|view_don|view_video|so_kenh|cpa)$/.test(t.dataset.f)) { if (t.type === "range") { var nb = document.querySelector('[data-f="c5.pt0"][type="number"]'); if (nb) nb.value = t.value; } else if (t.dataset.f === "c5.pt0") { var rg = document.querySelector('[data-f="c5.pt0"][type="range"]'); if (rg) rg.value = t.value; } veKetQuaPheu(); } if (t.dataset.f === "tc.cam_ket") return; }
      if (t.dataset.tv) { tvGo(t); return; }
      if (t.dataset.bnV) { BN.sua[t.dataset.bnV] = t.value; return; }
      if (khungGo(t)) return;
      if (t.dataset.tc) { datF("tc." + t.dataset.tc, t.value); veKetQuaTC(); }
      if (t.dataset.bd) { luuBang("bd"); veKetQuaTC(); }
      if (t.dataset.cd) { luuBang("cd"); veKetQuaTC(); }
      if (t.dataset.sp) { luuSp(); veKetQuaTC(); }
    });
    bai.addEventListener("dragover", function (e) { var z = e.target.closest && e.target.closest("[data-sp-tha]"); if (z) { e.preventDefault(); z.classList.add("keo"); } });
    bai.addEventListener("dragleave", function (e) { var z = e.target.closest && e.target.closest("[data-sp-tha]"); if (z) z.classList.remove("keo"); });
    bai.addEventListener("drop", function (e) { var z = e.target.closest && e.target.closest("[data-sp-tha]"); if (!z) return; e.preventDefault(); z.classList.remove("keo"); if (z.dataset.spTha === "anh") docAnhSp(e.dataTransfer.files); else if (z.dataset.spTha === "spt") themAnhForm(e.dataTransfer.files); else docTepSp(e.dataTransfer.files); });
    bai.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing && /^spt-/.test(e.target.id || "")) { e.preventDefault(); themSpTay(); }
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.target.id === "bctd-o") { e.preventDefault(); bcTdGui(); } });
    bai.addEventListener("toggle", function (e) { if (e.target.id === "tc-ct-mo") CT_MO = e.target.open; }, true);
    bai.addEventListener("change", function (e) { var t = e.target; if (t.dataset.crmAp) { datF("c_crm.ap", t.checked ? "1" : ""); veBai(); return; } if (t.dataset.kn) { datF("cd.moi_kn", t.checked ? "1" : ""); veBai(); toast(t.checked ? "Đã bật chế độ mới khởi nghiệp. Câu cần số liệu được bỏ qua." : "Đã tắt chế độ mới khởi nghiệp."); return; } if (t.id === "sp-file") { docTepSp(t.files); return; } if (t.id === "sp-anh") { docAnhSp(t.files); return; } if (t.id === "spt-anh") { themAnhForm(t.files); return; } if (t.dataset.thAnh) { thThemAnh(t.dataset.thAnh, t.files); return; } if (t.dataset.spaThem != null) { themAnhDong(+t.dataset.spaThem, t.files); return; } if (t.dataset.tepDung != null) { var m5 = JSON.parse(JSON.stringify(X("c4") || {})), ti = +t.dataset.tepDung; if ((m5.tep || [])[ti]) { if (t.checked) delete m5.tep[ti].bo; else m5.tep[ti].bo = true; dongBoC4(m5); datX("c4", m5); } veBai(); return; } if (t.dataset.uuChon) { var cs = [].slice.call(document.querySelectorAll("[data-uu-chon]")).filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.uuChon; }); datF("c4.chon", cs.join(",")); var m4 = JSON.parse(JSON.stringify(X("c4") || {})); dongBoC4(m4); datX("c4", m4); veBai(); return; } if (t.dataset.bnTick) { BN.tick[t.dataset.bnTick] = t.checked; t.closest(".bn-o").classList.toggle("chon", t.checked); return; } if (t.dataset.gyChon) { GOI_Y_CHON[t.dataset.gyChon] = t.checked; t.closest(".kh-gy-o").classList.toggle("chon", t.checked); return; } if (t.dataset.gyLoai != null) { khungGo(t); return; } if (t.dataset.ncNt) { var nt0 = F("c4.nc.nt").split(",").filter(Boolean).filter(function (x) { return x !== t.dataset.ncNt; }); if (t.checked) nt0.push(t.dataset.ncNt); datF("c4.nc.nt", nt0.join(",")); veBai(); return; } if (t.dataset.gx) { datF("gx." + t.dataset.gx, t.checked ? "1" : ""); veBai(); return; } if (t.tagName === "SELECT" && t.dataset.f) datF(t.dataset.f, t.value); if (t.dataset.bd === "kieu") { luuBang("bd"); veKetQuaTC(); } });
    bai.addEventListener("focusout", function () { setTimeout(veNeuRanh, 50); });
    bai.addEventListener("pointerdown", function (e) { ganNeo(e.target); }, true);
    bai.addEventListener("toggle", function (e) { if (e.target.classList && e.target.classList.contains("nc-tuy")) NC_TUY = e.target.open; }, true);
    bai.addEventListener("click", function (e) {
      var b = e.target.closest("button,a"); if (!b) return;
      if (b.dataset.di) { chonChang(+b.dataset.di); return; }
      if (b.dataset.th) { viecTH(b.dataset.th, b); return; }
      if (b.dataset.bn) { bnClick(b.dataset.bn); return; }
      if (b.dataset.gyo) { goiYCau(b.dataset.gyo, b.dataset.gyoHoi || ""); return; }
      if (b.dataset.gyoChon) { chonGoiY(b.dataset.gyoChon, +b.dataset.gyoI); return; }
      if (khungClick(b)) return;
      var lam = b.dataset.lam;
      if (lam === "bat-dau") { dat("hs_main", "nop|1", bayGio()); chonChang(2); toast("Bắt đầu thôi! Chặng 2: chẩn đoán doanh nghiệp."); return; }
      if (lam === "phong-van") { PV = true; veTroLy(); gui("", "phong_van"); return; }
      if (lam === "bao-cao") { lapBaoCao(); return; }
      if (lam === "bctd-gui") { bcTdGui(); return; }
      if (b.dataset.bctdXoa != null) { var tx = JSON.parse(JSON.stringify(X("bc_td") || {})); (tx.bo_sung || []).splice(+b.dataset.bctdXoa, 1); datX("bc_td", tx); bcTdVe(); return; }
      if (lam === "nop") { nop(); return; }
      if (lam === "bo-xong") { dat("hs_main", "nop|" + CHON, null); veTatCa(); return; }
      if (lam === "doi-lt") { doiLoTrinh(b.dataset.lt); return; }
      if (lam === "soat-tc") { if (ADMIN) { toast("Học viên bấm nút này để hỏi trợ lý."); return; } gui("Soát giúp bảng mục tiêu tài chính.", "soat_tc"); return; }
      if (lam === "dien-cam-ket") { camKetTheoBang(); return; }
      if (lam === "lay-dm") { layTuDanhMuc(); return; }
      if (lam === "tk-bat") { datF("tc.tk", F("tc.tk") === "1" ? "" : "1"); veBai(); if (F("tc.tk") === "1") setTimeout(function () { var e = $("tc-tk"); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80); return; }
      if (lam === "tk-chep") { var tt = tkChu("\t"); (navigator.clipboard ? navigator.clipboard.writeText(tt) : Promise.reject()).then(function () { toast("Đã chép bảng. Dán vào Google Sheets hoặc Excel."); }, function () { toast("Trình duyệt chưa cho chép, hãy dùng nút Tải về.", true); }); return; }
      if (lam === "tk-csv") { var blob = new Blob(["\ufeff" + tkChu(",")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "muc-tieu-tai-chinh.csv"; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); return; }
      if (b.dataset.duyet) { duyet(b.dataset.duyet); return; }
      if (b.dataset.boChang && ADMIN) { var nb = CHON, bo1 = b.dataset.boChang === "1";
        daXN("bo" + nb + bo1, bo1 ? "Học viên sẽ không phải làm chặng này, chặng không tính vào tiến độ và không chặn các chặng sau. Khôi phục lại lúc nào cũng được." : "Chặng sẽ quay lại lộ trình của học viên.", function () {
          dat("hs_duyet", "bo|" + nb, bo1 ? { luc: bayGio() } : undefined); veTatCa(); toast(bo1 ? "Đã bỏ chặng " + SO(nb) + " cho học viên này." : "Đã khôi phục chặng " + SO(nb) + ".");
        }, { tieu: bo1 ? "Bỏ chặng " + SO(nb) + ": " + CH(nb).ten + "?" : "Khôi phục chặng " + SO(nb) + "?", nut: bo1 ? "Bỏ chặng" : "Khôi phục" }) && 0; return; }
      if ((b.dataset.tvSua || b.dataset.tvThem || b.dataset.tvXoa || b.dataset.tvAi) && tvSua(b)) return;
      if (b.dataset.c45 === "luu-tuan") { luuTuan(); return; }
      if (b.dataset.c45 === "ai-tuan") { aiTuan(); return; }
      if (b.dataset.c45) { viecC45(b.dataset.c45, b); return; }
      if (b.dataset.chep != null) { (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.chep) : Promise.reject()).then(function () { toast("Đã chép."); }, function () { toast("Trình duyệt chặn chép, bôi đen để chép tay.", true); }); return; }
      if (b.dataset.congSu) { taoCongSu(b.dataset.congSu, b); return; }
      if (b.dataset.cstGoi) { cstGoi(+b.dataset.cstGoi); return; }
      if (b.dataset.cstTao) { var ct = b.dataset.cstTao.split(":"); cstTao(+ct[0], +ct[1], b); return; }
      if (b.dataset.cstCap) { var cc = b.dataset.cstCap.split(":"), cu = cstDa()["tk" + cc[0] + ":" + cc[1]]; if (cu) cstTao(+cc[0], +cc[1], b, cu.slug); return; }
      if (b.dataset.cstGoiHet) { cstGoiTatCa(); return; }
      if (b.dataset.cstTaoHet) { cstTaoCaDoi(); return; }
      if (b.dataset.cstLuu) { var cl = b.dataset.cstLuu.split(":"); cstLuuSua(+cl[0], +cl[1]); toast("Đã lưu chỗ đã sửa."); return; }
      if (b.dataset.moCs) { moCongSu(b.dataset.moCs); return; }
      if (b.dataset.suaBai) { var nn = +b.dataset.suaBai; SUA_BAI[nn] = !SUA_BAI[nn]; veBai(); return; }
      if (b.dataset.hoi) { gui(b.dataset.hoi, "chat"); return; }
      if (b.dataset.aiCau) {
        var q = DL.CAU_HOI.filter(function (x) { return x.id === b.dataset.aiCau; })[0];
        gui("Giúp trả lời câu " + q.id.toUpperCase() + ": \"" + q.hoi + "\". Gợi ý cách trả lời từ những gì đã ghi trong hồ sơ, rồi hỏi thêm những thông tin còn thiếu.", "chat"); return;
      }
      if (b.dataset.changDi) { chonChang(+b.dataset.changDi); window.scrollTo(0, 0); return; }
      if (b.dataset.nhanh) { var nh = b.dataset.nhanh.split("|"); datF("tc." + nh[0], nh[1]); veBai(); return; }
      if (b.dataset.chedo) { datF("tc.che_do", b.dataset.chedo === "nhieu" ? "nhieu" : ""); veBai(); veThanhSo(); return; }
      if (b.dataset.them) { var v = vaoTC()[b.dataset.them]; v.push(b.dataset.them === "bd" ? { ten: "", kieu: "tien", gt: "" } : b.dataset.them === "sp" ? { ten: "", gia: "", von: "", ty: "" } : { ten: "", gt: "" }); datF("tc." + b.dataset.them, JSON.stringify(v)); veBai(); return; }
      if (b.dataset.xoa) { var i = +b.closest("tr").dataset.i, v2 = vaoTC()[b.dataset.xoa]; v2.splice(i, 1); datF("tc." + b.dataset.xoa, JSON.stringify(v2)); veBai(); return; }
    });
    $("tl-chip").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var t = b.textContent;
      if (t === "Phỏng vấn để điền bộ câu hỏi") { PV = true; LUYEN = false; gui("", "phong_van"); return; }
      if (LUYEN && t === "chấm điểm") { gui(t, "luyen_sale"); return; }
      if (t === "🎭 Luyện chốt sale") { LUYEN = true; PV = false; veTroLy(); gui("bắt đầu", "luyen_sale"); return; }
      if (t === "Soát bảng tài chính") { gui("Soát giúp bảng mục tiêu tài chính.", "soat_tc"); return; }
      gui(t, "chat");
    });
    $("tl-dung").addEventListener("click", function () { PV = false; veTroLy(); toast("Đã dừng phỏng vấn. Hỏi gì cứ nhắn trợ lý nhé."); });
    $("tl-luyen-cham").addEventListener("click", function () { gui("chấm điểm", "luyen_sale"); });
    $("tl-luyen-dung").addEventListener("click", function () { LUYEN = false; veTroLy(); toast("Đã dừng luyện chốt sale."); });
    var o = $("tl-o");
    function guiO() {
      // Đang ghi âm mà bấm Enter: chốt chữ đang hiện, viết lại xong tự gửi. Trước đây gửi ngay rồi chữ lại hiện ra lần nữa trong ô.
      if (NOI.chepTL) { NOI.guiSau = true; (NOI.chepTL.gui || NOI.chepTL.stop)(); return; }
      var t = o.value; o.value = ""; o.style.height = ""; gui(t); }
    $("tl-gui").addEventListener("click", guiO);
    o.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); guiO(); } });
    o.addEventListener("input", function () { o.style.height = ""; o.style.height = Math.min(140, o.scrollHeight) + "px"; });
    $("ca-tl-mo").addEventListener("click", function () { anTroLy(false); moTroLy(); });
    $("tl-tab").addEventListener("click", function () { anTroLy(false); moTroLy(); });
    ganGiongTroLy();
    // Khung Trợ lý: kéo cạnh trái để to nhỏ, nút ‹› để thu gọn; nhớ lựa chọn trên máy này.
    $("tl-an").addEventListener("click", function () { anTroLy(true); });
    (function () {
      var w = +localStorage.getItem("coach-tl-w") || 0; if (w) document.documentElement.style.setProperty("--tl-w", w + "px");
      if (localStorage.getItem("coach-tl-an") === "1") anTroLy(true);
      var keo = $("tl-keo"), dang = false;
      keo.addEventListener("mousedown", function (e) { dang = true; e.preventDefault(); document.body.classList.add("dang-keo"); });
      window.addEventListener("mousemove", function (e) { if (!dang) return; var nw = Math.max(300, Math.min(760, window.innerWidth - e.clientX)); document.documentElement.style.setProperty("--tl-w", nw + "px"); });
      window.addEventListener("mouseup", function () { if (!dang) return; dang = false; document.body.classList.remove("dang-keo"); localStorage.setItem("coach-tl-w", parseInt(getComputedStyle(document.documentElement).getPropertyValue("--tl-w")) || 390); });
    })();
    $("ca-bc").addEventListener("click", function (e) { var b = e.target.closest("[data-bc]"); if (b) viecBuoi(b.dataset.bc, b); });
    $("ca-full").addEventListener("click", function () { phongTo(true); });
    $("ca-vebd").addEventListener("click", function () { xacNhan("Vẽ (hoặc vẽ lại) sơ đồ \"Bản đồ tổng\" từ toàn bộ bài làm. Các sơ đồ khác giữ nguyên.", veBanDo, { nut: "Vẽ sơ đồ", tieu: "Vẽ Bản đồ tổng?" }); });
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
    el.innerHTML = (thu ? '👁 <span title="Mọi thứ giống hệt học viên thấy: làm bài, hỏi trợ lý, phỏng vấn, nộp chặng.">Đang xem <b>giao diện học viên</b> (bài mẫu)</span>'
      : '🧪 <span title="Chuyển sang giao diện học viên để thử làm bài như học viên thật."><b>Học viên mẫu</b></span>') +
      '<span class="sp"></span><a class="ca-btn nho ' + (thu ? "" : "chinh") + '" href="/tisa-coach/?hv=' + id + (thu ? "" : "&xem=hv") + '">' + (thu ? "← Về giao diện thầy (duyệt chặng)" : "👁 Xem như học viên") + "</a>" +
      '<button class="ca-btn nho xanh" data-mau="day_du">📘 Xem bài hoàn chỉnh cả lộ trình</button>' +
      '<button class="ca-btn nho" data-mau="tu_dau">Làm lại từ chặng 1</button><button class="ca-btn nho" data-mau="khoi_phuc">Bài mẫu đang làm dở</button>';
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-mau]"); if (!b) return;
      var tuDau = b.dataset.mau === "tu_dau", dayDu = b.dataset.mau === "day_du";
      if (!daXN("mau" + b.dataset.mau, tuDau ? "Xóa sạch bài của học viên mẫu này để thử lại từ chặng 1?" : dayDu ? "Bật bài HOÀN CHỈNH cả lộ trình (đã qua hết) cho học viên mẫu này? Bài đang làm của mẫu sẽ được thay." :
        "Đưa học viên mẫu này về bài mẫu đang làm dở (đã làm chặng 2, 3, chờ duyệt chặng 3)?", function () { b.click(); }, { tieu: "Học viên mẫu", nut: "Đồng ý" })) return;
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
    if (ADMIN) $("ca-tab-bc").hidden = false;
    if (ADMIN) { $("ca-back").hidden = false; $("tl-go").hidden = true; $("tl-chip").hidden = true; $("tl-chi").hidden = false; }
    if (NGUOI.loai === "phu") {
      var out = $("ca-out"); out.hidden = false; out.textContent = "⎋ " + (NGUOI.ten || "Đăng xuất");
      out.addEventListener("click", function () { xacNhan("", function () { fetch("/tisa-coach/dang-xuat", { method: "POST", credentials: "same-origin" }).then(function () { location.href = "/tisa-coach/dang-nhap"; }); }); }, { tieu: "Đăng xuất khỏi Coach 1:1?", nut: "Đăng xuất" });
    }
    ganSuKien(); taiModel();
    fetch("/tisa-coach/api/trang-thai", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { AP.co = !!j.co_apify; AP.mcp = !!j.apify_mcp; if (CHON === 4 || CHON === 5) { canVe = true; veNeuRanh(); } }, function () {});
    napLan1().then(function () {
      $("ca-tai").remove(); hienTinhTrang("ok"); hienPeer();
      CHON = trangThai().hien; veTatCa(); henBoNao(); // bài cũ cũng được đưa vào bộ não ngay lần mở đầu
      if (chiXem) toast("Chương trình đã kết thúc, lộ trình chỉ để xem.");
      setInterval(hoi, 4000);
    }, function (j) {
      $("ca-tai").innerHTML = "<div><h2>Chưa mở được lộ trình</h2><p>" + esc((j && j.error) || "Không kết nối được máy trung tâm.") + '</p><button class="ca-btn chinh" onclick="location.reload()">Thử lại</button></div>';
    });
  }
  batDau();
})();
