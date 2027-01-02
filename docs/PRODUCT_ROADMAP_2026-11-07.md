# Spidey Life — cải tiến sản phẩm

Ngày: 2026-11-07  
Phạm vi: app chính trong repo Spider Life. Giữ nguyên framework vanilla, quyền sở hữu tính năng và dữ liệu Notion.

## Mục tiêu

Khi mở app, người dùng thấy ngay việc cần làm hôm nay, Habit còn lại và cách đi tiếp. Mỗi màn phân biệt dữ liệu Notion đang cập nhật với bản lưu; các chỉ số và phần thưởng chỉ hiện khi có nguồn xác nhận.

## Nguyên tắc giữ ổn định

- Notion tiếp tục là nguồn chuẩn cho Quest, Habit và Hero; cache chỉ đọc khi kết nối vắng mặt.
- Mỗi tính năng có một màn chủ quản theo [`FEATURE_OWNERSHIP.md`](FEATURE_OWNERSHIP.md).
- Giữ HTML/CSS/JavaScript modules, không thêm framework hoặc thư viện nặng chỉ để làm giao diện.
- Giữ URL hiện tại cho Battle, Quest, Hero, Habit, Field và các app con.
- Không sửa dữ liệu production, không deploy, không tạo thưởng hoặc tiến độ mẫu.

## Các đợt thực hiện

### 1. Home / Today — hoàn tất đợt đầu

- Trang gốc mở Mission Brief với Active Quest kế tiếp, Habit chưa check-in, tiến độ riêng và lối vào Battle. Bản điện thoại đã bỏ tab TODAY thừa và nén phần đầu để thấy nhiều nội dung hơn.
- Màn Quest/Habit vẫn là nơi hoàn tất và ghi dữ liệu; Home chỉ đọc rồi điều hướng.
- Cache và trạng thái kết nối được ghi rõ.
- Đã rà trên điện thoại: Quest và Habit cùng hiện trong Home; trạng thái bản lưu được ghi rõ. Mở Quest rồi quay về Home và vào Arena đều theo đúng route.

### 2. Mobile và điều hướng

- Sửa cuộn lồng và vùng nội dung bị che trong Battle, Hero và các panel.
- Đưa chữ nội dung về cỡ đọc được, giữ vùng chạm tối thiểu 44 px và focus bàn phím.
- Kiểm tra ở 390, 768 và 1280 px; không thay đổi luật combat.
- Đã khôi phục nút đầu panel về vùng chạm tối thiểu 44 px và bổ sung focus ring; nhãn nav dưới cùng tăng lên 10 px trên màn nhỏ.

### 3. Hero kể tiến độ thật

- Làm rõ Profile, Suit, Skill và Loadout; ưu tiên nhân vật và lựa chọn đang dùng.
- Chỉ thêm thuộc tính đời thực khi có trường dữ liệu Notion được xác nhận; nếu thiếu, ghi rõ chưa có dữ liệu.
- Không tự đặt điểm kỹ năng, chỉ số hay slot.
- Đã bắt đầu bằng việc tăng không gian chân dung ở desktop và giữ bố cục chân dung trước, thông tin sau trên mobile.

### 4. Battle dễ đọc và thống nhất

- Phân biệt trận Arena chính với Battle Lab thử nghiệm ở tên và đường vào.
- Ưu tiên mục tiêu, HP, lượt và các hành động quan trọng ở màn hình đầu.
- Giữ engine và dữ liệu chiến đấu hiện có; không đổi hành vi khi chỉ chỉnh HUD.

### 5. Đồng bộ và hoàn thiện

- Thống nhất trạng thái đang tải, Notion live, bản lưu, lỗi và thao tác thử lại.
- Rà lại accessibility, reduced motion và độ tương phản trên các màn chính.
- Chạy bộ kiểm tra sẵn có sau mỗi đợt ảnh hưởng logic; không triển khai production nếu chưa được yêu cầu.

## Trạng thái lượt này

- Đã triển khai đợt 1 trong `index.html`, `js/ui/ActionRpgController.js`, `js/ui/HomeNotionPreview.mjs` và `css/today-home.css`.
- Đã tăng cỡ chữ thẻ Quest/Habit trên Arena trong `css/notion-home-preview.css`.
- Đã phóng lớn vùng chân dung Hero trong `css/hero-loadout.css`; không thêm thuộc tính chưa có nguồn Notion.
- Đợt mobile/điều hướng đang tiếp tục trong `css/shell-fit.css`; cần rà thêm Battle/Hero ở các viewport trước khi chốt.
- Đã chạy bộ Node hiện có: 136 bài qua. Không ghi vào Notion và không deploy.
