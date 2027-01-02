# Antigravity Read-Only Source Art Audit (Spider Life V5)

**Ngày kiểm kê:** 2027-01-01  
**Phạm vi:** Đọc chỉ đọc (read-only) từ:
- `D:/Game offline/MARVEL.Cosmic.Invasion/Content/Animations/{NPC, Objects, Players}` (giải mã `.zpbn` bằng `tools/cosmic-source.mjs` -> `decodeAnimator`, không chạy EXE/DLL)
- `D:/Projects/Spider Assets`
- Đối chiếu tài nguyên nền/prop đã có trong `D:/Projects/Spider/assets/`

---

## 1. Kết luận nhanh (Tóm tắt độ sẵn có)

| Nhóm yêu cầu V5 | Có nguồn sprite thật khớp không? | Mức phù hợp | Ghi chú cốt lõi |
|---|---|---|---|
| **Peter Parker civilian** (áo thường, không mặt nạ) | **Không có** | **Thiếu** | Toàn bộ `Players/Spiderman.zpbn` và `Spider Assets/Spider-Man/*` chỉ có Spider-Man mặc suit chiến đấu. |
| **Ngồi học / Laptop / Ghi chép / Microscope** | **Không có sprite nhân vật & prop pixel tách nền** | **Thiếu** | Không có animation ngồi, gõ laptop, viết sổ hay soi kính hiển vi trong `NPC`, `Objects`, `Players` hay `Spider Assets`. |
| **Wall Crawl (bò tường)** | **Không có** | **Thiếu** | Toàn bộ 15 thư mục `Players/*.zpbn` không có clip `WallCrawl` hay `Climb`. (Không dùng `Idle`/`Walk`/`Sprint` xoay ngang 90° giả lập Wall Crawl.) |
| **Nền phòng Lab / Đại học / Căn hộ (16:9)** | **Có sẵn trong repo** | **Phù hợp cao (làm background)** | Có sẵn ảnh pixel 16:9 tại `assets/battle-maps/arenas/` (`horizon-labs.jpg`, `oscorp-lab.jpg`, `dr-connors-laboratory.jpg`, `empire-state-university.jpg`...). |
| **Web Swing / Sprint / Spidersense / Idle (Spider-Man mặc suit)** | **Có sẵn nguồn gốc** | **Phù hợp 100%** | Đầy đủ trong `Spiderman.zpbn` (`Webswing`, `Attackswinging`, `Sprint`, `Land`, `Spidersense`, `Idle`). |

---

## 2. Chi tiết giải mã `.zpbn` tại `D:/Game offline/MARVEL.Cosmic.Invasion/Content/Animations/`

### A. `Players/Spiderman/Spiderman.zpbn` (Texture: `SpidermanTexture`, 47 clips)
Các clip chính liên quan đến di chuyển, lơ lửng, phản xạ và chiến đấu:

| Tên clip | Frame count | Tổng thời lượng | Timing TB / frame | `loopFrame` / `cycle` | Mức phù hợp cho V5 |
|---|---:|---:|---:|---|---|
| `Idle` | 8 | `0.960s` | `~120ms` | `loopFrame=0`, `cycle=false` | Chuẩn cho đứng chờ (chỉ hợp mặc suit). |
| `Walk` | 8 | `0.480s` | `~60ms` | `loopFrame=0`, `cycle=false` | Chuẩn cho đi bộ tuần tra (mặc suit). |
| `Sprint` | 8 | `0.560s` | `~70ms` | `loopFrame=0`, `cycle=false` | Chuẩn cho chạy nhanh (mặc suit). |
| `Webswing` | 1 | `0.100s` | `~100ms` | `loopFrame=0`, `cycle=true` | Đang dùng cho Web Swing V5. |
| `Attackswinging` | 28 | `1.410s` | `~50ms` | `loopFrame=0`, `cycle=true` | Hợp đu tơ hành động/nhào lộn. |
| `Jump` / `Jumpapex` / `Jumpfall` / `Land` | 1 / 5 / 1 / 4 | `0.200s` / `0.260s` / `0.200s` / `0.240s` | `200ms` / `52ms` / `200ms` / `60ms` | `Land` loopable | Hợp chuyển tiếp nhảy & tiếp đất. |
| `Spidersense` | 10 | `1.450s` | `~145ms` | `loopFrame=0`, `cycle=false` | Chuẩn hiệu ứng cảnh báo trên đầu. |
| `Selectscreenstart` / `Selectscreen` | 12 / 12 | `1.920s` / `1.030s` | `~160ms` / `~86ms` | `cycle=false` / `true` | Hợp pose trình diễn nhân vật (mặc suit). |
| *Wall Crawl / Climb / Civilian / Study* | **0** | — | — | — | **Không tồn tại trong `Spiderman.zpbn` (cũng như toàn bộ 14 `Players/*.zpbn` còn lại).** |

### B. `NPC/`
Chỉ có 2 thư mục NPC:
1. **`D:/Game offline/MARVEL.Cosmic.Invasion/Content/Animations/NPC/Boomboom/Boomboom.zpbn`** (`BoomboomTexture`, 2 clips):
   - `Idle`: **1 frame**, `0.030s` (`~30ms/frame`), `loopFrame=0`, `cycle=false`
   - `Active`: **38 frames**, `3.100s` (`~82ms/frame`), `loopFrame=0`, `cycle=true`
   - *Đánh giá*: Nhân vật Boom-Boom, **không phù hợp** cho Peter civilian / học tập / phòng lab.
2. **`D:/Game offline/MARVEL.Cosmic.Invasion/Content/Animations/NPC/Forge/Forge.zpbn`** (`ForgeTexture`, 2 clips):
   - `Idle`: **1 frame**, `0.070s` (`~70ms/frame`), `loopFrame=0`, `cycle=false`
   - `Active`: **39 frames**, `3.200s` (`~82ms/frame`), `loopFrame=0`, `cycle=true`
   - *Đánh giá*: NPC Forge (kỹ sư công nghệ); có thể tham khảo nếu làm cảnh NPC hỗ trợ kỹ thuật, nhưng **không phải** Peter Parker civilian hay tư thế ngồi bàn học/lab.

### C. `Objects/`
Chỉ có 2 thư mục Object:
1. **`D:/Game offline/MARVEL.Cosmic.Invasion/Content/Animations/Objects/EnergyPickup/EnergyPickup.zpbn`** (`EnergyPickupTexture`, 1 clip):
   - `Idle`: **1 frame**, `0.100s` (`~100ms/frame`), `loopFrame=0`, `cycle=false`
2. **`D:/Game offline/MARVEL.Cosmic.Invasion/Content/Animations/Objects/HealthPickup/HealthPickup.zpbn`** (`HealthPickupTexture`, 1 clip):
   - `Idle`: **1 frame**, `0.100s` (`~100ms/frame`), `loopFrame=0`, `cycle=false`
- *Đánh giá*: Đều là vật phẩm nhặt trong màn chơi arcade; **không có** bàn học, laptop, sổ ghi chép, hay kính hiển vi (microscope).

---

## 3. Kiểm kê kho `D:/Projects/Spider Assets` & `D:/Projects/Spider/assets/`

### A. Sprite nhân vật trong `D:/Projects/Spider Assets`
- `D:/Projects/Spider Assets/Spider-Man/` (`05 [Collab - Rivals]` đến `09 [Gold - Iron Spidey]`): chỉ chứa frame chiến đấu mặc suit (`Attack1..4`, `Walk`, `Webswing`, `Dodge`...), **không có** sprite Peter civilian, ngồi học hay Wall Crawl.
- `D:/Projects/Spider Assets/cache_sprites/`: chỉ là ảnh chân dung/thẻ vuông đã cache, **không phải** sprite sheet chuyển động.
- `D:/Projects/Spider Assets/item_pixel_art/`: có `book_of_vishanti_mcu_pixel.png` (sách ma thuật, không hợp sổ học tập đời thực), `super_soldier_serum_pixel.png`, `spider_web_compression_bandage_pixel.png`.

### B. Tài nguyên nền & icon prop đã có sẵn trong `D:/Projects/Spider/assets/` (có thể tái sử dụng làm nền/card tham khảo)
- **Nền phòng Lab / Đại học / Nhà (16:9 pixel art)** tại `D:/Projects/Spider/assets/battle-maps/arenas/`:
  - `horizon-labs.jpg`
  - `octavius-industries-laboratory.jpg`
  - `dr-connors-laboratory.jpg`
  - `oscorp-lab.jpg`
  - `oscorp-science-center.jpg`
  - `empire-state-university.jpg`
  - `morales-family-apartment.jpg`
  - `daily-bugle-headquarters.jpg`
- **Icon vật phẩm 1:1 (nền tối, không phải sprite tách nền trong suốt)** tại `D:/Projects/Spider/assets/`:
  - `gadget-icons/bio-scanner.jpg` (máy quét sinh học)
  - `gadget-icons/automatic-camera.jpg` (máy ảnh)
  - `shop-icons/macbook.jpg` (laptop)

---

## 4. Danh sách phần thực sự thiếu cần bổ sung cho V5

1. **Sprite sheet `Peter Parker (Civilian)`**:
   - Pose đứng/đi nhẹ mặc áo thường (áo khoác/sơ mi, không mặt nạ).
   - Pose **ngồi bàn học / gõ laptop / ghi chép sổ tay** (4–6 frame loop nhẹ).
   - Pose **đứng/ngồi soi kính hiển vi (microscope) trong phòng Lab** (4–6 frame loop).
2. **Prop pixel tách nền (PNG trong suốt)**:
   - Bàn học + Laptop mở, Sổ tay + Bút, Bàn thí nghiệm + Kính hiển vi + Ống nghiệm.
3. **Sprite sheet `Wall Crawl` (bò tường)**:
   - Cần bộ frame riêng (4–8 frame) vẽ đúng góc nhìn bám tường/trần (chân tay bám mặt phẳng đứng), **không dùng** `Walk`/`Sprint`/`Idle` xoay ngang 90°.
