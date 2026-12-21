"use client";
import { track } from "../../lib/shipsite-events";
import { useState, useRef, useEffect, type PointerEvent } from "react";
import { ToolFrame, Dropzone, PrimaryAction } from "../Layout";
import type { UiStrings } from "@/lib/ui-strings";
import { activeMasks, render, reopen, type Box, type Options } from "./photo";
const defaults = { strength: 75, effect: "blur", shape: "oval" };
export default function Editor({ u }: { u: UiStrings }) {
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
  function invalidate() {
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
  function reset() {
    invalidate();
    setLimit(false);
    setPreset(false);
    setImage(undefined);
    setBoxes([]);
    setHistory([]);
    setOpt(defaults);
    setZoom(1);
  }
  async function load(files: FileList | null, cached?: Box[]) {
    if (!files?.length) return;
    reset();
    const token = job.current;
    if (files.length > 1 && Array.from(files).every(file => /^image\/(png|jpeg|webp)$/.test(file.type))) {
      setLimit(true);
      return;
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
    track("task_start", { tool: "face-proof" });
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
  async function detect(source: ImageBitmap, rescan: boolean) {
    const token = invalidate();
    setBusy(u.bfScan);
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
      const scan = (worker.current = new Worker("/vision/scan.mjs", {
        type: "module",
      }));
      scan.onerror = () => fail(true);
      scan.onmessage = ({ data }) => {
        if (token !== job.current) return;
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
        setBusy(u.bfScan);
        setProgress(data.step / data.total);
        if (data.step === data.total) {
          scan.terminate();
          if (rescan) {
            setHistory([...history.slice(-39), boxes]);
            setBoxes([...data.boxes, ...boxes.filter(b => b.score === undefined)]);
          }
          setPreset(false);
          setBusy("");
        }
      };
      scan.postMessage(copy, [copy]);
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
    setBusy(u.bfEncode);
    setProgress(0);
    setMessage("");
    try {
      await new Promise((resolve) => setTimeout(resolve, 45));
      if (token !== job.current) return;
      const output = document.createElement("canvas");
      render(output, image, boxes, opt);
      setProgress(0.5);
      const png = await new Promise<Blob>((yes, no) =>
        output.toBlob((b) => (b ? yes(b) : no()), "image/png"),
      );
      output.width = 1;
      const url = await reopen(png, image);
      if (token !== job.current) {
        URL.revokeObjectURL(url);
        return;
      }
      setProof(url);
      track("task_complete", { tool: "face-proof" });
      setZoom(1);
    } catch {
      if (token === job.current) setMessage("Could not create or verify the PNG. Your edits are still here. Try again.");
    } finally {
      if (token === job.current) setBusy("");
    }
  }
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
      data-capability="face-proof"
      data-operation="tool-spec"
      data-state={state}
      data-error={message ? "photo" : undefined}
      data-tool-implementation="client"
    >
      <ToolFrame id="editor" label={u.bfTitle} className="studio">
        {!image && !busy && (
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
              <svg
                width="72"
                height="72"
                viewBox="0 0 64 64"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 22V11Q6 6 11 6H22M42 6H53Q58 6 58 11V22M58 42V53Q58 58 53 58H42M22 58H11Q6 58 6 53V42M32 44V19M21 30L32 19L43 30" />
              </svg>
              <label className="ss-file ss-primary">
                {u.bfChoose}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  data-tool-input="photo"
                  onChange={(e) => load(e.target.files)}
                />
              </label>
              <p>{u.bfHint}</p>
            </Dropzone>
            <button data-example="graduates" onClick={async () => {
              const ticket = invalidate();
              setBusy(u.bfLoad);
              try {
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
                if (ticket === job.current) await load(dt.files, cached);
              } catch { if(ticket === job.current) { setBusy(""); setMessage("Could not load the example. Check your connection and try again."); } }
            }}>{u.bfExample} · Quick example with preset masks</button>
          </div>
        )}
        {image && (
          <div className="viewport" data-state={state}>
            {proof ? (
              <img
                alt={u.bfProof}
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
        {limit && (
          <aside data-shipsite-paywall="" data-shipsite-where="editor" data-shipsite-reason="limit" data-shipsite-moment="limit" role="status">
            <strong>Free review is one photo at a time.</strong>
            <p>Pro covers up to 50 photos per batch for $10/month. <a href="/pricing/">Compare batch plans</a> or choose one photo to continue free.</p>
          </aside>
        )}
        {message && <p role="alert">{message}</p>}
        {busy ? (
          <div role="status">
            {busy}
            <progress aria-label={busy} max={1} value={progress || undefined} />
            <button className="quiet" onClick={invalidate}>
              {u.bfCancel}
            </button>
          </div>
        ) : (
          image && (
            <>
              {proof ? (
                <div data-tool-output="png" className="proof">
                  <p>
                    {!masks.length && "Unmasked PNG. "}{u.bfProof} ({image.width} × {image.height}). {u.bfReview}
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
                      onClick={invalidate}
                    >
                      {u.bfEdit}
                    </button>
                    <a
                      className="ss-primary"
                      href={proof}
                      data-shipsite-export="png"
                      download="blur-face.png"
                    >
                      {u.bfDownload}
                    </a>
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
                    <details>
                      <summary>{u.bfMore}</summary>
                      <div className="settings">
                        <label>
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
                        {opt.effect !== "solid" && (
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
                  {confirmClear ? (
                    <div>
                      <p role="alert">No active masks. Nothing will be hidden. All faces will remain visible in the PNG.</p>
                      <button className="ss-secondary" onClick={() => setConfirmClear(false)}>Back to editing</button>
                      <button className="quiet" onClick={() => create(true)}>Create unmasked PNG</button>
                    </div>
                  ) : (
                    <PrimaryAction data-tool-run="" onClick={() => create()}>
                      {u.bfCreate}
                    </PrimaryAction>
                  )}
                </>
              )}
              <button className="quiet" onClick={reset}>
                {u.bfReset}
              </button>
            </>
          )
        )}
      </ToolFrame>
    </div>
  );
}
