// Deterministic browser integration checks against a mocked Supabase API.
// No real credentials or Supabase tables are touched.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const questions=require('../data/argument/questions.json');
const id=questions[0].id,answer=questions[0].answer;
function jsonbRoundTrip(value){
 if(Array.isArray(value))return value.map(jsonbRoundTrip);
 if(value&&typeof value==='object')
  return Object.fromEntries(Object.keys(value).sort().map(key=>[key,jsonbRoundTrip(value[key])]));
 return value;
}
const account={id:'00000000-0000-4000-8000-000000000001',email:'exam@example.test'};
const url=process.env.TEST_URL||'http://127.0.0.1:8000/';
const watchdog=setTimeout(()=>{console.error('Cloud browser regression timed out after 110s');process.exit(1)},110000);
async function waitForStore(store,key,check,timeout=12000){
 const started=Date.now();
 while(Date.now()-started<timeout){
  if(check(store.get(key)))return;
  await new Promise(resolve=>setTimeout(resolve,100));
 }
 throw Error('Mock cloud did not reach expected state: '+JSON.stringify(store.get(key)));
}
async function test(startSignedIn,initialRows,injectConflict){
 const store=new Map(Object.entries(initialRows).map(([key,value])=>[key,structuredClone(value)]));
 let conflictOnNext=injectConflict,requests=0,writes=0,failRead=false;
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true,args:['--no-sandbox']});
 const context=await browser.newContext({serviceWorkers:'block'});
 await context.exposeFunction('__cloudRequest',async command=>{
  requests++;
  if(command.type==='list'&&failRead)return {mockError:'Mock read failed'};
  if(command.type==='list')return [...store].map(([question_id,r])=>({question_id,...jsonbRoundTrip(r)}));
  if(command.type==='read')return store.has(command.id)?jsonbRoundTrip(store.get(command.id)):null;
  if(command.type==='save'){
   writes++;
   let existing=store.get(command.id);
   if(conflictOnNext){
    conflictOnNext=false;
    assert.ok(existing,'Expected an existing record for the two-device conflict');
    existing.version++;
    existing.data.practiceAttempts++;
    existing.data.practiceCorrect++;
    existing.data.practiceSubmissions=(Number.isSafeInteger(existing.data.practiceSubmissions)?existing.data.practiceSubmissions:existing.data.practiceAttempts-1)+1;
   }
   if(existing&&command.expected!==existing.version)
    return [{question_id:command.id,...structuredClone(existing),conflict:true}];
   const row={data:jsonbRoundTrip(command.data),version:(existing?.version||0)+1,updated_at:new Date().toISOString()};
   store.set(command.id,row);
   return [{question_id:command.id,...jsonbRoundTrip(row),conflict:false}];
  }
  throw Error('Unknown fake cloud request '+command.type);
 });
 await context.addInitScript(({account,startSignedIn})=>{
  let signedIn=startSignedIn,listener=null;
  const user=account;
  window.__fakeSupabase={createClient:()=>({
   auth:{
    getSession:async()=>({data:{session:signedIn?{user}:null},error:null}),
    onAuthStateChange:callback=>{listener=callback;return {data:{subscription:{unsubscribe(){}}}}},
    signInWithPassword:async()=>{
     signedIn=true;
     if(listener)listener('SIGNED_IN',{user});
     return {data:{user},error:null};
    },
    signUp:async()=>({data:{session:null},error:null}),
    signOut:async()=>{signedIn=false;if(listener)listener('SIGNED_OUT',null);return {error:null}}
   },
   from:()=>({
    select:()=>{
     const filters={};
     const query={
      eq(key,value){filters[key]=value;return this},
      in(key,values){filters[key]=values;return this},
      async maybeSingle(){
       const result=await window.__cloudRequest({type:'read',id:filters.question_id});
       return result?.mockError?{data:null,error:{message:result.mockError}}:{data:result,error:null};
      },
      then(resolve,reject){
       return window.__cloudRequest({type:'list'}).then(result=>{
        if(result?.mockError)return {data:null,error:{message:result.mockError}};
        const rows=result.filter(row=>
         (!filters.user_id||filters.user_id===account.id)&&
         (!filters.question_id||
          (Array.isArray(filters.question_id)?filters.question_id.includes(row.question_id):filters.question_id===row.question_id))
        );
        return {data:rows,error:null};
       }).then(resolve,reject);
      }
     };
     return query;
    }
   }),
   rpc:async(_name,params)=>({data:await window.__cloudRequest({type:'save',id:params.p_question_id,
     expected:params.p_expected_version,data:params.p_data}),error:null})
  })};
 },{account,startSignedIn});
 const page=await context.newPage();
 page.setDefaultTimeout(10000);
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/**',r=>r.fulfill({
  status:200,contentType:'application/javascript',body:'window.supabase=window.__fakeSupabase;'
 }));
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:20000});
  await page.waitForFunction(expected=>document.querySelector('#authStatus')?.textContent.includes(expected),
   startSignedIn?'已登录':'未登录',{timeout:10000});
  await page.waitForFunction(()=>document.querySelectorAll('.choice').length>0,null,{timeout:12000});
 }catch(error){
  console.error('Cloud browser boot snapshot',await page.evaluate(()=>({
   status:document.querySelector('#authStatus')?.textContent,
   hasFake:!!window.__fakeSupabase,
   hasSupabase:!!window.supabase,
   usesFake:window.supabase===window.__fakeSupabase,
   questions:document.querySelectorAll('.choice').length
  })).catch(()=>null),'page errors',errors);
  await browser.close();
  throw error;
 }
 return {store,browser,context,page,errors,requests:()=>requests,writes:()=>writes,failRead:value=>{failRead=value}};
}
(async()=>{
 const original={data:{practiceAttempts:2,practiceCorrect:1,practiceSubmissions:2,wrong:true,review:false,note:''},
  version:1,updated_at:new Date().toISOString()};
 console.log('Cloud browser: start signed-in / conflict test');
 const first=await test(true,{[id]:original},true);
 try{
  await first.page.waitForFunction(({id})=>{
   const key='gongkao_logic_errorbook_v1_user_00000000-0000-4000-8000-000000000001';
   return JSON.parse(localStorage.getItem(key)||'{}')[id]?.practiceAttempts===2;
  },{id},{timeout:12000});
  await first.page.waitForFunction(()=>document.querySelector('#cloudEntry').dataset.cloudState==='synced');
  // Repeated idle pulls must never enqueue unchanged rows or call save.
  const idleWrites=first.writes();
  const idleVersion=first.store.get(id).version;
  assert.equal(idleWrites,0,'Initial pull without personal analysis must not upload');
  for(let i=0;i<3;i++){
   await first.page.evaluate(()=>pullCloud(true));
   await first.page.waitForTimeout(850);
   assert.equal(await first.page.evaluate(()=>pending.size),0);
   assert.equal(first.writes(),idleWrites,'Idle pull must never write');
   assert.equal(first.store.get(id).version,idleVersion,'Idle pull must not increment cloud version');
   assert.equal(await first.page.locator('#cloudEntry').getAttribute('data-cloud-state'),'synced');
  }
  assert.equal(await first.page.locator('#authPanel').isVisible(),false);
  await first.page.locator('#cloudEntry').click();
  assert.equal(await first.page.locator('#authPanel').isVisible(),true);
  assert.notEqual(await first.page.locator('#cloudLastSync').innerText(),'最近同步成功：—');
  assert.match(await first.page.locator('#cloudEntryIcon').innerHTML(),/path/);
  first.failRead(true);
  await first.page.locator('#refreshCloud').click();
  await first.page.waitForFunction(()=>document.querySelector('#cloudEntry').dataset.cloudState==='error');
  first.failRead(false);
  await first.page.locator('#refreshCloud').click();
  await first.page.waitForFunction(()=>document.querySelector('#cloudEntry').dataset.cloudState==='synced');
  await first.page.keyboard.press('Escape');
  assert.equal(await first.page.locator('#authPanel').isVisible(),false);
  await first.context.setOffline(true);
  await first.page.waitForFunction(()=>document.querySelector('#cloudEntry').dataset.cloudState==='offline');
  assert.match(await first.page.locator('#authStatus').textContent(),/当前离线/);
  await first.context.setOffline(false);
  await first.page.waitForFunction(()=>document.querySelector('#cloudEntry').dataset.cloudState==='synced');
  await first.page.locator('.choice[data-answer="'+answer+'"]').click();
  // An unchanged pull between selection and submission must not detach the live record.
  await first.page.evaluate(()=>pullCloud(true));
  await first.page.locator('#submit').click();
  assert.equal(await first.page.locator('#cloudEntry').getAttribute('data-cloud-state'),'syncing','Pending upload cannot show success');
  await waitForStore(first.store,id,row=>row?.version>=3&&
   row.data.practiceAttempts===4&&row.data.practiceCorrect===3&&row.data.practiceSubmissions===4);
  await first.page.waitForFunction(()=>document.querySelector('#cloudEntry').dataset.cloudState==='synced');
  assert.equal(await first.page.locator('#cloudPendingCount').innerText(),'待同步：0 条',
   'A JSONB key-order change must not leave a successfully uploaded row pending');
  const current=first.store.get(id);
  assert.equal(current.data.practiceAttempts,4,'Same-question attempts from both devices must accumulate');
  assert.equal(current.data.practiceSubmissions,4,'Total accepted submissions from both devices must accumulate');
  assert.ok(Number.isFinite(Date.parse(current.data.lastSubmittedAt)),
   'The latest accepted submit timestamp is stored in the mocked Supabase JSONB record');
  current.version++;
  current.data.note='云端另一个设备刚保存的笔记';
  // The online event above already pulled; respect the real focus debounce.
  await first.page.waitForFunction(()=>Date.now()-lastAutoPull>=5000);
  await first.page.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await first.page.waitForFunction(({id})=>{
   const key='gongkao_logic_errorbook_v1_user_00000000-0000-4000-8000-000000000001';
   return JSON.parse(localStorage.getItem(key)||'{}')[id]?.note==='云端另一个设备刚保存的笔记';
  },{id},{timeout:12000});
  assert.deepEqual(first.errors,[],'No browser runtime errors during automatic sync');
 }finally{await first.browser.close()}
 console.log('Cloud browser: second device restores the same submitted question');
 const third=await test(true,Object.fromEntries(first.store),false);
 try{
  const remoteResume=await third.page.evaluate(()=>({
   id:ExamPractice.latestSubmittedQuestion(QUESTIONS,state)?.id,
   button:document.querySelector('#resumeLastPractice')?.innerText,
   number:ExamPractice.catalogPosition(QUESTIONS,ExamPractice.latestSubmittedQuestion(QUESTIONS,state)?.id)?.number
  }));
  assert.equal(remoteResume.id,id,'A fresh device reads the latest submitted question from cloud progress');
  assert.match(remoteResume.button,new RegExp('第'+remoteResume.number+'题'));
  await third.page.locator('#resumeLastPractice').click();
  await third.page.waitForFunction(()=>document.querySelector('#card').classList.contains('resume-target-pulse'));
  assert.deepEqual(third.errors,[],'No runtime errors while restoring cross-device submit position');
 }finally{await third.browser.close()}
 console.log('Cloud browser: start guest / login recovery test');
 const second=await test(false,{[id]:{
  data:{practiceAttempts:4,practiceCorrect:3,review:false,wrong:false,note:'',
   lastSubmittedAt:'2026-11-30T09:00:00.000Z'},
  version:2,updated_at:new Date().toISOString()
 }},false);
 try{
  await second.page.locator('.choice[data-answer="'+answer+'"]').click();
  await second.page.locator('#submit').click();
  assert.equal(await second.page.locator('#cloudEntry').getAttribute('data-cloud-state'),'guest');
  await second.page.locator('#cloudEntry').click();
  await second.page.locator('#authEmail').fill('exam@example.test');
  await second.page.locator('#authPassword').fill('test-password-only');
  await second.page.locator('#loginBtn').click();
  await waitForStore(second.store,id,row=>
   row?.data.practiceAttempts===5&&row.data.practiceCorrect===4&&row.data.practiceSubmissions===5&&
   Number.isFinite(Date.parse(row.data.lastSubmittedAt)));
  assert.deepEqual(second.errors,[],'No browser runtime errors during guest-to-account recovery');
 }finally{await second.browser.close()}
 clearTimeout(watchdog);
 console.log('Browser cloud sync: session restore, version conflicts, remote refresh, guest recovery OK');
})().catch(e=>{clearTimeout(watchdog);console.error(e);process.exitCode=1});
