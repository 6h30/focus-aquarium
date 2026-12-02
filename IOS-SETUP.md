# Đưa Focus aquarium lên iOS (TestFlight rồi App Store)

Quy trình giống Little Play (`E:\Claude\be-choi\IOS-SETUP.md`). Dựng bằng máy macOS trên GitHub Actions, không cần Mac.

## Đã làm sẵn trong thư mục này
- `index.html` + `assets/`: bản web của app, đã thêm cầu nối StoreKit (mua kim cương), tự ẩn món VIP chưa có trên App Store và không có quảng cáo trên iOS.
- `app/`: bọc Capacitor 8 (iOS), icon 1024 không alpha, `patch-ios.mjs` đặt phiên bản và khóa trong Info.plist.
- `.github/workflows/ios-check.yml` (thử dựng, không cần tài khoản Apple) và `ios-release.yml` (dựng và đẩy lên App Store Connect).
- `privacy.html`: chính sách quyền riêng tư (có phần riêng cho iPhone/iPad và Android).
- `APP-STORE-LISTING.md`: toàn bộ chữ và thông số điền ở App Store Connect. `store/`: ảnh chụp đúng kích cỡ + ảnh review IAP.
- `_iosserve.mjs`: máy chủ thử cục bộ (giả lập StoreKit) với `?ios=1`. Không đưa lên cửa hàng.

## Việc cần làm (theo thứ tự)
1. **Tạo repo GitHub** `6h30/focus-aquarium` (công khai nếu muốn dùng GitHub Pages cho trang chính sách; riêng tư thì phút macOS bị tính gấp 10) rồi đẩy thư mục này lên.
2. **Bật GitHub Pages** (Settings → Pages → nhánh `main`, thư mục gốc) để có `https://6h30.github.io/focus-aquarium/privacy.html`.
3. **Lưu 4 secret** `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8_BASE64` vào repo (cách làm giống bước 6 của `be-choi/IOS-SETUP.md`; dùng lại khóa API đã có hoặc tạo khóa mới). Secret của repo khác không đọc lại được.
4. **Tạo App ID + bản ghi app** `app.focusaquarium.ios`, SKU `focusaquarium1` trong App Store Connect.
5. Chạy workflow **iOS release** (version `1.0.0`, build `1`).
6. Điền hồ sơ theo `APP-STORE-LISTING.md`, tạo 4 sản phẩm IAP, gắn build, bấm **Add for Review**.

## Lưu ý
- Bundle ID iOS là `app.focusaquarium.ios` (`com.focusaquarium.app` đã có người khác đăng ký bên Apple). Android vẫn dùng `com.focusaquarium.app`.
- Bản Android giữ nguyên (đang ở `E:\AndroidBuild\hoca-app`, có AdMob). Hai bản dùng chung `index.html` nên khi sửa app, nhớ sửa cả hai nơi.
- iOS không tự khóa màn hình được; chế độ khóa tập trung chỉ giữ màn hình sáng và nhắc người dùng. Ghi rõ trong mô tả nếu bị hỏi.
