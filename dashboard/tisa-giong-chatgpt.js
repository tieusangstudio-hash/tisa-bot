/* tisa-giong-chatgpt.js (23/12/2026): đọc một câu thành tiếng bằng giọng ChatGPT của gói ChatGPT đã nối. Máy chủ: server/tisa_giong_chatgpt.py.
   var M = window.TISAGiongChatGPT("/tisa-hoi-nhom/api/noi/giong");
   M.moKhoa()  gọi trong lúc người dùng bấm nút: trình duyệt chỉ cho phát tiếng sau một cú bấm.
   M.mo()      nối trước cho khỏi chờ. M.doc(chu) trả "xong" | "chan" (trình duyệt chặn tiếng) | "hong" | "ngung". M.im() ngắt lời. M.dong() cúp.
   Không dùng micro: gửi đi một luồng im lặng, ChatGPT chỉ đọc câu được đưa. */
(function () {
  "use strict";
  if (window.TISAGiongChatGPT) return;
  function cho(ms) { return new Promise(function (x) { setTimeout(x, ms); }); }
  function cat(t) {                                                       // câu dài thì cắt theo dấu câu, mỗi đoạn tối đa 380 chữ cái
    var ra = [], dem = "";
    (t.match(/[^.!?…;:]+[.!?…;:]*\s*|[.!?…;:]+/g) || [t]).forEach(function (c) {
      while (c.length > 380) { var i = c.lastIndexOf(" ", 380); if (i < 80) i = 380; if (dem) { ra.push(dem); dem = ""; } ra.push(c.slice(0, i)); c = c.slice(i); }
      if ((dem + c).length > 380) { ra.push(dem); dem = ""; }
      dem += c;
    });
    if (dem.trim()) ra.push(dem);
    return ra.map(function (x) { return x.trim(); }).filter(Boolean);
  }
  window.TISAGiongChatGPT = function (goc) {
    var M = { hong: "", nghiDen: 0, dangDoc: false }, g = null, loa = null, ac = null, luot = 0;
    M.moKhoa = function () {
      if (!loa) { loa = new Audio(); loa.autoplay = true; loa.muted = true; loa.setAttribute("playsinline", ""); }
      if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
      if (ac && ac.state === "suspended") ac.resume().catch(function () {});
    };
    M.duoc = function () { return !!window.RTCPeerConnection && Date.now() > M.nghiDen; };
    function bo(x) {
      if (!x || x.bo) return; x.bo = true; if (g === x) g = null;
      try { x.huy.abort(); } catch (e) {}
      if (x.pc) try { x.pc.close(); } catch (e) {}
      if (x.im) try { x.im.stop(); } catch (e) {}
      if (loa && x.st && loa.srcObject === x.st) loa.srcObject = null;
      if (x.rot) x.rot(new Error(x.ly || "đã đóng"));
    }
    M.dong = function () { bo(g); };
    M.mo = function (giong) {
      if (g) return g.san;
      M.moKhoa();
      var x = g = { huy: new AbortController(), xong: 0, chu: 0 };
      x.san = new Promise(function (duoc, rot) {
        x.rot = rot;
        var pc = x.pc = new RTCPeerConnection(), im = null;
        if (ac) try { var d = ac.createMediaStreamDestination(), k = ac.createGain(), o = ac.createOscillator(); k.gain.value = 0; o.connect(k); k.connect(d); o.start(); x.im = o; im = d.stream; } catch (e) {}
        if (im) pc.addTransceiver(im.getAudioTracks()[0], { direction: "sendrecv", streams: [im] }); else pc.addTransceiver("audio", { direction: "sendrecv" });
        pc.createDataChannel("oai-events");
        pc.ontrack = function (e) {
          x.st = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]);
          loa.srcObject = x.st; var p = loa.play(); if (p && p.catch) p.catch(function () {});
          if (window.TISAAudioDevices && window.TISAAudioDevices.applySpeaker) try { window.TISAAudioDevices.applySpeaker(loa); } catch (y) {}
          if (ac) try { x.do = ac.createAnalyser(); x.do.fftSize = 1024; ac.createMediaStreamSource(x.st).connect(x.do); x.mau = new Float32Array(1024); } catch (y) { x.do = null; }
        };
        pc.onconnectionstatechange = function () { if (pc.connectionState === "connected") duoc(true); else if (pc.connectionState === "failed") bo(x); };
        setTimeout(function () { if (pc.connectionState !== "connected") { x.ly = "ChatGPT trả lời chậm quá"; bo(x); } }, 14000);
        pc.createOffer().then(function (o2) { return pc.setLocalDescription(o2); }).then(function () {
          return new Promise(function (y) { if (pc.iceGatheringState === "complete") return y(); setTimeout(y, 700); pc.onicegatheringstatechange = function () { if (pc.iceGatheringState === "complete") y(); }; });
        }).then(function () {
          return fetch(goc + "/song", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, signal: x.huy.signal, body: JSON.stringify({ sdp: pc.localDescription.sdp, giong: giong || "" }) });
        }).then(function (r) {
          if (!r.ok || !r.body) return r.json().catch(function () { return {}; }).then(function (j) { x.ly = j.error || ""; M.hong = x.ly; M.nghiDen = Date.now() + 60000; bo(x); });
          var rd = r.body.getReader(), gm = new TextDecoder(), dem = "";
          (function doc() {
            return rd.read().then(function (y) {
              if (y.done) { bo(x); return; }
              dem += gm.decode(y.value, { stream: true }); var l = dem.split("\n"); dem = l.pop();
              l.forEach(function (s) {
                if (!s.trim()) return; var m = JSON.parse(s);
                if (m.t === "sdp") { x.id = m.id; pc.setRemoteDescription({ type: "answer", sdp: m.sdp }).catch(function () { bo(x); }); }
                else if (m.t === "chu") x.chu = Date.now();
                else if (m.t === "xong_cau") x.xong = Date.now();
                else if (m.t === "nghi") { if (m.ly_do === "loi") { x.ly = M.hong = m.chu || ""; M.nghiDen = Date.now() + 180000; } bo(x); }
              });
              return doc();
            });
          })().catch(function () { bo(x); });
        }).catch(function () { bo(x); });
      });
      x.san.catch(function () {});
      return x.san;
    };
    function to(x) {                                                      // đang có tiếng trong luồng ChatGPT gửi về không
      if (!x.do || !ac || ac.state !== "running") return null;
      x.do.getFloatTimeDomainData(x.mau); var s = 0; for (var i = 0; i < x.mau.length; i++) s += x.mau[i] * x.mau[i];
      return Math.sqrt(s / x.mau.length) > 0.004;
    }
    function motDoan(chu, lan) {
      return M.mo().then(function () {
        var x = g; if (!x || lan !== luot) return "ngung";
        return Promise.resolve(loa.paused ? loa.play() : null).then(function () {
          if (lan !== luot) return "ngung";
          loa.muted = false; x.xong = x.chu = 0; var t0 = Date.now(), dau = 0, cuoi = 0;
          return fetch(goc + "/doc", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: x.id, chu: chu }) }).then(function (r) { return r.json(); }).then(function (j) {
            if (!j.ok) { bo(x); return "hong"; }
            return (function canh() {
              if (lan !== luot) return "ngung";
              if (x.bo) return dau ? "xong" : "hong";
              var n = Date.now(), co = to(x);
              if (co) { dau = dau || n; cuoi = n; }
              if (co === null && x.chu) { dau = dau || x.chu; cuoi = Math.max(cuoi, dau + 500 + chu.length * 62, x.chu); }      // không đo được tiếng: ước theo độ dài câu
              if (!dau && n - t0 > 9000) { bo(x); return "hong"; }
              if (dau && ((x.xong && n - cuoi > 420) || n - cuoi > 2200)) return "xong";
              if (n - t0 > 12000 + chu.length * 130) return "xong";
              return cho(70).then(canh);
            })();
          });
        }, function (e) { return e && e.name === "NotAllowedError" ? "chan" : "hong"; });
      }, function () { return "hong"; });
    }
    M.doc = function (chu) {                                              // đọc lần lượt từng đoạn; đoạn đầu hỏng thì báo để trang dùng giọng dự phòng
      var lan = ++luot, ds = cat(String(chu || "")), i = 0; M.dangDoc = true;
      return (function ke() {
        if (i >= ds.length) return "xong";
        return motDoan(ds[i], lan).then(function (kq) { if (kq !== "xong") { M.conLai = ds.slice(i).join(" "); return kq; } i++; return ke(); });
      })().then(function (kq) { if (lan === luot) { M.dangDoc = false; if (loa) loa.muted = true; } return kq; });
    };
    M.im = function () { luot++; if (loa) loa.muted = true; if (M.dangDoc) { M.dangDoc = false; bo(g); } };       // cúp luôn: để ngỏ thì ChatGPT còn đọc nốt, câu sau phải chờ
    return M;
  };
})();
