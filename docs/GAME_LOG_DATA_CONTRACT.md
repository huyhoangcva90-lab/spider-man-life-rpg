# Game Log — hợp đồng dữ liệu

Đối chiếu live 2026-12-22: 33 dòng, 70 property gốc; thêm 2 property hiển thị để phân loại và sắp xếp, không thêm log hoặc đổi gameplay. Đã đọc schema của 23 DB liên quan. Đây là kiểm tra hợp đồng Game Log, không khẳng định mọi công thức gameplay trong 23 DB đều đã chạy thực tế.

## Luồng duy nhất của writer V4

Action → durable plan → một receipt Processing → ghi giá trị tuyệt đối → readback → Applied. Cùng UUID trả receipt cũ; Quest claim còn có khóa semantic theo Quest. Error giữ khóa để đối chiếu, không rollback mù. Mỗi skill có thể tạo một receipt bao gồm nhiều hit/counter/effectEvents; từng enemy/effect instance vẫn độc lập trong state, không nhân bản dòng log chỉ để hiển thị animation.

Không xóa/đổi Source Event Key, Action ID, V4 Mode hay receipt claim để giảm số dòng. Không tự đánh dấu QA cho các lần kiểm thử live đã có thay đổi trạng thái. Các lệnh native Notion dùng Type/Event Key và Draft; V4 dùng Event Key=Other và Processing để tránh kích hoạt resolver cũ lần hai. Log Kind chỉ phục vụ đọc.

## Phân bố đã xác minh

13 Combat; 1 Quest Progress; 1 Quest Completed; 5 Battle Setup; 5 Battle Started; 1 Wave Started; 2 Energy Exchange; 1 Battle Closed; 4 Legacy. Không trùng Source Event Key. Gameplay view có 15 receipt; system/legacy có 18. Bốn dòng Legacy thiếu nguồn được giữ nguyên, không coi là đã hoàn thành.

## Từng property

### Nhận diện

| Property | Kiểu | Vai trò / nguồn sự thật |
|---|---|---|
| Event | title | Tên hành động; không phải bằng chứng thành công. |
| Log Kind | formula | Phân loại hiển thị từ Source Event Key/V4 Payload. Không điều phối automation. |
| Recorded At | created_time | Thời điểm Notion tạo biên nhận, tự có cả cho lịch sử cũ. Dùng sắp xếp view. |
| Resolution Status | select | Draft → Processing → Applied; Rejected là không áp dụng; Error cần đối chiếu, có thể đã ghi một phần. |
| V4 Mode | select | QA/Live là phạm vi xử lý. Không đổi Live thành QA để dọn view: Quest Reward State dùng trường này. |

### Kết quả đã ghi

| Property | Kiểu | Vai trò / nguồn sự thật |
|---|---|---|
| Noti | formula | Tóm tắt Result; chỉ Applied mới hiện các delta có dấu đã ghi. Không lấy HP/tiền hiện tại làm kết quả quá khứ. |
| Result | formula | Trạng thái xử lý + Log Kind. Legacy chưa xác minh không được hiện thành hoàn thành Quest. |
| Outcome | select | Kết quả hit đầu tiên hoặc Applied. AoE và phản công đầy đủ nằm trong Combat Result, không ép vào một ô. |
| Date | date | Ngày nghiệp vụ do nguồn khai báo; log cũ có thể để trống. Không thay thế bằng ngày sửa log. |

### Nguồn nhiệm vụ và tiến trình

| Property | Kiểu | Vai trò / nguồn sự thật |
|---|---|---|
| Hero | relation | Hero thực sự bị tác động; V4 cố định đúng owner. Không nối nhiều Hero tùy ý. DB: Hero Profile. |
| Quest | relation | Quest instance của receipt; claim phải đúng Quest/Hero. Game Logs trên Quest giữ lịch sử claim. DB: Quests. |
| Mission | relation | Mission nghiệp vụ nếu nguồn có ghi. V4 cũ có thể chỉ giữ missionId trong V4 After; không bịa relation. DB: Missions. |
| V4 Habit | relation | Habit nguồn của sự kiện; ngày thực hiện được xác minh qua Daily, không từ tên log. DB: Habits. |
| V4 Task | relation | Task nguồn của sự kiện, không tạo task mới từ log. DB: Master Calendar. |
| V4 Goal | relation | Goal nguồn; log ghi sự kiện tiến trình, không sở hữu định nghĩa Goal. DB: Goal. |
| Collectible Reward | relation | Collectible thưởng Quest, khác Reward Item của shop. DB: 🎒 Kỷ Vật & Vật Phẩm Người Nhện (Spidey Collectibles). |
| Achievement | relation | Achievement nguồn được nhận; phải có resolver xác minh điều kiện. DB: Spider Achievements. |
| Medal | relation | Medal definition; relation không tự cấp quyền sở hữu. DB: Badges & Medals. |
| Rank | relation | Tier/rank definition của sự kiện thăng hạng. DB: Hero Tier. |
| Attribute | relation | Attribute được thay đổi; không trộn Attribute Δ với EXP/AP. DB: Hero Attributes. |
| Skill Node | relation | Node skill tree được học/mở, khác Combat Skill thực thi trong trận. DB: Spider Skill Tree. |
| Reward Item | relation | Định nghĩa hàng hóa/phần thưởng trong shop; không phải instance sở hữu. DB: Rewards & Item Shop. |
| Inventory Item | relation | Instance inventory người chơi; thay đổi số lượng có Item Quantity Δ. DB: Hero Inventory. |
| Spider Form | relation | Form/suit definition liên quan sự kiện; không tự đổi loadout. DB: Spider-Verse. |
| Hero Team | relation | Đội nguồn của sự kiện; không lấy đội đang trang bị làm snapshot cũ. DB: Hero Teams. |
| Marvel Support Used | relation | Support character nguồn; không phải enemy bị đánh. DB: Marvel Characters. |
| 🤖 NPC E.V | relation | NPC nguồn giao/giải thích sự kiện, không thay thế Hero owner. DB: NPC Directory. |
| Arena Map V4 | relation | Map definition gắn với sự kiện nếu có bằng chứng nguồn. DB: 🗺️ Arena Maps. |

### Snapshot chiến đấu

| Property | Kiểu | Vai trò / nguồn sự thật |
|---|---|---|
| Combat Skill | relation | Skill template người chơi dùng; giá/cooldown được snapshot trong instance/kế hoạch. DB: Combat Skills. |
| Boss Skill | relation | Skill template phản công đầu tiên; tất cả phản công nằm trong Combat Result. DB: Combat Skills. |
| 👹 Bosses & Minion | relation | Template các mục tiêu; HP/effects từng instance ở Hero.V4 Battle State và snapshot, không sửa template khi đánh. DB: Bosses & Minion. |
| Gadget | relation | Gadget definition của sự kiện native; không suy ra đã tiêu hao chỉ từ relation. DB: Spider Gadgets. |
| Battle ID | rich_text | ID instance trận, ổn định xuyên suốt các lượt. Không dùng công thức now() để tạo lại. |
| Turn | number | Snapshot lượt trước thao tác. Không tăng lượt chỉ vì có log. |
| Wave | number | Snapshot wave nghiệp vụ; không phải Combat Turn. |
| Direct Damage | number | Tổng sát thương trực tiếp ghi trên hit; không cộng lẫn DOT hay suy ra chỉ từ HP Δ. |
| Boss Direct Damage | number | Tổng sát thương phản công trực tiếp; tên lịch sử, có thể từ minion. |
| Effect Tick Damage | number | Tổng sát thương tick do engine báo, độc lập direct damage. |
| Hit Chance % | number | Xác suất hit tại sự kiện nếu resolver có ghi. Trống không có nghĩa 0%. |
| Crit Chance % | number | Xác suất crit tại sự kiện nếu resolver có ghi. Trống không có nghĩa 0%. |
| Team Damage Bonus % | number | Bonus đội tại sự kiện nếu có snapshot; không đọc bonus đội hiện tại thay cho lịch sử. |
| Effect | relation | Index effect liên quan sự kiện; không phải state hiện tại hay bằng chứng hiệu ứng còn tồn tại. DB: Combat Effects. |
| Effect Snapshot · Preview | formula | Chỉ dẫn tới effectEvents đã lưu trong Combat Result; không phải danh sách effect đang tồn tại. |

### Thay đổi tài nguyên có dấu

| Property | Kiểu | Vai trò / nguồn sự thật |
|---|---|---|
| HP Δ | number | Delta có dấu của HP: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Enemy HP Δ | number | Tổng thay đổi HP các enemy instance trong hành động. Không phải Current HP của template và không luôn bằng −Direct Damage (còn DOT/heal/barrier). |
| Battle Point Δ | number | BP thực sự thay đổi theo chi phí đã áp dụng. Không dùng Energy Δ hoặc Daily Energy Δ thay thế. |
| Energy Δ | number | EN thực sự thay đổi, khác Battle Point Δ. Web không tự suy diễn tỷ lệ đổi EN/BP từ log. |
| Daily Energy Δ | number | Delta của hệ thống daily energy cũ nếu resolver nguồn có ghi; V4 combat hiện không dùng làm BP. |
| Focus Δ | number | Delta có dấu của Focus: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Barrier Δ | number | Delta có dấu của Barrier: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Break Δ | number | Delta có dấu của Break: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Aura Δ | number | Delta có dấu của Aura: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| EXP Δ | number | Delta có dấu của EXP: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Gold Δ | number | Delta có dấu của Gold: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Gem Δ | number | Delta có dấu của Gem: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Hero Token Δ | number | Delta có dấu của Hero Token: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Spider Token Δ | number | Delta có dấu của Spider Token: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Tech Parts Δ | number | Delta có dấu của Tech Parts: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| AP Δ | number | Delta điểm tiến trình AP; không phải BP hay số lượt. |
| Attribute Δ | number | Delta có dấu của Attribute: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |
| Item Quantity Δ | number | Delta có dấu của Item Quantity: after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0. |

### Điều phối và chống ghi trùng

| Property | Kiểu | Vai trò / nguồn sự thật |
|---|---|---|
| Type | select | Nhóm điều phối của resolver Notion cũ. V4 không tự gán lại để tránh xử lý hai lần. |
| Event Key | select | Hành động điều phối native Notion. V4 giữ Other; không đổi thành Skill Used/Draft cho biên nhận đã xử lý. |
| Source Event Key | rich_text | Khóa nghiệp vụ chống trùng: combat-v4:<UUID>, quest:<Quest ID>:claim, quest-progress:<UUID>. Không tái tạo hoặc xóa. |
| Action ID | rich_text | UUID thao tác trên web. Retry cùng ý định dùng lại UUID; semantic Quest claim được bảo vệ thêm bằng Source Event Key. |
| V4 Request Check | formula | Công thức chẩn đoán tính đầy đủ của yêu cầu và trạng thái xử lý; không tự thực thi. |
| V4 Error | rich_text | Lỗi hoặc xung đột cần đối chiếu. Không bấm tạo lệnh mới để né khóa. |

### Dữ liệu kỹ thuật bất biến

| Property | Kiểu | Vai trò / nguồn sự thật |
|---|---|---|
| V4 Payload | rich_text | Ý định chuẩn hóa JSON của lệnh, bất biến; không phải nơi ghi trạng thái hiện tại. |
| V4 Before | rich_text | Snapshot trước thao tác, gồm trạng thái/điều kiện dùng để phát hiện ghi đồng thời. |
| V4 After | rich_text | Snapshot kết quả của kế hoạch. Chỉ Applied xác nhận hoàn tất ghi; Error không tự chứng minh đã commit toàn bộ. |
| Combat Input | rich_text | Snapshot của pipeline Notion cũ. V4 hiện dùng V4 Payload + V4 Before; không sao chép dữ liệu dư vào đây. |
| Combat Result | rich_text | Kết quả bất biến của V4: hit/counter/RNG/tick/effectEvents. Không đọc lại effect hiện tại để sửa lịch sử. |

## Kiểm tra và giới hạn

`tools/audit_game_logs.mjs` chụp schema/dòng và đọc schema liên quan, chỉ đọc. `tools/verify_game_log_schema.mjs` đối chiếu 33 dòng sau thay đổi: tất cả property không phải formula giữ nguyên; khóa, payload, status, relation và delta không đổi. So sánh Log Kind đã tính thật trong Notion với intent từng dòng. Snapshot riêng tư ở `.private-backups`, không commit. Không thử đánh trận hoặc cộng thưởng trong đợt này.

Danh mục từng property của 23 DB liên quan nằm ở [schema inventory](./GAME_LOG_SCHEMA_INVENTORY.md). Property ngoài hợp đồng log chỉ được ghi nhận schema/dependency, không tự đổi công thức cân bằng hoặc trạng thái người chơi.
