'use client';
import {useEffect,useState} from 'react';

import {track} from '@/lib/shipsite-events';
import {refreshAccount} from '@/components/AccountArea';
import {uiStringsFor} from '@/lib/ui-strings';
export function Restore(){
 const u=uiStringsFor('en');
 const [message,set]=useState('');
 async function refresh(){
  track('restore_start');set(u.bfRestoreChecking);
  try{
   const res=await fetch('/api/pay/plan',{cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(!res.ok)throw Error();
   const data=await res.json();
   const active=data.active===true;
   if(active) void refreshAccount();
   set(active?u.bfRestored:u.bfRestoreHelp);track('restore_result',{active});
  }catch{set(u.bfRestoreError);track('restore_error')}
 }
 return <><button type="button" className="underline" data-shipsite-restore-purchase="" disabled={message===u.bfRestoreChecking} onClick={refresh}>{u.bfRestore}</button> <span role="status">{message}</span></>
}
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
  const [attempt,retry]=useState(0);
  useEffect(()=>{
    let current=true;
    if(new URLSearchParams(location.search).get("retry")===plan){
      const period=plan.endsWith("-year")?"year":"month";
      document.querySelector<HTMLInputElement>(`input[name="ss-billing"][value="${period}"]`)?.click();
    }
    activeOffers().then(products=>{if(current)setOffers(products)});
    return ()=>{current=false};
  },[attempt]);
  const unavailable = !offers?.[plan];
  return <>
    <a href={`/api/pay/checkout?plan=${plan}`} data-shipsite-checkout="" data-product={plan}
      className="ss-primary" data-shipsite-cta="" data-shipsite-moment="page" data-shipsite-offer={plan}
      hidden={unavailable} aria-disabled={unavailable || undefined}
      onClick={event=>{if(unavailable)event.preventDefault();else track('plan_selected',{plan})}}>
      Subscribe {plan.endsWith('-year')?'yearly':'monthly'}
    </a>
    {offers && unavailable && <p role="status">Checkout is temporarily unavailable. <button type="button" className="underline" onClick={()=>retry(n=>n+1)}>Retry availability</button></p>}
  </>;
}
