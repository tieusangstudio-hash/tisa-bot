#!/usr/bin/env python3
"""Kiểm tra (và cài nếu được) môi trường: máy cá nhân, ChatGPT, Claude.ai.

  python moi_truong.py                 # chỉ kiểm tra
  python moi_truong.py --cai           # thiếu thì cài từ mạng (pip)
  python moi_truong.py --cai --goi /mnt/data/thu-vien-ngoai-tuyen.zip   # cài KHÔNG cần mạng từ gói thư viện kèm theo

In JSON: "san_sang" true là dựng được. Ghi rõ cái gì thiếu và hậu quả.
"""
import importlib, json, os, shutil, subprocess, sys, tempfile, zipfile


def co(m):
    try:
        importlib.import_module(m); return True
    except Exception:
        return False


def pip(*goi, tu_thu_muc=None):
    for them in ([], ["--user"], ["--break-system-packages"]):
        cmd = [sys.executable, "-m", "pip", "install", "-q", "--disable-pip-version-check", *them]
        if tu_thu_muc: cmd += ["--no-index", "--find-links", tu_thu_muc]
        try:
            if subprocess.run(cmd + list(goi), capture_output=True, text=True, timeout=300).returncode == 0:
                importlib.invalidate_caches(); return True
        except Exception:
            pass
    return False


def main():
    cai = "--cai" in sys.argv
    goi = sys.argv[sys.argv.index("--goi") + 1] if "--goi" in sys.argv else None
    thu_muc = None
    if goi and os.path.exists(goi):
        thu_muc = tempfile.mkdtemp(prefix="tv_")
        zipfile.ZipFile(goi).extractall(thu_muc)
        for r, ds, fs in os.walk(thu_muc):
            if any(f.endswith(".whl") for f in fs): thu_muc = r; break
    kq = {"python": sys.version.split()[0], "loi": [], "chu_y": []}
    for mod, ten in (("PIL", "pillow"), ("numpy", "numpy")):
        if not co(mod) and cai: pip(ten, tu_thu_muc=thu_muc) or pip(ten)
        if not co(mod): kq["loi"].append(f"Thiếu {ten}.")
    ff = shutil.which("ffmpeg")
    if not ff:
        if not co("imageio_ffmpeg") and cai: pip("imageio-ffmpeg", tu_thu_muc=thu_muc) or pip("imageio-ffmpeg")
        if co("imageio_ffmpeg"):
            try: ff = importlib.import_module("imageio_ffmpeg").get_ffmpeg_exe()
            except Exception: ff = None
    kq["ffmpeg"] = ff
    if not ff:
        kq["loi"].append("Không có ffmpeg -> không dựng được. Cần mạng (pip imageio-ffmpeg) hoặc tải lên gói thu-vien-ngoai-tuyen.zip.")
    else:
        enc = subprocess.run([ff, "-hide_banner", "-encoders"], capture_output=True, text=True).stdout
        kq["ma_hoa"] = "libx264" if "libx264" in enc else ("libopenh264" if "libopenh264" in enc else "mpeg4")
        if kq["ma_hoa"] == "mpeg4": kq["chu_y"].append("Không có H.264, video xuất MPEG-4 (nặng hơn, kém nét hơn).")
        filt = subprocess.run([ff, "-hide_banner", "-filters"], capture_output=True, text=True).stdout
        if "minterpolate" not in filt: kq["chu_y"].append("ffmpeg thiếu minterpolate: kết slowmotion sẽ giật hơn.")
    if not co("onnxruntime") and cai: pip("onnxruntime", tu_thu_muc=thu_muc) or pip("onnxruntime")
    mh = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "mo-hinh", "modnet.onnx")
    if co("onnxruntime") and os.path.exists(mh):
        kq["tach_chu_the"] = "modnet (đẹp)"
    elif co("cv2"):
        kq["tach_chu_the"] = "grabcut (thô)"; kq["chu_y"].append("Không có onnxruntime: tách chủ thể bằng GrabCut, viền tóc thô hơn.")
    else:
        kq["tach_chu_the"] = "không"; kq["chu_y"].append("Không tách được chủ thể: hiệu ứng graphic/B-roll SAU NGƯỜI sẽ tắt.")
    kq["boc_loi"] = "whisper" if co("faster_whisper") else "srt/loi"
    if kq["boc_loi"] != "whisper":
        kq["chu_y"].append("Không có faster-whisper: cần file phụ đề .srt (CapCut) hoặc lời viết sẵn để có phụ đề và cắt chính xác.")
    kq["san_sang"] = not kq["loi"]
    print(json.dumps(kq, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
