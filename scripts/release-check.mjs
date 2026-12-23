import fs from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>JSON.parse(fs.readFileSync('lib/'+p+'.json','utf8'));
const queue=read('release-queue'),site=read('site-config');
const day=t=>Math.floor((Date.parse(t)+28800000)/86400000);
const last={};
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
