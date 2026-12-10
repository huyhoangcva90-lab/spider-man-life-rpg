# Nguồn tham khảo cho SPIDEY LIFE

Đối chiếu ngày 2026-12-09. Dự án chính là `D:/Projects/Spider`: ứng dụng Habit, Quest, Hero và Battle. `D:/Projects/Spider Assets` chứa sprite, ảnh, script xử lý và một bản thử combat riêng; không phải nơi phát triển giao diện chính.

## Repo và phần nên học

| Nguồn | Đã xem | Áp dụng cho SPIDEY LIFE |
| --- | --- | --- |
| [Habitica](https://github.com/HabitRPG/habitica) | [scoreTask.js](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js): tách xử lý task, tính XP/Gold, giới hạn giá trị và cập nhật quest | Giữ Quest/Habit là đầu vào progression; kiểm tra giá trị số trước khi thưởng. Không lấy hệ số balance của game khác làm luật chính thức. |
| [boardgame.io](https://github.com/boardgameio/boardgame.io) | [Concepts](https://github.com/boardgameio/boardgame.io/blob/main/docs/documentation/concepts.md): state có thể serialize, move không phụ thuộc state bên ngoài, phân biệt phase/turn/stage | Giữ combat domain tách DOM/Notion. Mỗi lệnh dùng state rõ ràng, log theo từng mục tiêu; trạng thái màn hình lấy từ kết quả đã xác nhận. |
| [Phaser](https://github.com/phaserjs/phaser) | README và phạm vi framework Canvas/WebGL 2D; chưa đánh giá implementation cụ thể | Tham khảo cho sprite, animation và preload khi Battle cần mở rộng. Chưa có lý do đổi toàn bộ ứng dụng vanilla JS sang Phaser. |

Các nguồn trên là tài liệu tham khảo thiết kế, không phải dependency mới. Đợt này không chép mã nguồn hay asset bên ngoài. Nếu tái sử dụng mã/ảnh sau này, kiểm tra LICENSE của đúng tệp và revision trước khi đưa vào repo.

## Skill dùng theo công việc

- `game-life-rpg` ở Spider Assets: quy tắc gameplay, template/instance, effect theo mục tiêu và phân biệt dữ liệu thử với dữ liệu thật. Đã áp dụng trong đợt rà soát này.
- `.agents/skills/web-game-design/SKILL.md`: dùng khi tinh chỉnh hitstop, sprite và comic VFX của Arena; cần tôn trọng reduce-motion.
- `.agents/skills/pixel-art-pipeline/SKILL.md`: dùng khi thực sự cần bổ sung hoặc sửa sprite. Không tạo thêm kho nhân vật khi chưa cần cho màn chơi.
- `frontend-design`, `no-slop-ui`: dùng khi sửa màn chính, theo brand guide và ownership hiện có.
- `webapp-testing`: dùng khi kiểm tra luồng giao diện bằng trình duyệt. Kiểm tra logic progression hiện dùng Node test trực tiếp.
- `notion-assistant` hoặc skill sync Notion của repo: dùng khi sửa mapping/đồng bộ; xác minh schema thật trước khi ghi.

Các skill cần thiết đã có sẵn. Không cần cài một bộ skill GitHub tổng hợp để làm đợt cải tiến này.

## Đã áp dụng

`RewardEngine.gainXp` kiểm tra XP, ngưỡng lên cấp và bộ đếm trước khi xử lý; tính trên bản tạm rồi mới cập nhật progression. Trước đây `xpToNext = 0` làm vòng lặp lên cấp không kết thúc. Giá trị không hữu hạn hoặc vượt phạm vi số cũng được từ chối. Giữ nguyên công thức lên cấp 1.28, XP lẻ và hỗ trợ save cũ chưa có `totalXp`.

Kiểm tra hồi quy nằm ở `tests/reward-progression.test.mjs`. Phần này bảo vệ logic cấp XP; chưa phải bộ xác thực toàn bộ save import hay transaction hoàn tất quest.

## Ưu tiên tiếp theo

1. Làm chắc luồng Habit/Quest → xác nhận lưu → progression; kiểm tra gửi lại và tải lại không thưởng trùng, theo `FEATURE_OWNERSHIP.md`.
2. Hoàn thiện combat log theo từng enemy instance và effect; kiểm tra hai địch cùng template độc lập. Chỉ mở rộng ở Arena chính; giữ Battle Lab là thử nghiệm.
3. Kiểm tra mobile và reduce-motion trước khi bổ sung hitstop/VFX; chỉ dùng sprite cần cho encounter đang chơi.
4. Chỉ triển khai skill tree/economy mới sau khi chốt luật trong master brief và có encounter kiểm chứng.
