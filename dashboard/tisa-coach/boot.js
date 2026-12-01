/* TISA BOT Coach 1:1 | Bảng sơ đồ: khởi động trang. Chạy sau board-core.js, board-sync.js và mm.js.
   Lấy từ Bảng chung Coach 1:1 của hocvientisa.com, đổi chữ và bảng mẫu theo cách học của TISA BOT:
   mục tiêu lớn ở gốc, chia xuống mục tiêu phụ, rồi ráp các hệ thống (đa kênh, leadpage, CRM) nối bằng mũi tên. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var CFG = window.COACH_BOARD || {}, B = window.TisaBoard;
  var root = $("view-mindmap"), booted = false, initialRO = false;
  var LABEL = { loading: "Đang tải…", saved: "Đã lưu lên máy trung tâm", saving: "Đang lưu…", offline: "Mất kết nối, sẽ tự lưu khi có mạng", error: "Chưa lưu được, đang thử lại", auth: "Hết phiên đăng nhập, hãy tải lại trang", readonly: "Chỉ xem" };
  if (CFG.admin) LABEL.saved = "Đã lưu";

  function show(kind, title, msg, btn) {
    var s = $("bd-state"); s.hidden = false;
    $("bd-spin").hidden = kind !== "loading";
    $("bd-st-t").textContent = title; $("bd-st-p").textContent = msg || "";
    var b = $("bd-st-btn"); b.hidden = !btn; if (btn) { b.textContent = btn.text; b.onclick = btn.fn; }
  }
  function backTo() { location.href = "/tisa-coach/"; }
  var back = $("bd-back");
  var NHUNG = window.top !== window; // mở trong tab "Sơ đồ" của trang lộ trình: trang ngoài đã có nút quay lại, đăng xuất
  if (CFG.admin && !NHUNG) { back.hidden = false; $("bd-back-t").textContent = "Danh sách học viên"; }
  back.addEventListener("click", function (e) { e.preventDefault(); if (B.info().dirty) B.flush().then(backTo, backTo); else backTo(); });
  var nguoi = CFG.nguoi || {};
  if (nguoi.loai === "phu" && !NHUNG) {
    var out = $("bd-out"); out.hidden = false;
    out.querySelector("span").textContent = nguoi.ten || "Đăng xuất";
    out.addEventListener("click", function () {
      if (!confirm("Đăng xuất khỏi Coach 1:1?")) return;
      B.flush().then(function () { return fetch("/tisa-coach/dang-xuat", { method: "POST", credentials: "same-origin" }); }).then(function () { location.href = "/tisa-coach/dang-nhap"; });
    });
  }

  B.onState(function (s) { var el = $("bd-st"); el.dataset.s = s; el.querySelector("span").textContent = LABEL[s] || ""; if (booted && s === "readonly" && !initialRO) wentReadOnly(); });
  B.onPeer(function (on) {
    var el = $("bd-peer"); el.hidden = !on;
    var who = B.info().role === "admin" ? "Học viên" : "Thầy";
    el.querySelector("span").textContent = who + " đang mở bảng";
  });
  function wentReadOnly() {
    $("bd-ro").hidden = false;
    if (window.TisaUI) window.TisaUI.toast("Chương trình đã kết thúc, bảng chuyển sang chỉ xem.", "info", 4500);
    setTimeout(function () { location.reload(); }, 3500);
  }

  /* Bảng mới: một sơ đồ mẫu theo đúng hướng học: mục tiêu tài chính → doanh thu → sản phẩm, chi phí → hệ thống. */
  function seed(name) {
    var id = "coach", rid = "r0", t = Date.now(), nodes = {}, k = 0;
    function add(pid, txt, extra) { var nid = "c" + (++k); var n = { id: nid, t: txt, ch: [] }; if (extra) for (var x in extra) n[x] = extra[x]; nodes[nid] = n; nodes[pid].ch.push(nid); return nid; }
    nodes[rid] = { id: rid, t: "MỤC TIÊU TÀI CHÍNH: ... / 1 THÁNG (LỢI NHUẬN)", ch: [], ic: "🎯",
      note: "Bắt đầu từ đây: ghi con số lợi nhuận anh/chị muốn mỗi tháng. Bấm vào từng ô rồi mở Hỏi AI để AI giúp chia nhỏ và tính số." };
    var dt = add(rid, "DOANH THU CẦN ĐẠT: ... (TỶ SUẤT LỢI NHUẬN ...%)", { col: "#E2A81C", sd: "r" });
    var sp = add(dt, "NHỮNG SẢN PHẨM");
    add(sp, "1. Sản phẩm: ... giá ...");
    add(sp, "2. Sản phẩm: ... giá ...");
    var bn = add(dt, "BÁN BAO NHIÊU SẢN PHẨM / THÁNG");
    add(bn, "TIẾP CẬN BAO NHIÊU KHÁCH ĐỂ BÁN ĐƯỢC");
    var cp = add(rid, "CÁCH TÍNH CHI PHÍ TRÊN 1 SẢN PHẨM", { col: "#EF5B5B", sd: "r" });
    add(cp, "GIÁ VỐN: ...");
    add(cp, "CHI PHÍ CỐ ĐỊNH (điện nước, nhân viên, đóng gói): ...");
    add(cp, "CHI PHÍ QC TỐI ĐA: ...");
    add(cp, "GIÁ BÁN: ...");
    add(cp, "LỢI NHUẬN 1 SẢN PHẨM = GIÁ BÁN - TỔNG CHI PHÍ");
    var dk = add(rid, "XÂY DỰNG ĐA KÊNH", { col: "#E2A81C", sd: "l" });
    add(dk, "FACEBOOK: cá nhân + fanpage + group");
    add(dk, "TIKTOK");
    add(dk, "YOUTUBE");
    add(dk, "ZALO");
    var lp = add(rid, "LEADPAGE", { col: "#EF5B5B", sd: "l" });
    add(lp, "THU THẬP THÔNG TIN TỪ ĐA KÊNH");
    add(lp, "TẶNG QUÀ => THU DATA");
    var crm = add(rid, "CRM", { col: "#14A89A", sd: "l" });
    add(crm, "CHATBOX ZALO, MESSENGER, EMAIL, CALL");
    var gc = add(rid, "GHI CHÚ BUỔI COACH", { col: "#D946A8", sd: "r" });
    add(gc, "Ngày coach và việc đã chốt");
    add(gc, "Việc làm trước buổi sau");
    var doc = { v: 1, id: id, title: name ? "Mục tiêu của " + name : "Mục tiêu của tôi", layout: "radial", ln: "curve", look: "tidy", rootId: rid, nodes: nodes,
      strokes: [], rels: [{ id: "r1", a: dk, b: lp }, { id: "r2", a: lp, b: crm }], view: null, updated: t };
    window.TisaStore.set("mm_" + id, doc);
    window.TisaStore.set("mm_index", [{ id: id, title: doc.title, updated: t }]);
  }

  function boot() {
    var info = B.info(); initialRO = info.readOnly;
    var nm = info.student || CFG.ten || "";
    $("bd-title").firstChild.nodeValue = CFG.admin ? (nm ? "Bảng của " + nm : "Bảng của học viên") : (nm ? "Bảng của " + nm : "Bảng sơ đồ Coach 1:1");
    document.title = (CFG.admin ? "Bảng của " + (nm || "học viên") : "Coach 1:1") + " | TISA BOT";
    if (info.readOnly) {
      $("bd-ro").hidden = false; root.classList.add("mm-embed", "mm-embed-ro");
      if (info.banSao) $("bd-ro").textContent = "Chưa kết nối được máy trung tâm của thầy. Đang xem bản lưu gần nhất trên máy này (chỉ xem). Có mạng lại thì tải lại trang.";
    }
    if (!B.hasDocs()) {
      if (info.readOnly) { show("info", "Bảng chưa có nội dung", info.banSao ? "Máy trung tâm chưa kết nối và máy này chưa có bản lưu." : "Chương trình đã kết thúc và bảng chưa có sơ đồ nào để xem."); return; }
      seed(CFG.admin ? nm : "");
    }
    $("bd-state").hidden = true;
    try { if (info.readOnly) window.MindMapApp.initEmbed(root); else window.MindMapApp.init(root); }
    catch (e) { console.error(e); show("error", "Không mở được bảng", "Hãy tải lại trang. Nếu vẫn lỗi, nhắn cho thầy.", { text: "Tải lại", fn: function () { location.reload(); } }); return; }
    booted = true;
    if (window.CoachAI) window.CoachAI.start({ readOnly: info.readOnly });
    B.flush();
  }
  function fail(e) {
    var st = e && e.status;
    var pill = $("bd-st"); if (pill) pill.style.display = "none";
    if (st === 401) show("lock", "Cần đăng nhập", "Hãy đăng nhập lại rồi mở lại bảng.", { text: "Đăng nhập", fn: function () { location.href = "/tisa-coach/dang-nhap"; } });
    else if (st === 403) show("lock", "Chưa mở được bảng", (e && e.message) || "Tài khoản này chưa được mở bảng sơ đồ.", { text: "Thử lại", fn: start });
    else show("error", "Chưa tải được bảng", (e && e.message) || "Kiểm tra kết nối mạng rồi thử lại.", { text: "Thử lại", fn: start });
  }
  function start() { var pill = $("bd-st"); if (pill) pill.style.display = ""; show("loading", "Đang tải bảng…", ""); B.start().then(boot, fail); }
  start();
})();
