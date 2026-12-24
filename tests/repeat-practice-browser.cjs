const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
const tally=async page=>(await page.locator('#card .practice-accuracy').innerText()).replace(/\s+/g,' ').trim();
const ready=async page=>page.locator('#examRelatedList .exam-related-entry').first().waitFor({state:'visible',timeout:20000});
const correctLetter=page=>page.evaluate(()=>QUESTIONS.find(q=>q.id===active).answer);
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await ready(page);
  assert.equal(await page.locator('#resumeLastPractice').count(),0,
   'A module with no submitted answers has no resume action');
  await page.evaluate(()=>openPractice(QUESTIONS.find(q=>QUESTIONS.filter(x=>x.category===q.category).length>1).id));
  // Older stored records must not leak their last answer or attempt count.
  const originalId=await page.evaluate(()=>{
   const id=active;
   state[id]={attempts:17,selected:'E',submitted:true,revealed:true,
     note:'保留旧复盘',analysisOverride:'保留旧个人解析',review:true,wrong:true};
   persistUserState();ExamPractice.leave();render();return id;
  });
  assert.match(await tally(page),/练习 0 次.*答对 0 次.*正确率 —/);
  assert.equal(await page.locator('#card .result').count(),0);
  assert.equal(await page.locator('#card .choice.chosen').count(),0);
  assert.equal(await page.locator('#note').inputValue(),'保留旧复盘');
  const wrong=await page.evaluate(()=>{
   const q=QUESTIONS.find(q=>q.id===active);
   return 'ABCDE'.slice(0,q.options.length).split('').find(c=>c!==q.answer);
  });
  await page.locator('[data-answer="'+wrong+'"]').click();
  assert.equal(await page.locator('#submit').isEnabled(),true);
  await page.locator('#submit').click();
  assert.match(await page.locator('#card .result').innerText(),/答错了/);
  assert.match(await tally(page),/练习 1 次.*答对 0 次.*正确率 0%/);
  const firstSubmittedAt=await page.evaluate(()=>state[active].lastSubmittedAt);
  assert.ok(Number.isFinite(Date.parse(firstSubmittedAt)),'Accepted submit stores lastSubmittedAt');
  assert.equal(await page.evaluate(()=>cloudRecord(state[active]).lastSubmittedAt),firstSubmittedAt,
   'The submit timestamp is included in the existing cloud progress payload');
  assert.equal(await page.locator('#card .choice.chosen').count(),1);
  assert.equal(await page.locator('#card .choice.correct').count(),1);
  assert.equal(await page.locator('#submit').isDisabled(),true);
  assert.equal(await page.evaluate(()=>state[active].attempts),undefined,
    'Old counter must be removed when saving new performance');
  assert.equal(await page.evaluate(()=>state[active].submitted),undefined);
  assert.equal(await page.evaluate(()=>cloudRecord(state[active]).practiceAttempts),1);
  assert.equal(await page.evaluate(()=>cloudRecord(state[active]).practiceSubmissions),1);
  await page.evaluate(()=>render());
  assert.match(await page.locator('#card .result').innerText(),/答错了/,
    'Background re-render during the current visit should retain feedback');
  await page.locator('#next').click();
  await page.locator('#prev').click();
  assert.equal(await page.evaluate(()=>active),originalId);
  assert.equal(await page.locator('#card .result').count(),0,
    'Returning to an earlier question starts a new attempt');
  assert.equal(await page.locator('#card .choice.chosen').count(),0);
  assert.equal(await page.locator('#submit').isDisabled(),true);
  assert.match(await tally(page),/练习 1 次.*答对 0 次.*正确率 0%/);
  assert.equal(await page.locator('#note').inputValue(),'保留旧复盘');
  const answer=await correctLetter(page);
  await page.locator('[data-answer="'+answer+'"]').click();
  await page.locator('#submit').click();
  assert.match(await page.locator('#card .result').innerText(),/答对了/);
  assert.match(await tally(page),/练习 2 次.*答对 1 次.*正确率 50%/);
  await page.locator('#retry').click();
  assert.equal(await page.locator('#card .result').count(),0);
  assert.equal(await page.locator('#card .choice.chosen').count(),0);
  assert.match(await tally(page),/练习 2 次.*答对 1 次.*正确率 50%/);
  await page.locator('#show').click();
  assert.match(await page.locator('#card .result').innerText(),/正确答案/);
  await page.locator('[data-answer="'+answer+'"]').click();
  await page.locator('#submit').click();
  assert.match(await tally(page),/练习 3 次.*计入正确率 2 次.*答对 1 次.*正确率 50%/,
    'Reading analysis before submitting still counts as practice, but not toward accuracy');
  assert.equal(await page.evaluate(()=>state[active].practiceSubmissions),3);
  await page.locator('#academicKnowledgeMode').click();
  await page.locator('#academicPracticeMode').click();
  assert.equal(await page.locator('#card .result').count(),0);
  assert.match(await tally(page),/练习 3 次.*计入正确率 2 次.*答对 1 次.*正确率 50%/);
  assert.equal(await page.locator('#note').inputValue(),'保留旧复盘');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>devicePositionReady&&currentView==='practice'&&QUESTIONS.some(q=>q.id===active),{timeout:20000});
  assert.equal(await page.locator('#card .result').count(),0,
    'Page reload must not restore the last submitted outcome');
  assert.equal(await page.locator('#card .choice.chosen').count(),0);
  assert.match(await tally(page),/练习 3 次.*计入正确率 2 次.*答对 1 次.*正确率 50%/);
  assert.equal(await page.locator('#note').inputValue(),'保留旧复盘');
  assert.equal(await page.locator('#review').isChecked(),true);
  const back=await page.evaluate(()=>normalizeImportedRecord({
   attempts:99,selected:'D',submitted:true,revealed:true,note:'导入笔记',review:true,
   analysisOverride:'导入的解析',lastSubmittedAt:'2026-11-30T10:00:00.000Z'
  }));
  assert.equal(back.practiceAttempts,0);
  assert.equal(back.practiceCorrect,0);
  assert.equal(back.practiceSubmissions,1,'Legacy timestamp backfills a conservative minimum practice count');
  assert.equal(back.note,'导入笔记');
  assert.equal(back.analysisOverride,undefined,
   'Backup import cannot create a new protected personal analysis');
  assert.equal(back.lastSubmittedAt,'2026-11-30T10:00:00.000Z',
   'Backup import preserves the valid last-submitted timestamp');
  assert.equal(Object.hasOwn(back,'attempts'),false);
  for(const tab of ['#tabFormalPractice','#tabDataPractice']){
   await page.locator(tab).click();
   assert.equal(await page.locator('#card .result').count(),0);
   assert.match(await tally(page),/练习 0 次.*答对 0 次.*正确率 —/);
   assert.equal(await page.locator('#resumeLastPractice').count(),0,
    'A module without its own submitted answers must not inherit another module bookmark');
   const submittedId=await page.evaluate(()=>active);
   const right=await correctLetter(page);
   await page.locator('[data-answer="'+right+'"]').click();
   await page.locator('#submit').click();
   assert.match(await page.locator('#card .result').innerText(),/答对了/);
   assert.equal(await page.evaluate(()=>ExamPractice.latestSubmittedQuestion(QUESTIONS,state)?.id),submittedId,
    'The module resume target is derived only from its own submitted questions');
   assert.match(await tally(page),/练习 1 次.*计入正确率 1 次.*答对 1 次.*正确率 100%/);
   assert.equal(await page.evaluate(()=>state[active].practiceSubmissions),1);
   await page.locator('#academicKnowledgeMode').click();
   await page.locator('#academicPracticeMode').click();
   assert.equal(await page.locator('#card .result').count(),0,
     'Subject '+tab+' must reset after leaving the practice view');
  }
  await page.locator('#tabPractice').click();
  assert.match(await tally(page),/练习 3 次.*计入正确率 2 次.*答对 1 次.*正确率 50%/,
    'Subjects must retain independent, synced counters');
  assert.equal(await page.locator('#card .result').count(),0);
  const resume=await page.evaluate(()=>{
   const ordered=ExamPractice.catalogOrder(orderedQuestions());
   const target=ordered.find((q,index)=>q.id!==active&&index+1!==ExamPractice.categoryNumber(orderedQuestions(),q))||ordered.at(-1);
   const earlier=ordered.find(q=>q.id!==target.id);
   const now=Date.now();
   state[earlier.id]={...(state[earlier.id]||{}),lastSubmittedAt:new Date(now-60000).toISOString()};
   state[target.id]={...(state[target.id]||{}),lastSubmittedAt:new Date(now).toISOString()};
   persistUserState();
   const position=latestSubmittedPractice();
   active=ordered[0].id;ExamPractice.leave();render();
   return {id:target.id,positionId:position?.id,number:position?.number,
    categoryNumber:ExamPractice.categoryNumber(orderedQuestions(),target)};
  });
  assert.equal(resume.positionId,resume.id,'The newest timestamp must resolve to the intended target');
  assert.notEqual(resume.number,resume.categoryNumber,
   'The resume link must use the module-wide sequence rather than category-local numbering');
  const resumeButton=page.locator('#resumeLastPractice');
  assert.equal((await resumeButton.innerText()).replace(/\s+/g,' ').trim(),
   '第'+resume.number+'题');
  assert.equal(await resumeButton.getAttribute('aria-label'),
   '论证逻辑：上次提交第'+resume.number+'题，直接跳转');
  assert.equal(await page.evaluate(()=>ExamPractice.latestSubmittedQuestion(QUESTIONS,state)?.id),resume.id,
   'The newest submit timestamp wins over the most recently viewed question');
  await resumeButton.click();
  await page.waitForFunction(id=>active===id,resume.id);
  await page.waitForFunction(()=>document.querySelector('#card').classList.contains('resume-target-pulse'));
  assert.equal(await page.locator('#resumeLastPractice').getAttribute('title'),
   '已定位到第 '+resume.number+' 题');
  await page.evaluate(()=>document.querySelector('#card').classList.remove('resume-target-pulse'));
  await page.locator('#resumeLastPractice').click();
  await page.waitForFunction(()=>document.querySelector('#card').classList.contains('resume-target-pulse'));
  assert.equal(await page.locator('#resumeLastPractice').getAttribute('title'),
   '当前已在第 '+resume.number+' 题，已定位',
   'Clicking the resume action for the already-open question still gives visible feedback');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{active=QUESTIONS[0].id;ExamPractice.leave();render()});
  const mobileResume=await page.locator('#resumeLastPractice').evaluate(button=>({
   text:button.innerText,statsHeight:document.querySelector('#stats').getBoundingClientRect().height,
   right:button.getBoundingClientRect().right,statsRight:document.querySelector('#stats').getBoundingClientRect().right,
   scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth
  }));
  assert.match(mobileResume.text,/第\d+题/);
  assert.ok(mobileResume.statsHeight>=36&&mobileResume.statsHeight<100,
   'Mobile stats may grow to fit the resume action without taking over the page');
  assert.ok(mobileResume.right<=mobileResume.statsRight+1,'Mobile resume link stays inside the stats strip');
  assert.ok(mobileResume.scrollWidth<=mobileResume.clientWidth+1,'Resume action causes no mobile horizontal overflow');
  await page.locator('#resumeLastPractice').click();
  await page.waitForFunction(id=>active===id,resume.id);
  await page.setViewportSize({width:1280,height:900});
  await page.evaluate(()=>{
   openPractice(QUESTIONS.find(q=>q.id===active).id);
   const history=[true,false,true,true,true,false];
   state[active]={...state[active],history,historyIds:history.map((_,i)=>'test-'+i),historyTimestamps:history.map((_,i)=>new Date(Date.UTC(2026,11,1,0,0,i)).toISOString()),practiceAttempts:6,practiceCorrect:4,practiceSubmissions:6};
   ExamPractice.restart(active);render();
  });
  const trail=page.locator('#examRelatedList .exam-related-entry.active .nav-trail-bar').first();
  const segments=()=>trail.locator('i').evaluateAll(items=>items.map(el=>({correct:el.classList.contains('nav-bar-correct'),count:Number(el.style.flexGrow),width:el.getBoundingClientRect().width})));
  const firstBar=await segments();
  assert.deepEqual(firstBar.map(({correct,count})=>({correct,count})),[{correct:true,count:1},{correct:false,count:1},{correct:true,count:3},{correct:false,count:1}]);
  assert.ok(Math.abs(firstBar[2].width-3*firstBar[0].width)<.1,'Run width reflects number of attempts');
  assert.ok(Math.abs(firstBar.reduce((sum,x)=>sum+x.width,0)-36)<.1,'Chronological bar retains the original width');
  const latestAnswer=await correctLetter(page);
  await page.locator('[data-answer="'+latestAnswer+'"]').click();
  await page.locator('#submit').click();
  assert.deepEqual((await segments()).map(({correct,count})=>({correct,count})),[{correct:true,count:1},{correct:false,count:1},{correct:true,count:3},{correct:false,count:1},{correct:true,count:1}],'New correct answer appears on the right, not in the earlier green segment');
  assert.deepEqual(errors,[],'JavaScript errors while switching and submitting');
  console.log('Repeated practice Chrome regression passed: separate total submissions and accuracy counts across modules');
 }finally{await context.close();await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
