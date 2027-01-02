# Spider-Verse · kiểm thử khả năng chơi

## Cập nhật sau đợt rà

View chính của Spider-Verse hiện hồ sơ, bộ chiêu, ba ngưỡng và kết quả Unlock Check. Hero Profile kiểm tra form đã chọn có thuộc Owned Spider Forms. Game Log nhận diện riêng lệnh mở và chọn form.

Mã local đã nối nút trong bộ sưu tập với Writer V4. Writer yêu cầu cấu hình rõ cấp, Aura và giá Spider Token, kiểm tra đúng Hero, ghi sở hữu và số dư trong cùng lần ghi, sau đó đọc lại và xác nhận biên nhận. Chọn form chỉ hoạt động ngoài trận. Khi bắt đầu trận, Writer chụp form và các chiêu V4 sẵn sàng. Các wave sau dùng cùng snapshot. Nhánh Companion cũ được chuyển thành màn đọc Spider Support.

Peter Parker Earth-1048 được cấu hình làm form mở đầu ở cấp 1, yêu cầu 0 Aura và giá 0 Spider Token. Đã đọc lại Notion và xác nhận Unlock Check trả `Thresholds met`. Mở form miễn phí giữ nguyên cả giá trị token đang trống. Spider-Arms Barrage giữ Power 180, giá 4 BP và hồi 3 lượt. Dùng hoạt ảnh combo hiện có, scaling INT ×1 và chỉ tích Break khi đánh trúng. Chiêu còn tắt V4 Cost Ready cho đến khi Worker mới có Break Buildup được triển khai.

Đã đọc cấu hình thật và mô phỏng mở form, chọn form, nạp Spider-Arms Barrage và dùng chiêu trên Boss thử. Kết quả trừ đúng 4 BP, đầy Break thì Boss bỏ đúng một phản công và thước về 0. Không ghi sở hữu, HP hoặc tài nguyên lên Hero live.

Các bảng dưới đây mô tả lần rà dữ liệu trước khi bổ sung đường thực thi. Bản local cần triển khai cả Worker lẫn web.

Kiểm tra chỉ đọc trên Notion, đối chiếu mã Spider Life và chạy kiểm thử local. Dữ liệu chính lấy từ view mặc định và các view theo nhóm. Các con số mô tả những bản ghi đã đọc. [Rà các luồng Hero’s Vision](HERO_VISION_LOGIC_AUDIT.md)

## Vòng chơi

| Bước | Kết quả |
| --- | --- |
| Xem và tìm form | 98 hồ sơ, 98 tên phân biệt, toàn bộ có tier và trường ảnh. Dựng thẻ, tìm kiếm và phân trang qua mã Collection. 97 hồ sơ dùng cùng nguồn ảnh cho Image và Snap Card. Superior Spider-Man cần ảnh dự phòng local. |
| Đạt điều kiện mở khóa | 9/98 form có Evolution Level Req, 0 có Aura Req, 0 có Spider Token Cost, 0 bật V4 Rules Ready và 0 có V4 Check Hero. Formula trả Setup required trước khi xét ngưỡng. |
| Nhận form và trừ tài nguyên | Formula Unlock Check V4 chỉ kiểm tra ngưỡng. Chưa tìm thấy lệnh V4 nào ghi Owned Spider Forms, trừ Spider Token và tạo biên nhận mở form. |
| Chọn form trước trận | Hero có Spider Support và Marvel Support, nhưng Owned Spider Forms và Active Spider Form rỗng. Formula Form Change Check V4 trả In battle hoặc Select one form khi phù hợp. Nhánh còn lại trả Verify ownership, chưa so sánh với Owned Spider Forms. V4 Writer chưa có lệnh chọn form. |
| Dùng form trong combat | Writer đọc các Skill Slot của Hero. Chưa đọc Active Spider Form để nạp bộ chiêu, thêm hiệu ứng hoặc khóa form theo snapshot. 9/98 form có relation Skills. Sáu relation của Miles Morales Earth-1610 không khớp danh mục 356 skill đọc được và không đọc được trực tiếp bằng connector. |
| Chọn companion | Nhánh giao diện cũ còn gửi property Companion. Schema Hero hiện có Spider Support và Marvel Support. Chưa có bằng chứng ghi hợp lệ qua nhánh cũ hoặc tác động từ support trong Writer. |

## Database liên quan

| Database | Đã kiểm tra | Tình trạng |
| --- | --- | --- |
| Spider-Verse | 98 hồ sơ, 17 property | Catalog hoạt động. Luồng sở hữu, biến hình và chuyển bộ chiêu còn thiếu. |
| Hero Profile | Một Hero, bảy Learned Nodes trỏ tới node có thật | Form và sở hữu trống. Support đã có relation. State của Writer hiện chưa giữ form hoặc support. |
| Combat Skills | 356 skill, gồm 77 Spider và 12 Spider-V. 20 bản ghi bật V4 Cost Ready | Có pipeline dùng chiêu đã gắn vào slot. Chưa có pipeline cấp chiêu theo form. |
| Combat Effects | 44 effect definitions | Có danh mục và một phần resolver. Chưa chứng minh tất cả 44 effect chạy trong trận và chưa có bước áp effect theo form. |
| Spider Suits | 80 bản ghi trong Default view, 0 bật V4 Rules Ready | Kiểm tra mở khóa chỉ đưa ra điều kiện, một số bước yêu cầu xác minh mission hoặc cost. Web đọc Equipped Suit, còn schema Hero hiện có Spider Suits. Chưa có bằng chứng bonus bộ đồ được Writer áp. |
| Spider Skill Tree | 49 node, 49 có giá SP và relation Skill. 45 có prerequisite. Quan hệ prerequisite đều trỏ tới node trong tập và không phát hiện vòng lặp. 0 bật V4 Rules Ready. | Cây có cấu trúc hợp lệ. Chưa nghiệm thu giao dịch học node, trừ điểm và cấp quyền dùng chiêu. |
| Spider Achievements | 150 bản ghi khác nhau trong năm view độ khó, toàn bộ Not started trong lần đọc | Có danh mục. Chưa thấy biên nhận phát Aura từ tập bản ghi đã đọc. |
| Spider Gadgets | View trang bị trả hai mục có relation Effect. Đợt rà tổng thể ghi nhận 56 mục. | Chưa có lệnh dùng Gadget của Writer trên web. |
| Hero Inventory | Default view trả 0 bản ghi | Chưa xác minh luồng nhận và tiêu hao tồn kho. |
| Hero Teams | 19 đội, 19 có Team Bonus V4, 0 bật V4 Rules Ready hoặc V4 Collection Verified | Có cấu hình bonus. Chưa có bằng chứng bonus support được áp trong trận. |
| Marvel Characters, Badges & Medals | Đọc schema hỗ trợ, unlock, trang bị và trường bonus | Chưa kiểm thử ghi live từng bản ghi. Relation và bonus dạng mô tả chưa đủ để xác nhận tác động gameplay. |
| Spidey Collectibles | Default view trả 99 kỷ vật | Catalog riêng. Không có bằng chứng dùng quyền sở hữu kỷ vật để mở form. |
| Game Log, Missions | Đối chiếu receipt và nguồn mở khóa | Có receipt Combat/Quest trước đó. Chưa kiểm chứng một giao dịch mở form có trừ token và cấp quyền. |

Trang cũ **Spider verse** chứa **Shards**, **Gems** và **Trophy Rewards**. Hai view Shards và Gems có một dòng mỗi view, relation trỏ đến House và Farm. View Trophy +50 trả 12 dòng, view còn lại trả 0. Các schema có nhiều tên property chỉ gồm khoảng trắng. Chưa tìm thấy liên kết runtime từ ba database này tới sở hữu form, Hero Gem hoặc Game Log V4.

## Vai trò của cả 17 property trong Spider-Verse

| Property | Vai trò và kết quả |
| --- | --- |
| Spider, Tier | Tên và phân nhóm bộ sưu tập. Có dữ liệu ở 98/98. |
| Snap Card, Image | Ảnh hồ sơ. Web chọn Snap Card, thử Image khi thiếu rồi mới tới ảnh dự phòng riêng. Hai cột trỏ cùng nguồn ở 97/98 hồ sơ. |
| Quote, Notes | Nội dung chi tiết hồ sơ. Web dùng Quote trước Notes. Có tác dụng trình bày. |
| Skills | Relation tới catalog chiêu. Có dữ liệu ở 9/98. Writer hiện lấy slot trên Hero. |
| Evolution Level Req, Aura Req, Spider Token Cost | Ba ngưỡng của Unlock Check V4. Chỉ ngưỡng cấp đang có dữ liệu trong tập đã đọc. |
| V4 Rules Ready, V4 Check Hero | Cờ cấu hình và Hero để tính điều kiện. Cả hai còn thiếu trên toàn bộ tập đã đọc. |
| V4 Hero Level, V4 Hero Aura, V4 Spider Token | Rollup qua V4 Check Hero để formula đối chiếu ngưỡng. Chưa có nguồn Hero ở các form đã đọc. |
| Unlock Check V4 | Formula báo lý do bị chặn hoặc đủ ngưỡng. Không ghi sở hữu hay trừ tiền. |
| 🕷️ Hero Profile | Backlink tới Hero qua Spider Support, khác với Owned Spider Forms. Một form có backlink trong tập đã đọc. |

## Kết quả và phạm vi

Ảnh trống từng bị chuyển thành URL trang chủ, làm chặn ảnh dự phòng Superior Spider-Man. Đã sửa bộ đọc ảnh và bổ sung kiểm thử hồi quy local. Không đổi dữ liệu Notion trong đợt kiểm thử này.

Vòng chơi còn thiếu giao dịch mở form và chọn form dưới một writer, kiểm tra sở hữu khi chuẩn bị trận và snapshot form để áp chiêu/hiệu ứng xuyên suốt trận. Cần kiểm thử lại với bản ghi QA trước khi coi việc mua, biến hình và nhận hiệu lực đã chạy live.
