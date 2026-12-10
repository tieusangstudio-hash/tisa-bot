#!/usr/bin/env python3
"""Gọi HeyGen API v3: liệt kê avatar/giọng, tạo video avatar từ kịch bản, theo dõi trạng thái, tải MP4 (+ phụ đề .srt) về.

Nguồn tài liệu chính thức (đối chiếu ngày 10/12/2026):
  - Create video ............ https://developers.heygen.com/docs/reference/create-video          (POST /v3/videos)
  - Get video ............... https://developers.heygen.com/reference/get-video                   (GET /v3/videos/{video_id})
  - List avatar looks ....... https://developers.heygen.com/reference/list-avatar-looks           (GET /v3/avatars/looks)
  - Get avatar look ......... https://developers.heygen.com/reference/get-avatar-look             (GET /v3/avatars/looks/{look_id})
  - Voices overview ......... https://developers.heygen.com/docs/voices/overview                  (GET /v3/models/audio/voices)
  - Generate avatar video ... https://developers.heygen.com/generate-avatar-video                 (quy trình Digital Twin, engine)
  - Voice in avatar videos .. https://developers.heygen.com/docs/voice-in-avatar-videos           (voice_settings)
Tóm tắt: máy chủ https://api.heygen.com, khóa gửi ở header x-api-key. Tạo video: type "avatar", avatar_id (= id của look),
script, voice_id, voice_settings.speed 0.5–1.5, engine.type (heygen-avatar-6 | heygen-avatar-6-turbo | avatar_v | avatar_iv | avatar_iii,
bỏ trống = avatar_iv), aspect_ratio "9:16"/"16:9", resolution "720p"/"1080p"/"4k" (Avatar 6 nhận thêm "2k"),
caption {"file_format": "srt"} (phụ đề rời), output_format "mp4"/"webm" (webm = nền trong suốt). Trả data.video_id.
Trạng thái: pending → processing → completed | failed. Xong có video_url (không chữ), subtitle_url, thumbnail_url, duration.
Link tải có hạn: tải ngay, hết hạn thì gọi lại trạng thái để lấy link mới.

TỐN CREDIT: chỉ lệnh `tao` có --dong-y mới tạo video. Các lệnh khác chỉ đọc, không tốn credit.
Khóa: biến môi trường HEYGEN_API_KEY. Không in, không ghi khóa ra đâu.

Cách dùng:
  python heygen_v3.py --thu                                   # thử khóa: gọi 2 endpoint liệt kê, không tốn credit
  python heygen_v3.py avatar --cua-toi                        # avatar/look của tài khoản (Digital Twin, Photo Avatar)
  python heygen_v3.py avatar --loai digital_twin --so 20
  python heygen_v3.py giong --tieng vi                        # giọng tiếng Việt có sẵn
  python heygen_v3.py giong --cua-toi                         # giọng nhân bản của tài khoản
  python heygen_v3.py tao --avatar LOOK_ID --giong VOICE_ID --tep-kich-ban DU_AN/kich-ban.txt --toc-do 1.05 --khung doc
        # ↑ chưa có --dong-y: chỉ in cấu hình + số phút để đưa vào bản đề xuất
  python heygen_v3.py tao ... --ra DU_AN/nguon --dong-y       # SAU KHI DUYỆT: tạo, chờ xong, tải mp4 + srt
  python heygen_v3.py trang-thai --video-id VIDEO_ID
  python heygen_v3.py tai --video-id VIDEO_ID --ra DU_AN/nguon
"""
import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid

BASE = "https://api.heygen.com"
UA = "TISA-Dao-Dien-Video/1.0 (+heygen)"
DOI = {  # tên gõ tắt -> engine.type
    "6": "heygen-avatar-6", "6-turbo": "heygen-avatar-6-turbo", "turbo": "heygen-avatar-6-turbo",
    "v": "avatar_v", "5": "avatar_v", "iv": "avatar_iv", "4": "avatar_iv", "iii": "avatar_iii", "3": "avatar_iii",
}
THU_TU_DOI = ["heygen-avatar-6", "avatar_v", "avatar_iv", "heygen-avatar-6-turbo", "avatar_iii"]
TEN_DOI = {"heygen-avatar-6": "Avatar 6", "heygen-avatar-6-turbo": "Avatar 6 Turbo", "avatar_v": "Avatar V",
           "avatar_iv": "Avatar IV", "avatar_iii": "Avatar III"}
AM_TIET_MOI_PHUT = 190  # tốc độ đọc tiếng Việt trung bình ở tốc độ 1.0 (âm tiết/phút), để ước số phút


class DinhDang(argparse.RawDescriptionHelpFormatter):
    def add_usage(self, usage, actions, groups, prefix=None):
        return super().add_usage(usage, actions, groups, prefix or "Cách gọi: ")


def lay_khoa(bat_buoc=True):
    k = (os.environ.get("HEYGEN_API_KEY") or "").strip()
    if not k and bat_buoc:
        print("CHƯA CÓ KHÓA HeyGen (HEYGEN_API_KEY). Không gọi HeyGen.")
        print("  • Lấy khóa: đăng nhập app.heygen.com → Settings (Cài đặt) → mục API → tạo/copy API key.")
        print("    (Gói tài khoản cần có quyền dùng API; xem ở trang API của HeyGen.)")
        print("  • Dán vào máy (thay DAN_KHOA_VAO_DAY):")
        print("      Mac/Linux : echo 'export HEYGEN_API_KEY=\"DAN_KHOA_VAO_DAY\"' >> ~/.zshrc && source ~/.zshrc")
        print("      Windows   : setx HEYGEN_API_KEY \"DAN_KHOA_VAO_DAY\"   (rồi mở lại cửa sổ dòng lệnh)")
        print("  • Chưa có khóa: làm Cách 1 trong references/heygen.md (tự tạo trên web HeyGen rồi gửi video vào).")
        sys.exit(2)
    return k


def goi(khoa, pt, duong, tham_so=None, than=None, them_header=None, timeout=60):
    url = BASE + duong + (("?" + urllib.parse.urlencode({k: v for k, v in tham_so.items() if v not in (None, "")})) if tham_so else "")
    h = {"x-api-key": khoa, "Accept": "application/json", "User-Agent": UA}
    du_lieu = None
    if than is not None:
        du_lieu = json.dumps(than).encode("utf-8")
        h["Content-Type"] = "application/json"
    h.update(them_header or {})
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=du_lieu, headers=h, method=pt), timeout=timeout) as r:
            return json.loads(r.read().decode("utf-8") or "{}")
    except urllib.error.HTTPError as e:
        noi = e.read().decode("utf-8", "replace")
        m = ""
        try:
            j = json.loads(noi)
            er = j.get("error") if isinstance(j, dict) else None
            m = (er.get("message") if isinstance(er, dict) else er) or j.get("message") or j.get("detail") or ""
        except Exception:
            m = noi[:200]
        if e.code == 401:
            raise RuntimeError("Khóa HeyGen không đúng hoặc hết hạn. Lấy lại khóa ở app.heygen.com → Settings → API.")
        if e.code == 402 or "credit" in str(m).lower() or "quota" in str(m).lower():
            raise RuntimeError("Tài khoản HeyGen không đủ credit/hạn mức: %s" % str(m)[:200])
        if e.code == 429:
            raise RuntimeError("HeyGen báo gọi quá nhanh. Chờ %s giây rồi thử lại." % (e.headers.get("Retry-After") or "30"))
        if e.code == 409:
            raise RuntimeError("HeyGen báo tài nguyên chưa sẵn sàng hoặc yêu cầu đang chạy: %s" % str(m)[:200])
        raise RuntimeError("HeyGen báo lỗi %s: %s" % (e.code, str(m)[:300]))
    except urllib.error.URLError:
        raise RuntimeError("Không kết nối được HeyGen (kiểm tra mạng).")


def lay_data(d):
    return d.get("data", d) if isinstance(d, dict) else d


def ds_tu(d, *khoa_phu):
    """Lấy danh sách từ phản hồi (data là mảng, hoặc data.voices / voices …)."""
    x = lay_data(d)
    if isinstance(x, list):
        return x
    if isinstance(x, dict):
        for k in khoa_phu + ("items", "list"):
            if isinstance(x.get(k), list):
                return x[k]
    return []


def trang_sau(d):
    """next_token của trang kế (nếu has_more), nằm ở gốc hoặc trong data."""
    if not isinstance(d, dict):
        return None
    for x in (d, d.get("data") if isinstance(d.get("data"), dict) else {}):
        if x.get("next_token") and x.get("has_more", True):
            return x["next_token"]
    return None


# ---------------------------------------------------------------- đọc (miễn phí)
def ds_look(khoa, loai=None, cua_toi=False, cua_heygen=False, so=20, nhom=None):
    ra, tk = [], None
    while len(ra) < so:
        d = goi(khoa, "GET", "/v3/avatars/looks", {"avatar_type": loai, "ownership": "private" if cua_toi else ("public" if cua_heygen else None),
                                                   "group_id": nhom, "limit": min(50, so - len(ra)), "token": tk})
        ra += ds_tu(d)
        tk = trang_sau(d)
        if not tk:
            break
    return ra[:so]


def mot_look(khoa, look_id):
    return lay_data(goi(khoa, "GET", "/v3/avatars/looks/" + urllib.parse.quote(look_id)))


def ds_giong(khoa, tieng=None, gioi=None, cua_toi=False, tim=None, so=20):
    ra, tk = [], None
    while len(ra) < so:
        ts = {"type": "private" if cua_toi else "public", "limit": min(50, so - len(ra)), "token": tk}
        if not cua_toi:  # bộ lọc chỉ áp dụng cho giọng có sẵn (public); private + lọc sẽ bị 400
            ts.update({"language": tieng, "gender": gioi, "query": tim})
        d = goi(khoa, "GET", "/v3/models/audio/voices", ts)
        ra += ds_tu(d, "voices")
        tk = trang_sau(d)
        if not tk:
            break
    return ra[:so]


def in_look(ds):
    if not ds:
        print("(không có avatar nào)")
        return
    for x in ds:
        doi = ", ".join(TEN_DOI.get(e, e) for e in (x.get("supported_api_engines") or [])) or "?"
        print("• %s\n  id: %s · loại: %s · %s%s\n  đời hỗ trợ: %s%s" % (
            x.get("name") or "(không tên)", x.get("id"), x.get("avatar_type") or "?", x.get("gender") or "giới tính ?",
            (" · khung " + x["preferred_orientation"]) if x.get("preferred_orientation") else "", doi,
            ("\n  giọng mặc định: %s" % x["default_voice_id"]) if x.get("default_voice_id") else ""))
        if x.get("status") and x.get("status") != "completed":
            print("  trạng thái: %s %s" % (x["status"], x.get("error") or ""))


def in_giong(ds):
    if not ds:
        print("(không có giọng nào)")
        return
    for x in ds:
        print("• %s · %s · %s%s\n  voice_id: %s%s" % (
            x.get("name") or "(không tên)", x.get("language") or "?", x.get("gender") or "?",
            (" · " + x["locale"]) if x.get("locale") else "", x.get("voice_id") or x.get("id"),
            ("\n  nghe thử: %s" % x["preview_audio_url"]) if x.get("preview_audio_url") else ""))


def viec_thu(khoa):
    print("THỬ KHÓA HeyGen (chỉ đọc, không tốn credit)")
    try:
        l = ds_look(khoa, cua_toi=True, so=5)
        print("✓ Gọi được danh sách avatar (GET /v3/avatars/looks): %d avatar của tài khoản (xem tối đa 5)." % len(l))
        in_look(l)
        g = ds_giong(khoa, tieng="vi", so=5)
        print("\n✓ Gọi được danh sách giọng (GET /v3/models/audio/voices): %d giọng tiếng Việt (xem tối đa 5)." % len(g))
        in_giong(g)
    except RuntimeError as e:
        raise SystemExit("✗ " + str(e))
    print("\nKhóa dùng được.")


# ---------------------------------------------------------------- tạo (tốn credit)
def dem_am_tiet(chu):
    return len(re.findall(r"\w+", chu, flags=re.UNICODE))


def chon_doi(khoa, avatar, muon, tom):
    """Chọn engine: người dùng chỉ định thì kiểm có hỗ trợ không; không thì chọn đời tốt nhất avatar hỗ trợ."""
    look = None
    try:
        look = mot_look(khoa, avatar)
    except RuntimeError as e:
        tom.append("! Không đọc được thông tin avatar (%s). Gửi theo lựa chọn của bạn." % e)
    ho_tro = list((look or {}).get("supported_api_engines") or [])
    if look:
        tom.append("Avatar: %s (%s)" % (look.get("name") or avatar, look.get("avatar_type") or "?"))
    if muon:
        e = DOI.get(muon.lower(), muon)
        if ho_tro and e not in ho_tro:
            raise SystemExit("Avatar này không hỗ trợ %s. Hỗ trợ: %s" % (TEN_DOI.get(e, e), ", ".join(TEN_DOI.get(x, x) for x in ho_tro)))
        return e, look
    if not ho_tro:
        return None, look  # để HeyGen tự dùng mặc định (Avatar IV)
    thu_tu = ["avatar_iv", "heygen-avatar-6"] + THU_TU_DOI if (look or {}).get("avatar_type") == "photo_avatar" else THU_TU_DOI
    for e in thu_tu:
        if e in ho_tro:
            return e, look
    return ho_tro[0], look


def doc_kich_ban(a):
    if a.tep_kich_ban:
        with open(a.tep_kich_ban, encoding="utf-8") as f:
            return f.read().strip()
    return (a.kich_ban or "").strip()


def viec_tao(a):
    kb = doc_kich_ban(a)
    if not kb and not a.am_thanh:
        raise SystemExit("Cần --kich-ban, --tep-kich-ban hoặc --am-thanh (link file giọng).")
    if not (0.5 <= a.toc_do <= 1.5):
        raise SystemExit("--toc-do phải từ 0.5 đến 1.5")
    khoa = lay_khoa(bat_buoc=a.dong_y)
    tom = []
    doi, look = (DOI.get((a.doi or "").lower(), a.doi), None) if not khoa else chon_doi(khoa, a.avatar, a.doi, tom)
    if doi == "heygen-avatar-6" and a.nhanh:
        doi = "heygen-avatar-6-turbo"
    if a.do_phan_giai == "2k" and doi not in ("heygen-avatar-6", "heygen-avatar-6-turbo"):
        raise SystemExit("Độ phân giải 2k chỉ dùng với Avatar 6.")
    than = {"type": "avatar", "avatar_id": a.avatar,
            "aspect_ratio": "9:16" if a.khung == "doc" else "16:9", "resolution": a.do_phan_giai,
            "caption": {"file_format": "srt"}, "output_format": "webm" if a.nen_trong else "mp4"}
    if kb:
        than["script"] = kb
        if a.giong:
            than["voice_id"] = a.giong
        than["voice_settings"] = {"speed": round(a.toc_do, 2)}
    else:
        than["audio_url"] = a.am_thanh
    if doi:
        than["engine"] = {"type": doi}
    if a.cu_chi:
        if doi in ("heygen-avatar-6", "heygen-avatar-6-turbo", "avatar_v"):
            than["motion_prompt"] = a.cu_chi
        else:
            tom.append("! Bỏ qua --cu-chi: chỉ Avatar 6 và Avatar V nhận mô tả cử chỉ.")
    if a.tieu_de:
        than["title"] = a.tieu_de
    if a.nen_mau and not a.nen_trong:
        than["background"] = {"type": "color", "value": a.nen_mau}

    giay = dem_am_tiet(kb) / AM_TIET_MOI_PHUT * 60 / a.toc_do if kb else 0
    print("CẤU HÌNH VIDEO HEYGEN")
    for t in tom:
        print("  " + t)
    print("  avatar_id: %s · đời: %s" % (a.avatar, TEN_DOI.get(doi, doi) if doi else ("tự chọn khi có khóa" if not khoa else "mặc định của HeyGen (Avatar IV)")))
    print("  giọng: %s · tốc độ %.2f" % (a.giong or ("file âm thanh" if a.am_thanh else "giọng mặc định của avatar"), a.toc_do))
    print("  khung %s · %s · %s · phụ đề rời .srt (không cháy chữ)" % (than["aspect_ratio"], a.do_phan_giai, "nền trong suốt (webm)" if a.nen_trong else "mp4"))
    if kb:
        print("  kịch bản: %d âm tiết → dự kiến khoảng %d giây (~%.1f phút)" % (dem_am_tiet(kb), round(giay), giay / 60))
    if not a.dong_y:
        print("\nCHƯA TẠO (chưa có --dong-y, không tốn credit).")
        print("Ghi vào bản đề xuất: \"HeyGen ~%.1f phút video, %s, xem số credit trong tài khoản trước khi tạo\"." % (max(giay, 1) / 60, TEN_DOI.get(doi, doi or "đời avatar chọn lúc tạo")))
        print("Người dùng gõ DUYỆT rồi chạy lại đúng lệnh này, thêm --ra DU_AN/nguon --dong-y.")
        return
    if not a.ra:
        raise SystemExit("Thiếu --ra (thư mục lưu video), vd --ra DU_AN/nguon")
    try:
        d = goi(khoa, "POST", "/v3/videos", than=than, them_header={"Idempotency-Key": "tisa-" + uuid.uuid4().hex}, timeout=120)
    except RuntimeError as e:
        raise SystemExit(str(e))
    v = lay_data(d)
    vid = v.get("video_id")
    if not vid:
        raise SystemExit("HeyGen không trả video_id.")
    print("\nĐÃ GỬI LỆNH TẠO. video_id: %s (trạng thái %s)" % (vid, v.get("status")))
    if v.get("resolution_note"):
        print("  Lưu ý độ phân giải: %s" % v["resolution_note"])
    ra = os.path.abspath(os.path.expanduser(a.ra))
    os.makedirs(ra, exist_ok=True)
    with open(os.path.join(ra, "heygen-%s.json" % vid), "w", encoding="utf-8") as f:
        json.dump({"video_id": vid, "gui_luc": time.strftime("%Y-%m-%d %H:%M"), "cau_hinh": than}, f, ensure_ascii=False, indent=1)
    if a.khong_cho:
        print("Không chờ. Xem sau: python heygen_v3.py tai --video-id %s --ra \"%s\"" % (vid, ra))
        return
    cho_va_tai(khoa, vid, ra, a.cho_toi_da)


def trang_thai(khoa, vid):
    return lay_data(goi(khoa, "GET", "/v3/videos/" + urllib.parse.quote(vid)))


def tai_link(url, dich):
    tam = dich + ".dang-tai"
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=300) as r, open(tam, "wb") as f:
        while True:
            k = r.read(1 << 20)
            if not k:
                break
            f.write(k)
    os.replace(tam, dich)
    return dich


def tai_ve(v, ra):
    vid = v.get("video_id") or v.get("id")
    u = v.get("video_url")
    if not u:
        raise SystemExit("Video chưa có link tải.")
    duoi = ".webm" if ".webm" in u.split("?")[0] else ".mp4"
    p = tai_link(u, os.path.join(ra, "heygen-%s%s" % (vid, duoi)))
    print("TẢI XONG: %s%s" % (p, (" · dài %.1f giây" % float(v["duration"])) if v.get("duration") else ""))
    if v.get("subtitle_url"):
        s = tai_link(v["subtitle_url"], os.path.join(ra, "heygen-%s.srt" % vid))
        print("Phụ đề: %s  (dùng: python boc_loi.py --srt \"%s\")" % (s, s))
    return p


def cho_va_tai(khoa, vid, ra, toi_da):
    het = time.time() + toi_da
    cu = None
    while True:
        try:
            v = trang_thai(khoa, vid)
        except RuntimeError as e:
            print("! %s (thử lại sau 20 giây)" % e)
            time.sleep(20)
            continue
        st = v.get("status")
        if st != cu:
            print("  trạng thái: %s" % st, flush=True)
            cu = st
        if st == "completed":
            return tai_ve(v, ra)
        if st == "failed":
            raise SystemExit("HeyGen tạo lỗi: %s %s" % (v.get("failure_code") or "", v.get("failure_message") or ""))
        if time.time() > het:
            raise SystemExit("Chờ quá lâu. Tải sau bằng: python heygen_v3.py tai --video-id %s --ra \"%s\"" % (vid, ra))
        time.sleep(15)


def main():
    ap = argparse.ArgumentParser(description="HeyGen API v3: avatar, giọng, tạo video từ kịch bản, theo dõi, tải về. "
                                             "Chỉ lệnh 'tao' có --dong-y mới tốn credit.",
                                 formatter_class=DinhDang, add_help=False,
                                 epilog="Ví dụ: python heygen_v3.py --thu   ·   python heygen_v3.py tao -h")
    ap._optionals.title = "Tham số"
    ap._positionals.title = "Việc"
    ap.add_argument("-h", "--help", action="help", help="hiện hướng dẫn này rồi thoát")
    ap.add_argument("--thu", action="store_true", help="thử khóa: gọi 2 endpoint liệt kê (avatar, giọng), không tốn credit")
    sp = ap.add_subparsers(dest="viec", metavar="{avatar,giong,tao,trang-thai,tai}")

    def con(ten, mo_ta):
        p = sp.add_parser(ten, help=mo_ta, description=mo_ta, formatter_class=DinhDang, add_help=False,
                          prog="%s %s" % (os.path.basename(sys.argv[0]) or "heygen_v3.py", ten))
        p._optionals.title = "Tham số"
        p.add_argument("-h", "--help", action="help", help="hiện hướng dẫn này rồi thoát")
        return p

    p = con("avatar", "liệt kê avatar (look). id của look dùng làm --avatar khi tạo video")
    p.add_argument("--loai", choices=["digital_twin", "photo_avatar", "studio_avatar"], help="lọc theo loại avatar")
    p.add_argument("--cua-toi", action="store_true", help="chỉ avatar của tài khoản")
    p.add_argument("--cua-heygen", action="store_true", help="chỉ avatar có sẵn của HeyGen")
    p.add_argument("--nhom", help="group_id: chỉ look của một nhân vật")
    p.add_argument("--so", type=int, default=20, help="số avatar tối đa (mặc định 20)")

    p = con("giong", "liệt kê giọng đọc. voice_id dùng làm --giong khi tạo video")
    p.add_argument("--tieng", default="vi", help="mã ngôn ngữ, mặc định vi (tiếng Việt)")
    p.add_argument("--gioi-tinh", choices=["male", "female"], help="male = nam, female = nữ")
    p.add_argument("--tim", help="tìm theo chữ (tên giọng, kiểu giọng)")
    p.add_argument("--cua-toi", action="store_true", help="giọng nhân bản của tài khoản")
    p.add_argument("--so", type=int, default=20, help="số giọng tối đa (mặc định 20)")

    p = con("tao", "tạo video avatar từ kịch bản. Không có --dong-y thì chỉ in cấu hình + số phút")
    p.add_argument("--avatar", required=True, help="id của look (lấy từ lệnh avatar)")
    p.add_argument("--giong", help="voice_id (lấy từ lệnh giong). Bỏ trống = giọng mặc định của avatar")
    p.add_argument("--kich-ban", help="kịch bản đọc (gõ thẳng)")
    p.add_argument("--tep-kich-ban", help="file .txt chứa kịch bản đã duyệt")
    p.add_argument("--am-thanh", help="link file giọng có sẵn (HeyGen chỉ nhép môi, bỏ qua tốc độ)")
    p.add_argument("--toc-do", type=float, default=1.0, help="0.5–1.5. Gợi ý: 1.05 video ngắn, 1.0 giải thích, 0.95 BĐS")
    p.add_argument("--khung", choices=["doc", "ngang"], default="doc", help="doc = 9:16, ngang = 16:9. Mặc định doc")
    p.add_argument("--doi", help="đời avatar: 6, 6-turbo, v, iv, iii (bỏ trống = tự chọn đời tốt nhất avatar hỗ trợ)")
    p.add_argument("--nhanh", action="store_true", help="dùng Avatar 6 Turbo nếu tự chọn ra Avatar 6")
    p.add_argument("--do-phan-giai", choices=["720p", "1080p", "2k", "4k"], default="1080p", help="mặc định 1080p")
    p.add_argument("--nen-trong", action="store_true", help="xuất webm nền trong suốt (avatar phải hỗ trợ tách nền)")
    p.add_argument("--nen-mau", help="màu nền, vd #0E0E0E (không dùng cùng --nen-trong)")
    p.add_argument("--cu-chi", help="mô tả cử chỉ (Avatar 6 / V), vd \"cử chỉ nhẹ, mỉm cười\" — viết tiếng Anh tốt hơn")
    p.add_argument("--tieu-de", help="tên video trong HeyGen")
    p.add_argument("--ra", help="thư mục lưu video (vd DU_AN/nguon). Cần khi --dong-y")
    p.add_argument("--dong-y", action="store_true", help="TẠO THẬT, TỐN CREDIT. Chỉ dùng sau khi người dùng gõ DUYỆT")
    p.add_argument("--khong-cho", action="store_true", help="gửi lệnh xong thoát, không chờ tải")
    p.add_argument("--cho-toi-da", type=int, default=1800, help="chờ tối đa bao nhiêu giây (mặc định 1800)")

    p = con("trang-thai", "xem trạng thái một video (không tốn credit)")
    p.add_argument("--video-id", required=True)

    p = con("tai", "tải video đã xong về máy (mp4 + .srt). Chưa xong thì chờ")
    p.add_argument("--video-id", required=True)
    p.add_argument("--ra", required=True, help="thư mục lưu")
    p.add_argument("--cho-toi-da", type=int, default=1800, help="chờ tối đa bao nhiêu giây (mặc định 1800)")

    a = ap.parse_args()
    if a.thu:
        return viec_thu(lay_khoa())
    if not a.viec:
        ap.print_help()
        return
    if a.viec == "tao":
        return viec_tao(a)
    khoa = lay_khoa()
    try:
        if a.viec == "avatar":
            in_look(ds_look(khoa, a.loai, a.cua_toi, a.cua_heygen, max(1, a.so), a.nhom))
        elif a.viec == "giong":
            in_giong(ds_giong(khoa, a.tieng, a.gioi_tinh, a.cua_toi, a.tim, max(1, a.so)))
        elif a.viec == "trang-thai":
            v = trang_thai(khoa, a.video_id)
            print("video_id: %s · trạng thái: %s%s" % (a.video_id, v.get("status"),
                  (" · dài %.1f giây" % float(v["duration"])) if v.get("duration") else ""))
            if v.get("status") == "failed":
                print("Lỗi: %s %s" % (v.get("failure_code") or "", v.get("failure_message") or ""))
        elif a.viec == "tai":
            ra = os.path.abspath(os.path.expanduser(a.ra))
            os.makedirs(ra, exist_ok=True)
            cho_va_tai(khoa, a.video_id, ra, a.cho_toi_da)
    except RuntimeError as e:
        raise SystemExit(str(e))


if __name__ == "__main__":
    main()
