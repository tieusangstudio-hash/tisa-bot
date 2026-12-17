# Bộ prompt tạo tham chiếu (dùng khi test hoặc khi chưa có ảnh thật)

Dùng khi người dùng chọn "tạo phòng ảo để test" ở bước 2, "KTV ảo" ở bước 4, hoặc chưa chụp
được ảnh chuẩn tỷ lệ ở bước 3. Luôn nhắc: chạy thật thì thay bằng ảnh chụp thật của tiệm để
bối cảnh đúng 100%. Thay các số đo (giường, chiều cao) bằng số trong kit.json.

## 1. Bốn góc phòng (ảnh nền A)

Tạo G1 trước. G2–G4 luôn đính kèm G1 làm Image 1.

G1 — Toàn cảnh:
```
Real photo of an empty head spa room in Ho Chi Minh City, no people. Layout: one white shampoo bed with a white ceramic wash basin at the head end, placed against the left wall; behind the basin a wooden slat wall panel; on the right wall a wooden shelf with folded white towels and amber glass bottles; a small rolling cart with a bowl and brushes beside the basin; a tall potted plant in the back right corner; warm yellow recessed ceiling lights; light gray stone tile floor. Wide view from the front right corner of the room, camera at chest height 1.3m, the whole room and the full bed visible. Shot on a full-frame camera, 28mm lens, f/4, ISO 400. Natural colors, realistic textures, slight film grain, no text.
```

G2 — Ngang giường (đính kèm G1):
```
Same room as Image 1, identical furniture, materials, colors, lighting and layout. Do not add or remove anything. Move the camera to the side of the bed, 2.2m away, at bed height plus 30cm, looking straight at the bed. The full bed from head to foot fills the frame horizontally, the wash basin on the left, the wooden slat wall behind. No people. Full-frame camera, 35mm lens, f/2.8, ISO 400, real photo, slight film grain.
```

G3 — Từ đầu giường nhìn xuống (đính kèm G1):
```
Same room as Image 1, identical furniture, materials, colors, lighting and layout. Do not add or remove anything. Camera stands behind the wash basin at 1.6m height, tilted slightly down, looking along the bed toward its foot. The basin in the foreground, half of the bed visible, the towel shelf and plant in the background. No people. Full-frame camera, 35mm lens, f/2.8, ISO 400, real photo, slight film grain.
```

G4 — Cận bồn gội (đính kèm G1):
```
Same room as Image 1, identical basin, bed, cart, towels, colors and lighting. Do not add or remove anything. Close view of the wash basin and the head area of the bed from 80cm away, slightly above, the faucet and handheld shower head clearly visible, the cart with bowl and brushes at the edge of the frame. No people. Full-frame camera, 50mm lens, f/2, shallow depth of field, real photo, slight film grain.
```

Kiểm: giường, bồn, kệ khăn đúng phía tường ở cả 4 ảnh; màu gỗ, gạch, đèn giống nhau; không thêm bớt đồ.
Sai góc nào chạy lại góc đó, vẫn đính kèm G1.

## 2. Kỹ thuật viên — cận mặt + toàn thân (ảnh C)

Tạo 4 bản, cho người dùng chọn 1, lưu vào therapist/ và khóa vĩnh viễn.
```
Character reference sheet, real photo style, two side-by-side panels of the SAME Vietnamese female spa therapist on a plain light beige studio background, identical face, hair, uniform and lighting in both panels.
LEFT PANEL: close-up portrait, head and shoulders, front view, looking at the camera with a gentle closed-mouth smile.
RIGHT PANEL: full body, standing straight, front view, arms relaxed at her sides, hands visible with five natural fingers each.
CHARACTER: about 26 years old, height about 160cm, slim natural build, oval face, soft almond eyes, natural light makeup, black hair tied in a neat low bun with no loose strands, small pearl stud earrings. Wearing a black short-sleeve spa uniform top with a white mandarin collar and white piping on the sleeves, black straight trousers, black flat shoes.
STYLE: shot on a full-frame camera, 85mm lens for the portrait, 50mm lens for the full body, f/2.8, soft even daylight, real skin texture with visible pores, individual hair strands, true-to-life colors, slight film grain, no beauty filter, no text, no labels.
```
Thay dòng CHARACTER theo mô tả người dùng chọn ở bước 4.

## 3. Khách hàng châu Á — cận mặt + toàn thân

Mỗi ảnh một khách: chỉ thay dòng CHARACTER bằng một hồ sơ trong ho-so-khach.md.
```
Character reference sheet, real photo style, two side-by-side panels of the SAME Asian female spa client on a plain light gray studio background, identical face, hair, clothing and lighting in both panels.
LEFT PANEL: close-up portrait, head and shoulders, front view, relaxed natural expression, soft smile.
RIGHT PANEL: full body, standing straight, front view, arms relaxed, hands visible with five natural fingers each.
CHARACTER: Vietnamese woman, about 35 years old, height about 158cm, average build, round-oval face, fair warm skin tone, minimal makeup, shoulder-length dark brown hair worn loose, small gold stud earrings. Wearing a cream-colored spa robe tied at the waist, beige slippers.
STYLE: shot on a full-frame camera, 85mm lens for the portrait, 50mm lens for the full body, f/2.8, soft even daylight, real skin texture with visible pores, individual hair strands, true-to-life colors, slight film grain, no beauty filter, no text, no labels.
```

## 4. Vị trí khách + KTV đúng tỷ lệ (ảnh chuẩn tỷ lệ B)

Đính kèm: Image 1 = ảnh nền G2, Image 2 = ảnh KTV, Image 3 = ảnh khách.
```
Edit Image 1. Add exactly two people into the existing room. Do not redraw, move or resize any furniture; keep the camera angle, perspective and framing identical to Image 1.
SCALE RULES (real-world sizes): the shampoo bed is 190cm long and 65cm high; the therapist is 160cm tall; the client is 158cm tall. All people must be sized consistently with the bed and the room perspective.
CLIENT (same person as Image 3, same face and cream robe): lying flat on her back along the full length of the bed, head resting inside the wash basin with the neck on the basin's neck rest, shoulders at the edge of the basin, arms resting along her body, feet near the end of the bed with about 20cm of bed left past her feet, eyes closed, relaxed.
THERAPIST (same person as Image 2, same face, hair bun and black uniform with white collar): standing on the floor directly behind the wash basin, facing the client, feet flat on the floor, her waist roughly at the height of the basin rim, upper body leaning forward slightly, elbows bent about 90 degrees, both hands resting on the client's scalp, five natural fingers on each hand, fingers spread, wrists bent naturally.
CONTACT: the client's body presses naturally into the bed with soft shadows underneath; the therapist's hands touch the hair without passing through the head; both people cast shadows matching the existing lamps.
STYLE: authentic photo, full-frame camera, 35mm lens, f/2.8, ISO 400, warm yellow light from the existing lamps, real skin texture, slight film grain, no beauty filter.
DO NOT: change furniture, add objects or text, make the people too large or too small for the bed, float above the bed, extra fingers, merged hands, distorted limbs, a third person.
```

Kiểm tỷ lệ: đầu khách trong bồn, cuối giường còn thừa một đoạn ngắn sau bàn chân; eo KTV ngang
mép bồn; khách nằm áp giường có bóng đổ; mỗi tay 5 ngón đặt trên tóc, không xuyên vào đầu.

## Thứ tự chạy test đầy đủ

1. G1 → G2, G3, G4
2. KTV (chọn 1) → khách (1 hồ sơ)
3. Ảnh chuẩn tỷ lệ trên G2
4. Tạo 3 ảnh hoàn chỉnh theo prompt-template.md (Image 1 = G2/G3/G4, Image 2 = ảnh chuẩn tỷ lệ, Image 3+ = KTV)
5. Test sửa lỗi: "sửa ảnh 2: tay KTV bị dư ngón"
