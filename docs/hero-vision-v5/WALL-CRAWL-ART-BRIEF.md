# Wall Crawl — sprite còn thiếu cho Web Swing

Trạng thái: lần tạo đầu bằng chế độ Tạo ảnh trên ChatGPT web trong phiên Edge sẵn đăng nhập đã kết thúc; website báo chặn generation và không tạo sprite sheet. Không có file raster tải về hoặc được nhập runtime. Dùng đúng reference `Idle_00.png` đã xem trước, không gọi API trả phí, gửi lại nhiều lần hoặc đổi nhà cung cấp/nhân vật. Hội thoại: https://chatgpt.com/c/6b372c01-def4-83ec-9216-fae9ad23965f . Website không nêu nguyên nhân cụ thể; không suy đoán là quota hay lỗi đăng nhập.

Nguồn tham chiếu có sẵn: `D:/Projects/Spider Assets/Spider-Man/01 [Default]/Idle_00.png` và `Webswing.png`; đối chiếu silhouette/palette với atlas `assets/spideytracker/cosmic-original-spiderman.png`. Xem ảnh trước khi tải lên. Các file này chỉ là reference cho nhân vật, không có clip Wall Crawl đã xác minh trong bộ source hiện tại.

Prompt chuẩn bị cho lần tạo đầu:

> Create a production-ready 2D pixel-art animation sheet of Classic Spider-Man slowly climbing upward on the right side of a vertical wall, using the attached character as the strict palette, anatomy, costume and pixel-cluster reference. Eight chronological animation frames arranged in a 4-column by 2-row grid, each slot 256×256, total canvas 1024×1024. All eight slots must have identical character scale, facing direction, camera view and alignment. Right-facing side/three-quarter view: both hands and feet visibly alternate contact with an invisible wall to the character's right. A deliberate climb, not running rotated sideways. Preserve readable red mask/white eyes, red-and-blue suit and black web pattern, with crisp pixel clusters and no antialiasing. Transparent background with real alpha. No wall, scenery, shadow panel, text, labels, grid lines, captions or extra figures. Leave consistent padding so no hand/foot touches a neighboring slot. Frame 8 transitions naturally back to frame 1. Use this as a game sprite sheet, not concept art.

Nghiệm thu: xác nhận alpha thật; đủ 8 frame; silhouette nhất quán; không lẫn tay/chân hoặc trôi tỷ lệ; kiểm tra motion sau khi cắt cell và đặt anchor theo mặt tường. Chỉ chuẩn hóa/cắt bằng script nếu người dùng chọn cách xử lý ảnh đó; mặc định chỉnh raster bằng công cụ ảnh/web đã chọn. Sau cùng chốt kích thước frame native tương thích actor hiện tại, thay vì coi 256×256 là kích thước hiển thị trong scene.

Chưa đưa vào manifest scene cho tới khi ảnh và playback đạt kiểm tra. Các scene ESU/Lab tiếp theo cần brief/seed riêng cho Peter đang ngồi, không tái dùng Wall Crawl.
