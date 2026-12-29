import {companionMarkup,createCompanion} from './miss-minutes/companion.mjs?build=time-reactions-6';
import {createTvaKit} from './tva-kit/kit.mjs?build=time-shell-7';
import {activityPhase,activityReactions} from './activity-feedback.mjs?build=time-reactions-6';
import {readDailySleep} from './notion-sleep.mjs?build=time-fit-11';
import {activityPaths} from './activity-style.mjs?build=time-layer-9';
import { $, esc, icon, read, write, toast, dialog } from "./common.js?build=time-layer-9";
import {
  key,
  time,
  stamp,
  times,
  expand,
  unionMinutes,
  rollingRange,
  laneEvents,
  dialEventLanes,
  firstFreeHour,
  validEvent,
} from "./calendar-model.mjs?build=time-fit-11";

import {routineEvents,mergeEvents} from './spider-calendar-sources.mjs?build=time-layer-9';
import {calendarDays,readGoogleCalendar,selectedCalendarIds,googleCreateUrl} from './google-calendar.mjs?build=time-layer-9';
import {linkGambitSession} from '../../js/integrations/GambitSessionLink.mjs';
const storage = "spider_sectograph_v1",
  now = new Date(),
  palette = ["#009a3d", "#f45a47", "#a159d5", "#54a9f1", "#f3b82b", "#ef7b30"];
const s = read(storage, {
  mode: 24,
  theme: "light",
  date: key(now),
  events: [],
});
s.date=key(now);
s.settings ??= {
  minuteHand: true,
  scales: true,
  freeIntervals: true,
  rounded: 3,
  opacity: 0.9,
  noonTop: false,
  fullDay: false,
  hiddenCalendars: [],
};
for (const [k, v] of Object.entries({
  minuteHand: true,
  scales: true,
  freeIntervals: true,
  rounded: 3,
  opacity: 0.9,
  noonTop: false,
  fullDay: false,
  hiddenCalendars: [],
}))
  s.settings[k] ??= v;
s.events.forEach((e) => {
  e.endDate ??= e.date;
  e.repeat ??= "None";
  e.allDay ??= false;
});
let screen = "main",
  month = new Date(s.date + "T12:00:00"),
  scrub = null,
  draft = null,
  editing = null,
  importWarning = "";
let sources={google:[],notion:[],routine:[],calendars:[],googleConnected:false,status:'Đang đọc nguồn lịch…',loading:false,date:null,request:0};
let sleepRecord={state:'loading'},sleepCache=new Map();
const missMinutes=createCompanion({visible:timeSurfaceVisible,onInteract:node=>tvaKit.feedback('key',node)});
const tvaKit=createTvaKit({visible:timeSurfaceVisible});
let renderedTimeScope;
let activityTimer,activitySnapshot=null;
function timeFeedback(name,target){
 const motion={open:'waiting',close:'review',key:'review',scan:'running',confirm:'waving',warning:'failed'}[name];
 if(motion)missMinutes.play(motion,{duration:name==='scan'?900:name==='confirm'?1700:1300});
 tvaKit.feedback(name,target);
}
function activityFeedback(phase,target){
 const reaction=activityReactions[phase];
 missMinutes.play(reaction.motion,{duration:2200});
 tvaKit.feedback(reaction.cue,target);
}
function updateActivityFeedback({announce=false}={}){
 clearTimeout(activityTimer);
 if(!timeSurfaceVisible()){activitySnapshot=null;return;}
 const now=Date.now(),today=key(new Date(now));
 const events=expand(all(),stamp(today),stamp(today)+86400000).filter(e=>!e.routine&&!e.allDay&&e.b>e.a);
 const current=events.filter(e=>e.a<=now&&now<e.b).sort((a,b)=>b.a-a.a||a.id.localeCompare(b.id))[0];
 const next=events.filter(e=>e.a>now).sort((a,b)=>a.a-b.a)[0];
 const eligible=screen==='main'&&s.date===today&&scrub===null&&!sources.loading&&sources.googleConnected;
 const identity=current?`${current.id}:${current.a}`:'';
 const detail=$('#sg-event-detail');
 if(eligible){
   const copy=$('.tva-operator-copy p');
   if(copy)copy.textContent=current?'Active · '+current.name:next?'Next · '+next.name:'No more timed events today.';
   const summary={day:today,current:current?{name:eventDisplayName(current),start:current.start,end:current.end,b:current.b}:null,next:next?{name:eventDisplayName(next),start:next.start,end:next.end,a:next.a}:null};
   try{localStorage.setItem('spider_time_ticker_v1',JSON.stringify(summary));}catch{}
   if(parent!==window)parent.postMessage({type:'spider:time-summary',summary},location.origin);
   if(announce&&activitySnapshot?.day===today&&activitySnapshot.identity!==identity&&!document.querySelector('dialog[open]')){
     if(current)activityFeedback('active',$('.tva-operator'));
     else if(activitySnapshot.identity)activityFeedback('ended',$('.tva-operator'));
   }
   activitySnapshot={day:today,identity};
 }else if(!sources.loading)activitySnapshot=null;
 if(detail.open)updateEventDetail({announce});
 const boundaries=events.flatMap(e=>[e.a,e.b]);
 if(detail.open&&detailedEvent){const t=times(detailedEvent);boundaries.push(t.start,t.end);}
 const nextBoundary=Math.min(...boundaries.filter(t=>t>now));
 if(Number.isFinite(nextBoundary)&&nextBoundary-now<=30000){
   activityTimer=setTimeout(()=>{updateAgendaPhases();updateActivityFeedback({announce:true});if(screen==='main'&&scrub===null)refreshClock();},Math.max(20,nextBoundary-now+20));
 }
}
let calendarConfig;try{calendarConfig=JSON.parse(localStorage.getItem('notionKingGoogleCalendar')||'{}');}catch{calendarConfig={};}
const save = () => write(storage, s),
  all = () =>
    mergeEvents(sources.google, sources.routine);
const fmt = (n) => {
  const m = Math.round(n / 60000);
  return (
    `${Math.floor(m / 60) ? Math.floor(m / 60) + "h " : ""}${m % 60 ? (m % 60) + "m" : ""}`.trim() ||
    "0m"
  );
};
function anchor() {
  if (scrub !== null) return scrub;
  const d = new Date(),
    chosen = new Date(s.date + "T00:00:00");
  chosen.setHours(d.getHours(), d.getMinutes(), d.getSeconds());
  return +chosen;
}
const point = (angle, r) => [
  240 + Math.sin(angle) * r,
  240 - Math.cos(angle) * r,
];
const angle = (t) => {
  const d = new Date(t),
    minutes = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
  return (
    (minutes / (s.mode * 60)) * Math.PI * 2 +
    (s.settings.noonTop && s.mode === 24 ? Math.PI : 0)
  );
};
function arc(a, b, inner, outer, round = s.settings.rounded) {
  return globalThis.d3
    .arc()
    .innerRadius(inner)
    .outerRadius(outer)
    .cornerRadius(round)({ startAngle: a, endAngle: b });
}
function visibleEvents(from, to) {
  let events = all();
  if (draft && validEvent(draft)) {
    events = events.filter((e) => e.id !== editing);
    events = [...events, { ...draft, id: "draft-preview" }];
  }
  return expand(events, from, to);
}
const eventDisplayName=event=>event.eventIcon
  ?event.name.replace(/^[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200D\uFE0F]+\s*/u,'')||event.name
  :event.name;
function clock() {
  const t = anchor(),
    [from, to] = rollingRange(t, s.mode, s.settings.fullDay),
    span = s.mode * 3600000,
    visible = visibleEvents(from, to).filter(event=>!event.allDay),
    startOfDay = stamp(s.date),
    timed = visible.filter(event=>!event.routine).flatMap(event=>{
      const sleep=event.eventIcon==='sleep';
      const a=Math.max(from,event.a,sleep?startOfDay:-Infinity);
      const b=Math.min(to,event.b,sleep?startOfDay+86400000:Infinity);
      return b<a||sleep&&b===a?[]:[{...event,a,b}];
    }),
    bands = dialEventLanes(timed),
    events = [...bands.filter(e=>e.eventIcon==='sleep'),...bands.filter(e=>e.eventIcon!=='sleep'),...visible.filter(e=>e.routine)],
    a = angle(t);
  let content = '<defs><linearGradient id="sleep-night" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#232c57"/><stop offset="1" stop-color="#8a72b4"/></linearGradient><pattern id="sleep-stars" width="26" height="29" patternUnits="userSpaceOnUse"><circle cx="5" cy="6" r=".8" fill="#fff2c4"/><path d="M19 17v4m-2-2h4" stroke="#ded4f4" stroke-width=".7"/></pattern></defs><circle cx="240" cy="240" r="203" fill="var(--surface)"/>';
  if(s.mode===24&&sleepRecord.state==='recorded'){
    for(const {start,end,a:bedtime,b:wakeup} of sleepRecord.segments){
      const a=angle(start),b=a+(end-start)/86400000*Math.PI*2;
      const shape=arc(a,b,64,175,5);
      content+=`<g class="sg-sleep-orbit" role="img" aria-label="Giấc ngủ đã ghi trong Daily"><title>${sleepRange(start,end)} · Daily Notion · ${time(new Date(bedtime))}–${time(new Date(wakeup))}</title><path transform="translate(240 240)" d="${shape}" fill="url(#sleep-night)"/><path transform="translate(240 240)" d="${shape}" fill="url(#sleep-stars)"/></g>`;
    }
  }
  if (s.settings.scales) {
    const count = s.mode >= 12 ? 60 : 48;
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2,
        p1 = point(theta, 203),
        p2 = point(theta, i % 5 === 0 ? 211 : 207);
      content += `<path class="tick ${i % 5 === 0 ? "major" : ""}" d="M ${p1} L ${p2}"/>`;
    }
  }
  const labelCount = s.mode === 24 ? 24 : s.mode === 12 ? 12 : s.mode * 2;
  let hourLabels='',eventLabels='';
  for (let i = 0; i < labelCount; i++) {
    const theta = (i / labelCount) * Math.PI * 2,
      p = point(theta, 184);
    let label =
      s.mode === 24 ? i : s.mode === 12 ? i || 12 : (i * s.mode) / labelCount;
    if (s.settings.noonTop && s.mode === 24) label = (i + 12) % 24;
    hourLabels += `<text class="hour-label" x="${p[0]}" y="${p[1]}">${label}</text>`;
  }
  if (s.settings.freeIntervals) {
    let end = from;
    const occupied = events
      .filter((e) => !e.allDay && !e.routine)
      .map((e) => ({ a: Math.max(from, e.a), b: Math.min(to, e.b) }))
      .filter((e) => e.b > e.a)
      .sort((a, b) => a.a - b.a);
    for (const e of [...occupied, { a: to, b: to }]) {
      if (e.a - end > 20 * 60000) {
        const mid = end + (e.a - end) / 2,
          p = point(angle(mid), 219);
        // Keep optional gap metadata clear of the side scrub controls.
        if(Math.abs(Math.cos(angle(mid)))>.22)content += `<text class="free-label" x="${p[0]}" y="${p[1]}">${fmt(e.a - end)}</text>`;
      }
      end = Math.max(end, e.b);
    }
  }
  for (const e of events) {
    const start = Math.max(from, e.a), end = Math.min(to, e.b);
    if (end < start) continue;
    const isCurrent=start<=Date.now()&&Date.now()<end,isPast=end<=Date.now();
    const startAngle = angle(start),
      endAngle = startAngle + ((end - start) / span) * Math.PI * 2,
      color = /^#[\da-f]{6}$/i.test(e.color) ? e.color : palette[0],
      band = 113 / (e.laneCount || 1),
      outer = e.routine ? 212 : 176 - (e.lane||0) * band,
      inner = e.routine ? 206 : outer - band + (e.laneCount>1?Math.min(3,band/5):0);
    if (end === start) {
      const p1 = point(startAngle, inner),
        p2 = point(startAngle, outer);
      content += `<path d="M ${p1} L ${p2}" stroke="${color}" stroke-width="3" data-event="${e.id}" tabindex="0" role="button" aria-label="${esc(e.name)}"/>`;
      continue;
    }
    content += `<path class="sector ${isCurrent?'is-current':isPast?'is-past':'is-upcoming'}" transform="translate(240 240)" d="${arc(startAngle, endAngle, inner, outer)}" fill="${isPast?'#'+[1,3,5].map(i=>Math.round(parseInt(color.slice(i,i+2),16)*.5).toString(16).padStart(2,'0')).join(''):color}" opacity="${isCurrent?1:isPast?.85:s.settings.opacity}" data-event="${e.id}" tabindex="0" role="button" aria-label="Details ${esc(e.name)} ${e.start} to ${e.end}"><title>${esc(e.name)} ${e.date} ${e.start}–${e.end}</title></path>`;
    if (e.routine && endAngle - startAngle > 0.08) {
      const rTheta = (startAngle + endAngle) / 2;
      const rSpot = point(rTheta, 209);
      const rPath = activityPaths[e.routine.icon] || (e.routine.icon === 'moon' ? activityPaths.sleep : 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4');
      eventLabels += `<g class="sg-sector-activity sg-sector-routine" transform="translate(${rSpot[0]-7} ${rSpot[1]-7}) scale(.58)"><path d="${rPath}"/></g>`;
    }
    if (!e.routine && endAngle - startAngle > 0.10) {
      const theta = (startAngle + endAngle) / 2,
        p = point(theta, (outer + inner) / 2),
        deg = ((theta * 180) / Math.PI) % 360,
        rotation = deg > 180 ? deg + 90 : deg - 90;
      const width=outer-inner, symbol=activityPaths[e.eventIcon];
      const showSymbol=symbol&&endAngle-startAngle>.20&&width>=18;
      const showName=width>=28&&(!showSymbol||width>=46);
      if(showName){
        const chars=Math.max(12,Math.floor((width-(showSymbol?18:6))/5.1)),title=eventDisplayName(e);
        const text=title.length>chars?title.slice(0,chars-1)+'…':title;
        const center=showSymbol?point(theta,(outer+inner)/2-6):p;
        eventLabels+=`<text class="sector-text" transform="translate(${center}) rotate(${rotation})"><title>${esc(e.name)} ${e.start}–${e.end}</title>${esc(text)}</text>`;
      }
      if(showSymbol){const spot=showName?point(theta,outer-12):p;eventLabels+=`<g class="sg-sector-activity" transform="translate(${spot[0]-8} ${spot[1]-8}) scale(.67)"><path d="${symbol}"/></g>`;}
    }
  }
  // Labels paint after every sector, including long overnight Sleep events.

  const pBoundary1 = point(angle(from), 64),
    pBoundary2 = point(angle(from), 205);
  content += `<path class="boundary" d="M ${pBoundary1} L ${pBoundary2}"/>`;
  if (s.settings.minuteHand) {
    const theta = (new Date(t).getMinutes() / 60) * Math.PI * 2,
      p = point(theta, 172);
    content += `<path class="minute-hand" d="M 240 240 L ${p}"/>`;
  }
  const hand = point(a, 199),
    handInner = point(a, 61);
  content += `<path class="hour-hand" d="M ${handInner} L ${hand}"/><path class="hand-hit" d="M ${point(a,180)} L ${hand}" data-hand="true" role="slider" tabindex="0" aria-label="Xem trước giờ trên đồng hồ" aria-valuemin="0" aria-valuemax="1439" aria-valuetext="${time(new Date(t))}" aria-valuenow="${new Date(t).getHours() * 60 + new Date(t).getMinutes()}"/><circle cx="${hand[0]}" cy="${hand[1]}" r="4" fill="#fa4a59"/><circle cx="240" cy="240" r="54" fill="var(--accent)"/><text x="240" y="242" fill="white" text-anchor="middle" font-size="27" font-weight="300">${new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</text><text x="240" y="265" fill="white" text-anchor="middle" font-size="12">${new Date(t).toLocaleDateString("en-US", { weekday: "short", day: "numeric",month:"short" })}</text>`;
  content+=`<g class="sg-event-labels">${eventLabels}</g><g class="sg-hour-labels">${hourLabels}</g>`;
  return `<svg class="sg-clock" viewBox="0 0 480 480" role="group" aria-label="Mặt đồng hồ ${s.mode} giờ">${content}</svg>`;
}
function toolbar(title = "Spider Time") {
  const operatorInPanel=screen==='main'&&tvaKit.options.theme;
  return `<header class="sg-toolbar"><button data-action="${screen === "main" ? "spider-home" : "back"}" aria-label="${screen === "main" ? "Về trang gốc" : "Back"}">${icon("left")}</button><h1>${operatorInPanel?'':companionMarkup()}${title==='Spider Time'?`<span class="tva-brand" aria-hidden="true"><strong>TVA</strong><small>TIME VARIANCE AUTHORITY</small></span><span class="sg-visually-hidden">Spider Time</span>`:`<span class="sg-toolbar-title">${esc(title)}</span>`}</h1><button data-action="calendars" aria-label="My calendars">${icon("calendar")}</button><button data-action="${screen==="main"?"add":"reset"}" aria-label="${screen==="main"?"Thêm sự kiện":"Về giờ hiện tại"}">${icon(screen==="main"?"plus":"reset")}</button><button data-action="more" aria-label="More options">⋮</button></header>`;
}
function operatorPanel(){
 if(!tvaKit.options.theme)return '';
 const status=sources.loading?'Reading timeline…':sources.googleConnected?'Timeline synced':'Calendar unavailable';
 return `<aside class="tva-operator" aria-label="Miss Minutes calendar assistant"><div class="tva-operator-portrait" data-companion-home>${companionMarkup()}</div><div class="tva-operator-copy"><strong>Miss Minutes</strong><p>${status}</p></div><div class="tva-operator-event" id="tva-operator-event"><small>Trỏ chuột hoặc chạm sự kiện để xem chi tiết</small></div></aside>`;
}
function dayRange() {
  const a = stamp(s.date),
    d = new Date(a);
  d.setDate(d.getDate() + 1);
  return [a, +d];
}
function routineStrip(events) {
  const blocks=events.filter(event=>event.routine&&event.date===s.date);
  if(!blocks.length)return '';
  return `<div class="sg-routine-strip" aria-label="Routine hằng ngày">${blocks.map(event=>`<button data-event="${esc(event.id)}" style="--routine-color:${event.routine.color}">${icon(event.routine.icon)}<span><strong>${event.routine.label}</strong><small>${event.start}–${event.end}</small></span></button>`).join('')}</div>`;
}
function agendaDate() {
  const dayLabel=new Date(s.date+"T12:00:00").toLocaleDateString("en-US",{weekday:"long"});
  return `<div class="sg-date-bar"><button class="round-button" data-action="prev-date" aria-label="Previous day">${icon("left")}</button><div class="sg-date-center"><input id="selected-date" aria-label="Selected date" type="date" value="${s.date}"><small>${dayLabel}</small></div><button class="round-button" data-action="next-date" aria-label="Next day">${icon("right")}</button></div>`;
}
function agendaRow(event) {
  const range=event.allDay?"All day":`${time(new Date(event.a))} – ${time(new Date(event.b))}`;
  const eventId=esc(event.id);
  const initial=event.eventIcon?icon(event.eventIcon):esc(event.name[0]?.toUpperCase()||"E");
  const name=eventDisplayName(event);
  const timing=event.allDay?"":`data-starts-at="${event.a}" data-ends-at="${event.b}"`;
  return `<article class="sg-event ${event.b<Date.now()?"past":""}" style="--color:${event.color}" data-agenda-event="${eventId}" ${timing}><span class="initial" aria-hidden="true">${initial}</span><button class="event-copy" data-event="${eventId}"><strong>${esc(name)}</strong><small class="sg-event-meta"><span class="sg-event-range">${range}</span><span class="sg-event-phase"></span></small></button><span class="event-more" aria-hidden="true">${icon("right")}</span></article>`;
}
function updateAgendaPhases(){
 const now=Date.now();
 if(key(new Date(now))!==s.date)return;
 const timed=[...document.querySelectorAll('.sg-event[data-starts-at]')];
 const next=timed.find(row=>Number(row.dataset.startsAt)>now);
 for(const row of timed){
  const start=Number(row.dataset.startsAt),end=Number(row.dataset.endsAt);
  const phase=start<=now&&now<end?'current':row===next?'next':'';
  row.classList.toggle('past',end<=now);
  if((row.dataset.phase||'')===phase)continue;
  row.dataset.phase=phase;
  row.querySelector('.sg-event-phase').textContent=phase==='current'?'Now':phase==='next'?'Next':'';

 }
}
function agenda() {
  const [a,b]=dayRange();
  const events=expand(all(),a,b).filter(event=>event.a<b&&(event.b>a||(event.b===event.a&&event.a>=a)));
  const calendarEvents=events.filter(event=>!event.routine);
  const summary=sources.googleConnected&&!sources.loading
    ? `${calendarEvents.length} ${calendarEvents.length===1?'event':'events'} · Google Calendar`
    : sources.status;
  const empty=sources.loading?'Reading Google Calendar…':!sources.googleConnected?'Google Calendar unavailable.':
    !selectedGoogleIds().length?'All Google calendars are hidden.':'No Google events for this day.';
  const connect=sources.sessionRequired?'<button class="primary" data-action="session-connect">Use existing Gambit session</button>':
    sources.grantMissing?'<button class="primary" data-action="google-connect">Connect Google Calendar</button>':'';
  return `${agendaDate()}<div class="sg-list">${calendarEvents.map(agendaRow).join('')||`<p class="sg-empty">${empty}</p>`}</div><div class="sg-agenda-source">${sources.googleConnected&&!sources.loading?`<p class="sg-info">${esc(summary)}</p>`:''}${connect}</div>${operatorPanel()}`;
}
function sleepRange(start,end){
 const endOfDay=Date.parse(s.date+'T00:00:00+07:00')+86400000;
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'});
 return clock.format(start)+' – '+(end===endOfDay?'24:00':clock.format(end));
}
function sleepSummary(){
 const cards=sleepRecord.state==='recorded'?sleepRecord.segments.map(segment=>{
  const {start,end,a,b,displayOnly,sourceUrl}=segment;
  return {label:b>end?'BEDTIME':s.date===key(new Date())?'LAST NIGHT':'PREVIOUS NIGHT',
   range:sleepRange(start,end),note:fmt(end-start)+(start>a||end<b?' today':'')+(displayOnly?' · Daily display':' · Daily Notion'),sourceUrl};
 }):[{label:'SLEEP',range:sleepRecord.state==='loading'?'Reading Daily…':sleepRecord.state==='unavailable'?'Daily unavailable':'No sleep interval',sourceUrl:sleepRecord.sourceUrl}];
 return `<div class="sg-sleep-stack">${cards.map(card=>`<div class="sg-sleep-card" data-sleep-state="${sleepRecord.state}">${icon('sleep')}<div><small>${card.label}</small><strong>${esc(card.range)}</strong>${card.note?`<span>${esc(card.note)}</span>`:''}</div>${card.sourceUrl?sourceLink(card.sourceUrl,'Daily ↗'):''}</div>`).join('')}</div>`;
}
function main() {
  const d = new Date(s.date + "T12:00:00");
  return (
    toolbar() +
    `<main class="sg-main"><section class="sg-dial-pane"><div class="sg-caption">${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}<small>${d.toLocaleDateString("en-US", { weekday: "long" })}</small></div><button class="round-button sg-month-button" data-action="month" aria-label="Open month calendar">${icon("calendar")}</button><div class="sg-clock-wrap" id="clock-wrap">${clock()}</div><div class="sg-dial-controls"><div class="sg-range"><button class="sg-hours" data-action="hours" aria-label="Khoảng giờ trên đồng hồ">${s.mode}</button>${s.mode === 24 ? `<button class="sg-hours" data-action="full-day" aria-label="Hiện trọn ngày" aria-pressed="${s.settings.fullDay}">▣</button>` : ""}</div><div class="sg-range sg-scrub-controls"><button class="sg-hours" data-action="scrub-prev" aria-label="Earlier time">${icon("left")}</button><button class="sg-hours" data-action="scrub-next" aria-label="Later time">${icon("right")}</button><button class="round-button sg-reset" data-action="reset" aria-label="Return to now">${icon("reset")}</button></div></div><span class="sg-preview-label" id="preview-label" role="status" aria-live="polite">${scrub !== null ? "Preview time · reset to return" : ""}</span></section><section class="sg-agenda-pane"><div class="sg-day-grip"></div>${agenda()}</section></main>${draft ? editor() : ""}`
  );
}
function editor() {
  return `<section class="sg-editor" aria-label="Event editor"><form id="event-form"><div class="sg-editor-head"><button class="editor-close" type="button" data-action="close-editor" aria-label="Close editor">${icon("close")}</button><button type="button" data-action="delete-event" ${editing ? "" : "disabled"}>Delete</button><button type="submit">Save</button></div><input class="sg-editor-name" name="name" aria-label="Event name" placeholder="Event name" required maxlength="120" value="${esc(draft.name)}"><div class="editor-field"><span>${icon("sun")}</span><label>All day<input name="allDay" type="checkbox" ${draft.allDay ? "checked" : ""} style="margin-left:auto"></label></div><div class="editor-field"><span>${icon("timer")}</span><div class="date-time"><input name="date" aria-label="Start date" type="date" required value="${draft.date}"><input name="start" aria-label="Start time" type="time" required value="${draft.start}" ${draft.allDay ? "hidden" : ""}></div></div><div class="editor-field"><span>↳</span><div class="date-time"><input name="endDate" aria-label="End date" type="date" required value="${draft.endDate}"><input name="end" aria-label="End time" type="time" required value="${draft.end}" ${draft.allDay ? "hidden" : ""}></div></div><div class="editor-field"><label>Duration<input name="duration" aria-label="Duration in minutes" type="range" min="5" max="720" step="5" value="${Math.max(5, (times(draft).end - times(draft).start) / 60000)}"></label></div><div class="editor-field"><span>↻</span><select name="repeat" aria-label="Repeat event">${["None", "Daily", "Weekly", "Monthly"].map((r) => `<option ${draft.repeat === r ? "selected" : ""}>${r}</option>`).join("")}</select><input name="until" type="date" aria-label="Repeat until" value="${draft.until || ""}" style="margin-left:auto"></div><div class="editor-field"><span>●</span><input name="color" aria-label="Event color" type="color" value="${draft.color}"><select name="category" aria-label="Calendar">${["Personal", "Work", "Study", "Imported"].map((c) => `<option ${draft.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></div><div class="editor-field"><span>♧</span><select name="reminder" aria-label="Reminder">${[
    ["None", "No reminder"],
    ["5", "5 minutes before"],
    ["15", "15 minutes before"],
    ["30", "30 minutes before"],
  ]
    .map(
      ([v, l]) =>
        `<option value="${v}" ${String(draft.reminder) === v ? "selected" : ""}>${l}</option>`,
    )
    .join(
      "",
    )}</select></div><p class="editor-error" id="editor-error" role="alert"></p><p class="editor-note">${editing ? "Edits apply to this series. " : ""}Live preview is shown on the clock when it lies in the displayed range. Reminder selection is saved locally; notification delivery is not connected.</p></form></section>`;
}
function addCalendarEvent(){
 if(scrub!==null){openCalendarEditor(scrub);return;}
 if(sources.loading){toast('Calendar is still loading.');return;}
 const [start,end]=dayRange(),now=Date.now();
 const earlier=end<=now;
 const from=earlier?start+8*3600000:Math.max(now,start+8*3600000);
 const proposed=firstFreeHour(expand(all(),start,end),from,end);
 if(proposed===null){toast('No free hour. Use the clock to pick a time.');return;}
 openCalendarEditor(proposed);
}
function openCalendarEditor(start){
 if(!openCalendarTab(googleCreateUrl(start)))toast('Allow the Calendar tab to open.');
}
function openCalendarTab(url){
 const calendar=window.open('about:blank','_blank');
 if(!calendar)return false;
 // Detach the opener before handing the blank tab to Google. The retained
 // handle only checks whether the Calendar tab has closed.
 calendar.opener=null;
 calendar.location.replace(url);
 calendarReturnPending=true;
 clearTimeout(calendarCloseTimer);
 const expiresAt=Date.now()+10*60000;
 const check=()=>{
  if(calendar.closed){returnObserved=true;queueSourceRead();}
  else if(Date.now()<expiresAt)calendarCloseTimer=setTimeout(check,750);
 };
 calendarCloseTimer=setTimeout(check,750);
 return true;
}
function begin(e) {
 if (e?.routine) {
  if (parent !== window) parent.postMessage({ type: 'spider:gambit-open', id: 'routine' }, location.origin);
  else location.href = '../../?spiderApp=routine';
  return;
 }
 if(!e?.readOnly){addCalendarEvent();return;}
  if(e?.readOnly){
    showEventDetail(e);
    return;
  }
  editing = e?.id || null;
  const a = new Date(anchor()),
    b = new Date(+a + 3600000);
  draft = e
    ? structuredClone(e)
    : {
        id: crypto.randomUUID(),
        name: "",
        date: key(a),
        endDate: key(b),
        start: time(a),
        end: time(b),
        allDay: false,
        repeat: "None",
        category: "Personal",
        color: palette[0],
        reminder: "None",
      };
  render();
}

let detailedEvent;
$('#sg-event-detail').addEventListener('close',()=>{const home=$('[data-companion-home]')||$('.sg-toolbar h1');const pet=$('.mm-companion',$('#sg-event-detail'));if(pet&&home)home.prepend(pet);timeFeedback('close');updateActivityFeedback();});
function showEventDetail(event){
 const detail=$('#sg-event-detail');
 detailedEvent=event;
 const {start,end}=times(event),dayFormatter=new Intl.DateTimeFormat('en-US',{day:'numeric',month:'numeric'});
 const startDay=dayFormatter.format(start),endDay=dayFormatter.format(event.allDay?end-1:end);
 const range=event.allDay?'Cả ngày':`${time(new Date(start))} – ${time(new Date(end))}`;
 const dates=startDay===endDay?startDay:`${startDay} – ${endDay}`;
 const symbol=event.eventIcon||event.routine?.icon||'calendar';
 detail.innerHTML=`<header class="sg-event-detail-head"><span>${icon(symbol)}${esc(event.source)}</span><form method="dialog"><button autofocus aria-label="Close details sự kiện">${icon('close')}</button></form></header>
  <h2 id="sg-event-title">${esc(event.name)}</h2>
  <p class="sg-detail-range">${esc(dates)} · ${esc(range)}</p>
  <div class="sg-detail-dial" style="--event-color:${event.color}"><div><strong data-event-countdown></strong><small data-event-phase></small></div></div>
  <div class="tva-detail-operator" data-companion-detail><span>MISS MINUTES<small>One moment at a time.</small></span></div><footer>${sourceLink(event.sourceUrl,'Open source event ↗')}</footer>`;
 if(event.source==='Google Calendar')$('footer a',detail)?.addEventListener('click',click=>{
  if(click.altKey||click.ctrlKey||click.metaKey||click.shiftKey)return;
  if(openCalendarTab(click.currentTarget.href))click.preventDefault();
 });
 updateEventDetail();
 if(tvaKit.options.theme){const pet=$('.mm-companion');if(pet)$('[data-companion-detail]',detail).prepend(pet);}
 if(!detail.open)detail.showModal();
 activityFeedback(activityPhase(times(event)),detail);
 updateActivityFeedback();
}
function updateEventDetail({announce=false}={}){
 const detail=$('#sg-event-detail');
 if(!detailedEvent||!detail.firstElementChild)return;
 const {start,end}=times(detailedEvent),now=Date.now(),duration=end-start;
 const progress=duration>0?Math.min(100,Math.max(0,(now-start)/duration*100)):0;
 const remaining=now<start?start-now:now<end?end-now:Math.max(0,duration);
 $('.sg-detail-dial',detail).style.setProperty('--elapsed',progress+'%');
 $('[data-event-countdown]',detail).textContent=remaining?fmt(Math.ceil(remaining/60000)*60000):time(new Date(start));
 $('[data-event-phase]',detail).textContent=now<start?'Starts in':now<end?'Remaining':duration?'Ended · Duration':'Time';
 const operator=$('[data-companion-detail]',detail),phase=activityPhase({start,end},now),previous=operator.dataset.phase;
 operator.dataset.phase=phase;
 $('small',operator).textContent=activityReactions[phase].label;
 if(announce&&previous&&previous!==phase)activityFeedback(phase,detail);
}
function readDraft(form) {
  const f = new FormData(form);
  return {
    ...draft,
    name: f.get("name"),
    date: f.get("date"),
    endDate: f.get("endDate"),
    start: f.get("start"),
    end: f.get("end"),
    allDay: f.has("allDay"),
    repeat: f.get("repeat"),
    until: f.get("until"),
    category: f.get("category"),
    color: f.get("color"),
    reminder: f.get("reminder"),
  };
}
function refreshClock() {
  if ($("#clock-wrap")) {
    const wrap = $("#clock-wrap");
    const focusedHand=document.activeElement?.matches("[data-hand]");
    wrap.querySelector("svg").outerHTML = clock();
    bindClock();
    if(focusedHand)wrap.querySelector("[data-hand]")?.focus({preventScroll:true});
    if ($("#preview-label"))
      $("#preview-label").textContent =
        scrub !== null ? "Preview time · reset to return" : "";
  }
}
function showMissMinutesEvent(event){
 const copy=$('.tva-operator-copy p');
 const box=$('#tva-operator-event');
 if(!event)return;
 const now=Date.now();
 const phase=event.a<=now&&now<event.b?'Đang diễn ra':event.b<=now?'Đã qua':'Sắp tới';
 const range=event.allDay?'Cả ngày':`${event.start}–${event.end}`;
 const extra=event.location?` · ${event.location}`:'';
 if(copy)copy.textContent=`${phase} · ${range} · ${eventDisplayName(event)}${extra}`;
 if(box){
  const sym=event.eventIcon||event.routine?.icon||'calendar';
  box.innerHTML=`<div class="tva-oe-head">${icon(sym)}<strong>${esc(eventDisplayName(event))}</strong></div><small>${esc(phase)} · ${esc(range)} · ${esc(event.source||'Lịch')}</small><button type="button" class="tva-oe-btn">${event.routine?'Mở Nhịp sinh học →':'Mở chi tiết ↗'}</button>`;
  box.querySelector('.tva-oe-btn').onclick=()=>begin(event);
 }
}
function clearMissMinutesEvent(){
 updateActivityFeedback();
}
function bindClock() {
  document.querySelectorAll(".sg-clock [data-event]").forEach((el) => {
    const open = () => {
      const e = all().find((e) => e.id === el.dataset.event);
      if (e) begin(e);
    };
    el.onclick = open;
    const hint=()=>{const event=all().find(e=>e.id===el.dataset.event);if(!event)return;const label=$('#preview-label');if(label){label.textContent=event.start+'–'+event.end+' · '+event.name;label.title=label.textContent;label.dataset.hint='true';}showMissMinutesEvent(event);document.querySelectorAll('[data-agenda-event]').forEach(row=>row.classList.toggle('is-dial-selected',row.dataset.agendaEvent===event.id));};
    el.onpointerenter=hint;el.onfocus=hint;el.onpointerleave=()=>{const label=$('#preview-label');if(label){label.textContent=scrub!==null?'Preview time · reset to return':'';label.title='';delete label.dataset.hint;}clearMissMinutesEvent();document.querySelectorAll('.is-dial-selected').forEach(row=>row.classList.remove('is-dial-selected'));};el.onblur=el.onpointerleave;
    el.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    };
  });
  const hand = $("[data-hand]");
  if (!hand) return;
  hand.onkeydown = (e) => {
    if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      scrub = anchor() + (["ArrowLeft","ArrowDown"].includes(e.key)?-1:1) * 15 * 60000;
      refreshClock();
    }
  };
  hand.onpointerdown = (e) => {
    e.preventDefault();
    const svg = hand.closest("svg"),
      rect = svg.getBoundingClientRect(),
      base = anchor(),
      baseAngle = angle(base),
      cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2;
    const move = (ev) => {
      let theta = Math.atan2(ev.clientX - cx, cy - ev.clientY),
        delta = theta - baseAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      scrub =
        base +
        Math.round(((delta / (Math.PI * 2)) * s.mode * 60) / 5) * 5 * 60000;
      refreshClock();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
}
function drawer() {
  const d = $("#nav-drawer");
  d.innerHTML = `<div class="sg-drawer-header">Sectograph<small>Visual time planner</small></div>${[
    ["spider-home", "Spider Apps", "left"],
    ["calendars", "My calendars", "calendar"],
    ["settings", "Settings", "settings"],

    ["about", "FAQ", "info"],

    ["about", "About the app", "info"],
  ]
    .map(([a, l, i]) => `<button data-action="${a}">${icon(i)}${l}</button>`)
    .join(
      "",
    )}<div class="sg-drawer-footer">Spider Time<br><small>Google Calendar</small></div>`;
  d.querySelectorAll("[data-action]").forEach(
    (b) =>
      (b.onclick = () => {
        d.close();
        action(b.dataset.action);
      }),
  );
  d.showModal();
}
function settings() {
  return (
    toolbar("Settings") +
    `<main class="sg-settings"><div class="sg-setting-title">GENERAL</div><label class="sg-setting"><span>Appearance</span><select id="theme-select"><option value="light" ${s.theme === "light" ? "selected" : ""}>Light</option><option value="dark" ${s.theme === "dark" ? "selected" : ""}>Dark</option></select></label><div class="sg-setting-title">CLOCK</div>${[
      ["minuteHand", "Minute hand", "Show the minute hand"],
      ["scales", "Clock scale", "Graduations around the dial"],
      ["noonTop", "Noon at the top", "Rotate the 24-hour dial"],
      [
        "freeIntervals",
        "Free time intervals",
        "Label gaps between scheduled events",
      ],
      [
        "fullDay",
        "Full calendar day",
        "Use midnight-to-midnight in 24-hour mode",
      ],
    ]
      .map(
        ([id, l, d]) =>
          `<label class="sg-setting"><span>${l}<small>${d}</small></span><input data-setting="${id}" type="checkbox" ${s.settings[id] ? "checked" : ""}></label>`,
      )
      .join(
        "",
      )}<div class="sg-setting-title">EVENT SECTORS</div><label class="sg-setting"><span>Rounded corners</span><input data-setting="rounded" type="range" min="0" max="15" step="1" value="${s.settings.rounded}"></label><label class="sg-setting"><span>Sector opacity</span><input data-setting="opacity" type="range" min="0.2" max="1" step="0.05" value="${s.settings.opacity}"></label><div class="sg-setting-title">DATA</div><div class="sg-actions"><button class="primary" data-action="calendars">My calendars</button><button class="secondary" data-action="export-json">Export backup</button><button class="secondary" data-action="about">About Spider Time</button></div></main>`
  );
}
function monthPage() {
  const y = month.getFullYear(),
    m = month.getMonth(),
    offset = (new Date(y, m, 1).getDay() + 6) % 7,
    n = new Date(y, m + 1, 0).getDate();
  return (
    toolbar("Calendar") +
    `<main class="sg-month"><div class="sg-month-header"><button class="round-button" data-action="prev-month" aria-label="Previous month">${icon("left")}</button><h2>${month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2><button class="round-button" data-action="next-month" aria-label="Next month">${icon("right")}</button></div><div class="sg-month-grid">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<small>${d}</small>`).join("")}${"<span></span>".repeat(offset)}${Array.from(
      { length: n },
      (_, i) => {
        const k = key(new Date(y, m, i + 1)),
          from = stamp(k),
          to = from + 86400000,
          events = expand(all(), from, to);
        return `<button class="sg-day-cell ${k === s.date ? "selected" : ""}" data-date="${k}" aria-label="${k}, ${events.length} events"><svg viewBox="-45 -45 90 90"><circle r="39" fill="var(--surface)" stroke="var(--line)"/>${events
          .filter((e) => !e.allDay)
          .map(
            (e) =>
              `<path d="${arc(((Math.max(from, e.a) - from) / 86400000) * Math.PI * 2, ((Math.min(to, e.b) - from) / 86400000) * Math.PI * 2, 12, 39, 0)}" fill="${/^#[\da-f]{6}$/i.test(e.color) ? e.color : palette[0]}"/>`,
          )
          .join("")}</svg><span class="day-number">${i + 1}</span></button>`;
      },
    ).join(
      "",
    )}</div><div class="sg-actions"><button class="primary" data-action="main">Clock</button><button class="secondary" data-action="timeline">Day timeline</button></div>${agenda()}</main>`
  );
}
function timeline() {
  const [a, b] = dayRange(),
    events = laneEvents(expand(all(), a, b).filter((e) => !e.allDay)),
    count = Math.max(1, ...events.map((e) => e.lane + 1));
  return (
    toolbar("Day timeline") +
    `<main class="sg-settings">${agendaDate()}<div class="sg-timeline">${Array.from({ length: 24 }, (_, h) => `<span class="sg-time-label" style="top:${h * 60}px">${String(h).padStart(2, "0")}:00</span>`).join("")}${events.map((e) => `<button class="sg-time-event" data-event="${e.id}" style="top:${Math.max(0, (e.a - a) / 60000)}px;height:${Math.max(15, (Math.min(b, e.b) - Math.max(a, e.a)) / 60000)}px;left:${(e.lane / count) * 100}%;width:${100 / count}%;background:${/^#[\da-f]{6}$/i.test(e.color) ? e.color : palette[0]}">${esc(e.name)}</button>`).join("")}</div></main>${draft ? editor() : ""}`
  );
}
function calendars() {
 return toolbar('Google Calendar')+`<main class="sg-settings">${sourceControls()}${s.events.length?`<div class="sg-setting-title">DỮ LIỆU CŨ TRÊN THIẾT BỊ</div><p class="sg-info">${s.events.length} sự kiện cũ chỉ nằm trên thiết bị, không được trộn vào lịch Google.</p><button data-action="export-json">Xuất bản lưu cũ</button>`:''}</main>`;
}
function about() {
 return toolbar("Spider Time") + `<main class="sg-settings"><div class="sg-setting-title">MỘT NGÀY TRÊN MẶT ĐỒNG HỒ</div><p class="sg-info">Timetable theo phong cách Sectograph. Sự kiện lấy từ Google Calendar đã kết nối trong Gambit. Ba khung Routine lấy giờ từ Notion.</p><p class="sg-info">Dấu + mở trang thêm sự kiện Google với giờ đã chọn. Lưu hoặc sửa trong Google Calendar, rồi quay lại để Spider đồng bộ. Thông báo do Google Calendar quản lý.</p><div class="sg-actions"><button class="primary" data-action="calendars">Lịch của tôi</button><a class="secondary" href="./vendor/THIRD_PARTY.md" target="_blank">Thư viện và giấy phép</a></div></main>`;
}
function render() {
  if(sources.date!==sourceKey())void loadSources();
  document.body.classList.toggle("sg-dark", s.theme === "dark");
  $("#time-app").innerHTML =
    {
      main,
      settings,
      month: monthPage,
      timeline,
      calendars,
      about,
      widgets: about,
    }[screen]() +
    `<dialog id="editor"></dialog><dialog class="sg-drawer" id="nav-drawer"></dialog>`;
  bind();
  document.querySelectorAll('.sg-agenda-pane [data-agenda-event]').forEach((row) => {
    const show = () => {
      const event = all().find((e) => e.id === row.dataset.agendaEvent);
      if (event) showMissMinutesEvent(event);
    };
    row.onpointerenter = show;
    row.onfocusin = show;
    row.onpointerleave = clearMissMinutesEvent;
    row.onfocusout = clearMissMinutesEvent;
  });
  missMinutes.attach($('.mm-companion'),{busy:sources.loading,unavailable:!sources.loading&&!sources.googleConnected});
  const detail=$('#sg-event-detail');
  if(detail.open&&tvaKit.options.theme){
    $('.mm-companion',detail)?.remove();
    const pet=$('.mm-companion');
    if(pet)$('[data-companion-detail]',detail).prepend(pet);
  }
  updateAgendaPhases();
  updateActivityFeedback();
  const scope=screen+':'+s.date+':'+key(month);
  if(scope!==renderedTimeScope){renderedTimeScope=scope;tvaKit.effect('open',$('.sg-main,.sg-settings,.sg-month'));}
}
function sourceLink(url,label){try{const u=new URL(url);return u.protocol==='https:'?`<a class="primary" href="${esc(u.href)}" target="_blank" rel="noopener">${label}</a>`:'';}catch{return '';}}
function sourceControls(){return `<div class="sg-setting-title">GOOGLE CALENDAR</div><p class="sg-info" role="status">${esc(sources.status)}</p><div class="sg-actions"><button class="primary" data-action="source-refresh" ${sources.loading?'disabled':''}>${sources.loading?'Loading…':'Đồng bộ Google'}</button>${sources.sessionRequired?'<button class="secondary" data-action="session-connect">Use existing Gambit session</button>':sources.grantMissing?'<button class="secondary" data-action="google-connect">Connect Google Calendar</button>':''}</div>${sources.calendars.map(c=>`<label class="sg-setting"><span>${esc(c.summaryOverride||c.summary||c.id)}</span><input type="checkbox" data-google-calendar="${esc(c.id)}" ${selectedGoogleIds().includes(c.id)?'checked':''}></label>`).join('')}<p class="sg-info">Lịch Google và Routine dùng dữ liệu gốc. Dấu + thêm lịch trên Google Calendar.</p>`;}
function selectedGoogleIds(){return selectedCalendarIds(calendarConfig,sources.calendars);}
function sourceKey(){return screen==='month'?'month:'+key(month).slice(0,7):'day:'+s.date;}
const monthCache=new Map();
let routineCache;
window.addEventListener('spider:session-linked',()=>{routineCache=null;sleepCache.clear();});
function readRoutine(force) {
 if(force||!routineCache||Date.now()-routineCache.at>300000){
  const value=fetch('/api/routine?view=calendar',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(15000)})
   .then(response=>{if(!response.ok)throw Error('Routine chưa tải được');return response.json();});
  routineCache={at:Date.now(),value};
  void value.catch(()=>{if(routineCache?.value===value)routineCache=null;});
 }
 return routineCache.value;
}
async function loadSources({force=false,feedback=false,calendarOnly=false}={}){
 const request=++sources.request,scope=sourceKey(),day=screen==='month'?key(month):s.date,monthMode=screen==='month';
 if(sources.date!==scope){sources.google=[];sources.routine=[];sleepRecord={state:'loading'};}
 sources.date=scope;sources.loading=true;sources.sessionRequired=false;sources.grantMissing=false;sources.status='Reading Google Calendar…';
 if(feedback)render();
 const updateRoutine=()=>readRoutine(force).then(({routines})=>{
  if(request!==sources.request)return;
  sources.routine=calendarDays(day,monthMode).flatMap(date=>routineEvents(routines||[],date));
  if(!draft&&!document.querySelector('dialog[open]'))render();
 }).catch(()=>{
  if(request!==sources.request)return;
  sources.routine=[];
  if(!draft&&!document.querySelector('dialog[open]'))render();
 });
 if(!calendarOnly)void updateRoutine();
 if(!monthMode&&!calendarOnly){let cached=sleepCache.get(day);if(force||!cached||Date.now()-cached.at>180000){cached={at:Date.now(),value:readDailySleep(day)};sleepCache.set(day,cached);cached.value.catch(()=>{if(sleepCache.get(day)===cached)sleepCache.delete(day);});}void cached.value.then(value=>{if(request!==sources.request)return;sleepRecord=value;if(!draft&&!document.querySelector('dialog[open]'))render();}).catch(()=>{if(request!==sources.request)return;sleepRecord={state:'unavailable'};if(!draft&&!document.querySelector('dialog[open]'))render();});}
 let syncOkay=false;
 try{
  const cacheKey=scope+JSON.stringify(calendarConfig),cached=monthMode&&!force&&!calendarOnly?monthCache.get(cacheKey):null;
  const result=cached&&Date.now()-cached.at<300000?cached.value:await readGoogleCalendar({day,month:monthMode,config:calendarConfig,onProgress:({events,calendars})=>{
   if(request!==sources.request||sources.google.length)return;
   sources.googleConnected=true;sources.google=events;sources.calendars=calendars;
   if(!draft&&!document.querySelector('dialog[open]'))render();
  }});
  if(request!==sources.request)return;
  syncOkay=result.connected&&!result.failed;
  sources.googleConnected=result.connected;sources.grantMissing=!result.connected;sources.calendars=result.calendars;sources.google=result.events;
  if(result.connected&&!routineCache)void updateRoutine();
  if(result.connected){calendarConfig={...calendarConfig,calendarIds:result.ids,selectionVersion:2};localStorage.setItem('notionKingGoogleCalendar',JSON.stringify(calendarConfig));if(monthMode&&!result.failed)monthCache.set(scope+JSON.stringify(calendarConfig),{at:Date.now(),value:result});}
  sources.status=result.connected?`${monthMode?result.events.length+' sự kiện trong tháng · ':''}Google Calendar · ${result.ids.length}/${result.calendars.length} calendars enabled${result.failed?' · Một số ngày chưa tải được, bấm Đồng bộ để thử lại':''}`:'Google Calendar chưa kết nối trong Gambit.';
 }catch(error){if(request!==sources.request)return;sources.googleConnected=false;sources.sessionRequired=error.code==='SESSION_REQUIRED';sources.status=error.message;}
 sources.loading=false;
 if(calendarOnly&&syncOkay&&detailedEvent?.readOnly&&$('#sg-event-detail').open&&!all().some(e=>e.id===detailedEvent.id))$('#sg-event-detail').close();
 render();
 if(returnObserved&&timeSurfaceVisible())queueSourceRead();
 if(feedback)timeFeedback(syncOkay?'confirm':'warning',$('.sg-toolbar'));
}
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return;if(e.data?.type==='spider:open-app-settings')action('settings');if(e.data?.type==='spider:session-changed'){monthCache.clear();sleepCache.clear();sources.google=[];sources.routine=[];loadSources({force:true});}});
let lastSourceRead=Date.now(),calendarReturnPending=false,returnObserved=false,sourceFocusTimer,calendarCloseTimer;
function timeSurfaceVisible(){return document.visibilityState==='visible'&&(!window.frameElement||(!window.frameElement.closest('[inert],[hidden]')&&window.frameElement.getClientRects().length>0));}
function refreshVisibleSources(){
 if(!timeSurfaceVisible()||sources.loading||draft||$('#editor')?.open)return;
 const returned=returnObserved||calendarReturnPending;
 if(!returned&&Date.now()-lastSourceRead<=30000)return;
 calendarReturnPending=false;returnObserved=false;lastSourceRead=Date.now();
 void loadSources({calendarOnly:sources.date===sourceKey()});
}
function queueSourceRead(){clearTimeout(sourceFocusTimer);sourceFocusTimer=setTimeout(refreshVisibleSources,350);}
function noteDeparture(){returnObserved=true;clearTimeout(sourceFocusTimer);}
function handleCalendarVisibility(){if(document.hidden)noteDeparture();else queueSourceRead();}
window.addEventListener('focus',queueSourceRead);
window.addEventListener('blur',noteDeparture);
window.addEventListener('pageshow',event=>{if(event.persisted)queueSourceRead();});
document.addEventListener('visibilitychange',handleCalendarVisibility);
if(window.frameElement){
 parent.addEventListener('focus',queueSourceRead);
 parent.addEventListener('blur',noteDeparture);
}
document.addEventListener('visibilitychange',()=>updateActivityFeedback());
// A CSS-hidden iframe remains document-visible. Pause on the actual shell state.
if(window.frameElement){
 const surfaceChanged=()=>{if(!timeSurfaceVisible())tvaKit.sfx.pause();updateActivityFeedback();};
 const surfaceObserver=new MutationObserver(surfaceChanged);
 for(let node=window.frameElement;node;node=node.parentElement)surfaceObserver.observe(node,{attributes:true,attributeFilter:['class','style','hidden','inert']});
}
window.addEventListener('pagehide',()=>{tvaKit.sfx.pause();clearTimeout(activityTimer);clearTimeout(calendarCloseTimer);clearTimeout(sourceFocusTimer);});
const each = (q, fn) => document.querySelectorAll(q).forEach(fn);
function bind() {
  each('[data-google-calendar]',b=>b.onchange=()=>{calendarConfig.selectionVersion=2;calendarConfig.calendarIds=[...document.querySelectorAll('[data-google-calendar]:checked')].map(c=>c.dataset.googleCalendar);localStorage.setItem('notionKingGoogleCalendar',JSON.stringify(calendarConfig));loadSources();});
  each("[data-action]", (b) => (b.onclick = () => action(b.dataset.action)));
  each("[data-event]", (b) => {
    if (!b.closest("svg")) {
      const ev = () => all().find((e) => e.id === b.dataset.event);
      b.onpointerenter = () => { const item = ev(); if (item) showMissMinutesEvent(item); };
      b.onfocus = b.onpointerenter;
      b.onclick = () => { const item = ev(); if (item) { showMissMinutesEvent(item); begin(item); } };
    }
  });
  bindClock();
  each(
    "[data-date]",
    (b) =>
      (b.onclick = () => {
        s.date = b.dataset.date;
        scrub = null;
        screen = "main";
        save();
        render();
      }),
  );
  $("#selected-date")?.addEventListener("change", (e) => {
    if (e.target.value) {
      s.date = e.target.value;
      scrub = null;
      save();
      render();
    }
  });
  $("#theme-select")?.addEventListener("change", (e) => {
    s.theme = e.target.value;
    save();
    render();
  });
  each(
    "[data-setting]",
    (b) =>
      (b.onchange = () => {
        s.settings[b.dataset.setting] =
          b.type === "checkbox" ? b.checked : Number(b.value);
        save();
        render();
      }),
  );
  each(
    "[data-calendar]",
    (b) =>
      (b.onchange = () => {
        s.settings.hiddenCalendars = s.settings.hiddenCalendars.filter(
          (c) => c !== b.dataset.calendar,
        );
        if (!b.checked) s.settings.hiddenCalendars.push(b.dataset.calendar);
        save();
      }),
  );
  $("#ics-file")?.addEventListener("change", async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    await importIcs(f);
  });
  const form = $("#event-form");
  if (form) {
    form.oninput = (e) => {
      draft = readDraft(form);
      if (e.target.name === "repeat") draft.rrule = "";
      if (e.target.name === "duration") {
        const start = times(draft).start,
          end = new Date(start + Number(e.target.value) * 60000);
        draft.endDate = key(end);
        draft.end = time(end);
        form.elements.endDate.value = draft.endDate;
        form.elements.end.value = draft.end;
      }
      if (e.target.name === "allDay") {
        form.elements.start.hidden = draft.allDay;
        form.elements.end.hidden = draft.allDay;
      }
      refreshClock();
    };
    form.onsubmit = (e) => {
      e.preventDefault();
      draft = readDraft(form);
      if (!validEvent(draft)) {
        $("#editor-error").textContent =
          "Enter a name and an end date/time at or after the start, within one year.";
        return;
      }
      if (draft.until && draft.until < draft.date) {
        $("#editor-error").textContent =
          "Repeat end must be on or after the start date.";
        return;
      }
      const data = { ...draft, name: draft.name.trim() };
      if (editing) {
        const index = s.events.findIndex((e) => e.id === editing);
        s.events[index] = data;
      } else s.events.push(data);
      s.date = data.date;
      save();
      draft = null;
      editing = null;
      render();
      toast("Event saved.");
    };
  }
}
function download(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type })),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
async function importIcs(file) {
  if (file.size > 2 * 1024 * 1024)
    return toast("Use an ICS file smaller than 2 MB.");
  try {
    const { default: ICAL } = await import("./vendor/ical.js");
    const root = new ICAL.Component(ICAL.parse(await file.text()));
    for (const tz of root.getAllSubcomponents("vtimezone"))
      ICAL.TimezoneService.register(
        new ICAL.Timezone({ component: tz }),
        tz.getFirstPropertyValue("tzid"),
      );
    const imported = [];
    let unsupported = 0;
    for (const component of root.getAllSubcomponents("vevent").slice(0, 500)) {
      try {
        const event = new ICAL.Event(component),
          a = event.startDate,
          b = event.endDate;
        const tzid = component
          .getFirstProperty("dtstart")
          ?.getParameter("tzid");
        if (tzid && !ICAL.TimezoneService.has(tzid)) {
          unsupported++;
          continue;
        }
        const rule = component.getFirstPropertyValue("rrule")?.toString();
        if (
          rule &&
          (!/FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;|$)/.test(rule) ||
            /BYSECOND|BYMINUTE|BYHOUR/.test(rule))
        ) {
          unsupported++;
          continue;
        }
        if (
          component.getAllProperties("exdate").length ||
          component.getFirstProperty("recurrence-id")
        ) {
          unsupported++;
          continue;
        }
        const ad = a.toJSDate(),
          bd = b.toJSDate();
        if (a.isDate) bd.setDate(bd.getDate() - 1);
        const item = {
          id: crypto.randomUUID(),
          name: event.summary || "Imported event",
          date: key(ad),
          endDate: key(bd),
          start: time(ad),
          end: time(bd),
          allDay: a.isDate,
          category: "Imported",
          color: palette[3],
          repeat: "None",
          rrule: rule || "",
          sourceUid: event.uid,
        };
        if (
          validEvent(item) &&
          !s.events.some((e) => e.sourceUid && e.sourceUid === item.sourceUid)
        )
          imported.push(item);
        else unsupported++;
      } catch {
        unsupported++;
      }
    }
    if (!imported.length) {
      importWarning = `No new events imported. ${unsupported} unsupported or duplicate records.`;
      render();
      return;
    }
    dialog(
      "Import calendar",
      `<p class="note">Add ${imported.length} events to your local calendar? ${unsupported ? unsupported + " unsupported or duplicate records will be skipped." : ""}</p>`,
      () => {
        s.events.push(...imported);
        save();
        importWarning = `Imported ${imported.length} events. ${unsupported} skipped. No live account sync established.`;
        render();
        toast("Calendar imported.");
      },
    );
  } catch {
    toast("The file could not be read as an iCalendar calendar.");
  }
}
function exportIcs() {
  const clean = (t) =>
      String(t)
        .replace(/\\/g, "\\\\")
        .replace(/\r?\n/g, "\\n")
        .replace(/,/g, "\\,")
        .replace(/;/g, "\\;"),
    icalTime = (d) =>
      new Date(d)
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sectograph Web Study//EN",
  ];
  for (const e of s.events) {
    const { start, end } = times(e);
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + clean(e.sourceUid || e.id),
      "DTSTAMP:" + icalTime(Date.now()),
      "DTSTART:" + icalTime(start),
      "DTEND:" + icalTime(end),
      "SUMMARY:" + clean(e.name),
    );
    if (e.rrule) lines.push("RRULE:" + e.rrule);
    else if (e.repeat && e.repeat !== "None")
      lines.push(
        "RRULE:FREQ=" +
          { Daily: "DAILY", Weekly: "WEEKLY", Monthly: "MONTHLY" }[e.repeat] +
          (e.until ? ";UNTIL=" + e.until.replaceAll("-", "") + "T235959Z" : ""),
      );
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  download(lines.join("\r\n"), "sectograph-web.ics", "text/calendar");
}
function action(a) {
  if(a==='tva-settings'){
    const prefs=tvaKit.options;
    dialog('TVA appearance & sound',`<div class="tva-options"><label><input type="checkbox" name="tvaTheme" ${prefs.theme?'checked':''}>TVA colors & subtle effects</label><label><input type="checkbox" name="tvaSound" ${prefs.sound?'checked':''}>Interface sounds</label><label>Volume <input type="range" name="tvaVolume" min="0" max="30" value="${Math.round(prefs.volume*100)}"></label><small>Sounds start after you interact. No background music.</small><a href="./tva-kit/index.html" target="_blank" rel="noopener">Explore the TVA design & sound library ↗</a></div>`,fd=>{tvaKit.configure({theme:fd.has('tvaTheme'),sound:fd.has('tvaSound'),volume:Number(fd.get('tvaVolume'))/100});render();});return;
  }
  timeFeedback(a==='source-refresh'?'scan':a==='close-editor'?'close':'key');
  if(a==='spider-home'){if(parent!==window)parent.postMessage({type:'spider:gambit-home'},location.origin);else location.href='../../index.html';return;}
  if(a==='source-refresh')return loadSources({force:true,feedback:true});
  if(a==='session-connect'){void linkGambitSession({interactive:true}).then(ok=>{if(ok)loadSources({force:true});else toast('Mở Gambit bằng phiên đang dùng rồi thử lại.');});return;}
  if(a==='google-connect'){window.open('/api/google/start','_blank','noopener');return;}

  if (a === "drawer") return drawer();
  if (a === "back" || a === "main") {
    screen = "main";
    return render();
  }
  if (
    ["settings", "month", "timeline", "calendars", "about", "widgets"].includes(
      a,
    )
  ) {
    screen = a;
    month = new Date(s.date + "T12:00:00");
    draft = null;
    return render();
  }
  if (a === 'add') {addCalendarEvent();return;}
  if (a === "close-editor") {
    draft = null;
    editing = null;
    return render();
  }
  if (a === "delete-event") {
    if (!editing) return;
    const old = structuredClone(s.events.find((e) => e.id === editing));
    s.events = s.events.filter((e) => e.id !== editing);
    draft = null;
    editing = null;
    save();
    render();
    dialog(
      "Event deleted",
      '<p class="note">The event was removed locally. Choose Save to undo, or Cancel to keep it deleted.</p>',
      () => {
        s.events.push(old);
        save();
        render();
      },
    );
    return;
  }
  if (a === "reset") {
    scrub = null;
    s.date = key(new Date());
    save();
    return render();
  }
  if (a === "scrub-prev" || a === "scrub-next") {
    scrub = anchor() + (a === "scrub-prev" ? -1 : 1) * 60 * 60000;
    return refreshClock();
  }
  if (a === "prev-date" || a === "next-date") {
    const d = new Date(s.date + "T12:00:00");
    d.setDate(d.getDate() + (a === "prev-date" ? -1 : 1));
    s.date = key(d);
    scrub = null;
    save();
    return render();
  }
  if (a === "prev-month" || a === "next-month") {
    month = new Date(
      month.getFullYear(),
      month.getMonth() + (a === "prev-month" ? -1 : 1),
      1,
    );
    return render();
  }
  if (a === "hours") {
    dialog(
      "Hour range",
      `<div class="sg-hour-options">${[1, 2, 4, 6, 12, 24].map((n) => `<button type="button" data-hours="${n}" class="${s.mode === n ? "active" : ""}">${n}</button>`).join("")}</div>`,
      () => {},
    );
    each(
      "[data-hours]",
      (b) =>
        (b.onclick = () => {
          s.mode = Number(b.dataset.hours);
          save();
          $("#editor").close();
          render();
        }),
    );
    return;
  }
  if (a === "full-day") {
    s.settings.fullDay = !s.settings.fullDay;
    save();
    return render();
  }
  if (a === "more") {
    dialog(
      "View",
      `<div class="sg-actions"><button type="button" data-option="month" class="secondary">Month</button><button type="button" data-option="timeline" class="secondary">Day timeline</button><button type="button" data-option="settings" class="secondary">Settings</button></div>`,
      () => {},
    );
    each(
      "[data-option]",
      (b) =>
        (b.onclick = () => {
          $("#editor").close();
          action(b.dataset.option);
        }),
    );
    return;
  }
  if (a === "export-json")
    return download(
      JSON.stringify(s, null, 2),
      "sectograph-web-backup.json",
      "application/json",
    );
  if (a === "export-ics") return exportIcs();
}
setInterval(() => {
  if(!timeSurfaceVisible())return;
  updateAgendaPhases();
  updateActivityFeedback({announce:true});
  if (
    screen === "main" &&
    !draft &&
    scrub === null &&
    !document.activeElement?.matches("[data-hand]")
  )
    refreshClock();
}, 30000);
render();
