let thorough=false;
// YuNet's three heads predict a box centre and log size in feature-map cells.
const size=640, plane=size*size;
function decode(outputs,sx,sy,scale,w,h,boxes){
 for(const stride of [8,16,32]){
  const cls=outputs[`cls_${stride}`].data,obj=outputs[`obj_${stride}`].data,b=outputs[`bbox_${stride}`].data;
  const cols=size/stride;
  for(let i=0;i<cls.length;i++){
   const score=Math.sqrt(Math.min(1,cls[i])*Math.min(1,obj[i]));
   if(!(score>.62))continue;
   const x=sx+(i%cols+b[4*i])*stride/scale,y=sy+(Math.floor(i/cols)+b[4*i+1])*stride/scale;
   const dx=Math.exp(b[4*i+2])*stride*.68/scale,dy=Math.exp(b[4*i+3])*stride*.68/scale;
   const left=Math.max(0,(x-dx)/w), top=Math.max(0,(y-dy*1.12)/h);
   const width=Math.min(1,(x+dx)/w)-left,height=Math.min(1,(y+dy)/h)-top;
   if(width>0&&height>0) boxes.push({x:left,y:top,w:width,h:height,score,on:true});
  }
 }
}
function distinct(boxes){
 const keep=[];
 for(const a of boxes.sort((a,b)=>b.score-a.score)){
  if(!keep.some(b=>{
   const overlap=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
   return overlap>.33*(a.w*a.h+b.w*b.h-overlap);
  }))keep.push(a);
 }
 return keep;
}
async function scan(image,gpu){
 let ort, session;
 try {
 ort=await import(gpu?'./ort.webgpu.min.mjs':'./ort.wasm.min.mjs');
 ort.env.wasm.numThreads=1;
 ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
 session=await ort.InferenceSession.create('/vision/yunet.onnx',{executionProviders:[gpu?'webgpu':'wasm']});
 } catch { throw Error("load") }
 const w=image.width,h=image.height,boxes=[],tiles=[[0,0,w,h]];
 const edge=Math.max(560,Math.ceil(Math.max(w,h)*.57));
 if(Math.max(w,h)>edge)for(const x of new Set([0,Math.max(0,w-edge)]))for(const y of new Set([0,Math.max(0,h-edge)]))tiles.push([x,y,Math.min(w,edge),Math.min(h,edge)]);
 if(thorough){
  // Keep the whole-frame and ordinary passes, then magnify smaller regions.
  const side=Math.max(160, Math.ceil(Math.max(w,h)*.36));
  const starts=n=>Array.from(new Set([0,1,2,3].map(i=>Math.round(Math.max(0,n-side)*i/3))));
  for(const x of starts(w))for(const y of starts(h))tiles.push([x,y,Math.min(w,side),Math.min(h,side)]);
 }
 const ctx=typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(size,size).getContext('2d',{willReadFrequently:true});
 for(const [i,[x,y,width,height]] of tiles.entries()){
  const scale=size/Math.max(width,height);
  let pixels;
  if(ctx){ctx.fillRect(0,0,size,size);ctx.drawImage(image,x,y,width,height,0,0,width*scale,height*scale);
  pixels=ctx.getImageData(0,0,size,size).data;}
  else pixels=await new Promise(resolve=>{
    self.onmessage=e=>resolve(e.data);
    postMessage({tile:{x,y,width,height,scale,size}});
  });
  const buffer=new Float32Array(plane*3);
  for(let k=0;k<plane;k++){
   buffer[k]=pixels[k*4+2];buffer[k+plane]=pixels[k*4+1];buffer[k+plane*2]=pixels[k*4];
  }
  const outputs=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',buffer,[1,3,size,size])});
  decode(outputs,x,y,scale,w,h,boxes);
  const report={boxes:distinct(boxes),step:i+1,total:tiles.length};
  if(report.step===report.total){
   await session.release();
   return report;
  }
  postMessage(report);
 }
 await session.release();
}
self.onmessage=async({data:{image:data,deep}})=>{
  thorough=deep;
  let report;
  try{
   if(navigator.gpu && await navigator.gpu.requestAdapter().catch(()=>null)){
    try{report=await scan(data,true)}catch{}
   }
   if(!report) report=await scan(data,false);
  }catch(e){report={error:String(e),load:e.message==="load"}}
  data.close();
  postMessage(report);
  self.close();
};

postMessage({ready:true});
