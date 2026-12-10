# Kho font, nhạc, hiệu ứng âm thanh của TISA

Gói skill chỉ chứa **mục lục** (nhẹ). Tệp thật tải về máy một lần bằng `scripts/tisa/tai_kho.py`, để ở `~/.tisa-video/kho/`.

| Phần | Số lượng | Mục lục | Quyền dùng |
|---|---|---|---|
| `font/` | 342 font Việt hóa (nhóm: có chân, không chân, viết tay, trang trí…) | `kho-data/muc-luc-font.json` | Chưa kiểm từng font. Font miễn phí cá nhân có thể cần mua bản quyền khi dùng thương mại: video quảng cáo có tiền thì ưu tiên font Google Fonts (Be Vietnam Pro, Inter, Montserrat, Nunito…) |
| `nhac/` | 94 bài nhạc nền không lời | `kho-data/muc-luc-nhac.json` | `cc0` (FreePD): dùng thương mại được, không cần ghi nguồn |
| `sfx/` | 106 hiệu ứng âm thanh (7 nhóm: bật, sáng, chuyển, nhấn, căng, vui, khác) | `kho-data/muc-luc-sfx.json` | `chua_ro`: chưa rõ nguồn. Mặc định dùng 86 SFX Mixkit có sẵn trong `thu-vien-sfx/`; chỉ dùng kho này khi học viên đồng ý tự chịu |

## Tải kho
```
python3 "<thư mục skill>/scripts/tisa/tai_kho.py" trang-thai        # đã có gì
python3 "<thư mục skill>/scripts/tisa/tai_kho.py" tai --phan nhac font  # tải phần cần (sfx tải riêng khi đồng ý)
python3 "<thư mục skill>/scripts/tisa/tai_kho.py" tai --tu-thu-muc ~/TISABot/server/video/_kho   # máy đã có TISA BOT: liên kết, không tải lại
```
Nguồn tải ghi trong `kho-data/nguon.json` (mã tệp Google Drive của từng gói zip). Chưa có mã thì lệnh báo và chỉ link thư mục Drive để học viên tự tải, giải nén vào `~/.tisa-video/kho/<phần>/`.

## Dùng khi dựng
- Tìm nhạc theo tâm trạng: đọc `muc-luc-nhac.json` (tên bài gợi ý tâm trạng: vlog vui, nhẹ nhàng, hùng tráng…), chọn 2–3 bài cho học viên nghe thử 10 giây trước khi chốt.
- Font: chọn 1 font tiêu đề + 1 font phụ đề, đọc rõ trên điện thoại. Phụ đề ưu tiên không chân, đậm.
- SFX: ưu tiên `scripts/tim_sfx.py` (Mixkit). Kho TISA: lọc theo `nhom` trong mục lục.
- Ghi vào `tien-do.md` tên tệp nhạc, font, SFX đã dùng (để xử lý bản quyền nếu cần).
