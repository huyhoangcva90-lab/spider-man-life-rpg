// Configures only the seven existing native-Lab records. No HP, EN, BP balance
// or Hero loadout writes. --apply is required; preserve existing numeric tuning.
import fs from 'node:fs/promises';
import {notionClient,rich,fields} from '../server/v4/notion.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
process.loadEnvFile('.env.local');
const call=notionClient((path,options={})=>fetch('https://api.notion.com'+path,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:'Bearer '+process.env.NOTION_API_KEY,'Notion-Version':'2022-06-28','Content-Type':'application/json'}}));
const sense='3d8d7876-36c6-812e-ba5f-d048f6671ff8',web='3d8d7876-36c6-813b-9bd4-f9918b355878';
const configs=[
 {id:'3efd7876-36c6-81ee-b7a9-db75493f8818',name:'Basic Combo',source:'3f0d7876-36c6-8173-8361-d0a59228fe1b',power:6,stat:'STR',bp:1,cd:0,cls:'Physical',type:'Basic',target:'Single Enemy',effects:[],rule:'Power lấy từ Punch. Một kết quả damage gộp cho chuỗi hoạt ảnh; không nhân số hit và không tự hồi BP.'},
 {id:'407d7876-36c6-812b-88f3-ee50298b2461',name:'Spider-Slide',source:'3f0d7876-36c6-8105-a916-e9e069554b19',power:9,stat:'STR',bp:1,cd:0,cls:'Physical',type:'Active',target:'Single Enemy',effects:[],rule:'Power/cost theo Web Strike hiện có. Trượt là hoạt ảnh áp sát, không tự thêm knockdown chưa định nghĩa.'},
 {id:'3efd7876-36c6-8166-aac8-ee19079d5abb',name:'Web Pull',source:'3e2d7876-36c6-814e-ba53-c936383671fb',power:45,stat:'INT',bp:1,cd:0,cls:'Physical',type:'Active',target:'Single Enemy',effects:[],rule:'Dùng Power/cost/cooldown từ định nghĩa Web Pull có sẵn; không cấp node Skill Tree hoặc phần thưởng.'},
 {id:'407d7876-36c6-8136-a91d-fa48297d0f72',name:'Webbings',source:'3d7d7876-36c6-818a-9e6b-faf361fffb0c',power:35,stat:'INT',bp:1,cd:0,cls:'Physical',type:'Active',target:'Single Enemy',effects:[web],rule:'Theo Web Shot: một sự kiện hit/mục tiêu, +20 Web Meter khi trúng; đủ 100 sinh Webbed. Nhiều viên đạn trong hoạt ảnh không nhân damage/meter.'},
 {id:'3efd7876-36c6-813e-bf75-fa97f11df5e8',name:'Web Swing',power:0,stat:'None',bp:1,cd:2,cls:'None',type:'Active',target:'Self',effects:[sense],params:{version:1,effects:{[sense]:{potency:15,duration:2}}},rule:'Cấu hình V4 ban đầu cho đấu theo lượt: +15 điểm % Dodge trong 2 lượt, 1 BP, CD 2. Không gây damage; không bảo đảm né.'},
 {id:'3efd7876-36c6-81fe-acdb-ddf9c236c74d',name:'Perfect Dodge',power:0,stat:'None',bp:1,cd:3,cls:'None',type:'Reaction',target:'Self',effects:[sense],params:{version:1,effects:{[sense]:{potency:50,duration:1}}},rule:'Bản V4 theo lượt, dùng trước pha phản công: +50 điểm % Dodge trong lượt này, 1 BP, CD 3. Đây là phản ứng phòng thủ dùng một lượt; KHÔNG giả lập timing hoàn hảo hay cam kết né, không cộng BP miễn phí.'},
 {id:'407d7876-36c6-8160-94fd-cfd0c6ec459e',name:'Web Shooters · Battle Lab Ultimate',source:'3d7d7876-36c6-818a-9e6b-faf361fffb0c',power:70,stat:'INT',bp:4,cd:4,cls:'Physical',type:'Ultimate',target:'All Enemies',effects:[web],rule:'Cấu hình V4 ban đầu: Power = 2 × Web Shot (35), một hit gộp/mục tiêu, 4 BP/CD 4; +20 Web Meter khi trúng mỗi mục tiêu. Không phải chỉ số lấy từ trận Lab thử.'}
];
const backups=[],summary=[];
for(const c of configs){
 const p=await call('/v1/pages/'+c.id),v=fields(p);if(v.Skill!==c.name)throw Error('Skill identity mismatch: '+c.name);
 if(c.source){const source=fields(await call('/v1/pages/'+c.source));if(!Number.isFinite(source.Power)||c.power!==source.Power*(c.type==='Ultimate'?2:1))throw Error('Source Power changed: '+c.name);}
 if(v.Description?.includes('[SPIDER_V4_LAB_V1]')){summary.push({name:c.name,alreadyConfigured:true});continue;}
 if(v['Effect Parameters']?.trim())throw Error('Existing custom parameters need review: '+c.name);
 const num=(key,value)=>({number:Number.isFinite(v[key])?v[key]:value});
 const properties={Power:num('Power',c.power),'BP Cost':num('BP Cost',c.bp),'Focus Cost':num('Focus Cost',0),Cooldown:num('Cooldown',c.cd),'V4 Scaling Rate':num('V4 Scaling Rate',1),'Scaling Stat':{select:{name:c.stat}},'Damage Class':{select:{name:c.cls}},'Skill Type':{select:{name:c.type}},Target:{select:{name:c.target}},Trigger:{select:{name:'On Use'}},'Combat Effects':{relation:c.effects.map(id=>({id}))},'Effect Parameters':rich(c.params?JSON.stringify(c.params):''),'V4 Cost Ready':{checkbox:true},Description:rich((v.Description||'')+'\n\n[SPIDER_V4_LAB_V1] '+c.rule+(c.source?' Nguồn tham số: https://www.notion.so/'+c.source.replaceAll('-','')+'.':''))};
 backups.push(p);summary.push({id:p.id,name:c.name,power:properties.Power.number,bp:properties['BP Cost'].number,cooldown:properties.Cooldown.number,effects:c.effects});
 if(process.argv.includes('--apply')){await fs.mkdir('.private-backups',{recursive:true});await fs.writeFile('.private-backups/v4-lab-before-config.json',JSON.stringify(backups));await call('/v1/pages/'+c.id,'PATCH',{properties});}
}
// Link an existing basic enemy attack so a cooling primary does not create an
// accidental free turn. Preserve template stats and all existing skill links.
const enemy=await call('/v1/pages/3ccd7876-36c6-81b4-8ebd-d5053ac7642e'),basic='423d7876-36c6-8153-961c-c0a170d799cf',ids=fields(enemy).Skills||[];
if(!ids.includes(basic)&&process.argv.includes('--apply'))await call('/v1/pages/'+enemy.id,'PATCH',{properties:{Skills:{relation:[...ids,basic].map(id=>({id}))}}});
console.log(JSON.stringify({applied:process.argv.includes('--apply'),skills:summary,enemyBasicLinked:ids.includes(basic)||process.argv.includes('--apply')},null,2));
