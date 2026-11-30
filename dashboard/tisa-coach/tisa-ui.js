window.TisaUI = (() => {
  function toast(msg, kind = "info", ms = 2600) {
    const box = document.getElementById("toasts");
    const el = document.createElement("div");
    el.className = "toast"; el.dataset.k = kind; el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), ms);
    return el;
  }
  function confirm({ title = "Xác nhận", message = "", okText = "Đồng ý", cancelText = "Hủy", danger = false } = {}) {
    return new Promise(res => {
      const back = document.createElement("div");
      back.className = "dlg-back";
      back.innerHTML = `<div class="dlg" role="dialog" aria-modal="true"><h3></h3><p></p><div class="dlg-act"><button class="btn" data-a="no"></button><button class="btn ${danger ? "btn-danger" : "btn-gold"}" data-a="yes"></button></div></div>`;
      back.querySelector("h3").textContent = title;
      back.querySelector("p").textContent = message;
      back.querySelector('[data-a="no"]').textContent = cancelText;
      back.querySelector('[data-a="yes"]').textContent = okText;
      const done = v => { back.remove(); document.removeEventListener("keydown", onKey, true); res(v); };
      const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); done(false); } if (e.key === "Enter") { e.stopPropagation(); done(true); } };
      back.addEventListener("click", e => { const a = e.target.closest("[data-a]"); if (a) done(a.dataset.a === "yes"); else if (e.target === back) done(false); });
      document.addEventListener("keydown", onKey, true);
      document.body.appendChild(back);
      back.querySelector('[data-a="yes"]').focus();
    });
  }
  /* Resize + re-encode an image file to a JPEG/PNG data URL under maxBytes (base64 length). */
  function compressImage(file, maxSide = 1200, maxBytes = 180000) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error("Tệp không phải hình ảnh"));
      const fr = new FileReader();
      fr.onerror = () => reject(new Error("Không đọc được tệp"));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Không mở được hình ảnh"));
        img.onload = () => {
          let side = maxSide, q = 0.85, out = "";
          const hasAlpha = file.type === "image/png" || file.type === "image/webp" || file.type === "image/gif";
          for (let i = 0; i < 8; i++) {
            const sc = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
            const w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
            const c = document.createElement("canvas"); c.width = w; c.height = h;
            const ctx = c.getContext("2d");
            if (!hasAlpha) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, w, h); }
            ctx.drawImage(img, 0, 0, w, h);
            out = hasAlpha ? c.toDataURL("image/webp", q) : c.toDataURL("image/jpeg", q);
            if (out.indexOf("data:image/webp") !== 0 && hasAlpha) out = c.toDataURL("image/png");
            if (out.length <= maxBytes) break;
            side = Math.round(side * 0.8); q = Math.max(0.5, q - 0.08);
          }
          resolve({ dataUrl: out, width: img.naturalWidth, height: img.naturalHeight });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  const uid = (p = "") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /* Offer a generated file to the viewer (png, jpg, svg, json, csv, txt, pdf...). data: string | Blob. */
  async function saveFile(filename, data) {
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null;
      if (!dl && !window.claude) {
        /* Chạy độc lập (tên miền riêng): tải thẳng bằng liên kết tạm */
        const ext = (filename.split(".").pop() || "").toLowerCase();
        const types = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", json: "application/json", txt: "text/plain", csv: "text/csv", pdf: "application/pdf", html: "text/html" };
        const blob = data instanceof Blob ? data : new Blob([data], { type: (types[ext] || "application/octet-stream") + ";charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = filename; a.style.display = "none";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        toast("Đã tải xuống: " + filename, "ok"); return true;
      }
      if (!dl) { toast("Trình duyệt này không cho tải tệp xuống từ trang.", "error", 4000); return false; }
      await dl.save({ filename, data });
      toast("Đã lưu: " + filename, "ok"); return true;
    } catch (e) {
      if (e && e.code === "declined") return false;
      toast("Không lưu được tệp: " + ((e && e.message) || "lỗi không rõ"), "error", 4000); return false;
    }
  }
  return { toast, confirm, compressImage, uid, saveFile };
})();
