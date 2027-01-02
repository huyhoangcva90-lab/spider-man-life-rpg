import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chooseActiveQuest, findLifeScene, indexLifeCatalog, readLiveCityCatalog } from '../js/game/life/LifeCatalogV6.mjs';
import { closedAbstinence, inspectAnkiSummary, pizzaCombo, pizzaOrder, verifiedFocusMinutes } from '../js/game/life/LifeEvidenceV6.mjs';
import { LifeSceneStateV6 } from '../js/game/life/LifeSceneStateV6.mjs';
import { fileEvidenceStore, stageLifeEvidence } from '../server/life-evidence-v6.mjs';
import { draftDailyQuests, draftSideQuest } from '../server/life-quest-draft-v6.mjs';
import { readAnkiSummary } from '../tools/life-anki-summary.mjs';
import { vignetteFor } from '../js/game/life/LifeVignettes.mjs';
import { ROOFTOP_RESTS } from '../js/game/life/LifeRooftopRest.mjs';
import { validSpriteFrame } from '../js/game/life/LifeSpriteAssets.mjs';

const snapshot = JSON.parse(await readFile(new URL('../data/life-scenes-v6.json', import.meta.url), 'utf8'));
const catalog = indexLifeCatalog(snapshot.records);
const now = new Date('2027-01-02T03:00:00Z');
const day = '2027-01-02';
const heroId = 'a'.repeat(32), habitId = 'b'.repeat(32), taskId = 'c'.repeat(32);

test('asset sheets register alias-free frame rectangles and anchors inside the source PNG', async () => {
  const url=new URL('../data/life-pixel-sprites.json',import.meta.url);
  const catalogSprites=JSON.parse(await readFile(url,'utf8'));
  const ids=new Set();
  for(const sheet of catalogSprites.sheets) {
    const png=await readFile(new URL(`../${sheet.file}`,url));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],sheet.size);
    assert.equal(png[25],6,'sheet must be RGBA PNG');
    for(const [id,frame] of Object.entries(sheet.frames)) {
      assert.equal(ids.has(id),false,id);
      ids.add(id);
      assert.ok(validSpriteFrame(frame,{width:sheet.size[0],height:sheet.size[1]}),id);
    }
  }
  assert.ok(ids.has('civilian_write')&&ids.has('prop_pizza')&&ids.has('fx_flash'));
  assert.equal(validSpriteFrame({rect:[0,0,18,9],anchor:[19,4]},{width:18,height:9}),false);
});

test('every mapped Habit previews offline and ambient art never overrides Combat', () => {
  const habits = snapshot.records.filter(record => record.kind === 'habit');
  assert.ok(habits.every(vignetteFor));
  const view = id => vignetteFor(catalog.scenes.get(id)).kind;
  assert.equal(view('habit_english_esu'), 'study');
  assert.equal(view('habit_deep_work_lab'), 'lab');
  assert.equal(view('habit_economy_laptop'), 'finance');
  assert.equal(view('habit_fashion_mirror'), 'suits');
  assert.equal(view('habit_yoga_rooftop'), 'roof');
  assert.equal(view('city_tech_crate_hunt_sm2'), 'jet');
  assert.equal(view('pizza_delivery'), 'pizza');
  assert.equal(view('city_photo_op_sm2'), 'district');
  assert.equal(view('city_cultural_museum_mission_sm2'), 'district');
  assert.equal(vignetteFor({ mode:'Combat', sceneId:'pizza_delivery', profile:'pizza' }), null);
  assert.equal(vignetteFor({ sceneId:'constructor', profile:'neutral' }), null);
  assert.equal(new Set(ROOFTOP_RESTS.map(row => row.tile)).size,4);
  for (const perch of ROOFTOP_RESTS) {
    assert.equal(vignetteFor(perch).plate,'perches');
    assert.equal(catalog.scenes.has(perch.sceneId),false);
  }
});

test('stable manifest and live city overrides handle all entries, inactive Pizza and unrecognized scenes', async () => {
  assert.equal(snapshot.records.length, 74);
  assert.equal(catalog.scenes.size, 67);
  assert.equal(catalog.city.length, 52);
  assert.equal(catalog.city.filter(row => row.mode === 'Combat').length, 17);
  const pizza = catalog.scenes.get('pizza_delivery');
  assert.equal(pizza.active, false);
  assert.throws(() => indexLifeCatalog([pizza, pizza]), /Invalid scene catalog/);
  const unknown = { id: taskId, properties: { 'Scene ID': {rich_text:[{plain_text:'original_unknown'}]},
    'Scene Mode': { select: { name:'Ambient' } }, Active: { checkbox:true } } };
  const calls = [];
  const live = await readLiveCityCatalog(catalog, async (_url, options) => {
    calls.push(JSON.parse(options.body));
    return Response.json({ ok:true, data:{ results:calls.length === 1 ? [unknown] : [], has_more:calls.length === 1, next_cursor:'second' } });
  });
  assert.equal(calls[1].start_cursor, 'second');
  assert.equal(live.city[0].profile, 'neutral');
  assert.equal(findLifeScene(catalog, { kind:'habits', record:{ sceneId:'habit_english_esu' } }).profile, 'study-room');
  assert.equal(findLifeScene(catalog, { record:{ cityActivityIds:[pizza.id] } }), undefined);
  assert.equal(chooseActiveQuest(['Side','Daily','Main'].map(type => ({id:type,record:{type,status:'Active'},presentation:{}}))).id, 'Main');
});

test('Focus checks real duration, scope and distinct Task IDs, and abstinence needs a closed day', () => {
  const task = { id:taskId, gameEnabled:true, done:true, status:'Done', startedAt:'2027-01-01T17:00:00Z', endedAt:'2027-01-01T17:30:00Z', deepWorkMinutes:20, verifiedMinutes:25 };
  assert.equal(verifiedFocusMinutes([task,task,{...task,id:'wrong',verifiedMinutes:35}], day, day, now),20);
  assert.equal(verifiedFocusMinutes([task], day, null, now),null);
  assert.equal(closedAbstinence([], [day], day, day), false);
  assert.equal(closedAbstinence(['2027-01-01'], ['2027-01-01'], '2027-01-01', day), false);
  assert.equal(closedAbstinence([], ['2027-01-01'], '2027-01-01', day), true);
});

test('Anki bridge probes protocol and deck whitelist before counting distinct Vietnam-day reviews', async () => {
  const calls = [];
  const midnight = Date.parse('2027-01-01T17:00:00Z');
  const request = async (action, params) => {
    calls.push([action, params]);
    if (action === 'version') return 6;
    if (action === 'deckNames') return ['English', 'Review'];
    return [[midnight, 1, 0, 3], [midnight + 100, 1, 0, 1], [midnight + 300, 2, 0, 4], [midnight - 1, 9, 0, 3]];
  };
  const summary = await readAnkiSummary({decks:['English','Review'], day, request, now});
  assert.deepEqual(inspectAnkiSummary(summary, now), {day, reviewedCards:2});
  assert.deepEqual(inspectAnkiSummary({...summary,date:'2027-01-01'}, now), {day:'2027-01-01', reviewedCards:2});
  assert.throws(() => inspectAnkiSummary({...summary,date:'2027-01-03'}, now), /không hợp lệ/);
  assert.equal(calls[2][1].startID, midnight - 1);
  await assert.rejects(readAnkiSummary({decks:['closed'], day, request, now}), /không tồn tại/);
});

test('staging evidence is authenticated, bounded and idempotent even for simultaneous requests', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'spider-v6-evidence-'));
  const input = { type:'Photo', ref:'photo:'+'a'.repeat(64), sourceId:taskId, occurrenceId:'day-2', idempotencyKey:'first', observedAt:'2027-01-02T01:00:00Z' };
  const options = { userId:'owned-staging', now, put:fileEvidenceStore(folder), readSource:async () => ({id:taskId, occurrenceId:'day-2', startDay:day,endDay:day, gameEnabled:true,evidenceType:'Photo'}) };
  try {
    await assert.rejects(stageLifeEvidence(input, {...options,userId:null}), {status:401});
    await assert.rejects(stageLifeEvidence({...input,observedAt:'2027-01-01T16:59:59Z'},options), {status:409});
    const [one,two] = await Promise.all([stageLifeEvidence(input, options), stageLifeEvidence({...input,idempotencyKey:'retry'},options)]);
    assert.deepEqual(one,two);
    assert.equal(one.status,'pending-review');
    assert.equal(one.verifiedAt,null);
    assert.equal((await readdir(folder)).length,1);
    await assert.rejects(stageLifeEvidence({...input,ref:'photo:'+'b'.repeat(64)}, options), {status:409});
  } finally { await rm(folder, {recursive:true,force:true}); }
});

test('Pizza, post-combat visuals and planning do not infer rewards, QA victory or duplicate activity', () => {
  const task = { id:taskId,gameEnabled:true,done:false,plannedMinutes:15 };
  const pizza = catalog.scenes.get('pizza_delivery');
  assert.equal(pizzaOrder(task,pizza).state,'disabled');
  assert.equal(pizzaOrder({...task,plannedMinutes:15.01},{...pizza,active:true}).state,'ineligible');
  const receipt = {heroId,key:'semantic',mode:'Live',status:'Applied',activity:'pizza_delivery',day,battleId:'battle',missionId:'mission',event:'Victory'};
  assert.equal(pizzaCombo([receipt,receipt,{...receipt,mode:'QA',key:'other'}],heroId,day),1);
  const engine = new LifeSceneStateV6();
  assert.equal(engine.observe({scene:{sceneId:'idle_rooftop'}}),'idle');
  assert.equal(engine.observe({scene:pizza,reducedMotion:true}),'activity');
  const scene = catalog.city.find(row => row.mode === 'Combat');
  const scope = {heroId,key:'semantic',complete:true,battleId:'battle',missionId:'mission'};
  assert.equal(engine.observe({scene,scope,receipts:[{...receipt,battleId:'old'}]}),'pre-combat');
  assert.equal(engine.observe({scene,scope,receipts:[{...receipt,mode:'QA'}]}),'pre-combat');
  assert.equal(engine.observe({scene,scope,receipts:[{...receipt,event:'Defeat'}]}),'post-combat-defeat');
  assert.equal(engine.observe({scene,scope,receipts:[receipt]}),'post-combat-victory');
  assert.equal(engine.observe({scene,scope,receipts:[receipt,{...receipt,status:'Error'}]}),'pre-combat');
  const habit={id:habitId,gameEnabled:true,priority:'High',plans:[{start:day,end:'2027-01-03',due:true,dueDate:day}]};
  const options={day,heroId,habits:[habit,habit],existing:[],catalogComplete:true};
  const [draft] = draftDailyQuests(options);
  assert.equal(draftDailyQuests(options).length,1);
  assert.equal(draft.rewardReady,false);
  assert.equal(draftDailyQuests({...options,existing:[{heroId,day,habitIds:[habitId]}]}).length,0);
  assert.equal(draftDailyQuests({...options,habits:[{...habit,priority:'Medium'}]}).length,0);
  assert.equal(draftSideQuest({...task,repeats:true},{heroId,day,knownRewardKeys:new Set()}),null);
  assert.equal(draftSideQuest({...task,canonicalHabitId:habitId},{heroId,day,knownRewardKeys:new Set([draft.rewardKey])}),null);
});
