import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {NOTION_GAME_DATABASES as DB} from '../js/integrations/notion/NotionRecords.mjs';
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
const title=text=>({type:'title',title:[{plain_text:text}]}),select=name=>({type:'select',select:{name}});
const rows=[['Available real','Available','Main'],['[TEST] Sample','Active','Main'],['Future real','Active','Main']].map(([name,status,type],i)=>({id:String(i+1).repeat(32),parent:{database_id:DB.quests},properties:{Quest:title(name),Status:select(status),Type:select(type),'Target Amount':{number:10},'Current Amount':{number:0},...(i===2?{Date:{date:{start:'2099-01-01'}}}:{})}}));
try{
 const page=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Ho_Chi_Minh'}),writes=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://fonts.googleapis.com/**',r=>r.abort());
 await page.route('**/api/**',r=>{
  const req=r.request(),url=new URL(req.url()),path=url.searchParams.get('path')||'',send=p=>r.fulfill({contentType:'application/json',body:JSON.stringify(p)});
  if(url.pathname==='/api/notion-session')return send({ok:true,connected:true,configured:true});
  if(url.pathname==='/api/quest')return send({ok:true,quantity:{target:10,current:0,unit:'minutes'},checks:[{key:'quantity',verified:false},{key:'focus',verified:false}],manualFocusAllowed:true});
  if(url.pathname==='/api/notion'){
   const row=rows.find(q=>path.endsWith('/'+q.id));
   if(req.method()==='PATCH'){const patch=JSON.parse(req.postData());writes.push(patch);Object.assign(row.properties,patch.properties);return send({ok:true,data:row});}
   if(row)return send({ok:true,data:row});
   return send({ok:true,data:{results:path.includes(DB.quests)?rows:[],has_more:false}});
  }
  return send({ok:true});
 });
 await page.goto((process.env.SPIDER_BASE_URL||'http://127.0.0.1:4200')+'/life-reset/personal/index.html?tab=quests');
 await page.getByRole('button',{name:'Browse available quests'}).waitFor();
 assert.equal(await page.locator('[data-quest-id]').count(),0);
 for(const [bucket,expected]of [['samples','[TEST] Sample'],['upcoming','Future real'],['available','Available real']]){
  await page.locator('.quest-view-picker summary').click();
  await page.locator(`[data-bucket="${bucket}"]`).click();
  assert.deepEqual(await page.locator('.quest-name').allTextContents(),[expected]);
 }
 await page.getByRole('button',{name:'Available real',exact:true}).click();
 assert.equal(await page.locator('[name=amount]').count(),0);
 await page.getByRole('button',{name:'Close details'}).click();assert.equal(writes.length,0);
 await page.locator('[data-quest-accept]').click();await page.locator('#detail [name=amount]').waitFor();
 assert.equal(await page.locator('[data-bucket="today"]').getAttribute('aria-pressed'),'true');
 assert.equal(await page.locator('dialog[open]').count(),1);
 assert.deepEqual(writes,[{properties:{Status:{select:{name:'Active'}}}}]);
 await page.locator('[name=amount]').fill('10');assert.equal(await page.locator('[data-submit]').isDisabled(),true);
 await page.locator('[name=focus]').check();assert.equal(await page.locator('[data-submit]').isEnabled(),true);
 await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.equal(writes.length,1);
 await page.getByRole('button',{name:'Available real',exact:true}).click();await page.locator('#detail [name=amount]').waitFor();
 assert.equal(await page.locator('[name=amount]').inputValue(),'0');
 await page.getByRole('button',{name:'Cancel',exact:true}).click();assert.deepEqual(errors,[]);
 console.log(JSON.stringify({passed:true,todayFirst:true,samplesSeparated:true,upcomingSeparated:true,acceptConfirmed:true,inlineDetail:true,completionGated:true,cancelWrites:0}));
}finally{await browser.close();}
