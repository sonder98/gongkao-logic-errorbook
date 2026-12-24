const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const target=process.env.TEST_URL||'http://127.0.0.1:8000/';
const accounts={
 a:{id:'00000000-0000-4000-8000-000000000061',email:'practice-a@example.test'},
 b:{id:'00000000-0000-4000-8000-000000000062',email:'practice-b@example.test'}
};
const cloudRows=new Map();
async function signedPage(browser,account){
 const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 await context.exposeFunction('__practiceCommentRequest',cmd=>{
  if(cmd.table!=='practice_comments')return {data:[],error:null};
  if(cmd.mode==='list'){
   const rows=[...cloudRows.values()].filter(row=>Object.entries(cmd.filters).every(([key,value])=>row[key]===value)).sort((a,b)=>a.question_id.localeCompare(b.question_id));
   return {data:rows.slice(cmd.start,cmd.end+1),error:null};
  }
  const id=cmd.payload.question_id||cmd.filters.question_id;
  const module=cmd.payload.module||cmd.filters.module;
  const key=account.id+':'+module+':'+id;
  const old=cloudRows.get(key),now=new Date().toISOString();
  if(cmd.mode==='insert'){
   if(cmd.payload.user_id!==account.id)return {data:null,error:{code:'42501'}};
   if(old)return {data:null,error:{code:'23505'}};
   const row={...cmd.payload,version:1,created_at:now,updated_at:now};cloudRows.set(key,row);return {data:[row],error:null};
  }
  if(!old||old.version!==cmd.filters.version||cmd.filters.user_id!==account.id)return {data:[],error:null};
  const row={...old,...cmd.payload,version:old.version+1,updated_at:now};cloudRows.set(key,row);return {data:[row],error:null};
 });
 await context.addInitScript(account=>{
  window.__fakeSupabase={createClient:()=>({
   auth:{
    getSession:async()=>({data:{session:{user:account}},error:null}),
    onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})
   },
   from:table=>{
    let mode='list',payload=null,filters={},start=0,end=499;
    const request=()=>window.__practiceCommentRequest({table,mode,payload,filters,start,end});
    const q={
     select(){return q},eq(key,value){filters[key]=value;return q},order(){return q},range(a,b){start=a;end=b;return q},
     insert(value){mode='insert';payload=value;return q},update(value){mode='update';payload=value;return q},
     maybeSingle(){return Promise.resolve({data:null,error:null})},
     then(resolve,reject){return request().then(resolve,reject)}
    };
    return q;
   },
   rpc:()=>Promise.resolve({data:[],error:null})
  })};
 },account);
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('https://cdn.jsdelivr.net/npm/@supabase/**',route=>route.fulfill({contentType:'application/javascript',body:'window.supabase=window.__fakeSupabase;'}));
 await page.goto(target,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>typeof personalReady!=='undefined'&&personalReady);
 return {context,page,errors};
}
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const a=await signedPage(browser,accounts.a),b=await signedPage(browser,accounts.a),other=await signedPage(browser,accounts.b);
 try{
  await a.page.locator('#tabVerbalPractice').click();
  await a.page.waitForFunction(()=>currentModule==='verbal'&&QUESTIONS.length>0);
  const seed=await a.page.evaluate(()=>{
   const category='逻辑填空';
   const questions=QUESTIONS.filter(q=>q.category===category);
   const outside=QUESTIONS.find(q=>q.category==='中心理解');
   return {category,first:questions[0].id,second:questions[1].id,third:questions[2].id,
    thirdSubcategory:questions[2].subcategory||'未分类',outside:outside.id,outsideCategory:outside.category};
  });
  assert.ok(seed.category&&seed.first&&seed.second&&seed.third&&seed.outside,'A verbal category with at least three questions is available');
  await a.page.evaluate(seed=>{
   const ids=QUESTIONS.filter(q=>q.category===seed.category).map(q=>q.id);
   state[ExamPractice.layoutKey('verbal',seed.category)]={personalLayout:{order:[seed.third,...ids.filter(id=>id!==seed.third)],groups:[]}};
   openPractice(seed.first);
  },seed);
  const visibleLabel=async id=>a.page.evaluate(id=>{
   const question=QUESTIONS.find(q=>q.id===id),all=orderedQuestions();
   return ExamPractice.categoryLabel(all,question)+' · 第'+String(ExamPractice.categoryNumber(all,question)).padStart(2,'0')+'题';
  },id);
  const closedCard=await a.page.locator('#card').boundingBox();
  await a.page.locator('#practiceCommentsToggle').click();
  const panel=a.page.locator('#practiceCommentsRail');
  await panel.waitFor({state:'visible'});
  await panel.locator('.pc-head-scope strong').getByText(seed.category,{exact:true}).waitFor();
  assert.equal(await panel.locator('.pc-head-top .pc-status').count(),1,'Sync status stays in the compact header');
  assert.equal(await panel.locator('.pc-head-main .pc-add-comment').count(),1,'New-comment action stays in the compact header');
  assert.ok(await panel.locator('.pc-head').evaluate(el=>el.getBoundingClientRect().height<100),'The compact header stays below 100px');
  const openCard=await a.page.locator('#card').boundingBox(),panelBox=await panel.boundingBox();
  assert.ok(panelBox.width>=340&&panelBox.x+panelBox.width<=1441,'Desktop comment rail fits beside the question');
  assert.ok(openCard.width<closedCard.width,'Opening comments narrows the question column');
  assert.ok(openCard.x<=closedCard.x+8,'Question card does not drift right when comments open');
  let previousWide={question:openCard.width,rail:panelBox.width};
  for(const width of [1920,2560]){
   await a.page.setViewportSize({width,height:900});
   const geometry=await a.page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const shell=rect('#practiceView'),question=rect('#card'),rail=rect('#practiceCommentsRail'),nav=rect('#practiceView > aside');
    return {shell:shell.width,viewport:document.documentElement.clientWidth,question:question.width,rail:rail.width,
     overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
     fits:nav.right<=question.left+1&&question.right<=rail.left+1&&rail.right<=innerWidth+1};
   });
   assert.ok(Math.abs(geometry.shell-geometry.viewport)<20&&geometry.overflow<=1&&geometry.fits,'Wide comment workspace fills viewport without overlap: '+JSON.stringify(geometry));
   assert.ok(geometry.question>previousWide.question+30&&geometry.rail>previousWide.rail+30,'Question and comment columns both grow: '+JSON.stringify(geometry));
   previousWide=geometry;
  }
  await a.page.setViewportSize({width:1440,height:900});
  await panel.locator('.pc-add-comment').click();
  const field=panel.locator('.pc-field');
  await field.fill('以下两题有共性：');
  await panel.getByRole('button',{name:'＋ 引用题目'}).click();
  const search=panel.getByRole('searchbox',{name:'搜索要引用的题目'});
  assert.ok((await panel.locator('.pc-picker-result strong').allTextContents()).every(label=>label.startsWith(seed.category+' · ')),'Default reference candidates stay inside the comment directory');
  await search.fill('第');
  assert.ok(await panel.locator('.pc-picker-result').count()>0);
  assert.ok((await panel.locator('.pc-picker-result strong').allTextContents()).every(label=>label.startsWith(seed.category+' · ')),'A shared search term cannot match another directory');
  await search.fill(seed.outside);
  assert.equal(await panel.locator('.pc-picker-result').count(),0,'Toolbar search excludes an exact question ID from another directory');
  await search.fill(seed.thirdSubcategory+' 第01题');
  assert.equal(await panel.locator('.pc-picker-result').count(),1,'Number search resolves the visible number within its subcategory');
  assert.equal(await panel.locator('.pc-picker-result strong').textContent(),await visibleLabel(seed.third));
  await panel.locator('.pc-picker-result').first().click();
  assert.equal(await panel.locator('.pc-editor-reference[data-question-id='+JSON.stringify(seed.third)+']').textContent(),await visibleLabel(seed.third),'Inserted reference uses the personal catalog number');
  await field.pressSequentially('，它们分别表达了相似的结构。 /');
  await panel.getByRole('searchbox',{name:'搜索要引用的题目'}).fill(seed.outside);
  assert.equal(await panel.locator('.pc-picker-result').count(),0,'Slash search uses the same directory restriction');
  await panel.getByRole('searchbox',{name:'搜索要引用的题目'}).fill(seed.second);
  await panel.locator('.pc-picker-result').first().click();
  assert.equal(await panel.locator('.pc-editor-reference').count(),2,'Slash and toolbar both insert inline references');
  const editorText=await field.innerText();
  assert.ok(editorText.includes('以下两题有共性')&&editorText.includes('第'),'Inline references remain part of the comment text');
  await field.evaluate(el=>window.__practiceCommentField=el);
  const selectionBefore=await a.page.evaluate(()=>{
   const selection=getSelection(),field=document.querySelector('.pc-field');
   return {inside:field.contains(selection.focusNode),offset:selection.focusOffset};
  });
  assert.equal(selectionBefore.inside,true,'The editor caret is active before navigation');
  const categoryToggle=a.page.locator('#examRelatedList .exam-category-toggle[data-category='+JSON.stringify(seed.category)+']');
  if(await categoryToggle.getAttribute('aria-expanded')!=='true')await categoryToggle.click();
  const targetSubcategory=await a.page.evaluate(id=>QUESTIONS.find(q=>q.id===id)?.subcategory||'',seed.second);
  if(targetSubcategory){
   const subcategoryToggle=a.page.locator('#examRelatedList .exam-category-toggle[data-category='+JSON.stringify(seed.category+' / '+targetSubcategory)+']');
   if(await subcategoryToggle.getAttribute('aria-expanded')!=='true')await subcategoryToggle.click();
  }
  await a.page.locator('#examRelatedList .exam-related-entry[data-question-id='+JSON.stringify(seed.second)+']').click();
  assert.equal(await a.page.evaluate(()=>active),seed.second,'The left directory still navigates while editing');
  assert.equal(await a.page.evaluate(()=>document.querySelector('.pc-field')===window.__practiceCommentField),true,'Navigation does not replace the editor DOM');
  const selectionAfter=await a.page.evaluate(()=>{
   const selection=getSelection(),field=document.querySelector('.pc-field');
   return {inside:field.contains(selection.focusNode),offset:selection.focusOffset};
  });
  assert.equal(selectionAfter.inside,true,'Navigation preserves the editor caret');
  assert.equal(selectionAfter.offset,selectionBefore.offset,'Navigation preserves the caret position');
  assert.equal(await panel.locator('.pc-editor-reference').count(),2,'Both references survive question navigation');
  await a.page.evaluate(id=>openPractice(id),seed.outside);
  assert.equal(await a.page.evaluate(()=>active),seed.outside);
  await panel.getByRole('button',{name:'＋ 引用题目'}).click();
  await search.fill(seed.outside);
  assert.equal(await panel.locator('.pc-picker-result').count(),0,'Browsing another directory does not change the pinned editor search scope');
  await search.fill(seed.third);
  assert.equal(await panel.locator('.pc-picker-result').count(),1,'The original directory remains searchable');
  await search.press('Escape');
  await panel.locator('.pc-editor-reference[data-question-id='+JSON.stringify(seed.third)+']').click();
  assert.equal(await a.page.evaluate(()=>active),seed.third,'Clicking an editor reference jumps to its original question');
  assert.equal(await panel.locator('.pc-head-scope strong').textContent(),seed.category,'Reference navigation keeps the original comment category pinned');
  assert.equal(await a.page.evaluate(()=>document.querySelector('.pc-field')===window.__practiceCommentField),true,'Reference navigation preserves the active editor');
  await panel.getByRole('button',{name:'保存评论'}).click();
  await a.page.waitForFunction(()=>document.querySelector('#practiceCommentsRail .pc-status')?.textContent==='已同步');
  assert.equal(cloudRows.size,1,'One independent comment is synced');
  const commentId=[...cloudRows.values()][0].question_id;
  assert.match(commentId,/^comment-[0-9a-f-]{36}$/);
  assert.equal([...cloudRows.values()][0].category,seed.category,'Comment ownership remains attached to the directory');
  assert.equal([...cloudRows.values()][0].question_refs.length,2,'Question references are stored separately from the Markdown text');
  await panel.locator('.pc-reference-link').first().click();
  assert.equal(await a.page.evaluate(()=>active),seed.third,'Published inline reference remains clickable');
  assert.equal(await panel.locator('.pc-card').count(),1,'Reference navigation leaves the category comment visible');
  const published=panel.locator('.pc-reference-link[data-practice-question-ref='+JSON.stringify(seed.third)+']');
  assert.equal(await published.textContent(),await visibleLabel(seed.third));
  assert.equal(await published.textContent(),seed.category+' · '+seed.thirdSubcategory+' · 第01题');
  const priorityPrevious=await a.page.evaluate(id=>Object.hasOwn(state,id)?JSON.parse(JSON.stringify(state[id])):null,seed.first);
  await a.page.evaluate(id=>{state[id]={...(state[id]||{}),personalImportant:true};render()},seed.first);
  assert.equal(await published.textContent(),await visibleLabel(seed.third),'A stable reference label updates immediately when an important question moves ahead');
  assert.equal(await published.textContent(),seed.category+' · '+seed.thirdSubcategory+' · 第02题');
  assert.ok([...cloudRows.values()][0].question_refs.some(ref=>ref.question_id===seed.third),
   'Priority sorting never changes the stable question ID stored by the comment');
  await a.page.evaluate(({id,previous})=>{if(previous)state[id]=previous;else delete state[id];render()},{id:seed.first,previous:priorityPrevious});
  assert.equal(await published.textContent(),seed.category+' · '+seed.thirdSubcategory+' · 第01题');
  const originalMarkdown=[...cloudRows.values()][0].markdown;
  await a.page.evaluate(seed=>{
   const key=ExamPractice.layoutKey('verbal',seed.category);
   delete state[key];
   const i=QUESTIONS.findIndex(q=>q.id===seed.third);
   QUESTIONS.splice(i,0,{...QUESTIONS[i],id:'verbal-test-inserted-before-reference'});
   render();
  },seed);
  assert.equal(await published.textContent(),await visibleLabel(seed.third),'Published reference renumbers immediately after an insertion');
  assert.equal(await published.textContent(),seed.category+' · '+seed.thirdSubcategory+' · 第03题');
  assert.equal([...cloudRows.values()][0].markdown,originalMarkdown,'Renumbering never rewrites stored comment Markdown');
  await a.page.locator('[data-comment-id='+JSON.stringify(commentId)+'] .pc-card-action').filter({hasText:'编辑'}).click();
  const editingRef=panel.locator('.pc-editor-reference[data-question-id='+JSON.stringify(seed.third)+']');
  assert.equal(await editingRef.textContent(),await visibleLabel(seed.third),'Editing resolves the new number instead of the saved label');
  await a.page.evaluate(()=>{
   QUESTIONS=QUESTIONS.filter(q=>q.id!=='verbal-test-inserted-before-reference');
   render();
  });
  assert.equal(await editingRef.textContent(),await visibleLabel(seed.third),'Open editor refreshes reference labels without replacing the editor');
  await panel.getByRole('button',{name:'预览',exact:true}).click();
  assert.equal(await panel.locator('.pc-editor-preview .pc-reference-link[data-practice-question-ref='+JSON.stringify(seed.third)+']').textContent(),await visibleLabel(seed.third));
  await panel.getByRole('button',{name:'取消',exact:true}).click();
  await published.click();
  assert.equal(await a.page.evaluate(()=>active),seed.third,'Renumbered reference still navigates by its stable ID');
  assert.equal(await panel.locator('.pc-head-scope strong').textContent(),seed.category,'Published reference does not replace the comment workspace');
  assert.equal(await panel.locator('.pc-switch-scope').isVisible(),false,'Same-directory reference does not require changing the scope');
  await a.page.evaluate(id=>openPractice(id),seed.outside);
  assert.equal(await panel.locator('.pc-switch-scope').isVisible(),true,'A different browsed category can be switched to explicitly');
  await a.page.evaluate(id=>openPractice(id),seed.first);
  assert.equal(await panel.locator('.pc-add-comment').textContent(),'＋ 新建评论');
  await panel.locator('[data-comment-id='+JSON.stringify(commentId)+'] .pc-card-action').filter({hasText:'编辑'}).click();
  assert.ok((await panel.locator('.pc-field').innerText()).includes('以下两题有共性'),'Editing restores the existing comment');
  assert.equal(await panel.locator('.pc-card').count(),0,'The existing published comment is not duplicated below the editor');
  await panel.getByRole('button',{name:'取消',exact:true}).click();
  assert.equal(await panel.locator('.pc-card').count(),1,'Cancel restores the original comment list');

  await b.page.locator('#tabVerbalPractice').click();
  await b.page.waitForFunction(()=>currentModule==='verbal'&&QUESTIONS.length>0);
  await b.page.evaluate(id=>openPractice(id),seed.first);
  await b.page.locator('#practiceCommentsToggle').click();
  await b.page.evaluate(()=>ExamPracticeCommentsController.sync());
  await b.page.locator('#practiceCommentsRail .pc-card').waitFor({state:'visible'});
  await b.context.setOffline(true);
  await b.page.locator('#practiceCommentsRail .pc-card .pc-card-action').filter({hasText:'编辑'}).click();
  await b.page.locator('#practiceCommentsRail .pc-field').fill('离线暂存版本');
  await b.page.getByRole('button',{name:'保存评论'}).click();
  assert.equal(await b.page.locator('#practiceCommentsRail .pc-status').textContent(),'待同步','Offline edits remain queued locally');
  assert.equal(cloudRows.get(accounts.a.id+':verbal:'+commentId).version,1,'Offline edit does not overwrite cloud data');

  await a.page.evaluate(id=>{activateModule('verbal');openPractice(id)},seed.first);
  await a.page.locator('#practiceCommentsToggle').click();
  await a.page.locator('#practiceCommentsToggle').click();
  await a.page.locator('#practiceCommentsRail .pc-card').waitFor({state:'visible'});
  await a.page.locator('#practiceCommentsRail .pc-card .pc-card-action').filter({hasText:'编辑'}).click();
  await a.page.locator('#practiceCommentsRail .pc-field').fill('云端更新版本');
  await a.page.getByRole('button',{name:'保存评论'}).click();
  await a.page.waitForFunction(()=>document.querySelector('#practiceCommentsRail .pc-status')?.textContent==='已同步');
  assert.equal(cloudRows.get(accounts.a.id+':verbal:'+commentId).version,2,'A second device advances the cloud version');

  await b.context.setOffline(false);
  await b.page.evaluate(()=>ExamPracticeCommentsController.sync());
  await b.page.locator('#practiceCommentsRail .pc-conflict').waitFor({state:'visible'});
  assert.ok((await b.page.locator('#practiceCommentsRail .pc-conflict').innerText()).includes('云端更新版本'),'Conflicting cloud content is surfaced without silent overwrite');
  await b.page.getByRole('button',{name:'使用云端'}).click();
  await b.page.locator('#practiceCommentsRail .pc-card .pc-markdown').getByText('云端更新版本',{exact:true}).waitFor();
  await other.page.locator('#tabVerbalPractice').click();
  await other.page.waitForFunction(()=>currentModule==='verbal'&&QUESTIONS.length>0);
  await other.page.evaluate(id=>openPractice(id),seed.first);
  await other.page.locator('#practiceCommentsToggle').click();
  await other.page.evaluate(()=>ExamPracticeCommentsController.sync());
  assert.equal(await other.page.locator('#practiceCommentsRail .pc-card').count(),0,'Another account cannot read these comments');

  await a.page.locator('.pc-add-comment').click();
  await a.page.locator('.pc-field').fill('## 方法总结');
  await a.page.locator('.pc-field').press('End');
  await a.page.locator('.pc-field').press('Enter');
  await a.page.locator('.pc-field').press('Enter');
  await a.page.locator('.pc-field').pressSequentially('**重点**');
  await a.page.locator('.pc-field').press('Enter');
  await a.page.locator('.pc-field').press('Enter');
  await a.page.locator('.pc-field').pressSequentially('- 方法一');
  await a.page.locator('.pc-field').press('Enter');
  await a.page.locator('.pc-field').pressSequentially('- 方法二');
  await panel.getByRole('button',{name:'预览',exact:true}).click();
  assert.equal(await panel.locator('.pc-editor-preview h2').textContent(),'方法总结');
  assert.equal(await panel.locator('.pc-editor-preview strong').textContent(),'重点');
  assert.equal(await panel.locator('.pc-editor-preview li').count(),2,'Typed Markdown line breaks survive preview');
  await panel.getByRole('button',{name:'继续编辑',exact:true}).click();
  const markdown='## 方法总结\n\n**重点** 与 *斜体*、~~删除线~~\n\n- 方法一\n- 方法二\n\n> 引用\n\n---\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n公式 $r$ 与 $\\frac{1}{n}$';
  await a.page.evaluate(()=>{
   window.katex={render(tex,node){const span=document.createElement('span');span.className='katex';span.textContent=tex;node.replaceChildren(span)}};
  });
  await panel.locator('.pc-field').fill(markdown);
  await panel.getByRole('button',{name:'预览',exact:true}).click();
  for(const selector of ['h2','strong','em','del','ul','blockquote','hr','table','.katex']){
   assert.ok(await panel.locator('.pc-editor-preview '+selector).count()>0,'Markdown preview supports '+selector);
  }
  await panel.getByRole('button',{name:'保存评论'}).click();
  await a.page.waitForFunction(()=>document.querySelector('#practiceCommentsRail .pc-status')?.textContent==='已同步');
  const independent=[...cloudRows.values()].find(row=>row.question_id!==commentId);
  assert.equal(cloudRows.size,2,'Multiple comments can coexist in one directory');
  assert.equal(independent.category,seed.category);
  assert.deepEqual(independent.question_refs,[],'References are optional');
  assert.equal(independent.markdown,markdown,'Markdown source survives editing and saving');
  assert.ok(await panel.locator('[data-comment-id='+JSON.stringify(independent.question_id)+'] .pc-markdown table').count());
  const now=new Date().toISOString();
  cloudRows.set(accounts.a.id+':verbal:'+seed.first,{user_id:accounts.a.id,module:'verbal',category:seed.category,question_id:seed.first,markdown:'旧评论',question_refs:[],deleted:false,version:1,created_at:now,updated_at:now});
  await a.page.evaluate(()=>ExamPracticeCommentsController.sync());
  const legacy=panel.locator('[data-comment-id='+JSON.stringify(seed.first)+']');
  await legacy.waitFor({state:'visible'});
  await legacy.locator('.pc-card-action').filter({hasText:'编辑'}).click();
  assert.equal(await panel.locator('.pc-field').innerText(),'旧评论');
  await panel.getByRole('button',{name:'取消',exact:true}).click();

  // A long existing comment and an open picker must fit without any published card underneath.
  const editTarget=panel.locator('[data-comment-id='+JSON.stringify(independent.question_id)+']');
  for(const viewport of [{width:1440,height:900},{width:1024,height:768},{width:390,height:844}]){
   await a.page.setViewportSize(viewport);
   assert.ok(await panel.locator('.pc-head').evaluate(el=>el.getBoundingClientRect().height<100),'The compact header stays below 100px at '+JSON.stringify(viewport));
   assert.ok(await panel.locator('.pc-head-top .pc-status').isVisible(),'Sync status remains visible at '+JSON.stringify(viewport));
   await editTarget.locator('.pc-card-action').filter({hasText:'编辑'}).click();
   assert.equal(await panel.locator('.pc-list').count(),0,'Editing mode removes the reading list at '+JSON.stringify(viewport));
   assert.ok((await panel.locator('.pc-field').innerText()).includes('方法总结'));
   await panel.getByRole('button',{name:'＋ 引用题目'}).click();
   const bounds=await panel.locator('.pc-editor').evaluate(form=>{
    const rect=selector=>form.querySelector(selector).getBoundingClientRect();
    const box=form.getBoundingClientRect(),field=rect('.pc-field'),picker=rect('.pc-picker-host'),results=form.querySelector('.pc-picker-results'),actions=rect('.pc-editor-actions');
    return {fieldBottom:field.bottom,pickerTop:picker.top,pickerBottom:picker.bottom,actionsTop:actions.top,actionsBottom:actions.bottom,editorBottom:box.bottom,resultsHeight:results.clientHeight,resultsScroll:results.scrollHeight};
   });
   assert.ok(bounds.fieldBottom<=bounds.pickerTop+1&&bounds.pickerBottom<=bounds.actionsTop+1&&bounds.actionsBottom<=bounds.editorBottom+1,'Editor, picker and actions do not overlap: '+JSON.stringify({viewport,bounds}));
   assert.ok(bounds.resultsHeight>0&&bounds.resultsScroll>bounds.resultsHeight,'Long reference list has its own scroll area');
   await panel.locator('.pc-picker-results').evaluate(el=>el.scrollTop=el.scrollHeight);
   assert.ok(await panel.locator('.pc-picker-results').evaluate(el=>el.scrollTop>0),'Reference results scroll independently');
   await panel.getByRole('searchbox',{name:'搜索要引用的题目'}).fill(seed.second);
   await panel.locator('.pc-picker-result').first().click();
   assert.equal(await panel.locator('.pc-editor-reference').count(),1,'Reference can still be inserted');
   assert.equal(await panel.locator('.pc-picker-host').isVisible(),false,'Picker closes after insertion');
   await panel.getByRole('button',{name:'预览',exact:true}).click();
   assert.equal(await panel.locator('.pc-list').count(),0,'Preview stays in the exclusive editor');
   await panel.getByRole('button',{name:'取消',exact:true}).click();
   assert.equal(await panel.locator('.pc-card').count(),3,'Cancel restores all published comments');
   assert.equal(await editTarget.locator('.pc-reference-link').count(),0,'Cancelling does not modify the stored note');
  }
  await a.page.setViewportSize({width:1440,height:900});

  const categoryChecks=await a.page.evaluate(()=>[
   {module:'argument',id:ARGUMENT_QUESTIONS.find(q=>q.category.startsWith('由因推果-')).id,label:'题型与方法'},
   {module:'formal',id:FORMAL_QUESTIONS.find(q=>q.category.startsWith('综合推理-')).id,label:'综合推理'},
   {module:'data',id:DATA_QUESTIONS.find(q=>q.knowledgeNodeId==='division').id,label:'速算'}
  ]);
  for(const item of categoryChecks){
   await a.page.evaluate(value=>{activateModule(value.module);openPractice(value.id)},item);
   await a.page.locator('#practiceCommentsToggle').click();
   await a.page.locator('#practiceCommentsToggle').click();
   await panel.locator('.pc-head-scope strong').getByText(item.label,{exact:true}).waitFor();
   assert.equal(await panel.locator('.pc-head-scope strong').textContent(),item.label,'Comments group under the module primary directory: '+item.module);
  }

  await a.page.locator('#practiceCommentsToggle').click();
  await a.page.evaluate(id=>{activateModule('verbal');openPractice(id)},seed.first);
  const methodCards=[
   ['comment-verbal-method-01-context','一、语境照应与避重'],
   ['comment-verbal-method-02-object-grammar','二、搭配对象与语法边界'],
   ['comment-verbal-method-03-tone-degree','三、感情色彩、文风与程度轻重'],
   ['comment-verbal-method-04-synonyms-idioms','四、同语素实词与高频成语辨析'],
   ['comment-verbal-method-05-multi-blank','五、多空实战决策策略']
  ];
  const createdAt=new Date().toISOString();
  for(const [id,title] of methodCards){
   cloudRows.set(accounts.a.id+':verbal:'+id,{
    user_id:accounts.a.id,module:'verbal',category:'逻辑填空',question_id:id,
    markdown:['# '+title,'',...Array.from({length:8},(_,index)=>'测试方法卡片正文，第 '+(index+1)+' 段。'), '', '[[question:'+seed.first+']]'].join(String.fromCharCode(10)),
    question_refs:[{question_id:seed.first,module:'verbal',label:'逻辑填空'}],
    deleted:false,version:1,created_at:createdAt,updated_at:createdAt
   });
  }
  await a.page.locator('#practiceCommentsToggle').click();
  await a.page.evaluate(()=>ExamPracticeCommentsController.sync());
  await panel.locator('[data-comment-id="comment-verbal-method-01-context"]').waitFor({state:'visible'});
  const renderedMethods=panel.locator('.pc-card[data-comment-id^="comment-verbal-method-"]');
  assert.equal(await renderedMethods.count(),5,'All five independently stored method cards are visible');
  for(const [id,title] of methodCards){
   assert.equal(await panel.locator('[data-comment-id='+JSON.stringify(id)+'] .pc-card-head strong').textContent(),title,'Method card title is visible');
   assert.equal(await panel.locator('[data-comment-id='+JSON.stringify(id)+'] .pc-reference-link').count(),1,'Method card reference renders as a clickable question link');
  }

  await a.page.setViewportSize({width:1024,height:768});
  const scrollList=panel.locator('.pc-list');
  await scrollList.evaluate(el=>el.scrollTop=el.scrollHeight);
  const scrollBefore=await scrollList.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   const anchor=[...el.querySelectorAll('.pc-card[data-comment-id]')].find(card=>card.getBoundingClientRect().bottom>rect.top+1);
   return {top:el.scrollTop,max:el.scrollHeight-el.clientHeight,anchor:anchor?.dataset.commentId||'',offset:anchor?anchor.getBoundingClientRect().top-rect.top:0};
  });
  assert.ok(scrollBefore.max>100&&scrollBefore.top>0,'The method-card list has enough content to scroll');
  await a.page.evaluate(()=>ExamPracticeCommentsController.sync());
  const scrollAfter=await scrollList.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   const anchor=[...el.querySelectorAll('.pc-card[data-comment-id]')].find(card=>card.getBoundingClientRect().bottom>rect.top+1);
   return {top:el.scrollTop,anchor:anchor?.dataset.commentId||'',offset:anchor?anchor.getBoundingClientRect().top-rect.top:0};
  });
  assert.ok(scrollAfter.top>0,'A background sync must not return the comment list to its top');
  assert.equal(scrollAfter.anchor,scrollBefore.anchor,'The same comment remains at the top of the reading viewport after sync');
  assert.ok(Math.abs(scrollAfter.offset-scrollBefore.offset)<=2,'The visible comment keeps its viewport position after sync: '+JSON.stringify({before:scrollBefore,after:scrollAfter}));

  for(const viewport of [{width:1024,height:768},{width:390,height:844}]){
   await a.page.setViewportSize(viewport);await a.page.waitForTimeout(100);
   const bounds=await panel.boundingBox();
   assert.ok(bounds&&bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=viewport.width+1&&bounds.y+bounds.height<=viewport.height+1,'Comment panel fits '+JSON.stringify(viewport)+' '+JSON.stringify(bounds));
   const overflow=await a.page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth+1);
   assert.equal(overflow,false,'Comment layout must not create horizontal page overflow');
  }
  await a.page.locator('#examMobileLibrary').click();
  assert.equal(await a.page.locator('#examLibraryDrawer').isVisible(),true,'Question directory drawer remains available above the comment panel');
  assert.ok(Number(await a.page.locator('#examLibraryDrawer').evaluate(el=>getComputedStyle(el).zIndex))>
   Number(await panel.evaluate(el=>getComputedStyle(el).zIndex)),'Question directory drawer layers above comments');
  await a.page.locator('#examDrawerClose').click();
  assert.deepEqual([...a.errors,...b.errors,...other.errors],[]);
  console.log('Practice comments: category scope, independent comments, Markdown, legacy rows, inline slash/toolbar references, pinned editing, jump navigation, account isolation and responsive layout OK');
 }finally{
  await Promise.all([a.context.close(),b.context.close(),other.context.close()]);
  await browser.close();
 }
})();