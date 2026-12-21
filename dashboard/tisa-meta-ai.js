/* tisa-meta-ai.js - nút "Nhờ TISA BOT làm giúp" trong hộp Kết nối Meta (V2.75; từ V3.02 TISA BOT tự thao tác, không dùng Claude).

   Phần mất thời gian nhất khi nối Fanpage là bấm trên developers.facebook.com: tạo app, thêm Messenger và 4 quyền,
   dán Địa chỉ quay về và link chính sách. Nút này soạn sẵn lời nhờ có đúng hai địa chỉ của máy này rồi giao thẳng cho TISA BOT
   (trình duyệt đã chọn, tự cấp Toàn quyền, không xóa tệp): AI bấm giúp các bước đó.

   Lời nhờ dặn AI dừng ở 4 chỗ chỉ chủ tài khoản được làm: mã OTP, mật khẩu Facebook, App secret (chìa khoá Fanpage,
   AI không đọc, không chép) và bấm đồng ý cấp quyền. Bật Live phải hỏi trước. Prompt không chứa bí mật nào của máy này:
   chỉ hai địa chỉ công khai mà hộp Kết nối Meta vốn đã hiện. */
(function () {
  "use strict";

  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Hai địa chỉ công khai của máy này, đọc từ chính các ô "Chép" của hộp (Địa chỉ quay về, Link chính sách).
  function diaChi(form) {
    var o = form.querySelectorAll(".msc-copy input");
    var quayVe = o[0] ? o[0].value : "", chinhSach = o[1] ? o[1].value : "";
    if (!quayVe) quayVe = location.origin + "/messenger/oauth/callback";
    if (!chinhSach) chinhSach = location.origin + "/messenger/privacy";
    return { quayVe: quayVe, chinhSach: chinhSach };
  }

  function soanPrompt(d) {
    var mien = "";
    try { mien = new URL(d.quayVe).hostname; } catch (e) {}
    return [
      "Nối Fanpage Facebook vào TISA BOT để bot tự trả lời tin nhắn và bình luận. Các bước và thông tin cần đã ở ngay dưới: làm luôn, KHÔNG đọc trước các skill (kẹt mới mở skill dq-ho-tro-ket-noi mục \"Kết nối Meta\" và dq-dau-noi-cong-cu/references/30-meta-facebook-ads.md). Đọc trang bằng chữ để kiểm tra, chỉ chụp màn hình khi chữ không đủ.",
      "Việc này dùng hộp \"Kết nối Meta\" (Facebook Messenger) của TISA BOT. KHÔNG dùng thẻ \"Meta Ads\" (thẻ đó chỉ đọc số liệu quảng cáo, không trả lời Fanpage).",
      "KHÔNG tạo kết nối thử (kiểu \"kết nối thử a\"); hỏng thì sửa đúng chỗ theo bảng lỗi bên dưới, không làm lại từ đầu.",
      "",
      "THÔNG TIN CỦA MÁY NÀY (đọc lại trong hộp Kết nối Meta ngay trước khi dán, vì đường hầm nhanh đổi địa chỉ sau mỗi lần TISA BOT khởi động lại):",
      "- Địa chỉ quay về: " + d.quayVe,
      "- Tên miền của app: " + (mien || "(phần tên miền của Địa chỉ quay về)"),
      "- Link chính sách quyền riêng tư: " + d.chinhSach,
      "- Tên app: tên Fanpage + chữ Bot (hỏi tôi nếu tôi có nhiều Fanpage).",
      "",
      "LUẬT AN TOÀN, BẮT BUỘC:",
      "- KHÔNG gõ mật khẩu, mã OTP, mã xác minh. Gặp thì wait_user để tôi tự gõ rồi làm tiếp.",
      "- App secret: KHÔNG đọc, KHÔNG chép ra chat. Chỉ chuyển vào ô App secret của TISA BOT bằng tisa_browser_do op=dan_vao_tisa.",
      "- KHÔNG bấm đồng ý cấp quyền thay tôi. KHÔNG gạt app sang Live khi chưa hỏi tôi. Ngoài các bước dưới đây không đổi gì khác.",
      "",
      "CÁCH LÀM: mỗi BƯỚC dưới đây là một CỔNG. Làm xong một bước thì tự kiểm tra (look, chụp màn hình, bảng của TISA BOT), đúng hết mới sang bước kế.",
      "Ngay lúc bắt đầu, hỏi tôi MỘT lần: nối xong có bật Live để khách thật nhắn được không (để cuối khỏi phải dừng hỏi).",
      "App ID đọc trên thanh địa chỉ developers.facebook.com/apps/<App ID>/, không chép tay.",
      "",
      "BƯỚC 0. KIỂM TRA MÁY TRƯỚC (đừng lên Meta khi bước này còn đỏ):",
      "   Mở hộp Kết nối Meta của TISA BOT, đọc bảng \"Kiểm tra trước khi nối\". Khung TÌNH HUỐNG ở đầu bảng cho biết máy đang mở bằng",
      "   địa chỉ IP, workers.dev (Trạm) hay tên miền riêng, và ĐỊA CHỈ DUY NHẤT TISA BOT dùng cho Meta (không đổi theo cách mở trang).",
      "   - Khung đỏ (chưa có https): dừng, nói tôi đúng việc ghi trong khung. VPS chưa có https thì nhờ tôi bấm \"Chép lệnh cho Claude Code\" và dán vào Claude Code.",
      "   - Khung vàng \"máy phụ\": dừng, nhờ tôi nối Fanpage trên MÁY CHỦ. Khung vàng \"đổi sau mỗi lần khởi động lại\": làm được, nhưng khuyên tôi bật Link cố định.",
      "   - Chỉ dán vào app Meta đúng hai giá trị trong khung: \"URI chuyển hướng OAuth hợp lệ\" và \"Miền ứng dụng\". KHÔNG lấy địa chỉ trên thanh địa chỉ trình duyệt.",
      "   - \"Có địa chỉ https\" đỏ: dừng, nhờ tôi bật Cài đặt > Truy cập từ xa, rồi mở lại hộp.",
      "   - \"Meta gọi tới được máy này\" đỏ: đợi 1 phút, bấm Kiểm tra lại. 3 lần vẫn đỏ thì báo tôi, đừng làm tiếp.",
      "",
      "BƯỚC 1. APP: vào developers.facebook.com > Ứng dụng của tôi. Đã có app cho Fanpage này thì DÙNG LẠI. Chưa có thì Tạo ứng dụng,",
      "   trường hợp sử dụng \"Tương tác với khách hàng trên Messenger from Meta\", chọn Business portfolio đang quản lý Fanpage (không có thì chưa kết nối).",
      "BƯỚC 2. QUYỀN: TISA BOT xin đúng 8 quyền sau, thiếu một quyền là Facebook báo \"Invalid Scopes\" và hỏng cả lần đăng nhập:",
      "   pages_show_list, pages_messaging, pages_manage_metadata, pages_read_engagement, pages_read_user_content,",
      "   pages_manage_engagement, pages_manage_posts, business_management.",
      "   Vào Trường hợp sử dụng > Messenger > Tùy chỉnh > Quyền, và \"Quản lý mọi thứ trên Trang\" > Tùy chỉnh. Quyền nào còn nút Thêm thì bấm Thêm.",
      "   Chụp màn hình danh sách quyền, đối chiếu đủ 8 quyền rồi mới đi tiếp.",
      "BƯỚC 3. ĐỊA CHỈ QUAY VỀ: mục Facebook Login (hoặc Facebook Login for Business) > Cài đặt: bật \"Đăng nhập OAuth ứng dụng khách\" và",
      "   \"Đăng nhập OAuth trên web\". Đọc lại Địa chỉ quay về trong hộp Kết nối Meta, dán vào \"URI chuyển hướng OAuth hợp lệ\", bấm Lưu.",
      "   Tải lại trang, đối chiếu từng ký tự ô đã lưu với địa chỉ trong hộp (https, không dấu cách, không dấu / thừa ở cuối).",
      "BƯỚC 4. THÔNG TIN CƠ BẢN: Cài đặt ứng dụng > Thông tin cơ bản: \"Miền ứng dụng\" dán tên miền ở trên (không https://, không dấu /),",
      "   \"URL chính sách quyền riêng tư\" và \"Hướng dẫn xoá dữ liệu người dùng\" dán Link chính sách, chọn Hạng mục, bấm Lưu thay đổi.",
      "BƯỚC 5. DÁN MÃ VÀO TISA BOT: gõ App ID vào ô App ID của hộp Kết nối Meta. App secret: bấm Hiển thị (Meta hỏi mật khẩu thì wait_user),",
      "   rồi chuyển bằng dan_vao_tisa vào ô App secret. Để TRỐNG hai ô \"Nối cả Instagram\" và \"Đọc số liệu bài viết\". Bấm Đăng nhập Facebook.",
      "BƯỚC 6. TÔI DUYỆT: wait_user \"anh chọn các Fanpage và bấm Tiếp tục / Lưu trên Facebook\". Không bấm thay tôi.",
      "BƯỚC 7. NỐI TRANG: quay lại hộp, tick Fanpage, bấm Nối. Đọc bảng kết quả từng Trang.",
      "BƯỚC 8. BẬT BOT: Chatbot > Bot: tick kênh vừa nối vào một bot và bật bot. Ở Trang đã nối bấm Kiểm tra, chỉ báo xong khi dòng nhắn tin và bình luận đều xanh.",
      "BƯỚC 9. LIVE: tôi đã đồng ý lúc đầu thì gạt app sang Live (thanh trên cùng của app Meta). Meta đòi URL chính sách, Hướng dẫn xóa dữ liệu, Hạng mục: thiếu thì quay lại BƯỚC 4.",
      "   Tôi không đồng ý thì để Phát triển và nói rõ: chỉ người có vai trò trong app nhắn được cho bot.",
      "",
      "GẶP LỖI: đọc mục \"Lỗi gần đây\" trong bảng Kiểm tra trước khi nối (TISA BOT ghi lại mọi lỗi), sửa đúng chỗ, mỗi cách thử tối đa 2 lần:",
      "- \"Địa chỉ quay về không khớp\" hoặc Facebook báo \"URL bị chặn\": bấm Kiểm tra lại trong hộp, chép lại URI ở khung Tình huống, dán đè vào ô URI chuyển hướng (xóa địa chỉ cũ trong ô), Lưu, tải lại trang đối chiếu, rồi Đăng nhập Facebook lại. Kiểm tra luôn: đang sửa đúng app (App ID khớp), đúng mục Facebook Login, hai công tắc OAuth đều bật.",
      "- \"Không thể tải URL\" / miền không có trong miền của ứng dụng: làm lại BƯỚC 4 (Miền ứng dụng).",
      "- \"Invalid Scopes: <tên quyền>\": thêm đúng quyền đó ở BƯỚC 2, đóng tab lỗi, bấm Đăng nhập Facebook lại.",
      "- \"App secret không khớp\" / \"App ID hoặc App secret không đúng\": làm lại BƯỚC 5.",
      "- \"Meta không gọi được địa chỉ https\" / webhook đỏ: đợi 1 phút, ở Trang đã nối bấm Kiểm tra > Sửa. Không cần đăng nhập lại.",
      "- \"Không quản lý Fanpage nào\": tài khoản Facebook đang dùng phải là quản trị viên Trang; đăng nhập lại và tick đủ Trang.",
      "- Bot trả lời được tôi nhưng khách lạ không nhận được (lỗi 200): app đang ở Chế độ phát triển. Hỏi tôi có bật Live không.",
      "Cuối cùng tóm tắt: bước nào xong, bước nào tôi cần tự làm, lỗi Meta báo nguyên văn (nếu có)."
    ].join("\n");
  }

  function chep(text, done) {
    function cachCu() {
      var t = document.createElement("textarea");
      t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(t); done(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, cachCu);
    else cachCu();
  }

  function gan(form) {
    if (!form || form.querySelector(".tisa-meta-ai")) return;
    var dau = form.querySelector(".msc-form-head");
    if (!dau) return;
    var o = document.createElement("div");
    o.className = "tisa-meta-ai";
    o.innerHTML =
      '<div class="tma-dau"><span class="tma-ico" aria-hidden="true">' + (window.ic ? window.ic("sparkles") : "") + '</span>'
      + '<div><b>Để TISA BOT làm giúp phần trên trang Meta</b><small>Tạo app, thêm quyền, dán địa chỉ. Còn khoảng 5 phút thay vì 20.</small></div></div>'
      + '<ol class="tma-buoc">'
      + '<li>Bấm <b>Nhờ TISA BOT làm giúp</b>: TISA BOT sang khung chat và tự bắt đầu, đã có sẵn địa chỉ của máy này.</li>'
      + '<li>TISA BOT mở trình duyệt đã chọn và tự bấm trên trang Meta.</li>'
      + '<li>Anh chỉ tự làm 4 chỗ: mã OTP, mật khẩu Facebook, chép App secret, bấm đồng ý quyền.</li>'
      + '<li>Quay lại đây dán <b>App ID</b> và <b>App secret</b>, bấm <b>Đăng nhập Facebook</b>.</li>'
      + '</ol>'
      + '<div class="tma-hang"><button type="button" class="s-btn tma-tao">🤖 Nhờ TISA BOT làm giúp</button>'
      + '<button type="button" class="s-btn-ghost tma-xem" aria-expanded="false">Xem lời nhờ</button>'
      + '<span class="lv-msg tma-msg" role="status"></span></div>'
      + '<textarea class="js-input tma-noi" rows="10" readonly hidden aria-label="Lời nhờ TISA BOT"></textarea>';
    dau.insertAdjacentElement("afterend", o);
    var noi = o.querySelector(".tma-noi"), msg = o.querySelector(".tma-msg"), xem = o.querySelector(".tma-xem");
    function lamMoi() { noi.value = soanPrompt(diaChi(form)); }
    o.querySelector(".tma-tao").onclick = function () {
      lamMoi();
      if (window.TISANhoAI) { msg.textContent = "Đang giao việc cho TISA BOT..."; window.TISANhoAI(noi.value, "Kết nối Meta").then(function (ok) { msg.textContent = ok ? "TISA BOT đang làm, xem ở khung chat." : ""; }); return; }
      chep(noi.value, function (ok) {
        msg.textContent = ok ? "Đã chép lời nhờ. Dán vào khung chat TISA BOT." : "Chưa chép tự động được, bấm Xem lời nhờ rồi chép tay.";
        if (!ok) { noi.hidden = false; xem.setAttribute("aria-expanded", "true"); xem.textContent = "Ẩn lời nhờ"; noi.select(); }
      });
    };
    xem.onclick = function () {
      lamMoi();
      noi.hidden = !noi.hidden;
      xem.setAttribute("aria-expanded", noi.hidden ? "false" : "true");
      xem.textContent = noi.hidden ? "Xem lời nhờ" : "Ẩn lời nhờ";
    };
  }

  /* Sửa hai lỗi học viên hay gặp ở nút "Đăng nhập Facebook":
     1. Tick "Nối cả Instagram" hoặc "Đọc số liệu bài viết" thì TISA BOT xin thêm quyền instagram_* / read_insights. App Meta làm theo hướng dẫn
        chỉ có Messenger và 4 quyền Trang, chưa có các quyền đó, nên Facebook từ chối cả lần đăng nhập ("Invalid Scopes: read_insights").
        Ở đây: gỡ tick sẵn, ghi chú rõ, và hỏi lại một lần trước khi đăng nhập với quyền thêm.
     2. Bấm đăng nhập mà Facebook báo lỗi thì trang không bao giờ quay về TISA BOT, nút kẹt xám tới 15 phút. Sau 45 giây mở nút lại kèm gợi ý. */
  function chinhHop(form) {
    if (!form || form.dataset.tmaChinh === "1") return;
    var nut = form.querySelector('[data-f="login"]');
    var ig = form.querySelector("[data-f-ig]"), ins = form.querySelector("[data-f-insights]");
    if (!nut || !ig || !ins) return;
    form.dataset.tmaChinh = "1";
    ig.checked = false; ins.checked = false;
    var ghi = document.createElement("div");
    ghi.className = "lv-note tma-quyen";
    ghi.textContent = "Hai ô trên là quyền thêm. Chỉ tick khi app Meta đã thêm quyền đó (Instagram, read_insights). Chưa thêm mà tick thì Facebook báo \"Invalid Scopes\" và không đăng nhập được. Chưa chắc thì để trống: nhắn tin và bình luận Fanpage vẫn chạy đủ.";
    var hang = nut.closest(".lv-form-act");
    if (hang) hang.parentNode.insertBefore(ghi, hang);
    var goiY = document.createElement("div");
    goiY.className = "lv-note tma-goi-y"; goiY.hidden = true;
    if (hang) hang.parentNode.insertBefore(goiY, hang.nextSibling);
    var timer = 0;
    nut.addEventListener("click", function (e) {
      if (nut.disabled) return;
      if ((ig.checked || ins.checked) && form.dataset.tmaDaHoi !== "1") {
        e.stopImmediatePropagation(); e.preventDefault();
        form.dataset.tmaDaHoi = "1";
        var m = form.querySelector('[data-f="login-msg"]');
        if (m) m.textContent = "Đang xin quyền thêm. Chắc app Meta đã có quyền đó thì bấm Đăng nhập Facebook lần nữa, chưa chắc thì bỏ tick rồi bấm.";
        return;
      }
      form.dataset.tmaDaHoi = "";
      goiY.hidden = true;
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (!form.isConnected || !nut.disabled) return;
        nut.disabled = false;
        goiY.hidden = false;
        goiY.textContent = "Vẫn đang chờ Facebook. Nếu trang Facebook báo lỗi (ví dụ Invalid Scopes), bỏ tick hai ô quyền thêm ở trên rồi bấm Đăng nhập Facebook lần nữa. Đang đăng nhập dở thì cứ làm tiếp trên trang Facebook.";
      }, 45000);
    }, true);
  }

  /* V4.06: bảng "Kiểm tra trước khi nối". Một nửa số máy học viên nối hỏng vì địa chỉ https (đường hầm) chưa thông hoặc đã đổi,
     không phải vì App ID hay App secret. Bảng này đọc /messenger/chan-doan: có https chưa, Meta gọi tới được chưa, đường hầm có đổi địa chỉ
     không, và các lỗi kết nối Meta gần nhất (TISA BOT ghi lại) để anh và Đại Đấu Nối sửa đúng chỗ thay vì làm lại từ đầu. */
  var BUOC = { bat_dau_dang_nhap: "Bấm Đăng nhập Facebook", facebook_tra_ve: "Facebook trả về", noi_trang: "Nối Trang",
    dang_ky_webhook: "Đăng ký webhook", webhook_chua_thong: "Địa chỉ https", tu_sua_webhook: "Tự trỏ lại webhook" };
  function gio(t) { try { return new Date(t * 1000).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }); } catch (e) { return ""; } }
  function dong(ok, chu, them) {
    return '<li class="tcd-' + (ok === true ? "xanh" : ok === false ? "do" : "vang") + '"><span aria-hidden="true">' + (ok === true ? "✓" : ok === false ? "✗" : "!") + "</span> "
      + "<div><b>" + esc(chu) + "</b>" + (them ? "<small>" + esc(them) + "</small>" : "") + "</div></li>";
  }
  async function veChanDoan(o) {
    var noi = o.querySelector(".tcd-noi");
    noi.innerHTML = '<p class="lv-note">Đang kiểm tra...</p>';
    var d;
    try { d = await (await fetch("/messenger/chan-doan")).json(); } catch (e) { d = null; }
    if (!d || !d.ok) { noi.innerHTML = '<p class="lv-note">Chưa kiểm tra được, bấm Kiểm tra lại.</p>'; return; }
    var h = veDiaChi(d.dia_chi) + "<ul class='tcd-ds'>";
    h += dong(d.https, "Có địa chỉ https", d.https ? d.webhook_url : "Chưa có. Xem cách làm ở khung Tình huống phía trên. Facebook chỉ nhận https.");
    if (d.https) h += dong(d.thong, "Meta gọi tới được máy này", d.thong ? "Đường https đã thông." :
      "Chưa thông (" + (d.thong_loi || "") + "). Đường hầm vừa bật cần khoảng 1 phút: đợi rồi bấm Kiểm tra lại. Vẫn đỏ thì tắt bật lại Truy cập từ xa.");
    if (d.doi_dia_chi) h += dong(null, "Địa chỉ đổi sau mỗi lần khởi động lại (đường hầm nhanh)",
      "TISA BOT tự trỏ lại webhook về địa chỉ mới. Chỉ khi đăng nhập Facebook lại mới phải dán lại Địa chỉ quay về vào app Meta. Muốn địa chỉ cố định thì dùng tên miền riêng.");
    h += "</ul>";
    var L = d.loi_gan_day || [];
    if (L.length) {
      h += "<div class='tcd-loi'><b>Lỗi gần đây</b><ol>";
      L.forEach(function (x) { h += "<li" + (x.ok ? " class='tcd-xanh'" : "") + "><small>" + esc(gio(x.t)) + " · " + esc(BUOC[x.buoc] || x.buoc) + (x.trang ? " · " + esc(x.trang) : "") + "</small>" + esc(x.loi) + "</li>"; });
      h += "</ol></div>";
    }
    noi.innerHTML = h;
  }
  /* V4.56: khung "Tình huống địa chỉ". TISA BOT tự nhận biết anh đang mở bằng địa chỉ IP, workers.dev (Trạm) hay tên miền riêng,
     rồi chọn MỘT địa chỉ https cố định cho Meta (không đổi theo cách mở trang), nên Địa chỉ quay về dán một lần là đúng mãi.
     Chưa có https thì nói đúng việc cần làm và có câu lệnh chép sẵn để dán vào Claude Code. */
  var LENH = "";
  function oChep(nhan, gt) {
    return "<div class='tcd-chep'><small>" + esc(nhan) + "</small><code>" + esc(gt) + "</code><button type='button' class='s-btn-ghost tcd-nut-chep' data-chep='" + esc(gt) + "'>Chép</button></div>";
  }
  function veDiaChi(x) {
    if (!x) return "";
    LENH = x.lenh_claude_code || "";
    var mau = x.muc === "xanh" ? "xanh" : x.muc === "do" ? "do" : "vang", h = "<div class='tcd-th tcd-th-" + mau + "'>";
    h += "<div class='tcd-th-dau'><b>" + (mau === "xanh" ? "✓ " : mau === "do" ? "✗ " : "! ") + esc(x.ten_tinh_huong || "Tình huống địa chỉ") + "</b>"
      + (x.mo_bang ? "<small>Đang mở: " + esc(x.mo_bang) + "</small>" : "") + "</div>";
    if (x.dia_chi_meta) {
      h += "<p class='tcd-th-p'>Địa chỉ TISA BOT dùng cho Meta: <b>" + esc(x.dia_chi_meta) + "</b> "
        + (x.co_dinh ? "<span class='tcd-tag xanh'>cố định</span>" : "<span class='tcd-tag vang'>đổi sau mỗi lần khởi động lại</span>") + "</p>";
      if (x.oauth_redirect) h += oChep("URI chuyển hướng OAuth hợp lệ (Facebook Login > Cài đặt)", x.oauth_redirect);
      if (x.mien_ung_dung) h += oChep("Miền ứng dụng (Cài đặt ứng dụng > Thông tin cơ bản)", x.mien_ung_dung);
    }
    if ((x.viec || []).length) h += "<ul class='tcd-th-viec'>" + x.viec.map(function (v) { return "<li>" + esc(v) + "</li>"; }).join("") + "</ul>";
    if (LENH) h += "<div class='tcd-th-nut'><button type='button' class='s-btn tcd-lenh'>Chép lệnh cho Claude Code</button>"
      + "<small>Dán vào Claude Code (Terminal hoặc app Claude), nó làm giúp anh từng bước gắn https cố định.</small></div>";
    return h + "</div>";
  }
  function chep(t, nut) {
    function xong() { if (nut) { var c = nut.textContent; nut.textContent = "Đã chép ✓"; setTimeout(function () { nut.textContent = c; }, 1600); } }
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(t).then(xong, function () { cu(); }); return; }
    cu();
    function cu() { var a = document.createElement("textarea"); a.value = t; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select();
      try { document.execCommand("copy"); xong(); } catch (e) {} a.remove(); }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".tcd-nut-chep,.tcd-lenh");
    if (!b) return;
    e.preventDefault();
    chep(b.classList.contains("tcd-lenh") ? LENH : b.getAttribute("data-chep") || "", b);
  });
  function ganChanDoan(form) {
    if (!form || form.classList.contains("th-form") || !form.querySelector('[data-f="login"]') || form.querySelector(".tisa-chan-doan")) return;
    var dau = form.querySelector(".tisa-meta-ai") || form.querySelector(".msc-form-head");
    if (!dau) return;
    var o = document.createElement("div");
    o.className = "tisa-chan-doan";
    o.innerHTML = '<div class="tcd-dau"><b>Kiểm tra trước khi nối</b><button type="button" class="s-btn-ghost tcd-lai">Kiểm tra lại</button></div><div class="tcd-noi" role="status"></div>';
    dau.insertAdjacentElement("afterend", o);
    o.querySelector(".tcd-lai").onclick = function () { veChanDoan(o); };
    veChanDoan(o);
  }
  (function css() {
    if (document.getElementById("tcd-css")) return;
    var st = document.createElement("style"); st.id = "tcd-css";
    st.textContent = ".tisa-chan-doan{border:1px solid var(--line,#e5e7eb);border-radius:12px;padding:10px 12px;margin:10px 0}"
      + ".tcd-dau{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}"
      + ".tcd-ds,.tcd-loi ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}"
      + ".tcd-ds li{display:flex;gap:8px;align-items:flex-start}.tcd-ds li>span{font-weight:800;width:16px;flex:0 0 16px}"
      + ".tcd-ds small,.tcd-loi small{display:block;opacity:.75;font-size:12px;overflow-wrap:anywhere}"
      + ".tcd-xanh>span{color:#15803d}.tcd-do>span{color:#b91c1c}.tcd-vang>span{color:#b45309}"
      + ".tcd-loi{margin-top:8px}.tcd-loi li{font-size:13px;padding:6px 8px;border-radius:8px;background:rgba(185,28,28,.06);overflow-wrap:anywhere}"
      + ".tcd-loi li.tcd-xanh{background:rgba(21,128,61,.07)}"
      + ".tcd-th{border-radius:10px;padding:10px;margin:0 0 10px;display:flex;flex-direction:column;gap:6px}"
      + ".tcd-th-xanh{background:rgba(21,128,61,.07)}.tcd-th-vang{background:rgba(180,83,9,.08)}.tcd-th-do{background:rgba(185,28,28,.07)}"
      + ".tcd-th-dau small{display:block;opacity:.75;font-size:12px;overflow-wrap:anywhere}.tcd-th-p{margin:0;font-size:13px;overflow-wrap:anywhere}"
      + ".tcd-tag{font-size:11px;font-weight:700;padding:1px 6px;border-radius:6px}.tcd-tag.xanh{color:#15803d;background:rgba(21,128,61,.12)}"
      + ".tcd-tag.vang{color:#b45309;background:rgba(180,83,9,.12)}"
      + ".tcd-chep{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center}.tcd-chep small{grid-column:1/-1;opacity:.75;font-size:12px}"
      + ".tcd-chep code{font-size:12px;padding:4px 6px;border-radius:6px;background:rgba(0,0,0,.05);overflow-wrap:anywhere}"
      + ".tcd-th-viec{margin:0;padding-left:18px;font-size:13px;display:flex;flex-direction:column;gap:4px}"
      + ".tcd-th-nut{display:flex;flex-direction:column;gap:4px;align-items:flex-start}.tcd-th-nut small{opacity:.75;font-size:12px}";
    document.head.appendChild(st);
  })();

  function quet() { document.querySelectorAll(".msc-form").forEach(function (f) { gan(f); chinhHop(f); ganChanDoan(f); }); }
  new MutationObserver(quet).observe(document.documentElement, { childList: true, subtree: true });
  quet();
  window.TISAMetaAI = { soanPrompt: soanPrompt };
})();
