# Hero’s Vision V5 — audit và Web Swing

## Cập nhật hoạt ảnh City Activities

Route LIFE local hiện mở hoạt cảnh cho 31 mục ngoài Combat. Bảy mục dùng tuyến đu tơ chung. Các mục còn lại dùng cảnh phòng học, lab, nhiếp ảnh, quan sát, cộng đồng, âm thanh, sửa chữa, phân tích tín hiệu, tập luyện hoặc suy ngẫm, với biến thể đạo cụ theo mapping. 20 mục Combat tiếp tục dẫn tới Combat. Không có ghi tiến trình từ renderer.

Tuyến Web Swing đặt mốc tơ trên mép tháp, giữ đà qua điểm nhả và cho camera đón hướng chuyển động. Block phố là bố cục pixel nguyên bản, lặp qua các chu kỳ chuyển động. Phòng học dùng nền do dự án tạo và strip Peter 6 frame. Lab dùng nền có sẵn trong kho app, cùng bàn, ghế, kính hiển vi và màn hình vẽ theo lớp. Đây là các vòng lặp ngắn với pose dùng chung, một số cảnh còn ít biến thể động tác và chưa có Wall Crawl riêng.

Đã mở 51 lựa chọn trong Chrome local để kiểm 31 mục render và 20 lựa chọn Combat. Đã kiểm tra màn 390 px và pause. Ảnh cảnh nằm trong `output/city-v5-*-scene.png`. Các ghi chú audit bên dưới là ảnh chụp tiến độ trước đợt này.

Bản triển khai local nằm ở `http://127.0.0.1:4186/?game=LIFE` và nút **Spider Life** trong khung app. Đây là mốc audit + vertical slice của V5, chưa phải toàn bộ 13 scene đã hoàn thiện. Chưa commit/push/deploy các thay đổi này.

## Đã triển khai

- Activity State Machine thuần dữ liệu; animation không có hàm ghi Quest, cấp thưởng hoặc gọi Combat Engine.
- Route LIFE giữ khung Spider hiện có. Sprite/atlas chỉ được tải khi mở hoạt cảnh sẵn sàng. Cache asset dùng chung giữa các lần mở.
- Web Swing: rooftop run → web shoot → pendulum swing → release → air flip → landing → idle; chuyển động world-space và parallax, không tween ngang một sprite đứng yên.
- Dùng sprite atlas hiện có, tơ gốc `Web.png`, đầu tơ `Webtip.png`, 7 frame đầu tơ tan và bụi chạy/tiếp đất lấy trực tiếp từ game gốc. Nền pixel được dựng bằng Canvas, có skyline nhiều lớp, bồn nước, cửa mái nhà, ống thông gió, cây, xe, mây, ánh sáng theo giờ máy và mưa tùy chọn.
- Reduced motion, tắt VFX, pause/resume cảnh; không phát âm thanh mới. Giữ cài đặt/điểm phát hoạt cảnh khi đóng/mở scene. Tạm dừng RAF khi tab ở nền, hủy timer/listener khi đóng scene.
- Quest đọc từ `homePersonalStore` hiện có, sử dụng `City Activity`, `Focus Scene`, tiến độ số và các cờ objective do nguồn Notion trả về. Completion chỉ theo `done`/`Complete` của nguồn, không theo thời gian hoặc thanh tiến độ 100%.
- Focus sử dụng phiên `spidey_focus_session` đang có. Chỉ theo dõi đồng hồ; không tự ghi Focus bằng chứng hoặc cấp thưởng khi hết giờ.
- Truy vấn connector trả đủ 51 City Activities, `has_more=false`. Mapping theo ID ổn định trong code; các hoạt động Combat vẫn mở Combat hiện tại. Scene chưa có art hiện trạng thái chuẩn bị, không bị thay bằng hoạt cảnh không đúng.

## Audit source và hạ tầng

Frontend là Vanilla ES modules + Canvas, không cần thêm Phaser/Pixi hoặc build step. `HeroAnimationController.js`, `OriginalCosmicSprite.js`, atlas Cosmic và Battle Lab đã có các clip phù hợp. `battle-lab/native-game.json` chứa source timing/anchor cùng FX webPull, projectiles, webbed và hitspark. `VfxCatalog.mjs` đã có preset web và bộ 7 pha; scene tái sử dụng palette của preset, không tạo thêm bộ điều phối Combat.

Các luồng Notion hiện có đi qua `/api/notion`, `SpiderPersonalStore`, backend phiên Gambit và writer V4; sync được kết hợp từ refresh sau thao tác và polling hiện có. Scene không gọi Notion mỗi frame và không tạo writer mới. Đã đọc cấu hình/local code Cloudflare Pages, private Worker, remote battle writer và tài liệu shared sync. Chưa đăng nhập/kiểm tra dịch vụ Ubuntu đang chạy hoặc chứng nhận deployment production.

Đã đọc schema thật qua connector cho City Activities, Quests, Master Calendar, Habits, Habit Planner, Time-Tracking, Game Log và Arena Maps. City Activities có `Arena Maps V4`, không phải property tên `Arena Maps`; `Play Mode` và `Focus Scene` nằm trên Quests. Không đổi schema, formula, database hoặc resource balance. Một số mô tả formula còn mang ghi chú cũ; lần này không kết luận formula đang khóa chỉ từ mô tả và không sửa chúng.

## Kho game Marvel trên máy

Tìm thấy game tại `D:/Game offline/MARVEL.Cosmic.Invasion`, cùng kho ảnh đã tách tại `D:/Projects/Spider Assets/Spider-Man`. [Kiểm kê chi tiết](asset-audit.json) ghi kích thước PNG, nhóm file, tên FX/clip, thời lượng/frame count và SHA-256 của file được nhập. Đây là kiểm kê metadata và review có chọn lọc, không phải đã nhìn từng frame của toàn bộ thư viện.

- Spider-Man: 2.898 file, trong đó 2.887 PNG; nhiều palette và phiên bản cũ, không coi toàn bộ là clip độc lập.
- `Marvel/sprites`: 22 PNG; `Skills-Gadgets`: 17 file, 16 PNG.
- Đọc được 17/17 bộ animator trong `Content/Animations/FX`: Dust, Flight, Fumes, Hit, Pickup, Special, Speedlines, các Status Burn/Cosmic/CosmicHold/Leeched/Regen/Slowed/Stagger/Webbed, Swap và Symbiosis.
- Dust: 8 clip/87 frame; atlas nhỏ 414×375, PNG đưa vào scene khoảng 19 KB. Đã so sánh toàn bộ pixel RGBA sau chuyển đổi với texture nguồn: giống nhau.
- Hit: 11 clip/104 frame; app đã có hitspark atlas, không nhập trùng. Speedlines có texture lớn và frame duration bằng 0 trong source; chưa đưa vào runtime như một animation tự chạy.

Không chạy game EXE/DLL, không lấy audio/music hoặc động vào thiết lập game. Không tìm thấy bằng chứng cho quyền phân phối lại art thương mại trong lần audit này; asset gốc được đánh dấu quyền chưa xác minh trong manifest. Bản local cần review asset trước khi phát hành ra ngoài.

## File và dependency

`js/game/life/ActivityProfiles.mjs` giữ profile; `ActivityState.mjs` giữ state/trajectory/frame sampling; `WebSwingScene.mjs` vẽ Canvas. `js/ui/SpiderLifeScene.mjs` nối store hiện có và HUD. `css/spider-life-scene.css` định kiểu riêng cho scene/dock mobile. `index.html` và `ActionRpgController.js` chỉ bổ sung lối vào, route và vòng đời scene.

`data/city-activities-v5.json` là snapshot catalog phục vụ mapping, không chứa dữ liệu hoàn thành cá nhân. `data/life-source-vfx.json` giữ timing/rect/anchor và nguồn Dust. `assets/life-scenes/` có tơ/đầu tơ/bụi đã chọn. `tools/audit_life_assets.mjs` dùng Node built-ins và decoder read-only đã có trong repo; không thêm package hoặc phụ thuộc AI vào runtime.

## Kiểm thử và giới hạn

Test mới kiểm tra animation chạy lâu không hoàn thành Quest/cấp thưởng, external completion/failure/reopen, tiến độ không rõ, reduced motion, mapping 51/51, bảo toàn Combat, tính liên tục quỹ đạo, bán kính tơ, atlas frame bounds, mọi môi trường, Dust frame bounds và hủy RAF/listener.

Lần chạy tổng hợp gần nhất: **167/167 test qua**, gồm toàn bộ `tests/battle-lab/*.test.mjs`, 12 test Spider Life, 7 test native VFX, 9 test native impact/coordinator/lifecycle, 1 test HTTP/WASM streaming, 6 test bộ đọc nguồn hoạt động và các test route, presentation, Quest, Habit, personal store, sync, combat playback/lifecycle liên quan. Log tại `output/spider-life-v5-tests.log`.

Đã kiểm tra browser PC 1280×720 và mobile 390×844: scene hiển thị, đổi mưa/đêm, pause, reduced motion, lưu cài đặt qua reload, scene chưa sẵn sàng được ghi rõ và console không có lỗi ở các lần kiểm tra scene. Pause/reduced-motion giữ nguyên `data-frame` qua các lần quan sát. Lúc Notion chậm có trạng thái bản lưu; đã bổ sung mở scene trước khi chờ đọc remote catalog.

Chưa ghi thử hoàn thành một Quest thật, nhận thưởng thật hoặc chỉnh Notion để ép trạng thái; chưa thử trên điện thoại vật lý. Kiểm tra chống thưởng trùng dựa trên giữ writer hiện tại và regression tests; scene không có đường cấp thưởng. Không kết luận toàn bộ backend production đã được nghiệm thu từ những kiểm tra này.

## Phần còn lại theo thứ tự V5

1. Review chất lượng Web Swing và nhập clip Wall Crawl đúng nhân vật. Hiện chưa có Wall Crawl được xác minh trong atlas 47 clip; không dùng clip chạy xoay ngang để giả leo tường.
2. ESU Study Room + Octavius Laboratory: cần seed Peter/Parker ngồi/đứng và animation đọc, ghi chép, laptop, microscope. Bố trí phòng và props tách lớp; chỉ triển khai khi art đạt yêu cầu.
3. Joe’s Pizza + Daily Bugle Photography; sau đó Training/Hacking/Sound/Workshop và các scene còn lại. Dùng chung profile/state, không tạo 51 GIF hay mini-game.
4. Tích hợp Anki/evidence/AI review khi đã có kết nối; không giả số thẻ hay nhận xét AI. Kiểm tra sync trực tiếp từ Notion, reload, offline và phần thưởng bằng các giao dịch được kiểm soát trước phát hành.

Đề xuất art Wall Crawl: 6–8 frame, facing phải, palette Classic đang dùng, cell 96×112, anchor chung tại tay/bàn chân bám tường, vòng lặp chậm; kiểm tra scale với atlas hiện tại trước khi chốt. Peter ngồi: 6–8 frame/nhóm đọc–gõ–viết, cell 96×96, anchor cố định tại ghế. Đây là brief tạo art, chưa phải asset đã có.

Xem [bàn giao với Antigravity](ANTIGRAVITY-HANDOFF.md) và [mapping City Activities](CITY-ACTIVITY-MAPPING.md).

[Brief Wall Crawl](WALL-CRAWL-ART-BRIEF.md) đã gửi bằng chế độ Tạo ảnh trên ChatGPT web trong phiên Edge đã đăng nhập. Website trả lời image generation bị chặn và không xuất sprite sheet; chưa có raster để kiểm tra/nhập runtime. Không gửi lại nhiều lần hoặc tự đổi provider/nhân vật.

## Bổ sung thư viện VFX native

Đã nhập thêm [15 atlas / 46 clip / 468 frame VFX gốc](NATIVE-VFX.md), tổng ảnh khoảng 158 KiB. Có viewer độc lập tại `/battle-lab/source-vfx.html` với chọn clip, phát/dừng, bước frame, đổi tỷ lệ/tốc độ và giảm chuyển động. Bộ vẽ status đã nối native art cho Webbed, Regeneration, Slowed, Stagger, giữ điều kiện áp dụng/rule hiện có.

Anti đã xác nhận phân công và hoàn tất [audit source art](ANTI-SOURCE-ART-AUDIT.md). Codex kiểm tra độc lập 2 bộ NPC, 2 bộ Objects và 57 animator trong nhánh Players (bao gồm animator phụ/projectile), không thấy tên clip Wall Crawl/Climb/Study/Laptop/Microscope/Civilian/Sit/Writing. Số 57 animator khác số nhân vật chơi được; không coi chúng là 57 hero. Đã nhìn ảnh Octavius Lab và ESU: Lab phù hợp làm nền tham khảo; ESU hiện là sân trường bên ngoài, không phải phòng học. Vẫn thiếu sprite Peter civilian và các action/prop tách lớp cho Study/Lab.

## Theo dõi nguồn thực tế ngoài Quest

LIFE đã có bộ chọn Quest, Task từ Master Calendar, Habit của ngày Việt Nam và Habit Planner qua `LifeActivitySource.mjs`. Không thêm endpoint, timer nghiệp vụ hoặc writer. Lựa chọn nguồn/mục tiêu lưu trong cài đặt scene; nguồn được đọc lại khi đồng bộ, không lưu bản sao `done` vào cài đặt. Khi Task mở lại, Habit bỏ check-in, chuyển sang ngày mới hoặc nguồn bị xóa, state trình diễn bỏ kết quả cũ.

Habit chỉ xác nhận từ lịch sử quan hệ Daily đúng ngày; không suy ra completion từ Today, streak hoặc ngày hôm trước. Không có lịch sử đủ mới thì ghi chưa xác minh. Planner giữ nguyên `Check`/`Total Target`; ngay cả 100% cũng không tạo Success cho Quest. Task Inbox/Upcoming giữ Idle; các trạng thái đang làm mới chạy Working. Bộ `readable` trong personal store chỉ ghi nhận collection nào đọc thành công, tách khỏi `writable`, nên dữ liệu Planner/Habit cũ không nhận nhãn live khi lần đọc tương ứng lỗi.

KAREN dùng lời nhắc theo nguồn, tiến trình và Focus, không gọi AI hay giả phân tích AI. Không tạo toast theo frame. Đồng hồ Focus không thông báo qua screen reader mỗi giây. Scene lưu vị trí phát ở visibility/pagehide và nối lại render ở pageshow; tiến trình thực tế vẫn thuộc Notion. Đã kiểm tra chọn nguồn thật, liên kết Notion, reload và mobile 390px; không ghi hoàn thành Task/Habit/Quest thật trong lượt QA.

QA cuối ở 390×844: không tràn ngang, toàn bộ button/select LIFE đang bật đạt chiều cao ít nhất 44px, Task Inbox giữ Idle, đồng hồ có `aria-live=off`, không có lỗi console. Đã trả nguồn về Quest với mục tiêu bỏ trống sau QA, giữ cài đặt môi trường/reduced motion ban đầu. Test vòng đời được bổ sung xác nhận pagehide lưu vị trí 12,5 giây và ngừng RAF, pageshow không dựng lại scene đã tháo.

## Candidate Study Room

Seed Peter V4 và strip gõ bàn phím sáu frame đã tạo qua skill Chrome/ChatGPT web; kiểm tra kỹ thuật và hash ở [brief Peter](PETER-STUDY-ART-BRIEF.md). Các file vẫn là candidate; chưa bật `study-room.ready`. Có trang `/battle-lab/life-art.html` để nạp file cục bộ, xem native/4×, anchor và playback strip, không ghi Notion.

Theo yêu cầu xem lại bố cục City Activities, đã dựng [prototype ba layout](http://127.0.0.1:4186/output/city-layout-concept/) và [đề xuất thiết kế](</D:/Projects/Spider Assets/docs/hero-vision/redesign/city-activities-v5.md>). Khuyến nghị Thành phố → Hoạt cảnh → Tập trung. Prototype có 26 kiểm tra UI qua trên Chrome, dùng catalog snapshot và tiến trình minh họa, chưa thay template/CSS của route LIFE production.

Đã tạo [nền Study Room V1](</D:/Projects/Spider Assets/docs/hero-vision/study-room-art-v1.md>) bằng ChatGPT web trong Edge và tải PNG gốc 1672×941 về workspace. Đã xem ảnh và ghi hash/provenance/brief. Bản này chưa tách layer hoặc có actor, chưa chuẩn hóa grid native nên chưa nhập runtime hoặc bật Phase 2. Không coi một background tĩnh là scene học đã hoàn tất.

Đã xem trực tiếp hai atlas NPC Forge/Boom-Boom: Active chứa hình chiếu/hologram và hiệu ứng chuyển, không phải người đi phố hay Peter ở bàn học. Scene2d New York Level01 dùng Ground01/02/03 với parallax bằng 0; không phải lớp skyline mái nhà. Các nguồn này không được nhập vào LIFE như một asset sai vai trò.

## Chất lượng điểm bám tơ và quỹ đạo

Đã tách phần motion trình diễn sang `WebSwingMotion.mjs`. LIFE đọc metadata `battle-lab/spiderman.json` có anchor gốc; ảnh vẫn là atlas Classic hiện dùng. SHA-256 hai PNG Battle Lab và Classic giống nhau nên không thêm bản sao texture. Bắn tơ dùng `Powerair1`/`ShootOffset [25,-59]`, thay cách nối ở tọa độ cố định. Pha đu giữ riêng frame chuẩn bị tay giơ đầu tiên của `Attackswinging` với `SwingPoint [1,-71]`; không chạy attack timeline, hitbox, event hoặc các frame đá phía sau. Đã xem frame phóng lớn: pose `Webswing` trước đó có bàn tay thấp, dù anchor vẫn nằm đúng bàn tay, nên không phù hợp kiểu treo dây phía trên trong scene này.

Điểm nối dây áp cùng scale/rotation/origin với sprite. Con lắc giữ chiều dài 360 world-pixel từ bàn tay đến điểm bám; lúc thả dây giữ vận tốc tiếp tuyến và chạy một quỹ đạo đạn đạo liên tục đến mái nhà. Landing có trượt ngang ngắn rồi dừng; bước chạy đầu vòng tăng tốc từ đứng yên. Air Flip và Land dùng thời lượng nguồn 0,26 và 0,24 giây, thay vì kéo dài clip để lấp mỗi đoạn đường.

[Màn review chuyển động](http://127.0.0.1:4186/battle-lab/life-motion.html) có tua từng pha, bước 1 ms bằng bàn phím, đọc anchor/chiều dài dây/vận tốc, xem frame nguồn phóng lớn. Không chứa nguồn Quest, writer hoặc âm thanh. Đã kiểm tra đủ các pha trên browser, mobile 390×844 không tràn ngang, giảm chuyển động vẫn tua tay được, không có lỗi console. LIFE chính cũng đã chạy qua pha Swing sau reload; đã trả cài đặt reduced motion về giá trị trước QA.

Các kiểm tra mới xác nhận vị trí liên tục, vận tốc tiếp nối qua shoot/swing/release/flip/landing ngang và wrap vòng; gia tốc dọc không đổi trong toàn đoạn bay; điểm dây sau khi thả trùng bàn tay cuối pha đu; renderer thật nối dây cùng transform với sprite. Đây là chứng cứ cho quỹ đạo và attachment, chưa chứng minh Wall Crawl hoặc toàn bộ V5 đã hoàn tất.

## Impact gốc trong Combat renderer

`SourceImpactVfx.mjs` đã nối 10 tên sự kiện/preset vào 7 clip Hit gốc: hit thường/critical, lửa, điện, cosmic, block, parry và phá giáp/shield. Nối qua `ProceduralCombatCanvas` và coordinator hiện có, không sửa `native-lab.mjs`, combat resolver, slot, chi phí, damage hay writer. Chưa có atlas thì dùng fallback ngay cho sự kiện hiện tại, không chờ ảnh rồi phát một cú hit muộn. Các preset không có source phù hợp giữ renderer trước đó; không suy ra Webbed hoặc KO từ một preset/giá trị damage.

Khi clip native đã sẵn sàng, burst hạt được thay bằng art gốc. Các binding impact đơn tránh chạy thêm PixelFX/Effekseer impact trùng; điện/cosmic vẫn giữ phần travel riêng. Tốc độ renderer tiến timeline một lần, không vừa chia duration vừa nhân delta. Tab ẩn, Particle off và OS reduced motion dọn transient, hủy RAF; dấu persistent còn được vẽ tĩnh khi cần. Dispose tháo listener và observer. Đây là lớp hình ảnh, không có callback khi ảnh kết thúc để điều khiển trận.

[Khu review overlay](http://127.0.0.1:4186/battle-lab/?mode=native&sandbox=1#vfx-lab) dùng bảng VFX Lab sẵn có. Hash chỉ mở công cụ review; đóng hoặc Escape trả về bố cục Battle bình thường. Có liên kết từ thư viện VFX, không thêm mini-game hoặc lệnh trận. Đã xem native parry trên sân đấu, đối chiếu clip lửa/điện/cosmic/block/critical; mobile 390px không tràn. Sau preview, HP sandbox vẫn 200/200 và Turn 01. Không ghi thử trận Notion thật.

Đã sửa MIME `.wasm` trong cả dev server và preview server. Test tải binary Effekseer WebGL thực và compileStreaming thành công; kiểm tra lại ở cổng chính 4186 không phát sinh lỗi MIME mới. Server thử 4191 đã đóng, cổng chính 4186 đang phục vụ bản sửa. Chưa chứng nhận cấu hình deployment production.
