# Mở đầu Spider và sửa liên kết asset — 10/12/2026

## Đã triển khai

- Người Nhện đu xuống, bắn tơ phủ màn hình, rồi hiện giao diện trong khoảng 2,7 giây sau khi tải sprite. Dùng sprite treo ngược SpiderMan_web.png từ bộ SpideyTracker đã nhập; không sinh ảnh nhân vật mới hoặc dùng nhân vật Cosmic thay thế.
- Chỉ chạy một lần mỗi phiên; bỏ qua deep link, iframe và chế độ giảm chuyển động. Có Bỏ qua/Esc; lỗi tải asset hoặc quá 5 giây tự đóng để không chặn app. Có thể xem lại với `/?intro=1`.
- Sửa lỗi dùng Battle ID để tìm hình. Battle ID là runtime của trận, không phải danh tính asset. Bây giờ ưu tiên ID Notion, sau đó mã nhân vật trong Notes. Mã từ local catalog được ghi rõ nguồn và không viết thành mã mới trong Notion.
- Hai instance cùng actor có thể dùng chung sprite. Mã nguồn trỏ nhiều sprite khác nhau sẽ bị chặn khi không có page ID xác định.
- Quest gửi ghi nhưng chưa xác nhận được thì khóa thao tác của nguồn Quest đó đến lần đọc Notion thành công tiếp theo; không cho bấm tiếp dựa trên cache cũ.

## Ảnh minion còn lại

9 bộ ảnh nguồn đã sửa ở đợt trước được giữ nguyên trong registry khi tạo lại kiểm kê. Phần còn lại vẫn cần nguồn đúng: 25 ảnh tự tạo chưa xác minh, 106 thẻ pixel tự ghép, 11 mục thiếu ảnh. Không dùng các alias faction sai của script cũ, không gọi ảnh tự ghép là thẻ Snap gốc. Không đổi boss hoặc số liệu chiến đấu.

## Kiểm tra

87 kiểm thử đơn vị/hồi quy đạt. Trình duyệt 1280×900 và 390×844 xác nhận đủ swing → shoot → reveal, bỏ qua, Escape, chỉ chạy một lần mỗi phiên, giảm chuyển động và lỗi tải asset không chặn app. Kiểm tra sửa Habit, xung đột cập nhật và retry mất mạng đạt, không lỗi JavaScript. Luồng trình duyệt dùng API fixture, không tick dữ liệu cá nhân thật.

## Công cụ cập nhật ảnh có kiểm soát

`node tools/sync_minion_art.mjs` chỉ xem thay đổi dự kiến. Thêm `--apply` mới ghi. Nguồn phải nằm trong manifest đã duyệt; ID, tên, Enemy Class và schema phải khớp. Chỉ sửa Image/Marvel Snap, kiểm tra file WebP, sao lưu riêng trước ghi và GET lại xác nhận. Khi trang vừa đổi trên thiết bị khác thì dừng. Không cam kết giao dịch nguyên tử vì Notion không cung cấp compare-and-swap. Lần dry-run hiện tại: 9/9 đã đúng, không có thay đổi cần ghi.

Registry mới nhận 31 mã từ Notes, 20 alias từ local catalog; có 117 file hình local, không thiếu file. Các alias local chỉ phục vụ tìm asset, không tự tạo mã boss trong Notion.

## Điều chỉnh theo phản hồi về màn cũ

Habit được trả về bố cục HelloHabit (danh sách, lịch, báo cáo), tách khỏi thẻ Quest. Quest chỉ đọc Active Quests. Nút cuối là Time, mở thẳng timetable trong khung Spider. Kiểm tra trình duyệt 1280/390px xác nhận Habit có danh sách riêng, Quest không lặp Habit, Time mở đúng iframe và URL.
