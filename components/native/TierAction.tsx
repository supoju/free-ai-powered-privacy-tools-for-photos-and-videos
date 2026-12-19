'use client';
import { useState, useEffect } from 'react';

export function useTierReady(tier:string) {
  const [readyTier, setReadyTier] = useState<string | null>(null);

  useEffect(() => {
    if (!['pro','pro-year','studio','studio-year'].includes(tier)) return;
    // Plans switches visibility with CSS, so both periods stay mounted.
    const inputs = document.querySelectorAll<HTMLInputElement>('input[name="ss-billing"]');
    const period = tier.endsWith('-year') ? 'year' : 'month';
    let controller: AbortController | undefined;
    function refresh() {
      controller?.abort();
      setReadyTier(null);
      if (inputs.length && !Array.from(inputs).some(input => input.checked && input.value === period)) return;

      controller = new AbortController();
      const {signal} = controller;
      fetch('/api/pay/status', {cache:'no-store', signal})
        .then(r => r.ok ? r.json() : null)
        .then(s => {
          const product = s?.products?.[tier];
          if (!signal.aborted && s?.keysBound === true && s.ready === true &&
              ['test','live'].includes(s.mode) && typeof product === 'string' && product.trim()) {
            setReadyTier(tier);
          }
        })
        .catch(() => { if (!signal.aborted) setReadyTier(null); });
    }
    inputs.forEach(input => input.addEventListener('change', refresh));
    refresh();
    return () => {
      controller?.abort();
      inputs.forEach(input => input.removeEventListener('change', refresh));
    };
  }, [tier]);

  return readyTier === tier;
}

export function TierAction({tier,label,paused,title,price,features}:{tier:string;label:string;paused:string;title:string;price:string;features:string[]}) {
  const ready = useTierReady(tier);
  const [name, audience] = title.split(' · ');
  const period = tier.endsWith('-year') ? 'year' : 'month';
  if (!ready) return <div className="ss-plan bf-tier" data-billing={period}>
    <h3>{name}</h3>
    <ul>{features.map(f => <li key={f}>{f}</li>)}</ul>
    <p>Reference price: {price}</p>
    <p role="status">{paused}</p>
  </div>;
  return <article className="ss-plan bf-tier" data-billing={period}>
    <h3>{name}</h3><p>{audience}</p>
    <strong>{price}</strong>
    <ul>{features.map(f => <li key={f}>{f}</li>)}</ul>
    <a href={`/api/pay/checkout?plan=${tier}`} data-shipsite-checkout data-product={tier}
      data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer={tier}
      className="ss-primary">{label}</a>
  </article>;
}
