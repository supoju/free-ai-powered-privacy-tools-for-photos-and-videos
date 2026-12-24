import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync('lib/'+p+'.json','utf8'));
const queue=read('release-queue'),site=read('site-config');
const day=t=>Math.floor((Date.parse(t)+28800000)/86400000);
const last={};
// A registered editor is not permission to publish its standalone page.
const path='/batch-face-blur/';
const decisions=queue.filter(e=>e.path===path);
assert.equal(decisions.length,1,'Batch needs a unique release decision');
const [batch]=decisions;
const production=process.env.NEXT_PUBLIC_BUILD_ENV==='production';
const published=batch.state==='released';
const expected=!production||published;
assert.equal(fs.existsSync(`dist${path}index.html`),expected,path);
assert(!fs.existsSync('dist/batch-face-blur.html'),'Duplicate flat Batch export');
if(expected){
 const html=fs.readFileSync(`dist${path}index.html`,'utf8');
 assert(/<input\b(?=[^>]*\bmultiple\b)(?=[^>]*data-tool-input="photos")[^>]*>/.test(html),'Missing multi-photo picker');
}
if(production){
 const origin=new URL(process.env.NEXT_PUBLIC_SITE_URL);
 const matches=url=>url.pathname.replace(/\/(index\.html)?$/,'')===path.slice(0,-1);
 const xml=fs.readFileSync('dist/sitemap.xml','utf8');
 const urls=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1])).filter(matches);
 assert.deepEqual(urls.map(u=>u.href),published?[new URL(path,origin).href]:[]);
 let inbound=0;
 for(const file of fs.readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('.html'))){
  const html=fs.readFileSync(`dist/${file}`,'utf8');
  for(const [,href] of html.matchAll(/\shref=["']([^"']+)["']/gi)){
   const url=new URL(href,new URL(file,origin));
   if(!matches(url))continue;
   assert(published&&url.origin===origin.origin&&url.pathname===path,`${file}: unexpected ${href}`);
   if(file==='index.html')inbound++;
  }
 }
 if(published)assert(inbound,'Missing home link to Batch');
}
console.log(JSON.stringify({path,production,expected,state:batch.state,candidate:batch.candidate,checkedAt:new Date()}));
for(const entry of queue.filter(x=>x.state==='released').sort((a,b)=>Date.parse(a.releasedAt)-Date.parse(b.releasedAt))){
 const {path,candidate,acceptedCommit,approvedCommit,releasedAt}=entry;
 assert(/^[a-f0-9]{40}$/.test(acceptedCommit)&&acceptedCommit===approvedCommit,path);
 assert(candidate.endsWith('+08:00')&&Date.parse(candidate)<=Date.parse(releasedAt)&&Date.parse(releasedAt)<=Date.now(),path);
 const kind=path.startsWith('/guides/')?'guide':'tool',gap=day(releasedAt)-last[kind];
 if(last[kind])assert(kind==='guide'?gap===2||gap===3:gap>=1,path);
 last[kind]=day(releasedAt);
 assert(site.routes.some(r=>r.path===path&&r.index!==false&&Date.parse(r.lastModified)<=Date.now()),path);
 assert(site.nav.some(r=>r.href===path)||site.footerGroups.some(g=>g.links.some(r=>r.href===path)),path);
}
if(process.env.NEXT_PUBLIC_BUILD_ENV==='production'){
 const xml=fs.readFileSync('dist/sitemap.xml','utf8');
 const pages=site.routes.filter(r=>!queue.some(e=>e.path===r.path&&e.state!=='released'));
 for(const entry of queue.filter(e=>e.state!=='released'))assert(!fs.existsSync(`dist${entry.path}index.html`)&&!xml.includes(entry.path),entry.path);
 for(const r of pages){
 const html=fs.readFileSync(`dist${r.path}index.html`,'utf8');
 const url=new URL(r.path,process.env.NEXT_PUBLIC_SITE_URL).href;
 assert.equal(xml.includes(`<loc>${url}</loc>`),r.index!==false,r.path);
 if(r.index!==false)assert(html.includes(`rel="canonical" href="${url}"`),r.path);
 for(const draft of queue.filter(e=>e.state!=='released'))assert(!html.includes(`href="${draft.path}"`),r.path);
 }
 console.log(JSON.stringify({stage:'production export, not deployment',checkedAt:new Date(),pages:pages.map(r=>[r.path,r.lastModified])}));
}
if(production){
 const {createServer}=await import('node:http');
 const server=createServer((req,res)=>{
  const file=`dist${req.url}index.html`;
  if(!/^\/(?:[a-z0-9-]+\/)*$/.test(req.url)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type','text/html');fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
 const xml=fs.readFileSync('dist/sitemap.xml','utf8');
 for(const {path,state,approvedCommit} of queue){
  const response=await fetch(`http://127.0.0.1:${server.address().port}${path}`);
  assert.equal(response.status,state==='released'?200:404,path);
  if(state==='released'){
   const body=await response.text();
   assert(/<h1\b/.test(body),path);
   assert(path.startsWith('/guides/')?/<h2\b/.test(body):/<input\b[^>]*type="file"/.test(body),path);
   const record=xml.split('<url>').find(x=>x.includes(`<loc>${new URL(path,process.env.NEXT_PUBLIC_SITE_URL).href}</loc>`));
   assert.equal(Date.parse(record?.match(/<lastmod>([^<]+)/)?.[1]),Date.parse(site.routes.find(r=>r.path===path).lastModified),path);
  }
  console.log(JSON.stringify({stage:'local export HTTP',path,state,status:response.status,approvedCommit,checkedAt:new Date()}));
 }
 }finally{server.close()}
}
