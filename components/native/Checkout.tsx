'use client';
import {useEffect,useState} from 'react';

let pending: Promise<Record<string,string>> | undefined;
function activeOffers() {
  return pending ??= fetch('/api/pay/status',{cache:'no-store',signal:AbortSignal.timeout(10000)})
    .then(async response => {
      if (!response.ok) return {};
      const status = await response.json();
      return status.keysBound === true && status.ready === true && ['live','test'].includes(status.mode)
        ? status.products ?? {} : {};
    }).catch(()=>({})).finally(()=>{pending=undefined});
}

export function Checkout({plan}:{plan:string}) {
  const [offers,setOffers]=useState<Record<string,string>>();
  useEffect(()=>{
    let current=true;
    activeOffers().then(products=>{if(current)setOffers(products)});
    return ()=>{current=false};
  },[]);
  if(!offers) return <p>Checking availability…</p>;
  if(!offers[plan]) return <p>Checkout is temporarily unavailable.</p>;
  return <a className="ss-primary" data-shipsite-cta="" data-shipsite-moment="page" data-shipsite-offer={plan} data-shipsite-checkout="true" data-product={plan} href={`/api/pay/checkout?plan=${plan}`}>Subscribe {plan.endsWith('-year')?'yearly':'monthly'}</a>;
}
