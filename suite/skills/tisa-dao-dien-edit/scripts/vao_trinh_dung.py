#!/usr/bin/env python3
"""ĐƯA GÓI LỚP VÀO TRÌNH DỰNG VIDEO CỦA TISA BOT — mỗi graphic một lớp sửa được.

Chạy bằng Python của TISA BOT (để dùng đúng hàm lưu dự án của Trình dựng):
    ~/TISABot/.venv/bin/python vao_trinh_dung.py --goi DU_AN/lop --ten "Tên video" [--nguoi "Đạo diễn Edit"] [--da <mã dự án cũ>]
    (Windows: %USERPROFILE%\\TISABot\\.venv\\Scripts\\python.exe; TISA BOT cài chỗ khác thì đặt TISABOT_DIR)

Gói lớp do xuat_lop.py tạo. Dự án ra:
    làn Video  = nen.mp4 (người nói, bố cục, B-roll, graphic toàn màn hình, chuyển cảnh, có giọng)
    làn Hình   = mỗi graphic lớp phủ một khối trong suốt (kéo, phóng to, xoá được) + ảnh bìa ở khung đầu
    làn Chữ 3  = phụ đề từng câu, có mốc từng chữ (karaoke), sửa chữ được
    làn Âm 1   = từng tiếng SFX · làn Âm 2 = nhạc nền
    thư viện   = thêm bản dựng sẵn (thanh-pham.mp4) để so
In ra dòng LINK_CHO_ANH để gửi người dùng mở.
"""
import argparse, json, os, secrets, shutil, sys
from pathlib import Path


def tim_tisabot():
    for p in (os.environ.get("TISABOT_DIR"), Path.home() / "TISABot", Path.home() / "tisa-bot"):
        if p and (Path(p) / "server" / "tisa_video.py").is_file():
            return Path(p)
    sys.exit("Không thấy TISA BOT (thư mục có server/tisa_video.py). Đặt biến TISABOT_DIR tới thư mục TISA BOT.")


def main():
    ap = argparse.ArgumentParser(description="Đưa gói lớp (xuat_lop.py) vào một dự án Trình dựng video TISA BOT")
    ap.add_argument("--goi", required=True, help="thư mục lop/ có lop.json")
    ap.add_argument("--ten", default="Video đạo diễn edit"); ap.add_argument("--nguoi", default="Đạo diễn Edit")
    ap.add_argument("--da", help="mã dự án có sẵn để thay timeline (bỏ trống = tạo dự án mới)")
    ap.add_argument("--cong", default=os.environ.get("TISA_PORT", "7777"))
    x = ap.parse_args()
    goi = Path(x.goi).expanduser().resolve()
    lp = json.loads((goi / "lop.json").read_text("utf-8"))
    goc = tim_tisabot(); sys.path.insert(0, str(goc / "server")); os.chdir(goc / "server")
    import tisa_video as tv  # noqa: E402

    ai = {"id": "cong-su-ai", "ten": x.nguoi[:60]}
    da = tv.doc(x.da) if x.da else tv.du_an_moi("🎬 " + x.ten[:110], "", ai)
    if x.da and "--ten" in sys.argv: da["ten"] = "🎬 " + x.ten[:110]  # làm lại vào dự án cũ: đổi luôn tên cho khớp
    mdir = tv.thu_muc(da["id"]) / "media"; mdir.mkdir(parents=True, exist_ok=True)
    WW, HH = lp["khung"]; tong = float(lp["dai"])
    media = list(da.get("media") or []) if x.da else []
    khoi = []

    def chep(src: Path, loai: str, ten: str, **them) -> dict:
        mid = secrets.token_hex(4); dich = mdir / ("%s%s" % (mid, src.suffix.lower()))
        try:
            os.link(src, dich)
        except OSError:
            shutil.copyfile(src, dich)
        m = {"id": mid, "ten": ten[:150], "file": dich.name, "loai": loai, "dai": 0, "w": 0, "h": 0, "co_am": loai != "anh"}
        m.update(them); media.append(m); return m

    def kid():
        return secrets.token_hex(4)

    pc = lp.get("phong_cach") or "phong cách"
    nen = chep(goi / lp["nen"], "video", "🎞 Người nói + bố cục (%s)" % pc, dai=tong, w=WW, h=HH, co_am=True)
    khoi.append({"id": kid(), "lan": "video", "bd": 0, "dai": round(tong, 3), "media": nen["id"], "cat": 0, "toc": 1, "am": 1, "khung": "day"})
    for l in lp.get("lop") or []:
        src = goi / l["tep"]
        if not src.is_file(): continue
        m = chep(src, "video", "✨ Graphic %s%s" % (l.get("loai") or "", (" · " + l["ten"]) if l.get("ten") else ""), dai=l["dai"],
                 w=int(l.get("w") or 0), h=int(l.get("h") or 0), co_am=False)
        khoi.append({"id": kid(), "lan": "hinh", "bd": l["t"], "dai": l["dai"], "media": m["id"], "x": l["x"], "y": l["y"], "rong": l["rong"],
                     "xoay": 0, "hieu_ung": ""})
    if lp.get("bia") and (goi / lp["bia"]).is_file():
        mb = chep(goi / lp["bia"], "anh", "🖼 Ảnh bìa (khung đầu)", w=WW, h=HH, co_am=False)
        khoi.append({"id": kid(), "lan": "hinh", "bd": 0, "dai": 0.1, "media": mb["id"], "x": 0.5, "y": 0.5, "rong": 1, "xoay": 0, "hieu_ung": ""})
    kc = lp.get("kieu_chu") or {}
    font = {"Anton-Regular": "Anton", "BarlowCondensed-BlackItalic": "Barlow Condensed", "Lora-Bold": "Lora"}.get(kc.get("font"), "Be Vietnam Pro")
    co = int((kc.get("co") or 72) * (0.8 if WW > HH else 0.85))
    for p in lp.get("phu_de") or []:
        khoi.append({"id": kid(), "lan": "chu3", "bd": p["bd"], "dai": max(0.2, p["dai"]), "chu": " ".join(w["w"] for w in p["tu"]), "kieu": "phu_de",
                     "font": font, "dam": 900, "co": co, "mau": "#ffffff", "nen": "", "vien": "#0A0A0A", "bong": True, "x": 0.5, "y": p["y"],
                     "can": "center", "hieu_ung": "", "pd": 1, "nhan": "nen_tu" if kc.get("kieu", "hop") == "hop" else "to_mau",
                     "mau_nhan": kc.get("mau_nhan") or "#FFC400", "rong": 0.84, "tu": p["tu"]})
    sfx_m = {}
    for e in lp.get("sfx") or []:
        src = goi / e["tep"]
        if not src.is_file(): continue
        if e["tep"] not in sfx_m:
            td = tv.tham_do(src); sfx_m[e["tep"]] = chep(src, "am", "🔊 " + src.stem, dai=td.get("dai") or e.get("dai") or 1, sfx=True)
        m = sfx_m[e["tep"]]
        khoi.append({"id": kid(), "lan": "am1", "bd": round(max(0.0, e["t"] + e.get("cat", 0)), 3),
                     "dai": round(min(e.get("dai") or m["dai"] or 1, max(0.1, tong - e["t"])), 3), "media": m["id"], "cat": e.get("cat", 0), "toc": 1,
                     "am": e.get("am", 1)})
    if lp.get("nhac") and (goi / lp["nhac"]).is_file():
        td = tv.tham_do(goi / lp["nhac"])
        m = chep(goi / lp["nhac"], "am", "♪ Nhạc nền (đã chỉnh mức)", dai=td.get("dai") or tong, nhac=True)
        khoi.append({"id": kid(), "lan": "am2", "bd": 0, "dai": round(tong, 3), "media": m["id"], "cat": 0, "toc": 1, "am": 1.0, "nhac": True, "mo_dan": 0})
    if lp.get("thanh_pham") and (goi / lp["thanh_pham"]).is_file():
        chep(goi / lp["thanh_pham"], "video", "🎬 Bản dựng sẵn (để so, không nằm trên timeline)", dai=tong, w=WW, h=HH, co_am=True)
    da2 = dict(da, media=media, khoi=khoi, ti_le="16:9" if WW > HH else "9:16", mat=None, ket=None, mau=None, dep=None)
    da2 = tv.chuan_du_an(da2, da)
    tv.ghi(da2)
    so_hinh = sum(1 for k in khoi if k["lan"] == "hinh")
    print("XONG: dự án %s — %d lớp hình, %d dòng phụ đề, %d SFX, %s nhạc" % (da2["id"], so_hinh, len(lp.get("phu_de") or []), len(lp.get("sfx") or []),
                                                                             "có" if lp.get("nhac") else "không"))
    # Link tương đối: bấm trong ô chat là mở đúng địa chỉ người dùng đang vào TISA BOT (127.0.0.1, IP, tên miền, Cloudflare).
    print("LINK_CHO_ANH (gửi nguyên dòng markdown này, giữ dạng bắt đầu bằng /, không thêm địa chỉ máy): "
          "[Mở dự án trong Trình dựng](/tisa-video/#da=%s)" % da2["id"])


if __name__ == "__main__":
    main()
