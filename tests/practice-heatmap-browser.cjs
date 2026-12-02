const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:8000/';
const modules=[
 {tab:'tabPractice',name:'argument'},
 {tab:'tabFormalPractice',name:'formal'},
 {tab:'tabDataPractice',name:'data'},
 {tab:'tabVerbalPractice',name:'verbal'}
];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady,null,{timeout:30000});
  for(const module of modules){
   await page.locator('#'+module.tab).click();
   await page.waitForFunction(name=>currentModule===name,module.name);
   const seeded=await page.evaluate(()=>{
    const questions=QUESTIONS.slice(0,5),counts=[0,1,2,4,7];
    const items=questions.map((q,index)=>{
     const total=counts[index],attempts=index===1?0:Math.min(total,2);
     const row={...(state[q.id]||{}),wrong:index===3,review:index===2||index===3,
      practiceSubmissions:total,practiceAttempts:attempts,
      practiceCorrect:attempts?Math.min(attempts,index===3?1:attempts):0};
     if(total)row.lastSubmittedAt=new Date(Date.now()-((5-index)*1000)).toISOString();
     else delete row.lastSubmittedAt;
     state[q.id]=row;
     if(index===4)q.important=true;
     return {id:q.id,heat:index,key:currentModule==='data'?q.knowledgeNodeId:q.category};
    });
    active=QUESTIONS.length>6?QUESTIONS[6].id:QUESTIONS[QUESTIONS.length-1].id;
    ExamPractice.leave();persistUserState();render();
    return items;
   });
   await page.waitForFunction(()=>document.querySelectorAll('#questionList .nav-item[data-id]').length>0);
   const source=await page.evaluate(items=>items.map(item=>{
    const el=document.querySelector('#questionList .nav-item[data-id="'+item.id+'"]');
    return {id:item.id,heat:el?.dataset.practiceHeat,className:el?.className,
     aria:el?.getAttribute('aria-label'),background:el?getComputedStyle(el).backgroundColor:null,
     status:el?.querySelector('.nav-status')?.textContent,statusClass:el?.querySelector('.nav-status')?.className,
     review:!!el?.querySelector('.nav-review-mark svg'),important:!!el?.querySelector('.nav-pin:not(.nav-review-mark)')};
   }),seeded);
   assert.deepEqual(source.map(x=>Number(x.heat)),[0,1,2,3,4],module.name+' source navigation keeps all five heat levels');
   assert.ok(source.every(x=>x.className.includes('practice-heat-')),module.name+' has heat classes');
   assert.ok(source[1].aria.includes('练习热度：初练'),module.name+' announces heat accessibly');
   assert.deepEqual(source.map(x=>x.status),['','·','•','•','•'],module.name+' uniform status marks');
   assert.deepEqual(source.map(x=>x.review),[false,false,true,true,false],module.name+' independent review bookmarks');
   assert.ok(source[2].statusClass.includes('correct')&&source[3].statusClass.includes('incorrect'),module.name+' review preserves correct/wrong marks');
   assert.ok(source[4].important&&source[3].aria.includes('答错')&&source[3].aria.includes('待复习'),module.name+' independent important and accessible review status');
   assert.notEqual(source[1].background,source[4].background,module.name+' heat levels use visibly different colors');
   const stats=await page.locator('#stats .practice-pill').first().getAttribute('aria-label');
   assert.match(stats,/已练题数 4\s*\//,module.name+' counts accepted submissions, including a submission after viewing analysis');
   const legend=page.locator('#examPracticeSide .exam-number-legend');
   assert.equal(await legend.isVisible(),true,module.name+' desktop legend is visible in list and grid modes');
   const legendText=await legend.innerText();
   assert.match(legendText,/练习热度[\s\S]*未练习[\s\S]*初练[\s\S]*复练[\s\S]*多次[\s\S]*高频/);
   assert.match(legendText,/答对[\s\S]*答错[\s\S]*待复习[\s\S]*重点题/);
   assert.ok(!legendText.includes('盲练'),'User-facing legend uses plain practice terminology');
   for(const item of seeded){
    await page.evaluate(key=>{
     const toggle=[...document.querySelectorAll('#examRelatedList .exam-category-toggle')].find(el=>el.dataset.category===key);
     if(toggle&&toggle.getAttribute('aria-expanded')!=='true')toggle.click();
    },item.key);
    const entry=page.locator('#examRelatedList .exam-related-entry[data-question-id="'+item.id+'"]');
    await entry.waitFor({state:'visible'});
    assert.ok((await entry.getAttribute('class')).includes('practice-heat-'+item.heat),
     module.name+' desktop directory clone preserves heat for '+item.id);
    const expected=source[item.heat];
    assert.equal(await entry.locator('.nav-review-mark svg').count(),Number(expected.review));
    assert.equal(await entry.locator('.nav-status').textContent(),expected.status);
    if(expected.status==='')assert.equal(await entry.locator('.nav-status').isVisible(),false);
    if(expected.review){
     assert.equal(await entry.locator('.nav-review-mark').isVisible(),true);
     assert.equal(await entry.locator('.nav-review-mark').evaluate(el=>getComputedStyle(el).color),'rgb(55, 100, 72)');
     assert.equal(await entry.locator('.nav-status').evaluate(el=>getComputedStyle(el).color),item.heat===2?'rgb(22, 128, 97)':'rgb(179, 66, 66)');
    }
   }
   if(module.name==='data'||module.name==='verbal')
    assert.ok(await page.locator('#questionList').evaluate(el=>el.classList.contains('exam-number-grid')),
     module.name+' retains the number grid');
   else
    assert.ok(!(await page.locator('#questionList').evaluate(el=>el.classList.contains('exam-number-grid'))),
     module.name+' retains the title list');
  }
  await page.setViewportSize({width:390,height:844});
  for(const module of modules){
   await page.locator('#'+module.tab).click();
   await page.waitForFunction(name=>currentModule===name,module.name);
   await page.locator('#examMobileLibrary').click();
   assert.equal(await page.locator('#examLibraryDrawer').isVisible(),true,module.name+' mobile question drawer opens');
   assert.equal(await page.locator('#examLibraryDrawer .exam-number-legend').isVisible(),true,
    module.name+' mobile legend is visible');
   const item=page.locator('#questionList .nav-item[data-id]').first();
   assert.ok(await item.getAttribute('data-practice-heat')!==null,module.name+' mobile list carries heat metadata');
   for(const kind of ['correct','incorrect']){
    const marked=page.locator('#questionList .nav-item:has(.nav-review-mark):has(.nav-status.'+kind+')').first();
    assert.equal(await marked.locator('.nav-review-mark svg').isVisible(),true,module.name+' mobile review bookmark '+kind);
    assert.equal(await marked.locator('.nav-status').isVisible(),true,module.name+' mobile independent result '+kind);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),
    module.name+' mobile layout has no horizontal overflow');
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false);
  }
  assert.deepEqual(errors,[],'No browser errors during practice heatmap navigation');
  console.log('Practice heatmap browser regression: four modules, list/grid, desktop/mobile, legends and accessibility OK');
 }finally{await context.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
