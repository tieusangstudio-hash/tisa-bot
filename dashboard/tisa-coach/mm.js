(function () {
"use strict";
/* ===================== Sơ đồ tư duy — TISA ===================== */
const FONT = '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const BR = ["#E2A81C", "#EF5B5B", "#14A89A", "#5B6CF0", "#3FA858", "#D946A8", "#F28C28", "#2D9CDB"];
const FILLS = [null, "#E2A81C", "#EF5B5B", "#14A89A", "#5B6CF0", "#3FA858", "#D946A8", "#F28C28", "#2D9CDB", "#17150F", "#FFFFFF", "#FFF1B8"];
const PEN_COLORS = ["#17150F", "#EF5B5B", "#F28C28", "#3FA858", "#2D9CDB", "#D946A8"];
const PEN_W = [3, 6, 11];
const EMOJIS = ["✅", "⭐", "💡", "❗", "❓", "🎯", "🎬", "📷", "🎤", "📈", "💰", "🔥", "🚀", "📱", "🎥", "✂️", "🎵", "🧠", "🤖", "📝", "📌", "📅", "⏰", "👥", "💬", "❤️", "👍", "⚠️", "🏆", "🎁", "🔑", "🌐", "📣", "🛒", "🎓", "📚", "✍️", "🔍", "⚙️", "➡️"];
const SZ = { s: 13, m: 15, l: 19 }, SZR = { s: 17, m: 21, l: 27 };
const SHAPES = { pill: 1, rect: 1, line: 1, frame: 1 }; // hình dạng nhánh hợp lệ (frame = "Khung nhạt")
const IMGW = { s: 80, m: 140, l: 220 };
const LAYOUTS = [["radial", "Sơ đồ tư duy"], ["right", "Cây sang phải"], ["left", "Cây sang trái"], ["down", "Cây xuống"],
  ["tl-box", "Timeline – ô nằm trên trục"], ["tl-dot", "Timeline – chấm tròn trên trục"], ["tl-alt", "Timeline – nhánh trên/dưới trục"],
  ["fish-r", "Xương cá – đầu bên phải"], ["fish-l", "Xương cá – đầu bên trái"], ["fish-s", "Xương cá – xương thẳng đứng"]];
const MAXHIST = 100;
const FONTS = [
  ["Be Vietnam Pro", '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'],
  ["Montserrat", '"Montserrat", "Be Vietnam Pro", system-ui, sans-serif'],
  ["Nunito", '"Nunito", "Be Vietnam Pro", system-ui, sans-serif'],
  ["Roboto Slab", '"Roboto Slab", Georgia, "Times New Roman", serif'],
  ["Playfair Display", '"Playfair Display", Georgia, "Times New Roman", serif'],
  ["Dancing Script", '"Dancing Script", "Segoe Script", "Brush Script MT", cursive'],
  ["Pacifico", '"Pacifico", "Segoe Script", "Brush Script MT", cursive'],
  ["JetBrains Mono", '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace'],
  ["Arial", "Arial, Helvetica, sans-serif"],
  ["Times New Roman", '"Times New Roman", Times, serif']
];
const fontCss = (n) => (FONTS.find((f) => f[0] === n) || FONTS[0])[1];
const TEXT_COLORS = [null, "#17150F", "#FFFFFF", "#EF5B5B", "#F28C28", "#E2A81C", "#3FA858", "#14A89A", "#2D9CDB", "#5B6CF0", "#D946A8", "#8A6A00"];
const TEXT_BGS = [null, "#FFF1B8", "#FFFFFF", "#17150F"];

const S = {
  root: null, doc: null, L: {}, P: {}, sel: null, mode: "select", tool: "pen", penColor: PEN_COLORS[0], penW: 1,
  panelOpen: true, undo: [], redo: [], dirty: false, viewDirty: false, view: { x: 0, y: 0, k: 1 },
  editing: null, present: null, imgs: {}, index: [], savedImgs: new Set(), pointers: new Map(),
  space: false, spaceMoved: false, selText: null, tedit: null, fmtKey: null, fmtT: 0,
  textDef: { ff: "Be Vietnam Pro", fs: 28, b: 0, i: 0, u: 0, al: "l", lh: 1.2, c: null, bg: null, bd: 0 }, gesture: null, T: null, lastTap: { id: null, t: 0 }, sizeWarnAt: 0, renderQ: 0
};
let saveTimer = 0;

const q = (s) => S.root.querySelector(s);
const qa = (s) => Array.from(S.root.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isPhone = () => window.matchMedia("(max-width: 760px)").matches;
const isVisible = () => !!S.root && S.root.offsetParent !== null && !S.root.hidden;
const toast = (m, k) => window.TisaUI.toast(m, k);
const uid = (p) => window.TisaUI.uid(p);

function lum(hex) {
  const h = hex.replace("#", ""); const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  const f = (c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
const textOn = (hex) => (lum(hex) > 0.36 ? "#17150F" : "#FFFFFF");

function themeColors() {
  bgVars(); // nền tùy chọn (p7bg.js): đặt biến màu riêng cho khung vẽ trước khi đọc
  const cs = getComputedStyle(S.cv || S.root);
  const g = (n, d) => (cs.getPropertyValue(n).trim() || d);
  S.T = { bg: g("--bg", "#F4F3EF"), surface: g("--surface", "#FFFFFF"), line: g("--line", "#DCD8CC"), ink: g("--ink", "#17150F"), ink2: g("--ink-2", "#6B665A"), gold: g("--gold", "#D9441A") };
  bgPost(); // p7bg.js: bổ sung S.T.dark/custom và vẽ lại nền
  return S.T;
}

const ICONS = {
  flow: "M4 4h7v6H4zM13 14h7v6h-7zM7.5 10v3a3 3 0 0 0 3 3H13",
  video: "M3 7.5A2.5 2.5 0 0 1 5.5 5h8A2.5 2.5 0 0 1 16 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-8A2.5 2.5 0 0 1 3 16.5zM16 10.5l5-3v9l-5-3M8 9.5v5l4-2.5z",
  menu: "M4 6h16M4 12h16M4 18h16",
  undo: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
  redo: "m15 14 5-5-5-5M20 9H9a5 5 0 0 0 0 10h3",
  rows: "M4 5h16v5H4zM4 14h16v5H4z",
  child: "M5 12h6M11 12a4 4 0 0 0 4-4V6M11 12a4 4 0 0 1 4 4v2M17 3v6M14 6h6",
  sib: "M4 12h5M9 12h4M13 5v14M13 5h4M13 19h4M19 14v6M16 17h6",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  cursor: "m5 3 14 7-6 2-2 6z",
  pen: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3",
  zoomin: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6M11 8v6",
  zoomout: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6",
  fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  download: "M12 3v12M7 10l5 5 5-5M4 20h16",
  present: "M3 4h18v12H3zM8 20h8M12 16v4M10 8l5 2-5 2z",
  focus: "M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 12a3 3 0 1 0 6 0 3 3 0 0 0-6 0z",
  style: "M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.5-2.2-.6-1.4.2-2.8 1.8-2.8H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01",
  plus: "M12 5v14M5 12h14",
  copy: "M9 9h11v11H9zM5 15V4h11",
  close: "M6 6l12 12M18 6 6 18",
  hl: "M4 20h6M14 4l6 6-8 8-6-6zM6 18l2-2",
  eraser: "M4 15 14 5l6 6-8 8H8zM9 10l6 6M12 19h8",
  text: "M5 7V4h14v3M12 4v16M9 20h6",
  rect: "M4 6h16v12H4z",
  ell: "M12 5c5 0 9 3 9 7s-4 7-9 7-9-3-9-7 4-7 9-7z",
  arrow: "M5 19 19 5M10 5h9v9",
  line: "M5 19 19 5",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01",
  note: "M5 4h14v12l-5 5H5zM14 21v-5h5M8 9h8M8 13h4",
  upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  chev: "m6 9 6 6 6-6",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  clear: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"
};
const ico = (n, sw) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

/* ===================== Mô hình dữ liệu & mẫu ===================== */
function newNodeId() { return "n" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3); }
function newDoc(title, layout) {
  const rid = newNodeId();
  return { v: 1, id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: title || "Sơ đồ mới", layout: layout || "radial", ln: "curve", look: "tidy", rootId: rid,
    nodes: { [rid]: { id: rid, t: "", ch: [], hid: 1 } }, strokes: [], view: null, updated: Date.now() }; // hid: 1 = chưa có chủ đề trung tâm (nháy đúp vào khung để tạo)
}
/* Chuyển cây lồng nhau {t, ic, note, col, ch:[...]} thành doc phẳng */
function docFromTree(title, layout, tree) {
  const d = newDoc(title, layout); d.nodes = {}; let bi = 0, sizeR = 0, sizeL = 0;
  const count = (n) => 1 + (n.ch || []).reduce((a, c) => a + count(c), 0);
  const mk = (t, parent) => {
    const id = newNodeId(); const n = { id, t: t.t, ch: [] };
    ["ic", "note", "shape", "fill", "fs", "b", "ln", "col", "cl", "ff", "i", "u", "st", "dg", "al", "tc", "hid", "img"].forEach((k) => { if (t[k] != null) n[k] = t[k]; });
    d.nodes[id] = n;
    if (!parent) d.rootId = id;
    else if (parent === d.nodes[d.rootId]) {
      if (!n.col) n.col = BR[bi % BR.length]; bi++;
      const c = count(t); if (sizeR <= sizeL) { n.sd = "r"; sizeR += c; } else { n.sd = "l"; sizeL += c; }
    }
    (t.ch || []).forEach((c) => n.ch.push(mk(c, n)));
    return id;
  };
  mk(tree, null);
  return d;
}
const T = (t, ch, o) => Object.assign({ t, ch: ch || [] }, o || {});

const TEMPLATES = [
  { id: "blank", icon: "⬜", name: "Trống", desc: "Khung trống hoàn toàn — nháy đúp chuột để tạo chủ đề trung tâm, hoặc vẽ / tạo quy trình.", layout: "radial", tree: T("", [], { hid: 1 }) },
  { id: "basic", icon: "🧠", name: "Sơ đồ tư duy cơ bản", desc: "Chủ đề ở giữa, 4 nhánh chính tỏa ra hai bên.", layout: "radial",
    tree: T("Chủ đề chính", [T("Nhánh 1", [T("Ý nhỏ 1.1"), T("Ý nhỏ 1.2")]), T("Nhánh 2", [T("Ý nhỏ 2.1"), T("Ý nhỏ 2.2")]), T("Nhánh 3", [T("Ý nhỏ 3.1"), T("Ý nhỏ 3.2")]), T("Nhánh 4", [T("Ý nhỏ 4.1"), T("Ý nhỏ 4.2")])]) },
  { id: "lesson", icon: "🎓", name: "Kế hoạch bài giảng", desc: "Mục tiêu, mở bài, nội dung, thực hành, tổng kết.", layout: "right",
    tree: T("Kế hoạch bài giảng", [
      T("Mục tiêu bài học", [T("Học viên hiểu được…"), T("Học viên làm được…"), T("Học viên áp dụng ngay…")], { ic: "🎯" }),
      T("Mở bài (5 phút)", [T("Câu hỏi khởi động"), T("Hook: vấn đề thực tế")], { ic: "🔥" }),
      T("Nội dung chính (30 phút)", [T("Ý 1: Khái niệm"), T("Ý 2: Cách làm từng bước"), T("Ý 3: Lỗi thường gặp"), T("Ví dụ minh họa")], { ic: "📚" }),
      T("Thực hành (20 phút)", [T("Bài tập tại lớp"), T("Hướng dẫn & sửa lỗi")], { ic: "✍️" }),
      T("Tổng kết & bài tập về nhà", [T("3 điều cần nhớ"), T("Giao bài tập"), T("Hạn nộp")], { ic: "✅" }),
      T("Đánh giá", [T("Câu hỏi kiểm tra nhanh"), T("Phản hồi của học viên")], { ic: "⭐" })]) },
  { id: "video", icon: "🎬", name: "Quy trình quay dựng video", desc: "5 bước từ ý tưởng, kịch bản, quay, dựng đến đăng.", layout: "right",
    tree: T("Quy trình làm video", [
      T("1. Ý tưởng & kịch bản", [T("Chọn chủ đề & chân dung khán giả"), T("Viết hook 3 giây đầu"), T("Soạn kịch bản & lời thoại")], { ic: "💡" }),
      T("2. Chuẩn bị", [T("Địa điểm & ánh sáng"), T("Thiết bị: điện thoại, mic, tripod"), T("Đạo cụ & trang phục")], { ic: "📋" }),
      T("3. Quay", [T("Khung hình dọc 9:16"), T("Quay nhiều góc (rộng / trung / cận)"), T("Thu âm sạch")], { ic: "📷" }),
      T("4. Dựng", [T("Cắt bỏ đoạn thừa"), T("Phụ đề & hiệu ứng"), T("Nhạc nền & âm thanh")], { ic: "✂️" }),
      T("5. Xuất & đăng", [T("Xuất 1080×1920"), T("Viết caption & hashtag"), T("Đăng đúng giờ vàng")], { ic: "🚀" })]) },
  { id: "funnel", icon: "📈", name: "Phễu marketing / Kế hoạch nội dung", desc: "Nhận biết → Quan tâm → Cân nhắc → Mua hàng → Giới thiệu.", layout: "down",
    tree: T("Phễu marketing", [
      T("Nhận biết", [T("TikTok / Reels"), T("Quảng cáo Facebook"), T("SEO / Google")], { ic: "📣" }),
      T("Quan tâm", [T("Fanpage & Group"), T("Email / Zalo")], { ic: "👀" }),
      T("Cân nhắc", [T("Lớp Zoom miễn phí"), T("Case study học viên"), T("Tư vấn 1-1")], { ic: "🤔" }),
      T("Mua hàng", [T("Ưu đãi giới hạn"), T("Chốt đơn")], { ic: "💰" }),
      T("Giới thiệu", [T("Chăm sóc sau bán"), T("Xin đánh giá")], { ic: "❤️" })]) },
  { id: "swot", icon: "🧭", name: "Phân tích SWOT", desc: "Điểm mạnh, điểm yếu, cơ hội, thách thức.", layout: "radial",
    tree: T("Phân tích SWOT", [
      T("S – Điểm mạnh", [T("Kinh nghiệm thực chiến"), T("Thương hiệu cá nhân"), T("Giáo trình bài bản")], { col: "#3FA858", ic: "💪" }),
      T("W – Điểm yếu", [T("Nguồn lực mỏng"), T("Phụ thuộc một kênh")], { col: "#EF5B5B", ic: "⚠️" }),
      T("O – Cơ hội", [T("Nhu cầu video ngắn tăng"), T("AI hỗ trợ sản xuất")], { col: "#2D9CDB", ic: "🌐" }),
      T("T – Thách thức", [T("Đối thủ đông"), T("Thuật toán thay đổi")], { col: "#F28C28", ic: "🔥" })]) },
  { id: "5w1h", icon: "❓", name: "5W1H", desc: "Ai, cái gì, khi nào, ở đâu, vì sao, như thế nào.", layout: "radial",
    tree: T("Vấn đề cần phân tích", [
      T("What – Là gì?", [T("Việc cần làm là gì?"), T("Kết quả mong muốn?")], { ic: "❓" }),
      T("Why – Vì sao?", [T("Mục đích"), T("Lợi ích")], { ic: "💡" }),
      T("Who – Ai?", [T("Ai thực hiện?"), T("Ai hưởng lợi?")], { ic: "👥" }),
      T("When – Khi nào?", [T("Bắt đầu"), T("Hạn chót")], { ic: "⏰" }),
      T("Where – Ở đâu?", [T("Địa điểm / kênh")], { ic: "📌" }),
      T("How – Thế nào?", [T("Các bước thực hiện"), T("Nguồn lực cần có")], { ic: "⚙️" })]) },
  { id: "roadmap", icon: "🗺️", name: "Kế hoạch dự án / Lộ trình khóa học", desc: "Các giai đoạn từ chuẩn bị đến đánh giá.", layout: "right",
    tree: T("Lộ trình khóa học", [
      T("Giai đoạn 1: Chuẩn bị", [T("Khảo sát học viên"), T("Xây dựng giáo trình"), T("Chuẩn bị học liệu")], { ic: "📋" }),
      T("Giai đoạn 2: Truyền thông", [T("Làm landing page"), T("Chạy quảng cáo"), T("Lớp Zoom thử")], { ic: "📣" }),
      T("Giai đoạn 3: Khai giảng", [T("Buổi 1–3: Nền tảng"), T("Buổi 4–6: Thực hành"), T("Buổi 7–8: Dự án")], { ic: "🎓" }),
      T("Giai đoạn 4: Đồng hành", [T("Nhóm hỗ trợ"), T("Chấm & góp ý bài")], { ic: "🤝" }),
      T("Giai đoạn 5: Đánh giá", [T("Khảo sát hài lòng"), T("Case study & testimonial")], { ic: "🏆" })]) }
];

function sampleDoc() {
  const d = docFromTree("Khóa học Quay dựng bằng điện thoại", "radial",
    T("Quay dựng video bằng điện thoại", [
      T("Quay video", [T("Khung hình dọc 9:16", [], { ic: "📱" }), T("Ánh sáng tự nhiên gần cửa sổ", [], { ic: "💡" }), T("Giữ máy chắc: tripod / gimbal"), T("Quay 3 cỡ cảnh: rộng – trung – cận", [], { note: "Mẹo: quay thừa 3 giây ở đầu và cuối mỗi cảnh để dễ cắt ghép." })], { ic: "🎬" }),
      T("Âm thanh", [T("Mic cài áo", [], { ic: "🎤" }), T("Phòng yên tĩnh, bớt tiếng vang"), T("Kiểm tra thu thử")], { ic: "🎤" }),
      T("Dựng video", [T("Cắt nhịp nhanh, bỏ đoạn thừa", [], { ic: "✂️" }), T("Phụ đề tiếng Việt rõ ràng"), T("Nhạc nền nhỏ hơn giọng nói")], { ic: "✂️" }),
      T("Kịch bản & hook", [T("Hook 3 giây đầu", [], { ic: "🔥" }), T("1 video = 1 ý chính"), T("Kêu gọi hành động ở cuối", [], { ic: "🎯" })], { ic: "📝" }),
      T("Đăng & đo lường", [T("Giờ vàng đăng bài"), T("Theo dõi lượt xem, giữ chân", [], { ic: "📈" }), T("Rút kinh nghiệm cho video sau")], { ic: "🚀" })]));
  d.sample = true; return d;
}

/* ---- thao tác trên cây ---- */
function reindex() {
  const P = {}; const N = S.doc.nodes;
  Object.keys(N).forEach((id) => { N[id].ch = (N[id].ch || []).filter((c) => N[c]); N[id].ch.forEach((c) => (P[c] = id)); });
  S.P = P;
  Object.keys(N).forEach((id) => { if (P[id] && N[id].fl) delete N[id].fl; }); // ô tự do đã gắn vào nhánh khác thì bỏ cờ fl
  S.doc.rels = Array.isArray(S.doc.rels) ? S.doc.rels.filter((r) => r && N[r.a] && N[r.b] && r.a !== r.b) : []; // dây liên kết: bỏ dây có nhánh đã bị xóa
}
function normalizeDoc(d) {
  if (!d || typeof d !== "object" || !d.nodes || typeof d.nodes !== "object") return null;
  if (!d.rootId || !d.nodes[d.rootId]) { const r = Object.keys(d.nodes).find((k) => !Object.values(d.nodes).some((n) => (n.ch || []).includes(k))); if (!r) return null; d.rootId = r; }
  Object.keys(d.nodes).forEach((k) => { const n = d.nodes[k]; n.id = k; nodeCleanText(n); if (!Array.isArray(n.ch)) n.ch = []; if (typeof n.t !== "string") n.t = ""; if (n.shape != null && (typeof n.shape !== "string" || SHAPES[n.shape] !== 1)) delete n.shape; if (n.url != null) { const r = typeof n.url === "string" ? cleanUrl(n.url) : {}; if (r.url) n.url = r.url; else delete n.url; } });
  Object.keys(d.nodes).forEach((k) => { const n = d.nodes[k]; // chủ đề trung tâm ẩn (hid) / vị trí (rp) chỉ hợp lệ ở gốc
    if (k === d.rootId && n.hid === 1 && (!Array.isArray(n.ch) || !n.ch.length)) { n.ch = []; n.t = ""; } else delete n.hid;
    const rp = n.rp; if (k === d.rootId && !n.hid && rp && typeof rp === "object" && isFinite(rp.x) && isFinite(rp.y) && (rp.x || rp.y)) n.rp = { x: Math.round(+rp.x), y: Math.round(+rp.y) }; else delete n.rp; });
  if (!Array.isArray(d.strokes)) d.strokes = [];
  d.strokes = d.strokes.filter((s) => s && typeof s === "object" && (s.k === "text" ? typeof s.t === "string" && isFinite(s.x) && isFinite(s.y) : s.k === "img" ? foValidImg(s) : s.k === "vid" ? vdValid(s) : s.k === "pn" ? flValid(s) : s.k === "pc" ? fcValid(s) : Array.isArray(s.p) && s.p.length));
  d.strokes.forEach((s) => { foCleanStyle(s); if (!s.id) s.id = "s" + Math.random().toString(36).slice(2, 8); });
  d.strokes = flPrune(d.strokes); // mũi tên quy trình mất một đầu thì bỏ
  if (!LAYOUTS.some((l) => l[0] === d.layout)) d.layout = "radial";
  if (d.look !== "tidy") delete d.look; // kiểu hiển thị "Đồng đều" (mọi nhánh có nền, cùng cấp bằng nhau); không có = kiểu cổ điển
  if (d.ln !== "straight") d.ln = "curve";
  if (typeof d.title !== "string" || !d.title) d.title = "Sơ đồ chưa đặt tên";
  if (!d.updated) d.updated = Date.now();
  { const bg = bgSanitize(d.bg); if (bg) d.bg = bg; else delete d.bg; } // nền khung vẽ (p7bg.js)
  if (typeof d.folder !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(d.folder)) delete d.folder; // thư mục chứa sơ đồ (không thuộc lịch sử hoàn tác)
  // gỡ nút mồ côi / chu trình
  // ô tự do (fl:{x,y}) là gốc của cây riêng: chỉ giữ nếu không phải con của nhánh nào
  const isChild = new Set(); Object.values(d.nodes).forEach((n) => n.ch.forEach((c) => isChild.add(c)));
  const seeds = [d.rootId];
  Object.keys(d.nodes).forEach((k) => {
    const n = d.nodes[k]; const f = n.fl;
    if (k !== d.rootId && !isChild.has(k) && f && typeof f === "object" && isFinite(f.x) && isFinite(f.y)) { n.fl = { x: +f.x, y: +f.y }; seeds.push(k); } else delete n.fl;
  });
  const seen = new Set(); const walk = (id) => { if (seen.has(id)) return; seen.add(id); d.nodes[id].ch = d.nodes[id].ch.filter((c) => d.nodes[c] && !seen.has(c)); d.nodes[id].ch.forEach(walk); };
  seeds.forEach(walk);
  Object.keys(d.nodes).forEach((k) => { if (!seen.has(k)) delete d.nodes[k]; });
  // dây liên kết giữa hai nhánh
  d.rels = Array.isArray(d.rels) ? d.rels.filter((r) => r && typeof r === "object" && d.nodes[r.a] && d.nodes[r.b] && r.a !== r.b) : [];
  const rids = new Set();
  d.rels.forEach((r) => {
    if (typeof r.id !== "string" || !r.id || rids.has(r.id)) r.id = "r" + Math.random().toString(36).slice(2, 8) + rids.size; rids.add(r.id);
    if (typeof r.t !== "string" || !r.t.trim()) delete r.t; else r.t = r.t.slice(0, 80);
    if (Array.isArray(r.o) && r.o.length === 2 && isFinite(r.o[0]) && isFinite(r.o[1])) r.o = [+r.o[0], +r.o[1]]; else delete r.o;
  });
  normalizeSheets(d); // nhiều map (p7s.js)
  return d;
}
const depthOf =(id) => { let n = 0, c = id; while (S.P[c]) { c = S.P[c]; n++; } return n; };
const isAncestor = (a, b) => { let c = b; while (c) { if (c === a) return true; c = S.P[c]; } return false; };
function inh(id, key, fb) { let c = id; while (c) { const v = S.doc.nodes[c][key]; if (v != null) return v; c = S.P[c]; } return fb; }
const bcol = (id) => inh(id, "col", BR[0]);
function subtreeIds(id, out) { out = out || []; out.push(id); S.doc.nodes[id].ch.forEach((c) => subtreeIds(c, out)); return out; }
function countDesc(id) { return subtreeIds(id).length - 1; }
function nextBranchColor() { const used = S.doc.nodes[S.doc.rootId].ch.map((c) => S.doc.nodes[c].col); for (const c of BR) if (!used.includes(c)) return c; return BR[used.length % BR.length]; }
/* chia đều các nhánh chính của chủ đề trung tâm sang hai bên (nửa đầu bên phải, nửa sau bên trái, theo số chủ đề con) */
function balanceSides(d) {
  const N = d.nodes, rk = N[d.rootId].ch.filter((c) => N[c]); if (rk.length < 2) return false;
  const cnt = (id) => 1 + N[id].ch.reduce((a, c) => a + cnt(c), 0), w = rk.map(cnt), total = w.reduce((a, b) => a + b, 0);
  let acc = 0; rk.forEach((c, i) => { if (acc * 2 < total) { N[c].sd = "r"; acc += w[i]; } else N[c].sd = "l"; });
  return true;
}
function lighterSide() {
  const r = S.doc.nodes[S.doc.rootId]; let a = 0, b = 0;
  r.ch.forEach((c) => { if (S.doc.nodes[c].sd === "l") b += countDesc(c) + 1; else a += countDesc(c) + 1; });
  return a <= b ? "r" : "l";
}

/* ===================== Lưu trữ & quản lý sơ đồ ===================== */
const mapKey = (id) => "mm_" + id;
function readIndex() {
  let idx = []; try { const v = window.TisaStore.get("mm_index"); if (Array.isArray(v)) idx = v.filter((x) => x && x.id); } catch (e) {}
  const out = []; const seen = new Set();
  idx.forEach((x) => { const d = window.TisaStore.get(mapKey(x.id)); if (d && d.nodes) { out.push({ id: x.id, title: d.title || x.title || "Sơ đồ", updated: d.updated || x.updated || 0, folder: d.folder || undefined }); seen.add(x.id); } });
  window.TisaStore.keys("mm_").forEach((k) => {
    if (k === "mm_index" || k === "mm_last" || k === "mm_folders") return; const id = k.slice(3); if (seen.has(id)) return;
    const d = window.TisaStore.get(k); if (d && d.nodes) { out.push({ id, title: d.title || "Sơ đồ", updated: d.updated || 0, folder: d.folder || undefined }); seen.add(id); }
  });
  out.sort((a, b) => b.updated - a.updated); return out;
}
function writeIndex() {
  const cur = S.doc; if (cur) { const e = S.index.find((x) => x.id === cur.id); if (e) { e.title = cur.title; e.updated = cur.updated; e.folder = cur.folder || undefined; } else S.index.unshift({ id: cur.id, title: cur.title, updated: cur.updated, folder: cur.folder || undefined }); }
  S.index.sort((a, b) => b.updated - a.updated);
  try { window.TisaStore.set("mm_index", S.index); } catch (e) { console.warn(e); }
}
function imgIdsOf(d) { const s = new Set(); eachImgHolder(d, (n) => { if (n.img) s.add(n.img); }); return s; } // nhánh + ảnh tự do, mọi map (p7s.js, p7i.js)
function getImg(id) {
  if (S.imgs[id]) return S.imgs[id];
  const r = window.TisaStore.get("mmimg_" + id); if (r && r.dataUrl) { S.imgs[id] = r.dataUrl; return r.dataUrl; } return null;
}
function saveNow() {
  clearTimeout(saveTimer); saveTimer = 0; saveFirst = 0;
  const d = S.doc; if (!d || (!S.dirty && !S.viewDirty)) return;
  if (S.dirty) d.updated = Date.now();
  { const vw = S.present ? S.present.prev.view : S.view; d.view = { x: Math.round(vw.x), y: Math.round(vw.y), k: +vw.k.toFixed(3) }; } // đang chiếu: lưu khung nhìn trước khi chiếu
  const cur = imgIdsOf(d);
  cur.forEach((id) => { if (S.imgs[id] && !window.TisaStore.get("mmimg_" + id)) window.TisaStore.set("mmimg_" + id, { dataUrl: S.imgs[id] }); });
  S.savedImgs.forEach((id) => { if (!cur.has(id)) window.TisaStore.del("mmimg_" + id); });
  S.savedImgs = cur;
  try {
    const json = JSON.stringify(d);
    if (json.length > 200000 && Date.now() - S.sizeWarnAt > 30000) { S.sizeWarnAt = Date.now(); toast("Sơ đồ này khá nặng (" + Math.round(json.length / 1000) + " KB) — hãy bớt nét vẽ hoặc chia thành nhiều sơ đồ.", "error"); }
    window.TisaStore.set(mapKey(d.id), d); writeIndex(); window.TisaStore.set("mm_last", { id: d.id });
  } catch (e) { console.error(e); toast("Không lưu được sơ đồ: " + e.message, "error"); }
  S.dirty = false; S.viewDirty = false; renderSide();
}
let saveFirst = 0;
function touch() {
  S.dirty = true; if (S.doc.sample) delete S.doc.sample; if (S.rcRec) rcTick();
  const now = Date.now(); if (!saveFirst) saveFirst = now;
  clearTimeout(saveTimer);
  /* lưu gần như tức thì: 150 ms sau thao tác cuối, tối đa 600 ms kể từ thao tác đầu */
  saveTimer = setTimeout(saveNow, Math.max(0, Math.min(150, saveFirst + 600 - now)));
}
function touchView() { if (S.present) return; S.viewDirty = true; clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 400); }

function openMap(id, opt) {
  opt = opt || {}; if (typeof rcBeforeOpen === "function") rcBeforeOpen(id);
  if (S.doc && S.doc.id !== id) saveNow();
  let d = window.TisaStore.get(mapKey(id)); d = d ? normalizeDoc(JSON.parse(JSON.stringify(d))) : null;
  if (!d) { d = newDoc("Sơ đồ mới"); }
  stopEdit(true); stopTextEdit(true); sheetsReset(); if (typeof vdPlayReset === "function") vdPlayReset();
  S.doc = d; S.selText = null; S.undo = []; S.redo = []; S.sel = null; prReset(); S.mode = "select"; S.dirty = false; S.viewDirty = false;
  S.savedImgs = imgIdsOf(d);
  reindex(); relayout();
  if (d.view && isFinite(d.view.k)) S.view = { x: d.view.x, y: d.view.y, k: d.view.k }; else fitView(false);
  applyView(); renderAll(); syncUI(); renderSide();
  try { window.TisaStore.set("mm_last", { id }); } catch (e) {}
  if (typeof bnAfterOpen === "function") bnAfterOpen(); // tải video nền: dựng lại khung/bảng cho sơ đồ này
}
function addDoc(d, select) {
  S.doc && saveNow();
  window.TisaStore.set(mapKey(d.id), d);
  S.index.unshift({ id: d.id, title: d.title, updated: d.updated, folder: d.folder || undefined }); try { window.TisaStore.set("mm_index", S.index); } catch (e) {}
  renderSide();
  if (select !== false) { openMap(d.id); fitView(false); applyView(); touchView(); }
}
function createFromTemplate(tpl) {
  const d = docFromTree(tpl.id === "blank" ? "Sơ đồ mới" : tpl.name, tpl.layout, JSON.parse(JSON.stringify(tpl.tree)));
  const fid = defaultFolderId(); if (fid) d.folder = fid; // sơ đồ mới nằm trong thư mục đang chọn / thư mục của sơ đồ đang mở
  addDoc(d); closeGallery(); toast("Đã tạo: " + d.title + (fid ? " (trong thư mục " + folderName(fid) + ")" : ""), "ok");
}
function cloneImages(d) {
  const map = {};
  eachImgHolder(d, (n) => { if (n.img) { const src = getImg(n.img); if (!src) { delete n.img; return; } if (!map[n.img]) { const nid = uid("i"); map[n.img] = nid; S.imgs[nid] = src; window.TisaStore.set("mmimg_" + nid, { dataUrl: src }); } n.img = map[n.img]; } });
  foPrune(d);
}
function duplicateMap(id) {
  if (S.doc && S.doc.id === id) saveNow();
  const src = window.TisaStore.get(mapKey(id)); if (!src) return;
  const d = JSON.parse(JSON.stringify(src)); d.id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  d.title = (d.title || "Sơ đồ") + " (bản sao)"; d.updated = Date.now(); delete d.sample; cloneImages(d);
  addDoc(d); toast("Đã nhân bản sơ đồ", "ok");
}
async function deleteMap(id) {
  const e = S.index.find((x) => x.id === id);
  const ok = await window.TisaUI.confirm({ title: "Xóa sơ đồ?", message: "Sơ đồ “" + (e ? e.title : "") + "” sẽ bị xóa vĩnh viễn, không thể khôi phục.", okText: "Xóa", danger: true });
  if (!ok) return;
  const d = window.TisaStore.get(mapKey(id)); if (d && d.nodes) imgIdsOf(d).forEach((i) => window.TisaStore.del("mmimg_" + i));
  window.TisaStore.del(mapKey(id));
  S.index = S.index.filter((x) => x.id !== id);
  if (S.doc && S.doc.id === id) { S.doc = null; S.dirty = false; S.viewDirty = false; clearTimeout(saveTimer); }
  try { window.TisaStore.set("mm_index", S.index); } catch (e2) {}
  if (!S.doc) { if (S.index.length) openMap(S.index[0].id); else { const nd = newDoc("Sơ đồ mới"); addDoc(nd); } }
  renderSide(); toast("Đã xóa sơ đồ", "ok");
}
function renameMap(title) {
  title = (title || "").trim().slice(0, 120); if (!title || title === S.doc.title) return;
  pushUndo(); S.doc.title = title; touch(); syncUI();
}

/* ---- lịch sử hoàn tác ---- */
function snapshot() { const d = S.doc; return JSON.stringify({ layout: d.layout, ln: d.ln, rootId: d.rootId, nodes: d.nodes, strokes: d.strokes, title: d.title, rels: d.rels || [], bg: d.bg || null, look: d.look || null }); }
function pushUndo(snap) { S.fmtKey = null; S.undo.push(snap || snapshot()); if (S.undo.length > MAXHIST) S.undo.shift(); S.redo = []; syncUI(); }
function restore(snap) {
  const o = JSON.parse(snap); const d = S.doc;
  d.layout = o.layout; d.ln = o.ln; d.rootId = o.rootId; d.nodes = o.nodes; d.strokes = o.strokes; d.title = o.title || d.title; d.rels = o.rels || []; if (o.bg) d.bg = o.bg; else delete d.bg; if (o.look) d.look = o.look; else delete d.look;
  reindex(); if (S.sel && !d.nodes[S.sel]) S.sel = null; if (S.selText && !getText(S.selText)) S.selText = null;
  relayout(); renderAll(); syncUI(); touch();
}
function doUndo() { if (S.flEd && typeof flEditStop === "function") flEditStop(true); if (S.editing || S.tedit || S.relEdit) return; if (!S.undo.length) return toast("Không còn bước để hoàn tác"); S.redo.push(snapshot()); restore(S.undo.pop()); }
function doRedo() { if (S.flEd && typeof flEditStop === "function") flEditStop(true); if (S.editing || S.tedit || S.relEdit) return; if (!S.redo.length) return toast("Không còn bước để làm lại"); S.undo.push(snapshot()); restore(S.redo.pop()); }

/* ---- ảnh ---- */
async function attachImage(nodeId, file) {
  const n = S.doc.nodes[nodeId]; if (!n) return;
  if (!file || !/^image\//.test(file.type)) return toast("Hãy chọn một tệp hình ảnh", "error");
  try {
    toast("Đang xử lý hình ảnh…");
    const r = await window.TisaUI.compressImage(file, 1000, 150000);
    if (r.dataUrl.length > 195000) return toast("Hình quá nặng, hãy chọn hình nhỏ hơn", "error");
    if (!S.doc.nodes[nodeId]) return;
    const id = uid("i"); S.imgs[id] = r.dataUrl; window.TisaStore.set("mmimg_" + id, { dataUrl: r.dataUrl });
    pushUndo(); n.img = id; n.iw = r.width; n.ih = r.height; if (!n.isz) n.isz = "m";
    relayout(); renderAll(); syncUI(); touch(); toast("Đã thêm hình vào nhánh", "ok");
  } catch (e) { toast(e.message || "Không thêm được hình", "error"); }
}
function removeImage(nodeId) {
  const n = S.doc.nodes[nodeId]; if (!n || !n.img) return;
  pushUndo(); delete n.img; delete n.iw; delete n.ih; relayout(); renderAll(); syncUI(); touch();
}

/* ---- đồng bộ từ thiết bị khác ---- */
function onStoreChange(key) {
  if (!S.root) return;
  if (key === "mm_index" || (key.startsWith("mm_") && key !== "mm_last")) {
    const wasCur = S.doc && key === mapKey(S.doc.id);
    S.index = readIndex();
    if (S.doc && S.doc.sample && !S.dirty && S.index.some((x) => x.id !== S.doc.id)) {
      // bản mẫu chưa chỉnh sửa → thay bằng dữ liệu thật từ đám mây
      const sid = S.doc.id; window.TisaStore.del(mapKey(sid)); S.index = S.index.filter((x) => x.id !== sid);
      let last = null; try { last = window.TisaStore.get("mm_last"); } catch (e) {}
      const tgt = (last && S.index.find((x) => x.id === last.id)) || S.index[0]; S.doc = null; openMap(tgt.id); return;
    }
    if (wasCur) {
      const d = window.TisaStore.get(key);
      if (!d) { S.doc = null; S.dirty = false; if (S.index.length) openMap(S.index[0].id); else addDoc(newDoc("Sơ đồ mới")); return; }
      if ((d.folder || "") !== (S.doc.folder || "")) { if (d.folder) S.doc.folder = d.folder; else delete S.doc.folder; } // thư mục đổi từ thiết bị khác (không cần tải lại nội dung)
      if (!S.dirty && !S.editing && d.updated !== S.doc.updated) {
        const nd = normalizeDoc(JSON.parse(JSON.stringify(d))); if (nd) { keepLocalSheet(nd, S.doc); S.doc = nd; S.savedImgs = imgIdsOf(nd); reindex(); if (S.sel && !nd.nodes[S.sel]) S.sel = null; relayout(); renderAll(); syncUI(); }
      }
    }
    renderSide();
  } else if (key.startsWith("mmimg_")) {
    const id = key.slice(6); delete S.imgs[id]; if (S.doc && (Object.values(S.doc.nodes).some((n) => n.img === id) || imgIdsOf(S.doc).has(id))) { relayout(); renderAll(); }   // cả ảnh tự do (nằm trong strokes), không chỉ ảnh gắn nhánh
  }
}

/* ===================== Thư mục quản lý sơ đồ =====================
   - Danh sách thư mục: khóa TisaStore "mm_folders" = [{id,name,cl?,u}]  (cl = đang thu gọn)
   - Mỗi sơ đồ thuộc thư mục nào: d.folder (chuỗi id) nằm TRONG tài liệu sơ đồ → chuyển thư mục = ghi lại đúng sơ đồ đó.
   - d.folder trỏ tới thư mục đã xóa/không tồn tại → coi như "Không có thư mục" (không cần ghi lại hàng loạt khi xóa thư mục).
   - Thư mục không thuộc lịch sử hoàn tác (snapshot/restore không đụng tới d.folder). */
ICONS.folder = "M3 7.5A1.5 1.5 0 0 1 4.5 6H9l2 2.5h8.5A1.5 1.5 0 0 1 21 10v7.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z";
ICONS.folderplus = ICONS.folder + "M12 11.5v5M9.5 14h5";
ICONS.fmove = ICONS.folder + "M8.5 14h6M12.5 11.5 15 14l-2.5 2.5";
const FKEY = "mm_folders", FNAME_MAX = 60, FOLDER_MAX = 100, FID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const F = { active: null, lastCur: null, ren: null, newOpen: false, pendingMove: null, dragId: null, menu: null, wired: false };

function readFolders() {
  let v = null; try { v = window.TisaStore.get(FKEY); } catch (e) {}
  if (!Array.isArray(v)) return [];
  const seen = new Set(), out = [];
  v.forEach((f) => { if (f && typeof f.id === "string" && FID_RE.test(f.id) && !seen.has(f.id)) { seen.add(f.id); out.push({ id: f.id, name: String(f.name || "Thư mục").slice(0, FNAME_MAX), cl: !!f.cl, u: +f.u || 0 }); } });
  return out;
}
function writeFolders(list) {
  try { window.TisaStore.set(FKEY, list.map((f) => { const o = { id: f.id, name: f.name, u: f.u || Date.now() }; if (f.cl) o.cl = true; return o; })); } catch (e) { console.warn(e); }
}
const foldKey = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");
const folderName = (id) => { const f = readFolders().find((x) => x.id === id); return f ? f.name : ""; };
/* thư mục mà sơ đồ mới sẽ được tạo vào: thư mục đang chọn / thư mục của sơ đồ đang mở */
function defaultFolderId() {
  const list = readFolders(); const id = F.active != null ? F.active : (S.doc && S.doc.folder) || "";
  return id && list.some((f) => f.id === id) ? id : "";
}
function createFolder(name) {
  name = String(name || "").replace(/\s+/g, " ").trim().slice(0, FNAME_MAX);
  if (!name) { toast("Hãy nhập tên thư mục", "error"); return null; }
  const list = readFolders(); if (list.length >= FOLDER_MAX) { toast("Bạn đã đạt tối đa " + FOLDER_MAX + " thư mục", "error"); return null; }
  const id = "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  list.push({ id, name, cl: false, u: Date.now() }); writeFolders(list); F.active = id; return id;
}
function renameFolder(id, name) {
  name = String(name || "").replace(/\s+/g, " ").trim().slice(0, FNAME_MAX); const list = readFolders(); const f = list.find((x) => x.id === id);
  if (!f || !name || name === f.name) return; f.name = name; f.u = Date.now(); writeFolders(list);
}
function setFolderCollapsed(id, cl) {
  const list = readFolders(); const f = list.find((x) => x.id === id); if (!f || f.cl === cl) return; f.cl = cl; f.u = Date.now(); writeFolders(list);
}
async function deleteFolder(id) {
  const f = readFolders().find((x) => x.id === id); if (!f) return;
  const n = S.index.filter((x) => x.folder === id).length;
  const ok = await window.TisaUI.confirm({ title: "Xóa thư mục?", message: "Thư mục “" + f.name + "” sẽ bị xóa." + (n ? " " + n + " sơ đồ bên trong KHÔNG bị xóa — chúng sẽ chuyển về mục “Không có thư mục”." : ""), okText: "Xóa thư mục", danger: true });
  if (!ok) return;
  writeFolders(readFolders().filter((x) => x.id !== id));
  S.index.forEach((x) => { if (x.folder === id) delete x.folder; });
  if (F.active === id) F.active = null;
  renderSide(); toast("Đã xóa thư mục — sơ đồ vẫn được giữ lại", "ok");
}
/* chuyển sơ đồ vào thư mục (fid rỗng = bỏ khỏi thư mục). Không đổi "updated" nên thứ tự danh sách không xáo trộn. */
function moveMap(id, fid, quiet) {
  fid = fid && readFolders().some((f) => f.id === fid) ? fid : "";
  const stored = window.TisaStore.get(mapKey(id)); if (!stored || !stored.nodes) return;
  const isCur = !!S.doc && S.doc.id === id;
  if ((stored.folder || "") === fid && (!isCur || (S.doc.folder || "") === fid)) return;
  if (isCur) { saveNow(); if (fid) S.doc.folder = fid; else delete S.doc.folder; }
  const d = Object.assign({}, window.TisaStore.get(mapKey(id)));
  if (fid) d.folder = fid; else delete d.folder;
  try { window.TisaStore.set(mapKey(id), d); } catch (e) { console.error(e); toast("Không chuyển được sơ đồ: " + e.message, "error"); return; }
  const e = S.index.find((x) => x.id === id); if (e) { if (fid) e.folder = fid; else delete e.folder; }
  if (fid) setFolderCollapsed(fid, false);
  renderSide();
  if (!quiet) toast(fid ? "Đã chuyển “" + (d.title || "Sơ đồ") + "” vào thư mục " + folderName(fid) : "Đã đưa “" + (d.title || "Sơ đồ") + "” ra khỏi thư mục", "ok");
}

/* ---- giao diện ---- */
function ensureFolderUI() {
  const side = q(".mm-side"); if (!side || side.querySelector(".mm-newf")) return;
  const nb = side.querySelector(".mm-new"); if (!nb) return;
  const row = document.createElement("div"); row.className = "mm-newrow"; nb.parentNode.insertBefore(row, nb); row.appendChild(nb);
  row.insertAdjacentHTML("beforeend", `<button class="mm-newf" data-act="fnew" title="Tạo thư mục để gom các sơ đồ" aria-expanded="false">${ico("folderplus")} Thư mục mới</button>`);
  row.insertAdjacentHTML("afterend", `<form class="mm-fform" hidden autocomplete="off" aria-label="Tạo thư mục mới"><input class="mm-fnin" maxlength="${FNAME_MAX}" placeholder="Tên thư mục…" aria-label="Tên thư mục mới" enterkeyhint="done"><button type="submit" class="mm-fok">Tạo</button><button type="button" class="mm-fx" data-act="fcancel" aria-label="Hủy" title="Hủy">${ico("close")}</button></form>`);
  const form = side.querySelector(".mm-fform"), inp = form.querySelector("input");
  form.addEventListener("submit", (e) => { e.preventDefault(); submitNewFolder(); });
  inp.addEventListener("keydown", (e) => {
    e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") { e.preventDefault(); toggleNewFolder(false); }
  });
}
function toggleNewFolder(open, pendingMove) {
  ensureFolderUI(); const form = q(".mm-fform"), btn = q(".mm-newf"); if (!form) return;
  F.newOpen = open; F.pendingMove = open ? pendingMove || null : null; form.hidden = !open; btn.setAttribute("aria-expanded", String(open));
  if (open) { const i = form.querySelector("input"); i.value = ""; i.focus(); if (isPhone()) form.scrollIntoView({ block: "nearest" }); }
}
function submitNewFolder() {
  const inp = q(".mm-fnin"); const mv = F.pendingMove; const id = createFolder(inp.value); if (!id) { inp.focus(); return; }
  toggleNewFolder(false);
  if (mv) moveMap(mv, id); else toast("Đã tạo thư mục “" + folderName(id) + "”", "ok");
  renderSide();
}

function folderRowHtml(x, cur) {
  const t = esc(x.title);
  return `<div class="mm-item${cur ? " mm-cur" : ""}" role="listitem" data-id="${x.id}"${F.canDrag ? ' draggable="true"' : ""}><button class="mm-it" data-act="open" data-id="${x.id}"><b>${t}</b><small>${timeAgo(x.updated)}</small></button><button class="mm-btn" data-act="mvmenu" data-id="${x.id}" title="Chuyển vào thư mục…" aria-label="Chuyển ${t} vào thư mục" aria-haspopup="menu">${ico("fmove")}</button><button class="mm-btn" data-act="dup" data-id="${x.id}" title="Nhân bản" aria-label="Nhân bản ${t}">${ico("copy")}</button><button class="mm-btn" data-act="del" data-id="${x.id}" title="Xóa" aria-label="Xóa ${t}">${ico("trash")}</button></div>`;
}
function renderSide() {
  const el = q(".mm-list"); if (!el) return;
  ensureFolderUI(); wireFolderEvents(el);
  const qv = foldKey((q(".mm-search").value || "").trim()); const searching = !!qv;
  const folders = readFolders(); const fids = new Set(folders.map((f) => f.id));
  F.canDrag = !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  const curId = S.doc ? S.doc.id : null; const curEntry = S.index.find((x) => x.id === curId);
  const curF = curEntry && curEntry.folder && fids.has(curEntry.folder) ? curEntry.folder : "";
  if (curId !== F.lastCur) { F.lastCur = curId; F.active = curF || null; if (curF) setFolderCollapsed(curF, false); folders.forEach((f) => { if (f.id === curF) f.cl = false; }); }
  if (F.active && !fids.has(F.active)) F.active = null;
  const fo = (x) => (x.folder && fids.has(x.folder) ? x.folder : "");
  const match = (x) => !qv || foldKey(x.title).includes(qv);
  let html = "";
  if (!folders.length) {
    const items = S.index.filter(match);
    html = items.length ? items.map((x) => folderRowHtml(x, x.id === curId)).join("") : `<p class="mm-empty">${searching ? "Không tìm thấy sơ đồ nào." : "Chưa có sơ đồ nào."}</p>`;
  } else {
    let shown = 0;
    folders.forEach((f) => {
      const all = S.index.filter((x) => fo(x) === f.id); const nameHit = searching && foldKey(f.name).includes(qv);
      const items = searching ? (nameHit ? all : all.filter(match)) : all;
      if (searching && !items.length && !nameHit) return;
      shown++;
      const open = searching ? true : !f.cl; const has = f.id === curF; const ed = F.ren && F.ren.id === f.id; const n = esc(f.name);
      const head = ed
        ? `<span class="mm-fico">${ico("folder")}</span><input class="mm-fin" maxlength="${FNAME_MAX}" value="${esc(F.ren.val)}" aria-label="Tên thư mục">`
        : `<button class="mm-ft" data-act="ftoggle" data-fid="${f.id}" aria-expanded="${open}" title="${open ? "Thu gọn" : "Mở"} thư mục “${n}”"><span class="mm-fchev">${ico("chev")}</span><span class="mm-fico">${ico("folder")}</span><b>${n}</b><span class="mm-fc">${searching ? items.length : all.length}</span></button>`;
      html += `<div class="mm-fold${open ? " mm-fopen" : ""}${F.active === f.id ? " mm-fact" : ""}${has ? " mm-fhascur" : ""}" role="group" aria-label="Thư mục ${n}" data-fid="${f.id}"><div class="mm-fh">${head}`
        + (ed ? "" : `<button class="mm-btn" data-act="fren" data-fid="${f.id}" title="Đổi tên thư mục" aria-label="Đổi tên thư mục ${n}">${ico("pen")}</button><button class="mm-btn" data-act="fdel" data-fid="${f.id}" title="Xóa thư mục" aria-label="Xóa thư mục ${n}">${ico("trash")}</button>`)
        + `</div>` + (open ? `<div class="mm-fb">${items.length ? items.map((x) => folderRowHtml(x, x.id === curId)).join("") : `<p class="mm-fempty">Thư mục trống — kéo sơ đồ vào đây hoặc bấm nút “Chuyển vào thư mục”.</p>`}</div>` : "") + `</div>`;
    });
    const un = S.index.filter((x) => !fo(x)); const uitems = un.filter(match);
    if (!searching || uitems.length) {
      shown++;
      html += `<div class="mm-fold mm-ungr mm-fopen${F.active == null ? " mm-fact" : ""}" role="group" aria-label="Không có thư mục" data-fid=""><div class="mm-fh"><button class="mm-ft" data-act="fsel" data-fid="" title="Sơ đồ mới sẽ được tạo ở mục này"><span class="mm-fico mm-fico-u">${ico("folder")}</span><b>Không có thư mục</b><span class="mm-fc">${searching ? uitems.length : un.length}</span></button></div><div class="mm-fb">${uitems.length ? uitems.map((x) => folderRowHtml(x, x.id === curId)).join("") : `<p class="mm-fempty">Chưa có sơ đồ nào ở đây.</p>`}</div></div>`;
    }
    if (!shown) html = `<p class="mm-empty">Không tìm thấy sơ đồ nào.</p>`;
  }
  el.innerHTML = html;
  const ri = el.querySelector(".mm-fin");
  if (ri && F.ren) { ri.addEventListener("input", () => { F.ren.val = ri.value; }); if (!F.ren.focused) { F.ren.focused = true; ri.focus(); ri.select(); } else ri.focus(); }
}

/* đổi tên thư mục ngay tại chỗ */
function startRenameFolder(id) {
  const f = readFolders().find((x) => x.id === id); if (!f) return; F.ren = { id, val: f.name, focused: false }; renderSide();
}
function endRenameFolder(ok) {
  const r = F.ren; if (!r) return; F.ren = null; if (ok) renameFolder(r.id, r.val); renderSide();
}

/* ---- menu "Chuyển vào thư mục…" ---- */
function closeMoveMenu() {
  const m = F.menu; if (!m) return; F.menu = null; m.el.remove();
  document.removeEventListener("pointerdown", m.pd, true); document.removeEventListener("keydown", m.kd, true);
  if (m.btn && m.btn.isConnected) m.btn.setAttribute("aria-expanded", "false");
}
function openMoveMenu(btn, mapId) {
  if (F.menu && F.menu.btn === btn) return closeMoveMenu(); closeMoveMenu();
  const e = S.index.find((x) => x.id === mapId); if (!e) return; const cf = e.folder || ""; const folders = readFolders(); const valid = new Set(folders.map((f) => f.id));
  const item = (fid, label, icon, on) => `<button role="menuitemradio" aria-checked="${on}" data-act="fmv" data-fid="${fid}"${on ? ' class="mm-fm-on"' : ""}><span class="mm-fico${fid === "" ? " mm-fico-u" : ""}">${ico(icon)}</span><span class="mm-fm-t">${esc(label)}</span>${on ? '<span class="mm-fm-ck">✓</span>' : ""}</button>`;
  const el = document.createElement("div"); el.className = "mm-fmenu"; el.setAttribute("role", "menu"); el.setAttribute("aria-label", "Chuyển vào thư mục");
  el.innerHTML = `<div class="mm-fm-h">Chuyển “${esc(e.title)}” vào…</div>` + item("", "Không có thư mục", "folder", !cf || !valid.has(cf)) + folders.map((f) => item(f.id, f.name, "folder", f.id === cf)).join("")
    + `<hr><button role="menuitem" data-act="fmnew"><span class="mm-fico">${ico("folderplus")}</span><span class="mm-fm-t">Thư mục mới…</span></button>`;
  q(".mm-app").appendChild(el);
  const br = btn.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
  el.style.left = clamp(br.right - w, 8, Math.max(8, vw - w - 8)) + "px";
  el.style.top = (br.bottom + 4 + h > vh - 8 ? Math.max(8, br.top - h - 4) : br.bottom + 4) + "px";
  btn.setAttribute("aria-expanded", "true");
  const pd = (ev) => { if (!el.contains(ev.target) && !(btn.contains && btn.contains(ev.target))) closeMoveMenu(); };
  const kd = (ev) => {
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closeMoveMenu(); btn.isConnected && btn.focus(); }
    else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); const bs = Array.from(el.querySelectorAll("button")); const i = bs.indexOf(document.activeElement); bs[(i + (ev.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus(); }
  };
  document.addEventListener("pointerdown", pd, true); document.addEventListener("keydown", kd, true);
  F.menu = { el, btn, pd, kd };
  el.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-act]"); if (!b) return; ev.stopPropagation(); closeMoveMenu();
    if (b.dataset.act === "fmv") moveMap(mapId, b.dataset.fid); else if (b.dataset.act === "fmnew") toggleNewFolder(true, mapId);
  });
  const first = el.querySelector(".mm-fm-on") || el.querySelector("button"); first && first.focus();
}

/* ---- sự kiện: bấm (ủy quyền) + kéo thả ---- */
function wireFolderEvents(list) {
  if (F.wired) return; F.wired = true; const side = q(".mm-side");
  side.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b || b.disabled) return; const a = b.dataset.act, fid = b.dataset.fid;
    switch (a) {
      case "fnew": toggleNewFolder(!F.newOpen); break;
      case "fcancel": toggleNewFolder(false); break;
      case "ftoggle": { const f = readFolders().find((x) => x.id === fid); if (!f) break; const searching = !!(q(".mm-search").value || "").trim(); F.active = fid; if (!searching) setFolderCollapsed(fid, !f.cl); renderSide(); break; }
      case "fsel": F.active = null; renderSide(); break;
      case "fren": startRenameFolder(fid); break;
      case "fdel": deleteFolder(fid); break;
      case "mvmenu": openMoveMenu(b, b.dataset.id); break;
    }
  });
  list.addEventListener("keydown", (e) => {
    if (!e.target.classList || !e.target.classList.contains("mm-fin")) return; e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") { e.preventDefault(); endRenameFolder(true); } else if (e.key === "Escape") { e.preventDefault(); endRenameFolder(false); }
  });
  list.addEventListener("focusout", (e) => { if (e.target.classList && e.target.classList.contains("mm-fin") && F.ren) setTimeout(() => { if (F.ren && !(document.activeElement && document.activeElement.classList.contains("mm-fin"))) endRenameFolder(true); }, 0); });
  const clearHi = () => list.querySelectorAll(".mm-drop").forEach((n) => n.classList.remove("mm-drop"));
  const target = (e) => { const t = e.target.closest ? e.target.closest(".mm-fold") : null; return t || (e.target === list && list.querySelector(".mm-ungr")) || null; };
  list.addEventListener("dragstart", (e) => {
    const it = e.target.closest ? e.target.closest(".mm-item[data-id]") : null; if (!it) return;
    F.dragId = it.dataset.id; try { e.dataTransfer.setData("text/plain", "mm:" + F.dragId); e.dataTransfer.effectAllowed = "move"; } catch (er) {}
    it.classList.add("mm-dragging"); list.classList.add("mm-dnd"); closeMoveMenu();
  });
  list.addEventListener("dragover", (e) => { if (!F.dragId) return; const t = target(e); clearHi(); if (!t) return; e.preventDefault(); try { e.dataTransfer.dropEffect = "move"; } catch (er) {} t.classList.add("mm-drop"); });
  list.addEventListener("dragleave", (e) => { if (!F.dragId) return; if (!e.relatedTarget || !list.contains(e.relatedTarget)) clearHi(); });
  list.addEventListener("drop", (e) => {
    if (!F.dragId) return; const t = target(e); const id = F.dragId; clearHi(); if (!t) return; e.preventDefault(); F.dragId = null; list.classList.remove("mm-dnd");
    moveMap(id, t.dataset.fid || "");
  });
  list.addEventListener("dragend", () => { F.dragId = null; clearHi(); list.classList.remove("mm-dnd"); list.querySelectorAll(".mm-dragging").forEach((n) => n.classList.remove("mm-dragging")); });
}

/* ===================== Bố cục & vẽ ===================== */
const mctx = document.createElement("canvas").getContext("2d");
const wcache = new Map();
function tw(text, font) {
  const k = font + "|" + text; let v = wcache.get(k);
  if (v == null) { mctx.font = font; v = mctx.measureText(text).width; if (wcache.size > 6000) wcache.clear(); wcache.set(k, v); }
  return v;
}
function wrapText(text, font, maxW) {
  const out = [];
  String(text).split("\n").forEach((para) => {
    if (para === "") { out.push(""); return; }
    const words = para.split(" "); let line = "";
    const push = () => { out.push(line); line = ""; };
    words.forEach((w) => {
      const t = line ? line + " " + w : w;
      if (tw(t, font) <= maxW) { line = t; return; }
      if (line) push();
      if (tw(w, font) <= maxW) { line = w; return; }
      let part = ""; Array.from(w).forEach((ch) => { if (tw(part + ch, font) > maxW && part) { out.push(part); part = ch; } else part += ch; }); line = part;
    });
    push();
  });
  return out.length ? out : [""];
}
const shapeOf = (n, depth) => (typeof n.shape === "string" && SHAPES[n.shape] === 1 ? n.shape : depth <= 1 ? "pill" : S.doc && S.doc.look === "tidy" ? "frame" : "line");
/* định dạng chữ của nhánh: font, nghiêng, gạch chân / gạch ngang / gạch chéo, căn lề, màu chữ */
const NTXT_KEYS = ["ff", "i", "u", "st", "dg", "al", "tc"];
const ntHex = (v) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);
function nodeCleanText(n) {
  if (n.ff != null && !FONTS.some((f) => f[0] === n.ff)) delete n.ff;
  ["i", "u", "st", "dg"].forEach((k) => { if (n[k] != null && n[k] !== 1) delete n[k]; });
  if (n.al != null && n.al !== "l" && n.al !== "r" && n.al !== "c") delete n.al;
  if (n.tc != null && !ntHex(n.tc)) delete n.tc;
}
const nfLoaded = new Set();
function nodeFontLoad(font, text) {
  if (nfLoaded.has(font) || !document.fonts || !document.fonts.load) return; nfLoaded.add(font);
  try { document.fonts.load(font, (text || "Aàáạăâđêôơư").slice(0, 24) + "Aàáạăâđêôơư").then(() => { wcache.clear(); if (S.doc) refreshSoon(); }, () => {}); } catch (e) {}
}
function nodeBox(n, depth) {
  const sk = n.fs || "m"; const fs = depth === 0 ? SZR[sk] : SZ[sk];
  const bold = n.b === 1 || (n.b == null && depth <= 1);
  const ff = n.ff && FONTS.some((f) => f[0] === n.ff) && n.ff !== FONTS[0][0] ? n.ff : null, ital = n.i === 1, wt = bold ? 700 : ff ? 400 : 500, fam = ff ? fontCss(ff) : FONT;
  const al = n.al === "l" || n.al === "r" ? n.al : "c";
  const font = (ital ? "italic " : "") + wt + " " + fs + "px " + fam;
  if (ff) nodeFontLoad(font, n.t);
  const ph = !String(n.t).trim(); const lines = wrapText(ph ? "Nhánh trống" : n.t, font, 240);
  const textW = Math.max.apply(null, lines.map((x) => tw(x, font)));
  const lineH = Math.round(fs * 1.35); const shape = shapeOf(n, depth);
  const iconW = n.ic ? fs + 10 : 0, noteW = n.note ? 20 : 0, linkW = primaryUrl(n) ? 20 : 0;
  let imgW = 0, imgH = 0;
  if (n.img) { imgW = IMGW[n.isz] || IMGW.m; const r = n.iw && n.ih ? n.ih / n.iw : 0.7; imgH = Math.round(Math.min(imgW * r, 280)); }
  const padX = depth === 0 ? 22 : shape === "line" ? 8 : shape === "frame" ? 17 : 15, padY = depth === 0 ? 13 : shape === "line" ? 6 : shape === "frame" ? 10 : 9;
  const groupW = iconW + textW + noteW + linkW; const textH = lines.length * lineH;
  const w = Math.max(groupW, imgW) + padX * 2, h = padY * 2 + (imgH ? imgH + 8 : 0) + textH;
  return { w: Math.max(w, 44), h, fs, font, lines, lineH, textW, iconW, noteW, linkW, imgW, imgH, padX, padY, groupW, textH, shape, ph, bold, fam, ital, wt, al, u: n.u === 1, st: n.st === 1, dg: n.dg === 1 };
}
function relayout() {
  const d = S.doc, N = d.nodes, L = {}; S.L = L; S.X = null;
  const vis = (id) => (N[id].cl ? [] : N[id].ch);
  (function walk(id, depth) { L[id] = Object.assign(nodeBox(N[id], depth), { id, depth, x: 0, y: 0, dir: 1, sz: 0 }); vis(id).forEach((c) => walk(c, depth + 1)); })(d.rootId, 0);
  if (d.look === "tidy" && /^(radial|right|left|down)$/.test(d.layout)) { // kiểu "Đồng đều": các nhánh CÙNG CẤP rộng bằng nhau trên toàn sơ đồ (thẳng cột, đều đặn); nhánh quá dài (> 230px) giữ nguyên độ rộng riêng
    const byD = {}; Object.values(L).forEach((l) => { if (l.depth >= 1 && !l.hid) (byD[l.depth] = byD[l.depth] || []).push(l); });
    Object.keys(byD).forEach((k) => { const cap = +k === 1 ? 190 : 290, ls = byD[k]; if (ls.length < 2) return; const mx = Math.min(cap, Math.max.apply(null, ls.map((l) => l.w))); ls.forEach((l) => { if (l.w < mx) l.w = mx; }); });
  }
  const lay = d.layout; const root = L[d.rootId]; const GY = d.look === "tidy" ? 12 : 14, GX = 20;
  const hgap = (dp) => (dp === 0 ? 74 : dp === 1 ? 54 : 38);
  const size = (id, down) => {
    const l = L[id], kids = vis(id); const own = down ? l.w : l.h; const gap = down ? GX : GY;
    if (!kids.length) return (l.sz = own);
    let s = kids.reduce((a, c) => a + size(c, down), 0) + gap * (kids.length - 1); return (l.sz = Math.max(own, s));
  };
  const placeH = (id, dir, edge, yTop) => {
    const l = L[id], kids = vis(id); l.dir = dir; l.y = yTop + l.sz / 2 - l.h / 2; l.x = dir > 0 ? edge : edge - l.w;
    if (!kids.length) return;
    const stack = kids.reduce((a, c) => a + L[c].sz, 0) + GY * (kids.length - 1); let cy = yTop + (l.sz - stack) / 2;
    const cx = dir > 0 ? l.x + l.w + hgap(l.depth) : l.x - hgap(l.depth);
    kids.forEach((c) => { placeH(c, dir, cx, cy); cy += L[c].sz + GY; });
  };
  const placeV = (id, xl, y) => {
    const l = L[id], kids = vis(id); l.dir = 0; l.x = xl + l.sz / 2 - l.w / 2; l.y = y;
    if (!kids.length) return;
    const stack = kids.reduce((a, c) => a + L[c].sz, 0) + GX * (kids.length - 1); let cx = xl + (l.sz - stack) / 2;
    const cy = y + l.h + (l.depth === 0 ? 64 : 46);
    kids.forEach((c) => { placeV(c, cx, cy); cx += L[c].sz + GX; });
  };
  const rk = vis(d.rootId); const hidRoot = N[d.rootId].hid === 1;
  if (hidRoot) { root.w = 0; root.h = 0; root.x = 0; root.y = 0; root.sz = 0; root.hid = true; }
  else if (isDiag(lay)) { rk.forEach((c) => size(c, false)); root.sz = root.h; layoutDiag(lay, { d, N, L, vis, size, placeH, GY, GX, hgap, rk, root }); }
  else if (lay === "down") { size(d.rootId, true); placeV(d.rootId, -root.sz / 2, 0); }
  else {
    rk.forEach((c) => size(c, false)); root.sz = root.h;
    if (lay === "radial") {
      root.x = -root.w / 2; root.y = -root.h / 2; root.dir = 1;
      if (rk.length > 1 && !rk.some((c) => N[c].sd === "l")) { try { balanceSides(d); } catch (e) { /* giữ nguyên */ } }   // "Sơ đồ tư duy" mà mọi nhánh cùng một bên → chia đều hai bên
      const R = rk.filter((c) => N[c].sd !== "l"), Lf = rk.filter((c) => N[c].sd === "l");
      [[R, 1], [Lf, -1]].forEach(([list, dir]) => {
        if (!list.length) return; const stack = list.reduce((a, c) => a + L[c].sz, 0) + GY * (list.length - 1); let cy = -stack / 2;
        const cx = dir > 0 ? root.x + root.w + hgap(0) : root.x - hgap(0);
        list.forEach((c) => { placeH(c, dir, cx, cy); cy += L[c].sz + GY; });
      });
    } else {
      const dir = lay === "left" ? -1 : 1; root.dir = dir; root.x = 0; root.y = -root.h / 2;
      if (dir < 0) root.x = -root.w;
      const stack = rk.reduce((a, c) => a + L[c].sz, 0) + GY * (rk.length - 1); let cy = -stack / 2;
      const cx = dir > 0 ? root.w + hgap(0) : -root.w - hgap(0);
      rk.forEach((c) => { placeH(c, dir, cx, cy); cy += L[c].sz + GY; });
    }
  }
  { const rp = N[d.rootId].rp; if (!hidRoot && rp) { // chủ đề trung tâm tạo bằng nháy đúp: dời cả cây (và phần phụ của dòng thời gian / xương cá) tới vị trí đã chọn
      Object.keys(L).forEach((id) => { L[id].x += rp.x; L[id].y += rp.y; });
      if (S.X) { Object.values(S.X.lk).forEach((k) => { k.x1 += rp.x; k.y1 += rp.y; }); if (S.X.bb) { S.X.bb.x0 += rp.x; S.X.bb.x1 += rp.x; S.X.bb.y0 += rp.y; S.X.bb.y1 += rp.y; } }
  } }
  layoutFloating({ d, N, L, vis, size, placeH, hgap, GY, GX });
  // bbox
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  Object.values(L).forEach((l) => { if (l.hid) return; x0 = Math.min(x0, l.x - 14); y0 = Math.min(y0, l.y - 8); x1 = Math.max(x1, l.x + l.w + 24); y1 = Math.max(y1, l.y + l.h + 24); });
  d.strokes.forEach((s) => strokeBBox(s).forEach((p, i) => { if (i === 0) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); } else { x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } }));
  if (S.X && S.X.bb) { x0 = Math.min(x0, S.X.bb.x0); y0 = Math.min(y0, S.X.bb.y0); x1 = Math.max(x1, S.X.bb.x1); y1 = Math.max(y1, S.X.bb.y1); }
  { const rb = relBBox(); if (rb) { x0 = Math.min(x0, rb[0]); y0 = Math.min(y0, rb[1]); x1 = Math.max(x1, rb[2]); y1 = Math.max(y1, rb[3]); } }
  if (x0 > x1) { x0 = -240; y0 = -140; x1 = 240; y1 = 140; } // khung hoàn toàn trống
  if (hidRoot) { if (S.sel === d.rootId) S.sel = null; if (S.msel) S.msel.delete(d.rootId); }
  S.bbox = { x0, y0, x1, y1 };
}
function textMeta(s) {
  const css = fontCss(s.ff), fs = s.fs || 28; const font = (s.i ? "italic " : "") + (s.b ? 700 : 400) + " " + fs + "px " + css;
  const lines = String(s.t).split("\n"); const lh = fs * (s.lh || 1.2);
  const w0 = Math.max.apply(null, lines.map((l) => tw(l || " ", font)));
  const pad = s.bg || s.bd ? Math.round(fs * 0.3) : 2;
  return { font, css, fs, lines, lh, pad, w: w0 + pad * 2, h: lines.length * lh + pad * 2 };
}
function textBox(s) { const m = textMeta(s); return { x: s.x, y: s.y, w: m.w, h: m.h, m }; }
function textSvg(s) {
  if (S.tedit && S.tedit.id === s.id) return "";
  const m = textMeta(s), col = bgTextCol(s) || S.T.ink, ff = m.css.replace(/"/g, "'"); const f = (v) => Math.round(v * 10) / 10;
  let o = `<g data-tid="${s.id}" data-sid="${s.id}">`;
  if (s.bg) o += `<rect x="${s.x}" y="${s.y}" width="${f(m.w)}" height="${f(m.h)}" rx="${f(m.fs * 0.18)}" fill="${s.bg}"/>`;
  if (s.bd) o += `<rect x="${s.x}" y="${s.y}" width="${f(m.w)}" height="${f(m.h)}" rx="${f(m.fs * 0.18)}" fill="none" stroke="${col}" stroke-width="${f(Math.max(1.5, m.fs / 16))}"/>`;
  m.lines.forEach((ln, i) => {
    const al = s.al === "c" ? "c" : s.al === "r" ? "r" : "l";
    const tx = al === "c" ? s.x + m.w / 2 : al === "r" ? s.x + m.w - m.pad : s.x + m.pad;
    o += `<text x="${f(tx)}" y="${f(s.y + m.pad + i * m.lh + m.lh / 2)}" text-anchor="${al === "c" ? "middle" : al === "r" ? "end" : "start"}" dominant-baseline="central" font-family="${ff}" font-size="${m.fs}" font-weight="${s.b ? 700 : 400}"${s.i ? ' font-style="italic"' : ""}${s.u ? ' text-decoration="underline"' : ""} fill="${col}" xml:space="preserve">${esc(ln)}</text>`;
  });
  return o + "</g>";
}
function strokeBBox(s) {
  if (s.r && isFinite(s.r) && foRotOK(s)) { const b = foBox(s), c = foRotC(s), t = s.r * Math.PI / 180, co = Math.cos(t), si = Math.sin(t); let a = 1e9, e = 1e9, f = -1e9, g = -1e9; [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]].forEach((p) => { const dx = p[0] - c[0], dy = p[1] - c[1], x = c[0] + dx * co - dy * si, y = c[1] + dx * si + dy * co; a = Math.min(a, x); e = Math.min(e, y); f = Math.max(f, x); g = Math.max(g, y); }); const pd = (s.k === "img" ? 2 : (s.w || 3) + 4); return [[a - pd, e - pd], [f + pd, g + pd]]; }
  if (s.k === "img" || s.k === "vid" || s.k === "pn") return [[s.x - 2, s.y - 2], [s.x + s.w + 2, s.y + s.h + 2]];
  if (s.k === "pc") return fcBBox(s);
  if (s.k === "text") { const b = textBox(s); return [[b.x - 2, b.y - 2], [b.x + b.w + 2, b.y + b.h + 2]]; }
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9; const pad = (s.w || 3) * (s.k === "hl" ? 2 : 1) + 4;
  s.p.forEach((p) => { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); e = Math.max(e, p[1]); });
  return [[a - pad, b - pad], [c + pad, e + pad]];
}

/* ---- đường nối ---- */
function linkPath(pl, cl, style) {
  const dgl = diagLink(pl, cl); if (dgl) return dgl;
  const down = isDown(cl);
  const anchorY = (l, n) => (l.shape === "line" ? l.y + l.h - 1 : l.y + l.h / 2);
  let x1, y1, x2, y2;
  if (down) { x1 = pl.x + pl.w / 2; y1 = pl.y + pl.h; x2 = cl.x + cl.w / 2; y2 = cl.y; }
  else {
    y1 = anchorY(pl); y2 = anchorY(cl);
    if (cl.dir > 0) { x1 = pl.x + pl.w; x2 = cl.x; } else { x1 = pl.x; x2 = cl.x + cl.w; }
  }
  const f = (v) => Math.round(v * 10) / 10;
  if (style === "straight") {
    if (down) {
      const ym = (y1 + y2) / 2, sx = Math.sign(x2 - x1) || 1, sy = 1, r = Math.min(10, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2);
      if (Math.abs(x2 - x1) < 1) return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
      return `M${f(x1)} ${f(y1)}L${f(x1)} ${f(ym - r)}Q${f(x1)} ${f(ym)} ${f(x1 + sx * r)} ${f(ym)}L${f(x2 - sx * r)} ${f(ym)}Q${f(x2)} ${f(ym)} ${f(x2)} ${f(ym + sy * r)}L${f(x2)} ${f(y2)}`;
    }
    const xm = (x1 + x2) / 2, s = Math.sign(x2 - x1) || 1, sy = Math.sign(y2 - y1), r = Math.min(10, Math.abs(y2 - y1) / 2, Math.abs(x2 - x1) / 2);
    if (Math.abs(y2 - y1) < 1) return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
    return `M${f(x1)} ${f(y1)}L${f(xm - s * r)} ${f(y1)}Q${f(xm)} ${f(y1)} ${f(xm)} ${f(y1 + sy * r)}L${f(xm)} ${f(y2 - sy * r)}Q${f(xm)} ${f(y2)} ${f(xm + s * r)} ${f(y2)}L${f(x2)} ${f(y2)}`;
  }
  if (down) { const ym = (y1 + y2) / 2; return `M${f(x1)} ${f(y1)}C${f(x1)} ${f(ym)} ${f(x2)} ${f(ym)} ${f(x2)} ${f(y2)}`; }
  const xm = (x1 + x2) / 2; return `M${f(x1)} ${f(y1)}C${f(xm)} ${f(y1)} ${f(xm)} ${f(y2)} ${f(x2)} ${f(y2)}`;
}
const dim = (id) => (S.present ? prDim(id) : ""); // độ mờ khi trình chiếu (p7pr.js)
function linksSvg() {
  const N = S.doc.nodes, L = S.L; let out = ""; { const rp = N[S.doc.rootId].rp, ex = extrasSvg(); out = ex && rp ? `<g transform="translate(${rp.x} ${rp.y})">${ex}</g>` : ex; }
  Object.keys(L).forEach((id) => {
    const p = S.P[id]; if (!p || !L[p]) return; const dp = L[id].depth; if (diagSkip(id)) return;
    const st = inh(id, "ln", S.doc.ln);
    out += `<path d="${linkPath(L[p], L[id], st)}" stroke="${bcol(id)}" stroke-width="${dp === 1 ? 3.5 : dp === 2 ? 2.5 : 2}" fill="none" stroke-linecap="round" stroke-linejoin="round" data-lk="${id}"${dim(id)}/>`;
  });
  return out;
}

/* ---- nút ---- */
/* "Khung nhạt" (shape "frame"): viền kín màu nhánh pha loãng ~55% về màu mặt nút (sáng → trắng, tối → nền tối) + nền phủ rất nhạt ~10% màu nhánh, chữ màu mực thường.
   Viền luôn nhạt hơn màu nhánh gốc nhưng vẫn thấy rõ trên nền khung vẽ (kể cả nền tùy chọn); chữ ≥ 4.5:1 trên nền phủ. */
function frameColors(n, col0, depth, T) {
  const col = bgHex(depth === 0 ? "#FF6A3D" : col0) || BR[0], dark = !!T.dark;
  const sf = bgHex(T.surface) || (dark ? "#1C1A16" : "#FFFFFF"), bgc = bgHex(T.bg) || sf, ink = bgHex(T.ink) || "#17150F";
  let t = 0.52, stroke = bgMix(col, sf, t);
  const need = dark ? 3 : 1.7; // đủ thấy rõ: tối cần ≥ 3:1 (thường đạt được); sáng ≥ 1.7:1 (màu vàng/cam không thể đạt 3:1 khi đã pha nhạt)
  while (t > (dark ? 0.2 : 0.3) && bgCR(stroke, bgc) < need) { t -= 0.04; stroke = bgMix(col, sf, t); }
  if (T.custom && bgCR(stroke, bgc) < need) { // nền tùy chọn cùng sắc/độ sáng với màu nhánh: pha loãng không đủ tách → đậm dần về phía màu chữ cho tới khi viền thấy rõ
    let best = stroke, br = bgCR(stroke, bgc);
    for (let s = 0.1; s <= 0.9 && br < need; s += 0.1) { const c2 = bgMix(col, ink, s), r2 = bgCR(c2, bgc); if (r2 > br) { br = r2; best = c2; } }
    stroke = best;
  }
  let k = 0.1, fill = bgMix(sf, col, k);
  while (k > 0 && bgCR(ink, fill) < 4.6) { k = Math.max(0, k - 0.02); fill = bgMix(sf, col, k); }
  let tc = ink;
  if (n.fill === "none") fill = null; else if (n.fill) { fill = n.fill; tc = textOn(fill); }   // "none" = tắt màu nền (chỉ còn viền)
  return { fill, stroke, sw: 2, tc, ul: false, col: stroke };
}
function nodeColors(id) { const c = nodeColors0(id), t = ntHex(S.doc.nodes[id] && S.doc.nodes[id].tc); if (t) c.tc = t; return c; }
function nodeColors0(id) {
  const n = S.doc.nodes[id], l = S.L[id], T = S.T, col = bcol(id), depth = l.depth, shape = l.shape;
  let fill = null, stroke = null, sw = 0, tc = T.ink, ul = false;
  if (shape === "frame") return frameColors(n, col, depth, T);
  if (n.fill === "none") return { fill: null, stroke: null, sw: 0, tc: T.ink, ul: shape === "line", col: depth === 0 ? "#FF6A3D" : col };   // tắt màu nền: chỉ còn chữ (và đường nối)
  if (depth === 0) {
    if (shape === "line") { ul = true; }
    else { fill = n.fill || "#14214E"; tc = n.fill ? textOn(n.fill) : "#FF7A4D"; stroke = n.fill ? null : "#FF6A3D"; sw = 3; }
    return { fill, stroke, sw, tc, ul, col: "#FF6A3D" };
  }
  if (n.fill) { fill = n.fill; tc = textOn(fill); if (lum(fill) > 0.85) { stroke = T.line; sw = 1.5; } if (shape === "line") ul = true; }
  else if (shape === "line") { ul = true; }
  else if (depth === 1) { fill = col; tc = textOn(col); }
  else { fill = T.surface; stroke = col; sw = 2; tc = T.ink; }
  return { fill, stroke, sw, tc, ul, col };
}
function nodeSvg(id, exp) {
  const n = S.doc.nodes[id], l = S.L[id], C = nodeColors(id), T = S.T; const w = l.w, h = l.h;
  const rx = l.shape === "pill" ? Math.min(h / 2, 28) : l.shape === "rect" ? 5 : l.shape === "frame" ? 11 : 7;
  let s = `<g class="mm-node${!exp && isSelected(id) ? " mm-sel" : ""}" data-id="${id}"${dim(id)} transform="translate(${Math.round(l.x * 10) / 10} ${Math.round(l.y * 10) / 10})">`;
  s += `<rect class="mm-hit" x="-4" y="-4" width="${w + 8}" height="${h + 8}" fill="transparent"/>`;
  if (C.fill) s += `<rect x="0" y="0" width="${w}" height="${h}" rx="${rx}" fill="${C.fill}"${C.stroke ? ` stroke="${C.stroke}" stroke-width="${C.sw}"` : ""}/>`;
  if (C.ul) s += `<rect x="0" y="${h - 3}" width="${w}" height="3" rx="1.5" fill="${C.col}"/>`;
  if (!exp && isSelected(id)) s += `<rect class="mm-ring" x="-5" y="-5" width="${w + 10}" height="${h + 10}" rx="${rx + 4}" fill="none" stroke="${T.ink}" stroke-width="2"/>`;
  let y = l.padY;
  if (n.img) {
    const src = getImg(n.img); const ix = (w - l.imgW) / 2;
    if (src) s += `<clipPath id="cp_${id}"><rect x="${ix}" y="${y}" width="${l.imgW}" height="${l.imgH}" rx="8"/></clipPath><image href="${src}" x="${ix}" y="${y}" width="${l.imgW}" height="${l.imgH}" preserveAspectRatio="xMidYMid slice" clip-path="url(#cp_${id})"/>`;
    else s += `<rect x="${ix}" y="${y}" width="${l.imgW}" height="${l.imgH}" rx="8" fill="${T.line}"/><text x="${w / 2}" y="${y + l.imgH / 2}" text-anchor="middle" dominant-baseline="central" font-size="22">🖼</text>`;
    y += l.imgH + 8;
  }
  const gx = (w - l.groupW) / 2, cyT = y + l.textH / 2;
  const hideText = !exp && S.editing === id;
  if (n.ic) s += `<text x="${gx + l.iconW / 2 - 2}" y="${cyT}" text-anchor="middle" dominant-baseline="central" font-size="${l.fs + 3}">${esc(n.ic)}</text>`;
  if (!hideText) {
    const tx = gx + l.iconW + l.textW / 2;
    const ax = l.al === "l" ? tx - l.textW / 2 : l.al === "r" ? tx + l.textW / 2 : tx, anc = l.al === "l" ? "start" : l.al === "r" ? "end" : "middle", ft = l.ph || l.ital ? ' font-style="italic"' : "";
    l.lines.forEach((ln, i) => { s += `<text x="${fo2(ax)}" y="${y + i * l.lineH + l.lineH / 2}" text-anchor="${anc}" dominant-baseline="central" font-family='${l.fam.replace(/"/g, "&quot;")}' font-size="${l.fs}" font-weight="${l.wt}" fill="${C.tc}"${l.ph ? ' opacity=".5"' : ""}${ft} xml:space="preserve">${esc(ln)}</text>`; });
    if (!l.ph && (l.u || l.st || l.dg)) {
      const lw = Math.max(1.3, l.fs / 14).toFixed(2), ln0 = (ln) => { const w = tw(ln, l.font); return l.al === "l" ? [tx - l.textW / 2, tx - l.textW / 2 + w] : l.al === "r" ? [tx + l.textW / 2 - w, tx + l.textW / 2] : [tx - w / 2, tx + w / 2]; };
      let dec = ""; l.lines.forEach((ln, i) => { if (!ln.trim()) return; const [a, b] = ln0(ln), yc = y + i * l.lineH + l.lineH / 2; if (l.u) dec += `<path d="M${fo2(a)} ${fo2(yc + l.fs * 0.44)}H${fo2(b)}"/>`; if (l.st) dec += `<path d="M${fo2(a - 1)} ${fo2(yc + l.fs * 0.05)}H${fo2(b + 1)}"/>`; });
      if (l.dg) dec += `<path d="M${fo2(tx - l.textW / 2 - 3)} ${fo2(y + l.textH - 1)}L${fo2(tx + l.textW / 2 + 3)} ${fo2(y + 1)}"/>`;
      s += `<g stroke="${C.tc}" stroke-width="${lw}" stroke-linecap="round" fill="none">${dec}</g>`;
    }
  }
  if (n.note) {
    const nx = gx + l.iconW + l.textW + 5;
    s += `<g${exp ? "" : ` class="mm-notei" data-note="${id}"`} transform="translate(${nx} ${cyT - 7})"><title>${esc(n.note)}</title><rect x="0" y="0" width="11" height="14" rx="2.5" fill="none" stroke="${C.tc}" stroke-width="1.5"/><path d="M2.8 4.5h5.4M2.8 7.5h5.4M2.8 10.5h3" stroke="${C.tc}" stroke-width="1.3" stroke-linecap="round"/></g>`;
  }
  const lkUrl = l.linkW ? primaryUrl(n) : "";
  if (lkUrl) s += linkBadgeSvg(lkUrl, gx + l.iconW + l.textW + l.noteW + 5, cyT, C.tc, id, exp);
  if (n.ch.length && (n.cl || !exp)) {
    const down = isDown(l);
    let tx, ty;
    if (down) { tx = w / 2; ty = h + 11; } else { ty = l.shape === "line" ? h - 1 : h / 2; tx = l.dir > 0 ? w + 11 : -11; const tp = diagTog(id, l); if (tp) { tx = tp[0]; ty = tp[1]; } }
    const cnt = countDesc(id);
    s += `<g class="mm-tog${n.cl ? "" : " mm-tog-open"}"${exp ? "" : ` data-tog="${id}"`} transform="translate(${tx} ${ty})"><circle r="${exp ? 9 : 15}" fill="transparent"/><circle r="9" fill="${T.surface}" stroke="${bcol(id)}" stroke-width="2"/><text text-anchor="middle" dominant-baseline="central" font-size="${n.cl ? 10 : 13}" font-weight="700" font-family='${FONT.replace(/"/g, "&quot;")}' fill="${T.ink}">${n.cl ? (cnt > 99 ? "99+" : cnt) : "−"}</text></g>`;
  }
  s += "</g>";
  return exp && lkUrl ? `<a xlink:href="${esc(lkUrl)}" target="_blank">${s}</a>` : s; // xuất SVG/PDF: bấm cả nhánh để mở link
}
function nodesSvg(exp) { let out = ""; Object.keys(S.L).forEach((id) => { if (S.L[id].hid) return; out += nodeSvg(id, exp); }); return out; }

/* ---- nét vẽ ---- */
function smoothPath(p) {
  if (!p.length) return ""; if (p.length === 1) return `M${p[0][0]} ${p[0][1]}h.01`;
  if (p.length === 2) return `M${p[0][0]} ${p[0][1]}L${p[1][0]} ${p[1][1]}`;
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length - 1; i++) { const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2; d += `Q${p[i][0]} ${p[i][1]} ${Math.round(mx * 10) / 10} ${Math.round(my * 10) / 10}`; }
  const l = p[p.length - 1]; return d + `L${l[0]} ${l[1]}`;
}
function strokeSvg(s) { /* xoay (s.r độ quanh tâm khung) áp dụng cho ảnh, hình khối và biểu tượng */
  const o = strokeSvg0(s);
  if (!s.r || !isFinite(s.r) || !foRotOK(s)) return o;
  const c = foRotC(s); return `<g data-sid="${esc(s.id || "")}" transform="rotate(${fo1(s.r)} ${fo2(c[0])} ${fo2(c[1])})">${o}</g>`;
}
function strokeSvg0(s) {
  if (s.k === "text") return textSvg(s);
  if (s.k === "img") return imgSvg(s); // ảnh tự do (p7i.js)
  if (s.k === "vid") return vdSvg(s); // video nhúng (p7vd.js)
  if (s.k === "pn") return flSvg(s); // hình quy trình (p7fl.js)
  if (s.k === "pc") return fcSvg(s); // mũi tên nối quy trình (p7fl.js)
  const hl = s.k === "hl"; const w = hl ? s.w * 3.2 : s.w; const a = `stroke="${bgInkFix(s.c)}" stroke-width="${w}" fill="none" stroke-linecap="${hl ? "butt" : "round"}" stroke-linejoin="round"${hl ? ' opacity=".38"' : ""} data-sid="${s.id || ""}"`;
  const p = s.p;
  if (s.k === "pen" || hl) return `<path d="${smoothPath(p)}" ${a}/>`;
  const [A, B] = [p[0], p[p.length - 1]];
  if (s.k.indexOf("sh-") === 0) return shSvg(s, a); // thư viện hình (p7sh.js)
  if (s.k === "rect") return `<rect x="${Math.min(A[0], B[0])}" y="${Math.min(A[1], B[1])}" width="${Math.abs(B[0] - A[0])}" height="${Math.abs(B[1] - A[1])}" rx="3" ${s.f ? a.replace('fill="none"', shFillAttr(s, s.c)) : a}/>`;
  if (s.k === "ell") return `<ellipse cx="${(A[0] + B[0]) / 2}" cy="${(A[1] + B[1]) / 2}" rx="${Math.abs(B[0] - A[0]) / 2}" ry="${Math.abs(B[1] - A[1]) / 2}" ${s.f ? a.replace('fill="none"', shFillAttr(s, s.c)) : a}/>`;
  let d = `M${A[0]} ${A[1]}L${B[0]} ${B[1]}`;
  if (s.k === "arrow") {
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]), len = 11 + s.w * 2;
    [0.5, -0.5].forEach((o) => { d += `M${B[0]} ${B[1]}L${Math.round(B[0] - len * Math.cos(ang + o))} ${Math.round(B[1] - len * Math.sin(ang + o))}`; });
  }
  return `<path d="${d}" ${a}/>`;
}
const strokesSvg = () => { if (typeof vdSyncSoon === "function") vdSyncSoon(); let f = "", a = "", b = ""; S.doc.strokes.forEach((s) => { if (s.k === "pc") a += strokeSvg(s); else if (s.k === "pn" && s.q === 1) f += strokeSvg(s); else b += strokeSvg(s); }); return f + a + b; }; // khung quy trình (nền) → mũi tên nối → các hình khác nằm dưới các hình

/* ---- vẽ lên màn hình ---- */
function renderAll() {
  if (!S.doc || !S.svgLinks) return;
  if (S.olOn) { olRender(); return; } // đang xem Outline (p7o.js): khung SVG ẩn, chỉ vẽ lại dàn ý; sơ đồ được dựng lại khi chuyển về
  themeColors();
  S.svgLinks.innerHTML = linksSvg(); S.svgNodes.innerHTML = nodesSvg(false); S.svgStrokes.innerHTML = strokesSvg();
  drawTextSel(); placeEditor(); placeTextEditor(); xmRenderAll(); foDraw(); emptyHintSync();
  if (S.rcPlay) rcRepaint(); // nghe lại (p7rc.js): vẽ lại độ mờ của phần chưa tới
}
function emptyHintSync() { const e = S.root && S.root.querySelector(".mm-empty"); if (!e || !S.doc) return; e.hidden = !(rootHidden() && !floatRoots().length && !S.doc.strokes.length); }
function refresh() { relayout(); renderAll(); }
function refreshSoon() { if (S.renderQ) return; S.renderQ = requestAnimationFrame(() => { S.renderQ = 0; if (S.doc) refresh(); }); }
/* ===================== Timeline & Xương cá (sơ đồ dạng trục) ===================== */
/* Hình học được tính trong relayout() → layoutDiag(); lưu ở S.X = { lay, items, lk, tog, skip, bb, flip }.
   - items: các phần tử phụ vẽ dưới nút (trục, xương sống, xương, chấm, cuống)
   - lk: đường nối tùy biến cho nút cấp 2   - tog: vị trí nút thu gọn/mở   - skip: nút cấp 1 không vẽ đường nối thường */
const DIAG = { "tl-box": 1, "tl-dot": 1, "tl-alt": 1, "fish-r": 2, "fish-l": 2, "fish-s": 2 };
const isDiag = (lay) => !!DIAG[lay];
const isTL = (lay) => DIAG[lay] === 1;
const r1 = (v) => Math.round(v * 10) / 10;

function subExt(id) {
  const L = S.L, N = S.doc.nodes; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  (function w(i) { const l = L[i]; x0 = Math.min(x0, l.x); y0 = Math.min(y0, l.y); x1 = Math.max(x1, l.x + l.w); y1 = Math.max(y1, l.y + l.h); if (!N[i].cl) N[i].ch.forEach(w); })(id);
  return { x0, y0, x1, y1 };
}
function shiftSub(id, dx, dy) {
  const L = S.L, N = S.doc.nodes;
  (function w(i) { const l = L[i]; l.x += dx; l.y += dy; if (!N[i].cl) N[i].ch.forEach(w); })(id);
}
const anchorYOf = (l) => (l.shape === "line" ? l.y + l.h - 1 : l.y + l.h / 2);

function layoutDiag(lay, c) {
  const root = c.root;
  const X = (S.X = { lay, items: [], lk: {}, tog: {}, skip: new Set(), bb: null, flip: lay === "fish-l" ? -1 : 1 });
  root.dir = 1; root.x = 0; root.y = -root.h / 2;
  if (isTL(lay)) layoutTL(lay, c, X); else layoutFish(lay, c, X);
}

/* ---------- TIMELINE ---------- */
function layoutTL(lay, c, X) {
  const { L, vis, rk, root, placeH, GY } = c;
  const TR = 24, KG = 20, DOT = 9, COLGAP = 44, MINDOT = 84;
  const STEM = Math.max(40, Math.ceil(root.h / 2) + 16);
  let cursor = root.w + 70; const side = { a: root.w + 44, b: root.w + 44 }; let lastDot = -1e9, endX = root.w + 70, any = false;
  rk.forEach((mid, i) => {
    const m = L[mid], kids = vis(mid); m.dir = 1; X.skip.add(mid); any = true;
    const box = lay === "tl-box", dotv = lay === "tl-dot";
    const below = lay === "tl-alt" ? i % 2 === 0 : true;       // tl-alt: chẵn = dưới trục, lẻ = trên trục
    const boxOnAxis = box, boxAbove = dotv || (lay === "tl-alt" && !below);
    // toạ độ cục bộ (m.x = 0)
    m.x = 0; m.y = boxOnAxis ? -m.h / 2 : boxAbove ? -STEM - m.h : STEM;
    const trunk = box ? Math.min(m.w / 2, 26) : m.w / 2;
    let y0;           // điểm bắt đầu thân (trunk)
    if (box) y0 = m.y + m.h; else if (dotv) y0 = DOT; else y0 = below ? m.y + m.h : m.y;
    const kidsDown = lay === "tl-alt" ? below : true;
    if (kidsDown) {
      let cy = box ? m.y + m.h + KG : dotv ? DOT + 20 : m.y + m.h + KG;
      kids.forEach((k) => { placeH(k, 1, trunk + TR, cy); cy += L[k].sz + GY; });
    } else {
      let bot = m.y - KG;
      kids.forEach((k) => { const yt = bot - L[k].sz; placeH(k, 1, trunk + TR, yt); bot = yt - GY; });
    }
    let right = m.w; kids.forEach((k) => { right = Math.max(right, subExt(k).x1); });
    // vị trí ngang
    let shift;
    if (box) shift = cursor;
    else if (dotv) shift = Math.max(cursor, lastDot + MINDOT - m.w / 2);
    else { const s = below ? "b" : "a"; shift = Math.max(side[s], lastDot + MINDOT - m.w / 2); side[s] = shift + right + 30; }
    cursor = shift + right + COLGAP; endX = Math.max(endX, shift + right);
    shiftSub(mid, shift, 0);
    const dotX = shift + m.w / 2, tx = shift + trunk; lastDot = dotX;
    kids.forEach((k) => { X.lk[k] = { k: "tl", x1: tx, y1: y0 }; });
    if (!box) {
      const edge = boxAbove ? m.y + m.h : m.y;
      X.items.push({ t: "stem", z: 1, id: mid, x: dotX, y0: edge, y1: 0 }, { t: "dot", z: 2, id: mid, x: dotX });
    }
    if (box) X.tog[mid] = [trunk, m.h + 11];
  });
  const x1 = any ? endX + 54 : root.w + 150;
  X.items.push({ t: "axis", z: 0, id: S.doc.rootId, x0: root.w, x1 });
  X.bb = { x0: 0, y0: -16, x1: x1 + 10, y1: 16 };
}

/* ---------- XƯƠNG CÁ ---------- */
function layoutFish(lay, c, X) {
  const { L, vis, rk, root, placeH, GY } = c;
  const flip = X.flip, slope = lay === "fish-s" ? 0 : 0.46, TW = 20;
  const bones = rk.map((mid, j) => {
    const m = L[mid], kids = vis(mid), sd = j % 2 === 0 ? -1 : 1;
    const stack = kids.reduce((a, k) => a + L[k].sz, 0) + GY * Math.max(0, kids.length - 1);
    const Hb = Math.max(stack + 56, 110), oy = sd * Hb, ox = -slope * Hb;
    m.dir = -1; m.x = ox - m.w / 2; m.y = sd < 0 ? oy - m.h : oy;
    const order = sd < 0 ? kids : kids.slice().reverse();     // xương dưới: nguyên nhân đầu tiên nằm sát đầu ngoài
    let yTop = (sd < 0 ? -Hb : 0) + (Hb - stack) / 2;
    order.forEach((k) => {
      const lk = L[k]; const bt = yTop + lk.sz / 2 - lk.h / 2; const ay = bt + (lk.shape === "line" ? lk.h - 1 : lk.h / 2);
      const bx = ox * ay / oy, bref = ox * (sd < 0 ? bt : bt + lk.h) / oy;   // mép hộp gần xương nhất → không đè lên xương
      placeH(k, -1, bref - TW, yTop);
      X.lk[k] = { k: "fb", x1: bx, y1: ay };
      yTop += lk.sz + GY;
    });
    X.skip.add(mid); X.tog[mid] = [m.w / 2, sd < 0 ? -11 : m.h + 11];
    const e = subExt(mid);
    return { mid, sd, ox, oy, kids, x0: Math.min(e.x0, ox, 0), x1: Math.max(e.x1, 0) };
  });
  let right = -34;
  for (let p = 0; p * 2 < bones.length; p++) {
    const pr = bones.slice(p * 2, p * 2 + 2);
    const maxX = Math.max.apply(null, pr.map((b) => b.x1)), minX = Math.min.apply(null, pr.map((b) => b.x0));
    const jx = right - maxX;
    pr.forEach((b) => {
      shiftSub(b.mid, jx, 0); b.kids.forEach((k) => { X.lk[k].x1 += jx; });
      X.items.push({ t: "bone", z: 1, id: b.mid, x0: jx, y0: 0, x1: jx + b.ox, y1: b.oy });
    });
    right = jx + minX - 36;
  }
  const xTail = bones.length ? right + 36 - 26 : -170;
  X.items.push({ t: "spine", z: 0, id: S.doc.rootId, x0: xTail, x1: 0 });
  // lật gương cho fish-l
  if (flip < 0) {
    Object.values(L).forEach((l) => { l.x = -(l.x + l.w); l.dir = -l.dir; });
    X.items.forEach((it) => { ["x", "x0", "x1"].forEach((k) => { if (it[k] != null) it[k] = -it[k]; }); });
    Object.values(X.lk).forEach((k) => { k.x1 = -k.x1; });
  }
  let bx0 = 1e9, bx1 = -1e9, by0 = -16, by1 = 16;
  X.items.forEach((it) => { [it.x0, it.x1].forEach((v) => { if (v != null) { bx0 = Math.min(bx0, v); bx1 = Math.max(bx1, v); } }); if (it.y0 != null) { by0 = Math.min(by0, it.y0, it.y1); by1 = Math.max(by1, it.y0, it.y1); } });
  X.bb = { x0: bx0 - 28, y0: by0 - 4, x1: bx1 + 28, y1: by1 + 4 };
}

/* ---------- vẽ phần tử phụ ---------- */
function extrasSvg() {
  const X = S.X; if (!X) return ""; const ink = S.T.ink, sf = S.T.surface; let o = "";
  X.items.slice().sort((a, b) => a.z - b.z).forEach((it) => {
    const dm = dim(it.id), col = it.t === "axis" || it.t === "spine" ? ink : bcol(it.id);
    if (it.t === "axis") {
      o += `<path d="M${r1(it.x0)} 0H${r1(it.x1 - 8)}" stroke="${ink}" stroke-width="4" fill="none"${dm}/><path d="M${r1(it.x1)} 0l-17 -9.5v19z" fill="${ink}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"${dm}/>`;
    } else if (it.t === "spine") {
      const s = X.flip, xt = it.x0;
      o += `<path d="M${r1(xt)} 0H${r1(it.x1)}" stroke="${ink}" stroke-width="5" fill="none"${dm}/>` +
        `<path d="M${r1(xt + s * 3)} 0L${r1(xt - s * 24)} -17L${r1(xt - s * 15)} 0L${r1(xt - s * 24)} 17Z" fill="${ink}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"${dm}/>`;
    } else if (it.t === "bone") {
      o += `<path d="M${r1(it.x0)} ${r1(it.y0)}L${r1(it.x1)} ${r1(it.y1)}" stroke="${col}" stroke-width="3.5" fill="none" stroke-linecap="round"${dm}/>`;
    } else if (it.t === "stem") {
      o += `<path d="M${r1(it.x)} ${r1(it.y0)}V${r1(it.y1)}" stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round"${dm}/>`;
    } else if (it.t === "dot") {
      o += `<circle cx="${r1(it.x)}" cy="0" r="12.5" fill="${sf}" stroke="${col}" stroke-width="2.5"${dm}/><circle cx="${r1(it.x)}" cy="0" r="6.5" fill="${col}"${dm}/>`;
    }
  });
  return o;
}
/* đường nối tuỳ biến cho nút cấp 2 (trả về null → dùng đường nối thường; nút nổi `fl` luôn dùng đường thường) */
function diagLink(pl, cl) {
  const X = S.X; if (!X || cl.fl) return null; const k = X.lk[cl.id]; if (!k) return null;
  const ay = anchorYOf(cl);
  if (k.k === "fb") { const x2 = cl.dir > 0 ? cl.x : cl.x + cl.w; return `M${r1(k.x1)} ${r1(ay)}L${r1(x2)} ${r1(ay)}`; }
  const tx = k.x1, y0 = k.y1, x2 = cl.x, sy = Math.sign(ay - y0) || 1, r = Math.min(12, Math.abs(ay - y0) / 2, Math.abs(x2 - tx));
  return `M${r1(tx)} ${r1(y0)}V${r1(ay - sy * r)}Q${r1(tx)} ${r1(ay)} ${r1(tx + r)} ${r1(ay)}H${r1(x2)}`;
}
const diagSkip = (id) => !!(S.X && S.X.skip.has(id) && !(S.L[id] && S.L[id].fl));
const diagTog = (id) => (S.X && S.X.tog[id] && !(S.L[id] && S.L[id].fl) ? S.X.tog[id] : null);
const diagDropX = (id) => !!(S.X && S.X.skip.has(id));

/* điều hướng bằng phím mũi tên: nút gần nhất theo hướng */
function navGeo(key, id) {
  const L = S.L, l = L[id]; if (!l) return null; const cx = l.x + l.w / 2, cy = l.y + l.h / 2;
  const dx = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0, dy = key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
  let best = null, bs = 1e18;
  for (const o in L) {
    if (o === id) continue; const m = L[o]; const mx = m.x + m.w / 2 - cx, my = m.y + m.h / 2 - cy;
    const a = dx ? mx * dx : my * dy, b = dx ? Math.abs(my) : Math.abs(mx);
    if (a <= 2) continue;
    const sc = a + 2.4 * b + (b > a * 2.5 ? 400 : 0);
    if (sc < bs) { bs = sc; best = o; }
  }
  return best;
}

/* ---------- ảnh xem trước trong thư viện mẫu ---------- */
function diagPreview(layout) {
  const c = BR, ink = "currentColor"; let s = '<svg viewBox="0 0 120 64" aria-hidden="true">';
  const head = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="#14214E" stroke="#FF6A3D" stroke-width="2"/>`;
  const ln = (d, i, w) => `<path d="${d}" stroke="${c[i % 8]}" stroke-width="${w || 2.2}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  const bar = (x, y, w, i, o) => `<rect x="${x}" y="${y}" width="${w}" height="3.4" rx="1.7" fill="${c[i % 8]}" opacity="${o || 0.55}"/>`;
  if (layout.startsWith("tl-")) {
    s += head(3, 25, 20, 14) + `<path d="M23 32H112" stroke="${ink}" stroke-width="2.6" fill="none"/><path d="M118 32l-8 -4.5v9z" fill="${ink}"/>`;
    [0, 1, 2].forEach((i) => {
      const x = 32 + i * 29;
      if (layout === "tl-box") {
        s += ln(`M${x + 5} 36V54M${x + 5} 43H${x + 9}M${x + 5} 52H${x + 9}`, i, 1.8) + bar(x + 10, 41.3, 13, i) + bar(x + 10, 50.3, 11, i) + `<rect x="${x}" y="27.5" width="22" height="9" rx="4.5" fill="${c[i]}"/>`;
      } else if (layout === "tl-dot") {
        s += ln(`M${x + 11} 12V32`, i, 1.8) + `<rect x="${x}" y="5" width="22" height="9" rx="4.5" fill="${c[i]}"/>` + ln(`M${x + 11} 34V55M${x + 11} 43H${x + 15}M${x + 11} 52H${x + 15}`, i, 1.8) + bar(x + 16, 41.3, 11, i) + bar(x + 16, 50.3, 9, i) + `<circle cx="${x + 11}" cy="32" r="4" fill="${c[i]}" stroke="var(--surface-2)" stroke-width="1.5"/>`;
      } else if (i % 2 === 0) {
        s += ln(`M${x + 11} 32V44`, i, 1.8) + `<rect x="${x}" y="44" width="22" height="8" rx="4" fill="${c[i]}"/>` + ln(`M${x + 11} 52V60M${x + 11} 58H${x + 15}`, i, 1.8) + bar(x + 16, 56.3, 11, i) + `<circle cx="${x + 11}" cy="32" r="3.6" fill="${c[i]}" stroke="var(--surface-2)" stroke-width="1.5"/>`;
      } else {
        s += ln(`M${x + 11} 32V20`, i, 1.8) + `<rect x="${x}" y="12" width="22" height="8" rx="4" fill="${c[i]}"/>` + ln(`M${x + 11} 12V5M${x + 11} 6H${x + 15}`, i, 1.8) + bar(x + 16, 4.3, 11, i) + `<circle cx="${x + 11}" cy="32" r="3.6" fill="${c[i]}" stroke="var(--surface-2)" stroke-width="1.5"/>`;
      }
    });
    return s + "</svg>";
  }
  const vert = layout === "fish-s"; let g = "";
  g += head(95, 24, 22, 16) + `<path d="M10 32H95" stroke="${ink}" stroke-width="2.8" fill="none"/><path d="M12 32l-9 -7 3 7 -3 7z" fill="${ink}"/>`;
  [84, 56, 28].forEach((jx, p) => {
    [-1, 1].forEach((sd, q) => {
      const i = p * 2 + q, oy = 32 + sd * 22, ox = vert ? jx : jx - 11;
      g += ln(`M${jx} 32L${ox} ${oy}`, i, 2.4) + `<rect x="${ox - 10}" y="${sd < 0 ? oy - 8 : oy + 0.5}" width="20" height="7.5" rx="3.75" fill="${c[i]}"/>`;
      [0.38, 0.7].forEach((f, t) => {
        const py = 32 + sd * 22 * f, px = jx + (ox - jx) * f;
        g += ln(`M${px} ${py}H${px - 6}`, i, 1.4) + bar(px - 15, py - 1.7, 9, i, 0.5);
      });
    });
  });
  if (layout === "fish-l") g = `<g transform="translate(120 0) scale(-1 1)">${g}</g>`;
  return s + g + "</svg>";
}

/* ---------- mẫu trong thư viện ---------- */
TEMPLATES.push(
  { id: "tl-box", icon: "🗓️", name: "Timeline – Lộ trình khóa học", desc: "Các cột mốc nằm trên trục thời gian, ý chi tiết xếp dọc bên dưới.", layout: "tl-box",
    tree: T("Lộ trình khóa học Quay dựng bằng điện thoại", [
      T("Tuần 1: Nền tảng", [T("Khung hình dọc 9:16 & bố cục"), T("Ánh sáng tự nhiên"), T("Âm thanh sạch")], { ic: "🎬" }),
      T("Tuần 2: Quay chuyên nghiệp", [T("3 cỡ cảnh: rộng – trung – cận"), T("Chuyển động máy"), T("Bài tập quay thử")], { ic: "📷" }),
      T("Tuần 3: Dựng phim", [T("Cắt nhịp & chuyển cảnh"), T("Phụ đề tiếng Việt"), T("Nhạc nền & hiệu ứng")], { ic: "✂️" }),
      T("Tuần 4: Kênh & nội dung", [T("Kịch bản & hook 3 giây"), T("Lịch đăng bài", [T("Giờ vàng"), T("Tần suất")])], { ic: "📝" }),
      T("Tuần 5: Quảng cáo", [T("Facebook Ads cơ bản"), T("Đo lường & tối ưu")], { ic: "📈" }),
      T("Tuần 6: Tổng kết", [T("Dự án cuối khóa"), T("Chấm & góp ý"), T("Lễ tốt nghiệp")], { ic: "🏆" })]) },
  { id: "tl-dot", icon: "🚀", name: "Timeline – Kế hoạch ra mắt", desc: "Chấm tròn trên trục, tên cột mốc phía trên, đầu việc treo bên dưới.", layout: "tl-dot",
    tree: T("Kế hoạch ra mắt khóa học", [
      T("T-30: Chuẩn bị", [T("Chốt giáo trình"), T("Quay video giới thiệu"), T("Dựng landing page")], { ic: "📋" }),
      T("T-21: Làm nóng", [T("Đăng chuỗi nội dung giá trị"), T("Mời vào nhóm quan tâm"), T("Chạy quảng cáo thu data")], { ic: "🔥" }),
      T("T-14: Mở đăng ký sớm", [T("Ưu đãi 50 suất đầu"), T("Lớp Zoom miễn phí")], { ic: "🎁" }),
      T("T-7: Đếm ngược", [T("Case study học viên"), T("Nhắc lịch qua Zalo"), T("Giải đáp thắc mắc")], { ic: "⏰" }),
      T("Ngày 0: Khai giảng", [T("Buổi học đầu tiên"), T("Chốt đơn tại chỗ")], { ic: "🎓" }),
      T("T+7: Chăm sóc", [T("Khảo sát buổi 1"), T("Xin đánh giá"), T("Mời học tiếp khóa nâng cao")], { ic: "❤️" })]) },
  { id: "tl-alt", icon: "🧭", name: "Timeline – Cột mốc xen kẽ", desc: "Cột mốc xen kẽ trên và dưới trục, gọn gàng cho lộ trình dài.", layout: "tl-alt",
    tree: T("Lộ trình xây kênh 6 tháng", [
      T("Tháng 1: Định vị", [T("Chân dung khán giả"), T("Chủ đề & phong cách"), T("Tên kênh, ảnh đại diện")], { ic: "🎯" }),
      T("Tháng 2: Làm quen", [T("Quay 12 video thử"), T("Học từ kênh đối thủ")], { ic: "📷" }),
      T("Tháng 3: Đều đặn", [T("Đăng 5 video/tuần"), T("Kịch bản theo chuỗi"), T("Theo dõi lượt giữ chân")], { ic: "📅" }),
      T("Tháng 4: Tăng tốc", [T("Nhân bản video tốt"), T("Chạy quảng cáo thử")], { ic: "🚀" }),
      T("Tháng 5: Kiếm tiền", [T("Ra mắt sản phẩm đầu tiên"), T("Livestream bán hàng"), T("Hợp tác thương hiệu")], { ic: "💰" }),
      T("Tháng 6: Mở rộng", [T("Thuê thêm người dựng"), T("Mở kênh thứ hai")], { ic: "🌐" })]) },
  { id: "fish-r", icon: "🐟", name: "Xương cá – Phân tích nguyên nhân", desc: "Tìm nguyên nhân gốc của vấn đề theo 6 nhóm. Đầu cá bên phải.", layout: "fish-r",
    tree: T("Phân tích nguyên nhân: tỷ lệ chốt đơn thấp", [
      T("Con người", [T("Tư vấn thiếu kinh nghiệm"), T("Phản hồi chậm", [T("Chỉ trả lời giờ hành chính"), T("Một người kiêm nhiều việc")]), T("Chưa có kịch bản chốt đơn")]),
      T("Quy trình", [T("Quá nhiều bước đăng ký"), T("Không có quy trình follow-up"), T("Thiếu hạn chót ưu đãi")]),
      T("Công cụ", [T("Chưa có CRM quản lý khách"), T("Form đăng ký lỗi trên điện thoại"), T("Chưa có chatbot trả lời tự động")]),
      T("Nội dung", [T("Lợi ích chưa rõ ràng"), T("Thiếu bằng chứng, case study"), T("Giá chưa gắn với giá trị", [T("Chưa so sánh chi phí tự học"), T("Chưa có cam kết hỗ trợ")])]),
      T("Khách hàng", [T("Chưa tin tưởng"), T("Chưa thấy cấp thiết"), T("Không có thời gian")]),
      T("Thời gian", [T("Nhắn ngoài giờ vàng"), T("Cân nhắc quá lâu"), T("Ngày khai giảng còn xa")])]) },
  { id: "fish-l", icon: "🐠", name: "Xương cá – Đầu bên trái", desc: "Phân tích vấn đề theo nhóm nguyên nhân, đầu cá hướng về bên trái.", layout: "fish-l",
    tree: T("Vì sao học viên bỏ dở khóa học?", [
      T("Nội dung", [T("Bài giảng quá dài"), T("Khó theo kịp tiến độ"), T("Thiếu bài tập thực hành")]),
      T("Giảng viên & hỗ trợ", [T("Phản hồi bài chậm"), T("Ít tương tác trong nhóm"), T("Chưa có người nhắc học")]),
      T("Học viên", [T("Bận công việc", [T("Chỉ rảnh buổi tối"), T("Hay đi công tác")]), T("Thiếu mục tiêu rõ ràng")]),
      T("Công nghệ", [T("Mạng chập chờn khi học online"), T("Không biết dùng phần mềm")]),
      T("Động lực", [T("Chưa thấy kết quả sớm"), T("Không có bạn học cùng"), T("Không có chứng nhận")])]) },
  { id: "fish-s", icon: "🔍", name: "Xương cá – Xương thẳng đứng", desc: "Biến thể xương dựng đứng, gọn cho vấn đề có ít nhóm nguyên nhân.", layout: "fish-s",
    tree: T("Vì sao video ít lượt xem?", [
      T("Hook & kịch bản", [T("3 giây đầu nhàm chán"), T("Nhiều ý trong một video"), T("Thiếu lời kêu gọi hành động")]),
      T("Quay dựng", [T("Ánh sáng tối"), T("Âm thanh có tiếng ồn", [T("Quay xa mic"), T("Phòng nhiều tiếng vang")]), T("Phụ đề khó đọc")]),
      T("Đăng tải", [T("Sai giờ vàng"), T("Hashtag chung chung"), T("Đăng thất thường")]),
      T("Kênh & thuật toán", [T("Chưa rõ chủ đề kênh"), T("Ít người xem hết video"), T("Kênh còn mới")])]) }
);

window.__mmDbg = { S, setSel, reindex, touch, newNodeId, setLayout, relayout, refresh, buildSvg, addChild, addSibling, deleteNode, toggleCollapse, navigate, doUndo, subtreeIds };

/* ===================== Khung nhìn: kéo, thu phóng ===================== */
const cvRect = () => S.cv.getBoundingClientRect();
function toMap(cx, cy) { const r = cvRect(); return { x: (cx - r.left - S.view.x) / S.view.k, y: (cy - r.top - S.view.y) / S.view.k }; }
function applyView() {
  if (!S.svgWorld) return; const v = S.view;
  S.svgWorld.setAttribute("transform", `translate(${v.x} ${v.y}) scale(${v.k})`);
  bgPaint(); // p7bg.js: nền (chấm/lưới/…) bám theo kéo/zoom
  const z = q(".mm-zpct"); if (z) z.textContent = Math.round(v.k * 100) + "%";
  placeEditor(); xmView(); foView(); noteView(); if (typeof vdPlace === "function") vdPlace(); if (S.fos) gsDraw();
}
function setZoom(k, sx, sy) {
  k = clamp(k, S.embed ? 0.001 : 0.15, 3); const v = S.view; const r = cvRect(); if (sx == null) { sx = r.width / 2; sy = r.height / 2; }
  const mx = (sx - v.x) / v.k, my = (sy - v.y) / v.k; v.k = k; v.x = sx - mx * k; v.y = sy - my * k; applyView(); touchView();
}
let tweenId = 0;
function tweenView(to, ms) {
  cancelAnimationFrame(tweenId);
  if (!ms || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { S.view = to; applyView(); touchView(); return; }
  const from = Object.assign({}, S.view), t0 = performance.now();
  const step = (t) => {
    const p = clamp((t - t0) / ms, 0, 1), e = 1 - Math.pow(1 - p, 3);
    S.view = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k + (to.k - from.k) * e }; applyView();
    if (p < 1) tweenId = requestAnimationFrame(step); else touchView();
  };
  tweenId = requestAnimationFrame(step);
}
function fitView(animate, box, strict) {
  const r = cvRect(); const W = r.width, H = r.height; if (!S.doc) return;
  if (!W || !H) { S.needFit = true; return; }
  S.needFit = false; box = box || S.bbox; if (!box || box.x1 < box.x0) return;
  const pt = S.present ? 30 : 84, pb = S.present ? 50 : 40, pl = S.present ? 30 : 40, pr = S.present ? 30 : (S.panelOpen && S.sel && !isPhone() && S.mode === "select" ? 310 : 40);
  const bw = box.x1 - box.x0, bh = box.y1 - box.y0;
  // Shared lessons start with every branch in view, even on narrow screens.
  let k = clamp(Math.min((W - pl - pr) / bw, (H - pt - pb) / bh), S.embed ? 0.001 : 0.15, S.present ? 2 : 1.3);
  if (isPhone() && !strict && !S.present && !S.embed) k = Math.max(k, 0.42);
  const to = { k, x: pl + (W - pl - pr - bw * k) / 2 - box.x0 * k, y: pt + (H - pt - pb - bh * k) / 2 - box.y0 * k };
  tweenView(to, animate ? 350 : 0);
}
function ensureVisible(id) {
  const l = S.L[id]; if (!l) return; const r = cvRect(), v = S.view;
  const pr = S.panelOpen && !isPhone() ? 300 : 20, pt = 80, pb = isPhone() && S.panelOpen ? r.height * 0.5 : 24;
  const x0 = v.x + l.x * v.k, x1 = x0 + l.w * v.k, y0 = v.y + l.y * v.k, y1 = y0 + l.h * v.k; let dx = 0, dy = 0;
  if (x0 < 24) dx = 24 - x0; else if (x1 > r.width - pr) dx = r.width - pr - x1;
  if (y0 < pt) dy = pt - y0; else if (y1 > r.height - pb) dy = r.height - pb - y1;
  if (dx || dy) tweenView({ x: v.x + dx, y: v.y + dy, k: v.k }, 200);
}

/* ===================== Tương tác con trỏ ===================== */
function nodeAt(mx, my, skip) {
  const L = S.L; let best = null;
  for (const id in L) { if (skip && skip.has(id)) continue; const l = L[id]; if (mx >= l.x - 4 && mx <= l.x + l.w + 4 && my >= l.y - 4 && my <= l.y + l.h + 4) best = id; }
  return best;
}
function setSel(id) {
  if (id && S.selText) { S.selText = null; drawTextSel(); }
  if (id && S.fo) foSelect(null);
  if (id && S.fos) gsClear();
  const oldMs = msActive() ? Array.from(S.msel) : null;
  if (S.sel === id && !oldMs) return; const old = S.sel; S.sel = id; S.msel = null; S.mselOwner = null;
  const hadR = S.rsel; if (id) S.rsel = null;
  repaintNodes((oldMs || [old]).concat([id]));
  if (hadR && id) renderRels();
  syncUI();
  if (id && S.panelOpen && !isPhone() && S.mode === "select") ensureVisible(id);
}
function onDown(e) {
  if (e.pointerType === "mouse" && e.button > 2) return;
  stopRelEdit(true); closeHelp();
  if (S.editing) stopEdit(true);
  const wasText = !!S.tedit; if (wasText) stopTextEdit(true);
  if (S.flEd) flEditStop(true); if (S.flMenu) flCloseMenu();
  closeMenus();
  if (e.isPrimary) { S.pointers.clear(); if (S.gesture && S.gesture.type === "pinch") S.gesture = null; } // ngón đầu tiên của một lần chạm mới: mọi ngón cũ (nếu còn sót) đều đã nhấc
  S.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (S.pointers.size === 2) { startPinch(); return; }
  if (S.pointers.size > 2) return;
  const tg = e.target;
  if (S.embed && S.embedIdle && e.pointerType === "touch") return; // (vẫn nhớ ngón này để ngón thứ hai ghép thành thao tác 2 ngón) // chạm đầu tiên chỉ để "bắt đầu tương tác" (embed.js); trang bài học vẫn cuộn bình thường
  const pan = e.button === 1 || e.button === 2 || S.space || S.present || (S.embed && !(tg.closest && tg.closest("[data-tog],[data-note],[data-link]"))); // giữa / phải / Space = kéo bản đồ
  if (!pan && S.mode === "draw") {
    e.preventDefault(); S.cv.focus({ preventScroll: true });
    if (foDrawDown(e)) return; // bấm đúp lên một hình → chỉnh sửa (p7i.js)
    if (S.tool === "text") { if (textDown(e)) return; if (!wasText) { if (S.selText) selectText(null); const m = toMap(e.clientX, e.clientY); newTextAt(m.x, m.y); } return; }
    if (S.selText) selectText(null);
    startDraw(e); return;
  }
  if (!pan && S.mode === "select" && S.flowTool && flNewDown(e)) return; // đang chọn hình quy trình: kéo trên khung để vẽ (p7fl.js)
  if (!pan && S.mode === "select" && (gsHandleDown(e) || foHandleDown(e))) return; // tay nắm của nhóm / đối tượng đang chọn của ảnh/hình đang chọn (p7i.js)
  if (!pan && tg.closest) {
    if (xmDown(e, tg)) return;
    const tog = tg.closest("[data-tog]"); if (tog) { e.preventDefault(); toggleCollapse(tog.dataset.tog); return; }
    const nt = tg.closest("[data-note]"); if (nt) { e.preventDefault(); noteOpen(nt.dataset.note); return; }
    if (e.pointerType === "mouse" && e.button === 0 && (e.metaKey || e.ctrlKey) && !e.shiftKey && S.mode === "select" && !S.linkMode && S.doc) { e.preventDefault(); xmMarqueeStart(e, gsPick(e)); return; } // giữ ⌘/Ctrl + kéo = bôi chọn (kể cả bắt đầu trên đối tượng); bấm không kéo = thêm/bớt
    if (S.mode === "select" && e.pointerType !== "touch" && vdFirst(e)) return; // video nằm đè lên nhánh: bấm vào video ưu tiên hơn
    const nd = tg.closest("[data-id]");
    if (nd) {
      const id = nd.dataset.id; S.cv.focus({ preventScroll: true });
      if (e.pointerType === "mouse" && (e.shiftKey || e.ctrlKey || e.metaKey)) { e.preventDefault(); S.lastTap = { id: null, t: 0 }; toggleSelect(id); return; }
      const inGroup = msActive() && S.msel.has(id);
      if (!inGroup) setSel(id);
      S.gesture = { type: "node", id, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId, group: inGroup };
      try { S.svg.setPointerCapture(e.pointerId); } catch (x) {}
      return;
    }
  }
  if (!pan && S.mode === "select" && (gsDown(e) || textDown(e) || foDown(e))) return;
  if (!pan && S.mode === "select" && e.pointerType === "mouse" && e.button === 0) { xmMarqueeStart(e); return; } // kéo chuột trái trên nền = chọn vùng
  S.gesture = { type: "pan", sx: e.clientX, sy: e.clientY, vx: S.view.x, vy: S.view.y, moved: false, pid: e.pointerId, tapClear: !pan };
  if (S.space) S.spaceMoved = true;
  S.cv.classList.add("mm-panning");
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {}
  S.cv.focus({ preventScroll: true });
}
function onMove(e) {
  if (S.pointers.has(e.pointerId)) S.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  const g = S.gesture; if (!g) return;
  if (g.type === "pinch") return doPinch();
  if (e.pointerId !== g.pid) return;
  if (XM_TYPES[g.type]) { xmMove(e, g); return; }
  if (FO_TYPES[g.type]) { foMove(e, g); return; }
  if (g.type === "pan") {
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (!g.moved && Math.hypot(dx, dy) < 4) return; g.moved = true;
    S.view.x = g.vx + dx; S.view.y = g.vy + dy; applyView();
  } else if (g.type === "draw") moveDraw(e);
  else if (g.type === "tmove") {
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy; const t = getText(g.id); if (!t) return;
    if (!g.moved) { if (Math.hypot(dx, dy) < 4) return; g.moved = true; pushUndo(); }
    t.x = Math.round(g.ox + dx / S.view.k); t.y = Math.round(g.oy + dy / S.view.k); S.svgStrokes.innerHTML = strokesSvg(); drawTextSel();
  } else if (g.type === "tresize") {
    const t = getText(g.id); if (!t) return; const m = toMap(e.clientX, e.clientY); const ratio = Math.max(0.05, (m.x - t.x) / g.w0);
    const nf = clamp(Math.round(g.fs0 * ratio), 12, 300); if (nf === t.fs) return;
    if (!g.moved) { g.moved = true; pushUndo(); } t.fs = nf; S.svgStrokes.innerHTML = strokesSvg(); drawTextSel(); syncTextBar();
  }
  else if (g.type === "node") {
    if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 7 || g.id === S.doc.rootId) return; g.moved = true; beginNodeDrag(g); }
    moveNodeDrag(e, g);
  }
}
function onUp(e) {
  S.pointers.delete(e.pointerId);
  const g = S.gesture;
  if (g && g.type === "pinch") { if (S.pointers.size < 2) pinchEnd(); return; }
  if (!g || e.pointerId !== g.pid) return;
  S.gesture = null; S.cv.classList.remove("mm-panning");
  if (XM_TYPES[g.type]) { xmUp(e, g); return; }
  if (FO_TYPES[g.type]) { foEnd(e, g); return; }
  if (g.type === "tmove" || g.type === "tresize") {
    if (g.moved) { touch(); refresh(); }
    else if (g.type === "tmove") { const now = Date.now(); if (S.lastTap.id === "t" + g.id && now - S.lastTap.t < 420) { S.lastTap = { id: null, t: 0 }; const t = getText(g.id); if (t) startTextEdit(t, false); } else S.lastTap = { id: "t" + g.id, t: now }; }
    return;
  }
  if (g.type === "pan") { if (!g.moved && g.tapClear) { clearSelection(); xmBlankTap(e); } else if (g.moved) touchView(); }
  else if (g.type === "draw") finishDraw(g);
  else if (g.type === "node") {
    if (g.moved) endNodeDrag(e, g);
    else {
      if (g.group) setSel(g.id);
      const now = Date.now();
      if (S.lastTap.id === g.id && now - S.lastTap.t < 420) { S.lastTap = { id: null, t: 0 }; startEdit(g.id, false); }
      else S.lastTap = { id: g.id, t: now };
    }
  }
}
function onCancel(e) {
  S.pointers.delete(e.pointerId); const g = S.gesture; if (!(g && g.type === "pinch")) S.cv.classList.remove("mm-panning");
  if (g && g.type === "draw") { S.svgLive.innerHTML = ""; }
  if (g && XM_TYPES[g.type]) xmCancel(g);
  if (g && FO_TYPES[g.type]) foEnd(e, g, true);
  if (g && g.type === "node" && g.moved) cancelNodeDrag();
  if (g && (g.type === "tmove" || g.type === "tresize") && g.moved) { touch(); refresh(); }
  if (g && g.type === "pinch") { if (S.pointers.size < 2) pinchEnd(); return; }
  S.gesture = null;
}
/* nhấc bớt một ngón khi đang chụm: ngón còn lại chuyển thẳng sang kéo bản đồ từ đúng vị trí hiện tại (không nhảy, không đổi cỡ) */
function pinchEnd() {
  const rest = Array.from(S.pointers.entries());
  if (rest.length === 1 && !S.present) { const [id, pt] = rest[0]; S.gesture = { type: "pan", sx: pt.x, sy: pt.y, vx: S.view.x, vy: S.view.y, moved: true, pid: id, tapClear: false }; S.cv.classList.add("mm-panning"); }
  else S.gesture = null;
  touchView();
}
function startPinch() {
  if (S.gesture && S.gesture.type === "draw") S.svgLive.innerHTML = "";
  if (S.gesture && XM_TYPES[S.gesture.type]) xmCancel(S.gesture);
  if (S.gesture && FO_TYPES[S.gesture.type]) foEnd(null, S.gesture, true);
  if (S.gesture && S.gesture.type === "node" && S.gesture.moved) cancelNodeDrag();
  const [a, b] = Array.from(S.pointers.values());
  const r = cvRect(); const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
  S.gesture = { type: "pinch", d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, k0: S.view.k, m0: toMap(cx, cy) };
}
function doPinch() {
  const g = S.gesture; const pts = Array.from(S.pointers.values()); if (pts.length < 2) return;
  const [a, b] = pts; const r = cvRect(); const cx = (a.x + b.x) / 2 - r.left, cy = (a.y + b.y) / 2 - r.top;
  const k = clamp(g.k0 * (Math.hypot(a.x - b.x, a.y - b.y) / g.d0), S.embed ? 0.001 : 0.15, 3);
  S.view.k = k; S.view.x = cx - g.m0.x * k; S.view.y = cy - g.m0.y * k; applyView();
}
function onWheel(e) {
  if (S.embed && S.embedIdle && !(e.ctrlKey || e.metaKey)) return; // chưa "chạm vào" sơ đồ: để trang bài học cuộn
  e.preventDefault(); const r = cvRect(); const cx = e.clientX - r.left, cy = e.clientY - r.top;
  const mul = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? r.height : 1; let dx = e.deltaX * mul, dy = e.deltaY * mul;
  if (e.ctrlKey || e.metaKey) { // ⌘/Ctrl + lăn (hoặc chụm 2 ngón trên touchpad) = thu phóng quanh con trỏ
    const fine = e.deltaMode === 0 && Math.abs(dy) < 50; // touchpad: delta nhỏ → mượt hơn; chuột: mỗi nấc ≈ 17%
    setZoom(S.view.k * Math.exp(-(fine ? dy * 0.01 : clamp(dy, -150, 150) * 0.0016)), cx, cy);
  } else { // lăn thường = cuộn bản đồ (Shift = cuộn ngang)
    if (e.shiftKey && !dx) { dx = dy; dy = 0; }
    S.view.x -= dx; S.view.y -= dy; applyView(); touchView();
  }
}

/* ---- kéo nhánh để đổi cha / sắp xếp ---- */
function beginNodeDrag(g) {
  g.ids = g.group ? selIds() : [g.id]; g.skip = new Set(); g.ids.forEach((i) => subtreeIds(i).forEach((x) => g.skip.add(x)));
  if (xmFlBegin(g)) { S.cv.classList.add("mm-dragmode"); return; } // ô tự do: di chuyển tự do
  const gh = document.createElement("div"); gh.className = "mm-ghost"; const n0 = S.doc.nodes[g.id];
  gh.textContent = g.ids.length > 1 ? g.ids.length + " nhánh" : (n0.ic ? n0.ic + " " : "") + (n0.t || "Nhánh"); S.cv.appendChild(gh); g.ghost = gh;
  g.ids.forEach((i) => S.svgNodes.querySelector(`[data-id="${i}"]`)?.classList.add("mm-dragging")); S.cv.classList.add("mm-dragmode");
}
function moveNodeDrag(e, g) {
  if (g.fl) return xmFlMove(e, g);
  const r = cvRect(); g.ghost.style.transform = `translate(${e.clientX - r.left + 12}px,${e.clientY - r.top + 12}px)`;
  const m = toMap(e.clientX, e.clientY); const t = nodeAt(m.x, m.y, g.skip); g.drop = null; let h = "";
  if (t) {
    const l = S.L[t]; const down = isDown(l) || (!l.fl && diagDropX(t)); let pos = "child";
    if (t !== S.doc.rootId && S.P[t]) { const rel = down ? (m.x - l.x) / l.w : (m.y - l.y) / l.h; if (rel < 0.28) pos = "before"; else if (rel > 0.72) pos = "after"; }
    g.drop = { t, pos, mx: m.x };
    if (pos === "child") h = `<rect x="${l.x - 6}" y="${l.y - 6}" width="${l.w + 12}" height="${l.h + 12}" rx="14" fill="none" stroke="#FF6A3D" stroke-width="3.5" stroke-dasharray="7 5"/>`;
    else if (down) { const x = pos === "before" ? l.x - 8 : l.x + l.w + 8; h = `<rect x="${x - 2}" y="${l.y - 4}" width="4" height="${l.h + 8}" rx="2" fill="#FF6A3D"/>`; }
    else { const y = pos === "before" ? l.y - 8 : l.y + l.h + 8; h = `<rect x="${l.x - 4}" y="${y - 2}" width="${l.w + 8}" height="4" rx="2" fill="#FF6A3D"/>`; }
  }
  S.svgOvl.innerHTML = h;
}
function clearDrag(g) { g.ghost && g.ghost.remove(); S.svgOvl.innerHTML = ""; S.cv.classList.remove("mm-dragmode"); S.svgNodes.querySelectorAll(".mm-dragging").forEach((el) => el.classList.remove("mm-dragging")); }
function cancelNodeDrag() { const g = S.gesture; if (g) { clearDrag(g); if (g.fl) xmFlRevert(g); } }
function endNodeDrag(e, g) { clearDrag(g); if (g.fl) return xmFlEnd(e, g); if (g.drop) { if (g.ids && g.ids.length > 1) moveNodes(g.ids, g.drop); else moveNode(g.id, g.drop); } }
function moveNode(id, drop) {
  const N = S.doc.nodes, t = drop.t; if (id === t || isAncestor(id, t)) return;
  const oldP = S.P[id]; let newP, idx;
  pushUndo();
  N[oldP].ch = N[oldP].ch.filter((c) => c !== id);
  if (drop.pos === "child") { newP = t; N[t].ch.push(id); delete N[t].cl; }
  else { newP = S.P[t]; const a = N[newP].ch; idx = a.indexOf(t) + (drop.pos === "after" ? 1 : 0); a.splice(idx, 0, id); }
  const n = N[id];
  if (newP === S.doc.rootId) {
    if (!n.col) n.col = nextBranchColor();
    if (drop.pos === "child") n.sd = drop.mx < S.L[S.doc.rootId].x + S.L[S.doc.rootId].w / 2 ? "l" : "r"; else n.sd = N[t].sd || "r";
  } else { if (oldP === S.doc.rootId) { delete n.sd; } delete n.col; }
  reindex(); setSel(id); refresh(); touch(); syncUI();
}

/* ===================== Điều khiển kiểu XMind: chọn vùng, ô tự do, dây liên kết ===================== */
const isDown = (l) => S.doc.layout === "down" && !(l && l.fl);
const isFloatRoot = (id) => !!(S.doc && id && id !== S.doc.rootId && S.doc.nodes[id] && S.doc.nodes[id].fl && !S.P[id]);
const floatRoots = () => (S.doc ? Object.keys(S.doc.nodes).filter(isFloatRoot) : []);
const f1 = (v) => Math.round(v * 10) / 10;
const XM_TYPES = { marquee: 1, link: 1, rbend: 1, rtap: 1 };

/* ---- chọn nhiều nhánh ---- */
const msActive = () => !!(S.msel && S.msel.size > 1 && S.sel && S.mselOwner === S.sel && S.msel.has(S.sel));
const isSelected = (id) => S.sel === id || (msActive() && S.msel.has(id));
function selIds() {
  if (!S.doc) return [];
  const N = S.doc.nodes;
  if (msActive()) return Array.from(S.msel).filter((x) => N[x]);
  return S.sel && N[S.sel] ? [S.sel] : [];
}
function repaintNodes(ids) {
  if (!S.svgNodes || !S.doc) return;
  const seen = new Set();
  ids.forEach((x) => {
    if (!x || seen.has(x) || !S.L[x]) return; seen.add(x);
    const el = S.svgNodes.querySelector(`[data-id="${x}"]`); if (el) { el.insertAdjacentHTML("afterend", nodeSvg(x, false)); el.remove(); }
  });
}
function applySel(ids, primary) {
  if (!S.doc) return; const N = S.doc.nodes; const before = selIds(); const seen = new Set();
  ids = ids.filter((x) => N[x] && S.L[x] && !seen.has(x) && seen.add(x));
  if (S.selText) { S.selText = null; drawTextSel(); }
  if (ids.length && S.fo) foSelect(null);
  if (ids.length && S.fos && !S.gsKeep) gsClear();
  const hadR = S.rsel; S.rsel = null;
  if (ids.length <= 1) { S.msel = null; S.mselOwner = null; S.sel = ids[0] || null; }
  else { const p = primary && seen.has(primary) ? primary : ids[ids.length - 1]; S.sel = p; S.msel = new Set(ids); S.mselOwner = p; }
  repaintNodes(before.concat(ids)); if (hadR) renderRels(); xmHandles(); syncUI();
}
function toggleSelect(id) {
  let ids = selIds();
  if (ids.includes(id)) ids = ids.filter((x) => x !== id); else ids.push(id);
  applySel(ids, ids.includes(id) ? id : ids[ids.length - 1]);
}
function clearSelection() {
  const before = selIds(); if (S.selText) { S.selText = null; drawTextSel(); }
  if (S.fo) foSelect(null); if (S.fos) gsClear();
  const hadR = S.rsel; S.sel = null; S.msel = null; S.mselOwner = null; S.rsel = null;
  repaintNodes(before); if (hadR) renderRels(); xmHandles(); syncUI();
}
function selectAllNodes() {
  if (!S.doc) return; const ids = Object.keys(S.L).filter((i) => !S.L[i].hid); if (!ids.length) return; applySel(ids, S.sel && S.L[S.sel] ? S.sel : ids[0]);
}
async function deleteSelection() {
  if (!S.doc || S.present) return; const N = S.doc.nodes;
  let ids = selIds().filter((x) => x !== S.doc.rootId);
  if (!ids.length) { if (selIds().includes(S.doc.rootId)) return deleteNode(S.doc.rootId); return; }
  const set = new Set(ids);
  ids = ids.filter((id) => { let c = S.P[id]; while (c) { if (set.has(c)) return false; c = S.P[c]; } return true; });
  let total = 0; ids.forEach((id) => { total += subtreeIds(id).length; }); const extra = total - ids.length;
  const ok = await window.TisaUI.confirm({ title: "Xóa " + ids.length + " nhánh đã chọn?", message: "Sẽ xóa " + ids.length + " nhánh" + (extra ? " cùng " + extra + " nhánh con" : "") + " (có thể hoàn tác).", okText: "Xóa", danger: true });
  if (!ok) return;
  ids = ids.filter((id) => N[id]); if (!ids.length) return;
  pushUndo(); const par = S.P[ids[0]];
  ids.forEach((id) => { const pid = S.P[id]; subtreeIds(id).forEach((x) => delete N[x]); if (pid && N[pid]) N[pid].ch = N[pid].ch.filter((c) => c !== id); });
  reindex(); S.msel = null; S.mselOwner = null; S.sel = par && N[par] ? par : null; refresh(); touch(); syncUI();
}

/* ---- ô tự do (floating topic) ---- */
function nextFloatColor() {
  const used = floatRoots().map((i) => S.doc.nodes[i].col);
  for (const c of BR) if (!used.includes(c)) return c;
  return BR[used.length % BR.length];
}
function layoutFloating(c) {
  const { N, L, vis, size, placeH, hgap, GY } = c; const roots = floatRoots(); if (!roots.length) return;
  const walkF = (id, depth) => { L[id] = Object.assign(nodeBox(N[id], depth), { id, depth, x: 0, y: 0, dir: 1, sz: 0, fl: true }); vis(id).forEach((ch) => walkF(ch, depth + 1)); };
  roots.forEach((fid) => {
    walkF(fid, 1); const l = L[fid], kids = vis(fid);
    kids.forEach((ch) => size(ch, false)); l.sz = l.h; l.x = N[fid].fl.x; l.y = N[fid].fl.y; l.dir = 1;
    if (!kids.length) return;
    const stack = kids.reduce((a, ch) => a + L[ch].sz, 0) + GY * (kids.length - 1); let cy = l.y + l.h / 2 - stack / 2;
    const cx = l.x + l.w + hgap(1);
    kids.forEach((ch) => { placeH(ch, 1, cx, cy); cy += L[ch].sz + GY; });
  });
}
/* chủ đề trung tâm có thể chưa tồn tại (hid) — hiện ra khi nháy đúp / thêm nhánh; xóa được (quay về trạng thái ẩn) */
const rootHidden = () => !!(S.doc && S.doc.nodes[S.doc.rootId] && S.doc.nodes[S.doc.rootId].hid === 1);
function rootEnsure(text) { const r = S.doc.nodes[S.doc.rootId]; if (!r || r.hid !== 1) return false; delete r.hid; delete r.rp; r.t = text || "Chủ đề trung tâm"; r.ch = r.ch || []; return true; }
function revealRoot(mx, my) { // tạo chủ đề trung tâm tại đúng điểm (mx,my) trên khung
  if (!S.doc || S.present || !rootHidden()) return false; if (S.editing) stopEdit(true); pushUndo();
  rootEnsure(); reindex(); relayout(); const r = S.doc.nodes[S.doc.rootId], l = S.L[S.doc.rootId];
  if (l && isFinite(mx) && isFinite(my)) { const rx = Math.round(mx - (l.x + l.w / 2)), ry = Math.round(my - (l.y + l.h / 2)); if (rx || ry) r.rp = { x: rx, y: ry }; }
  S.msel = null; S.mselOwner = null; S.rsel = null; S.sel = S.doc.rootId; refresh(); touch(); syncUI(); startEdit(S.doc.rootId, true, true); return true;
}
function viewCenterMap() { const r = cvRect(); return toMap(r.left + r.width / 2, r.top + r.height / 2); }
function addFloating(mx, my, linkFrom, topLeft) {
  if (!S.doc || S.present) return; if (S.editing) stopEdit(true);
  pushUndo(); const N = S.doc.nodes, id = newNodeId();
  N[id] = { id, t: "Chủ đề mới", ch: [], col: nextFloatColor(), fl: { x: Math.round(mx), y: Math.round(my) } };
  if (linkFrom && N[linkFrom]) (S.doc.rels = S.doc.rels || []).push({ id: uid("r"), a: linkFrom, b: id });
  reindex(); relayout();
  if (!topLeft && S.L[id]) N[id].fl = { x: Math.round(mx - S.L[id].w / 2), y: Math.round(my - S.L[id].h / 2) };
  S.sel = id; S.msel = null; S.mselOwner = null; S.rsel = null; refresh(); touch(); startEdit(id, true, true);
}
function addFloatSibling(id) {
  const l = S.L[id]; if (!l) return; let bottom = l.y + l.h;
  subtreeIds(id).forEach((x) => { const q2 = S.L[x]; if (q2) bottom = Math.max(bottom, q2.y + q2.h); });
  addFloating(l.x, bottom + 36, null, true);
}
/* thả nhiều nhánh làm con / anh em của một nhánh đích (dùng cho kéo nhóm và gắn ô tự do) */
function moveNodes(ids, drop, keepUndo) {
  const N = S.doc.nodes, t = drop.t, rootId = S.doc.rootId; if (!N[t]) return false;
  const set = new Set(ids);
  const nested = (id) => { let c = S.P[id]; while (c) { if (set.has(c)) return true; c = S.P[c]; } return false; };
  const list = ids.filter((id) => N[id] && id !== rootId && id !== t && !isAncestor(id, t) && !nested(id));
  if (!list.length) return false;
  list.sort((a, b) => (S.L[a] && S.L[b] ? (S.L[a].y - S.L[b].y) || (S.L[a].x - S.L[b].x) : 0));
  if (!keepUndo) pushUndo();
  const pos = S.P[t] ? drop.pos : "child"; let last = t;
  list.forEach((id) => {
    const oldP = S.P[id], n = N[id]; let newP;
    if (oldP && N[oldP]) N[oldP].ch = N[oldP].ch.filter((c) => c !== id);
    if (pos === "child") { newP = t; N[t].ch.push(id); delete N[t].cl; }
    else { newP = S.P[t]; const a = N[newP].ch; const idx = pos === "before" ? a.indexOf(t) : a.indexOf(last) + 1; a.splice(idx, 0, id); last = id; }
    delete n.fl;
    if (newP === rootId) {
      if (!n.col) n.col = nextBranchColor();
      const rl = S.L[rootId];
      if (pos === "child") n.sd = rl && drop.mx != null && drop.mx < rl.x + rl.w / 2 ? "l" : "r"; else n.sd = N[t].sd || "r";
    } else { if (oldP === rootId) delete n.sd; delete n.col; }
  });
  reindex(); refresh(); if (list.length > 1) applySel(list, list[list.length - 1]); else setSel(list[0]);
  touch(); syncUI(); return true;
}
/* kéo ô tự do (hoặc nhóm toàn ô tự do): di chuyển tự do; thả lên nhánh khác thì gắn vào làm con */
function xmFlBegin(g) {
  if (!g.ids.length || !g.ids.every(isFloatRoot)) return false;
  g.fl = g.ids.map((id) => ({ id, ox: S.doc.nodes[id].fl.x, oy: S.doc.nodes[id].fl.y }));
  pushUndo(); return true;
}
function xmFlMove(e, g) {
  const k = S.view.k, dx = (e.clientX - g.sx) / k, dy = (e.clientY - g.sy) / k, N = S.doc.nodes;
  g.fl.forEach((f) => { const n = N[f.id]; if (n) n.fl = { x: Math.round(f.ox + dx), y: Math.round(f.oy + dy) }; });
  refreshSoon();
  const m = toMap(e.clientX, e.clientY); const t = nodeAt(m.x, m.y, g.skip); g.drop = null; let h = "";
  if (t) { const l = S.L[t]; g.drop = { t, pos: "child", mx: m.x }; h = `<rect x="${l.x - 6}" y="${l.y - 6}" width="${l.w + 12}" height="${l.h + 12}" rx="14" fill="none" stroke="#FF6A3D" stroke-width="3.5" stroke-dasharray="7 5"/>`; }
  S.svgOvl.innerHTML = h;
}
function xmFlEnd(e, g) {
  if (g.drop && moveNodes(g.ids, g.drop, true)) return;
  refresh(); touch(); syncUI();
}
function xmFlRevert(g) {
  const N = S.doc.nodes; g.fl.forEach((f) => { if (N[f.id]) N[f.id].fl = { x: f.ox, y: f.oy }; });
  S.undo.pop(); refresh(); syncUI();
}

/* ---- dây liên kết (relationship) ---- */
const relOf = (id) => (S.doc && S.doc.rels ? S.doc.rels.find((r) => r.id === id) : null);
function clipToRect(L, c, toward, pad) {
  const hw = L.w / 2 + pad, hh = L.h / 2 + pad; const dx = toward.x - c.x, dy = toward.y - c.y; if (!dx && !dy) return { x: c.x, y: c.y };
  const t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity, 1);
  return { x: c.x + dx * t, y: c.y + dy * t };
}
function relGeom(r) {
  const A = S.L[r.a], B = S.L[r.b]; if (!A || !B) return null;
  const ca = { x: A.x + A.w / 2, y: A.y + A.h / 2 }, cb = { x: B.x + B.w / 2, y: B.y + B.h / 2 };
  const bx = (ca.x + cb.x) / 2, by = (ca.y + cb.y) / 2; let ox, oy;
  if (Array.isArray(r.o) && isFinite(r.o[0]) && isFinite(r.o[1])) { ox = r.o[0]; oy = r.o[1]; }
  else { const dx = cb.x - ca.x, dy = cb.y - ca.y, len = Math.hypot(dx, dy) || 1, bend = Math.min(70, len * 0.2); ox = -dy / len * bend; oy = dx / len * bend; }
  const c = { x: bx + ox, y: by + oy };
  const s = clipToRect(A, ca, c, 5), e = clipToRect(B, cb, c, 6);
  const m = { x: 0.25 * s.x + 0.5 * c.x + 0.25 * e.x, y: 0.25 * s.y + 0.5 * c.y + 0.25 * e.y };
  const far = Math.hypot(e.x - c.x, e.y - c.y) > 3; const ang = Math.atan2(e.y - (far ? c.y : s.y), e.x - (far ? c.x : s.x));
  return { s, c, e, m, ang, base: { x: bx, y: by }, o: [ox, oy] };
}
function relsSvg(exp) {
  const rs = S.doc.rels; if (!rs || !rs.length) return ""; const T = S.T || themeColors(); let out = "";
  rs.forEach((r) => {
    const g = relGeom(r); if (!g) return; const sel = !exp && S.rsel === r.id; const col = sel ? bgAccent("#2D9CDB") : T.ink2;
    const fo = S.present ? prRelDim(r) : ""; // p7pr.js
    const d = `M${f1(g.s.x)} ${f1(g.s.y)}Q${f1(g.c.x)} ${f1(g.c.y)} ${f1(g.e.x)} ${f1(g.e.y)}`;
    out += `<g class="mm-rel${sel ? " mm-rel-sel" : ""}"${exp ? "" : ` data-rid="${r.id}"`}${fo}>`;
    if (!exp) out += `<path d="${d}" fill="none" stroke="transparent" stroke-width="16"/>`;
    out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sel ? 2.8 : 2.2}" stroke-dasharray="7 5" stroke-linecap="round"/>`;
    const a = g.ang, bx = g.e.x - 12 * Math.cos(a), by = g.e.y - 12 * Math.sin(a), px = -Math.sin(a) * 5.5, py = Math.cos(a) * 5.5;
    out += `<path d="M${f1(g.e.x)} ${f1(g.e.y)}L${f1(bx + px)} ${f1(by + py)}L${f1(bx - px)} ${f1(by - py)}Z" fill="${col}" stroke="${col}" stroke-width="1" stroke-linejoin="round"/>`;
    if (r.t) {
      const font = "600 13px " + FONT, txt = String(r.t).replace(/\s+/g, " "), w = Math.round(tw(txt, font)) + 20, h = 24;
      out += `<rect x="${f1(g.m.x - w / 2)}" y="${f1(g.m.y - h / 2)}" width="${w}" height="${h}" rx="12" fill="${T.surface}" stroke="${col}" stroke-width="1.2"/>`;
      out += `<text x="${f1(g.m.x)}" y="${f1(g.m.y)}" text-anchor="middle" dominant-baseline="central" font-family='${FONT.replace(/"/g, "&quot;")}' font-size="13" font-weight="600" fill="${T.ink}" xml:space="preserve">${esc(txt)}</text>`;
    }
    out += "</g>";
  });
  return out;
}
function renderRels() {
  if (!S.svgRels || !S.doc) return;
  if (S.rsel && (S.sel || !relOf(S.rsel))) S.rsel = null;
  S.svgRels.innerHTML = relsSvg(false); drawRelSel();
}
function drawRelSel() {
  const g = S.svgRsel; if (!g) return; const r = S.rsel && relOf(S.rsel); const geo = r && S.doc && relGeom(r);
  if (!geo || S.present || S.mode !== "select" || S.linkMode) { g.innerHTML = ""; return; }
  let hx = geo.m.x, hy = geo.m.y;
  if (r.t) { // chừa nhãn: dời núm uốn ra mép nhãn theo tiếp tuyến
    const tx = geo.e.x - geo.s.x, ty = geo.e.y - geo.s.y, len = Math.hypot(tx, ty) || 1; const w = tw(String(r.t).replace(/\s+/g, " "), "600 13px " + FONT) / 2 + 28;
    hx += tx / len * w; hy += ty / len * w;
  }
  const k = S.view.k;
  g.innerHTML = `<g class="mm-rb" data-rb="${r.id}" transform="translate(${f1(hx)} ${f1(hy)}) scale(${1 / k})"><title>Kéo để uốn dây</title><circle r="14" fill="transparent"/><circle r="7" fill="#fff" stroke="#2D9CDB" stroke-width="2.5"/></g>`;
}
function selectRel(id) {
  const before = selIds(); if (S.selText) { S.selText = null; drawTextSel(); }
  S.sel = null; S.msel = null; S.mselOwner = null; S.rsel = id;
  repaintNodes(before); renderRels(); xmHandles(); syncUI();
}
function addRel(a, b) {
  const d = S.doc; if (!d || !d.nodes[a] || !d.nodes[b] || a === b) return null;
  const rs = d.rels || (d.rels = []); const dup = rs.find((r) => r.a === a && r.b === b);
  if (dup) { toast("Hai nhánh này đã có dây liên kết rồi"); selectRel(dup.id); return null; }
  pushUndo(); const r = { id: uid("r"), a, b }; rs.push(r); touch(); selectRel(r.id); return r;
}
function deleteRel(id) {
  const rs = S.doc.rels; if (!rs || !relOf(id)) return; pushUndo(); S.doc.rels = rs.filter((r) => r.id !== id);
  if (S.rsel === id) S.rsel = null; renderRels(); touch(); syncUI();
}
/* nhãn của dây */
function startRelEdit(id) {
  const r = relOf(id); if (!r || S.present || !S.rin) return; if (S.editing) stopEdit(true); if (S.tedit) stopTextEdit(true); stopRelEdit(true);
  S.relEdit = { id, orig: r.t || "", snap: snapshot() }; const inp = S.rin; inp.value = r.t || ""; inp.hidden = false; placeRelEdit();
  inp.focus({ preventScroll: true }); inp.select();
}
function placeRelEdit() {
  const re = S.relEdit; if (!re || !S.rin) return; const r = relOf(re.id), g = r && relGeom(r); if (!g) return stopRelEdit(false);
  const v = S.view, inp = S.rin, w = 170; inp.style.width = w + "px"; inp.style.left = v.x + g.m.x * v.k - w / 2 + "px"; inp.style.top = v.y + g.m.y * v.k - 16 + "px";
}
function stopRelEdit(commit) {
  const re = S.relEdit; if (!re) return; S.relEdit = null; const inp = S.rin; const val = inp.value.replace(/\s+/g, " ").trim().slice(0, 80); inp.hidden = true;
  const r = relOf(re.id);
  if (r && commit !== false && val !== re.orig) { pushUndo(re.snap); if (val) r.t = val; else delete r.t; touch(); }
  renderRels(); syncUI(); if (S.cv && isVisible() && document.activeElement !== S.cv && !(document.activeElement && document.activeElement.closest && document.activeElement.closest(".mm-top,.mm-panel"))) S.cv.focus({ preventScroll: true });
}
function relKey(e) {
  if (!S.rsel || S.sel || !relOf(S.rsel)) return false; const k = e.key;
  if (k === "Delete" || k === "Backspace") { e.preventDefault(); deleteRel(S.rsel); return true; }
  if (k === "F2" || k === "Enter") { e.preventDefault(); startRelEdit(S.rsel); return true; }
  return false;
}
function relBBox() {
  const rs = S.doc.rels; if (!rs || !rs.length) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, any = false;
  rs.forEach((r) => { const g = relGeom(r); if (!g) return; any = true; [g.s, g.e, g.m].forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }); });
  return any ? [x0 - 36, y0 - 30, x1 + 36, y1 + 30] : null;
}

/* ---- núm 🔗 ở góc nhánh + chế độ nối dây ---- */
function xmHandles() {
  const g = S.svgLh; if (!g) return; const ids = S.doc ? selIds() : [];
  if (!S.doc || ids.length !== 1 || S.mode !== "select" || S.present || S.editing || S.linkMode || S.tedit || !S.L[ids[0]]) { g.innerHTML = ""; return; }
  const T = S.T || themeColors(), l = S.L[ids[0]], k = S.view.k, id = ids[0];
  g.innerHTML = `<g class="mm-lhandle" data-lh="${id}" transform="translate(${f1(l.x + l.w + 4 / k)} ${f1(l.y - 4 / k)}) scale(${1 / k})"><title>Kéo sang nhánh khác để nối dây liên kết (thả ra nền = tạo ô mới)</title><circle r="13" fill="${T.surface}" stroke="#FF6A3D" stroke-width="2"/><g transform="translate(-8 -8) scale(.667)"><path d="${ICONS.link}" fill="none" stroke="${T.ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}
function linkSrcMark() {
  if (!S.svgOvl) return; const f = S.linkMode && S.linkMode.from; const l = f && S.L[f];
  S.svgOvl.innerHTML = l ? `<rect x="${l.x - 6}" y="${l.y - 6}" width="${l.w + 12}" height="${l.h + 12}" rx="14" fill="none" stroke="#FF6A3D" stroke-width="3.5" stroke-dasharray="7 5"/>` : "";
}
function startLinkMode(from) {
  if (!S.doc || S.present) return; if (S.mode !== "select") setMode("select"); if (S.editing) stopEdit(true);
  S.linkMode = { from: from && S.doc.nodes[from] ? from : null, doc: S.doc.id }; xmSync(); linkSrcMark();
}
function cancelLinkMode() { if (!S.linkMode) return; S.linkMode = null; if (S.svgOvl) S.svgOvl.innerHTML = ""; xmSync(); }
function linkModeDown(e, tg) {
  const nd = tg.closest("[data-id]"); const lm = S.linkMode;
  if (!nd) { cancelLinkMode(); return; }
  const id = nd.dataset.id;
  if (!lm.from) { lm.from = id; xmSync(); linkSrcMark(); }
  else if (id !== lm.from) { const f = lm.from; cancelLinkMode(); addRel(f, id); }
}
function linkPreviewSvg(from, m, tgt) {
  const A = S.L[from]; if (!A) return ""; const k = S.view.k, ca = { x: A.x + A.w / 2, y: A.y + A.h / 2 }; let end = { x: m.x, y: m.y }, h = "";
  if (tgt && S.L[tgt]) { const B = S.L[tgt]; end = { x: B.x + B.w / 2, y: B.y + B.h / 2 }; h = `<rect x="${B.x - 6}" y="${B.y - 6}" width="${B.w + 12}" height="${B.h + 12}" rx="14" fill="none" stroke="#FF6A3D" stroke-width="3.5" stroke-dasharray="7 5"/>`; }
  const s = clipToRect(A, ca, end, 5), e = tgt ? clipToRect(S.L[tgt], end, ca, 6) : end;
  return h + `<path d="M${f1(s.x)} ${f1(s.y)}L${f1(e.x)} ${f1(e.y)}" stroke="#FF6A3D" stroke-width="${f1(2.5 / k)}" stroke-dasharray="${f1(7 / k)} ${f1(5 / k)}" fill="none" stroke-linecap="round"/><circle cx="${f1(e.x)}" cy="${f1(e.y)}" r="${f1(5 / k)}" fill="#FF6A3D"/>`;
}
function xmSync() {
  if (!S.root || !S.cv || !S.doc) return; const lm = !!S.linkMode;
  const b = q('[data-act="link"]'); if (b) b.setAttribute("aria-pressed", String(lm));
  S.cv.classList.toggle("mm-linking", lm);
  const h = q(".mm-linkhint");
  if (h) { h.hidden = !lm; if (lm) h.textContent = S.linkMode.from ? "Bấm vào nhánh đích để nối dây liên kết · Esc để hủy" : "Bấm vào nhánh thứ nhất, rồi nhánh thứ hai để nối dây liên kết · Esc để hủy"; }
  xmHandles();
}
function xmRenderAll() {
  if (!S.svgRels || !S.doc) return;
  if (S.linkMode && S.linkMode.doc !== S.doc.id) { S.linkMode = null; xmSync(); }
  if (S.relEdit && !relOf(S.relEdit.id)) stopRelEdit(false);
  if (S.msel && !msActive()) { S.msel = null; S.mselOwner = null; }
  renderRels(); xmHandles(); placeRelEdit();
}
function xmView() { if (!S.doc || !S.svgRels) return; xmHandles(); drawRelSel(); placeRelEdit(); }

/* ---- con trỏ: các thao tác mới ---- */
let lastBlank = null;
function blankTapIsDouble(e) {
  const now = Date.now(), t = lastBlank;
  if (t && now - t.t < 420 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 24) { lastBlank = null; return true; }
  lastBlank = { t: now, x: e.clientX, y: e.clientY }; return false;
}
function xmBlankTap(e) { if (blankTapIsDouble(e)) { const m = toMap(e.clientX, e.clientY); if (rootHidden()) revealRoot(m.x, m.y); else addFloating(m.x, m.y); } }
function capturePtr(e) { try { S.svg.setPointerCapture(e.pointerId); } catch (x) {} }
/* trả về true nếu đã xử lý pointerdown (không tạo gesture kéo-nhánh/pan thường) */
function xmDown(e, tg) {
  if (S.linkMode) { e.preventDefault(); S.cv.focus({ preventScroll: true }); linkModeDown(e, tg); return true; }
  const lh = tg.closest("[data-lh]");
  if (lh) { e.preventDefault(); S.cv.focus({ preventScroll: true }); S.gesture = { type: "link", from: lh.dataset.lh, pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false }; capturePtr(e); return true; }
  const rb = tg.closest("[data-rb]");
  if (rb) {
    const r = relOf(rb.dataset.rb); if (!r) return true; const geo = relGeom(r); if (!geo) return true; e.preventDefault(); S.cv.focus({ preventScroll: true });
    S.gesture = { type: "rbend", id: r.id, pid: e.pointerId, sx: e.clientX, sy: e.clientY, m0: toMap(e.clientX, e.clientY), o0: geo.o.slice(), moved: false }; capturePtr(e); return true;
  }
  const rl = tg.closest("[data-rid]");
  if (rl) { const id = rl.dataset.rid; selectRel(id); S.cv.focus({ preventScroll: true }); S.gesture = { type: "rtap", id, pid: e.pointerId, sx: e.clientX, sy: e.clientY }; capturePtr(e); return true; }
  return false;
}
function xmMarqueeStart(e, click) {
  const add = e.shiftKey || e.ctrlKey || e.metaKey;
  const baseS = add ? (S.fos ? Array.from(S.fos) : S.fo ? [S.fo] : S.selText ? [S.selText] : []) : [];
  S.gesture = { type: "marquee", pid: e.pointerId, sx: e.clientX, sy: e.clientY, m0: toMap(e.clientX, e.clientY), moved: false, add, base: add ? selIds() : [], baseS, click: click || null, key: null, keyS: null, hadS: false };
  capturePtr(e); S.cv.focus({ preventScroll: true });
}
function xmMove(e, g) {
  if (g.type === "marquee") {
    if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 4) return true; g.moved = true; }
    const m = toMap(e.clientX, e.clientY), k = S.view.k;
    const x0 = Math.min(g.m0.x, m.x), x1 = Math.max(g.m0.x, m.x), y0 = Math.min(g.m0.y, m.y), y1 = Math.max(g.m0.y, m.y);
    S.svgOvl.innerHTML = `<rect class="mm-marq" x="${f1(x0)}" y="${f1(y0)}" width="${f1(x1 - x0)}" height="${f1(y1 - y0)}" rx="${f1(2 / k)}" fill="#FF6A3D" fill-opacity=".16" stroke="#D9441A" stroke-width="${f1(1.5 / k)}" stroke-dasharray="${f1(6 / k)} ${f1(4 / k)}"/>`;
    let ids = Object.keys(S.L).filter((id) => { const l = S.L[id]; return l.x <= x1 && l.x + l.w >= x0 && l.y <= y1 && l.y + l.h >= y0; });
    if (g.add) { const s = new Set(g.base); ids.forEach((i) => s.add(i)); ids = Array.from(s); }
    const key = ids.join(","); if (key !== g.key) { g.key = key; S.gsKeep = true; try { applySel(ids); } finally { S.gsKeep = false; } }
    gsApplyMarquee(g, ids, gsMarquee(g, x0, y0, x1, y1));
    return true;
  }
  if (g.type === "link") {
    if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 5) return true; g.moved = true; S.cv.classList.add("mm-dragmode"); }
    const m = toMap(e.clientX, e.clientY); g.tgt = nodeAt(m.x, m.y, new Set([g.from])); S.svgOvl.innerHTML = linkPreviewSvg(g.from, m, g.tgt); return true;
  }
  if (g.type === "rbend") {
    const r = relOf(g.id); if (!r) return true;
    if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 3) return true; g.moved = true; pushUndo(); }
    const m = toMap(e.clientX, e.clientY); r.o = [Math.round(g.o0[0] + 2 * (m.x - g.m0.x)), Math.round(g.o0[1] + 2 * (m.y - g.m0.y))]; renderRels(); return true;
  }
  return g.type === "rtap";
}
function xmUp(e, g) {
  if (g.type === "marquee") {
    S.svgOvl.innerHTML = "";
    if (!g.moved) {
      if (g.click && g.add) { if (g.click.kind === "node") toggleSelect(g.click.id); else gsToggle(g.click.id); }
      else if (g.lockPick) { foSelect(g.lockPick); if (typeof vdTapPlay === "function") vdTapPlay(g.lockPick); }
      else { if (!g.add) clearSelection(); xmBlankTap(e); }
    } else lastBlank = null;
  } else if (g.type === "link") {
    S.svgOvl.innerHTML = ""; S.cv.classList.remove("mm-dragmode");
    if (!g.moved) { startLinkMode(g.from); return; }
    const m = toMap(e.clientX, e.clientY), t = nodeAt(m.x, m.y, new Set([g.from]));
    if (t) addRel(g.from, t);
    else if (!nodeAt(m.x, m.y) && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) >= 36) addFloating(m.x, m.y, g.from);
  } else if (g.type === "rbend") { if (g.moved) touch(); }
  else if (g.type === "rtap") {
    const now = Date.now();
    if (S.lastTap.id === "r" + g.id && now - S.lastTap.t < 420) { S.lastTap = { id: null, t: 0 }; startRelEdit(g.id); } else S.lastTap = { id: "r" + g.id, t: now };
  }
}
function xmCancel(g) {
  if (g.type === "marquee" || g.type === "link") { S.svgOvl.innerHTML = ""; S.cv.classList.remove("mm-dragmode"); }
  else if (g.type === "rbend" && g.moved) { const r = relOf(g.id); if (r) { r.o = g.o0; S.undo.pop(); renderRels(); syncUI(); } }
}
function xmEscape() {
  const h = q(".mm-help"); if (h && !h.hidden) { toggleHelp(false); return true; }
  if (S.linkMode) { cancelLinkMode(); return true; }
  if (S.rsel) { S.rsel = null; renderRels(); xmHandles(); syncUI(); return true; }
  return false;
}

/* ---- khung trợ giúp (?) ---- */
function toggleHelp(force) {
  const h = q(".mm-help"); if (!h) return; const show = force == null ? h.hidden : !!force; h.hidden = !show;
  const b = q('[data-act="help"].mm-help-btn'); if (b) b.setAttribute("aria-pressed", String(show));
}
const closeHelp = () => toggleHelp(false);
const HELP_HTML = `<div class="mm-help-h"><b>Thao tác chuột &amp; bàn phím</b><button class="mm-btn" data-act="help" aria-label="Đóng hướng dẫn">${ico("close")}</button></div>
<div class="mm-help-b">
<h5>Chuột</h5>
<dl>
<dt>Kéo chuột trái trên nền</dt><dd>Chọn nhiều nhánh bằng khung chọn (giữ Shift / ⌘ / Ctrl để chọn thêm)</dd>
<dt>Ctrl / ⌘ + L (hoặc ổ khóa)</dt><dd>Khóa / mở khóa lớp đối tượng đang chọn: đối tượng đã khóa không bị kéo, đổi cỡ, xoay, xóa hay bôi chọn nhầm — bấm vào để chọn rồi bấm “Mở khóa”. Chuột phải vào chỗ trống để “Mở khóa tất cả”</dd>
<dt>Giữ ⌘ / Ctrl + kéo chuột</dt><dd>Bôi chọn nhiều nhánh và đối tượng (ảnh, khung, video, chữ…) — kể cả khi bắt đầu trên một đối tượng; bấm vào đối tượng để thêm / bớt. Kéo một đối tượng trong nhóm = di chuyển cả nhóm, kéo 8 chấm của khung chung = phóng to / thu nhỏ cả nhóm</dd>
<dt>Bấm chuột phải (không kéo)</dt><dd>Mở menu: sao chép, dán, nhân đôi, lên / xuống 1 lớp, xóa…</dd>
<dt>Giữ chuột phải + kéo</dt><dd>Di chuyển bản đồ (chuột giữa, hoặc giữ Space + kéo cũng được)</dd>
<dt>⌘ / Ctrl + lăn chuột</dt><dd>Phóng to / thu nhỏ tại vị trí con trỏ</dd>
<dt>Lăn chuột</dt><dd>Cuộn bản đồ (Shift + lăn = cuộn ngang)</dd>
<dt>Nhấp đúp vào nền</dt><dd>Tạo ô chủ đề tự do</dd>
<dt>Nhấp đúp vào nhánh</dt><dd>Sửa chữ trong nhánh</dd>
<dt>Kéo núm 🔗 ở góc nhánh</dt><dd>Nối dây liên kết sang nhánh khác (thả ra nền = tạo ô mới)</dd>
<dt>Kéo nhánh</dt><dd>Thả lên nhánh khác để đổi nhánh cha (kéo được cả nhóm đang chọn)</dd>
</dl>
<h5>Bàn phím</h5>
<dl>
<dt>Tab</dt><dd>Thêm nhánh con</dd>
<dt>Enter</dt><dd>Thêm nhánh cùng cấp</dd>
<dt>F2</dt><dd>Sửa chữ nhánh / nhãn dây liên kết</dd>
<dt>Delete</dt><dd>Xóa nhánh hoặc dây liên kết đang chọn</dd>
<dt>Space</dt><dd>Gấp / mở nhánh (giữ Space + kéo = di chuyển bản đồ)</dd>
<dt>← ↑ → ↓</dt><dd>Chuyển vùng chọn giữa các nhánh</dd>
<dt>⌘ / Ctrl + A</dt><dd>Chọn tất cả nhánh</dd>
<dt>⌘ / Ctrl + C, X, V, D</dt><dd>Sao chép / cắt / dán / nhân đôi nhánh hoặc đối tượng đang chọn</dd>
<dt>⌘ / Ctrl + ]  hoặc  [</dt><dd>Đưa đối tượng lên / xuống 1 lớp (thêm Shift = lên trên cùng / xuống dưới cùng)</dd>
<dt>⌘ / Ctrl + Z, Y</dt><dd>Hoàn tác / làm lại</dd>
<dt>⌘ / Ctrl + +, −, 0</dt><dd>Phóng to / thu nhỏ / vừa khung</dd>
<dt>Esc</dt><dd>Bỏ chọn, hủy nối dây</dd>
</dl>
</div>`;
function xmClick(e) {
  const b = e.target.closest && e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "help") { e.stopPropagation(); toggleHelp(); return; }
  if (a === "link") { e.stopPropagation(); closeHelp(); closeMenus(); if (S.linkMode) cancelLinkMode(); else startLinkMode(null); return; }
  closeHelp();
}

function xmindInit() {
  const mk = (cls) => { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", cls); return g; };
  S.svgRels = mk("mm-rels"); S.svgLinks.after(S.svgRels);
  S.svgRsel = mk("mm-rsel"); S.svgLh = mk("mm-lh"); S.svgWorld.appendChild(S.svgRsel); S.svgWorld.appendChild(S.svgLh);
  const inp = document.createElement("input"); inp.className = "mm-rin"; inp.hidden = true; inp.maxLength = 80; inp.autocomplete = "off";
  inp.placeholder = "Nhãn dây liên kết…"; inp.setAttribute("aria-label", "Nhãn dây liên kết"); S.cv.appendChild(inp); S.rin = inp;
  inp.addEventListener("keydown", (e) => {
    e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") { e.preventDefault(); stopRelEdit(true); } else if (e.key === "Escape") { e.preventDefault(); stopRelEdit(false); }
  });
  inp.addEventListener("blur", () => stopRelEdit(true));
  inp.addEventListener("pointerdown", (e) => e.stopPropagation());
  const lb = btnL("link", "link", "Dây liên kết"), del = q('[data-act="delete"]');
  if (del) del.insertAdjacentHTML("afterend", lb); else q(".mm-top").insertAdjacentHTML("beforeend", `<div class="mm-pill">${lb}</div>`);
  q(".mm-zoom").insertAdjacentHTML("beforeend", '<button class="mm-btn mm-help-btn" data-act="help" aria-haspopup="dialog" title="Hướng dẫn thao tác chuột và bàn phím" aria-label="Hướng dẫn thao tác">?</button>');
  const main = q(".mm-main");
  const hp = document.createElement("div"); hp.className = "mm-help"; hp.hidden = true; hp.setAttribute("role", "dialog"); hp.setAttribute("aria-label", "Hướng dẫn thao tác"); hp.innerHTML = HELP_HTML; main.appendChild(hp);
  const hint = document.createElement("div"); hint.className = "mm-linkhint"; hint.hidden = true; hint.setAttribute("role", "status"); main.appendChild(hint);
  S.root.addEventListener("click", xmClick, true);
  // kéo chuột phải rồi thả trên thanh công cụ: vẫn không cho hiện menu chuột phải của trình duyệt
  window.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button === 2 && e.target.closest && e.target.closest(".mm-svg")) S.rbSuppress = Infinity; }, true);
  const rbUp = (e) => { if (e.button === 2 && S.rbSuppress === Infinity) S.rbSuppress = Date.now() + 400; };
  window.addEventListener("pointerup", rbUp, true); window.addEventListener("pointercancel", rbUp, true);
  document.addEventListener("contextmenu", (e) => { if (S.rbSuppress && Date.now() < S.rbSuppress) e.preventDefault(); }, true);
}

/* ===================== Soạn thảo văn bản trực tiếp ===================== */
function startEdit(id, selectAll, fresh) {
  if (!S.doc || !S.doc.nodes[id] || S.present) return;
  if (S.editing) stopEdit(true);
  S.editing = id; S.editOrig = S.doc.nodes[id].t; S.editSnap = snapshot(); S.editFresh = !!fresh;
  if (S.sel !== id) setSel(id);
  const ta = S.ta; ta.value = S.doc.nodes[id].t; ta.hidden = false;
  refresh(); ensureVisible(id); nabSync();
  ta.focus({ preventScroll: true }); if (selectAll) ta.select(); else ta.setSelectionRange(ta.value.length, ta.value.length);
}
function stopEdit(commit) {
  if (!S.editing) return; const id = S.editing; const ta = S.ta; const n = S.doc && S.doc.nodes[id];
  const v = ta.value.replace(/\s+$/, ""); S.editing = null; ta.hidden = true;
  if (n) {
    if (commit) {
      const val = v.trim() ? v : S.editOrig || "Nhánh";
      if (val !== S.editOrig) { n.t = val; if (!S.editFresh) { S.undo.push(S.editSnap); if (S.undo.length > MAXHIST) S.undo.shift(); S.redo = []; } touch(); }
      else { n.t = S.editOrig; if (S.dirty) touch(); }
    } else { n.t = S.editOrig; touch(); }
    refresh();
  }
  syncUI(); if (S.cv && isVisible()) S.cv.focus({ preventScroll: true });
}
function placeEditor() {
  const id = S.editing; if (!id || !S.L[id]) return; const l = S.L[id], v = S.view, ta = S.ta;
  const n = S.doc.nodes[id]; const C = nodeColors(id);
  const wpx = Math.max(l.textW + 30, 90) * v.k; const gx = (l.w - l.groupW) / 2;
  const cx = l.x + gx + l.iconW + l.textW / 2; const top = l.y + l.padY + (l.imgH ? l.imgH + 8 : 0);
  ta.style.width = wpx + "px"; ta.style.left = v.x + cx * v.k - wpx / 2 + "px";
  ta.style.fontSize = l.fs * v.k + "px"; ta.style.lineHeight = l.lineH * v.k + "px"; ta.style.fontWeight = l.wt; ta.style.fontFamily = l.fam; ta.style.fontStyle = l.ital ? "italic" : "normal";
  ta.style.textAlign = l.al === "l" ? "left" : l.al === "r" ? "right" : "center"; ta.style.textDecoration = [l.u ? "underline" : "", l.st ? "line-through" : ""].filter(Boolean).join(" ") || "none";
  ta.style.color = C.tc; ta.style.caretColor = C.tc;
  ta.style.height = "0px"; const hpx = Math.max(ta.scrollHeight, l.textH * v.k);
  ta.style.height = hpx + "px"; ta.style.top = v.y + top * v.k + (l.textH * v.k - hpx) / 2 + "px";
}

/* ===================== Thao tác nhánh ===================== */
function addChild(pid) {
  if (!S.doc || S.present) return; pid = pid || S.sel || S.doc.rootId; const N = S.doc.nodes, P = N[pid]; if (!P) return;
  if (pid === S.doc.rootId && rootHidden()) { const c = viewCenterMap(); return revealRoot(c.x, c.y); } // chưa có chủ đề trung tâm → tạo nó trước
  pushUndo(); const id = newNodeId(); const n = { id, t: "Nhánh mới", ch: [] };
  if (pid === S.doc.rootId) { n.col = nextBranchColor(); n.sd = lighterSide(); }
  N[id] = n; P.ch.push(id); delete P.cl; reindex(); S.sel = id; refresh(); touch(); startEdit(id, true, true);
}
function addSibling(id) {
  if (!S.doc || S.present) return; id = id || S.sel; if (!id || id === S.doc.rootId) return addChild(S.doc.rootId);
  if (isFloatRoot(id)) return addFloatSibling(id); // ô tự do: "cùng cấp" = thêm ô tự do mới bên dưới
  const N = S.doc.nodes, pid = S.P[id], p = N[pid]; pushUndo(); const nid = newNodeId(); const n = { id: nid, t: "Nhánh mới", ch: [] };
  if (pid === S.doc.rootId) { n.col = nextBranchColor(); n.sd = N[id].sd || "r"; }
  N[nid] = n; p.ch.splice(p.ch.indexOf(id) + 1, 0, nid); reindex(); S.sel = nid; refresh(); touch(); startEdit(nid, true, true);
}
async function deleteNode(id) {
  if (!S.doc || S.present) return; if (msActive() && (!id || id === S.sel)) return deleteSelection(); id = id || S.sel; if (!id) return toast("Hãy chọn một nhánh để xóa");
  if (id === S.doc.rootId) {
    if (rootHidden()) return; const cnt0 = countDesc(id);
    if (cnt0 > 0) { const ok0 = await window.TisaUI.confirm({ title: "Xóa chủ đề trung tâm?", message: "Chủ đề trung tâm có " + cnt0 + " nhánh con. Tất cả sẽ bị xóa (có thể hoàn tác). Các ô tự do, nét vẽ và quy trình vẫn giữ nguyên.", okText: "Xóa", danger: true }); if (!ok0) return; }
    if (rootHidden()) return; const N0 = S.doc.nodes; pushUndo(); subtreeIds(id).forEach((x) => { if (x !== id) delete N0[x]; });
    N0[id] = { id, t: "", ch: [], hid: 1 }; reindex(); S.msel = null; S.mselOwner = null; S.sel = null; refresh(); touch(); syncUI(); return;
  }
  const cnt = countDesc(id);
  if (cnt > 0) { const ok = await window.TisaUI.confirm({ title: "Xóa nhánh?", message: "Nhánh này có " + cnt + " nhánh con. Tất cả sẽ bị xóa (có thể hoàn tác).", okText: "Xóa", danger: true }); if (!ok) return; }
  if (!S.doc.nodes[id]) return;
  const N = S.doc.nodes, pid = S.P[id], p = pid ? N[pid] : null; const i = p ? p.ch.indexOf(id) : -1; pushUndo();
  subtreeIds(id).forEach((x) => delete N[x]); if (p) p.ch.splice(i, 1);
  reindex(); S.sel = p ? (p.ch[i] || p.ch[i - 1] || pid) : null; refresh(); touch(); syncUI();
}
function toggleCollapse(id) {
  id = id || S.sel; const n = id && S.doc.nodes[id]; if (!n || !n.ch.length) return;
  pushUndo(); if (n.cl) delete n.cl; else { n.cl = 1; if (S.sel && S.sel !== id && isAncestor(id, S.sel)) S.sel = id; }
  refresh(); touch(); syncUI();
}
function navigate(key) {
  const N = S.doc.nodes, L = S.L; let id = S.sel; if (!id || !L[id]) { setSel(S.doc.rootId); return; }
  const l = L[id], down = isDown(l); const kids = N[id].cl ? [] : N[id].ch.filter((c) => L[c]);
  const cy = l.y + l.h / 2, cx = l.x + l.w / 2;
  if (isDiag(S.doc.layout) && !l.fl) { const g = navGeo(key, id); if (g) { setSel(g); ensureVisible(g); } return; }
  const closest = (arr) => arr.sort((a, b) => Math.abs(L[a].y + L[a].h / 2 - cy) - Math.abs(L[b].y + L[b].h / 2 - cy))[0];
  const sibs = (dir) => { const p = S.P[id]; if (!p) return []; return N[p].ch.filter((c) => L[c] && (p !== S.doc.rootId || down || L[c].dir === l.dir)).sort((a, b) => (down ? L[a].x - L[b].x : L[a].y - L[b].y)); };
  let to = null;
  const step = (arr, d) => { const i = arr.indexOf(id); return arr[i + d]; };
  if (down) {
    if (key === "ArrowDown") to = kids.length ? kids.slice().sort((a, b) => Math.abs(L[a].x - l.x) - Math.abs(L[b].x - l.x))[0] : null;
    else if (key === "ArrowUp") to = S.P[id]; else to = step(sibs(), key === "ArrowRight" ? 1 : -1);
  } else {
    if (key === "ArrowUp" || key === "ArrowDown") to = step(sibs(), key === "ArrowDown" ? 1 : -1);
    else {
      const wantDir = key === "ArrowRight" ? 1 : -1;
      if (id === S.doc.rootId) { const pool = kids.filter((c) => L[c].dir === wantDir); if (pool.length) to = closest(pool.slice()); }
      else if (l.dir === wantDir) { if (kids.length) to = closest(kids.slice()); } else to = S.P[id];
    }
  }
  if (to && L[to]) { setSel(to); ensureVisible(to); }
}

/* ===================== Định dạng ===================== */
function styleSel(fn) { const ids = selIds(); if (!ids.length) return; pushUndo(); ids.forEach((id) => fn(S.doc.nodes[id], id)); refresh(); touch(); syncUI(); }
const setShape = (v) => styleSel((n) => { if (v === "auto" || SHAPES[v] !== 1) delete n.shape; else n.shape = v; });
/* ---- "Khung nhạt" hàng loạt: cấp của từng nhánh (0 = trung tâm, ô tự do = 1, tính cả nhánh đang thu gọn); mỗi thao tác = 1 bước hoàn tác ---- */
function levelMap() {
  const N = S.doc.nodes, m = {}; const w = (id, d) => { if (m[id] != null) return; m[id] = d; N[id].ch.forEach((c) => N[c] && w(c, d + 1)); };
  w(S.doc.rootId, 0); floatRoots().forEach((f) => w(f, 1)); return m;
}
function frameTargets(kind, cur, lv) {
  const N = S.doc.nodes; lv = lv || levelMap(); cur = cur || S.sel; const notFrame = (k) => lv[k] > 0 && N[k].shape !== "frame";
  if (kind === "frame-off") return (cur && N[cur] ? subtreeIds(cur) : Object.keys(N)).filter((k) => N[k] && N[k].shape === "frame");
  if (kind === "frame-sub") return cur && N[cur] ? subtreeIds(cur).slice(1).filter(notFrame) : [];
  if (kind === "frame-lvl") return cur && lv[cur] > 0 ? Object.keys(N).filter((k) => lv[k] === lv[cur] && notFrame(k)) : [];
  if (kind === "frame-deep") return Object.keys(N).filter((k) => lv[k] >= 3 && notFrame(k));
  return [];
}
function frameAction(kind) {
  if (!S.doc || S.present) return; const ids = frameTargets(kind), N = S.doc.nodes, off = kind === "frame-off";
  if (!ids.length) { toast(off ? "Các nhánh này chưa dùng Khung nhạt" : "Các nhánh con đã dùng Khung nhạt rồi"); return; }
  pushUndo(); ids.forEach((k) => { if (off) delete N[k].shape; else N[k].shape = "frame"; });
  refresh(); touch(); syncUI(); toast(off ? "Đã bỏ Khung nhạt ở " + ids.length + " nhánh" : "Đã đặt Khung nhạt cho " + ids.length + " nhánh", "ok");
}
function frameSync(id) { // bật/tắt 4 nút áp dụng hàng loạt + ghi số nhánh sẽ đổi vào tooltip
  const lv = levelMap(), c = lv[id];
  [["frame-sub", "Bật khung nhạt cho nhánh con", "nhánh con của nhánh đang chọn"], ["frame-off", "Tắt khung nhạt nhánh con", ""]].forEach((a) => {
    const b = q('[data-act="' + a[0] + '"]'); if (!b) return; const k = frameTargets(a[0], id, lv).length;
    if (b.textContent !== a[1]) b.textContent = a[1]; b.disabled = !k;
    b.title = a[0] === "frame-off" ? "Tắt Khung nhạt ở " + k + " nhánh (nhánh đang chọn và các nhánh con)" : "Đặt Khung nhạt cho " + k + " " + a[2];
  });
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { frameColors, frameTargets, frameAction, levelMap, nodeColors, bgMix: (a, b, t) => bgMix(a, b, t), bgCR: (a, b) => bgCR(a, b), bgHex, lum });
const setFill = (v) => styleSel((n) => { if (v == null) delete n.fill; else n.fill = v; });
const setFs = (v) => styleSel((n) => { n.fs = v; });
/* định dạng chữ nhánh (font, nghiêng, gạch…) — áp cho mọi nhánh đang chọn; bấm lại để tắt */
function setNodeText(key, v) {
  const ids = selIds(); if (!ids.length) return; const N = S.doc.nodes;
  styleSel((n) => {
    if (key === "ff") { if (v === FONTS[0][0]) delete n.ff; else n.ff = v; }
    else if (key === "i" || key === "u" || key === "st" || key === "dg") { if (ids.every((id) => N[id][key] === 1)) delete n[key]; else n[key] = 1; }
    else if (key === "al") { if (v === "c") delete n.al; else n.al = v; }
    else if (key === "tc") { if (!v) delete n.tc; else if (ntHex(v)) n.tc = v; }
  });
}
const resetNodeText = () => styleSel((n) => { NTXT_KEYS.forEach((k) => { delete n[k]; }); });
const toggleBold = () => { const p = S.sel && S.doc.nodes[S.sel]; if (!p) return; const cur = p.b === 1 || (p.b == null && depthOf(S.sel) <= 1); styleSel((n) => { n.b = cur ? 0 : 1; }); };
const setIcon = (v) => styleSel((n) => { if (!v) delete n.ic; else n.ic = v; });
const setImgSize = (v) => styleSel((n) => { n.isz = v; });
function clearDesc(id, key) { subtreeIds(id).slice(1).forEach((x) => { delete S.doc.nodes[x][key]; }); }
const setBranchColor = (v) => styleSel((n, id) => { n.col = v; clearDesc(id, "col"); });
const setLine = (v) => styleSel((n, id) => { n.ln = v; clearDesc(id, "ln"); });
function setLayout(v) {
  if (!LAYOUTS.some((x) => x[0] === v) || v === S.doc.layout) return;
  pushUndo(); S.doc.layout = v; if (v === "radial") { const N = S.doc.nodes, rk = N[S.doc.rootId].ch; if (rk.length > 1 && !rk.some((c) => N[c].sd === "l")) balanceSides(S.doc); }
  refresh(); fitView(true); touch(); syncUI();
}
function setLook(v) {
  const on = v === "tidy"; if (on === (S.doc.look === "tidy")) return;
  pushUndo(); if (on) S.doc.look = "tidy"; else delete S.doc.look;
  refresh(); touch(); syncUI(); toast(on ? "Kiểu Đồng đều: mọi nhánh có nền, cùng cấp rộng bằng nhau" : "Kiểu Cổ điển: chữ có gạch chân ở các nhánh nhỏ", "ok");
}
function setMapLine(v) { pushUndo(); S.doc.ln = v; Object.values(S.doc.nodes).forEach((n) => { delete n.ln; }); refresh(); touch(); syncUI(); }

/* ===================== Vẽ tay ===================== */
function ptSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = clamp(t, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function strokeHit(s, x, y, r) {
  if (s.k === "img" || s.k === "vid" || s.k === "pn" || s.k === "pc") return false; // ảnh/video/hình quy trình tự do: tẩy không xóa (p7i.js)
  if (s.k === "text") { const b = textBox(s); return x >= b.x - r && x <= b.x + b.w + r && y >= b.y - r && y <= b.y + b.h + r; }
  if (s.r && isFinite(s.r) && foRotOK(s)) { const q = foUnrot(s, x, y); x = q[0]; y = q[1]; }
  const p = s.p; r += (s.k === "hl" ? s.w * 1.6 : s.w / 2);
  const polyHit = (arr, close) => { for (let i = 0; i < arr.length - (close ? 0 : 1); i++) { const a = arr[i], b = arr[(i + 1) % arr.length]; if (ptSeg(x, y, a[0], a[1], b[0], b[1]) <= r) return true; } return arr.length === 1 && Math.hypot(x - arr[0][0], y - arr[0][1]) <= r; };
  if (s.k === "pen" || s.k === "hl") return polyHit(p, false);
  const A = p[0], B = p[p.length - 1];
  if (s.k === "line" || s.k === "arrow") return ptSeg(x, y, A[0], A[1], B[0], B[1]) <= r;
  if (s.k.indexOf("sh-") === 0) return shHit(s, x, y, r);
  if (s.k === "rect") return polyHit([A, [B[0], A[1]], B, [A[0], B[1]]], true);
  if (s.k === "ell") { const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2, rx = Math.abs(B[0] - A[0]) / 2, ry = Math.abs(B[1] - A[1]) / 2; const pts = []; for (let i = 0; i < 48; i++) pts.push([cx + rx * Math.cos(i / 48 * 6.2832), cy + ry * Math.sin(i / 48 * 6.2832)]); return polyHit(pts, true); }
  return false;
}
function startDraw(e) {
  const m = toMap(e.clientX, e.clientY);
  const g = S.gesture = { type: "draw", pid: e.pointerId, tool: S.tool, pts: [[m.x, m.y]], erased: false };
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {}
  if (g.tool === "eraser") eraseAt(m.x, m.y, g); else previewDraw(g);
}
function moveDraw(e) {
  const g = S.gesture; const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || []; const list = evs.length ? evs : [e];
  list.forEach((ev) => {
    const m = toMap(ev.clientX, ev.clientY);
    if (g.tool === "eraser") eraseAt(m.x, m.y, g);
    else if (g.tool === "pen" || g.tool === "hl") { const l = g.pts[g.pts.length - 1]; if (Math.hypot(m.x - l[0], m.y - l[1]) * S.view.k >= 1.2) g.pts.push([m.x, m.y]); }
    else g.pts = [g.pts[0], shCons(g, m, ev)];
  });
  previewDraw(g);
}
const tempStroke = (g) => ({ k: g.tool, c: S.penColor, w: PEN_W[S.penW], f: shF(g.tool), p: g.pts.map((p) => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]) });
function previewDraw(g) { S.svgLive.innerHTML = g.tool === "eraser" ? "" : strokeSvg(tempStroke(g)); }
function eraseAt(x, y, g) {
  const r = 9 / S.view.k; const st = S.doc.strokes; let hit = false;
  for (let i = st.length - 1; i >= 0; i--) if (!st[i].lk && strokeHit(st[i], x, y, r)) { if (!g.erased) { pushUndo(); g.erased = true; } st.splice(i, 1); hit = true; }
  if (hit) { S.svgStrokes.innerHTML = strokesSvg(); touch(); }
}
function rdp(pts, eps) {
  if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = ptSeg(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (d > md) { md = d; mi = i; } }
    if (md > eps && mi > 0) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function finishDraw(g) {
  S.svgLive.innerHTML = "";
  if (g.tool === "eraser") { if (g.erased) refresh(); return; }
  let pts = g.pts;
  if (g.tool !== "pen" && g.tool !== "hl") { if (pts.length < 2 || Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) * S.view.k < 4) { pts = shTap(g); if (!pts) return; } } // shTap (p7sh.js): chạm một lần với biểu tượng → đặt cỡ mặc định
  else pts = rdp(pts, 0.7 / Math.max(S.view.k, 0.5));
  pts = pts.map((p) => [Math.round(p[0]), Math.round(p[1])]);
  pushUndo(); const ns = { id: uid("s"), k: g.tool, c: S.penColor, w: PEN_W[S.penW], p: pts }; if (shF(g.tool)) ns.f = 1; S.doc.strokes.push(ns);
  refresh(); touch();
}
async function clearStrokes() {
  const nS = S.doc.strokes.filter((s) => s.k !== "img" && s.k !== "vid" && s.k !== "pn" && s.k !== "pc" && !s.lk).length; if (!nS) return toast("Chưa có nét vẽ nào");
  const ok = await window.TisaUI.confirm({ title: "Xóa toàn bộ nét vẽ?", message: "Có " + nS + " nét vẽ sẽ bị xóa (có thể hoàn tác). Ảnh tự do được giữ lại.", okText: "Xóa nét vẽ", danger: true });
  if (!ok) return; pushUndo(); S.doc.strokes = S.doc.strokes.filter((s) => s.k === "img" || s.k === "vid" || s.k === "pn" || s.k === "pc" || s.lk); S.fo = null; refresh(); touch();
}
function setMode(m) {
  if (m === S.mode) return; if (S.editing) stopEdit(true); stopTextEdit(true); S.mode = m; syncUI();
  S.cv.classList.toggle("mm-drawing", m === "draw");
}

/* ===================== Bàn phím ===================== */
function onKey(e) {
  if (!isVisible()) return;
  if (e.isComposing || e.keyCode === 229) return;
  if (S.galleryOpen) { if (e.key === "Escape") closeGallery(); return; }
  if (document.querySelector(".dlg-back")) return;
  if (S.olOn && olGlobalKey(e)) return; // đang xem Outline (p7o.js): phím tắt của canvas không áp dụng
  const tag = (e.target.tagName || "").toLowerCase();
  const field = tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable;
  const inter = field || tag === "button";
  const mod = e.ctrlKey || e.metaKey; const k = e.key;
  if (S.present) { presentKey(e); return; }
  if (S.embed) { embedKey(e); return; } // khung nhúng chỉ-xem (p7em.js): không có phím sửa
  // Space: giữ để kéo (pan) ở mọi chế độ — trừ khi đang gõ trong ô nhập
  if ((k === " " || e.code === "Space") && !field && !mod) {
    e.preventDefault();
    if (!S.space && !e.repeat) { S.space = true; S.spaceMoved = false; S.cv.classList.add("mm-spacepan"); }
    return;
  }
  if (mod && !field) {
    const kl = k.toLowerCase();
    if (kl === "z") { e.preventDefault(); e.shiftKey ? doRedo() : doUndo(); return; }
    if (kl === "y") { e.preventDefault(); doRedo(); return; }
    if (kl === "a") { e.preventDefault(); if (S.mode === "select") selectAllNodes(); return; }
    if (cmKeys(e)) return; // sao chép / cắt / nhân đôi / lên-xuống lớp (p7cm.js)
    if (k === "+" || k === "=") { e.preventDefault(); setZoom(S.view.k * 1.2); return; }
    if (k === "-" || k === "_") { e.preventDefault(); setZoom(S.view.k / 1.2); return; }
    if (k === "0") { e.preventDefault(); fitView(true, null, true); return; }
    return;
  }
  if (S.tedit && k === "Escape") { e.preventDefault(); stopTextEdit(true); return; }
  if (!field && S.selText && !S.tedit) {
    if (k === "Delete" || k === "Backspace") { e.preventDefault(); deleteText(S.selText); return; }
    if (k === "F2" || k === "Enter") { e.preventDefault(); const t = getText(S.selText); if (t) startTextEdit(t, false); return; }
    if (k === "Escape") { e.preventDefault(); selectText(null); return; }
  }
  if (flKey(e, field)) return; // Quy trình: Esc hủy chọn hình, Enter/F2 sửa chữ (p7fl.js)
  if (S.fos && !field && gsKey(e)) return; // nhóm đối tượng đang chọn (p7gs.js)
  if (S.fo && !field && foKey(e)) return; // ảnh/hình tự do đang chọn (p7i.js)
  if (k === "Escape") { if (closeMenus()) return; if (field) return; if (xmEscape()) return; if (S.mode === "draw") setMode("select"); else if (S.sel) { setSel(null); } return; }
  if (inter) return;
  if (S.mode === "draw") { return; }
  if (relKey(e)) return;
  if (k === "Tab") { e.preventDefault(); if (e.shiftKey) { const p = S.sel && S.P[S.sel]; if (p) setSel(p); } else addChild(S.sel || S.doc.rootId); return; }
  if (k === "Enter") { e.preventDefault(); if (S.sel) addSibling(S.sel); return; }
  if (k === "Delete" || k === "Backspace") { e.preventDefault(); deleteNode(S.sel); return; }
  if (k === "F2") { e.preventDefault(); if (S.sel) startEdit(S.sel, false); return; }
  if (k.startsWith("Arrow")) { e.preventDefault(); navigate(k); return; }
  if (k === "+" || k === "=") { setZoom(S.view.k * 1.2); return; }
  if (k === "-") { setZoom(S.view.k / 1.2); return; }
}
function onKeyUp(e) {
  if ((e.key === " " || e.code === "Space") && S.space) {
    const tag = (e.target.tagName || "").toLowerCase();
    if (tag === "button") e.preventDefault(); // tránh kích hoạt nút đang focus khi thả Space
    S.space = false; S.cv && S.cv.classList.remove("mm-spacepan");
    if (!S.spaceMoved && S.sel && isVisible() && !S.present && S.mode === "select" && !S.gesture) toggleCollapse(S.sel);
  }
}

/* ===================== Công cụ Chữ (trong lớp nét vẽ) ===================== */
const getText = (id) => S.doc && S.doc.strokes.find((s) => s.id === id && s.k === "text");
const curTextTarget = () => (S.tedit ? S.tedit.obj : S.selText ? getText(S.selText) : null);
function ensureTextFont(o) {
  if (!document.fonts || !document.fonts.load) return;
  const m = textMeta(o);
  try { document.fonts.load(m.font, (o.t || "Aàáạăâđêôơư").slice(0, 20)).then(() => { wcache.clear(); if (S.doc) refreshSoon(); }, () => {}); } catch (e) {}
}
function drawTextSel() {
  const g = S.svgTsel; if (!g) return;
  const s = S.selText && getText(S.selText);
  if (!s || (S.tedit && S.tedit.id === s.id)) { g.innerHTML = ""; return; }
  const b = textBox(s), k = S.view.k, h = 6 / k, sw = 1.6 / k, c = bgAccent("#2D9CDB");
  g.innerHTML = `<rect x="${b.x - 3 / k}" y="${b.y - 3 / k}" width="${b.w + 6 / k}" height="${b.h + 6 / k}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-dasharray="${5 / k} ${3 / k}"/>` +
    `<rect x="${b.x + b.w - h + 3 / k}" y="${b.y + b.h - h + 3 / k}" width="${h * 2}" height="${h * 2}" rx="${2 / k}" fill="#fff" stroke="${c}" stroke-width="${sw * 1.4}"/>`;
}
function selectText(id) {
  S.selText = id || null; if (id && S.sel) setSel(null); if (id && S.fos) gsClear();
  if (id && S.fo) foSelect(null);
  drawTextSel(); syncUI();
}
function textAt(mx, my) {
  const st = S.doc.strokes, sl = 4 / S.view.k;
  for (let i = st.length - 1; i >= 0; i--) {
    const s = st[i]; if (s.k !== "text") continue; const b = textBox(s);
    if (mx >= b.x - sl && mx <= b.x + b.w + sl && my >= b.y - sl && my <= b.y + b.h + sl) return s;
  }
  return null;
}
function textDown(e) {
  const m = toMap(e.clientX, e.clientY); const cur = S.selText && getText(S.selText);
  if (cur) {
    const b = textBox(cur), hr = 12 / S.view.k;
    if (Math.abs(m.x - (b.x + b.w)) <= hr && Math.abs(m.y - (b.y + b.h)) <= hr) {
      S.gesture = { type: "tresize", pid: e.pointerId, id: cur.id, w0: b.w, fs0: cur.fs || 28, moved: false };
      try { S.svg.setPointerCapture(e.pointerId); } catch (x) {} return true;
    }
  }
  const hit = textAt(m.x, m.y); if (!hit) return false;
  e.preventDefault(); selectText(hit.id); S.cv.focus({ preventScroll: true });
  S.gesture = { type: "tmove", pid: e.pointerId, id: hit.id, sx: e.clientX, sy: e.clientY, ox: hit.x, oy: hit.y, moved: false };
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {}
  return true;
}
function newTextAt(x, y) {
  const o = Object.assign({ id: uid("t"), k: "text", t: "" }, S.textDef);
  const m = textMeta(Object.assign({}, o, { t: " " }));
  o.x = Math.round(x - m.pad); o.y = Math.round(y - m.lh / 2 - m.pad);
  startTextEdit(o, true);
}
function startTextEdit(obj, isNew) {
  if (S.editing) stopEdit(true); if (S.tedit) stopTextEdit(true);
  S.tedit = { id: obj.id, obj, isNew: !!isNew, snap: isNew ? null : snapshot(), orig: isNew ? "" : obj.t };
  if (!isNew) S.selText = obj.id;
  const ta = S.tta; ta.value = obj.t; ta.hidden = false;
  S.svgStrokes.innerHTML = strokesSvg(); drawTextSel(); syncUI(); placeTextEditor();
  ensureTextFont(obj);
  try { ta.focus({ preventScroll: true }); } catch (e) {}
  setTimeout(() => { if (S.tedit && S.tedit.obj === obj) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 0);
}
function stopTextEdit(commit) {
  const te = S.tedit; if (!te) return; S.tedit = null; const ta = S.tta, o = te.obj; const v = ta.value.replace(/\s+$/, ""); ta.hidden = true;
  if (te.isNew) { if (commit !== false && v.trim()) { o.t = v; pushUndo(); S.doc.strokes.push(o); S.selText = o.id; touch(); } else S.selText = null; }
  else if (commit === false) { o.t = te.orig; touch(); }
  else if (!v.trim()) { o.t = te.orig; pushUndo(te.snap); S.doc.strokes = S.doc.strokes.filter((s) => s !== o); S.selText = null; touch(); }
  else if (v !== te.orig) { o.t = v; pushUndo(te.snap); touch(); }
  refresh(); syncUI(); if (S.cv && isVisible() && !document.activeElement.closest?.(".mm-tbar")) S.cv.focus({ preventScroll: true });
}
function placeTextEditor() {
  const te = S.tedit; if (!te) return; const o = te.obj, ta = S.tta, k = S.view.k;
  const m = textMeta(Object.assign({}, o, { t: ta.value || " " })); const slack = (o.al === "c" || o.al === "r") ? 6 : m.fs * 0.6;
  ta.style.left = S.view.x + o.x * k + "px"; ta.style.top = S.view.y + o.y * k + "px";
  ta.style.width = (m.w + slack) * k + "px"; ta.style.height = m.h * k + "px";
  ta.style.fontFamily = m.css; ta.style.fontSize = m.fs * k + "px"; ta.style.lineHeight = m.lh * k + "px";
  ta.style.fontWeight = o.b ? 700 : 400; ta.style.fontStyle = o.i ? "italic" : "normal"; ta.style.textDecoration = o.u ? "underline" : "none";
  ta.style.textAlign = o.al === "c" ? "center" : o.al === "r" ? "right" : "left";
  const col = bgTextCol(o) || (S.T && S.T.ink) || "#17150F"; ta.style.color = col; ta.style.caretColor = col;
  ta.style.background = o.bg || "transparent"; ta.style.padding = m.pad * k + "px";
  ta.style.boxShadow = o.bd ? `inset 0 0 0 ${Math.max(1.5, m.fs / 16) * k}px ${col}` : "none";
}
function deleteText(id) {
  if (!getText(id)) return; pushUndo(); S.doc.strokes = S.doc.strokes.filter((s) => s.id !== id); if (S.selText === id) S.selText = null; refresh(); touch(); syncUI();
}
function coalescedUndo(key) {
  const now = Date.now(); if (S.fmtKey === key && now - S.fmtT < 900 && S.undo.length) { S.fmtT = now; return; }
  pushUndo(); S.fmtKey = key; S.fmtT = now;
}
function applyText(patch, key) {
  const t = curTextTarget(); const pending = S.tedit && S.tedit.isNew;
  if (t) {
    if (!pending) coalescedUndo(key || Object.keys(patch).join());
    Object.assign(t, patch);
    if (patch.ff || "b" in patch || "i" in patch || patch.fs) ensureTextFont(t);
    if (!pending) { refresh(); touch(); }
  }
  Object.assign(S.textDef, patch);
  if (S.tedit) { placeTextEditor(); setTimeout(() => S.tedit && S.tta.focus({ preventScroll: true }), 0); }
  drawTextSel(); syncTextBar();
}
function syncTextBar() {
  const bar = q(".mm-tbar"); if (!bar) return; const t = curTextTarget() || S.textDef;
  const sel = q(".mm-tfont"); if (sel) { sel.value = t.ff || FONTS[0][0]; sel.style.fontFamily = fontCss(sel.value); }
  const fi = q(".mm-tfs"); if (fi && document.activeElement !== fi) fi.value = Math.round(t.fs || 28);
  const lh = q(".mm-tlh"); if (lh) lh.value = String(t.lh || 1.2);
  const P = (sel2, fn) => qa(sel2).forEach((b) => b.setAttribute("aria-pressed", String(!!fn(b.dataset.v))));
  P('[data-act="tb"]', () => t.b); P('[data-act="ti"]', () => t.i); P('[data-act="tu"]', () => t.u); P('[data-act="tbd"]', () => t.bd);
  P('[data-act="tal"]', (v) => v === (t.al || "l")); P('[data-act="tcolor"]', (v) => (v || null) === (t.c || null)); P('[data-act="tbg"]', (v) => (v || null) === (t.bg || null));
  const cc = q(".mm-tcol"); if (cc && /^#[0-9a-f]{6}$/i.test(t.c || "")) cc.value = t.c; const bc = q(".mm-tbgc"); if (bc && /^#[0-9a-f]{6}$/i.test(t.bg || "")) bc.value = t.bg;
  q('[data-act="tdel"]').hidden = !S.selText;
}
function bindTextBar() {
  const bar = q(".mm-tbar");
  bar.addEventListener("mousedown", (e) => { if (!e.target.closest("select,input")) e.preventDefault(); });
  bar.addEventListener("pointerdown", (e) => e.stopPropagation());
  q(".mm-tfont").addEventListener("change", (e) => applyText({ ff: e.target.value }, "ff"));
  const fi = q(".mm-tfs");
  fi.addEventListener("input", () => { const v = parseInt(fi.value, 10); if (v >= 12 && v <= 300) applyText({ fs: v }, "fs"); });
  fi.addEventListener("change", () => { const v = clamp(parseInt(fi.value, 10) || 28, 12, 300); applyText({ fs: v }, "fs"); fi.value = v; });
  fi.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { fi.blur(); } });
  q(".mm-tlh").addEventListener("change", (e) => applyText({ lh: parseFloat(e.target.value) }, "lh"));
  q(".mm-tcol").addEventListener("input", (e) => applyText({ c: e.target.value }, "c"));
  q(".mm-tbgc").addEventListener("input", (e) => applyText({ bg: e.target.value }, "bg"));
}
function textAction(a, v) {
  const t = curTextTarget() || S.textDef; const fs = t.fs || 28;
  switch (a) {
    case "tfs-": applyText({ fs: clamp(fs - (fs <= 60 ? 2 : fs <= 120 ? 5 : 10), 12, 300) }, "fs"); break;
    case "tfs+": applyText({ fs: clamp(fs + (fs < 60 ? 2 : fs < 120 ? 5 : 10), 12, 300) }, "fs"); break;
    case "tfsz": applyText({ fs: +v }, "fs"); break;
    case "tb": applyText({ b: t.b ? 0 : 1 }, "b"); break;
    case "ti": applyText({ i: t.i ? 0 : 1 }, "i"); break;
    case "tu": applyText({ u: t.u ? 0 : 1 }, "u"); break;
    case "tbd": applyText({ bd: t.bd ? 0 : 1 }, "bd"); break;
    case "tal": applyText({ al: v }, "al"); break;
    case "tcolor": applyText({ c: v || null }, "c"); break;
    case "tbg": applyText({ bg: v || null }, "bg"); break;
    case "tdel": if (S.tedit) { const o = S.tedit.obj; if (S.tedit.isNew) stopTextEdit(false); else { S.tedit = null; S.tta.hidden = true; deleteText(o.id); } } else if (S.selText) deleteText(S.selText); break;
  }
}

/* ===================== Giao diện ===================== */
const btn = (act, icon, label, extra) => `<button class="mm-btn" data-act="${act}" title="${label}" aria-label="${label}"${extra || ""}>${ico(icon)}</button>`;
const btnL = (act, icon, label, extra) => `<button class="mm-btn mm-btn-l" data-act="${act}" title="${label}" aria-label="${label}"${extra || ""}>${ico(icon)}<span class="mm-lbl">${label}</span></button>`;
const swatch = (act, v) => v == null
  ? `<button class="mm-swatch mm-sw-auto" data-act="${act}" data-v="" aria-label="Tự động" title="Tự động">A</button>`
  : `<button class="mm-swatch" data-act="${act}" data-v="${v}" style="background:${v}" aria-label="Màu ${v}" title="${v}"></button>`;

function buildUI() {
  S.root.classList.add("mm-root");
  S.root.innerHTML = `
  <div class="mm-app">
    <aside class="mm-side" aria-label="Danh sách sơ đồ">
      <div class="mm-side-h"><b>Sơ đồ của bạn</b><button class="mm-btn" data-act="side-toggle" title="Thu gọn" aria-label="Thu gọn danh sách">${ico("close")}</button></div>
      <button class="mm-new" data-act="new">${ico("plus", 2.4)} Sơ đồ mới</button>
      <input class="mm-search" type="search" placeholder="Tìm sơ đồ…" aria-label="Tìm sơ đồ" autocomplete="off">
      <div class="mm-list" role="list"></div>
    </aside>
    <div class="mm-backdrop" data-act="side-toggle"></div>
    <div class="mm-main">
      <div class="mm-cv" tabindex="0" aria-label="Khung vẽ sơ đồ tư duy">
        <svg class="mm-svg" xmlns="http://www.w3.org/2000/svg"><g class="mm-world"><g class="mm-links"></g><g class="mm-nodes"></g><g class="mm-strokes"></g><g class="mm-tsel"></g><g class="mm-live"></g><g class="mm-ovl"></g></g></svg>
        <textarea class="mm-ta" hidden rows="1" spellcheck="false" aria-label="Nội dung nhánh"></textarea>
        <textarea class="mm-tta" hidden rows="1" wrap="off" spellcheck="false" aria-label="Nội dung ô chữ"></textarea>
        <div class="mm-dropmsg">Thả hình vào đây để chèn vào nhánh</div>
      </div>
      <div class="mm-top" role="toolbar" aria-label="Thanh công cụ">
        <div class="mm-pill mm-pill-title">
          <button class="mm-btn mm-side-btn" data-act="side-toggle" title="Danh sách sơ đồ" aria-label="Danh sách sơ đồ">${ico("menu")}</button>
          <button class="mm-title" data-act="rename" title="Bấm để đổi tên sơ đồ">Sơ đồ</button>
          <input class="mm-title-in" hidden maxlength="120" aria-label="Tên sơ đồ">
        </div>
        <div class="mm-pill">${btn("undo", "undo", "Hoàn tác (Ctrl+Z)")}${btn("redo", "redo", "Làm lại (Ctrl+Y)")}</div>
        <div class="mm-pill">${btnL("child", "child", "Nhánh con")}${btnL("sibling", "sib", "Cùng cấp")}${btnL("delete", "trash", "Xóa")}</div>
        <div class="mm-pill">${btnL("look", "rows", "Đồng đều", ' aria-pressed="false"')}<label class="mm-selwrap" title="Kiểu bố cục"><span class="mm-sr">Bố cục</span><select class="mm-layout" aria-label="Kiểu bố cục">${LAYOUTS.map((l) => `<option value="${l[0]}">${l[1]}</option>`).join("")}</select></label></div>
        <div class="mm-pill">${btnL("mode-select", "cursor", "Chọn")}${btnL("mode-draw", "pen", "Vẽ tay")}${btnL("video", "video", "Video")}${btnL("sqlist", "seq", "Quy trình ảnh", ' aria-haspopup="dialog"')}${btn("panel-toggle", "style", "Định dạng nhánh")}</div>
        ${rcOK() ? `<div class="mm-pill">${btnL("rec", "mic", "Ghi âm", ' aria-pressed="false" aria-haspopup="dialog"')}</div>` : ""}
        <div class="mm-pill">
          <button class="mm-btn mm-btn-l" data-act="export-menu" aria-haspopup="menu" title="Xuất file" aria-label="Xuất file">${ico("download")}<span class="mm-lbl">Xuất</span>${ico("chev")}</button>
          ${btnL("present", "present", "Trình chiếu")}
        </div>
      </div>
      <div class="mm-draw" role="toolbar" aria-label="Công cụ vẽ tay" hidden>
        <div class="mm-pill">
          ${btn("tool", "pen", "Bút", ' data-v="pen"')}${btn("tool", "hl", "Bút dạ quang", ' data-v="hl"')}${btn("tool", "eraser", "Tẩy (xóa cả nét)", ' data-v="eraser"')}${btn("tool", "text", "Chữ (bấm vào khung để gõ)", ' data-v="text"')}
          <span class="mm-sep"></span>
          ${btn("tool", "rect", "Hình chữ nhật", ' data-v="rect"')}${btn("tool", "ell", "Hình elip", ' data-v="ell"')}${btn("tool", "arrow", "Mũi tên", ' data-v="arrow"')}${btn("tool", "line", "Đường thẳng", ' data-v="line"')}
        </div>
        <div class="mm-pill">${PEN_COLORS.map((c) => `<button class="mm-swatch" data-act="pencolor" data-v="${c}" style="background:${c}" aria-label="Màu bút ${c}"></button>`).join("")}</div>
        <div class="mm-pill">${PEN_W.map((w, i) => `<button class="mm-btn mm-wbtn" data-act="penw" data-v="${i}" title="Nét ${["mảnh", "vừa", "dày"][i]}" aria-label="Nét ${["mảnh", "vừa", "dày"][i]}"><i style="width:${w + 4}px;height:${w + 4}px"></i></button>`).join("")}</div>
        <div class="mm-pill">${btnL("clear-strokes", "clear", "Xóa nét vẽ")}</div>
      </div>
      <div class="mm-tbar" hidden role="toolbar" aria-label="Định dạng chữ">
        <div class="mm-pill"><select class="mm-tfont" aria-label="Font chữ">${FONTS.map((f) => `<option value="${f[0]}" style="font-family:${f[1].replace(/"/g, "'")}">${f[0]}</option>`).join("")}</select></div>
        <div class="mm-pill">
          <button class="mm-btn mm-tsm" data-act="tfs-" aria-label="Giảm cỡ chữ" title="Giảm cỡ chữ">−</button><input class="mm-tfs" type="number" min="12" max="300" step="1" inputmode="numeric" aria-label="Cỡ chữ"><button class="mm-btn mm-tsm" data-act="tfs+" aria-label="Tăng cỡ chữ" title="Tăng cỡ chữ">+</button>
          <span class="mm-sep"></span>${[["S", 20], ["M", 28], ["L", 48], ["XL", 80]].map((x) => `<button class="mm-btn mm-tsm" data-act="tfsz" data-v="${x[1]}" title="Cỡ ${x[1]}" aria-label="Cỡ ${x[0]}">${x[0]}</button>`).join("")}
        </div>
        <div class="mm-pill">
          <button class="mm-btn mm-tsm" data-act="tb" aria-label="In đậm" title="In đậm" style="font-weight:800">B</button><button class="mm-btn mm-tsm" data-act="ti" aria-label="In nghiêng" title="In nghiêng" style="font-style:italic;font-family:serif">I</button><button class="mm-btn mm-tsm" data-act="tu" aria-label="Gạch chân" title="Gạch chân" style="text-decoration:underline">U</button>
          <span class="mm-sep"></span>
          <button class="mm-btn" data-act="tal" data-v="l" aria-label="Căn trái" title="Căn trái"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h14"/></svg></button><button class="mm-btn" data-act="tal" data-v="c" aria-label="Căn giữa" title="Căn giữa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M5 18h14"/></svg></button><button class="mm-btn" data-act="tal" data-v="r" aria-label="Căn phải" title="Căn phải"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M10 12h10M6 18h14"/></svg></button>
          <select class="mm-tlh" aria-label="Giãn dòng" title="Giãn dòng"><option value="1">Dòng 1.0</option><option value="1.2">Dòng 1.2</option><option value="1.5">Dòng 1.5</option><option value="2">Dòng 2.0</option></select>
        </div>
        <div class="mm-pill"><span class="mm-tlab">Màu chữ</span>${TEXT_COLORS.map((c) => (c == null ? '<button class="mm-swatch mm-sw-auto" data-act="tcolor" data-v="" aria-label="Màu chữ tự động" title="Tự động theo giao diện">A</button>' : `<button class="mm-swatch" data-act="tcolor" data-v="${c}" style="background:${c}" aria-label="Màu chữ ${c}"></button>`)).join("")}<input type="color" class="mm-tcol" value="#17150f" aria-label="Chọn màu chữ tùy ý" title="Màu tùy ý"></div>
        <div class="mm-pill"><span class="mm-tlab">Nền</span>${TEXT_BGS.map((c) => (c == null ? '<button class="mm-swatch mm-sw-auto" data-act="tbg" data-v="" aria-label="Không nền" title="Không nền">×</button>' : `<button class="mm-swatch" data-act="tbg" data-v="${c}" style="background:${c}" aria-label="Nền ${c}"></button>`)).join("")}<input type="color" class="mm-tbgc" value="#ffe08a" aria-label="Chọn màu nền tùy ý" title="Màu nền tùy ý">
          <button class="mm-btn mm-tsm" data-act="tbd" aria-label="Viền ô chữ" title="Viền ô chữ"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="6" width="16" height="12" rx="2"/></svg></button></div>
        <div class="mm-pill"><button class="mm-btn mm-btn-l" data-act="tdel" aria-label="Xóa ô chữ" title="Xóa ô chữ (Delete)">${ico("trash")}<span class="mm-lbl">Xóa chữ</span></button></div>
      </div>
      <div class="mm-panel" hidden role="region" aria-label="Định dạng nhánh">
        <div class="mm-ph"><b>Định dạng nhánh</b><button class="mm-btn" data-act="panel-close" title="Đóng" aria-label="Đóng bảng định dạng">${ico("close")}</button></div>
        <div class="mm-pb">
          <section><h4>Hình dạng</h4><div class="mm-seg mm-seg-shape">
            <button data-act="shape" data-v="pill">Bo tròn</button><button data-act="shape" data-v="rect">Chữ nhật</button><button data-act="shape" data-v="line">Gạch chân</button><button data-act="shape" data-v="frame" class="mm-shape-frame" title="Khung viền kín màu nhạt hơn màu nhánh">Khung nhạt</button></div>
            <div class="mm-fgrid" role="group" aria-label="Áp dụng Khung nhạt hàng loạt">
              <button class="mm-btn2" data-act="frame-sub">Bật khung nhạt cho nhánh con</button><button class="mm-btn2" data-act="frame-off">Tắt khung nhạt nhánh con</button></div>
            <small class="mm-hint">Chọn một nhánh, rồi bấm để bật hoặc tắt “Khung nhạt” cho tất cả nhánh con của nó (1 bước hoàn tác).</small></section>
          <section><h4>Màu nền</h4>
            <div class="mm-fillrow"><button class="mm-btn2" data-act="fill" data-v="" title="Màu nền theo giao diện (mặc định)">Tự động</button><button class="mm-btn2 mm-fill-none" data-act="fill" data-v="none" title="Không tô màu nền — chỉ còn chữ">${CP_NONE_ICO} Tắt màu nền</button></div>
            <div class="mm-sw">${FILLS.filter((c) => c != null).map((c) => swatch("fill", c)).join("")}${cpBtn("cp-fill", "Bảng màu tự kéo — chọn màu nền bất kỳ")}</div></section>
          <section data-sec="col"><h4>Màu nhánh <small>(áp dụng cho cả nhánh con)</small></h4><div class="mm-sw">${BR.map((c) => swatch("bcol", c)).join("")}${cpBtn("cp-bcol", "Bảng màu tự kéo — chọn màu nhánh bất kỳ")}</div></section>
          <section><h4>Chữ</h4><div class="mm-row"><div class="mm-seg"><button data-act="fs" data-v="s">Nhỏ</button><button data-act="fs" data-v="m">Vừa</button><button data-act="fs" data-v="l">Lớn</button></div></div>
            <select class="mm-nff" aria-label="Phông chữ (hỗ trợ tiếng Việt)" title="Phông chữ — đều hiển thị đủ dấu tiếng Việt">${FONTS.map((f) => `<option value="${f[0]}" style="font-family:${f[1].replace(/"/g, "'")}">${f[0]}</option>`).join("")}</select>
            <div class="mm-ntb" role="group" aria-label="Kiểu chữ">
              <button class="mm-nt" data-act="bold" aria-label="In đậm" title="In đậm" style="font-weight:900">B</button><button class="mm-nt" data-act="ntx" data-v="i" aria-label="In nghiêng" title="In nghiêng" style="font-style:italic;font-family:Georgia,serif">I</button><button class="mm-nt" data-act="ntx" data-v="u" aria-label="Gạch chân" title="Gạch chân" style="text-decoration:underline">U</button><button class="mm-nt" data-act="ntx" data-v="st" aria-label="Gạch ngang" title="Gạch ngang" style="text-decoration:line-through">S</button><button class="mm-nt mm-nt-dg" data-act="ntx" data-v="dg" aria-label="Gạch chéo" title="Gạch chéo toàn bộ chữ"><span>A</span></button>
              <span class="mm-sep"></span>
              <button class="mm-nt" data-act="nal" data-v="l" aria-label="Căn trái" title="Căn trái"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h10M4 18h14"/></svg></button><button class="mm-nt" data-act="nal" data-v="c" aria-label="Căn giữa" title="Căn giữa"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M7 12h10M5 18h14"/></svg></button><button class="mm-nt" data-act="nal" data-v="r" aria-label="Căn phải" title="Căn phải"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M10 12h10M6 18h14"/></svg></button>
            </div>
            <div class="mm-sw mm-ntc" role="group" aria-label="Màu chữ">${TEXT_COLORS.map((c) => (c == null ? '<button class="mm-swatch mm-sw-auto" data-act="ntc" data-v="" aria-label="Màu chữ tự động" title="Tự động theo nền">A</button>' : `<button class="mm-swatch" data-act="ntc" data-v="${c}" style="background:${c}" aria-label="Màu chữ ${c}"></button>`)).join("")}${cpBtn("cp-tc", "Bảng màu tự kéo — chọn màu chữ bất kỳ")}</div>
            <button class="mm-btn2 mm-nt-reset" data-act="ntreset" title="Bỏ font, nghiêng, gạch, căn lề, màu chữ riêng">Về chữ mặc định</button></section>
          <section><h4>Đường nối</h4><div class="mm-seg"><button data-act="line" data-v="curve">Cong</button><button data-act="line" data-v="straight">Thẳng</button></div></section>
          <section><h4>Biểu tượng</h4><div class="mm-emo">${EMOJIS.map((e) => `<button data-act="emoji" data-v="${e}" aria-label="Biểu tượng ${e}">${e}</button>`).join("")}<button class="mm-emo-x" data-act="emoji" data-v="">Bỏ</button></div></section>
          <section><h4>Hình ảnh minh họa</h4>
            <div class="mm-row"><button class="mm-btn2" data-act="img-upload">${ico("upload")} Tải hình lên</button><button class="mm-btn2 mm-img-rm" data-act="img-remove">Gỡ hình</button></div>
            <div class="mm-seg mm-img-sz"><button data-act="imgsz" data-v="s">Nhỏ</button><button data-act="imgsz" data-v="m">Vừa</button><button data-act="imgsz" data-v="l">Lớn</button></div>
            <small class="mm-hint">Hoặc kéo thả hình vào nhánh, hoặc dán (Ctrl+V).</small></section>
          <section><h4>Ghi chú</h4><textarea class="mm-note" rows="3" placeholder="Thêm ghi chú hoặc đường link cho nhánh này…" aria-label="Ghi chú"></textarea></section>
        </div>
      </div>
      <div class="mm-empty" hidden aria-hidden="true"><b>Khung trống</b><span>Nháy đúp chuột vào đây để tạo <em>chủ đề trung tâm</em></span><small>hoặc chọn Vẽ tay / Quy trình ở thanh công cụ</small></div>
      <div class="mm-zoom" role="group" aria-label="Thu phóng">
        ${btn("zoom-out", "zoomout", "Thu nhỏ")}<button class="mm-zpct" data-act="zoom100" title="Về 100%">100%</button>${btn("zoom-in", "zoomin", "Phóng to")}${btn("fit", "fit", "Vừa khung")}
      </div>
      <div class="mm-pbar" hidden></div><!-- thanh điều khiển trình chiếu: nội dung dựng bởi prInit() (p7pr.js) -->
      <div class="mm-menu" hidden role="menu">
        <button role="menuitem" data-act="exp-png">Ảnh PNG (chất lượng cao)</button>
        <button role="menuitem" data-act="exp-svg">Ảnh SVG (vector)</button>
        <button role="menuitem" data-act="exp-json">Sao lưu JSON</button>
        <button role="menuitem" data-act="exp-txt">Dàn ý văn bản (.txt)</button>
        <button role="menuitem" data-act="exp-copy">Sao chép dàn ý</button>
        <hr><button role="menuitem" data-act="import-xmind">Nhập từ file XMind (.xmind)…</button>
        <button role="menuitem" data-act="import-json">Nhập từ JSON…</button>
      </div>
    </div>
    <div class="mm-gallery" hidden>
      <div class="mm-gal-box" role="dialog" aria-modal="true" aria-label="Tạo sơ đồ mới">
        <div class="mm-gal-h"><div><h3>Tạo sơ đồ mới</h3><p>Chọn một mẫu để bắt đầu nhanh — bạn có thể sửa mọi thứ sau đó.</p></div><button class="mm-btn" data-act="gallery-close" aria-label="Đóng">${ico("close")}</button></div>
        <div class="mm-gal-grid"></div>
        <div class="mm-gal-f"><button class="mm-btn2" data-act="import-xmind">${ico("upload")} Nhập từ file XMind</button><button class="mm-btn2" data-act="import-json">${ico("upload")} Nhập từ tệp JSON</button></div>
      </div>
    </div>
    <input type="file" class="mm-file-img" accept="image/*" hidden>
    <input type="file" class="mm-file-json" accept=".json,application/json" hidden>
    <input type="file" class="mm-file-xm" accept=".xmind" hidden>
  </div>`;
  S.cv = q(".mm-cv"); S.svg = q(".mm-svg"); S.svgWorld = q(".mm-world"); S.svgLinks = q(".mm-links"); S.svgNodes = q(".mm-nodes");
  S.svgStrokes = q(".mm-strokes"); S.svgTsel = q(".mm-tsel"); S.tta = q(".mm-tta"); S.svgLive = q(".mm-live"); S.svgOvl = q(".mm-ovl"); S.ta = q(".mm-ta");
}

const tplPreview = (layout) => {
  if (isDiag(layout)) return diagPreview(layout);
  const c = BR; const line = (d, i) => `<path d="${d}" stroke="${c[i % 8]}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  let s = '<svg viewBox="0 0 120 64" aria-hidden="true">';
  if (layout === "radial") { [[40, 12], [40, 32], [40, 52], [80, 12], [80, 32], [80, 52]].forEach((p, i) => { s += line(`M60 32C${(60 + p[0]) / 2} 32 ${(60 + p[0]) / 2} ${p[1]} ${p[0]} ${p[1]}`, i) + `<rect x="${p[0] - (p[0] < 60 ? 22 : 0)}" y="${p[1] - 4}" width="22" height="8" rx="4" fill="${c[i % 8]}"/>`; }); s += '<rect x="46" y="24" width="28" height="16" rx="8" fill="#14214E" stroke="#FF6A3D" stroke-width="2"/>'; }
  else if (layout === "down") { s += '<rect x="44" y="4" width="32" height="12" rx="6" fill="#14214E" stroke="#FF6A3D" stroke-width="2"/>'; [18, 42, 66, 90].forEach((x, i) => { s += line(`M60 16C60 28 ${x + 6} 24 ${x + 6} 38`, i) + `<rect x="${x - 6}" y="38" width="24" height="9" rx="4" fill="${c[i]}"/>`; }); }
  else { s += '<rect x="4" y="25" width="28" height="14" rx="7" fill="#14214E" stroke="#FF6A3D" stroke-width="2"/>'; [10, 32, 54].forEach((y, i) => { s += line(`M32 32C48 32 44 ${y} 58 ${y}`, i) + `<rect x="58" y="${y - 5}" width="26" height="10" rx="5" fill="${c[i]}"/>` + line(`M84 ${y}L96 ${y}`, i) + `<rect x="96" y="${y - 2}" width="18" height="4" rx="2" fill="${c[i]}" opacity=".5"/>`; }); }
  return s + "</svg>";
};
function openGallery() {
  const g = q(".mm-gal-grid");
  g.innerHTML = TEMPLATES.map((t) => `<button class="mm-tpl" data-act="tpl" data-v="${t.id}"><span class="mm-tpl-pv">${tplPreview(t.layout)}</span><span class="mm-tpl-t"><span class="mm-tpl-ico">${t.icon}</span><b>${esc(t.name)}</b></span><small>${esc(t.desc)}</small></button>`).join("");
  q(".mm-gallery").hidden = false; S.galleryOpen = true; const f = g.querySelector("button"); f && f.focus();
}
function closeGallery() { q(".mm-gallery").hidden = true; S.galleryOpen = false; S.cv && S.cv.focus({ preventScroll: true }); }

function timeAgo(t) {
  const s = Math.max(0, (Date.now() - t) / 1000); if (s < 60) return "Vừa xong"; if (s < 3600) return Math.floor(s / 60) + " phút trước";
  if (s < 86400) return Math.floor(s / 3600) + " giờ trước"; if (s < 172800) return "Hôm qua";
  const d = new Date(t); return d.getDate() + "/" + (d.getMonth() + 1) + "/" + d.getFullYear();
}
/* renderSide() (danh sách sơ đồ + thư mục) nằm trong p3b.js */
const setPressed = (sel, fn) => qa(sel).forEach((b) => b.setAttribute("aria-pressed", String(!!fn(b.dataset.v))));
function syncUI() {
  if (!S.root || !S.doc || !S.cv) return; const d = S.doc;
  const tb = q(".mm-title"); tb.textContent = d.title;
  q('[data-act="undo"]').disabled = !S.undo.length; q('[data-act="redo"]').disabled = !S.redo.length;
  const hasSel = !!S.sel && !!d.nodes[S.sel];
  q('[data-act="delete"]').disabled = !selIds().length;
  q('[data-act="sibling"]').disabled = !hasSel || S.sel === d.rootId || msActive();
  q(".mm-layout").value = d.layout;
  setPressed('[data-act="mode-select"],[data-act="mode-draw"]', (v) => false);
  q('[data-act="mode-select"]').setAttribute("aria-pressed", String(S.mode === "select")); q('[data-act="mode-draw"]').setAttribute("aria-pressed", String(S.mode === "draw"));
  q('[data-act="panel-toggle"]').setAttribute("aria-pressed", String(S.panelOpen));
  q('[data-act="look"]').setAttribute("aria-pressed", String(d.look === "tidy"));
  q(".mm-draw").hidden = S.mode !== "draw" || !!S.present;
  const tbShow = !S.present && ((S.mode === "draw" && S.tool === "text") || !!S.selText || !!S.tedit);
  const tb2 = q(".mm-tbar"); tb2.hidden = !tbShow; tb2.classList.toggle("mm-low", !q(".mm-draw").hidden); if (tbShow) syncTextBar();
  S.cv.classList.toggle("mm-tooltext", S.mode === "draw" && S.tool === "text"); flSync();
  setPressed('[data-act="tool"]', (v) => v === S.tool); shSync(); setPressed('[data-act="pencolor"]', (v) => v === S.penColor); setPressed('[data-act="penw"]', (v) => +v === S.penW);
  const ap = q(".mm-app"); ap.classList.toggle("mm-present", !!S.present); ap.classList.toggle("mm-side-open", !!S.sideOpen); ap.classList.toggle("mm-side-closed", !S.sideOpen);
  const pv = S.panelOpen && hasSel && S.mode === "select" && !S.present;
  q(".mm-panel").hidden = !pv; ap.classList.toggle("mm-has-panel", pv);
  q(".mm-pbar").hidden = !S.present;
  if (pv) syncPanel();
  xmSync(); sheetSync(); // sheetSync: thanh tab map (p7s.js)
  olSync(); // nút Sơ đồ | Outline, lớp CSS, vùng chọn trong dàn ý (p7o.js)
  foSync(); // khung chọn + thanh công cụ của ảnh/hình tự do (p7i.js)
  nabSync(); // thanh thao tác nhánh cho cảm ứng (p7nb.js)
}
function syncPanel() {
  const id = S.sel, n = S.doc.nodes[id], l = S.L[id]; if (!n || !l) return;
  const isRoot = id === S.doc.rootId;
  setPressed('[data-act="shape"]', (v) => v === l.shape); frameSync(id); setPressed('[data-act="fill"]', (v) => (v || null) === (n.fill || null));
  setPressed('[data-act="bcol"]', (v) => v === bcol(id)); setPressed('[data-act="fs"]', (v) => v === (n.fs || "m"));
  setPressed('[data-act="bold"]', () => l.bold);
  { const ids = selIds(), N = S.doc.nodes; const all = (k) => ids.length > 0 && ids.every((x) => N[x] && N[x][k] === 1);
    ["i", "u", "st", "dg"].forEach((k) => setPressed('[data-act="ntx"][data-v="' + k + '"]', () => all(k)));
    setPressed('[data-act="nal"]', (v) => v === (l.al || "c")); setPressed('[data-act="ntc"]', (v) => (v || null) === (n.tc || null));
    const sf = q(".mm-nff"); if (sf && document.activeElement !== sf) sf.value = n.ff && FONTS.some((f) => f[0] === n.ff) ? n.ff : FONTS[0][0];
    cpSync(id, n); } setPressed('[data-act="line"]', (v) => v === inh(id, "ln", S.doc.ln));
  setPressed('[data-act="emoji"]', (v) => (v || "") === (n.ic || "") && !(v === "" && n.ic));
  q('[data-sec="col"]').hidden = isRoot; setPressed('[data-act="imgsz"]', (v) => v === (n.isz || "m"));
  q(".mm-img-rm").hidden = !n.img; q(".mm-img-sz").hidden = !n.img;
  const nt = q(".mm-note"); if (document.activeElement !== nt) nt.value = n.note || "";
  linkSync();
}
function closeMenus() { const m = q(".mm-menu"); if (m && !m.hidden) { m.hidden = true; return true; } return false; }
function openExportMenu(btnEl) {
  const m = q(".mm-menu"); if (!m.hidden) { m.hidden = true; return; }
  const mr = q(".mm-main").getBoundingClientRect(), br = btnEl.getBoundingClientRect(); m.hidden = false;
  const w = m.offsetWidth; m.style.left = clamp(br.left - mr.left, 8, Math.max(8, mr.width - w - 8)) + "px"; m.style.top = br.bottom - mr.top + 6 + "px";
  m.querySelector("button").focus();
}
function startRename() {
  const b = q(".mm-title"), i = q(".mm-title-in"); b.hidden = true; i.hidden = false; i.value = S.doc.title; i.focus(); i.select();
  const done = (ok) => { if (i.hidden) return; i.hidden = true; b.hidden = false; if (ok) renameMap(i.value); i.removeEventListener("keydown", kd); i.removeEventListener("blur", bl); };
  const kd = (e) => { if (e.isComposing || e.keyCode === 229) return; if (e.key === "Enter") { e.preventDefault(); done(true); } else if (e.key === "Escape") { e.stopPropagation(); done(false); } };
  const bl = () => done(true); i.addEventListener("keydown", kd); i.addEventListener("blur", bl);
}

function onClick(e) {
  const b = e.target.closest("[data-act]"); if (!b || b.disabled) return; const a = b.dataset.act, v = b.dataset.v;
  if (!a.startsWith("exp-") && a !== "import-json" && a !== "import-xmind") closeMenus();
  switch (a) {
    case "new": openGallery(); if (isPhone()) toggleSide(false); break;
    case "gallery-close": closeGallery(); break;
    case "tpl": createFromTemplate(TEMPLATES.find((t) => t.id === v)); if (isPhone()) toggleSide(false); break;
    case "open": openMap(b.dataset.id); if (isPhone()) toggleSide(false); break;
    case "dup": duplicateMap(b.dataset.id); break;
    case "del": deleteMap(b.dataset.id); break;
    case "side-toggle": toggleSide(); break;
    case "rename": startRename(); break;
    case "undo": doUndo(); break; case "redo": doRedo(); break;
    case "look": setLook(S.doc.look === "tidy" ? "classic" : "tidy"); break;
    case "child": addChild(S.sel || S.doc.rootId); break; case "sibling": addSibling(S.sel); break; case "delete": deleteNode(S.sel); break;
    case "mode-select": setMode("select"); break; case "mode-draw": setMode("draw"); break;
    case "panel-toggle": S.panelOpen = !S.panelOpen; if (S.panelOpen && !S.sel) { S.sel = S.doc.rootId; renderAll(); } syncUI(); if (S.panelOpen && S.sel) ensureVisible(S.sel); break;
    case "panel-close": S.panelOpen = false; syncUI(); break;
    case "tool": S.tool = v; if (v !== "text") { stopTextEdit(true); if (S.selText) selectText(null); } syncUI(); break; case "pencolor": S.penColor = v; syncUI(); break; case "penw": S.penW = +v; syncUI(); break;
    case "clear-strokes": clearStrokes(); break;
    case "video": vdAsk(); break;
    case "sqlist": sqListToggle(); break;
    case "rec": rcToggle(b); break;
    case "frame-sub": case "frame-lvl": case "frame-deep": case "frame-off": frameAction(a); break;
    case "shape": setShape(v); break; case "fill": setFill(v || null); break; case "bcol": setBranchColor(v); break; case "cp-fill": case "cp-bcol": case "cp-tc": cpOpenFor(a.slice(3), b); break;
    case "fs": setFs(v); break; case "bold": toggleBold(); break; case "ntx": setNodeText(v, 1); break; case "nal": setNodeText("al", v); break; case "ntc": setNodeText("tc", v || null); break; case "ntreset": resetNodeText(); break; case "line": setLine(v); break; case "emoji": setIcon(v); break;
    case "img-upload": q(".mm-file-img").click(); break; case "img-remove": removeImage(S.sel); break; case "imgsz": setImgSize(v); break;
    case "zoom-in": setZoom(S.view.k * 1.25); break; case "zoom-out": setZoom(S.view.k / 1.25); break;
    case "zoom100": setZoom(1); break; case "fit": fitView(true, null, true); break;
    case "export-menu": openExportMenu(b); break;
    case "exp-png": closeMenus(); exportPNG(); break; case "exp-svg": closeMenus(); exportSVG(); break; case "exp-json": closeMenus(); exportJSON(); break;
    case "exp-txt": closeMenus(); exportTXT(); break; case "exp-copy": closeMenus(); copyOutline(); break;
    case "import-json": closeMenus(); q(".mm-file-json").click(); break;
    case "import-xmind": closeMenus(); q(".mm-file-xm").click(); break;
    case "tfs-": case "tfs+": case "tfsz": case "tb": case "ti": case "tu": case "tbd": case "tal": case "tcolor": case "tbg": case "tdel": textAction(a, v); break;
    case "present": startPresent(); break; case "present-exit": stopPresent(); break;
    case "present-next": presentStep(1); break; case "present-prev": presentStep(-1); break;
  }
}
function toggleSide(force) {
  S.sideOpen = force == null ? !S.sideOpen : force; syncUI();
  if (!isPhone()) { try { localStorage.setItem("mm-side", S.sideOpen ? "1" : "0"); } catch (e) {} }
  setTimeout(() => S.needFit || null, 0);
}
/* ===================== Bảng màu tự kéo (chọn màu bất kỳ bằng cách kéo) ===================== */
const CP_NONE_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/></svg>';
const cpBtn = (act, title) => `<button type="button" class="mm-swatch mm-sw-cp" data-act="${act}" aria-label="${title}" title="${title}" aria-haspopup="dialog"><span>+</span></button>`;
function cpHexToHsv(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return null;
  const r = parseInt(m[1].slice(0, 2), 16) / 255, g = parseInt(m[1].slice(2, 4), 16) / 255, b = parseInt(m[1].slice(4), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return { h, s: mx ? d / mx : 0, v: mx };
}
function cpHsvToHex(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c; let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  const t = (u) => Math.round((u + m) * 255).toString(16).padStart(2, "0");
  return ("#" + t(r) + t(g) + t(b)).toUpperCase();
}
function cpRecent() { try { const a = JSON.parse(localStorage.getItem("mm_recent_colors") || "[]"); return Array.isArray(a) ? a.filter((c) => /^#[0-9A-F]{6}$/i.test(c)).slice(0, 12) : []; } catch (e) { return []; } }
function cpRemember(hex) { try { const a = cpRecent().filter((c) => c.toUpperCase() !== hex.toUpperCase()); a.unshift(hex.toUpperCase()); localStorage.setItem("mm_recent_colors", JSON.stringify(a.slice(0, 12))); } catch (e) { /* bỏ qua */ } }
let CP = null;
function cpClose() {
  if (!CP) return; const c = CP; CP = null;
  document.removeEventListener("pointerdown", c.out, true); document.removeEventListener("keydown", c.key, true); window.removeEventListener("resize", c.pos);
  if (c.raf) cancelAnimationFrame(c.raf); if (c.dirty) { c.dirty = false; try { c.flush(); } catch (e) { /* bỏ qua */ } }
  if (c.last) cpRemember(c.last);
  c.el.remove(); if (c.anchor && c.anchor.isConnected) c.anchor.setAttribute("aria-expanded", "false");
}
/* mở bảng màu: opts = { value:"#RRGGBB", title, allowNone, allowAuto, onLive(hex), onNone(), onAuto() } */
function cpOpen(anchor, opts) {
  if (CP && CP.anchor === anchor) { cpClose(); return; } cpClose();
  const el = document.createElement("div"); el.className = "mm-cp"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", opts.title || "Bảng màu");
  const hasEye = typeof window.EyeDropper === "function";
  el.innerHTML = `<div class="mm-cp-h"><b>${esc(opts.title || "Bảng màu")}</b><button type="button" class="mm-btn" data-cp="close" aria-label="Đóng bảng màu" title="Đóng">${ico("close")}</button></div>
    <div class="mm-cp-sv" tabindex="0" role="slider" aria-label="Độ đậm và độ sáng (kéo để chọn)"><div class="mm-cp-svt"></div></div>
    <input type="range" class="mm-cp-hue" min="0" max="359" step="1" aria-label="Sắc màu (kéo để chọn)">
    <div class="mm-cp-row"><span class="mm-cp-prev" aria-hidden="true"></span><input class="mm-cp-hex" type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Mã màu (ví dụ #E2A81C)">${hasEye ? '<button type="button" class="mm-btn2 mm-cp-eye" data-cp="eye" title="Chấm màu từ bất kỳ đâu trên màn hình">Chấm màu</button>' : ""}</div>
    <div class="mm-cp-lab">Màu gần đây</div><div class="mm-cp-rec"></div>
    <div class="mm-cp-f">${opts.allowAuto ? '<button type="button" class="mm-btn2" data-cp="auto">Tự động</button>' : ""}${opts.allowNone ? `<button type="button" class="mm-btn2" data-cp="none">${CP_NONE_ICO} Tắt màu nền</button>` : ""}<button type="button" class="mm-btn2 mm-cp-ok" data-cp="ok">Xong</button></div>`;
  S.root.appendChild(el);
  const sv = el.querySelector(".mm-cp-sv"), th = el.querySelector(".mm-cp-svt"), hue = el.querySelector(".mm-cp-hue"), hex = el.querySelector(".mm-cp-hex"), prev = el.querySelector(".mm-cp-prev"), rec = el.querySelector(".mm-cp-rec");
  const st = cpHexToHsv(opts.value) || { h: 30, s: 0.8, v: 0.9 };
  const c = CP = { el, anchor, h: st.h, s: st.s, v: st.v, raf: 0, dirty: false, last: "", flush: null, out: null, key: null, pos: null };
  anchor.setAttribute("aria-expanded", "true");
  const cur = () => cpHsvToHex(c.h, c.s, c.v);
  const paint = (skipHex) => {
    const hx = cur(); sv.style.background = `linear-gradient(to top,#000,rgba(0,0,0,0)),linear-gradient(to right,#fff,hsl(${Math.round(c.h)} 100% 50%))`;
    th.style.left = c.s * 100 + "%"; th.style.top = (1 - c.v) * 100 + "%"; th.style.background = hx; hue.value = Math.round(c.h) % 360; prev.style.background = hx;
    if (!skipHex) hex.value = hx; sv.setAttribute("aria-valuetext", hx);
  };
  c.flush = () => { c.last = cur(); opts.onLive(c.last); };
  const live = () => { paint(); c.dirty = true; if (!c.raf) c.raf = requestAnimationFrame(() => { c.raf = 0; if (c.dirty) { c.dirty = false; c.flush(); } }); };
  const setHex = (x) => { const h = cpHexToHsv(x); if (!h) return false; c.h = h.h; c.s = h.s; c.v = h.v; return true; };
  const svAt = (e) => { const r = sv.getBoundingClientRect(); c.s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); c.v = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); live(); };
  sv.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); try { sv.setPointerCapture(e.pointerId); } catch (x) { /* bỏ qua */ } sv.dataset.drag = "1"; svAt(e); });
  sv.addEventListener("pointermove", (e) => { if (sv.dataset.drag) { e.preventDefault(); svAt(e); } });
  const endDrag = () => { delete sv.dataset.drag; }; sv.addEventListener("pointerup", endDrag); sv.addEventListener("pointercancel", endDrag);
  sv.addEventListener("keydown", (e) => { const k = e.key, d = e.shiftKey ? 0.1 : 0.02; let ok = true; if (k === "ArrowLeft") c.s = Math.max(0, c.s - d); else if (k === "ArrowRight") c.s = Math.min(1, c.s + d); else if (k === "ArrowUp") c.v = Math.min(1, c.v + d); else if (k === "ArrowDown") c.v = Math.max(0, c.v - d); else ok = false; if (ok) { e.preventDefault(); live(); } });
  hue.addEventListener("input", () => { c.h = +hue.value; live(); });
  hex.addEventListener("input", () => { let x = hex.value.trim(); if (x && x[0] !== "#") x = "#" + x; if (/^#[0-9a-f]{6}$/i.test(x) && setHex(x)) { paint(true); c.dirty = true; c.flush(); c.dirty = false; } });
  hex.addEventListener("blur", () => { hex.value = cur(); });
  const recs = () => { rec.innerHTML = cpRecent().map((x) => `<button type="button" class="mm-swatch" data-cp="rec" data-v="${x}" style="background:${x}" aria-label="Màu ${x}" title="${x}"></button>`).join("") || '<small class="mm-hint">Chưa có — màu bạn chọn sẽ hiện ở đây.</small>'; }; recs();
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cp]"); if (!b) return; const a = b.dataset.cp; e.stopPropagation();
    if (a === "close" || a === "ok") cpClose();
    else if (a === "rec") { if (setHex(b.dataset.v)) { paint(); c.flush(); } }
    else if (a === "none") { c.last = ""; opts.onNone(); cpClose(); }
    else if (a === "auto") { c.last = ""; opts.onAuto(); cpClose(); }
    else if (a === "eye") { try { new window.EyeDropper().open().then((r) => { if (CP === c && r && setHex(r.sRGBHex)) { paint(); c.flush(); } }).catch(() => {}); } catch (x) { /* bỏ qua */ } }
  });
  c.out = (e) => { if (!el.contains(e.target) && !(anchor && anchor.contains(e.target))) cpClose(); };
  c.key = (e) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); cpClose(); } };
  ["pointerdown", "click", "keydown", "mousedown", "touchstart"].forEach((t) => el.addEventListener(t, (e) => { if (t === "keydown" && e.key === "Escape") return; e.stopPropagation(); }));
  document.addEventListener("pointerdown", c.out, true); document.addEventListener("keydown", c.key, true);
  c.pos = () => {
    if (!CP || CP !== c) return; const vw = innerWidth, vh = innerHeight;
    if (vw < 700) { el.classList.add("mm-cp-sheet"); el.style.left = el.style.top = ""; return; } el.classList.remove("mm-cp-sheet");
    const w = el.offsetWidth || 260, h = el.offsetHeight || 340, ar = anchor.getBoundingClientRect(), pn = anchor.closest(".mm-panel"), pr = pn ? pn.getBoundingClientRect() : ar;
    let x = pr.left - w - 10; if (x < 8) x = Math.min(vw - w - 8, pr.right + 10); let y = ar.top - 20; y = Math.max(8, Math.min(vh - h - 8, y));
    el.style.left = Math.round(x) + "px"; el.style.top = Math.round(y) + "px";
  };
  window.addEventListener("resize", c.pos); paint(); c.pos();
  sv.focus({ preventScroll: true });
}
/* mở bảng màu cho nhánh đang chọn: kind = "fill" (màu nền) | "bcol" (màu nhánh) | "tc" (màu chữ). Cả quá trình kéo = 1 bước hoàn tác. */
function cpOpenFor(kind, anchor) {
  const ids = selIds(); if (!ids.length || !anchor) { toast("Hãy chọn một nhánh trước"); return; }
  const id0 = ids[0], snap0 = snapshot(); let pushed = false;
  const apply = (fn) => { if (!pushed) { pushUndo(snap0); pushed = true; } const N = S.doc.nodes; ids.forEach((id) => { if (N[id]) fn(N[id], id); }); refresh(); touch(); syncUI(); };
  const C = nodeColors(id0), n0 = S.doc.nodes[id0];
  const base = kind === "fill" ? (n0.fill && n0.fill !== "none" ? n0.fill : C.fill) : kind === "bcol" ? bcol(id0) : (ntHex(n0.tc) || C.tc);
  const hx = (x) => (/^#[0-9a-f]{6}$/i.test(x || "") ? x : "#E2A81C");
  const opts = { value: hx(base), title: kind === "fill" ? "Màu nền — kéo để chọn" : kind === "bcol" ? "Màu nhánh — kéo để chọn" : "Màu chữ — kéo để chọn" };
  if (kind === "fill") { opts.allowNone = true; opts.allowAuto = true; opts.onLive = (h) => apply((n) => { n.fill = h; }); opts.onNone = () => apply((n) => { n.fill = "none"; }); opts.onAuto = () => apply((n) => { delete n.fill; }); }
  else if (kind === "bcol") { opts.onLive = (h) => apply((n, id) => { n.col = h; clearDesc(id, "col"); }); }
  else { opts.allowAuto = true; opts.onLive = (h) => apply((n) => { n.tc = h; }); opts.onNone = () => {}; opts.onAuto = () => apply((n) => { delete n.tc; }); }
  cpOpen(anchor, opts);
}
/* nút "+" hiện màu tùy chọn đang dùng (khi không trùng ô màu có sẵn) */
function cpSync(id, n) {
  const set = (act, hex, presets) => { const b = q('[data-act="' + act + '"]'); if (!b) return; const on = !!hex && !presets.some((p) => p && p.toUpperCase() === hex.toUpperCase()); b.setAttribute("aria-pressed", String(on)); b.style.background = on ? hex : ""; b.classList.toggle("mm-cp-has", on); };
  set("cp-fill", n.fill && n.fill !== "none" ? n.fill : "", FILLS);
  set("cp-bcol", bcol(id), BR);
  set("cp-tc", ntHex(n.tc) || "", TEXT_COLORS);
}
/* ===================== Ghi âm sơ đồ + nghe lại kiểu GoodNotes (p7rc.js) =====================
   · Ghi âm bằng micro (đổi micro giữa chừng được), đồng thời ghi lại THỜI ĐIỂM mỗi nhánh / nét vẽ / chữ / dây nối xuất hiện (và sửa) trong lúc nói,
     cùng lời thoại tự chuyển thành chữ (nếu trình duyệt hỗ trợ).
   · Nghe lại: sơ đồ "diễn lại" theo âm thanh — phần chưa tới thời điểm được làm mờ (hoặc ẩn), tới đâu hiện rõ dần tới đó, nét vẽ chạy theo lời nói.
     Bấm vào một nhánh / nét vẽ để nghe lại đúng đoạn đang nói lúc đó; bấm vào lời thoại để nhảy tới; tìm từ khóa trong lời thoại.
   Dữ liệu: d.rc = [{a: mã âm thanh, ts, d: giây, n: tên}] nằm trong sơ đồ; chi tiết thời gian ở khóa riêng "mmrc_<a>" (đồng bộ như dữ liệu thường);
   file âm thanh ở kho TisaAudio (IndexedDB, tự đồng bộ giữa các máy). */
Object.assign(ICONS, {
  mic: "M9 4a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7",
  play: "M8 5.5v13l11-6.5z", pause: "M8.5 5.5v13M15.5 5.5v13", stop: "M7 7h10v10H7z",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z", grip: "M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01", minus: "M5 12h14", expand: "M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7",
  txt: "M4 6h16M4 11h16M4 16h10", eye: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
});
const rcOK = () => !!(window.TisaAudio && window.TisaStore && !S.embed && window.TisaAudio.canRecord());
const rcKey = (a) => "mmrc_" + a;
const rcF = (s) => (window.TisaAudio ? window.TisaAudio.fmt(s) : String(Math.floor(s)));
const rcNoAcc = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
const rcDate = (ts) => { const d = new Date(ts), p = (n) => (n < 10 ? "0" : "") + n; return p(d.getDate()) + "/" + p(d.getMonth() + 1) + " " + p(d.getHours()) + ":" + p(d.getMinutes()); };
const rcHost = () => q(".mm-main");
const RC_RATES = [1, 1.25, 1.5, 2, 0.75];
let rcDevCache = [], rcPopEl = null, rcBarEl = null, rcPlayEl = null, rcTxEl = null;

function rcSheetId() { try { const i = getSheetsInfo(); return i && i.count > 1 ? i.active : null; } catch (e) { return null; } }
function rcSig() {
  const d = S.doc, out = new Map();
  Object.keys(d.nodes).forEach((id) => { out.set("n:" + id, JSON.stringify(d.nodes[id], (k, v) => (k === "ch" ? undefined : v))); });
  (d.strokes || []).forEach((s) => {
    if (!s || !s.id) return;
    out.set("s:" + s.id, (s.k === "pen" || s.k === "hl") && Array.isArray(s.p) ? [s.k, s.c, s.w, s.p.length, s.p[0], s.p[s.p.length - 1]].join("|") : JSON.stringify(s));
  });
  (d.rels || []).forEach((r) => { if (r && r.id) out.set("r:" + r.id, JSON.stringify(r)); });
  return out;
}

/* ============================ GHI ÂM ============================ */
async function rcToggle(btn) {
  if (!rcOK()) return toast("Trình duyệt này chưa hỗ trợ ghi âm. Hãy dùng Chrome, Edge hoặc Safari bản mới.", "error");
  if (S.rcPlay) return rcClosePlay();
  if (S.rcRec) return rcRenderBar(true);
  if (rcPopEl) return rcClosePop();
  rcOpenPop(btn);
}
function rcClosePop() { if (rcPopEl) { rcPopEl.remove(); rcPopEl = null; } }
async function rcFillDevs(sel, keep) {
  const list = await window.TisaAudio.devices(); rcDevCache = list;
  const want = keep != null ? keep : (() => { try { return localStorage.getItem("mm_rc_dev") || ""; } catch (e) { return ""; } })();
  sel.innerHTML = `<option value="">Micro mặc định của máy</option>` + list.filter((x) => x.id && x.id !== "default" && x.id !== "communications").map((x) => `<option value="${esc(x.id)}">${esc(x.label)}</option>`).join("");
  sel.value = list.some((x) => x.id === want) ? want : "";
  return list.some((x) => x.named);
}
function rcOpenPop(btn) {
  const host = rcHost(), d = S.doc; if (!host || !d) return;
  const el = document.createElement("div"); el.className = "mm-rcpop"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Ghi âm sơ đồ");
  host.appendChild(el); rcPopEl = el;
  const list = (d.rc || []).slice().reverse();
  el.innerHTML = `<div class="mm-rcp-h"><b>Ghi âm sơ đồ</b><button type="button" class="mm-btn" data-rc="popclose" aria-label="Đóng">${ico("close")}</button></div>
    <p class="mm-rcp-d">Nói và ghi sơ đồ như bình thường. Khi nghe lại, sơ đồ <b>hiện dần theo đúng lời bạn nói</b>, phần chưa tới sẽ mờ đi.</p>
    <label class="mm-rcp-l" for="mm-rcp-dev">Micro</label>
    <select id="mm-rcp-dev" class="mm-rcp-dev mm-rcb-dev" aria-label="Chọn micro"><option value="">Micro mặc định của máy</option></select>
    <button type="button" class="mm-rcp-allow" data-rc="allow" hidden>Cho phép dùng micro để xem tên các micro</button>
    <button type="button" class="mm-rcp-start" data-rc="start"><i></i>Bắt đầu ghi âm</button>
    <div class="mm-rcp-list">${list.length ? `<div class="mm-rcp-lh">Bản ghi của sơ đồ này</div>` + list.map((x, i) => rcItemHtml(x, list.length - i)).join("") : ""}</div>`;
  const br = btn.getBoundingClientRect(), mr = host.getBoundingClientRect(), w = el.offsetWidth;
  el.style.left = Math.max(8, Math.min(br.left - mr.left, mr.width - w - 8)) + "px"; el.style.top = (br.bottom - mr.top + 6) + "px";
  const sel = el.querySelector("select");
  rcFillDevs(sel).then((named) => { const a = el.querySelector(".mm-rcp-allow"); if (a) a.hidden = named; });
  sel.addEventListener("change", () => { try { localStorage.setItem("mm_rc_dev", sel.value); } catch (e) {} });
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
  el.addEventListener("click", (e) => rcPopClick(e, el, sel));
}
function rcItemHtml(x, n) {
  const ok = window.TisaAudio.has(x.a), has = !!window.TisaStore.get(rcKey(x.a));
  return `<div class="mm-rcp-i${ok && has ? "" : " mm-rcp-wait"}" data-a="${esc(x.a)}"><button type="button" class="mm-rcp-play" data-rc="play" data-a="${esc(x.a)}" aria-label="Nghe lại" ${ok && has ? "" : "disabled"}>${ico("play")}</button>
    <div class="mm-rcp-t"><b>${esc(x.n || "Bản ghi " + n)}</b><small>${rcDate(x.ts)} · ${rcF(x.d)}${ok && has ? "" : " · đang tải về máy này…"}</small></div>
    <button type="button" class="mm-btn" data-rc="del" data-a="${esc(x.a)}" aria-label="Xóa bản ghi" title="Xóa bản ghi">${ico("trash")}</button></div>`;
}
async function rcPopClick(e, el, sel) {
  const b = e.target.closest("[data-rc]"); if (!b) return; const k = b.dataset.rc;
  if (k === "popclose") return rcClosePop();
  if (k === "allow") { const r = await window.TisaAudio.unlock(); if (!r.ok) return toast(r.msg, "error", 6000); const named = await rcFillDevs(sel); b.hidden = named; return; }
  if (k === "start") { const dev = sel.value; rcClosePop(); return rcStart(dev); }
  if (k === "play") { rcClosePop(); return rcOpenPlay(b.dataset.a); }
  if (k === "del") return rcDelete(b.dataset.a);
}
async function rcDelete(a) {
  const d = S.doc; if (!d) return; const ent = (d.rc || []).find((x) => x.a === a); if (!ent) return;
  const ok = await window.TisaUI.confirm({ title: "Xóa bản ghi âm này?", message: "File âm thanh và lịch sử thời gian của bản ghi sẽ bị xóa. Nội dung sơ đồ không bị ảnh hưởng.", okText: "Xóa bản ghi", danger: true });
  if (!ok) return;
  if (S.rcPlay && S.rcPlay.a === a) rcClosePlay();
  d.rc = (d.rc || []).filter((x) => x.a !== a); if (!d.rc.length) delete d.rc; touch();
  rcDropData(a);
  rcClosePop(); toast("Đã xóa bản ghi", "ok");
}
function rcDropData(a) {
  try {
    let other = false;
    window.TisaStore.keys("mm_").forEach((k) => { if (k === "mm_index" || k === "mm_last" || k === "mm_folders") return; if (S.doc && k === mapKey(S.doc.id)) return; const x = window.TisaStore.get(k); if (x && Array.isArray(x.rc) && x.rc.some((r) => r.a === a)) other = true; });
    if (!other) { window.TisaStore.del(rcKey(a)); window.TisaAudio.del(a); }
  } catch (e) { console.warn(e); }
}

async function rcStart(deviceId) {
  if (S.rcRec || S.rcPlay || !S.doc) return;
  if (S.present) return toast("Hãy thoát chế độ trình chiếu trước khi ghi âm", "info");
  stopEdit(true); stopTextEdit(true);
  const aid = window.TisaAudio.uid();
  const R = S.rcRec = { aid, mapId: S.doc.id, sheet: rcSheetId(), base: new Set(), sigs: rcSig(), born: {}, sd: {}, mods: [], lastMod: {}, shs: [], segs: [], interim: "", rec: null, timer: 0, tickQ: 0, lastDown: -1, dev: deviceId || "", starting: true, sheet0: rcSheetId() };
  R.sigs.forEach((v, k) => R.base.add(k));
  rcRenderBar(true); rcBtnSync(); syncUI();
  try {
    R.rec = await window.TisaAudio.record({
      id: aid, deviceId: deviceId || "",
      onLevel: (v) => { if (rcBarEl) rcBarEl.style.setProperty("--lv", v.toFixed(2)); },
      onInterim: (x) => { R.interim = x; rcLive(); },
      onFinal: (sg) => { R.segs.push([+sg.t.toFixed(1), +sg.e.toFixed(1), sg.x]); R.interim = ""; rcLive(); },
      onSttError: (m) => toast(m, "error", 5000),
      onGap: (g) => { const n = Date.now(); if (R.gapT && n - R.gapT < 60000) return; R.gapT = n; toast("Ghi âm bị gián đoạn khoảng " + Math.round(g) + " giây (máy khóa màn hình hoặc hệ thống tạm ngắt micro). Muốn tắt màn hình, hãy bấm nút 🌙 “Màn hình đen” thay vì nút nguồn.", "error", 9000); },
      onLost: () => { toast("Micro bị ngắt kết nối nên đã dừng ghi. Phần đã ghi được lưu lại.", "error", 5000); rcStop(); },
      onAutoStop: () => { toast("Đã đủ 4 giờ nên ghi âm tự dừng và lưu.", "ok", 5000); rcFinish(R, null); }
    });
  } catch (e) { if (S.rcRec === R) S.rcRec = null; rcRenderBar(false); syncUI(); toast(e.message || "Không bắt đầu ghi âm được", "error", 6000); return; }
  R.starting = false; R.timer = setInterval(rcTickBar, 250);
  if (!rcLs("mm_rc_darkhint")) { rcLs("mm_rc_darkhint", "1"); toast("Mẹo: bấm nút 🌙 trên thanh ghi âm để màn hình tối đen (tiết kiệm pin) mà máy vẫn ghi. Đừng bấm nút nguồn khóa máy — iPad/iPhone sẽ ngừng ghi.", "info", 8000); }
  if (!R.rec.sttOn && window.TisaAudio.isIOS && window.TisaAudio.isIOS()) toast("Trên iPad / iPhone, bản ghi có âm thanh và dòng thời gian (nghe lại sơ đồ hiện dần theo lời nói), chưa có lời thoại bằng chữ.", "info", 6000);
  else if (!R.rec.sttOn) toast("Trình duyệt này chưa tự chuyển giọng nói thành chữ — âm thanh và dòng thời gian vẫn được ghi. Dùng Chrome để có lời thoại bằng chữ.", "info", 6500);
  rcRenderBar(true); rcTickBar(); syncUI();
}
function rcBtnSync() {
  const b = q('[data-act="rec"]'); if (!b) return; const on = !!S.rcRec || !!S.rcPlay;
  b.classList.toggle("mm-rc-act", on); b.setAttribute("aria-pressed", String(on));
  const l = b.querySelector(".mm-lbl"); if (l && !S.rcRec) l.textContent = S.rcPlay ? "Thoát nghe lại" : "Ghi âm";
}
function rcRenderBar(show) {
  const R = S.rcRec;
  if (!R || show === false) { if (rcBarEl) { rcBarEl.remove(); rcBarEl = null; } return; }
  const host = rcHost(); if (!host) return;
  if (!rcBarEl) {
    const el = rcBarEl = document.createElement("div"); el.className = "mm-rcbar"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "Đang ghi âm sơ đồ");
    el.innerHTML = `<div class="mm-rcb-r1"><span class="mm-rcb-grip" role="img" aria-label="Kéo để di chuyển thanh ghi âm" title="Kéo để di chuyển (bấm đúp: về vị trí cũ)">${ico("grip")}</span><span class="mm-rcb-dot"></span><b class="mm-rcb-t">0:00</b><span class="mm-rcb-lv" aria-hidden="true"><i></i></span><span class="mm-rcb-st">Đang mở micro…</span>
      <select class="mm-rcb-dev" aria-label="Đổi micro" title="Đổi micro (bản ghi không bị đứt)"><option value="">Micro mặc định của máy</option></select>
      <button type="button" class="mm-rcb-b" data-rc="pause" aria-label="Tạm dừng" title="Tạm dừng / tiếp tục">${ico("pause")}</button>
      <button type="button" class="mm-rcb-b mm-rcb-stop" data-rc="stop" aria-label="Dừng &amp; lưu" title="Dừng &amp; lưu">${ico("stop")}<span>Dừng &amp; lưu</span></button>
      <button type="button" class="mm-rcb-b" data-rc="cancel" aria-label="Hủy bản ghi" title="Hủy bản ghi (không lưu)">${ico("close")}</button>
      <button type="button" class="mm-rcb-b" data-rc="dark" aria-label="Màn hình đen (vẫn ghi âm)" title="Màn hình đen: tiết kiệm pin, máy vẫn ghi âm. Chạm 2 lần để bật lại">${ico("moon")}</button>
      <button type="button" class="mm-rcb-b mm-rcb-minb" data-rc="min" aria-label="Thu nhỏ thanh ghi âm" title="Thu nhỏ / mở rộng">${ico("minus")}</button></div>
      <div class="mm-rcb-live" aria-live="polite"></div><div class="mm-rcb-hint" hidden></div>`;
    host.appendChild(el);
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-rc]"); if (!b) return; const k = b.dataset.rc; if (k === "pause") rcPause(); else if (k === "stop") rcStop(); else if (k === "cancel") rcCancel(); else if (k === "min") rcMin(); else if (k === "dark") rcDarkOn(); });
    rcBarInit(el);
    const sel = el.querySelector("select");
    rcFillDevs(sel, R.dev).then(() => { sel.value = R.dev || ""; });
    sel.addEventListener("change", async () => {
      if (!R.rec) { sel.value = R.dev || ""; return; }
      try { await R.rec.switchDevice(sel.value); R.dev = sel.value; try { localStorage.setItem("mm_rc_dev", sel.value); } catch (e) {} toast("Đã đổi micro, bản ghi vẫn liền mạch", "ok"); rcHint(); }
      catch (e) { sel.value = R.dev || ""; toast(e.message || "Không đổi được micro", "error", 5000); }
    });
  }
}
/* Thanh ghi âm: thu nhỏ + kéo sang chỗ khác để khỏi che sơ đồ. Vị trí / trạng thái nhớ trong localStorage. */
const rcLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ignore */ } return null; };
function rcBarClamp() {
  const el = rcBarEl, host = rcHost(); if (!el || !host || !el.style.left || el.style.left.indexOf("px") < 0) return;
  const hw = host.clientWidth, hh = host.clientHeight, w = el.offsetWidth, h = el.offsetHeight;
  const l = Math.max(6, Math.min(hw - w - 6, parseFloat(el.style.left) || 0)), t = Math.max(6, Math.min(hh - h - 6, parseFloat(el.style.top) || 0));
  el.style.left = l + "px"; el.style.top = t + "px";
}
function rcBarPlace(pos) {
  const el = rcBarEl; if (!el) return;
  if (!pos) { ["left", "top", "bottom", "transform", "width"].forEach((k) => (el.style[k] = "")); el.classList.remove("mm-rcb-moved"); return; }
  el.classList.add("mm-rcb-moved"); el.style.transform = "none"; el.style.bottom = "auto"; el.style.left = pos.l + "px"; el.style.top = pos.t + "px"; rcBarClamp();
}
function rcMin(force) {
  const el = rcBarEl; if (!el) return; const on = force != null ? !!force : !el.classList.contains("mm-rcb-min");
  el.classList.toggle("mm-rcb-min", on); rcLs("mm_rc_min", on ? "1" : null);
  const b = el.querySelector('[data-rc="min"]'); if (b) { b.innerHTML = ico(on ? "expand" : "minus"); b.setAttribute("aria-label", on ? "Mở rộng thanh ghi âm" : "Thu nhỏ thanh ghi âm"); b.setAttribute("aria-expanded", String(!on)); }
  // thu nhỏ → rộng theo nội dung; nếu đã kéo đi chỗ khác thì giữ nguyên góc trên-trái
  if (el.classList.contains("mm-rcb-moved")) { el.style.width = on ? "auto" : ""; rcBarClamp(); }
}
function rcBarInit(el) {
  let st = null;
  const host = rcHost();
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (e.target.closest("button,select,input,a")) return;
    const r = el.getBoundingClientRect(), hr = host.getBoundingClientRect();
    st = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x: e.clientX, y: e.clientY, hl: hr.left, ht: hr.top, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
  });
  el.addEventListener("pointermove", (e) => {
    if (!st || e.pointerId !== st.id) return;
    if (!st.moved && Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) < 5) return;
    if (!st.moved) { st.moved = true; el.classList.add("mm-rcb-drag"); if (el.style.width === "") el.style.width = el.offsetWidth + "px"; }
    rcBarPlace({ l: e.clientX - st.hl - st.dx, t: e.clientY - st.ht - st.dy });
    e.preventDefault();
  });
  const end = (e) => {
    if (!st || e.pointerId !== st.id) return; el.classList.remove("mm-rcb-drag");
    if (st.moved) rcLs("mm_rc_pos", JSON.stringify({ l: Math.round(parseFloat(el.style.left)), t: Math.round(parseFloat(el.style.top)) }));
    st = null; try { el.releasePointerCapture(e.pointerId); } catch (er) { /* ignore */ }
  };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  el.addEventListener("dblclick", (e) => { if (e.target.closest("button,select,input,a")) return; reset(); });
  const reset = () => { rcLs("mm_rc_pos", null); rcBarPlace(null); if (el.classList.contains("mm-rcb-min")) el.style.width = ""; };
  el.addEventListener("keydown", (e) => { if (e.key === "Escape" && el.classList.contains("mm-rcb-min") === false && e.target.closest(".mm-rcb-minb")) rcMin(true); });
  // khôi phục vị trí / trạng thái đã lưu
  if (rcLs("mm_rc_min") === "1") rcMin(true);
  try { const pos = JSON.parse(rcLs("mm_rc_pos") || "null"); if (pos && isFinite(pos.l) && isFinite(pos.t)) { if (!el.classList.contains("mm-rcb-min")) el.style.width = el.offsetWidth + "px"; rcBarPlace(pos); if (el.classList.contains("mm-rcb-min")) el.style.width = "auto"; } } catch (er) { /* ignore */ }
  window.addEventListener("resize", rcBarClamp);
}
/* Màn hình đen khi ghi âm: phủ đen toàn màn hình (máy vẫn sáng nhưng tối đen, giữ chế độ không tự khóa) — chạm 2 lần / phím Esc để bật lại */
let rcDarkEl = null;
function rcDarkOn() {
  const R = S.rcRec; if (!R || rcDarkEl) return;
  const el = rcDarkEl = document.createElement("div"); el.className = "mm-rcdark"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Màn hình đen — đang ghi âm");
  el.innerHTML = '<div class="mm-rcdark-c"><span class="mm-rcdark-dot"></span><b class="mm-rcdark-t">0:00</b></div><div class="mm-rcdark-h">Đang ghi âm · chạm 2 lần để bật lại màn hình</div><button type="button" class="mm-rcdark-stop">Dừng &amp; lưu</button>';
  document.body.appendChild(el);
  let last = 0;
  el.addEventListener("pointerdown", (e) => { if (e.target.closest(".mm-rcdark-stop")) return; const n = Date.now(); if (n - last < 500) rcDarkOff(); last = n; });
  el.querySelector(".mm-rcdark-stop").addEventListener("click", () => { rcStop(); });
  el._k = (e) => { if (e.key === "Escape") rcDarkOff(); }; document.addEventListener("keydown", el._k);
  rcDarkTick();
}
function rcDarkOff() { if (!rcDarkEl) return; document.removeEventListener("keydown", rcDarkEl._k); rcDarkEl.remove(); rcDarkEl = null; }
function rcDarkTick() { const R = S.rcRec; if (!rcDarkEl || !R || !R.rec) return; const t = rcDarkEl.querySelector(".mm-rcdark-t"); if (t) t.textContent = rcF(R.rec.elapsed()); rcDarkEl.classList.toggle("mm-rcdark-p", !!R.rec.paused); }
function rcHint() {
  const R = S.rcRec, h = rcBarEl && rcBarEl.querySelector(".mm-rcb-hint"); if (!h || !R) return;
  const show = !!(R.rec && R.rec.sttOn && R.dev); h.hidden = !show; h.textContent = show ? "Lưu ý: âm thanh lấy từ micro bạn chọn; chữ tự động vẫn nghe từ micro mặc định của hệ thống." : "";
}
function rcLive() {
  const R = S.rcRec, b = rcBarEl && rcBarEl.querySelector(".mm-rcb-live"); if (!b || !R) return;
  const last = R.segs.length ? R.segs[R.segs.length - 1][2] : "";
  b.textContent = R.interim || (R.rec && !R.rec.sttOn ? "Chỉ ghi âm và dòng thời gian (chưa có chữ tự động trên trình duyệt này)." : R.rec && R.rec.paused ? "Đang tạm dừng" : last ? "“" + last + "”" : "Hãy nói, lời thoại sẽ hiện ở đây…");
}
function rcTickBar() {
  const R = S.rcRec; if (!R || !rcBarEl) return;
  const t = R.rec ? R.rec.elapsed() : 0, p = R.rec && R.rec.paused;
  const te = rcBarEl.querySelector(".mm-rcb-t"); if (te) te.textContent = rcF(t);
  const st = rcBarEl.querySelector(".mm-rcb-st"); if (st) st.textContent = !R.rec ? "Đang mở micro…" : p ? "Tạm dừng" : "Đang ghi";
  rcBarEl.dataset.paused = p ? "1" : "0";
  const pb = rcBarEl.querySelector('[data-rc="pause"]'); if (pb && R.rec) pb.innerHTML = ico(p ? "play" : "pause");
  const tb = q('[data-act="rec"]'); if (tb) { const l = tb.querySelector(".mm-lbl"); if (l) l.textContent = rcF(t); }
  rcHint(); rcDarkTick();
}
function rcPause() { const R = S.rcRec; if (!R || !R.rec) return; if (R.rec.paused) R.rec.resume(); else R.rec.pause(); rcTickBar(); rcLive(); }
function rcTick() {
  const R = S.rcRec; if (!R || R.tickQ || !R.rec) return;
  R.tickQ = requestAnimationFrame(() => { R.tickQ = 0; rcDiff(); });
}
function rcDiff() {
  const R = S.rcRec; if (!R || !R.rec || !S.doc || S.doc.id !== R.mapId) return;
  const t = +R.rec.elapsed().toFixed(1), sh = rcSheetId(); const cur = rcSig();
  if (sh !== R.sheet) { R.shs.push([t, sh]); R.sheet = sh; R.base = new Set(cur.keys()); R.sigs = cur; return; }   // đổi sang map con khác: coi nội dung của nó là có sẵn
  cur.forEach((sig, k) => {
    const prev = R.sigs.get(k);
    if (prev === undefined) {
      if (!R.base.has(k) && R.born[k] === undefined) { R.born[k] = t; if (k[0] === "s" && R.lastDown >= 0 && t - R.lastDown >= 0.15 && t - R.lastDown <= 25) R.sd[k] = +R.lastDown.toFixed(1); }
    } else if (prev !== sig) {
      if (k[0] === "s" && R.born[k] !== undefined && t - R.born[k] < 0.4) return;
      if (t - (R.lastMod[k] == null ? -9 : R.lastMod[k]) > 1.5 && R.mods.length < 900) { R.mods.push([t, k]); R.lastMod[k] = t; }
    }
  });
  R.sigs = cur;
}
async function rcStop() { const R = S.rcRec; if (R) return rcFinish(R, true); }
async function rcFinish(R, userStop) {
  if (!R || R.stopping) return; R.stopping = true; clearInterval(R.timer);
  try { rcDiff(); } catch (e) { /* ignore */ }
  let res = null;
  try { res = R.rec ? await R.rec.stop() : null; } catch (e) { toast(e.message || "Không lưu được bản ghi", "error", 5000); }
  if (S.rcRec === R) S.rcRec = null;
  rcDarkOff(); rcRenderBar(false); rcBtnSync();
  if (res) {
    const live = S.doc && S.doc.id === R.mapId ? S.doc : null, d = live || window.TisaStore.get(mapKey(R.mapId));
    const alive = (k) => { if (!d || !d.nodes) return true; if (k[0] === "n") return !!d.nodes[k.slice(2)]; if (k[0] === "s") return (d.strokes || []).some((s) => s && s.id === k.slice(2)); return (d.rels || []).some((r) => r && r.id === k.slice(2)); };
    const born = {}; Object.keys(R.born).forEach((k) => { if (alive(k)) born[k] = R.born[k]; });
    const sd = {}; Object.keys(R.sd).forEach((k) => { if (born[k] !== undefined) sd[k] = R.sd[k]; });
    const mods = R.mods.filter((m) => alive(m[1]));
    const data = { m: R.mapId, ts: Date.now(), d: +res.d.toFixed(1), sh: R.shs.length ? R.shs : undefined, sh0: R.sheet0 || undefined, born, sd, mods, segs: R.segs };
    let js = JSON.stringify(data); if (js.length > 380000) { data.mods = []; js = JSON.stringify(data); }
    while (js.length > 380000 && data.segs.length > 20) { data.segs = data.segs.filter((x, i) => i % 2 === 0); js = JSON.stringify(data); }
    try { window.TisaStore.set(rcKey(res.id), data); } catch (e) { console.error(e); }
    const ent = { a: res.id, ts: data.ts, d: Math.round(res.d) };
    if (live) { live.rc = (live.rc || []).concat(ent).slice(-30); touch(); } else if (d) { d.rc = (d.rc || []).concat(ent).slice(-30); window.TisaStore.set(mapKey(R.mapId), d); }
    toast("Đã lưu bản ghi " + rcF(res.d) + " — bấm “Ghi âm” để nghe lại", "ok", 4500);
  } else if (R.rec) toast("Bản ghi quá ngắn nên chưa được lưu", "info");
  syncUI();
}
async function rcCancel() {
  const R = S.rcRec; if (!R) return;
  const ok = await window.TisaUI.confirm({ title: "Hủy bản ghi này?", message: "Âm thanh và lịch sử thời gian vừa ghi sẽ bị bỏ. Nội dung sơ đồ vẫn giữ nguyên.", okText: "Hủy bản ghi", danger: true });
  if (!ok || S.rcRec !== R) return;
  clearInterval(R.timer); S.rcRec = null; if (R.rec) R.rec.cancel(); rcDarkOff(); rcRenderBar(false); rcBtnSync();
  syncUI();
}

/* ======================== NGHE LẠI (diễn lại theo thời gian) ======================== */
function rcKeyOfEl(t) { if (!t || !t.closest) return null; const g = t.closest("[data-id],[data-sid],[data-rid]"); if (!g) return null; return g.dataset.id ? "n:" + g.dataset.id : g.dataset.sid ? "s:" + g.dataset.sid : "r:" + g.dataset.rid; }
function rcElsOf(k) {
  const id = k.slice(2); const out = [];
  if (k[0] === "n") {
    const n = S.svgNodes && S.svgNodes.querySelector(`g.mm-node[data-id="${id}"]`); if (n) out.push(n);
    const l = S.svgLinks && S.svgLinks.querySelector(`[data-lk="${id}"]`); if (l) out.push(l);
  } else if (k[0] === "s") {
    S.svgStrokes && S.svgStrokes.querySelectorAll(`[data-sid="${id}"]`).forEach((e) => { if (!e.parentElement || !e.parentElement.closest("[data-sid]")) out.push(e); });
  } else { const r = S.root.querySelector(`.mm-rel[data-rid="${id}"]`); if (r) out.push(r); }
  return out;
}
function rcLabelOf(k) {
  const id = k.slice(2), d = S.doc;
  if (k[0] === "n") { const n = d.nodes[id]; return n ? String(n.t || "").replace(/\s+/g, " ").trim().slice(0, 36) || "Nhánh" : ""; }
  if (k[0] === "s") { const s = (d.strokes || []).find((x) => x && x.id === id); if (!s) return ""; if (s.k === "text") return String(s.t || "").replace(/\s+/g, " ").trim().slice(0, 36) || "Chữ"; return s.k === "img" ? "Hình ảnh" : s.k === "vid" ? "Video" : "Nét vẽ"; }
  return "Dây nối";
}
function rcPaintEl(e, ghost, mode) {
  if (ghost) { e.style.opacity = mode === "hide" ? "0" : "0.12"; e.style.pointerEvents = mode === "hide" ? "none" : ""; }
  else { e.style.opacity = ""; e.style.pointerEvents = ""; }
}
function rcPaintKeys(keys, ghost) { const P = S.rcPlay; if (!P) return; keys.forEach((k) => rcElsOf(k).forEach((e) => rcPaintEl(e, ghost, P.mode))); }
function rcRepaint() {
  const P = S.rcPlay; if (!P) return;
  rcPaintKeys(P.sorted.slice(P.idx).map((x) => x[1]), true);
  rcStrokeProg(P.pl.time, true);
}
/* nét vẽ chạy theo lời nói: từ lúc đặt bút tới lúc nhấc bút */
function rcStrokeProg(T, force) {
  const P = S.rcPlay; if (!P) return; const sd = P.data.sd || {}, born = P.data.born;
  const act = [];
  Object.keys(sd).forEach((k) => { const b = born[k], s0 = sd[k]; if (b != null && T >= s0 && T < b) act.push(k); });
  const was = P.live || [];
  was.forEach((k) => { if (!act.includes(k)) { rcElsOf(k).forEach((e) => { if (e.tagName === "path") { e.style.strokeDasharray = ""; e.style.strokeDashoffset = ""; e.removeAttribute("pathLength"); e.style.transition = ""; } }); } });
  act.forEach((k) => {
    const p = clamp((T - sd[k]) / Math.max(0.05, born[k] - sd[k]), 0, 1);
    rcElsOf(k).forEach((e) => { if (e.tagName !== "path") return; e.setAttribute("pathLength", "1"); e.style.opacity = ""; e.style.strokeDasharray = "1 1"; e.style.strokeDashoffset = String(1 - p); e.style.transition = "none"; });
  });
  P.live = act;
}
function rcApply(T, force, forward) {
  const P = S.rcPlay; if (!P) return;
  const arr = P.sorted; let lo = 0, hi = arr.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid][0] <= T) lo = mid + 1; else hi = mid; }
  const idx = lo, prev = P.idx;
  if (force) { P.idx = idx; rcPaintKeys(arr.slice(0, idx).map((x) => x[1]), false); rcPaintKeys(arr.slice(idx).map((x) => x[1]), true); }
  else if (idx > prev) {
    P.idx = idx; const ks = arr.slice(prev, idx).map((x) => x[1]); rcPaintKeys(ks, false);
    if (forward && idx - prev <= 3 && Date.now() - P.tPan > 700) { const nk = ks.find((k) => k[0] === "n" && S.L[k.slice(2)]); if (nk) { P.tPan = Date.now(); ensureVisible(nk.slice(2)); } }
  } else if (idx < prev) { P.idx = idx; rcPaintKeys(arr.slice(idx, prev).map((x) => x[1]), true); }
  rcStrokeProg(T, force);
  // sửa nhánh có sẵn: nháy sáng khi lời nói chạm tới thời điểm sửa
  if (forward) {
    const ms = P.data.mods || [];
    while (P.mi < ms.length && ms[P.mi][0] <= T) { if (T - ms[P.mi][0] < 1.6) rcPulse(ms[P.mi][1]); P.mi++; }
  } else { let i = 0; while (i < (P.data.mods || []).length && P.data.mods[i][0] <= T) i++; P.mi = i; }
  // đổi map con theo thời gian
  const shs = P.data.sh; if (shs && shs.length && force !== "noSheet") {
    let want = P.sh0; for (const x of shs) { if (x[0] <= T) want = x[1]; else break; }
    if (want !== undefined && want !== null && want !== rcSheetId() && Date.now() - (P.tSheet || 0) > 400) { P.tSheet = Date.now(); if (switchSheet(want, { focus: false })) { S.sel = null; rcRepaint(); } }
  }
}
function rcPulse(k) { rcElsOf(k).forEach((e) => { if (e.tagName === "path" && k[0] === "n") return; e.classList.remove("mm-rc-pulse"); void e.getBoundingClientRect(); e.classList.add("mm-rc-pulse"); setTimeout(() => e.classList.remove("mm-rc-pulse"), 1100); }); }

async function rcOpenPlay(a) {
  const d = S.doc; if (!d || S.rcPlay) return; const ent = (d.rc || []).find((x) => x.a === a); if (!ent) return;
  if (S.rcRec) return toast("Hãy dừng ghi âm trước khi nghe lại", "info");
  if (S.present) return toast("Hãy thoát chế độ trình chiếu trước khi nghe lại", "info");
  if (!window.TisaAudio.has(a)) return toast("Âm thanh này chưa có trên máy này (đang tải về). Thử lại sau ít phút.", "info", 4500);
  const data = window.TisaStore.get(rcKey(a)); if (!data || !data.born) return toast("Chưa có dữ liệu thời gian của bản ghi này trên máy này (đang đồng bộ). Thử lại sau ít phút.", "info", 4500);
  stopEdit(true); stopTextEdit(true); if (S.relEdit) stopRelEdit(true); if (S.mode !== "select") setMode("select");
  S.sel = null; S.selText = null; S.panelOpen = false;
  let rate = 1, mode = "dim"; try { rate = +localStorage.getItem("mm_rc_rate") || 1; mode = localStorage.getItem("mm_rc_mode") === "hide" ? "hide" : "dim"; } catch (e) { /* ignore */ }
  const sorted = Object.keys(data.born).map((k) => [data.born[k], k]).sort((x, y) => x[0] - y[0]);
  const P = S.rcPlay = { keyH: rcKeyDown, a, ent, data, pl: window.TisaAudio.player(), mode, rate, sorted, idx: 0, mi: 0, live: [], tPan: 0, raf: 0, segs: (data.segs || []).slice().sort((x, y) => x[0] - y[0]), sg: -1, sh0: (data.sh0 !== undefined ? data.sh0 : rcSheetId()), lastT: 0, ready: false };
  if (data.sh && data.sh.length && data.sh0 === undefined) P.sh0 = rcSheetId();
  document.addEventListener("keydown", P.keyH, true);
  S.root.classList.add("mm-rc-on"); rcBuildPlayer(); rcBtnSync(); syncUI(); renderAll();
  const ok = await P.pl.load(a, ent.d);
  if (S.rcPlay !== P) return;
  if (!ok) { toast("Không mở được file âm thanh", "error"); return rcClosePlay(); }
  P.pl.rate(P.rate); P.ready = true; P.idx = 0; rcApply(0, true); rcRenderUi(true);
  P.pl.el.addEventListener("ended", () => rcRenderUi(true));
  try { await P.pl.play(); } catch (e) { /* bị chặn tự phát: người dùng bấm ▶ */ }
  P.raf = requestAnimationFrame(rcLoop);
  
}
function rcClosePlay(silent) {
  const P = S.rcPlay; if (!P) return;
  cancelAnimationFrame(P.raf); S.rcPlay = null;
  try { P.pl.pause(); P.pl.unload(); } catch (e) { /* ignore */ }
  if (P.keyH) document.removeEventListener("keydown", P.keyH, true);
  if (rcPlayEl) { rcPlayEl.remove(); rcPlayEl = null; } if (rcTxEl) { rcTxEl.remove(); rcTxEl = null; }
  S.root.classList.remove("mm-rc-on"); rcBtnSync();
  S.root.querySelectorAll(".mm-nodes>g,[data-lk],.mm-strokes [data-sid],.mm-rel").forEach((e) => { e.style.opacity = ""; e.style.pointerEvents = ""; e.style.strokeDasharray = ""; e.style.strokeDashoffset = ""; e.style.transition = ""; if (e.hasAttribute("pathLength")) e.removeAttribute("pathLength"); e.classList.remove("mm-rc-pulse"); });
  if (!silent) { S.panelOpen = !isPhone(); syncUI(); renderAll(); }
}
function rcBuildPlayer() {
  const P = S.rcPlay, host = rcHost(); if (!P || !host) return;
  const el = rcPlayEl = document.createElement("div"); el.className = "mm-rcplay"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "Nghe lại bản ghi");
  const dur = P.ent.d || 1;
  const marks = P.sorted.filter((x) => x[1][0] === "n" || x[1][0] === "s").map((x) => x); const step = marks.length > 300 ? Math.ceil(marks.length / 300) : 1;
  const mk = marks.filter((x, i) => i % step === 0).map((x) => `<i style="left:${(Math.min(1, x[0] / dur) * 100).toFixed(2)}%" title="${esc(rcF(x[0]) + " · " + rcLabelOf(x[1]))}"></i>`).join("");
  el.innerHTML = `<div class="mm-rcpl-cap" aria-live="off"><span class="mm-rcpl-txt"></span></div>
    <div class="mm-rcpl-r">
      <button type="button" class="mm-rcpl-play" data-rc="toggle" aria-label="Phát / dừng">${ico("play")}</button>
      <div class="mm-rcpl-mid"><div class="mm-rcpl-track"><div class="mm-rcpl-marks">${mk}</div><input type="range" class="mm-rcpl-sk" min="0" max="1000" value="0" step="1" aria-label="Tua bản ghi"></div>
        <div class="mm-rcpl-sub"><span class="mm-rcpl-ti">0:00 / ${rcF(dur)}</span><span class="mm-rcpl-nm">${esc(P.ent.n || "Bản ghi")} · ${rcDate(P.ent.ts)}</span></div></div>
      <button type="button" class="mm-rcpl-b mm-rcpl-sp" data-rc="speed" title="Tốc độ phát" aria-label="Tốc độ phát">${P.rate}×</button>
      <button type="button" class="mm-rcpl-b mm-rcpl-md" data-rc="mode" title="Phần chưa tới: làm mờ / ẩn hẳn" aria-label="Chế độ hiển thị phần chưa tới">${ico("eye")}<span>${P.mode === "hide" ? "Ẩn" : "Mờ"}</span></button>
      <button type="button" class="mm-rcpl-b" data-rc="tx" title="Lời thoại" aria-label="Lời thoại" ${P.segs.length ? "" : "disabled"}>${ico("txt")}</button>
      <button type="button" class="mm-rcpl-b mm-rcpl-x" data-rc="exit" title="Thoát chế độ nghe lại (Esc)" aria-label="Thoát nghe lại">${ico("close")}</button>
    </div>`;
  host.appendChild(el);
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-rc]"); if (!b) return; rcPlayAction(b.dataset.rc); });
  const sk = el.querySelector(".mm-rcpl-sk");
  sk.addEventListener("input", () => rcSeek((+sk.value / 1000) * (P.pl.dur || P.ent.d || 0), null, true));
}
function rcPlayAction(k) {
  const P = S.rcPlay; if (!P) return;
  if (k === "toggle") { if (P.pl.playing) P.pl.pause(); else { if (P.pl.time >= (P.pl.dur || 0) - 0.2) rcSeek(0, false); P.pl.play().catch(() => {}); } rcRenderUi(true); }
  else if (k === "speed") { P.rate = RC_RATES[(RC_RATES.indexOf(P.rate) + 1) % RC_RATES.length]; P.pl.rate(P.rate); try { localStorage.setItem("mm_rc_rate", String(P.rate)); } catch (e) {} const s = rcPlayEl.querySelector(".mm-rcpl-sp"); if (s) s.textContent = P.rate + "×"; }
  else if (k === "mode") { P.mode = P.mode === "hide" ? "dim" : "hide"; try { localStorage.setItem("mm_rc_mode", P.mode); } catch (e) {} const s = rcPlayEl.querySelector(".mm-rcpl-md span"); if (s) s.textContent = P.mode === "hide" ? "Ẩn" : "Mờ"; rcApply(P.pl.time, true); }
  else if (k === "tx") rcToggleTx();
  else if (k === "exit") rcClosePlay();
}
function rcSeek(t, play, fromSlider) {
  const P = S.rcPlay; if (!P) return; t = clamp(t, 0, P.pl.dur || P.ent.d || t);
  P.pl.seek(t); P.mi = 0; rcApply(t, true); rcRenderUi(true, fromSlider);
  if (play === true && !P.pl.playing) P.pl.play().catch(() => {});
}
function rcKeyDown(e) {
  const P = S.rcPlay; if (!P) return;
  const inBar = e.target && e.target.closest && (e.target.closest(".mm-rcplay") || e.target.closest(".mm-rctx"));
  const typing = e.target && /^(input|textarea|select)$/i.test(e.target.tagName) && e.target.type !== "range";
  if (typing) { if (e.key === "Escape") { e.target.blur(); e.stopPropagation(); } return; }
  const ctrl = e.ctrlKey || e.metaKey;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return rcClosePlay(); }
  if (e.key === " " || e.code === "Space") { e.preventDefault(); e.stopPropagation(); return rcPlayAction("toggle"); }
  if (e.key === "ArrowLeft" && !ctrl) { e.preventDefault(); e.stopPropagation(); return rcSeek(P.pl.time - 5); }
  if (e.key === "ArrowRight" && !ctrl) { e.preventDefault(); e.stopPropagation(); return rcSeek(P.pl.time + 5); }
  if (!inBar && S.root.offsetParent !== null) e.stopPropagation();   // chặn mọi phím sửa sơ đồ khi đang nghe lại
}
function rcLoop() {
  const P = S.rcPlay; if (!P) return;
  const T = P.pl.time, d = T - P.lastT;
  if (P.pl.playing && d !== 0) rcApply(T, false, d > 0 && d < 1.5);
  P.lastT = T; rcRenderUi(false);
  P.raf = requestAnimationFrame(rcLoop);
}
let rcUiT = 0;
function rcRenderUi(force, fromSlider) {
  const P = S.rcPlay, el = rcPlayEl; if (!P || !el) return;
  const now = performance.now(); if (!force && now - rcUiT < 90) return; rcUiT = now;
  const dur = P.pl.dur || P.ent.d || 1, T = P.pl.time;
  const ti = el.querySelector(".mm-rcpl-ti"); if (ti) ti.textContent = rcF(T) + " / " + rcF(dur);
  const sk = el.querySelector(".mm-rcpl-sk"); if (sk && !fromSlider && document.activeElement !== sk) sk.value = Math.round(Math.min(1, T / dur) * 1000);
  const pb = el.querySelector(".mm-rcpl-play"); if (pb) { const k = P.pl.playing ? "pause" : "play"; if (pb.dataset.k !== k) { pb.dataset.k = k; pb.innerHTML = ico(k); } }
  // lời thoại
  const sg = P.segs; let ix = -1; for (let i = 0; i < sg.length; i++) { if (sg[i][0] <= T + 0.15) ix = i; else break; }
  if (ix >= 0 && T > sg[ix][1] + 2.2) ix = -1;
  const cap = el.querySelector(".mm-rcpl-txt");
  if (cap) {
    if (ix < 0) { if (P.sg !== -1 || force) { cap.innerHTML = sg.length ? `<span class="mm-rcpl-idle">…</span>` : `<span class="mm-rcpl-idle">Bản ghi này không có lời thoại bằng chữ</span>`; } }
    else {
      const s = sg[ix], words = String(s[2]).split(/\s+/), p = clamp((T - s[0]) / Math.max(0.6, s[1] - s[0]), 0, 1), n = Math.round(p * words.length);
      const key = ix + ":" + n; if (cap.dataset.k !== key) { cap.dataset.k = key; cap.innerHTML = `<span class="mm-rcpl-done">${esc(words.slice(0, n).join(" "))}</span> ${esc(words.slice(n).join(" "))}`; }
    }
  }
  if (ix !== P.sg) { P.sg = ix; if (rcTxEl) rcTxHi(); }
}

/* bảng lời thoại: bấm để nhảy tới + tìm từ khóa */
function rcToggleTx() {
  if (rcTxEl) { rcTxEl.remove(); rcTxEl = null; return; }
  const P = S.rcPlay, host = rcHost(); if (!P || !host) return;
  const el = rcTxEl = document.createElement("aside"); el.className = "mm-rctx"; el.setAttribute("aria-label", "Lời thoại");
  el.innerHTML = `<div class="mm-rctx-h"><b>Lời thoại</b><button type="button" class="mm-btn" data-rc="txclose" aria-label="Đóng">${ico("close")}</button></div>
    <input type="search" class="mm-rctx-q" placeholder="Tìm từ khóa trong lời thoại…" aria-label="Tìm từ khóa" autocomplete="off">
    <div class="mm-rctx-l"></div>`;
  host.appendChild(el);
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-rc]"); if (b && b.dataset.rc === "txclose") return rcToggleTx(); const li = e.target.closest("[data-t]"); if (li) rcSeek(+li.dataset.t, true); });
  el.querySelector(".mm-rctx-q").addEventListener("input", (e) => rcTxList(e.target.value));
  rcTxList("");
}
function rcTxList(qs) {
  const P = S.rcPlay, l = rcTxEl && rcTxEl.querySelector(".mm-rctx-l"); if (!P || !l) return;
  const w = rcNoAcc(qs).trim().split(/\s+/).filter(Boolean);
  const rows = P.segs.map((s, i) => ({ s, i })).filter((r) => !w.length || w.every((x) => rcNoAcc(r.s[2]).includes(x)));
  l.innerHTML = rows.length ? rows.map((r) => `<button type="button" class="mm-rctx-i" data-t="${Math.max(0, r.s[0] - 0.1)}" data-i="${r.i}"><span class="mm-rctx-c">${rcF(r.s[0])}</span><span class="mm-rctx-x">${esc(r.s[2])}</span></button>`).join("") : `<div class="mm-rctx-none">Không thấy từ khóa này trong lời thoại.</div>`;
  rcTxHi();
}
function rcTxHi() {
  const P = S.rcPlay, l = rcTxEl && rcTxEl.querySelector(".mm-rctx-l"); if (!P || !l) return;
  const cur = l.querySelector(".on"); if (cur) cur.classList.remove("on");
  const n = l.querySelector(`[data-i="${P.sg}"]`); if (n) { n.classList.add("on"); const r = n.getBoundingClientRect(), lr = l.getBoundingClientRect(); if (r.top < lr.top || r.bottom > lr.bottom) n.scrollIntoView({ block: "center" }); }
}

/* bấm vào nhánh / nét vẽ khi đang nghe lại → nghe đúng đoạn lúc đó */
function rcCvDown(e) {
  const P = S.rcPlay; if (!P) return;
  const k = rcKeyOfEl(e.target); if (!k) return;
  e.stopPropagation(); e.preventDefault();
  const b = P.data.born[k]; if (b != null) rcSeek(Math.max(0, (P.data.sd && P.data.sd[k] != null ? P.data.sd[k] : b) - 1), true);
}
function rcBeforeOpen(id) {
  if (S.rcPlay) rcClosePlay(true);
  if (S.rcRec && S.rcRec.mapId !== id) { rcFinish(S.rcRec, true); }
  rcClosePop();
}
function rcInit() {
  if (!rcOK()) return;
  S.cv.addEventListener("pointerdown", (e) => { const R = S.rcRec; if (R && R.rec && S.mode === "draw") R.lastDown = R.rec.elapsed(); }, true);
  S.cv.addEventListener("pointerdown", rcCvDown, true);
  S.cv.addEventListener("dblclick", (e) => { if (S.rcPlay) { e.stopPropagation(); e.preventDefault(); } }, true);
  S.cv.addEventListener("contextmenu", (e) => { if (S.rcPlay) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener("pointerdown", (e) => { if (rcPopEl && !e.target.closest(".mm-rcpop") && !e.target.closest('[data-act="rec"]')) rcClosePop(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && rcPopEl) { rcClosePop(); e.stopPropagation(); } }, true);
  window.addEventListener("beforeunload", (e) => { if (S.rcRec) { e.preventDefault(); e.returnValue = ""; } });
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener("devicechange", () => { const s = (rcBarEl || rcPopEl) && (rcBarEl || rcPopEl).querySelector("select"); if (s) { const v = s.value; rcFillDevs(s, v); } });
  window.TisaAudio.onChange(() => { if (rcPopEl) { const l = rcPopEl.querySelector(".mm-rcp-list"); if (l && S.doc) { const list = (S.doc.rc || []).slice().reverse(); l.innerHTML = list.length ? `<div class="mm-rcp-lh">Bản ghi của sơ đồ này</div>` + list.map((x, i) => rcItemHtml(x, list.length - i)).join("") : ""; } } });
  if (window.__mmDbg) Object.assign(window.__mmDbg, { rcStart, rcStop, rcFinish, rcOpenPlay, rcClosePlay, rcSeek, rcApply, rcSig, rcDiff });
}
/* ===================== Thanh thao tác nhánh cho CẢM ỨNG (p7nb.js) =====================
   Điện thoại / iPad không có phím Tab / Enter / Delete: chạm vào một nhánh thì hiện thanh nhỏ nổi ngay trên thanh Map phía dưới:
   [+ Con] [+ Cùng cấp] [Sửa chữ] [Định dạng] [Thu gọn/Mở] [Xóa]. Chỉ hiện với màn hình cảm ứng (pointer:coarse), không hiện khi đang gõ,
   đang trình chiếu / nghe lại, đang vẽ tay, hoặc đang mở bảng Định dạng. */
Object.assign(ICONS, { edit: "M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17zM14 7l3 3", fold: "M5 9l7 7 7-7", unfold: "M5 15l7-7 7 7" });
function nabOK() { return !S.embed && window.matchMedia && window.matchMedia("(pointer:coarse)").matches; }
function nabInit() {
  if (!nabOK() || S.nab) return;
  const el = document.createElement("div"); el.className = "mm-nab"; el.hidden = true; el.setAttribute("role", "toolbar"); el.setAttribute("aria-label", "Thao tác với nhánh đang chọn");
  const B = (k, ic, t, sh) => `<button type="button" class="mm-nab-b" data-nb="${k}" aria-label="${t}">${ico(ic)}<span>${sh || t}</span></button>`;
  el.innerHTML = B("child", "child", "Nhánh con", "Con") + B("sibling", "sib", "Cùng cấp") + B("edit", "edit", "Sửa chữ", "Sửa") + B("paste", "copy", "Dán chữ vào nhánh", "Dán") + B("fmt", "style", "Định dạng") + B("fold", "fold", "Thu gọn") + B("del", "trash", "Xóa");
  (S.root.querySelector(".mm-main") || S.root).appendChild(el); S.nab = el;
  // giữ focus ở khung vẽ: bấm nút không làm mất vùng chọn
  el.addEventListener("pointerdown", (e) => { if (e.target.closest(".mm-nab-b")) e.preventDefault(); });
  el.addEventListener("click", (e) => {
    const b = e.target.closest(".mm-nab-b"); if (!b || b.disabled || !S.doc) return; const id = S.sel, k = b.dataset.nb;
    if (!id || !S.doc.nodes[id]) return;
    if (k === "child") addChild(id);
    else if (k === "sibling") addSibling(id);
    else if (k === "edit") startEdit(id, false);
    else if (k === "paste") cmPasteClipText(id);
    else if (k === "fmt") { const t = q('[data-act="panel-toggle"]'); if (t) t.click(); }
    else if (k === "fold") toggleCollapse(id);
    else if (k === "del") deleteNode(id);
  });
  window.addEventListener("resize", () => nabSync());
}
function nabSync() {
  const el = S.nab; if (!el || !S.doc) return;
  const d = S.doc, id = S.sel, n = id && d.nodes[id];
  const show = !!n && !S.olOn && S.mode === "select" && !S.present && !S.editing && !S.rcPlay && !(S.panelOpen && isPhone()) && !S.flEd && !S.tedit && !msActive() && !S.fo && !S.fos && !S.rsel;
  el.hidden = !show; if (!show) return;
  const isRoot = id === d.rootId, has = n.ch && n.ch.length;
  const sib = el.querySelector('[data-nb="sibling"]'), fd = el.querySelector('[data-nb="fold"]');
  sib.disabled = isRoot; fd.hidden = !has; el.querySelector('[data-nb="fmt"]').setAttribute("aria-pressed", String(!!S.panelOpen));
  fd.querySelector("span").textContent = n.cl ? "Mở rộng" : "Thu gọn"; fd.querySelector("svg").innerHTML = '<path d="' + ICONS[n.cl ? "unfold" : "fold"] + '"/>';
  // đặt ngay trên cụm điều khiển dưới cùng (thanh Map + thu phóng), tránh đè lên
  const main = el.parentElement, mh = main.clientHeight; let top = mh;
  for (const sel of [".mm-sheets", ".mm-zoom"]) { const e = main.querySelector(sel); if (e && e.offsetParent !== null) top = Math.min(top, e.offsetTop); }
  el.style.bottom = (mh - top + 10) + "px";
}
/* Thanh công cụ dài hơn màn hình (iPad / điện thoại): vuốt ngang để chọn các công cụ ở phía bên kia.
   · CSS cảm ứng cho vùng cuộn nhận ngón tay (trước đây pointer-events:none nên iOS không cuộn được).
   · Dự phòng bằng JS: kéo ngón tay trên thanh → cuộn ngang (nếu trình duyệt đã tự cuộn thì nó gửi pointercancel và JS dừng).
   · Mờ dần mép trái / phải cho biết còn nút ở phía đó. */
function barScrollInit() {
  const BAR = ".mm-top,.mm-draw,.mm-tbar";
  const root = S.root; let st = null, swallow = 0;
  /* Máy tính: hai nút ‹ › ở hai đầu mỗi thanh (hiện khi còn công cụ bị khuất), thêm lăn chuột và kéo chuột để cuộn ngang. */
  const arrows = new WeakMap();
  const arrowFor = (el) => {
    let a = arrows.get(el); if (a) return a;
    a = ["l", "r"].map((side) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "mm-barrow mm-barrow-" + side; b.hidden = true;
      b.setAttribute("aria-label", side === "l" ? "Xem công cụ bên trái" : "Xem công cụ bên phải");
      b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="' + (side === "l" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7") + '"/></svg>';
      b.addEventListener("pointerdown", (e) => { e.stopPropagation(); });
      b.addEventListener("click", (e) => { e.stopPropagation(); el.scrollBy({ left: (side === "l" ? -1 : 1) * Math.max(160, el.clientWidth * 0.6), behavior: "smooth" }); });
      el.parentElement.appendChild(b); return b;
    });
    arrows.set(el, a); return a;
  };
  const paint = (el) => {
    if (el.classList.contains("mm-top") && el.offsetParent !== null) root.style.setProperty("--mm-row2", (el.offsetTop + el.offsetHeight - 4) + "px"); /* thanh trên có thể xuống 2–3 hàng trên màn hình hẹp → hàng công cụ vẽ/hình bên dưới dời theo */
    const max = el.scrollWidth - el.clientWidth, l = el.scrollLeft > 4, r = el.scrollLeft < max - 4;
    el.classList.toggle("mm-bl", max > 6 && l); el.classList.toggle("mm-br", max > 6 && r);
    if (window.matchMedia && matchMedia("(pointer:coarse)").matches) return;
    const [bl, br] = arrowFor(el), vis = el.offsetParent !== null && max > 6, h = Math.max(30, el.offsetHeight - 14);
    [[bl, l, el.offsetLeft - 2], [br, r, el.offsetLeft + el.offsetWidth - 28]].forEach(([b, on, x]) => {
      b.hidden = !(vis && on); if (b.hidden) return;
      b.style.left = x + "px"; b.style.top = (el.offsetTop + 2) + "px"; b.style.height = h + "px";
    });
  };
  const all = () => root.querySelectorAll(BAR);
  const refresh = () => all().forEach(paint);
  root.addEventListener("scroll", (e) => { if (e.target.matches && e.target.matches(BAR)) paint(e.target); }, true);
  window.addEventListener("resize", refresh); setTimeout(refresh, 300); setTimeout(refresh, 1500);
  if (window.ResizeObserver) { const ro = new ResizeObserver(refresh); all().forEach((el) => { ro.observe(el); [...el.children].forEach((c) => ro.observe(c)); }); }
  root.addEventListener("wheel", (e) => {
    let el = e.target.closest && e.target.closest(BAR);
    if (!el) el = [...all()].find((b) => { if (b.offsetParent === null) return false; const r = b.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom - 8; });
    if (!el || el.scrollWidth <= el.clientWidth + 6) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (!d) return;
    e.preventDefault(); el.scrollLeft += d;
  }, { passive: false, capture: true });
  root.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const el = e.target.closest && e.target.closest(BAR); if (!el || el.scrollWidth <= el.clientWidth + 6) return;
    if (e.target.closest("input,select,textarea,[contenteditable],.mm-fob-w,.mm-fl-fa")) return;
    st = { el, id: e.pointerId, x: e.clientX, sl: el.scrollLeft, moved: false };
  }, true);
  root.addEventListener("pointermove", (e) => {
    if (!st || e.pointerId !== st.id) return;
    if (e.pointerType === "mouse" && e.buttons === 0) { st = null; return; }
    const dx = e.clientX - st.x;
    if (!st.moved && Math.abs(dx) < 8) return;
    st.moved = true; st.el.scrollLeft = st.sl - dx;
  }, true);
  const end = (e) => { if (!st || e.pointerId !== st.id) return; if (st.moved) swallow = Date.now() + 350; st = null; };
  root.addEventListener("pointerup", end, true); root.addEventListener("pointercancel", () => { st = null; }, true);
  root.addEventListener("click", (e) => { if (Date.now() < swallow && e.target.closest && e.target.closest(BAR)) { e.preventDefault(); e.stopPropagation(); } }, true);
}

/* ===================== Đường link của nhánh (n.url) =====================
   - n.url: link gắn thủ công (chỉ http/https/mailto/tel; gõ tên miền trần sẽ tự thêm https://)
   - Link tự nhận từ nội dung nhánh (n.t) và ghi chú (n.note) cũng được xem là "link gợi ý"
   - Nhánh có link hiện biểu tượng 🔗 (data-link) – bấm để mở; Ctrl/Cmd + bấm vào chữ cũng mở */
const URL_SCHEMES = /^(https?|mailto|tel)$/i;
const HOST_RE = /^(?:localhost|(?:[a-z0-9_-]+\.)+[a-z0-9-]{2,}|\d{1,3}(?:\.\d{1,3}){3}|\[[0-9a-f:.]+\])$/i;
/* Kiểm tra / chuẩn hóa link. Trả về {url, href} nếu hợp lệ; {err} nếu sai; {empty:true} nếu rỗng.
   url = chuỗi lưu trong sơ đồ (đã thêm https:// nếu cần); href = dạng ASCII chuẩn dùng cho PDF. */
function cleanUrl(raw) {
  const s = String(raw == null ? "" : raw).trim();
  if (!s) return { empty: true, err: "" };
  if (s.length > 2000) return { err: "Link quá dài (tối đa 2000 ký tự)." };
  if (/[\u0000-\u001f\u007f\s]/.test(s)) return { err: "Link không được chứa khoảng trắng." };
  let u = s; const m = /^([a-z][a-z0-9+.\-]*):(.*)$/i.exec(s);
  if (m) {
    const sch = m[1].toLowerCase(), rest = m[2];
    if (sch === "http" || sch === "https") { if (!/^\/\/[^\/?#]/.test(rest)) return { err: "Thiếu tên miền sau “" + sch + "://”." }; }
    else if (sch === "mailto") { if (!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}(?:\?.*)?$/.test(rest)) return { err: "Địa chỉ email chưa đúng." }; }
    else if (sch === "tel") { if (!/^\+?[0-9().\-;,#*]{3,}$/.test(rest)) return { err: "Số điện thoại chưa đúng." }; }
    else if ((sch === "localhost" || sch.indexOf(".") > 0) && /^\d{1,5}(?:[\/?#]|$)/.test(rest)) u = "https://" + s; // tên miền:cổng
    else return { err: "Chỉ cho phép link http, https, mailto, tel (không dùng “" + sch + ":”)." };
  } else if (s.slice(0, 2) === "//") u = "https:" + s;
  else if (/^[^\s@\/]+@[^\s@\/]+\.[a-z]{2,}$/i.test(s)) u = "mailto:" + s;
  else u = "https://" + s;
  let o; try { o = new URL(u); } catch (e) { return { err: "Link chưa đúng. Ví dụ: https://tisamedia.vn" }; }
  const proto = o.protocol.slice(0, -1);
  if (!URL_SCHEMES.test(proto)) return { err: "Chỉ cho phép link http, https, mailto, tel." };
  if ((proto === "http" || proto === "https") && !HOST_RE.test(o.hostname)) return { err: "Tên miền chưa đúng. Ví dụ: tisamedia.vn" };
  return { url: u, href: o.href };
}
const URL_FIND = /(?:https?:\/\/|www\.)[^\s<>"'`]+|(?:[a-z0-9-]+\.)+(?:com|vn|net|org|io|me|app|edu|gov|info|co|ly|tv|ai|dev|xyz|asia|shop|store|online|site|page|link|biz)(?::\d+)?(?:\/[^\s<>"'`]*)?(?![a-z0-9@-])/gi;
/* Tìm link nằm trong một đoạn văn bản (có http(s)://, www., hoặc tên miền thông dụng như tisamedia.vn) */
function detectUrls(text) {
  const t = String(text || ""); const out = [];
  if (t.indexOf(".") < 0) return out;
  URL_FIND.lastIndex = 0; let m;
  while ((m = URL_FIND.exec(t))) {
    const prev = m.index ? t.charAt(m.index - 1) : "";
    if (prev && /[a-z0-9@._\-\/]/i.test(prev)) continue; // nằm giữa một từ / địa chỉ email
    const raw = m[0].replace(/[.,;:!?)\]}»"'”’…]+$/, "");
    const r = cleanUrl(raw); if (r.url) out.push({ url: r.url, href: r.href });
  }
  return out;
}
const NO_LINKS = [];
const lkCache = new Map();
/* Mọi link của một nhánh, theo thứ tự ưu tiên: link gắn tay → trong chữ → trong ghi chú. */
function nodeLinks(n) {
  if (!n) return NO_LINKS;
  const u = n.url || "", t = n.t || "", nt = n.note || "";
  if (!u && t.indexOf(".") < 0 && nt.indexOf(".") < 0) return NO_LINKS;
  const key = u + "\u0001" + t + "\u0001" + nt; let v = lkCache.get(key); if (v) return v;
  v = []; const seen = new Set();
  const add = (o, src) => { if (!o || !o.url) return; const k = o.href.toLowerCase(); if (seen.has(k)) return; seen.add(k); v.push({ url: o.url, href: o.href, src }); };
  if (u) { const r = cleanUrl(u); if (r.url) add(r, "url"); }
  detectUrls(t).forEach((o) => add(o, "text")); detectUrls(nt).forEach((o) => add(o, "note"));
  if (lkCache.size > 4000) lkCache.clear(); lkCache.set(key, v); return v;
}
const primaryUrl = (n) => { const a = nodeLinks(n); return a.length ? a[0].url : ""; };

/* Mở link ở tab mới. Trong iframe sandbox có thể bị chặn → dùng thẻ <a target=_blank> tạm. */
function openLink(url) {
  const r = cleanUrl(url); if (!r.url) return false; const u = r.url;
  const isWeb = /^https?:/i.test(r.href);
  const viaAnchor = () => {
    const a = document.createElement("a"); a.href = u; a.rel = "noopener noreferrer"; if (isWeb) a.target = "_blank"; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
  };
  if (!isWeb) { viaAnchor(); return true; }
  let w = null; try { w = window.open(u, "_blank"); } catch (e) { w = null; }
  if (w) { try { w.opener = null; } catch (e) {} } else viaAnchor();
  return true;
}

/* Biểu tượng 🔗 trong nhánh (đặt sau biểu tượng ghi chú). exp=true: dùng khi xuất ảnh/SVG */
function linkBadgeSvg(url, x, cy, tc, id, exp) {
  const tip = esc(url) + (exp ? "" : " — bấm để mở");
  return `<g${exp ? "" : ` class="mm-linki" data-link="${id}"`} transform="translate(${x} ${cy - 7})"><title>${tip}</title><rect x="-1" y="-1" width="17" height="16" fill="transparent"/><g transform="scale(.66) translate(1 .5)"><path d="${ICONS.link}" fill="none" stroke="${tc}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}

/* ---- gắn / gỡ ---- */
function setNodeUrl(id, raw) {
  const n = S.doc && S.doc.nodes[id]; if (!n) return { err: "Hãy chọn một nhánh trước." };
  const r = cleanUrl(raw);
  if (r.empty) return { err: "Hãy nhập đường link." };
  if (r.err) return r;
  if (n.url === r.url) return r;
  pushUndo(); n.url = r.url; refresh(); touch(); syncUI(); return r;
}
function clearNodeUrl(id) {
  const n = S.doc && S.doc.nodes[id]; if (!n || !n.url) return false;
  pushUndo(); delete n.url; refresh(); touch(); syncUI(); return true;
}

function doSetUrl() {
  const inp = q(".mm-url"); if (!inp) return; const r = setNodeUrl(S.sel, inp.value);
  if (r.err) { linkMsg(r.err, "err"); inp.focus(); return; }
  inp.value = r.url; linkMsg("Đã gắn link.", "ok"); linkSync();
}

/* ---- giao diện trong bảng định dạng ---- */
const linkMsg = (txt, kind) => { const m = q(".mm-url-msg"); if (!m) return; m.textContent = txt || ""; m.dataset.k = kind || ""; };
const URL_HINT = "Dán link rồi bấm “Gắn”. Có thể gõ gọn như tisamedia.vn";
function linkPreviewMsg() {
  const inp = q(".mm-url"); if (!inp) return; const r = cleanUrl(inp.value);
  if (r.empty) return linkMsg(URL_HINT, "");
  if (r.err) return linkMsg(r.err, "err");
  linkMsg(r.url === inp.value.trim() ? "Link hợp lệ." : "Sẽ gắn: " + r.url, "ok");
}
function linkSync() {
  const sec = q(".mm-linksec"); if (!sec || !S.doc) return; const id = S.sel, n = id && S.doc.nodes[id]; if (!n) return;
  const inp = sec.querySelector(".mm-url");
  if (document.activeElement !== inp) { inp.value = n.url || ""; linkPreviewMsg(); if (!n.url) linkMsg(URL_HINT, ""); }
  sec.querySelector('[data-act="url-clear"]').disabled = !n.url;
  const all = nodeLinks(n); const c = sec.querySelector(".mm-url-cands");
  const cands = all.filter((o) => o.src !== "url" && o.url !== n.url).slice(0, 4);
  const src = { text: "trong chữ của nhánh", note: "trong ghi chú" };
  const html = cands.length ? "<small>Link tìm thấy:</small>" + cands.map((o) => `<button class="mm-url-cand" data-act="url-use" data-v="${esc(o.url)}" title="Gắn link này cho nhánh">${ico("link", 2)}<span>${esc(o.url)}</span><i>${src[o.src]}</i></button>`).join("") : "";
  if (c.dataset.h !== html) { c.dataset.h = html; c.innerHTML = html; } // không dựng lại nếu không đổi (tránh mất sự kiện click khi ô ghi chú mất focus)
}
function linkInit() {
  if (q(".mm-linksec")) return;
  const noteSec = q(".mm-note") && q(".mm-note").closest("section");
  const sec = document.createElement("section"); sec.className = "mm-linksec";
  sec.innerHTML = `<h4>Đường link <small>(bấm biểu tượng 🔗 trên nhánh để mở)</small></h4>
    <div class="mm-row"><input class="mm-url" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="2000" placeholder="https://… hoặc tisamedia.vn" aria-label="Đường link của nhánh" aria-describedby="mm-url-msg">
    <button class="mm-btn2" data-act="url-set" title="Gắn link cho nhánh (Enter)">Gắn</button><button class="mm-btn2" data-act="url-clear" title="Gỡ link khỏi nhánh">Gỡ</button></div>
    <small class="mm-hint mm-url-msg" id="mm-url-msg" role="status" aria-live="polite"></small>
    <div class="mm-url-cands"></div>`;
  if (noteSec) noteSec.parentNode.insertBefore(sec, noteSec); else q(".mm-pb").appendChild(sec);
  const inp = sec.querySelector(".mm-url");
  inp.addEventListener("input", linkPreviewMsg);
  inp.addEventListener("keydown", (e) => {
    e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter") { e.preventDefault(); doSetUrl(); } else if (e.key === "Escape") { e.preventDefault(); inp.value = (S.doc.nodes[S.sel] || {}).url || ""; linkPreviewMsg(); inp.blur(); }
  });
  inp.addEventListener("pointerdown", (e) => e.stopPropagation());
  let nt = 0; const note = q(".mm-note"); if (note) note.addEventListener("input", () => { clearTimeout(nt); nt = setTimeout(linkSync, 250); });
  // mục xuất PDF trong menu "Xuất" (đặt ngay sau SVG)
  const menu = q(".mm-menu");
  if (menu && !menu.querySelector('[data-act="exp-pdf"]')) {
    const b = document.createElement("button"); b.setAttribute("role", "menuitem"); b.dataset.act = "exp-pdf"; b.textContent = "PDF (nét cao, bấm được link)";
    const svgB = menu.querySelector('[data-act="exp-svg"]'); if (svgB) svgB.after(b); else menu.insertBefore(b, menu.firstChild);
  }
  S.root.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-act]"); if (!b || b.disabled) return; const a = b.dataset.act;
    if (a === "url-set") doSetUrl();
    else if (a === "url-clear") { if (clearNodeUrl(S.sel)) { linkMsg("Đã gỡ link.", "ok"); linkSync(); } }
    else if (a === "url-use") { const r = setNodeUrl(S.sel, b.dataset.v); if (r.err) linkMsg(r.err, "err"); else { linkMsg("Đã gắn link.", "ok"); linkSync(); } }
    else if (a === "exp-pdf") { closeMenus(); exportPDF(); }
  });
  // bấm biểu tượng link trên sơ đồ (pointerdown chặn kéo/chọn; click mới mở để không bị chặn popup trên cảm ứng)
  const sv = S.svg;
  sv.addEventListener("pointerdown", (e) => {
    if (!S.doc || (S.mode !== "select" && !S.present)) return;
    const t = e.target; if (!t || !t.closest) return;
    const lk = t.closest("[data-link]");
    if (lk && !(e.pointerType === "mouse" && e.button !== 0)) { e.stopPropagation(); e.preventDefault(); return; }
    if (e.pointerType === "mouse" && e.button === 0 && (e.ctrlKey || e.metaKey) && !S.space) { // Ctrl/Cmd + bấm vào chữ của nhánh có link
      const m = toMap(e.clientX, e.clientY), id = nodeAt(m.x, m.y), n = id && S.doc.nodes[id], l = id && S.L[id];
      if (n && l && primaryUrl(n)) {
        const tx = l.x + (l.w - l.groupW) / 2 + l.iconW, ty = l.y + l.padY + (l.imgH ? l.imgH + 8 : 0);
        if (m.x >= tx - 6 && m.x <= tx + l.textW + 6 && m.y >= ty - 4 && m.y <= ty + l.textH + 4) { e.stopPropagation(); e.preventDefault(); openLink(primaryUrl(n)); }
      }
    }
  }, true);
  sv.addEventListener("click", (e) => {
    const lk = e.target && e.target.closest && e.target.closest("[data-link]"); const id = lk && lk.dataset.link;
    if (!id || !S.doc || !S.doc.nodes[id]) return; if (S.mode !== "select" && !S.present) return;
    const u = primaryUrl(S.doc.nodes[id]); if (u) { e.stopPropagation(); openLink(u); }
  });
}

/* ===================== Xuất PDF (nét cao, bấm được link) =====================
   Không dùng thư viện ngoài. Sơ đồ được vẽ ở độ phân giải rất cao (cắt thành các ô ≤ 2048px, mỗi ô nén Flate không mất nét,
   hoặc JPEG 94% nếu ô chứa nhiều ảnh chụp) và đặt vào 1 trang PDF; phía trên là:
   - chú thích Link (/URI) khớp chính xác từng nhánh có link;
   - lớp chữ vô hình (tìm kiếm / bôi chọn được, có ToUnicode cho tiếng Việt);
   - dấu trang (outline) cho các nhánh cấp 1; tiêu đề / tác giả trong thông tin tài liệu. */
const PDF_TILE = 2048, PDF_SC = 4, PDF_MAX_LONG = 14000, PDF_MAX_PX = 100e6;
const pdfEnc = new TextEncoder();
const pn = (v) => { const s = (Math.round(v * 100) / 100).toFixed(2); return s.replace(/\.?0+$/, "") || "0"; };
const pdfHex = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16); return s; };
function pdfLit(s) { return "(" + String(s).replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7e]/g, (c) => "\\" + ("00" + c.charCodeAt(0).toString(8)).slice(-3)) + ")"; }
function pdfText(s) { // chuỗi văn bản PDF: ASCII → (literal); còn lại → UTF-16BE có BOM
  s = String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ");
  if (/^[\x20-\x7e]*$/.test(s)) return pdfLit(s);
  let h = "FEFF"; for (let i = 0; i < s.length; i++) h += ("0000" + s.charCodeAt(i).toString(16)).slice(-4);
  return "<" + h.toUpperCase() + ">";
}
function pdfUtf16Hex(ch) { let h = ""; for (let i = 0; i < ch.length; i++) h += ("0000" + ch.charCodeAt(i).toString(16)).slice(-4); return h.toUpperCase(); }

function PdfWriter() {
  const parts = []; let len = 0; const offs = []; let n = 0;
  const push = (x) => { const b = typeof x === "string" ? pdfEnc.encode(x) : x; parts.push(b); len += b.length; };
  push("%PDF-1.5\n"); push(new Uint8Array([37, 0xe2, 0xe3, 0xcf, 0xd3, 10]));
  return {
    reserve() { return ++n; },
    obj(id, body) { offs[id] = len; push(id + " 0 obj\n" + body + "\nendobj\n"); return id; },
    stream(id, dict, bytes) { offs[id] = len; push(id + " 0 obj\n<<" + dict + " /Length " + bytes.length + ">>\nstream\n"); push(bytes); push("\nendstream\nendobj\n"); return id; },
    add(body) { return this.obj(++n, body); },
    addStream(dict, bytes) { return this.stream(++n, dict, bytes); },
    finish(root, info) {
      const xr = len; let x = "xref\n0 " + (n + 1) + "\n0000000000 65535 f \n";
      for (let i = 1; i <= n; i++) x += String(offs[i] || 0).padStart(10, "0") + " 00000 n \n";
      const idb = new Uint8Array(16); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(idb) : idb.forEach((_, i) => { idb[i] = (Math.random() * 256) | 0; });
      x += "trailer\n<< /Size " + (n + 1) + " /Root " + root + " 0 R /Info " + info + " 0 R /ID [<" + pdfHex(idb) + "><" + pdfHex(idb) + ">] >>\nstartxref\n" + xr + "\n%%EOF\n";
      push(x); return new Blob(parts, { type: "application/pdf" });
    }
  };
}
async function pdfDeflate(bytes) {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const cs = new CompressionStream("deflate"); const w = cs.writable.getWriter();
    w.write(bytes).catch(() => {}); w.close().catch(() => {});
    return new Uint8Array(await new Response(cs.readable).arrayBuffer());
  } catch (e) { return null; }
}
/* RGBA → các dòng RGB có byte lọc PNG "Up" (dùng với /Predictor 15) */
function pdfRgbUp(d, tw, th) {
  const stride = tw * 3, out = new Uint8Array(th * (stride + 1)); let o = 0;
  for (let y = 0; y < th; y++) {
    out[o++] = 2; const r = y * tw * 4, p = r - tw * 4;
    if (y) for (let x = 0, i = r, j = p; x < tw; x++, i += 4, j += 4) { out[o++] = (d[i] - d[j]) & 255; out[o++] = (d[i + 1] - d[j + 1]) & 255; out[o++] = (d[i + 2] - d[j + 2]) & 255; }
    else for (let x = 0, i = r; x < tw; x++, i += 4) { out[o++] = d[i]; out[o++] = d[i + 1]; out[o++] = d[i + 2]; }
  }
  return out;
}
function svgWithView(svg, vx, vy, vw, vh, pw, ph) {
  const f = (v) => Math.round(v * 10000) / 10000;
  return svg.replace(/<svg\b[^>]*>/, (tag) => tag.replace(/\s(?:width|height|viewBox|preserveAspectRatio)="[^"]*"/g, "").replace(/>$/, ` width="${pw}" height="${ph}" viewBox="${f(vx)} ${f(vy)} ${f(vw)} ${f(vh)}" preserveAspectRatio="none">`));
}
function loadSvgImage(svgStr) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" })); const img = new Image();
    img.onload = () => res({ img, url }); img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("không dựng được ảnh")); }; img.src = url;
  });
}
/* Lớp chữ vô hình: gom các dòng chữ (nhánh + ô chữ tự do) kèm vị trí theo đơn vị sơ đồ */
function pdfTextRuns() {
  const runs = [];
  Object.keys(S.L).forEach((id) => {
    const l = S.L[id]; if (l.ph) return; const gx = (l.w - l.groupW) / 2, cx = l.x + gx + l.iconW + l.textW / 2, y0 = l.y + l.padY + (l.imgH ? l.imgH + 8 : 0);
    l.lines.forEach((ln, i) => { if (!ln.trim()) return; const w = tw(ln, l.font); runs.push({ t: ln, x: l.al === "l" ? cx - l.textW / 2 : l.al === "r" ? cx + l.textW / 2 - w : cx - w / 2, y: y0 + i * l.lineH + l.lineH / 2 + l.fs * 0.35, w, fs: l.fs, css: FONT, wt: l.bold ? 700 : 500 }); });
  });
  S.doc.strokes.forEach((s) => {
    if (s.k !== "text") return; const m = textMeta(s); const al = s.al === "c" ? "c" : s.al === "r" ? "r" : "l";
    m.lines.forEach((ln, i) => {
      if (!ln.trim()) return; const w = tw(ln, m.font), tx = al === "c" ? s.x + m.w / 2 : al === "r" ? s.x + m.w - m.pad : s.x + m.pad;
      runs.push({ t: ln, x: al === "c" ? tx - w / 2 : al === "r" ? tx - w : tx, y: s.y + m.pad + i * m.lh + m.lh / 2 + m.fs * 0.35, w, fs: m.fs, css: m.css, wt: s.b ? 700 : 400 });
    });
  });
  return runs;
}
function pdfFontObjects(pdf, runs) {
  const codes = new Map(), chars = []; // ký tự → mã 1 byte (tối đa 255 ký tự khác nhau)
  runs.forEach((r) => { Array.from(r.t).forEach((ch) => { if (!codes.has(ch) && chars.length < 255) { chars.push(ch); codes.set(ch, chars.length); } }); });
  if (!chars.length) return null;
  const widths = chars.map((ch) => Math.round(tw(ch, "500 100px " + FONT) * 10));
  let cm = "/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def\n1 begincodespacerange <00> <FF> endcodespacerange\n";
  for (let i = 0; i < chars.length; i += 100) { const sl = chars.slice(i, i + 100); cm += sl.length + " beginbfchar\n" + sl.map((ch, j) => "<" + ("0" + (i + j + 1).toString(16)).slice(-2).toUpperCase() + "> <" + pdfUtf16Hex(ch) + ">").join("\n") + "\nendbfchar\n"; }
  cm += "endcmap CMapName currentdict /CMap defineresource pop end end";
  const tu = pdf.addStream("", pdfEnc.encode(cm));
  const font = pdf.add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /FirstChar 1 /LastChar " + chars.length + " /Widths [" + widths.join(" ") + "] /Encoding << /Type /Encoding /Differences [1 " + chars.map((_, i) => "/g" + (i + 1)).join(" ") + "] >> /ToUnicode " + tu + " 0 R >>");
  return { id: font, codes, widths };
}
function pdfTextStream(runs, fo, T) { // T: {vx, vy, ppu, ph}
  let s = "BT\n3 Tr\n";
  runs.forEach((r) => {
    let nat = 0, hex = "";
    Array.from(r.t).forEach((ch) => { const c = fo.codes.get(ch); if (!c) return; nat += fo.widths[c - 1]; hex += (c < 16 ? "0" : "") + c.toString(16); });
    const fsPt = r.fs * T.ppu; nat = nat / 1000 * fsPt; if (!hex || nat <= 0) return;
    const tz = Math.max(5, Math.min(800, (r.w * T.ppu) / nat * 100));
    s += "/F1 " + pn(fsPt) + " Tf " + pn(tz) + " Tz 1 0 0 1 " + pn((r.x - T.vx) * T.ppu) + " " + pn(T.ph - (r.y - T.vy) * T.ppu) + " Tm <" + hex + "> Tj\n";
  });
  return s + "ET\n";
}

async function exportPDF() {
  if (S.pdfBusy) return toast("Đang tạo PDF, vui lòng chờ…"); S.pdfBusy = true;
  const tEl = toast("Đang tạo PDF…", "info", 180000); const say = (m) => { if (tEl) tEl.textContent = m; };
  try {
    const sp = await prepareFonts(); const fc = await fontEmbedCss(sp); const { svg, w, h } = buildSvg(fc);
    const vm = /<svg\b[^>]*\sviewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/.exec(svg); const vx = vm ? +vm[1] : 0, vy = vm ? +vm[2] : 0;
    // độ phân giải: tối đa PDF_SC px / đơn vị sơ đồ, giới hạn cạnh dài & tổng điểm ảnh
    const sc = Math.min(PDF_SC, PDF_MAX_LONG / Math.max(w, h), Math.sqrt(PDF_MAX_PX / (w * h)));
    const W = Math.max(1, Math.round(w * sc)), H = Math.max(1, Math.round(h * sc));
    if (sc < 1.5) toast("Sơ đồ rất lớn nên PDF được giảm độ nét (" + W + "×" + H + " px). Hãy chia nhỏ sơ đồ nếu cần nét hơn.", "info", 6000);
    const ppu = Math.min(1500, Math.max(600, Math.max(w, h) * 0.75)) / Math.max(w, h); const pw = w * ppu, ph = h * ppu;
    const pdf = PdfWriter(); const pagesId = pdf.reserve(), pageId = pdf.reserve(), catId = pdf.reserve();
    // --- ảnh nền: các ô ---
    const cv = document.createElement("canvas"); const tiles = []; const nx = Math.ceil(W / PDF_TILE), ny = Math.ceil(H / PDF_TILE); let done = 0;
    const bgCol = (S.T && S.T.bg) || "#FFFFFF";
    for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) {
      const px0 = tx * PDF_TILE, py0 = ty * PDF_TILE;
      const tw0 = Math.min(PDF_TILE + (px0 + PDF_TILE < W ? 1 : 0), W - px0), th0 = Math.min(PDF_TILE + (py0 + PDF_TILE < H ? 1 : 0), H - py0); // +1px chồng mép để không hở đường kẻ
      const sx = W / w, sy = H / h;
      const { img, url } = await loadSvgImage(svgWithView(svg, vx + px0 / sx, vy + py0 / sy, tw0 / sx, th0 / sy, tw0, th0));
      cv.width = tw0; cv.height = th0; const ctx = cv.getContext("2d", { willReadFrequently: true });
      try { ctx.fillStyle = bgCol; ctx.fillRect(0, 0, tw0, th0); } catch (e) {}
      ctx.drawImage(img, 0, 0, tw0, th0); URL.revokeObjectURL(url);
      let dict, bytes; const raw = tw0 * th0 * 3;
      const fl = await pdfDeflate(pdfRgbUp(ctx.getImageData(0, 0, tw0, th0).data, tw0, th0));
      const jpg = async () => { const b = await new Promise((res) => cv.toBlob(res, "image/jpeg", 0.94)); return b ? new Uint8Array(await b.arrayBuffer()) : null; };
      let useJpg = false, jb = null;
      if (!fl) { jb = await jpg(); useJpg = !!jb; if (!jb) throw new Error("trình duyệt không nén được ảnh"); }
      else if (fl.length > raw * 0.22) { jb = await jpg(); useJpg = !!jb && jb.length < fl.length; } // ô nhiều ảnh chụp → JPEG gọn hơn
      if (useJpg) { dict = "/Type /XObject /Subtype /Image /Width " + tw0 + " /Height " + th0 + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode"; bytes = jb; }
      else { dict = "/Type /XObject /Subtype /Image /Width " + tw0 + " /Height " + th0 + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns " + tw0 + " >>"; bytes = fl; }
      tiles.push({ id: pdf.addStream(dict, bytes), px0, py0, tw: tw0, th: th0 });
      cv.width = cv.height = 1; done++; say("Đang tạo PDF… " + done + "/" + nx * ny);
      await new Promise((r) => setTimeout(r, 0));
    }
    // --- nội dung trang ---
    let cs = "q\n";
    tiles.forEach((t, i) => { const wp = t.tw / W * pw, hp = t.th / H * ph, x = t.px0 / W * pw, y = ph - (t.py0 + t.th) / H * ph; cs += "q " + pn(wp) + " 0 0 " + pn(hp) + " " + pn(x) + " " + pn(y) + " cm /Im" + i + " Do Q\n"; });
    cs += "Q\n";
    const runs = pdfTextRuns(); const fo = runs.length ? pdfFontObjects(pdf, runs) : null;
    if (fo) cs += pdfTextStream(runs, fo, { vx, vy, ppu, ph });
    const csBytes = pdfEnc.encode(cs); const csz = await pdfDeflate(csBytes);
    const contentId = pdf.addStream(csz ? "/Filter /FlateDecode" : "", csz || csBytes);
    // --- chú thích link: mỗi nhánh có link → 1 vùng bấm đúng bằng khung nhánh ---
    const rect = (x0, y0, x1, y1) => { const c = (v, m) => Math.max(0, Math.min(m, v)); return [c((x0 - vx) * ppu, pw), c(ph - (y1 - vy) * ppu, ph), c((x1 - vx) * ppu, pw), c(ph - (y0 - vy) * ppu, ph)]; };
    const annots = [];
    Object.keys(S.L).forEach((id) => {
      const n = S.doc.nodes[id], l = S.L[id]; const a = n && nodeLinks(n)[0]; if (!a) return;
      const r = rect(l.x, l.y, l.x + l.w, l.y + l.h);
      annots.push(pdf.add("<< /Type /Annot /Subtype /Link /Rect [" + r.map(pn).join(" ") + "] /Border [0 0 0] /F 4 /Contents " + pdfLit(a.href.slice(0, 200)) + " /A << /S /URI /URI " + pdfLit(a.href) + " >> >>"));
    });
    // --- dấu trang: các nhánh cấp 1 ---
    const root = S.doc.nodes[S.doc.rootId]; const top = (root.cl ? [] : root.ch).filter((c) => S.L[c]); let outRoot = 0;
    if (top.length) {
      outRoot = pdf.reserve(); const ids = top.map(() => pdf.reserve());
      top.forEach((c, i) => {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; subtreeIds(c).forEach((k) => { const l = S.L[k]; if (!l) return; x0 = Math.min(x0, l.x); y0 = Math.min(y0, l.y); x1 = Math.max(x1, l.x + l.w); y1 = Math.max(y1, l.y + l.h); });
        const r = rect(x0 - 24, y0 - 24, x1 + 24, y1 + 24); const title = (S.doc.nodes[c].t || "Nhánh").replace(/\s+/g, " ").trim().slice(0, 120) || "Nhánh";
        pdf.obj(ids[i], "<< /Title " + pdfText(title) + " /Parent " + outRoot + " 0 R" + (i ? " /Prev " + ids[i - 1] + " 0 R" : "") + (i < top.length - 1 ? " /Next " + ids[i + 1] + " 0 R" : "") + " /Dest [" + pageId + " 0 R /FitR " + r.map(pn).join(" ") + "] >>");
      });
      pdf.obj(outRoot, "<< /Type /Outlines /First " + ids[0] + " 0 R /Last " + ids[ids.length - 1] + " 0 R /Count " + top.length + " >>");
    }
    pdf.obj(pageId, "<< /Type /Page /Parent " + pagesId + " 0 R /MediaBox [0 0 " + pn(pw) + " " + pn(ph) + "] /Resources << /XObject << " + tiles.map((t, i) => "/Im" + i + " " + t.id + " 0 R").join(" ") + " >>" + (fo ? " /Font << /F1 " + fo.id + " 0 R >>" : "") + " >> /Contents " + contentId + " 0 R" + (annots.length ? " /Annots [" + annots.map((a) => a + " 0 R").join(" ") + "]" : "") + " >>");
    pdf.obj(pagesId, "<< /Type /Pages /Kids [" + pageId + " 0 R] /Count 1 >>");
    pdf.obj(catId, "<< /Type /Catalog /Pages " + pagesId + " 0 R" + (outRoot ? " /Outlines " + outRoot + " 0 R" : "") + " /Lang (vi) /ViewerPreferences << /DisplayDocTitle true >> >>");
    const now = new Date(), p2 = (v) => ("0" + v).slice(-2);
    const cd = "D:" + now.getUTCFullYear() + p2(now.getUTCMonth() + 1) + p2(now.getUTCDate()) + p2(now.getUTCHours()) + p2(now.getUTCMinutes()) + p2(now.getUTCSeconds()) + "Z";
    const info = pdf.add("<< /Title " + pdfText(S.doc.title || "Sơ đồ tư duy") + " /Author " + pdfText("Học Viện TISA") + " /Subject " + pdfText("Sơ đồ tư duy") + " /Creator " + pdfText("Bàn Làm Việc TISA") + " /Producer " + pdfText("TISA Mind Map") + " /CreationDate (" + cd + ") >>");
    const blob = pdf.finish(catId, info);
    if (tEl) tEl.remove();
    await window.TisaUI.saveFile(fname("pdf"), blob);
  } catch (e) {
    if (tEl) tEl.remove(); console.error(e); toast("Không xuất được PDF: " + (e && e.message || e), "error");
  } finally { S.pdfBusy = false; }
}
/* ===================== Nhiều map (sheet) trong một sơ đồ — kiểu XMind =====================
   Mô hình dữ liệu (tương thích ngược 100%):
   - Nội dung của map ĐANG MỞ nằm ở các trường cấp cao nhất của doc (layout, ln, rootId, nodes, strokes, rels, bg, view…) → mọi hàm cũ chạy như cũ.
   - doc.sheets = [{id, name, data}] liệt kê TẤT CẢ map theo thứ tự tab; map đang mở có data = null (nội dung ở cấp cao nhất);
     map không mở giữ nội dung trong data = {layout, ln, rootId, nodes, strokes, rels, bg?, view}.
   - doc.sheetActive = id của map đang mở. Doc cũ không có doc.sheets → coi là 1 map tên "Map 1" (chỉ tạo doc.sheets khi người dùng thêm/đổi tên map).
   - Hoàn tác/làm lại: mỗi map một cặp ngăn xếp riêng (chỉ trong bộ nhớ). snapshot()/restore() vẫn chỉ xử lý map đang mở.
   - Muốn thêm trường "thuộc từng map" (như bg) → thêm tên vào SHEET_FIELDS. */
const SHEET_FIELDS = ["layout", "ln", "rootId", "nodes", "strokes", "rels", "bg", "view"];
const SHEET_MAX = 30, SNAME_MAX = 40, SID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const SH = { bar: null, menu: null, sig: "", ren: null, stacks: new Map(), drag: null, lastActive: null, wired: false };
ICONS.more = "M5 12h.01M12 12h.01M19 12h.01";
ICONS.dupe = ICONS.copy;
ICONS.left = "m15 6-6 6 6 6";
ICONS.right = "m9 6 6 6-6 6";
ICONS.pencil = ICONS.pen;

const newSheetId = () => "s" + Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);
const cleanSheetName = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim().slice(0, SNAME_MAX);
const goodView = (v) => v && typeof v === "object" && isFinite(v.x) && isFinite(v.y) && isFinite(v.k) && v.k > 0;

/* lấy các trường thuộc map từ một doc / thả các trường đó vào doc */
function pickSheet(d) { const o = {}; SHEET_FIELDS.forEach((k) => { if (d[k] !== undefined) o[k] = d[k]; }); return o; }
/* duyệt mọi nhánh của mọi map (dùng cho ảnh) */
function eachNode(d, fn) {
  if (d.nodes) Object.values(d.nodes).forEach(fn);
  if (Array.isArray(d.sheets)) d.sheets.forEach((s) => { if (s && s.data && s.data.nodes) Object.values(s.data.nodes).forEach(fn); });
}

/* Làm sạch doc.sheets (gọi từ normalizeDoc, sau khi phần cấp cao nhất đã được làm sạch) */
function normalizeSheets(d) {
  if (!Array.isArray(d.sheets) || !d.sheets.length) { delete d.sheets; delete d.sheetActive; return; }
  let actIdx = -1;
  if (typeof d.sheetActive === "number") actIdx = d.sheets[d.sheetActive] ? d.sheetActive : -1;
  else if (typeof d.sheetActive === "string") actIdx = d.sheets.findIndex((s) => s && s.id === d.sheetActive);
  const out = [], ids = new Set(); let act = null;
  d.sheets.forEach((s, i) => {
    if (!s || typeof s !== "object" || out.length >= SHEET_MAX) return;
    const isAct = i === actIdx; let data = null;
    if (!isAct) {
      if (!s.data || typeof s.data !== "object") return;
      const tmp = Object.assign({ title: d.title }, s.data); delete tmp.sheets; delete tmp.sheetActive;
      const nd = normalizeDoc(tmp); if (!nd) return;
      data = pickSheet(nd); if (!goodView(data.view)) data.view = null; if (typeof data.bg !== "string" && data.bg != null) delete data.bg;
    }
    let id = typeof s.id === "string" && SID_RE.test(s.id) && !ids.has(s.id) ? s.id : newSheetId(); while (ids.has(id)) id = newSheetId(); ids.add(id);
    const e = { id, name: cleanSheetName(s.name) || "Map " + (out.length + 1) }; if (data) e.data = data; else e.data = null;
    out.push(e); if (isAct) act = e;
  });
  if (!act) { let id = newSheetId(); while (ids.has(id)) id = newSheetId(); act = { id, name: "Map 1", data: null }; out.unshift(act); if (out.length > SHEET_MAX) out.pop(); }
  d.sheets = out; d.sheetActive = act.id;
  if (!goodView(d.view)) d.view = null;
}
/* Có doc.sheets chưa? Chưa thì tạo (map hiện tại = "Map 1") */
function ensureSheets(d) {
  if (Array.isArray(d.sheets) && d.sheets.length && d.sheets.some((s) => s.id === d.sheetActive)) return d.sheets;
  const id = newSheetId(); d.sheets = [{ id, name: "Map 1", data: null }]; d.sheetActive = id; return d.sheets;
}
/* Đổi map đang mở của một doc (hàm thuần, không đụng giao diện). Trả true nếu đã đổi. */
function docActivate(d, id) {
  if (!Array.isArray(d.sheets)) return false;
  const tgt = d.sheets.find((x) => x.id === id), cur = d.sheets.find((x) => x.id === d.sheetActive);
  if (!tgt || tgt === cur || !tgt.data) return false;
  if (cur) cur.data = pickSheet(d);
  SHEET_FIELDS.forEach((k) => { delete d[k]; });
  Object.keys(tgt.data).forEach((k) => { if (SHEET_FIELDS.includes(k)) d[k] = tgt.data[k]; });
  tgt.data = null; d.sheetActive = id; return true;
}

function getSheetsInfo() {
  const d = S.doc; if (!d) return { docId: null, active: null, index: -1, count: 0, sheets: [] };
  const list = Array.isArray(d.sheets) && d.sheets.length ? d.sheets : [{ id: "_0", name: "Map 1" }];
  const act = Array.isArray(d.sheets) && d.sheets.length ? d.sheetActive : "_0";
  const sheets = list.map((s, i) => ({ id: s.id, name: s.name, index: i, active: s.id === act }));
  return { docId: d.id, active: act, index: sheets.findIndex((s) => s.active), count: sheets.length, sheets };
}
/* hậu tố tên tệp xuất: "<tiêu đề> - <tên map>" khi sơ đồ có từ 2 map trở lên */
function sheetFileSuffix() {
  const d = S.doc; if (!d || !Array.isArray(d.sheets) || d.sheets.length < 2) return "";
  const s = d.sheets.find((x) => x.id === d.sheetActive); const n = s ? String(s.name).replace(/[\\/:*?"<>|]+/g, "").trim() : ""; return n ? " - " + n : "";
}
function sheetsReset() { SH.stacks.clear(); SH.ren = null; SH.lastActive = null; closeSheetMenu(); }
const stackKey = (d, sid) => d.id + ":" + sid;
function pruneStacks(d) {
  const keep = new Set((d.sheets || []).map((s) => stackKey(d, s.id)));
  Array.from(SH.stacks.keys()).forEach((k) => { if (!keep.has(k)) SH.stacks.delete(k); });
}
function fireSheetEvent(kind) {
  const i = getSheetsInfo(); const cur = i.sheets[i.index];
  try { S.root.dispatchEvent(new CustomEvent("mm-sheet-changed", { bubbles: true, detail: { kind, id: i.active, index: i.index, name: cur ? cur.name : "", count: i.count } })); } catch (e) {}
}

/* Đồng bộ từ thiết bị khác: giữ nguyên map người dùng đang mở nếu nó vẫn còn */
function keepLocalSheet(nd, cur) {
  if (!cur || !Array.isArray(cur.sheets) || !cur.sheets.length) return;
  const mine = cur.sheetActive;
  if (Array.isArray(nd.sheets) && nd.sheets.some((s) => s.id === mine)) { if (nd.sheetActive !== mine) docActivate(nd, mine); return; }
  // map đang mở đã bị xóa ở thiết bị khác → chuyển sang map đang mở của bản mới
  S.undo = []; S.redo = []; S.sel = null; S.msel = null; S.mselOwner = null; S.rsel = null; S.selText = null;
  if (goodView(nd.view)) S.view = { x: nd.view.x, y: nd.view.y, k: nd.view.k }; else S.needFit = true;
  pruneStacks(nd);
}

/* ---- đổi map đang mở ---- */
function switchSheet(id, opt) {
  opt = opt || {}; const d = S.doc; if (!d || S.present || !Array.isArray(d.sheets) || id === d.sheetActive) return false;
  const tgt = d.sheets.find((x) => x.id === id); if (!tgt || !tgt.data) return false;
  endSheetRename(true); closeSheetMenu(); if (typeof vdPlayReset === "function") vdPlayReset();
  const ae = document.activeElement; if (ae && ae !== document.body && S.root.contains(ae) && /^(input|textarea|select)$/i.test(ae.tagName)) ae.blur();
  if (S.editing) stopEdit(true); if (S.tedit) stopTextEdit(true); if (S.relEdit) stopRelEdit(true); if (S.linkMode) cancelLinkMode();
  cancelAnimationFrame(tweenId);
  d.view = { x: Math.round(S.view.x), y: Math.round(S.view.y), k: +S.view.k.toFixed(3) }; // nhớ khung nhìn của map đang rời đi
  SH.stacks.set(stackKey(d, d.sheetActive), { undo: S.undo, redo: S.redo });
  if (!docActivate(d, id)) return false;
  const st = SH.stacks.get(stackKey(d, id)); S.undo = st ? st.undo : []; S.redo = st ? st.redo : [];
  S.sel = null; S.msel = null; S.mselOwner = null; S.rsel = null; S.selText = null; S.fmtKey = null; S.noteSnap = null; S.gesture = null;
  reindex(); relayout();
  if (!S.embed && !opt.fit && goodView(d.view)) { S.view = { x: d.view.x, y: d.view.y, k: d.view.k }; applyView(); } else fitView(false, null, S.embed);
  renderAll(); syncUI(); touchView();
  fireSheetEvent("switch"); if (typeof bnAfterOpen === "function") bnAfterOpen();
  if (opt.focus !== false && S.cv && isVisible()) S.cv.focus({ preventScroll: true });
  return true;
}
function switchSheetBy(delta) {
  const i = getSheetsInfo(); const t = i.sheets[i.index + delta]; if (!t) return false; return switchSheet(t.id);
}
function nextSheetName(d) {
  const used = new Set((d.sheets || []).map((s) => s.name)); let n = (d.sheets ? d.sheets.length : 1) + 1;
  while (used.has("Map " + n)) n++; return "Map " + n;
}
function addSheet() {
  const d = S.doc; if (!d || S.present) return;
  ensureSheets(d); if (d.sheets.length >= SHEET_MAX) return toast("Mỗi sơ đồ tối đa " + SHEET_MAX + " map", "error");
  const rid = newNodeId(), id = newSheetId();
  const data = { layout: d.layout, ln: d.ln, rootId: rid, nodes: { [rid]: { id: rid, t: "", ch: [], hid: 1 } }, strokes: [], rels: [], view: null };
  d.sheets.push({ id, name: nextSheetName(d), data });
  switchSheet(id, { fit: true }); touch(); sheetSync(true); fireSheetEvent("add");
  const t = SH.bar && SH.bar.querySelector(`[data-sheet="${id}"]`); if (t && t.scrollIntoView) t.scrollIntoView({ inline: "nearest", block: "nearest" });
}
function duplicateSheet() {
  const d = S.doc; if (!d || S.present) return; ensureSheets(d);
  if (d.sheets.length >= SHEET_MAX) return toast("Mỗi sơ đồ tối đa " + SHEET_MAX + " map", "error");
  stopEditsForSheet();
  d.view = { x: Math.round(S.view.x), y: Math.round(S.view.y), k: +S.view.k.toFixed(3) };
  const data = JSON.parse(JSON.stringify(pickSheet(d))); data.view = null;
  const cur = d.sheets.find((s) => s.id === d.sheetActive), at = d.sheets.indexOf(cur), id = newSheetId();
  d.sheets.splice(at + 1, 0, { id, name: cleanSheetName(cur.name + " (bản sao)") || nextSheetName(d), data });
  switchSheet(id, { fit: true }); touch(); sheetSync(true); fireSheetEvent("duplicate"); toast("Đã nhân bản map", "ok");
}
function stopEditsForSheet() { if (S.editing) stopEdit(true); if (S.tedit) stopTextEdit(true); if (S.relEdit) stopRelEdit(true); }
async function deleteSheet() {
  const d = S.doc; if (!d || S.present) return; ensureSheets(d);
  if (d.sheets.length < 2) return toast("Không thể xóa map duy nhất của sơ đồ", "error");
  const cur = d.sheets.find((s) => s.id === d.sheetActive); if (!cur) return;
  const ok = await window.TisaUI.confirm({ title: "Xóa map?", message: "Map “" + cur.name + "” và toàn bộ nội dung trong đó sẽ bị xóa vĩnh viễn.", okText: "Xóa map", danger: true });
  if (!ok || S.doc !== d || d.sheetActive !== cur.id || d.sheets.length < 2) return;
  const at = d.sheets.indexOf(cur), nb = d.sheets[at + 1] || d.sheets[at - 1];
  switchSheet(nb.id);
  d.sheets = d.sheets.filter((s) => s.id !== cur.id); SH.stacks.delete(stackKey(d, cur.id));
  touch(); sheetSync(true); fireSheetEvent("delete"); toast("Đã xóa map", "ok");
}
function moveSheet(id, to) {
  const d = S.doc; if (!d || !Array.isArray(d.sheets)) return; const from = d.sheets.findIndex((s) => s.id === id);
  to = clamp(to, 0, d.sheets.length - 1); if (from < 0 || from === to) return;
  const [it] = d.sheets.splice(from, 1); d.sheets.splice(to, 0, it); touch(); sheetSync(true); fireSheetEvent("move");
}
function renameSheet(id, name) {
  const d = S.doc; if (!d) return; name = cleanSheetName(name); if (!name) return; ensureSheets(d);
  const s = d.sheets.find((x) => x.id === id); if (!s || s.name === name) return; s.name = name; touch(); sheetSync(true); fireSheetEvent("rename");
}

/* ---- giao diện ---- */
function sheetsInit() {
  if (SH.wired) return; SH.wired = true;
  const main = q(".mm-main"); if (!main) return;
  const bar = document.createElement("div"); bar.className = "mm-sheets"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Các map trong sơ đồ");
  bar.innerHTML = `<div class="mm-sh-list" role="tablist" aria-label="Danh sách map"></div><button class="mm-sh-add" type="button" data-sh="add" title="Thêm map mới" aria-label="Thêm map mới">${ico("plus", 2.4)}</button>`;
  main.appendChild(bar); SH.bar = bar;
  const menu = document.createElement("div"); menu.className = "mm-sh-menu"; menu.hidden = true; menu.setAttribute("role", "menu"); menu.setAttribute("aria-label", "Tùy chọn map");
  menu.innerHTML = `<button type="button" role="menuitem" data-sh="m-rename">${ico("pencil")}<span>Đổi tên map</span></button><button type="button" role="menuitem" data-sh="m-dup">${ico("dupe")}<span>Nhân bản map</span></button><button type="button" role="menuitem" data-sh="m-left">${ico("left")}<span>Chuyển sang trái</span></button><button type="button" role="menuitem" data-sh="m-right">${ico("right")}<span>Chuyển sang phải</span></button><button type="button" role="menuitem" class="mm-sh-danger" data-sh="m-del">${ico("trash")}<span>Xóa map</span></button>`;
  main.appendChild(menu); SH.menu = menu;
  bar.addEventListener("click", onSheetClick); menu.addEventListener("click", onSheetClick);
  bar.addEventListener("dblclick", (e) => { const nm = e.target.closest(".mm-sh-name"); if (nm && !S.present && !S.embed) { e.preventDefault(); startSheetRename(nm.closest("[data-sheet]").dataset.sheet); } });
  bar.addEventListener("keydown", onSheetBarKey); menu.addEventListener("keydown", onSheetMenuKey);
  bar.addEventListener("pointerdown", (e) => e.stopPropagation()); menu.addEventListener("pointerdown", (e) => e.stopPropagation());
  // kéo thả để đổi thứ tự (chuột); trên màn hình cảm ứng dùng menu ⋯
  bar.addEventListener("dragstart", (e) => { const t = e.target.closest && e.target.closest(".mm-sh-tab"); if (!t || SH.ren) { e.preventDefault(); return; } SH.drag = t.dataset.sheet; try { e.dataTransfer.setData("text/plain", t.dataset.sheet); e.dataTransfer.effectAllowed = "move"; } catch (x) {} t.classList.add("mm-sh-drag"); });
  bar.addEventListener("dragover", (e) => { if (!SH.drag) return; const t = e.target.closest(".mm-sh-tab"); if (!t) return; e.preventDefault(); bar.querySelectorAll(".mm-sh-over").forEach((x) => x.classList.remove("mm-sh-over")); if (t.dataset.sheet !== SH.drag) t.classList.add("mm-sh-over"); });
  bar.addEventListener("drop", (e) => { if (!SH.drag) return; const t = e.target.closest(".mm-sh-tab"); e.preventDefault(); const id = SH.drag; SH.drag = null; if (!t || t.dataset.sheet === id) { sheetSync(true); return; } const to = getSheetsInfo().sheets.findIndex((s) => s.id === t.dataset.sheet); moveSheet(id, to); });
  bar.addEventListener("dragend", () => { SH.drag = null; bar.querySelectorAll(".mm-sh-drag,.mm-sh-over").forEach((x) => x.classList.remove("mm-sh-drag", "mm-sh-over")); });
  document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !menu.contains(e.target) && !e.target.closest(".mm-sh-more")) closeSheetMenu(); }, true);
  document.addEventListener("keydown", onSheetShortcut, true);
  Object.assign(window.MindMapApp || (window.MindMapApp = {}), { getSheetsInfo, switchSheet, addSheet });
}
function sheetSync(force) {
  const bar = SH.bar, d = S.doc; if (!bar || !d) return;
  const info = getSheetsInfo(); const list = bar.querySelector(".mm-sh-list");
  const sig = info.docId + "|" + info.sheets.map((s) => s.id + "=" + s.name).join("|") + "|" + (SH.ren ? SH.ren.id : "");
  if (force || sig !== SH.sig) {
    SH.sig = sig; const canDrag = !S.embed && window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    list.innerHTML = info.sheets.map((s) => {
      const n = esc(s.name);
      const label = SH.ren && SH.ren.id === s.id
        ? `<input class="mm-sh-in" maxlength="${SNAME_MAX}" value="${esc(SH.ren.val)}" aria-label="Tên map" enterkeyhint="done" autocomplete="off">`
        : `<button type="button" class="mm-sh-name" role="tab" data-sh="tab" title="${n} — nhấp đúp để đổi tên" tabindex="-1"><span>${n}</span></button>`;
      return `<div class="mm-sh-tab" data-sheet="${s.id}" role="presentation"${canDrag && !SH.ren ? ' draggable="true"' : ""}>${label}<button type="button" class="mm-sh-more" data-sh="more" aria-haspopup="menu" aria-label="Tùy chọn map ${n}" title="Tùy chọn map">${ico("more", 3)}</button></div>`;
    }).join("");
    const ri = list.querySelector(".mm-sh-in");
    if (ri) {
      ri.addEventListener("input", () => { SH.ren.val = ri.value; });
      ri.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return; if (e.key === "Enter") { e.preventDefault(); endSheetRename(true); } else if (e.key === "Escape") { e.preventDefault(); endSheetRename(false); } });
      ri.addEventListener("blur", () => endSheetRename(true));
      ri.focus(); ri.select();
    }
  }
  list.querySelectorAll(".mm-sh-tab").forEach((t) => {
    const on = t.dataset.sheet === info.active; t.classList.toggle("mm-sh-on", on);
    const nm = t.querySelector(".mm-sh-name"); if (nm) { nm.setAttribute("aria-selected", String(on)); nm.tabIndex = on ? 0 : -1; }
    const mo = t.querySelector(".mm-sh-more"); if (mo) mo.tabIndex = on ? 0 : -1;
  });
  if (SH.lastActive !== info.active || force) {
    SH.lastActive = info.active; const on = list.querySelector(".mm-sh-on");
    if (on) { const lr = list.getBoundingClientRect(), r = on.getBoundingClientRect(); if (r.left < lr.left) list.scrollLeft -= lr.left - r.left + 8; else if (r.right > lr.right) list.scrollLeft += r.right - lr.right + 8; }
  }
  const m = SH.menu; if (m && !m.hidden) { const i = info.index; m.querySelector('[data-sh="m-left"]').disabled = i <= 0; m.querySelector('[data-sh="m-right"]').disabled = i >= info.count - 1; m.querySelector('[data-sh="m-del"]').disabled = info.count < 2; }
}
function startSheetRename(id) {
  if (!S.doc || S.present) return; closeSheetMenu();
  if (id !== getSheetsInfo().active) { switchSheet(id, { focus: false }); }
  const s = getSheetsInfo().sheets.find((x) => x.id === id); if (!s) return;
  SH.ren = { id, val: s.name }; sheetSync(true);
}
function endSheetRename(ok) {
  const r = SH.ren; if (!r) return; SH.ren = null;
  if (ok) renameSheet(r.id, r.val);
  sheetSync(true); if (S.cv && isVisible() && document.activeElement && document.activeElement.tagName === "BODY") S.cv.focus({ preventScroll: true });
}
function openSheetMenu(btnEl) {
  const m = SH.menu; if (!m) return; if (!m.hidden) { closeSheetMenu(); return; }
  m.hidden = false; sheetSync();
  const mr = q(".mm-main").getBoundingClientRect(), br = btnEl.getBoundingClientRect(); const w = m.offsetWidth;
  m.style.left = clamp(br.left - mr.left, 8, Math.max(8, mr.width - w - 8)) + "px"; m.style.bottom = mr.bottom - br.top + 8 + "px";
  btnEl.setAttribute("aria-expanded", "true"); SH.menuBtn = btnEl;
  const f = m.querySelector("button:not(:disabled)"); f && f.focus();
}
function closeSheetMenu() {
  const m = SH.menu; if (!m || m.hidden) return false; m.hidden = true; if (SH.menuBtn) { SH.menuBtn.removeAttribute("aria-expanded"); SH.menuBtn = null; } return true;
}
function onSheetClick(e) {
  const b = e.target.closest("[data-sh]"); if (!b || b.disabled) return; const a = b.dataset.sh; const tab = b.closest("[data-sheet]");
  if (S.embed && a !== "tab") return; // chỉ xem: chuyển map được, không thêm / sửa / xóa
  switch (a) {
    case "tab": if (tab && !SH.ren) switchSheet(tab.dataset.sheet); break;
    case "more": if (tab && tab.dataset.sheet === getSheetsInfo().active) openSheetMenu(b); break;
    case "add": addSheet(); break;
    case "m-rename": { const id = getSheetsInfo().active; closeSheetMenu(); startSheetRename(id); break; }
    case "m-dup": closeSheetMenu(); duplicateSheet(); break;
    case "m-left": { closeSheetMenu(); const i = getSheetsInfo(); moveSheet(i.active, i.index - 1); break; }
    case "m-right": { closeSheetMenu(); const i = getSheetsInfo(); moveSheet(i.active, i.index + 1); break; }
    case "m-del": closeSheetMenu(); deleteSheet(); break;
  }
}
function onSheetBarKey(e) {
  e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
  if (e.target.closest(".mm-sh-in")) return;
  const k = e.key; const tabs = Array.from(SH.bar.querySelectorAll(".mm-sh-name"));
  if (k === "ArrowLeft" || k === "ArrowRight") {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const i = tabs.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); const t = tabs[i + (k === "ArrowRight" ? 1 : -1)];
    if (t) switchSheet(t.closest("[data-sheet]").dataset.sheet, { focus: false }), requestAnimationFrame(() => { const n = SH.bar.querySelector(".mm-sh-on .mm-sh-name"); n && n.focus(); });
  } else if (k === "F2") { const t = e.target.closest("[data-sheet]"); if (t) { e.preventDefault(); startSheetRename(t.dataset.sheet); } }
  else if (k === "Escape") { if (closeSheetMenu()) e.preventDefault(); }
}
function onSheetMenuKey(e) {
  e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
  const items = Array.from(SH.menu.querySelectorAll("button:not(:disabled)")); const i = items.indexOf(document.activeElement);
  if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  else if (e.key === "Escape") { e.preventDefault(); const b = SH.menuBtn; closeSheetMenu(); b && b.focus(); }
  else if (e.key === "Tab") closeSheetMenu();
}
/* Ctrl/Cmd+Alt+←/→ hoặc Ctrl+PageUp/PageDown: chuyển map */
function onSheetShortcut(e) {
  if (!isVisible() || S.present || e.isComposing || e.keyCode === 229) return;
  if (S.galleryOpen || document.querySelector(".dlg-back")) return;
  const mod = e.ctrlKey || e.metaKey; let d = 0;
  if (mod && e.altKey && !e.shiftKey && e.key === "ArrowLeft") d = -1;
  else if (mod && e.altKey && !e.shiftKey && e.key === "ArrowRight") d = 1;
  else if (e.ctrlKey && !e.altKey && !e.shiftKey && e.key === "PageUp") d = -1;
  else if (e.ctrlKey && !e.altKey && !e.shiftKey && e.key === "PageDown") d = 1;
  if (!d) return;
  e.preventDefault(); e.stopPropagation(); switchSheetBy(d);
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { addSheet, switchSheet });
/* ===================== Nền bản đồ: họa tiết + màu nền (theo từng sơ đồ) =====================
   doc.bg = { p: id họa tiết, c: màu nền hex | null (tự động theo giao diện), k: màu họa tiết hex | null (tự động) }
   Không có doc.bg = giao diện cũ (chấm trên nền theo giao diện) — sơ đồ cũ không đổi.
   Hàm dùng chung: bgSanitize(b) · bgSvgDefs(x,y,w,h,opts) (cho xuất SVG/PNG/PDF) · bgPaint() (gọi từ applyView/themeColors) */
const BG_NOISE_SZ = 200;
/* mỗi họa tiết: w,h = kích thước ô ở zoom 100% (đơn vị bản đồ); min = ô nhỏ nhất (px) trước khi nhân 4; th = tỉ lệ khi xem trước.
   draw(f, c, lw, o): f = hệ số phóng theo zoom, c = màu nét, lw = bề dày nét (px màn hình hoặc đơn vị bản đồ khi xuất), o = {bgc} */
const BG_PATTERNS = [
  { id: "dots", name: "Chấm", w: 24, h: 24, min: 12, th: 0.9, draw: (f, c) => `<circle cx="${12 * f}" cy="${12 * f}" r="1.5" fill="${c}"/>` },
  { id: "grid", name: "Lưới", w: 40, h: 40, min: 14, th: 0.8, lines: 1, draw: (f, c, lw) => `<path d="M${lw / 2} 0V${40 * f}M0 ${lw / 2}H${40 * f}" stroke="${c}" stroke-width="${lw}" fill="none"/>` },
  { id: "lined", name: "Kẻ ngang", w: 32, h: 32, min: 12, th: 0.8, lines: 1, draw: (f, c, lw) => `<path d="M0 ${lw / 2}H${32 * f}" stroke="${c}" stroke-width="${lw}" fill="none"/>` },
  { id: "graph", name: "Kẻ ô nhỏ", w: 80, h: 80, min: 40, th: 0.7, lines: 1, draw: (f, c, lw) => {
    let d = ""; for (let i = 1; i < 5; i++) d += `M${i * 16 * f} 0V${80 * f}M0 ${i * 16 * f}H${80 * f}`;
    return `<path d="${d}" stroke="${c}" stroke-width="${lw}" stroke-opacity=".5" fill="none"/><path d="M${lw / 2} 0V${80 * f}M0 ${lw / 2}H${80 * f}" stroke="${c}" stroke-width="${lw}" fill="none"/>`; } },
  { id: "bigdots", name: "Chấm to", w: 32, h: 32, min: 14, th: 0.9, draw: (f, c) => `<circle cx="${16 * f}" cy="${16 * f}" r="2.8" fill="${c}"/>` },
  { id: "hatch", name: "Chéo", w: 20, h: 20, min: 10, th: 1, lines: 1, draw: (f, c, lw) => { const s = 20 * f; return `<path d="M${-s / 2} ${s / 2}L${s / 2} ${-s / 2}M0 ${s}L${s} 0M${s / 2} ${s * 1.5}L${s * 1.5} ${s / 2}" stroke="${c}" stroke-width="${lw}" fill="none"/>`; } },
  { id: "cross", name: "Chữ thập", w: 32, h: 32, min: 14, th: 0.9, lines: 1, draw: (f, c, lw) => `<path d="M${16 * f - 4.5} ${16 * f}H${16 * f + 4.5}M${16 * f} ${16 * f - 4.5}V${16 * f + 4.5}" stroke="${c}" stroke-width="${lw}" stroke-linecap="round" fill="none"/>` },
  { id: "waves", name: "Sóng", w: 48, h: 24, min: 12, th: 0.8, lines: 1, draw: (f, c, lw) => `<path d="M0 ${12 * f}Q${12 * f} ${12 * f - 6 * f} ${24 * f} ${12 * f}T${48 * f} ${12 * f}" stroke="${c}" stroke-width="${lw}" fill="none"/>` },
  { id: "hex", name: "Lục giác", w: 27.713, h: 48, min: 14, th: 1, lines: 1, draw: (f, c, lw) => {
    const a = 16 * f, W = 27.713 * f, H = 48 * f, p = (v) => Math.round(v * 100) / 100;
    return `<path d="M0 ${p(a / 2)}L${p(W / 2)} 0L${p(W)} ${p(a / 2)}M0 ${p(a / 2)}V${p(a * 1.5)}M${p(W)} ${p(a / 2)}V${p(a * 1.5)}M0 ${p(a * 1.5)}L${p(W / 2)} ${p(a * 2)}L${p(W)} ${p(a * 1.5)}M${p(W / 2)} ${p(a * 2)}V${p(H)}" stroke="${c}" stroke-width="${lw}" stroke-linejoin="round" fill="none"/>`; } },
  { id: "plain", name: "Giấy trơn", special: 1 },
  { id: "noise", name: "Giấy nhám", special: 1 },
  { id: "gradient", name: "Gradient", special: 1 }
];
const BG_BY_ID = {}; BG_PATTERNS.forEach((p) => { BG_BY_ID[p.id] = p; });
const BG_LIGHT = [["Trắng", "#FFFFFF"], ["Kem", "#FBF5E6"], ["Vàng nhạt", "#FFF4C2"], ["Xanh mint", "#DDF3E8"], ["Xanh trời", "#DCEBFA"], ["Hồng nhạt", "#FBE3E8"], ["Tím nhạt", "#EBE4F8"], ["Xám nhạt", "#E9E8E4"]];
const BG_DARK = [["Đen TISA", "#17150F"], ["Than chì", "#2B2D31"], ["Xanh navy", "#14213D"], ["Xanh rêu", "#1E3A2B"], ["Tím đậm", "#2A1B47"], ["Nâu", "#3B2A20"], ["Rượu vang", "#3D1522"], ["Xanh petrol", "#0F3A40"]];
const BG_INKS = [["Xám", "#9A968A"], ["Vàng", "#E2A81C"], ["Đỏ", "#EF5B5B"], ["Xanh dương", "#2D9CDB"], ["Xanh lá", "#3FA858"], ["Hồng", "#D946A8"], ["Trắng", "#FFFFFF"], ["Đen", "#17150F"]];

/* ---- màu ---- */
function bgHex(v) {
  if (typeof v !== "string") return null; v = v.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(v)) return ("#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]).toUpperCase();
  return null;
}
function bgSanitize(b) {
  if (!b || typeof b !== "object") return undefined;
  const p = typeof b.p === "string" && BG_BY_ID[b.p] ? b.p : "dots", c = bgHex(b.c), k = bgHex(b.k);
  if (p === "dots" && !c && !k) return undefined;
  return { p, c: c || null, k: k || null };
}
const bgRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function bgMix(a, b, t) {
  const A = bgRgb(a), B = bgRgb(b); let o = "#";
  for (let i = 0; i < 3; i++) o += Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, "0");
  return o.toUpperCase();
}
const bgCR = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const BG_LIGHT_INK = "#F1EDE2", BG_DARK_INK = "#17150F";
const bgIsDark = (c) => bgCR(c, BG_LIGHT_INK) > bgCR(c, BG_DARK_INK);
/* bảng màu dẫn xuất từ màu nền tùy chọn (chỉ áp cho khung vẽ, không đụng giao diện ứng dụng) */
function bgPal() {
  const b = bgCur(); if (!b || !b.c) return null; // bgCur: nền tối trình chiếu (p7pr.js)
  if (S.bgPalKey === b.c) return S.bgPalV;
  const c = b.c, dark = bgIsDark(c), ink = dark ? BG_LIGHT_INK : BG_DARK_INK;
  let ink2 = ink; for (let w = 0.42; w >= 0; w -= 0.04) { ink2 = bgMix(ink, c, w); if (bgCR(ink2, c) >= 4.6) break; }
  let surface = dark ? bgMix(c, "#FFFFFF", 0.07) : bgMix(c, "#FFFFFF", 0.7);
  if (bgCR(ink, surface) < 5) { for (let t = 0; t <= 0.7; t += 0.05) { surface = bgMix(c, dark ? "#000000" : "#FFFFFF", t); if (bgCR(ink, surface) >= 5) break; } } // nền trung tính: mặt nút phải đủ tương phản với chữ
  const v = { bg: c, dark, ink, ink2, surface, surface2: dark ? bgMix(c, "#FFFFFF", 0.13) : bgMix(c, "#000000", 0.06), line: bgMix(c, ink, dark ? 0.16 : 0.14) };
  S.bgPalKey = c; S.bgPalV = v; return v;
}
/* đặt biến CSS trên khung vẽ → mọi thứ trong khung (S.T, ô soạn thảo, đường nối…) tự đổi theo */
function bgVars() {
  const cv = S.cv; if (!cv) return; const P = bgPal(); const key = P ? P.bg : "";
  if (S.bgVarKey === key) return; S.bgVarKey = key;
  const m = { "--bg": "bg", "--surface": "surface", "--surface-2": "surface2", "--line": "line", "--ink": "ink", "--ink-2": "ink2" };
  Object.keys(m).forEach((n) => { if (P) cv.style.setProperty(n, P[m[n]]); else cv.style.removeProperty(n); });
}
function bgPost() {
  const T = S.T; if (!T) return;
  T.bg = bgHex(T.bg) || "#F4F3EF"; T.line = bgHex(T.line) || "#DCD8CC"; T.ink = bgHex(T.ink) || "#17150F";
  { const cb = S.doc && bgCur(); T.custom = !!(cb && cb.c); } T.dark = bgIsDark(T.bg);
  bgPaint(); if (S.bgOpen) bgPanelSync();
}
/* màu nhấn (xanh chọn…) phải đủ rõ trên nền tùy chọn: nếu tương phản < 3 thì làm đậm/nhạt lại */
function bgAccent(c) {
  const T = S.T; if (!T || !T.custom) return c; const bgc = T.bg; if (bgCR(c, bgc) >= 3) return c;
  let best = c, br = bgCR(c, bgc); [0.25, 0.4, 0.55, 0.7].forEach((t) => [bgMix(c, "#000000", t), bgMix(c, "#FFFFFF", t)].forEach((x) => { const r = bgCR(x, bgc); if (r > br) { br = r; best = x; } }));
  return best;
}
/* nét/chữ đen mặc định (#17150F) trên nền tối tùy chọn → đổi sang màu chữ sáng để đọc được */
const bgInkFix = (c) => (S.T && S.T.custom && S.T.dark && typeof c === "string" && c.toUpperCase() === "#17150F" ? S.T.ink : c);
const bgTextCol = (s) => (s.bg ? s.c : bgInkFix(s.c));

/* ---- dựng ô họa tiết ---- */
const BG_ENC = (svg) => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
function bgInkOf(bg, T) { return (bg && bg.k) || T.line; }
function bgNoiseSvg(sz, rgb, a) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}"><filter id="n" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 ${rgb[0] / 255} 0 0 0 0 ${rgb[1] / 255} 0 0 0 0 ${rgb[2] / 255} 0 ${(a * 2.2).toFixed(3)} 0 0 ${(-a * 0.9).toFixed(3)}"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`;
}
function bgNoiseCol(bg, T) { return bg && bg.k ? bg.k : T.dark ? "#FFFFFF" : "#000000"; }
function bgGradStops(bg, T) {
  const base = T.bg, dark = T.dark;
  if (bg && bg.k) return [bgMix(base, "#FFFFFF", dark ? 0.1 : 0.5), bgMix(base, bg.k, dark ? 0.3 : 0.32)];
  return [bgMix(base, "#FFFFFF", dark ? 0.12 : 0.55), bgMix(base, "#000000", dark ? 0.32 : 0.09)];
}
function bgTileFor(P, f, ink, bgc) {
  const W = P.w * f, H = P.h * f, lw = 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${+W.toFixed(3)}" height="${+H.toFixed(3)}"${P.lines ? ' shape-rendering="crispEdges"' : ""}>${P.draw(f, ink, lw, { bgc })}</svg>`;
  return { uri: BG_ENC(svg), w: W, h: H };
}
const BG_CACHE = new Map();
function bgCached(key, mk) { let v = BG_CACHE.get(key); if (!v) { v = mk(); if (BG_CACHE.size > 120) BG_CACHE.clear(); BG_CACHE.set(key, v); } return v; }

/* vẽ nền lên khung (gọi từ applyView mỗi lần kéo/zoom và từ themeColors khi đổi màu/giao diện) */
function bgPaint() {
  const cv = S.cv, v = S.view, T = S.T; if (!cv || !T || !S.doc) return;
  const b = bgCur(), st = cv.style;
  if (!b) { // giao diện cũ, giữ nguyên: chấm 24px theo CSS
    if (S.bgImg) { st.backgroundImage = ""; S.bgImg = ""; }
    let g = 24 * v.k; if (g < 12) g *= 4;
    st.backgroundSize = g + "px " + g + "px"; st.backgroundPosition = v.x + "px " + v.y + "px"; return;
  }
  const P = BG_BY_ID[b.p] || BG_BY_ID.dots; let img = "none", size = "100% 100%", pos = "0 0";
  if (P.id === "plain") img = "none";
  else if (P.id === "gradient") { const g = bgGradStops(b, T); img = `linear-gradient(135deg,${g[0]} 0%,${bgMix(g[0], g[1], 0.5)} 50%,${g[1]} 100%)`; }
  else if (P.id === "noise") {
    const col = bgNoiseCol(b, T); const t = bgCached("n|" + col + "|" + T.dark, () => BG_ENC(bgNoiseSvg(BG_NOISE_SZ, bgRgb(col), T.dark ? 0.1 : 0.09)));
    img = t; size = BG_NOISE_SZ + "px " + BG_NOISE_SZ + "px"; pos = v.x + "px " + v.y + "px";
  } else {
    let f = v.k; if (P.w * f < P.min && P.h * f < P.min) f *= 4;
    const ink = bgInkOf(b, T), fq = Math.round(f * 1000) / 1000;
    const t = bgCached(P.id + "|" + ink + "|" + fq, () => bgTileFor(P, fq, ink, T.bg));
    img = t.uri; size = +t.w.toFixed(3) + "px " + +t.h.toFixed(3) + "px"; pos = v.x + "px " + v.y + "px";
  }
  if (S.bgImg !== img) { st.backgroundImage = img; S.bgImg = img; }
  st.backgroundSize = size; st.backgroundPosition = pos;
}

/* markup nền cho SVG xuất (PNG/SVG/PDF): <defs> + rect màu nền + rect họa tiết, căn theo toạ độ bản đồ (khớp 100% với nền trên màn hình).
   opts.noFilter: bỏ họa tiết dùng bộ lọc (giấy nhám) cho bộ xuất PDF không hỗ trợ filter. Phải gọi sau themeColors(). */
function bgSvgDefs(x, y, w, h, opts) {
  opts = opts || {}; const T = S.T || themeColors(); const b = S.doc && S.doc.bg;
  const base = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${T.bg}"/>`;
  if (!b) return base;
  const P = BG_BY_ID[b.p] || BG_BY_ID.dots; if (P.id === "plain") return base;
  if (P.id === "gradient") {
    const g = bgGradStops(b, T);
    return `<defs><linearGradient id="mmbg-g" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${x + w}" y2="${y + h}"><stop offset="0" stop-color="${g[0]}"/><stop offset=".5" stop-color="${bgMix(g[0], g[1], 0.5)}"/><stop offset="1" stop-color="${g[1]}"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#mmbg-g)"/>`;
  }
  if (P.id === "noise") {
    if (opts.noFilter) return base; const col = bgRgb(bgNoiseCol(b, T)), a = T.dark ? 0.1 : 0.09;
    return `${base}<defs><filter id="mmbg-n" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 ${col[0] / 255} 0 0 0 0 ${col[1] / 255} 0 0 0 0 ${col[2] / 255} 0 ${(a * 2.2).toFixed(3)} 0 0 ${(-a * 0.9).toFixed(3)}"/></filter></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" filter="url(#mmbg-n)"/>`;
  }
  const ink = bgInkOf(b, T);
  return `<defs><pattern id="mmbg-p" patternUnits="userSpaceOnUse" x="0" y="0" width="${P.w}" height="${P.h}">${P.draw(1, ink, 1, { bgc: T.bg })}</pattern></defs>${base}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#mmbg-p)"/>`;
}

/* ---- thay đổi nền (có hoàn tác, lưu tự động) ---- */
function bgSet(patch, kind, drag) {
  const d = S.doc; if (!d) return;
  const cur = Object.assign({ p: "dots", c: null, k: null }, d.bg || {}); const nxt = bgSanitize(Object.assign({}, cur, patch));
  if (JSON.stringify(nxt || null) === JSON.stringify(d.bg || null)) return;
  /* mỗi lần bấm họa tiết/màu = 1 bước hoàn tác; kéo chọn màu tùy chọn (nhiều sự kiện input liên tiếp) gộp thành 1 bước cho tới khi thả (change) */
  const key = "bg:" + kind + (drag ? ":drag" : ""), now = Date.now();
  if (!(drag && S.fmtKey === key && S.undo.length)) { pushUndo(); S.fmtKey = key; }
  S.fmtT = now;
  const colChanged = (nxt ? nxt.c : null) !== (d.bg ? d.bg.c : null);
  if (nxt) d.bg = nxt; else delete d.bg;
  if (colChanged) renderAll(); // màu nền đổi → màu chữ/nút/đường nối trên khung vẽ dẫn xuất lại (S.T)
  bgPaint(); bgPanelSync(true); touch();
}

/* ---- giao diện: nút “Nền” + bảng chọn ---- */
const BG_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M3.5 9.5h17M3.5 15h17M9.5 3.5v17M15 3.5v17" opacity=".55"/><circle cx="12.2" cy="12.2" r="2.1" fill="currentColor" stroke="none"/></svg>';
function bgInit() {
  const top = q(".mm-top"), tg = top && top.querySelector('[data-act="panel-toggle"]'); if (!tg) return;
  const b = document.createElement("button"); b.className = "mm-btn mm-bg-btn"; b.type = "button"; b.setAttribute("data-bgopen", "1");
  b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false"); b.title = "Đổi nền (họa tiết & màu)"; b.setAttribute("aria-label", "Đổi nền");
  b.innerHTML = BG_ICON + '<span class="mm-bg-lbl">Nền</span>'; tg.insertAdjacentElement("afterend", b);
  const pop = document.createElement("div"); pop.className = "mm-bgp"; pop.hidden = true; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", "Đổi nền sơ đồ");
  pop.innerHTML = `<div class="mm-bgp-grab" aria-hidden="true"></div>
    <div class="mm-bgp-h"><b>Đổi nền</b><button type="button" class="mm-btn" data-bgx="close" aria-label="Đóng" title="Đóng">${ico("close")}</button></div>
    <div class="mm-bgp-b">
      <section><h4>Họa tiết</h4><div class="mm-bg-pats"></div></section>
      <section><h4>Màu nền</h4><div class="mm-bg-sw mm-bg-sw-c"></div></section>
      <section><h4>Màu họa tiết <small>(tùy chọn)</small></h4><div class="mm-bg-sw mm-bg-sw-k"></div></section>
    </div>
    <div class="mm-bgp-f"><button type="button" class="mm-btn2" data-bgx="reset">Đặt lại</button><button type="button" class="mm-btn2 mm-bgp-ok" data-bgx="close">Xong</button></div>`;
  q(".mm-main").appendChild(pop); S.bgPop = pop; S.bgBtn = b; bgPanelBuild();
  b.addEventListener("click", (e) => { e.stopPropagation(); bgToggle(); });
  pop.addEventListener("click", bgPopClick);
  pop.addEventListener("input", (e) => { const t = e.target; if (t.matches("input[type=color]")) bgSet(t.dataset.bgcol === "k" ? { k: t.value } : { c: t.value }, t.dataset.bgcol, true); });
  pop.addEventListener("change", (e) => { if (e.target.matches("input[type=color]")) S.fmtKey = null; });
  document.addEventListener("pointerdown", (e) => { if (S.bgOpen && !pop.contains(e.target) && !b.contains(e.target)) bgClose(); }, true);
  document.addEventListener("keydown", (e) => { if (S.bgOpen && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); bgClose(true); } }, true);
  window.addEventListener("resize", () => { if (S.bgOpen) bgPlace(); });
}
function bgToggle() { if (S.bgOpen) bgClose(); else bgOpen(); }
function bgOpen() {
  if (!S.bgPop) return; stopEdit(true); closeMenus(); S.bgOpen = true; S.bgPop.hidden = false; S.bgBtn.setAttribute("aria-expanded", "true"); S.bgBtn.setAttribute("aria-pressed", "true");
  bgPanelSync(true); bgPlace(); const f = S.bgPop.querySelector("[aria-pressed=true]"); f && f.focus({ preventScroll: true });
}
function bgClose(refocus) {
  if (!S.bgOpen) return; S.bgOpen = false; S.bgPop.hidden = true; S.bgBtn.setAttribute("aria-expanded", "false"); S.bgBtn.setAttribute("aria-pressed", "false"); S.fmtKey = null;
  if (refocus) S.bgBtn.focus({ preventScroll: true });
}
function bgPlace() {
  const pop = S.bgPop, mr = q(".mm-main").getBoundingClientRect();
  if (isPhone()) { pop.style.left = pop.style.top = ""; return; }
  const br = S.bgBtn.getBoundingClientRect(), w = pop.offsetWidth || 340;
  pop.style.left = clamp(br.left - mr.left, 8, Math.max(8, mr.width - w - 8)) + "px"; pop.style.top = br.bottom - mr.top + 8 + "px";
}
function bgPopClick(e) {
  const t = e.target.closest("[data-bgp],[data-bgc],[data-bgk],[data-bgx]"); if (!t) return;
  if (t.dataset.bgp) bgSet({ p: t.dataset.bgp }, "p");
  else if (t.dataset.bgc != null) bgSet({ c: t.dataset.bgc || null }, "c");
  else if (t.dataset.bgk != null) bgSet({ k: t.dataset.bgk || null }, "k");
  else if (t.dataset.bgx === "close") bgClose(true);
  else if (t.dataset.bgx === "reset") { if (S.doc.bg) { bgSet({ p: "dots", c: null, k: null }, "reset"); toast("Đã đặt lại nền mặc định", "ok"); } }
}
/* ảnh xem trước họa tiết (ô nhỏ) theo màu nền hiện tại */
function bgThumb(P, bg, T) {
  const cb = Object.assign({}, bg, { p: P.id }), base = bgHex(T.bg) || "#F4F3EF";
  const strong = bg && bg.k ? bg.k : bgMix(T.line, T.ink, 0.28);
  if (P.id === "plain") return `background:${base}`;
  if (P.id === "gradient") { const g = bgGradStops(cb, T); return `background:linear-gradient(135deg,${g[0]},${bgMix(g[0], g[1], 0.5)} 50%,${g[1]})`; }
  if (P.id === "noise") { const col = bgNoiseCol(cb, T); return `background:${base} ${bgCached("nt|" + col + T.dark, () => BG_ENC(bgNoiseSvg(120, bgRgb(col), T.dark ? 0.2 : 0.18)))} 0 0/120px 120px`; }
  const t = bgCached("t|" + P.id + "|" + strong + "|" + P.th, () => bgTileFor(P, P.th, strong, base));
  return `background:${base} ${t.uri} 0 0/${+t.w.toFixed(2)}px ${+t.h.toFixed(2)}px`;
}
function bgPanelBuild() {
  const sw = (attr, name, hex) => `<button type="button" class="mm-swatch" data-${attr}="${hex}" style="background:${hex}" aria-pressed="false" aria-label="${name}" title="${name}"></button>`;
  const auto = (attr, txt, tip) => `<button type="button" class="mm-bg-auto" data-${attr}="" aria-pressed="false" aria-label="${tip}" title="${tip}"><i class="mm-sw-auto">A</i><span>${txt}</span></button>`;
  const cust = (kind, def) => `<label class="mm-bg-cust" title="Chọn màu tùy chọn"><input type="color" data-bgcol="${kind}" value="${def}" aria-label="Chọn màu tùy chọn"><span>Tùy chọn</span></label>`;
  S.bgPop.querySelector(".mm-bg-pats").innerHTML = BG_PATTERNS.map((P) => `<button type="button" class="mm-bg-pat" data-bgp="${P.id}" aria-pressed="false" title="${P.name}"><span class="mm-bg-th"></span><span class="mm-bg-nm">${P.name}</span></button>`).join("");
  S.bgPop.querySelector(".mm-bg-sw-c").innerHTML = '<div class="mm-bg-row">' + auto("bgc", "Tự động", "Tự động theo giao diện sáng/tối") + cust("c", "#ffffff") + '</div><small>Sáng</small><div class="mm-bg-grid">' + BG_LIGHT.map((x) => sw("bgc", x[0], x[1])).join("") + '</div><small>Tối</small><div class="mm-bg-grid">' + BG_DARK.map((x) => sw("bgc", x[0], x[1])).join("") + "</div>";
  S.bgPop.querySelector(".mm-bg-sw-k").innerHTML = '<div class="mm-bg-row">' + auto("bgk", "Tự động", "Tự động theo màu nền") + cust("k", "#9a968a") + '</div><div class="mm-bg-grid">' + BG_INKS.map((x) => sw("bgk", x[0], x[1])).join("") + "</div>";
}
function bgPanelSync(force) {
  if (!S.bgPop || !S.doc) return; const T = S.T || themeColors(); const b = S.doc.bg || null;
  const key = JSON.stringify([b, T.bg, T.line, T.ink, S.bgOpen]); if (!force && S.bgPanelKey === key) return; S.bgPanelKey = key;
  const curP = b ? b.p : "dots", curC = b ? b.c : null, curK = b ? b.k : null, pop = S.bgPop;
  pop.querySelectorAll(".mm-bg-pat").forEach((el) => {
    const P = BG_BY_ID[el.dataset.bgp]; el.setAttribute("aria-pressed", String(curP === P.id));
    const th = el.firstElementChild, css = bgThumb(P, b, T); if (th.dataset.css !== css) { th.dataset.css = css; th.style.cssText = css; }
  });
  const mark = (sel, attr, cur, list, kind, defv) => {
    pop.querySelectorAll(sel + " .mm-swatch," + sel + " .mm-bg-auto").forEach((el) => el.setAttribute("aria-pressed", String((el.dataset[attr] || null) === cur)));
    const lb = pop.querySelector(sel + " .mm-bg-cust"), inp = lb.querySelector("input"); const on = !!cur && !list.some((x) => x[1] === cur);
    lb.classList.toggle("mm-on", on); if (cur && inp.value.toUpperCase() !== cur) inp.value = cur.toLowerCase(); else if (!cur && document.activeElement !== inp) inp.value = defv;
  };
  mark(".mm-bg-sw-c", "bgc", curC, BG_LIGHT.concat(BG_DARK), "c", "#ffffff"); mark(".mm-bg-sw-k", "bgk", curK, BG_INKS, "k", "#9a968a");
  pop.querySelector('[data-bgx="reset"]').disabled = !b; S.bgBtn.classList.toggle("mm-bg-on", !!b);
}

if (window.__mmDbg) Object.assign(window.__mmDbg, { bgSet, bgSvgDefs, bgPal, bgPaint, bgSanitize, BG_PATTERNS, BG_LIGHT, BG_DARK });
/* ===================== Chế độ xem Outline (dàn ý) — kiểu XMind =====================
   Cùng một tài liệu S.doc.nodes, hai cách xem: "Sơ đồ" (canvas SVG) và "Outline" (danh sách gạch đầu dòng).
   - S.olOn: đang xem Outline. Khi bật, renderAll() chỉ vẽ lại Outline (khung SVG bị ẩn) → gõ chữ không phải dựng lại sơ đồ.
   - Mỗi dòng = một <textarea> (IME tiếng Việt an toàn), chiều cao tự giãn bằng ::after phản chiếu data-v.
   - Mọi thao tác dùng pushUndo()/snapshot()/restore() chung với canvas; gõ chữ được gộp thành 1 bước hoàn tác.
   - Điểm gắn với file khác: renderAll() (p4), syncUI() (p7), onKey() (p6), init() (p8) — mỗi nơi 1 dòng gọi vào đây. */
ICONS.list = "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01";
ICONS.hub = "M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM10.2 10.6 6.5 7.5M13.8 10.6l3.7-3.1M10.2 13.4l-3.7 3.1M13.8 13.4l3.7 3.1M4.5 5.5h3v3h-3zM16.5 5.5h3v3h-3zM4.5 15.5h3v3h-3zM16.5 15.5h3v3h-3z";
ICONS.paste = "M9 4h6v3H9zM15 5.5h2a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6.5a1 1 0 0 1 1-1h2M9.5 12h5M9.5 16h3";

const OL = {
  el: null, list: null, ind: null, rows: new Map(), order: [], edit: null, drag: null, menu: null, dlg: null,
  stale: false, lt: 0, idle: 0, patching: false, comp: false, doc: null, selSig: "", lastKey: 0, enterH: false, mirror: null, sc: 0
};
const OL_BUL = ["•", "◦", "▪"];
const OL_VK = "mm-view";
const OL_IND = 26;
const isOlTa = (el) => !!(el && el.tagName === "TEXTAREA" && el.closest && el.closest(".mm-ol-tx"));
const olRowId = (el) => { const r = el && el.closest ? el.closest(".mm-ol-row") : null; return r ? r.dataset.id : null; };
const olEsc = (s) => esc(s);
/* đường link của nhánh (n.url gắn tay, hoặc link tự nhận trong chữ / ghi chú) — primaryUrl() nằm trong p7a.js */
function olLink(n) { try { return (n && primaryUrl(n)) || ""; } catch (e) { return ""; } }

/* ---------------------------------------------------------------- khởi tạo giao diện */
function olInit() {
  const tp = q(".mm-pill-title");
  tp.insertAdjacentHTML("beforeend", `<div class="mm-vseg" role="group" aria-label="Chế độ xem"><button type="button" class="mm-vbtn" data-ol="view-map" aria-pressed="true" title="Xem dạng sơ đồ">${ico("hub")}<span>Sơ đồ</span></button><button type="button" class="mm-vbtn" data-ol="view-ol" aria-pressed="false" title="Xem dạng dàn ý (outline)">${ico("list")}<span>Outline</span></button></div>`);
  const ex = q('[data-act="export-menu"]');
  if (ex) ex.insertAdjacentHTML("beforebegin", `<button type="button" class="mm-btn mm-btn-l" data-ol="paste" title="Dán dàn ý — tạo nhánh từ danh sách có thụt lề" aria-label="Dán dàn ý">${ico("paste")}<span class="mm-lbl">Dán dàn ý</span></button>`);
  q(".mm-cv").insertAdjacentHTML("afterend",
    `<div class="mm-ol" hidden tabindex="-1" aria-label="Dàn ý của sơ đồ"><div class="mm-ol-card"><div class="mm-ol-list" role="tree" aria-label="Dàn ý"><div class="mm-ol-ind" hidden></div></div>`
    + `<div class="mm-ol-foot"><button type="button" class="mm-ol-addb" data-ol="add">${ico("plus", 2.4)} Thêm nhánh</button><button type="button" class="mm-ol-addb" data-ol="paste">${ico("paste")} Dán dàn ý</button></div>`
    + `<p class="mm-ol-tip">Enter: dòng mới · Tab / Shift+Tab: thụt vào / thụt ra · Backspace ở dòng trống: xóa · Alt+↑/↓: đổi thứ tự · Shift+Enter: xuống dòng trong nhánh · kéo ⠿ để di chuyển</p></div></div>`);
  q(".mm-app").insertAdjacentHTML("beforeend",
    `<div class="mm-olimp" hidden><div class="mm-olimp-box" role="dialog" aria-modal="true" aria-label="Dán dàn ý">`
    + `<div class="mm-olimp-h"><div><h3>Dán dàn ý</h3><p>Dán danh sách có thụt lề (Tab hoặc dấu cách) và gạch đầu dòng “-”, “•”… — mỗi dòng sẽ thành một nhánh.</p></div><button type="button" class="mm-btn" data-ol="imp-x" aria-label="Đóng">${ico("close")}</button></div>`
    + `<textarea class="mm-olimp-ta" rows="9" spellcheck="false" aria-label="Nội dung dàn ý" placeholder="Ví dụ:&#10;Kế hoạch ra mắt khóa học&#10;- Chuẩn bị&#10;  - Chốt giáo trình&#10;  - Quay video giới thiệu&#10;- Truyền thông&#10;  - Chạy quảng cáo"></textarea>`
    + `<div class="mm-olimp-opt"><label>Thêm vào: <select class="mm-olimp-to" aria-label="Thêm vào nhánh"></select></label><span class="mm-olimp-sum" aria-live="polite"></span></div>`
    + `<div class="mm-olimp-f"><button type="button" class="mm-btn2" data-ol="imp-x">Hủy</button><button type="button" class="mm-btn2 mm-olimp-ok" data-ol="imp-ok" disabled>Tạo nhánh</button></div></div></div>`);
  OL.el = q(".mm-ol"); OL.list = q(".mm-ol-list"); OL.ind = q(".mm-ol-ind"); OL.dlg = q(".mm-olimp"); OL.built = true;
  // bổ sung phần hướng dẫn
  const hb = q(".mm-help-b"); if (hb) hb.insertAdjacentHTML("beforeend", `<h5>Chế độ Outline</h5><dl><dt>Enter / Shift+Enter</dt><dd>Dòng mới cùng cấp / xuống dòng trong nhánh</dd><dt>Tab / Shift+Tab</dt><dd>Thụt vào / thụt ra</dd><dt>Alt + ↑ / ↓</dt><dd>Đổi thứ tự trong cùng cấp</dd><dt>Backspace ở dòng trống</dt><dd>Xóa dòng đó</dd><dt>Kéo ⠿</dt><dd>Di chuyển nhánh (thả giữa hai dòng = cùng cấp, thả lên dòng = nhánh con)</dd></dl>`);

  const el = OL.el;
  S.root.addEventListener("click", olClick, true);
  el.addEventListener("pointerdown", olPointerDown);
  el.addEventListener("pointermove", olDragMove); el.addEventListener("pointerup", (e) => olDragEnd(e, false)); el.addEventListener("pointercancel", (e) => olDragEnd(e, true));
  el.addEventListener("keydown", olKeydown);
  el.addEventListener("input", olInput);
  el.addEventListener("beforeinput", olBeforeInput);
  el.addEventListener("paste", olPaste);
  el.addEventListener("focusin", olFocusIn);
  el.addEventListener("focusout", olFocusOut);
  el.addEventListener("compositionstart", () => { OL.comp = true; });
  el.addEventListener("compositionend", () => { OL.comp = false; });
  el.addEventListener("contextmenu", (e) => { const r = e.target.closest && e.target.closest(".mm-ol-row"); if (r && (e.target.closest(".mm-ol-h") || e.target.closest(".mm-ol-more"))) e.preventDefault(); });
  OL.dlg.addEventListener("keydown", olDlgKey);
  OL.dlg.addEventListener("input", (e) => { if (e.target.classList.contains("mm-olimp-ta")) olDlgSum(); });
  OL.dlg.addEventListener("pointerdown", (e) => { if (e.target === OL.dlg) olCloseImport(); });
  document.addEventListener("pointerdown", (e) => { if (OL.menu && !OL.menu.el.contains(e.target) && !(e.target.closest && e.target.closest(".mm-ol-more"))) olCloseMenu(); }, true);
  let on = false; try { on = localStorage.getItem(OL_VK) === "ol"; } catch (e) {}
  if (on) { S.olOn = true; el.hidden = false; }
  olSync();
}

/* ---------------------------------------------------------------- bật / tắt chế độ xem */
function olStore(on) { try { localStorage.setItem(OL_VK, on ? "ol" : "map"); } catch (e) {} }
function setOutlineView(on) {
  on = !!on; if (on === !!S.olOn || !S.doc) return;
  if (S.present) return;
  if (S.mode === "draw") setMode("select");
  if (S.editing) stopEdit(true); stopTextEdit(true); if (S.linkMode) cancelLinkMode(); closeMenus(); closeHelp();
  if (on) {
    olFlushLayout(); S.olOn = true; OL.el.hidden = false; olStore(true);
    olRender(true); olSync(); syncUI(); olScrollSel(true);
    try { OL.el.focus({ preventScroll: true }); } catch (e) {}
  } else {
    commitEdit(); olCloseMenu(); olCloseImport(true); olFlushLayout();
    S.olOn = false; OL.el.hidden = true; olStore(false);
    S.msel = null; S.mselOwner = null;
    relayout(); renderAll(); olSync(); syncUI();
    if (S.sel && S.L[S.sel]) ensureVisible(S.sel);
    S.cv && S.cv.focus({ preventScroll: true });
  }
}
/* gọi từ syncUI(): cập nhật nút bật/tắt, lớp CSS, vùng chọn */
function olSync() {
  if (!S.root || !OL.built) return;
  const on = !!S.olOn, app = q(".mm-app");
  app.classList.toggle("mm-ol-on", on);
  qa('[data-ol="view-map"]').forEach((b) => b.setAttribute("aria-pressed", String(!on)));
  qa('[data-ol="view-ol"]').forEach((b) => b.setAttribute("aria-pressed", String(on)));
  if (!on || !S.doc) return;
  const sig = (S.sel || "") + "|" + (msActive() ? Array.from(S.msel).join(",") : "");
  if (sig !== OL.selSig) { OL.selSig = sig; OL.rows.forEach((row, key) => { if (key !== "__sec") row.classList.toggle("mm-ol-sel", isSelected(key)); }); }
  if (OL.edit && OL.edit.dirty) { const u = q('[data-act="undo"]'); if (u) u.disabled = false; }
  const sb = q('[data-act="sibling"]'); if (sb && S.doc) sb.disabled = !S.sel || !S.doc.nodes[S.sel];
}

/* ---------------------------------------------------------------- vẽ (so khớp DOM) */
function olFlushLayout() { clearTimeout(OL.lt); if (OL.stale && S.doc) { OL.stale = false; relayout(); } }
function olLayoutDirty() { OL.stale = true; clearTimeout(OL.lt); OL.lt = setTimeout(olFlushLayout, 300); }
function olEntries() {
  const N = S.doc.nodes, out = [];
  const walk = (id, d) => { out.push({ key: id, id, d }); if (!N[id].cl) N[id].ch.forEach((c) => walk(c, d + 1)); };
  if (!rootHidden()) walk(S.doc.rootId, -1);
  const fl = floatRoots(); if (fl.length) { out.push({ key: "__sec", sec: true }); fl.forEach((f) => walk(f, 0)); }
  return out;
}
function olMkRow(id) {
  const row = document.createElement("div"); row.className = "mm-ol-row"; row.dataset.id = id; row.setAttribute("role", "treeitem");
  row.innerHTML = `<button type="button" class="mm-ol-h" data-ol="h" tabindex="-1" aria-label="Kéo để di chuyển" title="Kéo để di chuyển">⠿</button>`
    + `<button type="button" class="mm-ol-chev" data-ol="chev" tabindex="-1" aria-label="Thu gọn / mở rộng" title="Thu gọn / mở rộng">${ico("chev", 2.6)}</button>`
    + `<span class="mm-ol-bul" data-ol="bul" aria-hidden="true"></span><span class="mm-ol-ic" aria-hidden="true" hidden></span>`
    + `<div class="mm-ol-tx"><textarea rows="1" spellcheck="false" autocomplete="off" autocapitalize="off" enterkeyhint="enter" aria-label="Nội dung nhánh"></textarea></div>`
    + `<span class="mm-ol-bd"></span>`
    + `<button type="button" class="mm-ol-more" data-ol="more" tabindex="-1" aria-label="Tùy chọn nhánh" aria-haspopup="menu" title="Tùy chọn"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button>`;
  row._ta = row.querySelector("textarea"); row._tx = row.querySelector(".mm-ol-tx"); row._bul = row.querySelector(".mm-ol-bul");
  row._ic = row.querySelector(".mm-ol-ic"); row._bd = row.querySelector(".mm-ol-bd");
  return row;
}
function olMkSec() {
  const s = document.createElement("div"); s.className = "mm-ol-sec"; s.dataset.id = "__sec"; s.setAttribute("role", "presentation");
  s.innerHTML = `<b>Ô tự do</b><small>các chủ đề đứng riêng, chưa gắn vào nhánh nào</small>`; return s;
}
const NOTE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v16H6zM9 9h6M9 13h6M9 17h3"/></svg>`;
function olUpdateRow(row, en) {
  const N = S.doc.nodes, id = en.id, n = N[id], d = en.d, isRoot = id === S.doc.rootId;
  const kids = n.ch.length, col = bcol(id), cnt = n.cl && kids ? countDesc(id) : 0, lk = olLink(n);
  const sig = [d, kids ? 1 : 0, n.cl ? 1 : 0, n.ic || "", n.note ? n.note.slice(0, 80) : "", lk, col, cnt, isRoot ? 1 : 0].join("\u0001");
  if (row._sig !== sig) {
    row._sig = sig; row.style.setProperty("--d", Math.max(0, d)); row.dataset.d = d;
    row.classList.toggle("mm-ol-root", isRoot); row.classList.toggle("mm-ol-top", d === 0); row.classList.toggle("mm-ol-has", !!kids); row.classList.toggle("mm-ol-cl", !!n.cl && !!kids);
    row.setAttribute("aria-level", String(Math.max(1, d + 2)));
    if (kids) row.setAttribute("aria-expanded", String(!n.cl)); else row.removeAttribute("aria-expanded");
    row._bul.textContent = OL_BUL[Math.max(0, d) % 3]; row._bul.style.color = col;
    row._ic.textContent = n.ic || ""; row._ic.hidden = !n.ic;
    let bd = "";
    if (n.note) bd += `<span class="mm-ol-nt" title="${olEsc(n.note.slice(0, 300))}" role="img" aria-label="Có ghi chú">${NOTE_SVG}</span>`;
    if (lk) bd += `<button type="button" class="mm-ol-lk" data-ol="lk" tabindex="-1" title="${olEsc(lk)} — bấm để mở" aria-label="Mở đường link">${ico("link")}</button>`;
    if (cnt) bd += `<span class="mm-ol-cnt" title="${cnt} nhánh con đang thu gọn">+${cnt > 99 ? "99" : cnt}</span>`;
    row._bd.innerHTML = bd;
  }
  row.classList.toggle("mm-ol-sel", isSelected(id));
  const ta = row._ta;
  if (ta.value !== n.t && !(OL.comp && ta === document.activeElement)) ta.value = n.t;
  if (row._tx.dataset.v !== n.t) row._tx.dataset.v = n.t;
  const ph = isRoot ? "Chủ đề trung tâm" : "Nhập nội dung…"; if (ta.placeholder !== ph) ta.placeholder = ph;
}
function olRender(force) {
  if (!OL.built || !S.olOn || !S.doc) return;
  if (OL.doc !== S.doc) { OL.rows.forEach((r) => r.remove()); OL.rows.clear(); OL.doc = S.doc; OL.selSig = ""; olCloseMenu(); }
  if (OL.nodes !== S.doc.nodes) { OL.nodes = S.doc.nodes; OL.edit = null; } // đổi map / hoàn tác: bỏ mốc gõ chữ cũ
  const ent = olEntries(), act = document.activeElement;
  const keep = act && isOlTa(act) && OL.el.contains(act) ? { ta: act, s: act.selectionStart, e: act.selectionEnd, d: act.selectionDirection } : null;
  OL.patching = true;
  try {
    const seen = new Set(); let cur = OL.list.firstElementChild;
    if (cur === OL.ind) cur = OL.ind.nextElementSibling;
    ent.forEach((en) => {
      let row = OL.rows.get(en.key);
      if (!row) { row = en.sec ? olMkSec() : olMkRow(en.id); OL.rows.set(en.key, row); }
      seen.add(en.key);
      if (row === cur) cur = cur.nextElementSibling; else OL.list.insertBefore(row, cur);
      if (!en.sec) olUpdateRow(row, en);
    });
    OL.rows.forEach((row, key) => { if (!seen.has(key)) { row.remove(); OL.rows.delete(key); } });
    OL.order = ent.filter((e) => !e.sec).map((e) => e.id);
    if (OL.ind.parentNode === OL.list && OL.list.firstElementChild !== OL.ind) OL.list.insertBefore(OL.ind, OL.list.firstElementChild);
    if (keep && keep.ta.isConnected && document.activeElement !== keep.ta) { keep.ta.focus({ preventScroll: true }); try { keep.ta.setSelectionRange(keep.s, keep.e, keep.d); } catch (e) {} }
  } finally { OL.patching = false; }
  OL.selSig = "";
  olSync();
}
function olScrollTo(row, center) {
  if (!row || !OL.el || OL.el.hidden || OL.el.offsetParent === null) return;
  const sc = OL.el, r = row.getBoundingClientRect(), c = sc.getBoundingClientRect(); const pad = 12;
  if (center && (r.top < c.top + pad || r.bottom > c.bottom - pad)) { sc.scrollTop += r.top - c.top - (c.height - r.height) / 2; return; }
  if (r.top < c.top + pad) sc.scrollTop -= c.top + pad - r.top; else if (r.bottom > c.bottom - pad) sc.scrollTop += r.bottom - c.bottom + pad;
}
function olScrollSel(center) { const row = S.sel && OL.rows.get(S.sel); if (row) olScrollTo(row, center); }

/* ---------------------------------------------------------------- chọn dòng / lấy nét */
function olSelect(id) {
  if (!S.doc || !S.doc.nodes[id]) return;
  if (S.sel === id && !S.msel && !S.selText && !S.rsel) return;
  S.sel = id; S.msel = null; S.mselOwner = null; S.rsel = null; S.selText = null; syncUI();
}
function olFocus(id, caret) {
  const row = OL.rows.get(id); if (!row) return;
  const ta = row._ta; ta.focus({ preventScroll: true });
  const len = ta.value.length;
  try {
    if (caret === "end" || caret == null) ta.setSelectionRange(len, len);
    else if (caret === "all") ta.setSelectionRange(0, len);
    else if (typeof caret === "number") ta.setSelectionRange(Math.min(caret, len), Math.min(caret, len));
    else if (caret && typeof caret === "object") ta.setSelectionRange(Math.min(caret.s, len), Math.min(caret.e, len));
  } catch (e) {}
  olScrollTo(row);
}
function olFocusedId() { const a = document.activeElement; return isOlTa(a) && OL.el.contains(a) ? olRowId(a) : null; }
function olCaret(ta) { return { s: ta.selectionStart, e: ta.selectionEnd }; }

/* ---------------------------------------------------------------- gõ chữ & nhóm hoàn tác */
function commitEdit(keep) {
  clearTimeout(OL.idle); const e = OL.edit; if (!e) return;
  if (e.dirty && S.doc) {
    const now = snapshot();
    if (now !== e.snap) { S.undo.push(e.snap); if (S.undo.length > MAXHIST) S.undo.shift(); S.redo = []; S.fmtKey = null; }
    e.dirty = false;
    if (keep) e.snap = now;
    syncUI();
  }
  if (!keep) OL.edit = null;
}
function olBaseline() {
  const a = document.activeElement;
  if (isOlTa(a) && OL.el.contains(a) && S.doc) OL.edit = { id: olRowId(a), snap: snapshot(), dirty: false }; else OL.edit = null;
}
function olFocusIn(e) {
  const ta = e.target; if (!isOlTa(ta)) return; const id = olRowId(ta);
  if (OL.edit && OL.edit.id !== id) commitEdit();
  if (!OL.edit || OL.edit.id !== id) OL.edit = { id, snap: snapshot(), dirty: false };
  olSelect(id);
}
function olFocusOut(e) {
  if (OL.patching) return; const ta = e.target; if (!isOlTa(ta)) return;
  commitEdit(); const id = olRowId(ta);
  if (S.doc && id === S.doc.rootId && !S.doc.nodes[id].t.trim()) { S.doc.nodes[id].t = "Chủ đề trung tâm"; ta.value = "Chủ đề trung tâm"; ta.parentNode.dataset.v = ta.value; touch(); olLayoutDirty(); }
}
function olInput(e) {
  const ta = e.target; if (!isOlTa(ta) || !S.doc) return;
  const id = olRowId(ta), n = S.doc.nodes[id]; if (!n) return;
  n.t = ta.value; ta.parentNode.dataset.v = ta.value;
  if (!OL.edit || OL.edit.id !== id) OL.edit = { id, snap: null, dirty: false };
  const first = !OL.edit.dirty; OL.edit.dirty = true;
  touch(); olLayoutDirty(); if (first) syncUI();
  clearTimeout(OL.idle); OL.idle = setTimeout(() => commitEdit(true), 1300);
}
/* điện thoại (IME báo keyCode 229): Enter / Backspace-ở-dòng-trống đến qua beforeinput */
function olBeforeInput(e) {
  const ta = e.target; if (!isOlTa(ta) || e.isComposing) return; const id = olRowId(ta);
  if ((e.inputType === "insertParagraph" || e.inputType === "insertLineBreak") && OL.lastKey === 229 && !OL.enterH) { e.preventDefault(); olEnter(id, ta); }
  else if (e.inputType === "deleteContentBackward" && ta.value === "" && OL.lastKey === 229) { e.preventDefault(); olBackEmpty(id); }
}

/* ---------------------------------------------------------------- bàn phím trong dòng */
function olMirror(ta) {
  let m = OL.mirror; if (!m) { m = OL.mirror = document.createElement("div"); m.className = "mm-ol-mirror"; m.setAttribute("aria-hidden", "true"); OL.el.appendChild(m); }
  const cs = getComputedStyle(ta);
  m.style.cssText = `position:absolute;visibility:hidden;left:-9999px;top:0;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;box-sizing:border-box;width:${ta.clientWidth}px;font:${cs.font};letter-spacing:${cs.letterSpacing};line-height:${cs.lineHeight};padding:${cs.padding}`;
  return { m, lh: parseFloat(cs.lineHeight) || 24 };
}
function olCaretLines(ta) {
  const { m, lh } = olMirror(ta), v = ta.value, s = ta.selectionStart;
  m.textContent = v.slice(0, s) + "​"; const h1 = m.offsetHeight;
  m.textContent = v + "​"; const h2 = m.offsetHeight;
  return { first: h1 <= lh * 1.5, last: h2 - h1 < lh * 0.5 };
}
function olKeydown(e) {
  const ta = e.target; if (!isOlTa(ta)) return;
  e.stopPropagation(); OL.lastKey = e.keyCode; OL.enterH = false;
  if (e.isComposing || e.keyCode === 229) return;
  const id = olRowId(ta), k = e.key, mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey) {
    const kl = k.toLowerCase();
    if (kl === "z") { e.preventDefault(); e.shiftKey ? olRedo() : olUndo(); }
    else if (kl === "y") { e.preventDefault(); olRedo(); }
    return;
  }
  if (k === "Enter") { if (e.shiftKey) return; e.preventDefault(); OL.enterH = true; olEnter(id, ta); }
  else if (k === "Tab") { e.preventDefault(); e.shiftKey ? olOutdent(id, ta) : olIndent(id, ta); }
  else if (k === "Backspace" && ta.value === "" && !e.shiftKey) { e.preventDefault(); olBackEmpty(id); }
  else if (k === "ArrowUp" || k === "ArrowDown") {
    if (e.altKey) { e.preventDefault(); olMoveSibling(id, k === "ArrowUp" ? -1 : 1, ta); return; }
    if (e.shiftKey || ta.selectionStart !== ta.selectionEnd) return;
    const ln = olCaretLines(ta), up = k === "ArrowUp";
    if (up ? !ln.first : !ln.last) return;
    const i = OL.order.indexOf(id), to = OL.order[i + (up ? -1 : 1)]; e.preventDefault();
    if (to) olFocus(to, ta.selectionStart);
  }
  else if (k === "Escape") { e.preventDefault(); ta.blur(); try { OL.el.focus({ preventScroll: true }); } catch (x) {} }
  else if (k === "ContextMenu" || (k === "F10" && e.shiftKey)) { e.preventDefault(); const b = OL.rows.get(id) && OL.rows.get(id).querySelector(".mm-ol-more"); if (b) olOpenMenu(b, id); }
}
/* phím khi không đang gõ trong dòng (focus ở khung Outline / nút). Trả về true = đã nuốt phím, onKey() không xử lý tiếp */
function olGlobalKey(e) {
  if (!S.olOn || S.present) return false;
  if (OL.dlg && !OL.dlg.hidden) return true;
  const t = e.target, tag = (t.tagName || "").toLowerCase();
  if (isOlTa(t)) return true;
  if (tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable) return false;
  const k = e.key, mod = e.ctrlKey || e.metaKey;
  if (mod) { const kl = k.toLowerCase(); if (kl === "z") { e.preventDefault(); e.shiftKey ? olRedo() : olUndo(); } else if (kl === "y") { e.preventDefault(); olRedo(); } return true; }
  if (k === "Escape") { if (OL.menu) olCloseMenu(); else closeMenus(); return true; }
  if (tag === "button" || tag === "a") return true;
  const cur = S.sel && OL.order.indexOf(S.sel);
  if (k === "ArrowUp" || k === "ArrowDown") { e.preventDefault(); const i = cur >= 0 && S.sel ? cur + (k === "ArrowDown" ? 1 : -1) : 0; const to = OL.order[clamp(i, 0, OL.order.length - 1)]; if (to) { olSelect(to); olScrollSel(); } }
  else if (k === "Enter" || k === "F2") { if (S.sel) { e.preventDefault(); olFocus(S.sel, "end"); } }
  else if (k === "Delete" || k === "Backspace") { if (S.sel) { e.preventDefault(); olDelete(S.sel, "next"); } }
  return true;
}
function olUndo() {
  const f = olFocusedId(); const cr = f && OL.rows.get(f) ? olCaret(OL.rows.get(f)._ta) : null; commitEdit();
  doUndo(); olBaseline();
  if (f && S.doc.nodes[f]) olFocus(f, cr || "end"); else if (S.sel && S.doc.nodes[S.sel]) olScrollSel();
}
function olRedo() {
  const f = olFocusedId(); const cr = f && OL.rows.get(f) ? olCaret(OL.rows.get(f)._ta) : null; commitEdit();
  doRedo(); olBaseline();
  if (f && S.doc.nodes[f]) olFocus(f, cr || "end"); else if (S.sel && S.doc.nodes[S.sel]) olScrollSel();
}

/* ---------------------------------------------------------------- thao tác trên cây (dùng chung quy tắc màu / bên / ô tự do với canvas) */
function olNew(t) { const id = newNodeId(); S.doc.nodes[id] = { id, t: t || "", ch: [] }; return id; }
/* đặt nút `id` vào vị trí `drop` = {t, pos: child|first|before|after}; oldP = cha cũ (nếu đang ở trong cây) */
function olPlace(id, drop, oldP) {
  const N = S.doc.nodes, rootId = S.doc.rootId, t = drop.t, n = N[id];
  if (oldP && N[oldP]) N[oldP].ch = N[oldP].ch.filter((c) => c !== id);
  let newP;
  if (drop.pos === "child") { newP = t; N[t].ch.push(id); delete N[t].cl; }
  else if (drop.pos === "first") { newP = t; N[t].ch.unshift(id); delete N[t].cl; }
  else { newP = S.P[t]; const a = N[newP].ch; a.splice(a.indexOf(t) + (drop.pos === "after" ? 1 : 0), 0, id); }
  delete n.fl; S.P[id] = newP;
  if (newP === rootId) {
    if (!n.col) n.col = nextBranchColor();
    if (drop.pos === "child" || drop.pos === "first") { if (oldP !== rootId || !n.sd) n.sd = lighterSide(); } else n.sd = N[t].sd || "r";
  } else { if (oldP === rootId) delete n.sd; delete n.col; }
}
/* biến nhánh (mới hoặc đã có) thành ô tự do, đặt dưới cùng bên dưới `anchor` (hoặc dưới toàn sơ đồ) */
function olMakeFloat(id, anchor) {
  const N = S.doc.nodes, n = N[id]; olFlushLayout();
  let x, y;
  const al = anchor && S.L[anchor];
  if (al) { let bottom = al.y + al.h; subtreeIds(anchor).forEach((x2) => { const q2 = S.L[x2]; if (q2) bottom = Math.max(bottom, q2.y + q2.h); }); x = al.x; y = bottom + 36; }
  else { const b = S.bbox || { x0: 0, y1: 0 }; x = b.x0 + 20; y = b.y1 + 40; }
  const p = S.P[id]; if (p && N[p]) N[p].ch = N[p].ch.filter((c) => c !== id);
  if (p === S.doc.rootId) delete n.sd;
  if (!n.col || p !== S.doc.rootId) n.col = nextFloatColor();
  n.fl = { x: Math.round(x), y: Math.round(y) };
}
/* hoàn tất một thao tác cấu trúc: lập chỉ mục lại, lưu, vẽ lại, đặt vùng chọn / con trỏ */
function olFinish(fid, caret) {
  const N = S.doc.nodes; reindex(); if (S.sel && !N[S.sel]) S.sel = null;
  if (fid && N[fid]) { S.sel = fid; S.msel = null; S.mselOwner = null; }
  olLayoutDirty(); touch(); olRender(); syncUI();
  if (fid && N[fid]) { if (caret === false) olScrollSel(); else olFocus(fid, caret == null ? "end" : caret); }
  olBaseline();
}
function olAddChild(id) {
  if (!S.doc || S.present) return; const N = S.doc.nodes; id = id && N[id] ? id : S.sel && N[S.sel] ? S.sel : S.doc.rootId;
  commitEdit(); pushUndo(); rootEnsure(); const nid = olNew(""); olPlace(nid, { t: id, pos: "child" }, null); olFinish(nid, 0);
}
function olAddSibling(id) {
  if (!S.doc || S.present) return; const N = S.doc.nodes; id = id && N[id] ? id : S.sel;
  if (!id || !N[id] || id === S.doc.rootId) return olAddChild(S.doc.rootId);
  commitEdit(); pushUndo(); const nid = olNew("");
  if (isFloatRoot(id)) { olMakeFloat(nid, id); N[nid].fl = N[nid].fl || { x: 0, y: 0 }; } else olPlace(nid, { t: id, pos: "after" }, null);
  olFinish(nid, 0);
}
function olEnter(id, ta) {
  const N = S.doc.nodes, n = N[id]; if (!n) return; commitEdit();
  const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
  if (id === S.doc.rootId) { pushUndo(); const nid = olNew(""); olPlace(nid, { t: id, pos: "first" }, null); olFinish(nid, 0); return; }
  if (s === 0 && en === 0 && v.length > 0) { // đầu dòng có chữ: chèn dòng trống phía trên, giữ nguyên con trỏ
    pushUndo(); const nid = olNew("");
    if (isFloatRoot(id)) { olMakeFloat(nid, null); const f = n.fl; N[nid].fl = { x: f.x, y: Math.max(0, f.y - 60) }; } else olPlace(nid, { t: id, pos: "before" }, null);
    olFinish(id, 0); return;
  }
  const head = v.slice(0, s), tail = v.slice(en); pushUndo(); n.t = head; const nid = olNew(tail);
  if (isFloatRoot(id)) olMakeFloat(nid, id); else olPlace(nid, { t: id, pos: "after" }, null);
  olFinish(nid, 0);
}
function olIndent(id, ta) {
  const N = S.doc.nodes, p = S.P[id]; if (!p) return; const sibs = N[p].ch, i = sibs.indexOf(id); if (i <= 0) return;
  const cr = ta ? olCaret(ta) : "end"; commitEdit(); pushUndo(); olPlace(id, { t: sibs[i - 1], pos: "child" }, p); olFinish(id, cr);
}
function olOutdent(id, ta) {
  const N = S.doc.nodes, p = S.P[id]; if (!p || p === S.doc.rootId) return;
  const cr = ta ? olCaret(ta) : "end"; commitEdit(); pushUndo();
  if (!S.P[p]) olMakeFloat(id, p); else olPlace(id, { t: p, pos: "after" }, p);
  olFinish(id, cr);
}
function olMoveSibling(id, dir, ta) {
  const N = S.doc.nodes, p = S.P[id]; if (!p) return; const a = N[p].ch, i = a.indexOf(id), j = i + dir; if (j < 0 || j >= a.length) return;
  const cr = ta ? olCaret(ta) : "end"; commitEdit(); pushUndo(); a.splice(i, 1); a.splice(j, 0, id); olFinish(id, cr);
}
function olToggle(id) {
  const n = S.doc.nodes[id]; if (!n || !n.ch.length) return; commitEdit(); pushUndo();
  if (n.cl) delete n.cl; else { n.cl = 1; if (S.sel && S.sel !== id && isAncestor(id, S.sel)) S.sel = id; }
  reindex(); olLayoutDirty(); touch(); olRender(); syncUI(); olBaseline();
}
function olRemove(id) {
  const N = S.doc.nodes, p = S.P[id]; subtreeIds(id).forEach((x) => delete N[x]); if (p && N[p]) N[p].ch = N[p].ch.filter((c) => c !== id);
}
function olBackEmpty(id) {
  const N = S.doc.nodes, n = N[id]; if (!n || id === S.doc.rootId) return;
  if (n.ch.length) { toast("Nhánh này còn nhánh con — dùng menu ••• để xóa cả nhánh", "error"); return; }
  const i = OL.order.indexOf(id), prev = OL.order[i - 1] || S.doc.rootId;
  commitEdit(); pushUndo(); olRemove(id); olFinish(prev, "end");
}
/* xóa nhánh (kèm xác nhận nếu có nhánh con); focus: "prev" = dòng trên, "next" = dòng kế (hoặc dòng trên nếu là dòng cuối) */
async function olDelete(id, focus) {
  if (!S.doc || S.present) return; const N = S.doc.nodes; id = id && N[id] ? id : S.sel;
  if (!id || !N[id]) return toast("Hãy chọn một nhánh để xóa");
  if (id === S.doc.rootId) return toast("Không thể xóa chủ đề trung tâm", "error");
  commitEdit(); const cnt = countDesc(id);
  if (cnt > 0) { const ok = await window.TisaUI.confirm({ title: "Xóa nhánh?", message: "Nhánh này có " + cnt + " nhánh con. Tất cả sẽ bị xóa (có thể hoàn tác).", okText: "Xóa", danger: true }); if (!ok) return; }
  if (!S.doc.nodes[id]) return;
  const sub = new Set(subtreeIds(id)), i = OL.order.indexOf(id);
  let to = null;
  if (focus === "next") to = OL.order.slice(i + 1).find((x) => !sub.has(x)) || OL.order[i - 1]; else to = OL.order[i - 1];
  pushUndo(); olRemove(id); olFinish(to || S.doc.rootId, focus ? "end" : false);
}

/* ---------------------------------------------------------------- dán nhiều dòng / nhập dàn ý */
const OL_BULLET_RE = /^(?:[•◦▪▫‣●○■□·–—]\s*|[-*+]\s+)/;
function olParse(text) {
  const lines = String(text == null ? "" : text).replace(/^﻿/, "").replace(/\r\n?/g, "\n").split("\n");
  const items = [];
  for (const raw of lines) {
    if (/^\s*Dây liên kết\s*:?\s*$/i.test(raw)) break;
    if (!raw.trim()) continue;
    const m = /^([ \t 　]*)([\s\S]*)$/.exec(raw); let w = 0;
    for (const c of m[1]) w += c === "\t" ? 4 : 1;
    let body = m[2].replace(/^#{1,6}\s+/, ""), marker = false, bm;
    while ((bm = OL_BULLET_RE.exec(body))) { body = body.slice(bm[0].length); marker = true; }
    body = body.replace(/^\[[ xX]?\]\s+/, "");
    let note = null; const nm = /\s+\[Ghi chú:\s*([\s\S]*?)\]\s*$/.exec(body); if (nm) { note = nm[1].trim(); body = body.slice(0, nm.index); }
    body = body.replace(/^\*\*(.+)\*\*$/, "$1").replace(/^__(.+)__$/, "$1");
    let ic = null; for (const e of EMOJIS) { if (body.startsWith(e + " ")) { ic = e; body = body.slice(e.length + 1); break; } }
    const t = body.trim(); if (!t) continue;
    items.push({ w, t, marker, ic, note });
  }
  if (items.length > 1 && !items[0].marker) { // dòng đầu là tiêu đề, phần còn lại thụt vào hoặc có gạch đầu dòng → tiêu đề là nhánh cha
    const w0 = items[0].w;
    if (items.slice(1).some((x) => x.marker) && items.slice(1).every((x) => x.w > w0 || x.marker)) items.slice(1).forEach((x) => { x.w = Math.max(x.w, w0) + 1; });
  }
  const forest = [], stack = [{ w: -1, ch: forest }]; let count = 0;
  for (const it of items) {
    if (count >= 3000) break;
    while (stack.length > 1 && stack[stack.length - 1].w >= it.w) stack.pop();
    const node = { t: it.t, ch: [] }; if (it.ic) node.ic = it.ic; if (it.note) node.note = it.note;
    stack[stack.length - 1].ch.push(node); stack.push({ w: it.w, ch: node.ch }); count++;
  }
  return { forest, count };
}
/* tạo các nút của một cây con (không áp quy tắc màu cho nút con — chỉ nút gốc đi qua olPlace) */
function olBuild(tree) {
  const id = olNew(tree.t); const n = S.doc.nodes[id]; if (tree.ic) n.ic = tree.ic; if (tree.note) n.note = tree.note;
  tree.ch.forEach((c) => n.ch.push(olBuild(c))); return id;
}
/* chain=true: các cây gốc xếp nối tiếp nhau (cùng cấp, sau `firstDrop`); chain=false: lần lượt thêm làm con cuối của nhánh đích (cân bằng hai bên ở dạng Sơ đồ tư duy) */
function olInsertForest(forest, firstDrop, chain) {
  let drop = firstDrop, first = null, last = null;
  forest.forEach((tr) => { const nid = olBuild(tr); olPlace(nid, drop, null); if (!first) first = nid; last = nid; if (chain) drop = { t: nid, pos: "after" }; });
  return { first, last };
}
function olPaste(e) {
  const ta = e.target; if (!isOlTa(ta) || !S.doc) return;
  const txt = (e.clipboardData && e.clipboardData.getData("text/plain")) || ""; if (!/\n/.test(txt.replace(/\s+$/, ""))) return;
  const { forest, count } = olParse(txt); if (count < 2) return;
  e.preventDefault(); e.stopPropagation();
  const id = olRowId(ta), N = S.doc.nodes, n = N[id]; commitEdit(); pushUndo();
  const rootLike = id === S.doc.rootId || isFloatRoot(id);
  let last;
  if (rootLike) last = olInsertForest(forest, { t: id, pos: "child" }, false).last;
  else if (!ta.value.trim() && !n.ch.length) { // dòng đang trống: tree đầu tiên thay thế dòng này
    const f0 = forest[0]; n.t = f0.t; if (f0.ic) n.ic = f0.ic; if (f0.note) n.note = f0.note; f0.ch.forEach((c) => n.ch.push(olBuild(c)));
    const rest = forest.slice(1); last = id; if (rest.length) { const r = olInsertForest(rest, { t: id, pos: "after" }, true); last = r.last; }
  } else last = olInsertForest(forest, { t: id, pos: "after" }, true).last;
  olFinish(last, "end"); toast("Đã dán " + count + " nhánh từ dàn ý", "ok");
}
function olOpenImport() {
  if (!S.doc || S.present) return; commitEdit();
  const N = S.doc.nodes, sel = S.sel && N[S.sel] ? S.sel : S.doc.rootId, root = S.doc.rootId;
  const to = OL.dlg.querySelector(".mm-olimp-to"), nm = (id) => ((N[id].ic ? N[id].ic + " " : "") + (N[id].t || "Nhánh trống")).replace(/\s+/g, " ").trim().slice(0, 48);
  to.innerHTML = (sel !== root ? `<option value="${olEsc(sel)}">Dưới nhánh “${olEsc(nm(sel))}”</option>` : "") + `<option value="${olEsc(root)}">Dưới chủ đề trung tâm “${olEsc(nm(root))}”</option>`;
  const ta = OL.dlg.querySelector(".mm-olimp-ta"); ta.value = ""; olDlgSum();
  OL.dlg.hidden = false; OL.dlgPrev = document.activeElement; setTimeout(() => ta.focus(), 0);
}
function olCloseImport(silent) {
  if (!OL.dlg || OL.dlg.hidden) return; OL.dlg.hidden = true;
  if (!silent) { const p = OL.dlgPrev; OL.dlgPrev = null; try { if (p && p.isConnected && p.focus) p.focus({ preventScroll: true }); else if (S.olOn) OL.el.focus({ preventScroll: true }); else S.cv.focus({ preventScroll: true }); } catch (e) {} }
}
function olDlgSum() {
  const ta = OL.dlg.querySelector(".mm-olimp-ta"), { count } = olParse(ta.value);
  OL.dlg.querySelector(".mm-olimp-sum").textContent = count ? "Sẽ tạo " + count + " nhánh" + (count >= 3000 ? " (tối đa)" : "") : "Chưa có dòng nào";
  OL.dlg.querySelector(".mm-olimp-ok").disabled = !count;
}
function olDlgKey(e) {
  e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
  if (e.key === "Escape") { e.preventDefault(); olCloseImport(); }
  else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); olDoImport(); }
  else if (e.key === "Tab" && e.target.classList.contains("mm-olimp-ta")) { // Tab trong ô dán = chèn dấu Tab (thụt lề), không rời khỏi ô
    e.preventDefault(); const ta = e.target, s = ta.selectionStart; ta.setRangeText("\t", s, ta.selectionEnd, "end"); olDlgSum();
  }
}
function olDoImport() {
  const ta = OL.dlg.querySelector(".mm-olimp-ta"), to = OL.dlg.querySelector(".mm-olimp-to").value, { forest, count } = olParse(ta.value);
  if (!count || !S.doc.nodes[to]) return;
  olCloseImport(true); commitEdit(); pushUndo();
  const { first } = olInsertForest(forest, { t: to, pos: "child" }, false);
  if (S.olOn) { olFinish(first, false); olScrollSel(true); } else { reindex(); relayout(); S.sel = first; S.msel = null; S.mselOwner = null; renderAll(); touch(); syncUI(); ensureVisible(first); }
  toast("Đã tạo " + count + " nhánh từ dàn ý", "ok");
}

/* ---------------------------------------------------------------- menu ••• */
function olCloseMenu() {
  const m = OL.menu; if (!m) return; OL.menu = null; m.el.remove();
  if (m.btn && m.btn.isConnected) m.btn.setAttribute("aria-expanded", "false");
  document.removeEventListener("keydown", m.kd, true);
}
function olOpenMenu(btn, id) {
  if (OL.menu && OL.menu.btn === btn) return olCloseMenu(); olCloseMenu();
  const N = S.doc.nodes, n = N[id]; if (!n) return; olSelect(id);
  const rootId = S.doc.rootId, isRoot = id === rootId, p = S.P[id], i = p ? N[p].ch.indexOf(id) : -1;
  const it = (act, label, ok, cls) => `<button type="button" role="menuitem" data-ol="${act}"${ok ? "" : " disabled"}${cls ? ` class="${cls}"` : ""}>${label}</button>`;
  const el = document.createElement("div"); el.className = "mm-olmenu"; el.setAttribute("role", "menu"); el.setAttribute("aria-label", "Tùy chọn nhánh");
  el.innerHTML = it("m-child", "Thêm nhánh con", true) + it("m-sib", "Thêm cùng cấp", !isRoot)
    + it("m-in", "Thụt vào <kbd>Tab</kbd>", i > 0) + it("m-out", "Thụt ra <kbd>⇧Tab</kbd>", !!p && p !== rootId)
    + (n.ch.length ? it("m-tog", n.cl ? "Mở rộng" : "Thu gọn", true) : "")
    + (!isRoot && !isFloatRoot(id) ? it("m-float", "Tách thành ô tự do", true) : "")
    + `<hr>` + it("m-del", "Xóa", !isRoot, "mm-olm-del");
  q(".mm-app").appendChild(el);
  const br = btn.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
  el.style.left = clamp(br.right - w, 8, Math.max(8, vw - w - 8)) + "px";
  el.style.top = (br.bottom + 4 + h > vh - 8 ? Math.max(8, br.top - h - 4) : br.bottom + 4) + "px";
  btn.setAttribute("aria-expanded", "true");
  const kd = (ev) => {
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); olCloseMenu(); btn.isConnected && btn.focus({ preventScroll: true }); }
    else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { ev.preventDefault(); ev.stopPropagation(); const bs = Array.from(el.querySelectorAll("button:not(:disabled)")); const k = bs.indexOf(document.activeElement); bs[(k + (ev.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus(); }
  };
  document.addEventListener("keydown", kd, true);
  OL.menu = { el, btn, id, kd };
  const f = el.querySelector("button:not(:disabled)"); f && f.focus({ preventScroll: true });
}
function olMenuAct(act, id) {
  switch (act) {
    case "m-child": olAddChild(id); break; case "m-sib": olAddSibling(id); break;
    case "m-in": olIndent(id, null); break; case "m-out": olOutdent(id, null); break;
    case "m-tog": olToggle(id); break;
    case "m-float": commitEdit(); pushUndo(); olMakeFloat(id, null); olFinish(id, false); break;
    case "m-del": olDelete(id, "next"); break;
  }
}

/* ---------------------------------------------------------------- click / con trỏ */
function olClick(e) {
  const t = e.target; if (!t.closest) return;
  const o = t.closest("[data-ol]");
  if (o) {
    const a = o.dataset.ol;
    if (a === "view-map") { e.stopPropagation(); setOutlineView(false); return; }
    if (a === "view-ol") { e.stopPropagation(); setOutlineView(true); return; }
    if (a === "paste") { e.stopPropagation(); closeMenus(); olOpenImport(); return; }
    if (a === "imp-x") { e.stopPropagation(); olCloseImport(); return; }
    if (a === "imp-ok") { e.stopPropagation(); olDoImport(); return; }
    if (a === "add") { e.stopPropagation(); olAddChild(S.doc.rootId); return; }
    if (a === "chev") { e.stopPropagation(); olToggle(olRowId(o)); return; }
    if (a === "more") { e.stopPropagation(); const id = olRowId(o); if (id) olOpenMenu(o, id); return; }
    if (a === "lk") { e.stopPropagation(); const id = olRowId(o), u = id && S.doc.nodes[id] ? olLink(S.doc.nodes[id]) : ""; if (u) openLink(u); return; }
    if (a === "bul") { e.stopPropagation(); const id = olRowId(o); if (id) { olSelect(id); } return; }
    if (a.startsWith("m-") && OL.menu) { e.stopPropagation(); const id = OL.menu.id; olCloseMenu(); olMenuAct(a, id); return; }
    return;
  }
  if (!S.olOn) return;
  const b = t.closest("[data-act]"); if (!b || b.disabled) return; const a = b.dataset.act;
  if (a === "child") { e.stopPropagation(); closeMenus(); olAddChild(S.sel || S.doc.rootId); }
  else if (a === "sibling") { e.stopPropagation(); closeMenus(); olAddSibling(S.sel); }
  else if (a === "delete") { e.stopPropagation(); closeMenus(); olDelete(S.sel, "next"); }
  else if (a === "undo") { e.stopPropagation(); olUndo(); }
  else if (a === "redo") { e.stopPropagation(); olRedo(); }
  else if (a === "mode-select" || a === "mode-draw" || a === "panel-toggle" || a === "present" || a === "link" || a === "help" || a.startsWith("zoom") || a === "fit") e.stopPropagation();
}
function olPointerDown(e) {
  const t = e.target; if (!t.closest) return;
  if (OL.menu && !t.closest(".mm-olmenu")) olCloseMenu();
  const h = t.closest(".mm-ol-h");
  if (h) { if (e.pointerType === "mouse" && e.button !== 0) return; olDragStart(e, h); return; }
  const row = t.closest(".mm-ol-row");
  if (row && !isOlTa(t) && !t.closest("button,a")) { // bấm vào khoảng trống / biểu tượng của dòng: chọn dòng, không bật bàn phím
    if (t.closest(".mm-ol-tx")) return;
    olSelect(row.dataset.id);
  }
}

/* ---------------------------------------------------------------- kéo thả ⠿ */
function olDragStart(e, h) {
  const id = olRowId(h); if (!id || id === S.doc.rootId || OL.drag) return;
  e.preventDefault(); commitEdit();
  OL.drag = { id, pid: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, moved: false, skip: new Set(subtreeIds(id)), drop: null, sv: 0, raf: 0, h };
  try { h.setPointerCapture(e.pointerId); } catch (x) {}
  olSelect(id);
}
function olDragBegin(g) {
  g.moved = true; const n = S.doc.nodes[g.id];
  const gh = document.createElement("div"); gh.className = "mm-ol-ghost"; gh.textContent = ((n.ic ? n.ic + " " : "") + (n.t || "Nhánh")).replace(/\s+/g, " ").slice(0, 40) + (g.skip.size > 1 ? "  (+" + (g.skip.size - 1) + ")" : "");
  q(".mm-app").appendChild(gh); g.ghost = gh; OL.el.classList.add("mm-ol-dnd");
  g.skip.forEach((x) => { const r = OL.rows.get(x); if (r) r.classList.add("mm-ol-dragging"); });
  const a = document.activeElement; if (a && isOlTa(a)) a.blur();
}
function olDropAt(x, y) {
  const g = OL.drag, N = S.doc.nodes, root = S.doc.rootId;
  const el = document.elementFromPoint(x, y), row = el && el.closest ? el.closest(".mm-ol-row,.mm-ol-sec") : null;
  if (!row || !OL.list.contains(row)) return null;
  const id = row.dataset.id, r = row.getBoundingClientRect();
  if (id === "__sec") return g.id && isFloatRoot(g.id) ? null : { t: "__sec", pos: "float" };
  if (g.skip.has(id)) return null;
  const rel = (y - r.top) / r.height; let pos = "child";
  if (id !== root && !isFloatRoot(id)) {
    if (rel < 0.28) pos = "before"; else if (rel > 0.72) pos = N[id].ch.length && !N[id].cl ? "first" : "after";
  } else if (id !== root && rel > 0.72 && N[id].ch.length && !N[id].cl) pos = "first";
  return { t: id, pos };
}
function olSameSpot(id, drop) {
  const N = S.doc.nodes, p = S.P[id]; if (!p || drop.pos === "float") return false; const a = N[p].ch, i = a.indexOf(id);
  if (drop.pos === "child") return drop.t === p && i === a.length - 1;
  if (drop.pos === "first") return drop.t === p && i === 0;
  if (S.P[drop.t] !== p) return false;
  return drop.pos === "after" ? a[i - 1] === drop.t : a[i + 1] === drop.t;
}
function olDragUpdate() {
  const g = OL.drag; if (!g || !g.moved) return;
  const drop = olDropAt(g.x, g.y); g.drop = drop && !olSameSpot(g.id, drop) ? drop : null;
  OL.list.querySelectorAll(".mm-ol-drop").forEach((r) => r.classList.remove("mm-ol-drop")); OL.ind.hidden = true;
  const dr = drop; if (!dr) return;
  const row = dr.t === "__sec" ? OL.list.querySelector(".mm-ol-sec") : OL.rows.get(dr.t); if (!row) return;
  if (dr.pos === "child" || dr.pos === "float") { if (!olSameSpot(g.id, dr)) row.classList.add("mm-ol-drop"); return; }
  if (olSameSpot(g.id, dr)) return;
  const lr = OL.list.getBoundingClientRect(), rr = row.getBoundingClientRect(), d = Math.max(0, +row.dataset.d || 0) + (dr.pos === "first" ? 1 : 0);
  const left = d * OL_IND + 22, y = (dr.pos === "before" ? rr.top : rr.bottom) - lr.top;
  OL.ind.style.left = left + "px"; OL.ind.style.top = y - 1.5 + "px"; OL.ind.style.width = Math.max(40, lr.width - left - 6) + "px"; OL.ind.hidden = false;
}
function olDragMove(e) {
  const g = OL.drag; if (!g || e.pointerId !== g.pid) return;
  g.x = e.clientX; g.y = e.clientY;
  if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 5) return; olDragBegin(g); }
  e.preventDefault(); g.ghost.style.transform = `translate(${e.clientX + 14}px,${e.clientY + 12}px)`;
  const r = OL.el.getBoundingClientRect(); g.sv = e.clientY < r.top + 50 ? -1 : e.clientY > r.bottom - 50 ? 1 : 0;
  if (g.sv && !g.raf) g.raf = requestAnimationFrame(olDragScroll);
  olDragUpdate();
}
function olDragScroll() {
  const g = OL.drag; if (!g) return; g.raf = 0; if (!g.sv) return;
  const before = OL.el.scrollTop; OL.el.scrollTop += g.sv * 14; if (OL.el.scrollTop !== before) olDragUpdate();
  g.raf = requestAnimationFrame(olDragScroll);
}
function olDragEnd(e, cancel) {
  const g = OL.drag; if (!g || e.pointerId !== g.pid) return; OL.drag = null;
  cancelAnimationFrame(g.raf); try { g.h.releasePointerCapture(g.pid); } catch (x) {}
  if (g.ghost) g.ghost.remove(); OL.el.classList.remove("mm-ol-dnd"); OL.ind.hidden = true;
  OL.list.querySelectorAll(".mm-ol-drop,.mm-ol-dragging").forEach((r) => r.classList.remove("mm-ol-drop", "mm-ol-dragging"));
  if (!g.moved || cancel || !g.drop || !S.doc.nodes[g.id]) return;
  const drop = g.drop, id = g.id; if (drop.pos !== "float" && (!S.doc.nodes[drop.t] || g.skip.has(drop.t))) return;
  pushUndo();
  if (drop.pos === "float") olMakeFloat(id, null); else olPlace(id, drop, S.P[id]);
  olFinish(id, false);
}
/* ===================== Thư viện hình vẽ (menu sổ xuống ở thanh Vẽ tay) =====================
   Nét vẽ hình: { id, k: "sh-<id>", c, w, p: [A, B], f?: 1 }  — hình nằm trong khung chữ nhật kéo từ A tới B.
   f = 1: tô nền nhạt bằng màu bút. Mỗi hình = danh sách lệnh trong khung đơn vị 0..1 (M/L/C/Q/Z) → vừa để vẽ, vừa để thử trúng (xóa bằng tẩy).
   Hàm dùng chung: shSvg(s, attrs) · shHit(s, x, y, r) · shF(tool) */
const SH_K = 0.5523;
const shEll = (cx, cy, rx, ry) => [["M", cx + rx, cy], ["C", cx + rx, cy + ry * SH_K * 1, cx + rx * SH_K, cy + ry, cx, cy + ry], ["C", cx - rx * SH_K, cy + ry, cx - rx, cy + ry * SH_K, cx - rx, cy], ["C", cx - rx, cy - ry * SH_K, cx - rx * SH_K, cy - ry, cx, cy - ry], ["C", cx + rx * SH_K, cy - ry, cx + rx, cy - ry * SH_K, cx + rx, cy], ["Z"]];
const shPoly = (pts) => pts.map((p, i) => [i ? "L" : "M", p[0], p[1]]).concat([["Z"]]);
const shOpen = (pts) => pts.map((p, i) => [i ? "L" : "M", p[0], p[1]]);
const shNgon = (n, rot) => { const a = []; for (let i = 0; i < n; i++) { const t = (rot || -Math.PI / 2) + i / n * 2 * Math.PI; a.push([0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t)]); } return shPoly(a); };
const shStar = (n, k) => { const a = []; for (let i = 0; i < n * 2; i++) { const t = -Math.PI / 2 + i / (n * 2) * 2 * Math.PI, r = i % 2 ? 0.5 * k : 0.5; a.push([0.5 + r * Math.cos(t), 0.5 + r * Math.sin(t)]); } return shPoly(a); };
const shMirrorX = (cmds) => cmds.map((c) => c.map((v, i) => (i && (c[0] !== "Z") && (i % 2 === 1) ? 1 - v : v)));
const shSwapXY = (pts) => pts.map((p) => [p[1], p[0]]);
const shRR = (r) => [["M", r, 0], ["L", 1 - r, 0], ["C", 1 - r * 0.45, 0, 1, r * 0.45, 1, r], ["L", 1, 1 - r], ["C", 1, 1 - r * 0.45, 1 - r * 0.45, 1, 1 - r, 1], ["L", r, 1], ["C", r * 0.45, 1, 0, 1 - r * 0.45, 0, 1 - r], ["L", 0, r], ["C", 0, r * 0.45, r * 0.45, 0, r, 0], ["Z"]];
const SH_BRACE = [["M", 0.9, 0], ["C", 0.55, 0, 0.55, 0.08, 0.55, 0.2], ["L", 0.55, 0.4], ["C", 0.55, 0.47, 0.5, 0.5, 0.1, 0.5], ["C", 0.5, 0.5, 0.55, 0.53, 0.55, 0.6], ["L", 0.55, 0.8], ["C", 0.55, 0.92, 0.55, 1, 0.9, 1]];

/* kiểu "box": cmds trong khung 0..1 · kiểu "line": dựng từ hai đầu A→B (d: hàm trả {cmds trong tọa độ thật, dash}) */
const SH_FUN = (n) => { /* phễu cân đối: miệng rộng 0..1, đáy 0.3..0.7; n-1 vạch chia ĐỀU nhau */
  const c = shPoly([[0, 0], [1, 0], [0.7, 1], [0.3, 1]]);
  for (let i = 1; i < n; i++) { const y = i / n; c.push(["M", 0.3 * y, y], ["L", 1 - 0.3 * y, y]); }
  return c;
};
const SH_LIB = [
  { g: "Phễu", items: [
    ["funnel", "Phễu", SH_FUN(1)],
    ["funnel5", "Phễu 5 tầng", SH_FUN(5)],
    ["funnel3", "Phễu 3 tầng", SH_FUN(3)],
    ["funnel4", "Phễu 4 tầng", SH_FUN(4)]
  ] },
  { g: "Hình cơ bản", items: [
    ["rrect", "Chữ nhật bo góc", shRR(0.22)],
    ["circle", "Hình tròn", shEll(0.5, 0.5, 0.5, 0.5), 1],
    ["triangle", "Tam giác", shPoly([[0.5, 0], [1, 1], [0, 1]])],
    ["rtriangle", "Tam giác vuông", shPoly([[0, 0], [1, 1], [0, 1]])],
    ["diamond", "Hình thoi", shPoly([[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]])],
    ["parallelogram", "Hình bình hành", shPoly([[0.2, 0], [1, 0], [0.8, 1], [0, 1]])],
    ["trapezoid", "Hình thang", shPoly([[0.2, 0], [0.8, 0], [1, 1], [0, 1]])],
    ["pentagon", "Ngũ giác", shNgon(5)],
    ["hexagon", "Lục giác", shNgon(6, 0)],
    ["octagon", "Bát giác", shNgon(8, Math.PI / 8)],
    ["semicircle", "Bán nguyệt", [["M", 0, 1], ["C", 0, 0.45, 0.22, 0, 0.5, 0], ["C", 0.78, 0, 1, 0.45, 1, 1], ["Z"]]],
    ["ring", "Vòng tròn rỗng", shEll(0.5, 0.5, 0.5, 0.5).concat(shEll(0.5, 0.5, 0.3, 0.3))],
    ["cross", "Dấu cộng", shPoly([[0.33, 0], [0.67, 0], [0.67, 0.33], [1, 0.33], [1, 0.67], [0.67, 0.67], [0.67, 1], [0.33, 1], [0.33, 0.67], [0, 0.67], [0, 0.33], [0.33, 0.33]])],
    ["cube", "Khối hộp", shPoly([[0.25, 0], [1, 0], [1, 0.75], [0.75, 1], [0, 1], [0, 0.25]]).concat([["M", 0, 0.25], ["L", 0.75, 0.25], ["L", 0.75, 1], ["M", 0.75, 0.25], ["L", 1, 0]])]
  ] },
  { g: "Sao & biểu tượng", items: [
    ["star5", "Sao 5 cánh", shStar(5, 0.4)],
    ["star4", "Sao 4 cánh", shStar(4, 0.38)],
    ["star6", "Sao 6 cánh", shStar(6, 0.55)],
    ["star8", "Sao 8 cánh", shStar(8, 0.6)],
    ["heart", "Trái tim", [["M", 0.5, 1], ["C", 0.15, 0.72, 0, 0.52, 0, 0.3], ["C", 0, 0.12, 0.13, 0, 0.28, 0], ["C", 0.4, 0, 0.47, 0.07, 0.5, 0.17], ["C", 0.53, 0.07, 0.6, 0, 0.72, 0], ["C", 0.87, 0, 1, 0.12, 1, 0.3], ["C", 1, 0.52, 0.85, 0.72, 0.5, 1], ["Z"]]],
    ["cloud", "Đám mây", [["M", 0.22, 0.88], ["C", 0.08, 0.88, 0, 0.78, 0, 0.66], ["C", 0, 0.55, 0.08, 0.47, 0.18, 0.45], ["C", 0.17, 0.25, 0.33, 0.12, 0.5, 0.12], ["C", 0.62, 0.12, 0.72, 0.18, 0.77, 0.28], ["C", 0.9, 0.26, 1, 0.36, 1, 0.5], ["C", 1, 0.62, 0.93, 0.7, 0.83, 0.72], ["C", 0.85, 0.82, 0.78, 0.88, 0.68, 0.88], ["Z"]]],
    ["moon", "Trăng khuyết", [["M", 0.65, 0], ["C", 0.3, 0, 0, 0.22, 0, 0.5], ["C", 0, 0.78, 0.3, 1, 0.65, 1], ["C", 0.45, 0.85, 0.38, 0.68, 0.38, 0.5], ["C", 0.38, 0.32, 0.45, 0.15, 0.65, 0], ["Z"]]],
    ["bolt", "Tia sét", shPoly([[0.62, 0], [0.12, 0.56], [0.44, 0.56], [0.34, 1], [0.9, 0.4], [0.56, 0.4], [0.7, 0]])],
    ["check", "Dấu tích", shOpen([[0.05, 0.55], [0.38, 0.9], [0.95, 0.1]])],
    ["xmark", "Dấu X", [["M", 0.05, 0.05], ["L", 0.95, 0.95], ["M", 0.95, 0.05], ["L", 0.05, 0.95]]],
    ["smile", "Mặt cười", shEll(0.5, 0.5, 0.5, 0.5).concat([["M", 0.33, 0.33], ["L", 0.33, 0.4], ["M", 0.67, 0.33], ["L", 0.67, 0.4], ["M", 0.24, 0.6], ["C", 0.34, 0.8, 0.66, 0.8, 0.76, 0.6]])],
    ["pin", "Ghim vị trí", [["M", 0.5, 1], ["C", 0.2, 0.65, 0.1, 0.5, 0.1, 0.35], ["C", 0.1, 0.15, 0.28, 0, 0.5, 0], ["C", 0.72, 0, 0.9, 0.15, 0.9, 0.35], ["C", 0.9, 0.5, 0.8, 0.65, 0.5, 1], ["Z"]].concat(shEll(0.5, 0.35, 0.15, 0.15))],
    ["flag", "Lá cờ", [["M", 0.1, 0], ["L", 0.1, 1], ["M", 0.1, 0.05], ["L", 0.95, 0.05], ["L", 0.7, 0.3], ["L", 0.95, 0.55], ["L", 0.1, 0.55]]]
  ] },
  { g: "Mũi tên khối", items: [
    ["arrow-r", "Mũi tên phải", shPoly([[0, 0.3], [0.6, 0.3], [0.6, 0.05], [1, 0.5], [0.6, 0.95], [0.6, 0.7], [0, 0.7]])],
    ["arrow-l", "Mũi tên trái", shPoly([[1, 0.3], [0.4, 0.3], [0.4, 0.05], [0, 0.5], [0.4, 0.95], [0.4, 0.7], [1, 0.7]])],
    ["arrow-u", "Mũi tên lên", shPoly(shSwapXY([[1, 0.3], [0.4, 0.3], [0.4, 0.05], [0, 0.5], [0.4, 0.95], [0.4, 0.7], [1, 0.7]]))],
    ["arrow-d", "Mũi tên xuống", shPoly(shSwapXY([[0, 0.3], [0.6, 0.3], [0.6, 0.05], [1, 0.5], [0.6, 0.95], [0.6, 0.7], [0, 0.7]]))],
    ["arrow-lr", "Mũi tên hai chiều", shPoly([[0, 0.5], [0.25, 0.1], [0.25, 0.35], [0.75, 0.35], [0.75, 0.1], [1, 0.5], [0.75, 0.9], [0.75, 0.65], [0.25, 0.65], [0.25, 0.9]])],
    ["chevron", "Chữ V ngang", shPoly([[0, 0], [0.6, 0], [1, 0.5], [0.6, 1], [0, 1], [0.4, 0.5]])],
    ["homeplate", "Mũi tên ngũ giác", shPoly([[0, 0], [0.7, 0], [1, 0.5], [0.7, 1], [0, 1]])],
    ["curve-arrow", "Mũi tên cong", [["M", 0, 1], ["C", 0, 0.35, 0.4, 0.12, 0.92, 0.12], ["M", 0.76, 0], ["L", 0.95, 0.12], ["L", 0.76, 0.26]]]
  ] },
  { g: "Đường & kết nối", items: [
    ["l-dash", "Đường nét đứt", { line: "dash" }],
    ["l-darrow", "Mũi tên hai đầu", { line: "darrow" }],
    ["l-arrow-dash", "Mũi tên nét đứt", { line: "arrowdash" }],
    ["l-curve", "Mũi tên cong nối", { line: "curve" }],
    ["l-elbow", "Đường gấp khúc", { line: "elbow" }],
    ["wave", "Đường sóng", [["M", 0, 0.5], ["C", 0.125, 0, 0.375, 0, 0.5, 0.5], ["C", 0.625, 1, 0.875, 1, 1, 0.5]]],
    ["brace-l", "Ngoặc nhọn trái", SH_BRACE],
    ["brace-r", "Ngoặc nhọn phải", shMirrorX(SH_BRACE)],
    ["bracket-l", "Ngoặc vuông trái", shOpen([[1, 0], [0.2, 0], [0.2, 1], [1, 1]])],
    ["bracket-r", "Ngoặc vuông phải", shOpen([[0, 0], [0.8, 0], [0.8, 1], [0, 1]])]
  ] },
  { g: "Sơ đồ khối & chú thích", items: [
    ["fc-term", "Bắt đầu / Kết thúc", [["M", 0.25, 0], ["L", 0.75, 0], ["C", 0.92, 0, 1, 0.2, 1, 0.5], ["C", 1, 0.8, 0.92, 1, 0.75, 1], ["L", 0.25, 1], ["C", 0.08, 1, 0, 0.8, 0, 0.5], ["C", 0, 0.2, 0.08, 0, 0.25, 0], ["Z"]]],
    ["fc-predef", "Quy trình con", shPoly([[0, 0], [1, 0], [1, 1], [0, 1]]).concat([["M", 0.12, 0], ["L", 0.12, 1], ["M", 0.88, 0], ["L", 0.88, 1]])],
    ["fc-doc", "Tài liệu", [["M", 0, 0], ["L", 1, 0], ["L", 1, 0.85], ["C", 0.8, 0.75, 0.7, 0.75, 0.5, 0.85], ["C", 0.3, 0.95, 0.2, 0.95, 0, 0.85], ["Z"]]],
    ["fc-db", "Cơ sở dữ liệu", [["M", 0, 0.14], ["C", 0, 0.02, 0.22, 0, 0.5, 0], ["C", 0.78, 0, 1, 0.02, 1, 0.14], ["C", 1, 0.26, 0.78, 0.28, 0.5, 0.28], ["C", 0.22, 0.28, 0, 0.26, 0, 0.14], ["Z"], ["M", 0, 0.14], ["L", 0, 0.86], ["C", 0, 0.98, 0.22, 1, 0.5, 1], ["C", 0.78, 1, 1, 0.98, 1, 0.86], ["L", 1, 0.14]]],
    ["fc-delay", "Trì hoãn", [["M", 0, 0], ["L", 0.6, 0], ["C", 0.85, 0, 1, 0.2, 1, 0.5], ["C", 1, 0.8, 0.85, 1, 0.6, 1], ["L", 0, 1], ["Z"]]],
    ["speech", "Bong bóng thoại", [["M", 0.08, 0], ["L", 0.92, 0], ["C", 0.97, 0, 1, 0.03, 1, 0.08], ["L", 1, 0.6], ["C", 1, 0.65, 0.97, 0.68, 0.92, 0.68], ["L", 0.45, 0.68], ["L", 0.2, 1], ["L", 0.25, 0.68], ["L", 0.08, 0.68], ["C", 0.03, 0.68, 0, 0.65, 0, 0.6], ["L", 0, 0.08], ["C", 0, 0.03, 0.03, 0, 0.08, 0], ["Z"]]],
    ["speech-r", "Bong bóng tròn", [["M", 0.5, 0], ["C", 0.78, 0, 1, 0.16, 1, 0.4], ["C", 1, 0.64, 0.78, 0.8, 0.5, 0.8], ["C", 0.42, 0.8, 0.36, 0.79, 0.3, 0.78], ["L", 0.1, 1], ["L", 0.17, 0.72], ["C", 0.06, 0.64, 0, 0.53, 0, 0.4], ["C", 0, 0.16, 0.22, 0, 0.5, 0], ["Z"]]]
  ] }
];
const SH_BY_ID = {}; const SH_LIST = [];
SH_LIB.forEach((grp) => grp.items.forEach((it) => { const o = { id: it[0], name: it[1], def: it[2], g: grp.g }; SH_BY_ID[o.id] = o; SH_LIST.push(o); }));
let shLastId = "star5", shFill = false, shOpenState = false;

const shIsShapeTool = (t) => typeof t === "string" && t.indexOf("sh-") === 0 && !!SH_BY_ID[t.slice(3)];
/* tô nền: áp dụng cho mọi hình khép kín (chữ nhật, elip và thư viện hình) */
const shF = (tool) => (shFill && (tool === "rect" || tool === "ell" || shIsShapeTool(tool)) ? 1 : undefined);
const shR1 = (v) => Math.round(v * 10) / 10;

/* ---- dựng đường vẽ ---- */
function shLineGeom(kind, A, B, w) {
  const ang = Math.atan2(B[1] - A[1], B[0] - A[0]), len = 11 + w * 2; const head = (P, a) => [0.5, -0.5].map((o) => ["M", P[0], P[1], "L", P[0] - len * Math.cos(a + o), P[1] - len * Math.sin(a + o)]);
  const H = (P, a) => head(P, a).map((c) => [["M", c[1], c[2]], ["L", c[4], c[5]]]).reduce((x, y) => x.concat(y), []);
  const tip = (P, a) => { const out = []; [0.5, -0.5].forEach((o) => { out.push(["M", P[0], P[1]], ["L", P[0] - len * Math.cos(a + o), P[1] - len * Math.sin(a + o)]); }); return out; };
  const seg = [["M", A[0], A[1]], ["L", B[0], B[1]]];
  if (kind === "dash") return { cmds: seg, dash: true };
  if (kind === "darrow") return { cmds: seg.concat(tip(B, ang), tip(A, ang + Math.PI)) };
  if (kind === "arrowdash") return { cmds: seg.concat(tip(B, ang)), dash: true, tipFrom: 2 };
  if (kind === "curve") {
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], n = Math.hypot(dx, dy) || 1; const cx = mx - dy / n * n * 0.28, cy = my + dx / n * n * 0.28;
    const a2 = Math.atan2(B[1] - cy, B[0] - cx);
    return { cmds: [["M", A[0], A[1]], ["Q", cx, cy, B[0], B[1]]].concat(tip(B, a2)) };
  }
  /* elbow: ngang rồi dọc, có mũi tên */
  const M = [B[0], A[1]]; const a3 = Math.atan2(B[1] - M[1], B[0] - M[0]); const horizOnly = Math.abs(B[1] - A[1]) < 1;
  return { cmds: [["M", A[0], A[1]], ["L", M[0], M[1]], ["L", B[0], B[1]]].concat(tip(B, horizOnly ? Math.atan2(0, B[0] - A[0]) : a3)) };
}
function shCmdsFor(s) {
  const o = SH_BY_ID[s.k.slice(3)]; if (!o) return null;
  const p = s.p, A = p[0], B = p[p.length - 1];
  if (!Array.isArray(o.def)) { const g = shLineGeom(o.def.line, A, B, s.w || 3); return g; }
  const x0 = Math.min(A[0], B[0]), y0 = Math.min(A[1], B[1]), W = Math.abs(B[0] - A[0]), Hh = Math.abs(B[1] - A[1]);
  const sc = (c) => { if (c[0] === "Z") return c; const r = [c[0]]; for (let i = 1; i < c.length; i += 2) r.push(x0 + c[i] * W, y0 + c[i + 1] * Hh); return r; };
  const res = { cmds: o.def.map(sc), closed: true };
  if (o.parts) res.parts = o.parts.map((pt) => ({ f: pt[0], cmds: pt[1].map(sc) })); /* biểu tượng nhiều phần (p7ic.js): cờ f: a=tô nhạt cố định · k=đặc · d=nét đứt · o=không tô · f=chỉ tô khi bật Tô nền */
  return res;
}
function shD(cmds) { return cmds.map((c) => (c[0] === "Z" ? "Z" : c[0] + c.slice(1).map(shR1).join(" "))).join(""); }
function shPartsSvg(s, g, a) {
  const col = (a.match(/stroke="([^"]+)"/) || [])[1] || s.c, w = s.w || 3; let out = "";
  g.parts.forEach((p) => {
    const f = p.f, d = shD(p.cmds); let at = a;
    if (f.indexOf("f") >= 0) { if (s.f && !s.nf) out += `<path d="${d}" ${a.replace(/stroke="[^"]+"/, 'stroke="none"').replace('fill="none"', shFillAttr(s, col))}/>`; return; }
    if (f.indexOf("k") >= 0) at = at.replace('fill="none"', `fill="${col}" fill-rule="evenodd"`);
    else if (!s.nf && (f.indexOf("a") >= 0 || (s.f && f.indexOf("o") < 0))) at = at.replace('fill="none"', shFillAttr(s, col));
    if (f.indexOf("d") >= 0) at += ` stroke-dasharray="${shR1(w * 2.4)} ${shR1(w * 2)}"`;
    out += `<path d="${d}" ${at}/>`;
  });
  return out;
}
const shHex = (v) => /^#[0-9a-fA-F]{6}$/.test(v || "");
const shFillAttr = (s, col) => { const a = +s.fa; return `fill="${shHex(s.fc) ? s.fc : col}" fill-opacity="${isFinite(a) && a >= 5 && a <= 100 ? a / 100 : 0.2}" fill-rule="evenodd"`; }; /* nền: màu riêng (fc) + độ đậm (fa 5–100, mặc định 20) */
function shSvg(s, a) {
  const g = shCmdsFor(s); if (!g) return "";
  if (g.parts) return shPartsSvg(s, g, a);
  let attrs = a;
  if (s.f && g.closed) attrs = attrs.replace('fill="none"', shFillAttr(s, s.c));
  if (g.dash) { const w = s.w || 3; attrs += ` stroke-dasharray="${shR1(w * 2.6)} ${shR1(w * 2)}"`; }
  if (g.dash && g.cmds.length > 2) { /* mũi tên nét đứt: thân đứt, đầu mũi tên nét liền */
    const body = shD(g.cmds.slice(0, 2)), tipD = shD(g.cmds.slice(2)); const solid = a;
    return `<path d="${body}" ${attrs}/><path d="${tipD}" ${solid}/>`;
  }
  return `<path d="${shD(g.cmds)}" ${attrs}/>`;
}
function shFlatten(cmds) {
  const out = []; let cur = null, start = null, last = null;
  const push = (pt) => { if (!cur) { cur = { pts: [], closed: false }; out.push(cur); } cur.pts.push(pt); last = pt; };
  cmds.forEach((c) => {
    if (c[0] === "M") { cur = null; push([c[1], c[2]]); start = last; }
    else if (c[0] === "L") push([c[1], c[2]]);
    else if (c[0] === "Q") { const p0 = last; for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t; push([u * u * p0[0] + 2 * u * t * c[1] + t * t * c[3], u * u * p0[1] + 2 * u * t * c[2] + t * t * c[4]]); } }
    else if (c[0] === "C") { const p0 = last; for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; push([u * u * u * p0[0] + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5], u * u * u * p0[1] + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6]]); } }
    else if (c[0] === "Z") { if (cur) { cur.closed = true; cur = null; } }
  });
  return out;
}
function shHitPolys(polys, fill, x, y, r) {
  for (const pl of polys) {
    const n = pl.pts.length; for (let i = 0; i < n - 1 + (pl.closed ? 1 : 0); i++) { const a = pl.pts[i], b = pl.pts[(i + 1) % n]; if (ptSeg(x, y, a[0], a[1], b[0], b[1]) <= r) return true; }
    if (fill && pl.closed) { let inside = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = pl.pts[i], b = pl.pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside; } if (inside) return true; }
  }
  return false;
}
function shHit(s, x, y, r) {
  const g = shCmdsFor(s); if (!g) return false;
  if (g.parts) { return g.parts.some((p) => { const f = p.f, ghost = f.indexOf("f") >= 0; const fill = f.indexOf("k") >= 0 || (!s.nf && (f.indexOf("a") >= 0 || (s.f && f.indexOf("o") < 0))); const polys = shFlatten(p.cmds); if (ghost) return !!s.f && !s.nf && shHitPolys(polys.map((pl) => ({ pts: pl.pts, closed: pl.closed })), true, x, y, -1e9); return shHitPolys(polys, fill, x, y, r); }); }
  return shHitPolys(shFlatten(g.cmds), !!s.f, x, y, r);
}
/* giữ tỉ lệ khi giữ Shift: hình khối → vuông; đường thẳng → bước 45° · biểu tượng (p7ic.js) luôn giữ đúng tỉ lệ khung, giữ Alt để kéo méo */
function shCons(g, m, ev) {
  const A = g.pts[0]; const t = g.tool, o = shIsShapeTool(t) ? SH_BY_ID[t.slice(3)] : null;
  if (o && o.ar && !(ev && ev.altKey)) { const dx = m.x - A[0], dy = m.y - A[1]; const w = Math.min(Math.abs(dx), Math.abs(dy) * o.ar); return [A[0] + (dx < 0 ? -w : w), A[1] + (dy < 0 ? -w / o.ar : w / o.ar)]; }
  if (!ev || !ev.shiftKey) return [m.x, m.y];
  const lineLike = t === "line" || t === "arrow" || (o && !Array.isArray(o.def));
  const dx = m.x - A[0], dy = m.y - A[1];
  if (lineLike) { const l = Math.hypot(dx, dy), a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4); return [A[0] + l * Math.cos(a), A[1] + l * Math.sin(a)]; }
  const d = Math.max(Math.abs(dx), Math.abs(dy)); return [A[0] + (dx < 0 ? -d : d), A[1] + (dy < 0 ? -d : d)];
}
/* chạm / bấm một lần (không kéo) với biểu tượng → đặt sẵn cỡ mặc định (~120px trên màn hình) quanh điểm chạm */
function shTap(g) {
  const o = shIsShapeTool(g.tool) ? SH_BY_ID[g.tool.slice(3)] : null; if (!o || !o.ar) return null;
  const A = g.pts[0], L = 120 / S.view.k, w = o.ar >= 1 ? L : L * o.ar, h = o.ar >= 1 ? L / o.ar : L;
  return [[A[0] - w / 2, A[1] - h / 2], [A[0] + w / 2, A[1] + h / 2]];
}

/* ---- giao diện: nút + bảng chọn hình (có tab nhóm + ô tìm kiếm) ---- */
const SH_TABS = ["Hình", "Người", "Quảng cáo", "Sale", "Thiết bị & khung", "Giao diện video", "AI & công cụ", "Nhãn nền tảng"];
const SH_LABELS = []; /* nhãn TÊN nền tảng (chữ thuần, KHÔNG phải logo): bấm để chèn ô chữ sửa được — nạp từ p7ic.js */
let shTab = "Hình", shQuery = "";
const SH_HINT_SHAPE = "Kéo trên khung vẽ để tạo hình · giữ Shift để vuông / thẳng 45°";
const SH_HINT_ICON = "Kéo trên khung vẽ để đặt biểu tượng (hoặc chạm một lần để đặt cỡ mặc định) · giữ Alt để kéo méo tỉ lệ";
const SH_HINT_LABEL = "Bấm vào nhãn để chèn ô chữ ra giữa màn hình, rồi sửa chữ, font, màu như ô chữ bình thường.";
function shIconSvg(id, sz) {
  const o = SH_BY_ID[id]; if (!o) return "";
  if (o.parts) { /* biểu tượng nhiều phần: giữ đúng tỉ lệ khung, căn giữa trong ô 24×24 */
    const ar = o.ar || 1, W = ar >= 1 ? 20 : 20 * ar, H = ar >= 1 ? 20 / ar : 20, ox = 2 + (20 - W) / 2, oy = 2 + (20 - H) / 2;
    const sc = (c) => { if (c[0] === "Z") return c; const r = [c[0]]; for (let i = 1; i < c.length; i += 2) r.push(ox + c[i] * W, oy + c[i + 1] * H); return r; };
    const body = o.parts.map((pt) => {
      const f = pt[0]; if (f.indexOf("f") >= 0) return "";
      let at = f.indexOf("k") >= 0 ? ' fill="currentColor"' : f.indexOf("a") >= 0 ? ' fill="currentColor" fill-opacity=".18"' : "";
      if (f.indexOf("d") >= 0) at += ' stroke-dasharray="1.8 1.6"';
      return `<path d="${shD(pt[1].map(sc))}"${at}/>`;
    }).join("");
    return `<svg viewBox="0 0 24 24" width="${sz || 22}" height="${sz || 22}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd" aria-hidden="true">${body}</svg>`;
  }
  let cmds;
  if (Array.isArray(o.def)) cmds = o.def.map((c) => { if (c[0] === "Z") return c; const r = [c[0]]; for (let i = 1; i < c.length; i += 2) r.push(3 + c[i] * 18, 3 + c[i + 1] * 18); return r; });
  else { const g = shLineGeom(o.def.line, [3, 20], [21, 4], 1.2); cmds = g.cmds; }
  const dash = !Array.isArray(o.def) && (o.def.line === "dash" || o.def.line === "arrowdash") ? ' stroke-dasharray="3 2.4"' : "";
  return `<svg viewBox="0 0 24 24" width="${sz || 22}" height="${sz || 22}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd" aria-hidden="true"><path d="${shD(cmds)}"${dash}/></svg>`;
}
const shItemBtn = (o, cap) => `<button type="button" class="mm-shi${cap ? " mm-shc" : ""}" data-sh="pick" data-id="${o.id}" title="${esc(o.name)}" aria-label="${esc(o.name)}" aria-pressed="false">${shIconSvg(o.id, cap ? 34 : 26)}${cap ? `<span class="mm-shn">${esc(o.name)}</span>` : ""}</button>`;
const shLabelBtn = (l) => `<button type="button" class="mm-shl" data-sh="label" data-id="${l.id}" title="Chèn nhãn “${esc(l.t || "Nhãn trống")}”" aria-label="Chèn nhãn ${esc(l.t || "trống")}"><span>${esc(l.name)}</span></button>`;
const shLabelNote = () => `<p class="mm-shnote">Đây là nhãn chữ thuần để ghi tên nền tảng. Cần <b>logo thật</b>? Hãy tải hoặc dán ảnh logo chính thức lên khung vẽ bằng tính năng <b>“Ảnh”</b>.</p>`;
function shGroupsOf(tab) { return SH_LIB.filter((g) => (g.t || "Hình") === tab); }
function shBodyHtml() {
  const qy = foldKey(shQuery).trim();
  if (qy) {
    const toks = qy.split(/\s+/), hit = (hay) => toks.every((t) => hay.indexOf(t) >= 0);
    const ic = SH_LIST.filter((o) => hit(o.hay || (o.hay = foldKey(o.name + " " + (o.kw || "") + " " + o.g))));
    const lb = SH_LABELS.filter((l) => hit(foldKey("nhan nen tang " + l.name + " " + (l.kw || ""))));
    if (!ic.length && !lb.length) return `<p class="mm-shnone">Không tìm thấy “${esc(shQuery.trim())}”. Thử từ khóa ngắn hơn, ví dụ: người, loa, giảm giá, điện thoại…</p>`;
    return (ic.length ? `<h5>Kết quả (${ic.length})</h5><div class="mm-shp-grid mm-cap">${ic.map((o) => shItemBtn(o, true)).join("")}</div>` : "") + (lb.length ? `<h5>Nhãn nền tảng</h5><div class="mm-shp-lbls">${lb.map(shLabelBtn).join("")}</div>${shLabelNote()}` : "");
  }
  if (shTab === "Nhãn nền tảng") return `${shLabelNote()}<div class="mm-shp-lbls">${SH_LABELS.map(shLabelBtn).join("")}</div>`;
  const cap = shTab !== "Hình";
  return shGroupsOf(shTab).map((grp) => `<h5>${esc(grp.g)}</h5><div class="mm-shp-grid${cap ? " mm-cap" : ""}">` + grp.items.map((it) => shItemBtn(SH_BY_ID[it[0]], cap)).join("") + `</div>`).join("");
}
function shPanelHtml() {
  const tabs = SH_TABS.filter((t) => t === "Hình" || t === "Nhãn nền tảng" ? true : shGroupsOf(t).length).map((t) => `<button type="button" role="tab" class="mm-sht" data-sh="cat" data-cat="${esc(t)}" aria-selected="false" tabindex="-1">${esc(t)}</button>`).join("");
  return `<div class="mm-shp-h"><b>Thư viện hình & biểu tượng</b><button type="button" class="mm-btn" data-sh="close" aria-label="Đóng" title="Đóng">${ico("close")}</button></div>` +
    `<div class="mm-shp-s"><label class="mm-shs"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" class="mm-shq" placeholder="Tìm biểu tượng: người, loa, giảm giá…" aria-label="Tìm biểu tượng" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label></div>` +
    `<div class="mm-shp-t" role="tablist" aria-label="Nhóm biểu tượng">${tabs}</div>` +
    `<div class="mm-shp-b" role="tabpanel" aria-live="polite"></div>` +
    `<div class="mm-shp-f"><label class="mm-shfill"><input type="checkbox" data-sh="fill"> <span>Tô nền nhạt cho hình khép kín</span></label><small class="mm-shhint">${SH_HINT_SHAPE}</small></div>`;
}
function shRenderBody() {
  const pn = q(".mm-shp"); if (!pn) return;
  const qy = shQuery.trim();
  pn.querySelectorAll(".mm-sht").forEach((b) => { const on = !qy && b.dataset.cat === shTab; b.setAttribute("aria-selected", String(on)); b.tabIndex = b.dataset.cat === shTab ? 0 : -1; b.classList.toggle("mm-sht-dim", !!qy); });
  const body = pn.querySelector(".mm-shp-b"); body.innerHTML = shBodyHtml(); body.scrollTop = 0;
  const lab = !qy && shTab === "Nhãn nền tảng"; const fillRow = pn.querySelector(".mm-shfill"); if (fillRow) fillRow.hidden = lab;
  const hint = pn.querySelector(".mm-shhint"); if (hint) hint.textContent = lab ? SH_HINT_LABEL : (qy || shTab !== "Hình") ? SH_HINT_ICON : SH_HINT_SHAPE;
  shMarkPicked();
}
function shSetTab(t, focus) {
  if (SH_TABS.indexOf(t) < 0) return; shTab = t; try { localStorage.setItem("mm-shtab", t); } catch (e) {}
  const pn = q(".mm-shp"); if (pn) { const inp = pn.querySelector(".mm-shq"); if (inp && shQuery) { inp.value = ""; shQuery = ""; } }
  shRenderBody(); if (focus) { const b = q('.mm-sht[data-cat="' + t + '"]'); if (b) b.focus(); }
}
function shPlace() {
  const pn = q(".mm-shp"), btn = q('[data-sh="open"]'), main = q(".mm-main"); if (!pn || !btn || !main) return;
  if (isPhone()) { pn.style.left = pn.style.top = ""; return; }
  const mr = main.getBoundingClientRect(), br = btn.getBoundingClientRect(); const w = Math.min(pn.offsetWidth || 340, mr.width - 16);
  let left = br.left - mr.left; left = clamp(left, 8, Math.max(8, mr.width - w - 8)); pn.style.left = left + "px"; pn.style.top = br.bottom - mr.top + 8 + "px";
}
function shSetOpen(on) {
  shOpenState = !!on; const pn = q(".mm-shp"), btn = q('[data-sh="open"]'); if (!pn) return;
  pn.hidden = !on; if (btn) btn.setAttribute("aria-expanded", String(!!on));
  if (on) { pn.querySelector('[data-sh="fill"]').checked = shFill; const inp = pn.querySelector(".mm-shq"); if (inp) inp.value = ""; shQuery = ""; shRenderBody(); shPlace(); }
}
function shMarkPicked() {
  const pn = q(".mm-shp"); if (!pn) return;
  pn.querySelectorAll('[data-sh="pick"]').forEach((b) => b.setAttribute("aria-pressed", String(S.mode === "draw" && S.tool === "sh-" + b.dataset.id)));
}
function shPick(id) {
  if (!SH_BY_ID[id]) return;
  shLastId = id; try { localStorage.setItem("mm-shape", id); } catch (e) {}
  S.tool = "sh-" + id; if (S.mode !== "draw") setMode("draw");
  stopTextEdit(true); if (S.selText) selectText(null);
  shSetOpen(false); syncUI();
}
/* chèn nhãn tên nền tảng = ô chữ (k:"text") sửa được, đặt giữa khung nhìn và chọn sẵn */
function shInsertLabel(id) {
  const lab = SH_LABELS.find((l) => l.id === id); if (!lab || !S.doc) return;
  const k = S.view.k, r = S.cv.getBoundingClientRect(), c = toMap(r.left + r.width / 2, r.top + r.height / 2), fs = clamp(Math.round(26 / k), 16, 160);
  const o = { id: uid("t"), k: "text", t: lab.t || "Nhãn", ff: "Be Vietnam Pro", fs, b: 1, al: "c", c: "#17150F", bg: "#FFFFFF", bd: 1 };
  const m = textMeta(o); o.x = Math.round(c.x - m.w / 2); o.y = Math.round(c.y - m.h / 2);
  for (let n = 0; n < 12 && S.doc.strokes.some((t) => t.k === "text" && Math.abs(t.x - o.x) < 4 && Math.abs(t.y - o.y) < 4); n++) { o.x += Math.round(24 / k); o.y += Math.round(24 / k); }
  stopTextEdit(true); pushUndo(); S.doc.strokes.push(o);
  S.tool = "text"; if (S.mode !== "draw") setMode("draw");
  shSetOpen(false); selectText(o.id); refresh(); touch(); syncUI();
  if (!lab.t) { startTextEdit(o, false); setTimeout(() => { try { S.tta.select(); } catch (e) {} }, 30); }
}
function shSync() {
  const btn = q('[data-sh="open"]'); if (!btn) return;
  const on = shIsShapeTool(S.tool); btn.setAttribute("aria-pressed", String(on && S.mode === "draw"));
  const ic = btn.querySelector(".mm-shic"); const want = SH_BY_ID[shLastId] ? shLastId : "star5"; if (ic && ic.dataset.id !== want) { ic.innerHTML = shIconSvg(want, 20); ic.dataset.id = want; }
  if (S.mode !== "draw" || S.present || S.olOn) { if (shOpenState) shSetOpen(false); } else if (shOpenState) shMarkPicked();
  if (shOpenState) shMarkPicked();
}
function shInit() {
  try { const v = localStorage.getItem("mm-shape"); if (v && SH_BY_ID[v]) shLastId = v; const tb = localStorage.getItem("mm-shtab"); if (tb && SH_TABS.indexOf(tb) >= 0) shTab = tb; } catch (e) {}
  const pill = q(".mm-draw .mm-pill"); const main = q(".mm-main"); if (!pill || !main) return;
  const sep = pill.querySelector(".mm-sep");
  (sep || pill.lastElementChild).insertAdjacentHTML(sep ? "beforebegin" : "afterend", `<button type="button" class="mm-btn mm-shbtn" data-sh="open" aria-haspopup="dialog" aria-expanded="false" aria-pressed="false" title="Hình & biểu tượng: sao, mũi tên, người, quảng cáo, thiết bị, giao diện video…" aria-label="Thư viện hình"><span class="mm-shic"></span>${ico("chev")}<span class="mm-lbl">Hình</span></button><span class="mm-sep"></span>`);
  main.insertAdjacentHTML("beforeend", `<div class="mm-shp" role="dialog" aria-label="Thư viện hình và biểu tượng" hidden>${shPanelHtml()}</div>`);
  const pn = q(".mm-shp"); shRenderBody();
  pn.querySelector(".mm-shq").addEventListener("input", (e) => { shQuery = e.target.value; shRenderBody(); });
  pn.querySelector(".mm-shp-t").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "Home" && e.key !== "End") return;
    const tabs = Array.from(pn.querySelectorAll(".mm-sht")), i = tabs.findIndex((b) => b.dataset.cat === shTab);
    const j = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    e.preventDefault(); shSetTab(tabs[j].dataset.cat, true);
  });
  S.root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-sh]"); if (!b || !S.root.contains(b)) return; const a = b.dataset.sh;
    if (a === "open") { e.stopPropagation(); shSetOpen(!shOpenState); }
    else if (a === "close") shSetOpen(false);
    else if (a === "pick") shPick(b.dataset.id);
    else if (a === "cat") shSetTab(b.dataset.cat, false);
    else if (a === "label") shInsertLabel(b.dataset.id);
    else if (a === "fill") { shFill = b.checked; }
  });
  document.addEventListener("pointerdown", (e) => { if (!shOpenState) return; if (e.target.closest && (e.target.closest(".mm-shp") || e.target.closest('[data-sh="open"]'))) return; shSetOpen(false); }, true);
  document.addEventListener("keydown", (e) => { if (shOpenState && e.key === "Escape") { e.stopPropagation(); e.preventDefault(); shSetOpen(false); const b = q('[data-sh="open"]'); if (b) b.focus(); } }, true);
  window.addEventListener("resize", () => { if (shOpenState) shPlace(); });
  shSync();
}
/* ===================== Bộ biểu tượng minh họa cho lớp học (p7ic.js) =====================
   Dựng trên mô hình của p7sh.js: nét { id, k: "sh-ic-<id>", c, w, p: [A, B], f? } — chỉ lưu id nên tài liệu cũ luôn đọc được.
   Mỗi biểu tượng = danh sách "phần" [cờ, lệnh] trong khung đơn vị 0..1 (M/L/C/Q/Z):
     "" nét thường (tô nhạt khi bật Tô nền) · a = vùng tô nhạt cố định · k = đặc (chấm, nút) · d = nét đứt · o = không bao giờ tô · f = chỉ tô khi bật Tô nền (không viền)
   Biểu tượng tự giữ tỉ lệ khung (ar = rộng/cao). Toàn bộ là hình vẽ tự dựng — KHÔNG có logo hay biểu tượng của hãng nào. */
const icE = shEll;
const icPr = (a) => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };
const icPG = (...a) => shPoly(icPr(a));
const icPL = (...a) => shOpen(icPr(a));
const icLn = (x1, y1, x2, y2) => [["M", x1, y1], ["L", x2, y2]];
const icDot = (x, y) => [["M", x, y], ["L", x + 0.0005, y]];
const icPart = (f, ...c) => [f, [].concat(...c)];
function icRR(x, y, w, h, r) {
  r = Math.min(r || 0, w / 2, h / 2); if (!r) return icPG(x, y, x + w, y, x + w, y + h, x, y + h);
  const c = r * (1 - SH_K), x1 = x + w, y1 = y + h;
  return [["M", x + r, y], ["L", x1 - r, y], ["C", x1 - c, y, x1, y + c, x1, y + r], ["L", x1, y1 - r], ["C", x1, y1 - c, x1 - c, y1, x1 - r, y1], ["L", x + r, y1], ["C", x + c, y1, x, y1 - c, x, y1 - r], ["L", x, y + r], ["C", x, y + c, x + c, y, x + r, y], ["Z"]];
}
/* cung elip (độ, theo chiều kim đồng hồ, 0° = sang phải) · mv=false: nối tiếp bằng L thay vì M */
function icArc(cx, cy, rx, ry, a0, a1, mv) {
  const out = [], n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90)), d = (a1 - a0) / n * Math.PI / 180, k = 4 / 3 * Math.tan(d / 4); let t = a0 * Math.PI / 180;
  const pt = (u) => [cx + rx * Math.cos(u), cy + ry * Math.sin(u)], dp = (u) => [-rx * Math.sin(u), ry * Math.cos(u)]; let p = pt(t);
  out.push([mv === false ? "L" : "M", p[0], p[1]]);
  for (let i = 0; i < n; i++) { const u = t + d, p2 = pt(u), d1 = dp(t), d2 = dp(u); out.push(["C", p[0] + k * d1[0], p[1] + k * d1[1], p2[0] - k * d2[0], p2[1] - k * d2[1], p2[0], p2[1]]); t = u; p = p2; }
  return out;
}
const icSec = (cx, cy, r, a0, a1) => [["M", cx, cy]].concat(icArc(cx, cy, r, r, a0, a1, false), [["Z"]]);
const icTf = (cmds, fn) => cmds.map((c) => { if (c[0] === "Z") return c; const r = [c[0]]; for (let i = 1; i < c.length; i += 2) { const q = fn(c[i], c[i + 1]); r.push(q[0], q[1]); } return r; });
const icMv = (cmds, dx, dy) => icTf(cmds, (x, y) => [x + dx, y + dy]);
const icSc = (cmds, sx, sy, cx, cy) => icTf(cmds, (x, y) => [cx + (x - cx) * sx, cy + (y - cy) * (sy == null ? sx : sy)]);
const icRot = (cmds, deg, cx, cy) => { const a = deg * Math.PI / 180, co = Math.cos(a), si = Math.sin(a); return icTf(cmds, (x, y) => [cx + (x - cx) * co - (y - cy) * si, cy + (x - cx) * si + (y - cy) * co]); };
const icMirP = (parts) => parts.map((p) => { /* lật gương; phần chữ (cờ t) chỉ dời vị trí, không lật nét chữ */
  if (p[0].indexOf("t") >= 0) { let a = 9, b = -9; icTf(p[1], (x, y) => { a = Math.min(a, x); b = Math.max(b, x); return [x, y]; }); return [p[0], icMv(p[1], 1 - a - b, 0)]; }
  return [p[0], icTf(p[1], (x, y) => [1 - x, y])];
});
/* mũi tên đầu nhọn: đỉnh (x,y), hướng ngắm ang (độ), dài len */
const icHead = (x, y, ang, len, sp) => { const a = ang * Math.PI / 180, s = (sp || 28) * Math.PI / 180; return [["M", x - len * Math.cos(a - s), y - len * Math.sin(a - s)], ["L", x, y], ["L", x - len * Math.cos(a + s), y - len * Math.sin(a + s)]]; };
const icArrow = (x1, y1, x2, y2, len) => { const a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; return [["M", x1, y1], ["L", x2, y2]].concat(icHead(x2, y2, a, len || 0.07)); };
const icStarPts = (cx, cy, r, k) => { const a = []; for (let i = 0; i < 10; i++) { const t = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * (k || 0.42) : r; a.push([cx + rr * Math.cos(t), cy + rr * Math.sin(t)]); } return shPoly(a); };
/* gạch chéo trong hình chữ nhật (đường 45°, cắt đúng mép) */
function icHatch(x0, y0, x1, y1, gap) {
  const out = []; for (let c = x0 - y1; c <= x1 - y0; c += gap) { const ax = Math.max(x0, c + y0), ay = ax - c, bx = Math.min(x1, c + y1), by = bx - c; if (ay <= y1 + 1e-9 && ax <= bx && ay >= y0 - 1e-9 && by >= y0 - 1e-9) out.push(["M", ax, ay], ["L", bx, Math.min(by, y1)]); } return out;
}
/* chữ nét đơn (số, A D S L E I B …) để ghi nhãn: mỗi ký tự = [rộng, lệnh] trong ô cao 1 */
const IC_GL = {
  "0": [0.54, icE(0.27, 0.5, 0.26, 0.5)],
  "1": [0.34, icPL(0.02, 0.22, 0.2, 0, 0.2, 1)],
  "2": [0.5, [["M", 0.04, 0.2], ["C", 0.08, -0.02, 0.48, -0.04, 0.48, 0.24], ["C", 0.48, 0.5, 0.1, 0.72, 0.02, 1], ["L", 0.5, 1]]],
  "3": [0.5, [["M", 0.04, 0.12], ["C", 0.14, -0.04, 0.46, 0, 0.46, 0.24], ["C", 0.46, 0.42, 0.3, 0.48, 0.2, 0.48], ["C", 0.34, 0.48, 0.5, 0.56, 0.5, 0.76], ["C", 0.5, 1.04, 0.14, 1.04, 0.02, 0.88]]],
  "7": [0.5, icPL(0.02, 0, 0.48, 0, 0.18, 1)],
  "8": [0.5, icE(0.25, 0.26, 0.2, 0.26).concat(icE(0.25, 0.74, 0.23, 0.26))],
  "4": [0.56, icPL(0.4, 1, 0.4, 0, 0.02, 0.68, 0.56, 0.68)],
  "5": [0.5, [["M", 0.48, 0], ["L", 0.1, 0], ["L", 0.06, 0.46], ["C", 0.26, 0.36, 0.5, 0.44, 0.5, 0.7], ["C", 0.5, 0.92, 0.3, 1.02, 0.02, 0.88]]],
  "6": [0.52, icE(0.26, 0.68, 0.24, 0.32).concat([["M", 0.02, 0.7], ["C", 0.02, 0.3, 0.16, 0.02, 0.48, 0.02]])],
  "9": [0.52, icE(0.26, 0.32, 0.24, 0.32).concat([["M", 0.5, 0.3], ["C", 0.5, 0.7, 0.36, 0.98, 0.04, 0.98]])],
  ":": [0.1, icDot(0.05, 0.3).concat(icDot(0.05, 0.72))],
  "%": [0.62, icE(0.14, 0.22, 0.12, 0.12).concat(icE(0.48, 0.78, 0.12, 0.12), icLn(0.56, 0.02, 0.06, 0.98))],
  "A": [0.62, [["M", 0.02, 1], ["L", 0.31, 0], ["L", 0.6, 1], ["M", 0.12, 0.68], ["L", 0.5, 0.68]]],
  "B": [0.5, [["M", 0.06, 0], ["L", 0.06, 1], ["M", 0.06, 0], ["L", 0.28, 0], ["C", 0.54, 0, 0.54, 0.5, 0.28, 0.5], ["L", 0.06, 0.5], ["M", 0.28, 0.5], ["C", 0.6, 0.5, 0.6, 1, 0.28, 1], ["L", 0.06, 1]]],
  "D": [0.52, [["M", 0.06, 0], ["L", 0.06, 1], ["L", 0.24, 1], ["C", 0.62, 1, 0.62, 0, 0.24, 0], ["Z"]]],
  "E": [0.44, icPL(0.44, 0, 0.06, 0, 0.06, 1, 0.44, 1).concat(icLn(0.06, 0.5, 0.36, 0.5))],
  "I": [0.04, icLn(0.02, 0, 0.02, 1)],
  "L": [0.42, icPL(0.06, 0, 0.06, 1, 0.42, 1)],
  "S": [0.46, [["M", 0.44, 0.18], ["C", 0.44, 0, 0.08, 0, 0.06, 0.24], ["C", 0.04, 0.46, 0.44, 0.5, 0.46, 0.76], ["C", 0.46, 1, 0.06, 1, 0.04, 0.8]]],
  "#": [0.6, icLn(0.22, 0.05, 0.16, 0.95).concat(icLn(0.46, 0.05, 0.4, 0.95), icLn(0.05, 0.34, 0.58, 0.34), icLn(0.02, 0.68, 0.55, 0.68))],
  "+": [0.5, icLn(0.25, 0.1, 0.25, 0.9).concat(icLn(-0.15, 0.5, 0.65, 0.5))]
};
/* chữ nằm giữa (cx,cy), cao h */
function icTx(str, cx, cy, h) {
  const gap = 0.22; let tot = 0; for (const ch of str) tot += IC_GL[ch][0] + gap; tot = (tot - gap) * h; let x = cx - tot / 2, out = [];
  for (const ch of str) { const g = IC_GL[ch]; out = out.concat(icTf(g[1], (u, v) => [x + u * h, cy - h / 2 + v * h])); x += (g[0] + gap) * h; }
  return out;
}
/* che khuất: phần viền của `back` nằm ngoài `front` (đường hở) — dùng cho người đứng trước/sau */
function icOcc(back, front) {
  const polys = shFlatten(front).map((p) => p.pts);
  const ins = (x, y) => polys.some((P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; });
  const lerp = (a, b, m) => [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
  const cross = (a, b) => { let lo = 0, hi = 1; const ia = ins(a[0], a[1]); for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2, pt = lerp(a, b, m); if (ins(pt[0], pt[1]) === ia) lo = m; else hi = m; } return lerp(a, b, (lo + hi) / 2); };
  const runs = [];
  shFlatten(back).forEach((pl) => {
    const P = pl.pts.slice(); if (pl.closed) P.push(P[0]); let run = null;
    for (let i = 0; i < P.length; i++) {
      const p = P[i], vis = !ins(p[0], p[1]);
      if (i > 0) { const q0 = P[i - 1], v0 = !ins(q0[0], q0[1]); if (v0 !== vis) { const c = cross(q0, p); if (v0) { run.push(c); runs.push(run); run = null; } else run = [c]; } }
      if (vis) { if (!run) run = []; run.push(p); }
    }
    if (run) runs.push(run);
  });
  const out = []; runs.forEach((r) => { if (r.length > 1) r.forEach((p, i) => out.push([i ? "L" : "M", Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000])); });
  return out;
}
/* người nhìn thẳng: đầu tròn + thân (vòm) · y0 = đỉnh đầu, y1 = đáy thân */
function icBust(cx, y0, hr, bw, y1) {
  const head = icE(cx, y0 + hr, hr, hr), top = y0 + 2 * hr + hr * 0.3, hf = bw / 2, r = Math.min(hf * 0.85, (y1 - top) * 0.9);
  const body = [["M", cx - hf, y1], ["L", cx - hf, top + r], ["C", cx - hf, top + r * 0.45, cx - hf + r * 0.45, top, cx - hf + r, top], ["L", cx + hf - r, top], ["C", cx + hf - r * 0.45, top, cx + hf, top + r * 0.45, cx + hf, top + r], ["L", cx + hf, y1], ["Z"]];
  return { head, body, top };
}
const icFig = (cx, y0, hr, bw, y1, fl) => { const b = icBust(cx, y0, hr, bw, y1); return [icPart(fl || "", b.head), icPart(fl || "", b.body)]; };
/* hình đứng sau (bị che): viền hở + nền mờ khi bật Tô nền */
function icBehind(b, front) { return [icPart("f", b.head, b.body), icPart("o", icOcc(b.head, front)), icPart("o", icOcc(b.body, front))]; }

const IC_GROUPS = []; /* [tab, nhóm, [id, tên, phần|hàm, từ khóa, ar]] */

/* ---------- NGƯỜI ---------- */
const icWedge = (ax, ay, dirDeg, L) => { /* quạt góc nhìn 60°: đỉnh (ax,ay), trục dirDeg, dài L */
  const a0 = dirDeg - 30, a1 = dirDeg + 30; return [["M", ax, ay]].concat(icArc(ax, ay, L, L, a0, a1, false), [["Z"]]);
};
const icFov = (ax, ay, dirDeg, L) => [icPart("ad", icWedge(ax, ay, dirDeg, L)), icPart("o", icArc(ax, ay, L * 0.24, L * 0.24, dirDeg - 30, dirDeg + 30))];
/* điện thoại nhỏ: quay đầu theo hướng (u/d/l/r); chấm k = ống kính ở đầu hướng ngắm */
function icPhoneDir(cx, cy, w, h, dir) {
  const land = dir === "l" || dir === "r", W = land ? h : w, H = land ? w : h;
  const body = icRR(cx - W / 2, cy - H / 2, W, H, Math.min(W, H) * 0.22);
  const e = 0.06 * Math.min(W, H) + 0.025, lens = dir === "u" ? [cx, cy - H / 2 + e + 0.01] : dir === "d" ? [cx, cy + H / 2 - e - 0.01] : dir === "l" ? [cx - W / 2 + e + 0.01, cy] : [cx + W / 2 - e - 0.01, cy];
  return [icPart("a", body), icPart("k", icE(lens[0], lens[1], 0.017, 0.017))];
}
const IC_PERSON = {
  person: () => icFig(0.5, 0.04, 0.2, 0.76, 0.97),
  buyer: () => { const f = icFig(0.33, 0.06, 0.16, 0.5, 0.97); return f.concat([icPart("a", icRR(0.64, 0.5, 0.31, 0.47, 0.05)), icPart("o", [["M", 0.71, 0.5], ["C", 0.71, 0.3, 0.88, 0.3, 0.88, 0.5]]), icPart("o", icLn(0.64, 0.64, 0.95, 0.64))]); },
  seller: () => {
    const f = icFig(0.46, 0.04, 0.17, 0.46, 0.66);
    return f.concat([icPart("a", icRR(0.05, 0.66, 0.9, 0.31, 0.04)), icPart("o", icLn(0.2, 0.8, 0.5, 0.8)), icPart("a", [["M", 0.76, 0.66], ["L", 0.76, 0.6], ["C", 0.76, 0.5, 0.9, 0.5, 0.9, 0.6], ["L", 0.9, 0.66]]), icPart("o", icLn(0.83, 0.5, 0.83, 0.45))]);
  },
  crowd: () => {
    const fr = icBust(0.5, 0.12, 0.15, 0.46, 0.97), bl = icBust(0.18, 0.3, 0.12, 0.34, 0.97), br = icBust(0.82, 0.3, 0.12, 0.34, 0.97);
    const fAll = fr.head.concat(fr.body);
    return icBehind(bl, fAll).concat(icBehind(br, fAll), [icPart("", fr.head), icPart("", fr.body)]);
  },
  duo: () => { const a = icBust(0.3, 0.14, 0.15, 0.46, 0.97), b = icBust(0.7, 0.14, 0.15, 0.46, 0.97); return icBehind(a, b.body.concat(b.head)).concat([icPart("", b.head), icPart("", b.body)]); },
  student: () => {
    const b = icBust(0.5, 0.2, 0.15, 0.62, 0.97);
    return [icPart("", b.head), icPart("", b.body), icPart("a", icPG(0.1, 0.12, 0.5, 0.0, 0.9, 0.12, 0.5, 0.24)), icPart("o", icPL(0.28, 0.2, 0.28, 0.27, 0.5, 0.34, 0.72, 0.27, 0.72, 0.2)), icPart("o", icLn(0.9, 0.12, 0.9, 0.3))];
  },
  presenter: () => {
    const b = icBust(0.22, 0.14, 0.12, 0.38, 0.97);
    return [icPart("", b.head), icPart("", b.body), icPart("a", icRR(0.46, 0.06, 0.5, 0.52, 0.04)), icPart("o", icPL(0.54, 0.46, 0.64, 0.34, 0.72, 0.4, 0.88, 0.2)), icPart("o", icLn(0.58, 0.58, 0.54, 0.94)), icPart("o", icLn(0.84, 0.58, 0.88, 0.94)), icPart("o", icLn(0.38, 0.66, 0.56, 0.3))];
  },
  support: () => {
    const b = icBust(0.5, 0.16, 0.19, 0.7, 0.97);
    return [icPart("", b.head), icPart("", b.body), icPart("o", icArc(0.5, 0.35, 0.27, 0.27, 180, 360)), icPart("a", icRR(0.17, 0.3, 0.1, 0.18, 0.04)), icPart("a", icRR(0.73, 0.3, 0.1, 0.18, 0.04)), icPart("o", [["M", 0.78, 0.48], ["C", 0.78, 0.6, 0.7, 0.62, 0.6, 0.6]]), icPart("k", icE(0.58, 0.6, 0.03, 0.03))];
  },
  cameraman: () => {
    const b = icBust(0.26, 0.2, 0.15, 0.46, 0.97);
    return [icPart("", b.head), icPart("", b.body), icPart("a", icRR(0.5, 0.26, 0.3, 0.26, 0.05)), icPart("a", icPG(0.8, 0.32, 0.96, 0.24, 0.96, 0.54, 0.8, 0.46)), icPart("o", icPL(0.56, 0.26, 0.6, 0.17, 0.74, 0.17, 0.76, 0.26)), icPart("k", icE(0.58, 0.34, 0.02, 0.02)), icPart("o", icPL(0.44, 0.7, 0.56, 0.64, 0.62, 0.52))];
  },
  lead: () => { const f = icFig(0.38, 0.12, 0.17, 0.6, 0.97); return f.concat([icPart("a", icE(0.8, 0.26, 0.18, 0.18)), icPart("o", icLn(0.8, 0.16, 0.8, 0.36).concat(icLn(0.7, 0.26, 0.9, 0.26)))]); },
  kol: () => { const f = icFig(0.38, 0.12, 0.17, 0.6, 0.97); return f.concat([icPart("a", icStarPts(0.8, 0.27, 0.2, 0.45))]); },
  loyal: () => { const f = icFig(0.38, 0.12, 0.17, 0.6, 0.97); return f.concat([icPart("a", icTf([["M", 0.5, 1], ["C", 0.15, 0.72, 0, 0.52, 0, 0.3], ["C", 0, 0.12, 0.13, 0, 0.28, 0], ["C", 0.4, 0, 0.47, 0.07, 0.5, 0.17], ["C", 0.53, 0.07, 0.6, 0, 0.72, 0], ["C", 0.87, 0, 1, 0.12, 1, 0.3], ["C", 1, 0.52, 0.85, 0.72, 0.5, 1], ["Z"]], (x, y) => [0.64 + x * 0.32, 0.1 + y * 0.28]))]); }
};
/* người cầm điện thoại (nhìn thẳng) + mũi tên chỉ hướng ngắm */
function icHold(dir) {
  const arm = { u: icPL(0.46, 0.84, 0.62, 0.74, 0.7, 0.54), d: icPL(0.46, 0.7, 0.58, 0.56, 0.62, 0.46), r: icPL(0.36, 0.68, 0.46, 0.54), l: icPL(0.36, 0.68, 0.46, 0.54) }[dir];
  const b = icBust(0.2, 0.2, 0.13, 0.36, 0.97);
  const base = [icPart("", b.head), icPart("", b.body)];
  if (dir === "u") return base.concat([icPart("o", icPL(0.38, 0.72, 0.5, 0.78, 0.66, 0.7, 0.7, 0.56))], icPhoneDir(0.7, 0.4, 0.17, 0.3, "u"), [icPart("o", icArrow(0.7, 0.2, 0.7, 0.03, 0.07))]);
  if (dir === "d") return base.concat([icPart("o", icPL(0.38, 0.72, 0.5, 0.6, 0.62, 0.52))], icPhoneDir(0.7, 0.6, 0.17, 0.3, "d"), [icPart("o", icArrow(0.7, 0.8, 0.7, 0.97, 0.07))]);
  return base.concat([icPart("o", icPL(0.38, 0.7, 0.47, 0.6, 0.52, 0.52))], icPhoneDir(0.64, 0.5, 0.17, 0.3, "r"), [icPart("o", icArrow(0.82, 0.5, 0.98, 0.5, 0.07))]);
}
/* người cầm điện thoại + quạt góc chụp 60° (đỉnh quạt đặt đúng ống kính điện thoại) */
const icDeg60 = (x, y) => [icPart("ot", icTx("60", x, y, 0.1).concat(icE(x + 0.075, y - 0.05, 0.012, 0.012)))]; /* dấu ° cùng một phần với chữ → khi lật gương vẫn đọc "60°" */
function icFovPerson(dir) {
  if (dir === "r") {
    const b = icBust(0.14, 0.3, 0.12, 0.3, 0.97);
    return [icPart("", b.head), icPart("", b.body), icPart("o", icPL(0.24, 0.72, 0.3, 0.62, 0.32, 0.54))].concat(icFov(0.4, 0.5, 0, 0.56), icPhoneDir(0.35, 0.5, 0.06, 0.16, "r"), icDeg60(0.66, 0.5));
  }
  if (dir === "u") {
    const b = icBust(0.18, 0.4, 0.11, 0.3, 0.97);
    return [icPart("", b.head), icPart("", b.body), icPart("o", icPL(0.28, 0.76, 0.4, 0.7, 0.46, 0.6))].concat(icFov(0.52, 0.52, -90, 0.46), icPhoneDir(0.52, 0.55, 0.16, 0.06, "u"), icDeg60(0.5, 0.24));
  }
  if (dir === "d") {
    const b = icBust(0.18, 0.04, 0.11, 0.3, 0.97);
    return [icPart("", b.head), icPart("", b.body), icPart("o", icPL(0.28, 0.5, 0.4, 0.46, 0.48, 0.38))].concat(icFov(0.52, 0.4, 90, 0.5), icPhoneDir(0.52, 0.37, 0.16, 0.06, "d"), icDeg60(0.52, 0.74));
  }
  /* top: nhìn từ trên xuống */
  return [icPart("a", icRR(0.22, 0.78, 0.56, 0.18, 0.09)), icPart("", icE(0.5, 0.87, 0.085, 0.085)), icPart("o", icPL(0.3, 0.78, 0.42, 0.64, 0.46, 0.6)), icPart("o", icPL(0.7, 0.78, 0.58, 0.64, 0.54, 0.6))].concat(icFov(0.5, 0.58, -90, 0.5), icPhoneDir(0.5, 0.6, 0.16, 0.06, "u"), icDeg60(0.5, 0.26));
}
IC_GROUPS.push(["Người", "Nhân vật", [
  ["person", "Người", IC_PERSON.person, "nguoi khach hang user"],
  ["buyer", "Người mua hàng", IC_PERSON.buyer, "khach mua tui khach hang customer"],
  ["seller", "Người bán hàng", IC_PERSON.seller, "ban hang quay sale shop seller"],
  ["crowd", "Đám đông (số đông)", IC_PERSON.crowd, "nhieu nguoi dam dong so dong audience"],
  ["duo", "Nhóm 2 người", IC_PERSON.duo, "hai nguoi cap doi nhom"],
  ["student", "Học viên", IC_PERSON.student, "hoc vien sinh vien tot nghiep student"],
  ["presenter", "Giảng viên thuyết trình", IC_PERSON.presenter, "giang vien thuyet trinh bang giao vien teacher"],
  ["support", "Nhân viên chăm sóc", IC_PERSON.support, "cskh tu van tai nghe support"],
  ["cameraman", "Người quay phim", IC_PERSON.cameraman, "quay phim may quay camera"],
  ["lead", "Khách mới (lead)", IC_PERSON.lead, "lead khach moi them nguoi dung"],
  ["kol", "KOL / người nổi tiếng", IC_PERSON.kol, "kol koc influencer noi tieng ngoi sao"],
  ["loyal", "Khách thân thiết", IC_PERSON.loyal, "khach than thiet yeu thich fan"]
]]);
IC_GROUPS.push(["Người", "Cầm điện thoại", [
  ["hold-u", "Cầm điện thoại hướng lên", () => icHold("u"), "huong len phone tay cam"],
  ["hold-d", "Cầm điện thoại hướng xuống", () => icHold("d"), "huong xuong phone tay cam"],
  ["hold-l", "Cầm điện thoại hướng trái", () => icMirP(icHold("r")), "huong trai phone tay cam"],
  ["hold-r", "Cầm điện thoại hướng phải", () => icHold("r"), "huong phai phone tay cam"]
]]);
IC_GROUPS.push(["Người", "Góc chụp 60°", [
  ["fov-r", "Chụp góc 60° – hướng phải", () => icFovPerson("r"), "goc chup goc quay 60 do phai"],
  ["fov-l", "Chụp góc 60° – hướng trái", () => icMirP(icFovPerson("r")), "goc chup goc quay 60 do trai"],
  ["fov-u", "Chụp góc 60° – hướng lên", () => icFovPerson("u"), "goc chup goc quay 60 do len"],
  ["fov-d", "Chụp góc 60° – hướng xuống", () => icFovPerson("d"), "goc chup goc quay 60 do xuong"],
  ["fov-t", "Chụp góc 60° – nhìn từ trên", () => icFovPerson("t"), "goc chup goc quay 60 do tren xuong bird eye"]
]]);


/* ---------- QUẢNG CÁO ---------- */
const IC_HEART = [["M", 0.5, 1], ["C", 0.15, 0.72, 0, 0.52, 0, 0.3], ["C", 0, 0.12, 0.13, 0, 0.28, 0], ["C", 0.4, 0, 0.47, 0.07, 0.5, 0.17], ["C", 0.53, 0.07, 0.6, 0, 0.72, 0], ["C", 0.87, 0, 1, 0.12, 1, 0.3], ["C", 1, 0.52, 0.85, 0.72, 0.5, 1], ["Z"]];
const icFitBox = (cmds, x, y, w, h) => icTf(cmds, (u, v) => [x + u * w, y + v * h]); /* đặt lệnh khung 0..1 vào hộp con */
const icHeartAt = (cx, cy, s) => icFitBox(IC_HEART, cx - s / 2, cy - s * 0.46, s, s * 0.92);
const IC_AD = {
  mega: () => [icPart("a", icPG(0.34, 0.36, 0.74, 0.12, 0.74, 0.8, 0.34, 0.58)), icPart("a", icRR(0.1, 0.36, 0.26, 0.22, 0.05)), icPart("o", [["M", 0.2, 0.58], ["L", 0.25, 0.84], ["L", 0.37, 0.84], ["L", 0.34, 0.6]]), icPart("o", icArc(0.76, 0.46, 0.12, 0.16, -50, 50)), icPart("o", icArc(0.76, 0.46, 0.2, 0.26, -50, 50))],
  board: () => [icPart("a", icRR(0.05, 0.08, 0.9, 0.52, 0.04)), icPart("o", icLn(0.15, 0.24, 0.5, 0.24).concat(icLn(0.15, 0.36, 0.42, 0.36), icLn(0.15, 0.48, 0.34, 0.48))), icPart("o", icPL(0.58, 0.5, 0.66, 0.36, 0.74, 0.44, 0.84, 0.22)), icPart("o", icLn(0.3, 0.6, 0.3, 0.94).concat(icLn(0.7, 0.6, 0.7, 0.94), icLn(0.2, 0.94, 0.4, 0.94), icLn(0.6, 0.94, 0.8, 0.94)))],
  target: () => [icPart("", icE(0.5, 0.5, 0.45, 0.45).concat(icE(0.5, 0.5, 0.3, 0.3))), icPart("k", icE(0.5, 0.5, 0.11, 0.11)), icPart("o", icLn(0.5, 0.5, 0.92, 0.08)), icPart("o", icPL(0.92, 0.26, 0.92, 0.08, 0.74, 0.08))],
  growth: () => [icPart("o", icPL(0.07, 0.06, 0.07, 0.92, 0.95, 0.92)), icPart("a", icRR(0.2, 0.66, 0.15, 0.26, 0.02)), icPart("a", icRR(0.44, 0.52, 0.15, 0.4, 0.02)), icPart("a", icRR(0.68, 0.4, 0.15, 0.52, 0.02)), icPart("o", icPL(0.16, 0.46, 0.38, 0.3, 0.54, 0.38, 0.88, 0.1)), icPart("o", icHead(0.88, 0.1, -40, 0.14))],
  budget: () => {
    const side = (y) => [["M", 0.06, y], ["L", 0.06, y + 0.13]].concat(icArc(0.36, y + 0.13, 0.3, 0.09, 180, 0, false), [["L", 0.66, y]]);
    return [icPart("a", side(0.7)), icPart("a", side(0.56)), icPart("a", side(0.42)), icPart("a", icE(0.36, 0.42, 0.3, 0.09)), icPart("a", icE(0.76, 0.34, 0.2, 0.2)), icPart("o", icE(0.76, 0.34, 0.11, 0.11)), icPart("o", icLn(0.76, 0.29, 0.76, 0.39))];
  },
  cta: () => [icPart("a", icRR(0.04, 0.22, 0.92, 0.36, 0.18)), icPart("o", icLn(0.2, 0.4, 0.5, 0.4)), icPart("o", icPL(0.66, 0.32, 0.74, 0.4, 0.66, 0.48)), icPart("a", icPG(0.6, 0.64, 0.6, 0.94, 0.68, 0.87, 0.74, 0.98, 0.8, 0.95, 0.74, 0.84, 0.84, 0.82))],
  click: () => [icPart("a", icPG(0.3, 0.2, 0.3, 0.86, 0.45, 0.72, 0.56, 0.96, 0.67, 0.9, 0.56, 0.67, 0.78, 0.65)), icPart("o", icLn(0.2, 0.2, 0.08, 0.2).concat(icLn(0.24, 0.12, 0.15, 0.04), icLn(0.3, 0.08, 0.3, -0.0 + 0.02)))],
  banner: () => [icPart("a", icRR(0.04, 0.2, 0.92, 0.6, 0.05)), icPart("o", icRR(0.1, 0.28, 0.32, 0.44, 0.03)), icPart("o", icPL(0.12, 0.66, 0.22, 0.52, 0.3, 0.6, 0.38, 0.5)), icPart("o", icE(0.32, 0.38, 0.03, 0.03)), icPart("o", icLn(0.52, 0.34, 0.88, 0.34).concat(icLn(0.52, 0.46, 0.8, 0.46))), icPart("a", icRR(0.52, 0.56, 0.24, 0.12, 0.05))],
  idea: () => [icPart("a", [["M", 0.38, 0.7], ["C", 0.38, 0.6, 0.22, 0.52, 0.22, 0.36], ["C", 0.22, 0.2, 0.35, 0.12, 0.5, 0.12], ["C", 0.65, 0.12, 0.78, 0.2, 0.78, 0.36], ["C", 0.78, 0.52, 0.62, 0.6, 0.62, 0.7], ["Z"]]), icPart("o", icLn(0.4, 0.8, 0.6, 0.8).concat(icLn(0.43, 0.9, 0.57, 0.9))), icPart("o", icPL(0.42, 0.62, 0.42, 0.44, 0.5, 0.36, 0.58, 0.44, 0.58, 0.62)), icPart("o", icLn(0.06, 0.34, 0.14, 0.34).concat(icLn(0.94, 0.34, 0.86, 0.34), icLn(0.14, 0.1, 0.2, 0.17), icLn(0.86, 0.1, 0.8, 0.17), icLn(0.5, 0.02, 0.5, 0.07)))],
  mail: () => [icPart("a", icRR(0.04, 0.2, 0.92, 0.62, 0.06)), icPart("o", icPL(0.06, 0.26, 0.5, 0.58, 0.94, 0.26))],
  bell: () => [icPart("a", [["M", 0.18, 0.74], ["C", 0.3, 0.66, 0.3, 0.52, 0.3, 0.4], ["C", 0.3, 0.24, 0.4, 0.14, 0.5, 0.14], ["C", 0.6, 0.14, 0.7, 0.24, 0.7, 0.4], ["C", 0.7, 0.52, 0.7, 0.66, 0.82, 0.74], ["Z"]]), icPart("o", [["M", 0.42, 0.82], ["C", 0.42, 0.94, 0.58, 0.94, 0.58, 0.82]]), icPart("o", icLn(0.5, 0.14, 0.5, 0.06)), icPart("o", [["M", 0.08, 0.36], ["C", 0.06, 0.28, 0.1, 0.2, 0.16, 0.14]]), icPart("o", [["M", 0.92, 0.36], ["C", 0.94, 0.28, 0.9, 0.2, 0.84, 0.14]])],
  adbadge: () => [icPart("a", icRR(0.04, 0.26, 0.92, 0.48, 0.24)), icPart("ot", icTx("AD", 0.5, 0.5, 0.22))],
  ab: () => [icPart("a", icRR(0.04, 0.12, 0.4, 0.76, 0.06)), icPart("a", icRR(0.56, 0.12, 0.4, 0.76, 0.06)), icPart("ot", icTx("A", 0.24, 0.42, 0.26)), icPart("ot", icTx("B", 0.76, 0.42, 0.26)), icPart("o", icLn(0.12, 0.7, 0.36, 0.7)), icPart("o", icPL(0.66, 0.7, 0.72, 0.76, 0.86, 0.64))],
  retarget: () => [icPart("o", icArc(0.5, 0.5, 0.36, 0.36, 200, 340)), icPart("o", icHead(0.5 + 0.36 * Math.cos(5.934), 0.5 + 0.36 * Math.sin(5.934), 340 + 90, 0.14)), icPart("o", icArc(0.5, 0.5, 0.36, 0.36, 20, 160)), icPart("o", icHead(0.5 + 0.36 * Math.cos(2.793), 0.5 + 0.36 * Math.sin(2.793), 160 + 90, 0.14)), icPart("a", icE(0.5, 0.5, 0.15, 0.15)), icPart("k", icE(0.5, 0.5, 0.045, 0.045))],
  gauge: () => [icPart("a", [["M", 0.06, 0.76]].concat(icArc(0.5, 0.76, 0.44, 0.44, 180, 360, false), [["Z"]])), icPart("o", icLn(0.5, 0.76, 0.7, 0.42)), icPart("k", icE(0.5, 0.76, 0.045, 0.045)), icPart("o", icLn(0.14, 0.62, 0.2, 0.64).concat(icLn(0.3, 0.4, 0.34, 0.45), icLn(0.5, 0.36, 0.5, 0.42), icLn(0.86, 0.62, 0.8, 0.64))), icPart("o", icLn(0.1, 0.9, 0.9, 0.9))],
  convert: () => [icPart("a", icE(0.2, 0.36, 0.09, 0.09)), icPart("a", [["M", 0.06, 0.74], ["C", 0.06, 0.55, 0.34, 0.55, 0.34, 0.74], ["Z"]]), icPart("o", icArrow(0.4, 0.5, 0.58, 0.5, 0.07)), icPart("a", icE(0.78, 0.5, 0.18, 0.18)), icPart("o", icPL(0.68, 0.5, 0.76, 0.58, 0.88, 0.42))],
  reach: () => [icPart("k", icE(0.5, 0.42, 0.06, 0.06)), icPart("o", icArc(0.5, 0.42, 0.2, 0.2, -50, 50)), icPart("o", icArc(0.5, 0.42, 0.2, 0.2, 130, 230)), icPart("o", icArc(0.5, 0.42, 0.36, 0.36, -50, 50)), icPart("o", icArc(0.5, 0.42, 0.36, 0.36, 130, 230)), icPart("o", icPL(0.38, 0.94, 0.5, 0.5, 0.62, 0.94)), icPart("o", icLn(0.43, 0.78, 0.57, 0.78))]
};
IC_GROUPS.push(["Quảng cáo", "Quảng cáo & chiến dịch", [
  ["ad-mega", "Loa quảng cáo", IC_AD.mega, "loa megaphone thong bao"],
  ["ad-board", "Bảng quảng cáo", IC_AD.board, "billboard bien quang cao pano"],
  ["ad-target", "Mục tiêu", IC_AD.target, "target muc tieu bia ban trung dich"],
  ["ad-growth", "Biểu đồ tăng trưởng", IC_AD.growth, "tang truong doanh thu bieu do chart"],
  ["ad-budget", "Ngân sách (đồng tiền)", IC_AD.budget, "ngan sach tien dong xu coin chi phi"],
  ["ad-cta", "Nút kêu gọi (CTA)", IC_AD.cta, "cta nut bam button mua ngay dang ky"],
  ["ad-click", "Con trỏ chuột bấm", IC_AD.click, "click chuot con tro bam cursor"],
  ["ad-banner", "Banner quảng cáo", IC_AD.banner, "banner bai quang cao"],
  ["ad-idea", "Ý tưởng (bóng đèn)", IC_AD.idea, "y tuong bong den idea sang tao"],
  ["ad-mail", "Bao thư / email", IC_AD.mail, "email thu mail"],
  ["ad-bell", "Chuông thông báo", IC_AD.bell, "chuong notification nhac"],
  ["ad-badge", "Huy hiệu AD (tài trợ)", IC_AD.adbadge, "ad sponsored tai tro nhan quang cao"],
  ["ad-ab", "Thử nghiệm A/B", IC_AD.ab, "ab test thu nghiem so sanh"],
  ["ad-retarget", "Chạy lại (remarketing)", IC_AD.retarget, "remarketing chay lai retarget vong lap"],
  ["ad-gauge", "Đồng hồ KPI", IC_AD.gauge, "kpi do hieu qua roi dong ho"],
  ["ad-convert", "Chuyển đổi", IC_AD.convert, "chuyen doi conversion khach thanh don"],
  ["ad-reach", "Phủ sóng / tiếp cận", IC_AD.reach, "tiep can reach phu song phat song"]
]]);


/* ---------- SALE / ƯU ĐÃI ---------- */
const IC_SALE = {
  tag: () => [icPart("a", icRot(icPG(0.05, 0.5, 0.26, 0.22, 0.96, 0.22, 0.96, 0.78, 0.26, 0.78), -35, 0.5, 0.5)), icPart("o", icRot(icE(0.2, 0.5, 0.05, 0.05), -35, 0.5, 0.5)), icPart("o", icRot(icLn(0.4, 0.4, 0.8, 0.4).concat(icLn(0.4, 0.56, 0.66, 0.56)), -35, 0.5, 0.5))],
  percent: () => { const a = []; for (let i = 0; i < 24; i++) { const t = -Math.PI / 2 + i * Math.PI / 12, r = i % 2 ? 0.42 : 0.5; a.push([0.5 + r * Math.cos(t), 0.5 + r * Math.sin(t)]); } return [icPart("a", shPoly(a)), icPart("ot", icTx("%", 0.5, 0.5, 0.3))]; },
  coupon: () => [icPart("a", [["M", 0.04, 0.22], ["L", 0.96, 0.22], ["L", 0.96, 0.4], ["C", 0.86, 0.4, 0.86, 0.6, 0.96, 0.6], ["L", 0.96, 0.78], ["L", 0.04, 0.78], ["L", 0.04, 0.6], ["C", 0.14, 0.6, 0.14, 0.4, 0.04, 0.4], ["Z"]]), icPart("d", icLn(0.66, 0.26, 0.66, 0.74)), icPart("ot", icTx("%", 0.34, 0.5, 0.24)), icPart("o", icLn(0.76, 0.42, 0.88, 0.42).concat(icLn(0.76, 0.58, 0.88, 0.58)))],
  gift: () => [icPart("a", icRR(0.12, 0.44, 0.76, 0.5, 0.03)), icPart("a", icRR(0.06, 0.3, 0.88, 0.16, 0.03)), icPart("o", icLn(0.45, 0.3, 0.45, 0.94).concat(icLn(0.55, 0.3, 0.55, 0.94))), icPart("o", [["M", 0.5, 0.3], ["C", 0.3, 0.3, 0.2, 0.06, 0.34, 0.06], ["C", 0.44, 0.06, 0.5, 0.16, 0.5, 0.3], ["C", 0.5, 0.16, 0.56, 0.06, 0.66, 0.06], ["C", 0.8, 0.06, 0.7, 0.3, 0.5, 0.3]])],
  cart: () => [icPart("a", icPG(0.2, 0.28, 0.94, 0.28, 0.84, 0.64, 0.3, 0.64)), icPart("o", icPL(0.04, 0.1, 0.16, 0.1, 0.3, 0.64, 0.3, 0.64).concat(icLn(0.3, 0.64, 0.3, 0.64))), icPart("o", icLn(0.46, 0.28, 0.5, 0.64).concat(icLn(0.66, 0.28, 0.66, 0.64))), icPart("a", icE(0.38, 0.84, 0.07, 0.07)), icPart("a", icE(0.76, 0.84, 0.07, 0.07)), icPart("o", icLn(0.3, 0.64, 0.84, 0.64).slice(0, 0))],
  bag: () => [icPart("a", icPG(0.14, 0.3, 0.86, 0.3, 0.92, 0.94, 0.08, 0.94)), icPart("o", [["M", 0.34, 0.3], ["C", 0.34, 0.04, 0.66, 0.04, 0.66, 0.3]]), icPart("k", icE(0.34, 0.42, 0.02, 0.02).concat(icE(0.66, 0.42, 0.02, 0.02)))],
  saleBadge: () => [icPart("a", icRR(0.04, 0.26, 0.92, 0.48, 0.1)), icPart("o", icE(0.17, 0.5, 0.045, 0.045)), icPart("ot", icTx("SALE", 0.57, 0.5, 0.2))],
  blank: () => { const a = []; for (let i = 0; i < 96; i++) { const t = i * Math.PI / 48; a.push([0.5 + 0.5 * (0.92 + 0.08 * Math.cos(t * 12)) * Math.cos(t), 0.5 + 0.5 * (0.92 + 0.08 * Math.cos(t * 12)) * Math.sin(t)]); } return [icPart("a", shPoly(a)), icPart("d", icE(0.5, 0.5, 0.33, 0.33))]; },
  fire: () => [icPart("a", [["M", 0.5, 0.96], ["C", 0.2, 0.96, 0.12, 0.72, 0.22, 0.5], ["C", 0.26, 0.6, 0.33, 0.62, 0.36, 0.56], ["C", 0.34, 0.4, 0.42, 0.2, 0.56, 0.04], ["C", 0.6, 0.24, 0.78, 0.34, 0.82, 0.6], ["C", 0.88, 0.82, 0.72, 0.96, 0.5, 0.96], ["Z"]]), icPart("o", [["M", 0.5, 0.9], ["C", 0.38, 0.9, 0.34, 0.78, 0.42, 0.66], ["C", 0.46, 0.72, 0.52, 0.72, 0.54, 0.64], ["C", 0.64, 0.74, 0.64, 0.9, 0.5, 0.9]])],
  flash: () => [icPart("a", icE(0.5, 0.56, 0.4, 0.4)), icPart("o", icPL(0.5, 0.56, 0.5, 0.3).concat(icPL(0.5, 0.56, 0.66, 0.64))), icPart("k", icE(0.5, 0.56, 0.03, 0.03)), icPart("a", icRR(0.4, 0.04, 0.2, 0.08, 0.03)), icPart("o", icLn(0.5, 0.12, 0.5, 0.16).concat(icLn(0.14, 0.2, 0.22, 0.28), icLn(0.86, 0.2, 0.78, 0.28)))],
  star: () => [icPart("a", icStarPts(0.5, 0.54, 0.46, 0.42)), icPart("o", icLn(0.9, 0.06, 0.9, 0.2).concat(icLn(0.83, 0.13, 0.97, 0.13), icLn(0.1, 0.08, 0.1, 0.18), icLn(0.05, 0.13, 0.15, 0.13)))],
  wallet: () => [icPart("o", icPL(0.12, 0.28, 0.62, 0.1, 0.74, 0.28)), icPart("a", icRR(0.05, 0.26, 0.9, 0.64, 0.08)), icPart("a", icRR(0.6, 0.45, 0.35, 0.24, 0.1)), icPart("k", icE(0.72, 0.57, 0.025, 0.025))],
  card: () => [icPart("a", icRR(0.04, 0.2, 0.92, 0.62, 0.07)), icPart("o", icLn(0.04, 0.4, 0.96, 0.4)), icPart("o", icRR(0.12, 0.54, 0.18, 0.14, 0.03)), icPart("o", icLn(0.42, 0.68, 0.84, 0.68))],
  down: () => [icPart("a", icPG(0.3, 0.06, 0.7, 0.06, 0.7, 0.5, 0.92, 0.5, 0.5, 0.94, 0.08, 0.5, 0.3, 0.5)), icPart("ot", icTx("%", 0.5, 0.27, 0.22))],
  ship: () => [icPart("a", icRR(0.03, 0.22, 0.58, 0.52, 0.04)), icPart("a", icPG(0.61, 0.38, 0.8, 0.38, 0.97, 0.56, 0.97, 0.74, 0.61, 0.74)), icPart("o", icPL(0.7, 0.45, 0.8, 0.45, 0.88, 0.56, 0.7, 0.56, 0.7, 0.45)), icPart("a", icE(0.24, 0.8, 0.09, 0.09)), icPart("a", icE(0.78, 0.8, 0.09, 0.09))],
  order: () => [icPart("a", [["M", 0.18, 0.06], ["L", 0.82, 0.06], ["L", 0.82, 0.94], ["L", 0.72, 0.86], ["L", 0.62, 0.94], ["L", 0.5, 0.86], ["L", 0.38, 0.94], ["L", 0.28, 0.86], ["L", 0.18, 0.94], ["Z"]]), icPart("o", icLn(0.3, 0.22, 0.7, 0.22).concat(icLn(0.3, 0.36, 0.7, 0.36), icLn(0.3, 0.5, 0.56, 0.5), icLn(0.3, 0.66, 0.7, 0.66)))],
  parcel: () => [icPart("a", icPG(0.5, 0.05, 0.93, 0.27, 0.93, 0.73, 0.5, 0.95, 0.07, 0.73, 0.07, 0.27)), icPart("o", icPL(0.07, 0.27, 0.5, 0.5, 0.93, 0.27)), icPart("o", icLn(0.5, 0.5, 0.5, 0.95)), icPart("o", icLn(0.28, 0.16, 0.71, 0.38))],
  money: () => [icPart("a", icRR(0.03, 0.26, 0.94, 0.48, 0.05)), icPart("o", icE(0.5, 0.5, 0.15, 0.15)), icPart("k", icE(0.15, 0.5, 0.02, 0.02).concat(icE(0.85, 0.5, 0.02, 0.02))), icPart("o", icLn(0.5, 0.44, 0.5, 0.56))]
};
IC_GROUPS.push(["Sale", "Sale & ưu đãi", [
  ["sale-tag", "Nhãn giá", IC_SALE.tag, "nhan gia price tag gia ban"],
  ["sale-percent", "Giảm giá %", IC_SALE.percent, "giam gia phan tram percent khuyen mai"],
  ["sale-coupon", "Phiếu ưu đãi (coupon)", IC_SALE.coupon, "coupon voucher ve phieu ma giam gia"],
  ["sale-gift", "Hộp quà", IC_SALE.gift, "hop qua qua tang gift"],
  ["sale-cart", "Giỏ hàng", IC_SALE.cart, "gio hang cart mua sam"],
  ["sale-bag", "Túi mua sắm", IC_SALE.bag, "tui mua sam shopping bag"],
  ["sale-badge", "Thẻ SALE", IC_SALE.saleBadge, "sale the nhan khuyen mai"],
  ["sale-blank", "Huy hiệu trống", IC_SALE.blank, "huy hieu tem con dau trong badge"],
  ["sale-fire", "Hot deal (ngọn lửa)", IC_SALE.fire, "hot deal ngon lua lua nong fire"],
  ["sale-flash", "Flash sale (đếm ngược)", IC_SALE.flash, "flash sale dem nguoc dong ho gio vang"],
  ["sale-star", "Sao ưu đãi", IC_SALE.star, "sao uu dai danh gia dac biet"],
  ["sale-wallet", "Ví tiền", IC_SALE.wallet, "vi tien wallet"],
  ["sale-card", "Thẻ thanh toán", IC_SALE.card, "the thanh toan card ngan hang"],
  ["sale-down", "Mũi tên giảm giá", IC_SALE.down, "mui ten giam gia giam xuong"],
  ["sale-money", "Tiền mặt", IC_SALE.money, "tien mat to tien cash"],
  ["sale-ship", "Giao hàng (xe tải)", IC_SALE.ship, "giao hang van chuyen freeship xe tai ship"],
  ["sale-order", "Đơn hàng (hóa đơn)", IC_SALE.order, "don hang hoa don receipt"],
  ["sale-parcel", "Kiện hàng", IC_SALE.parcel, "kien hang thung hop package"]
]]);


/* ---------- THIẾT BỊ & KHUNG ---------- */
const IC_DV = {
  laptop: () => [icPart("a", icRR(0.12, 0.12, 0.76, 0.54, 0.04)), icPart("o", icRR(0.18, 0.18, 0.64, 0.42, 0.015)), icPart("", icPG(0.04, 0.7, 0.96, 0.7, 0.9, 0.84, 0.1, 0.84)), icPart("o", icLn(0.42, 0.7, 0.58, 0.7))],
  phoneV: () => [icPart("", icRR(0.02, 0.02, 0.46, 0.96, 0.07)), icPart("a", icRR(0.07, 0.1, 0.36, 0.78, 0.015)), icPart("o", icLn(0.2, 0.06, 0.3, 0.06)), icPart("o", icLn(0.2, 0.94, 0.3, 0.94))],
  phoneH: () => [icPart("", icRR(0.02, 0.02, 1.96, 0.96, 0.07)), icPart("a", icRR(0.1, 0.07, 1.78, 0.86, 0.015)), icPart("o", icLn(0.06, 0.44, 0.06, 0.56)), icPart("o", icLn(1.94, 0.44, 1.94, 0.56))],
  tablet: () => [icPart("", icRR(0.02, 0.02, 0.71, 0.96, 0.06)), icPart("a", icRR(0.08, 0.08, 0.59, 0.82, 0.015)), icPart("k", icE(0.375, 0.945, 0.012, 0.012))],
  monitor: () => [icPart("a", icRR(0.04, 0.1, 0.92, 0.62, 0.04)), icPart("", [["M", 0.42, 0.72], ["L", 0.38, 0.86], ["L", 0.62, 0.86], ["L", 0.58, 0.72]]), icPart("o", icLn(0.28, 0.9, 0.72, 0.9))],
  tv: () => [icPart("a", icRR(0.04, 0.14, 0.92, 0.58, 0.05)), icPart("o", icLn(0.28, 0.72, 0.2, 0.9).concat(icLn(0.72, 0.72, 0.8, 0.9))), icPart("o", icLn(0.4, 0.14, 0.3, 0.04).concat(icLn(0.6, 0.14, 0.72, 0.04)))],
  tripod: () => [icPart("a", icRR(0.4, 0.04, 0.2, 0.34, 0.04)), icPart("", icRR(0.44, 0.38, 0.12, 0.06, 0.02)), icPart("o", icLn(0.5, 0.44, 0.5, 0.58)), icPart("a", icE(0.5, 0.6, 0.04, 0.04)), icPart("o", icLn(0.48, 0.63, 0.2, 0.96).concat(icLn(0.52, 0.63, 0.8, 0.96), icLn(0.5, 0.64, 0.5, 0.96)))],
  gimbal: () => [icPart("a", icRR(0.4, 0.06, 0.2, 0.34, 0.04)), icPart("o", icPL(0.28, 0.12, 0.28, 0.44, 0.34, 0.5, 0.66, 0.5, 0.72, 0.44, 0.72, 0.12)), icPart("k", icE(0.28, 0.26, 0.025, 0.025).concat(icE(0.72, 0.26, 0.025, 0.025))), icPart("a", icRR(0.42, 0.5, 0.16, 0.44, 0.07)), icPart("o", icE(0.5, 0.64, 0.035, 0.035))],
  mic: () => [icPart("a", icRR(0.34, 0.04, 0.32, 0.5, 0.16)), icPart("o", icLn(0.34, 0.2, 0.66, 0.2).concat(icLn(0.34, 0.32, 0.66, 0.32))), icPart("o", [["M", 0.22, 0.4], ["C", 0.22, 0.76, 0.78, 0.76, 0.78, 0.4]]), icPart("o", icLn(0.5, 0.7, 0.5, 0.88).concat(icLn(0.32, 0.92, 0.68, 0.92)))],
  headphones: () => [icPart("o", [["M", 0.12, 0.64], ["L", 0.12, 0.5], ["C", 0.12, 0.1, 0.88, 0.1, 0.88, 0.5], ["L", 0.88, 0.64]]), icPart("a", icRR(0.06, 0.54, 0.18, 0.36, 0.07)), icPart("a", icRR(0.76, 0.54, 0.18, 0.36, 0.07))],
  ring: () => [icPart("a", icE(0.5, 0.38, 0.38, 0.38).concat(icE(0.5, 0.38, 0.24, 0.24))), icPart("a", icRR(0.43, 0.3, 0.14, 0.2, 0.03)), icPart("o", icLn(0.5, 0.76, 0.5, 0.9).concat(icLn(0.5, 0.9, 0.26, 0.97), icLn(0.5, 0.9, 0.74, 0.97)))],
  camera: () => [icPart("a", icRR(0.05, 0.28, 0.9, 0.6, 0.08)), icPart("", icPG(0.3, 0.28, 0.36, 0.14, 0.64, 0.14, 0.7, 0.28)), icPart("", icE(0.5, 0.58, 0.2, 0.2)), icPart("o", icE(0.5, 0.58, 0.1, 0.1)), icPart("k", icE(0.82, 0.4, 0.02, 0.02))],
  fr916: () => [icPart("a", icRR(0.02, 0.02, 0.5225, 0.96, 0.05)), icPart("ot", icTx("9:16", 0.2825, 0.5, 0.12))],
  fr169: () => [icPart("a", icRR(0.02, 0.02, 1.738, 0.96, 0.05)), icPart("ot", icTx("16:9", 0.889, 0.5, 0.22))],
  fr11: () => [icPart("a", icRR(0.04, 0.04, 0.92, 0.92, 0.04)), icPart("ot", icTx("1:1", 0.5, 0.5, 0.26))],
  fr45: () => [icPart("a", icRR(0.02, 0.02, 0.76, 0.96, 0.05)), icPart("ot", icTx("4:5", 0.4, 0.5, 0.15))],
  thirds: () => [icPart("", icRR(0.04, 0.04, 0.92, 0.92, 0.04)), icPart("od", icLn(0.347, 0.04, 0.347, 0.96).concat(icLn(0.653, 0.04, 0.653, 0.96), icLn(0.04, 0.347, 0.96, 0.347), icLn(0.04, 0.653, 0.96, 0.653))), icPart("a", icE(0.653, 0.347, 0.08, 0.08))],
  safe: () => [icPart("", icRR(0.02, 0.02, 0.5225, 0.96, 0.06)), icPart("o", icHatch(0.035, 0.035, 0.53, 0.165, 0.05).concat(icHatch(0.035, 0.8, 0.53, 0.965, 0.05))), icPart("o", icLn(0.02, 0.17, 0.5445, 0.17).concat(icLn(0.02, 0.8, 0.5445, 0.8))), icPart("d", icRR(0.07, 0.22, 0.425, 0.52, 0.01)), icPart("a", icRR(0.4, 0.3, 0.09, 0.4, 0.03)), icPart("o", icE(0.445, 0.38, 0.022, 0.022).concat(icE(0.445, 0.46, 0.022, 0.022), icE(0.445, 0.54, 0.022, 0.022), icE(0.445, 0.62, 0.022, 0.022)))]
};
IC_GROUPS.push(["Thiết bị & khung", "Thiết bị", [
  ["dv-laptop", "Màn hình laptop", IC_DV.laptop, "laptop may tinh xach tay"],
  ["dv-phone", "Điện thoại (dọc)", IC_DV.phoneV, "dien thoai doc phone smartphone"],
  ["dv-phone-h", "Điện thoại xoay ngang", IC_DV.phoneH, "dien thoai ngang xoay landscape phone"],
  ["dv-tablet", "Máy tính bảng", IC_DV.tablet, "may tinh bang tablet ipad"],
  ["dv-monitor", "Màn hình máy tính", IC_DV.monitor, "man hinh monitor may tinh de ban"],
  ["dv-tv", "TV", IC_DV.tv, "tv tivi man hinh lon"],
  ["dv-tripod", "Tripod điện thoại", IC_DV.tripod, "tripod chan may ba chan gia do"],
  ["dv-gimbal", "Gimbal chống rung", IC_DV.gimbal, "gimbal chong rung tay cam"],
  ["dv-mic", "Micro", IC_DV.mic, "micro mic thu am"],
  ["dv-head", "Tai nghe", IC_DV.headphones, "tai nghe headphone"],
  ["dv-ring", "Đèn ring light", IC_DV.ring, "den ring light den tron livestream"],
  ["dv-cam", "Máy ảnh", IC_DV.camera, "may anh camera chup hinh"]
]]);
IC_GROUPS.push(["Thiết bị & khung", "Khung & tỉ lệ", [
  ["fr-916", "Khung 9:16 (video dọc)", IC_DV.fr916, "khung 9 16 doc reels tiktok shorts", 0.5625],
  ["fr-169", "Khung 16:9 (video ngang)", IC_DV.fr169, "khung 16 9 ngang youtube", 16 / 9],
  ["fr-11", "Khung vuông 1:1", IC_DV.fr11, "khung vuong 1 1 square"],
  ["fr-45", "Khung 4:5 (bài đăng)", IC_DV.fr45, "khung 4 5 bai dang feed", 0.8],
  ["fr-thirds", "Lưới bố cục 1/3", IC_DV.thirds, "luoi bo cuc quy tac 1 3 composition"],
  ["fr-safe", "Khung an toàn video dọc", IC_DV.safe, "khung an toan safe zone vung an toan tiktok reels", 0.5625],
  ["fr-34", "Khung 3:4", () => icRatio(0.75, "3:4"), "khung 3 4 doc anh", 0.75],
  ["fr-43", "Khung 4:3", () => icRatio(4 / 3, "4:3"), "khung 4 3 ngang man hinh cu", 4 / 3],
  ["fr-54", "Khung 5:4", () => icRatio(1.25, "5:4"), "khung 5 4 ngang", 1.25],
  ["fr-23", "Khung 2:3", () => icRatio(2 / 3, "2:3"), "khung 2 3 doc anh chan dung", 2 / 3],
  ["fr-32", "Khung 3:2", () => icRatio(1.5, "3:2"), "khung 3 2 ngang may anh", 1.5],
  ["fr-219", "Khung 21:9 (siêu rộng)", () => icRatio(21 / 9, "21:9"), "khung 21 9 sieu rong cinema dien anh", 21 / 9]
]]);

/* ---- LƯỚI CAMERA · KHUNG ĐIỆN THOẠI · VÙNG AN TOÀN (hình học thuần, không hình ảnh của hãng nào) ---- */
const icTxW = (str) => { let t = 0; for (const ch of str) t += IC_GL[ch][0] + 0.22; return t - 0.22; };
function icRatio(ar, label) { /* khung tỉ lệ ar (rộng/cao) có nhãn giữa khung */
  const w = ar - 0.04, h = Math.min(0.3, 0.7 * w / icTxW(label), 0.5);
  return [icPart("a", icRR(0.02, 0.02, w, 0.96, 0.04)), icPart("ot", icTx(label, ar / 2, 0.5, h))];
}
function icCam(ar, kind) { /* lưới camera: 1/3 + tiêu điểm giữa ("mid") · điểm nhấn 1/3 ("pw") · đường chéo ("dg") · chữ thập ("xh") */
  const x0 = 0.02, y0 = 0.02, w = ar - 0.04, h = 0.96, cx = x0 + w / 2, cy = 0.5, r = Math.min(0.07, w * 0.09), o = [icPart("a", icRR(x0, y0, w, h, 0.04))];
  const th = icLn(x0 + w / 3, y0, x0 + w / 3, y0 + h).concat(icLn(x0 + 2 * w / 3, y0, x0 + 2 * w / 3, y0 + h), icLn(x0, y0 + h / 3, x0 + w, y0 + h / 3), icLn(x0, y0 + 2 * h / 3, x0 + w, y0 + 2 * h / 3));
  const focus = () => [icPart("a", icE(cx, cy, r, r)), icPart("o", icLn(cx - r * 2, cy, cx - r * 0.45, cy).concat(icLn(cx + r * 0.45, cy, cx + r * 2, cy), icLn(cx, cy - r * 2, cx, cy - r * 0.45), icLn(cx, cy + r * 0.45, cx, cy + r * 2))), icPart("k", icE(cx, cy, r * 0.16, r * 0.16))];
  if (kind === "mid") o.push(icPart("od", th)), o.push(...focus());
  else if (kind === "pw") o.push(icPart("od", th)), o.push(icPart("a", icE(x0 + 2 * w / 3, y0 + h / 3, r, r)), icPart("k", icE(x0 + 2 * w / 3, y0 + h / 3, r * 0.16, r * 0.16)));
  else if (kind === "dg") o.push(icPart("od", icLn(x0, y0, x0 + w, y0 + h).concat(icLn(x0 + w, y0, x0, y0 + h), icLn(cx, y0, cx, y0 + h), icLn(x0, cy, x0 + w, cy)))), o.push(...focus());
  else o.push(icPart("od", icLn(cx, y0, cx, y0 + h).concat(icLn(x0, cy, x0 + w, cy)))), o.push(...focus());
  return o;
}
const IC_PH = { "916": [9 / 16, "9:16"], "45": [0.8, "4:5"], "11": [1, "1:1"], "169": [16 / 9, "16:9"], "34": [0.75, "3:4"], "43": [4 / 3, "4:3"] };
function icPhone(k, dx) { /* khung điện thoại (thân + tai thỏ) + vùng hiển thị theo tỉ lệ, rộng 0.46 */
  dx = dx || 0; const t = IC_PH[k], sx = dx + 0.045, sw = 0.37, full = k === "916", hh = full ? 0.91 : sw / t[0], y = 0.5 - hh / 2;
  return [icPart("", icRR(dx + 0.02, 0.02, 0.42, 0.96, 0.075)), icPart("a", icRR(sx, y, sw, hh, full ? 0.05 : 0.004)), icPart("k", icRR(dx + 0.15, 0.052, 0.16, 0.03, 0.015)), icPart("ot", icTx(t[1], dx + 0.23, 0.5, full ? 0.07 : 0.055))];
}
const icPhoneRow = () => ["916", "45", "11", "169"].reduce((a, k, i) => a.concat(icPhone(k, i * 0.5)), []);
/* vùng an toàn video dọc 540×960 (đơn vị thiết kế: 0.001/đơn vị; khung dịch 0.02) */
const icSz = (x) => 0.02 + x * 0.001;
const icSafePoly = () => icPG(icSz(56), icSz(108), icSz(484), icSz(108), icSz(484), icSz(202), icSz(420), icSz(202), icSz(420), icSz(660), icSz(56), icSz(660));
const icSafeBase = () => [icPart("", icRR(0.02, 0.02, 0.54, 0.96, 0.05)), icPart("a", icSafePoly())];
const IC_SZ = {
  clean: () => icSafeBase().concat([icPart("ot", icTx("9:16", icSz(238), icSz(384), 0.06))]),
  ui: () => icSafeBase().concat(
    icPlace(IC_GLY.avatar(), icSz(482), icSz(373), 0.07), icPlace(IC_GLY.heart(), icSz(482), icSz(485), 0.06), icPlace(IC_GLY.comment(), icSz(482), icSz(585), 0.06),
    icPlace(IC_GLY.share(), icSz(482), icSz(700), 0.06), icPlace(IC_GLY.disc(), icSz(482), icSz(835), 0.07),
    [icPart("o", icLn(icSz(56), icSz(712), icSz(200), icSz(712)).concat(icLn(icSz(56), icSz(752), icSz(380), icSz(752)), icLn(icSz(56), icSz(790), icSz(300), icSz(790)))), icPart("o", icLn(icSz(180), icSz(64), icSz(250), icSz(64)).concat(icLn(icSz(300), icSz(64), icSz(370), icSz(64)))), icPart("o", icLn(icSz(0), icSz(868), icSz(540), icSz(868)))],
    icPlace(IC_GLY.home(), icSz(54), icSz(918), 0.05), icPlace(IC_GLY.search(), icSz(162), icSz(918), 0.05), icPlace(IC_GLY.create(), icSz(270), icSz(918), 0.06), icPlace(IC_GLY.comment(), icSz(378), icSz(918), 0.05), icPlace(IC_GLY.user(), icSz(486), icSz(918), 0.05)),
  dim: () => { const T = (v, cx, cy) => icPart("ot", icTx(v, icSz(cx), icSz(cy), 0.034)), tick = (x, y, v) => v ? icLn(icSz(x), icSz(y - 12), icSz(x), icSz(y + 12)) : icLn(icSz(x - 12), icSz(y), icSz(x + 12), icSz(y));
    return icSafeBase().concat([
      icPart("o", icLn(icSz(270), icSz(0), icSz(270), icSz(108)).concat(tick(270, 0, 0), tick(270, 108, 0))), T("108", 335, 54),
      icPart("o", icLn(icSz(0), icSz(380), icSz(56), icSz(380)).concat(tick(0, 380, 1), tick(56, 380, 1))), T("56", 95, 345),
      icPart("o", icLn(icSz(420), icSz(430), icSz(540), icSz(430)).concat(tick(420, 430, 1), tick(540, 430, 1))), T("120", 480, 395),
      icPart("o", icLn(icSz(270), icSz(660), icSz(270), icSz(960)).concat(tick(270, 660, 0), tick(270, 960, 0))), T("300", 340, 810),
      icPart("ot", icTx("9:16", icSz(238), icSz(400), 0.06))]);
  }
};
IC_GROUPS.push(["Thiết bị & khung", "Lưới camera (tiêu điểm)", [
  ["cam-mid-916", "Lưới 1/3 + tiêu điểm giữa · dọc 9:16", () => icCam(0.58, "mid"), "luoi camera 1 3 tieu diem chinh giua doc 9 16 grid focus", 0.58],
  ["cam-mid-169", "Lưới 1/3 + tiêu điểm giữa · ngang 16:9", () => icCam(16 / 9 + 0.04, "mid"), "luoi camera 1 3 tieu diem chinh giua ngang 16 9 grid focus", 16 / 9 + 0.04],
  ["cam-mid-11", "Lưới 1/3 + tiêu điểm giữa · vuông 1:1", () => icCam(1, "mid"), "luoi camera 1 3 tieu diem giua vuong 1 1 grid focus", 1],
  ["cam-mid-45", "Lưới 1/3 + tiêu điểm giữa · 4:5", () => icCam(0.84, "mid"), "luoi camera 1 3 tieu diem giua 4 5 grid focus", 0.84],
  ["cam-pw-916", "Lưới 1/3 + điểm nhấn · dọc 9:16", () => icCam(0.58, "pw"), "luoi 1 3 diem nhan giao diem quy tac third power point doc", 0.58],
  ["cam-pw-169", "Lưới 1/3 + điểm nhấn · ngang 16:9", () => icCam(16 / 9 + 0.04, "pw"), "luoi 1 3 diem nhan giao diem quy tac third power point ngang", 16 / 9 + 0.04],
  ["cam-pw-11", "Lưới 1/3 + điểm nhấn · vuông 1:1", () => icCam(1, "pw"), "luoi 1 3 diem nhan giao diem quy tac third vuong", 1],
  ["cam-dg-916", "Lưới đường chéo + tâm · dọc 9:16", () => icCam(0.58, "dg"), "luoi duong cheo tam bo cuc doc diagonal", 0.58],
  ["cam-dg-169", "Lưới đường chéo + tâm · ngang 16:9", () => icCam(16 / 9 + 0.04, "dg"), "luoi duong cheo tam bo cuc ngang diagonal", 16 / 9 + 0.04],
  ["cam-xh-916", "Chữ thập tâm · dọc 9:16", () => icCam(0.58, "xh"), "chu thap tam tieu diem chinh giua doc crosshair", 0.58],
  ["cam-xh-169", "Chữ thập tâm · ngang 16:9", () => icCam(16 / 9 + 0.04, "xh"), "chu thap tam tieu diem chinh giua ngang crosshair", 16 / 9 + 0.04]
]]);
IC_GROUPS.push(["Thiết bị & khung", "Khung điện thoại theo tỉ lệ", [
  ["ph-row", "4 điện thoại so sánh 9:16 · 4:5 · 1:1 · 16:9", icPhoneRow, "so sanh ti le 4 dien thoai 9 16 4 5 1 1 16 9 hang ngang", 1.96],
  ["ph-916", "Điện thoại · video 9:16 (toàn màn)", () => icPhone("916"), "dien thoai 9 16 toan man hinh reels tiktok", 0.46],
  ["ph-45", "Điện thoại · 4:5", () => icPhone("45"), "dien thoai 4 5 bai dang feed", 0.46],
  ["ph-11", "Điện thoại · vuông 1:1", () => icPhone("11"), "dien thoai 1 1 vuong square", 0.46],
  ["ph-169", "Điện thoại · ngang 16:9", () => icPhone("169"), "dien thoai 16 9 ngang youtube", 0.46],
  ["ph-34", "Điện thoại · 3:4", () => icPhone("34"), "dien thoai 3 4", 0.46],
  ["ph-43", "Điện thoại · 4:3", () => icPhone("43"), "dien thoai 4 3", 0.46]
]]);
IC_GROUPS.push(["Thiết bị & khung", "Vùng an toàn TikTok & Reels", [
  ["sz-clean", "Vùng an toàn 9:16 (gọn)", IC_SZ.clean, "vung an toan tiktok reels shorts safe zone 9 16 khung an toan", 0.58],
  ["sz-ui", "Vùng an toàn + giao diện che", IC_SZ.ui, "vung an toan tiktok giao dien che nut thich binh luan chia se tieu de nav", 0.58],
  ["sz-dim", "Vùng an toàn có số đo (540×960)", IC_SZ.dim, "vung an toan tiktok so do kich thuoc le tren duoi phai 108 56 120 300", 0.58]
]]);

/* ---------- GIAO DIỆN VIDEO NGẮN (ký hiệu chung, không dùng biểu tượng của hãng nào) ---------- */
const icPlace = (parts, cx, cy, sz) => parts.map((p) => [p[0], icTf(p[1], (u, v) => [cx + (u - 0.5) * sz, cy + (v - 0.5) * sz])]); /* đặt ký hiệu khung 0..1 vào tâm (cx,cy) cỡ sz */
const IC_GLY = {
  heart: () => [icPart("a", icFitBox(IC_HEART, 0.04, 0.08, 0.92, 0.86))],
  comment: () => [icPart("a", [["M", 0.5, 0.06], ["C", 0.76, 0.06, 0.94, 0.22, 0.94, 0.44], ["C", 0.94, 0.66, 0.76, 0.8, 0.5, 0.8], ["C", 0.44, 0.8, 0.38, 0.79, 0.32, 0.78], ["L", 0.14, 0.94], ["L", 0.2, 0.7], ["C", 0.1, 0.62, 0.06, 0.54, 0.06, 0.44], ["C", 0.06, 0.22, 0.24, 0.06, 0.5, 0.06], ["Z"]]), icPart("k", icDot(0.32, 0.44).concat(icDot(0.5, 0.44), icDot(0.68, 0.44)))],
  save: () => [icPart("a", icPG(0.22, 0.06, 0.78, 0.06, 0.78, 0.94, 0.5, 0.7, 0.22, 0.94))],
  share: () => [icPart("o", icPL(0.32, 0.42, 0.2, 0.42, 0.2, 0.94, 0.8, 0.94, 0.8, 0.42, 0.68, 0.42)), icPart("o", icLn(0.5, 0.68, 0.5, 0.06).concat(icPL(0.3, 0.26, 0.5, 0.06, 0.7, 0.26)))],
  disc: () => [icPart("a", icE(0.5, 0.5, 0.46, 0.46).concat(icE(0.5, 0.5, 0.15, 0.15))), icPart("o", icArc(0.5, 0.5, 0.31, 0.31, 200, 290)), icPart("o", icArc(0.5, 0.5, 0.31, 0.31, 20, 110))],
  search: () => [icPart("a", icE(0.42, 0.42, 0.34, 0.34)), icPart("o", icLn(0.67, 0.67, 0.94, 0.94))],
  avatar: () => [icPart("a", icE(0.5, 0.5, 0.46, 0.46)), icPart("", icE(0.5, 0.38, 0.15, 0.15)), icPart("o", [["M", 0.2, 0.8], ["C", 0.24, 0.6, 0.76, 0.6, 0.8, 0.8]])],
  plus: () => [icPart("a", icE(0.5, 0.5, 0.46, 0.46)), icPart("o", icLn(0.5, 0.28, 0.5, 0.72).concat(icLn(0.28, 0.5, 0.72, 0.5)))],
  play: () => [icPart("", icE(0.5, 0.5, 0.46, 0.46)), icPart("a", icPG(0.4, 0.3, 0.72, 0.5, 0.4, 0.7))],
  eye: () => [icPart("a", [["M", 0.03, 0.5], ["C", 0.22, 0.16, 0.78, 0.16, 0.97, 0.5], ["C", 0.78, 0.84, 0.22, 0.84, 0.03, 0.5], ["Z"]]), icPart("", icE(0.5, 0.5, 0.16, 0.16)), icPart("k", icE(0.5, 0.5, 0.04, 0.04))],
  clock: () => [icPart("a", icE(0.5, 0.5, 0.45, 0.45)), icPart("o", icPL(0.5, 0.24, 0.5, 0.5, 0.7, 0.62))],
  gear: () => { const a = []; for (let i = 0; i < 8; i++) { const c = i * Math.PI / 4; [[-0.2, 0.34], [-0.13, 0.48], [0.13, 0.48], [0.2, 0.34]].forEach((q) => { const t = c + q[0]; a.push([0.5 + q[1] * Math.cos(t), 0.5 + q[1] * Math.sin(t)]); }); } return [icPart("a", shPoly(a)), icPart("", icE(0.5, 0.5, 0.14, 0.14))]; },
  home: () => [icPart("a", icPG(0.5, 0.08, 0.94, 0.48, 0.82, 0.48, 0.82, 0.92, 0.18, 0.92, 0.18, 0.48, 0.06, 0.48)), icPart("o", icPL(0.42, 0.92, 0.42, 0.64, 0.58, 0.64, 0.58, 0.92))],
  send: () => [icPart("a", icPG(0.05, 0.46, 0.95, 0.08, 0.66, 0.92, 0.46, 0.6)), icPart("o", icLn(0.46, 0.6, 0.95, 0.08))],
  bell: () => [icPart("a", [["M", 0.16, 0.76], ["C", 0.28, 0.68, 0.3, 0.54, 0.3, 0.42], ["C", 0.3, 0.24, 0.4, 0.14, 0.5, 0.14], ["C", 0.6, 0.14, 0.7, 0.24, 0.7, 0.42], ["C", 0.7, 0.54, 0.72, 0.68, 0.84, 0.76], ["Z"]]), icPart("o", [["M", 0.42, 0.84], ["C", 0.42, 0.96, 0.58, 0.96, 0.58, 0.84]]), icPart("k", icE(0.8, 0.2, 0.09, 0.09))],
  create: () => [icPart("a", icRR(0.04, 0.22, 0.92, 0.56, 0.18)), icPart("o", icLn(0.5, 0.36, 0.5, 0.64).concat(icLn(0.36, 0.5, 0.64, 0.5)))],
  user: () => [icPart("", icE(0.5, 0.3, 0.2, 0.2)), icPart("a", [["M", 0.12, 0.94], ["C", 0.12, 0.6, 0.88, 0.6, 0.88, 0.94], ["Z"]])]
};
const IC_UI = {
  follow: () => [icPart("a", icRR(0.04, 0.3, 0.92, 0.4, 0.2)), icPart("o", icLn(0.2, 0.5, 0.36, 0.5).concat(icLn(0.28, 0.42, 0.28, 0.58))), icPart("o", icLn(0.5, 0.5, 0.8, 0.5))],
  channel: () => icPlace(IC_GLY.avatar(), 0.5, 0.46, 0.86).concat([icPart("a", icE(0.5, 0.9, 0.1, 0.1)), icPart("o", icLn(0.5, 0.85, 0.5, 0.95).concat(icLn(0.45, 0.9, 0.55, 0.9)))]),
  searchbox: () => [icPart("a", icRR(0.04, 0.3, 0.92, 0.4, 0.2)), icPart("o", icE(0.22, 0.49, 0.07, 0.07)), icPart("o", icLn(0.27, 0.54, 0.31, 0.58)), icPart("o", icLn(0.42, 0.5, 0.78, 0.5))],
  progress: () => [icPart("", icRR(0, 0.38, 4, 0.24, 0.12)), icPart("a", icRR(0, 0.38, 2, 0.24, 0.12)), icPart("a", icE(2, 0.5, 0.19, 0.19))],
  caption: () => [icPart("o", icLn(0.1, 0.2, 0.4, 0.2)), icPart("o", icLn(0.1, 0.4, 0.88, 0.4).concat(icLn(0.1, 0.56, 0.74, 0.56), icLn(0.1, 0.72, 0.5, 0.72))), icPart("ot", icTx("#", 0.7, 0.72, 0.12))],
  nav: () => [icPart("a", icRR(0, 0.1, 2.5, 0.8, 0.22))].concat(icPlace(IC_GLY.home(), 0.3, 0.5, 0.42), icPlace(IC_GLY.search(), 0.8, 0.5, 0.4), icPlace(IC_GLY.create(), 1.25, 0.5, 0.52), icPlace(IC_GLY.comment(), 1.7, 0.5, 0.4), icPlace(IC_GLY.user(), 2.2, 0.5, 0.42)),
  short: () => { /* khung điện thoại 9:16 + các nút giao diện (ar 0.5625, tọa độ thiết kế 0..0.5625 × 0..1) */
    const X = 0.46; let o = [icPart("", icRR(0.02, 0.02, 0.5225, 0.96, 0.06)), icPart("o", icLn(0.2, 0.09, 0.27, 0.09).concat(icLn(0.31, 0.09, 0.38, 0.09))), icPart("o", icLn(0.2, 0.108, 0.27, 0.108))];
    o = o.concat(icPlace(IC_GLY.search(), 0.49, 0.1, 0.06), icPlace(IC_GLY.avatar(), X, 0.3, 0.085), [icPart("a", icE(X, 0.345, 0.017, 0.017))], icPlace(IC_GLY.heart(), X, 0.43, 0.07), icPlace(IC_GLY.comment(), X, 0.52, 0.07), icPlace(IC_GLY.save(), X, 0.61, 0.07), icPlace(IC_GLY.share(), X, 0.7, 0.07), icPlace(IC_GLY.disc(), X, 0.795, 0.085));
    return o.concat([icPart("o", icLn(0.07, 0.66, 0.2, 0.66)), icPart("o", icLn(0.07, 0.72, 0.34, 0.72).concat(icLn(0.07, 0.78, 0.26, 0.78))), icPart("a", icRR(0.06, 0.905, 0.43, 0.012, 0.006)), icPart("o", icLn(0.06, 0.911, 0.2, 0.911))], icPlace(IC_GLY.home(), 0.1, 0.95, 0.04), icPlace(IC_GLY.search(), 0.2, 0.95, 0.035), icPlace(IC_GLY.create(), 0.285, 0.95, 0.05), icPlace(IC_GLY.comment(), 0.37, 0.95, 0.035), icPlace(IC_GLY.user(), 0.46, 0.95, 0.04));
  }
};
const icGly = (n) => () => icPlace(IC_GLY[n](), 0.5, 0.5, 0.86);
IC_GROUPS.push(["Giao diện video", "Giao diện video ngắn", [
  ["ui-short", "Giao diện video ngắn", IC_UI.short, "giao dien video ngan tiktok reels shorts mockup khung dien thoai", 0.5625],
  ["ui-search", "Tìm kiếm", icGly("search"), "tim kiem kinh lup search"],
  ["ui-searchbox", "Ô tìm kiếm", IC_UI.searchbox, "o tim kiem thanh tim kiem search box"],
  ["ui-channel", "Kênh / avatar", IC_UI.channel, "kenh avatar ho so profile"],
  ["ui-follow", "Nút theo dõi (+)", IC_UI.follow, "theo doi follow nut subscribe"],
  ["ui-plus", "Dấu cộng tròn", icGly("plus"), "them tao moi cong"],
  ["ui-like", "Thích (tim)", icGly("heart"), "thich tim like yeu thich"],
  ["ui-comment", "Bình luận", icGly("comment"), "binh luan comment bong bong"],
  ["ui-share", "Chia sẻ", icGly("share"), "chia se share gui"],
  ["ui-save", "Lưu", icGly("save"), "luu bookmark danh dau"],
  ["ui-disc", "Đĩa nhạc", icGly("disc"), "dia nhac nhac nen am thanh"],
  ["ui-message", "Tin nhắn", icGly("send"), "tin nhan gui message may bay giay"],
  ["ui-notify", "Thông báo", icGly("bell"), "thong bao notification chuong"],
  ["ui-views", "Lượt xem", icGly("eye"), "luot xem view eye mat"],
  ["ui-play", "Phát (play)", icGly("play"), "play phat video bat dau"],
  ["ui-clock", "Đồng hồ / thời lượng", icGly("clock"), "dong ho thoi luong thoi gian"],
  ["ui-gear", "Cài đặt", icGly("gear"), "cai dat setting banh rang"],
  ["ui-home", "Trang chủ", icGly("home"), "trang chu home nha"],
  ["ui-create", "Nút tạo video", icGly("create"), "tao video dang bai nut giua"],
  ["ui-progress", "Thanh tiến trình", IC_UI.progress, "thanh tien trinh progress bar"],
  ["ui-caption", "Dòng chú thích + hashtag", IC_UI.caption, "caption mo ta hashtag chu thich"],
  ["ui-nav", "Thanh điều hướng", IC_UI.nav, "thanh dieu huong nav menu duoi"]
]]);

/* ---------- AI & CÔNG CỤ LÀM NỘI DUNG ---------- */
const icPlus = (x, y, r) => icLn(x - r, y, x + r, y).concat(icLn(x, y - r, x, y + r));
const IC_T = {
  bot: () => [icPart("a", icRR(0.16, 0.28, 0.68, 0.5, 0.12)), icPart("o", icLn(0.5, 0.28, 0.5, 0.14)), icPart("k", icE(0.5, 0.1, 0.045, 0.045)), icPart("k", icE(0.36, 0.5, 0.055, 0.055).concat(icE(0.64, 0.5, 0.055, 0.055))), icPart("o", icLn(0.4, 0.66, 0.6, 0.66)), icPart("a", icRR(0.06, 0.44, 0.08, 0.18, 0.03)), icPart("a", icRR(0.86, 0.44, 0.08, 0.18, 0.03)), icPart("a", icRR(0.3, 0.84, 0.4, 0.12, 0.04))],
  chat: () => [icPart("a", [["M", 0.16, 0.08], ["L", 0.84, 0.08], ["C", 0.92, 0.08, 0.96, 0.12, 0.96, 0.2], ["L", 0.96, 0.56], ["C", 0.96, 0.64, 0.92, 0.68, 0.84, 0.68], ["L", 0.46, 0.68], ["L", 0.22, 0.92], ["L", 0.26, 0.68], ["L", 0.16, 0.68], ["C", 0.08, 0.68, 0.04, 0.64, 0.04, 0.56], ["L", 0.04, 0.2], ["C", 0.04, 0.12, 0.08, 0.08, 0.16, 0.08], ["Z"]]), icPart("ot", icTx("AI", 0.5, 0.38, 0.26))],
  chip: () => { const o = [icPart("a", icRR(0.24, 0.24, 0.52, 0.52, 0.06)), icPart("ot", icTx("AI", 0.5, 0.5, 0.2))]; [0.38, 0.5, 0.62].forEach((v) => { o.push(icPart("o", icLn(v, 0.24, v, 0.08).concat(icLn(v, 0.76, v, 0.92), icLn(0.24, v, 0.08, v), icLn(0.76, v, 0.92, v)))); }); return o; },
  brain: () => {
    const half = [["M", 0.5, 0.12], ["C", 0.44, 0.04, 0.3, 0.04, 0.24, 0.14], ["C", 0.12, 0.14, 0.06, 0.28, 0.12, 0.38], ["C", 0.04, 0.46, 0.08, 0.62, 0.18, 0.66], ["C", 0.16, 0.78, 0.28, 0.86, 0.38, 0.82], ["C", 0.42, 0.9, 0.5, 0.92, 0.5, 0.88]];
    return [icPart("a", half), icPart("a", icTf(half, (x, y) => [1 - x, y])), icPart("o", icLn(0.5, 0.12, 0.5, 0.88)), icPart("o", [["M", 0.26, 0.3], ["C", 0.34, 0.3, 0.4, 0.38, 0.34, 0.46]]), icPart("o", [["M", 0.2, 0.56], ["C", 0.3, 0.52, 0.4, 0.6, 0.36, 0.7]]), icPart("o", [["M", 0.74, 0.3], ["C", 0.66, 0.3, 0.6, 0.38, 0.66, 0.46]]), icPart("o", [["M", 0.8, 0.56], ["C", 0.7, 0.52, 0.6, 0.6, 0.64, 0.7]])];
  },
  prompt: () => [icPart("a", icRR(0.03, 0.28, 0.94, 0.44, 0.12)), icPart("o", icLn(0.15, 0.42, 0.15, 0.58)), icPart("o", icLn(0.25, 0.5, 0.52, 0.5)), icPart("a", icE(0.82, 0.5, 0.1, 0.1)), icPart("o", icPL(0.78, 0.53, 0.82, 0.47, 0.86, 0.53))],
  keyboard: () => { const o = [icPart("a", icRR(0.03, 0.22, 0.94, 0.56, 0.07))]; [0.2, 0.32, 0.44, 0.56, 0.68, 0.8].forEach((x) => o.push(icPart("k", icE(x, 0.36, 0.022, 0.022)))); [0.26, 0.38, 0.5, 0.62, 0.74].forEach((x) => o.push(icPart("k", icE(x, 0.5, 0.022, 0.022)))); o.push(icPart("o", icLn(0.3, 0.65, 0.7, 0.65))); return o; },
  server: () => [0.06, 0.38, 0.7].map((y) => icPart("a", icRR(0.06, y, 0.88, 0.24, 0.05))).concat([0.18, 0.5, 0.82].map((y) => icPart("k", icE(0.2, y, 0.025, 0.025))), [0.18, 0.5, 0.82].map((y) => icPart("o", icLn(0.46, y, 0.8, y)))),
  cloud: () => [icPart("a", [["M", 0.22, 0.84], ["C", 0.08, 0.84, 0, 0.74, 0, 0.62], ["C", 0, 0.51, 0.08, 0.43, 0.18, 0.41], ["C", 0.17, 0.21, 0.33, 0.08, 0.5, 0.08], ["C", 0.62, 0.08, 0.72, 0.14, 0.77, 0.24], ["C", 0.9, 0.22, 1, 0.32, 1, 0.46], ["C", 1, 0.58, 0.93, 0.66, 0.83, 0.68], ["C", 0.85, 0.78, 0.78, 0.84, 0.68, 0.84], ["Z"]]), icPart("o", icLn(0.38, 0.5, 0.62, 0.5).concat(icLn(0.38, 0.64, 0.56, 0.64)))],
  net: () => [icPart("o", icLn(0.22, 0.5, 0.78, 0.2).concat(icLn(0.22, 0.5, 0.78, 0.8))), icPart("a", icE(0.18, 0.5, 0.13, 0.13)), icPart("a", icE(0.8, 0.2, 0.13, 0.13)), icPart("a", icE(0.8, 0.8, 0.13, 0.13))],
  rec: () => [icPart("a", icRR(0.34, 0.1, 0.32, 0.48, 0.16)), icPart("o", [["M", 0.24, 0.42], ["C", 0.24, 0.74, 0.76, 0.74, 0.76, 0.42]]), icPart("o", icLn(0.5, 0.7, 0.5, 0.88)), icPart("o", icArc(0.5, 0.34, 0.34, 0.34, -40, 40).concat(icArc(0.5, 0.34, 0.34, 0.34, 140, 220))), icPart("k", icE(0.86, 0.1, 0.07, 0.07))],
  script: () => [icPart("a", icPG(0.2, 0.04, 0.62, 0.04, 0.8, 0.22, 0.8, 0.96, 0.2, 0.96)), icPart("o", icPL(0.62, 0.04, 0.62, 0.22, 0.8, 0.22)), icPart("o", icLn(0.3, 0.4, 0.68, 0.4).concat(icLn(0.3, 0.54, 0.68, 0.54), icLn(0.3, 0.68, 0.68, 0.68), icLn(0.3, 0.82, 0.5, 0.82)))],
  story: () => [0.04, 0.36, 0.68].map((x) => icPart("a", icRR(x, 0.14, 0.28, 0.4, 0.03))).concat([0.04, 0.36, 0.68].map((x) => icPart("o", icLn(x + 0.04, 0.72, x + 0.24, 0.72).concat(icLn(x + 0.04, 0.84, x + 0.16, 0.84)))), [icPart("o", icPL(0.08, 0.46, 0.14, 0.36, 0.2, 0.42, 0.28, 0.3)), icPart("o", icE(0.5, 0.28, 0.05, 0.05).concat(icPL(0.42, 0.5, 0.5, 0.4, 0.58, 0.5))), icPart("o", icPL(0.72, 0.46, 0.8, 0.3, 0.9, 0.46)), icPart("o", icE(0.88, 0.24, 0.025, 0.025))]),
  timeline: () => [icPart("o", icLn(0.04, 0.12, 0.96, 0.12)), icPart("a", icRR(0.04, 0.24, 0.3, 0.18, 0.03)), icPart("a", icRR(0.38, 0.24, 0.36, 0.18, 0.03)), icPart("a", icRR(0.78, 0.24, 0.18, 0.18, 0.03)), icPart("a", icRR(0.14, 0.48, 0.36, 0.18, 0.03)), icPart("a", icRR(0.54, 0.48, 0.3, 0.18, 0.03)), icPart("o", icPL(0.04, 0.84, 0.14, 0.78, 0.22, 0.9, 0.3, 0.74, 0.4, 0.88, 0.5, 0.8, 0.62, 0.9, 0.72, 0.76, 0.82, 0.86, 0.96, 0.8)), icPart("k", icPG(0.5, 0.04, 0.62, 0.04, 0.56, 0.14)), icPart("o", icLn(0.56, 0.14, 0.56, 0.96))],
  calendar: () => { const o = [icPart("a", icRR(0.05, 0.14, 0.9, 0.8, 0.08)), icPart("o", icLn(0.05, 0.36, 0.95, 0.36)), icPart("o", icLn(0.28, 0.06, 0.28, 0.22).concat(icLn(0.72, 0.06, 0.72, 0.22)))]; [0.26, 0.5, 0.74].forEach((x) => [0.52, 0.64, 0.76].forEach((y) => o.push(icPart("k", icE(x, y, 0.024, 0.024))))); return o; },
  hash: () => [icPart("ot", icTx("#", 0.5, 0.5, 0.86))],
  link: () => { const pill = icRot(icRR(0.0, 0.36, 0.62, 0.28, 0.14), -45, 0.31, 0.5); return [icPart("a", icMv(pill, 0.0, 0.17)), icPart("a", icMv(pill, 0.38, -0.17))]; },
  folder: () => [icPart("a", [["M", 0.06, 0.26], ["C", 0.06, 0.2, 0.1, 0.16, 0.16, 0.16], ["L", 0.38, 0.16], ["L", 0.46, 0.26], ["L", 0.84, 0.26], ["C", 0.9, 0.26, 0.94, 0.3, 0.94, 0.36], ["L", 0.94, 0.78], ["C", 0.94, 0.84, 0.9, 0.88, 0.84, 0.88], ["L", 0.16, 0.88], ["C", 0.1, 0.88, 0.06, 0.84, 0.06, 0.78], ["Z"]]), icPart("o", icLn(0.06, 0.42, 0.94, 0.42))],
  up: () => [icPart("o", icPL(0.1, 0.66, 0.1, 0.9, 0.9, 0.9, 0.9, 0.66)), icPart("o", icLn(0.5, 0.72, 0.5, 0.1).concat(icPL(0.28, 0.32, 0.5, 0.1, 0.72, 0.32)))],
  down: () => [icPart("o", icPL(0.1, 0.66, 0.1, 0.9, 0.9, 0.9, 0.9, 0.66)), icPart("o", icLn(0.5, 0.1, 0.5, 0.72).concat(icPL(0.28, 0.5, 0.5, 0.72, 0.72, 0.5)))],
  lens: () => [icPart("a", icE(0.42, 0.42, 0.36, 0.36)), icPart("o", icArc(0.42, 0.42, 0.24, 0.24, 200, 260)), icPart("o", icLn(0.7, 0.7, 0.94, 0.94))],
  lock: () => [icPart("a", icRR(0.16, 0.44, 0.68, 0.5, 0.08)), icPart("o", [["M", 0.3, 0.44], ["L", 0.3, 0.3], ["C", 0.3, 0.06, 0.7, 0.06, 0.7, 0.3], ["L", 0.7, 0.44]]), icPart("k", icE(0.5, 0.62, 0.05, 0.05)), icPart("o", icLn(0.5, 0.64, 0.5, 0.78))],
  ok: () => [icPart("a", icE(0.5, 0.5, 0.45, 0.45)), icPart("o", icPL(0.28, 0.52, 0.44, 0.68, 0.74, 0.34))],
  warn: () => [icPart("a", icPG(0.5, 0.06, 0.96, 0.9, 0.04, 0.9)), icPart("o", icLn(0.5, 0.36, 0.5, 0.6)), icPart("k", icE(0.5, 0.75, 0.025, 0.025))],
  ask: () => [icPart("a", icE(0.5, 0.5, 0.45, 0.45)), icPart("o", [["M", 0.36, 0.38], ["C", 0.36, 0.14, 0.68, 0.14, 0.68, 0.38], ["C", 0.68, 0.52, 0.5, 0.52, 0.5, 0.64]]), icPart("k", icE(0.5, 0.78, 0.03, 0.03))],
  trophy: () => [icPart("a", [["M", 0.26, 0.08], ["L", 0.74, 0.08], ["L", 0.74, 0.38], ["C", 0.74, 0.56, 0.62, 0.64, 0.5, 0.64], ["C", 0.38, 0.64, 0.26, 0.56, 0.26, 0.38], ["Z"]]), icPart("o", [["M", 0.26, 0.16], ["L", 0.1, 0.16], ["C", 0.1, 0.36, 0.16, 0.44, 0.28, 0.46]]), icPart("o", [["M", 0.74, 0.16], ["L", 0.9, 0.16], ["C", 0.9, 0.36, 0.84, 0.44, 0.72, 0.46]]), icPart("o", icLn(0.5, 0.64, 0.5, 0.8)), icPart("a", icRR(0.3, 0.8, 0.4, 0.14, 0.03))],
  stars: () => [0, 1, 2, 3, 4].map((i) => icPart("a", icStarPts(0.5 + i * 1.02, 0.5, 0.5, 0.44))),
  engage: () => [icPart("a", icRR(0.02, 0.2, 0.96, 0.6, 0.3))].concat(icPlace(IC_GLY.heart(), 0.22, 0.5, 0.3), icPlace(IC_GLY.comment(), 0.5, 0.5, 0.3), icPlace(IC_GLY.share(), 0.78, 0.5, 0.3)),
  inbox: () => [icPart("a", [["M", 0.16, 0.08], ["L", 0.84, 0.08], ["C", 0.92, 0.08, 0.96, 0.12, 0.96, 0.2], ["L", 0.96, 0.56], ["C", 0.96, 0.64, 0.92, 0.68, 0.84, 0.68], ["L", 0.46, 0.68], ["L", 0.22, 0.92], ["L", 0.26, 0.68], ["L", 0.16, 0.68], ["C", 0.08, 0.68, 0.04, 0.64, 0.04, 0.56], ["L", 0.04, 0.2], ["C", 0.04, 0.12, 0.08, 0.08, 0.16, 0.08], ["Z"]]), icPart("k", icE(0.3, 0.38, 0.04, 0.04).concat(icE(0.5, 0.38, 0.04, 0.04), icE(0.7, 0.38, 0.04, 0.04)))],
  phone: () => [icPart("a", [["M", 0.2, 0.08], ["L", 0.36, 0.06], ["L", 0.44, 0.3], ["L", 0.34, 0.4], ["C", 0.42, 0.58, 0.5, 0.64, 0.62, 0.7], ["L", 0.72, 0.6], ["L", 0.94, 0.68], ["L", 0.92, 0.84], ["C", 0.9, 0.92, 0.82, 0.96, 0.72, 0.94], ["C", 0.4, 0.88, 0.14, 0.6, 0.06, 0.28], ["C", 0.04, 0.18, 0.12, 0.1, 0.2, 0.08], ["Z"]]), icPart("o", icArc(0.62, 0.4, 0.14, 0.14, -80, 10)), icPart("o", icArc(0.62, 0.4, 0.26, 0.26, -80, 10))],
  pin: () => [icPart("a", [["M", 0.5, 0.88], ["C", 0.2, 0.55, 0.1, 0.42, 0.1, 0.3], ["C", 0.1, 0.12, 0.28, 0.02, 0.5, 0.02], ["C", 0.72, 0.02, 0.9, 0.12, 0.9, 0.3], ["C", 0.9, 0.42, 0.8, 0.55, 0.5, 0.88], ["Z"]]), icPart("", icE(0.5, 0.3, 0.14, 0.14)), icPart("o", icE(0.5, 0.94, 0.22, 0.04))],
  magic: () => [icPart("a", icRot(icRR(0.04, 0.82, 0.62, 0.12, 0.05), -45, 0.35, 0.88)), icPart("o", icPlus(0.72, 0.3, 0.1).concat(icPlus(0.9, 0.62, 0.06), icPlus(0.42, 0.12, 0.06), icPlus(0.28, 0.44, 0.05)))],
  image: () => [icPart("a", icRR(0.04, 0.12, 0.92, 0.76, 0.06)), icPart("o", icPL(0.08, 0.76, 0.34, 0.46, 0.52, 0.66, 0.66, 0.54, 0.92, 0.8)), icPart("", icE(0.7, 0.32, 0.07, 0.07))],
  clap: () => [icPart("a", icRR(0.06, 0.38, 0.88, 0.56, 0.05)), icPart("a", icRot(icRR(0.06, 0.14, 0.88, 0.18, 0.03), -8, 0.06, 0.32)), icPart("o", icRot(icLn(0.26, 0.38, 0.34, 0.2).concat(icLn(0.46, 0.38, 0.54, 0.2), icLn(0.66, 0.38, 0.74, 0.2)), -8, 0.06, 0.32)), icPart("o", icPL(0.42, 0.56, 0.62, 0.66, 0.42, 0.78, 0.42, 0.56))],
  cut: () => [icPart("a", icE(0.24, 0.78, 0.14, 0.14).concat(icE(0.76, 0.78, 0.14, 0.14))), icPart("o", icLn(0.33, 0.67, 0.78, 0.06).concat(icLn(0.67, 0.67, 0.22, 0.06)))],
  cc: () => [icPart("a", icRR(0.04, 0.16, 0.92, 0.68, 0.1)), icPart("o", icLn(0.2, 0.48, 0.46, 0.48).concat(icLn(0.54, 0.48, 0.8, 0.48), icLn(0.2, 0.66, 0.34, 0.66), icLn(0.42, 0.66, 0.8, 0.66)))],
  flow: () => [icPart("a", icRR(0.02, 0.4, 0.24, 0.2, 0.04)), icPart("a", icRR(0.38, 0.08, 0.24, 0.2, 0.04)), icPart("a", icRR(0.38, 0.72, 0.24, 0.2, 0.04)), icPart("a", icRR(0.74, 0.4, 0.24, 0.2, 0.04)), icPart("o", icPL(0.26, 0.5, 0.32, 0.5, 0.32, 0.18, 0.38, 0.18).concat(icPL(0.32, 0.5, 0.32, 0.82, 0.38, 0.82), icPL(0.62, 0.18, 0.68, 0.18, 0.68, 0.5, 0.74, 0.5), icPL(0.62, 0.82, 0.68, 0.82, 0.68, 0.5)))],
  chart: () => [icPart("o", icPL(0.07, 0.06, 0.07, 0.92, 0.95, 0.92)), icPart("a", icRR(0.2, 0.5, 0.14, 0.42, 0.02)), icPart("a", icRR(0.44, 0.24, 0.14, 0.68, 0.02)), icPart("a", icRR(0.68, 0.62, 0.14, 0.3, 0.02))],
  pie: () => [icPart("a", icSec(0.46, 0.54, 0.4, 20, 290)), icPart("a", icSec(0.54, 0.46, 0.4, 290, 380))],
  rocket: () => [icPart("a", [["M", 0.5, 0.04], ["C", 0.7, 0.2, 0.72, 0.5, 0.66, 0.7], ["L", 0.34, 0.7], ["C", 0.28, 0.5, 0.3, 0.2, 0.5, 0.04], ["Z"]]), icPart("o", icE(0.5, 0.38, 0.09, 0.09)), icPart("a", icPG(0.34, 0.54, 0.16, 0.74, 0.16, 0.88, 0.34, 0.76)), icPart("a", icPG(0.66, 0.54, 0.84, 0.74, 0.84, 0.88, 0.66, 0.76)), icPart("o", [["M", 0.42, 0.78], ["C", 0.42, 0.9, 0.5, 0.98, 0.5, 0.98], ["C", 0.5, 0.98, 0.58, 0.9, 0.58, 0.78]])],
  code: () => [icPart("o", icPL(0.3, 0.26, 0.08, 0.5, 0.3, 0.74).concat(icPL(0.7, 0.26, 0.92, 0.5, 0.7, 0.74), icLn(0.56, 0.2, 0.44, 0.8)))],
  wifi: () => [icPart("o", icArc(0.5, 0.78, 0.2, 0.2, 225, 315).concat(icArc(0.5, 0.78, 0.42, 0.42, 225, 315), icArc(0.5, 0.78, 0.64, 0.64, 225, 315))), icPart("k", icE(0.5, 0.78, 0.05, 0.05))],
  qr: () => { const o = []; [[0.04, 0.04], [0.6, 0.04], [0.04, 0.6]].forEach((q) => { o.push(icPart("a", icRR(q[0], q[1], 0.36, 0.36, 0.04)), icPart("k", icRR(q[0] + 0.12, q[1] + 0.12, 0.12, 0.12, 0.01))); }); [[0.6, 0.6], [0.78, 0.6], [0.6, 0.78], [0.78, 0.78], [0.9, 0.9]].forEach((q) => o.push(icPart("k", icE(q[0] + 0.05, q[1] + 0.05, 0.03, 0.03)))); return o; }
};
IC_GROUPS.push(["AI & công cụ", "AI & tự động hóa", [
  ["ai-bot", "Robot AI", IC_T.bot, "robot ai tro ly tu dong"],
  ["ai-chat", "Chatbot", IC_T.chat, "chatbot tro ly tra loi tin nhan ai"],
  ["ai-chip", "Chip AI", IC_T.chip, "chip ai bo vi xu ly"],
  ["ai-brain", "Bộ não AI", IC_T.brain, "nao brain tri tue nhan tao"],
  ["ai-prompt", "Ô nhập prompt", IC_T.prompt, "prompt lenh nhap cau lenh o chat"],
  ["ai-magic", "Đũa phép (tạo bằng AI)", IC_T.magic, "dua phep ma thuat tao ra ai magic"],
  ["ai-flow", "Quy trình tự động", IC_T.flow, "quy trinh tu dong workflow n8n luong"],
  ["ai-code", "Mã / lập trình", IC_T.code, "code ma lap trinh api"],
  ["ai-rocket", "Tên lửa (tăng tốc)", IC_T.rocket, "ten lua tang toc khoi chay rocket"],
  ["ai-server", "Máy chủ", IC_T.server, "may chu server hosting"],
  ["ai-cloud", "Đám mây lưu trữ", IC_T.cloud, "dam may cloud luu tru"],
  ["ai-net", "Mạng lưới chia sẻ", IC_T.net, "mang luoi chia se network ket noi"],
  ["ai-wifi", "Mạng / Wi-Fi", IC_T.wifi, "wifi mang internet song"],
  ["ai-keyboard", "Bàn phím", IC_T.keyboard, "ban phim keyboard go"]
]]);
IC_GROUPS.push(["AI & công cụ", "Làm nội dung & kênh", [
  ["ai-rec", "Mic thu âm", IC_T.rec, "mic thu am ghi am voice"],
  ["ai-script", "Kịch bản", IC_T.script, "kich ban script van ban"],
  ["ai-story", "Bảng phân cảnh (3 khung)", IC_T.story, "bang phan canh storyboard canh quay"],
  ["ai-timeline", "Timeline cắt ghép", IC_T.timeline, "timeline cat ghep dung phim edit capcut"],
  ["ai-clap", "Bảng clapper (cảnh quay)", IC_T.clap, "clapper canh quay take action dao dien"],
  ["ai-cut", "Cắt (kéo)", IC_T.cut, "cat keo scissors cat ghep"],
  ["ai-cc", "Phụ đề", IC_T.cc, "phu de subtitle caption cc"],
  ["ai-image", "Hình ảnh", IC_T.image, "hinh anh anh photo"],
  ["ai-calendar", "Lịch đăng bài", IC_T.calendar, "lich dang bai calendar ke hoach"],
  ["ai-hash", "Hashtag #", IC_T.hash, "hashtag thang"],
  ["ai-link", "Liên kết (link)", IC_T.link, "link lien ket duong dan"],
  ["ai-qr", "Mã QR", IC_T.qr, "ma qr quet"],
  ["ai-folder", "Thư mục", IC_T.folder, "thu muc folder tai lieu"],
  ["ai-up", "Tải lên", IC_T.up, "tai len upload"],
  ["ai-down", "Tải xuống", IC_T.down, "tai xuong download"],
  ["ai-lens", "Kính lúp", IC_T.lens, "kinh lup tim kiem phan tich"],
  ["ai-lock", "Ổ khóa", IC_T.lock, "o khoa bao mat lock mat khau"],
  ["ai-ok", "Dấu check (hoàn thành)", IC_T.ok, "check hoan thanh dung xong ok tich"],
  ["ai-warn", "Cảnh báo", IC_T.warn, "canh bao luu y warning loi"],
  ["ai-ask", "Câu hỏi", IC_T.ask, "cau hoi hoi dap faq question"],
  ["ai-trophy", "Cúp / giải thưởng", IC_T.trophy, "cup giai thuong chien thang trophy"],
  ["ai-stars", "Đánh giá 5 sao", IC_T.stars, "danh gia 5 sao rating review"],
  ["ai-engage", "Điểm tương tác", IC_T.engage, "tuong tac engagement tim binh luan chia se"],
  ["ai-chart", "Biểu đồ cột", IC_T.chart, "bieu do cot chart so lieu"],
  ["ai-pie", "Biểu đồ tròn", IC_T.pie, "bieu do tron pie ti le"],
  ["ai-inbox", "Nhắn tin (inbox)", IC_T.inbox, "nhan tin inbox messenger chat"],
  ["ai-phone", "Điện thoại hotline", IC_T.phone, "hotline dien thoai goi sdt lien he"],
  ["ai-pin", "Địa điểm", IC_T.pin, "dia diem dia chi ban do pin"]
]]);
/* ---------- NHÃN TÊN NỀN TẢNG (chữ thuần, không logo): chèn ô chữ sửa được ---------- */
[["facebook", "Facebook"], ["fanpage", "Fanpage"], ["tiktok", "TikTok"], ["youtube", "YouTube"], ["zalo", "Zalo"], ["instagram", "Instagram"], ["threads", "Threads"], ["messenger", "Messenger"], ["chatgpt", "ChatGPT"], ["claude", "Claude"], ["antigravity", "Antigravity", "google anti gravity"], ["gemini", "Gemini"], ["flow", "Flow"], ["veo3", "Veo 3", "veo"], ["canva", "Canva"], ["capcut", "CapCut", "cap cut"], ["metaads", "Meta Ads", "quang cao facebook"], ["googleads", "Google Ads", "quang cao google"]].forEach((l) => SH_LABELS.push({ id: "lb-" + l[0], t: l[1], name: l[1], kw: l[2] || "" }));
SH_LABELS.push({ id: "lb-blank", t: "", name: "Nhãn trống", kw: "trong blank ten tu go" });

/* ---------- đăng ký vào thư viện (SH_LIB / SH_BY_ID) ---------- */
function icRegister() {
  IC_GROUPS.forEach((G) => {
    const grp = { g: G[1], t: G[0], items: [] };
    G[2].forEach((it) => {
      let ar = it[4] || 0, parts = typeof it[2] === "function" ? it[2]() : it[2];
      if (ar) parts = parts.map((p) => [p[0], icTf(p[1], (x, y) => [x / ar, y])]); /* tỉ lệ cố định (khung 9:16, 16:9…): tọa độ thiết kế 0..ar × 0..1 */
      else { /* còn lại: tự cắt sát hình → khung chọn ôm khít biểu tượng, tỉ lệ = rộng/cao thật */
        let x0 = 9, y0 = 9, x1 = -9, y1 = -9; parts.forEach((p) => { if (p[0].indexOf("f") < 0) shFlatten(p[1]).forEach((pl) => pl.pts.forEach((q) => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); })); });
        const W = x1 - x0, H = y1 - y0; ar = Math.min(6, Math.max(0.16, W / H)); parts = parts.map((p) => [p[0], icTf(p[1], (x, y) => [(x - x0) / W, (y - y0) / H])]);
      }
      const id = "ic-" + it[0];
      const o = { id, name: it[1], def: [].concat(...parts.filter((p) => p[0].indexOf("f") < 0).map((p) => p[1])), parts, ar, kw: it[3] || "", g: G[1], t: G[0] };
      SH_BY_ID[id] = o; SH_LIST.push(o); grp.items.push([id, it[1]]);
    });
    SH_LIB.push(grp);
  });
}
if (typeof icExtra === "function") icExtra();
icRegister();
/* ===================== Bộ biểu tượng CHỤP ẢNH (p7icf.js) =====================
   Nhân vật (nam · nữ · bé · em bé · gia đình · người mẫu tạo dáng), dụng cụ & bối cảnh studio/ngoài trời, bố cục khung hình.
   Toàn bộ là hình vẽ tự dựng, nhân vật là hình người đơn giản chung — không dựa trên nhân vật hay thương hiệu nào.
   Dùng chung bộ dựng của p7ic.js (icPart, icRR, icE, icPG, icPL, icLn, icArc…). icExtra() được gọi ngay trước icRegister(). */
function icExtra() {
  const P = icPart, put = (parts, x, y, w, h) => parts.map((p) => [p[0], icFitBox(p[1], x, y, w, h)]);
  /* ---------- người ---------- */
  const KIND = { m: { hr: 0.065, sh: 0.13, hh: 0.09, ys: 0.165, yh: 0.52, lw: 0.085 }, f: { hr: 0.06, sh: 0.1, hh: 0.08, ys: 0.16, yh: 0.42, lw: 0.06 }, b: { hr: 0.1, sh: 0.1, hh: 0.08, ys: 0.27, yh: 0.6, lw: 0.075 }, g: { hr: 0.1, sh: 0.09, hh: 0.07, ys: 0.27, yh: 0.52, lw: 0.06 } };
  const POSE = { stand: ["down", "down"], hip: ["down", "hip"], wave: ["down", "up"], cheer: ["cheer", "cheer"], model: ["hip", "head"], fold: ["fold", "fold"], walk: ["down", "down"], sit: ["down", "down"], hands: ["hip", "hip"] };
  function fig(kind, pose, cx, y0, H) {
    const K = KIND[kind], hr = K.hr * H, sh = K.sh * H, hh = K.hh * H, ys = y0 + K.ys * H, yh = y0 + K.yh * H, feet = y0 + H, lw = K.lw * H, hy = y0 + hr, dress = kind === "f" || kind === "g";
    const o = [], head = icE(cx, hy, hr, hr);
    /* tóc */
    if (kind === "f") { const hair = icRR(cx - hr * 1.18, y0 - hr * 0.1, hr * 2.36, hr * 3.5, hr * 1.1); o.push(P("f", hair), P("o", icOcc(hair, head))); }
    else if (kind === "g") { o.push(P("a", icE(cx - hr * 1.2, hy + hr * 0.7, hr * 0.36, hr * 0.36)), P("a", icE(cx + hr * 1.2, hy + hr * 0.7, hr * 0.36, hr * 0.36))); }
    /* thân + chân */
    const legsX = [cx - lw * 0.62, cx + lw * 0.62];
    if (!dress) {
      o.push(P("a", icPG(cx - sh * 0.8, ys, cx + sh * 0.8, ys, cx + sh, ys + 0.03 * H, cx + hh, yh, cx - hh, yh, cx - sh, ys + 0.03 * H)));
      if (pose === "sit") { const fs = yh + 0.3 * H; o.push(P("a", icRR(cx - hh, yh, hh + 0.3 * H, lw, lw * 0.4)), P("a", icRR(cx + 0.3 * H - lw * 0.5, yh, lw, fs - yh, lw * 0.4))); o.push(...stool(cx + 0.06 * H, yh + lw + 0.005 * H, 0.34 * H, fs)); }
      else legsX.forEach((x, i) => { let r = icRR(x - lw / 2, yh - 0.005 * H, lw, feet - yh, lw * 0.4); const ang = pose === "walk" ? (i ? 11 : -11) : pose === "cheer" ? (i ? 7 : -7) : 0; if (ang) r = icRot(r, ang, x, yh); o.push(P("a", r)); });
    } else {
      const yw = ys + (yh - ys) * 0.55, hem = y0 + (kind === "f" ? 0.64 : 0.7) * H, hw = (kind === "f" ? 0.17 : 0.14) * H;
      o.push(P("a", icPG(cx - sh * 0.75, ys, cx + sh * 0.75, ys, cx + sh * 0.85, ys + 0.03 * H, cx + hh * 0.9, yw, cx + hw, hem, cx - hw, hem, cx - hh * 0.9, yw, cx - sh * 0.85, ys + 0.03 * H)));
      if (pose === "sit") { const hm = yh + 0.1 * H, fs = hm + 0.3 * H; o.push(P("o", icLn(cx - hh * 0.5, hm, cx + 0.28 * H, hm).concat(icLn(cx + 0.28 * H, hm, cx + 0.28 * H, fs)))); o.push(...stool(cx + 0.04 * H, hm + 0.012 * H, 0.32 * H, fs)); }
      else legsX.forEach((x, i) => { const d = pose === "walk" ? (i ? 0.05 : -0.05) * H : 0; o.push(P("o", icLn(x, hem, x + d, feet))); });
    }
    o.push(P("", head));
    if (kind === "m" || kind === "b") o.push(P("a", icArc(cx, hy, hr * 1.04, hr * 1.04, 188, 352).concat([["Z"]])));
    if (kind === "g") o.push(P("a", icArc(cx, hy, hr * 1.04, hr * 1.04, 188, 352).concat([["Z"]])));
    /* tay */
    const tl = yh - ys, ARM = {
      down: (s) => [[s * 0.035 * H, tl * 0.5], [s * 0.045 * H, tl + 0.03 * H]],
      hip: (s) => [[s * 0.12 * H, tl * 0.5], [-s * (sh - hh) + s * 0.004 * H, tl * 0.96]],
      up: (s) => [[s * 0.1 * H, 0.0], [s * 0.1 * H, -0.17 * H]],
      cheer: (s) => [[s * 0.1 * H, -0.03 * H], [s * 0.14 * H, -0.17 * H]],
      head: (s) => [[s * 0.1 * H, -0.02 * H], [-s * (sh - 0.01 * H) + s * hr * 1.0, hy + hr * 0.5 - (ys + 0.025 * H)]],
      fold: (s) => [[s * 0.06 * H, tl * 0.5], [-s * (sh - 0.03 * H), tl * 0.42]]
    }, pz = POSE[pose] || POSE.stand;
    [-1, 1].forEach((s, i) => { const st = [cx + s * (sh - 0.01 * H), ys + 0.025 * H], rel = ARM[pz[i]](s); o.push(P("o", icPL(st[0], st[1], st[0] + rel[0][0], st[1] + rel[0][1], st[0] + rel[1][0], st[1] + rel[1][1]))); });
    return o;
  }
  const baby = (cx, y0, H) => [P("a", icE(cx, y0 + 0.64 * H, 0.27 * H, 0.3 * H)), P("", icE(cx, y0 + 0.22 * H, 0.2 * H, 0.2 * H)), P("a", icArc(cx, y0 + 0.22 * H, 0.21 * H, 0.21 * H, 215, 330).concat([["Z"]])), P("o", icLn(cx - 0.26 * H, y0 + 0.56 * H, cx - 0.4 * H, y0 + 0.46 * H).concat(icLn(cx + 0.26 * H, y0 + 0.56 * H, cx + 0.4 * H, y0 + 0.46 * H))), P("a", icE(cx - 0.13 * H, y0 + 0.94 * H, 0.1 * H, 0.06 * H).concat(icE(cx + 0.13 * H, y0 + 0.94 * H, 0.1 * H, 0.06 * H))), P("k", icE(cx - 0.07 * H, y0 + 0.24 * H, 0.012 * H, 0.012 * H).concat(icE(cx + 0.07 * H, y0 + 0.24 * H, 0.012 * H, 0.012 * H)))];
  const stool = (cx, y, w, fy) => { const e = fy == null ? y + w * 0.9 : fy; return [P("a", icRR(cx - w / 2, y, w, w * 0.14, w * 0.07)), P("o", icLn(cx - w * 0.36, y + w * 0.14, cx - w * 0.44, e).concat(icLn(cx + w * 0.36, y + w * 0.14, cx + w * 0.44, e)))]; };
  const person = (kind, pose, H) => () => fig(kind, pose, 0.3, 0.02, H || 0.96);
  const sitPerson = (kind) => () => fig(kind, "sit", 0.3, 0.02, 0.96);

  IC_GROUPS.push(["Người", "Người mẫu · nam & nữ", [
    ["pm-stand", "Nam đứng thẳng", person("m", "stand"), "nam dung nguoi mau dan ong male man model"],
    ["pm-hip", "Nam chống hông", person("m", "hip"), "nam chong hong tao dang pose"],
    ["pm-fold", "Nam khoanh tay", person("m", "fold"), "nam khoanh tay tu tin pose"],
    ["pm-wave", "Nam vẫy tay", person("m", "wave"), "nam vay tay chao hello"],
    ["pm-walk", "Nam đi bộ", person("m", "walk"), "nam di bo buoc chan walking"],
    ["pm-cheer", "Nam giơ tay (vui)", person("m", "cheer"), "nam gio tay vui nhay cheer"],
    ["pm-sit", "Nam ngồi ghế", sitPerson("m"), "nam ngoi ghe ghe dau sit"],
    ["pf-stand", "Nữ đứng thẳng", person("f", "stand"), "nu dung nguoi mau phu nu female woman model"],
    ["pf-hip", "Nữ chống hông", person("f", "hip"), "nu chong hong tao dang pose"],
    ["pf-model", "Nữ tạo dáng tay lên tóc", person("f", "model"), "nu tao dang tay len toc pose thoi trang"],
    ["pf-fold", "Nữ khoanh tay", person("f", "fold"), "nu khoanh tay pose"],
    ["pf-wave", "Nữ vẫy tay", person("f", "wave"), "nu vay tay chao hello"],
    ["pf-walk", "Nữ đi bộ", person("f", "walk"), "nu di bo buoc chan catwalk walking"],
    ["pf-cheer", "Nữ giơ tay (vui)", person("f", "cheer"), "nu gio tay vui cheer"],
    ["pf-sit", "Nữ ngồi ghế", sitPerson("f"), "nu ngoi ghe ghe dau sit"]
  ]]);
  const fam = (list) => () => [].concat(...list.map((a) => fig(a[0], a[1], a[2], a[3], a[4])));
  const mom = (x) => fig("f", "stand", x, 0.02, 0.96), dad = (x) => fig("m", "stand", x, 0.02, 0.98);
  IC_GROUPS.push(["Người", "Gia đình & bé", [
    ["fm-boy", "Bé trai", person("b", "stand", 0.62), "be trai con trai tre em boy child kid"],
    ["fm-girl", "Bé gái", person("g", "stand", 0.62), "be gai con gai tre em girl child kid"],
    ["fm-boy-cheer", "Bé trai giơ tay", person("b", "cheer", 0.62), "be trai gio tay vui nhay"],
    ["fm-girl-wave", "Bé gái vẫy tay", person("g", "wave", 0.62), "be gai vay tay chao"],
    ["fm-baby", "Em bé", () => baby(0.3, 0.02, 0.96), "em be so sinh baby tre so sinh"],
    ["fm-couple", "Cặp đôi (nam + nữ)", fam([["m", "stand", 0.3, 0.02, 0.98], ["f", "stand", 0.72, 0.04, 0.94]]), "cap doi vo chong nam nu couple"],
    ["fm-3", "Gia đình 3 người (bố mẹ + bé)", fam([["m", "stand", 0.28, 0.02, 0.98], ["f", "stand", 0.86, 0.04, 0.94], ["g", "stand", 0.57, 0.42, 0.56]]), "gia dinh 3 nguoi bo me be family"],
    ["fm-4", "Gia đình 4 người", fam([["m", "stand", 0.26, 0.02, 0.98], ["f", "stand", 0.98, 0.04, 0.94], ["b", "stand", 0.52, 0.44, 0.54], ["g", "stand", 0.73, 0.44, 0.54]]), "gia dinh 4 nguoi bo me hai con family"],
    ["fm-mom-kid", "Mẹ và bé", fam([["f", "stand", 0.28, 0.04, 0.94], ["g", "stand", 0.62, 0.4, 0.58]]), "me va be me con mother daughter"],
    ["fm-dad-kid", "Bố và bé", fam([["m", "stand", 0.28, 0.02, 0.98], ["b", "stand", 0.62, 0.42, 0.56]]), "bo va be bo con father son"],
    ["fm-mom-baby", "Mẹ bế bé", () => fig("f", "stand", 0.3, 0.02, 0.96).concat(put(baby(0.5, 0, 1), 0.38, 0.28, 0.3, 0.3)), "me bong be bo em be mother baby"],
    ["fm-friends", "Nhóm 3 người", fam([["m", "stand", 0.28, 0.02, 0.98], ["f", "hip", 0.7, 0.04, 0.94], ["f", "stand", 1.08, 0.06, 0.92]]), "nhom ban 3 nguoi ban be group friends"]
  ]]);

  /* ---------- dụng cụ & đồ vật bối cảnh (khung 0..1) ---------- */
  const G = {
    softbox: () => [P("a", icPG(0.18, 0.05, 0.82, 0.05, 0.94, 0.5, 0.06, 0.5)), P("od", icLn(0.12, 0.28, 0.88, 0.28)), P("o", icLn(0.5, 0.5, 0.5, 0.94).concat(icLn(0.5, 0.94, 0.26, 0.99), icLn(0.5, 0.94, 0.74, 0.99)))],
    umbrella: () => [P("a", [["M", 0.04, 0.5], ["C", 0.04, 0.06, 0.96, 0.06, 0.96, 0.5], ["Z"]]), P("od", icLn(0.5, 0.17, 0.5, 0.5).concat(icLn(0.27, 0.22, 0.27, 0.5), icLn(0.73, 0.22, 0.73, 0.5))), P("o", icLn(0.5, 0.5, 0.5, 0.94).concat(icLn(0.5, 0.94, 0.28, 0.99), icLn(0.5, 0.94, 0.72, 0.99)))],
    reflector: () => [P("a", icE(0.5, 0.4, 0.4, 0.4)), P("o", icE(0.5, 0.4, 0.3, 0.3)), P("o", icLn(0.5, 0.8, 0.5, 0.95).concat(icLn(0.5, 0.95, 0.3, 0.99), icLn(0.5, 0.95, 0.7, 0.99)))],
    flash: () => [P("a", icRR(0.3, 0.42, 0.4, 0.52, 0.04)), P("a", icPG(0.24, 0.1, 0.76, 0.1, 0.7, 0.4, 0.3, 0.4)), P("o", icPL(0.54, 0.46, 0.44, 0.66, 0.56, 0.66, 0.46, 0.86))],
    camtri: () => [P("a", icRR(0.22, 0.06, 0.56, 0.3, 0.05)), P("", icE(0.5, 0.21, 0.1, 0.1)), P("o", icLn(0.5, 0.36, 0.5, 0.64)), P("o", icLn(0.5, 0.64, 0.22, 0.98).concat(icLn(0.5, 0.64, 0.5, 0.98), icLn(0.5, 0.64, 0.78, 0.98)))],
    backdrop: () => [P("o", icLn(0.08, 0.06, 0.08, 0.96).concat(icLn(0.92, 0.06, 0.92, 0.96), icLn(0.08, 0.06, 0.92, 0.06))), P("a", icPG(0.2, 0.1, 0.8, 0.1, 0.8, 0.62, 0.2, 0.62)), P("o", [["M", 0.2, 0.62], ["C", 0.2, 0.8, 0.3, 0.84, 0.42, 0.84], ["L", 0.9, 0.84]])],
    stool: () => stool(0.5, 0.3, 0.8),
    sofa: () => [P("a", icRR(0.12, 0.2, 0.76, 0.32, 0.09)), P("a", icRR(0.04, 0.4, 0.2, 0.34, 0.07)), P("a", icRR(0.76, 0.4, 0.2, 0.34, 0.07)), P("a", icRR(0.16, 0.5, 0.68, 0.24, 0.05)), P("o", icLn(0.14, 0.74, 0.14, 0.86).concat(icLn(0.86, 0.74, 0.86, 0.86)))],
    table: () => [P("a", icE(0.5, 0.3, 0.42, 0.1)), P("o", icLn(0.5, 0.4, 0.5, 0.88).concat(icLn(0.5, 0.88, 0.3, 0.96), icLn(0.5, 0.88, 0.7, 0.96))), P("a", icPG(0.38, 0.08, 0.5, 0.08, 0.48, 0.26, 0.4, 0.26))],
    plant: () => [P("a", icPG(0.3, 0.62, 0.7, 0.62, 0.64, 0.96, 0.36, 0.96)), P("a", icRot(icE(0.36, 0.34, 0.1, 0.24), -28, 0.36, 0.34)), P("a", icRot(icE(0.64, 0.34, 0.1, 0.24), 28, 0.64, 0.34)), P("a", icE(0.5, 0.26, 0.1, 0.24)), P("o", icLn(0.5, 0.5, 0.5, 0.62))],
    vase: () => [P("a", [["M", 0.36, 0.5], ["C", 0.2, 0.58, 0.2, 0.9, 0.36, 0.96], ["L", 0.64, 0.96], ["C", 0.8, 0.9, 0.8, 0.58, 0.64, 0.5], ["Z"]]), P("o", icLn(0.5, 0.5, 0.5, 0.2).concat(icLn(0.44, 0.5, 0.3, 0.3), icLn(0.56, 0.5, 0.7, 0.3))), P("a", icE(0.5, 0.14, 0.09, 0.09).concat(icE(0.28, 0.24, 0.08, 0.08), icE(0.72, 0.24, 0.08, 0.08)))],
    window: () => [P("a", icRR(0.12, 0.06, 0.76, 0.88, 0.02)), P("o", icLn(0.5, 0.06, 0.5, 0.94).concat(icLn(0.12, 0.5, 0.88, 0.5))), P("a", icPG(0.02, 0.02, 0.14, 0.02, 0.1, 0.98, 0.02, 0.98)), P("a", icPG(0.98, 0.02, 0.86, 0.02, 0.9, 0.98, 0.98, 0.98))],
    frame: () => [P("a", icRR(0.1, 0.12, 0.8, 0.76, 0.02)), P("o", icRR(0.18, 0.2, 0.64, 0.6, 0.01)), P("o", icPL(0.2, 0.74, 0.4, 0.5, 0.54, 0.66, 0.64, 0.56, 0.8, 0.74)), P("o", icE(0.68, 0.34, 0.06, 0.06))],
    mirror: () => [P("a", icRR(0.24, 0.04, 0.52, 0.8, 0.26)), P("o", icLn(0.36, 0.2, 0.44, 0.14).concat(icLn(0.34, 0.34, 0.46, 0.24))), P("o", icLn(0.5, 0.84, 0.5, 0.96).concat(icLn(0.34, 0.97, 0.66, 0.97)))],
    chair: () => [P("a", icRR(0.22, 0.04, 0.12, 0.5, 0.04)), P("a", icRR(0.22, 0.46, 0.56, 0.12, 0.04)), P("o", icLn(0.26, 0.58, 0.22, 0.96).concat(icLn(0.74, 0.58, 0.78, 0.96), icLn(0.34, 0.2, 0.34, 0.46)))],
    sun: () => [P("a", icE(0.5, 0.5, 0.2, 0.2)), P("o", [0, 45, 90, 135, 180, 225, 270, 315].map((a) => icLn(0.5 + 0.3 * Math.cos(a * Math.PI / 180), 0.5 + 0.3 * Math.sin(a * Math.PI / 180), 0.5 + 0.44 * Math.cos(a * Math.PI / 180), 0.5 + 0.44 * Math.sin(a * Math.PI / 180))).reduce((a, b) => a.concat(b), []))],
    tree: () => [P("a", icE(0.5, 0.34, 0.34, 0.3)), P("o", icLn(0.5, 0.64, 0.5, 0.97))],
    palm: () => [P("o", [["M", 0.5, 0.96], ["C", 0.54, 0.7, 0.5, 0.5, 0.46, 0.34]]), P("a", icPG(0.46, 0.34, 0.12, 0.26, 0.22, 0.12, 0.44, 0.24)), P("a", icPG(0.46, 0.34, 0.8, 0.22, 0.9, 0.36, 0.52, 0.38)), P("a", icPG(0.46, 0.34, 0.5, 0.08, 0.64, 0.14, 0.52, 0.34))],
    cup: () => [P("a", icPG(0.24, 0.3, 0.7, 0.3, 0.64, 0.86, 0.3, 0.86)), P("o", [["M", 0.7, 0.4], ["C", 0.92, 0.4, 0.92, 0.7, 0.66, 0.7]]), P("o", icLn(0.38, 0.1, 0.38, 0.2).concat(icLn(0.52, 0.06, 0.52, 0.2)))],
    build: (w, h, x, y) => []
  };
  const gear = (k) => () => G[k]();
  IC_GROUPS.push(["Thiết bị & khung", "Dụng cụ & đồ vật chụp ảnh", [
    ["ph-softbox", "Đèn softbox", gear("softbox"), "den softbox den hop anh sang studio"],
    ["ph-umbrella", "Đèn dù", gear("umbrella"), "den du umbrella anh sang studio"],
    ["ph-reflector", "Tấm hắt sáng", gear("reflector"), "tam hat sang reflector phan quang"],
    ["ph-flash", "Đèn flash", gear("flash"), "den flash chop sang speedlight"],
    ["ph-camtri", "Máy ảnh + chân máy", gear("camtri"), "may anh chan may tripod camera"],
    ["ph-backdrop", "Phông nền studio", gear("backdrop"), "phong nen studio giay phong backdrop"],
    ["ph-stool", "Ghế đẩu", gear("stool"), "ghe dau stool ngoi"],
    ["ph-chair", "Ghế tựa", gear("chair"), "ghe tua chair ngoi"],
    ["ph-sofa", "Sofa", gear("sofa"), "sofa ghe dai phong khach"],
    ["ph-table", "Bàn cà phê", gear("table"), "ban ca phe cafe table"],
    ["ph-cup", "Ly cà phê", gear("cup"), "ly ca phe cup tach"],
    ["ph-plant", "Cây xanh chậu", gear("plant"), "cay xanh chau plant trang tri"],
    ["ph-vase", "Bình hoa", gear("vase"), "binh hoa vase hoa"],
    ["ph-window", "Cửa sổ + rèm", gear("window"), "cua so rem anh sang tu nhien window"],
    ["ph-frame", "Khung tranh", gear("frame"), "khung tranh frame treo tuong"],
    ["ph-mirror", "Gương đứng", gear("mirror"), "guong dung mirror"],
    ["ph-sun", "Mặt trời", gear("sun"), "mat troi nang sun anh sang"],
    ["ph-tree", "Cây", gear("tree"), "cay tree ngoai troi"],
    ["ph-palm", "Cây dừa", gear("palm"), "cay dua palm bien"]
  ]]);

  /* ---------- bối cảnh trọn khung (ar 1.5) ---------- */
  const SC_AR = 1.5, W = SC_AR, frameBox = () => [P("", icRR(0.02, 0.02, W - 0.04, 0.96, 0.05))];
  const at = (parts, x, y, w, h) => put(parts, x, y, w, h), floor = (y) => P("o", icLn(0.03, y, W - 0.03, y));
  const SCN = {
    studio: () => frameBox().concat(at(G.backdrop(), 0.4, 0.1, 0.7, 0.78), at(G.softbox(), 0.08, 0.28, 0.26, 0.46), at(G.softbox(), 1.16, 0.28, 0.26, 0.46), [floor(0.9)]),
    studio2: () => frameBox().concat(at(G.backdrop(), 0.34, 0.08, 0.82, 0.8), fig("f", "model", 0.75, 0.2, 0.62), at(G.softbox(), 0.06, 0.28, 0.24, 0.42), at(G.umbrella(), 1.2, 0.28, 0.24, 0.42), [floor(0.9)]),
    outdoor: () => frameBox().concat(at(G.sun(), 1.02, 0.08, 0.3, 0.3), at(G.tree(), 0.1, 0.22, 0.34, 0.6), at(G.tree(), 0.42, 0.34, 0.24, 0.48), [P("o", [["M", 0.03, 0.82], ["C", 0.5, 0.76, 0.9, 0.9, W - 0.03, 0.78]]), P("o", icLn(0.5, 0.82, 0.62, 0.96))], fig("g", "wave", 1.0, 0.5, 0.36)),
    cafe: () => frameBox().concat(at(G.window(), 0.08, 0.1, 0.4, 0.62), at(G.table(), 0.62, 0.46, 0.46, 0.42), at(G.cup(), 0.76, 0.34, 0.14, 0.2), at(G.chair(), 1.1, 0.44, 0.3, 0.44), [floor(0.9)]),
    living: () => frameBox().concat(at(G.window(), 0.1, 0.1, 0.32, 0.5), at(G.frame(), 0.56, 0.1, 0.28, 0.36), at(G.sofa(), 0.5, 0.5, 0.64, 0.4), at(G.plant(), 1.2, 0.46, 0.22, 0.42), [floor(0.9)]),
    street: () => frameBox().concat([P("a", icRR(0.1, 0.18, 0.28, 0.66, 0.01)), P("a", icRR(0.42, 0.34, 0.22, 0.5, 0.01)), P("a", icRR(0.68, 0.12, 0.3, 0.72, 0.01)), P("o", [0.26, 0.38, 0.5].map((y) => icLn(0.16, y, 0.32, y)).reduce((a, b) => a.concat(b), [])), P("o", [0.46, 0.58, 0.7].map((y) => icLn(0.76, y, 0.9, y)).reduce((a, b) => a.concat(b), [])), floor(0.84), P("od", icLn(0.1, 0.92, 1.4, 0.92))], fig("f", "walk", 1.12, 0.38, 0.5)),
    beach: () => frameBox().concat(at(G.sun(), 0.1, 0.08, 0.26, 0.26), at(G.palm(), 1.1, 0.12, 0.3, 0.7), [P("o", [["M", 0.03, 0.62], ["C", 0.24, 0.56, 0.4, 0.68, 0.62, 0.62], ["C", 0.84, 0.56, 1.0, 0.66, W - 0.03, 0.6]]), P("o", [["M", 0.03, 0.74], ["C", 0.24, 0.68, 0.4, 0.8, 0.62, 0.74], ["C", 0.84, 0.68, 1.0, 0.78, W - 0.03, 0.72]])], fig("m", "wave", 0.62, 0.42, 0.5)),
    garden: () => frameBox().concat([floor(0.84)], [0.16, 0.38, 0.62, 0.86, 1.1, 1.32].map((x, i) => at(G.vase(), x, 0.22 + (i % 2) * 0.1, 0.18, 0.5)).reduce((a, b) => a.concat(b), []), fig("f", "model", 0.74, 0.28, 0.6)),
    window: () => frameBox().concat(at(G.window(), 0.1, 0.1, 0.44, 0.7), [P("od", icLn(0.54, 0.2, 0.9, 0.5).concat(icLn(0.54, 0.45, 0.96, 0.8), icLn(0.54, 0.7, 0.9, 0.96)))], fig("f", "stand", 1.12, 0.22, 0.66), [floor(0.9)])
  };
  const sc = (k) => () => SCN[k]();
  IC_GROUPS.push(["Thiết bị & khung", "Bối cảnh chụp ảnh", [
    ["sc-studio", "Studio phông nền + 2 đèn softbox", sc("studio"), "studio phong nen den softbox boi canh chup anh", SC_AR],
    ["sc-studio2", "Studio có người mẫu", sc("studio2"), "studio nguoi mau phong nen den du boi canh chup anh", SC_AR],
    ["sc-outdoor", "Ngoài trời (công viên)", sc("outdoor"), "ngoai troi cong vien cay mat troi boi canh", SC_AR],
    ["sc-cafe", "Quán cà phê", sc("cafe"), "quan ca phe cafe ban ghe cua so boi canh", SC_AR],
    ["sc-living", "Phòng khách", sc("living"), "phong khach sofa cua so cay boi canh noi that", SC_AR],
    ["sc-street", "Đường phố", sc("street"), "duong pho toa nha thanh pho boi canh", SC_AR],
    ["sc-beach", "Bãi biển", sc("beach"), "bai bien song dua mat troi boi canh", SC_AR],
    ["sc-garden", "Vườn hoa", sc("garden"), "vuon hoa binh hoa boi canh", SC_AR],
    ["sc-window", "Ánh sáng cửa sổ", sc("window"), "anh sang cua so tu nhien boi canh", SC_AR]
  ]]);

  /* ---------- sơ đồ ánh sáng nhìn từ trên xuống (ar 1) + bố cục khung hình ---------- */
  const topCam = (x, y, ang) => [P("a", icRR(x - 0.05, y - 0.035, 0.1, 0.07, 0.015)), P("", icE(x, y - 0.08, 0.03, 0.03))].map((p) => [p[0], icRot(p[1], ang, x, y)]);
  const topLight = (x, y, ang) => [P("a", icRR(x - 0.07, y - 0.025, 0.14, 0.05, 0.01))].map((p) => [p[0], icRot(p[1], ang, x, y)]).concat([P("o", icRot(icArrow(x, y + 0.04, x, y + 0.15, 0.025), ang, x, y))]);
  const SUBJ = (x, y) => [P("a", icE(x, y, 0.07, 0.07)), P("k", icE(x, y + 0.05, 0.012, 0.012))];
  const frameOf = (ar) => [P("a", icRR(0.02, 0.02, ar - 0.04, 0.96, 0.04))];
  const COMP = {
    thirdsL: () => frameOf(0.9).concat([P("od", icLn(0.02 + 0.86 / 3, 0.02, 0.02 + 0.86 / 3, 0.98).concat(icLn(0.02 + 1.72 / 3, 0.02, 0.02 + 1.72 / 3, 0.98), icLn(0.02, 0.34, 0.88, 0.34), icLn(0.02, 0.66, 0.88, 0.66)))], fig("m", "stand", 0.02 + 0.86 / 3, 0.12, 0.8)),
    centre: () => frameOf(0.9).concat([P("od", icLn(0.45, 0.02, 0.45, 0.98).concat(icLn(0.02, 0.5, 0.88, 0.5)))], fig("f", "model", 0.45, 0.12, 0.8)),
    lead: () => frameOf(1.4).concat([P("od", icLn(0.02 + 1.36 / 3, 0.02, 0.02 + 1.36 / 3, 0.98).concat(icLn(0.02 + 2.72 / 3, 0.02, 0.02 + 2.72 / 3, 0.98)))], fig("m", "walk", 0.02 + 2.72 / 3, 0.14, 0.78), [P("o", icArrow(0.95 + 0.02, 0.5, 1.28, 0.5, 0.05))]),
    close: () => frameOf(0.8).concat(put(fig("f", "stand", 0.5, 0.0, 1), 0.02, 0.34, 0.76, 1.9).slice(0, 0), [P("a", icE(0.4, 0.42, 0.22, 0.22)), P("o", [["M", 0.1, 0.98], ["C", 0.1, 0.76, 0.26, 0.68, 0.4, 0.68], ["C", 0.54, 0.68, 0.7, 0.76, 0.7, 0.98]])]),
    waist: () => frameOf(0.8).concat([P("a", icE(0.4, 0.28, 0.14, 0.14)), P("a", icPG(0.14, 0.98, 0.14, 0.52, 0.2, 0.46, 0.6, 0.46, 0.66, 0.52, 0.66, 0.98)), P("o", icLn(0.14, 0.58, 0.04, 0.9).concat(icLn(0.66, 0.58, 0.76, 0.9)))]),
    full: () => frameOf(0.8).concat(fig("m", "stand", 0.4, 0.1, 0.8)),
    low: () => [P("a", icPG(0.02, 0.98, 0.5, 0.98, 0.5, 0.88, 0.02, 0.88))].concat(fig("m", "stand", 0.72, 0.06, 0.88).map((p) => p), [P("a", icRR(0.08, 0.76, 0.2, 0.12, 0.03)), P("", icE(0.28, 0.82, 0.045, 0.045)), P("o", icLn(0.3, 0.76, 0.58, 0.4).concat(icLn(0.3, 0.84, 0.58, 0.6)))]),
    eye: () => fig("m", "stand", 0.74, 0.04, 0.92).concat([P("a", icRR(0.08, 0.38, 0.2, 0.12, 0.03)), P("", icE(0.28, 0.44, 0.045, 0.045)), P("o", icLn(0.3, 0.42, 0.58, 0.32).concat(icLn(0.3, 0.46, 0.58, 0.52))), P("o", icLn(0.18, 0.5, 0.18, 0.96).concat(icLn(0.18, 0.96, 0.08, 0.99), icLn(0.18, 0.96, 0.28, 0.99)))]),
    high: () => fig("m", "stand", 0.72, 0.3, 0.68).concat([P("a", icRR(0.08, 0.06, 0.2, 0.12, 0.03)), P("", icE(0.28, 0.12, 0.045, 0.045)), P("o", icLn(0.3, 0.12, 0.58, 0.44).concat(icLn(0.3, 0.2, 0.58, 0.58)))]),
    light3: () => [P("", icRR(0.02, 0.02, 0.96, 0.96, 0.05))].concat(SUBJ(0.5, 0.46), topCam(0.5, 0.88, 180), icFov(0.5, 0.84, -90, 0.3).slice(0, 1).map((p) => ["ad", p[1]]), topLight(0.16, 0.22, -45), topLight(0.84, 0.46, -90), topLight(0.5, 0.1, 180)),
    light2: () => [P("", icRR(0.02, 0.02, 0.96, 0.96, 0.05))].concat(SUBJ(0.5, 0.46), topCam(0.5, 0.88, 180), icFov(0.5, 0.84, -90, 0.3).slice(0, 1).map((p) => ["ad", p[1]]), topLight(0.16, 0.34, -60), topLight(0.84, 0.34, 60))
  };
  const cm = (k) => () => COMP[k]();
  IC_GROUPS.push(["Thiết bị & khung", "Bố cục & góc chụp (minh họa)", [
    ["cp-thirds", "Người đứng đường 1/3", cm("thirdsL"), "bo cuc quy tac 1 3 nguoi dung lech trai", 0.9],
    ["cp-centre", "Người ở trung tâm", cm("centre"), "bo cuc trung tam doi xung nguoi giua khung", 0.9],
    ["cp-lead", "Chừa khoảng trống phía trước", cm("lead"), "bo cuc chua khoang trong huong nhin lead space", 1.4],
    ["cp-close", "Cỡ cảnh: cận mặt", cm("close"), "co canh can mat close up chan dung", 0.8],
    ["cp-waist", "Cỡ cảnh: nửa người", cm("waist"), "co canh nua nguoi medium shot", 0.8],
    ["cp-full", "Cỡ cảnh: toàn thân", cm("full"), "co canh toan than full body", 0.8],
    ["cp-low", "Góc chụp thấp (nhìn lên)", cm("low"), "goc chup thap nhin len low angle", 1],
    ["cp-eye", "Góc chụp ngang tầm mắt", cm("eye"), "goc chup ngang tam mat eye level", 1],
    ["cp-high", "Góc chụp cao (nhìn xuống)", cm("high"), "goc chup cao nhin xuong high angle", 1],
    ["cp-light2", "Sơ đồ 2 đèn (nhìn từ trên)", cm("light2"), "so do anh sang 2 den nhin tu tren top view", 1],
    ["cp-light3", "Sơ đồ 3 đèn (nhìn từ trên)", cm("light3"), "so do anh sang 3 den chinh phu nguoc sang top view", 1]
  ]]);
}
/* ===================== Đối tượng tự do: ảnh dán lên khung + chỉnh sửa hình đã vẽ =====================
   Mô hình: nằm trong doc.strokes (cùng lớp nét vẽ) — ảnh = { id, k:"img", x, y, w, h, img:<id ảnh> }, hình/nét = như cũ.
   S.fo = id của đối tượng đang chọn (khác với S.sel = nhánh và S.selText = ô chữ). Một khung chọn + 8 tay nắm (hoặc 2 đầu mút cho đường thẳng)
   + thanh công cụ nhỏ nổi gần đối tượng. Mọi thay đổi = 1 bước hoàn tác (kéo/thanh trượt được gộp), lưu qua touch().
   Hàm chính: foSelect · foDraw · foAddFiles · foDown/foHandleDown (con trỏ) · foKey (bàn phím) · foSync (từ syncUI) */
const FO_TYPES = { fomove: 1, foresize: 1, fotap: 1, forot: 1, gsmove: 1, gsresize: 1, flnew: 1, flcon: 1 };
/* ---- xoay & kiểu nền (p7i.js) · s.r = góc xoay (độ) quanh tâm khung · s.nf = tắt nền · s.fc = màu nền · s.fa = độ đậm nền 5–100 ---- */
const foRotOK = (s) => { if (!s || !s.k) return false; if (s.k === "img" || s.k === "rect" || s.k === "ell") return true; if (s.k.indexOf("sh-") !== 0) return false; const o = SH_BY_ID[s.k.slice(3)]; return !!(o && Array.isArray(o.def)); };
function foRotC(s) { const b = foBox(s); return [b.x + b.w / 2, b.y + b.h / 2]; }
function foUnrot(s, x, y) { const c = foRotC(s), t = -(s.r || 0) * Math.PI / 180, co = Math.cos(t), si = Math.sin(t), dx = x - c[0], dy = y - c[1]; return [c[0] + dx * co - dy * si, c[1] + dx * si + dy * co]; }
function foRotPt(c, r, x, y) { const t = (r || 0) * Math.PI / 180, co = Math.cos(t), si = Math.sin(t), dx = x - c[0], dy = y - c[1]; return [c[0] + dx * co - dy * si, c[1] + dx * si + dy * co]; }
const foNormDeg = (r) => { r = ((r % 360) + 360) % 360; return r > 180 ? r - 360 : r; };
function foCleanStyle(s) { // làm sạch trường xoay/nền khi nạp tài liệu
  if (!s || typeof s !== "object") return;
  if ("r" in s) { if (typeof s.r === "number" && isFinite(s.r) && foRotOK(s)) { s.r = Math.round(foNormDeg(s.r) * 10) / 10; if (!s.r) delete s.r; } else delete s.r; }
  if ("fc" in s && !(typeof s.fc === "string" && /^#[0-9a-fA-F]{6}$/.test(s.fc))) delete s.fc;
  if ("fa" in s) { if (typeof s.fa === "number" && isFinite(s.fa)) s.fa = Math.round(clamp(s.fa, 5, 100)); else delete s.fa; }
  if ("nf" in s) { if (s.nf) s.nf = 1; else delete s.nf; }
  if ("lk" in s) { if (s.lk && s.k !== "text") s.lk = 1; else delete s.lk; } /* khóa lớp: chỉ nhận giá trị 1 */
}
const foLocked = (s) => !!(s && s.lk);
function foLockToast() { toast("Đối tượng đang khóa — bấm biểu tượng ổ khóa (hoặc Ctrl/⌘+L) để mở khóa"); }
const foHasTint = (s) => { const o = s && s.k && s.k.indexOf("sh-") === 0 ? SH_BY_ID[s.k.slice(3)] : null; return !!(o && o.parts && o.parts.some((p) => p[0].indexOf("a") >= 0)); }; /* biểu tượng có phần tô nhạt sẵn */
const foFillOn = (s) => (foHasTint(s) ? !s.nf : !!s.f);
const FO_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const FO_MIN_IMG = 24, FO_MIN_SHAPE = 4;
ICONS.rotR = "M20 12a8 8 0 1 1-2.6-5.9M20 4v5h-5";
ICONS.rotL = "M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5";
ICONS.foFront = "M12 20V8M7 13l5-5 5 5M5 4h14";
ICONS.foBack = "M12 4v12M7 11l5 5 5-5M5 20h14";
ICONS.lock = "M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3M12 15v2";
ICONS.unlock = "M6 11h12v9H6zM8 11V8a4 4 0 0 1 7.4-2.1M12 15v2";
const fo2 = (v) => Math.round(v * 100) / 100;
const fo1 = (v) => Math.round(v * 10) / 10;

/* ---------- dữ liệu ---------- */
function foValidImg(s) { // kiểm tra + làm sạch một ảnh tự do khi nạp (normalizeDoc)
  const n = (v) => typeof v === "number" && isFinite(v);
  if (!n(s.x) || !n(s.y) || !n(s.w) || !n(s.h) || !(s.w > 0) || !(s.h > 0)) return false;
  if (typeof s.img !== "string" || !FO_ID_RE.test(s.img)) return false;
  s.x = clamp(s.x, -1e6, 1e6); s.y = clamp(s.y, -1e6, 1e6); s.w = clamp(s.w, 1, 1e5); s.h = clamp(s.h, 1, 1e5);
  if (typeof s.id !== "string" || !FO_ID_RE.test(s.id)) s.id = "s" + Math.random().toString(36).slice(2, 10);
  Object.keys(s).forEach((k) => { if (k !== "id" && k !== "k" && k !== "x" && k !== "y" && k !== "w" && k !== "h" && k !== "img" && k !== "r") delete s[k]; });
  return true;
}
function foEachStroke(d, fn) { // mọi nét vẽ của mọi map (sheet) trong doc
  if (Array.isArray(d.strokes)) d.strokes.forEach(fn);
  if (Array.isArray(d.sheets)) d.sheets.forEach((sh) => { if (sh && sh.data && Array.isArray(sh.data.strokes)) sh.data.strokes.forEach(fn); });
}
function eachImgHolder(d, fn) { // mọi đối tượng có trường .img: nhánh + ảnh tự do (mọi map)
  eachNode(d, fn);
  foEachStroke(d, (s) => { if (s && s.k === "img") fn(s); });
}
function foPrune(d) { // gỡ ảnh tự do mất dữ liệu ảnh
  const f = (arr) => arr.filter((s) => !(s && s.k === "img" && !s.img));
  if (Array.isArray(d.strokes)) d.strokes = f(d.strokes);
  if (Array.isArray(d.sheets)) d.sheets.forEach((sh) => { if (sh && sh.data && Array.isArray(sh.data.strokes)) sh.data.strokes = f(sh.data.strokes); });
}
function imgSvg(s) {
  const src = getImg(s.img);
  if (!src) return `<g data-sid="${esc(s.id)}"><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="6" fill="none" stroke="#999" stroke-width="2" stroke-dasharray="8 6"/><path d="M${s.x} ${s.y}L${s.x + s.w} ${s.y + s.h}M${s.x + s.w} ${s.y}L${s.x} ${s.y + s.h}" stroke="#999" stroke-width="1.5" opacity=".5"/></g>`;
  return `<image href="${src}" x="${fo2(s.x)}" y="${fo2(s.y)}" width="${fo2(s.w)}" height="${fo2(s.h)}" preserveAspectRatio="none" data-sid="${esc(s.id)}"/>`;
}

const foGet = (id) => (S.doc && id ? S.doc.strokes.find((s) => s.id === id && s.k !== "text") || null : null);
const foCur = () => (S.fo ? foGet(S.fo) : null);
function foInfo(s) { // khả năng chỉnh sửa theo loại
  if (!s || !s.k) return null;
  if (s.k === "img") return { box: true, prop: true, label: "Ảnh" };
  if (s.k === "vid") return { box: true, prop: true, label: "Video" };
  if (s.k === "pn") return { box: true, label: "Hình quy trình" };
  if (s.k === "pc") return { conn: true, label: "Mũi tên" };
  if (s.k === "pen" || s.k === "hl") return { move: true, label: "Nét vẽ" };
  if (s.k === "line" || s.k === "arrow") return { ends: true, label: "Đường" };
  if (s.k === "rect" || s.k === "ell") return { box: true, closed: true, label: "Hình" };
  if (s.k.indexOf("sh-") === 0) {
    const o = SH_BY_ID[s.k.slice(3)]; if (!o) return null;
    if (!Array.isArray(o.def)) return { ends: true, label: "Đường" };
    return { box: true, closed: true, label: "Hình" };
  }
  return null;
}
function foBoxK(s) { return !!s && (s.k === "img" || s.k === "vid" || s.k === "pn"); }
function foBox(s) {
  if (foBoxK(s)) return { x: s.x, y: s.y, w: s.w, h: s.h };
  if (s.k === "pc") { const b = fcBBox(s); return { x: b[0][0], y: b[0][1], w: b[1][0] - b[0][0], h: b[1][1] - b[0][1] }; }
  let a = 1e9, b = 1e9, c = -1e9, e = -1e9;
  (s.p || []).forEach((p) => { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); e = Math.max(e, p[1]); });
  if (a > c) return { x: 0, y: 0, w: 0, h: 0 };
  if (s.k === "pen" || s.k === "hl") { return { x: a, y: b, w: c - a, h: e - b }; }
  const A = s.p[0], B = s.p[s.p.length - 1]; // hình khung: A→B (không phụ thuộc chiều kéo)
  return { x: Math.min(A[0], B[0]), y: Math.min(A[1], B[1]), w: Math.abs(B[0] - A[0]), h: Math.abs(B[1] - A[1]) };
}
function foHit(s, x, y, r) {
  if (!s || s.k === "text") return false;
  const X = x, Y = y; if (s.r && foRotOK(s)) { const q = foUnrot(s, x, y); x = q[0]; y = q[1]; }
  if (s.k === "pc") return fcHit(s, X, Y, r);
  if (foBoxK(s)) return x >= s.x - 2 / S.view.k && x <= s.x + s.w + 2 / S.view.k && y >= s.y - 2 / S.view.k && y <= s.y + s.h + 2 / S.view.k;
  if (!foInfo(s) || !Array.isArray(s.p) || !s.p.length) return false;
  if (strokeHit(s, X, Y, r)) return true;
  if (s.f && (s.k === "rect" || s.k === "ell")) {
    const b = foBox(s);
    if (s.k === "rect") return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    const rx = b.w / 2 || 1e-6, ry = b.h / 2 || 1e-6, dx = (x - b.x - rx) / rx, dy = (y - b.y - ry) / ry; return dx * dx + dy * dy <= 1;
  }
  return false;
}
function foHitAt(mx, my, ptype) {
  if (!S.doc) return null; const st = S.doc.strokes, r = (ptype === "touch" || ptype === "pen" ? 11 : 6) / S.view.k;
  for (let i = st.length - 1; i >= 0; i--) if (st[i].k !== "pc" && foHit(st[i], mx, my, r)) return st[i];
  for (let i = st.length - 1; i >= 0; i--) if (st[i].k === "pc" && foHit(st[i], mx, my, r)) return st[i]; // mũi tên nối nằm dưới các hình: thử sau cùng
  return null;
}

/* ---------- tay nắm ---------- */
const FO_CURSOR = { ct: "crosshair", cr: "crosshair", cb: "crosshair", cl: "crosshair", nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize", a: "crosshair", b: "crosshair", rot: "grab" };
function foHandles(s) {
  const info = foInfo(s); if (!info || foLocked(s)) return [];
  if (info.ends) { const A = s.p[0], B = s.p[s.p.length - 1]; return [{ id: "a", x: A[0], y: A[1] }, { id: "b", x: B[0], y: B[1] }]; }
  if (!info.box) return [];
  const b = foBox(s), x1 = b.x + b.w, y1 = b.y + b.h, cx = b.x + b.w / 2, cy = b.y + b.h / 2, c = [cx, cy], rot = foRotOK(s);
  const L = [["nw", b.x, b.y], ["ne", x1, b.y], ["se", x1, y1], ["sw", b.x, y1], ["n", cx, b.y], ["e", x1, cy], ["s", cx, y1], ["w", b.x, cy]];
  if (rot) L.push(["rot", cx, b.y - 30 / S.view.k]);
  const out = L.map((a) => { const q = s.r ? foRotPt(c, s.r, a[1], a[2]) : [a[1], a[2]]; return { id: a[0], x: q[0], y: q[1] }; });
  if (s.k === "pn" && !(S.flEd && S.flEd.id === s.id)) flConnHandles(s).forEach((h) => out.push(h)); // bốn nút tròn nối mũi tên (p7fl.js)
  return out;
}
function foHandleAt(s, m, ptype) {
  const k = S.view.k, base = ptype === "touch" || ptype === "pen" ? 20 : 11; let best = null, bd = 1e9;
  const b = foBox(s), small = Math.min(b.w, b.h) * k;
  foHandles(s).forEach((h) => {
    const edge = h.id.length === 1 && h.id !== "a" && h.id !== "b"; const r = edge ? Math.min(base, Math.max(5, small / 3)) : base;
    const d = Math.hypot(m.x - h.x, m.y - h.y) * k; if (d <= r && d < bd) { bd = d; best = h; }
  });
  return best;
}

/* ---------- vẽ khung chọn ---------- */
function foDraw() {
  const g = S.svgFo; if (!g) return;
  const s = foCur(); if (S.fo && !s) S.fo = null;
  if (!s || S.mode !== "select" || S.present || S.olOn || !foInfo(s)) { if (!s) S.fo = null; g.innerHTML = ""; foPlaceBar(); return; }
  if (s.k === "pc") { g.innerHTML = flConnSel(s); foPlaceBar(); return; }
  const k = S.view.k; let c = bgAccent("#2D9CDB"); const sw = 1.6 / k, b = foBox(s), coarse = window.matchMedia("(pointer:coarse)").matches, hs = (coarse ? 13 : 10) / k;
  const lkd = foLocked(s), c0 = c; if (lkd) c = "#B7791F";
  let out = `<rect x="${fo2(b.x)}" y="${fo2(b.y)}" width="${fo2(b.w)}" height="${fo2(b.h)}" fill="none" stroke="${c}" stroke-width="${fo2(sw)}" stroke-dasharray="${fo2(5 / k)} ${fo2(3 / k)}"/>`;
  if (lkd) { const z = 26 / k / 28, bx = b.x + 5 / k, by = b.y + 5 / k; out += `<g transform="translate(${fo2(bx)} ${fo2(by)}) scale(${fo2(z * 1000) / 1000})" pointer-events="none"><circle cx="14" cy="14" r="13" fill="#fff" stroke="${c}" stroke-width="2"/><g transform="translate(2 2)"><path d="${ICONS.lock}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g></g>`; }
  if (s.r && foRotOK(s)) { const cc = foRotC(s); out = `<g transform="rotate(${fo1(s.r)} ${fo2(cc[0])} ${fo2(cc[1])})">${out}</g>`; }
  const HS = foHandles(s), hn = HS.find((h) => h.id === "n"), hr = HS.find((h) => h.id === "rot");
  if (hn && hr) out += `<line x1="${fo2(hn.x)}" y1="${fo2(hn.y)}" x2="${fo2(hr.x)}" y2="${fo2(hr.y)}" stroke="${c}" stroke-width="${fo2(sw)}"/>`;
  HS.forEach((h) => {
    if (h.id === "rot") { const r0 = hs * 0.74; out += `<circle class="mm-foh mm-foh-rot" data-h="rot" cx="${fo2(h.x)}" cy="${fo2(h.y)}" r="${fo2(r0)}" fill="#fff" stroke="${c}" stroke-width="${fo2(sw * 1.5)}"/><path d="M${fo2(h.x + r0 * 0.5)} ${fo2(h.y - r0 * 0.1)}A${fo2(r0 * 0.5)} ${fo2(r0 * 0.5)} 0 1 0 ${fo2(h.x + r0 * 0.05)} ${fo2(h.y + r0 * 0.5)}M${fo2(h.x + r0 * 0.55)} ${fo2(h.y - r0 * 0.5)}L${fo2(h.x + r0 * 0.5)} ${fo2(h.y - r0 * 0.1)}L${fo2(h.x + r0 * 0.1)} ${fo2(h.y - r0 * 0.2)}" fill="none" stroke="${c}" stroke-width="${fo2(sw * 1.3)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`; if (S.gesture && S.gesture.type === "forot" && S.gesture.moved) out += `<text x="${fo2(h.x)}" y="${fo2(h.y - hs * 1.3)}" text-anchor="middle" font-size="${fo2(13 / k)}" font-weight="700" font-family="sans-serif" fill="${c}" stroke="#fff" stroke-width="${fo2(3 / k)}" paint-order="stroke">${Math.round(s.r || 0)}°</text>`; return; }
    if (h.id.length === 2 && h.id[0] === "c") { out += flDrawConnHandle(h, c, k); return; }
    if (h.id === "a" || h.id === "b") out += `<circle class="mm-foh" data-h="${h.id}" cx="${fo2(h.x)}" cy="${fo2(h.y)}" r="${fo2(hs * 0.62)}" fill="#fff" stroke="${c}" stroke-width="${fo2(sw * 1.5)}"/>`;
    else out += `<rect class="mm-foh" data-h="${h.id}" x="${fo2(h.x - hs / 2)}" y="${fo2(h.y - hs / 2)}" width="${fo2(hs)}" height="${fo2(hs)}" rx="${fo2(2 / k)}" fill="#fff" stroke="${c}" stroke-width="${fo2(sw * 1.5)}"/>`;
  });
  g.innerHTML = out; foPlaceBar();
}
function foView() { if (S.fo) foDraw(); if (S.fos) gsDraw(); }

/* ---------- chọn ---------- */
function foSelect(id) {
  id = id || null; S.foU = null; if (id && S.fos) gsClear();
  if (id === S.fo) { foDraw(); return; }
  if (id) {
    if (S.tedit) stopTextEdit(true); if (S.editing) stopEdit(true);
    if (S.sel || S.msel || S.selText || S.rsel) { S.fo = null; clearSelection(); }
  }
  S.fo = id; foDraw(); syncUI();
}
function foSync() { // gọi từ syncUI
  if (S.fo && (S.mode !== "select" || S.present || S.olOn)) S.fo = null;
  if (S.fos && (S.mode !== "select" || S.present || S.olOn)) S.fos = null;
  foDraw(); gsDraw(); if (typeof vdPlace === "function") vdPlace();
}

/* ---------- cập nhật hình trên màn hình trong lúc kéo (không dựng lại các ảnh khác) ---------- */
function foRotRepaint(s) { // đang xoay: chỉ đổi thuộc tính transform (nhanh)
  const els = S.svgStrokes ? S.svgStrokes.querySelectorAll(`[data-sid="${CSS.escape(s.id)}"]`) : []; const c = foRotC(s);
  if (s.r && els.length && els[0].tagName.toLowerCase() === "g") { els[0].setAttribute("transform", `rotate(${fo1(s.r)} ${fo2(c[0])} ${fo2(c[1])})`); return; }
  foRepaint(s);
}
function foRepaint(s) {
  if (!S.svgStrokes) return; if (s.k === "vid" && typeof vdPlace === "function") vdPlace(); const sel = `[data-sid="${CSS.escape(s.id)}"]`; const els = S.svgStrokes.querySelectorAll(sel);
  if (s.k === "img" && els.length === 1 && els[0].tagName.toLowerCase() === "image") { const e = els[0]; e.setAttribute("x", fo2(s.x)); e.setAttribute("y", fo2(s.y)); e.setAttribute("width", fo2(s.w)); e.setAttribute("height", fo2(s.h)); return; }
  if (els.length) { els[0].insertAdjacentHTML("beforebegin", strokeSvg(s)); els.forEach((e) => e.remove()); } else S.svgStrokes.innerHTML = strokesSvg();
  if (s.k === "pn") flRepaintConns(s.id); // mũi tên gắn với hình tự bám theo
}

/* ---------- thao tác con trỏ ---------- */
function foHandleDown(e) { // bấm vào tay nắm của đối tượng đang chọn (ưu tiên cao hơn nhánh)
  const s = foCur(); if (!s || S.mode !== "select" || S.present) return false;
  const m = toMap(e.clientX, e.clientY), h = foHandleAt(s, m, e.pointerType); if (!h) return false;
  e.preventDefault(); S.cv.focus({ preventScroll: true });
  if (h.id.length === 2 && h.id[0] === "c") { flConStart(e, s, h.id[1]); return true; } // nút tròn nối mũi tên (p7fl.js)
  if (h.id === "rot") { const c = foRotC(s); S.gesture = { type: "forot", pid: e.pointerId, id: s.id, c, a0: Math.atan2(m.y - c[1], m.x - c[0]), r0: s.r || 0, sx: e.clientX, sy: e.clientY, moved: false }; try { S.svg.setPointerCapture(e.pointerId); } catch (x) {} return true; }
  S.gesture = { type: "foresize", pid: e.pointerId, id: s.id, h: h.id, b0: foBox(s), rc: foRotC(s), r0: s.r || 0, p0: Array.isArray(s.p) ? JSON.parse(JSON.stringify(s.p)) : null, off: { x: m.x - h.x, y: m.y - h.y }, sx: e.clientX, sy: e.clientY, moved: false };
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {}
  return true;
}
function foDown(e) { // bấm vào thân đối tượng
  if (!S.doc || S.present || S.mode !== "select") return false;
  const m = toMap(e.clientX, e.clientY), hit = foHitAt(m.x, m.y, e.pointerType); if (!hit) return false;
  e.preventDefault(); S.cv.focus({ preventScroll: true });
  const touch = e.pointerType === "touch" || e.pointerType === "pen";
  if (hit.k === "pc") { if (S.fo !== hit.id) foSelect(hit.id); return true; } // mũi tên nối: chỉ chọn (đường đi tự tính theo hai hình)
  if (foLocked(hit)) { // đối tượng đã khóa: bấm = chọn (để mở khóa), kéo = bôi chọn vùng / cuộn bản đồ — không bao giờ bị di chuyển
    if (touch) { S.gesture = { type: "fotap", pid: e.pointerId, id: hit.id, sx: e.clientX, sy: e.clientY, vx: S.view.x, vy: S.view.y, moved: false }; try { S.svg.setPointerCapture(e.pointerId); } catch (x) {} return true; }
    xmMarqueeStart(e); if (S.gesture) S.gesture.lockPick = hit.id; return true;
  }
  if (touch && S.fo !== hit.id) { // cảm ứng: chạm để chọn, kéo = cuộn bản đồ (kéo để di chuyển sau khi đã chọn)
    S.gesture = { type: "fotap", pid: e.pointerId, id: hit.id, sx: e.clientX, sy: e.clientY, vx: S.view.x, vy: S.view.y, moved: false };
  } else {
    if (S.fo !== hit.id) foSelect(hit.id);
    S.gesture = { type: "fomove", pid: e.pointerId, id: hit.id, sx: e.clientX, sy: e.clientY, o: foBoxK(hit) ? { x: hit.x, y: hit.y } : { p: JSON.parse(JSON.stringify(hit.p)) }, moved: false, th: touch ? 6 : 3 };
  }
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {}
  return true;
}
function foDrawDown(e) { // chế độ vẽ: bấm đúp lên một hình → chọn để chỉnh sửa
  if (!S.doc || S.tool === "text" || S.tool === "eraser") return false;
  const L = S.foLast, now = Date.now(), st = S.doc.strokes;
  if (L && now - L.t < 450 && Math.hypot(e.clientX - L.x, e.clientY - L.y) < 16) { // gỡ chấm mà cú bấm đầu của bút để lại
    const last = st[st.length - 1];
    if (st.length === L.n + 1 && last && (last.k === "pen" || last.k === "hl") && last.p.length <= 2) { const b = foBox(last); if (b.w < 8 && b.h < 8) { st.pop(); if (S.undo.length) S.undo.pop(); S.svgStrokes.innerHTML = strokesSvg(); } }
    else if (st.length === L.n + 1 && last && last.k === S.tool && last.k.indexOf("sh-") === 0 && last.id !== L.id) { st.pop(); if (S.undo.length) S.undo.pop(); S.svgStrokes.innerHTML = strokesSvg(); } // chạm 1 lần với công cụ hình/biểu tượng thư viện = đặt hình mặc định: gỡ ra để bấm đúp chọn đúng hình cũ
  }
  const m = toMap(e.clientX, e.clientY), hit = foHitAt(m.x, m.y, e.pointerType);
  if (L && hit && L.id === hit.id && now - L.t < 450 && Math.hypot(e.clientX - L.x, e.clientY - L.y) < 16) {
    S.foLast = null; e.preventDefault(); setMode("select"); foSelect(hit.id); return true;
  }
  S.foLast = hit ? { t: now, x: e.clientX, y: e.clientY, id: hit.id, n: st.length } : null;
  return false;
}
function foBoxResize(b0, hid, mx, my, prop, minD) {
  const hW = hid.indexOf("w") >= 0, hE = hid.indexOf("e") >= 0, hN = hid.indexOf("n") >= 0, hS = hid.indexOf("s") >= 0;
  const L = b0.x, R = b0.x + b0.w, T = b0.y, B = b0.y + b0.h, cx = L + b0.w / 2, cy = T + b0.h / 2;
  if (!prop || b0.w < 1 || b0.h < 1) {
    let x0 = L, x1 = R, y0 = T, y1 = B;
    if (hW) x0 = mx; if (hE) x1 = mx; if (hN) y0 = my; if (hS) y1 = my;
    return { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.max(Math.abs(x1 - x0), minD), h: Math.max(Math.abs(y1 - y0), minD) };
  }
  const ax = hW ? R : hE ? L : cx, ay = hN ? B : hS ? T : cy; let s;
  if ((hW || hE) && (hN || hS)) { const vx = (hW ? L : R) - ax, vy = (hN ? T : B) - ay; s = ((mx - ax) * vx + (my - ay) * vy) / (vx * vx + vy * vy); }
  else if (hW || hE) s = (mx - ax) / ((hW ? L : R) - ax);
  else s = (my - ay) / ((hN ? T : B) - ay);
  s = Math.max(isFinite(s) ? s : 0, minD / b0.w, minD / b0.h);
  const nw = b0.w * s, nh = b0.h * s;
  const x = (hW || hE) ? (hW ? ax - nw : ax) : cx - nw / 2, y = (hN || hS) ? (hN ? ay - nh : ay) : cy - nh / 2;
  return { x, y, w: nw, h: nh };
}
function foResizeTo(s, g, m, shift) {
  let mx = m.x - g.off.x, my = m.y - g.off.y; const th = (g.r0 || 0) * Math.PI / 180, isBox = g.h !== "a" && g.h !== "b";
  if (th && isBox && g.rc) { const dx = mx - g.rc[0], dy = my - g.rc[1], co = Math.cos(-th), si = Math.sin(-th); mx = g.rc[0] + dx * co - dy * si; my = g.rc[1] + dx * si + dy * co; } /* kéo tay nắm khi đang xoay: tính trong hệ tọa độ của khung chưa xoay */
  const back = (nb) => { if (!(th && isBox && g.rc)) return nb; const nx = nb.x + nb.w / 2 - g.rc[0], ny = nb.y + nb.h / 2 - g.rc[1], co = Math.cos(th), si = Math.sin(th), wx = g.rc[0] + nx * co - ny * si, wy = g.rc[1] + nx * si + ny * co; return { x: wx - nb.w / 2, y: wy - nb.h / 2, w: nb.w, h: nb.h }; }; /* giữ nguyên góc đối diện */
  if (g.h === "a" || g.h === "b") { // đầu mút của đường thẳng
    const P = g.p0, a0 = P[0], b0 = P[P.length - 1]; let pt = [mx, my]; const o = g.h === "a" ? b0 : a0;
    if (shift) { const dx = mx - o[0], dy = my - o[1], l = Math.hypot(dx, dy), an = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4); pt = [o[0] + l * Math.cos(an), o[1] + l * Math.sin(an)]; }
    pt = [fo1(pt[0]), fo1(pt[1])]; s.p = g.h === "a" ? [pt, [b0[0], b0[1]]] : [[a0[0], a0[1]], pt]; return;
  }
  if (foBoxK(s)) {
    const nb = back(foBoxResize(g.b0, g.h, mx, my, s.k === "pn" ? !!shift : s.k === "vid" ? (vdFree(s) ? !!shift : true) : true, FO_MIN_IMG)); s.x = fo2(nb.x); s.y = fo2(nb.y); s.w = fo2(nb.w); s.h = fo2(nb.h); return;
  }
  const nb = back(foBoxResize(g.b0, g.h, mx, my, !!shift, FO_MIN_SHAPE));
  s.p = [[fo1(nb.x), fo1(nb.y)], [fo1(nb.x + nb.w), fo1(nb.y + nb.h)]];
}
function foMove(e, g) { // gọi từ onMove
  if (g.type === "flnew") return flNewMove(e, g);
  if (g.type === "flcon") return flConMove(e, g);
  if (g.type === "gsmove" || g.type === "gsresize") return gsMove(e, g);
  if (g.type === "fotap") {
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (!g.moved && Math.hypot(dx, dy) < 6) return;
    g.moved = true; S.view.x = g.vx + dx; S.view.y = g.vy + dy; applyView(); return;
  }
  const s = foGet(g.id); if (!s) return;
  if (g.type === "forot") {
    const m = toMap(e.clientX, e.clientY); if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 3) return; g.moved = true; pushUndo(); }
    let r = g.r0 + (Math.atan2(m.y - g.c[1], m.x - g.c[0]) - g.a0) * 180 / Math.PI; r = foNormDeg(r);
    const sn = Math.round(r / 15) * 15; if (e.shiftKey || Math.abs(r - sn) < 3) r = sn; r = Math.round(r);
    if (r) s.r = r; else delete s.r;
    foRotRepaint(s); foDraw(); return;
  }
  if (g.type === "fomove") {
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (!g.moved) { if (Math.hypot(dx, dy) < g.th) return; g.moved = true; pushUndo(); }
    const ux = dx / S.view.k, uy = dy / S.view.k;
    if (foBoxK(s)) { s.x = fo2(g.o.x + ux); s.y = fo2(g.o.y + uy); } else s.p = g.o.p.map((p) => [fo1(p[0] + ux), fo1(p[1] + uy)]);
  } else if (g.type === "foresize") {
    const m = toMap(e.clientX, e.clientY); if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 2) return; g.moved = true; pushUndo(); }
    foResizeTo(s, g, m, e.shiftKey);
  }
  foRepaint(s); foDraw();
}
function foEnd(e, g, cancelled) { // gọi từ onUp / onCancel / startPinch
  if (g.type === "flnew") return flNewEnd(e, g, cancelled);
  if (g.type === "flcon") return flConEnd(e, g, cancelled);
  if (g.type === "gsmove" || g.type === "gsresize") return gsEnd(e, g, cancelled);
  if (g.type === "fotap") {
    if (g.moved) touchView(); else if (!cancelled) { foSelect(g.id); if (typeof vdTapPlay === "function") vdTapPlay(g.id); flTap(g.id); }
    S.cv.classList.remove("mm-panning"); return;
  }
  if (g.moved) { relayout(); S.fmtKey = null; touch(); syncUI(); foDraw(); }
  else if (g.type === "fomove" && !cancelled) { if (typeof vdTapPlay === "function") vdTapPlay(g.id); flTap(g.id); } // bấm vào ảnh bìa video = phát · bấm đúp hình quy trình = sửa chữ
}
function foHover(e) {
  if (S.gesture || e.pointerType !== "mouse" || !S.doc) return;
  let cur = "";
  if (S.mode === "select" && !S.present && !S.linkMode) {
    const m = toMap(e.clientX, e.clientY), s = foCur(); const h = s && foHandleAt(s, m, "mouse");
    if (h) cur = FO_CURSOR[h.id]; else if (!(e.target.closest && e.target.closest("[data-id]"))) { const hh = foHitAt(m.x, m.y, "mouse"); if (hh) cur = foLocked(hh) ? "default" : "move"; }
  }
  if (S.svg.style.cursor !== cur) S.svg.style.cursor = cur;
}

/* ---------- bàn phím ---------- */
function foDelete() {
  const s = foCur(); if (!s) return; if (foLocked(s)) return foLockToast(); pushUndo(); S.doc.strokes = flPrune(S.doc.strokes.filter((x) => x !== s)); S.fo = null;
  refresh(); touch(); syncUI(); foDraw();
}
function foKey(e) {
  const k = e.key;
  if (k === "Delete" || k === "Backspace") { e.preventDefault(); foDelete(); return true; }
  if (k === "Escape") { e.preventDefault(); foSelect(null); return true; }
  if (k.indexOf("Arrow") === 0) {
    const s = foCur(); if (!s) return false; e.preventDefault(); if (s.k === "pc") return true; if (foLocked(s)) { foLockToast(); return true; } const d = e.shiftKey ? 10 : 1;
    const dx = k === "ArrowLeft" ? -d : k === "ArrowRight" ? d : 0, dy = k === "ArrowUp" ? -d : k === "ArrowDown" ? d : 0;
    coalescedUndo("fonudge");
    if (foBoxK(s)) { s.x = fo2(s.x + dx); s.y = fo2(s.y + dy); } else s.p = s.p.map((p) => [fo1(p[0] + dx), fo1(p[1] + dy)]);
    foRepaint(s); relayout(); touch(); foDraw(); return true;
  }
  return false;
}

/* ---------- thêm ảnh tự do ---------- */
async function foAddFile(file, at) {
  if (!S.doc) return null;
  if (!file || !/^image\//.test(file.type)) { toast("Hãy chọn một tệp hình ảnh", "error"); return null; }
  const docId = S.doc.id;
  try {
    const r = await window.TisaUI.compressImage(file, 1600, 190000); // giữ nền trong suốt của PNG/WebP (logo)
    if (r.dataUrl.length > 195000) { toast("Hình quá nặng, hãy chọn hình nhỏ hơn", "error"); return null; }
    if (!S.doc || S.doc.id !== docId) return null;
    const id = uid("i"); S.imgs[id] = r.dataUrl; window.TisaStore.set("mmimg_" + id, { dataUrl: r.dataUrl });
    const k = S.view.k, W = S.cv.clientWidth || 800, H = S.cv.clientHeight || 600; const ratio = (r.height || 1) / (r.width || 1);
    let w = Math.min(320, (0.6 * W) / k), h = w * ratio; const hmax = (0.7 * H) / k; if (h > hmax) { h = hmax; w = h / ratio; }
    let cx, cy; if (at) { cx = at.x; cy = at.y; } else { const rc = cvRect(), c = toMap(rc.left + W / 2, rc.top + H / 2); cx = c.x; cy = c.y; }
    let x = cx - w / 2, y = cy - h / 2;
    for (let i = 0; i < 12; i++) { if (S.doc.strokes.some((o) => o.k === "img" && Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2)) { x += 28; y += 28; } else break; } // không chồng khít lên ảnh trước
    if (S.mode !== "select") setMode("select");
    stopEdit(true); stopTextEdit(true);
    const o = { id: uid("s"), k: "img", x: fo2(x), y: fo2(y), w: fo2(w), h: fo2(h), img: id };
    pushUndo(); S.doc.strokes.push(o); refresh(); touch(); foSelect(o.id);
    toast("Đã thêm ảnh vào khung", "ok");
    return o.id;
  } catch (e) { toast(e.message || "Không thêm được hình", "error"); return null; }
}
async function foAddFiles(files, at) {
  files = Array.from(files || []).filter((f) => f && /^image\//.test(f.type));
  for (let i = 0; i < files.length; i++) await foAddFile(files[i], at ? { x: at.x + i * 28, y: at.y + i * 28 } : null);
}

/* ---------- thanh công cụ nhỏ nổi gần đối tượng ---------- */
const FO_FILL_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="3" fill="currentColor" fill-opacity=".28"/></svg>';
function foBarHtml() {
  const sw = PEN_COLORS.map((c) => `<button type="button" class="mm-fob-sw" data-fob="col" data-v="${c}" aria-pressed="false" title="Màu ${c}" aria-label="Màu ${c}"><i style="background:${c}"></i></button>`).join("");
  const b = (a, ic, lab, extra) => `<button type="button" class="mm-fob-b${extra || ""}" data-fob="${a}" title="${lab}" aria-label="${lab}">${ico(ic)}</button>`;
  return `<div class="mm-fob-r" data-fobr="col">${sw}<label class="mm-fob-sw mm-fob-cu" title="Chọn màu khác" aria-label="Chọn màu khác"><i></i><input type="color" class="mm-fob-cc" value="#17150f" aria-label="Chọn màu tùy ý"></label></div>
<div class="mm-fob-r mm-fob-wr" data-fobr="w"><span class="mm-fob-wl">Nét</span><input type="range" class="mm-fob-w" min="1" max="16" step="1" value="3" aria-label="Độ dày nét"><output class="mm-fob-wv"></output></div>
<div class="mm-fob-r mm-fob-fr" data-fobr="fc"><span class="mm-fob-wl">Màu nền</span><button type="button" class="mm-fob-sw mm-fob-same" data-fob="fcol" data-v="" aria-pressed="false" title="Nền cùng màu với nét" aria-label="Nền cùng màu nét"><i></i></button>${PEN_COLORS.map((c) => `<button type="button" class="mm-fob-sw" data-fob="fcol" data-v="${c}" aria-pressed="false" title="Màu nền ${c}" aria-label="Màu nền ${c}"><i style="background:${c}"></i></button>`).join("")}<label class="mm-fob-sw mm-fob-cu mm-fob-fcu" title="Chọn màu nền khác" aria-label="Chọn màu nền khác"><i></i><input type="color" class="mm-fob-fcc" value="#e8d9a8" aria-label="Chọn màu nền tùy ý"></label><span class="mm-fob-wl">Đậm</span><input type="range" class="mm-fob-fa" min="5" max="100" step="5" value="20" aria-label="Độ đậm của nền"><output class="mm-fob-fav"></output></div>
<div class="mm-fob-r" data-fobr="act"><button type="button" class="mm-fob-b mm-fob-lk" data-fob="lock" title="Khóa lớp: không bị kéo / đổi cỡ / xóa nhầm (Ctrl+L)" aria-label="Khóa lớp">${ico("lock")}</button><button type="button" class="mm-fob-b mm-fob-ulk" data-fob="unlock" title="Mở khóa (Ctrl+L)" aria-label="Mở khóa" hidden>${ico("unlock")}<span>Mở khóa</span></button><button type="button" class="mm-fob-b mm-fob-ratio" data-fob="ratio" aria-pressed="true" title="Khóa tỉ lệ khung video" aria-label="Khóa tỉ lệ khung video" hidden><span class="mm-fob-ri">🔒</span><span>Khóa tỉ lệ</span></button><button type="button" class="mm-fob-b mm-fob-fill" data-fob="fill" aria-pressed="false" title="Tô nền nhạt cho hình" aria-label="Tô nền">${FO_FILL_ICO}<span>Tô nền</span></button><button type="button" class="mm-fob-b mm-fob-rot" data-fob="rotl" title="Xoay trái 90°" aria-label="Xoay trái 90°">${ico("rotL")}</button><button type="button" class="mm-fob-b mm-fob-rot" data-fob="rotr" title="Xoay phải 90°" aria-label="Xoay phải 90°">${ico("rotR")}</button><button type="button" class="mm-fob-b mm-fob-ang" data-fob="rot0" title="Đặt lại góc xoay về 0°" aria-label="Đặt lại góc xoay" hidden></button>${b("dup", "copy", "Nhân đôi")}${b("front", "foFront", "Đưa lên trên")}${b("back", "foBack", "Đưa xuống dưới")}${b("del", "trash", "Xóa (Delete)", " mm-fob-del")}</div>`;
}
function foBarSync(s) {
  const bar = S.foBar; if (!bar) return; const info = foInfo(s) || {};
  const row = (n) => bar.querySelector(`[data-fobr="${n}"]`);
  const lk = foLocked(s); bar.classList.toggle("mm-fob-locked", lk);
  bar.querySelector(".mm-fob-lk").hidden = lk; bar.querySelector(".mm-fob-ulk").hidden = !lk; bar.querySelector(".mm-fob-del").hidden = lk;
  row("col").hidden = lk || (!!info.box && foBoxK(s)) || !!info.conn; row("w").hidden = lk || foBoxK(s) || !!info.conn;
  const dupb = bar.querySelector('[data-fob="dup"]'); if (dupb) dupb.hidden = !!info.conn;
  bar.querySelector(".mm-fob-fill").hidden = lk || !info.closed;
  const rt = bar.querySelector(".mm-fob-ratio"); if (rt) { const isV = s.k === "vid" && typeof vdFree === "function", on = isV && !vdFree(s); rt.hidden = lk || !isV; rt.setAttribute("aria-pressed", String(on)); rt.querySelector(".mm-fob-ri").textContent = on ? "🔒" : "🔓"; rt.title = on ? "Đang khóa tỉ lệ: chỉ phóng to / thu nhỏ. Bấm để tắt" : "Đang tắt khóa tỉ lệ: kéo khung tự do. Bấm để bật"; }
  const rotOK = foRotOK(s) && !lk; bar.querySelectorAll(".mm-fob-rot").forEach((b) => { b.hidden = !rotOK; });
  const ang = bar.querySelector(".mm-fob-ang"); ang.hidden = !(rotOK && s.r); ang.textContent = s.r ? Math.round(s.r) + "°" : "";
  const fOn = !lk && !!info.closed && foFillOn(s); row("fc").hidden = !fOn;
  if (fOn) {
    const fc = String(s.fc || "").toLowerCase();
    bar.querySelectorAll('[data-fob="fcol"]').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v.toLowerCase() === fc)));
    const fcc = bar.querySelector(".mm-fob-fcc"); if (/^#[0-9a-f]{6}$/.test(fc) && fcc.value !== fc) fcc.value = fc;
    bar.querySelector(".mm-fob-fcu").classList.toggle("mm-fob-on", /^#[0-9a-f]{6}$/.test(fc) && !PEN_COLORS.some((x) => x.toLowerCase() === fc));
    const fa = bar.querySelector(".mm-fob-fa"), av = s.fa || 20; if (document.activeElement !== fa || +fa.value !== av) fa.value = av; bar.querySelector(".mm-fob-fav").textContent = av + "%";
    bar.querySelector(".mm-fob-same i").style.background = s.c || "#17150f";
  }
  const c = String(s.c || "").toLowerCase();
  bar.querySelectorAll('[data-fob="col"]').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v.toLowerCase() === c)));
  const cc = bar.querySelector(".mm-fob-cc"); if (/^#[0-9a-f]{6}$/.test(c) && cc.value !== c) cc.value = c;
  bar.querySelector(".mm-fob-cu").classList.toggle("mm-fob-on", /^#[0-9a-f]{6}$/.test(c) && !PEN_COLORS.some((x) => x.toLowerCase() === c));
  const w = bar.querySelector(".mm-fob-w"); if (document.activeElement !== w || +w.value !== s.w) w.value = clamp(s.w || 3, 1, 16); bar.querySelector(".mm-fob-wv").textContent = s.w || 3;
  bar.querySelector(".mm-fob-fill").setAttribute("aria-pressed", String(foFillOn(s)));
  bar.setAttribute("aria-label", "Chỉnh sửa " + (info.label || "đối tượng").toLowerCase());
}
function foPlaceBar() {
  const bar = S.foBar; if (!bar) return; const s = foCur();
  if (!s || S.mode !== "select" || S.present || S.olOn || !foInfo(s)) { bar.hidden = true; return; }
  if (s.k === "pn" || s.k === "pc") { bar.hidden = true; return; } // Quy trình có thanh định dạng riêng (p7fl.js) — không hiện thêm thanh nổi
  foBarSync(s); bar.hidden = false;
  const k = S.view.k, b = foBox(s), pad = (foBoxK(s) ? 0 : (s.w || 3) / 2 * k);
  let bx0 = b.x, by0 = b.y, bx1 = b.x + b.w, by1 = b.y + b.h;
  if (s.r && foRotOK(s)) { const c = foRotC(s); bx0 = by0 = 1e9; bx1 = by1 = -1e9; [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]].forEach((p) => { const q = foRotPt(c, s.r, p[0], p[1]); bx0 = Math.min(bx0, q[0]); by0 = Math.min(by0, q[1]); bx1 = Math.max(bx1, q[0]); by1 = Math.max(by1, q[1]); }); }
  const vbar = s.k === "vid" && S.vplay && S.vplay.has(s.id) && S.view.y + b.y * k >= 34 ? 36 : 0; // video đang phát có thanh riêng phía trên → thanh chỉnh sửa lên cao hơn, không chồng
  const x0 = S.view.x + bx0 * k - pad, x1 = S.view.x + bx1 * k + pad, y0 = S.view.y + by0 * k - pad - (foRotOK(s) ? 22 : 0) - vbar, y1 = S.view.y + by1 * k + pad;
  const W = S.cv.clientWidth, H = S.cv.clientHeight, bw = bar.offsetWidth, bh = bar.offsetHeight;
  const foc = document.documentElement.getAttribute("data-focus") === "1"; // chế độ Tập trung: không còn thanh trên/dưới → bớt chừa chỗ
  let topMin = foc ? 12 : 62; const botMax = H - bh - (foc ? 12 : isPhone() ? 64 : 62);
  if (S.flBar && !S.flBar.hidden) topMin = Math.max(topMin, S.flBar.offsetTop + S.flBar.offsetHeight + 6); // thanh định dạng Quy trình nằm trên cùng → thanh nổi không chồng lên
  let left = (x0 + x1) / 2 - bw / 2; left = clamp(left, 8, Math.max(8, W - bw - 8));
  let top = y0 - bh - 18; if (top < topMin) top = y1 + 18;
  if (top > botMax) top = Math.min(y0 - bh - 18, botMax); // dưới không đủ chỗ → thử lại phía trên
  top = clamp(top, topMin, Math.max(topMin, botMax));
  bar.style.left = Math.round(left) + "px"; bar.style.top = Math.round(top) + "px";
}
function foUndoOnce(key) { // một lần kéo thanh trượt / chọn màu = 1 bước hoàn tác
  const u = S.foU; if (u && u.key === key && u.n === S.undo.length && u.id === S.fo) return;
  pushUndo(); S.foU = { key, n: S.undo.length, id: S.fo };
}
function foSet(patch, key, once) {
  const s = foCur(); if (!s) return; if (foLocked(s) && !("lk" in patch)) return foLockToast(); if (Object.keys(patch).every((k) => s[k] === patch[k])) return;
  if (once) foUndoOnce(key); else pushUndo();
  Object.keys(patch).forEach((k) => { if (patch[k] == null) delete s[k]; else s[k] = patch[k]; });
  foRepaint(s); touch(); foDraw();
}
function foLockSet(list, on) { // khóa / mở khóa một danh sách đối tượng (một bước hoàn tác)
  const ch = list.filter((s) => s && s.k !== "text" && !!s.lk !== !!on); if (!ch.length) return 0;
  pushUndo(); ch.forEach((s) => { if (on) s.lk = 1; else delete s.lk; }); touch(); syncUI(); foDraw(); gsDraw(); return ch.length;
}
function foAction(a, v) {
  const s = foCur(); if (!s) return;
  if (a === "lock" || a === "unlock") { foLockSet([s], a === "lock"); toast(a === "lock" ? "Đã khóa — không thể kéo nhầm. Bấm “Mở khóa” để chỉnh lại" : "Đã mở khóa", "ok"); return; }
  if (foLocked(s) && a !== "dup" && a !== "front" && a !== "back") return foLockToast();
  if (a === "col") return foSet({ c: v }, "col");
  if (a === "fill") return foSet(foHasTint(s) ? { nf: s.nf ? null : 1 } : { f: s.f ? null : 1 });
  if (a === "fcol") return foSet({ fc: v && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null }, "fcol");
  if (a === "rotl" || a === "rotr" || a === "rot0") { if (!foRotOK(s)) return; const r = a === "rot0" ? 0 : Math.round(foNormDeg((s.r || 0) + (a === "rotl" ? -90 : 90))); return foSet({ r: r || null }); }
  if (a === "ratio") return s.k === "vid" ? vdRatioToggle(s.id) : undefined;
  if (a === "del") return foDelete();
  const st = S.doc.strokes, i = st.indexOf(s);
  if (a === "front") { if (i === st.length - 1) return toast("Đối tượng đã ở trên cùng"); pushUndo(); st.splice(i, 1); st.push(s); }
  else if (a === "back") { if (i === 0) return toast("Đối tượng đã ở dưới cùng"); pushUndo(); st.splice(i, 1); st.unshift(s); }
  else if (a === "dup") {
    pushUndo(); const c = JSON.parse(JSON.stringify(s)); c.id = uid("s"); delete c.lk;
    if (foBoxK(c)) { c.x = fo2(c.x + 24); c.y = fo2(c.y + 24); } else c.p = c.p.map((p) => [fo1(p[0] + 24), fo1(p[1] + 24)]);
    st.push(c); refresh(); touch(); foSelect(c.id); toast("Đã nhân đôi", "ok"); return;
  }
  refresh(); touch(); syncUI(); foDraw();
}

/* ---------- khởi tạo ---------- */
function foInit() {
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "mm-fosel"); g.style.pointerEvents = "none";
  S.svgTsel.after(g); S.svgFo = g;
  const main = q(".mm-main"); main.insertAdjacentHTML("beforeend", `<div class="mm-fob" role="toolbar" aria-label="Chỉnh sửa đối tượng" hidden>${foBarHtml()}</div>`);
  S.foBar = q(".mm-fob");
  q(".mm-app").insertAdjacentHTML("beforeend", '<input type="file" class="mm-file-fo" accept="image/*" multiple hidden>');
  const host = q('[data-act="mode-draw"]');
  if (host) host.insertAdjacentHTML("afterend", `<button type="button" class="mm-btn mm-btn-l mm-fo-add" data-fo="add" title="Thêm ảnh/logo lên khung (không gắn vào nhánh). Cũng có thể dán Ctrl+V hoặc kéo thả ảnh vào khung." aria-label="Thêm ảnh tự do">${ico("image")}<span class="mm-fo-lbl">Ảnh</span></button>`);
  S.root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fo],[data-fob]"); if (!b || !S.root.contains(b)) return;
    if (b.dataset.fo === "add") { closeMenus(); q(".mm-file-fo").click(); }
    else if (b.dataset.fob) foAction(b.dataset.fob, b.dataset.v);
  });
  q(".mm-file-fo").addEventListener("change", (e) => { const fl = Array.from(e.target.files || []); e.target.value = ""; if (fl.length) foAddFiles(fl); });
  const bar = S.foBar;
  bar.addEventListener("mousedown", (e) => { if (!e.target.closest("input")) e.preventDefault(); });
  bar.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.target.closest("input")) S.foU = null; });
  const w = bar.querySelector(".mm-fob-w");
  w.addEventListener("input", () => foSet({ w: +w.value }, "w", true)); w.addEventListener("change", () => { S.foU = null; });
  const cc = bar.querySelector(".mm-fob-cc");
  cc.addEventListener("input", () => foSet({ c: cc.value }, "cc", true)); cc.addEventListener("change", () => { S.foU = null; });
  const fcc = bar.querySelector(".mm-fob-fcc"), fa = bar.querySelector(".mm-fob-fa");
  fcc.addEventListener("input", () => foSet({ fc: fcc.value }, "fcc", true)); fcc.addEventListener("change", () => { S.foU = null; });
  fa.addEventListener("input", () => { foSet({ fa: +fa.value === 20 ? null : +fa.value }, "fa", true); bar.querySelector(".mm-fob-fav").textContent = fa.value + "%"; }); fa.addEventListener("change", () => { S.foU = null; });
  [fcc, fa].forEach((el) => el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") el.blur(); }));
  [w, cc].forEach((el) => el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") el.blur(); }));
  S.svg.addEventListener("pointermove", foHover);
  new ResizeObserver(() => { if (S.fo) foPlaceBar(); }).observe(S.cv);
  if (window.__mmDbg) Object.assign(window.__mmDbg, { SH_BY_ID, foSelect, foCur, foAddFile, foAddFiles, foBox, foHandles, foHitAt, foInfo, foDraw, applyView, setZoom, setMode });
}
/* ===================== Video nhúng (p7vd.js) =====================
   Đối tượng tự do: { id, k:"vid", x, y, w, h, u:<link gốc> } nằm trong doc.strokes (cùng lớp với ảnh/hình tự do).
   - Khi chưa phát: vẽ "ảnh bìa" trong SVG (kéo/đổi cỡ/xóa/nhân đôi như ảnh; xuất PNG/SVG có ảnh bìa).
   - Khi phát: một lớp HTML (iframe) đặt đè đúng khung, bám theo kéo/zoom bản đồ; có thanh nhỏ phía trên để kéo,
     nút dừng / mở tab mới / thu–phóng / xóa và tay nắm góc để kéo to–nhỏ tùy ý.
   - Chỉ nhận link YouTube, TikTok, Facebook (video, reel, bài viết, Fanpage) và video Bunny của thư viện TISA (iframe.mediadelivery.net, tải lên từ p7bn.js). URL nhúng luôn dựng lại từ phần đã kiểm tra. */
const VD_LABEL = { yt: "YouTube", tt: "TikTok", fb: "Facebook", bn: "Bunny" };
const VD_MIN_W = 160, VD_MIN_H = 90;
function vdHost(h) { return String(h || "").toLowerCase().replace(/^www\./, "").replace(/^m\./, "").replace(/^web\./, "").replace(/^mbasic\./, ""); }
function vdSecs(t) { // 90 | 1m30s | 1h2m3s
  if (!t) return 0; if (/^\d+$/.test(t)) return Math.min(+t, 86400 * 2);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t); if (!m) return 0; return Math.min((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0), 86400 * 2);
}
/* Phân tích link → { pv, kind, src, ratio, open, label } hoặc { err } hoặc null */
function vdParse(raw) {
  raw = String(raw == null ? "" : raw).trim(); if (!raw) return null;
  const fr = /<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i.exec(raw); if (fr) raw = fr[1].replace(/&amp;/g, "&");
  if (raw.length > 800) return null;
  if (!/^https?:\/\//i.test(raw)) { if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(raw)) raw = "https://" + raw; else return null; }
  let u; try { u = new URL(raw); } catch (e) { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = vdHost(u.hostname), path = u.pathname || "/", qs = u.searchParams;
  const ID11 = /^[\w-]{11}$/, LIST = /^[\w-]{10,64}$/;
  if (host === "youtube.com" || host === "youtu.be" || host === "youtube-nocookie.com" || host === "music.youtube.com") {
    let id = "", list = qs.get("list") || "", ratio = 16 / 9, m;
    if (host === "youtu.be") id = path.split("/")[1] || "";
    else if ((m = /^\/(shorts|embed|live|v)\/([\w-]{11})/.exec(path))) { id = m[2]; if (m[1] === "shorts") ratio = 9 / 16; }
    else if (path === "/watch") id = qs.get("v") || "";
    else if (path === "/playlist") id = "";
    if (id && !ID11.test(id)) return { err: "Link YouTube chưa đúng (không đọc được mã video)." };
    if (list && !LIST.test(list)) list = "";
    if (!id && !list) return { err: "Link YouTube chưa đúng. Hãy dán link dạng youtube.com/watch?v=… hoặc youtu.be/…" };
    const ts = vdSecs(qs.get("t") || qs.get("start") || "");
    const q2 = "rel=0&modestbranding=1&playsinline=1" + (ts ? "&start=" + ts : "");
    const src = id ? "https://www.youtube-nocookie.com/embed/" + id + "?" + q2 + (list ? "&list=" + list : "") : "https://www.youtube-nocookie.com/embed/videoseries?" + q2 + "&list=" + list;
    return { pv: "yt", kind: "v", src, ratio, thumb: id ? "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg" : "", open: id ? "https://www.youtube.com/watch?v=" + id + (ts ? "&t=" + ts + "s" : "") : "https://www.youtube.com/playlist?list=" + list, label: "YouTube", norm: id ? "https://www.youtube.com/watch?v=" + id + (list ? "&list=" + list : "") + (ts ? "&t=" + ts : "") : "https://www.youtube.com/playlist?list=" + list };
  }
  if (host === "tiktok.com" || /\.tiktok\.com$/.test(host)) {
    if (host === "vm.tiktok.com" || host === "vt.tiktok.com" || /^\/t\//.test(path)) return { err: "Đây là link rút gọn của TikTok. Hãy mở link đó trong trình duyệt rồi sao chép lại địa chỉ đầy đủ (dạng tiktok.com/@tên/video/số)." };
    const m = /\/video\/(\d{8,25})/.exec(path) || /^\/embed\/(?:v2\/)?(\d{8,25})/.exec(path) || /^\/v\/(\d{8,25})/.exec(path);
    if (!m) return { err: "Link TikTok cần là link một video, dạng tiktok.com/@tên/video/số." };
    // Khung nhúng "player/v1" của TikTok: tải nhanh, ít bị TikTok chặn hơn kiểu embed/v2 cũ (hay đứng đen / "overload-protect").
    const vid = /\/video\/(\d{8,25})/.test(path) ? "https://www.tiktok.com" + path.replace(/\/+$/, "") : "https://www.tiktok.com/@_/video/" + m[1];
    return { pv: "tt", kind: "v", src: "https://www.tiktok.com/player/v1/" + m[1] + "?controls=1&progress_bar=1&play_button=1&volume_control=1&fullscreen_button=1&timestamp=0&loop=0&autoplay=0&music_info=0&description=0&rel=0", ratio: 9 / 16, thumb: "", open: vid, label: "TikTok", norm: vid };
  }
  if (host === "iframe.mediadelivery.net" || host === "player.mediadelivery.net") { // video Bunny Stream: /embed|play/<mã thư viện>/<mã video>
    const m = /^\/(?:embed|play)\/(\d{1,10})\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i.exec(path);
    if (!m) return { err: "Link Bunny chưa đúng (cần dạng iframe.mediadelivery.net/embed/mã-thư-viện/mã-video)." };
    const id = m[1] + "/" + m[2].toLowerCase(), play = "https://iframe.mediadelivery.net/play/" + id;
    return { pv: "bn", kind: "v", src: "https://iframe.mediadelivery.net/embed/" + id + "?preload=true&responsive=false", ratio: 16 / 9, thumb: "", open: play, label: "Bunny", norm: play };
  }
  if (host === "facebook.com" || host === "fb.watch" || host === "fb.com") {
    if (host === "fb.watch") { if (!/^\/[\w-]{4,}\/?$/.test(path)) return { err: "Link fb.watch chưa đúng." }; const h = "https://fb.watch" + path; return { pv: "fb", warn: "Facebook chỉ cho xem video ở chế độ Công khai.", kind: "v", src: "https://www.facebook.com/plugins/video.php?show_text=false&t=0&href=" + encodeURIComponent(h), ratio: 16 / 9, thumb: "", open: h, label: "Facebook", norm: h }; }
    const clean = "https://www.facebook.com" + path.replace(/\/+$/, "") + (path === "/watch" || path === "/watch/" || /^\/(?:share\/)?(?:v|r)\//.test(path) || /^\/permalink\.php|^\/photo/.test(path) ? (qs.get("v") ? "?v=" + encodeURIComponent(qs.get("v")) : qs.get("story_fbid") ? "?story_fbid=" + encodeURIComponent(qs.get("story_fbid")) + "&id=" + encodeURIComponent(qs.get("id") || "") : "") : "");
    if (path === "/" || path === "") return { err: "Hãy dán link video, bài viết hoặc Fanpage cụ thể của Facebook." };
    const isReel = /^\/reel\//.test(path) || /^\/share\/r\//.test(path), isVid = isReel || /\/videos?\//.test(path) || path === "/watch" || path === "/watch/" || /^\/share\/[vr]\//.test(path);
    const warn = /^\/share\//.test(path) ? "Đây là link “chia sẻ” của Facebook, đôi khi không nhúng được. Nếu video báo lỗi: mở link này trên trình duyệt, chờ Facebook chuyển sang link đầy đủ rồi sao chép lại địa chỉ đó." : "Facebook chỉ cho xem video ở chế độ Công khai (video riêng tư / bạn bè / nhóm kín sẽ báo “không khả dụng”).";
    if (isVid) return { pv: "fb", warn, kind: "v", src: "https://www.facebook.com/plugins/video.php?show_text=false&t=0&href=" + encodeURIComponent(clean), ratio: isReel ? 9 / 16 : 16 / 9, thumb: "", open: clean, label: "Facebook", norm: clean };
    if (/\/posts\/|\/permalink|\/photos?\/|^\/story\.php|^\/permalink\.php/.test(path)) return { pv: "fb", kind: "po", src: "https://www.facebook.com/plugins/post.php?show_text=true&width=500&href=" + encodeURIComponent(clean), ratio: 500 / 620, thumb: "", open: clean, label: "Facebook · bài viết", norm: clean };
    const page = "https://www.facebook.com" + path.replace(/\/+$/, "");
    return { pv: "fb", kind: "p", src: "https://www.facebook.com/plugins/page.php?tabs=timeline&width=500&height=700&small_header=false&adapt_container_width=true&hide_cover=false&show_facepile=true&href=" + encodeURIComponent(page), ratio: 500 / 700, thumb: "", open: page, label: "Facebook · Fanpage", norm: page };
  }
  return { err: "Chỉ hỗ trợ link YouTube, TikTok và Facebook (video, bài viết, Fanpage)." };
}
const vdInfoCache = new Map();
function vdInfo(s) {
  if (!s || typeof s.u !== "string") return null; let v = vdInfoCache.get(s.u);
  if (v === undefined) { v = vdParse(s.u); if (v && v.err) v = null; if (vdInfoCache.size > 200) vdInfoCache.clear(); vdInfoCache.set(s.u, v); }
  return v;
}
function vdValid(s) { // làm sạch khi nạp (normalizeDoc)
  const n = (v) => typeof v === "number" && isFinite(v);
  if (!n(s.x) || !n(s.y) || !n(s.w) || !n(s.h) || !(s.w > 0) || !(s.h > 0)) return false;
  const p = typeof s.u === "string" ? vdParse(s.u) : null; if (!p || p.err) return false;
  s.u = p.norm; s.x = clamp(s.x, -1e6, 1e6); s.y = clamp(s.y, -1e6, 1e6); s.w = clamp(s.w, 40, 1e5); s.h = clamp(s.h, 30, 1e5);
  if (typeof s.id !== "string" || !FO_ID_RE.test(s.id)) s.id = "s" + Math.random().toString(36).slice(2, 10);
  Object.keys(s).forEach((k) => { if (k !== "id" && k !== "k" && k !== "x" && k !== "y" && k !== "w" && k !== "h" && k !== "u" && k !== "fr") delete s[k]; });
  if (s.fr !== 1) delete s.fr; // fr = 1: khung video đang MỞ khóa tỉ lệ (mặc định: khóa)
  return true;
}
const vdFree = (s) => !!s && s.fr === 1; // true = cho kéo méo khung
const VD_RATIO_ON = "Khóa tỉ lệ: ĐANG BẬT — chỉ phóng to / thu nhỏ, không bị méo. Bấm để tắt";
const VD_RATIO_OFF = "Khóa tỉ lệ: đang tắt — có thể kéo khung dọc / vuông / ngang. Bấm để bật";
function vdRatioToggle(id) {
  const s = vdGet(id); if (!s) return; if (foLocked(s)) return foLockToast(); pushUndo();
  if (vdFree(s)) delete s.fr; else s.fr = 1;
  touch(); vdPlace(); if (S.fo === id) { foDraw(); } toast(vdFree(s) ? "Đã tắt khóa tỉ lệ — kéo khung tự do" : "Đã bật khóa tỉ lệ — chỉ phóng to / thu nhỏ", "ok");
}
/* ---------- ảnh bìa (SVG) ---------- */
function vdSvg(s) {
  const info = vdInfo(s), x = fo2(s.x), y = fo2(s.y), w = fo2(s.w), h = fo2(s.h), id = esc(s.id || ""), m = Math.min(s.w, s.h);
  const cid = "vc_" + id.replace(/[^\w-]/g, "");
  const r = clamp(m * 0.1, 6, 18), pr = clamp(m * 0.16, 16, 60), fs = clamp(m * 0.07, 11, 22);
  const lab = info ? info.label : "Video";
  const proc = !!(S.bnProc && S.bnProc.has(s.id));
  let o = `<g data-sid="${id}" class="mm-vid">`;
  o += `<clipPath id="${cid}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath>`;
  o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#14161C"/>`;
  if (info && info.thumb) o += `<image href="${info.thumb}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${cid})"/>`;
  o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#000" opacity="${info && info.thumb ? 0.28 : 0.0}"/>`;
  const cx = fo2(s.x + s.w / 2), cy = fo2(s.y + s.h / 2);
  o += `<circle cx="${cx}" cy="${cy}" r="${fo2(pr)}" fill="#fff" opacity="${proc ? 0.4 : 0.92}"/><path d="M${fo2(cx - pr * 0.28)} ${fo2(cy - pr * 0.42)}L${fo2(cx + pr * 0.46)} ${cy}L${fo2(cx - pr * 0.28)} ${fo2(cy + pr * 0.42)}Z" fill="#14161C"/>`;
  o += `<text x="${fo2(s.x + 12)}" y="${fo2(s.y + s.h - 12)}" font-size="${fo2(fs)}" font-weight="700" fill="#fff" font-family='${FONT.replace(/"/g, "&quot;")}'>${esc(lab)}</text>`;
  o += `<text x="${fo2(s.x + s.w - 12)}" y="${fo2(s.y + s.h - 12)}" font-size="${fo2(fs)}" text-anchor="end" fill="#fff" opacity=".8" font-family='${FONT.replace(/"/g, "&quot;")}'>${proc ? "Bunny đang xử lý…" : "Bấm để xem"}</text>`;
  o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1.5"/>`;
  return o + "</g>";
}
/* ---------- lớp phát video (HTML) ---------- */
const vdGet = (id) => (S.doc && id ? S.doc.strokes.find((s) => s.id === id && s.k === "vid") || null : null);
function vdLayer() {
  if (S.vdLayer && S.vdLayer.isConnected) return S.vdLayer;
  if (!S.cv) return null; const el = document.createElement("div"); el.className = "mm-vdl"; S.cv.appendChild(el); S.vdLayer = el; return el;
}
let vdRaf = 0;
function vdSyncSoon() { if (vdRaf) return; vdRaf = requestAnimationFrame(() => { vdRaf = 0; try { vdSync(); } catch (e) { console.error(e); } }); }
function vdBarHtml(info) {
  const b = (a, t, c) => `<button type="button" data-vd="${a}" title="${t}" aria-label="${t}"${c.length > 2 ? ' class="wide"' : ""}>${c}</button>`;
  return `<div class="mm-vd-bar" data-vd="move" title="Kéo thanh này để di chuyển video"><span class="mm-vd-t">${esc(info ? info.label : "Video")}</span>` +
    b("ratio", VD_RATIO_ON, "🔒") + b("small", "Thu nhỏ", "−") + b("big", "Phóng to", "+") + b("open", info && info.pv === "fb" ? "Mở video này trên Facebook (nếu khung bên dưới không xem được)" : "Mở trong tab mới", info && info.pv === "fb" ? "↗ Mở FB" : "↗") + b("stop", "Dừng và về ảnh bìa", "■") + b("del", "Xóa video", "✕") + `</div>`;
}
function vdMake(s) {
  const info = vdInfo(s); const el = document.createElement("div"); el.className = "mm-vd"; el.dataset.vid = s.id;
  el.innerHTML = vdBarHtml(info) + `<div class="mm-vd-fr"></div><div class="mm-vd-gr" data-vd="resize" title="Kéo để phóng to / thu nhỏ (giữ Shift để giữ tỉ lệ)"></div>`;
  const f = document.createElement("iframe"); f.className = "mm-vd-if";
  f.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen");
  f.setAttribute("allowfullscreen", ""); f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
  f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox allow-forms");
  f.setAttribute("title", "Video " + (info ? info.label : ""));
  f.src = info ? info.src + (info.pv === "yt" || info.pv === "bn" ? (info.pv === "bn" ? "&autoplay=true" : "&autoplay=1") : "") : "about:blank";
  el.querySelector(".mm-vd-fr").appendChild(f); return el;
}
function vdSync() {
  const lay = vdLayer(); if (!lay) return; const play = S.vplay || (S.vplay = new Set());
  const want = new Set(); if (S.doc) S.doc.strokes.forEach((s) => { if (s.k === "vid" && play.has(s.id) && vdInfo(s)) want.add(s.id); });
  Array.from(play).forEach((id) => { if (!want.has(id)) play.delete(id); }); // video không còn trên sơ đồ / trang này → quên trạng thái phát, quay lại sẽ là ảnh bìa
  Array.from(lay.children).forEach((el) => { if (!want.has(el.dataset.vid)) el.remove(); });
  want.forEach((id) => { if (!lay.querySelector(`[data-vid="${CSS.escape(id)}"]`)) lay.appendChild(vdMake(vdGet(id))); });
  vdPlace(); if (S.fo && typeof foPlaceBar === "function") foPlaceBar();
}
const VD_PL_MIN_W = 320, VD_PL_MIN_H = 240;
function vdPlace() {
  if (typeof bnPlace === "function") bnPlace();
  const lay = S.vdLayer; if (!lay || !S.view) return;
  lay.classList.toggle("mm-vdl-pr", !!S.present); lay.classList.toggle("mm-vdl-ne", S.mode !== "select" || !!S.gesture || !!S.vdG);
  lay.hidden = !!S.olOn; const k = S.view.k;
  Array.from(lay.children).forEach((el) => {
    const s = vdGet(el.dataset.vid); if (!s) return;
    const L = S.view.x + s.x * k, T = S.view.y + s.y * k, W = s.w * k, H = s.h * k;
    el.style.left = L + "px"; el.style.top = T + "px"; el.style.width = W + "px"; el.style.height = H + "px";
    el.classList.toggle("mm-vd-in", T < 34); el.classList.toggle("mm-vd-sm", W < 230);
    el.classList.toggle("mm-vd-sel", S.fo === s.id);
    const rb = el.querySelector('[data-vd="ratio"]'); if (rb) { const on = !vdFree(s); rb.textContent = on ? "🔒" : "🔓"; rb.setAttribute("aria-pressed", String(on)); rb.title = on ? VD_RATIO_ON : VD_RATIO_OFF; rb.setAttribute("aria-label", rb.title); }
    // khung nhỏ (thu nhỏ bản đồ): vẫn dựng trình phát ở cỡ tối thiểu rồi co lại bằng transform, để hình không bị cắt / mất
    const f = el.querySelector(".mm-vd-if");
    if (f) {
      const q = Math.max(1, VD_PL_MIN_W / Math.max(W, 1), VD_PL_MIN_H / Math.max(H, 1));
      if (q > 1.01) { f.style.width = fo2(W * q) + "px"; f.style.height = fo2(H * q) + "px"; f.style.transform = "scale(" + (1 / q).toFixed(5) + ")"; f.style.transformOrigin = "0 0"; }
      else { f.style.width = ""; f.style.height = ""; f.style.transform = ""; f.style.transformOrigin = ""; }
    }
  });
}
/* CHỈ phát video khi người dùng vừa thao tác thật (bấm / gõ phím / chạm / dán). Tải lại trang, đồng bộ đám mây, đổi sơ đồ → luôn về ảnh bìa, không tự phát. */
let vdTrust = 0;
function vdMarkTrust(e) { if (e && e.isTrusted) vdTrust = performance.now(); }
function vdAllowed() { return !!window.__mmNoGate || (vdTrust > 0 && performance.now() - vdTrust < 1500); }
function vdPlayReset() { if (S.vplay) S.vplay.clear(); }
function vdPlay(id) {
  const s = vdGet(id), info = s && vdInfo(s); if (!s || !info) return;
  if (info.pv === "bn" && typeof bnGate === "function" && bnGate(s, info, () => vdPlay2(id, true))) return; // video Bunny còn đang xử lý → không phát màn hình đen
  vdPlay2(id);
}
function vdPlay2(id, force) { const s = vdGet(id); if (!s || !vdInfo(s)) return; if (!force && !vdAllowed()) return; (S.vplay || (S.vplay = new Set())).add(id); vdSync(); }
function vdStop(id) { if (S.vplay) S.vplay.delete(id); vdSync(); }
function vdDelete(id) {
  const s = vdGet(id); if (!s) return; if (foLocked(s)) return foLockToast(); pushUndo(); S.doc.strokes = S.doc.strokes.filter((x) => x !== s); if (S.fo === id) S.fo = null;
  if (S.vplay) S.vplay.delete(id); refresh(); touch(); syncUI(); vdSync();
}
function vdScale(id, f) {
  const s = vdGet(id); if (!s) return; if (foLocked(s)) return foLockToast(); pushUndo(); const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
  s.w = fo2(clamp(s.w * f, VD_MIN_W, 4000)); s.h = fo2(clamp(s.h * f, VD_MIN_H, 4000)); s.x = fo2(cx - s.w / 2); s.y = fo2(cy - s.h / 2);
  foRepaint(s); vdPlace(); touch(); if (S.fo === id) foDraw();
}
function vdBarDown(e) {
  const el = e.target.closest && e.target.closest(".mm-vd"); if (!el) return; const id = el.dataset.vid, s = vdGet(id); if (!s) return;
  const bt = e.target.closest("[data-vd]"); const act = bt && bt.dataset.vd;
  if (S.embed && act !== "stop" && act !== "open") { if (act) e.preventDefault(); return; } // chỉ xem: không kéo / đổi cỡ / xóa video
  if (act === "stop") { e.preventDefault(); return vdStop(id); }
  if (act === "open") { e.preventDefault(); const i = vdInfo(s); if (i) window.open(i.open, "_blank", "noopener"); return; }
  if (act === "del") { e.preventDefault(); return vdDelete(id); }
  if (act === "ratio") { e.preventDefault(); return vdRatioToggle(id); }
  if (act === "small") { e.preventDefault(); return vdScale(id, 0.8); }
  if (act === "big") { e.preventDefault(); return vdScale(id, 1.25); }
  if (act !== "move" && act !== "resize") return;
  if (foLocked(s)) { e.preventDefault(); e.stopPropagation(); if (S.fo !== id) foSelect(id); return foLockToast(); }
  e.preventDefault(); e.stopPropagation(); if (S.fo !== id) foSelect(id);
  const k = S.view.k, g = { act, sx: e.clientX, sy: e.clientY, x0: s.x, y0: s.y, w0: s.w, h0: s.h, moved: false, pid: e.pointerId };
  const tgt = bt; try { tgt.setPointerCapture(e.pointerId); } catch (x) {}
  S.vdG = g; vdPlace();
  const mv = (ev) => {
    if (ev.pointerId !== g.pid) return; const dx = (ev.clientX - g.sx) / S.view.k, dy = (ev.clientY - g.sy) / S.view.k;
    if (!g.moved) { if (Math.hypot(ev.clientX - g.sx, ev.clientY - g.sy) < 3) return; g.moved = true; pushUndo(); }
    if (g.act === "move") { s.x = fo2(g.x0 + dx); s.y = fo2(g.y0 + dy); }
    else {
      let w = Math.max(VD_MIN_W, g.w0 + dx), h = Math.max(VD_MIN_H, g.h0 + dy);
      if (ev.shiftKey || !vdFree(s)) { const sc = Math.max(w / g.w0, h / g.h0, Math.max(VD_MIN_W / g.w0, VD_MIN_H / g.h0)); w = g.w0 * sc; h = g.h0 * sc; }
      s.w = fo2(Math.min(w, 4000)); s.h = fo2(Math.min(h, 4000));
    }
    foRepaint(s); vdPlace(); if (S.fo === id) foDraw();
  };
  const up = (ev) => {
    if (ev.pointerId !== g.pid) return; tgt.removeEventListener("pointermove", mv); tgt.removeEventListener("pointerup", up); tgt.removeEventListener("pointercancel", up);
    S.vdG = null; if (g.moved) { relayout(); touch(); syncUI(); } vdPlace();
  };
  tgt.addEventListener("pointermove", mv); tgt.addEventListener("pointerup", up); tgt.addEventListener("pointercancel", up);
}
/* ---------- thêm video ---------- */
/* khung mặc định cho video mới: giữa màn hình, theo tỉ lệ, tránh đè khít lên khung cũ (video đã chèn + video đang tải lên) */
function vdNewRect(ratio, at, extra) {
  const k = S.view.k, W = S.cv.clientWidth || 800, H = S.cv.clientHeight || 600;
  let w = Math.min(ratio < 1 ? 340 : 600, (0.7 * W) / k), h = w / ratio; const hmax = (0.78 * H) / k; if (h > hmax) { h = hmax; w = h * ratio; }
  w = Math.max(w, VD_MIN_W); h = Math.max(h, VD_MIN_H);
  let cx, cy; if (at) { cx = at.x; cy = at.y; } else { const rc = cvRect(), c = toMap(rc.left + W / 2, rc.top + H / 2); cx = c.x; cy = c.y; }
  let x = cx - w / 2, y = cy - h / 2;
  for (let i = 0; i < 12; i++) { if (S.doc.strokes.some((o) => o.k === "vid" && Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2) || (extra && extra.some((o) => Math.abs(o.x - x) < 2 && Math.abs(o.y - y) < 2))) { x += 28; y += 28; } else break; }
  return { x: fo2(x), y: fo2(y), w: fo2(w), h: fo2(h) };
}
/* opt: ratio (tỉ lệ thật), quiet (không báo), rect {x,y,w,h} (dùng đúng khung này), bg (chèn nền: không đổi chế độ/không chọn/không ngắt việc đang gõ),
        noPlay (không tự phát), id (mã đối tượng định trước) */
function vdAdd(raw, at, opt) {
  if (!S.doc) return null; const p = vdParse(raw);
  if (!p) { toast("Hãy dán link YouTube, TikTok hoặc Facebook", "error"); return null; }
  if (p.err) { toast(p.err, "error"); return null; }
  opt = opt || {};
  if (typeof opt.ratio === "number" && opt.ratio > 0.2 && opt.ratio < 5) p.ratio = opt.ratio; // video tải lên: theo đúng tỉ lệ khung hình thật
  const r = opt.rect && isFinite(opt.rect.x) && isFinite(opt.rect.y) && opt.rect.w > 0 && opt.rect.h > 0 ? opt.rect : vdNewRect(p.ratio, at);
  if (!opt.bg) { if (S.mode !== "select") setMode("select"); stopEdit(true); stopTextEdit(true); }
  const o = { id: typeof opt.id === "string" && FO_ID_RE.test(opt.id) ? opt.id : uid("s"), k: "vid", x: fo2(r.x), y: fo2(r.y), w: fo2(clamp(r.w, VD_MIN_W, 4000)), h: fo2(clamp(r.h, VD_MIN_H, 4000)), u: p.norm };
  pushUndo(); S.doc.strokes.push(o); if (!opt.noPlay && vdAllowed()) (S.vplay || (S.vplay = new Set())).add(o.id); refresh(); touch(); if (!opt.bg) foSelect(o.id); vdSync();
  if (!opt.quiet) toast("Đã chèn video " + p.label + " — kéo góc phải dưới để đổi cỡ", "ok"); return o.id;
}
function vdAsk() {
  if (!S.doc) return; const main = q(".mm-main"); const old = main.querySelector(".mm-vdlg"); if (old) { old.querySelector("input").focus(); return; }
  const el = document.createElement("div"); el.className = "mm-vdlg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Chèn video");
  const up = typeof bnAvail === "function" && bnAvail();
  el.innerHTML = `<div class="mm-vdlg-c"><h3>Chèn video vào bàn làm việc</h3><p>Dán link <b>YouTube</b>, <b>TikTok</b> hoặc <b>Facebook</b> (video, reel, bài viết, Fanpage). Video sẽ hiện ngay để bấm xem, kéo to – thu nhỏ tùy ý.</p>
    <input type="url" class="mm-vdlg-in" placeholder="https://www.youtube.com/watch?v=…" autocomplete="off" spellcheck="false" aria-label="Link video"><div class="mm-vdlg-st" role="status"></div>
    ${up ? `<div class="mm-vdlg-up"><div class="mm-vdlg-or"><span>hoặc</span></div><button type="button" class="mm-btn2 mm-vdlg-pick" data-vdlg="pick">⬆ Tải video từ máy lên (xem được ngay)</button><input type="file" class="mm-vdlg-file" accept="video/*,.mp4,.mov,.m4v,.webm,.mkv,.avi" hidden aria-label="Chọn video từ máy"><div class="mm-vdlg-pg" hidden><div class="mm-vdlg-pt" role="status"></div></div></div>` : ""}
    <div class="mm-vdlg-r"><button type="button" class="mm-btn2" data-vdlg="cancel">Hủy</button><button type="button" class="mm-btn2 mm-vdlg-ok" data-vdlg="ok">Chèn video</button></div></div>`;
  main.appendChild(el); const inp = el.querySelector("input"), st = el.querySelector(".mm-vdlg-st");
  const close = () => { el.remove(); if (S.cv) S.cv.focus({ preventScroll: true }); };
  const check = () => { const v = inp.value.trim(); if (!v) { st.textContent = ""; st.className = "mm-vdlg-st"; return null; } const p = vdParse(v); if (!p) { st.textContent = "Chưa nhận ra link này."; st.className = "mm-vdlg-st bad"; return null; } if (p.err) { st.textContent = p.err; st.className = "mm-vdlg-st bad"; return null; } st.textContent = "Đã nhận: " + p.label + (p.warn ? " — " + p.warn : ""); st.className = "mm-vdlg-st " + (p.warn ? "warn" : "ok"); return p; };
  const go = () => { if (el._file) { const f = el._file; close(); bnQueue(f); return; } const p = check(); if (!p) { inp.focus(); return; } const v = inp.value; close(); vdAdd(v); };
  inp.addEventListener("input", check); inp.addEventListener("paste", () => setTimeout(check, 0));
  el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { if (e.target.closest && e.target.closest("[data-vdlg]")) return; e.preventDefault(); go(); } else if (e.key === "Escape") { e.preventDefault(); close(); } });
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-vdlg]"); if (b) { const a = b.dataset.vdlg; if (a === "ok") go(); else if (a === "pick") bnPick(el); else close(); } else if (e.target === el) close(); });
  if (up) bnWire(el);
  setTimeout(() => inp.focus(), 30);
}
/* bấm vào ảnh bìa (không kéo) → phát */
function vdFirst(e) { // bấm trúng ảnh bìa video (kể cả khi đè lên nhánh) → xử lý như bấm đối tượng
  if (!S.doc || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey || S.fos) return false;
  const m = toMap(e.clientX, e.clientY), h = foHitAt(m.x, m.y, e.pointerType); return !!(h && h.k === "vid" && foDown(e));
}
function vdTapPlay(id) { const s = vdGet(id); if (s && !(S.vplay && S.vplay.has(id))) vdPlay(id); }
function vdInit() {
  const lay = vdLayer(); if (!lay || lay._vdInit) return; lay._vdInit = true;
  lay.addEventListener("pointerdown", vdBarDown);
  if (!window.__vdTrustWired) { window.__vdTrustWired = true; ["pointerdown", "keydown", "touchstart", "click", "paste", "drop"].forEach((t) => document.addEventListener(t, vdMarkTrust, true)); }
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { vdParse, vdAdd, vdGet, vdPlay, vdStop, vdSync, vdPlace, vdAsk, vdScale, vdPlayReset, openMap });
/* ===================== Tải video từ máy lên Bunny (p7bn.js) =====================
   Giảng viên (đã đăng nhập) chọn tệp video → máy chủ tạo video trên Bunny Stream và ký quyền tải lên
   (POST /bunny/uploads; khóa Bunny KHÔNG bao giờ về trình duyệt) → trình duyệt tải thẳng lên Bunny theo giao thức TUS
   (chia khúc, tự nối lại khi rớt mạng) → chèn video vào bàn làm việc (link iframe.mediadelivery.net, xem ở p7vd.js).
   TẢI NỀN: bấm "Chèn video" là hộp thoại đóng ngay; một khung tạm (kéo/đổi cỡ được) hiện trên bản + bảng % ở góc phải trên; người dùng cứ làm việc tiếp,
   kể cả đổi sơ đồ / map. Tải xong → video thật được chèn đúng vị trí khung tạm; Bunny còn "đang xử lý" thì ảnh bìa ghi rõ, máy chủ được hỏi
   định kỳ và tự cập nhật + báo "Xem ngay" khi xong (không bao giờ phát màn hình đen "Processing"). Khung tạm KHÔNG nằm trong dữ liệu sơ đồ.
   Học viên xem trong khung lớp học vẫn chỉ-xem: video Bunny nằm trong sơ đồ đã chia sẻ như YouTube/TikTok. */
const BN_TUS = "https://video.bunnycdn.com/tusupload";
const BN_CHUNK = 6 * 1024 * 1024;
const BN_MAX = 8 * 1024 * 1024 * 1024;
const BN_EXT = /\.(mp4|mov|m4v|webm|mkv|avi|mpg|mpeg|3gp|wmv|flv)$/i;
const BN_GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function bnAvail() { const A = window.TisaAccount; return !!(!S.embed && A && A.enabled && A.call); }
const bnSleep = (ms) => new Promise((r) => setTimeout(r, ms));
function bnB64(t) { return btoa(unescape(encodeURIComponent(t))); }
function bnSize(n) { return n >= 1073741824 ? (n / 1073741824).toFixed(2) + " GB" : n >= 1048576 ? Math.round(n / 1048576) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
function bnTime(s) { s = Math.max(1, Math.round(s)); return s >= 90 ? "~" + Math.round(s / 60) + " phút" : s + " giây"; }
function bnCheckFile(f) {
  if (!f) return "Chưa chọn tệp.";
  if (!(f.size > 0)) return "Tệp này trống, hãy chọn tệp video khác.";
  if (f.size > BN_MAX) return "Tệp quá lớn (tối đa 8 GB).";
  if (!((f.type || "").indexOf("video/") === 0 || BN_EXT.test(f.name || ""))) return "Đây không phải tệp video (hỗ trợ mp4, mov, webm, mkv…).";
  return "";
}
function bnRatio(file) { // tỉ lệ khung hình thật (đã tính cả xoay) để khung video vừa khít
  return new Promise((res) => {
    let done = false, u = "";
    const fin = (v) => { if (done) return; done = true; try { if (u) URL.revokeObjectURL(u); } catch (e) {} res(v); };
    try {
      const v = document.createElement("video"); v.preload = "metadata"; v.muted = true; u = URL.createObjectURL(file);
      v.onloadedmetadata = () => fin(v.videoWidth > 0 && v.videoHeight > 0 ? v.videoWidth / v.videoHeight : 0); v.onerror = () => fin(0); v.src = u;
    } catch (e) { fin(0); }
    setTimeout(() => fin(0), 4000);
  });
}
function bnErr(status, data) {
  const code = data && data.error;
  if (status === 401) return "Phiên đăng nhập đã hết hạn — hãy đăng nhập lại rồi tải lên.";
  if (status === 503 || code === "chua_cau_hinh_bunny") return "Máy chủ chưa gắn khóa Bunny. Cần thêm BUNNY_API_KEY và BUNNY_LIBRARY_ID trong Cloudflare (xem hướng dẫn).";
  if (code === "bunny_khoa_sai") return "Khóa Bunny không đúng hoặc đã bị đổi — hãy cập nhật lại BUNNY_API_KEY trong Cloudflare.";
  if (status === 429) return "Tải lên quá nhiều lần, hãy thử lại sau ít phút.";
  if (status === 0) return "Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.";
  return "Chưa tạo được video trên Bunny (mã " + status + "). Hãy thử lại sau.";
}
/* PATCH một khúc; trả về offset mới. Ném { aborted } / { fatal, msg } / { retry } */
function bnPatch(loc, hd, blob, off, h, onProg) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest(); h.xhr = x; x.open("PATCH", loc, true);
    const hs = Object.assign({}, hd, { "Upload-Offset": String(off), "Content-Type": "application/offset+octet-stream" });
    Object.keys(hs).forEach((k) => x.setRequestHeader(k, hs[k]));
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProg(off + e.loaded); };
    x.onload = () => {
      h.xhr = null;
      if (x.status === 204 || x.status === 200) { const o = parseInt(x.getResponseHeader("Upload-Offset") || "", 10); resolve(Number.isFinite(o) && o > off ? o : off + blob.size); }
      else if (x.status === 409 || x.status >= 500 || x.status === 408 || x.status === 429) reject({ retry: true, status: x.status });
      else reject({ fatal: true, status: x.status });
    };
    x.onerror = () => { h.xhr = null; reject({ retry: true, status: 0 }); };
    x.ontimeout = x.onerror; x.onabort = () => { h.xhr = null; reject({ aborted: true }); };
    x.send(blob);
  });
}
async function bnHead(loc, hd, fallback) {
  try {
    const r = await fetch(loc, { method: "HEAD", headers: hd });
    const o = parseInt(r.headers.get("Upload-Offset") || "", 10); return r.ok && Number.isFinite(o) && o >= 0 ? o : fallback;
  } catch (e) { return fallback; }
}
async function bnUpload(file, title, h, onProg) {
  const A = window.TisaAccount; let r;
  try { r = await A.call("/bunny/uploads", { method: "POST", body: { title }, timeout: 25000 }); } catch (e) { throw { msg: bnErr(e && e.kind === "auth" ? 401 : 0, {}) }; }
  const c = r && r.data;
  if (r.status !== 201 || !c) throw { msg: bnErr(r.status, c) };
  if (c.endpoint !== BN_TUS || !/^\d{1,10}$/.test(String(c.libraryId)) || !BN_GUID.test(String(c.videoId)) || !c.signature || !c.expire) throw { msg: "Máy chủ trả về thông tin tải lên không hợp lệ." };
  if (h.aborted) throw { aborted: true };
  const hd = { "Tus-Resumable": "1.0.0", AuthorizationSignature: String(c.signature), AuthorizationExpire: String(c.expire), VideoId: c.videoId, LibraryId: String(c.libraryId) };
  let cr;
  try {
    cr = await fetch(BN_TUS, { method: "POST", signal: h.ac.signal, headers: Object.assign({}, hd, { "Upload-Length": String(file.size), "Upload-Metadata": "filetype " + bnB64(file.type || "video/mp4") + ",title " + bnB64(title) }) });
  } catch (e) { if (h.aborted) throw { aborted: true }; throw { msg: "Không kết nối được Bunny. Hãy kiểm tra mạng rồi thử lại." }; }
  if (cr.status !== 201 && cr.status !== 200) throw { msg: cr.status === 401 || cr.status === 403 ? "Bunny từ chối quyền tải lên. Hãy kiểm tra khóa Bunny trong Cloudflare." : "Bunny chưa nhận tệp (mã " + cr.status + ")." };
  let loc; try { loc = new URL(cr.headers.get("Location") || "", BN_TUS); } catch (e) { loc = null; }
  if (!loc || loc.protocol !== "https:" || loc.hostname !== "video.bunnycdn.com") throw { msg: "Bunny không trả về địa chỉ tải lên hợp lệ." };
  loc = loc.href;
  let off = 0, tries = 0;
  while (off < file.size) {
    if (h.aborted) throw { aborted: true };
    const blob = file.slice(off, Math.min(off + BN_CHUNK, file.size));
    try { off = await bnPatch(loc, hd, blob, off, h, onProg); tries = 0; onProg(off); }
    catch (e) {
      if (h.aborted || (e && e.aborted)) throw { aborted: true };
      if (e && e.fatal) throw { msg: e.status === 401 || e.status === 403 ? "Bunny từ chối quyền tải lên (phiên đã hết hạn?). Hãy thử lại." : "Bunny từ chối tệp này (mã " + e.status + ")." };
      if (++tries > 6) throw { msg: "Mạng bị gián đoạn nhiều lần khi tải lên. Hãy kiểm tra mạng rồi thử lại." };
      onProg(off, true); await bnSleep([800, 1500, 3000, 6000, 10000, 15000][tries - 1]); if (h.aborted) throw { aborted: true };
      off = await bnHead(loc, hd, off);
    }
  }
  return { libraryId: String(c.libraryId), videoId: c.videoId };
}
/* ---------- hàng đợi tải nền ---------- */
const BN_JOBS = [];
let bnSeq = 0, bnTimer = 0, bnPanelEl = null;
const bnProcMap = () => S.bnProc || (S.bnProc = new Map());
const bnSheetKey = (d) => (d && Array.isArray(d.sheets) && d.sheets.length && typeof d.sheetActive === "string" ? d.sheetActive : "");
const bnJob = (id) => BN_JOBS.find((j) => j.id === id) || null;
const bnShort = (t) => { t = String(t || "Video"); return t.length > 44 ? t.slice(0, 43) + "…" : t; };
function bnVisible(j) { return !!(S.doc && j.phase === "up" && S.doc.id === j.docId && bnSheetKey(S.doc) === j.sheetId && !S.present); }
function bnWarn(e) { if (BN_JOBS.some((j) => j.phase === "up")) { e.preventDefault(); e.returnValue = ""; } }
window.addEventListener("beforeunload", bnWarn);
function bnUpText(j) {
  if (j.stalled) return "Mạng chập chờn, đang nối lại… (" + j.pct + "%)";
  return "Đang tải lên " + j.pct + "% · " + bnSize(j.loaded) + " / " + bnSize(j.size) + (j.speed ? " · còn " + bnTime((j.size - j.loaded) / j.speed) : "");
}
/* nhận tệp từ hộp thoại: tạo khung tạm trên bản + bắt đầu tải nền */
function bnQueue(file) {
  const bad = bnCheckFile(file); if (bad) { toast(bad, "error"); return; }
  const A = window.TisaAccount; if (!A || !A.isUser()) { toast("Hãy đăng nhập tài khoản để tải video lên.", "error"); return; }
  if (!S.doc) return;
  const title = ((file.name || "").replace(/\.[^.]+$/, "").trim() || "Video TISA").slice(0, 150);
  const rc = vdNewRect(16 / 9, null, BN_JOBS.filter(bnVisible).map((j) => j.rc));
  const j = { id: "j" + (++bnSeq), file, title, size: file.size, docId: S.doc.id, sheetId: bnSheetKey(S.doc), rc, moved: false, phase: "up", pct: 0, loaded: 0, speed: 0, stalled: false, msg: "", ab: null, t0: 0, sid: "", guid: "", lib: "", hidden: false };
  BN_JOBS.push(j);
  j.ratioP = bnRatio(file).then((r) => { // biết tỉ lệ thật (dọc/ngang) → chỉnh khung tạm nếu người dùng chưa kéo/đổi cỡ
    if (!(r > 0.2 && r < 5) || j.moved || !S.doc || (j.phase !== "up" && j.phase !== "err")) return;
    try { const n = vdNewRect(r, { x: j.rc.x + j.rc.w / 2, y: j.rc.y + j.rc.h / 2 }, []); j.rc = { x: n.x, y: n.y, w: n.w, h: n.h }; bnPlace(); } catch (e) {}
  });
  bnRun(j); toast("Đang tải “" + bnShort(title) + "” lên nền — bạn cứ làm việc tiếp, xong sẽ tự chèn vào khung này.", "ok");
}
function bnRun(j) {
  const h = { aborted: false, ac: new AbortController(), xhr: null, abort() { this.aborted = true; try { this.ac.abort(); } catch (e) {} try { if (this.xhr) this.xhr.abort(); } catch (e) {} } };
  j.ab = h; j.phase = "up"; j.pct = 0; j.loaded = 0; j.speed = 0; j.stalled = false; j.msg = ""; j.t0 = Date.now();
  const onProg = (loaded, stalled) => {
    if (j.ab !== h) return; j.stalled = !!stalled; if (loaded > j.loaded) j.loaded = loaded;
    j.pct = Math.min(100, Math.floor((j.loaded / j.size) * 100)); const sec = (Date.now() - j.t0) / 1000; j.speed = sec > 2 ? j.loaded / sec : 0; bnProgSoon();
  };
  bnPlace(); bnPanel();
  bnUpload(j.file, j.title, h, onProg).then((res) => { if (j.ab === h && !h.aborted) bnUploaded(j, res); }).catch((e) => {
    if (j.ab !== h || h.aborted || (e && e.aborted)) return;
    j.phase = "err"; j.msg = (e && e.msg) || "Chưa tải lên được. Hãy thử lại."; toast(j.msg, "error"); bnPlace(); bnPanel();
  });
}
let bnProgRaf = 0;
function bnProgSoon() { if (bnProgRaf) return; bnProgRaf = requestAnimationFrame(() => { bnProgRaf = 0; bnProgUi(); }); }
function bnProgUi() { // cập nhật chữ + thanh % tại chỗ (không dựng lại bảng để nút bấm không bị mất)
  BN_JOBS.forEach((j) => {
    if (j.phase === "up") {
      document.querySelectorAll(`[data-bnj="${j.id}"] .mm-bnp-bar i`).forEach((i) => { i.style.width = j.pct + "%"; });
      document.querySelectorAll(`[data-bnj="${j.id}"] .mm-bnp-tx`).forEach((t) => { t.textContent = bnUpText(j); });
      document.querySelectorAll(`[data-bnj="${j.id}"].mm-bng .mm-bng-p`).forEach((t) => { t.textContent = j.pct + "%"; });
      document.querySelectorAll(`[data-bnj="${j.id}"].mm-bng .mm-bng-s`).forEach((t) => { t.textContent = j.stalled ? "Mạng chập chờn, đang nối lại…" : (j.speed ? "còn " + bnTime((j.size - j.loaded) / j.speed) : "Đang chuẩn bị…"); });
    } else if (j.phase === "proc") {
      const e = j.sid && bnProcMap().get(j.sid); const p = e && e.prog > 0 ? Math.min(99, Math.round(e.prog)) : 0;
      document.querySelectorAll(`[data-bnj="${j.id}"] .mm-bnp-tx`).forEach((t) => { t.textContent = bnProcText(j, p); });
      document.querySelectorAll(`[data-bnj="${j.id}"] .mm-bnp-bar i`).forEach((i) => { i.style.width = p ? p + "%" : ""; });
    }
  });
}
const bnProcText = (j, p) => (j.file ? "Đã tải lên · " : "") + "Bunny đang xử lý video" + (p ? " (" + p + "%)" : "…") + " — xong sẽ tự cập nhật";
/* ---------- đã tải xong → chèn video thật, rồi theo dõi Bunny xử lý ---------- */
function bnObj(j, norm, sid) { const r = j.rc; return { id: sid, k: "vid", x: fo2(clamp(r.x, -1e6, 1e6)), y: fo2(clamp(r.y, -1e6, 1e6)), w: fo2(clamp(r.w, VD_MIN_W, 4000)), h: fo2(clamp(r.h, VD_MIN_H, 4000)), u: norm }; }
function bnInsert(j, norm, sid) { // đặt video vào ĐÚNG sơ đồ + map đã bấm chèn, kể cả khi người dùng đã chuyển sang nơi khác
  const d = S.doc;
  if (d && d.id === j.docId) {
    if (bnSheetKey(d) === j.sheetId) return !!vdAdd(norm, null, { bg: true, noPlay: true, quiet: true, id: sid, rect: j.rc });
    const sh = (d.sheets || []).find((x) => x.id === j.sheetId && x.data); if (!sh) return false;
    (sh.data.strokes || (sh.data.strokes = [])).push(bnObj(j, norm, sid)); touch(); return true;
  }
  const raw = window.TisaStore.get(mapKey(j.docId)); if (!raw || !raw.nodes) return false;
  const o = bnObj(j, norm, sid);
  if (j.sheetId && Array.isArray(raw.sheets) && raw.sheetActive !== j.sheetId) { const sh = raw.sheets.find((x) => x.id === j.sheetId && x.data); if (!sh) return false; (sh.data.strokes || (sh.data.strokes = [])).push(o); }
  else (raw.strokes || (raw.strokes = [])).push(o);
  raw.updated = Date.now(); try { window.TisaStore.set(mapKey(j.docId), raw); const e = S.index.find((x) => x.id === j.docId); if (e) { e.updated = raw.updated; window.TisaStore.set("mm_index", S.index); } } catch (e) { return false; }
  return true;
}
async function bnUploaded(j, res) {
  try { if (j.ratioP) await j.ratioP; } catch (e) {} // chắc chắn khung đã theo tỉ lệ thật trước khi chèn
  if (!BN_JOBS.includes(j)) return;
  j.guid = res.videoId; j.lib = res.libraryId; j.pct = 100; j.ab = null;
  const p = vdParse("https://iframe.mediadelivery.net/embed/" + res.libraryId + "/" + res.videoId);
  const sid = uid("s"); j.sid = sid; j.phase = "proc";
  bnProcMap().set(sid, { sid, guid: j.guid, lib: j.lib, title: j.title, job: j, since: Date.now(), n: 0, fails: 0, prog: 0 });
  let ok = false; try { ok = !!(p && !p.err && bnInsert(j, p.norm, sid)); } catch (e) { console.error(e); ok = false; }
  if (!ok) { bnProcMap().delete(sid); j.phase = "err"; j.sid = ""; j.file = null; j.msg = "Video đã lên Bunny nhưng sơ đồ chứa nó không còn nữa nên chưa chèn được."; toast(j.msg, "error"); }
  else if (S.doc && S.doc.id !== j.docId) { const e = S.index.find((x) => x.id === j.docId); toast("Đã tải xong “" + bnShort(j.title) + "” — video được chèn vào sơ đồ “" + (e ? e.title : "") + "”, Bunny đang xử lý.", "ok"); }
  else toast("Đã tải xong “" + bnShort(j.title) + "” lên Bunny — đang xử lý, xong sẽ tự báo.", "ok");
  bnPlace(); bnPanel(); if (ok) bnPollSoon(2500);
}
/* ---------- theo dõi Bunny xử lý ---------- */
function bnPollSoon(ms) { clearTimeout(bnTimer); bnTimer = setTimeout(bnTick, ms == null ? 3000 : ms); }
async function bnTick() {
  bnTimer = 0; const m = bnProcMap(); if (!m.size) return;
  const A = window.TisaAccount; if (!A || !A.call || !A.isUser()) { bnPollSoon(10000); return; }
  for (const e of Array.from(m.values())) {
    if (!m.has(e.sid)) continue; let r = null;
    try { r = await A.call("/bunny/videos/" + encodeURIComponent(e.guid), { timeout: 15000 }); } catch (x) { r = null; }
    if (!m.has(e.sid)) continue; e.n++;
    if (r && r.status === 200 && r.data) {
      e.fails = 0;
      if (r.data.failed) bnProcEnd(e, "failed"); else if (r.data.playable) bnProcEnd(e, "ok");
      else { const np = Number.isFinite(r.data.progress) ? r.data.progress : 0; if (np !== e.prog) { e.prog = np; bnProgSoon(); } }
    } else if (r && r.status === 404) bnProcEnd(e, "gone");
    else if (++e.fails >= 8) bnProcEnd(e, "giveup");
    if (m.has(e.sid) && Date.now() - e.since > 3 * 3600 * 1000) bnProcEnd(e, "giveup");
  }
  if (m.size) { const young = Array.from(m.values()).some((e) => Date.now() - e.since < 120000); bnPollSoon(young ? 3000 : 8000); }
}
function bnRepaint(sid) { const s = vdGet(sid); if (s && typeof foRepaint === "function") foRepaint(s); }
function bnProcEnd(e, how) {
  bnProcMap().delete(e.sid); bnRepaint(e.sid); const j = e.job;
  if (how === "ok") {
    if (j) { j.phase = "done"; setTimeout(() => { const i = BN_JOBS.indexOf(j); if (i >= 0 && j.phase === "done") { BN_JOBS.splice(i, 1); bnPanel(); } }, 60000); }
    toast("Video “" + bnShort(e.title) + "” đã xử lý xong — bấm “Xem ngay” (góc phải trên) hoặc bấm vào video để xem.", "ok");
  } else if (how === "failed") {
    if (j) { j.phase = "err"; j.file = null; j.msg = "Bunny không xử lý được video “" + bnShort(e.title) + "”. Hãy thử tệp khác (nên dùng mp4)."; }
    toast("Bunny không xử lý được video “" + bnShort(e.title) + "”. Hãy xóa khung này và thử tệp khác (nên dùng mp4).", "error");
  } else if (j) { const i = BN_JOBS.indexOf(j); if (i >= 0) BN_JOBS.splice(i, 1); }
  bnPanel();
}
/* video Bunny đã có sẵn trên sơ đồ (mở lại sau khi đóng trang): trước khi phát hỏi Bunny một lần; còn xử lý thì theo dõi thay vì phát màn hình đen */
function bnGate(s, info, go) {
  const A = window.TisaAccount; if (S.embed || !A || !A.call || !A.isUser()) return false;
  const m = bnProcMap(); if (m.has(s.id)) { toast("Bunny vẫn đang xử lý video này — xong sẽ tự cập nhật, bạn chưa cần bấm lại.", "ok"); return true; }
  const mm = /\/play\/(\d{1,10})\/([0-9a-f-]{36})$/i.exec(info.norm || ""); if (!mm) return false;
  const guid = mm[2].toLowerCase(), ok = S.bnOk || (S.bnOk = new Set()); if (ok.has(guid)) return false;
  (async () => {
    let r = null; try { r = await A.call("/bunny/videos/" + encodeURIComponent(guid), { timeout: 12000 }); } catch (e) { r = null; }
    if (r && r.status === 200 && r.data && !r.data.playable && !r.data.failed) {
      const j = { id: "j" + (++bnSeq), file: null, title: "Video Bunny", size: 0, docId: S.doc ? S.doc.id : "", sheetId: bnSheetKey(S.doc), rc: null, moved: false, phase: "proc", pct: 100, ab: null, sid: s.id, guid, lib: mm[1], hidden: false, msg: "" };
      BN_JOBS.push(j); m.set(s.id, { sid: s.id, guid, lib: mm[1], title: "Video Bunny", job: j, since: Date.now(), n: 0, fails: 0, prog: Number.isFinite(r.data.progress) ? r.data.progress : 0 });
      bnRepaint(s.id); bnPanel(); bnPollSoon(3000); toast("Bunny vẫn đang xử lý video này — xong sẽ tự cập nhật và báo bạn.", "ok");
    } else { if (r && r.status === 200 && r.data && r.data.playable) ok.add(guid); go(); }
  })();
  return true;
}
/* ---------- khung tạm trên bản (kéo / đổi cỡ được) ---------- */
function bnLayer() {
  if (S.bnLayer && S.bnLayer.isConnected) return S.bnLayer; if (!S.cv) return null;
  const el = document.createElement("div"); el.className = "mm-vdl mm-bnl"; S.cv.appendChild(el); S.bnLayer = el; el.addEventListener("pointerdown", bnGhostDown); return el;
}
function bnPlace() {
  if (!BN_JOBS.length && !(S.bnLayer && S.bnLayer.isConnected)) return; const lay = bnLayer(); if (!lay || !S.view) return;
  lay.hidden = !!S.olOn; const want = BN_JOBS.filter(bnVisible), k = S.view.k;
  Array.from(lay.children).forEach((el) => { if (!want.some((j) => j.id === el.dataset.bnj)) el.remove(); });
  want.forEach((j) => {
    let el = lay.querySelector(`[data-bnj="${j.id}"]`);
    if (!el) {
      el = document.createElement("div"); el.className = "mm-vd mm-bng"; el.dataset.bnj = j.id;
      el.innerHTML = `<div class="mm-vd-bar" data-bn="move" title="Kéo thanh này để di chuyển khung video"><span class="mm-vd-t"></span><button type="button" data-bn="cancel" title="Hủy tải lên" aria-label="Hủy tải lên">✕</button></div><div class="mm-bng-b"><div class="mm-bng-p"></div><div class="mm-bng-t"></div><div class="mm-bng-s"></div></div><div class="mm-vd-gr" data-bn="resize" title="Kéo để đổi cỡ khung (giữ Shift để giữ tỉ lệ)"></div>`;
      el.querySelector(".mm-vd-t").textContent = "Đang tải lên · bạn cứ làm việc tiếp";
      el.querySelector(".mm-bng-t").textContent = bnShort(j.title); lay.appendChild(el); bnProgSoon();
    }
    const r = j.rc, L = S.view.x + r.x * k, T = S.view.y + r.y * k, W = r.w * k, H = r.h * k;
    el.style.left = L + "px"; el.style.top = T + "px"; el.style.width = W + "px"; el.style.height = H + "px";
    el.style.setProperty("--bnfs", clamp(Math.min(W, H) * 0.17, 13, 54) + "px");
    el.classList.toggle("mm-vd-in", T < 34); el.classList.toggle("mm-vd-sm", W < 230);
  });
}
function bnGhostDown(e) {
  const el = e.target.closest && e.target.closest(".mm-bng"); if (!el) return; const j = bnJob(el.dataset.bnj); if (!j) return;
  const bt = e.target.closest("[data-bn]"), act = bt && bt.dataset.bn; if (!act) return;
  if (act === "cancel") { e.preventDefault(); e.stopPropagation(); bnCancel(j); return; }
  e.preventDefault(); e.stopPropagation();
  const g = { sx: e.clientX, sy: e.clientY, x0: j.rc.x, y0: j.rc.y, w0: j.rc.w, h0: j.rc.h, pid: e.pointerId };
  try { bt.setPointerCapture(e.pointerId); } catch (x) {}
  const mv = (ev) => {
    if (ev.pointerId !== g.pid) return; const dx = (ev.clientX - g.sx) / S.view.k, dy = (ev.clientY - g.sy) / S.view.k;
    if (Math.hypot(ev.clientX - g.sx, ev.clientY - g.sy) >= 3) j.moved = true; if (!j.moved) return;
    if (act === "move") j.rc = { x: fo2(g.x0 + dx), y: fo2(g.y0 + dy), w: j.rc.w, h: j.rc.h };
    else {
      let w = Math.max(VD_MIN_W, g.w0 + dx), h = Math.max(VD_MIN_H, g.h0 + dy);
      if (ev.shiftKey) { const r = g.w0 / g.h0; if (w / h > r) w = h * r; else h = w / r; w = Math.max(w, VD_MIN_W); h = Math.max(h, VD_MIN_H); }
      j.rc = { x: j.rc.x, y: j.rc.y, w: fo2(Math.min(w, 4000)), h: fo2(Math.min(h, 4000)) };
    }
    bnPlace();
  };
  const up = (ev) => { if (ev.pointerId !== g.pid) return; bt.removeEventListener("pointermove", mv); bt.removeEventListener("pointerup", up); bt.removeEventListener("pointercancel", up); };
  bt.addEventListener("pointermove", mv); bt.addEventListener("pointerup", up); bt.addEventListener("pointercancel", up);
}
async function bnCancel(j) {
  if (j.phase !== "up" || j._asking) return; j._asking = true;
  const ok = await window.TisaUI.confirm({ title: "Hủy tải video lên?", message: "“" + bnShort(j.title) + "” đang tải lên (" + j.pct + "%). Hủy thì phải tải lại từ đầu.", okText: "Hủy tải lên", cancelText: "Tiếp tục tải", danger: true });
  j._asking = false; if (!ok || j.phase !== "up") return;
  if (j.ab) j.ab.abort(); const i = BN_JOBS.indexOf(j); if (i >= 0) BN_JOBS.splice(i, 1); bnPlace(); bnPanel(); toast("Đã hủy tải lên.", "ok");
}
/* ---------- bảng tiến trình (góc phải trên) ---------- */
function bnRowHtml(j) {
  const t = esc(bnShort(j.title)), id = esc(j.id), x = `<button type="button" class="mm-bnp-x" data-bna="${j.phase === "up" ? "cancel" : "dismiss"}" title="${j.phase === "up" ? "Hủy tải lên" : "Ẩn dòng này"}" aria-label="${j.phase === "up" ? "Hủy tải lên" : "Ẩn dòng này"}">✕</button>`;
  const e = j.phase === "proc" && j.sid ? bnProcMap().get(j.sid) : null, pp = e && e.prog > 0 ? Math.min(99, Math.round(e.prog)) : 0;
  if (j.phase === "up") return `<div class="mm-bnp-r" data-bnj="${id}"><div class="mm-bnp-h"><b>${t}</b>${x}</div><div class="mm-bnp-bar"><i style="width:${j.pct}%"></i></div><div class="mm-bnp-tx">${esc(bnUpText(j))}</div>${bnVisible(j) ? "" : `<div class="mm-bnp-n">Khung video nằm ở sơ đồ / map khác — vẫn đang tải bình thường.</div>`}</div>`;
  if (j.phase === "proc") return `<div class="mm-bnp-r" data-bnj="${id}"><div class="mm-bnp-h"><b>${t}</b>${x}</div><div class="mm-bnp-bar ind"><i${pp ? ` style="width:${pp}%"` : ""}></i></div><div class="mm-bnp-tx">${esc(bnProcText(j, pp))}</div></div>`;
  if (j.phase === "done") return `<div class="mm-bnp-r ok" data-bnj="${id}"><div class="mm-bnp-h"><b>${t}</b>${x}</div><div class="mm-bnp-tx">✓ Video đã xử lý xong, xem được rồi.</div><button type="button" class="mm-btn2 mm-bnp-go" data-bna="view">▶ Xem ngay</button></div>`;
  return `<div class="mm-bnp-r bad" data-bnj="${id}"><div class="mm-bnp-h"><b>${t}</b>${x}</div><div class="mm-bnp-tx">${esc(j.msg || "Chưa tải lên được.")}</div>${j.file ? `<button type="button" class="mm-btn2 mm-bnp-go" data-bna="retry">↻ Thử lại</button>` : ""}</div>`;
}
function bnPanel() {
  const main = q(".mm-main"); if (!main) return; const rows = BN_JOBS.filter((j) => !j.hidden);
  let el = bnPanelEl && bnPanelEl.isConnected ? bnPanelEl : null;
  if (!rows.length) { if (el) el.remove(); bnPanelEl = null; return; }
  if (!el) { el = document.createElement("div"); el.className = "mm-bnp"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); main.appendChild(el); bnPanelEl = el; el.addEventListener("click", bnPanelClick); }
  el.innerHTML = rows.map(bnRowHtml).join("");
}
function bnPanelClick(e) {
  const b = e.target.closest("[data-bna]"), r = e.target.closest("[data-bnj]"); if (!b || !r) return; const j = bnJob(r.dataset.bnj); if (!j) return; const a = b.dataset.bna;
  if (a === "cancel") bnCancel(j);
  else if (a === "retry") { if (j.file) bnRun(j); }
  else if (a === "view") bnView(j);
  else if (a === "dismiss") { if (j.phase === "proc") j.hidden = true; else { const i = BN_JOBS.indexOf(j); if (i >= 0) BN_JOBS.splice(i, 1); } bnPanel(); }
}
function bnView(j) { // chuyển tới video, cuộn vào giữa màn hình, chọn và phát
  if (S.doc && j.docId && S.doc.id !== j.docId) openMap(j.docId);
  if (S.doc && j.sheetId && bnSheetKey(S.doc) !== j.sheetId) switchSheet(j.sheetId);
  const s = vdGet(j.sid); if (!s) { toast("Không tìm thấy video này trên sơ đồ (có thể đã bị xóa).", "error"); return; }
  const k = S.view.k, W = S.cv.clientWidth, H = S.cv.clientHeight, l = S.view.x + s.x * k, t = S.view.y + s.y * k;
  if (l < 0 || t < 40 || l + s.w * k > W || t + s.h * k > H) { S.view.x = W / 2 - (s.x + s.w / 2) * k; S.view.y = H / 2 - (s.y + s.h / 2) * k; applyView(); touchView(); }
  if (S.mode !== "select") setMode("select"); foSelect(s.id); vdPlay(s.id);
  const i = BN_JOBS.indexOf(j); if (i >= 0) BN_JOBS.splice(i, 1); bnPanel();
}
/* quay lại sơ đồ có upload đang chạy / theo dõi: dựng lại khung + bảng */
function bnAfterOpen() { try { bnPlace(); bnPanel(); } catch (e) { console.error(e); } }
function bnWire(el) {
  const f = el.querySelector(".mm-vdlg-file"); if (!f) return;
  f.addEventListener("change", () => {
    const file = f.files && f.files[0]; f.value = ""; if (!file) return;
    const bad = bnCheckFile(file); if (bad) { toast(bad, "error"); return; }
    const pg = el.querySelector(".mm-vdlg-pg"), pt = pg.querySelector(".mm-vdlg-pt"); el._file = file; pg.hidden = false; pt.className = "mm-vdlg-pt ok";
    pt.textContent = "Đã chọn: " + (file.name || "video") + " (" + bnSize(file.size) + "). Bấm “Chèn video” để bắt đầu — video tải ngầm, bạn vẫn làm việc tiếp được.";
    const ok = el.querySelector(".mm-vdlg-ok"); if (ok) ok.focus();
  });
}
function bnPick(el) {
  const A = window.TisaAccount;
  if (!A.isUser()) { toast("Hãy đăng nhập tài khoản để tải video lên.", "error"); try { A.login(); } catch (e) {} return; }
  const f = el.querySelector(".mm-vdlg-file"); if (f) f.click();
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { bnCheckFile, bnAvail, bnQueue, BN_JOBS, bnTick });
/* ===================== Sao chép / dán / lớp / menu chuột phải (p7cm.js) =====================
   Áp dụng cho: đối tượng tự do (ảnh, video, hình, khung, nét vẽ, ô chữ) và nhánh (cả cây con).
   Phím tắt: Ctrl/⌘ + C, X, V, D; Ctrl/⌘ + ] / [ (lên / xuống 1 lớp), kèm Shift = lên trên cùng / xuống dưới cùng.
   Chuột phải (hoặc nhấn giữ trên màn hình cảm ứng) → menu. Kéo chuột phải vẫn là di chuyển bản đồ. */
const CM_MARK = "TISA-OBJ";
const cmIsMac = /Mac|iPhone|iPad/.test(navigator.platform || "");
const cmKey = (k) => (cmIsMac ? "⌘" : "Ctrl+") + k;
const cmGetStroke = (id) => (S.doc && id ? S.doc.strokes.find((s) => s.id === id) || null : null);

/* ---------- đối tượng đang chọn ---------- */
function cmTarget() {
  if (!S.doc) return null;
  if (S.fos && S.fos.size) { const ss = Array.from(S.fos).map(cmGetStroke).filter(Boolean); if (ss.length) return { type: "group", ss }; }
  if (S.fo) { const s = foCur(); if (s) return { type: "stroke", s }; }
  if (S.selText) { const t = getText(S.selText); if (t) return { type: "stroke", s: t }; }
  const ids = selIds(); if (ids.length) return { type: "node", ids };
  return null;
}
function cmShift(s, dx, dy) {
  if (s.k === "text" || foBoxK(s)) { s.x = fo2(s.x + dx); s.y = fo2(s.y + dy); }
  else if (Array.isArray(s.p)) s.p = s.p.map((p) => [fo1(p[0] + dx), fo1(p[1] + dy)]);
}
function cmBB(s) { const a = strokeBBox(s); return { x0: a[0][0], y0: a[0][1], x1: a[1][0], y1: a[1][1] }; }
const cmOv = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/* ---------- bộ nhớ tạm của ứng dụng ---------- */
function cmSysMark() { S.cbSys = false; try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(CM_MARK).then(() => { S.cbSys = true; }, () => {}); } catch (e) {} }
function cmNodeTree(id) {
  const n = S.doc.nodes[id], o = {};
  Object.keys(n).forEach((k) => { if (k === "id" || k === "ch" || k === "sd") return; o[k] = JSON.parse(JSON.stringify(n[k])); });
  o.ch = n.ch.map(cmNodeTree); return o;
}
function cmNodeIds(ids) { // chỉ giữ nhánh gốc của mỗi nhóm đã chọn, bỏ chủ đề trung tâm
  const set = new Set(ids); return ids.filter((id) => id !== S.doc.rootId && !(function up(x) { const p = S.P[x]; return p ? (set.has(p) || up(p)) : false; })(id));
}
function cmCopy(quiet) {
  const t = cmTarget(); if (!t) { toast("Hãy chọn một đối tượng hoặc nhánh trước"); return false; }
  if (t.type === "stroke") S.cb = { kind: "stroke", items: [JSON.parse(JSON.stringify(t.s))], n: 0 };
  else if (t.type === "group") S.cb = { kind: "stroke", items: t.ss.map((x) => JSON.parse(JSON.stringify(x))), n: 0 };
  else { const ids = cmNodeIds(t.ids); if (!ids.length) { toast("Không thể sao chép chủ đề trung tâm"); return false; } S.cb = { kind: "node", trees: ids.map(cmNodeTree), n: 0 }; }
  cmSysMark(); if (!quiet) toast("Đã sao chép — bấm Ctrl+V để dán", "ok"); return true;
}
function cmDeleteTarget(t) {
  if (t.type === "group") { const set = new Set(t.ss); pushUndo(); S.doc.strokes = flPrune(S.doc.strokes.filter((x) => !set.has(x))); gsClear(); if (S.vplay) t.ss.forEach((x) => S.vplay.delete(x.id)); refresh(); touch(); syncUI(); return; }
  if (t.type === "stroke") { if (t.s.k === "text") deleteText(t.s.id); else foDelete(); return; }
  const ids = cmNodeIds(t.ids); if (!ids.length) return; const N = S.doc.nodes; pushUndo();
  ids.forEach((id) => { if (!N[id]) return; const pid = S.P[id], p = pid ? N[pid] : null; subtreeIds(id).forEach((x) => delete N[x]); if (p) p.ch = p.ch.filter((c) => c !== id); });
  S.msel = null; S.mselOwner = null; reindex(); const keep = ids.map((id) => S.P[id]).find((p) => p && N[p]); S.sel = keep || S.doc.rootId; refresh(); touch(); syncUI();
}
function cmLock(t) { // khóa/mở khóa đối tượng (bấm lần nữa để mở); nhóm: khóa tất cả rồi bỏ chọn
  if (t.type === "group") { const n = foLockSet(t.ss, true); gsClear(); foSelect(null); syncUI(); toast(n ? "Đã khóa " + n + " đối tượng — không thể kéo nhầm" : "Không có gì để khóa", n ? "ok" : undefined); return; }
  if (t.type !== "stroke" || t.s.k === "text") return toast("Chỉ khóa được ảnh, hình, nét vẽ và video");
  foAction(foLocked(t.s) ? "unlock" : "lock");
}
function cmUnlockAll() { const all = S.doc.strokes.filter(foLocked); if (!all.length) return toast("Không có đối tượng nào đang khóa"); const n = foLockSet(all, false); toast("Đã mở khóa " + n + " đối tượng", "ok"); }
function cmCut() { const t = cmTarget(); if (!t) return; if (t.type === "stroke" && foLocked(t.s)) return foLockToast(); if (!cmCopy(true)) return; cmDeleteTarget(t); toast("Đã cắt — bấm Ctrl+V để dán", "ok"); }

/* ---------- dán ---------- */
function cmView() { const W = S.cv.clientWidth || 800, H = S.cv.clientHeight || 600, a = toMap(cvRect().left, cvRect().top), b = toMap(cvRect().left + W, cvRect().top + H); return { x0: a.x, y0: a.y, x1: b.x, y1: b.y }; }
function cmPasteStroke(at) {
  const cb = S.cb; if (!cb || cb.kind !== "stroke" || !S.doc || !cb.items || !cb.items.length) return false;
  const idm = new Map(); let cs = cb.items.map((o) => { const c = JSON.parse(JSON.stringify(o)); c.id = uid("s"); delete c.lk; idm.set(o.id, c.id); return c; });
  cs = cs.filter((c) => c.k !== "pc" || (idm.has(c.a) && idm.has(c.b))); cs.forEach((c) => { if (c.k === "pc") { c.a = idm.get(c.a); c.b = idm.get(c.b); } }); // mũi tên quy trình: chỉ dán khi cả hai hình cùng được dán
  if (!cs.length) return false;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; cs.forEach((c) => { if (c.k === "pc") return; const bb = cmBB(c); x0 = Math.min(x0, bb.x0); y0 = Math.min(y0, bb.y0); x1 = Math.max(x1, bb.x1); y1 = Math.max(y1, bb.y1); });
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let tx, ty; const V = cmView();
  if (at) { tx = at.x; ty = at.y; }
  else { cb.n = (cb.n || 0) + 1; tx = cx + 24 * cb.n; ty = cy + 24 * cb.n; if (tx < V.x0 || tx > V.x1 || ty < V.y0 || ty > V.y1) { tx = (V.x0 + V.x1) / 2; ty = (V.y0 + V.y1) / 2; } }
  cs.forEach((c) => { cmShift(c, tx - cx, ty - cy); if (c.k === "vid" && S.vplay) S.vplay.delete(c.id); });
  if (S.mode !== "select" && !(cs.length === 1 && (cs[0].k === "pen" || cs[0].k === "hl"))) setMode("select");
  stopEdit(true); stopTextEdit(true);
  pushUndo(); cs.forEach((c) => S.doc.strokes.push(c)); refresh(); touch();
  if (cs.length > 1) gsSet(cs.map((c) => c.id)); else if (cs[0].k === "text") selectText(cs[0].id); else foSelect(cs[0].id);
  toast("Đã dán", "ok"); return true;
}
function cmMakeNode(t, pid) {
  const N = S.doc.nodes, id = newNodeId(), n = { id, ch: [] };
  Object.keys(t).forEach((k) => { if (k !== "ch" && k !== "id") n[k] = JSON.parse(JSON.stringify(t[k])); });
  if (typeof n.t !== "string") n.t = "";
  N[id] = n;
  if (pid === S.doc.rootId) { if (!n.col) n.col = nextBranchColor(); n.sd = lighterSide(); }
  (t.ch || []).forEach((c) => n.ch.push(cmMakeNode(c, id)));
  return id;
}
function cmPasteNodes(parentId, afterId) {
  const cb = S.cb; if (!cb || cb.kind !== "node" || !S.doc) return false;
  const N = S.doc.nodes; let pid = parentId; if (!pid) { const ids = selIds(); pid = ids.length ? ids[ids.length - 1] : S.doc.rootId; } if (!N[pid]) pid = S.doc.rootId;
  pushUndo(); if (pid === S.doc.rootId) rootEnsure(); const P = N[pid]; const made = [];
  cb.trees.forEach((t) => { const id = cmMakeNode(t, pid); made.push(id); });
  if (afterId && P.ch.includes(afterId)) { P.ch.splice(P.ch.indexOf(afterId) + 1, 0, ...made); } else { made.forEach((id) => P.ch.push(id)); }
  delete P.cl; reindex(); S.msel = null; S.mselOwner = null; S.sel = made[0]; if (S.selText) selectText(null); if (S.fo) foSelect(null);
  refresh(); touch(); syncUI(); ensureVisible(made[0]); toast("Đã dán " + (made.length > 1 ? made.length + " nhánh" : "nhánh"), "ok"); return true;
}
/* Dán CHỮ từ nơi khác (Word, Zalo, web, ChatGPT…) vào nhánh đang chọn: mỗi dòng thành một nhánh con; dòng thụt lề / gạch đầu dòng thành cấp con. */
function cmPasteText(txt, toId) {
  const d = S.doc; if (!d) return false; const N = d.nodes;
  const to = toId && N[toId] ? toId : (S.sel && N[S.sel] ? S.sel : null);
  if (!to) { toast("Hãy bấm chọn một nhánh rồi dán — chữ sẽ thành nhánh con của nhánh đó"); return true; }
  const { forest, count } = olParse(txt); if (!count) return false;
  if (S.editing) stopEdit(true);
  pushUndo(); if (to === d.rootId) rootEnsure();
  const { first } = olInsertForest(forest, { t: to, pos: "child" }, false);
  reindex(); relayout(); S.sel = first; S.msel = null; S.mselOwner = null; S.rsel = null; if (S.selText) selectText(null); if (S.fo) foSelect(null);
  renderAll(); touch(); syncUI(); ensureVisible(first);
  toast("Đã dán " + (count > 1 ? count + " nhánh" : "1 nhánh") + " vào “" + clipText(N[to].t) + "”", "ok"); return true;
}
function clipText(t) { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > 22 ? t.slice(0, 21) + "…" : t || "nhánh"; }
/* đọc chữ từ bộ nhớ tạm của hệ thống (nút Dán trên cảm ứng, menu chuột phải) */
function cmPasteClipText(toId) {
  if (!(navigator.clipboard && navigator.clipboard.readText)) { toast("Trình duyệt này chưa cho đọc bộ nhớ tạm — hãy nhấn giữ rồi chọn Dán, hoặc dùng Ctrl+V", "error"); return; }
  navigator.clipboard.readText().then((t) => { t = String(t || ""); if (!t.trim() || t.trim() === CM_MARK) toast("Bộ nhớ tạm chưa có chữ để dán"); else cmPasteText(t, toId); })
    .catch(() => toast("Chưa được phép đọc bộ nhớ tạm — hãy cho phép khi trình duyệt hỏi, hoặc dùng Ctrl+V", "error"));
}
function cmPaste(at) {
  const cb = S.cb; if (!cb) { toast("Chưa có gì để dán — hãy sao chép (Ctrl+C) một đối tượng trước"); return false; }
  return cb.kind === "stroke" ? cmPasteStroke(at) : cmPasteNodes();
}
function cmDup() {
  const t = cmTarget(); if (!t) return;
  if (t.type === "stroke" || t.type === "group") { const keep = S.cb; S.cb = { kind: "stroke", items: (t.type === "group" ? t.ss : [t.s]).map((x) => JSON.parse(JSON.stringify(x))), n: 0 }; cmPasteStroke(); S.cb = keep; toast("Đã nhân đôi", "ok"); return; }
  const ids = cmNodeIds(t.ids); if (!ids.length) return toast("Không thể nhân đôi chủ đề trung tâm");
  const keep = S.cb; const last = ids[ids.length - 1], pid = S.P[last];
  S.cb = { kind: "node", trees: ids.map(cmNodeTree), n: 0 };
  if (!pid || !S.doc.nodes[pid]) { S.cb = keep; return toast("Ô tự do: hãy dùng Sao chép rồi Dán làm nhánh con"); }
  cmPasteNodes(pid, last); S.cb = keep;
}
/* sự kiện dán của hệ thống: trả về true nếu đã xử lý */
function cmOnPaste(e) {
  const txt = ((e.clipboardData && e.clipboardData.getData("text/plain")) || "").trim();
  if (txt && txt !== CM_MARK) {
    const p = vdParse(txt); if (p && !p.err && txt.indexOf("\n") < 0) { vdAdd(txt); return true; } // dán link video → nhúng
    if (!(S.cb && S.cbSys === false)) return cmPasteText(txt); // chữ copy từ nơi khác: nhánh đang chọn → tạo nhánh con (nhiều dòng / thụt lề → nhiều nhánh, có cấp bậc)
  }
  if (!S.cb) return false; return cmPaste();
}

/* ---------- thứ tự lớp ---------- */
function cmOrder(how) {
  const t = cmTarget(); if (!t) return;
  if (t.type === "node") { // nhánh: đưa lên trước / xuống sau trong nhóm cùng cấp
    const id = t.ids[t.ids.length - 1], pid = S.P[id], p = pid && S.doc.nodes[pid]; if (!p) return toast("Ô tự do không có thứ tự cùng cấp");
    const i = p.ch.indexOf(id), j = how === "front" ? 0 : how === "back" ? p.ch.length - 1 : how === "fwd" ? i - 1 : i + 1;
    if (j < 0 || j >= p.ch.length || j === i) return toast(j < i ? "Nhánh đã ở đầu nhóm" : "Nhánh đã ở cuối nhóm");
    pushUndo(); p.ch.splice(i, 1); p.ch.splice(j, 0, id); reindex(); refresh(); touch(); syncUI(); return;
  }
  if (t.type === "group") {
    const st = S.doc.strokes, sel = new Set(t.ss); let out;
    if (how === "front") out = st.filter((x) => !sel.has(x)).concat(st.filter((x) => sel.has(x)));
    else if (how === "back") out = st.filter((x) => sel.has(x)).concat(st.filter((x) => !sel.has(x)));
    else { out = st.slice(); if (how === "fwd") { for (let i = out.length - 2; i >= 0; i--) if (sel.has(out[i]) && !sel.has(out[i + 1])) { const x = out[i]; out[i] = out[i + 1]; out[i + 1] = x; } } else { for (let i = 1; i < out.length; i++) if (sel.has(out[i]) && !sel.has(out[i - 1])) { const x = out[i]; out[i] = out[i - 1]; out[i - 1] = x; } } }
    if (out.every((x, i) => x === st[i])) return toast("Các đối tượng đã ở vị trí đó");
    pushUndo(); S.doc.strokes = out; refresh(); touch(); gsDraw(); toast("Đã đổi thứ tự lớp", "ok"); return;
  }
  const s = t.s, st = S.doc.strokes, i = st.indexOf(s); if (i < 0) return; let j = i;
  if (how === "front") j = st.length - 1; else if (how === "back") j = 0;
  else {
    const bb = cmBB(s), d = how === "fwd" ? 1 : -1; j = -1;
    for (let k = i + d; k >= 0 && k < st.length; k += d) if (cmOv(bb, cmBB(st[k]))) { j = k; break; }
    if (j < 0) j = how === "fwd" ? st.length - 1 : 0; // không chồng lên cái nào → đưa hẳn lên/xuống
  }
  if (j === i) return toast(how === "front" || how === "fwd" ? "Đối tượng đã ở trên cùng" : "Đối tượng đã ở dưới cùng");
  pushUndo(); st.splice(i, 1); st.splice(j, 0, s); refresh(); touch(); if (S.fo) foDraw(); else drawTextSel();
  toast(how === "front" ? "Đã đưa lên trên cùng" : how === "back" ? "Đã đưa xuống dưới cùng" : how === "fwd" ? "Đã đưa lên 1 lớp" : "Đã đưa xuống 1 lớp", "ok");
}

/* ---------- phím tắt (gọi từ onKey khi giữ Ctrl/⌘ và không gõ chữ) ---------- */
function cmKeys(e) {
  if (!S.doc || S.present || S.tedit || S.editing) return false;
  const k = e.key, kl = k.toLowerCase(), has = !!cmTarget();
  if (kl === "c" && !e.shiftKey) { if (!has) return false; e.preventDefault(); cmCopy(); return true; }
  if (kl === "x" && !e.shiftKey) { if (!has) return false; e.preventDefault(); cmCut(); return true; }
  if (kl === "l" && !e.shiftKey) { const t = cmTarget(); if (!t || t.type === "node" || (t.type === "stroke" && t.s.k === "text")) return false; e.preventDefault(); cmLock(t); return true; }
  if (kl === "d" && !e.shiftKey) { e.preventDefault(); if (has) cmDup(); return true; }
  if (k === "]" || k === "}" || e.code === "BracketRight") { if (!has) return false; e.preventDefault(); cmOrder(e.shiftKey ? "front" : "fwd"); return true; }
  if (k === "[" || k === "{" || e.code === "BracketLeft") { if (!has) return false; e.preventDefault(); cmOrder(e.shiftKey ? "back" : "bwd"); return true; }
  return false; // Ctrl+V: để sự kiện "paste" xử lý (cmOnPaste)
}

/* ---------- menu chuột phải ---------- */
function cmClose() { const m = S.cmMenu; if (m) { m.remove(); S.cmMenu = null; return true; } return false; }
function cmItems(ctx) {
  const it = (a, label, key, extra) => Object.assign({ a, label, key }, extra || {});
  const sep = { sep: 1 }; const out = [];
  const hasCb = !!S.cb;
  if (ctx.type === "stroke") {
    const s = ctx.s; sqMenuItems(ctx, it, sep).forEach((x) => out.push(x));
    if (s.k === "vid") { const playing = S.vplay && S.vplay.has(s.id); out.push(it(playing ? "vstop" : "vplay", playing ? "Dừng video (về ảnh bìa)" : "Phát video"), it("vopen", "Mở video trong tab mới"), sep); }
    const lk = foLocked(s);
    if (s.k !== "text") out.push(it(lk ? "unlock" : "lock", lk ? "Mở khóa lớp" : "Khóa lớp (không kéo nhầm)", cmKey("L"), { hot: 1 }), sep);
    out.push(it("copy", "Sao chép", cmKey("C")), it("cut", "Cắt", cmKey("X"), { off: lk }), it("paste", "Dán", cmKey("V"), { off: !hasCb }), it("dup", "Nhân đôi", cmKey("D")), sep,
      it("fwd", "Lên 1 lớp", cmKey("]")), it("bwd", "Xuống 1 lớp", cmKey("[")), it("front", "Lên trên cùng", cmKey("⇧ ]")), it("back", "Xuống dưới cùng", cmKey("⇧ [")));
    if (foRotOK(s) && !lk) out.push(sep, it("rotr", "Xoay phải 90°"), it("rotl", "Xoay trái 90°"));
    out.push(sep, it("del", "Xóa", "Del", { danger: 1, off: lk }));
  } else if (ctx.type === "group") {
    sqMenuItems(ctx, it, sep).forEach((x) => out.push(x));
    out.push(it("lock", "Khóa " + ctx.ss.filter((x) => x.k !== "text").length + " đối tượng", cmKey("L"), { hot: 1 }), sep, it("copy", "Sao chép " + ctx.ss.length + " đối tượng", cmKey("C")), it("cut", "Cắt", cmKey("X")), it("paste", "Dán", cmKey("V"), { off: !hasCb }), it("dup", "Nhân đôi", cmKey("D")), sep,
      it("fwd", "Lên 1 lớp", cmKey("]")), it("bwd", "Xuống 1 lớp", cmKey("[")), it("front", "Lên trên cùng", cmKey("⇧ ]")), it("back", "Xuống dưới cùng", cmKey("⇧ [")), sep, it("del", "Xóa " + ctx.ss.length + " đối tượng", "Del", { danger: 1 }));
  } else if (ctx.type === "node") {
    const id = ctx.ids[ctx.ids.length - 1], n = S.doc.nodes[id], isRoot = id === S.doc.rootId, single = ctx.ids.length === 1;
    if (single) { out.push(it("addc", "Thêm nhánh con", "Tab")); if (!isRoot) out.push(it("adds", "Thêm nhánh cùng cấp", "Enter")); out.push(sep); }
    out.push(it("copy", "Sao chép" + (isRoot ? "" : " nhánh"), cmKey("C"), { off: isRoot }), it("cut", "Cắt", cmKey("X"), { off: isRoot }), it("paste", "Dán làm nhánh con", cmKey("V")), it("dup", "Nhân đôi", cmKey("D"), { off: isRoot || !S.P[id] }));
    if (!isRoot && S.P[id]) out.push(sep, it("fwd", "Đưa lên trước (cùng cấp)", cmKey("]")), it("bwd", "Đưa xuống sau (cùng cấp)", cmKey("[")));
    if (single && n && n.ch.length) out.push(it("fold", n.cl ? "Mở rộng nhánh" : "Thu gọn nhánh", "Space"));
    if (!isRoot) out.push(sep, it("del", "Xóa nhánh", "Del", { danger: 1 }));
  } else {
    const nl = S.doc.strokes.filter(foLocked).length;
    out.push(it("paste", "Dán tại đây", cmKey("V"), { off: !hasCb }), it("video", "Chèn video (YouTube / TikTok / Facebook)…"), sep, it("fit", "Vừa khung nhìn", cmKey("0")));
    if (nl) out.push(sep, it("unlockall", "Mở khóa tất cả (" + nl + ")"));
  }
  return out;
}
function cmRun(a, ctx, at) {
  cmClose();
  switch (a) {
    case "copy": cmCopy(); break; case "cut": cmCut(); break; case "dup": cmDup(); break;
    case "paste": if (ctx.type === "node") { if (S.cb && S.cb.kind === "node") cmPasteNodes(ctx.ids[ctx.ids.length - 1]); else cmPasteClipText(ctx.ids[ctx.ids.length - 1]); } else cmPaste(ctx.type === "empty" ? at : null); break;
    case "alL": case "alC": case "alR": case "alT": case "alM": case "alB": gsAlign(a); break;
    case "fwd": case "bwd": case "front": case "back": cmOrder(a); break;
    case "lock": case "unlock": cmLock(ctx.type === "group" ? { type: "group", ss: ctx.ss } : { type: "stroke", s: ctx.s }); break;
    case "unlockall": cmUnlockAll(); break;
    case "sqexp": case "sqedit": case "sqsel": case "flexp": case "flsel": sqMenuRun(a, ctx); break;
    case "rotr": foAction("rotr"); break; case "rotl": foAction("rotl"); break;
    case "del": if (ctx.type === "group") cmDeleteTarget({ type: "group", ss: ctx.ss }); else if (ctx.type === "node") deleteNode(ctx.ids.length > 1 ? null : ctx.ids[0]); else cmDeleteTarget({ type: "stroke", s: ctx.s }); break;
    case "vplay": vdPlay(ctx.s.id); break; case "vstop": vdStop(ctx.s.id); break;
    case "vopen": { const i = vdInfo(ctx.s); if (i) window.open(i.open, "_blank", "noopener"); break; }
    case "addc": addChild(ctx.ids[0]); break; case "adds": addSibling(ctx.ids[0]); break;
    case "fold": toggleCollapse(ctx.ids[0]); break;
    case "video": vdAsk(); break; case "fit": fitView(true, null, true); break;
  }
}
function cmOpen(cx, cy, hit) {
  cmClose(); if (!S.doc || S.present || S.olOn || S.mode !== "select" && !(hit && hit.kind === "stroke")) return;
  const m = toMap(cx, cy); let ctx = { type: "empty" };
  if (hit && hit.kind === "stroke" && S.fos && S.fos.has(hit.id)) { const ss = Array.from(S.fos).map(cmGetStroke).filter(Boolean); ctx = { type: "group", ss }; }
  else if (hit && hit.kind === "stroke") { const s = cmGetStroke(hit.id); if (s) { if (s.k === "text") selectText(s.id); else foSelect(s.id); ctx = { type: "stroke", s }; } }
  else if (hit && hit.kind === "node" && S.doc.nodes[hit.id]) { if (!(msActive() && S.msel.has(hit.id))) { if (S.selText) selectText(null); if (S.fo) foSelect(null); setSel(hit.id); } ctx = { type: "node", ids: selIds() }; }
  const items = cmItems(ctx); const main = q(".mm-main"), mr = main.getBoundingClientRect();
  const el = document.createElement("div"); el.className = "mm-cmenu"; el.setAttribute("role", "menu"); el.setAttribute("aria-label", "Menu thao tác");
  el.innerHTML = items.map((x, i) => (x.sep ? '<hr role="separator">' : `<button type="button" role="menuitem" data-i="${i}"${x.off ? " disabled" : ""} class="${x.danger ? "mm-cm-d" : ""}"><span>${esc(x.label)}</span>${x.key ? `<kbd>${esc(x.key)}</kbd>` : ""}</button>`)).join("");
  main.appendChild(el); S.cmMenu = el;
  const w = el.offsetWidth, h = el.offsetHeight; let x = cx - mr.left, y = cy - mr.top;
  if (x + w > mr.width - 8) x = Math.max(8, mr.width - w - 8); if (y + h > mr.height - 8) y = Math.max(8, mr.height - h - 8);
  el.style.left = x + "px"; el.style.top = y + "px";
  el.addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (!b || b.disabled) return; const x2 = items[+b.dataset.i]; if (x2 && x2.a) cmRun(x2.a, ctx, m); });
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  const f = el.querySelector("button:not([disabled])"); if (f) f.focus({ preventScroll: true });
}
function cmResolve(e) { // đối tượng dưới con trỏ
  const m = toMap(e.clientX, e.clientY); const tg = e.target;
  if (tg.closest && tg.closest(".mm-fosel, .mm-fob, .mm-panel, .mm-top, .mm-draw, .mm-tbar, .mm-zoom, .mm-cmenu")) return null;
  const ts = textAt(m.x, m.y); if (ts) return { kind: "stroke", id: ts.id };
  const fs = foHitAt(m.x, m.y, e.pointerType); if (fs) return { kind: "stroke", id: fs.id };
  const nd = tg.closest && tg.closest(".mm-node"); if (nd && nd.dataset.id) return { kind: "node", id: nd.dataset.id };
  return { kind: "none" };
}
function cmInit() {
  const down = (e) => {
    if (S.cmMenu && !(e.target.closest && e.target.closest(".mm-cmenu"))) cmClose();
    if (!S.doc || S.present || S.embed || !e.target.closest || !e.target.closest(".mm-svg")) return;
    if (e.pointerType === "mouse" && e.button === 2) { S.cmDown = { x: e.clientX, y: e.clientY, id: e.pointerId, hit: cmResolve(e) }; return; }
    if (e.pointerType === "touch" || e.pointerType === "pen") { // nhấn giữ = mở menu
      clearTimeout(S.cmLP); const d = { x: e.clientX, y: e.clientY, id: e.pointerId, hit: cmResolve(e) };
      if (!d.hit || d.hit.kind === "none") return;
      S.cmLPd = d; S.cmLP = setTimeout(() => { if (S.cmLPd === d && !S.gesture) { S.cmLPd = null; cmOpen(d.x, d.y, d.hit); } }, 650);
    }
  };
  const move = (e) => { const d = S.cmLPd; if (d && e.pointerId === d.id && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) { clearTimeout(S.cmLP); S.cmLPd = null; } };
  const up = (e) => {
    const d = S.cmDown; if (d && e.pointerId === d.id && e.button === 2) { S.cmDown = null; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) { const x = e.clientX, y = e.clientY, hit = d.hit; setTimeout(() => cmOpen(x, y, hit), 0); } }
    if (S.cmLPd && e.pointerId === S.cmLPd.id) { clearTimeout(S.cmLP); S.cmLPd = null; }
  };
  window.addEventListener("pointerdown", down, true); window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
  document.addEventListener("keydown", (e) => {
    const m = S.cmMenu; if (!m) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cmClose(); if (S.cv) S.cv.focus({ preventScroll: true }); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); e.stopPropagation(); const bs = Array.from(m.querySelectorAll("button:not([disabled])")); if (!bs.length) return;
      const i = bs.indexOf(document.activeElement); bs[(i + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus();
    }
  }, true);
  window.addEventListener("wheel", () => cmClose(), { passive: true, capture: true });
  window.addEventListener("resize", () => cmClose());
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { cmCopy, cmCut, cmPaste, cmDup, cmOrder, cmOpen, cmClose, cmTarget, cmOnPaste, cmItems });
/* ===================== Chọn nhiều đối tượng: di chuyển & phóng to / thu nhỏ cả nhóm (p7gs.js) =====================
   - Giữ ⌘/Ctrl + kéo chuột (kể cả khi bắt đầu trên một đối tượng) hoặc kéo trên nền = bôi chọn nhiều nhánh + đối tượng tự do.
   - ⌘/Ctrl hoặc Shift + bấm = thêm / bớt một đối tượng khỏi nhóm.
   - Nhóm (S.fos = Set id nét vẽ): kéo bất kỳ đối tượng trong nhóm để di chuyển cả nhóm (ô tự do đang chọn đi cùng);
     kéo 8 tay nắm của khung chung để phóng to / thu nhỏ (góc = giữ tỉ lệ, cạnh = kéo giãn một chiều).
   - Thanh nhỏ: sao chép, nhân đôi, lên/xuống lớp, căn lề, xóa. */
const GS_MIN = 20;
const gsList = () => (S.doc && S.fos ? Array.from(S.fos).map((id) => S.doc.strokes.find((s) => s.id === id)).filter(Boolean) : []);
function gsBox(list) {
  list = list || gsList(); if (!list.length) return null; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  list.forEach((s) => { const b = cmBB(s); x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1); });
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
function gsSet(ids) {
  ids = Array.from(new Set(ids)).filter((id) => S.doc && S.doc.strokes.some((s) => s.id === id && !s.lk)); /* vật đã khóa không vào nhóm */
  if (S.tedit) stopTextEdit(true); if (S.editing) stopEdit(true);
  if (S.selText) { S.selText = null; drawTextSel(); }
  if (S.fo) { S.fo = null; if (S.svgFo) S.svgFo.innerHTML = ""; foPlaceBar(); }
  S.fos = ids.length ? new Set(ids) : null; gsDraw(); syncUI();
}
function gsClear() { if (!S.fos) return; S.fos = null; gsDraw(); }
function gsToggle(id) {
  const cur = S.fos ? Array.from(S.fos) : S.fo ? [S.fo] : S.selText ? [S.selText] : [];
  const i = cur.indexOf(id); if (i >= 0) cur.splice(i, 1); else cur.push(id);
  if (cur.length === 0) { S.fos = null; if (S.fo) foSelect(null); if (S.selText) selectText(null); gsDraw(); syncUI(); }
  else if (cur.length === 1 && !S.sel && !S.msel) { S.fos = null; const s = cmGetStroke(cur[0]); if (s && s.k === "text") selectText(s.id); else foSelect(cur[0]); gsDraw(); }
  else gsSet(cur);
}
const gsOutlineOnly = (s) => { const i = foInfo(s); return !!(i && i.closed && !foFillOn(s)) || (s.k === "pn" && s.sh === "frame"); };
function gsInRect(s, x0, y0, x1, y1) { // đối tượng có nằm trong khung bôi không (khung rỗng lớn: phải bao trọn)
  const b = cmBB(s);
  if (gsOutlineOnly(s)) return b.x0 >= x0 && b.x1 <= x1 && b.y0 >= y0 && b.y1 <= y1;
  return b.x0 <= x1 && b.x1 >= x0 && b.y0 <= y1 && b.y1 >= y0;
}

/* ---------- vẽ khung chung ---------- */
function gsHandles(b) {
  const x1 = b.x + b.w, y1 = b.y + b.h, cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  return [["nw", b.x, b.y], ["ne", x1, b.y], ["se", x1, y1], ["sw", b.x, y1], ["n", cx, b.y], ["e", x1, cy], ["s", cx, y1], ["w", b.x, cy]].map((a) => ({ id: a[0], x: a[1], y: a[2] }));
}
function gsDraw() {
  const g = S.svgGs; if (!g) return;
  const list = gsList();
  if (S.fos && list.length !== S.fos.size) { S.fos = list.length ? new Set(list.map((s) => s.id)) : null; }
  if (!list.length || S.mode !== "select" || S.present || S.olOn) { g.innerHTML = ""; gsPlaceBar(); return; }
  const k = S.view.k, c = bgAccent("#2D9CDB"), sw = 1.6 / k, hs = (window.matchMedia("(pointer:coarse)").matches ? 13 : 10) / k, b = gsBox(list);
  let out = "";
  list.forEach((s) => { const q2 = cmBB(s); out += `<rect x="${fo2(q2.x0)}" y="${fo2(q2.y0)}" width="${fo2(q2.x1 - q2.x0)}" height="${fo2(q2.y1 - q2.y0)}" fill="${c}" fill-opacity=".06" stroke="${c}" stroke-opacity=".75" stroke-width="${fo2(sw)}" stroke-dasharray="${fo2(4 / k)} ${fo2(3 / k)}"/>`; });
  out += `<rect class="mm-gsbox" x="${fo2(b.x)}" y="${fo2(b.y)}" width="${fo2(b.w)}" height="${fo2(b.h)}" fill="none" stroke="${c}" stroke-width="${fo2(sw * 1.3)}"/>`;
  gsHandles(b).forEach((h) => { out += `<rect class="mm-gh" data-gh="${h.id}" x="${fo2(h.x - hs / 2)}" y="${fo2(h.y - hs / 2)}" width="${fo2(hs)}" height="${fo2(hs)}" rx="${fo2(2 / k)}" fill="#fff" stroke="${c}" stroke-width="${fo2(sw * 1.5)}"/>`; });
  g.innerHTML = out; gsPlaceBar();
}
const GS_CURSOR = { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize" };
function gsHandleAt(m, ptype) {
  const b = gsBox(); if (!b) return null; const k = S.view.k, base = ptype === "touch" || ptype === "pen" ? 20 : 11, small = Math.min(b.w, b.h) * k; let best = null, bd = 1e9;
  gsHandles(b).forEach((h) => { const edge = h.id.length === 1, r = edge ? Math.min(base, Math.max(5, small / 3)) : base; const d = Math.hypot(m.x - h.x, m.y - h.y) * k; if (d <= r && d < bd) { bd = d; best = h; } });
  return best;
}

/* ---------- thanh công cụ nhỏ ---------- */
function gsBarHtml() {
  const b = (a, t, c, ex) => `<button type="button" class="mm-gb${ex || ""}" data-gb="${a}" title="${t}" aria-label="${t}">${c}</button>`;
  const al = (a, t, p) => b(a, t, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">${p}</svg>`);
  return `<span class="mm-gb-n"></span>` + b("copy", "Sao chép (Ctrl+C)", "Sao chép") + b("dup", "Nhân đôi (Ctrl+D)", "Nhân đôi") + b("fwd", "Lên 1 lớp (Ctrl+])", "Lớp ↑") + b("bwd", "Xuống 1 lớp (Ctrl+[)", "Lớp ↓") + `<span class="mm-gb-sep"></span>` +
    al("alL", "Căn trái", '<path d="M4 4v16M8 8h12M8 14h8"/>') + al("alC", "Căn giữa ngang", '<path d="M12 4v16M5 8h14M7 14h10"/>') + al("alR", "Căn phải", '<path d="M20 4v16M4 8h12M8 14h8"/>') +
    al("alT", "Căn trên", '<path d="M4 4h16M8 8v12M14 8v8"/>') + al("alM", "Căn giữa dọc", '<path d="M4 12h16M8 5v14M14 7v10"/>') + al("alB", "Căn dưới", '<path d="M4 20h16M8 4v12M14 8v8"/>') + `<span class="mm-gb-sep"></span>` +
    b("seq", "Tạo quy trình các bước từ các ảnh đã chọn", "Tạo quy trình", " mm-gb-seq") + b("sqdl", "Tải hình quy trình này về máy", "Tải hình", " mm-gb-seq") + b("lock", "Khóa các đối tượng đã chọn (Ctrl+L)", "Khóa") + b("del", "Xóa (Delete)", "Xóa", " mm-gb-d") + b("off", "Bỏ chọn (Esc)", "✕");
}
function gsPlaceBar() {
  const bar = S.gsBar; if (!bar) return; const list = gsList();
  if (!list.length || S.mode !== "select" || S.present || S.olOn) { bar.hidden = true; return; }
  bar.hidden = false; bar.querySelector(".mm-gb-n").textContent = list.length + " đối tượng";
  const sqb = bar.querySelector('[data-gb="seq"]'); if (sqb) sqb.hidden = list.filter((s) => s.k === "img").length < 2;
  const sqd = bar.querySelector('[data-gb="sqdl"]'); if (sqd) sqd.hidden = !list.some((s) => s.k === "pn" && s.q === 1);
  const pn = q(".mm-panel"); let W = S.cv.clientWidth; if (pn && !pn.hidden && pn.offsetWidth) { const pl = pn.getBoundingClientRect().left - S.cv.getBoundingClientRect().left; if (pl > 200) W = Math.min(W, pl); }
  const b = gsBox(list), k = S.view.k, H = S.cv.clientHeight, bw = bar.offsetWidth, bh = bar.offsetHeight;
  const x0 = S.view.x + b.x * k, x1 = S.view.x + (b.x + b.w) * k, y0 = S.view.y + b.y * k, y1 = S.view.y + (b.y + b.h) * k;
  let x = (x0 + x1) / 2 - bw / 2, y = y0 - bh - 14; if (y < 64) y = y1 + 14; if (y + bh > H - 8) y = Math.max(64, Math.min(H - bh - 8, y0 + 8));
  x = Math.max(8, Math.min(W - bw - 8, x)); bar.style.left = Math.round(x) + "px"; bar.style.top = Math.round(y) + "px";
}
function gsAlign(a) {
  const list = gsList(); if (list.length < 2) return toast("Hãy chọn từ 2 đối tượng trở lên để căn lề"); const b = gsBox(list); pushUndo();
  list.forEach((s) => {
    const q2 = cmBB(s); let dx = 0, dy = 0;
    if (a === "alL") dx = b.x - q2.x0; else if (a === "alR") dx = b.x + b.w - q2.x1; else if (a === "alC") dx = b.x + b.w / 2 - (q2.x0 + q2.x1) / 2;
    else if (a === "alT") dy = b.y - q2.y0; else if (a === "alB") dy = b.y + b.h - q2.y1; else if (a === "alM") dy = b.y + b.h / 2 - (q2.y0 + q2.y1) / 2;
    cmShift(s, dx, dy);
  });
  refresh(); touch(); gsDraw(); syncUI();
}
function gsBarClick(e) {
  const b = e.target.closest && e.target.closest("[data-gb]"); if (!b) return; e.preventDefault(); const a = b.dataset.gb;
  if (a === "copy") cmCopy(); else if (a === "dup") cmDup(); else if (a === "fwd" || a === "bwd") cmOrder(a);
  else if (a === "lock") { const t = cmTarget(); if (t) cmLock(t); } else if (a === "del") { const t = cmTarget(); if (t) cmDeleteTarget(t); } else if (a === "off") gsClear(); else if (a === "seq") sqOpen(); else if (a === "sqdl") { const fr = gsList().find((s) => s.k === "pn" && s.q === 1); if (fr) sqExport(fr); } else gsAlign(a);
  if (S.cv) S.cv.focus({ preventScroll: true });
}

/* ---------- phóng to / thu nhỏ một đối tượng theo phép co giãn quanh điểm neo ---------- */
function gsScale(s, o, ax, ay, sx, sy) { // s: đối tượng hiện tại, o: bản chụp ban đầu
  if (s.k === "text") { s.x = fo2(ax + (o.x - ax) * sx); s.y = fo2(ay + (o.y - ay) * sy); s.fs = clamp(Math.round((o.fs || 28) * (sx + sy) / 2), 12, 300); return; }
  if (foBoxK(s)) { s.x = fo2(ax + (o.x - ax) * sx); s.y = fo2(ay + (o.y - ay) * sy); s.w = fo2(Math.max(GS_MIN, o.w * sx)); s.h = fo2(Math.max(GS_MIN, o.h * sy)); return; }
  if (Array.isArray(o.p)) s.p = o.p.map((p) => [fo1(ax + (p[0] - ax) * sx), fo1(ay + (p[1] - ay) * sy)]);
}
function gsHandleDown(e) {
  if (!S.fos || S.mode !== "select" || S.present) return false;
  const m = toMap(e.clientX, e.clientY), h = gsHandleAt(m, e.pointerType); if (!h) return false;
  e.preventDefault(); S.cv.focus({ preventScroll: true }); const b = gsBox(), list = gsList();
  const opp = { nw: ["se"], ne: ["sw"], se: ["nw"], sw: ["ne"], n: ["s"], s: ["n"], e: ["w"], w: ["e"] }[h.id][0];
  const hh = gsHandles(b).find((x) => x.id === opp);
  const ax = h.id === "n" || h.id === "s" ? b.x : hh.x, ay = h.id === "e" || h.id === "w" ? b.y : hh.y; // cạnh: giữ nguyên chiều còn lại
  S.gesture = { type: "gsresize", pid: e.pointerId, h: h.id, b0: b, ax, ay, hx: h.x, hy: h.y, off: { x: m.x - h.x, y: m.y - h.y }, sx: e.clientX, sy: e.clientY, moved: false, orig: new Map(list.map((s) => [s.id, JSON.parse(JSON.stringify(s))])) };
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {} return true;
}
function gsDown(e) { // bấm vào một đối tượng đang nằm trong nhóm → kéo cả nhóm
  if (!S.fos || !S.doc || S.mode !== "select" || S.present || (e.pointerType === "mouse" && e.button !== 0)) return false;
  const m = toMap(e.clientX, e.clientY), r = (e.pointerType === "touch" || e.pointerType === "pen" ? 11 : 6) / S.view.k; let hit = null;
  const st = S.doc.strokes;
  for (let i = st.length - 1; i >= 0 && !hit; i--) { const s = st[i]; if (!S.fos.has(s.id)) continue; if (s.k === "text" ? textAt(m.x, m.y) === s : foHit(s, m.x, m.y, r)) hit = s; }
  if (!hit) return false;
  e.preventDefault(); S.cv.focus({ preventScroll: true });
  if (e.pointerType === "mouse" && e.shiftKey) { gsToggle(hit.id); return true; }
  const list = gsList(); const fl = selIds().filter(isFloatRoot).map((id) => ({ id, ox: S.doc.nodes[id].fl.x, oy: S.doc.nodes[id].fl.y }));
  S.gesture = { type: "gsmove", pid: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, th: e.pointerType === "mouse" ? 3 : 6, orig: new Map(list.map((s) => [s.id, JSON.parse(JSON.stringify(s))])), fl, id: hit.id };
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {} return true;
}
function gsMove(e, g) {
  const k = S.view.k, list = gsList();
  if (g.type === "gsmove") {
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy; if (!g.moved) { if (Math.hypot(dx, dy) < g.th) return; g.moved = true; pushUndo(); }
    const ux = dx / k, uy = dy / k;
    list.forEach((s) => { const o = g.orig.get(s.id); if (!o) return; if (s.k === "text" || foBoxK(s)) { s.x = fo2(o.x + ux); s.y = fo2(o.y + uy); } else if (o.p) s.p = o.p.map((p) => [fo1(p[0] + ux), fo1(p[1] + uy)]); foRepaint(s); });
    if (g.fl.length) { const N = S.doc.nodes; g.fl.forEach((f) => { if (N[f.id]) N[f.id].fl = { x: Math.round(f.ox + ux), y: Math.round(f.oy + uy) }; }); refreshSoon(); }
    gsDraw(); return;
  }
  if (g.type === "gsresize") {
    if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 2) return; g.moved = true; pushUndo(); }
    const m = toMap(e.clientX, e.clientY), px = m.x - g.off.x, py = m.y - g.off.y, id = g.h, b = g.b0; let sx = 1, sy = 1;
    const dxh = g.hx - g.ax, dyh = g.hy - g.ay;
    if (id.length === 2) { const d2 = dxh * dxh + dyh * dyh; const sc = d2 ? ((px - g.ax) * dxh + (py - g.ay) * dyh) / d2 : 1; sx = sy = clamp(sc, Math.max(GS_MIN / Math.max(b.w, 1), GS_MIN / Math.max(b.h, 1)), 60); }
    else if (id === "e" || id === "w") sx = clamp(dxh ? (px - g.ax) / dxh : 1, GS_MIN / Math.max(b.w, 1), 60);
    else sy = clamp(dyh ? (py - g.ay) / dyh : 1, GS_MIN / Math.max(b.h, 1), 60);
    list.forEach((s) => { const o = g.orig.get(s.id); if (o) { gsScale(s, o, g.ax, g.ay, sx, sy); foRepaint(s); } });
    gsDraw();
  }
}
function gsEnd(e, g, cancelled) {
  if (g.moved) {
    if (cancelled) { gsList().forEach((s) => { const o = g.orig.get(s.id); if (o) { Object.keys(s).forEach((k) => { delete s[k]; }); Object.assign(s, JSON.parse(JSON.stringify(o))); } }); if (g.fl) { const N = S.doc.nodes; g.fl.forEach((f) => { if (N[f.id]) N[f.id].fl = { x: f.ox, y: f.oy }; }); } S.undo.pop(); refresh(); gsDraw(); syncUI(); return; }
    if (g.type === "gsmove" && g.fl && g.fl.length) refresh();
    relayout(); S.fmtKey = null; touch(); syncUI(); gsDraw(); if (g.type === "gsresize") refresh();
  }
}
/* ---------- phím (Delete, Esc, mũi tên) khi đang chọn nhóm ---------- */
function gsKey(e) {
  if (!S.fos || !S.fos.size) return false; const k = e.key;
  if (k === "Delete" || k === "Backspace") { e.preventDefault(); const t = cmTarget(); if (t) cmDeleteTarget(t); return true; }
  if (k === "Escape") { e.preventDefault(); gsClear(); syncUI(); return true; }
  if (k.indexOf("Arrow") === 0) {
    e.preventDefault(); const d = e.shiftKey ? 10 : 1; const dx = k === "ArrowLeft" ? -d : k === "ArrowRight" ? d : 0, dy = k === "ArrowUp" ? -d : k === "ArrowDown" ? d : 0;
    coalescedUndo("gsnudge"); gsList().forEach((s) => { cmShift(s, dx, dy); foRepaint(s); }); relayout(); touch(); gsDraw(); return true;
  }
  return false;
}
/* ---------- khung bôi chọn (dùng chung với p5x.js xmMove) ---------- */
function gsMarquee(g, x0, y0, x1, y1) { // trả về mảng id nét vẽ nằm trong khung (đã cộng nhóm cũ nếu giữ phím thêm)
  let ids = S.doc.strokes.filter((s) => !s.lk && gsInRect(s, x0, y0, x1, y1)).map((s) => s.id);
  if (g.add && g.baseS) { const set = new Set(g.baseS); ids.forEach((i) => set.add(i)); ids = Array.from(set); }
  return ids;
}
function gsApplyMarquee(g, nodeIds, strokeIds) {
  const keyS = strokeIds.join(","); if (keyS === g.keyS) return; g.keyS = keyS;
  if (!strokeIds.length) { if (g.hadS) { g.hadS = false; if (S.fos) gsClear(); if (S.fo) foSelect(null); if (S.selText) selectText(null); } return; }
  g.hadS = true;
  if (strokeIds.length === 1 && !nodeIds.length) { S.fos = null; gsDraw(); const s = cmGetStroke(strokeIds[0]); if (s && s.k === "text") selectText(s.id); else foSelect(s.id); }
  else gsSet(strokeIds);
}
function gsPick(e) { // đối tượng dưới con trỏ khi giữ ⌘/Ctrl bấm
  const m = toMap(e.clientX, e.clientY), r = 6 / S.view.k, st = S.doc.strokes;
  for (let i = st.length - 1; i >= 0; i--) { const s = st[i]; if (s.lk) continue; if (s.k === "text" ? textAt(m.x, m.y) === s : foHit(s, m.x, m.y, r)) return { kind: "stroke", id: s.id }; }
  const nd = e.target.closest && e.target.closest("[data-id]"); if (nd && nd.dataset.id) return { kind: "node", id: nd.dataset.id };
  return null;
}
function gsInit() {
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "mm-gsel"); g.style.pointerEvents = "none";
  (S.svgFo || S.svgTsel).after(g); S.svgGs = g;
  const main = q(".mm-main"); main.insertAdjacentHTML("beforeend", `<div class="mm-gbar" role="toolbar" aria-label="Nhóm đối tượng" hidden>${gsBarHtml()}</div>`);
  S.gsBar = main.querySelector(".mm-gbar"); S.gsBar.addEventListener("click", gsBarClick);
  S.gsBar.addEventListener("pointerdown", (e) => e.stopPropagation());
  S.svg.addEventListener("pointermove", (e) => { // con trỏ trên tay nắm
    if (S.gesture || e.pointerType !== "mouse" || !S.fos) return; const h = gsHandleAt(toMap(e.clientX, e.clientY), "mouse"); S.cv.style.cursor = h ? GS_CURSOR[h.id] : "";
  });
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { gsSet, gsClear, gsBox, gsList, gsToggle, gsAlign, gsDraw, gsHandleAt });
/* ===================== Ghi chú nhánh: bấm biểu tượng 📝 → bật thẻ ghi chú để xem (p7nt.js) ===================== */
function noteMain() { return q(".mm-main"); }
function noteOpen(id) {
  if (!S.doc || !S.doc.nodes[id] || !S.doc.nodes[id].note) return;
  noteClose(); S.notePop = id; if (S.sel !== id) setSel(id);
  const n = S.doc.nodes[id], el = document.createElement("div"); el.className = "mm-npop"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Ghi chú của nhánh");
  const title = (n.t || "").replace(/\s+/g, " ").trim() || "Nhánh";
  el.innerHTML = `<div class="mm-np-h"><span class="mm-np-ic" aria-hidden="true">${ico("note")}</span><div class="mm-np-tt"><small>Ghi chú</small><b>${esc(title.length > 60 ? title.slice(0, 58) + "…" : title)}</b></div><button type="button" class="mm-np-x" data-np="close" title="Đóng (Esc)" aria-label="Đóng ghi chú">${ico("close")}</button></div><div class="mm-np-b" tabindex="0">${esc(n.note)}</div><div class="mm-np-f"><button type="button" class="mm-np-edit" data-np="edit">Sửa ghi chú</button></div>`;
  noteMain().appendChild(el); S.noteEl = el; notePlace();
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-np]"); if (!b) return;
    if (b.dataset.np === "close") noteClose();
    else if (b.dataset.np === "edit") { const nid = S.notePop; noteClose(); if (nid && S.doc.nodes[nid]) { setSel(nid); S.panelOpen = true; syncUI(); const ta = q(".mm-note"); if (ta) ta.focus(); } }
  });
  requestAnimationFrame(() => { if (S.noteEl === el) el.classList.add("mm-np-on"); });
}
function noteClose() { if (S.noteEl) { S.noteEl.remove(); S.noteEl = null; } S.notePop = null; }
function notePlace() {
  const el = S.noteEl, id = S.notePop; if (!el) return;
  const n = S.doc && S.doc.nodes[id], l = S.L && S.L[id]; if (!n || !n.note || !l) { noteClose(); return; }
  const main = noteMain().getBoundingClientRect(), cv = cvRect(), v = S.view, k = v.k, ox = cv.left - main.left, oy = cv.top - main.top;
  const phone = main.width <= 760; el.classList.toggle("mm-np-sheet", phone); if (phone) { el.style.left = el.style.top = ""; return; }
  const pan = q(".mm-panel"), lim = pan && !pan.hidden ? Math.min(main.width - 8, pan.getBoundingClientRect().left - main.left - 8) : main.width - 8; /* không chồng lên bảng Định dạng nhánh */
  const W = Math.min(300, lim - 8); el.style.width = W + "px"; const H = el.offsetHeight;
  const nx0 = ox + v.x + l.x * k, nx1 = ox + v.x + (l.x + l.w) * k, ny0 = oy + v.y + l.y * k;
  let left = nx1 + 14; if (left + W > lim) left = nx0 - W - 14; if (left < 8) left = clamp(nx0, 8, Math.max(8, lim - W));
  let top = clamp(ny0 - 8, 62, Math.max(62, main.height - H - 70)); el.style.left = Math.round(left) + "px"; el.style.top = Math.round(top) + "px";
}
function noteView() { if (S.noteEl) notePlace(); }
function noteInit() {
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && S.noteEl) { e.preventDefault(); e.stopPropagation(); noteClose(); } }, true);
  document.addEventListener("pointerdown", (e) => { if (S.noteEl && !(e.target.closest && (e.target.closest(".mm-npop") || e.target.closest("[data-note]")))) noteClose(); }, true);
  new ResizeObserver(() => noteView()).observe(S.cv);
  if (window.__mmDbg) Object.assign(window.__mmDbg, { noteOpen, noteClose });
}
/* ===================== Trình chiếu (p7pr.js) =====================
   Chế độ dạy học: màn hình bắt đầu (kiểu chiếu + tuỳ chọn) → "sân khấu" với camera mượt, làm mờ phần còn lại, vòng sáng quanh nhánh đang nói,
   breadcrumb, thanh tiến độ, ghi chú giảng viên, thanh điều khiển tự ẩn, danh sách nhảy slide, laser, bút ghi chú tạm, đồng hồ, tự chạy, toàn màn hình.
   Không bao giờ sửa tài liệu: không pushUndo/touch, bút vẽ là canvas phủ lên, khung nhìn cũ được khôi phục khi thoát.
   S.present = { slides[], frames[], fi (khung hiện tại), i (slide), f (bước build), ops{id→độ mờ}, … }
   Móc nối ở file khác: dim()/relsSvg (độ mờ), bgPal/bgPaint/bgPost (nền tối: bgCur), touchView/saveNow (không lưu khung nhìn khi chiếu), openMap (prReset), onKey (presentKey → prKey). */
const PR_KEY = "mm-pres-opts";
const PR_DEF = { mode: "node", from: "start", build: false, dim: true, notes: true, dark: false, sec: 10 };
const PR_INK = ["#EF4444", "#FACC15", "#22C55E", "#38BDF8", "#FFFFFF"];
const PR_ICO = {
  first: "M6 5v14M18 6l-8 6 8 6z", prev: "m15 5-7 7 7 7", next: "m9 5 7 7-7 7", last: "M18 5v14M6 6l8 6-8 6z",
  play: "M8 5v14l11-7z", pause: "M8 5v14M16 5v14", fit: "M12 5v3M12 16v3M5 12h3M16 12h3M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  laser: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4",
  pen: "M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3", clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2",
  fs: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", fsx: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5", black: "M4 6h16v12H4z",
  help: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.4-1.1.9-1.1 1.7M12 16.7h.01", close: "M6 6l12 12M18 6 6 18",
  notes: "M5 4h14v12l-5 5H5zM14 21v-5h5M8 9h8M8 13h4", more: "M5 12h.01M12 12h.01M19 12h.01", trash: "M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13", check: "m5 12 5 5 9-10"
};
const pri = (n, sw) => `<svg viewBox="0 0 24 24" fill="${n === "black" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${sw || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PR_ICO[n]}"/></svg>`;
const PR = { built: false, opts: Object.assign({}, PR_DEF), sheetOpen: false, opener: null };
const prReduced = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
const prNm = (id) => { const n = S.doc.nodes[id]; return (n.ic ? n.ic + " " : "") + ((n.t || "").trim() || "(Nhánh trống)"); };
const prTxt = (id) => ((S.doc.nodes[id].t || "").trim() || "(Nhánh trống)");

/* ---------------- tuỳ chọn nhớ theo thiết bị ---------------- */
function prLoadOpts() {
  let o = {}; try { o = JSON.parse(localStorage.getItem(PR_KEY) || "{}") || {}; } catch (e) { o = {}; }
  const r = Object.assign({}, PR_DEF);
  if (["node", "level", "topic"].includes(o.mode)) r.mode = o.mode;
  if (o.from === "sel" || o.from === "start") r.from = o.from;
  ["build", "dim", "notes", "dark"].forEach((k) => { if (typeof o[k] === "boolean") r[k] = o[k]; });
  if ([5, 10, 20].includes(o.sec)) r.sec = o.sec;
  return r;
}
function prSaveOpts() { try { localStorage.setItem(PR_KEY, JSON.stringify(PR.opts)); } catch (e) {} }

/* ---------------- dựng danh sách slide ---------------- */
const prKids = (id) => { const n = S.doc.nodes[id]; return !n || n.cl ? [] : n.ch.filter((c) => S.L[c]); };
function prOrder() { const out = []; (function w(id) { out.push(id); prKids(id).forEach(w); })(S.doc.rootId); return out; }
function prPath(id) { const p = []; let c = id; while (c) { p.unshift(c); c = S.P[c]; } return p; }
function prSub(id, out, rd) { out = out || new Map(); rd = rd || 0; out.set(id, rd); prKids(id).forEach((c) => prSub(c, out, rd + 1)); return out; }
function prBuildSlides(o) {
  const root = S.doc.rootId, sl = [];
  if (o.mode === "level") {
    const by = {}; let mx = 0; Object.keys(S.L).forEach((id) => { const d = S.L[id].depth; (by[d] = by[d] || []).push(id); mx = Math.max(mx, d); });
    for (let d = 0; d <= mx; d++) {
      const ids = by[d] || []; const names = ids.map(prTxt);
      sl.push({ kind: "level", d, id: null, lvl: 0, nf: 1, title: d === 0 ? "Chủ đề trung tâm" : "Cấp " + d, sub: d === 0 ? prTxt(root) : names.length + " nhánh: " + names.slice(0, 3).join(", ") + (names.length > 3 ? "…" : "") });
    }
  } else if (o.mode === "topic") {
    sl.push({ kind: "over", id: null, lvl: 0, nf: 1, title: "Toàn bộ sơ đồ", sub: prTxt(root) });
    prKids(root).forEach((b) => { const sub = prSub(b); let mx = 0; sub.forEach((v) => { mx = Math.max(mx, v); }); sl.push({ kind: "topic", id: b, lvl: 1, nf: o.build ? mx + 1 : 1, title: prNm(b), sub: sub.size > 1 ? sub.size - 1 + " nhánh con" : "" }); });
  } else {
    prOrder().forEach((id) => sl.push({ kind: "node", id, lvl: S.L[id].depth, nf: 1, title: prNm(id), sub: "" }));
  }
  return sl;
}
function prFrames(slides) { const fr = []; slides.forEach((s, i) => { for (let f = 0; f < s.nf; f++) fr.push({ s: i, f }); }); return fr; }
function prFirstFrame(P, si) { return P.frames.findIndex((x) => x.s === si); }
function prSlideFor(o, selId) { // slide chứa nhánh đang chọn
  const slides = prBuildSlides(o); if (!selId || !S.L[selId]) return 0;
  if (o.mode === "level") return Math.min(S.L[selId].depth, slides.length - 1);
  if (o.mode === "topic") { const p = prPath(selId); const b = p[1]; const i = slides.findIndex((s) => s.id === b); return i < 0 ? 0 : i; }
  const i = slides.findIndex((s) => s.id === selId); return i < 0 ? 0 : i;
}

/* ---------------- độ mờ từng nhánh theo (slide, bước build) ---------------- */
function prOps(sl, f) {
  const P = S.present, L = S.L, ids = Object.keys(L), op = {}, dimOp = P.dim ? 0.18 : 1, famOp = P.dim ? 0.62 : 1, root = S.doc.rootId; let ring = null;
  if (sl.kind === "level") {
    ids.forEach((id) => { const d = L[id].depth; op[id] = d > sl.d ? 0 : d === sl.d ? 1 : (P.dim ? 0.7 : 1); });
  } else if (sl.kind === "over") {
    ids.forEach((id) => { op[id] = P.build && L[id].depth > 1 ? 0 : 1; });
  } else if (sl.kind === "node") {
    const id0 = sl.id;
    if (id0 === root) ids.forEach((id) => { op[id] = P.build && L[id].depth > 0 && P.orderSet.has(id) ? 0 : 1; });
    else {
      const si = P.order.indexOf(id0), seen = P.build ? new Set(P.order.slice(0, si + 1)) : null, anc = new Set(prPath(id0).slice(0, -1)), kids = new Set(prKids(id0));
      ids.forEach((id) => {
        if (!P.orderSet.has(id)) op[id] = dimOp; else if (seen && !seen.has(id)) op[id] = 0;
        else op[id] = id === id0 ? 1 : anc.has(id) || kids.has(id) ? famOp : dimOp;
      });
      ring = id0;
    }
  } else if (sl.kind === "topic") {
    const sub = prSub(sl.id);
    ids.forEach((id) => {
      if (sub.has(id)) op[id] = !P.build || sub.get(id) <= f ? 1 : 0;
      else if (id === root) op[id] = famOp; else if (!P.orderSet.has(id)) op[id] = dimOp; else op[id] = L[id].depth === 1 ? dimOp : (P.build ? 0 : dimOp);
    });
    ring = sl.id;
  }
  return { op, ring };
}
const prDim = (id) => { const P = S.present; if (!P || !P.ops) return ""; const v = P.ops[id]; return v == null || v >= 1 ? ` data-po="${id}"` : ` data-po="${id}" opacity="${v}"`; };
const prRelDim = (r) => { const P = S.present; if (!P || !P.ops) return ""; const v = Math.min(P.ops[r.a] == null ? 1 : P.ops[r.a], P.ops[r.b] == null ? 1 : P.ops[r.b]); return v >= 1 ? "" : ` opacity="${v}"`; };
function prApplyOps() {
  const P = S.present; if (!P || !P.ops) return;
  S.root.querySelectorAll("[data-po]").forEach((el) => { const v = P.ops[el.dataset.po]; const o = v == null ? 1 : v; el.style.opacity = String(o); el.setAttribute("opacity", String(o)); });
  S.root.querySelectorAll(".mm-rel[data-rid]").forEach((el) => {
    const r = relOf(el.dataset.rid); if (!r) return; const v = Math.min(P.ops[r.a] == null ? 1 : P.ops[r.a], P.ops[r.b] == null ? 1 : P.ops[r.b]);
    el.style.opacity = String(v); el.setAttribute("opacity", String(v));
  });
}
function prRing(id) {
  const P = S.present; if (!P || !P.ring) return; const g = P.ring, l = id && S.L[id];
  if (!l) { g.style.opacity = "0"; return; }
  const rx = (l.shape === "pill" ? Math.min(l.h / 2, 28) : l.shape === "rect" ? 5 : l.shape === "frame" ? 11 : 7) + 7, pad = 7;
  g.querySelectorAll("rect").forEach((r) => {
    const v = { x: l.x - pad, y: l.y - pad, width: l.w + pad * 2, height: l.h + pad * 2, rx };
    Object.keys(v).forEach((k) => { r.setAttribute(k, v[k]); r.style.setProperty(k, v[k] + "px"); });
  });
  g.style.opacity = "1";
}

/* ---------------- camera ---------------- */
function prBB(ids) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  ids.forEach((id) => { const l = S.L[id]; if (!l) return; x0 = Math.min(x0, l.x); y0 = Math.min(y0, l.y); x1 = Math.max(x1, l.x + l.w); y1 = Math.max(y1, l.y + l.h); });
  return x1 < x0 ? null : { x0: x0 - 10, y0: y0 - 10, x1: x1 + 10, y1: y1 + 10 };
}
function prInsets() {
  const r = cvRect(), W = r.width, H = r.height, ph = W < 600 || H < 460; let bottom = ph ? 84 : 92;
  const bar = q(".mm-pbar"); if (bar && !bar.hidden) { const br = bar.getBoundingClientRect(); if (br.height) bottom = Math.max(0, r.bottom - br.top) + 12; }
  const nt = PR.notesEl; if (nt && !nt.hidden) { const nr = nt.getBoundingClientRect(); if (nr.height) bottom = Math.max(bottom, r.bottom - nr.top + 12); }
  return { W, H, l: ph ? 12 : 28, r: ph ? 12 : 28, t: ph ? 54 : 64, b: bottom, ph };
}
function prTarget() {
  const P = S.present; if (!P) return null; const sl = P.slides[P.i], ins = prInsets(); if (!ins.W || !ins.H) return null;
  const rw = ins.W - ins.l - ins.r, rh = ins.H - ins.t - ins.b; if (rw < 40 || rh < 40) return null;
  const fit = (bb, pad) => { const w = bb.x1 - bb.x0 + pad * 2, h = bb.y1 - bb.y0 + pad * 2; return Math.min((rw * 0.92) / w, (rh * 0.92) / h); };
  let cands, floor, maxK, focusBB = null, pad = 14; // cands: các khung có thể chọn, ưu tiên khung cho nhiều ngữ cảnh nhất mà chữ vẫn đủ lớn (k ≥ floor)
  const fl = ins.ph ? 0.62 : 0.7, ctxFl = ins.ph ? 0.85 : 1;
  if (sl.kind === "level") { cands = [[prBB(Object.keys(S.L).filter((id) => S.L[id].depth <= sl.d)), 0.3]]; maxK = 1.5; }
  else if (sl.kind === "over") { cands = [[P.build ? prBB(Object.keys(S.L).filter((id) => S.L[id].depth <= 1)) : S.bbox, 0.15]]; maxK = 1.3; }
  else if (sl.kind === "node" && sl.id === S.doc.rootId) { cands = [[P.build ? prBB([sl.id]) : S.bbox, 0.15]]; maxK = P.build ? 2 : 1.3; }
  else if (sl.kind === "node") {
    const id = sl.id, par = S.P[id]; maxK = ins.ph ? 2 : 2.4; focusBB = prBB([id]);
    cands = [[prBB([id].concat(prKids(id))), fl], [focusBB, fl]];
    if (par && S.L[par]) cands.unshift([prBB([par].concat(prKids(par), prKids(id))), ctxFl]); // cả "gia đình": cha + anh chị em + con
  } else { const sub = Array.from(prSub(sl.id).keys()); cands = [[prBB(sub.concat([S.doc.rootId])), fl], [prBB(sub), fl]]; focusBB = prBB([sl.id]); maxK = ins.ph ? 2 : 2.4; }
  cands = cands.filter((c) => c[0]); if (!cands.length) return null;
  let bb = cands[cands.length - 1][0], k = null; floor = cands[cands.length - 1][1];
  for (const c of cands) { const kk = fit(c[0], pad); if (kk >= c[1]) { bb = c[0]; k = kk; break; } }
  if (k == null) { k = fit(bb, pad); const kf = focusBB ? fit(focusBB, 6) : floor; k = Math.max(k, Math.min(floor, kf)); }
  k = clamp(k, 0.15, maxK);
  const cx = ins.l + rw / 2, cy = ins.t + rh / 2, mx = (bb.x0 + bb.x1) / 2, my = (bb.y0 + bb.y1) / 2;
  const v = { k, x: cx - mx * k, y: cy - my * k };
  if (focusBB) { // nhánh đang nói luôn nằm trọn trong vùng nhìn thấy (không bị thanh điều khiển / ghi chú che)
    let x0 = v.x + focusBB.x0 * k, x1 = v.x + focusBB.x1 * k, y0 = v.y + focusBB.y0 * k, y1 = v.y + focusBB.y1 * k;
    if (x1 - x0 <= rw) { if (x0 < ins.l) v.x += ins.l - x0; else if (x1 > ins.W - ins.r) v.x -= x1 - (ins.W - ins.r); }
    if (y1 - y0 <= rh) { if (y0 < ins.t) v.y += ins.t - y0; else if (y1 > ins.H - ins.b) v.y -= y1 - (ins.H - ins.b); }
  }
  return v;
}
function prTweenTo(to, ms) {
  cancelAnimationFrame(tweenId);
  if (!ms || prReduced()) { S.view = { x: to.x, y: to.y, k: to.k }; applyView(); return; }
  const r = cvRect(), ax = r.width / 2, ay = r.height / 2, v0 = Object.assign({}, S.view);
  const m0 = { x: (ax - v0.x) / v0.k, y: (ay - v0.y) / v0.k }, m1 = { x: (ax - to.x) / to.k, y: (ay - to.y) / to.k }, l0 = Math.log(v0.k), l1 = Math.log(to.k), t0 = performance.now();
  const step = (t) => {
    const p = clamp((t - t0) / ms, 0, 1), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    const k = Math.exp(l0 + (l1 - l0) * e), mx = m0.x + (m1.x - m0.x) * e, my = m0.y + (m1.y - m0.y) * e;
    S.view = p >= 1 ? { x: to.x, y: to.y, k: to.k } : { k, x: ax - mx * k, y: ay - my * k }; applyView();
    if (p < 1) tweenId = requestAnimationFrame(step);
  };
  tweenId = requestAnimationFrame(step);
}
function prCamera(anim) { const to = prTarget(); if (to) prTweenTo(to, anim ? 620 : 0); }

/* ---------------- đi tới khung / slide ---------------- */
function prShow(fi, anim) {
  const P = S.present; if (!P) return; fi = clamp(fi, 0, P.frames.length - 1); P.fi = fi; const fr = P.frames[fi]; P.i = fr.s; P.f = fr.f;
  const sl = P.slides[P.i], o = prOps(sl, P.f); P.ops = o.op; P.focusId = o.ring; P.focus = new Set(Object.keys(o.op).filter((id) => o.op[id] >= 0.99));
  prApplyOps(); prRing(o.ring); prInkClear(); prUI(); prCamera(anim !== false); prAutoArm();
}
function prStep(d) { const P = S.present; if (!P) return; if (d > 0 && P.fi >= P.frames.length - 1) { if (P.auto) prAuto(false); prWake(); return; } prShow(P.fi + d, true); }
function prGoSlide(i) { const P = S.present; if (!P) return; i = clamp(i, 0, P.slides.length - 1); prShow(prFirstFrame(P, i), true); }
const presentGo = (i) => prGoSlide(i);
const presentStep = (d) => prStep(d);

/* ---------------- giao diện sân khấu ---------------- */
function prUI() {
  const P = S.present; if (!P) return; const sl = P.slides[P.i], n = P.slides.length, T = P.frames.length;
  // breadcrumb
  let path = [];
  if (sl.kind === "node" || sl.kind === "topic") path = prPath(sl.id).map(prTxt);
  else if (sl.kind === "level") path = sl.d === 0 ? [prTxt(S.doc.rootId)] : [S.doc.title, "Cấp " + sl.d];
  else path = [S.doc.title];
  const cw = cvRect().width, keep = cw < 420 ? 1 : cw < 620 ? 2 : 99; let shown = path, cut = false; if (path.length > keep) { shown = path.slice(-keep); cut = true; }
  PR.crumb.innerHTML = (cut ? '<li class="pr-cr-more">…</li>' : "") + shown.map((t, i) => `<li${i === shown.length - 1 ? ' aria-current="location"' : ""}><span>${esc(t)}</span></li>`).join("");
  PR.crumb.setAttribute("aria-label", "Vị trí: " + path.join(" › "));
  // đếm + tiến độ
  const c = PR.bar; c.querySelector(".pr-c1").textContent = String(P.i + 1); c.querySelector(".pr-c2").textContent = String(n);
  c.querySelector(".pr-sub").textContent = sl.nf > 1 ? "· " + (P.f + 1) + "/" + sl.nf : "";
  c.querySelector(".pr-count").setAttribute("aria-label", "Slide " + (P.i + 1) + " trên " + n + (sl.nf > 1 ? ", bước " + (P.f + 1) + "/" + sl.nf : "") + ". Mở danh sách slide");
  const pct = T > 1 ? ((P.fi + 1) / T) * 100 : 100; PR.prog.firstElementChild.style.width = pct + "%";
  PR.prog.setAttribute("aria-valuenow", String(P.i + 1)); PR.prog.setAttribute("aria-valuemax", String(n)); PR.prog.setAttribute("aria-valuetext", "Slide " + (P.i + 1) + " trên " + n);
  const dis = (act, v) => { const b = c.querySelector(`[data-pr="${act}"]`); if (b) { b.disabled = v; } };
  dis("first", P.fi <= 0); dis("prev", P.fi <= 0); dis("next", P.fi >= T - 1); dis("last", P.fi >= T - 1);
  PR.live.textContent = "Slide " + (P.i + 1) + " trên " + n + ": " + sl.title;
  PR.title.textContent = S.doc.title;
  // ghi chú giảng viên
  const note = sl.id && S.doc.nodes[sl.id] ? (S.doc.nodes[sl.id].note || "").trim() : "";
  P.noteTxt = note;
  if (note && P.notes) { PR.notesBody.innerHTML = prLinkify(note); PR.notesEl.hidden = false; PR.notesEl.scrollTop = 0; PR.notesBody.scrollTop = 0; } else PR.notesEl.hidden = true;
  const nb = c.querySelector('[data-pr="notes"]'); nb.setAttribute("aria-pressed", String(!!P.notes)); nb.classList.toggle("pr-has", !!note);
  PR.jump.querySelectorAll("[data-i]").forEach((b) => { const on = +b.dataset.i === P.i; b.setAttribute("aria-selected", String(on)); b.classList.toggle("pr-cur", on); });
  if (!PR.jump.hidden) prJumpScroll();
}
function prLinkify(t) { return esc(t).replace(/(https?:\/\/[^\s<]+)/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`); }
function prJumpBuild() {
  const P = S.present, ul = PR.jump.querySelector(".pr-jl");
  ul.innerHTML = P.slides.map((s, i) => `<button type="button" role="option" class="pr-ji" data-i="${i}" aria-selected="false" tabindex="-1" style="--lv:${P.mode === "node" ? Math.min(s.lvl, 5) : s.lvl}"><span class="pr-jn">${i + 1}</span><span class="pr-jt"><b>${esc(s.title)}</b>${s.sub ? `<small>${esc(s.sub)}</small>` : ""}</span>${s.nf > 1 ? `<em>${s.nf} bước</em>` : ""}</button>`).join("");
  PR.jump.querySelector(".pr-jh b").textContent = "Danh sách slide (" + P.slides.length + ")";
}
function prJumpScroll() { const cur = PR.jump.querySelector(".pr-cur"); if (cur) cur.scrollIntoView({ block: "nearest" }); }
function prJumpToggle(force) {
  const P = S.present; if (!P) return; const open = force == null ? PR.jump.hidden : force; prClosePops(open ? "jump" : null);
  PR.jump.hidden = !open; PR.bar.querySelector(".pr-count").setAttribute("aria-expanded", String(open));
  if (open) { prWake(); prJumpScroll(); const cur = PR.jump.querySelector(".pr-cur"); if (cur) { PR.jump.querySelectorAll(".pr-ji").forEach((b) => (b.tabIndex = -1)); cur.tabIndex = 0; cur.focus({ preventScroll: true }); } }
  else if (force === false || force == null) S.cv.focus({ preventScroll: true });
}
function prJumpKey(e) {
  const items = Array.from(PR.jump.querySelectorAll(".pr-ji")), cur = items.indexOf(document.activeElement), k = e.key;
  const go = (i) => { i = clamp(i, 0, items.length - 1); items.forEach((b) => (b.tabIndex = -1)); items[i].tabIndex = 0; items[i].focus({ preventScroll: false }); };
  if (k === "ArrowDown" || k === "ArrowRight") { e.preventDefault(); go(cur + 1); }
  else if (k === "ArrowUp" || k === "ArrowLeft") { e.preventDefault(); go(cur - 1); }
  else if (k === "Home") { e.preventDefault(); go(0); } else if (k === "End") { e.preventDefault(); go(items.length - 1); }
  else if (k === "PageDown") { e.preventDefault(); go(cur + 8); } else if (k === "PageUp") { e.preventDefault(); go(cur - 8); }
  else if (k === "Enter" || k === " ") { e.preventDefault(); if (cur >= 0) { const i = +items[cur].dataset.i; prJumpToggle(false); prGoSlide(i); } }
  else if (k === "g" || k === "G") { e.preventDefault(); prJumpToggle(false); }
  else if (k === "Tab") { e.preventDefault(); }
}
function prClosePops(except) { // trả true nếu có gì đó vừa được đóng
  let any = false;
  if (except !== "jump" && !PR.jump.hidden) { PR.jump.hidden = true; PR.bar.querySelector(".pr-count").setAttribute("aria-expanded", "false"); any = true; }
  if (except !== "help" && !PR.help.hidden) { PR.help.hidden = true; any = true; }
  if (except !== "menu" && !PR.menu.hidden) { PR.menu.hidden = true; any = true; }
  if (any && !except) S.cv.focus({ preventScroll: true });
  return any;
}
function prPopPlace(el, anchor) {
  const mr = q(".mm-main").getBoundingClientRect(), ar = anchor.getBoundingClientRect(), w = el.offsetWidth || 200;
  el.style.left = clamp(ar.left + ar.width / 2 - mr.left - w / 2, 8, Math.max(8, mr.width - w - 8)) + "px";
}

/* ---------------- tự ẩn thanh điều khiển ---------------- */
function prWake() {
  const P = S.present; if (!P) return; PR.main.classList.remove("pr-idle"); clearTimeout(P.idleT);
  P.idleT = setTimeout(() => {
    if (!S.present) return; const busy = !PR.jump.hidden || !PR.help.hidden || !PR.menu.hidden || PR.bar.matches(":hover") || PR.bar.classList.contains("pr-more-on") || !PR.pen.hidden && PR.pen.matches(":hover");
    if (busy) { prWake(); return; } PR.main.classList.add("pr-idle");
  }, 3000);
}

/* ---------------- đồng hồ ---------------- */
const prP2 = (n) => String(n).padStart(2, "0");
function prClockText() {
  const P = S.present; if (!P) return "";
  if (P.clock) { const d = new Date(); return prP2(d.getHours()) + ":" + prP2(d.getMinutes()); }
  const s = Math.floor((Date.now() - P.t0) / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return (h ? h + ":" + prP2(m) : prP2(m)) + ":" + prP2(s % 60);
}
function prTick() { const P = S.present; if (!P) return; PR.clock.textContent = prClockText(); PR.clock.title = P.clock ? "Giờ hiện tại — bấm để xem thời gian đã chiếu" : "Thời gian đã chiếu — bấm để xem giờ hiện tại"; }
function prTimerToggle(force) {
  const P = S.present; if (!P) return; P.timer = force == null ? !P.timer : force; PR.clock.hidden = !P.timer; prTick();
  const b = PR.bar.querySelector('[data-pr="timer"]'); b.setAttribute("aria-pressed", String(P.timer));
}

/* ---------------- tự chạy ---------------- */
function prAuto(on, sec) {
  const P = S.present; if (!P) return; clearTimeout(P.autoT); P.auto = !!on; if (sec) { P.sec = sec; PR.opts.sec = sec; prSaveOpts(); }
  const b = PR.bar.querySelector('[data-pr="auto"]'); b.setAttribute("aria-pressed", String(P.auto)); b.innerHTML = pri(P.auto ? "pause" : "play", P.auto ? 2.6 : 2); b.setAttribute("aria-label", P.auto ? "Tạm dừng tự chạy" : "Tự chạy"); b.title = P.auto ? "Tạm dừng tự chạy (A)" : "Tự chạy (A)";
  PR.menu.hidden = true; if (on) prAutoArm();
}
function prAutoArm() {
  const P = S.present; if (!P) return; clearTimeout(P.autoT); if (!P.auto) return;
  P.autoT = setTimeout(() => { if (!S.present || !S.present.auto) return; if (P.fi >= P.frames.length - 1) { prAuto(false); toast("Đã chiếu hết — tự chạy dừng lại", "ok"); return; } prShow(P.fi + 1, true); }, P.sec * 1000);
}
function prAutoClick(btn) {
  const P = S.present; if (P.auto) { prAuto(false); return; }
  prClosePops("menu"); PR.menu.hidden = !PR.menu.hidden; if (PR.menu.hidden) return;
  PR.menu.querySelectorAll("[data-sec]").forEach((b) => b.setAttribute("aria-checked", String(+b.dataset.sec === P.sec)));
  prPopPlace(PR.menu, btn); const f = PR.menu.querySelector('[aria-checked="true"]') || PR.menu.querySelector("button"); f && f.focus({ preventScroll: true });
}

/* ---------------- laser, bút, đen màn hình, toàn màn hình ---------------- */
function prLaser(on) {
  const P = S.present; if (!P) return; P.laser = on == null ? !P.laser : on; if (P.laser && P.pen) prPen(false);
  PR.main.classList.toggle("pr-laser-on", P.laser); if (!P.laser) PR.laser.hidden = true;
  PR.bar.querySelector('[data-pr="laser"]').setAttribute("aria-pressed", String(P.laser));
}
function prLaserAt(e) {
  const P = S.present; if (!P || !P.laser || P.pen) return; const mr = PR.main.getBoundingClientRect();
  if (e.target.closest && e.target.closest(".mm-pbar,.pr-jump,.pr-menu,.pr-pen,.pr-help,.pr-notes a")) { PR.laser.hidden = true; return; }
  PR.laser.hidden = false; PR.laser.style.transform = `translate(${e.clientX - mr.left}px,${e.clientY - mr.top}px)`;
}
function prPen(on) {
  const P = S.present; if (!P) return; P.pen = on == null ? !P.pen : on; if (P.pen && P.laser) prLaser(false);
  PR.main.classList.toggle("pr-pen-on", P.pen); PR.pen.hidden = !P.pen; PR.bar.querySelector('[data-pr="pen"]').setAttribute("aria-pressed", String(P.pen));
  if (P.pen) { prClosePops(); prInkSize(); }
}
function prInkSize() {
  const cv = PR.ink, mr = PR.main.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; const w = Math.round(mr.width * dpr), h = Math.round(mr.height * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = mr.width + "px"; cv.style.height = mr.height + "px"; prInkRedraw(); }
}
function prInkSeg(c, s, a, b) { c.strokeStyle = s.c; c.lineWidth = s.w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
function prInkRedraw() {
  const P = S.present; const cv = PR.ink, c = cv.getContext("2d"), dpr = window.devicePixelRatio || 1; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  if (!P) return; P.ink.forEach((s) => { c.strokeStyle = s.c; c.lineWidth = s.w; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); s.p.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); if (s.p.length === 1) c.lineTo(s.p[0][0] + 0.01, s.p[0][1]); c.stroke(); });
}
function prInkClear() { const P = S.present; if (!P) return; if (P.ink.length) { P.ink = []; prInkRedraw(); } PR.main.classList.remove("pr-has-ink"); }
function prInkDown(e) {
  const P = S.present; if (!P || !P.pen || (e.pointerType === "mouse" && e.button !== 0)) return; e.preventDefault(); e.stopPropagation();
  const mr = PR.main.getBoundingClientRect(); const s = { c: P.penColor, w: P.penW, p: [[e.clientX - mr.left, e.clientY - mr.top]] }; P.ink.push(s); P.cur = s; P.curId = e.pointerId;
  try { PR.ink.setPointerCapture(e.pointerId); } catch (x) {} prInkRedraw(); PR.main.classList.add("pr-has-ink");
}
function prInkMove(e) {
  const P = S.present; if (!P || !P.cur || e.pointerId !== P.curId) return; const mr = PR.main.getBoundingClientRect(), pt = [e.clientX - mr.left, e.clientY - mr.top], last = P.cur.p[P.cur.p.length - 1];
  if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 1.5) return; P.cur.p.push(pt); const c = PR.ink.getContext("2d"); prInkSeg(c, P.cur, last, pt);
}
function prInkUp(e) { const P = S.present; if (!P || !P.cur || e.pointerId !== P.curId) return; P.cur = null; }
function prBlack(on) {
  const P = S.present; if (!P) return; P.black = on == null ? !P.black : on; PR.black.hidden = !P.black;
  if (P.black) { prClosePops(); PR.black.focus({ preventScroll: true }); } else S.cv.focus({ preventScroll: true });
}
function prFullscreen() {
  const P = S.present; if (!P) return; const el = document.documentElement;
  const fail = () => toast("Trình duyệt này chưa cho phép toàn màn hình — trình chiếu vẫn đang phủ kín cửa sổ.", "error");
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) { const r = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (r && r.catch) r.catch(() => {}); P.fs = false; }
    else {
      const fn = el.requestFullscreen || el.webkitRequestFullscreen; if (!fn) { P.fsTried = true; return fail(); }
      P.fsTried = true; const r = fn.call(el); P.fs = true; if (r && r.catch) r.catch(() => { P.fs = false; fail(); });
    }
  } catch (e) { fail(); }
  prFsSync();
}
function prFsSync() {
  const P = S.present; if (!P) return; const on = !!(document.fullscreenElement || document.webkitFullscreenElement); const b = PR.bar.querySelector('[data-pr="fs"]');
  b.setAttribute("aria-pressed", String(on)); b.innerHTML = pri(on ? "fsx" : "fs"); b.title = (on ? "Thoát toàn màn hình" : "Toàn màn hình") + " (F)"; b.setAttribute("aria-label", on ? "Thoát toàn màn hình" : "Toàn màn hình");
}
function prHelp(force) { const P = S.present; if (!P) return; const open = force == null ? PR.help.hidden : force; prClosePops(open ? "help" : null); PR.help.hidden = !open; if (open) { prWake(); PR.help.querySelector("button").focus({ preventScroll: true }); } else S.cv.focus({ preventScroll: true }); }
function prNotes(force) { const P = S.present; if (!P) return; P.notes = force == null ? !P.notes : force; prUI(); prCamera(true); if (!P.noteTxt && P.notes) toast("Nhánh này chưa có ghi chú — thêm ghi chú trong bảng Định dạng nhánh.", "ok"); }

/* ---------------- phím tắt ---------------- */
function prKey(e) {
  const P = S.present; if (!P) return; const k = e.key, t = e.target, inUi = !!(t.closest && t.closest(".mm-pbar,.pr-menu,.pr-pen,.pr-help,.pr-notes"));
  prWake();
  if (P.black) { e.preventDefault(); prBlack(false); return; }
  if (k === "Escape") { e.preventDefault(); if (prClosePops()) return; prStop(); return; }
  if (t.closest && t.closest(".pr-jump")) { prJumpKey(e); return; }
  if ((k === "Enter" || k === " ") && t.tagName === "BUTTON" && inUi) return; // để nút tự bấm
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const kl = k.length === 1 ? k.toLowerCase() : k;
  if (!PR.help.hidden && k !== "?" ) { prHelp(false); if (k.length > 1 || kl === "?") return; }
  if (k === " " ) { e.preventDefault(); prStep(e.shiftKey ? -1 : 1); }
  else if (["ArrowRight", "ArrowDown", "PageDown", "Enter"].includes(k)) { e.preventDefault(); prStep(1); }
  else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); prStep(-1); }
  else if (k === "Home") { e.preventDefault(); prShow(0, true); }
  else if (k === "End") { e.preventDefault(); prShow(P.frames.length - 1, true); }
  else if (kl === "n") { e.preventDefault(); prNotes(); }
  else if (kl === "l") { e.preventDefault(); prLaser(); }
  else if (kl === "p") { e.preventDefault(); prPen(); }
  else if (kl === "f") { e.preventDefault(); prFullscreen(); }
  else if (kl === "b" || k === ".") { e.preventDefault(); prBlack(); }
  else if (kl === "g") { e.preventDefault(); prJumpToggle(); }
  else if (kl === "t") { e.preventDefault(); prTimerToggle(); }
  else if (kl === "a") { e.preventDefault(); if (P.auto) prAuto(false); else prAuto(true, P.sec); }
  else if (kl === "e") { e.preventDefault(); prInkClear(); }
  else if (kl === "0") { e.preventDefault(); prFit(); }
  else if (k === "?") { e.preventDefault(); prHelp(); }
}
function prFit() { const P = S.present; if (!P) return; const bb = S.bbox; if (!bb) return; const ins = prInsets(); const rw = ins.W - ins.l - ins.r, rh = ins.H - ins.t - ins.b; const k = clamp(Math.min(rw / (bb.x1 - bb.x0), rh / (bb.y1 - bb.y0)) * 0.96, 0.15, 1.3); prTweenTo({ k, x: ins.l + rw / 2 - ((bb.x0 + bb.x1) / 2) * k, y: ins.t + rh / 2 - ((bb.y0 + bb.y1) / 2) * k }, 620); toast("Đang xem cả sơ đồ — bấm → để quay lại slide", "ok"); }

/* ---------------- chạm / chuột trên sân khấu ---------------- */
function prDown(e) {
  const P = S.present; if (!P) return; e.stopPropagation(); prWake(); const tg = e.target;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  if (tg.closest && tg.closest("[data-link]")) { P.g = null; return; }
  P.g = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, tg };
  if (P.laser) prLaserAt(e);
  S.cv.focus({ preventScroll: true });
}
function prMoveCv(e) { const P = S.present; if (!P) return; if (P.g && e.pointerId === P.g.id) { P.g.dx = e.clientX - P.g.x; P.g.dy = e.clientY - P.g.y; } if (P.laser) prLaserAt(e); }
function prUp(e) {
  const P = S.present; if (!P) return; e.stopPropagation(); const g = P.g; P.g = null; if (!g || e.pointerId !== g.id) return;
  if (e.pointerType !== "mouse" && P.laser) setTimeout(() => { if (S.present && S.present.laser && e.pointerType !== "mouse") PR.laser.hidden = true; }, 500);
  const dx = e.clientX - g.x, dy = e.clientY - g.y, dt = performance.now() - g.t;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 900) { if (!P.laser) prStep(dx < 0 ? 1 : -1); return; }
  if (Math.hypot(dx, dy) > 12 || dt > 700) return;
  const tg = g.tg; if (tg.closest && tg.closest("[data-link]")) return;
  if (tg.closest && tg.closest("[data-note]")) { prNotes(); return; }
  if (P.laser) return;
  const nd = tg.closest && tg.closest("[data-id]");
  if (nd && P.mode !== "level") { const id = nd.dataset.id; const i = P.mode === "topic" ? P.slides.findIndex((s) => s.id === prPath(id)[1]) : P.slides.findIndex((s) => s.id === id); if (i >= 0 && P.ops[id] !== 0) { prGoSlide(i); return; } }
  const r = cvRect(), rx = (e.clientX - r.left) / r.width;
  if (rx < 1 / 3) prStep(-1); else if (rx > 2 / 3) prStep(1); else if (e.pointerType !== "mouse") { PR.main.classList.toggle("pr-idle"); if (!PR.main.classList.contains("pr-idle")) prWake(); }
}
function prWheel(e) { if (!S.present) return; e.preventDefault(); e.stopPropagation(); prWake(); }

/* ---------------- bảng bắt đầu ---------------- */
function prThumb(kind) {
  const g = "#FF6A3D", a = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"';
  if (kind === "node") return `<svg viewBox="0 0 72 44" aria-hidden="true"><path d="M14 22h14M44 12l-10 8M44 32l-10-8M44 12h14M44 32h14" ${a} opacity=".35"/><circle cx="12" cy="22" r="6" fill="currentColor" opacity=".35"/><circle cx="34" cy="22" r="7" fill="${g}"/><circle cx="34" cy="22" r="11" fill="none" stroke="${g}" stroke-width="2"/><circle cx="62" cy="12" r="5" fill="currentColor" opacity=".25"/><circle cx="62" cy="32" r="5" fill="currentColor" opacity=".25"/></svg>`;
  if (kind === "level") return `<svg viewBox="0 0 72 44" aria-hidden="true"><circle cx="9" cy="22" r="5" fill="currentColor" opacity=".35"/><path d="M14 22h10M24 22l8-10M24 22l8 10M24 22h8" ${a} opacity=".3"/><g fill="${g}"><circle cx="38" cy="10" r="5"/><circle cx="38" cy="22" r="5"/><circle cx="38" cy="34" r="5"/></g><g fill="currentColor" opacity=".18"><circle cx="62" cy="6" r="4"/><circle cx="62" cy="16" r="4"/><circle cx="62" cy="28" r="4"/><circle cx="62" cy="38" r="4"/></g></svg>`;
  return `<svg viewBox="0 0 72 44" aria-hidden="true"><circle cx="9" cy="22" r="5" fill="currentColor" opacity=".3"/><rect x="2" y="2" width="0" height="0"/><rect x="24" y="3" width="46" height="38" rx="9" fill="${g}" fill-opacity=".18" stroke="${g}" stroke-width="2"/><g fill="${g}"><circle cx="32" cy="22" r="5"/><circle cx="50" cy="12" r="4"/><circle cx="50" cy="32" r="4"/><circle cx="62" cy="9" r="3"/><circle cx="62" cy="18" r="3"/></g><path d="M14 22h13" ${a} opacity=".3"/></svg>`;
}
const PR_MODES = [
  ["node", "Từng nhánh", "Đi lần lượt qua từng nhánh theo thứ tự đọc, phóng to đúng nhánh đang nói."],
  ["level", "Theo cấp độ", "Hiện cấp 1, rồi cấp 2, cấp 3… cả sơ đồ lớn dần lên."],
  ["topic", "Từng chủ đề chính", "Mỗi chủ đề lớn là một slide, hiện trọn các nhánh con của nó."]
];
const PR_SW = [
  ["build", "Dần dần hiện nhánh con (build)", "Nhánh chưa tới lượt sẽ ẩn, hiện ra khi bạn bấm tiếp."],
  ["dim", "Làm mờ phần còn lại", "Chỉ nhánh đang nói rõ nét, phần khác mờ đi."],
  ["notes", "Hiện ghi chú giảng viên", "Hiện ghi chú của nhánh ở cuối màn hình (phím N để bật/tắt)."],
  ["dark", "Nền tối trình chiếu", "Đổi sang nền tối dễ nhìn trên máy chiếu / phòng tối."]
];
function prBuildSheet() {
  const back = document.createElement("div"); back.className = "pr-sheet-back"; back.hidden = true;
  back.innerHTML = `<div class="pr-sheet" role="dialog" aria-modal="true" aria-labelledby="pr-sh-t">
    <div class="pr-sh-grab" aria-hidden="true"></div>
    <header class="pr-sh-h"><div><h3 id="pr-sh-t">Trình chiếu</h3><p class="pr-sh-sub"></p></div><button type="button" class="pr-x" data-prs="cancel" aria-label="Đóng" title="Đóng (Esc)">${pri("close")}</button></header>
    <div class="pr-sh-b">
      <fieldset class="pr-fs pr-fs-from"><legend>Bắt đầu từ</legend><div class="pr-seg">
        <label><input type="radio" name="pr-from" value="start"><span>Đầu sơ đồ</span></label>
        <label><input type="radio" name="pr-from" value="sel"><span class="pr-seg-sel">Nhánh đang chọn</span></label></div></fieldset>
      <fieldset class="pr-fs pr-fs-styles"><legend>Kiểu chiếu</legend><div class="pr-styles">
        ${PR_MODES.map((m) => `<label class="pr-st"><input type="radio" name="pr-mode" value="${m[0]}"><span class="pr-st-in">${prThumb(m[0])}<b>${m[1]}</b><small>${m[2]}</small><em class="pr-n" data-n="${m[0]}"></em></span></label>`).join("")}</div></fieldset>
      <fieldset class="pr-fs pr-fs-opts"><legend>Tùy chọn</legend><div class="pr-sws">
        ${PR_SW.map((s) => `<label class="pr-sw"><input type="checkbox" role="switch" data-k="${s[0]}"><span class="pr-tr" aria-hidden="true"></span><span class="pr-sw-t"><b>${s[1]}</b><small data-hint="${s[0]}">${s[2]}</small></span></label>`).join("")}</div></fieldset>
    </div>
    <footer class="pr-sh-f"><button type="button" class="pr-btn-g" data-prs="cancel">Hủy</button><button type="button" class="pr-btn-p" data-prs="go">${pri("play", 2.2)}<span>Bắt đầu trình chiếu</span></button></footer>
  </div>`;
  q(".mm-main").appendChild(back); PR.sheet = back;
  back.addEventListener("pointerdown", (e) => { if (e.target === back) prCloseSheet(true); });
  back.addEventListener("click", (e) => { const b = e.target.closest("[data-prs]"); if (!b) return; if (b.dataset.prs === "cancel") prCloseSheet(true); else if (b.dataset.prs === "go") prStart(); });
  back.addEventListener("change", (e) => { prSheetRead(); prSheetSync(); });
  const stop = (e) => e.stopPropagation(); back.addEventListener("keyup", stop);
  back.addEventListener("keydown", (e) => {
    e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") { e.preventDefault(); prCloseSheet(true); return; }
    if (e.key === "Enter" && !(e.target.closest && e.target.closest('[data-prs="cancel"]'))) { e.preventDefault(); prStart(); return; }
    if (e.key === "Tab") { // giữ tiêu điểm trong hộp thoại
      const f = Array.from(back.querySelectorAll("input:not([disabled]),button:not([disabled])")).filter((x) => x.offsetParent !== null); if (!f.length) return;
      const a = document.activeElement, i = f.indexOf(a);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
    }
  });
}
function prSheetRead() {
  const o = PR.opts, b = PR.sheet; const m = b.querySelector('input[name="pr-mode"]:checked'); if (m) o.mode = m.value;
  const fr = b.querySelector('input[name="pr-from"]:checked'); if (fr) o.from = fr.value;
  b.querySelectorAll("[data-k]").forEach((i) => { o[i.dataset.k] = i.checked; });
}
function prSelId() { return S.sel && S.doc.nodes[S.sel] && S.L[S.sel] ? S.sel : null; }
function prSheetSync() {
  const o = PR.opts, b = PR.sheet, sel = prSelId(), hasSel = !!sel && sel !== S.doc.rootId;
  b.querySelectorAll('input[name="pr-mode"]').forEach((i) => { i.checked = i.value === o.mode; });
  const eff = o.from === "sel" && hasSel ? "sel" : "start";
  b.querySelectorAll('input[name="pr-from"]').forEach((i) => { i.checked = i.value === eff; if (i.value === "sel") i.disabled = !hasSel; });
  b.querySelector(".pr-seg-sel").innerHTML = hasSel ? 'Nhánh đang chọn <small>' + esc(prTxt(sel)) + "</small>" : 'Nhánh đang chọn <small>chưa chọn nhánh nào</small>';
  b.querySelectorAll("[data-k]").forEach((i) => { i.checked = !!o[i.dataset.k]; });
  const lv = o.mode === "level"; const bi = b.querySelector('[data-k="build"]'); bi.disabled = lv; bi.closest(".pr-sw").classList.toggle("pr-off", lv);
  b.querySelector('[data-hint="build"]').textContent = lv ? "Kiểu “Theo cấp độ” đã hiện dần từng cấp rồi." : PR_SW[0][2];
  PR_MODES.forEach((m) => { const n = prBuildSlides({ mode: m[0], build: m[0] === "level" ? false : o.build }); const fr = prFrames(n).length; b.querySelector(`[data-n="${m[0]}"]`).textContent = n.length + " slide" + (fr > n.length ? " · " + fr + " bước" : ""); });
  b.querySelector(".pr-sh-sub").textContent = S.doc.title + " · " + Object.keys(S.L).length + " nhánh";
}
function prOpenSheet() {
  if (S.present || !S.doc || !PR.built) return;
  if (rootHidden()) return toast("Hãy tạo chủ đề trung tâm (nháy đúp vào khung) trước khi trình chiếu", "info");
  stopEdit(true); if (S.tedit) stopTextEdit(true); closeMenus(); PR.opts = prLoadOpts();
  PR.opener = document.activeElement; PR.sheetOpen = true; prSheetSync(); PR.sheet.hidden = false;
  const p = PR.sheet.querySelector(".pr-btn-p"); p.focus({ preventScroll: true });
}
function prCloseSheet(refocus) {
  if (!PR.sheetOpen) return; PR.sheetOpen = false; PR.sheet.hidden = true;
  if (refocus) { try { (PR.opener && PR.opener.isConnected ? PR.opener : S.cv).focus({ preventScroll: true }); } catch (e) {} }
}

/* ---------------- bắt đầu / kết thúc ---------------- */
function prStart() {
  if (S.present || !S.doc) return; prSheetRead(); const o = Object.assign({}, PR.opts); prSaveOpts();
  const sel0 = prSelId(), prev = { view: Object.assign({}, S.view), sel: S.sel, msel: S.msel, mselOwner: S.mselOwner, rsel: S.rsel, selText: S.selText, mode: S.mode, ol: !!S.olOn, side: S.sideOpen, panel: S.panelOpen };
  prCloseSheet(false);
  if (S.olOn) setOutlineView(false);
  if (S.mode === "draw") setMode("select");
  stopEdit(true); if (S.tedit) stopTextEdit(true); closeMenus();
  if (!Object.keys(S.L).length) relayout();
  const slides = prBuildSlides(o), frames = prFrames(slides);
  const order = prOrder();
  const P = S.present = { i: 0, f: 0, fi: 0, prev, mode: o.mode, slides, frames, build: o.mode === "level" ? false : o.build, dim: o.dim, notes: o.notes, dark: o.dark, order, orderSet: new Set(order), ops: null, ring: null,
    t0: Date.now(), timer: false, clock: false, auto: false, sec: o.sec, laser: false, pen: false, black: false, fs: false, fsTried: false, ink: [], penColor: PR_INK[0], penW: 4, g: null, idleT: 0, autoT: 0, noteTxt: "" };
  P.side = prev.side;
  S.sel = null; S.msel = null; S.mselOwner = null; S.rsel = null; S.selText = null;
  const start = o.from === "sel" && sel0 && sel0 !== S.doc.rootId ? prSlideFor(o, sel0) : 0;
  const sl0 = P.slides[start]; const o0 = prOps(sl0, 0); P.ops = o0.op;
  PR.stage.hidden = false; PR.main.classList.remove("pr-idle", "pr-laser-on", "pr-pen-on", "pr-has-ink");
  const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.setAttribute("class", "pr-ring-g"); g.style.opacity = "0";
  g.innerHTML = '<rect class="pr-ring-glow" fill="none"/><rect class="pr-ring" fill="none"/>'; S.svgWorld.appendChild(g); P.ring = g;
  PR.bar.querySelector('[data-pr="timer"]').setAttribute("aria-pressed", "false"); PR.clock.hidden = true; PR.black.hidden = true; PR.pen.hidden = true; PR.laser.hidden = true;
  PR.bar.classList.remove("pr-more-on"); PR.main.classList.remove("pr-more-open"); PR.bar.querySelector('[data-pr="more"]').setAttribute("aria-expanded", "false");
  prPenSync(); prAuto(false); prJumpBuild(); prFsSync();
  renderAll(); syncUI(); // renderAll: ẩn vùng chọn + áp độ mờ ngay từ đầu; syncUI: hiện .mm-pbar, lớp mm-present
  prInkSize(); P.tick = setInterval(prTick, 1000); prTick();
  prShow(prFirstFrame(P, start), true); prWake();
  S.cv.focus({ preventScroll: true });
}
function prCleanup() {
  const P = S.present; if (!P) return;
  clearTimeout(P.idleT); clearTimeout(P.autoT); clearInterval(P.tick); cancelAnimationFrame(tweenId);
  if (P.ring && P.ring.parentNode) P.ring.parentNode.removeChild(P.ring);
  PR.stage.hidden = true; PR.jump.hidden = true; PR.help.hidden = true; PR.menu.hidden = true; PR.pen.hidden = true; PR.black.hidden = true; PR.laser.hidden = true; PR.notesEl.hidden = true;
  PR.main.classList.remove("pr-idle", "pr-laser-on", "pr-pen-on", "pr-has-ink", "pr-more-open");
  if (P.fs && (document.fullscreenElement || document.webkitFullscreenElement)) { try { const r = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  S.root.querySelectorAll("[data-po]").forEach((el) => { el.style.opacity = ""; });
}
function prReset() { if (S.present) { prCleanup(); S.present = null; } }
function prStop() {
  const P = S.present; if (!P) return; const pv = P.prev; prCleanup(); S.present = null;
  S.sel = pv.sel && S.doc.nodes[pv.sel] ? pv.sel : null; S.msel = pv.msel; S.mselOwner = pv.mselOwner; S.rsel = pv.rsel; S.selText = pv.selText && getText(pv.selText) ? pv.selText : null;
  renderAll(); syncUI();
  if (pv.mode === "draw") setMode("draw");
  if (pv.ol) setOutlineView(true);
  try { S.cv.focus({ preventScroll: true }); } catch (e) {}
  setTimeout(() => { if (!S.present) tweenView(pv.view, 320); }, 60);
}
/* nền tối trình chiếu: giả lập doc.bg tối chỉ khi đang chiếu (không ghi vào tài liệu) */
function bgCur() {
  const b = S.doc && S.doc.bg, P = S.present;
  if (!P || !P.dark) return b; if (b && b.c && bgIsDark(b.c)) return b;
  return { p: b ? b.p : "dots", c: "#17150F", k: b && b.k && bgIsDark(b.c || "#17150F") ? b.k : null };
}

/* ---------------- dựng giao diện (gọi từ init) ---------------- */
function prInit() {
  const main = q(".mm-main"), bar = q(".mm-pbar"); if (!main || !bar || PR.built) return;
  PR.main = main; PR.bar = bar; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Điều khiển trình chiếu"); bar.classList.add("pr-bar");
  const pb = (act, icon, label, key, ex) => `<button type="button" class="pr-b" data-pr="${act}" title="${label}${key ? " (" + key + ")" : ""}" aria-label="${label}"${ex || ""}>${pri(icon)}</button>`;
  bar.innerHTML = `<div class="pr-nav" role="group" aria-label="Chuyển slide">${pb("first", "first", "Slide đầu", "Home")}${pb("prev", "prev", "Slide trước", "←")}<button type="button" class="pr-count" data-pr="jump" aria-haspopup="listbox" aria-expanded="false" title="Danh sách slide (G)"><b class="pr-c1">1</b> / <span class="pr-c2">1</span><i class="pr-sub"></i></button>${pb("next", "next", "Slide sau", "→")}${pb("last", "last", "Slide cuối", "End")}</div>
    <span class="pr-sep" aria-hidden="true"></span>
    <div class="pr-tools" role="group" aria-label="Công cụ trình bày">${pb("auto", "play", "Tự chạy", "A", ' aria-pressed="false" aria-haspopup="menu"')}${pb("fit", "fit", "Xem cả sơ đồ", "0")}${pb("laser", "laser", "Con trỏ laser", "L", ' aria-pressed="false"')}${pb("pen", "pen", "Bút ghi chú tạm", "P", ' aria-pressed="false"')}${pb("timer", "clock", "Đồng hồ", "T", ' aria-pressed="false"')}${pb("notes", "notes", "Ghi chú giảng viên", "N", ' aria-pressed="true"')}${pb("fs", "fs", "Toàn màn hình", "F", ' aria-pressed="false"')}${pb("black", "black", "Màn hình đen", "B")}${pb("help", "help", "Phím tắt", "?")}</div>
    <button type="button" class="pr-b pr-more" data-pr="more" title="Thêm công cụ" aria-label="Thêm công cụ" aria-expanded="false">${pri("more", 3)}</button>
    <span class="pr-sep pr-sep2" aria-hidden="true"></span>
    <button type="button" class="pr-b pr-exit" data-pr="exit" title="Thoát trình chiếu (Esc)" aria-label="Thoát trình chiếu">${pri("close")}<span>Thoát</span></button>`;
  const stage = document.createElement("div"); stage.className = "pr-stage"; stage.hidden = true; PR.stage = stage;
  stage.innerHTML = `<div class="pr-top"><nav class="pr-crumb-w" aria-label="Vị trí hiện tại"><ol class="pr-crumb"></ol></nav><div class="pr-chips"><span class="pr-title"></span><button type="button" class="pr-clock" data-pr="clockmode" hidden title="Thời gian đã chiếu">00:00</button></div></div>
    <div class="pr-notes" hidden role="region" aria-label="Ghi chú giảng viên" tabindex="0"><div class="pr-notes-h">${pri("notes", 2)}<b>Ghi chú giảng viên</b><button type="button" class="pr-x" data-pr="notes" aria-label="Ẩn ghi chú (N)" title="Ẩn ghi chú (N)">${pri("close")}</button></div><div class="pr-notes-b"></div></div>
    <canvas class="pr-ink" aria-hidden="true"></canvas>
    <div class="pr-laser" hidden aria-hidden="true"></div>
    <div class="pr-prog" role="progressbar" aria-label="Tiến độ trình chiếu" aria-valuemin="1" aria-valuenow="1" aria-valuemax="1"><i></i></div>
    <div class="pr-pen" hidden role="group" aria-label="Bút ghi chú tạm">${PR_INK.map((c, i) => `<button type="button" class="pr-pc" data-pc="${c}" style="--c:${c}" aria-label="Màu bút ${i + 1}" aria-pressed="false"></button>`).join("")}<span class="pr-sep" aria-hidden="true"></span>${[3, 6, 10].map((w, i) => `<button type="button" class="pr-pw" data-pw="${w}" aria-label="Nét ${["mảnh", "vừa", "dày"][i]}" aria-pressed="false"><i style="width:${w + 3}px;height:${w + 3}px"></i></button>`).join("")}<span class="pr-sep" aria-hidden="true"></span><button type="button" class="pr-pclr" data-pr="inkclear" title="Xóa hết nét vẽ (E)" aria-label="Xóa nét vẽ">${pri("trash", 2)}<span>Xóa nét</span></button><button type="button" class="pr-pclr" data-pr="pen" aria-label="Xong, tắt bút" title="Tắt bút (P)">${pri("check", 2.4)}<span>Xong</span></button></div>
    <div class="pr-menu" hidden role="menu" aria-label="Tự chạy"><div class="pr-menu-h">Tự chuyển slide mỗi</div>${[5, 10, 20].map((s) => `<button type="button" role="menuitemradio" data-sec="${s}" aria-checked="false">${s} giây</button>`).join("")}</div>
    <div class="pr-jump" hidden role="dialog" aria-label="Danh sách slide"><div class="pr-jh"><b>Danh sách slide</b><button type="button" class="pr-x" data-pr="jump" aria-label="Đóng danh sách" title="Đóng (Esc)">${pri("close")}</button></div><div class="pr-jl" role="listbox" aria-label="Các slide"></div></div>
    <div class="pr-help" hidden role="dialog" aria-label="Phím tắt trình chiếu"><div class="pr-jh"><b>Phím tắt &amp; cử chỉ</b><button type="button" class="pr-x" data-pr="help" aria-label="Đóng" title="Đóng (Esc)">${pri("close")}</button></div>
      <div class="pr-hg"><div><h5>Chuyển slide</h5><p><kbd>→</kbd> <kbd>↓</kbd> <kbd>Space</kbd> <kbd>PgDn</kbd> tiếp</p><p><kbd>←</kbd> <kbd>↑</kbd> <kbd>Shift+Space</kbd> <kbd>PgUp</kbd> lùi</p><p><kbd>Home</kbd> <kbd>End</kbd> đầu / cuối</p><p><kbd>G</kbd> danh sách slide</p><p>Vuốt trái/phải · chạm 1/3 màn hình bên phải/trái</p></div>
      <div><h5>Công cụ</h5><p><kbd>N</kbd> ghi chú giảng viên</p><p><kbd>L</kbd> laser · <kbd>P</kbd> bút · <kbd>E</kbd> xóa nét</p><p><kbd>A</kbd> tự chạy · <kbd>T</kbd> đồng hồ</p><p><kbd>0</kbd> xem cả sơ đồ</p><p><kbd>F</kbd> toàn màn hình · <kbd>B</kbd> màn hình đen</p><p><kbd>Esc</kbd> thoát · <kbd>?</kbd> bảng này</p></div></div></div>
    <div class="pr-black" hidden tabindex="-1" role="button" aria-label="Màn hình đen — bấm để quay lại"></div>
    <div class="pr-live sr-only mm-sr" aria-live="polite"></div>`;
  main.appendChild(stage); stage.after(bar);
  PR.crumb = stage.querySelector(".pr-crumb"); PR.title = stage.querySelector(".pr-title"); PR.clock = stage.querySelector(".pr-clock"); PR.notesEl = stage.querySelector(".pr-notes"); PR.notesBody = stage.querySelector(".pr-notes-b");
  PR.ink = stage.querySelector(".pr-ink"); PR.laser = stage.querySelector(".pr-laser"); PR.prog = stage.querySelector(".pr-prog"); PR.pen = stage.querySelector(".pr-pen"); PR.menu = stage.querySelector(".pr-menu");
  PR.jump = stage.querySelector(".pr-jump"); PR.help = stage.querySelector(".pr-help"); PR.black = stage.querySelector(".pr-black"); PR.live = stage.querySelector(".pr-live");
  prBuildSheet(); PR.built = true;
  const act = (e) => {
    const b = e.target.closest("[data-pr]"); if (!b || b.disabled) return; const a = b.dataset.pr, P = S.present; if (!P) return;
    const refocus = () => { if (!b.closest(".pr-jump,.pr-help,.pr-menu")) S.cv.focus({ preventScroll: true }); };
    switch (a) {
      case "first": prShow(0, true); break; case "last": prShow(P.frames.length - 1, true); break;
      case "prev": prStep(-1); break; case "next": prStep(1); break;
      case "jump": prJumpToggle(); return;
      case "auto": prAutoClick(b); return; case "fit": prFit(); break; case "laser": prLaser(); break; case "pen": prPen(); break;
      case "timer": prTimerToggle(); break; case "notes": prNotes(); break; case "fs": prFullscreen(); break; case "black": prBlack(); return; case "help": prHelp(); return;
      case "more": { const on = !bar.classList.contains("pr-more-on"); bar.classList.toggle("pr-more-on", on); main.classList.toggle("pr-more-open", on); b.setAttribute("aria-expanded", String(on)); prWake(); return; }
      case "exit": prStop(); return; case "inkclear": prInkClear(); break;
      case "clockmode": P.clock = !P.clock; prTick(); break;
    }
    refocus();
  };
  bar.addEventListener("click", act); stage.addEventListener("click", act);
  stage.addEventListener("click", (e) => {
    const P = S.present; if (!P) return; const ji = e.target.closest(".pr-ji"); if (ji) { const i = +ji.dataset.i; prJumpToggle(false); prGoSlide(i); return; }
    const sc = e.target.closest("[data-sec]"); if (sc) { prAuto(true, +sc.dataset.sec); S.cv.focus({ preventScroll: true }); return; }
    const pc = e.target.closest("[data-pc]"); if (pc) { P.penColor = pc.dataset.pc; prPenSync(); return; }
    const pw = e.target.closest("[data-pw]"); if (pw) { P.penW = +pw.dataset.pw; prPenSync(); return; }
  });
  PR.black.addEventListener("click", () => prBlack(false));
  PR.ink.addEventListener("pointerdown", prInkDown); PR.ink.addEventListener("pointermove", prInkMove); PR.ink.addEventListener("pointerup", prInkUp); PR.ink.addEventListener("pointercancel", prInkUp);
  // vuốt / chạm trên sân khấu (bắt ở pha capture để chặn kéo-thả, chọn, chỉnh sửa của chế độ soạn)
  const cv = S.cv;
  cv.addEventListener("pointerdown", (e) => { if (S.present) prDown(e); }, true);
  cv.addEventListener("pointermove", (e) => { if (S.present) prMoveCv(e); }, true);
  cv.addEventListener("pointerup", (e) => { if (S.present) prUp(e); }, true);
  cv.addEventListener("pointercancel", (e) => { if (S.present) { e.stopPropagation(); S.present.g = null; } }, true);
  cv.addEventListener("wheel", (e) => { if (S.present) prWheel(e); }, { capture: true, passive: false });
  cv.addEventListener("dblclick", (e) => { if (S.present) e.stopPropagation(); }, true);
  main.addEventListener("pointermove", (e) => { if (!S.present) return; prWake(); prLaserAt(e); });
  main.addEventListener("pointerdown", (e) => { if (S.present) prWake(); }, true);
  main.addEventListener("pointerleave", () => { if (S.present && S.present.laser) PR.laser.hidden = true; });
  stage.addEventListener("keyup", (e) => { if (S.present) e.stopPropagation(); });
  document.addEventListener("fullscreenchange", prFsSync); document.addEventListener("webkitfullscreenchange", prFsSync);
  document.addEventListener("pointerdown", (e) => { // bấm ra ngoài thì đóng danh sách / menu
    const P = S.present; if (!P) return; if (!PR.jump.hidden && !e.target.closest(".pr-jump,.pr-count")) prJumpToggle(false);
    if (!PR.menu.hidden && !e.target.closest(".pr-menu,[data-pr=auto]")) PR.menu.hidden = true;
    if (!PR.help.hidden && !e.target.closest(".pr-help,[data-pr=help]")) prHelp(false);
  }, true);
  new ResizeObserver(() => { if (!S.present) return; prInkSize(); prUI(); prCamera(false); }).observe(cv);
}
function prPenSync() {
  const P = S.present; if (!P) return;
  PR.pen.querySelectorAll("[data-pc]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pc === P.penColor)));
  PR.pen.querySelectorAll("[data-pw]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.pw === P.penW)));
}
/* các hàm cũ được giữ tên để mã khác (p6, p7) vẫn gọi được */
const startPresent = () => prOpenSheet();
const stopPresent = () => prStop();
const presentKey = (e) => prKey(e);
if (window.__mmDbg) Object.assign(window.__mmDbg, { pr: { state: () => S.present, slides: () => (S.present ? S.present.slides.map((s) => ({ kind: s.kind, id: s.id, d: s.d, nf: s.nf, title: s.title, lvl: s.lvl })) : null), build: prBuildSlides, go: prGoSlide, step: prStep, target: prTarget, opts: () => PR.opts, auto: prAuto, insets: prInsets, start: prStart, stop: prStop } });
/* ===================== Khung nhúng chỉ-xem (embed.html) =====================
   Dùng lại nguyên trình vẽ sơ đồ, nhưng S.embed = true:
   - mọi lần chạm / kéo (trừ nút gập nhánh, biểu tượng ghi chú, biểu tượng link) chỉ kéo bản đồ – không chọn, không di chuyển nhánh (p5.js onDown);
   - không có phím sửa / xóa / hoàn tác (embedKey), không dán, không thả tệp, không menu chuột phải, không sửa video / map;
   - dữ liệu đọc từ kho tạm trong bộ nhớ (embed.js) → không ghi gì ra máy, không đồng bộ gì về máy chủ;
   - phần giao diện (thanh trên, dàn ý chỉ-xem, thông báo trạng thái) do embed.js dựng, CSS ẩn toàn bộ thanh công cụ soạn thảo. */
function embedKey(e) {
  if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === "+" || k === "=") { e.preventDefault(); setZoom(S.view.k * 1.25); }
  else if (k === "-" || k === "_") { e.preventDefault(); setZoom(S.view.k / 1.25); }
  else if (k === "0") { e.preventDefault(); fitView(true, null, true); }
  else if (k === "ArrowLeft" || k === "ArrowRight" || k === "ArrowUp" || k === "ArrowDown") {
    e.preventDefault(); const st = 60; S.view.x += k === "ArrowLeft" ? st : k === "ArrowRight" ? -st : 0; S.view.y += k === "ArrowUp" ? st : k === "ArrowDown" ? -st : 0; applyView();
  }
}
function initEmbed(rootEl) {
  S.embed = true; S.embedIdle = false;
  init(rootEl);
  S.panelOpen = false; S.sideOpen = false; S.sel = null;
  if (S.doc) { renderAll(); syncUI(); fitView(false, null, true); }
}
/* nạp lại nội dung (bản cập nhật / phiên mới) mà không dựng lại giao diện: embed.js đã thay dữ liệu trong kho tạm */
function reloadEmbed(id, preferredSheet) {
  if (!S.embed) return;
  S.index = readIndex(); S.imgs = {};
  openMap(id);
  if (preferredSheet && S.doc && docActivate(S.doc, preferredSheet)) { reindex(); relayout(); }
  S.panelOpen = false; S.sideOpen = false; S.sel = null; renderAll(); syncUI(); fitView(false, null, true);
}
/* đường link của nhánh (chỉ http/https) cho dàn ý chỉ-xem */
function embedHref(n) { try { const u = primaryUrl(n); const r = u ? cleanUrl(u) : null; return r && r.href && /^https?:/i.test(r.href) ? r.href : ""; } catch (e) { return ""; } }
if (window.__mmDbg) window.__mmDbg.embedHref = embedHref;
/* ===================== Dùng trong lớp học TISA =====================
   Giảng viên chọn sơ đồ → máy chủ lưu MỘT BẢN SAO độc lập (bảng `shares`) → website khóa học lấy qua API tích hợp và nhúng khung chỉ-xem (embed.html).
   - Chỉ sơ đồ được bấm "Chia sẻ" mới rời khỏi tài khoản; không có link công khai.
   - Sửa sơ đồ gốc KHÔNG tự đổi bản lớp học: giảng viên bấm "Cập nhật bản chia sẻ" (version +1).
   - Ghi chú nhánh mặc định KHÔNG kèm theo (phải tích chọn); thư mục, khung nhìn, cờ mẫu bị bỏ.
   - Cần đăng nhập (dữ liệu nằm trên máy chủ). Chưa đăng nhập: hướng dẫn đăng nhập, dữ liệu dùng thử trên máy giữ nguyên.
   API (cùng nguồn): GET /classroom/shares · POST /classroom/shares · POST /classroom/shares/{id}/revoke  (qua TisaAccount.call). */
ICONS.cap = "M2 9.5 12 5l10 4.5-10 4.5zM6 11.8v4.2c0 1.1 2.7 2.5 6 2.5s6-1.4 6-2.5v-4.2M22 9.5V15";
const CL = { el: null, btn: null, open: false, state: "idle", shares: new Map(), err: "", busy: new Set(), notes: {}, offAuth: null, seq: 0, ret: null };
const CL_MAX_CHARS = 1900000;

function clAvail() { return !!(window.TisaAccount && window.TisaAccount.enabled && window.TisaAccount.call); }

function clInit() {
  if (S.embed || !clAvail()) return;
  const pr = q('[data-act="present"]');
  if (pr) pr.insertAdjacentHTML("afterend", `<button type="button" class="mm-btn mm-btn-l" data-cl="open" title="Dùng trong lớp học TISA" aria-label="Dùng trong lớp học TISA" aria-haspopup="dialog">${ico("cap")}<span class="mm-lbl">Lớp học</span></button>`);
  q(".mm-app").insertAdjacentHTML("beforeend", `<div class="mm-cl" hidden><div class="mm-cl-box" role="dialog" aria-modal="true" aria-labelledby="mm-cl-h" tabindex="-1"></div></div>`);
  CL.el = q(".mm-cl"); CL.btn = q('[data-cl="open"]');
  S.root.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest('[data-cl="open"]'); if (b) { e.preventDefault(); clOpen(); } });
  CL.el.addEventListener("click", clClick);
  CL.el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return; if (e.key === "Escape") { e.preventDefault(); clClose(); } else if (e.key === "Tab") clTrap(e); });
  CL.el.addEventListener("change", (e) => { const c = e.target.closest && e.target.closest("[data-cl-notes]"); if (c) { CL.notes[c.dataset.clNotes] = c.checked; clRender(); } });
  CL.el.addEventListener("pointerdown", (e) => { if (e.target === CL.el) clClose(); });
  document.addEventListener("keydown", (e) => { if (CL.open && e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".dlg-back")) { e.preventDefault(); clClose(); } });
  CL.offAuth = window.TisaAccount.onAuth && window.TisaAccount.onAuth(() => { if (CL.open) clLoad(); else CL.state = "idle"; });
}

function clOpen() {
  if (!CL.el) return;
  try { if (S.doc) saveNow(); } catch (e) {}
  CL.ret = document.activeElement; CL.open = true; CL.el.hidden = false; clLoad();
  setTimeout(() => { const f = CL.el.querySelector("[data-cl='close']"); f && f.focus(); }, 0);
}
function clClose() {
  if (!CL.el || !CL.open) return; CL.open = false; CL.el.hidden = true; CL.seq++;
  const r = CL.ret; CL.ret = null; try { (r && r.focus ? r : CL.btn).focus({ preventScroll: true }); } catch (e) {}
}
function clTrap(e) {
  const f = Array.from(CL.el.querySelectorAll("button:not([disabled]),input:not([disabled]),a[href]")).filter((x) => x.offsetParent !== null); if (!f.length) return;
  const a = document.activeElement, first = f[0], last = f[f.length - 1];
  if (e.shiftKey && (a === first || !CL.el.contains(a))) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && (a === last || !CL.el.contains(a))) { e.preventDefault(); first.focus(); }
}

async function clLoad() {
  const A = window.TisaAccount, my = ++CL.seq;
  if (!A.isUser()) { CL.state = "guest"; clRender(); return; }
  CL.state = "loading"; clRender();
  try {
    const r = await A.call("/classroom/shares", { timeout: 15000 });
    if (my !== CL.seq) return;
    if (r.status === 401) { CL.state = "guest"; clRender(); return; }
    if (r.status !== 200 || !Array.isArray(r.data.shares)) { CL.state = "error"; CL.err = "Máy chủ chưa trả về danh sách (mã " + r.status + ")."; clRender(); return; }
    CL.shares = new Map(r.data.shares.filter((s) => s && typeof s.src === "string").map((s) => [s.src, s]));
    CL.state = "ready"; clRender();
  } catch (e) {
    if (my !== CL.seq) return;
    if (e && e.kind === "auth") CL.state = "guest"; else { CL.state = "error"; CL.err = "Không kết nối được máy chủ. Sơ đồ của bạn vẫn an toàn trên máy này."; }
    clRender();
  }
}

/* ---------- đọc thông tin sơ đồ gốc ---------- */
function clNoteCount(d) {
  let n = 0; const add = (nodes) => { if (nodes && typeof nodes === "object") Object.values(nodes).forEach((x) => { if (x && typeof x.note === "string" && x.note.trim()) n++; }); };
  add(d.nodes); if (Array.isArray(d.sheets)) d.sheets.forEach((s) => { if (s && s.data) add(s.data.nodes); }); return n;
}
function clInfo(x) {
  const d = window.TisaStore.get(mapKey(x.id)); if (!d || !d.nodes) return null;
  return { id: x.id, title: d.title || x.title || "Sơ đồ", updated: d.updated || x.updated || 0, nodes: Object.keys(d.nodes).length, notes: clNoteCount(d) };
}
function clStatus(m, sh) {
  if (!sh) return "none"; if (sh.revoked) return "revoked";
  return (m && m.updated > (sh.srcUpdatedAt || 0)) ? "stale" : "live";
}

/* ---------- giao diện ---------- */
function clRender() {
  if (!CL.el) return; const box = CL.el.firstChild;
  const head = `<div class="mm-cl-h"><div><h3 id="mm-cl-h">Dùng trong lớp học TISA</h3><p>Chọn sơ đồ để đưa vào bài ôn tập trên website khóa học. Học viên chỉ <b>xem</b> được bản bạn chia sẻ — không sửa được, không thấy sơ đồ, công việc hay ghi chú riêng khác.</p></div><button type="button" class="mm-btn" data-cl="close" aria-label="Đóng">${ico("close")}</button></div>`;
  let body = "";
  if (CL.state === "guest") {
    body = `<div class="mm-cl-msg"><b>Đăng nhập để chia sẻ sơ đồ</b><p>Bản chia sẻ được lưu trên máy chủ nên cần tài khoản. Dữ liệu bạn đang dùng thử trên máy này được giữ nguyên và sẽ được lưu vào tài khoản khi bạn đăng nhập.</p><button type="button" class="mm-btn2 mm-cl-pri" data-cl="login">Đăng nhập</button></div>`;
  } else if (CL.state === "loading" || CL.state === "idle") {
    body = `<div class="mm-cl-msg" role="status"><p>Đang tải danh sách…</p></div>`;
  } else if (CL.state === "error") {
    body = `<div class="mm-cl-msg" role="alert"><b>Chưa tải được</b><p>${esc(CL.err)}</p><button type="button" class="mm-btn2" data-cl="retry">Thử lại</button></div>`;
  } else {
    const maps = S.index.map(clInfo).filter(Boolean);
    const known = new Set(maps.map((m) => m.id));
    const rows = maps.map(clRow).join("");
    const orphans = Array.from(CL.shares.values()).filter((s) => !known.has(s.src) && !s.revoked);
    body = `<div class="mm-cl-list" role="list">${rows || `<div class="mm-cl-msg"><p>Chưa có sơ đồ nào để chia sẻ.</p></div>`}</div>`
      + (orphans.length ? `<h4 class="mm-cl-sub">Bản chia sẻ không còn sơ đồ gốc trên máy này</h4><div class="mm-cl-list" role="list">${orphans.map(clOrphan).join("")}</div>` : "")
      + `<p class="mm-cl-foot">Mã sơ đồ (dạng <code>mm_…</code>) dùng để admin chọn sơ đồ trong bài học. Thu hồi có hiệu lực ngay với các lần xem tiếp theo.</p>`;
  }
  const keep = CL.el.querySelector(".mm-cl-list") ? CL.el.querySelector(".mm-cl-list").scrollTop : 0;
  const act = document.activeElement && CL.el.contains(document.activeElement) ? (document.activeElement.dataset.cl || "") + "|" + (document.activeElement.dataset.id || "") : "";
  box.innerHTML = head + body;
  const l = CL.el.querySelector(".mm-cl-list"); if (l && keep) l.scrollTop = keep;
  if (CL.open && !CL.el.contains(document.activeElement)) box.focus({ preventScroll: true });
  if (act) { const p = act.split("|"); const t = Array.from(CL.el.querySelectorAll("[data-cl]")).find((x) => x.dataset.cl === p[0] && (x.dataset.id || "") === p[1] && !x.disabled); if (t) t.focus({ preventScroll: true }); }
}
function clRow(m) {
  const sh = CL.shares.get(m.id), st = clStatus(m, sh), busy = CL.busy.has(m.id);
  const optOn = m.notes > 0 && (m.id in CL.notes ? !!CL.notes[m.id] : !!(sh && !sh.revoked && sh.notes));
  const opt = m.notes > 0 ? `<label class="mm-cl-opt"><input type="checkbox" data-cl-notes="${esc(m.id)}"${optOn ? " checked" : ""}${busy ? " disabled" : ""}> Kèm ghi chú của nhánh (${m.notes})</label>` : "";
  const optDiff = !!sh && !sh.revoked && m.notes > 0 && optOn !== !!sh.notes;
  let badge = "", acts = "";
  const d = busy ? " disabled" : "";
  if (st === "none") { badge = `<span class="mm-cl-b mm-cl-b0">Chưa chia sẻ</span>`; acts = `<button type="button" class="mm-btn2 mm-cl-pri" data-cl="share" data-id="${esc(m.id)}"${d}>${busy ? "Đang chia sẻ…" : "Chia sẻ"}</button>`; }
  else if (st === "revoked") { badge = `<span class="mm-cl-b mm-cl-b3">Đã thu hồi</span>`; acts = `<button type="button" class="mm-btn2 mm-cl-pri" data-cl="share" data-id="${esc(m.id)}"${d}>${busy ? "Đang chia sẻ…" : "Chia sẻ lại"}</button>`; }
  else {
    const need = st === "stale" || optDiff;
    badge = `<span class="mm-cl-b ${st === "stale" ? "mm-cl-b2" : "mm-cl-b1"}">Đang chia sẻ · bản ${sh.version}</span>`;
    acts = `<button type="button" class="mm-btn2${need ? " mm-cl-pri" : ""}" data-cl="share" data-id="${esc(m.id)}"${d}>${busy ? "Đang cập nhật…" : "Cập nhật bản chia sẻ"}</button>`
      + `<button type="button" class="mm-btn2" data-cl="copy" data-id="${esc(sh.id)}"${d}>Sao chép mã</button>`
      + `<button type="button" class="mm-btn2 mm-cl-danger" data-cl="revoke" data-id="${esc(m.id)}"${d}>Thu hồi</button>`;
  }
  let note = "";
  if (st === "stale") note = `Sơ đồ gốc đã sửa sau lần chia sẻ cuối (${timeAgo(sh.updatedAt)}) — học viên vẫn thấy bản cũ cho tới khi bạn cập nhật.`;
  else if (st === "live") note = `Cập nhật ${timeAgo(sh.updatedAt)}${sh.notes ? " · có kèm ghi chú" : ""} · mã <code>${esc(sh.id)}</code>${optDiff ? " · <b>đổi tùy chọn ghi chú — bấm Cập nhật để áp dụng</b>" : ""}`;
  else if (st === "revoked") note = "Học viên không còn xem được sơ đồ này.";
  return `<div class="mm-cl-row" role="listitem" data-src="${esc(m.id)}" data-st="${st}"><div class="mm-cl-main"><div class="mm-cl-t"><b>${esc(m.title)}</b>${badge}</div><small>${m.nodes} nhánh · sửa ${timeAgo(m.updated)}</small>${note ? `<small class="mm-cl-n">${note}</small>` : ""}${opt}</div><div class="mm-cl-acts">${acts}</div></div>`;
}
function clOrphan(sh) {
  const busy = CL.busy.has(sh.src);
  return `<div class="mm-cl-row" role="listitem" data-src="${esc(sh.src)}" data-st="orphan"><div class="mm-cl-main"><div class="mm-cl-t"><b>${esc(sh.title)}</b><span class="mm-cl-b mm-cl-b1">Đang chia sẻ · bản ${sh.version}</span></div><small class="mm-cl-n">Mã <code>${esc(sh.id)}</code></small></div><div class="mm-cl-acts"><button type="button" class="mm-btn2" data-cl="copy" data-id="${esc(sh.id)}">Sao chép mã</button><button type="button" class="mm-btn2 mm-cl-danger" data-cl="revoke" data-id="${esc(sh.src)}"${busy ? " disabled" : ""}>Thu hồi</button></div></div>`;
}

function clClick(e) {
  const b = e.target.closest && e.target.closest("[data-cl]"); if (!b || b.disabled) return; const a = b.dataset.cl, id = b.dataset.id;
  if (a === "close") clClose();
  else if (a === "login") { try { window.TisaAccount.login(); } catch (er) {} }
  else if (a === "retry") clLoad();
  else if (a === "share") clShare(id);
  else if (a === "revoke") clRevoke(id);
  else if (a === "copy") clCopy(id);
}

/* ---------- chia sẻ / cập nhật ---------- */
function clStripNotes(d) {
  const f = (nodes) => { if (nodes && typeof nodes === "object") Object.values(nodes).forEach((x) => { if (x && typeof x === "object") delete x.note; }); };
  f(d.nodes); if (Array.isArray(d.sheets)) d.sheets.forEach((s) => { if (s && s.data) f(s.data.nodes); });
}
function clBuild(id, withNotes) {
  if (S.doc && S.doc.id === id) saveNow();
  const raw = window.TisaStore.get(mapKey(id)); if (!raw || !raw.nodes) return { err: "Không tìm thấy sơ đồ này trên máy." };
  const doc = JSON.parse(JSON.stringify(raw));
  delete doc.folder; delete doc.sample; delete doc.view;
  if (Array.isArray(doc.sheets)) doc.sheets.forEach((s) => { if (s && s.data) delete s.data.view; });
  if (!withNotes) clStripNotes(doc);
  const images = {}; let missing = 0;
  imgIdsOf(doc).forEach((k) => { const u = getImg(k); if (typeof u === "string" && u.startsWith("data:image/")) images[k] = u; else missing++; });
  if (Object.keys(images).length > 300) return { err: "Sơ đồ có quá nhiều ảnh (tối đa 300). Hãy bớt ảnh rồi thử lại." };
  const body = { src: id, title: doc.title || "Sơ đồ", srcUpdated: raw.updated || 0, notes: !!withNotes, data: { doc, images } };
  const size = JSON.stringify(body).length;
  if (size > CL_MAX_CHARS) return { err: "Sơ đồ quá nặng để chia sẻ (" + (size / 1e6).toFixed(1) + " MB, tối đa khoảng 1,8 MB). Hãy bớt ảnh hoặc nét vẽ." };
  return { body, size, missing };
}
async function clShare(id) {
  if (CL.busy.has(id)) return;
  const info = clInfo({ id }); if (!info) { toast("Không tìm thấy sơ đồ này trên máy.", "error"); return; }
  const prev = CL.shares.get(id);
  const withNotes = info.notes > 0 ? (id in CL.notes ? !!CL.notes[id] : !!(prev && !prev.revoked && prev.notes)) : false;
  const built = clBuild(id, withNotes); if (built.err) { toast(built.err, "error"); return; }
  CL.busy.add(id); clRender();
  try {
    const r = await window.TisaAccount.call("/classroom/shares", { method: "POST", body: built.body, timeout: 60000 });
    if (r.status === 200 || r.status === 201) {
      const s = r.data.share; if (s && s.src) CL.shares.set(s.src, s);
      delete CL.notes[id];
      toast(r.status === 201 || !prev || prev.revoked ? "Đã chia sẻ “" + info.title + "”. Admin chọn mã " + (s ? s.id : "") + " trong bài học." : "Đã cập nhật bản chia sẻ lên bản " + (s ? s.version : "mới") + ".", "ok");
    } else clFail(r, "chia sẻ");
  } catch (e) { clFail(e && e.kind === "auth" ? { status: 401, data: {} } : { status: 0, data: {} }, "chia sẻ"); }
  CL.busy.delete(id); if (CL.open) clRender();
}
function clFail(r, what) {
  const code = r.data && r.data.error;
  if (r.status === 401) { toast("Phiên đăng nhập đã hết hạn — hãy đăng nhập lại để " + what + ".", "error"); CL.state = "guest"; }
  else if (r.status === 413 || code === "qua_lon") toast("Sơ đồ quá nặng để chia sẻ. Hãy bớt ảnh hoặc nét vẽ.", "error");
  else if (code === "qua_nhieu_so_do") toast("Đã đạt tối đa 60 sơ đồ chia sẻ. Hãy thu hồi bớt rồi thử lại.", "error");
  else if (code === "qua_nhieu_anh") toast("Sơ đồ có quá nhiều ảnh để chia sẻ.", "error");
  else if (r.status === 429) toast("Thao tác quá nhanh, vui lòng thử lại sau ít phút.", "error");
  else if (r.status === 0) toast("Không kết nối được máy chủ — chưa " + what + ". Sơ đồ của bạn vẫn an toàn trên máy.", "error");
  else toast("Máy chủ chưa " + what + " được (mã " + r.status + "). Hãy thử lại.", "error");
}
async function clRevoke(src) {
  if (CL.busy.has(src)) return; const sh = CL.shares.get(src); if (!sh) return;
  const ok = await window.TisaUI.confirm({ title: "Thu hồi bản chia sẻ?", message: "“" + sh.title + "” sẽ không còn xem được trong lớp học (kể cả khi học viên đang mở, sau ít phút). Sơ đồ gốc của bạn không bị ảnh hưởng và có thể chia sẻ lại sau.", okText: "Thu hồi", cancelText: "Giữ lại", danger: true });
  if (!ok) return;
  CL.busy.add(src); clRender();
  try {
    const r = await window.TisaAccount.call("/classroom/shares/" + encodeURIComponent(sh.id) + "/revoke", { method: "POST", body: {}, timeout: 20000 });
    if (r.status === 200) { const s = r.data.share; CL.shares.set(src, s && s.src ? s : Object.assign({}, sh, { revoked: true })); toast("Đã thu hồi “" + sh.title + "”.", "ok"); }
    else clFail(r, "thu hồi");
  } catch (e) { clFail(e && e.kind === "auth" ? { status: 401, data: {} } : { status: 0, data: {} }, "thu hồi"); }
  CL.busy.delete(src); if (CL.open) clRender();
}
function clCopy(id) {
  const done = () => toast("Đã sao chép mã " + id, "ok");
  const fb = () => { try { const t = document.createElement("textarea"); t.value = id; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); done(); } catch (e) { toast("Mã sơ đồ: " + id, "ok"); } };
  try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(id).then(done, fb); else fb(); } catch (e) { fb(); }
}
/* ===================== v36: chữ nhiều kiểu + dấu đầu dòng / đánh số trong hình =====================
   Mô hình (trên hình pn):  s.t  = chuỗi, "\n" = ngắt đoạn
                            s.rs = [{s,e,b,i,u,f}]  khoảng ký tự [s,e) ghi đè in đậm / nghiêng / gạch chân (0|1) / cỡ chữ
                            s.ls = [mã dấu đầu dòng của từng đoạn]  ("" = không có)
   Hình không có s.rs / s.ls vẫn dùng đường vẽ cũ (không đổi gì). */
const RT_LISTS = [["none", "Không có"], ["d", "•   Chấm tròn"], ["o", "◦   Vòng tròn"], ["q", "▪   Ô vuông"], ["m", "–   Gạch ngang"], ["g", "➤   Mũi tên"], ["c", "✓   Dấu tích"], ["n", "1.  2.  3."], ["p", "1)  2)  3)"], ["z", "01  02  03"], ["l", "a.  b.  c."], ["L", "A.  B.  C."], ["r", "i.  ii.  iii."], ["R", "I.  II.  III."], ["k", "①  ②  ③"]];
const RT_SAMPLE = { d: "•", o: "◦", q: "▪", m: "–", g: "➤", c: "✓", n: "00.", p: "00)", z: "00", l: "aa.", L: "AA.", r: "viii.", R: "VIII.", k: "⑳" };
function rtAlpha(n) { let o = ""; while (n > 0) { n--; o = String.fromCharCode(97 + (n % 26)) + o; n = Math.floor(n / 26); } return o; }
function rtRoman(n) { const m = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]; let o = ""; m.forEach(([v, r]) => { while (n >= v) { o += r; n -= v; } }); return o; }
function rtMarker(code, n) { // chữ dấu đầu dòng của mục thứ n (1, 2, 3…) trong cùng một danh sách
  switch (code) {
    case "d": return "•"; case "o": return "◦"; case "q": return "▪"; case "m": return "–"; case "g": return "➤"; case "c": return "✓";
    case "n": return n + "."; case "p": return n + ")"; case "z": return (n < 10 ? "0" : "") + n; case "l": return rtAlpha(n) + "."; case "L": return rtAlpha(n).toUpperCase() + ".";
    case "r": return rtRoman(n) + "."; case "R": return rtRoman(n).toUpperCase() + "."; case "k": return n >= 1 && n <= 20 ? String.fromCodePoint(0x2460 + n - 1) : n + ".";
  } return "";
}
function rtMarks(ls, count) { // mã từng đoạn → chữ dấu từng đoạn (đánh số liên tục khi các đoạn liền nhau cùng kiểu)
  const out = []; let prev = "", n = 0;
  for (let i = 0; i < count; i++) { const c = (ls && ls[i]) || ""; if (!c) { out.push(""); prev = ""; n = 0; continue; } n = c === prev ? n + 1 : 1; prev = c; out.push(rtMarker(c, n)); }
  return out;
}
function rtHas(s) { return !!(s && ((s.rs && s.rs.length) || (s.ls && s.ls.some(Boolean)))); }
function rtKey(st) { let k = ""; if (st) { if (st.b != null) k += "b" + st.b; if (st.i != null) k += "i" + st.i; if (st.u != null) k += "u" + st.u; if (st.f) k += "f" + st.f; } return k; }
function rtChars(s) { // kiểu ghi đè theo từng ký tự (null = mặc định của hình)
  const n = String(s.t == null ? "" : s.t).length, a = new Array(n).fill(null);
  (s.rs || []).forEach((r) => { for (let i = Math.max(0, r.s); i < Math.min(n, r.e); i++) a[i] = r; });
  return a;
}
function rtNorm(s, st) { // bỏ khóa trùng mặc định của hình
  if (!st) return null; const o = {};
  if (st.b != null && !!st.b !== !!s.b) o.b = st.b ? 1 : 0; if (st.i != null && !!st.i !== !!s.i) o.i = st.i ? 1 : 0; if (st.u != null && !!st.u !== !!s.u) o.u = st.u ? 1 : 0;
  if (st.f && st.f !== (s.fs || 18)) o.f = st.f;
  return Object.keys(o).length ? o : null;
}
function rtPack(s, arr) { // mảng kiểu theo ký tự → s.rs gọn (hoặc null)
  const out = []; let cur = null;
  for (let i = 0; i <= arr.length; i++) {
    const st = i < arr.length ? rtNorm(s, arr[i]) : null, key = rtKey(st);
    if (cur && (i === arr.length || key !== cur.key)) { out.push(Object.assign({ s: cur.s, e: i }, cur.st)); cur = null; }
    if (st && !cur) cur = { s: i, key, st };
  }
  return out.length ? out : null;
}
function rtEff(s, st) { return { b: st && st.b != null ? !!st.b : !!s.b, i: st && st.i != null ? !!st.i : !!s.i, u: st && st.u != null ? !!st.u : !!s.u, f: st && st.f ? st.f : s.fs || 18 }; }
function rtStore(s, t, chars, ls) { // ghi nội dung (đã đọc từ hộp sửa) vào mô hình
  s.t = t; const rs = rtPack(s, chars.slice(0, t.length)); if (rs) s.rs = rs; else delete s.rs;
  const n = t.split("\n").length, l2 = []; for (let i = 0; i < n; i++) l2.push((ls && ls[i]) || "");
  if (l2.some(Boolean)) s.ls = l2; else delete s.ls;
}
function rtSig(s) { return JSON.stringify([s.t || "", s.rs || 0, s.ls || 0]); }
function rtParaIdx(t, off) { let n = 0; for (let i = 0; i < off && i < t.length; i++) if (t[i] === "\n") n++; return n; }
function rtClearKind(s, kind) { // bỏ ghi đè của một loại (khi áp cho cả hình)
  if (!s.rs || !s.rs.length) return null;
  const arr = rtChars(s).map((x) => (x ? Object.assign({}, x) : null)); arr.forEach((x) => { if (x) delete x[kind]; });
  return rtPack(s, arr);
}
/* áp dụng kiểu cho đoạn [a,b) · kind b|i|u|f · val 0/1 hoặc cỡ chữ · hoặc fn(effective) cho cỡ chữ tương đối */
function rtApply(s, a, b, kind, val) {
  const t = String(s.t || ""), arr = rtChars(s).map((x) => (x ? Object.assign({}, x) : {}));
  for (let i = Math.max(0, a); i < Math.min(t.length, b); i++) { if (t[i] === "\n") continue; const v = typeof val === "function" ? val(rtEff(s, arr[i])) : val; arr[i][kind] = v; }
  const rs = rtPack(s, arr); if (rs) s.rs = rs; else delete s.rs;
}
function rtAllOn(s, a, b, kind) { const t = String(s.t || ""), ch = rtChars(s); let any = false; for (let i = Math.max(0, a); i < Math.min(t.length, b); i++) { if (t[i] === "\n") continue; any = true; if (!rtEff(s, ch[i])[kind]) return false; } return any; }

/* ---------- bố cục chữ nhiều kiểu (thay cho wrapText khi hình có s.rs / s.ls) ---------- */
function rtLayRich(s, g) { // g = { sh, fs, css, ax, aw, ay, ah }
  const t = String(s.t == null ? "" : s.t) || " ", paras = t.split("\n"), chars = rtChars(s), marks = rtMarks(s.ls, paras.length), lhm = s.lh || 1.25;
  const fontOf = (e) => (e.i ? "italic " : "") + (e.b ? 700 : 400) + " " + e.f + "px " + g.css;
  const baseE = rtEff(s, null), baseFont = fontOf(baseE);
  if (s.ff) { nodeFontLoad(baseFont, t); nodeFontLoad("700 " + baseE.f + "px " + g.css, t); }
  const lines = []; let pos = 0, mk0 = "";
  paras.forEach((para, pi) => {
    const code = (s.ls && s.ls[pi]) || "", mk = marks[pi], mkFont = baseFont;
    const indent = code ? Math.ceil(tw(RT_SAMPLE[code] || mk, mkFont) + baseE.f * 0.45) : 0, maxW = Math.max(10, g.aw - indent);
    /* atoms: cụm ký tự liền nhau cùng kiểu, tách riêng khoảng trắng */
    const atoms = []; let i = 0;
    while (i < para.length) {
      const sp = para[i] === " "; let j = i + 1; const k0 = rtKey(chars[pos + i]);
      while (j < para.length && (para[j] === " ") === sp && rtKey(chars[pos + j]) === k0) j++;
      const e = rtEff(s, chars[pos + i]), font = fontOf(e); atoms.push({ txt: para.slice(i, j), sp, e, font, w: tw(para.slice(i, j), font) }); i = j;
    }
    pos += para.length + 1;
    const mkLine = (segs) => { const w = segs.reduce((a, x) => a + x.w, 0), fm = Math.max(baseE.f, ...segs.filter((x) => x.txt.trim()).map((x) => x.e.f)); return { segs, w, fm, lh: fm * lhm, left: !!code, indent, mk: "", first: false, mkFs: baseE.f }; };
    let cur = [], curW = 0, para0 = true; const out = [];
    const pushLine = () => { while (cur.length && cur[cur.length - 1].sp) { curW -= cur[cur.length - 1].w; cur.pop(); } out.push(mkLine(cur)); cur = []; curW = 0; };
    /* gom thành từ: dãy atom không phải khoảng trắng liên tiếp */
    const words = []; let w = null;
    atoms.forEach((a) => { if (a.sp) { if (w) { words.push(w); w = null; } words.push({ sp: a }); } else { if (!w) w = { atoms: [], w: 0 }; w.atoms.push(a); w.w += a.w; } });
    if (w) words.push(w);
    let pendSp = null;
    words.forEach((wd) => {
      if (wd.sp) { pendSp = pendSp ? Object.assign({}, pendSp, { txt: pendSp.txt + wd.sp.txt, w: pendSp.w + wd.sp.w }) : wd.sp; return; }
      const gap = pendSp, gw = gap ? gap.w : 0; pendSp = null;
      if (cur.length && curW + gw + wd.w > maxW) pushLine(); /* xuống dòng: bỏ khoảng trắng cuối dòng */
      else if (gap) { cur.push(gap); curW += gw; }
      if (curW + wd.w <= maxW) { wd.atoms.forEach((a) => cur.push(a)); curW += wd.w; return; }
      /* từ dài hơn cả dòng → cắt theo ký tự */
      wd.atoms.forEach((a) => {
        let part = "";
        Array.from(a.txt).forEach((ch) => {
          if (curW + tw(part + ch, a.font) > maxW && (part || cur.length)) { if (part) { cur.push({ txt: part, sp: false, e: a.e, font: a.font, w: tw(part, a.font) }); part = ""; } pushLine(); }
          part += ch;
        });
        if (part) { cur.push({ txt: part, sp: false, e: a.e, font: a.font, w: tw(part, a.font) }); curW += tw(part, a.font); }
      });
    });
    if (cur.length || !out.length) pushLine();
    out.forEach((ln, li) => { if (li === 0) { ln.first = true; ln.mk = mk; } lines.push(ln); });
  });
  let y = 0; lines.forEach((ln) => { ln.y = y; y += ln.lh; }); const bh = y;
  const va = s.va || (g.sh.def && g.sh.def.va) || "m", y0 = va === "t" ? g.ay : va === "b" ? g.ay + g.ah - bh : g.ay + (g.ah - bh) / 2;
  const pinfo = paras.map((_, pi) => { const code = (s.ls && s.ls[pi]) || ""; return { code, mk: marks[pi], indent: code ? Math.ceil(tw(RT_SAMPLE[code] || marks[pi], baseFont) + baseE.f * 0.45) : 0 }; });
  return { font: baseFont, css: g.css, fs: baseE.f, lh: baseE.f * lhm, lines: lines.map((l) => l.segs.map((x) => x.txt).join("")), rl: lines, rich: true, pinfo, bh, ax: g.ax, aw: g.aw, ay: g.ay, ah: g.ah, y0, al: s.al || (g.sh.def && g.sh.def.al) || "c" };
}
function rtSvgText(s, L, col, fam) { // các dòng chữ nhiều kiểu → mã SVG
  let o = ""; const anc = "start";
  L.rl.forEach((ln) => {
    const x0 = ln.left ? L.ax + ln.indent : L.al === "l" ? L.ax : L.al === "r" ? L.ax + L.aw - ln.w : L.ax + (L.aw - ln.w) / 2, yb = L.y0 + ln.y + ln.lh / 2 + ln.fm * 0.34;
    if (ln.first && ln.mk) o += `<text x="${f1(L.ax)}" y="${f1(yb)}" text-anchor="${anc}" font-family="${fam}" font-size="${L.fs}" font-weight="${s.b ? 700 : 400}" fill="${col}" xml:space="preserve">${esc(ln.mk)}</text>`;
    if (!ln.segs.length) return;
    o += `<text x="${f1(x0)}" y="${f1(yb)}" text-anchor="${anc}" font-family="${fam}" font-size="${L.fs}" fill="${col}" xml:space="preserve">` + ln.segs.map((sg) => `<tspan font-size="${sg.e.f}" font-weight="${sg.e.b ? 700 : 400}"${sg.e.i ? ' font-style="italic"' : ""}${sg.e.u ? ' text-decoration="underline"' : ""}>${esc(sg.txt)}</tspan>`).join("") + "</text>";
  });
  return o;
}

/* ---------- hộp sửa chữ (contenteditable) ---------- */
function rtEdBuild(ed, s) { // dựng nội dung hộp sửa từ mô hình
  const t = String(s.t == null ? "" : s.t), paras = t.split("\n"), chars = rtChars(s); let pos = 0, html = "";
  paras.forEach((p, pi) => {
    let inner = "";
    if (!p.length) inner = "<br>";
    else { let i = 0; while (i < p.length) { const st = chars[pos + i], key = rtKey(st); let j = i + 1; while (j < p.length && rtKey(chars[pos + j]) === key) j++; const seg = esc(p.slice(i, j)); inner += key ? `<span${st.b != null ? ` data-b="${st.b}"` : ""}${st.i != null ? ` data-i="${st.i}"` : ""}${st.u != null ? ` data-u="${st.u}"` : ""}${st.f ? ` data-f="${st.f}"` : ""}>${seg}</span>` : seg; i = j; } }
    html += `<div class="p" data-ls="${(s.ls && s.ls[pi]) || ""}">${inner}</div>`; pos += p.length + 1;
  });
  ed.innerHTML = html;
}
function rtEdRead(ed) { // hộp sửa → { t, chars, ls }
  const paras = [], styles = [], lsr = [];
  const spanSt = (el, inh) => { const o = Object.assign({}, inh), d = el.dataset || {}; if (d.b != null) o.b = +d.b; if (d.i != null) o.i = +d.i; if (d.u != null) o.u = +d.u; if (d.f) o.f = +d.f; return o; };
  let cur = null;
  const open = (code) => { cur = { txt: "", st: [], code: code || "" }; paras.push(cur); };
  const walk = (node, inh) => {
    if (node.nodeType === 3) { const v = node.nodeValue.replace(/ /g, " ").replace(/[\r\n​]/g, ""); if (!cur) open(""); for (const ch of v) { for (let k = 0; k < ch.length; k++) { cur.txt += ch[k]; cur.st.push(Object.keys(inh).length ? inh : null); } } return; }
    if (node.nodeType !== 1) return; const tag = node.tagName;
    if (tag === "BR") { return; }
    if (tag === "DIV" || tag === "P") { open(node.dataset && node.dataset.ls); node.childNodes.forEach((c) => walk(c, inh)); cur = null; return; }
    const st = tag === "SPAN" || tag === "B" || tag === "I" || tag === "U" || tag === "FONT" ? spanSt(node, inh) : inh;
    if (tag === "B" || tag === "STRONG") st.b = 1; if (tag === "I" || tag === "EM") st.i = 1; if (tag === "U") st.u = 1;
    node.childNodes.forEach((c) => walk(c, st));
  };
  ed.childNodes.forEach((c) => walk(c, {}));
  if (!paras.length) open("");
  let t = "", chars = [];
  paras.forEach((p, i) => { if (i) { t += "\n"; chars.push(null); } t += p.txt; p.st.forEach((x) => chars.push(x)); lsr.push(p.code); });
  return { t, chars, ls: lsr };
}
function rtOff(ed, node, off) { // vị trí ký tự (các đoạn nối bằng \n)
  const blocks = Array.from(ed.children); let p = node; while (p && p.parentNode !== ed) p = p.parentNode;
  if (!p) { let total = 0; for (let i = 0; i < Math.min(off, blocks.length); i++) total += blocks[i].textContent.length + 1; return total; }
  let total = 0; for (const b of blocks) { if (b === p) break; total += b.textContent.length + 1; }
  const r = document.createRange(); r.selectNodeContents(p); try { r.setEnd(node, off); } catch (e) { return total; }
  return total + r.toString().replace(/ /g, " ").length;
}
function rtEdSel(ed) {
  const sel = window.getSelection(); if (!sel || !sel.rangeCount || !ed) return null; const r = sel.getRangeAt(0);
  if (!ed.contains(r.startContainer) || !ed.contains(r.endContainer)) return null;
  return { a: rtOff(ed, r.startContainer, r.startOffset), b: rtOff(ed, r.endContainer, r.endOffset) };
}
function rtFind(blk, rem) { // (đoạn, số ký tự) → [nút, vị trí]
  const w = document.createTreeWalker(blk, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const len = n.nodeValue.length; if (rem <= len) return [n, rem]; rem -= len; }
  return [blk, blk.childNodes.length && blk.lastChild.nodeName !== "BR" ? blk.childNodes.length : 0];
}
function rtEdSetSel(ed, a, b) {
  const sel = window.getSelection(); if (!sel || !ed) return; const blocks = Array.from(ed.children); if (!blocks.length) return;
  const at = (o) => { let rem = Math.max(0, o); for (let i = 0; i < blocks.length; i++) { const len = blocks[i].textContent.length; if (rem <= len || i === blocks.length - 1) return rtFind(blocks[i], Math.min(rem, len)); rem -= len + 1; } return [blocks[blocks.length - 1], 0]; };
  const A = at(a), B = at(b == null ? a : b);
  try { sel.setBaseAndExtent(A[0], A[1], B[0], B[1]); } catch (e) { /* ignore */ }
}
/* ===================== Quy trình: hình có chữ + mũi tên nối (p7fl.js) =====================
   Hai loại đối tượng nằm trong doc.strokes (cùng lớp với ảnh/video, nên lưu · hoàn tác · khóa · xuất ảnh · trình chiếu dùng chung):
   · Hình quy trình  { id, k:"pn", sh, x, y, w, h, t, ff?, fs?, b?, i?, u?, al?, va?, tc?, c?, fc?, fa?, nf?, sw?, ds?, lk? }
       sh = loại hình (FL_SHAPES) · c = màu viền · fc = màu nền (mặc định = c) · fa = độ đậm nền 5–100 (mặc định 16) · nf = tắt nền
       al = căn ngang l/c/r · va = căn dọc t/m/b · tc = màu chữ (không có = tự động) · sw = độ dày viền · ds = nét đứt
   · Mũi tên nối     { id, k:"pc", a, as, b, bs, ty?, c?, w?, ds?, ah?, t?, lk? }
       a/b = id hai hình được nối, as/bs = cạnh gắn (t/r/b/l) · ty = "el" vuông góc (mặc định) | "st" thẳng | "cv" cong
       ah = 1 mũi tên ở đầu cuối (mặc định) | 2 hai đầu | 0 không mũi tên · t = nhãn trên mũi tên
     Mũi tên KHÔNG lưu tọa độ: đường đi được tính lại từ vị trí hai hình → kéo/đổi cỡ hình thì mũi tên tự bám theo.
   Dùng: nút "Quy trình" ở thanh công cụ → chọn hình → kéo trên khung (hoặc bấm 1 lần) → gõ chữ.
   Chọn hình → 4 nút tròn quanh hình: bấm = thêm bước kế tiếp; kéo ra chỗ trống = chọn hình cho bước kế; kéo vào hình khác = nối (kể cả nối vòng lại). */
const FL_COLORS = ["#2D9CDB", "#5B6CF0", "#14A89A", "#3FA858", "#E2A81C", "#F28C28", "#EF5B5B", "#D946A8", "#6B665A", "#17150F"];
const FL_CONN_DEF = "#6B665A";
const FL_DIR = { t: [0, -1], r: [1, 0], b: [0, 1], l: [-1, 0] };
const FL_OPP = { t: "b", r: "l", b: "t", l: "r" };
const flRR = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${f1(x + r)} ${f1(y)}H${f1(x + w - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + w)} ${f1(y + r)}V${f1(y + h - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + w - r)} ${f1(y + h)}H${f1(x + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x)} ${f1(y + h - r)}V${f1(y + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + r)} ${f1(y)}Z`; };
const flPoly = (pts) => "M" + pts.map((p) => f1(p[0]) + " " + f1(p[1])).join("L") + "Z";
/* ix / iy1 / iy2 = phần chừa lề cho chữ (tỉ lệ so với rộng / cao); d(x,y,w,h) → các nét: f = có tô nền */
const FL_SHAPES = [
  { id: "proc", n: "Bước", w: 180, h: 84, c: "#2D9CDB", ix: 0.07, iy1: 0.1, iy2: 0.1, d: (x, y, w, h) => [{ d: flRR(x, y, w, h, 12), f: 1 }] },
  { id: "term", n: "Bắt đầu / Kết thúc", w: 176, h: 64, c: "#5B6CF0", ix: 0.14, iy1: 0.1, iy2: 0.1, d: (x, y, w, h) => [{ d: flRR(x, y, w, h, h / 2), f: 1 }] },
  { id: "dec", n: "Quyết định", w: 200, h: 124, c: "#F28C28", ix: 0.22, iy1: 0.2, iy2: 0.2, d: (x, y, w, h) => [{ d: flPoly([[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]]), f: 1 }] },
  { id: "io", n: "Nhập / Xuất", w: 190, h: 80, c: "#14A89A", ix: 0.17, iy1: 0.1, iy2: 0.1, d: (x, y, w, h) => { const k = Math.min(w * 0.2, 36); return [{ d: flPoly([[x + k, y], [x + w, y], [x + w - k, y + h], [x, y + h]]), f: 1 }]; } },
  { id: "doc", n: "Tài liệu", w: 170, h: 96, c: "#E2A81C", ix: 0.07, iy1: 0.1, iy2: 0.2, d: (x, y, w, h) => [{ d: `M${f1(x)} ${f1(y)}H${f1(x + w)}V${f1(y + h * 0.86)}C${f1(x + w * 0.78)} ${f1(y + h * 0.72)} ${f1(x + w * 0.7)} ${f1(y + h * 1.02)} ${f1(x + w * 0.5)} ${f1(y + h * 0.88)}S${f1(x + w * 0.22)} ${f1(y + h * 0.74)} ${f1(x)} ${f1(y + h * 0.86)}Z`, f: 1 }] },
  { id: "db", n: "Cơ sở dữ liệu", w: 124, h: 112, c: "#5B6CF0", ix: 0.08, iy1: 0.3, iy2: 0.1, d: (x, y, w, h) => { const ry = Math.min(h * 0.16, 24), rx = w / 2; return [{ d: `M${f1(x)} ${f1(y + ry)}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(x + w)} ${f1(y + ry)}V${f1(y + h - ry)}A${f1(rx)} ${f1(ry)} 0 0 1 ${f1(x)} ${f1(y + h - ry)}Z`, f: 1 }, { d: `M${f1(x)} ${f1(y + ry)}A${f1(rx)} ${f1(ry)} 0 0 0 ${f1(x + w)} ${f1(y + ry)}` }]; } },
  { id: "hex", n: "Chuẩn bị", w: 184, h: 84, c: "#D946A8", ix: 0.17, iy1: 0.1, iy2: 0.1, d: (x, y, w, h) => { const k = Math.min(w * 0.2, 34); return [{ d: flPoly([[x + k, y], [x + w - k, y], [x + w, y + h / 2], [x + w - k, y + h], [x + k, y + h], [x, y + h / 2]]), f: 1 }]; } },
  { id: "ell", n: "Hình elip", w: 176, h: 92, c: "#3FA858", ix: 0.14, iy1: 0.14, iy2: 0.14, d: (x, y, w, h) => [{ d: `M${f1(x)} ${f1(y + h / 2)}A${f1(w / 2)} ${f1(h / 2)} 0 1 0 ${f1(x + w)} ${f1(y + h / 2)}A${f1(w / 2)} ${f1(h / 2)} 0 1 0 ${f1(x)} ${f1(y + h / 2)}Z`, f: 1 }] },
  { id: "cir", n: "Số bước", w: 72, h: 72, c: "#EF5B5B", ix: 0.14, iy1: 0.14, iy2: 0.14, def: { b: 1, fs: 22 }, d: (x, y, w, h) => [{ d: `M${f1(x)} ${f1(y + h / 2)}A${f1(w / 2)} ${f1(h / 2)} 0 1 0 ${f1(x + w)} ${f1(y + h / 2)}A${f1(w / 2)} ${f1(h / 2)} 0 1 0 ${f1(x)} ${f1(y + h / 2)}Z`, f: 1 }] },
  { id: "note", n: "Ghi chú", w: 176, h: 104, c: "#E2A81C", ix: 0.08, iy1: 0.1, iy2: 0.1, def: { al: "l", va: "t", fa: 34 }, d: (x, y, w, h) => { const f = Math.min(24, w / 4, h / 4); return [{ d: `M${f1(x)} ${f1(y)}H${f1(x + w)}V${f1(y + h - f)}L${f1(x + w - f)} ${f1(y + h)}H${f1(x)}Z`, f: 1 }, { d: `M${f1(x + w - f)} ${f1(y + h)}V${f1(y + h - f)}H${f1(x + w)}` }]; } },
  { id: "frame", n: "Khung nhóm", w: 360, h: 240, c: "#6B665A", ix: 0.03, iy1: 0.03, iy2: 0.03, def: { al: "l", va: "t", fa: 7, ds: 1, b: 1 }, d: (x, y, w, h) => [{ d: flRR(x, y, w, h, 16), f: 1 }] },
  { id: "text", n: "Chữ", w: 200, h: 44, c: "#17150F", ix: 0.02, iy1: 0.05, iy2: 0.05, def: { nf: 1, sw: 0, fs: 20 }, d: (x, y, w, h) => [{ d: flRR(x, y, w, h, 6), f: 1 }] }
];
const FL_SHORT = { term: "Bắt đầu", io: "Nhập/Xuất", db: "Dữ liệu", hex: "Chuẩn bị", ell: "Elip", note: "Ghi chú", frame: "Khung", dec: "Quyết định", doc: "Tài liệu", proc: "Bước", cir: "Số", text: "Chữ" };
const flShort = (s) => FL_SHORT[s.id] || s.n;
const FL_BY_ID = {}; FL_SHAPES.forEach((s) => { FL_BY_ID[s.id] = s; });
const flShape = (s) => FL_BY_ID[s && s.sh] || FL_BY_ID.proc;
const flCol = (s) => bgInkFix(s.c || flShape(s).c);
const flHex = (v) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : null);
const flGet = (id) => (S.doc && id ? S.doc.strokes.find((s) => s.id === id && s.k === "pn") || null : null);

/* ---------- dữ liệu: kiểm tra khi nạp ---------- */
function flValid(s) {
  const n = (v) => typeof v === "number" && isFinite(v);
  if (!n(s.x) || !n(s.y) || !n(s.w) || !n(s.h) || !(s.w > 0) || !(s.h > 0)) return false;
  const isq = Number.isInteger(s.q) && s.q >= 1 && s.q <= 10; /* hình có vai trò trong "quy trình từ ảnh" được phép mỏng (thanh nền, gạch chân) */
  s.x = clamp(s.x, -1e6, 1e6); s.y = clamp(s.y, -1e6, 1e6); s.w = clamp(s.w, isq ? 4 : 24, 1e4); s.h = clamp(s.h, isq ? 4 : 20, 1e4);
  if (typeof s.id !== "string" || !FO_ID_RE.test(s.id)) s.id = "s" + Math.random().toString(36).slice(2, 10);
  if (!FL_BY_ID[s.sh]) s.sh = "proc";
  s.t = typeof s.t === "string" ? s.t.slice(0, 2000) : "";
  const keep = ["id", "k", "x", "y", "w", "h", "sh", "t", "ff", "fs", "b", "i", "u", "al", "va", "tc", "c", "fc", "fa", "nf", "sw", "ds", "lh", "lk", "q", "qf", "qc", "qa", "qk", "qi", "qt", "qb", "qr", "qw", "qh", "qd", "rs", "ls"];
  Object.keys(s).forEach((k) => { if (keep.indexOf(k) < 0) delete s[k]; });
  if (s.ff != null && !FONTS.some((f) => f[0] === s.ff)) delete s.ff;
  if (Array.isArray(s.rs)) { /* chữ nhiều kiểu: khoảng [s,e) ghi đè b/i/u/f */
    s.rs = s.rs.filter((r) => r && n(r.s) && n(r.e) && r.e > r.s).slice(0, 400).map((r) => { const o = { s: Math.max(0, Math.floor(r.s)), e: Math.min(s.t.length, Math.floor(r.e)) }; ["b", "i", "u"].forEach((k) => { if (r[k] === 0 || r[k] === 1) o[k] = r[k]; }); if (n(r.f)) o.f = clamp(Math.round(r.f), 8, 200); return o; }).filter((r) => r.e > r.s && (r.b != null || r.i != null || r.u != null || r.f));
    if (!s.rs.length) delete s.rs;
  } else delete s.rs;
  if (Array.isArray(s.ls)) { const okc = RT_LISTS.map((x) => x[0]).filter((x) => x !== "none"); s.ls = s.ls.slice(0, 200).map((c) => (okc.indexOf(c) >= 0 ? c : "")); if (!s.ls.some(Boolean)) delete s.ls; } else delete s.ls;
  if (s.fs != null) { if (n(s.fs)) s.fs = clamp(Math.round(s.fs), 8, 200); else delete s.fs; }
  ["b", "i", "u", "ds"].forEach((k) => { if (s[k] != null) { if (s[k]) s[k] = 1; else if (k === "ds" && s.q === 1) s.ds = 0; else delete s[k]; } }); /* khung quy trình ảnh: ds = 0 nghĩa là viền liền (mặc định của khung là nét đứt) */
  if (s.al != null && s.al !== "l" && s.al !== "c" && s.al !== "r") delete s.al;
  if (s.va != null && s.va !== "t" && s.va !== "m" && s.va !== "b") delete s.va;
  ["tc", "c"].forEach((k) => { if (s[k] != null && !flHex(s[k])) delete s[k]; });
  if (s.sw != null) { if (n(s.sw)) s.sw = clamp(Math.round(s.sw * 2) / 2, 0, 12); else delete s.sw; }
  if (s.lh != null) { if (n(s.lh)) s.lh = clamp(s.lh, 1, 2.5); else delete s.lh; }
  if (s.q != null && !isq) delete s.q; /* vai trò trong "quy trình từ ảnh" (p7sq.js) */
  ["qf", "qc", "qi", "qt", "qb", "qr", "qw", "qh", "qd"].forEach((k) => { if (s[k] != null && !(typeof s[k] === "string" && /^[a-z]{1,10}$/.test(s[k]))) delete s[k]; });
  if (s.qa != null && !flHex(s.qa)) delete s.qa;
  if (s.qk != null && !(Number.isInteger(s.qk) && s.qk >= 0 && s.qk <= 6)) delete s.qk;
  if (s.q !== 1) { ["qf", "qc", "qa", "qk", "qi", "qt", "qb", "qr", "qw", "qh", "qd"].forEach((k) => { delete s[k]; }); }
  return true;
}
function fcValid(s) {
  if (typeof s.a !== "string" || typeof s.b !== "string" || !FO_ID_RE.test(s.a) || !FO_ID_RE.test(s.b) || s.a === s.b) return false;
  if (!FL_DIR[s.as]) s.as = "r"; if (!FL_DIR[s.bs]) s.bs = "l";
  if (typeof s.id !== "string" || !FO_ID_RE.test(s.id)) s.id = "s" + Math.random().toString(36).slice(2, 10);
  const keep = ["id", "k", "a", "as", "b", "bs", "ty", "c", "w", "ds", "ah", "t", "lk"];
  Object.keys(s).forEach((k) => { if (keep.indexOf(k) < 0) delete s[k]; });
  if (s.ty != null && s.ty !== "st" && s.ty !== "cv") delete s.ty; // mặc định "el"
  if (s.c != null && !flHex(s.c)) delete s.c;
  if (s.w != null) { if (typeof s.w === "number" && isFinite(s.w)) s.w = clamp(Math.round(s.w * 2) / 2, 1, 12); else delete s.w; }
  if (s.ds != null) { if (s.ds) s.ds = 1; else delete s.ds; }
  if (s.ah != null) { if (s.ah === 0 || s.ah === 2) { /* giữ */ } else delete s.ah; }
  if (s.t != null) { if (typeof s.t === "string" && s.t.trim()) s.t = s.t.slice(0, 80); else delete s.t; }
  return true;
}
function flPrune(arr) { // gỡ mũi tên mất một đầu (hình đã bị xóa) · trả về mảng mới nếu có thay đổi
  if (!Array.isArray(arr)) return arr; const ids = new Set(); arr.forEach((s) => { if (s && s.k === "pn") ids.add(s.id); });
  const out = arr.filter((s) => !(s && s.k === "pc" && !(ids.has(s.a) && ids.has(s.b))));
  return out.length === arr.length ? arr : out;
}

/* ---------- bố cục chữ trong hình ---------- */
function flLay(s, text) {
  const sh = flShape(s), fs = s.fs || 18, ff = s.ff && FONTS.some((f) => f[0] === s.ff) ? s.ff : FONTS[0][0], css = fontCss(ff);
  const font = (s.i ? "italic " : "") + (s.b ? 700 : 400) + " " + fs + "px " + css; if (s.ff) nodeFontLoad(font, text);
  const ax = s.x + s.w * sh.ix, aw = Math.max(10, s.w * (1 - 2 * sh.ix)), ay = s.y + s.h * sh.iy1, ah = Math.max(10, s.h * (1 - sh.iy1 - sh.iy2));
  if (rtHas(s)) return rtLayRich(s, { sh, fs, css, ax, aw, ay, ah });
  const lines = wrapText(text == null ? s.t : text, font, aw), lh = fs * (s.lh || 1.25), bh = lines.length * lh, va = s.va || (sh.def && sh.def.va) || "m";
  const y0 = va === "t" ? ay : va === "b" ? ay + ah - bh : ay + (ah - bh) / 2;
  return { font, css, fs, lh, lines, bh, ax, aw, ay, ah, y0, al: s.al || (sh.def && sh.def.al) || "c" };
}
function flFitH(s, text) { // chữ dài hơn khung → khung cao thêm (không bao giờ thu nhỏ)
  const sh = flShape(s), L = flLay(s, text), need = Math.ceil(L.bh / Math.max(0.2, 1 - sh.iy1 - sh.iy2) + 1);
  if (s.h < need) { s.h = need; return true; } return false;
}
function flTextCol(s) {
  if (s.tc) return bgInkFix(s.tc);
  const fa = s.fa == null ? 16 : s.fa;
  if (!s.nf && fa >= 62 && flShape(s).id !== "frame") return textOn(s.fc || s.c || flShape(s).c);
  return (S.T && S.T.ink) || "#17150F";
}

/* ---------- vẽ hình ---------- */
function flSvg(s) {
  const sh = flShape(s), c = flCol(s), sw = s.sw == null ? (sh.def && sh.def.sw != null ? sh.def.sw : 2) : s.sw;
  const nf = s.nf != null ? !!s.nf : !!(sh.def && sh.def.nf), fa = (s.fa == null ? (sh.def && sh.def.fa) || 16 : s.fa) / 100, fc = s.fc || (s.c || sh.c);
  const dsh = (s.ds != null ? !!s.ds : !!(sh.def && sh.def.ds)) ? ` stroke-dasharray="${f1(Math.max(4, sw * 3.4))} ${f1(Math.max(3, sw * 2.4))}"` : "";
  let o = `<g data-sid="${esc(s.id)}" class="mm-pn">`;
  sh.d(s.x, s.y, s.w, s.h).forEach((p) => {
    const fill = p.f && !nf ? `fill="${fc}" fill-opacity="${fa}"` : 'fill="none"';
    o += `<path d="${p.d}" ${fill} stroke="${sw > 0 ? c : "none"}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"${dsh}/>`;
  });
  const editing = S.flEd && S.flEd.id === s.id;
  if (!editing && String(s.t || "").length) {
    const L = flLay(s), col = flTextCol(s), fam = L.css.replace(/"/g, "'");
    const tx = L.al === "l" ? L.ax : L.al === "r" ? L.ax + L.aw : L.ax + L.aw / 2, anc = L.al === "l" ? "start" : L.al === "r" ? "end" : "middle";
    if (L.rich) o += rtSvgText(s, L, col, fam); else L.lines.forEach((ln, i) => {
      o += `<text x="${f1(tx)}" y="${f1(L.y0 + i * L.lh + L.lh / 2)}" text-anchor="${anc}" dominant-baseline="central" font-family="${fam}" font-size="${L.fs}" font-weight="${s.b ? 700 : 400}"${s.i ? ' font-style="italic"' : ""}${s.u ? ' text-decoration="underline"' : ""} fill="${col}" xml:space="preserve">${esc(ln)}</text>`;
    });
  }
  return o + "</g>";
}

/* ---------- mũi tên nối ---------- */
function flAnchor(n, side) {
  const x = n.x, y = n.y, w = n.w, h = n.h;
  if (n.sh === "io") { const k = Math.min(w * 0.2, 36); if (side === "l") return [x + k / 2, y + h / 2]; if (side === "r") return [x + w - k / 2, y + h / 2]; }
  if (side === "t") return [x + w / 2, y]; if (side === "b") return [x + w / 2, y + h]; if (side === "l") return [x, y + h / 2]; return [x + w, y + h / 2];
}
function flRoute(p0, d0, p1, d1) { // đường gấp khúc vuông góc từ p0 (ra theo d0) tới p1 (đi vào theo -d1)
  const g = 24, dot = (a, b) => a[0] * b[0] + a[1] * b[1], H0 = d0[0] !== 0, H1 = d1[0] !== 0; let pts;
  if (H0 === H1) {
    if (d0[0] === d1[0] && d0[1] === d1[1]) { // cùng một hướng ra → đi vòng ra ngoài
      if (H0) { const X = d0[0] > 0 ? Math.max(p0[0], p1[0]) + g : Math.min(p0[0], p1[0]) - g; pts = [p0, [X, p0[1]], [X, p1[1]], p1]; }
      else { const Y = d0[1] > 0 ? Math.max(p0[1], p1[1]) + g : Math.min(p0[1], p1[1]) - g; pts = [p0, [p0[0], Y], [p1[0], Y], p1]; }
    } else if (dot([p1[0] - p0[0], p1[1] - p0[1]], d0) >= 2 * g) { // hai cạnh đối diện, đủ chỗ ở giữa
      if (H0) { const mx = (p0[0] + p1[0]) / 2; pts = [p0, [mx, p0[1]], [mx, p1[1]], p1]; } else { const my = (p0[1] + p1[1]) / 2; pts = [p0, [p0[0], my], [p1[0], my], p1]; }
    } else if (H0) { const s = [p0[0] + d0[0] * g, p0[1]], e = [p1[0] + d1[0] * g, p1[1]]; let my = (p0[1] + p1[1]) / 2; if (Math.abs(p0[1] - p1[1]) < 34) my = p0[1] + 74; pts = [p0, s, [s[0], my], [e[0], my], e, p1]; }
    else { const s = [p0[0], p0[1] + d0[1] * g], e = [p1[0], p1[1] + d1[1] * g]; let mx = (p0[0] + p1[0]) / 2; if (Math.abs(p0[0] - p1[0]) < 34) mx = p0[0] + 74; pts = [p0, s, [mx, s[1]], [mx, e[1]], e, p1]; }
  } else if (H0) { // p0 ra ngang, p1 vào dọc
    const cx = p1[0], cy = p0[1];
    if ((cx - p0[0]) * d0[0] > 4 && (cy - p1[1]) * d1[1] > 4) pts = [p0, [cx, cy], p1];
    else { const s = [p0[0] + d0[0] * g, p0[1]], e = [p1[0], p1[1] + d1[1] * g]; pts = [p0, s, [s[0], e[1]], e, p1]; }
  } else {
    const cx = p0[0], cy = p1[1];
    if ((cy - p0[1]) * d0[1] > 4 && (cx - p1[0]) * d1[0] > 4) pts = [p0, [cx, cy], p1];
    else { const s = [p0[0], p0[1] + d0[1] * g], e = [p1[0] + d1[0] * g, p1[1]]; pts = [p0, s, [e[0], s[1]], e, p1]; }
  }
  const out = []; // bỏ điểm trùng / thẳng hàng
  pts.forEach((p) => { const l = out[out.length - 1]; if (l && Math.abs(l[0] - p[0]) < 0.5 && Math.abs(l[1] - p[1]) < 0.5) return; out.push(p); });
  for (let i = out.length - 2; i > 0; i--) { const a = out[i - 1], b = out[i], c = out[i + 1]; if ((Math.abs(a[0] - b[0]) < 0.5 && Math.abs(b[0] - c[0]) < 0.5) || (Math.abs(a[1] - b[1]) < 0.5 && Math.abs(b[1] - c[1]) < 0.5)) out.splice(i, 1); }
  return out;
}
const flIdxCache = { arr: null, len: -1, map: null };
function flById(id) { // tra hình theo id (bộ nhớ đệm theo mảng nét hiện tại)
  const st = S.doc ? S.doc.strokes : null; if (!st) return null;
  if (flIdxCache.arr !== st || flIdxCache.len !== st.length) { const m = new Map(); st.forEach((s) => { if (s.k === "pn") m.set(s.id, s); }); flIdxCache.arr = st; flIdxCache.len = st.length; flIdxCache.map = m; }
  return flIdxCache.map.get(id) || null;
}
function fcGeom(s, na, nb) { // → { pts (để thử trúng), d (đường vẽ), ar: [[tip, hướng]…], mid }
  na = na || flById(s.a); nb = nb || flById(s.b); if (!na || !nb) return null;
  const p0 = flAnchor(na, s.as), p1 = flAnchor(nb, s.bs), d0 = FL_DIR[s.as], d1 = FL_DIR[s.bs], ty = s.ty || "el", ah = s.ah == null ? 1 : s.ah, w = s.w || 2;
  const L = 9 + w * 1.7; let pts, hp, d; const ar = [];
  const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  if (ty === "cv") {
    const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), k = Math.max(40, dist * 0.42);
    let q0 = p0.slice(), q1 = p1.slice(); const c0 = [p0[0] + d0[0] * k, p0[1] + d0[1] * k], c1 = [p1[0] + d1[0] * k, p1[1] + d1[1] * k];
    if (ah === 1 || ah === 2) { q1 = [p1[0] + d1[0] * L * 0.85, p1[1] + d1[1] * L * 0.85]; ar.push([p1, [-d1[0], -d1[1]]]); }
    if (ah === 2) { q0 = [p0[0] + d0[0] * L * 0.85, p0[1] + d0[1] * L * 0.85]; ar.push([p0, [-d0[0], -d0[1]]]); }
    d = `M${f1(q0[0])} ${f1(q0[1])}C${f1(c0[0])} ${f1(c0[1])} ${f1(c1[0])} ${f1(c1[1])} ${f1(q1[0])} ${f1(q1[1])}`;
    hp = []; for (let i = 0; i <= 24; i++) { const t = i / 24, u = 1 - t; hp.push([u * u * u * p0[0] + 3 * u * u * t * c0[0] + 3 * u * t * t * c1[0] + t * t * t * p1[0], u * u * u * p0[1] + 3 * u * u * t * c0[1] + 3 * u * t * t * c1[1] + t * t * t * p1[1]]); }
    pts = hp;
  } else {
    pts = ty === "st" ? [p0, p1] : flRoute(p0, d0, p1, d1); hp = pts;
    const q = pts.map((p) => p.slice()), n = q.length;
    const shorten = (i, j) => { const u = unit(q[j], q[i]), len = Math.hypot(q[j][0] - q[i][0], q[j][1] - q[i][1]), cut = Math.min(L * 0.85, len * 0.7); q[i] = [q[i][0] - u[0] * cut, q[i][1] - u[1] * cut]; };
    if (ah === 1 || ah === 2) { ar.push([pts[n - 1], unit(pts[n - 2], pts[n - 1])]); shorten(n - 1, n - 2); }
    if (ah === 2) { ar.push([pts[0], unit(pts[1], pts[0])]); shorten(0, 1); }
    if (ty === "st" || q.length === 2) d = `M${f1(q[0][0])} ${f1(q[0][1])}L${f1(q[n - 1][0])} ${f1(q[n - 1][1])}`;
    else { // góc bo tròn
      d = `M${f1(q[0][0])} ${f1(q[0][1])}`;
      for (let i = 1; i < n - 1; i++) {
        const a = q[i - 1], b = q[i], c = q[i + 1], r = Math.min(14, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, Math.hypot(c[0] - b[0], c[1] - b[1]) / 2), u1 = unit(b, a), u2 = unit(b, c);
        d += `L${f1(b[0] + u1[0] * r)} ${f1(b[1] + u1[1] * r)}Q${f1(b[0])} ${f1(b[1])} ${f1(b[0] + u2[0] * r)} ${f1(b[1] + u2[1] * r)}`;
      }
      d += `L${f1(q[n - 1][0])} ${f1(q[n - 1][1])}`;
    }
  }
  let tot = 0; const sg = []; for (let i = 1; i < hp.length; i++) { const l = Math.hypot(hp[i][0] - hp[i - 1][0], hp[i][1] - hp[i - 1][1]); sg.push(l); tot += l; }
  let acc = tot / 2, mid = hp[0]; for (let i = 0; i < sg.length; i++) { if (acc <= sg[i] || i === sg.length - 1) { const t = sg[i] ? Math.min(1, acc / sg[i]) : 0; mid = [hp[i][0] + (hp[i + 1][0] - hp[i][0]) * t, hp[i][1] + (hp[i + 1][1] - hp[i][1]) * t]; break; } acc -= sg[i]; }
  return { pts: hp, d, ar, mid, L };
}
function fcSvg(s) {
  const g = fcGeom(s); if (!g) return "";
  const c = bgInkFix(s.c || FL_CONN_DEF), w = s.w || 2, dsh = s.ds ? ` stroke-dasharray="${f1(w * 3.4)} ${f1(w * 2.4)}"` : "";
  let o = `<g data-sid="${esc(s.id)}" class="mm-pc"><path d="${g.d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dsh}/>`;
  g.ar.forEach((a) => { const t = a[0], u = a[1], L = g.L, bx = t[0] - u[0] * L, by = t[1] - u[1] * L, px = -u[1] * L * 0.46, py = u[0] * L * 0.46; o += `<path d="M${f1(t[0])} ${f1(t[1])}L${f1(bx + px)} ${f1(by + py)}L${f1(bx - px)} ${f1(by - py)}Z" fill="${c}" stroke="${c}" stroke-width="1.2" stroke-linejoin="round"/>`; });
  if (s.t) {
    const fs = 14, font = "600 " + fs + "px " + fontCss(FONTS[0][0]), tw0 = tw(s.t, font), pw = tw0 + 16, ph = fs + 10, fam = fontCss(FONTS[0][0]).replace(/"/g, "'");
    o += `<rect x="${f1(g.mid[0] - pw / 2)}" y="${f1(g.mid[1] - ph / 2)}" width="${f1(pw)}" height="${f1(ph)}" rx="${f1(ph / 2)}" fill="${(S.T && S.T.surface) || "#fff"}" stroke="${c}" stroke-width="1.2"/><text x="${f1(g.mid[0])}" y="${f1(g.mid[1])}" text-anchor="middle" dominant-baseline="central" font-family="${fam}" font-size="${fs}" font-weight="600" fill="${(S.T && S.T.ink) || "#17150F"}" xml:space="preserve">${esc(s.t)}</text>`;
  }
  return o + "</g>";
}
function fcBBox(s) { const g = fcGeom(s); if (!g) return [[0, 0], [0, 0]]; let a = 1e9, b = 1e9, c = -1e9, e = -1e9; g.pts.forEach((p) => { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); e = Math.max(e, p[1]); }); const pd = (s.w || 2) + 10; return [[a - pd, b - pd], [c + pd, e + pd]]; }
function fcHit(s, x, y, r) {
  const g = fcGeom(s); if (!g) return false; r += (s.w || 2) / 2 + 3;
  for (let i = 1; i < g.pts.length; i++) if (ptSeg(x, y, g.pts[i - 1][0], g.pts[i - 1][1], g.pts[i][0], g.pts[i][1]) <= r) return true;
  if (s.t) { const fs = 14, pw = tw(s.t, "600 " + fs + "px " + fontCss(FONTS[0][0])) + 16; if (Math.abs(x - g.mid[0]) <= pw / 2 && Math.abs(y - g.mid[1]) <= (fs + 10) / 2) return true; }
  return false;
}
function flRepaintConns(id) { // hình vừa di chuyển / đổi cỡ → vẽ lại các mũi tên gắn với nó
  if (!S.svgStrokes || !S.doc) return;
  S.doc.strokes.forEach((c) => {
    if (c.k !== "pc" || (c.a !== id && c.b !== id)) return;
    const els = S.svgStrokes.querySelectorAll(`[data-sid="${CSS.escape(c.id)}"]`);
    if (els.length) { els[0].insertAdjacentHTML("beforebegin", fcSvg(c)); els.forEach((e) => e.remove()); }
  });
}
function flConnOf(id) { return S.doc.strokes.filter((c) => c.k === "pc" && (c.a === id || c.b === id)); }

/* ---------- hình đang dưới con trỏ / cạnh gần nhất ---------- */
function flNodeAt(x, y, except) {
  const st = S.doc.strokes, m = 8 / S.view.k;
  for (let i = st.length - 1; i >= 0; i--) { const s = st[i]; if (s.k === "pn" && s.id !== except && x >= s.x - m && x <= s.x + s.w + m && y >= s.y - m && y <= s.y + s.h + m) return s; }
  return null;
}
function flNearSide(n, m) { let best = "l", bd = 1e18; ["t", "r", "b", "l"].forEach((sd) => { const a = flAnchor(n, sd), d = (a[0] - m.x) ** 2 + (a[1] - m.y) ** 2; if (d < bd) { bd = d; best = sd; } }); return best; }
function flFreeSpot(x, y, w, h, side) { // dời hình mới nếu đè lên hình khác
  const st = S.doc.strokes.filter((s) => s.k === "pn"), ov = (a, b) => a.x < b.x + b.w + 14 && a.x + a.w + 14 > b.x && a.y < b.y + b.h + 14 && a.y + a.h + 14 > b.y;
  for (let i = 0; i < 8; i++) { const r = { x, y, w, h }, hit = st.find((s) => ov(r, s)); if (!hit) break; if (side === "r" || side === "l") y = hit.y + hit.h + 26; else x = hit.x + hit.w + 26; }
  return [x, y];
}

/* ---------- tạo hình ---------- */
function flMake(shId, x, y, w, h, from) {
  const sh = FL_BY_ID[shId] || FL_BY_ID.proc, o = { id: uid("s"), k: "pn", sh: sh.id, x: fo2(x), y: fo2(y), w: fo2(w || sh.w), h: fo2(h || sh.h), t: "", c: sh.c };
  if (sh.def) Object.keys(sh.def).forEach((k) => { o[k] = sh.def[k]; });
  if (from) { ["ff", "fs"].forEach((k) => { if (from[k] != null) o[k] = from[k]; }); if (from.sh === sh.id) ["c", "fc", "fa", "nf", "sw", "ds", "b", "i", "u", "al", "va", "tc"].forEach((k) => { if (from[k] != null) o[k] = from[k]; else if (k !== "c") delete o[k]; }); }
  return o;
}
function flConn(a, as, b, bs, from) { const c = { id: uid("s"), k: "pc", a: a.id, as, b: b.id, bs }; if (from) ["ty", "c", "w", "ds", "ah"].forEach((k) => { if (from[k] != null) c[k] = from[k]; }); return c; }
function flLastConn() { const st = S.doc.strokes; for (let i = st.length - 1; i >= 0; i--) if (st[i].k === "pc") return st[i]; return null; }
function flCenterPt() { const rc = cvRect(), W = S.cv.clientWidth || 800, H = S.cv.clientHeight || 600; return toMap(rc.left + W / 2, rc.top + H / 2); }
function flCommit(newOnes, selId, edit) {
  newOnes.forEach((o) => S.doc.strokes.push(o)); refresh(); touch(); syncUI();
  if (selId) { foSelect(selId); if (edit) flEdit(selId, true); }
}
function flAddAt(shId, x, y, w, h) { // một hình mới (có thể kèm kích thước kéo)
  const sh = FL_BY_ID[shId] || FL_BY_ID.proc; w = w || sh.w; h = h || sh.h;
  const o = flMake(shId, x, y, w, h, null); if (!(w >= 24)) o.w = 24;
  stopEdit(true); stopTextEdit(true); pushUndo(); flCommit([o], o.id, true); return o;
}
function flQuickNext(src, side) { // bấm 1 lần vào nút tròn: thêm bước kế tiếp + mũi tên
  const shId = src.sh === "dec" || src.sh === "term" ? "proc" : src.sh, sh = FL_BY_ID[shId], same = shId === src.sh, w = same ? src.w : sh.w, h = same ? src.h : sh.h, gap = 70;
  let x, y; const d = FL_DIR[side];
  if (side === "r") { x = src.x + src.w + gap; y = src.y + src.h / 2 - h / 2; } else if (side === "l") { x = src.x - gap - w; y = src.y + src.h / 2 - h / 2; } else if (side === "b") { x = src.x + src.w / 2 - w / 2; y = src.y + src.h + gap; } else { x = src.x + src.w / 2 - w / 2; y = src.y - gap - h; }
  [x, y] = flFreeSpot(x, y, w, h, side);
  const n = flMake(shId, x, y, w, h, src), c = flConn(src, side, n, FL_OPP[side], flLastConn());
  stopEdit(true); stopTextEdit(true); pushUndo(); flCommit([n, c], n.id, true);
}
function flBranchNew(src, side, shId, m) { // kéo ra chỗ trống rồi chọn hình
  const sh = FL_BY_ID[shId], same = shId === src.sh, w = same ? src.w : sh.w, h = same ? src.h : sh.h; let x, y;
  if (side === "r") { x = m.x; y = m.y - h / 2; } else if (side === "l") { x = m.x - w; y = m.y - h / 2; } else if (side === "b") { x = m.x - w / 2; y = m.y; } else { x = m.x - w / 2; y = m.y - h; }
  const n = flMake(shId, x, y, w, h, src), c = flConn(src, side, n, FL_OPP[side], flLastConn());
  stopEdit(true); stopTextEdit(true); pushUndo(); flCommit([n, c], n.id, true);
}
function flConnect(a, as, b, bs) { // nối hai hình có sẵn (kể cả nối vòng lại)
  if (S.doc.strokes.some((c) => c.k === "pc" && c.a === a.id && c.b === b.id && c.as === as && c.bs === bs)) return toast("Hai hình này đã nối với nhau ở đúng cạnh đó");
  const c = flConn(a, as, b, bs, flLastConn()); pushUndo(); flCommit([c], c.id, false);
  toast("Đã nối mũi tên — bấm vào mũi tên để đổi kiểu, màu hoặc ghi nhãn", "ok");
}
function flTemplate() { // mẫu: Bắt đầu → Bước → Quyết định → (Có) Kết thúc / (Không) quay lại
  const p = flCenterPt(), x0 = p.x - 90, y0 = p.y - 260; stopEdit(true); stopTextEdit(true);
  const a = flMake("term", x0 - 0, y0, 180, 60), b = flMake("proc", x0, y0 + 120, 180, 84), c = flMake("dec", x0 - 10, y0 + 270, 200, 124), d = flMake("term", x0, y0 + 460, 180, 60), e = flMake("proc", x0 + 330, y0 + 288, 180, 84);
  a.t = "Bắt đầu"; b.t = "Làm bước 1"; c.t = "Đạt yêu cầu?"; d.t = "Kết thúc"; e.t = "Sửa lại"; e.c = "#EF5B5B";
  const k1 = flConn(a, "b", b, "t"), k2 = flConn(b, "b", c, "t"), k3 = flConn(c, "b", d, "t"), k4 = flConn(c, "r", e, "l"), k5 = flConn(e, "t", b, "r");
  k3.t = "Có"; k4.t = "Không"; k5.t = "Làm lại";
  pushUndo(); S.doc.strokes.push(a, b, c, d, e, k1, k2, k3, k4, k5); refresh(); touch(); syncUI(); S.flowTool = null; toast("Đã thêm mẫu quy trình — bấm đúp vào từng hình để sửa chữ", "ok");
}

/* Khung Business Model Canvas (9 ô): 1 bấm là chèn đủ khung + tiêu đề từng ô + gợi ý để sửa lại. Chỉ dùng hình có sẵn (pn) nên lưu / đồng bộ / hoàn tác như bình thường. */
Object.assign(ICONS, { grid2: "M3 4h5v10H3zM9.5 4h5v4.5h-5zM9.5 10h5v4h-5zM16 4h5v10h-5zM3 16h8.5v4H3zM12.5 16H21v4h-8.5z", vpc: "M3 5h8v14H3zM13 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M11 12h2", imgdl: "M12 4v11M7.5 11l4.5 4.5 4.5-4.5M4 19h16" });
/* Khung Business Model Canvas (9 ô, số 1→9 = thứ tự nên điền) và Khung giá trị khách hàng (Value Proposition Canvas): 1 bấm là chèn đủ khung + tiêu đề + gợi ý để sửa lại.
   Chỉ dùng hình có sẵn (pn / pc) nên lưu / đồng bộ / hoàn tác như bình thường; nút "Tải hình" xuất cả khung ra PNG. */
const FL_BMC = [ // [tên, cột, hàng, số hàng chiếm (0 = hàng dưới), màu, gợi ý]
  ["👥 1. Khách hàng mục tiêu", 4, 0, 2, "#16A34A", "• Khách hàng chính là ai?\n• Độ tuổi, nhu cầu, hành vi, nơi họ ở…\n• Họ đang gặp khó khăn gì?"],
  ["🎁 2. Giá trị cung cấp", 2, 0, 2, "#F28C28", "• Mình giải quyết vấn đề gì cho khách?\n• Vì sao khách chọn mình thay vì đối thủ?\n• Sản phẩm / dịch vụ nào?"],
  ["📣 3. Kênh tiếp cận", 3, 1, 1, "#10B981", "• Tiếp cận và bán cho khách qua đâu?\n• Facebook, TikTok, website, Zalo…"],
  ["💬 4. Quan hệ khách hàng", 3, 0, 1, "#10B981", "• Chăm sóc khách thế nào?\n• Tư vấn riêng, cộng đồng, tự phục vụ…"],
  ["💰 5. Dòng doanh thu", 2.5, 2, 0, "#0E9F6E", "• Khách trả tiền cho cái gì, bằng cách nào?\n• Bán lẻ, gói tháng, hoa hồng, quảng cáo…"],
  ["🧰 6. Nguồn lực chính", 1, 1, 1, "#3B82F6", "• Cần những gì để vận hành?\n• Con người, tiền, công nghệ, thương hiệu, dữ liệu…"],
  ["⚙️ 7. Hoạt động chính", 1, 0, 1, "#3B82F6", "• Việc quan trọng nhất phải làm để tạo ra giá trị?\n• Sản xuất, bán hàng, marketing…"],
  ["🤝 8. Đối tác chính", 0, 0, 2, "#6C63FF", "• Ai là nhà cung cấp, đối tác then chốt?\n• Họ giúp mình việc gì?"],
  ["💸 9. Cơ cấu chi phí", 0, 2, 0, "#EF5B5B", "• Những khoản chi lớn nhất là gì?\n• Chi phí cố định, chi phí biến đổi…"]
];
function flFreeY(x0, y0, W, H) { // khung mới không đè lên hình đã có: nếu trùng thì đặt ngay bên dưới
  for (let i = 0; i < 30; i++) {
    const hit = S.doc.strokes.filter((s) => s.k === "pn" && s.x < x0 + W && s.x + s.w > x0 && s.y < y0 + H && s.y + s.h > y0).sort((a, b) => (b.y + b.h) - (a.y + a.h))[0];
    if (!hit) break; y0 = Math.ceil(hit.y + hit.h + 70);
  }
  return y0;
}
function flPut(out, o, set) { Object.assign(o, set); out.push(o); return o; }
function flBlock(out, x, y, w, h, name, color, hint, hh, fs, hs) { // một ô: khung màu nhạt + thanh tiêu đề + vùng chữ gợi ý
  flPut(out, flMake("proc", x, y, w, h), { t: "", c: color, fc: color, fa: 9, sw: 2.5 });
  flPut(out, flMake("proc", x + 10, y + 10, w - 20, hh), { t: name, c: color, fc: color, fa: 100, sw: 0, tc: "#FFFFFF", b: 1, fs: fs || 19, al: "c", va: "m" });
  flPut(out, flMake("text", x + 16, y + hh + 22, w - 32, h - hh - 34), { t: hint, al: "l", va: "t", fs: hs || 18, tc: "#7A7567", lh: 1.35 });
}
function flFinish(out, x0, y0, W, H, msg) {
  pushUndo(); S.doc.strokes.push(...out); refresh(); touch(); syncUI(); S.flowTool = null;
  fitView(true, { x0, y0: y0 - 110, x1: x0 + W, y1: y0 + H }, true); /* chừa chỗ cho thanh hình vẽ phía trên */
  toast(msg, "ok", 6500);
}
function flBmc() {
  const p = flCenterPt(), P = 22, CW = 312, G = 12, RH = 292, TH = 68, BH = 250, HH = 56;
  const gw = 5 * CW + 4 * G, W = gw + 2 * P, H = P + TH + G + 2 * RH + G + G + BH + P, x0 = Math.round(p.x - W / 2), y0 = flFreeY(Math.round(p.x - W / 2), Math.round(p.y - H / 2), W, H), gx = x0 + P, gy = y0 + P + TH + G;
  stopEdit(true); stopTextEdit(true);
  const out = [];
  flPut(out, flMake("frame", x0, y0, W, H), { t: "", c: "#6B665A", fc: "#FFFFFF", fa: 100, ds: 0, sw: 3, al: "l", va: "t" });
  flPut(out, flMake("text", gx, y0 + P, gw * 0.62, TH), { t: "Business Model Canvas — tên dự án của bạn", al: "l", va: "m", fs: 34, b: 1, tc: "#17150F" });
  flPut(out, flMake("text", gx + gw * 0.62, y0 + P, gw * 0.38, TH), { t: "Số trên mỗi ô = thứ tự nên điền (1 → 9)", al: "r", va: "m", fs: 18, tc: "#7A7567" });
  FL_BMC.forEach(([name, col, row, span, color, hint]) => {
    let x, y, w, h;
    if (span === 0) { const hw = (gw - G) / 2; w = hw; h = BH; x = gx + (col === 0 ? 0 : hw + G); y = gy + 2 * RH + 2 * G; }
    else { x = gx + col * (CW + G); y = gy + row * (RH + G); w = CW; h = span * RH + (span - 1) * G; }
    flBlock(out, x, y, w, h, name, color, hint, HH, 18, 18);
  });
  flFinish(out, x0, y0, W, H, "Đã thêm khung Business Model Canvas — số 1→9 là thứ tự nên điền. Bấm đúp vào từng ô để sửa chữ, nút “Tải hình” để lưu thành ảnh");
}
const FL_VPC = [ // hồ sơ khách hàng (hình tròn) rồi bản đồ giá trị (hình vuông)
  ["🎯 1. Việc khách cần làm", "#3B82F6", "• Khách đang muốn hoàn thành việc gì?\n• Việc chức năng, xã hội, cảm xúc…"],
  ["😣 2. Nỗi đau của khách", "#EF5B5B", "• Điều gì làm khách khó chịu, sợ, tốn công?\n• Rủi ro, chi phí, trở ngại…"],
  ["😊 3. Lợi ích mong muốn", "#16A34A", "• Khách mong đạt được điều gì?\n• Tiết kiệm, tiện hơn, được công nhận…"],
  ["🛍️ 4. Sản phẩm & dịch vụ", "#F28C28", "• Mình đang cung cấp những sản phẩm, dịch vụ nào?\n• Khóa học, tài liệu, tư vấn…"],
  ["💊 5. Giải tỏa nỗi đau", "#EF5B5B", "• Mình giúp khách hết khó chịu thế nào?\n• Giảm rủi ro, giảm chi phí, bớt công sức…"],
  ["🚀 6. Tạo ra lợi ích", "#16A34A", "• Mình giúp khách đạt thêm điều gì?\n• Kết quả, tiện lợi, niềm vui…"]
];
function flVpc() {
  const p = flCenterPt(), P = 26, D = 860, GAP = 120, TH = 68, CH = 52;
  const W = 2 * P + 2 * D + GAP, H = P + TH + 10 + D + P, x0 = Math.round(p.x - W / 2), y0 = flFreeY(Math.round(p.x - W / 2), Math.round(p.y - H / 2), W, H), lx = x0 + P, rx = lx + D + GAP, gy = y0 + P + TH + 10;
  stopEdit(true); stopTextEdit(true);
  const out = [], V = FL_VPC;
  flPut(out, flMake("frame", x0, y0, W, H), { t: "", c: "#6B665A", fc: "#FFFFFF", fa: 100, ds: 0, sw: 3, al: "l", va: "t" });
  flPut(out, flMake("text", lx, y0 + P, (W - 2 * P) * 0.6, TH), { t: "Khung giá trị khách hàng — tên dự án của bạn", al: "l", va: "m", fs: 34, b: 1, tc: "#17150F" });
  flPut(out, flMake("text", lx + (W - 2 * P) * 0.6, y0 + P, (W - 2 * P) * 0.4, TH), { t: "Điền từ phải sang trái: số 1 → 6", al: "r", va: "m", fs: 18, tc: "#7A7567" });
  // trái: bản đồ giá trị (hình vuông)
  const L = flPut(out, flMake("proc", lx, gy, D, D), { t: "", c: "#F28C28", fc: "#F28C28", fa: 6, sw: 3 });
  flPut(out, flMake("proc", lx + D / 2 - 230, gy + 16, 460, CH), { t: "🎁 BẢN ĐỒ GIÁ TRỊ", c: "#F28C28", fc: "#F28C28", fa: 100, sw: 0, tc: "#17150F", b: 1, fs: 22, al: "c", va: "m" });
  const ax = lx + 28, ay = gy + 16 + CH + 20, aw = D - 56, ah = D - (ay - gy) - 28, cw = Math.round((aw - 16) / 2), hh = Math.round((ah - 16) / 2);
  flBlock(out, ax, ay, cw, ah, V[3][0], V[3][1], V[3][2], 58, 21, 21);
  flBlock(out, ax + cw + 16, ay, aw - cw - 16, hh, V[5][0], V[5][1], V[5][2], 58, 21, 21);
  flBlock(out, ax + cw + 16, ay + hh + 16, aw - cw - 16, ah - hh - 16, V[4][0], V[4][1], V[4][2], 58, 21, 21);
  // phải: hồ sơ khách hàng (hình tròn, ô nằm trong hình vuông nội tiếp)
  const C = flPut(out, flMake("cir", rx, gy, D, D), { t: "", c: "#3B82F6", fc: "#3B82F6", fa: 6, sw: 3, fs: 20, b: 0 });
  flPut(out, flMake("proc", rx + D / 2 - 190, gy + 50, 380, CH), { t: "🧑 HỒ SƠ KHÁCH HÀNG", c: "#3B82F6", fc: "#3B82F6", fa: 100, sw: 0, tc: "#FFFFFF", b: 1, fs: 22, al: "c", va: "m" });
  const side = 580, top = 40, sx = rx + (D - side) / 2, sy = gy + (D - side) / 2 + 26, sw2 = Math.round((side - 14) / 2), sh2 = Math.round((side - top - 14) / 2);
  flBlock(out, sx, sy, sw2, sh2, V[2][0], V[2][1], V[2][2], 58, 20, 20);
  flBlock(out, sx, sy + sh2 + 14, sw2, sh2, V[1][0], V[1][1], V[1][2], 58, 20, 20);
  flBlock(out, sx + sw2 + 14, sy, side - sw2 - 14, side - top, V[0][0], V[0][1], V[0][2], 58, 20, 20);
  const mx = lx + D; // giữa hai khối: mũi tên hai chiều + chữ "Khớp" (dùng chữ, vì khung ngoài vẽ sau đường nối sẽ che mất mũi tên)
  flPut(out, flMake("text", mx, gy + D / 2 - 56, GAP, 70), { t: "↔", al: "c", va: "m", fs: 64, b: 1, tc: "#6B665A" });
  flPut(out, flMake("text", mx, gy + D / 2 + 12, GAP, 36), { t: "Khớp", al: "c", va: "m", fs: 22, b: 1, tc: "#6B665A" });
  flFinish(out, x0, y0, W, H, "Đã thêm Khung giá trị khách hàng — bên phải là hồ sơ khách hàng (1→3), bên trái là bản đồ giá trị (4→6). Bấm đúp vào từng ô để điền");
}

function flPopMenu(btn, items, onPick) { // menu nhỏ dưới nút: items = [[mã, chữ]]
  const host = q(".mm-main"); if (!host) return; const old = host.querySelector(".mm-flmenu"); if (old) { old.remove(); return; }
  const el = document.createElement("div"); el.className = "mm-menu mm-flmenu"; el.setAttribute("role", "menu");
  el.innerHTML = items.map(([k, t]) => `<button type="button" role="menuitem" data-flm="${esc(String(k))}">${esc(t)}</button>`).join("");
  host.appendChild(el);
  const br = btn.getBoundingClientRect(), mr = host.getBoundingClientRect(), w = el.offsetWidth;
  el.style.left = Math.max(8, Math.min(br.left - mr.left, mr.width - w - 8)) + "px"; el.style.top = (br.bottom - mr.top + 6) + "px"; el.style.display = "flex"; el.style.flexDirection = "column"; el.style.maxHeight = Math.max(160, mr.height - (br.bottom - mr.top) - 20) + "px"; el.style.overflowY = "auto";
  const off = (e) => { if (el.contains(e.target) || (btn.contains && btn.contains(e.target))) return; el.remove(); document.removeEventListener("pointerdown", off, true); };
  el.addEventListener("mousedown", (e) => e.preventDefault()); /* giữ vùng bôi đen đang sửa */
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-flm]"); if (!b) return; el.remove(); document.removeEventListener("pointerdown", off, true); onPick(b.dataset.flm); });
  setTimeout(() => document.addEventListener("pointerdown", off, true), 0);
}
function flTplMenu(btn) {
  flPopMenu(btn, [["tpl", "Quy trình mẫu (Bắt đầu → Kết thúc)"], ["bmc", "Mô hình kinh doanh — Business Model Canvas (9 ô)"], ["vpc", "Khung giá trị khách hàng — Value Proposition Canvas"]], (k) => { if (k === "tpl") flTemplate(); else if (k === "bmc") flBmc(); else flVpc(); });
}

/* ---- tải khung / quy trình thành hình PNG ---- */
function flFrameName(fr) {
  if (fr.q === 1) return sqName(fr);
  const own = (fr.t || "").split("\n")[0].trim(); if (own) return own;
  const tt = S.doc.strokes.filter((s) => s.k === "pn" && s.sh === "text" && s.t && s.t.trim() && sqIn(s, fr)).filter((s) => s.y < fr.y + fr.h * 0.25).sort((a, b) => a.y - b.y || a.x - b.x)[0]; /* chữ đầu tiên ở phần trên của khung = tiêu đề */
  return (tt && tt.t.split("\n")[0].trim()) || "khung-so-do";
}
function flBoxOf(list) { const pad = 24; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; list.forEach((s) => { a = Math.min(a, s.x); b = Math.min(b, s.y); c = Math.max(c, s.x + s.w); d = Math.max(d, s.y + s.h); }); return { x: a - pad, y: b - pad, w: c - a + 2 * pad, h: d - b + 2 * pad, k: "pn", sh: "frame", t: "", id: "box" }; }
const flNm = (t, d) => ((t || "").split("\n")[0].trim().slice(0, 48)) || d;
function flTargetOf(sel) { // khung (hoặc cụm hình nối nhau) chứa hình sel
  const st = S.doc.strokes, pn = st.filter((s) => s.k === "pn"), frames = pn.filter((s) => s.sh === "frame" || s.q === 1), area = (f) => f.w * f.h;
  const one = sel.k === "pn" ? sel : st.find((x) => x.id === sel.a); if (!one) return null;
  if (one.q === 1) return one;
  const hold = frames.filter((f) => f !== one && sqIn(one, f)).sort((a, b) => area(b) - area(a))[0]; if (hold) return hold;
  if (frames.indexOf(one) >= 0) return one;
  const seen = new Set([one.id]); let grow = true; while (grow) { grow = false; st.forEach((c) => { if (c.k === "pc" && (seen.has(c.a) !== seen.has(c.b))) { seen.add(c.a); seen.add(c.b); grow = true; } }); }
  const ns = pn.filter((x) => seen.has(x.id)); return ns.length > 1 ? flBoxOf(ns) : null;
}
function flCandidates() { // mọi khung / quy trình có thể tải trong bản đồ này (khung ngoài cùng + cụm hình nối nhau không nằm trong khung)
  const st = S.doc.strokes, pn = st.filter((s) => s.k === "pn"), frames = pn.filter((s) => s.sh === "frame" || s.q === 1);
  const top = frames.filter((f) => !frames.some((g) => g !== f && g.w * g.h > f.w * f.h && sqIn(f, g)));
  const out = top.map((f) => ({ fr: f, name: flFrameName(f) }));
  const loose = pn.filter((s) => !top.some((f) => f === s || sqIn(s, f))), left = new Set(loose.map((s) => s.id));
  while (left.size) {
    const id = left.values().next().value, seen = new Set([id]); let grow = true; while (grow) { grow = false; st.forEach((c) => { if (c.k === "pc" && (seen.has(c.a) !== seen.has(c.b))) { const o = seen.has(c.a) ? c.b : c.a; if (left.has(o)) { seen.add(c.a); seen.add(c.b); grow = true; } } }); }
    seen.forEach((x) => left.delete(x)); const ns = pn.filter((x) => seen.has(x.id));
    if (ns.length > 1) { const first = ns.slice().sort((a, b) => a.y - b.y || a.x - b.x).find((x) => x.t && x.t.trim()); out.push({ fr: flBoxOf(ns), name: "Quy trình: " + flNm(first && first.t, "các hình nối nhau"), loose: 1 }); }
  }
  out.sort((a, b) => a.fr.y - b.fr.y || a.fr.x - b.fr.x);
  const cnt = {}; out.forEach((c) => { cnt[c.name] = (cnt[c.name] || 0) + 1; }); const run = {};
  out.forEach((c) => { if (cnt[c.name] > 1) { run[c.name] = (run[c.name] || 0) + 1; c.name += " (" + run[c.name] + ")"; } });
  return out;
}
function flDoExport(c) { // chọn (bôi đen) cả khung rồi tải, để thấy rõ đang tải khung nào
  const fr = c.fr; if (fr.id !== "box") { try { gsSet(sqMembers(fr).map((x) => x.id)); } catch (e) { /* ignore */ } }
  toast("Đang tải hình: " + c.name, "info", 2500);
  return sqExport(fr, fr.id === "box" ? c.name.replace(/^Quy trình: /, "") || "so-do-hinh-ve" : flFrameName(fr));
}
function flDownload(btn) {
  if (!S.doc) return;
  const one = typeof foCur === "function" ? foCur() : null, picked = (one ? [one] : gsList()).filter((x) => x.k === "pn" || x.k === "pc");
  const tg = []; picked.forEach((x) => { const t = flTargetOf(x); if (t && !tg.some((y) => y === t || (y.id === "box" && t.id === "box" && y.x === t.x && y.y === t.y))) tg.push(t); });
  if (tg.length === 1) return flDoExport({ fr: tg[0], name: tg[0].id === "box" ? "Quy trình đang chọn" : flFrameName(tg[0]) }); /* đang chọn hình thuộc đúng 1 khung → tải khung đó */
  const list = flCandidates();
  if (!list.length) return toast("Chưa có hình vẽ nào để tải. Hãy thêm khung (Khung mẫu ▾) hoặc vẽ vài hình nối nhau trước", "info", 4500);
  if (list.length === 1) return flDoExport(list[0]);
  flPopMenu(btn, list.map((c, i) => [i, "Tải: " + c.name]).concat([["help", "ℹ︎ Hoặc bấm chuột phải vào khung → “Tải hình…”"]]), (k) => { if (k !== "help") flDoExport(list[+k]); });
}

/* ---------- gõ chữ trong hình ---------- */
function flEdit(id, isNew) {
  const s = flGet(id); if (!s || S.embed || S.present) return; if (foLocked(s)) return foLockToast();
  if (S.flEd) flEditStop(true); if (S.editing) stopEdit(true); if (S.tedit) stopTextEdit(true);
  if (!S.fta || !S.fta.isConnected || S.fta.tagName !== "DIV") {
    if (S.fta && S.fta.parentNode) S.fta.remove();
    const ta = document.createElement("div"); ta.className = "mm-fta"; ta.contentEditable = "true"; ta.spellcheck = false; ta.setAttribute("role", "textbox"); ta.setAttribute("aria-multiline", "true"); ta.setAttribute("aria-label", "Nội dung hình"); S.cv.appendChild(ta); S.fta = ta;
    ta.addEventListener("input", () => flEdInput());
    ta.addEventListener("beforeinput", (ev) => { if (ev.inputType === "insertLineBreak") { ev.preventDefault(); document.execCommand("insertParagraph"); } });
    ta.addEventListener("paste", (ev) => { ev.preventDefault(); const tx = ((ev.clipboardData || window.clipboardData).getData("text/plain") || "").replace(/\r/g, ""); tx.split("\n").forEach((ln, i) => { if (i) document.execCommand("insertParagraph"); if (ln) document.execCommand("insertText", false, ln); }); });
    ["drop", "dragstart"].forEach((n) => ta.addEventListener(n, (ev) => ev.preventDefault()));
    ta.addEventListener("keydown", (ev) => {
      ev.stopPropagation(); const mod = ev.ctrlKey || ev.metaKey, k = (ev.key || "").toLowerCase();
      if (ev.key === "Escape") { ev.preventDefault(); flEditStop(true); }
      else if (ev.key === "Enter" && mod) { ev.preventDefault(); flEditStop(true); }
      else if (mod && !ev.altKey && (k === "b" || k === "i" || k === "u")) { ev.preventDefault(); flAct(k); }
      else if (mod && !ev.altKey && (k === "z" || k === "y") && S.flEd && S.flEd.rebuilt) { ev.preventDefault(); flEditStop(true); if (k === "y" || ev.shiftKey) doRedo(); else doUndo(); }
    });
    ta.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    ta.addEventListener("blur", () => { setTimeout(() => { if (S.flEd && document.activeElement !== S.fta && !(document.activeElement && document.activeElement.closest && document.activeElement.closest(".mm-flb,.mm-flmenu"))) flEditStop(true); }, 0); });
    document.addEventListener("selectionchange", () => { const e = S.flEd; if (!e || !S.fta) return; const sel = rtEdSel(S.fta); if (!sel) return; e.sel = sel; const s0 = flGet(e.id); if (s0 && S.flBar && !S.flBar.hidden) flBarSync(s0); });
  }
  const ta = S.fta; rtEdBuild(ta, s); ta.hidden = false;
  S.flEd = { id, snap: snapshot(), orig: rtSig(s), o3: { t: s.t || "", rs: s.rs ? JSON.parse(JSON.stringify(s.rs)) : null, ls: s.ls ? s.ls.slice() : null }, isNew: !!isNew, h0: s.h, sel: null, rebuilt: false };
  foRepaint(s); flPlaceEd();
  const len = String(s.t || "").length;
  try { ta.focus({ preventScroll: true }); rtEdSetSel(ta, len, len); } catch (e) {}
  setTimeout(() => { if (S.flEd && S.flEd.id === id) { try { S.fta.focus({ preventScroll: true }); } catch (e) {} } }, 0);
  if (!S.flHintShown) { S.flHintShown = true; toast("Gõ nội dung — bôi đen chữ rồi bấm B / I / U / cỡ chữ để chỉnh riêng phần đó · bấm ra ngoài hoặc Esc để xong", "ok", 4500); }
}
function flEdInput() { // gõ chữ trong hộp: cập nhật mô hình + khung cao thêm nếu cần
  const e = S.flEd; if (!e || !S.fta) return; const o = flGet(e.id); if (!o) return;
  const r = rtEdRead(S.fta); rtStore(o, r.t, r.chars, r.ls);
  if (flFitH(o)) { foRepaint(o); foDraw(); }
  flPlaceEd();
}
function flEdMid() { // trước khi áp một thay đổi định dạng giữa lúc đang gõ: chốt phần chữ đã gõ thành một bước hoàn tác riêng
  const e = S.flEd; if (!e) return; const o = flGet(e.id); if (!o) return;
  if (S.fta) { const r = rtEdRead(S.fta); rtStore(o, r.t, r.chars, r.ls); }
  const sg = rtSig(o); if (sg !== e.orig) { pushUndo(e.snap); e.orig = sg; }
}
function flEdPost() { const e = S.flEd; if (!e) return; const o = flGet(e.id); if (!o) return; e.snap = snapshot(); e.orig = rtSig(o); }
function flEdRefresh() { // dựng lại hộp sửa theo mô hình (sau khi đổi định dạng), giữ vùng bôi đen
  const e = S.flEd; if (!e || !S.fta) return; const o = flGet(e.id); if (!o) return; const sel = rtEdSel(S.fta) || e.sel;
  rtEdBuild(S.fta, o); e.rebuilt = true; flPlaceEd();
  try { S.fta.focus({ preventScroll: true }); if (sel) rtEdSetSel(S.fta, sel.a, sel.b); } catch (er) {}
}
function flPlaceEd() {
  const e = S.flEd, ta = S.fta; if (!e || !ta) return; const s = flGet(e.id); if (!s) return flEditStop(false);
  const L = flLay(s), k = S.view.k, col = flTextCol(s);
  ta.style.left = S.view.x + L.ax * k + "px"; ta.style.top = S.view.y + L.ay * k + "px"; ta.style.width = L.aw * k + "px"; ta.style.height = L.ah * k + "px";
  ta.style.paddingTop = Math.max(0, (L.y0 - L.ay) * k) + "px"; ta.style.fontFamily = L.css; ta.style.fontSize = L.fs * k + "px"; ta.style.lineHeight = L.lh * k + "px";
  ta.style.fontWeight = s.b ? 700 : 400; ta.style.fontStyle = s.i ? "italic" : "normal"; ta.style.textDecoration = s.u ? "underline" : "none";
  ta.style.textAlign = L.al === "l" ? "left" : L.al === "r" ? "right" : "center"; ta.style.color = col; ta.style.caretColor = col;
  const pi = L.pinfo || (String(s.t || "").split("\n").map(() => ({ code: "", mk: "", indent: 0 })));
  Array.from(ta.children).forEach((blk, i) => {
    const info = pi[i] || { code: "", mk: "", indent: 0 };
    if (info.mk) { blk.dataset.mk = info.mk; blk.style.paddingLeft = info.indent * k + "px"; blk.style.textAlign = "left"; } else { delete blk.dataset.mk; blk.style.paddingLeft = ""; blk.style.textAlign = ""; }
    blk.dataset.ls = info.code || "";
  });
  ta.querySelectorAll("span").forEach((sp) => { const d = sp.dataset; sp.style.fontWeight = d.b != null ? (+d.b ? "700" : "400") : ""; sp.style.fontStyle = d.i != null ? (+d.i ? "italic" : "normal") : ""; sp.style.textDecoration = d.u != null ? (+d.u ? "underline" : "none") : ""; sp.style.fontSize = d.f ? +d.f * k + "px" : ""; });
}
function flEditStop(commit) {
  const e = S.flEd; if (!e) return; const ta = S.fta, s = flGet(e.id);
  if (s && ta && commit !== false) { const r = rtEdRead(ta); let t = r.t.replace(/\s+$/, ""); rtStore(s, t, r.chars, r.ls); }
  S.flEd = null; if (ta) ta.hidden = true;
  if (s) {
    if (commit !== false) { if (rtSig(s) !== e.orig) { flFitH(s); pushUndo(e.snap); touch(); } }
    else { s.t = e.o3.t; if (e.o3.rs) s.rs = e.o3.rs; else delete s.rs; if (e.o3.ls) s.ls = e.o3.ls; else delete s.ls; s.h = e.h0; }
    refresh(); foDraw();
  }
  syncUI(); if (S.cv && isVisible() && !(document.activeElement && document.activeElement.closest && document.activeElement.closest(".mm-flb"))) S.cv.focus({ preventScroll: true });
}
function flTap(id) { // bấm đúp vào hình = sửa chữ
  const s = foGet(id); if (!s || s.k !== "pn") return; const now = Date.now();
  if (S.flTapL && S.flTapL.id === id && now - S.flTapL.t < 420) { S.flTapL = null; flEdit(id, false); } else S.flTapL = { id, t: now };
}
function flKey(e, field) { // gọi từ onKey (p6.js)
  if (field) return false; const k = e.key;
  if (k === "Escape" && S.flowTool) { e.preventDefault(); S.flowTool = null; syncUI(); return true; }
  if (S.fo && (k === "Enter" || k === "F2")) { const s = foCur(); if (s && s.k === "pn") { e.preventDefault(); flEdit(s.id, false); return true; } }
  return false;
}

/* ---------- vẽ hình mới bằng cách kéo ---------- */
function flNewDown(e) { // S.flowTool đang bật: bấm/kéo trên khung = tạo hình
  if (!S.flowTool || !S.doc || S.mode !== "select" || S.present || S.embed || (e.pointerType === "mouse" && e.button !== 0)) return false;
  e.preventDefault(); S.cv.focus({ preventScroll: true }); const m = toMap(e.clientX, e.clientY);
  S.gesture = { type: "flnew", pid: e.pointerId, sh: S.flowTool, m0: m, sx: e.clientX, sy: e.clientY, moved: false, r: null };
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {} return true;
}
function flRectOf(g, m) { const x = Math.min(g.m0.x, m.x), y = Math.min(g.m0.y, m.y); return { x, y, w: Math.abs(m.x - g.m0.x), h: Math.abs(m.y - g.m0.y) }; }
function flNewMove(e, g) {
  if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return; g.moved = true; }
  const m = toMap(e.clientX, e.clientY); let r = flRectOf(g, m); if (e.shiftKey) { const q = Math.max(r.w, r.h); r = { x: m.x < g.m0.x ? g.m0.x - q : g.m0.x, y: m.y < g.m0.y ? g.m0.y - q : g.m0.y, w: q, h: q }; }
  g.r = r; const sh = FL_BY_ID[g.sh], c = bgAccent("#2D9CDB"), k = S.view.k;
  S.svgLive.innerHTML = sh.d(r.x, r.y, Math.max(r.w, 1), Math.max(r.h, 1)).map((p) => `<path d="${p.d}" fill="${c}" fill-opacity=".1" stroke="${c}" stroke-width="${f1(2 / k)}" stroke-dasharray="${f1(6 / k)} ${f1(4 / k)}"/>`).join("");
}
function flNewEnd(e, g, cancelled) {
  S.svgLive.innerHTML = ""; if (cancelled) return; const sh = FL_BY_ID[g.sh]; S.flowTool = null;
  if (g.moved && g.r && g.r.w >= 30 && g.r.h >= 20) flAddAt(g.sh, g.r.x, g.r.y, g.r.w, g.r.h);
  else flAddAt(g.sh, g.m0.x - sh.w / 2, g.m0.y - sh.h / 2, sh.w, sh.h);
}

/* ---------- kéo mũi tên từ nút tròn quanh hình ---------- */
function flConStart(e, s, side) {
  e.preventDefault(); S.cv.focus({ preventScroll: true });
  S.gesture = { type: "flcon", pid: e.pointerId, id: s.id, side, sx: e.clientX, sy: e.clientY, moved: false, tgt: null, tside: null, m: null };
  try { S.svg.setPointerCapture(e.pointerId); } catch (x) {}
}
function flConMove(e, g) {
  if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return; g.moved = true; }
  const src = flGet(g.id); if (!src) return; const m = toMap(e.clientX, e.clientY), t = flNodeAt(m.x, m.y, src.id), k = S.view.k, c = bgAccent("#2D9CDB");
  g.m = m; g.tgt = t ? t.id : null; g.tside = t ? flNearSide(t, m) : null;
  const a = flAnchor(src, g.side), b = t ? flAnchor(t, g.tside) : [m.x, m.y]; let o = "";
  if (t) { const sh = flShape(t); o += sh.d(t.x, t.y, t.w, t.h).map((p) => `<path d="${p.d}" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-width="${f1(2.5 / k)}"/>`).join(""); ["t", "r", "b", "l"].forEach((sd) => { const p = flAnchor(t, sd), on = sd === g.tside; o += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1((on ? 6 : 3.5) / k)}" fill="${on ? c : "#fff"}" stroke="${c}" stroke-width="${f1(1.6 / k)}"/>`; }); }
  const u = (() => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; })(), L = 12 / k, bx = b[0] - u[0] * L, by = b[1] - u[1] * L;
  o += `<path d="M${f1(a[0])} ${f1(a[1])}L${f1(bx)} ${f1(by)}" stroke="${c}" stroke-width="${f1(2.4 / k)}" stroke-dasharray="${f1(7 / k)} ${f1(5 / k)}" fill="none" stroke-linecap="round"/><path d="M${f1(b[0])} ${f1(b[1])}L${f1(bx - u[1] * L * 0.46)} ${f1(by + u[0] * L * 0.46)}L${f1(bx + u[1] * L * 0.46)} ${f1(by - u[0] * L * 0.46)}Z" fill="${c}"/>`;
  S.svgLive.innerHTML = o;
}
function flConEnd(e, g, cancelled) {
  S.svgLive.innerHTML = ""; if (cancelled) return; const src = flGet(g.id); if (!src) return;
  if (!g.moved) return flQuickNext(src, g.side);
  if (g.tgt) { const t = flGet(g.tgt); if (t) flConnect(src, g.side, t, g.tside); return; }
  if (g.m) flPickMenu(e ? e.clientX : 0, e ? e.clientY : 0, (shId) => { const s2 = flGet(g.id); if (s2) flBranchNew(s2, g.side, shId, g.m); }, src.sh);
}

/* ---------- bảng chọn hình cho bước kế tiếp ---------- */
function flIcon(sh, w, h) {
  const W = w || 44, H = h || 28, sx = sh.id === "cir" || sh.id === "db" ? 0.55 : 1, bw = Math.round((W - 8) * sx), bh = H - 8, x = (W - bw) / 2;
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${sh.d(x, 4, bw, bh).map((p) => `<path d="${p.d}" fill="${p.f ? "currentColor" : "none"}" fill-opacity=".14" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"${sh.id === "frame" ? ' stroke-dasharray="3 2.4"' : ""}/>`).join("")}</svg>`;
}
function flCloseMenu() { if (S.flMenu) { S.flMenu.remove(); S.flMenu = null; } document.removeEventListener("pointerdown", flMenuOut, true); }
function flMenuOut(e) { if (S.flMenu && !S.flMenu.contains(e.target)) flCloseMenu(); }
function flPickMenu(cx, cy, cb, cur) {
  flCloseMenu(); const m = document.createElement("div"); m.className = "mm-flmenu"; m.setAttribute("role", "menu"); m.setAttribute("aria-label", "Chọn hình cho bước kế tiếp");
  const list = FL_SHAPES.filter((s) => s.id !== "frame" && s.id !== "text");
  m.innerHTML = `<div class="mm-flmenu-h">Bước kế tiếp là…</div><div class="mm-flmenu-g">${list.map((s) => `<button type="button" role="menuitem" data-fm="${s.id}" title="${esc(s.n)}">${flIcon(s)}<span>${esc(flShort(s))}</span></button>`).join("")}</div>`;
  S.cv.appendChild(m); const r = cvRect(); let L = cx - r.left + 8, T = cy - r.top + 8; m.style.left = "0px"; m.style.top = "0px";
  const mw = m.offsetWidth, mh = m.offsetHeight; L = clamp(L, 8, Math.max(8, r.width - mw - 8)); T = clamp(T, 8, Math.max(8, r.height - mh - 8)); m.style.left = L + "px"; m.style.top = T + "px";
  m.addEventListener("pointerdown", (e) => e.stopPropagation()); m.addEventListener("click", (e) => { const b = e.target.closest("[data-fm]"); if (!b) return; const id = b.dataset.fm; flCloseMenu(); cb(id); });
  S.flMenu = m; setTimeout(() => document.addEventListener("pointerdown", flMenuOut, true), 0);
  const first = m.querySelector(`[data-fm="${cur && FL_BY_ID[cur] ? cur : "proc"}"]`); if (first) first.focus({ preventScroll: true });
  m.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); flCloseMenu(); } });
}

/* ---------- đối tượng đang chọn: nút tròn nối + dây chọn mũi tên ---------- */
function flConnHandles(s) { // bốn nút tròn nằm ngoài các cạnh
  const k = S.view.k, off = 24 / k; return ["t", "r", "b", "l"].map((sd) => { const a = flAnchor(s, sd), d = FL_DIR[sd]; return { id: "c" + sd, x: a[0] + d[0] * off, y: a[1] + d[1] * off, side: sd, ax: a[0], ay: a[1] }; });
}
function flDrawConnHandle(h, c, k) {
  const r = 10 / k, sw = 1.6 / k, d = FL_DIR[h.side], ang = Math.atan2(d[1], d[0]) * 180 / Math.PI;
  return `<line x1="${f1(h.ax)}" y1="${f1(h.ay)}" x2="${f1(h.x - d[0] * r)}" y2="${f1(h.y - d[1] * r)}" stroke="${c}" stroke-width="${f1(sw)}" stroke-opacity=".5"/><g class="mm-foh mm-foh-cn" data-h="${h.id}"><circle cx="${f1(h.x)}" cy="${f1(h.y)}" r="${f1(r)}" fill="${c}" stroke="#fff" stroke-width="${f1(sw)}"/><g transform="translate(${f1(h.x)} ${f1(h.y)}) rotate(${f1(ang)}) scale(${f1(r / 10 * 1000) / 1000})" pointer-events="none"><path d="M-4 0H4M1 -3.2L4.2 0L1 3.2" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
}
function flConnSel(s) { // mũi tên đang chọn: tô sáng đường đi
  const g = fcGeom(s); if (!g) return ""; const c = bgAccent("#2D9CDB"), k = S.view.k, lk = foLocked(s);
  let o = `<path d="${g.d}" fill="none" stroke="${lk ? "#B7791F" : c}" stroke-opacity=".28" stroke-width="${f1((s.w || 2) + 9 / k)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  [g.pts[0], g.pts[g.pts.length - 1]].forEach((p) => { o += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(4.5 / k)}" fill="#fff" stroke="${c}" stroke-width="${f1(1.6 / k)}"/>`; });
  return o;
}

/* ---------- thanh chỉnh định dạng (hình / mũi tên) ---------- */
const FL_TEXT_COLORS = ["#17150F", "#FFFFFF", "#EF5B5B", "#F28C28", "#E2A81C", "#3FA858", "#14A89A", "#2D9CDB", "#5B6CF0", "#D946A8"];
function flSw(act, v, extra) { return `<button type="button" class="mm-swatch" data-fl="${act}" data-v="${v}" style="background:${v}" aria-label="${esc(extra || "Màu")} ${v}" title="${v}"></button>`; }
const flAl = (a, d) => `<button type="button" class="mm-btn" data-fl="${a}" data-v="${d[0]}" aria-label="${d[1]}" title="${d[1]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="${d[2]}"/></svg></button>`;
function flBarHtml() {
  const N = (inner) => `<div class="mm-pill" data-flr="n">${inner}</div>`, C = (inner) => `<div class="mm-pill" data-flr="c">${inner}</div>`;
  return N(`<select class="mm-tfont" data-fli="sh" aria-label="Kiểu hình" title="Đổi kiểu hình">${FL_SHAPES.map((s) => `<option value="${s.id}">${esc(s.n)}</option>`).join("")}</select>`)
    + N(`<select class="mm-tfont" data-fli="ff" aria-label="Font chữ" title="Font chữ">${FONTS.map((f) => `<option value="${f[0]}" style="font-family:${f[1].replace(/"/g, "'")}">${f[0]}</option>`).join("")}</select>`)
    + N(`<button type="button" class="mm-btn mm-tsm" data-fl="fs-" aria-label="Giảm cỡ chữ" title="Giảm cỡ chữ">−</button><input class="mm-tfs" type="number" min="8" max="200" step="1" inputmode="numeric" data-fli="fs" aria-label="Cỡ chữ"><button type="button" class="mm-btn mm-tsm" data-fl="fs+" aria-label="Tăng cỡ chữ" title="Tăng cỡ chữ">+</button>`)
    + N(`<button type="button" class="mm-btn mm-tsm" data-fl="b" aria-label="In đậm" title="In đậm" style="font-weight:800">B</button><button type="button" class="mm-btn mm-tsm" data-fl="i" aria-label="In nghiêng" title="In nghiêng" style="font-style:italic;font-family:serif">I</button><button type="button" class="mm-btn mm-tsm" data-fl="u" aria-label="Gạch chân" title="Gạch chân" style="text-decoration:underline">U</button>`)
    + N(`<span class="mm-tlab">Căn ngang</span>${flAl("al", ["l", "Căn trái", "M4 6h16M4 12h10M4 18h14"])}${flAl("al", ["c", "Căn giữa", "M4 6h16M7 12h10M5 18h14"])}${flAl("al", ["r", "Căn phải", "M4 6h16M10 12h10M6 18h14"])}<span class="mm-sep"></span><span class="mm-tlab">Dọc</span>${flAl("va", ["t", "Chữ sát trên", "M5 4h14M8 9h8M8 13h8"])}${flAl("va", ["m", "Chữ ở giữa", "M5 12h14M8 7h8M8 17h8"])}${flAl("va", ["b", "Chữ sát dưới", "M5 20h14M8 15h8M8 11h8"])}`)
    + N(`<span class="mm-tlab">Danh sách</span><button type="button" class="mm-btn mm-btn-l mm-fl-list" data-fl="list" aria-haspopup="menu" title="Dấu đầu dòng / đánh số thứ tự cho từng dòng (bôi đen các dòng muốn áp dụng)" aria-label="Dấu đầu dòng và đánh số"><span>• 1. a.</span><span class="mm-lbl"> ▾</span></button>`)
    + N(`<span class="mm-tlab">Màu chữ</span><button type="button" class="mm-swatch mm-sw-auto" data-fl="tc" data-v="" aria-label="Màu chữ tự động" title="Tự động">A</button>${FL_TEXT_COLORS.map((c) => flSw("tc", c, "Màu chữ")).join("")}<input type="color" class="mm-tcol" data-fli="tc" value="#17150f" aria-label="Chọn màu chữ tùy ý" title="Màu chữ tùy ý">`)
    + N(`<span class="mm-tlab">Viền</span>${FL_COLORS.map((c) => flSw("c", c, "Màu viền")).join("")}<input type="color" class="mm-tcol" data-fli="c" value="#2d9cdb" aria-label="Chọn màu viền tùy ý" title="Màu viền tùy ý"><select class="mm-tlh" data-fli="sw" aria-label="Độ dày viền" title="Độ dày viền"><option value="0">Không viền</option><option value="1">Viền mảnh</option><option value="2">Viền vừa</option><option value="3.5">Viền dày</option><option value="5">Viền rất dày</option></select><button type="button" class="mm-btn mm-tsm" data-fl="ds" aria-label="Viền nét đứt" title="Viền nét đứt">- -</button>`)
    + N(`<span class="mm-tlab">Nền</span><button type="button" class="mm-btn mm-tsm mm-fl-nf" data-fl="nf" aria-label="Bật / tắt nền" title="Bật / tắt nền của hình"><span class="mm-fl-nft">Nền: bật</span></button>${FL_COLORS.map((c) => flSw("fc", c, "Màu nền")).join("")}<input type="color" class="mm-tcol" data-fli="fc" value="#2d9cdb" aria-label="Chọn màu nền tùy ý" title="Màu nền tùy ý"><span class="mm-tlab">Đậm</span><input type="range" class="mm-fl-fa" data-fli="fa" min="5" max="100" step="5" value="16" aria-label="Độ đậm của nền"><output class="mm-fl-fav"></output>`)
    + C(`<span class="mm-tlab">Kiểu</span><button type="button" class="mm-btn mm-tsm" data-fl="ty" data-v="el" title="Đường gấp góc vuông">Gấp góc</button><button type="button" class="mm-btn mm-tsm" data-fl="ty" data-v="st" title="Đường thẳng">Thẳng</button><button type="button" class="mm-btn mm-tsm" data-fl="ty" data-v="cv" title="Đường cong">Cong</button>`)
    + C(`<span class="mm-tlab">Mũi tên</span><button type="button" class="mm-btn mm-tsm" data-fl="ah" data-v="1" title="Mũi tên ở đầu cuối">1 đầu</button><button type="button" class="mm-btn mm-tsm" data-fl="ah" data-v="2" title="Mũi tên hai đầu">2 đầu</button><button type="button" class="mm-btn mm-tsm" data-fl="ah" data-v="0" title="Không mũi tên">Không</button><button type="button" class="mm-btn mm-tsm" data-fl="rev" title="Đảo chiều mũi tên">⇄</button>`)
    + C(`<span class="mm-tlab">Màu</span>${FL_COLORS.map((c) => flSw("cc", c, "Màu mũi tên")).join("")}<input type="color" class="mm-tcol" data-fli="cc" value="#6b665a" aria-label="Chọn màu mũi tên tùy ý" title="Màu mũi tên tùy ý"><select class="mm-tlh" data-fli="cw" aria-label="Độ dày mũi tên" title="Độ dày mũi tên"><option value="1">Mảnh</option><option value="2">Vừa</option><option value="3.5">Dày</option><option value="5">Rất dày</option></select><button type="button" class="mm-btn mm-tsm" data-fl="cds" aria-label="Nét đứt" title="Nét đứt">- -</button>`)
    + C(`<span class="mm-tlab">Nhãn</span><input type="text" class="mm-fl-lab" data-fli="lab" maxlength="80" placeholder="VD: Có / Không" aria-label="Nhãn trên mũi tên">`)
    + `<div class="mm-pill"><button type="button" class="mm-btn mm-btn-l" data-fl="sqedit" data-sq-only="1" hidden aria-label="Sửa quy trình" title="Mở bảng sửa nội dung và kiểu khung của quy trình">${ico("edit")}<span class="mm-lbl">Sửa quy trình</span></button><button type="button" class="mm-btn mm-btn-l" data-fl="sqdl" data-sq-only="1" hidden aria-label="Tải hình quy trình" title="Tải hình quy trình này về máy">${ico("download")}<span class="mm-lbl">Tải hình</span></button><button type="button" class="mm-btn mm-btn-l" data-fl="dup" data-flr-only="n" aria-label="Nhân đôi" title="Nhân đôi (Ctrl+C rồi Ctrl+V)">${ico("copy")}<span class="mm-lbl">Nhân đôi</span></button><button type="button" class="mm-btn mm-btn-l" data-fl="lock" aria-label="Khóa" title="Khóa: không bị kéo / xóa nhầm (Ctrl+L)">${ico("lock")}<span class="mm-lbl mm-fl-lkt">Khóa</span></button><button type="button" class="mm-btn mm-btn-l" data-fl="del" aria-label="Xóa" title="Xóa (Delete)">${ico("trash")}<span class="mm-lbl">Xóa</span></button></div>`;
}
function flBarSync(s) {
  const bar = S.flBar; if (!bar || !s) return; const isN = s.k === "pn", sh = isN ? flShape(s) : null;
  { const lb = bar.querySelector(".mm-fl-lkt"); if (lb) lb.textContent = foLocked(s) ? "Mở khóa" : "Khóa"; const db = bar.querySelector('[data-flr-only="n"]'); if (db) db.hidden = !isN; }
  bar.querySelectorAll("[data-sq-only]").forEach((e) => { e.hidden = !(isN && s.q === 1); });
  bar.querySelectorAll('[data-flr="n"]').forEach((e) => { e.hidden = !isN; }); bar.querySelectorAll('[data-flr="c"]').forEach((e) => { e.hidden = isN; });
  const P = (sel, fn) => bar.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", String(!!fn(b.dataset.v))));
  if (isN) {
    const val = (k, d) => (s[k] != null ? s[k] : d), def = sh.def || {};
    bar.querySelector('[data-fli="sh"]').value = sh.id; const ff = bar.querySelector('[data-fli="ff"]'); ff.value = s.ff || FONTS[0][0]; ff.style.fontFamily = fontCss(ff.value);
    const fi = bar.querySelector('[data-fli="fs"]'); if (document.activeElement !== fi) fi.value = Math.round(s.fs || 18);
    { const r = flSelRange(s), ef = r && r.b > r.a ? rtEff(s, rtChars(s)[Math.min(r.a, Math.max(0, String(s.t || "").length - 1))]) : null;
      P('[data-fl="b"]', () => (ef ? ef.b : s.b)); P('[data-fl="i"]', () => (ef ? ef.i : s.i)); P('[data-fl="u"]', () => (ef ? ef.u : s.u));
      if (ef && document.activeElement !== fi) fi.value = Math.round(ef.f); }
    P('[data-fl="al"]', (v) => v === val("al", def.al || "c")); P('[data-fl="va"]', (v) => v === val("va", def.va || "m"));
    P('[data-fl="tc"]', (v) => (v || null) === (s.tc || null)); P('[data-fl="c"]', (v) => v.toLowerCase() === String(s.c || sh.c).toLowerCase());
    const nf = s.nf != null ? !!s.nf : !!def.nf, fc = String(s.fc || s.c || sh.c).toLowerCase(), fa = s.fa != null ? s.fa : def.fa || 16;
    P('[data-fl="fc"]', (v) => !nf && v.toLowerCase() === fc); P('[data-fl="ds"]', () => (s.ds != null ? s.ds : def.ds));
    bar.querySelector('[data-fl="nf"]').setAttribute("aria-pressed", String(!nf)); bar.querySelector(".mm-fl-nft").textContent = nf ? "Nền: tắt" : "Nền: bật";
    const swv = s.sw != null ? s.sw : def.sw != null ? def.sw : 2; const sws = bar.querySelector('[data-fli="sw"]'); sws.value = ["0", "1", "2", "3.5", "5"].indexOf(String(swv)) >= 0 ? String(swv) : "2";
    const faI = bar.querySelector('[data-fli="fa"]'); if (document.activeElement !== faI) faI.value = fa; bar.querySelector(".mm-fl-fav").textContent = fa + "%"; faI.disabled = nf;
    const cc = bar.querySelector('input[data-fli="c"]'); cc.value = flHex(s.c) ? s.c.toLowerCase() : sh.c.toLowerCase(); const fcc = bar.querySelector('input[data-fli="fc"]'); fcc.value = (flHex(s.fc) || flHex(s.c) || sh.c).toLowerCase();
    const tcc = bar.querySelector('input[data-fli="tc"]'); if (flHex(s.tc)) tcc.value = s.tc.toLowerCase();
    bar.setAttribute("aria-label", "Định dạng " + sh.n.toLowerCase());
  } else {
    P('[data-fl="ty"]', (v) => v === (s.ty || "el")); P('[data-fl="ah"]', (v) => +v === (s.ah == null ? 1 : s.ah)); P('[data-fl="cc"]', (v) => v.toLowerCase() === String(s.c || FL_CONN_DEF).toLowerCase()); P('[data-fl="cds"]', () => s.ds);
    const cw = bar.querySelector('[data-fli="cw"]'); const wv = s.w || 2; cw.value = ["1", "2", "3.5", "5"].indexOf(String(wv)) >= 0 ? String(wv) : "2";
    const lab = bar.querySelector('[data-fli="lab"]'); if (document.activeElement !== lab) lab.value = s.t || ""; const cc = bar.querySelector('input[data-fli="cc"]'); cc.value = (flHex(s.c) || FL_CONN_DEF).toLowerCase();
    bar.setAttribute("aria-label", "Định dạng mũi tên");
  }
}
function flSet(patch, key, once) { // áp dụng một thay đổi cho hình / mũi tên đang chọn (một bước hoàn tác; kéo thanh trượt được gộp)
  const s = foCur(); if (!s || (s.k !== "pn" && s.k !== "pc")) return; if (foLocked(s)) return foLockToast();
  if (Object.keys(patch).every((k) => (patch[k] == null ? s[k] == null : s[k] === patch[k]))) return;
  const ed = S.flEd && S.flEd.id === s.id; if (ed) flEdMid();
  if (once) foUndoOnce(key || Object.keys(patch).join()); else pushUndo();
  Object.keys(patch).forEach((k) => { if (patch[k] == null) delete s[k]; else s[k] = patch[k]; });
  if (s.k === "pn") flFitH(s);
  foRepaint(s); if (s.k === "pn") flRepaintConns(s.id); touch(); foDraw(); flBarSync(s); if (ed) { flEdPost(); flEdRefresh(); }
}
function flSelRange(s) { // vùng chữ đang bôi đen trong hộp sửa của hình s (null nếu không đang sửa)
  const e = S.flEd; if (!e || e.id !== s.id) return null; const sel = rtEdSel(S.fta) || e.sel; if (!sel) return null;
  return { a: Math.min(sel.a, sel.b), b: Math.max(sel.a, sel.b) };
}
/* áp B / I / U / cỡ chữ chỉ cho phần bôi đen. Trả về true nếu đã xử lý (có vùng bôi đen một phần), false → áp cho cả hình như cũ */
function flFmt(kind, dir, abs) {
  const s = foCur(); if (!s || s.k !== "pn") return false; const r = flSelRange(s); if (!r) return false;
  const e = S.flEd; const r0 = rtEdRead(S.fta), len = r0.t.length;
  if (!(r.b > r.a) || (r.a <= 0 && r.b >= len)) return false;
  if (foLocked(s)) { foLockToast(); return true; }
  flEdMid();
  if (kind === "f") foUndoOnce("fsr" + r.a + "_" + r.b); else pushUndo();
  if (kind === "f") rtApply(s, r.a, r.b, "f", abs ? () => abs : (eff) => clamp(eff.f + dir * (eff.f < 32 || dir < 0 && eff.f <= 32 ? 1 : 4), 8, 200));
  else { const on = rtAllOn(s, r.a, r.b, kind); rtApply(s, r.a, r.b, kind, on ? 0 : 1); }
  flFitH(s); foRepaint(s); flRepaintConns(s.id); touch(); foDraw(); flBarSync(s);
  e.sel = { a: r.a, b: r.b }; flEdPost(); flEdRefresh();
  return true;
}
/* dấu đầu dòng / đánh số */
function flListMenu(btn) {
  const s = foCur(); if (!s || s.k !== "pn") return;
  flPopMenu(btn, RT_LISTS.map(([k, t]) => [k, t]), (k) => flList(k === "none" ? "" : k));
}
function flList(code) {
  const s = foCur(); if (!s || s.k !== "pn") return; if (foLocked(s)) return foLockToast();
  const ed = S.flEd && S.flEd.id === s.id; if (ed) flEdMid();
  const t = String(s.t || ""), n = t.split("\n").length; let from = 0, to = n - 1;
  if (ed) { const r = flSelRange(s); if (r) { from = rtParaIdx(t, r.a); to = rtParaIdx(t, r.b); } }
  const ls = (s.ls || []).slice(); while (ls.length < n) ls.push("");
  let all = true; for (let i = from; i <= to; i++) if (ls[i] !== code) all = false;
  const nv = all ? "" : code; for (let i = from; i <= to; i++) ls[i] = nv;
  pushUndo(); if (ls.some(Boolean)) s.ls = ls; else delete s.ls;
  flFitH(s); foRepaint(s); flRepaintConns(s.id); touch(); foDraw(); flBarSync(s);
  if (ed) { flEdPost(); flEdRefresh(); }
}
function flAct(a, v) {
  const s = foCur(); if (!s || (s.k !== "pn" && s.k !== "pc")) return; const isN = s.k === "pn", sh = isN ? flShape(s) : null, def = (sh && sh.def) || {};
  switch (a) {
    case "fs-": if (isN && flFmt("f", -1)) return; return flSet({ fs: clamp((s.fs || 18) - ((s.fs || 18) <= 32 ? 1 : 4), 8, 200), rs: isN ? rtClearKind(s, "f") : null }, "fs", true);
    case "fs+": if (isN && flFmt("f", 1)) return; return flSet({ fs: clamp((s.fs || 18) + ((s.fs || 18) < 32 ? 1 : 4), 8, 200), rs: isN ? rtClearKind(s, "f") : null }, "fs", true);
    case "b": if (isN && flFmt("b")) return; return flSet({ b: s.b ? null : 1, rs: isN ? rtClearKind(s, "b") : null });
    case "i": if (isN && flFmt("i")) return; return flSet({ i: s.i ? null : 1, rs: isN ? rtClearKind(s, "i") : null });
    case "u": if (isN && flFmt("u")) return; return flSet({ u: s.u ? null : 1, rs: isN ? rtClearKind(s, "u") : null });
    case "al": return flSet({ al: v }); case "va": return flSet({ va: v });
    case "tc": return flSet({ tc: v || null }); case "c": return flSet({ c: v });
    case "fc": return flSet({ fc: v, nf: null }); case "nf": return flSet({ nf: (s.nf != null ? !!s.nf : !!def.nf) ? 0 : 1 });
    case "ds": return flSet({ ds: (s.ds != null ? !!s.ds : !!def.ds) ? 0 : 1 });
    case "ty": return flSet({ ty: v === "el" ? null : v }); case "ah": return flSet({ ah: +v === 1 ? null : +v });
    case "cc": return flSet({ c: v }); case "cds": return flSet({ ds: s.ds ? null : 1 });
    case "rev": { if (foLocked(s)) return foLockToast(); pushUndo(); const o = { a: s.a, as: s.as }; s.a = s.b; s.as = s.bs; s.b = o.a; s.bs = o.as; refresh(); touch(); foDraw(); return; }
    case "del": return foDelete();
    case "dup": return s.k === "pn" ? foAction("dup") : undefined;
    case "lock": return foAction(foLocked(s) ? "unlock" : "lock");
    case "sqdl": return isN && s.q === 1 ? sqExport(s) : undefined;
    case "sqedit": return isN && s.q === 1 ? sqEdit(s) : undefined;
  }
}
function flInput(el, final) {
  const s = foCur(); if (!s) return; const k = el.dataset.fli, v = el.value;
  switch (k) {
    case "sh": return flSet({ sh: v });
    case "ff": return flSet({ ff: v === FONTS[0][0] ? null : v });
    case "fs": { const n = parseInt(v, 10); if (n >= 8 && n <= 200) { if (s.k === "pn" && flFmt("f", 0, n)) return; flSet({ fs: n, rs: s.k === "pn" ? rtClearKind(s, "f") : null }, "fs", true); } return; }
    case "tc": return flSet({ tc: v }, "tcc", true);
    case "c": return flSet({ c: v }, "cc", true);
    case "fc": return flSet({ fc: v, nf: null }, "fcc", true);
    case "fa": return flSet({ fa: +v === 16 ? null : +v }, "fa", true);
    case "sw": return flSet({ sw: parseFloat(v) });
    case "cc": return flSet({ c: v }, "ccc", true);
    case "cw": return flSet({ w: parseFloat(v) });
    case "lab": return flSet({ t: v.trim() ? v.slice(0, 80) : null }, "lab", true);
  }
}

/* ---------- thanh chọn hình (Quy trình) ---------- */
function flPaletteHtml() {
  return `<div class="mm-pill mm-flp"><span class="mm-tlab mm-flp-t">Quy trình</span>${FL_SHAPES.map((s) => `<button type="button" class="mm-flsh" data-fl="pick" data-v="${s.id}" aria-pressed="false" title="${esc(s.n)} — chọn rồi kéo trên khung (hoặc bấm 1 lần)" aria-label="${esc(s.n)}">${flIcon(s)}<span>${esc(flShort(s))}</span></button>`).join("")}</div>`
    + `<div class="mm-pill"><button type="button" class="mm-btn mm-btn-l" data-fl="tplmenu" aria-haspopup="menu" title="Chèn khung mẫu: quy trình, Business Model Canvas, Khung giá trị khách hàng" aria-label="Chèn khung mẫu">${ico("grid2")}<span class="mm-lbl">Khung mẫu ▾</span></button><button type="button" class="mm-btn mm-btn-l" data-fl="png" title="Tải khung / quy trình này về máy thành hình PNG để xem và gửi người khác (chọn một hình trong khung trước nếu có nhiều khung)" aria-label="Tải hình khung hoặc quy trình">${ico("imgdl")}<span class="mm-lbl">Tải hình</span></button></div>`
    + `<div class="mm-pill mm-flp-h"><span class="mm-flp-hint"></span></div>`;
}
function flSync() { // gọi từ syncUI
  if (!S.root || !S.flBar) return; const ok = S.mode === "select" && !S.present && !S.olOn;
  if (!ok) S.flowTool = null;
  const s = ok ? foCur() : null, isF = !!(s && (s.k === "pn" || s.k === "pc"));
  S.flBar.hidden = !isF; S.flPal.hidden = !(S.flowOn && ok && !isF && !S.tedit && !S.selText);
  const tg = q('[data-fl="toggle"]'); if (tg) tg.setAttribute("aria-pressed", String(!!S.flowOn));
  S.cv.classList.toggle("mm-flarm", !!S.flowTool);
  S.flPal.querySelectorAll('[data-fl="pick"]').forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === S.flowTool)));
  const hint = S.flPal.querySelector(".mm-flp-hint"); if (hint) { hint.textContent = S.flowTool ? "Kéo trên khung để vẽ hình · bấm 1 lần = cỡ chuẩn · Esc để hủy" : ""; hint.parentNode.hidden = !S.flowTool; }
  if (isF) flBarSync(s);
}
function flToggle(on) {
  S.flowOn = on == null ? !S.flowOn : !!on;
  if (S.flowOn) { if (S.mode !== "select") setMode("select"); if (S.selText) selectText(null); } else S.flowTool = null;
  syncUI();
}

/* ---------- khởi tạo ---------- */
function flInit() {
  const draw = q('[data-act="mode-draw"]'); if (!draw) return; const pill = draw.closest(".mm-pill");
  draw.insertAdjacentHTML("afterend", `<button type="button" class="mm-btn mm-btn-l mm-fl-btn" data-fl="toggle" aria-pressed="false" title="Quy trình: vẽ hình có chữ + mũi tên nối các bước" aria-label="Quy trình">${ico("flow")}<span class="mm-lbl">Quy trình</span></button>`);
  const fb = pill.querySelector(".mm-fl-btn"), rest = []; for (let n = fb.nextElementSibling; n; n = n.nextElementSibling) rest.push(n);
  if (rest.length) { const p2 = document.createElement("div"); p2.className = "mm-pill mm-pill-ins"; rest.forEach((n) => p2.appendChild(n)); pill.after(p2); } /* Ảnh · Video · Định dạng nhánh · Nền → thẻ riêng cho dễ nhìn */
  const main = q(".mm-main"), tb = q(".mm-tbar");
  const pal = document.createElement("div"); pal.className = "mm-draw mm-flow"; pal.hidden = true; pal.setAttribute("role", "toolbar"); pal.setAttribute("aria-label", "Quy trình: chọn hình"); pal.innerHTML = flPaletteHtml();
  const bar = document.createElement("div"); bar.className = "mm-tbar mm-flb"; bar.hidden = true; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Định dạng quy trình"); bar.innerHTML = flBarHtml();
  (tb || main.lastElementChild).after(pal); pal.after(bar); S.flPal = pal; S.flBar = bar;
  bar.addEventListener("mousedown", (e) => { if (!e.target.closest("select,input")) e.preventDefault(); });
  [bar, pal].forEach((el) => el.addEventListener("pointerdown", (e) => e.stopPropagation()));
  bar.querySelectorAll("[data-fli]").forEach((el) => {
    const k = el.dataset.fli; const ev = el.tagName === "SELECT" || (el.type === "text" && false) ? "change" : "input";
    el.addEventListener(ev, () => flInput(el)); if (ev === "input") el.addEventListener("change", () => { S.foU = null; if (el.dataset.fli === "fs") { const n = clamp(parseInt(el.value, 10) || 18, 8, 200); el.value = n; const s0 = foCur(); if (s0 && s0.k === "pn" && flFmt("f", 0, n)) return; flSet({ fs: n, rs: s0 && s0.k === "pn" ? rtClearKind(s0, "f") : null }, "fs", true); } });
    if (el.tagName === "INPUT") el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); el.blur(); if (S.cv) S.cv.focus({ preventScroll: true }); } });
  });
  S.root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fl]"); if (!b || !S.root.contains(b)) return; const a = b.dataset.fl, v = b.dataset.v;
    if (a === "toggle") return flToggle();
    if (a === "pick") { if (S.mode !== "select") setMode("select"); if (S.flowTool === v) S.flowTool = null; else { S.flowTool = v; S.flowOn = true; if (S.fo) foSelect(null); } syncUI(); return; }
    if (a === "tplmenu") return flTplMenu(b);
    if (a === "list") return flListMenu(b);
    if (a === "png") return flDownload(b);
    flAct(a, v);
  });
  S.cv.addEventListener("dblclick", (e) => { if (S.embed || S.present || S.mode !== "select" || S.flEd) return; const m = toMap(e.clientX, e.clientY), n = flNodeAt(m.x, m.y); if (n && m.x >= n.x && m.x <= n.x + n.w && m.y >= n.y && m.y <= n.y + n.h) { foSelect(n.id); flEdit(n.id, false); } });
  if (window.__mmDbg) Object.assign(window.__mmDbg, { FL_SHAPES, flSvg, fcSvg, fcGeom, flRoute, flAnchor, flGet, flAddAt, flConnect, flQuickNext, flBranchNew, flEdit, flEditStop, flEdInput, flFmt, flList, rtEdSel, rtEdSetSel, rtEdRead, rtLayRich, rtMarks, flLay, flSet, flAct, flToggle, flTemplate, flPickMenu, flPrune, flValid, fcValid, flConnOf, flNodeAt, normalizeDoc, rootHidden });
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { fitView, flCandidates, flTargetOf });
/* ===================== Quy trình từ ảnh (p7sq.js) =====================
   Bôi đen từ 2 ảnh trở lên → nút "Tạo quy trình" trên thanh nhóm → tự dựng:
     khung bao + tiêu đề lớn · mỗi bước 1 thẻ (số tròn · tiêu đề ngắn · ảnh · mô tả) · mũi tên nối bước 1→2→…→N.
   Xếp theo vị trí các ảnh trên bàn (trái→phải, trên→dưới), hàng ngang tự xuống dòng; chữ căn giữa (đổi trái/phải bằng thanh định dạng hình như thường).
   Chỉ dùng đối tượng có sẵn (ảnh "img", hình "pn", mũi tên "pc") nên lưu · hoàn tác · khóa · xuất ảnh · trình chiếu chạy như cũ.
   Đánh dấu vai trò bằng trường q (chỉ có ở hình "pn"): 1 khung ngoài · 2 tiêu đề · 3 thẻ bước · 4 số · 5 tiêu đề bước · 6 mô tả
   · 7 viền quanh ảnh · 8 bóng / khối nổi sau ảnh · 9 thanh nền tiêu đề bước · 10 thanh nền tiêu đề lớn.
   Khung ngoài còn nhớ: qf (kiểu khung ngoài) · qc (kiểu thẻ bước) · qa (màu chủ đạo) · qk (số bước mỗi hàng)
   · qi (hiệu ứng ảnh) · qt (nền tiêu đề lớn) · qb (nền tiêu đề bước) · qr (kiểu mũi tên) · qw (màu mũi tên) · qh (căn tiêu đề bước) · qd (căn mô tả).
   Thuộc quy trình nào = nằm trong hình chữ nhật của khung q=1 (nên sao chép / kéo / thêm hình vào khung đều đúng tự nhiên).
   Bảng nhập (S.sqEl) bên phải: tên + nội dung từng bước, ▲▼ đổi thứ tự, bộ màu + kiểu khung, số bước mỗi hàng. "Xong" → thành đối tượng thường;
   chuột phải / nút "Sửa quy trình" mở lại bảng. Chuột phải → "Tải hình quy trình" (PNG, chọn thư mục lưu). Nút "Quy trình ảnh" trên thanh công cụ = danh sách + tìm kiếm. */
const SQ_ACCENTS = ["#F28C28", "#EF5B5B", "#2D9CDB", "#5B6CF0", "#14A89A", "#3FA858", "#D946A8", "#1B1A16"];
const SQ_MAX = 16, SQ_INK = "#1B1A16";
const SQ = { PAD: 48, TITLE_H: 70, TITLE_GAP: 32, CP: 22, BADGE: 48, GAPX: 110, GAPY: 120, IMG_GAP: 16, TFS: 46, SFS: 23, DFS: 20, MAXW: 1900 };
ICONS.seq = "M4 5h7v6H4zM13 13h7v6h-7zM8 11v2a2 2 0 0 0 2 2h3";
const sqInk = (hex) => (bgCR(SQ_INK, hex) >= bgCR("#FFFFFF", hex) ? SQ_INK : "#FFFFFF");
/* Kiểu khung ngoài: f(a) = các trường của hình · bg(a) = màu nền đặc (null = trong mờ, thấy nền bàn) */
const SQ_FR = [
  { id: "soft", n: "Nhạt", f: (a) => ({ fc: a, fa: 8, c: a, sw: 2.5, ds: 0 }), bg: () => null },
  { id: "dash", n: "Nét đứt", f: (a) => ({ fc: a, fa: 5, c: a, sw: 2.5, ds: 1 }), bg: () => null },
  { id: "white", n: "Trắng viền", f: (a) => ({ fc: "#FFFFFF", fa: 100, c: a, sw: 5, ds: 0 }), bg: () => "#FFFFFF" },
  { id: "bold", n: "Đậm màu", f: (a) => ({ fc: a, fa: 100, c: a, sw: 0, ds: 0 }), bg: (a) => a },
  { id: "dark", n: "Tối", f: (a) => ({ fc: "#24211B", fa: 100, c: a, sw: 3.5, ds: 0 }), bg: () => "#24211B" },
  { id: "cream", n: "Kem ấm", f: () => ({ fc: "#FFF3D6", fa: 100, c: "#E4C484", sw: 3, ds: 0 }), bg: () => "#FFF3D6" }
];
/* Kiểu thẻ từng bước */
const SQ_CD = [
  { id: "soft", n: "Nhạt", f: (a) => ({ fc: a, fa: 9, c: a, sw: 1.5 }), bg: () => null },
  { id: "white", n: "Trắng", f: (a) => ({ fc: "#FFFFFF", fa: 100, c: a, sw: 2 }), bg: () => "#FFFFFF" },
  { id: "line", n: "Viền đậm", f: () => ({ fc: "#FFFFFF", fa: 100, c: SQ_INK, sw: 4 }), bg: () => "#FFFFFF" },
  { id: "bold", n: "Đậm màu", f: (a) => ({ fc: a, fa: 100, c: a, sw: 0 }), bg: (a) => a },
  { id: "dark", n: "Tối", f: (a) => ({ fc: "#2E2A22", fa: 100, c: a, sw: 2.5 }), bg: () => "#2E2A22" },
  { id: "cream", n: "Kem", f: () => ({ fc: "#FFF9EA", fa: 100, c: "#E4C484", sw: 2 }), bg: () => "#FFF9EA" }
];
const SQ_FR_BY = {}, SQ_CD_BY = {}; SQ_FR.forEach((s) => { SQ_FR_BY[s.id] = s; }); SQ_CD.forEach((s) => { SQ_CD_BY[s.id] = s; });
/* Hiệu ứng ảnh: mat = viền / khung quanh ảnh (q=7) · shd = bóng hoặc khối nổi phía sau (q=8) */
const SQ_IM = [
  { id: "none", n: "Không" },
  { id: "line", n: "Viền màu", mat: (a) => ({ pad: 5, fc: a }) },
  { id: "ink", n: "Viền đen", mat: () => ({ pad: 4, fc: SQ_INK }) },
  { id: "photo", n: "Khung ảnh", mat: () => ({ pad: 12, fc: "#FFFFFF", c: "#D9D3C4", sw: 1.5 }), shd: () => ({ dx: 0, dy: 10, g: 4, fc: "#000000", fa: 16 }) },
  { id: "soft", n: "Bóng mềm", shd: () => ({ dx: 0, dy: 12, g: 6, fc: "#000000", fa: 20 }) },
  { id: "block", n: "Khối nổi", mat: () => ({ pad: 4, fc: SQ_INK }), shd: (a) => ({ dx: 14, dy: 14, g: 0, fc: a, fa: 100, c: SQ_INK, sw: 3 }) },
  { id: "both", n: "Viền + bóng", mat: (a) => ({ pad: 5, fc: a }), shd: () => ({ dx: 0, dy: 12, g: 6, fc: "#000000", fa: 22 }) },
  { id: "glow", n: "Quầng màu", mat: (a) => ({ pad: 3, fc: "#FFFFFF", c: a, sw: 2 }), shd: (a) => ({ dx: 0, dy: 0, g: 12, fc: a, fa: 32 }) }
];
/* Nền cho tiêu đề lớn (q=10) và cho dòng tiêu đề từng bước (q=9) */
const SQ_HD = [{ id: "none", n: "Không" }, { id: "band", n: "Thanh màu" }, { id: "soft", n: "Nền nhạt" }, { id: "dark", n: "Thanh tối" }, { id: "pill", n: "Viên thuốc" }, { id: "line", n: "Gạch chân" }];
const SQ_BR = [{ id: "none", n: "Không" }, { id: "band", n: "Thanh màu" }, { id: "soft", n: "Nền nhạt" }, { id: "dark", n: "Thanh tối" }, { id: "line", n: "Gạch chân" }];
/* Kiểu mũi tên giữa các bước */
const SQ_AR = [
  { id: "basic", n: "Cơ bản", w: 3.5 }, { id: "thin", n: "Mảnh", w: 2 }, { id: "bold", n: "Đậm lớn", w: 6, gap: 124 }, { id: "dash", n: "Nét đứt", w: 3.5, ds: 1 },
  { id: "dbold", n: "Đứt đậm", w: 5, ds: 1, gap: 120 }, { id: "curve", n: "Cong mềm", w: 3.5, ty: "cv" }, { id: "line", n: "Đường kẻ", w: 3.5, ah: 0 }, { id: "label", n: "Có nhãn", w: 3.5, t: "Tiếp theo", gap: 176 }
];
const SQ_AC = [{ id: "auto", n: "Theo màu chủ đạo" }, { id: "ink", n: "Đen" }, { id: "gray", n: "Xám" }, { id: "white", n: "Trắng" }];
const sqBy = (l) => { const m = {}; l.forEach((o) => { m[o.id] = o; }); return m; };
const SQ_IM_BY = sqBy(SQ_IM), SQ_HD_BY = sqBy(SQ_HD), SQ_BR_BY = sqBy(SQ_BR), SQ_AR_BY = sqBy(SQ_AR), SQ_AC_BY = sqBy(SQ_AC);
const SQ_PRESETS = [
  { n: "Cam nhẹ", f: "soft", c: "white", a: "#F28C28", i: "line", t: "line", b: "soft", r: "basic", w: "auto" },
  { n: "Xanh sạch", f: "white", c: "soft", a: "#2D9CDB", i: "soft", t: "soft", b: "line", r: "thin", w: "auto" },
  { n: "Đỏ nổi bật", f: "bold", c: "white", a: "#EF5B5B", i: "photo", t: "pill", b: "band", r: "bold", w: "auto" },
  { n: "Tối & cam", f: "dark", c: "dark", a: "#F28C28", i: "glow", t: "band", b: "band", r: "dbold", w: "auto" },
  { n: "Kem ấm", f: "cream", c: "cream", a: "#EF5B5B", i: "photo", t: "dark", b: "soft", r: "curve", w: "auto" },
  { n: "Tím hiện đại", f: "bold", c: "white", a: "#5B6CF0", i: "soft", t: "pill", b: "dark", r: "bold", w: "auto" },
  { n: "Viền đậm", f: "white", c: "line", a: "#1B1A16", i: "block", t: "band", b: "dark", r: "bold", w: "auto" },
  { n: "Xanh ngọc", f: "soft", c: "bold", a: "#14A89A", i: "ink", t: "line", b: "dark", r: "dash", w: "ink" }
];
const SQ_DEF = { f: "soft", c: "white", a: "#F28C28", i: "line", t: "line", b: "soft", r: "basic", w: "auto", h: "l", d: "c" };
const sqPick = (v, by, d) => (typeof v === "string" && by[v] ? v : d);
function sqLoadPref() {
  try {
    const o = JSON.parse(localStorage.getItem("tisa_sq_style") || "null");
    if (o && SQ_FR_BY[o.f] && SQ_CD_BY[o.c] && /^#[0-9A-Fa-f]{6}$/.test(o.a)) return { f: o.f, c: o.c, a: o.a, i: sqPick(o.i, SQ_IM_BY, SQ_DEF.i), t: sqPick(o.t, SQ_HD_BY, SQ_DEF.t), b: sqPick(o.b, SQ_BR_BY, SQ_DEF.b), r: sqPick(o.r, SQ_AR_BY, SQ_DEF.r), w: sqPick(o.w, SQ_AC_BY, SQ_DEF.w), h: o.h === "c" ? "c" : "l", d: o.d === "l" ? "l" : "c" };
  } catch (e) {}
  return SQ_DEF;
}
function sqSavePref(P) { try { localStorage.setItem("tisa_sq_style", JSON.stringify({ f: P.fstyle, c: P.cstyle, a: P.color, i: P.istyle, t: P.hstyle, b: P.bstyle, r: P.rstyle, w: P.rcol, h: P.talign, d: P.dalign })); } catch (e) {} }
/* nạp các kiểu từ một nguồn (khung đã lưu hoặc bộ nhớ tùy chọn) vào phiên */
function sqApplyKeys(P, o) { P.color = o.a; P.fstyle = o.f; P.cstyle = o.c; P.istyle = o.i; P.hstyle = o.t; P.bstyle = o.b; P.rstyle = o.r; P.rcol = o.w; P.talign = o.h; P.dalign = o.d; }

let sq = null; // phiên đang mở
const sqMedian = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 1; };
const sqNorm = (s) => String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

function sqOrder(list) { // theo vị trí trên bàn: gom thành hàng theo tâm dọc, mỗi hàng trái→phải
  const it = list.map((s) => ({ s, cx: s.x + s.w / 2, cy: s.y + s.h / 2, h: s.h })).sort((a, b) => a.cy - b.cy), rows = [];
  it.forEach((o) => {
    const r = rows.find((r) => Math.abs(r.cy - o.cy) < Math.max(r.h, o.h) * 0.5);
    if (r) { r.list.push(o); r.cy = r.list.reduce((a, b) => a + b.cy, 0) / r.list.length; r.h = Math.max(r.h, o.h); } else rows.push({ cy: o.cy, h: o.h, list: [o] });
  });
  rows.sort((a, b) => a.cy - b.cy);
  return rows.reduce((a, r) => a.concat(r.list.sort((x, y) => x.cx - y.cx).map((o) => o.s)), []);
}

function sqColsFor(n, want, CW) {
  if (want > 0) return Math.min(want, n);
  const maxC = Math.max(2, Math.floor((SQ.MAXW + SQ.GAPX) / (CW + SQ.GAPX))), base = n <= 4 ? n : Math.ceil(n / Math.ceil(n / 4)), c = Math.min(base, maxC);
  return Math.ceil(n / Math.ceil(n / c));
}

/* ---------- nhận diện quy trình đã tạo (theo vai trò q + vị trí) ---------- */
const sqCenter = (s) => { const b = cmBB(s); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; };
const sqIn = (s, f) => { const c = sqCenter(s); return c[0] >= f.x && c[0] <= f.x + f.w && c[1] >= f.y && c[1] <= f.y + f.h; };
function sqScan(strokes, frame) { // → { frame, head, steps:[{card,badge,tt,dd,img,n}], ok }
  const inF = strokes.filter((s) => s !== frame && s.k !== "pc" && sqIn(s, frame));
  const pn = (q) => inF.filter((s) => s.k === "pn" && s.q === q), head = pn(2)[0] || null;
  const steps = pn(3).map((card) => {
    const inC = (s) => sqIn(s, card), one = (q) => pn(q).filter(inC)[0] || null;
    const imgs = inF.filter((s) => s.k === "img" && inC(s)).sort((a, b) => b.w * b.h - a.w * a.h);
    const badge = one(4); return { card, badge, tt: one(5), dd: one(6), bar: one(9), mat: one(7), shd: one(8), img: imgs[0] || null, n: badge ? parseInt(badge.t, 10) || 0 : 0 };
  });
  steps.sort((a, b) => (a.n && b.n ? a.n - b.n : a.card.y - b.card.y || a.card.x - b.card.x));
  return { frame, head, hbar: pn(10)[0] || null, steps, ok: !!head && steps.length >= 2 && steps.every((s) => s.badge && s.tt && s.dd && s.img) };
}
function sqProcOf(s, strokes) { // quy trình (khung q=1) nhỏ nhất chứa đối tượng s
  strokes = strokes || (S.doc && S.doc.strokes) || []; let best = null;
  strokes.forEach((f) => { if (f.k === "pn" && f.q === 1 && (f === s || sqIn(s, f)) && (!best || f.w * f.h < best.w * best.h)) best = f; });
  return best;
}
function sqMembers(frame, strokes) { // mọi đối tượng thuộc quy trình (giữ nguyên thứ tự lớp)
  strokes = strokes || S.doc.strokes; const ids = new Set();
  strokes.forEach((s) => { if (s.k !== "pc" && (s === frame || sqIn(s, frame))) ids.add(s.id); });
  return strokes.filter((s) => (s.k === "pc" ? ids.has(s.a) && ids.has(s.b) : ids.has(s.id)));
}
const sqName = (frame, strokes) => { const sc = sqScan(strokes || S.doc.strokes, frame); return (sc.head && sc.head.t && sc.head.t.trim()) || "Quy trình"; };

/* các đối tượng của phiên còn nguyên trong tài liệu không (undo / xóa tay có thể làm mất) */
/* mọi đối tượng đang thuộc phiên (bỏ qua phần trang trí chưa có) */
function sqObjs(P) { return [P.frame, P.head, P.hbar].concat(P.slots.reduce((a, s) => a.concat([s.card, s.badge, s.tt, s.dd, s.bar, s.mat, s.shd]), []), P.items.map((i) => i.img), P.conns).filter(Boolean); }
function sqAlive() {
  if (!sq || !S.doc || sq.doc !== S.doc) return false; const st = S.doc.strokes;
  return sqObjs(sq).every((o) => st.indexOf(o) >= 0);
}

/* ---------- màu + kiểu khung ---------- */
/* màu c đặt lên nền base: nếu gần như trùng nền thì đổi sang đen / trắng để vẫn thấy */
const sqSolid = (c, base, th) => (base && bgCR(c, base) < (th || 1.6) ? (lum(base) > 0.36 ? SQ_INK : "#FFFFFF") : c);
const sqLineCol = (c, base) => { const x = sqSolid(c, base); return !base && lum(x) < 0.06 && S.T && S.T.bg && lum(S.T.bg) < 0.2 ? "#8A8579" : x; };
const sqTint = (a, base) => (base && bgCR(a, base) < 1.5 ? (lum(base) > 0.36 ? "#000000" : "#FFFFFF") : a);
function sqVis(o, fc, fa, c, sw) { o.fc = fc; o.fa = fa; o.c = c == null ? fc : c; o.sw = sw || 0; delete o.nf; delete o.ds; }

function sqStyle(P) {
  const a = P.color, F = SQ_FR_BY[P.fstyle] || SQ_FR_BY.soft, C = SQ_CD_BY[P.cstyle] || SQ_CD_BY.white;
  const fbg = F.bg(a), cbg = C.bg(a), base = cbg || fbg, ink = base ? sqInk(base) : null;
  const put = (o, patch) => { Object.keys(patch).forEach((k) => { o[k] = patch[k]; }); };
  const fp = F.f(a); put(P.frame, fp); delete P.frame.nf; P.frame.q = 1; P.frame.qf = F.id; P.frame.qc = C.id; P.frame.qa = a; P.frame.qk = P.cols || 0;
  P.frame.qi = P.istyle; P.frame.qt = P.hstyle; P.frame.qb = P.bstyle; P.frame.qr = P.rstyle; P.frame.qw = P.rcol; P.frame.qh = P.talign; P.frame.qd = P.dalign;
  /* tiêu đề lớn + nền / thanh của nó */
  let hInk = fbg ? sqInk(fbg) : null; const hb = P.hbar; P.head.q = 2; P.head.al = "c";
  if (hb) {
    hb.q = 10;
    if (P.hstyle === "band" || P.hstyle === "pill") { const col = sqSolid(a, fbg); sqVis(hb, col, 100); hInk = sqInk(col); }
    else if (P.hstyle === "dark") { sqVis(hb, SQ_INK, 100, sqSolid(a, SQ_INK), 3); hInk = "#FFFFFF"; }
    else if (P.hstyle === "soft") sqVis(hb, sqTint(a, fbg), 16);
    else sqVis(hb, sqLineCol(a, fbg), 100);
  }
  if (hInk) P.head.tc = hInk; else delete P.head.tc;
  const lowOnBase = (c, bg) => bg && bgCR(c, bg) < 2.3, IMS = SQ_IM_BY[P.istyle] || SQ_IM_BY.none;
  P.slots.forEach((sl) => {
    const cp = C.f(a); delete sl.card.ds; put(sl.card, cp); delete sl.card.nf; sl.card.q = 3;
    sl.badge.q = 4; sl.badge.sw = 0; sl.badge.fa = 100;
    let tInk = ink, bfc = lowOnBase(a, base) ? sqInk(base) : a, btc = lowOnBase(a, base) ? base : null;
    const br = sl.bar;
    if (br) {
      br.q = 9;
      if (P.bstyle === "band") { const col = sqSolid(a, base); sqVis(br, col, 100); tInk = sqInk(col); bfc = tInk; btc = col; }
      else if (P.bstyle === "dark") { sqVis(br, SQ_INK, 100, sqSolid(a, SQ_INK), 2); tInk = "#FFFFFF"; bfc = sqSolid(a, SQ_INK); btc = null; }
      else if (P.bstyle === "soft") sqVis(br, sqTint(a, base), 16);
      else sqVis(br, sqLineCol(a, base), 100);
    }
    sl.badge.fc = bfc; sl.badge.c = bfc; sl.badge.tc = btc || sqInk(bfc);
    [[sl.tt, 5, tInk], [sl.dd, 6, ink]].forEach((p) => { p[0].q = p[1]; if (p[2]) p[0].tc = p[2]; else delete p[0].tc; });
    if (sl.mat) { const m = IMS.mat(a); sl.mat.q = 7; if (m.c) sqVis(sl.mat, m.fc, 100, sqSolid(m.c, base, 1.25), m.sw); else sqVis(sl.mat, sqSolid(m.fc, base, 1.25), 100); }
    if (sl.shd) { const d = IMS.shd(a); sl.shd.q = 8; sqVis(sl.shd, d.fc === "#000000" ? d.fc : sqSolid(d.fc, base, 1.25), d.fa, d.c, d.sw); }
  });
  /* mũi tên */
  const AR = SQ_AR_BY[P.rstyle] || SQ_AR_BY.basic, rc = P.rcol;
  let cc = rc === "ink" ? SQ_INK : rc === "gray" ? "#8A8579" : rc === "white" ? (fbg ? "#FFFFFF" : SQ_INK) : a;
  if (fbg) { if (bgCR(cc, fbg) < 2.5) cc = sqInk(fbg); } else if (S.T && S.T.bg && bgCR(cc, S.T.bg) < 1.8) cc = "#8A8579"; else if (!S.T && lum(cc) < 0.08) cc = "#8A8579";
  P.conns.forEach((cn) => {
    cn.c = cc; cn.w = AR.w; if (AR.ds) cn.ds = 1; else delete cn.ds;
    if (AR.ah != null) cn.ah = AR.ah; else delete cn.ah;
    if (AR.t) cn.t = AR.t; else delete cn.t;
  });
}

/* tạo / gỡ các hình trang trí theo kiểu đang chọn; chèn đúng lớp: bóng < viền < ảnh · thanh < số */
function sqPut(cur, shId, role, before) {
  const st = S.doc.strokes;
  if (!shId) { if (cur) { const k = st.indexOf(cur); if (k >= 0) st.splice(k, 1); } return null; }
  if (cur) { cur.sh = shId; return cur; }
  const o = flMake(shId, 0, 0, 100, 40); o.t = ""; delete o.ds; delete o.b; delete o.al; delete o.va; o.q = role;
  const k = before ? st.indexOf(before) : -1; if (k >= 0) st.splice(k, 0, o); else st.push(o);
  return o;
}
function sqEnsure(P, mt, sd) {
  const hs = P.hstyle, bs = P.bstyle;
  P.hbar = sqPut(P.hbar, hs === "none" ? null : hs === "pill" || hs === "line" ? "term" : "proc", 10, P.head);
  P.slots.forEach((sl, i) => {
    const img = P.items[i].img;
    sl.bar = sqPut(sl.bar, bs === "none" ? null : bs === "line" ? "term" : "proc", 9, sl.badge);
    sl.shd = sqPut(sl.shd, sd ? "proc" : null, 8, sl.mat || img);
    sl.mat = sqPut(sl.mat, mt ? "proc" : null, 7, img);
  });
}

/* ---------- tính vị trí mọi đối tượng từ dữ liệu phiên ---------- */
function sqLayout(P) {
  const n = P.items.length, C = SQ, a = P.color;
  const IMS = SQ_IM_BY[P.istyle] || SQ_IM_BY.none, AR = SQ_AR_BY[P.rstyle] || SQ_AR_BY.basic;
  const mt = IMS.mat ? IMS.mat(a) : null, sd = IMS.shd ? IMS.shd(a) : null;
  const ext = (mt ? mt.pad : 0) + (sd ? sd.g + Math.max(Math.abs(sd.dx), Math.abs(sd.dy)) : 0);
  const cp = Math.max(C.CP, ext + 10), gi = C.IMG_GAP + Math.max(0, ext - 8), gx = AR.gap || C.GAPX;
  const bs = P.bstyle, bx = bs === "none" ? 0 : bs === "line" ? 14 : 12, hs = P.hstyle, hex = hs === "line" ? 18 : 0;
  sqEnsure(P, mt, sd);
  const asp = sqMedian(P.items.map((i) => i.img.h / i.img.w));
  const IW = asp > 1.15 ? 310 : asp > 0.8 ? 390 : 470, IH = clamp(Math.round(IW * asp), 170, 560), CW = IW + cp * 2;
  const cols = sqColsFor(n, P.cols, CW), rows = Math.ceil(n / cols), nr = (i) => Math.floor(i / cols);
  const tmp = (t, fs, b, w) => ({ sh: "text", x: 0, y: 0, w, h: 1000, t, fs, b: b ? 1 : 0 });
  const side = C.BADGE + 12, tw0 = P.talign === "c" ? IW - side * 2 : IW - side; // tiêu đề bước: chừa chỗ số bên trái (căn giữa thì chừa cân đối hai bên)
  const rowH = [], headH = [], descH = [];
  for (let r = 0; r < rows; r++) {
    let hh = 56, dh = 0;
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c; if (i >= n) break; const it = P.items[i];
      const lt = flLay(tmp(it.title, C.SFS, 1, tw0)), ld = flLay(tmp(it.desc, C.DFS, 0, IW));
      hh = Math.max(hh, Math.ceil(lt.bh / 0.9) + 4); dh = Math.max(dh, Math.ceil(Math.max(ld.bh, ld.lh * 2) / 0.9) + 4);
    }
    headH.push(hh); descH.push(dh); rowH.push(cp * 2 + hh + bx + gi + IH + gi + dh);
  }
  const rowW = (r) => { const c = Math.min(cols, n - r * cols); return c * CW + (c - 1) * gx; };
  let W = 600; for (let r = 0; r < rows; r++) W = Math.max(W, rowW(r)); /* tối thiểu 600 để tiêu đề lớn không bị bó */
  const total = rowH.reduce((a, b) => a + b, 0) + (rows - 1) * C.GAPY;
  const HL = flLay({ sh: "text", x: 0, y: 0, w: W, h: 1000, t: P.title, fs: C.TFS, b: 1 });
  const th = Math.max(C.TITLE_H, Math.ceil(HL.bh / 0.9) + 4);
  const fw = W + C.PAD * 2, fh = C.PAD + th + hex + C.TITLE_GAP + total + C.PAD, X0 = P.x0, Y0 = P.y0;
  const F = P.frame; F.x = fo2(X0); F.y = fo2(Y0); F.w = fo2(fw); F.h = fo2(fh);
  const H = P.head; H.x = fo2(X0 + C.PAD); H.y = fo2(Y0 + C.PAD); H.w = fo2(W); H.h = th; H.t = P.title;
  const hb = P.hbar;
  if (hb) {
    if (hs === "pill") { const mw = Math.max.apply(null, HL.lines.map((l) => tw(l, HL.font)).concat([0])), pw = Math.min(W, mw + 120); hb.x = fo2(X0 + fw / 2 - pw / 2); hb.y = fo2(Y0 + C.PAD - 8); hb.w = fo2(pw); hb.h = th + 16; }
    else if (hs === "line") { const lw = Math.min(W, 260); hb.x = fo2(X0 + fw / 2 - lw / 2); hb.y = fo2(Y0 + C.PAD + th + 6); hb.w = fo2(lw); hb.h = 6; }
    else { hb.x = fo2(X0 + 24); hb.y = fo2(Y0 + C.PAD - 12); hb.w = fo2(fw - 48); hb.h = th + 24; }
  }
  let y = Y0 + C.PAD + th + hex + C.TITLE_GAP;
  for (let r = 0; r < rows; r++) {
    const cnt = Math.min(cols, n - r * cols), ox = X0 + C.PAD + (W - rowW(r)) / 2;
    for (let c = 0; c < cnt; c++) {
      const i = r * cols + c, sl = P.slots[i], it = P.items[i], cx = ox + c * (CW + gx);
      sl.card.x = fo2(cx); sl.card.y = fo2(y); sl.card.w = CW; sl.card.h = fo2(rowH[r]);
      sl.badge.x = fo2(cx + cp); sl.badge.y = fo2(y + cp + (headH[r] - C.BADGE) / 2); sl.badge.w = C.BADGE; sl.badge.h = C.BADGE; sl.badge.t = String(i + 1);
      sl.tt.x = fo2(cx + cp + side); sl.tt.y = fo2(y + cp); sl.tt.w = tw0; sl.tt.h = headH[r]; sl.tt.t = it.title; sl.tt.al = P.talign;
      const br = sl.bar;
      if (br) {
        if (bs === "line") { br.x = fo2(cx + cp); br.y = fo2(y + cp + headH[r] + 6); br.w = IW; br.h = 4; }
        else { br.x = fo2(cx + 10); br.y = fo2(y + 10); br.w = CW - 20; br.h = fo2(cp - 10 + headH[r] + 12); }
      }
      const im = it.img, sc = Math.min(IW / im.w, IH / im.h), iw = im.w * sc, ih = im.h * sc, iy = y + cp + headH[r] + bx + gi;
      im.w = fo2(iw); im.h = fo2(ih); im.x = fo2(cx + cp + (IW - iw) / 2); im.y = fo2(iy + (IH - ih) / 2); delete im.r;
      let bb = { x: im.x, y: im.y, w: im.w, h: im.h };
      if (sl.mat) { const pd = mt.pad; sl.mat.x = fo2(im.x - pd); sl.mat.y = fo2(im.y - pd); sl.mat.w = fo2(im.w + pd * 2); sl.mat.h = fo2(im.h + pd * 2); bb = { x: sl.mat.x, y: sl.mat.y, w: sl.mat.w, h: sl.mat.h }; }
      if (sl.shd) { sl.shd.x = fo2(bb.x + sd.dx - sd.g); sl.shd.y = fo2(bb.y + sd.dy - sd.g); sl.shd.w = fo2(bb.w + sd.g * 2); sl.shd.h = fo2(bb.h + sd.g * 2); }
      sl.dd.x = fo2(cx + cp); sl.dd.y = fo2(iy + IH + gi); sl.dd.w = IW; sl.dd.h = descH[r]; sl.dd.t = it.desc; sl.dd.al = P.dalign;
    }
    y += rowH[r] + C.GAPY;
  }
  P.conns.forEach((cn, k) => { // bước k → k+1
    const same = nr(k) === nr(k + 1);
    cn.as = same ? "r" : "b"; cn.bs = same ? "l" : "t"; if (AR.ty) cn.ty = AR.ty; else if (same) cn.ty = "st"; else delete cn.ty;
  });
  sqStyle(P);
}

/* dựng các đối tượng lần đầu (chưa có vị trí) */
function sqBuild(imgs) {
  const C = SQ, st = S.doc.strokes, n = imgs.length, pref = sqLoadPref(), bb = gsBox(imgs);
  const P = { doc: S.doc, tab: "content", items: imgs.map((s, i) => ({ img: s, title: "Bước " + (i + 1), desc: "" })), slots: [], conns: [], hbar: null, title: "Quy trình", cols: 0, x0: bb.x - C.PAD, y0: bb.y - C.PAD - C.TITLE_H - C.TITLE_GAP };
  sqApplyKeys(P, pref);
  const F = flMake("frame", 0, 0, 100, 100); delete F.ds; delete F.b; delete F.al; delete F.va; F.t = ""; P.frame = F;
  const H = flMake("text", 0, 0, 100, C.TITLE_H); H.fs = C.TFS; H.b = 1; H.al = "c"; H.va = "m"; P.head = H;
  for (let i = 0; i < n; i++) {
    const card = flMake("proc", 0, 0, 100, 100); card.t = "";
    const badge = flMake("cir", 0, 0, C.BADGE, C.BADGE); badge.fs = 24; badge.b = 1;
    const tt = flMake("text", 0, 0, 100, 40); tt.fs = C.SFS; tt.b = 1; tt.al = P.talign; tt.va = "m";
    const dd = flMake("text", 0, 0, 100, 60); dd.fs = C.DFS; dd.al = P.dalign; dd.va = "t";
    P.slots.push({ card, badge, tt, dd, bar: null, mat: null, shd: null });
  }
  for (let i = 0; i < n - 1; i++) { const cn = flConn(P.slots[i].card, "r", P.slots[i + 1].card, "l"); cn.w = 3.5; P.conns.push(cn); }
  /* thứ tự lớp: khung < thanh tiêu đề < tiêu đề < thẻ < ảnh < số/tiêu đề/mô tả < mũi tên (bóng, viền, thanh bước chèn vào sau theo kiểu chọn) */
  imgs.forEach((s) => { const k = st.indexOf(s); if (k >= 0) st.splice(k, 1); });
  st.push(F, H); P.slots.forEach((s) => st.push(s.card)); imgs.forEach((s) => st.push(s));
  P.slots.forEach((s) => st.push(s.badge, s.tt, s.dd)); P.conns.forEach((c) => st.push(c));
  return P;
}

function sqAllIds(P) { return sqObjs(P).map((o) => o.id); }

function sqApply(fit) { // đọc lại dữ liệu → đặt lại mọi vị trí → vẽ
  if (!sq) return; if (!sqAlive()) return sqClose(false, true);
  sqLayout(sq); refresh(); touch(); if (S.fos) gsDraw(); if (fit) sqFit();
}

function sqFitBox(F, panelW) {
  const r = cvRect(), W = r.width, H = r.height; if (!W || !H) return;
  const phone = isPhone(), pr = phone ? 24 : panelW + 24, pb = phone ? H * 0.55 : 24, pt = 84, pl = 24;
  const k = clamp(Math.min((W - pl - pr) / F.w, (H - pt - pb) / F.h), 0.1, 1.1);
  tweenView({ k, x: pl + (W - pl - pr - F.w * k) / 2 - F.x * k, y: pt + (H - pt - pb - F.h * k) / 2 - F.y * k }, 350);
}
const sqFit = () => { if (sq) sqFitBox(sq.frame, (S.sqEl && S.sqEl.offsetWidth) || 460); };

/* ---------- bảng nhập bên phải ---------- */
function sqPv(kind, id, a) { // ô xem trước nhỏ (CSS) cho kiểu khung / thẻ
  const o = (kind === "f" ? SQ_FR_BY : SQ_CD_BY)[id], p = o.f(a), bg = o.bg(a);
  return `background:${bg || `color-mix(in srgb,${a} ${p.fa}%,transparent)`};border:${Math.min(3, Math.max(1, Math.round(p.sw / 1.4)))}px ${p.ds ? "dashed" : "solid"} ${p.c}`;
}
function sqPresetPv(pr) {
  return `<i class="mm-sqp-pv" style="${sqPv("f", pr.f, pr.a)}"><b style="${sqPv("c", pr.c, pr.a)}"></b><b style="${sqPv("c", pr.c, pr.a)}"></b></i>`;
}
/* hình xem trước nhỏ (SVG) cho hiệu ứng ảnh · nền tiêu đề · thanh tiêu đề bước · mũi tên */
const sqSvg = (inner) => `<svg viewBox="0 0 60 38" width="100%" aria-hidden="true" focusable="false">${inner}</svg>`;
const sqR = (x, y, w, h, fill, o) => { o = o || {}; return `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${o.r == null ? 3 : o.r}" fill="${fill}"${o.fa != null ? ` fill-opacity="${o.fa}"` : ""}${o.c && o.sw !== 0 ? ` stroke="${o.c}" stroke-width="${o.sw || 1}"` : ""}/>`; };
const sqPvBg = () => sqR(1, 1, 58, 36, "#FFFFFF", { c: "#E3DDCF", r: 5 });
function sqImgPv(id, a) {
  const o = SQ_IM_BY[id], m = o.mat ? o.mat(a) : null, s = o.shd ? o.shd(a) : null, k = 0.4; let g = sqPvBg(), x = 17, y = 8, w = 26, h = 19;
  if (m) { x -= m.pad * k; y -= m.pad * k; w += m.pad * 2 * k; h += m.pad * 2 * k; }
  if (s) g += sqR(x + s.dx * k - s.g * k, y + s.dy * k - s.g * k, w + s.g * 2 * k, h + s.g * 2 * k, s.fc, { fa: s.fa / 100, c: s.c, sw: s.sw ? s.sw * 0.5 : 0 });
  if (m) g += sqR(x, y, w, h, m.fc, { c: m.c, sw: m.sw ? Math.max(0.8, m.sw * 0.6) : 0, r: 2 });
  return sqSvg(g + sqR(17, 8, 26, 19, "#B9CFE6", { r: 1 }) + `<path d="M17 27L25 17L31 23L36 18L43 27Z" fill="#6FA37A"/>`);
}
function sqHeadPv(id, a) {
  const ink = "#4A463C", bar = (x, w, col, y) => sqR(x, y == null ? 15 : y, w, 5, col, { r: 2.5 }); let g = sqPvBg();
  if (id === "band") g += sqR(5, 9, 50, 18, a, { r: 3 }) + bar(18, 24, sqInk(a));
  else if (id === "soft") g += sqR(5, 9, 50, 18, a, { fa: 0.22, r: 3 }) + bar(18, 24, ink);
  else if (id === "dark") g += sqR(5, 9, 50, 18, SQ_INK, { r: 3, c: a, sw: 1.5 }) + bar(18, 24, "#FFFFFF");
  else if (id === "pill") g += sqR(11, 9, 38, 18, a, { r: 9 }) + bar(19, 22, sqInk(a));
  else if (id === "line") g += bar(15, 30, ink, 12) + sqR(19, 23, 22, 3, a, { r: 1.5 });
  else g += bar(15, 30, ink);
  return sqSvg(g);
}
function sqBarPv(id, a) {
  const ink = "#4A463C"; let g = sqPvBg();
  const row = (fc, tc, bc) => `<circle cx="12" cy="12" r="4.2" fill="${fc}"/>` + sqR(20, 10, 24, 4, tc, { r: 2 });
  if (id === "band") g += sqR(4, 4, 52, 17, a, { r: 3 }) + row(sqInk(a), sqInk(a));
  else if (id === "soft") g += sqR(4, 4, 52, 17, a, { fa: 0.22, r: 3 }) + row(a, ink);
  else if (id === "dark") g += sqR(4, 4, 52, 17, SQ_INK, { r: 3, c: a, sw: 1.2 }) + row(a, "#FFFFFF");
  else if (id === "line") g += row(a, ink) + sqR(8, 20, 44, 2, a, { r: 1 });
  else g += row(a, ink);
  return sqSvg(g + sqR(8, 25, 44, 9, "#B9CFE6", { r: 2 }));
}
function sqArrowPv(id, a) {
  const o = SQ_AR_BY[id], w = o.w * 0.7, col = a, head = o.ah === 0 ? "" : `<path d="M${o.ty ? 42 : 43} 19L${o.ty ? 35 : 36} ${o.ty ? 14.5 : 15}L${o.ty ? 35 : 36} ${o.ty ? 23.5 : 23}Z" fill="${col}" stroke="${col}" stroke-width="1" stroke-linejoin="round"/>`;
  let g = sqPvBg() + sqR(3, 9, 12, 20, "#EFE9DA", { r: 3 }) + sqR(45, 9, 12, 20, "#EFE9DA", { r: 3 });
  const dash = o.ds ? ` stroke-dasharray="${f1(w * 2.4 + 1)} ${f1(w * 1.8 + 1)}"` : "";
  if (o.ty === "cv") g += `<path d="M15 19C23 9 29 29 ${o.ah === 0 ? 45 : 36} 19" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>` + head;
  else g += `<path d="M15 19H${o.ah === 0 ? 45 : 37}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"${dash}/>` + head;
  if (o.t) g += sqR(21, 14, 18, 10, "#FFFFFF", { r: 5, c: col, sw: 1 }) + sqR(24, 18, 12, 2.4, "#6B665A", { r: 1.2 });
  return sqSvg(g);
}
const sqChipH = (kind, o, cur, pv) => `<button type="button" class="mm-sqp-chip${o.id === cur ? " mm-on" : ""}" data-sq="${kind}" data-v="${o.id}" title="${esc(o.n)}" aria-pressed="${o.id === cur}"><i class="mm-sqp-ps">${pv}</i><span>${esc(o.n)}</span></button>`;
const sqSegH = (kind, cur, opts) => `<div class="mm-sqp-seg" role="group">${opts.map((o) => `<button type="button" class="${o[0] === cur ? "mm-on" : ""}" data-sq="${kind}" data-v="${o[0]}" aria-pressed="${o[0] === cur}">${o[1]}</button>`).join("")}</div>`;
const sqSec = (t, hint) => `<div class="mm-sqp-sec">${t}${hint ? `<small>${hint}</small>` : ""}</div>`;

function sqTabContent() {
  const P = sq;
  return `<label class="mm-sqp-l">Tên quy trình<input type="text" class="mm-sqp-title" data-sq="title" maxlength="120" value="${esc(P.title)}" placeholder="VD: Quy trình edit video trên CapCut"></label>
    ${sqSec("Nội dung từng bước", "Gõ tiêu đề rồi bấm Enter để sang ô mô tả · Tab để sang bước kế")}
    <ol class="mm-sqp-list">${P.items.map((it, i) => sqRowHtml(it, i)).join("")}</ol>`;
}
function sqTabStyle() {
  const P = sq, a = P.color;
  const sw = SQ_ACCENTS.map((c) => `<button type="button" class="mm-swatch${c === P.color ? " mm-on" : ""}" data-sq="color" data-v="${c}" style="background:${c}" aria-label="Màu ${c}" title="Màu chủ đạo"></button>`).join("");
  const opts = [["0", "Tự động"], ["1", "1 cột dọc"], ["2", "2 bước / hàng"], ["3", "3 bước / hàng"], ["4", "4 bước / hàng"], ["5", "5 bước / hàng"], ["6", "6 bước / hàng"]].map((o) => `<option value="${o[0]}"${String(P.cols) === o[0] ? " selected" : ""}>${o[1]}</option>`).join("");
  const on = (p) => p.f === P.fstyle && p.c === P.cstyle && p.a === P.color && p.i === P.istyle && p.t === P.hstyle && p.b === P.bstyle && p.r === P.rstyle && p.w === P.rcol;
  const pre = SQ_PRESETS.map((p, i) => `<button type="button" class="mm-sqp-pre${on(p) ? " mm-on" : ""}" data-sq="preset" data-v="${i}" title="${esc(p.n)}">${sqPresetPv(p)}<span>${esc(p.n)}</span></button>`).join("");
  const chips = (kind, list, cur) => list.map((o) => `<button type="button" class="mm-sqp-chip${o.id === cur ? " mm-on" : ""}" data-sq="${kind === "f" ? "fstyle" : "cstyle"}" data-v="${o.id}" title="${esc(o.n)}" aria-pressed="${o.id === cur}"><i style="${sqPv(kind, o.id, a)}"></i><span>${esc(o.n)}</span></button>`).join("");
  const grid = (kind, list, cur, pv) => `<div class="mm-sqp-chips">${list.map((o) => sqChipH(kind, o, cur, pv(o.id, a))).join("")}</div>`;
  return `${sqSec("Bộ màu & khung gợi ý", "Bấm một mẫu để áp dụng cả bộ")}<div class="mm-sqp-pres">${pre}</div>
    ${sqSec("Màu chủ đạo")}<div class="mm-sqp-sw" role="group" aria-label="Màu chủ đạo">${sw}</div>
    ${sqSec("Khung bao toàn bộ quy trình")}<div class="mm-sqp-chips">${chips("f", SQ_FR, P.fstyle)}</div>
    ${sqSec("Khung từng bước")}<div class="mm-sqp-chips">${chips("c", SQ_CD, P.cstyle)}</div>
    ${sqSec("Hiệu ứng hình ảnh", "Viền, bóng đổ, khối nổi")}${grid("istyle", SQ_IM, P.istyle, sqImgPv)}
    ${sqSec("Nền cho tiêu đề lớn", "Thanh ngang giúp tiêu đề nổi bật")}${grid("hstyle", SQ_HD, P.hstyle, sqHeadPv)}
    ${sqSec("Nền cho tiêu đề từng bước", "Tách phần \"Bước 1\" khỏi hình")}${grid("bstyle", SQ_BR, P.bstyle, sqBarPv)}
    ${sqSec("Kiểu mũi tên chỉ bước")}${grid("rstyle", SQ_AR, P.rstyle, sqArrowPv)}
    ${sqSec("Màu mũi tên")}${sqSegH("rcol", P.rcol, SQ_AC.map((o) => [o.id, o.n]))}
    ${sqSec("Căn chữ")}<div class="mm-sqp-two"><div><small>Tiêu đề bước</small>${sqSegH("talign", P.talign, [["l", "Trái"], ["c", "Giữa"]])}</div><div><small>Mô tả bước</small>${sqSegH("dalign", P.dalign, [["l", "Trái"], ["c", "Giữa"]])}</div></div>
    <label class="mm-sqp-l mm-sqp-opt">Bố cục<select data-sq="cols" aria-label="Số bước mỗi hàng">${opts}</select></label>`;
}
function sqPanelHtml() {
  const P = sq, tab = P.tab === "style" ? "style" : "content";
  return `<div class="mm-sqp-h"><b>${P.edit ? "Sửa quy trình" : "Quy trình từ ảnh"}</b><span class="mm-sqp-n">${P.items.length} bước</span></div>
  <div class="mm-sqp-tabs" role="tablist"><button type="button" role="tab" class="${tab === "content" ? "mm-on" : ""}" aria-selected="${tab === "content"}" data-sq="tab" data-v="content">Nội dung</button><button type="button" role="tab" class="${tab === "style" ? "mm-on" : ""}" aria-selected="${tab === "style"}" data-sq="tab" data-v="style">Giao diện</button></div>
  <div class="mm-sqp-b" data-tab="${tab}">${tab === "style" ? sqTabStyle() : sqTabContent()}</div>
  <div class="mm-sqp-f"><button type="button" class="mm-btn2" data-sq="cancel">${P.edit ? "Hủy thay đổi" : "Hủy tạo"}</button><button type="button" class="mm-btn2 mm-sqp-ok" data-sq="done">Xong</button></div>`;
}
function sqRowHtml(it, i) {
  const src = getImg(it.img.img) || "", n = sq.items.length;
  return `<li class="mm-sqp-row" data-i="${i}"><div class="mm-sqp-thw"><span class="mm-sqp-no">${i + 1}</span><img class="mm-sqp-th" alt="" src="${esc(src)}"></div>
    <div class="mm-sqp-f2"><input type="text" class="mm-sqp-t" data-sq="stitle" maxlength="80" value="${esc(it.title)}" placeholder="Tiêu đề bước ${i + 1} (VD: Cắt clip)" aria-label="Tiêu đề bước ${i + 1}">
    <textarea class="mm-sqp-d" data-sq="sdesc" rows="3" maxlength="400" placeholder="Thao tác bước ${i + 1}…" aria-label="Mô tả bước ${i + 1}">${esc(it.desc)}</textarea></div>
    <div class="mm-sqp-mv"><button type="button" tabindex="-1" data-sq="up" aria-label="Đưa bước ${i + 1} lên trước"${i === 0 ? " disabled" : ""}>▲</button><button type="button" tabindex="-1" data-sq="dn" aria-label="Đưa bước ${i + 1} ra sau"${i === n - 1 ? " disabled" : ""}>▼</button></div></li>`;
}
function sqRender(keepFocus) {
  const el = S.sqEl; if (!el || !sq) return; const a = document.activeElement, was = keepFocus && a && el.contains(a) ? { sq: a.dataset.sq, v: a.dataset.v, i: a.closest(".mm-sqp-row") ? a.closest(".mm-sqp-row").dataset.i : null } : null;
  const ob = el.querySelector(".mm-sqp-b"), sc = ob && keepFocus ? ob.scrollTop : 0;
  el.innerHTML = sqPanelHtml(); el.hidden = false; const b = el.querySelector(".mm-sqp-b"); if (b) b.scrollTop = sc;
  if (was) { const t = was.i != null ? el.querySelector(`.mm-sqp-row[data-i="${was.i}"] [data-sq="${was.sq}"]`) : el.querySelector(`[data-sq="${was.sq}"]${was.v != null ? `[data-v="${was.v}"]` : ""}`); if (t && !t.disabled) t.focus(); }
}

let sqTimer = 0;
function sqLater() { clearTimeout(sqTimer); sqTimer = setTimeout(() => sqApply(false), 120); }

function sqSwap(i, j) {
  const P = sq; if (!P || j < 0 || j >= P.items.length) return; const t = P.items[i]; P.items[i] = P.items[j]; P.items[j] = t;
  clearTimeout(sqTimer); sqApply(false); sqRender(false);
  const b = S.sqEl.querySelector(`.mm-sqp-row[data-i="${j}"] [data-sq="${j > i ? "dn" : "up"}"]`); if (b && !b.disabled) b.focus();
}

const SQ_KEYS = { color: "color", fstyle: "fstyle", cstyle: "cstyle", istyle: "istyle", hstyle: "hstyle", bstyle: "bstyle", rstyle: "rstyle", rcol: "rcol", talign: "talign", dalign: "dalign" };
function sqEvents() {
  const el = S.sqEl;
  el.addEventListener("input", (e) => {
    const t = e.target, a = t.dataset && t.dataset.sq; if (!sq || !a) return; const row = t.closest(".mm-sqp-row"), i = row ? +row.dataset.i : -1;
    if (a === "title") sq.title = t.value; else if (a === "stitle" && sq.items[i]) sq.items[i].title = t.value; else if (a === "sdesc" && sq.items[i]) sq.items[i].desc = t.value; else return;
    sqLater();
  });
  el.addEventListener("change", (e) => { const t = e.target; if (sq && t.dataset && t.dataset.sq === "cols") { sq.cols = +t.value || 0; sqApply(true); } });
  el.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-sq]"); if (!b || !sq || b.tagName === "INPUT" || b.tagName === "TEXTAREA" || b.tagName === "SELECT") return; const a = b.dataset.sq, row = b.closest(".mm-sqp-row"), i = row ? +row.dataset.i : -1;
    if (a === "done") sqClose(true); else if (a === "cancel") sqClose(false);
    else if (a === "up") sqSwap(i, i - 1); else if (a === "dn") sqSwap(i, i + 1);
    else if (a === "tab") { sq.tab = b.dataset.v === "style" ? "style" : "content"; sqRender(false); const bb = S.sqEl.querySelector(".mm-sqp-b"); if (bb) bb.scrollTop = 0; }
    else if (SQ_KEYS[a]) { sq[SQ_KEYS[a]] = b.dataset.v; sqApply(a !== "color" && a !== "fstyle" && a !== "cstyle"); sqRender(true); }
    else if (a === "preset") { const p = SQ_PRESETS[+b.dataset.v]; if (p) { sq.fstyle = p.f; sq.cstyle = p.c; sq.color = p.a; sq.istyle = p.i; sq.hstyle = p.t; sq.bstyle = p.b; sq.rstyle = p.r; sq.rcol = p.w; sqApply(true); sqRender(true); } }
  });
  el.addEventListener("keydown", (e) => {
    e.stopPropagation(); const t = e.target;
    if (e.key === "Escape") { e.preventDefault(); sqClose(true); return; }
    if (e.key === "Enter" && !e.shiftKey && t.dataset && (t.dataset.sq === "stitle" || t.dataset.sq === "title")) {
      e.preventDefault(); const row = t.closest(".mm-sqp-row"), nx = row ? row.querySelector('[data-sq="sdesc"]') : el.querySelector('.mm-sqp-row [data-sq="stitle"]'); if (nx) nx.focus();
    }
  });
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
}

function sqOpen() {
  if (!S.doc || S.present || S.embed) return;
  if (sq) sqClose(true); sqListClose();
  const imgs = gsList().filter((s) => s.k === "img" && !s.lk);
  if (imgs.length < 2) return toast("Hãy bôi đen từ 2 ảnh trở lên để tạo quy trình");
  if (imgs.length > SQ_MAX) return toast("Tối đa " + SQ_MAX + " ảnh cho một quy trình — hãy chọn ít hơn");
  if (S.tedit) stopTextEdit(true); if (S.editing) stopEdit(true); if (S.flEd) flEditStop(true);
  const ordered = sqOrder(imgs);
  pushUndo();
  sq = sqBuild(ordered); sq.snap = S.undo[S.undo.length - 1];
  gsClear(); if (S.fo) foSelect(null);
  sqLayout(sq); refresh(); touch();
  sqRender(false); sqFit();
  setTimeout(() => { const t = S.sqEl && S.sqEl.querySelector('[data-sq="title"]'); if (t) { t.focus(); t.select(); } }, 60);
}

/* mở lại bảng để sửa quy trình đã tạo */
function sqEdit(frame) {
  if (!S.doc || S.present || S.embed || !frame) return;
  if (sq) sqClose(true); sqListClose();
  const sc = sqScan(S.doc.strokes, frame);
  if (!sc.ok) return toast("Quy trình này đã bị chỉnh nhiều (thiếu thẻ hoặc ảnh) nên không mở lại bảng được — hãy tạo lại từ ảnh", "error");
  if (sc.steps.some((s) => foLocked(s.img) || foLocked(s.card))) return toast("Quy trình có đối tượng đang khóa — hãy mở khóa trước");
  if (S.tedit) stopTextEdit(true); if (S.editing) stopEdit(true); if (S.flEd) flEditStop(true);
  pushUndo();
  const st = S.doc.strokes, cards = sc.steps.map((s) => s.card);
  const P = { doc: S.doc, edit: true, tab: "content", items: sc.steps.map((s) => ({ img: s.img, title: s.tt.t || "", desc: s.dd.t || "" })), slots: sc.steps.map((s) => ({ card: s.card, badge: s.badge, tt: s.tt, dd: s.dd, bar: s.bar, mat: s.mat, shd: s.shd })), conns: [], frame, head: sc.head, hbar: sc.hbar, title: sc.head.t || "Quy trình",
    cols: frame.qk | 0, x0: frame.x, y0: frame.y };
  sqApplyKeys(P, { f: sqPick(frame.qf, SQ_FR_BY, SQ_DEF.f), c: sqPick(frame.qc, SQ_CD_BY, SQ_DEF.c), a: /^#[0-9A-Fa-f]{6}$/.test(frame.qa || "") ? frame.qa : SQ_DEF.a,
    i: sqPick(frame.qi, SQ_IM_BY, "none"), t: sqPick(frame.qt, SQ_HD_BY, "none"), b: sqPick(frame.qb, SQ_BR_BY, "none"), r: sqPick(frame.qr, SQ_AR_BY, "basic"), w: sqPick(frame.qw, SQ_AC_BY, "auto"), h: frame.qh === "l" ? "l" : "c", d: frame.qd === "l" ? "l" : "c" });
  for (let k = 0; k < cards.length - 1; k++) {
    let cn = st.find((s) => s.k === "pc" && s.a === cards[k].id && s.b === cards[k + 1].id);
    if (!cn) { cn = flConn(cards[k], "r", cards[k + 1], "l"); cn.w = 3.5; st.push(cn); }
    P.conns.push(cn);
  }
  P.snap = S.undo[S.undo.length - 1]; sq = P;
  gsClear(); if (S.fo) foSelect(null);
  sqLayout(P); refresh(); touch(); sqRender(false); sqFit();
  setTimeout(() => { const t = S.sqEl && S.sqEl.querySelector('[data-sq="title"]'); if (t) t.focus(); }, 60);
}

function sqClose(keep, silent) {
  const P = sq; if (!P) return; clearTimeout(sqTimer); sq = null;
  if (S.sqEl) { S.sqEl.hidden = true; S.sqEl.innerHTML = ""; }
  if (!S.doc) return;
  if (!keep) { // hủy: quay về trước khi tạo / sửa
    if (!silent && S.doc === P.doc) { const k = S.undo.lastIndexOf(P.snap); if (k >= 0) S.undo.splice(k, 1); restore(P.snap); toast(P.edit ? "Đã hủy thay đổi" : "Đã hủy tạo quy trình"); }
    return;
  }
  sqSavePref(P);
  const st = S.doc.strokes, ids = sqAllIds(P).filter((id) => st.some((s) => s.id === id));
  touch(); if (S.cv) S.cv.focus({ preventScroll: true });
  if (ids.length) gsSet(ids);
  if (!silent) toast(P.edit ? "Đã cập nhật quy trình" : "Đã tạo quy trình — chuột phải để tải hình, bấm đúp chữ để sửa", "ok");
}

/* ---------- tải hình quy trình ---------- */
async function sqRenderPng(frame) {
  const pad = 30, members = sqMembers(frame), keep = S.doc.strokes;
  const x = Math.floor(frame.x - pad), y = Math.floor(frame.y - pad), w = Math.ceil(frame.w + pad * 2), h = Math.ceil(frame.h + pad * 2);
  const T = themeColors(); const sp = await prepareFonts(); const fc = await fontEmbedCss(sp);
  let body = ""; S.doc.strokes = members; try { body = strokesSvg(); } finally { S.doc.strokes = keep; }
  body = body.replace(/<image href=/g, "<image xlink:href=");
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${fc ? `<defs><style type="text/css"><![CDATA[${fc}]]></style></defs>` : ""}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${(T || S.T).bg}"/><g>${body}</g></svg>`;
  const sc = Math.min(2.5, 8192 / Math.max(w, h)); let url;
  try {
    url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("không dựng được ảnh")); img.src = url; });
    const c = document.createElement("canvas"); c.width = Math.round(w * sc); c.height = Math.round(h * sc);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, "image/png")); if (!blob) throw new Error("ảnh quá lớn");
    return blob;
  } finally { if (url) URL.revokeObjectURL(url); }
}
async function sqExport(frame, nm) {
  if (!S.doc || !frame) return;
  const name = ((nm || sqName(frame)).replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "quy-trinh");
  const coarse = window.matchMedia && window.matchMedia("(pointer:coarse)").matches; let handle = null;
  if (typeof window.showSaveFilePicker === "function" && !coarse) { // chọn thư mục + tên tệp (Chrome / Edge); phải gọi ngay khi bấm
    try { handle = await window.showSaveFilePicker({ suggestedName: name + ".png", types: [{ description: "Ảnh PNG", accept: { "image/png": [".png"] } }] }); }
    catch (e) { if (e && e.name === "AbortError") return; handle = null; }
  }
  toast("Đang tạo hình quy trình…");
  try {
    const blob = await sqRenderPng(frame);
    if (handle) { const wr = await handle.createWritable(); await wr.write(blob); await wr.close(); toast("Đã lưu: " + (handle.name || name + ".png"), "ok"); return true; }
    const file = new File([blob], name + ".png", { type: "image/png" });
    if (coarse && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e && e.name === "AbortError") return; } }
    return await window.TisaUI.saveFile(name + ".png", blob);
  } catch (e) { toast("Không tạo được hình: " + ((e && e.message) || "lỗi"), "error"); }
}

/* ---------- danh sách + tìm kiếm quy trình ---------- */
function sqAll() { // mọi quy trình của mọi map (sheet) trong sơ đồ này
  const d = S.doc, out = [];
  const add = (strokes, sid, sname) => {
    strokes.filter((s) => s.k === "pn" && s.q === 1).sort((a, b) => a.y - b.y || a.x - b.x).forEach((fr) => {
      const sc = sqScan(strokes, fr); out.push({ sid, sname, frame: fr, name: (sc.head && sc.head.t && sc.head.t.trim()) || "Quy trình", steps: sc.steps, ok: sc.ok });
    });
  };
  if (Array.isArray(d.sheets) && d.sheets.length) d.sheets.forEach((sh) => { const st = sh.id === d.sheetActive ? d.strokes : sh.data && sh.data.strokes; if (Array.isArray(st)) add(st, sh.id, sh.name); });
  else add(d.strokes, null, "Map 1");
  return out;
}
function sqSearch(list, query) {
  const t = sqNorm(query).trim(); if (!t) return list.map((p) => ({ p, hit: null }));
  const words = t.split(/\s+/);
  return list.map((p) => {
    const nm = sqNorm(p.name); let hit = null, score = 0;
    const steps = p.steps.map((s, i) => ({ i, t: sqNorm((s.tt && s.tt.t) || "") + " " + sqNorm((s.dd && s.dd.t) || "") }));
    const all = nm + " " + steps.map((s) => s.t).join(" ");
    if (!words.every((w) => all.indexOf(w) >= 0)) return null;
    if (words.every((w) => nm.indexOf(w) >= 0)) score = 2;
    else { const s1 = steps.find((s) => words.every((w) => s.t.indexOf(w) >= 0)) || steps.find((s) => words.some((w) => s.t.indexOf(w) >= 0)); if (s1) hit = s1.i; score = 1; }
    return { p, hit, score };
  }).filter(Boolean).sort((a, b) => b.score - a.score);
}
function sqListHtml() {
  const all = sqAll(), q0 = (S.sqlQ || ""), res = sqSearch(all, q0), multi = Array.isArray(S.doc.sheets) && S.doc.sheets.length > 1;
  S.sqlRes = res.map((r) => r.p);
  const rows = res.map((r, i) => {
    const p = r.p, im = p.steps[0] && p.steps[0].img ? getImg(p.steps[0].img.img) : "", st = r.hit != null && p.steps[r.hit] ? p.steps[r.hit] : null;
    const snip = st ? `<div class="mm-sql-hit">Bước ${r.hit + 1}: ${esc(((st.tt && st.tt.t) || "").slice(0, 60))}${st.dd && st.dd.t ? " — " + esc(st.dd.t.replace(/\n+/g, " ").slice(0, 70)) : ""}</div>` : "";
    return `<li class="mm-sql-row" data-i="${i}" tabindex="0" role="button" aria-label="Đi tới quy trình ${esc(p.name)}"><img class="mm-sql-th" alt="" src="${esc(im || "")}"><div class="mm-sql-m"><b>${esc(p.name)}</b><span>${p.steps.length} bước${multi ? " · " + esc(p.sname) : ""}</span>${snip}</div>
      <div class="mm-sql-a"><button type="button" data-sql="dl" title="Tải hình quy trình này về máy">Tải hình</button><button type="button" data-sql="edit" title="Sửa nội dung và kiểu khung"${p.ok ? "" : " disabled"}>Sửa</button></div></li>`;
  }).join("");
  const empty = all.length ? (res.length ? "" : `<p class="mm-sqp-tip">Không có quy trình nào khớp “${esc(q0)}”.</p>`) : `<p class="mm-sqp-tip">Chưa có quy trình nào trong sơ đồ này. Hãy bôi đen từ 2 ảnh rồi bấm <b>Tạo quy trình</b>.</p>`;
  return `<div class="mm-sqp-h"><b>Quy trình ảnh</b><span class="mm-sqp-n">${all.length} quy trình</span><button type="button" class="mm-sql-x" data-sql="close" aria-label="Đóng">✕</button></div>
  <div class="mm-sqp-b"><input type="search" class="mm-sql-q" data-sql="q" value="${esc(q0)}" placeholder="Tìm theo tên quy trình hoặc nội dung bước…" aria-label="Tìm quy trình" autocomplete="off">
  <ul class="mm-sql-list">${rows}</ul>${empty}</div>`;
}
function sqListRender() { const el = S.sqlEl; if (!el) return; const a = document.activeElement, hadQ = a && a.dataset && a.dataset.sql === "q", pos = hadQ ? a.selectionStart : 0; el.innerHTML = sqListHtml(); el.hidden = false; if (hadQ) { const i = el.querySelector(".mm-sql-q"); i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } }
function sqListOpen() { if (!S.doc || S.present || S.embed) return; if (sq) sqClose(true); S.sqlQ = ""; sqListRender(); const i = S.sqlEl.querySelector(".mm-sql-q"); if (i && !(window.matchMedia && matchMedia("(pointer:coarse)").matches)) i.focus(); }
function sqListClose() { if (S.sqlEl && !S.sqlEl.hidden) { S.sqlEl.hidden = true; S.sqlEl.innerHTML = ""; } }
function sqListToggle() { if (S.sqlEl && !S.sqlEl.hidden) sqListClose(); else sqListOpen(); }
function sqGoto(p) { // nhảy tới quy trình (đổi map nếu cần), chọn cả quy trình
  let fr = p.frame;
  if (p.sid && S.doc.sheetActive !== p.sid) { if (!switchSheet(p.sid, { focus: false })) return null; fr = S.doc.strokes.find((s) => s.id === p.frame.id); }
  if (!fr) return null; sqFitBox(fr, 340);
  const ids = sqMembers(fr).map((s) => s.id); gsSet(ids); return fr;
}
function sqListEvents() {
  const el = S.sqlEl;
  el.addEventListener("input", (e) => { if (e.target.dataset && e.target.dataset.sql === "q") { S.sqlQ = e.target.value; sqListRender(); } });
  el.addEventListener("search", (e) => { if (e.target.dataset && e.target.dataset.sql === "q") { S.sqlQ = e.target.value; sqListRender(); } });
  el.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-sql]"), row = e.target.closest && e.target.closest(".mm-sql-row"); const p = row ? S.sqlRes[+row.dataset.i] : null;
    if (b && b.dataset.sql === "close") return sqListClose();
    if (b && b.dataset.sql === "q") return;
    if (!p) return;
    if (b && b.dataset.sql === "dl") { const fr = sqGoto(p); if (fr) sqExport(fr); }
    else if (b && b.dataset.sql === "edit") { const fr = sqGoto(p); if (fr) sqEdit(fr); }
    else { sqGoto(p); }
  });
  el.addEventListener("keydown", (e) => {
    e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); sqListClose(); if (S.cv) S.cv.focus({ preventScroll: true }); return; }
    const row = e.target.closest && e.target.closest(".mm-sql-row");
    if (row && (e.key === "Enter" || e.key === " ") && e.target === row) { e.preventDefault(); const p = S.sqlRes[+row.dataset.i]; if (p) sqGoto(p); }
  });
  el.addEventListener("pointerdown", (e) => e.stopPropagation());
}

/* ---------- gắn vào menu chuột phải ---------- */
function sqMenuItems(ctx, it, sep) { // gọi từ cmItems: mục dành cho đối tượng thuộc quy trình
  let s = ctx.type === "stroke" ? ctx.s : ctx.type === "group" && ctx.ss.length ? ctx.ss[0] : null; if (!s) return [];
  const fr = sqProcOf(s);
  if (!fr) { // khung / sơ đồ hình vẽ thường (Business Model Canvas, Khung giá trị khách hàng, quy trình tự vẽ…)
    if (s.k !== "pn" && s.k !== "pc") return [];
    const g = typeof flTargetOf === "function" ? flTargetOf(s) : null; if (!g) return [];
    const nm = g.id === "box" ? "các hình nối nhau" : flFrameName(g); ctx.flx = { fr: g, name: nm };
    return [it("flexp", "Tải hình “" + (nm.length > 26 ? nm.slice(0, 25) + "…" : nm) + "” về máy…", "", { hot: 1 }), it("flsel", "Chọn cả khung này"), sep];
  }
  ctx.sqp = fr;
  return [it("sqexp", "Tải hình quy trình này về máy…", "", { hot: 1 }), it("sqedit", "Sửa quy trình (nội dung, kiểu khung)"), it("sqsel", "Chọn cả quy trình"), sep];
}
function sqMenuRun(a, ctx) {
  if ((a === "flexp" || a === "flsel") && ctx && ctx.flx) { const c = ctx.flx; if (a === "flexp") flDoExport(c); else gsSet(sqMembers(c.fr).map((x) => x.id)); return; }
  const fr = ctx && ctx.sqp; if (!fr) return;
  if (a === "sqexp") sqExport(fr); else if (a === "sqedit") sqEdit(fr); else if (a === "sqsel") gsSet(sqMembers(fr).map((s) => s.id));
}

function sqInit() {
  if (S.embed || S.sqEl) return;
  const main = q(".mm-main"); if (!main) return;
  main.insertAdjacentHTML("beforeend", `<aside class="mm-sqp" role="dialog" aria-label="Tạo quy trình từ ảnh" hidden></aside><aside class="mm-sqp mm-sql" role="dialog" aria-label="Danh sách quy trình" hidden></aside>`);
  S.sqEl = main.querySelector(".mm-sqp:not(.mm-sql)"); S.sqlEl = main.querySelector(".mm-sql"); sqEvents(); sqListEvents();
}
if (window.__mmDbg) Object.assign(window.__mmDbg, { sqOpen, sqOrder, sqState: () => sq, sqClose, sqApply, sqEdit, sqScan, sqProcOf, sqMembers, sqAll, sqSearch, sqExport, sqRenderPng, sqListOpen, sqListClose, gsSet, gsList, flValid, fcValid, foValidImg, bgCR, lum, SQ_PRESETS, SQ_IM, SQ_HD, SQ_BR, SQ_AR, SQ_AC, SQ_FR, SQ_CD, sqImgPv, sqHeadPv, sqBarPv, sqArrowPv });
/* ===================== Nhập file XMind (.xmind) =====================
   .xmind = gói ZIP. XMind Zen/2020+ lưu content.json; XMind 8 trở về trước lưu content.xml.
   Đọc cây chủ đề → docFromTree (mỗi "sheet" của XMind thành một sơ đồ riêng). Giữ: chữ, ghi chú, nhãn, liên kết, ảnh chủ đề,
   biểu tượng (đổi sang emoji), màu nền/màu chữ nếu có, dây liên kết (relationships), kiểu bố cục. Bỏ qua: chủ đề nổi, tóm tắt, đường bao. */
const XM_MAX = 200 * 1024 * 1024;

async function xmInflate(u8) {
  if (typeof DecompressionStream === "undefined") throw new Error("Trình duyệt này chưa hỗ trợ giải nén — hãy dùng Chrome / Edge / Safari mới");
  const ds = new DecompressionStream("deflate-raw");
  const w = ds.writable.getWriter(); w.write(u8).catch(() => {}); w.close().catch(() => {});
  return new Uint8Array(await new Response(ds.readable).arrayBuffer());
}
/* Đọc mục lục ZIP (central directory), chỉ giải nén tệp nào cần (không nạp cả gói vào bộ nhớ). */
async function xmOpenZip(file) {
  if (file.size < 22) throw new Error("Tệp không phải XMind hợp lệ");
  const tailLen = Math.min(file.size, 70000), tail = new Uint8Array(await file.slice(file.size - tailLen).arrayBuffer());
  const tv = new DataView(tail.buffer); let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) if (tv.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("Tệp không phải XMind hợp lệ (không đọc được gói nén)");
  let cnt = tv.getUint16(e + 10, true), cdSize = tv.getUint32(e + 12, true), cdOff = tv.getUint32(e + 16, true);
  if (cnt === 0xFFFF || cdOff === 0xFFFFFFFF) throw new Error("Tệp XMind quá lớn / dùng ZIP64, chưa hỗ trợ");
  const cd = new Uint8Array(await file.slice(cdOff, cdOff + cdSize).arrayBuffer()), cv = new DataView(cd.buffer);
  const dec = new TextDecoder("utf-8"), ents = new Map(); let p = 0;
  for (let k = 0; k < cnt && p + 46 <= cd.length; k++) {
    if (cv.getUint32(p, true) !== 0x02014b50) break;
    const flag = cv.getUint16(p + 8, true), method = cv.getUint16(p + 10, true), csize = cv.getUint32(p + 20, true), usize = cv.getUint32(p + 24, true);
    const nl = cv.getUint16(p + 28, true), el = cv.getUint16(p + 30, true), cl = cv.getUint16(p + 32, true), lo = cv.getUint32(p + 42, true);
    const name = dec.decode(cd.subarray(p + 46, p + 46 + nl));
    ents.set(name, { method, csize, usize, lo, enc: !!(flag & 1) }); p += 46 + nl + el + cl;
  }
  return {
    has: (n) => ents.has(n),
    names: () => Array.from(ents.keys()),
    async get(n) {
      const m = ents.get(n); if (!m) return null;
      if (m.enc) throw new Error("Tệp XMind đang đặt mật khẩu — hãy bỏ mật khẩu rồi xuất lại (File ▸ Set File Password)");
      const h = new DataView(await file.slice(m.lo, m.lo + 30).arrayBuffer());
      if (h.getUint32(0, true) !== 0x04034b50) throw new Error("Gói nén bị lỗi");
      const start = m.lo + 30 + h.getUint16(26, true) + h.getUint16(28, true);
      const raw = new Uint8Array(await file.slice(start, start + m.csize).arrayBuffer());
      if (m.method === 0) return raw;
      if (m.method === 8) return xmInflate(raw);
      throw new Error("Kiểu nén của gói không được hỗ trợ");
    },
  };
}

const XM_MARK = { "task-done": "✅", "task-start": "▶️", "task-oct": "⏳", "symbol-right": "✅", "symbol-wrong": "❌", "symbol-question": "❓", "symbol-exclam": "❗", "symbol-info": "ℹ️", "symbol-plus": "➕", "symbol-minus": "➖", "symbol-pause": "⏸️", "symbol-stop": "⛔", "symbol-attention": "⚠️", "symbol-wait": "⏳", "symbol-idea": "💡", "symbol-lightbulb": "💡", important: "❗", question: "❓", "smiley-smile": "😊", "smiley-laugh": "😄", "smiley-angry": "😠", "smiley-cry": "😢", "smiley-surprise": "😮", "smiley-boring": "😐", "smiley-embarrass": "😳", "smiley-shock": "😱", "smiley-sleep": "😴", "smiley-swear": "🤬", "smiley-sad": "😞", "smiley-wink": "😉", "smiley-smug": "😏" };
function xmEmoji(id) {
  id = String(id || ""); if (!id) return null;
  if (XM_MARK[id]) return XM_MARK[id];
  let m = /^priority-(\d)$/.exec(id); if (m) return ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣"][m[1] - 1];
  if (/^flag-/.test(id)) return "🚩"; if (/^star-/.test(id)) return "⭐"; if (/^people-/.test(id)) return "👤";
  if (/^arrow-/.test(id)) return "➡️"; if (/^(month|week|day)-/.test(id)) return "📅"; if (/^task-/.test(id)) return "☑️";
  if (/^symbol-/.test(id)) return "📌"; if (/^smiley-/.test(id)) return "🙂";
  return null;
}
function xmHex(c) { c = String(c || "").trim(); const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c); if (m) return "#" + m[1].toUpperCase(); const s = /^#([0-9a-f]{3})$/i.exec(c); if (s) return ("#" + s[1][0] + s[1][0] + s[1][1] + s[1][1] + s[1][2] + s[1][2]).toUpperCase(); return null; }
function xmStrip(h) { try { const d = new DOMParser().parseFromString(String(h || ""), "text/html"); d.querySelectorAll("br,p,div,li").forEach((e) => e.append("\n")); return (d.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim(); } catch (e) { return String(h || ""); } }
function xmLayout(sc) {
  sc = String(sc || "").toLowerCase();
  if (/fishbone|fish/.test(sc)) return /left/.test(sc) ? "fish-l" : "fish-r";
  if (/timeline/.test(sc)) return "tl-alt";
  if (/org-chart|tree\.down|logic\.down|\.down/.test(sc)) return "down";
  if (/(logic|tree)\.left|\.left/.test(sc)) return "left";
  if (/(logic|tree)\.right|unbalanced|\.right/.test(sc)) return "right";
  return "radial";
}
/* Hạ cỡ ảnh lớn để lưu được (<~380 KB) */
async function xmImage(bytes, name) {
  const ext = (String(name).split(".").pop() || "png").toLowerCase(), mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "gif" ? "image/gif" : ext === "svg" ? "image/svg+xml" : ext === "webp" ? "image/webp" : "image/png";
  const blob = new Blob([bytes], { type: mime });
  const toUrl = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  let url = await toUrl(blob);
  if (url.length < 300000 || mime === "image/svg+xml") return url.length < 380000 ? url : null;
  try {
    const bm = await createImageBitmap(blob); let s = Math.min(1, 900 / Math.max(bm.width, bm.height));
    for (let k = 0; k < 4; k++) {
      const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bm.width * s)); c.height = Math.max(1, Math.round(bm.height * s));
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bm, 0, 0, c.width, c.height);
      url = c.toDataURL("image/jpeg", 0.82); if (url.length < 380000) return url; s *= 0.7;
    }
  } catch (e) {}
  return null;
}

/* ---- JSON (XMind Zen / 2020+) ---- */
function xmTopicJson(t, ctx) {
  const n = { t: String(t.title == null ? "" : t.title).replace(/\r/g, "").trim().slice(0, 400), ch: [], _x: t.id };
  if (!n.t) n.t = "(trống)";
  const notes = [];
  if (t.notes) { const p = t.notes.plain && t.notes.plain.content, h = t.notes.realHTML && t.notes.realHTML.content; const s = p || (h ? xmStrip(h) : ""); if (s && String(s).trim()) notes.push(String(s).trim()); }
  if (Array.isArray(t.labels) && t.labels.length) notes.push("🏷 " + t.labels.join(", "));
  if (t.href && !/^xap:/i.test(t.href)) notes.push("🔗 " + t.href);
  if (notes.length) n.note = notes.join("\n\n").slice(0, 4000);
  if (Array.isArray(t.markers)) for (const mk of t.markers) { const e = xmEmoji(mk && (mk.markerId || mk.id)); if (e) { n.ic = e; break; } }
  const pr = t.style && t.style.properties; if (pr) {
    const f = xmHex(pr["svg:fill"]), c = xmHex(pr["fo:color"]), lc = xmHex(pr["line-color"]);
    if (f) n.fill = f; if (c) n.tc = c; if (lc) n.col = lc;
    if (/bold/i.test(pr["fo:font-weight"] || "")) n.b = 1;
  }
  if (t.image && t.image.src) { n._img = String(t.image.src).replace(/^xap:/, ""); ctx.imgs++; }
  const att = t.children && Array.isArray(t.children.attached) ? t.children.attached : [];
  att.forEach((c) => { if (c && typeof c === "object") n.ch.push(xmTopicJson(c, ctx)); });
  ctx.skip += (t.children && Array.isArray(t.children.detached) ? t.children.detached.length : 0) + (t.children && Array.isArray(t.children.summary) ? t.children.summary.length : 0);
  ctx.count++;
  return n;
}
/* ---- XML (XMind 8 trở về trước) ---- */
function xmKids(el, tag) { return Array.from(el.children).filter((c) => c.localName === tag); }
function xmTopicXml(el, ctx) {
  const te = xmKids(el, "title")[0];
  const n = { t: String((te && te.textContent) || "").replace(/\r/g, "").trim().slice(0, 400) || "(trống)", ch: [], _x: el.getAttribute("id") || "" };
  const notes = [];
  const ne = xmKids(el, "notes")[0]; if (ne) { const pe = xmKids(ne, "plain")[0]; const s = pe ? pe.textContent : ""; if (s && s.trim()) notes.push(s.trim()); }
  const le = xmKids(el, "labels")[0]; if (le) { const ls = xmKids(le, "label").map((x) => x.textContent).filter(Boolean); if (ls.length) notes.push("🏷 " + ls.join(", ")); }
  const href = el.getAttribute("xlink:href") || ""; if (href && !/^xap:/i.test(href)) notes.push("🔗 " + href);
  if (notes.length) n.note = notes.join("\n\n").slice(0, 4000);
  const mr = xmKids(el, "marker-refs")[0]; if (mr) for (const m of xmKids(mr, "marker-ref")) { const e = xmEmoji(m.getAttribute("marker-id")); if (e) { n.ic = e; break; } }
  const ie = xmKids(el, "xhtml:img")[0] || Array.from(el.children).find((c) => /img$/.test(c.nodeName)); if (ie && ie.getAttribute("xhtml:src")) { n._img = String(ie.getAttribute("xhtml:src")).replace(/^xap:/, ""); ctx.imgs++; }
  const ce = xmKids(el, "children")[0];
  if (ce) xmKids(ce, "topics").forEach((ts) => { const ty = ts.getAttribute("type") || "attached"; const arr = xmKids(ts, "topic"); if (ty === "attached") arr.forEach((c) => n.ch.push(xmTopicXml(c, ctx))); else ctx.skip += arr.length; });
  ctx.count++;
  return n;
}

async function importXmind(file) {
  try {
    if (file.size > XM_MAX) throw new Error("Tệp XMind quá lớn (trên 200 MB)");
    toast("Đang đọc file XMind…", "ok");
    const zip = await xmOpenZip(file);
    const dec = new TextDecoder("utf-8"), base = String(file.name || "XMind").replace(/\.xmind$/i, "");
    const sheets = []; // {title, root(tree), layout, rels:[{a:xid,b:xid,t}]}
    const ctx = { count: 0, skip: 0, imgs: 0 };
    if (zip.has("content.json")) {
      let arr; try { arr = JSON.parse(dec.decode(await zip.get("content.json"))); } catch (e) { throw new Error("Không đọc được nội dung XMind (content.json lỗi)"); }
      (Array.isArray(arr) ? arr : [arr]).forEach((sh) => {
        if (!sh || !sh.rootTopic) return;
        sheets.push({ title: String(sh.title || "").trim(), root: xmTopicJson(sh.rootTopic, ctx), layout: xmLayout(sh.rootTopic.structureClass),
          rels: (Array.isArray(sh.relationships) ? sh.relationships : []).map((r) => ({ a: r.end1Id, b: r.end2Id, t: r.title || "" })) });
      });
    } else if (zip.has("content.xml")) {
      const xml = new DOMParser().parseFromString(dec.decode(await zip.get("content.xml")), "application/xml");
      if (xml.querySelector("parsererror")) throw new Error("Không đọc được nội dung XMind (content.xml lỗi)");
      Array.from(xml.getElementsByTagName("sheet")).forEach((sh) => {
        const rt = xmKids(sh, "topic")[0]; if (!rt) return;
        const te = xmKids(sh, "title")[0];
        sheets.push({ title: te ? te.textContent.trim() : "", root: xmTopicXml(rt, ctx), layout: xmLayout(rt.getAttribute("structure-class")),
          rels: xmKids(sh, "relationships").flatMap((rs) => xmKids(rs, "relationship")).map((r) => ({ a: r.getAttribute("end1"), b: r.getAttribute("end2"), t: (xmKids(r, "title")[0] || {}).textContent || "" })) });
      });
    } else throw new Error("Không tìm thấy nội dung sơ đồ trong tệp này — đây có đúng là file .xmind không?");
    if (!sheets.length) throw new Error("File XMind không có sơ đồ nào");
    /* ảnh chủ đề */
    const imgCache = {};
    const loadImgs = async (n) => {
      if (n._img) {
        const key = n._img;
        if (!(key in imgCache)) { imgCache[key] = null; try { const b = zip.has(key) ? await zip.get(key) : null; if (b) { const url = await xmImage(b, key); if (url) { const nid = uid("i"); S.imgs[nid] = url; window.TisaStore.set("mmimg_" + nid, { dataUrl: url }); imgCache[key] = nid; } } } catch (e) {} }
        if (imgCache[key]) n.img = imgCache[key]; delete n._img;
      }
      for (const c of n.ch) await loadImgs(c);
    };
    const docs = [];
    for (const sh of sheets) {
      await loadImgs(sh.root);
      const many = sheets.length > 1, rtTitle = sh.root.t === "(trống)" ? "" : sh.root.t;
      const title = (many ? (base + " – " + (sh.title || rtTitle || "Sheet")) : (rtTitle || sh.title || base)).replace(/\s+/g, " ").slice(0, 120);
      const flat = []; const walk = (n) => { flat.push(n); n.ch.forEach(walk); }; walk(sh.root);
      const xids = flat.map((n) => n._x); flat.forEach((n) => { delete n._x; });
      const d = docFromTree(title, sh.layout, sh.root);
      const keys = Object.keys(d.nodes), idOf = {}; if (keys.length === xids.length) xids.forEach((x, i) => { if (x) idOf[x] = keys[i]; });
      d.rels = []; sh.rels.forEach((r) => { if (idOf[r.a] && idOf[r.b] && r.a !== r.b) { const o = { id: "r" + Math.random().toString(36).slice(2, 8) + d.rels.length, a: idOf[r.a], b: idOf[r.b] }; if (String(r.t).trim()) o.t = String(r.t).trim().slice(0, 80); d.rels.push(o); } });
      const nd = normalizeDoc(d); if (!nd) continue;
      nd.view = null; delete nd.sample; docs.push(nd);
    }
    if (!docs.length) throw new Error("Không dựng được sơ đồ từ file này");
    docs.forEach((d, i) => { foPrune(d); addDoc(d, i === docs.length - 1); });
    closeGallery();
    toast("Đã nhập từ XMind: " + (docs.length > 1 ? docs.length + " sơ đồ" : docs[0].title) + " (" + ctx.count + " nhánh" + (ctx.skip ? "; bỏ qua " + ctx.skip + " chủ đề nổi/tóm tắt" : "") + ")", "ok");
  } catch (e) { toast("Không nhập được file XMind: " + (e && e.message ? e.message : e), "error"); }
}
/* ===================== Cầu nối cho công cụ "Slide đào tạo" (p9sl.js) =====================
   window.MindMapApp.slideApi — để tab Slide lấy / tạo / sửa / chiếu sơ đồ tư duy mà KHÔNG phá sơ đồ người dùng đang mở:
   - snapshot/exportJson đọc bản sao sâu của sơ đồ (kho dữ liệu hoặc bản đang mở trong bộ nhớ), tráo tạm trạng thái dựng hình (S.doc, S.L, S.P…)
     trong một đoạn ĐỒNG BỘ rồi trả lại nguyên vẹn → không đụng tới sơ đồ đang mở, lịch sử hoàn tác, vùng chọn, khung nhìn, màu nền khung vẽ.
   - openForSlides: chuyển sang tab Sơ đồ, mở sơ đồ, hiện thanh nổi "← Quay lại Slide đào tạo"; quay lại → chụp lại SVG → về tab Slide → onBack.
   - present: chiếu sơ đồ bằng trình chiếu p7pr (không qua hộp chọn kiểu chiếu), thoát → về tab cũ → onExit.
   p9sl.js nằm TRƯỚC p8.js trong mm_build.sh; p8 gán window.MindMapApp = {...} nên ở đây dùng accessor để gắn slideApi vào đúng đối tượng đó. */

const SL_LIGHT = { bg: "#E9ECFF", surface: "#FFFFFF", line: "#D5DBF5", ink: "#14214E", ink2: "#5B6694", gold: "#F4511E" };
const SL_DARK = { bg: "#0E1533", surface: "#1A2352", line: "#303D80", ink: "#EEF1FF", ink2: "#A9B3E0", gold: "#FF7048" };
const slCap = (pr, ms, dflt) => Promise.race([pr, new Promise((res) => setTimeout(() => res(dflt), ms))]); // quá hạn → bỏ qua (việc nền vẫn chạy tiếp, lần sau nhanh hơn)
const SLX = { bar: null, sess: null, obs: null, mq: null, css: false, fontRaw: "", fontFailAt: 0 };

function slReady() {
  if (S.root && typeof S.root.querySelector === "function" && S.cv) return;
  const el = document.getElementById("view-mindmap"); if (!el) throw new Error("Công cụ Sơ đồ tư duy chưa sẵn sàng");
  init(el); // chưa từng khởi tạo (hiếm: shell luôn khởi tạo mọi tab lúc mở trang)
}
const slExists = (id) => !!(id && ((S.doc && S.doc.id === id) || (window.TisaStore.get(mapKey(id)) || {}).nodes));
function slGetDoc(id) {
  const src = S.doc && S.doc.id === id ? S.doc : window.TisaStore.get(mapKey(id));
  if (!src || !src.nodes) return null;
  return normalizeDoc(JSON.parse(JSON.stringify(src))); // bản sao sâu: mọi thao tác dựng hình chạy trên bản này
}
function slRegister(d) { // thêm vào kho + danh sách mà không mở / không chọn / không đụng sơ đồ đang mở
  window.TisaStore.set(mapKey(d.id), d);
  const e = { id: d.id, title: d.title, updated: d.updated, folder: d.folder || undefined };
  if (!Array.isArray(S.index) || !S.index.length) S.index = readIndex();
  else if (!S.index.some((x) => x.id === d.id)) S.index.unshift(e);
  S.index.sort((a, b) => b.updated - a.updated);
  try { window.TisaStore.set("mm_index", S.index); } catch (er) { console.warn(er); }
  try { if (S.root && S.cv) renderSide(); } catch (er) {}
}

/* ---- tráo trạng thái dựng hình (đồng bộ, luôn trả lại) ---- */
function slTheme(d, mode) {
  const T = Object.assign({}, mode === "dark" ? SL_DARK : SL_LIGHT); const P = d.bg && d.bg.c ? bgPal() : null; // bgPal đọc S.doc (đã tráo) — không đổi giao diện khung vẽ
  if (P) { T.bg = P.bg; T.surface = P.surface; T.line = P.line; T.ink = P.ink; T.ink2 = P.ink2; }
  T.bg = bgHex(T.bg) || "#F4F3EF"; T.line = bgHex(T.line) || "#DCD8CC"; T.ink = bgHex(T.ink) || "#17150F";
  T.custom = !!(d.bg && d.bg.c); T.dark = bgIsDark(T.bg);
  return T;
}
const SL_KEYS = ["doc", "L", "P", "X", "bbox", "sel", "msel", "mselOwner", "rsel", "selText", "editing", "tedit", "flEd", "present", "T"];
function slWith(d, theme, fn) {
  const keep = {}; SL_KEYS.forEach((k) => { keep[k] = S[k]; });
  try {
    S.doc = d; S.sel = null; S.msel = null; S.mselOwner = null; S.rsel = null; S.selText = null; S.editing = null; S.tedit = null; S.flEd = null; S.present = null;
    reindex(); S.T = slTheme(d, theme); relayout();
    return fn();
  } finally { SL_KEYS.forEach((k) => { S[k] = keep[k]; }); }
}

/* ---- font: chỉ nhúng các khối chữ thật sự cần (theo ký tự dùng trong sơ đồ) để SVG nhẹ ---- */
function slChars(d) {
  const set = new Set(); for (let c = 0x20; c < 0x7f; c++) set.add(c);
  const add = (t) => { if (typeof t === "string") for (const ch of t) set.add(ch.codePointAt(0)); };
  Object.values(d.nodes).forEach((n) => add(n.t));
  (d.strokes || []).forEach((s) => add(s.t)); (d.rels || []).forEach((r) => add(r.t));
  return set;
}
function slRangeHit(ur, chars) {
  const rs = String(ur).split(",").map((p) => { const m = /U\+([0-9A-Fa-f?]+)(?:-([0-9A-Fa-f]+))?/.exec(p); if (!m) return null; const a = m[1]; if (a.indexOf("?") >= 0) return [parseInt(a.replace(/\?/g, "0"), 16), parseInt(a.replace(/\?/g, "F"), 16)]; return [parseInt(a, 16), parseInt(m[2] || a, 16)]; }).filter(Boolean);
  for (const c of chars) for (const r of rs) if (c >= r[0] && c <= r[1]) return true;
  return false;
}
async function slFontCssRaw() {
  const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map((l) => l.href).filter((h) => /fonts\.googleapis\.com/.test(h)); if (!links.length) return "";
  if (SLX.fontRaw) return SLX.fontRaw;
  if (Date.now() - SLX.fontFailAt < 60000) return ""; // vừa thất bại (offline): đừng chờ lại mỗi lần chụp
  let css = ""; for (const h of links) { try { const r = await fetchTO(h, 5000); if (r.ok) css += await r.text(); } catch (e) {} }
  if (css) SLX.fontRaw = css; else SLX.fontFailAt = Date.now();
  return css;
}
async function slFontCss(specs, chars) {
  try {
    const css = await slFontCssRaw(); if (!css) return "";
    const blocks = css.match(/@font-face\s*\{[^}]*\}/g) || []; const out = [];
    for (const b of blocks) {
      const fam = (/font-family:\s*['"]?([^;'"]+)['"]?/.exec(b) || [])[1]; if (!fam) continue;
      const st = (/font-style:\s*(\w+)/.exec(b) || [])[1] || "normal"; const wm = /font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(b); const w1 = wm ? +wm[1] : 400, w2 = wm && wm[2] ? +wm[2] : w1;
      const fm = fam.trim();
      const exact = specs.some((sp) => sp.family === fm && sp.style === st && sp.weight >= w1 && sp.weight <= w2);
      const fallback = specs.some((sp) => sp.family === fm && !hasExact(blocks, sp)) && st === "normal";
      if (!exact && !fallback) continue;
      const ur = (/unicode-range:\s*([^;]+)/.exec(b) || [])[1]; if (ur && !slRangeHit(ur, chars)) continue;
      const um = /url\(([^)]+)\)/.exec(b); if (!um) continue; const url = um[1].replace(/['"]/g, "");
      let data = fontDataCache.get(url);
      if (!data) { try { const r = await fetchTO(url, 8000); const buf = new Uint8Array(await r.arrayBuffer()); let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); data = "data:font/woff2;base64," + btoa(bin); fontDataCache.set(url, data); } catch (e) { continue; } }
      out.push(b.replace(/src:[^;]+;/, 'src:url(' + data + ') format("woff2");'));
    }
    return out.join("\n");
  } catch (e) { return ""; }
}
/* ảnh bìa video (YouTube…) là link ngoài: thử nhúng thành data URL, không được thì bỏ ảnh (để SVG tự chứa, vẫn còn khung tối + nút phát) */
async function slInlineRemote(svg) {
  const urls = []; svg.replace(/<image xlink:href="(https?:\/\/[^"]+)"[^>]*>/g, (m, u) => { if (urls.indexOf(u) < 0) urls.push(u); return m; });
  for (const u of urls) {
    let data = "";
    try {
      const r = await fetchTO(u, 2500); if (r.ok) { const bl = await r.blob(); if (bl.size < 300000) data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = rej; fr.readAsDataURL(bl); }); }
    } catch (e) {}
    const esc2 = u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (data) svg = svg.split('xlink:href="' + u + '"').join('xlink:href="' + data + '"');
    else svg = svg.replace(new RegExp('<image xlink:href="' + esc2 + '"[^>]*/>', "g"), "");
  }
  return svg;
}
function slPrefix(svg, docId) { // id trong SVG (nền họa tiết, clipPath…) đổi thành duy nhất theo sơ đồ để nhiều SVG nằm chung một trang không đè nhau
  let h = 5381; for (let i = 0; i < docId.length; i++) h = ((h << 5) + h + docId.charCodeAt(i)) >>> 0;
  const pf = "s" + h.toString(36).slice(0, 5) + "-"; const ids = new Set();
  svg.replace(/\sid="([^"]+)"/g, (m, a) => { ids.add(a); return m; });
  if (!ids.size) return svg;
  return svg.replace(/\sid="([^"]+)"/g, (m, a) => ` id="${pf}${a}"`).replace(/url\(#([^)]+)\)/g, (m, a) => (ids.has(a) ? `url(#${pf}${a})` : m)).replace(/(xlink:href|href)="#([^"]+)"/g, (m, k, a) => (ids.has(a) ? `${k}="#${pf}${a}"` : m));
}
function slCompose(d, fcss, o) {
  const b = S.bbox, pad = 36; const x = Math.floor(b.x0 - pad), y = Math.floor(b.y0 - pad), w = Math.ceil(b.x1 - b.x0 + pad * 2), h = Math.ceil(b.y1 - b.y0 + pad * 2);
  const body = `<g>${linksSvg()}${relsSvg(true)}${nodesSvg(true)}${strokesSvg()}</g>`.replace(/<image href=/g, "<image xlink:href=");
  const mode = o.bg === "none" ? "none" : o.bg === "solid" ? "solid" : "auto";
  const useBg = mode === "solid" || (mode === "auto" && !!d.bg);
  const bgm = useBg ? bgSvgDefs(x, y, w, h) : "";
  let sw = w, sh = h; const ms = +o.maxSide; if (ms > 0 && Math.max(w, h) > ms) { const k = ms / Math.max(w, h); sw = Math.max(1, Math.round(w * k)); sh = Math.max(1, Math.round(h * k)); }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${sw}" height="${sh}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="xMidYMid meet" data-mm-theme="${o.theme === "dark" ? "dark" : "light"}">${fcss ? `<defs><style type="text/css"><![CDATA[${fcss}]]></style></defs>` : ""}${bgm}${body}</svg>`;
  const empty = Object.keys(S.L).every((id) => S.L[id].hid) && !d.strokes.length;
  return { svg, sw, sh, bg: useBg ? S.T.bg : null, empty, specs: null };
}

async function slSnapshot(docId, o) {
  o = o || {}; slReady();
  const d = slGetDoc(docId); if (!d) throw new Error("Không tìm thấy sơ đồ");
  const theme = o.theme === "dark" ? "dark" : "light", chars = slChars(d);
  const specs = slWith(d, theme, () => usedFontSpecs());
  if (document.fonts && document.fonts.load) await slCap(Promise.all(specs.map((sp) => document.fonts.load((sp.style === "italic" ? "italic " : "") + sp.weight + ' 24px "' + sp.family + '"', "Aàảãạăâđêôơư").catch(() => []))), 4000, null);
  wcache.clear(); // đo chữ lại sau khi font đã nạp
  const fcss = o.fonts === false ? "" : await slCap(slFontCss(specs, chars), 12000, "");
  const r = slWith(d, theme, () => slCompose(d, fcss, o));
  const svg = slPrefix(await slInlineRemote(r.svg), docId);
  return { svg, sw: r.sw, sh: r.sh, title: d.title, bg: r.bg, ts: Date.now(), empty: r.empty, fonts: !!fcss, updated: d.updated };
}

/* ---- API dữ liệu ---- */
function slList() { return readIndex().map((x) => ({ id: x.id, title: x.title, updated: x.updated, folder: x.folder || "", open: !!(S.doc && S.doc.id === x.id) })); }
function slCreate(title) {
  slReady(); title = String(title == null ? "" : title).replace(/\s+/g, " ").trim().slice(0, 120) || "Sơ đồ mới";
  const d = newDoc(title); const r = d.nodes[d.rootId]; r.t = title.slice(0, 60); delete r.hid; // chủ đề trung tâm = tên sơ đồ
  slRegister(d); return d.id;
}
function slExport(docId) {
  slReady(); const src = S.doc && S.doc.id === docId ? S.doc : window.TisaStore.get(mapKey(docId));
  if (!src || !src.nodes) throw new Error("Không tìm thấy sơ đồ");
  const doc = JSON.parse(JSON.stringify(src)); delete doc.sample; const images = {};
  imgIdsOf(doc).forEach((id) => { const s = getImg(id); if (s) images[id] = s; });
  return { app: "tisa-mindmap", version: 1, exported: new Date().toISOString(), doc, images };
}
function slImport(obj) {
  slReady(); if (!obj || typeof obj !== "object") throw new Error("Tệp không đúng định dạng sơ đồ");
  const raw = obj.doc ? obj.doc : obj; const d = normalizeDoc(JSON.parse(JSON.stringify(raw)));
  if (!d) throw new Error("Tệp không đúng định dạng sơ đồ");
  d.id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); d.updated = Date.now(); delete d.sample; d.view = null; delete d.folder;
  const imgs = obj.images || {}, map = {};
  eachImgHolder(d, (n) => {
    if (!n.img) return; const src = imgs[n.img];
    if (typeof src === "string" && /^data:image\//.test(src) && src.length < 400000) { if (!map[n.img]) { const nid = uid("i"); map[n.img] = nid; S.imgs[nid] = src; window.TisaStore.set("mmimg_" + nid, { dataUrl: src }); } n.img = map[n.img]; } else delete n.img;
  });
  foPrune(d); slRegister(d); return d.id;
}

/* ---- chuyển tab / ngữ cảnh ---- */
const slCurTab = () => { const t = document.querySelector('.tab[aria-selected="true"]'); return t ? t.dataset.view : null; };
function slGoTab(name) {
  const t = document.getElementById("tab-" + name);
  if (t) t.click(); else document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== "view-" + name; });
}
function slCtxSave(targetId) { // nhớ sơ đồ + lịch sử hoàn tác người dùng đang mở để trả lại khi xong việc
  if (!S.doc || S.doc.id === targetId) return null;
  return { id: S.doc.id, undo: S.undo, redo: S.redo, view: Object.assign({}, S.view), sel: S.sel };
}
function slCtxRestore(c, editedId) {
  if (!c || !S.doc || S.doc.id !== editedId) return; // người dùng đã tự chuyển sang sơ đồ khác → tôn trọng
  if (!window.TisaStore.get(mapKey(c.id))) return;
  openMap(c.id); S.undo = c.undo; S.redo = c.redo; S.view = c.view; applyView(); if (c.sel && S.doc.nodes[c.sel]) setSel(c.sel); syncUI();
}
function slPrepOpen(docId) { // chuẩn bị mở sơ đồ trong tab Sơ đồ (đã ở tab Sơ đồ)
  try { if (S.present) prReset(); } catch (e) {} try { if (typeof stopEditsForSheet === "function") stopEditsForSheet(); } catch (e) {}
  try { if (S.bgOpen) bgClose(); } catch (e) {} try { if (S.galleryOpen) closeGallery(); } catch (e) {} closeMenus();
  if (!S.doc || S.doc.id !== docId) openMap(docId);
}

/* ---- thanh nổi "Quay lại Slide đào tạo" ---- */
const SLB_ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
function slInjectCss() {
  if (SLX.css) return; SLX.css = true; const st = document.createElement("style"); st.id = "slb-css";
  st.textContent = `#view-mindmap .slb{position:absolute;left:12px;bottom:64px;z-index:13;display:flex;align-items:center;gap:12px;padding:6px 6px 6px 18px;max-width:calc(100% - 24px);background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:999px;box-shadow:0 2px 6px rgba(20,33,78,.12),0 10px 28px rgba(20,33,78,.2);animation:slbIn2 .22s ease-out}
#view-mindmap .slb[hidden]{display:none!important}
#view-mindmap .slb-i{display:flex;flex-direction:column;min-width:0;line-height:1.25}
#view-mindmap .slb-i b{font-size:12px;font-weight:700;color:var(--ink-2);letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#view-mindmap .slb-i span{font-size:14px;font-weight:700;max-width:230px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#view-mindmap .slb-b{flex:0 0 auto;min-height:44px;padding:0 20px 0 14px;border:0;border-radius:999px;background:var(--gold);color:var(--on-gold);font:700 14px/1 var(--font-body,inherit);display:inline-flex;align-items:center;gap:8px;cursor:pointer;white-space:nowrap}
#view-mindmap .slb-b svg{width:20px;height:20px}
#view-mindmap .slb-b:hover{filter:brightness(1.07)}#view-mindmap .slb-b:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
#view-mindmap .slb-b[disabled]{opacity:.7;cursor:progress}
@keyframes slbIn{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes slbIn2{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
html[data-focus="1"] #view-mindmap .slb:not(.slb-top){left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom,0px));opacity:.92;animation:slbIn .22s ease-out}
html[data-focus="1"] #view-mindmap .slb:hover,html[data-focus="1"] #view-mindmap .slb:focus-within{opacity:1}
#view-mindmap .slb.slb-top{left:0;right:0;top:0;bottom:auto;transform:none;max-width:none;height:56px;padding:6px 10px;gap:10px;border-radius:0;border-width:0 0 1px;box-shadow:0 2px 10px rgba(20,33,78,.14);animation:none;opacity:1;z-index:40}
#view-mindmap .slb.slb-top .slb-b{order:-1}
#view-mindmap .slb.slb-top .slb-i{flex:1 1 auto}
#view-mindmap .slb.slb-top .slb-i span{max-width:none}
#view-mindmap.slb-on .mm-app{top:56px}
#view-mindmap.slb-on .mm-app.mm-present{top:0}
#view-mindmap .mm-app.mm-present ~ .slb,#view-mindmap .mm-present .slb{display:none!important}
@media (prefers-reduced-motion:reduce){#view-mindmap .slb{animation:none!important}}`;
  document.head.appendChild(st);
}
function slbPlace() { // điện thoại: dải cố định trên đỉnh (đẩy khu làm việc xuống, không che gì); máy tính/tablet: viên thuốc nổi trong khu làm việc
  const el = SLX.bar; if (!el || !S.root) return; const ph = isPhone(), host = ph ? S.root : (S.root.querySelector(".mm-main") || S.root);
  if (el.parentNode !== host) host.appendChild(el);
  el.classList.toggle("slb-top", ph); S.root.classList.toggle("slb-on", ph);
  window.dispatchEvent(new Event("resize"));
}
function slbShow(B) {
  slInjectCss(); slbHide(true);
  const el = document.createElement("div");
  el.className = "slb"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "Đang sửa sơ đồ cho slide");
  const e = window.TisaStore.get(mapKey(B.docId)); const nm = (S.doc && S.doc.id === B.docId ? S.doc.title : e && e.title) || "Sơ đồ";
  el.innerHTML = `<div class="slb-i"><b>Đang sửa sơ đồ cho slide</b><span></span></div><button type="button" class="slb-b" title="Lưu sơ đồ và quay lại Slide đào tạo" aria-label="Quay lại Slide đào tạo">${SLB_ARROW}<span class="slb-l">Quay lại Slide đào tạo</span></button>`;
  el.querySelector(".slb-i span").textContent = nm; el.querySelector(".slb-i span").title = nm;
  el.querySelector(".slb-b").addEventListener("click", () => slbBack(false));
  SLX.bar = el; slbPlace();
  if (!SLX.mq && window.matchMedia) { SLX.mq = window.matchMedia("(max-width: 760px)"); SLX.mq.addEventListener("change", () => slbPlace()); }
  if (SLX.obs) SLX.obs.disconnect();
  SLX.obs = new MutationObserver(() => { if (SLX.sess && S.root.hidden && !SLX.sess.busy) slbBack(true); }); // người dùng tự bấm tab khác → tắt thanh, vẫn cập nhật slide
  SLX.obs.observe(S.root, { attributes: true, attributeFilter: ["hidden"] });
}
function slbHide(keepSess) {
  if (SLX.bar) { SLX.bar.remove(); SLX.bar = null; }
  if (SLX.obs) { SLX.obs.disconnect(); SLX.obs = null; }
  if (S.root) { const had = S.root.classList.contains("slb-on"); S.root.classList.remove("slb-on"); if (had) window.dispatchEvent(new Event("resize")); }
  if (!keepSess) SLX.sess = null;
}
async function slbBack(manual) {
  const B = SLX.sess; if (!B || B.busy) return; B.busy = true;
  const btn = SLX.bar && SLX.bar.querySelector(".slb-b");
  if (btn) { btn.disabled = true; btn.querySelector(".slb-l").textContent = "Đang cập nhật sơ đồ…"; }
  let snap = null, changed = false, missing = false;
  try {
    try { if (typeof stopEditsForSheet === "function") stopEditsForSheet(); } catch (e) {} try { if (S.bgOpen) bgClose(); } catch (e) {}
    saveNow();
    missing = !slExists(B.docId);
    if (!missing) {
      const stored = window.TisaStore.get(mapKey(B.docId)) || {};
      changed = (stored.updated || 0) !== B.upd0 || (S.doc && S.doc.id === B.docId && snapshot() !== B.snap0);
      try { snap = await Promise.race([slSnapshot(B.docId, B.snapOpts), new Promise((_, rej) => setTimeout(() => rej(new Error("quá thời gian")), 12000))]); }
      catch (e) { try { snap = await slSnapshot(B.docId, Object.assign({}, B.snapOpts, { fonts: false })); } catch (e2) { snap = null; } }
    } else changed = true;
  } catch (e) { console.error(e); }
  const cb = B.onBack; slbHide(); // SLX.sess = null
  slCtxRestore(B.ctx, B.docId);
  if (!manual) slGoTab(B.from || "slides");
  if (typeof cb === "function") { try { await cb(changed, { snap, missing, manual: !!manual, docId: B.docId }); } catch (e) { console.error(e); } }
}

/* ---- trình chiếu sơ đồ cho Slide ---- */
async function slPresent(docId, opt) {
  opt = opt || {}; slReady(); const done = () => { if (typeof opt.onExit === "function") { try { opt.onExit(); } catch (e) { console.error(e); } } };
  if (!slExists(docId)) { toast("Không tìm thấy sơ đồ này (có thể đã bị xóa)", "error"); done(); return false; }
  const old = slEndSession(true);
  const from = (old ? old.from : slCurTab()) || "slides", ctx = old && old.ctx ? old.ctx : slCtxSave(docId);
  slGoTab("mindmap"); slPrepOpen(docId);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const leave = () => { slCtxRestore(ctx, docId); slGoTab(from); done(); };
  if (rootHidden()) { toast("Sơ đồ này chưa có nội dung để trình chiếu", "info"); leave(); return false; }
  if (!PR.built) { toast("Chưa mở được trình chiếu sơ đồ", "error"); leave(); return false; }
  PR.opts = prLoadOpts(); PR.opts.from = "start"; prSheetSync(); prStart();
  if (!S.present) { leave(); return false; }
  const iv = setInterval(() => {
    if (S.present && S.root.hidden) { try { prStop(); } catch (e) {} } // người dùng tự chuyển tab giữa chừng
    if (S.present) return;
    clearInterval(iv); leave();
  }, 120);
  return true;
}

function slEndSession(notify) { // kết thúc phiên sửa đang chạy (bị thay bằng việc khác); trả lại phiên cũ để thừa kế ngữ cảnh
  const B = SLX.sess; if (!B) return null; slbHide(); const cb = B.onBack; B.onBack = null;
  if (notify && typeof cb === "function") { try { cb(false, { replaced: true, docId: B.docId }); } catch (e) { console.error(e); } }
  return B;
}
async function slOpenForSlides(docId, opt) {
  opt = opt || {}; slReady();
  if (!slExists(docId)) { toast("Không tìm thấy sơ đồ này (có thể đã bị xóa)", "error"); return false; }
  const old = slEndSession(true);
  const from = old ? old.from : slCurTab(); const ctx = old && old.ctx ? old.ctx : slCtxSave(docId);
  slGoTab("mindmap"); slPrepOpen(docId); try { if (S.olOn) setOutlineView(false); } catch (e) {} // đang xem Outline → về khung vẽ để vẽ
  const stored = window.TisaStore.get(mapKey(docId)) || {};
  SLX.sess = { docId, onBack: opt.onBack, from: from && from !== "mindmap" ? from : "slides", ctx, upd0: (S.doc && S.doc.id === docId ? S.doc.updated : stored.updated) || 0, snap0: snapshot(), busy: false, snapOpts: opt.snapshot || {} };
  slbShow(SLX.sess);
  if (!isPhone()) { try { S.cv.focus({ preventScroll: true }); } catch (e) {} }
  return true;
}

const slideApi = {
  version: 1,
  async list() { return slList(); },
  exists(id) { return slExists(id); },
  async create(title) { return slCreate(title); },
  async snapshot(docId, opt) { return slSnapshot(docId, opt); },
  async exportJson(docId) { return slExport(docId); },
  async importJson(obj) { return slImport(obj); },
  async openForSlides(docId, opt) { return slOpenForSlides(docId, opt); },
  async present(docId, opt) { return slPresent(docId, opt); },
  isEditing() { return !!SLX.sess; },
  cancelEditing() { slEndSession(true); }
};
(function () { // gắn slideApi vào window.MindMapApp ngay khi p8.js gán nó
  let app = window.MindMapApp;
  const attach = (v) => { if (v && typeof v === "object") v.slideApi = slideApi; };
  try {
    Object.defineProperty(window, "MindMapApp", { configurable: true, enumerable: true, get() { return app; }, set(v) { app = v; attach(v); } });
  } catch (e) { setTimeout(() => attach(window.MindMapApp), 0); }
  attach(app);
})();

/* ===================== Xuất / nhập ===================== */
const fname = (ext) => ((S.doc.title || "so-do").replace(/[\\/:*?"<>|]+/g, "").trim().slice(0, 60) || "so-do") + (ext === "json" ? "" : sheetFileSuffix()) + "." + ext;
function usedFontSpecs() {
  const m = new Map(); const add = (family, weight, style) => m.set(family + "|" + weight + "|" + style, { family, weight, style });
  add("Be Vietnam Pro", 500, "normal"); add("Be Vietnam Pro", 700, "normal");
  S.doc.strokes.forEach((s) => { if (s.k === "text") add(s.ff || "Be Vietnam Pro", s.b ? 700 : 400, s.i ? "italic" : "normal"); });
  Object.keys(S.L || {}).forEach((id) => { const l = S.L[id], n = S.doc.nodes[id]; if (n && n.ff) add(n.ff, l.wt, l.ital ? "italic" : "normal"); else if (n && n.i === 1) add("Be Vietnam Pro", l.wt, "italic"); });
  return Array.from(m.values());
}
async function prepareFonts() {
  const specs = usedFontSpecs();
  if (document.fonts && document.fonts.load) await Promise.all(specs.map((sp) => document.fonts.load((sp.style === "italic" ? "italic " : "") + sp.weight + ' 24px "' + sp.family + '"', "Aàảãạăâđêôơư").catch(() => [])));
  wcache.clear(); return specs;
}
const fontDataCache = new Map();
async function fetchTO(url, ms) { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms); try { return await fetch(url, { signal: ac.signal }); } finally { clearTimeout(t); } }
/* Nhúng font vào SVG (best-effort) để PNG/SVG xuất ra đúng font dù ảnh SVG không đọc được font của trang */
function hasExact(blocks, sp) {
  return blocks.some((b) => { const fam = (/font-family:\s*['"]?([^;'"]+)['"]?/.exec(b) || [])[1]; if (!fam || fam.trim() !== sp.family) return false;
    const st = (/font-style:\s*(\w+)/.exec(b) || [])[1] || "normal"; const wm = /font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(b); const w1 = wm ? +wm[1] : 400, w2 = wm && wm[2] ? +wm[2] : w1;
    return st === sp.style && sp.weight >= w1 && sp.weight <= w2; });
}
async function fontEmbedCss(specs) {
  try {
    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map((l) => l.href).filter((h) => /fonts\.googleapis\.com/.test(h)); if (!links.length) return "";
    let css = ""; for (const h of links) { try { const r = await fetchTO(h, 5000); if (r.ok) css += await r.text(); } catch (e) {} }
    const blocks = css.match(/@font-face\s*\{[^}]*\}/g) || []; const out = [];
    for (const b of blocks) {
      const fam = (/font-family:\s*['"]?([^;'"]+)['"]?/.exec(b) || [])[1]; if (!fam) continue;
      const st = (/font-style:\s*(\w+)/.exec(b) || [])[1] || "normal"; const wm = /font-weight:\s*(\d+)(?:\s+(\d+))?/.exec(b); const w1 = wm ? +wm[1] : 400, w2 = wm && wm[2] ? +wm[2] : w1;
      const fm = fam.trim();
      const exact = specs.some((sp) => sp.family === fm && sp.style === st && sp.weight >= w1 && sp.weight <= w2);
      const fallback = specs.some((sp) => sp.family === fm && !hasExact(blocks, sp)) && st === "normal"; // font không có đậm/nghiêng thật → dùng bản thường
      if (!exact && !fallback) continue;
      const ur = (/unicode-range:\s*([^;]+)/.exec(b) || [])[1]; if (ur && !/U\+(0000|0102|0100|1EA0)/i.test(ur)) continue;
      const um = /url\(([^)]+)\)/.exec(b); if (!um) continue; const url = um[1].replace(/['"]/g, "");
      let data = fontDataCache.get(url);
      if (!data) { try { const r = await fetchTO(url, 8000); const buf = new Uint8Array(await r.arrayBuffer()); let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); data = "data:font/woff2;base64," + btoa(bin); fontDataCache.set(url, data); } catch (e) { continue; } }
      out.push(b.replace(/src:[^;]+;/, 'src:url(' + data + ') format("woff2");'));
    }
    return out.join("\n");
  } catch (e) { return ""; }
}
function buildSvg(fcss) {
  themeColors(); relayout(); const b = S.bbox, pad = 36;
  const x = Math.floor(b.x0 - pad), y = Math.floor(b.y0 - pad), w = Math.ceil(b.x1 - b.x0 + pad * 2), h = Math.ceil(b.y1 - b.y0 + pad * 2);
  let body = `<g>${linksSvg()}${relsSvg(true)}${nodesSvg(true)}${strokesSvg()}</g>`.replace(/<image href=/g, "<image xlink:href=");
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${fcss ? `<defs><style type="text/css"><![CDATA[${fcss}]]></style></defs>` : ""}${bgSvgDefs(x, y, w, h)}${body}</svg>`;
  return { svg, w, h };
}
async function exportSVG() { try { const sp = await prepareFonts(); const fc = await fontEmbedCss(sp); await window.TisaUI.saveFile(fname("svg"), buildSvg(fc).svg); } catch (e) { toast("Không xuất được SVG: " + e.message, "error"); } }
async function exportPNG() {
  let url;
  try {
    const sp = await prepareFonts(); const fc = await fontEmbedCss(sp); const { svg, w, h } = buildSvg(fc); const sc = Math.min(2, 8192 / Math.max(w, h));
    url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    const img = new Image(); await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error("không dựng được ảnh")); img.src = url; });
    const c = document.createElement("canvas"); c.width = Math.round(w * sc); c.height = Math.round(h * sc);
    const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, "image/png"));
    if (!blob) throw new Error("ảnh quá lớn");
    await window.TisaUI.saveFile(fname("png"), blob);
  } catch (e) { toast("Không xuất được PNG: " + e.message, "error"); } finally { if (url) URL.revokeObjectURL(url); }
}
function outlineText() {
  const N = S.doc.nodes; const out = [];
  const w = (id, dep) => {
    const n = N[id]; const t = ((n.ic ? n.ic + " " : "") + (n.t || "")).replace(/\n+/g, " ").trim() + (n.url ? "  [Link: " + n.url + "]" : "");
    out.push(dep === 0 ? t : "  ".repeat(dep - 1) + "- " + t + (n.note ? "  [Ghi chú: " + n.note.replace(/\n+/g, " ") + "]" : ""));
    n.ch.forEach((c) => w(c, dep + 1));
  };
  w(S.doc.rootId, 0);
  floatRoots().forEach((fid) => { out.push(""); w(fid, 0); }); // ô tự do: mỗi cây một khối riêng
  const nm = (id) => ((N[id].ic ? N[id].ic + " " : "") + (N[id].t || "")).replace(/\n+/g, " ").trim();
  const rl = (S.doc.rels || []).filter((r) => N[r.a] && N[r.b]);
  if (rl.length) { out.push("", "Dây liên kết:"); rl.forEach((r) => out.push("- " + nm(r.a) + " → " + nm(r.b) + (r.t ? "  (" + r.t + ")" : ""))); }
  return out.join("\n") + "\n";
}
async function exportTXT() { await window.TisaUI.saveFile(fname("txt"), outlineText()); }
async function copyOutline() {
  try { await navigator.clipboard.writeText(outlineText()); toast("Đã sao chép dàn ý vào bộ nhớ tạm", "ok"); }
  catch (e) { toast("Trình duyệt không cho phép sao chép — hãy dùng “Dàn ý văn bản (.txt)”.", "error"); }
}
async function exportJSON() {
  saveNow(); const images = {}; imgIdsOf(S.doc).forEach((id) => { const s = getImg(id); if (s) images[id] = s; });
  await window.TisaUI.saveFile(fname("json"), JSON.stringify({ app: "tisa-mindmap", version: 1, exported: new Date().toISOString(), doc: S.doc, images }, null, 1));
}
async function importJSON(file) {
  try {
    const obj = JSON.parse(await file.text()); const raw = obj && obj.doc ? obj.doc : obj; const d = normalizeDoc(raw);
    if (!d) throw new Error("Tệp không đúng định dạng sơ đồ");
    d.id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); d.updated = Date.now(); delete d.sample; d.view = null; delete d.folder;
    const imgs = (obj && obj.images) || {}, map = {};
    eachImgHolder(d, (n) => {
      if (!n.img) return; const src = imgs[n.img];
      if (typeof src === "string" && /^data:image\//.test(src) && src.length < 400000) { if (!map[n.img]) { const nid = uid("i"); map[n.img] = nid; S.imgs[nid] = src; window.TisaStore.set("mmimg_" + nid, { dataUrl: src }); } n.img = map[n.img]; } else delete n.img;
    });
    foPrune(d);
    addDoc(d); closeGallery(); toast("Đã nhập sơ đồ: " + d.title, "ok");
  } catch (e) { toast(e instanceof SyntaxError ? "Tệp JSON bị lỗi, không đọc được" : e.message, "error"); }
}

/* ===================== Trình chiếu ===================== */
/* Toàn bộ chế độ trình chiếu (bảng bắt đầu, sân khấu, điều khiển) nằm trong p7pr.js: startPresent / stopPresent / presentGo / presentStep / presentKey. */

/* ===================== Khởi tạo ===================== */
function onPaste(e) {
  if (!isVisible() || S.present || S.embed) return; const tag = (e.target.tagName || "").toLowerCase(); if (tag === "input" || tag === "textarea") return;
  const files = Array.from((e.clipboardData && e.clipboardData.files) || []).filter((f) => /^image\//.test(f.type));
  if (!files.length) { if (S.doc && !S.olOn && cmOnPaste(e)) e.preventDefault(); return; } e.preventDefault();
  if (!S.sel) { if (S.olOn) return toast("Hãy chọn một nhánh trước khi dán hình", "error"); foAddFiles(files); return; } // không chọn nhánh nào → ảnh tự do trên khung (p7i.js)
  attachImage(S.sel, files[0]);
}
function init(rootEl) {
  S.root = rootEl; buildUI(); linkInit(); xmindInit(); sheetsInit(); bgInit(); olInit(); shInit(); noteInit(); prInit(); rcInit(); nabInit(); barScrollInit(); sqInit();
  foInit(); // ảnh tự do + sửa hình đã vẽ (p7i.js)
  gsInit(); cmInit(); vdInit(); clInit(); flInit(); // nhóm đối tượng, menu chuột phải + sao chép/dán, video nhúng
  let sideSaved = null; try { sideSaved = localStorage.getItem("mm-side"); } catch (e) {}
  const tabletNarrow = window.matchMedia("(pointer:coarse) and (max-width:1100px)").matches; // iPad dọc / iPad mini: để sơ đồ rộng chỗ, danh sách + bảng Định dạng mở khi cần
  S.sideOpen = !isPhone() && !tabletNarrow && sideSaved !== "0"; S.panelOpen = !isPhone() && !tabletNarrow;
  S.root.addEventListener("click", onClick);
  const sv = S.svg;
  sv.addEventListener("pointerdown", onDown); sv.addEventListener("pointermove", onMove); sv.addEventListener("pointerup", onUp);
  sv.addEventListener("pointercancel", onCancel);
  window.addEventListener("pointerup", (e) => { if (S.pointers.has(e.pointerId) && !sv.contains(e.target)) onUp(e); }, true); // nhấc ngón ngoài khung vẽ (trên nút, ngoài iframe…) vẫn phải dọn ngón đó
  window.addEventListener("pointercancel", (e) => { if (S.pointers.has(e.pointerId) && !sv.contains(e.target)) onCancel(e); }, true); sv.addEventListener("wheel", onWheel, { passive: false });
  sv.addEventListener("contextmenu", (e) => e.preventDefault());
  sv.addEventListener("dragover", (e) => { if (S.embed) return; if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) { e.preventDefault(); S.cv.classList.add("mm-dropping"); } });
  sv.addEventListener("dragleave", () => S.cv.classList.remove("mm-dropping"));
  sv.addEventListener("drop", (e) => {
    if (S.embed) { e.preventDefault(); return; }
    S.cv.classList.remove("mm-dropping"); const f = Array.from((e.dataTransfer && e.dataTransfer.files) || []).find((x) => /^image\//.test(x.type)); if (!f) return;
    e.preventDefault(); const m = toMap(e.clientX, e.clientY); const t = nodeAt(m.x, m.y);
    if (!t) return foAddFiles(Array.from(e.dataTransfer.files), m); // thả lên chỗ trống → ảnh tự do tại điểm thả (p7i.js)
    setSel(t); attachImage(t, f);
  });
  document.addEventListener("keydown", onKey); document.addEventListener("keyup", onKeyUp); document.addEventListener("paste", onPaste);
  const ta = S.ta;
  ta.addEventListener("input", () => { const n = S.doc.nodes[S.editing]; if (!n) return; n.t = ta.value; refreshSoon(); if (ta.value.trim()) touch(); /* lưu ngay khi gõ */ });
  ta.addEventListener("keydown", (e) => {
    e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); stopEdit(true); }
    else if (e.key === "Escape") { e.preventDefault(); stopEdit(false); }
    else if (e.key === "Tab") { e.preventDefault(); const id = S.editing; stopEdit(true); if (e.shiftKey) { const p = S.P[id]; if (p) setSel(p); } else addChild(id); }
  });
  ta.addEventListener("blur", () => stopEdit(true));
  ta.addEventListener("pointerdown", (e) => e.stopPropagation());
  bindTextBar();
  const tta = S.tta;
  tta.addEventListener("input", () => { const te = S.tedit; if (!te) return; te.obj.t = tta.value; placeTextEditor(); if (!te.isNew && tta.value.trim()) touch(); });
  tta.addEventListener("keydown", (e) => {
    e.stopPropagation(); if (e.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") { e.preventDefault(); stopTextEdit(true); }
  });
  tta.addEventListener("blur", (e) => { const rt = e.relatedTarget; if (rt && rt.closest && rt.closest(".mm-tbar")) return; setTimeout(() => { if (S.tedit && document.activeElement !== tta && !(document.activeElement && document.activeElement.closest && document.activeElement.closest(".mm-tbar"))) stopTextEdit(true); }, 0); });
  tta.addEventListener("pointerdown", (e) => e.stopPropagation());
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => { wcache.clear(); if (S.doc) refreshSoon(); });
  window.addEventListener("blur", () => { S.space = false; S.cv && S.cv.classList.remove("mm-spacepan"); });
  q(".mm-search").addEventListener("input", renderSide);
  q(".mm-layout").addEventListener("change", (e) => setLayout(e.target.value));
  q(".mm-nff").addEventListener("change", (e) => { setNodeText("ff", e.target.value); e.target.blur(); if (S.cv) S.cv.focus({ preventScroll: true }); });
  const note = q(".mm-note");
  note.addEventListener("focus", () => { S.noteId = S.sel; S.noteSnap = snapshot(); });
  note.addEventListener("input", () => { const n = S.doc.nodes[S.noteId]; if (!n) return; const v = note.value; if (v.trim()) n.note = v; else delete n.note; touch(); refreshSoon(); });
  note.addEventListener("blur", () => { if (S.noteSnap && S.doc && S.noteSnap !== snapshot()) { S.undo.push(S.noteSnap); if (S.undo.length > MAXHIST) S.undo.shift(); S.redo = []; } S.noteSnap = null; syncUI(); });
  q(".mm-file-img").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f && S.sel) attachImage(S.sel, f); });
  q(".mm-file-json").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) importJSON(f); });
  q(".mm-file-xm").addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) importXmind(f); });
  q(".mm-search").addEventListener("keydown", (e) => e.stopPropagation());
  q(".mm-gallery").addEventListener("pointerdown", (e) => { if (e.target.classList.contains("mm-gallery")) closeGallery(); });
  q(".mm-main").addEventListener("pointerdown", (e) => { if (!e.target.closest(".mm-menu") && !e.target.closest('[data-act="export-menu"]')) closeMenus(); });
  new ResizeObserver(() => { if (S.embed || S.needFit) fitView(false, null, S.embed); if (S.doc) placeEditor(); }).observe(S.cv);
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => S.doc && renderAll());
  new MutationObserver(() => S.doc && renderAll()).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { wcache.clear(); if (S.doc) { refresh(); if (S.embed) fitView(false, null, true); } });
  window.addEventListener("pagehide", saveNow); document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });
  window.TisaStore.onChange(onStoreChange);
  // dữ liệu
  S.index = readIndex(); let start = null;
  if (!S.index.length) { const d = sampleDoc(); window.TisaStore.set(mapKey(d.id), d); S.index = [{ id: d.id, title: d.title, updated: d.updated }]; try { window.TisaStore.set("mm_index", S.index); } catch (e) {} start = d.id; }
  else { let last = null; try { last = window.TisaStore.get("mm_last"); } catch (e) {} start = last && S.index.some((x) => x.id === last.id) ? last.id : S.index[0].id; }
  openMap(start); renderSide();
}
function onShow() {
  if (!S.doc) return;
  if (S.needFit) fitView(false); applyView(); renderAll(); syncUI();
}
window.MindMapApp = { init, onShow, initEmbed, reloadEmbed, coach: { S: () => S, setSel, pushUndo, reindex, refresh, touch, newNodeId, saveNow, syncUI, nextBranchColor, lighterSide } }; /* TISA BOT Coach 1:1: khung Hỏi AI dùng */
})();

