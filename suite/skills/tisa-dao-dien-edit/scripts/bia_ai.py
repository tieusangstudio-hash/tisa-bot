#!/usr/bin/env python3
"""Ảnh bìa bằng AI (tự nhiên, giữ đúng khuôn mặt người nói). Chữ tiêu đề tiếng Việt do bia.py đặt lên sau,
để không bao giờ sai dấu (AI vẽ chữ tiếng Việt hay sai). Thay cho kiểu tách nền dán người (nhìn giả).

1) Chuẩn bị (miễn phí):
   python bia_ai.py chuan-bi --vao video.mp4 --du-an DU_AN --giay 2.0 --chu-de "AI agent tự đăng bài Facebook" \
       [--phong-cach tisa-edit-07] [--chu-ai "1 CÂU LỆNH|LÀM 5 VIỆC"]
   -> DU_AN/bia/ai/khung-goc.jpg   (ảnh tham chiếu khuôn mặt, 1080x1920)
      DU_AN/bia/ai/tu-nhien.jpg    (bìa không cần AI: khung thật, chỉnh màu, phông mờ nhẹ kiểu chụp chân dung)
      DU_AN/bia/ai/de-xuat.json + prompt-<so>-<ten>-doc.txt / -ngang.txt  (4 ý bìa, mỗi ý 2 khổ 9:16 và 16:9)
   --chu-ai: cho AI vẽ luôn tiêu đề (chỉ dùng khi chắc mô hình viết đúng dấu tiếng Việt; phải soát chính tả).

2) Tạo ảnh (TỐN CREDIT; trên ChatGPT thì dùng công cụ tạo ảnh của ChatGPT với các prompt ở bước 1):
   python bia_ai.py tao --du-an DU_AN --y 1,2,3,4 --kho doc            # chỉ in số ảnh + nơi tạo, KHÔNG gọi
   python bia_ai.py tao --du-an DU_AN --y 1,2,3,4 --kho doc --dong-y   # sau khi người dùng đồng ý
   Thứ tự: SnapGen (nano-banana-3, khóa SNAPGEN_API_KEY / TISA BOT > Kết nối) -> Gemini (Nano Banana Pro,
   khóa GEMINI_API_KEY / TISA BOT > Cài đặt > Model). Trong TISA BOT có ChatGPT Image (tisa_generate_image) thì ưu tiên nó.
   -> DU_AN/bia/ai/anh-<so>-<kho>.png

3) Ghép để chọn:  python bia_ai.py ghep --du-an DU_AN [--kho doc] [--chu "1 CÂU LỆNH|LÀM 5 VIỆC"]
   -> DU_AN/bia/ai/chon.jpg (các ảnh đã tạo + bìa tự nhiên, có số; --chu thì đặt thử tiêu đề lên từng ảnh)

4) Đặt chữ + đủ 3 nền tảng + chèn khung đầu:
   python bia.py nen-tang --vao video.mp4 --du-an DU_AN --anh-doc DU_AN/bia/ai/anh-2-doc.png \
       [--anh-ngang DU_AN/bia/ai/anh-2-ngang.png] --tieu-de "1 CÂU LỆNH|LÀM 5 VIỆC" --phu "NHÂN SỰ SỐ TỰ CHẠY"
   python bia.py chen --vao DU_AN/xuat/thanh-pham_1080x1920.mp4 --du-an DU_AN --bia DU_AN/bia/nen-tang/bia-tiktok.jpg
"""
import argparse, base64, glob, io, json, os, subprocess, sys, time, urllib.request

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chung import PhongCach, font, mot_khung, thong_tin  # noqa: E402

Y_TUONG = [
    ("chan-dung", "Chân dung + tiêu đề lớn",
     "A tight, flattering close-up portrait of the SAME person from the reference image, confident friendly expression, "
     "looking into the camera, soft professional key light with gentle rim light, the real background softly blurred "
     "with creamy bokeh (shallow depth of field), subtle {mau} color accent in the background light."),
    ("boi-canh", "Bối cảnh đúng chủ đề",
     "The SAME person from the reference image in a natural, believable scene that shows the topic: {chu_de}. "
     "Modern Vietnamese setting (Vietnamese/Asian people only, no Western street or English signs), "
     "candid documentary photo, natural window light, realistic props, {mau} accents in the scene."),
    ("chia-doi", "Trước / sau (chia đôi)",
     "A split composition of the SAME person from the reference image: one side tired and overwhelmed by many tasks "
     "(dim, cool, messy desk), the other side relaxed and smiling while the work is done ({chu_de}) (bright, warm, tidy). "
     "Same clothes and identity on both sides, clean natural photographic look, soft seam between the halves."),
    ("so-lon", "Con số / cảm xúc mạnh",
     "The SAME person from the reference image with a strong, natural surprised-but-happy expression, one hand "
     "gesturing towards the empty side of the frame, clean studio background in {mau} tones with soft gradient light, "
     "high-end YouTube-thumbnail photography, crisp focus on the eyes."),
]

LUAT = ("RULES: Photorealistic photograph, not illustration, not 3D, not cartoon. Keep the person's identity EXACTLY as in "
        "the reference image: same face, eyes, nose, mouth, skin tone, hairstyle, glasses/accessories and clothing. "
        "Natural skin texture, no plastic beauty filter, correct hands. {chu_rule} No logos, no watermark, no UI. ")
KHO = {"doc": ("9:16", "Vertical 9:16 cover. Put the face and eyes in the MIDDLE third (between 35% and 60% of the height). "
                       "Keep the TOP 30% of the frame calm and uncluttered (darker or simple background) for a big title. "
                       "Nothing important in the bottom 15%."),
       "ngang": ("16:9", "Horizontal 16:9 YouTube thumbnail. Person on the RIGHT half, face large (head and shoulders), "
                         "eyes in the upper half. Keep the LEFT 50% calm, simple and slightly darker for a big title. "
                         "Nothing important in the bottom-right corner.")}


def hex_(c): return "#%02x%02x%02x" % tuple(c[:3])


def chuan_bi(a):
    od = os.path.join(a.du_an, "bia", "ai"); os.makedirs(od, exist_ok=True)
    im = mot_khung(a.vao, a.giay, 1080, 1920).convert("RGB")
    im.save(os.path.join(od, "khung-goc.jpg"), quality=95)
    # bìa tự nhiên không cần AI: chỉnh màu nhẹ + phông mờ kiểu chụp chân dung (viền mặt nạ rất mềm, không viền trắng)
    tn = im
    try:
        from tach_nen import TachNen
        mn = TachNen().mat_na(np.asarray(im))
        if mn is not None:
            m = Image.fromarray((np.clip(mn, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(10))
            mo = im.filter(ImageFilter.GaussianBlur(9)); tn = Image.composite(im, mo, m)
    except Exception as e:  # noqa: BLE001
        print("! không làm mờ phông được:", e)
    tn = ImageEnhance.Contrast(tn).enhance(1.08); tn = ImageEnhance.Color(tn).enhance(1.08); tn = ImageEnhance.Sharpness(tn).enhance(1.3)
    w = Image.new("L", tn.size, 0); ImageDraw.Draw(w).ellipse((-300, -200, 1380, 2120), fill=255)
    tn = Image.composite(tn, ImageEnhance.Brightness(tn).enhance(0.72), w.filter(ImageFilter.GaussianBlur(220)))
    tn.save(os.path.join(od, "tu-nhien.jpg"), quality=95)
    pc = PhongCach(a.phong_cach); mau = f"{hex_(pc.mau('mau_chinh'))} and {hex_(pc.mau('mau_toi'))}"
    if a.chu_ai:
        dong = [x.strip() for x in a.chu_ai.split("|") if x.strip()]
        chu_rule = ("Add this Vietnamese title as bold clean sans-serif text in the calm title area, spelled EXACTLY with all "
                    "Vietnamese diacritics, one line each: " + " / ".join(f'"{x}"' for x in dong) + ". No other text.")
    else:
        chu_rule = "Absolutely NO text, letters, numbers or captions anywhere in the image (the title is added later)."
    ds = []
    for i, (ten, mo_ta, p) in enumerate(Y_TUONG, 1):
        muc = {"so": i, "ten": ten, "mo_ta": mo_ta, "prompt": {}}
        for kho, (tl, bo) in KHO.items():
            txt = (p.format(chu_de=a.chu_de or "the video topic", mau=mau) + "\n" + bo + "\n" + LUAT.format(chu_rule=chu_rule) +
                   "\nReference image 1 = the person (identity source).")
            f = os.path.join(od, f"prompt-{i}-{ten}-{kho}.txt"); open(f, "w", encoding="utf-8").write(txt)
            muc["prompt"][kho] = {"tep": f, "ti_le": tl}
        ds.append(muc)
    json.dump({"anh_mau": os.path.join(od, "khung-goc.jpg"), "tu_nhien": os.path.join(od, "tu-nhien.jpg"), "y": ds},
              open(os.path.join(od, "de-xuat.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Ảnh mẫu khuôn mặt:", os.path.join(od, "khung-goc.jpg"))
    print("Bìa tự nhiên (không cần AI):", os.path.join(od, "tu-nhien.jpg"))
    for m in ds: print(f"  Ý {m['so']} · {m['mo_ta']}: {m['prompt']['doc']['tep']}")


# ---------------------------------------------------------------- tạo ảnh
def khoa_gemini():
    for k in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        if os.environ.get(k): return os.environ[k]
    for p in (os.path.expanduser("~/TISABot/server/settings.json"), os.path.expanduser("~/.tisa/settings.json")):
        try:
            d = json.load(open(p, encoding="utf-8")); k = (d.get("model") or {}).get("gemini_api_key") or d.get("gemini_api_key")
            if k: return k
        except Exception:  # noqa: BLE001
            pass
    return ""


def gemini(prompt, anh, ti_le, ra):
    k = khoa_gemini()
    if not k: return False
    im = Image.open(anh).convert("RGB"); im.thumbnail((2048, 2048)); b = io.BytesIO(); im.save(b, "JPEG", quality=92)
    for model in ("gemini-3-pro-image-preview", "gemini-3.1-flash-image-preview"):
        body = {"contents": [{"parts": [{"text": prompt}, {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(b.getvalue()).decode()}}]}],
                "generationConfig": {"responseModalities": ["TEXT", "IMAGE"], "imageConfig": {"aspectRatio": ti_le, "imageSize": "2K"}}}
        rq = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                    data=json.dumps(body).encode(), method="POST",
                                    headers={"Content-Type": "application/json", "x-goog-api-key": k})
        try:
            with urllib.request.urlopen(rq, timeout=240) as r: d = json.loads(r.read())
        except Exception as e:  # noqa: BLE001
            print(f"! Gemini {model}: {str(e)[:160]}"); continue
        for c in d.get("candidates", []):
            for p in c.get("content", {}).get("parts", []):
                dl = p.get("inline_data") or p.get("inlineData")
                if dl and dl.get("data"):
                    open(ra, "wb").write(base64.b64decode(dl["data"])); print(f"  Gemini ({model}) -> {ra}"); return True
    return False


def snapgen(prompt, anh, ti_le, ra):
    sc = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "tisa-thiet-ke-thuong-hieu", "scripts", "tao_anh_snapgen.py")
    if not os.path.exists(sc): return False
    r = subprocess.run([sys.executable, sc, prompt, "--ra", ra, "--ti-le", ti_le, "--do-phan-giai", "2K", "--anh-mau", anh,
                        "--model", "nano-banana-3"], capture_output=True, text=True)
    if r.returncode == 0 and os.path.exists(ra):
        print(f"  SnapGen (nano-banana-3) -> {ra}"); return True
    print("! SnapGen:", (r.stdout + r.stderr).strip()[-300:]); return False


def tao(a):
    od = os.path.join(a.du_an, "bia", "ai"); dx = json.load(open(os.path.join(od, "de-xuat.json"), encoding="utf-8"))
    chon = [int(x) for x in a.y.split(",")]; kho = a.kho.split(",")
    viec = [(m, k) for m in dx["y"] if m["so"] in chon for k in kho]
    if not a.dong_y:
        print(f"SẼ TẠO {len(viec)} ảnh AI (tốn credit): " + ", ".join(f"ý {m['so']} {k}" for m, k in viec))
        print("Nơi tạo: SnapGen nano-banana-3 nếu có khóa, không thì Gemini Nano Banana Pro. Người dùng đồng ý thì chạy lại kèm --dong-y.")
        return
    for m, k in viec:
        pr = open(m["prompt"][k]["tep"], encoding="utf-8").read(); tl = m["prompt"][k]["ti_le"]
        ra = os.path.join(od, f"anh-{m['so']}-{k}.png")
        if not (snapgen(pr, dx["anh_mau"], tl, ra) or gemini(pr, dx["anh_mau"], tl, ra)):
            raise SystemExit("Không tạo được ảnh: chưa có khóa SnapGen/Gemini hoặc dịch vụ lỗi. Dùng ChatGPT Image, "
                             "hoặc dùng bìa tự nhiên bia/ai/tu-nhien.jpg (miễn phí).")


def ghep(a):
    od = os.path.join(a.du_an, "bia", "ai"); ds = sorted(glob.glob(os.path.join(od, f"anh-*-{a.kho}.*")))
    tn = os.path.join(od, "tu-nhien.jpg")
    if a.kho == "doc" and os.path.exists(tn): ds.append(tn)
    if not ds: raise SystemExit("Chưa có ảnh nào trong " + od)
    pc = PhongCach(a.phong_cach); doc = a.kho == "doc"; tw, th = (360, 640) if doc else (560, 315)
    o = Image.new("RGB", (len(ds) * (tw + 16) + 16, th + 70), "white"); d = ImageDraw.Draw(o)
    for i, p in enumerate(ds):
        im = Image.open(p).convert("RGB")
        if a.chu:
            from bia import dat_chu
            im = dat_chu(im.resize((1080, 1920) if doc else (1280, 720), Image.LANCZOS), pc, a.chu.split("|"), [])
        x = 16 + i * (tw + 16); o.paste(im.resize((tw, th), Image.LANCZOS), (x, 56))
        nhan = "TỰ NHIÊN (miễn phí)" if p == tn else f"Ý {os.path.basename(p).split('-')[1]}"
        d.text((x + 4, 14), nhan, font=font(pc, "dam", 30), fill=(0, 0, 0))
    o.save(os.path.join(od, "chon.jpg"), quality=88); print("Ảnh để chọn:", os.path.join(od, "chon.jpg"))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("viec", choices=["chuan-bi", "tao", "ghep"])
    ap.add_argument("--vao"); ap.add_argument("--du-an", required=True); ap.add_argument("--giay", type=float, default=1.0)
    ap.add_argument("--chu-de", default=""); ap.add_argument("--chu-ai"); ap.add_argument("--phong-cach")
    ap.add_argument("--y", default="1,2,3,4"); ap.add_argument("--kho", default="doc"); ap.add_argument("--dong-y", action="store_true")
    ap.add_argument("--chu")
    a = ap.parse_args()
    {"chuan-bi": chuan_bi, "tao": tao, "ghep": ghep}[a.viec](a)
