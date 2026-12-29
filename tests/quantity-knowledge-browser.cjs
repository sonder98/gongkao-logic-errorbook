const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const topics=require('../data/quantity/quantity-knowledge.json').sections[0].topics;
const url=process.env.TEST_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},isMobile:width<800,hasTouch:width<800,serviceWorkers:'block'});
   const page=await context.newPage();
   const errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url+'#quantity/knowledge/'+topics[0].id,{waitUntil:'domcontentloaded'});
   const subjectTab=width<800?'#mobileSubjectTabs [data-module="quantity"]':'#tabQuantityKnowledge[aria-selected="true"]';
   await page.locator(subjectTab).waitFor({state:'visible'});
   assert.deepEqual(await page.locator('#knowledgeNav [data-knowledge-topic]').allTextContents(),topics.map(t=>t.title));
   for(let i=0;i<topics.length;i++){
    assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),topics[i].title);
    if(!topics[i].contentSections.length)assert.equal(await page.locator('#knowledgeCard .kb-load-state').innerText(),'暂无内容');
    if(i<topics.length-1)await page.locator('#knowledgeCard [data-kb-next]').click();
   }
   await page.goto(url,{waitUntil:'domcontentloaded'});
   await page.locator(subjectTab).waitFor({state:'visible'});
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),topics.at(-1).title);
   await page.locator('#academicPracticeMode').click();
   if(width>=768){
    await page.locator('#tabPractice[aria-selected="true"]').waitFor();
    assert.equal(await page.locator('#quantityModuleTab').isVisible(),false);
   }else{
    await page.locator('#academicPracticeMode[aria-pressed="true"]').waitFor();
   }
   await page.locator('#academicKnowledgeMode').click();
   if(width<800)await page.locator('#mobileSubjectTabs [data-module="quantity"]').click();
   else await page.locator('#tabQuantityKnowledge').click();
   await page.locator(subjectTab).waitFor({state:'visible'});
   assert.equal(await page.locator('#knowledgeCard .kb-heading').innerText(),topics.at(-1).title);
   assert.deepEqual(errors,[]);
   await context.close();
  }
 }finally{await browser.close()}
 console.log('Quantity knowledge browser: 14 chapters, navigation, empty states, resume and mode switching OK');
})().catch(error=>{console.error(error);process.exitCode=1});
