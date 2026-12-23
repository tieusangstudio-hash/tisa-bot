"""Bản thử: thêm MỘT TISA BOT nữa trên cùng máy để thử, không đụng bản đang dùng (V5.08, chủ hỏi 23/12/2026).

Mỗi máy vẫn chỉ có một bản CHÍNH: bản chính giữ Zalo, chatbot, lịch, đăng nhập. Bản thử nằm trọn trong ~/TISABot-thu: nhà riêng, dữ liệu
riêng, cổng riêng, bảng Đội Quân riêng, trình duyệt riêng. Lúc đầu trống trơn. Chỉ mang sang mật khẩu mở máy và khóa API của AI (khóa dán tay
dùng ở hai nơi không sao). KHÔNG mang lượt đăng nhập nào (HeyGen, ChatGPT, Zalo...), vì dùng chung một lượt là hai bản thay nhau văng.

Bản thử không tự chạy khi mở máy, không có đường khởi động lại hay cập nhật nào chạm tới bản chính. Gỡ là xóa thư mục, bản chính không đổi.

Chạy trong bản chính: gan(), cai(), mo(), dung(), go(). Chạy cho bản thử: `python tisa_ban_thu.py giu <thư mục>` (canh, chạy lại khi cần).
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

from fastapi import Request

ROOT = Path(__file__).resolve().parent.parent
STATE_DIR = Path(os.getenv("TISA_STATE_DIR") or str(Path(__file__).parent))
NHA = Path(os.getenv("TISA_BAN_THU_THU_MUC") or (Path.home() / "TISABot-thu"))
KHO = "https://github.com/tieusangstudio-hash/tisa-bot.git"
CHAY_LAI = 75                       # mã thoát của "khởi động lại" (tisa_khoi_dong_lai._doi_ca)
CAN_TRONG = 3 * 1024 ** 3           # dung lượng tối thiểu trước khi tạo
_viec = {}
_khoa = threading.Lock()


def la_ban_thu() -> bool:
    return os.getenv("TISA_BAN_THU") == "1"


def ho_tro() -> bool:
    return sys.platform == "darwin"


def _doc(p: Path, mac_dinh=None):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return mac_dinh


def _ghi(p: Path, d) -> None:
    p.parent.mkdir(parents=True, exist_ok=True)
    tam = p.with_name(p.name + ".tmp")
    tam.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    os.chmod(tam, 0o600)
    os.replace(tam, p)


def cau_hinh() -> dict:
    return _doc(NHA / "ban-thu.json", {}) or {}


def _cong_trong(tu: int, den: int) -> int:
    for c in range(tu, den):
        with socket.socket() as s:
            s.settimeout(0.3)
            if s.connect_ex(("127.0.0.1", c)) != 0:
                return c
    raise ValueError("Máy không còn cổng trống cho bản thử. Khởi động lại máy rồi thử lại.")


def _con_song(pid) -> bool:
    try:
        os.kill(int(pid), 0)
        return True
    except (OSError, TypeError, ValueError):
        return False


def _nguoi_canh() -> int:
    """pid của tiến trình canh bản thử đang chạy, 0 nếu không có. Kiểm đúng tên để không nhầm với tiến trình khác trùng số."""
    pid = (_doc(NHA / "dang-chay.json", {}) or {}).get("pid")
    if not _con_song(pid):
        return 0
    try:
        r = subprocess.run(["ps", "-ww", "-o", "command=", "-p", str(pid)], capture_output=True, text=True, timeout=5)
        return int(pid) if "tisa_ban_thu.py" in r.stdout and str(NHA) in r.stdout else 0
    except (OSError, subprocess.SubprocessError):
        return 0


def _khoe(cong) -> bool:
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{cong}/health", timeout=2) as r:
            return r.status == 200
    except Exception:  # noqa: BLE001
        return False


def tinh_trang() -> dict:
    c = cau_hinh()
    co = bool(c.get("xong"))
    chay = bool(_nguoi_canh()) if co else False
    ban = _doc(NHA / "app" / "TISA_BAN.json", {}) or {}
    return {"ok": True, "ho_tro": ho_tro(), "la_ban_thu": la_ban_thu(), "co": co, "dang_chay": chay, "san_sang": chay and _khoe(c.get("cong")),
            "dia_chi": f"http://localhost:{c['cong']}/" if co and c.get("cong") else "", "tao": c.get("tao"), "ban": ("V" + str(ban["hien_tai"])) if ban.get("hien_tai") else "",
            "thu_muc": str(NHA).replace(str(Path.home()), "~", 1), "viec": {k: v for k, v in _viec.items() if k != "luong"}}


# ------------------------------------------------------------------ tạo
def _git(*a, cho=600, o=None):
    return subprocess.run(["git", *a], cwd=str(o) if o else None, capture_output=True, text=True, timeout=cho,
                          env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})


def _lay_ma(app: Path) -> str:
    """Mã nguồn bản mới nhất trên GitHub. Mất mạng thì dùng đúng bản của bản chính. Trả câu ghi chú."""
    kho = KHO
    if (ROOT / ".git").exists():
        r = _git("-C", str(ROOT), "remote", "get-url", "origin", cho=20)
        kho = r.stdout.strip() if r.returncode == 0 and r.stdout.strip() else KHO
        if not (app / ".git").exists():
            shutil.rmtree(app, ignore_errors=True)
            r = _git("clone", "-q", str(ROOT), str(app))
            if r.returncode != 0:
                raise ValueError("Chưa chép được mã nguồn: " + (r.stderr.strip() or "git lỗi")[-200:])
        _git("-C", str(app), "remote", "set-url", "origin", kho, cho=20)
    elif not (app / ".git").exists():
        shutil.rmtree(app, ignore_errors=True)
        r = _git("clone", "-q", "--depth", "1", kho, str(app))
        if r.returncode != 0:
            raise ValueError("Chưa tải được mã nguồn từ GitHub. Kiểm tra mạng rồi thử lại.")
    r = _git("-C", str(app), "fetch", "-q", "origin", "main")
    if r.returncode != 0:
        return "Không vào được GitHub nên bản thử dùng đúng phiên bản của bản chính."
    r = _git("-C", str(app), "reset", "-q", "--hard", "FETCH_HEAD")
    if r.returncode != 0:
        raise ValueError("Chưa đổi được sang bản mới nhất: " + r.stderr.strip()[-200:])
    return ""


def _lay_moi_truong(app: Path) -> None:
    """Chép môi trường Python của bản chính (ổ APFS chép tức thì, không tốn thêm chỗ), sửa lại đường dẫn cho nó đứng riêng."""
    goc, moi = ROOT / ".venv", app / ".venv"
    py = moi / "bin" / "python"
    if not py.exists():
        shutil.rmtree(moi, ignore_errors=True)
        if (goc / "bin" / "python").exists():
            if subprocess.run(["cp", "-c", "-R", str(goc), str(moi)], capture_output=True).returncode != 0:
                shutil.rmtree(moi, ignore_errors=True)
                subprocess.run(["cp", "-R", str(goc), str(moi)], check=True, capture_output=True)
            for f in (moi / "bin").iterdir():           # lệnh pip, uvicorn... ghi cứng đường dẫn bản chính ở dòng đầu
                if f.is_file() and not f.is_symlink():
                    b = f.read_bytes()
                    if str(goc).encode() in b[:4096]:
                        f.write_bytes(b.replace(str(goc).encode(), str(moi).encode()))
        else:
            subprocess.run([sys.executable, "-m", "venv", str(moi)], check=True, capture_output=True)
        dau_cu = hashlib.sha256((ROOT / "requirements.txt").read_bytes()).hexdigest() if (goc / "bin" / "python").exists() and (ROOT / "requirements.txt").exists() else ""
    else:
        dau_cu = _doc(NHA / "thu-vien.json", {}).get("dau") or ""
    # So với thứ đã cài trong chính bản thử, không so với bản chính: bản chính lên phiên bản mới thì bản thử vẫn đang thiếu thư viện mới.
    can = app / "requirements.txt"
    dau = hashlib.sha256(can.read_bytes()).hexdigest()
    if dau != dau_cu or subprocess.run([str(py), "-c", "import fastapi, uvicorn, httpx"], capture_output=True, cwd=str(app)).returncode != 0:
        r = subprocess.run([str(py), "-m", "pip", "install", "-q", "--disable-pip-version-check", "-r", str(can)], capture_output=True, text=True, timeout=1500)
        if r.returncode != 0:
            raise ValueError("Chưa cài đủ thư viện cho bản thử. Kiểm tra mạng rồi thử lại.")
    _ghi(NHA / "thu-vien.json", {"dau": dau})


_KHOA_AI = re.compile(r"(_api_key|_key|_base|_endpoint)$")


def _mang_sang() -> None:
    """Dữ liệu ban đầu của bản thử: mật khẩu mở máy và khóa API của AI. Không mang lượt đăng nhập nào."""
    dich = NHA / "du-lieu"
    if (dich / "settings.json").exists():
        return
    dich.mkdir(parents=True, exist_ok=True)
    cu = _doc(STATE_DIR / "settings.json", {}) or {}
    moi = {}
    a = cu.get("auth") if isinstance(cu.get("auth"), dict) else {}
    if a.get("password_hash"):
        moi["auth"] = {k: a[k] for k in ("username", "password_hash", "salt", "algo", "iterations") if k in a}
    m = cu.get("model") if isinstance(cu.get("model"), dict) else {}
    moi["model"] = {k: v for k, v in m.items() if isinstance(v, str) and v and (_KHOA_AI.search(k) or k == "claude_oauth_token")}
    moi["schedules_off_here"] = False
    if (STATE_DIR / ".secret_key").exists():            # khóa API đang mã hóa bằng khóa này
        shutil.copy2(STATE_DIR / ".secret_key", dich / ".secret_key")
        os.chmod(dich / ".secret_key", 0o600)
    _ghi(dich / "settings.json", moi)


def _lenh_gia(d: Path) -> None:
    d.mkdir(parents=True, exist_ok=True)
    for ten in ("launchctl", "osascript", "security"):
        f = d / ten
        f.write_text("#!/bin/sh\n# bản thử không được chạm %s của máy\nexit 44\n" % ten)
        f.chmod(0o755)


def _bao(pt, chu) -> None:
    _viec.update(phan_tram=pt, chu=chu)


def cai() -> dict:
    """Tạo (hoặc làm mới mã nguồn của) bản thử. Dữ liệu bản thử đang có được giữ."""
    if shutil.disk_usage(str(NHA.parent)).free < CAN_TRONG:
        raise ValueError("Ổ đĩa còn dưới 3 GB. Dọn bớt rồi thử lại.")
    NHA.mkdir(parents=True, exist_ok=True)
    os.chmod(NHA, 0o700)
    c = cau_hinh()
    _bao(10, "Đang lấy phiên bản mới nhất...")
    ghi_chu = _lay_ma(NHA / "app")
    _bao(55, "Đang chuẩn bị môi trường chạy...")
    _lay_moi_truong(NHA / "app")
    _bao(80, "Đang tạo dữ liệu riêng...")
    for x in ("nha", "nao", "dq"):
        (NHA / x).mkdir(exist_ok=True)
    (NHA / "dq" / ".env").touch()
    _lenh_gia(NHA / "lenh")
    _mang_sang()
    c = {"tao": c.get("tao") or time.time(), "ma": c.get("ma") or secrets.token_urlsafe(24), "may_id": c.get("may_id") or "ban-thu-" + secrets.token_hex(8), **{k: c[k] for k in ("cong",) if k in c}, "xong": True}
    _ghi(NHA / "ban-thu.json", c)
    mo()
    return {"ok": True, "chu": ("Bản thử đã chạy. " + ghi_chu).strip()}


# ------------------------------------------------------------------ mở, tắt, gỡ
def mo() -> dict:
    c = cau_hinh()
    if not c.get("xong"):
        raise ValueError("Máy này chưa có bản thử.")
    if not _nguoi_canh():
        # Xin cổng mỗi lần mở: cổng cũ có thể đang bị ứng dụng khác dùng.
        cong = c.get("cong") or 0
        with socket.socket() as s:
            s.settimeout(0.3)
            if not cong or s.connect_ex(("127.0.0.1", cong)) == 0:
                cong = _cong_trong(7820, 7840)
        c.update(cong=cong, bang=_cong_trong(7840, 7860), trinh_duyet=9400, cha=int(os.getenv("TISA_PORT") or 7777))
        _ghi(NHA / "ban-thu.json", c)
        (NHA / "dung-lai").unlink(missing_ok=True)
        subprocess.Popen([str(NHA / "app" / ".venv" / "bin" / "python"), str(NHA / "app" / "server" / "tisa_ban_thu.py"), "giu", str(NHA)],
                         cwd=str(NHA), start_new_session=True, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                         env={k: v for k, v in os.environ.items() if not k.startswith(("TISA_", "BRAINS_DIR", "DOI_QUAN_", "CLAUDE_CONFIG", "CODEX_HOME"))})
    het = time.time() + 120
    while time.time() < het:
        if _khoe(c["cong"]):
            return {"ok": True}
        time.sleep(1)
    raise ValueError("Bản thử chưa lên sau 2 phút. Bấm Tắt rồi mở lại. Bản chính không bị ảnh hưởng.")


def dung() -> dict:
    pid = _nguoi_canh()
    if pid:
        (NHA / "dung-lai").touch()
        het = time.time() + 25
        while _nguoi_canh() and time.time() < het:
            time.sleep(0.3)
        if _nguoi_canh() == pid:
            os.kill(pid, signal.SIGKILL)
    return {"ok": True}


def go() -> dict:
    """Xóa bản thử. Chỉ xóa đúng thư mục có dấu của bản thử."""
    if not cau_hinh().get("ma") and not (NHA / "app").exists():
        return {"ok": True}
    if not (NHA / "ban-thu.json").exists() or NHA.resolve() in (ROOT, Path.home(), ROOT.parent) or ROOT.is_relative_to(NHA.resolve()):
        raise ValueError("Thư mục này không phải bản thử nên TISA BOT không xóa.")
    dung()
    shutil.rmtree(NHA, ignore_errors=True)
    if NHA.exists():
        time.sleep(2)
        shutil.rmtree(NHA, ignore_errors=True)
    if NHA.exists():
        raise ValueError("Chưa xóa hết. Bấm Gỡ lần nữa.")
    return {"ok": True}


def chay_viec(loai: str, ham) -> dict:
    with _khoa:
        if _viec.get("dang_chay"):
            raise ValueError("Đang làm việc trước đó, đợi xong đã.")
        _viec.clear()
        _viec.update(loai=loai, dang_chay=True, phan_tram=3, chu="Đang bắt đầu...", loi="")

    def lam():
        try:
            kq = ham()
            _viec.update(phan_tram=100, chu=kq.get("chu") or "", loi="")
        except ValueError as e:
            _viec.update(loi=str(e))
        except Exception as e:  # noqa: BLE001
            print(f"[bản thử] {loai}: {type(e).__name__}: {e}", file=sys.stderr)
            _viec.update(loi="Chưa làm được, thử lại. Bản chính không bị ảnh hưởng.")
        finally:
            _viec["dang_chay"] = False
    threading.Thread(target=lam, name="tisa-ban-thu", daemon=True).start()
    return {"ok": True}


# ------------------------------------------------------------------ chạy bên bản thử
def moi_truong(n: Path, c: dict) -> dict:
    that = Path.home()
    return {"HOME": str(n / "nha"), "USER": os.getenv("USER", ""), "LOGNAME": os.getenv("LOGNAME", os.getenv("USER", "")), "SHELL": "/bin/zsh",
            "TERM": "xterm-256color", "LANG": "vi_VN.UTF-8", "TZ": os.getenv("TZ", "Asia/Ho_Chi_Minh"), "TMPDIR": os.getenv("TMPDIR", "/tmp"),
            "PATH": os.pathsep.join([str(n / "lenh"), str(that / ".tisa/node/bin"), str(that / ".local/bin"), "/opt/homebrew/bin", "/usr/local/bin",
                                     "/usr/bin", "/bin", "/usr/sbin", "/sbin"]),
            "TISA_STATE_DIR": str(n / "du-lieu"), "BRAINS_DIR": str(n / "nao"), "DOI_QUAN_HOME": str(n / "dq"), "DOI_QUAN_ENV": str(n / "dq/.env"),
            "CLAUDE_CONFIG_DIR": str(n / "nha/.claude"), "CODEX_HOME": str(n / "nha/.codex"),
            "TISA_PORT": str(c["cong"]), "TISA_HOST": "127.0.0.1", "TISA_BOARD_PORT": str(c["bang"]), "TISA_BROWSER_PORT": str(c["trinh_duyet"]),
            "TISA_KHOA_TEP": "1", "TISA_KICH_HOAT_MAY_ID": c["may_id"], "TISA_LAUNCHD_LABEL": "com.tisa.ban-thu-khong-co", "TISA_THU_DOI_CA": "1",
            "TISA_BAN_THU": "1", "TISA_BAN_THU_MA": c["ma"], "TISA_BAN_THU_CHA": str(c["cha"])}


class CookieRieng:
    """Trình duyệt KHÔNG tách cookie theo cổng: đăng nhập bản thử ở localhost:7820 sẽ đè phiên của bản chính ở localhost:7777, chủ bị văng ra
    màn đăng nhập. Bản thử vì vậy dùng cookie mang tên riêng (thu_...), và không nhìn thấy cookie của bản chính."""
    DAU = "thu_"

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope.get("type") not in ("http", "websocket"):
            return await self.app(scope, receive, send)
        giu_lai, dau = [], []
        for k, v in scope.get("headers") or []:
            if k.lower() == b"cookie":
                ds = [x.strip() for x in v.decode("latin-1").split(";")]
                giu_lai += [x[len(self.DAU):] for x in ds if x.startswith(self.DAU)] + [x for x in ds if x.startswith("tisa_lang=")]
            else:
                dau.append((k, v))
        if giu_lai:
            dau.append((b"cookie", "; ".join(giu_lai).encode("latin-1")))

        async def gui(m):
            if m.get("headers"):
                m = {**m, "headers": [(k, self.DAU.encode() + v if k.lower() == b"set-cookie" else v) for k, v in m["headers"]]}
            await send(m)
        await self.app({**scope, "headers": dau}, receive, gui)


def ung_dung():
    """uvicorn gọi hàm này để chạy bản thử: đúng TISA BOT, bọc thêm lớp cookie riêng ở ngoài cùng."""
    import main
    return CookieRieng(main.app)


def giu(n: Path) -> int:
    """Canh bản thử: chạy, tự chạy lại khi nó xin khởi động lại hoặc tự tắt, tắt cả nhóm khi chủ bấm Tắt."""
    _ghi(n / "dang-chay.json", {"pid": os.getpid(), "luc": time.time()})
    (n / "nha" / ".claude").mkdir(parents=True, exist_ok=True)
    (n / "nha" / ".codex").mkdir(parents=True, exist_ok=True)
    nk, hong = n / "nhat-ky.log", []
    if nk.exists() and nk.stat().st_size > 20 * 1024 * 1024:
        os.replace(nk, nk.with_suffix(".cu.log"))
    ma = 0
    while not (n / "dung-lai").exists():
        c = _doc(n / "ban-thu.json", {}) or {}
        with open(nk, "ab") as f:
            p = subprocess.Popen([str(n / "app/.venv/bin/python"), "-m", "uvicorn", "tisa_ban_thu:ung_dung", "--factory", "--host", "127.0.0.1", "--port", str(c["cong"])],
                                 cwd=str(n / "app/server"), env=moi_truong(n, c), stdin=subprocess.DEVNULL, stdout=f, stderr=f, start_new_session=True)
        while p.poll() is None and not (n / "dung-lai").exists():
            time.sleep(0.5)
        if p.poll() is None:
            p.terminate()
            try:
                p.wait(12)
            except subprocess.TimeoutExpired:
                pass
        for tin in (signal.SIGTERM, signal.SIGKILL):        # bảng Đội Quân, trình duyệt của bản thử nằm cùng nhóm
            try:
                os.killpg(p.pid, tin)
                time.sleep(0.6)
            except OSError:
                break
        ma = p.returncode or 0
        if ma != CHAY_LAI:
            hong = [t for t in hong if time.time() - t < 300] + [time.time()]
            if len(hong) >= 5:                              # hỏng liên tục: dừng, không quay vòng tốn máy
                break
            time.sleep(2)
    (n / "dung-lai").unlink(missing_ok=True)
    (n / "dang-chay.json").unlink(missing_ok=True)
    return 0


_quyen = {"luc": 0.0, "duoc": False}


def duoc_dung() -> bool:
    """Bản thử hỏi bản chính trên cùng máy: máy này đang dùng được không. Bản chính tắt thì giữ câu trả lời cũ trong một ngày."""
    if time.time() - _quyen["luc"] < (60 if _quyen["duoc"] else 3):
        return _quyen["duoc"]
    tep = STATE_DIR / "ban-thu-quyen.json"
    try:
        rq = urllib.request.Request(f"http://127.0.0.1:{int(os.getenv('TISA_BAN_THU_CHA') or 7777)}/tisa-ban-thu/quyen",
                                    headers={"authorization": "Bearer " + (os.getenv("TISA_BAN_THU_MA") or "")})
        with urllib.request.urlopen(rq, timeout=1.5) as r:
            duoc = bool(json.loads(r.read()).get("duoc"))
        _ghi(tep, {"luc": time.time(), "duoc": duoc})
    except urllib.error.HTTPError:
        duoc = False
    except Exception:  # noqa: BLE001 - bản chính đang tắt hoặc đang khởi động lại
        d = _doc(tep, {}) or {}
        duoc = bool(d.get("duoc")) and time.time() - float(d.get("luc") or 0) < 86400
    _quyen.update(luc=time.time(), duoc=duoc)
    return duoc


# ------------------------------------------------------------------ gắn vào TISA BOT
def gan(app, chu=None, tai_may=None) -> None:
    import asyncio
    from fastapi.responses import HTMLResponse, JSONResponse
    trang = ROOT / "dashboard" / "tisa-ban-thu.html"
    chu = chu or (lambda r: True)
    tai_may = tai_may or (lambda r: False)

    def loi(e, ma=400):
        return JSONResponse({"ok": False, "error": str(e)}, status_code=ma)

    def cung_goc(request) -> bool:
        o = request.headers.get("origin")
        return not o or re.sub(r"^https?://", "", o) == (request.headers.get("x-forwarded-host") or request.headers.get("host") or "")

    @app.get("/tisa-ban-thu/")
    async def _bt_trang(request: Request):
        try:
            return HTMLResponse(trang.read_text(encoding="utf-8"), headers={"cache-control": "no-cache"})
        except OSError:
            return HTMLResponse("Thiếu trang", status_code=500)

    @app.get("/tisa-ban-thu/quyen")
    async def _bt_quyen(request: Request):
        # Mở công khai (bản thử không có phiên đăng nhập ở đây): chỉ trả lời tiến trình trên chính máy này, kèm đúng mã của bản thử.
        ma = cau_hinh().get("ma") or ""
        if la_ban_thu() or not ma or not tai_may(request) or not secrets.compare_digest(request.headers.get("authorization") or "", "Bearer " + ma):
            return loi("Không có quyền.", 403)
        import tisa_kich_hoat
        return JSONResponse({"ok": True, "duoc": bool(await asyncio.to_thread(tisa_kich_hoat.da_kich_hoat))})

    @app.get("/tisa-ban-thu/api/trang-thai")
    async def _bt_tt(request: Request):
        if not chu(request) or request.scope.get("tisa_nv"):
            return loi("Chỉ chủ máy dùng được phần này.", 403)
        return JSONResponse({**await asyncio.to_thread(tinh_trang), "tai_may": bool(tai_may(request))})

    @app.post("/tisa-ban-thu/api/{viec}")
    async def _bt_viec(viec: str, request: Request):
        if not cung_goc(request) or "application/json" not in (request.headers.get("content-type") or ""):
            return loi("Yêu cầu không đến từ TISA BOT.", 403)
        if not chu(request) or request.scope.get("tisa_nv"):
            return loi("Chỉ chủ máy dùng được phần này.", 403)
        if la_ban_thu():
            return loi("Đây đang là bản thử. Mở bản chính để quản lý bản thử.")
        if not ho_tro():
            return loi("Bản thử hiện mới có trên máy Mac.")

        def lam_moi():
            dung()
            return cai()
        bang = {"cai": cai, "mo": mo, "dung": dung, "go": go, "lam-moi": lam_moi}
        if viec not in bang:
            return loi("Không có việc này.", 404)
        try:
            return JSONResponse(await asyncio.to_thread(chay_viec, viec, bang[viec]))
        except ValueError as e:
            return loi(e)


if __name__ == "__main__":
    if len(sys.argv) == 3 and sys.argv[1] == "giu":
        sys.exit(giu(Path(sys.argv[2])))
    print("Cách dùng: python tisa_ban_thu.py giu <thư mục bản thử>")
    sys.exit(2)
