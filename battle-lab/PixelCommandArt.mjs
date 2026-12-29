const palettes = [
  ['#262542','#51466d','#e7e2ff'],['#332135','#763f52','#ffca93'],['#172b40','#38617a','#b2ebf0'],['#37273d','#805265','#ffc685'],
  ['#293347','#49637d','#ff9d79'],['#25324b','#4b6890','#b9e9ff'],['#3d2335','#8a4e60','#ffe4a4']
];

export function pixelCommandArt(index) {
  const art=document.createElement('canvas');
  art.width=48;art.height=24;
  const ctx=art.getContext('2d');
  const [base,mid,light]=palettes[index];
  const block=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  block(0,0,48,24,base);
  for(let i=0;i<8;i++)block(i*8-2,18-i*2,9,1,mid);
  const bolt=(x,y,flip=1)=>{for(let i=0;i<15;i++)block(x+i,y+Math.floor(i/3)*flip,3,1,light);};
  const burst=(cx,cy)=>{for(const side of [-1,1])for(let i=0;i<10;i++){block(cx+i*side,cy-i,2,2,light);block(cx+i*side,cy+i,2,2,light);}block(cx-2,cy-2,5,5,'#fff3d7');};
  if(index===0){bolt(14,10);bolt(15,13,-1);bolt(12,16,-1);block(7,12,9,6,mid);}
  if(index===1){burst(28,12);block(9,15,15,4,mid);}
  if(index===2){for(let i=0;i<18;i++)block(9+i,4+Math.floor(i/2),2,1,light);block(27,12,7,5,mid);}
  if(index===3){for(let i=0;i<10;i++)block(18+i,21-i*2,3,2,light);block(27,3,7,5,mid);}
  if(index===4){block(16,8,16,9,mid);block(19,6,10,13,mid);block(21,9,6,6,light);block(13,11,3,2,light);block(32,11,3,2,light);}
  if(index===5){block(20,6,8,13,mid);block(22,4,4,2,light);block(21,10,6,4,light);block(13,18,4,2,light);block(31,17,4,2,light);}
  if(index===6){burst(24,12);bolt(3,4);bolt(29,18,-1);}
  return art;
}
