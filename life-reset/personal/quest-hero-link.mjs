import {HERO_PAGE_ID,sameId} from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES} from '../../js/integrations/notion/NotionRecords.mjs';
// Only a deliberate save may link an unassigned Quest. Opening/Cancel stays read-only.
export async function ensureQuestHero(id,fetcher=fetch){
 if(!/^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i.test(id||''))throw Error('Invalid Quest ID');
 const url='/api/notion?path='+encodeURIComponent('/v1/pages/'+id);
 async function read(){const r=await fetcher(url,{cache:'no-store'}),p=await r.json(),q=p.data;if(!r.ok||!p.ok||!sameId(q?.id,id)||q.archived||q.in_trash||!sameId(q.parent?.database_id,NOTION_GAME_DATABASES.quests)||q.properties?.Hero?.type!=='relation'||q.properties.Hero.has_more)throw Error('Quest source could not be confirmed');return q;}
 const q=await read(),ids=q.properties.Hero.relation.map(r=>r.id);
 if(ids.length){if(ids.length!==1||!sameId(ids[0],HERO_PAGE_ID))throw Error('Quest is assigned to a different Hero');return;}
 if(q.properties.Status?.select?.name!=='Active')throw Error('Quest status changed; refresh before saving');
 const r=await fetcher(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({properties:{Hero:{relation:[{id:HERO_PAGE_ID}]}}})}),p=await r.json();if(!r.ok||!p.ok)throw Error('Hero link could not be saved');
 const after=await read(),heroes=after.properties.Hero.relation;if(heroes.length!==1||!sameId(heroes[0].id,HERO_PAGE_ID))throw Error('Hero link has not been confirmed');
}
