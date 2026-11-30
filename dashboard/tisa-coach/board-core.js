/* Coach 1:1 | Bảng sơ đồ chung: phần GỘP dữ liệu khi hai người cùng sửa một sơ đồ (không phụ thuộc trình duyệt, có test bằng node).
   Gộp 3 bên: base (bản cuối cùng cả hai đã đồng bộ), local (bản của tôi), remote (bản trên máy chủ).
   - Từng trường của từng nhánh được gộp riêng: người A đổi chữ, người B đổi màu cùng một nhánh thì giữ cả hai.
   - Danh sách con (ch) gộp theo kiểu thêm/bớt: A thêm nhánh con, B thêm nhánh con khác thì có cả hai.
   - Xóa thắng sửa. Cùng sửa một trường thì lấy bản của người đang lưu (local).
   - Khung nhìn (view) không bao giờ đồng bộ: mỗi người kéo/phóng riêng. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(); else root.BoardCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  function eq(a, b) {
    if (a === b) return true;
    if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!eq(a[i], b[i])) return false; return true; }
    const ka = Object.keys(a), kb = Object.keys(b); if (ka.length !== kb.length) return false;
    for (const k of ka) if (!Object.prototype.hasOwnProperty.call(b, k) || !eq(a[k], b[k])) return false;
    return true;
  }
  // Một giá trị: bên nào đổi so với base thì lấy bên đó; cả hai đổi khác nhau thì lấy local.
  function pick3(b, l, r) { if (eq(l, b)) return r; if (eq(r, b)) return l; return l; }

  // Danh sách mã (ch của nhánh): thêm/bớt gộp, giữ thứ tự của bên có sắp xếp lại.
  function mergeIds(base, local, remote) {
    base = Array.isArray(base) ? base : []; local = Array.isArray(local) ? local : []; remote = Array.isArray(remote) ? remote : [];
    if (eq(remote, base)) return local.slice();
    if (eq(local, base)) return remote.slice();
    const inB = new Set(base), inL = new Set(local), inR = new Set(remote);
    const res = remote.filter((x) => !(inB.has(x) && !inL.has(x)));           // bên local đã bớt thì bớt
    const have = new Set(res);
    local.forEach((x, i) => {
      if (have.has(x) || inB.has(x)) return;                                    // chỉ thêm cái local mới thêm
      let at = -1; for (let j = i - 1; j >= 0; j--) { const p = res.indexOf(local[j]); if (p >= 0) { at = p; break; } }
      res.splice(at + 1, 0, x); have.add(x);
    });
    return res.filter((x, i) => res.indexOf(x) === i);
  }

  // Bản ghi (nhánh, nét vẽ, dây nối) gộp từng trường; ch gộp theo mergeIds.
  function mergeRec(b, l, r) {
    const out = {}; const keys = new Set([...Object.keys(b || {}), ...Object.keys(l || {}), ...Object.keys(r || {})]);
    keys.forEach((k) => {
      let v;
      if (k === "ch") v = mergeIds(b && b.ch, l && l.ch, r && r.ch);
      else v = pick3(b ? b[k] : undefined, l ? l[k] : undefined, r ? r[k] : undefined);
      if (v !== undefined) out[k] = clone(v);
    });
    return out;
  }

  // Tập bản ghi theo mã: nodes là object {id: rec}; strokes/rels là mảng có rec.id. get/put hai kiểu.
  function mergeMap(b, l, r) {
    b = b || {}; l = l || {}; r = r || {};
    const out = {}; const ids = new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)]);
    ids.forEach((id) => {
      const inB = id in b, inL = id in l, inR = id in r;
      if (!inL && !inR) return;                                                // cả hai bỏ
      if (inB && (!inL || !inR)) return;                                       // một bên xóa: xóa thắng sửa
      if (!inB) { out[id] = clone(inL ? l[id] : r[id]); if (inL && inR) out[id] = mergeRec(null, l[id], r[id]); return; }
      out[id] = mergeRec(b[id], l[id], r[id]);
    });
    return out;
  }
  function arrToMap(a) { const m = {}; (Array.isArray(a) ? a : []).forEach((x, i) => { if (x && typeof x === "object") m[x.id != null ? x.id : "_" + i] = x; }); return m; }
  function mergeList(b, l, r) {
    const merged = mergeMap(arrToMap(b), arrToMap(l), arrToMap(r));
    const order = []; const seen = new Set();
    [r, l].forEach((arr) => (Array.isArray(arr) ? arr : []).forEach((x, i) => { if (!x || typeof x !== "object") return; const id = x.id != null ? x.id : "_" + i; if (merged[id] && !seen.has(id)) { seen.add(id); order.push(id); } }));
    Object.keys(merged).forEach((id) => { if (!seen.has(id)) order.push(id); });
    return order.map((id) => merged[id]);
  }

  const SKIP = new Set(["nodes", "strokes", "rels", "view", "updated", "id", "v", "sample"]);
  // Sơ đồ nhiều trang (sheets) giữ nội dung trang đang mở ở cấp ngoài cùng, mỗi người một trang: không gộp được an toàn, lấy bản local.
  function hasSheets(d) { return !!(d && Array.isArray(d.sheets) && d.sheets.length); }

  function mergeDoc(base, local, remote) {
    if (!local) return clone(remote); if (!remote) return clone(local);
    if (hasSheets(local) || hasSheets(remote) || hasSheets(base)) return clone(local);
    const b = base || { nodes: {}, strokes: [], rels: [] };
    const out = {};
    const keys = new Set([...Object.keys(b), ...Object.keys(local), ...Object.keys(remote)]);
    keys.forEach((k) => { if (SKIP.has(k)) return; const v = pick3(b[k], local[k], remote[k]); if (v !== undefined) out[k] = clone(v); });
    out.v = local.v != null ? local.v : remote.v; out.id = local.id != null ? local.id : remote.id;
    out.nodes = mergeMap(b.nodes, local.nodes, remote.nodes);
    out.strokes = mergeList(b.strokes, local.strokes, remote.strokes);
    out.rels = mergeList(b.rels, local.rels, remote.rels);
    // nhánh con trỏ tới nhánh đã bị xóa thì bỏ trỏ (module cũng tự dọn khi mở)
    Object.keys(out.nodes).forEach((id) => { const n = out.nodes[id]; if (Array.isArray(n.ch)) n.ch = n.ch.filter((c) => out.nodes[c] && c !== id); n.id = id; });
    if (!out.rootId || !out.nodes[out.rootId]) out.rootId = (local.nodes && local.nodes[local.rootId]) ? local.rootId : remote.rootId;
    if (!out.rels.length) delete out.rels;
    out.view = local.view != null ? clone(local.view) : clone(remote.view);
    if (out.view == null) delete out.view;
    const mx = Math.max(+local.updated || 0, +remote.updated || 0, Date.now());
    out.updated = mx; // khác cả hai bản để mọi máy nhận ra là bản mới
    if (out.updated === +local.updated || out.updated === +remote.updated) out.updated += 1;
    return out;
  }

  // Danh sách theo mã (mm_index, mm_folders): gộp từng mục; mục có "updated"/"u" mới hơn thắng.
  function mergeById(base, local, remote, stamp) {
    const bm = arrToMap(base), lm = arrToMap(local), rm = arrToMap(remote), out = {};
    new Set([...Object.keys(bm), ...Object.keys(lm), ...Object.keys(rm)]).forEach((id) => {
      const inB = id in bm, inL = id in lm, inR = id in rm;
      if (!inL && !inR) return;
      if (inB && (!inL || !inR)) { if (!inL && inR && !eq(bm[id], rm[id])) out[id] = clone(rm[id]); else if (!inR && inL && !eq(bm[id], lm[id])) out[id] = clone(lm[id]); return; }
      if (inL && !inR) { out[id] = clone(lm[id]); return; } if (inR && !inL) { out[id] = clone(rm[id]); return; }
      out[id] = (+(lm[id][stamp]) || 0) >= (+(rm[id][stamp]) || 0) ? clone(lm[id]) : clone(rm[id]);
    });
    const order = []; const seen = new Set();
    [local, remote].forEach((arr) => (Array.isArray(arr) ? arr : []).forEach((x, i) => { if (!x || typeof x !== "object") return; const id = x.id != null ? x.id : "_" + i; if (out[id] && !seen.has(id)) { seen.add(id); order.push(id); } }));
    return order.map((id) => out[id]);
  }

  // Giá trị để so sánh "có gì thật sự đổi": bỏ khung nhìn và cờ mẫu.
  function essence(key, v) {
    if (v == null) return v;
    if (/^mm_[A-Za-z0-9_-]+$/.test(key) && key !== "mm_index" && key !== "mm_folders" && v && typeof v === "object" && !Array.isArray(v)) { const c = clone(v); delete c.view; return c; }
    return v;
  }
  return { eq, clone, mergeDoc, mergeById, mergeIds, essence };
});
