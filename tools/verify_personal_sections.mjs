import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
const results=[];await fs.mkdir('output/personal-sections',{recursive:true});
try{
 for(const width of [1280,390]){
  const context=await browser.newContext({viewport:{width,height:900}});
  await context.addInitScript(()=>localStorage.setItem('life_reset_notion_cache_v1',JSON.stringify({habits:[{id:'notion_test',rawId:'test',title:'Đọc sách mỗi ngày'}],quests:[{id:'quest',title:'Giao nhiệm vụ từ agent',type:'Daily',status:'Active'}],remoteHabitHistory:{}})));
  await context.route('**/api/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"ok":false,"connected":false}'}));
  await context.route('https://fonts.googleapis.com/**',r=>r.abort());
  await context.route('https://gambit-d9b.pages.dev/field/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Time fixture</title><p>Lịch giờ</p>'}));
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.SPIDER_BASE_URL||'http://127.0.0.1:4187')+'/?intro=0',{waitUntil:'domcontentloaded'});
  await page.locator('.game-primary-nav [data-game-section="HABITS"]').click();
  const personal=page.frameLocator('.habit-app-frame');
  await personal.getByRole('heading',{name:'Habits',exact:true}).waitFor();
  assert.equal(await personal.locator('.habit-row').count(),1);assert.equal(await personal.locator('.quest-card-wide').count(),0);
  await page.screenshot({path:`output/personal-sections/habit-${width}.png`});
  await page.locator('.game-primary-nav [data-game-section="QUESTS"]').click();
  await personal.getByRole('heading',{name:'Nhiệm vụ',exact:true}).waitFor();
  await personal.locator('.quest-card-wide').waitFor();
  const questText=await personal.locator('#app').innerText();assert.match(questText,/Giao nhiệm vụ từ agent/);assert.doesNotMatch(questText,/Đọc sách mỗi ngày/);
  await page.screenshot({path:`output/personal-sections/quest-${width}.png`});
  await page.locator('.game-primary-nav [data-game-section="HERO"]').click();
  await page.locator('[data-hero-portrait]').waitFor();await page.waitForTimeout(150);await page.screenshot({path:`output/personal-sections/hero-${width}.png`});
  const time=page.locator('.game-primary-nav [data-primary-app="timetable"]');
  assert.equal(await time.innerText(),'TIME');await time.click();
  const frame=page.locator('[data-field-app-frame]');await frame.waitFor();
  assert.match(await frame.getAttribute('src'),/life-reset\/time\/index.html/);
  assert.equal(await time.getAttribute('aria-current'),'page');assert.match(page.url(),/spiderApp=timetable/);
  await page.frameLocator('[data-field-app-frame]').locator('.sg-clock').waitFor();await page.locator('.spider-field-app-loading').waitFor({state:'hidden'});assert.ok((await frame.boundingBox()).height>400);await page.waitForTimeout(800);await page.screenshot({path:`output/personal-sections/time-${width}.png`});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
  results.push({width,habitList:true,questsExcludeHabits:true,timeOpensCalendar:true,errors});await context.close();
 }
 console.log(JSON.stringify({passed:true,results}));
}finally{await browser.close();}
