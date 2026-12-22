// tisa-noi-la-lam.js - nút "Nói là làm" cạnh ô chat: bấm một lần, nói, máy làm ngay (chủ yêu cầu 20/12/2026).
// Nghe và nói: ChatGPT Live bằng gói ChatGPT của chủ máy (WebRTC, server/tisa_noi_tai.py). Không có ChatGPT thì trình duyệt tự nghe (Web Speech) và đọc. Làm: server/tisa_noi_la_lam.py. Khung nhỏ nổi trên mọi cửa sổ (Document Picture-in-Picture).
(function () {
  "use strict";
  if (window.TisaNoiLaLam) return;
  var D = document, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var API = "/noi-la-lam/api/";
  var S = { bat: false, nghe: false, noi: false, ban: false, hoi: null, tt: {}, truoc: [], khung: null, pip: null, rec: null, hen: 0, da: {}, cu: "", coBuoc: false, lan: 0, song: null, hongSong: "", am: localStorage.getItem("tisa.nll.am") !== "0" };
  var MIC = "<svg width='26' height='26' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' aria-hidden='true'><path d='M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z'/><path d='M19 10v2a7 7 0 0 1-14 0v-2M12 19v3'/></svg>";
  var CSS = [
    ".nll-pill{box-sizing:border-box;align-self:center;display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;padding:4px 11px;min-height:30px;border-radius:999px;white-space:nowrap;cursor:pointer;font-family:var(--font,inherit);font-size:12px;font-weight:600;border:1px solid var(--border,rgba(23,47,114,.15));background:var(--bg3,#f4f6fb);color:var(--text,#172033)}",
    ".nll-pill:hover{border-color:#F26A21}.nll-pill:focus-visible{outline:2px solid #F26A21;outline-offset:2px}.nll-pill svg{width:16px;height:16px}",
    ".nll-pill.bat{background:#c2410c;color:#fff;border-color:#c2410c}.nll-pill.gon:not(.an) span{display:none}",
    ".nll-noi{position:fixed;right:20px;bottom:110px;width:350px;max-width:calc(100vw - 24px);z-index:2147482000;border-radius:18px;box-shadow:0 18px 50px rgba(0,0,0,.45);overflow:hidden}",
    ".nll{box-sizing:border-box;font:15px/1.45 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#1b1c20;color:#f4f5f7;color-scheme:dark;scrollbar-width:thin;padding:12px;display:flex;flex-direction:column;gap:10px;height:100%;min-height:0;overflow:auto}",
    ".nll-noi .nll{height:auto;max-height:70vh}.nll *{box-sizing:border-box}.nll p{margin:0}.nll-dau{display:flex;align-items:center;gap:10px;flex:none}.nll-giua{flex:1;min-width:0}.nll-giua b{display:block;font-size:15px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nll-giua>span{display:none}",
    ".nll button{font:inherit;cursor:pointer;border-radius:11px;border:1px solid #45474f;background:#2a2c32;color:#f4f5f7;padding:8px 14px;min-height:38px;font-weight:600}.nll button:hover{background:#363941}.nll :is(button,input,select):focus-visible{outline:2px solid #ff9a5c;outline-offset:1px}",
    ".nll .nll-ic{width:32px;height:32px;min-height:0;padding:0;display:grid;place-items:center;border:0;background:transparent;color:#c3c6ce;border-radius:9px;flex:none}.nll .nll-ic:hover,.nll .nll-ic[aria-expanded=true]{background:#33353c;color:#fff}.nll-ic svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.nll .nll-ic.do{background:#b42318;color:#fff}.nll .nll-ic.do:hover{background:#d92d20}",
    ".nll .nll-mic{width:44px;height:44px;min-height:0;border-radius:50%;padding:0;display:grid;place-items:center;background:#3a3d45;color:#fff;border:0;flex:none}.nll-mic svg{width:21px;height:21px}",
    ".nll .nll-mic.nghe{background:#d9530f;animation:nllT 1.6s ease-in-out infinite}.nll .nll-mic.lam{background:#2f62e8}",
    "@keyframes nllT{0%,100%{box-shadow:0 0 0 0 rgba(242,106,33,.55)}50%{box-shadow:0 0 0 8px rgba(242,106,33,0)}}@media (prefers-reduced-motion:reduce){.nll .nll-mic.nghe{animation:none}}",
    ".nll-cau{font-size:18px;line-height:1.35;font-weight:600;overflow-wrap:anywhere;flex:none;max-height:76px;overflow:auto}.nll-cau.mo{color:#b4b8c2;font-size:14px;font-weight:400}",
    ".nll-ds{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px;flex:1 1 0;min-height:0;overflow:auto;font-size:14px;color:#dfe1e6}.nll-noi .nll-ds{flex:none;max-height:150px}.nll-ds li{overflow-wrap:anywhere}.nll-ds .hong{color:#ff9c93}.nll-ds .kq{font-weight:600;color:#fff}",
    ".nll-hoi{border:1px solid #ff9a5c;background:#3a2417;border-radius:13px;padding:11px;flex:none}.nll .nll-hoi p{margin:0 0 10px;font-weight:600;font-size:15px}.nll-hang{display:flex;gap:8px;flex-wrap:wrap}.nll-hang button{flex:1}.nll-hoi-goi{display:block;margin-top:8px;font-size:12px;color:#d9b49a;text-align:center}",
    ".nll button.chinh{background:#c84a0b;border-color:#c84a0b;color:#fff}.nll button.chinh:hover{background:#df5810}",
    ".nll form{display:flex;flex:none;position:relative}.nll input[type=text]{flex:1;min-width:0;font:inherit;padding:8px 44px 8px 13px;height:40px;border-radius:12px;border:1px solid #454851;background:#26282d;color:#f4f5f7}.nll input::placeholder{color:#a4a8b3;opacity:1}.nll form .nll-ic{position:absolute;right:4px;top:4px}",
    ".nll-chinh{display:flex;flex-direction:column;gap:9px;background:#26282d;border-radius:13px;padding:11px;flex:none}.nll-chinh label{display:flex;align-items:center;justify-content:space-between;gap:10px}.nll select{font:inherit;min-height:36px;border-radius:10px;border:1px solid #454851;background:#1b1c20;color:#f4f5f7;padding:0 8px;min-width:130px}",
    ".nll-chan{font-size:13px;color:#b4b8c2}.nll ul.gy{margin:4px 0 0;padding-left:18px}.nll-co{display:none}",
    ".nll .nll-ic.tdm[aria-pressed=true]{background:linear-gradient(135deg,#f59e0b,#ea580c);color:#fff}.nll.tam .nll-mic{filter:grayscale(1);opacity:.7}.nll.tam .nll-mic:hover{opacity:1}.nll .nll-dau{gap:6px}.nll .nll-dau .nll-ic{width:30px}.nll .nll-giua b{font-size:14px}",
    ".nll.gon{padding:8px 10px;justify-content:center;overflow:hidden}.nll-noi .nll.gon{height:60px}.nll.gon>:not(.nll-dau){display:none}.nll.gon .nll-mic{width:38px;height:38px}.nll.gon [data-a=chinh]{display:none}",
    ".nll.gon .nll-giua b{font-size:12px;font-weight:500;color:#b4b8c2}.nll.gon .nll-giua>span{display:block;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".nll.gon.hoi .nll-co{display:flex;gap:6px;flex:none}.nll.gon .nll-co button{min-height:34px;padding:4px 12px}.nll.gon.hoi .nll-ic{display:none}.nll.gon.hoi .nll-giua>span{white-space:normal;font-size:12.5px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.nll.gon.hoi .nll-giua b{display:none}",
    ".nll.cd>:is(.nll-cau,.nll-ds,form){display:none}.nll [hidden]{display:none!important}",
    /* (21/12/2026, chủ: "ô chat khi bấm Nói là làm đẹp mắt, hiện đại, công nghệ hơn") lớp kính tối, viền phát sáng cam-hồng-tím,
       nút micro dạng quả cầu gradient, sóng âm khi đang nghe, vòng xoay khi đang làm, danh sách bước có dấu tích. */
    ".nll-noi{border-radius:22px;padding:1px;background:linear-gradient(135deg,rgba(255,138,61,.75),rgba(236,72,153,.55) 45%,rgba(124,92,255,.6));box-shadow:0 24px 60px -12px rgba(8,10,25,.65),0 0 0 1px rgba(255,255,255,.04),0 0 40px -10px rgba(255,107,53,.45)}",
    ".nll-noi:has(.nll-mic.nghe),.nll-noi:has(.nll-mic.lam){background:linear-gradient(var(--nllg,135deg),#ff8a3d,#ec4899,#7c5cff,#22d3ee,#ff8a3d);background-size:300% 300%;animation:nllVien 4s linear infinite}",
    "@keyframes nllVien{0%{background-position:0% 50%}100%{background-position:300% 50%}}",
    ".nll{background:radial-gradient(120% 80% at 0% 0%,rgba(255,107,53,.14),transparent 55%),radial-gradient(120% 90% at 100% 100%,rgba(124,92,255,.16),transparent 60%),linear-gradient(160deg,rgba(23,25,36,.96),rgba(12,13,20,.97));color:#eef0f6;border-radius:21px;-webkit-backdrop-filter:blur(18px) saturate(150%);backdrop-filter:blur(18px) saturate(150%);gap:11px;padding:13px}",
    ".nll-giua b{background:linear-gradient(90deg,#ffb37a,#ff7ab6 60%,#b9a4ff);-webkit-background-clip:text;background-clip:text;color:transparent;letter-spacing:.2px;font-size:15.5px}",
    ".nll.gon .nll-giua b{background:none;color:#a9adbb}",
    ".nll .nll-mic{width:46px;height:46px;background:radial-gradient(circle at 32% 28%,#ffd1a8,#ff7a2f 38%,#e23f7c 78%);box-shadow:0 6px 18px -4px rgba(255,90,60,.6),inset 0 1px 1px rgba(255,255,255,.55);transition:transform .15s ease}",
    ".nll .nll-mic:hover{transform:scale(1.06)}",
    ".nll .nll-mic.nghe{background:radial-gradient(circle at 32% 28%,#ffe0c4,#ff6a1f 40%,#f02d6d 80%);animation:nllCau 1.5s ease-out infinite}",
    "@keyframes nllCau{0%{box-shadow:0 0 0 0 rgba(255,100,60,.55),0 0 0 0 rgba(236,72,153,.35)}70%{box-shadow:0 0 0 10px rgba(255,100,60,0),0 0 0 20px rgba(236,72,153,0)}100%{box-shadow:0 0 0 0 rgba(255,100,60,0),0 0 0 0 rgba(236,72,153,0)}}",
    ".nll .nll-mic.lam{background:radial-gradient(circle at 32% 28%,#c9d8ff,#5b7cfa 40%,#7c3aed 85%);position:relative}",
    ".nll .nll-mic.lam::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:2px solid transparent;border-top-color:#22d3ee;border-right-color:#a78bfa;animation:nllXoay .9s linear infinite}",
    "@keyframes nllXoay{to{transform:rotate(360deg)}}",
    ".nll-song{display:none;align-items:center;justify-content:center;gap:4px;height:22px;flex:none;margin:-2px 0 0}",
    ".nll:has(.nll-mic.nghe):not(.gon) .nll-song{display:flex}",
    ".nll-song i{display:block;width:4px;height:6px;border-radius:3px;background:linear-gradient(180deg,#ffb37a,#ec4899);animation:nllSong 1s ease-in-out infinite}",
    ".nll-song i:nth-child(2){animation-delay:.12s}.nll-song i:nth-child(3){animation-delay:.24s;background:linear-gradient(180deg,#ff7ab6,#a78bfa)}.nll-song i:nth-child(4){animation-delay:.36s;background:linear-gradient(180deg,#c4b5fd,#7c5cff)}.nll-song i:nth-child(5){animation-delay:.24s;background:linear-gradient(180deg,#ff7ab6,#a78bfa)}.nll-song i:nth-child(6){animation-delay:.12s}.nll-song i:nth-child(7){animation-delay:0s}",
    "@keyframes nllSong{0%,100%{height:5px;opacity:.6}50%{height:20px;opacity:1}}",
    ".nll-cau{font-size:18.5px;font-weight:650;color:#fff;text-shadow:0 0 18px rgba(255,122,182,.18)}.nll-cau.mo{color:#9ea3b4;text-shadow:none}",
    ".nll-ds{gap:5px}.nll-ds li{position:relative;padding:6px 10px 6px 30px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);font-size:13.5px;animation:nllVao .25s ease-out both}",
    ".nll-ds li::before{content:'';position:absolute;left:13px;top:13px;width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#ffb37a,#a78bfa)}",
    ".nll-ds li.ok::before{content:'✓';left:9px;top:7px;width:15px;height:15px;display:grid;place-items:center;font-size:10px;font-weight:800;color:#0b1a12;background:linear-gradient(135deg,#4ade80,#22d3ee)}",
    ".nll-ds li.nll-chan{background:none;border:0;padding:2px 10px;font-size:12px;color:#8d93a6}.nll-ds li.nll-chan::before{display:none}",
    ".nll-ds li.hong{color:#ffb4ac;background:rgba(239,68,68,.08);border-color:rgba(239,68,68,.25)}.nll-ds li.hong::before{content:'!';left:9px;top:7px;width:15px;height:15px;display:grid;place-items:center;font-size:10px;font-weight:800;color:#fff;background:linear-gradient(135deg,#f87171,#ec4899)}",
    ".nll-ds li.kq{color:#fff;font-weight:600;background:linear-gradient(90deg,rgba(255,138,61,.16),rgba(124,92,255,.14));border-color:rgba(255,138,61,.35)}.nll-ds li.kq::before{content:'★';left:9px;top:7px;width:15px;height:15px;display:grid;place-items:center;font-size:9px;color:#fff;background:linear-gradient(135deg,#ff8a3d,#ec4899)}",
    ".nll,.nll-ds{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}",
    "@keyframes nllVao{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}",
    ".nll-hoi{border:1px solid rgba(255,154,92,.7);background:linear-gradient(135deg,rgba(255,122,47,.16),rgba(236,72,153,.12));box-shadow:0 0 24px -8px rgba(255,122,47,.6)}",
    ".nll button{border-color:rgba(255,255,255,.1);background:rgba(255,255,255,.06);border-radius:12px}.nll button:hover{background:rgba(255,255,255,.12)}",
    ".nll button.chinh{background:linear-gradient(135deg,#ff7a2f,#e23f7c);border-color:transparent;box-shadow:0 6px 16px -6px rgba(255,90,60,.7)}.nll button.chinh:hover{filter:brightness(1.08);background:linear-gradient(135deg,#ff7a2f,#e23f7c)}",
    ".nll .nll-ic{color:#b8bccb}.nll .nll-ic:hover,.nll .nll-ic[aria-expanded=true]{background:rgba(255,255,255,.1)}.nll .nll-ic.do{background:linear-gradient(135deg,#ef4444,#be123c)}",
    ".nll input[type=text]{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:14px;transition:border-color .15s,box-shadow .15s}",
    ".nll input[type=text]:focus{outline:none;border-color:rgba(255,138,61,.8);box-shadow:0 0 0 3px rgba(255,138,61,.18),0 0 18px -4px rgba(236,72,153,.5)}",
    ".nll form .nll-ic{background:linear-gradient(135deg,#ff7a2f,#e23f7c);color:#fff;border-radius:10px}.nll form .nll-ic:hover{filter:brightness(1.1);background:linear-gradient(135deg,#ff7a2f,#e23f7c)}",
    ".nll-chinh{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08)}.nll select{background:rgba(10,11,17,.8);border-color:rgba(255,255,255,.12)}",
    ".nll-pill.bat{background:linear-gradient(135deg,#ff7a2f,#e23f7c);border-color:transparent;box-shadow:0 4px 14px -4px rgba(236,72,153,.6)}",
    /* (21/12/2026, chủ: "màu đen hơi tối và buồn, chuyển tone khác") TÔNG SÁNG: kính trắng ánh cam đào - hồng - tím nhạt, chữ đậm dễ đọc */
    ".nll{color-scheme:light;color:#1d2140;background:radial-gradient(120% 90% at 0% 0%,rgba(255,170,110,.38),transparent 55%),radial-gradient(110% 90% at 100% 0%,rgba(255,140,200,.30),transparent 55%),radial-gradient(130% 100% at 100% 100%,rgba(150,130,255,.30),transparent 60%),linear-gradient(160deg,#fffaf5,#fff4fa 50%,#f6f3ff)}",
    ".nll-noi{box-shadow:0 22px 50px -14px rgba(120,60,140,.35),0 0 0 1px rgba(255,255,255,.6),0 0 36px -10px rgba(255,107,53,.35)}",
    ".nll-giua b{background:linear-gradient(90deg,#f0600f,#e0337a 55%,#7c4dff);-webkit-background-clip:text;background-clip:text;color:transparent}.nll.gon .nll-giua b{color:#6b6f86}.nll.gon .nll-giua>span{color:#1d2140}",
    ".nll-cau{color:#141833;text-shadow:none}.nll-cau.mo{color:#7a7f96}",
    ".nll-ds{color:#2a2f4d}.nll-ds li{background:rgba(255,255,255,.75);border:1px solid rgba(124,92,255,.14);box-shadow:0 1px 2px rgba(60,40,120,.05)}",
    ".nll-ds li.ok::before{color:#fff;background:linear-gradient(135deg,#22c55e,#06b6d4)}",
    ".nll-ds li.hong{color:#b42318;background:rgba(254,226,226,.85);border-color:rgba(239,68,68,.3)}",
    ".nll-ds li.kq{color:#1d2140;background:linear-gradient(90deg,rgba(255,180,120,.35),rgba(196,170,255,.35));border-color:rgba(255,122,47,.4)}",
    ".nll-ds li.nll-chan{color:#7a7f96;background:none;box-shadow:none}",
    ".nll button{color:#1d2140;background:rgba(255,255,255,.8);border-color:rgba(124,92,255,.18)}.nll button:hover{background:#fff}",
    ".nll button.chinh{color:#fff}",
    ".nll .nll-ic{color:#5b6080;background:transparent;border:0}.nll .nll-ic:hover,.nll .nll-ic[aria-expanded=true]{background:rgba(124,92,255,.12);color:#2a2f4d}.nll .nll-ic.do{color:#fff}",
    ".nll input[type=text]{color:#1d2140;background:rgba(255,255,255,.88);border:1px solid rgba(124,92,255,.22)}.nll input::placeholder{color:#8a8fa6}",
    ".nll input[type=text]:focus{border-color:#ff7a2f;box-shadow:0 0 0 3px rgba(255,122,47,.18),0 0 16px -4px rgba(236,72,153,.35)}",
    ".nll form .nll-ic{color:#fff}",
    ".nll-hoi{color:#3a1d0a;background:linear-gradient(135deg,rgba(255,214,180,.7),rgba(255,200,225,.6));border-color:rgba(255,122,47,.6)}.nll-hoi-goi{color:#9a5a32}",
    ".nll-chinh{background:rgba(255,255,255,.7);border:1px solid rgba(124,92,255,.15)}.nll select{color:#1d2140;background:#fff;border-color:rgba(124,92,255,.22)}.nll-chan{color:#6b6f86}",
    ".nll,.nll-ds{scrollbar-color:rgba(124,92,255,.3) transparent}",
    ".nll-phep{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.8);border:1px solid rgba(255,122,47,.35);box-shadow:0 4px 14px -8px rgba(255,90,60,.45)}",
    ".nll-khoa{font-size:18px;flex:none}.nll-phep-chu{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.nll-phep-chu b{font-size:14px}.nll-phep-chu small{font-size:12px;color:#6b6f86}.nll .nll-phep>button.chinh{flex:none;padding:6px 14px;min-height:34px}",
    ".nll .nll-lk{display:inline;border:0;background:none;padding:0;min-height:0;font-size:12px;font-weight:600;color:#e0337a;text-decoration:underline;cursor:pointer}.nll .nll-lk:hover{background:none;color:#7c4dff}",
    ".nll-rieng summary{cursor:pointer;font-weight:600;font-size:13.5px;color:#2a2f4d}.nll-rieng ul{margin-top:6px}",
    ".nll-ds li.hieu{color:#4b2a8a;font-weight:600;background:linear-gradient(90deg,rgba(196,170,255,.35),rgba(255,200,225,.3));border-color:rgba(124,92,255,.3)}.nll-ds li.hieu::before{content:'💡';left:8px;top:5px;width:16px;height:16px;background:none;font-size:12px;display:grid;place-items:center}",
    "@media (prefers-reduced-motion:reduce){.nll-noi:has(.nll-mic.nghe),.nll-noi:has(.nll-mic.lam),.nll .nll-mic.nghe,.nll .nll-mic.lam::after,.nll-song i,.nll-ds li{animation:none}}"
  ].join("\n");

  function $(s) { return S.khung && S.khung.querySelector(s); }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function cuaSo() { return S.pip && !S.pip.closed ? S.pip : window; }       // hẹn giờ theo khung nổi: thẻ TISA BOT bị che thì trình duyệt làm chậm đồng hồ của nó
  function hen(f, ms) { return cuaSo().setTimeout(f, ms); }
  function goi(d, b) { return fetch(API + d, { method: b ? "POST" : "GET", headers: b ? { "Content-Type": "application/json" } : {}, body: b ? JSON.stringify(b) : undefined }); }
  function json(d, b) { return goi(d, b).then(function (r) { return r.json(); }); }

  // ---------------------------------------------------------------- khung
  function dung() {
    var k = D.createElement("div"); k.className = "nll"; k.setAttribute("role", "region"); k.setAttribute("aria-label", "Nói là làm");
    var ic = function (a, t, d, lop) { return "<button type='button' class='nll-ic" + (lop ? " " + lop : "") + "' data-a='" + a + "' title='" + t + "' aria-label='" + t + "'><svg viewBox='0 0 24 24' aria-hidden='true'>" + d + "</svg></button>"; };
    k.innerHTML = "<div class='nll-dau'><button type='button' class='nll-mic' data-a='mic' aria-label='Bật hoặc tắt micro' title='Bật hoặc tắt micro'>" + MIC + "</button><div class='nll-giua'><b data-o='tt'>Nói là làm</b><span data-o='ngan'></span></div>" +
      "<div class='nll-co'><button type='button' class='chinh' data-a='co'>Có</button><button type='button' data-a='khong'>Không</button></div>" +
      ic("dung", "Dừng việc đang làm", "<rect x='7' y='7' width='10' height='10' rx='1.5' fill='currentColor'/>", "do") +
      ic("tdm", "Tạm dừng mic, việc vẫn chạy", "<path d='M15 9.4V5a3 3 0 0 0-5.9-.8M9 9v2a3 3 0 0 0 5.1 2.1M19 11a7 7 0 0 1-1.2 3.9M5 11a7 7 0 0 0 11.5 5.4M12 18v3M3 3l18 18'/>", "tdm") +
      ic("chinh", "Cài đặt giọng nói", "<path d='M4 7h10M18 7h2M4 17h2M10 17h10'/><circle cx='16' cy='7' r='2'/><circle cx='8' cy='17' r='2'/>") +
      ic("gon", "Thu nhỏ thành một thanh", "") +
      ic("an", "Ẩn khung, micro vẫn nghe", "<path d='M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6 0 9.5 7 9.5 7a17 17 0 0 1-3 3.8M6.5 6.6A16.5 16.5 0 0 0 2.5 12s3.5 7 9.5 7a9.5 9.5 0 0 0 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2'/>") + "</div>" +
      "<div class='nll-song' aria-hidden='true'><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>" +
      "<div data-o='phep' hidden></div>" +
      "<div class='nll-chinh' data-o='chinh' hidden><label data-o='lg'>Giọng nói <select data-o='giong'></select></label><label>Em đọc trả lời <button type='button' data-a='am'></button></label><small class='nll-chan' data-o='may'></small><details class='nll-rieng'><summary>Quyền điều khiển &amp; riêng tư</summary><ul class='gy nll-chan' data-o='ct'></ul></details><button type='button' data-a='tat'>Tắt hẳn, ngừng nghe</button></div>" +
      "<div class='nll-cau mo' data-o='cau' aria-live='polite'></div>" +
      "<div class='nll-hoi' data-o='hoi' role='alertdialog' aria-label='Cần anh trả lời' hidden><p></p><div class='nll-hang'><button type='button' class='chinh' data-a='co'>Có, làm đi</button><button type='button' data-a='khong'>Không</button></div><small class='nll-hoi-goi'>Hoặc nói \"ừ, làm đi\" / \"không\"</small></div>" +
      "<ul class='nll-ds' data-o='ds' aria-live='polite'></ul>" +
      "<form data-o='f'><input type='text' placeholder='Hoặc gõ lệnh ở đây' aria-label='Gõ lệnh' autocomplete='off'><button type='submit' class='nll-ic' aria-label='Làm' title='Làm'><svg viewBox='0 0 24 24' aria-hidden='true'><path d='M12 19V5M6 11l6-6 6 6'/></svg></button></form>";
    k.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-a]"); if (!b) return;
      var a = b.getAttribute("data-a");
      if (a === "mic") { if (S.tamDung) tamDung(false); else if (S.nghe) tatMic(); else batMic(); }
      else if (a === "tdm") tamDung(!S.tamDung);
      else if (a === "co" || a === "khong") traLoi(a === "co");
      else if (a === "dung") dungViec();
      else if (a === "tat") dong();
      else if (a === "chinh") { S.chinh = !S.chinh; ve(); }
      else if (a === "gon") datGon(!S.gon);
      else if (a === "an") anKhung();
      else if (a === "phep") choPhep();
      else if (a === "quyen") moQuyen(b.getAttribute("data-m"));
      else if (a === "lai") xem();
      else if (a === "am") { S.am = !S.am; localStorage.setItem("tisa.nll.am", S.am ? "1" : "0"); if (!S.am) imLang(); if (S.song && S.song.loa) S.song.loa.muted = !S.am; ve(); }
    });
    k.querySelector("select").addEventListener("change", function (e) {
      var g = e.target.value; S.tt.giong = g;
      json("giong", { giong: g }).then(function () { tatMic(); batMic("Dạ, giọng mới của em đây."); });
    });
    k.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); var i = k.querySelector("input"), v = i.value.trim(); if (v) { i.value = ""; nhan(v); } });
    k.querySelector("input").addEventListener("focus", function () { chuanBi(true); });
    return k;
  }
  function ve() {
    var p = D.getElementById("nllPill"); if (p) { p.classList.toggle("bat", S.bat); p.setAttribute("aria-pressed", S.bat); }
    if (!S.khung) return;
    if (!S.nghe) S.tamDung = false;
    var m = $(".nll-mic"); m.className = "nll-mic" + (S.ban ? " lam" : S.nghe && !S.tamDung ? " nghe" : ""); m.setAttribute("aria-pressed", S.nghe && !S.tamDung);
    var td = $("[data-a=tdm]"), tdt = S.tamDung ? "Nghe lại" : "Tạm dừng mic, việc vẫn chạy";
    td.hidden = !(S.san && S.nghe); td.setAttribute("aria-pressed", !!S.tamDung); td.title = tdt; td.setAttribute("aria-label", tdt); S.khung.classList.toggle("tam", !!S.tamDung);
    var gs = $("[data-o=giong]"); $("[data-o=lg]").hidden = !(S.tt.song && S.san);
    if (!gs.options.length && S.tt.cac_giong) S.tt.cac_giong.forEach(function (g) { var o = D.createElement("option"); o.value = g; o.textContent = TEN_GIONG[g] || g; gs.appendChild(o); });
    if (S.tt.giong) gs.value = S.tt.giong;
    var tt = S.song && !S.song.san ? "Đang nối..." : S.hoi ? "Em hỏi anh" : S.ban ? "Đang làm..." : S.tamDung ? "Mic tạm dừng" : S.nghe ? "Đang nghe" : "Micro đang tắt";
    $("[data-o=tt]").textContent = tt;
    S.khung.classList.toggle("gon", !!S.gon && S.san !== false); S.khung.classList.toggle("hoi", !!S.hoi); S.khung.classList.toggle("cd", !!S.chinh && !S.hoi);
    $("[data-a=chinh]").setAttribute("aria-expanded", !!S.chinh); $("[data-o=chinh]").hidden = !S.chinh; $("[data-a=tat]").hidden = !S.san; var rg = $(".nll-rieng"); if (rg && S.chinh && !S.san) rg.open = true;
    var g = $("[data-a=gon]"), gt = S.gon ? "Mở rộng khung" : "Thu nhỏ thành một thanh"; g.title = gt; g.setAttribute("aria-label", gt);
    g.firstChild.innerHTML = S.gon ? "<path d='M6 9l6 6 6-6'/>" : "<path d='M6 15l6-6 6 6'/>";
    if (p) { var an = S.bat && S.an, ch = an ? (S.hoi ? "Em chờ anh trả lời, bấm để hiện" : S.tamDung ? "Mic tạm dừng, bấm để hiện" : S.ban ? "Đang làm, bấm để hiện" : S.nghe ? "Đang nghe, bấm để hiện" : "Bấm để hiện khung") : "Nói là làm"; if (p.lastChild.textContent !== ch) p.lastChild.textContent = ch; p.classList.toggle("an", !!an); }
    ngan();
    $("[data-o=may]").textContent = S.tt.may ? "Điều khiển " + S.tt.may : "";
    $("[data-a=am]").textContent = S.am ? "Đang bật" : "Đang tắt";
    $("[data-a=dung]").hidden = !S.ban;
    var h = $("[data-o=hoi]"); h.hidden = !S.hoi; if (S.hoi) h.querySelector("p").textContent = S.hoi.chu;
  }
  var TEN_GIONG = { juniper: "Juniper", maple: "Maple", spruce: "Spruce", ember: "Ember", vale: "Vale", breeze: "Breeze", arbor: "Arbor", sol: "Sol", cove: "Cove" };
  function cau(t, mo) { var c = $("[data-o=cau]"); if (c) { c.textContent = t; c.classList.toggle("mo", !!mo); S.chuNgan = mo ? "" : t; ngan(); } }
  function ngan() { var e = $("[data-o=ngan]"); if (e) e.textContent = S.hoi ? S.hoi.chu : S.chuNgan || "Nói là làm"; }       // dòng chữ khi khung thu thành một thanh
  function dong1(t, lop) { var d = $("[data-o=ds]"); if (!d) return; if (lop !== "nll-chan") { S.chuNgan = t; ngan(); } var l = D.createElement("li"); l.textContent = t; if (lop) l.className = lop; d.appendChild(l); while (d.children.length > 14) d.removeChild(d.firstChild); d.scrollTop = d.scrollHeight; }
  var GOI_Y = "Ví dụ: \"mở Zalo\", \"cuộn xuống\", \"bấm nút Lưu\", \"tìm báo giá tháng 12\".";

  // ---------------------------------------------------------------- mở, quyền
  var CAO = 290, CAO_GON = 58, RONG = 350;
  function mo() {
    if (S.bat && S.an) { S.an = false; moKhung(); ve(); return; }
    if (S.bat) { dong(); return; }
    if (!D.getElementById("nllCss")) { var c = D.createElement("style"); c.id = "nllCss"; c.textContent = CSS; D.head.appendChild(c); }
    S.bat = true; S.an = false; S.chinh = false; S.khung = dung(); S.truoc = []; S.hongSong = ""; S.lanNoi = 0; S.chuNgan = "";
    moKhung();
    cau(GOI_Y, true); ve(); xem(true);
  }
  function canPhep() { return !S.tt.dong_y || (S.tt.song && !S.tt.dong_y_song); }
  function moKhung() {
    var pip = window.documentPictureInPicture;
    S.gon = localStorage.getItem("tisa.nll.gon") === "1" && !canPhep();
    if (!pip || !pip.requestWindow) { trongTrang(); return; }
    // phải gọi ngay trong cú bấm, đợi gì trước đó là trình duyệt từ chối
    pip.requestWindow({ width: RONG, height: S.gon ? CAO_GON : CAO }).then(function (w) {
      if (!S.bat || S.an) { w.close(); return; }
      S.pip = w; w.document.title = "TISA BOT - Nói là làm";
      var s = w.document.createElement("style"); s.textContent = "html,body{margin:0;height:100%;background:#fff6f8;overflow:hidden}" + CSS; w.document.head.appendChild(s);
      w.document.documentElement.lang = "vi"; w.document.body.appendChild(S.khung);
      var v = D.getElementById("nllNoi"); if (v) v.remove();
      var theo = function () { if (S.pip === w && w.innerHeight) { S.gon = w.innerHeight < 120; ve(); } };      // người dùng tự kéo nhỏ khung cũng thành một thanh
      w.addEventListener("resize", theo); theo();
      w.addEventListener("pagehide", function () { if (S.pip === w) { S.pip = null; dong(); } });
    }).catch(trongTrang);
  }
  function coKhung(cao) {
    var w = S.pip; if (!w || w.closed) return;
    try { w.resizeTo(RONG + (w.outerWidth - w.innerWidth), cao + (w.outerHeight - w.innerHeight)); } catch (e) {}
  }
  function datGon(g) { S.gon = g; S.chinh = false; localStorage.setItem("tisa.nll.gon", g ? "1" : "0"); coKhung(g ? CAO_GON : CAO); ve(); }
  // Ẩn: cất khung đi, micro vẫn nghe. Nút cam cạnh ô chat đổi chữ để biết đang nghe, bấm vào là khung hiện lại.
  function anKhung() {
    if (!S.bat || S.an) return;
    S.an = true; S.chinh = false;
    var w = S.pip, v = D.getElementById("nllNoi"); S.pip = null;
    D.adoptNode(S.khung); if (w && !w.closed) w.close(); if (v) v.remove();
    ve(); setTimeout(function () { if (S.nghe && !S.song && !S.rec) chay(); }, 300);       // hẹn giờ của khung vừa đóng mất theo
  }
  function trongTrang() { if (!S.bat || S.an || D.getElementById("nllNoi")) return; var b = D.createElement("div"); b.id = "nllNoi"; b.className = "nll-noi"; b.appendChild(S.khung); D.body.appendChild(b); }
  function dong() {
    if (!S.bat) return;
    S.bat = false; S.an = false; tatMic(); imLang(); if (S.ban) dungViec();
    var w = S.pip, v = D.getElementById("nllNoi"); S.pip = null; S.khung = null; S.hoi = null; S.ban = false;
    if (w && !w.closed) w.close(); if (v) v.remove(); ve();
  }
  function xem(lanDau) {
    return json("trang-thai").then(function (t) {
      if (!S.khung) return;
      S.tt = t; var p = $("[data-o=phep]"), h = "";
      if (!t.ok) h = "<p>" + esc(t.loi || "Không dùng được tính năng này.") + "</p>";
      else if (!t.ho_tro) h = "<p>Máy đang chạy TISA BOT không điều khiển được (cần Mac hoặc Windows).</p>";
      else if (!t.tro_nang || !t.man_hinh) {
        var m = !t.tro_nang ? ["tro-nang", "Trợ năng"] : ["man-hinh", "Ghi màn hình"];
        h = "<p><b>Còn một bước: bật quyền " + m[1] + "</b></p><p class='nll-chan'>Bấm nút dưới, gạt bật dòng của TISA BOT trong bảng hiện ra, rồi quay lại bấm Kiểm tra lại.</p><div class='nll-hang' style='margin-top:8px'><button type='button' class='chinh' data-a='quyen' data-m='" + m[0] + "'>Mở bảng quyền</button><button type='button' data-a='lai'>Kiểm tra lại</button></div>";
      } else if (!t.dong_y || (t.song && !t.dong_y_song) || t.muc === "tat" || t.dung) {
        S.chiTiet = "<li>" + (t.song ? "Khi micro bật, tiếng nói được gửi thẳng tới ChatGPT (gói ChatGPT của anh) để nghe hiểu và trả lời bằng giọng ChatGPT. Trình duyệt cũng nghe song song để bắt chữ nhanh hơn (Chrome dùng dịch vụ của Google). Tắt micro là ngừng gửi cả hai." : "Giọng nói được trình duyệt đổi thành chữ (Chrome dùng dịch vụ của Google).") + "</li><li>Các câu lệnh gần đây được ghi lại trên máy này để xem lại khi có lỗi.</li><li>Tên các nút, chữ trong ô nhập và khi cần là ảnh của cửa sổ đang mở được gửi cho AI anh đang dùng (ChatGPT hoặc Claude) để biết bấm vào đâu.</li><li>Gửi, đăng, xóa: luôn hỏi lại anh trước. Tiền và mật khẩu: không đụng tới.</li>";      // (21/12/2026, chủ: "gom phần xác nhận cho gọn vào nút cài đặt") lời giải thích dài nằm trong ⚙ Cài đặt
        h = "<div class='nll-phep'><span class='nll-khoa' aria-hidden='true'>🔒</span><span class='nll-phep-chu'><b>Cho TISA BOT làm theo lời anh?</b><small>Gửi, đăng, xóa luôn hỏi trước · <button type='button' class='nll-lk' data-a='chinh'>Chi tiết</button></small></span><button type='button' class='chinh' data-a='phep'>Cho phép</button></div>";
      }
      if (!S.chiTiet) S.chiTiet = "<li>" + (t.song ? "Khi micro bật, tiếng nói được gửi tới ChatGPT (gói ChatGPT của anh) để nghe hiểu và trả lời. Chrome cũng nghe song song để bắt chữ nhanh hơn." : "Giọng nói được trình duyệt đổi thành chữ.") + "</li><li>Câu lệnh gần đây được ghi trên máy này để xem lại khi có lỗi.</li><li>Tên nút, chữ và khi cần là ảnh cửa sổ đang mở được gửi cho AI để biết bấm vào đâu.</li><li>Gửi, đăng, xóa: luôn hỏi lại anh trước. Tiền và mật khẩu: không đụng tới.</li>";
      var ct = $("[data-o=ct]"); if (ct) ct.innerHTML = S.chiTiet;
      p.innerHTML = h; p.hidden = !h; $("[data-o=cau]").hidden = !!h; $("[data-o=f]").hidden = !!h;
      S.san = !h; ve();
      if (S.san) { chuanBi(true); if (!S.nghe) batMic(); }
      else if (!lanDau) tatMic();
    }).catch(function () { cau("Chưa nối được máy chủ TISA BOT. Anh thử tải lại trang.", true); });
  }
  function choPhep() { coKhung(CAO); json("cho-phep", {}).then(function () { return xem(); }); }
  function moQuyen(m) {
    fetch("/may-ai/cai-dat-quyen", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quyen: m, loai: m }) }).catch(function () {});
  }

  // ---------------------------------------------------------------- nghe
  function batMic(chao) {
    if (!S.bat || S.nghe || !S.san) return;
    if (S.tt.song && !S.hongSong && window.RTCPeerConnection && navigator.mediaDevices) { S.nghe = true; moSong(typeof chao === "string" ? chao : ""); ve(); return; }
    if (!SR) { cau("Trình duyệt này chưa nghe được giọng nói. Anh mở TISA BOT bằng Chrome hoặc Edge, hoặc gõ lệnh ở ô dưới.", true); return; }
    S.nghe = true; S.hongMic = 0; ve(); chay();
  }
  function chay() {
    if (!S.nghe || S.noi || S.rec || S.tamDung) return;
    var r = new SR(); r.lang = "vi-VN"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    S.rec = r; S.da = {}; S.cu = "";
    var luc = Date.now();
    r.onresult = function (e) {
      if (S.rec !== r || S.noi) return;
      var chu = "", xong = true, cuoi = -1;
      for (var i = 0; i < e.results.length; i++) {
        if (S.da[i] === true) continue;
        var t = e.results[i][0].transcript.trim(), truoc = S.da[i];
        if (typeof truoc === "string") {          // câu này đã gửi từ lúc còn nghe dở: chỉ lấy phần nói thêm
          var them = t.toLowerCase().indexOf(truoc.toLowerCase()) === 0 ? t.slice(truoc.length).trim() : "";
          if (e.results[i].isFinal) S.da[i] = true;
          if (!them) continue;
          t = S.coBuoc || !S.ban ? them : t;      // chưa kịp làm bước nào thì làm lại theo câu đầy đủ
        }
        if (t) chu += (chu ? " " : "") + t;
        if (!e.results[i].isFinal) xong = false;
        cuoi = i;
      }
      if (!chu) return;
      S.hongMic = 0;
      if (!S.cu) { chuanBi(); imLang(); }
      cau(chu);
      if (chu === S.cu && !xong) return;
      S.cu = chu;
      cuaSo().clearTimeout(S.hen);
      var do_ = /(^|\s)(và|rồi|là|thì|cho|với|của|vào|nhắn|gửi|mở|tìm|gõ|bấm|viết|trong|ở|tên|đến|tới)$/i.test(chu);
      S.hen = hen(function () {
        for (var j = 0; j <= cuoi; j++) if (S.da[j] !== true) S.da[j] = e.results[j].isFinal ? true : e.results[j][0].transcript.trim();
        S.cu = ""; nhan(chu);
      }, xong ? (do_ ? 900 : 60) : (do_ ? 1600 : 700));
    };
    r.onerror = function (e) {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { S.nghe = false; cau("Micro đang bị chặn. Bấm biểu tượng ổ khóa cạnh địa chỉ trang, chọn Cho phép Micro, rồi bấm nút micro lại.", true); ve(); }
      else if (e.error === "audio-capture") { S.nghe = false; cau("Em không thấy micro nào trên máy này.", true); ve(); }
      else if (e.error === "network") { S.hongMic = (S.hongMic || 0) + 1; }
    };
    r.onend = function () {
      if (S.rec === r) S.rec = null;
      if (Date.now() - luc < 800) S.hongMic = (S.hongMic || 0) + 1;
      if (S.hongMic > 6) { S.nghe = false; S.hongMic = 0; cau("Trình duyệt không nghe được lúc này (có thể mất mạng hoặc nơi khác đang dùng micro). Bấm micro để thử lại.", true); ve(); return; }
      if (S.nghe && !S.noi) hen(chay, S.hongMic ? 600 : 80);      // Chrome tự ngắt sau một lúc im lặng: nối lại
    };
    try { r.start(); } catch (x) { S.rec = null; S.hongMic = (S.hongMic || 0) + 1; if (S.hongMic < 7) hen(chay, 600); }
  }
  function nghiMic() { var r = S.rec; S.rec = null; cuaSo().clearTimeout(S.hen); S.cu = ""; if (r) try { r.abort(); } catch (e) {} }
  function tatMic() { S.nghe = false; S.tamDung = false; nghiMic(); dongSong(); ve(); }
  // (22/12/2026, chủ) Tạm dừng mic: giao việc xong, nói chuyện với người bên cạnh mà máy không nghe nhầm thành lệnh.
  // Việc đang làm vẫn chạy, giọng em vẫn đọc kết quả. Chỉ câm micro (không cắt ChatGPT) nên bấm lại là nghe ngay.
  function tamDung(co) {
    co = !!co;
    if (!S.bat || co === !!S.tamDung) return;
    if (co && !S.nghe) return;
    S.tamDung = co;
    var g = S.song;
    if (g) {
      if (g.mic) g.mic.getAudioTracks().forEach(function (t) { t.enabled = !co; });
      if (co && g.sr) { var r = g.sr; g.sr = null; try { r.abort(); } catch (e) {} }
      json("tam-dung", { co: co }).catch(function () {});
      if (!co) ngheNhanh(g);
    } else if (co) nghiMic();
    else hen(chay, 60);
    cau(co ? "Mic đang tạm dừng: anh cứ nói chuyện, em không nghe. Việc đang làm vẫn chạy. Bấm nút mic để em nghe lại." : "Em nghe lại rồi, anh nói đi.", co);
    ve();
  }

  // ---------------------------------------------------------------- giọng ChatGPT: âm thanh đi thẳng trình duyệt - OpenAI, máy chủ chỉ chuyển gói bắt tay và đưa sự kiện
  function moSong(chao) {
    var g = S.song = { san: false, huy: new AbortController() };
    var con = function () { return S.song === g && S.khung; };
    var audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
    var dev = window.TISAAudioDevices;
    cau("Đang nối giọng ChatGPT, khoảng 2 giây...", true);
    g.loa = new Audio(); g.loa.autoplay = true; g.loa.muted = !S.am;
    (dev && dev.getMic ? dev.getMic(audio) : navigator.mediaDevices.getUserMedia({ audio: audio })).then(function (m) {
      if (!con()) { m.getTracks().forEach(function (t) { t.stop(); }); return; }
      g.mic = m;
      if (S.tamDung) m.getAudioTracks().forEach(function (t) { t.enabled = false; });      // nối lại trong lúc đang tạm dừng: vẫn câm
      var pc = g.pc = new RTCPeerConnection();
      pc.addTransceiver(m.getAudioTracks()[0], { direction: "sendrecv", streams: [m] });
      pc.createDataChannel("oai-events");
      pc.ontrack = function (e) {
        g.loa.srcObject = e.streams && e.streams[0] ? e.streams[0] : new MediaStream([e.track]);
        if (dev && dev.applySpeaker) try { dev.applySpeaker(g.loa); } catch (x) {}
        var p = g.loa.play(); if (p && p.catch) p.catch(function () {});
      };
      pc.onconnectionstatechange = function () {
        if (!con()) return;
        if (pc.connectionState === "connected") { if (S.tamDung) json("tam-dung", { co: true }).catch(function () {}); g.san = true; S.lanNoi = 0; cau(GOI_Y, true); ve(); ngheNhanh(g); if (SR) doTieng(g); }
        else if (pc.connectionState === "failed") matSong(g, "ngat", "");
      };
      return pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () {
        return new Promise(function (xong) {
          if (pc.iceGatheringState === "complete") return xong();
          setTimeout(xong, 700); pc.onicegatheringstatechange = function () { if (pc.iceGatheringState === "complete") xong(); };
        });
      }).then(function () {
        if (!con()) return;
        return fetch(API + "song", { method: "POST", headers: { "Content-Type": "application/json" }, signal: g.huy.signal, body: JSON.stringify({ sdp: pc.localDescription.sdp, trang: D.title, chao: chao || "" }) }).then(function (r) {
          if (!r.ok || !r.body) return r.json().then(function (j) { matSong(g, "loi", j.loi || ""); });
          return docDong(r, function (x) {
            if (!con()) return;
            if (x.t === "sdp") pc.setRemoteDescription({ type: "answer", sdp: x.sdp }).catch(function () { matSong(g, "loi", ""); });
            else if (x.t === "nghi") matSong(g, x.ly_do, x.chu || "");
            else suKien(x);
          }).then(function () { matSong(g, "ngat", ""); });
        });
      });
    }).catch(function (e) {
      if (!con()) return;
      if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) { tatMic(); cau("Micro đang bị chặn. Bấm biểu tượng cạnh địa chỉ trang, chọn Cho phép Micro, rồi bấm nút micro lại.", true); }
      else if (e && e.name === "NotFoundError") { tatMic(); cau("Em không thấy micro nào trên máy này.", true); }
      else matSong(g, "ngat", "");
    });
  }
  // Trình duyệt nghe song song: chữ về sớm hơn ChatGPT Live hơn nửa giây nên lệnh quen làm được gần như ngay. Không có hoặc hỏng thì thôi, ChatGPT Live vẫn nghe.
  var SO_DOAN = 0;
  function ngheNhanh(g) {
    if (!SR || S.song !== g || g.sr || S.tamDung || (g.hongSR || 0) > 4) return;
    var r = g.sr = new SR(), lan = ++SO_DOAN, so = 0, luc = Date.now();
    r.lang = "vi-VN"; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = function (e) {
      if (S.song !== g || g.sr !== r || S.tamDung) return;
      g.hongSR = 0;
      var chu = "", xong = true;                          // một câu bị cắt thành nhiều mảnh (mảnh chắc, mảnh còn đoán): ghép hết lại
      for (var i = 0; i < e.results.length; i++) { chu += " " + e.results[i][0].transcript.trim(); if (!e.results[i].isFinal) xong = false; }
      json("song-nghe", { doan: String(lan), so: ++so, cau: chu.trim().split(/\s+/).join(" "), xong: xong }).catch(function () {});
    };
    r.onerror = function (e) { if (e.error !== "no-speech" && e.error !== "aborted") g.hongSR = (g.hongSR || 0) + 1; };
    r.onend = function () { if (g.sr === r) g.sr = null; if (Date.now() - luc < 800) g.hongSR = (g.hongSR || 0) + 1; if (S.song === g) { if (g.hongSR) setTimeout(function () { ngheNhanh(g); }, 900); else ngheNhanh(g); } };
    try { r.start(g.mic.getAudioTracks()[0]); } catch (x) { try { r.start(); } catch (y) { g.sr = null; g.hongSR = 9; } }
  }
  // Đo tiếng ngay trong luồng âm thanh để biết lúc nào người dùng thật sự ngừng nói (hẹn giờ của trang bị che chạy chậm nên không dùng được).
  var DO_TIENG = "class T extends AudioWorkletProcessor{constructor(){super();this.n=.004;this.l=0;this.d=0}process(i){var c=i[0][0];if(!c)return true;var s=0;for(var k=0;k<c.length;k++)s+=c[k]*c[k];s=Math.sqrt(s/c.length);this.n=s<this.n?this.n*.9+s*.1:Math.min(this.n*1.0008,.03);var to=s>Math.max(.006,this.n*3.2);this.l=to?0:this.l+c.length/sampleRate;if(to&&!this.d){this.d=1;this.port.postMessage(true)}else if(this.d&&this.l>.09){this.d=0;this.port.postMessage(false)}return true}}registerProcessor('tisa-do-tieng',T)";
  function doTieng(g) {
    try {
      var AC = window.AudioContext, ac = g.ac = new AC(), u = URL.createObjectURL(new Blob([DO_TIENG], { type: "text/javascript" }));
      ac.audioWorklet.addModule(u).then(function () {
        URL.revokeObjectURL(u); if (S.song !== g) return;
        var n = new AudioWorkletNode(ac, "tisa-do-tieng", { numberOfOutputs: 0 });
        n.port.onmessage = function (e) { if (S.song === g) json("song-nghe", { tieng: e.data }).catch(function () {}); };
        ac.createMediaStreamSource(g.mic).connect(n);
      }).catch(function () {});
    } catch (e) {}
  }
  function dongSong() {
    var g = S.song; if (!g) return; S.song = null;
    if (g.sr) { try { g.sr.abort(); } catch (e) {} g.sr = null; }
    if (g.ac) try { g.ac.close(); } catch (e) {}
    try { g.huy.abort(); } catch (e) {}
    if (g.mic) g.mic.getTracks().forEach(function (t) { t.stop(); });
    if (g.pc) try { g.pc.close(); } catch (e) {}
    if (g.loa) { try { g.loa.pause(); } catch (e) {} g.loa.srcObject = null; }
  }
  // Cuộc nói chuyện dứt: im lâu thì nghỉ, rớt mạng thì nối lại (tối đa 3 lần), ChatGPT không dùng được thì để trình duyệt nghe.
  function matSong(g, ly, chu) {
    if (S.song !== g || !S.khung) return;
    dongSong(); S.ban = false; S.hoi = null;
    if (ly === "im_lau") { S.nghe = false; cau("Lâu rồi không nghe anh nói nên em tắt micro. Bấm micro để nói tiếp.", true); ve(); return; }
    S.lanNoi = (S.lanNoi || 0) + 1;
    if (ly !== "loi" && S.lanNoi <= 3) { moSong(); ve(); return; }
    S.hongSong = chu || "Chưa nối được giọng ChatGPT"; S.nghe = false; S.lanNoi = 0;
    dong1(S.hongSong + ", em tạm nghe và đọc bằng trình duyệt.", "hong");
    batMic(); ve();
  }
  function docDong(r, f) {
    var rd = r.body.getReader(), gm = new TextDecoder(), dem = "";
    return (function doc() {
      return rd.read().then(function (x) {
        if (x.done) return;
        dem += gm.decode(x.value, { stream: true });
        var l = dem.split("\n"); dem = l.pop();
        l.forEach(function (s) { if (s.trim()) f(JSON.parse(s)); });
        return doc();
      });
    })();
  }

  // ---------------------------------------------------------------- nói lại (chỉ câu hỏi và câu trả lời; micro nghỉ trong lúc đó để không nghe chính mình)
  function giong() { var v = window.speechSynthesis ? speechSynthesis.getVoices() : []; return v.filter(function (x) { return /^vi/i.test(x.lang); })[0]; }
  function imLang() { if (window.speechSynthesis) speechSynthesis.cancel(); if (S.noi) { S.noi = false; if (S.nghe) hen(chay, 120); } }
  function noi(t) {
    if (S.song || !S.am || !t || !window.speechSynthesis) return;      // đang có giọng ChatGPT thì máy chủ đưa câu cho ChatGPT đọc
    var g = giong(); if (!g) return;
    speechSynthesis.cancel(); S.noi = true; nghiMic();
    var u = new SpeechSynthesisUtterance(t.slice(0, 260)); u.voice = g; u.lang = g.lang; u.rate = 1.12;
    var da = false, lan = ++S.lan, het = function () { if (da || lan !== S.lan) return; da = true; S.noi = false; if (S.nghe) hen(chay, 180); };
    u.onend = het; u.onerror = het; hen(het, 2500 + t.length * 95);
    speechSynthesis.speak(u);
  }

  // ---------------------------------------------------------------- làm
  var lanCb = 0;
  function chuanBi(ep) { if (!S.san || (!ep && Date.now() - lanCb < 1500)) return; lanCb = Date.now(); goi("chuan-bi", { trang: D.title }).catch(function () {}); }
  function nhan(t) {
    if (/^(?:em |tisa (?:bot )?)?(?:tạm dừng|tắt|ngừng|dừng|nghỉ|khóa|khoá|tạm tắt|tạm ngừng)(?: cái)? (?:mic|micro|mai|nghe)(?:\s|[.,!?]|$)/i.test(t.trim())) { tamDung(true); return; }      // việc đang làm vẫn chạy
    cau(t);
    if (S.song && S.song.san) { json("song-cau", { cau: t }).then(function (r) { if (!r.ok) lenh(t); }); return; }
    if (S.hoi && !/^(dừng|thôi|ngừng)/i.test(t)) {
      json("tra-loi", { id: S.hoi.id, cau: t }).then(function (r) { if (r.ok) { S.hoi = null; ve(); } else if (S.hoi) dong1("Anh nói \"có\" hoặc \"không\" giúp em."); });
      return;
    }
    lenh(t);
  }
  function traLoi(ok) { if (!S.hoi) return; var id = S.hoi.id; S.hoi = null; imLang(); ve(); json("tra-loi", { id: id, ok: ok }); }
  function dungViec() { imLang(); goi("dung", {}).catch(function () {}); }
  function lenh(t) {
    var so = S.so = (S.so || 0) + 1, ds = $("[data-o=ds]"); if (ds) ds.innerHTML = "";
    S.ban = true; S.hoi = null; S.coBuoc = false; ve();
    goi("lenh", { cau: t, trang: D.title, truoc: S.truoc.slice(-4) }).then(function (r) {
      if (!r.ok || !r.body) return r.json().then(function (j) { throw new Error(j.loi || "Máy chủ từ chối (" + r.status + ")."); });
      S.truoc.push(t);
      return docDong(r, function (x) { if (so === S.so && S.khung) suKien(x); });
    }).catch(function (e) { if (so === S.so && S.khung) dong1(e.message || "Mất kết nối.", "hong"); })
      .then(function () { if (so === S.so) { S.ban = false; S.hoi = null; ve(); } });
  }
  function suKien(x) {
    var ds;
    if (x.t === "nghe") { cau(x.chu); if (S.song && S.song.loa) S.song.loa.muted = !S.am; return; }
    if (x.t === "hieu") { if (x.cau) cau(x.cau); if (x.chu) dong1("Em hiểu: " + x.chu, "hieu"); return; }      // (21/12/2026) câu đã sửa chính tả + AI hiểu anh muốn gì
    if (x.t === "lam") { ds = $("[data-o=ds]"); if (ds) ds.innerHTML = ""; S.ban = true; S.hoi = null; S.coBuoc = false; cau(x.cau); ve(); return; }
    if (x.t === "cam_loa") { if (S.song && S.song.loa) S.song.loa.muted = x.co || !S.am; return; }
    if (x.t === "khung") { if (x.gt === "an") anKhung(); else if (x.gt === "dong") dong(); else if (x.gt === "tam_dung") tamDung(true); return; }
    if (x.t === "nhac") { dong1(x.chu); return; }
    if (x.t === "da_tra_loi") { S.hoi = null; ve(); return; }
    if (x.t === "ket_noi") { if (typeof window.TISAKetNoiTheoTen === "function") window.TISAKetNoiTheoTen(x.ten); return; }      // "kết nối Gmail": trang Kết nối tự mở đúng thẻ
    if (x.t === "noi_xong") { if (x.chu && !S.ban) dong1("Em: " + x.chu); return; }
    if (x.t === "het" && S.song) { S.ban = false; S.hoi = null; ve(); }
    if (x.t === "buoc") { S.coBuoc = true; dong1(x.chu + (x.gi ? ": " + x.gi : ""), x.ok ? "ok" : "hong"); /* dấu ✓ / ! do kiểu vẽ (21/12) */ }
    else if (x.t === "noi" || x.t === "cham") { dong1(x.chu); if (x.t === "noi") noi(x.chu); }
    else if (x.t === "hoi") { S.hoi = { id: x.id, chu: x.chu }; ve(); noi(x.chu); }
    else if (x.t === "xong") {
      S.hoi = null;
      if (x.chu) { dong1(x.chu, x.loi ? "hong" : "kq"); if (!x.dung) noi(x.dai ? "Việc lớn đã xong, kết quả ở trong khung." : x.chu); }
      if (x.ma) xem();
      ve();
    } else if (x.t === "het" && x.dau > 0) dong1("Bắt đầu làm sau " + String(x.dau).replace(".", ",") + " giây, xong sau " + String(x.tong).replace(".", ",") + " giây.", "nll-chan");
  }

  // ---------------------------------------------------------------- nút cạnh ô chat
  function nut() {
    var plus = D.getElementById("plusBtn"); if (!plus || !plus.parentNode) return;
    var b = D.getElementById("nllPill");
    if (!D.getElementById("nllCss")) { var c = D.createElement("style"); c.id = "nllCss"; c.textContent = CSS; D.head.appendChild(c); }
    if (!b) {
      b = D.createElement("button"); b.type = "button"; b.id = "nllPill"; b.className = "nll-pill"; b.innerHTML = MIC + "<span></span>"; b.lastChild.textContent = "Nói là làm";
      b.title = "Nói là làm: bật micro, ra lệnh bằng lời, máy làm ngay"; b.setAttribute("aria-label", b.title);
      b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); mo(); });
    }
    if (b.parentNode !== plus.parentNode) plus.parentNode.insertBefore(b, plus.nextSibling);
    b.classList.toggle("gon", plus.parentNode.clientWidth > 0 && plus.parentNode.clientWidth < 620);
  }
  window.TisaNoiLaLam = { mo: mo, dong: dong, _S: S, _lenh: nhan, _suKien: suKien, _ve: ve };
  // Chỉ hiện nút khi máy chủ có tính năng này và người đang đăng nhập là chủ máy (nhân viên bị từ chối nên không thấy nút).
  function dat(lan) {
    json("trang-thai").then(function (t) { if (t.auth_required) { setTimeout(function () { dat(0); }, 8000); return; } if (!t.ok || !t.ho_tro) return; S.tt = t; nut(); setInterval(nut, 2500); if (window.speechSynthesis) speechSynthesis.getVoices(); })
      .catch(function () { if (!(lan > 3)) setTimeout(function () { dat((lan > 0 ? lan : 0) + 1); }, 15000); });
  }
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", function () { dat(0); }); else dat(0);
})();
