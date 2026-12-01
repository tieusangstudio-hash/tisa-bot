// Kiểm thử bảng tài chính chặng 3:  node tools/coach/src/tai-chinh.test.mjs
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const T = require("./tai-chinh.js");
let loi = 0;
const eq = (a, b, ten) => { if (a !== b) { loi++; console.log("SAI", ten, "=>", a, "mong", b); } };

eq(T.docTien("500k"), 500000, "500k");
eq(T.docTien("100tr"), 100000000, "100tr");
eq(T.docTien("1,2 tỷ"), 1200000000, "1,2 tỷ");
eq(T.docTien("2.5tr"), 2500000, "2.5tr");
eq(T.docTien("500.000"), 500000, "500.000");
eq(T.docTien("480.000đ"), 480000, "480.000đ");
eq(T.docTien("1.234.567,5"), 1234568, "1.234.567,5");
eq(T.docTien(""), null, "trống");
eq(T.docTien("abc"), null, "chữ");
eq(T.hienTien(100000000), "100tr", "hiện 100tr");
eq(T.hienTien(2500000), "2,5tr", "hiện 2,5tr");
eq(T.hienTien(480000), "480K", "hiện 480K");
eq(T.hienSo(1234567), "1.234.567", "hiện số");

// Ví dụ của thầy: 100tr lời, giá 500K, vốn 250K, biến đổi khác 50K, cố định 100tr -> 1.000 sp, 500tr, 20%
const o = T.tinh({ ln: "100tr", gia: "500k", von: "250k", bd: [{ ten: "Ship", kieu: "tien", gt: "30k" }, { ten: "Phí sàn", kieu: "pt", gt: "4" }, { ten: "Quảng cáo", kieu: "tien", gt: "", qc: true }],
  cd: [{ ten: "Mặt bằng", gt: "40tr" }, { ten: "Lương nhân viên", gt: "40tr" }, { ten: "Lương của chủ", gt: "20tr" }], sp_don: 1, chot: 20, ngay: 30, dt_hien_tai: "200tr" });
eq(o.lai_gop, 200000, "lãi góp");
eq(o.sp_can, 1000, "sp cần");
eq(o.dt_can, 500000000, "doanh thu cần");
eq(T.hienPt(o.ty_suat_ln), "20%", "tỷ suất");
eq(o.hoa_von_sp, 500, "hòa vốn");
eq(o.khach_can, 5000, "khách cần");
eq(o.cpa_hoa_von, 200000, "CPA hòa vốn");
eq(o.kich_ban[0].ln, 700 * 200000 - 100000000, "kịch bản thận trọng");
eq(o.ln_thuc, 100000000, "lợi nhuận thực");
eq(Math.round(o.gap_hien_tai * 10) / 10, 2.5, "gấp hiện tại");
eq(o.canh_bao.some(c => /quảng cáo/.test(c.t)), true, "nhắc chưa tính QC");

const lo = T.tinh({ ln: "10tr", gia: "100k", von: "90k", bd: [{ kieu: "tien", gt: "20k" }], cd: [] });
eq(lo.canh_bao[0].muc, "do", "lỗ mỗi sp");
eq(lo.sp_can, undefined, "không tính khi lỗ");
eq(T.tinh({ gia: "1" }).thieu.length, 2, "thiếu số");
// Nhiều sản phẩm: 2 món 50/50 (số bán 300 và 300) -> giá TB 400K, vốn TB 200K
const n = T.tinh({ che_do: "nhieu", ln: "20tr", sp: [{ ten: "Áo", gia: "500k", von: "250k", ty: "300" }, { ten: "Quần", gia: "300k", von: "150k", ty: "300" }, { ten: "", gia: "" }],
  bd: [{ ten: "Phí sàn", kieu: "pt", gt: "10" }], cd: [{ ten: "Lương của chủ", gt: "20tr" }] });
eq(n.gia, 400000, "giá TB"); eq(n.von, 200000, "vốn TB");
eq(n.lai_gop, 160000, "lãi góp TB");  // 400 - 200 - 40
eq(n.sp_can, 250, "sp cần nhiều món");
eq(n.theo_sp[0].sl, 125, "chia theo món");
eq(n.theo_sp[0].lai_gop, 200000, "lãi góp áo"); // 500-250-50
eq(n.theo_sp[1].lai_gop, 120000, "lãi góp quần"); // 300-150-30
eq(T.tinh({ che_do: "nhieu", ln: "1tr", sp: [] }).thieu.join(), "bảng sản phẩm (tên, giá bán, giá vốn)", "thiếu bảng");
// Chặng 5: phễu. Ví dụ thầy: 1.000 đơn, 50% từ 0 đồng, 1000 view/đơn, video 5000 view x 2 kênh, CPA 80K
const r = T.pheu(o, { pt0: "50", view_don: "1000", view_video: "5000", so_kenh: "2", cpa: "80k" });
eq(r.don0, 500, "đơn 0 đồng"); eq(r.view_can, 500000, "view cần");
eq(r.video_thang, 50, "video/tháng"); eq(r.ngan_sach, 40000000, "ngân sách QC");
eq(r.ln_sau_qc, 60000000, "lợi nhuận sau QC"); eq(r.con_lai_don, 120000, "còn lại mỗi đơn");
eq(r.canh_bao.some(c => /chưa tính đủ quảng cáo/.test(c.t)), true, "cảnh báo QC chưa tính");
const r2 = T.pheu(o, { pt0: "0", cpa: "250k" }); eq(r2.canh_bao[0].muc, "do", "CPA vượt tối đa");
eq(T.macDinhPheu("Dịch vụ (spa)").cpa, 150000, "mặc định ngành");
// Chặng 10: kế hoạch tuần và so sánh
const kh = T.keHoachTuan(o, r);
eq(Math.round(kh.don), 233, "đơn/tuần"); eq(Math.round(kh.dt), 116666667, "doanh thu/tuần");
const st = T.soTuan({ khach: "900", don: "150", dt: "75tr", qc: "18tr", video: "10" }, kh);
eq(Math.round(st.pt.dt * 100), 64, "% doanh thu"); eq(st.canh_bao[0].muc, "do", "cờ đỏ doanh thu thấp");
eq(Math.round(st.cpa_tb), 120000, "CPA bình quân");
console.log(loi ? loi + " lỗi" : "tất cả đạt");
process.exit(loi ? 1 : 0);
