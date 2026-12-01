// Verify the moved shell and data URLs in a real Service Worker, including offline reload.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({serviceWorkers:'allow',viewport:{width:1024,height:768}});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  // Cloud behavior is covered by the separate mock integration suite. Do not
  // make this first-party offline test depend on any external CDN.
  await context.route('https://cdn.jsdelivr.net/**',route=>route.abort());
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady,null,{timeout:30000});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:30000});
  const cached=await page.evaluate(async()=>{
   const keys=await caches.keys();
   const result={keys,files:[]};
   for(const key of keys){
    if(!key.startsWith('gongkao-pwa-'))continue;
    const cache=await caches.open(key);
    for(const request of await cache.keys())result.files.push(new URL(request.url).pathname);
   }
   return result;
  });
  for(const file of ['index.html','src/core/data-loader.js','src/sync/cloud-sync.js','src/practice/single-scroll.js',
   'src/knowledge/knowledge-controller.js','src/practice/practice-view-model.js','src/practice/practice-card.js','src/core/progress-repository.js','src/sync/cloud-gateway.js','src/sync/cloud-service.js','src/core/app.js',
   'styles/base.css','styles/academic-theme.css','data/argument/questions.json','data/argument/knowledge.json',
   'data/formal/formal-questions.json','data/formal/formal-knowledge.json','data/analysis/data-questions.json',
   'data/analysis/data-knowledge.json','data/analysis/data-materials.json','data/verbal/verbal-questions.json']){
   assert.ok(cached.files.some(path=>path.endsWith('/'+file)),'Not cached: '+file);
  }
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady,null,{timeout:30000});
  for(const module of ['argument','formal','data','verbal']){
   const tab={argument:'tabPractice',formal:'tabFormalPractice',data:'tabDataPractice',verbal:'tabVerbalPractice'}[module];
   await page.locator('#'+tab).click();
   await page.waitForFunction(expected=>currentModule===expected&&QUESTIONS.length>0&&!!document.querySelector('#card .choice'),module);
  }
  assert.deepEqual(errors,[],'No runtime errors during offline load');
  console.log('PWA relocated shell/data paths and four-module offline reload OK');
 }finally{await context.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
