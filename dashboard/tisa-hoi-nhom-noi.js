/* tisa-hoi-nhom-noi.js: khu "Nói để điều khiển" trong menu Hội nhóm (23/12/2026).
   Người dùng bấm micro rồi nói, Hân Hội Nhóm trả lời bằng tiếng và tự thao tác. Phần nghĩ và phần làm nằm ở server/tisa_hoi_nhom_noi.py, tệp này chỉ lo
   nghe, đọc thành tiếng, hiện cuộc nói chuyện, thẻ xin đồng ý, và đưa trang tới đúng chỗ em vừa làm.
   Trang tisa-hoi-nhom.html đưa vào window.HNTrang = { mo(m), tab(), bai(), nap() }. */
(function () {
  "use strict";
  var T = window.HNTrang, API = "/tisa-hoi-nhom/api/noi", NHO = "tisa-hn-noi", SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!T) return;
  var TAY = window.TISATay || null;      // con chuột màu cam (tisa-hoi-nhom-tay.js)
  var S = { mo: false, nghe: false, noi: false, rec: null, thu: null, am: true, so: -1, tt: "nghi", tin: [], duyet: null, daDoc: {}, moMa: "", hang: [], hong: 0, dau: true, cu: "", hen: 0, gui: false, hoi: 0, gi: null, duPhong: false };
  try { var l0 = JSON.parse(localStorage.getItem(NHO) || "{}"); S.am = l0.am !== false; S.mo = !!l0.mo; S.duPhong = l0.gi === "du_phong"; } catch (e) {}
  function luu() { try { localStorage.setItem(NHO, JSON.stringify({ am: S.am, mo: S.mo, gi: S.duPhong ? "du_phong" : "chatgpt" })); } catch (e) {} }
  var MG = window.TISAGiongChatGPT ? window.TISAGiongChatGPT(API + "/giong") : null;      // giọng ChatGPT
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }

  var VI_DU = ["Tìm giúp anh 20 nhóm cho thuê văn phòng quận Tân Bình, lấy nhóm đông người", "Lấy 10 tấm hình trong thư mục văn phòng rồi viết bài cho anh", "Đăng bài mới nhất lên 5 nhóm lúc 8 giờ tối nay",
    "Mỗi ngày 9 giờ sáng và 7 giờ tối đăng tự động trong 1 tuần", "Cho anh 10 ý tưởng bài đăng", "Hôm nay đăng được bao nhiêu nhóm, nhóm nào lỗi"];

  var CSS = [
    ".hnn-bang { display: flex; align-items: center; gap: 14px; margin: 0 0 14px; padding: 12px 16px; border-radius: 16px; background: linear-gradient(100deg, #172f72, #7c3aed); color: #fff; box-shadow: 0 8px 24px rgba(23,47,114,.22); }",
    ".hnn-bang b { display: block; font-size: 16px; } .hnn-bang small { display: block; opacity: .9; font-size: 13px; line-height: 1.45; }",
    ".hnn-bang > div { flex: 1; min-width: 0; } .hnn-bang button { flex: none; border: 0; border-radius: 999px; padding: 11px 20px; font-weight: 800; background: #fff; color: #172f72; cursor: pointer; }",
    ".hnn-mic { flex: none; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.18); }",
    ".hnn { position: fixed; right: 16px; bottom: 16px; z-index: 18; width: 390px; max-width: calc(100vw - 24px); height: min(680px, calc(100vh - 32px)); display: none; flex-direction: column; background: var(--the); color: var(--chu); border: 1px solid var(--vien); border-radius: 20px; box-shadow: 0 24px 70px rgba(10,20,60,.34); overflow: hidden; }",
    ".hnn.mo { display: flex; }",
    ".hnn-dau { display: flex; align-items: center; gap: 10px; padding: 11px 12px; background: linear-gradient(100deg, #172f72, #7c3aed); color: #fff; }",
    ".hnn-dau > div { flex: 1; min-width: 0; } .hnn-dau b { display: block; font-size: 15px; line-height: 1.25; } .hnn-dau small { display: block; font-size: 12px; opacity: .9; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
    ".hnn-dau button { border: 0; width: 34px; height: 34px; border-radius: 10px; background: rgba(255,255,255,.16); color: #fff; cursor: pointer; font-size: 15px; flex: none; }",
    ".hnn-mat { width: 36px; height: 36px; border-radius: 50%; background: #fff; color: #7c3aed; display: grid; place-items: center; font-weight: 800; flex: none; }",
    ".hnn-ds { flex: 1; overflow: auto; padding: 14px 12px; display: flex; flex-direction: column; gap: 9px; background: var(--nen); overscroll-behavior: contain; }",
    ".hnn-c { max-width: 88%; padding: 9px 13px; border-radius: 16px; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }",
    ".hnn-c.em { align-self: flex-start; background: var(--the); border: 1px solid var(--vien); border-bottom-left-radius: 5px; } .hnn-c.anh { align-self: flex-end; background: var(--chinh); color: #fff; border-bottom-right-radius: 5px; } :root.toi .hnn-c.anh { background: var(--tim); }",
    ".hnn-c.loi { border-color: var(--do); } .hnn-c.dang { opacity: .75; }",
    ".hnn-ct { margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--vien); font-size: 13.5px; }",
    ".hnn-v { align-self: stretch; font-size: 13px; border: 1px solid var(--vien); border-radius: 12px; background: var(--the); } .hnn-v summary { list-style: none; display: flex; align-items: center; gap: 8px; padding: 7px 11px; cursor: pointer; font-weight: 700; } .hnn-v summary::-webkit-details-marker { display: none; }",
    ".hnn-v summary span:last-child { margin-left: auto; font-weight: 500; color: var(--mo); font-size: 12px; } .hnn-v pre { margin: 0; padding: 0 11px 10px; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; color: var(--mo); max-height: 220px; overflow: auto; }",
    ".hnn-v .td-quay { width: 13px; height: 13px; flex: none; }",
    ".hnn-dy { align-self: stretch; border: 2px solid var(--nhan); border-radius: 16px; background: var(--the); padding: 12px; } .hnn-dy h4 { margin: 0 0 6px; font-size: 14.5px; } .hnn-dy p { margin: 0 0 8px; font-size: 13.5px; line-height: 1.5; max-height: 210px; overflow: auto; }",
    ".hnn-dy div { display: flex; gap: 8px; } .hnn-dy button { flex: 1; padding: 11px 8px; border-radius: 12px; border: 1px solid var(--vien); background: var(--the); color: inherit; font-weight: 800; cursor: pointer; } .hnn-dy button.co { background: var(--nhan); border-color: var(--nhan); color: #fff; }",
    ".hnn-goi { display: flex; flex-direction: column; gap: 6px; } .hnn-goi button { text-align: left; border: 1px solid var(--vien); border-radius: 12px; padding: 8px 11px; background: var(--the); color: inherit; cursor: pointer; font-size: 13.5px; }",
    ".hnn-gi { display: flex; align-items: center; gap: 8px; padding: 6px 12px; border-bottom: 1px solid var(--vien); background: var(--the); font-size: 12.5px; color: var(--mo); } .hnn-gi select { flex: 1; min-width: 0; padding: 5px 8px; font-size: 12.5px; border-radius: 9px; } .hnn-gi span { flex: none; }",
    ".hnn-gi-loi { display: none; padding: 7px 12px; font-size: 12.5px; line-height: 1.45; background: var(--the); border-bottom: 1px solid var(--vien); color: var(--do); } .hnn-gi-loi button { margin-left: 6px; border: 0; border-radius: 9px; padding: 5px 11px; background: var(--nhan); color: #fff; font-weight: 700; cursor: pointer; }",
    ".hnn-chan { border-top: 1px solid var(--vien); padding: 10px 12px 12px; background: var(--the); }",
    ".hnn-nghe { min-height: 20px; font-size: 13px; color: var(--mo); margin-bottom: 8px; line-height: 1.45; max-height: 78px; overflow: auto; } .hnn-nghe b { color: var(--chu); font-weight: 600; }",
    ".hnn-hang { display: flex; align-items: flex-end; gap: 8px; } .hnn-hang textarea { flex: 1; min-height: 44px; max-height: 120px; padding: 11px 12px; border-radius: 14px; resize: none; line-height: 1.4; }",
    ".hnn-hang button { flex: none; border: 0; cursor: pointer; border-radius: 14px; height: 44px; font-weight: 800; }",
    "#hnnMic { width: 58px; height: 58px; border-radius: 50%; background: var(--nhan); color: #fff; display: grid; place-items: center; box-shadow: 0 6px 18px rgba(255,107,53,.4); } #hnnMic.nghe { background: var(--do); animation: hnnNhip 1.5s infinite; } #hnnMic.noi { background: var(--tim); }",
    "@keyframes hnnNhip { 0% { box-shadow: 0 0 0 0 rgba(217,45,32,.5); } 100% { box-shadow: 0 0 0 16px rgba(217,45,32,0); } }",
    "#hnnGui { padding: 0 15px; background: var(--chinh); color: #fff; } :root.toi #hnnGui { background: var(--tim); } #hnnDung { padding: 0 13px; background: transparent; border: 1px solid var(--do); color: var(--do); display: none; } .hnn.lam #hnnDung { display: block; }",
    ".hnn button:focus-visible, .hnn-bang button:focus-visible { outline: 3px solid #fbbf24; outline-offset: 2px; }",
    "@media (min-width: 1180px) { body.hnn-mo .wrap { margin-right: 420px; max-width: none; } body.hnn-mo .hnn { top: 16px; height: auto; } }",
    "@media (max-width: 620px) { .hnn { inset: 0; width: 100%; max-width: none; height: 100%; border: 0; border-radius: 0; } .hnn-bang { flex-wrap: wrap; } .hnn-bang button { width: 100%; } }",
    "body.hnn-mo.co-noi .viec-noi { left: 16px; transform: none; max-width: calc(100vw - 440px); }",
    "@media (prefers-reduced-motion: reduce) { #hnnMic.nghe { animation: none; } }"
  ].join("\n");
  var ST = document.createElement("style"); ST.textContent = CSS; document.head.appendChild(ST);
  var IC = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

  var bang = $("noidk");
  if (bang) bang.innerHTML = '<div class="hnn-bang"><span class="hnn-mic">' + IC + '</span><div><b>Nói để điều khiển</b><small>Không cần biết bấm ở đâu. Anh chị nói muốn làm gì, em Hân cầm con chuột màu cam bấm ngay trên trang này: chọn bài, chọn nhóm, tạo đợt. Trước khi đăng em luôn chờ anh chị đồng ý.</small></div>' +
    '<button type="button" data-hnn="mo">Bấm để nói với em</button></div>';
  var K = document.createElement("section"); K.className = "hnn"; K.setAttribute("role", "dialog"); K.setAttribute("aria-label", "Nói để điều khiển Hội nhóm");
  K.innerHTML = '<div class="hnn-dau"><span class="hnn-mat">H</span><div><b>Hân Hội Nhóm</b><small id="hnnTt" role="status">Em sẵn sàng</small></div>' +
    '<button type="button" data-hnn="am" id="hnnAm"></button><button type="button" data-hnn="xoa" title="Xoá cuộc nói chuyện, bắt đầu lại" aria-label="Bắt đầu lại">↺</button><button type="button" data-hnn="dong" title="Đóng" aria-label="Đóng">✕</button></div>' +
    '<div class="hnn-gi"><span>Giọng nói</span><select id="hnnGi" aria-label="Chọn giọng nói của em Hân"></select></div><div class="hnn-gi-loi" id="hnnGiLoi" role="status"></div>' +
    '<div class="hnn-ds" id="hnnDs" aria-live="polite"></div>' +
    '<div class="hnn-chan"><div class="hnn-nghe" id="hnnNghe"></div><div class="hnn-hang"><button type="button" id="hnnMic" data-hnn="mic" aria-label="Bấm để nói">' + IC + "</button>" +
    '<textarea id="hnnO" rows="1" placeholder="Hoặc gõ ở đây…" aria-label="Gõ yêu cầu"></textarea><button type="button" id="hnnDung" data-hnn="dung">Dừng</button><button type="button" id="hnnGui" data-hnn="gui">Gửi</button></div></div>';
  document.body.appendChild(K);

  // ---------------------------------------------------------------- vẽ
  function ngheChu(t, loi) { var o = $("hnnNghe"); o.innerHTML = t; o.style.color = loi ? "var(--do)" : ""; o.scrollTop = o.scrollHeight; }
  function veNut() {
    var m = $("hnnMic"), am = $("hnnAm"), lam = S.tt === "lam" || S.tt === "nghi_viec";
    m.className = S.noi ? "noi" : S.nghe ? "nghe" : ""; m.setAttribute("aria-pressed", String(S.nghe)); m.title = S.noi ? "Bấm để ngắt lời em" : S.nghe ? "Đang nghe, bấm để tắt micro" : "Bấm để nói"; m.setAttribute("aria-label", m.title);
    am.textContent = S.am ? "🔊" : "🔇"; am.title = S.am ? "Đang đọc thành tiếng, bấm để tắt tiếng" : "Đang tắt tiếng, bấm để em nói thành tiếng"; am.setAttribute("aria-label", am.title);
    K.classList.toggle("mo", S.mo); K.classList.toggle("lam", lam); document.body.classList.toggle("hnn-mo", S.mo);
    $("hnnTt").textContent = S.buoc && lam ? S.buoc : S.tt === "cho_duyet" ? "Chờ anh chị đồng ý" : lam ? "Em đang làm" : S.noi ? "Em đang nói" : S.nghe ? "Em đang nghe, anh chị nói đi" : "Em sẵn sàng";
    if (bang) bang.style.display = S.mo ? "none" : "";
  }
  function goiY() {
    if (S.noi) ngheChu("Em đang nói. Muốn ngắt lời em thì bấm nút micro.");
    else if (S.nghe && !S.cu) ngheChu(S.thu ? "Đang thu tiếng. Nói xong bấm lại nút micro để gửi." : SR && !S.boSR ? "Em đang nghe. Nói xong ngưng một chút là em làm." : "Đang mở micro, anh chị chờ em một chút…");
    else if (!S.nghe && !S.cu) ngheChu("");
  }
  function veDs() {
    var o = $("hnnDs"), day = o.scrollHeight - o.scrollTop - o.clientHeight < 90, mo = {};
    o.querySelectorAll("details[open]").forEach(function (d) { mo[d.dataset.id] = true; });
    var h = S.tin.map(function (x) {
      if (x.ai === "viec") return '<details class="hnn-v" data-id="' + esc(x.id) + '"' + (mo[x.id] ? " open" : "") + "><summary>" + (x.tt === "dang" ? '<span class="td-quay"></span>' : "<span>" + (x.tt === "xong" ? "✅" : "⚠️") + "</span>") + "<span>" + esc(x.chu) + "</span><span>" +
        (x.tt === "dang" ? esc(S.buoc && S.buoc !== x.chu ? S.buoc.slice(0, 60) : "đang làm…") : x.kq ? "xem" : "") + "</span></summary>" + (x.kq ? "<pre>" + esc(x.kq) + "</pre>" : "") + "</details>";
      if (!x.chu && !x.chi_tiet) return "";
      return '<div class="hnn-c ' + (x.ai === "anh" ? "anh" : "em") + (x.loi ? " loi" : "") + '">' + esc(x.chu) + (x.chi_tiet ? '<div class="' + (x.chu ? "hnn-ct" : "") + '">' + esc(x.chi_tiet) + "</div>" : "") + "</div>";
    }).join("");
    if (!S.tin.length) h = '<div class="hnn-c em">Dạ em là Hân, em lo phần Hội nhóm và Fanpage. Anh chị cứ nói muốn làm gì, em bấm từng bước trên trang bằng con chuột màu cam cho anh chị nhìn, chỗ nào thiếu em hỏi lại.</div><div class="hnn-goi">' +
      VI_DU.map(function (v) { return '<button type="button" data-hnn-vd="' + esc(v) + '">“' + esc(v) + "”</button>"; }).join("") + "</div>";
    if (S.tt === "nghi_viec") h += '<div class="hnn-c em dang"><span class="td-quay" style="display:inline-block;vertical-align:-2px;margin-right:8px"></span>Em đang nghĩ…</div>';
    if (S.duyet) h += '<div class="hnn-dy"><h4>Em làm việc này nhé?</h4>' + S.duyet.mo_ta.map(function (m) { return "<p>" + esc(m) + "</p>"; }).join("") +
      '<div><button type="button" data-hnn-dy="0">Không, để sửa</button><button type="button" class="co" data-hnn-dy="1">Đồng ý, làm đi</button></div></div>';
    if (o.dataset.h !== String(h.length) + h.slice(-400)) { o.innerHTML = h; o.dataset.h = String(h.length) + h.slice(-400); if (day || S.dau || S.gui) o.scrollTop = o.scrollHeight; }
  }

  // ---------------------------------------------------------------- nói chuyện với máy chủ
  function goi(duoi, body) {
    var o = { method: body === undefined ? "GET" : "POST", credentials: "same-origin" };
    if (body !== undefined) { o.headers = { "Content-Type": "application/json" }; o.body = JSON.stringify(body); }
    return fetch(API + duoi, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.ok && j.ok !== false) return j;
        return { ok: false, error: j.error || (r.status === 404 ? "Tính năng này cần khởi động lại TISA BOT mới chạy." : "Máy chủ trả lỗi " + r.status + ".") };
      });
    }, function () { return { ok: false, mat: true, error: "Không gọi được TISA BOT. Anh chị xem TISA BOT còn chạy không." }; });
  }
  function nhan(r) {
    if (!r) return;
    if (!r.ok) { ngheChu(esc(r.error), true); return; }
    if (r.tay && TAY) TAY.nhan(r.tay);                                    // có việc cần bấm trên trang: con chuột cam làm
    if (r.moi === false) return;
    var dau = S.dau; S.so = r.so; S.tt = r.tt; S.buoc = r.buoc || ""; S.tin = r.tin || [];
    var duyetMoi = r.duyet && (!S.duyet || S.duyet.id !== r.duyet.id); S.duyet = r.duyet || null;
    S.tin.forEach(function (x) { if (x.ai === "em" && !S.daDoc[x.id]) { S.daDoc[x.id] = 1; if (!dau && S.mo && x.chu) doc(x.chu); } });
    if (duyetMoi && !dau && S.mo) doc(r.duyet.doc);
    if (r.mo && r.mo.ma !== S.moMa) { S.moMa = r.mo.ma; if (!dau && S.mo && !(TAY && TAY.dang())) try { T.mo(r.mo); } catch (e) { console.warn("[hoi nhom noi]", e); } }
    veNut(); veDs(); S.dau = false; S.gui = false;
  }
  function hoi() {
    clearTimeout(S.hoi);
    var nhanh = S.mo && (S.tt === "lam" || S.tt === "nghi_viec");
    if (!S.mo || (document.hidden && !nhanh)) { S.hoi = setTimeout(hoi, 4000); return; }      // đang làm dở mà người dùng sang thẻ khác thì vẫn theo tới xong
    goi("?tu=" + S.so + (TAY ? "&" + TAY.hoi() : "")).then(function (r) { if (r.ok) nhan(r); }).then(function () { clearTimeout(S.hoi); S.hoi = setTimeout(hoi, nhanh ? 700 : 2500); });
  }
  function gui(cau) {
    cau = String(cau || "").trim(); if (!cau) return;
    S.cu = ""; ngheChu(""); im(); S.gui = true; if (S.am && dungGPT()) MG.mo();      // nối giọng trong lúc em nghĩ, có câu trả lời là nói ngay
    S.tin = S.tin.concat([{ id: "tam", ai: "anh", chu: cau }]); if (S.tt === "nghi") S.tt = "nghi_viec"; veDs(); veNut();
    goi("", { cau: cau, tab: T.tab(), bai: T.bai(), duyet: S.duyet ? S.duyet.id : "", trang: TAY ? TAY.id : "" }).then(function (r) {
      if (!r.ok) { S.tin = S.tin.filter(function (x) { return x.id !== "tam"; }); S.tt = "nghi"; $("hnnO").value = cau; veDs(); veNut(); }      // chưa gửi được: trả chữ lại ô gõ, không mất
      nhan(r); hoi();
    });
  }

  // ---------------------------------------------------------------- đọc thành tiếng
  function sachDoc(t) { return String(t || "").replace(/https?:\/\/\S+/g, "").replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, " ").replace(/[\[\]{}*_#`"“”|]/g, " ").replace(/\s+/g, " ").trim().slice(0, 900); }
  function doc(t) { t = sachDoc(t); if (!t || !S.am) return; S.hang.push(t); if (S.hang.length > 2) S.hang.shift(); if (!S.noi) docKe(); }      // việc chạy nhanh hơn lời nói thì bỏ câu giữa, khỏi đọc trễ
  function docKe() {
    var t = S.hang.shift();
    if (!t) { if (S.noi) { S.noi = false; veNut(); goiY(); if (S.nghe) setTimeout(nghe, 450); } return; }      // chờ tiếng loa tắt hẳn rồi mới mở micro
    S.noi = true; nghiMic(); veNut(); goiY();
    var lan = S.lanDoc = (S.lanDoc || 0) + 1, xong = false;
    function het() { if (xong || S.lanDoc !== lan) return; xong = true; docKe(); }
    if (!dungGPT()) return docDuPhong(t, lan, het, S.duPhong ? "" : S.gi && !S.gi.co ? S.gi.ly_do : MG ? MG.hong : "");
    MG.doc(t).then(function (kq) {
      if (S.lanDoc !== lan || kq === "ngung") return;
      if (kq === "xong") { loiGiong(""); return het(); }
      if (kq === "chan") { biChan(t); return het(); }
      docDuPhong(MG.conLai || t, lan, het, MG.hong);                        // ChatGPT hết lượt, rớt mạng: đọc tiếp bằng giọng dự phòng, không im
    });
  }
  function dungGPT() { return !!(MG && !S.duPhong && S.gi && S.gi.co && MG.duoc()); }
  function loiGiong(h) { var o = $("hnnGiLoi"); if (o.dataset.h === h) return; o.dataset.h = h; o.innerHTML = h; o.style.display = h ? "block" : "none"; }
  function biChan(t) { S.cauChan = t; loiGiong('Trình duyệt đang chặn tiếng của trang này.<button type="button" data-hnn="motieng">Bấm để nghe em nói</button>'); }
  function giongMay() {                                                    // Chrome nạp danh sách giọng trễ: lần hỏi đầu hay ra trống
    var ss = window.speechSynthesis; if (!ss) return Promise.resolve(null);
    var lay = function () { return ss.getVoices().filter(function (x) { return /^vi/i.test(x.lang); })[0] || null; };
    if (ss.getVoices().length) return Promise.resolve(lay());
    return new Promise(function (r) { var f = function () { r(lay()); }; ss.addEventListener("voiceschanged", f, { once: true }); setTimeout(f, 1500); });
  }
  function docDuPhong(t, lan, het, ly) {
    var ngung = false, dung = function () { return ngung || S.lanDoc !== lan; };
    if (ly) loiGiong(esc(String(ly).replace(/[.\s]+$/, "")) + ". Em tạm nói bằng giọng Hoài My.");
    function mayDoc() {                                                    // giọng máy chủ không phát được: dùng giọng tiếng Việt có sẵn trên máy
      if (dung()) return; ngung = true;
      giongMay().then(function (v) {
        if (S.lanDoc !== lan) return;
        if (!v) { loiGiong("Em chưa phát được thành tiếng trên máy này. Anh chị xem mạng, hoặc nối ChatGPT ở trang Models để em nói bằng giọng ChatGPT."); return het(); }
        var ss = window.speechSynthesis, u = new SpeechSynthesisUtterance(t); u.lang = "vi-VN"; u.voice = v; u.rate = 1.08; u.onend = u.onerror = het; S.cau = u; ss.cancel(); ss.speak(u); setTimeout(het, 4000 + t.length * 110);
      });
    }
    var a = S.loa || (S.loa = new Audio()); a.onended = function () { if (!dung()) { ngung = true; het(); } }; a.onerror = mayDoc;
    a.src = "/tts?voice=vi-VN-HoaiMyNeural&rate=" + encodeURIComponent("+8%") + "&en=0&text=" + encodeURIComponent(t);
    var p = a.play(); if (p && p.then) p.then(function () { if (!ly) loiGiong(""); }, function (e) { if (e && e.name === "NotAllowedError" && !dung()) { ngung = true; biChan(t); het(); } });
    setTimeout(function () { if (!dung() && a.currentTime === 0 && a.readyState < 2) { try { a.pause(); } catch (e) {} mayDoc(); } }, 12000);
  }
  // Trình duyệt chỉ cho phát tiếng sau một cú bấm: mở khoá loa ngay trong cú bấm, câu trả lời tới sau mới có tiếng.
  var IM = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";
  function moKhoaLoa() { if (MG) MG.moKhoa(); if (!S.loa) { S.loa = new Audio(); S.loa.src = IM; var p = S.loa.play(); if (p && p.catch) p.catch(function () {}); } }
  function im() { S.hang = []; S.lanDoc = (S.lanDoc || 0) + 1; if (MG) MG.im(); if (S.loa) try { S.loa.pause(); } catch (e) {} if (window.speechSynthesis) speechSynthesis.cancel(); if (S.noi) { S.noi = false; goiY(); if (S.nghe) setTimeout(nghe, 300); } }

  // ---------------------------------------------------------------- chọn giọng
  var NU = { juniper: 1, maple: 1, sol: 1, vale: 1 };
  function xemGiong() {
    return goi("/giong").then(function (r) { S.gi = r.ok ? r : { co: false, cac_giong: [], ly_do: "" }; veGiong(); return S.gi; });
  }
  function veGiong() {
    var g = S.gi || { co: false, cac_giong: [] }, o = $("hnnGi"), chon = g.co && !S.duPhong ? g.giong : "du_phong";
    var ds = (g.cac_giong || []).slice().sort(function (a, b) { return (NU[b] || 0) - (NU[a] || 0); });
    o.innerHTML = (g.co ? ds.map(function (x) { return '<option value="' + esc(x) + '">ChatGPT, ' + esc(x.charAt(0).toUpperCase() + x.slice(1)) + (NU[x] ? " (nữ)" : " (nam)") + "</option>"; }).join("") : "") +
      '<option value="du_phong">Hoài My (không cần ChatGPT)</option>';
    o.value = chon;
    if (!g.co && g.ly_do && !S.duPhong) loiGiong(esc(g.ly_do) + " Em tạm nói bằng giọng Hoài My.");
  }
  $("hnnGi").addEventListener("change", function () {
    var v = this.value; moKhoaLoa(); im(); if (MG) MG.dong(); loiGiong(""); S.duPhong = v === "du_phong"; S.am = true; luu(); veNut();
    var thu = function () { doc("Dạ em là Hân. Anh chị nghe giọng này được không ạ?"); };
    if (S.duPhong) return thu();
    if (MG) MG.nghiDen = 0;
    goi("/giong", { giong: v }).then(function (r) { if (!r.ok) return loiGiong(esc(r.error)); S.gi.giong = v; thu(); });
  });

  // ---------------------------------------------------------------- nghe
  function batMic() { S.nghe = true; S.hong = 0; S.cu = ""; veNut(); goiY(); nghe(); }
  function tatMic() { S.nghe = false; nghiMic(); veNut(); goiY(); }
  function nghiMic() {
    clearTimeout(S.hen); var r = S.rec; S.rec = null; if (r) try { r.abort(); } catch (e) {}
    var t = S.thu; S.thu = null; if (t) { t.bo = true; try { t.stop(); } catch (e) {} }
  }
  function nghe() {
    if (!S.nghe || S.noi || S.rec || S.thu || !S.mo) return;
    if (!SR || S.boSR) return thuTieng();
    var r = new SR(), luc = Date.now(); r.lang = "vi-VN"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1; S.rec = r; S.tu = 0;
    r.onresult = function (e) {
      if (S.rec !== r || S.noi) return;
      var chu = "", xong = true;
      for (var i = S.tu; i < e.results.length; i++) { chu += " " + e.results[i][0].transcript.trim(); if (!e.results[i].isFinal) xong = false; }
      chu = chu.replace(/\s+/g, " ").trim(); if (!chu) return;
      S.hong = 0; S.cu = chu; ngheChu("Em nghe: <b>" + esc(chu) + "</b>"); clearTimeout(S.hen);
      // Người dùng hay dặn dài và vừa nói vừa nghĩ: ngưng đủ lâu mới gửi, câu còn lửng thì chờ thêm.
      var lung = /(^|\s)(và|rồi|là|thì|cho|với|của|vào|trong|ở|tên|đến|tới|lên|lúc|từ|hoặc|nhưng|mà|để|cái|ờ|à)$/i.test(chu), ngan = chu.split(" ").length <= 4;
      S.hen = setTimeout(function () { if (S.rec !== r) return; S.tu = e.results.length; gui(chu); }, lung ? 2800 : ngan && xong ? 900 : xong ? 1500 : 2000);
    };
    r.onerror = function (e) {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { S.nghe = false; ngheChu("Micro đang bị chặn. Bấm biểu tượng bên trái địa chỉ trang, chọn Cho phép Micro, rồi bấm lại nút micro. Hoặc anh chị gõ vào ô dưới.", true); veNut(); }
      else if (e.error === "audio-capture") { S.nghe = false; ngheChu("Em không thấy micro nào trên máy này. Anh chị cắm micro hoặc gõ vào ô dưới.", true); veNut(); }
      else if (e.error === "network" || e.error === "language-not-supported") { S.hong += 3; if (S.hong > 5) S.boSR = true; }
    };
    r.onend = function () {
      var con = S.rec === r; if (con) S.rec = null;
      if (Date.now() - luc < 700) S.hong++;
      if (con && S.cu && S.nghe) { clearTimeout(S.hen); var c = S.cu; gui(c); }        // Chrome tự ngắt giữa chừng: gửi phần đã nghe được
      if (S.hong > 7) { if (!S.boSR) { S.boSR = true; S.hong = 0; } else { S.nghe = false; ngheChu("Trình duyệt không nghe được lúc này. Anh chị bấm lại micro, hoặc gõ vào ô dưới.", true); veNut(); return; } }
      if (S.nghe && !S.noi) setTimeout(nghe, S.hong ? 600 : 120);
    };
    try { r.start(); } catch (x) { S.rec = null; S.hong++; if (S.hong < 8) setTimeout(nghe, 600); }
  }
  // Trình duyệt không tự nghe ra chữ (Firefox, Edge bị chặn...): thu tiếng rồi nhờ máy chủ nghe.
  function thuTieng() {
    if (!navigator.mediaDevices || !window.MediaRecorder) { S.nghe = false; ngheChu("Trình duyệt này không dùng được micro. Anh chị mở TISA BOT bằng Chrome hoặc Edge, hoặc gõ vào ô dưới.", true); veNut(); return; }
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (m) {
      if (!S.nghe || S.thu || S.noi) { m.getTracks().forEach(function (t) { t.stop(); }); return; }
      var manh = [], r = S.thu = new MediaRecorder(m); goiY();
      r.ondataavailable = function (e) { if (e.data.size) manh.push(e.data); };
      r.onstop = function () {
        m.getTracks().forEach(function (t) { t.stop(); }); if (S.thu === r) S.thu = null; if (r.bo || !manh.length) return;
        var f = new FormData(); f.append("file", new Blob(manh, { type: r.mimeType }), /mp4/.test(r.mimeType) ? "noi.mp4" : /ogg/.test(r.mimeType) ? "noi.ogg" : "noi.webm"); f.append("lang", "vi"); ngheChu("Em đang nghe lại câu vừa nói…");
        fetch("/stt", { method: "POST", body: f, credentials: "same-origin" }).then(function (x) { return x.json(); }).then(function (j) {
          if (j.ok && j.text) gui(j.text); else ngheChu("Máy này chưa có phần nghe tiếng cho trình duyệt đang dùng. Anh chị mở TISA BOT bằng Chrome hoặc Edge, hoặc gõ vào ô dưới.", true);
        }).catch(function () { ngheChu("Chưa nghe lại được, anh chị nói lại hoặc gõ vào ô dưới.", true); });
      };
      r.start();
    }).catch(function (e) { S.nghe = false; ngheChu(e && e.name === "NotFoundError" ? "Em không thấy micro nào trên máy này. Anh chị cắm micro hoặc gõ vào ô dưới." : "Micro đang bị chặn. Bấm biểu tượng bên trái địa chỉ trang, chọn Cho phép Micro, rồi bấm lại.", true); veNut(); });
  }

  // ---------------------------------------------------------------- bấm
  function moKhung(kemMic) { S.mo = true; luu(); veNut(); veDs(); $("hnnDs").scrollTop = 1e6; xemGiong(); goi("").then(function (r) { nhan(r); hoi(); }); if (kemMic) batMic(); else goiY(); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-hnn],[data-hnn-vd],[data-hnn-dy]"); if (!b) return;
    e.stopPropagation(); var v = b.dataset.hnn; moKhoaLoa();
    if (v === "motieng") { loiGiong(""); var c0 = S.cauChan; S.cauChan = ""; S.am = true; veNut(); if (c0) doc(c0); return; }
    if (b.dataset.hnnVd) return gui(b.dataset.hnnVd);
    if (b.dataset.hnnDy) { if (!S.duyet) return; im(); K.querySelectorAll("[data-hnn-dy]").forEach(function (x) { x.disabled = true; }); S.gui = true; goi("/duyet", { id: S.duyet.id, ok: b.dataset.hnnDy === "1", trang: TAY ? TAY.id : "" }).then(function (r) { if (!r.ok) K.querySelectorAll("[data-hnn-dy]").forEach(function (x) { x.disabled = false; }); nhan(r); hoi(); }); return; }
    if (v === "mo") return moKhung(true);
    if (v === "dong") { S.mo = false; tatMic(); im(); if (MG) MG.dong(); luu(); veNut(); return; }
    if (v === "mic") { if (S.noi) { im(); if (!S.nghe) batMic(); return; } if (S.thu) { S.nghe = false; var t = S.thu; try { t.stop(); } catch (x) {} veNut(); return; } if (S.nghe) { if (S.cu) { clearTimeout(S.hen); var c = S.cu; S.tu = 1e6; tatMic(); gui(c); } else tatMic(); } else batMic(); return; }
    if (v === "am") { S.am = !S.am; if (!S.am) im(); luu(); veNut(); return; }
    if (v === "gui") { var o = $("hnnO"), c2 = o.value; o.value = ""; o.style.height = ""; gui(c2); return; }
    if (v === "dung") { im(); goi("/dung", {}).then(function (r) { nhan(r); if (r.ok) ngheChu("Em đang dừng. Bước đang làm dở sẽ xong nốt rồi nghỉ."); hoi(); }); return; }
    if (v === "xoa") { im(); goi("/xoa", {}).then(function (r) { if (!r.ok) { ngheChu(esc(r.error), true); return; } S.daDoc = {}; nhan(r); goiY(); }); }
  }, true);
  $("hnnO").addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); moKhoaLoa(); var c = this.value; this.value = ""; this.style.height = ""; gui(c); } });
  $("hnnO").addEventListener("input", function () { this.style.height = ""; this.style.height = Math.min(120, this.scrollHeight) + "px"; });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && S.mo && K.contains(document.activeElement)) { S.mo = false; tatMic(); im(); if (MG) MG.dong(); luu(); veNut(); } });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && S.mo) hoi(); });
  // Chuyển sang menu khác: tắt micro, ngừng nói, không nghe ngầm. Việc em đang làm dở thì vẫn làm tới xong.
  window.addEventListener("tisa-khung-an", function () { tatMic(); im(); if (MG) MG.dong(); });
  window.addEventListener("tisa-khung-hien", function () { if (S.mo) hoi(); });
  veNut(); if (S.mo) moKhung(false);
})();
