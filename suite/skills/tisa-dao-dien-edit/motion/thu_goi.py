#!/usr/bin/env python3
"""Thử một bộ graphic gốc: đưa 26 mẫu chung qua khop.py, vẽ bằng ve.mjs, ghép ảnh tổng để soát.
    python motion/thu_goi.py 03-gold-system [--doc] [--nen anh.jpg] [--ra thu-muc]
Ảnh ra: <ra>/<bo>-ngang.jpg (mỗi ô: tên mẫu chung -> mẫu gốc, khung giữa + khung cuối).
Ô ghi "— lõi tự vẽ" nghĩa là khop trả None.
"""
import shutil, argparse, json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

GOC = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(GOC), "scripts"))
import motion_goc as mg  # noqa: E402

MAU = {
    "tieu-de": {"dong1": "1 CÂU LỆNH", "dong2": "= 1 NHÂN SỰ SỐ", "kieu": "toi"},
    "tu-khoa": {"chu": "DEMO 2 TÍNH NĂNG", "icon": "video"},
    "the-viec": {"cot": 2, "muc": [{"chu": "Mở Facebook", "tu": 0.3}, {"chu": "Đăng hội nhóm", "tu": 0.9}, {"chu": "Tìm khách", "tu": 1.5}, {"chu": "Nhắn tin riêng", "tu": 2.1}]},
    "dau-moc": {"chu": "KHÔNG CHẠM MÁY!", "xoay": -7},
    "the-icon": {"icon": "robot", "dong1": "GIAO BỚT VIỆC CHO", "dong2": "AI AGENT"},
    "buoc": {"so": 1, "tieu_de": "Đăng bài tự động", "phu": "LÊN CÁC HỘI NHÓM"},
    "trich-dan": {"dong1": "BẠN DUYỆT", "dong2": "NHÂN SỰ SỐ LÀM", "icon": "bat-tay"},
    "checklist": {"tieu_de": "XONG MỖI NHÓM", "muc": [{"chu": "Kiểm tra bài đã lên", "tu": 0.5}, {"chu": "Tự chuyển nhóm tiếp", "tu": 1.4}, {"chu": "Ghi nhật ký", "tu": 2.2}]},
    "so-do-nhanh": {"icon": "nao", "nhanh": [{"chu": "Nội dung"}, {"chu": "Video"}, {"chu": "Quảng cáo"}, {"chu": "Tư vấn"}]},
    "the-nhom": {"nhan": "AGENT", "tieu_de": "NỘI DUNG", "muc": [{"chu": "Viết bài", "tu": .5}, {"chu": "Thiết kế hình", "tu": 1.1}, {"chu": "Lên lịch Fanpage", "tu": 1.7}]},
    "dem-so": {"tu_so": 0, "den_so": 90, "don_vi": "%", "nhan": "việc lặp lại giao cho AI"},
    "so-sanh": {"hien_tu": 1.2, "trai": {"tieu_de": "CHATBOT", "muc": ["Chỉ trả lời"]}, "phai": {"tieu_de": "TISA BOT", "muc": ["Điều khiển trình duyệt", "Cầm chuột, gõ phím", "Bấm nút như người thật"]}},
    "ten-chuc-danh": {"ten": "TIÊU SANG", "chuc_danh": "Founder Học Viện TISA"},
    "mui-ten": {"chu": "BẤM VÀO ĐÂY", "huong": "xuong"},
    "bieu-do-cot": {"tieu_de": "THỜI GIAN MỖI NGÀY", "don_vi": "h", "cot": [{"nhan": "Tự làm", "gia_tri": 8}, {"nhan": "Có AI", "gia_tri": 2}]},
    "dong-thoi-gian": {"moc": [{"nhan": "1", "chu": "Tìm nhóm", "tu": .3}, {"nhan": "2", "chu": "Mở khung", "tu": .9}, {"nhan": "3", "chu": "Soạn bài", "tu": 1.5}, {"nhan": "4", "chu": "Đăng", "tu": 2.1}]},
    "chu-sau-nguoi": {"dong1": "TISA BOT", "dong2": "AI AGENT"},
    "canh-bao": {"chu": "ĐỪNG LÀM ĐIỀU NÀY!"},
    "bong-thoai": {"chu": "Có tin không?", "duoi": "phai"},
    "thong-bao": {"ung_dung": "Zalo", "tieu_de": "Khách mới", "noi_dung": "Anh ơi tư vấn em khóa học với!"},
    "go-chu": {"chu": "Đăng bài sản phẩm này vào các hội nhóm phù hợp."},
    "emoji-noi": {"icon": "lua", "co": 260},
    "nut-cta": {"chu": "TÌM HIỂU TISA BOT", "phu": "Link bên dưới video"},
    "the-anh": {"anh": "", "chu": "Ảnh minh họa"},
    "so-lon-nhan": {"so": "1", "dong": "CÂU LỆNH ĐƠN GIẢN"},
    "chu-khoa-2-tang": {"nho": "TISA BOT làm việc như", "lon": "MỘT NHÂN SỰ SỐ"},
}
GIAY = 3.5


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("bo"); ap.add_argument("--doc", action="store_true")
    ap.add_argument("--nen", default=os.path.join(GOC, "thu-nen.jpg")); ap.add_argument("--ra", default=os.path.join(GOC, ".thu")); ap.add_argument("--giu", action="store_true", help="giữ khung PNG")
    ap.add_argument("--chi", default="", help="chỉ thử các mẫu này, cách nhau dấu phẩy")
    ap.add_argument("--tren-broll", action="store_true", help="giả lập đang chiếu cảnh quay màn hình: khop phải trả bản phủ nhỏ (không full)")
    a = ap.parse_args()
    W, H = (1080, 1920) if a.doc else (1920, 1080)
    khop = mg.nap_khop(a.bo); assert khop, f"chưa có goi/{a.bo}/khop.py"
    thu_pc = os.path.join(os.path.dirname(GOC), "assets", "phong-cach")
    pc = next((d for d in (json.load(open(os.path.join(thu_pc, f), encoding="utf-8")) for f in sorted(os.listdir(thu_pc)) if f.endswith(".json"))
               if d.get("goi_goc") == a.bo), {})
    ctx = {"doc": a.doc, "W": W, "H": H, "giay": GIAY, "pc": pc, "ms": lambda x: int(round(max(0, x) * 1000)), "mau_chinh": pc.get("mau_chinh"),
           "tren_broll": a.tren_broll}
    viec, o = [], []
    chi = [x for x in a.chi.split(",") if x]
    for mau, nd in MAU.items():
        if chi and mau not in chi: continue
        r = khop.doi(mau, nd, ctx)
        if not r: o.append((mau, None, False)); continue
        props = dict(r["props"]); props.setdefault("transparent", not r.get("full"))
        d = os.path.join(a.ra, a.bo, ("doc-" if a.doc else "") + mau)
        viec.append({"goi": a.bo, "props": props, "w": W, "h": H, "fps": 30, "giay": GIAY, "ra": d})
        o.append((mau, props.get("templateId") or props.get("id") or "?", bool(r.get("full")), d))
    os.makedirs(a.ra, exist_ok=True); p = os.path.join(a.ra, f"viec-{a.bo}.json"); json.dump(viec, open(p, "w"), ensure_ascii=False)
    ve_py = os.path.join(GOC, "goi", a.bo, "ve.py")
    r = subprocess.run([sys.executable, ve_py, p], cwd=os.path.dirname(ve_py)) if os.path.exists(ve_py) else \
        subprocess.run([mg.tim_node(), os.path.join(GOC, "ve.mjs"), p], cwd=GOC)
    if r.returncode: sys.exit("ve.mjs lỗi")
    nen = Image.open(a.nen).convert("RGBA").resize((W, H)) if os.path.exists(a.nen) else Image.new("RGBA", (W, H), (60, 110, 165, 255))
    tw = 560 if not a.doc else 300; th = int(tw * H / W); cot = 4
    hang = (len(o) + cot - 1) // cot
    tong = Image.new("RGB", (cot * (2 * tw + 30), hang * (th + 50) + 20), (20, 20, 20)); dr = ImageDraw.Draw(tong)
    try: fnt = ImageFont.truetype(os.path.join(os.path.dirname(GOC), "assets", "fonts", "BeVietnamPro-Bold.ttf"), 22)
    except OSError: fnt = None
    for i, x in enumerate(o):
        X = (i % cot) * (2 * tw + 30) + 10; Y = (i // cot) * (th + 50) + 10
        if x[1] is None:
            dr.text((X, Y + 4), f"{x[0]} — lõi tự vẽ", font=fnt, fill=(150, 150, 150)); continue
        mau, ma, full, d = x
        n = json.load(open(os.path.join(d, "xong.json")))["so_khung"]
        for j, f in enumerate((0.45, 0.92)):
            fr = Image.open(os.path.join(d, f"k{int((n - 1) * f):04d}.png")).convert("RGBA")
            c = fr if full else Image.alpha_composite(nen, fr)
            tong.paste(c.convert("RGB").resize((tw, th)), (X + j * (tw + 6), Y + 36))
        dr.text((X, Y + 4), f"{mau} → {ma}{'  [toàn màn]' if full else ''}", font=fnt, fill=(255, 220, 120))
    ra = os.path.join(a.ra, f"{a.bo}-{'doc' if a.doc else 'ngang'}.jpg"); tong.save(ra, quality=85); print(ra)
    if not a.giu: shutil.rmtree(os.path.join(a.ra, a.bo), ignore_errors=True)  # khung PNG rất nặng (vài GB), xem xong là xoá


if __name__ == "__main__":
    main()
