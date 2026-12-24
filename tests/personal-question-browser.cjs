// Independent mocked personal bank, no production credentials or writes.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
const account={id:'00000000-0000-4000-8000-000000000011',email:'exam-personal@example.test'};
const other={id:'00000000-0000-4000-8000-000000000022',email:'other@example.test'};
const rows=new Map(),progress=new Map();
let fail=false;
async function setup(browser,{viewport={width:1280,height:900},userAgent,uid=account.id,touch=0}={}){
 const context=await browser.newContext({viewport,userAgent,serviceWorkers:'block'});
 await context.exposeFunction('__personalRequest',async cmd=>{
  if(cmd.table==='personal_questions'){
   if(fail)return {data:null,error:{message:'table unavailable'}};
   const key=cmd.filters.user_id+':'+cmd.filters.id;
   if(cmd.mode==='list')return {data:[...rows.values()].filter(r=>r.user_id===cmd.filters.user_id).slice(cmd.start||0,(cmd.end??199)+1),error:null};
   if(cmd.mode==='insert'){
    const row={...cmd.payload,version:1,created_at:new Date().toISOString(),updated_at:new Date().toISOString()};
    const k=row.user_id+':'+row.id;
    if(rows.has(k))return {data:null,error:{message:'duplicate id'}};
    rows.set(k,row);return {data:row,error:null}
   }
   if(cmd.mode==='update'){
    const prev=rows.get(key);if(!prev||prev.version!==cmd.filters.version)return {data:null,error:null};
    const row={...prev,...cmd.payload,version:prev.version+1,updated_at:new Date().toISOString()};rows.set(key,row);return {data:row,error:null}
   }
  }
  if(cmd.mode==='rpc'){
   const id=cmd.payload.p_question_id,prev=progress.get(id);
   const row={question_id:id,data:cmd.payload.p_data,version:(prev?.version||0)+1,updated_at:new Date().toISOString(),conflict:false};
   progress.set(id,row);return {data:[row],error:null}
  }
  if(cmd.mode==='read')return {data:progress.get(cmd.filters.question_id)||null,error:null};
  return {data:[...progress.values()],error:null}
 });
 await context.addInitScript(({uid,account,other,touch})=>{
  const user=uid===account.id?account:other;
  if(touch)Object.defineProperty(navigator,'maxTouchPoints',{get:()=>touch});
  window.__fakeSupabase={createClient:()=>({
   auth:{getSession:async()=>({data:{session:{user}},error:null}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
   from:table=>{
    let mode='list',payload=null,filters={},start=0,end=199;
    const request=()=>window.__personalRequest({table,mode,payload,filters,start,end});
    const q={select(){return q},eq(k,v){filters[k]=v;return q},order(){return q},range(s,e){start=s;end=e;return q},insert(v){mode='insert';payload=v;return q},update(v){mode='update';payload=v;return q},maybeSingle(){if(mode==='list')mode='read';return request()},then(resolve,reject){return request().then(resolve,reject)}};
    return q
   },
   rpc:(_name,payload)=>window.__personalRequest({table:'question_progress',mode:'rpc',payload,filters:{}})
  })};
 },{uid,account,other,touch});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/**',r=>r.fulfill({contentType:'application/javascript',body:'window.supabase=window.__fakeSupabase;'}));
 await page.goto(target,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
 await page.waitForFunction(id=>user&&user.id===id,uid,{timeout:15000});
 await page.waitForFunction(()=>ARGUMENT_QUESTIONS.length>0&&ARGUMENT_KNOWLEDGE&&
  FORMAL_QUESTIONS.length>0&&FORMAL_KNOWLEDGE&&DATA_QUESTIONS.length>0&&DATA_KNOWLEDGE&&
  VERBAL_CATEGORIES.length>0&&FIGURE_KNOWLEDGE,{timeout:30000});
 return {context,page,errors}
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const {context,page,errors}=await setup(browser);
  const entry=page.locator('#personalQuestionEntry');
  assert.equal(await entry.isVisible(),true);
  assert.equal(await entry.evaluate(el=>el.nextElementSibling.id),'cloudEntry');
  await entry.click();await page.locator('#personalQuestionDialog').waitFor({state:'visible'});
  const dialog=page.locator('#personalQuestionDialog'),nativeDialogs=[];page.on('dialog',d=>{nativeDialogs.push(d.type);d.dismiss()});
  assert.equal(await dialog.locator('select').count(),0,'All selectors are custom controls');
  const closeButton=page.locator('#pqClose'),closeBox=await closeButton.boundingBox(),iconBox=await closeButton.locator('svg').boundingBox();
  assert.ok(Math.abs((closeBox.x+closeBox.width/2)-(iconBox.x+iconBox.width/2))<1&&Math.abs((closeBox.y+closeBox.height/2)-(iconBox.y+iconBox.height/2))<1,'Close icon is geometrically centered');
  for(const viewport of [{width:900,height:650},{width:768,height:600},{width:1280,height:900}]){
   await page.setViewportSize(viewport);await page.waitForTimeout(40);
   const bounds=await page.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};const d=document.querySelector('#personalQuestionDialog'),s=d.querySelector('.pq-scroll'),f=d.querySelector('.pq-footer');return {viewport:{width:innerWidth,height:innerHeight},dialog:rect(d),scroll:rect(s),footer:rect(f),dialogOverflow:d.scrollWidth-d.clientWidth,contentOverflow:s.scrollWidth-s.clientWidth,pageOverflow:document.documentElement.scrollWidth-innerWidth,scrollable:s.scrollHeight>s.clientHeight}});
   assert.ok(bounds.dialog.left>=0&&bounds.dialog.top>=0&&bounds.dialog.right<=bounds.viewport.width+1&&bounds.dialog.bottom<=bounds.viewport.height+1,'Dialog fits '+JSON.stringify(viewport)+': '+JSON.stringify(bounds));
   assert.ok(bounds.dialogOverflow<=1&&bounds.contentOverflow<=1&&bounds.pageOverflow<=1,'No horizontal overflow '+JSON.stringify(bounds));
   const fields=await page.evaluate(()=>{const root=document.querySelector('.pq-scroll').getBoundingClientRect();return [...document.querySelectorAll('.pq-scroll input,.pq-scroll textarea,.pq-scroll .pq-select-trigger,.pq-scroll button,.pq-scroll .pq-source,.pq-scroll .pq-fields')].filter(el=>getComputedStyle(el).display!=='none').map(el=>{const r=el.getBoundingClientRect();return {id:el.id||el.className,left:r.left,right:r.right,rootLeft:root.left,rootRight:root.right}}).filter(x=>x.left<x.rootLeft-1||x.right>x.rootRight+1)});
   assert.deepEqual(fields,[],'Every editor field and control stays inside content width '+JSON.stringify(fields));
   assert.ok(bounds.footer.bottom<=bounds.dialog.bottom+1&&bounds.footer.top>=bounds.dialog.top,'Footer remains inside dialog '+JSON.stringify(bounds));
   if(viewport.width===768)assert.equal(bounds.scrollable,true,'Narrow desktop content scrolls inside the modal');
  }
  await page.setViewportSize({width:768,height:600});
  const choose=async(id,value)=>{await page.locator('#'+id+' .pq-select-trigger').click();await page.locator('#'+id+'-listbox .pq-select-option[data-value="'+value+'"]').click()};
  const moduleTrigger=page.locator('#pqModule .pq-select-trigger');await moduleTrigger.focus();await moduleTrigger.press('ArrowDown');
  const moduleMenu=page.locator('#pqModule-listbox');assert.equal(await moduleMenu.getAttribute('data-open'),'true');
  const moduleMenuBox=await moduleMenu.boundingBox();assert.ok(moduleMenuBox.x>=0&&moduleMenuBox.y>=0&&moduleMenuBox.x+moduleMenuBox.width<=768&&moduleMenuBox.y+moduleMenuBox.height<=600,'Module dropdown stays within viewport');
  await moduleTrigger.press('Enter');assert.equal(await page.locator('#pqModule').getAttribute('data-value'),'argument','Custom dropdown supports keyboard selection');
  await moduleTrigger.focus();await moduleTrigger.press('ArrowDown');await moduleTrigger.press('Escape');assert.equal(await moduleMenu.getAttribute('data-open'),'false','Escape closes custom dropdown without native UI');
  await page.locator('#pqCategory .pq-select-trigger').click();const categoryMenu=page.locator('#pqCategory-listbox');
  const categoryMenuBox=await categoryMenu.boundingBox();assert.ok(categoryMenuBox.x>=0&&categoryMenuBox.y>=0&&categoryMenuBox.x+categoryMenuBox.width<=768&&categoryMenuBox.y+categoryMenuBox.height<=600,'Long category dropdown stays within viewport');
  await categoryMenu.locator('.pq-select-option').first().click();await choose('pqModule','verbal');
  await page.locator('.pq-scroll').evaluate(el=>el.scrollTop=el.scrollHeight);await page.waitForTimeout(30);
  const lower=await page.evaluate(()=>{const r=document.querySelector('#pqAnalysis').getBoundingClientRect(),s=document.querySelector('.pq-scroll').getBoundingClientRect(),f=document.querySelector('.pq-footer').getBoundingClientRect();return {analysis:{top:r.top,bottom:r.bottom},scroll:{top:s.top,bottom:s.bottom},footer:{top:f.top,bottom:f.bottom}}});
  assert.ok(lower.analysis.top>=lower.scroll.top-1&&lower.analysis.bottom<=lower.scroll.bottom+1&&lower.footer.top>=lower.scroll.bottom-1,'Bottom fields and fixed footer remain reachable '+JSON.stringify(lower));
  await page.locator('.pq-scroll').evaluate(el=>el.scrollTop=0);
  const stem='测试材料：只用于浏览器回归。',ask='以下哪项正确？',options=['甲','乙','丙','丁'];
  await page.locator('#pqRaw').fill(stem+'\n\n'+ask+'\n\n- A\n  甲\n- B\n  乙\n- C\n  丙\n- D\n  丁');
  await page.locator('#pqParse').click();
  assert.equal(await page.locator('#pqStem').inputValue(),stem);
  assert.equal(await page.locator('#pqAsk').inputValue(),ask);
  assert.deepEqual(await page.locator('#pqOptions textarea').evaluateAll(els=>els.map(e=>e.value)),options);
  assert.equal(await page.locator('#pqModule').getAttribute('data-value'),'verbal');
  assert.equal(await page.locator('#pqCategory').getAttribute('data-value'),'');assert.equal(await page.locator('#pqAnswer').getAttribute('data-value'),'');
  await choose('pqCategory','中心理解');await choose('pqAnswer','B');
  await page.locator('#pqAnalysis').fill('# gemini response\n\n## 手动解析\n保留内容\n\nPowered by [AI Exporter](https://saveai.net)');
  await page.locator('#pqClose').click();const confirm=page.locator('#pqConfirmDialog');await confirm.waitFor({state:'visible'});
  assert.equal(await confirm.getAttribute('role'),'alertdialog');const confirmBox=await confirm.boundingBox();assert.ok(confirmBox&&confirmBox.x>=0&&confirmBox.y>=0&&confirmBox.x+confirmBox.width<=768&&confirmBox.y+confirmBox.height<=600,'Custom confirmation fits the narrow desktop viewport');
  await page.locator('#pqConfirmCancel').click();assert.equal(await dialog.isVisible(),true,'Cancel keeps the editor open');assert.equal(await page.locator('#pqStem').inputValue(),stem,'Cancel preserves unsaved edits');
  await page.waitForFunction(()=>Number(document.getElementById('questionCount').textContent)===
   ARGUMENT_QUESTIONS.length+FORMAL_QUESTIONS.length+DATA_QUESTIONS.length+VERBAL_QUESTIONS.length+
   personalBank.list().filter(row=>!row.deleted).length,{timeout:15000});
  const count=Number(await page.locator('#questionCount').textContent());
  await page.locator('#pqSave').click();await page.waitForFunction(()=>document.querySelector('#pqStatus').textContent==='已保存');
  assert.equal(rows.size,1);const row=[...rows.values()][0];assert.equal(row.analysis,'## 手动解析\n保留内容');
  assert.equal(await page.locator('#questionCount').textContent(),String(count+1));
  await page.locator('#pqClose').click();await page.waitForFunction(id=>active===id,row.id);
  assert.equal(await page.locator('#card .stem').innerText(),stem);
  await page.locator('#show').click();assert.ok((await page.locator('#card .result').innerText()).includes('保留内容'));
  await entry.click();await choose('pqManage',row.id);await page.locator('#pqAnalysis').fill('修改解析');
  await page.locator('#pqSave').click();await page.waitForFunction(()=>document.querySelector('#pqStatus').textContent==='已保存');
  assert.equal([...rows.values()][0].version,2);
  await page.locator('#pqArchive').click();await page.locator('#pqConfirmDialog').waitFor({state:'visible'});await page.locator('#pqConfirmAccept').click();await page.waitForFunction(()=>document.querySelector('#pqStatus').textContent==='已归档');
  assert.equal([...rows.values()][0].deleted,true);assert.equal(await page.locator('#questionCount').textContent(),String(count));
  await page.locator('#pqArchive').click();await page.locator('#pqConfirmDialog').waitFor({state:'visible'});await page.locator('#pqConfirmAccept').click();await page.waitForFunction(()=>document.querySelector('#pqStatus').textContent==='已保存');
  assert.equal([...rows.values()][0].deleted,false);assert.equal([...rows.values()][0].id,row.id);
  await page.locator('#pqClose').click();
  // New and curated questions share the same category grid, IDs and layout record.
  const original=await page.evaluate(id=>layoutFor('中心理解').order.find(x=>x!==id),row.id);
  assert.ok(original);
  const sort=page.locator('#examPracticeSide [data-layout-mode="sort"]'),group=page.locator('#examPracticeSide [data-layout-mode="group"]');
  const cell=id=>page.locator('.personal-layout-cell[data-layout-id="'+id+'"]');
  const finish=()=>page.locator('.personal-layout-heading button').filter({hasText:'完成'}).click();
  await sort.click();await cell(row.id).click();await cell(original).click();await finish();
  assert.equal(await page.evaluate(()=>layoutFor('中心理解').order[0]),row.id);
  await group.click();await cell(row.id).click();await cell(original).click();
  await page.locator('.personal-layout-editor button').filter({hasText:'创建题组'}).click();await finish();
  assert.deepEqual(await page.evaluate(()=>layoutFor('中心理解').groups[0].ids),[row.id,original]);
  await page.locator('#examRelatedList [data-question-id="'+row.id+'"]').click();
  assert.equal(await page.locator('.practice-similar-group button').count(),3);
  await page.locator('.similar-practice-action').click();
  assert.equal(await page.evaluate(()=>practiceSequence().length),2);
  await page.locator('.similar-practice-action').click();
  const note=page.locator('#note');
  assert.equal(await page.evaluate(()=>active),row.id,'The personal question remains active after leaving its similar-question group');
  await note.evaluate(el=>el.focus());
  await note.evaluate(el=>{const data=new DataTransfer();data.setData('text/plain','# gemini response\n\n保留笔记\n\nPowered by [AI Exporter](https://saveai.net)');el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))});
  await page.waitForFunction(()=>document.getElementById('note')?.value==='保留笔记',{timeout:3000});
  assert.equal(await note.inputValue(),'保留笔记');await page.locator('#saveNote').click();
  assert.equal(await page.locator('#notePreview').innerText(),'保留笔记');
  await page.waitForFunction(()=>pending.size===0);
  await page.reload();await page.waitForFunction(id=>personalReady&&personalBank.list().some(r=>r.id===id),row.id);
  await page.waitForFunction(id=>layoutFor('中心理解').groups.some(g=>g.ids.includes(id)),row.id);
  await page.waitForFunction(()=>ARGUMENT_QUESTIONS.length>0&&ARGUMENT_KNOWLEDGE&&
   FORMAL_QUESTIONS.length>0&&FORMAL_KNOWLEDGE&&DATA_QUESTIONS.length>0&&DATA_KNOWLEDGE&&
   VERBAL_CATEGORIES.length>0&&FIGURE_KNOWLEDGE,{timeout:30000});
  await page.waitForFunction(()=>Number(document.getElementById('questionCount').textContent)===
   ARGUMENT_QUESTIONS.length+FORMAL_QUESTIONS.length+DATA_QUESTIONS.length+VERBAL_QUESTIONS.length+
   personalBank.list().filter(row=>!row.deleted).length,{timeout:15000});
  assert.deepEqual(await page.evaluate(()=>layoutFor('中心理解').groups[0].ids),[row.id,original]);
  assert.equal(await page.locator('#questionCount').textContent(),String(count+1));
  assert.deepEqual(nativeDialogs,[],'The editor never invokes browser-native confirm/alert dialogs');
  assert.deepEqual(errors,[]);await context.close();
  const mobile=await setup(browser,{viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',touch:5});
  await mobile.page.waitForFunction(id=>personalBank.list().some(r=>r.id===id),row.id);
  assert.equal(await mobile.page.locator('#personalQuestionEntry').isVisible(),false);
  await mobile.page.evaluate(id=>{activateModule('verbal');openPractice(id)},row.id);
  assert.equal(await mobile.page.locator('#card .stem').innerText(),stem);
  assert.deepEqual(mobile.errors,[]);await mobile.context.close();
  const tablet=await setup(browser,{viewport:{width:1024,height:768},userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15',touch:5});
  assert.equal(await tablet.page.locator('#personalQuestionEntry').isVisible(),false);await tablet.context.close();
  const separate=await setup(browser,{uid:other.id});
  assert.equal(await separate.page.evaluate(()=>personalBank.list().length),0);
  assert.equal(await separate.page.locator('#questionCount').textContent(),String(count));await separate.context.close();
  fail=true;const unavailable=await setup(browser);await unavailable.page.locator('#personalQuestionEntry').click();
  await unavailable.page.waitForFunction(()=>document.querySelector('#pqStatus').textContent.includes('table unavailable'));
  await unavailable.page.locator('#pqClose').click();assert.ok(await unavailable.page.locator('#card .choice').count()>0);
  assert.deepEqual(unavailable.errors,[]);await unavailable.context.close();
  console.log('Personal question browser: parse, manual category/answer, cleanup, create/edit/archive/restore, phone reading, iPad/phone gate, isolated account and unavailable table OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
