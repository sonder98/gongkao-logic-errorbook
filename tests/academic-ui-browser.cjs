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
  await page.locator('#examRelatedList .exam-related-entry').first().waitFor({state:'visible',timeout:20000});
  const argumentHierarchy=await page.evaluate(()=>({
   module:currentModule,
   chapters:[...document.querySelectorAll('#examRelatedList>.exam-logic-chapter')].map(ch=>({
    title:ch.querySelector('.exam-taxonomy-chapter-title')?.textContent,
    sections:[...ch.querySelectorAll(':scope > .exam-taxonomy-section')].map(section=>section.querySelector('.exam-taxonomy-section-toggle .exam-category-name')?.textContent.trim())
   }))
  }));
  assert.equal(argumentHierarchy.module,'argument');
  assert.deepEqual(argumentHierarchy.chapters.map(ch=>ch.title),['01 · 论证基础','02 · 题型与方法','03 · 选项陷阱']);
  assert.deepEqual(argumentHierarchy.chapters.flatMap(ch=>ch.sections),['论证基础','由因推果','由果推因','相关性推因果','两句式推理','常见陷阱与力度']);
  assert.ok(await page.locator('#examRelatedList .exam-taxonomy-section-body .exam-taxonomy-leaf').count()>0,
    'Argument practice directory nests question topics under their knowledge section');
  const argumentActive=await page.evaluate(()=>{
   const q=QUESTIONS.find(item=>item.id===active);
   const section=KNOWLEDGE.sections.find(s=>s.topics.some(t=>s.title+'-'+t.title===q?.category));
   return {id:section?.id,category:q?.category};
  });
  assert.equal(await page.locator('[data-taxonomy-section='+JSON.stringify(argumentActive.id)+']').getAttribute('aria-expanded'),'true');
  assert.equal(await page.locator('[data-category='+JSON.stringify(argumentActive.category)+']').getAttribute('aria-expanded'),'true');
  const searchButton=page.locator('#examPracticeSide [data-layout-mode="search"]');
  assert.equal(await page.locator('#examPracticeSide .personal-layout-tool').first().getAttribute('data-layout-mode'),'search');
  const fixture=await page.evaluate(()=>{const q=QUESTIONS.find(q=>q.stem?.length>10&&q.options?.[0]?.length>2);return {id:q.id,stem:q.stem.slice(0,10),option:q.options[0]}});
  await searchButton.click();const search=page.getByRole('textbox',{name:'搜索题干和选项'});
  await search.fill(fixture.stem);await page.locator('[data-search-question-id='+JSON.stringify(fixture.id)+']').waitFor();
  await search.fill(fixture.option);await page.locator('[data-search-question-id='+JSON.stringify(fixture.id)+']').waitFor();
  await search.fill('zzzz-no-question-987654321');assert.equal(await page.locator('.question-search-result').count(),0);
  await search.fill(fixture.option);await page.locator('[data-search-question-id='+JSON.stringify(fixture.id)+']').click();
  assert.equal(await page.evaluate(()=>active),fixture.id);assert.equal(await search.isVisible(),false);
  await searchButton.click();await search.press('Escape');assert.equal(await search.isVisible(),false);
  await page.locator('#tabFormalPractice').click();
  await page.waitForFunction(()=>currentModule==='formal');
  await page.locator('#examRelatedList .exam-taxonomy-section').first().waitFor();
  const formalHierarchy=await page.evaluate(()=>({
   chapters:[...document.querySelectorAll('#examRelatedList>.exam-logic-chapter')].map(ch=>({
    title:ch.querySelector('.exam-taxonomy-chapter-title')?.textContent,
    sections:[...ch.querySelectorAll(':scope > .exam-taxonomy-section')].map(section=>section.querySelector('.exam-taxonomy-section-toggle .exam-category-name')?.textContent.trim())
   }))
  }));
  assert.deepEqual(formalHierarchy.chapters.map(ch=>ch.title),['形式逻辑']);
  assert.deepEqual(formalHierarchy.chapters.flatMap(ch=>ch.sections),['一、翻译推理','二、矛盾推理','三、真假推理','四、综合推理']);
  const translation=page.locator('[data-section-id="formal-translation"]');
  const translationLabels=await translation.locator('.exam-taxonomy-leaf .exam-category-name').allTextContents();
  assert.deepEqual(translationLabels,[
   '翻译推理：条件翻译与必然推出',
   '所有与有些：五类集合推理模型',
   '必然与可能：四命题关系',
   '嵌套命题：先外后内'
  ]);
  const quantifiers=translation.locator('[data-category="formal-translation-quantifiers"]');
  await quantifiers.click();
  await quantifiers.locator('..').locator('[data-question-id="formal-2013-jilin-not-all-people-like-you"]').click();
  assert.equal(await quantifiers.getAttribute('aria-expanded'),'true',
    'Opening a question linked to multiple topics keeps the clicked topic expanded');
  const contradiction=page.locator('[data-section-id="formal-contradiction"]');
  await contradiction.locator('[data-taxonomy-section]').click();
  assert.deepEqual(await contradiction.locator('.exam-taxonomy-leaf .exam-category-name').allTextContents(),[
   '矛盾推理：两种结构与考场速解'
  ]);
  const truth=page.locator('[data-section-id="formal-truth"]');
  await truth.locator('[data-taxonomy-section]').click();
  assert.deepEqual(await truth.locator('.exam-taxonomy-leaf .exam-category-name').allTextContents(),[
   '真假推理：找矛盾','真假推理：同真同假与真假联动'
  ]);
  const comprehensive=page.locator('[data-section-id="formal-comprehensive"]');
  await comprehensive.locator('[data-taxonomy-section]').click();
  const comprehensiveLabels=await comprehensive.locator('.exam-taxonomy-leaf .exam-category-name').allTextContents();
  assert.deepEqual(comprehensiveLabels,[
   '入选名额（M选N）：进出名额与超员排除',
   '分组与排期：容量核算、超员排除与刚好占满',
   '一一对应与关系网络：排除矩阵与点线图',
   '非一一对应匹配：候选集合与公共属性排查',
   '排序推理：相对大小链与固定位置格',
   '宫格推理','其他'
  ]);
  await comprehensive.locator('[data-category="formal-comprehensive-selection"]').click();
  assert.equal(await comprehensive.locator('[data-question-id]').count(),1);
  await page.locator('#tabPractice').click();
  await page.waitForFunction(()=>currentModule==='argument');
  assert.equal(await page.locator('header.academic-topbar').isVisible(),true);
  assert.equal(await page.locator('#academicPracticeMode').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#practiceView > aside > .site-tabs').count(),1);
  assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(246, 246, 243)');
  // Force classic scrollbars in the test, even on overlay-scrollbar platforms.
  // Verify actual client widths with and without overflow, not just CSS declarations.
  const widthTestStyle=await page.addStyleTag({content:
   '#examPracticeSide,.exam-drawer-content{scrollbar-width:auto!important} #examPracticeSide::-webkit-scrollbar,.exam-drawer-content::-webkit-scrollbar{width:15px!important}'});
  const assertStableGutter=async selector=>{
   const result=await page.locator(selector).evaluate(el=>{
    const children=[...el.children],before=children.map(c=>c.style.display);
    const probe=document.createElement('div');probe.style.cssText='width:100%;height:8px;min-width:0;flex:none;grid-column:1/-1';
    try{
     children.forEach(c=>c.style.display='none');el.append(probe);
     const measure=()=>({outer:el.getBoundingClientRect().width,inner:el.clientWidth,probe:probe.getBoundingClientRect().width,overflow:el.scrollHeight>el.clientHeight});
     const short=measure();probe.style.height=(el.clientHeight+300)+'px';const long=measure();
     return {short,long};
    }finally{probe.remove();children.forEach((c,i)=>c.style.display=before[i])}
   });
   assert.equal(result.short.overflow,false,selector+' short catalog must fit');
   assert.equal(result.long.overflow,true,selector+' long catalog must overflow');
   for(const key of ['outer','inner','probe'])assert.ok(Math.abs(result.short[key]-result.long[key])<0.1,selector+' '+key+' changed across scrollbar threshold: '+JSON.stringify(result));
  };
  const sidebarWidths=()=>page.evaluate(()=>['#practiceView>aside','#examPracticeSide','.exam-side-heading','#examRelatedList'].map(s=>{
   const e=document.querySelector(s);return [e.getBoundingClientRect().width,e.clientWidth];
  }));
  for(const width of [1280,1024,768]){
   await page.setViewportSize({width,height:900});
   await assertStableGutter('#examPracticeSide');
   const expected=await sidebarWidths();
   const open=page.locator('#examRelatedList .exam-category-toggle[data-category][aria-expanded="true"]').first();
   if(await open.count()){
    const key=await open.getAttribute('data-category');
    await open.click();assert.deepEqual(await sidebarWidths(),expected,'Collapsing a category must not resize navigation');
    await page.locator('#examRelatedList .exam-category-toggle[data-category='+JSON.stringify(key)+']').click();
    assert.deepEqual(await sidebarWidths(),expected,'Expanding a category must not resize navigation');
   }
   const entries=page.locator('#examRelatedList .exam-related-entry');
   if(await entries.count()>1){await entries.nth(1).click();assert.deepEqual(await sidebarWidths(),expected,'Selecting another question must not resize navigation');await entries.first().click();}
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('#examMobileLibrary').click();
  await assertStableGutter('.exam-drawer-content');
  await page.locator('#examDrawerClose').click();
  await widthTestStyle.evaluate(el=>el.remove());
  await page.setViewportSize({width:1280,height:900});
  // Exercise persistence, re-numbering, same-group continuity and cross-row open edges.
  const sort=page.locator('#examPracticeSide [data-layout-mode="sort"]');
  const group=page.locator('#examPracticeSide [data-layout-mode="group"]');
  const editGrid=page.locator('.personal-layout-grid');
  const finish=()=>page.locator('.personal-layout-heading button').filter({hasText:'完成'}).click();
  const cancel=()=>page.locator('.personal-layout-heading button').filter({hasText:'取消'}).click();
  const initialActive=await page.evaluate(()=>active);
  const eligibleCategory=await page.evaluate(()=>{
   const counts=new Map();for(const q of QUESTIONS)counts.set(q.category,(counts.get(q.category)||0)+1);
   return [...counts].find(([,count])=>count>=5)?.[0];
  });
  assert.ok(eligibleCategory,'Fixture has a category large enough for a cross-row group');
  const eligibleSection=await page.evaluate(key=>
   KNOWLEDGE.sections.find(section=>section.topics.some(topic=>section.title+'-'+topic.title===key))?.id,eligibleCategory);
  const eligibleSectionToggle=page.locator('[data-taxonomy-section='+JSON.stringify(eligibleSection)+']');
  if(await eligibleSectionToggle.getAttribute('aria-expanded')!=='true')await eligibleSectionToggle.click();
  const categoryToggle=page.locator('#examRelatedList .exam-category-toggle[data-category='+JSON.stringify(eligibleCategory)+']');
  if(await categoryToggle.getAttribute('aria-expanded')!=='true')await categoryToggle.click();
  await categoryToggle.locator('..').locator('.exam-related-entry').first().click();
  await sort.click();
  await editGrid.locator('button').first().waitFor({state:'visible'});
  const beforeOrder=await editGrid.locator('button').evaluateAll(els=>els.map(el=>el.dataset.layoutId));
  assert.ok(beforeOrder.length>=5,'Initial category has enough questions for cross-row group');
  const layoutCategory=await page.locator('.personal-layout-category').inputValue();
  const originalActive=await page.evaluate(()=>active);
  await editGrid.locator('button').first().click();
  await editGrid.locator('button').nth(1).click();
  assert.equal(await editGrid.locator('button').first().getAttribute('data-layout-id'),beforeOrder[1]);
  await cancel();
  assert.deepEqual(await page.evaluate(key=>layoutFor(key).order,layoutCategory),beforeOrder);
  await sort.click();
  const firstBox=await editGrid.locator('button').first().boundingBox();
  const secondBox=await editGrid.locator('button').nth(1).boundingBox();
  await page.mouse.move(firstBox.x+firstBox.width/2,firstBox.y+firstBox.height/2);
  await page.mouse.down();await page.mouse.move(secondBox.x+secondBox.width/2,secondBox.y+secondBox.height/2,{steps:8});await page.mouse.up();
  await page.waitForFunction(id=>document.querySelector('.personal-layout-cell')?.dataset.layoutId===id,beforeOrder[1]);
  await finish();
  assert.equal(await page.evaluate(key=>layoutFor(key).order[0],layoutCategory),beforeOrder[1]);
  assert.equal(await page.evaluate(()=>active),originalActive,'Sorting must retain current question ID');
  assert.equal(await page.locator('#examRelatedList .exam-related-entry').first().getAttribute('data-question-id'),beforeOrder[1]);
  assert.equal(await page.locator('#examRelatedList .exam-related-title').first().textContent(),'01');
  await group.click();
  const groupIds=await editGrid.locator('button').evaluateAll(els=>[els[3].dataset.layoutId,els[4].dataset.layoutId]);
  const firstGroupCell=editGrid.locator('[data-layout-id="'+groupIds[0]+'"]');
  const secondGroupCell=editGrid.locator('[data-layout-id="'+groupIds[1]+'"]');
  const excludedByPracticeGroup=beforeOrder.find(id=>!groupIds.includes(id));
  await page.evaluate(id=>{groupPracticeIds=[id];render()},excludedByPracticeGroup);
  assert.equal(await page.evaluate(()=>practiceSequence().length),1,'Fixture narrows practice to a different question');
  const groupScrollStyle=await page.addStyleTag({content:'#examPracticeSide{max-height:160px!important}.exam-drawer-content{max-height:180px!important}'});
  const clickAtScroll=async(cell,pane)=>{
   await cell.scrollIntoViewIfNeeded();
   const before=await cell.evaluate((el,selector)=>{const p=document.querySelector(selector);p.scrollTop+=el.getBoundingClientRect().top-p.getBoundingClientRect().top-45;return p.scrollTop},pane);
   assert.ok(before>0,'Fixture must use a nonzero navigation scroll offset');
   await cell.click();return before;
  };
  const desktopScroll=await clickAtScroll(firstGroupCell,'#examPracticeSide');
  await page.waitForTimeout(350);
  assert.ok(Math.abs(await page.locator('#examPracticeSide').evaluate(e=>e.scrollTop)-desktopScroll)<=1,'Group preview must retain desktop navigation position');
  assert.equal(await page.evaluate(()=>practiceSequence().length),await page.evaluate(()=>QUESTIONS.length),
    'Preview clears a practice-group filter that excludes the selected question');
  assert.equal(await page.evaluate(()=>active),groupIds[0],'Clicking a group-editor number previews that question');
  assert.equal(await firstGroupCell.getAttribute('aria-pressed'),'true','The previewed question is selected for the group');
  assert.equal(await firstGroupCell.getAttribute('aria-current'),'true','The current preview is identified separately from group selection');
  const firstQuestionText=await page.evaluate(id=>{const q=QUESTIONS.find(item=>item.id===id);return String(q?.stem||q?.ask||'').trim()},groupIds[0]);
  assert.ok(firstQuestionText&& (await page.locator('#card').innerText()).includes(firstQuestionText.slice(0,Math.min(24,firstQuestionText.length))),
    'The main question card displays the selected question content');
  const secondScroll=await clickAtScroll(secondGroupCell,'#examPracticeSide');
  await page.waitForTimeout(350);
  assert.ok(Math.abs(await page.locator('#examPracticeSide').evaluate(e=>e.scrollTop)-secondScroll)<=1,'Successive group previews retain navigation position');
  assert.equal(await page.evaluate(()=>active),groupIds[1],'Selecting another number switches the question preview');
  assert.equal(await firstGroupCell.getAttribute('aria-pressed'),'true','Changing preview keeps the earlier group selection');
  assert.equal(await secondGroupCell.getAttribute('aria-pressed'),'true','The second question is also selected');
  assert.equal(await firstGroupCell.getAttribute('aria-current'),'false','Only the current question has the preview marker');
  assert.equal(await secondGroupCell.getAttribute('aria-current'),'true','The latest question has the preview marker');
  await firstGroupCell.click();
  assert.equal(await firstGroupCell.getAttribute('aria-pressed'),'false','Clicking an already selected question removes it from the group');
  assert.equal(await page.evaluate(()=>active),groupIds[0],'Deselecting still previews the clicked question');
  await firstGroupCell.click();
  assert.equal(await firstGroupCell.getAttribute('aria-pressed'),'true','The question can be selected again');
  await groupScrollStyle.evaluate(el=>el.remove());
  await page.locator('.personal-layout-editor button').filter({hasText:'创建题组'}).click();
  await finish();
  await page.locator('#examRelatedList .personal-group-segment.open-right').waitFor({state:'visible'});
  assert.equal(await page.locator('#examRelatedList .personal-group-segment.open-left').count(),1);
  assert.deepEqual(await page.evaluate(key=>layoutFor(key).groups[0].ids,layoutCategory),groupIds);
  await page.locator('#examRelatedList [data-question-id="'+groupIds[0]+'"]').click();
  assert.equal(await page.locator('.practice-similar-group button').count(),3);
  await page.locator('.similar-practice-action').click();
  assert.equal(await page.evaluate(()=>practiceSequence().length),2);
  await page.locator('.similar-practice-action').click();
  await page.setViewportSize({width:390,height:844});
  await page.locator('#examMobileLibrary').click();
  await page.locator('#questionList .personal-group-member').first().waitFor({state:'visible'});
  assert.equal(await page.locator('#questionList .personal-group-member').count(),2);
  await page.locator('#examLibraryDrawer [data-layout-mode="group"]').click();
  assert.equal(await page.locator('.personal-layout-group-row').count(),1);
  const mobilePreviewId=groupIds[1];
  const mobileScrollStyle=await page.addStyleTag({content:'.exam-drawer-content{max-height:180px!important}'});
  const mobileScroll=await clickAtScroll(page.locator('.personal-layout-grid [data-layout-id="'+mobilePreviewId+'"]'),'.exam-drawer-content');
  assert.equal(await page.evaluate(()=>active),mobilePreviewId,'Mobile group editor also previews the selected question');
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false,'Mobile drawer temporarily closes so the question can be read');
  assert.equal(await page.locator('#examMobileLibraryPath').innerText(),'继续编辑题组','Mobile entry explains how to return to the preserved editor');
  const mobilePreviewText=await page.evaluate(id=>{const q=QUESTIONS.find(item=>item.id===id);return String(q?.stem||q?.ask||'').trim()},mobilePreviewId);
  assert.ok(mobilePreviewText&&(await page.locator('#card').innerText()).includes(mobilePreviewText.slice(0,Math.min(24,mobilePreviewText.length))),
    'Mobile question content is visible after preview');
  await page.locator('#examMobileLibrary').click();
  assert.equal(await page.locator('.personal-layout-grid [data-layout-id="'+mobilePreviewId+'"]').getAttribute('aria-pressed'),'true',
    'Reopening the drawer restores the unsaved group selection');
  assert.ok(Math.abs(await page.locator('.exam-drawer-content').evaluate(e=>e.scrollTop)-mobileScroll)<=1,'Reopening the mobile group editor restores its navigation position');
  await mobileScrollStyle.evaluate(el=>el.remove());
  await page.locator('.personal-layout-grid [data-layout-id="'+groupIds[0]+'"]').click();
  assert.equal(await page.evaluate(()=>active),groupIds[0]);
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false);
  await page.locator('#examMobileLibrary').click();
  assert.equal(await page.locator('.personal-layout-grid [data-layout-id="'+groupIds[0]+'"]').getAttribute('aria-pressed'),'true');
  await cancel();
  assert.ok(!(await page.locator('#examMobileLibraryPath').innerText()).includes('继续编辑题组'),'Cancelling the editor restores the normal category path');
  await page.locator('#examDrawerClose').click();
  await page.setViewportSize({width:1280,height:900});
  await group.click();await page.locator('.personal-layout-group-row button').filter({hasText:'解散'}).click();await finish();
  await sort.click();await page.locator('.personal-layout-editor button').filter({hasText:'恢复默认排序'}).click();await finish();
  assert.deepEqual(await page.evaluate(key=>layoutFor(key).order,layoutCategory),beforeOrder);
  await page.evaluate(id=>navigatePracticeQuestion(id),initialActive);
  await page.locator('#academicKnowledgeMode').click();
  await page.locator('#knowledgeCard h2').waitFor({state:'visible'});
  assert.equal(await page.locator('#academicKnowledgeMode').getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('#knowledgeView > aside > .site-tabs').count(),1);
  const assertCleanKnowledgeHeader=async()=>{
   assert.equal(await page.locator('#knowledgeCard .academic-eyebrow').count(),0,
     'Knowledge pages must not show decorative English module labels');
   assert.equal(await page.locator('#knowledgeCard > .kb-breadcrumb').count(),0,
     'Knowledge pages must not repeat chapter paths above the lesson title');
   assert.equal(await page.locator('#knowledgeCard > h2.kb-heading').count(),1,
     'The lesson title should be the first heading in the knowledge card');
  };
  await assertCleanKnowledgeHeader();

  // Floating scratch entry must be usable after scrolling down a long question.
  await page.setViewportSize({width:1024,height:900});
  await page.locator('#academicPracticeMode').click();
  await page.locator('#openScratch').waitFor({state:'visible'});
  const fixedPosition=await page.locator('#openScratch').evaluate(el=>getComputedStyle(el).position);
  assert.equal(fixedPosition,'fixed','Pencil scratch opener follows the viewport');
  const beforeScroll=await page.locator('#openScratch').boundingBox();
  await page.evaluate(()=>window.scrollBy(0,650));
  const scrolled=await page.evaluate(()=>scrollY);
  assert.ok(scrolled>=100,'Tablet page must actually move before testing the fixed button');
  const afterScroll=await page.locator('#openScratch').boundingBox();
  assert.ok(Math.abs(beforeScroll.y-afterScroll.y)<4,
    'Floating scratch button must stay at the same screen position when scrolling');
  const scratchScrollBefore=await page.evaluate(()=>scrollY);
  await page.locator('#openScratch').click();
  assert.equal(await page.locator('#scratchOverlay').isVisible(),true);
  assert.equal(await page.locator('#openScratch').getAttribute('aria-expanded'),'true');
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scratchScrollBefore)<4,
    'Opening sketch mode must not jump back to the top of the question');
  await page.locator('#openScratch').click();
  assert.equal(await page.locator('#scratchOverlay').isVisible(),false);
  assert.equal(await page.locator('#openScratch').getAttribute('aria-expanded'),'false');
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-scratchScrollBefore)<4,
    'Closing sketch mode must preserve reading position');
  await page.setViewportSize({width:1280,height:900});
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.locator('#academicKnowledgeMode').click();

  const overview=page.locator('#knowledgeCard .kb-summary-disclosure');
  assert.equal(await overview.count(),1);
  assert.equal(await overview.evaluate(el=>el.open),false,'Course overview starts collapsed');
  assert.equal(await overview.locator('.kb-summary').isVisible(),false);
  await overview.locator('summary').click();
  assert.equal(await overview.locator('.kb-summary').isVisible(),true);
  await overview.locator('summary').click();
  assert.equal(await overview.evaluate(el=>el.open),false);
  // Browser-computed legibility checks, not just CSS source assertions.
  const metrics=await page.evaluate(()=>{
   const get=selector=>{
    const el=document.querySelector(selector),style=getComputedStyle(el);
    return {size:parseFloat(style.fontSize),weight:parseFloat(style.fontWeight),
      color:style.color,background:style.backgroundColor};
   };
   const rgb=value=>[...value.matchAll(/[\d.]+/g)].slice(0,3).map(part=>Number(part[0])/255);
   const luminance=value=>{
    const [r,g,b]=rgb(value).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*r+.7152*g+.0722*b;
   };
   const contrast=(fg,bg)=>{
    const a=luminance(fg),b=luminance(bg);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
   };
   const body=get('body');
   const chapter=get('.kb-chapter');
   const group=get('.kb-group');
   const topic=get('.kb-nav-item');
   const summary=get('.kb-summary');
   return {body,chapter,group,topic,summary,
    summaryContrast:contrast(summary.color,summary.background),
    chapterContrast:contrast(chapter.color,'rgb(246, 245, 241)')};
  });
  assert.ok(metrics.body.weight>=500,'Reading text must not be ultra-light');
  assert.ok(metrics.chapter.size>=13,'Chapter heading must be at least 13px');
  assert.ok(metrics.group.size>=15&&metrics.group.weight>=700,'Section headings should be stronger');
  assert.ok(metrics.topic.size>=14&&metrics.topic.weight>=600,'Knowledge entry should be readable');
  assert.ok(metrics.summary.size>=15,'Key principle should not shrink below 15px');
  assert.ok(metrics.summaryContrast>=7,'Green-accent key principle must have dark-text contrast');
  assert.ok(metrics.chapterContrast>=4.5,'Chapter label must meet normal-text contrast');
  await page.locator('#tabFormalKnowledge').click();
  assert.match(await page.locator('#knowledgeCard h2').innerText(),/翻译推理|条件翻译/);
  await assertCleanKnowledgeHeader();
  await page.locator('#tabDataKnowledge').click();
  // 资料分析目录按大类单层展开，不重复显示“章节名 + 同名分组”。
  assert.equal(await page.locator('#knowledgeNav .kb-chapter').count(),0,
    'Data analysis should not render a second chapter heading above its toggle');
  assert.equal(await page.locator('#knowledgeNav .kb-data-chapter').count(),5,
    'Data analysis should show one collapsible heading per major category');
  assert.equal(await page.locator('#knowledgeNav .kb-data-chapter').filter({hasText:'三、分式与比重'}).count(),1);
  // The inline knowledge directory has one vertical scroll owner: the full sidebar.
  await page.setViewportSize({width:800,height:900});
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  const knowledgeSidebar=page.locator('#knowledgeSidebar');
  const knowledgeScrollContract=await knowledgeSidebar.evaluate(side=>{
   const nav=side.querySelector('.kb-nav'),sideStyle=getComputedStyle(side),navStyle=getComputedStyle(nav);
   return {sideOverflow:sideStyle.overflowY,sideHeight:side.clientHeight,sideScrollHeight:side.scrollHeight,
    navOverflow:navStyle.overflowY,navMaxHeight:navStyle.maxHeight};
  });
  assert.equal(knowledgeScrollContract.sideOverflow,'auto','The inline sidebar owns vertical scrolling');
  assert.ok(knowledgeScrollContract.sideScrollHeight>knowledgeScrollContract.sideHeight,
    'The narrow inline sidebar must have content beyond its visible height');
  assert.equal(knowledgeScrollContract.navOverflow,'visible','The inline chapter list must not create a nested scroller');
  assert.equal(knowledgeScrollContract.navMaxHeight,'none','The inline chapter list must grow with its contents');
  for(const selector of ['.kb-aside-top','.kb-search','#knowledgeNav .kb-data-chapter']){
   await knowledgeSidebar.evaluate(side=>{side.scrollTop=0});
   const target=page.locator(selector).first();
   await target.scrollIntoViewIfNeeded();
   const box=await target.boundingBox();
   assert.ok(box&&box.width>0&&box.height>0,'Wheel target should be visible: '+selector);
   const before=await knowledgeSidebar.evaluate(side=>side.scrollTop);
   await page.mouse.move(box.x+Math.min(box.width/2,24),box.y+box.height/2);
   await page.mouse.wheel(0,240);
   await page.waitForTimeout(50);
   const after=await knowledgeSidebar.evaluate(side=>side.scrollTop);
   assert.ok(after>before,'Mouse wheel over '+selector+' must scroll the same sidebar');
  }
  await knowledgeSidebar.evaluate(side=>{side.scrollTop=0});
  const firstDataChapter=page.locator('#knowledgeNav .kb-data-chapter').first();
  await firstDataChapter.scrollIntoViewIfNeeded();
  const firstDataBox=await firstDataChapter.boundingBox();
  await page.mouse.move(firstDataBox.x+Math.min(firstDataBox.width/2,24),firstDataBox.y+firstDataBox.height/2);
  await page.mouse.wheel(0,1800);
  await page.waitForTimeout(80);
  const finalChaptersVisible=await knowledgeSidebar.evaluate(side=>{
   const viewport=side.getBoundingClientRect();
   return [...side.querySelectorAll('.kb-data-chapter')].slice(-2).map(el=>{
    const rect=el.getBoundingClientRect();
    return rect.bottom>viewport.top&&rect.top<viewport.bottom;
   });
  });
  assert.deepEqual(finalChaptersVisible,[true,true],'The fourth and fifth chapters must be reachable by scrolling over the list');
  await page.setViewportSize({width:1280,height:900});
  await knowledgeSidebar.evaluate(side=>{side.scrollTop=0});
  await page.locator('[data-knowledge-section="data-fraction-share"]').click();
  assert.equal(await page.locator('[data-knowledge-section="data-fraction-share"]').getAttribute('aria-expanded'),'true');
  assert.equal(await page.locator('#knowledgeNav .kb-nav-item').count(),3,
    'Expanded fraction chapter should directly expose its three lesson entries');
  // 第5课用户指定的J省4月环比跨年例题：完整图表可加载且手机自适应。
  await page.locator('[data-knowledge-section="data-growth-rate"]').click();
  await page.locator('[data-knowledge-topic="data-topic-course-05-growth-decomposition"]').click();
  await assertCleanKnowledgeHeader();
  const jPowerChart=page.locator('#knowledgeCard .kb-example-material img');
  assert.equal(await jPowerChart.count(),1,'J省材料只能在对应教材例题显示一次');
  await jPowerChart.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{
   const img=document.querySelector('#knowledgeCard .kb-example-material img');
   return img&&img.complete&&img.naturalWidth>0;
  },null,{timeout:15000});
  assert.ok((await jPowerChart.getAttribute('src')).includes('lesson-05-j-province-2020-cumulative-power-chart.svg'),
   '课内教材例题必须引用完整图表');
  await page.setViewportSize({width:390,height:844});
  const jChartWidths=await jPowerChart.evaluate(img=>({image:img.getBoundingClientRect().width,figure:img.closest('figure').getBoundingClientRect().width}));
  assert.ok(jChartWidths.image<=jChartWidths.figure+1,'手机图表必须缩放到材料卡片宽度内');
  await page.setViewportSize({width:1280,height:900});
  const scalingTopic=page.locator('[data-knowledge-topic="data-topic-course-03-scaling"]');
  if(await scalingTopic.count()===0)await page.locator('[data-knowledge-section="data-speed"]').click();
  await scalingTopic.click();
  await assertCleanKnowledgeHeader();
  assert.match(await page.locator('#knowledgeCard h2').innerText(),/放缩运算/);
  assert.equal(await page.locator('#knowledgeCard .kb-structured-jump button').count(),3);
  assert.equal(await page.locator('#knowledgeCard .kb-structured-group').count(),3);
  await page.setViewportSize({width:1500,height:950});
  assert.equal(await page.locator('#academicReadingRail').isVisible(),true);
  assert.ok(await page.locator('#academicReadingRail .academic-rail-link').count()>=3);
  assert.ok(await page.locator('#academicReadingRail .academic-rail-link').first()
    .evaluate(el=>parseFloat(getComputedStyle(el).fontSize))>=13,'Reading outline must be legible');
  const head=page.locator('#knowledgeCard .kb-structured-head').first();
  assert.equal(await head.evaluate(el=>getComputedStyle(el).position),'sticky');
  await head.scrollIntoViewIfNeeded();
  await page.evaluate(()=>window.scrollBy(0,260));
  const topInfo=await head.evaluate(el=>({
   top:el.getBoundingClientRect().top,header:document.querySelector('header.academic-topbar').getBoundingClientRect().height
  }));
  assert.ok(topInfo.top>=topInfo.header-3,'Sticky subsection heading should stay below masthead: '+JSON.stringify(topInfo));


  // Lesson 10.2: shared axes, original rules, exact source points and responsive cards.
  const annualTopic=page.locator('[data-knowledge-topic="data-topic-course-10-annual-change"]');
  if(await annualTopic.count()===0)await page.locator('[data-knowledge-section="data-annual-contribution"]').click();
  await annualTopic.click();
  const growthSection=page.locator('#kb-structured-annual-change-average-growth-rate');
  const methods=growthSection.locator(':scope > .kb-structured-subtopic > .kb-structured-subtopic-heading');
  assert.deepEqual(await methods.allTextContents(),['方法一：二项式展开估算法','方法二：代入验证法']);
  const substitution=growthSection.locator('#kb-structured-subtopic-annual-growth-substitution');
  assert.equal(await substitution.locator('.kb-formula-table').count(),2);
  assert.deepEqual(await growthSection.locator('.kb-structured-subtopic > .kb-structured-item > h5').allTextContents(),['二项式展开与定性判断','平方修正估算','误差方向判定','基本思想：二分法','路线一：增长倍数验证','路线二：乘积增长率验证']);
  const constantSection=page.locator('#kb-structured-annual-change-constant-growth');
  assert.deepEqual(await constantSection.locator('.kb-structured-item > h5').allTextContents(),['达到目标所需用时','追及用时','方法一：相同时间间隔，增长倍数相同','方法二：从增长量的角度估算']);
  const constantRate=constantSection.locator('#kb-structured-subtopic-annual-change-constant-rate');
  assert.equal(await constantRate.locator('.kb-structured-worked-example').count(),3);
  const tourismExample=constantRate.locator('.kb-structured-worked-example').filter({has:page.locator('h5',{hasText:'例题：中部地区文化和旅游事业费'})});
  assert.equal(await tourismExample.count(),1);
  const tourismChart=tourismExample.locator('img');
  await tourismChart.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{const img=document.querySelector('img[src="assets/data-analysis/lesson-10-culture-tourism-expenditure.svg"]');return img&&img.complete&&img.naturalWidth>0;},null,{timeout:15000});
  assert.match(await tourismExample.innerText(),/479/);
  assert.match(await tourismExample.innerText(),/选C（443.0）/);
  assert.match(await constantRate.innerText(),/800/);
  assert.match(await constantRate.innerText(),/绝对误差更小/);
  assert.equal(await constantSection.locator('.kb-formula-table').count(),0);
  const chaseExample=constantSection.locator('.kb-structured-item').filter({has:page.locator('h5',{hasText:'追及用时'})}).locator('.kb-structured-worked-example');
  assert.equal(await chaseExample.count(),1);
  const multipleChase=constantSection.locator('.kb-structured-item').filter({has:page.locator('h5',{hasText:'追及用时'})}).locator('.kb-structured-subitem').filter({has:page.locator('h6',{hasText:'题型变化：倍数追及问题'})});
  assert.equal(await multipleChase.count(),1);
  assert.match(await multipleChase.innerText(),/同时乘以 k/);
  assert.match(await multipleChase.innerText(),/同时乘以2/);
  assert.ok(await multipleChase.locator('.kb-structured-formula').count());
  const chaseChart=chaseExample.locator('img');
  await chaseChart.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>{const img=document.querySelector('img[src="assets/data-analysis/lesson-10-supercomputing-services-2016-2021.svg"]');return img&&img.complete&&img.naturalWidth>0;},null,{timeout:15000});
  assert.match(await chaseExample.innerText(),/32.6/);
  assert.match(await chaseExample.innerText(),/2023/);
  await page.setViewportSize({width:390,height:844});
  const chaseWidths=await chaseChart.evaluate(img=>({image:img.getBoundingClientRect().width,figure:img.closest('figure').getBoundingClientRect().width}));
  assert.ok(chaseWidths.image<=chaseWidths.figure+1,'Chase example chart fits mobile content');
  await page.setViewportSize({width:1500,height:950});
  assert.match(await substitution.innerText(),/二分法/);
  assert.match(await substitution.innerText(),/735.21/);
  const multipleRoute=substitution.locator('.kb-structured-item').filter({has:page.locator('h5',{hasText:'路线一：增长倍数验证'})});
  assert.equal(await multipleRoute.count(),1);
  assert.match(await multipleRoute.innerText(),/年均增长倍数为 n，年份差为 m/);
  assert.equal(await multipleRoute.locator('[data-da-tex]').filter({hasText:/n/}).count()>=1,true);
  assert.equal(await multipleRoute.locator('[data-da-tex]').evaluateAll(els=>els.some(el=>el.dataset.daTex.includes('n^m'))),true);
  assert.match(await multipleRoute.innerText(),/代入倍数偏大/);
  const curveCards=page.locator('#knowledgeCard .kb-error-card');
  assert.equal(await curveCards.count(),3);
  assert.equal(await page.locator('#knowledgeCard .kb-error-chart').count(),3);
  assert.equal(await page.locator('#knowledgeCard .kb-error-line[data-last-x="20"]').count(),3);
  assert.equal(await page.locator('#knowledgeCard .kb-error-zero').count(),3);
  assert.equal(await page.locator('#knowledgeCard .kb-error-comparison table').count(),0);
  assert.match(await curveCards.nth(0).innerText(),/低于20%[\s\S]*偏小[\s\S]*向上取/);
  assert.match(await curveCards.nth(1).innerText(),/低于18%[\s\S]*偏大[\s\S]*向下取/);
  assert.match(await curveCards.nth(2).innerText(),/低于20%[\s\S]*偏大[\s\S]*向下取/);
  for(const width of [1500,1024,390,320]){
   await page.setViewportSize({width,height:900});
   const layout=await page.locator('#knowledgeCard .kb-error-cards').evaluate(el=>{
    const box=el.getBoundingClientRect(),cards=[...el.children].map(c=>c.getBoundingClientRect());
    return {columns:getComputedStyle(el).gridTemplateColumns.split(' ').length,width:box.width,
     fits:cards.every(c=>c.left>=box.left-1&&c.right<=box.right+1),
     noOverflow:document.documentElement.scrollWidth<=document.documentElement.clientWidth+1};
   });
   assert.equal(layout.columns,layout.width>=600?3:1,'Curve card count follows available content width');
   assert.ok(layout.fits&&layout.noOverflow,'Curve comparison stays within the page at '+width);
  }
  await page.setViewportSize({width:1500,height:950});

  const contributionTopic=page.locator('[data-knowledge-topic="data-topic-course-11-growth-contribution"]');
  await contributionTopic.click();
  const contribution=page.locator('#kb-structured-growth-contribution-concepts');
  await contribution.waitFor({state:'visible'});
  assert.equal(await contribution.locator('.kb-structured-worked-example').count(),1);
  assert.match(await contribution.innerText(),/部分增量占整体增量的比重/);
  assert.match(await contribution.innerText(),/24221.98/);
  assert.match(await contribution.innerText(),/选D/);
  assert.match(await contribution.innerText(),/部分增量占整体基期量的比重/);
  const conversion=page.locator('#kb-structured-growth-contribution-formula-conversion');
  assert.deepEqual(await conversion.locator('.kb-structured-item > h4').allTextContents(),['增长贡献率的公式转换','拉动增长率的公式转换']);
  assert.match(await conversion.innerText(),/当增速比或现期比比较明显时/);
  assert.match(await conversion.innerText(),/百化分、份数法/);
  assert.match(await conversion.innerText(),/分式值之比等于分母比的倒数/);
  assert.ok(await conversion.locator('[data-da-tex]').count()>=6);
  const otherFormulas=page.locator('#kb-structured-growth-contribution-other-formulas');
  assert.deepEqual(await otherFormulas.locator('.kb-structured-item > h4').allTextContents(),['拉动增长率与增长贡献率的关系','增长贡献率与基期比重、现期比重的关系']);
  const contributionExamples=otherFormulas.locator('.kb-structured-worked-example');
  assert.equal(await contributionExamples.count(),2);
  assert.match(await contributionExamples.nth(0).innerText(),/2707.0/);
  assert.match(await contributionExamples.nth(0).innerText(),/判断正确/);
  assert.match(await contributionExamples.nth(1).innerText(),/39.15/);
  assert.match(await contributionExamples.nth(1).innerText(),/排除A、B/);
  assert.match(await contributionExamples.nth(1).innerText(),/选C/);
  assert.ok(await otherFormulas.locator('[data-da-tex]').count()>=10);

  await page.locator('#academicPracticeMode').click();
  await page.locator('.choice').first().waitFor({state:'visible'});
  assert.equal(await page.locator('#practiceView>aside .site-tabs').count(),1);
  assert.equal(await page.locator('#examOpenLibrary').count(),0);
  assert.equal(await page.locator('#examRelatedList .exam-category-toggle').first().isVisible(),true);
  const scrollModes=await page.evaluate(()=>{
    const style=sel=>getComputedStyle(document.querySelector(sel));
    return {
      aside:style('#practiceView>aside').overflowY,
      directory:style('#practiceView>aside>.exam-practice-side').overflowY,
      tabsFlex:style('#practiceView>aside>.site-tabs').flexShrink,
      material:style('#card .da-material-body').overflowY,
      table:document.querySelector('#card .da-table-scroll')?style('#card .da-table-scroll').overflowX:'none',
      drawerClosed:document.querySelector('#examLibraryDrawer').hidden,
    };
  });
  assert.equal(scrollModes.aside,'hidden','Sidebar shell itself must not scroll');
  assert.equal(scrollModes.directory,'auto','Only the question directory should scroll');
  assert.equal(scrollModes.tabsFlex,'0','Module switcher must not shrink with the scrollable directory');
  const railScroll=await page.evaluate(()=>{
   const aside=document.querySelector('#practiceView>aside');
   const tabs=aside.querySelector('.site-tabs');
   const pane=aside.querySelector('.exam-practice-side');
   const before=tabs.getBoundingClientRect().top;
   pane.scrollTop=pane.scrollHeight;
   return {before,after:tabs.getBoundingClientRect().top,paneTop:pane.scrollTop,
     paneMax:pane.scrollHeight-pane.clientHeight,asideScroll:aside.scrollTop,
     tabCount:tabs.querySelectorAll('.module-group:not([hidden])').length};
  });
  assert.equal(railScroll.tabCount,4,'All four practice module switches remain in the fixed upper region');
  assert.ok(railScroll.paneMax>0&&railScroll.paneTop>0,'Question directory has its own scroll range');
  assert.equal(railScroll.asideScroll,0,'Scrolling the directory must not scroll the sidebar shell');
  assert.ok(Math.abs(railScroll.before-railScroll.after)<1,'Study Library and module switches stay stationary while the directory scrolls');
  assert.equal(scrollModes.material,'visible','Material should use page scrolling');
  if(scrollModes.table!=='none')assert.equal(scrollModes.table,'visible','Material tables must not scroll horizontally');
  assert.equal(scrollModes.drawerClosed,true,'Full catalog is closed by default');
  await page.locator('#tabFormalPractice').click();
  assert.equal(await page.locator('#practiceView>aside>.site-tabs .module-group:visible').count(),4);
  const tabsAfterSwitch=await page.locator('#practiceView>aside>.site-tabs').boundingBox();
  assert.ok(Math.abs(tabsAfterSwitch.y-railScroll.before)<1,'Module switching must not move the fixed upper region');
  await page.locator('#tabDataPractice').click();
  const dataTargetId='data-2019-tier-one-city-congestion-ranking-from-2020';
  const dataCategory=await page.evaluate(id=>QUESTIONS.find(q=>q.id===id)?.knowledgeNodeId,dataTargetId);
  const targetCategory=page.locator('#examRelatedList .exam-category-toggle[data-category="'+dataCategory+'"]');
  if(await targetCategory.getAttribute('aria-expanded')!=='true')await targetCategory.click();
  const targetEntry=page.locator('#examRelatedList .exam-related-entry[data-question-id="'+dataTargetId+'"]');
  await targetEntry.waitFor({state:'visible'});
  await targetEntry.click();
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false);
  assert.equal(await page.evaluate(()=>active),'data-2019-tier-one-city-congestion-ranking-from-2020');
  assert.equal(await page.locator('#card .ask').innerText(),await page.evaluate(()=>QUESTIONS.find(q=>q.id===active).ask));
  assert.equal(await page.locator('#card .title,#card .stem,#card .da-overline,#card .da-material-header,#card [data-da-toggle]').count(),0);
  assert.match(await page.locator('#examRelatedList .exam-related-title').first().innerText(),/^\d{2,}$/);
  assert.equal(await page.locator('#card .da-table-scroll').first().evaluate(el=>getComputedStyle(el).overflowX),'visible');
  assert.equal(await page.locator('#examRelatedList .exam-related-entry').count(),await page.evaluate(id=>{const key=QUESTIONS.find(q=>q.id===id).knowledgeNodeId;return QUESTIONS.filter(q=>q.knowledgeNodeId===key).length},dataTargetId));
  assert.equal(await page.locator('.da-table-view-btn').count(),3,'Two metric tabs plus full data');
  assert.equal(await page.locator('.da-table-pane').count(),1,'Default shows one coherent group');
  assert.equal(await page.locator('.da-table-pane tbody tr').count(),19);
  await page.locator('.da-table-view-btn[data-da-group="all"]').click();
  assert.equal(await page.locator('.da-table-pane').count(),2);
  assert.equal(await page.locator('.da-table-pane tbody tr').count(),38,'All 19 cities are preserved in each group');
  const allHeaders=await page.locator('.da-table-pane th').allTextContents();
  assert.equal(new Set(allHeaders).size,7,'All seven original table fields remain present');
  assert.ok(allHeaders.some(x=>x.includes('地铁线路网密度')));
  await page.locator('.da-table-view-btn[data-da-group="1"]').click();
  assert.equal(await page.locator('.da-table-pane').count(),1,'Switch back to one grouped table');
  assert.equal(await page.locator('.da-table-pane th').count(),4);

  // Verify *computed* typographic hierarchy for each subject in desktop mode.
  const practiceSizes=async()=>page.locator('#card').evaluate(card=>{
    const size=selector=>card.querySelector(selector)?parseFloat(getComputedStyle(card.querySelector(selector)).fontSize):null;
    const weight=selector=>card.querySelector(selector)?parseFloat(getComputedStyle(card.querySelector(selector)).fontWeight):null;
    return {title:size('.title'),stem:size('.stem'),ask:size('.ask'),
      option:size('.choice'),titleWeight:weight('.title'),optionWeight:weight('.choice')};
  });
  for(const subject of ['#tabPractice','#tabFormalPractice','#tabDataPractice']){
    await page.locator(subject).click();
    assert.equal(await page.locator('#card .label').filter({hasText:/^原始题干$/}).count(),0,'Practice cards must not show a redundant original-stem label');
    const m=await practiceSizes();
    if(subject==='#tabDataPractice'){assert.equal(m.title,null);assert.equal(m.stem,null);assert.ok(m.ask>=18&&m.option>=16);continue;}
    assert.ok(m.title<=16,'Generated title should be small metadata: '+JSON.stringify(m));
    assert.ok(m.stem>=18,'Stem must be comfortable to read: '+JSON.stringify(m));
    assert.equal(await page.locator('#card .stem').textContent(),await page.evaluate(()=>QUESTIONS.find(q=>q.id===active)?.stem),'Removing the label must preserve the full original stem');
    assert.ok(m.option>=16&&m.stem>m.option,'Stem must be larger than options: '+JSON.stringify(m));
    assert.ok(m.ask>=m.stem,'Actual question should be visually prominent: '+JSON.stringify(m));
    assert.ok(m.title<=m.option,'Generated heading must not be larger than the options');
    assert.ok(m.titleWeight<=m.optionWeight,'Generated heading should not be heavier than answer choices');
  }
  // Personal important marks are user progress, available in every practice module.
  for(const subject of ['#tabPractice','#tabFormalPractice','#tabDataPractice','#tabVerbalPractice']){
   await page.locator(subject).click();
   const id=await page.evaluate(()=>QUESTIONS.find(q=>q.important!==true)?.id);
   assert.ok(id,'Each module has a question available for a personal important mark: '+subject);
   await page.evaluate(id=>openPractice(id),id);
   const toggle=page.locator('#importantToggle');
   assert.equal(await toggle.getAttribute('aria-pressed'),'false',subject+' starts unmarked');
   await toggle.click();
   assert.equal(await page.locator('#importantToggle').getAttribute('aria-pressed'),'true',subject+' toggles the personal mark on');
   assert.equal(await page.locator('#importantToggle').evaluate(el=>getComputedStyle(el).color),'rgb(150, 120, 60)',subject+' uses the restrained gold star accent');
   assert.equal(await page.evaluate(id=>state[id]?.personalImportant===true,id),true,subject+' saves the user flag into progress');
   assert.notEqual(await page.evaluate(id=>QUESTIONS.find(q=>q.id===id)?.important===true,id),true,subject+' does not mutate curated question data');
   assert.equal(await page.locator('#examRelatedList .exam-related-entry[data-question-id="'+id+'"] .nav-star').count(),1,subject+' shows the star in the desktop directory');
   await page.locator('#importantFilter').click();
   assert.equal(await page.locator('#examRelatedList .exam-related-entry[data-question-id="'+id+'"]').count(),1,subject+' personal marks participate in the important filter');
   await page.locator('#importantFilter').click();
   await page.locator('#importantToggle').click();
   assert.equal(await page.evaluate(id=>state[id]?.personalImportant===true,id),false,subject+' can remove the personal mark');
   assert.equal(await page.locator('#examRelatedList .exam-related-entry[data-question-id="'+id+'"] .nav-star').count(),0,subject+' removes the star from the desktop directory');
  }
  await page.locator('#tabDataPractice').click();

  // All categories match the existing question bank. Only one group may be open;
  // expanding a group must not switch questions, reset the answer, or renumber.
  for(const width of [1500,1024,768]){
   await page.setViewportSize({width,height:950});
   for(const moduleTab of ['#tabPractice','#tabFormalPractice','#tabDataPractice']){
    await page.locator(moduleTab).click();
    const actionRow=page.locator('.practice-actions');
    assert.equal(await actionRow.locator('#submit').count(),1,'Submit stays in the left action group');
    assert.equal(await actionRow.locator('#prev').count(),1,'Previous navigation is in the answer action row');
    assert.equal(await actionRow.locator('#next').count(),1,'Next navigation is in the answer action row');
    const stateControlMetrics=await page.evaluate(()=>{
      const group=document.querySelector('.practice-action-controls');
      const controls=[...group.querySelectorAll('.practice-icon-button')].filter(el=>getComputedStyle(el).display!=='none');
      const measure=el=>{const rect=el.getBoundingClientRect(),style=getComputedStyle(el);return {width:rect.width,height:rect.height,radius:style.borderRadius,fontSize:style.fontSize,border:style.borderTopWidth,text:el.querySelector('.practice-action-label')?.getClientRects().length?'visible':'',svg:el.querySelector('svg')!==null}};
      return {count:controls.length,wrap:getComputedStyle(group).flexWrap,controls:controls.map(measure),
        names:controls.map(el=>el.getAttribute('aria-label')||el.querySelector('input')?.getAttribute('aria-label')),
        titles:controls.map(el=>el.getAttribute('title'))};
    });
    assert.equal(stateControlMetrics.count,4,'The four question actions are icon-only controls');
    assert.equal(stateControlMetrics.wrap,'nowrap','All four action icons stay on one row');
    assert.ok(stateControlMetrics.controls.every(c=>c.width===44&&c.height===44&&c.svg&&c.text===''&&c.border==='0px'),
      'Each action is a flat 44px icon target without text or border: '+JSON.stringify(stateControlMetrics));
    assert.ok(stateControlMetrics.names.every(Boolean)&&stateControlMetrics.titles.every(Boolean),
      'Icon-only controls retain accessible names and hover titles');
    assert.equal(stateControlMetrics.controls[2].radius,stateControlMetrics.controls[3].radius,'Review and important icons share the same hit-area shape');
    await page.locator('#review').check();
    assert.ok(await page.locator('.practice-review-toggle').evaluate(el=>el.classList.contains('is-active')),'Review icon gets a green active state');
    await page.locator('#review').uncheck();
    const actionLayout=await page.evaluate(()=>{
     const row=document.querySelector('.practice-actions').getBoundingClientRect();
     const submit=document.querySelector('#submit').getBoundingClientRect();
     const nav=document.querySelector('.practice-inline-nav').getBoundingClientRect();
     const controls=document.querySelector('.practice-action-controls').getBoundingClientRect();
     return {rowRight:row.right,rowWidth:row.width,controlsWidth:controls.width,navWidth:nav.width,
      navRight:nav.right,submitTop:submit.top,submitBottom:submit.bottom,navTop:nav.top};
    });
    assert.ok(actionLayout.navRight>=actionLayout.rowRight-2,'Previous/next controls stay flush to the right edge of the answer action row');
    const navControlMetrics=await page.evaluate(()=>{const nav=document.querySelector('.practice-inline-nav');return [...nav.querySelectorAll('.practice-nav-icon')].map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {id:el.id,width:r.width,height:r.height,text:el.textContent.trim(),svg:el.querySelector('svg')!==null,aria:el.getAttribute('aria-label'),title:el.title,border:s.borderTopWidth}})});
    assert.equal(navControlMetrics.length,2,'Question navigation has two icon controls');
    assert.ok(navControlMetrics.every(c=>c.width===44&&c.height===44&&c.text===''&&c.svg&&c.aria&&c.title&&c.border==='0px'),'Previous/next match the flat 44px icon-control style: '+JSON.stringify(navControlMetrics));

    assert.ok(Math.abs(actionLayout.submitTop-actionLayout.navTop)<2||actionLayout.navTop>=actionLayout.submitBottom-2,
     'Question navigation shares the icon row when space allows, otherwise wraps below without overlapping: '+JSON.stringify({width,...actionLayout}));
    const directory=page.locator('#examRelatedList');
    if(moduleTab==='#tabDataPractice'){
     const toggles=directory.locator('.exam-category-toggle');
     const original=await page.evaluate(isData=>{
      const catalog=orderedQuestions();
      return {active,groups:isData?KNOWLEDGE.sections.flatMap(section=>(section.topics||[]).flatMap(topic=>(topic.contentSections||[]).map(leaf=>({category:leaf.id,ids:catalog.filter(q=>q.knowledgeNodeId===leaf.id).map(q=>q.id)})).filter(group=>group.ids.length))):(currentModule==='formal'?ExamPractice.formalCategoryOrder(catalog):[...new Set(catalog.map(q=>q.category))]).map(category=>({category,ids:catalog.filter(q=>q.category===category).map(q=>q.id)}))};
     },moduleTab==='#tabDataPractice');
     assert.deepEqual(await toggles.evaluateAll(els=>els.map(el=>el.dataset.category)),original.groups.map(g=>g.category));
     assert.equal(await directory.locator('[aria-expanded="true"]').count(),1);
     assert.equal(await page.locator('#examMobileLibrary').isVisible(),false);
     assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false);
     for(const group of original.groups){
      const i=original.groups.findIndex(g=>g.category===group.category);
      const exact=toggles.nth(i);
      if(await exact.getAttribute('aria-expanded')!=='true')await exact.click();
      assert.equal(await directory.locator('[aria-expanded="true"]').count(),1);
      assert.deepEqual(await directory.locator('.exam-related-entry').evaluateAll(els=>els.map(el=>el.dataset.questionId)),group.ids,'Complete category, no five-question cap');
      assert.equal(await page.evaluate(()=>active),original.active,'Expanding category does not navigate');
      const numbers=group.ids.map((_,i)=>String(i+1).padStart(2,'0'));
      assert.deepEqual(await directory.locator('.exam-related-title').allTextContents(),numbers);
     }
     assert.ok(original.groups.length>1,'Each study module should expose multiple categories for boundary testing');
     if(moduleTab==='#tabFormalPractice'){
      const formalLeaves=directory.locator('.exam-taxonomy-course .exam-category-toggle');
      const formalNames=['入选名额','分组与排期','一一对应与关系网络','非一一对应匹配','排序推理','宫格推理','其他'];
      assert.deepEqual(await formalLeaves.locator('.exam-category-name').allTextContents(),formalNames);
      assert.deepEqual(await formalLeaves.locator('.exam-category-count').allTextContents(),await page.evaluate(names=>names.map(name=>String(QUESTIONS.filter(q=>q.category==='综合推理-'+name).length)),formalNames));
      assert.equal(await directory.locator('.exam-taxonomy-course-title').innerText(),'综合推理');
      assert.equal(await directory.locator('.exam-directory-empty').innerText(),'暂无题目');
     }
     const populatedGroups=original.groups.filter(g=>g.ids.length);
     const firstGroup=populatedGroups[0],secondGroup=populatedGroups[1];
     const firstBoundary=firstGroup.ids.at(-1),nextCategoryFirst=secondGroup.ids[0];
     await toggles.nth(0).click();
     await directory.locator('.exam-category-group').first().locator('.exam-related-entry').last().click();
     assert.equal(await page.evaluate(()=>active),firstBoundary,'Last question in the first category is selected');
     assert.equal(await page.locator('#next').isDisabled(),false,'Next remains available at a category boundary');
     await page.locator('#next').click();
     assert.equal(await page.evaluate(()=>active),nextCategoryFirst,'Next advances to the first question in the next category');
     assert.equal(await directory.locator('.exam-category-toggle[aria-expanded="true"]').getAttribute('data-category'),secondGroup.category,
      'Directory follows the category entered by continuous navigation');
     await page.evaluate(()=>document.activeElement?.blur());
     const beforeKeys=await page.evaluate(()=>({id:active,visit:JSON.stringify(ExamPractice.view(active))}));
     for(const key of ['a','b','c','d','e','Control+c','Meta+c','Enter','ArrowLeft','ArrowRight'])await page.keyboard.press(key);
     assert.deepEqual(await page.evaluate(()=>({id:active,visit:JSON.stringify(ExamPractice.view(active))})),beforeKeys,'Global study shortcuts must not select, submit or navigate');
     const targetId=populatedGroups.at(-1).ids.at(-1);
     const lastGroup=directory.locator('.exam-category-group').filter({has:page.locator('.exam-category-toggle[data-category="'+populatedGroups.at(-1).category+'"]')});
     const lastToggle=lastGroup.locator('.exam-category-toggle');
     if(await lastToggle.getAttribute('aria-expanded')!=='true')await lastToggle.click();
     await lastGroup.locator('.exam-related-entry').last().click();
     assert.equal(await page.evaluate(()=>active),targetId,'Last question in the module is navigable');
     assert.equal(await directory.locator('.exam-related-entry.active').getAttribute('data-question-id'),targetId);
     assert.equal(await directory.locator('[aria-expanded="true"]').count(),1);
     assert.equal(await page.locator('#next').isDisabled(),true,'Only the final visible question in the module disables next');
     const orderedIds=populatedGroups.flatMap(group=>group.ids);
     assert.ok(orderedIds.length>1);
     await page.locator('#prev').click();
     assert.equal(await page.evaluate(()=>active),orderedIds.at(-2));
     await page.locator('#next').click();
     assert.equal(await page.evaluate(()=>active),targetId);
 
     // Same category toggle can collapse and expand without changing current visit.
     await directory.locator('[aria-expanded="true"]').click();
     assert.equal(await directory.locator('[aria-expanded="true"]').count(),0);
     assert.equal(await page.evaluate(()=>active),targetId);
     await lastToggle.click();
     assert.equal(await directory.locator('[aria-expanded="true"]').count(),1);
 
    }else{
     assert.ok(await directory.locator('.exam-related-entry.active').count()>=1,
      'The active question remains visible in its knowledge-linked topic');
    }
   }
  }
  await page.setViewportSize({width:1500,height:950});
  await page.locator('#tabDataPractice').click();

  assert.equal(await page.locator('#academicPracticeMode').getAttribute('aria-pressed'),'true');
  await page.locator('#show').click();
  assert.equal(await page.locator('.result').count(),1,'Explanation still opens');
  await page.locator('#show').click();
  assert.equal(await page.locator('.result').count(),0,'Explanation still closes');
  await page.evaluate(()=>openPractice(QUESTIONS[0].id));
  await page.setViewportSize({width:390,height:844});
  const mobileType=await practiceSizes();
  assert.ok(mobileType.title===null&&mobileType.stem===null&&mobileType.option>=16
    &&mobileType.ask>=17,
    'Phone type hierarchy should also emphasize the actual stem: '+JSON.stringify(mobileType));
  const mobileStateControls=await page.evaluate(()=>{
   const group=document.querySelector('.practice-action-controls');
   const controls=[...group.querySelectorAll('.practice-icon-button')].filter(el=>getComputedStyle(el).display!=='none');
   return {count:controls.length,groupHeight:group.getBoundingClientRect().height,
    dimensions:controls.map(el=>({id:el.id,width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height}))};
  });
  assert.equal(mobileStateControls.count,5,'Phone exposes four labeled actions and the submit button');
  assert.equal(mobileStateControls.groupHeight,50,'Phone actions remain on one in-flow row');
  assert.ok(mobileStateControls.dimensions.filter(x=>x.id!=='submit').every(x=>x.width===42&&x.height===50),'Phone action targets include icon labels and 42×50px hit areas');
  assert.deepEqual(mobileStateControls.dimensions.find(x=>x.id==='submit')&&{width:mobileStateControls.dimensions.find(x=>x.id==='submit').width,height:mobileStateControls.dimensions.find(x=>x.id==='submit').height},{width:78,height:42});
  await page.waitForFunction(()=>document.querySelector('.site-tabs')?.parentElement===document.body);
  assert.equal(await page.locator('header.academic-topbar #authPanel').count(),1);
  assert.equal(await page.locator('#practiceView #authPanel').count(),0);
  assert.equal(await page.locator('#cloudEntry').isVisible(),true);
  await page.locator('#cloudEntry').click();
  assert.equal(await page.locator('#authPanel').isVisible(),true);
  const cloudBox=await page.locator('#authPanel').boundingBox();
  assert.ok(cloudBox.x>=0&&cloudBox.x+cloudBox.width<=391,'Mobile cloud panel fits viewport');
  await page.locator('#closeCloudPanel').click();
  assert.equal(await page.locator('#authPanel').isVisible(),false);
  await page.locator('#academicKnowledgeMode').click();
  await page.locator('#cloudEntry').click();
  assert.equal(await page.locator('#authPanel').isVisible(),true,'Cloud entry also opens from knowledge mode');
  await page.locator('#academicPracticeMode').click();
  assert.equal(await page.locator('#authPanel').isVisible(),false,'Clicking outside closes the cloud panel');
  assert.equal(await page.locator('#examMobileLibrary').isVisible(),true);
  const elements=await page.evaluate(()=>{
    const body=document.querySelector('#card .da-material-body');
    const zones=document.querySelectorAll('#card .da-layout>*');
    return {overflow:getComputedStyle(body).overflowY,
      materialTop:zones[0].getBoundingClientRect().top,
      questionTop:zones[1].getBoundingClientRect().top};
  });
  assert.equal(elements.overflow,'visible');
  assert.ok(elements.materialTop<elements.questionTop,'On phones full material comes before question');
  await page.locator('#examMobileLibrary').click();
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),true);
  await page.locator('#examDrawerClose').click();

  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),false,
    'Full bank stays closed in normal mobile reading mode');
  await page.locator('#examMobileLibrary').click();
  await page.locator('#examLibraryDrawer [data-layout-mode="search"]').click();
  const mobileSearch=page.getByRole('textbox',{name:'搜索题干和选项'});
  assert.equal(await mobileSearch.isVisible(),true);
  const mobileFixture=await page.evaluate(()=>{const q=QUESTIONS.find(q=>q.options?.some(o=>o.length>2));return {id:q.id,option:q.options.find(o=>o.length>2)}});
  await mobileSearch.fill(mobileFixture.option);
  await page.locator('[data-search-question-id='+JSON.stringify(mobileFixture.id)+']').waitFor({state:'visible'});
  await mobileSearch.press('Escape');
  assert.equal(await mobileSearch.isVisible(),false);
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(),true);
  await page.locator('#examDrawerClose').click();
  assert.equal(await page.locator('#questionList .exam-mobile-category-heading').count(),await page.evaluate(()=>new Set(QUESTIONS.map(q=>q.category)).size));
  assert.equal(await page.locator('#questionList .nav-item.active .nav-title').innerText(),'01');
  const navFont=await page.locator('#questionList .nav-title').first()
    .evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  assert.ok(navFont>=14,'Mobile question catalog title must remain readable');
  const nextInCategory=await page.evaluate(()=>QUESTIONS.filter(q=>q.category===QUESTIONS.find(x=>x.id===active).category)[1].id);
  assert.equal(await page.locator('.practice-inline-nav').evaluate(el=>getComputedStyle(el).display),'none','Phone removes the previous/next controls');
  await page.evaluate(id=>openPractice(id),nextInCategory);
  assert.equal(await page.evaluate(()=>active),nextInCategory);
  await page.waitForFunction(()=>{
   const top=document.getElementById('card').getBoundingClientRect().top;
   const header=document.querySelector('header.academic-topbar').getBoundingClientRect().height;
   const tabs=document.querySelector('#mobileSubjectTabs').getBoundingClientRect().height;
   const toolbar=document.querySelector('.exam-practice-bar').getBoundingClientRect().height;
   return top>=header+tabs+toolbar-2&&top<=header+tabs+toolbar+30;
  });
  const dims=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
  assert.ok(dims.page<=dims.viewport+1,'Mobile horizontal overflow '+JSON.stringify(dims));
  await page.setViewportSize({width:320,height:720});
  const narrowActionGroup=await page.locator('.practice-action-controls').boundingBox();
  assert.equal(narrowActionGroup.height,50,'320px phone keeps the labeled action row on one line');
  const narrow=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
  assert.ok(narrow.page<=narrow.viewport+1,'320px viewport must not overflow after typography enlargement '+JSON.stringify(narrow));
  if(await page.locator('#card .da-table-scroll').count()){
   const tableOverflow=await page.locator('#card .da-table-scroll').first().evaluate(el=>({
     width:el.clientWidth,scroll:el.scrollWidth
   }));
   assert.ok(tableOverflow.scroll<=tableOverflow.width+1,
     'Grouped data table must not create an inner horizontal scrollbar '+JSON.stringify(tableOverflow));
  }
  assert.deepEqual(errors,[],'No app JavaScript errors');
  console.log('Academic UI browser checks OK: tabs, lessons, cards, rail, sticky headings, practice, mobile paging');
 }finally{await context.close();await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
