/* Coach 1:1: vẽ báo cáo chẩn đoán doanh nghiệp (dùng ở chặng 2 và trang in /tisa-coach/bao-cao). */
(function () {
  "use strict";
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  var NGAN = ["Sản phẩm, giá", "Tài chính", "Khách hàng", "Marketing", "Bán hàng", "Chăm sóc khách", "Nhân sự, vận hành", "Hệ thống, AI"];
  var TEN_CHANG = ["Giới thiệu", "Chẩn đoán", "Mục tiêu tài chính", "Chân dung khách hàng", "Marketing đa kênh", "Thương hiệu, nội dung", "Leadpage", "CRM, chăm sóc", "Chạy quảng cáo", "Tư vấn, chốt sale", "Đo lường, tối ưu"];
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
    return '<svg class="bc-radar" viewBox="-90 0 520 300" role="img" aria-label="Biểu đồ điểm 8 mảng">' + out.join("") + "</svg>";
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
    h += '<section><h2>Điểm sức khỏe 8 mảng</h2><div class="bc-hai bc-diem">' + radar(diem) + '<div class="bc-thanh">' + diem.map(function (d) {
      return '<div class="bc-t"><div class="bc-t-h"><span>' + esc(d.mang) + '</span><b style="color:' + mau(d.diem) + '">' + d.diem + '</b></div><div class="bc-t-b"><i style="width:' + d.diem * 10 + "%;background:" + mau(d.diem) + '"></i></div><small>' + esc(d.nhan_xet) + "</small></div>";
    }).join("") + "</div></div></section>";
    h += '<section class="bc-hai"><div class="bc-o xanh"><h2>💪 Điểm mạnh</h2>' + ds(bc.diem_manh) + '</div><div class="bc-o"><h2>⚠️ Thiếu sót cần cải thiện</h2>' +
      ((bc.thieu_sot || []).length ? (bc.thieu_sot || []).map(function (x) {
        return '<div class="bc-ts"><span class="bc-muc ' + x.muc + '">' + ({ cao: "Gấp", vua: "Quan trọng", thap: "Nên làm" }[x.muc] || "") + "</span><b>" + esc(x.van_de) + "</b><small>" + esc(x.anh_huong) + "</small></div>";
      }).join("") : '<p class="bc-mo">Chưa có.</p>') + "</div></section>";
    h += '<section class="bc-hai"><div class="bc-o"><h2>📈 Cách tăng doanh thu</h2>' + ds(bc.tang_doanh_thu) + '</div><div class="bc-o"><h2>✂️ Cách giảm chi phí</h2>' + ds(bc.giam_chi_phi) + "</div></section>";
    var ht = (bc.he_thong || []).slice().sort(function (a, b) { return a.uu_tien - b.uu_tien; });
    h += '<section><h2>🧩 Hệ thống cần chuyển giao và áp dụng</h2><div class="bc-ht">' + ht.map(function (x) {
      return '<div class="bc-h u' + x.uu_tien + '"><div class="bc-h-d"><span class="bc-ut">Ưu tiên ' + x.uu_tien + "</span>" + (x.tac_dong ? '<span class="bc-td">' + esc(x.tac_dong) + "</span>" : "") + "</div><b>" + esc(x.ten) + "</b><p>" + esc(x.lam_gi) + "</p>" +
        (x.chang ? '<small>Chặng ' + x.chang + ": " + esc(TEN_CHANG[x.chang - 1] || "") + "</small>" : "") + "</div>";
    }).join("") + "</div></section>";
    if ((bc.ke_hoach_90 || []).length) h += '<section><h2>🗓 Kế hoạch 90 ngày</h2><div class="bc-kh">' + bc.ke_hoach_90.map(function (k) {
      return '<div><span class="bc-moc">' + esc(k.moc) + "</span><b>" + esc(k.trong_tam) + "</b>" + ds(k.viec) + "</div>";
    }).join("") + "</div></section>";
    var o = ctx.tc, TC = ctx.TC;
    if (o && TC) {
      h += '<section><h2>🎯 Mục tiêu tài chính</h2><div class="bc-so">' + [["Lợi nhuận mục tiêu", TC.hienTien(o.ln) + "/tháng"], ["Doanh thu cần", TC.hienTien(o.dt_can) + "/tháng"], ["Cần bán", TC.hienSo(o.sp_can) + " sp"],
        ["Đơn mỗi ngày", TC.hienSo(o.don_ngay)], ["Tỷ suất lợi nhuận", TC.hienPt(o.ty_suat_ln)], ["Hòa vốn", TC.hienSo(o.hoa_von_sp) + " sp"]].map(function (x) { return "<div><small>" + x[0] + "</small><b>" + x[1] + "</b></div>"; }).join("") + "</div></section>";
    }
    h += '<section class="bc-hai"><div class="bc-o"><h2>📊 Chỉ số theo dõi hằng tuần</h2>' + ds(bc.chi_so) + '</div><div class="bc-o"><h2>💬 Câu hỏi đào sâu trong buổi coach</h2>' + ds(bc.cau_hoi_coach) + "</div></section>";
    h += '<footer class="bc-chan">Lập bởi Trợ lý Coach 1:1 trên TISA BOT, dựa trên câu trả lời của học viên. Các con số tài chính tính bằng công thức; nhận định của AI cần thầy xác nhận trong buổi coach.</footer></div>';
    return h;
  }
  window.CoachBaoCao = { ve: ve };
})();
