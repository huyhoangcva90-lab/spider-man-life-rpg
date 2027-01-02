# Spider Life V6 · kết quả staging

Web app chạy từ checkout Windows `D:/Projects/Spider`. Ubuntu `workstation` dành cho Hermes/KAREN. Gói bàn giao đã được đọc đầy đủ. Markdown trong ZIP và file Markdown rời có cùng SHA-256. Dự án dùng Notion làm nguồn dữ liệu gốc. Route LIFE dùng bản chụp danh mục để mở cảnh khi offline, còn trạng thái xác thực và biên nhận dựa trên lần đọc nguồn thành công.

## Đã triển khai

| Hạng mục | Kết quả |
| --- | --- |
| Scene Engine | 74 mapping theo ID trang và 67 Scene ID riêng. Có cảnh mặc định, chuyển cảnh, vòng lặp hoạt động và Focus, chờ bằng chứng, biên nhận và trạng thái trước/sau Combat. Quest Active ưu tiên Main/Story, Side, rồi Daily. Cảnh có pause, reduced motion và dừng vẽ khi tab ẩn. |
| City Activities | Đối chiếu 52 dòng Notion theo ID trang, Scene ID, mode, suit, loại bằng chứng và Active, khớp toàn bộ bản bàn giao. 17 Combat, 34 Ambient đang bật, một Ambient Pizza đang tắt. Combat bắt đầu khi người dùng chọn **Vào Combat**. Chỉ đọc kết quả đúng trận và Mission từ Game Log. |
| Hình ảnh | Phòng học side-view dùng nền và sprite Peter do dự án tạo qua ChatGPT. Lab, Pizza và nền phố dùng Canvas vẽ trong dự án. Các biến thể dùng chung khung cảnh và đổi đạo cụ. Web Swing, nhiều nhóm suit và NPC dùng hình thay thế. Lab hiện dùng sprite Peter ngồi làm hình thay thế cho actor Deep Work trong bàn giao. Bản V6 local chạy im lặng. |
| Focus và Habits | Đồng hồ cá nhân trong UI. Phút đủ điều kiện lấy từ Task Notion đã xong, Game Enabled, có thời lượng xác minh nằm trong kỳ Quest. Bad Habit cần ngày Việt Nam đã đóng, relation `Abstinence Habits` và dữ liệu occurrence đã đọc đủ. |
| Anki | CLI opt-in đọc AnkiConnect local với danh sách deck chỉ định. Đếm thẻ phân biệt theo ngày Việt Nam. UI nhận JSON tóm tắt và hiển thị trạng thái chờ đối chiếu. |
| Photo Evidence | UI đọc ảnh trên thiết bị, tạo mã đối chiếu và nhận xét độ sáng bằng quy tắc. Endpoint loopback staging xác thực, kiểm tra nguồn, ngày và occurrence, lưu metadata `pending-review` chống ghi trùng. UI xem trước hiện để đối chiếu thủ công. |
| Pizza Delivery | Cảnh giao thử, điều kiện Task Game Enabled tối đa 15 phút. Combo chỉ đếm khóa duy nhất của biên nhận `Live` và `Applied` trong ngày Việt Nam khi City Activity được bật ở Notion. |
| KAREN/Hermes | Hướng dẫn trong UI theo trạng thái nguồn và nhận xét Photo cục bộ. Có module lập bản nháp Daily/Side Quest và [đề bài QA cho Hermes](../../ops/HERMES_V6_STAGING.md). Tích hợp AI và AnkiConnect thật chưa chạy. |

## Notion đã kiểm tra

Đọc schema của Quests, Master Calendar, Habits, Habit Planner, City Activities, Game Log, Daily, Goal, Hero Profile và Missions. Xác nhận các tên đang dùng, gồm `Archied`, `Achieved/Competive`, `Abstinence Habits`, `Activity Reward Key`, `Combat Instance ID` và `Battle ID`. Truy vấn Quests và hai trang kết quả của view Quest QA trả 62 dòng và 0 dòng `Reward Ready`. Đọc cấu hình xác nhận `V6 Claim Eligible` có biểu thức `false` và ba công thức Planner, Goal, Mission vẫn dùng fallback. Phiên này chỉ đọc Notion. Chưa deploy, push, thay lịch Hermes, xóa dữ liệu hoặc ghi tài nguyên.

## Còn cần cấu hình và nghiệm thu trong Notion

1. Dùng QA Hero và fixture riêng để kiểm tra `V6 Planner Done`, `V6 Goal Done`, `V6 Mission Done` trong Formula editor. Connector đọc được view nhưng trả `formulaResult://…` cho giá trị formula. Chưa chạy nút Claim trong Notion hoặc chụp chênh lệch tài nguyên QA.
2. Đối chiếu ledger theo Hero và khóa nghiệp vụ, gồm log cũ và `Error`. Kiểm tra bấm lặp, đồng thời, Task/Habit cùng nguồn, Quest/Mission cùng trận, lỗi giữa chừng và qua nửa đêm Việt Nam. Giữ `V6 Claim Eligible` khóa cứng đến khi kiểm tra được cả nút Claim cũ và cách chống ghi trùng xuyên nguồn.
3. Chốt người duyệt bằng chứng và quy trình ghi `Evidence Ref`, `Current Amount`, `Evidence Verified At`, `Objective Verified` từ nguồn đã kiểm tra. Adapter HTTP hiện dùng fixture QA và lưu file metadata riêng trên localhost. Cần quyền phù hợp để nối staging vào quy trình xác nhận thực.
4. Cần cấu hình AnkiConnect trên máy chạy Anki và danh sách deck được phép. Với KAREN, cần chạy một phiên Hermes riêng để nghiệm thu hướng dẫn và draft. Pizza tiếp tục bất hoạt đến khi được duyệt.

[Quest QA trên Notion](https://app.notion.com/p/4f91990085d3423b8ae3b0a252d55fed?v=449d787636c681abb23b000cd91a72f7) · [Habit & Streak QA](https://app.notion.com/p/272d787636c681a29bf8e4d5e588e173?v=449d787636c6815e8270000c60f0eb38)

## Kiểm thử

- Python trong ZIP đạt **27/27** với `python -X utf8 output/v6-handover/hero_v6_offline_test.py`.
- JavaScript trong `tests/` đạt **383/383**. Study Kit đạt **13/13** và `node tools/test_gambit_integration.mjs` đạt cả hai phần. Chạy `node --test @((Get-ChildItem tests -Recurse -File -Filter '*.test.mjs').FullName)` trong PowerShell. [Log offline](../../output/v6-offline-all.log).
- Chrome local duyệt đủ 52 mục, kiểm trạng thái trước Combat, Pizza tắt, tạo mã ảnh local, Focus, pause, reduced motion và chiều rộng 390 px. [Phòng học desktop](../../output/city-v6-study-room-scene.png) · [Phòng học mobile](../../output/city-v6-study-room-mobile.png) · [Lab](../../output/city-v6-laboratory-scene.png) · [Pizza](../../output/city-v6-pizza-scene.png) · [Web Swing](../../output/city-v6-swing-scene.png).
- HTTP staging với fixture riêng kiểm method, token, loại nội dung, giới hạn 4 KB, metadata chờ duyệt, retry đồng thời trả cùng ID và xung đột trả 409.

## File sửa trong đợt V6

- Mapping `data/life-scenes-v6.json`.
- Scene Engine và read-side `js/game/life/LifeCatalogV6.mjs`, `LifeSceneStateV6.mjs`, `LifeEvidenceV6.mjs`, `LifeReceiptReaderV6.mjs`, `LifeActivitySource.mjs`, `CityActivityScene.mjs`, `WebSwingScene.mjs`, `js/ui/SpiderLifeScene.mjs`.
- Notion `js/integrations/notion/NotionGameData.js`, `NotionRecords.mjs`, `NotionHabitHistory.mjs`, `life-reset/js/spider-personal-store.mjs`.
- Staging `server/life-evidence-v6.mjs`, `server/life-quest-draft-v6.mjs`, `tools/life-anki-summary.mjs`, `tools/serve-life-v6-staging.mjs`, `ops/HERMES_V6_STAGING.md`.
- Kiểm thử và báo cáo `tests/life-v6.test.mjs`, `output/check-city-activities-v6.mjs`, `docs/hero-vision-v6/README.md`.
