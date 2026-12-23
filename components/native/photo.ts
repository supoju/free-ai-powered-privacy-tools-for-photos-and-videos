export type Box = {x:number;y:number;w:number;h:number;on:boolean;score?:number};
export type Options = {block?:number;effect:string;shape:string;strength:number};
export function activeMasks(boxes:Box[]):Box[]{
 return boxes.flatMap(b=>{
  if(!b.on || ![b.x,b.y,b.w,b.h].every(Number.isFinite))return [];
  const x=Math.max(0,b.x),y=Math.max(0,b.y);
  const w=Math.min(1,b.x+b.w)-x,h=Math.min(1,b.y+b.h)-y;
  return w>0 && h>0 ? [{...b,x,y,w,h}] : [];
 });
}
export function render(canvas:HTMLCanvasElement, image:ImageBitmap, boxes:Box[], options:Options, max=Infinity) {
 const scale=Math.min(1,max/Math.max(image.width,image.height));
 const W=canvas.width=Math.max(1,Math.round(image.width*scale)),H=canvas.height=Math.max(1,Math.round(image.height*scale));
 const ctx=canvas.getContext('2d')!;
 ctx.drawImage(image,0,0,W,H);
 const tile=document.createElement('canvas');
 for(const box of activeMasks(boxes)){
  const x=Math.floor(box.x*W),y=Math.floor(box.y*H),w=Math.ceil((box.x+box.w)*W)-x,h=Math.ceil((box.y+box.h)*H)-y;
  ctx.save();ctx.beginPath();
  if(options.shape==='oval')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
  else ctx.rect(x,y,w,h);
  ctx.clip();
  if(options.effect==='solid'||Math.min(w,h)<2){
   ctx.fillStyle='#111820';ctx.fillRect(x,y,w,h);
  }else{
   const smooth=options.effect==='blur';
   const factor=options.effect==="pixelate"&&options.block?options.block*canvas.width/image.width:Math.max(2,Math.min(w,h)*options.strength/(smooth?480:820));
   tile.width=Math.max(1,Math.round(w/factor));tile.height=Math.max(1,Math.round(h/factor));
   const part=tile.getContext('2d')!;
   part.imageSmoothingQuality='high';part.drawImage(canvas,x,y,w,h,0,0,tile.width,tile.height);
   ctx.clearRect(x,y,w,h);ctx.imageSmoothingEnabled=smooth;
   ctx.drawImage(tile,x,y,w,h);
  }
  ctx.restore();
 }
 tile.width=tile.height=0;
}
export async function encode(image:ImageBitmap,boxes:Box[],options:Options){
 const canvas=document.createElement('canvas');
 try{
  render(canvas,image,boxes,options);
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error();
  return blob;
 }finally{canvas.width=canvas.height=0}
}
export async function reopen(blob:Blob,image:ImageBitmap){
 const url=URL.createObjectURL(blob);
 try{
  const proof=new Image();proof.src=url;await proof.decode();
  if(proof.naturalWidth!==image.width||proof.naturalHeight!==image.height)throw Error();
  return url;
 }catch(error){URL.revokeObjectURL(url);throw error}
}
