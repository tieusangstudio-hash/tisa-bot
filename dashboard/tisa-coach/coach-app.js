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
    if (TAB === "bc" && !(a && $("ca-bc").contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName))) veBuoi();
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
    var SO = DL.CHANG.length, nop = D.hs_main.nop || {}, c = D.hs_duyet.c || {}, st = {}, hien = SO;
    for (var n = 1; n <= SO; n++) {
      var d = c[n] || {}, np = nop[n] || "";
      var s = { nop: np, d: d };
      s.qua = n === 1 ? !!np : d.tt === "qua";
      s.cho = n > 1 && !!np && (!d.luc || np > d.luc);
      s.sua = !s.cho && d.tt === "sua";
      s.mo = n === 1 || st[n - 1].qua;
      st[n] = s;
    }
    for (n = 1; n <= SO; n++) if (!st[n].qua) { hien = n; break; }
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
    out.push("Tiến độ: đang ở chặng " + st.hien + "; đã qua " + st.soQua + "/" + DL.CHANG.length + " chặng.");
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
    var c4 = X("c4");
    if (c4 && kieu !== "chan_dung") out.push("CHÂN DUNG KHÁCH HÀNG (chặng 4, " + (c4.nguon === "that" ? "từ dữ liệu thật" : "giả định") + "): " + [(c4.nhan_vat || {}).ten, (c4.nhan_vat || {}).tuoi, (c4.nhan_vat || {}).nghe].filter(Boolean).join(", ") +
      "\nNỗi đau: " + (c4.noi_dau || []).map(function (x) { return x.y; }).join("; ") + "\nKhao khát: " + (c4.khao_khat || []).map(function (x) { return x.y; }).join("; ") + "\nLý do chần chừ: " + (c4.ly_do_chan_chu || []).join("; "));
    var kn = X("c5_kenh");
    if (kn && kieu !== "kenh") out.push("KÊNH ĐÃ CHỌN (chặng 5): " + (kn.kenh || []).map(function (k) { return k.ten + " (" + k.vai_tro + ")"; }).join(", ") + "\nTuyến nội dung: " + (kn.tuyen || []).map(function (t) { return t.ten; }).join("; "));
    var dtk = X("c5_dt");
    if (dtk && kieu !== "doi_thu") out.push("ĐỐI THỦ VÀ THỊ TRƯỜNG (chặng 5): " + (dtk.tong_quan || "") + "\nKhoảng trống: " + (dtk.khoang_trong || []).join("; "));
    var pr = TC.pheu(o, vaoPheu());
    if (!pr.thieu && (F("c5.cpa") || F("c5.view_don") || F("c5.pt0") || kn)) out.push("PHỄU CHẶNG 5 (tính bằng công thức):\n" + TC.tomTatPheu(pr));
    if (F("c5.cam_ket")) out.push("CAM KẾT CHẶNG 5: " + F("c5.cam_ket"));
    if (dsTuan().length && kieu !== "tuan") out.push("SỐ THỰC CÁC TUẦN (chặng 11):\n" + duLieuTuan());
    var bgc = buoiCuoi();
    if (bgc && kieu !== "tom_tat_coach") out.push("BUỔI COACH GẦN NHẤT (" + bgc.luc.slice(0, 10) + "): " + (bgc.ghi || "") + "\nViệc thầy giao: " + (bgc.viec || []).join("; "));
    var c6 = X("c6");
    if (c6 && kieu !== "thuong_hieu") out.push("BỘ NHẬN DIỆN (chặng 6): màu " + (c6.mau || []).map(function (m) { return m.ten + " " + m.hex + " (" + (m.dung || "") + ")"; }).join("; ") +
      "\nFont: " + ((c6.font || {}).tieu_de || "") + " / " + ((c6.font || {}).noi_dung || "") + "\nGiọng văn: " + ((c6.giong_van || {}).tinh_cach || "") + ". Nên: " + ((c6.giong_van || {}).nen || []).join("; ") + ". Không nên: " + ((c6.giong_van || {}).khong_nen || []).join("; "));
    var c7 = X("c7");
    if (c7) out.push("KẾ HOẠCH LEADPAGE (chặng 7): " + (c7.kieu === "ban" ? "bán thẳng" : "tặng quà đổi thông tin") + ". Quà: " + (c7.qua || "") + "\nTiêu đề: " + (c7.tieu_de || "") + "\nPhụ đề: " + (c7.phu_de || "") +
      "\nCác khối: " + (c7.khoi || []).map(function (x) { return x.ten + ": " + x.noi_dung; }).join("\n") + "\nForm: " + (c7.form || []).join(", ") + "\nNút: " + (c7.cta || "") + (F("c7.link") ? "\nLink: " + F("c7.link") : ""));
    var c8 = X("c8");
    if (c8 && kieu !== "crm") out.push("CRM (chặng 8): nhóm khách " + (c8.nhom || []).map(function (x) { return x.ten; }).join(", ") + "; Zalo nhắc 3 lần đã soạn; chatbot " + (c8.chatbot || []).length + " câu.");
    var c9 = X("c9");
    if (c9 && kieu !== "quang_cao") out.push("QUẢNG CÁO (chặng 9): " + (c9.muc_tieu || "") + ", " + (c9.nen_tang || "") + ", " + (c9.ngan_sach_ngay || "") + " đồng/ngày. Ngưỡng tắt: " + ((c9.nguong || {}).tat || ""));
    for (var n = 4; n <= DL.CHANG.length; n++) if (F("bai." + n).trim()) out.push("BÀI LÀM CHẶNG " + n + ":\n" + F("bai." + n).trim().slice(0, 2500));
    var c = D.hs_duyet.c || {};
    Object.keys(c).forEach(function (n) { if (c[n].loi) out.push("Thầy nhận xét chặng " + n + ": " + c[n].loi); });
    return out.join("\n\n");
  }

  // ------------------------------------------------------------------ vẽ: thanh số liệu, lộ trình
  function veThanhSo() {
    var o = TC.tinh(vaoTC()), st = trangThai(), H = TC.hienTien, S = TC.hienSo, P = TC.hienPt;
    var td = '<div class="o td" data-di="' + st.hien + '"><small>Tiến độ lộ trình</small><b>' + st.soQua + "/" + DL.CHANG.length + ' chặng</b><div class="bar"><i style="width:' + Math.round(st.soQua * 100 / DL.CHANG.length) + '%"></i></div></div>';
    if (o.thieu.length || !o.sp_can) { $("ca-so").innerHTML = td + '<div class="goi">Hoàn thành chặng 3 (Mục tiêu tài chính) để thấy các con số mục tiêu ở đây.</div>'; return; }
    var oo = [["Lợi nhuận mục tiêu", H(o.ln) + "/th"], ["Doanh thu cần", H(o.dt_can) + "/th"], ["Cần bán", S(o.sp_can) + " " + (o.dv === "sản phẩm" ? "sp" : o.dv)],
      ["Đơn mỗi ngày", S(o.don_ngay)], ["Tỷ suất lợi nhuận", P(o.ty_suat_ln)], ["Hòa vốn", S(o.hoa_von_sp) + " sp"], ["QC tối đa / đơn", H(o.cpa_hoa_von)]];
    $("ca-so").innerHTML = td + oo.map(function (x) { return '<div class="o" data-di="3"><small>' + x[0] + "</small><b>" + x[1] + "</b></div>"; }).join("");
  }
  function veLoTrinh() {
    var st = trangThai();
    $("ca-lt").innerHTML = "<h3>Lộ trình " + DL.CHANG.length + " chặng</h3>" + DL.CHANG.map(function (c) {
      var s = st[c.so], cls = s.qua ? "qua" : s.cho ? "cho" : s.sua ? "sua" : c.so === st.hien ? "dang" : !s.mo ? "khoa" : "";
      var so = s.qua ? "✓" : !s.mo ? "🔒" : c.so;
      var nhan = s.cho ? '<span class="nhan cho">Chờ thầy duyệt</span>' : s.sua ? '<span class="nhan sua">Thầy yêu cầu sửa</span>' : "";
      return '<button class="ca-st ' + cls + '" data-ch="' + c.so + '"' + (c.so === CHON ? ' aria-current="true"' : "") + '><span class="so">' + so + "</span><span><b>" + esc(c.ten) + "</b><small>" + esc(c.ngan) + "</small>" + nhan + "</span></button>";
    }).join("");
  }

  // ------------------------------------------------------------------ vẽ: khu làm bài
  function suaDuoc(n) { var st = trangThai(); return !chiXem && (ADMIN || st[n].mo); }
  function dauChang(c) {
    return '<div class="ch-dau"><div class="k">Chặng ' + c.so + "/" + DL.CHANG.length + "</div><h2>" + esc(c.ten) + "</h2><p>" + esc(c.muc_tieu) + "</p>" +
      c.dau_ra.map(function (x) { return '<span class="ch-chip">✓ ' + esc(x) + "</span>"; }).join("") + "</div>";
  }
  var daVeChang = null;
  function veBai() {
    var cuonCu = $("ca-bai").scrollTop;
    var st = trangThai(); if (!CHON) CHON = st.hien;
    var c = DL.CHANG[CHON - 1], h = dauChang(c);
    var bg = buoiCuoi();
    if (!ADMIN && bg && (bg.viec || []).length && (Date.now() - new Date(bg.luc)) < 30 * 86400000) h += '<div class="viec-thay">📌 <b>Việc thầy giao buổi coach ' + esc(ngayVN(bg.luc)) + ":</b>" + ul(bg.viec) + "</div>";
    if (!st[CHON].mo && !ADMIN) h += '<div class="ch-khoa">🔒 Chặng này mở khi thầy duyệt xong chặng trước. Anh/chị xem trước nội dung được, chưa làm bài được.</div>';
    if (chiXem) h += '<div class="ch-khoa">Chương trình đã kết thúc, lộ trình chỉ để xem lại.</div>';
    h += CHON === 1 ? veC1() : CHON === 2 ? veC2() : CHON === 3 ? veC3() : CHON === 4 ? veC4() : CHON === 5 ? veC5() : CHON === 6 ? veC6() : CHON === 7 ? veC7() : CHON === 8 ? veC8() : CHON === 9 ? veC9() : CHON === 10 ? veCTuVan() : CHON === 11 ? veC10() : veCChung(CHON);
    if (CHON > 1) h += veChan(CHON);
    $("ca-bai-in").innerHTML = h;
    if (CHON === 3) veKetQuaTC();
    if (CHON === 5) veKetQuaPheu();
    if (CHON === 7 && X("c7_html") && $("lp-xem")) $("lp-xem").srcdoc = X("c7_html");
    // Chỉ cuộn lên đầu khi sang chặng khác; bấm nút trong cùng chặng (thêm dòng, AI làm xong...) giữ nguyên chỗ đang xem.
    if (CHON !== daVeChang) $("ca-bai").scrollTop = 0; else $("ca-bai").scrollTop = cuonCu;
    daVeChang = CHON;
  }
  function veC1() {
    var st = trangThai();
    var luoi = DL.CHANG.map(function (c) { return '<div class="gt-o"><span class="s">Chặng ' + c.so + "</span><b>" + esc(c.ten) + "</b><small>" + esc(c.ngan) + "</small></div>"; }).join("");
    return '<div class="gt-hero"><h2>Chào mừng ' + esc(CFG.ten || "anh/chị") + " đến Coach 1:1 🎯</h2><p>" + DL.CHANG.length + " chặng đi từ hiểu doanh nghiệp, đặt mục tiêu bằng con số, tới xây đủ hệ thống marketing, tư vấn chốt sale, chăm sóc khách và đo lường. Mỗi chặng đều có AI làm cùng và thầy duyệt trước khi sang chặng sau.</p></div>" +
      '<div class="the"><h3>Lộ trình ' + DL.CHANG.length + ' chặng</h3><div class="gt-luoi">' + luoi + "</div></div>" +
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
      '<div class="tb-cuon"><table class="tb" id="tb-sp"><thead><tr><td>Tên sản phẩm hoặc nhóm</td><td class="gt">Giá bán</td><td class="gt">Giá vốn</td><td class="gt">Số bán / tháng</td><td class="gt">Tỷ trọng · lãi góp</td><td></td></tr></thead><tbody>' + v.sp.map(function (r, i) {
        return '<tr data-i="' + i + '"><td><input data-sp="ten" value="' + esc(r.ten) + '"' + dis + ' placeholder="Ví dụ: Áo linen"></td><td class="gt"><input data-sp="gia" value="' + esc(r.gia) + '"' + dis + ' placeholder="480k" inputmode="decimal"></td>' +
          '<td class="gt"><input data-sp="von" value="' + esc(r.von) + '"' + dis + ' placeholder="280k" inputmode="decimal"></td><td class="gt"><input data-sp="ty" value="' + esc(r.ty) + '"' + dis + ' placeholder="200 hoặc 50%" inputmode="decimal"></td>' +
          '<td class="gt sp-lg" data-sp-lg="' + i + '"></td><td class="x">' + (sua ? '<button class="xoa" data-xoa="sp" title="Xóa dòng">×</button>' : "") + "</td></tr>";
      }).join("") + '</tbody><tfoot><tr><td colspan="6" id="sp-tb"></td></tr></tfoot></table></div>' + (sua ? '<button class="ca-btn nho vien" data-them="sp" style="margin-top:6px">+ Thêm sản phẩm, nhóm</button>' : "") + "</div>";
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
      cb + '<table class="ct so">' + ct.map(function (x) { return "<tr><td>" + x[0] + "</td><td>" + x[1] + "</td><td>" + esc(x[2]) + "</td></tr>"; }).join("") + "</table>" +
      (o.theo_sp ? '<h3 style="margin:16px 0 8px;font-size:15px">Mỗi tháng cần bán theo từng nhóm</h3><table class="ct">' + o.theo_sp.map(function (d) {
        return "<tr><td>" + esc(d.ten || "(chưa đặt tên)") + "</td><td>" + S(d.sl) + " " + esc(o.dv) + "</td><td>" + P(d.ty_le) + " tỷ trọng · doanh thu " + H(d.dt) + " · lãi góp " + H(d.lai_gop) + "/" + esc(o.dv) + "</td></tr>";
      }).join("") + "</table>" : "") +
      '<h3 style="margin:16px 0 8px;font-size:15px">3 kịch bản</h3><div class="kb">' + o.kich_ban.map(function (k) {
        return '<div class="' + (k.he_so === 1 ? "giua" : "") + '"><small>' + k.ten + " (" + Math.round(k.he_so * 100) + "% sản lượng)</small><b>" + H(k.ln) + "</b><small>lợi nhuận · " + S(k.sp) + " sp · " + H(k.dt) + " doanh thu</small></div>";
      }).join("") + "</div>";
    veThanhSo();
  }
  // ------------------------------------------------------------------ chặng 4, 5 (đợt 2)
  var AP = { co: false, dang: "" };   // AP.co: máy đã gắn token Apify; AP.dang: việc đang chạy
  function X(k) { return (D.hs_main.x || {})[k]; }
  function datX(k, v) { dat("hs_main", "x|" + k, v); }
  function dong(t) { return String(t || "").split(/\n/).map(function (x) { return x.trim(); }).filter(Boolean); }
  function oApify() { // token Apify lấy từ phần Kết nối của TISA BOT, trang không hỏi token
    if (AP.co) return '<p class="goi-y" style="margin:0 0 8px">✓ TISA BOT đã kết nối Apify, quét được ngay.</p>';
    return '<div class="cb vang" style="margin-bottom:10px"><b>TISA BOT chưa kết nối Apify.</b> Vào phần <b>Kết nối</b> của TISA BOT, kết nối Apify theo hướng dẫn của thầy, rồi bấm <button class="ai-nho" data-c45="kiem-apify">Kiểm tra lại</button>. Chưa có Apify vẫn làm được: AI vẽ chân dung dạng giả định.</div>';
  }
  function trangQuet(tho) {
    if (!tho) return "";
    var ds = (tho.nguon || []).map(function (x) { return "<li>" + esc(x.nguon.slice(0, 80)) + ": " + (x.loi ? '<span style="color:#b42323">' + esc(x.loi) + "</span>" : "<b>" + x.so + "</b> mục") + "</li>"; }).join("");
    return '<p class="goi-y" style="margin:8px 0 4px">Lần quét ' + esc(luc(tho.luc)) + ": <b>" + (tho.muc || []).length + "</b> mục dữ liệu.</p><ul class=\"goi-y\" style=\"margin:0 0 6px;padding-left:18px\">" + ds + "</ul>";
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
    var h = '<div class="the"><h3>1. Kênh và tuyến nội dung</h3><p class="goi-y">AI đọc chân dung khách hàng (chặng 4), bảng tài chính và đối thủ để chọn kênh chính, kênh phụ và các tuyến nội dung, kèm số giả định hợp ngành cho phễu bên dưới.</p>' +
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
        ((dt.khoang_trong || []).length ? "<h4>🎯 Khoảng trống mình chiếm được</h4><ul>" + dt.khoang_trong.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    }
    h += "</div>";
    function o(ma, nhan, goi, mdv) { return '<div><label>' + nhan + '</label><input type="number" min="0" data-f="c5.' + ma + '" value="' + esc(F("c5." + ma)) + '" placeholder="' + esc(mdv) + '"' + dis + '>' + (goi ? '<p class="goi-y">' + goi + "</p>" : "") + "</div>"; }
    var pt = F("c5.pt0") || md0.pt0;
    h += '<div class="the"><h3>3. Phễu 0 đồng và phễu trả phí</h3><p class="goi-y">Số đơn cần bán lấy từ bảng tài chính chặng 3. Chưa có số thật thì để trống, máy dùng số giả định hợp ngành (chữ mờ trong ô).</p>' +
      '<label style="font-weight:600;font-size:13.5px">Tỷ lệ đơn từ nguồn 0 đồng (nội dung, khách cũ, giới thiệu): <input type="number" min="0" max="100" data-f="c5.pt0" value="' + esc(F("c5.pt0")) + '" placeholder="' + md0.pt0 + '"' + dis + ' style="width:70px"> %</label>' +
      '<input type="range" min="0" max="100" step="5" data-f="c5.pt0" value="' + esc(pt) + '"' + dis + ' style="width:100%;margin:6px 0 12px">' +
      '<div class="o-nhap">' + o("view_don", "Số view ra 1 đơn", "Chưa biết: bán lẻ thường 800 đến 1.500 view/đơn.", md0.view_don) + o("view_video", "View trung bình 1 video, 1 kênh", "Video tốt nhất của anh/chị được bao nhiêu? Lấy mức trung bình, không lấy mức đỉnh.", md0.view_video) +
      o("so_kenh", "Số kênh đăng cùng 1 video", "Ví dụ đăng cả Facebook Reels, TikTok, YouTube Shorts thì là 3.", md0.so_kenh) + o("cpa", "Chi phí quảng cáo ra 1 đơn (đồng)", "Đã chạy thì lấy số thật (mục D3 chặng 2).", md0.cpa) + "</div>" +
      '<div id="pheu-kq" style="margin-top:12px"></div></div>';
    h += '<div class="the"><h3>4. Cam kết mỗi ngày</h3><textarea rows="2" data-f="c5.cam_ket"' + dis + ' style="width:100%;border:1px solid #ddd6f3;border-radius:10px;padding:9px 11px" placeholder="Ví dụ: mỗi ngày đăng 2 video lên 3 kênh, chạy quảng cáo 1,3tr">' + esc(F("c5.cam_ket")) + "</textarea>" +
      (sua ? '<div class="hanh-dong" style="margin-top:8px"><button class="ca-btn nho vien" data-c45="cam-ket-5">Điền theo phễu</button></div>' : "") + "</div>";
    return h + baiLam(5, sua);
  }
  function veKetQuaPheu() {
    var el = $("pheu-kq"); if (!el) return;
    var o = TC.tinh(vaoTC()), r = TC.pheu(o, vaoPheu()), H = TC.hienTien, S = TC.hienSo;
    if (r.thieu) { el.innerHTML = '<div class="cb vang">Làm xong bảng tài chính chặng 3 (có số đơn cần bán) thì phễu mới tính được.</div>'; return; }
    el.innerHTML = '<div class="pheu-hai"><div class="pheu-o"><h4>🌱 Phễu 0 đồng</h4><b>' + S(r.don0) + " đơn/tháng</b>" +
      "<p>" + S(r.don0) + " đơn × " + S(r.view_don) + " view = <b>" + S(r.view_can) + " view/tháng</b></p><p>Mỗi video " + S(r.view_video) + " view × " + TC.chu1(r.so_kenh) + " kênh = " + S(r.view_moi_video) + " view</p>" +
      '<div class="kq noi"><small>Cần làm</small><b>' + S(r.video_thang) + " video/tháng</b><em>" + TC.chu1(r.video_ngay) + " video mỗi ngày</em></div></div>" +
      '<div class="pheu-o"><h4>💸 Phễu trả phí</h4><b>' + S(r.donP) + " đơn/tháng</b><p>" + S(r.donP) + " đơn × " + H(r.cpa) + " = <b>" + H(r.ngan_sach) + "/tháng</b></p><p>ROAS " + (r.roas ? TC.chu1(r.roas) : "–") + " · mỗi đơn còn lại " + H(r.con_lai_don) + " (tối đa chịu được " + H(o.cpa_hoa_von) + ")</p>" +
      '<div class="kq noi"><small>Ngân sách quảng cáo</small><b>' + H(r.ns_ngay) + " mỗi ngày</b><em>" + H(r.ngan_sach) + " mỗi tháng</em></div></div></div>" +
      '<p style="margin:10px 0 6px">Lợi nhuận ước tính sau quảng cáo: <b>' + H(r.ln_sau_qc) + "</b> (mục tiêu " + H(o.ln) + ")</p>" +
      r.canh_bao.map(function (c) { return '<div class="cb ' + c.muc + '">' + esc(c.t) + "</div>"; }).join("");
  }
  function viecC45(viec, nut) {
    if (viecC69(viec, nut)) return;
    if (viec === "kiem-apify") {
      fetch("/tisa-coach/api/trang-thai", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
        AP.co = !!j.co_apify; toast(AP.co ? "Đã thấy kết nối Apify." : "Vẫn chưa thấy kết nối Apify. Kiểm tra lại phần Kết nối (đã bật chưa).", !AP.co); veBai();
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
  function veC6() {
    var k = X("c6"), h = '<div class="the"><h3>1. Bộ nhận diện và quy trình nội dung</h3><p class="goi-y">AI đọc chân dung khách hàng, kênh và đối thủ để chốt màu, font, phong cách ảnh, giọng văn; dựng quy trình viết bài, làm video; và đề xuất các cộng sự AI làm thay. Mọi ấn phẩm sau này (ảnh, video, leadpage) dùng chung bộ này.</p>' +
      nutAI(6, "AI xây bộ nhận diện và quy trình", "Làm lại bộ nhận diện");
    if (k) {
      h += '<div class="cd"><h4>🎨 Màu thương hiệu</h4><div class="mau-luoi">' + (k.mau || []).map(function (m) {
        var hex = /^#[0-9a-f]{3,8}$/i.test(m.hex || "") ? m.hex : "#cccccc";
        return '<div class="mau-o"><i style="background:' + hex + '"></i><b>' + esc(m.ten) + "</b><small>" + esc(hex) + " · " + esc(m.dung || "") + "</small></div>"; }).join("") + "</div>" +
        (k.font ? "<h4>🔤 Font chữ</h4><p>Tiêu đề: <b>" + esc(k.font.tieu_de) + "</b> · Nội dung: <b>" + esc(k.font.noi_dung) + "</b>. " + esc(k.font.ly_do || "") + "</p>" : "") +
        "<h4>📷 Phong cách ảnh</h4>" + ul(k.phong_cach_anh) +
        (k.giong_van ? "<h4>🗣 Giọng văn: " + esc(k.giong_van.tinh_cach || "") + '</h4><div class="cd-hai"><div><b>Nên</b>' + ul(k.giong_van.nen) + "</div><div><b>Không nên</b>" + ul(k.giong_van.khong_nen) + "</div></div>" +
          (k.giong_van.vi_du ? '<div class="cd-trich">' + esc(k.giong_van.vi_du) + "</div>" : "") : "") +
        "<h4>✍️ Quy trình viết content</h4>" + bangBuoc(k.quy_trinh_content) + "<h4>🎬 Quy trình làm video</h4>" + bangBuoc(k.quy_trinh_video) +
        (k.brief_edit ? "<h4>📋 Bản giao việc edit video" + nutChep(k.brief_edit) + '</h4><div class="cs-hd">' + esc(k.brief_edit).replace(/\n/g, "<br>") + "</div>" : "") +
        ((k.y_tuong_video_qc || []).length ? "<h4>🎯 Ý tưởng video quảng cáo</h4>" + k.y_tuong_video_qc.map(function (v) { return '<div class="tuyen-o" style="margin-bottom:8px"><b>Hook: ' + esc(v.hook) + "</b><small>" + esc(v.noi_dung || "") + "</small>" + (v.cta ? "<small>CTA: " + esc(v.cta) + "</small>" : "") + "</div>"; }).join("") : "") +
        veCongSu(6, k.cong_su) + "</div>";
    }
    return h + "</div>" + baiLam(6, suaDuoc(6));
  }
  function bangBuoc(a) { return (a || []).length ? '<table class="ct">' + a.map(function (b, i) { return "<tr><td>" + (i + 1) + ". " + esc(b.buoc) + "</td><td>" + esc(b.ai_lam || "") + "</td><td>" + esc(b.ghi_chu || "") + "</td></tr>"; }).join("") + "</table>" : ""; }
  function veC7() {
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
    return h + "</div>" + baiLam(8, suaDuoc(8));
  }
  function veC9() {
    var k = X("c9"), o = TC.tinh(vaoTC()), pr = TC.pheu(o, vaoPheu()), H = TC.hienTien;
    var h = '<div class="the"><h3>1. Ngưỡng tắt, giữ, tăng (tính theo bảng tài chính)</h3>' + (o.cpa_hoa_von ? '<div class="nguong"><div class="do"><b>Tắt</b>chi phí ra 1 đơn trên ' + H(o.cpa_hoa_von) + " (mức tối đa: đơn nào cũng lỗ)</div>" +
      '<div class="vang"><b>Giữ, theo dõi</b>từ ' + H(o.cpa_hoa_von * 0.6) + " đến " + H(o.cpa_hoa_von * 0.8) + "</div>" + '<div class="xanh"><b>Tăng 20% ngân sách</b>dưới ' + H(o.cpa_hoa_von * 0.6) + " liên tục 3 ngày</div></div>" +
      (!pr.thieu ? '<p class="goi-y">Phễu chặng 5: ' + TC.hienSo(pr.donP) + " đơn từ quảng cáo mỗi tháng, ngân sách " + H(pr.ns_ngay) + "/ngày, chi phí ra 1 đơn dự kiến " + H(pr.cpa) + ".</p>" : "") : '<p class="goi-y">Làm xong chặng 3 để có mức quảng cáo tối đa mỗi đơn.</p>') + "</div>";
    h += '<div class="the"><h3>2. Kế hoạch chiến dịch</h3><p class="goi-y">AI lên chiến dịch khớp phễu: mục tiêu, ngân sách, nhóm quảng cáo, tệp khách, 3 mẫu quảng cáo viết sẵn, lịch xem số và danh sách kiểm tra trước khi bật. Quảng cáo thật chỉ bật khi anh/chị tự duyệt.</p>' + nutAI(9, "AI lên kế hoạch quảng cáo", "Làm lại kế hoạch");
    if (k) h += '<div class="cd"><p><b>Mục tiêu:</b> ' + esc(k.muc_tieu || "") + " · <b>Nền tảng:</b> " + esc(k.nen_tang || "") + (k.ngan_sach_ngay ? " · <b>Ngân sách:</b> " + H(+k.ngan_sach_ngay) + "/ngày" : "") + "</p>" +
      ((k.cau_truc || []).length ? '<table class="ct">' + k.cau_truc.map(function (x) { return "<tr><td><b>" + esc(x.nhom) + "</b></td><td>" + esc(x.tep || "") + "</td><td>" + esc(x.ngan_sach || "") + "</td></tr>"; }).join("") + "</table>" : "") +
      "<h4>📝 Mẫu quảng cáo</h4>" + (k.mau_qc || []).map(function (m) { return '<div class="tin"><b>' + esc(m.tieu_de) + nutChep(m.tieu_de + "\n\n" + m.noi_dung) + "</b><div>" + esc(m.noi_dung || "").replace(/\n/g, "<br>") + "</div><small>Hình: " + esc(m.hinh || "") + " · Nút: " + esc(m.cta || "") + "</small></div>"; }).join("") +
      (k.nguong ? "<h4>🚦 Ngưỡng theo AI</h4>" + ul(["Tắt: " + (k.nguong.tat || ""), "Giữ: " + (k.nguong.giu || ""), "Tăng: " + (k.nguong.tang || "")]) : "") +
      (k.lich_xem ? "<h4>🗓 Lịch xem số</h4><p>" + esc(k.lich_xem) + "</p>" : "") + ((k.kiem_tra || []).length ? "<h4>✅ Kiểm tra trước khi bật</h4>" + ul(k.kiem_tra) : "") +
      '<p class="goi-y">Muốn TISA BOT lên chiến dịch thật (để ở trạng thái tạm dừng chờ duyệt): mở mục <b>Quảng Cáo</b> hoặc nhắn Hỏi nhanh "lên camp theo kế hoạch chặng 9".</p>' + veCongSu(9, k.cong_su) + "</div>";
    return h + "</div>" + baiLam(9, suaDuoc(9));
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
    try { if (window.top && window.top.TISAOpenCongSu) { window.top.TISAOpenCongSu("agent:" + slug); return; } } catch (e) { /* khác khung */ }
    window.open("/#cs=" + encodeURIComponent("agent:" + slug), "_blank");
  }
  // ------------------------------------------------------------------ chặng 10: tư vấn và chốt sale (V3.94)
  function veCTuVan() {
    var sua = suaDuoc(10), k = X("c_tv"), o = TC.tinh(vaoTC()), S = TC.hienSo, P = TC.hienPt;
    var h = "";
    if (o.sp_can) {
      var dong = [o.chot, o.chot + 5, o.chot + 10].map(function (c) { var kh = Math.ceil(o.don_can / (c / 100)); return "<tr><td>Chốt " + TC.chu1(c) + "%</td><td>" + S(kh) + " khách hỏi/tháng</td><td>" + S(kh / (o.ngay || 30)) + " mỗi ngày</td></tr>"; }).join("");
      h += '<div class="the"><h3>1. Tỷ lệ chốt quyết định bao nhiêu khách cần kéo về</h3><p class="goi-y">Cần ' + S(o.don_can) + " đơn mỗi tháng. Tư vấn giỏi hơn thì cần ít khách hỏi hơn, đỡ tiền quảng cáo và công làm nội dung:</p>" +
        '<table class="ct">' + dong + "</table></div>";
    }
    h += '<div class="the"><h3>2. Kịch bản tư vấn và chốt sale</h3><p class="goi-y">AI đọc chân dung khách hàng (nỗi đau, lý do chần chừ, câu hay hỏi), giá, leadpage và CRM để viết quy trình từ lúc khách nhắn tới lúc chốt, tin mẫu từng bước, bộ xử lý từ chối, cách chốt, bán thêm, chăm sau bán và câu trả lời cho chatbot.</p>' +
      nutAI(10, "AI viết kịch bản tư vấn và chốt sale", "Viết lại kịch bản");
    if (k) {
      h += '<div class="cd"><h4>🧭 Quy trình tư vấn</h4>' + (k.quy_trinh || []).map(function (b, i) {
        return '<div class="tin"><b>' + (i + 1) + ". " + esc(b.buoc) + "</b>" + (b.muc_tieu ? "<small>Mục tiêu: " + esc(b.muc_tieu) + "</small>" : "") +
          (b.mau || []).map(function (m) { return '<div class="tv-mau">' + esc(m).replace(/\n/g, "<br>") + nutChep(m) + "</div>"; }).join("") + (b.luu_y ? "<small>Lưu ý: " + esc(b.luu_y) + "</small>" : "") + "</div>";
      }).join("") +
        ((k.cau_hoi_nhu_cau || []).length ? "<h4>❓ Câu hỏi khai thác nhu cầu</h4>" + ul(k.cau_hoi_nhu_cau) : "") +
        ((k.tu_choi || []).length ? "<h4>🛡 Xử lý từ chối</h4>" + k.tu_choi.map(function (t) {
          return '<div class="tin"><b>Khách: “' + esc(t.cau) + "”</b>" + (t.y_nghia ? "<small>Thực ra khách lo: " + esc(t.y_nghia) + "</small>" : "") +
            '<div class="tv-mau">' + esc(t.tra_loi || "").replace(/\n/g, "<br>") + nutChep(t.tra_loi || "") + "</div>" + (t.cau_chot ? '<div class="tv-mau chot">Chốt: ' + esc(t.cau_chot) + nutChep(t.cau_chot) + "</div>" : "") + "</div>";
        }).join("") : "") +
        ((k.ky_thuat_chot || []).length ? "<h4>🎯 Cách chốt đơn</h4>" + k.ky_thuat_chot.map(function (t) { return '<div class="tin"><b>' + esc(t.ten) + "</b><small>Dùng khi: " + esc(t.khi || "") + '</small><div class="tv-mau">' + esc(t.mau || "") + nutChep(t.mau || "") + "</div></div>"; }).join("") : "") +
        ((k.ban_them || []).length ? "<h4>🛍 Bán thêm</h4>" + k.ban_them.map(function (t) { return '<div class="tin"><b>' + esc(t.khi) + '</b><div class="tv-mau">' + esc(t.mau || "") + nutChep(t.mau || "") + "</div></div>"; }).join("") : "") +
        ((k.sau_ban || []).length ? "<h4>💝 Chăm sau bán</h4>" + k.sau_ban.map(function (t) { return '<div class="tin"><b>' + esc(t.moc) + '</b><div class="tv-mau">' + esc(t.tin || "") + nutChep(t.tin || "") + "</div></div>"; }).join("") : "") +
        ((k.chatbot || []).length ? '<h4>🤖 Câu trả lời cho chatbot <button class="ai-nho" data-c45="tai-bot">⬇ Tải bộ câu trả lời</button></h4><table class="ct">' + k.chatbot.map(function (x) { return "<tr><td><b>" + esc(x.hoi) + "</b></td><td>" + esc(x.tra_loi) + "</td></tr>"; }).join("") + "</table>" +
          '<p class="goi-y">Cài vào TISA BOT: mở mục <b>Chatbot</b>, dán bộ câu trả lời vào phần kiến thức để chatbot trực Fanpage, Zalo 24/7.</p>' : "") +
        (k.kpi ? "<h4>📊 Chỉ số tư vấn</h4>" + ul([k.kpi.ty_le_chot ? "Tỷ lệ chốt mục tiêu: " + k.kpi.ty_le_chot : "", k.kpi.phan_hoi ? "Trả lời khách trong: " + k.kpi.phan_hoi : ""].filter(Boolean).concat(k.kpi.khac || [])) : "") +
        veCongSu(10, k.cong_su) + "</div>";
    }
    h += "</div>";
    h += '<div class="the"><h3>3. Luyện chốt sale với khách giả lập</h3><p class="goi-y">AI đóng vai một khách hàng thật của anh/chị (lấy từ chân dung khách hàng), nhắn tin như khách thật và đưa ra lời từ chối. Anh/chị tư vấn trong khung trợ lý bên phải. Nhắn "chấm điểm" để AI thoát vai, chấm điểm và chỉ câu nên nói thay.</p>' +
      (ADMIN ? "" : '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="luyen"' + (sua ? "" : " disabled") + ">🎭 Bắt đầu luyện chốt sale</button></div>") + "</div>";
    return h + baiLam(10, sua);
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
      '<p class="goi-y">Lấy từ bảng tài chính (chặng 3) và phễu (chặng 5), nhân 7 ngày.</p>' : '<div class="cb vang">Làm xong chặng 3 và 5 để có kế hoạch tuần.</div>') + "</div>";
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
    h += "</div>" + veNhatKy(false);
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
    Object.keys(nop).forEach(function (n) { if (nop[n] > tu) out.push("Nộp chặng " + n + " lúc " + nop[n]); });
    Object.keys(c).forEach(function (n) { if ((c[n].luc || "") > tu) out.push("Thầy " + (c[n].tt === "qua" ? "cho qua" : "yêu cầu sửa") + " chặng " + n + (c[n].loi ? ": " + c[n].loi : "")); });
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
    var sua = suaDuoc(n), c = DL.CHANG[n - 1];
    return '<div class="the"><h3>Công cụ của chặng</h3><p class="goi-y">Công cụ AI chuyên sâu của chặng này (quét thị trường bằng Apify, tạo cộng sự trong Đội Quân AI…) đang được hoàn thiện. Trong lúc chờ, anh/chị làm bài ở ô dưới và hỏi Trợ lý Coach bên phải: trợ lý đã đọc hồ sơ, bảng tài chính và báo cáo chẩn đoán của anh/chị.</p>' +
      (sua && !ADMIN ? '<div class="hanh-dong"><button class="ca-btn vien" data-hoi="Hướng dẫn em làm chặng ' + n + " (" + esc(c.ten) + ') theo đúng doanh nghiệp của em: cần làm những bước nào, đầu ra là gì?">✨ Hướng dẫn em làm chặng này</button></div>' : "") + "</div>" +
      baiLam(n, sua);
  }
  function baiLam(n, sua) {
    return (F("bai." + n).trim() && !SUA_BAI[n] ? '<div class="the"><h3>Bài làm chặng ' + n + (sua ? '<span class="dem"><button class="ai-nho" data-sua-bai="' + n + '">✏️ Sửa bài làm</button></span>' : "") + '</h3><div class="bai-xem">' + md(F("bai." + n)) + "</div></div>"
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
      (n < DL.CHANG.length ? '<button class="ca-btn chinh" data-di="' + (n + 1) + '">Sang chặng ' + (n + 1) + " →</button>" : "") + "</div>";
    return '<div class="ch-chan ' + (s.sua ? "sua" : "") + '">' + (s.sua ? '<div class="tt">Thầy yêu cầu sửa: ' + esc(d.loi || "xem lại bài") + "</div>" : '<div class="tt">Làm xong thì nộp để thầy duyệt và mở chặng sau.</div>') +
      '<button class="ca-btn chinh" data-lam="nop">' + (s.sua ? "Nộp lại cho thầy" : "Nộp cho thầy duyệt") + "</button></div>";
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
      : '<div class="tl-trong">' + (ADMIN ? "Học viên chưa trò chuyện với trợ lý." : "Chào " + esc(CFG.ten || "anh/chị") + "! Em là Trợ lý Coach 1:1, đã đọc hồ sơ của anh/chị. Hỏi em bất cứ điều gì về chặng đang làm nhé.") + "</div>";
    if (dangHoi) ds += '<div class="tl-tn a cho">Trợ lý đang soạn trả lời…</div>';
    var el = $("tl-ds"), cuoi = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    el.innerHTML = ds; if (cuoi || dangHoi) el.scrollTop = el.scrollHeight;
    $("tl-pv").hidden = !PV; $("tl-luyen").hidden = !LUYEN;
    if (ADMIN) return;
    var n = CHON || trangThai().hien, chip = ["Bước tiếp theo em nên làm gì?"];
    if (n === 2) chip = ["Phỏng vấn em", "Câu nào em trả lời còn sơ sài?", "Bước tiếp theo em nên làm gì?"];
    else if (n === 3) chip = ["Soát bảng tài chính", "Làm sao đạt mục tiêu dễ hơn?", "Giải thích lãi góp và hòa vốn"];
    else if (n === 10) chip = LUYEN ? ["chấm điểm"] : ["🎭 Luyện chốt sale", "Khách chê đắt thì trả lời sao?", "Khách nói để suy nghĩ thì làm gì?"];
    else if (n > 3) chip = ["Hướng dẫn em làm chặng này", "Bước tiếp theo em nên làm gì?"];
    $("tl-chip").innerHTML = chip.map(function (c) { return "<button>" + esc(c) + "</button>"; }).join("");
  }
  function moTroLy() { $("ca-tl").classList.add("mo"); setTimeout(function () { $("tl-o").focus(); }, 50); }
  function gui(text, kieu) {
    if (ADMIN || chiXem || dangHoi) return;
    kieu = kieu || (LUYEN ? "luyen_sale" : PV ? "phong_van" : "chat");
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
  function chonChang(n) { CHON = Math.max(1, Math.min(DL.CHANG.length, n)); moTab("lt"); veTatCa(); }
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
    function chua(pid, n) { add(pid, "Chưa làm: chặng " + n); }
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
    var dk = nhanh("XÂY DỰNG ĐA KÊNH", "#E2A81C", "l", F("bai.5"));
    if (kn) {
      (kn.kenh || []).slice(0, 5).forEach(function (x) { add(dk, x.ten + (x.vai_tro === "chinh" ? " (chính)" : x.vai_tro === "thu" ? " (thử)" : "")); });
      var ty = add(dk, "Tuyến nội dung"); (kn.tuyen || []).slice(0, 4).forEach(function (t) { add(ty, t.ten); });
    } else if (F("bai.5").trim()) yChinh(F("bai.5"), 4).forEach(function (t) { add(dk, t); }); else chua(dk, 5);
    if (!pr.thieu) { add(dk, "Phễu 0 đồng: " + S(pr.video_thang) + " video/tháng (" + TC.chu1(pr.video_ngay) + "/ngày)"); add(dk, "Phễu trả phí: " + H(pr.ns_ngay) + "/ngày quảng cáo"); }
    var BAI = [[6, "THƯƠNG HIỆU VÀ NỘI DUNG", "#0EA5E9", "l"], [7, "LEADPAGE", "#EF5B5B", "l"], [8, "CRM", "#14A89A", "l"], [9, "CHẠY QUẢNG CÁO", "#F59E0B", "l"], [10, "TƯ VẤN VÀ CHỐT SALE", "#8B5CF6", "r"], [11, "ĐO LƯỜNG VÀ TỐI ƯU", "#64748B", "r"]], ma = {};
    function cauTruc(n) { // ý chính lấy từ phần AI đã làm ở chặng 6 đến 9 (nếu có)
      var k = X({ 6: "c6", 7: "c7", 8: "c8", 9: "c9", 10: "c_tv" }[n]); if (!k) return [];
      var cs = (k.cong_su || []).map(function (c) { return "Cộng sự: " + c.ten; });
      if (n === 6) return ["Màu: " + (k.mau || []).map(function (m) { return m.ten; }).join(", "), "Font: " + ((k.font || {}).tieu_de || ""), "Giọng văn: " + ((k.giong_van || {}).tinh_cach || "")].concat(cs);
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
    $("ca-lt").addEventListener("click", function (e) { var b = e.target.closest("[data-ch]"); if (b) chonChang(+b.dataset.ch); });
    $("ca-so").addEventListener("click", function (e) { var b = e.target.closest("[data-di]"); if (b) chonChang(+b.dataset.di); });
    var bai = $("ca-bai");
    bai.addEventListener("input", function (e) {
      var t = e.target;
      if (t.dataset.f) { datF(t.dataset.f, t.value); if (/^cd\./.test(t.dataset.f)) { veThanhSo(); } if (/^c5\.(pt0|view_don|view_video|so_kenh|cpa)$/.test(t.dataset.f)) { if (t.type === "range") { var nb = document.querySelector('[data-f="c5.pt0"][type="number"]'); if (nb) nb.value = t.value; } else if (t.dataset.f === "c5.pt0") { var rg = document.querySelector('[data-f="c5.pt0"][type="range"]'); if (rg) rg.value = t.value; } veKetQuaPheu(); } if (t.dataset.f === "tc.cam_ket") return; }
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
      if (b.dataset.c45 === "luu-tuan") { luuTuan(); return; }
      if (b.dataset.c45 === "ai-tuan") { aiTuan(); return; }
      if (b.dataset.c45) { viecC45(b.dataset.c45, b); return; }
      if (b.dataset.chep != null) { (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.chep) : Promise.reject()).then(function () { toast("Đã chép."); }, function () { toast("Trình duyệt chặn chép, bôi đen để chép tay.", true); }); return; }
      if (b.dataset.congSu) { taoCongSu(b.dataset.congSu, b); return; }
      if (b.dataset.moCs) { moCongSu(b.dataset.moCs); return; }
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
      if (t === "Phỏng vấn em") { PV = true; LUYEN = false; gui("", "phong_van"); return; }
      if (LUYEN && t === "chấm điểm") { gui(t, "luyen_sale"); return; }
      if (t === "🎭 Luyện chốt sale") { LUYEN = true; PV = false; veTroLy(); gui("bắt đầu", "luyen_sale"); return; }
      if (t === "Soát bảng tài chính") { gui("Soát giúp em bảng mục tiêu tài chính.", "soat_tc"); return; }
      gui(t, "chat");
    });
    $("tl-dung").addEventListener("click", function () { PV = false; veTroLy(); toast("Đã dừng phỏng vấn. Hỏi gì cứ nhắn trợ lý nhé."); });
    $("tl-luyen-cham").addEventListener("click", function () { gui("chấm điểm", "luyen_sale"); });
    $("tl-luyen-dung").addEventListener("click", function () { LUYEN = false; veTroLy(); toast("Đã dừng luyện chốt sale."); });
    var o = $("tl-o");
    function guiO() { var t = o.value; o.value = ""; o.style.height = ""; gui(t); }
    $("tl-gui").addEventListener("click", guiO);
    o.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); guiO(); } });
    o.addEventListener("input", function () { o.style.height = ""; o.style.height = Math.min(140, o.scrollHeight) + "px"; });
    $("ca-tl-mo").addEventListener("click", moTroLy);
    $("ca-bc").addEventListener("click", function (e) { var b = e.target.closest("[data-bc]"); if (b) viecBuoi(b.dataset.bc, b); });
    $("ca-full").addEventListener("click", function () { phongTo(true); });
    $("ca-vebd").addEventListener("click", function () { if (confirm("Vẽ (hoặc vẽ lại) sơ đồ \"Bản đồ tổng\" từ toàn bộ bài làm? Các sơ đồ khác giữ nguyên.")) veBanDo(); });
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
      if (!confirm(tuDau ? "Xóa sạch bài của học viên mẫu này để thử lại từ chặng 1?" : dayDu ? "Bật bài HOÀN CHỈNH cả lộ trình (đã qua hết) cho học viên mẫu này? Bài đang làm của mẫu sẽ được thay." :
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
    if (ADMIN) $("ca-tab-bc").hidden = false;
    if (ADMIN) { $("ca-back").hidden = false; $("tl-go").hidden = true; $("tl-chip").hidden = true; $("tl-chi").hidden = false; }
    if (NGUOI.loai === "phu") {
      var out = $("ca-out"); out.hidden = false; out.textContent = "⎋ " + (NGUOI.ten || "Đăng xuất");
      out.addEventListener("click", function () { if (confirm("Đăng xuất khỏi Coach 1:1?")) fetch("/tisa-coach/dang-xuat", { method: "POST", credentials: "same-origin" }).then(function () { location.href = "/tisa-coach/dang-nhap"; }); });
    }
    ganSuKien();
    fetch("/tisa-coach/api/trang-thai", { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { AP.co = !!j.co_apify; if (CHON === 4 || CHON === 5) { canVe = true; veNeuRanh(); } }, function () {});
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
