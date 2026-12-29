const statusArt = {
  'Webbed': ['web','M12 3 4 7v10l8 4 8-4V7ZM12 3v18M4 7l16 10M20 7 4 17M12 8l-4 2v4l4 2 4-2v-4Z'],
  'Web Buildup': ['web','M12 2v20M3 7l18 10M21 7 3 17M12 6l-6 3v6l6 3 6-3V9Z'],
  'Shock': ['electric','m13 2-8 12h6l-1 8 9-13h-6Z'],
  'Stun': ['control','m12 2 2.6 6.6 7 .4-5.4 4.5 1.8 7-6-3.9-6 3.9 1.8-7-5.4-4.5 7-.4Z'],
  'Burn': ['fire','M12 22c-5 0-8-4-7-8 1-3 4-4 3-8 3 1 4 4 4 6 3-3 3-7 2-10 5 4 7 8 7 12 0 5-4 8-9 8Z'],
  'Bleed': ['blood','M12 2c3 4 7 9 7 13a7 7 0 0 1-14 0c0-4 4-9 7-13Z'],
  'Poison': ['poison','M9 3h6M10 3v6l-5 8a3 3 0 0 0 2 4h10a3 3 0 0 0 2-4l-5-8V3M8 15h8'],
  'Regeneration': ['heal','M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6Z'],
  'Barrier': ['guard','m12 2 8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5Z'],
  'Guarded': ['guard','m12 2 8 3v6c0 5-4 8-8 11-4-3-8-6-8-11V5Zm-3 9 2 2 4-5'],
  'Spider-Sense': ['sense','M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm10-2a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z'],
  'Smoke': ['smoke','M4 15c-3-4 2-8 5-6 1-6 10-5 10 1 4 2 4 7-1 7H5m2 3h11'],
  'Airborne': ['sense','m6 10 6-6 6 6m-6-6v16'],
  'Freeze': ['ice','M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 3 3-3M9 20l3-3 3 3M5 9l1 4-4 1M19 9l-1 4 4 1'],
  'Frozen': ['ice','M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 3 3-3M9 20l3-3 3 3'],
  'Chill': ['ice','M12 3v18M5 8l14 8M19 8 5 16'],
  'Chilled': ['ice','M12 3v18M5 8l14 8M19 8 5 16'],
  'Break': ['burst','m12 2 2.4 5.5 6-.8-3.8 4.8 4.2 4.4-5.9-1.1L12 22l-2.9-5.2-5.9 1.1 4.2-4.4L3.6 6.7l6 .8Z'],
  'Burst': ['burst','m12 2 2.4 5.5 6-.8-3.8 4.8 4.2 4.4-5.9-1.1L12 22l-2.9-5.2-5.9 1.1 4.2-4.4L3.6 6.7l6 .8Z'],
  'Explosion': ['burst','m12 2 2.4 5.5 6-.8-3.8 4.8 4.2 4.4-5.9-1.1L12 22l-2.9-5.2-5.9 1.1 4.2-4.4L3.6 6.7l6 .8Z'],
  'Vulnerable': ['debuff','M12 3a9 9 0 1 0 9 9M12 8v5m0 3h.01M15 3l6 6m0-6-6 6'],
  'Exposed': ['debuff','M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Zm7-3 6 6m0-6-6 6'],
  'Marked': ['debuff','M12 2v4m0 12v4M2 12h4m12 0h4M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z'],
  'Corrosion': ['poison','M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5Zm-3 8 6 6m0-6-6 6'],
  'Weaken': ['debuff','M12 4v14m-5-5 5 5 5-5'],
  'Rage': ['burst','M12 21c-4.5 0-8-3.5-8-8 0-3.2 2-6 4-8l1 4c1.5-2.5 3.5-5 3-7 4 2.5 8 6.5 8 11 0 4.5-3.5 8-8 8Z']
};
const impactArt={hit:'m12 2 2 7 7-2-4 6 4 6-7-2-2 5-2-5-7 2 4-6-4-6 7 2Z',crit:'m12 2 2.6 6.6 7 .4-5.4 4.5 1.8 7-6-3.9-6 3.9 1.8-7-5.4-4.5 7-.4Z',dodge:'m17 5 5 7-5 7m-7-14 5 7-5 7m-8-7h5',miss:'M7 7l10 10m0-10L7 17',block:statusArt.Barrier[1]};

export function cueIcon(document,{effect,kind}){
 const [tone,path]=effect?(statusArt[effect]||['neutral','m12 3 9 9-9 9-9-9Z']):[kind,impactArt[kind]||impactArt.hit];
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),stroke=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
 svg.dataset.cue=tone;
 stroke.setAttribute('d',path);stroke.setAttribute('fill','none');stroke.setAttribute('stroke','currentColor');stroke.setAttribute('stroke-width','1.8');stroke.setAttribute('stroke-linejoin','round');
 svg.append(stroke);
 return svg;
}

export function impactKind(hit){
 if(hit.outcome==='Dodge')return 'dodge';
 if(hit.outcome==='Miss')return 'miss';
 if(hit.damage>0)return hit.outcome==='Crit'?'crit':'hit';
 return hit.absorbed>0?'block':null;
}

const statusNames={
 'Webbed':'DÍNH TƠ','Web Buildup':'TÍCH TƠ','Shock':'ĐIỆN GIẬT','Stun':'CHOÁNG',
 'Burn':'BỎNG','Bleed':'CHẢY MÁU','Poison':'TRÚNG ĐỘC','Regeneration':'HỒI PHỤC',
 'Barrier':'LÁ CHẮN','Guarded':'PHÒNG THỦ','Spider-Sense':'GIÁC QUAN NHỆN','Smoke':'MÀN KHÓI','Airborne':'HẤT TUNG',
 'Freeze':'ĐÓNG BĂNG','Frozen':'ĐÓNG BĂNG','Chill':'TÍCH BĂNG','Chilled':'BĂNG GIÁ','Break':'NỔ','Burst':'NỔ','Explosion':'NỔ',
 'Vulnerable':'YẾU ĐIỂM','Exposed':'LỘ SƠ HỞ','Marked':'ĐÁNH DẤU','Corrosion':'ĂN MÒN','Weaken':'SUY YẾU','Rage':'CUỒNG NỘ'
};

export function statusCap(event){
 const label=statusNames[event.name]||event.name;
 if(!label||event.consumed)return null;
 const detail=event.meter>0?` ${event.meter}/100`:event.stacks>1?` ×${event.stacks}`:'';
 return {text:label+detail,effect:event.name};
}

const statusDescriptions={
 'Webbed':'Giảm né tránh và trói chân mục tiêu.',
 'Web Buildup':'Đủ 100% sẽ kích hoạt Dính Tơ.',
 'Shock':'Sát thương điện theo lượt; đủ ngưỡng sẽ Choáng.',
 'Stun':'Mất lượt hành động tiếp theo.',
 'Burn':'Gây sát thương lửa mỗi lượt & giảm sát thương đánh ra.',
 'Bleed':'Chảy máu theo cộng dồn mỗi lượt.',
 'Poison':'Trúng độc theo cộng dồn mỗi lượt.',
 'Regeneration':'Hồi HP vào cuối lượt.',
 'Barrier':'Hấp thụ sát thương trước khi trừ HP.',
 'Guarded':'Giảm sát thương nhận vào.',
 'Spider-Sense':'Tăng khả năng né đòn.',
 'Smoke':'Giảm độ chính xác của đòn đánh tới.',
 'Airborne':'Đang bị hất tung trên không.',
 'Freeze':'Đóng băng · khóa hoặc làm chậm lượt đánh.',
 'Frozen':'Đòn trực tiếp gây sát thương kế tiếp chắc chắn trúng chí mạng.',
 'Chill':'Đủ ngưỡng sẽ tạo Băng Giá hoặc Đóng Băng.',
 'Break':'Phá giáp · đủ 100% sẽ kích Nổ.',
 'Burst':'Kích nổ sát thương diện rộng.',
 'Explosion':'Nổ phá giáp · gây thêm sát thương & Yếu Điểm.',
 'Vulnerable':'Nhận thêm sát thương khi bị đánh trúng.',
 'Exposed':'Tăng tỉ lệ chí mạng / trúng đòn.',
 'Marked':'Bị đánh dấu mục tiêu ưu tiên.',
 'Corrosion':'Ăn mòn giáp vật lý.',
 'Weaken':'Giảm sát thương gây ra.',
 'Rage':'Tăng sát thương tấn công.'
};

export function effectTooltip(effect){
 const name=statusNames[effect?.name]||effect?.name||'';
 const parts=[name];
 if(effect?.name==='Frozen'&&(typeof effect.skipPending==='boolean'||typeof effect.critPending==='boolean')){
  if(effect.skipPending)parts.push('Bỏ 1 hành động');
  if(effect.critPending)parts.push(statusDescriptions.Frozen);
  if(effect.remaining>0)parts.push(`Còn ${effect.remaining} lượt`);
  if(effect.stacks>1)parts.push(`×${effect.stacks} tầng`);
  return parts.join(' · ');
 }
 if(effect?.remaining>0)parts.push(`Còn ${effect.remaining} lượt`);
 if(effect?.stacks>1)parts.push(`×${effect.stacks} tầng`);
 if(effect?.meter>0)parts.push(`${effect.meter}/${effect.maxMeter??100}`);
 const desc=statusDescriptions[effect?.name];
 if(desc)parts.push(desc);
 return parts.join(' · ');
}
