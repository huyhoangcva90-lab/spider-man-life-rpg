# Time — bản native từ Gambit

Nhập từ `D:/Projects/Gambit/apps/timetable` ngày 10/12/2026 theo yêu cầu của chủ dự án. Giữ giao diện lịch 24 giờ, vòng đồng hồ, vùng thời gian, theme và bảng cài đặt.

Chỉ đổi đường dẫn asset về `assets/gambit-time`, dùng phiên đăng nhập của Spider thay app-guard riêng và thêm bridge cho nút cài đặt từ khung ngoài. Asset Tabler và bộ polish lấy từ cùng nguồn Gambit. Không sửa kho mã Gambit.

Time giữ hành vi dữ liệu gốc: đọc Google Calendar qua các route `/api/google/*` và lưu cấu hình trình bày trên trình duyệt. Việc đọc được Notion Habit/Quest không đồng nghĩa phiên Google Calendar đã kết nối. Máy chủ local và Vercel có Google bridge; cần cấu hình tương đương nếu triển khai bằng Worker riêng.
