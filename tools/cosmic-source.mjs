// Read-only decoders derived from ParisSerializers.dll reader IL, not game execution.
import {inflateRawSync} from 'node:zlib';
class Reader{
 constructor(buffer){this.b=buffer;this.p=0;}
 bytes(n){if(!Number.isSafeInteger(n)||n<0||this.p+n>this.b.length)throw Error('Truncated source');const v=this.b.subarray(this.p,this.p+n);this.p+=n;return v;}
 byte(){return this.bytes(1)[0];} bool(){const n=this.byte();if(n>1)throw Error('Invalid boolean');return !!n;}
 int(){return this.bytes(4).readInt32LE();} float(){const n=this.bytes(4).readFloatLE();if(!Number.isFinite(n))throw Error('Invalid float');return n;}
 varint(){let n=0;for(let shift=0;shift<35;shift+=7){const b=this.byte();n+=(b&127)*2**shift;if(!(b&128))return n;}throw Error('Invalid varint');}
 string(){return this.bytes(this.varint()).toString('utf8');}
 list(fn){const n=this.int();if(n<0||n>10000)throw Error('Invalid source count '+n+' at '+(this.p-4));return Array.from({length:n},fn);}
 rect(){return [this.int(),this.int(),this.int(),this.int()];}
}
export function decodeTexture(input){
 const r=new Reader(inflateRawSync(input,{maxOutputLength:128*1024*1024}));
 if(r.bytes(3).toString()!=='XNB')throw Error('Expected XNB');r.bytes(7);
 const count=r.varint();if(count!==1||!r.string().includes('Texture2DReader'))throw Error('Unsupported XNB reader');r.int();if(r.varint()!==0||r.varint()!==1)throw Error('Unsupported shared resource');
 const format=r.int(),width=r.int(),height=r.int(),mips=r.int(),size=r.int();
 if(format!==0||mips!==1||width<=0||height<=0||width*height>16000000||size!==width*height*4)throw Error('Unsupported texture format');
 const rgba=Buffer.from(r.bytes(size));if(r.p!==r.b.length)throw Error('Unexpected texture tail');return {width,height,rgba};
}
export function decodeAnimator(input){
 const r=new Reader(inflateRawSync(input,{maxOutputLength:16*1024*1024}));
 if(r.string()!=='ParisSerializer.Animator2dDataReadWriter')throw Error('Unsupported animator');
 const animations=r.list(()=>{
  const cycleOnLastFrame=r.bool();
  const frames=r.list(()=>{
   const anchors=r.list(()=>({name:r.string(),point:[r.float(),r.float()]}));
   const attacks=r.list(()=>({rect:r.rect(),name:r.string()}));
   const duration=r.float(),freezable=r.bool();
   const messages=r.list(()=>{
    const type=r.string(),enabled=r.bool();
    if(type==='ParisSerializer.AnimationAudioMessageReadWriter')return {type:'audio',enabled,value:r.string()};
    if(type==='ParisSerializer.AnimationCustomMessageReadWriter')return {type:r.int(),enabled,value:r.string()};
    if(type==='ParisSerializer.AnimationStringMessageReadWriter')return {type:'string',enabled,value:r.string()};
    throw Error('Unsupported source message '+type);
   });
   const pos=[r.float(),r.float()],rect=r.rect(),textureId=r.byte();
   const vulnerable=r.list(()=>({rect:r.rect(),name:r.string()}));
   return {duration,freezable,anchors,attacks,messages,pos,rect,textureId,vulnerable};
  });
  const freezeOnAllowedFrames=r.bool(),loopFrame=r.int(),name=r.string();
  return {name,cycleOnLastFrame,freezeOnAllowedFrames,loopFrame,frames};
 });
 const baseTextureCount=r.int(),palettes=r.list(()=>r.string()),shaderPaletteFile=r.string(),textures=r.list(()=>r.string());
 if(r.p!==r.b.length)throw Error('Unparsed animator tail '+(r.b.length-r.p));
 return {animations,baseTextureCount,palettes,shaderPaletteFile,textures};
}

export function decodeArtScene(input){
 const r=new Reader(inflateRawSync(input,{maxOutputLength:32*1024*1024}));
 const rgba=()=>Array.from({length:4},()=>r.byte()),v2=()=>[r.float(),r.float()];
 const base=depth=>({serializedSize:r.int(),instance:r.string(),children:r.list(()=>object(depth+1)),id:r.string(),name:r.string(),position:[r.float(),r.float(),r.float()],priority:object(depth+1),active:r.bool()});
 function object(depth=0){
  if(depth>64)throw Error('Scene hierarchy too deep');const type=r.string().replace('ParisSerializer.','');
  if(type==='GameObjectDataReadWriter')return {type,object:object(depth+1),template:r.string()};
  if(type==='ParticleFXReadWriter'||type==='GalactusReadWriter'){const size=r.int();if(size<4)throw Error('Invalid optional scene object');r.bytes(size-4);return {type,omittedDynamicObject:true};}
  if(['RenderPriorityIDReadWriter','AnimationIDReadWriter','AnimationTextureIDReadWriter'].includes(type))return {type,id:r.string()};
  if(type==='BeatEmUpCameraReadWriter')return {type,...base(depth),permitBound:r.bool(),bottomEstate:r.float()};
  if(type==='TextureGameObjectReadWriter')return {type,...base(depth),cropPos:v2(),cropSize:v2(),flipX:r.bool(),origin:v2(),parallax:v2(),rotation:r.float(),color:rgba(),texture:r.string(),translucent:r.bool(),triggerColor:rgba(),flipY:r.bool()};
  if(type==='BasicAnimatedGameObjectReadWriter')return {type,...base(depth),animation:object(depth+1),color:rgba(),animationSet:r.string(),animationTexture:object(depth+1),orientation:r.int(),flipX:r.bool(),initialFrame:r.int(),parallax:v2(),rotation:r.float(),palette:r.int(),visible:r.bool(),translucent:r.bool(),triggerColor:rgba(),randomFrame:r.bool(),flipY:r.bool()};
  throw Error('Unsupported scene object '+type+' at '+r.p);
 }
 if(r.string()!=='ParisSerializer.Scene2dReadWriter')throw Error('Expected Scene2d');
 const background=rgba(),baseScene=r.string(),cameraType=r.int(),objects=r.list(()=>object());
 const groups=r.list(()=>({difficulty:r.int(),members:r.list(()=>r.string()),name:r.string(),type:r.int()}));
 const hud=r.string(),music=r.string(),intro=r.string(),offset=v2(),playfield=r.string(),spawner=r.bool();
 if(r.p!==r.b.length)throw Error('Unparsed scene tail '+(r.b.length-r.p));
 return {background,baseScene,cameraType,objects,groups,hud,music,intro,offset,playfield,spawner};
}
