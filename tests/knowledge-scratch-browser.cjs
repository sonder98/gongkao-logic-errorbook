const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  for(const device of [
   {name:'iPad',viewport:{width:1024,height:768}},
   {name:'phone',viewport:{width:390,height:844}}
  ]){
   const context=await browser.newContext({
    viewport:device.viewport,isMobile:true,hasTouch:true,serviceWorkers:'block'
   });
   const page=await context.newPage(),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   const readInk=async()=>page.evaluate(()=>Object.fromEntries(
    Object.keys(localStorage).filter(k=>k.startsWith('exam_scratch_v1:'))
     .map(k=>[k,JSON.parse(localStorage.getItem(k)||'[]')])
   ));
   const pen=async(pointerType,pointerId)=>page.evaluate(({pointerType,pointerId})=>{
    const canvas=document.getElementById('scratchCanvas'),rect=canvas.getBoundingClientRect();
    const send=(name,x,y)=>canvas.dispatchEvent(new PointerEvent(name,{
     bubbles:true,cancelable:true,pointerType,pointerId,isPrimary:true,
     button:0,clientX:rect.x+x,clientY:rect.y+y
    }));
    send('pointerdown',Math.min(150,rect.width-50),190);
    send('pointermove',Math.min(190,rect.width-15),235);
    send('pointerup',Math.min(190,rect.width-15),235);
   },{pointerType,pointerId});
   try{
    await page.addInitScript(()=>{Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5})});
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady);
    await page.evaluate(()=>{
     activateModule('data');
     openKnowledge('data-topic-course-07-fraction-mix');
    });
    await page.locator('#knowledgeCard .kb-heading').waitFor({state:'visible'});
    assert.equal(await page.locator('#openKnowledgeScratch').isVisible(),true,
     device.name+': knowledge has a floating Pencil entry');
    assert.equal(await page.locator('#openScratch').isVisible(),false);
    assert.equal(await page.locator('#scratchOverlay').isVisible(),false);
    const lessonKey='exam_scratch_v1:guest:knowledge:data:data-topic-course-07-fraction-mix';
    await page.locator('#openKnowledgeScratch').click();
    assert.equal(await page.locator('#scratchOverlay').isVisible(),true);
    const geometry=await page.locator('#scratchCanvas').evaluate(el=>{
     const r=el.getBoundingClientRect();
     return {x:r.x,y:r.y,width:r.width,height:r.height,vw:innerWidth,vh:innerHeight};
    });
    assert.ok(Math.abs(geometry.x)<1&&Math.abs(geometry.y)<1&&
     Math.abs(geometry.width-geometry.vw)<2&&Math.abs(geometry.height-geometry.vh)<2,
     device.name+': full-screen shield '+JSON.stringify(geometry));
    assert.equal(await page.evaluate(()=>document.elementFromPoint(15,25)?.id),'scratchCanvas',
     device.name+': Pencil shield covers app header and navigation');
    const probe=()=>page.evaluate(()=>{
     const canvas=document.getElementById('scratchCanvas');
     const fire=(el,type)=>!el.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}));
     return {active:document.documentElement.classList.contains('scratch-session-active'),
      canvas: getComputedStyle(canvas).userSelect,
      launcher:getComputedStyle(document.getElementById('openKnowledgeScratch')).userSelect,
      context:fire(document.getElementById('openKnowledgeScratch'),'contextmenu'),
      select:fire(canvas,'selectstart'),touch:fire(canvas,'touchstart'),
      toolbar:fire(document.getElementById('scratchMode'),'touchstart')};
    });
    assert.deepEqual(await probe(),{active:true,canvas:'none',launcher:'none',context:true,select:true,touch:true,toolbar:false});
    await pen('touch',301);
    assert.equal((await readInk())[lessonKey],undefined,'Finger must not draw on knowledge');
    await pen('pen',302);
    let ink=await readInk();
    assert.equal(ink[lessonKey].length,1,'Pencil stroke stored per lesson');
    assert.equal(ink[lessonKey][0].origin.length,4);
    assert.equal(ink[lessonKey][0].anchor,'viewport','Lesson stroke anchored to viewport');
    const inkAt=()=>page.evaluate(()=>document.getElementById('scratchCanvas')
     .getContext('2d').getImageData(170,212,1,1).data[3]);
    await page.waitForFunction(()=>document.getElementById('scratchCanvas')
     .getContext('2d').getImageData(170,212,1,1).data[3]>0);
    assert.ok(await inkAt()>0,'Pencil ink is visible before reading scroll');
    assert.equal(await page.locator('#scratchUndo').isEnabled(),true);
    await page.evaluate(()=>renderKnowledge());
    assert.equal(await page.locator('#scratchOverlay').isVisible(),true,
     'Same-lesson rerender keeps writing open');
    ink=await readInk();
    assert.equal(ink[lessonKey].length,1,'Rerender keeps ink');

    await page.locator('#scratchMode').click();
    assert.equal(await page.locator('#scratchOverlay').evaluate(el=>el.classList.contains('is-scrolling')),true);
    assert.equal((await probe()).touch,false,'Scroll mode permits native touch events');
    assert.equal((await probe()).context,true,'Scroll mode still suppresses callouts');
    const before=await page.evaluate(()=>scrollY);
    await page.mouse.move(device.viewport.width/2,device.viewport.height-100);
    await page.mouse.wheel(0,360);
    await page.waitForTimeout(180);
    assert.ok(await page.evaluate(()=>scrollY)>=before,'Reading scroll remains usable');
    assert.ok(await inkAt()>0,
     device.name+': existing ink stays at the same viewport position while only the page scrolls');
    await page.locator('#scratchMode').click();
    await page.locator('#scratchUndo').click();
    assert.equal((await readInk())[lessonKey],undefined,'Undo removes the last lesson stroke');
    await pen('pen',303);
    assert.equal((await readInk())[lessonKey].length,1);
    await page.locator('#openKnowledgeScratch').click();
    assert.equal(await page.locator('#scratchOverlay').isVisible(),false);
    await page.locator('#openKnowledgeScratch').click();
    assert.equal(await page.locator('#scratchUndo').isEnabled(),true,'Reopen restores saved ink');
    await page.locator('#scratchDone').click();

    assert.equal((await probe()).active,false,'Closing releases document selection guard');
    assert.equal((await probe()).context,false,'Normal context menu behavior is restored');
    // Moving between topics must close the shield, and preserve each topic's ink.
    await page.evaluate(()=>openKnowledge('data-topic-course-05-growth-decomposition'));
    assert.equal(await page.locator('#scratchOverlay').isVisible(),false);
    await page.locator('#openKnowledgeScratch').click();
    assert.equal(await page.locator('#scratchUndo').isEnabled(),false,'Other lesson has no ink');
    await pen('pen',304);
    const secondKey='exam_scratch_v1:guest:knowledge:data:data-topic-course-05-growth-decomposition';
    assert.equal((await readInk())[secondKey].length,1);
    await page.evaluate(()=>openKnowledge('data-topic-course-07-fraction-mix'));
    assert.equal(await page.locator('#scratchOverlay').isVisible(),false);
    await page.locator('#openKnowledgeScratch').click();
    assert.equal(await page.locator('#scratchUndo').isEnabled(),true,'Return to lesson restores ink');
    await page.locator('#scratchDone').click();

    // All three knowledge modules expose the same controls and independent keys.
    for(const module of ['formal','argument']){
     await page.evaluate(module=>{activateModule(module);switchView('knowledge')},module);
     assert.equal(await page.locator('#openKnowledgeScratch').isVisible(),true,
      module+' knowledge entry is available');
     await page.locator('#openKnowledgeScratch').click();
     assert.equal(await page.locator('#scratchOverlay').isVisible(),true);
     assert.equal(await page.locator('#scratchUndo').isEnabled(),false,
      module+' lesson has independent ink');
     await page.locator('#scratchClear').click();
     await page.locator('#scratchDone').click();
    }
    await page.evaluate(()=>switchView('practice'));
    await page.locator('#card .stem').waitFor({state:'visible',timeout:10000});
    assert.equal(await page.locator('#scratchOverlay').isVisible(),false,
     'Leaving knowledge closes drawing shield');
    assert.equal(await page.locator('#openKnowledgeScratch').isVisible(),false);
    const practiceScratch=device.name==='phone'?'#examMobileScratch':'#openScratch';
    assert.equal(await page.locator(practiceScratch).isVisible(),true,
     'The practice Pencil entry remains available in each responsive layout');
    await page.locator(practiceScratch).click();
    await pen('pen',305);
    const practiceId=await page.evaluate(()=>active);
    assert.equal((await readInk())['exam_scratch_v1:guest:'+practiceId].length,1,
     'Practice retains original storage format');
    assert.equal((await readInk())[lessonKey].length,1,'Practice never overwrites knowledge ink');
    await page.locator('#scratchDone').click();

    if(device.name==='phone'){
     await page.evaluate(()=>{activateModule('data');switchView('knowledge')});
     const directory=page.locator('#knowledgeDirectoryFab');
     const scratch=page.locator('#openKnowledgeScratch');
     assert.ok(await directory.isVisible());
     const [d,s]=await Promise.all([directory.boundingBox(),scratch.boundingBox()]);
     assert.ok(d.x+d.width<=s.x-7,'Phone directory and Pencil buttons do not overlap');
     await directory.click();
     assert.equal(await page.locator('#knowledgeDirectorySheet').isVisible(),true);
     await page.locator('#knowledgeDirectoryClose').click();
     await page.waitForTimeout(260);
     assert.equal(await page.locator('#knowledgeDirectorySheet').isVisible(),false);
    }
    assert.deepEqual(errors,[],device.name+' has no JavaScript errors');
   }finally{await context.close()}
  }
  console.log('Knowledge Pencil: iPad + phone, 3 subjects, full-screen shield, ink isolation, scroll, undo, practice and directory OK');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
