/* Trang /tisa-coach/bao-cao: báo cáo chẩn đoán bản đẹp, bấm Tải PDF để in ra PDF. */
(function () {
  "use strict";
  var CFG = window.COACH_BOARD || {}, TC = window.CoachTC, DL = window.COACH_DL;
  var el = document.getElementById("bc-noi");
  function loi(t) { el.innerHTML = '<div class="bc-trong">' + t + "</div>"; }
  fetch((CFG.base || "/tisa-coach/api/board") + "/get?keys=hs_main", { credentials: "same-origin", cache: "no-store" })
    .then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) return loi(j.error || "Không tải được báo cáo.");
      var it = (j.items || [])[0], hs = {};
      try { hs = JSON.parse((it && it.v) || "{}") || {}; } catch (e) { hs = {}; }
      if (!hs.bc) return loi("Chưa có báo cáo chẩn đoán. Vào chặng 2, trả lời bộ câu hỏi rồi bấm \"Phân tích và lập báo cáo\".");
      var f = hs.f || {}, bd, cd;
      try { bd = JSON.parse(f["tc.bd"] || "null"); } catch (e) { bd = null; }
      try { cd = JSON.parse(f["tc.cd"] || "null"); } catch (e) { cd = null; }
      var sp; try { sp = JSON.parse(f["tc.sp"] || "null"); } catch (e) { sp = null; }
      var o = TC.tinh({ che_do: f["tc.che_do"], don_vi: f["tc.don_vi"] || "sản phẩm", sp: sp, gia: f["tc.gia"], von: f["tc.von"], dt_hien_tai: f["tc.dt_ht"], ln: f["tc.ln"], sp_don: f["tc.sp_don"] || 1, chot: f["tc.chot"] || 20, ngay: f["tc.ngay"] || 30,
        bd: bd || DL.CP_BIEN_DOI, cd: cd || DL.CP_CO_DINH });
      var dn = String(f["cd.a1"] || "").split(/[,.;\n]/)[0].trim();
      document.title = "Bao cao chan doan" + (dn ? " - " + dn : "") + " - TISA Coach 1:1";
      el.innerHTML = window.CoachBaoCao.ve(hs.bc, { ten: CFG.ten, dn: f["cd.a1"], nganh: f["cd.a2"], luc: hs.bc_luc, tc: o.sp_can ? o : null, TC: TC, thay: !!CFG.admin });
      document.getElementById("bc-in").disabled = false;
    }, function () { loi("Mất kết nối, chưa tải được báo cáo."); });
  document.getElementById("bc-in").addEventListener("click", function () { window.print(); });
})();
