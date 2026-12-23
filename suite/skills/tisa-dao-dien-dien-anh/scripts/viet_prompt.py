#!/usr/bin/env python3
"""Biến phan-canh.json thành prompt Happy Wan đủ khối, kiểm mốc giây và thoại, ước lượng credit.

Dùng:
    python viet_prompt.py phan-canh.json [--gia 1] [--ra prompts] [--clip c1,c3]

Ra: prompts/<ma>.txt (prompt), prompts/<ma>.json (tham số generate_video, khi đủ mã tệp trong prompts/media.json).
--gia là credit mỗi giây vừa hỏi bằng estimate_video_cost. Script không gọi mạng, không tạo video, không tốn credit.
Sau khi viết xong tự gọi check_prompt.py của skill happy-wan-director nếu có cạnh đây.
Mã thoát 1 khi còn LỖI. Chỉ dùng thư viện chuẩn của Python.
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import soat_loi_thoai as ST  # noqa: E402

PHONG_CACH = ("Photographed reality: true natural colours, real skin with pores, real worn fabric, fine grain, "
              "24 fps motion blur, spherical lens, shallow depth of field.")
VUNG = {"Southern": "natural Southern Vietnamese accent", "Northern": "natural Northern Vietnamese accent",
        "Central": "natural Central Vietnamese accent"}
KHUNG = {"16:9": "Horizontal 16:9", "9:16": "Vertical 9:16", "1:1": "Square 1:1", "21:9": "Wide horizontal 21:9",
         "4:3": "Horizontal 4:3", "3:4": "Vertical 3:4"}
SO = "zero ONE TWO THREE FOUR FIVE SIX SEVEN EIGHT".split()


def sach(s):
    return re.sub(r"\s+", " ", str(s or "")).strip()


def cham(s):
    s = sach(s)
    return s if not s or s[-1] in ".!?" else s + "."


def viet(d, c, loi, nhac, gui):
    ma, giay, canh = c["ma"], float(c["giay"]), c["canh"]
    nv, dv = d.get("nhan_vat", {}), d.get("do_vat", {})
    if not 2 <= giay <= 45:
        loi.append(f"{ma}: {giay:g} giây, Happy Wan nhận 2 đến 45 giây.")
    if d.get("khung") not in KHUNG:
        loi.append(f"khung '{d.get('khung')}' không có. Chọn: {', '.join(KHUNG)}.")
    moc = 0.0
    may_truoc = ""
    for i, k in enumerate(canh, 1):
        if abs(k["tu"] - moc) > 0.05:
            loi.append(f"{ma} cảnh {i}: bắt đầu {k['tu']} mà cảnh trước hết ở {moc:g}.")
        moc = k["den"]
        if k["den"] - k["tu"] < 0.8:
            loi.append(f"{ma} cảnh {i}: ngắn hơn 0,8 giây.")
        for t in k.get("thoai", []):
            if t["ai"] not in c["nhan_vat"] and not t.get("dan"):
                loi.append(f"{ma} cảnh {i}: {t['ai']} nói mà không có trong nhan_vat của clip.")
            if '"' in t["loi"]:
                loi.append(f"{ma} cảnh {i}: thoại có dấu ngoặc kép bên trong, bỏ đi.")
        if len({t["ai"] for t in k.get("thoai", [])}) > 1 and k["den"] - k["tu"] < 5:
            nhac.append(f"{ma} cảnh {i}: hai người nói trong {k['den'] - k['tu']:.1f} giây, dễ lẫn môi. Nên tách cảnh.")
        co = re.split(r"[,;]| of ", k["may"])[0].strip().lower()
        if co and co == may_truoc:
            nhac.append(f"{ma} cảnh {i}: cùng cỡ '{co}' với cảnh trước, dễ thấy giật.")
        may_truoc = co
        for x in (k["may"], k["viec"]):
            la = re.sub(r"[\x00-\x7f]", "", x)
            if la:
                nhac.append(f"{ma} cảnh {i}: phần tả có chữ có dấu ({la[:12]}). Tả bằng tiếng Anh, chỉ thoại mới tiếng Việt.")
    if abs(moc - giay) > 0.05:
        loi.append(f"{ma}: cảnh cuối hết ở {moc:g}, clip dài {giay:g}.")
    if canh[0]["den"] > 4:
        nhac.append(f"{ma}: cảnh đầu dài {canh[0]['den']:g} giây. Hook nên xong trước giây thứ 4.")
    thieu = [n for n in c["nhan_vat"] if n not in nv] + [n for n in c.get("do_vat", []) if n not in dv]
    if thieu:
        loi.append(f"{ma}: chưa tả {', '.join(thieu)}.")
        return "", []

    ref, med = [], []
    kh = c.get("khung_hinh")
    if kh:
        ref.append(f"@image1 is {sach(kh['ta']).rstrip('.')}; place, light and positions look exactly as in the image.")
        med.append((kh["anh"], "image_references"))
    chu = []
    for n in c["nhan_vat"]:
        x = nv[n]
        mac = sach((c.get("ao") or {}).get(n) or x.get("ao"))      # clip có thay đồ thì tả riêng trong clip
        if not mac:
            nhac.append(f"{ma}: {n} chưa tả quần áo, dễ đổi áo giữa các clip.")
        ao = f" wears {mac.rstrip('.')}." if mac else ""
        if x.get("anh"):
            med.append((x["anh"], "image_references"))
            ref.append(f"@image{len(med)} is {n}, {sach(x['ta']).rstrip('.')}; face and hair look exactly like its image; face and hair only." + (f" {n}{ao}" if ao else ""))
        else:
            chu.append(f"{n} is {sach(x['ta']).rstrip('.')}." + (f" {n}{ao}" if ao else ""))
    for n in c.get("do_vat", []):
        x = dv[n]
        if x.get("anh"):
            med.append((x["anh"], "image_references"))
            ref.append(f"@image{len(med)} is the {n}, {sach(x['ta']).rstrip('.')}; shape, colour and material look exactly like its image.")
        else:
            chu.append(f"The {n} is {sach(x['ta']).rstrip('.')}.")
    noi = []
    for k in canh:
        for t in k.get("thoai", []):
            if t["ai"] not in noi and not t.get("dan"):
                noi.append(t["ai"])
    a = 0
    for n in noi:
        rieng = f"{ma}-{n}.mp3"                      # giọng HeyGen đã cắt đúng các câu của clip này (giong_clip.py cat)
        g = rieng if (gui / rieng).exists() else nv.get(n, {}).get("giong")
        if g:
            a += 1
            ref.append(f"@audio{a} is {n}'s own voice and speaking pace, used for {n} only.")
            med.append((g, "audio_references"))
        else:
            x = f"{n} có thoại mà chưa có giọng mẫu, model sẽ tự chọn giọng. Tạo bằng HeyGen, xem references/09."
            if x not in nhac:
                nhac.append(x)

    dong = []
    for i, k in enumerate(canh, 1):
        if i > 1:
            dong.append(f"{k['tu']:.1f}s HARD CUT")
        t = " ".join(f"{x['ai']} says in Vietnamese ({sach(x.get('cach')) or 'natural'}): \"{sach(x['loi'])}\""
                     for x in k.get("thoai", []) if not x.get("dan"))
        dong.append(f"{k['tu']:.1f}-{k['den']:.1f}s (SHOT {i}, {sach(k['may'])}): {cham(k['viec'])} {t or 'Nobody speaks.'}")
    n_sh = len(canh)
    ten = ", ".join(c["nhan_vat"])
    khoi = [
        f"{n_sh} shot{'s' if n_sh > 1 else ''} across {giay:g} seconds, timecodes below. Hard cuts. Every new shot changes size and angle. {KHUNG.get(d.get('khung'), '')}.",
        f"{cham(d.get('phong_cach') or PHONG_CACH)} Story: {cham(c.get('truyen'))}",
        f"HOOK - CRITICAL (0.0-{canh[0]['den']:.1f}s): {cham(c.get('hook'))}",
        f"COUNT - CRITICAL: {cham(c.get('dem') or 'exactly ' + SO[min(len(c['nhan_vat']), 8)] + ' people in the whole clip')}",
        "REFERENCES:\n" + "\n".join(ref) if ref else "",
        "CAST AND PROPS:\n" + "\n".join(chu) if chu else "",
        f"LIGHT AND COLOUR: {cham(c.get('anh_sang') or d.get('anh_sang'))}",
        "ACTION TIMING:\n" + "\n".join(dong),
        f"PHYSICS: {cham(c.get('vat_ly') or 'objects have real weight; fabric folds and settles')}",
        ("ACTING: understated and precise, natural blinks, each person looks at the subject named in the shot. "
         "Only the named speaker moves the lips while a line is spoken; everyone else listens with lips closed. "
         f"Every Vietnamese line is spoken once, word for word as quoted, {VUNG.get(d.get('vung'), VUNG['Southern'])}, lively everyday pace, lips matching the words."
         if noi else "ACTING: understated and precise, natural blinks, each person looks at the subject named in the shot. Lips stay closed."),
        f"AUDIO: {'clear close speech for the quoted lines; ' if noi else ''}{sach(c.get('am_thanh') or 'real room tone of the place').rstrip('.')}. No narrator, no music score, no subtitles.",
        (f"LOCKS: faces, hair, clothes, props and hard surfaces keep the shape and cleanliness of their images from the first frame to the last; "
         f"normal hands with five fingers and normal limbs. {cham(c.get('chu_tren_hinh') or 'Every sign, screen and label in the scene is plain, blank and unlettered')}"
         + (f" {ten} keep their own faces, hair and clothes in every shot." if ten else "")),
    ]
    for k, v in (("truyen", "câu truyện"), ("hook", "hook"), ("anh_sang", "ánh sáng")):
        if not sach(c.get(k) or (d.get(k) if k == "anh_sang" else "")):
            loi.append(f"{ma}: thiếu {v}.")
    return "\n\n".join(x for x in khoi if x) + "\n", med


def main():
    p = argparse.ArgumentParser(description="Phân cảnh JSON thành prompt Happy Wan.")
    p.add_argument("tep", type=Path)
    p.add_argument("--ra", type=Path)
    p.add_argument("--clip", default="")
    p.add_argument("--gia", type=float, default=0, help="credit mỗi giây, lấy từ estimate_video_cost")
    o = p.parse_args()
    d = json.loads(o.tep.read_text(encoding="utf-8"))
    ra = o.ra or o.tep.parent / "prompts"
    ra.mkdir(parents=True, exist_ok=True)
    f_media = ra / "media.json"
    media = json.loads(f_media.read_text(encoding="utf-8")) if f_media.exists() else {}
    chon = {x.strip() for x in o.clip.split(",") if x.strip()}
    loi, nhac, tong, tong_thay, thieu_tep = [], [], 0.0, 0.0, set()
    kiem = next((x for x in (HERE.parents[1] / "happy-wan-director/scripts/check_prompt.py",
                             Path.home() / ".claude/skills/happy-wan-director/scripts/check_prompt.py") if x.exists()), None)
    for c in d["clip"]:
        if chon and c["ma"] not in chon:
            continue
        tong += float(c["giay"])
        if c.get("hook_thay"):
            tong_thay += float(c["giay"])
        if float(c["giay"]) != int(float(c["giay"])):
            loi.append(f"{c['ma']}: dài {c['giay']} giây. Happy Wan chỉ nhận giây tròn, sửa mốc cảnh cho tròn.")
        t, med = viet(d, c, loi, nhac, o.tep.resolve().parent / "giong/gui")
        if not t:
            continue
        f = ra / f"{c['ma']}.txt"
        f.write_text(t, encoding="utf-8")
        thieu = [x for x, _ in med if x not in media]
        thieu_tep |= set(thieu)
        j = ra / f"{c['ma']}.json"
        if not thieu:
            j.write_text(json.dumps({"params": {"model": d.get("mo_hinh", "happy_wan"), "duration": int(float(c["giay"])), "resolution": d.get("do_net", "480p"),
                         "aspect_ratio": d["khung"], "generate_audio": True, "medias": [{"value": media[x], "role": r} for x, r in med], "prompt": t}},
                         ensure_ascii=False, indent=1), encoding="utf-8")
        elif j.exists():
            j.unlink()                       # tham số cũ không còn khớp prompt mới
        print(f"{c['ma']}: {c['giay']} giây, {len(c['canh'])} cảnh, {len(t.encode())} byte, {len(med)} tệp tham chiếu" + (f", chưa có mã {len(thieu)} tệp" if thieu else ", đủ tham số"))
        if len(t.encode()) > 6000:
            nhac.append(f"{c['ma']}: prompt {len(t.encode())} byte, dài. Bớt cảnh hoặc bớt tả, model dễ bỏ sót.")
        if kiem:
            r = subprocess.run([sys.executable, str(kiem), str(f)], capture_output=True, text=True)
            for x in r.stdout.splitlines():
                if re.search(r"\bERROR\b", x):
                    loi.append(f"{c['ma']} (check_prompt): {x.split('ERROR', 1)[1].strip()}")
                elif re.search(r"\bWARN\b", x) and not re.search(r"non-ASCII|negations", x):
                    nhac.append(f"{c['ma']} (check_prompt): {x.split('WARN', 1)[1].strip()}")
    if not kiem:
        nhac.append("máy không có skill happy-wan-director nên chỉ kiểm theo luật có sẵn. Đọc lại prompt theo references/06 trước khi quay.")
    if len({c.get("ma") for c in d["clip"]}) != len(d["clip"]):
        loi.append("hai clip trùng mã.")
    l2, n2, _ = ST.soat(ST.doc_json(o.tep), d.get("ten_hang", ""))
    loi += l2 + ST.doi_chieu(o.tep)
    nhac += n2
    chen = sum(float(x.get("giay", 0)) for x in d.get("chen", []))
    if tong_thay or chen:
        print(f"Phim chính dài {tong - tong_thay + chen:g} giây: {tong - tong_thay:g} giây quay" + (f", {chen:g} giây ảnh hoặc clip thật chèn vào" if chen else "")
              + (f". Hook thay thế: {tong_thay:g} giây" if tong_thay else "") + ".")
    print(f"Tổng {tong:g} giây phải quay." + (f" Dự kiến {tong * o.gia:g} credit nháp, chừa làm lại thành khoảng {tong * o.gia * 1.3:.0f}. Phải báo lại bằng estimate_video_cost." if o.gia else ""))
    if thieu_tep:
        print("Tệp cần tải lên, rồi ghi mã vào", f_media, ":", ", ".join(sorted(thieu_tep)))
    for x in loi:
        print("LỖI  ", x)
    for x in nhac:
        print("NHẮC ", x)
    print("KẾT QUẢ:", f"CÒN {len(loi)} LỖI" if loi else "ĐẠT", f", {len(nhac)} nhắc.")
    return 1 if loi else 0


if __name__ == "__main__":
    sys.exit(main())
