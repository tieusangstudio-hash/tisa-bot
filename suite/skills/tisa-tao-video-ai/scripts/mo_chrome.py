# -*- coding: utf-8 -*-
"""Mở Chrome THƯỜNG có cổng gỡ lỗi (CDP) cho một "luồng" (= một tài khoản công cụ), để agent nối vào điều khiển.

Vì sao: Chrome do Playwright tự mở bị Google/Flow nhận ra là trình duyệt tự động và coi như CHƯA đăng nhập.
Mở Chrome bình thường rồi để Playwright `connect_over_cdp` vào thì phiên đăng nhập giữ nguyên, chạy ngầm được,
nhiều tài khoản chạy song song được. Không cần tiện ích (extension) nào. Dùng được cho mọi agent chạy được Python.

Mỗi luồng = một hồ sơ Chrome riêng (mặc định ~/.autovideo/chrome/<tên>) + một cổng riêng (tự cấp từ 9301).
Danh sách luồng lưu ở ~/.autovideo/chrome/luong.json để lần sau gọi đúng tên là mở lại đúng tài khoản.

Ví dụ:
    python mo_chrome.py flow1 --url https://labs.google/fx/tools/flow   # mở luồng flow1, người dùng tự đăng nhập
    python mo_chrome.py flow1 --an          # đăng nhập xong: đẩy cửa sổ ra ngoài màn hình (chạy ngầm)
    python mo_chrome.py flow1 --hien        # đưa cửa sổ về lại màn hình (khi cần người dùng bấm gì đó)
    python mo_chrome.py --liet-ke           # các luồng đã tạo, cổng, đang chạy hay không

Nối vào luồng trong script của agent (in ra sẵn sau khi mở):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        b = pw.chromium.connect_over_cdp("http://127.0.0.1:9301")
        page = b.contexts[0].pages[0]
        ...                                 # thoát khối with = chỉ ngắt kết nối, Chrome vẫn chạy

Cần: Chrome (hoặc Edge) đã cài. `--an`/`--hien` cần thêm `python -m pip install playwright` (không cần tải trình duyệt của Playwright).
"""
from __future__ import annotations

import json
import os
import platform
import shutil
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _chung as C  # noqa: E402

THU_MUC = Path.home() / ".autovideo" / "chrome"
SO_LUONG = THU_MUC / "luong.json"
CONG_DAU = 9301


def tim_chrome():
    """Đường dẫn Chrome, không có thì Edge."""
    he = platform.system()
    if he == "Windows":
        goc = [os.environ.get(k, "") for k in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA")]
        ung = [r"Google\Chrome\Application\chrome.exe", r"Microsoft\Edge\Application\msedge.exe"]
        for u in ung:
            for g in goc:
                p = Path(g) / u
                if g and p.exists():
                    return str(p)
    elif he == "Darwin":
        for p in ("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"):
            if Path(p).exists():
                return p
    for ten in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"):
        p = shutil.which(ten)
        if p:
            return p
    C.loi("không tìm thấy Chrome hay Edge. Cài Chrome rồi chạy lại.")


def doc_so():
    try:
        return json.loads(SO_LUONG.read_text(encoding="utf-8"))
    except Exception:
        return {}


def ghi_so(so):
    THU_MUC.mkdir(parents=True, exist_ok=True)
    SO_LUONG.write_text(json.dumps(so, ensure_ascii=False, indent=2), encoding="utf-8")


def cong_song(cong):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{cong}/json/version", timeout=2) as r:
            return json.loads(r.read().decode("utf-8")).get("Browser", "?")
    except Exception:
        return None


def cac_tab(cong):
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{cong}/json/list", timeout=2) as r:
            return [t.get("url", "") for t in json.loads(r.read().decode("utf-8")) if t.get("type") == "page"]
    except Exception:
        return []


def cap_cong(so):
    da_dung = {v["cong"] for v in so.values()}
    c = CONG_DAU
    while c in da_dung or cong_song(c):
        c += 1
    return c


def mo(ten, luong, url):
    cong, ho_so = luong["cong"], luong["ho_so"]
    if cong_song(cong):
        C.in_(f"Luồng '{ten}' đang chạy sẵn ở cổng {cong}, không mở thêm.")
        return False
    Path(ho_so).mkdir(parents=True, exist_ok=True)
    lenh = [tim_chrome(), f"--user-data-dir={ho_so}", f"--remote-debugging-port={cong}",
            "--no-first-run", "--no-default-browser-check", "--window-size=1500,950"]
    if url:
        lenh.append(url)
    # Tách khỏi tiến trình agent để Chrome vẫn sống khi script/agent thoát
    if platform.system() == "Windows":
        subprocess.Popen(lenh, creationflags=0x00000008 | 0x00000200, close_fds=True)  # DETACHED_PROCESS | NEW_PROCESS_GROUP
    else:
        subprocess.Popen(lenh, start_new_session=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(30):
        time.sleep(0.5)
        if cong_song(cong):
            break
    else:
        C.loi(f"Chrome đã mở nhưng cổng {cong} không phản hồi. Nếu agent chạy trong sandbox (ví dụ Codex), "
              "cho phép nó chạy lệnh ngoài sandbox / toàn quyền rồi thử lại.")
    C.in_(f"Đã mở luồng '{ten}': cổng {cong}, hồ sơ {ho_so}")
    return True


def doi_cua_so(cong, an):
    if not cong_song(cong):
        C.loi(f"cổng {cong} chưa chạy; mở luồng trước.")
    try:
        from playwright.sync_api import sync_playwright
    except Exception:
        C.loi("cần Playwright: python -m pip install playwright")
    with sync_playwright() as pw:
        b = pw.chromium.connect_over_cdp(f"http://127.0.0.1:{cong}")
        ctx = b.contexts[0]
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        s = ctx.new_cdp_session(page)
        wid = s.send("Browser.getWindowForTarget")["windowId"]
        s.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {"windowState": "normal"}})
        vi_tri = {"left": -3000, "top": 0} if an else {"left": 40, "top": 40}
        s.send("Browser.setWindowBounds", {"windowId": wid, "bounds": {**vi_tri, "width": 1500, "height": 950}})
    C.in_("Đã đẩy cửa sổ ra ngoài màn hình (chạy ngầm)." if an else "Đã đưa cửa sổ về màn hình.")


def main():
    ap = C.tao_parser(__doc__)
    ap.add_argument("ten", nargs="?", help="tên luồng, ví dụ flow1 (mỗi tài khoản một tên)")
    ap.add_argument("--url", help="trang mở sẵn khi bật (ví dụ trang công cụ để người dùng đăng nhập)")
    ap.add_argument("--cong", type=int, help=f"cổng gỡ lỗi (mặc định tự cấp từ {CONG_DAU})")
    ap.add_argument("--ho-so", help="thư mục hồ sơ Chrome (mặc định ~/.autovideo/chrome/<tên>)")
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--an", action="store_true", help="đẩy cửa sổ ra ngoài màn hình (chạy ngầm)")
    g.add_argument("--hien", action="store_true", help="đưa cửa sổ về màn hình")
    g.add_argument("--liet-ke", action="store_true", help="liệt kê các luồng đã tạo")
    a = ap.parse_args()

    so = doc_so()
    if a.liet_ke or not a.ten:
        if not so:
            C.in_("Chưa có luồng nào. Mở luồng đầu: python mo_chrome.py flow1 --url <trang công cụ>")
        for ten, v in so.items():
            trang_thai = "ĐANG CHẠY" if cong_song(v["cong"]) else "tắt"
            C.in_(f"{ten:12} cổng {v['cong']}  {trang_thai:9}  {v['ho_so']}")
            for u in cac_tab(v["cong"])[:3]:
                C.in_(f"{'':14}- {u[:90]}")
        return

    luong = so.get(a.ten)
    if luong is None:
        luong = {"cong": a.cong or cap_cong(so), "ho_so": a.ho_so or str(THU_MUC / a.ten)}
    else:
        if a.cong:
            luong["cong"] = a.cong
        if a.ho_so:
            luong["ho_so"] = a.ho_so
    so[a.ten] = luong
    ghi_so(so)

    if a.an or a.hien:
        doi_cua_so(luong["cong"], a.an)
        return
    moi_mo = mo(a.ten, luong, a.url)
    C.in_(f'Nối vào: pw.chromium.connect_over_cdp("http://127.0.0.1:{luong["cong"]}")')
    if moi_mo:
        C.in_("Người dùng tự đăng nhập trong cửa sổ vừa mở; xong thì chạy lại với --an để chạy ngầm.")


if __name__ == "__main__":
    main()
