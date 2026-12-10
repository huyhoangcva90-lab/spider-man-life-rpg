# Time — Sectograph trong khung Spider

Theo lựa chọn mới của chủ dự án ngày 10/12/2026, Time dùng bản Sectograph đã dựng tại `field-tools/apps/timetable`, dựa trên tài liệu tài nguyên/layout của APK 5.45. Bản đồng hồ Gambit trước đó được giữ trong lịch sử Git. Không sửa kho mã Gambit.

Giao diện có lịch tròn 1/2/4/6/12/24 giờ, lịch tháng, timeline, trình sửa sự kiện và ICS; khung điều hướng, Tele và trợ lý nhện thuộc Spider. Đây là bản tái dựng web, chưa xác minh tương đương mọi hành vi Android.

Nguồn lịch tự đọc: Notion Master Calendar, RPG Quests (gồm Deadline), Routine và Google Calendar qua backend Gambit hiện có. Không nhập lịch mẫu. Google cần phiên Google đã kết nối; Notion cần phiên riêng đã mở. Tạo/sửa sự kiện riêng và nhập ICS hiện vẫn lưu trên thiết bị, còn sự kiện có nguồn mở tại nguồn để sửa. Không coi đó là ghi lịch Notion. Máy chủ local/Vercel có Google bridge; Worker riêng cần cấu hình tương đương.
