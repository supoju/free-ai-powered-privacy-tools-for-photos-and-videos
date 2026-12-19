'use client';
import { useState, useEffect } from 'react';

export function TierAction({tier,label,paused}:{tier:string;label:string;paused:string}) {
  const [readyTier, setReadyTier] = useState<string | null>(null);

  useEffect(() => {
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

  // Both periods ship in the static page. Only expose the selected offer
  // after the Worker confirms that its specific product can be purchased.
  const disabled = readyTier !== tier;
  return <>
    {disabled && <p role="status">{paused}</p>}
    <a
      href={`/api/pay/checkout?plan=${tier}`}
      data-shipsite-checkout data-product={tier}
      data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer={tier}
      hidden={disabled} inert={disabled} aria-disabled={disabled}
      style={disabled ? {display:'none'} : undefined}
      onClick={event => { if (disabled) event.preventDefault(); }}
      className="ss-primary"
    >{label}</a>
  </>;
}
