#!/usr/bin/env python3
"""Soát bài Fanpage trước khi gửi học viên (skill tisa-content-pheu-5-tang).

Dùng:  python kiem_bai.py <bai-01.md | thư mục 05-bai-viet> [--so-tay <so-tay-hieu-nguoi-dung.md>]

Phần bài đăng = khối ```text ... ``` đầu tiên trong tệp (không có thì lấy cả tệp, bỏ frontmatter).
Frontmatter có `tang: 1..5` thì kiểm độ dài theo tầng.
Kết quả: ❌ lỗi phải sửa, ⚠️ nên xem lại. Có ❌ thì mã thoát 1.
"""
import re
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

EMOJI = re.compile(
    "[\U0001F000-\U0001FAFF☀-➿⬀-⯿←-⇿⌀-⏿"
    "〰〽㊗㊙‼⁉™ℹⓂ▪-◾]"
)
HASHTAG = re.compile(r"#[^\s#]+")
PHONE = re.compile(r"(\+?84|0)[\s.]?\d{2,3}[\s.]?\d{3}[\s.]?\d{3,4}")

# Câu chữ "kiểu AI" hoặc sáo rỗng trong content tiếng Việt (chữ thường, so khớp không phân biệt hoa thường)
SAO_RONG = [
    "trong thế giới", "trong thời đại", "trong bối cảnh", "hãy cùng", "cùng khám phá",
    "khám phá ngay", "bí quyết vàng", "chìa khóa", "chìa khoá", "nâng tầm", "đỉnh cao",
    "hành trình", "giải pháp toàn diện", "giải pháp tối ưu", "trải nghiệm tuyệt vời",
    "tuyệt vời nhất", "hoàn hảo", "đẳng cấp", "đích thực", "chạm đến trái tim",
    "đánh thức mọi giác quan", "đừng bỏ lỡ cơ hội", "cơ hội vàng", "không thể bỏ qua",
    "vô cùng", "thực sự", "điều tuyệt vời", "người bạn đồng hành", "bước đột phá",
    "kỷ nguyên", "lựa chọn hàng đầu", "số 1", "tốt nhất thị trường", "rẻ nhất",
    "tóm lại", "kết luận", "nói tóm lại", "điều quan trọng là", "bạn có biết",
    "không chỉ là", "mà còn là", "không phải là", "mà chính là", "một cách hiệu quả",
    "quý khách", "đông đảo", "uy tín hàng đầu", "chất lượng hàng đầu",
]
CAM_HUA = ["cam kết 100%", "khỏi 100%", "bao hiệu quả", "đảm bảo khỏi", "trị dứt điểm", "khỏi hẳn"]


def doc_frontmatter(txt):
    fm = {}
    if txt.startswith("---"):
        hai = txt.split("---", 2)
        if len(hai) >= 3:
            for dong in hai[1].splitlines():
                if ":" in dong:
                    k, v = dong.split(":", 1)
                    fm[k.strip()] = v.strip().strip('"\'')
            txt = hai[2]
    return fm, txt


def lay_bai(txt):
    m = re.search(r"```(?:text|txt)?\s*\n(.*?)```", txt, re.S)
    return m.group(1).strip("\n") if m else txt.strip()


def dem_chu(s):
    s = HASHTAG.sub(" ", EMOJI.sub(" ", s))
    return len(re.findall(r"\w+", s))


def doc_so_tay(p):
    """Lấy các từ cấm từ sổ tay: dòng có 'Từ cấm' hoặc 'Không thích', cụm trong ngoặc kép."""
    tu = []
    if p and Path(p).is_file():
        for dong in Path(p).read_text(encoding="utf-8").splitlines():
            if "từ cấm" in dong.lower() or "không thích" in dong.lower():
                if "~~" in dong:
                    continue
                tu += [x.strip().lower() for x in re.findall(r"[\"“”]([^\"“”]{2,40})[\"“”]", dong)]
    return tu


def kiem(fp, tu_cam_rieng):
    raw = Path(fp).read_text(encoding="utf-8")
    fm, than = doc_frontmatter(raw)
    bai = lay_bai(than)
    loi, canh = [], []
    dong = bai.splitlines()
    khong_rong = [d for d in dong if d.strip()]
    if not khong_rong:
        return ["Bài trống"], []
    thuong = bai.lower()

    # 1. icon
    so_icon = len(EMOJI.findall(bai))
    if so_icon == 0:
        loi.append("Không có icon nào. Tiêu đề và ý liệt kê cần icon")
    elif so_icon > 18:
        canh.append(f"{so_icon} icon, hơi dày. Nên 5 đến 12")
    if not EMOJI.search(" ".join(khong_rong[:2])):
        canh.append("Tiêu đề (2 dòng đầu) chưa có icon")

    # 2. hashtag ở cuối
    cuoi = khong_rong[-1]
    tag_cuoi = HASHTAG.findall(cuoi)
    phan_con_lai = HASHTAG.sub("", cuoi).strip()
    if not tag_cuoi or phan_con_lai:
        loi.append("Dòng cuối cùng phải là dòng hashtag (chỉ có hashtag)")
    tat_ca_tag = HASHTAG.findall(bai)
    tag_ngoai_cuoi = [t for i, d in enumerate(khong_rong) for t in HASHTAG.findall(d)
                      if i < len(khong_rong) - 1 and not HASHTAG.sub("", d).strip() == ""]
    if tag_ngoai_cuoi:
        canh.append("Có hashtag nằm giữa thân bài: " + " ".join(tag_ngoai_cuoi[:5]))
    so_tag = len(tat_ca_tag)
    if so_tag and not 2 <= so_tag <= 6:
        canh.append(f"{so_tag} hashtag. Nên 3 đến 5")

    # 3. khối thông tin doanh nghiệp trước hashtag
    vi_tri_tag = next((i for i, d in enumerate(khong_rong) if HASHTAG.findall(d) and not HASHTAG.sub("", d).strip()), len(khong_rong))
    truoc_tag = "\n".join(khong_rong[max(0, vi_tri_tag - 9):vi_tri_tag]).lower()
    co_lien_he = PHONE.search(truoc_tag) or any(k in truoc_tag for k in ("hotline", "zalo", "📍", "☎", "📞", "địa chỉ", "website", "[cần bổ sung"))
    if not co_lien_he:
        loi.append("Thiếu khối thông tin doanh nghiệp (hotline, địa chỉ...) ngay trước hashtag")

    # 4. ký tự cấm
    if "—" in bai or "–" in bai:
        loi.append("Có ký tự gạch dài (— hoặc –). Thay bằng dấu phẩy, dấu chấm hoặc xuống dòng")
    if "**" in bai or re.search(r"^#{1,6} ", bai, re.M):
        loi.append("Có ký hiệu markdown (** hoặc #tiêu đề). Facebook không hiển thị, sẽ lộ ký tự")

    # 5. chỗ trống
    n_bs = len(re.findall(r"\[CẦN[^\]]*\]", bai))
    if n_bs:
        canh.append(f"Còn {n_bs} chỗ [CẦN ...]: học viên phải điền trước khi đăng")

    # 6. sáo rỗng, hứa hẹn
    gap = [c for c in SAO_RONG if c in thuong]
    if len(gap) >= 3:
        loi.append("Nhiều cụm sáo rỗng/kiểu AI: " + ", ".join(gap))
    elif gap:
        canh.append("Cụm nên thay cho tự nhiên hơn: " + ", ".join(gap))
    hua = [c for c in CAM_HUA if c in thuong]
    if hua:
        loi.append("Lời hứa tuyệt đối dễ vi phạm chính sách quảng cáo: " + ", ".join(hua))
    rieng = [c for c in tu_cam_rieng if c and c in thuong]
    if rieng:
        loi.append("Có từ người dùng đã dặn tránh: " + ", ".join(rieng))

    # 7. đoạn dài, dấu chấm than
    doan, dai = [], []
    for d in dong + [""]:
        if d.strip():
            doan.append(d)
        else:
            if doan and not EMOJI.match(doan[0].strip()[:2] or " ") and sum(len(x) for x in doan) > 380:
                dai.append(doan[0][:40])
            doan = []
    if dai:
        canh.append(f"{len(dai)} đoạn quá dài trên điện thoại (>380 ký tự), nên tách: " + " | ".join(dai[:2]))
    if bai.count("!") > 5:
        canh.append(f"{bai.count('!')} dấu chấm than, nghe như la hét. Nên tối đa 3")

    # 8. độ dài theo tầng
    so_chu = dem_chu(bai)
    tang = re.sub(r"\D", "", fm.get("tang", ""))[:1]
    dinh_dang = fm.get("dinh-dang", fm.get("dinh_dang", "")).lower()
    if "video" in dinh_dang:
        khoang = (30, 160)
    else:
        khoang = {"1": (60, 220), "2": (120, 400), "3": (120, 400), "4": (60, 240), "5": (60, 260)}.get(tang, (50, 420))
    if not khoang[0] <= so_chu <= khoang[1]:
        canh.append(f"{so_chu} chữ, ngoài khoảng nên có {khoang[0]} đến {khoang[1]} cho tầng {tang or '?'} {dinh_dang}")

    # 9. tầng 1 không bán hàng
    if tang == "1" and re.search(r"(giá chỉ|chỉ còn|giảm \d|mua ngay|đặt hàng ngay|chốt đơn|\d+\s?(k|đ|vnđ|000đ)\b)", thuong):
        loi.append("Bài tầng 1 Nhận thức đang bán hàng (giá, mua ngay). Tầng 1 chỉ nói nỗi đau, sai lầm")
    return loi, canh


def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        return 0
    so_tay = None
    if "--so-tay" in args:
        i = args.index("--so-tay")
        so_tay = args[i + 1]
        args = args[:i] + args[i + 2:]
    tu_cam = doc_so_tay(so_tay)
    tep = []
    for a in args:
        p = Path(a)
        if p.is_dir():
            tep += sorted(x for x in p.glob("*.md") if not x.name.startswith(("tat-ca", "README", "_")))
        elif p.is_file():
            tep.append(p)
    if not tep:
        print("Không thấy tệp bài nào.")
        return 1
    co_loi = 0
    for fp in tep:
        loi, canh = kiem(fp, tu_cam)
        dau = "❌" if loi else ("⚠️ " if canh else "✅")
        print(f"{dau} {fp.name}")
        for x in loi:
            print(f"   ❌ {x}")
        for x in canh:
            print(f"   ⚠️  {x}")
        co_loi += bool(loi)
    print(f"\nTổng: {len(tep)} bài, {co_loi} bài có lỗi phải sửa.")
    return 1 if co_loi else 0


if __name__ == "__main__":
    sys.exit(main())
