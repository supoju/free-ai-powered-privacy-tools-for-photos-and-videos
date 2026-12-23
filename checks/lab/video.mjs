import {faces} from './mask.mjs';
const el=id=>document.getElementById(id), input=el('clip'), video=el('original'), button=el('process'), report=el('progress'), proof=el('proof'), save=el('download');
input.onchange=()=>{
 button.disabled=save.hidden=true;
 for(const v of [video,proof]){URL.revokeObjectURL(v.src);v.removeAttribute('src');v.load()}
 report.textContent='';if(input.files.length)video.src=URL.createObjectURL(input.files[0]);
};
video.onloadeddata=()=>{button.disabled=false};
button.onclick=async()=>{
 input.disabled=button.disabled=save.hidden=true;video.pause();video.controls=false;
 proof.pause(); proof.onended=null; URL.revokeObjectURL(proof.src); proof.removeAttribute("src"); proof.load();
 let stream, recorder;
 try{
 const length=video.duration;
 if(!(length>0&&length<=10)||video.videoWidth*video.videoHeight>1280*720)throw Error('Select a seekable clip up to 720p and ten seconds.');
 const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;
 const c=canvas.getContext('2d'), frames=[], count=Math.ceil(length*4);let hits=0;
 for(let i=0;i<count;i++){
 report.textContent=`Scanning ${i+1} of ${count}`;
 await new Promise((resolve,reject)=>{video.onseeked=resolve;video.onerror=reject;video.currentTime=i/4});
 c.drawImage(video,0,0);const boxes=await faces(canvas);hits+=boxes.length;
 for(const b of boxes)c.fillRect(b.x-b.w*.15,b.y-b.h*.2,b.w*1.3,b.h*1.4);
 frames.push(await createImageBitmap(canvas));
 }
 if(!hits)throw Error('No faces found. No file produced.');
 report.textContent='Recording masked samples';stream=canvas.captureStream(8);
 recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8'});
 const chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);
 const done=new Promise(resolve=>recorder.onstop=resolve);recorder.start();
 for(const frame of frames){c.drawImage(frame,0,0);frame.close();await new Promise(r=>setTimeout(r,250))}
 recorder.stop();await done;
 URL.revokeObjectURL(proof.src);proof.src=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));
 await new Promise((resolve,reject)=>{proof.onloadeddata=resolve;proof.onerror=reject});
 report.textContent=`${hits} proposals across ${count} frames. Play the result to unlock download.`;
 proof.onended=()=>{save.href=proof.src;save.hidden=false};
 }catch(e){report.textContent=e.message||'Cannot decode this clip.'}
 finally{stream?.getTracks().forEach(t=>t.stop());video.controls=true;input.disabled=button.disabled=false}
};
