# Một chức năng, một màn chính

## Quyết định giao diện ngày 10/12/2026

Chủ dự án cho phép tự quyết bố cục riêng theo chức năng, nhưng các app cần cùng phong cách hoặc khung Spider. Quyết định hiện tại ưu tiên hơn các ghi chú lịch sử phía dưới:

- Quest chỉ đọc database Quests của Hero Vision, dùng thẻ có ảnh Spider. Không đưa Habit hoặc Calendar tasks vào bảng Quest.
- Habit giữ bố cục HelloHabit: danh sách, lịch ngày, chi tiết, báo cáo và lịch sử. Giữ tông sáng/pastel mặc định và chế độ tối riêng; khung Spider là lớp ngoài.
- Nút cuối thanh điều hướng là Time và mở timetable trực tiếp, không mở launcher Apps.
- Intro dùng sprite treo ngược SpiderMan_web.png từ bộ asset SpideyTracker đã nhập, không dùng sprite Cosmic để thay thế nhân vật tracker.
- Finance, Timetable, Journal, English giữ giao diện nội dung riêng để bảo toàn bảng số liệu, màu lịch và việc đọc. Khi nhúng, vẫn dùng toolbar và khung Spider ngoài cùng.
- Launcher, Gym, Routine và các tiện ích còn lại yêu cầu theme Spider qua tham số `spiderTheme=spider`, dùng bộ theme được hỗ trợ ở nguồn Gambit. Không nhân bản database hoặc thay đổi nguồn dữ liệu chỉ để đổi theme.
- App từ miền Gambit vẫn do repo Gambit quản lý. Repo này chỉ quyết định chế độ nhúng và khung ngoài; không ghi đè CSS vào iframe khác miền.


Mục đích: tránh phát triển lại cùng tính năng trong Life Reset, RPG và Gambit.

| Phần | Màn chính | Vai trò dữ liệu |
| --- | --- | --- |
| Home / Today | Mission Brief ở trang gốc | Chỉ đọc Active Quest và Habit; hoàn tất ở màn Quest/Habit chủ quản |
| Habit | `life-reset/`, Check Habit và Báo cáo | Đọc/ghi Habit Notion; lịch sử thiết bị ghi rõ phạm vi |
| Hành trình 66 ngày | Tab 66 ngày trong cùng app Habit | Hiển thị những ngày đã ghi nhận check-in; gợi ý mẫu ở dưới |
| Quest / To-do | `life-reset/`, tab Quest | Master Calendar và Active Quests từ Notion |
| Hero | Hồ sơ Hero và các tab bên trong | Stats, trang phục, kỹ năng, map, huy hiệu theo Notion |
| Battle | Arena | Phản ánh trạng thái game Notion; moveset lab vẫn là trang tham khảo riêng |
| Field | Trung tâm công cụ | Lối vào các công cụ; Habit và To-do mở hai màn chính ở trên |
| Time | Field / Lịch trong ngày | Hiển thị lịch theo giờ; không thay thế danh sách Quest |
| Routine | Field / Nhịp sinh học | Sắp xếp các khung sinh hoạt; không tạo bộ Habit độc lập |
| Finance | App Finance hiện tại | Giữ nguyên theo yêu cầu của chủ dự án |

## Nguồn giao diện Field

Repo `Gambit` là nguồn chính cho launcher và app Field tại
`https://gambit-d9b.pages.dev/field/`. Nút Field trong Spider và các link
`/field/` cũ mở web Gambit; Spider không nhúng app Field nữa. Phiên đăng nhập
và bộ nhớ trình duyệt của hai miền tách riêng; Notion dùng cùng database khi
Gambit được cấu hình token. Dữ liệu Field từng lưu dưới miền Spider có thể tải
từ `/field-transfer.html` rồi nhập ở Gambit. Bản `field-tools/` trong Spider
chỉ là mã lưu cũ. Quest, Habit, Hero và Battle trong màn game Spider vẫn giữ
vai trò riêng; lối mở Habit/Việc từ Field đi vào app Gambit.

## Đã hợp nhất ngày 2026-10-22

- `spiderApp=habits` và `spiderApp=todo` mở màn Habit/Quest chính.
- Link RPG cũ `HABITS:TODAY`, `PROGRESS`, `66 DAYS` mở đúng tab trong cùng app.
- Link Quest cũ `TODAY`, `OVERDUE`, `GAMBIT` dùng cùng app; giữ bộ lọc quá hạn.
- Menu phụ chỉ có một mục Habit, một mục Quest và một mục Hero.
- Thống kê Field đọc bản lưu của app chính, bỏ nguồn đếm Habit/To-do Gambit cũ.
- Địa chỉ Life OS cũ chỉ chuyển đến Field hoặc màn được đánh dấu trong bookmark; không mở thêm một trung tâm app thứ hai.
- Thử các Habit mẫu không cộng XP, tiền hay sát thương vào save Hero.
- Không xóa LocalStorage cũ và không sửa bản ghi Notion trong đợt hợp nhất.

## Quy tắc cho những lần sửa tiếp theo

Giữ mã giao diện gốc của các app được nhập vào mà chủ dự án thích; cải thiện thao tác và kết nối dữ liệu trên nền đó. Việc thống nhất nguồn dữ liệu và lối vào phải giữ phong cách của app. Khung Spider là lớp ngoài; nội dung và hộp thoại app phải nằm trong vùng màn hình, dưới viền và các nhân vật ở góc.

1. Sửa màn chính trước. Một đường dẫn khác vào cùng chức năng chỉ là lối tắt, không thêm tracker hoặc kho lưu mới.
2. Nhập từng app theo kiểm kê chức năng đầy đủ; bắt đầu với [HelloHabit](HELLOHABIT_AUDIT.md). Báo phần trùng trước khi cắt hoặc gộp. Mã và dữ liệu Gambit cũ được giữ đến khi xác nhận chức năng thay thế tương đương; một màn đơn giản hơn chưa được coi là đã di chuyển xong.
3. Phân biệt nhiệm vụ đời thực với encounter của Battle. Không tự tạo thưởng hoặc trạng thái chiến đấu từ dữ liệu mẫu.
4. Giữ chức năng khác vai trò: Time là lịch giờ; Pomodoro là bộ đếm tập trung; âm thanh Ambient là công cụ âm thanh.

## Những điểm còn chưa hợp lý

- Checkbox `Today` chưa thay thế được nhật ký Habit theo ngày. Đã tìm và nối `Habits.Days ↔ Daily` làm lịch sử; luồng ghi Today vẫn chưa tự tạo một Daily/activity tương ứng. Cần thống nhất luồng ghi và reset theo ngày.
- DB Habit có thể chứa cả trang ghi chú/đề xuất. Cần trường phân loại rõ để những bản ghi này không trở thành việc cần check; không lọc theo tên tùy đoán và không tự xóa.
- Chế độ lịch Google và Routine Notion là hai nguồn lịch khác nhau. Cần chọn nguồn mặc định rõ ràng và đánh dấu nguồn khi đưa cả hai lên Time; không tự dịch giờ để lấp kín mặt đồng hồ.
- Mã màn cũ và dữ liệu cục bộ vẫn còn để tránh mất thông tin. Chỉ xóa sau khi kiểm kê và chuyển dữ liệu, không coi việc giấu menu là đã di chuyển dữ liệu.

## Sửa nguồn Quest và Time

Quest dùng database Quests (4f91990085d3423b8ae3b0a252d55fed), không dùng Active Quests làm lớp nhiệm vụ RPG. Habit vẫn dùng Habits/Daily. Time được nhập từ source Gambit tại life-reset/time; không phụ thuộc bản UI cũ ở /field/apps/timetable. Chi tiết ở QUEST_HERO_TIME_CORRECTION_2026-12-10.md.
