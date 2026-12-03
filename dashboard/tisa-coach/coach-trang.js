/* Coach 1:1, chặng 8 (Leadpage, mã 7), V4.06: BỘ TRANG CỦA TÔI.
 * Học viên làm nhiều trang thay vì 1: tặng quà 0đ, thu data, bán hàng, sự kiện, đặt lịch, cảm ơn. Các trang nối thành phễu
 * (gửi form xong tự sang trang kế tiếp), mỗi trang đưa lên Quản lý web của TISA BOT thành một thẻ riêng, khách tách theo trang.
 * Mỗi trang: mong muốn → AI lên kế hoạch (sửa tay được) → AI dựng trang theo bộ nhận diện → sửa bằng lời → đưa lên Quản lý web.
 * Dữ liệu: X("c7_bo") = { ds: [trang], gy: { ds, loi_khuyen, luc }, ck: { nh, stk, chu }, chon: id }
 *   trang = { id, loai, ten, sp, y, kh, h: { k, s }, ls: [{ k, s }], cu: 1 (HTML cũ ở X("c7_html")), web, sau, tien, nd, luc }
 *   HTML mỗi bản nằm ở khóa riêng "mmimg_lp_…" trên bảng đồng bộ (tải khi cần, như ảnh), hồ sơ chỉ giữ mã khóa.
 * X("c7") và X("c7_web") vẫn được ghi theo trang chính để các chặng sau, sơ đồ, cộng sự AI đọc như trước.
 */
(function () {
  "use strict";
  var LOAI = {
    qua: { ten: "Tặng quà 0đ", icon: "🎁", y: "Đổi tài liệu, video, mẫu thử lấy thông tin khách", form: ["Họ tên", "Số điện thoại", "Zalo"] },
    data: { ten: "Thu data, đăng ký tư vấn", icon: "📋", y: "Khách để lại số để được tư vấn, báo giá", form: ["Họ tên", "Số điện thoại", "Nhu cầu"] },
    ban: { ten: "Bán hàng (salepage)", icon: "🛒", y: "Bán món 1đ, sản phẩm chính hoặc gói cao cấp, khách đặt ngay", form: ["Họ tên", "Số điện thoại", "Địa chỉ", "Chọn gói"] },
    su_kien: { ten: "Đăng ký sự kiện, lớp thử", icon: "🎤", y: "Hội thảo, workshop, buổi trải nghiệm", form: ["Họ tên", "Số điện thoại", "Chọn buổi"] },
    lich: { ten: "Đặt lịch", icon: "📅", y: "Khách chọn dịch vụ, ngày giờ để đặt hẹn", form: ["Họ tên", "Số điện thoại", "Dịch vụ", "Ngày giờ"] },
    cam_on: { ten: "Cảm ơn", icon: "🙏", y: "Sau khi đăng ký: giao quà, mời vào nhóm Zalo, mời món kế tiếp", form: [] }
  };
  var THU_TU_LOAI = ["qua", "data", "ban", "su_kien", "lich", "cam_on"];
  var NGAN_HANG = [["", "Chọn ngân hàng"], ["VCB", "Vietcombank"], ["MB", "MB Bank"], ["TCB", "Techcombank"], ["ICB", "VietinBank"], ["BIDV", "BIDV"], ["VBA", "Agribank"],
    ["ACB", "ACB"], ["VPB", "VPBank"], ["TPB", "TPBank"], ["STB", "Sacombank"], ["VIB", "VIB"], ["HDB", "HDBank"], ["OCB", "OCB"], ["MSB", "MSB"], ["SHB", "SHB"],
    ["SEAB", "SeABank"], ["LPB", "LPBank"], ["EIB", "Eximbank"], ["NAB", "Nam A Bank"], ["CAKE", "CAKE"], ["TIMO", "Timo"]];
  var SUA_NHANH = ["Thêm phần đánh giá của khách", "Thêm phần câu hỏi thường gặp", "Nút bấm to hơn, màu nổi hơn", "Rút gọn trang, bỏ bớt chữ",
    "Tiêu đề mạnh hơn, đánh vào nỗi đau", "Thêm phần cam kết, bảo hành", "Đổi giọng văn thân thiện hơn"];

  var H = null, UI = { dang: "", may: "dt", sua: "", them: false, dem: {}, demLuc: 0, khach: {} }, HT = {};
  function gan(h) {
    H = h;
    document.addEventListener("change", onDoi, true);
    document.addEventListener("keydown", function (e) {
      var t = e.target; if (!t || !t.dataset || t.dataset.lp !== "yc" || e.key !== "Enter" || e.isComposing) return;
      e.preventDefault(); suaBangLoi();
    }, true);
  }
  function esc(s) { return H.esc(s); }
  function sua() { return !!(H && H.sua()); }
  function laThay() { return H.admin() || H.thuHv(); }
  function moi() { return "p" + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5); }

  // ------------------------------------------------------------------ dữ liệu
  function bo() {
    var b = H.X("c7_bo");
    if (b && b.ds) return b;
    var c7 = H.X("c7"), cu = H.X("c7_html");
    if (!c7 && !cu) return { ds: [] };
    return { ds: [{ id: "p1", loai: c7 && c7.kieu === "ban" ? "ban" : "qua", ten: c7 && c7.kieu === "ban" ? "Trang bán hàng đã làm" : "Trang tặng quà đã làm", sp: (c7 && c7.qua) || "",
      kh: c7 ? khTuCu(c7) : null, cu: cu ? 1 : 0, web: H.X("c7_web") || null, luc: "" }], chon: "p1" };
  }
  function khTuCu(c) { return { tieu_de: c.tieu_de || "", phu_de: c.phu_de || "", khoi: c.khoi || [], form: c.form || [], cta: c.cta || "", qua: c.qua || "", sau_khi_gui: c.sau_khi_dang_ky || "", chi_so: c.chi_so || "", vi_sao: c.vi_sao || "" }; }
  function luu(fn) {
    var b = JSON.parse(JSON.stringify(bo())); fn(b);
    H.datX("c7_bo", b);
    dongBoCu(b);
  }
  function ds() { return bo().ds || []; }
  function tim(id) { return ds().filter(function (p) { return p.id === id; })[0] || null; }
  function dangChon() { var b = bo(), p = tim(b.chon); return p || ds()[0] || null; }
  function sp(p, fn) { luu(function (b) { var q = b.ds.filter(function (x) { return x.id === p.id; })[0]; if (q) fn(q, b); }); }
  // Trang chính = trang có form đầu tiên có kế hoạch; ghi lại X("c7"), X("c7_web") cho phần còn lại của lộ trình.
  function trangChinh(b) { var a = (b || bo()).ds || []; return a.filter(function (p) { return p.loai !== "cam_on" && p.kh; })[0] || a.filter(function (p) { return p.kh; })[0] || null; }
  function dongBoCu(b) {
    var c = trangChinh(b); if (!c) return;
    var k = c.kh || {};
    H.datX("c7", { kieu: c.loai === "ban" ? "ban" : "qua", vi_sao: k.vi_sao || LOAI[c.loai].y, qua: k.qua || c.sp || "", tieu_de: k.tieu_de || "", phu_de: k.phu_de || "",
      khoi: k.khoi || [], form: k.form || [], cta: k.cta || "", chi_so: k.chi_so || "", sau_khi_dang_ky: k.sau_khi_gui || "" });
    if (c.web && JSON.stringify(c.web) !== JSON.stringify(H.X("c7_web") || null)) H.datX("c7_web", c.web);
  }

  // ---- HTML mỗi bản ở khóa riêng
  function htmlCua(p) {
    if (!p) return Promise.resolve("");
    if (!p.h && p.hm) return Promise.resolve(p.hm); // bài mẫu: HTML nằm ngay trong hồ sơ
    if (p.cu && !p.h) return Promise.resolve(H.X("c7_html") || "");
    if (!p.h) return Promise.resolve("");
    if (HT[p.h.k] != null) return Promise.resolve(HT[p.h.k]);
    return H.api("get?keys=" + encodeURIComponent(p.h.k)).then(function (j) { var it = (j.items || [])[0]; HT[p.h.k] = it && it.v ? it.v : ""; return HT[p.h.k]; });
  }
  function coHtml(p) { return !!(p && (p.h || p.hm || (p.cu && H.X("c7_html")))); }
  function luuHtml(p, html) {
    var k = "mmimg_lp_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return H.api("put", { method: "POST", body: JSON.stringify({ items: [{ k: k, v: html, base: 0 }] }) }).then(function (j) {
      var a = (j && j.applied || [])[0]; if (!a) throw new Error((j && j.error) || "Chưa lưu được trang (bảng đồng bộ đầy hoặc mất kết nối).");
      HT[k] = html;
      var bo_ = null;
      sp(p, function (q) { if (q.h) q.ls = [q.h].concat(q.ls || []); else q.ls = q.ls || []; bo_ = q.ls.slice(4); q.ls = q.ls.slice(0, 4); q.h = { k: k, s: a.seq }; delete q.cu; delete q.hm; q.luc = new Date().toISOString(); });
      (bo_ || []).forEach(function (x) { H.api("put", { method: "POST", body: JSON.stringify({ items: [{ k: x.k, v: null, base: x.s }] }) }); delete HT[x.k]; });
    });
  }
  // Link giữa các trang: AI viết href="{{trang:<mã>}}", lúc xem thử và đưa lên được thay bằng đường thật.
  // Dùng đường tương đối "../<slug>/" (trang nằm ở /tisa-web/trang/<slug>/): Quản lý web tự thêm tiền tố vào link bắt đầu bằng "/".
  function thay(html, xem) {
    return String(html || "").replace(/\{\{trang:([\w-]+)\}\}/g, function (_, id) { var q = tim(id); return q && q.web && q.web.slug && !xem ? "../" + q.web.slug + "/" : "#"; });
  }

  // ------------------------------------------------------------------ vẽ
  function ngan(t, n) { t = String(t || ""); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : t; }
  function chip(t, cls) { return '<span class="lp-chip' + (cls ? " " + cls : "") + '">' + esc(t) + "</span>"; }
  function trangThai(p) {
    var a = [];
    a.push(p.kh ? chip("Kế hoạch ✓", "ok") : chip("Chưa có kế hoạch"));
    if (p.loai !== "cam_on" || p.kh) a.push(coHtml(p) ? chip("Trang ✓", "ok") : chip("Chưa dựng"));
    if (p.web) a.push(chip("Đang chạy", "chay"));
    if (p.web && p.loai !== "cam_on" && UI.dem[p.web.webid] != null) a.push(chip("👥 " + UI.dem[p.web.webid] + " khách", "khach"));
    return a.join("");
  }
  function veSoDo() {
    var a = ds(); if (a.length < 2) return "";
    var dau = a.filter(function (p) { return !a.some(function (q) { return q.sau === p.id; }); }), da = {}, hang = [];
    dau.forEach(function (p) { var day = [], q = p; while (q && !da[q.id]) { da[q.id] = 1; day.push(q); q = tim(q.sau); } hang.push(day); });
    a.forEach(function (p) { if (!da[p.id]) { da[p.id] = 1; hang.push([p]); } });
    return '<div class="lp-sodo"><small>Đường đi của khách (gửi form xong tự sang trang kế tiếp):</small>' + hang.map(function (day) {
      return '<div class="lp-day">' + day.map(function (p) { return '<button class="lp-nut' + (p.id === (dangChon() || {}).id ? " on" : "") + '" data-c45="lp-chon:' + esc(p.id) + '">' + LOAI[p.loai].icon + " " + esc(p.ten) + "</button>"; }).join('<span class="lp-mui">→</span>') + "</div>";
    }).join("") + "</div>";
  }
  function veDs(s) {
    var a = ds(), c = dangChon(), b = bo();
    var h = '<div class="the"><h3>1. Bộ trang của ' + (laThay() ? "học viên" : "anh/chị") + '</h3><p class="goi-y">Mỗi trang làm một việc: tặng quà lấy thông tin, thu data tư vấn, bán hàng, đăng ký sự kiện, đặt lịch, cảm ơn. <b>Chỉ cần làm 1 trang hợp với ngành của mình là xong chặng</b> (ví dụ spa làm trang đặt lịch, shop làm trang bán hàng). Khi cần thì làm thêm và nối các trang thành đường đi của khách, ví dụ Quà 0đ → Cảm ơn → Bán món 1đ.</p>';
    if (s) h += '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="lp-goi-y"' + (UI.dang ? " disabled" : "") + ">✨ " + (b.gy ? "AI gợi ý lại" : "AI gợi ý trang hợp ngành") + "</button>" +
      (UI.dang === "goi-y" ? '<span class="dang-cho">AI đang đọc phễu sản phẩm và khách hàng…</span>' : "") + '<button class="ca-btn vien" data-c45="lp-them-mo">+ Tự thêm trang</button></div>';
    if (s && UI.them) h += '<div class="lp-loai-ds">' + THU_TU_LOAI.map(function (l) { var L = LOAI[l]; return '<button class="lp-loai" data-c45="lp-them:' + l + '"><span>' + L.icon + "</span><b>" + esc(L.ten) + "</b><small>" + esc(L.y) + "</small></button>"; }).join("") + "</div>";
    if (b.gy && (b.gy.ds || []).length) {
      var chua = b.gy.ds.filter(function (g) { return !a.some(function (p) { return p.gy === g.ten; }); });
      if (chua.length || b.gy.loi_khuyen) h += '<div class="lp-gy"><div class="lp-gy-dau"><b>💡 AI gợi ý</b>' + (s && chua.length > 1 ? '<button class="ai-nho" data-c45="lp-gy-het">Thêm tất cả</button>' : "") + "</div>" +
        (b.gy.loi_khuyen ? '<p class="goi-y" style="margin:0 0 8px">' + esc(b.gy.loi_khuyen) + "</p>" : "") +
        '<div class="lp-gy-ds">' + chua.map(function (g) { var L = LOAI[g.loai] || LOAI.data; return '<div class="lp-gy-o"><span>' + L.icon + "</span><div><b>" + esc(g.ten) + (b.gy.ds.indexOf(g) === 0 ? ' <span class="lp-chip ok">Nên làm trước</span>' : "") + "</b><small>" + esc(L.ten) + (g.san_pham ? " · " + esc(g.san_pham) : "") + "</small><small>" + esc(g.muc_dich || "") + "</small>" + (g.sau ? "<small>Sau đó → " + esc(g.sau) + "</small>" : "") + "</div>" +
          (s ? '<button class="ai-nho" data-c45="lp-gy:' + esc(b.gy.ds.indexOf(g)) + '">+ Thêm</button>' : "") + "</div>"; }).join("") + "</div></div>";
    }
    if (a.length) {
      h += veSoDo() + '<div class="lp-ds">' + a.map(function (p) {
        var L = LOAI[p.loai] || LOAI.data;
        return '<button class="lp-the' + (c && p.id === c.id ? " on" : "") + '" data-c45="lp-chon:' + esc(p.id) + '"><span class="lp-ic">' + L.icon + '</span><span class="lp-tt"><b>' + esc(p.ten || L.ten) + "</b><small>" + esc(L.ten) + (p.sp ? " · " + esc(ngan(p.sp, 70)) : "") + '</small><span class="lp-tr">' + trangThai(p) + "</span></span></button>";
      }).join("") + "</div>";
    } else if (!s) h += '<p class="goi-y">Chưa có trang nào.</p>';
    return h + "</div>";
  }
  function dsSanPham() {
    var out = [], c = H.X("c_sp") || {}, bac = [["b0", "Quà 0đ"], ["b1", "Món 1đ"], ["b3", "Sản phẩm chính"], ["b10", "Gói cao cấp"]];
    bac.forEach(function (x) { (Array.isArray(c[x[0]]) ? c[x[0]] : []).forEach(function (m) { if (m && m.ten) out.push(x[1] + ": " + m.ten + (m.gia ? " (" + m.gia + ")" : "")); }); });
    (H.X("san_pham") || []).forEach(function (m) { if (m && m.ten && !out.some(function (o) { return o.indexOf(m.ten) >= 0; })) out.push(m.ten + (m.gia ? " (" + m.gia + ")" : "")); });
    return out.slice(0, 30);
  }
  function oNhap(nhan, ten, v, ph, s, dai) {
    return '<label class="lp-o"><span>' + esc(nhan) + "</span>" + (dai ? '<textarea rows="' + dai + '" data-lp="' + ten + '"' : '<input data-lp="' + ten + '"') + (s ? "" : " disabled") + ' placeholder="' + esc(ph || "") + '"' + (dai ? ">" + esc(v || "") + "</textarea>" : ' value="' + esc(v || "") + '">') + "</label>";
  }
  function veKeHoach(p, s) {
    var k = p.kh; if (!k) return "";
    var h = '<div class="lp-kh">' + oNhap("Tiêu đề chính", "kh.tieu_de", k.tieu_de, "", s, 2) + oNhap("Phụ đề", "kh.phu_de", k.phu_de, "", s, 2) +
      ((k.qua || p.loai === "qua") ? oNhap(p.loai === "ban" ? "Ưu đãi" : "Quà tặng", "kh.qua", k.qua, "", s) : "") +
      (p.loai === "ban" ? oNhap("Giá và các gói", "kh.gia", k.gia, "Ví dụ: Serum mini 99K, combo 2 chai 179K", s) : "") +
      '<div class="lp-khoi"><span>Các khối trên trang (từ trên xuống)</span>' + (k.khoi || []).map(function (x, i) {
        return '<div class="lp-khoi-o"><input data-lp="khoi.' + i + '.ten" value="' + esc(x.ten || "") + '"' + (s ? "" : " disabled") + '><textarea rows="2" data-lp="khoi.' + i + '.noi_dung"' + (s ? "" : " disabled") + ">" + esc(x.noi_dung || "") + "</textarea>" +
          (s ? '<button class="ai-nho" data-c45="lp-khoi-xoa:' + i + '" title="Bỏ khối">×</button>' : "") + "</div>"; }).join("") +
      (s ? '<button class="ai-nho" data-c45="lp-khoi-them">+ Thêm khối</button>' : "") + "</div>" +
      (p.loai !== "cam_on" ? oNhap("Ô trong form (cách nhau dấu phẩy)", "kh.form", (k.form || []).join(", "), "Họ tên, Số điện thoại", s) : "") +
      oNhap("Chữ trên nút bấm", "kh.cta", k.cta, "", s) + oNhap("Sau khi khách gửi", "kh.sau_khi_gui", k.sau_khi_gui, "", s, 2) +
      (k.chi_so ? '<p class="goi-y" style="margin:6px 0 0"><b>Đo:</b> ' + esc(k.chi_so) + "</p>" : "") + "</div>";
    return h;
  }
  function veQR(p, s) {
    if (p.loai !== "ban") return "";
    var ck = bo().ck || {};
    return '<details class="lp-qr"' + (ck.stk ? " open" : "") + '><summary>💳 Mã QR chuyển khoản trên trang (không bắt buộc)</summary><p class="goi-y">Điền số tài khoản thì trang bán hàng có mã VietQR, khách mở app ngân hàng quét là chuyển đúng số tiền. Đây là tài khoản nhận tiền của chính anh/chị, chỉ hiện trên trang của anh/chị.</p>' +
      '<div class="lp-hang"><label class="lp-o"><span>Ngân hàng</span><select data-lp="ck.nh"' + (s ? "" : " disabled") + ">" + NGAN_HANG.map(function (n) { return '<option value="' + n[0] + '"' + (ck.nh === n[0] ? " selected" : "") + ">" + esc(n[1]) + "</option>"; }).join("") + "</select></label>" +
      oNhap("Số tài khoản", "ck.stk", ck.stk, "", s) + oNhap("Tên chủ tài khoản", "ck.chu", ck.chu, "NGUYEN VAN A", s) + "</div>" +
      '<div class="lp-hang">' + oNhap("Số tiền trên mã QR (để trống nếu khách tự nhập)", "tien", p.tien, "99000", s) + oNhap("Nội dung chuyển khoản", "nd", p.nd, "Ho ten + SDT", s) + "</div>" +
      (qrUrl(p) ? '<img class="lp-qr-anh" src="' + esc(qrUrl(p)) + '" alt="Mã QR thử">' : "") + "</details>";
  }
  function khongDau(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D"); }
  function qrUrl(p) {
    var ck = bo().ck || {}; if (!ck.nh || !/^\d{6,20}$/.test(String(ck.stk || "").replace(/\s/g, ""))) return "";
    var q = [], tien = String(p.tien || "").replace(/\D/g, "");
    if (tien) q.push("amount=" + tien);
    if (p.nd) q.push("addInfo=" + encodeURIComponent(khongDau(p.nd).slice(0, 50)));
    if (ck.chu) q.push("accountName=" + encodeURIComponent(khongDau(ck.chu).toUpperCase().slice(0, 50)));
    return "https://img.vietqr.io/image/" + ck.nh + "-" + String(ck.stk).replace(/\s/g, "") + "-compact2.png" + (q.length ? "?" + q.join("&") : "");
  }
  function veTrang(s) {
    var p = dangChon(); if (!p) return "";
    var L = LOAI[p.loai] || LOAI.data, a = ds(), dang = UI.dang, khac = a.filter(function (q) { return q.id !== p.id; });
    var h = '<div class="the lp-lam"><h3>2. Làm trang: ' + L.icon + " " + esc(p.ten || L.ten) + (s ? '<span class="dem"><button class="ai-nho" data-c45="lp-xoa:' + esc(p.id) + '">Bỏ trang này</button></span>' : "") + "</h3>";
    // bước a: mong muốn
    h += '<div class="lp-buoc"><b class="lp-so">a</b><div><h4>Trang này để làm gì</h4><div class="lp-hang">' +
      '<label class="lp-o"><span>Loại trang</span><select data-lp="loai"' + (s ? "" : " disabled") + ">" + THU_TU_LOAI.map(function (l) { return '<option value="' + l + '"' + (p.loai === l ? " selected" : "") + ">" + LOAI[l].icon + " " + esc(LOAI[l].ten) + "</option>"; }).join("") + "</select></label>" +
      oNhap("Tên trang (để anh/chị nhận ra)", "ten", p.ten, L.ten, s) + "</div>" +
      '<label class="lp-o"><span>' + (p.loai === "qua" ? "Quà tặng trên trang" : p.loai === "cam_on" ? "Giao gì cho khách ở trang này (link quà, nhóm Zalo…)" : "Sản phẩm, dịch vụ trên trang") + '</span><input list="lp-sp-ds" data-lp="sp"' + (s ? "" : " disabled") + ' value="' + esc(p.sp || "") + '" placeholder="Chọn từ phễu sản phẩm hoặc gõ"></label><datalist id="lp-sp-ds">' + dsSanPham().map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist>" +
      oNhap("Mong muốn của anh/chị (không bắt buộc)", "y", p.y, p.loai === "ban" ? "Ví dụ: bán serum mini 99K, nhấn mạnh dùng thử 10 ngày, có ảnh trước sau, tông nhẹ nhàng" : "Ví dụ: tặng checklist chăm da, trang ngắn, nhấn vào nỗi sợ kích ứng", s, 2) +
      '<label class="lp-o"><span>' + (p.loai === "cam_on" ? "Nút chính trên trang dẫn sang" : "Khách gửi form xong thì") + '</span><select data-lp="sau"' + (s ? "" : " disabled") + '><option value="">' + (p.loai === "cam_on" ? "Không dẫn sang trang nào" : "Hiện lời cảm ơn ngay trên trang") + "</option>" + khac.map(function (q) { return '<option value="' + esc(q.id) + '"' + (p.sau === q.id ? " selected" : "") + ">" + (p.loai === "cam_on" ? "Trang: " : "Chuyển sang trang: ") + LOAI[q.loai].icon + " " + esc(q.ten) + "</option>"; }).join("") + "</select></label>" +
      veQR(p, s) + "</div></div>";
    // bước b: kế hoạch
    h += '<div class="lp-buoc"><b class="lp-so">b</b><div><h4>Kế hoạch trang</h4><p class="goi-y">AI viết tiêu đề, các khối nội dung, form, nút bấm theo chân dung khách và phễu. Sửa trực tiếp ở các ô bên dưới.</p>' +
      (s ? '<div class="hanh-dong"><button class="ca-btn ' + (p.kh ? "vien" : "chinh") + '" data-c45="lp-kh"' + (dang ? " disabled" : "") + ">✨ " + (p.kh ? "AI viết lại kế hoạch" : "AI lên kế hoạch trang") + "</button>" + (dang === "kh" ? '<span class="dang-cho">AI đang lên kế hoạch, khoảng 1 phút…</span>' : "") + "</div>" : "") +
      veKeHoach(p, s) + (!p.kh && !s ? '<p class="goi-y">Chưa có kế hoạch.</p>' : "") + "</div></div>";
    // bước c: dựng trang + xem thử
    var co = coHtml(p);
    h += '<div class="lp-buoc"><b class="lp-so">c</b><div><h4>Dựng trang</h4><p class="goi-y">AI viết trọn trang theo kế hoạch và bộ nhận diện chặng 6 (màu, font, giọng văn). Các nút dẫn sang trang khác trong bộ được nối sẵn.</p>' +
      '<div class="hanh-dong">' + (s ? '<button class="ca-btn ' + (co ? "vien" : "chinh") + '" data-c45="lp-html"' + (dang || !p.kh ? " disabled" : "") + ">🛠 " + (co ? "Dựng lại từ đầu" : "AI dựng trang") + "</button>" : "") +
      (dang === "html" ? '<span class="dang-cho">AI đang viết trang, khoảng 1 đến 3 phút…</span>' : "") +
      (co ? '<span class="lp-may"><button class="ai-nho' + (UI.may === "dt" ? " on" : "") + '" data-c45="lp-may:dt">📱 Điện thoại</button><button class="ai-nho' + (UI.may === "mt" ? " on" : "") + '" data-c45="lp-may:mt">💻 Máy tính</button></span>' +
        '<button class="ca-btn vien nho" data-c45="lp-full">⛶ Toàn màn hình</button><button class="ca-btn vien nho" data-c45="lp-tai">⬇ Tải HTML</button>' : "") + "</div>" +
      (!p.kh ? '<p class="goi-y">Lên kế hoạch ở bước b trước.</p>' : "") +
      (co ? '<div class="lp-xem ' + UI.may + '"><iframe id="lp-iframe" sandbox="" title="Xem thử trang"></iframe></div>' : "") + "</div></div>";
    // bước d: sửa bằng lời
    if (co && s) h += '<div class="lp-buoc"><b class="lp-so">d</b><div><h4>Sửa bằng lời</h4><p class="goi-y">Nói điều muốn đổi, AI chỉ sửa đúng chỗ đó và giữ phần còn lại.</p>' +
      '<div class="lp-yc"><input data-lp="yc" value="' + esc(UI.sua) + '" placeholder="Ví dụ: đổi nút sang màu cam, thêm 3 đánh giá của khách"' + (dang ? " disabled" : "") + '><button class="ca-btn chinh" data-c45="lp-sua"' + (dang ? " disabled" : "") + ">Sửa</button></div>" +
      '<div class="lp-goi">' + SUA_NHANH.map(function (x) { return '<button class="ai-nho" data-c45="lp-sua-nhanh:' + esc(x) + '"' + (dang ? " disabled" : "") + ">" + esc(x) + "</button>"; }).join("") + "</div>" +
      (dang === "sua" ? '<span class="dang-cho">AI đang sửa trang…</span>' : "") +
      ((p.ls || []).length ? '<p style="margin:8px 0 0"><button class="ai-nho" data-c45="lp-lui"' + (dang ? " disabled" : "") + ">↶ Quay về bản trước (" + p.ls.length + " bản)</button></p>" : "") + "</div></div>";
    // bước e: đưa lên Quản lý web
    h += '<div class="lp-buoc"><b class="lp-so">' + (co && s ? "e" : "d") + '</b><div><h4>Đưa lên Quản lý web</h4>' + veWeb(p, co, s) + "</div></div>";
    return h + "</div>";
  }
  function veWeb(p, co, s) {
    var w = p.web;
    if (laThay()) return w ? '<p class="goi-y">Trang đang chạy trên Quản lý web của học viên: <b>' + esc(w.url || w.duong) + "</b></p>" : '<p class="goi-y">Học viên chưa đưa trang này lên.</p>';
    if (!co) return '<p class="goi-y">Dựng trang xong thì đưa lên Quản lý web của TISA BOT để có link chạy thật.</p>';
    var h = '<p class="goi-y">Trang chạy ngay trên TISA BOT của anh/chị, thành một thẻ trong mục <b>Quản lý web</b>. Khách để lại thông tin được lưu theo từng trang, hiện ở đây, ở Quản lý web và ở chặng CRM. Sau khóa học anh/chị sửa trang, xem khách ở đúng chỗ đó.</p>' +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="lp-dang"' + (s && !UI.dang ? "" : " disabled") + ">" + (w ? "🔄 Cập nhật trang đang chạy" : "🚀 Đưa trang lên Quản lý web") + "</button>" + (UI.dang === "dang" ? '<span class="dang-cho">Đang đưa lên…</span>' : "") +
      (w ? '<a class="ca-btn vien" href="' + esc(w.duong) + '" target="_blank" rel="noopener">Xem trang ↗</a><button class="ca-btn vien" data-c45="lp-ql">Mở trong Quản lý web</button>' : "") + "</div>";
    if (w) {
      var url = w.url || (location.origin + w.duong);
      h += '<div class="lp-link"><b>Link:</b> <code>' + esc(url) + '</code> <button class="ai-nho" data-chep="' + esc(url) + '">Chép</button>' + (w.url ? "" : '<small>Link này chỉ mở được trên máy này. Bật Truy cập từ xa trong TISA BOT để có link công khai gửi khách.</small>') + "</div>" +
        (p.sau && !(tim(p.sau) || {}).web ? '<p class="cb vang">Trang kế tiếp "' + esc((tim(p.sau) || {}).ten || "") + (p.loai === "cam_on" ? '" chưa đưa lên, nút dẫn sang đó chưa bấm được.' : '" chưa đưa lên, khách gửi form xong sẽ chỉ thấy lời cảm ơn.') + ' Đưa trang đó lên là trang này tự nối.</p>' : "") +
        (p.loai !== "cam_on" ? '<div id="lp-khach-' + esc(p.id) + '" class="lp-khach"><span class="dang-cho">Đang tải khách…</span></div>' : "");
    }
    return h;
  }
  function veKho(s) {
    return veDs(s) + veTrang(s);
  }
  function sauVe() {
    var p = dangChon(), f = document.getElementById("lp-iframe");
    if (p && f) htmlCua(p).then(function (html) { if (document.getElementById("lp-iframe") === f) f.srcdoc = thay(html, true) || "<p style='font:14px system-ui;padding:20px;color:#888'>Chưa tải được trang.</p>"; });
    taiDem();
    if (p && p.web && document.getElementById("lp-khach-" + p.id)) taiKhach(p);
  }

  // ------------------------------------------------------------------ khách để lại thông tin (gọi máy học viên)
  function webs() { return ds().filter(function (p) { return p.web && p.web.webid; }); }
  function taiDem(ep) {
    if (laThay()) return;
    var a = webs(); if (!a.length || (!ep && Date.now() - UI.demLuc < 60000)) return;
    UI.demLuc = Date.now();
    fetch("/tisa-coach/api/web/dem?ids=" + encodeURIComponent(a.map(function (p) { return p.web.webid; }).join(",")), { credentials: "same-origin", cache: "no-store" })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok) return; var doi = false;
        Object.keys(j.dem || {}).forEach(function (k) { if (UI.dem[k] !== j.dem[k]) { UI.dem[k] = j.dem[k]; doi = true; } });
        if (doi) document.querySelectorAll(".lp-the").forEach(function (el) { var p = tim((el.dataset.c45 || "").split(":")[1]); var tr = el.querySelector(".lp-tr"); if (p && tr) tr.innerHTML = trangThai(p); });
      }, function () {});
  }
  var TEN_COT = { ho_ten: "Họ tên", ten: "Tên", name: "Họ tên", so_dien_thoai: "SĐT", sdt: "SĐT", phone: "SĐT", zalo: "Zalo", email: "Email", dia_chi: "Địa chỉ",
    chon_goi: "Gói", goi: "Gói", ngay_gio: "Ngày giờ", dich_vu: "Dịch vụ", chon_buoi: "Buổi", nhu_cau: "Nhu cầu", mau: "Màu", ghi_chu: "Ghi chú", loi_nhan: "Lời nhắn" };
  function tenCot(k) { var t = TEN_COT[String(k).toLowerCase()]; if (t) return t; k = String(k).replace(/_/g, " "); return k.charAt(0).toUpperCase() + k.slice(1); }
  function bangKhach(dsK) {
    return '<table class="ct">' + dsK.map(function (k) { var d = k.du_lieu || {}; return "<tr><td>" + esc(H.luc(k.luc)) + "</td><td>" + Object.keys(d).map(function (x) { return "<b>" + esc(tenCot(x)) + ":</b> " + esc(d[x]); }).join(" · ") + "</td></tr>"; }).join("") + "</table>";
  }
  function taiKhach(p, el) {
    el = el || document.getElementById("lp-khach-" + p.id); if (!el || laThay()) return;
    fetch("/tisa-coach/api/web/khach?id=" + encodeURIComponent(p.web.webid), { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
      var a = j.khach || [];
      el.innerHTML = a.length ? '<p class="goi-y" style="margin:8px 0 4px">👥 <b>' + j.tong + "</b> khách đã để lại thông tin. Mới nhất:</p>" + bangKhach(a.slice(0, 5))
        : '<p class="goi-y" style="margin:8px 0 0">Chưa có khách nào. Mở trang, tự điền thử form để kiểm tra thông tin về đúng chỗ.</p>';
    }, function () { el.innerHTML = '<p class="goi-y">Chưa tải được danh sách khách.</p>'; });
  }
  // Chặng CRM: khách từ tất cả các trang
  function veKhachCRM() {
    var a = webs().filter(function (p) { return p.loai !== "cam_on"; });
    if (!a.length) return '<div class="the"><h3>📥 Khách để lại thông tin từ các trang</h3><p class="goi-y">Đưa trang lên Quản lý web ở chặng Leadpage thì khách để lại thông tin sẽ hiện ở đây và trong mục Quản lý web.</p></div>';
    return '<div class="the"><h3>📥 Khách để lại thông tin từ các trang<span class="dem"><button class="ai-nho" data-c45="lp-ql">Mở Quản lý web</button></span></h3>' +
      a.map(function (p) { return "<h4>" + LOAI[p.loai].icon + " " + esc(p.ten) + '</h4><div id="lp-crm-' + esc(p.id) + '"><span class="dang-cho">Đang tải…</span></div>'; }).join("") + "</div>";
  }
  function taiKhachCRM() {
    webs().forEach(function (p) {
      var el = document.getElementById("lp-crm-" + p.id); if (!el) return;
      if (laThay()) { el.innerHTML = '<p class="goi-y">Danh sách khách nằm trên TISA BOT của học viên (mục Quản lý web).</p>'; return; }
      fetch("/tisa-coach/api/web/khach?id=" + encodeURIComponent(p.web.webid), { credentials: "same-origin", cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
        var k = j.khach || [];
        el.innerHTML = k.length ? '<p class="goi-y">' + j.tong + " khách. Mới nhất ở trên:</p>" + bangKhach(k.slice(0, 30)) : '<p class="goi-y">Chưa có khách nào.</p>';
      }, function () { el.innerHTML = '<p class="goi-y">Chưa tải được danh sách khách.</p>'; });
    });
  }

  // ------------------------------------------------------------------ AI
  function tomTatBo(bo_id) {
    return ds().map(function (q) { return "- mã " + q.id + " | " + LOAI[q.loai].ten + " | " + q.ten + (q.sp ? " | " + q.sp : "") + (q.sau ? " | gửi form xong sang: " + ((tim(q.sau) || {}).ten || "") : "") + (q.id === bo_id ? "  (TRANG ĐANG LÀM)" : ""); }).join("\n");
  }
  function moTaTrang(p) {
    var L = LOAI[p.loai] || LOAI.data, sau = tim(p.sau);
    return "LOẠI TRANG: " + p.loai + " (" + L.ten + ": " + L.y + ")\nTÊN TRANG: " + (p.ten || L.ten) + "\nSẢN PHẨM, QUÀ TRÊN TRANG: " + (p.sp || "(chưa chọn, tự chọn theo phễu sản phẩm)") +
      "\nMONG MUỐN CỦA HỌC VIÊN: " + (p.y || "(không ghi)") +
      (p.loai === "cam_on" ? "\nNÚT CHÍNH TRÊN TRANG: " + (sau ? "dẫn sang trang \"" + sau.ten + "\" (" + LOAI[sau.loai].ten + "), dùng href=\"{{trang:" + sau.id + "}}\"" : "không dẫn sang trang nào, mời vào nhóm Zalo hoặc nhắn tin")
        : "\nKHÁCH GỬI FORM XONG: " + (sau ? "chuyển sang trang \"" + sau.ten + "\" (" + LOAI[sau.loai].ten + ")" : "hiện lời cảm ơn ngay trên trang")) +
      "\nCÁC TRANG TRONG BỘ:\n" + tomTatBo(p.id);
  }
  function chay(kieu, du, cau, xong, dang) {
    UI.dang = dang; H.veBai();
    H.hoi(kieu, du, cau).then(function (j) {
      UI.dang = "";
      if (!j || !j.ok) { H.toast((j && j.error) || "AI chưa làm được, thử lại.", true); H.veBai(); return; }
      Promise.resolve(xong(j)).then(function () { H.veBai(); }, function (e) { H.toast(e.message || String(e), true); H.veBai(); });
    }, function () { UI.dang = ""; H.toast("Mất kết nối.", true); H.veBai(); });
  }
  function goiY() {
    var du = "PHỄU SẢN PHẨM VÀ DANH MỤC:\n" + dsSanPham().join("\n") + "\n\nCÁC TRANG HỌC VIÊN ĐÃ CÓ:\n" + (tomTatBo() || "(chưa có)");
    chay("lp_goi_y", du, "", function (j) {
      var k = j.ket_qua || {};
      luu(function (b) { b.gy = { ds: (k.ds || []).filter(function (g) { return g && g.ten; }).map(function (g) { if (!LOAI[g.loai]) g.loai = "data"; return g; }).slice(0, 8), loi_khuyen: k.loi_khuyen || "", luc: new Date().toISOString() }; });
      H.toast("AI đã gợi ý bộ trang. Bấm + Thêm ở trang muốn làm.");
    }, "goi-y");
  }
  function themTrang(loai, g) {
    var id = moi();
    luu(function (b) {
      b.ds = b.ds || [];
      b.ds.push({ id: id, loai: LOAI[loai] ? loai : "data", ten: (g && g.ten) || LOAI[loai].ten, sp: (g && g.san_pham) || "", y: (g && g.muc_dich) || "", gy: g ? g.ten : undefined, luc: new Date().toISOString() });
      b.chon = id;
    });
    return id;
  }
  function themGoiY(list) {
    var b0 = bo(), ten2id = {};
    ds().forEach(function (p) { ten2id[p.ten] = p.id; });
    list.forEach(function (g) { ten2id[g.ten] = themTrang(g.loai, g); });
    luu(function (b) { list.forEach(function (g) { var q = b.ds.filter(function (x) { return x.id === ten2id[g.ten]; })[0]; if (q && g.sau && ten2id[g.sau] && ten2id[g.sau] !== q.id) q.sau = ten2id[g.sau]; }); b.chon = ten2id[list[0].ten] || b0.chon; });
    UI.them = false; H.veBai();
  }
  function keHoach() {
    var p = dangChon(); if (!p) return;
    chay("lp_ke_hoach", moTaTrang(p), "", function (j) {
      var k = j.ket_qua || {}; k.form = (Array.isArray(k.form) ? k.form : String(k.form || "").split(",")).map(function (x) { return String(x).trim(); }).filter(Boolean);
      if (p.loai === "cam_on") k.form = [];
      sp(p, function (q) { q.kh = k; });
      H.toast("Xong kế hoạch. Sửa lại ô nào chưa ưng rồi bấm AI dựng trang.");
    }, "kh");
  }
  function lienKet(p) {
    return ds().filter(function (q) { return q.id !== p.id; }).map(function (q) { return "- \"" + q.ten + "\" (" + LOAI[q.loai].ten + "): href=\"{{trang:" + q.id + "}}\""; }).join("\n");
  }
  function dungTrang() {
    var p = dangChon(); if (!p || !p.kh) return;
    var du = moTaTrang(p) + "\n\nKẾ HOẠCH TRANG (đã được học viên duyệt, viết đúng nội dung này):\n" + JSON.stringify(p.kh) +
      (lienKet(p) ? "\n\nLINK SANG CÁC TRANG KHÁC TRONG BỘ (nút nào dẫn sang trang đó thì dùng đúng href này):\n" + lienKet(p) : "") +
      (qrUrl(p) ? "\n\nMÃ QR CHUYỂN KHOẢN: đặt trong khối thanh toán đúng thẻ <img src=\"" + qrUrl(p) + "\" alt=\"Mã QR chuyển khoản\" style=\"width:240px;max-width:100%\">, kèm dòng: ngân hàng " +
        (NGAN_HANG.filter(function (n) { return n[0] === (bo().ck || {}).nh; })[0] || ["", ""])[1] + ", số tài khoản " + (bo().ck || {}).stk + ", chủ tài khoản " + ((bo().ck || {}).chu || "") + (p.nd ? ", nội dung: " + p.nd : "") : "");
    chay("lp_html", du, "", function (j) { return luuHtml(p, j.html).then(function () { H.toast("Đã dựng xong trang. Xem thử bên dưới, muốn đổi gì thì nói ở phần Sửa bằng lời."); }); }, "html");
  }
  function suaBangLoi(yc) {
    var p = dangChon(); if (!p || UI.dang) return;
    var o = document.querySelector('[data-lp="yc"]'); yc = String(yc || (o && o.value) || "").trim();
    if (!yc) { H.toast("Ghi điều muốn sửa trước đã.", true); return; }
    UI.sua = yc;
    htmlCua(p).then(function (html) {
      if (!html) { H.toast("Chưa tải được trang để sửa.", true); return; }
      chay("lp_sua", "TRANG HIỆN TẠI:\n" + html + (lienKet(p) ? "\n\nLINK SANG CÁC TRANG KHÁC TRONG BỘ:\n" + lienKet(p) : ""), yc, function (j) {
        return luuHtml(p, j.html).then(function () { UI.sua = ""; H.toast("Đã sửa: " + yc.slice(0, 60) + ". Chưa ưng thì bấm Quay về bản trước."); });
      }, "sua");
    });
  }
  function lui() {
    var p = dangChon(); if (!p || !(p.ls || []).length) return;
    var truoc = p.ls[0], bo_ = p.h;
    sp(p, function (q) { q.h = truoc; q.ls = q.ls.slice(1); });
    if (bo_) { H.api("put", { method: "POST", body: JSON.stringify({ items: [{ k: bo_.k, v: null, base: bo_.s }] }) }); delete HT[bo_.k]; }
    H.toast("Đã quay về bản trước."); H.veBai();
  }

  // ------------------------------------------------------------------ đưa lên Quản lý web
  function dang(p, im) {
    return htmlCua(p).then(function (html) {
      if (!html) throw new Error("Chưa có trang để đưa lên.");
      var sau = tim(p.sau), L = LOAI[p.loai] || LOAI.data;
      return fetch("/tisa-coach/api/web/dang", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" },
        body: JSON.stringify({ html: thay(html), ten: (p.ten || L.ten).slice(0, 60), webid: (p.web || {}).webid, trang_id: (p.web || {}).trang_id,
          sau: sau && sau.web ? sau.web.duong : "", loai: L.ten }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          if (!j.ok) throw new Error(j.error || "Chưa đưa lên được.");
          sp(p, function (q) { q.web = { webid: j.webid, trang_id: j.trang_id, slug: j.slug, duong: j.duong, url: j.url, luc: new Date().toISOString() }; });
          if (!im && j.url && !H.F("c7.link")) H.datF("c7.link", j.url);
          return tim(p.id);
        });
    });
  }
  function dangTrang() {
    var p = dangChon(); if (!p || UI.dang) return;
    UI.dang = "dang"; H.veBai();
    dang(p).then(function (moiP) {
      // trang khác đang chạy mà trỏ sang trang này (gửi form xong, hoặc nút bấm) thì cập nhật lại để nối link thật
      var can = webs().filter(function (q) { return q.id !== moiP.id && (q.sau === moiP.id || (HT[(q.h || {}).k] || "").indexOf("{{trang:" + moiP.id + "}}") >= 0 || q.h); });
      return can.reduce(function (pr, q) { return pr.then(function () { return htmlCua(q).then(function (h) { if (q.sau === moiP.id || h.indexOf("{{trang:" + moiP.id + "}}") >= 0) return dang(q, true); }); }); }, Promise.resolve())
        .then(function () { UI.dang = ""; UI.demLuc = 0; H.toast("Đã đưa trang lên Quản lý web."); H.veBai(); });
    }).catch(function (e) { UI.dang = ""; H.toast(e.message || "Mất kết nối.", true); H.veBai(); });
  }
  function moQL() {
    var p = dangChon(), u = "/tisa-web/" + (p && p.web ? "#web=" + encodeURIComponent(p.web.webid) : "");
    try { if (window.top && window.top.TISADoiQuan) { window.top.TISADoiQuan.moTrang(u, "dq-web"); return; } } catch (e) { /* khác khung */ }
    window.open(u, "_blank");
  }
  function toanManHinh() {
    var p = dangChon(); if (!p) return;
    htmlCua(p).then(function (html) {
      var w = window.open("", "_blank"); if (!w) { H.toast("Trình duyệt chặn cửa sổ mới.", true); return; }
      w.document.open(); w.document.write(thay(html, true)); w.document.close();
    });
  }

  // ------------------------------------------------------------------ sự kiện
  function viec(v) {
    if (!/^lp-/.test(v || "")) return false;
    var i = v.indexOf(":"), ten = i < 0 ? v : v.slice(0, i), gt = i < 0 ? "" : v.slice(i + 1), p = dangChon();
    if (ten === "lp-chon") { luu(function (b) { b.chon = gt; }); H.veBai(); return true; }
    if (ten === "lp-ql") { moQL(); return true; }
    if (ten === "lp-may") { UI.may = gt === "mt" ? "mt" : "dt"; var x = document.querySelector(".lp-xem"); if (x) { x.className = "lp-xem " + UI.may; document.querySelectorAll('[data-c45^="lp-may:"]').forEach(function (b) { b.classList.toggle("on", b.dataset.c45 === "lp-may:" + UI.may); }); } return true; }
    if (ten === "lp-full") { toanManHinh(); return true; }
    if (ten === "lp-tai") { htmlCua(p).then(function (h) { H.taiFile(khongDau(p.ten || "trang").replace(/[^\w]+/g, "-").toLowerCase() + ".html", thay(h), "text/html;charset=utf-8"); }); return true; }
    if (!sua()) { H.toast("Chặng này chưa mở để sửa.", true); return true; }
    if (ten === "lp-goi-y") { goiY(); return true; }
    if (ten === "lp-them-mo") { UI.them = !UI.them; H.veBai(); return true; }
    if (ten === "lp-them") { themTrang(gt); UI.them = false; H.veBai(); return true; }
    if (ten === "lp-gy") { var g = ((bo().gy || {}).ds || [])[+gt]; if (g) themGoiY([g]); return true; }
    if (ten === "lp-gy-het") { var b = bo(), con = ((b.gy || {}).ds || []).filter(function (g) { return !ds().some(function (q) { return q.gy === g.ten; }); }); if (con.length) themGoiY(con); return true; }
    if (!p) return true;
    if (ten === "lp-xoa") {
      if (!confirm("Bỏ trang \"" + p.ten + "\" khỏi bộ trang?" + (p.web ? " Trang đang chạy vẫn giữ trong Quản lý web, khách đã để lại không mất." : ""))) return true;
      luu(function (b) { b.ds = b.ds.filter(function (q) { return q.id !== p.id; }); b.ds.forEach(function (q) { if (q.sau === p.id) delete q.sau; }); b.chon = (b.ds[0] || {}).id; });
      H.veBai(); return true;
    }
    if (ten === "lp-kh") { keHoach(); return true; }
    if (ten === "lp-khoi-them") { sp(p, function (q) { q.kh = q.kh || {}; q.kh.khoi = (q.kh.khoi || []).concat([{ ten: "Khối mới", noi_dung: "" }]); }); H.veBai(); return true; }
    if (ten === "lp-khoi-xoa") { sp(p, function (q) { (q.kh.khoi || []).splice(+gt, 1); }); H.veBai(); return true; }
    if (ten === "lp-html") { dungTrang(); return true; }
    if (ten === "lp-sua") { suaBangLoi(); return true; }
    if (ten === "lp-sua-nhanh") { suaBangLoi(gt); return true; }
    if (ten === "lp-lui") { lui(); return true; }
    if (ten === "lp-dang") { dangTrang(); return true; }
    return true;
  }
  function onDoi(e) {
    var t = e.target; if (!t || !t.dataset || !t.dataset.lp || !H || !sua()) return;
    var f = t.dataset.lp, v = t.value, p = dangChon(); if (!p && !/^ck\./.test(f)) return;
    if (f === "yc") { UI.sua = v; return; }
    if (/^ck\./.test(f)) { luu(function (b) { b.ck = b.ck || {}; b.ck[f.slice(3)] = v.trim(); }); if (p && p.loai === "ban") H.veBai(); return; }
    if (f === "ten" || f === "sp" || f === "y" || f === "tien" || f === "nd") { sp(p, function (q) { q[f] = v.trim(); }); if (f === "ten" || f === "tien" || f === "nd") H.veBai(); return; }
    if (f === "loai") { sp(p, function (q) { q.loai = LOAI[v] ? v : q.loai; if (!q.ten || THU_TU_LOAI.some(function (l) { return LOAI[l].ten === q.ten; })) q.ten = LOAI[q.loai].ten; }); H.veBai(); return; }
    if (f === "sau") { sp(p, function (q) { if (v && v !== q.id) q.sau = v; else delete q.sau; }); H.veBai(); return; }
    var m = /^kh\.(\w+)$/.exec(f);
    if (m) { sp(p, function (q) { q.kh = q.kh || {}; q.kh[m[1]] = m[1] === "form" ? v.split(",").map(function (x) { return x.trim(); }).filter(Boolean) : v; }); return; }
    m = /^khoi\.(\d+)\.(ten|noi_dung)$/.exec(f);
    if (m) { sp(p, function (q) { var k = (q.kh.khoi || [])[+m[1]]; if (k) k[m[2]] = v; }); }
  }

  // ------------------------------------------------------------------ cho phần còn lại của lộ trình
  function tomTat() {
    var a = ds(); if (!a.length) return "";
    return "BỘ TRANG (chặng Leadpage):\n" + a.map(function (p) {
      var k = p.kh || {};
      return "- " + LOAI[p.loai].ten + ": " + p.ten + (p.sp ? " | " + p.sp : "") + (k.tieu_de ? " | tiêu đề: " + k.tieu_de : "") + (k.cta ? " | nút: " + k.cta : "") +
        (p.web ? " | đang chạy: " + (p.web.url || p.web.duong) : coHtml(p) ? " | đã dựng, chưa đưa lên" : "") + (p.sau ? " | gửi form xong sang: " + ((tim(p.sau) || {}).ten || "") : "");
    }).join("\n");
  }
  function md() {
    var a = ds(); if (!a.length) return "";
    return "\n\n## Bộ trang\n\n" + a.map(function (p) {
      var k = p.kh || {};
      return "### " + LOAI[p.loai].icon + " " + p.ten + " (" + LOAI[p.loai].ten + ")\n\n" + (p.web ? "**Link:** " + (p.web.url || p.web.duong) + "\n\n" : "") + (p.sp ? "**Sản phẩm, quà:** " + p.sp + "\n\n" : "") +
        (k.tieu_de ? "**Tiêu đề:** " + k.tieu_de + "\n\n" : "") + (k.phu_de ? k.phu_de + "\n\n" : "") + (k.khoi || []).map(function (x) { return "- **" + x.ten + ":** " + (x.noi_dung || ""); }).join("\n") +
        ((k.form || []).length ? "\n\n**Form:** " + k.form.join(", ") : "") + (k.cta ? " · **Nút:** " + k.cta : "");
    }).join("\n\n");
  }
  function xongKH() { return ds().some(function (p) { return !!p.kh; }); }
  function xongTrang() { return ds().some(coHtml); }
  function xongLink() { return ds().some(function (p) { return !!p.web; }); }
  function dsTrang() { return ds(); }

  window.CoachTrang = { LOAI: LOAI, gan: gan, ve: veKho, sauVe: sauVe, viec: viec, tomTat: tomTat, md: md, xongKH: xongKH, xongTrang: xongTrang, xongLink: xongLink,
    veKhachCRM: veKhachCRM, taiKhachCRM: taiKhachCRM, ds: dsTrang };
})();
