import {localDay,fail} from './combat.mjs';

const DAILY_ENERGY={poor:8,average:9,good:10};
export const dailyEnergyFor=sleep=>typeof sleep==='string'&&Object.hasOwn(DAILY_ENERGY,sleep)?DAILY_ENERGY[sleep]:null;
export const validGameDay=day=>typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day);

export function dailyResetPlan(heroPage,profile,input,now=Date.now()){
 const day=localDay(now),energy=dailyEnergyFor(input.sleep);
 if(input.day!==day||energy===null)throw fail('Ngày đã thay đổi. Tải lại trước khi reset tài nguyên.');
 if(!['Ready','Victory','Defeat'].includes(profile['Battle Status']))throw fail('Kết thúc hoặc đóng trận cũ trước khi reset tài nguyên.');
 const previousDay=profile['Energy Reset Date'];
 if(previousDay!==null&&(!validGameDay(previousDay)||previousDay>=day))throw fail('Tài nguyên đã reset hôm nay hoặc ngày reset cần kiểm tra.');
 const writes={
  Energy:{number:energy},'Daily Energy':{number:energy},'Battle Point':{number:0},
  'Energy Reset Date':{date:{start:day}},'Gadget Usage Date':{date:{start:day}},'Gadget Uses Today':{number:0}
 };
 const expected={};
 for(const [field,write] of Object.entries(writes)){
  const current=heroPage.properties?.[field];
  if(current?.type!==Object.keys(write)[0])throw fail('Hero chưa có đúng cấu hình '+field+'.');
  expected[field]=current;
 }
 const before={energy:profile.Energy,bp:profile['Battle Point'],dailyEnergy:profile['Daily Energy'],day:previousDay};
 if(!Number.isFinite(before.energy)||before.energy<0||!Number.isFinite(before.bp)||before.bp<0)throw fail('Số dư EN hoặc BP cần kiểm tra.');
 return {kind:'daily-reset',writes,expected,before,after:{energy,bp:0,dailyEnergy:energy,day},sleep:input.sleep,
  guards:{'Battle Status':heroPage.properties['Battle Status'],'Battle Instance ID':heroPage.properties['Battle Instance ID']??null}};
}
