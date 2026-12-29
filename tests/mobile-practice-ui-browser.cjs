const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
  const page=await mobile.newPage();
  await page.addInitScript(()=>{
   Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
   Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});
  });
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('#card .stem').waitFor({state:'visible',timeout:20000});
  await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady);
  const shell=await page.evaluate(()=>{
   const header=document.querySelector('.academic-topbar'),tabs=document.querySelector('#mobileSubjectTabs');
   const bar=document.querySelector('.exam-practice-bar'),card=document.querySelector('#card');
   const actions=document.querySelector('.practice-actions'),submit=document.querySelector('#submit');
   const choices=document.querySelector('#card .choices'),rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}};
   return {
    headerPosition:getComputedStyle(header).position,subjectPosition:getComputedStyle(tabs).position,
    subjectDisplay:getComputedStyle(tabs).display,subjectTouch:getComputedStyle(tabs).touchAction,
    legacyTabs:getComputedStyle(document.querySelector('.site-tabs')).display,
    cloudVisible:getComputedStyle(document.querySelector('#cloudEntry')).display!=='none',
    barPosition:getComputedStyle(bar).position,barRect:rect(bar),card:rect(card),choices:rect(choices),actions:rect(actions),submit:rect(submit),
    overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
    scratchFab:getComputedStyle(document.querySelector('#openScratch')).display,
    mobileScratch:getComputedStyle(document.querySelector('#examMobileScratch')).display,
    noteHidden:document.querySelector('#personalNotePanel').hidden,
    navDisplay:getComputedStyle(document.querySelector('.practice-inline-nav')).display
   };
  });
  assert.equal(shell.headerPosition,'relative','Phone header must scroll away with the document');
  assert.equal(shell.subjectPosition,'static','Subject tabs must not remain sticky');
  assert.equal(shell.subjectDisplay,'flex','Compact subject tabs are visible');
  assert.equal(shell.subjectTouch,'pan-x','Subject tabs own horizontal scrolling');
  assert.equal(shell.legacyTabs,'none','Legacy duplicated module tabs are hidden on phones');
  assert.ok(shell.cloudVisible,'Cloud sync status remains visible in the compact header');
  assert.equal(shell.barPosition,'static','Compact library/progress toolbar scrolls naturally');
  assert.equal(shell.scratchFab,'none','The old floating scratch button must not cover the question');
  assert.notEqual(shell.mobileScratch,'none','Scratch is available from the inline action bar');
  assert.equal(shell.noteHidden,true,'Personal notes start collapsed on a new mobile question');
  assert.equal(shell.navDisplay,'none','Mobile previous/next controls are replaced by swipe navigation');
  assert.ok(shell.overflow<=1,'Mobile layout has no horizontal overflow: '+JSON.stringify(shell));
  assert.ok(shell.card.left>=11&&shell.card.right<=390,'Question card respects the 12px mobile page inset');
  assert.ok(shell.actions.top>=shell.choices.bottom-1,'The action row follows option D without overlap');
  assert.ok(shell.actions.bottom<=844,'The initial question and its action row fit the first mobile viewport: '+JSON.stringify(shell));
  await page.locator('#mobileNoteToggle').click();
  assert.equal(await page.locator('#personalNotePanel').isVisible(),true,'看笔记 expands the note panel in place');
  await page.locator('#mobileNoteToggle').click();
  assert.equal(await page.locator('#personalNotePanel').isVisible(),false,'看笔记 can collapse the note panel again');

  await page.locator('#academicKnowledgeMode').click();
  await page.waitForFunction(()=>currentView==='knowledge');
  assert.equal(await page.locator('#knowledgeView').isVisible(),true,'Knowledge mode remains available from the segmented header');
  await page.locator('#academicPracticeMode').click();
  await page.waitForFunction(()=>currentView==='practice');
  await page.locator('#mobileSubjectTabs [data-module="formal"]').click();
  await page.waitForFunction(()=>currentModule==='formal');
  assert.equal(await page.locator('#mobileSubjectTabs [data-module="formal"]').getAttribute('aria-pressed'),'true');
  await page.locator('#mobileSubjectTabs [data-module="argument"]').click();
  await page.waitForFunction(()=>currentModule==='argument');

  // A local comment reference must be enough for the comment-only filter to find its question.
  const q=await page.evaluate(()=>QUESTIONS.find(item=>item.id===active));
  await page.evaluate(({category,id})=>{
   const key='exam_practice_comments_v1:'+JSON.stringify(['guest','argument',category]);
   localStorage.setItem(key,JSON.stringify([{question_id:'mobile-comment-filter-row',category,deleted:false,
    question_refs:[{question_id:id,module:'argument'}]}]));
  },{category:q.category,id:q.id});
  await page.evaluate(()=>ExamMobileFilterController.loadComments());
  await page.locator('#examMobileFilterButton').click();
  assert.equal(await page.locator('#examFilterSheet').isVisible(),true,'筛选 opens a bottom sheet');
  assert.equal(await page.locator('#practiceView').getAttribute('inert')!==null,true,'The page behind the filter sheet is inert');
  assert.equal(await page.locator('#examFilterResume').isVisible(),false,'Continue-last appears only after at least one accepted submission');
  assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).overflowY),'hidden','The filter sheet locks background scrolling');
  await page.locator('#examFilterSheet [data-filter-key="comments"]').click();
  await page.locator('#examFilterConfirm').count().then(async count=>{
   if(!count)throw new Error('Filter confirmation control missing');
  });
  await page.locator('.exam-filter-confirm').click();
  assert.equal(await page.evaluate(()=>ExamMobileFilterController.getState().commentOnly),true,'Comment filter applies on confirmation');
  assert.equal(await page.locator('#examMobileFilterButton').evaluate(el=>el.classList.contains('has-active')),true,'Active filters show the green dot beside 筛选');
  assert.deepEqual(await page.evaluate(()=>filtered().map(item=>item.id)),[q.id],'Comment filter resolves referenced question IDs');

  await page.locator('#examMobileFilterButton').click();
  await page.locator('.exam-filter-reset').click();
  await page.locator('.exam-filter-confirm').click();
  assert.equal(await page.evaluate(()=>ExamMobileFilterController.getState().commentOnly),false,'Reset clears the comment filter');
  assert.equal(await page.locator('#examMobileFilterButton').evaluate(el=>el.classList.contains('has-active')),false,'Reset clears the active-filter dot');
  await page.locator('#card .choice').first().click();
  await page.locator('#submit').click();
  assert.equal(await page.locator('#personalNotePanel').isVisible(),true,'Submitting an answer expands the analysis/note area');
  await page.locator('#examMobileFilterButton').click();
  assert.equal(await page.locator('#examFilterResume').isVisible(),true,'Filter sheet exposes the last-submitted resume shortcut');
  await page.locator('#examFilterResume').click();
  await page.waitForFunction(id=>active===id,q.id);
  assert.equal(await page.locator('#examFilterSheet').isVisible(),false,'Resume closes the filter sheet before navigation');

  await page.locator('#examMobileScratch').click();
  assert.equal(await page.locator('#scratchOverlay').isVisible(),true,'Inline scratch control opens the existing transparent writing layer');
  await page.locator('#scratchDone').click();
  await page.locator('#examMobileLibrary').click();
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),true,'The compact catalog entry opens the full question bank');
  assert.equal(await page.locator('#practiceView').getAttribute('inert')!==null,true,'The full-bank drawer locks the underlying question page');
  await page.locator('#examDrawerClose').click();
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false,'The full-bank drawer closes without selecting a question');
  await mobile.close();

  const desktop=await browser.newContext({viewport:{width:1440,height:1000},serviceWorkers:'block'});
  const desktopPage=await desktop.newPage();
  await desktopPage.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await desktopPage.locator('#card .stem').waitFor({state:'visible',timeout:20000});
  await desktopPage.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady);
  const desktopState=await desktopPage.evaluate(()=>({
   mobileTabs:getComputedStyle(document.querySelector('#mobileSubjectTabs')).display,
   legacyTabs:getComputedStyle(document.querySelector('.site-tabs')).display,
   libraryEntry:getComputedStyle(document.querySelector('#examMobileLibrary')).display,
   mobileMetrics:getComputedStyle(document.querySelector('.exam-mobile-metrics')).display,
   noteToggle:getComputedStyle(document.querySelector('#mobileNoteToggle')).display,
   mobileScratch:getComputedStyle(document.querySelector('#examMobileScratch')).display,
   inlineNav:getComputedStyle(document.querySelector('.practice-inline-nav')).display,
   noteHidden:document.querySelector('#personalNotePanel').hidden,
   noteDisplay:getComputedStyle(document.querySelector('#personalNotePanel')).display
  }));
  assert.equal(desktopState.mobileTabs,'none','Mobile-only subject tabs do not appear on desktop');
  assert.notEqual(desktopState.legacyTabs,'none','Existing desktop module navigation remains visible');
  assert.equal(desktopState.libraryEntry,'none','Compact mobile library entry does not alter the desktop toolbar');
  assert.equal(desktopState.mobileMetrics,'none','Compact mobile metrics and filter do not alter the desktop toolbar');
  assert.equal(desktopState.noteToggle,'none','Mobile note action does not alter the desktop action row');
  assert.equal(desktopState.mobileScratch,'none','Mobile scratch action does not alter the desktop action row');
  assert.notEqual(desktopState.inlineNav,'none','Desktop previous/next controls remain visible');
  assert.equal(desktopState.noteHidden,false,'Desktop personal notes remain expanded as before');
  assert.equal(desktopState.noteDisplay,'contents','Desktop note content keeps its original flow');
  await desktop.close();
  console.log('Mobile Workspace UI: compact header, subject tabs, in-flow actions, notes, filter sheet, catalog, scratch and desktop parity OK');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
