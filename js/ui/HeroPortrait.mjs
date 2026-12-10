let pending;
export async function paintHeroPortrait(canvas){
 if(!canvas||canvas.dataset.animated)return;
 canvas.dataset.animated='1';
 try{
  pending||=Promise.all([fetch(new URL('../../data/cosmic-original-spiderman.json',import.meta.url)).then(r=>r.json()),new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=new URL('../../assets/spideytracker/cosmic-original-spiderman.png',import.meta.url).href;})]).catch(error=>{pending=null;throw error;});
  const [data,image]=await pending;
  const frames=data.hero.clips.Selectscreen.frames,total=frames.reduce((n,f)=>n+f.duration,0),ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function draw(now){
   if(!canvas.isConnected)return;
   let t=(now/1000)%total,frame=frames[0];for(const f of frames){frame=f;t-=f.duration;if(t<=0)break;}
   const [x,y,w,h]=frame.rect;
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=false;
   ctx.drawImage(image,x,y,w,h,140-w*1.5,310-h*3,w*3,h*3);
   if(!reduced.matches)requestAnimationFrame(draw);
  }
  draw(performance.now());
 }catch{canvas.setAttribute('aria-label','Chưa tải được hình Spider-Man');}
}
