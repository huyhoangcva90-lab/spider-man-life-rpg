import {HERO_PAGE_ID,cleanId,propertyValue,sameId} from '../../js/integrations/notion/NotionGameAuthority.mjs';
import {NOTION_GAME_DATABASES as DB} from '../../js/integrations/notion/NotionRecords.mjs';
import {gadgetQuote,sameShopQuote} from '../../js/game/ShopQuote.mjs';
import {fail,localDay} from './combat.mjs';
import {relation} from './quest.mjs';
import {levelFromExperience} from './progression.mjs';

const number=value=>({number:value});
const select=name=>({select:{name}});
const rich=content=>({rich_text:[{text:{content}}]});
const rel=ids=>({relation:ids.map(id=>({id}))});
const value=(page,key)=>propertyValue(page.properties?.[key]);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const sameStock=(a,b)=>a.quantity===b.quantity&&a.state===b.state&&a.event===b.event;
const noStock={quantity:0,state:'Draft',event:null};
const playStatuses=['Ready','Victory','Defeat'];
const slotNames=['Gadgets Slot 1','Gadgets Slot 2'];

async function livePage(call,id,db){
 const p=await call('/v1/pages/'+id);
 if(p.archived||p.in_trash||!sameId(p.parent?.database_id,db))throw fail('Bản ghi không còn thuộc danh mục đã xác nhận.');
 return p;
}
async function singleRelation(call,page,field){
 const links=await relation(call,page,field);
 if(links.length!==1)throw fail('Cần đúng một liên kết '+field+'.');
 return links[0];
}
const stockOf=page=>page?{quantity:value(page,'Quantity'),state:value(page,'State'),event:value(page,'Last Event Key')||null}:noStock;
async function verifyOwnerAndGadget(call,page,gadgetId){
 return sameId(await singleRelation(call,page,'Hero'),HERO_PAGE_ID)&&sameId(await singleRelation(call,page,'Gadget'),gadgetId);
}

export async function findGadgetInventory(call,gadgetId){
 const result=await call('/v1/databases/'+DB.inventory+'/query','POST',{page_size:2,filter:{and:[
  {property:'Hero',relation:{contains:HERO_PAGE_ID}},{property:'Gadget',relation:{contains:gadgetId}}
 ]}});
 if(!Array.isArray(result.results)||result.has_more||result.results.length>1)throw fail('Cần đối chiếu các dòng tồn kho trùng Gadget.');
 const row=result.results[0];
 if(row&&(row.archived||row.in_trash||!sameId(row.parent?.database_id,DB.inventory)||!await verifyOwnerAndGadget(call,row,gadgetId)))throw fail('Không xác nhận được tồn kho của Hero.');
 return row??null;
}

async function gadgetForHero(call,gadgetId,hero){
 const gadget=await livePage(call,gadgetId,DB.gadgets);
 if(value(gadget,'Rules Ready')!==true||value(gadget,'Gadget Use')!=='Active'||value(gadget,'Off-turn')!==true)throw fail('Gadget chưa có cấu hình sử dụng ngoài lượt.');
 const min=value(gadget,'Level Req');
 const level=levelFromExperience(value(hero,'Exp'))??value(hero,'Level');
 if(!integer(min)||!integer(level)||level<min)throw fail('Hero chưa đủ cấp để dùng Gadget.');
 const required=await relation(call,gadget,'Required Skill Node');
 if(required.length){
  const learned=await relation(call,hero,'Learned Nodes');
  if(!required.every(id=>learned.includes(id)))throw fail('Hero chưa học đủ node để mở Gadget.');
 }
 return gadget;
}

async function shopProduct(call,id,hero){
 const p=await livePage(call,id,DB.shop);
 if(value(p,'Store Type')!=='Gadget'||value(p,'Rules Ready')!==true||value(p,'Game Enabled')!==true||
    !sameId(await singleRelation(call,p,'Check Hero'),hero.id))throw fail('Sản phẩm Gadget chưa mở bán cho Hero.');
 const gadgetId=await singleRelation(call,p,'Gadget');
 const quote=gadgetQuote(Object.fromEntries(Object.entries(p.properties).map(([key,value])=>[key,propertyValue(value)])));
 return {gadgetId,quote};
}

export async function makePurchasePlan(call,hero,input,validateDevice){
 if(!playStatuses.includes(value(hero,'Battle Status')))throw fail('Chỉ mua Gadget ngoài trận.');
 const {gadgetId,quote}=await shopProduct(call,input.productId,hero);
 if(!sameShopQuote(quote,input.quote))throw fail('Giá hoặc số lượng đã đổi. Đọc lại Shop trước khi mua.');
 const gadget=await gadgetForHero(call,gadgetId,hero);
 await validateDevice(call,gadget);
 const row=await findGadgetInventory(call,gadgetId);
 const before=stockOf(row);
 if(!integer(before.quantity)||!Number.isSafeInteger(before.quantity+quote.quantity)||row&&!['Owned','Exhausted'].includes(before.state))throw fail('Tồn kho cần đối chiếu trước khi mua.');
 const balances={},writes={},expected={};
 for(const [key,cost]of Object.entries(quote.costs)){
  if(cost===0)continue;
  const property=hero.properties?.[key],amount=propertyValue(property)??0;
  if(property?.type!=='number'||!integer(amount)||amount<cost)throw fail('Không đủ '+key+'.');
  balances[key]=amount;writes[key]=number(amount-cost);expected[key]=property;
 }
 const sourceKey='shop-v4:'+input.actionId;
 return {kind:'gadget-purchase',sourceKey,productId:cleanId(input.productId),gadgetId,gadgetName:value(gadget,'Gadget'),
  quote,itemId:row?.id??null,balances,writes,expected,before,after:{quantity:before.quantity+quote.quantity,state:'Owned',event:sourceKey},
  guards:{'Battle Status':hero.properties['Battle Status']}};
}

export async function preparePurchaseStock(call,plan,persist){
 const hero=await livePage(call,HERO_PAGE_ID,DB.heroProfile);
 const product=await shopProduct(call,plan.productId,hero);
 if(!sameId(product.gadgetId,plan.gadgetId)||!sameShopQuote(product.quote,plan.quote))throw fail('Reconcile: cấu hình sản phẩm đã thay đổi.');
 let row=await findGadgetInventory(call,plan.gadgetId);
 if(!row){
  if(plan.itemId||plan.inventoryCreateStarted)throw fail('Reconcile: chưa xác nhận được kết quả tạo Inventory.');
  plan.inventoryCreateStarted=true;
  await persist();
  row=await call('/v1/pages','POST',{parent:{database_id:DB.inventory},properties:{
   'Inventory Item':{title:[{text:{content:plan.gadgetName}}]},
   Hero:rel([HERO_PAGE_ID]),Gadget:rel([plan.gadgetId]),'Shop Product':rel([plan.productId]),
   Quantity:number(0),State:select('Draft'),'Last Event Key':rich(plan.sourceKey)
  }});
 }
 if(plan.itemId?!sameId(plan.itemId,row.id)||!sameStock(stockOf(row),plan.before)&&!sameStock(stockOf(row),plan.after):
    !plan.inventoryCreateStarted||stockOf(row).event!==plan.sourceKey||stockOf(row).quantity!==0||stockOf(row).state!=='Draft'){
  throw fail('Reconcile: tồn kho đã thay đổi.');
 }
 if(!plan.itemId){plan.itemId=row.id;plan.before=stockOf(row);await persist();}
}

export async function confirmGadgetStock(call,plan){
 const row=await livePage(call,plan.itemId,DB.inventory);
 if(!await verifyOwnerAndGadget(call,row,plan.gadgetId))throw fail('Reconcile: liên kết Inventory đã thay đổi.');
 if(sameStock(stockOf(row),plan.after))return;
 if(!sameStock(stockOf(row),plan.before))throw fail('Reconcile: số lượng Inventory đã thay đổi.');
 await call('/v1/pages/'+row.id,'PATCH',{properties:{
  Quantity:number(plan.after.quantity),State:select(plan.after.state),'Last Event Key':rich(plan.after.event)
 }});
 if(!sameStock(stockOf(await livePage(call,row.id,DB.inventory)),plan.after))throw fail('Reconcile: chưa xác nhận số lượng Inventory.');
}

export async function linkPurchaseStock(call,plan){
 const gadget=await livePage(call,plan.gadgetId,DB.gadgets);
 const inventory=await relation(call,gadget,'Inventory');
 if(inventory.includes(cleanId(plan.itemId)))return;
 await call('/v1/pages/'+gadget.id,'PATCH',{properties:{'Inventory':rel([...inventory,plan.itemId])}});
 if(!(await relation(call,await livePage(call,gadget.id,DB.gadgets),'Inventory')).includes(cleanId(plan.itemId)))throw fail('Reconcile: chưa xác nhận liên kết tồn kho trên Gadget.');
}

export async function planGadgetUse(call,hero,input){
 const day=localDay(),uses=value(hero,'Gadget Uses Today');
 if(value(hero,'Energy Reset Date')!==day||value(hero,'Gadget Usage Date')!==day||!integer(uses))throw fail('Cần reset tài nguyên Gadget cho ngày hiện tại.');
 if(uses>=2)throw fail('Đã dùng tối đa 2 Gadget hôm nay.');
 const ids=await Promise.all(slotNames.map(name=>relation(call,hero,name)));
 const gadgetId=cleanId(input.gadgetId);
 if(ids.some(list=>list.length>1)||!ids.flat().includes(gadgetId))throw fail('Gadget chưa được gắn vào ô.');
 const device=await gadgetForHero(call,gadgetId,hero);
 const row=await findGadgetInventory(call,gadgetId);
 const stockBefore=stockOf(row);
 if(!integer(stockBefore.quantity)||stockBefore.quantity<1||stockBefore.state!=='Owned')throw fail('Túi đồ không còn Gadget.');
 const quantity=stockBefore.quantity-1;
 return {device,uses,gadgetId,itemId:row.id,stockBefore,stockAfter:{
  quantity,state:quantity===0?'Exhausted':'Owned',event:'combat-v4:'+input.actionId
 }};
}

export async function preflightGadgetUseStock(call,plan){
 const row=await livePage(call,plan.itemId,DB.inventory);
 if(!await verifyOwnerAndGadget(call,row,plan.gadgetId)||!sameStock(stockOf(row),plan.stockBefore)&&!sameStock(stockOf(row),plan.stockAfter))throw fail('Reconcile: tồn kho Gadget đã thay đổi.');
}

export async function makeEquipGadgetPlan(call,hero,input){
 if(!playStatuses.includes(value(hero,'Battle Status')))throw fail('Chỉ đổi Gadget ngoài trận.');
 const row=await livePage(call,input.itemId,DB.inventory);
 const gadgetId=await singleRelation(call,row,'Gadget');
 if(!await verifyOwnerAndGadget(call,row,gadgetId))throw fail('Gadget không thuộc Hero.');
 if(input.slot!==null){
  if(value(row,'State')!=='Owned'||!(value(row,'Quantity')>0))throw fail('Hero chưa có Gadget trong túi đồ.');
  await gadgetForHero(call,gadgetId,hero);
 }
 const before=await Promise.all(slotNames.map(name=>relation(call,hero,name)));
 if(before.some(ids=>ids.length>1))throw fail('Mỗi ô Gadget chỉ được chứa một món.');
 const after=before.map((ids,index)=>index+1===input.slot?[gadgetId]:ids.filter(id=>!sameId(id,gadgetId)));
 if(input.slot===null&&before.every(ids=>!ids.includes(gadgetId)))throw fail('Gadget chưa được trang bị.');
 const writes=Object.fromEntries(slotNames.map((name,index)=>[name,rel(after[index])]));
 const expected=Object.fromEntries(slotNames.map(name=>[name,hero.properties[name]]));
 return {kind:'gadget-equip',itemId:row.id,gadgetId,before,after,writes,expected,
  guards:{'Battle Status':hero.properties['Battle Status']}};
}
