#!/usr/bin/env python3
"""Giọng cố định cho nhân vật bằng ElevenLabs (khóa ELEVENLABS_API_KEY trong ~/.tisa-video/khoa.env).

Ví dụ:
  giong_elevenlabs.py mo-hinh                      # model nào đọc được tiếng Việt (miễn phí)
  giong_elevenlabs.py ds                           # giọng trong tài khoản (My Voices)
  giong_elevenlabs.py doc --giong <voice_id> -t "Chào cả nhà nè" -o nghe-thu/g1.mp3
  giong_elevenlabs.py doc --nhan-vat linh -t loi-C01.txt -o giong/C01.mp3     # lấy giọng từ giong.json của nhân vật
  giong_elevenlabs.py doi-giong --nhan-vat linh -i clips/C01-tieng.wav -o giong/C01-doi.mp3

`doc` và `doi-giong` trừ ký tự/credit của tài khoản ElevenLabs.
"""
import argparse
import json
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _khoa import da_phan, doc_prompt, ghi, goi, json_cua, lay_khoa  # noqa: E402

API = "https://api.elevenlabs.io/v1"
MO_HINH_DOC = "eleven_v3"          # đổi bằng --mo-hinh nếu tài khoản chưa có; kiểm bằng lệnh mo-hinh
MO_HINH_DOI = "eleven_multilingual_sts_v2"


def _dau():
    return {"xi-api-key": lay_khoa("ELEVENLABS_API_KEY")}


def _loi(ma, b):
    d = json_cua(b)
    m = d.get("detail") if isinstance(d, dict) else d
    if isinstance(m, dict):
        m = m.get("message") or m.get("status") or m
    if ma == 401:
        return "ElevenLabs từ chối khóa (401)."
    if ma in (402, 429) or "quota" in str(m).lower():
        return "ElevenLabs hết ký tự/hạn mức (%s): %s. Học viên tự nạp hoặc chờ chu kỳ mới." % (ma, m)
    return "ElevenLabs lỗi %s: %s" % (ma, str(m)[:300])


def _giong_nv(ten):
    p = Path.home() / ".autovideo" / "nhan-vat" / ten / "giong.json"
    if not p.exists():
        sys.exit("Nhân vật %s chưa có giong.json (%s)." % (ten, p))
    return json.loads(p.read_text(encoding="utf-8"))


def lenh_mo_hinh(_a):
    ma, b = goi(API + "/models", dau=_dau())
    if ma >= 400:
        sys.exit(_loi(ma, b))
    for m in json_cua(b) if isinstance(json_cua(b), list) else []:
        langs = [l.get("language_id") for l in m.get("languages", [])]
        print("%-32s TTS=%s STS=%s tiếng Việt=%s" % (m.get("model_id"), m.get("can_do_text_to_speech"),
                                                   m.get("can_do_voice_conversion"), "có" if "vi" in langs else "không"))


def lenh_ds(_a):
    ma, b = goi(API + "/voices", dau=_dau())
    if ma >= 400:
        sys.exit(_loi(ma, b))
    for v in json_cua(b).get("voices", []):
        nhan = v.get("labels") or {}
        print("%s | %s | %s | %s" % (v.get("voice_id"), v.get("name"), v.get("category"),
                                     ", ".join("%s=%s" % kv for kv in nhan.items())))


def lenh_doc(a):
    g = _giong_nv(a.nhan_vat) if a.nhan_vat else {}
    giong = a.giong or g.get("ma_giong") or sys.exit("Thiếu --giong hoặc --nhan-vat.")
    chu = doc_prompt(a.t)
    if not chu:
        sys.exit("Thiếu lời (-t chữ hoặc tệp .txt).")
    cai = {"stability": float(g.get("on_dinh", 0.5)), "similarity_boost": 0.8}
    toc = a.toc_do or g.get("toc_do")
    if toc:
        cai["speed"] = float(toc)
    body = {"text": chu, "model_id": a.mo_hinh or g.get("mo_hinh") or MO_HINH_DOC, "voice_settings": cai}
    if a.ngon_ngu:
        body["language_code"] = a.ngon_ngu
    url = "%s/text-to-speech/%s?output_format=mp3_44100_128" % (API, urllib.parse.quote(giong))
    ma, b = goi(url, "POST", _dau(), body, cho=300)
    if ma >= 400:
        sys.exit(_loi(ma, b) + " (thử --mo-hinh eleven_turbo_v2_5 nếu model chưa có)")
    print("XONG:", ghi(a.o, b))


def lenh_doi_giong(a):
    g = _giong_nv(a.nhan_vat) if a.nhan_vat else {}
    giong = a.giong or g.get("ma_giong") or sys.exit("Thiếu --giong hoặc --nhan-vat.")
    body, loai = da_phan([("model_id", a.mo_hinh or MO_HINH_DOI), ("remove_background_noise", "false")], [("audio", a.i)])
    url = "%s/speech-to-speech/%s?output_format=mp3_44100_128" % (API, urllib.parse.quote(giong))
    ma, b = goi(url, "POST", dict(_dau(), **{"Content-Type": loai}), du_lieu=body, cho=300)
    if ma >= 400:
        sys.exit(_loi(ma, b))
    print("XONG:", ghi(a.o, b))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="lenh", required=True)
    sp.add_parser("mo-hinh").set_defaults(f=lenh_mo_hinh)
    sp.add_parser("ds").set_defaults(f=lenh_ds)
    p = sp.add_parser("doc", help="đọc lời bằng giọng cố định (TỐN KÝ TỰ)")
    p.add_argument("--giong")
    p.add_argument("--nhan-vat", help="tên thư mục trong ~/.autovideo/nhan-vat/")
    p.add_argument("-t", required=True, help="lời: chữ hoặc tệp .txt")
    p.add_argument("-o", required=True)
    p.add_argument("--mo-hinh")
    p.add_argument("--toc-do", type=float, help="0.7–1.2")
    p.add_argument("--ngon-ngu", default="vi")
    p.set_defaults(f=lenh_doc)
    p = sp.add_parser("doi-giong", help="đổi giọng một đoạn âm thanh sang giọng cố định (TỐN KÝ TỰ)")
    p.add_argument("--giong")
    p.add_argument("--nhan-vat")
    p.add_argument("-i", required=True, help="tệp âm thanh gốc (wav/mp3), tách từ clip bằng ffmpeg")
    p.add_argument("-o", required=True)
    p.add_argument("--mo-hinh")
    p.set_defaults(f=lenh_doi_giong)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
