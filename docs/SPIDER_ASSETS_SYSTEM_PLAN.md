# Kế hoạch hệ thống lại Spider Assets và Spidey Life

Đối chiếu với [Hero’s Vision](https://app.notion.com/p/272d787636c6817880c6e1e8f917dc93) và [kế hoạch Spidey Life](https://app.notion.com/p/431d787636c681aab8adda6a9e02e7df). Notion giữ dữ liệu nghiệp vụ, `D:\Projects\Spider` chạy web, `D:\Projects\Spider Assets` giữ tài nguyên và nguồn tham chiếu. Màn hình chính của mỗi mục tập trung vào quyết định tiếp theo của người dùng.

| Màn | Hiện ngay | Mở khi cần |
| --- | --- | --- |
| Quest | Bảng Daily ở trên cùng. Main và Side đang làm hiện bên dưới theo danh sách. | Menu trạng thái hiện các mục có dữ liệu. Chi tiết chứa tranh, số đo, điều kiện, tần suất, thưởng và nguồn Notion. |
| Habits | Tên Habit, trạng thái hôm nay và nút check | Planner, streak dài hạn, lưới lịch sử, chỉnh Habit. |
| Time | Hoạt động hiện tại, hoạt động kế tiếp và đồng hồ | Lịch cả ngày, lịch Google, lớp giấc ngủ từ Daily. Tải âm thanh sau khi tương tác. |
| Battle | Mục tiêu, HP, BP, Focus và các chiêu có thể dùng | Giải thích hiệu ứng và log từng lượt. Thay đổi tài nguyên hiển thị sau khi writer xác nhận. |
| Hero | Cấp, chỉ số chính và trang bị đang dùng | Balo, sưu tập, thành tựu và lịch sử nhận thưởng. |

1. **Chốt nguồn từng màn.** Ghi tên DB và property của từng dữ liệu trên bảng. Quest lấy từ Quests, lịch lặp từ Planner, check theo Daily. Phân biệt trạng thái chiến đấu đang diễn ra với template trong kho. Game Log cho biết kết quả đã áp dụng và số dư thay đổi.
2. **Tinh gọn trên màn 320–390 px.** Rà Quest, Habit và Time trước vì dùng hằng ngày. Mỗi màn có một thao tác chính. Hợp nhất badge trùng nội dung, chuyển thông tin định kỳ sang chi tiết và giữ tên mục tiêu dễ hiểu. Kiểm tra cả tên dài và khi dữ liệu trống hoặc đang tải.
3. **Lập danh mục tài nguyên.** Với mỗi ảnh, sprite, nền hoặc âm thanh, ghi mã Notion, vai trò, nguồn và đường dẫn web. Ưu tiên sprite/nền đã xác minh theo mã. Đưa tài nguyên xem trước ra khỏi đường tải chính, nạp theo màn và dùng định dạng hiện có.
4. **Rà nhận thưởng và nhật ký.** Đối chiếu UI, Quest, Hero và một biên nhận `Applied` theo cùng giao dịch. Luồng QA dùng bản ghi có thể hoàn nguyên, kiểm tra patch và đọc lại sau phục hồi. Ghi rõ Daily đến hạn hôm nay, bài cũ và mẫu trong tiêu chí kiểm tra.
5. **Đo trước và sau mỗi đợt.** Ghi số request và thời điểm danh sách xuất hiện ở màn điện thoại. Kiểm tra nút không bị che, không tràn ngang, nguồn thật đọc đúng và thưởng xuất hiện khi có cấu hình. Chỉ triển khai từng màn sau khi đạt các kiểm tra này.

## Quy tắc Quest và quyền ghi

- **Daily** là mục tiêu định kỳ Karen/Hermes giao từ Habit Planner. Mỗi kỳ giữ bản ghi Quest riêng và đối chiếu Habit/Daily của ngày đó. Tần suất Planner vẫn phục vụ lịch lặp, streak dùng để hiển thị thành tích.
- **Main** là mục tiêu chính hoặc nhiệm vụ chiến dịch. Một Quest có thể yêu cầu Habit, Task, Focus hoặc Battle Mission đã liên kết.
- **Side** là việc phụ và mục tiêu tùy chọn. NPC và Challenge nằm dưới Side trên web, đồng thời giữ giá trị `Type` gốc trong Notion. Trạng thái Available, Done, Past Daily và Samples nằm ở menu trạng thái. Việc mẫu luôn nằm ngoài Today.
- **Writer V4** kiểm tra điều kiện và lưu tiến độ hoặc hoàn thành vào Quest. Phần thưởng lấy từ cấu hình thật, có biên nhận `Applied` trên Game Log để đối chiếu và chống nhận trùng. Bảng Daily và danh sách Today mở chi tiết trước khi người dùng gửi cập nhật.
- **Ánh xạ Battle** chọn quái bằng mã và quan hệ của Mission, chọn nền theo Map đã liên kết, rồi áp dụng HP, BP và hiệu ứng qua writer. EN theo tự động hóa trong Notion. Game Log lưu kết quả áp dụng và thay đổi tài nguyên, các hiệu ứng trình diễn thuộc về web.
- **Time** đọc sự kiện Google qua kết nối Gambit và đọc giờ ngủ từ Notion Daily. Bố cục đồng hồ, lớp ngủ, Miss Minutes và SFX có thể kiểm thử riêng mà không ghi vào Calendar.

## Tình trạng và thứ tự kiểm tra tiếp

1. Quest Today từng hiển thị 12 dòng do lấy cả Daily hôm qua. Bộ lọc ngày Việt Nam đã sửa còn sáu dòng trong lần kiểm tra web thật ngày 23/12/2026. Phép thử Yoga hoàn thành với thưởng kiểm tra +1 XP đối chiếu khớp Quest, Hero và một biên nhận rồi hoàn nguyên.
2. Kiểm tra định kỳ job Karen/Hermes 06:00 giờ Việt Nam và Planner: xem giờ chạy gần nhất, số Daily tạo theo ngày và bảo đảm mỗi nguồn chỉ sinh một bản ghi trong kỳ. Không dùng lại bản mẫu khi xác minh Today.
3. Rà giao diện Habit và Time trên điện thoại qua luồng hiện có. Đối chiếu streak, sự kiện Google, giờ ngủ qua nửa đêm và thao tác chuyển hoạt động.
4. Rà Battle và Hero theo quan hệ thực trước khi bổ sung art: Mission → Map → Wave → mã quái, sau đó Balo và Thành tựu → bản ghi hoặc phần thưởng thật. Đối chiếu ảnh có sẵn với mã trước khi tạo ảnh mới.
5. Lần tạo bộ tranh Quest mới trên Anti CLI trả lỗi máy chủ 503. Web hiện dùng tám tranh chọn từ nguồn dự án, trong đó có hai tranh Anti đã tạo trước đó. Lần tạo mới tiếp theo ưu tiên cảnh theo hoạt động còn thiếu, chọn tranh sau khi kiểm tra crop và độ đọc khi mở trên điện thoại.

## Kế hoạch đánh giá trải nghiệm game

Mục tiêu của đợt đánh giá là xem một lượt chơi từ lúc mở app đến lúc thấy tiến triển của Hero. Dùng web thật trong khung Spider ở 320, 390 và 1280 px. Chụp trạng thái trước và sau một thao tác chính. Dùng bản ghi QA có thể hoàn nguyên khi phải thử ghi thật. Giữ thống nhất nhãn menu tiếng Việt, nhãn thao tác và trạng thái tiếng Anh theo quy ước đã chốt.

| Lượt kiểm tra | Kịch bản | Tiêu chí đạt |
| --- | --- | --- |
| Vào game | Mở app lần đầu và quay lại lần hai. Từ khung chính tìm việc hôm nay hoặc trận đang chơi. | Màn đầu cho thấy việc tiếp theo. Intro, khung điều hướng và ticker không che nút. Ghi thời gian từ khi mở đến khi nhìn thấy dữ liệu ở cả lần đầu và lần quay lại. |
| Việc đời thực | Từ Today mở một Daily, ghi tiến độ, hoàn thành. Mở Habit để kiểm tra streak. Đối chiếu hoạt động kế tiếp trong Time. | Today hiện đúng các Daily được giao, Main và Side chỉ hiện khi có nội dung. Habit và Quest ghi đúng nguồn. Time đọc Google Calendar, ngủ từ Daily và giữ tên hoạt động rõ trên danh sách. |
| Một trận thật | Mở trận đang chơi, chọn chiêu, xem đòn đánh, phản công và hiệu ứng. Qua wave và nhận thưởng khi đủ điều kiện. | Chi phí đọc được trước khi đánh. Sau đòn, icon trạng thái, số HP/BP và lượt tiếp theo khớp Notion. Có phản hồi khi đang lưu hoặc bị chặn, chỉ một biên nhận cho một hành động. |
| Lên đồ và sưu tập | Từ Hero mở Skills, xem một ô đang dùng và một ô trống. Kiểm tra Balo, trang phục, huy hiệu và chi tiết vật phẩm. | Phân biệt rõ đang dùng, xem trước và khóa. Icon giúp nhận biết trong một lần nhìn. Tên chiêu hoặc vật phẩm dài vẫn đọc được. Phần thưởng xuất hiện ở đúng nơi sau khi ghi nhận. |
| Trạng thái khó | Thử mạng chậm, phiên hết hạn, ngày chưa có dữ liệu, ảnh thiếu, tên dài và màn hẹp. | Có trạng thái tải dễ hiểu, không tạo số giả. Điều khiển chính có vùng bấm tối thiểu 44 px, không bị cắt và dùng được bằng bàn phím. |

Mỗi vấn đề ghi kèm màn, bước lặp lại, ảnh, ảnh hưởng đến người chơi và dữ liệu đối chiếu nếu có. Chấm từng luồng theo bốn mục dễ tìm thao tác, dễ đọc, phản hồi đúng lúc và dữ liệu đáng tin. Dùng thang 0–2 cho từng mục, với 0 là bị chặn, 1 là dùng được nhưng còn vướng, 2 là đạt. Ưu tiên lỗi ghi sai hoặc che thao tác trước, rồi đến cách thể hiện chi phí, hiệu ứng và thưởng, sau cùng là tranh và âm thanh.

Thứ tự sửa đề xuất là **khung dùng chung → một vòng Daily/Battle/Reward/Hero → chi tiết từng màn**. Chỉ bổ sung icon hoặc tài nguyên khi nó giúp người dùng phân biệt hành động, loại vật phẩm hoặc trạng thái. Mỗi đợt sửa có ảnh so sánh và một lần kiểm tra lại cùng kịch bản.
