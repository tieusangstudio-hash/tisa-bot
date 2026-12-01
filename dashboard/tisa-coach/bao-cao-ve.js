/* Coach 1:1: vẽ báo cáo chẩn đoán doanh nghiệp (dùng ở chặng 2 và trang in /tisa-coach/bao-cao). */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var NGAN = ["Sản phẩm, giá", "Tài chính", "Khách hàng", "Marketing", "Bán hàng", "Chăm sóc khách", "Nhân sự, vận hành", "Hệ thống, AI"];
  var TEN_CHANG = ["Khởi động", "Chẩn đoán", "Chân dung khách hàng", "Phễu sản phẩm", "Mục tiêu tài chính", "Thương hiệu và nội dung", "Marketing đa kênh", "Leadpage", "Tư vấn và chốt sale", "CRM và bán thêm", "Quảng cáo", "Đo lường"];
  function mau(d) { return d < 4 ? "#d64545" : d < 7 ? "#e0a100" : "#1f9d55"; }

  function radar(diem) {
    var n = diem.length || 8, cx = 170, cy = 150, R = 108, out = [];
    function diemTai(i, r) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    [0.25, 0.5, 0.75, 1].forEach(function (k) {
      out.push('<polygon points="' + diem.map(function (_, i) { return diemTai(i, R * k).join(","); }).join(" ") + '" fill="none" stroke="#e4def7" stroke-width="1"/>');
    });
    diem.forEach(function (_, i) { var p = diemTai(i, R); out.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#ece8f8"/>'); });
    var pts = diem.map(function (d, i) { return diemTai(i, R * Math.max(0.03, d.diem / 10)).join(","); }).join(" ");
    out.push('<polygon points="' + pts + '" fill="rgba(109,76,232,.22)" stroke="#6d4ce8" stroke-width="2.5" stroke-linejoin="round"/>');
    diem.forEach(function (d, i) {
      var p = diemTai(i, R * Math.max(0.03, d.diem / 10)), l = diemTai(i, R + 24);
      out.push('<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="' + mau(d.diem) + '"/>');
      var anchor = Math.abs(l[0] - cx) < 8 ? "middle" : l[0] > cx ? "start" : "end";
      out.push('<text x="' + l[0] + '" y="' + (l[1] + 4) + '" text-anchor="' + anchor + '" font-size="11.5" font-weight="600" fill="#4a4566">' + esc(NGAN[i] || d.mang) + " " + d.diem + "</text>");
    });
    return '<svg class="bc-radar" viewBox="-140 0 620 300" role="img" aria-label="Biểu đồ điểm 8 mảng">' + out.join("") + "</svg>";
  }
  function ds(arr) { return arr && arr.length ? "<ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : '<p class="bc-mo">Chưa có.</p>'; }

  function ve(bc, ctx) {
    ctx = ctx || {}; bc = bc || {};
    var diem = bc.diem || [], tb = diem.length ? diem.reduce(function (s, d) { return s + (+d.diem || 0); }, 0) / diem.length : 0;
    var ngay = ctx.luc ? new Date(ctx.luc).toLocaleDateString("vi-VN") : new Date().toLocaleDateString("vi-VN");
    var dn = String(ctx.dn || "").split(/[,.;\n]/)[0].trim();
    var h = '<div class="bc">';
    h += '<header class="bc-bia"><div class="bc-nhan">HỌC VIỆN TISA · COACH 1:1</div><h1>Báo cáo chẩn đoán doanh nghiệp</h1>' +
      (dn ? '<div class="bc-dn">' + esc(dn) + "</div>" : "") +
      '<div class="bc-meta"><span>Học viên: <b>' + esc(ctx.ten || "") + "</b></span>" + (ctx.nganh ? "<span>Ngành: <b>" + esc(ctx.nganh) + "</b></span>" : "") + "<span>Ngày lập: <b>" + ngay + "</b></span></div></header>";
    h += '<section class="bc-tq"><div class="bc-tong" style="--m:' + mau(tb) + '"><b>' + tb.toFixed(1).replace(".", ",") + "</b><small>/ 10 điểm</small></div><div><h2>Tổng quan</h2><p>" + esc(bc.tom_tat) + "</p></div></section>";
    if ((bc.viec_tuan_nay || []).length) h += '<section class="bc-tuan"><h2>⚡ 3 việc làm ngay trong 7 ngày tới</h2><ol>' + bc.viec_tuan_nay.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ol></section>";
    var tong_ro = (bc.thieu_sot || []).filter(function (x) { return x.mat_thang; });
    h += '<section><h2>Điểm sức khỏe 8 mảng</h2><p class="bc-thang">Thang chấm: <b>0 đến 3</b> chưa có · <b>4 đến 6</b> có nhưng chưa đều · <b>7 đến 8</b> đã thành quy trình · <b>9 đến 10</b> tối ưu, tự chạy</p><div class="bc-hai bc-diem">' + radar(diem) + '<div class="bc-thanh">' + diem.map(function (d) {
      return '<div class="bc-t"><div class="bc-t-h"><span>' + esc(d.mang) + '</span><b style="color:' + mau(d.diem) + '">' + d.diem + '</b></div><div class="bc-t-b"><i style="width:' + d.diem * 10 + "%;background:" + mau(d.diem) + '"></i></div><small>' + esc(d.nhan_xet) + "</small></div>";
    }).join("") + "</div></div></section>";
    h += '<section class="bc-hai"><div class="bc-o xanh"><h2>💪 Điểm mạnh</h2>' + ds(bc.diem_manh) + '</div><div class="bc-o"><h2>⚠️ Thiếu sót cần cải thiện</h2>' +
      ((bc.thieu_sot || []).length ? (bc.thieu_sot || []).map(function (x) {
        return '<div class="bc-ts"><span class="bc-muc ' + x.muc + '">' + ({ cao: "Gấp", vua: "Quan trọng", thap: "Nên làm" }[x.muc] || "") + "</span><b>" + esc(x.van_de) + "</b><small>" + esc(x.anh_huong) + "</small>" +
          (x.mat_thang ? '<div class="bc-ro">💸 Đang mất khoảng <b>' + esc(String(x.mat_thang).replace(/\s*\/\s*tháng\s*$/i, "")) + "</b>/tháng" + (x.cach_tinh ? "<small>" + esc(x.cach_tinh) + "</small>" : "") + "</div>" : "") + "</div>";
      }).join("") : '<p class="bc-mo">Chưa có.</p>') + "</div></section>";
    h += '<section class="bc-hai"><div class="bc-o"><h2>📈 Cách tăng doanh thu</h2>' + ds(bc.tang_doanh_thu) + '</div><div class="bc-o"><h2>✂️ Cách giảm chi phí</h2>' + ds(bc.giam_chi_phi) + "</div></section>";
    var ns = bc.nhan_su || {};
    if ((ns.vi_tri || []).length || ns.ket_luan) {
      var DG = { giu: ["Giữ", "giu"], toi_uu: ["Tối ưu", "tu"], giam: ["Giảm", "giam"], tang: ["Nên tăng", "tang"] };
      h += '<section><h2>👥 Chi phí nhân sự</h2><div class="bc-ns-so">' + [["Số người", ns.tong_nguoi], ["Quỹ lương/tháng", ns.quy_luong], ["Trên doanh thu", ns.ty_le_doanh_thu], ["Mức tham khảo ngành", ns.muc_nganh]].filter(function (x) { return x[1]; }).map(function (x) {
        return "<div><small>" + x[0] + "</small><b>" + esc(x[1]) + "</b></div>"; }).join("") + "</div>" + (ns.ket_luan ? '<p class="bc-ns-kl">' + esc(ns.ket_luan) + "</p>" : "") +
        ((ns.vi_tri || []).length ? '<table class="bc-tk bc-ns"><tr><th>Vị trí</th><th>Người</th><th>Lương</th><th>Đánh giá</th><th>Vì sao</th><th>Việc giao cho AI, phần mềm</th><th>Tiết kiệm</th></tr>' + ns.vi_tri.map(function (x) {
          var d = DG[x.danh_gia] || DG.giu;
          return "<tr><td><b>" + esc(x.vi_tri) + "</b></td><td>" + esc(x.so_nguoi) + "</td><td>" + esc(x.luong) + '</td><td><span class="bc-dg ' + d[1] + '">' + d[0] + "</span></td><td>" + esc(x.ly_do) + "</td><td>" + esc(x.viec_giao_ai || "") + "</td><td>" + esc(x.tiet_kiem || "") + "</td></tr>";
        }).join("") + "</table>" : "") + "</section>";
    }
    var ht = (bc.he_thong || []).slice().sort(function (a, b) { return a.uu_tien - b.uu_tien; });
    h += '<section><h2>🧩 Hệ thống cần chuyển giao và áp dụng</h2><div class="bc-ht">' + ht.map(function (x) {
      return '<div class="bc-h u' + x.uu_tien + '"><div class="bc-h-d"><span class="bc-ut">Ưu tiên ' + x.uu_tien + "</span>" + (x.tac_dong ? '<span class="bc-td">' + esc(x.tac_dong) + "</span>" : "") + "</div><b>" + esc(x.ten) + "</b><p>" + esc(x.lam_gi) + "</p>" +
        (x.chang ? '<small>Chặng ' + x.chang + ": " + esc(TEN_CHANG[x.chang - 1] || "") + "</small>" : "") + "</div>";
    }).join("") + "</div></section>";
    if ((bc.ke_hoach_90 || []).length) h += '<section><h2>🗓 Kế hoạch 90 ngày</h2><div class="bc-kh">' + bc.ke_hoach_90.map(function (k) {
      return '<div><span class="bc-moc">' + esc(k.moc) + (k.giai_doan ? " · " + esc(k.giai_doan) : "") + "</span><b>" + esc(k.trong_tam) + "</b>" +
        ((k.chang || []).length ? '<p class="bc-kh-ch">' + k.chang.map(function (c) { return "<span>Chặng " + c + (TEN_CHANG[c - 1] ? ": " + esc(TEN_CHANG[c - 1]) : "") + "</span>"; }).join("") + "</p>" : "") +
        ds(k.viec) + (k.ket_qua ? '<p class="bc-kh-kq">🎯 Cuối tháng: ' + esc(k.ket_qua) + "</p>" : "") + "</div>";
    }).join("") + "</div></section>";
    var o = ctx.tc, TC = ctx.TC;
    if (o && TC) {
      h += '<section><h2>🎯 Mục tiêu tài chính</h2><div class="bc-so">' + [["Lợi nhuận mục tiêu", TC.hienTien(o.ln) + "/tháng"], ["Doanh thu cần", TC.hienTien(o.dt_can) + "/tháng"], ["Cần bán", TC.hienSo(o.sp_can) + " sp"],
        ["Đơn mỗi ngày", TC.hienSo(o.don_ngay)], ["Tỷ suất lợi nhuận", TC.hienPt(o.ty_suat_ln)], ["Hòa vốn", TC.hienSo(o.hoa_von_sp) + " sp"]].map(function (x) { return "<div><small>" + x[0] + "</small><b>" + x[1] + "</b></div>"; }).join("") + "</div></section>";
    }
    var bt = bc.bac_thang || {};
    if (bt.nhan_xet || bt.co_0d || bt.co_3d) h += '<section><h2>🔻 Bậc thang sản phẩm hiện tại</h2><div class="bc-bt">' + [["0đ", "Quà miễn phí", bt.co_0d], ["1đ", "Món mua thử", bt.co_1d], ["3đ", "Sản phẩm chính", bt.co_3d], ["10đ", "Gói cao cấp", bt.co_10d]].map(function (x) {
      var chua = !x[2] || /^chưa/i.test(x[2]); return '<div class="' + (chua ? "chua" : "co") + '"><b>' + x[0] + "</b><small>" + x[1] + "</small><span>" + esc(x[2] || "Chưa có") + "</span></div>"; }).join("") + "</div>" +
      (bt.nhan_xet ? '<p class="bc-mo" style="margin-top:8px">' + esc(bt.nhan_xet) + " Thiết kế đủ 4 bậc ở chặng 4 Phễu sản phẩm.</p>" : "") + "</section>";
    if ((bc.tham_khao || []).length) h += '<section><h2>📏 So với mức tham khảo của ngành</h2><table class="bc-tk"><tr><th>Chỉ số</th><th>Của anh/chị</th><th>Mức tham khảo</th></tr>' + bc.tham_khao.map(function (x) {
      return "<tr><td>" + esc(x.chi_so) + "</td><td><b>" + esc(x.cua_ban) + "</b></td><td>" + esc(x.muc_nganh) + "</td></tr>"; }).join("") + '</table><p class="bc-mo">Mức tham khảo chỉ để so sánh, mỗi doanh nghiệp khác nhau; số thật sẽ đo ở chặng 12.</p></section>';
    var tc = bc.do_tin_cay || {};
    if (tc.muc || (tc.gia_dinh || []).length) h += '<section class="bc-tc"><h2>🔎 Độ tin cậy của báo cáo: ' + ({ cao: "Cao", vua: "Trung bình", thap: "Thấp" }[tc.muc] || "Chưa rõ") + "</h2>" +
      ((tc.gia_dinh || []).length ? "<p>Các nhận định đang là giả định vì thiếu thông tin:</p>" + ds(tc.gia_dinh) : "") +
      ((tc.can_them || []).length ? "<p>Trả lời thêm các câu <b>" + tc.can_them.map(function (x) { return esc(String(x).toUpperCase()); }).join(", ") + "</b> rồi lập lại báo cáo để chính xác hơn.</p>" : "") + "</section>";
    // Câu hỏi đào sâu là ghi chú cho thầy chuẩn bị buổi coach: chỉ hiện khi thầy xem (ctx.thay)
    h += ctx.thay ? '<section class="bc-hai"><div class="bc-o"><h2>📊 Chỉ số theo dõi hằng tuần</h2>' + ds(bc.chi_so) + '</div><div class="bc-o bc-thay"><h2>💬 Câu hỏi đào sâu trong buổi coach <small>chỉ thầy thấy</small></h2>' + ds(bc.cau_hoi_coach) + "</div></section>"
      : '<section><h2>📊 Chỉ số theo dõi hằng tuần</h2>' + ds(bc.chi_so) + "</section>";
    h += '<footer class="bc-chan">Lập bởi Trợ lý Coach 1:1 trên TISA BOT, dựa trên câu trả lời của học viên. Các con số tài chính tính bằng công thức; nhận định của AI cần thầy xác nhận trong buổi coach.</footer></div>';
    return h;
  }
  window.CoachBaoCao = { ve: ve };
})();
