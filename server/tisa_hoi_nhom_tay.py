"""Con chuột cam của Hân Hội Nhóm (23/12/2026).

Chủ dặn: ra lệnh cho Hân thì Hân phải thao tác NGAY TRONG công cụ Hội nhóm (5 bước trên trang), bấm bằng con chuột màu cam cho người dùng nhìn thấy,
không được đăng thẳng từ cuộc nói chuyện. Vì vậy máy chủ chỉ soạn DANH SÁCH BƯỚC (mở thẻ, gõ chữ, tick nhóm, bấm nút), trang đang mở nhận và làm
(dashboard/tisa-hoi-nhom-tay.js). Bài lên nhóm bằng đúng nút "Duyệt và chạy" của trang, nên có đủ đợt đăng, nhật ký, giới hạn như người dùng tự bấm.

Một lượt bấm chỉ do MỘT trang làm: trang vừa ra lệnh được nhận trước; trang đóng giữa chừng thì trang khác (hoặc chính nó mở lại) làm lại từ đầu,
trừ khi việc đã xong (kiem() báo đạt)."""
import time
import uuid

T = {"viec": None, "trang": {}, "khung": 0.0}      # khung: lần cuối một khung TISA BOT đang hiện hỏi "có cần mở menu Hội nhóm không"
SONG = 12.0            # trang không hỏi quá chừng này giây coi như đã đóng (trang ẩn được tính rộng hơn vì trình duyệt hãm đồng hồ)
SONG_AN = 75.0


def trang_goi(tid: str, an: bool = False) -> None:
    """Một trang Hội nhóm vừa hỏi máy chủ: còn sống."""
    tid = str(tid or "")[:40]
    if tid:
        T["trang"][tid] = (time.time(), bool(an))
        if len(T["trang"]) > 40:
            for k in sorted(T["trang"], key=lambda k: T["trang"][k][0])[:20]:
                T["trang"].pop(k, None)


def trang_roi(tid: str) -> None:
    T["trang"].pop(str(tid or ""), None)
    v = T["viec"]
    if v and not v["xong"] and v["nhan"] == tid:
        v.update(nhan="", nhip=0.0, mat=v["mat"] + 1, i=0)


def _con_song(tid: str) -> bool:
    x = T["trang"].get(tid)
    return bool(x) and time.time() - x[0] < (SONG_AN if x[1] else SONG)


def co_trang() -> bool:
    return any(_con_song(k) for k in T["trang"])


def co_trang_hien() -> bool:
    return any(_con_song(k) and not x[1] for k, x in T["trang"].items())


def giao(ten: str, buoc: list, uu_tien: str = "", chat: str = "", dau: bool = True) -> dict:
    """Đặt một lượt bấm lên trang. Trả phiếu để nơi gọi canh tới khi xong. dau: lượt đầu của việc này (người dùng đã rời trang giữa việc thì không kéo họ về)."""
    v = {"ma": uuid.uuid4().hex[:10], "ten": str(ten)[:80], "buoc": buoc, "luc": time.time(), "nhan": "", "nhip": 0.0, "i": 0, "nhan_chu": "",
         "xong": False, "ok": False, "loi": "", "huy": False, "mat": 0, "uu_tien": uu_tien if _con_song(uu_tien) else "", "chat": chat, "da_mo": 0.0, "dau": dau}
    T["viec"] = v
    return v


def cho(tid: str = "") -> str:
    """Mã lượt bấm đang chờ một trang nhận ("" = không có). Trang ra lệnh được nhận trước 4 giây, trang ẩn nhường trang đang hiện 3 giây.
    Trang Hội nhóm được giữ sẵn phía sau (tisa-doi-quan.js) mà TISA BOT đang mở trước mặt: chờ khung đưa trang ra cho người dùng nhìn rồi mới bấm."""
    v = T["viec"]
    if not v or v["xong"] or v["huy"] or v["nhan"]:
        return ""
    tuoi = time.time() - v["luc"]
    if v["uu_tien"] and tid != v["uu_tien"] and tuoi < 4:
        return ""
    if not v["uu_tien"] and T["trang"].get(tid, (0, False))[1]:
        if tuoi < 3 and co_trang_hien() or v["dau"] and tuoi < 9 and time.time() - T["khung"] < 8:
            return ""
    return v["ma"]


def can_mo(chat: str = "") -> str:
    """Khung TISA BOT hỏi: có cần tự mở menu Hội nhóm cho Hân làm không (đang có việc chờ mà chưa trang Hội nhóm nào hiện trước mặt).
    Máy đang mở đúng ô chat vừa ra lệnh được gọi trước; 6 giây sau vẫn chưa ai mở thì tới máy khác. Mỗi lần chỉ gọi một máy, khỏi kéo menu của mọi người."""
    v, gio = T["viec"], time.time()
    T["khung"] = gio
    if not v or v["xong"] or v["huy"] or v["nhan"] or gio - v["luc"] > 60 or gio - v["da_mo"] < 8 or co_trang_hien():
        return ""
    if co_trang() and (v["uu_tien"] or not v["dau"]):
        return ""
    if v["chat"] and chat != v["chat"] and gio - v["luc"] < 6:
        return ""
    v["da_mo"] = gio
    return v["ma"]


def nhan(ma: str, tid: str) -> dict:
    v = T["viec"]
    if not v or v["ma"] != ma or cho(tid) != ma:
        return {"ok": True, "nhan": False}
    v.update(nhan=tid, nhip=time.time())
    return {"ok": True, "nhan": True, "ten": v["ten"], "buoc": v["buoc"]}


def nhip(ma: str, tid: str, i: int = 0, chu: str = "") -> dict:
    """Trang báo đang làm tới bước nào. Trả dung=True thì trang ngừng bấm ngay."""
    v = T["viec"]
    if not v or v["ma"] != ma or v["nhan"] != tid or v["huy"] or v["xong"]:
        return {"ok": True, "dung": True}
    v.update(nhip=time.time(), i=int(i or 0), nhan_chu=str(chu or "")[:140])
    return {"ok": True, "dung": False}


def xong(ma: str, tid: str, ok: bool, loi: str = "") -> dict:
    v = T["viec"]
    if v and v["ma"] == ma and v["nhan"] == tid and (not v["xong"] or loi):      # lỗi của nút bấm có khi tới sau khi đã bấm xong (máy chủ từ chối)
        v.update(xong=True, ok=bool(ok), loi=str(loi or "")[:300], nhip=time.time())
    return {"ok": True}


def huy(v: dict) -> None:
    v["huy"] = True
    if T["viec"] is v and v["xong"]:
        T["viec"] = None


def tinh_trang(v: dict) -> str:
    """"xong" | "dang" | "cho" (chưa trang nào nhận) | "mat" (trang đang làm bị đóng, đã đưa lại cho trang khác)."""
    if v["xong"]:
        return "xong"
    if v["nhan"]:
        an = T["trang"].get(v["nhan"], (0, False))[1]
        if time.time() - v["nhip"] > (70 if an else 20):
            v.update(nhan="", mat=v["mat"] + 1, i=0, luc=time.time())
            return "mat"
        return "dang"
    return "cho"


def gan(app, goc: str) -> None:
    from fastapi import Request

    @app.get(goc + "/tay/cho")
    async def _cho(trang: str = "", an: int = 0):
        trang_goi(trang, bool(an))
        return {"ok": True, "tay": cho(trang)}

    @app.post(goc + "/tay/{viec}")
    async def _tay(viec: str, request: Request):
        try:
            y = await request.json()
        except Exception:  # noqa: BLE001
            y = {}
        ma, tid = str(y.get("ma") or ""), str(y.get("trang") or "")[:40]
        if viec == "roi":
            trang_roi(tid)
            return {"ok": True}
        trang_goi(tid, bool(y.get("an")))
        if viec == "nhan":
            return nhan(ma, tid)
        if viec == "nhip":
            return nhip(ma, tid, y.get("i") or 0, y.get("chu") or "")
        if viec == "xong":
            return xong(ma, tid, bool(y.get("ok")), y.get("loi") or "")
        return {"ok": False, "error": "không rõ việc"}


# ================================================================ viết các bước bấm (trang hiểu đúng các loại này, xem tisa-hoi-nhom-tay.js)
def o(thuoc_tinh: str, gt=None, truoc: str = "") -> str:
    """Chỗ cần bấm: o("data-nhom", link) -> [data-nhom="link"], chữ có dấu nháy vẫn đúng."""
    return truoc + ("[%s]" % thuoc_tinh if gt is None else '[%s="%s"]' % (thuoc_tinh, str(gt).replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\a ")))


def the(tab: str) -> dict:
    return {"l": "the", "t": tab}


def don(k: str, **kw) -> dict:
    """Bỏ lọc, bỏ chọn cũ ở màn đó để thứ sắp bấm chắc chắn đang hiện."""
    return dict(kw, l="don", k=k)


def bam(css: str, nhan: str, **kw) -> dict:
    return dict(kw, l="bam", o=css, n=nhan)


def go(css: str, chu, nhan: str, **kw) -> dict:
    return dict(kw, l="go", o=css, v=str(chu if chu is not None else ""), n=nhan)


def chon(css: str, gt, nhan: str, **kw) -> dict:
    return dict(kw, l="chon", o=css, v=str(gt or ""), n=nhan)


def tich(css: str, co: bool, nhan: str, **kw) -> dict:
    return dict(kw, l="tich", o=css, v=bool(co), n=nhan)


def tich_dung(thuoc_tinh: str, ds: list, nhan: str) -> dict:
    """Trong một danh sách ô vuông: chỉ các ô có tên trong ds được tick, ô khác bỏ tick."""
    return {"l": "tich_dung", "o": "[%s]" % thuoc_tinh, "a": thuoc_tinh, "ds": [str(x) for x in ds], "n": nhan}


def cho_thay(css: str, nhan: str = "", ms: int = 8000, mat: bool = False) -> dict:
    return {"l": "cho", "o": css, "n": nhan, "ms": ms, "mat": mat}


def hop(nhan: str = "Đồng ý trong hộp xác nhận") -> dict:
    return {"l": "hop", "n": nhan}


def tro(css: str, nhan: str, ms: int = 900) -> dict:
    return {"l": "tro", "o": css, "n": nhan, "ms": ms, "qua": True}


def danh_muc(ten: str, co: bool = True) -> list:
    """Chọn danh mục ở thanh trên cùng; chưa có thì tạo ngay tại đó."""
    if not ten:
        return [bam(o("data-dm-chung", "", "#dmbar "), "Tất cả danh mục", qua=True)]
    if co:
        return [bam(o("data-dm-chung", ten, "#dmbar "), "Danh mục " + ten)]
    return [bam(o("data-dm-chung-mo"), "Tạo danh mục"), go(o("data-dm-chung-moi"), ten, "Tên danh mục"), bam(o("data-dm-chung-tao"), "Tạo"), cho_thay(o("data-dm-chung", ten, "#dmbar "), "danh mục " + ten)]
