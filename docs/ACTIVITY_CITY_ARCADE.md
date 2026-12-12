# Activity City và Battle

Activity City giữ mục tiêu đời thực và trạng thái hoàn thành từ Notion. Một hoạt động có thể mở nhiệm vụ phụ ngắn. Kết quả chơi lưu theo ID hoạt động và ngày, để tải lại vẫn tiếp tục được và không nhận thưởng hai lần. Chỉ nguồn xác nhận của hoạt động được đổi trạng thái việc đời thực.

| Hoạt động | Nhiệm vụ phụ | Kết nối Battle |
| --- | --- | --- |
| Đi bộ hoặc chạy đã được ghi nhận | Tìm ba lô. Đi theo ba tín hiệu trên bản đồ phố và tìm điểm giấu. | Mở một lần trinh sát để chọn mục tiêu trước khi tuần tra. |
| Phiên tập trung đã được ghi nhận | Sửa trạm tiếp sóng. Nối các đoạn dây để truyền tín hiệu về căn cứ. | Mở báo cáo về đội hình hoặc kháng hiệu ứng trong trận kế tiếp. |
| Chuỗi bài tập đã được ghi nhận | Thoát khỏi mái nhà. Qua một đường ngắn với ba điểm đu tơ. | Mở thử thách luyện tập, ghi kết quả tách với Battle thật. |

Chọn **Tìm ba lô** làm lát cắt đầu tiên. Tải màn chơi khi người dùng chọn mở, lưu ba điểm đã tìm và hỗ trợ thoát về Activity City. Sau khi xác nhận một hoạt động đời thực, người dùng có thể tiếp tục tìm đồ trong lúc làm việc khác. Tham khảo vòng lặp tự tiến của [Poke'Catch](https://pokecatchonline.com/guide/) cho một thẻ trạng thái trong Activity City hoặc Time. Giữ Battle là nơi người chơi tự chọn chiêu.

## Kiểm kê Notion ngày 12/12/2026

Bosses & Minion có 323 bản ghi. Trong manifest đã đối chiếu live, có 31 bản ghi với mã nhân vật ghi trong Notion, gồm 5 boss và 26 quái khác. Bốn liên kết có sprite local trong manifest. 27 liên kết đang ở mức ảnh hoặc tư thế tĩnh. Đây là phép đếm bản ghi khớp manifest, chưa phải tổng roster của trò chơi tham chiếu.

Encounter có 172 bản ghi. Không có Encounter mang tên Cosmic/Invasion hay liên kết tên quái Cosmic Invasion trong lần kiểm tra. [Subway Patrol](https://www.notion.so/417d787636c681de935fd01b8c026d0a) là đội hình Street Thug cận chiến và Gunner đánh xa dùng cho Battle Lab. Có thể thêm một chiến dịch tuần tra nguyên bản dưới dạng danh sách Encounter riêng và chọn tạm trên web. Giữ các nhiệm vụ đời thực trong Quest DB. Trước khi mở toàn bộ chiến dịch, mỗi đội hình cần kiểm tra quan hệ quái, chỉ số V4, chiêu phản công và hiệu ứng thực thi được. V4 hiện chưa tiến qua các wave hoặc pha boss tự động.

Sau kiểm kê, đã thêm [Tín hiệu dưới ga](https://www.notion.so/434d787636c6817e9d26c10f3bc4b82d), một Mission thử riêng gắn bản đồ Subway, Swarmer Biter và Swarmer Spiker. Cả hai có dữ liệu phản công nhưng còn trống Current HP. Mission ở trạng thái Locked và chưa gắn vào Hero.

Combat Effects có 44 định nghĩa. Dùng dữ liệu trên từng mục tiêu cho thời hạn, stack, meter và tick theo game log. Ba trạng thái dễ nhận ra ngay trên sân là Webbed bằng sợi tơ, Shock bằng tia điện và Stun bằng dấu bỏ lượt. Những hiệu ứng cần trigger hoặc luật mới phải được đối chiếu riêng trước khi đưa vào một trận thật.

## Mã nguồn tham khảo

- [Phaser Examples](https://github.com/phaserjs/examples) có ví dụ particle, camera, tween và tilemap. Dùng các mẫu về nhịp chạm đòn, dừng ngắn và độ rung camera để cải thiện Canvas hiện có.
- [LDtk](https://github.com/deepnight/ldtk) để dựng màn phố nguyên bản bằng các lớp xa, giữa, gần và đặt điểm tương tác cho ba lô. Có thể xuất dữ liệu map theo từng màn.
- [Kontra](https://github.com/straker/kontra) là lựa chọn gọn cho minigame 2D ngắn khi Canvas hiện tại thiếu phần xử lý input, sprite và vòng lặp. Chỉ tải ở màn chơi phụ.

## Kết quả Battle trên web thật

Tám lượt dưới đây đều **Applied / Live**. HP quái thuộc từng trận. HP/BP Hero lấy từ Notion sau mỗi lệnh. EN giữ 2 trong suốt lượt thử, bắt đầu với 96 HP và 13 BP.

| Lượt thử | Hero HP | BP | HP Maggia | Phản công và hiệu ứng |
| --- | ---: | ---: | ---: | --- |
| [Web Trap](https://www.notion.so/434d787636c68153a2b1d6c248fda030) | 92 | 11 | 60 | Webbed 1 lượt. Trúng phản công 4 HP. |
| [Web Swing](https://www.notion.so/434d787636c681e19afbc4666b10e688) | 92 | 10 | 60 | Spider-Sense +15. Quái dùng đòn cơ bản trong lúc chiêu chính hồi và đánh hụt. |
| [Basic Combo](https://www.notion.so/434d787636c681a19ecef61eda6095bf) | 88 | 9 | 36 | Gây 24 HP. Trúng phản công 4 HP. |
| [Perfect Dodge](https://www.notion.so/434d787636c6812f9cb8e4e318242da0) | 88 | 8 | 36 | Spider-Sense +50 và né phản công. Web Trap đã hết hồi chiêu. |
| [Webbings](https://www.notion.so/434d787636c681c48112f0c15afdb6bd) | 84 | 7 | 3 | Gây 33 HP, Web Meter 20/100. Trúng phản công 4 HP. |
| [Spider-Slide](https://www.notion.so/434d787636c681da8e2fe5a93713c3b8) | 84 | 6 | 0 | Hạ 3 HP còn lại, quái hết lượt đánh. |
| [Web Pull](https://www.notion.so/434d787636c6811eb41fd123842dc02a) | 80 | 5 | 18 | Trận mới. Gây 42 HP và trúng phản công 4 HP. |
| [Web Shooters](https://www.notion.so/434d787636c68100bf1ad6f0a33c5b09) | 80 | 1 | 0 | Tiêu 4 BP, hạ 18 HP còn lại. Trận kết thúc, hồi chiêu được dọn. |

Đọc lại Hero sau khi trả bộ Web Trap và Spider Shock để xác nhận cả bốn ô trùng bản sao trước khi thử. [Spider Shock đã thử và xác nhận ở lượt trước](https://www.notion.so/433d787636c68107b2dbe3f12f857f3d).
