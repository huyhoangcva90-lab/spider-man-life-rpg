# VFX gốc dùng chung

Mở `http://127.0.0.1:4186/battle-lab/source-vfx.html`, hoặc link **VFX gốc** trong thư viện sprite và cuối màn Spider Life. Trang này xem art; không gọi writer, ghi Notion, chạy gameplay hoặc phát audio.

## Tài nguyên đã nhập

`tools/import_native_vfx.mjs` sử dụng decoder read-only hiện có để chuyển texture RGBA gốc sang PNG. 15 atlas, 46 clip, 468 frame; tổng ảnh 162.009 byte (~158 KiB). Manifest `data/source-vfx-manifest.json` ghi source, SHA-256 của animator/texture/RGBA/PNG, kích thước, loop point, anchor, từng rect và thời lượng frame.

Các bộ: Dust, Hit, Webbed, Regen, Slowed, Stagger, Pickup, Flight, Fumes, Special, Cosmic, Leeched, Burn, Swap, Symbiosis. Đã đối chiếu hash RGBA của cả 15 pack với texture game gốc ở máy này, ngoài kiểm tra PNG đã nhập.

Không nhập Speedlines như một animation theo FPS: source có frame duration bằng 0. CosmicHold chỉ có texture 2×2 và marker rỗng. `Burn/Active` cũng là marker rỗng; chỉ `Burn/Detonate` có art nhìn thấy. Viewer hiển thị tình trạng này thay vì dựng VFX thay thế và gọi đó là art gốc. Không lấy game audio hoặc music.

## Runtime và tích hợp

`js/game/vfx/SourceVfxAtlas.mjs` tải manifest/atlas theo nhu cầu, dùng cache chung, giữ timing không đều và loop point gốc. Lỗi tải được giữ lại để không retry mỗi frame; chỉ `retry(id)` gọi lại có chủ đích. Bộ vẽ không giữ dữ liệu nhiệm vụ/trận và không có callback cấp thưởng/áp status khi clip kết thúc.

`battle-lab/PixelStatusVFX.mjs` dùng bộ vẽ này cho **Webbed, Regeneration, Slowed, Stagger** khi các effect đã có trong đầu vào. Nó vẫn dùng tập effect, thời điểm và actor lifecycle hiện có. Những tên khác, pack chưa tải hoặc bị lỗi tiếp tục dùng hình vẽ trước đó. Không đổi điều kiện áp dụng, remaining/stacks, cooldown, damage, Skill Slot, Boss Intent hay resource balance.

Không dùng native `Webbed` cho `Web Buildup`, vì buildup chưa chứng minh mục tiêu đã bị trói. Khi giảm chuyển động, status dùng frame Active tĩnh. Clip apply/loop/end đọc theo tuổi trạng thái; hết art End không quay lại vẽ một hình procedural ở cuối dissolve.

`js/game/vfx/SourceImpactVfx.mjs` giữ hàng đợi one-shot có giới hạn, dùng các clip Hit hiện có cho 10 event/preset: `melee-impact`, `punch`, `critical-hit`, `fire-burn`, `electric-shock`, `electric-web`, `energy-cosmic`, `block`, `parry`, `shield-break`. Có 7 clip khác nhau: Hitspark1, Firespark1, Electricspark1, Cosmicspark1, Blockspark1, Parryspark1, Reinforcedbreak. Critical dùng Hitspark1 lớn hơn; không dùng Kospark vì preset không chứng minh KO. Native impact bỏ qua variant miss/dodged; các renderer fallback khác vẫn theo giao thức đang có.

`ProceduralCombatCanvas` dùng native thay burst hạt khi atlas đã tải. Cache miss không xếp hit muộn; fallback hiện tại chạy ngay và tải art cho sự kiện tiếp theo. `CombatVfxManager` chỉ bỏ lớp PixelFX/Effekseer impact trùng khi binding thay được cả impact; travel điện/cosmic vẫn giữ. Không đổi thứ tự onPhase/onHitStop, text hoặc dữ liệu skill/trận. Queue có tối đa 24 sự kiện, low/medium giảm cap ở lần phát tiếp theo. Delta được nhân speed một lần, source duration không chia thêm.

Tab ẩn, Particle off, thay đổi OS reduced motion và dispose dọn transient/hủy RAF; persistent status vẫn có thể hiển thị tĩnh. Không gọi API mỗi frame. Callback cleanup/thời lượng clip không thực hiện giao dịch hay thay HP.

Mở [overlay review trong sandbox](http://127.0.0.1:4186/battle-lab/?mode=native&sandbox=1#vfx-lab) từ link **Thử overlay Combat**. Tái dùng VFX Lab cũ; CSS chỉ hiện panel khi đúng hash. Escape/Đóng trả lại layout Battle và focus vào stage. Không bấm action Combat trong lượt QA. Thư viện sprite/clip raw vẫn tách khỏi lớp overlay để đối chiếu.

## Kiểm tra

- Unit test: pixel RGBA/alpha giữ nguyên; PNG/manifest khớp; mọi rect trong atlas; timing không đều và loop point; một lần phát và marker 0-duration; cache/coalescing/lỗi mạng; receiver của fetch trên browser; source apply/loop/end/reduced motion; status adapter không thêm, kéo dài hay thay effect nguồn.
- Browser: mở và tải thành công cả 15 pack; xem tơ trói phát/paused; chọn Electric spark và bước frame; Burn Active thông báo marker rỗng, nút phát bị khóa; reduced motion tắt autoplay; mobile 390×844 không tràn ngang; không có lỗi console trong lượt kiểm tra cuối.
- Các kiểm tra đó chưa phải giao dịch Battle/Quest production. Không ghi thử Notion để tạo trạng thái nhằm chụp ảnh.
- Native impact: mapping chỉ đến clip visible; cache miss không delay sự kiện; timing/scale/ratio; cap queue; renderer giữ source frame và bỏ duplicate burst; tốc độ ×2 không thành ×4; hidden/reduced/disabled/dispose; callback coordinator và fallback cũ. Đã xem native parry cùng sprite trên sân đấu, xác nhận các binding khác qua renderer, mobile 390px không tràn và sandbox HP/lượt không đổi.
- MIME WASM: cả `tools/dev_server.js` và `tools/preview_server.mjs` trả `application/wasm`. HTTP test compileStreaming binary Effekseer thật thành công. Bản 4186 đã được khởi động lại để nhận thay đổi MIME; không có lỗi console mới khi thử điện sau cập nhật. Server thử 4191 đã dừng. Không suy ra kết quả production từ kiểm tra local này.

## Tạo lại

`node tools/import_native_vfx.mjs` từ gốc app. Có thể đặt `COSMIC_GAME_ROOT` nếu game ở vị trí khác. `tools/lib/rgba-png.mjs` là bộ chuyển định dạng không sửa pixel; được dùng cả trong audit Dust. Runtime chỉ dùng PNG/JSON, không cần cài game, decoder hoặc dependency mới.

Quyền phân phối art game chưa được xác minh; giữ manifest nguồn và review trước khi phát hành. Các thay đổi V5/VFX lần này vẫn là worktree local, chưa commit/deploy.
