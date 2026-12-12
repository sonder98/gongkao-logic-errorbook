const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
const {resolve}=require('../src/knowledge/knowledge-comments.js');
assert.deepEqual(resolve('新增段落原来的文字后续内容',{exact:'原来的文字',prefix:'',suffix:'后续内容'}),{start:4,end:9,score:4});
assert.equal(resolve('重复重复',{exact:'重复',prefix:'',suffix:''}),null);
assert.equal(resolve('已删除',{exact:'原来的文字',prefix:'',suffix:''}),null);

const accounts={a:{id:'00000000-0000-4000-8000-000000000041',email:'comments-a@example.test'},b:{id:'00000000-0000-4000-8000-000000000042',email:'comments-b@example.test'}};
const cloudRows=new Map();
async function signedPage(browser,account){
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await context.exposeFunction('__commentRequest',cmd=>{
  if(cmd.table!=='knowledge_comments')return {data:[],error:null};
  if(cmd.mode==='list'){
   const rows=[...cloudRows.values()].filter(r=>Object.entries(cmd.filters).every(([k,v])=>r[k]===v)).sort((a,b)=>a.id.localeCompare(b.id));
   return {data:rows.slice(cmd.start,cmd.end+1),error:null};
  }
  const key=account.id+':'+(cmd.filters.id||cmd.payload.id);
  const old=cloudRows.get(key),now=new Date().toISOString();
  if(cmd.mode==='insert'){
   assert.equal(cmd.payload.user_id,account.id);if(old)return {data:null,error:{code:'23505'}};
   const row={...cmd.payload,version:1,created_at:now,updated_at:now};cloudRows.set(key,row);return {data:[row],error:null};
  }
  if(!old||old.version!==cmd.filters.version||cmd.filters.user_id!==account.id)return {data:[],error:null};
  const row={...old,...cmd.payload,version:old.version+1,updated_at:now};cloudRows.set(key,row);return {data:[row],error:null};
 });
 await context.addInitScript(account=>{
  window.__fakeSupabase={createClient:()=>({
   auth:{getSession:async()=>({data:{session:{user:account}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
   from:table=>{
    let mode='list',payload=null,filters={},start=0,end=499;
    const request=()=>window.__commentRequest({table,mode,payload,filters,start,end});
    const q={select(){return q},eq(k,v){filters[k]=v;return q},order(){return q},range(a,b){start=a;end=b;return q},insert(v){mode='insert';payload=v;return q},update(v){mode='update';payload=v;return q},maybeSingle(){return Promise.resolve({data:null,error:null})},then(resolve,reject){return request().then(resolve,reject)}};
    return q;
   },rpc:()=>Promise.resolve({data:[],error:null})
  })};
 },account);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/**',r=>r.fulfill({contentType:'application/javascript',body:'window.supabase=window.__fakeSupabase;'}));
 await page.goto(target,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
 await page.evaluate(()=>{activateModule('data');openKnowledge('data-topic-course-07-fraction-mix')});
 await page.locator('.kc-comment-tab').waitFor({state:'visible'});
 return {context,page,panel:page.locator('#knowledgeCommentsPanel'),errors};
}
async function syncRegression(browser){
 const a=await signedPage(browser,accounts.a),b=await signedPage(browser,accounts.a),other=await signedPage(browser,accounts.b);
 try{
  await a.page.locator('#knowledgeCard .kb-heading').scrollIntoViewIfNeeded();
  await a.page.locator('#knowledgeCard .kb-heading').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);getSelection().removeAllRanges();getSelection().addRange(r)});
  await a.page.locator('.kc-add').click();
  await a.panel.locator('textarea').fill('云端评论 v1');
  await a.panel.getByRole('button',{name:'发布',exact:true}).click();
  await a.page.waitForFunction(()=>document.querySelector('.kc-status')?.textContent==='已同步');
  assert.equal(cloudRows.size,1);
  await b.page.evaluate(()=>knowledgeComments.sync());await b.page.locator('.kc-comment-tab').click();
  await b.panel.locator('.kc-card').filter({hasText:'云端评论 v1'}).waitFor({state:'visible'});
  await other.page.locator('.kc-comment-tab').click();await other.page.evaluate(()=>knowledgeComments.sync());
  assert.equal(await other.panel.locator('.kc-card').count(),0,'Another account does not receive these comments');
  await b.context.setOffline(true);
  await b.panel.getByRole('button',{name:'编辑',exact:true}).click();
  await b.panel.locator('textarea').fill('离线编辑 v2');
  await b.panel.getByRole('button',{name:'发布',exact:true}).click();
  await a.panel.getByRole('button',{name:'编辑',exact:true}).click();
  await a.panel.locator('textarea').fill('另一设备编辑 v2');
  await a.panel.getByRole('button',{name:'发布',exact:true}).click();
  await a.page.waitForFunction(()=>document.querySelector('.kc-status')?.textContent==='已同步');
  assert.equal([...cloudRows.values()][0].markdown,'另一设备编辑 v2');
  await b.context.setOffline(false);await b.page.evaluate(()=>knowledgeComments.sync());
  await b.panel.locator('.kc-conflict').waitFor({state:'visible'});
  assert.ok((await b.panel.locator('.kc-card').innerText()).includes('离线编辑 v2'));
  assert.ok((await b.panel.locator('.kc-conflict').innerText()).includes('另一设备编辑 v2'));
  await b.panel.getByRole('button',{name:'保留本机',exact:true}).click();
  await b.page.waitForFunction(()=>document.querySelector('.kc-status')?.textContent==='已同步');
  assert.equal([...cloudRows.values()][0].markdown,'离线编辑 v2');
  await b.context.setOffline(true);
  await b.panel.getByRole('button',{name:'删除',exact:true}).click();
  await b.panel.getByRole('button',{name:'确认删除',exact:true}).click();
  await b.page.evaluate(()=>openKnowledge(knowledgeTopics.find(t=>t.id!==selectedTopic).id));
  await b.context.setOffline(false);await b.page.evaluate(()=>knowledgeComments.sync());
  await b.page.waitForFunction(()=>Object.keys(localStorage).filter(k=>k.startsWith('exam_knowledge_comments_v1:')).flatMap(k=>JSON.parse(localStorage.getItem(k))).some(r=>r.deleted&&!r.dirty));
  assert.equal([...cloudRows.values()][0].deleted,true,'An offline deletion syncs after leaving its lesson');
  await a.page.evaluate(()=>knowledgeComments.sync());
  await a.page.waitForFunction(()=>document.querySelectorAll('#knowledgeCommentsPanel .kc-card').length===0);
  assert.deepEqual([...a.errors,...b.errors,...other.errors],[]);
  console.log('Knowledge comments: mocked two-device sync, conflict preservation, account isolation and offline outbox OK');
 }finally{await Promise.all([a.context.close(),b.context.close(),other.context.close()])}
}

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
  await page.evaluate(()=>{activateModule('data');openKnowledge('data-topic-course-07-fraction-mix')});
  await page.locator('#knowledgeCard .kb-heading').waitFor({state:'visible'});
  const selectHeading=async()=>{
   await page.locator('#knowledgeCard .kb-heading').scrollIntoViewIfNeeded();
   return page.locator('#knowledgeCard .kb-heading').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const s=getSelection();s.removeAllRanges();s.addRange(r);return e.textContent});
  };
  // Reproduce the already-loaded KaTeX path deterministically, even if CDN is unavailable.
  await page.evaluate(()=>{
   const real=window.katex;
   window.katex={render(tex,node,options){
    if(!node.isConnected)throw Error('Math render before attachment');
    if(real?.render)real.render(tex,node,options);
    else {const span=document.createElement('span');span.className='katex';span.textContent=tex;node.replaceChildren(span)}
   }};
  });
  const quote=await selectHeading();
  await page.locator('.kc-add').waitFor({state:'visible'});
  await page.locator('.kc-add').click();
  const panel=page.locator('#knowledgeCommentsPanel');
  await panel.waitFor({state:'visible'});
  assert.equal(await panel.locator('.kc-editor .kc-quote').innerText(),quote);
  const tick=String.fromCharCode(96);
  const markdown='**'+tick+'⑥ → ③ → ②'+tick+'**\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n'+String.raw`增长率 $r$，用 $\frac{1}{n}$ 求增长量。**真值**：$\Delta_{\text{真}} = \frac{800}{1+15\%}\times 15\%const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
const {resolve}=require('../src/knowledge/knowledge-comments.js');
assert.deepEqual(resolve('新增段落原来的文字后续内容',{exact:'原来的文字',prefix:'',suffix:'后续内容'}),{start:4,end:9,score:4});
assert.equal(resolve('重复重复',{exact:'重复',prefix:'',suffix:''}),null);
assert.equal(resolve('已删除',{exact:'原来的文字',prefix:'',suffix:''}),null);

const accounts={a:{id:'00000000-0000-4000-8000-000000000041',email:'comments-a@example.test'},b:{id:'00000000-0000-4000-8000-000000000042',email:'comments-b@example.test'}};
const cloudRows=new Map();
async function signedPage(browser,account){
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await context.exposeFunction('__commentRequest',cmd=>{
  if(cmd.table!=='knowledge_comments')return {data:[],error:null};
  if(cmd.mode==='list'){
   const rows=[...cloudRows.values()].filter(r=>Object.entries(cmd.filters).every(([k,v])=>r[k]===v)).sort((a,b)=>a.id.localeCompare(b.id));
   return {data:rows.slice(cmd.start,cmd.end+1),error:null};
  }
  const key=account.id+':'+(cmd.filters.id||cmd.payload.id);
  const old=cloudRows.get(key),now=new Date().toISOString();
  if(cmd.mode==='insert'){
   assert.equal(cmd.payload.user_id,account.id);if(old)return {data:null,error:{code:'23505'}};
   const row={...cmd.payload,version:1,created_at:now,updated_at:now};cloudRows.set(key,row);return {data:[row],error:null};
  }
  if(!old||old.version!==cmd.filters.version||cmd.filters.user_id!==account.id)return {data:[],error:null};
  const row={...old,...cmd.payload,version:old.version+1,updated_at:now};cloudRows.set(key,row);return {data:[row],error:null};
 });
 await context.addInitScript(account=>{
  window.__fakeSupabase={createClient:()=>({
   auth:{getSession:async()=>({data:{session:{user:account}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
   from:table=>{
    let mode='list',payload=null,filters={},start=0,end=499;
    const request=()=>window.__commentRequest({table,mode,payload,filters,start,end});
    const q={select(){return q},eq(k,v){filters[k]=v;return q},order(){return q},range(a,b){start=a;end=b;return q},insert(v){mode='insert';payload=v;return q},update(v){mode='update';payload=v;return q},maybeSingle(){return Promise.resolve({data:null,error:null})},then(resolve,reject){return request().then(resolve,reject)}};
    return q;
   },rpc:()=>Promise.resolve({data:[],error:null})
  })};
 },account);
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/**',r=>r.fulfill({contentType:'application/javascript',body:'window.supabase=window.__fakeSupabase;'}));
 await page.goto(target,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
 await page.evaluate(()=>{activateModule('data');openKnowledge('data-topic-course-07-fraction-mix')});
 await page.locator('.kc-comment-tab').waitFor({state:'visible'});
 return {context,page,panel:page.locator('#knowledgeCommentsPanel'),errors};
}
async function syncRegression(browser){
 const a=await signedPage(browser,accounts.a),b=await signedPage(browser,accounts.a),other=await signedPage(browser,accounts.b);
 try{
  await a.page.locator('#knowledgeCard .kb-heading').scrollIntoViewIfNeeded();
  await a.page.locator('#knowledgeCard .kb-heading').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);getSelection().removeAllRanges();getSelection().addRange(r)});
  await a.page.locator('.kc-add').click();
  await a.panel.locator('textarea').fill('云端评论 v1');
  await a.panel.getByRole('button',{name:'发布',exact:true}).click();
  await a.page.waitForFunction(()=>document.querySelector('.kc-status')?.textContent==='已同步');
  assert.equal(cloudRows.size,1);
  await b.page.evaluate(()=>knowledgeComments.sync());await b.page.locator('.kc-comment-tab').click();
  await b.panel.locator('.kc-card').filter({hasText:'云端评论 v1'}).waitFor({state:'visible'});
  await other.page.locator('.kc-comment-tab').click();await other.page.evaluate(()=>knowledgeComments.sync());
  assert.equal(await other.panel.locator('.kc-card').count(),0,'Another account does not receive these comments');
  await b.context.setOffline(true);
  await b.panel.getByRole('button',{name:'编辑',exact:true}).click();
  await b.panel.locator('textarea').fill('离线编辑 v2');
  await b.panel.getByRole('button',{name:'发布',exact:true}).click();
  await a.panel.getByRole('button',{name:'编辑',exact:true}).click();
  await a.panel.locator('textarea').fill('另一设备编辑 v2');
  await a.panel.getByRole('button',{name:'发布',exact:true}).click();
  await a.page.waitForFunction(()=>document.querySelector('.kc-status')?.textContent==='已同步');
  assert.equal([...cloudRows.values()][0].markdown,'另一设备编辑 v2');
  await b.context.setOffline(false);await b.page.evaluate(()=>knowledgeComments.sync());
  await b.panel.locator('.kc-conflict').waitFor({state:'visible'});
  assert.ok((await b.panel.locator('.kc-card').innerText()).includes('离线编辑 v2'));
  assert.ok((await b.panel.locator('.kc-conflict').innerText()).includes('另一设备编辑 v2'));
  await b.panel.getByRole('button',{name:'保留本机',exact:true}).click();
  await b.page.waitForFunction(()=>document.querySelector('.kc-status')?.textContent==='已同步');
  assert.equal([...cloudRows.values()][0].markdown,'离线编辑 v2');
  await b.context.setOffline(true);
  await b.panel.getByRole('button',{name:'删除',exact:true}).click();
  await b.panel.getByRole('button',{name:'确认删除',exact:true}).click();
  await b.page.evaluate(()=>openKnowledge(knowledgeTopics.find(t=>t.id!==selectedTopic).id));
  await b.context.setOffline(false);await b.page.evaluate(()=>knowledgeComments.sync());
  await b.page.waitForFunction(()=>Object.keys(localStorage).filter(k=>k.startsWith('exam_knowledge_comments_v1:')).flatMap(k=>JSON.parse(localStorage.getItem(k))).some(r=>r.deleted&&!r.dirty));
  assert.equal([...cloudRows.values()][0].deleted,true,'An offline deletion syncs after leaving its lesson');
  await a.page.evaluate(()=>knowledgeComments.sync());
  await a.page.waitForFunction(()=>document.querySelectorAll('#knowledgeCommentsPanel .kc-card').length===0);
  assert.deepEqual([...a.errors,...b.errors,...other.errors],[]);
  console.log('Knowledge comments: mocked two-device sync, conflict preservation, account isolation and offline outbox OK');
 }finally{await Promise.all([a.context.close(),b.context.close(),other.context.close()])}
}

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
  await page.evaluate(()=>{activateModule('data');openKnowledge('data-topic-course-07-fraction-mix')});
  await page.locator('#knowledgeCard .kb-heading').waitFor({state:'visible'});
  const selectHeading=async()=>{
   await page.locator('#knowledgeCard .kb-heading').scrollIntoViewIfNeeded();
   return page.locator('#knowledgeCard .kb-heading').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const s=getSelection();s.removeAllRanges();s.addRange(r);return e.textContent});
  };
  // Reproduce the already-loaded KaTeX path deterministically, even if CDN is unavailable.
  await page.evaluate(()=>{
   const real=window.katex;
   window.katex={render(tex,node,options){
    if(!node.isConnected)throw Error('Math render before attachment');
    if(real?.render)real.render(tex,node,options);
    else {const span=document.createElement('span');span.className='katex';span.textContent=tex;node.replaceChildren(span)}
   }};
  });
  const quote=await selectHeading();
  await page.locator('.kc-add').waitFor({state:'visible'});
  await page.locator('.kc-add').click();
  const panel=page.locator('#knowledgeCommentsPanel');
  await panel.waitFor({state:'visible'});
  assert.equal(await panel.locator('.kc-editor .kc-quote').innerText(),quote);
  const tick=String.fromCharCode(96);
  +'\n\n$\n'+String.raw`\frac{1}{7}`+'\n$';
  await panel.locator('textarea').fill(markdown);
  await panel.getByRole('button',{name:'预览',exact:true}).click();
  assert.equal(await panel.locator('.kc-editor strong code').innerText(),'⑥ → ③ → ②');
  assert.equal(await panel.locator('.kc-editor [data-da-done="1"] .katex').count(),4,'Preview formulas render after attaching to DOM');
  await panel.getByRole('button',{name:'发布',exact:true}).click();
  await panel.locator('.kc-card').waitFor({state:'visible'});
  assert.equal(await panel.locator('.kc-card strong code').innerText(),'⑥ → ③ → ②');
  assert.equal(await panel.locator('.kc-card table').count(),1);
  assert.equal(await panel.locator('.kc-card [data-da-done="1"] .katex').count(),4,'Published formulas render after attaching to DOM');
  let lastWidth=0;
  for(const width of [1440,1920,2560]){
   await page.setViewportSize({width,height:900});await page.waitForTimeout(80);
   const geometry=await page.evaluate(()=>{const view=document.getElementById('knowledgeView'),panel=document.getElementById('knowledgeCommentsPanel');return {width:view.getBoundingClientRect().width,panel:panel.getBoundingClientRect().width,overflow:document.documentElement.scrollWidth-innerWidth,railOverflow:getComputedStyle(panel.parentElement).overflowY}});
   assert.ok(geometry.width>=width-20,'Wide reading uses the viewport '+JSON.stringify(geometry));
   assert.ok(geometry.panel>lastWidth&&geometry.panel>=360,'Comment column expands with the viewport '+JSON.stringify(geometry));
   assert.ok(geometry.overflow<=1,'No page overflow');assert.equal(geometry.railOverflow,'hidden');lastWidth=geometry.panel;
  }
  await page.setViewportSize({width:1440,height:900});
  await page.waitForFunction(()=>CSS.highlights.get('knowledge-comments-active')?.size===1);
  await panel.getByRole('button',{name:'编辑',exact:true}).click();
  assert.equal(await panel.locator('textarea').inputValue(),markdown);
  await panel.locator('textarea').fill(markdown+'\n\n复习时补充');
  await panel.getByRole('button',{name:'发布',exact:true}).click();
  assert.ok((await panel.locator('.kc-card').innerText()).includes('复习时补充'));
  await panel.locator('.kc-close').click();
  assert.equal(await panel.isVisible(),false);
  await page.setViewportSize({width:1920,height:900});
  assert.ok(await page.locator('#knowledgeView').evaluate(e=>e.getBoundingClientRect().width<=1510),'Closed comments restore original max width');
  await page.setViewportSize({width:1440,height:900});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
  await page.evaluate(()=>{activateModule('data');openKnowledge('data-topic-course-07-fraction-mix')});
  await page.locator('.kc-comment-tab').waitFor({state:'visible'});
  await page.locator('.kc-comment-tab').click();
  assert.equal(await panel.locator('.kc-card').count(),1);
  assert.ok((await panel.locator('.kc-card').innerText()).includes('复习时补充'));
  await panel.locator('.kc-locate').click();
  assert.equal(await panel.locator('.kc-card.is-active').count(),1);
  // Move to another actual topic; its comment scope must be independent.
  await page.evaluate(()=>openKnowledge(knowledgeTopics.find(t=>t.id!==selectedTopic).id));
  await page.locator('.kc-comment-tab').click();
  assert.equal(await panel.locator('.kc-card').count(),0);
  await page.evaluate(()=>openKnowledge('data-topic-course-07-fraction-mix'));
  await page.locator('.kc-comment-tab').click();
  assert.equal(await panel.locator('.kc-card').count(),1);
  for(const viewport of [{width:1024,height:768},{width:768,height:1024}]){
   await page.setViewportSize(viewport);await page.waitForTimeout(100);
   const bounds=await panel.boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=viewport.width+1&&bounds.y+bounds.height<=viewport.height+1,'Comment panel fits '+JSON.stringify(viewport));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No page overflow');
  }
  await page.locator('#openKnowledgeScratch').click();
  assert.equal(await panel.isVisible(),false,'Comment panel is hidden in scratch mode');
  // This context is desktop Chrome resized to tablet dimensions: desktop uses the floating launcher to finish.
  await page.locator('#openKnowledgeScratch').click();
  await panel.waitFor({state:'visible'});
  await page.setViewportSize({width:390,height:844});
  assert.equal(await panel.isVisible(),false);assert.equal(await page.locator('.kc-entry').isVisible(),false);
  await page.setViewportSize({width:1440,height:900});await panel.waitFor({state:'visible'});
  await panel.getByRole('button',{name:'删除',exact:true}).click();
  await panel.getByRole('button',{name:'确认删除',exact:true}).click();
  assert.equal(await panel.locator('.kc-card').count(),0);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Knowledge comments: selection, Markdown, reload, topic scope, responsive layout, scratch and delete OK');
  await syncRegression(browser);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
