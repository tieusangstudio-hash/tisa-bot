/* tisa-mic-chung.js: báo cho Ghi chú cuộc họp biết khi một tính năng khác của TISA BOT đang dùng micro (mic chat, gọi thoại, Nói là làm,
   mic trong Coach...). CHỈ chạy trên điện thoại và Safari: ở đó chỉ một nơi được dùng micro cùng lúc, hai nơi cùng mở thì một bên câm. Cuộc họp
   đang ghi sẽ nhường micro ngay trước lúc bên kia mở, bên kia xong thì tự thu lại (dashboard/tisa-cuoc-hop.html, nhuongMic).
   Chrome, Edge trên máy tính dùng chung micro được nên tệp này không đụng gì vào đó.
   TISAMicChung.ban() đang có nơi dùng không; .xong() coi như bên kia đã xong (nút Lấy lại micro); .nghe(f) gọi f(true) khi bắt đầu, f(false) khi đã nghỉ hẳn; .canh(cửa sổ) theo dõi thêm một khung con. */
(function () {
  "use strict";
  var UA = navigator.userAgent, MOT = /Android|iPhone|iPad|iPod|Mobile/i.test(UA) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)) || (/Safari/.test(UA) && !/Chrom|Edg|Firefox/.test(UA));
  var dang = new Set(), nguoi = [], hen = 0, co = false, NGHI = 1200;      // rảnh tay thì mic tắt rồi bật lại liên tục: nghỉ đủ lâu mới coi là xong
  function bao(b) { if (co === b) return; co = b; nguoi.forEach(function (f) { try { f(b); } catch (e) {} }); }
  function vao(k) { clearTimeout(hen); dang.add(k); bao(true); }
  function ra(k) { if (!dang.delete(k) || dang.size) return; clearTimeout(hen); hen = setTimeout(function () { if (!dang.size) bao(false); }, NGHI); }

  function canh(w) { canhCua(w, vao, ra); }
  function canhCua(w, vao, ra) {
    try {
      if (!MOT || !w) return;
      // Khung con bị đổi trang lúc đang nghe thì không bao giờ báo "xong" được: trang đó đóng là tính xong hết phần của nó.
      // Khung mới dựng dùng lại chính cửa sổ trống ban đầu nhưng xóa hết chỗ nghe sự kiện, nên lần nào gọi canh() cũng gắn lại (gắn trùng không sao).
      if (w.__tisaMicCanh) { if (w !== window) w.addEventListener("pagehide", w.__tisaMicTra); return; } w.__tisaMicCanh = true;
      var cua = new Set(), vaoChung = vao, raChung = ra; w.__tisaMicTra = function () { cua.forEach(function (k) { raChung(k); }); cua.clear(); }; if (w !== window) w.addEventListener("pagehide", w.__tisaMicTra);
      vao = function (k) { cua.add(k); vaoChung(k); }; ra = function (k) { cua.delete(k); raChung(k); };
      [w.SpeechRecognition, w.webkitSpeechRecognition].forEach(function (SR) {
        var p = SR && SR.prototype; if (!p || !p.start || p.start.__tisa) return; var goc = p.start;
        p.start = function () { var r = this, xong = function () { r.removeEventListener("end", xong); ra(r); }; vao(r); r.addEventListener("end", xong); try { return goc.apply(r, arguments); } catch (e) { if (e.name !== "InvalidStateError") xong(); throw e; } };
        p.start.__tisa = true;
      });
      var md = w.navigator.mediaDevices, g = md && md.getUserMedia; if (!g) return;
      w.__tisaMicMd = md;                    // Safari dọn bộ nhớ là bỏ luôn hàm gắn thêm vào mediaDevices nếu không ai giữ nó
      md.getUserMedia = function (c) {
        if (!c || !c.audio) return g.call(md, c); var k = {}; vao(k);
        return g.call(md, c).then(function (l) {
          var ts = l.getAudioTracks(), con = ts.length; if (!con) ra(k);
          ts.forEach(function (t) { var da = false, het = function () { if (da) return; da = true; if (!--con) ra(k); }, dung = t.stop; t.addEventListener("ended", het); t.stop = function () { het(); return dung.call(t); }; });
          return l;
        }, function (e) { ra(k); throw e; });
      };
    } catch (e) {}
  }
  window.TISAMicChung = { mot: MOT, ban: function () { return co; }, nghe: function (f) { nguoi.push(f); }, xong: function () { dang.clear(); clearTimeout(hen); bao(false); }, canh: canh };
  canh(window);
})();
