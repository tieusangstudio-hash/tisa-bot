#!/usr/bin/env python3
"""Tạo thư mục kit cho một tiệm spa và file kit.json mặc định.

Dùng:  python3 setup_kit.py --name "spa-an-nhien" [--root ~/spa-kit]
"""
import argparse
import json
import re
import unicodedata
from pathlib import Path

DEFAULT_KIT = {
    "shop": {
        "name": "",
        "service": "gội đầu dưỡng sinh",
        "light_color": "warm yellow",
        "towel_color": "white",
        "bed_length": 190,
        "bed_height": 65,
    },
    "angles": {},          # "G2": {"label": "ngang giường", "plate": "plates/G2.jpg", "scale": "scale/G2.jpg"}
    "therapist": {
        "type": "",        # "real" | "virtual"
        "consent": False,
        "height": 160,
        "description": "",  # English, vd: "black uniform with white collar, hair in a low bun"
        "images": [],
    },
    "schedule": {"aspect": "4:5", "per_day": 3, "review_time": "09:00"},
    "rules": [],           # luật ghi nhớ từ góp ý của người dùng (English)
    "history": [],         # [{"date": "2026-12-17", "client": "K05", "moment": "M1", "angle": "G2", "file": "..."}]
}


def slugify(text: str) -> str:
    text = text.strip().lower().replace("đ", "d")
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    text = re.sub(r"[^a-z0-9\-]+", "-", text)
    return re.sub(r"-+", "-", text).strip("-") or "spa"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--root", default="~/spa-kit")
    args = ap.parse_args()

    kit_dir = Path(args.root).expanduser() / slugify(args.name)
    for sub in ("plates", "scale", "therapist", "output"):
        (kit_dir / sub).mkdir(parents=True, exist_ok=True)

    kit_file = kit_dir / "kit.json"
    if kit_file.exists():
        print(f"Kit đã có sẵn: {kit_file}")
    else:
        kit = json.loads(json.dumps(DEFAULT_KIT))
        kit["shop"]["name"] = args.name
        kit_file.write_text(json.dumps(kit, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"Đã tạo kit: {kit_file}")
    print(kit_dir)


if __name__ == "__main__":
    main()
