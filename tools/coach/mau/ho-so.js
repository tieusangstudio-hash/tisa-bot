// Dựng chữ "hồ sơ học viên" (giống hoSo() trong coach-app.js) cho học viên mẫu, để gọi AI lập báo cáo thật.
// node ho-so.js <file f.json> [kèm-báo-cáo.json]  -> in JSON {ho_so, cam_ket}
const fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "src");
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(SRC, "coach-du-lieu.js"), "utf8"), ctx);
vm.runInContext(fs.readFileSync(path.join(SRC, "tai-chinh.js"), "utf8"), ctx);
const DL = ctx.window.COACH_DL, TC = ctx.window.CoachTC;
const f = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const bc = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], "utf8")) : null;
const F = (k) => (f[k] == null ? "" : String(f[k]));
const js = (k, d) => { try { return JSON.parse(F(k) || "null") || d; } catch (e) { return d; } };
const vao = { che_do: F("tc.che_do") || "mot", don_vi: F("tc.don_vi") || "sản phẩm", sp: js("tc.sp", []), ln: F("tc.ln"), gia: F("tc.gia"), von: F("tc.von"),
  sp_don: F("tc.sp_don") || "1", chot: F("tc.chot") || "20", ngay: F("tc.ngay") || "30", dt_hien_tai: F("tc.dt_ht"),
  bd: js("tc.bd", DL.CP_BIEN_DOI), cd: js("tc.cd", DL.CP_CO_DINH) };
const o = TC.tinh(vao);
const out = ["Học viên: " + F("_ten"), "Tiến độ: đang ở chặng 3; đã qua 2/10 chặng."];
out.push("BỘ CÂU HỎI CHẨN ĐOÁN (các câu đã trả lời):\n" + DL.CAU_HOI.filter((q) => F("cd." + q.id).trim()).map((q) => "[" + q.id + "] " + q.hoi + "\n→ " + F("cd." + q.id).trim()).join("\n"));
if (!o.thieu.length) out.push("BẢNG TÀI CHÍNH (chặng 3, tính bằng công thức):\n" + TC.tomTat(o) + "\nCảnh báo: " + o.canh_bao.map((c) => c.t).join(" | "));
let cam = "";
cam = TC.camKet(o);
if (cam) out.push("CAM KẾT MỖI NGÀY: " + cam);
if (bc) out.push("BÁO CÁO CHẨN ĐOÁN ĐÃ LẬP: " + (bc.tom_tat || "") + "\nThiếu sót: " + (bc.thieu_sot || []).map((x) => x.van_de).join("; ") +
  "\nHệ thống ưu tiên: " + (bc.he_thong || []).filter((x) => x.uu_tien === 1).map((x) => x.ten + " (chặng " + x.chang + ")").join("; "));
process.stdout.write(JSON.stringify({ ho_so: out.join("\n\n"), cam_ket: cam, sp_can: o.sp_can || 0, canh_bao: o.canh_bao.map((c) => c.t) }));
