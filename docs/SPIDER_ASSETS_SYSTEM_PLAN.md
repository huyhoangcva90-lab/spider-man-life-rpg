# Kế hoạch hệ thống lại Spider Assets và Spidey Life

Đối chiếu với [Hero’s Vision](https://app.notion.com/p/272d787636c6817880c6e1e8f917dc93) và [kế hoạch Spidey Life](https://app.notion.com/p/431d787636c681aab8adda6a9e02e7df). Notion giữ dữ liệu nghiệp vụ, `D:\Projects\Spider` chạy web, `D:\Projects\Spider Assets` giữ tài nguyên và nguồn tham chiếu. Màn hình chính của mỗi mục tập trung vào quyết định tiếp theo của người dùng.

| Màn | Hiện ngay | Mở khi cần |
| --- | --- | --- |
| Quest | Việc hôm nay, tiến độ chung, số đo nếu mục tiêu định lượng được | Menu xem Available, Done, Past Daily và Samples. Chi tiết chứa điều kiện, tần suất, thưởng và nguồn Notion. |
| Habits | Tên Habit, trạng thái hôm nay và nút check | Planner, streak dài hạn, lưới lịch sử, chỉnh Habit. |
| Time | Hoạt động hiện tại, hoạt động kế tiếp và đồng hồ | Lịch cả ngày, lịch Google, lớp giấc ngủ từ Daily. Tải âm thanh sau khi tương tác. |
| Battle | Mục tiêu, HP, BP, Focus và các chiêu có thể dùng | Giải thích hiệu ứng và log từng lượt. Thay đổi tài nguyên hiển thị sau khi writer xác nhận. |
| Hero | Cấp, chỉ số chính và trang bị đang dùng | Balo, sưu tập, thành tựu và lịch sử nhận thưởng. |

1. **Chốt nguồn từng màn.** Ghi tên DB và property của từng dữ liệu trên bảng. Quest lấy từ Quests, lịch lặp từ Planner, check theo Daily. Phân biệt trạng thái chiến đấu đang diễn ra với template trong kho. Game Log cho biết kết quả đã áp dụng và số dư thay đổi.
2. **Tinh gọn trên màn 320–390 px.** Rà Quest, Habit và Time trước vì dùng hằng ngày. Mỗi màn có một thao tác chính. Hợp nhất badge trùng nội dung, chuyển thông tin định kỳ sang chi tiết và giữ tên mục tiêu dễ hiểu. Kiểm tra cả tên dài và khi dữ liệu trống hoặc đang tải.
3. **Lập danh mục tài nguyên.** Với mỗi ảnh, sprite, nền hoặc âm thanh, ghi mã Notion, vai trò, nguồn và đường dẫn web. Ưu tiên sprite/nền đã xác minh theo mã. Đưa tài nguyên xem trước ra khỏi đường tải chính, nạp theo màn và dùng định dạng hiện có.
4. **Rà nhận thưởng và nhật ký.** Đối chiếu UI, Quest, Hero và một biên nhận `Applied` theo cùng giao dịch. Luồng QA dùng bản ghi có thể hoàn nguyên, kiểm tra patch và đọc lại sau phục hồi. Ghi rõ Daily đến hạn hôm nay, bài cũ và mẫu trong tiêu chí kiểm tra.
5. **Đo trước và sau mỗi đợt.** Ghi số request và thời điểm danh sách xuất hiện ở màn điện thoại. Kiểm tra nút không bị che, không tràn ngang, nguồn thật đọc đúng và thưởng xuất hiện khi có cấu hình. Chỉ triển khai từng màn sau khi đạt các kiểm tra này.

Mốc đầu tiên đã xác định được từ web thật ngày 23/12/2026. Sáu Daily ngày 22/12 và sáu ngày 23/12 cùng xuất hiện trong Today. Phân loại theo ngày giao xử lý việc lặp trên giao diện và giữ lịch sử truy cập được qua Past Daily. Các phần còn lại là kế hoạch triển khai.
