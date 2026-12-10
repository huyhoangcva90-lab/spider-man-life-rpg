# Kiểm tra ảnh minion — 10/12/2026

## Kết quả

Phạm vi: 151 trang có Enemy Class = Minion trong Notion Bosses & Minion. Không thay đổi boss, HP, ATK, phần thưởng hoặc Idle Pose.

Trước sửa: 114 thẻ tự ghép từ pipeline pixel, 26 ảnh SVG nhúng raster chưa xác minh nguồn, 11 trang chưa có ảnh thẻ. Việc dùng SVG hoặc khung tự ghép không tự chứng minh ảnh được tạo bằng AI.

Đã thay Image bằng full art và Marvel Snap bằng ảnh thẻ nguồn cho 9 minion. Kiểm tra nội dung WebP (18/18 URL), xem trực tiếp cả 9 thẻ, rồi GET lại đúng trang và đúng hai trường Notion (9/9 đạt). Nguồn và DefId nằm trong data/minion-art-provenance.json. Cost/Power in trên thẻ là dữ liệu Snap, không thay cho chỉ số game Spider.

Còn 25 ảnh tự tạo chưa xác minh, 106 thẻ pixel tự ghép và 11 trang chưa có ảnh thẻ. Chưa xác nhận những mục này có thẻ Snap chính xác. Không thay ảnh theo tên giống nhau hoặc cùng faction.

## Các script cũ cần tránh chạy hàng loạt

- MakeMinionSnapCards.cs: ghép khung và sprite, có fallback lấy file theo từ đầu trong tên; không phải nguồn Snap chính thức.
- resolve_minions_art.ps1 và bảng resolved_minions_art.json: các ánh xạ nguy hiểm như Sinister Clone → StreetThug; Hammer Drone/Sentinel Drone/Phalanx Drone → Drone; Zealot Kamar-Taj → TenRings; TVA Hunter → KravenHunter. Không tái sử dụng tự động.
- update_all_marvel_snap_cards_and_art.ps1: có catalog Snap và alias; chỉ dùng alias đã đối chiếu, không chạy lại nguyên script có đường dẫn cũ và thông tin đăng nhập trong mã.

## Kiểm kê từng trang

| Minion | Trạng thái | Nguồn xác thực |
|---|---|---|
| Bug Carrier (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Worm (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| A.I.M. Grenade (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| A.I.M. Jetpack (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Drone (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Grabber (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Ranged (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| A.I.M. Shock (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Egg (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Swarmer Biter (Cosmic Invasion) | Chưa có ảnh thẻ | — |
| A.I.M. Rifle (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Carrier Fat (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Swarmer Spiker (Cosmic Invasion) | Chưa có ảnh thẻ | — |
| Bug Tank (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Spiked Shield (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Armadillo (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Skiff Gunner (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Shield (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Brawler (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Skiff Dropper (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Skiff Reinforced (Cosmic Invasion) | Chưa có ảnh thẻ | — |
| Swarmer Gluer (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Flying (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Bug Flying Ranged (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| A.I.M. Flamer (Cosmic Invasion) | Ảnh tự tạo chưa xác minh nguồn | — |
| Sentinel | Đã thay bằng Snap xác thực | https://snap.fan/cards/Sentinel/ |
| Hoppsak | Chưa có ảnh thẻ | — |
| Slysax | Chưa có ảnh thẻ | — |
| Rolodox | Chưa có ảnh thẻ | — |
| Mastopod | Chưa có ảnh thẻ | — |
| Wormos | Chưa có ảnh thẻ | — |
| Swarmers | Chưa có ảnh thẻ | — |
| Buzzopterix (Ranged) | Chưa có ảnh thẻ | — |
| Buzzopterix | Ảnh tự tạo chưa xác minh nguồn | — |
| Quadclaw | Chưa có ảnh thẻ | — |
| Arthrosian | Ảnh tự tạo chưa xác minh nguồn | — |
| Bulwarx | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Arthrosian (Ranged) | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Cosmic Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| S.H.I.E.L.D. Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sentinel MK2 | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sentinel (Cannon) | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote Goon | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote Crawler | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote Bat | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Leech | Đã thay bằng Snap xác thực | https://snap.fan/cards/Leech/ |
| Symbiote Organism | Đã thay bằng Snap xác thực | https://snap.fan/cards/Symbiote/ |
| Mysterio Illusion | Đã thay bằng Snap xác thực | https://snap.fan/cards/MysterioIllusion/ |
| Broodling | Đã thay bằng Snap xác thực | https://snap.fan/cards/Broodling/ |
| Demon - Netherworld Minion | Đã thay bằng Snap xác thực | https://snap.fan/cards/Demon/ |
| Sinister Clone | Đã thay bằng Snap xác thực | https://snap.fan/cards/SinisterClone/ |
| Doombot | Đã thay bằng Snap xác thực | https://snap.fan/cards/DoomBot/ |
| Chitauri Leviathan | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Mysterio Hologram Clone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hammer Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| TVA Minuteman | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Zealot — Kamar-Taj | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Vulture Crew Salvager | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Deviant Creature | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| DODC Tactical Agent | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Mysterio EDITH Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Extremis Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Roxxon Shield Guard | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Underground Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Inner Demon — Rifleman | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Kree Accuser Trooper | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Street Thug — Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Dark Elf Berserker | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| HYDRA Heavy Trooper | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Ten Rings Warrior | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Reaver Cyborg | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Inner Demon — Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter Beastmaster | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable RPG Trooper | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Flame Cultist — Melee | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Kree Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Maggia Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter Swordsman | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Skrull Infiltrator | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Flame Cultist — Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Riot Shield Trooper | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Dark Elf Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Flame Cultist — Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Maggia Jetpack Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Chitauri Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Underground Shield Fighter | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Underground Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Tracksuit Mafia | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Minigun Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Whip Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Roxxon Camo Detector | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Purifier Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Red Room Widow | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sovereign Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Phalanx Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Roxxon Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Ultron Heavy Sentry | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Outrider | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Street Thug — RPG Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Frost Giant Warrior | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Flag Smasher | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Roxxon Heavy | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Underground Sword Fighter | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| HYDRA Rifleman | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Flame Cultist — Shield | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Raft Prisoner — Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| TVA Hunter | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Raft Prisoner — Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Maggia Minigun Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter War Dog | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Inner Demon — Whip Fighter | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sakaaran Guard | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Rifleman | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Street Thug — Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Sniper | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Raft Prisoner — Whip Fighter | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Brood Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sentinel Hunter Unit | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Maggia Gunner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter Shieldbearer | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote — Ranged | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Jetpack Agent | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Heavy | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Demon Swordsman | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote — Grabber | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Maggia Thug | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote — Rusher | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hunter Archer | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote — Brute | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote — Grunt | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sable Agent | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| HYDRA Agent | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Inner Demon | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Hand Ninja | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Raft Prisoner | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Underground Fighter | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Roxxon Trooper | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Sentinel Drone | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Fisk Enforcer | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Chitauri Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| A.I.M. Trooper | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Symbiote — Behemoth | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Ultron Sentry | Đã thay bằng Snap xác thực | https://snap.fan/cards/Ultron/ |
| Skrull Soldier | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Kraven Hunter | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Flame Cultist | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
| Street Thug | Thẻ tự ghép pixel, chưa phải Snap gốc | — |
