const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:8000/';
const modules=[
 {tab:'tabPractice',mobile:'argument',name:'argument'},
 {tab:'tabFormalPractice',mobile:'formal',name:'formal'},
 {tab:'tabDataPractice',mobile:'data',name:'data'},
 {tab:'tabVerbalPractice',mobile:'verbal',name:'verbal'}
];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady,null,{timeout:30000});
  const seededByModule={};
  for(const module of modules){
   await page.locator('#'+module.tab).click();
   await page.waitForFunction(name=>currentModule===name,module.name);
   const seeded=await page.evaluate(()=>{
    const specs=[
     {history:[],attempts:0,correct:0,submissions:0,review:false,wrong:false,star:false},
     {history:[true],attempts:1,correct:1,submissions:1,review:false,wrong:false,star:false},
     {history:[true,false],attempts:2,correct:1,submissions:2,review:true,wrong:true,star:false},
     {history:[true,false,true,false,true],attempts:5,correct:3,submissions:6,review:true,wrong:true,star:false,personalStar:true},
     {history:[true,false,true,true,false,true],attempts:6,correct:4,submissions:7,review:false,wrong:false,star:true,personalStar:false},
     {history:null,attempts:10,correct:7,submissions:12,review:true,wrong:false,star:false}
    ];
    const questions=QUESTIONS.slice(0,specs.length);
    const items=questions.map((q,index)=>{
     const spec=specs[index],row={...(state[q.id]||{}),wrong:spec.wrong,review:spec.review,personalImportant:spec.personalStar===true,
      practiceSubmissions:spec.submissions,practiceAttempts:spec.attempts,practiceCorrect:spec.correct};
     if(spec.history){
      row.history=spec.history.slice();
      row.historyTimestamps=spec.history.map((_,i)=>new Date(Date.UTC(2026,11,3,10,0,i)).toISOString());
      row.historyIds=spec.history.map((_,i)=>'browser-'+currentModule+'-'+index+'-'+i);
     }else{
      delete row.history;delete row.historyTimestamps;delete row.historyIds;
     }
     state[q.id]=row;
     q.important=spec.star;
     let key=currentModule==='data'?q.knowledgeNodeId:q.category,sectionId=null;
     if(currentModule==='argument'){
      sectionId=KNOWLEDGE.sections.find(section=>section.topics.some(topic=>section.title+'-'+topic.title===q.category))?.id||null;
     }else if(currentModule==='formal'){
      const section=KNOWLEDGE.sections.find(section=>section.topics.some(topic=>topic.questionIds?.includes(q.id)));
      sectionId=section?.id||null;
      key=section?.topics.find(topic=>topic.questionIds?.includes(q.id))?.id||q.category;
     }
     return {id:q.id,index,key,sectionId};
    });
    active=questions[4].id;
    ExamPractice.leave();persistUserState();render();
    return items;
   });
   seededByModule[module.name]=seeded;
   await page.waitForFunction(()=>document.querySelectorAll('#questionList .nav-item[data-id]').length>0);
   const source=await page.evaluate(items=>items.map(item=>{
    const el=document.querySelector('#questionList .nav-item[data-id="'+item.id+'"]');
    const trail=el?.querySelector('.nav-trail');
    return {
     id:item.id,index:item.index,className:el?.className,aria:el?.getAttribute('aria-label'),
     title:el?.getAttribute('title'),historyCount:Number(el?.dataset.historyCount||0),
     dots:el?.querySelectorAll('.nav-dot').length,trailMode:trail?.classList.contains('nav-trail-dots')?'dots':trail?.classList.contains('nav-trail-bar')?'bar':'none',
     summary:el?.querySelector('.nav-summary')?.textContent||'',
     summaryVisible:!!el?.querySelector('.nav-summary')&&getComputedStyle(el.querySelector('.nav-summary')).display!=='none',
     star:!!el?.querySelector('.nav-star'),personalImportant:state[item.id]?.personalImportant===true,curatedImportant:QUESTIONS.find(q=>q.id===item.id)?.important===true,starColor:el?.querySelector('.nav-star')?getComputedStyle(el.querySelector('.nav-star')).color:null,
     fold:!!el?.querySelector('.nav-review-fold'),
     foldColor:el?.querySelector('.nav-review-fold')?getComputedStyle(el.querySelector('.nav-review-fold')).borderTopColor:null,
     reviewColor:el?.querySelector('.nav-review-mark')?getComputedStyle(el.querySelector('.nav-review-mark')).color:null,
     review:!!el?.querySelector('.nav-review-mark svg'),
     greenDot:el?.querySelector('.nav-dot.correct')?getComputedStyle(el.querySelector('.nav-dot.correct')).backgroundColor:null,
     redDot:el?.querySelector('.nav-dot.incorrect')?getComputedStyle(el.querySelector('.nav-dot.incorrect')).backgroundColor:null,
     barWidth:trail?getComputedStyle(trail).width:null,
     background:el?getComputedStyle(el).backgroundColor:null,
     borderWidth:el?getComputedStyle(el).borderTopWidth:null,
     tileWidth:el?el.getBoundingClientRect().width:0,tileHeight:el?el.getBoundingClientRect().height:0
    };
   }),seeded);
   assert.deepEqual(source.map(x=>x.historyCount),[0,1,2,5,6,0],module.name+' tracks only known post-upgrade attempts');
   assert.deepEqual(source.map(x=>x.trailMode),['none','dots','dots','dots','bar','none'],module.name+' uses none/dots/bar at the required thresholds');
   assert.deepEqual(source.map(x=>x.dots),[0,1,2,5,0,0],module.name+' renders the chronological result dots');
   assert.equal(source[2].redDot,'rgb(192, 72, 72)',module.name+' wrong result uses the specified red');
   assert.equal(source[1].greenDot,'rgb(46, 125, 91)',module.name+' correct result uses the specified green');
   assert.equal(source[4].barWidth,'36px',module.name+' accuracy bar has the required width');
   assert.equal(source[4].summary,'4/6 · 67%',module.name+' summary shows the cumulative accuracy');
   assert.equal(source[4].background,'rgb(232, 240, 235)',module.name+' selected grid tile uses the specified background');
    assert.equal(source[4].borderWidth,'2px',module.name+' selected grid tile uses a 2px border');
   assert.ok(source[4].title.includes('已提交7次')&&source[4].title.includes('计入正确率6次')&&source[4].title.includes('对 4 / 错 2'),
    module.name+' tooltip distinguishes all accepted submissions from counted attempts');
   assert.equal(source[5].summary,'7/10 · 70%',module.name+' legacy aggregate remains visible without fabricated dots');
   assert.ok(source[5].title.includes('逐次轨迹仅从本次升级后开始记录'),module.name+' legacy history limitation is explicit');
   assert.ok(source[4].star&&source[4].starColor==='rgb(168, 123, 45)'&&source[4].curatedImportant,module.name+' curated important marker uses the gold token');
    assert.ok(source[3].star&&source[3].personalImportant&&!source[3].curatedImportant,module.name+' personal important mark uses the shared star metadata without mutating question data');
   assert.ok(source[2].fold&&source[2].foldColor==='rgb(47, 82, 62)',module.name+' review corner uses the deep green token');
   assert.ok(source[3].review&&source[3].title.includes('待复习'),module.name+' review flag remains independent of result history');
   assert.ok(source.every(x=>!x.className.includes('practice-heat-')),module.name+' removes the old heat-level backgrounds');
   const legend=page.locator('#examPracticeSide .exam-number-legend');
   assert.equal(await legend.isVisible(),true,module.name+' status legend is visible');
   const legendText=await legend.innerText();
   assert.ok(['答对','答错','待复习','重点题'].every(label=>legendText.includes(label)),'Legend includes both answer outcomes and manual markers');
   assert.ok(legendText.includes('1–5次：逐次圆点')&&legendText.includes('6次及以上：对错轨迹条（左早右近）'),'Legend explains both history display thresholds');
   for(const item of seeded){
    if(item.sectionId){
     const sectionToggle=page.locator('[data-taxonomy-section="'+item.sectionId+'"]');
     if(await sectionToggle.getAttribute('aria-expanded')!=='true')await sectionToggle.click();
    }
    const categoryToggle=page.locator('#examRelatedList .exam-category-toggle[data-category='+JSON.stringify(item.key)+']');
    if(await categoryToggle.count()&&await categoryToggle.getAttribute('aria-expanded')!=='true')await categoryToggle.click();
    const entry=page.locator('#examRelatedList .exam-related-entry[data-question-id="'+item.id+'"]');
    await entry.waitFor({state:'visible'});
    assert.equal(await entry.evaluate(el=>el.parentElement.classList.contains('exam-number-grid')),true,
     module.name+' desktop directory uses the shared grid');
    assert.match(await entry.locator('.exam-related-title').innerText(),/^\d{2,}$/);
    assert.equal(await entry.locator('.exam-related-number').count(),0);
    if(item.index===3)assert.equal(await entry.locator('.nav-star').count(),1,module.name+' directory clone preserves a personal important mark');
    if(item.index===4){
     assert.equal(await entry.locator('.nav-trail-bar').count(),1,module.name+' directory clone preserves the accuracy bar');
     assert.deepEqual(await entry.locator('.nav-trail-bar i').evaluateAll(items=>items.map(el=>[el.classList.contains('nav-bar-correct'),Number(el.style.flexGrow)])),[[true,1],[false,1],[true,2],[false,1],[true,1]],module.name+' desktop trajectory preserves chronological runs');
     assert.equal(await entry.locator('.nav-summary').textContent(),'4/6 · 67%');
     assert.equal(await entry.locator('.nav-star').count(),1);
    }
    if(item.index===5){
     assert.equal(await entry.locator('.nav-trail').count(),0,module.name+' legacy aggregate does not invent a trajectory');
     assert.equal(await entry.locator('.nav-summary').textContent(),'7/10 · 70%');
    }
    if(item.index===3)assert.equal(await entry.locator('.nav-review-fold').isVisible(),true);
   }
   assert.ok(await page.locator('#questionList').evaluate(el=>el.classList.contains('exam-number-grid')),
    module.name+' uses the number grid');
  }
  await page.setViewportSize({width:390,height:844});
  for(const module of modules){
   await page.locator('#mobileSubjectTabs [data-module="'+module.mobile+'"]').click();
   await page.waitForFunction(name=>currentModule===name,module.name);
   await page.locator('#examMobileLibrary').click();
   assert.equal(await page.locator('#examLibraryDrawer').isVisible(),true,module.name+' mobile question drawer opens');
   assert.equal(await page.locator('#examLibraryDrawer .exam-number-legend').isVisible(),true,module.name+' mobile status legend is visible');
   assert.equal(await page.locator('#questionList').evaluate(el=>el.classList.contains('exam-number-grid')),true,
    module.name+' mobile drawer uses the shared grid');
   const tile=await page.locator('#questionList .nav-item[data-id="'+seededByModule[module.name][4].id+'"]').boundingBox();
    assert.ok(tile&&tile.width>=56&&Math.abs(tile.width-tile.height)<1,module.name+' mobile grid tile stays square and at least 56px');
   assert.ok((await page.locator('#questionList .nav-title').allTextContents()).every(label=>/^\d{2,}$/.test(label)));
   assert.equal(await page.locator('#questionList .nav-index').count(),0);
   const bar=page.locator('#questionList .nav-item[data-id="'+seededByModule[module.name][4].id+'"] .nav-trail-bar');
   assert.deepEqual(await bar.locator('i').evaluateAll(items=>items.map(el=>[el.classList.contains('nav-bar-correct'),Number(el.style.flexGrow)])),[[true,1],[false,1],[true,2],[false,1],[true,1]],module.name+' mobile trajectory preserves chronological runs');
   const one=page.locator('#questionList .nav-item[data-id="'+seededByModule[module.name][1].id+'"]');
   assert.equal(await one.locator('.nav-trail-dots .nav-dot').count(),1,module.name+' mobile drawer renders single-attempt dot');
   const personalStar=page.locator('#questionList .nav-item[data-id="'+seededByModule[module.name][3].id+'"]');
   assert.equal(await personalStar.locator('.nav-star').count(),1,module.name+' mobile drawer renders the user-defined important star');
   const review=page.locator('#questionList .nav-item[data-id="'+seededByModule[module.name][2].id+'"]');
   assert.equal(await review.locator('.nav-review-fold').isVisible(),true,module.name+' mobile review uses a folded corner');
   assert.equal(await review.locator('.nav-review-mark svg').isVisible(),false,module.name+' mobile grid hides the list bookmark');
   const legacy=page.locator('#questionList .nav-item[data-id="'+seededByModule[module.name][5].id+'"]');
   assert.equal(await legacy.locator('.nav-trail').count(),0,module.name+' mobile legacy data has no fabricated history');
   assert.equal(await legacy.locator('.nav-summary').textContent(),'7/10 · 70%');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),
    module.name+' mobile layout has no horizontal overflow');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false);
  }
  assert.deepEqual(errors,[],'No browser errors during question-status navigation');
  console.log('Question navigation status browser regression: four modules, shared numeric grids, history thresholds, legacy records, desktop/mobile and accessibility OK');
 }finally{await context.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
