import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
import {decodeAnimator,decodeTexture} from './cosmic-source.mjs';
const root=process.env.COSMIC_GAME_ROOT;if(!root)throw Error('Set COSMIC_GAME_ROOT to the installed game; files are read only.');
const sharp=(await import(process.env.SHARP_MODULE?pathToFileURL(process.env.SHARP_MODULE).href:'sharp')).default;
const registry=JSON.parse(await fs.readFile('data/enemy-assets.json','utf8')),records=[];
const targets=new Map(registry.records.filter(r=>r.actorCodeSource==='Notion Notes').map(r=>[r.pageId,{id:r.pageId,code:r.actorCode}]));
try{for(const r of JSON.parse(await fs.readFile('data/cosmic-campaign.json','utf8')).records.flatMap(r=>r.sourceRoster||[])){const previous=targets.get(r.id);if(previous&&previous.code!==r.code)throw Error('Conflicting actor identity '+r.id);targets.set(r.id,r);}}catch(error){if(error.code!=='ENOENT')throw error;}
for(const target of targets.values()){
 const code=target.code;
 if(!/^[a-zA-Z0-9]+$/.test(code))throw Error('Invalid actor code');
 const folder=await fs.access(path.join(root,'Content/Animations/Enemies',code)).then(()=> 'Enemies',()=> 'Bosses');
 const base=path.join(root,'Content/Animations',folder,code),animation=await fs.readFile(path.join(base,code+'.zpbn')),texture=await fs.readFile(path.join(base,code+'Texture.zxnb'));
 const source=decodeAnimator(animation),image=decodeTexture(texture),clip=source.animations.find(c=>c.name==='Idle')||source.animations.find(c=>c.name==='Walk')||(code==='MasterMold'?source.animations.find(c=>c.name==='Cutsceneidle'):null);
 if(!clip?.frames.length||clip.frames.some(f=>f.textureId!==0||f.rect[2]<=0||f.rect[3]<=0||f.duration<0||f.duration===0&&clip.frames.length!==1))throw Error('Unsupported clip '+code);
 const x0=Math.floor(Math.min(...clip.frames.map(f=>f.pos[0]))),y0=Math.floor(Math.min(...clip.frames.map(f=>f.pos[1])));
 const width=Math.ceil(Math.max(...clip.frames.map(f=>f.pos[0]+f.rect[2])))-x0,height=Math.ceil(Math.max(...clip.frames.map(f=>f.pos[1]+f.rect[3])))-y0;
 const layers=[];for(const [i,f]of clip.frames.entries()){const [left,top,w,h]=f.rect;if(left<0||top<0||left+w>image.width||top+h>image.height)throw Error('Out-of-bounds frame '+code);
  const input=await sharp(image.rgba,{raw:{width:image.width,height:image.height,channels:4}}).extract({left,top,width:w,height:h}).png().toBuffer();layers.push({input,left:i*width+Math.round(f.pos[0]-x0),top:Math.round(f.pos[1]-y0)});
 }
 const filename='/assets/notion-actors/cosmic-original-'+code,idle=filename+'-idle.png',sprite=filename+'.png';
 await sharp({create:{width:width*clip.frames.length,height,channels:4,background:'#00000000'}}).composite(layers).png().toFile('.'+idle);
 await sharp('.'+idle).extract({left:0,top:0,width,height}).png().toFile('.'+sprite);
 const row=registry.records.find(r=>r.pageId===target.id);if(!row)throw Error('Missing exact actor mapping '+code);
 row.actorCode=code;row.actorCodeSource=row.actorCodeSource||'Source scene + canonical Notion name';
 row.sprite=sprite;row.sourceKind='cosmic-original-extracted';row.animated={path:idle,width,height,frames:clip.frames.length,durations:clip.frames.map(f=>f.duration),sourceClip:clip.name,loopFrame:clip.loopFrame};row.status='local-sprite';row.notionImage='https://spider.huykl.id.vn'+sprite;row.hasIdlePose=true;
 records.push({pageId:row.pageId,actorCode:code,sprite,animated:row.animated,source:'Content/Animations/'+folder+'/'+code,animationSHA256:createHash('sha256').update(animation).digest('hex'),textureSHA256:createHash('sha256').update(texture).digest('hex'),frames:clip.frames.map(f=>({rect:f.rect,pos:f.pos,duration:f.duration}))});
}
await fs.writeFile('data/enemy-assets.json',JSON.stringify(registry,null,2)+'\n');
await fs.writeFile('data/cosmic-source-actors.json',JSON.stringify({sourceGame:'MARVEL Cosmic Invasion',method:'Read-only raw-deflate/XNB and Animator2d readers verified against ParisSerializers.dll IL; no game process executed.',records},null,2)+'\n');
console.log(JSON.stringify(records.map(r=>({actor:r.actorCode,clip:r.animated.sourceClip,frames:r.animated.frames,width:r.animated.width,height:r.animated.height}))));
