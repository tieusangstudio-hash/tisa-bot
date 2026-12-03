"""Coach 1:1, chặng 11 (Chạy quảng cáo) và chặng 12 (Đo lường và tối ưu), V4.08: câu lệnh AI và chuẩn hóa kết quả.

Ba kiểu AI, trang gửi kèm dữ liệu đã tính sẵn trên máy (tisa-coach coach-quang-cao.js):
  - qc_mau: viết 3 mẫu quảng cáo cho một tệp khách, một góc đánh, một dạng (video hoặc ảnh).
  - qc_soi: đọc nhật ký số các mẫu đang test (đã chi, số đơn, máy phán), quyết tắt, giữ, tăng và gợi ý mẫu tiếp theo.
  - qc_toi_uu: đọc số các tuần và khâu nghẽn, gợi ý 5 thử nghiệm tối ưu chấm điểm ICE.
"""
from __future__ import annotations

from typing import Any

KIEU = ("qc_mau", "qc_soi", "qc_toi_uu")


def _cat(x: Any, n: int) -> str:
    s = str(x or "")
    return s if len(s) <= n else s[:n] + "…"


def cau_lenh(kieu: str, b: dict, cau: str) -> str:
    du = _cat(b.get("du_lieu"), 8000)
    them = (" YÊU CẦU THÊM CỦA HỌC VIÊN: " + cau) if cau else ""
    if kieu == "qc_mau":
        video = "video" in du.split("DẠNG:", 1)[-1][:40]
        return ("YÊU CẦU MẪU QUẢNG CÁO:\n" + du + "\n\nVIỆC: Viết ĐÚNG 3 mẫu quảng cáo Facebook, TikTok khác nhau rõ rệt cho doanh nghiệp này, theo đúng GÓC ĐÁNH và TỆP KHÁCH ở trên. "
                "Dùng chất liệu thật trong hồ sơ: tên sản phẩm, giá, nỗi đau và lời khách nói ở chân dung khách hàng, giọng văn thương hiệu, ưu đãi hoặc quà ở phễu sản phẩm, "
                "nơi nhận khách ở leadpage. Hook là câu 3 giây đầu khiến đúng tệp khách dừng lướt, dưới 15 chữ, gọi đúng tình huống của họ. "
                "Không bịa số liệu, feedback, cam kết hay ưu đãi không có trong hồ sơ (cần bằng chứng thật thì ghi [chèn ảnh feedback thật]). "
                "Tránh từ dễ bị Facebook từ chối: không nhắm vào đặc điểm cá nhân kiểu \"bạn bị mụn?\", không hứa kết quả tuyệt đối." + them +
                "\nTrả lời DUY NHẤT một JSON:\n"
                '{"mau": [{"hook": "câu 3 giây đầu", "tieu_de": "tiêu đề quảng cáo dưới 40 ký tự", "noi_dung": "nội dung chính 60 đến 120 chữ, xuống dòng bằng \\n", '
                '"hinh": "' + ("quay gì, góc máy, người hay sản phẩm" if video else "ảnh hoặc carousel gồm gì, chữ trên ảnh") + '", '
                + ('"canh": [{"giay": "0 đến 3s", "hinh": "quay gì", "loi": "lời nói hoặc chữ trên màn hình"}], ' if video else "")
                + '"cta": "nút kêu gọi, ví dụ Gửi tin nhắn"}]}. mau đúng 3 mục' + (", canh 3 đến 6 cảnh, tổng 15 đến 30 giây." if video else "."))
    if kieu == "qc_soi":
        return ("NHẬT KÝ TEST QUẢNG CÁO CỦA HỌC VIÊN:\n" + du + "\n\nVIỆC: Đọc số từng mẫu (đã chi, số đơn, chi phí 1 đơn so với mức tối đa) và ra quyết định cho từng mẫu: tat, giu hoặc tang. "
                "Chưa chi đủ một lần mức tối đa thì chưa kết luận mẫu đó là thua (ghi giu và nói chờ thêm). Chỉ ra vì sao mẫu thắng thắng (góc, hook, tệp), "
                "gợi ý 3 mẫu mới nên thử tiếp dựa trên mẫu thắng, và 3 việc làm ngay hôm nay. Viết ngắn, dễ hiểu cho chủ shop." + them +
                "\nTrả lời DUY NHẤT một JSON:\n"
                '{"tong_ket": "2 đến 3 câu", "quyet": [{"mau": "hook hoặc tên mẫu, ngắn", "quyet": "tat|giu|tang", "ly_do": "1 câu"}], '
                '"y_moi": [{"goc": "góc đánh", "hook": "hook mẫu mới"}], "viec": ["việc 1", "việc 2", "việc 3"]}')
    if kieu == "qc_toi_uu":
        return ("SỐ LIỆU ĐO LƯỜNG CỦA HỌC VIÊN:\n" + du + "\n\nVIỆC: Gợi ý ĐÚNG 5 thử nghiệm tối ưu cho tuần tới, ưu tiên nhắm vào KHÂU NGHẼN NHẤT. Mỗi thử nghiệm đổi MỘT thứ, "
                "đo MỘT chỉ số trong 7 ngày, làm được với nguồn lực trong hồ sơ, cụ thể cho đúng sản phẩm và khách của doanh nghiệp này (không chung chung). "
                "Không lặp lại thử nghiệm đã làm; thử nghiệm đã thắng thì gợi ý bước nhân rộng. Chấm ICE thang 1 đến 10: i = tác động lên doanh thu, "
                "c = mức chắc chắn sẽ có tác dụng, e = dễ làm. Sắp xếp theo điểm trung bình giảm dần." + them +
                "\nTrả lời DUY NHẤT một JSON:\n"
                '{"ds": [{"ten": "tên thử nghiệm, dưới 12 chữ", "gia_thuyet": "Nếu ... thì ... vì ...", "lam": "làm gì cụ thể, 1 câu", '
                '"chi_so": "chỉ số đo", "muc_tieu": "con số muốn đạt", "ice": {"i": 8, "c": 6, "e": 9}}], "loi_khuyen": "1 đến 2 câu"}')
    return "HỌC VIÊN HỎI: " + (cau or "")


def _so(x: Any, lo: int = 1, hi: int = 10) -> int:
    try:
        return max(lo, min(hi, int(round(float(x)))))
    except Exception:  # noqa: BLE001
        return 5


def chuan(kieu: str, j: dict) -> dict:
    j = j if isinstance(j, dict) else {}
    if kieu == "qc_mau":
        ra = []
        for m in (j.get("mau") or []):
            if not isinstance(m, dict) or not (str(m.get("hook") or "").strip() or str(m.get("noi_dung") or "").strip()):
                continue
            canh = [c for c in (m.get("canh") or []) if isinstance(c, dict)][:8]
            ra.append({"hook": _cat(m.get("hook"), 200), "tieu_de": _cat(m.get("tieu_de"), 120), "noi_dung": _cat(m.get("noi_dung"), 1500),
                       "hinh": _cat(m.get("hinh"), 400), "cta": _cat(m.get("cta"), 60),
                       "canh": [{"giay": _cat(c.get("giay"), 20), "hinh": _cat(c.get("hinh"), 200), "loi": _cat(c.get("loi"), 300)} for c in canh]})
        return {"mau": ra[:4]}
    if kieu == "qc_soi":
        q = []
        for x in (j.get("quyet") or []):
            if isinstance(x, dict):
                k = str(x.get("quyet") or "").strip().lower()
                q.append({"mau": _cat(x.get("mau"), 120), "quyet": k if k in ("tat", "giu", "tang") else "giu", "ly_do": _cat(x.get("ly_do"), 300)})
        y = [{"goc": _cat(x.get("goc"), 60), "hook": _cat(x.get("hook"), 200)} for x in (j.get("y_moi") or []) if isinstance(x, dict)]
        return {"tong_ket": _cat(j.get("tong_ket"), 800), "quyet": q[:10], "y_moi": y[:5],
                "viec": [_cat(v, 300) for v in (j.get("viec") or []) if isinstance(v, str) and v.strip()][:5]}
    if kieu == "qc_toi_uu":
        ds = []
        for x in (j.get("ds") or []):
            if not isinstance(x, dict) or not str(x.get("ten") or "").strip():
                continue
            ice = x.get("ice") if isinstance(x.get("ice"), dict) else {}
            ds.append({"ten": _cat(x.get("ten"), 120), "gia_thuyet": _cat(x.get("gia_thuyet"), 400), "lam": _cat(x.get("lam"), 300),
                       "chi_so": _cat(x.get("chi_so"), 120), "muc_tieu": _cat(x.get("muc_tieu"), 120),
                       "ice": {"i": _so(ice.get("i")), "c": _so(ice.get("c")), "e": _so(ice.get("e"))}})
        ds.sort(key=lambda d: -(d["ice"]["i"] + d["ice"]["c"] + d["ice"]["e"]))
        return {"ds": ds[:6], "loi_khuyen": _cat(j.get("loi_khuyen"), 400)}
    return j
