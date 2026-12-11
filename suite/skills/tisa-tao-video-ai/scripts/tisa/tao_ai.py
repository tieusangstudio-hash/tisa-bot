#!/usr/bin/env python3
"""TISA Tạo Video AI: kiểm máy, đặt khóa, tạo ảnh/clip qua SnapGen API, gflow (Google Flow) hoặc Gemini API.

Ví dụ:
  tao_ai.py kiem                         # máy có gì, khóa nào, kho nhân vật có ai
  tao_ai.py mo-tep-khoa                  # tạo + mở tệp ~/.tisa-video/khoa.env để dán khóa
  tao_ai.py mo-hinh gemini               # model ảnh/video khóa Gemini dùng được (miễn phí)
  tao_ai.py so-du snapgen                # credit SnapGen còn lại (miễn phí)
  tao_ai.py anh --nguon gemini -p prompts/kol-1.txt --ti-le 4:5 -o assets/kol-mau/kol-1.png
  tao_ai.py anh --nguon snapgen -p prompt.txt --tham-chieu neo.png sp.png -o assets/C01.png
  tao_ai.py video --nguon gemini -p prompts/C01-video.txt --khung-dau assets/C01.png --dai 8 -o clips/C01-v1.mp4
  tao_ai.py video --nguon snapgen -p prompts/C01-video.txt --khung-dau assets/C01.png -o clips/C01-v1.mp4
  tao_ai.py gflow-cai                    # cài gflow-cli (Google Flow chạy ngầm) một lần
  tao_ai.py gflow-dang-nhap              # mở Chrome để học viên TỰ đăng nhập Google Flow (một lần)
  tao_ai.py gflow-dong-y                 # mở Terminal để CHỦ tài khoản tự đồng ý tải video lên Flow (một lần, khi cần)
  tao_ai.py so-du gflow                  # tài khoản Flow + tín dụng còn lại (miễn phí)
  tao_ai.py anh --nguon gflow -p C01.txt --tham-chieu neo.png -o 03-anh-khung/C01-v1.png
  tao_ai.py video --nguon gflow -p C01-video.txt --khung-dau 03-anh-khung/C01-v1.png -o 04-clip-goc/C01-v1.mp4

Lệnh `anh` và `video` TỐN TIỀN/CREDIT THẬT: chỉ chạy sau khi học viên đồng ý.
Không truyền khóa qua tham số dòng lệnh; khóa đọc từ biến môi trường hoặc ~/.tisa-video/khoa.env.
"""
import argparse
import base64
import mimetypes
import os
import platform
import shutil
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _khoa import (KHOA, TEP_KHOA, THU_MUC, an_khoa, da_phan, doc_prompt, ghi, goi,  # noqa: E402
                   json_cua, lay_khoa, tao_tep_khoa)

GEMINI = "https://generativelanguage.googleapis.com/v1beta"
SNAPGEN = "https://api.snapgen.ai/uapi/v1"
UU_TIEN_ANH = ["gemini-3-pro-image", "gemini-3-flash-image", "gemini-2.5-flash-image"]
UU_TIEN_VIDEO = ["veo-3.1-fast", "veo-3.1", "veo-3.0-fast", "veo-3.0", "veo-3"]


# ---------- kiểm ----------
def lenh_kiem(_a):
    print("== Khóa (đọc từ biến môi trường hoặc %s) ==" % TEP_KHOA)
    for k in KHOA:
        print("  %-20s %s" % (k, an_khoa(lay_khoa(k, bat_buoc=False))))
    print("== Máy ==")
    print("  Hệ điều hành       ", platform.system(), platform.release())
    print("  Python             ", sys.version.split()[0])
    for ten in ["ffmpeg", "ffprobe", "node"]:
        print("  %-19s %s" % (ten, "có" if shutil.which(ten) else "CHƯA CÓ"))
    print("  Chrome/Edge        ", "có" if _co_chrome() else "CHƯA THẤY")
    kho = THU_MUC / "kho"
    print("== Kho TISA (%s) ==" % kho)
    for p in ["font", "nhac", "sfx"]:
        d = kho / p
        n = len([x for x in d.iterdir() if x.is_file()]) if d.is_dir() else 0
        print("  %-6s %s" % (p, ("%d tệp" % n) if n else "chưa tải (tai_kho.py)"))
    nv = Path.home() / ".autovideo" / "nhan-vat"
    print("== Kho nhân vật (%s) ==" % nv)
    if nv.is_dir() and any(nv.iterdir()):
        for d in sorted(x for x in nv.iterdir() if x.is_dir()):
            giong = "có giọng" if (d / "giong.json").exists() else "chưa có giọng"
            print("  -", d.name, "|", "có ảnh neo" if (d / "anh-neo.png").exists() else "chưa có ảnh neo", "|", giong)
    else:
        print("  (trống)")
    ho_so = Path.home() / ".autovideo" / "ho-so.md"
    print("== Hồ sơ ==\n  ", "đã có (dùng lần trước)" if ho_so.exists() else "chưa có (lần đầu dùng)")


def _co_chrome():
    if platform.system() == "Darwin":
        return any(Path(p).exists() for p in ["/Applications/Google Chrome.app", "/Applications/Microsoft Edge.app"])
    if platform.system() == "Windows":
        pf = [os.environ.get(k, "") for k in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA")]
        return any(Path(b, s).exists() for b in pf if b for s in
                   ("Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"))
    return any(shutil.which(x) for x in ("google-chrome", "chromium", "chromium-browser", "microsoft-edge"))


def lenh_mo_tep_khoa(_a):
    p = tao_tep_khoa()
    print("Tệp khóa:", p)
    he = platform.system()
    try:
        if he == "Darwin":
            subprocess.run(["open", "-t", str(p)], check=False)
        elif he == "Windows":
            os.startfile(str(p))  # type: ignore[attr-defined]
        else:
            subprocess.run(["xdg-open", str(p)], check=False)
        print("Đã mở tệp. Dán khóa sau dấu =, lưu lại, rồi gõ 'xong' trong khung chat.")
    except Exception:  # noqa: BLE001
        print("Không tự mở được. Mở tệp trên bằng trình soạn văn bản bất kỳ.")


# ---------- Gemini ----------
def _gem_dau():
    return {"x-goog-api-key": lay_khoa("GEMINI_API_KEY")}


def _gem_loi(ma, b):
    d = json_cua(b)
    m = (d.get("error") or {}).get("message") if isinstance(d.get("error"), dict) else d
    if ma in (401, 403):
        return "Gemini từ chối khóa (%s). Kiểm lại khóa, hoặc tài khoản chưa bật thanh toán cho model này: %s" % (ma, m)
    if ma == 429:
        return "Gemini báo hết hạn mức (429). Chờ một lúc hoặc bật thanh toán: %s" % m
    return "Gemini lỗi %s: %s" % (ma, str(m)[:400])


def _gem_ds():
    ra, tok = [], ""
    for _ in range(10):
        ma, b = goi(GEMINI + "/models?pageSize=200" + ("&pageToken=" + tok if tok else ""), dau=_gem_dau())
        if ma >= 400:
            sys.exit(_gem_loi(ma, b))
        d = json_cua(b)
        ra += d.get("models", [])
        tok = d.get("nextPageToken") or ""
        if not tok:
            break
    return ra


def _chon(ds, uu_tien, dieu_kien):
    ten = [m["name"].split("/", 1)[1] for m in ds if dieu_kien(m)]
    for u in uu_tien:
        for t in ten:
            if t.startswith(u):
                return t
    return ten[0] if ten else ""


def _la_anh(m):
    n = m["name"]
    return "image" in n and "generateContent" in m.get("supportedGenerationMethods", []) and "imagen" not in n


def _la_video(m):
    return m["name"].split("/")[-1].startswith("veo") and "predictLongRunning" in m.get("supportedGenerationMethods", [])


def lenh_mo_hinh(a):
    if a.nguon != "gemini":
        sys.exit("SnapGen: model cố định theo bảng trong references/tisa/01-cach-tao-clip.md; xem số dư bằng: tao_ai.py so-du snapgen")
    ds = _gem_ds()
    print("Model ẢNH dùng được:")
    for m in ds:
        if _la_anh(m):
            print("  ", m["name"].split("/", 1)[1])
    print("Model VIDEO (Veo) dùng được:")
    for m in ds:
        if _la_video(m):
            print("  ", m["name"].split("/", 1)[1])
    print("Mặc định sẽ chọn: ảnh =", _chon(ds, UU_TIEN_ANH, _la_anh) or "(không có)",
          "| video =", _chon(ds, UU_TIEN_VIDEO, _la_video) or "(không có)")
    print("Giá: xem trang giá Gemini API của Google (đổi theo thời điểm). Video Veo cần bật thanh toán.")


def _b64(p):
    p = Path(p)
    return base64.b64encode(p.read_bytes()).decode(), (mimetypes.guess_type(p.name)[0] or "image/png")


def gem_anh(a, prompt):
    model = a.mo_hinh or _chon(_gem_ds(), UU_TIEN_ANH, _la_anh)
    if not model:
        sys.exit("Khóa Gemini này không có model tạo ảnh.")
    parts = [{"text": prompt}]
    for t in a.tham_chieu or []:
        d, m = _b64(t)
        parts.append({"inline_data": {"mime_type": m, "data": d}})
    cfg = {"responseModalities": ["TEXT", "IMAGE"]}
    if a.ti_le:
        cfg["imageConfig"] = {"aspectRatio": a.ti_le}
    print("Gemini tạo ảnh bằng", model, "…", flush=True)
    ma, b = goi("%s/models/%s:generateContent" % (GEMINI, model), "POST", _gem_dau(),
                {"contents": [{"parts": parts}], "generationConfig": cfg}, cho=300)
    if ma >= 400:
        sys.exit(_gem_loi(ma, b))
    d = json_cua(b)
    for c in d.get("candidates", []):
        for p in (c.get("content") or {}).get("parts", []):
            inl = p.get("inline_data") or p.get("inlineData")
            if inl and inl.get("data"):
                out = ghi(a.o, base64.b64decode(inl["data"]))
                print("XONG:", out)
                return
    ly_do = (d.get("promptFeedback") or {}).get("blockReason") or [c.get("finishReason") for c in d.get("candidates", [])]
    sys.exit("Gemini không trả ảnh (lý do: %s). Thường do nội dung bị chặn: đổi cách tả, bỏ yếu tố nhạy cảm." % ly_do)


def gem_video(a, prompt):
    model = a.mo_hinh or _chon(_gem_ds(), UU_TIEN_VIDEO, _la_video)
    if not model:
        sys.exit("Khóa Gemini này chưa dùng được Veo (thường do chưa bật thanh toán). Dùng SnapGen hoặc Flow.")
    inst = {"prompt": prompt}
    if a.khung_dau:
        d, m = _b64(a.khung_dau)
        inst["image"] = {"bytesBase64Encoded": d, "mimeType": m}
    params = {"aspectRatio": a.ti_le if a.ti_le in ("9:16", "16:9") else "9:16"}
    if a.dai:
        params["durationSeconds"] = int(a.dai)
    if a.do_phan_giai:
        params["resolution"] = a.do_phan_giai
    print("Gửi Veo (%s)… lệnh này tính tiền theo giây video." % model, flush=True)
    ma, b = goi("%s/models/%s:predictLongRunning" % (GEMINI, model), "POST", _gem_dau(),
                {"instances": [inst], "parameters": params}, cho=120)
    if ma >= 400:
        sys.exit(_gem_loi(ma, b))
    ten = json_cua(b).get("name")
    if not ten:
        sys.exit("Veo không trả mã việc: %s" % b[:300])
    het = time.time() + a.cho
    while True:
        time.sleep(10)
        ma, b = goi("%s/%s" % (GEMINI, ten), dau=_gem_dau())
        if ma >= 400:
            sys.exit(_gem_loi(ma, b))
        d = json_cua(b)
        if d.get("done"):
            break
        print("  đang tạo…", flush=True)
        if time.time() > het:
            sys.exit("Veo tạo quá lâu. Mã việc: %s (chạy lại sau bằng: tao_ai.py cho-gemini %s -o …)" % (ten, ten))
    _gem_tai(d, a.o)


def _gem_tai(d, o):
    if d.get("error"):
        sys.exit("Veo báo lỗi: %s" % d["error"].get("message"))
    r = d.get("response") or {}
    mau = (r.get("generateVideoResponse") or {}).get("generatedSamples") or r.get("generatedVideos") or []
    uri = ((mau[0].get("video") or {}).get("uri")) if mau else ""
    if not uri:
        loc = (r.get("generateVideoResponse") or {}).get("raiMediaFilteredReasons")
        sys.exit("Veo không trả video%s." % (" (bị lọc nội dung: %s)" % loc if loc else ""))
    ma, b = goi(uri, dau=_gem_dau(), cho=600)
    if ma >= 400:
        sys.exit("Không tải được video Veo (%s)." % ma)
    print("XONG:", ghi(o, b))


def lenh_cho_gemini(a):
    ma, b = goi("%s/%s" % (GEMINI, a.ma_viec), dau=_gem_dau())
    if ma >= 400:
        sys.exit(_gem_loi(ma, b))
    d = json_cua(b)
    if not d.get("done"):
        sys.exit("Chưa xong, chờ thêm rồi chạy lại.")
    _gem_tai(d, a.o)


# ---------- SnapGen ----------
def _sg_dau():
    return {"x-api-key": lay_khoa("SNAPGEN_API_KEY"), "Accept": "application/json"}


def _sg_loi(ma, b):
    d = json_cua(b)
    m = str(d.get("message") or d.get("error_message") or d.get("detail") or d.get("error") or d)[:300]
    if ma in (401, 403):
        return "Khóa SnapGen không hợp lệ hoặc hết hạn."
    if ma == 402 or "credit" in m.lower():
        return "Tài khoản SnapGen không đủ credit. Nạp thêm ở snapgen.ai."
    return "SnapGen lỗi %s: %s" % (ma, m)


# ---------- gflow (gflow-cli: Google Flow của học viên, chạy ngầm) ----------
GF_GOC = Path.home() / ".tisa-video" / "gflow"
# Không dùng --max-credits cho clip: cờ đó bắt gflow đọc báo giá trên giao diện Flow nên bật cửa sổ Chrome
GF_DU_AN = Path.home() / ".tisa-video" / "gflow-du-an.txt"   # một dự án Flow dùng chung, đỡ mở cửa sổ tạo dự án mới


def _gf_du_an():
    pid = GF_DU_AN.read_text().strip() if GF_DU_AN.is_file() else ""
    return ["--project", pid] if len(pid) >= 30 else ["--project-name", "TISA Video"]


def _gf_nho(out):
    import json as _j
    try:
        pid = _j.loads(out[out.index("{"):]).get("project_id")
    except (ValueError, AttributeError):
        pid = None
    if pid and not GF_DU_AN.exists():
        GF_DU_AN.parent.mkdir(parents=True, exist_ok=True)
        GF_DU_AN.write_text(pid)


def _gf():
    for p in (GF_GOC / "bin" / "gflow", Path.home() / ".local" / "bin" / "gflow"):
        if p.is_file() and os.access(p, os.X_OK):
            return str(p)
    return shutil.which("gflow") or ""


def _gf_chay(args, cho=1200):
    g = _gf()
    if not g:
        sys.exit("Máy chưa cài gflow. Chạy: tao_ai.py gflow-cai")
    # GFLOW_CLI_BROWSER_VISIBILITY=headless: Chrome của gflow chạy ẩn, không bật cửa sổ lên màn hình học viên
    env = dict(os.environ, GFLOW_CLI_LEASE_WAIT_SECONDS=os.environ.get("GFLOW_CLI_LEASE_WAIT_SECONDS", "900"), NO_COLOR="1",
               GFLOW_CLI_BROWSER_VISIBILITY="headless")
    try:
        r = subprocess.run([g] + args, capture_output=True, text=True, timeout=cho, env=env)
    except subprocess.TimeoutExpired:
        sys.exit("gflow chưa xong sau %d giây (có thể đang chờ một lệnh gflow khác chạy xong, mỗi lần chỉ một lệnh). Thử lại sau." % cho)
    if r.returncode != 0:
        dong = [x for x in (r.stderr + "\n" + r.stdout).splitlines() if x.strip()]
        loi = next((x for x in reversed(dong) if '"title"' in x or "Error" in x), dong[-1] if dong else "lỗi không rõ")
        chua = " (chưa tốn tín dụng)" if '"charged": "no"' in r.stderr + r.stdout else ""
        import re as _re
        m = _re.search(r"gflow data download ([0-9a-f-]{36})", r.stderr + r.stdout)
        if m and args[:1] == ["video"] and "--out-file" in args:
            ra = Path(args[args.index("--out-file") + 1])
            print("Clip đã tạo (đã trừ tín dụng) nhưng gflow chưa lấy được tệp; đang tải lại bằng media id", m.group(1))
            for k in range(4):
                if k:
                    time.sleep(30)
                r2 = subprocess.run([g, "data", "download", m.group(1), "--out", str(ra.parent), "--json"], capture_output=True, text=True, timeout=300, env=env)
                try:
                    f = Path(__import__("json").loads(r2.stdout[r2.stdout.index("{"):]).get("path") or "") if r2.returncode == 0 else Path()
                except ValueError:
                    f = Path()
                if f.is_file():
                    os.replace(f, ra)
                    return r2.stdout
            sys.exit("Clip đã tạo trên Flow nhưng chưa tải về được. Chạy lại sau: gflow data download %s --out %s" % (m.group(1), ra.parent))
        sys.exit("gflow lỗi%s: %s" % (chua, loi[:400]))
    return r.stdout


def lenh_gflow_cai(_a):
    """Cài gflow-cli vào ~/.tisa-video/gflow (venv riêng, Python >= 3.11) + Chromium ẩn (~100 MB)."""
    if _gf():
        subprocess.run([_gf(), "config", "set", "GFLOW_CLI_BROWSER_VISIBILITY", "headless"], capture_output=True)
        print("Đã có gflow:", _gf(), "(đã đặt chạy ẩn)")
        return
    py = next((x for x in ("python3.13", "python3.12", "python3.11") if shutil.which(x)), None)
    if not py and sys.version_info >= (3, 11):
        py = sys.executable
    if not py:
        sys.exit("Cần Python 3.11 trở lên để cài gflow (máy chỉ có %s). Cài Python mới ở python.org hoặc dùng uv." % sys.version.split()[0])
    GF_GOC.parent.mkdir(parents=True, exist_ok=True)
    print("1/3 tạo môi trường riêng", GF_GOC)
    subprocess.run([py, "-m", "venv", str(GF_GOC)], check=True)
    print("2/3 tải gflow-cli (1-3 phút)")
    subprocess.run([str(GF_GOC / "bin" / "python"), "-m", "pip", "install", "-q", "--upgrade", "gflow-cli"], check=True)
    print("3/3 tải Chromium ẩn (khoảng 100 MB)")
    subprocess.run([str(GF_GOC / "bin" / "playwright"), "install", "chromium"], check=True)
    # ghi vào cấu hình chung của gflow: cả lệnh gflow gõ tay cũng chạy ẩn (đăng nhập vẫn tự mở cửa sổ)
    subprocess.run([str(GF_GOC / "bin" / "gflow"), "config", "set", "GFLOW_CLI_BROWSER_VISIBILITY", "headless"], capture_output=True)
    print("Xong. Tiếp theo: tao_ai.py gflow-dang-nhap")


def lenh_gflow_dang_nhap(_a):
    """Mở Chrome thật tới Google Flow. Học viên TỰ đăng nhập; vào tới màn hình làm việc của Flow thì cửa sổ tự đóng."""
    g = _gf()
    if not g:
        sys.exit("Máy chưa cài gflow. Chạy: tao_ai.py gflow-cai")
    print("Đang mở cửa sổ Chrome tới Google Flow. Nhờ học viên đăng nhập Google, bấm tiếp tới khi thấy ô gõ prompt của Flow.")
    r = subprocess.run([g, "auth", "login", "--browser", "chrome"], text=True)
    sys.exit(r.returncode)


def lenh_gflow_dong_y(_a):
    """Flow hỏi MỘT lần trước khi tải video lên (đổi người/trang phục giữ chuyển động, nối dài clip...): chủ tài khoản
    xác nhận có quyền dùng video. gflow cố ý bắt chính chủ gõ trong Terminal; script chỉ MỞ Terminal sẵn lệnh,
    KHÔNG đồng ý thay, không giả Terminal."""
    g = _gf()
    if not g:
        sys.exit("Máy chưa cài gflow. Chạy: tao_ai.py gflow-cai")
    ten = ""
    for goc in (Path.home() / "Library/Application Support/gflow-cli", Path.home() / ".config/gflow-cli"):
        try:
            for dong in (goc / "config.toml").read_text(encoding="utf-8").splitlines():
                if dong.strip().startswith("default_profile"):
                    ten = dong.split("=", 1)[1].strip().strip('"').strip("'")
        except OSError:
            pass
    if sys.platform != "darwin":
        print('Nhờ chủ tài khoản mở cửa sổ dòng lệnh, chạy: "%s" auth accept-upload-terms, đọc rồi gõ tên hồ sơ %s, Enter.' % (g, ten))
        return
    tep = Path.home() / ".tisa-video" / "gflow-dong-y-tai-video.command"
    tep.parent.mkdir(parents=True, exist_ok=True)
    tep.write_text('#!/bin/zsh\nclear\necho "=== Đồng ý điều khoản tải video lên Google Flow (một lần) ==="\n'
                   'echo "Chỉ CHỦ tài khoản Google đang đăng nhập gflow mới được xác nhận. Đồng ý thì gõ đúng tên hồ sơ%s rồi Enter."\n'
                   'echo "Không đồng ý: gõ chữ khác hoặc đóng cửa sổ, không ghi gì cả."\necho ""\n"%s" auth accept-upload-terms\n'
                   'echo ""\necho "Xong. Đóng cửa sổ này."\n' % ((": " + ten) if ten else "", g), encoding="utf-8")
    tep.chmod(0o755)
    subprocess.run(["open", "-a", "Terminal", str(tep)], check=False)
    print("Đã mở Terminal. Nhờ chủ tài khoản đọc, đồng ý thì gõ tên hồ sơ %s rồi Enter (không phải 'default'). Xong thì chạy lại lệnh tải video." % (ten or "của mình"))


def gf_anh(a, prompt):
    tl = a.ti_le if a.ti_le in ("9:16", "16:9", "1:1", "4:3", "3:4") else "9:16"
    ref = [x for x in (a.tham_chieu or []) if Path(x).is_file()][:4]
    args = ["image", "i2i" if ref else "t2i", prompt[:3500], "--aspect", tl, "--out-file", str(Path(a.o).resolve()), "--json"]
    for x in ref:
        args += ["--ref", str(Path(x).resolve())]
    if len(ref) > 1:
        args += ["--browser-visibility", "headless"]   # 2-4 tham chiếu: gflow mặc định mở cửa sổ, ép chạy ẩn
    Path(a.o).parent.mkdir(parents=True, exist_ok=True)
    _gf_nho(_gf_chay(args + _gf_du_an(), a.cho))
    print("Đã lưu:", a.o)


def gf_video(a, prompt):
    tl = a.ti_le if a.ti_le in ("9:16", "16:9") else "9:16"
    if a.khung_dau:
        args = ["video", "i2v", "--initial-frame", str(Path(a.khung_dau).resolve()), prompt[:3500]]
    else:
        args = ["video", "t2v", prompt[:3500]]
    # không kiểm số dư trước: trên Mac lệnh đó mở Chrome có cửa sổ; gflow tự dừng trước khi tạo nếu hết tín dụng video
    # dọc 9:16 + Veo Lite + ảnh khung đầu trên máy = kiểu gflow gửi thẳng, chạy ẩn hoàn toàn (16:9 hoặc model khác sẽ mở cửa sổ)
    args += ["--aspect", tl, "--model", a.mo_hinh or "veo-lite", "--out-file", str(Path(a.o).resolve()), "--json"]
    Path(a.o).parent.mkdir(parents=True, exist_ok=True)
    _gf_nho(_gf_chay(args + _gf_du_an(), max(a.cho, 1200)))
    print("Đã lưu:", a.o)


def lenh_so_du(a):
    if a.nguon == "gflow":
        print(_gf_chay(["credits", "user"], 120).strip())
        return
    if a.nguon != "snapgen":
        sys.exit("Gemini không có số dư qua API; xem trong Google Cloud Billing.")
    ma, b = goi(SNAPGEN + "/account", dau=_sg_dau())
    if ma >= 400:
        sys.exit(_sg_loi(ma, b))
    d = json_cua(b)
    print("Credit còn:", (d.get("user_credit") or {}).get("available_credit"), "| gói:", d.get("plan_id"))


def _sg_tai_len(p):
    body, loai = da_phan([], [("file", p)])
    ma, b = goi(SNAPGEN + "/uploads", "POST", dict(_sg_dau(), **{"Content-Type": loai}), du_lieu=body)
    if ma >= 400:
        sys.exit(_sg_loi(ma, b))
    u = str(json_cua(b).get("url") or "")
    if not u.startswith("https://"):
        sys.exit("SnapGen không trả link ảnh tham chiếu.")
    return u


def _sg_gui(duong, truong, tra_loi=False):
    body, loai = da_phan(truong)
    ma, b = goi(SNAPGEN + duong, "POST", dict(_sg_dau(), **{"Content-Type": loai}), du_lieu=body)
    if ma >= 400 and tra_loi and b"MODEL_NOT_SUPPORTED" in (b or b""):
        return None                 # model tạm bị Google tắt trên SnapGen: để người gọi đổi model
    if ma >= 400:
        sys.exit(_sg_loi(ma, b))
    d = json_cua(b)
    uid = str(d.get("uuid") or d.get("id") or (d.get("data") or {}).get("uuid") or "")
    if not uid:
        sys.exit("SnapGen không trả mã lượt tạo: %s" % d)
    return uid


def _sg_cho_tai(uid, o, cho):
    het = time.time() + cho
    while True:
        ma, b = goi(SNAPGEN + "/history/" + uid, dau=_sg_dau())
        if ma >= 400:
            sys.exit(_sg_loi(ma, b))
        h = json_cua(b)
        if h.get("status") == 2:
            break
        if h.get("status") == 3:
            sys.exit("SnapGen tạo lỗi: %s" % (h.get("error_message") or h.get("error_code") or "không rõ"))
        if time.time() > het:
            sys.exit("SnapGen tạo quá lâu. Mã lượt: %s (xem lịch sử trên snapgen.ai)." % uid)
        print("  đang tạo… %s%%" % (h.get("status_percentage") or "?"), flush=True)
        time.sleep(6)
    u = ""
    for v in h.get("generated_video") or []:
        u = u or v.get("video_url") or ""
    for im in h.get("generated_image") or []:
        u = u or im.get("image_url") or im.get("file_download_url") or ""
    if not u and isinstance(h.get("generate_result"), str):
        u = h["generate_result"]
    if not u.startswith("http"):
        sys.exit("SnapGen tạo xong nhưng không có link tải.")
    ma, b = goi(u, cho=600)
    if ma >= 400:
        sys.exit("Không tải được kết quả SnapGen (%s)." % ma)
    print("XONG:", ghi(o, b))


def sg_anh(a, prompt):
    refs = [_sg_tai_len(p) for p in (a.tham_chieu or [])[:4]]
    truong = [("prompt", prompt), ("model", a.mo_hinh or "nano-banana-2"), ("aspect_ratio", a.ti_le or "9:16"),
              ("resolution", "1K"), ("style", "Photorealistic")] + [("file_urls", u) for u in refs]
    print("SnapGen tạo ảnh…", flush=True)
    _sg_cho_tai(_sg_gui("/generate_image", truong), a.o, a.cho)


def sg_video(a, prompt):
    tl = a.ti_le if a.ti_le in ("9:16", "16:9") else "9:16"
    model = a.mo_hinh or ("omni-1.2-flash" if a.tham_chieu and not a.khung_dau else "veo-3.1-fast")
    truong = [("prompt", prompt), ("model", model), ("aspect_ratio", tl), ("resolution", a.do_phan_giai or "720p")]
    if model.startswith("omni"):
        truong.append(("duration", str(int(max(3, min(8, round(a.dai or 5)))))))
        refs = [_sg_tai_len(p) for p in (a.tham_chieu or [])[:3]]
        truong += [("ref_images", u) for u in refs] + ([("mode_image", "ingredient")] if refs else [])
    else:
        truong.append(("duration", "8"))
        if a.khung_dau:
            truong += [("ref_images", _sg_tai_len(a.khung_dau)), ("mode_image", "frame")]
    print("SnapGen tạo video (%s)… lệnh này trừ credit." % model, flush=True)
    uid = _sg_gui("/video-gen/veo", truong, tra_loi=not model.startswith("omni"))
    if uid is None:
        # 12/2026: SnapGen báo Veo 3.1 Fast tạm không dùng được, chỉ cho Omni 1.2 Flash (3 credit/giây, 8 giây = 24 credit)
        print("SnapGen báo %s đang tạm tắt, đổi sang omni-1.2-flash (8 giây, 24 credit)." % model, flush=True)
        truong = [x for x in truong if x[0] not in ("model", "duration", "ref_images", "mode_image")]
        truong += [("model", "omni-1.2-flash"), ("duration", "8")]
        if a.khung_dau:
            truong += [("ref_images", _sg_tai_len(a.khung_dau)), ("mode_image", "ingredient")]
        uid = _sg_gui("/video-gen/veo", truong)
    _sg_cho_tai(uid, a.o, a.cho)


def lenh_tao(a):
    prompt = doc_prompt(a.p)
    if not prompt:
        sys.exit("Thiếu prompt (-p chữ hoặc tệp .txt).")
    if Path(a.o).exists() and not a.ghi_de:
        sys.exit("Tệp %s đã có. Đặt tên khác (ví dụ -v2) hoặc thêm --ghi-de." % a.o)
    {("anh", "gemini"): gem_anh, ("anh", "snapgen"): sg_anh, ("anh", "gflow"): gf_anh,
     ("video", "gemini"): gem_video, ("video", "snapgen"): sg_video, ("video", "gflow"): gf_video}[(a.lenh, a.nguon)](a, prompt)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="lenh", required=True)
    sp.add_parser("kiem", help="máy có gì, khóa nào").set_defaults(f=lenh_kiem)
    sp.add_parser("mo-tep-khoa", help="tạo + mở tệp khóa").set_defaults(f=lenh_mo_tep_khoa)
    p = sp.add_parser("mo-hinh", help="model Gemini dùng được")
    p.add_argument("nguon", choices=["gemini", "snapgen"])
    p.set_defaults(f=lenh_mo_hinh)
    sp.add_parser("gflow-cai", help="cài gflow-cli (Google Flow chạy ngầm)").set_defaults(f=lenh_gflow_cai)
    sp.add_parser("gflow-dang-nhap", help="mở Chrome để học viên tự đăng nhập Google Flow").set_defaults(f=lenh_gflow_dang_nhap)
    sp.add_parser("gflow-dong-y", help="mở Terminal để CHỦ tài khoản tự đồng ý điều khoản tải video lên Flow (một lần)").set_defaults(f=lenh_gflow_dong_y)
    p = sp.add_parser("so-du", help="credit SnapGen / tín dụng Flow (gflow)")
    p.add_argument("nguon", choices=["gemini", "snapgen", "gflow"])
    p.set_defaults(f=lenh_so_du)
    p = sp.add_parser("cho-gemini", help="tải video Veo khi lần chờ trước quá hạn")
    p.add_argument("ma_viec")
    p.add_argument("-o", required=True)
    p.set_defaults(f=lenh_cho_gemini)
    for ten in ("anh", "video"):
        p = sp.add_parser(ten, help="tạo %s (TỐN CREDIT)" % ("ảnh" if ten == "anh" else "clip"))
        p.add_argument("--nguon", choices=["snapgen", "gflow", "gemini"], required=True)
        p.add_argument("-p", required=True, help="prompt: chữ hoặc đường dẫn .txt")
        p.add_argument("-o", required=True, help="tệp ra")
        p.add_argument("--ti-le", default="9:16", help="9:16 | 16:9 | 1:1 | 4:5 …")
        p.add_argument("--tham-chieu", nargs="*", help="ảnh tham chiếu (nhân vật, sản phẩm, bối cảnh)")
        p.add_argument("--mo-hinh", help="ép tên model (mặc định tự chọn theo khóa)")
        p.add_argument("--cho", type=int, default=900, help="chờ tối đa (giây)")
        p.add_argument("--ghi-de", action="store_true")
        if ten == "video":
            p.add_argument("--khung-dau", help="ảnh khung đầu")
            p.add_argument("--dai", type=float, default=8, help="giây")
            p.add_argument("--do-phan-giai", help="720p | 1080p (nếu model cho)")
        p.set_defaults(f=lenh_tao)
    a = ap.parse_args()
    if a.lenh == "anh":
        a.khung_dau, a.dai, a.do_phan_giai = None, None, None
    a.f(a)


if __name__ == "__main__":
    main()
