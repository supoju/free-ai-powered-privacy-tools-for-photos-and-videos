"use client";
import {archive,batchRequest} from "./Batch";
import {LimitCard,OfferCard} from "../Paywall";
import { track } from "../../lib/shipsite-events";
import { useState, useRef, useEffect, type PointerEvent } from "react";
import { ToolFrame, Dropzone, PrimaryAction } from "../Layout";
import type { UiStrings } from "@/lib/ui-strings";
import { activeMasks, render, reopen, type Box, type Options } from "./photo";
export default function Editor({ u,mode,portrait=false }: { portrait?:boolean; u: UiStrings;mode:string }) {
 const [sizes,showSizes]=useState<number[] | null>(null);
 const [subject,setSubject]=useState("");
 useEffect(()=>{
   if(mode!=="mosaic") return;
   function sync(){setSubject(location.hash.slice(1))}
   sync();window.addEventListener("hashchange",sync);
   return ()=>window.removeEventListener("hashchange",sync);
 },[mode]);
 const defaults = { block:mode==="mosaic"?(subject==="portrait"?32:16):undefined, strength: 75, effect: mode==="mosaic"?"pixelate":"blur", shape: "oval" };

  const [format,setFormat]=useState('png');
  const ext=format==='jpeg'?'jpg':format;
  const label=(s:string)=>s.replace(/PNG/g,ext.toUpperCase());
  const [image, setImage] = useState<ImageBitmap>(),
    [boxes, setBoxes] = useState<Box[]>([]),
    [history, setHistory] = useState<Box[][]>([]),
    [opt, setOpt] = useState<Options>(defaults),
    [confirmClear, setConfirmClear] = useState(false),
    [preset, setPreset] = useState(false),
    [proof, setProof] = useState(""),
    [zoom, setZoom] = useState(1),
    [busy, setBusy] = useState(""),
    [limit, setLimit] = useState(false),
    [message, setMessage] = useState(""),
    [over, setOver] = useState(false),
    [progress, setProgress] = useState(0),
    [draft, setDraft] = useState<Box>();
  const canvas = useRef<HTMLCanvasElement>(null),
    job = useRef(0),
    worker = useRef<Worker | null>(null),
    start = useRef<number[]>([]);
  useEffect(
    () => () => {
      job.current++;
      worker.current?.terminate();
    },
    [],
  );
  useEffect(() => () => image?.close(), [image]);
  useEffect(
    () => () => {
      if (proof) URL.revokeObjectURL(proof);
    },
    [proof],
  );
  useEffect(() => {
    if (image && canvas.current)
      render(canvas.current, image, boxes, opt, 1600);
  }, [image, boxes, opt, proof]);
  const masks = activeMasks(boxes);
  function invalidate(edited=true) {
    if(edited){results.current.delete(index);setApproved("");setBundle("")}
    start.current = [];
    setDraft(undefined);
    setConfirmClear(false);
    setProof("");
    setMessage("");
    job.current++;
    worker.current?.terminate();
    setBusy("");
    setProgress(0);
    return job.current;
  }
  function configure(next: Options) {
    invalidate();
    setOpt(next);
  }
  const edits=useRef(new Map<File,{boxes:Box[],opt:Options,format:string}>());
  const [queue,setQueue]=useState<File[]>([]), [index,setIndex]=useState(0), [bundle,setBundle]=useState(''), [selling,setSelling]=useState(false), [paid,setPaid]=useState(false);
  const results=useRef(new Map<number,Blob>());
  useEffect(()=>{
    fetch('/api/pay/status').then(r=>r.json()).then(s=>setSelling(s.keysBound && s.ready!==false && ['live','test'].includes(s.mode))).catch(()=>{});
    batchRequest('entitlement').then(s=>setPaid(s.active)).catch(()=>{});
  },[]);
  useEffect(()=>()=>{if(bundle) URL.revokeObjectURL(bundle)},[bundle]);
  const offer={id:'pro',tierId:'pro',href:'/api/pay/checkout?plan=pro',button:u.bfPro,terms:u.bfTerms};
  // A lost completion response must not charge the same reviewed set twice.
  const pendingZip=useRef<{files:Blob[],request:string,id?:string}|null>(null);
  async function pack(){
    setMessage('');setBusy(u.bfPacking);
    try{
      const snapshot=new Map(results.current);
      const files=[...snapshot.values()];
      const file=await archive(snapshot);
      const successful=files.length;
      let pending=pendingZip.current;
      if(!pending || pending.files.length!==successful || pending.files.some((blob,i)=>blob!==files[i])){
        pending=pendingZip.current={files,request:crypto.randomUUID()};
      }
      pending.id ??= (await batchRequest('authorize',{request_id:pending.request,count:successful})).batch_id;
      await batchRequest('complete',{batch_id:pending.id,successful});
      pendingZip.current=null;
      setBundle(URL.createObjectURL(file));
    }catch(error){
      if(error instanceof Error && error.message==='409') pendingZip.current=null;
      setMessage(u.bfPackError);
    }finally{setBusy('')}
  }
  function reset(keep=false) {
    if(!keep){pendingZip.current=null;edits.current.clear();setQueue([]);setIndex(0);results.current.clear();setBundle('')}
    setApproved('');
    invalidate(false);
    setLimit(false);
    setPreset(false);
    setImage(undefined);
    setBoxes([]);
    setHistory([]);
    setOpt(defaults);
    setZoom(1);
  }
  const sampleRun = useRef(false);
  async function load(files: FileList | File[] | null, cached?: Box[], keep=false, isSample = false) {
    if (!files?.length) return;
    sampleRun.current = isSample;
    reset(keep);
    const token = job.current;
    if (files.length > 1 && Array.from(files).every(file => /^image\/(png|jpeg|webp)$/.test(file.type))) {
      setBusy(u.bfChecking);
      try{
        const plan=await batchRequest('entitlement');
        if(token!==job.current)return;
        setBusy('');setPaid(plan.active);
        if(!plan.active){setLimit(true);return}
        if(files.length>Math.min(plan.remaining,plan.batch_limit)){setMessage(u.bfAllowance+Math.min(plan.remaining,plan.batch_limit));return}
        setQueue(Array.from(files));files=[files[0]];
      }catch{setBusy('');setLimit(true);return}
    }
    if (files.length !== 1 || !/^image\/(png|jpeg|webp)$/.test(files[0].type)) {
      setMessage(u.bfInvalid);
      return;
    }
    setBusy(u.bfLoad);
    let source: ImageBitmap;
    try {
      source = await createImageBitmap(files[0]);
    } catch {
      if (token === job.current) {
        setBusy("");
        setMessage(u.bfInvalid);
      }
      return;
    }
    if (token !== job.current) {
      source.close();
      return;
    }
    if (!sampleRun.current) track("task_start", { tool: "face-proof" });
    setImage(source);
    if (cached) {
      setPreset(true);
      setBoxes(cached);
      setProgress(1);
      setBusy("");
      return;
    }
    await detect(source, false);
  }
  async function detect(source: ImageBitmap, rescan: boolean, deep=false) {
    const token = invalidate(rescan);
    setBusy(deep?"Deep Scan":u.bfScan);
    const fail = (loading = false) => {
      if (token === job.current) {
        worker.current?.terminate();
        setBusy("");
        setMessage((loading
          ? "The detector script, WASM or model could not load. Check your connection and retry. "
          : "Detection failed. Try again. ") + "You can also draw masks by hand.");
      }
    };
    try {
      const copy = await createImageBitmap(source);
      if (token !== job.current) {
        copy.close();
        return;
      }
      const scan = new Worker("/vision/scan.mjs", {
        type: "module",
      });
      // Let module startup finish even on immediate cancellation. Never transfer
      // the photo until the detector is listening and this job is still active.
      scan.onerror = () => { copy.close(); scan.terminate(); fail(true); };
      scan.onmessage = ({ data }) => {
        if (token !== job.current) { copy.close(); scan.terminate(); return; }
        if (data.ready) {
          worker.current = scan;
          try { scan.postMessage({ image: copy, deep }, [copy]); }
          catch { copy.close(); fail(); }
          return;
        }
        if (data.error) {
          fail(data.load);
          return;
        }
        if(data.tile){
          try {
            const {x,y,width,height,scale,size}=data.tile;
            const tile=document.createElement('canvas');
            tile.width=tile.height=size;
            const ctx=tile.getContext('2d')!;
            ctx.fillRect(0,0,size,size);
            ctx.drawImage(source,x,y,width,height,0,0,width*scale,height*scale);
            const pixels=ctx.getImageData(0,0,size,size).data;
            scan.postMessage(pixels,[pixels.buffer]);
          } catch { fail(); }
          return;
        }
        if (!rescan) setBoxes(data.boxes);
        setBusy(deep?"Deep Scan":u.bfScan);
        setProgress(data.step / data.total);
        if (data.step === data.total) {
          if (worker.current === scan) worker.current = null;
          if (rescan) {
            setHistory([...history.slice(-39), boxes]);
            setBoxes([...data.boxes, ...boxes.filter(b => b.score === undefined)]);
          }
          setPreset(false);
          setBusy("");
        }
      };
    } catch {
      fail();
    }
  }
  function update(next: Box[]) {
    invalidate();
    setHistory([...history.slice(-39), boxes]);
    setBoxes(next);
  }
  function point(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(
      (v) => Math.max(0, Math.min(1, v)),
    );
  }
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (!start.current.length) return;
    const [a, b] = start.current,
      [x, y] = point(e);
    const box = {
      x: Math.min(x, a),
      y: Math.min(y, b),
      w: Math.abs(x - a),
      h: Math.abs(y - b),
      on: true,
    };
    if (e.type === "pointerup") {
      if (box.w > 0.003 && box.h > 0.003) update([...boxes, box]);
      setDraft(undefined);
      start.current = [];
    } else setDraft(box);
  }
  async function create(confirmed = false) {
    if (!image || busy || start.current.length) return;
    if (!activeMasks(boxes).length && !(confirmed && confirmClear)) {
      setConfirmClear(true);
      return;
    }
    const token = invalidate();
    setBusy(label(u.bfEncode));
    setProgress(0);
    setMessage("");
    try {
      await new Promise((resolve) => setTimeout(resolve, 45));
      if (token !== job.current) return;
      const output = document.createElement("canvas");
      render(output, image, boxes, opt);
      setProgress(0.5);
      const png = await new Promise<Blob>((yes, no) =>
        output.toBlob((b) => (b?.type === `image/${format}` ? yes(b) : no()), `image/${format}`,0.94),
      );
      output.width = 1;
      const url = await reopen(png, image);
      if (token !== job.current) {
        URL.revokeObjectURL(url);
        return;
      }
      setProof(url);
      if (!sampleRun.current) track("task_complete", { tool: "face-proof" });
      setZoom(1);
    } catch {
      if (token === job.current) setMessage("Could not create or verify this format. Your edits are still here. Try again.");
    } finally {
      if (token === job.current) setBusy("");
    }
  }
  const [approved,setApproved]=useState("");
  const state = busy
    ? "working"
    : proof
      ? "result"
      : message
        ? "error"
        : image
          ? "editing"
          : "idle";
  return (
    <div
      data-shipsite-manual-tasks="true"
      data-capability={mode==="mosaic"?"pixel":mode}
      data-operation="tool-spec"
      data-state={state}
      data-error={message ? "photo" : undefined}
      data-tool-implementation="client"
    >
      <ToolFrame id="editor" label={u.bfTitle} className="studio">
        {!image && !busy && !queue.length && (
          <div
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              load(e.dataTransfer.files);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
          >
            <Dropzone over={over} className={over ? "drag-over" : ""}>
              <svg width="162" height="78" viewBox="0 0 162 78" aria-hidden="true"><defs><pattern id="dots" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.5" fill="#004f4b"/></pattern></defs><g fill="url(#dots)"><circle cx="32" cy="39" r="30"/><circle cx="130" cy="39" r="30"/></g><circle cx="81" cy="39" r="36" fill="#ffda43" stroke="white" strokeWidth="4"/><path d="M72 31v5m18-5v5M71 46q10 13 20 0" fill="none" stroke="#172e31" strokeWidth="4" strokeLinecap="round"/></svg>
              <label className="ss-file ss-primary">
                {subject==="portrait"?u.bfPortraitPick:subject==="group"?u.bfGroupPick:u.bfChoose}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  data-tool-input="files" multiple={mode!=="mosaic"}
                  onChange={(e) => load(e.target.files)}
                />
              </label>
              <p>{u.bfHint}</p>
            </Dropzone>

          </div>
        )}
        {!image && !busy && !queue.length && (
            <button data-shipsite-sample="" data-sample="" data-example={portrait?"profile":"graduates"} onClick={async () => {
              const ticket = invalidate();
              setBusy(u.bfLoad);
              try {
                if (portrait) {
                  const response = await fetch('/images/side-30892505.jpg');
                  if (!response.ok) throw Error();
                  const file = new File([await response.blob()], 'profile.jpg', {type:'image/jpeg'});
                  if (ticket === job.current) await load([file], [{x:302/900,y:302/1350,w:122/900,h:184/1350,on:true,score:1}],true,true);
                  return;
                }
                const res = await fetch('/images/graduation.jpg');
                if (!res.ok) throw Error();
                const dt = new DataTransfer();
                dt.items.add(new File([await res.blob()], 'graduation.jpg', {type:'image/jpeg'}));
                // Final YuNet scan from vision/scan.mjs. A changed photo must be scanned anew.
                const digest = await crypto.subtle?.digest('SHA-256', await dt.files[0].arrayBuffer());
                const hash = digest && Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
                const cached = hash === '0b48a4c2cbacc53976ed86a53dfa55343b9bc90afb32756f940f3997922da179' ? [
                  {x:0.20143992807963323, y:0.05079112888949619, w:0.13774510402256734, h:0.17822585071717062, score:0.9371924019479243, on:true},
                  {x:0.6583271391361203, y:0.10017883025010543, w:0.15845436613174835, h:0.16545370673097093, score:0.9345136421699074, on:true},
                  {x:0.4436653003381149, y:0.19093840446451063, w:0.17739763178747403, h:0.18461671207177352, score:0.9344833240155265, on:true},
                ] : undefined;
                if (ticket === job.current) await load(dt.files, cached, true, true);
              } catch { if(ticket === job.current) { setBusy(""); setMessage("Could not load the example. Check your connection and try again."); } }
            }}>{portrait?"Try the side portrait":u.bfExample}</button>
        )}
        {image && (
          <div className="viewport" data-state={state}>
            {proof ? (
              <img
                alt={label(u.bfProof)}
                src={proof}
                style={{
                  width: zoom === 0 ? image.width : zoom === 1 ? "auto" : `${zoom * 100}%`,
                  maxWidth: zoom === 1 ? "100%" : "none",
                  maxHeight: zoom === 1 ? "40vh" : "none",
                }}
              />
            ) : (
              <div
                className="paper"
                onPointerDown={(e) => {
                  if (busy || e.target !== canvas.current) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  start.current = point(e);
                }}
                onPointerMove={drag}
                onPointerUp={drag}
                onPointerCancel={() => {
                  start.current = [];
                  setDraft(undefined);
                }}
              >
                <canvas ref={canvas} aria-label={u.bfPreview} />
                {[...boxes, ...(draft ? [draft] : [])].map((b, i) => (
                  <button
                    key={i}
                    className="mask" data-face={b === draft ? undefined : i}
                    disabled={!!busy || b === draft}
                    style={{
                      left: `${100 * b.x}%`,
                      top: `${100 * b.y}%`,
                      width: `${100 * b.w}%`,
                      height: `${100 * b.h}%`,
                      borderRadius: opt.shape === "oval" ? "50%" : 0,
                    }}
                    aria-label={`${u.bfMask} ${i + 1}`}
                    aria-pressed={b.on}
                    onClick={() =>
                      update(
                        boxes.map((item) =>
                          item === b ? { ...item, on: !item.on } : item,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}
        {limit && (selling?<LimitCard offer={offer} title={u.bfBatch} limit={{free:1,paid:50,unit:u.bfUnit}} freeLabel={u.bfFree} paidLabel="Pro" workaround={u.bfSingle}/>:<p>{u.bfSingle}</p>)}
        {queue.length>0 && !busy && <div className="batch-strip">
          <p>{index+1}/{queue.length}: {queue[index].name} ({results.current.size} {u.bfAccepted})</p>
          {!bundle && <>{queue.map((f,i)=><button data-photo={i} className="quiet" key={i} aria-current={index===i} onClick={()=>{if(i!==index&&!busy){if(image)edits.current.set(queue[index],{boxes,opt,format});const saved=edits.current.get(f);setIndex(i);load([f],saved?.boxes,true);setOpt(saved?.opt??defaults);setFormat(saved?.format??"png")}}}>{i+1}{results.current.has(i)?' ✓':''}</button>)}
          {results.current.size>0 && <button className="ss-secondary" onClick={pack}>{u.bfZip}</button>}</>}
          {bundle && <a href={bundle} className="ss-primary" data-shipsite-export="zip" download="reviewed.zip">{u.bfSaveZip}</a>}
          {!image && <button className="quiet" onClick={()=>reset()}>{u.bfReset}</button>}
        </div>}
        {message && <p role="alert">{message}</p>}
        {bundle ? <button className="quiet" onClick={()=>reset()}>{u.bfReset}</button> : busy ? (
          <div role="status">
            {busy}
            <progress aria-label={busy} max={1} value={progress || undefined} />
            <button className="quiet" onClick={()=>{if(queue.length || boxes.length) invalidate(); else reset()}}>
              {u.bfCancel}
            </button>
          </div>
        ) : (
          image && (
            <>
              {proof ? (
                <div data-tool-output="png" className="proof">
                  <p>
                    {!masks.length && "Unmasked file. "}{label(u.bfProof)} ({image.width} × {image.height}). {u.bfReview}
                  </p>
                  <div className="actions">
                    {zoom !== 0 && <button className="ss-secondary" onClick={() => setZoom(0)}>{u.bfActual}</button>}
                    <button
                      className="ss-secondary"
                      onClick={() => setZoom(zoom === 0 || zoom >= 4 ? 1 : zoom * 2)}
                    >
                      {zoom === 0 || zoom >= 4 ? u.bfFit : u.bfZoom}
                    </button>
                    <button
                      className="ss-secondary"
                      data-edit="" onClick={()=>{results.current.delete(index);invalidate()}}
                    >
                      {u.bfEdit}
                    </button>
                    {(mode!=="faces" || queue.length>0) && approved!==proof ? <button data-confirm="" data-approve="" className="ss-primary" onClick={async()=>{try{
                      if(queue.length){const ticket=job.current;const blob=await (await fetch(proof)).blob();if(ticket!==job.current)return; results.current.set(index,blob)}
                      setApproved(proof)
                    }catch{setMessage(u.bfPackError)}}}>{u.bfApprove}</button> : <a
                      className="ss-primary"
                      href={proof}
                      data-download="" data-shipsite-export={sampleRun.current ? undefined : ext}
                      download={`blur-face.${ext}`}
                    >
                      {label(u.bfDownload)}
                    </a>}
                    <button className="quiet" onClick={async()=>{
                      try{
                        const bytes=fetch(proof).then(r=>r.blob()).then(async blob=>{
                          if(blob.type==='image/png')return blob;
                          const bitmap=await createImageBitmap(blob), c=document.createElement('canvas');
                          c.width=bitmap.width;c.height=bitmap.height;c.getContext('2d')!.drawImage(bitmap,0,0);bitmap.close();
                          return new Promise<Blob>((ok,no)=>c.toBlob(b=>b?ok(b):no()));
                        });
                        await navigator.clipboard.write([new ClipboardItem({'image/png':bytes})]);setMessage('Copied as PNG.');
                      }catch{setMessage('Clipboard unavailable. Download the reviewed file instead.')}
                    }}>Copy image</button>
                    <a href="/contact/" target="_blank" rel="noopener noreferrer">Give feedback (optional)</a>
                  </div>
                </div>
              ) : (
                <>
                  <p role="status">
                    {boxes.length
                      ? `${u.bfMasks}: ${masks.length}. ${u.bfHelp}`
                      : !message && u.bfEmpty}
                  </p>
                  {opt.effect !== "solid" && masks.some(b => Math.min(b.w * image.width, b.h * image.height) < 8) && (
                    <p role="alert">Very small mask. Enlarge it and use solid cover. One-pixel masks use solid cover automatically.</p>
                  )}
                  <div className="actions">
                    {preset && <span>Quick example · preset masks</span>}
                    <button className="quiet" onClick={() => detect(image, true)}>Run AI detection</button>
                    <button className="quiet" onClick={()=>detect(image,true,true)}>Deep Scan</button>
                    <button
                      className="ss-secondary"
                      onClick={() =>
                        update([
                          ...boxes,
                          { x: 0.38, y: 0.35, w: 0.24, h: 0.3, on: true },
                        ])
                      }
                    >
                      {u.bfAdd}
                    </button>
                    <button
                      className="ss-secondary"
                      disabled={!history.length}
                      onClick={() => {
                        invalidate();
                        setBoxes(history[history.length - 1]);
                        setHistory(history.slice(0, -1));
                      }}
                    >
                      {u.bfUndo}
                    </button>
                    {mode==="mosaic"&&<div className="mosaicSizes">
                      <label>{u.bfBlock}<input type="number" id="block" data-tool-input="block" min={2} max={256} value={opt.block??''} onChange={e=>{showSizes(null);configure({...opt,block:e.target.value?Math.min(256,Math.round(+e.target.value)):undefined})}} onBlur={()=>configure({...opt,block:Math.max(2,opt.block||16)})}/></label>
                      <button aria-expanded={!!sizes} onClick={()=>{const n=Math.max(2,opt.block||16);showSizes(sizes?null:[n,n>128?Math.floor(n/2):2*n])}}>{u.bfCompareSizes}</button>
                      {sizes&&image&&sizes.map(n=><button key={n} aria-pressed={opt.block===n} onClick={()=>configure({...opt,block:n})}><canvas style={{width:'100%',maxWidth:180}} ref={c=>{if(c)render(c,image,boxes,{...opt,block:n},480)}}/>{n} px</button>)}
                    </div>}
                    <details>
                      <summary>{u.bfMore}</summary>
                      <div className="settings">
                        <label hidden={mode==="mosaic"}>
                          {u.bfEffect}
                          <select
                            data-tool-input="effect"
                            id="effect"
                            value={opt.effect}
                            onChange={(e) =>
                              configure({ ...opt, effect: e.target.value })
                            }
                          >
                            <option value="blur">{u.bfBlur}</option>
                            <option value="pixelate">{u.bfPixel}</option>
                            <option value="solid">{u.bfSolid}</option>
                          </select>
                        </label>
                        <label>
                          {u.bfShape}
                          <select
                            data-tool-input="shape"
                            id="shape"
                            value={opt.shape}
                            onChange={(e) =>
                              configure({ ...opt, shape: e.target.value })
                            }
                          >
                            <option value="oval">{u.bfOval}</option>
                            <option value="rectangle">{u.bfRect}</option>
                          </select>
                        </label>
                        {mode!=="mosaic" && opt.effect !== "solid" && (
                          <label>
                            {u.bfStrength} <output>{opt.strength}</output>
                            <input
                              type="range"
                              data-tool-input="strength"
                              min={10}
                              max={100}
                              value={opt.strength}
                              onChange={(e) =>
                                configure({
                                  ...opt,
                                  strength: Number(e.target.value),
                                })
                              }
                            />
                          </label>
                        )}
                      </div>
                    </details>
                  </div>
                  <label>Export <select value={format} onChange={e=>{configure({...opt});setFormat(e.target.value)}}><option value="png">PNG</option><option value="jpeg">JPG</option><option value="webp">WebP</option></select></label>
                  {opt.effect!=='solid' && opt.strength<50 && <p role="alert">Weak masking can leave details readable. Use solid cover for sensitive information.</p>}
                  {confirmClear ? (
                    <div>
                      <p role="alert">No active masks. Nothing will be hidden. All faces will remain visible in the file.</p>
                      <button className="ss-secondary" onClick={() => setConfirmClear(false)}>Back to editing</button>
                      <button className="quiet" onClick={() => create(true)}>Create unmasked {ext.toUpperCase()}</button>
                    </div>
                  ) : (
                    <PrimaryAction data-review="" data-tool-run="" onClick={() => create()}>
                      {label(u.bfCreate)}
                    </PrimaryAction>
                  )}
                </>
              )}
              <button className="quiet" onClick={()=>reset()}>
                {u.bfReset}
              </button>
            </>
          )
        )}
        {proof && selling && !paid && !limit && <OfferCard offer={offer} moment="export" title={u.bfBatch} bullets={[u.bfQuantity,u.bfArchive]}/>}
      </ToolFrame>
    </div>
  );
}
