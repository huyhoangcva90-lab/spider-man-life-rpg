// Read-only check against the current Notion records, not a cached catalog.
import fs from 'node:fs/promises';
import { notionReadRequest } from '../js/integrations/notion/NotionReadRequest.mjs';
const {records}=JSON.parse(await fs.readFile('data/skill-animation-bindings.json','utf8'));
const text=p=>(p?.rich_text||p?.title||[]).map(t=>t.plain_text||t.text?.content||'').join('');
for(const row of records){const r=await notionReadRequest('http://127.0.0.1:4187/api/notion?path='+encodeURIComponent('/v1/pages/'+row.pageId),{headers:{Origin:'http://127.0.0.1:4187'}}),body=await r.json();if(!r.ok||!body.ok)throw Error('Cannot read skill '+row.name+' HTTP '+r.status);const p=body.data.properties;if(text(p.Skill)!==row.name||text(p['Animation Key'])!==row.key||text(p['Animation Effect'])!==row.effect)throw Error('Binding mismatch '+row.name);await new Promise(r=>setTimeout(r,350));}
console.log(JSON.stringify({verified:records.length,source:'live Notion'}));
