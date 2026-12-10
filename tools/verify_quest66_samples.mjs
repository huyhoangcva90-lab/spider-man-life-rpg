// Read-only validation of owner-requested sample records. Never grants rewards.
import fs from 'node:fs/promises';
const {records}=JSON.parse(await fs.readFile('data/quest66-samples.json','utf8')),base=process.env.SPIDER_BASE_URL||'http://127.0.0.1:4187';
const text=p=>(p?.title||p?.rich_text||[]).map(t=>t.plain_text||t.text?.content||'').join('');
for(const row of records){const res=await fetch(base+'/api/notion?path='+encodeURIComponent('/v1/pages/'+row.pageId),{headers:{Origin:new URL(base).origin},signal:AbortSignal.timeout(20000)}),body=await res.json();if(!body.ok)throw Error('Cannot read sample');const p=body.data.properties;
 if(text(p.Quest)!==row.title||!text(p['Quest Brief']).startsWith(`[SPIDER_QUEST_SAMPLE_V1:${row.key}]`)||p['Focus Target']?.number!==row.focusTarget||!['Available','Active'].includes(p.Status?.select?.name))throw Error('Sample identity/objective changed: '+row.key);
 for(const reward of ['Reward XP','Reward Gold','Reward Gem'])if(p[reward]?.number!==0)throw Error('Sample has nonzero reward: '+row.key);
 if(body.data.cover?.external?.url!=='https://spider.huykl.id.vn'+row.art)throw Error('Sample cover mismatch: '+row.key);
}
console.log(JSON.stringify({verified:records.length,rewards:0,source:'live Notion'}));
