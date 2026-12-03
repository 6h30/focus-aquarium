# Focus aquarium: hồ sơ App Store (iOS)

Bundle ID: `app.focusaquarium.ios` · Phiên bản 1.0.0 · Giá: Free · Mua trong app: 4 gói kim cương (hàng tiêu hao)
Không quảng cáo trên iOS. Không tài khoản. Dữ liệu chỉ nằm trên máy.

## Trang sản phẩm (English U.S.)

**Name (≤30):** `Focus aquarium` (nếu bị trùng thì `Focus aquarium: Study Timer`)
**Subtitle (≤30):** `Grow a tank while you focus`
**Promotional text (≤170):** `Go full screen while you work and watch your fish swim. Finish tasks and grow your planted aquarium. No account, no ads.`
**Keywords (≤100):** `focus,timer,pomodoro,habit,study,aquarium,fish,tank,productivity,tasks,calm,pet`
**Category:** Productivity (phụ: Lifestyle) · **Support URL / Marketing URL:** trang GitHub Pages của repo (xem IOS-SETUP.md) · **Privacy URL:** `<trang pages>/privacy.html`
**Copyright:** `2026 Duyen Ho Thi My` (tên bạn muốn hiện)

**Description:**
```
Focus aquarium turns your focus time into a calm, lifelike planted aquarium.

Start a session, go full screen, and keep working while you watch your fish swim. The tank sits quietly beside you with a countdown clock, so studying or working feels relaxed instead of lonely.

Every small task you finish and every focus session you complete makes your tank better: clearer water, lusher plants, and new fish.

FEATURES
• Focus mode: pick a time and tap Start. The screen turns into a full-screen aquarium with a countdown clock, so you can work and watch your fish swim. Leaving early means holding a button for 2 seconds.
• Daily tasks: drink water, take a walk, study, tidy your desk... finish them to earn coins. Add your own tasks too.
• Feed and clean: sprinkle food and watch the fish swim over to eat, and wipe the dirt off the bottom to keep the water clear.
• Collect fish: neon tetra, cardinal tetra, ember tetra, cherry barb, harlequin rasbora, silver hatchetfish and more, bought with the coins you earn.
• Tank themes: Amazon Jungle, Color Garden and a blank sand tank you decorate yourself.
• Decorate: 24 pieces of driftwood, stones, moss, seaweed, shipwrecks and more. Drag, flip and layer them in front of or behind your fish.
• Daily streak: keep your streak going, with weekly freezes so one missed day won't wipe out your progress.
• Calm sound: soft water sounds and relaxing music while you focus, with an easy on/off button and volume control.
• Phone-down mode: in strict mode, a fish gets sick if you leave the app during a session.
• Looks great in portrait and landscape, on iPhone and iPad.

NO ACCOUNT. NO ADS. Your progress stays on your device. Coins you earn from tasks buy plants and fish. Diamonds buy rare fish and premium decorations; you can earn some as gifts or buy optional diamond packs. Nothing is ever required.

Try one 25-minute session and watch your fish grow.
```

**What's New:** `First release on iPhone and iPad.`

## Ảnh chụp (đã tạo sẵn, đúng kích cỡ)
- `store/ios/iphone-1..5-*.png` (1206×2622): tải vào mục iPhone **6.3"** (nếu Apple đòi 6.9" thì dùng chung được ở nhiều bản, hoặc xem hướng dẫn ở dự án Little Play).
- `store/ios/ipad-1..5-*.png` (2064×2752): iPad **13"**.
- `*-6-diamonds.png`: màn hình gói kim cương, dùng cho **ảnh review của IAP** (`store/iap-review/diamonds.png`).

## Mua trong app (App Store Connect → Monetization → In-App Purchases)
Loại: **Consumable**. Mỗi gói một mã, giá nền USD. Reference name tùy ý.

| Product ID | Display name | Description | Giá |
|---|---|---|---|
| `gem_50` | 50 Diamonds | 50 diamonds for rare fish and decorations. | $0.49 |
| `gem_120` | 120 Diamonds | 120 diamonds for rare fish and decorations. | $0.99 |
| `gem_330` | 330 Diamonds | 330 diamonds for rare fish and decorations. | $1.99 |
| `gem_900` | 900 Diamonds | 900 diamonds for rare fish and decorations. | $4.99 |

Cá VIP và hồ VIP của bản Android **chưa bán trên iOS**: app tự ẩn các món không có trên App Store. Thêm sau bằng cách tạo sản phẩm `fish_*` / `tank_nui` (không tiêu hao) theo `PLAY_BILLING_SETUP.md` ở dự án gốc, không cần sửa mã.

## Hồ sơ khác
- **App Privacy:** Data Not Collected (bản iOS không quảng cáo, không phân tích).
- **Age Rating:** mọi mục None. Không bật Made for Kids. (App dành cho 13+, đã nói trong chính sách.)
- **Content Rights:** không chứa nội dung bên thứ ba.
- **Giá:** Free, mọi nước trừ Trung Quốc đại lục. **Game Center:** bỏ tick.
- **Encryption:** đã đặt `ITSAppUsesNonExemptEncryption = false` trong bản dựng.

## Ghi chú cho người duyệt (App Review Notes)
```
No sign-in or account is needed. The app has no ads, no tracking and no data collection. Everything is stored on the device. A focus session turns the screen into a full-screen aquarium with a countdown timer; leaving early needs a 2-second button hold. The only in-app purchases are four optional diamond packs (consumable) in Shop > Diamonds. Diamonds can also be received as a gift and are never required.
```
