import test from 'node:test';import assert from 'node:assert/strict';
import {ensureQuestHero} from '../life-reset/personal/quest-hero-link.mjs';
import {HERO_PAGE_ID} from '../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
const id='11111111-1111-4111-8111-111111111111';
function fixture(ids=[]){const p={id,parent:{database_id:DB.quests},properties:{Hero:{type:'relation',relation:ids.map(id=>({id}))},Status:{type:'select',select:{name:'Active'}}}},writes=[];return {p,writes,fetcher:async(url,o={})=>{if(o.method==='PATCH'){const props=JSON.parse(o.body).properties;writes.push(props);p.properties.Hero={type:'relation',...props.Hero};}return Response.json({ok:true,data:structuredClone(p)});}};}
test('explicit save links only the fixed Hero, confirms readback and does not duplicate it',async()=>{const f=fixture();await ensureQuestHero(id,f.fetcher);await ensureQuestHero(id,f.fetcher);assert.deepEqual(f.writes,[{Hero:{relation:[{id:HERO_PAGE_ID}]}}]);});
test('wrong source, archived page, wrong Hero or inactive Quest is rejected without a write',async()=>{for(const modify of [f=>f.p.parent.database_id='other',f=>f.p.archived=true,f=>f.p.properties.Hero.relation=[{id:'other'}],f=>f.p.properties.Status.select.name='Complete']){const f=fixture();modify(f);await assert.rejects(ensureQuestHero(id,f.fetcher));assert.equal(f.writes.length,0);}});
