/* Coach 1:1 (V3.85): thẻ trong Cài đặt để nhập mã kích hoạt, và cờ hiện/ẩn mục "Coach 1:1" trên thanh bên trái.
   - Chưa kích hoạt: ô dán mã (mã quản trị thì máy này thành máy trung tâm, tài khoản quản trị tieusang;
     mã học viên HV-XXXX-XXXX-XXXX kèm địa chỉ máy trung tâm thì máy này là tài khoản chủ của học viên).
   - Máy học viên: tạo tài khoản phụ cho nhân viên cùng học (đăng nhập ở /tisa-coach/dang-nhap, chỉ thấy Coach 1:1). */
(function () {
  "use strict";
  var KEY = "tisa-coach-on";
  try { window.TISA_COACH_ON = localStorage.getItem(KEY) === "1"; } catch (e) { window.TISA_COACH_ON = false; }
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var toast = function (m, k) {
    var o = document.getElementById("ccToast"); if (o) o.remove();
    var n = document.createElement("div"); n.id = "ccToast"; n.className = "mp-toast"; n.setAttribute("role", k === "error" ? "alert" : "status");
    if (k === "error") n.style.background = "var(--danger, #b42318)";
    n.textContent = String(m || ""); document.body.appendChild(n); setTimeout(function () { n.remove(); }, k === "error" ? 5500 : 3000);
  };

  function datCo(on) {
    on = !!on;
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) { /* bỏ qua */ }
    if (window.TISA_COACH_ON === on) return;
    window.TISA_COACH_ON = on;
    try { var nav = window.Alpine && Alpine.store("nav"); if (nav) nav.i18nTick = (nav.i18nTick || 0) + 1; } catch (e) { /* bỏ qua */ }
  }
  function api(path, body) {
    return fetch("/tisa-coach/api/" + path, body === undefined ? { credentials: "same-origin", cache: "no-store" } :
      { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "Lỗi máy (" + r.status + ")" }; }); });
  }
  function moTrang() { if (window.TISADoiQuan) window.TISADoiQuan.moTrang("/tisa-coach/", "dq-coach"); else window.open("/tisa-coach/", "_blank"); }

  function kiemTra() { return api("trang-thai").then(function (j) { if (j && j.ok) datCo(j.kich_hoat); return j; }).catch(function () { return null; }); }

  var CSS = ".cc-box{display:flex;flex-direction:column;gap:10px}.cc-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.cc-ok{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#1f9d55}" +
    ".cc-ok i{width:8px;height:8px;border-radius:50%;background:currentColor}.cc-muted{color:var(--text-dim,#888);font-size:12.5px;line-height:1.5}.cc-phu{display:flex;flex-direction:column;gap:6px;margin-top:4px}" +
    ".cc-phu-it{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border,#e5e5e5);border-radius:10px}.cc-phu-it b{flex:1 1 140px}" +
    ".cc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.cc-link{font-family:ui-monospace,Menlo,monospace;font-size:12.5px;word-break:break-all;background:var(--bg-2,#f6f6f8);padding:6px 9px;border-radius:8px}";

  function ve(host) {
    if (!host) return;
    if (!document.getElementById("ccCss")) { var st = document.createElement("style"); st.id = "ccCss"; st.textContent = CSS; document.head.appendChild(st); }
    host.innerHTML = '<div class="settings-card"><div class="cc-muted">Đang kiểm tra…</div></div>';
    kiemTra().then(function (j) {
      if (!host.isConnected) return;
      if (!j || !j.ok) { host.innerHTML = '<div class="settings-card"><div class="cc-muted">' + esc((j && j.error) || "Chưa đọc được trạng thái Coach 1:1.") + "</div></div>"; return; }
      if (!j.kich_hoat) return veNhapMa(host);
      if (j.vai === "trung_tam") return veTrungTam(host, j);
      if (j.vai === "quan_tri_phu") return veQuanTriPhu(host, j);
      return veHocVien(host, j);
    });
  }

  function veNhapMa(host) {
    host.innerHTML = '<div class="settings-card cc-box">' +
      '<p class="cc-muted">Coach 1:1 là bảng sơ đồ tư duy học theo mục tiêu: từ mục tiêu lớn chia xuống mục tiêu phụ, ráp các hệ thống vào, ô nào cũng hỏi AI được và có ghi chú. ' +
      "Dán đoạn thầy gửi (mã <b>HV-XXXX-XXXX-XXXX</b> kèm địa chỉ máy trung tâm) rồi bấm Kích hoạt. Mục <b>Coach 1:1</b> sẽ hiện ở thanh bên trái.</p>" +
      '<p class="cc-muted"><b>Thầy dùng thêm máy thứ 2?</b> Dán mã quản trị và điền địa chỉ máy trung tâm ở ô dưới: máy này quản lý chung danh sách học viên với máy trung tâm. Để trống địa chỉ thì máy này thành máy trung tâm mới (danh sách học viên riêng).</p>' +
      '<textarea class="js-input" id="ccMa" rows="3" placeholder="Dán mã kích hoạt và địa chỉ máy trung tâm vào đây" spellcheck="false" autocomplete="off"></textarea>' +
      '<input class="js-input" id="ccMc" placeholder="Địa chỉ máy trung tâm (tự điền nếu đã dán ở trên), ví dụ https://..." autocomplete="off">' +
      '<div class="cc-row"><button class="gcard-btn" id="ccKh">Kích hoạt</button><span class="cc-muted" id="ccMsg"></span></div></div>';
    var ma = host.querySelector("#ccMa"), mc = host.querySelector("#ccMc");
    ma.addEventListener("input", function () { var m = ma.value.match(/https?:\/\/[^\s,;]+/); if (m && !mc.value) mc.value = m[0]; });
    host.querySelector("#ccKh").onclick = function () {
      var b = this, msg = host.querySelector("#ccMsg");
      if (!ma.value.trim()) { ma.focus(); return; }
      b.disabled = true; msg.textContent = "Đang kiểm tra mã…";
      api("kich-hoat", { ma: ma.value, may_chu: mc.value.trim() }).then(function (j) {
        b.disabled = false;
        if (!j.ok) { msg.textContent = ""; toast(j.error || "Không kích hoạt được.", "error"); return; }
        datCo(true); toast(j.thong_bao || "Đã kích hoạt Coach 1:1."); ve(host);
      }).catch(function () { b.disabled = false; msg.textContent = ""; toast("Mất kết nối.", "error"); });
    };
  }

  function nutTat(host) {
    var b = host.querySelector("#ccTat"); if (!b) return;
    b.onclick = function () {
      if (!confirm("Tắt Coach 1:1 trên máy này? Mục Coach 1:1 sẽ ẩn khỏi thanh bên. Dữ liệu vẫn giữ, nhập lại mã là dùng tiếp.")) return;
      api("tat", {}).then(function (j) { if (!j.ok) return toast(j.error, "error"); datCo(false); toast(j.thong_bao); ve(host); });
    };
  }

  function veTrungTam(host, j) {
    host.innerHTML = '<div class="settings-card cc-box">' +
      '<div class="cc-ok"><i></i>Máy trung tâm · tài khoản quản trị ' + esc(j.quan_tri || "tieusang") + "</div>" +
      '<div class="cc-muted">' + (j.so_hv || 0) + " học viên. Tạo học viên và cấp mã trong trang Coach 1:1. " + (j.dia_chi ? "Địa chỉ gửi học viên: <b>" + esc(j.dia_chi) + "</b>." : "<b>Chưa lưu địa chỉ máy trung tâm</b>, điền trong trang Coach 1:1.") + "</div>" +
      '<div class="cc-row"><button class="gcard-btn" id="ccMo">Mở trang quản lý học viên</button><button class="gcard-btn ghost" id="ccTat">Tắt Coach 1:1</button></div></div>';
    host.querySelector("#ccMo").onclick = moTrang; nutTat(host);
  }

  function veQuanTriPhu(host, j) {
    host.innerHTML = '<div class="settings-card cc-box">' +
      '<div class="cc-ok"><i></i>Máy quản trị thứ 2 · tài khoản ' + esc(j.quan_tri || "tieusang") + "</div>" +
      '<div class="cc-muted">Dùng chung học viên, duyệt chặng, buổi coach với máy trung tâm <b>' + esc(j.may_chu || "") + "</b>. Dữ liệu chỉ lưu ở máy trung tâm; AI (trợ lý, báo cáo) chạy trên máy này.</div>" +
      '<div class="cc-row"><button class="gcard-btn" id="ccMo">Mở trang quản lý học viên</button><button class="gcard-btn ghost" id="ccTat">Tắt Coach 1:1 trên máy này</button></div></div>';
    host.querySelector("#ccMo").onclick = moTrang; nutTat(host);
  }

  function veHocVien(host, j) {
    var link = location.origin + "/tisa-coach/dang-nhap";
    var phu = j.phu || [];
    host.innerHTML = '<div class="settings-card cc-box">' +
      '<div class="cc-ok"><i></i>Đã kích hoạt · tài khoản chủ: ' + esc(j.hv_ten || "học viên") + "</div>" +
      '<div class="cc-muted">Bảng sơ đồ đồng bộ với máy trung tâm của thầy: ' + esc(j.may_chu || "") + "</div>" +
      '<div class="cc-row"><button class="gcard-btn" id="ccMo">Mở Coach 1:1</button><button class="gcard-btn ghost" id="ccTat">Tắt Coach 1:1</button></div>' +
      '<div style="margin-top:6px"><b>Tài khoản phụ</b> <span class="cc-muted">(nhân viên cùng học: chỉ vào được Coach 1:1, dùng chung AI của máy này)</span></div>' +
      '<div class="cc-phu">' + (phu.length ? phu.map(function (p) {
        return '<div class="cc-phu-it" data-id="' + p.id + '"><b>' + esc(p.ten || p.dn) + ' <span class="cc-muted">@' + esc(p.dn) + "</span>" + (p.khoa ? ' <span class="cc-muted">(đang khóa)</span>' : "") + "</b>" +
          '<button class="gcard-btn ghost" data-a="mk">Đổi mật khẩu</button><button class="gcard-btn ghost" data-a="khoa">' + (p.khoa ? "Mở khóa" : "Khóa") + '</button><button class="gcard-btn ghost" data-a="xoa">Xóa</button></div>';
      }).join("") : '<div class="cc-muted">Chưa có tài khoản phụ.</div>') + "</div>" +
      '<div class="cc-grid"><input class="js-input" id="ccTen" placeholder="Tên hiển thị" maxlength="60"><input class="js-input" id="ccDn" placeholder="Tên đăng nhập (không dấu)" maxlength="30" autocapitalize="none" spellcheck="false">' +
      '<input class="js-input" id="ccMk" type="password" placeholder="Mật khẩu (ít nhất 6 ký tự)" autocomplete="new-password"><button class="gcard-btn" id="ccThem">Thêm tài khoản phụ</button></div>' +
      '<div class="cc-muted">Gửi nhân viên link đăng nhập: <div class="cc-link">' + esc(link) + "</div>Máy này cần mở được từ ngoài (tên miền hoặc cùng mạng) thì nhân viên mới vào được.</div></div>";
    host.querySelector("#ccMo").onclick = moTrang; nutTat(host);
    host.querySelector("#ccThem").onclick = function () {
      var b = this; b.disabled = true;
      api("phu", { ten: host.querySelector("#ccTen").value, dn: host.querySelector("#ccDn").value, mk: host.querySelector("#ccMk").value }).then(function (r) {
        b.disabled = false; if (!r.ok) return toast(r.error, "error"); toast("Đã tạo tài khoản phụ " + r.phu.dn + "."); ve(host);
      }).catch(function () { b.disabled = false; toast("Mất kết nối.", "error"); });
    };
    host.querySelectorAll(".cc-phu-it button").forEach(function (b) {
      b.onclick = function () {
        var it = b.closest(".cc-phu-it"), id = it.dataset.id, a = b.dataset.a, p = phu.filter(function (x) { return String(x.id) === id; })[0] || {}, body;
        if (a === "mk") { var mk = prompt("Mật khẩu mới cho " + (p.ten || p.dn) + " (ít nhất 6 ký tự):"); if (!mk) return; body = { mk: mk }; }
        else if (a === "khoa") body = { khoa: !p.khoa };
        else { if (!confirm("Xóa tài khoản phụ " + (p.ten || p.dn) + "?")) return; body = { xoa: true }; }
        api("phu/" + id, body).then(function (r) { if (!r.ok) return toast(r.error, "error"); toast("Đã cập nhật."); ve(host); });
      };
    });
  }

  window.TISACoachCaiDat = { ve: ve, kiemTra: kiemTra };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(kiemTra, 1500); });
  else setTimeout(kiemTra, 1500);
})();
