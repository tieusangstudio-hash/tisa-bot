#!/usr/bin/env python3
"""Giọng HeyGen cho phim Happy Wan: soạn lời đọc, cắt theo từng câu, gom thành giọng tham chiếu, khớp lại vào clip.

    python giong_clip.py soan phan-canh.json                 # ra giong/<NV>.loi.json: tham số gọi create_speech cho từng nhân vật
    python giong_clip.py cat  phan-canh.json                 # cần giong/<NV>.mp3 và giong/<NV>.json (kết quả HeyGen có original_characters)
                                                             # ra giong/cau/<câu>.wav, giong/gui/<clip>-<NV>.mp3 (đưa lên Happy Wan), giong/cau.json
    python giong_clip.py khop phan-canh.json --clip c1 --video clip/c1.mp4      # ra dung/c1-khop.mp4: lời HeyGen đặt đúng lúc môi mở

`cat` đo câu đọc thật dài bao nhiêu rồi so với cảnh, nên biết cảnh nào chật TRƯỚC khi tốn credit tạo clip.
`khop` so âm thanh để tìm đúng chỗ nhân vật nói câu đó trong clip, rồi co giãn từng cụm lời cho trùng. Đây là khớp gần đúng, không vẽ lại môi.
Script chạy trên máy, không gọi mạng, không tốn credit. Cần ffmpeg (hoặc imageio-ffmpeg), không cần thư viện nào khác.
"""
import argparse
import array
import json
import math
import re
import shutil
import subprocess
import sys
import wave
from pathlib import Path

SR = 48000
H = SR // 100                       # khung 10 ms
HO_CAU, NGAN_NHAT, DAI_NHAT = 0.5, 2.3, 45.0
CO, GIAN = 0.80, 1.30               # atempo cho phép: dưới 1 là đọc chậm lại
NGUONG = 4.0                        # đo trên 36 câu thật: nói đúng lời hầu hết dưới 4,0; nói lời khác hầu hết trên 4,0


def dung(s):
    print("LỖI:", s, file=sys.stderr)
    raise SystemExit(1)


def ff():
    p = shutil.which("ffmpeg")
    if not p:
        try:
            import imageio_ffmpeg
            p = imageio_ffmpeg.get_ffmpeg_exe()
        except Exception:
            dung("không thấy ffmpeg. Chạy script bằng Python của TISA BOT, hoặc cài ffmpeg.")
    return p


def doc(p, loc="anull"):
    r = subprocess.run([ff(), "-v", "error", "-i", str(p), "-vn", "-af", loc, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True)
    if r.returncode:
        dung(f"không đọc được tiếng của {p}: {r.stderr.decode(errors='replace')[:200]}")
    a = array.array("h")
    a.frombytes(r.stdout[:len(r.stdout) // 2 * 2])
    return a


def ghi_wav(p, x):
    p.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(p), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes(x.tobytes())


def db(x):
    """Độ lớn từng khung 10 ms, đã làm mượt 30 ms."""
    e = []
    for i in range(0, len(x) - H + 1, H):
        k = x[i:i + H:2]
        e.append(sum(v * v for v in k) / len(k))
    m = [sum(e[max(0, i - 1):i + 2]) / len(e[max(0, i - 1):i + 2]) for i in range(len(e))]
    return [10 * math.log10(v + 1e-3) - 90.3 for v in m]


def cum(d, ho=0.14, ngan=0.07, sau=26):
    """Các cụm có tiếng, giây. Ngưỡng theo nền của chính đoạn đó."""
    if not d:
        return []
    s = sorted(d)
    dinh, nen = s[int(len(s) * .97) - 1 if len(s) > 1 else 0], s[int(len(s) * .10)]
    ng = max(dinh - sau, min(nen + 9, dinh - 8))
    v = []
    for i, y in enumerate(d):
        if y > ng:
            if v and i - v[-1][1] <= ho * 100:
                v[-1][1] = i
            else:
                v.append([i, i])
    return [(a / 100, (b + 1) / 100) for a, b in v if b - a + 1 >= ngan * 100]


def cac_cau(d):
    ds = []
    for c in d["clip"]:
        for i, k in enumerate(c["canh"], 1):
            for j, t in enumerate(k.get("thoai", []), 1):
                ds.append(dict(id=f"{c['ma']}-{i}-{j}-{t['ai']}", clip=c["ma"], canh=i, ai=t["ai"], loi=re.sub(r"\s+", " ", t["loi"]).strip(),
                               the=t.get("the", ""), dan=bool(t.get("dan")), tu=k["tu"], den=k["den"]))
    return ds


def soan(d, g, tep):
    g.mkdir(parents=True, exist_ok=True)
    doc_la = d.get("cach_doc", {})
    ds = cac_cau(d)
    if not ds:
        dung("phân cảnh chưa có câu thoại nào.")
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import soat_loi_thoai
    sai = soat_loi_thoai.doi_chieu(tep)
    if sai:
        dung("lời trong phân cảnh khác kịch bản, sửa trước khi tốn hạn mức tạo giọng:\n" + "\n".join(sai))
    tong, thieu = 0, []
    for nv in dict.fromkeys(t["ai"] for t in ds):
        text, cau = "", []
        for t in (x for x in ds if x["ai"] == nv):
            loi = t["loi"]
            for a, b in doc_la.items():
                loi = re.sub(re.escape(a), b, loi, flags=re.I)
            text += ("\n\n" if text else "") + (t["the"].strip() + " " if t["the"].strip() else "")
            cau.append(dict(id=t["id"], a=len(text), b=len(text) + len(loi), loi=loi))
            text += loi
        x = d.get("nhan_vat", {}).get(nv, {})
        gid = str(x.get("giong_id") or "")
        if not gid or gid.startswith("["):
            gid = "[CHỌN GIỌNG]"
            thieu.append(nv)
        ts = dict(voiceId=gid, text=text, language="vi", speed=x.get("toc_do", 1.0), withTimestamps=True,
                  outputFormat=dict(encoding="mp3", sample_rate_hertz=44100), title=f"{d.get('ten', 'phim')[:30]} {nv}")
        (g / f"{nv}.loi.json").write_text(json.dumps(dict(nhan_vat=nv, tham_so=ts, cau=cau), ensure_ascii=False, indent=1), encoding="utf-8")
        tong += len(text)
        print(f"{nv}: {len(cau)} câu, {len(text)} ký tự, giọng {ts['voiceId']}" + ("" if nv not in thieu else "  <- chưa chọn giọng, điền giong_id trong nhan_vat"))
        if len(text) > 10000:
            dung(f"{nv} quá 10.000 ký tự, tách phim làm hai.")
    if thieu:
        print("CHƯA GỬI ĐƯỢC: còn thiếu giọng của", ", ".join(thieu))
    print(f"Tổng {tong} ký tự. Mỗi nhân vật gọi create_speech một lần bằng tham_so trong tệp .loi.json,")
    print("tải audio về giong/<NV>.mp3 và ghi nguyên kết quả trả về vào giong/<NV>.json.")
    return 0


def tim_chu(o):
    """Danh sách original_characters ở bất kỳ tầng nào của kết quả HeyGen (kể cả kết quả bọc trong chuỗi JSON)."""
    if isinstance(o, str) and "original_characters" in o:
        try:
            return tim_chu(json.loads(o))
        except ValueError:
            return None
    if isinstance(o, dict):
        if isinstance(o.get("original_characters"), list):
            return o["original_characters"]
        o = list(o.values())
    if isinstance(o, list):
        for v in o:
            r = tim_chu(v)
            if r:
                return r
    return None


def moc_theo_chu(chu, cau):
    ra = []
    for c in cau:
        k = [x for x in chu[c["a"]:c["b"]] if x.get("end_time") is not None and str(x.get("text", "")).strip()]
        if not k:
            return None
        ra.append((float(k[0]["start_time"]), float(k[-1]["end_time"])))
    return ra


def moc_theo_lang(x, cau):
    """Không có mốc chữ: chọn N-1 khoảng lặng gần đúng tỷ lệ độ dài lời."""
    d = db(x)
    v = cum(d, ho=0.10)
    if not v:
        return None
    n = len(cau)
    if n == 1:
        return [(v[0][0], v[-1][1])]
    ho = [(v[i][1], v[i + 1][0]) for i in range(len(v) - 1)]
    if len(ho) < n - 1:
        return None
    dai = [len(c["loi"]) + 4 for c in cau]
    dau, cuoi, tong = v[0][0], v[-1][1], sum(dai)
    dich, s = [], 0
    for k in dai[:-1]:
        s += k
        dich.append(dau + (cuoi - dau) * s / tong)
    gia = lambda i, j: abs((ho[j][0] + ho[j][1]) / 2 - dich[i]) - 3.0 * min(ho[j][1] - ho[j][0], 1.0)
    INF = float("inf")
    f = [[INF] * len(ho) for _ in dich]
    t = [[-1] * len(ho) for _ in dich]
    for i in range(len(dich)):
        for j in range(i, len(ho)):
            if i == 0:
                f[i][j] = gia(i, j)
            else:
                m = min(range(i - 1, j), key=lambda q: f[i - 1][q])
                f[i][j], t[i][j] = f[i - 1][m] + gia(i, j), m
    j = min(range(len(ho)), key=lambda q: f[-1][q])
    chon = []
    for i in range(len(dich) - 1, -1, -1):
        chon.append(j)
        j = t[i][j]
    chon = [ho[j] for j in reversed(chon)]
    return list(zip([dau] + [b for _, b in chon], [a for a, _ in chon] + [cuoi]))


def can_muc(x, rms=0.12):
    s = [v for v in x if abs(v) > 330]
    if not s:
        return x
    k = rms * 32768 / math.sqrt(sum(v * v for v in s) / len(s))
    k = min(k, 32000 / max(1, max(abs(v) for v in x)))
    return array.array("h", (int(v * k) for v in x))


def mep(x, vao=0.01, ra=0.03):
    a, b = min(int(vao * SR), len(x)), min(int(ra * SR), len(x))
    for i in range(a):
        x[i] = int(x[i] * i / a)
    for i in range(b):
        x[-1 - i] = int(x[-1 - i] * i / b)
    return x


def cat(d, g):
    ds, dai, loi = cac_cau(d), {}, []
    for nv in dict.fromkeys(t["ai"] for t in ds):
        f = g / f"{nv}.loi.json"
        if not f.exists():
            dung(f"chưa có {f}. Chạy `soan` trước.")
        cau = json.loads(f.read_text(encoding="utf-8"))["cau"]
        if [c["id"] for c in cau] != [t["id"] for t in ds if t["ai"] == nv]:
            dung(f"lời của {nv} đã đổi sau khi tạo giọng. Chạy lại `soan` rồi tạo lại giọng {nv}.")
        am = next((g / f"{nv}{e}" for e in (".mp3", ".wav", ".m4a") if (g / f"{nv}{e}").exists()), None)
        if not am:
            dung(f"chưa có tệp giọng {g / (nv + '.mp3')}.")
        x, m, nguon = doc(am), None, "mốc chữ HeyGen"
        kq = g / f"{nv}.json"
        if kq.exists():
            try:
                chu = tim_chu(json.loads(kq.read_text(encoding="utf-8")))
            except ValueError:
                chu = None
            m = moc_theo_chu(chu, cau) if chu else None
        if not m:
            m, nguon = moc_theo_lang(x, cau), "khoảng lặng (nghe lại từng câu, có thể cắt lệch)"
        if not m:
            dung(f"không tách được câu của {nv}. Tạo lại giọng với withTimestamps=true và lưu kết quả vào {kq}.")
        print(f"{nv}: {len(cau)} câu, cắt theo {nguon}")
        for i, (c, (a, b)) in enumerate(zip(cau, m)):
            tran = m[i + 1][0] if i + 1 < len(m) else len(x) / SR
            a2, b2 = max(0, a - .03, m[i - 1][1] if i else 0), min(b + .08, tran)
            y = x[int(a2 * SR):int(b2 * SR)]
            v = cum(db(y), sau=32)
            if v:
                y = y[int(max(0, v[0][0] - .03) * SR):int((v[-1][1] + .08) * SR)]
            y = mep(can_muc(y))
            ghi_wav(g / "cau" / f"{c['id']}.wav", y)
            dai[c["id"]] = round(len(y) / SR, 2)
    (g / "cau.json").write_text(json.dumps(dai, ensure_ascii=False, indent=1), encoding="utf-8")
    im = array.array("h", bytes(2 * int(HO_CAU * SR)))
    (g / "gui").mkdir(exist_ok=True)
    for c in d["clip"]:
        for nv in dict.fromkeys(t["ai"] for t in ds if t["clip"] == c["ma"] and not t["dan"]):
            y = array.array("h")
            for t in ds:
                if t["clip"] == c["ma"] and t["ai"] == nv and not t["dan"]:
                    with wave.open(str(g / "cau" / f"{t['id']}.wav")) as w:
                        y.frombytes(w.readframes(w.getnframes()))
                    y.extend(im)
            thieu = int(NGAN_NHAT * SR) - len(y)
            if thieu > 0:
                y.extend(array.array("h", bytes(2 * thieu)))
            if len(y) > DAI_NHAT * SR:
                loi.append(f"{c['ma']}: giọng {nv} dài {len(y) / SR:.1f} giây, Happy Wan nhận tối đa 45.")
            f = g / "gui" / f"{c['ma']}-{nv}.mp3"
            subprocess.run([ff(), "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "192k", str(f)], input=y.tobytes(), check=True)
            print(f"  gửi {f.name}: {len(y) / SR:.1f} giây")
    canh = {}
    for t in ds:
        canh.setdefault((t["clip"], t["canh"], t["tu"], t["den"]), []).append(t["id"])
    for (c, i, a, b), ids in canh.items():
        can = sum(dai[k] for k in ids) + .3 * (len(ids) + 1)
        noi = sum(dai[k] for k in ids)
        if noi + .15 * (len(ids) + 1) > b - a:
            loi.append(f"{c} cảnh {i}: lời đọc thật {noi:.1f} giây, cảnh chỉ {b - a:.1f}. Nới lên {can:.1f} giây hoặc cắt lời.")
        elif can > b - a:
            print(f"NHẮC  {c} cảnh {i}: lời {noi:.1f} giây trong cảnh {b - a:.1f}, hơi sát. Nên {can:.1f}.")
    for x in loi:
        print("LỖI  ", x)
    print("KẾT QUẢ:", f"CÒN {len(loi)} LỖI, sửa mốc giây trong phan-canh.json rồi chạy lại." if loi else "ĐẠT, giọng tham chiếu nằm trong giong/gui/.")
    return 1 if loi else 0


DAI = [(150, 350), (350, 600), (600, 900), (900, 1400), (1400, 2100), (2100, 3000), (3000, 4200), (4200, 6500)]


def nghe(vao, pcm=None):
    """Dấu vết âm thanh: mỗi 10 ms một véc tơ 8 dải tần (log), đã bỏ phần nền chung. Trả thêm độ lớn từng khung."""
    n = len(DAI)
    loc = f"[0:a]aformat=channel_layouts=mono,aresample=16000,asplit={n}" + "".join(f"[a{i}]" for i in range(n)) + ";"
    loc += ";".join(f"[a{i}]highpass=f={x},lowpass=f={y}[b{i}]" for i, (x, y) in enumerate(DAI)) + ";"
    loc += "".join(f"[b{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1[o]"
    dau = ["-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-"] if pcm is not None else ["-i", str(vao)]
    r = subprocess.run([ff(), "-v", "error", *dau, "-filter_complex", loc, "-map", "[o]", "-ar", "16000", "-ac", "1", "-f", "s16le", "-"],
                       input=pcm.tobytes() if pcm is not None else None, capture_output=True)
    if r.returncode:
        dung("ffmpeg không tách được dải tần: " + r.stderr.decode(errors="replace")[:200])
    x = array.array("h")
    x.frombytes(r.stdout[:len(r.stdout) // 2 * 2])
    m = len(x) // n                                 # n dải nối tiếp nhau, mỗi dải dài bằng nhau
    return [[math.log10(sum(v * v for v in x[k * m + i:k * m + i + 160:2]) / 80 + 30) for k in range(n)] for i in range(0, m - 159, 160)]


def chuan(f):
    """Bỏ mức chung từng dải, thêm độ lớn cả khung, để so hai bản thu khác nhau."""
    n, m = len(DAI), max(1, len(f))
    tb = [sum(v[k] for v in f) / m for k in range(n)]
    ra = []
    for v in f:
        w = [v[k] - tb[k] for k in range(n)]
        g = sum(w) / n
        ra.append([x - g for x in w] + [g * 1.2])
    return ra


def do_theo(mau, im, dich):
    """DTW tìm đoạn con: mẫu (giọng HeyGen) nằm ở đâu trong dich (tiếng gốc của cảnh). Trả (sai số, đường đi i -> j)."""
    I, J, INF = len(mau), len(dich), 1e9
    def nho(f, bot):
        nguong = sorted(v[-1] for v in f)[int(len(f) * .95)] - bot
        return [v[-1] < nguong for v in f]
    lang, to = nho(dich, 1.8), [not x for x in nho(mau, 1.8)]      # chỗ clip đang im thì không thể là chỗ đang nói
    kc = lambda i, j: sum(abs(p - q) for p, q in zip(mau[i], dich[j])) + (3.0 if to[i] and lang[j] else 0.0)
    t = [[INF] * J for _ in range(I)]
    v = [[0] * J for _ in range(I)]
    d1 = [[]] * I
    for i in range(I):
        d = [kc(i, j) for j in range(J)]
        d1[i] = d
        ti = t[i]
        for j in range(J):
            if i == 0:
                g, k = 0.0, 0
            else:
                g, k = INF, 0
                if j >= 1:
                    g, k = t[i - 1][j - 1], 1
                    if j >= 2 and t[i - 1][j - 2] + .5 < g:
                        g, k = t[i - 1][j - 2] + .5, 2
                    if i >= 2 and t[i - 2][j - 1] + d1[i - 1][j - 1] + .5 < g:
                        g, k = t[i - 2][j - 1] + d1[i - 1][j - 1] + .5, 3
            g += d[j]
            if im[i] and i and j and ti[j - 1] + .4 * d[j] < g:      # chỗ nghỉ trong câu: miệng nghỉ bao lâu cũng được
                g, k = ti[j - 1] + .4 * d[j], 4
            ti[j], v[i][j] = g, k
    j = min(range(J), key=lambda q: t[I - 1][q])
    sai, i, di = t[I - 1][j] / I, I - 1, {}
    while True:
        di.setdefault(i, j)                         # khung cuối cùng của j ứng với i
        k = v[i][j]
        if k == 0:
            break
        if k == 3:
            di.setdefault(i - 1, j)
        i, j = (i - 1, j - 1) if k == 1 else (i - 1, j - 2) if k == 2 else (i - 2, j - 1) if k == 3 else (i, j - 1)
        if k == 4:
            di[i] = min(di[i], j) if i == 0 else di[i]
    return sai, di


def khop(d, g, ma, video, ra):
    ds = [t for t in cac_cau(d) if t["clip"] == ma and not t["dan"]]
    if not ds:
        dung(f"clip {ma} không có câu thoại.")
    goc = doc(video)
    vet = nghe(video)
    n = len(goc)
    lon = [1.0] * (n // H + 2)
    lop = array.array("i", bytes(4 * n))
    het, xau, bang = 0, 0, []
    for so, t in enumerate(ds):
        f = g / "cau" / f"{t['id']}.wav"
        if not f.exists():
            dung(f"chưa có {f}. Chạy `cat` trước.")
        y = doc(f)
        a = max(het, int((t["tu"] - .25) * 100), 0)
        cung = [x for x in ds[so + 1:] if x["canh"] == t["canh"]]
        b = min(len(vet), int((t["den"] + .25) * 100) - 45 * len(cung))
        s = cum(db(y), sau=30) or [(0, len(y) / SR)]
        mau = nghe(None, y)
        i0, i1 = int(s[0][0] * 100), min(len(mau), int(s[-1][1] * 100))
        mau = mau[i0:i1]
        im = [not any(p * 100 <= i + i0 < q * 100 for p, q in s) for i in range(len(mau))]
        if b - a < len(mau) * .55 or len(mau) < 8:
            print(f"XẤU   cảnh {t['canh']} {t['ai']}: cảnh ngắn hơn lời, không đặt được: {t['loi'][:50]}")
            xau += 1
            continue
        sai, di = do_theo(chuan(mau), im, chuan(vet[a:b]))
        o_dau = lambda z: (a + di.get(min(max(z, 0), len(mau) - 1), di[min(di, key=lambda q: abs(q - z))])) / 100
        he, lech, k = [], 0.0, []
        for p, q in s:
            u, w = o_dau(int(p * 100) - i0), o_dau(int(q * 100) - 1 - i0) + .01
            if k and u < k[-1][1] + .02:
                u = k[-1][1] + .02
            r = (q - p) / max(w - u, .05)
            r2 = min(max(r, CO), GIAN)
            he.append(r2)
            lech = max(lech, abs(u + (q - p) / r2 - w))
            r1 = subprocess.run([ff(), "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af",
                                 f"atrim={max(0, p - .02):.3f}:{q + .05:.3f},asetpts=PTS-STARTPTS,atempo={r2:.4f}", "-f", "s16le", "-"],
                                input=y.tobytes(), capture_output=True, check=True).stdout
            z = array.array("h")
            z.frombytes(r1[:len(r1) // 2 * 2])
            mep(z, .008, .025)
            o = int(max(0, u - .02 / r2) * SR)
            for m in range(min(len(z), n - o)):
                lop[o + m] += z[m]
            k.append((u, u + (q - p) / r2))
        het = int(k[-1][1] * 100)
        for m in range(max(0, int((k[0][0] - .06) * 100)), min(len(lon), int((max(k[-1][1], w) + .10) * 100))):
            lon[m] = 0.0
        tot = lech <= .15 and sai <= NGUONG
        xau += not tot
        bang.append(dict(id=t["id"], tu=round(k[0][0], 2), den=round(k[-1][1], 2), sai=round(sai, 2), lech=round(lech, 2)))
        print(f"{'ĐẠT  ' if tot else 'XẤU  '} cảnh {t['canh']} {t['ai']} {k[0][0]:.2f} đến {k[-1][1]:.2f} giây, tốc độ {min(he):.2f} đến {max(he):.2f}, đuôi lệch {lech:.2f} giây, khác tiếng {sai:.2f}: {t['loi'][:50]}"
              + ("" if sai <= NGUONG else "  <- clip có thể nói sai chữ, nghe lại") + ("" if lech <= .15 else "  <- miệng dài hoặc ngắn hơn lời"))
    # tiếng gốc: tắt ở chỗ có lời, chuyển mềm 40 ms
    mem = [sum(lon[max(0, i - 2):i + 3]) / len(lon[max(0, i - 2):i + 3]) for i in range(len(lon))]
    tron = array.array("h", (max(-32000, min(32000, int(goc[i] * mem[i // H]) + lop[i])) for i in range(n)))
    ra.mkdir(parents=True, exist_ok=True)
    w, mp4 = ra / f"{ma}-tieng.wav", ra / f"{ma}-khop.mp4"
    ghi_wav(w, tron)
    (ra / f"{ma}-khop.json").write_text(json.dumps(bang, ensure_ascii=False, indent=1), encoding="utf-8")
    subprocess.run([ff(), "-v", "error", "-y", "-i", str(video), "-i", str(w), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                    "-movflags", "+faststart", str(mp4)], check=True)
    print(f"Ra {mp4}. " + (f"{xau} câu chưa khớp, xem lại." if xau else "Mọi câu đặt được. Vẫn phải mở xem miệng."))
    return 1 if xau else 0


def main():
    p = argparse.ArgumentParser(description="Giọng HeyGen cho clip Happy Wan.")
    p.add_argument("viec", choices=["soan", "cat", "khop"])
    p.add_argument("tep", type=Path)
    p.add_argument("--giong", type=Path, help="thư mục giọng, mặc định giong/ cạnh phan-canh.json")
    p.add_argument("--clip")
    p.add_argument("--video", type=Path)
    p.add_argument("--ra", type=Path)
    o = p.parse_args()
    d = json.loads(o.tep.read_text(encoding="utf-8"))
    g = o.giong or o.tep.resolve().parent / "giong"
    if o.viec == "soan":
        return soan(d, g, o.tep)
    if o.viec == "cat":
        return cat(d, g)
    if not (o.clip and o.video):
        dung("khop cần --clip và --video.")
    return khop(d, g, o.clip, o.video, o.ra or o.tep.resolve().parent / "dung")


if __name__ == "__main__":
    sys.exit(main())
