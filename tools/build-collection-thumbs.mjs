import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL} from 'node:url';
const sharp=(await import(process.env.SHARP_MODULE?pathToFileURL(process.env.SHARP_MODULE).href:'sharp')).default;
const filename='data/notion-collections.json',data=JSON.parse(await fs.readFile(filename,'utf8'));
const rows=Object.values(data).filter(Array.isArray).flat(),output='assets/collection-thumbs';
await fs.mkdir(output,{recursive:true});let cursor=0,total=0;const errors=[];
await Promise.all(Array.from({length:4},async()=>{while(cursor<rows.length){const row=rows[cursor++];try{
 if(!/^[a-f0-9-]{32,36}$/i.test(row.id)||!row.image)throw Error('Missing item artwork');
 const file=path.join(output,row.id.replaceAll('-','')+'.webp');
 try{const existing=await fs.stat(file);if(existing.size){row.thumb='/'+file.replaceAll('\\','/');total+=existing.size;continue;}}catch{}
 let buffer;if(row.image.startsWith('/'))buffer=await fs.readFile('.'+decodeURIComponent(row.image.split('?')[0]));else{const url=new URL(row.image);if(url.hostname!=='iili.io')throw Error('Unexpected external image host');const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw Error('Image HTTP '+r.status);buffer=Buffer.from(await r.arrayBuffer());}
 const image=await sharp(buffer,{limitInputPixels:50000000}).resize(240,240,{fit:'cover',position:'attention',withoutEnlargement:true}).webp({quality:78,effort:4}).toBuffer();await fs.writeFile(file,image);row.thumb='/'+file.replaceAll('\\','/');total+=image.length;
 }catch(error){errors.push({id:row.id,name:row.name,error:error.message});}}}));
await fs.writeFile(filename,JSON.stringify(data));await fs.writeFile('output/collection-thumb-report.json',JSON.stringify({count:rows.length,totalBytes:total,errors},null,2));console.log(JSON.stringify({count:rows.length,bytes:total,errors}));if(errors.length)process.exitCode=1;
