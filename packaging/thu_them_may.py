"""Thử thật lệnh Thêm máy trên một máy trắng (GitHub Actions, .github/workflows/them-may.yml). Chỉ dùng thư viện có sẵn của Python.

Trên cùng một máy: Trạm chạy cục bộ bằng wrangler dev, máy chính A chạy từ mã đang thử (cổng 7810, dữ liệu trong thư mục tạm), rồi dán ĐÚNG lệnh mà
trang Nhiều máy của A đưa ra. Lệnh phải tự cài TISA BOT vào ~/TISABot, tự nối, tự nhận cài đặt và bộ não. Không chạm Trạm thật, không cần khóa nào.
"""
import http.cookiejar, http.server, json, os, shutil, subprocess, sys, threading, time, urllib.parse, urllib.request
from functools import partial
from pathlib import Path

KHO = Path(__file__).resolve().parent.parent
TAM = Path(os.environ.get("RUNNER_TEMP") or "/tmp") / "thu-them-may"
WIN = os.name == "nt"
MK = "mat-khau-may-thu-2026"
TRAM, A, B, TEP = "http://127.0.0.1:8950", "http://127.0.0.1:7810", "http://127.0.0.1:7777", 8951
BD = time.time()
con = []


def noi(chu):
    print(f"[{time.time() - BD:5.0f}s] {chu}", flush=True)


def dung(dk, ten, them=""):
    noi(("ĐẠT   " if dk else "HỎNG  ") + ten)
    if not dk:
        print(str(them)[-6000:], flush=True)
        for f in [TAM / "a.log", TAM / "tram.log", Path.home() / "TISABot/server/tisa.log", Path.home() / ".tisa/them-may/cai.log", *Path.home().glob("TISABot/server/nhieu-may/*.jsonl")]:
            if f.exists():
                print(f"----- {f}\n" + f.read_text(errors="replace")[-3500:], flush=True)
        sys.exit(1)


class Khach:
    def __init__(self, goc):
        self.goc = goc
        self.o = urllib.request.build_opener(urllib.request.ProxyHandler({}), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def goi(self, duong, than=None, cho=60):
        dau = {"origin": self.goc, "content-type": "application/json"}
        r = urllib.request.Request(self.goc + duong, headers=dau, data=None if than is None else json.dumps(than).encode())
        return json.loads(self.o.open(r, timeout=cho).read() or b"{}")

    def vao(self):
        r = urllib.request.Request(self.goc + "/auth/login", data=urllib.parse.urlencode({"username": "admin", "password": MK}).encode())
        return bool(json.loads(self.o.open(r, timeout=30).read()).get("ok"))


def den(ham, ten, cho=120):
    het, loi = time.time() + cho, ""
    while time.time() < het:
        try:
            if ham():
                return dung(True, ten)
        except (OSError, ValueError, KeyError) as e:
            loi = repr(e)
        time.sleep(1)
    dung(False, ten, loi)


def nen(lenh, log, **k):
    con.append(subprocess.Popen(lenh, stdin=subprocess.DEVNULL, stdout=open(TAM / log, "ab"), stderr=subprocess.STDOUT, **k))


def song(goc, duong="/health"):
    return urllib.request.urlopen(goc + duong, timeout=4).status == 200


def chinh():
    shutil.rmtree(TAM, ignore_errors=True)
    tt = TAM / "a"
    nao = TAM / "a-nao/Brain Default"
    for d in (tt / "kich_hoat", nao / "Memory", nao / "skills/ky-nang-thu", TAM / "tram"):
        d.mkdir(parents=True)
    (tt / "kich_hoat/may_chu.json").write_text('{"la_may_chu": true}')
    (nao / "Memory/tri-nho-thu.md").write_text("trí nhớ của máy chính", encoding="utf-8")
    (nao / "skills/ky-nang-thu/SKILL.md").write_text("kỹ năng thử", encoding="utf-8")

    (KHO / ".env").write_text(f"TISA_ADMIN_USER=admin\nTISA_ADMIN_PASSWORD={MK}\n")       # như máy cài thật: mật khẩu nằm trong .env và đi theo gói

    # Trạm: đúng mã thật, D1 và R2 giả lập trong máy
    (TAM / "tram/tram-tisa.js").write_bytes((KHO / "tram/tram-tisa.js").read_bytes())
    (TAM / "tram/wrangler.toml").write_text('name = "tram-tisa"\nmain = "tram-tisa.js"\ncompatibility_date = "2026-10-01"\n[vars]\nTHU_NOI_BO = "1"\nQUAN_TRI = "qt-thu"\n'
        '[[d1_databases]]\nbinding = "DB"\ndatabase_name = "x"\ndatabase_id = "00000000-0000-0000-0000-000000000001"\n[[r2_buckets]]\nbinding = "KHO"\nbucket_name = "kho-thu"\n')
    nen(["npx.cmd" if WIN else "npx", "--yes", "wrangler@4", "dev", "--local", "--ip", "127.0.0.1", "--port", "8950"], "tram.log", cwd=TAM / "tram", env={**os.environ, "CI": "1", "WRANGLER_SEND_METRICS": "false"})
    may = http.server.ThreadingHTTPServer(("127.0.0.1", TEP), partial(type("Im", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}), directory=str(KHO)))
    threading.Thread(target=may.serve_forever, daemon=True).start()
    nguon = f"http://127.0.0.1:{TEP}/packaging"

    nen([sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", "7810"], "a.log", cwd=KHO / "server", env={
        **os.environ, "TISA_STATE_DIR": str(tt), "BRAINS_DIR": str(TAM / "a-nao"), "TISA_PORT": "7810", "TISA_NGUON_CAI": nguon,
        "TISA_KHOA_TEP": "1", "DOI_QUAN_HOME": str(TAM / "dq"), "DOI_QUAN_ENV": str(TAM / "dq/.env"), "TISA_KICH_HOAT_MAY_ID": "may-chinh-thu", "PYTHONUTF8": "1"})
    den(lambda: song(TRAM, "/_tram/api/chao"), "Trạm thử chạy", 180)
    den(lambda: song(A), "máy chính A chạy", 180)
    a = Khach(A)
    dung(a.vao(), "đăng nhập máy A")
    dung(a.goi("/tisa-nhieu-may/api/noi-tram", {"tram": TRAM, "quan_tri": "qt-thu", "mat_khau": MK}).get("ok"), "máy A bật Nhiều máy")
    for i in range(120):
        for rel, nd in ((f"skills/ky-nang-thu/Tài liệu hướng dẫn cho người mới/Phần {i % 7} chăm sóc khách/tệp số {i}.md", f"kỹ năng {i}"), (f"04-ket-qua/2026-12/bài số {i}.md", f"kết quả {i}")):
            (nao / rel).parent.mkdir(parents=True, exist_ok=True)
            (nao / rel).write_text(nd, encoding="utf-8")
    dung(a.goi("/tisa-nhieu-may/api/chon", {"bo": ["ket_qua", "cong_su"]}).get("bo") == ["ket_qua"], "bỏ chọn kết quả đã làm, phần bắt buộc không bỏ được")
    lenh = a.goi("/tisa-nhieu-may/api/them-may", {})["moi"]["lenh"]["win" if WIN else "mac"]
    dung(not (Path.home() / "TISABot").exists(), "máy này chưa có TISA BOT")

    # Nút Bật Nhiều máy: công cụ của Cloudflare đưa ra được trang xin quyền trên hệ này. Có link là dừng, không đăng nhập.
    sys.path.insert(0, str(KHO / "server"))
    import tisa_cf_dang_nhap as cfd
    cfd.mo_trinh_duyet = lambda url: None
    ph = cfd.Phien(TAM / "cf")
    try:
        ph.dang_nhap(dung=lambda: bool(ph.link))
    except cfd.LoiDangNhap as e:
        dung(ph.link.startswith("https://dash.cloudflare.com/oauth2/"), "nút Bật mở được trang xin quyền Cloudflare", e)
    shutil.rmtree(TAM / "cf", ignore_errors=True)

    env = {**os.environ, "TISA_NGUON_CAI": nguon}
    t = time.time()
    if WIN:                 # như người dùng: mở PowerShell, dán, Enter
        (TAM / "dan.ps1").write_text(lenh + "\n", encoding="ascii")
        r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(TAM / "dan.ps1")], stdin=subprocess.DEVNULL, stdout=open(TAM / "dan.log", "wb"), stderr=subprocess.STDOUT, env=env, timeout=2700)
    else:
        r = subprocess.run(["/bin/bash", "-c", lenh], stdin=subprocess.DEVNULL, stdout=open(TAM / "dan.log", "wb"), stderr=subprocess.STDOUT, env=env, timeout=2700)
    chu = (TAM / "dan.log").read_bytes().decode("utf-8", "replace")
    print(chu, flush=True)
    noi(f"lệnh kết thúc, mã {r.returncode}, {time.time() - t:.0f} giây")
    dung(r.returncode == 0 and "XONG. TISA BOT" in chu, "lệnh chạy tới hết")
    # Máy nhanh thì có chặng trôi qua trước khi kịp in, nên chỉ cần thấy một chặng bất kỳ.
    chang = ("Dang noi voi may chinh", "Dang tai cong su", "Dang mo goi cai dat", "Dang khoi dong lai de dung cai dat moi") if WIN else (
        "Đang nối với máy chính", "Đang tải cộng sự", "Đang mở gói cài đặt", "Đang khởi động lại để dùng cài đặt mới")
    dung(any(c in chu for c in chang) and not any(c in chu for c in ("Ä", "áº", "á»", "\ufffd")), "chữ báo tiến độ đọc được, không vỡ dấu")
    den(lambda: Khach(B).goi("/tisa-nhieu-may/nhan/tu-ghep").get("gd") == "xong", "máy mới nhận đủ cài đặt", 60)
    b = Khach(B)
    dung(b.vao(), "vào máy mới bằng mật khẩu của máy chính")
    nb = Path.home() / "TISABot/brains/Brain Default"
    dung((nb / "Memory/tri-nho-thu.md").is_file() and len(list((nb / "skills/ky-nang-thu").rglob("tệp số *.md"))) == 120, "vừa vào đã có đủ trí nhớ, kỹ năng, không phải đợi")
    den(lambda: (nb / "Memory/tri-nho-thu.md").read_text(encoding="utf-8") == "trí nhớ của máy chính" and (nb / "skills/ky-nang-thu/SKILL.md").exists(), "bộ não đã về máy mới")
    den(lambda: any(m["he"] == ("windows" if WIN else "mac") and not m["ban"].startswith("Đang") for m in a.goi("/tisa-nhieu-may/api/tinh-trang")["may"] if m["dang_bat"] and m["id"] != a.goi("/tisa-nhieu-may/api/tinh-trang")["may_id"]), "máy A thấy máy mới đã xong")
    (nb / "Memory/viet-o-may-moi.md").write_text("từ máy mới", encoding="utf-8")

    def ve():
        for k in (b, a):
            k.goi("/tisa-nhieu-may/api/dong-bo", {})
        time.sleep(2)
        return (nao / "Memory/viet-o-may-moi.md").exists()
    den(ve, "ghi ở máy mới thì về máy A", 90)
    dung(not list((nb / "04-ket-qua").glob("2026-12/bài số *.md")), "kết quả bỏ chọn không sang máy mới")
    a.goi("/tisa-nhieu-may/api/chon", {"bo": []})
    den(lambda: len(list((nb / "04-ket-qua/2026-12").glob("bài số *.md"))) == 120, "chọn lại thì kết quả tự sang", 240)
    dung(not [x for g in (nb, nao) for x in (g / "_xung-dot").rglob("*.md") if (g / "_xung-dot").exists()], "không có tệp trùng sửa")
    if WIN:                 # dán trong Command Prompt cũng hiểu lệnh, và máy đã trong nhóm thì không làm hỏng gì
        (TAM / "dan.bat").write_text("@echo off\r\n" + lenh + "\r\n", encoding="ascii")
        r = subprocess.run(["cmd", "/c", str(TAM / "dan.bat")], stdin=subprocess.DEVNULL, env=env, timeout=300, capture_output=True)
    else:
        r = subprocess.run(["/bin/bash", "-c", lenh], stdin=subprocess.DEVNULL, env=env, timeout=300, capture_output=True)
    ra = (r.stdout + r.stderr).decode("utf-8", "replace")
    dung("Nhieu may roi" in ra or "Nhiều máy rồi" in ra, "dán lại lệnh cũ: báo đã ở trong nhóm", ra)
    dung(song(B), "máy mới vẫn chạy")
    noi("XONG")


try:
    chinh()
finally:
    for p in con:
        if WIN:
            subprocess.run(["taskkill", "/PID", str(p.pid), "/T", "/F"], capture_output=True)
        else:
            p.terminate()
