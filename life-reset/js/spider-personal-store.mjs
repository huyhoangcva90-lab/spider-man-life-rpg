import { queryAllNotionPages, normalizeNotionPage, normalizeNotionCatalogPage, NOTION_GAME_DATABASES } from '../../js/integrations/notion/NotionGameData.js?build=real-quest-google-1';
import { readDailyHabitHistory, recordedHabitDays, HABIT_PLANNER_DATABASE_ID, normalizeHabitPlan } from '../../js/integrations/notion/NotionHabitHistory.mjs';
import { createSessionReader } from './session-reader.mjs';
import { pendingHabitActions, saveHabitAction, settleHabitAction } from './habit-actions.mjs';
import { vietnamDay } from './personal-progress.mjs';
import {linkGambitSession} from '../../js/integrations/GambitSessionLink.mjs';

export const PERSONAL_CACHE_KEY = 'life_reset_notion_cache_v1';
export const LEGACY_STATE_KEY = 'life_reset_screenshot_v5';
const read = (storage,key) => { try { const value=JSON.parse(storage.getItem(key)||'null');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}; } catch { return {}; } };
export const cleanId = value => String(value||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();

// Shared with the previous Life 66 screen: caches are observations, never write authority.
export class SpiderPersonalStore {
  constructor({fetcher=globalThis.fetch.bind(globalThis),storage=globalThis.localStorage,onChange=()=>{},onSaved=()=>{},sessionReader,view,readOnly=false,linkSession=()=>typeof window!=='undefined'?linkGambitSession():Promise.resolve(false)}={}) {
    this.fetcher=fetcher; this.storage=storage; this.onChange=onChange; this.onSaved=onSaved;
    this.sessionReader=sessionReader||createSessionReader(fetcher);
    this.linkSession=linkSession;
    this.view=view;
    this.readOnly=readOnly;
    this.busy=new Set(); this.writable=new Set(); this.readable=new Set(); this.connected=false; this.loading=false;
    this.revision=0; this.request=0; this.status='Checking Notion session…'; this.data=read(storage,PERSONAL_CACHE_KEY);
    for(const kind of ['habits','tasks','activeQuests','habitPlans','quests'])this.data[kind]=Array.isArray(this.data[kind])?this.data[kind].filter(item=>item&&typeof item==='object'&&!Array.isArray(item)):[];
    this.inFlight=null;this.inFlightRevision=null;this.refreshAfterFlight=false;this.cacheWarning='';
  }
  notify(){this.onChange(this);}
  persist(){try{this.storage.setItem(PERSONAL_CACHE_KEY,JSON.stringify({...read(this.storage,PERSONAL_CACHE_KEY),...this.data}));this.cacheWarning='';return true;}catch{this.cacheWarning='Chưa lưu được bản ngoại tuyến trên thiết bị.';return false;}}
  days(habit){return recordedHabitDays(habit,this.data.remoteHabitHistory,read(this.storage,LEGACY_STATE_KEY).notionHistory);}
  checked(habit,day=vietnamDay()){return this.days(habit).includes(day);}
  quests(){return [...this.data.tasks.map(q=>({...q,kind:'masterCalendar'})),...this.data.activeQuests.map(q=>({...q,kind:'activeQuests',date:q.dueDate}))];}
  pending(){return this.readOnly?[]:pendingHabitActions(this.storage);}
  refresh({force=false}={}){
    if(this.inFlight){if(force||this.inFlightRevision!==this.revision)this.refreshAfterFlight=true;return this.inFlight;}
    this.inFlight=(async()=>{do{this.refreshAfterFlight=false;this.inFlightRevision=this.revision;await this.readCycle();}while(this.refreshAfterFlight);})().finally(()=>{this.inFlight=null;this.inFlightRevision=null;});
    return this.inFlight;
  }
  async readCycle(){
    const request=++this.request, revision=this.revision; this.loading=true; this.writable.clear();this.readable.clear();this.notify();
    try {
      let session=await this.sessionReader({force:true});
      if(!session?.connected&&await this.linkSession())session=await this.sessionReader({force:true});
      if(request!==this.request)return;
      this.configured=session?.configured;this.connected=!!session?.connected;
      if(!this.connected)throw Error('Dùng kết nối Gambit / Notion hiện có để tải dữ liệu.');
      const specs=[['habits',NOTION_GAME_DATABASES.habits],['tasks',NOTION_GAME_DATABASES.masterCalendar],['activeQuests',NOTION_GAME_DATABASES.activeQuests],['profile',NOTION_GAME_DATABASES.heroProfile],['habitPlans',HABIT_PLANNER_DATABASE_ID],['quests',NOTION_GAME_DATABASES.quests]].filter(([kind])=>
        this.view==='quests'?['quests','habits','habitPlans'].includes(kind):this.view==='habits'?kind==='habits'||kind==='habitPlans':true);
      const next={...this.data},errors=[];const writable=new Set(),readable=new Set();
      const current=()=>request===this.request&&revision===this.revision;
      const publish=()=>{if(current()){this.data={...next};this.writable=new Set(writable);this.readable=new Set(readable);this.persist();this.notify();}};
      // Show each collection as soon as it arrives. Slow calendars/history must not hide Habits.
      const results=await Promise.allSettled(specs.map(async([kind,id])=>{
        const pages=await queryAllNotionPages(id,this.fetcher);if(!current())return;
        if(kind==='habits'){next.habits=pages.filter(p=>!p.archived&&!p.in_trash).map(p=>{const h=normalizeNotionPage(p,'habits');return {...h,rawId:h.id,id:'notion_'+h.id};});next.habitsLoadedAt=new Date().toISOString();}
        else if(kind==='profile'){const p=pages.map(normalizeNotionCatalogPage)[0];next.heroXp=typeof p?.Exp==='number'?p.Exp:null;}
        else if(kind==='habitPlans')next.habitPlans=pages.map(normalizeHabitPlan).filter(p=>!p.archived);
        else {next[kind]=pages.filter(p=>!p.archived&&!p.in_trash).map(p=>normalizeNotionPage(p,kind==='tasks'?'masterCalendar':kind));writable.add(kind==='tasks'?'masterCalendar':kind);}
        readable.add(kind==='tasks'?'masterCalendar':kind);
        this.status='Syncing Notion…';publish();
        if(kind==='habits'&&this.view!=='quests'){
          try {const history=await readDailyHabitHistory(next.habits.map(h=>h.rawId),this.fetcher);if(!current())return;next.remoteHabitHistory=history;next.habitHistorySyncedAt=new Date().toISOString();next.habitSyncedAt=next.habitHistorySyncedAt;writable.add('habits');readable.add('habitHistory');publish();}
          catch{errors.push('lịch sử Habit');}
          const badHabits = next.habits.filter(habit => habit.category === 'Bad Habit');
          if (badHabits.length) {
            try {
              const history = await readDailyHabitHistory(badHabits.map(habit => habit.rawId), this.fetcher, 'Abstinence Habits');
              if (!current()) return;
              next.remoteAbstinenceHistory = history;
              readable.add('abstinenceHistory');
              publish();
            } catch { errors.push('lịch sử ngày kiềm chế'); }
          }
        }
      }));
      results.forEach((r,i)=>{if(r.status==='rejected')errors.push(specs[i][0]);});
      if(request!==this.request||revision!==this.revision)return;
      if(results.every(r=>r.status==='rejected'))throw Error('Chưa tải được dữ liệu Notion. Bản lưu vẫn được giữ.');
      next.syncedAt=new Date().toISOString();this.data=next;this.writable=writable;this.readable=readable;
      this.persist();
      this.status=errors.length?'Partially synced · Not loaded: '+errors.join(', '):'Notion updated · '+new Date().toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'});
      if(this.cacheWarning)this.status+=' · '+this.cacheWarning;
    } catch(error){if(request===this.request){this.writable.clear();this.readable.clear();this.status=error.message;}}
    finally{if(request===this.request){this.loading=false;this.notify();}}
  }
  async connect(accessCode){const r=await this.fetcher('/api/notion-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({accessCode})});if(!r.ok)throw Error('Chưa mở được kết nối. Kiểm tra mật khẩu Gambit đang dùng.');await this.refresh();}
  async setHabit(habit,checked){
    if(this.readOnly)return false;
    const id=habit.rawId||habit.id, key='habit:'+cleanId(id);if(this.busy.has(key)||!this.writable.has('habits'))return false;
    this.busy.add(key);this.revision++;this.notify();let saved=false;
    try {
      let action;try{action=saveHabitAction({id:crypto.randomUUID(),habitId:id,day:vietnamDay(),checked,expectedEditedAt:habit.editedAt},this.storage);}catch{throw Error('Chưa lưu được yêu cầu trên thiết bị. Chưa gửi thay đổi tới Notion.');}
      if(action.status==='review'||action.checked!==checked||action.day!==vietnamDay()){
        settleHabitAction(action.id,true,this.storage);throw Error('Có thao tác cũ cần xem lại; chưa ghi thêm.');
      }
      const r=await this.fetcher('/api/habit-check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)}),p=await r.json();
      if(!r.ok||!p.ok){if(r.status===409)settleHabitAction(action.id,true,this.storage);throw Error(p.partial?'Daily đã ghi, dấu Today chưa xác nhận. Dùng Thử gửi lại để hoàn tất.':p.error||'Chưa xác nhận lưu Habit.');}
      settleHabitAction(action.id,false,this.storage);habit.editedAt=p.data?.editedAt||habit.editedAt;habit.today=checked;habit.done=checked;
      const days=new Set(this.days(habit));checked?days.add(vietnamDay()):days.delete(vietnamDay());this.data.remoteHabitHistory||={};this.data.remoteHabitHistory[cleanId(id)]=[...days].sort();
      this.persist();this.onSaved({kind:'habits',id,checked});saved=true;
    }catch(e){this.status=e.message;this.notify();}
    finally{this.busy.delete(key);if(saved)await this.refresh();else this.notify();}return saved;
  }
  async setQuest(quest,checked){
    if(this.readOnly||quest.kind==='quests')return false;
    const key='quest:'+cleanId(quest.id);if(this.busy.has(key)||!this.writable.has(quest.kind))return false;
    this.busy.add(key);this.revision++;this.notify();let saved=false;
    try{
      const property=quest.kind==='activeQuests'?'Completed':'Done';
      const r=await this.fetcher('/api/notion?path='+encodeURIComponent('/v1/pages/'+cleanId(quest.rawId||quest.id)),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({properties:{[property]:{checkbox:checked}}})});
      const p=await r.json();if(!r.ok||!p.ok)throw Error(p.error||'Chưa xác nhận lưu Quest.');
      const confirmation=await this.fetcher('/api/notion?path='+encodeURIComponent('/v1/pages/'+cleanId(quest.rawId||quest.id)),{cache:'no-store'});
      const confirmed=await confirmation.json();
      if(!confirmation.ok||!confirmed.ok||cleanId(confirmed.data?.id)!==cleanId(quest.rawId||quest.id)||confirmed.data?.properties?.[property]?.type!=='checkbox'||confirmed.data.properties[property].checkbox!==checked){
        throw Error('Đã gửi yêu cầu nhưng chưa xác nhận được Quest từ Notion. Làm mới để kiểm tra trước khi thao tác tiếp.');
      }
      const original=(quest.kind==='activeQuests'?this.data.activeQuests:this.data.tasks).find(q=>q.id===quest.id);if(original)original.done=checked;
      this.persist();this.onSaved({kind:quest.kind,id:quest.id,checked});saved=true;
    }catch(e){this.writable.delete(quest.kind);this.status=e.message;this.notify();}finally{this.busy.delete(key);if(saved)await this.refresh();else this.notify();}return saved;
  }
  async retryHabits(){for(const a of this.pending().filter(a=>a.status==='pending')){const h=this.data.habits.find(h=>cleanId(h.rawId)===cleanId(a.habitId));if(h)await this.setHabit(h,a.checked);}}
  async acceptQuest(id){
    if(this.readOnly)return false;
    const q=this.data.quests.find(q=>q.id===id),key='quest:'+cleanId(id);
    if(!q||q.done||q.status!=='Available'||!this.writable.has('quests')||this.busy.has(key))return false;
    this.busy.add(key);this.revision++;this.notify();let saved=false;
    try{
      const url='/api/notion?path='+encodeURIComponent('/v1/pages/'+cleanId(id));
      const before=await this.fetcher(url,{cache:'no-store'}),read=await before.json();
      const parent=read.data?.parent;
      if(!before.ok||!read.ok||cleanId(read.data?.id)!==cleanId(id)||read.data.archived||read.data.in_trash||cleanId(parent?.database_id)!==cleanId(NOTION_GAME_DATABASES.quests)||read.data.properties?.Status?.select?.name!=='Available'||normalizeNotionPage(read.data,'quests').done)throw Error('Quest đã đổi trong Notion; hãy làm mới.');
      const r=await this.fetcher(url,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({properties:{Status:{select:{name:'Active'}}}})}),p=await r.json();
      if(!r.ok||!p.ok)throw Error('Chưa nhận được nhiệm vụ trong Notion.');
      const after=await this.fetcher(url,{cache:'no-store'}),confirmed=await after.json();
      if(!after.ok||!confirmed.ok||cleanId(confirmed.data?.id)!==cleanId(id)||confirmed.data.properties?.Status?.select?.name!=='Active')throw Error('Chưa xác nhận trạng thái Quest; hãy làm mới.');
      saved=true;this.onSaved({kind:'quests',id,status:'Active'});
    }catch(e){this.writable.delete('quests');this.status=e.message;}
    finally{this.busy.delete(key);if(saved)await this.refresh();else this.notify();}return saved;
  }
  discardReviewed(){for(const a of this.pending().filter(a=>a.status==='review'))settleHabitAction(a.id,false,this.storage);this.notify();}
}
