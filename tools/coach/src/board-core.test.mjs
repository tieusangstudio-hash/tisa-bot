import { createRequire } from "node:module";
import assert from "node:assert/strict";
const _req = createRequire(import.meta.url);
const C = globalThis.BoardCore || _req("./board-core.js");
const mk = (nodes, extra = {}) => ({ v: 1, id: "d1", title: "T", rootId: "r", nodes, strokes: [], updated: 1, ...extra });
const base = mk({ r: { id: "r", t: "Gốc", ch: ["a"] }, a: { id: "a", t: "A", ch: [] } });

// 1. A đổi chữ, B đổi màu cùng nhánh
{ const l = C.clone(base); l.nodes.a.t = "A mới"; l.updated = 2;
  const r = C.clone(base); r.nodes.a.color = "red"; r.updated = 3;
  const m = C.mergeDoc(base, l, r);
  assert.equal(m.nodes.a.t, "A mới"); assert.equal(m.nodes.a.color, "red"); }
// 2. Cả hai thêm nhánh con khác nhau
{ const l = C.clone(base); l.nodes.x = { id: "x", t: "X", ch: [] }; l.nodes.r.ch.push("x");
  const r = C.clone(base); r.nodes.y = { id: "y", t: "Y", ch: [] }; r.nodes.r.ch.push("y");
  const m = C.mergeDoc(base, l, r);
  assert.deepEqual(m.nodes.r.ch.sort(), ["a", "x", "y"]); assert.ok(m.nodes.x && m.nodes.y); }
// 3. Một bên xóa nhánh a, bên kia sửa nó: xóa thắng, không còn con trỏ mồ côi
{ const l = C.clone(base); delete l.nodes.a; l.nodes.r.ch = [];
  const r = C.clone(base); r.nodes.a.t = "sửa";
  const m = C.mergeDoc(base, l, r);
  assert.ok(!m.nodes.a); assert.deepEqual(m.nodes.r.ch, []); }
// 4. Cùng sửa một trường: lấy local
{ const l = C.clone(base); l.nodes.a.t = "L"; const r = C.clone(base); r.nodes.a.t = "R";
  assert.equal(C.mergeDoc(base, l, r).nodes.a.t, "L"); }
// 5. updated luôn khác cả hai bản
{ const l = C.clone(base); l.updated = 5; const r = C.clone(base); r.updated = 5;
  const m = C.mergeDoc(base, l, r); assert.notEqual(m.updated, 5); assert.ok(m.updated > 5); }
// 6. Nét vẽ: mỗi bên vẽ thêm
{ const l = C.clone(base); l.strokes = [{ id: "s1", p: [1] }]; const r = C.clone(base); r.strokes = [{ id: "s2", p: [2] }];
  assert.equal(C.mergeDoc(base, l, r).strokes.length, 2); }
// 7. view không lấy của remote khi local có
{ const l = C.clone(base); l.view = { x: 1 }; const r = C.clone(base); r.view = { x: 9 };
  assert.deepEqual(C.mergeDoc(base, l, r).view, { x: 1 }); }
// 8. thứ tự con: remote sắp xếp lại, local thêm
{ const b = mk({ r: { id: "r", t: "G", ch: ["a", "b"] }, a: { id: "a", ch: [] }, b: { id: "b", ch: [] } });
  const l = C.clone(b); l.nodes.c = { id: "c", ch: [] }; l.nodes.r.ch = ["a", "b", "c"];
  const r = C.clone(b); r.nodes.r.ch = ["b", "a"];
  const m = C.mergeDoc(b, l, r); assert.deepEqual(m.nodes.r.ch, ["b", "c", "a"]); }
// 9. mergeById cho index
{ const b = [{ id: "d1", title: "A", updated: 1 }];
  const l = [{ id: "d1", title: "A", updated: 1 }, { id: "d2", title: "L", updated: 2 }];
  const r = [{ id: "d1", title: "A2", updated: 3 }, { id: "d3", title: "R", updated: 2 }];
  const m = C.mergeById(b, l, r, "updated"); assert.deepEqual(m.map(x => x.id).sort(), ["d1", "d2", "d3"]); assert.equal(m.find(x => x.id === "d1").title, "A2"); }
// 10. essence bỏ view
{ assert.deepEqual(C.essence("mm_d1", { a: 1, view: { x: 1 } }), { a: 1 }); assert.deepEqual(C.essence("mm_index", [{ id: 1 }]), [{ id: 1 }]); }
console.log("board-core: tất cả đạt");
