import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
import {decodeArtScene,decodeTexture,decodeAnimator} from './cosmic-source.mjs';
const root=process.env.COSMIC_GAME_ROOT;if(!root)throw Error('Set COSMIC_GAME_ROOT');
const sharp=(await import(process.env.SHARP_MODULE?pathToFileURL(process.env.SHARP_MODULE).href:'sharp')).default;
const maps=JSON.parse(await fs.readFile('output/current-maps-private.json','utf8')).filter(r=>r.properties['Source Game']?.multi_select?.some(s=>s.name==='Cosmic Invasion'));
const text=p=>(p?.rich_text||p?.title||[]).map(t=>t.plain_text||t.text?.content||'').join('');
const records=[];await fs.mkdir('assets/battle-maps/cosmic-original',{recursive:true});
for(const map of maps){
 const key=text(map.properties['Map Key']),number=Number(key.match(/^cosmic-(\d+)-/)?.[1]);if(!Number.isInteger(number)||number<0||number>15)throw Error('Unknown campaign map');
 const level=number?'Level'+String(number).padStart(2,'0'):'LevelPrologue',folder=path.join(root,'Content/Level/Scene2d',level),textures=new Map(),animations=new Map();
 const safe=p=>{const full=path.resolve(root,'Content',p.replaceAll('\\','/')+'.zxnb');if(!full.startsWith(path.resolve(root,'Content')+path.sep))throw Error('Unsafe source');return full;};
 async function texture(p){if(!textures.has(p))textures.set(p,decodeTexture(await fs.readFile(safe(p))));return textures.get(p);}
 function flatten(rows,parent=[0,0]){return rows.flatMap(w=>{const o=w.object||w;if(o.omittedDynamicObject)return [];const position=[(o.position?.[0]||0)+parent[0],(o.position?.[1]||0)+parent[1],o.position?.[2]||0];return [{...o,position},...flatten(o.children||[],position)];});}
 let scene,source,candidate;
 for(const name of (await fs.readdir(folder)).filter(n=>/Art\.zpbn$/i.test(n)).sort()){
  const parsed=decodeArtScene(await fs.readFile(path.join(folder,name))),objects=flatten(parsed.objects),wide=[];
  for(const o of objects.filter(o=>o.type==='TextureGameObjectReadWriter'&&o.active)){const t=await texture(o.texture);if(t.width>=480&&t.height>=270)wide.push({...o,dimensions:[t.width,t.height]});}
  const ground=wide.find(o=>/Main Ground/.test(o.priority?.id)&&/Ground|Main0/i.test(o.texture))||wide.find(o=>/Ground|Main0/i.test(o.texture))||wide[0];if(ground){scene={...parsed,objects};source=name;candidate=ground;break;}
 }
 if(!candidate)throw Error('No usable source background '+level);
 const [cw,ch]=candidate.dimensions,origin=candidate.origin||[0,0];
 const groundImage=await texture(candidate.texture);let crop=[0,0],best=-Infinity;
 for(let y=0;y<=ch-270;y+=12)for(let x=0;x<=Math.min(cw-480,640);x+=40){let occupied=0,bottom=0,count=0,bottomCount=0;for(let sy=0;sy<270;sy+=18)for(let sx=0;sx<480;sx+=24){const alpha=groundImage.rgba[((y+sy)*cw+x+sx)*4+3];count++;if(alpha>32)occupied++;if(sy>=198){bottomCount++;if(alpha>32)bottom++;}}const score=occupied/count*100+bottom/bottomCount*40+y/ch*.01-Math.abs(x-160)/cw*.001;if(score>best){best=score;crop=[x,y];}}
 const camera=[Math.round(candidate.position[0]-origin[0]+crop[0]),Math.round(candidate.position[1]-origin[1]+crop[1]),480,270],layers=[];let omitted=0;
 async function layer(input,x,y,flipX=false,flipY=false,color=[255,255,255,255]){
  let p=sharp(input);if(flipX)p=p.flop();if(flipY)p=p.flip();if(color.some((v,i)=>v!==255))p=p.linear(color.map(n=>n/255),[0,0,0,0]);
  const image=await p.png().toBuffer(),meta=await sharp(image).metadata();let left=Math.round(x-camera[0]),top=Math.round(y-camera[1]);const sx=Math.max(0,-left),sy=Math.max(0,-top),w=Math.min(meta.width-sx,480-Math.max(0,left)),h=Math.min(meta.height-sy,270-Math.max(0,top));if(w<=0||h<=0)return;
  layers.push({input:await sharp(image).extract({left:sx,top:sy,width:w,height:h}).png().toBuffer(),left:Math.max(0,left),top:Math.max(0,top)});
 }
 const priority=o=>{const key=o.priority?.id||'';const background=key.match(/Background (\d+)/);return background?-100-Number(background[1]):/Pit Ground/.test(key)?0:/Main Ground/.test(key)?10:/Overlay/.test(key)?20:/Foreground/.test(key)?100:30;};
 for(const o of scene.objects.filter(o=>o.active).sort((a,b)=>priority(a)-priority(b))){
  if(o.type==='TextureGameObjectReadWriter'){
   const t=await texture(o.texture);let image=sharp(t.rgba,{raw:{width:t.width,height:t.height,channels:4}});
   if(o.cropSize[0]>0&&o.cropSize[1]>0)image=image.extract({left:o.cropPos[0],top:o.cropPos[1],width:o.cropSize[0],height:o.cropSize[1]});
   await layer(await image.png().toBuffer(),o.position[0]-o.origin[0]-(camera[0]+240)*o.parallax[0],o.position[1]-o.origin[1]-(camera[1]+135)*o.parallax[1],o.flipX,o.flipY,o.color);
  }else if(o.type==='BasicAnimatedGameObjectReadWriter'&&o.visible){
   try{const animFile=path.resolve(root,'Content',o.animationSet.replaceAll('\\','/')+'.zpbn');if(!animFile.startsWith(path.resolve(root,'Content')+path.sep))throw Error('Unsafe animation');if(!animations.has(animFile))animations.set(animFile,decodeAnimator(await fs.readFile(animFile)));const a=animations.get(animFile),c=a.animations.find(c=>c.name===o.animation.id)||(!o.animation.id?a.animations[0]:null),f=c?.frames[Math.max(0,Math.min(o.initialFrame,c.frames.length-1))];if(!f||!a.textures[f.textureId])throw Error('Missing source pose');const t=await texture(path.relative(path.join(root,'Content'),path.join(path.dirname(animFile),a.textures[f.textureId])).replaceAll('\\','/'));
    const [x,y,w,h]=f.rect;if(w<=0||h<=0)continue;const image=await sharp(t.rgba,{raw:{width:t.width,height:t.height,channels:4}}).extract({left:x,top:y,width:w,height:h}).png().toBuffer();await layer(image,o.position[0]+(o.flipX?-f.pos[0]-w:f.pos[0])-(camera[0]+240)*o.parallax[0],o.position[1]+f.pos[1]-(camera[1]+135)*o.parallax[1],o.flipX,o.flipY,o.color);
   }catch{omitted++;}
  }
 }
 const [r,g,b,a]=scene.background,file='/assets/battle-maps/cosmic-original/'+key+'.webp';const composed=await sharp({create:{width:480,height:270,channels:4,background:{r,g,b,alpha:a/255}}}).composite(layers).png().toBuffer();await sharp(composed).resize(960,540,{kernel:'nearest'}).webp({quality:92}).toFile('.'+file);
 const sourceBytes=await fs.readFile(path.join(folder,source));records.push({mapId:map.id.replaceAll('-',''),key,name:text(map.properties.Map),level,image:file,source:'Content/Level/Scene2d/'+level+'/'+source,sourceSHA256:createHash('sha256').update(sourceBytes).digest('hex'),camera,layers:layers.length,omittedDecorativeLayers:omitted});
}
await fs.writeFile('data/cosmic-source-maps.json',JSON.stringify({method:'Deterministic 16:9 camera crops from original Scene2d art layers and original texture/animation atlases. Static first frames; no game process, combat entities, HUD or AI repaint. Dynamic particles/shaders are omitted.',records},null,2)+'\n');console.log(JSON.stringify(records.map(r=>({key:r.key,layers:r.layers,omitted:r.omittedDecorativeLayers}))));
