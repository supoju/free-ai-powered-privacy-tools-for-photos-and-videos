'use client';
import { useState, useEffect } from 'react';
export function TierAction({tier,label,paused}:{tier:string;label:string;paused:string}) {
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/api/pay/status',{cache:'no-store',signal:controller.signal})
      .then(r=>r.ok?r.json():null)
      .then(s=>setEnabled(Boolean(s?.keysBound && s.ready===true && ['test','live'].includes(s.mode) && s.products?.[tier])))
      .catch(()=>{});
    return ()=>controller.abort();
  },[tier]);
  const action = <a
    href={`/api/pay/checkout?plan=${tier}`}
    data-shipsite-checkout data-product={tier}
    data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer={tier}
    className={enabled ? 'ss-primary' : undefined}
    inert={!enabled} aria-disabled={!enabled}
    style={enabled ? undefined : {color:'inherit', textDecoration:'none'}}
    onClick={enabled ? undefined : event => event.preventDefault()}
  >{enabled ? label : paused}</a>;
  return enabled ? action : <p role="status" aria-label={paused}>{action}</p>;
}
