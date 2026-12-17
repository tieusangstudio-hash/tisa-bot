#!/usr/bin/env python3
"""Tạo / sửa ảnh spa bằng Gemini (Nano Banana) với nhiều ảnh tham chiếu.

Chế độ:
  scene    (mặc định) ảnh nền + ảnh chuẩn tỷ lệ + ảnh KTV  -> thêm người vào ảnh nền
  edit     sửa cục bộ một ảnh đã tạo (--input), kèm ảnh nền + ảnh KTV làm tham chiếu
  portrait tạo chân dung KTV ảo (không cần ảnh tham chiếu, hoặc --refs để tạo góc mới)

Ví dụ:
  python3 generate.py --kit ~/spa-kit/spa-an-nhien --angle G2 --prompt-file p.txt --variants 4
  python3 generate.py --kit ~/spa-kit/spa-an-nhien --angle G2 --mode edit \
      --input output/2026-12-17/G2_v1.png --prompt "Fix only the therapist's left hand..."
  python3 generate.py --mode portrait --prompt "..." --variants 4 --out ./ktv

Chỉ cần Pillow (Python của TISA BOT đã có). Gọi thẳng Gemini REST, không cần cài google-genai.
Khóa lấy theo thứ tự: GEMINI_API_KEY / GOOGLE_API_KEY, rồi ~/TISABot/server/settings.json
(model.gemini_api_key, dán ở TISA BOT > Cài đặt > Model). Không bao giờ in khóa.
"""
import argparse
import base64
import io
import datetime as dt
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

MODELS = {
    "pro": "gemini-3-pro-image-preview",
    "flash": "gemini-3.1-flash-image-preview",
}
MAX_THERAPIST_REFS = 3


def lay_khoa() -> str:
    for k in ("GEMINI_API_KEY", "GOOGLE_API_KEY"):
        if os.environ.get(k):
            return os.environ[k]
    for p in (Path.home() / "TISABot/server/settings.json", Path.home() / ".tisa/settings.json"):
        try:
            d = json.loads(p.read_text(encoding="utf-8"))
            k = (d.get("model") or {}).get("gemini_api_key") or d.get("gemini_api_key")
            if k:
                return k
        except Exception:  # noqa: BLE001
            pass
    return ""


def part_anh(img: Image.Image) -> dict:
    """Ảnh tham chiếu gửi dạng JPEG, cạnh dài tối đa 2048px cho nhẹ."""
    img = img.copy()
    img.thumbnail((2048, 2048))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=92)
    return {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}}


def goi_gemini(api_key: str, model: str, contents: list, aspect: str, size: str) -> dict:
    parts = [{"text": contents[0]}] + [part_anh(i) for i in contents[1:]]
    body = {"contents": [{"parts": parts}],
            "generationConfig": {"responseModalities": ["TEXT", "IMAGE"],
                                 "imageConfig": {"aspectRatio": aspect, "imageSize": size}}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
        data=json.dumps(body).encode(), method="POST",
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key})
    with urllib.request.urlopen(req, timeout=240) as r:
        return json.loads(r.read())


def load_img(path: Path) -> Image.Image:
    img = Image.open(path)
    img.load()
    return img.convert("RGB")


def build_contents(args, kit_dir: Path | None, kit: dict | None):
    """Trả về danh sách [prompt, ảnh...] theo đúng thứ tự Image 1, Image 2..."""
    images: list[Path] = []
    if args.mode in ("scene", "edit"):
        if not kit:
            sys.exit("Thiếu --kit cho chế độ scene/edit")
        angle = kit["angles"].get(args.angle)
        if not angle:
            sys.exit(f"Góc {args.angle} chưa có trong kit.json")
        plate = kit_dir / angle["plate"]
        if args.mode == "scene":
            images.append(plate)
            if angle.get("scale"):
                images.append(kit_dir / angle["scale"])
            else:
                print("CẢNH BÁO: góc này chưa có ảnh chuẩn tỷ lệ, tỷ lệ người có thể sai", file=sys.stderr)
        else:
            if not args.input:
                sys.exit("Chế độ edit cần --input <ảnh cần sửa>")
            images.append(Path(args.input))
            images.append(plate)
        refs = kit["therapist"].get("images", [])[:MAX_THERAPIST_REFS]
        images.extend(kit_dir / r for r in refs)
    if args.refs:
        images.extend(Path(r) for r in args.refs)

    for p in images:
        if not p.exists():
            sys.exit(f"Không tìm thấy ảnh: {p}")

    prompt = args.prompt or Path(args.prompt_file).read_text(encoding="utf-8")
    if kit and kit.get("rules") and args.mode != "portrait":
        prompt += "\n\nADDITIONAL RULES:\n" + "\n".join(f"- {r}" for r in kit["rules"])
    return [prompt] + [load_img(p) for p in images], images


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--kit", help="thư mục kit của tiệm")
    ap.add_argument("--angle", default="G2")
    ap.add_argument("--mode", choices=["scene", "edit", "portrait"], default="scene")
    ap.add_argument("--input", help="ảnh cần sửa (mode edit)")
    ap.add_argument("--refs", nargs="*", help="ảnh tham chiếu bổ sung")
    ap.add_argument("--prompt")
    ap.add_argument("--prompt-file")
    ap.add_argument("--variants", type=int, default=4)
    ap.add_argument("--aspect", default=None, help="4:5, 9:16, 3:4, 1:1 ...")
    ap.add_argument("--size", default="2K", choices=["1K", "2K", "4K"])
    ap.add_argument("--model", default="pro", help="pro | flash | tên model đầy đủ")
    ap.add_argument("--out", help="thư mục lưu (mặc định <kit>/output/<ngày>)")
    args = ap.parse_args()

    if not (args.prompt or args.prompt_file):
        sys.exit("Cần --prompt hoặc --prompt-file")
    api_key = lay_khoa()
    if not api_key:
        sys.exit("Chưa có khóa Gemini. Vào TISA BOT > Cài đặt > Model dán khóa Gemini "
                 "(tạo tại aistudio.google.com/apikey), hoặc đặt biến GEMINI_API_KEY.")

    kit_dir = Path(args.kit).expanduser() if args.kit else None
    kit = json.loads((kit_dir / "kit.json").read_text(encoding="utf-8")) if kit_dir else None
    aspect = args.aspect or (kit["schedule"]["aspect"] if kit else "4:5")

    contents, used = build_contents(args, kit_dir, kit)
    model = MODELS.get(args.model, args.model)

    today = dt.date.today().isoformat()
    out_dir = Path(args.out).expanduser() if args.out else (kit_dir / "output" / today)
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = dt.datetime.now().strftime("%H%M%S")

    saved = []
    for i in range(1, args.variants + 1):
        resp = None
        for attempt in range(3):
            try:
                resp = goi_gemini(api_key, model, contents, aspect, args.size)
                break
            except urllib.error.HTTPError as e:
                txt = e.read().decode(errors="ignore")
                if "API key not valid" in txt or "API_KEY_INVALID" in txt:
                    sys.exit("Khóa Gemini không hợp lệ hoặc đã hết hạn. Tạo khóa mới tại aistudio.google.com/apikey.")
                if e.code == 404 and model == MODELS["pro"]:
                    print(f"Model {model} không còn, chuyển sang {MODELS['flash']}", file=sys.stderr)
                    model = MODELS["flash"]
                    continue
                if e.code in (400, 403):
                    sys.exit(f"Gemini từ chối (HTTP {e.code}): {txt[:300]}")
                if attempt == 2:
                    print(f"Biến thể {i} lỗi: HTTP {e.code} {txt[:200]}", file=sys.stderr)
                else:
                    time.sleep(6 * (attempt + 1))
            except Exception as e:  # lỗi mạng / quá tải: thử lại
                if attempt == 2:
                    print(f"Biến thể {i} lỗi: {e}", file=sys.stderr)
                else:
                    time.sleep(6 * (attempt + 1))
        if resp is None:
            continue
        got = False
        for cand in resp.get("candidates") or []:
            for part in (cand.get("content") or {}).get("parts") or []:
                dl = part.get("inlineData") or part.get("inline_data")
                if dl and dl.get("data"):
                    name = f"{args.angle if args.mode != 'portrait' else 'ktv'}_{args.mode}_{stamp}_v{i}.png"
                    path = out_dir / name
                    path.write_bytes(base64.b64decode(dl["data"]))
                    saved.append(str(path))
                    got = True
                    break
            if got:
                break
        if not got:
            print(f"Biến thể {i}: model không trả ảnh (có thể bị chặn bởi bộ lọc). Thử chỉnh prompt.", file=sys.stderr)

    log_file = out_dir / "log.json"
    log = json.loads(log_file.read_text(encoding="utf-8")) if log_file.exists() else []
    log.append({
        "time": dt.datetime.now().isoformat(timespec="seconds"),
        "mode": args.mode, "angle": args.angle, "model": model, "aspect": aspect,
        "prompt": contents[0], "references": [str(p) for p in used], "outputs": saved,
    })
    log_file.write_text(json.dumps(log, ensure_ascii=False, indent=2), encoding="utf-8")

    print(json.dumps({"outputs": saved}, ensure_ascii=False))


if __name__ == "__main__":
    main()
