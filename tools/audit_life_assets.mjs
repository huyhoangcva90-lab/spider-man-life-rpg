// Read-only source audit plus a lossless conversion of the small native dust atlas.
// No game executable, DLL, credential, audio bank or game-state writer is invoked.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { encodeRgbaPng } from './lib/rgba-png.mjs';
import { decodeAnimator, decodeTexture } from './cosmic-source.mjs';
import { mapActivities } from '../js/game/life/ActivityProfiles.mjs';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = process.env.COSMIC_GAME_ROOT || 'D:/Game offline/MARVEL.Cosmic.Invasion';
const shared = 'D:/Projects/Spider Assets';
async function files(root) {
  let entries; try { entries = await fs.readdir(root, { withFileTypes:true }); } catch { return []; }
  const nested = await Promise.all(entries.filter(e=>!e.isSymbolicLink()).map(e=>e.isDirectory()?files(path.join(root,e.name)):[path.join(root,e.name)]));
  return nested.flat().sort();
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

const sourceFx=[];
for(const filename of (await files(path.join(source,'Content/Animations/FX'))).filter(p=>p.endsWith('.zpbn'))){
  const row={path:path.relative(source,filename).replaceAll('\\','/')};
  try {
    const bytes=await fs.readFile(filename),data=decodeAnimator(bytes);
    row.sha256=sha(bytes);row.textures=data.textures;
    row.clips=data.animations.map(a=>({name:a.name,frames:a.frames.length,seconds:a.frames.reduce((sum,f)=>sum+f.duration,0)}));
  } catch(error){row.error=error.message;}
  sourceFx.push(row);
}
const groups=[];
for(const folder of ['Spider-Man','Marvel/sprites','Skills-Gadgets']){
  const list=await files(path.join(shared,folder)),images=[];
  for(const filename of list.filter(p=>p.endsWith('.png'))){
    const handle=await fs.open(filename,'r');const header=Buffer.alloc(24);
    try{await handle.read(header,0,24,0);}finally{await handle.close();}
    if(header.toString('ascii',1,4)!=='PNG')continue;
    images.push({path:path.relative(shared,filename).replaceAll('\\','/'),width:header.readUInt32BE(16),height:header.readUInt32BE(20)});
  }
  groups.push({root:folder,totalFiles:list.length,pngCount:images.length,images});
}
const dustBase=path.join(source,'Content/Animations/FX/Dust/Dust');
const animationBytes=await fs.readFile(dustBase+'.zpbn'),textureBytes=await fs.readFile(dustBase+'Texture.zxnb');
const animator=decodeAnimator(animationBytes),texture=decodeTexture(textureBytes);
const clips=Object.fromEntries(animator.animations.map(a=>[a.name,{frames:a.frames.map(f=>({duration:f.duration,pos:f.pos,rect:f.rect}))}]));
const destination=path.join(app,'assets/life-scenes');await fs.mkdir(destination,{recursive:true});
await fs.writeFile(path.join(destination,'source-dust.png'),encodeRgbaPng(texture));
for(let i=0;i<7;i++)await fs.copyFile(path.join(shared,`Spider-Man/Webtipend_0${i}.png`),path.join(destination,`web-tip-end-${i}.png`));
const nativeFx={sourceGame:'MARVEL Cosmic Invasion',method:'Read-only raw-deflate/XNB and Animator2d reader already in this project. Original RGBA preserved in PNG.',
  rightsStatus:'Local source supplied by owner; redistribution permission not verified.',dust:{image:'assets/life-scenes/source-dust.png',width:texture.width,height:texture.height,clips,
    animationSource:'Content/Animations/FX/Dust/Dust.zpbn',textureSource:'Content/Animations/FX/Dust/DustTexture.zxnb',animationSHA256:sha(animationBytes),textureSHA256:sha(textureBytes)}};
await fs.writeFile(path.join(app,'data/life-source-vfx.json'),JSON.stringify(nativeFx,null,2)+'\n');
const activities=JSON.parse(await fs.readFile(path.join(app,'data/city-activities-v5.json'),'utf8')).activities;
const report={auditedAt:new Date().toISOString(),sourceGameRoot:source,sharedAssetRoot:shared,sourceFx,groups,activityMapping:mapActivities(activities),
  limitations:['File/clip audit is not a visual review of every source frame.','No new art redistribution rights established.','Game audio and music were not extracted.','No game process or compiled DLL executed.'],
  copiedFiles:await Promise.all((await files(destination)).map(async filename=>({path:path.relative(app,filename).replaceAll('\\','/'),sha256:sha(await fs.readFile(filename))})))};
const docs=path.join(app,'docs/hero-vision-v5');await fs.mkdir(docs,{recursive:true});
await fs.writeFile(path.join(docs,'asset-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({sourceFx:sourceFx.length,decoded:sourceFx.filter(r=>!r.error).length,groups:groups.map(({root,totalFiles,pngCount})=>({root,totalFiles,pngCount})),dust:{width:texture.width,height:texture.height,clips:Object.keys(clips)},mappedActivities:activities.length},null,2));
