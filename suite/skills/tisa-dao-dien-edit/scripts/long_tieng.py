#!/usr/bin/env python3
"""Lồng tiếng tiếng Việt: nhân bản giọng người dùng (VieNeu) hoặc chọn giọng mẫu, đọc kịch bản, ra loi.json cho bộ dựng.

  python long_tieng.py cai [--ban turbo|turbo-int8|nano] [--giay-toi-da 50]   # cài VieNeu + tải mô hình (chạy ngầm, gọi lại để xem tiến độ)
  python long_tieng.py danh-sach                                               # các giọng có sẵn (mã, tên, giới, miền, bộ máy)
  python long_tieng.py mau-giong --vao VIDEO --du-an DU_AN [--tu 3 --den 13]   # cắt 6-12 s giọng sạch nhất -> long-tieng/giong-goc.wav
  python long_tieng.py nghe-thu --du-an DU_AN --cau "Câu mẫu" [--giong my-duyen,thai-son | --tat-ca] [--nhan-ban]
        # -> long-tieng/nghe-thu/01-....wav + long-tieng/nghe-thu.mp3 (đọc "Giọng số một…" trước mỗi giọng)
  python long_tieng.py doc --du-an DU_AN --kich-ban kb.txt --giong my-duyen|nhan-ban [--toc 1.1] [--cam-xuc]
        [--video-nen VIDEO] [--doc-la "TISA BOT=Ti sa bót"] [--giay-toi-da 50]
        # -> long-tieng/giong-doc.wav + loi.json (bản cũ cất ở long-tieng/loi-goc.json) [+ nguon/long-tieng.mp4]
  Máy đám mây giới hạn thời gian: thêm --giay-toi-da 50, chạy lại ĐÚNG lệnh đến khi in "XONG". Câu đã đọc được giữ lại.

Bộ máy (in rõ đang dùng bộ nào):
  vieneu  VieNeu-TTS v3 Turbo (pnnbao97/VieNeu-TTS, Apache-2.0, dùng thương mại được). Chạy CPU bằng ONNX, không cần GPU.
          25 giọng dựng sẵn + nhân bản giọng từ 3-15 s ghi âm (giong-goc.wav), không cần lời mẫu.
          Cần Python >= 3.10. Máy Mac (venv bộ dựng là 3.9) -> cài venv riêng ~/.tisa-dao-dien/vieneu-venv.
          Gói cài tối giản (bỏ gradio): vieneu --no-deps + sea-g2p onnxruntime soundfile soxr kaldi-native-fbank
          huggingface_hub PyYAML numpy "tokenizers<1" (tokenizers 1.0 đổi API, VieNeu 3.8.7 lỗi 'Tokenizer' has no 'encode').
  edge    edge-tts: dịch vụ đọc của Microsoft (cần mạng, miễn phí, không khoá). KHÔNG nhân bản được giọng.
          Chỉ 2 giọng Việt: Hoài My (nữ), Nam Minh (nam). Dịch vụ đôi khi từ chối kết nối -> tự thử lại 3 lần.
  mac     Giọng "Linh" có sẵn của macOS (lệnh say). Chỉ chạy trên Mac, không cần mạng, chất lượng thấp nhất.
  Đã loại (giấy phép KHÔNG thương mại): F5-TTS Việt, viXTTS, OmniVoice. Chatterbox: không có tiếng Việt.

Đo thật 19/12/2026 trên Mac M4 Pro (CPU, ONNX):
  - Cài gói tối giản: 8 s (pip), venv 251 MB. Mô hình turbo fp32: backbone 475 MB + codec 91 MB + khử ồn 43 MB
    + mã hoá giọng 28 MB = ~640 MB. Bản int8: ~330 MB. Bản nano: ~280 MB (24 kHz, 11 giọng, yếu hơn).
  - Nạp mô hình 1,4 s (đủ mô hình, chạy ngoại tuyến) đến 5-7 s. Đọc 1 câu ~7 s âm thanh: fp32 0,9-1,2 s (kể cả 1 luồng);
    int8 0,7-1,1 s; nano 0,5 s. Câu đầu của giọng nhân bản thêm ~1,8 s (mã hoá giọng mẫu, có nhớ đệm).
  - nghe-thu 9 giọng (nhân bản + 8 mẫu, kèm đọc số): 18,6 s cả lệnh. doc 4 câu nhân bản + --video-nen: 9 s.
  - Kiểm bằng whisper small: cả 9 giọng đọc đúng câu mẫu. Độ giống giọng (mã hoá giọng VieNeu, cosine với giọng gốc):
    nhân bản 0,87; 8 giọng mẫu 0,22-0,50. Mốc chữ ước lượng lệch trung bình 0,12 s so với whisper.
  - edge-tts 19/12: dịch vụ ngắt ngẫu nhiên khoảng 1/3 lần gọi, mỗi lần hỏng mất ~10 s; đã tự thử lại 5 lần.
Hộp chạy mã ChatGPT (Linux x86, CPU yếu hơn, mỗi lượt vài phút): ước chậm hơn Mac 3-6 lần.
  - Lượt 1: `cai` (chạy ngầm, tải ~640 MB; gọi lại `cai` đến khi "SẴN SÀNG"). Nếu mạng chậm: `cai --ban turbo-int8`.
  - Lượt sau: nghe-thu 8 giọng ~1-2 phút; đọc kịch bản 60 s ~2-5 phút -> dùng --giay-toi-da 50, 2-6 lượt.
  - Không tải được Hugging Face / pip -> dùng edge (nếu mạng cho phép) hoặc làm lồng tiếng trên máy Mac có TISA BOT.

Mốc từng chữ trong loi.json là ước lượng: cắt câu theo khoảng lặng thật trong tiếng đọc (ở dấu phẩy), trong mỗi cụm
chia theo độ dài chữ. Cần chính xác hơn: python boc_loi.py --vao DU_AN/long-tieng/giong-doc.wav --ra DU_AN/loi.json --cach whisper.
Luật: chỉ nhân bản giọng của chính người dùng hoặc người đã đồng ý. Không đổi nội dung kịch bản đã duyệt. Không hứa giống 100%.
"""
import argparse, glob, hashlib, json, os, re, shutil, subprocess, sys, time, unicodedata

DAY = os.path.abspath(__file__)
NHA = os.path.join(os.path.expanduser("~"), ".tisa-dao-dien")
VENV = os.environ.get("TISA_VIENEU_VENV") or os.path.join(NHA, "vieneu-venv")
NHAT_KY_CAI = os.path.join(NHA, "vieneu-cai.log")
TRANG_THAI_CAI = os.path.join(NHA, "vieneu-cai.json")
GOI_VIENEU = ["sea-g2p>=0.9.1", "onnxruntime>=1.20.0", "numpy", "soundfile", "soxr", "kaldi-native-fbank>=1.20",
              "tokenizers>=0.20,<1", "huggingface_hub", "PyYAML"]
BAN_VIENEU = "3.8.7"   # bản đã kiểm thử; không cài được thì lấy bản mới nhất
REPO_TURBO, REPO_NANO, REPO_CODEC = "pnnbao-ump/VieNeu-TTS-v3-Turbo", "pnnbao-ump/VieNeu-TTS-v3-Nano", "OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX"
# tệp "chốt" để biết mô hình đã tải đủ (thư mục con trong repo, tên tệp)
TEP_CHOT = {"turbo": [(REPO_TURBO, "onnx_update/vieneu_backbone_shared.data"), (REPO_CODEC, "moss_audio_tokenizer_decode_shared.data")],
            "turbo-int8": [(REPO_TURBO, "onnx_int8/vieneu_backbone_shared.data"), (REPO_CODEC, "moss_audio_tokenizer_decode_shared.data")],
            "nano": [(REPO_NANO, "vector_estimator.onnx")]}
TEP_NHAN_BAN = [(REPO_TURBO, "speaker_encoder.onnx"), (REPO_TURBO, "denoiser.onnx")]

# Giọng dựng sẵn VieNeu-TTS v3 Turbo: (tên, giới, miền, phong cách). Mã = tên không dấu, nối gạch.
VIENEU = [
    ("Mỹ Duyên", "nữ", "Nam", "đọc truyện"), ("Thục Đoan", "nữ", "Nam", "kể chuyện"), ("Thùy Dung", "nữ", "Nam", "tin tức"),
    ("Kim Thanh", "nữ", "Nam", "đọc truyện"), ("Thái Sơn", "nam", "Nam", "kể chuyện"), ("Minh Triết", "nam", "Nam", "tin tức"),
    ("Đức Trí", "nam", "Nam", "đọc truyện"), ("Adam", "nam", "Nam", "tự nhiên"),
    ("Ngọc Trân", "nữ", "Trung", "tự nhiên"), ("Quang Sơn", "nam", "Trung", "tự nhiên"),
    ("Trúc Ly", "nữ", "Bắc", "tự nhiên"), ("Ngọc Huyền", "nữ", "Bắc", "tự nhiên"), ("Mai Anh", "nữ", "Bắc", "tin tức"),
    ("Ngọc Linh", "nữ", "Bắc", "kể chuyện"), ("Đoan Trang", "nữ", "Bắc", "tự nhiên"), ("Quỳnh Anh", "nữ", "Bắc", "đọc truyện"),
    ("Hải Đăng", "nam", "Bắc", "tự nhiên"), ("Adam bựa", "nam", "Bắc", "tự nhiên"), ("Thiện Minh", "nam", "Bắc", "kể chuyện"),
    ("Thiền Tâm Đức", "nam", "Bắc", "kể chuyện"), ("Minh Đức", "nam", "Bắc", "tin tức"), ("Phạm Tuyên", "nam", "Bắc", "tự nhiên"),
    ("Xuân Vĩnh", "nam", "Bắc", "tự nhiên"), ("Thanh Bình", "nam", "Bắc", "kể chuyện"), ("Quốc Tuấn", "nam", "Bắc", "tự nhiên"),
]
EDGE = {"edge-hoai-my": ("vi-VN-HoaiMyNeural", "Hoài My", "nữ", "Bắc"), "edge-nam-minh": ("vi-VN-NamMinhNeural", "Nam Minh", "nam", "Bắc")}
MAC = {"mac-linh": ("Linh", "Linh (macOS)", "nữ", "Bắc")}
NGHE_THU_MAC_DINH = ["my-duyen", "thuc-doan", "thuy-dung", "kim-thanh", "thai-son", "minh-triet", "truc-ly", "hai-dang"]
SO = "không một hai ba bốn năm sáu bảy tám chín mười".split()
THE_CAM_XUC = re.compile(r"\[(?:cười|thở dài|hắng giọng|chuckle|sigh|clear throat|tho dai)\]", re.I)


def khong_dau(s):
    s = unicodedata.normalize("NFD", s.replace("đ", "d").replace("Đ", "D"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def ma_giong(ten):
    return re.sub(r"[^a-z0-9]+", "-", khong_dau(ten).lower()).strip("-")


VIENEU_MA = {ma_giong(t): (t, g, m, p) for t, g, m, p in VIENEU}


def doc_so(n):
    if n <= 10: return SO[n]
    chuc, dv = divmod(n, 10)
    a = "mười" if chuc == 1 else SO[chuc] + " mươi"
    return a + ("" if dv == 0 else " " + ("mốt" if dv == 1 and chuc > 1 else "lăm" if dv == 5 else SO[dv]))


# ======================================================================
# PHẦN CHẠY TRONG PYTHON CỦA VIENEU (không nạp chung.py / Pillow)
# ======================================================================
def _may_vieneu(tep_viec):
    """Nạp VieNeu 1 lần, đọc lần lượt các việc; dừng khi gần hết giờ. In từng dòng '@@ {json}'."""
    import logging
    logging.disable(logging.WARNING)
    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    v = json.load(open(tep_viec, encoding="utf-8"))
    han = v.get("han") or 0
    ban = v.get("ban", "turbo")
    t0 = time.time()
    from vieneu import Vieneu
    kw = {"threads": int(v.get("threads") or 0)}
    if ban == "nano":
        tts = Vieneu(mode="v3nano", **kw)
    else:
        tts = Vieneu(mode="v3turbo", backend="onnx", precision="int8" if ban == "turbo-int8" else "fp32", **kw)
    print("@@ " + json.dumps({"nap": round(time.time() - t0, 1), "sr": tts.sample_rate}), flush=True)
    uoc = 4.0
    for j in v["viec"]:
        if os.path.exists(j["ra"]) and os.path.getsize(j["ra"]) > 1000:
            continue
        if han and time.time() + uoc > han:
            print("@@ " + json.dumps({"het_gio": True}), flush=True); return
        t = time.time()
        kw = dict(temperature=float(j.get("nhiet", 0.8)))
        if j.get("mau"):
            wav = tts.infer(j["doc"], ref_audio=j["mau"], **kw)
        else:
            wav = tts.infer(j["doc"], voice=j["giong"], **kw)
        tam = j["ra"] + ".tam.wav"
        tts.save(wav, tam); os.replace(tam, j["ra"])
        dt = time.time() - t; uoc = max(uoc * 0.5, dt * 1.3)
        print("@@ " + json.dumps({"xong": j["ra"], "giay": round(dt, 2), "dai": round(len(wav) / tts.sample_rate, 2)}), flush=True)


def _tai_mo_hinh(ban, nhan_ban=True):
    """Tải mô hình về bộ nhớ đệm Hugging Face (tải tiếp được nếu bị ngắt)."""
    from huggingface_hub import hf_hub_download
    import logging
    logging.disable(logging.WARNING)
    from vieneu import Vieneu
    if ban == "nano":
        Vieneu(mode="v3nano")
    else:
        Vieneu(mode="v3turbo", backend="onnx", precision="int8" if ban == "turbo-int8" else "fp32")
        if nhan_ban:
            for repo, f in TEP_NHAN_BAN:
                hf_hub_download(repo, f)
    print("TẢI XONG", ban)


if __name__ == "__main__" and sys.argv[1:2] == ["_may"]:
    _may_vieneu(sys.argv[2]); sys.exit(0)
if __name__ == "__main__" and sys.argv[1:2] == ["_tai"]:
    _tai_mo_hinh(sys.argv[2]); sys.exit(0)

# ======================================================================
import numpy as np  # noqa: E402

sys.path.insert(0, os.path.dirname(DAY))
from chung import SR, chay, do_loudness, doc_am, doc_json, ffmpeg, ghi_json, ghi_wav, tham_so_video, thong_tin  # noqa: E402


# ---------------- tìm / cài VieNeu ----------------
def _phien_ban(py):
    try:
        r = subprocess.run([py, "-c", "import sys;print(sys.version_info[0]*100+sys.version_info[1])"], capture_output=True, text=True, timeout=20)
        return int(r.stdout.strip() or 0)
    except Exception:
        return 0


def _co_vieneu(py):
    if not py or not os.path.exists(py):
        return False
    r = subprocess.run([py, "-I", "-c", "import vieneu, tokenizers, onnxruntime; assert int(tokenizers.__version__.split('.')[0]) < 1"],
                       capture_output=True, text=True, timeout=120)
    return r.returncode == 0


def _py_venv(d):
    return os.path.join(d, "Scripts", "python.exe") if os.name == "nt" else os.path.join(d, "bin", "python")


_PY = []
def py_vieneu():
    """Python có VieNeu chạy được, hoặc None. Thứ tự: VIENEU_PYTHON, venv riêng, python đang chạy."""
    if _PY:
        return _PY[0]
    ung = [os.environ.get("VIENEU_PYTHON"), _py_venv(VENV)]
    try:
        ung.append(json.load(open(TRANG_THAI_CAI)).get("python"))
    except Exception:
        pass
    if sys.version_info >= (3, 10):
        ung.append(sys.executable)
    for p in ung:
        if p and _co_vieneu(p):
            _PY.append(p); return p
    _PY.append(None)
    return None


def _hf_hub():
    if os.environ.get("HF_HUB_CACHE"):
        return os.environ["HF_HUB_CACHE"]
    return os.path.join(os.environ.get("HF_HOME") or os.path.join(os.path.expanduser("~"), ".cache", "huggingface"), "hub")


def co_mo_hinh(ban, nhan_ban=False):
    for repo, f in TEP_CHOT[ban] + (TEP_NHAN_BAN if nhan_ban and ban != "nano" else []):
        g = glob.glob(os.path.join(_hf_hub(), "models--" + repo.replace("/", "--"), "snapshots", "*", f))
        if not any(os.path.getsize(x) > 0 for x in g):
            return False
    return True


def _tim_python_moi():
    """Một python >= 3.10 trên máy (để tạo venv cho VieNeu)."""
    ung = [sys.executable] + [shutil.which(f"python3.{n}") for n in (13, 12, 11, 10)] + \
          [os.path.expanduser(f"~/.local/bin/python3.{n}") for n in (13, 12, 11, 10)] + \
          ["/opt/homebrew/bin/python3", "/usr/local/bin/python3", shutil.which("python3")]
    for p in ung:
        if p and os.path.exists(p) and _phien_ban(p) >= 310:
            return p
    return None


def _uv():
    for p in (shutil.which("uv"), os.path.expanduser("~/.local/bin/uv"), os.path.expanduser("~/.cargo/bin/uv")):
        if p and os.path.exists(p):
            return p
    return None


def _ghi_nk(*a):
    with open(NHAT_KY_CAI, "a", encoding="utf-8") as f:
        f.write(time.strftime("%H:%M:%S ") + " ".join(map(str, a)) + "\n")


def _chay_nk(cmd, timeout=1800):
    _ghi_nk("$", " ".join(map(str, cmd))[:300])
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0:
        _ghi_nk("LỖI:", (r.stderr or r.stdout)[-800:])
    return r.returncode == 0


def _pip_vao(py, goi, uv=None, them=()):
    if uv and _chay_nk([uv, "pip", "install", "-q", "--python", py, *them, *goi]):
        return True
    for t in ([], ["--user"], ["--break-system-packages"]):
        if _chay_nk([py, "-m", "pip", "install", "-q", "--disable-pip-version-check", *t, *them, *goi]):
            return True
    return False


def _cai_nen(ban):
    """Chạy ngầm: tạo venv (Python >= 3.10), cài VieNeu tối giản, tải mô hình. Ghi trạng thái vào vieneu-cai.json."""
    os.makedirs(NHA, exist_ok=True)
    tt = {"pid": os.getpid(), "bat_dau": time.time(), "ban": ban, "buoc": "tìm python", "xong": False}
    ghi = lambda **k: (tt.update(k), json.dump(tt, open(TRANG_THAI_CAI, "w"), ensure_ascii=False))  # noqa: E731
    ghi()
    try:
        py = py_vieneu()
        if not py:
            uv = _uv(); goc = _tim_python_moi(); vpy = _py_venv(VENV)
            ghi(buoc="tạo venv " + VENV)
            if not os.path.exists(vpy):
                ok = bool(goc) and _chay_nk([goc, "-m", "venv", VENV])
                if not ok and uv:
                    shutil.rmtree(VENV, ignore_errors=True)
                    ok = _chay_nk([uv, "venv", "-q", "-p", goc or "3.12", VENV])   # uv tự tải Python nếu máy chưa có
                if not ok:
                    shutil.rmtree(VENV, ignore_errors=True)
            if os.path.exists(vpy):
                py = vpy
            elif goc:
                py = goc   # không tạo được venv (thiếu ensurepip): cài thẳng vào python >= 3.10
            else:
                raise RuntimeError("Không có Python >= 3.10 và không có uv. Cài Python 3.12 rồi chạy lại.")
            ghi(buoc="cài gói VieNeu (tối giản, ~250 MB)", python=py)
            if not _pip_vao(py, GOI_VIENEU, uv):
                raise RuntimeError("pip không cài được gói phụ thuộc (xem " + NHAT_KY_CAI + ")")
            if not (_pip_vao(py, [f"vieneu=={BAN_VIENEU}"], uv, ["--no-deps"]) or _pip_vao(py, ["vieneu"], uv, ["--no-deps"])):
                raise RuntimeError("pip không cài được vieneu (xem " + NHAT_KY_CAI + ")")
            _PY.clear()
            if not _co_vieneu(py):
                raise RuntimeError("Đã cài nhưng 'import vieneu' lỗi (xem " + NHAT_KY_CAI + ")")
        ghi(buoc=f"tải mô hình {ban} (~{ {'turbo': 640, 'turbo-int8': 330, 'nano': 280}[ban] } MB)", python=py)
        if not _chay_nk([py, "-I", DAY, "_tai", ban], timeout=3600):
            raise RuntimeError("Tải mô hình lỗi (mạng tới huggingface.co?). Xem " + NHAT_KY_CAI)
        ghi(buoc="xong", xong=True, python=py, ket_thuc=time.time())
    except Exception as e:
        _ghi_nk("DỪNG:", e)
        ghi(buoc="lỗi", loi=str(e))


def _dang_chay(pid):
    try:
        os.kill(pid, 0); return True
    except Exception:
        return False


def cai(ban="turbo", giay_toi_da=50, im=False):
    """Bảo đảm VieNeu sẵn sàng. Cài chạy NGẦM (không chết khi hết lượt), lệnh này chỉ chờ tối đa giay_toi_da.
    Trả True nếu sẵn sàng."""
    if py_vieneu() and co_mo_hinh(ban, nhan_ban=ban != "nano"):
        im or print(f"SẴN SÀNG: VieNeu ({ban}) — python {py_vieneu()}")
        return True
    os.makedirs(NHA, exist_ok=True)
    tt = {}
    try:
        tt = json.load(open(TRANG_THAI_CAI))
    except Exception:
        pass
    if not (tt.get("pid") and _dang_chay(tt["pid"]) and not tt.get("xong") and tt.get("buoc") != "lỗi"):
        if tt.get("buoc") == "lỗi":
            print("Lần cài trước lỗi:", tt.get("loi"), "-> thử lại.")
        p = subprocess.Popen([sys.executable, "-I", DAY, "_cai_nen", ban], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                             stdin=subprocess.DEVNULL, start_new_session=True)
        print(f"Bắt đầu cài VieNeu chạy ngầm (pid {p.pid}). Nhật ký: {NHAT_KY_CAI}")
        time.sleep(1.5)
    t0 = time.time(); cuoi = ""
    while time.time() - t0 < max(1, giay_toi_da):
        try:
            tt = json.load(open(TRANG_THAI_CAI))
        except Exception:
            tt = {}
        if tt.get("buoc") != cuoi:
            cuoi = tt.get("buoc", ""); print("  …", cuoi)
        if tt.get("xong"):
            _PY.clear()
            if py_vieneu() and co_mo_hinh(ban, nhan_ban=ban != "nano"):
                print(f"SẴN SÀNG: VieNeu ({ban}) sau {time.time() - tt.get('bat_dau', t0):.0f} s — python {py_vieneu()}")
                return True
        if tt.get("buoc") == "lỗi":
            print("LỖI CÀI VIENEU:", tt.get("loi")); return False
        time.sleep(2)
    print(f"CHƯA XONG: VieNeu đang cài ngầm ({cuoi}). Chạy lại `cai` sau 1 phút để xem tiếp.")
    return False


# ---------------- các bộ máy đọc ----------------
def chay_vieneu(viec, ban, han, threads=0):
    """viec: [{"doc","giong"|"mau","ra","nhiet"}]. Trả số việc xong (tính cả việc có sẵn)."""
    py = py_vieneu()
    if not py:
        raise RuntimeError("chưa cài VieNeu")
    can = [j for j in viec if not (os.path.exists(j["ra"]) and os.path.getsize(j["ra"]) > 1000)]
    if can:
        tep = os.path.join(os.path.dirname(can[0]["ra"]), "_viec-vieneu.json")
        json.dump({"ban": ban, "han": han, "threads": threads or int(os.environ.get("VIENEU_THREADS", 0) or 0), "viec": can},
                  open(tep, "w", encoding="utf-8"), ensure_ascii=False)
        cmd = [py, "-I", DAY, "_may", tep]
        tep_loi = tep + ".loi.txt"; fl = open(tep_loi, "w")
        moi = dict(os.environ)
        if co_mo_hinh(ban, nhan_ban=any(j.get("mau") for j in can)):
            moi["HF_HUB_OFFLINE"] = "1"   # đủ mô hình: không hỏi mạng lúc nạp (mạng chậm làm nạp lâu thêm 20-30 s)
        p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=fl, text=True, env=moi)
        try:
            for dong in p.stdout:
                if not dong.startswith("@@ "):
                    continue
                d = json.loads(dong[3:])
                if "nap" in d:
                    print(f"  VieNeu {ban}: nạp mô hình {d['nap']} s")
                elif "xong" in d:
                    print(f"  ✓ {os.path.basename(d['xong'])}: {d['dai']} s tiếng, đọc mất {d['giay']} s")
                elif d.get("het_gio"):
                    print("  (gần hết giờ, dừng lượt này)")
                if han and time.time() > han + 25:
                    p.kill(); break
            p.wait(timeout=max(5, (han - time.time() + 30) if han else 3600))
        except subprocess.TimeoutExpired:
            p.kill()
        fl.close(); loi_cuoi = open(tep_loi, encoding="utf-8", errors="replace").read()[-1500:]; os.remove(tep_loi)
        if p.returncode not in (0, None, -9) and loi_cuoi:
            print("  ! VieNeu báo lỗi:\n" + loi_cuoi)
            if "Voice '" in loi_cuoi and "not found" in loi_cuoi:
                raise RuntimeError("giọng không có trong bản " + ban)
        try:
            os.remove(tep)
        except Exception:
            pass
    return sum(1 for j in viec if os.path.exists(j["ra"]) and os.path.getsize(j["ra"]) > 1000)


def _cai_edge():
    """Có edge-tts chưa; chưa thì pip cài vào python đang chạy (gói nhỏ)."""
    import importlib, site
    def co():
        try:
            importlib.import_module("edge_tts"); return True
        except ImportError:
            return False
    if co():
        return True
    for t in ([], ["--user"], ["--break-system-packages"]):
        r = subprocess.run([sys.executable, "-m", "pip", "install", "-q", "--disable-pip-version-check", *t, "edge-tts"], capture_output=True)
        if r.returncode == 0:
            importlib.invalidate_caches()
            try:
                sys.path.append(site.getusersitepackages())
            except Exception:
                pass
            if co():
                return True
    return False


def doc_edge(text, ma, ra):
    if not _cai_edge():
        raise RuntimeError("không cài được edge-tts")
    import asyncio, importlib
    edge_tts = importlib.import_module("edge_tts")
    tam = ra + ".mp3"; loi = None
    for lan in range(5):   # dịch vụ hay ngắt ngẫu nhiên (đo 19/12: ~1/3 lần gọi), thử lại
        try:
            asyncio.run(edge_tts.Communicate(text, EDGE[ma][0]).save(tam))
            if os.path.exists(tam) and os.path.getsize(tam) > 500:
                break
        except Exception as e:
            loi = str(e).split(" (")[0][:160]
        time.sleep(1 + lan)
    else:
        raise RuntimeError(f"edge-tts không trả tiếng ({loi})")
    chay([ffmpeg(), "-v", "error", "-y", "-i", tam, "-ac", "1", "-ar", str(SR), ra]); os.remove(tam)


def doc_mac(text, ma, ra):
    if sys.platform != "darwin" or not shutil.which("say"):
        raise RuntimeError("giọng macOS chỉ có trên máy Mac")
    tam = ra + ".aiff"
    chay(["say", "-v", MAC[ma][0], "-o", tam, text])
    chay([ffmpeg(), "-v", "error", "-y", "-i", tam, "-ac", "1", "-ar", str(SR), ra]); os.remove(tam)


def bo_may_cua(ma):
    if ma in EDGE: return "edge"
    if ma in MAC: return "mac"
    return "vieneu"   # giọng VieNeu hoặc nhan-ban


def ten_giong(ma):
    if ma == "nhan-ban": return "Giọng của bạn (nhân bản)"
    if ma in VIENEU_MA: return VIENEU_MA[ma][0]
    if ma in EDGE: return EDGE[ma][1] + " (Microsoft)"
    if ma in MAC: return MAC[ma][1]
    return ma


def chuan_ma(x):
    x = x.strip()
    if x in ("nhan-ban", "nhân bản", "goc", "gốc"): return "nhan-ban"
    m = ma_giong(x)
    for bang in (VIENEU_MA, EDGE, MAC):
        if m in bang: return m
    for k, (_, ten, *_r) in {**EDGE, **MAC}.items():
        if ma_giong(ten) == m or m in k: return k
    raise SystemExit(f"Không có giọng '{x}'. Xem: python long_tieng.py danh-sach")


def doc_nhieu(viec, han, ban, nhan_ban_ok=True):
    """Chạy các việc theo bộ máy của từng giọng. viec có thêm khoá "ma". Trả danh sách lỗi (ma -> lỗi)."""
    loi = {}
    vn = [j for j in viec if bo_may_cua(j["ma"]) == "vieneu"]
    if vn:
        try:
            for j in vn:
                if j["ma"] != "nhan-ban":
                    j["giong"] = VIENEU_MA[j["ma"]][0] if j["ma"] in VIENEU_MA else j["ma"]
            chay_vieneu(vn, ban, han)
        except Exception as e:
            for j in vn: loi[j["ma"]] = str(e)
    for j in viec:
        bm = bo_may_cua(j["ma"])
        if bm == "vieneu" or (os.path.exists(j["ra"]) and os.path.getsize(j["ra"]) > 1000):
            continue
        if han and time.time() + 6 > han:
            break
        try:
            (doc_edge if bm == "edge" else doc_mac)(THE_CAM_XUC.sub("", j["doc"]).strip(), j["ma"], j["ra"])
            print(f"  ✓ {os.path.basename(j['ra'])} ({bm})")
        except Exception as e:
            loi[j["ma"]] = str(e); print(f"  ✗ {ten_giong(j['ma'])}: {e}")
    return loi


# ---------------- âm thanh ----------------
def db_khung(a, sr, buoc=0.01):
    n = int(sr * buoc); m = len(a) // n
    if m == 0: return np.array([-100.0])
    x = a[:m * n].reshape(m, n)
    return 20 * np.log10(np.sqrt((x ** 2).mean(1)) + 1e-9)


def cat_lang(a, sr, le=0.04):
    """Bỏ lặng đầu/cuối (ngưỡng theo đỉnh), chừa le giây."""
    if len(a) == 0: return a
    d = db_khung(a, sr); nguong = max(-50.0, d.max() - 38)
    on = np.where(d > nguong)[0]
    if len(on) == 0: return a
    b = max(0, int((on[0] * 0.01 - le) * sr)); e = min(len(a), int(((on[-1] + 1) * 0.01 + le) * sr))
    x = a[b:e].copy(); f = min(len(x) // 4, int(0.008 * sr))
    if f > 1:
        x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x


def cac_quang_lang(a, sr, toi_thieu=0.12):
    """Các khoảng lặng bên trong (giây) [(a, b), ...]."""
    d = db_khung(a, sr); nguong = max(-52.0, d.max() - 32)
    lang = d < nguong; kq = []; i = 0
    while i < len(lang):
        if lang[i]:
            j = i
            while j < len(lang) and lang[j]: j += 1
            if (j - i) * 0.01 >= toi_thieu and i > 0 and j < len(lang): kq.append((i * 0.01, j * 0.01))
            i = j
        else:
            i += 1
    return kq


def chia_chu(tu, a, b):
    if not tu: return []
    w = np.array([len(re.sub(r"[^\w]", "", x)) + 2 for x in tu], float); w = w / w.sum() * (b - a)
    kq, t = [], a
    for x, d in zip(tu, w):
        kq.append([t, t + d, x]); t += d
    return kq


def moc_chu(cau, a, sr):
    """Mốc từng chữ trong 1 câu đã cắt lặng: chặt cụm ở dấu phẩy theo khoảng lặng thật gần nhất, trong cụm chia theo độ dài."""
    tu = cau.split(); D = len(a) / sr
    if not tu: return []
    ranh = [i for i, x in enumerate(tu[:-1]) if x[-1:] in ",;:—-…"]
    lang = cac_quang_lang(a, sr)
    w = np.array([len(re.sub(r"[^\w]", "", x)) + 2 for x in tu], float); cum = np.cumsum(w) / w.sum() * D
    cat, dung, sau = [], set(), 0.0
    for i in ranh:
        du_kien = cum[i]
        hop = [(abs((x + y) / 2 - du_kien), k) for k, (x, y) in enumerate(lang) if k not in dung and x > sau]
        if hop:
            dl, k = min(hop)
            if dl < max(0.6, 0.2 * D):
                dung.add(k); cat.append((i, lang[k])); sau = lang[k][1]
    kq, bd, t = [], 0, 0.0
    for i, (x, y) in cat:
        kq += chia_chu(tu[bd:i + 1], t, x); bd, t = i + 1, y
    kq += chia_chu(tu[bd:], t, D)
    return kq


def chuan_am(vao, ra, toc=1.0, lufs=-14.0):
    """atempo + lọc ù + đưa về lufs (đo ebur128 rồi khuếch đại tuyến tính + chặn đỉnh)."""
    tam = ra + ".tam.wav"
    af = ([f"atempo={toc:.4f}"] if abs(toc - 1) > 1e-3 else []) + ["highpass=f=70"]
    chay([ffmpeg(), "-v", "error", "-y", "-i", vao, "-af", ",".join(af), "-ac", "1", "-ar", str(SR), tam])
    try:
        do = do_loudness(tam)["lufs"]
    except Exception:
        do = None
    if do is None or do < -70:
        a = doc_am(tam, kenh=1); rms = 20 * np.log10(np.sqrt((a ** 2).mean()) + 1e-9); do = rms - 3  # ước LUFS từ RMS
    tang = max(-20, min(30, lufs - do))
    for _ in range(3):   # bộ chặn đỉnh làm hụt vài dB -> đo lại, bù thêm
        chay([ffmpeg(), "-v", "error", "-y", "-i", tam, "-af", f"volume={tang:.2f}dB,alimiter=limit=0.89:level=false", "-ac", "1", "-ar", str(SR), ra])
        kq = do_loudness(ra)
        if kq["lufs"] is None or abs(kq["lufs"] - lufs) < 0.5 or tang >= 30:
            break
        tang = min(30, tang + (lufs - kq["lufs"]) * 1.1)
    os.remove(tam)
    return kq


def ghi_mp3(a, ra):
    tam = ra + ".tam.wav"; ghi_wav(tam, a)
    try:
        chay([ffmpeg(), "-v", "error", "-y", "-i", tam, "-c:a", "libmp3lame", "-b:a", "128k", ra])
    except SystemExit:
        ra = os.path.splitext(ra)[0] + ".m4a"
        chay([ffmpeg(), "-v", "error", "-y", "-i", tam, "-c:a", "aac", "-b:a", "128k", ra])
    os.remove(tam)
    return ra


def ve_rms(a, db=-20.0):
    r = np.sqrt((a ** 2).mean()) + 1e-9
    return np.clip(a * (10 ** (db / 20) / r), -0.98, 0.98)


# ======================================================================
# LỆNH
# ======================================================================
def lenh_danh_sach(x):
    py = py_vieneu()
    trang = "SẴN SÀNG" if py and co_mo_hinh("turbo") else ("đã cài, chưa tải mô hình" if py else "CHƯA CÀI (python long_tieng.py cai)")
    print(f"VieNeu-TTS v3 Turbo (Apache-2.0, dùng thương mại được) — {trang}")
    print(f"{'mã':16} {'tên':15} {'giới':5} {'miền':6} phong cách")
    for t, g, m, p in VIENEU:
        print(f"{ma_giong(t):16} {t:15} {g:5} {m:6} {p}")
    print(f"{'nhan-ban':16} {'Giọng của bạn':15} {'-':5} {'-':6} nhân bản từ DU_AN/long-tieng/giong-goc.wav (lệnh mau-giong)")
    print("\nDự phòng (không nhân bản được):")
    for k, (_, ten, g, m) in EDGE.items():
        print(f"{k:16} {ten:15} {g:5} {m:6} edge-tts, dịch vụ Microsoft, cần mạng")
    if sys.platform == "darwin":
        for k, (_, ten, g, m) in MAC.items():
            print(f"{k:16} {ten:15} {g:5} {m:6} giọng có sẵn của macOS, không cần mạng")
    print("\nGiọng nữ miền Nam chỉ có 4: my-duyen, thuc-doan, thuy-dung, kim-thanh. Nam miền Nam: thai-son, minh-triet, duc-tri, adam.")


def _doc_loi(du_an):
    for p in (os.path.join(du_an, "long-tieng", "loi-goc.json"), os.path.join(du_an, "loi.json")):
        if os.path.exists(p):
            try:
                return doc_json(p)
            except Exception:
                pass
    return None


def lenh_mau_giong(x):
    du_an = x.du_an; ra_tm = os.path.join(du_an, "long-tieng"); os.makedirs(ra_tm, exist_ok=True)
    info = thong_tin(x.vao)
    if not info["co_tieng"]:
        raise SystemExit("Video không có tiếng.")
    T = info["thoi_luong"]
    tu = max(0.0, x.tu or 0.0); den = min(T, x.den) if x.den else min(T, tu + 300)
    sr = 16000
    a = doc_am(x.vao, ss=tu or None, t=den - tu, sr=sr, kenh=1)
    d = db_khung(a, sr)
    p10, p90 = np.percentile(d, 10), np.percentile(d, 90)
    nguong = max(-50.0, p10 + 0.4 * (p90 - p10))
    noi = d > nguong
    loi = _doc_loi(du_an)
    if loi and loi[-1]["e"] > T + 1:
        loi = None

    def cham(ga, gb):
        i, j = int((ga - tu) / 0.01), int((gb - tu) / 0.01)
        dd, nn = d[i:j], noi[i:j]
        if len(dd) < 100: return None
        ti_le = nn.mean()
        bien = np.flatnonzero(np.diff(np.concatenate([[1], nn.astype(int), [1]])))   # đầu/cuối các đoạn lặng
        lang_dai = float((bien[1::2] - bien[::2]).max()) * 0.01 if len(bien) >= 2 else 0.0
        nen = float(np.percentile(dd, 8)); giong = float(np.percentile(dd[nn], 70)) if nn.any() else -90
        snr = giong - nen
        s = a[int((ga - tu) * sr):int((gb - tu) * sr)]
        cat_dinh = float((np.abs(s) > 0.985).mean())
        diem = 40 * ti_le + min(snr, 35) - 15 * max(0, lang_dai - 0.7) - 400 * cat_dinh - 1.2 * abs((gb - ga) - 9.5) \
            - 0.6 * max(0, nen + 45)
        return {"tu": round(ga, 2), "den": round(gb, 2), "diem": round(diem, 1), "ti_le_noi": round(float(ti_le), 2),
                "lang_dai": round(lang_dai, 2), "snr_db": round(snr, 1), "nen_db": round(nen, 1), "cat_dinh": round(cat_dinh, 4)}

    ung = []
    if x.tu is not None and x.den and x.den - x.tu <= 15:
        c = cham(tu, den)
        if c: ung = [c]
    elif loi:
        dl = [s for s in loi if s["s"] >= tu - 0.01 and s["e"] <= den + 0.01]
        for i in range(len(dl)):
            for j in range(i, len(dl)):
                dai = dl[j]["e"] - dl[i]["s"]
                if dai > 12.5: break
                if dai >= 6:
                    c = cham(dl[i]["s"], dl[j]["e"])
                    if c: c["loi"] = " ".join(s["t"] for s in dl[i:j + 1]); ung.append(c)
    if not ung:
        bd = [tu + i * 0.01 for i in range(1, len(noi)) if noi[i] and not noi[max(0, i - 15):i].any()][:150] or [tu]
        kt = [tu + i * 0.01 for i in range(len(noi) - 1) if noi[i] and not noi[i + 1:i + 16].any()] or [den]
        for ga in bd:
            for gb in kt:
                if 6 <= gb - ga <= 12.5:
                    c = cham(ga, gb)
                    if c: ung.append(c)
        if not ung:
            for ga in np.arange(tu, max(tu + 0.01, den - 6), 1.0):
                c = cham(ga, min(den, ga + 10))
                if c: ung.append(c)
    if not ung:
        raise SystemExit("Không tìm được đoạn có giọng nói đủ 6 giây.")
    ung.sort(key=lambda c: -c["diem"]); tot = ung[0]
    am = doc_am(x.vao, ss=max(0, tot["tu"] - 0.05), t=tot["den"] - tot["tu"] + 0.25, sr=SR, kenh=1, loc="highpass=f=70")
    am = cat_lang(am, SR, le=0.08)
    am = am / (np.abs(am).max() + 1e-9) * 0.89
    ra = os.path.join(ra_tm, "giong-goc.wav"); ghi_wav(ra, am)
    tot.update(vao=os.path.abspath(x.vao), tep=ra, dai=round(len(am) / SR, 2))
    if "loi" not in tot and loi:
        tot["loi"] = " ".join(w[2] for s in loi for w in s.get("w", []) if tot["tu"] - 0.05 <= w[0] < tot["den"])
    ghi_json(os.path.join(ra_tm, "giong-goc.json"), {**tot, "khac": ung[1:4]})
    print(f"MẪU GIỌNG: {ra}  ({tot['dai']} s, từ giây {tot['tu']} đến {tot['den']} của video)")
    print(f"  tỉ lệ có tiếng {tot['ti_le_noi']:.0%} · lặng dài nhất {tot['lang_dai']} s · giọng/nền {tot['snr_db']} dB · nền {tot['nen_db']} dBFS")
    if tot.get("loi"): print("  lời:", tot["loi"])
    if tot["snr_db"] < 22 or tot["nen_db"] > -42:
        print("  ! Có nhạc nền hoặc tiếng ồn. Nhân bản sẽ kém. Nên: chọn đoạn khác (--tu/--den) hoặc ghi âm 10 giây nói tự nhiên ở phòng yên tĩnh.")
    if tot["cat_dinh"] > 0.001:
        print("  ! Tiếng bị rè/vỡ (quá to). Nên chọn đoạn khác.")
    for c in ung[1:4]:
        print(f"  đoạn khác: {c['tu']}-{c['den']} s, điểm {c['diem']}")
    print("Nhắc: chỉ nhân bản giọng của chính người dùng hoặc người đã đồng ý.")


def _ban(x):
    return getattr(x, "ban", None) or os.environ.get("VIENEU_BAN") or "turbo"


def _han(x):
    return (T_BAT_DAU + x.giay_toi_da - 4) if getattr(x, "giay_toi_da", 0) else 0


def _vieneu_san(x, can_nhan_ban=False):
    """VieNeu dùng được ngay không; chưa thì khởi động cài ngầm (không chặn)."""
    if x.bo_may in ("edge", "mac"):
        return False
    ban = _ban(x)
    if py_vieneu() and co_mo_hinh(ban, nhan_ban=can_nhan_ban):
        return True
    print("VieNeu chưa sẵn sàng (chưa cài hoặc chưa tải mô hình) -> cài/tải ngầm.")
    cai(ban, giay_toi_da=min(20, max(1, (x.giay_toi_da or 60) / 3)))
    _PY.clear()
    return bool(py_vieneu() and co_mo_hinh(ban, nhan_ban=can_nhan_ban))


def lenh_nghe_thu(x):
    du_an = x.du_an; thu = os.path.join(du_an, "long-tieng", "nghe-thu"); os.makedirs(thu, exist_ok=True)
    mau = os.path.join(du_an, "long-tieng", "giong-goc.wav")
    if x.tat_ca:
        ds = [ma_giong(t) for t, *_ in VIENEU] + list(EDGE)
    elif x.giong:
        ds = [chuan_ma(g) for g in x.giong.split(",") if g.strip()]
    else:
        ds = list(NGHE_THU_MAC_DINH)
    ds = [m for m in ds if m != "nhan-ban"]
    if x.nhan_ban and not os.path.exists(mau):
        raise SystemExit("Chưa có giọng gốc. Chạy trước: python long_tieng.py mau-giong --vao VIDEO --du-an " + du_an)
    if os.path.exists(mau) and not x.khong_nhan_ban:
        ds = ["nhan-ban"] + ds
    vn_ok = _vieneu_san(x, can_nhan_ban="nhan-ban" in ds)
    if not vn_ok:
        bo = [m for m in ds if bo_may_cua(m) == "vieneu"]
        if bo and x.bo_may == "tu-dong":
            print(f"! VieNeu chưa chạy được -> tạm bỏ {len(bo)} giọng VieNeu, dùng giọng DỰ PHÒNG (không nhân bản được)."
                  " Chạy lại lệnh này sau khi `cai` báo SẴN SÀNG để nghe đủ giọng.")
        ds = [m for m in ds if bo_may_cua(m) != "vieneu"]
        for m in list(EDGE) + (list(MAC) if sys.platform == "darwin" else []):
            if m not in ds: ds.append(m)
    nhiet = x.nhiet or (0.95 if x.cam_xuc else 0.8)
    h = hashlib.md5(f"{x.cau}|{nhiet}|{_ban(x)}".encode()).hexdigest()[:6]
    viec = []
    for i, m in enumerate(ds, 1):
        j = {"ma": m, "doc": x.cau, "nhiet": nhiet, "ra": os.path.join(thu, f"{i:02d}-{m}-{h}.wav")}
        if m == "nhan-ban": j["mau"] = os.path.abspath(mau)
        viec.append(j)
    # lời đọc số thứ tự (giọng dẫn): VieNeu "Ngọc Huyền" nếu có, không thì edge, không thì tiếng bíp
    dan_ma = "ngoc-huyen" if vn_ok else "edge-hoai-my"
    dan = [{"ma": dan_ma, "doc": f"Giọng số {doc_so(i)}.", "nhiet": 0.7, "ra": os.path.join(thu, f"so-{i:02d}-{dan_ma}.wav")}
           for i in range(1, len(ds) + 1)] if not x.khong_doc_so else []
    print(f"Nghe thử {len(ds)} giọng — câu: “{x.cau}”")
    loi = doc_nhieu(viec + dan, _han(x), _ban(x))
    xong = [j for j in viec if os.path.exists(j["ra"])]
    if len(xong) < len(viec):
        thieu = [ten_giong(j["ma"]) for j in viec if not os.path.exists(j["ra"])]
        if _han(x) and time.time() > _han(x) - 8:
            print(f"CHƯA XONG: {len(xong)}/{len(viec)} giọng. Chạy lại đúng lệnh này để đọc tiếp."); return
        print("! Không đọc được:", ", ".join(thieu))
    # ghép: [số thứ tự] 0,35 s [giọng] 1 s ...
    bip = (0.25 * np.sin(2 * np.pi * 880 * np.arange(int(0.18 * SR)) / SR)).astype(np.float32)
    lang = lambda s: np.zeros(int(s * SR), np.float32)  # noqa: E731
    phan, bang = [lang(0.3)], []
    for i, j in enumerate(viec, 1):
        if not os.path.exists(j["ra"]): continue
        a = ve_rms(cat_lang(doc_am(j["ra"], kenh=1), SR))
        sp = os.path.join(thu, f"so-{i:02d}-{dan_ma}.wav")
        so = ve_rms(cat_lang(doc_am(sp, kenh=1), SR), -22) if os.path.exists(sp) else np.concatenate([np.concatenate([bip, lang(0.12)])] * min(i, 5))
        phan += [so, lang(0.35), a, lang(1.0)]
        dep = os.path.join(du_an, "long-tieng", "nghe-thu", f"{i:02d}-{j['ma']}.mp3")
        ghi_mp3(a, dep)
        bang.append({"so": i, "ma": j["ma"], "ten": ten_giong(j["ma"]), "bo_may": bo_may_cua(j["ma"]), "dai": round(len(a) / SR, 2), "tep": dep})
    if not bang:
        raise SystemExit("Không đọc được giọng nào. Lỗi: " + json.dumps(loi, ensure_ascii=False)[:600])
    ra = ghi_mp3(np.concatenate(phan), os.path.join(du_an, "long-tieng", "nghe-thu.mp3"))
    ghi_json(os.path.join(du_an, "long-tieng", "nghe-thu.json"), {"cau": x.cau, "giong": bang})
    print(f"XONG: {ra} ({len(bang)} giọng)")
    for b in bang:
        print(f"  Số {b['so']:2d}: {b['ten']:28} mã {b['ma']:14} [{b['bo_may']}] {b['dai']} s")
    print("Gửi tệp nghe-thu.mp3 cho người dùng, hỏi: chọn giọng số mấy? Rồi chạy lệnh doc --giong <mã>.")


def tach_cau(kb, doc_la):
    """Kịch bản -> các câu [{"t": hiển thị, "doc": đưa vào máy đọc, "ngat": giây lặng sau}]."""
    ds = []
    doan = [d.strip() for d in re.split(r"\n\s*\n", kb.strip()) if d.strip()]
    for di, d in enumerate(doan):
        dong = [l.strip() for l in d.splitlines() if l.strip()]
        for li, l in enumerate(dong):
            cau = [c.strip() for c in re.split(r"(?<=[.!?…])\s+", l) if c.strip()]
            nho = []
            for c in cau:
                if len(c) <= 170:
                    nho.append((c, 0.3)); continue
                phay = [m.end() for m in re.finditer(r"[,;:]\s", c)]
                while len(c) > 170 and phay:
                    k = min(phay, key=lambda p: abs(p - len(c) / 2))
                    nho.append((c[:k].strip(), 0.16)); c = c[k:].strip()
                    phay = [m.end() for m in re.finditer(r"[,;:]\s", c)]
                nho.append((c, 0.3))
            for k, (c, ng) in enumerate(nho):
                if k == len(nho) - 1 and li == len(dong) - 1:
                    ng = 0.55 if di < len(doan) - 1 else 0.0
                hien = re.sub(r"\s+", " ", THE_CAM_XUC.sub("", c)).strip()
                doc = c
                for a, b in doc_la:
                    doc = re.sub(r"(?<!\w)" + re.escape(a) + r"(?!\w)", b, doc, flags=re.I)
                if hien:
                    ds.append({"t": hien, "doc": doc, "ngat": ng})
                elif ds:   # câu chỉ có thẻ cảm xúc ([cười]…) -> gắn vào cuối câu trước
                    ds[-1]["doc"] += " " + doc; ds[-1]["ngat"] = max(ds[-1]["ngat"], ng)
    return ds


def lenh_doc(x):
    du_an = x.du_an; lt = os.path.join(du_an, "long-tieng"); thu_cau = os.path.join(lt, "cau"); os.makedirs(thu_cau, exist_ok=True)
    kb = open(x.kich_ban, encoding="utf-8").read() if os.path.exists(x.kich_ban) else x.kich_ban
    doc_la = [tuple(p.split("=", 1)) for p in (x.doc_la or "").split(";") if "=" in p]
    cau = tach_cau(kb, doc_la)
    if not cau:
        raise SystemExit("Kịch bản trống.")
    ma = chuan_ma(x.giong); bm = bo_may_cua(ma); ban = _ban(x)
    mau = os.path.abspath(os.path.join(lt, "giong-goc.wav"))
    if ma == "nhan-ban" and not os.path.exists(mau):
        raise SystemExit("Chưa có giọng gốc. Chạy trước: mau-giong --vao VIDEO --du-an " + du_an)
    if bm == "vieneu" and not _vieneu_san(x, can_nhan_ban=ma == "nhan-ban"):
        if (x.du_phong or x.bo_may in ("edge", "mac")) and ma != "nhan-ban":
            ma = "edge-nam-minh" if VIENEU_MA.get(ma, ("", "nữ"))[1] == "nam" else "edge-hoai-my"; bm = "edge"
            print(f"! VieNeu chưa chạy được -> DỰ PHÒNG {ten_giong(ma)} (edge-tts, Microsoft). Giọng KHÁC giọng đã chọn.")
        else:
            print("CHƯA XONG: VieNeu đang cài. Chạy lại đúng lệnh này sau 1 phút."
                  + ("" if ma == "nhan-ban" else " (Hoặc thêm --du-phong để đọc ngay bằng edge-tts, giọng khác.)"))
            return
    nhiet = x.nhiet or (0.95 if x.cam_xuc else 0.8)
    ma_mau = hashlib.md5(open(mau, "rb").read()).hexdigest()[:8] if ma == "nhan-ban" else ""
    print(f"Bộ máy: {bm.upper()} · giọng {ten_giong(ma)} · {len(cau)} câu · nhiệt {nhiet} · tốc {x.toc}"
          + (f" · bản {ban}" if bm == "vieneu" else " · (edge-tts là dịch vụ Microsoft, không nhân bản giọng)" if bm == "edge" else ""))
    viec = []
    for i, c in enumerate(cau):
        h = hashlib.md5(f"{bm}|{ma}|{ma_mau}|{ban}|{nhiet}|{c['doc']}".encode()).hexdigest()[:8]
        j = {"ma": ma, "doc": c["doc"], "nhiet": nhiet, "ra": os.path.join(thu_cau, f"{i + 1:03d}-{h}.wav")}
        if ma == "nhan-ban": j["mau"] = mau
        viec.append(j)
    ghi_json(os.path.join(lt, "tien-do.json"), {"giong": ma, "bo_may": bm, "nhiet": nhiet, "toc": x.toc,
                                                "cau": [{**c, "tep": j["ra"], "xong": os.path.exists(j["ra"])} for c, j in zip(cau, viec)]})
    loi = doc_nhieu(viec, _han(x), ban)
    so_xong = sum(os.path.exists(j["ra"]) for j in viec)
    if so_xong < len(viec):
        if loi and not (_han(x) and time.time() > _han(x) - 10):
            raise SystemExit(f"LỖI: đọc được {so_xong}/{len(viec)} câu. " + json.dumps(loi, ensure_ascii=False)[:600]
                             + "\nChạy lại đúng lệnh này (câu đã đọc được giữ lại).")
        print(f"CHƯA XONG: {so_xong}/{len(viec)} câu. Chạy lại đúng lệnh này để đọc tiếp."); return
    # ghép + mốc chữ (ở tốc 1.0)
    phan, loi_json, t = [np.zeros(int(0.12 * SR), np.float32)], [], 0.12
    for c, j in zip(cau, viec):
        a = cat_lang(doc_am(j["ra"], kenh=1), SR)
        w = moc_chu(c["t"], a, SR)
        loi_json.append({"s": t, "e": t + len(a) / SR, "t": c["t"], "w": [[t + b, t + e, chu] for b, e, chu in w]})
        phan += [a, np.zeros(int(c["ngat"] * SR), np.float32)]; t += len(a) / SR + c["ngat"]
    phan.append(np.zeros(int(0.35 * SR), np.float32))
    tho = os.path.join(lt, "giong-doc-goc.wav"); ghi_wav(tho, np.concatenate(phan))
    ra = os.path.join(lt, "giong-doc.wav")
    do = chuan_am(tho, ra, x.toc, x.lufs)
    k = 1.0 / x.toc; r2 = lambda v: round(v * k, 2)  # noqa: E731
    loi_json = [{"s": r2(s["s"]), "e": r2(s["e"]), "t": s["t"], "w": [[r2(b), r2(e), w] for b, e, w in s["w"]]} for s in loi_json]
    lp = os.path.join(du_an, "loi.json"); cat = os.path.join(lt, "loi-goc.json")
    if os.path.exists(lp) and not os.path.exists(cat):
        try:
            cu = doc_json(lp)
            if not (isinstance(cu, list) and cu and cu[0].get("long_tieng")):
                shutil.copy2(lp, cat); print(f"  Đã cất loi.json cũ -> {cat}")
        except Exception:
            shutil.copy2(lp, cat)
    if loi_json: loi_json[0]["long_tieng"] = True   # đánh dấu (bộ dựng bỏ qua khoá lạ)
    ghi_json(lp, loi_json); ghi_json(os.path.join(lt, "loi-long-tieng.json"), loi_json)
    dai = thong_tin(ra)["thoi_luong"]
    print(f"XONG: {ra} ({dai:.2f} s, {do['lufs']} LUFS, đỉnh {do['dinh_db']} dB) · bộ máy {bm} · giọng {ten_giong(ma)}")
    print(f"  loi.json: {lp} ({len(loi_json)} câu, mốc chữ ƯỚC LƯỢNG theo khoảng lặng + độ dài chữ)")
    if x.video_nen:
        ghep_video(x.video_nen, ra, os.path.join(du_an, "nguon", "long-tieng.mp4"), dai, x.nen_tu)
        print('  Kế hoạch dựng: "nguon": "nguon/long-tieng.mp4", "loi": "loi.json", "toc_do": 1.0 (đã tăng tốc ở bước lồng tiếng).')


def ghep_video(nen, am, ra, dai, nen_tu=0.0):
    """Hình của video nền (cắt / lặp cho đủ dài) + tiếng lồng mới."""
    os.makedirs(os.path.dirname(ra), exist_ok=True)
    tn = thong_tin(nen)["thoi_luong"]
    lap = (tn - nen_tu) < dai - 0.05
    vao = (["-stream_loop", "-1"] if lap else []) + (["-ss", f"{nen_tu:.3f}"] if nen_tu else []) + ["-i", nen, "-i", am]
    chung_ra = ["-map", "0:v:0", "-map", "1:a:0", "-t", f"{dai:.3f}", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-ar", str(SR),
                "-movflags", "+faststart", "-shortest"]
    tam = ra + ".tam.mp4"
    try:
        if nen_tu or lap: raise SystemExit("mã hoá lại cho chuẩn mốc")
        chay([ffmpeg(), "-v", "error", "-y", *vao, *chung_ra, "-c:v", "copy", tam])
        cach = "giữ nguyên hình (không mã hoá lại)"
    except SystemExit:
        chay([ffmpeg(), "-v", "error", "-y", *vao, *chung_ra, *tham_so_video(18, nhanh=True), tam])
        cach = "mã hoá lại" + (" + lặp hình" if lap else "")
    os.replace(tam, ra)
    print(f"  VIDEO: {ra} ({dai:.2f} s, {cach})")


T_BAT_DAU = time.time()


def main():
    ap = argparse.ArgumentParser(description="Lồng tiếng tiếng Việt (VieNeu / edge-tts)")
    sp = ap.add_subparsers(dest="lenh", required=True)
    chung_ts = argparse.ArgumentParser(add_help=False)
    chung_ts.add_argument("--giay-toi-da", type=float, default=0)
    chung_ts.add_argument("--ban", choices=["turbo", "turbo-int8", "nano"], help="bản VieNeu (mặc định turbo)")
    chung_ts.add_argument("--bo-may", choices=["tu-dong", "vieneu", "edge", "mac"], default="tu-dong")
    p = sp.add_parser("cai", parents=[chung_ts])
    p = sp.add_parser("danh-sach")
    p = sp.add_parser("mau-giong")
    p.add_argument("--vao", required=True); p.add_argument("--du-an", required=True)
    p.add_argument("--tu", type=float); p.add_argument("--den", type=float)
    p = sp.add_parser("nghe-thu", parents=[chung_ts])
    p.add_argument("--du-an", required=True); p.add_argument("--cau", required=True)
    p.add_argument("--giong"); p.add_argument("--tat-ca", action="store_true")
    p.add_argument("--nhan-ban", action="store_true", help="bắt buộc có giọng nhân bản (giong-goc.wav)")
    p.add_argument("--khong-nhan-ban", action="store_true"); p.add_argument("--khong-doc-so", action="store_true")
    p.add_argument("--cam-xuc", action="store_true"); p.add_argument("--nhiet", type=float)
    p = sp.add_parser("doc", parents=[chung_ts])
    p.add_argument("--du-an", required=True); p.add_argument("--kich-ban", required=True, help="tệp .txt (hoặc chính lời)")
    p.add_argument("--giong", required=True); p.add_argument("--toc", type=float, default=1.0)
    p.add_argument("--cam-xuc", action="store_true", help="nhiệt 0.95, giữ thẻ [cười] [thở dài] [hắng giọng] trong kịch bản")
    p.add_argument("--nhiet", type=float); p.add_argument("--lufs", type=float, default=-14.0)
    p.add_argument("--doc-la", help='đọc khác chữ hiển thị: "TISA BOT=Ti sa bót;AI=ây ai"')
    p.add_argument("--video-nen"); p.add_argument("--nen-tu", type=float, default=0.0)
    p.add_argument("--du-phong", action="store_true", help="VieNeu chưa chạy được thì đọc bằng edge-tts (giọng khác)")
    x = ap.parse_args()
    if x.lenh == "doc" and not 0.5 <= x.toc <= 2.0:
        raise SystemExit("--toc phải trong 0.5-2.0 (khuyên 1.0-1.15)")
    if x.lenh == "cai":
        cai(_ban(x), x.giay_toi_da or 50)
    elif x.lenh == "danh-sach":
        lenh_danh_sach(x)
    elif x.lenh == "mau-giong":
        lenh_mau_giong(x)
    elif x.lenh == "nghe-thu":
        if x.bo_may == "vieneu": x.bo_may = "tu-dong"
        lenh_nghe_thu(x)
    elif x.lenh == "doc":
        lenh_doc(x)


if __name__ == "__main__":
    if sys.argv[1:2] == ["_cai_nen"]:
        _cai_nen(sys.argv[2] if len(sys.argv) > 2 else "turbo")
    else:
        main()
