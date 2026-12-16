#!/usr/bin/env python3
"""Đọc chat live YouTube (CHỈ ĐỌC, không đăng nhập, không gửi gì) cho cộng sự Chăm Sóc YouTube.

Cách dùng:
  python doc_chat_live_youtube.py <link live hoặc mã video> [--giay 40] [--so 200] [--tep-da-doc <tệp .json>]

- Đọc tin chat mới trong khoảng --giay giây rồi dừng, in mỗi tin một dòng JSON:
  {"id", "luc", "ten", "kenh", "noi_dung", "loai"}
- --tep-da-doc: tệp ghi mã các tin đã in, lần chạy sau bỏ qua tin cũ (dùng cho vòng trực live).
- Cần thư viện pytchat (MIT, github.com/taizan-hokuto/pytchat). Chưa có thì in câu cài và thoát mã 3.
  Cài: <python của TISA BOT> -m pip install pytchat
  (Đã thử 16/12/2026: pytchat 0.5.5 đọc được chat live; chat-downloader 0.2.8 báo "Unable to parse initial video data".)

Trả lời trong chat live vẫn làm bằng Trình duyệt TISA đã đăng nhập kênh (xem SKILL.md), script này không gửi.
"""
import argparse
import json
import re
import sys
import time
from pathlib import Path


def ma_video(s: str) -> str:
    s = (s or "").strip()
    m = re.search(r"(?:v=|youtu\.be/|/live/|/shorts/)([A-Za-z0-9_-]{11})", s)
    if m:
        return m.group(1)
    return s if re.fullmatch(r"[A-Za-z0-9_-]{11}", s) else ""


def main() -> int:
    ap = argparse.ArgumentParser(description="Đọc chat live YouTube (chỉ đọc).")
    ap.add_argument("link")
    ap.add_argument("--giay", type=int, default=40, help="đọc trong bao nhiêu giây (mặc định 40)")
    ap.add_argument("--so", type=int, default=200, help="tối đa bao nhiêu tin mỗi lần (mặc định 200)")
    ap.add_argument("--tep-da-doc", default="", help="tệp .json ghi mã tin đã đọc")
    a = ap.parse_args()

    ma = ma_video(a.link)
    if not ma:
        print(json.dumps({"loi": "Không nhận ra link hoặc mã video YouTube."}, ensure_ascii=False))
        return 2
    try:
        import pytchat
    except ImportError:
        print(json.dumps({"loi": "Chưa cài pytchat. Chạy: %s -m pip install pytchat" % sys.executable}, ensure_ascii=False))
        return 3

    tep = Path(a.tep_da_doc) if a.tep_da_doc else None
    da_doc = set()
    if tep and tep.exists():
        try:
            da_doc = set(json.loads(tep.read_text(encoding="utf-8")))
        except (OSError, ValueError):
            da_doc = set()

    het_gio = time.time() + max(5, a.giay)
    moi = 0
    chat = None
    try:
        chat = pytchat.create(video_id=ma, interruptable=False)
        while chat.is_alive() and time.time() < het_gio and moi < a.so:
            for m in chat.get().sync_items():
                if moi >= a.so or time.time() > het_gio:
                    break
                mid = str(getattr(m, "id", "") or "")
                if not mid or mid in da_doc:
                    continue
                da_doc.add(mid)
                print(json.dumps({
                    "id": mid,
                    "luc": str(getattr(m, "datetime", "") or "")[-8:],
                    "ten": getattr(m.author, "name", ""),
                    "kenh": getattr(m.author, "channelId", ""),
                    "noi_dung": getattr(m, "message", ""),
                    "loai": getattr(m, "type", ""),
                }, ensure_ascii=False), flush=True)
                moi += 1
            time.sleep(1)
    except Exception as e:  # noqa: BLE001
        print(json.dumps({"loi": "Không đọc được chat: %s. Video có đang live và bật chat không?" % str(e)[:200]}, ensure_ascii=False))
        return 1
    finally:
        if chat is not None:
            try:
                chat.terminate()
            except Exception:  # noqa: BLE001
                pass
        if tep:
            try:
                tep.parent.mkdir(parents=True, exist_ok=True)
                tep.write_text(json.dumps(sorted(da_doc)[-5000:]), encoding="utf-8")
            except OSError:
                pass
    print(json.dumps({"xong": True, "tin_moi": moi}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
