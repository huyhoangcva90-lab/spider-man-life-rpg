import {HERO_PAGE_ID,GAME_LOG_DATABASE_ID,publicGameRecord,sameId,skillIds,relationIds} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES} from '../js/integrations/notion/NotionRecords.mjs';
import {notionCombatVisual} from '../js/game/NotionCombatVisuals.mjs';
import {readNotionGameState} from './notion-game-reader.mjs';

const fail=(message,status=409)=>Object.assign(Error(message),{status});
const locks=new Map();
async function serial(key,fn){const previous=locks.get(key)||Promise.resolve(),next=previous.catch(()=>{}).then(fn);locks.set(key,next);try{return await next;}finally{if(locks.get(key)===next)locks.delete(key);}}
export const LAB_BINDINGS=[
 ['Basic Combo','native-combo','barrage','Basic'],['Spider-Slide','native-slide','dash','Active'],
 ['Web Pull','native-pull','pull','Active'],['Webbings','native-web-chain','web','Active'],
 ['Perfect Dodge','native-dodge-perfect','dodge','Reaction'],['Web Swing','native-webswing','swing','Active'],
 ['Web Shooters · Battle Lab Ultimate','native-special','web','Ultimate']
];
const rich=value=>({rich_text:[{text:{content:String(value)}}]});
export function battleClient(request){
 let nextAt=0;
 return async(path,method='GET',body)=>{const wait=Math.max(0,nextAt-Date.now());if(wait)await new Promise(resolve=>setTimeout(resolve,wait));nextAt=Date.now()+350;const response=await request(path,{method,...(body?{body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok)throw fail(data.message||data.error||'Chưa đọc được kết nối Notion.',response.status);return data;};
}
export async function readBattle(request){
 const data=await readNotionGameState('owner-session',{fetcher:(url,options)=>request(new URL(url).pathname+new URL(url).search,options)});
 return {data,writerEnabled:data.profile['V4 Engine Enabled']===true};
}
export async function readBattleReceipt(id,request){
 if(!/^[a-f0-9-]{32,36}$/i.test(id||''))throw fail('Mã lệnh không hợp lệ.',400);
 const page=await battleClient(request)('/v1/pages/'+id);
 if(page.archived||page.in_trash||!sameId(page.parent?.database_id,GAME_LOG_DATABASE_ID)||!page.properties?.Hero?.relation?.some(r=>sameId(r.id,HERO_PAGE_ID)))throw fail('Chưa đọc được lệnh chiến đấu của Hero.',404);
 return publicGameRecord(page,'logs');
}
// Missing definitions are created as unconfigured templates; costs and damage are
// never copied from the experimental Lab, and no Hero slot is changed implicitly.
export async function prepareBattleSkills(request){
 return serial('catalog',async()=>{
  const call=battleClient(request),rows=[];let cursor;const seen=new Set();
  do{const page=await call('/v1/databases/'+NOTION_GAME_DATABASES.combatSkills+'/query','POST',{page_size:100,...(cursor?{start_cursor:cursor}:{})});if(!Array.isArray(page.results))throw fail('Kho chiêu chưa đọc đầy đủ.');rows.push(...page.results.filter(p=>!p.archived&&!p.in_trash));cursor=page.has_more?page.next_cursor:null;if(page.has_more&&(!cursor||seen.has(cursor)))throw fail('Không xác nhận được phân trang kho chiêu.');if(cursor)seen.add(cursor);}while(cursor);
  const created=[];
  for(const [name,key,effect,type]of LAB_BINDINGS){
   const matched=rows.find(p=>publicGameRecord(p,'skills').Skill===name)||rows.find(p=>publicGameRecord(p,'skills')['Animation Key']===key);
   if(matched){const skill=publicGameRecord(matched,'skills');if(!skill['Animation Key'])await call('/v1/pages/'+matched.id,'PATCH',{properties:{'Animation Key':rich(key),'Animation Effect':rich(effect),'Animation Source':rich('cosmic-native-v1')}});continue;}
   const page=await call('/v1/pages','POST',{parent:{database_id:NOTION_GAME_DATABASES.combatSkills},properties:{Skill:{title:[{text:{content:name}}]},'Skill Type':{select:{name:type}},'Source Type':{select:{name:'Spider'}},'Animation Key':rich(key),'Animation Effect':rich(effect),'Animation Source':rich('cosmic-native-v1'),'V4 Cost Ready':{checkbox:false},Description:rich('Định nghĩa hoạt ảnh Battle Lab. Chưa cấu hình chi phí và luật chiến đấu; không dùng chỉ số trận thử.')}});
   if(!page.id)throw fail('Chưa xác nhận được chiêu mới.');rows.push(page);created.push(page.id);
  }
  return {created};
 });
}
export async function submitBattleCommand(input,request){
 if(!/^[a-f0-9-]{36}$/i.test(input?.actionId||'')||!/^[a-f0-9-]{32,36}$/i.test(input?.skillId||'')||!/^[a-f0-9-]{32,36}$/i.test(input?.targetId||''))throw fail('Lệnh chiến đấu không hợp lệ.',400);
 return serial('hero:'+HERO_PAGE_ID,async()=>{
  const call=battleClient(request),hero=await call('/v1/pages/'+HERO_PAGE_ID),profile=publicGameRecord(hero,'profile');
  const key=`combat:${input.battleId}:${input.actionId}`,payload=JSON.stringify({actionId:input.actionId,battleId:input.battleId,heroId:HERO_PAGE_ID,skillId:input.skillId,targetId:input.targetId,turn:input.turn});
  const existing=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:2,filter:{property:'Source Event Key',rich_text:{equals:key}}});
  if(existing.results?.length>1||existing.has_more)throw fail('Lệnh trùng cần đối chiếu; chưa gửi thêm.');
  if(existing.results?.length){const page=existing.results[0],stored=(page.properties?.['V4 Payload']?.rich_text||[]).map(t=>t.plain_text||t.text?.content||'').join('');if(stored!==payload)throw fail('Mã lệnh đã dùng cho một thao tác khác.');return {log:publicGameRecord(page,'logs'),replayed:true};}
  if(hero.archived||hero.in_trash||profile['V4 Engine Enabled']!==true)throw fail('Bộ xử lý chiến đấu V4 trong Notion đang tắt. Chưa gửi chiêu và chưa đổi HP.');
  if(profile['Battle Status']!=='Ongoing'||!Number.isFinite(profile.HP)||profile.HP<=0)throw fail('Hero chưa có trận đang diễn ra hoặc đã hết HP.');
  if(profile['Battle ID']!==input.battleId||profile['Combat Turn']!==input.turn)throw fail('Trận hoặc lượt đã đổi. Đang đọc lại Notion.');
  if(!skillIds(profile).some(id=>sameId(id,input.skillId)))throw fail('Chiêu chưa nằm trong các ô chiêu của Hero.');
  const skillPage=await call('/v1/pages/'+input.skillId),skill=publicGameRecord(skillPage,'skills');
  if(skillPage.archived||skillPage.in_trash||!sameId(skillPage.parent?.database_id,NOTION_GAME_DATABASES.combatSkills)||!notionCombatVisual(skill)||['Passive','Modifier','Formula','Keystone'].includes(skill['Skill Type']))throw fail('Chiêu này không phải hành động chiến đấu đã được liên kết.');
  const self=skill.Target==='Self';
  const enemies=new Set(relationIds(profile['👹 Bosses & Minion']).map(id=>id.replaceAll('-','')));
  for(const id of relationIds(profile['🚨 Missions'])){const mission=await call('/v1/pages/'+id);for(const enemy of mission.properties?.['Bosses & Minions']?.relation||[])enemies.add(enemy.id.replaceAll('-',''));}
  if(self){if(!sameId(input.targetId,HERO_PAGE_ID))throw fail('Chiêu tự dùng phải chọn Hero.');}
  else{if(!enemies.has(input.targetId.replaceAll('-','')))throw fail('Mục tiêu không thuộc trận hiện tại.');
   const target=await call('/v1/pages/'+input.targetId),hp=target.properties?.['Current HP']?.number;
   if(target.archived||target.in_trash||!sameId(target.parent?.database_id,NOTION_GAME_DATABASES.enemies)||!Number.isFinite(hp)||hp<=0)throw fail('Mục tiêu đã bị hạ hoặc chưa xác nhận được HP.');}
  const pending=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:1,filter:{and:[{property:'Hero',relation:{contains:HERO_PAGE_ID}},{property:'Battle ID',rich_text:{equals:input.battleId}},{or:[{property:'Resolution Status',select:{equals:'Draft'}},{property:'Resolution Status',select:{equals:'Processing'}},{property:'Resolution Status',select:{equals:'Error'}}]}]}});
  if(pending.results?.length)throw fail('Có lệnh đang xử lý hoặc cần đối chiếu. Chưa gửi thêm chiêu.');
  const schema=await call('/v1/databases/'+GAME_LOG_DATABASE_ID),title=Object.entries(schema.properties||{}).find(([,p])=>p.type==='title')?.[0];if(!title)throw fail('Chưa xác nhận được cấu trúc Game Log.');
  const page=await call('/v1/pages','POST',{parent:{database_id:GAME_LOG_DATABASE_ID},properties:{[title]:{title:[{text:{content:'Battle · '+skill.Skill}}]},Hero:{relation:[{id:HERO_PAGE_ID}]},'Combat Skill':{relation:[{id:input.skillId}]},'👹 Bosses & Minion':{relation:self?[]:[{id:input.targetId}]},'Battle ID':rich(input.battleId),'Source Event Key':rich(key),'V4 Payload':rich(payload),'V4 Mode':{select:{name:'Live'}},'Event Key':{select:{name:'Skill Used'}},'Resolution Status':{select:{name:'Draft'}},Turn:{number:input.turn}}});
  const confirmed=await call('/v1/pages/'+page.id);
  if(!sameId(confirmed.id,page.id))throw fail('Đã gửi chiêu nhưng chưa xác nhận được yêu cầu.');
  return {log:publicGameRecord(confirmed,'logs'),replayed:false};
 });
}
