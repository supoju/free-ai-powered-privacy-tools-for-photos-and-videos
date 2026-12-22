export type Point=[number,number];
export type Mark={points:Point[],radius:number,erase?:boolean};
// Store locations as fractions of the oriented image, widths as fractions of its short side.
export function paint(c:HTMLCanvasElement,img:ImageBitmap,marks:Mark[],preview=false){
 const scale=preview?Math.min(1,1400/Math.max(img.width,img.height)):1;
 const w=c.width=Math.max(1,Math.round(img.width*scale)),h=c.height=Math.max(1,Math.round(img.height*scale));
 const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0,w,h);if(!marks.length)return;
 const mask=document.createElement('canvas');mask.width=w;mask.height=h;
 const m=mask.getContext('2d')!;m.lineCap=m.lineJoin='round';
 for(const {points,radius,erase} of marks){
 m.globalCompositeOperation=erase?'destination-out':'source-over';m.beginPath();
 points.forEach(([x,y],i)=>i?m.lineTo(x*w,y*h):m.moveTo(x*w,y*h));
 if(!radius){m.closePath();m.fill('evenodd');continue}
 m.lineWidth=radius*2*Math.min(w,h);
 if(points.length===1)m.lineTo(points[0][0]*w+.01,points[0][1]*h);m.stroke();
 }
 // A two-pass resample also works on browsers lacking CanvasRenderingContext2D.filter.
 const low=document.createElement('canvas'),r=Math.max(6,Math.min(w,h)/48);
 low.width=Math.max(1,Math.round(w/r));low.height=Math.max(1,Math.round(h/r));
 low.getContext('2d')!.drawImage(img,0,0,low.width,low.height);
 m.globalCompositeOperation='source-in';m.drawImage(low,0,0,w,h);
 ctx.drawImage(mask,0,0);mask.width=0;
}
export async function inspect(blob:Blob){
 const {parse}=await import('exifr').catch(()=>{throw Error('parser-load')});
 const fields=await parse(blob,{gps:true,exif:true,tiff:true,reviveValues:false})||{};
 return [['latitude','longitude','GPSLatitude','GPSLongitude'],['DateTimeOriginal','CreateDate','ModifyDate'],['Make','Model','LensModel']].map(keys=>Array.from(new Set(keys.filter(k=>fields[k]!=null).map(k=>String(fields[k])))).join(', '));
}
