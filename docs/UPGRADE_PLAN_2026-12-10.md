# Nâng cấp và sửa lỗi Spider — 10/12/2026

## Phạm vi

Giữ Quest có ảnh phong cách Spider, dữ liệu nghiệp vụ thuộc Notion. Không tự tạo quy tắc thưởng, mã boss, hoặc thay đổi cấu trúc database.

## Công việc và điều kiện hoàn tất

1. Sửa mở/đóng chi tiết Habit từ cả bảng Quest và bảng Daily; giữ chỉnh sửa và lịch sử. Kiểm tra bằng trình duyệt ở desktop và mobile.
2. Chỉ xác nhận Quest hoàn thành sau khi GET lại đúng trang và đúng checkbox từ Notion. Mất kết nối hoặc dữ liệu khác mong đợi phải báo chưa xác nhận, không tạo hoàn thành trong cache.
3. Tra asset boss bằng mã duy nhất hoặc ID trang; mã trùng hoặc registry cũ phải báo rõ. Kiểm tra đường dẫn local, tránh tải file ngoài danh mục.
4. Chạy kiểm thử hồi quy và đóng gói bản private để sẵn sàng triển khai.

## Giới hạn

Battle Lab vẫn là trận thử; chưa phải bộ xử lý chiến đấu ghi kết quả vào Notion. Hình nhân vật tĩnh không đồng nghĩa có animation. Chưa xuất bản lên dịch vụ hosting trong đợt này.

## Kết quả triển khai

- Đã sửa hiển thị chi tiết Habit từ Quest/Daily và tách stylesheet theo màn.
- Quest phải GET lại đúng ID và checkbox sau PATCH mới được báo thành công.
- Battle từ chối mã boss trùng, mã cũ và đường dẫn asset không hợp lệ.
- Đã kiểm tra 116 đường dẫn hình local: không thiếu file.
- Kiểm thử đơn vị/hồi quy: 84 đạt. Trình duyệt desktop 1280×900 và mobile 390×844: mở chi tiết từ Quest, quay lại, sửa Habit, xung đột phiên sửa và thử lại khi mất mạng đều đạt; không lỗi JavaScript. Đã đóng gói 2676 file cùng private Worker. Kiểm tra 323 bản ghi registry hợp lệ. Các thao tác ghi trong kiểm thử dùng fixture, không thay đổi dữ liệu cá nhân thật.

## Phong cách app trong khung Spider

Đã áp dụng màu Spider cho chi tiết và hộp sửa Habit. Field yêu cầu theme theo từng app: Finance/Timetable/Journal/English giữ giao diện nội dung riêng; các tiện ích khác dùng theme Spider được nguồn Gambit hỗ trợ. Mọi app nhúng giữ toolbar/khung chung. Không xác nhận toàn bộ dữ liệu và giao diện Gambit đã được kiểm thử trực tiếp trong đợt này.
