'use client';
import { useEffect, useState } from 'react';

type Limits = {batch_limit: number; monthly_limit: number};
type Catalog = Record<string, {limits: Limits}>;
let request: Promise<Catalog> | undefined;

export function PlanFeatures({ plan, features }: {plan: string; features: string[]}) {
  const [limits, setLimits] = useState<Limits>();
  useEffect(() => {
    request ??= fetch('/api/pay/plan', {cache:'no-store'})
      .then(response => response.json())
      .then(({plans, plan, limits}) => ({...plans, [plan]: {limits}}));
    request.then(catalog => setLimits(catalog[plan]?.limits)).catch(() => { request = undefined; });
  }, [plan]);
  return <ul>{features.map(feature => {
    let text = feature;
    if (limits && Number.isFinite(limits.batch_limit) && Number.isFinite(limits.monthly_limit)) {
      const batch = limits.batch_limit;
      if (feature.startsWith('Edit one photo')) text = `Edit ${batch === 1 ? 'one photo' : `${batch} photos`} at a time`;
      if (feature.endsWith('photos per batch')) text = `${batch.toLocaleString('en-US')} photos per batch`;
      if (feature.endsWith('photos per month')) text = `${limits.monthly_limit.toLocaleString('en-US')} photos per month`;
    }
    return <li key={feature}>{plan !== "free" && (feature.endsWith("per batch") || feature.endsWith("per month") || feature.endsWith("ZIP")) ? <small>{text}</small> : text}</li>;
  })}</ul>;
}
