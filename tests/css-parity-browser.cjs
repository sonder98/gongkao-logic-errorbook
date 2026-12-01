// Compare the same live DOM using pre-refactor styles vs the governed stylesheet stack.
// A baseline Git ref is deliberately required so future intentional redesigns are not blocked.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const ref=process.env.CSS_BASELINE_REF;
assert.ok(ref,'CSS_BASELINE_REF required');
const read=path=>execFileSync('git',['show',ref+':'+path],{encoding:'utf8',maxBuffer:2*1024*1024});
const order=['styles/scratch-overlay.css','styles/base.css','styles/data-analysis.css','styles/academic-theme.css','styles/single-scroll.css'];
const oldHtml=read('index.html');
const inline=oldHtml.match(/<style>([\s\S]*?)<\/style>/);
const baseline=order.map(file=>file==='styles/base.css'&&inline?inline[1]:read(file));
const url=process.env.TEST_URL||'http://127.0.0.1:8000/';
const properties=['display','visibility','position','top','right','bottom','left','z-index','opacity','color','background-color','background-image','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','white-space','text-decoration-line','text-overflow','padding-top','padding-right','padding-bottom','padding-left','margin-top','margin-right','margin-bottom','margin-left','border-top-width','border-top-color','border-top-style','border-radius','box-shadow','overflow-x','overflow-y','scrollbar-width','flex','flex-direction','flex-wrap','align-items','justify-content','gap','grid-template-columns','grid-template-rows','min-width','max-width','min-height','max-height','width','height','pointer-events','touch-action','user-select','cursor','content','transform','isolation'];
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 try{
  await context.route('https://cdn.jsdelivr.net/**',r=>r.abort());
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof devicePositionReady!=='undefined'&&devicePositionReady,null,{timeout:30000});
  await page.evaluate(()=>document.fonts.ready);
  await page.addStyleTag({content:'*{transition:none!important;animation:none!important;scroll-behavior:auto!important}'});
  let checks=0,totalElements=0;
  async function compare(label){
   const result=await page.evaluate(({order,baseline,properties})=>{
    const links=order.map(path=>Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(el=>el.getAttribute('href').endsWith(path)));
    if(links.some(el=>!el||!el.sheet))throw Error('Missing stylesheet for parity');
    const old=links.map((link,i)=>{const tag=document.createElement('style');tag.media='not all';tag.textContent=baseline[i];link.after(tag);return tag});
    const nodes=Array.from(document.querySelectorAll('body,body *')).filter(el=>el instanceof HTMLElement||el instanceof SVGElement);
    const capture=()=>nodes.map(el=>{
     const style=getComputedStyle(el),rect=el.getBoundingClientRect();
     const visible=!!el.getClientRects().length&&style.display!=='none'&&style.visibility!=='hidden';
     if(!visible)return {visible};
     const values=properties.map(p=>style.getPropertyValue(p));
     const pseudo=['::before','::after'].map(p=>{const css=getComputedStyle(el,p);return css.content==='none'||css.content==='normal'?null:properties.map(k=>css.getPropertyValue(k))});
     return {visible,rect:[rect.x,rect.y,rect.width,rect.height].map(v=>Math.round(v*64)/64),values,pseudo};
    });
    const current=capture();let previous;
    try{links.forEach(el=>el.disabled=true);old.forEach(el=>el.media='all');previous=capture();}
    finally{old.forEach(el=>el.remove());links.forEach(el=>el.disabled=false)}
    const changes=[];
    for(let i=0;i<nodes.length;i++){
     if(JSON.stringify(current[i])===JSON.stringify(previous[i]))continue;
     const el=nodes[i],a=current[i],b=previous[i],props=[];
     if(a.visible!==b.visible)props.push(['visible',b.visible,a.visible]);
     if(a.visible&&b.visible){
      if(JSON.stringify(a.rect)!==JSON.stringify(b.rect))props.push(['rect',b.rect,a.rect]);
      properties.forEach((p,j)=>{if(a.values[j]!==b.values[j])props.push([p,b.values[j],a.values[j]])});
      if(JSON.stringify(a.pseudo)!==JSON.stringify(b.pseudo))props.push(['pseudo',JSON.stringify(b.pseudo),JSON.stringify(a.pseudo)]);
     }
     changes.push({element:el.tagName+'#'+el.id+'.'+String(el.getAttribute('class')||'').slice(0,100),props:props.slice(0,8)});
     if(changes.length===8)break;
    }
    return {count:current.filter(x=>x.visible).length,changes};
   },{order,baseline,properties});
   assert.deepEqual(result.changes,[],label+' computed CSS / geometry changed: '+JSON.stringify(result.changes));
   totalElements+=result.count;checks++;
   console.log('CSS parity:',label,result.count,'visible elements');
  }
  for(const width of [320,390,768,1024,1280,1500]){
   await page.setViewportSize({width,height:900});
   for(const module of ['argument','formal','data','verbal']){
    await page.evaluate(module=>{activateModule(module);switchView('practice');window.scrollTo({top:0,behavior:'instant'})},module);
    await page.waitForFunction(m=>currentModule===m&&currentView==='practice'&&!!document.querySelector('#card .choice'),module);
    await compare(width+' '+module+' practice');
    if(module==='data'||module==='verbal'){
     await page.evaluate(()=>{ExamPractice.toggleAnalysis(active);render()});
     await compare(width+' '+module+' explanation');
    }
    if(module!=='verbal'){
     await page.evaluate(()=>{switchView('knowledge');window.scrollTo({top:0,behavior:'instant'})});
     await page.waitForFunction(()=>currentView==='knowledge'&&!!document.querySelector('#knowledgeCard .kb-heading'));
     await compare(width+' '+module+' knowledge');
    }
   }
   await page.evaluate(()=>{activateModule('argument');switchView('practice');toggleCloudPanel(true)});
   await compare(width+' cloud panel');
   await page.evaluate(()=>toggleCloudPanel(false));
   await page.locator('#openScratch').click();
   await compare(width+' scratch overlay');
   await page.locator('#openScratch').click();
   if(width<768){
    await page.evaluate(()=>ExamLayout.openLibrary());
    await compare(width+' practice drawer');
    await page.evaluate(()=>ExamLayout.closeLibrary());
    await page.evaluate(()=>{switchView('knowledge');ExamKnowledgeSheet.open()});
    await compare(width+' knowledge drawer');
    await page.evaluate(()=>ExamKnowledgeSheet.close());
   }
  }
  assert.deepEqual(errors,[],'Runtime errors during CSS parity checks');
  console.log('CSS parity OK:',checks,'scenes;',totalElements,'visible element snapshots');
 }finally{await context.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
