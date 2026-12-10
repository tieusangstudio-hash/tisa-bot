#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tạo ảnh bằng Gemini (Nano Banana) khi không có ChatGPT.

  python scripts/tao_anh_gemini.py "<prompt tiếng Anh>" --ra <tệp.png> [--ti-le 1:1|16:9|9:16|4:3|3:4] [--anh-mau a.png b.png]

Khóa lấy theo thứ tự: biến môi trường GEMINI_API_KEY / GOOGLE_API_KEY, rồi ~/TISABot/server/settings.json (model.gemini_api_key).
Không bao giờ in khóa ra màn hình. Thử lần lượt các model ảnh, model nào chạy được thì dùng.
"""
from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

MODEL = ["gemini-3-pro-image-preview", "gemini-2.5-flash-image", "gemini-2.5-flash-image-preview"]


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


def tao(prompt: str, ra: Path, ti_le="1:1", anh_mau=()) -> str:
    khoa = lay_khoa()
    if not khoa:
        raise SystemExit("Chưa có khóa Gemini. Vào TISA BOT > Cài đặt > Model để dán khóa Gemini, hoặc đặt biến GEMINI_API_KEY.")
    parts = [{"text": prompt}]
    for a in anh_mau:
        p = Path(a)
        parts.append({"inline_data": {"mime_type": mimetypes.guess_type(p.name)[0] or "image/png",
                                      "data": base64.b64encode(p.read_bytes()).decode()}})
    loi = []
    for model in ([os.environ["GEMINI_IMAGE_MODEL"]] if os.environ.get("GEMINI_IMAGE_MODEL") else MODEL):
        body = {"contents": [{"parts": parts}],
                "generationConfig": {"responseModalities": ["TEXT", "IMAGE"], "imageConfig": {"aspectRatio": ti_le}}}
        req = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            data=json.dumps(body).encode(), method="POST",
            headers={"Content-Type": "application/json", "x-goog-api-key": khoa})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                d = json.loads(r.read())
        except urllib.error.HTTPError as e:
            txt = e.read().decode(errors="ignore")
            if "API key not valid" in txt or "API_KEY_INVALID" in txt:
                raise SystemExit("Khóa Gemini không hợp lệ hoặc đã hết hạn. Tạo khóa mới tại aistudio.google.com/apikey rồi dán vào TISA BOT > Cài đặt > Model.")
            if e.code == 429:
                raise SystemExit("Gemini báo hết hạn mức (429). Đợi một lúc hoặc dùng ChatGPT để tạo ảnh.")
            loi.append(f"{model}: HTTP {e.code} {txt[:160]}")
            continue
        except Exception as e:  # noqa: BLE001
            loi.append(f"{model}: {e}")
            continue
        for c in d.get("candidates", []):
            for p in (c.get("content") or {}).get("parts", []):
                dl = p.get("inlineData") or p.get("inline_data")
                if dl and dl.get("data"):
                    ra.parent.mkdir(parents=True, exist_ok=True)
                    ra.write_bytes(base64.b64decode(dl["data"]))
                    return model
        loi.append(f"{model}: không trả ảnh ({json.dumps(d)[:200]})")
    raise SystemExit("Gemini chưa tạo được ảnh:\n  " + "\n  ".join(loi))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("prompt")
    ap.add_argument("--ra", required=True)
    ap.add_argument("--ti-le", default="1:1")
    ap.add_argument("--anh-mau", nargs="*", default=[])
    a = ap.parse_args()
    m = tao(a.prompt, Path(a.ra), a.ti_le, a.anh_mau)
    print(f"Đã lưu {a.ra} (model {m})")


if __name__ == "__main__":
    sys.exit(main())
