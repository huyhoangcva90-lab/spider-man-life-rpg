// Generates a schema inventory from the private, read-only audit; no row data is published.
import fs from 'node:fs/promises';
import {GAME_LOG_LAYOUT} from '../server/game-log-layout.mjs';
const a=JSON.parse(await fs.readFile('.private-backups/game-log-audit-latest.json','utf8'));
const title=id=>Object.entries(a.related).find(([key])=>key.replaceAll('-','')===id?.replaceAll('-',''))?.[1].title||id||'No linked target';
const properties={...a.schema.properties,'Log Kind':{type:'formula'},'Recorded At':{type:'created_time'}};
const desc={
 Event:'Tên hành động; không phải bằng chứng thành công.',Date:'Ngày nghiệp vụ do nguồn khai báo; log cũ có thể để trống. Không thay thế bằng ngày sửa log.',
 'Recorded At':'Thời điểm Notion tạo biên nhận, tự có cả cho lịch sử cũ. Dùng sắp xếp view.',
 'Log Kind':'Phân loại hiển thị từ Source Event Key/V4 Payload. Không điều phối automation.',
 Type:'Nhóm điều phối của resolver Notion cũ. V4 không tự gán lại để tránh xử lý hai lần.',
 'Event Key':'Hành động điều phối native Notion. V4 giữ Other; không đổi thành Skill Used/Draft cho biên nhận đã xử lý.',
 'Resolution Status':'Draft → Processing → Applied; Rejected là không áp dụng; Error cần đối chiếu, có thể đã ghi một phần.',
 'V4 Mode':'QA/Live là phạm vi xử lý. Không đổi Live thành QA để dọn view: Quest Reward State dùng trường này.',
 'Source Event Key':'Khóa nghiệp vụ chống trùng: combat-v4:<UUID>, quest:<Quest ID>:claim, quest-progress:<UUID>. Không tái tạo hoặc xóa.',
 'Action ID':'UUID thao tác trên web. Retry cùng ý định dùng lại UUID; semantic Quest claim được bảo vệ thêm bằng Source Event Key.',
 'V4 Payload':'Ý định chuẩn hóa JSON của lệnh, bất biến; không phải nơi ghi trạng thái hiện tại.',
 'V4 Before':'Snapshot trước thao tác, gồm trạng thái/điều kiện dùng để phát hiện ghi đồng thời.',
 'V4 After':'Snapshot kết quả của kế hoạch. Chỉ Applied xác nhận hoàn tất ghi; Error không tự chứng minh đã commit toàn bộ.',
 'V4 Error':'Lỗi hoặc xung đột cần đối chiếu. Không bấm tạo lệnh mới để né khóa.',
 'V4 Request Check':'Công thức chẩn đoán tính đầy đủ của yêu cầu và trạng thái xử lý; không tự thực thi.',
 'Combat Input':'Snapshot của pipeline Notion cũ. V4 hiện dùng V4 Payload + V4 Before; không sao chép dữ liệu dư vào đây.',
 'Combat Result':'Kết quả bất biến của V4: hit/counter/RNG/tick/effectEvents. Không đọc lại effect hiện tại để sửa lịch sử.',
 Result:'Trạng thái xử lý + Log Kind. Legacy chưa xác minh không được hiện thành hoàn thành Quest.',
 Noti:'Tóm tắt Result; chỉ Applied mới hiện các delta có dấu đã ghi. Không lấy HP/tiền hiện tại làm kết quả quá khứ.',
 Outcome:'Kết quả hit đầu tiên hoặc Applied. AoE và phản công đầy đủ nằm trong Combat Result, không ép vào một ô.',
 'Effect Snapshot · Preview':'Chỉ dẫn tới effectEvents đã lưu trong Combat Result; không phải danh sách effect đang tồn tại.',
 'Battle ID':'ID instance trận, ổn định xuyên suốt các lượt. Không dùng công thức now() để tạo lại.',
 Turn:'Snapshot lượt trước thao tác. Không tăng lượt chỉ vì có log.',Wave:'Snapshot wave nghiệp vụ; không phải Combat Turn.',
 'Direct Damage':'Tổng sát thương trực tiếp ghi trên hit; không cộng lẫn DOT hay suy ra chỉ từ HP Δ.',
 'Boss Direct Damage':'Tổng sát thương phản công trực tiếp; tên lịch sử, có thể từ minion.',
 'Effect Tick Damage':'Tổng sát thương tick do engine báo, độc lập direct damage.',
 'Hit Chance %':'Xác suất hit tại sự kiện nếu resolver có ghi. Trống không có nghĩa 0%.',
 'Crit Chance %':'Xác suất crit tại sự kiện nếu resolver có ghi. Trống không có nghĩa 0%.',
 'Team Damage Bonus %':'Bonus đội tại sự kiện nếu có snapshot; không đọc bonus đội hiện tại thay cho lịch sử.',
 Hero:'Hero thực sự bị tác động; V4 cố định đúng owner. Không nối nhiều Hero tùy ý.',
 Quest:'Quest instance của receipt; claim phải đúng Quest/Hero. Game Logs trên Quest giữ lịch sử claim.',
 Mission:'Mission nghiệp vụ nếu nguồn có ghi. V4 cũ có thể chỉ giữ missionId trong V4 After; không bịa relation.',
 'Combat Skill':'Skill template người chơi dùng; giá/cooldown được snapshot trong instance/kế hoạch.',
 'Boss Skill':'Skill template phản công đầu tiên; tất cả phản công nằm trong Combat Result.',
 '👹 Bosses & Minion':'Template các mục tiêu; HP/effects từng instance ở Hero.V4 Battle State và snapshot, không sửa template khi đánh.',
 Effect:'Index effect liên quan sự kiện; không phải state hiện tại hay bằng chứng hiệu ứng còn tồn tại.',
 Gadget:'Gadget definition của sự kiện native; không suy ra đã tiêu hao chỉ từ relation.',
 'Arena Map V4':'Map definition gắn với sự kiện nếu có bằng chứng nguồn.',
 'V4 Habit':'Habit nguồn của sự kiện; ngày thực hiện được xác minh qua Daily, không từ tên log.',
 'V4 Task':'Task nguồn của sự kiện, không tạo task mới từ log.',
 'V4 Goal':'Goal nguồn; log ghi sự kiện tiến trình, không sở hữu định nghĩa Goal.',
 'Collectible Reward':'Collectible thưởng Quest, khác Reward Item của shop.',
 'Reward Item':'Định nghĩa hàng hóa/phần thưởng trong shop; không phải instance sở hữu.',
 'Inventory Item':'Instance inventory người chơi; thay đổi số lượng có Item Quantity Δ.',
 'Attribute':'Attribute được thay đổi; không trộn Attribute Δ với EXP/AP.',
 Achievement:'Achievement nguồn được nhận; phải có resolver xác minh điều kiện.',
 Medal:'Medal definition; relation không tự cấp quyền sở hữu.',Rank:'Tier/rank definition của sự kiện thăng hạng.',
 'Skill Node':'Node skill tree được học/mở, khác Combat Skill thực thi trong trận.',
 'Spider Form':'Form/suit definition liên quan sự kiện; không tự đổi loadout.',
 'Hero Team':'Đội nguồn của sự kiện; không lấy đội đang trang bị làm snapshot cũ.',
 'Marvel Support Used':'Support character nguồn; không phải enemy bị đánh.',
 '🤖 NPC E.V':'NPC nguồn giao/giải thích sự kiện, không thay thế Hero owner.'
};
for(const name of Object.keys(properties))if(name.endsWith(' Δ'))desc[name]='Delta có dấu của '+name.slice(0,-2)+': after − before; chỉ Applied được xem là đã xác nhận. Trống là chưa ghi, không tự đổi thành 0.';
desc['Enemy HP Δ']='Tổng thay đổi HP các enemy instance trong hành động. Không phải Current HP của template và không luôn bằng −Direct Damage (còn DOT/heal/barrier).';
desc['Energy Δ']='EN thực sự thay đổi, khác Battle Point Δ. Web không tự suy diễn tỷ lệ đổi EN/BP từ log.';
desc['Battle Point Δ']='BP thực sự thay đổi theo chi phí đã áp dụng. Không dùng Energy Δ hoặc Daily Energy Δ thay thế.';
desc['Daily Energy Δ']='Delta của hệ thống daily energy cũ nếu resolver nguồn có ghi; V4 combat hiện không dùng làm BP.';
desc['AP Δ']='Delta điểm tiến trình AP; không phải BP hay số lượt.';
const escape=s=>String(s).replaceAll('|','\\|').replaceAll('\n',' ');
let out=`# Game Log — hợp đồng dữ liệu\n\nĐối chiếu live ${a.at.slice(0,10)}: 33 dòng, 70 property gốc; thêm 2 property hiển thị để phân loại và sắp xếp, không thêm log hoặc đổi gameplay. Đã đọc schema của 23 DB liên quan. Đây là kiểm tra hợp đồng Game Log, không khẳng định mọi công thức gameplay trong 23 DB đều đã chạy thực tế.\n\n## Luồng duy nhất của writer V4\n\nAction → durable plan → một receipt Processing → ghi giá trị tuyệt đối → readback → Applied. Cùng UUID trả receipt cũ; Quest claim còn có khóa semantic theo Quest. Error giữ khóa để đối chiếu, không rollback mù. Mỗi skill có thể tạo một receipt bao gồm nhiều hit/counter/effectEvents; từng enemy/effect instance vẫn độc lập trong state, không nhân bản dòng log chỉ để hiển thị animation.\n\nKhông xóa/đổi Source Event Key, Action ID, V4 Mode hay receipt claim để giảm số dòng. Không tự đánh dấu QA cho các lần kiểm thử live đã có thay đổi trạng thái. Các lệnh native Notion dùng Type/Event Key và Draft; V4 dùng Event Key=Other và Processing để tránh kích hoạt resolver cũ lần hai. Log Kind chỉ phục vụ đọc.\n\n## Phân bố đã xác minh\n\n13 Combat; 1 Quest Progress; 1 Quest Completed; 5 Battle Setup; 5 Battle Started; 1 Wave Started; 2 Energy Exchange; 1 Battle Closed; 4 Legacy. Không trùng Source Event Key. Gameplay view có 15 receipt; system/legacy có 18. Bốn dòng Legacy thiếu nguồn được giữ nguyên, không coi là đã hoàn thành.\n\n## Từng property\n\n`;
const sections=[{name:'Nhận diện',properties:['Event','Log Kind','Recorded At','Resolution Status','V4 Mode'].map(property=>({property}))},...GAME_LOG_LAYOUT.main.find(x=>x.sections).sections];
const seen=new Set();
for(const section of sections){out+='### '+section.name+'\n\n| Property | Kiểu | Vai trò / nguồn sự thật |\n|---|---|---|\n';
 for(const {property:name}of section.properties){if(seen.has(name))continue;seen.add(name);const p=properties[name];if(!p)throw Error('Unknown '+name);if(!desc[name])throw Error('Missing meaning '+name);out+=`| ${escape(name)} | ${p.type} | ${escape(desc[name])}${p.type==='relation'?' DB: '+escape(title(p.relation.database_id))+'.':''} |\n`;}out+='\n';
}
if(seen.size!==Object.keys(properties).length)throw Error('Unmapped properties');
out+='## Kiểm tra và giới hạn\n\n`tools/audit_game_logs.mjs` chụp schema/dòng và đọc schema liên quan, chỉ đọc. `tools/verify_game_log_schema.mjs` đối chiếu 33 dòng sau thay đổi: tất cả property không phải formula giữ nguyên; khóa, payload, status, relation và delta không đổi. So sánh Log Kind đã tính thật trong Notion với intent từng dòng. Snapshot riêng tư ở `.private-backups`, không commit. Không thử đánh trận hoặc cộng thưởng trong đợt này.\n\nDanh mục từng property của 23 DB liên quan nằm ở [schema inventory](./GAME_LOG_SCHEMA_INVENTORY.md). Property ngoài hợp đồng log chỉ được ghi nhận schema/dependency, không tự đổi công thức cân bằng hoặc trạng thái người chơi.\n';
await fs.writeFile('docs/GAME_LOG_DATA_CONTRACT.md',out);
await fs.writeFile('output/game-log-property-descriptions.json',JSON.stringify(desc,null,2));
let inv='# Schema liên quan Game Log\n\nSnapshot '+a.at+'. Chỉ xuất schema; không đưa bản ghi cá nhân hoặc credential vào tài liệu. Relation target là DB nguồn. Các dependency formula dưới đây là tên trường được tham chiếu trực tiếp, không phải chứng nhận đã test toàn bộ công thức.\n\n';
for(const [id,db]of Object.entries(a.related)){
 inv+=`## ${db.title}\n\nDB: ${id}. Tổng ${Object.keys(db.properties).length} property.\n\n| Property | Kiểu | Nguồn / dependency trực tiếp |\n|---|---|---|\n`;
 for(const [name,p]of Object.entries(db.properties)){
  const dep=p.type==='relation'?title(p.relation.database_id):p.type==='formula'?[...new Set([...p.formula.expression.matchAll(/prop\("([^"]+)"\)/g)].map(m=>m[1]))].join(', '):p.type==='rollup'?`relation ${p.rollup.relation_property_name||p.rollup.relation_property_id}; ${p.rollup.function}`:'';
  inv+=`| ${escape(name)} | ${p.type} | ${escape(dep)} |\n`;
 }inv+='\n';
}
await fs.writeFile('docs/GAME_LOG_SCHEMA_INVENTORY.md',inv.trimEnd()+'\n');
console.log(JSON.stringify({gameLogFields:seen.size,relatedDatabases:Object.keys(a.related).length}));
