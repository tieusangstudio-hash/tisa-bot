#!/usr/bin/env python3
"""Kiểm tra ảnh tạo ra có giữ nguyên bối cảnh của ảnh nền không.

Chia ảnh thành lưới ô, so từng ô giữa ảnh nền và ảnh tạo (sau khi đưa về cùng khung).
Vùng có người chắc chắn đổi, nên chỉ cần phần lớn các ô còn lại giống nhau.

Dùng:  python3 qc_background.py --plate plates/G2.jpg --image output/.../G2_v1.png
Kết quả: JSON {"match": 0.91, "result": "PASS", ...}
"""
import argparse
import json

from PIL import Image, ImageOps

# Python thuần + Pillow, không cần numpy (Python của TISA BOT không kèm numpy).

GRID = 16
TILE_THRESHOLD = 0.80   # độ giống tối thiểu để tính 1 ô là "giữ nguyên"
PASS_RATIO = 0.55       # tỷ lệ ô giữ nguyên tối thiểu để PASS (người chiếm phần còn lại)
WORK = 512


def prep(path: str, size: tuple[int, int] | None = None) -> Image.Image:
    img = ImageOps.exif_transpose(Image.open(path)).convert("L")
    if size:
        img = ImageOps.fit(img, size, Image.LANCZOS)
    return img


def ssim(xa: list, xb: list) -> float:
    """SSIM đơn giản cho một ô (giá trị điểm ảnh 0..1)."""
    c1, c2 = 0.01 ** 2, 0.03 ** 2
    n = len(xa)
    ma, mb = sum(xa) / n, sum(xb) / n
    va = sum((v - ma) ** 2 for v in xa) / n
    vb = sum((v - mb) ** 2 for v in xb) / n
    cov = sum((u - ma) * (v - mb) for u, v in zip(xa, xb)) / n
    return ((2 * ma * mb + c1) * (2 * cov + c2)) / ((ma ** 2 + mb ** 2 + c1) * (va + vb + c2))


def tile_scores(a: Image.Image, b: Image.Image, size: tuple[int, int]) -> list:
    th, tw = size[1] // GRID, size[0] // GRID
    pa = [v / 255.0 for v in a.tobytes()]
    pb = [v / 255.0 for v in b.tobytes()]
    w = size[0]
    scores = []
    for y in range(GRID):
        row = []
        for x in range(GRID):
            xa, xb = [], []
            for yy in range(y * th, (y + 1) * th):
                s = yy * w + x * tw
                xa.extend(pa[s:s + tw])
                xb.extend(pb[s:s + tw])
            row.append(ssim(xa, xb))
        scores.append(row)
    return scores


def ty_le(vals: list, nguong: float) -> float:
    return sum(1 for v in vals if v >= nguong) / len(vals)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--plate", required=True)
    ap.add_argument("--image", required=True)
    ap.add_argument("--pass-ratio", type=float, default=PASS_RATIO)
    args = ap.parse_args()

    gen = Image.open(args.image)
    w, h = gen.size
    scale = WORK / max(w, h)
    size = (max(GRID, int(w * scale)), max(GRID, int(h * scale)))

    a = prep(args.plate, size)
    b = prep(args.image, size)

    s = tile_scores(a, b, size)
    kept = ty_le([v for row in s for v in row], TILE_THRESHOLD)

    # 4 góc ảnh hiếm khi có người: nếu góc đổi nhiều -> nền bị vẽ lại / lệch khung
    k = GRID // 4
    corners = []
    for rows in (s[:k], s[-k:]):
        for row in rows:
            corners += row[:k] + row[-k:]
    corner_kept = ty_le(corners, TILE_THRESHOLD)

    ok = kept >= args.pass_ratio and corner_kept >= 0.5
    reasons = []
    if kept < args.pass_ratio:
        reasons.append("phần lớn bối cảnh đã bị thay đổi so với ảnh nền")
    if corner_kept < 0.5:
        reasons.append("các góc ảnh khác ảnh nền: có thể bị vẽ lại phòng hoặc lệch khung/góc máy")

    print(json.dumps({
        "match": round(kept, 3),
        "corner_match": round(corner_kept, 3),
        "result": "PASS" if ok else "FAIL",
        "reasons": reasons,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
