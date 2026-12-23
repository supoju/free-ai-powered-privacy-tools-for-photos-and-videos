import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
export function database(){
 const db=new DatabaseSync(':memory:');
 for(const name of fs.readdirSync('migrations').filter(x=>x.endsWith('.sql')).sort()) db.exec(fs.readFileSync('migrations/'+name,'utf8'));
 const sql=(text,...args)=>({first:()=>db.prepare(text).get(...args),run:()=>/RETURNING/i.test(text)?{results:db.prepare(text).all(...args)}:{results:[],meta:db.prepare(text).run(...args)}});
 const DB={prepare:text=>({bind:(...args)=>sql(text,...args)}),batch:ops=>{db.exec('BEGIN');try{const results=ops.map(o=>o.run());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}};
 return {db,DB,sql};
}
