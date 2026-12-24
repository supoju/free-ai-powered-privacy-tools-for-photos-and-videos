import {api} from '../backend/api.mjs';
import {database} from './test-db.mjs';
import catalog from '../backend/catalog.mjs';
import assert from 'node:assert/strict';
for(const tier of ['pro','pro-year','studio','studio-year']){
 const {DB,sql}=database(), env={DB,SHIPSITE_PROJECT_ID:'fixture',PAYMENT_TEST_SECRET_KEY:'sk_test_fixture'};
 const {amount,interval,price:id,product}=catalog.test[tier],price={id,product,recurring:{interval}},customer='cus_fixture',currency='usd';
 let s;
 global.fetch=async(url,opts)=>{
 if(opts.body){const order=opts.body.get('client_reference_id'),metadata={shipsite_project_id:'fixture',shipsite_tier_id:tier,order_id:order},now=Math.floor(Date.now()/1000);
 s={id:'cs_fixture',url:'https://checkout.stripe.com/',client_reference_id:order,metadata,livemode:false,status:'complete',payment_status:'unpaid',mode:'subscription',amount_total:amount,amount_subtotal:amount,currency,total_details:{amount_discount:0},line_items:{data:[{quantity:1,price}]},customer,customer_details:{email:'example@example.org'},subscription:{customer,id:'sub_fixture',metadata,items:{data:[{price}]},status:'active',start_date:now,current_period_start:now,current_period_end:now+2592000},invoice:{paid:true,amount_paid:amount,subscription:'sub_fixture',currency,charge:{id:'ch_fixture',paid:true,amount,currency,customer}}};}
 return Response.json(s)};
 const call=(path,cookie='',body)=>api(new Request('https://example.org/api/'+path,{headers:{cookie,origin:'https://example.org','Content-Type':'application/json'},method:body?'POST':'GET',body:JSON.stringify(body)}),env);
 const r=await call('pay/checkout?plan='+tier), cookie=r.headers.get('set-cookie').split(';')[0],path='pay/return?order='+s.client_reference_id;
 const count=()=>sql('SELECT COUNT(*) n FROM subscriptions').first().n;
 await call(path,cookie);assert.equal(count(),0);s.payment_status='paid';await call(path);assert.equal(count(),0);
 s.total_details.amount_discount=1;await call(path,cookie);assert.equal(count(),0);s.total_details.amount_discount=0;
 await call(path,cookie);await call(path,cookie);assert.equal(count(),1);assert.equal(sql("SELECT COUNT(*) n FROM shipsite_events WHERE name='purchase'").first().n,1);
 // Exercise the same endpoint as Restore, including after a browser loses its cookie.
 const plan=async session=>(await call('pay/plan',session)).json();
 const guest=await plan('');
 assert.deepEqual(Object.keys(guest).sort(),['limits','plan','plans','tier']);
 assert.equal(guest.tier,'free');
 assert.deepEqual(guest.limits,guest.plans.free.limits);
 const purchased=await plan(cookie);
 assert.equal(purchased.active,true);
 assert.equal(purchased.tier,tier);
 assert.deepEqual(purchased.limits,guest.plans[purchased.tier].limits);
 const batch=async(p,data)=>(await call("batch/"+p,cookie,data)).json();
 const request={request_id:crypto.randomUUID(),count:3};
 const auth=await batch("authorize",request);
 assert.equal((await batch("authorize",request)).batch_id,auth.batch_id);
 assert.equal((await batch("entitlement")).reserved,3);
 const done={batch_id:auth.batch_id,successful:2};await batch("complete",done);await batch("complete",done);
 const totals=await batch("entitlement");console.log(tier,auth,totals);assert.equal(totals.used,2);assert.equal(totals.reserved,0);
 assert.equal((await call('batch/complete',cookie,{...done,successful:1})).status,409);
 const held=await batch('authorize',{request_id:crypto.randomUUID(),count:2});
 sql('UPDATE batches SET expires=0 WHERE id=?',held.batch_id).run();
 assert.equal((await call('batch/complete',cookie,{batch_id:held.batch_id,successful:1})).status,409);
 assert.equal((await batch('entitlement')).reserved,0);
 assert.equal((await batch('entitlement')).used,2);
 const stale=await batch('authorize',{request_id:crypto.randomUUID(),count:1});
 sql("UPDATE batches SET period='old' WHERE id=?",stale.batch_id).run();
 assert.equal((await call('batch/complete',cookie,{batch_id:stale.batch_id,successful:1})).status,409);
 for(const match of [false,true]){
  const token=crypto.randomUUID();
  const digest=(await import('node:crypto')).createHash('sha256').update(token).digest('hex');
  sql('INSERT INTO shipsite_sessions VALUES(?,?,?,?,?)',token,digest,token,match?s.customer_details.email:'other@example.org',new Date(Date.now()+3600000).toISOString()).run();
  const lookup=await plan('shipsite_session='+token);
  assert.equal(lookup.active,match);
  assert.equal(lookup.tier,match?purchased.tier:'free');
  const restored=await (await call('batch/entitlement','shipsite_session='+token)).json();
  console.log('restore',match,restored.active,restored.used);
  assert.equal(restored.active,match);
  if(match)assert.equal(restored.used,2);
 }
 const cutoff=new Date(Date.now()+60000).toISOString();
 sql('UPDATE subscriptions SET expires=?',cutoff).run();
 assert.equal((await batch('authorize',{request_id:crypto.randomUUID(),count:1})).expires_at,cutoff);
 s.subscription.status='canceled'  ;await call(path,cookie);assert.equal(count(),0);
}
