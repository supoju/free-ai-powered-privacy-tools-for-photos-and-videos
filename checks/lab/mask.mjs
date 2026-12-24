const $=id=>document.getElementById(id),src=$('source'),frame=$('frame'),mode=$('mode'),report=$('report'),save=$('save'),photo=$('photo');
const ctx=c=>c.getContext('2d',{willReadFrequently:true});
let regions=[],result,busy=false,start,loaded=false;
function lock(v){busy=v;for(const e of document.querySelectorAll('input,button,select'))e.disabled=v;save.disabled=v||!result}
async function task(fn){if(busy)return;lock(true);result=null;const t=performance.now();try{await fn();report.textContent+=` • ${Math.round(performance.now()-t)} ms`}catch(e){report.textContent='Could not process locally: '+e.message;console.error(e)}finally{lock(false)}}
function reset(){result=null;regions=[];start=null;save.disabled=true;report.textContent=mode.value==='Magic'?'Tap an object to suggest a mask locally. Drag to add a rectangle.':mode.value==='Object'?'Tap a connected area of similar color (not AI). Drag to add a rectangle.':'Find regions or drag to cover an area.';if(loaded){ctx(frame).clearRect(0,0,src.width,src.height);ctx(frame).drawImage(src,0,0)}}
mode.onchange=reset;reset();
photo.onchange=()=>task(async()=>{loaded=false;reset();frame.width=src.width=0;const img=await createImageBitmap(photo.files[0]);for(const c of [src,frame]){c.width=img.width;c.height=img.height;ctx(c).drawImage(img,0,0)}img.close();loaded=true});
async function render(){
 const c=ctx(frame),{width:w,height:h}=src;c.clearRect(0,0,w,h);c.drawImage(src,0,0);
 for(const r of regions){
 if(r.mask){const layer=document.createElement('canvas');layer.width=w;layer.height=h;const g=ctx(layer);g.putImageData(r.mask,0,0); // replace with the alpha matte, then paint through it
 g.globalCompositeOperation='source-in';g.filter=`blur(${Math.max(8,w/30)}px)`;g.drawImage(src,0,0);c.drawImage(layer,0,0);continue}
 const {x,y,w:a,h:b}=r;c.fillStyle='#11202a';c.fillRect(x,y,a,b);
 if(mode.value==='Emoji'){c.font=`${Math.min(a,b)*.83}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('😎',x+a/2,y+b/2)}
 }
 report.textContent=`${regions.length} regions • check coverage before saving`;if(!regions.length)return;
 const blob=await new Promise(resolve=>frame.toBlob(resolve));const review=await createImageBitmap(blob);c.clearRect(0,0,w,h);c.drawImage(review,0,0);review.close();result=blob;
}
save.onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(result);a.download='reviewed.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)};
$('undo').onclick=()=>task(async()=>{regions.pop();await render()});
function point(e){const b=frame.getBoundingClientRect();return [Math.floor((e.clientX-b.x)*frame.width/b.width),Math.floor((e.clientY-b.y)*frame.height/b.height)]}
frame.onpointerdown=e=>{if(!busy&&loaded){frame.setPointerCapture(e.pointerId);start=point(e)}};
frame.onpointerup=e=>{if(!start||busy)return;const [x,y]=point(e),[a,b]=start;start=null;task(async()=>{if(mode.value==='Magic'&&Math.hypot(x-a,y-b)<6)regions.push({mask:await magic(a,b)});else if(mode.value==='Object'&&Math.hypot(x-a,y-b)<6)regions.push({mask:flood(a,b)});else if(x!==a&&y!==b)regions.push({x:Math.min(a,x),y:Math.min(b,y),w:Math.abs(x-a),h:Math.abs(y-b)});await render()})};
function flood(x,y){const {width:w,height:h}=src,d=ctx(src).getImageData(0,0,w,h).data,m=new ImageData(w,h),q=new Int32Array(w*h),s=y*w+x;let end=0;
 function add(i){const k=i*4;if(i<0||i>=w*h||m.data[k+3]||Math.abs(d[k]-d[s*4])+Math.abs(d[k+1]-d[s*4+1])+Math.abs(d[k+2]-d[s*4+2])>90)return;m.data[k+3]=255;q[end++]=i}
 add(s);for(let j=0;j<end;j++){const i=q[j];if(i%w)add(i-1);if(i%w<w-1)add(i+1);add(i-w);add(i+w)}return m}
export async function faces(input){const image=await createImageBitmap(input),{width,height}=image;const worker=new Worker('/vision/scan.mjs',{type:'module'});try{return await new Promise((resolve,reject)=>{worker.onerror=reject;worker.onmessage=({data:d})=>{if(d.error)reject(Error(d.error));else if(d.step===d.total)resolve(d.boxes.map(b=>({x:b.x*width,y:b.y*height,w:b.w*width,h:b.h*height})))};worker.postMessage({image},[image])})}finally{worker.terminate()}}
async function segment(background){const model=new SelfieSegmentation({locateFile:f=>'/vendor/@mediapipe/selfie_segmentation/'+f});try{model.setOptions({modelSelection:0});model.onResults(({segmentationMask})=>{const {width:w,height:h}=src;ctx(frame).clearRect(0,0,w,h);ctx(frame).drawImage(segmentationMask,0,0,w,h);const mask=ctx(frame).getImageData(0,0,w,h);let count=0;for(let i=3;i<mask.data.length;i+=4){const yes=background?mask.data[i]<205:mask.data[i]>50;mask.data[i]=yes?255:0;if(yes)count++}if(count)regions.push({mask})});await model.send({image:src})}finally{await model.close()}}
async function ocr(kind){const worker=await Tesseract.createWorker('eng',1,{workerPath:'/vendor/tesseract.js/dist/worker.min.js',corePath:'/vendor/tesseract.js-core',langPath:location.origin+'/vendor/@tesseract.js-data/eng/4.0.0_best_int',logger:m=>report.textContent=`${m.status} ${Math.round(m.progress*100)}%`});try{await worker.setParameters({tessedit_pageseg_mode:'11'});const {data}=await worker.recognize(src,{}, {blocks:true});for(const block of data.blocks||[])for(const p of block.paragraphs)for(const {text,bbox:b} of p.lines){if(kind==='Screenshot'&&!/@|\d[\d -]{3,}|password|address|token|account/i.test(text))continue;if(kind==='Plate'&&!/^(?=.*\d)[a-z\d -]{4,12}$/i.test(text.trim()))continue;regions.push({x:b.x0-6,y:b.y0-6,w:b.x1-b.x0+12,h:b.y1-b.y0+12})}}finally{await worker.terminate()}}
$('run').onclick=()=>task(async()=>{if(!loaded)throw Error('Choose an image first.');reset();const kind=mode.value;if(kind==='Magic'||kind==='Object')return;report.textContent='Finding regions locally…';const {width:w,height:h}=src;
 if(kind==='Emoji')regions=await faces(src);
 else if(kind==='Person'||kind==='Background')await segment(kind==='Background');
 else if(kind==='QR'){const d=ctx(src).getImageData(0,0,w,h);for(let i=0;i<10;i++){const code=jsQR(d.data,w,h);if(!code)break;const corners=Object.entries(code.location).filter(([k])=>k.endsWith('Corner')).map(([,v])=>v),xs=corners.map(p=>p.x),ys=corners.map(p=>p.y),x=Math.min(...xs)-6,y=Math.min(...ys)-6,a=Math.max(...xs)-x+6,b=Math.max(...ys)-y+6;regions.push({x,y,w:a,h:b});ctx(frame).fillRect(x,y,a,b);d.data.set(ctx(frame).getImageData(0,0,w,h).data)}}
 else await ocr(kind);await render()});

let segmenter;
async function magic(x,y){
 report.textContent='Selecting the object locally…';
 if(!segmenter){
  const {FilesetResolver,InteractiveSegmenter}=await import('/vendor/@mediapipe/tasks-vision/vision_bundle.mjs');
  const runtime=await FilesetResolver.forVisionTasks('/vendor/@mediapipe/tasks-vision/wasm');
  segmenter=await InteractiveSegmenter.createFromOptions(runtime,{
   baseOptions:{modelAssetPath:'/vendor/touch.tflite'},outputCategoryMask:true,outputConfidenceMasks:false
  });
 }
 const output=segmenter.segment(src,{keypoint:{x:x/src.width,y:y/src.height}});
 try{
  const mask=output.categoryMask;
  const labels=mask.getAsUint8Array();
  const matte=new ImageData(mask.width,mask.height);
  if(!labels.some(Boolean))throw Error('No selection. Tap closer to the center.');
  for(let i=0;i<labels.length;i++)if(labels[i])matte.data[i*4+3]=255;
  return matte;
 }finally{output.close()}
}
