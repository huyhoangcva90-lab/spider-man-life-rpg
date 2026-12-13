import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const sharp=(await import(process.env.SHARP_MODULE?pathToFileURL(process.env.SHARP_MODULE).href:'sharp')).default;
const input=path.resolve(process.argv[2]||'output/peter-life-v3');
const destination=path.resolve('life-reset/assets/peter-life-v3');
const plan=JSON.parse(await fs.readFile(path.join(input,'plan.json'),'utf8'));
const results=JSON.parse(await fs.readFile(path.join(input,'results.json'),'utf8'));
const records=[];
for(const sheet of plan.sheets){
 if(sheet.keys.length!==6||sheet.keys.some(key=>!/^[a-z][a-z0-9_]*$/.test(key)))throw Error(`Invalid scene keys in sheet ${sheet.id}`);
 const result=results.find(item=>item.sheet===sheet.id);
 if(result?.status!=='generated'||!result.path)throw Error(`Missing actual raster for sheet ${sheet.id}`);
 const metadata=await sharp(result.path).metadata();
 if(!['jpeg','png','webp'].includes(metadata.format)||metadata.width<1024||metadata.height<1024||metadata.width/metadata.height>1.6)throw Error(`Unexpected grid dimensions for sheet ${sheet.id}`);
 // Decode all sheets before publishing paths to prevent broken imports on partial runs.
 await sharp(result.path).raw().toBuffer();
}
await fs.mkdir(destination,{recursive:true});
for(const sheet of plan.sheets){
 const result=results.find(item=>item.sheet===sheet.id);
 const {width,height}=await sharp(result.path).metadata();
 for(const [index,key]of sheet.keys.entries()){
  const left=Math.round((index%2)*width/2),top=Math.round(Math.floor(index/2)*height/3);
  const right=Math.round((index%2+1)*width/2),bottom=Math.round((Math.floor(index/2)+1)*height/3);
  const crop=await sharp(result.path).extract({left:left+1,top:top+1,width:right-left-2,height:bottom-top-2}).png().toBuffer();
  const files={};
  for(const [variant,quality]of [['card',83],['detail',90],['thumb',80]]){
   const name=`${key}-${variant}.webp`;
   const pipeline=sharp(crop);
   if(variant==='thumb')pipeline.resize(96,96,{fit:'cover',position:'attention'});
   const output=await pipeline.webp({quality,effort:5}).toBuffer();
   await fs.writeFile(path.join(destination,name),output);
   files[variant]={url:'/life-reset/assets/peter-life-v3/'+name,bytes:output.length};
  }
  records.push({key,scene:plan.scenes[key],sheet:sheet.id,files});
 }
}
const manifest={version:3,character:plan.identity,source:'Antigravity native image generator and ChatGPT image generation, shared character references',activities:records.length,habit66Keys:plan.habit66Keys,records};
await fs.writeFile(path.join(destination,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({activities:records.length,files:records.length*3,totalBytes:records.reduce((sum,item)=>sum+Object.values(item.files).reduce((n,f)=>n+f.bytes,0),0)}));
