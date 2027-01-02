# Peter Parker — seed cho ESU / Laboratory

Mốc: Phase 2, một seed actor trước khi tạo strip. Source game và kho local đã được audit, chưa thấy Peter civilian/ngồi học. Đây là asset khác với Wall Crawl đang bị chặn; không gửi lại request Wall Crawl hoặc đổi nhân vật để thay clip đó.

- Nhân vật: Peter Parker của Marvel, người trưởng thành khoảng tuổi đại học; tóc nâu, áo thun đỏ trơn, quần jeans xanh, giày trắng, không mô phỏng gương mặt diễn viên.
- Action seed: ngồi nghiêng phải, hơi cúi đầu đọc; tay ở trước thân, sẵn sàng tương tác sách/laptop. Không vẽ bàn, ghế, sách hay phông vào cùng layer.
- Native cell 64×96; xuất portrait 1024×1536 như phóng nearest-neighbor 16× nếu công cụ hỗ trợ. Palette giới hạn, hình khối đọc được cùng actor Cosmic Classic hiện có; không dùng ảnh semi-realistic/3D.
- Facing phải, camera side view, hip/seat là anchor chung cho đọc–gõ–viết; giữ chân và bàn tay đầy đủ, padding an toàn.
- Output: một pose raster có alpha thật, không chữ/grid/checkerboard hoặc pose phụ. Seed chưa phải animation.

Sau nghiệm thu seed: strip 6–8 frame cho đọc sách, gõ laptop, ghi chú; thêm blink, ngẩng suy nghĩ và nghỉ ngắn, không tạo độc lập từng frame. Anchor hip/seat giữ nguyên. Chỉ nhập runtime khi alpha, palette, grid, tỷ lệ và playback đều đạt. Background Study Room V1 hiện vẫn là candidate chưa tách layer.

## Output và kiểm tra

Đã tạo seed qua [ChatGPT web](https://chatgpt.com/c/6b372e05-ac2c-83ec-841a-360c523481af), theo workflow `chatgpt-web-assets` kết hợp `spider-life-assets`. Bản gốc: `D:/Projects/Spider Assets/peter-study-seed-web-v1.png`.

- PNG RGBA 1024×1536, 1.106.415 byte; SHA-256 `be27a888990a96ee7c52cb3c2fb3b58788f22f937f2082299ac80100347fb9dd`.
- Đúng tư thế ngồi nghiêng phải, có đủ bàn tay và bàn chân, alpha thật. Chưa đạt chuẩn sprite runtime: còn quầng mờ, nhiều màu chuyển sắc, chưa xác nhận grid native 64×96.
- Đã dùng nút Gỡ nền trong giao diện ChatGPT. Bản chỉnh xuất hiện trên web, nhưng chưa tải xuống và chưa kiểm tra alpha/palette.
- Chưa có strip animation, manifest runtime hoặc thay đổi cờ scene ready. Không sửa raster bằng script hoặc đổi provider/API.

## Tiếp tục qua skill Chrome

Sau yêu cầu tiếp tục và tự thiết lập của người dùng, đã dùng `chatgpt-web-imagegen` + `browser-control` trong Chrome hồ sơ riêng, xác minh đăng nhập từ giao diện. Không tiếp tục dùng điều khiển cửa sổ hệ thống hoặc chuyển provider Gemini/API. Chặn auto-review cũ không còn là blocker của phiên hiện tại.

- `D:/Projects/Spider Assets/peter-study-seed-web-v2.png`: tải từ bản gỡ nền cũ, 1024×1536, 1.117.593 byte, SHA-256 `cbfc8ec7f54e91b43c4cb4e33eed30381b5c2a98b22fccb33b9d93e864d833a2`; vẫn có partial alpha và nhiều màu.
- V3 có hai file riêng: `peter-study-seed-web-v3-preview.png` là raster preview chưa đạt; `peter-study-seed-web-v3.png` là PNG xuất từ file viewer, đạt grid/alpha/palette nhưng chi tiết face/hand cần chỉnh.
- `peter-study-seed-web-v4-native.png`: 64×96, 2.222 byte, SHA-256 `517f7dcb654432b9b43b9d2765ffe62a12fdb85514f8540760940aca3fe3ac30`. 18 màu RGB nhìn thấy, alpha chỉ 0/255, bounding box `[21,6,62,83]`. Có mắt và hai tay; provider ghi seat support `(32,58)`. Anchor vẫn cần đối chiếu bàn/ghế thực tế khi dựng scene.
- `peter-study-seed-web-v4-preview.png`: bản 16×, 1024×1536, 12.973 byte, SHA-256 `45b012ec1e520434bba9fca9af8cd3875ff87c9c70749c188e9ff20263017597`; tất cả block 16×16 đồng nhất, 18 màu và binary alpha.

## Strip gõ bàn phím — candidate V1

- `D:/Projects/Spider Assets/peter-typing-web-v1-native.png`: 384×96, sáu cell 64×96, 3.231 byte; SHA-256 `2308b147f696e759c99548b071b0484f4cf32034613132004efd5ce8945c4438`.
- `peter-typing-web-v1-preview.png`: 1536×384, 4×; SHA-256 `cc8c6a1cf1e4e8f1320aedff8ccf98050f7eb421e50d28c9d99e58e9a66ce543`.
- Kiểm tra độc lập: sáu frame khác nhau, frame đầu khớp seed V4, vùng từ y=58 trở xuống giống hệt giữa các frame, palette 18 màu, alpha 0/255. Số pixel thay đổi qua từng cặp frame là `[10,15,19,16,9,5]`, trong đó 5 là chuyển cuối→đầu. Timing trình diễn 160ms/frame, vòng lặp 960ms; timing không nằm trong PNG.
- Nguồn là cùng hội thoại ChatGPT web; các bản native/grid-exact do ChatGPT xuất và tải từ file viewer. Không chỉnh pixel, crop, resize hoặc repaint bằng script cục bộ. Local script chỉ ghi byte PNG đã có trên giao diện và kiểm tra metadata/pixel ở chế độ đọc.

Chưa nhập asset vào runtime LIFE hoặc bật `study-room.ready`. Bản review và prototype layout dùng các file này để kiểm tỷ lệ; còn thiếu bàn/phím, foreground che đúng lớp, đọc/viết/nghĩ/nghỉ và nghiệm thu chuyển cảnh. Xem [đề xuất City Activities](</D:/Projects/Spider Assets/docs/hero-vision/redesign/city-activities-v5.md>).
