import {questFocusView} from './quest-focus-view.mjs?build=quest-art-15';
import {questMetrics} from './quest-metrics.mjs';
import {questBoardItems,safeQuestArt} from './quest-board.mjs?build=focus-5';
import {dailyQuestGoals} from './quest-daily-view.mjs?build=focus-5';
import {activityArt,questArtKey} from '../js/habit-art.mjs?build=focus-5';
import {SAMPLE_MARKER,isQuestSample} from './quest-flow.mjs?build=quest-art-15';
const questScenes={
 language:'esu-study',science_lab:'science-lab',recovery:'queens-recovery',
 stretch:'roof-training',gym:'roof-training',patrol:'queens-patrol',
 chinatown:'chinatown-patrol',community:'community',workshop:'workshop',
 side_project:'workshop',default:'queens-patrol'
};
const GROUPS=[['all','Tất cả'],['main','Main'],['side','Side'],['daily','Daily'],['npc','NPC'],['challenge','Thử thách']];
const SAMPLE=SAMPLE_MARKER;
export const questBrief=q=>String(q.description||'').replace(SAMPLE,'')
 .replace(/\s*\[HERMES_DAILY_V1:\d{4}-\d{2}-\d{2}:[a-f0-9]{32}\]/gi,'')
 .replace(/\s*Nguồn Habit:\s*[a-f0-9-]{32,36}\.\s*/gi,' ')
 .replace(/\s*Planner hiện tại:\s*(?:[a-f0-9-]{32,36}\s*;?\s*)+\.\s*/gi,' ').trim();
export const isSampleQuest=isQuestSample;
export function quest66Category(q){return ({Main:'main',Side:'side',Daily:'daily',NPC:'npc',Challenge:'challenge'})[q.type]||'side';}
export function quest66Bucket(q){return q.done?'done':q.status==='Locked'?'locked':q.status==='Failed'?'review':'todo';}
export function quest66Art(q){
 const cover=safeQuestArt(q.imageUrl,'');
 const key=questArtKey(q);
 const fallback=questScenes[key]?'/life-reset/assets/quest-art-v2/'+questScenes[key]+'.webp':activityArt(key);
 if(!cover)return fallback;
 const url=new URL(cover);
 const legacyCover=url.hostname==='spider.huykl.id.vn'&&(
  /^\/life-reset\/assets\/images\/\w+_bg_(?:men|women)_2025\.webp$/.test(url.pathname)||
  /^(?:\/life-reset\/assets\/(?:peter-life-v3|quest-covers)\/|\/assets\/spider_suits\/renders\/vintage_comic_book_suit_render\.png$)/.test(url.pathname)
 );
 return legacyCover?fallback:cover;
}
export function quest66Objectives(q){return [q.focusTarget>0?{icon:'timer',label:`${q.focusTarget} min`}:null,q.streakTarget>0?{icon:'fire',label:`Streak ${q.streakTarget} days`}:null,(q.habitIds||[]).length?{icon:'habit',label:`${q.habitIds.length} habits`}:null,(q.taskIds||[]).length?{icon:'tasks',label:`${q.taskIds.length} tasks`}:null].filter(Boolean);}
export function quest66View(args){return questFocusView({...args,category:quest66Category,bucket:quest66Bucket,art:quest66Art});}
