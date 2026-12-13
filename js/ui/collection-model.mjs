import {propertyValue} from '../integrations/notion/NotionGameAuthority.mjs';
export const COLLECTIONS={
 BACKPACKS:{kind:'collectibles',label:'Kỷ vật',db:'3d8d787636c681fa9ffdca8ad00e62f9',title:'Kỷ Vật / Vật Phẩm',image:'Ảnh Kỷ Vật'},
 SPIDERVERSE:{kind:'spiderVerse',label:'Spider-Verse',db:'58e3e157b3c14328bb3b8fa706138cd8',title:'Spider',image:'Snap Card'},
 SUITS:{kind:'suits',label:'Trang phục',db:'81960105f430405990f3d3c88916d1a8',title:'Suit',image:'Suit Preview'},
 GADGETS:{kind:'gadgets',label:'Gadget',db:'e70aff2a0a0b4492bc4631e2753045f3',title:'Gadget',image:'Image'},
 BADGES:{kind:'badges',label:'Huy chương',db:'a9cdb33816314ddfac39c23ba5a095df',title:'Medal',image:'Image'},
 INVENTORY:{kind:'inventory',label:'Túi đồ',db:'432d787636c681c792f3dbb8bc59cf33',title:'Inventory Item',image:'Image'},
};
export function collectionArt(value){
 try{if(typeof value!=='string')return '';if(value.startsWith('['))value=JSON.parse(value)[0];if(value?.startsWith('file://'))value=JSON.parse(decodeURIComponent(value.slice(7))).source;
 const url=new URL(value,'https://spider.huykl.id.vn');if(url.protocol!=='https:'||url.username||url.password||/[\u0000-\u0020\\]/.test(value))return '';
 const own='/huyhoangcva90-lab/spider-man-life-rpg/master/';
 if(url.hostname==='raw.githubusercontent.com'&&url.pathname.startsWith(own))return '/'+url.pathname.slice(own.length)+url.search;
 if(value.startsWith('/')&&!value.startsWith('//'))return value;
 if([...url.searchParams.keys()].some(k=>/signature|credential|token/i.test(k)))return '';
 return url.href;}catch{return '';}
}
const text=value=>typeof value==='string'&&!/^(formulaResult|rollupResult):/.test(value)?value.replace(/\\([\[\]()])/g,'$1'):'';
const bool=value=>value===true||value==='__YES__'?true:value===false||value==='__NO__'?false:null;
export function collectionItem(kind,page){
 if(page.archived||page.in_trash)return null;
 const config=Object.values(COLLECTIONS).find(c=>c.kind===kind);if(!config)throw Error('Unknown collection');
 const row=page.properties?Object.fromEntries(Object.entries(page.properties).map(([key,value])=>[key,propertyValue(value)])):page;
 const id=page.id||page.url?.split('/').pop()?.split('?')[0],name=text(row[config.title]);
 if(!id||!name)return null;
 const status=text(row.Status||row['Trạng Thái']||row.State);let state='unknown';
 if(['Đã thu thập','Unlocked','Equipped','Owned'].includes(status))state='open';
 else if(['Locked','Đang khóa','Chưa tìm thấy'].includes(status))state='locked';
 if(kind==='badges')state=bool(row.Unlocked)===true?'open':bool(row.Unlocked)===false?'locked':'unknown';
 const quantity=kind==='inventory'&&Number.isFinite(row.Quantity)?row.Quantity:null;
 if(kind==='inventory'&&quantity!==null)state=quantity>0?'open':'locked';
 const requirement=text(row.Requirement)||[['Level Req','Cấp'],['Evolution Level Req','Cấp tiến hóa'],['Aura Req','Aura'],['Spider Token Cost','Spider Token']].filter(([key])=>Number.isFinite(row[key])&&row[key]>0).map(([key,label])=>`${label}: ${row[key]}`).join(' · ');
 const fallback=kind==='spiderVerse'&&String(id).replaceAll('-','')==='3e0d787636c681e581c3d57ee83c77f6'?'/assets/spiders_3x4/3e0d787636c681e581c3d57ee83c77f6.jpg':'';
 return {id:String(id),kind,name,image:collectionArt(row[config.image])||collectionArt(row.Image)||fallback,state,status,category:text(row['Phân Loại']||row.Category||row.Tier||row.Kind),district:text(row['Khu Vực']),description:text(row['Ghi Chú & Ký Ức']||row.Description||row.Quote||row['Passive Bonus']||row.Notes),requirement,quantity,equipped:bool(row.Equipped)===true||status==='Equipped',sourceUrl:'https://www.notion.so/'+String(id).replaceAll('-','')};
}
