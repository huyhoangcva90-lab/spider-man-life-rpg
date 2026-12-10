# APK → Spider → Notion: triển khai đầu tiên

## Đã xác minh từ file

Bộ công cụ portable nằm trong `_tools/`, đã chạy kiểm tra Java 21, jadx 1.5.7 và Apktool 3.0.3. Thư mục công cụ và APK/đầu ra giải mã được loại khỏi Git và gói triển khai. Không sao chép mã decompile vào frontend.

| Nguồn | Danh tính đã đọc | Bằng chứng và giới hạn |
| --- | --- | --- |
| HelloHabit | `com.studio.hellohabit`, 3.5.1, build 572; min SDK 28, target 36 | Đọc manifest và apktool.yml; có `assets/flutter_assets/AssetManifest.bin`. Manifest-only chưa giải mã tên resource; chưa phục hồi logic Dart hoặc chạy mọi màn trên Android. |
| Life Reset | `build.designand.riselife`, 6.6.2, build 26102312; min SDK 26, target 36 | Đọc manifest, metadata và lớp Kotlin `data.program.HabitTask` bằng jadx. `MainActivity` xuất được nhưng jadx báo 10 lỗi; không coi là toàn bộ code đã đọc đúng. |

Nguồn file: `tools/reference-apks/com.studio.hellohabit.apk` và `tools/reference-apks/extracted-life-reset-6.6.2/base.apk`. Các bản 3.6.1/latest và Sectograph vẫn còn trong kiểm kê; chưa được phân tích sâu ở mốc này.

SHA256 HelloHabit: `E57B3716E28376C6D210C06D5B07D5D72E4C71DB58314CD53EB5628AF6BA04AB`.

SHA256 Life Reset: `6F42780F4D6981BC93C894B3AE5627F7EEF5A3656A2F86E427536B7B66438F94`.

Lớp HabitTask của Life Reset cho thấy các khái niệm frequency, quantity, unit, difficulty, avoidance và progression riêng. Checkbox Daily hiện có không tương đương toàn bộ model đó. Đây là cơ sở để giữ các mục tiêu số lượng/lịch lặp trong backlog thay vì giả lập bằng “1 time”. Kiểm kê chức năng HelloHabit cũ nằm ở [HELLOHABIT_AUDIT.md](HELLOHABIT_AUDIT.md); các kết quả năm trước phải được kiểm tra lại khi chuyển từng chức năng.

## Skill và GitHub thực sự sử dụng

- `apk-reverse`: chuẩn bị công cụ và phân tích tĩnh bằng [jadx](https://github.com/skylot/jadx), [Apktool](https://github.com/iBotPeaches/Apktool).
- `ui-ux-pro-max`: áp dụng tiêu chí nhãn form, focus, touch target, feedback, viewport và trạng thái lưu. Nguồn tham khảo [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill). Script Python chưa chạy vì alias Python không hoạt động trong phiên này; đợt sửa component dùng checklist của skill.
- `frontend-design`: thiết kế form theo màu mực/navy, giấy và điểm nhấn đỏ của Spider; giữ hình học màn HelloHabit hiện tại. [Anthropic frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) là nguồn tham khảo bên ngoài; không khẳng định skill local là cùng phiên bản upstream.
- `webapp-testing`: kiểm thử browser bằng Playwright/Node do Python không chạy; có screenshot desktop/mobile. Dùng thư viện Playwright đã có, không thêm dependency production.
- `game-life-rpg`: giữ dữ liệu thử riêng và không phát sinh progression từ thao tác chỉnh Habit.

Habitica, boardgame.io và Phaser vẫn là nguồn tham khảo cho những mốc domain/combat sau; chưa được thêm làm dependency trong đợt này.

## Phần đã triển khai

Màn chính hiện dùng `life-reset/personal/index.html?tab=reports`. Nút bút trong chi tiết Habit mở form chỉnh ngay trong web, đọc page và schema Notion mới nhất trước khi cho sửa:

| Trường web | Property Notion |
| --- | --- |
| Tên thói quen | Name |
| Mô tả | Description |
| Kết quả mong muốn | What do I expect at the end? |
| Loại | Type |
| Khung giờ | Timeblock |
| Màu | Color |
| Ưu tiên | Priority |
| Trạng thái | Status |

Các lựa chọn lấy từ schema thật. API chỉ PATCH trường đã đổi, rồi GET lại để xác nhận. Nó không sửa Days, Today, formula, XP, Gold hoặc Hero. Màu Notion được thể hiện trên danh sách/chi tiết; trạng thái checkbox hiện là “Đã ghi nhận/Chưa ghi nhận”, không giả định mục tiêu định lượng.

Form giữ nội dung khi lỗi, báo xung đột phiên bản, có cách đọc lại để đối chiếu và chặn thao tác đôi trong lúc lưu. Hủy/Lưu nằm ngoài vùng cuộn nội dung trên mobile. Cached Habit không trở thành quyền ghi; endpoint vẫn yêu cầu kết nối owner.

Đường chạy: `server/habit-editor.mjs` dùng chung cho Vercel API, local dev server và Cloudflare Worker có đăng nhập. Gói Pages mang theo module server và các dependency đọc schema. Chưa publish.

## Kiểm chứng

Các kiểm tra domain/API dùng fixture, bao gồm schema thay đổi, ID/database sai, quyền truy cập, origin, xung đột, response mất sau PATCH và readback lỗi. Lệnh thử lại cùng giá trị đọc thấy kết quả đã có sẽ không PATCH lần hai. Test Cloudflare đi qua đăng nhập riêng rồi đọc/sửa fixture.

Kiểm tra browser tái lập được bằng `tools/verify_habit_editor.mjs`, với `PLAYWRIGHT_MODULE` và `CHROMIUM_EXECUTABLE` trỏ đến công cụ sẵn có khi cần. Script khởi tạo server tạm và chặn API bằng fixture, không dùng token hoặc bản ghi cá nhân. Kiểm tra lưu, refresh, màu, lỗi mạng, xung đột, bảo toàn input, viewport 1280×900 và 390×844; ảnh ở `output/habit-editor/`.

Chạy các test liên quan:

```powershell
node --test tests/habit-editor.test.mjs tests/habit-history.test.mjs tests/personal-routes.test.mjs tests/simple-flow.test.mjs tests/spider-personal-integration.test.mjs tests/upgrade-phase-one.test.mjs tests/private-pages.test.mjs
node tools/prepare_private_pages.mjs
```

Đã đối chiếu schema qua kết nối Notion thật. Chưa sửa một Habit cá nhân thật để thử nghiệm end-to-end; không gọi fixture là kiểm chứng ghi production.

## Giới hạn và công việc tiếp theo

- Đây là mốc sửa thông tin Habit, chưa phải hoàn tất toàn bộ kế hoạch APK/Notion. Nút thêm Habit vẫn mở Notion; chưa có luồng tạo mới trên web với chống tạo trùng bền vững.
- `last_edited_time` là guard đối chiếu; Notion không cung cấp compare-and-swap cho PATCH. Khóa trong module chỉ serialize trong một runtime; chưa bảo đảm khóa nhiều instance hoặc ngăn mọi xung đột cùng độ phân giải thời gian. Chỉ dùng fixed-value metadata, không dùng cơ chế này làm transaction trừ HP/claim thưởng.
- Mục tiêu số lượng, lịch lặp, reminders, timer/Focus và journal cần mapping activity/planner riêng; tái sử dụng DB hiện có sau audit. Không mặc định mở quyền widget/Health Connect từ web.
- Tạo Habit an toàn và chỉnh Habit Planner là mốc tiếp theo của nhánh Habit. Nhánh combat tiếp tục theo plan Notion sau khi kiểm chứng writer/Automation; chưa bật combat thật.
