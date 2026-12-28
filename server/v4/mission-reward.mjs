import {cleanId,sameId,HERO_PAGE_ID,GAME_LOG_DATABASE_ID} from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../../js/integrations/notion/NotionRecords.mjs';
import {encounterWaves,finalMissionVictory} from './encounter.mjs';
import {fail} from './combat.mjs';
import {DIFFICULTIES} from '../../js/game/data/actions.js';
import {pointGrant} from './progression.mjs';

const versionedKey=id=>'mission:'+cleanId(id)+':claim';
const readyStatus=['Available','In Progress','Completed'];
const currency=value=>Number.isSafeInteger(value)&&value>=0;
const modeKeys={Easy:'FRIENDLY',Normal:'NORMAL',Hard:'HEROIC',Heroic:'SPECTACULAR',Ultimate:'ULTIMATE'};

export function snapshotMissionMode(profile){
 const multiplier=profile['Mission Reward Multiplier'];
 const name=Object.hasOwn(modeKeys,profile.Mode)?profile.Mode:'Normal';
 const {enemyHp,enemyDamage}=DIFFICULTIES[modeKeys[name]];
 return {name,enemyHp,enemyDamage,multiplier:Number.isFinite(multiplier)&&multiplier>0?multiplier:null};
}

export function applyMissionMode(enemies,mode){
 if(!mode?.enemyHp||!mode?.enemyDamage)return enemies;
 const hp=value=>value===0?0:Math.max(1,Math.round(value*mode.enemyHp));
 return enemies.map(enemy=>({...enemy,maxHp:hp(enemy.maxHp),hp:hp(enemy.hp),atk:enemy.atk*mode.enemyDamage}));
}

export function missionRewardAmounts(mission,state){
 const multiplier=state.missionMode?.multiplier;
 const rewards=[mission['Reward XP'],mission['Reward Gold']];
 if(mission['Reward Ready']!==true||!Number.isFinite(multiplier)||multiplier<=0||!rewards.every(currency))return null;
 const [xp,gold]=rewards.map(value=>Math.round(value*multiplier));
 return [xp,gold].every(currency)?{xp,gold}:null;
}

export async function makeMissionRewardPlan(call,heroPage,profile,state,input,{fields,findLog}){
 if(profile['Battle Status']!=='Victory'||state?.battleId!==input.battleId||state.turn!==input.turn||
    profile['Battle Instance ID']!==state.battleId||!state.missionId||state.turn<=0)throw fail('Hãy nhận thưởng từ trận đã thắng.');
 const page=await call('/v1/pages/'+state.missionId);
 if(page.archived||page.in_trash||!sameId(page.parent?.database_id,DB.missions))throw fail('Mission không còn thuộc danh mục.');
 const mission=fields(page),waves=encounterWaves(mission);
 if(!readyStatus.includes(mission.Status)||waves.some(wave=>page.properties['Wave '+wave.number]?.has_more)||
    !finalMissionVictory(state,page.id,waves.at(-1)))throw fail('Chưa xác nhận đã thắng đủ wave của Mission.');
 const sourceKey=versionedKey(page.id);
 const receipt=await findLog(call,sourceKey);
 if(receipt||['Claimed','Pending'].includes(mission['Reward State']))throw fail('Mission đã nhận thưởng hoặc đang đối chiếu.');
 const victory=await call('/v1/databases/'+GAME_LOG_DATABASE_ID+'/query','POST',{page_size:30,filter:{and:[
  {property:'Hero',relation:{contains:HERO_PAGE_ID}},{property:'Battle ID',rich_text:{equals:state.battleId}},
  {property:'Turn',number:{equals:state.turn-1}},{property:'Resolution Status',select:{equals:'Applied'}},
  {property:'Mode',select:{equals:'Live'}},{property:'Source Event Key',rich_text:{starts_with:'combat-v4:'}}
 ]}});
 const confirmed=victory.results?.some(log=>{
  let after;try{after=JSON.parse(fields(log)['After']||'null');}catch{return false;}
  return after?.battleId===state.battleId&&after.turn===state.turn&&finalMissionVictory(after,page.id,waves.at(-1))&&
   after.missionMode?.name===state.missionMode?.name&&after.missionMode?.multiplier===state.missionMode?.multiplier;
 });
 if(!confirmed)throw fail('Thiếu biên nhận Applied của chiến thắng cuối.');
 const rewards=missionRewardAmounts(mission,state);
 const before={experience:profile.Exp??0,gold:profile.Gold??0};
 if(!rewards||!Object.values(before).every(currency))throw fail('Mission chưa có thưởng hoặc số dư hợp lệ.');
 const after={experience:before.experience+rewards.xp,gold:before.gold+rewards.gold};
 if(!Object.values(after).every(currency))throw fail('Số dư thưởng vượt giới hạn.');
 const points=pointGrant(heroPage,after.experience),pointFields=Object.entries(points?.after??{});
 return {kind:'mission-reward',sourceKey,missionId:page.id,missionStatus:mission.Status,battleId:state.battleId,
  rewards,missionMode:state.missionMode,before,after,points,
  writes:{Exp:{number:after.experience},Gold:{number:after.gold},...Object.fromEntries(pointFields.map(([key,number])=>[key,{number}]))},
  expected:Object.fromEntries(['Exp','Gold',...pointFields.map(([key])=>key)].map(key=>[key,heroPage.properties[key]])),
  guards:{'Battle Status':heroPage.properties['Battle Status'],'Battle Instance ID':heroPage.properties['Battle Instance ID']}};
}
