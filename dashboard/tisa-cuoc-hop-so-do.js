/* Tóm tắt cuộc họp bằng hình: sơ đồ tư duy, sơ đồ cây, quy trình, dòng thời gian, bóc tách vấn đề, theo người, một trang.
   Vẽ thuần SVG từ bản tóm tắt có sẵn (không gọi AI ở đây), nên cùng một hình vừa xem trên trang vừa xuất được ra ảnh.
   Trang dùng: dashboard/tisa-cuoc-hop.html. Khổ hẹp (điện thoại) có cách xếp riêng để đọc được mà không phải phóng to. */
window.TISASoDo = (function () {
  "use strict";
  // Ảnh tải về vẽ bằng phông của máy: trình duyệt không cho ảnh SVG dùng phông web, đo bằng phông web thì ô lệch với chữ.
  var PHONG_MAY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', PHONG_WEB = '"Be Vietnam Pro", ' + PHONG_MAY, PHONG = PHONG_WEB, HEP = 640;
  // Phông web nạp trễ thì đo sai bề rộng chữ: chờ đủ phông rồi vẽ lại.
  function choPhong(f) { try { var ds = [400, 500, 600, 700].map(function (d) { return d + ' 14px "Be Vietnam Pro"'; }), CH = "aạơđ"; if (ds.every(function (x) { return document.fonts.check(x, CH); })) return; Promise.all(ds.map(function (x) { return document.fonts.load(x, CH); })).then(f, function () {}); } catch (e) {} }
  var SANG = { toi: false, nen: "#ffffff", the: "#f7f9fe", chu: "#172033", mo: "#5b6478", vien: "#ccd5e8", chinh: "#172f72", dam: { xanh: "#0b7a55", do: "#c81e1e", vang: "#8a5a0c", lam: "#1d4ed8", nhan: "#c2410c", xam: "#5b6478" } };
  var TOI = { toi: true, nen: "#131a3a", the: "#1b2450", chu: "#eef1ff", mo: "#a9b1d6", vien: "#3f4a90", chinh: "#3b56b8", dam: { xanh: "#34d399", do: "#f87171", vang: "#fbbf24", lam: "#7fb0ff", nhan: "#ff9a6b", xam: "#a9b1d6" } };
  // Màu nhánh: [nền ô có chữ trắng, nét vẽ khi trang sáng, nét vẽ khi trang tối]
  var NHANH = [["#2563eb", "#2563eb", "#7fb0ff"], ["#c2410c", "#c2410c", "#ff9a6b"], ["#0b7a55", "#0b7a55", "#34d399"], ["#7c3aed", "#7c3aed", "#b79bff"], ["#be185d", "#be185d", "#f58ac0"], ["#0e7490", "#0e7490", "#5fd3e6"], ["#8a5a0c", "#8a5a0c", "#fbbf24"], ["#475569", "#475569", "#a9b1d6"]];
  var LOAI = { chot: ["✓", "xanh", "Đã chốt"], viec: ["→", "lam", "Việc cần làm"], van_de: ["!", "do", "Vấn đề"], hoi: ["?", "nhan", "Cần hỏi lại"], luu_y: ["★", "vang", "Lưu ý"], y: ["", "xam", ""] };
  var TINH = { dang_ban: ["Đang bàn", "lam"], da_chot: ["Đã chốt", "xanh"], bo_ngo: ["Bỏ ngỏ", "do"] };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function gio(s) { s = Math.max(0, Math.floor(s || 0)); var h = Math.floor(s / 3600), p = Math.floor(s % 3600 / 60), g = s % 60, hai = function (n) { return (n < 10 ? "0" : "") + n; }; return (h ? h + ":" : "") + hai(p) + ":" + hai(g); }
  function r(n) { return Math.round(n * 10) / 10; }
  function net(i, M) { return NHANH[i % NHANH.length][M.toi ? 2 : 1]; }

  // ------------------------------------------------------------ chữ
  var but = document.createElement("canvas").getContext("2d");
  function rongChu(s, co, dam) { but.font = (dam || 400) + " " + co + "px " + PHONG; return but.measureText(s).width; }
  function gay(chu, rong, co, dam, tran) {
    var ra = [], dong = "";
    String(chu || "").split(/\s+/).filter(Boolean).forEach(function (t) {
      while (rongChu(t, co, dam) > rong && t.length > 1) { var n = t.length - 1; while (n > 1 && rongChu(t.slice(0, n), co, dam) > rong) n--; if (dong) { ra.push(dong); dong = ""; } ra.push(t.slice(0, n)); t = t.slice(n); }
      if (dong && rongChu(dong + " " + t, co, dam) > rong) { ra.push(dong); dong = t; } else dong = dong ? dong + " " + t : t;
    });
    if (dong) ra.push(dong);
    if (tran && ra.length > tran) { ra = ra.slice(0, tran); var c = ra[tran - 1]; while (c && rongChu(c + "…", co, dam) > rong) c = c.slice(0, -1); ra[tran - 1] = c.replace(/[\s,;:.]+$/, "") + "…"; }
    return ra.length ? ra : [""];
  }
  function LH(co) { return Math.round(co * 1.38); }
  function rongNhat(ds, co, dam) { return Math.max.apply(null, ds.map(function (d) { return rongChu(d, co, dam); })); }
  // o: { co, dam, mau, neo: start|middle|end, gach }. y là mép trên của khối chữ.
  function viet(ds, x, y, o) { var lh = LH(o.co); return '<text font-size="' + o.co + '" font-weight="' + (o.dam || 400) + '" fill="' + o.mau + '"' + (o.neo ? ' text-anchor="' + o.neo + '"' : "") + (o.gach ? ' text-decoration="line-through"' : "") + ">" + ds.map(function (d, i) { return '<tspan x="' + r(x) + '" y="' + r(y + i * lh + lh / 2 + o.co * 0.35) + '">' + esc(d) + "</tspan>"; }).join("") + "</text>"; }
  function o(x, y, w, h, rx, nen, vien, them) { return '<rect x="' + r(x) + '" y="' + r(y) + '" width="' + r(w) + '" height="' + r(h) + '" rx="' + rx + '" fill="' + nen + '"' + (vien ? ' stroke="' + vien + '"' : "") + (them || "") + "/>"; }
  function duong(d, mau, day, them) { return '<path d="' + d + '" fill="none" stroke="' + mau + '" stroke-width="' + (day || 1.6) + '" stroke-linecap="round" stroke-linejoin="round"' + (them || "") + "/>"; }
  function mui(x, y, huong, mau) { var d = huong === "xuong" ? [[-5, -8], [0, 0], [5, -8]] : [[-8, -5], [0, 0], [-8, 5]]; return duong("M" + d.map(function (p) { return r(x + p[0]) + " " + r(y + p[1]); }).join("L"), mau, 2); }
  function cham(x, y, loai, M, k) { var l = LOAI[loai]; k = k || 8; return '<circle cx="' + r(x) + '" cy="' + r(y) + '" r="' + k + '" fill="' + M.dam[l[1]] + '"/>' + (l[0] ? '<text x="' + r(x) + '" y="' + r(y + k * 0.5) + '" font-size="' + r(k * 1.45) + '" font-weight="700" text-anchor="middle" fill="' + (M.toi ? "#0b1026" : "#fff") + '">' + l[0] + "</text>" : ""); }
  function bam(n, than, ten) { return n && n.moc != null ? '<g class="sd-n" data-nghe="' + n.moc + '" role="button" tabindex="0" aria-label="' + esc((ten || "") + ". Nghe lại từ " + gio(n.moc)) + '"><title>Nghe lại từ ' + gio(n.moc) + "</title>" + than + "</g>" : than; }

  // ------------------------------------------------------------ dữ liệu
  // Có bản AI rút gọn thì dùng, chưa có thì dựng cây từ nguyên câu trong bản tóm tắt.
  function cay(t, ten) {
    var s = t.so_do; if (s && s.nhanh && s.nhanh.length) return { ten: s.goc || ten || "Cuộc họp", con: s.nhanh };
    var ra = [], la = function (loai) { return function (y) { return { ten: y.chu, moc: y.moc, loai: loai }; }; }, them = function (ten, ds) { if (ds.length) ra.push({ ten: ten, con: ds }); };
    (t.muc || []).forEach(function (m) { them(m.tieu_de, m.y.map(la())); });
    if (!ra.length) them("Lưu ý quan trọng", (t.luu_y || []).map(la()));
    them("Vấn đề", (t.van_de || []).map(function (v) { return { ten: v.chu, moc: v.moc, loai: "van_de", con: [v.nguyen_nhan && { ten: "Do: " + v.nguyen_nhan }, v.huong && { ten: "Hướng xử lý: " + v.huong }].filter(Boolean) }; }));
    them("Đã chốt", (t.quyet_dinh || []).map(la("chot")));
    them("Việc cần làm", (t.viec || []).map(function (v) { var p = [v.nguoi, han(v)].filter(Boolean).join(", "); return { ten: v.viec, moc: v.moc, loai: "viec", con: p ? [{ ten: p }] : [] }; }));
    them("Cần hỏi lại", (t.hoi_lai || []).map(la("hoi")));
    return { ten: ten || t.tieu_de || "Cuộc họp", con: ra };
  }
  function han(v) { var n = v.han_ngay ? v.han_ngay.split("-").reverse() : null, g = n && n[0] + "/" + n[1]; return !v.han ? (n ? n.join("/") : "") : !n || v.han.indexOf(g) >= 0 || v.han.indexOf(+n[0] + "/" + +n[1]) >= 0 ? v.han : v.han + " " + g; }
  function coLoai(c) { var co = {}; (function di(n) { if (n.loai) co[n.loai] = 1; (n.con || []).forEach(di); })(c); return Object.keys(LOAI).filter(function (k) { return co[k]; }); }
  function chuGiai(c, W, y, M) { var x = 0, ra = "", ds = coLoai(c); if (!ds.length) return { svg: "", h: 0 }; y += 18; ds.forEach(function (k) { var w = 24 + rongChu(LOAI[k][2], 12.5) + 18; if (x + w > W && x) { x = 0; y += 22; } ra += cham(x + 8, y + 9, k, M, 7) + viet([LOAI[k][2]], x + 21, y, { co: 12.5, mau: M.mo }); x += w; }); return { svg: ra, h: y + 20 }; }

  // Một ô ý kèm các chi tiết bên trong (dùng cho sơ đồ cây, và sơ đồ tư duy trên điện thoại).
  function oY(n, x, y, w, M, mau, co) {
    var tr = n.loai ? 23 : 0, ds = gay(n.ten, w - 22 - tr, co, 500), cao = 8 + ds.length * LH(co), s = "", c2 = co - 1.5;
    s += viet(ds, x + 11 + tr, y + 8, { co: co, dam: 500, mau: M.chu }); if (n.loai) s += cham(x + 19, y + 8 + LH(co) / 2, n.loai, M, 7.5);
    (n.con || []).forEach(function (c) { var d = gay(c.ten, w - 32 - tr, c2); s += '<circle cx="' + r(x + 14 + tr) + '" cy="' + r(y + cao + 3 + LH(c2) / 2) + '" r="2" fill="' + mau + '"/>' + viet(d, x + 21 + tr, y + cao + 3, { co: c2, mau: M.mo }); cao += 3 + d.length * LH(c2); });
    cao += 8; return { h: cao, svg: bam(n, o(x, y, w, cao, 9, M.the, M.vien) + o(x, y + 7, 3, cao - 14, 1.5, mau) + s, n.ten) };
  }

  // ------------------------------------------------------------ sơ đồ tư duy
  function tuDuy(c, W, M, dong) { return W < 860 ? tuDuyHep(c, W, M, dong) : tuDuyRong(c, W, M, dong); }
  function nutNhanh(n, i, x, y, w, h, ds, co, M, dong) { var k = (n.con || []).length, d = dong[i]; return '<g class="sd-n" data-gap="' + i + '" role="button" tabindex="0" aria-expanded="' + !d + '" aria-label="' + esc(n.ten + ", " + k + " ý, " + (d ? "bấm để mở" : "bấm để thu gọn")) + '"><title>' + (d ? "Mở nhánh" : "Thu gọn nhánh") + "</title>" + o(x, y, w, h, 11, NHANH[i % NHANH.length][0]) + viet(ds, x + w / 2, y + (h - ds.length * LH(co)) / 2, { co: co, dam: 700, mau: "#fff", neo: "middle" }) + "</g>"; }
  function soGap(x, y, n, mau, M) { return '<circle cx="' + r(x) + '" cy="' + r(y) + '" r="11" fill="' + M.nen + '" stroke="' + mau + '" stroke-width="1.6"/>' + viet(["+" + n], x, y - 8, { co: 11.5, dam: 700, mau: M.chu, neo: "middle" }); }
  function tuDuyRong(c, W, M, dong) {
    var rg = W >= 1100, KT = [{ co: 17, dam: 700, w: 200, px: 20, py: 15 }, { co: 14.5, dam: 700, w: 168, px: 14, py: 9 }, { co: 14, dam: 500, w: rg ? 236 : 200, px: 11, py: 7 }, { co: 13, dam: 400, w: rg ? 190 : 160, px: 8, py: 3 }], CACH = [0, 22, 9, 3], NGANG = [0, 58, 36, 20];
    function doO(n, cap, i) { var k = KT[cap], tr = n.loai && cap === 2 ? 22 : 0; n = { goc: n, i: i, cap: cap, tr: tr, ds: gay(n.ten, k.w - tr, k.co, k.dam), con: cap && dong[i] ? [] : (n.con || []).map(function (x, j) { return doO(x, cap + 1, cap ? i : j); }) }; n.w = rongNhat(n.ds, k.co, k.dam) + 2 * k.px + tr; n.h = n.ds.length * LH(k.co) + 2 * k.py; var t = n.con.reduce(function (a, x) { return a + x.cao; }, 0) + Math.max(0, n.con.length - 1) * CACH[Math.min(3, cap + 1)]; n.tong = t; n.cao = Math.max(n.h, t); return n; }
    var g = doO(c, 0, -1), nua = g.con.reduce(function (a, x) { return a + x.cao; }, 0) / 2, phai = [], trai = [], dem = 0;
    g.con.forEach(function (n) { if (!phai.length || !trai.length && dem + n.cao / 2 <= nua) { phai.push(n); dem += n.cao; } else trai.push(n); });
    g.x = -g.w / 2; g.y = -g.h / 2;
    var nets = "", hop = "", b = [g.x, g.y, -g.x, -g.y];
    function xep(n, x, y, huong) {      // y: mép trên của vùng dành cho nhánh này
      n.x = huong > 0 ? x : x - n.w; n.y = y + (n.cao - n.h) / 2; b = [Math.min(b[0], n.x), Math.min(b[1], n.y), Math.max(b[2], n.x + n.w), Math.max(b[3], n.y + n.h)];
      var cy = y + (n.cao - n.tong) / 2, cap = n.cap + 1, k = KT[n.cap], mau = net(n.i, M), G = n.goc;
      n.con.forEach(function (m) { xep(m, huong > 0 ? n.x + n.w + NGANG[cap] : n.x - NGANG[cap], cy, huong); noi(n, m, huong, mau, cap); cy += m.cao + CACH[Math.min(3, cap)]; });
      if (n.cap === 1) { hop += nutNhanh(G, n.i, n.x, n.y, n.w, n.h, n.ds, k.co, M, dong); if (dong[n.i] && (G.con || []).length) { var bx = huong > 0 ? n.x + n.w + 17 : n.x - 17; hop += soGap(bx, n.y + n.h / 2, G.con.length, mau, M); b[0] = Math.min(b[0], bx - 12); b[2] = Math.max(b[2], bx + 12); } }
      else if (n.cap === 2) hop += bam(G, o(n.x, n.y, n.w, n.h, 9, M.the, mau, ' stroke-opacity=".55" stroke-width="1.3"') + (n.tr ? cham(n.x + 17, n.y + n.h / 2, G.loai, M, 7.5) : "") + viet(n.ds, n.x + k.px + n.tr, n.y + k.py, { co: k.co, dam: k.dam, mau: M.chu }), G.ten);
      else hop += bam(G, o(n.x, n.y, n.w, n.h, 4, M.nen, "", ' fill-opacity="0"') + viet(n.ds, n.x + k.px, n.y + k.py, { co: k.co, mau: M.mo }), G.ten);
    }
    function noi(a, z, huong, mau, cap) { var x1 = huong > 0 ? a.x + a.w : a.x, y1 = a.y + a.h / 2, x2 = huong > 0 ? z.x : z.x + z.w, y2 = z.y + z.h / 2, mx = (x1 + x2) / 2; if (!a.cap) { x1 = huong * a.w * 0.3; mx = x1 + (x2 - x1) * 0.55; } nets += duong("M" + r(x1) + " " + r(y1) + "C" + r(mx) + " " + r(y1) + " " + r(mx) + " " + r(y2) + " " + r(x2) + " " + r(y2), mau, [0, 4, 2, 1.4][cap], cap > 1 ? ' stroke-opacity=".7"' : ""); }
    [[phai, 1], [trai, -1]].forEach(function (p) { var t = p[0].reduce(function (a, n) { return a + n.cao; }, 0) + Math.max(0, p[0].length - 1) * CACH[1], y = -t / 2; p[0].forEach(function (n) { xep(n, p[1] > 0 ? g.w / 2 + NGANG[1] : -g.w / 2 - NGANG[1], y, p[1]); noi(g, n, p[1], net(n.i, M), 1); y += n.cao + CACH[1]; }); });
    hop += o(g.x, g.y, g.w, g.h, 18, M.chinh) + viet(g.ds, 0, g.y + KT[0].py, { co: KT[0].co, dam: 700, mau: "#fff", neo: "middle" });
    var le = 14, w = b[2] - b[0] + 2 * le, h = b[3] - b[1] + 2 * le, cg = chuGiai(c, w - 2 * le, h - 8, M);
    return { w: w, h: Math.max(h, cg.h), tam: -b[0] + le, svg: '<g transform="translate(' + r(-b[0] + le) + " " + r(-b[1] + le) + ')">' + nets + hop + "</g>" + '<g transform="translate(' + le + ' 0)">' + cg.svg + "</g>" };
  }
  function tuDuyHep(c, W, M, dong) {
    var ds = gay(c.ten, W - 44, 16, 700), y = ds.length * LH(16) + 24, s = o(1, 1, W - 2, y - 2, 15, M.chinh) + viet(ds, W / 2, 12, { co: 16, dam: 700, mau: "#fff", neo: "middle" }), y0 = y, ne = "", cuoi = y, bw = Math.min(112, Math.round(W * 0.3)), lx = 17 + bw + 24;
    y += 18;
    c.con.forEach(function (n, i) {
      var d = gay(n.ten, bw - 14, 13, 700), h = d.length * LH(13) + 14, mau = net(i, M), la = dong[i] ? [] : (n.con || []), cy = y, giua = [], sv = "";
      la.forEach(function (m) { var t = oY(m, lx, cy, W - lx - 1, M, mau, 13.5); sv += t.svg; giua.push(cy + t.h / 2); cy += t.h + 7; });
      var cao = Math.max(h, cy - y - (la.length ? 7 : 0)), by = y + (cao - h) / 2, gy = by + h / 2; if (cao > h + 160) { by = y + 20; gy = by + h / 2; }
      if (cao > (la.length ? cy - y - 7 : 0) && la.length) { var lech = (cao - (cy - y - 7)) / 2; sv = '<g transform="translate(0 ' + r(lech) + ')">' + sv + "</g>"; giua = giua.map(function (v) { return v + lech; }); }
      giua.forEach(function (v) { ne += duong("M" + r(17 + bw) + " " + r(gy) + "C" + r(29 + bw) + " " + r(gy) + " " + r(29 + bw) + " " + r(v) + " " + r(lx) + " " + r(v), mau, 1.8, ' stroke-opacity=".75"'); });
      ne += duong("M6 " + r(gy - 12) + "Q6 " + r(gy) + " 17 " + r(gy), mau, 3); cuoi = gy - 12;
      s += sv + nutNhanh(n, i, 17, by, bw, h, d, 13, M, dong) + (dong[i] && (n.con || []).length ? soGap(17 + bw + 17, gy, n.con.length, mau, M) : ""); y += cao + 16;
    });
    var cg = chuGiai(c, W, y - 16, M); return { w: W, h: Math.max(y - 14, cg.h), svg: duong("M6 " + r(y0 - 12) + "V" + r(cuoi), M.vien, 3) + ne + s + cg.svg };
  }

  // ------------------------------------------------------------ sơ đồ cây
  function soCay(c, W, M) {
    if (W < HEP) {
      var ds = gay(c.ten, W - 40, 16, 700), y = ds.length * LH(16) + 22, s = o(1, 1, W - 2, y - 2, 12, M.chinh) + viet(ds, 16, 11, { co: 16, dam: 700, mau: "#fff" }), ne = "", y0 = y, cuoi = y;
      c.con.forEach(function (n, i) {
        var mau = net(i, M), d = gay(n.ten, W - 50, 14, 700), h = d.length * LH(14) + 14; y += 12; ne += duong("M9 " + r(y + h / 2) + "H22", M.vien, 2); cuoi = y + h / 2;
        s += o(22, y, W - 23, h, 9, NHANH[i % NHANH.length][0]) + viet(d, 34, y + 7, { co: 14, dam: 700, mau: "#fff" }); var ya = y + h, yc = ya; y += h;
        (n.con || []).forEach(function (m) { y += 7; var t = oY(m, 50, y, W - 51, M, mau, 13.5); s += t.svg; ne += duong("M35 " + r(y + t.h / 2) + "H50", mau, 1.8); yc = y + t.h / 2; y += t.h; }); if (yc > ya) ne += duong("M35 " + r(ya) + "V" + r(yc), mau, 1.8);
      });
      var g1 = chuGiai(c, W, y, M); return { w: W, h: Math.max(y + 2, g1.h), svg: duong("M9 " + r(y0) + "V" + r(cuoi), M.vien, 2) + ne + s + g1.svg };
    }
    var n = c.con.length, toi = Math.max(1, Math.floor((W + 18) / 206)), hang = Math.ceil(n / toi), k = Math.ceil(n / hang), le = hang > 1 ? 26 : 0, cw = Math.min(290, (W - le - 18 * (k - 1)) / k), rong = le + k * cw + (k - 1) * 18, dt = gay(c.ten, Math.min(420, W - 60), 17, 700), gw = rongNhat(dt, 17, 700) + 48, gh = dt.length * LH(17) + 26, L = Math.max(rong, gw), x0 = (L - rong) / 2 + le, gx = le ? x0 + (rong - le) / 2 : L / 2;
    var sv = o(gx - gw / 2, 0, gw, gh, 14, M.chinh) + viet(dt, gx, 13, { co: 17, dam: 700, mau: "#fff", neo: "middle" }), nt = "", yy = gh, bus1 = gh + 20;
    for (var a = 0; a < hang; a++) {
      var ds1 = c.con.slice(a * k, a * k + k), bus = a ? yy + 22 : bus1, top = bus + 20, het = top, xs = ds1.map(function (_, i) { return x0 + i * (cw + 18) + cw / 2; }); if (!le && ds1.length < k) xs = xs.map(function (v) { return v + (k - ds1.length) * (cw + 18) / 2; });
      var hc = ds1.map(function (m) { return gay(m.ten, cw - 24, 14.5, 700); }), hh = Math.max.apply(null, hc.map(function (d) { return d.length; })) * LH(14.5) + 18;
      if (!a) nt += duong("M" + r(gx) + " " + gh + "V" + r(bus), M.vien, 2); else nt += duong("M" + r(gx) + " " + r(bus1) + "H" + r(x0 - 18) + "V" + r(bus) + "H" + r(xs[0]), M.vien, 2);
      nt += duong("M" + r(Math.min(xs[0], a ? xs[0] : gx)) + " " + r(bus) + "H" + r(Math.max(xs[xs.length - 1], a ? 0 : gx)), M.vien, 2);
      ds1.forEach(function (m, i) {
        var vt = a * k + i, mau = net(vt, M), x = xs[i] - cw / 2, y = top + hh, ya = y, yc = y; nt += duong("M" + r(xs[i]) + " " + r(bus) + "V" + r(top), M.vien, 2);
        sv += o(x, top, cw, hh, 11, NHANH[vt % NHANH.length][0]) + viet(hc[i], xs[i], top + (hh - hc[i].length * LH(14.5)) / 2, { co: 14.5, dam: 700, mau: "#fff", neo: "middle" });
        (m.con || []).forEach(function (q) { y += 9; var t = oY(q, x + 26, y, cw - 26, M, mau, 14); sv += t.svg; nt += duong("M" + r(x + 12) + " " + r(y + t.h / 2) + "H" + r(x + 26), mau, 1.8); yc = y + t.h / 2; y += t.h; }); if (yc > ya) nt += duong("M" + r(x + 12) + " " + r(ya) + "V" + r(yc), mau, 1.8); het = Math.max(het, y);
      });
      yy = het;
    }
    var g2 = chuGiai(c, L, yy + 4, M); return { w: L, h: Math.max(yy + 2, g2.h), svg: nt + sv + g2.svg };
  }

  // ------------------------------------------------------------ quy trình từng bước
  function quyTrinh(ds, W, M) {
    var hep = W < HEP, k = hep ? 1 : Math.min(ds.length, Math.max(1, Math.floor((W + 40) / 250))), hang = Math.ceil(ds.length / k); k = Math.ceil(ds.length / hang); var cw = hep ? W : Math.min(330, (W - 40 * (k - 1)) / k), L = hep ? W : k * cw + 40 * (k - 1), y = 0, s = "";
    for (var a = 0; a < hang; a++) {
      var lo = ds.slice(a * k, a * k + k).map(function (b) { var t = gay(b.ten, cw - 74, 15.5, 700), m = b.chu ? gay(b.chu, cw - 32, 14) : []; return { b: b, t: t, m: m, dau: Math.max(34, t.length * LH(15.5)), h: 16 + Math.max(34, t.length * LH(15.5)) + (m.length ? 8 + m.length * LH(14) : 0) + 15 }; }), cao = Math.max.apply(null, lo.map(function (t) { return t.h; }));
      lo.forEach(function (t, i) {
        var stt = a * k + i, cuoi = stt === ds.length - 1, x = i * (cw + 40), mau = cuoi ? "#0b7a55" : "#2563eb", h = hep ? t.h : cao;
        s += bam(t.b, o(x + 0.75, y + 0.75, cw - 1.5, h - 1.5, 14, M.the, cuoi ? M.dam.xanh : M.vien, ' stroke-width="1.5"') + '<circle cx="' + r(x + 33) + '" cy="' + r(y + 33) + '" r="17" fill="' + mau + '"/>' + viet([String(stt + 1)], x + 33, y + 21, { co: 17, dam: 700, mau: "#fff", neo: "middle" }) + viet(t.t, x + 60, y + 16 + (t.dau - t.t.length * LH(15.5)) / 2, { co: 15.5, dam: 700, mau: M.chu }) + (t.m.length ? viet(t.m, x + 16, y + 24 + t.dau, { co: 14, mau: M.mo }) : ""), "Bước " + (stt + 1) + ": " + t.b.ten);
        if (!cuoi) { if (hep) s += duong("M" + r(x + 33) + " " + r(y + h + 3) + "V" + r(y + h + 21), M.dam.lam, 2) + mui(x + 33, y + h + 22, "xuong", M.dam.lam); else if (i < k - 1) s += duong("M" + r(x + cw + 7) + " " + r(y + cao / 2) + "H" + r(x + cw + 32), M.dam.lam, 2) + mui(x + cw + 33, y + cao / 2, "ngang", M.dam.lam); else s += duong("M" + r(x + cw / 2) + " " + r(y + cao + 5) + "V" + r(y + cao + 20) + "H" + r(cw / 2) + "V" + r(y + cao + 38), M.dam.lam, 2) + mui(cw / 2, y + cao + 39, "xuong", M.dam.lam); }
        if (hep) y += h + 26;
      });
      if (!hep) y += cao + 44;
    }
    return { w: L, h: y - (hep ? 26 : 44), svg: s };
  }

  // ------------------------------------------------------------ dòng thời gian
  function dongTG(t, daiHop, W, M) {
    var ds = [], co = {}, dem = function (y, loai, chu) { if (y.moc != null) { ds.push({ moc: y.moc, loai: loai, chu: chu || y.chu }); if (loai !== "y") co[y.moc] = 1; } };
    (t.quyet_dinh || []).forEach(function (y) { dem(y, "chot"); }); (t.viec || []).forEach(function (v) { dem(v, "viec", v.viec + (v.nguoi ? " (" + v.nguoi + (han(v) ? ", " + han(v) : "") + ")" : han(v) ? " (" + han(v) + ")" : "")); }); (t.van_de || []).forEach(function (y) { dem(y, "van_de"); }); (t.hoi_lai || []).forEach(function (y) { dem(y, "hoi"); }); (t.luu_y || []).forEach(function (y) { if (!co[y.moc]) dem(y, "luu_y"); });
    (t.muc || []).forEach(function (m) { m.y.forEach(function (y) { if (!co[y.moc]) dem(y, "y"); }); });
    var nhom = {}; ds.forEach(function (d) { (nhom[d.moc] = nhom[d.moc] || []).push(d); }); var moc = Object.keys(nhom).map(Number).sort(function (a, b) { return a - b; }), het = Math.max(daiHop || 0, moc[moc.length - 1] || 0, 1);
    var hep = W < HEP, L = hep ? W : Math.min(W, 1040), s = o(0, 6, L, 8, 4, M.vien) + viet(["00:00"], 0, 22, { co: 12, mau: M.mo }) + viet([gio(het)], L, 22, { co: 12, mau: M.mo, neo: "end" });
    moc.forEach(function (g) { var m = nhom[g].filter(function (d) { return d.loai !== "y"; })[0] || nhom[g][0]; s += '<circle cx="' + r(Math.max(6, Math.min(L - 6, g / het * L))) + '" cy="10" r="6" fill="' + M.dam[LOAI[m.loai][1]] + '" stroke="' + M.nen + '" stroke-width="2"/>'; });
    var y0 = 58, truc = hep ? 9 : L / 2, cw = hep ? W - 27 : L / 2 - 56, y = [y0, y0], truoc = y0 - 34, cuoi = y0, the = "";
    moc.forEach(function (g, i) {
      var ben = hep ? 0 : (y[0] <= y[1] ? 0 : 1), x = hep ? 26 : ben ? L / 2 + 56 : 0, yt = Math.max(y[ben], truoc + 34), cao = 10, sv = "", mau = M.dam[LOAI[(nhom[g].filter(function (d) { return d.loai !== "y"; })[0] || nhom[g][0]).loai][1]];
      if (hep) { sv += viet([gio(g)], x + 12, yt + cao, { co: 12.5, dam: 700, mau: mau }); cao += 20; }
      nhom[g].forEach(function (d) { var l = LOAI[d.loai], ten = l[2], dg = gay(d.chu, cw - 24, 14); if (ten) { sv += viet([ten], x + 12, yt + cao, { co: 12, dam: 700, mau: M.dam[l[1]] }); cao += 17; } sv += viet(dg, x + 12, yt + cao, { co: 14, mau: M.chu }); cao += dg.length * LH(14) + 7; });
      cao += 3; var dy = yt + (hep ? 19 : 21);
      the += (hep ? "" : duong("M" + r(truc) + " " + r(dy) + "H" + r(ben ? x : x + cw), mau, 1.6)) + bam({ moc: g }, o(x, yt, cw, cao, 11, M.the, M.vien) + sv, nhom[g].map(function (d) { return d.chu; }).join(". ")) + (hep ? '<circle cx="' + truc + '" cy="' + r(dy) + '" r="6" fill="' + mau + '" stroke="' + M.nen + '" stroke-width="2.5"/>' : o(truc - 28, dy - 12, 56, 24, 12, M.nen, mau, ' stroke-width="1.6"') + viet([gio(g)], truc, dy - 9, { co: 12.5, dam: 700, mau: M.chu, neo: "middle" }));
      truoc = yt; cuoi = dy; y[ben] = yt + cao + 14;
    });
    return { w: L, h: Math.max(y[0], y[1]) - 12, svg: s + duong("M" + r(truc) + " " + r(y0 - 8) + "V" + r(cuoi), M.vien, 2.5) + the };
  }

  // ------------------------------------------------------------ bóc tách vấn đề: nguyên nhân, vấn đề, hướng xử lý
  function tachY(s) { return String(s || "").split(/\s*[;\n]\s*/).map(function (x) { return x.replace(/\.$/, ""); }).filter(Boolean).slice(0, 5); }
  function bocTach(ds, W, M) {
    var hep = W < HEP, y = 0, s = "", cw = hep ? W - 2 : (W - 2 * 54) / 3;
    function khoi(chu, x, yy, w, kieu) { var trong = kieu === "trong", d = gay(chu, w - 28, 14, trong ? 400 : 500), h = d.length * LH(14) + 20; return { h: h, svg: o(x, yy, w, h, 11, trong ? M.nen : M.the, trong ? M.mo : kieu, trong ? ' stroke-dasharray="5 5"' : ' stroke-width="1.5"') + viet(d, x + 14, yy + 10, { co: 14, dam: trong ? 400 : 500, mau: trong ? M.mo : M.chu }) }; }
    function chong(ds1, trong, x, y0, mau) { var yy = y0, g = [], sv = ""; (ds1.length ? ds1 : [trong]).forEach(function (c) { var k = khoi(c, x, yy, cw, ds1.length ? mau : "trong"); sv += k.svg; g.push(yy + k.h / 2); yy += k.h + 10; }); return { h: yy - y0 - 10, giua: g, svg: sv }; }
    function de(v, x, yy) { var t = TINH[v.tinh_trang] || TINH.dang_ban, d = gay(v.chu, cw - 32, 15.5, 700), w = rongChu(t[0], 12, 700) + 20, h = d.length * LH(15.5) + 54; return { h: h, svg: bam(v, o(x, yy, cw, h, 13, M.toi ? "#3a1c33" : "#fdf0ee", M.dam.do, ' stroke-width="1.8"') + viet(d, x + 16, yy + 13, { co: 15.5, dam: 700, mau: M.chu }) + o(x + 16, yy + h - 34, w, 22, 11, M.dam[t[1]]) + viet([t[0]], x + 16 + w / 2, yy + h - 31.5, { co: 12, dam: 700, mau: M.toi ? "#0b1026" : "#fff", neo: "middle" }), v.chu) }; }
    if (!hep) { ["Nguyên nhân", "Vấn đề", "Hướng xử lý"].forEach(function (t, i) { s += viet([t], i * (cw + 54) + cw / 2, 0, { co: 14, dam: 700, mau: M.dam[["vang", "do", "xanh"][i]], neo: "middle" }); }); y = 32; }
    ds.forEach(function (v, i) {
      var nn = tachY(v.nguyen_nhan), hx = tachY(v.huong), k0 = "Chưa nêu nguyên nhân", k1 = "Chưa có hướng xử lý";
      if (hep) {
        if (i) { s += duong("M0 " + r(y + 13) + "H" + W, M.vien, 1); y += 27; }
        [["Vấn đề", "do"], ["Nguyên nhân", "vang"], ["Hướng xử lý", "xanh"]].forEach(function (n, j) { if (j) y += 6; s += viet([n[0]], 1, y, { co: 12.5, dam: 700, mau: M.dam[n[1]] }); y += 21; var k = j ? chong(j === 1 ? nn : hx, j === 1 ? k0 : k1, 1, y, M.dam[n[1]]) : de(v, 1, y); s += k.svg; y += k.h; if (j < 2) { s += duong("M" + r(W / 2) + " " + r(y + 5) + "V" + r(y + 17), M.mo, 1.8) + mui(W / 2, y + 18, "xuong", M.mo); y += 16; } });
        return;
      }
      var a = chong(nn, k0, 0, 0, M.dam.vang), b = de(v, 0, 0), c = chong(hx, k1, 0, 0, M.dam.xanh), H = Math.max(a.h, b.h, c.h), gy = y + H / 2, x1 = cw + 54, x2 = 2 * (cw + 54); a = chong(nn, k0, 0, y + (H - a.h) / 2, M.dam.vang); c = chong(hx, k1, x2, y + (H - c.h) / 2, M.dam.xanh);
      a.giua.forEach(function (v1) { s += duong("M" + r(cw + 4) + " " + r(v1) + "C" + r(cw + 28) + " " + r(v1) + " " + r(cw + 24) + " " + r(gy) + " " + r(x1 - 6) + " " + r(gy), M.dam.vang, 2, nn.length ? "" : ' stroke-dasharray="5 5"'); }); s += mui(x1 - 4, gy, "ngang", M.dam.vang);
      c.giua.forEach(function (v1) { s += duong("M" + r(x1 + cw + 4) + " " + r(gy) + "C" + r(x1 + cw + 28) + " " + r(gy) + " " + r(x1 + cw + 24) + " " + r(v1) + " " + r(x2 - 6) + " " + r(v1), M.dam.xanh, 2, hx.length ? "" : ' stroke-dasharray="5 5"') + mui(x2 - 4, v1, "ngang", M.dam.xanh); });
      s += a.svg + de(v, x1, gy - b.h / 2).svg + c.svg; y += H + 28;
    });
    return { w: W, h: y + (hep ? 2 : -26), svg: s };
  }

  // ------------------------------------------------------------ việc theo người
  function homNay() { var d = new Date(), h = function (n) { return (n < 10 ? "0" : "") + n; }; return d.getFullYear() + "-" + h(d.getMonth() + 1) + "-" + h(d.getDate()); }
  function theoNguoi(viec, W, M) {
    var ng = {}, ten = []; viec.forEach(function (v) { var k = v.nguoi || ""; if (!ng[k]) { ng[k] = []; ten.push(k); } ng[k].push(v); }); ten.sort(function (a, b) { return !a - !b; });
    var k = Math.max(1, Math.min(ten.length, Math.floor((W + 16) / 256))), cw = Math.min(k === 1 ? W : 420, (W - 16 * (k - 1)) / k), cot = [], s = "", nay = homNay(), i; for (i = 0; i < k; i++) cot.push(0);
    ten.forEach(function (t, vt) {
      var c = cot.indexOf(Math.min.apply(null, cot)), x = c * (cw + 16), y = cot[c], y0 = y, mau = t ? NHANH[vt % NHANH.length][0] : "#c81e1e", sv = "", d = gay(t || "Chưa có người nhận", cw - 74, 15.5, 700), h = Math.max(34, d.length * LH(15.5));
      sv += '<circle cx="' + r(x + 32) + '" cy="' + r(y + 14 + h / 2) + '" r="17" fill="' + mau + '"/>' + viet([t ? t.trim().split(/\s+/).pop().charAt(0).toUpperCase() : "?"], x + 32, y + 3 + h / 2, { co: 16, dam: 700, mau: "#fff", neo: "middle" }) + viet(d, x + 59, y + 14 + (h - d.length * LH(15.5)) / 2, { co: 15.5, dam: 700, mau: M.chu }); y += h + 24;
      ng[t].slice().sort(function (a, b) { return !!a.xong - !!b.xong || (a.han_ngay || "9").localeCompare(b.han_ngay || "9"); }).forEach(function (v) { var q = v.han_ngay && v.han_ngay < nay && !v.xong, dv = gay(v.viec, cw - 58, 14, 500), dh = gay(v.xong ? "Đã xong" : (han(v) ? "Hạn: " + han(v) + (q ? ", đã quá hạn" : "") : "Chưa có hạn"), cw - 58, 12.5), ch = dv.length * LH(14) + dh.length * LH(12.5) + 19, mh = v.xong ? M.dam.xanh : q ? M.dam.do : han(v) ? M.mo : M.dam.nhan; sv += bam(v, o(x + 10, y, cw - 20, ch, 9, M.nen, M.vien) + (v.xong ? cham(x + 26, y + 18, "chot", M, 7.5) : '<circle cx="' + r(x + 26) + '" cy="' + r(y + 18) + '" r="7" fill="none" stroke="' + M.mo + '" stroke-width="1.5"/>') + viet(dv, x + 40, y + 8, { co: 14, dam: 500, mau: v.xong ? M.mo : M.chu, gach: v.xong }) + viet(dh, x + 40, y + 10 + dv.length * LH(14), { co: 12.5, mau: mh }), v.viec); y += ch + 8; });
      s += o(x + 0.75, y0 + 0.75, cw - 1.5, y - y0 + 1, 14, M.the, M.vien) + sv; cot[c] = y + 18;
    });
    return { w: k * cw + 16 * (k - 1), h: Math.max.apply(null, cot) - 14, svg: s };
  }

  // ------------------------------------------------------------ một trang tổng kết
  function motTrang(h, W, M) {
    var t = h.tom_tat, sd = t.so_do || {}, hep = W < HEP, le = hep ? 18 : 36, R = W - 2 * le, co = hep ? 14 : 15, ngay = new Date(h.tao), s = "", y;
    var phu = ngay.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }) + ", dài " + gio(h.dai), tt = gay(h.ten || t.tieu_de || "Cuộc họp", R, hep ? 22 : 30, 700), cau = gay(sd.mot_cau || t.tom_tat, R, hep ? 15 : 17.5, 400, 6), c1 = hep ? 22 : 30, c2 = hep ? 15 : 17.5;
    y = hep ? 20 : 30; var dau = viet(gay(phu, R, 13), le, y, { co: 13, mau: "#c9d5f7" }); y += 26; dau += viet(tt, le, y, { co: c1, dam: 700, mau: "#fff" }); y += tt.length * LH(c1) + 10; dau += viet(cau, le, y, { co: c2, mau: "#e8eeff" }); y += cau.length * LH(c2) + (hep ? 22 : 30); var bo = hep ? 16 : 20; s += '<path d="M0 ' + r(y) + "V" + bo + "Q0 0 " + bo + " 0H" + (W - bo) + "Q" + W + " 0 " + W + " " + bo + "V" + r(y) + 'Z" fill="' + (M.toi ? "#22357f" : M.chinh) + '"/>' + dau; y += hep ? 20 : 28;
    function muc(ten, mau, x) { var d = gay(ten, R - 13, 16, 700), c = d.length * LH(16); s += o(x == null ? le : x, y + 3, 4, c - 5, 2, M.dam[mau]) + viet(d, (x == null ? le : x) + 13, y, { co: 16, dam: 700, mau: M.chu }); y += c + 9; }
    function dong(ds, loai, x, w) { ds.forEach(function (d) { var l = gay(d.chu, w - 26, co), p = d.phu ? gay(d.phu, w - 26, co - 2) : []; s += cham(x + 8, y + LH(co) / 2, loai, M, 8) + bam(d, viet(l, x + 26, y, { co: co, mau: M.chu }) + (p.length ? viet(p, x + 26, y + l.length * LH(co) + 1, { co: co - 2, mau: M.mo }) : ""), d.chu); y += l.length * LH(co) + (p.length ? p.length * LH(co - 2) + 1 : 0) + 9; }); y += 13; }
    if ((sd.con_so || []).length) {
      var k = hep ? 2 : sd.con_so.length === 4 || sd.con_so.length === 2 ? 2 : 3, w = (R - 12 * (k - 1)) / k;
      for (var i = 0; i < sd.con_so.length; i += k) { var lo = sd.con_so.slice(i, i + k).map(function (c) { var cs = hep ? 22 : 28; while (cs > 14 && rongChu(c.so, cs, 700) > w - 28) cs--; return { c: c, cs: cs, d: gay(c.chu, w - 28, 13.5) }; }), H = 24 + LH(hep ? 22 : 28) + 4 + Math.max.apply(null, lo.map(function (l) { return l.d.length; })) * LH(13.5); lo.forEach(function (l, j) { var x = le + j * (w + 12); s += bam(l.c, o(x, y, w, H, 12, M.the, M.vien) + viet([l.c.so], x + 14, y + 12 + (LH(hep ? 22 : 28) - LH(l.cs)) / 2, { co: l.cs, dam: 700, mau: net(i + j, M) }) + viet(l.d, x + 14, y + 16 + LH(hep ? 22 : 28), { co: 13.5, mau: M.mo }), l.c.so + " " + l.c.chu); }); y += H + 12; }
      y += 14;
    }
    if ((sd.buoc || []).length) { muc("Quy trình", "lam"); var x = le, cao = 0; sd.buoc.forEach(function (b, j) { var d = gay(b.ten, R - 60, 14, 600), w1 = rongNhat(d, 14, 600) + 48, h1 = d.length * LH(14) + 14, noi = j < sd.buoc.length - 1; if (x > le && x + w1 > W - le) { x = le; y += cao + 10; cao = 0; } s += bam(b, o(x, y, w1, h1, 17, M.the, M.vien) + '<circle cx="' + r(x + 18) + '" cy="' + r(y + h1 / 2) + '" r="11" fill="' + (noi ? "#2563eb" : "#0b7a55") + '"/>' + viet([String(j + 1)], x + 18, y + h1 / 2 - 8.5, { co: 12.5, dam: 700, mau: "#fff", neo: "middle" }) + viet(d, x + 36, y + 7, { co: 14, dam: 600, mau: M.chu }), b.ten); x += w1 + 6; if (noi) { s += duong("M" + r(x) + " " + r(y + h1 / 2) + "h10", M.dam.lam, 1.8) + mui(x + 11, y + h1 / 2, "ngang", M.dam.lam); x += 18; } cao = Math.max(cao, h1); }); y += cao + 26; }
    var chot = t.quyet_dinh || [], luu = (t.luu_y || []).slice(0, 6);
    if (chot.length && luu.length && !hep) { var y1 = y, nua = (R - 28) / 2; muc("Đã chốt", "xanh"); dong(chot, "chot", le, nua); var ya = y; y = y1; muc("Lưu ý quan trọng", "vang", le + nua + 28); dong(luu, "luu_y", le + nua + 28, nua); y = Math.max(y, ya); } else { if (chot.length) { muc("Đã chốt", "xanh"); dong(chot, "chot", le, R); } if (luu.length) { muc("Lưu ý quan trọng", "vang"); dong(luu, "luu_y", le, R); } }
    if ((t.viec || []).length) { muc("Việc cần làm", "lam"); dong(t.viec.map(function (v) { return { chu: v.viec, moc: v.moc, phu: [v.nguoi || "Chưa có người nhận", han(v) ? "hạn " + han(v) : "chưa có hạn"].join(", ") }; }), "viec", le, R); }
    if ((t.van_de || []).length) { muc("Vấn đề", "do"); dong(t.van_de.map(function (v) { return { chu: v.chu, moc: v.moc, phu: (TINH[v.tinh_trang] || TINH.dang_ban)[0] + (v.huong ? ". Hướng xử lý: " + v.huong : "") }; }), "van_de", le, R); }
    if (!chot.length && !(t.viec || []).length && !(t.van_de || []).length) (t.muc || []).forEach(function (m) { muc(m.tieu_de, "xam"); dong(m.y, "y", le, R); });
    if ((t.hoi_lai || []).length) { muc("Cần hỏi lại", "nhan"); dong(t.hoi_lai, "hoi", le, R); }
    return { w: W, h: y - 8, svg: o(0.5, 0.5, W - 1, y - 9, hep ? 16 : 20, M.nen, M.vien) + s };
  }

  // ------------------------------------------------------------ chọn dạng, hiện lên trang, xuất ảnh
  var bt = function (d) { return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
  var DANG = [
    { id: "chu", ten: "Bản chữ", ic: bt("M5 6h14M5 11h14M5 16h9") },
    { id: "tu_duy", gon: 1, ten: "Sơ đồ tư duy", ic: bt("M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M9.5 10.5L5 6M14.5 10.5L19 6M9.5 13.5L5 18M14.5 13.5L19 18"), meo: "Bấm một ý để nghe lại đúng đoạn đó. Bấm tên nhánh để thu gọn.", xuat: 1240 },
    { id: "cay", gon: 1, ten: "Sơ đồ cây", ic: bt("M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4"), meo: "Bấm một ý để nghe lại đúng đoạn đó.", xuat: 1160 },
    { id: "quy_trinh", gon: 1, ten: "Quy trình", ic: bt("M3 8h5v8H3zM16 8h5v8h-5zM8 12h7M12.500 9.500L15 12l-2.500 2.500"), meo: "Các bước theo đúng thứ tự đã nói. Bấm một bước để nghe lại.", xuat: 1040, co: function (h) { return ((h.tom_tat.so_do || {}).buoc || []).length > 1; } },
    { id: "thoi_gian", ten: "Dòng thời gian", ic: bt("M12 3v18M12 7h7M12 12H5M12 17h7"), meo: "Cuộc họp diễn ra thế nào, theo từng mốc. Bấm một thẻ để nghe lại.", xuat: 960, co: function (h) { var t = h.tom_tat, co = {}; [t.quyet_dinh, t.viec, t.van_de, t.hoi_lai, t.luu_y].concat((t.muc || []).map(function (m) { return m.y; })).forEach(function (ds) { (ds || []).forEach(function (y) { if (y.moc != null) co[y.moc] = 1; }); }); return Object.keys(co).length > 1; } },
    { id: "van_de", ten: "Bóc tách vấn đề", ic: bt("M12 3l9 16H3zM12 10v4M12 16.500v.1"), meo: "Vì sao vướng, vướng gì, gỡ thế nào. Ô nét đứt là chỗ cuộc họp chưa nói tới.", xuat: 1040, co: function (h) { return (h.tom_tat.van_de || []).length > 0; } },
    { id: "nguoi", ten: "Theo người", ic: bt("M8.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 1 0 0 7M2 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2.500.8 4 2.700 4 5.500"), meo: "Ai làm gì, hạn khi nào.", xuat: 1040, co: function (h) { return (h.tom_tat.viec || []).length > 0; } },
    { id: "mot_trang", gon: 1, ten: "Một trang", ic: bt("M6 3h12v18H6zM9 7h6M9 11h6M9 15h3"), meo: "Gói cả buổi họp vào một ảnh để gửi Zalo.", xuat: 720 }
  ];
  function ds(h) { return DANG.filter(function (d) { return d.id === "chu" || h.tom_tat && (!d.co || d.co(h)) && (d.co || d.id === "mot_trang" || cay(h.tom_tat, "").con.length); }); }
  function ve(id, h, W, M, dong) { var k = veDang(id, h, W - 4, M, dong); return { w: k.w + 4, h: k.h + 4, tam: (k.tam || k.w / 2) + 2, svg: '<g transform="translate(2 2)">' + k.svg + "</g>" }; }      // chừa 2 điểm quanh hình để viền ô không bị cắt
  function veDang(id, h, W, M, dong) {
    var t = h.tom_tat;
    if (id === "tu_duy") return tuDuy(cay(t, h.ten), W, M, dong || {}); if (id === "cay") return soCay(cay(t, h.ten), W, M);
    if (id === "quy_trinh") return quyTrinh(t.so_do.buoc, W, M); if (id === "thoi_gian") return dongTG(t, h.dai, W, M); if (id === "van_de") return bocTach(t.van_de, W, M); if (id === "nguoi") return theoNguoi(t.viec, W, M);
    return motTrang(h, W < HEP ? W : 720, M);
  }
  function khung(k, them) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + r(k.w) + " " + r(k.h) + '" width="' + r(k.w) + '" height="' + r(k.h) + '" font-family="' + esc(PHONG) + '"' + (them || "") + ">" + k.svg + "</svg>"; }
  function tim(id) { return DANG.filter(function (d) { return d.id === id; })[0]; }

  // Hiện sơ đồ trong ô o1. tc: { nghe(giây), toi (trang tối), dong (nhánh đang gập) }. Trả về { lon, nho } để phóng to, thu nhỏ.
  function hien(o1, id, h, tc) {
    var k, tl = 1, keo = null, boQua = false, cham2 = 0, rongCu = 0;
    function dung(giu) {
      var W = Math.floor(o1.clientWidth); if (W < 60) return; rongCu = W; k = ve(id, h, W, tc.toi ? TOI : SANG, tc.dong);
      if (!giu) tl = Math.min(1, Math.max(0.72, W / k.w)); o1.innerHTML = khung(k, ' role="group" aria-label="' + esc(tim(id).ten + ": " + (h.ten || "")) + '"'); dat(tl);
      if (!giu && k.w * tl > W) o1.scrollLeft = k.tam * tl - W / 2;
    }
    function dat(m, x, y) { var s = o1.firstChild, cu = tl; if (!s) return; tl = Math.max(0.35, Math.min(3, m)); s.setAttribute("width", r(k.w * tl)); s.setAttribute("height", r(k.h * tl)); s.style.margin = k.w * tl < o1.clientWidth ? "0 auto" : "0"; if (cu !== tl) { x = x == null ? o1.clientWidth / 2 : x; y = y == null ? o1.clientHeight / 2 : y; o1.scrollLeft = (o1.scrollLeft + x) * tl / cu - x; o1.scrollTop = (o1.scrollTop + y) * tl / cu - y; } }
    function nhan(e) { if (boQua) { boQua = false; return; } var n = e.target.closest("[data-gap],[data-nghe]"); if (!n) return; if (n.dataset.gap !== undefined) { tc.dong[n.dataset.gap] = !tc.dong[n.dataset.gap]; dung(true); var m = o1.querySelector('[data-gap="' + n.dataset.gap + '"]'); if (m && e.type === "keydown") m.focus(); } else tc.nghe(+n.dataset.nghe); }
    o1.onclick = nhan; o1.onkeydown = function (e) { if ((e.key === "Enter" || e.key === " ") && e.target.closest("[data-gap],[data-nghe]")) { e.preventDefault(); boQua = false; nhan(e); } };
    o1.onmousedown = function (e) { if (e.button || o1.scrollWidth <= o1.clientWidth && o1.scrollHeight <= o1.clientHeight) return; keo = [e.clientX, e.clientY, o1.scrollLeft, o1.scrollTop]; boQua = false; };
    o1.onmousemove = function (e) { if (!keo) return; if (!(e.buttons & 1)) { keo = null; return; } var dx = e.clientX - keo[0], dy = e.clientY - keo[1]; if (Math.abs(dx) + Math.abs(dy) > 5) boQua = true; if (boQua) { o1.scrollLeft = keo[2] - dx; o1.scrollTop = keo[3] - dy; } };
    o1.onmouseup = o1.onmouseleave = function () { keo = null; };
    o1.onwheel = function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var b = o1.getBoundingClientRect(); dat(tl * Math.exp(-e.deltaY * 0.004), e.clientX - b.left, e.clientY - b.top); };
    o1.ontouchmove = function (e) { if (e.touches.length !== 2) return; e.preventDefault(); var a = e.touches[0], c = e.touches[1], d = Math.hypot(a.clientX - c.clientX, a.clientY - c.clientY), b = o1.getBoundingClientRect(); if (cham2) dat(tl * d / cham2, (a.clientX + c.clientX) / 2 - b.left, (a.clientY + c.clientY) / 2 - b.top); cham2 = d; }; o1.ontouchend = o1.ontouchcancel = function () { cham2 = 0; };
    dung(); if (Math.abs(o1.clientWidth - rongCu) > 4) dung();       // hình vừa vẽ làm hiện thanh cuộn (Windows): vẽ lại cho vừa
    choPhong(function () { if (o1.isConnected) dung(); });
    return { lon: function () { dat(tl * 1.25); }, nho: function () { dat(tl / 1.25); }, lai: function () { if (Math.abs(o1.clientWidth - rongCu) > 24) dung(); } };
  }

  // Ảnh PNG nền sáng, xếp theo khổ rộng, có tên cuộc họp và ngày. Trả về { tep: Blob, ten }.
  function anh(id, h) { PHONG = PHONG_MAY; try { return xuatAnh(id, h); } finally { PHONG = PHONG_WEB; } }
  function xuatAnh(id, h) {
    var d = tim(id), k = ve(id, h, d.xuat, SANG, {}), le = 32, M = SANG, dau = "", cao = le, w = Math.max(k.w, 560), ngay = new Date(h.tao).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    if (id !== "mot_trang") { var t = gay(h.ten || "Cuộc họp", w, 22, 700); dau = viet(t, 0, 0, { co: 22, dam: 700, mau: M.chu }) + viet([d.ten + ", cuộc họp ngày " + ngay], 0, t.length * LH(22) + 3, { co: 14, mau: M.mo }); cao = le + t.length * LH(22) + 44; }
    var K = { w: w + 2 * le, h: cao + k.h + 62, svg: "" }; K.svg = o(0, 0, K.w, K.h, 0, M.nen) + '<g transform="translate(' + le + " " + le + ')">' + dau + '</g><g transform="translate(' + r(le + (w - k.w) / 2) + " " + r(cao) + ')">' + k.svg + "</g>" + viet(["Ghi chú cuộc họp bằng TISA BOT"], K.w - le, K.h - 34, { co: 12.5, mau: M.mo, neo: "end" });
    var tl = Math.min(2, Math.sqrt(16e6 / (K.w * K.h)), 8000 / Math.max(K.w, K.h)), url = URL.createObjectURL(new Blob([khung(K)], { type: "image/svg+xml;charset=utf-8" }));
    return new Promise(function (duoc, hong) {
      var im = new Image(); im.onerror = function () { URL.revokeObjectURL(url); hong(new Error("Chưa tạo được ảnh.")); };
      im.onload = function () { var c = document.createElement("canvas"); c.width = Math.round(K.w * tl); c.height = Math.round(K.h * tl); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(function (b) { if (b) duoc({ tep: b, ten: slug(d.ten) + "-" + slug(h.ten || "cuoc-hop").slice(0, 50).replace(/-[^-]*$/, function (x) { return slug(h.ten || "").length > 50 ? "" : x; }) + ".png" }); else hong(new Error("Chưa tạo được ảnh.")); }, "image/png"); };
      im.src = url;
    });
  }
  function slug(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80); }
  return { ds: ds, tim: tim, hien: hien, anh: anh, svg: function (id, h, W, toi) { return khung(ve(id, h, W, toi ? TOI : SANG, {})); } };
})();
