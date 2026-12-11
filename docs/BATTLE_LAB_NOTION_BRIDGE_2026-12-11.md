# Battle Lab làm màn chính và dùng kết nối Google hiện có

## Hành vi mới

Battle mở thẳng vào sân native Battle Lab trong khung Spider, giữ thanh Tele và năm nút. Màn giới thiệu có Vào trận/Quest/Habit đã được bỏ khỏi đường vào mặc định. Bản Battle Lab riêng không có `notion=1` vẫn là sân thử độc lập; bản nhúng chính dùng `embed=1&notion=1`.

Màn chính không dùng 7 nút mẫu, HP 200 hoặc đội hình mẫu làm dữ liệu trận. Các nút đến từ Skill Slot thực của Hero; animation dùng Animation Key và các ánh xạ được xác minh. Catalog có thể tạo định nghĩa native còn thiếu hoặc bổ sung liên kết animation cho tên khớp chính xác. Định nghĩa mới chưa có chi phí/sát thương tự đặt; V4 Cost Ready false, không tự trang bị vào Hero. Lần kiểm tra catalog thật tạo thêm 0 bản ghi: các định nghĩa cần thiết đã có.

Quái lấy từ quan hệ Hero/Mission và dùng HP hiện tại. Asset được tra theo page ID/mã nội bộ; đổi mã không được tự dùng ảnh cũ. Không có sprite thì hiện thiếu tài nguyên, không thay bằng một quái bất kỳ. Camera mobile được điều chỉnh theo kích thước sân, không thay thông số trận.

## Bấm chiêu và giới hạn hiện tại

Đã có API `/api/battle` và client gửi yêu cầu thật, thay vì chạy phép tính trận thử:

1. Đọc Hero, Battle ID, turn, skill thuộc slot và target thuộc trận; kiểm tra phiên riêng và origin cho ghi.
2. Dùng action UUID ổn định, tra Source Event Key để khôi phục receipt. Yêu cầu trùng trả receipt cũ kể cả lượt đã đổi; payload khác bị từ chối.
3. Tạo Game Log Draft với V4 Mode Live, relation Hero/Combat Skill/target, Battle ID, turn, source key và payload nguồn. Không tin damage hoặc giá do trình duyệt truyền. Chiêu Self gửi về Hero và không ghi Hero vào relation Boss/Minion.
4. Chờ receipt Applied, đọc state mới sau ghi rồi phát chuyển động và kết quả. Draft/Error/QA không tạo sát thương hoặc hoàn thành giả. Request chưa rõ kết quả được giữ trong journal, không tự gửi lại thao tác mới.

**Đây là cầu gửi lệnh, chưa phải combat resolver/writer hoàn chỉnh.** Server này không trực tiếp PATCH HP/BP hoặc tính sát thương theo luật Lab. Cơ chế Notion V4/E.V. vẫn cần được xác minh và vận hành để áp dụng lệnh. Khóa trong process và kiểm tra source key không phải khóa nguyên tử của Notion; writer phải xử lý tuần tự và chống trùng theo runbook.

Kiểm tra thật ở lượt này: Hero HP 100, Battle Ongoing, V4 Engine Enabled false, 2 chiêu và 1 đối thủ. Vì engine tắt, nút dùng chiêu được khóa và giải thích rõ; không tự bật cờ, đánh trận thật hay cộng/trừ số dư để làm demo. Công cụ đọc cấu hình agent E.V. bị Notion từ chối theo quyền/gói workspace hiện tại. Chưa xác minh writer, automation cũ hay payload runtime của E.V.; không coi đây là đã hoàn thành yêu cầu bấm chiêu làm đổi HP trong production.

## Time và Google

Time kiểm tra Google khi mở. Nếu thiếu cookie cầu nối Spider (401/403), thử liên kết phiên Gambit bằng cầu nối đã có rồi đọc lại status. Không mở OAuth Google mới cho một phiên còn dùng được. Khi đã kết nối, giao diện dùng trạng thái Google/Gambit thay vì yêu cầu cấu hình lại. Các lựa chọn lịch có sẵn vẫn được giữ; cấu hình chứa ID lịch không còn tồn tại có fallback về danh sách hiện có, lựa chọn trống có chủ đích không bị đổi thành tất cả.

Việc này không thể tự khôi phục refresh token bị thu hồi, phiên Gambit đã hết hạn hoặc cookie bị trình duyệt chặn. Chưa nghiệm thu bằng tài khoản Google thật trong browser của chủ dự án; bài kiểm tra dùng mô phỏng phiên có sẵn và ghi nhận 0 lần mở OAuth.

## Kiểm tra

- 200 kiểm tra domain đạt; kiểm tra mới gồm Draft nguồn, replay sau đổi lượt, writer tắt, lượt cũ, định nghĩa thiếu tạo một lần không copy chỉ số thử, HP 0, journal khi mất phản hồi và Google tự nối phiên.
- Browser 1280/390/330px: vào thẳng Lab; chỉ 2 chiêu từ Hero fixture; đúng target/action/turn gửi tới API; HP chưa đổi khi Draft và chỉ đọc lại sau Applied; không tự phản công hoặc hồi Energy theo luật demo; không lỗi JavaScript hoặc tràn ngang.
- Browser Google: lần đầu thiếu cookie, cầu nối phiên có sẵn, tự tải lịch; không mở `/api/google/start`.
- Kiểm tra tích hợp Habit/Quest/Time/Battle 1280/390px đạt. Những entrypoint kiểm tra Battle cũ đã chuyển sang luồng Lab hiện hành.
- Chỉ đọc trạng thái trận thật và đối chiếu catalog. Không gửi chiêu thật vào Hero để nghiệm thu sát thương.

## Bước còn cần hoàn thành

Kiểm tra writer/automation đang có; nối hoặc triển khai một writer duy nhất thực hiện V4: validate chi phí/điều kiện, RNG một lần, effect theo instance, boss response, cooldown, before/after, commit/readback và reconcile. Chỉ khi bộ xử lý đó được QA và bật có kiểm soát, mới nghiệm thu bấm chiêu đổi HP/BP thật. Không thay thế bước này bằng việc bật cờ hoặc copy luật thử.

Bản đọc công khai Gambit cũ có thể không có cờ V4. UI phân biệt trường hợp chưa biết quyền ghi với giá trị false thật; không tự kết luận engine tắt từ một trường bị thiếu. Có lối dùng phiên Gambit hiện có để khôi phục quyền riêng, không tạo kết nối Google/Notion mới.
