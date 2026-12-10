# Sửa nguồn dữ liệu và phục hồi giao diện

- Khôi phục thanh Karen/Telegram và kiểu pixel của 5 nút từ bản trước thay đổi mission-console. Nút cuối giữ tên Time.
- Quest chuyển từ Active Quests sang database Quests `4f91990085d3423b8ae3b0a252d55fed`, đúng lớp RPG Hero's Vision. Đọc Type, Status, Quest Brief, Deadline, Reward XP và công thức Done. Không dùng checkbox Completed của Active Quests thay thế công thức. Nút Nhận chỉ đổi Available → Active sau khi xác minh đúng database và GET lại kết quả; không giả lập hoàn thành hoặc thưởng.
- Habit vẫn đọc Habits `272d787636c681a29bf8e4d5e588e173` và nhật ký Daily. Không đưa trực tiếp Habit vào danh sách Quest.
- Hero dùng hoạt ảnh Selectscreen của Spider-Man từ game Cosmic Invasion làm minh họa nhân vật. Trang phục và các chỉ số tiếp tục đọc từ Notion; minh họa không tự thay lựa chọn suit.
- Time dùng bản native hiện có trong repo Gambit trên máy thay bản đang được nhúng từ đường dẫn web cũ. Sửa lỗi iframe chỉ cao 60px; giữ đồng hồ 24 giờ và bảng cài đặt trong khung Spider.

Đọc thử dữ liệu thật: 2 Quests và 13 Habits, cả hai nguồn đều truy cập được. Kiểm thử viết dùng fixture, không tick hoặc nhận Quest cá nhân để thử.
