/* tisa-nv-che.js - giao diện chính khi NHÂN VIÊN đăng nhập (server/tisa_phan_quyen.py chèn window.TISA_NV và tệp này).
 * - Thanh bên chỉ còn trang admin cấp (console.js lọc theo window.TISA_NV.trang).
 * - Giấu khung hội thoại với AI và cây Kho ghi chú: hai thứ đó là của chủ (máy chủ cũng chặn).
 * - Dải trên cùng: tên nhân viên, nút Hỏi đáp (trang /nv/), Đăng xuất.
 * - Máy chủ trả 403 kèm nv_chan thì báo một dòng dễ hiểu thay vì lỗi kỹ thuật.
 */
(function () {
  "use strict";
  var NV = window.TISA_NV;
  if (!NV) return;
  // V4.22: tài khoản Nâng cao dùng giao diện như admin, không mang các luật giấu của tài khoản hạn chế (lớp tisa-nv).
  document.documentElement.classList.add(NV.nang_cao ? "tisa-nv-nc" : "tisa-nv");
  // Nhóm Hệ thống mở bằng nút dưới đáy thanh bên: chỉ hiện nút khi admin cấp một trang trong nhóm đó (Link chia sẻ).
  if ((NV.trang || []).indexOf("share") >= 0) document.documentElement.classList.add("tnv-he-thong");

  var daBao = {};
  function bao(chu) {
    if (!chu || daBao[chu] && Date.now() - daBao[chu] < 8000) return;
    daBao[chu] = Date.now();
    var el = document.getElementById("tisaNvBao");
    if (!el) {
      el = document.createElement("div");
      el.id = "tisaNvBao";
      el.className = "tnv-bao";
      document.body.appendChild(el);
    }
    el.textContent = chu;
    el.classList.add("hien");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove("hien"); }, 5000);
  }
  window.TISANvChe = { bao: bao };

  // 403 của cổng phân quyền: báo lý do. Chỉ báo với thao tác người bấm (không phải GET nền lúc mở trang).
  var goc = window.fetch;
  window.fetch = function (url, opt) {
    return goc.apply(this, arguments).then(function (r) {
      try {
        var m = String((opt && opt.method) || (url && url.method) || "GET").toUpperCase();
        if (r.status === 403 && m !== "GET") {
          r.clone().json().then(function (d) { if (d && d.nv_chan) bao(d.error); }).catch(function () {});
        }
      } catch (e) {}
      return r;
    });
  };

  function dangXuat() {
    goc("/nv/api/dang-xuat", { method: "POST", credentials: "same-origin" }).finally(function () { location.href = "/nv/"; });
  }

  // V4.21: dải tên nhân viên nằm ở chân thanh menu (trên nút Hệ thống) để không đè ô nhập của khung hỏi đáp.
  // Chưa có thanh menu (trang lạ) thì nổi ở giữa đáy như cũ.
  var lanCho = 0;
  function dai() {
    if (document.getElementById("tisaNvDai")) return;
    var chan = document.querySelector(".rail .tisa-chan");
    if (!chan && lanCho++ < 40) { setTimeout(dai, 150); return; }
    var d = document.createElement("div");
    d.id = "tisaNvDai";
    d.className = "tnv-dai" + (chan ? " trong-rail" : "");
    var ten = document.createElement("span");
    ten.className = "tnv-ten";
    ten.textContent = (chan ? "" : "Tài khoản nhân viên: ") + (NV.ten || "");
    ten.title = "Tài khoản nhân viên: " + (NV.ten || "");
    d.appendChild(ten);
    var phai = document.createElement("span");
    phai.className = "tnv-nut";
    var coHoi = (NV.trang || []).some(function (t) { return t === "chat" || t === "workspace"; });
    if (NV.hoi_dap && !coHoi) {
      var h = document.createElement("a");
      h.href = "/nv/";
      h.textContent = "Hỏi đáp";
      phai.appendChild(h);
    }
    var x = document.createElement("button");
    x.type = "button";
    x.textContent = "Đăng xuất";
    x.onclick = dangXuat;
    phai.appendChild(x);
    d.appendChild(phai);
    if (chan) chan.insertBefore(d, chan.firstChild); else document.body.appendChild(d);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", dai);
  else dai();
})();
