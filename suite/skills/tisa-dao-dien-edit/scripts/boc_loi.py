#!/usr/bin/env python3
"""Bóc lời có mốc từng chữ -> loi.json dạng [{"s","e","t","w":[[bat_dau, ket_thuc, "chữ"], ...]}].

Ba cách (tự chọn theo thứ tự nếu không chỉ định):
  whisper : faster-whisper chạy trên máy (chính xác nhất, nghe được cả à/ừm).      --cach whisper [--mo-hinh medium]
  srt     : phụ đề .srt xuất từ CapCut/YouTube… (mốc theo câu, chia chữ theo độ dài). --srt phu-de.srt
  loi     : lời viết sẵn (mỗi dòng 1 câu), căn theo khoảng lặng.                    --loi loi.txt

  python boc_loi.py --vao video.mp4 --ra DU_AN/loi.json [--srt x.srt | --loi x.txt]
Đám mây (ChatGPT) thường KHÔNG có whisper và không có mạng -> dùng srt (khuyên dùng) hoặc loi.
"""
import argparse, json, os, re, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import doc_am, ghi_json, khoang_lang, thong_tin  # noqa: E402


def am_tiet(chu):
    return max(1, len(re.findall(r"\w+", chu)))


def chia_chu(cau, a, b):
    """Chia mốc câu [a,b] cho từng chữ theo số ký tự."""
    tu = cau.split()
    if not tu:
        return []
    do = np.array([len(x) + 2 for x in tu], float); do = do / do.sum() * (b - a)
    kq, t = [], a
    for x, d in zip(tu, do):
        kq.append([round(t, 2), round(t + d, 2), x]); t += d
    return kq


def tu_whisper(vao, mo_hinh, goi_y):
    from faster_whisper import WhisperModel
    a = doc_am(vao, sr=16000, kenh=1)
    m = WhisperModel(mo_hinh, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(a, language="vi", beam_size=5, word_timestamps=True, initial_prompt=goi_y,
                           vad_filter=False, condition_on_previous_text=False)
    return [{"s": round(s.start, 2), "e": round(s.end, 2), "t": s.text.strip(),
             "w": [[round(w.start, 2), round(w.end, 2), w.word.strip()] for w in s.words]} for s in segs]


def _giay(s):
    h, m, r = s.replace(",", ".").split(":")
    return int(h) * 3600 + int(m) * 60 + float(r)


def tu_srt(p):
    txt = open(p, encoding="utf-8-sig").read(); kq = []
    for khoi in re.split(r"\n\s*\n", txt.strip()):
        dong = [d.strip() for d in khoi.splitlines() if d.strip()]
        for i, d in enumerate(dong):
            if "-->" in d:
                a, b = [x.strip() for x in d.split("-->")]
                a, b = _giay(a), _giay(b.split()[0]); cau = " ".join(dong[i + 1:])
                cau = re.sub(r"<[^>]+>", "", cau)
                kq.append({"s": round(a, 2), "e": round(b, 2), "t": cau, "w": chia_chu(cau, a, b)})
                break
    return kq


def tu_loi(vao, p):
    """Căn lời viết sẵn theo các đoạn có tiếng (giữa các khoảng lặng)."""
    cau = [c.strip() for c in open(p, encoding="utf-8").read().splitlines() if c.strip()]
    T = thong_tin(vao)["thoi_luong"]
    lang = khoang_lang(vao, -38, 0.25)
    doan, cur = [], 0.0
    for a, b in lang:
        if a - cur > 0.15: doan.append([cur, a])
        cur = b
    if T - cur > 0.15: doan.append([cur, T])
    tong_noi = sum(b - a for a, b in doan); tong_at = sum(am_tiet(c) for c in cau)
    # trải lời lên trục thời gian "chỉ tính lúc có tiếng"
    def doi(x):
        for a, b in doan:
            if x <= b - a: return a + x
            x -= b - a
        return doan[-1][1]
    kq, x = [], 0.0
    for c in cau:
        d = tong_noi * am_tiet(c) / tong_at; a, b = doi(x + 0.01), doi(x + d - 0.01); x += d
        kq.append({"s": round(a, 2), "e": round(b, 2), "t": c, "w": chia_chu(c, a, b)})
    return kq


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--vao", required=True); ap.add_argument("--ra", required=True)
    ap.add_argument("--cach", choices=["whisper", "srt", "loi"]); ap.add_argument("--srt"); ap.add_argument("--loi")
    ap.add_argument("--mo-hinh", default="medium")
    ap.add_argument("--goi-y", default="Tiêu Sang, Học Viện TISA, AI Agent, Fanpage, TikTok, Zalo, quảng cáo, bất động sản.")
    x = ap.parse_args()
    cach = x.cach or ("srt" if x.srt else "loi" if x.loi else "whisper")
    if cach == "whisper":
        try:
            kq = tu_whisper(x.vao, x.mo_hinh, x.goi_y)
        except ImportError:
            raise SystemExit("KHÔNG CÓ faster-whisper (thường gặp trên ChatGPT). Xin người dùng 1 trong 2:\n"
                             " (1) file phụ đề .srt xuất từ CapCut (Văn bản > Phụ đề tự động > Xuất SRT) -> --srt\n"
                             " (2) lời thoại gõ sẵn, mỗi câu 1 dòng -> --loi")
    elif cach == "srt":
        kq = tu_srt(x.srt)
    else:
        kq = tu_loi(x.vao, x.loi)
    ghi_json(x.ra, kq)
    print(f"cách: {cach} | {len(kq)} câu -> {x.ra}")
    for s in kq:
        print(f"{s['s']:7.2f}-{s['e']:7.2f}  {s['t']}")
    if cach != "whisper":
        print("LƯU Ý: mốc từng chữ là ước lượng (chia theo độ dài). Từ đệm à/ừm có thể không có trong lời -> soát bằng khoảng lặng + ảnh khung.")
