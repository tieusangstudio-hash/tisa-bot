# Chặng 4: Nhân vật xuất hiện ở đâu, cầm gì

## 1. Tin hỏi
> ⟨Tên nhân vật⟩ sẽ xuất hiện ở đâu ạ? Anh/chị gửi được gì thì gửi, video sẽ giống thật hơn nhiều:
> 📦 **Ảnh sản phẩm**: mặt trước, mặt sau, cạnh bên, cận nhãn/logo (chụp điện thoại là đủ, nền gọn)
> 🏠 **Ảnh không gian thật**: cửa hàng, phòng khách, văn phòng, quầy… 2–3 góc
> Chưa có ảnh không gian thì chọn bối cảnh em gợi ý:
> 1️⃣ ✅ ⟨bối cảnh hợp sản phẩm nhất, ví dụ: bàn trang điểm phòng ngủ buổi sáng⟩
> 2️⃣ ⟨bối cảnh 2⟩ · 3️⃣ ⟨bối cảnh 3⟩ · 4️⃣ ⟨ngoài trời / quán cà phê⟩ · 5️⃣ ⟨studio nền màu thương hiệu⟩

Gợi ý bối cảnh phải **cụ thể, đời thường, có đồ vật có màu** (theo `references/13-anh-nhan-vat-chan-that.md`), không chung chung kiểu "phòng sang trọng".

## 2. Sản phẩm
- Sản phẩm vào bằng **ảnh tham chiếu**, prompt chỉ nêu màu, chất liệu, chi tiết phải đúng. Không bịa nhãn, giá, công dụng. Mọi thông tin sản phẩm chỉ lấy từ học viên (`references/04-nhan-vat-tai-san.md` mục 5).
- Chữ trên bao bì, giá, khuyến mãi: **không để AI vẽ**, chèn ở khâu dựng.
- Cảnh xoay, lật sản phẩm cần ảnh mặt sau; thiếu thì xin thêm hoặc tránh cảnh đó.

## 3. Không gian thật
- Ảnh không gian dùng làm tham chiếu bối cảnh. Ảnh AI có thể khác thật: hỏi học viên muốn (a) ✅ xen 1–2 cảnh quay thật của họ, hay (b) ghi nhãn "hình ảnh minh họa".
- Cửa hàng/văn phòng thật có biển hiệu: không để AI vẽ lại chữ trên biển.

## 4. Ảnh duyệt bối cảnh (0 clip, ít ảnh)
Tạo **1 ảnh**: nhân vật đã chốt + bối cảnh + cầm/đứng cạnh sản phẩm, khung dọc 9:16 (hoặc theo nền tảng). Tham chiếu: ảnh neo nhân vật + ảnh sản phẩm + ảnh không gian (tối đa theo công cụ, thường 3–4 ảnh).
> Đây là ⟨tên⟩ ở ⟨bối cảnh⟩ với ⟨sản phẩm⟩. Đúng sản phẩm chưa ạ? Bối cảnh ưng chưa?
Sai sản phẩm (màu, nắp, logo méo) thì sửa ngay ở ảnh, không để tới clip.

## 5. Lưu
- Ảnh vào `assets/san-pham/`, `assets/boi-canh/`.
- Học viên muốn dùng lại: lưu `~/.autovideo/thuong-hieu/san-pham/<tên>/` và `~/.autovideo/thuong-hieu/boi-canh/<tên>/` kèm 1 dòng mô tả.
