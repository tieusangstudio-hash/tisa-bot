"""Đăng nhập Zalo bằng QR không còn đứng (bộ TISA, chủ báo 10/11/2026: "quét QR bị đứng lại không quét thêm được").

Thay luồng của zalo_login (giữ nguyên status/cancel và cách lưu kết nối):
- Mã QR Zalo chết sau 100 giây. Bộ đăng nhập chỉ báo "đã tạo QR", không tự tạo mã mới, nên mã chết vẫn nằm trên màn hình.
  Bấm "Từ chối" trên điện thoại thì thư viện chờ mãi. Ở đây: quá 95 giây kể từ mã gần nhất mà chưa xong, hoặc tiến trình
  thoát khi chưa xong, thì tự chạy lại để có mã mới (cùng thư mục tài khoản), tối đa 10 phút.
- Đọc cả kênh nhật ký (stderr) song song, tránh tiến trình bị nghẽn khi nhật ký đầy bộ đệm.
- Đăng nhập xong thì đợi tiến trình tự thoát tối đa 15 giây rồi tắt hẳn, không để sót tiến trình giữ cổng QR.
- Không ra được mã QR vì npm báo ETARGET ("requesting a package version that doesn't exist", chủ báo 01/12/2026 từ một
  máy Windows): gói tisa-zalo và mọi phụ thuộc đều có trên npm, lỗi do cache npm của máy giữ danh sách phiên bản CŨ.
  Lệnh chạy bằng --prefer-offline nên npm tin cache đó mà không hỏi lại registry (pacote còn ghi chú "XXX add ETARGET
  revalidation"). Trên macOS/Linux HOME đổi sang thư mục riêng nên cache cũng mới tinh, còn Windows để cache ở
  %LOCALAPPDATA%/npm-cache dùng chung cả máy, nên chỉ máy nào từng cài gói cũ mới dính. Gặp lỗi đó thì tự chạy lại với
  --prefer-online (npm tải lại danh sách và ghi đè cache cũ), vẫn lỗi thì thêm registry chính thức (máy đặt nguồn npm
  riêng chưa có bản mới). Mọi lỗi khác đổi sang câu tiếng Việt kèm cách sửa (`loi_de_hieu`), không dán nguyên log npm.
- Bấm hiện mã rồi chờ mãi không ra QR (chủ báo 03/12/2026, nhiều máy Windows): trước đây chỉ canh giờ SAU khi có mã, nên
  npm cài chậm (lần đầu, diệt virus quét từng file) hay máy chủ Zalo không trả lời (zca-js gọi id.zalo.me không có giới
  hạn thời gian, lỗi giữa chừng bị nuốt ở chế độ --json) thì màn hình đứng "đang tạo mã" tới 10 phút. Nay chia 2 bước có
  giới hạn riêng: tải bộ đăng nhập (`--version`, tối đa CHUAN_BI_TOI_DA) rồi lấy mã (mỗi lượt QR_DAU, thử LAY_QR_THU
  lần), bước nào hỏng báo đúng câu của bước đó; status kèm `buoc` + `cho` để màn hình hiện đang làm gì, chờ bao lâu.
  Windows gọi thẳng node + npx-cli.js, bỏ lớp `cmd.exe /c npx.cmd`.
"""
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import uuid

import localefmt
import mcp_store
import winproc
import zalo_login as zl
from config import STATE_DIR

QR_SONG = 95          # mã QR Zalo sống 100 giây: làm mới trước đó một chút
TONG = 600            # cả phiên đăng nhập tối đa 10 phút
LAM_MOI_TOI_DA = 8
CHUAN_BI_TOI_DA = 300   # bước tải bộ đăng nhập: lần đầu ~20 MB, Windows có diệt virus quét từng file
QR_DAU = 60             # từ lúc chạy bộ đăng nhập tới lúc máy chủ Zalo trả mã QR
LAY_QR_THU = 2          # số lần thử lấy mã QR trước khi báo lỗi
REGISTRY_CHINH = "https://registry.npmjs.org/"

# Các lần chạy lại khi npm báo không có phiên bản (ETARGET), theo thứ tự. Đều cùng cache npm của máy để bản cài ở
# `<cache>/_npx/<hash>` dùng lại được khi kết nối Zalo khởi động MCP sau đó (lệnh catalog cũng --prefer-offline).
_THU_LAI_NPM = (
    {"online": True, "env": {}},
    {"online": True, "env": {"npm_config_registry": REGISTRY_CHINH}},
)
_MA_PHIEN_BAN = ("ETARGET", "ENOVERSIONS")
_MA_MANG = ("ENOTFOUND", "ETIMEDOUT", "ECONNRESET", "ECONNREFUSED", "EAI_AGAIN", "ECONNABORTED", "ENETUNREACH",
            "EHOSTUNREACH", "ESOCKETTIMEDOUT", "ERR_SOCKET_TIMEOUT")
_MA_CHUNG_CHI = ("CERT_HAS_EXPIRED", "UNABLE_TO_GET_ISSUER_CERT_LOCALLY", "SELF_SIGNED_CERT_IN_CHAIN",
                 "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "DEPTH_ZERO_SELF_SIGNED_CERT", "ERR_TLS_CERT_ALTNAME_INVALID")
_MA_QUYEN = ("EPERM", "EACCES", "EBUSY")
_MA_DA_BIET = _MA_PHIEN_BAN + _MA_MANG + _MA_CHUNG_CHI + _MA_QUYEN + ("EINTEGRITY", "ENOSPC")


def ma_npm(nhat_ky: str) -> str:
    """Mã lỗi npm trong nhật ký (stderr) của npx, rỗng nếu không thấy. npm 7+ in `npm error code X` (npm 9: `npm ERR! code X`)."""
    text = nhat_ky or ""
    m = re.search(r"npm (?:error|ERR!) code ([A-Z][A-Z0-9_]+)", text)
    if m:
        return m.group(1)
    for ma in _MA_DA_BIET:
        if re.search(r"\b%s\b" % ma, text):
            return ma
    if re.search(r"notarget|No matching version found", text, re.I):
        return "ETARGET"
    return ""


def _node_qua_cu() -> str:
    """Phiên bản Node của máy nếu thấp hơn 20 (tisa-zalo cần 20+), rỗng nếu đủ hoặc không đo được."""
    node = shutil.which("node")
    if not node:
        return ""
    try:
        kw = {"creationflags": getattr(subprocess, "CREATE_NO_WINDOW", 0)} if os.name == "nt" else {}
        v = subprocess.run([node, "--version"], capture_output=True, text=True, timeout=10, **kw).stdout.strip()
        return v if int(v.lstrip("v").split(".")[0]) < 20 else ""
    except Exception:  # noqa: BLE001
        return ""


def _dong_cuoi(nhat_ky: str) -> str:
    """Dòng lỗi cuối có nghĩa: bỏ cảnh báo, bỏ dòng chỉ đường dẫn file log của npm."""
    dong = []
    for d in (nhat_ky or "").splitlines():
        d = d.strip()
        low = d.lower()
        if not d or low.startswith(("npm warn", "npm notice", "npm verb", "npm timing")) or "complete log of this run" in low:
            continue
        dong.append(re.sub(r"^npm (?:error|ERR!)\s*", "", d))
    return " ".join(dong[-2:])[-180:]


def loi_de_hieu(nhat_ky: str) -> str:
    """Câu báo lỗi cho người dùng khi bộ đăng nhập Zalo không chạy được tới mã QR."""
    ma = ma_npm(nhat_ky)
    lenh_xoa = "npm cache clean --force"
    if ma in _MA_PHIEN_BAN:
        return localefmt.chu(
            "Máy này chưa tải được bộ đăng nhập Zalo: bộ nhớ tạm của npm (trình cài gói đi kèm Node.js) đang giữ danh sách "
            "phiên bản cũ. TISA BOT đã tự tải lại nhưng chưa được. Cách sửa: mở Command Prompt (Windows) hoặc Terminal (macOS), "
            f"chạy lệnh \"{lenh_xoa}\" rồi bấm lại nút hiện mã QR. Nếu vẫn lỗi, chạy thêm "
            f"\"npm config set registry {REGISTRY_CHINH}\" rồi thử lại.",
            "This computer could not download the Zalo sign-in tool: the npm cache (npm comes with Node.js) holds an old list "
            "of versions. TISA BOT already retried online without success. To fix it, open Command Prompt (Windows) or "
            f"Terminal (macOS), run \"{lenh_xoa}\" and press the QR button again. If it still fails, also run "
            f"\"npm config set registry {REGISTRY_CHINH}\" and try again.")
    if ma in _MA_MANG:
        return localefmt.chu(
            "Không tải được bộ đăng nhập Zalo vì mạng: máy chưa vào được registry.npmjs.org hoặc codeload.github.com. "
            "Kiểm tra Internet, tắt VPN/proxy hoặc nhờ IT mở hai trang đó rồi bấm thử lại. Lần đầu cần tải khoảng 20 MB.",
            "Could not download the Zalo sign-in tool because of the network: this computer cannot reach registry.npmjs.org "
            "or codeload.github.com. Check the Internet connection, turn off VPN/proxy or ask IT to allow both sites, then "
            "try again. The first run downloads about 20 MB.")
    if ma in _MA_CHUNG_CHI:
        return localefmt.chu(
            "Không tải được bộ đăng nhập Zalo vì lỗi chứng chỉ bảo mật (HTTPS). Thường do đồng hồ máy sai ngày giờ, hoặc phần "
            "mềm diệt virus/tường lửa công ty soi HTTPS. Chỉnh lại ngày giờ, tạm tắt tính năng quét HTTPS rồi thử lại.",
            "Could not download the Zalo sign-in tool because of a security certificate (HTTPS) error. Usually the clock is "
            "wrong or an antivirus/company firewall inspects HTTPS. Fix the date and time, pause HTTPS scanning and try again.")
    if ma in _MA_QUYEN:
        return localefmt.chu(
            "Máy đang chặn npm ghi vào thư mục bộ nhớ tạm (thường do phần mềm diệt virus hoặc một cửa sổ Node đang chạy). "
            f"Tạm tắt diệt virus hoặc khởi động lại máy rồi thử lại. Vẫn lỗi thì chạy \"{lenh_xoa}\" trong Command Prompt.",
            "The computer blocks npm from writing to its cache folder (usually an antivirus or a running Node window). "
            f"Pause the antivirus or restart the computer and try again. If it still fails, run \"{lenh_xoa}\" in Command Prompt.")
    if ma == "EINTEGRITY":
        return localefmt.chu(
            f"Bộ nhớ tạm của npm trên máy bị hỏng. Mở Command Prompt (Windows) hoặc Terminal (macOS), chạy \"{lenh_xoa}\" "
            "rồi bấm lại nút hiện mã QR.",
            f"The npm cache on this computer is damaged. Open Command Prompt (Windows) or Terminal (macOS), run \"{lenh_xoa}\" "
            "and press the QR button again.")
    if ma == "ENOSPC":
        return localefmt.chu("Ổ đĩa của máy đã đầy nên không tải được bộ đăng nhập Zalo. Dọn bớt ổ đĩa rồi thử lại.",
                             "The disk is full, so the Zalo sign-in tool could not be downloaded. Free some space and try again.")
    cu = _node_qua_cu()
    if cu:
        return localefmt.chu(
            f"Node.js trên máy đang là bản {cu}, bộ đăng nhập Zalo cần bản 20 trở lên. Tải bản LTS tại nodejs.org, cài xong "
            "khởi động lại TISA BOT rồi thử lại.",
            f"This computer has Node.js {cu}; the Zalo sign-in tool needs version 20 or newer. Install the LTS version from "
            "nodejs.org, restart TISA BOT and try again.")
    chi_tiet = _dong_cuoi(nhat_ky)
    return localefmt.chu("Đăng nhập chưa hoàn tất: bộ đăng nhập Zalo dừng trước khi ra mã QR. Bấm thử lại; vẫn lỗi thì "
                         "chụp màn hình này gửi Học Viện TISA.",
                         "Sign-in did not complete: the Zalo sign-in tool stopped before showing a QR code. Try again; if it "
                         "keeps failing, send a screenshot of this to TISA.") + (" (%s)" % chi_tiet if chi_tiet else "")


def _tat(proc):
    try:
        if proc and proc.poll() is None:
            if not winproc.kill_tree(proc.pid):
                proc.kill()
    except Exception:  # noqa: BLE001
        pass


def _npx_goc():
    """Lệnh gọi npx, chưa kèm tham số. None khi máy không có Node.js.

    Windows: gọi thẳng `node.exe <thư mục node>/node_modules/npm/bin/npx-cli.js` (đúng việc npx.cmd làm) thay vì
    `cmd.exe /c npx.cmd`. Bỏ lớp cmd.exe thì không còn rủi ro trích dẫn đường dẫn có dấu cách, có dấu tiếng Việt, và
    kill_tree hạ được node trực tiếp. Máy dùng bộ quản lý Node kiểu Volta (node.exe là shim, không có npm cạnh bên)
    thì quay về npx.cmd qua cmd.exe như cũ."""
    if os.name == "nt":
        node = shutil.which("node")
        if node:
            cli = os.path.join(os.path.dirname(os.path.realpath(node)), "node_modules", "npm", "bin", "npx-cli.js")
            if os.path.isfile(cli):
                return [node, cli]
        npx = shutil.which("npx.cmd") or shutil.which("npx")
        if not npx:
            return None
        return ["cmd.exe", "/d", "/c", npx] if npx.lower().endswith((".cmd", ".bat")) else [npx]
    npx = shutil.which("npx")
    return [npx] if npx else None


def _lenh(sess, *cuoi):
    goc = _npx_goc()
    if not goc:
        return None
    return goc + ["-y", "--prefer-online" if sess.get("online") else "--prefer-offline", zl._CLI_PACKAGE] + list(cuoi)


def _chay(sess, argv):
    kwargs = {}
    if os.name == "nt":
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    else:
        # Nhóm tiến trình riêng để winproc.kill_tree (killpg) hạ cả node cháu mà npx sinh ra. Thiếu cờ này killpg trượt,
        # chỉ npx bị giết, còn `tisa-zalo login` mồ côi chạy tiếp sau mỗi lần làm mới mã QR.
        kwargs["start_new_session"] = True
    proc = subprocess.Popen(argv, stdout=subprocess.PIPE, stderr=subprocess.PIPE, stdin=subprocess.DEVNULL,
                            text=True, encoding="utf-8", errors="replace", env=sess["env"], **kwargs)
    sess["proc"] = proc
    sess["qr_luc"] = 0.0
    nhat_ky = []

    def doc_loi():
        try:
            for dong in iter(proc.stderr.readline, ""):
                nhat_ky.append(dong)
                del nhat_ky[:-60]
        except Exception:  # noqa: BLE001
            pass
    t = threading.Thread(target=doc_loi, daemon=True)
    t.start()
    return proc, nhat_ky, t


def _loi_khong_chay(e):
    return localefmt.chu(f"Không chạy được Node.js (npx) trên máy này: {e}. Cài lại Node.js bản LTS tại nodejs.org rồi "
                         "khởi động lại TISA BOT.",
                         f"Could not run Node.js (npx) on this computer: {e}. Reinstall the Node.js LTS version from "
                         "nodejs.org and restart TISA BOT.")


def _chuan_bi(sess) -> bool:
    """Bước 1: tải và cài bộ đăng nhập Zalo (lần đầu khoảng 20 MB qua npm), chạy thử `--version`. True khi sẵn sàng.

    Tách khỏi bước lấy mã QR để mỗi bước có giới hạn thời gian và câu báo lỗi riêng. Trước đây cả hai chung một tiến
    trình: npm cài chậm (lần đầu, diệt virus quét từng file) hay máy chủ Zalo không trả lời thì màn hình cùng một câu
    "đang tạo mã" tới 10 phút mới báo "Mã QR hết hạn"."""
    while True:
        argv = _lenh(sess, "--version")
        if not argv:
            sess["loi_cuoi"] = localefmt.chu("Cần cài Node.js 20+ (lệnh npx) trên máy chạy TISA BOT - tải tại nodejs.org",
                                             "Node.js 20+ (the npx command) must be installed on the machine running TISA BOT - download it at nodejs.org")
            return False
        sess.update(buoc="tai", buoc_luc=time.time())
        try:
            proc, nhat_ky, doc = _chay(sess, argv)
        except OSError as e:
            sess["loi_cuoi"] = _loi_khong_chay(e)
            return False
        bat_dau = time.time()
        while proc.poll() is None:
            if sess.get("state") in ("done", "error"):
                _tat(proc)
                return False
            if time.time() - bat_dau > CHUAN_BI_TOI_DA:
                _tat(proc)
                doc.join(3)
                cuoi = _dong_cuoi("".join(nhat_ky))
                print("[tisa_zalo_qr] tải bộ đăng nhập quá %d giây: %s" % (CHUAN_BI_TOI_DA, "".join(nhat_ky).strip()[-600:]),
                      file=sys.stderr)
                sess["loi_cuoi"] = localefmt.chu(
                    "Tải bộ đăng nhập Zalo quá %d phút chưa xong. Thường do mạng chậm hoặc chặn registry.npmjs.org, "
                    "codeload.github.com, hoặc phần mềm diệt virus (kể cả Windows Defender) đang quét từng file npm tải về. "
                    "Kiểm tra mạng, tạm tắt VPN/proxy, thêm thư mục npm-cache vào danh sách loại trừ của diệt virus rồi bấm "
                    "thử lại; lần sau phần đã tải được giữ lại nên nhanh hơn." % (CHUAN_BI_TOI_DA // 60),
                    "Downloading the Zalo sign-in tool took more than %d minutes. Usually the network is slow or blocks "
                    "registry.npmjs.org or codeload.github.com, or an antivirus (Windows Defender included) scans every file "
                    "npm downloads. Check the network, turn off VPN/proxy, exclude the npm-cache folder in the antivirus and "
                    "try again; what was already downloaded is kept, so the next try is faster." % (CHUAN_BI_TOI_DA // 60)) \
                    + (" (%s)" % cuoi if cuoi else "")
                return False
            time.sleep(0.5)
        doc.join(3)
        sess["nhat_ky"] = "".join(nhat_ky)
        if proc.returncode == 0:
            return True
        print("[tisa_zalo_qr] tải bộ đăng nhập lỗi (thoát %s): %s" % (proc.returncode, sess["nhat_ky"].strip()[-600:]),
              file=sys.stderr)
        if _thu_lai_npm(sess):
            continue
        sess["loi_cuoi"] = loi_de_hieu(sess["nhat_ky"])
        return False


def _loi_zalo(chi_tiet=""):
    return localefmt.chu(
        "Đã tải xong bộ đăng nhập nhưng không lấy được mã QR từ máy chủ Zalo (đã thử %d lần). Thường do mạng hoặc tường "
        "lửa chặn id.zalo.me, VPN/proxy, hoặc phần mềm diệt virus soi HTTPS. Mở thử https://id.zalo.me trên trình duyệt "
        "của máy này, tạm tắt VPN/diệt virus rồi bấm thử lại." % LAY_QR_THU,
        "The Zalo sign-in tool is ready but could not get a QR code from the Zalo server (tried %d times). Usually the "
        "network or a firewall blocks id.zalo.me, a VPN/proxy is in the way, or an antivirus inspects HTTPS. Open "
        "https://id.zalo.me in a browser on this computer, pause the VPN/antivirus and try again." % LAY_QR_THU) \
        + (" (%s)" % chi_tiet[:200] if chi_tiet else "")


def _mot_luot(sess):
    """Một lần chạy bộ đăng nhập. Trả "xong" | "loi" | "lam_moi" | "khong_qr" (chưa ra mã QR: Zalo báo lỗi hoặc quá
    QR_DAU giây không trả lời)."""
    import json
    argv = _lenh(sess, "login", "--json")
    if not argv:
        sess["loi_cuoi"] = localefmt.chu("Cần cài Node.js 20+ (lệnh npx) trên máy chạy TISA BOT - tải tại nodejs.org",
                                         "Node.js 20+ (the npx command) must be installed on the machine running TISA BOT - download it at nodejs.org")
        return "loi"
    sess.update(buoc="qr", buoc_luc=time.time(), het_gio_qr=False)
    try:
        proc, nhat_ky, doc = _chay(sess, argv)
    except OSError as e:
        sess["nhat_ky"] = ""
        sess["loi_cuoi"] = _loi_khong_chay(e)
        return "loi"
    ket, co_qr = "", False
    try:
        for raw in iter(proc.stdout.readline, ""):
            if sess.get("state") in ("done", "error"):
                break
            raw = (raw or "").strip()
            if not raw:
                continue
            try:
                obj = json.loads(raw)
            except ValueError:
                continue
            if not isinstance(obj, dict):
                continue
            ev = str(obj.get("event") or "").lower()
            if ev == "qr":
                qr = zl._qr_from_event(obj, sess["home"])
                if qr:
                    co_qr = True
                    sess.update(state="qr", qr=qr, qr_luc=time.time())
                continue
            if ev in zl._SUCCESS_EVENTS or (not ev and (obj.get("ownId") or obj.get("own_id"))):
                zl._finish_ok(sess, obj)
                ket = "xong"
                break
            if ev in zl._ERROR_EVENTS:
                sess["loi_cuoi"] = str(obj.get("message") or obj.get("error") or "")
                # Lỗi sau khi đã hiện mã (từ chối trên điện thoại, mã chết): làm mới mã. Lỗi trước khi có mã: máy chủ
                # Zalo không cấp mã, chạy lại mãi cũng vậy.
                ket = "lam_moi" if co_qr else "khong_qr"
                break
    except Exception as e:  # noqa: BLE001
        sess["loi_cuoi"] = "%s: %s" % (type(e).__name__, e)
        ket = "lam_moi"
    if ket == "xong":
        try:
            proc.wait(timeout=15)
        except Exception:  # noqa: BLE001
            pass
        _tat(proc)
        return "xong"
    _tat(proc)
    if sess.get("state") in ("done", "error"):
        return "loi"
    if sess.get("het_gio_qr") and not co_qr:
        doc.join(3)
        sess["nhat_ky"] = "".join(nhat_ky)
        print("[tisa_zalo_qr] quá %d giây chưa có mã QR: %s" % (QR_DAU, sess["nhat_ky"].strip()[-600:]), file=sys.stderr)
        sess["loi_cuoi"] = _dong_cuoi(sess["nhat_ky"])
        return "khong_qr"
    if ket == "khong_qr":
        return ket
    if not co_qr and not ket:
        # Chưa từng ra mã QR mà đã thoát: lỗi thật (thiếu mạng, không tải được gói), không làm mới.
        doc.join(3)     # đọc nốt stderr: npm in mã lỗi rồi mới thoát, luồng đọc có thể chưa kịp
        sess["nhat_ky"] = "".join(nhat_ky)
        print("[tisa_zalo_qr] bộ đăng nhập dừng trước khi ra QR: " + sess["nhat_ky"].strip()[-600:], file=sys.stderr)
        sess["loi_cuoi"] = loi_de_hieu(sess["nhat_ky"])
        return "loi"
    return "lam_moi"


def _thu_lai_npm(sess) -> bool:
    """npm báo không có phiên bản (cache cũ hoặc nguồn npm riêng chưa có bản mới): đổi cách chạy theo `_THU_LAI_NPM` rồi
    chạy lại. False khi không phải lỗi đó hoặc đã thử hết."""
    if ma_npm(sess.get("nhat_ky", "")) not in _MA_PHIEN_BAN:
        return False
    n = sess.get("thu_lai_npm", 0)
    if n >= len(_THU_LAI_NPM):
        return False
    cach = _THU_LAI_NPM[n]
    sess["thu_lai_npm"] = n + 1
    sess["online"] = cach["online"]
    sess["env"].update(cach["env"])
    sess["loi_cuoi"] = ""
    print(f"[tisa_zalo_qr] npm báo không có phiên bản (cache npm cũ?), chạy lại lần {n + 1}: --prefer-online"
          + (" + registry chính thức" if cach["env"] else ""), file=sys.stderr)
    return True


def _bao_loi(sess, loi):
    if sess.get("state") not in ("done", "error"):
        sess.update(state="error", error=loi)


def _dieu_phoi(sid):
    sess = zl._sessions.get(sid)
    if not sess:
        return
    if not _chuan_bi(sess):
        _bao_loi(sess, sess.get("loi_cuoi") or loi_de_hieu(sess.get("nhat_ky", "")))
        return
    lan, khong_qr = 0, 0
    while True:
        kq = _mot_luot(sess)
        if kq == "xong" or sess.get("state") in ("done", "error"):
            return
        if kq == "khong_qr":
            khong_qr += 1
            if khong_qr >= LAY_QR_THU:
                _bao_loi(sess, _loi_zalo(sess.get("loi_cuoi", "")))
                return
            time.sleep(2)
            continue
        if kq == "loi" and _thu_lai_npm(sess):
            continue
        lan += 1
        het_gio = time.time() - sess["bat_dau"] > TONG
        if kq == "loi" or het_gio or lan > LAM_MOI_TOI_DA:
            if het_gio or lan > LAM_MOI_TOI_DA:
                _bao_loi(sess, localefmt.chu("Mã QR hết hạn, bấm thử lại", "The QR code expired, press try again"))
            else:
                _bao_loi(sess, sess.get("loi_cuoi") or loi_de_hieu(sess.get("nhat_ky", "")))
            return
        sess["lam_moi"] = lan        # giữ mã cũ trên màn hình tới khi mã mới về
        time.sleep(1)


def _canh(sid):
    """Canh giờ: mã QR đứng quá lâu (chết hoặc bị từ chối trên điện thoại) thì tắt lượt hiện tại để _dieu_phoi tạo mã
    mới; lượt đang chạy quá QR_DAU giây mà chưa ra mã thì tắt để _dieu_phoi thử lại hoặc báo lỗi."""
    while True:
        time.sleep(2)
        sess = zl._sessions.get(sid)
        if not sess or sess.get("state") in ("done", "error"):
            return
        bay_gio = time.time()
        if sess.get("state") == "qr" and sess.get("qr_luc") and bay_gio - sess["qr_luc"] > QR_SONG:
            sess["qr_luc"] = 0.0
            sess["loi_cuoi"] = ""
            sess["buoc_luc"] = bay_gio
            _tat(sess.get("proc"))
        elif sess.get("buoc") == "qr" and not sess.get("qr_luc") and sess.get("buoc_luc") \
                and bay_gio - sess["buoc_luc"] > QR_DAU:
            sess["buoc_luc"] = 0.0
            sess["het_gio_qr"] = True
            _tat(sess.get("proc"))
        if bay_gio - sess["bat_dau"] > TONG + CHUAN_BI_TOI_DA + 30:
            _tat(sess.get("proc"))
            return


def start(label=None):
    zl._sweep()
    if not _npx_goc():
        return {"ok": False, "error": localefmt.chu("Cần cài Node.js 20+ (lệnh npx) trên máy chạy TISA BOT - tải tại nodejs.org",
                                                    "Node.js 20+ (the npx command) must be installed on the machine running TISA BOT - download it at nodejs.org")}
    sid = uuid.uuid4().hex[:10]
    slug = mcp_store._slugify(label or "zalo")
    home = str(STATE_DIR / "connector-home" / f"zalo-{slug}-{sid[:6]}")
    os.makedirs(home, exist_ok=True)
    env = dict(os.environ)
    env["HOME"] = home
    env["USERPROFILE"] = home
    sess = {"state": "starting", "qr": "", "label": (label or "").strip(), "conn_id": "", "error": "", "proc": None,
            "home": home, "ts": time.time(), "bat_dau": time.time(), "env": env, "online": False,
            "buoc": "tai", "buoc_luc": time.time()}
    zl._sessions[sid] = sess
    try:
        threading.Thread(target=_dieu_phoi, args=(sid,), daemon=True).start()
        threading.Thread(target=_canh, args=(sid,), daemon=True).start()
    except RuntimeError as e:
        return {"ok": False, "error": str(e)}
    return {"ok": True, "sid": sid}


_status_goc = zl.status


def status(sid):
    """Như zalo_login.status, kèm `buoc` (đang làm gì, câu cho người dùng) và `cho` (đã chờ bao nhiêu giây) khi chưa có
    mã QR, để màn hình không đứng một câu suốt mấy phút."""
    kq = _status_goc(sid)
    sess = zl._sessions.get(sid)
    if sess and kq.get("state") == "starting":
        kq["cho"] = int(time.time() - sess.get("bat_dau", time.time()))
        if sess.get("buoc") == "qr":
            kq["buoc"] = localefmt.chu("Đang lấy mã QR từ máy chủ Zalo...", "Getting the QR code from the Zalo server...")
        else:
            kq["buoc"] = localefmt.chu("Đang tải bộ đăng nhập Zalo. Lần đầu trên máy này có thể mất 1 đến 3 phút.",
                                       "Downloading the Zalo sign-in tool. The first time on this computer can take 1 to 3 minutes.")
    return kq


def gan():
    """Thay start/status của zalo_login (main.py gọi qua tên module nên thay là ăn ngay)."""
    zl.start = start
    zl.status = status
    zl._SESS_TTL = max(getattr(zl, "_SESS_TTL", 900), TONG + CHUAN_BI_TOI_DA + 300)
