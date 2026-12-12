const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
const {resolve}=require('../src/knowledge/knowledge-comments.js');
assert.deepEqual(resolve('新增段落原来的文字后续内容',{exact:'原来的文字',prefix:'',suffix:'后续内容'}),{start:4,end:9,score:4});
assert.equal(resolve('重复重复',{exact:'重复',prefix:'',suffix:''}),null);
assert.equal(resolve('已删除',{exact:'原来的文字',prefix:'',suffix:''}),null);
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
  await page.evaluate(()=>{activateModule('data');openKnowledge('data-topic-course-07-fraction-mix')});
  await page.locator('#knowledgeCard .kb-heading').waitFor({state:'visible'});
  const selectHeading=async()=>{
   await page.locator('#knowledgeCard .kb-heading').scrollIntoViewIfNeeded();
   return page.locator('#knowledgeCard .kb-heading').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const s=getSelection();s.removeAllRanges();s.addRange(r);return e.textContent});
  };
  const quote=await selectHeading();
  await page.locator('.kc-add').waitFor({state:'visible'});
  await page.locator('.kc-add').click();
  const panel=page.locator('#knowledgeCommentsPanel');
  await panel.waitFor({state:'visible'});
  assert.equal(await panel.locator('.kc-editor .kc-quote').innerText(),quote);
  const tick=String.fromCharCode(96);
  const markdown='**'+tick+'⑥ → ③ → ②'+tick+'**\n\n| A | B |\n| --- | --- |\n| 1 | 2 |';
  await panel.locator('textarea').fill(markdown);
  await panel.getByRole('button',{name:'预览',exact:true}).click();
  assert.equal(await panel.locator('.kc-editor strong code').innerText(),'⑥ → ③ → ②');
  await panel.getByRole('button',{name:'发布',exact:true}).click();
  await panel.locator('.kc-card').waitFor({state:'visible'});
  assert.equal(await panel.locator('.kc-card strong code').innerText(),'⑥ → ③ → ②');
  assert.equal(await panel.locator('.kc-card table').count(),1);
  assert.equal(await page.evaluate(()=>CSS.highlights.get('knowledge-comments-active')?.size),1);
  await panel.getByRole('button',{name:'编辑',exact:true}).click();
  assert.equal(await panel.locator('textarea').inputValue(),markdown);
  await panel.locator('textarea').fill(markdown+'\n\n复习时补充');
  await panel.getByRole('button',{name:'发布',exact:true}).click();
  assert.ok((await panel.locator('.kc-card').innerText()).includes('复习时补充'));
  await panel.locator('.kc-close').click();
  assert.equal(await panel.isVisible(),false);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
  await page.evaluate(()=>{activateModule('data');openKnowledge('data-topic-course-07-fraction-mix')});
  await page.locator('.kc-comment-tab').waitFor({state:'visible'});
  await page.locator('.kc-comment-tab').click();
  assert.equal(await panel.locator('.kc-card').count(),1);
  assert.ok((await panel.locator('.kc-card').innerText()).includes('复习时补充'));
  await panel.locator('.kc-locate').click();
  assert.equal(await panel.locator('.kc-card.is-active').count(),1);
  // Move to another actual topic; its comment scope must be independent.
  await page.evaluate(()=>openKnowledge(knowledgeTopics.find(t=>t.id!==selectedTopic).id));
  await page.locator('.kc-comment-tab').click();
  assert.equal(await panel.locator('.kc-card').count(),0);
  await page.evaluate(()=>openKnowledge('data-topic-course-07-fraction-mix'));
  await page.locator('.kc-comment-tab').click();
  assert.equal(await panel.locator('.kc-card').count(),1);
  for(const viewport of [{width:1024,height:768},{width:768,height:1024}]){
   await page.setViewportSize(viewport);await page.waitForTimeout(100);
   const bounds=await panel.boundingBox();assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=viewport.width+1&&bounds.y+bounds.height<=viewport.height+1,'Comment panel fits '+JSON.stringify(viewport));
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'No page overflow');
  }
  await page.locator('#openKnowledgeScratch').click();
  assert.equal(await panel.isVisible(),false,'Comment panel is hidden in scratch mode');
  await page.locator('#scratchDone').click();
  await panel.waitFor({state:'visible'});
  await page.setViewportSize({width:390,height:844});
  assert.equal(await panel.isVisible(),false);assert.equal(await page.locator('.kc-entry').isVisible(),false);
  await page.setViewportSize({width:1440,height:900});await panel.waitFor({state:'visible'});
  await panel.getByRole('button',{name:'删除',exact:true}).click();
  await panel.getByRole('button',{name:'确认删除',exact:true}).click();
  assert.equal(await panel.locator('.kc-card').count(),0);
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('Knowledge comments: selection, Markdown, reload, topic scope, responsive layout, scratch and delete OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
