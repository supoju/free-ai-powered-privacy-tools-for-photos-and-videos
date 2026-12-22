import {zip} from 'fflate';

export async function batchRequest(action:string,body?:Record<string,unknown>){
  const response=await fetch('/api/batch/'+action,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:action==='release'}:{cache:'no-store'});
  if(!response.ok) throw Error(String(response.status));
  return response.json();
}

// Only the bytes reopened and accepted by the reviewer enter the archive.
export async function archive(results:Map<number,Blob>){
  const entries:Record<string,Uint8Array>={};
  for(const [i,file] of results){
    entries[`reviewed-${i+1}.${file.type==='image/jpeg'?'jpg':file.type==='image/webp'?'webp':'png'}`]=new Uint8Array(await file.arrayBuffer());
  }
  return new Promise<Blob>((resolve,reject)=>zip(entries,{level:0},(error,data)=>{
    if(error) reject(error);
    else resolve(new Blob([new Uint8Array(data)],{type:'application/zip'}));
  }));
}
