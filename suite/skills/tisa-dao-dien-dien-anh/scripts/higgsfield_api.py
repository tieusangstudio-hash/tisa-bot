#!/usr/bin/env python3
"""Quay Happy Wan bằng API của Higgsfield (đường dự phòng khi không đi MCP). Ví API tính bằng đô la, tách khỏi credit trên web.

Dùng:
    python higgsfield_api.py kiem                                           # đã có khóa chưa (không in khóa)
    python higgsfield_api.py gia  phan-canh.json [--clip c1,c2]             # ước lượng theo bảng giá công khai, không cần khóa
    python higgsfield_api.py quay phan-canh.json --clip c1 --tran 0.9       # quay MỘT clip, không vượt quá số đô la chủ đã duyệt
    python higgsfield_api.py cho  phan-canh.json                            # lấy tiếp clip đang chạy dở, không tạo thêm

`quay` làm lần lượt: tải ảnh và giọng lên, hỏi giá thật, dừng nếu vượt --tran, gửi, chờ, tải về clip/<ma>.mp4.
Mã việc ghi vào prompts/api-viec.json TRƯỚC khi gửi. Mất mạng thì chạy lại đúng lệnh cũ: cùng một mã nên không bị trừ tiền hai lần.
Quay lại bản khác của clip đã xong phải thêm --lam-lai.
Khóa: biến HF_API_KEY_ID, HF_API_KEY_SECRET, hoặc mục tisa-bot-higgsfield-api trong kho khóa của TISA BOT (trường key_id, key_secret).
"""
import argparse
import hashlib
import json
import mimetypes
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import soat_loi_thoai as ST  # noqa: E402
import viet_prompt as VP  # noqa: E402

GOC = "https://api.higgsfield.ai"
# Đô la mỗi giây, bảng công khai ở docs.higgsfield.ai xem ngày 23/12/2026. Chỉ để ước lượng.
GIA = {"happy_wan": {"480p": .05, "720p": .10, "1080p": .20}, "happy_wan_prime": {"480p": .068, "720p": .14, "1080p": .28, "4k": .459}}
XONG = {"completed", "failed", "nsfw", "canceled"}
NOI_TIM = ("", "anh-goc", "storyboard", "giong/gui", "giong", "prompts")
LOI_HTTP = {400: "tham số hoặc tệp bị từ chối", 401: "khóa API sai hoặc đã xóa", 403: "ví API không đủ tiền, chủ nạp ở console.higgsfield.ai",
            404: "không thấy model hoặc việc này trong tài khoản", 422: "tham số không hợp lệ, hoặc mã việc cũ đi với nội dung mới",
            423: "model đang tạm khóa", 429: "hàng chờ của tài khoản đang đầy", 503: "model chưa sẵn sàng"}


class LoiGoi(Exception):
    def __init__(self, ma, chu):
        super().__init__(chu)
        self.ma = ma


def dung(s, ma=1):
    print("LỖI:", s)
    raise SystemExit(ma)


def goc():
    """Chỉ cho đổi địa chỉ về máy này, để chạy thử. Khóa không bao giờ gửi đi nơi khác."""
    x = os.environ.get("HF_API_BASE", "")
    return x.rstrip("/") if x and urllib.parse.urlparse(x).hostname == "127.0.0.1" else GOC


def khoa():
    a, b = os.environ.get("HF_API_KEY_ID", "").strip(), os.environ.get("HF_API_KEY_SECRET", "").strip()
    if a and b:
        return a, b
    for p in [*HERE.parents, Path.home() / "TISABot"]:
        if (p / "server/tisa_keychain.py").exists():
            sys.path.insert(0, str(p / "server"))
            try:
                import tisa_keychain as KC
                d = json.loads(KC.doc("tisa-bot-higgsfield-api") or "{}")
                if d.get("key_id") and d.get("key_secret"):
                    return d["key_id"].strip(), d["key_secret"].strip()
            except Exception:
                pass
            break
    return None


def goi(duong, than=None, them=None, kieu=None):
    k = khoa()
    if not k:
        dung("chưa có khóa API Higgsfield. Xem mục Quay bằng API ở references/10-mcp-va-api.md.", 3)
    u = duong if duong.startswith("http") else goc() + duong
    if urllib.parse.urlparse(u).hostname != urllib.parse.urlparse(goc()).hostname:
        dung("địa chỉ lạ, không gửi khóa tới đó: " + str(urllib.parse.urlparse(u).hostname))
    r = urllib.request.Request(u, data=None if than is None else json.dumps(than, ensure_ascii=False).encode(), method=kieu or ("GET" if than is None else "POST"),
                               headers={"Authorization": f"Key {k[0]}:{k[1]}", "Content-Type": "application/json", "Accept": "application/json", "User-Agent": "dao-dien/1.0", **(them or {})})
    try:
        with urllib.request.urlopen(r, timeout=60) as f:
            return json.loads(f.read() or b"{}")
    except urllib.error.HTTPError as e:
        chu = e.read().decode(errors="replace")[:300]
        raise LoiGoi(e.code, f"{e.code} {LOI_HTTP.get(e.code, 'lỗi máy chủ')}. {chu}") from None
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise LoiGoi(0, f"mất kết nối: {getattr(e, 'reason', e)}") from None


def ghi(p, d):
    p.parent.mkdir(parents=True, exist_ok=True)
    t = p.with_suffix(".tam")
    t.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    t.replace(p)


def doc(p):
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}


def tim(phim, ten):
    for n in NOI_TIM:
        if (phim / n / ten).is_file():
            return phim / n / ten
    return None


def sang_wav(p):
    """API chỉ nhận âm thanh WAV."""
    ff = shutil.which("ffmpeg")
    if not ff:
        try:
            import imageio_ffmpeg
            ff = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            dung("không thấy ffmpeg để đổi giọng sang WAV. Chạy bằng Python của TISA BOT.")
    ra = Path(tempfile.mkdtemp()) / (p.stem + ".wav")
    subprocess.run([ff, "-v", "error", "-y", "-i", str(p), "-ac", "1", "-ar", "44100", str(ra)], check=True)
    return ra


def tai_len(p, so, f_so):
    """Trả link dùng được. Tệp không đổi và mới tải trong 6 giờ thì dùng lại link cũ."""
    dau = hashlib.sha256(p.read_bytes()).hexdigest()[:24]
    cu = so.get(dau)
    if cu and time.time() - cu["luc"] < 6 * 3600:
        return cu["link"]
    q = sang_wav(p) if p.suffix.lower() in (".mp3", ".m4a", ".aac") else p
    loai = {".wav": "audio/wav", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}.get(q.suffix.lower()) or mimetypes.guess_type(q.name)[0]
    r = goi("/files/generate-upload-url", {"content_type": loai})
    put = urllib.request.Request(r["upload_url"], data=q.read_bytes(), method="PUT", headers=r.get("upload_headers") or {"Content-Type": loai})   # không kèm khóa
    try:
        with urllib.request.urlopen(put, timeout=300) as f:
            f.read()
    except OSError as e:
        dung(f"không tải lên được {p.name}: {e}. Chưa tạo clip, chưa tốn tiền.")
    so[dau] = {"tep": p.name, "link": r["public_url"], "luc": int(time.time())}
    ghi(f_so, so)
    return r["public_url"]


def dung_than(d, c, phim):
    """(điểm gọi, thân yêu cầu chưa có link, danh sách tệp)."""
    loi, nhac = [], []
    prompt, med = VP.viet(d, c, loi, nhac, phim / "giong/gui")
    if float(c["giay"]) != int(float(c["giay"])):
        loi.append(f"{c['ma']}: dài {c['giay']} giây, phải là số giây tròn.")
    l2, _, _ = ST.soat([t for t in ST.doc_json(phim / d["_tep"]) if t["clip"] == c["ma"]], d.get("ten_hang", ""))
    loi += l2 + [x for x in ST.doi_chieu(phim / d["_tep"]) if x.startswith(c["ma"] + " ")]
    for ten, _ in med:
        if not tim(phim, ten):
            loi.append(f"{c['ma']}: không thấy tệp {ten} trong thư mục phim.")
    if loi:
        dung("chưa quay được:\n" + "\n".join(loi))
    mo = d.get("mo_hinh", "happy_wan")
    if mo not in GIA:
        dung(f"model {mo} chưa có đường API trong công cụ này.")
    than = {"prompt": prompt, "duration": int(float(c["giay"])), "resolution": d.get("do_net", "480p"), "aspect_ratio": d["khung"], "generate_audio": True}
    diem = f"/alibaba/{mo.replace('_', '-')}/" + ("reference-to-video" if med else "text-to-video")
    return diem, than, med


def cho_xong(v, ma, viec, f_viec, phim, tran_phut=40):
    """Hỏi thăm tới khi xong rồi tải về. Không bao giờ gửi việc mới."""
    nghi, het = 2.0, time.time() + tran_phut * 60
    while True:
        try:
            r = goi(v["status_url"])
            v["trang_thai"] = r.get("status")
            ghi(f_viec, viec)
        except LoiGoi as e:
            if e.ma in (401, 404):
                dung(str(e))
            r = {}
        if r.get("status") in XONG:
            break
        if time.time() > het:
            print(f"{ma}: vẫn đang chạy ({v.get('trang_thai')}). Lát nữa chạy lệnh `cho`, đừng quay lại.")
            return 4
        time.sleep(nghi)
        nghi = min(nghi * 1.5, 10)
    if r["status"] != "completed":
        print(f"LỖI: {ma} kết thúc bằng {r['status']}: {r.get('error') or 'không nói lý do'}. Theo tài liệu Higgsfield thì việc này không bị trừ tiền.")
        return 1
    ra = phim / "clip" / f"{ma}.mp4"
    ra.parent.mkdir(exist_ok=True)
    if ra.exists() and v.get("tai_ve") != ra.name:
        ra.rename(ra.with_name(f"{ma}-cu-{time.strftime('%H%M%S')}.mp4"))      # giữ bản trước
    tam = ra.with_suffix(".tam")
    try:
        with urllib.request.urlopen(urllib.request.Request(r["video"]["url"], headers={"User-Agent": "dao-dien/1.0"}), timeout=300) as f, open(tam, "wb") as g:
            shutil.copyfileobj(f, g)
    except OSError as e:
        print(f"LỖI: {ma} đã quay xong nhưng chưa tải về được: {e}. Chạy lệnh `cho` để tải lại, không tốn thêm.")
        return 4
    tam.replace(ra)
    v["tai_ve"] = ra.name
    ghi(f_viec, viec)
    print(f"{ma}: xong, đã tải về {ra}. Giá báo lúc gửi {v.get('usd', '?')} đô la.")
    return 0


def quay(d, c, phim, tran, lam_lai):
    ma, pr = c["ma"], phim / "prompts"
    f_viec, f_so = pr / "api-viec.json", pr / "api-media.json"
    viec, so = doc(f_viec), doc(f_so)
    v = viec.get(ma)
    if v and v.get("request_id") and not lam_lai:
        if v.get("tai_ve") or v.get("trang_thai") in ("failed", "nsfw", "canceled"):
            dung(f"{ma} đã có kết quả ({v.get('tai_ve') or v['trang_thai']}). Muốn quay bản khác thì chủ duyệt thêm tiền rồi thêm --lam-lai.")
        print(f"{ma}: đang chạy từ trước, chờ tiếp.")
        return cho_xong(v, ma, viec, f_viec, phim)
    if v and v.get("request_id") and lam_lai and v.get("trang_thai") not in XONG:
        dung(f"{ma} lần trước chưa xong, chưa được quay thêm. Chạy lệnh `cho` trước.")
    if v and not v.get("request_id"):
        print(f"{ma}: lần gửi trước chưa rõ có tới nơi không. Gửi lại đúng nội dung cũ, cùng mã, nên không trừ tiền hai lần.")
    else:
        diem, than, med = dung_than(d, c, phim)
        for khoa_than, vai in (("image_urls", "image_references"), ("audio_urls", "audio_references")):
            ds = [tai_len(tim(phim, t), so, f_so) for t, r in med if r == vai]
            if ds:
                than[khoa_than] = ds
        usd = float(goi("/estimate" + diem, than)["usd"])
        print(f"{ma}: {than['duration']} giây {than['resolution']}, giá thật {usd:g} đô la, chủ duyệt tối đa {tran:g}.")
        if usd > tran + 1e-9:
            dung(f"giá {usd:g} đô la vượt mức đã duyệt {tran:g}. Chưa gửi, chưa tốn gì. Báo lại chủ.", 5)
        if v:
            viec.setdefault("_cu", []).append(v)
        v = viec[ma] = {"ma_chong_trung": str(uuid.uuid4()), "diem": diem, "than": than, "usd": usd, "luc": time.strftime("%Y-%m-%d %H:%M")}
        ghi(f_viec, viec)
    if float(v["usd"]) > tran + 1e-9:
        dung(f"việc đang chờ gửi lại có giá {v['usd']} đô la, vượt mức đã duyệt {tran:g}.", 5)
    try:
        r = goi(v["diem"], v["than"], {"Idempotency-Key": v["ma_chong_trung"]})
    except LoiGoi as e:
        if 400 <= e.ma < 500:                   # bị từ chối trước khi nhận việc: không tốn tiền, bỏ mã để lần sau dựng lại
            viec.pop(ma)
            ghi(f_viec, viec)
            dung(f"Higgsfield không nhận: {e}")
        dung(f"{e}\nChưa rõ việc đã tới nơi chưa. Chạy lại đúng lệnh này, không thêm --lam-lai.", 4)
    v.update(request_id=r["request_id"], status_url=r["status_url"], trang_thai=r.get("status"))
    ghi(f_viec, viec)
    print(f"{ma}: đã gửi, mã {r['request_id']}.")
    return cho_xong(v, ma, viec, f_viec, phim)


def main():
    p = argparse.ArgumentParser(description="Quay Happy Wan bằng API Higgsfield.")
    p.add_argument("viec", choices=["kiem", "gia", "quay", "cho"])
    p.add_argument("tep", type=Path, nargs="?")
    p.add_argument("--clip", default="")
    p.add_argument("--tran", type=float, help="số đô la tối đa chủ đã duyệt cho clip này")
    p.add_argument("--lam-lai", action="store_true")
    o = p.parse_args()
    if o.viec == "kiem":
        print("Đã có khóa API Higgsfield." if khoa() else "Chưa có khóa API Higgsfield.")
        return 0 if khoa() else 3
    if not o.tep:
        dung("thiếu phan-canh.json.")
    phim = o.tep.resolve().parent
    d = json.loads(o.tep.read_text(encoding="utf-8"))
    d["_tep"] = o.tep.name
    chon = [x.strip() for x in o.clip.split(",") if x.strip()]
    la = [x for x in chon if x not in {c["ma"] for c in d["clip"]}]
    if la:
        dung("không có clip " + ", ".join(la))
    ds = [c for c in d["clip"] if not chon or c["ma"] in chon]
    if o.viec == "gia":
        g = GIA.get(d.get("mo_hinh", "happy_wan"), {}).get(d.get("do_net", "480p"))
        if not g:
            dung("chưa có giá cho model và độ nét này.")
        for c in ds:
            print(f"{c['ma']}: {c['giay']} giây × {g:g} = {float(c['giay']) * g:.2f} đô la")
        tong = sum(float(c["giay"]) for c in ds) * g
        print(f"Tổng khoảng {tong:.2f} đô la, chừa làm lại thành {tong * 1.3:.2f}. Giá bảng ngày 23/12/2026, chưa phải giá thật; `quay` hỏi giá thật trước khi gửi.")
        return 0
    if o.viec == "quay":
        if len(ds) != 1 or not chon:
            dung("mỗi lần quay một clip, ghi rõ --clip.")
        if not o.tran or o.tran <= 0:
            dung("thiếu --tran: số đô la chủ đã duyệt cho clip này.")
        return quay(d, ds[0], phim, o.tran, o.lam_lai)
    f_viec = phim / "prompts/api-viec.json"
    viec, ma_ra, co = doc(f_viec), 0, False
    for ma, v in viec.items():
        if ma != "_cu" and v.get("request_id") and not v.get("tai_ve") and v.get("trang_thai") not in ("failed", "nsfw", "canceled") and (not chon or ma in chon):
            co = True
            ma_ra = max(ma_ra, cho_xong(v, ma, viec, f_viec, phim))
    if not co:
        print("Không có clip nào đang chạy.")
    return ma_ra


if __name__ == "__main__":
    try:
        sys.exit(main())
    except LoiGoi as e:
        dung(str(e))
