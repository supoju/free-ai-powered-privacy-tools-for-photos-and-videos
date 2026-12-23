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
 const batch=async(p,data)=>(await call("batch/"+p,cookie,data)).json();
 const auth=await batch("authorize",{request_id:crypto.randomUUID(),count:3});
 const done={batch_id:auth.batch_id,successful:2};await batch("complete",done);await batch("complete",done);
 const totals=await batch("entitlement");console.log(tier,auth,totals);assert.equal(totals.used,2);assert.equal(totals.reserved,0);
 s.subscription.status='canceled';await call(path,cookie);assert.equal(count(),0);
}
