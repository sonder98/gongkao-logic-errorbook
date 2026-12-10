const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';

(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 const page=await context.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('#academicKnowledgeMode').click();
  await page.evaluate(()=>{activateModule('formal');openKnowledge('formal-comprehensive-overview')});
  const flow=page.locator('#knowledgeCard .kb-decision-flow');
  await flow.waitFor({state:'visible',timeout:20000});
  assert.equal(await flow.locator('.kb-decision-flow-step').count(),3,'The route has three sequential decisions');
  assert.equal(await flow.locator('.kb-decision-flow-branch').count(),6,'Every decision exposes its explicit branches');
  assert.equal(await flow.locator('.kb-decision-flow-subdecision').count(),3,'Each relevant branch has its nested decision');
  assert.equal(await flow.locator('.kb-decision-flow-result').count(),7,'All seven terminal tool routes are visible');
  assert.equal(await flow.locator('.kb-decision-flow-continue').count(),2,'The two negative branches continue to the next decision');
  const flowText=await flow.innerText();
  for(const token of ['拿到综合推理题','进入第 2 步','进入第 3 步','① 入选名额（M选N）',
   '② 分组与排期','⑤A 相对大小排序','⑤B 固定位置排序','④ 非一一对应匹配',
   '③A 纯一一对应','③B 关系网络'])assert.ok(flowText.includes(token),'Missing visible route: '+token);
  assert.ok(!flowText.includes('│'),'ASCII tree characters should not be displayed');
  assert.equal(await page.locator('.kb-example').first().locator(':scope > p').count(),0,
   'The decision tree is rendered as a diagram, not a paragraph');
  const desktopColumns=await flow.locator('.kb-decision-flow-branches').first()
   .evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
  assert.equal(desktopColumns,2,'Desktop decisions show their branches side by side');
  const desktopOverflow=await flow.evaluate(el=>el.scrollWidth-el.clientWidth);
  assert.ok(desktopOverflow<=1,'Desktop flowchart must not overflow its card');
  await page.setViewportSize({width:390,height:844});
  const mobileColumns=await flow.locator('.kb-decision-flow-branches').first()
   .evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
  assert.equal(mobileColumns,1,'Mobile branches stack into a readable single column');
  const mobileOutcomeColumns=await flow.locator('.kb-decision-flow-outcomes').first()
   .evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length);
  assert.equal(mobileOutcomeColumns,1,'Nested result branches also stack on mobile');
  const mobileOverflow=await flow.evaluate(el=>el.scrollWidth-el.clientWidth);
  assert.ok(mobileOverflow<=1,'Mobile flowchart must not create horizontal scrolling');
  assert.deepEqual(errors,[],'No browser runtime errors');
  console.log('Comprehensive tool flowchart: hierarchy, branch routing, desktop and mobile layout OK');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
