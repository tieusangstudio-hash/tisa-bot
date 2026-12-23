#!/usr/bin/env python3
"""Soát lời thoại trước khi trình chủ hoặc trước khi tốn credit.

Dùng:
    python soat_loi_thoai.py phan-canh.json          # có mốc giây: soát cả tốc độ nói
    python soat_loi_thoai.py kich-ban.md             # đọc các câu dạng  TÊN: câu,  TÊN (cách nói): câu,  **Tên:** "câu"
    python soat_loi_thoai.py loi.txt --ten "Tên hàng" --json ket-qua.json

LỖI = phải sửa. NHẮC = đọc lại rồi tự quyết. Mã thoát 1 khi còn LỖI, 2 khi không đọc được thoại.
Bộ soát chỉ bắt được khuôn, không chấm được hay dở. Đạt rồi vẫn phải đọc to.
Chỉ dùng thư viện chuẩn của Python.
"""
import argparse
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

TIENG = re.compile(r"[^\W\d_]+", re.U)
DAI_THOAI, DAI_DAN = 14, 22          # số tiếng tối đa một câu
NHANH_CAU, NHANH_CLIP = 4.6, 2.6     # tiếng mỗi giây

SAO = """nâng tầm|đẳng cấp|đột phá|toàn diện|trọn vẹn|hành trình|kiến tạo|khơi dậy|khơi nguồn|đồng hành|bứt phá|vượt trội|tối ưu hóa|
chạm đến trái tim|chạm tới trái tim|lan tỏa|truyền cảm hứng|giá trị cốt lõi|trải nghiệm tuyệt vời|trải nghiệm hoàn hảo|không gian sống|
chìa khóa thành công|bí quyết thành công|đỉnh cao|hoàn hảo|tinh hoa|chuẩn mực mới|kỷ nguyên|thời đại số|công nghệ số|xu thế|
an tâm tuyệt đối|chất lượng hàng đầu|uy tín hàng đầu|sự lựa chọn|người bạn đồng hành|phiên bản tốt nhất|giải pháp|tuyệt vời""".replace("\n", "").split("|")

KHUON = [
    (r"không (?:chỉ|phải|đơn thuần).{1,45}?(?:mà còn|mà là|mà chính là)", "câu đối 'không chỉ X mà còn Y'"),
    (r"\bđây không (?:chỉ|phải)\b", "câu đối 'đây không phải là'"),
    (r"(?:bạn|anh|chị|anh chị) (?:có|đã) (?:bao giờ|từng)", "câu hỏi mồi 'bạn có bao giờ'"),
    (r"^(?:hãy|đừng bỏ lỡ|đừng chần chừ|nhanh tay)\b|\bđừng bỏ lỡ\b|\bhãy (?:cùng|để)\b", "câu hô hào"),
    (r"trong (?:thời đại|bối cảnh|thế giới|cuộc sống) ", "mở bài kiểu xã luận"),
    (r"^là một (?:người|chủ|bà|ông|nhân viên)", "nhân vật tự giới thiệu kiểu hồ sơ"),
    (r"đôi khi.{0,30}(?:nhỏ bé|đơn giản|điều)", "câu kiểu danh ngôn"),
    (r"(?:nhờ|từ khi|kể từ khi) (?:có|dùng|sử dụng|biết đến).{0,50}(?:đã|luôn|trở nên)", "lời khen kiểu quảng cáo cũ"),
    (r"(?:tôi|em|mình|anh|chị) (?:cảm thấy|thấy) (?:rất|vô cùng|thật sự|cực kỳ)", "nói thẳng cảm xúc"),
    (r"(?:vô cùng|cực kỳ|thật sự rất)", "chữ tăng lực rỗng"),
]
NAM = set("hông hổng hong tui nghen dữ vầy ổng bả cổ ảnh má đặng mắc xài hen mầy thiệt nè".split())
BAC = set("nhé nhỉ thế ạ cơ vâng tớ đằng ấy chả nhá thầy u đấy".split()) - {"ấy", "thầy", "u", "đằng", "ạ", "cơ"}
BO_QUA = []                          # tên viết hoa bị coi là nhãn, in ra để người soát biết
NHAN = set("""cần can không khong canh cảnh giây giay giờ gio hình hinh tiếng tieng nhạc nhac chữ hook clip mẹo ghi nguồn nguon luật luat ý câu cau bối
trang loại loai ngày ngay bản ban dạng dang tên ten hàng hang kết ket lưu luu máy may ví vi màu mau ánh giá gia địa thẻ the
nhân nhan khung thời thoi link file ngoài lý ly vì cách cach điểm diem mở mo tổng tong chi dài dai người nguoi đề de từ tu phần phan""".split())


def tieng(s):
    return TIENG.findall(s)


def bo_dau(s):
    s = unicodedata.normalize("NFD", s.replace("đ", "d").replace("Đ", "D"))
    return "".join(c for c in s if unicodedata.category(c) != "Mn")


def doc_json(p):
    d = json.loads(p.read_text(encoding="utf-8"))
    ds = []
    for c in d.get("clip", []):
        for i, k in enumerate(c.get("canh", []), 1):
            for t in k.get("thoai", []):
                ds.append(dict(ai=t["ai"], loi=t["loi"], cho=f"{c['ma']} cảnh {i}", clip=c["ma"], giay_clip=c["giay"],
                               canh=(c["ma"], i), giay=k["den"] - k["tu"], dan=bool(t.get("dan"))))
    return ds


def doc_chu(p):
    """Nhận các kiểu viết hay gặp, cả trong bảng markdown và nhiều câu một ô:
    MAI: câu   |   MAI (thì thầm): câu   |   **Cô Ba:** "câu"   |   Khoa: "câu"   |   - Phúc: câu"""
    hoa = "A-ZĐÀ-ỸẠ-Ỹ"
    mau = re.compile(rf"(?<!\w)(\*{{0,2}})([{hoa}][\w]*(?:[ _][{hoa}][\w]*){{0,3}})\s*(\([^)]{{0,60}}\))?\s*(?:\*{{2}})?:\*{{0,2}}\s+")
    tho = []
    for n, dong in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
        if dong.lstrip().startswith(("#", "```")):
            continue
        for o in dong.split("|"):
            o = re.sub(r"\[[^\]]*\]", " ", re.sub(r"<br\s*/?>", " ", o)).strip()      # [CẦN BỔ SUNG: ...], [BỘ NÃO: ...] là ghi chú
            gach = o.startswith(("- ", "* "))
            o = re.sub(r"^(?:[>\-\s]|\*(?!\*))+", "", o)
            m = []
            for x in mau.finditer(o):
                if x.group(2).lower().split()[0].split("_")[0] in NHAN:
                    if x.group(2).upper() == x.group(2) and x.group(2) not in BO_QUA:
                        BO_QUA.append(x.group(2))
                else:
                    m.append(x)
            for j, x in enumerate(m):
                ai = x.group(2).strip()
                sau = o[x.end(): m[j + 1].start() if j + 1 < len(m) else len(o)].strip()
                trong = re.findall(r"[\"“]([^\"“”]+)[\"”]", sau) if sau[:1] in "\"“" else []
                if ai.upper() == ai:
                    chac = 2
                elif trong:
                    chac = 2                                     # tên thường, có ngoặc kép
                elif x.group(1) or gach or j:
                    chac = 1                                     # chưa chắc: phải thấy tên này từ 3 lần
                else:
                    continue
                loi = " ".join(trong) if trong else re.sub(r"\s*\([^)]*\)\s*$", "", sau.rstrip(" /")).strip(" *\"“”")
                if tieng(loi):
                    tho.append((chac, dict(ai=ai, loi=loi, cho=f"dòng {n}", dan=bool(re.search("dẫn|nối tiếp|chỉ có tiếng|lồng tiếng", (x.group(3) or "").lower())) or "DẪN" in ai)))
    dem = defaultdict(int)
    for _, t in tho:
        dem[t["ai"]] += 1
    ds = []
    for c, t in tho:
        if dem[t["ai"]] == 1 and len(tieng(t["loi"])) > 20 and not t["dan"]:
            BO_QUA.append(t["ai"] + " (một lần, dài: giống lời tả nhân vật)")
        elif c == 2 or dem[t["ai"]] >= 3:
            ds.append(t)
    return ds


def doi_chieu(tep):
    """Câu có trong phan-canh.json mà không có trong kich-ban.md cùng thư mục. Không có kich-ban.md thì trả danh sách rỗng."""
    kb = Path(tep).resolve().parent / "kich-ban.md"
    if not kb.exists():
        return []
    gon = lambda s: " ".join(x.lower() for x in TIENG.findall(unicodedata.normalize("NFC", s)))
    goc = " " + gon(kb.read_text(encoding="utf-8")) + " "
    return [f"{t['cho']}, {t['ai']}: \"{t['loi']}\"\n      không có trong kich-ban.md. Kịch bản đã duyệt và phân cảnh phải cùng một lời." for t in doc_json(Path(tep))
            if " " + gon(t["loi"]) + " " not in goc]


def soat(ds, ten_hang=""):
    loi, nhac = [], []
    dem_hang = 0
    for i, t in enumerate(ds):
        s, thap = t["loi"], t["loi"].lower()
        ma = f"{t['cho']}, {t['ai']}: \"{s if len(s) < 90 else s[:87] + '...'}\""
        for c in re.split(r"(?<=[.!?…])\s+", s):
            n = len(tieng(c)); tran = DAI_DAN if t["dan"] else DAI_THOAI
            if n > tran + 4:
                loi.append(f"{ma}\n      câu {n} tiếng, dài quá {tran}. Tách hoặc cắt.")
            elif n > tran:
                nhac.append(f"{ma}\n      câu {n} tiếng, hơi dài.")
        for r, vi in KHUON:
            if re.search(r, thap):
                loi.append(f"{ma}\n      {vi}.")
                break
        for w in SAO:
            if re.search(rf"(?<!\w){re.escape(w)}(?!\w)", thap):
                loi.append(f"{ma}\n      chữ sáo '{w}'. Thay bằng thứ cầm được, thấy được.")
                break
        if re.search(r"[—–]", s):
            loi.append(f"{ma}\n      có gạch ngang nối ý. Chấm câu lại.")
        if re.search(r"\d", s):
            nhac.append(f"{ma}\n      có chữ số. Bản cho giọng đọc viết thành chữ.")
        if s.count("...") + s.count("…") > 1:
            nhac.append(f"{ma}\n      nhiều dấu ba chấm.")
        b = [x.strip() for x in re.split(r",", s.rstrip(".!?"))]
        if len(b) == 3 and len({len(tieng(x)) for x in b}) == 1 and 1 <= len(tieng(b[0])) <= 3:
            nhac.append(f"{ma}\n      bộ ba đều nhịp. Giữ một, chứng minh bằng hình.")
        if ten_hang and ten_hang.lower() in thap:
            dem_hang += 1
        if i and ds[i - 1]["ai"] != t["ai"]:
            a, c = set(tieng(ds[i - 1]["loi"].lower())), set(tieng(thap))
            if len(c) >= 5 and len(a & c) / len(c) >= 0.6:
                nhac.append(f"{ma}\n      nhắc lại gần hết câu trước. Người thật ít trả lời đủ câu như vậy.")
    # nhịp đều
    for i in range(len(ds) - 3):
        n = [len(tieng(x["loi"])) for x in ds[i:i + 4]]
        if max(n) - min(n) <= 1 and min(n) >= 5:
            nhac.append(f"{ds[i]['cho']}: bốn câu liền cùng dài {min(n)} đến {max(n)} tiếng, nghe như đọc đều. Cho một câu cụt.")
            break
    # vùng miền từng người
    v = defaultdict(set)
    for t in ds:
        v[t["ai"]] |= set(tieng(t["loi"].lower()))
    for ai, w in v.items():
        if w & NAM and w & BAC:
            nhac.append(f"{ai}: vừa nói '{sorted(w & NAM)[0]}' (Nam) vừa nói '{sorted(w & BAC)[0]}' (Bắc). Chọn một vùng.")
    if ten_hang and dem_hang > 2:
        nhac.append(f"tên '{ten_hang}' được nói {dem_hang} lần. Tối đa hai lần là đủ nhớ.")
    # tốc độ, chỉ khi có mốc giây
    canh, clip = defaultdict(list), defaultdict(list)
    for t in ds:
        if "canh" in t:
            canh[t["canh"]].append(t); clip[t["clip"]].append(t)
    for k, x in canh.items():
        n, g = sum(len(tieng(y["loi"])) for y in x), x[0]["giay"]
        can = max(1.2 * len(x), n / 4.0 + 0.3 * len(x))
        if n / max(g, .1) > NHANH_CAU:
            loi.append(f"{x[0]['cho']}: {n} tiếng trong {g:.1f} giây, không nói kịp. Cần khoảng {can:.1f} giây.")
        elif can > g + .15:
            nhac.append(f"{x[0]['cho']}: {n} tiếng trong {g:.1f} giây, sát quá. Nên có {can:.1f} giây.")
    bang = []
    for k, x in clip.items():
        n, g = sum(len(tieng(y["loi"])) for y in x), x[0]["giay_clip"]
        bang.append((k, g, len(x), n, n / g))
        if n / g > NHANH_CLIP:
            loi.append(f"clip {k}: {n} tiếng trong {g} giây ({n / g:.1f} tiếng mỗi giây). Trần là {NHANH_CLIP}.")
    return loi, nhac, bang


def main():
    a = argparse.ArgumentParser(description="Soát lời thoại: câu sáo, câu dài, nói quá nhanh, lẫn vùng miền.")
    a.add_argument("tep", type=Path)
    a.add_argument("--ten", default="", help="tên hàng, để đếm số lần bị nhắc")
    a.add_argument("--json", type=Path, help="ghi kết quả ra tệp")
    o = a.parse_args()
    ds = doc_json(o.tep) if o.tep.suffix == ".json" else doc_chu(o.tep)
    if BO_QUA:
        print("Coi là nhãn, không soát:", ", ".join(BO_QUA), "(nếu là nhân vật thì đổi tên gọi).")
    if not ds:
        print("Không thấy câu thoại nào. Viết theo dạng  TÊN: câu thoại  hoặc  **Tên:** \"câu thoại\".")
        return 2
    loi, nhac, bang = soat(ds, o.ten)
    if o.tep.suffix == ".json":
        loi += doi_chieu(o.tep)
    ai = defaultdict(list)
    for t in ds:
        ai[t["ai"]].append(len(tieng(t["loi"])))
    print(f"{len(ds)} câu thoại. " + "; ".join(f"{k}: {len(v)} câu, trung bình {sum(v) / len(v):.1f} tiếng" for k, v in ai.items()))
    for k, g, c, n, t in bang:
        print(f"  clip {k}: {g} giây, {c} câu, {n} tiếng, {t:.1f} tiếng mỗi giây")
    for x in loi:
        print("LỖI  ", x)
    for x in nhac:
        print("NHẮC ", x)
    print(f"KẾT QUẢ: {'CÒN ' + str(len(loi)) + ' LỖI' if loi else 'ĐẠT'}, {len(nhac)} nhắc.")
    if o.json:
        o.json.write_text(json.dumps(dict(loi=loi, nhac=nhac, so_cau=len(ds)), ensure_ascii=False, indent=1), encoding="utf-8")
    return 1 if loi else 0


if __name__ == "__main__":
    sys.exit(main())
