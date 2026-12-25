"""tisa_cf_dang_nhap.py - lấy quyền Cloudflare bằng MỘT lần bấm Cho phép (V5.11, chủ 25/12/2026: "bấm vô là nó tự làm tự triển khai").

Trước đây muốn dựng Trạm phải có token API: người dùng tự tạo, hoặc nhờ Đạt Đấu Nối mở trình duyệt làm giúp. Giờ dùng wrangler, công cụ chính thức
của Cloudflare: nó mở trang Cloudflare, người dùng bấm Allow, TISA BOT nhận một quyền ngắn hạn để tự dựng Trạm bằng API. Dựng xong là trả quyền
(wrangler logout) và xóa thư mục tạm. Mọi thứ nằm trong một thư mục riêng, KHÔNG đụng lượt đăng nhập wrangler sẵn có của máy.

Không chạy được (máy không có Node, mạng chặn, quá giờ) thì báo LoiDangNhap: trang Nhiều máy chuyển sang nhờ Đạt Đấu Nối thao tác trên trình duyệt."""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

GOI = "wrangler@4"
CHO_LINK = 300          # giây chờ wrangler đưa đường dẫn (lần đầu phải tải công cụ về)
CHO_BAM = 420           # giây chờ người dùng đăng nhập và bấm Allow
_RE_LINK = re.compile(r"https://dash\.cloudflare\.com/oauth2/auth\S+")
_RE_LINK_XA = re.compile(r"https://dash\.cloudflare\.com/oauth2/device/\S+")
_RE_MA = re.compile(r"enter the code:\s+([A-Za-z0-9-]{6,12})\s")


class LoiDangNhap(Exception):
    pass


def tim_npx() -> str:
    ten = "npx.cmd" if os.name == "nt" else "npx"
    for p in (Path.home() / ".tisa" / "node" / "bin" / ten, Path.home() / ".tisa" / "node" / ten):
        if p.is_file():
            return str(p)
    return shutil.which("npx") or ""


def mo_trinh_duyet(url: str) -> None:
    try:
        if sys.platform == "darwin":
            subprocess.Popen(["open", url], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        elif os.name == "nt":
            os.startfile(url)  # noqa: S606 - địa chỉ dash.cloudflare.com, đã qua _RE_LINK
        else:
            subprocess.Popen(["xdg-open", url], stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except OSError:
        pass            # trang Nhiều máy vẫn hiện đường dẫn để bấm


class Phien:
    """Một lượt đăng nhập. dang_nhap() trả quyền dùng một lần; xong() trả lại quyền và dọn sạch."""

    def __init__(self, thu_muc: Path, npx: str = ""):
        self.nha = Path(thu_muc)
        self.npx = npx or tim_npx()
        self.link = self.ma = ""

    def _env(self) -> dict:
        self.nha.mkdir(parents=True, exist_ok=True)
        try:
            os.chmod(self.nha, 0o700)
        except OSError:
            pass
        e = dict(os.environ)
        kho = e.get("npm_config_cache") or (str(Path(e.get("LOCALAPPDATA") or Path.home()) / "npm-cache") if os.name == "nt" else str(Path.home() / ".npm"))
        e.update({"HOME": str(self.nha), "USERPROFILE": str(self.nha), "APPDATA": str(self.nha), "XDG_CONFIG_HOME": str(self.nha / "cau-hinh"),
                  "npm_config_cache": kho, "WRANGLER_SEND_METRICS": "false", "WRANGLER_HIDE_BANNER": "true", "NO_COLOR": "1",
                  "PATH": str(Path(self.npx).parent) + os.pathsep + e.get("PATH", "")})
        for k in ("CLOUDFLARE_API_TOKEN", "CLOUDFLARE_API_KEY", "CLOUDFLARE_EMAIL", "CLOUDFLARE_ACCOUNT_ID", "CF_API_TOKEN"):
            e.pop(k, None)              # khóa sẵn trong môi trường làm wrangler bỏ qua lượt đăng nhập này
        return e

    def _chay(self, *a, cho: int = 90) -> str:
        r = subprocess.run([self.npx, "--yes", GOI, *a], env=self._env(), cwd=str(self.nha), stdin=subprocess.DEVNULL, capture_output=True,
                           text=True, encoding="utf-8", errors="replace", timeout=cho, **_an_cua_so())
        return (r.stdout or "") + "\n" + (r.stderr or "")

    def dang_nhap(self, bao=None, dung=None, tu_xa: bool = False) -> str:
        """`bao(chu, link, ma)` báo tiến độ. `dung()` trả True thì thôi chờ (người dùng bấm Hủy).
        `tu_xa`: trang đang mở từ máy khác (qua tên miền, điện thoại). Lúc đó Cloudflare đưa một mã ngắn, gõ ở trình duyệt nào cũng được."""
        bao = bao or (lambda chu, link="", ma="": None)
        if not self.npx:
            raise LoiDangNhap("Máy này chưa có Node nên chưa mở được trang đăng nhập Cloudflare.")
        bao("Đang chuẩn bị trang đăng nhập Cloudflare...", "")
        try:
            p = subprocess.Popen([self.npx, "--yes", GOI, "login", "--browser=false", *(["--device"] if tu_xa else [])], env=self._env(), cwd=str(self.nha), stdin=subprocess.DEVNULL,
                                 stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace", **_an_cua_so())
        except OSError as e:
            raise LoiDangNhap(f"Không mở được công cụ của Cloudflare ({type(e).__name__}).") from e
        dong: list = []

        def doc():
            for x in p.stdout:
                dong.append(x)
                chu = "".join(dong[-12:])
                if tu_xa:
                    a, b = _RE_LINK_XA.search(chu), _RE_MA.search(chu)
                    if a and b:
                        self.ma, self.link = b.group(1), a.group(0)
                else:
                    m = _RE_LINK.search(x)
                    if m and not self.link:
                        self.link = m.group(0)
        threading.Thread(target=doc, name="tisa-cf-doc", daemon=True).start()
        try:
            het = time.time() + CHO_LINK
            while not self.link:
                if p.poll() is not None or time.time() > het or (dung and dung()):
                    raise LoiDangNhap("Chưa mở được trang đăng nhập Cloudflare.")
                time.sleep(0.4)
            if tu_xa:
                bao("Mở trang Cloudflare, nhập mã này rồi bấm Allow.", self.link, self.ma)
            else:
                bao("Trang Cloudflare vừa mở trên máy này. Đăng nhập (nếu được hỏi) rồi bấm Allow.", self.link)
                mo_trinh_duyet(self.link)
            het = time.time() + CHO_BAM
            while p.poll() is None:
                if time.time() > het or (dung and dung()):
                    raise LoiDangNhap("Chưa thấy bấm Allow trên trang Cloudflare.")
                time.sleep(0.5)
        finally:
            if p.poll() is None:
                _diet(p)
        if p.returncode != 0:
            raise LoiDangNhap("Cloudflare chưa cho phép: " + " ".join("".join(dong[-4:]).split())[:160])
        bao("Đã được phép. Đang dựng...", "")
        try:
            ra = self._chay("auth", "token", "--json")
            d = json.loads(ra[ra.index("{"):ra.rindex("}") + 1])
        except (ValueError, OSError, subprocess.SubprocessError) as e:
            raise LoiDangNhap("Đăng nhập xong nhưng chưa đọc được quyền Cloudflare cấp.") from e
        t = str(d.get("token") or "").strip()
        if not t:
            raise LoiDangNhap("Đăng nhập xong nhưng Cloudflare chưa cấp quyền.")
        return t

    def xong(self) -> None:
        """Trả lại quyền vừa cấp rồi xóa thư mục tạm. Hỏng thì quyền cũng tự hết hạn sau ít giờ."""
        try:
            if self.npx and self.nha.is_dir():
                self._chay("logout", cho=60)
        except (OSError, subprocess.SubprocessError):
            pass
        shutil.rmtree(self.nha, ignore_errors=True)


def _an_cua_so() -> dict:
    return {"creationflags": 0x08000000} if os.name == "nt" else {"start_new_session": True}


def _diet(p) -> None:
    """Tắt cả npx lẫn wrangler nó mở ra (npx là tiến trình cha)."""
    try:
        if os.name == "nt":
            subprocess.run(["taskkill", "/PID", str(p.pid), "/T", "/F"], capture_output=True, timeout=20)
        else:
            import signal
            os.killpg(p.pid, signal.SIGTERM)
        p.wait(timeout=10)
    except Exception:  # noqa: BLE001
        try:
            p.kill()
        except OSError:
            pass
