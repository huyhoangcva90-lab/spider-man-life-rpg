# Battle — nhật ký, xác nhận kết quả và phát chiêu

## Thay đổi

- Nút chiêu chủ động ghi rõ Xem thử; trong lúc chạy một hoạt ảnh, không nhận thêm lần bấm làm chồng chiêu. Hiệu ứng truyện tranh cũ được giữ.
- Trạng thái Ready/Ongoing/Victory/Defeat, lượt và đợt được đọc từ Hero. Không suy ra thắng trận từ việc một địch hết HP. Địch 0 HP có trạng thái Đã hạ; chọn địch trên web vẫn là xem thông tin.
- Thêm nhật ký trong hộp thoại hỗ trợ đóng bằng Escape, lấy tên chiêu, đối thủ, thời gian, lượt, kết quả và link nguồn từ dữ liệu đã tải. Lỗi, QA và log chưa xác nhận có trạng thái riêng.
- Chỉ Applied/Resolved ngoài QA mới đủ điều kiện phát kết quả. Draft, Pending, Processing, Rejected, Error, Reconcile và trạng thái chưa biết không được phát thành đòn trúng. Sát thương 0 được giữ nguyên. Sát thương của boss được phân biệt với chiêu của Hero.
- Trình đọc lấy tối đa 30 log mới nhất, lọc Hero và Battle ID khi đã có mã trận. Khi mã trận đã biết, log thiếu mã hoặc thuộc trận khác không trộn vào trận hiện tại. Lần tải đầu không phát lại lịch sử.
- Theo dõi ID log để phát nhiều kết quả mới theo thứ tự; Pending → Applied được phát một lần; sửa giá trị một log đã phát không tạo lại đòn đánh. Bản đọc trùng và reconnect không tự phát lại lịch sử cũ. Bộ nhớ theo dõi có giới hạn.
- Canvas trả kết quả khi hoạt ảnh kết thúc, giúp hàng đợi phát tuần tự. Log tới trong lúc xem thử được chờ đến hết hoạt ảnh thay vì ghi đè. Một hoạt ảnh lỗi không chặn các kết quả tiếp theo.
- Bản đọc snapshot cũ hơn bản live hiện tại được bỏ qua. Thêm thời hạn cho request; khi mất kết nối giữ bản lưu và thể hiện rõ trạng thái.
- Các field Battle Status/Battle ID/Battle Point/Combat Turn/Current Wave/V4 Engine Enabled và timestamp/mode của log đã được đối chiếu schema trước khi thêm vào phép chiếu dữ liệu game.

## Kiểm tra

- 191 kiểm tra domain đạt, gồm phân loại log, phát theo thứ tự, chống phát lại, pending được xác nhận muộn, chống trộn trận, dữ liệu QA, sát thương boss và truy vấn lịch sử có giới hạn.
- Trình duyệt 1280/390/330px: hàng đợi xác nhận không chồng preview; đúng đối thủ trong log dù đang xem địch khác; không phát Draft/QA/Error thành đòn trúng; không phát lại khi đồng bộ; nhật ký, trạng thái chiến thắng, ngoại tuyến và hồi kết nối; không tràn ngang, không lỗi JavaScript hoặc ghi Notion thật trong fixture.
- Kiểm tra riêng Battle 1280/390px: cập nhật HP xuống 0 không reset HP hoặc trận.
- Kiểm tra comic effects ở desktop, mobile và reduced motion: năm nhóm hiệu ứng, không tạo hiệu ứng trúng giả cho motion-only, không ghi API.
- Kiểm tra tích hợp Habit/Quest/Time/Battle 1280/390px đạt sau thay đổi.
- Kiểm tra chỉ đọc dữ liệu thật: Hero Ongoing, V4 Engine Enabled false, lượt 0/đợt 1; 1 mục tiêu, 2 nút xem thử, đủ 5 nút điều hướng, không tràn ngang, không lỗi JavaScript. Nguồn hiện không trả combat log phù hợp để nghiệm thu phát chiêu production.

## Phần còn lại

Đánh thật từ web cần writer V4 đã xác minh: nhận yêu cầu, kiểm tra chi phí/lượt/target, tạo effect theo instance, ghi before/after, chống xử lý trùng và đối chiếu ghi một phần. Bản này nâng cấp việc hiển thị và phát kết quả Notion, chưa triển khai writer đó, chưa thay HP/BP/phần thưởng hoặc bật engine đang tắt.

Cửa sổ 30 log không thay thế toàn bộ lịch sử. Nếu có hơn 30 bản ghi giữa hai lần tải, một log cũ xử lý rất muộn ngoài cửa sổ, nguồn Gambit chỉ cung cấp một log, hoặc skill cũ không còn được tải, việc phát lại đầy đủ chưa được bảo đảm. UI vẫn chỉ hiển thị và phát điều có thể xác nhận; không tạo chiêu thay thế ngẫu nhiên.
