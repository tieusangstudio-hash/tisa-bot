/* Coach 1:1, chặng 11 (Chạy quảng cáo) và chặng 12 (Đo lường và tối ưu), V4.08.
 * Chặng 11: kiểm tra sẵn sàng trước khi chạy, xưởng mẫu quảng cáo theo tệp khách và góc đánh (AI viết), lịch test 3 giai đoạn
 * kèm nhật ký số từng mẫu (máy tự phán Tắt, Giữ, Tăng theo ngưỡng của bảng tài chính) và AI soi kết quả.
 * Chặng 12: bác sĩ phễu (máy tự tìm khâu nghẽn của tuần gần nhất và chỉ chặng cần quay lại), tiến độ 4 tuần, bảng thử nghiệm
 * tối ưu (AI gợi ý thử nghiệm chấm điểm ICE, học viên kéo qua các cột Ý tưởng, Đang làm, Có kết quả).
 * Phần tính toán chạy ngay trên máy, không tốn AI. AI chỉ chạy khi học viên bấm.
 * Dữ liệu: X("c9_qc") = { ss: {mã: true}, ss_xong, mau: [...], test: {id mẫu: {chi, don}}, soi }, X("c10_tn") = { ds: [...], gy }.
 * coach-app.js gọi CoachQC.gan(...) để đưa các hàm dùng chung sang.
 */
(function () {
  "use strict";
  var H = null;
  function gan(h) { H = h; }
  function esc(s) { return H.esc(s); }
  function TC() { return window.CoachTC; }
  function qc() { return H.X("c9_qc") || {}; }
  function luuQC(fn) { var b = JSON.parse(JSON.stringify(qc())); fn(b); H.datX("c9_qc", b); }
  function tn() { return H.X("c10_tn") || {}; }
  function luuTN(fn) { var b = JSON.parse(JSON.stringify(tn())); fn(b); H.datX("c10_tn", b); }
  function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function so(v) { var t = TC(); return t ? t.docTien(v) : +v; }
  var DANG = { qc: "", tn: "" };

  // ------------------------------------------------------------------ chặng 11, phần 0: sẵn sàng chạy chưa
  var SS_MAY = [
    ["cpa", "Biết chi phí tối đa cho 1 đơn", 3, "Chặng Mục tiêu tài chính tính ra mức này. Không có nó thì không biết lúc nào phải tắt quảng cáo."],
    ["ns", "Có ngân sách quảng cáo theo phễu", 5, "Phễu trả phí ở chặng Hệ thống marketing đa kênh cho ra ngân sách mỗi ngày."],
    ["lp", "Có nơi nhận khách (leadpage, tin nhắn)", 7, "Quảng cáo dẫn khách về đâu: trang, Messenger hay Zalo."],
    ["tv", "Có kịch bản tư vấn và chốt", 10, "Khách từ quảng cáo nhắn đến mà trả lời lúng túng là mất tiền quảng cáo."],
    ["crm", "Có nơi lưu và chăm lại khách", 8, "Phần lớn khách chưa mua ngay. Không lưu lại thì mất họ."]
  ];
  var SS_TAY = [
    ["da_ban", "Đã bán được đơn không nhờ quảng cáo", "Sản phẩm đã có người mua thật. Quảng cáo chỉ khuếch đại cái đang chạy được."],
    ["tk", "Có tài khoản quảng cáo, Fanpage và cách đếm đơn", "Đếm bằng pixel hoặc ghi tay mỗi tối: bao nhiêu tin nhắn, bao nhiêu đơn từ quảng cáo."],
    ["ns_anh", "Có sẵn ít nhất 3 ảnh hoặc video làm mẫu", "Ảnh thật, video thật của sản phẩm, khách, quá trình làm."],
    ["5p", "Có người trả lời tin nhắn trong 5 phút", "Trong giờ chạy quảng cáo, có người hoặc chatbot trả lời ngay."]
  ];
  function ssMay() {
    var o = H.tinh(), pr = H.pheu(), x = {};
    x.cpa = !!(o && o.cpa_hoa_von > 0); x.ns = !!(pr && !pr.thieu);
    x.lp = H.xong("c7_link") || !!String(H.X("c7_html") || "").trim(); x.tv = H.xong("tv_kich_ban"); x.crm = H.xong("c8");
    return x;
  }
  function ssDiem() {
    var m = ssMay(), t = qc().ss || {}, n = 0;
    SS_MAY.forEach(function (c) { if (m[c[0]]) n++; }); SS_TAY.forEach(function (c) { if (t[c[0]]) n++; });
    return { n: n, tong: SS_MAY.length + SS_TAY.length, may: m, tay: t };
  }
  function veSanSang(sua) {
    var d = ssDiem(), pct = Math.round(d.n / d.tong * 100);
    var ket = d.n === d.tong ? ["xanh", "Sẵn sàng chạy quảng cáo", "Lên chiến dịch theo kế hoạch bên dưới, để ở trạng thái tạm dừng, duyệt rồi mới bật."]
      : d.n >= 6 ? ["vang", "Chạy thử với 30% ngân sách trong 7 ngày", "Vừa chạy vừa làm nốt các mục còn thiếu. Chưa tăng ngân sách khi còn mục đỏ."]
      : ["do", "Chưa nên chạy quảng cáo", "Làm nốt các mục đỏ trước, nếu không tiền quảng cáo sẽ rơi ở khâu còn thiếu."];
    var h = '<div class="the qc-ss" id="qc-ss"><h3>🚦 Trước khi chạy: hệ thống đã sẵn sàng chưa?</h3>' +
      '<p class="goi-y">Quảng cáo là cái loa. Loa chỉ có ích khi phía sau đã có sản phẩm bán được, nơi nhận khách và người chốt đơn. 5 mục đầu máy tự xem từ các chặng trước, 4 mục sau anh/chị tự tick.</p>' +
      '<div class="qc-ss-dau"><div class="qc-vong ' + ket[0] + '" style="--p:' + pct + '"><b>' + d.n + "/" + d.tong + "</b></div><div><b class=\"qc-kl " + ket[0] + '">' + esc(ket[1]) + "</b><p>" + esc(ket[2]) + "</p></div></div><ul class=\"qc-ds\">";
    SS_MAY.forEach(function (c) {
      var ok = d.may[c[0]];
      h += '<li class="' + (ok ? "ok" : "chua") + '"><i>' + (ok ? "✓" : "✗") + "</i><div><b>" + esc(c[1]) + "</b><small>" + esc(c[3]) + "</small></div>" +
        (ok ? '<span class="qc-tu">máy tự xem</span>' : '<button class="ai-nho" data-chang-di="' + c[2] + '">Mở chặng ' + esc(H.SO(c[2])) + "</button>") + "</li>";
    });
    SS_TAY.forEach(function (c) {
      var ok = !!d.tay[c[0]];
      h += '<li class="' + (ok ? "ok" : "chua tay") + '"><i>' + (ok ? "✓" : "?") + "</i><div><b>" + esc(c[1]) + "</b><small>" + esc(c[2]) + "</small></div>" +
        '<button class="ai-nho' + (ok ? " bat" : "") + '" data-c45="qc-ss:' + c[0] + '"' + (sua ? "" : " disabled") + ">" + (ok ? "Đã có ✓" : "Tick: đã có") + "</button></li>";
    });
    h += "</ul>" + (d.n < d.tong ? '<div class="hanh-dong"><button class="ai-nho" data-hoi="Hệ thống của em còn thiếu: ' + esc(SS_MAY.filter(function (c) { return !d.may[c[0]]; }).concat(SS_TAY.filter(function (c) { return !d.tay[c[0]]; })).map(function (c) { return c[1].toLowerCase(); }).join("; ")) + '. Em nên làm mục nào trước, làm nhanh nhất thế nào để chạy được quảng cáo?">💬 Hỏi trợ lý: làm mục nào trước?</button>' +
      (sua && !qc().ss_xong ? ' <button class="ai-nho" data-c45="qc-ss-xong">Đã rà xong, chạy thử với phần đang có</button>' : "") + "</div>" : "");
    return h + "</div>";
  }
  function ssXong() { return ssDiem().n >= 6 || !!qc().ss_xong; }

  // ------------------------------------------------------------------ chặng 11: bộ phán quyết (dùng chung cho bảng test)
  // Ngưỡng theo bảng tài chính: trên mức tối đa = tắt; 80% đến mức tối đa = theo dõi sát; 60% đến 80% = giữ; dưới 60% = tăng.
  function phan(chi, don) {
    var o = H.tinh(), max = o && o.cpa_hoa_von;
    chi = so(chi); don = so(don);
    if (!max || chi == null || chi <= 0) return null;
    if (!don) return chi >= max ? { k: "do", t: "Tắt", ly: "Đã chi hơn mức tối đa 1 đơn mà chưa ra đơn nào." } : { k: "xam", t: "Chờ thêm", ly: "Chưa chi đủ " + TC().hienTien(max) + " (mức tối đa 1 đơn) để kết luận." };
    var cpa = chi / don;
    if (cpa > max) return { k: "do", t: "Tắt", cpa: cpa, ly: "Mỗi đơn tốn " + TC().hienTien(cpa) + ", trên mức tối đa " + TC().hienTien(max) + ": đơn nào cũng lỗ." };
    if (cpa > max * 0.8) return { k: "cam", t: "Theo dõi sát", cpa: cpa, ly: "Sát mức tối đa. Đổi mẫu hoặc tệp nếu 2 ngày nữa không giảm." };
    if (cpa > max * 0.6) return { k: "vang", t: "Giữ", cpa: cpa, ly: "Có lãi. Giữ nguyên, không sửa gì thêm." };
    return { k: "xanh", t: "Tăng 20%", cpa: cpa, ly: "Rẻ, có lãi tốt. Tăng 20% ngân sách nếu giữ được 3 ngày liền." };
  }

  // ------------------------------------------------------------------ chặng 11: xưởng mẫu quảng cáo
  var GOC = [
    ["noi_dau", "😣 Nỗi đau", "Gọi đúng điều khách đang khổ, rồi đưa lối thoát"],
    ["ket_qua", "✨ Kết quả, trước và sau", "Cho thấy sự thay đổi sau khi dùng"],
    ["bang_chung", "⭐ Bằng chứng", "Feedback, số khách, test thật, chuyên môn"],
    ["uu_dai", "🎁 Ưu đãi có hạn", "Quà, giá tốt, số lượng có hạn (phải là thật)"],
    ["cau_chuyen", "📖 Câu chuyện", "Chuyện của khách hoặc của chủ shop"],
    ["hieu_lam", "❌ Đánh đổ hiểu lầm", "Điều khách tin sai khiến họ chưa mua"]
  ];
  var GOC_TEN = {}; GOC.forEach(function (g) { GOC_TEN[g[0]] = g[1]; });
  function tepDS() { return ((H.X("c4") || {}).tep || []).map(function (t) { return t && t.ten; }).filter(Boolean).slice(0, 8); }
  function mauDS() { return (qc().mau || []).filter(function (m) { return m && m.id; }); }
  function mauTest() { return mauDS().filter(function (m) { return m.test; }); }
  function veMau(sua) {
    var b = qc(), tep = tepDS(), chonTep = b.f_tep || "", chonGoc = b.f_goc || "noi_dau", dang = b.f_dang || "video", ds = mauDS(), dis = sua ? "" : " disabled";
    var h = '<div class="the qc-xuong" id="qc-mau"><h3>🎨 Xưởng mẫu quảng cáo</h3>' +
      '<p class="goi-y">Quảng cáo thắng hay thua nằm ở mẫu (hook 3 giây đầu, hình, lời). Chọn tệp khách và góc đánh, AI viết 3 mẫu khác nhau. Chọn ít nhất 3 mẫu khác góc để test, đừng dồn hết vào một mẫu.</p>' +
      '<div class="qc-chon"><label>Tệp khách</label><div class="qc-chip">' + ["", ].concat(tep).map(function (t) { return '<button class="qc-c' + (t === chonTep ? " bat" : "") + '" data-c45="qc-f:tep:' + esc(t) + '"' + dis + ">" + esc(t || "Tất cả tệp") + "</button>"; }).join("") +
      (tep.length ? "" : '<span class="goi-y">Làm chặng Chân dung khách hàng để chọn theo tệp.</span>') + "</div></div>" +
      '<div class="qc-chon"><label>Góc đánh</label><div class="qc-chip">' + GOC.map(function (g) { return '<button class="qc-c' + (g[0] === chonGoc ? " bat" : "") + '" data-c45="qc-f:goc:' + g[0] + '" title="' + esc(g[2]) + '"' + dis + ">" + esc(g[1]) + "</button>"; }).join("") + "</div></div>" +
      '<div class="qc-chon"><label>Dạng</label><div class="qc-chip">' + [["video", "🎬 Video ngắn"], ["anh", "🖼 Ảnh, carousel"]].map(function (x) { return '<button class="qc-c' + (x[0] === dang ? " bat" : "") + '" data-c45="qc-f:dang:' + x[0] + '"' + dis + ">" + x[1] + "</button>"; }).join("") + "</div></div>" +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="qc-ai-mau"' + (sua && !DANG.qc ? "" : " disabled") + ">✨ AI viết 3 mẫu " + esc(GOC_TEN[chonGoc] || "") + "</button>" + (DANG.qc === "mau" ? '<span class="dang-cho">AI đang viết mẫu…</span>' : "") + "</div>";
    if (ds.length) {
      h += '<p class="qc-dem">' + ds.length + " mẫu · đang chọn test <b>" + mauTest().length + "</b>" + (mauTest().length < 3 ? " (nên chọn 3 đến 5 mẫu khác góc)" : "") + "</p><div class=\"qc-mau-ds\">";
      ds.slice().reverse().forEach(function (m) {
        var chu = (m.hook ? m.hook + "\n\n" : "") + (m.tieu_de ? m.tieu_de + "\n" : "") + (m.noi_dung || "") + (m.cta ? "\n\n" + m.cta : "");
        h += '<div class="qc-mau' + (m.test ? " test" : "") + '"><div class="qc-mau-dau"><span class="qc-goc">' + esc(GOC_TEN[m.goc] || m.goc || "") + "</span>" + (m.tep ? '<span class="qc-tep">' + esc(m.tep) + "</span>" : "") + '<span class="qc-tep">' + (m.dang === "anh" ? "Ảnh" : "Video") + "</span></div>" +
          (m.hook ? '<p class="qc-hook">“' + esc(m.hook) + "”</p>" : "") + (m.tieu_de ? "<b>" + esc(m.tieu_de) + "</b>" : "") + '<div class="qc-nd">' + esc(m.noi_dung || "").replace(/\n/g, "<br>") + "</div>" +
          ((m.canh || []).length ? '<details><summary>Kịch bản quay ' + m.canh.length + " cảnh</summary><ol>" + m.canh.map(function (c) { return "<li><b>" + esc(c.giay || "") + "</b> " + esc(c.hinh || "") + (c.loi ? " · <i>" + esc(c.loi) + "</i>" : "") + "</li>"; }).join("") + "</ol></details>" : "") +
          (m.hinh ? '<small>🖼 ' + esc(m.hinh) + "</small>" : "") + (m.cta ? "<small>👉 Nút: " + esc(m.cta) + "</small>" : "") +
          '<div class="qc-mau-nut"><button class="ai-nho' + (m.test ? " bat" : "") + '" data-c45="qc-test:' + m.id + '"' + dis + ">" + (m.test ? "✓ Đang test" : "＋ Chọn để test") + '</button><button class="ai-nho" data-chep="' + esc(chu) + '">Chép</button>' +
          '<button class="ai-nho" data-c45="qc-xoa:' + m.id + '"' + dis + ">Xóa</button></div></div>";
      });
      h += "</div>";
    }
    return h + "</div>";
  }

  // ------------------------------------------------------------------ chặng 11: lịch test 3 giai đoạn và nhật ký số
  function veTest(sua) {
    var o = H.tinh(), pr = H.pheu(), ds = mauTest(), b = qc(), T = TC(), dis = sua ? "" : " disabled", ns = pr && !pr.thieu ? pr.ns_ngay : 0;
    var moiMau = ds.length && ns ? ns / ds.length : 0;
    var h = '<div class="the" id="qc-test"><h3>🧪 Lịch test 3 giai đoạn và nhật ký số</h3>' +
      '<div class="qc-lich"><div><b>Ngày 1 đến 3: Test</b><span>' + (ds.length || "3 đến 5") + " mẫu chạy song song" + (moiMau ? ", mỗi mẫu " + T.hienTien(moiMau) + "/ngày" : "") + ". Không sửa gì trong 3 ngày.</span></div>" +
      "<div><b>Ngày 4 đến 7: Lọc</b><span>Tắt mẫu đỏ, dồn tiền cho mẫu xanh và vàng. Viết thêm 2 mẫu cùng góc với mẫu thắng.</span></div>" +
      "<div><b>Tuần 2 trở đi: Tăng</b><span>Mẫu xanh 3 ngày liền thì tăng 20% ngân sách. Đưa mẫu thắng sang tệp khách mới.</span></div></div>";
    if (!o || !o.cpa_hoa_von) h += '<div class="cb vang">Chưa có mức chi phí tối đa mỗi đơn (chặng Mục tiêu tài chính) nên máy chưa phán Tắt, Giữ, Tăng được.</div>';
    if (!ds.length) return h + '<p class="goi-y">Chọn mẫu để test ở Xưởng mẫu quảng cáo phía trên, bảng nhập số sẽ hiện ở đây.</p></div>';
    h += '<p class="goi-y">Mỗi tối nhập số cộng dồn của từng mẫu (lấy trong trình quản lý quảng cáo). Máy tự tính chi phí 1 đơn và phán theo ngưỡng của anh/chị. Tiền gõ kiểu 350k, 1,2tr đều được.</p>' +
      '<div class="tb-cuon"><table class="ct qc-bang"><tr><td><b>Mẫu</b></td><td><b>Đã chi</b></td><td><b>Số đơn</b></td><td><b>Chi phí 1 đơn</b></td><td><b>Máy phán</b></td></tr>';
    ds.forEach(function (m) {
      var s = (b.test || {})[m.id] || {}, p = phan(s.chi, s.don);
      h += "<tr><td><b>" + esc(GOC_TEN[m.goc] || "") + "</b><small>" + esc((m.hook || m.tieu_de || "").slice(0, 70)) + "</small></td>" +
        '<td><input data-qc-so="' + m.id + ':chi" value="' + esc(s.chi || "") + '" placeholder="0"' + dis + ' inputmode="decimal"></td>' +
        '<td><input data-qc-so="' + m.id + ':don" value="' + esc(s.don || "") + '" placeholder="0"' + dis + ' inputmode="decimal"></td>' +
        "<td>" + (p && p.cpa ? T.hienTien(p.cpa) : "–") + "</td><td>" + (p ? '<span class="qc-phan ' + p.k + '" title="' + esc(p.ly) + '">' + esc(p.t) + "</span><small>" + esc(p.ly) + "</small>" : '<span class="qc-phan xam">Chưa có số</span>') + "</td></tr>";
    });
    h += "</table></div>";
    var coSo = ds.some(function (m) { var s = (b.test || {})[m.id]; return s && so(s.chi) > 0; });
    h += '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="qc-ai-soi"' + (sua && coSo && !DANG.qc ? "" : " disabled") + ">✨ AI soi kết quả và gợi ý bước tiếp</button>" + (DANG.qc === "soi" ? '<span class="dang-cho">AI đang xem số…</span>' : "") + "</div>";
    var s = b.soi;
    if (s) {
      h += '<div class="cd"><p>' + esc(s.tong_ket || "") + "</p>" + ((s.quyet || []).length ? '<table class="ct">' + s.quyet.map(function (q) { return "<tr><td><b>" + esc(q.mau || "") + '</b></td><td><span class="qc-phan ' + ({ tat: "do", giu: "vang", tang: "xanh" }[q.quyet] || "xam") + '">' + esc({ tat: "Tắt", giu: "Giữ", tang: "Tăng" }[q.quyet] || q.quyet || "") + "</span></td><td>" + esc(q.ly_do || "") + "</td></tr>"; }).join("") + "</table>" : "") +
        ((s.y_moi || []).length ? "<h4>💡 Mẫu nên thử tiếp</h4><ul>" + s.y_moi.map(function (y) { return "<li><b>" + esc(y.goc || "") + ":</b> " + esc(y.hook || "") + "</li>"; }).join("") + "</ul>" : "") +
        ((s.viec || []).length ? "<h4>✅ Việc làm ngay</h4><ul>" + s.viec.map(function (v) { return "<li>" + esc(v) + "</li>"; }).join("") + "</ul>" : "") + "</div>";
    }
    return h + "</div>";
  }
  function coSoTest() { var b = qc(); return mauTest().some(function (m) { var s = (b.test || {})[m.id]; return s && so(s.chi) > 0; }); }

  function veC11(sua) { return veMau(sua) + veTest(sua); }

  // ------------------------------------------------------------------ chặng 12: bác sĩ phễu
  var BUOC = [
    ["khach", "Kéo khách", "Số khách hỏi", [5, 9], "Ít người hỏi: nội dung chưa đủ hút, hoặc quảng cáo chưa tới đúng người.",
      ["Đăng thêm dạng nội dung đang ra tin nhắn nhiều nhất", "Đổi hook 3 giây đầu ở mẫu quảng cáo", "Thêm 1 kênh phụ hoặc 1 quà miễn phí để kéo data"]],
    ["chot", "Chốt đơn", "Tỷ lệ chốt", [10], "Khách hỏi nhiều mà ít mua: khâu tư vấn, báo giá hoặc nhắn lại đang rơi khách.",
      ["Trả lời trong 5 phút, hỏi nhu cầu trước khi báo giá", "Nhắn lại khách im lặng sau 1 giờ, 1 ngày, 3 ngày", "Ghi lý do không mua mỗi tối, sửa câu trả lời từ chối"]],
    ["gtd", "Giá trị đơn", "Tiền mỗi đơn", [12, 8], "Đơn nhỏ hơn kế hoạch: thiếu bán kèm, combo, gói cao hơn.",
      ["Thêm 1 món bán kèm khi chốt", "Làm combo hoặc gói lớn có lợi hơn", "Gợi ý gói cao hơn cho khách cũ"]],
    ["cpa", "Quảng cáo", "Chi phí 1 đơn", [9], "Mỗi đơn tốn tiền quảng cáo hơn mức cho phép.",
      ["Tắt mẫu quảng cáo đỏ, dồn tiền cho mẫu xanh", "Viết mẫu mới cùng góc với mẫu thắng", "Thu hẹp tệp hoặc đổi nơi nhận khách"]]
  ];
  function bacSi() {
    var ds = H.dsTuan(), t = ds[ds.length - 1]; if (!t || !t.kh) return null;
    var T = TC(), r = T.soTuan(t, t.kh), v = r.v, kh = t.kh, ra = [];
    function dong(k, thuc, kehoach, nguoc) {
      if (thuc == null || !kehoach) return ra.push({ k: k, thuc: thuc, kh: kehoach, p: null });
      var p = nguoc ? kehoach / thuc : thuc / kehoach; ra.push({ k: k, thuc: thuc, kh: kehoach, p: p });
    }
    dong("khach", v.khach, kh.khach);
    dong("chot", v.khach ? (v.don || 0) / v.khach : null, kh.chot);
    dong("gtd", v.don ? (v.dt || 0) / v.don : null, kh.don ? kh.dt / kh.don : null);
    dong("cpa", v.qc != null && v.don ? v.qc / v.don : null, kh.cpa_max, true);
    var nghen = ra.filter(function (x) { return x.p != null && x.p < 0.9; }).sort(function (a, b) { return a.p - b.p; })[0] || null;
    return { tuan: t, ds: ra, nghen: nghen };
  }
  function hienBuoc(k, x) { var T = TC(); return x == null ? "–" : k === "khach" ? T.hienSo(x) : k === "chot" ? Math.round(x * 100) + "%" : T.hienTien(x); }
  function nhanP(k, x) {
    // Chi phí 1 đơn: thấp hơn mức tối đa là tốt, nên nói rẻ hơn hay đắt hơn bao nhiêu thay vì "630% kế hoạch".
    if (k === "cpa" && x.thuc > 0 && x.kh > 0) {
      var d = Math.round(Math.abs(1 - x.thuc / x.kh) * 100);
      return x.thuc <= x.kh ? "rẻ hơn mức tối đa " + d + "%" : "đắt hơn mức tối đa " + d + "%";
    }
    return Math.round((x.p || 0) * 100) + "% kế hoạch";
  }
  function veBacSi() {
    var b = bacSi();
    var h = '<div class="the qc-bs" id="qc-bs"><h3>🩺 Bác sĩ phễu: tuần này nghẽn ở đâu?</h3>';
    if (!b) return h + '<p class="goi-y">Nhập số tuần đầu tiên ở phần trên (cần có bảng tài chính chặng Mục tiêu tài chính) để máy tìm khâu nghẽn.</p></div>';
    h += '<p class="goi-y">Máy chia doanh thu thành 4 khâu. Doanh thu chỉ tăng khi sửa đúng khâu yếu nhất, sửa khâu khác gần như không có tác dụng. Tuần ' + esc(H.ngayVN(b.tuan.tu)) + ".</p><div class=\"qc-pheu\">";
    BUOC.forEach(function (c, i) {
      var x = b.ds[i], p = x.p, lop = p == null ? "xam" : p < 0.7 ? "do" : p < 0.9 ? "vang" : "xanh";
      h += '<div class="qc-khau ' + lop + (b.nghen && b.nghen.k === c[0] ? " nghen" : "") + '"><small>' + (i + 1) + ". " + esc(c[1]) + "</small><b>" + hienBuoc(c[0], x.thuc) + "</b><span>" + esc(c[2]) + " · kế hoạch " + hienBuoc(c[0], x.kh) + "</span>" +
        (p != null ? "<em>" + esc(nhanP(c[0], x)) + "</em>" : "<em>chưa đủ số</em>") + "</div>";
    });
    h += "</div>";
    if (b.nghen) {
      var c = BUOC.filter(function (x) { return x[0] === b.nghen.k; })[0];
      h += '<div class="qc-chan-doan"><b>Chỗ nghẽn lớn nhất: ' + esc(c[1]) + " (" + esc(nhanP(c[0], b.nghen)) + ")</b><p>" + esc(c[4]) + "</p><ul>" + c[5].map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
        '<div class="hanh-dong">' + c[3].map(function (m) { return '<button class="ai-nho" data-chang-di="' + m + '">Mở chặng ' + esc(H.SO(m)) + ": " + esc(H.ten(m)) + "</button>"; }).join(" ") +
        ' <button class="ai-nho" data-hoi="Tuần này khâu ' + esc(c[1].toLowerCase()) + " của em: " + esc(nhanP(c[0], b.nghen)) + '. Phân tích nguyên nhân có thể có và chỉ em 3 việc cụ thể làm trong 7 ngày tới để gỡ.">💬 Hỏi trợ lý cách gỡ</button></div></div>';
    } else if (b.ds.some(function (x) { return x.p != null; })) h += '<div class="cb xanh">Cả 4 khâu đều đạt từ 90% kế hoạch. Giữ nhịp, và thử một thử nghiệm tăng trưởng ở bảng bên dưới.</div>';
    return h + "</div>";
  }
  function veTienDo() {
    var ds = H.dsTuan(); if (!ds.length) return "";
    var T = TC(), bon = ds.slice(-4), dt = 0, khdt = 0, don = 0, khdon = 0;
    bon.forEach(function (t) { dt += T.docTien(t.dt) || 0; don += T.docPt(t.don) || 0; khdt += (t.kh || {}).dt || 0; khdon += (t.kh || {}).don || 0; });
    var p = khdt ? Math.min(1.5, dt / khdt) : null, chuoi = 0;
    for (var i = ds.length - 1; i > 0; i--) { var a = new Date(ds[i].tu), b = new Date(ds[i - 1].tu); if ((a - b) / 864e5 <= 8) chuoi++; else break; }
    return '<div class="the"><h3>📅 Tiến độ ' + bon.length + " tuần gần nhất</h3>" +
      '<div class="qc-td"><div><small>Doanh thu</small><b>' + T.hienTien(dt) + "</b><span>kế hoạch " + T.hienTien(khdt) + "</span></div><div><small>Đơn</small><b>" + T.hienSo(don) + "</b><span>kế hoạch " + T.hienSo(khdon) + "</span></div>" +
      "<div><small>Nhịp nhập số</small><b>" + (chuoi + 1) + " tuần liền</b><span>" + (chuoi + 1 >= 4 ? "Đều đặn, rất tốt" : "Nhập đều mỗi tuần để so được") + "</span></div></div>" +
      (p != null ? '<div class="qc-thanh"><i class="' + (p < 0.7 ? "do" : p < 0.9 ? "vang" : "xanh") + '" style="width:' + Math.round(Math.min(1, p) * 100) + '%"></i><span>' + Math.round(p * 100) + "% kế hoạch doanh thu</span></div>" : "") + "</div>";
  }

  // ------------------------------------------------------------------ chặng 12: bảng thử nghiệm tối ưu
  var COT = [["y", "💡 Ý tưởng"], ["dang", "🔧 Đang làm"], ["xong", "🏁 Có kết quả"]];
  function tnDS() { return (tn().ds || []).filter(function (x) { return x && x.id; }); }
  function veThuNghiem(sua) {
    var ds = tnDS(), gy = (tn().gy || {}).ds || [], dis = sua ? "" : " disabled";
    var h = '<div class="the" id="qc-tn"><h3>🧪 Bảng thử nghiệm tối ưu</h3>' +
      '<p class="goi-y">Mỗi tuần chọn 1 đến 2 thử nghiệm nhắm đúng khâu nghẽn. Mỗi thử nghiệm đổi MỘT thứ, đo MỘT chỉ số trong 7 ngày, rồi ghi kết quả: thắng thì giữ làm cách mới, thua thì bỏ. Sau vài tuần anh/chị có bộ cách làm đã kiểm chứng.</p>' +
      '<div class="hanh-dong"><button class="ca-btn chinh" data-c45="qc-ai-tn"' + (sua && !DANG.tn ? "" : " disabled") + ">✨ AI gợi ý 5 thử nghiệm theo số của tôi</button>" + (DANG.tn ? '<span class="dang-cho">AI đang xem số…</span>' : "") + "</div>";
    if (gy.length) {
      h += '<div class="qc-gy">' + gy.map(function (g, i) {
        var ice = g.ice || {}, diem = Math.round(((+ice.i || 0) + (+ice.c || 0) + (+ice.e || 0)) / 3 * 10) / 10, da = ds.some(function (x) { return x.ten === g.ten; });
        return '<div class="qc-gy-o"><div class="qc-ice" title="Tác động, Chắc chắn, Dễ làm (thang 10)">' + (diem || "–") + "</div><div><b>" + esc(g.ten || "") + "</b><p>" + esc(g.gia_thuyet || "") + "</p><small>Làm: " + esc(g.lam || "") + " · Đo: " + esc(g.chi_so || "") + (g.muc_tieu ? " · Mục tiêu: " + esc(g.muc_tieu) : "") + "</small></div>" +
          '<button class="ai-nho' + (da ? " bat" : "") + '" data-c45="qc-tn-them:' + i + '"' + (da || !sua ? " disabled" : "") + ">" + (da ? "✓ Đã thêm" : "＋ Thêm vào bảng") + "</button></div>";
      }).join("") + "</div>" + (tn().gy.loi_khuyen ? '<p class="goi-y">' + esc(tn().gy.loi_khuyen) + "</p>" : "");
    }
    h += '<div class="qc-tu-them"><input id="qc-tn-moi" placeholder="Hoặc tự ghi một thử nghiệm, ví dụ: tặng kèm túi vải cho đơn từ 2 áo"' + dis + '><button class="ai-nho" data-c45="qc-tn-tay"' + dis + ">Thêm</button></div>";
    h += '<div class="qc-cot">' + COT.map(function (c) {
      var o = ds.filter(function (x) { return (x.tt || "y") === c[0]; });
      return '<div class="qc-cot-o"><h4>' + c[1] + " <small>" + o.length + "</small></h4>" + (o.length ? o.map(function (x) { return veThe(x, sua); }).join("") : '<p class="goi-y">Trống</p>') + "</div>";
    }).join("") + "</div>";
    return h + "</div>";
  }
  function veThe(x, sua) {
    var dis = sua ? "" : " disabled", tt = x.tt || "y";
    var h = '<div class="qc-tn-the ' + (x.kq || "") + '"><b>' + esc(x.ten || "") + "</b>" + (x.lam ? "<small>Làm: " + esc(x.lam) + "</small>" : "") + (x.chi_so ? "<small>Đo: " + esc(x.chi_so) + "</small>" : "");
    if (tt === "xong") h += '<div class="qc-kq"><button class="ai-nho' + (x.kq === "thang" ? " bat" : "") + '" data-c45="qc-tn-kq:' + x.id + ':thang"' + dis + '>🏆 Thắng</button><button class="ai-nho' + (x.kq === "thua" ? " bat" : "") + '" data-c45="qc-tn-kq:' + x.id + ':thua"' + dis + ">✗ Không hiệu quả</button></div>" +
      '<input data-qc-tn-ghi="' + x.id + '" value="' + esc(x.ghi || "") + '" placeholder="Kết quả đo được, ví dụ: tỷ lệ chốt 18% lên 24%"' + dis + ">";
    h += '<div class="qc-tn-nut">' + (tt !== "y" ? '<button class="ai-nho" data-c45="qc-tn-tt:' + x.id + ':' + (tt === "xong" ? "dang" : "y") + '"' + dis + ">←</button>" : "") +
      (tt !== "xong" ? '<button class="ai-nho" data-c45="qc-tn-tt:' + x.id + ':' + (tt === "y" ? "dang" : "xong") + '"' + dis + ">" + (tt === "y" ? "Bắt đầu làm →" : "Đã có kết quả →") + "</button>" : "") +
      '<button class="ai-nho" data-c45="qc-tn-xoa:' + x.id + '"' + dis + ">Xóa</button></div>";
    return h + "</div>";
  }
  function veC12(sua) { return veBacSi() + veTienDo() + veThuNghiem(sua); }

  // ------------------------------------------------------------------ việc bấm
  function viec(v, nut) {
    if (v.indexOf("qc-") !== 0) return false;
    var a = v.split(":");
    if (a[0] === "qc-ss") { luuQC(function (b) { b.ss = b.ss || {}; b.ss[a[1]] = !b.ss[a[1]]; }); H.veBai(); return true; }
    if (a[0] === "qc-ss-xong") { luuQC(function (b) { b.ss_xong = H.bayGio(); }); H.veBai(); return true; }
    if (a[0] === "qc-f") { var gt = a.slice(2).join(":"); luuQC(function (b) { b["f_" + a[1]] = gt; }); H.veBai(); return true; }
    if (a[0] === "qc-test") { luuQC(function (b) { (b.mau || []).forEach(function (m) { if (m.id === a[1]) m.test = !m.test; }); }); H.veBai(); return true; }
    if (a[0] === "qc-xoa") { luuQC(function (b) { b.mau = (b.mau || []).filter(function (m) { return m.id !== a[1]; }); if (b.test) delete b.test[a[1]]; }); H.veBai(); return true; }
    if (a[0] === "qc-ai-mau") { aiMau(); return true; }
    if (a[0] === "qc-ai-soi") { aiSoi(); return true; }
    if (a[0] === "qc-ai-tn") { aiTN(); return true; }
    if (a[0] === "qc-tn-them") { var g = ((tn().gy || {}).ds || [])[+a[1]]; if (g) luuTN(function (b) { b.ds = b.ds || []; b.ds.push({ id: id(), ten: g.ten, lam: g.lam, chi_so: g.chi_so, muc_tieu: g.muc_tieu, tt: "y" }); }); H.veBai(); return true; }
    if (a[0] === "qc-tn-tay") { var el = document.getElementById("qc-tn-moi"), t = el && el.value.trim(); if (!t) { H.toast("Ghi thử nghiệm trước đã.", true); return true; } luuTN(function (b) { b.ds = b.ds || []; b.ds.push({ id: id(), ten: t.slice(0, 200), tt: "y" }); }); H.veBai(); return true; }
    if (a[0] === "qc-tn-tt") { luuTN(function (b) { (b.ds || []).forEach(function (x) { if (x.id === a[1]) x.tt = a[2]; }); }); H.veBai(); return true; }
    if (a[0] === "qc-tn-kq") { luuTN(function (b) { (b.ds || []).forEach(function (x) { if (x.id === a[1]) x.kq = x.kq === a[2] ? "" : a[2]; }); }); H.veBai(); return true; }
    if (a[0] === "qc-tn-xoa") { luuTN(function (b) { b.ds = (b.ds || []).filter(function (x) { return x.id !== a[1]; }); }); H.veBai(); return true; }
    return true;
  }
  // ô nhập số (bảng test) và ghi kết quả thử nghiệm: lưu khi rời ô, vẽ lại để máy phán
  document.addEventListener("change", function (e) {
    var el = e.target; if (!H) return;
    if (el.dataset && el.dataset.qcSo) { var p = el.dataset.qcSo.split(":"), val = el.value.trim(); luuQC(function (b) { b.test = b.test || {}; b.test[p[0]] = b.test[p[0]] || {}; b.test[p[0]][p[1]] = val; }); H.veBai(); }
    if (el.dataset && el.dataset.qcTnGhi) { var i2 = el.dataset.qcTnGhi, v2 = el.value.trim(); luuTN(function (b) { (b.ds || []).forEach(function (x) { if (x.id === i2) x.ghi = v2.slice(0, 300); }); }); }
  });
  function aiMau() {
    var b = qc(), goc = b.f_goc || "noi_dau", tep = b.f_tep || "", dang = b.f_dang || "video";
    var du = "GÓC ĐÁNH: " + (GOC_TEN[goc] || goc) + " (" + (GOC.filter(function (g) { return g[0] === goc; })[0] || [])[2] + ")\nTỆP KHÁCH: " + (tep || "tệp chính trong hồ sơ") + "\nDẠNG: " + (dang === "anh" ? "ảnh hoặc carousel" : "video ngắn 15 đến 30 giây") +
      "\nMẪU ĐÃ CÓ (đừng lặp lại hook): " + mauDS().map(function (m) { return m.hook; }).filter(Boolean).slice(-8).join(" | ");
    DANG.qc = "mau"; H.veBai();
    H.hoi("qc_mau", du, "", 9).then(function (j) {
      DANG.qc = "";
      if (!j.ok || !j.ket_qua) { H.toast(j.error || "AI chưa viết được, thử lại.", true); H.veBai(); return; }
      var moi = (j.ket_qua.mau || []).map(function (m) { return Object.assign({}, m, { id: id(), goc: goc, tep: tep, dang: dang }); });
      luuQC(function (x) { x.mau = (x.mau || []).concat(moi).slice(-15); });
      H.toast("AI đã viết " + moi.length + " mẫu. Chọn mẫu để test."); H.veBai();
    }, function () { DANG.qc = ""; H.toast("Mất kết nối.", true); H.veBai(); });
  }
  function aiSoi() {
    var b = qc(), o = H.tinh(), T = TC();
    var du = "MỨC CHI PHÍ TỐI ĐA 1 ĐƠN: " + (o && o.cpa_hoa_von ? T.hienTien(o.cpa_hoa_von) : "chưa có") + "\nCÁC MẪU ĐANG TEST (số cộng dồn):\n" + mauTest().map(function (m) {
      var s = (b.test || {})[m.id] || {}, p = phan(s.chi, s.don);
      return "- Mẫu \"" + (m.hook || m.tieu_de || "") + "\" (góc " + (GOC_TEN[m.goc] || m.goc) + ", tệp " + (m.tep || "chung") + "): đã chi " + (s.chi || 0) + ", " + (s.don || 0) + " đơn" + (p ? ", máy phán: " + p.t : "");
    }).join("\n");
    DANG.qc = "soi"; H.veBai();
    H.hoi("qc_soi", du, "", 9).then(function (j) {
      DANG.qc = "";
      if (!j.ok || !j.ket_qua) { H.toast(j.error || "AI chưa xem được, thử lại.", true); H.veBai(); return; }
      luuQC(function (x) { x.soi = Object.assign({}, j.ket_qua, { luc: H.bayGio() }); }); H.veBai();
    }, function () { DANG.qc = ""; H.toast("Mất kết nối.", true); H.veBai(); });
  }
  function aiTN() {
    var b = bacSi(), T = TC(), ds = H.dsTuan().slice(-6);
    var du = "SỐ CÁC TUẦN (thực / kế hoạch):\n" + ds.map(function (t) { var k = t.kh || {}; return "- Tuần " + t.tu + ": khách hỏi " + (t.khach || "?") + "/" + Math.round(k.khach || 0) + ", đơn " + (t.don || "?") + "/" + Math.round(k.don || 0) + ", doanh thu " + (t.dt || "?") + "/" + T.hienTien(k.dt || 0) + ", quảng cáo " + (t.qc || "?"); }).join("\n") +
      (b && b.nghen ? "\nKHÂU NGHẼN NHẤT TUẦN GẦN NHẤT: " + BUOC.filter(function (x) { return x[0] === b.nghen.k; })[0][1] + " (" + nhanP(b.nghen.k, b.nghen) + ")" : "") +
      "\nTHỬ NGHIỆM ĐÃ LÀM: " + (tnDS().map(function (x) { return x.ten + (x.kq ? " (" + (x.kq === "thang" ? "thắng" : "không hiệu quả") + ")" : ""); }).join("; ") || "chưa có");
    DANG.tn = "1"; H.veBai();
    H.hoi("qc_toi_uu", du, "", 11).then(function (j) {
      DANG.tn = "";
      if (!j.ok || !j.ket_qua) { H.toast(j.error || "AI chưa gợi ý được, thử lại.", true); H.veBai(); return; }
      luuTN(function (x) { x.gy = Object.assign({}, j.ket_qua, { luc: H.bayGio() }); }); H.veBai();
    }, function () { DANG.tn = ""; H.toast("Mất kết nối.", true); H.veBai(); });
  }

  // ------------------------------------------------------------------ cho hồ sơ AI, phần xong, xuất file
  function tomTat() {
    var ra = [], b = qc(), t = mauTest();
    if (t.length) ra.push("MẪU QUẢNG CÁO ĐANG TEST (chặng 11): " + t.map(function (m) { var s = (b.test || {})[m.id] || {}, p = phan(s.chi, s.don); return "\"" + (m.hook || m.tieu_de || "") + "\" (" + (GOC_TEN[m.goc] || "") + (s.chi ? ", chi " + s.chi + ", " + (s.don || 0) + " đơn" : "") + (p ? ", " + p.t : "") + ")"; }).join("; "));
    var x = tnDS(); if (x.length) ra.push("THỬ NGHIỆM TỐI ƯU (chặng 12): " + x.map(function (y) { return y.ten + " [" + ({ y: "ý tưởng", dang: "đang làm", xong: "có kết quả" }[y.tt || "y"]) + (y.kq ? ", " + (y.kq === "thang" ? "thắng" : "không hiệu quả") : "") + (y.ghi ? ": " + y.ghi : "") + "]"; }).join("; "));
    return ra.join("\n");
  }
  function md() {
    var s = "", t = mauTest(), x = tnDS();
    if (mauDS().length) s += "\n\n## Mẫu quảng cáo\n\n" + mauDS().map(function (m) { return "- " + (m.test ? "[test] " : "") + (GOC_TEN[m.goc] || "") + ": " + (m.hook || "") + (m.noi_dung ? "\n  " + m.noi_dung.replace(/\n/g, "\n  ") : ""); }).join("\n");
    if (t.length) s += "\n\n## Nhật ký test\n\n" + t.map(function (m) { var v = (qc().test || {})[m.id] || {}, p = phan(v.chi, v.don); return "- " + (m.hook || m.tieu_de) + ": chi " + (v.chi || 0) + ", " + (v.don || 0) + " đơn" + (p ? ", " + p.t : ""); }).join("\n");
    if (x.length) s += "\n\n## Thử nghiệm tối ưu\n\n" + x.map(function (y) { return "- " + y.ten + " (" + (y.tt || "y") + (y.kq ? ", " + y.kq : "") + ")" + (y.ghi ? ": " + y.ghi : ""); }).join("\n");
    return s;
  }
  window.CoachQC = { gan: gan, viec: viec, veSanSang: veSanSang, veC11: veC11, veC12: veC12, tomTat: tomTat, md: md, phan: phan,
    xongSS: ssXong, xongMau: function () { return mauTest().length >= 3; }, xongTest: coSoTest,
    xongTN: function () { return tnDS().some(function (x) { return x.tt === "dang" || x.tt === "xong"; }); } };
})();
