/* tisa-nv-khung.js - các trang chạy trong khung (bảng Đội Quân, Quảng cáo, Quản lý web, Coach) khi NHÂN VIÊN mở.
 * server/tisa_phan_quyen.py chèn window.TISA_NV, lớp mức quyền trên <html> (nv-<menu>-xem|dung|cai) và tệp này.
 * - Giấu phần chỉ admin dùng và nút cần mức cao hơn mức được cấp. Máy chủ vẫn là chỗ chặn thật; giấu để khỏi bấm nhầm.
 * - Máy chủ trả 403 kèm nv_chan thì hiện một dòng báo dễ hiểu thay vì im lặng.
 */
(function () {
  "use strict";
  var NV = window.TISA_NV;
  if (!NV) return;
  var p = location.pathname;
  var lop = document.documentElement.classList;
  function co(m, muc) { return lop.contains("nv-" + m + "-" + muc); }

  // css: luôn giấu; chu: giấu nút/đường link có đúng chữ này (trang tự dựng lại nên dò lại mỗi khi trang đổi)
  var css = [], chu = [];
  if (p.indexOf("/doiquanagent") === 0) {
    // Bảng Đội Quân. Cài đặt đội, nối công cụ, tạo phòng ban luôn của admin. V4.21: Giao dự án mức Dùng được giao việc mới,
    // mức Cài đặt được duyệt, giao lại.
    css.push('a[href^="#cai-dat"]', 'a[href="#doi-ngu/ket-noi"]');
    chu.push(/^Tạo phòng ban mới$/, /^Đổi tên, bật tắt/);
    if (!co("du_an", "dung")) chu.push(/^Giao việc/);
    if (!co("du_an", "cai")) { css.push(".nut-duyet"); chu.push(/^Duyệt$/, /^Giao lại/); }
  } else if (p.indexOf("/tisa-quang-cao") === 0) {
    // Kết nối tài khoản (mã API) và Hỏi AI / Nhờ AI làm (giao cho cộng sự Đội Quân) chỉ admin.
    css.push('[data-tab="tk"]', "#hoiGui", "#hoiTuDo", "[data-gy-lam]", "[data-gy]", "[data-pa-lam]", "[data-pa-ai]", "#tvNen");
    chu.push(/^Kết nối$/);
    if (!co("quang_cao", "cai")) { css.push("#lamMoi"); chu.push(/^Chọn tài khoản$/, /^Lấy 90 ngày$/, /^Đặt mục tiêu$/); }
  } else if (p.indexOf("/tisa-web") === 0) {
    // Web mẫu chạy trên máy (cài gói, Cloudflare, đăng nhập CRM), khoá nhận form, AI sửa web: chỉ admin.
    css.push("#mauKhoi", '[data-t="ket-noi"]', '[data-t="du-lieu"]', '[data-t="sua"]');
    if (!co("web", "cai")) css.push("#nutThem");
    if (!co("web", "dung")) { css.push("#nutKtTat"); chu.push(/^Kiểm tra$/); }
  } else if (p.indexOf("/tisa-coach") === 0) {
    chu.push(/^Kích hoạt/, /^Tắt Coach/, /Tài khoản phụ/);
  }

  if (css.length) {
    var st = document.createElement("style");
    st.textContent = css.join(",") + "{display:none!important}" +
      ".tnv-bao{position:fixed;left:50%;bottom:18px;transform:translateX(-50%) translateY(20px);opacity:0;z-index:2147483000;" +
      "background:#1f2937;color:#fff;padding:10px 16px;border-radius:10px;font:500 13.5px/1.4 system-ui,sans-serif;" +
      "max-width:min(92vw,520px);box-shadow:0 6px 24px rgba(0,0,0,.25);transition:.2s;pointer-events:none}" +
      ".tnv-bao.hien{opacity:1;transform:translateX(-50%)}";
    (document.head || document.documentElement).appendChild(st);
  }

  var hen = 0;
  function giau() {
    hen = 0;
    if (!chu.length) return;
    var ds = document.querySelectorAll("button, a, [role=tab]");
    for (var i = 0; i < ds.length; i++) {
      var t = (ds[i].textContent || "").replace(/\s+/g, " ").trim();
      for (var k = 0; k < chu.length; k++) {
        if (chu[k].test(t)) { ds[i].style.setProperty("display", "none", "important"); break; }
      }
    }
  }
  function canh() {
    giau();
    new MutationObserver(function () { if (!hen) hen = setTimeout(giau, 120); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", canh); else canh();

  var daBao = {};
  function bao(c) {
    if (!c || daBao[c] && Date.now() - daBao[c] < 8000) return;
    daBao[c] = Date.now();
    var el = document.getElementById("tisaNvBao");
    if (!el) { el = document.createElement("div"); el.id = "tisaNvBao"; el.className = "tnv-bao"; document.body.appendChild(el); }
    el.textContent = c;
    el.classList.add("hien");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("hien"); }, 5000);
  }
  var goc = window.fetch;
  window.fetch = function (url, opt) {
    return goc.apply(this, arguments).then(function (r) {
      try {
        var m = String((opt && opt.method) || (url && url.method) || "GET").toUpperCase();
        if (r.status === 403 && m !== "GET") r.clone().json().then(function (d) { if (d && d.nv_chan) bao(d.error); }).catch(function () {});
      } catch (e) { /* bỏ qua */ }
      return r;
    });
  };
})();
