export const SAMPLE_MARKER=/^\[SPIDER_QUEST_SAMPLE_V1:[A-Z]+\]\s*/;
export function isQuestSample(q){
 return SAMPLE_MARKER.test(String(q.description||''))||/^\s*\[(?:TEST|QA|SAMPLE|DEMO)\](?:\s|$)/i.test(q.title||q.name||'');
}
const localDay=value=>{
 if(!value)return null;
 if(/^\d{4}-\d{2}-\d{2}$/.test(value))return value;
 const d=new Date(value);return Number.isFinite(+d)?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(d):null;
};
export function questFlowBucket(q,today){
 if(isQuestSample(q))return 'samples';
 if(q.done||q.status==='Complete')return 'done';
 if(q.status==='Available')return 'available';
 if(q.status==='Locked')return 'locked';
 if(q.status==='Failed')return 'review';
 if(q.status!=='Active')return 'review';
 const scheduled=localDay(q.scheduledDate)||localDay(q.dueDate);
 if(q.type==='Daily'&&scheduled&&scheduled<today)return 'past-daily';
 return scheduled&&scheduled>today?'upcoming':'today';
}
export function compareQuestPriority(a,b,today){
 const rank=q=>{const due=localDay(q.dueDate);return due&&due<today?0:due===today?1:q.type==='Daily'?2:3;};
 return rank(a)-rank(b)||String(a.dueDate||a.scheduledDate||'9999').localeCompare(String(b.dueDate||b.scheduledDate||'9999'))||String(a.title||'').localeCompare(String(b.title||''));
}
