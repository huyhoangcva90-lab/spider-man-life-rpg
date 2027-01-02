const root = new URL('../../../', import.meta.url);
let assets;

const finiteArray = (value, length) => Array.isArray(value) && value.length === length && value.every(Number.isFinite);

export function validSpriteFrame(frame, image) {
  if (!finiteArray(frame?.rect,4) || !frame.rect.every(Number.isInteger) || !finiteArray(frame?.anchor,2)) return false;
  const [x,y,w,h] = frame.rect;
  const [ax,ay] = frame.anchor;
  return x>=0 && y>=0 && w>0 && h>0 && x+w<=image.width && y+h<=image.height && ax>=0 && ay>=0 && ax<=w && ay<=h;
}

function loadSheet(definition) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image.width===definition.size[0] && image.height===definition.size[1]
      ? { image, frames:definition.frames } : null);
    image.onerror = () => resolve(null);
    image.src = new URL(definition.file,root).href;
  });
}

export function loadLifeSpriteBank() {
  assets ||= fetch(new URL('data/life-pixel-sprites.json',root)).then(async response => {
    if (!response.ok) return new Map();
    const data=await response.json();
    const bank=new Map();
    for (const sheet of await Promise.all(data.sheets.map(loadSheet))) {
      if (!sheet) continue;
      for (const [id,frame] of Object.entries(sheet.frames)) {
        if (validSpriteFrame(frame,sheet.image)) bank.set(id,{ ...frame, image:sheet.image });
      }
    }
    return bank;
  }).catch(() => new Map());
  return assets;
}

export function drawLifeSprite(ctx,bank,id,x,y,{height,scale,angle=0,filter='none',alpha=1}={}) {
  const frame=bank?.get(id);
  if (!frame) return false;
  const [sx,sy,w,h]=frame.rect;
  const [ax,ay]=frame.anchor;
  const ratio=scale??height/h;
  if (!Number.isFinite(ratio) || ratio<=0) return false;
  ctx.save();
  ctx.translate(Math.round(x),Math.round(y));
  if(angle) ctx.rotate(angle);
  if(filter!=='none') ctx.filter=filter;
  ctx.globalAlpha*=alpha;
  ctx.drawImage(frame.image,sx,sy,w,h,Math.round(-ax*ratio),Math.round(-ay*ratio),Math.round(w*ratio),Math.round(h*ratio));
  ctx.restore();
  return true;
}
