/* Coach 1:1 chặng 3: bảng mục tiêu tài chính. Mọi con số tính bằng công thức ở đây (AI không tự tính),
   AI chỉ đọc kết quả để nhận xét. Chạy được cả trong trình duyệt (window.CoachTC) lẫn node (kiểm thử). */
(function (root) {
  "use strict";

  // "500k", "100tr", "1,2 tỷ", "500.000", "480.000đ" -> số đồng. Trả null nếu trống hoặc không đọc được.
  function docTien(s) {
    if (typeof s === "number") return isFinite(s) ? s : null;
    var t = String(s == null ? "" : s).toLowerCase().replace(/\s+/g, "").replace(/(vnđ|vnd|đồng|đ)$/, "");
    if (!t) return null;
    var nhan = 1, m = t.match(/^(-?[\d.,]+)(tỷ|ty|tỉ|ti|b|triệu|trieu|tr|m|nghìn|nghin|ngàn|ngan|k)?$/);
    if (!m) return null;
    var so = m[1], hau = m[2] || "";
    if (/^(tỷ|ty|tỉ|ti|b)$/.test(hau)) nhan = 1e9;
    else if (/^(triệu|trieu|tr|m)$/.test(hau)) nhan = 1e6;
    else if (hau) nhan = 1e3;
    var v;
    if (!hau && /^-?\d{1,3}([.,]\d{3})+$/.test(so)) v = parseFloat(so.replace(/[.,]/g, ""));
    else if (/^-?\d+([.,]\d+)?$/.test(so)) v = parseFloat(so.replace(",", "."));
    else if (/^-?\d{1,3}([.,]\d{3})+([.,]\d+)?$/.test(so)) {
      // 1.234,5 hoặc 1,234.5: dấu cuối là thập phân
      var cuoi = Math.max(so.lastIndexOf("."), so.lastIndexOf(","));
      v = parseFloat(so.slice(0, cuoi).replace(/[.,]/g, "") + "." + so.slice(cuoi + 1));
    } else return null;
    return isFinite(v) ? Math.round(v * nhan) : null;
  }

  function docPt(s) {
    var t = String(s == null ? "" : s).replace(/[%\s]/g, "").replace(",", ".");
    if (!t) return null;
    var v = parseFloat(t);
    return isFinite(v) ? v : null;
  }

  function tron1(x) { return Math.round(x * 10) / 10; }

  function chu1(x) { // 2.5 -> "2,5", 3 -> "3"
    var r = tron1(x);
    return (r % 1 === 0 ? String(r) : r.toFixed(1)).replace(".", ",");
  }

  function hienTien(n) {
    if (n == null || !isFinite(n)) return "–";
    var am = n < 0 ? "-" : "", a = Math.abs(n);
    if (a >= 1e9) return am + chu1(a / 1e9) + " tỷ";
    if (a >= 1e6) return am + chu1(a / 1e6) + "tr";
    if (a >= 1e3) return am + chu1(a / 1e3) + "K";
    return am + Math.round(a) + "đ";
  }

  function hienSo(n) {
    if (n == null || !isFinite(n)) return "–";
    var r = Math.abs(n) >= 100 ? Math.round(n) : tron1(n);
    var p = String(Math.abs(r)).split(".");
    return (r < 0 ? "-" : "") + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (p[1] ? "," + p[1] : "");
  }

  function hienPt(x) { return x == null || !isFinite(x) ? "–" : chu1(x * 100) + "%"; }

  // vao: { ln, gia, von, bd:[{ten,kieu:'tien'|'pt',gt,qc}], cd:[{ten,gt}], sp_don, chot, ngay, dt_hien_tai }
  // Nhiều sản phẩm/dịch vụ: giá bán, giá vốn trung bình theo tỷ trọng số bán (số bán mỗi tháng hoặc %, tự quy về tỷ lệ).
  function tronSp(ds) {
    var dong = [], tong = 0;
    (ds || []).forEach(function (r) {
      var g = docTien(r.gia), v = docTien(r.von), w = docPt(r.ty);
      if (g == null || g <= 0) return;
      if (v == null) v = 0;
      if (w == null || w < 0) w = 0;
      dong.push({ ten: r.ten || "", gia: g, von: v, w: w });
      tong += w;
    });
    if (!dong.length) return null;
    if (tong <= 0) { dong.forEach(function (d) { d.w = 1; }); tong = dong.length; }
    var gia = 0, von = 0;
    dong.forEach(function (d) { d.tl = d.w / tong; gia += d.gia * d.tl; von += d.von * d.tl; });
    return { dong: dong, gia: Math.round(gia), von: Math.round(von) };
  }

  function tinh(vao) {
    vao = vao || {};
    var tron = vao.che_do === "nhieu" ? tronSp(vao.sp) : null;
    var ln = docTien(vao.ln), gia = tron ? tron.gia : docTien(vao.gia), von = tron ? tron.von : docTien(vao.von);
    var spDon = docPt(vao.sp_don) || 1, chot = docPt(vao.chot), ngay = docPt(vao.ngay) || 30;
    if (chot == null) chot = 20;
    var dtHt = docTien(vao.dt_hien_tai);
    var bd = 0, bdKhongQc = 0, qcTrong = true, coQc = false, bdPt = 0, bdPtTyLe = 0;
    (vao.bd || []).forEach(function (r) {
      var v = r.kieu === "pt" ? (docPt(r.gt) == null || gia == null ? null : docPt(r.gt) * gia / 100) : docTien(r.gt);
      if (r.kieu === "pt" && v != null) { bdPt += v; bdPtTyLe += docPt(r.gt) / 100; }
      if (r.qc) { coQc = true; if (v) qcTrong = false; }
      if (v == null) return;
      bd += v;
      if (!r.qc) bdKhongQc += v;
    });
    var cd = 0, luongChu = null;
    (vao.cd || []).forEach(function (r) {
      var v = docTien(r.gt);
      if (/lương của chủ|luong cua chu/i.test(r.ten || "")) luongChu = v;
      if (v != null) cd += v;
    });

    var thieu = [];
    if (ln == null) thieu.push("mục tiêu lợi nhuận");
    if (gia == null) thieu.push("giá bán");
    if (von == null) thieu.push("giá vốn");
    if (vao.che_do === "nhieu" && !tron) { thieu = thieu.filter(function (x) { return x !== "giá bán" && x !== "giá vốn"; }); thieu.push("bảng sản phẩm (tên, giá bán, giá vốn)"); }
    var o = { thieu: thieu, canh_bao: [], ln: ln, gia: gia, von: von, bd_sp: bd, cd: cd, sp_don: spDon, chot: chot, ngay: ngay, tron: tron, dv: vao.don_vi || "sản phẩm" };
    if (thieu.length) return o;

    var lg = gia - von - bd;
    o.lai_gop = lg;
    o.ty_le_lai_gop = gia > 0 ? lg / gia : null;
    o.cpa_hoa_von = (gia - von - bdKhongQc) * spDon; // mỗi đơn chịu được tối đa chừng này tiền quảng cáo trước khi lỗ
    o.roas_hoa_von = o.cpa_hoa_von > 0 ? gia * spDon / o.cpa_hoa_von : null;
    if (lg <= 0) {
      o.canh_bao.push({ muc: "do", t: "Mỗi " + "sản phẩm đang lỗ " + hienTien(-lg) + ": giá bán thấp hơn giá vốn cộng chi phí biến đổi. Cần tăng giá hoặc giảm chi phí trước khi tính tiếp." });
      return o;
    }
    var sp = Math.ceil((ln + cd) / lg);
    o.sp_can = sp;
    o.dt_can = sp * gia;
    o.don_can = Math.ceil(sp / spDon);
    o.sp_ngay = sp / ngay;
    o.don_ngay = o.don_can / ngay;
    o.dt_ngay = o.dt_can / ngay;
    o.khach_can = chot > 0 ? Math.ceil(o.don_can / (chot / 100)) : null;
    o.khach_ngay = o.khach_can != null ? o.khach_can / ngay : null;
    o.ty_suat_ln = o.dt_can > 0 ? ln / o.dt_can : null;
    o.hoa_von_sp = Math.ceil(cd / lg);
    o.hoa_von_dt = o.hoa_von_sp * gia;
    o.an_toan = sp > 0 ? (sp - o.hoa_von_sp) / sp : null;
    o.cd_moi_sp = sp > 0 ? cd / sp : null;
    o.gia_thanh = von + bd + (o.cd_moi_sp || 0);
    o.tong_chi = o.dt_can - (sp * lg - cd); // = giá vốn + biến đổi + cố định
    o.ln_thuc = sp * lg - cd;
    o.ty_le_bd = gia > 0 ? (von + bd) / gia : null;
    o.kich_ban = [["Thận trọng", 0.7], ["Mục tiêu", 1], ["Bứt phá", 1.3]].map(function (k) {
      var s = Math.round(sp * k[1]);
      return { ten: k[0], he_so: k[1], sp: s, dt: s * gia, ln: s * lg - cd };
    });
    if (dtHt) o.gap_hien_tai = o.dt_can / dtHt;
    if (tron) { // chia số cần bán theo từng sản phẩm, lãi góp riêng từng món (chi phí biến đổi khác tính theo % thì theo giá món đó)
      o.theo_sp = tron.dong.map(function (d) {
        var bdMon = bd - bdPt + bdPtTyLe * d.gia, lgMon = d.gia - d.von - bdMon;
        return { ten: d.ten, ty_le: d.tl, gia: d.gia, von: d.von, lai_gop: lgMon, sl: Math.round(sp * d.tl), dt: Math.round(sp * d.tl) * d.gia };
      });
      o.theo_sp.forEach(function (d) { if (d.lai_gop <= 0) o.canh_bao.push({ muc: "do", t: (d.ten || "Một sản phẩm") + " đang lỗ " + hienTien(-d.lai_gop) + " mỗi lần bán (giá bán thấp hơn giá vốn cộng chi phí biến đổi)." }); });
    }

    var cb = o.canh_bao;
    if (o.ty_le_lai_gop < 0.2) cb.push({ muc: "vang", t: "Lãi góp mỗi sản phẩm mỏng (" + hienPt(o.ty_le_lai_gop) + " giá bán). Chỉ cần chi phí quảng cáo tăng nhẹ là lỗ; nên xem lại giá hoặc giá vốn." });
    if (luongChu == null || luongChu === 0) cb.push({ muc: "vang", t: "Chưa tính lương của chủ vào chi phí cố định. Lợi nhuận đúng phải trừ cả công sức của mình." });
    if (coQc && qcTrong) cb.push({ muc: "vang", t: "Chưa tính chi phí quảng cáo mỗi sản phẩm. Nếu bán bằng quảng cáo, mỗi đơn chỉ chịu được tối đa " + hienTien(o.cpa_hoa_von) + " tiền quảng cáo trước khi lỗ; chặng 5 sẽ tính kỹ." });
    if (o.gap_hien_tai && o.gap_hien_tai > 3) cb.push({ muc: "vang", t: "Doanh thu cần gấp " + chu1(o.gap_hien_tai) + " lần hiện tại. Mục tiêu rất tham vọng; nên chia mốc 3 tháng để đi từng bước." });
    if (o.ty_suat_ln > 0.5) cb.push({ muc: "vang", t: "Tỷ suất lợi nhuận " + hienPt(o.ty_suat_ln) + " là rất cao, kiểm tra lại đã nhập đủ chi phí chưa." });
    if (o.an_toan != null && o.an_toan < 0.2) cb.push({ muc: "vang", t: "Biên an toàn thấp: bán hụt " + hienPt(o.an_toan) + " so với mục tiêu là về hòa vốn." });
    if (!cb.length) cb.push({ muc: "xanh", t: "Các con số hợp lý. Bấm \"AI soát bảng\" để nghe nhận xét chi tiết." });
    return o;
  }

  // Tóm tắt chữ cho AI và cho báo cáo.
  function tomTat(o) {
    if (!o || o.thieu && o.thieu.length) return "Chưa đủ số (thiếu: " + ((o && o.thieu) || []).join(", ") + ").";
    if (!(o.lai_gop > 0)) return "Lãi góp mỗi sản phẩm âm (" + hienTien(o.lai_gop) + "), chưa tính được số cần bán.";
    return [
      "Mục tiêu lợi nhuận: " + hienTien(o.ln) + "/tháng",
      "Giá bán: " + hienTien(o.gia) + ", giá vốn: " + hienTien(o.von) + ", chi phí biến đổi khác: " + hienTien(o.bd_sp) + "/sp",
      "Lãi góp: " + hienTien(o.lai_gop) + "/sp (" + hienPt(o.ty_le_lai_gop) + ")",
      "Chi phí cố định: " + hienTien(o.cd) + "/tháng",
      "Cần bán: " + hienSo(o.sp_can) + " sp/tháng (" + hienSo(o.sp_ngay) + " sp/ngày), " + hienSo(o.don_can) + " đơn (" + hienSo(o.don_ngay) + " đơn/ngày)",
      "Doanh thu cần: " + hienTien(o.dt_can) + "/tháng (" + hienTien(o.dt_ngay) + "/ngày), tỷ suất lợi nhuận " + hienPt(o.ty_suat_ln),
      "Khách tiềm năng cần (tỷ lệ chốt " + chu1(o.chot) + "%): " + hienSo(o.khach_can) + "/tháng (" + hienSo(o.khach_ngay) + "/ngày)",
      "Hòa vốn: " + hienSo(o.hoa_von_sp) + " sp, " + hienTien(o.hoa_von_dt) + " doanh thu; biên an toàn " + hienPt(o.an_toan),
      "Chi phí quảng cáo tối đa mỗi đơn trước khi lỗ: " + hienTien(o.cpa_hoa_von) + ", ROAS hòa vốn " + (o.roas_hoa_von ? chu1(o.roas_hoa_von) : "–"),
      o.gap_hien_tai ? "Doanh thu cần gấp " + chu1(o.gap_hien_tai) + " lần hiện tại" : "",
      o.dv !== "sản phẩm" ? "(\"sp\" ở trên nghĩa là: " + o.dv + ")" : "",
      o.theo_sp ? "Nhiều sản phẩm, giá bán và giá vốn trên là trung bình theo tỷ trọng. Cần bán theo từng món: " + o.theo_sp.map(function (d) {
        return (d.ten || "?") + " " + hienSo(d.sl) + " (" + hienPt(d.ty_le) + ", giá " + hienTien(d.gia) + ", lãi góp " + hienTien(d.lai_gop) + ")"; }).join("; ") : ""
    ].filter(Boolean).join("\n");
  }

  // Câu cam kết mỗi ngày (làm tròn lên: không ai bán 27,2 đơn).
  function camKet(o) {
    if (!o || !o.sp_can) return "";
    var dv = o.dv || "sản phẩm", don = dv === "sản phẩm" ? "đơn" : dv;
    return "Mỗi ngày: " + (dv === "sản phẩm" ? "bán " : "phục vụ ") + Math.ceil(o.don_ngay) + " " + don +
      (o.sp_don !== 1 ? " (" + Math.ceil(o.sp_ngay) + " " + dv + ")" : "") + ", doanh thu " + hienTien(o.dt_ngay) +
      ", có " + Math.ceil(o.khach_ngay) + " khách hỏi. Quảng cáo không quá " + hienTien(o.cpa_hoa_von) + " cho mỗi " + don + ".";
  }

  var api = { camKet: camKet, docTien: docTien, docPt: docPt, tinh: tinh, tronSp: tronSp, tomTat: tomTat, hienTien: hienTien, hienSo: hienSo, hienPt: hienPt, chu1: chu1 };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.CoachTC = api;
})(typeof window !== "undefined" ? window : this);
