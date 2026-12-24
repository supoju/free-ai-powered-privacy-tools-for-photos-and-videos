'use client';
import {useRef,useEffect,useState} from 'react';
import type {UiStrings} from '../../lib/ui-strings';
import {ToolFrame} from '../Layout';
import {paint,inspect,type Mark,type Point} from './paint';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
// FileReader also supports file-backed blobs on WebKit when Blob.arrayBuffer() rejects.
async function readPhoto(f:File):Promise<ArrayBuffer>{
 try{return await f.arrayBuffer()}catch{
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result as ArrayBuffer);reader.onerror=()=>reject(reader.error);reader.onabort=()=>reject(new Error('file-read-aborted'));reader.readAsArrayBuffer(f)})
 }
}
export function Draw({u,mode,title}:{u:UiStrings,mode:'brush'|'plates'|'exif',title:string}){
 const exif=mode==='exif',plate=mode==='plates';
 const file=useRef<HTMLInputElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [photo,image]=useState<ImageBitmap>(),[marks,set]=useState<Mark[]>([]),[size,resize]=useState(8),[erase,toggle]=useState(false),[busy,wait]=useState(''),[error,warn]=useState(''),[url,save]=useState(''),[drag,over]=useState(false);
 const [before,original]=useState<string[]>([]),[after,clean]=useState<string[]>([]);
 useEffect(()=>()=>photo?.close(),[photo]);useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 useEffect(()=>{if(canvas.current&&photo)paint(canvas.current,photo,marks,true)},[marks,photo]);
 function edit(next:Mark[]){save('');warn('');set(next)}
 async function open(f?:File){if(!f||busy)return;warn('');wait(u.drawOpen);let err:string=u.drawInvalid;
 let pending:ImageBitmap|undefined;
 try{
  const bytes=await readPhoto(f),head=new Uint8Array(bytes,0,Math.min(bytes.byteLength,12));
  const jpeg=head[0]===255&&head[1]===216&&head[2]===255;
  const png=[137,80,78,71,13,10,26,10].every((byte,index)=>head[index]===byte);
  const webp=String.fromCharCode(...head.slice(0,4))==='RIFF'&&String.fromCharCode(...head.slice(8))==='WEBP';
  if(exif?!jpeg:!jpeg&&!png&&!webp)throw Error();
  // Decode and inspect the same bytes, independent of the browser's file MIME guess.
  const blob=new Blob([bytes],{type:jpeg?'image/jpeg':png?'image/png':'image/webp'});
  pending=await createImageBitmap(blob);
  if(exif){err=u.drawRead;original(await inspect(blob))}
  image(pending);pending=undefined;edit([]);toggle(false);
 }catch(e){warn(e instanceof Error&&e.message==='parser-load'?u.drawLoad:err)}finally{pending?.close();wait('')}}
 async function sample(){
  wait(u.drawOpen);warn('');try{const r=await fetch('/images/graduation.jpg');if(!r.ok)throw Error();await open(new File([await r.blob()],'graduation.jpg',{type:'image/jpeg'}))}catch{warn(u.drawLoad);wait('')}
 }
 async function exportFile(){if(!photo||busy)return;wait(u.drawWorking);warn('');let err:string=u.drawError;
 try{await new Promise(r=>setTimeout(r,40));const c=document.createElement('canvas');paint(c,photo,marks);const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(),'image/png'));const proof=await createImageBitmap(blob);if(proof.width!==photo.width||proof.height!==photo.height)throw Error();proof.close();if(exif){err=u.drawRead;clean(await inspect(blob))}const href=URL.createObjectURL(blob);save(href);if(!exif){const a=document.createElement('a');a.download=mode+'.png';a.href=href;a.click()}}catch(e){warn(e instanceof Error&&e.message==='parser-load'?u.drawLoad:err)}finally{wait('')}}
 function point(e:React.PointerEvent):Point{const r=canvas.current!.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]}
 function corner(i:number,j:number,p:Point){edit(marks.map((m,k)=>i!==k?m:{...m,points:m.points.map((pt,l)=>l===j?p:pt)}))}
 return <div data-capability={mode==="plates"?"plate":mode} data-operation="tool-spec" data-tool={mode} data-state={busy?'working':error?'error':url?'result':photo?'ready':'idle'} data-error={error?'photo':undefined}><ToolFrame id="editor" label={title} className="studio">
 <input hidden onClick={e=>e.currentTarget.value=''} ref={file} type="file" aria-label={title} accept={exif?'image/jpeg':'image/jpeg,image/png,image/webp'} data-tool-input="files" onChange={e=>{open(e.target.files?.[0])}}/>
 {!photo?<div className={'drawDrop '+(drag?'dragging':'')} onDragOver={e=>{e.preventDefault();over(true)}} onDragLeave={()=>over(false)} onDrop={e=>{e.preventDefault();over(false);open(e.dataTransfer.files[0])}}><button className="ss-primary" disabled={!!busy} onClick={()=>file.current?.click()}>{u.bfChoose}</button><small>{exif?'JPEG':u.drawFormats}</small>{exif&&<button className="drawSample" data-shipsite-sample="" data-sample="" disabled={!!busy} onClick={sample}>{u.drawSample}</button>}</div>:<div className="drawWorkspace" inert={!!busy} data-tool-output={url?mode:undefined}>
 <div className="drawPicture" style={{width:`min(100%, ${40*photo.width/photo.height}vh)`}}><canvas ref={canvas} style={{width:'100%',display:'block',touchAction:mode==='brush'?'none':'auto'}} onPointerDown={e=>{if(mode!=='brush')return;e.currentTarget.setPointerCapture(e.pointerId);edit([...marks,{points:[point(e)],radius:size/200,erase}])}} onPointerMove={e=>{if(mode!=='brush'||!e.currentTarget.hasPointerCapture(e.pointerId)||!marks.length)return;const last=marks[marks.length-1];edit([...marks.slice(0,-1),{...last,points:[...last.points,point(e)]}])}}/>
 {plate&&marks.map((m,i)=>m.points.map(([x,y],j)=><button key={i+'-'+j} data-corner="" className="drawCorner" aria-label={`${u.drawCorner} ${i+1}: ${j+1}`} style={{left:x*100+'%',top:y*100+'%'}} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))corner(i,j,point(e))}} onKeyDown={e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();corner(i,j,[clamp(x+.005*(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))),clamp(y+.005*(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')))])}}/>))}
 </div><div className="drawTools">
 {exif?<table><thead><tr><td/><th>{u.drawFile}</th>{url&&<th>{u.drawClean}</th>}</tr></thead><tbody>{[u.drawGPS,u.drawTime,u.drawDevice].map((label,i)=><tr key={label}><th>{label}</th><td>{before[i]||u.drawNone}</td>{url&&<td>{after[i]||u.drawNone}</td>}</tr>)}</tbody></table>:<><p>{plate?u.drawPlate:u.drawHint}</p>{plate?<button onClick={()=>{const y=.25+.2*(marks.length%3);edit([...marks,{radius:0,points:[[.32,y],[.68,y],[.68,y+.12],[.32,y+.12]]}]);requestAnimationFrame(()=>document.querySelectorAll<HTMLButtonElement>('[data-corner]')[marks.length*4]?.focus())}}>{u.drawMark}</button>:<><label>{u.drawSize} <output>{size}%</output><input type="range" min="1" max="40" value={size} onChange={e=>resize(+e.target.value)}/></label><button aria-pressed={erase} onClick={()=>toggle(value=>!value)}>{u.drawErase}</button></>}<button disabled={!marks.length} onClick={()=>edit(marks.slice(0,-1))}>{u.drawUndo}</button></>}
 {url?<a className="ss-primary" download={mode+'.png'} href={url}>{u.drawSave}</a>:<button className="ss-primary" data-review="" data-tool-run="" aria-disabled={!exif&&!marks.length} onClick={()=>exif||marks.length?exportFile():warn(plate?u.drawPlate:u.drawHint)}>{exif?u.drawRemove:u.drawSave}</button>}
 <button onClick={()=>file.current?.click()}>{u.drawAgain}</button></div></div>}
 {busy&&<p role="status">{busy}<progress/></p>}{error&&<p role="alert">{error}</p>}
 </ToolFrame></div>
}
