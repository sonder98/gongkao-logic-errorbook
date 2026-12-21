const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const book=require('../data/figure/figure-knowledge.json');
const url=process.env.TEST_URL||'http://127.0.0.1:8000/';
const topics=book.sections[0].topics;

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width<800,hasTouch:width<800,serviceWorkers:'block'});
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url+'#figure/knowledge/'+topics[0].id,{waitUntil:'domcontentloaded'});
   await page.locator('#tabFigureKnowledge[aria-selected="true"]').waitFor();
   assert.equal(await page.locator('#knowledgeCard .kb-breadcrumb').innerText(),book.sections[0].title);
   for(const [index,topic] of topics.entries()){
    const card=page.locator('#knowledgeCard');
    assert.equal(await card.locator('.kb-heading').innerText(),topic.title);
    const figures=card.locator('figure.kb-figure-example');
    assert.equal(await figures.count(),[4,0,4][index]);
    for(const figure of await figures.all()){
     const img=figure.locator('img');
     await img.scrollIntoViewIfNeeded();
     await img.evaluate(el=>el.decode());
     const box=await img.boundingBox();
     assert.ok(box.x>=0&&box.x+box.width<=width+1,'Original diagram fits inside the viewport');
     assert.equal(await figure.locator('a').getAttribute('href'),await img.getAttribute('src'));
     assert.equal(await figure.locator('figcaption').count(),1);
    }
    if(index<topics.length-1)await card.locator('[data-kb-next]').click();
   }
   if(process.env.FIGURE_SCREENSHOT){
    await page.locator('.kb-figure-example').nth(2).scrollIntoViewIfNeeded();
    await page.screenshot({path:process.env.FIGURE_SCREENSHOT+'-'+width+'.png'});
   }
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator('#tabFigureKnowledge[aria-selected="true"]').waitFor();
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),topics[2].title);
   await page.locator('#academicPracticeMode').click();
   assert.equal(await page.locator('#figureModuleTab').isVisible(),false);
   assert.equal(await page.locator('#tabPractice').getAttribute('aria-selected'),'true');
   await page.locator('#academicKnowledgeMode').click();
   await page.locator('#tabFigureKnowledge').click();
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),topics[2].title);
   assert.deepEqual(errors,[]);
   await context.close();
  }
  console.log('Figure knowledge browser: deep link, desktop/mobile images, topic navigation and resume OK');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
