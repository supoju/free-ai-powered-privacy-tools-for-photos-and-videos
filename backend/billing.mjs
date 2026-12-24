import catalog from './catalog.mjs';
const idOf = obj => obj?.id || obj;
const iso = seconds => new Date(seconds*1000).toISOString();
const enc = new TextEncoder();
async function signed(req,raw,secret){
 const parts=(req.headers.get('stripe-signature')||'').split(',');
 const t=parts.find(s=>s.startsWith('t='))?.slice(2);
 if(!t || !(Math.abs(Date.now()/1000-Number(t))<300))return false;
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 for(const part of parts)if(/^v1=[a-f0-9]{64}$/.test(part)&&await crypto.subtle.verify('HMAC',key,Uint8Array.from(part.slice(3).match(/../g),v=>parseInt(v,16)),enc.encode(`${t}.${raw}`)))return true;
 return false;
}
export async function billing({req,env,url,p,owner,sql,hash,json,fail}){
 const live=env.SHIPSITE_ENVIRONMENT==='production', key=live?env.PAYMENT_SECRET_KEY:env[['PAYMENT','TEST','SECRET','KEY'].join('_')];
 const mode=/^[sr]k_live_/.test(key)?'live':/^[sr]k_test_/.test(key)?'test':'setup';
 const project=env.SHIPSITE_PROJECT_ID, items=catalog[live?'live':'test'];
 const ready=!!project&&mode===(live?'live':'test');
 if(p==='pay/status')return json({ready,keysBound:ready,mode,project,products:Object.fromEntries(Object.entries(items).filter(([,item])=>item.price && item.product).map(([k,v])=>[k,v.product]))});
 const refresh=p==='pay/plan'||p==='auth/me';
 if(!ready)return refresh?null:fail('payments_not_configured',503);
 const origin=live?env.NEXT_PUBLIC_SITE_URL:url.origin;
 const go=target=>Response.redirect(new URL(target,origin),303);
 async function stripe(path,data){
  const r=await fetch('https://api.stripe.com/v1/'+path,{method:data?'POST':'GET',headers:{Authorization:`Bearer ${key}`,'Stripe-Version':'2024-06-20'},body:data?new URLSearchParams(data):undefined,signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Stripe unavailable');return r.json();
 }
 const event=async(o,name,amount,unique='')=>{
  const order_id=await hash(o.session), props={...JSON.parse(o.attribution),tier:o.tier,amount_usd:amount/100,provider:'stripe',order_id};
  return sql('INSERT OR IGNORE INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)',`${order_id}:${name}:${unique}`,name,'/pricing/',JSON.stringify(props),new Date().toISOString(),o.id);
 };
 const matches=(m,o)=>m?.shipsite_project_id===project&&m.shipsite_tier_id===o.tier&&m.order_id===o.id;
 async function settle(o,notification){
  if(!o||o.project!==project||o.mode!==mode||o.state==='refunded'&&!notification)return;
  const s=await stripe(`checkout/sessions/${o.session}?expand[]=line_items&expand[]=subscription&expand[]=invoice.charge`);
  const l=s.line_items?.data?.[0], sub=s.subscription, inv=s.invoice;
  if(s.id!==o.session||s.livemode!==live||s.client_reference_id!==o.id||!matches(s.metadata,o)||!matches(sub?.metadata,o)||s.status!=='complete'||s.payment_status!=='paid'||s.mode!=='subscription'||s.amount_total!==o.amount||s.amount_subtotal!==o.amount||s.currency!==o.currency||s.total_details?.amount_discount!==0||s.line_items.data.length!==1||l.quantity!==1||l.price.id!==o.price||l.price.product!==o.product||l.price.recurring.interval!==o.interval||sub.customer!==s.customer||sub.items.data.length!==1||sub.items.data[0].price.id!==o.price||!inv?.paid||inv.subscription!==sub.id||inv.amount_paid!==o.amount||!inv.charge?.paid||inv.charge.metadata?.shipsite_project_id&&inv.charge.metadata.shipsite_project_id!==project)return;
  if(!s.customer||!sub.id||o.subscription&&o.subscription!==sub.id||o.customer&&o.customer!==s.customer||inv.currency!==o.currency||inv.charge.currency!==o.currency||inv.charge.amount!==o.amount||inv.charge.customer!==s.customer||inv.metadata?.shipsite_project_id&&inv.metadata.shipsite_project_id!==project)return;
  const receipt=`${project}:${mode}:${s.id}`;
  const ops=[];
  let refunded=o.state==='refunded'||inv.charge.amount_refunded>0;
  if(notification?.type.startsWith('refund.')||notification?.type==='charge.refunded'){
   const obj=notification.data.object;
   const charge=await stripe('charges/'+idOf(obj.charge||obj));
   if(!charge.invoice||charge.customer!==s.customer||charge.metadata?.shipsite_project_id&&charge.metadata.shipsite_project_id!==project)return;
   const invoice=await stripe('invoices/'+idOf(charge.invoice));
   if(invoice.subscription!==sub.id||invoice.currency!==o.currency)return;
   const refunds=await stripe(`refunds?charge=${charge.id}&limit=100`);
   for(const r of refunds.data)if(r.status==='succeeded'&&r.charge===charge.id&&(!r.metadata.shipsite_project_id||r.metadata.shipsite_project_id===project)){
    ops.push(await event(o,'refund',r.amount,r.id));if(sub.latest_invoice===invoice.id)refunded=true;
   }
  }
  if(refunded||sub.status!=='active'){
   ops.push(sql('UPDATE billing_orders SET state=? WHERE id=?',refunded?'refunded':'inactive',o.id),sql("DELETE FROM subscriptions WHERE user_sub=? AND (billing_order_id=? OR (billing_order_id IS NULL AND EXISTS(SELECT 1 FROM billing_orders WHERE id=? AND subscription=?) AND NOT EXISTS(SELECT 1 FROM billing_orders WHERE owner=? AND state='active')))",o.owner,o.id,o.id,sub.id,o.owner));
  }else{
   if(sub.current_period_end*1000<=Date.now())return;
   if(o.owner.startsWith('guest:') && s.customer_details?.email){
    ops.push(sql('INSERT OR IGNORE INTO billing_guest_identity VALUES(?,?)',o.id,await hash(s.customer_details.email.trim().toLowerCase())));
   }
   ops.push(sql('INSERT OR IGNORE INTO billing_receipts VALUES(?,?,?)',receipt,o.id,Date.now()),sql("UPDATE billing_orders SET state='active',customer=?,subscription=? WHERE id=? AND state!='refunded'",s.customer,sub.id,o.id),sql(`INSERT INTO subscriptions(user_sub,plan,started,expires,billing_order_id) SELECT owner,tier,?,?,id FROM billing_orders WHERE id=? AND state='active' ON CONFLICT(user_sub) DO UPDATE SET plan=excluded.plan,started=excluded.started,expires=excluded.expires,billing_order_id=excluded.billing_order_id`,iso(sub.start_date),iso(sub.current_period_end),o.id),await event(o,'checkout_completed',o.amount),await event(o,'purchase',o.amount));
  }
  if(notification)ops.push(sql('INSERT OR IGNORE INTO billing_receipts VALUES(?,?,?)',notification.id,o.id,Date.now()));
  await env.DB.batch(ops);
 }
 try{
 if(p==='pay/webhook'){
  if(!live||req.method!=='POST')return fail('invalid_webhook');
  const raw=await req.text();
  if(!env.STRIPE_WEBHOOK_SECRET||!await signed(req,raw,env.STRIPE_WEBHOOK_SECRET))return fail('invalid_signature');
  const {id}=JSON.parse(raw);
  if(!/^evt_[a-zA-Z0-9]+$/.test(id))return fail('invalid_event');
  if(await sql('SELECT id FROM billing_receipts WHERE id=?',id).first())return json({received:true});
  // Only process authoritative event data retrieved directly from the account.
  const e=await stripe('events/'+id), obj=e.data.object;
  if(e.livemode!==live||e.id!==id||obj.metadata?.shipsite_project_id&&obj.metadata.shipsite_project_id!==project)return json({received:true});
  let order=obj.metadata?.order_id, subscription=idOf(obj.subscription)||obj.parent?.subscription_details?.subscription;
  if(e.type.startsWith('refund.')||e.type==='charge.refunded'){
   const charge=await stripe('charges/'+idOf(obj.charge||obj));
   if(charge.invoice){const invoice=await stripe('invoices/'+charge.invoice);subscription=invoice.subscription;order=invoice.subscription_details?.metadata?.order_id;}
  }
  const o=await sql('SELECT * FROM billing_orders WHERE id=? OR subscription=?',order||'',subscription||'').first();
  if(o&&(!subscription||!o.subscription||subscription===o.subscription)&&(!e.type.startsWith('checkout.')||obj.id===o.session))await settle(o,e);
  return json({received:true});
 }
 if(refresh||p==='pay/return'){
  if(owner){
   const o=refresh?await sql("SELECT * FROM billing_orders WHERE owner=? AND project=? AND mode=? AND session IS NOT NULL AND ((state='pending' AND created>? AND checked<?) OR (state='active' AND checked<?)) ORDER BY checked ASC LIMIT 1",owner,project,mode,Date.now()-172800000,Date.now()-15000,Date.now()-300000).first():await sql('SELECT * FROM billing_orders WHERE id=? AND owner=?',url.searchParams.get('order')||'',owner).first();
   if(o?.session){await sql('UPDATE billing_orders SET checked=? WHERE id=?',Date.now(),o.id).run();await settle(o);}
  }
  return refresh?null:go('/');
 }
 const tier=url.searchParams.get('plan');
 if(p==='pay/checkout'){
  if(!Object.hasOwn(items,tier))return fail('invalid_plan');
  const selected=items[tier];
  if(!selected.price||!selected.product)return fail('missing_price',503);
  for(const param of ['interval','period'])if(url.searchParams.getAll(param).some(value=>value!==selected.interval))return fail('wrong_interval');
 }
 const guestToken=owner?null:crypto.randomUUID();
 if(guestToken)owner='guest:'+await hash(guestToken);
 const prior=await sql("SELECT * FROM billing_orders WHERE owner=? AND project=? AND mode=? AND state='active' ORDER BY created DESC LIMIT 1",owner,project,mode).first();
 if(prior?.customer){const portal=await stripe('billing_portal/sessions',{customer:prior.customer,return_url:origin+'/pricing/'});return go(portal.url);}
 if(p==='pay/portal'){
  if(guestToken || owner.startsWith('guest:'))return go('/api/auth/google/start?return=portal');
  return go('/pricing/#subscription-help');
 }
 if(p!=='pay/checkout')return go('/pricing/');
 const id=crypto.randomUUID(),item=items[tier];
 const meta={shipsite_project_id:project,shipsite_tier_id:tier,order_id:id};
 const data={mode:'subscription',client_reference_id:id,'line_items[0][price]':item.price,'line_items[0][quantity]':'1',success_url:`${origin}/api/pay/return?order=${id}`,cancel_url:origin+'/pricing/?retry='+tier};
 for(const [k,v] of Object.entries(meta)){data[`metadata[${k}]`]=v;data[`subscription_data[metadata][${k}]`]=v;}
 await sql('INSERT INTO billing_orders(id,owner,project,mode,tier,amount,currency,interval,price,product,created,attribution) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',id,owner,project,mode,tier,item.amount,'usd',item.interval,item.price,item.product,Date.now(),'{}').run();
 const s=await stripe('checkout/sessions',data);
 if(!s.url||s.livemode!==live||s.amount_total!==item.amount||s.currency!=='usd')throw Error('Invalid session');
 await env.DB.batch([sql('UPDATE billing_orders SET session=? WHERE id=?',s.id,id),await event({id,tier,session:s.id,attribution:'{}'},'checkout_started',item.amount)]);
 if(!guestToken)return go(s.url);
 return new Response(null,{status:303,headers:{Location:s.url,'Cache-Control':'no-store','Set-Cookie':`__Host-bf_guest=${guestToken}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`}});
 }catch{return refresh?null:fail('payment_unavailable',503);}
}
