export const eventAliases={};
let installed=false;
export function installShipsiteFunnel(track){
 if(installed)return;installed=true;
 const tags=e=>({moment:e.dataset.shipsiteMoment,offer:e.dataset.shipsiteOffer,product:e.dataset.product});
 document.addEventListener('click',event=>{const el=event.target.closest?.('[data-shipsite-cta]');if(el)track('cta_click',tags(el))},true);
 const seen=new WeakSet();const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&!seen.has(e.target)){seen.add(e.target);track('paywall_shown',tags(e.target))}});
 const scan=()=>document.querySelectorAll('[data-shipsite-paywall]').forEach(e=>observer.observe(e));scan();new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
}
