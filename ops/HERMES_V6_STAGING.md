# KAREN/Hermes · bàn giao V6

Spider Life và checkout GitHub nằm trên máy Windows. `workstation` chạy Hermes/KAREN. File này là đề bài QA để chạy theo yêu cầu riêng, không thay lời nhắc cron hiện tại.

- Đọc schema Quests, Tasks, Habits, Habit Planner, Daily, Goals, Missions và Game Log từ quyền có sẵn. Report tên property sai, quan hệ phân trang, ngày và deadline thiếu. Bỏ qua nguồn QA khi đối chiếu Live.
- Tạo đề xuất kế hoạch hoặc draft JSON với `draftDailyQuests` và `draftSideQuest`. Daily chỉ dùng nguồn Critical/High có lịch đến hạn ngày Việt Nam. Khóa đề xuất là `daily:<habit>:<date>` và `habit:<habit>:<date>`. Task liên kết Habit dùng chung khóa phần thưởng. Hỏi lại nếu không có occurrence rõ ràng.
- Tóm tắt Focus từ Task đủ điều kiện và nằm trong kỳ Quest. Với Anki dùng số thẻ distinct từ máy chạy Anki có danh sách deck được duyệt, hoặc nhận xác nhận thủ công. Với Photo chỉ lấy mã đối chiếu và nhận xét học tập. Tệp ảnh và nhật ký review chi tiết ở máy người dùng.
- Giữ vận hành hiện tại. Draft không ghi `Objective Verified`, `Complete`, `Reward Ready` hay tài nguyên. Không cài job, điều chỉnh cron hoặc chuyển dữ liệu sang dịch vụ khác từ đề bài này. Chuyển báo cáo và trường hợp thiếu dữ liệu cho người dùng duyệt.

## QA Notion trước khi mở Claim

Kiểm tra ba gate đang dùng fallback trong native Formula editor. Planner dựa trên `Evidence dates` đúng ngày và `Archied=false`. Goal dựa theo `Achieved/Competive` cho Main/Story. Mission phải có một Mission, Combat Instance ID và biên nhận Battle ID đúng, Live + Applied + Victory/Mission Completed. Dùng fixture QA riêng và ghi lại kết quả, giữ formula fallback cho Live cho đến khi duyệt.

Đối chiếu ledger theo Hero và `Activity Reward Key`, gồm cả khóa legacy và các bản ghi có lỗi. Thử cùng một click, hai lần đồng thời, Task+Habit cùng hoạt động, Quest+Mission cùng trận, lỗi giữa chừng, sau nửa đêm Việt Nam và bản ghi QA. Nếu không chứng minh được thao tác nguyên tử và chống trùng, giữ `V6 Claim Eligible = false`. Kiểm tra nút Claim cũ riêng vì `Reward Ready` mới chưa chắc chặn nút cũ. Pizza tiếp tục inactive cho đến khi có quyết định riêng.
