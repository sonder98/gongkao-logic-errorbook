const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:390,height:844},
   isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
 const page=await context.newPage();
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});
  Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});
 });
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 const id=()=>page.evaluate(()=>active);
 const waitForSwitch=async before=>page.waitForFunction(previous=>active!==previous,before,{timeout:3000});
 const waitForIdle=async()=>page.waitForFunction(()=>!document.querySelector('#card')?.classList.contains('exam-swipe-moving'),null,{timeout:3000});
 const gesture=({dx,dy=0,selector='#card .stem',pinch=false})=>page.evaluate(args=>{
  const element=document.querySelector(args.selector);
  if(!element)throw Error('Touch target missing: '+args.selector);
  const t=(identifier,x,y)=>new Touch({identifier,target:element,clientX:x,clientY:y,
    screenX:x,screenY:y,pageX:x+scrollX,pageY:y+scrollY,radiusX:2,radiusY:2,force:1});
  const first=t(7,180,350),second=t(8,220,350),finish=t(7,180+args.dx,350+args.dy);
  const touch=(type,touches,changed)=>element.dispatchEvent(new TouchEvent(type,{
   bubbles:true,cancelable:true,touches,changedTouches:changed,targetTouches:touches}));
  const prevented=touch('touchstart',args.pinch?[first,second]:[first],
    args.pinch?[first,second]:[first]);
  if(!args.pinch)touch('touchmove',[finish],[finish]);
  touch('touchend',[],[finish]);
  return {prevented};
 },{dx,dy,selector,pinch});
 try{
  await page.addInitScript(()=>{Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5})});
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('#card .stem').waitFor({state:'visible',timeout:20000});
  await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady);
  assert.equal(await page.evaluate(()=>matchMedia('(pointer: coarse)').matches),true,
    'Test must emulate a coarse-touch mobile device');
  assert.match(await page.locator('meta[name=viewport]').getAttribute('content'),/maximum-scale=1/);
  assert.equal(await page.locator('#card .scratch-zone').evaluate(el=>getComputedStyle(el).touchAction),'pan-y');
  const boundary=await page.evaluate(()=>{
   const ordered=ExamPractice.catalogOrder(orderedQuestions());
   for(let i=0;i<ordered.length-1;i++){
    const current=ordered[i],next=ordered[i+1];
    const currentCategorySize=ordered.filter(q=>q.category===current.category).length;
    if(current.category!==next.category&&currentCategorySize>=2)return {from:current.id,to:next.id};
   }
   return null;
  });
  assert.ok(boundary,'A category boundary with at least two questions must exist for swipe testing');
  await page.evaluate(id=>openPractice(id),boundary.from);
  const expectedNext=boundary.to;
  const first=await id();
  assert.equal(first,boundary.from);
  const actionLayout=await page.evaluate(()=>{
   const row=document.querySelector('.practice-actions').getBoundingClientRect();
   const submit=document.querySelector('#submit').getBoundingClientRect();
   const nav=document.querySelector('.practice-inline-nav');
   const labels=[...document.querySelectorAll('.practice-action-controls .practice-action-label')]
    .filter(el=>getComputedStyle(el.parentElement).display!=='none').map(el=>el.textContent.trim());
   return {rowRight:row.right,submitRight:submit.right,navDisplay:getComputedStyle(nav).display,labels};
  });
  assert.equal(actionLayout.navDisplay,'none','Mobile removes previous/next controls in favor of swipe navigation');
  assert.ok(actionLayout.submitRight>=actionLayout.rowRight-2,'The submit action stays at the right edge of the inline action row');
  assert.ok(['看笔记','收藏','重点','草稿','提交'].every(label=>actionLayout.labels.includes(label)),'The mobile action row exposes note, bookmark, important, scratch and submit actions');
  await gesture({dx:-125,dy:8,selector:'#card .choice .letter'});
  const duringSwipe=await page.locator('#card').evaluate(el=>({active:el.classList.contains('exam-swipe-moving'),transform:el.style.transform}));
  assert.ok(duringSwipe.active&&duringSwipe.transform.includes('translate3d'),'Answer-card swipe gives immediate visual feedback');
  await waitForSwitch(first);
  await waitForIdle();
  assert.equal(await id(),expectedNext,'Left swipe advances across the category boundary into the next knowledge point');
  assert.equal(await page.locator('#card .choice.chosen').count(),0,'Answer swipe cannot select a choice');
  const second=await id();
  await gesture({dx:92,dy:5,selector:'#card .choice span:last-child'});
  await waitForSwitch(second);
  await waitForIdle();
  assert.equal(await id(),first,'Right swipe returns across the category boundary to the previous question');
  await page.locator('#card .choice').first().click();
  assert.equal(await page.locator('#card .choice.chosen').count(),1,'Normal answer tap still selects an option');
  await page.locator('#submit').click();
  assert.equal(await page.locator('#card .choice').first().evaluate(el=>getComputedStyle(el).pointerEvents),
   'none','Disabled submitted options let touches reach their row on iOS');
  const afterSubmit=await id();
  await gesture({dx:-88,dy:3,selector:'#card .choices'});
  await waitForSwitch(afterSubmit);
  await waitForIdle();
  const afterSubmittedSwipe=await id();
  await gesture({dx:88,dy:3,selector:'#card .choices'});
  await waitForSwitch(afterSubmittedSwipe);
  await waitForIdle();
  assert.equal(await id(),first,'Completed exercise still permits swiping back');

  await gesture({dx:-55,dy:4});
  assert.equal(await id(),first,'Short horizontal drag must not change questions');
  await gesture({dx:-135,dy:170});
  assert.equal(await id(),first,'Diagonal vertical reading must not navigate');
  await gesture({dx:-130,dy:2,selector:'#note'});
  assert.equal(await id(),first,'Swipe inside textarea must not navigate');
  const multitouch=await gesture({dx:-170,pinch:true});
  assert.equal(multitouch.prevented,false,'Two-finger touch is cancelled on an active study page');
  assert.equal(await id(),first,'Two-finger gesture must not change questions');
  const pinchPrevented=await page.locator('#card .stem').evaluate(el=>{
   const e=new Event('gesturestart',{bubbles:true,cancelable:true});
   el.dispatchEvent(e);return e.defaultPrevented;
  });
  assert.equal(pinchPrevented,true,'Practice-view WebKit pinch gesture is requested to be blocked');
  await page.locator('#examMobileScratch').click();
  const openId=await id();
  await gesture({dx:-140,dy:3});
  assert.equal(await id(),openId,'Pencil overlay blocks swipe page navigation');
  await page.locator('#scratchDone').click();
  await page.locator('#examMobileLibrary').click();
  await gesture({dx:-130,dy:0});
  assert.equal(await id(),openId,'Full question bank drawer blocks swipe navigation');
  await page.locator('#examDrawerClose').click();
  await gesture({dx:-130,dy:2});
  await waitForSwitch(openId);
  await waitForIdle();
  assert.notEqual(await id(),openId,'Swipe navigation works again after closing drawer');
  await page.locator('#academicKnowledgeMode').click();
  const knowledgeId=await id();
  await gesture({dx:-130,dy:0});
  assert.equal(await id(),knowledgeId,'Knowledge section must not be a swipe-to-question surface');
  await page.locator('#academicPracticeMode').click();
  await page.setViewportSize({width:1024,height:768});
  await page.locator('#card .stem').waitFor();
  const tabletStart=await id();
  await gesture({dx:84,dy:8,selector:'#card .choice'});
  await waitForSwitch(tabletStart);
  await waitForIdle();
  assert.notEqual(await id(),tabletStart,'iPad-sized viewport accepts 84px swipe from answer card');
  // The status bar overlays the full-bleed iOS PWA. Simulate a nonzero
  // safe-area inset (desktop mobile emulation exposes zero by default).
  await page.setViewportSize({width:390,height:844});
  for(const moduleTab of ['argument','formal','data']){
   await page.locator('#mobileSubjectTabs [data-module="'+moduleTab+'"]').click();
   await page.locator('#card .choice').first().waitFor({state:'visible'});
   if(moduleTab==='data'){
    const order=await page.evaluate(()=>{
     const m=document.querySelector('#card .da-material-column').getBoundingClientRect();
     const q=document.querySelector('#card .da-question-column').getBoundingClientRect();
     return {materialBottom:m.bottom,questionTop:q.top};
    });
    assert.ok(order.materialBottom<=order.questionTop,'Phone reads complete material before question');
   }
   await page.locator('#card .choice').first().click();
   const before=await id();
   await page.locator('#examMobileLibrary').click();
   await page.locator('#examLibraryDrawer').evaluate(el=>el.style.setProperty('--exam-drawer-safe-top','59px'));
   const drawer=page.locator('#examLibraryDrawer');
   const pane=drawer.locator('.exam-drawer-content');
   await pane.evaluate(el=>el.scrollTop=el.scrollHeight);
   const close=page.locator('#examDrawerClose');
   const geometry=await close.evaluate(el=>{
    const r=el.getBoundingClientRect();
    return {top:r.top,bottom:r.bottom,w:r.width,h:r.height,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};
   });
   assert.ok(geometry.top>=59&&geometry.bottom<=844&&geometry.w>=44&&geometry.h>=44&&geometry.hit,
    'Close remains visible and tappable below iOS status bar while catalog scrolls: '+JSON.stringify(geometry));
   await close.tap();
   assert.equal(await drawer.isVisible(),false,'Close without selecting another question');
   assert.equal(await id(),before,'Closing library preserves current question');
   assert.equal(await page.locator('#card .choice.chosen').count(),1,'Closing library preserves current selection');
   assert.equal(await page.locator('#practiceView').evaluate(el=>el.inert),false,'Reading restored after close');
  }
  assert.deepEqual(errors,[],'No JavaScript runtime errors in touch handling');
  console.log('Mobile + iPad gesture regression: swipes, vertical reading, pinch, Pencil, drawer, notes OK');
 }finally{await context.close();await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
