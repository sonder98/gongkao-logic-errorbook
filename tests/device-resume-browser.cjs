const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const questions=require('../data/argument/questions.json');
const argumentKnowledge=require('../data/argument/knowledge.json');
const root=(process.env.TEST_URL||'http://127.0.0.1:8000/').split('#')[0];
const lesson='data-topic-course-07-fraction-mix';
const section='fraction-mix-flexible-recognition';
const ready=async page=>{
 try{await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady,{timeout:30000})}
 catch(error){
  const state=await page.evaluate(()=>({
   hash:location.hash,
   ready:typeof devicePositionReady!=='undefined'&&devicePositionReady,
   module:typeof currentModule!=='undefined'?currentModule:null,
   view:typeof currentView!=='undefined'?currentView:null,
   card:document.getElementById('card')?.innerText?.slice(0,120),
   knowledge:document.getElementById('knowledgeCard')?.innerText?.slice(0,120),
   auth:document.getElementById('authStatus')?.innerText
  }));
  console.log('Device resume boot diagnostic',state);
  throw error;
 }
};
const viewState=page=>page.evaluate(()=>({module:currentModule,view:currentView,question:active,
 topic:selectedTopic,reading:devicePosition.bookmark('data','knowledge'),
 last:devicePosition.last(),scroll:window.scrollY}));
async function openFast(page,url=root){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
 await ready(page);
}
async function open(page,url=root){
 await openFast(page,url);
 await page.waitForFunction(()=>ARGUMENT_QUESTIONS.length>0&&ARGUMENT_KNOWLEDGE&&
  FORMAL_QUESTIONS.length>0&&FORMAL_KNOWLEDGE&&DATA_QUESTIONS.length>0&&DATA_KNOWLEDGE&&
  VERBAL_CATEGORIES.length>0&&FIGURE_KNOWLEDGE,{timeout:30000});
 await page.waitForFunction(()=>!authRestoring,{timeout:20000});
}
async function verifyFastLocalStartup(browser){
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 const page=await context.newPage(),targetId=lesson,argumentQuestionId=questions[46].id;
 const argumentTopicId=argumentKnowledge.sections[0].topics[0].id;
 let sdkDelayed=false,verbalDelayed=false,figureDelayed=false;
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(({id,argumentId,argumentTopic,sectionId})=>{
  const reading={sectionId,offset:118};
  const bookmark={version:1,last:{module:'data',view:'knowledge',id},
   modules:{
    argument:{readings:{},practice:{id:argumentId,reading:null},knowledge:{id:argumentTopic,reading:null}},
    data:{readings:{[id]:reading},knowledge:{id,reading}}
   }};
  localStorage.setItem('exam_device_reading_position_v1',JSON.stringify(bookmark));
 },{id:targetId,argumentId:argumentQuestionId,argumentTopic:argumentTopicId,sectionId:section});
 await page.route('**/data/verbal/**',async route=>{
  verbalDelayed=true;
  await new Promise(resolve=>setTimeout(resolve,1800));
  await route.continue();
 });
 await page.route('**/data/figure/**',async route=>{
  figureDelayed=true;
  await new Promise(resolve=>setTimeout(resolve,1800));
  await route.continue();
 });
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/**',async route=>{
  sdkDelayed=true;
  await new Promise(resolve=>setTimeout(resolve,1800));
  await route.fulfill({status:200,contentType:'application/javascript',body:
   'window.supabase={createClient:()=>({auth:{getSession:async()=>({data:{session:null},error:null}),onAuthStateChange:()=>{}}})};window.__cloudSdkLoaded=true;'});
 });
 try{
  await openFast(page);
  await page.waitForFunction(id=>currentModule==='data'&&currentView==='knowledge'&&selectedTopic===id&&
   performance.getEntriesByName('exam:bookmark-restored').length>0,targetId);
  await page.waitForFunction(id=>document.getElementById('kb-structured-'+id)?.getBoundingClientRect().top<100,section);
  await page.waitForFunction(()=>document.querySelector('script[src*="supabase"]')?.async===true&&!window.__cloudSdkLoaded);
  const deadline=Date.now()+5000;
  while((!sdkDelayed||!verbalDelayed||!figureDelayed)&&Date.now()<deadline)
   await new Promise(resolve=>setTimeout(resolve,25));
  assert.ok(sdkDelayed,'Supabase SDK request starts asynchronously after local restoration');
  assert.ok(verbalDelayed&&figureDelayed,'Non-target modules continue loading in the background');
  const state=await page.evaluate(()=>({module:currentModule,view:currentView,active,topic:selectedTopic,
   validActive:QUESTIONS.some(q=>q.id===active),argument:ARGUMENT_QUESTIONS.length,
   formal:FORMAL_QUESTIONS.length,data:DATA_QUESTIONS.length,verbal:VERBAL_QUESTIONS.length,
   figure:!!FIGURE_KNOWLEDGE,bookmarkMark:performance.getEntriesByName('exam:bookmark-restored').length}));
  assert.equal(state.module,'data');
  assert.equal(state.view,'knowledge');
  assert.equal(state.topic,targetId,'The saved Data Analysis lesson restores before background work finishes');
  assert.ok(state.validActive,'The current module question selection remains valid');
  assert.ok(state.argument>0&&state.formal>0&&state.data>0);
  assert.equal(state.verbal,0,'Verbal remains a non-blocking background module');
  assert.equal(state.figure,false,'Figure knowledge remains a non-blocking background module');
  assert.ok(state.bookmarkMark>0);
  await page.waitForFunction(()=>window.__cloudSdkLoaded&&VERBAL_CATEGORIES.length>0&&FIGURE_KNOWLEDGE,{timeout:20000});
  const finalState=await page.evaluate(()=>({module:currentModule,view:currentView,topic:selectedTopic,
   validActive:QUESTIONS.some(q=>q.id===active)}));
  assert.equal(finalState.module,'data');
  assert.equal(finalState.view,'knowledge');
  assert.equal(finalState.topic,targetId,'Background hydration must not replace the active module bookmark');
  assert.ok(finalState.validActive,'Background hydration must keep the current question in the current module');
  assert.deepEqual(errors,[],'No JavaScript errors during deferred cloud and module startup');
 }finally{
  await context.close();
 }
}
async function scrollInto74(page){
 await page.locator('#kb-structured-'+section).waitFor({state:'attached'});
 await page.evaluate(async()=>{await DataAnalysis.renderMath(document.getElementById('knowledgeCard'));await document.fonts.ready});
 await page.evaluate(id=>{
  const el=document.getElementById('kb-structured-'+id),header=document.querySelector('header.academic-topbar');
  window.scrollTo({top:window.scrollY+el.getBoundingClientRect().top-header.getBoundingClientRect().height-17+118,behavior:'instant'});
 },section);
 await page.waitForFunction(id=>{
  const raw=JSON.parse(localStorage.getItem('exam_device_reading_position_v1')||'null');
  return raw?.modules?.data?.knowledge?.reading?.sectionId===id&&
   raw.modules.data.knowledge.reading.offset>=95;
 },section,{timeout:9000});
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 await verifyFastLocalStartup(browser);
 const pcContext=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 const padContext=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const pc=await pcContext.newPage(),pad=await padContext.newPage();
 const errors=[];pc.on('pageerror',e=>errors.push('desktop '+e.message));
 pad.on('pageerror',e=>errors.push('ipad '+e.message));
 try{
  await open(pc);
  await pc.evaluate(id=>{activateModule('data');openKnowledge(id,false)},lesson);
  await pc.locator('#knowledgeCard .kb-heading').waitFor({state:'visible'});
  await scrollInto74(pc);
  const saved=await viewState(pc);
  assert.equal(saved.topic,lesson);
  assert.equal(saved.reading.reading.sectionId,section,'7.4 has its own subsection bookmark');
  assert.ok(saved.reading.reading.offset>=95);
  // Same-device internal lesson hopping: read 7.4, consult lesson 5,
  // return through its chapter directory, then return to lesson 5 again.
  // Neither lesson is allowed to overwrite the other's reading bookmark.
  const fifth='data-topic-course-05-growth-decomposition';
  await pc.evaluate(id=>openKnowledge(id,false),fifth);
  await pc.waitForFunction(id=>selectedTopic===id,fifth);
  // Measure after formula/font layout has settled, not midway through a reflow.
  await pc.evaluate(async()=>{await DataAnalysis.renderMath(document.getElementById('knowledgeCard'));await document.fonts.ready;});
  await pc.waitForTimeout(350); // allow the original smooth scroll to finish
  const fifthReading=await pc.evaluate(()=>{
   window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});
   flushDeviceReading();
   return devicePosition.readingFor('data','data-topic-course-05-growth-decomposition');
  });
  assert.ok(fifthReading?.reading?.offset>0,'Lesson 5 scroll has its own bookmark');
  const chapter=await pc.evaluate(()=>{
   document.querySelector('#knowledgeNav [data-knowledge-section="data-fraction-share"]').click();
   return selectedTopic;
  });
  assert.equal(chapter,lesson,'Clicking the lesson 7 chapter opens lesson 7');
  await pc.waitForFunction(id=>{
   const el=document.getElementById('kb-structured-'+id);
   return !!el&&el.getBoundingClientRect().top<50;
  },section,{timeout:7000});
  assert.equal((await pc.evaluate(id=>devicePosition.readingFor('data',id),lesson)).reading.sectionId,section,
   'Returning from lesson 5 through the navigation sidebar resumes 7.4');
  await pc.evaluate(id=>openKnowledge(id,false),fifth);
  await pc.waitForFunction(expected=>{
   const actual=currentDeviceReading();
   return actual?.sectionId===expected.sectionId&&Math.abs(actual.offset-expected.offset)<30;
  },fifthReading.reading,{timeout:7000});
  assert.equal((await viewState(pc)).topic,fifth);
  // A late layout shift above the bookmark must preserve the saved anchor,
  // not simply leave the page at the old absolute scrollY.
  await pc.evaluate(()=>{
   const spacer=document.createElement('div');spacer.id='late-layout-test';spacer.style.height='160px';
   document.getElementById('knowledgeCard').prepend(spacer);
  });
  await pc.waitForFunction(expected=>{
   const actual=currentDeviceReading();
   return !readingRestore?.pending&&actual?.sectionId===expected.sectionId&&Math.abs(actual.offset-expected.offset)<30;
  },fifthReading.reading,{timeout:7000});
  await pc.evaluate(()=>document.getElementById('late-layout-test').remove());
  await pc.waitForFunction(expected=>{
   const actual=currentDeviceReading();
   return !readingRestore?.pending&&actual?.sectionId===expected.sectionId&&Math.abs(actual.offset-expected.offset)<30;
  },fifthReading.reading,{timeout:7000});
  // Restoring a bookmark without new reading movement must not rewrite it.
  await pc.evaluate(()=>flushDeviceReading());
  assert.deepEqual(await pc.evaluate(id=>devicePosition.readingFor('data',id),fifth),fifthReading);
  await pc.evaluate(id=>openKnowledge(id,false),lesson);
  await pc.waitForFunction(id=>{
   const el=document.getElementById('kb-structured-'+id);
   return !!el&&el.getBoundingClientRect().top<50;
  },section,{timeout:7000});
  assert.equal((await pc.evaluate(id=>devicePosition.readingFor('data',id),fifth)).reading.offset,
   fifthReading.reading.offset,'Navigating back to lesson 7 does not erase lesson 5 progress');
  // Reload with the existing route and then reopen the plain home URL:
  // both must restore the concrete lesson and its internal 7.4 position.
  await pc.reload({waitUntil:'domcontentloaded'});
  await ready(pc);
  await pc.waitForFunction(()=>!authRestoring,{timeout:20000});
  await pc.waitForFunction(id=>{
   const node=document.getElementById('kb-structured-'+id);
   if(!node)return false;
   return node.getBoundingClientRect().top<50;
  },section);
  assert.equal((await viewState(pc)).topic,lesson,'Refresh returns to the same lesson');
  await open(pc,root);
  await pc.waitForFunction(id=>{
   const el=document.getElementById('kb-structured-'+id);
   return !!el&&el.getBoundingClientRect().top<50;
  },section);
  assert.deepEqual((await viewState(pc)).last,{module:'data',view:'knowledge',id:lesson});
  // Each module retains its own Knowledge and Practice entries.
  const pcQuestion=await pc.evaluate(()=>{
   activateModule('argument');
   switchView('practice');
   const q=ARGUMENT_QUESTIONS[46];
   navigatePracticeQuestion(q.id);
   return q.id;
  });
  assert.equal((await viewState(pc)).question,pcQuestion);
  assert.equal((await viewState(pc)).last.id,pcQuestion);
  await pc.evaluate(()=>{activateModule('data');switchView('knowledge')});
  await pc.waitForFunction(id=>{
   const node=document.getElementById('kb-structured-'+id);
   return currentModule==='data'&&currentView==='knowledge'&&selectedTopic==='data-topic-course-07-fraction-mix'&&
    !!node&&node.getBoundingClientRect().top<50;
  },section);
  assert.equal((await viewState(pc)).reading.reading.sectionId,section,
   'Switching modules or modes does not reset 7.4');
  await open(pc,root);
  assert.equal((await viewState(pc)).last.id,lesson,'Last page updates after returning to knowledge');
  // Completely separate browser storage: tablet has no PC course position.
  await open(pad);
  assert.equal((await viewState(pad)).module,'argument');
  assert.equal((await viewState(pad)).view,'practice');
  assert.notEqual((await viewState(pad)).question,pcQuestion,'iPad begins with its own bookmark');
  await pad.evaluate(id=>navigatePracticeQuestion(id,'swipe'),pcQuestion);
  await pad.waitForFunction(id=>active===id,pcQuestion);
  await open(pad,root);
  assert.equal((await viewState(pad)).question,pcQuestion,
   'iPad home resumes its 47th stored question ID, not a position index');
  await open(pc,root);
  assert.equal((await viewState(pc)).topic,lesson,
   'The desktop still resumes 7.4 after the iPad studies a different question');
  // A shared deep link takes precedence over the iPad's local 47th question.
  await open(pad,root+'#data/knowledge/'+encodeURIComponent(lesson));
  await pad.waitForFunction(id=>currentView==='knowledge'&&currentModule==='data'&&selectedTopic===id,lesson);
  assert.equal((await viewState(pad)).topic,lesson);
  assert.equal((await viewState(pad)).view,'knowledge');
  assert.equal((await viewState(pad)).module,'data');
  // An invalid link should not strand the learner: use the latest valid
  // device bookmark instead of routing to an empty lesson.
  await open(pad,root+'#data/knowledge/no-such-lesson-404');
  await pad.waitForFunction(()=>!location.hash.includes('no-such-lesson-404'),null,{timeout:3000});
  assert.equal((await viewState(pad)).topic,lesson);
  assert.ok(locationHashDoesNotContainStale(await pad.evaluate(()=>location.hash)));
  // A hash without a concrete item is not a deep link and must resume the device's own bookmark.
  await pad.evaluate(id=>openKnowledge(id,false),lesson);
  await pad.waitForFunction(id=>currentView==='knowledge'&&currentModule==='data'&&selectedTopic===id,lesson);
  await open(pad,root+'#knowledge');
  assert.equal((await viewState(pad)).module,'data');
  assert.equal((await viewState(pad)).view,'knowledge');
  assert.equal((await viewState(pad)).topic,lesson,'A bare #knowledge URL must not override the local lesson bookmark');
  // On returning to Practice, the iPad retains its previous question.
  await pad.evaluate(()=>{activateModule('argument');switchView('practice')});
  assert.equal((await viewState(pad)).question,pcQuestion,
   'Per-module Practice location persists even after visiting Data Analysis');
  // A new install still starts at the default instead of adopting either device.
  const freshContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const fresh=await freshContext.newPage();
  await open(fresh);
  assert.equal((await viewState(fresh)).module,'argument');
  assert.equal((await viewState(fresh)).view,'practice');
  assert.notEqual((await viewState(fresh)).question,pcQuestion);
  await freshContext.close();
  assert.deepEqual(errors,[],'No JavaScript errors during storage and deep-link restoration');
  console.log('Device resume: 7.4 anchor, refresh/reopen, 47th question, per-module memory, device isolation and shared links OK');
 }finally{
  await pcContext.close();await padContext.close();await browser.close();
 }
})();
function locationHashDoesNotContainStale(hash){return !hash.includes('no-such-lesson-404')}
