# 3 hồ cá cao cấp (mua bằng kim cương): prompt cho GPT tạo ảnh

Ảnh mẫu đang dùng trong app: `assets/ho/rung.webp`, `sacmau.webp`, `nui.webp` (ảnh bể thủy sinh chụp thật, nhìn thẳng từ mặt kính, khung 4:3, giữa để trống nước cho cá bơi).

Ba hồ mới khác nhau rõ về màu để người chơi thấy "đáng mua":

| # | Tên trong app | Màu chủ đạo | Tên file đích |
|---|---|---|---|
| 1 | Hồ nước trà Amazon (Blackwater) | hổ phách, vàng đồng | `assets/ho/tra.webp` |
| 2 | Đền cổ chìm dưới nước (Sunken Ruins) | xanh ngọc, rêu, đá xám, nắng vàng | `assets/ho/den.webp` |
| 3 | Hồ đêm trăng (Moonlight) | xanh lam đậm, bạc, cây phát sáng nhẹ | `assets/ho/dem.webp` |

Giá gợi ý: 120 kim cương mỗi hồ (cá hiếm hiện giá 25 đến 120). Bạn chỉnh sau được.

## Cách dùng

1. Mở một cuộc trò chuyện mới trong ChatGPT (tạo ảnh).
2. Dán **Khối phong cách chung** rồi dán ngay **prompt của hồ** bên dưới, gửi một lần. Mỗi hồ một cuộc trò chuyện riêng để không lẫn.
3. GPT thường trả ảnh 3:2 (1536×1024). Không sao: gửi mình ảnh, mình cắt về 4:3 và phóng lên 2048×1536 rồi đổi sang webp, đặt đúng thư mục.
4. Nếu ảnh có cá, chữ, khung bể hoặc vùng giữa bị rối: nhắn thêm "remove the fish, keep the centre empty water" rồi tạo lại.

## Khối phong cách chung (dán đầu mỗi prompt)

```
Create a photorealistic image of the inside of a high-end planted aquarium (aquascape), shot straight on through the front glass, like an award-winning aquascaping contest photograph.

Format: landscape 4:3, 2K resolution (2048 x 1536), full-bleed. Show only the inside of the water; no tank frame, no stand, no room, no hands, no hoses.

Composition rules (they matter because this is a game background with fish added later):
- The water surface with soft ripples and light reflections runs along the very top edge.
- A clean strip of sand or gravel runs along the very bottom edge.
- The hardscape and plants are grouped on the LEFT and RIGHT sides and along the bottom. The centre, about 40 to 50 percent of the width and from the surface down to about 70 percent of the height, is calm open water with only a soft gradient and faint light rays, so small fish can swim there and stay easy to see.
- The top-left corner and the bottom centre are calm and not busy (buttons will be placed over them).
- Depth of field: sharp plants and rocks in front, gentle softness toward the back.

Rules: NO fish, NO animals, NO text, NO logos, NO watermark, NO people, NO bubbles stuck on the glass, NO cartoon or illustration look. Natural, rich, believable colour. Ultra detailed, premium quality.
```

## Hồ 1: Hồ nước trà Amazon (`tra.webp`)

```
Scene: an Amazon blackwater biotope aquascape. The water is a warm clear amber, like strong tea, with golden-bronze light rays coming down from the upper left. On the left: a large gnarled driftwood root with fine branches, dark and wet, with a few small Anubias leaves and green moss on it. On the right: a stack of dry brown oak and almond leaves resting on pale sand, a second thinner root arching over them, and a few tall slim green Vallisneria and Cryptocoryne plants at the far right edge. The sand is fine and pale cream. Floating on the water surface near the top: a few fallen leaves casting soft shadows. The centre is open warm amber water fading into deeper brown-gold toward the back. Mood: calm, warm, cosy, a little mysterious. Colour palette: amber, honey, bronze, deep brown, touches of fresh green.
```

## Hồ 2: Đền cổ chìm dưới nước (`den.webp`)

```
Scene: an ancient stone temple ruin sunk in a clear freshwater aquarium. On the left: a weathered grey stone archway and two broken columns covered in thick green moss and tiny ferns, with a few carved details worn smooth by age (no readable letters or symbols). On the right: a low crumbled wall and a few large flat stones, with Java fern, Anubias and small bright green carpeting plants growing between them. Soft golden sunbeams fall from the upper right through teal-green water and light up the stone. The floor is pale sand with a few smooth pebbles. The centre is open turquoise-green water with faint light rays. Mood: lost world, peaceful, majestic, never scary. Colour palette: teal, emerald, warm grey stone, gold light, fresh green moss.
```

## Hồ 3: Hồ đêm trăng (`dem.webp`)

```
Scene: a planted aquarium at night, lit only by cool moonlight. Deep blue-teal water that gets darker toward the bottom. A soft silver moon glow and its reflection shimmer on the rippling surface at the top, with pale silver light rays reaching down into the water. On the left: a dark rock formation (Seiryu stone) with dense green carpeting plants and long ribbon-leaf plants swaying gently, their edges catching a faint silver-blue rim light. On the right: tall stem plants and a few rounded moss balls, also rim-lit in silver. A small number of tiny soft glowing dots of plankton drift in the water, subtle and sparse. The sand is dark blue-grey with a faint silver sparkle. The centre is open deep blue water with soft moonlit rays. Mood: dreamy, quiet, perfect for late-night studying. Colour palette: midnight blue, teal, silver, soft cyan, a little green.
```

## (Không bắt buộc) Lớp cây phía trước, nền trong suốt

App có thể đặt một lớp cây đè lên cá (như `nui_cay.webp`) để cá bơi lọt sau cây, nhìn thật hơn. Sau khi ưng ảnh hồ, trong cùng cuộc trò chuyện dán:

```
Using the image you just made as reference, create a second image of the same size and the same camera angle that contains ONLY a few foreground plants (leaves and stems) from the bottom-left corner and the bottom-right corner of the scene, matching the same plants, colours and lighting. Everything else must be fully TRANSPARENT background (PNG with alpha). The plants should only occupy the lowest 15 percent of the height, and must not cover the centre. No sand, no rocks, no water, no shadow, no text.
```

Nếu GPT không xuất được nền trong suốt, cứ gửi ảnh nền trắng thuần, mình tách nền giúp.

## Việc mình làm sau khi có ảnh

- Cắt 4:3, phóng 2048×1536, đổi webp, đặt vào `assets/ho/`.
- Thêm 3 hồ vào app: tên Việt và Anh, mua bằng kim cương (không phải VIP tiền thật), có nút xem thử 10 giây, và hiện trong tab Giao diện cùng hàng với ba hồ miễn phí.
- Dựng bản mới và nộp duyệt.
