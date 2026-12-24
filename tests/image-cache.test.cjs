const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');
const storage=new Map(),handlers={},origin='https://example.test',scope=origin+'/exam/';
const urlOf=r=>typeof r==='string'?r:r.url;
const caches={async open(name){if(!storage.has(name))storage.set(name,new Map());const m=storage.get(name);return {
 async match(r){return m.get(urlOf(r))?.clone()},
 async put(r,res){m.set(urlOf(r),res.clone())},
 async keys(){return [...m.keys()].map(x=>new Request(x))}
}},async keys(){return [...storage.keys()]},async delete(name){return storage.delete(name)},async match(r){for(const m of storage.values()){const hit=m.get(urlOf(r));if(hit)return hit.clone()}}};
let hits=0,offline=false,hold=null;
const self={registration:{scope},location:{origin},clients:{async claim(){}},addEventListener(type,fn){handlers[type]=fn}};
const context=vm.createContext({self,caches,URL,Request,Response,Date,fetch:async()=>{hits++;if(offline)throw Error('offline');if(hold)await hold;return new Response('new image',{status:200})}});
vm.runInContext(source,context);
const dispatch=(path)=>{let response,done;handlers.fetch({request:new Request(scope+path),respondWith(p){response=p},waitUntil(p){done=p}});return {response,done}};
(async()=>{
 const old=await caches.open('gongkao-pwa-v128-shell');await old.put(new Request(scope+'assets/figure/a.png'),new Response('old image'));
 let activate;handlers.activate({waitUntil(p){activate=p}});await activate;
 assert.ok(!storage.has('gongkao-pwa-v128-shell'));assert.ok(storage.has('gongkao-pwa-images-v1'));
 let release;hold=new Promise(r=>{release=r});
 let r=dispatch('assets/figure/a.png');
 assert.equal(await (await r.response).text(),'old image','Cached image returns even while network is blocked');
 release();await r.done;hold=null;
 assert.equal(hits,1);
 r=dispatch('assets/figure/a.png');assert.equal(await (await r.response).text(),'new image');await r.done;assert.equal(hits,1,'Fresh hit avoids network');
 const a=dispatch('assets/figure/b.png'),b=dispatch('assets/figure/b.png');
 assert.equal(await (await a.response).text(),'new image');assert.equal(await (await b.response).text(),'new image');await Promise.all([a.done,b.done]);assert.equal(hits,2,'Concurrent cold requests deduplicated');
 offline=true;r=dispatch('assets/figure/b.png');assert.equal(await (await r.response).text(),'new image');await r.done;assert.equal(hits,2);
 offline=false;r=dispatch('data/figure/figure-knowledge.json');assert.equal(await (await r.response).text(),'new image');assert.equal(hits,3,'JSON remains network-first');
 console.log('Image cache: migration, immediate cached response, revalidation, deduplication and offline reuse OK');
})().catch(e=>{console.error(e);process.exitCode=1});
