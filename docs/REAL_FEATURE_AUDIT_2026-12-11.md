# Luồng dữ liệu và mức kiểm chứng — 11/12/2026

| Mục đang dùng | Nguồn thật | Hành động có hiệu lực | Đã kiểm chứng |
| --- | --- | --- | --- |
| Quest | DB Quests `4f91990085d3423b8ae3b0a252d55fed` | Nhận nhiệm vụ ghi Status=Active rồi đọc lại; mục tiêu mở đúng bản ghi liên kết. Done/tiến độ do công thức Notion xác nhận, giao diện không tự cộng thưởng. | Đọc Notion thật và so khớp đủ 6 page ID trên màn 1280/390 px. Kiểm thử ghi dùng fixture, không đổi nhiệm vụ thật trong lượt rà này. |
| Habit | DB Habits, Daily và Habit Planner | Check/bỏ check ghi lịch sử Daily và Today; streak đọc lịch sử/công thức. | Hồi quy 13 Habit; lịch sử, lỗi ghi dở, retry và chỉnh sửa được kiểm thử. |
| Hero | Hero Profile, các catalog Notion | Trang bị đọc/ghi relation Hero; không dùng lựa chọn trên thiết bị làm xác nhận trang bị. | Bộ kiểm thử loadout và đọc dữ liệu hiện có. Không thay trang bị thật trong lượt rà này. |
| Battle | Hero, Combat Skills, enemy catalog, Game Log | Writer V4 tính và ghi HP/BP/Focus/trạng thái trận, hiệu ứng, counter và kết quả Applied. Enemy HP riêng từng trận. | ĐÃ kích hoạt writer Cloudflare. Đã bấm Spider Shock trên web thật và đọc lại Notion: Hero 100→96 HP, enemy instance 60→4 HP, BP 4→1, Turn 0→1; Game Log Applied/Live. Chuẩn bị trước trận đã đổi 2 EN→4 BP, EN 10→8. |
| Time | Google Calendar qua grant Gambit hiện có | Đọc ngày/tháng thật; dấu + mở Google event editor; sửa mở htmlLink của sự kiện. Lưu tại Google rồi trở lại đồng bộ. | Kiểm thử nguồn, chuyển config cũ, tháng đủ ngày, lỗi API và responsive. Đã xác nhận trực tiếp trên web bằng phiên chủ tài khoản: 12 lịch Google từ Gambit, 9 sự kiện trong phạm vi ba ngày, với sự kiện thật hiện trên mặt đồng hồ và danh sách. |
| Nguồn dữ liệu cũ/tham khảo | Local cache, APK, Battle Lab thử, clone | Chỉ phục vụ tham khảo, xem trước hoặc khôi phục dữ liệu cũ. | Không coi mẫu/cache là dữ liệu vừa lưu thành công. Không dùng damage Lab thử làm damage Notion. |

## Lỗi đã sửa trong lượt này

- Mọi đường vào Quest trong Spider, kể cả Todo và tab cũ, đều tới màn DB Quests. Không rơi về Habit/Calendar task của giao diện cũ.
- Quest tự thử nối phiên Gambit hiện có và báo rõ lỗi/đang xem cache, kèm hành động khôi phục. DB lỗi không còn trông như DB rỗng. Mục tiêu Habit/Task/Planner/Mission mở đúng liên kết Notion.
- Time không đọc Notion hoặc Routine, không trộn sự kiện cục bộ vào lịch Google. Dữ liệu cục bộ cũ được giữ để xuất, không xóa.
- Cấu hình Google cũ `calendarIds: []` tự bật các lịch sẵn có. Khi người dùng chủ động tắt tất cả, `selectionVersion: 2` giữ lựa chọn đó.
- Trở lại Time mở ngày hôm nay. Lịch tháng yêu cầu từng ngày thực tế từ backend ngày của Gambit, tối đa 4 yêu cầu đồng thời; không trình bày 1–3 ngày như cả tháng.
- Nút thêm lịch mở [trình tạo sự kiện Google chính thức](https://developers.google.com/workspace/calendar/api/concepts/inviting-attendees-to-events), không lưu một bản cục bộ rồi gọi là đã đồng bộ.
- Các mục Widget/Support chỉ dẫn tới About trong Time được bỏ khỏi menu. Cài đặt đồng hồ vẫn có tác dụng hiển thị thật và được lưu trên thiết bị.

## Giới hạn còn thực tế

Không thể kết luận mọi chức năng của mọi clone/APK hoặc các app Gambit phụ đã được kiểm thử toàn bộ. Luồng chính 5 nút và các thay đổi trong báo cáo có phạm vi kiểm chứng như bảng trên.

Google hiện cấp `calendar.readonly` cho Gambit. Spider tái sử dụng quyền đọc đó, còn thêm/sửa được thực hiện trong Google Calendar. Cookie Gambit SameSite=Lax có thể không đi qua iframe khác site; khi đó dùng nút nối phiên để mở popup Gambit một lần, không yêu cầu cài thêm ứng dụng và không bỏ bảo vệ phiên riêng tư.

Writer V4 đã được triển khai và nối vào web: https://spider-battle-v4.huyhoangcva90.workers.dev. Notion key nằm trong Cloudflare secret. Health báo ready; gọi command không có phiên trả 401. Lượt thật đã xác nhận tại Game Log https://www.notion.so/433d787636c68107b2dbe3f12f857f3d. Giữ nguyên kết quả chơi thật, không khôi phục HP/BP sau kiểm chứng.
