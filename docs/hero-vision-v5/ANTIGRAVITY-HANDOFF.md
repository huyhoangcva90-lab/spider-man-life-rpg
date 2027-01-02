# Codex / Antigravity — Spider Life V5

## Trạng thái quan sát ngày 2027-01-01

Đã đọc trực tiếp cuộc chat Antigravity **Notion Mission Image Organization** (`0ccb48dc-db4e-4f61-85a7-0fc633ad4d7e`). Hai background task đang hiển thị: **Generate final 77 Combat Skills icons via CDP** và **Launch Chrome CDP daemon for final 77 Combat Skills icons**. Tin nhắn gần nhất nói tạo 78 icon cuối; số này khác nhãn task 77 nên chưa kết luận đã hoàn tất 556/556.

Anti báo đã chuẩn hóa 227/227 chiêu Boss/Minion và có 530/556 skill Cost Ready. Đây là báo cáo trong chat, chưa phải audit lại toàn bộ bản ghi hiện tại. Commit `5f56d7a` về Spider-Sense/Boss Intent và `a544f11` về icon có trong Git local. Không chạy lại tác vụ chuẩn hóa này.

## Phạm vi tránh sửa chồng

- **Antigravity đang làm:** batch icon Combat Skills còn lại, upload ảnh Notion và các tác vụ Combat V4 đã được người dùng giao trước đó. Không để commit/push batch ảnh kéo theo thay đổi V5 chưa commit của Codex.
- **Codex đang làm:** `js/game/life/`, `js/ui/SpiderLifeScene.mjs`, `css/spider-life-scene.css`, `assets/life-scenes/`, `data/city-activities-v5.json`, `data/life-source-vfx.json`, `tools/audit_life_assets.mjs`, test animation và tài liệu V5.
- **Hai file khung Codex đã sửa:** `index.html` thêm CSS/nút LIFE; `js/ui/ActionRpgController.js` thêm route và vòng đời scene. Nếu cần sửa hai file này, đọc diff trước và giữ cả hai thay đổi.
- File `assets/sprites/generated-heroes/sharon-carter-agent-13.png` đã có thay đổi từ trước, Codex không sửa/hoàn nguyên.
- Giữ `battle-lab/native-lab.mjs`, Skill Slot, Boss Intent, combat writers, chi phí và reward rules ngoài phạm vi scene V5.

## Bản local cần review

`http://127.0.0.1:4186/?game=LIFE` — Web Swing dùng sprite gốc, tơ `Web.png`, `Webtip.png`, 7 frame `Webtipend`, bụi Sprint/Landing gốc từ bộ Dust của game. Không cấp thưởng hay xác nhận Quest từ animation.

51 City Activities đã được đọc từ Notion và mapping trong code. Các hoạt động Turn-Based Combat vẫn đi Arena; các scene chưa có art hiển thị trạng thái chuẩn bị, không giả lập bằng Web Swing.

## Kiểm tra trước khi tích hợp

Chạy `node --experimental-default-type=module --test tests/spider-life-animation.test.mjs` và bộ kiểm tra Combat/Quest liên quan. Review PC/mobile, pause/reload/reduced motion, lỗi console và nguồn xác nhận Quest. Không thay schema Notion hoặc deploy thay đổi V5 chỉ vì batch icon đã xong.

Phân công trên là đề nghị điều phối của Codex; chỉ xem là đã thống nhất khi Anti xác nhận.

Đã gửi nội dung phân công qua UI Antigravity. UI xác nhận **Message queued — sends after background work finishes**. Ở lần đọc gần nhất Anti báo batch ở 68/78 và đang chờ timer; Codex không hủy hay ép chạy lại tác vụ của Anti.

## Cập nhật đã xác nhận từ UI

Anti đã nhận tin, đọc file này và **xác nhận hoàn toàn phạm vi phối hợp**. Batch icon đã kết thúc theo UI: 556/558 bản ghi có ảnh native, trừ 2 dòng QA; số lượng trên Notion là báo cáo của Anti, không đồng nhất với số file ảnh local. Các commit `e3de746` và `136c0c3` hiện có trong Git local; Anti xác nhận chỉ stage thư mục icon và giữ nguyên V5. Không còn coi hai task icon trước đó là đang chạy.

Codex đã giao thêm việc đọc source art NPC/Objects/Players và kho ảnh, chỉ được tạo `ANTI-SOURCE-ART-AUDIT.md`. File đó đã được Anti viết. Kết quả: không thấy Peter civilian, ngồi học/laptop/microscope hay Wall Crawl; có các nền phòng/cảnh tại repo cần xem ảnh thực tế trước khi chọn. Anti không được giao tạo ảnh AI, sửa Notion, thay rule hay deploy trong lượt phối hợp này.

Phần Codex tiếp tục: importer `tools/import_native_vfx.mjs`, PNG converter `tools/lib/rgba-png.mjs`, `SourceVfxAtlas.mjs`, thư viện art `battle-lab/source-vfx.*`, manifest/atlas `data/source-vfx-manifest.json` và `assets/source-vfx/`. `PixelStatusVFX.mjs` chỉ được nối bộ vẽ nguồn cho các trạng thái đã có; không đổi điều kiện áp dụng/chi phí/sát thương.

Codex bổ sung bộ đọc `LifeActivitySource.mjs` để LIFE chọn Quest, Task/Master Calendar, Habit theo Daily và Habit Planner. `life-reset/js/spider-personal-store.mjs` chỉ thêm tập `readable` ghi nhận bộ sưu tập nào đọc thành công trong lượt hiện tại; giữ nguyên `writable` và toàn bộ writer/rule. Các test/diff này thuộc V5, không gom vào commit icon của Anti.

Codex tiếp tục sở hữu `js/game/life/WebSwingMotion.mjs` và `battle-lab/life-motion.*`: chỉnh anchor tơ/pha thả và màn tua để review. Chỉ đọc metadata `battle-lab/spiderman.json`, không sửa file đó hoặc native Combat timeline. Pha đu LIFE chỉ giữ frame chuẩn bị tay giơ của Attackswinging; không gọi Combat Engine hoặc phát event/hitbox.

Codex bổ sung native impact ở `js/game/vfx/SourceImpactVfx.mjs`, `ProceduralCombatCanvas.mjs`, `CombatVfxManager.mjs`. Chỉ đổi lớp VFX; giữ callback protocol và fallback, không sửa `native-lab.mjs` hoặc writer. `battle-lab/index.html` chỉ thêm ID/link CSS/module nhỏ để hiện VFX Lab cũ qua `#vfx-lab`; `vfx-review.*` đóng bằng Escape, layout thường không đổi. Link sandbox review đã có trong thư viện VFX. Dev/preview server thêm MIME WASM; port 4186 vẫn là bản review chính, port kiểm tra tạm 4191 đã đóng. Không gom các file này vào commit icon.
