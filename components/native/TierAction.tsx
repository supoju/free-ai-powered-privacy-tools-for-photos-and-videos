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
      Promise.all(['/api/pay/status','/api/pay/plan','/api/auth/config','/api/auth/me'].map(path =>
        fetch(path, {cache:'no-store', signal}).then(r => r.ok ? r.json() : null)))
        .then(([s, plan, auth, me]) => {
          const limits = plan?.plans?.[tier];
          const pro = tier.startsWith('pro');
          if (!signal.aborted && s?.keysBound === true && s.ready === true &&
              ['test','live'].includes(s.mode) && typeof s.products?.[tier] === 'string' && s.products[tier].trim() &&
              auth?.sign_in_ready === true && me?.email && plan?.active === false &&
              limits?.batch_limit === (pro ? 50 : 200) && limits.monthly_limit === (pro ? 500 : 2000)) {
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
  return <article className="ss-plan bf-tier" data-billing={period}>
    <h3>{name}</h3><p>{audience}</p>
    <strong>{price}</strong>
    <ul>{features.map(f => <li key={f}>{f}</li>)}</ul>
    <div role="status" aria-label={ready ? undefined : paused}>
      <a href={`/api/pay/checkout?plan=${tier}`} data-shipsite-checkout data-product={tier}
        data-shipsite-cta data-shipsite-moment="page" data-shipsite-offer={tier}
        inert={!ready} aria-disabled={!ready} tabIndex={ready ? undefined : -1}
        onClick={event => { if (!ready) event.preventDefault(); }}
        className={ready ? 'ss-primary' : undefined}
        style={ready ? undefined : {color: 'inherit', textDecoration: 'none'}}>
        {ready ? label : paused}
      </a>
    </div>
  </article>;
}

export function BillingNotice() {
  const [state, setState] = useState('');
  useEffect(() => setState(new URLSearchParams(location.search).get('billing') || ''), []);
  return <div role="status">
    {state === 'signin' && <p>Sign in with Google using the account you subscribed with, then choose Manage or cancel subscription again.</p>}
    {state === 'none' && <p>No active subscription was found for this account. Check which Google account you used or <a href="/contact/">contact support</a>.</p>}
    {state === 'support' && <p>Self-service billing is unavailable. <a href="/contact/">Contact support to manage or cancel before renewal</a>.</p>}
  </div>;
}
