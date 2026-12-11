# Rà soát và kế hoạch nâng cấp Spider — 11/12/2026

## Kết luận

Ưu tiên hoàn thiện đường đi của dữ liệu: thao tác trên web → nguồn thật trong Notion → xác minh → kết quả và nhật ký. Giao diện đã có các màn chạy được, nhưng Quest, Time và Battle chưa cùng đạt mức này. Đợt tiếp theo nên hoàn thành một luồng nhỏ đến nơi đến chốn trước khi mở thêm menu hoặc hệ thống điểm.

Giữ khung SpideyTracker, thanh Tele và 5 nút Quest/Hero/Battle/Habits/Time; intro treo ngược; trợ lý nhện góc dưới phải. Habit giữ bố cục HelloHabit. Quest dùng hướng minh họa Habit 66, Daily giữ khung Quest Info và art cũ theo yêu cầu riêng. Time giữ Sectograph.

## Phạm vi đã kiểm tra

- Mã ứng dụng, các API, cơ chế lưu Habit, nhận Quest, trình diễn Battle và lưu lịch.
- 184 kiểm tra domain đều đạt. Kiểm tra trình duyệt Habit/Quest/Time/Battle đạt tại 1280/390px; Daily Quest và hộp thoại đạt tại 1280/390/330px; trường hợp đổi ngày rồi nguồn lịch lỗi đạt.
- Đọc trực tiếp 13 Habit và 6 Quest, gồm 1 Daily. Các lần đọc có 8 phản hồi API 200, không lỗi JavaScript; Daily không tràn ngang.
- Đọc schema và công thức thật của Quests; đọc Hero và tài liệu V4.3 trong Notion. Không sửa DB, số dư, trận đang diễn ra hoặc công thức trong đợt rà soát này.
- Bài kiểm tra tích hợp dùng selector cũ `.quest-card-wide` đã không nhận được thẻ Daily mới. Đã sửa selector thành `.quest-66-card` và chạy lại đạt. Đây là sửa công cụ kiểm tra, không phải sửa logic ứng dụng.

Các kiểm tra trên không chứng minh toàn bộ thao tác ghi production đã hoạt động, không phải kiểm thử tải hoặc kiểm thử đầy đủ trên điện thoại thật.

## Phát hiện có bằng chứng

| Ưu tiên | Phát hiện | Ảnh hưởng và bằng chứng |
| --- | --- | --- |
| P0 | Quest chưa có điều kiện hoàn thành/thưởng hoạt động đầy đủ | Fetch `formulaCode` xác nhận `Done` chỉ là chuỗi `"Not Done"`, `Reward State` là `"Not configured"`. `Habit Done` chỉ kiểm tra không có relation và không yêu cầu streak; `Task Done` chỉ kiểm tra relation rỗng. Có mục tiêu liên kết thì các công thức này chưa xác minh việc đã làm. |
| P0 | V4 chưa bật, cần kế hoạch chuyển từ luồng cũ | Hero thật có `V4 Engine Enabled = false`, `Battle Status = Ongoing`. Tài liệu V4.3 yêu cầu một writer, Draft/Processing/Applied/Reconcile và Source Event Key. Không được biến công thức preview thành quyền ghi hoặc mở một đường cộng thưởng song song. |
| P0 | Quest có thể trông như dữ liệu mới khi đang xem cache | Tái hiện với store mất kết nối: thẻ cache vẫn hiện, Nhận bị khóa, nhưng HTML không có lời báo mất kết nối/bản lưu. Nguồn: `quest-66-view.mjs`. |
| P1 | Tạo/sửa lịch Time hiện vẫn lưu trên thiết bị | Handler submit cập nhật `s.events`, gọi `save()` và báo `Event saved.`; chưa có ghi Notion ở luồng này. Lịch nguồn mở tại nguồn. Nguồn: `life-reset/time/sectograph.js`. |
| P1 | Nút chiêu Battle vẫn là trình diễn | `runAction()` chặn combat local khi có Notion presenter; nút chiêu gọi `playSkill()`. Không có giao dịch web combat đã xác nhận thay HP/BP và ghi log. Nguồn: `ActionRpgController.js`, `NotionGamePresenter.js`. |
| P1 | Trình đọc Battle chỉ lấy một combat log mới nhất | `server/notion-game-reader.mjs` dùng `page_size: 1`; presenter đọc mỗi 20 giây. Nếu có nhiều log giữa hai lần đọc, không thể kỳ vọng diễn lại đủ chuỗi chiêu. Trạng thái cuối và phát lại hoạt ảnh là hai yêu cầu khác nhau. |
| P2 | Đang tải cả bộ dữ liệu không cần cho màn đang mở | `SpiderPersonalStore.readCycle()` luôn đọc 6 collection và lịch sử Habit; kể cả màn Quest. Cần đo rồi chia theo nhu cầu màn, giữ tái sử dụng phiên và xác nhận sau ghi. |
| P2 | Tranh mới chưa tồn tại và kiểm kê còn nhiều lớp ảnh | Brief có 24 cảnh, mapping 13 Habit/39 nhóm mặc định, nhưng 0 ảnh mới. Kiểm kê file có 317 biến thể background thuộc 88 nhóm, bao gồm cả onboarding, công cụ và season. Không được gọi 39 nhóm Habit là toàn bộ tài nguyên app. |
| P2 | Tài liệu vận hành đang mô tả lẫn phiên bản | README/FEATURE_OWNERSHIP còn đoạn Quest dùng Master Calendar/Active Quests và chế độ cục bộ, trong khi màn chính đã dùng canonical Quests. Cần bảng hiện trạng riêng, ghi chú lịch sử rõ ràng. |

Rủi ro cần kiểm thử thêm, chưa tái hiện thành lỗi production: hai thiết bị ghi cùng trang Daily; request hết thời gian sau khi Notion đã ghi một phần; đổi ngày khi có thao tác đang chờ; nhiều nguồn cùng kích hoạt thưởng. Khóa Habit hiện là `Map` trong một process, không phải khóa nguyên tử giữa các server instance.

## Thứ tự triển khai

### Đợt 1 — Hiện đúng trạng thái, chốt hợp đồng dữ liệu

1. Thêm một dòng ngắn cho Quest khi đang đọc, xem bản lưu, hoặc không xác nhận được nguồn. Không đưa lại nút Làm mới/Mở kết nối vào bảng Quest.
2. Chốt bảng “mỗi thao tác ghi vào đâu”: Habit → Habits/Daily; Quest → Quests và sự kiện nhận thưởng; Time → Master Calendar; trang bị → Hero; combat → instance/effect/log theo V4.
3. Đối chiếu automation/button/E.V. hiện đang có, công thức Done và điều kiện claim với runbook. Xác định kiểu dữ liệu trả về của Done để Notion và web dùng cùng một hợp đồng.
4. Sửa tài liệu hiện trạng và kiểm tra đường dẫn cũ. Chưa xóa mã/save cũ khi chưa kiểm kê và có cách khôi phục.

**Đạt khi:** không có thao tác cache được trình bày là đã đồng bộ; biết rõ writer cho từng phần; không thay số dư hoặc trận Ongoing chỉ để thử.

### Đợt 2 — Khép kín một Daily Quest thật

1. Chọn một Quest có relation nguồn thực tế để QA. Phút Focus dựa trên session đã ghi thời gian thật; Habit dựa trên ngày và streak; Task/Planner/Mission kiểm tra đúng instance liên kết. Mục tiêu dự kiến không phải bằng chứng hoàn thành.
2. Hoàn thiện các công thức/gate theo rule đã chốt, không tự tick `Objective Verified` để vượt điều kiện.
3. Nối claim qua cơ chế một writer và khóa nguồn `quest:{quest}:claim` theo runbook. Không để Quest cấp lại phần thưởng Task/Habit đã nhận.
4. App gửi yêu cầu, hiển thị đang xử lý, đọc kết quả được áp dụng; khi lỗi một phần giữ trạng thái cần đối chiếu. Không tự gửi lại giao dịch có kết quả chưa rõ.

**Đạt khi:** hoàn thành nguồn thật → Quest đủ điều kiện → nhận đúng một lần → tải lại/mở thiết bị khác giữ kết quả; nhấn hai lần hoặc gửi lại không cộng thêm; mất mạng không báo thành công giả. QA không thay Hero/Enemy/Inventory thật. Chỉ chuyển từng module sang live khi kiểm tra writer và automation cũ đã hoàn tất.

### Đợt 3 — Time tạo và sửa lịch vào Notion

1. Form mặc định tạo sự kiện trong Master Calendar, lưu page ID nguồn và đọc lại sau ghi. Sửa/xóa có kiểm tra bản ghi mới hơn; lỗi trả về vẫn giữ nội dung form.
2. Có ngày giờ, sự kiện cả ngày, sự kiện qua đêm; hiển thị cùng kết quả ở lịch tròn và danh sách. Cùng ngày nghiệp vụ UTC+7 với hệ thống hiện tại.
3. Lịch Google giữ nhận diện nguồn. Chưa ghi hai nơi hoặc nhân bản sự kiện Google thành Notion khi chưa có quy tắc đối chiếu rõ ràng. Kiểm tra luồng đăng nhập Google thật riêng.
4. Đề xuất nhập lịch local/ICS cũ có xem trước, phát hiện trùng và lựa chọn; không tự xóa hoặc nhập toàn bộ.

**Đạt khi:** một sự kiện tạo trên web có đúng một trang Notion; sửa được thấy ở thiết bị khác; đổi ngày và lỗi nguồn không dùng nhầm lịch cũ; không làm lệch giờ.

### Đợt 4 — Battle có hành động thật, vẫn giữ cảm giác đánh ảo

1. Tận dụng runbook V4 và engine tham khảo; rà writer trước khi xây adapter. Web gửi skill/target/action ID, không tự gửi mức damage hay thưởng làm quyền quyết định.
2. Writer kiểm tra lượt, chi phí BP, cooldown, mục tiêu và trạng thái thật; tạo effect theo từng instance, ghi before/after và log. Hai enemy cùng template phải độc lập.
3. UI cho phản hồi thao tác tức thì; thay HP/BP và phát hiệu ứng trúng đòn theo kết quả đã xác nhận. Bản xem chiêu phải có dấu hiệu rõ ràng.
4. Đọc log tăng dần theo ID/cursor và khử trùng thay vì chỉ lấy log cuối; không diễn lại thưởng hoặc damage khi refresh.

**Đạt khi:** một trận nhỏ có ít nhất hai instance địch, một chiêu thường và một chiêu có effect; bấm trùng không trừ hai lần; thất bại giữa chừng vào Reconcile; mở lại không mất trạng thái. Trận Ongoing hiện tại được giữ cho đến khi có đường chuyển đổi đã đối chiếu.

### Đợt 5 — Habit và trải nghiệm dùng hằng ngày

Giữ danh sách/streak hiện có. Kiểm tra qua ngày, nhiều tab, pending/retry và sửa Habit khi dữ liệu vừa đổi. Ghi lịch sử theo ngày, không lấy checkbox Today làm toàn bộ lịch sử. Chỉ thêm đơn vị định lượng nếu schema và dữ liệu thật có hỗ trợ. Giữ form đang nhập, vị trí cuộn và tab khi dữ liệu nền cập nhật.

Chia tải collection theo màn đang xem; đo thời gian đến nội dung và số request trước/sau trên cùng bộ dữ liệu. Đồng bộ nền không phá thao tác, không tải lại kho lớn chỉ để đổi tab. Lỗi kết nối và ảnh hỏng có trạng thái dễ hiểu; không thêm màn kỹ thuật vào luồng chính.

**Đạt khi:** đủ 13 Habit, streak khớp Notion, thao tác một lần/ghi một lần, không mất form hoặc cuộn khi đọc nền; request giảm đo được và không mất xác nhận sau ghi.

### Nhánh mỹ thuật — Đi song song khi tạo ảnh hoạt động

Mục tiêu vẫn là thay tranh, không chỉ đổi màu. Tạo và kiểm tra một ảnh mẫu chuẩn trước; dùng làm tham chiếu cho cả bộ về suit, nét mực, ánh sáng và bảng màu. Từng Habit phải có cảnh đúng nội dung: yoga không dùng ảnh chạy bộ; skincare khác uống nước; học khác tập gym. Kiểm kê riêng 13 Habit thật, 39 nhóm Habit mặc định và các nhóm công cụ/onboarding nếu thực sự còn sử dụng.

Gắn ảnh theo ID/khóa nội dung ổn định, có bản card/detail/thumbnail; kiểm tra crop trên 330/390/1280px, không che mặt/tay, chữ hoặc nút. Daily giữ art cũ cho đến khi chủ dự án đổi yêu cầu riêng đó. Tên và metadata phân biệt tranh AI, ảnh tham khảo và nguồn Snap chính thức. Ảnh động boss/minion là hạng mục khác với ảnh thẻ tĩnh.

Công cụ tạo ảnh hiện từ chối đầu ra. Không coi brief/mapping là ảnh đã hoàn thành; không tự chuyển sang API trả phí hoặc tạo nhân vật khác thay Spider-Man. Nhánh này không chặn sửa dữ liệu và chức năng.

## Cách nghiệm thu và giới hạn

Mỗi đợt cần một kịch bản thành công từ giao diện đến Notion, một kịch bản lỗi mạng/ghi một phần, một kịch bản nhấn trùng, và đọc lại trên phiên khác. Thử bằng fixture/QA trước, không dùng số dư và trận thật làm dữ liệu mẫu. Chỉ kiểm tra phần liên quan thay đổi; số lượng unit test không thay thế kiểm tra luồng thật.

Chưa xác minh trong lượt này: runtime/automation E.V. hiện tại, quyền chạy button, đăng nhập Google production, toàn bộ công thức trong V4, mọi nội dung boss/minion đang hiển thị, và khả năng tạo bộ tranh mới. Một số giá trị cân bằng trong tài liệu V4.3 được ghi rõ là thử nghiệm; không tự coi chúng là quyết định chính thức để bật live.

## Nguồn đối chiếu

- [Hero Vision — kiến trúc và runbook V4.3](https://www.notion.so/3ffd787636c681339000ce3198670f7e).
- [Canonical Quests](https://www.notion.so/4f91990085d3423b8ae3b0a252d55fed); công thức được đọc trực tiếp qua `formulaCode`.
- [Hero hiện tại](https://www.notion.so/3d2d787636c68160915ecd84c823577f).
- [City Activity — Task thành Side Quest](https://www.notion.so/3ddd787636c681928865ea4d8a16491d): dùng như tài liệu lịch sử, ưu tiên runbook mới khi có khác biệt.
- Mã nguồn: `life-reset/js/spider-personal-store.mjs`, `life-reset/personal/quest-66-view.mjs`, `life-reset/time/sectograph.js`, `js/ui/NotionGamePresenter.js`, `server/notion-game-reader.mjs`, `server/habit-check.mjs`.
