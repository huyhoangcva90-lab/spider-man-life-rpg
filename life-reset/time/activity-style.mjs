// Small original SVG set shared by the timetable and compact habit list.
export const activityPaths={
 sunrise:'M2 18h20M5 22h14M7 18a5 5 0 0 1 10 0M12 3v5M4 9l2 2m12 0 2-2',
 guitar:'m15 3 6 6-7 7c1 3-2 6-5 6-4 0-7-3-6-6 0-3 3-5 6-4Zm-6 9 3 3m-2-2 8-8m-2-2 3-2 4 4-2 3',
 piano:'M3 5h18v15H3ZM7 5v9h3V5m4 0v9h3V5M7 14v6m5-15v15m5-6v6',
 music:'M9 18V5l12-2v13M9 9l12-2M9 18c0 4-7 4-7 0s7-4 7 0Zm12-2c0 4-7 4-7 0s7-4 7 0Z',
 work:'M8 7V3h8v4M3 7h18v14H3ZM3 12l9 3 9-3m-9 1v4',
 code:'m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18',
 study:'M12 5C8 2 4 3 2 4v15c4-2 7-2 10 1 3-3 6-3 10-1V4c-2-1-6-2-10 1Zm0 0v15',
 gym:'M2 8v8m3-11v14m14-14v14m3-11v8M5 12h14',
 run:'M14 3h.01m-5 7 4-4 4 6h4M13 6l-2 9-6 6m6-6 6 6M9 10l-5 4',
 yoga:'M12 3h.01m-1 5h2m-1-1v8m0-6L5 12H2m10-3 7 3h3M12 15l-8 5h16Z',
 meal:'M4 2v8m3-8v8m-6-8v5c0 4 9 4 9 0V2M5 11v11M18 2c-4 4-4 10 0 11V2Zm0 11v9',
 cook:'M5 11h14v9H5ZM3 11h18M8 8c-4-2-3-6 1-5 1-3 5-3 6 0 4-1 5 3 1 5',
 water:'M12 2C8 8 4 12 4 16a8 8 0 0 0 16 0c0-4-4-8-8-14Z',
 sleep:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11ZM18 2v4m-2-2h4M22 7v2m-1-1h2',
 meditate:'M12 3h.01M8 9l4-3 4 3m-4-2v8m0-1-8 6h16ZM4 12l4-3m12 3-4-3',
 journal:'M5 3h14v18H5ZM3 6h4m-4 6h4m-4 6h4m4-11h5m-5 4h5m-5 4h3',
 skincare:'M8 3h8v4H8Zm1 4h6l3 5v9H6v-9ZM10 15h4m-2-2v4',
 shower:'M4 13V6c0-6 9-6 9 0m-4 3 8-4 2 4-8 4Zm2 5v2m4-3v2m3-2v2m-7 2v2m4-3v2m3-1v2',
 cleaning:'m16 2-6 12m-4-1 10 4-4 6-11-5Zm0 2-3 4m7-2-3 4',
 gamepad:'M7 7h10a4 4 0 0 1 4 3l1 5c1 4-3 5-5 2l-1-1H8l-1 1c-2 3-6 2-5-2l1-5a4 4 0 0 1 4-3Zm1 3v5m-2.5-2.5h5m5.5-1.5h.01m3 3h.01',
 social:'M7 2h10v20H7ZM10 18h4M10 6h4m-4 4h4',
 money:'M3 7h18v14H3ZM3 7l13-5v5m0 5h5v5h-5Z',
 walk:'M13 3h.01M9 9l4-3 3 6h5M13 6l-2 9-5 6m5-6 6 6M9 9l-5 5',
 travel:'m3 11 18-8-8 18-2-8Zm8 2 6-6',
 meeting:'M8 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm9 1a3 3 0 1 0 0 6m-15 9v-4c0-5 12-5 12 0v4m2-7c4-1 6 1 6 4v3',
 coffee:'M3 7h13v8c0 7-13 7-13 0ZM16 8h3c5 0 4 8-3 7M5 2v2m4-2v2m4-2v2',
 creative:'m3 17 3 4 15-15-4-4ZM3 17l-1 5 4-1m9-17 4 4',
 fashion:'m8 3-5 3-2 5 5 2v8h12v-8l5-2-2-5-5-3a4 4 0 0 1-8 0Z',
 spider:'M9 10h6v7H9z M10 7h4v3h-4z M9 11 4 7 2 8 M9 13 3 12 2 14 M9 15 4 17 4 21 M15 11l5-4 2 1 M15 13l6-1 1 2 M15 15l5 2v4',
 activity:'M8 3h8v4H8ZM8 5H4v16h16V5h-4M8 12l2 2 5-5M8 18h8',
};
const styles=[
 [/wake|day som|thuc day|morning/,'sunrise','#d6a058'],
 [/guitar|tap dan guitar|dan ghi ta/,'guitar','#b77a42'],[/piano|keyboard|dan piano/,'piano','#7874c3'],[/tap dan|choi dan/,'guitar','#b77a42'],[/music|am nhac|instrument/,'music','#ae6da8'],
 [/skincare|cham soc da/,'skincare','#d97fa7'],[/shower|tam rua|cold shower/,'shower','#54a4bc'],
 [/sleep|ngu|bedtime|nap\b/,'sleep','#6960b1'],[/yoga|stretch|gian co/,'yoga','#66a993'],[/meditat|thien|breath|hit tho/,'meditate','#6fa4bb'],
 [/gym|weight|strength|tap ta|push.?up/,'gym','#cb7185'],[/run|cardio|chay|cycling|dap xe|swim|boi/,'run','#df8458'],[/walk|di bo|hike/,'walk','#85a459'],
 [/cook|nau an/,'cook','#df9b4e'],[/breakfast|lunch|dinner|meal|an sang|an trua|an toi/,'meal','#c89742'],[/water|uong nuoc/,'water','#489db9'],[/coffee|ca phe/,'coffee','#a77c62'],
 [/code|coding|lap trinh|dev\b/,'code','#599b99'],[/deep work|focus|work|lam viec|business/,'work','#5c8fb2'],[/study|learn|hoc|read|doc\b|english|tieng anh/,'study','#7c8fc6'],
 [/journal|nhat ky|viet/,'journal','#a789ba'],[/game|gaming/,'gamepad','#a078bc'],[/facebook|tiktok|youtube|social|mang xa hoi/,'social','#708ec7'],
 [/clean|don dep|lau nha/,'cleaning','#6aa596'],[/money|economy|tai chinh|kinh te/,'money','#b99b50'],[/fashion|trang phuc/,'fashion','#c18091'],
 [/meet|hop|call|goi dien/,'meeting','#77a5bd'],[/travel|di chuyen|commut|di lam/,'travel','#729cb2'],[/draw|paint|ve tranh|creative/,'creative','#c37a79'],
];
const tones=['#7d8bc4','#ba7b94','#6b9f95','#c38b63','#8c9c58','#8b80b6','#5e98ad','#ba9670'];
const normalize=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
export function activityStyle(name){
 const label=normalize(name),match=styles.find(([pattern])=>pattern.test(label));
 if(match)return {icon:match[1],color:match[2],matched:true};
 let hash=0;for(const c of label)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
 return {icon:'activity',color:tones[hash%tones.length],matched:false};
}
export const activityIcon=name=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${activityPaths[name]||activityPaths.activity}"/></svg>`;
