import { cityBackdrop, drawPlateTile, masonry, seed, spiderActor, waterTower, wrap } from './LifePixelArt.mjs';
import { drawCosmicHero, drawSeatedSpider } from './LifeRooftopRest.mjs';
import { drawLifeSprite } from './LifeSpriteAssets.mjs';

const tiles = [[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]];

const districts = {
  photo: ['districts',0,'Điểm ngắm Manhattan','Canh khung ảnh','dusk'],
  street: ['districts',1,'Phố gạch nâu','Ghé điểm hẹn khu phố','day'],
  lookout: ['districts',2,'Trạm quan sát trên cao','Quan sát tín hiệu thành phố','night'],
  garden: ['districts',3,'Vườn trên mái','Xem lại kỷ vật','dusk'],
  museum: ['interiors',0,'Phòng trưng bày khu phố','Quan sát hiện vật','day'],
  studio: ['interiors',1,'Phòng thu trên gác','Nghe và so dạng sóng','night'],
  signals: ['interiors',2,'Trạm dò tín hiệu','Đọc tín hiệu từ thiết bị','night']
};

const profileKeys = { photography:'photo', community:'street', surveillance:'lookout', reflection:'garden', sound:'studio', hacking:'signals', rest:'garden' };
const sceneKeys = { city_cultural_museum_mission_sm2:'museum' };

export function districtView(scene) {
  const key = Object.hasOwn(sceneKeys,scene.sceneId) ? sceneKeys[scene.sceneId]
    : Object.hasOwn(profileKeys,scene.profile) ? profileKeys[scene.profile] : 'street';
  const [plate,tile,title,action,hour] = districts[key];
  return { kind:'district', key, plate, tile, title, action, hour, id:scene.sceneId };
}

function fillDistrict(art,view,hour,t) {
  const r=art.rect.bind(art);
  if(view.plate==='districts') {
    cityBackdrop(art,hour,0,t);
    if(view.key==='street') {
      masonry(art,6,40,151,193,'#865962','#4e384d','#c78e78',3);
      masonry(art,326,32,154,201,'#745262','#463849','#a77978',4);
      r(0,231,480,39,'#575063'); r(0,245,480,2,'#d0a098');
    } else {
      r(0,211,480,59,'#36384e'); r(0,204,480,9,'#8b6778');
      waterTower(art,view.key==='lookout'?390:55,170);
      for(let i=0;i<11;i++) r(i*44,239,28,1,'#655069');
    }
  } else {
    r(0,0,480,202,'#252b43'); r(0,202,480,68,'#3d384b');
    for(const x of [25,391]) { r(x,30,64,167,'#413958'); r(x+7,37,49,148,'#6f5970'); }
    r(159,74,162,81,'#524666'); r(165,80,150,69,'#90808d');
    r(136,159,208,6,'#b58f91'); r(144,165,194,32,'#4f465a');
  }
}

function drawCamera(art,x,y,flash) {
  const r=art.rect.bind(art);
  r(x,y,15,9,'#212338'); r(x+2,y-2,6,3,'#686b83');
  r(x+10,y+2,6,5,'#607d8e'); r(x+13,y+3,2,3,'#d1e6de');
  if (flash) {
    r(x+14,y-4,9,16,'#ffffc34f');
    r(x+12,y+2,13,3,'#fff2bf'); r(x+18,y-2,1,12,'#fff2bf');
  }
}

function drawSignal(art,x,y,t,kind) {
  const r=art.rect.bind(art);
  r(x-3,y-4,82,44,'#141c2a'); r(x,y,76,36,'#173141');
  r(x+3,y+4,70,1,'#81aebd');
  for(let j=0;j<3;j++) r(x+5,y+11+j*8,65,1,'#365363');
  if (kind==='studio') {
    for(let j=0;j<23;j++) {
      const h=2+Math.round(Math.abs(Math.sin(j*1.4+t*4))*14);
      r(x+5+j*3,y+21-Math.floor(h/2),2,h,j%4?'#aceaac':'#eeb78c');
    }
  } else {
    for(let j=0;j<9;j++) {
      const a=y+16+seed(j+2)*13,b=y+16+seed(j+3)*13;
      art.line(x+5+j*7,a,x+12+j*7,b,'#9ed8cb');
    }
    r(x+5+wrap(t*16,64),y+9,1,21,'#b4e9dc9b');
  }
  r(x+32,y+36,10,5,'#334958'); r(x+26,y+40,22,2,'#617984');
}

export function drawDistrict(art,plate,view,t,hour,effects,weather,sprites,assets=null,suitFilter='none') {
  const r=art.rect.bind(art), c=art.ctx, { key,id }=view;
  if (plate) drawPlateTile(c,plate,tiles[view.tile]);
  else fillDistrict(art,view,hour,t);
  if (key==='photo') {
    const aim=Math.round(Math.sin(t*2)*3);
    const floor=plate?249:228;
    if (!drawCosmicHero(c,assets,'Idle',187,floor,{scale:0.65,t,filter:suitFilter})) spiderActor(art,187,floor,{pose:'phone',scale:1.12,t});
    const flash=effects&&wrap(t,7)>6.84;
    if (!drawLifeSprite(c,sprites,'prop_camera',211,floor-27+aim,{height:12})) drawCamera(art,203,floor-29+aim,flash);
    if(flash) drawLifeSprite(c,sprites,'fx_flash',222,floor-30+aim,{height:24});
  } else if (key==='street') {
    const walk=wrap(t,7), x=182+Math.min(99,walk*42);
    if (!drawCosmicHero(c,assets,walk<2.35?'Sprint':'Idle',x,229,{scale:0.65,t,filter:suitFilter})) spiderActor(art,x,229,{pose:walk<2.35?'run':'carry',scale:1.08,t});
    if(walk>=2.35 && !drawLifeSprite(c,sprites,'prop_parcel',x+29,217,{height:14})) { r(x+20,205,17,12,'#9f705b'); r(x+20,205,17,2,'#e0b48c'); r(x+28,205,2,12,'#c79570'); }
  } else if (key==='lookout') {
    if (!drawCosmicHero(c,assets,'Land',171,plate?181:205,{scale:0.65,t,filter:suitFilter})) drawSeatedSpider(art,171,plate?181:205,1,t,{effects});
    const blink=!effects||Math.sin(t*4)>-.2;
    if (!plate) {
      r(295,184,26,15,'#263746'); r(295,183,26,2,'#a3b4ad');
      art.line(307,183,310,159,'#b1b7ac',2);
    }
    drawLifeSprite(c,sprites,'prop_scanner',273,plate?184:202,{height:17});
    if (blink) r(plate?405:312,plate?6:189,3,2,'#ff8b79');
    if (id.includes('tower') && effects) art.line(plate?405:310,plate?7:157,plate?414:327,plate?16:142,'#b7cdcc85');
  } else if (key==='garden') {
    const y=plate?194:205;
    if (!drawCosmicHero(c,assets,'Land',250,y,{scale:0.65,t,filter:suitFilter})) drawSeatedSpider(art,250,y,0,t,{effects});
    if (id.includes('postcard')) {
      if (!drawLifeSprite(c,sprites,'prop_postcard',277,y-19,{height:11})) { r(270,y-22,11,8,'#e2af8d'); r(272,y-20,7,3,'#8c6878'); }
    }
    else if (!drawLifeSprite(c,sprites,'prop_capsule',293,y+3,{height:13})) {
      r(281,y-6,14,7,'#695774'); r(281,y-6,14,2,'#b49bb5');
    }
  } else if (key==='museum') {
    if (!drawCosmicHero(c,assets,'Idle',193,230,{scale:0.65,t,filter:suitFilter})) spiderActor(art,193,230,{pose:'stand',scale:1.1,t});
    if(effects) r(276,117+wrap(t*8,28),1,1,'#f7ddb2');
  } else {
    drawSignal(art,220,plate?140:118,t,key);
    if(key==='studio') drawLifeSprite(c,sprites,'prop_headphones',321,plate?196:172,{height:22});
    if (!drawCosmicHero(c,assets,'Land',192,plate?223:195,{scale:0.68,t,filter:suitFilter})) drawSeatedSpider(art,192,plate?223:195,key==='studio'?1:2,t,{effects});
  }
  if (effects && view.plate==='districts') {
    for(let i=0;i<14;i++) {
      const x=wrap(i*59-t*5,480),y=wrap(i*43+t*(weather==='rain'?115:3),270);
      if(weather==='rain') art.line(x,y,x-3,y+11,'#d3d3ec77');
      else { c.globalAlpha=.5; r(x,y,1,1,'#f6e1be'); c.globalAlpha=1; }
    }
  }
  return view.action;
}
