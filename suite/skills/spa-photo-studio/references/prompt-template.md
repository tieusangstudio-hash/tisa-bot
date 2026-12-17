# Prompt khung (tiếng Anh)

Điền phần trong {ngoặc nhọn} từ kit.json. Thêm mọi dòng trong `kit.json → rules` vào khối RULES.
Giữ nguyên khối LOCK và DO NOT.

```
TASK: Edit Image 1. Add exactly two people into the existing photo. Do not redraw the room.

LOCK (keep identical to Image 1): room layout, shampoo bed position, shape and size,
chairs, walls, shelves, lamps, towels, decor, camera position, lens perspective, framing.

SCALE: match body scale, the client's head position in the basin and the therapist's
standing position exactly as in Image 2. Bed is about {bed_length}cm long and
{bed_height}cm high. Therapist is about {therapist_height}cm tall.

THERAPIST: the same person as Images 3-5. Same face, hair, {therapist_description}.
Action: {moment_action}. Hands anatomically correct, five fingers each, fingers
naturally spread, wrists bent naturally.

CLIENT: {client_description}. {client_pose}.

LIGHT: only the existing lamps of Image 1, {light_color} light, shadows falling the same
direction as in Image 1.

PHOTO STYLE: authentic photo shot on a full-frame camera, 35mm lens, f/2.8, ISO 400,
natural skin texture with visible pores, individual hair strands, slight film grain,
true-to-life colors, no beauty filter, no CGI look.

RULES: {rules}

DO NOT: move or change any furniture, add new objects, add text or logos, extra or
merged fingers, distorted limbs, plastic skin, oversaturated colors, a third person.
```

## Prompt sửa cục bộ (mode edit)

```
Edit Image 1 (the generated photo). Fix only: {issue}.
Keep everything else pixel-identical: room, furniture, both people's faces, clothing,
pose, lighting, framing. Reference for the room: Image 2. Reference for the therapist: Images 3-4.
```

## Kho khoảnh khắc (moment_action / client_pose)

| Mã | Góc hợp | moment_action | client_pose |
| --- | --- | --- | --- |
| M1 | G2, G3 | standing behind the basin, massaging the client's scalp with both hands | lying on her back, eyes closed, deeply relaxed |
| M2 | G4, G3 | rinsing the client's hair with a handheld shower head, other hand shielding the forehead | lying on her back, eyes closed, slight smile |
| M3 | G2 | lathering shampoo, soft white foam in the hair | lying on her back, hands resting on the stomach |
| M4 | G3 | pressing acupressure points on the temples with both thumbs | lying on her back, eyes closed, calm |
| M5 | G2, G1 | gently wrapping the client's hair in a towel | sitting up slowly on the bed |
| M6 | G1 | placing a warm towel over the client's neck and shoulders | lying on her back, relaxed |
| M7 | G5 | greeting the client with a smile, gesturing toward the bed | standing at the reception, holding a handbag |
| M8 | G4 | combing conditioner through the hair with fingers | lying on her back, eyes closed |

Khách nam: đổi "her" thành "his" trong client_pose.

## Tham số máy theo góc

| Góc | Gợi ý ống kính trong PHOTO STYLE |
| --- | --- |
| G1 | 28mm, f/4 |
| G2 | 35mm, f/2.8 |
| G3 | 35mm, f/2.8, high angle |
| G4 | 50mm, f/2, shallow depth of field |
| G5 | 35mm, f/2.8 |
