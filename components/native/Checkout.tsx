'use client';
import {useEffect,useState} from 'react';

export function Checkout({plan}:{plan:string}) {
  const [ready,setReady]=useState<boolean|null>(null);
  useEffect(()=>{
    fetch('/api/pay/status',{cache:'no-store'}).then(r=>r.json()).then(s=>setReady(s.keysBound===true && s.ready!==false && ['live','test'].includes(s.mode))).catch(()=>setReady(false));
  },[]);
  if(ready===false) return <p>Checkout is temporarily unavailable.</p>;
  return <a className="ss-primary" data-shipsite-cta="" data-shipsite-moment="pricing" data-shipsite-offer={plan} data-shipsite-checkout="true" data-product={plan} href={`/api/pay/checkout?plan=${plan}`} onClick={e=>{if(!ready)e.preventDefault()}}>Subscribe {plan.endsWith('-year')?'yearly':'monthly'}</a>;
}
