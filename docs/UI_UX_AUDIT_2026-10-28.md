# Spider Life / Hero Vision — UI/UX audit tổng thể

**Ngày:** 28/10/2026 · **Phạm vi:** đánh giá chỉ đọc website production và mã nguồn, chưa sửa UI hay dữ liệu.

## 1. Phạm vi và bằng chứng

Đã mở trực tiếp `https://spider.huykl.id.vn/` ở desktop và viewport mobile 390 × 844; quan sát Battle, Hero Profile/Suits/Skills, Quest, Habits, Spider Field, City Map. Ảnh gốc nằm trong [`output/playwright/ui-audit-2026-10-28/`](../output/playwright/ui-audit-2026-10-28/). Chưa đăng nhập Notion, chưa bấm đồng bộ, trang bị, kết thúc quest hay thực hiện hành động chiến đấu có thể đổi tiến độ. Những màn chỉ có đường dẫn/mã nguồn nhưng chưa quan sát trực tiếp được đánh dấu **cần kiểm chứng**, không kết luận lỗi.

Kiến trúc: HTML/CSS/JavaScript module thuần, không có `package.json` ở root; `index.html` nạp nhiều stylesheet theo lớp và nhúng Battle Lab bằng iframe. Hero/Quest/Habit/Field đọc nhiều nguồn và app con, trong đó Notion là nguồn thật theo [README](../README.md) và [phân vai tính năng](FEATURE_OWNERSHIP.md). Các CSS có token nền ở [`css/tokens.css`](../css/tokens.css), nhưng màu/kích thước vẫn được ghi trực tiếp trong nhiều module. Trạng thái Git đã có thay đổi của người dùng từ trước; cuộc audit không đụng vào chúng.

### Nhận định chính

1. **P0 — Trang mặc định không thể hiện “life management”.** Root mở thẳng Battle Lab thử nghiệm. Ở desktop 1280 × 720, sân đấu chiếm gần toàn vùng nội dung và hành động nằm dưới vùng cuộn. Người dùng muốn xem việc cần làm phải chuyển màn ngay. Bằng chứng: [ảnh Battle desktop](../output/playwright/ui-audit-2026-10-28/battle-desktop.jpg), `index.html:115`.
2. **P0 — Ba tầng giao diện cạnh tranh.** Khung pixel cố định, Hero/Battle, và app Life Reset/Field nhúng có hệ chữ, kích cỡ, thanh điều hướng và cuộn riêng. Điều này làm khó đọc trên mobile, đặc biệt trong Battle. Bằng chứng: [Battle mobile](../output/playwright/ui-audit-2026-10-28/battle-mobile.jpg), [Quest desktop](../output/playwright/ui-audit-2026-10-28/quests-desktop.jpg), [Field mobile](../output/playwright/ui-audit-2026-10-28/field-mobile.jpg).
3. **P0 — Hero chưa kể được câu chuyện phát triển ngoài đời.** Profile hiện chỉ cho Level, EXP, HP, Energy; chưa có lớp STR/AGI/VIT/INT/CHA/DIS. Sprite có nhưng nhỏ so với khối số liệu. `NotionGamePresenter.js:259` xác nhận cấu trúc hiện tại. [Hero desktop](../output/playwright/ui-audit-2026-10-28/hero-desktop.jpg).
4. **P1 — Chỗ chọn chiêu và chỗ đấu chưa thống nhất ngôn ngữ.** Hero Skills cho biết “8 chiêu · 4 ô Notion”, Battle Lab thử hiển thị 15 động tác gốc và “Notion: chưa nối”. Đây là hai lớp dữ liệu khác nhau, nhưng UI hiện không giải thích rõ. Không thay logic hay ép dữ liệu thành mô hình 4 Active + 2 Gadget + 1 Ultimate + 2 Perk trước khi chốt ánh xạ Notion. Bằng chứng: màn Skills đã quan sát, `HeroLoadout.js:50`, `battle-lab/battle.js:15`.
5. **P1 — Mobile cần chỉnh theo tác vụ, không thu nhỏ desktop.** Battle có cuộn trong cuộn và chữ pixel 8–10 px; Hero tab cuối nằm ngoài khung nhìn; Field category chip cũng bị cắt. [Battle mobile](../output/playwright/ui-audit-2026-10-28/battle-mobile.jpg), [Hero mobile](../output/playwright/ui-audit-2026-10-28/hero-mobile.jpg), [Field mobile](../output/playwright/ui-audit-2026-10-28/field-mobile.jpg). `css/tokens.css:97` đặt body 14 px; nhiều luật mobile dùng chữ 8–11 px trong `css/mobile-game-ui.css`.

### Điểm mạnh nên giữ

- Nhận diện pixel Spider và khung máy chơi game có cá tính; sprite và art suit mang tính sưu tập.
- URL phản ánh `game` và `tab`, có skip link, nhãn cho nhiều nút và focus-visible ở một số vùng.
- Hero có trạng thái “xem trước/chưa đổi build”, phân biệt thao tác xem với ghi Notion.
- Quest cho biết bản lưu cục bộ/chưa xác nhận đồng bộ; trạng thái trống nêu hành động tiếp theo.
- City Map hiện bản đồ thật, bộ lọc và trạng thái GPS. Con số 0 là dữ liệu quan sát, không phải bằng chứng lỗi.

## 2. Đánh giá từng khu vực

Mức khó: **S** chỉnh lớp hiển thị, **M** tái cấu trúc component/điều hướng, **L** phối hợp nhiều app/nguồn dữ liệu. “Cần kiểm chứng” là chưa có đủ bằng chứng trực tiếp.

| Khu vực | Quan sát và điểm giữ | Vấn đề / đề xuất bố cục | Desktop / mobile | Ưu tiên · khó |
|---|---|---|---|---|
| Home | Hiện chính là Battle Lab; giữ sprite và khung nhận diện. | Tạo Home thật: việc cần làm kế tiếp, Habit hôm nay, Focus, tiến độ Hero; Battle là lối vào rõ ràng. | Desktop 2 vùng nội dung + hero; mobile 1 cột, một CTA chính. | P0 · M |
| Hero / Character | Profile, Suit, Skill, Map, Badge đã có; giữ kho suit, preview và trạng thái Notion. | Sprite/portrait lớn hơn; chia **Profile, Attributes, Suits, Skill Tree, Loadout**. Tách chỉ số đời thực khỏi HP/Energy. | Desktop nhân vật 40%, chi tiết 60%; mobile portrait đầu trang, tab có chỉ dấu cuộn. | P0 · M |
| Battle / Battle Lab | Sân đấu, chọn mục tiêu, HP/Energy, thứ tự lượt và 15 động tác thử đã quan sát; logic đối thủ hành động sau người chơi nằm trong `battle.js:22–26`. | Đưa 4 kỹ năng chính ra vùng hành động, 2 Gadget + Ultimate thành nhóm thứ cấp; thư viện 15 clip ở panel riêng. Đưa status/break/phase vào HUD khi nguồn dữ liệu có. Làm rõ Lab thử và trận chính. | Desktop sân đấu trên, lệnh dưới; mobile sân đấu ngắn, bottom action sheet, một vùng cuộn. | P0 · L |
| Skill Tree | Hero hiện có tab Skills dạng danh sách/build; chưa thấy cây nút trong giao diện production đã xem. | Không tự sáng tạo node/điểm kỹ năng. Thiết kế cây theo dữ liệu được xác nhận; nếu chưa có dữ liệu, dùng danh sách progression trung thực. | Desktop cây + panel chi tiết; mobile danh sách tuyến tính theo nhánh. | P1 · L |
| Loadout | “Build đang dùng” và 4 Skill Slot Notion đã thấy. | Tách Loadout khỏi Profile; hiển thị slot theo vai trò, so sánh preview với đang dùng, giải thích nguồn và khả năng lưu. | Desktop slot + preview; mobile slot dạng danh sách. | P1 · M |
| Mission / Quest | Tab Quest có tìm kiếm, Today/Overdue/To-do/Done và trạng thái đồng bộ; hiện 0 dữ liệu trong phiên xem. | Main/Side/Daily là nhóm ý nghĩa của nhiệm vụ, kèm mục tiêu, hạn, phần thưởng có thật; không lẫn Focus với mission chiến đấu. | Desktop danh sách + chi tiết; mobile bộ lọc dạng segmented control cuộn có affordance. | P1 · M |
| Focus | Chỉ thấy “Ambient Focus · Pomodoro” là app trong Field; chưa mở công cụ. | Giữ Focus là công cụ làm việc đời thực: timer, phiên, dừng/tiếp tục và hoàn tất; liên kết quest tùy chọn. | Mobile ưu tiên timer và điều khiển; desktop thêm lịch sử. | P1 · S/M, cần kiểm chứng |
| Habits | Có màn Life Reset theo ngày, lịch tuần, tìm kiếm và trạng thái kết nối Notion; giữ lịch sử/66 ngày. | Giảm lớp khung nhúng và menu lặp; hành động check hôm nay nổi bật. Không kết luận danh sách 0 là lỗi khi chưa kết nối. | Mobile một cuộn, nút check lớn; desktop lịch + danh sách. | P1 · M |
| Inventory | README có inventory, nhưng không thấy mục trực tiếp ở nav production đã xem. | Kiểm kê dữ liệu và vị trí hiện hữu rồi đặt trong Hero hoặc Rewards; không thêm kho mới. | Desktop grid + detail; mobile list/grid 2 cột. | P2 · M, cần kiểm chứng |
| Map / City Activities | MapLibre/CARTO hiện bản đồ, radar, bộ lọc, tìm kiếm; 0 địa điểm, GPS chưa bật. | Ưu tiên công việc theo khu vực, danh sách thay thế, giải thích quyền GPS; radar thu nhỏ khi tìm kiếm. | Desktop bản đồ + side panel; mobile map + bottom sheet. | P1 · M |
| Rewards | Có RewardEngine trong mã; màn phần thưởng riêng chưa quan sát. | Gắn phần thưởng với quest/habit hoàn tất và lịch sử nguồn, tránh “lootbox”. | Mobile timeline ngắn; desktop collection. | P2 · M, cần kiểm chứng |
| Spider Apps | Field có 14 app, tìm kiếm và nhóm; giữ bản sắc riêng của Finance/Journal/Time. | Chuyển từ lưới app dày sang Spider Phone: app hay dùng ở đầu, nhóm rõ, tên dễ đọc. Không game hóa form dữ liệu tài chính. | Desktop launcher gọn; mobile grid 2 cột, category không bị cắt. | P1 · M |
| KAREN | Chỉ thấy link Telegram ở footer/Field; chưa mở bot. | Xác định vai trò: trợ giúp bối cảnh và giải thích trạng thái. Giữ link ngoài rõ ràng, không giả định có chat nhúng. | Mobile bỏ ticker liên tục; dùng nút trợ giúp có nhãn. | P2 · S, cần kiểm chứng |

## 3. Nghiên cứu tham khảo và ba hướng nghệ thuật

| Màn | Học từ game | Ứng dụng cho Spider Life |
|---|---|---|
| Hero, Suits, Skill Tree | [Marvel’s Spider-Man 2 — giao diện, suit, skill](https://interfaceingame.com/games/marvels-spider-man-2/), [Honkai: Star Rail — character](https://interfaceingame.com/games/honkai-star-rail/) | Nhân vật là trọng tâm, điều hướng chức năng rõ, panel chi tiết chỉ xuất hiện theo lựa chọn. |
| Battle | [Honkai: Star Rail — HUD/skills](https://interfaceingame.com/games/honkai-star-rail/), [Marvel’s Spider-Man 2 — Boss HUD](https://interfaceingame.com/games/marvels-spider-man-2/) | Bố trí mục tiêu, lượt, trạng thái và tác vụ theo thứ tự ra quyết định. Lấy nguyên tắc lựa chọn hành động của Pokémon, không sao chép đồ họa. |
| Quest, City | [Marvel’s Spider-Man — Quest/Activities/Map](https://interfaceingame.com/games/marvels-spider-man) | Mỗi nhiệm vụ gắn mục đích và vị trí; danh sách thay thế bản đồ khi cần. |
| Spider Apps | [Animal Crossing: New Horizons — Nookphone](https://interfaceingame.com/games/animal-crossing-new-horizons/) | Launcher thân thiện và biểu tượng dễ nhận, nhưng nội dung công cụ vẫn ưu tiên đọc/ghi nhanh. |

**A — Hero Tech / đề xuất chính.** Nền than `#10131C`, đỏ Spider `#E62429` cho hành động chính, xanh sâu `#123C78` cho phân vùng, cyan cho thông tin kỹ thuật, trắng ấm cho chữ. Hình nhân vật lớn và bề mặt phẳng; nét truyện tranh ở viền cắt/transition. Tham khảo [Spider-Man 2 Suits/Skill Tree](https://interfaceingame.com/games/marvels-spider-man-2/). Phù hợp cả game và công cụ, chuyển từ pixel hiện tại bằng các bước nhỏ.

**B — Spider-Verse Editorial.** Mảng màu đỏ/trắng/đen, typography biểu cảm và khung tranh lệch nhịp; dùng mạnh ở Home, kết quả mission và phần thưởng, nhẹ ở form. Tham khảo ngôn ngữ menu và collection trong [Spider-Man 2](https://interfaceingame.com/games/marvels-spider-man-2/). Rủi ro: dễ mỏi mắt nếu áp lên Finance/Journal.

**C — Neighborhood Field Notes.** Giao diện điện thoại trong thế giới Spider: giấy sáng, navy và đỏ tiết chế, module dạng app, thiên về lịch, nhật ký và bản đồ. Tham khảo [Nookphone](https://interfaceingame.com/games/animal-crossing-new-horizons/). Dễ dùng hằng ngày nhưng thiếu lực ở Combat, nên là biến thể cho Spider Apps thay vì toàn sản phẩm.

Quyết định đề xuất: **A làm hệ thống chung, B dành cho khoảnh khắc game, C dành cho ứng dụng đời thực**. Cả ba là concept tham khảo; không sao chép hình ảnh/game asset.

## 4. Sitemap và user flow

```text
Home / Today
├─ Việc kế tiếp → Quest → chi tiết → hoàn tất → phản hồi Hero
├─ Habit hôm nay → check-in → tiến độ ngày/66 ngày
├─ Focus → phiên tập trung → quay lại việc
├─ Hero → Profile | Attributes | Suits | Skill Tree | Loadout
├─ Battle → Encounter | Battle Lab (thử động tác)
├─ City → Map | danh sách hoạt động
└─ Spider Phone → Time | Finance | Journal | Health/Gym | công cụ khác
    └─ KAREN / trợ giúp
```

Nav desktop: Home, Quest, Hero, Battle, City, Apps; Habit/Focus là CTA ngữ cảnh trên Home. Nav mobile tối đa 5 mục: Home, Quest, Hero, Battle, Apps; City nằm trong Home/Quest hoặc Apps và có lối tắt theo ngữ cảnh. Điều này cần kiểm tra tần suất sử dụng trước khi chốt. Mỗi nơi chỉ có một màn chủ quản dữ liệu như [FEATURE_OWNERSHIP](FEATURE_OWNERSHIP.md); các lối vào còn lại là deep link.

## 5. Concept bố cục ba màn ưu tiên

| Màn | Phương án 1 | Phương án 2 | Phương án 3 | Chọn |
|---|---|---|---|---|
| Home | “Mission Brief”: việc kế tiếp, Habit, Hero nhỏ, Battle CTA | Bản đồ thành phố làm nền | Ticker nhiệm vụ kiểu truyện tranh | **1** vì tối ưu thao tác hằng ngày; 2 dùng khi người dùng vào City, 3 cho sự kiện. |
| Hero | Full-body hero trái, thông số/slot phải | Portrait trên + panel dọc | Suit gallery làm màn gốc | **1 desktop, 2 mobile**; 3 chỉ cho tab Suits. |
| Battle | Sân đấu trên, 4 skill dưới, gadget/ultimate trong nhóm riêng | Menu Pokémon 2×2 chiếm góc sân đấu | Action wheel | **1 desktop, 2 mobile**; wheel không hợp chạm/keyboard. |

Combat HUD nên có: HP/energy Hero; HP/giáp/status từng địch; tên mục tiêu; thứ tự lượt; hiệu ứng với stack và thời lượng nếu engine cung cấp; break và boss phase khi encounter có dữ liệu. Địch phản công theo logic hiện có sau hành động của người chơi. Chỉ chuẩn hóa cách hiển thị; không tự thêm cơ chế.

## 6. Design System đề xuất

| Nhóm | Quy tắc |
|---|---|
| Màu | `canvas #10131C`, `surface #17202F`, `surface-raised #202C3C`, `border #3D5264`, `text #F4F6F7`, `muted #B8C7D1`, `action #E62429`, `action-hover #FF5155`, `blue #123C78`, `info #69CDE2`, `success #79BE89`, `warning #F2C06B`. Dùng token ngữ nghĩa; đo contrast từng cặp trước khi áp dụng. |
| Chữ | Heading: font display có bản sắc nhưng hỗ trợ tiếng Việt; body: Be Vietnam Pro 16 px, dòng 1.5; pixel font chỉ cho kicker, nhãn ngắn, số HUD. Thang 12/14/16/20/28/40; không dùng pixel 8–10 px cho nội dung cần đọc. |
| Grid | Base spacing 4/8 px; khoảng 8/12/16/24/32; desktop max-width 1440, gutters 24–40; mobile 16 px. Kiểm 390, 768, 1024, 1440 px. |
| Components | Button primary/secondary/quiet/danger; card chỉ khi nhóm thông tin; tab có nhãn rõ và trạng thái selected; dialog có focus trap, Escape; HUD riêng cho chiến đấu; tooltip có phương án chạm; input có label/feedback. |
| Icon | Giữ SVG sprite hiện có ở nơi nhận diện; bổ sung cùng một bộ SVG nét 2 px cho công cụ, không dùng emoji làm icon cấu trúc. |
| Motion | 150–250 ms cho chuyển trạng thái, 250–400 ms cho panel; chỉ animate opacity/transform; hit VFX phục vụ phản hồi chiến đấu; tôn trọng `prefers-reduced-motion`. |
| States | Loading skeleton có kích thước cố định; empty cho biết bước tiếp; lỗi ghi rõ nguồn và cách thử lại; success gắn với xác nhận thật từ Notion, không tự khẳng định khi chỉ có cache. |
| Access/perf | Focus-visible, keyboard, hit area ≥44 px, body mobile ≥16 px, tương phản WCAG AA, không phụ thuộc màu; font-display swap; ảnh suit lazy-load và kích thước xác định; tránh thêm thư viện UI nặng khi vanilla đủ. |

## 7. Kế hoạch triển khai, tiêu chí hoàn thành và kiểm chứng

| Đợt | Tác vụ nhỏ | Hoàn thành khi |
|---|---|---|
| 0 — chuẩn bị | Chốt 3 luồng mẫu (việc, habit, battle); lập ảnh baseline với dữ liệu test và trạng thái Notion/cục bộ; kiểm kê route và chủ sở hữu dữ liệu. | Có danh sách trạng thái và ảnh desktop/mobile; không sửa dữ liệu production. |
| 1 — P0 | Tạo Home/Today, tách Battle Lab khỏi entry chính, chỉnh nav; giữ deep link cũ. | Người dùng mở trang biết việc tiếp theo trong một lần nhìn; mọi đường dẫn cũ vẫn hoạt động. |
| 2 — P0 | Hero Profile/Attributes bố cục mới và hệ chữ/tokens; đổi một lớp CSS mỗi lần. | Nhân vật là tâm điểm; chỉ số đời thực và combat không lẫn; mobile 390 px không cắt nội dung. |
| 3 — P0 | Combat HUD/action tray và giảm cuộn lồng; Lab vẫn tách. | Thấy mục tiêu, HP, lượt và hành động trước khi cuộn; đối thủ phản công đúng thứ tự cũ; không đổi kết quả engine. |
| 4 — P1 | Quest/Habit/Spider Phone/Map dùng chung shell nhưng giữ giao diện app chủ quản. | Một lần điều hướng đến màn chính; trạng thái đồng bộ hiển thị đúng; form Finance/Journal đọc thoải mái. |
| 5 — P1/P2 | Skill Tree/Loadout/Rewards/Inventory theo dữ liệu thật; polish chuyển cảnh. | Không có slot/điểm/thưởng giả; trạng thái empty và unavailable rõ. |

**Checklist giao Codex/Antigravity:** (1) tạo nhánh `codex/` và ảnh baseline; (2) ghi file được phép chỉnh và nguồn dữ liệu giữ nguyên; (3) mỗi PR một màn/nhóm component, có tiêu chí hoàn thành; (4) so ảnh 390/768/1280/1440; (5) kiểm Tab/Shift+Tab/Escape, screen reader, reduced motion, zoom 200%; (6) chạy test domain hiện có và luồng Notion ở môi trường an toàn; (7) kiểm tra không có ghi dữ liệu giả hay double reward; (8) rollback bằng Git; (9) **không deploy production** trước khi chủ dự án đồng ý.

**Công cụ phù hợp:** Playwright để chụp/so ảnh ([tài liệu chính thức](https://playwright.dev/docs/test-snapshots)); `@axe-core/playwright` cho kiểm tra tự động ([tài liệu Playwright](https://playwright.dev/docs/accessibility-testing)); Figma để phác bố cục, component và nguyên mẫu trước khi code; [Lucide](https://lucide.dev/) chỉ dùng cho icon công cụ nếu SVG hiện hữu không đủ. Tránh đưa React/Tailwind hoặc animation framework vào chỉ để đổi giao diện, vì dự án hiện là vanilla và có nhiều app con cần giữ hành vi.

## 8. Giới hạn audit này

Chưa kiểm nghiệm trạng thái đã đăng nhập và dữ liệu Notion thật; vì vậy chưa đánh giá chất lượng list khi có nhiều Quest/Habit, ghi/đồng bộ, inventory, rewards và KAREN. Chưa đo FPS, Core Web Vitals, contrast bằng công cụ hoặc thử thiết bị vật lý. Playwright CLI trong môi trường này không khởi chạy ổn định; ảnh và kiểm tra viewport được thực hiện qua trình duyệt có Playwright API. Cần một lượt validation có tài khoản thử và dữ liệu kiểm soát trước khi chốt thiết kế tương tác.
