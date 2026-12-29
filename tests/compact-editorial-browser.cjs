// Layout-only regression suite: never changes source app HTML or runtime handlers.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const url=process.env.TEST_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1024,height:768},serviceWorkers:'block'});
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('#examRelatedList .exam-related-entry').first().waitFor({state:'visible',timeout:20000});
  const chrome=await page.evaluate(()=>{
   const box=selector=>document.querySelector(selector).getBoundingClientRect();
   const css=selector=>getComputedStyle(document.querySelector(selector));
   return {
    intro:box('#examPageIntro'),stats:box('#stats'),bar:box('.exam-practice-bar'),
    aside:css('#practiceView>aside').display,
    asideWidth:box('#practiceView>aside').width,
    mainWidth:box('#practiceView>main').width,
    titleFont:css('#examPageTitle').fontSize,
    theme:css('#openScratch').backgroundColor,
    shadow:css('#openScratch').boxShadow,
    subjectGroups:document.querySelectorAll('#practiceView>aside .site-tabs .module-group:not([hidden])').length,
    knowledgeButtonHidden:css('#tabKnowledge').display,
    practiceButtonVisible:css('#tabPractice').display
   };
  });
  assert.ok(chrome.bar.height<=100,'Practice bar stays compact at iPad width');
  assert.equal(await page.locator('#examExtraSettings').count(),0);
  assert.equal(await page.locator('#authPanel #exportBackup').count(),1);
  await page.locator('#reviewFilter').click();
  assert.equal(await page.locator('#reviewFilter').getAttribute('aria-pressed'),'true');
  await page.locator('#wrongFilter').click();
  assert.equal(await page.locator('#reviewFilter').getAttribute('aria-pressed'),'false');
  assert.equal(await page.locator('#wrongFilter').getAttribute('aria-pressed'),'true');
  await page.locator('#importantFilter').click();
  assert.equal(await page.locator('#importantFilter').getAttribute('aria-pressed'),'true');
  await page.locator('#wrongFilter').click();
  await page.locator('#importantFilter').click();
  assert.notEqual(chrome.aside,'none','iPad landscape must retain a usable subject list');
 assert.equal(chrome.subjectGroups,4,'All four practice subject rows remain present');
  assert.equal(chrome.knowledgeButtonHidden,'none','Hide duplicate Knowledge button in practice rail');
  assert.notEqual(chrome.practiceButtonVisible,'none','Keep clickable subject Practice button');
  assert.ok(chrome.mainWidth>chrome.asideWidth*3,
   'The exercise lane must retain at least 75% of column width');
  assert.equal(chrome.theme,'rgb(44, 76, 62)','Pencil launcher should use forest green');
  assert.match(chrome.shadow,/rgba\(44, 76, 62, 0\.22\)/);
  await page.locator('#tabFormalPractice').click();
  assert.equal(await page.locator('#tabFormalPractice').getAttribute('aria-selected'),'true');
  await page.locator('#tabPractice').click();
  assert.equal(await page.locator('#tabPractice').getAttribute('aria-selected'),'true');
  // A short data catalog must not stretch grid tracks to fill the sidebar.
  for(const width of [1024,1500]){
   await page.setViewportSize({width,height:1050});
   for(const tab of ['tabDataPractice','tabFormalPractice','tabPractice']){
    await page.locator('#'+tab).click();
    await page.locator('#examRelatedList .exam-category-toggle').first().waitFor({state:'visible'});
    await page.evaluate(()=>document.querySelector('#examPracticeSide').scrollTop=0);
    const gaps=await page.evaluate(isData=>{
     const rect=s=>document.querySelector(s).getBoundingClientRect();
     const heading=rect('.exam-side-heading>span');
     const first=rect(isData?'#examRelatedList .exam-taxonomy-chapter':'#examRelatedList .exam-category-toggle');
     return {headingList:first.top-heading.bottom};
    },tab==='tabDataPractice');
    assert.ok(gaps.headingList>=0&&gaps.headingList<=42,
      'Directory heading and first category must stay compact without a search row for '+tab+' at '+width+': '+JSON.stringify(gaps));
    assert.equal(await page.locator('#questionSearch').count(),0);
   }
  }
  await page.setViewportSize({width:1024,height:768});
  const shortest=await page.evaluate(()=>{
    const candidates=QUESTIONS.filter(q=>q.options.length>=4);
    const weight=q=>q.stem.length+q.ask.length+q.options.slice(0,4).join('').length;
    const q=candidates.sort((a,b)=>weight(a)-weight(b))[0];
    active=q.id;ExamPractice.leave();render();window.scrollTo({top:0,behavior:'instant'});
    return {id:q.id,weight:weight(q)};
  });
  await page.waitForTimeout(100);
  const question=await page.evaluate(()=>{
    const box=selector=>document.querySelector(selector).getBoundingClientRect();
    const title=box('#card .title'),metrics=box('#card .practice-accuracy');
    const zone=box('#card'),choices=[...document.querySelectorAll('#card .choice')].map(x=>x.getBoundingClientRect());
    const style=getComputedStyle(document.querySelector('#card .stem'));
    return {
      title:{top:title.top,bottom:title.bottom},
      metrics:{top:metrics.top,bottom:metrics.bottom},
      fourthChoiceBottom:choices[3].bottom,
      cardTop:zone.top,cardPadding:getComputedStyle(document.querySelector('#card')).padding,
      first4:choices.length,stemLineHeight:parseFloat(style.lineHeight),stemFontSize:parseFloat(style.fontSize)
    };
  });
  assert.ok(Math.abs(question.title.top-question.metrics.top)<14,
   'Topic title and cumulative practice statistics must align on one row: '+JSON.stringify(question));
  assert.equal(question.first4>=4,true,'The test requires a four-answer exercise');
  assert.ok(question.fourthChoiceBottom<=768,
   'Representative short 4-choice exercise should fit in a 1024×768 first screen: '+
   JSON.stringify({shortest,question}));
  assert.ok(question.stemLineHeight/question.stemFontSize>=1.6,
   'Editorial stem retains comfortable line height');
  await page.setViewportSize({width:1500,height:950});
  await page.locator('#academicKnowledgeMode').click();
  await page.locator('#knowledgeCard h2').waitFor({state:'visible'});
  const knowledge=await page.locator('#knowledgeCard').evaluate(el=>{
   const s=getComputedStyle(el);
   return {width:el.getBoundingClientRect().width,maxWidth:s.maxWidth};
  });
  assert.equal(knowledge.maxWidth,'840px','Editorial knowledge width cap should be 840px');
  assert.ok(knowledge.width<=840+1);
  // Cross-tab sidebar geometry must be identical at iPad and desktop widths.
  // Switching between study modes should never shift the course rail or reading start.
  let previousWide=null;
  for(const width of [820,1024,1280,1500,1920,2560]){
   await page.setViewportSize({width,height:900});
   const measure=async mode=>{
    await page.locator(mode==='knowledge'?'#academicKnowledgeMode':'#academicPracticeMode').click();
    const selector=mode==='knowledge'?'#knowledgeView':'#practiceView';
    return page.locator(selector).evaluate(root=>{
     const aside=root.querySelector(':scope > aside').getBoundingClientRect();
     const main=root.querySelector(':scope > main').getBoundingClientRect();
     const shell=root.getBoundingClientRect();
     const card=root.querySelector('.maincard').getBoundingClientRect();
     return {asideWidth:aside.width,asideLeft:aside.left,asideRight:aside.right,
       mainLeft:main.left,shellWidth:shell.width,shellLeft:shell.left,cardWidth:card.width,
       viewport:document.documentElement.clientWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth};
    });
   };
   const practice=await measure('practice'),knowledgeMode=await measure('knowledge');
   for(const key of ['asideWidth','asideLeft','asideRight','mainLeft','shellWidth','shellLeft']){
    assert.ok(Math.abs(practice[key]-knowledgeMode[key])<1,
     'Practice and knowledge should share sidebar geometry at '+width+'px, '+key+
     ': '+JSON.stringify({practice,knowledgeMode}));
   }
   for(const item of [practice,knowledgeMode]){
    assert.ok(Math.abs(item.shellWidth-item.viewport)<20,'Workspace fills available window at '+width+': '+JSON.stringify(item));
    assert.ok(item.overflow<=1,'No horizontal page overflow at '+width);
   }
   if(width>=1500){
    if(previousWide){
     assert.ok(practice.cardWidth>previousWide.practice.cardWidth+30,'Practice card grows with desktop viewport');
     assert.ok(knowledgeMode.cardWidth>previousWide.knowledgeMode.cardWidth+30,'Knowledge card grows with desktop viewport');
    }
    previousWide={practice,knowledgeMode};
   }
  }
  // A long question must not displace any practice chrome, even at the document end.
  for(const width of [1500,1024,768,390]){
   await page.setViewportSize({width,height:900});
   await page.locator('#academicPracticeMode').click();
   await page.locator('#card .choice').first().waitFor({state:'visible'});
   await page.evaluate(()=>{
    const spacer=document.createElement('div');spacer.id='stickyTestSpacer';spacer.style.height='2200px';
    document.querySelector('#card').append(spacer);
    window.scrollTo({top:0,behavior:'instant'});
   });
   for(const end of [false,true]){
    await page.evaluate(end=>window.scrollTo({top:end?document.documentElement.scrollHeight:800,behavior:'instant'}),end);
    await page.waitForTimeout(80);
    const result=await page.evaluate(()=>{
     const rect=s=>document.querySelector(s)?.getBoundingClientRect();
     const h=rect('header.academic-topbar'),bar=rect('.exam-practice-bar');
     const mobile=innerWidth<=767,tabs=rect(mobile?'.mobile-subject-tabs':'.site-tabs');
     const side=rect('#practiceView>aside');
     const point=bar&&document.elementFromPoint(bar.left+bar.width/2,bar.top+bar.height/2);
     return {y:scrollY,mobile,headerTop:h.top,headerBottom:h.bottom,barTop:bar.top,barBottom:bar.bottom,tabsTop:tabs.top,tabsBottom:tabs.bottom,sideTop:side.top,sideBottom:side.bottom,barHit:!!point?.closest('.exam-practice-bar'),headerPosition:getComputedStyle(document.querySelector('header.academic-topbar')).position,barPosition:getComputedStyle(document.querySelector('.exam-practice-bar')).position,tabsPosition:getComputedStyle(document.querySelector(mobile?'.mobile-subject-tabs':'.site-tabs')).position};
    });
    if(width>=768){
     assert.ok(result.y>500&&Math.abs(result.headerTop)<2&&result.barTop>=result.headerBottom-1&&result.barBottom<900&&result.barHit,
      'Tablet/desktop header and practice bar preserve their existing sticky layout at '+width+': '+JSON.stringify(result));
     assert.ok(result.tabsTop>=result.headerBottom-1&&result.tabsBottom<900,
      'Tablet/desktop subject switcher stays in viewport at '+width+': '+JSON.stringify(result));
     assert.ok(result.sideTop>=result.headerBottom-1&&result.sideBottom<=901,'Tablet/desktop sidebar stays in viewport '+JSON.stringify(result));
    }else{
     assert.ok(result.y>500&&result.headerPosition==='relative'&&result.barPosition==='static'&&result.tabsPosition==='static',
      'Phone header, subject tabs and practice bar remain in natural document flow: '+JSON.stringify(result));
     assert.ok(result.headerBottom<0&&result.tabsBottom<0&&result.barBottom<0&&!result.barHit,
      'Phone navigation and toolbar scroll away instead of covering long-form reading: '+JSON.stringify(result));
    }
   }
   await page.evaluate(()=>{
    document.querySelector('#stickyTestSpacer')?.remove();
    window.scrollTo({top:0,behavior:'instant'});
   });
  }
  await page.setViewportSize({width:1500,height:950});
  for(const tab of ['tabPractice','tabFormalPractice','tabDataPractice','tabVerbalPractice']){
   await page.locator('#'+tab).click();
   const tiles=page.locator('#examRelatedList .exam-number-grid .exam-related-entry');
   await tiles.first().waitFor({state:'visible'});
   const labels=await tiles.locator('.exam-related-title').allTextContents();
   assert.ok(labels.every(x=>/^\d{2,}$/.test(x)), 'Numeric labels only');
   const cols=await tiles.first().evaluate(el=>getComputedStyle(el.parentElement).gridTemplateColumns.split(' ').length);
   assert.equal(cols,4);
   if(await tiles.count()>1){await tiles.nth(1).click();assert.equal(await tiles.nth(1).getAttribute('aria-current'),'true')}
  }
  await page.locator('#tabPractice').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#academicPracticeMode').click();
  await page.locator('#card .choice').first().waitFor({state:'visible'});
  const mobile=await page.evaluate(()=>{
   const css=s=>getComputedStyle(document.querySelector(s));
   const box=s=>document.querySelector(s).getBoundingClientRect();
   return {
    aside:css('#practiceView>aside').display,
    library:css('#examMobileLibrary').display,
    choiceHeight:box('#card .choice').height,
    sidePadding:parseFloat(css('#practiceView.shell').paddingLeft),
    scrollWidth:document.documentElement.scrollWidth,clientWidth:document.documentElement.clientWidth
   };
  });
  assert.equal(mobile.aside,'none','Phone uses the collapsed catalog');
  assert.notEqual(mobile.library,'none','Phone retains the full library launcher');
  assert.ok(mobile.sidePadding>=12&&mobile.sidePadding<=16,'Phone uses compact gutters');
  assert.ok(mobile.choiceHeight>=48,'Mobile answer tap target at least 48px');
  assert.ok(mobile.scrollWidth<=mobile.clientWidth+1,'No horizontal overflow');
  assert.deepEqual(errors,[],'The CSS-only revision must not break JS');
  console.log('Compact Editorial browser checks OK: iPad 1024x768, PC reading, phone tap targets, Pencil button');
 }finally{await context.close();await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
