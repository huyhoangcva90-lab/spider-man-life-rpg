# Spider Life · đợt làm lại hoạt cảnh pixel

Route LIFE dùng Canvas 480×270, phóng nearest-neighbor. Danh mục **Hoạt cảnh** nằm ngay trên khung hình và có nhóm Habit riêng để xem offline. Bản chụp V6 có 13 Habit. Quyền ghi và logic Combat vẫn thuộc các luồng đã có. Pizza tiếp tục là cảnh xem thử.

## Game và cảnh tham chiếu

- *Spider-Man: Mysterio’s Menace* trên Game Boy Advance cho tham chiếu đu tơ và leo bám ở góc nhìn 2D. *Spider-Man 2: The Movie Game* năm 2004 cho tham chiếu nhịp đu từ các tòa nhà và kích thước phố. Bản của Insomniac cho tham chiếu cảm giác tốc độ và không gian thành phố. [Nintendo GBA](https://www.nintendo.com/en-gb/Games/Game-Boy-Advance/Spiderman-Mysterio-s-Menace-267310.html) · [Nintendo GameCube](https://www.nintendo.com/en-gb/Games/Nintendo-GameCube/Spider-Man-2-The-Movie-Game-268808.html) · [PlayStation](https://www.playstation.com/en-us/games/marvels-spider-man-2/marvels-spider-man-2-pc/).
- *Canabalt* là ứng viên cho mô tả game chạy trên mái nhà tối. Dùng tương phản mái gần với phố xa để giữ nhân vật dễ đọc. [Canabalt](https://canabalt.com/) · [MoMA](https://www.moma.org/collection/works/164922).
- Góc học lấy cảm hứng từ vòng lặp ít chuyển động, bàn nghiên cứu và ánh sáng cửa sổ của lo-fi. Lab dùng bố cục bàn máy trạm và máy móc thực thể. Xưởng máy bay dùng không gian cabin, bàn chiếu và tay máy. [Lofi Girl](https://blog.youtube/culture-and-trends/rise-lofi-girl/) · [Iron Man](https://catalog.afi.com/Film/55497-IRON-MAN) · [Image Engine, Far From Home](https://image-engine.com/case-studies/spider-man-far-from-home/).
- Trạm tài chính bố trí ba màn hình theo brief, với số liệu minh họa có nhãn DEMO. Phòng suit dùng năm tủ sáng tuần tự. Pizza dùng ba nhịp nhận hộp, đu qua phố, đến cửa. [Sony, Brand New Day](https://www.youtube.com/watch?v=Rv1dodCKgvE) · [DC, Batcave](https://www.dc.com/blog/2026-01-09/ten-must-see-sights-for-dc-fans-on-the-warner-bros-studio-tour) · [Pizza Delivery, Spider-Man 2](https://www.youtube.com/watch?v=DgUvg4sBGcs).

## Tài nguyên được đưa vào game

Ba PNG gốc 1672×941 tạo qua [ChatGPT web](https://chatgpt.com/c/6b38ea3c-f640-83ec-8f75-f92d19c8f7c6), tải từ trình xem ảnh và lưu nguyên byte vào `assets/life-scenes/`. Nguồn là tác vụ tạo ảnh của dự án. Hình nền dùng kết hợp với hình nhân vật, lớp foreground và hiệu ứng vẽ bằng Canvas. Bản chạy local dùng các lớp mới này khi tải được PNG và có cảnh dự phòng vẽ bằng Canvas.

| PNG | Lớp trong game | SHA-256 |
| --- | --- | --- |
| `study-rainy-manhattan-web.png` | Góc học buổi tối. Ghế ở lớp trước Peter, mưa và tay viết chuyển động riêng. | `b99eab94db8ea1ef23d30fc0932e56b30d1df6f19af6fd2bd6195e51a88a9dd7` |
| `east-river-parallax-web.png` | Skyline xa ở hoàng hôn và ban đêm. Mái, bồn nước, xe và điểm bám tơ ở các lớp chuyển động riêng. | `78f258766a5dc36ad030c3be71a4a0f126b560f202e4f25830d7aa5a5b4a3095` |
| `fabrication-jet-web.png` | Cabin xưởng với bệ chế tạo, tay máy và hologram suit hoạt động trong game. | `db6931226c2eaccd334ff9be295548f194f87188078621c069fbb9ec9cfce95f` |

`LifePixelArt.mjs` chứa phần vẽ thành phố và actor pixel, `LifeVignettes.mjs` chứa các cảnh riêng, `WebSwingScene.mjs` tích hợp parallax với chuyển động đu tơ, `SpiderLifeScene.mjs` và `spider-life-scene.css` đưa chúng vào route LIFE. Mái nhà dùng chung góc nhìn cho vươn vai, fitness và thiền với pose riêng. Bàn tài chính, lab, phòng suit, rooftop và Pizza được vẽ bằng Canvas. Một số City Activities ngoài đợt thiết kế tiếp tục dùng bố cục trước đó.

## Xem bản local

[Route LIFE](http://127.0.0.1:4187/?game=LIFE) · [Clip Web Swing](../../output/city-pixel-swing.webm) · [Góc học](../../output/city-pixel-habit_english_esu.png) · [Xưởng máy bay](../../output/city-pixel-jet.png) · [Phòng suit](../../output/city-pixel-habit_fashion_mirror.png) · [Tài chính](../../output/city-pixel-habit_economy_laptop.png) · [Mái nhà thiền](../../output/city-pixel-habit_yoga_rooftop.png) · [Pizza đang di chuyển](../../output/city-pixel-pizza-flight.png).

Bộ JavaScript offline đạt 384/384. Sau chỉnh cảnh Pizza, 24 test LIFE và lần chạy Chrome cuối đều đạt. Chrome duyệt 52 City Activities, 13 Habit, xác nhận cả ba nền PNG thực sự được vẽ và kiểm các nhịp Pizza, chờ Combat, Focus, Photo Evidence, màn rộng 390 px, pause và giảm chuyển động. [Log offline](../../output/life-pixel-offline.log) · [Ảnh mobile](../../output/city-pixel-study-room-mobile.png).

## Đợt mở rộng · Chill trên cao

Thêm bốn lựa chọn xem cảnh cục bộ theo cảm hứng từ Tobey, Andrew, Tom và *Brand New Day*. Bốn cảnh có bảng màu suit riêng và cùng dùng pose ngồi có nhịp thở, chân đung đưa. Cảnh dầm thép có thêm nhịp xem điện thoại. Nhóm **Chill trên cao** ở danh mục Hoạt cảnh dùng được khi offline. Bố cục và sprite được dựng mới cho dự án. [Sony Pictures, Brand New Day](https://www.sonypictures.com/movies/spidermanbrandnewday).

| Atlas PNG từ ChatGPT web | Bốn nền dùng trong game |
| --- | --- |
| `nyc-rooftop-perches-web.png` | Mái gạch, mái Midtown, mái nhìn ra cầu, dầm thép |
| `nyc-neighborhoods-web.png` | Bến chụp ảnh, phố brownstone, trạm quan sát, vườn kỷ vật |
| `nyc-activity-interiors-web.png` | Bảo tàng, phòng thu, trạm dò, phòng trưng bày suit |
| `nyc-daily-rooms-web.png` | Lab, bàn tài chính, cửa hàng Pizza, góc chăm sóc cá nhân |

Các PNG giữ nguyên bản tải xuống. Renderer lấy từng ô của atlas bằng Canvas, đặt sprite, màn hình, mưa, hiệu ứng đèn và đạo cụ theo tọa độ của cảnh. Route LIFE chuyển các nhóm Ambient còn dùng phông cũ sang bố cục theo địa điểm. City Activities cùng loại có thể dùng cùng nền với đạo cụ khác nhau. [Cuộc chat tạo tài nguyên](https://chatgpt.com/c/6b38ea3c-f640-83ec-8f75-f92d19c8f7c6).

[Tobey](../../output/city-pixel-chill_tobey.png) · [Andrew](../../output/city-pixel-chill_andrew.png) · [Tom](../../output/city-pixel-chill_tom.png) · [Dầm thép](../../output/city-pixel-chill_brand_new_day_phone.png) · [Clip dầm thép](../../output/city-pixel-chill-brand-new-day.webm).

Đợt này đạt 24/24 test LIFE và qua Chrome trên cả 52 City Activities, 13 Habit và bốn cảnh Chill. Kiểm tra trực tiếp các lớp nền mới, ba nhịp giao Pizza, màn rộng 390 px, pause và giảm chuyển động.

## Bộ tài nguyên hoạt ảnh · sprite, đạo cụ và VFX

Ba PNG RGBA được tạo trong [ChatGPT web](https://chatgpt.com/c/6b38ea3c-f640-83ec-8f75-f92d19c8f7c6) và lưu nguyên byte trong `assets/life-scenes/`. Mỗi vị trí cắt và điểm neo nằm trong [`data/life-pixel-sprites.json`](../../data/life-pixel-sprites.json). Renderer kiểm tra kích thước PNG và giới hạn ô trước khi vẽ. Hình nền, sprite, đạo cụ cầm tay và VFX được vẽ theo các lớp riêng.

| Tài nguyên | Ứng dụng trong bản local |
| --- | --- |
| [`nyc-civilian-sprites-web.png`](../../assets/life-scenes/nyc-civilian-sprites-web.png) | Sáu pose thường phục, gồm gõ phím, nghiêng người, viết và đọc. Dùng trong phòng học, lab, bàn tài chính và khoang chế tạo. Ghế ở lớp trước nhân vật trong cảnh học và tài chính. |
| [`nyc-props-effects-web.png`](../../assets/life-scenes/nyc-props-effects-web.png) | 12 ô gồm pizza, máy ảnh, bưu kiện, bưu thiếp, đèn, sổ, cốc, máy dò, flash, vệt gió, quét hologram và hạt bụi. Hộp pizza xoay theo nhân vật trong lúc đu tơ. |
| [`nyc-activity-equipment-web.png`](../../assets/life-scenes/nyc-activity-equipment-web.png) | Tám đạo cụ gồm kính hiển vi, khay mạch, máy quang phổ, thảm và khăn, đồ chăm sóc da, tai nghe, máy chiếu và hộp kỷ vật. Kết nối với từng cảnh qua Scene ID. |

Sprite đeo mặt nạ ở cảnh đu tơ và bốn cảnh Chill tiếp tục dùng bộ Canvas của dự án. Yêu cầu tạo sprite mặt nạ trên ChatGPT web bị từ chối vì độ tương đồng, nên không có atlas mặt nạ mới trong phiên này. V6 giữ chế độ im lặng và Combat thủ công. Một số đạo cụ nằm sẵn trong tranh nền, các cảnh cùng loại chia sẻ tài nguyên để tránh tải các bản trùng nhau.
