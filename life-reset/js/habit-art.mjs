// Bundled, versioned AI illustrations. Never construct asset paths from user input.
const root='/life-reset/assets/peter-life-v3/';
export const activityKeys=Object.freeze('morning focus language sleep gym yoga alcohol basketball business cardio cleaning cycling deep_breathe fap hike journal junkfood meditate music pray protein pushup read run screentime screentime_blocked shower side_project situp skincare sleephours smoke stretch study swim take_5_deep_breath tennis vitamins walk water weighttraining gaming social short_video video style money science_lab recovery patrol chinatown community workshop default'.split(' '));
const keys=new Set(activityKeys);
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').trim();
const byId=Object.freeze({
 '272d787636c681d49308fcda4da509cd':'morning',
 '272d787636c681d6ac59e8b05f9b97b4':'focus',
 '272d787636c68113b7d5c3f5d97da959':'sleep',
 '272d787636c681619fa4cc873428fbf1':'language',
 '272d787636c681bdaa89f4b90096c90b':'gaming',
 '272d787636c6817ea28dd58c3a86a02d':'social',
 '272d787636c6811881c5c47b59512196':'short_video',
 '272d787636c6815b9ec4c638beef98f3':'video',
 '272d787636c68124a78ee8845eecb897':'gym',
 '272d787636c6814b828bee38862aab0a':'style',
 '272d787636c68161872adce0dc0c8146':'money',
 '272d787636c68197995ad2e1239495de':'skincare',
 '272d787636c681f49ff9cd73d3b59a8a':'yoga',
});
const names=[
 [/wake|day som|thuc day/,'morning'],[/deep work|focus|tap trung/,'focus'],
 [/tieng anh|ngoai ngu|language|english/,'language'],[/sleep|ngu/,'sleep'],
 [/skincare|cham soc da/,'skincare'],[/yoga/,'yoga'],[/gym/,'gym'],
 [/facebook/,'social'],[/tiktok/,'short_video'],[/youtube/,'video'],[/game|gaming/,'gaming'],
 [/fashion|trang phuc/,'style'],[/economy|budget|tai chinh|kinh te/,'money'],
 [/push.?up|chong day/,'pushup'],[/sit.?up|gap bung/,'situp'],
 [/water|uong nuoc/,'water'],[/basketball|bong ro/,'basketball'],[/tennis/,'tennis'],
 [/cycling|dap xe/,'cycling'],[/swim|boi/,'swim'],[/hike|leo nui/,'hike'],
 [/run|chay/,'run'],[/walk|di bo/,'walk'],[/stretch|gian co/,'stretch'],
 [/meditat|thien/,'meditate'],[/breath|hit tho/,'deep_breathe'],
 [/read|doc sach/,'read'],[/study|hoc/,'study'],[/journal|nhat ky/,'journal'],
 [/clean|don dep/,'cleaning'],[/music|am nhac/,'music'],[/vitamin/,'vitamins'],
 [/protein/,'protein'],[/shower|tam/,'shower'],[/smok|thuoc la/,'smoke'],
 [/alcohol|ruou/,'alcohol'],[/screen|dien thoai/,'screentime'],
];
export function habitArtKey(habit={}){
 const id=String(habit.rawId||habit.id||'').replace(/^notion_/,'').replaceAll('-','').toLowerCase();
 if(byId[id])return byId[id];
 const name=normalize(habit.title||habit.name);
 const activity=name.replace(/[^a-z0-9]+/g,'_');
 if(keys.has(activity))return activity;
 return names.find(([pattern])=>pattern.test(name))?.[1]||'default';
}
export function activityArt(key,variant='card'){
 const safeKey=keys.has(key)?key:'default';
 return root+safeKey+({thumb:'-thumb.webp',detail:'-detail.webp'}[variant]||'-card.webp');
}
export const habitArt=(habit,variant='card')=>activityArt(habitArtKey(habit),variant);
export function habit66Art(filename,variant='card'){
 const key=String(filename||'').replace(/_bg(?:_full)?_(?:men|women)(?:_\d{4})?\.webp$/,'');
 if(keys.has(key))return activityArt(key,variant);
 if(filename==='early_wake_bg.webp')return activityArt('morning',variant);
 return 'assets/images/'+encodeURIComponent(String(filename||''));
}
export function questArtKey(quest={}){
 const scene=quest.scene;
 if(scene==='Rooftop Patrol')return /chinatown/i.test(quest.title||quest.name||'')?'chinatown':'patrol';
 return ({'ESU Study Room':'language','Peter Science Lab':'science_lab','Queens Home':'recovery','Spider Training':'stretch','Miles Bedroom':'side_project','FEAST Center':'community','Suit Workshop':'workshop'})[scene]||
  (quest.type==='NPC'?'community':quest.type==='Challenge'?'gym':'default');
}
