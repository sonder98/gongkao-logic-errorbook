/* Single-scroll Exam practice layout, as approved 2026-11-20.
   UI only: questions, answers, sync, notes and Pencil data are untouched. */
(function(root){
 'use strict';
 let ready=false,drawerOpen=false,filterOpen=false,lastFocused=null,filterLastFocused=null,filterDraft=null,filterCommentLoading=false;
 const wideMedia=root.matchMedia('(min-width:768px)');
 const directoryStates=new Map();
 let directoryData=null,wideMode=null,edit=null,editor=null;
 let searchPanel=null,searchInput=null,searchResults=null,searchCount=null,searchOpen=false,pendingDirectoryLocation=null,filterBackdrop=null,filterSheet=null;
 const isWide=()=>wideMedia.matches;
 const $=id=>document.getElementById(id);
 function node(tag,className,text){
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text!==undefined)el.textContent=text;
  return el;
 }
 function gridLegend(){
  const el=node('div','exam-number-legend');
  const statuses=node('div','exam-status-legend');
  for(const [label,kind,mark] of [['答对','correct',''],['答错','incorrect',''],['待复习','review',''],['重点题','important','★']]){
   const item=node('span','exam-legend-item'),icon=node('span','exam-legend-mark '+kind,mark);
   icon.setAttribute('aria-hidden','true');
   if(kind==='correct'||kind==='incorrect')icon.classList.add('nav-dot');
   if(kind==='review'){
    icon.classList.add('nav-review-mark');
    icon.innerHTML='<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 2h8v12l-4-3-4 3z"/></svg>';
   }
   if(kind==='important')icon.classList.add('nav-star');
   item.append(icon,document.createTextNode(label));statuses.append(item);
  }
  el.append(statuses,node('div','exam-status-guide','1–5次：逐次圆点 · 6次及以上：对错轨迹条（左早右近）'));
  return el;
 }
function updateMobileScratchButton(){
 const launcher=$('openScratch'),button=$('examMobileScratch');if(!launcher||!button)return;
 const open=launcher.getAttribute('aria-expanded')==='true';
 button.setAttribute('aria-expanded',String(open));
 const label=button.querySelector('.practice-action-label');if(label)label.textContent=open?'完成':'草稿';
 button.setAttribute('aria-label',open?'完成草稿并关闭书写层':'打开透明草稿，在当前题目上书写');
}
function updateMobileToolbar(question,all,module){
 const names={argument:'论证逻辑',formal:'形式逻辑',data:'资料分析',verbal:'言语理解',figure:'图形推理',quantity:'数量关系'};
 const path=$('examMobileLibraryPath'),progress=$('examMobileLibraryProgress');
 const number=question?root.ExamPractice.categoryNumber(all,question):0;
 const total=question?root.ExamPractice.categoryTotal(all,question):0;
 if(path){
  const category=question?.category||'全部题目';
  path.textContent=(names[module]||'专题练习')+' / 专题练习 › '+category+(question?.subcategory?' › '+question.subcategory:'');
 }
 if(progress)progress.textContent='☷ '+number+'/'+total+' ▾';
 const stats=$('stats');
 const progressValue=stats?.querySelector('.practice-pill[aria-label^="已练题数"] .num')?.textContent||'0 / '+(all?.length||0);
 const accuracyValue=stats?.querySelector('.practice-pill[aria-label^="累计正确率"] .num')?.textContent||'—';
 const compact=value=>String(value).replace(/\s+/g,'');
 if($('examMobileProgress'))$('examMobileProgress').textContent=compact(progressValue);
 if($('examMobileAccuracy'))$('examMobileAccuracy').textContent=compact(accuracyValue);
 if($('examFilterSummaryProgress'))$('examFilterSummaryProgress').textContent=compact(progressValue);
 if($('examFilterSummaryAccuracy'))$('examFilterSummaryAccuracy').textContent=compact(accuracyValue);
 const resume=$('resumeLastPractice'),resumeHost=$('practiceResume'),resumeButton=$('examFilterResume');
 const resumeAvailable=!!resume&&!resume.hidden&&!!resumeHost&&!resumeHost.hidden;
 if(resumeButton){
  resumeButton.hidden=!resumeAvailable;
  if(resumeAvailable){const label=resume.querySelector('span')?.textContent?.trim()||'最近一次';resumeButton.textContent='继续上次（'+label+'） →'}
 }
 const active=Object.values(root.ExamMobileFilterController?.getState?.()||{}).some(Boolean);
 const filter=$('examMobileFilterButton');
 if(filter){filter.classList.toggle('has-active',active);filter.setAttribute('aria-pressed',String(active))}
 updateMobileScratchButton();
 if(filterOpen)paintFilterSheet();
}
function paintFilterSheet(){
 if(!filterSheet||!filterDraft)return;
 for(const button of filterSheet.querySelectorAll('[data-filter-key]')){
  const key=button.dataset.filterKey;
  const active=Boolean(filterDraft[{review:'reviewOnly',wrong:'wrongOnly',important:'importantOnly',comments:'commentOnly'}[key]]);
  button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));
  button.textContent=key==='comments'&&filterCommentLoading?'评论 · 读取中':({review:'待复习',wrong:'错题',important:'重点',comments:'评论'}[key]);
  button.disabled=key==='comments'&&filterCommentLoading;
 }
 const resume=$('resumeLastPractice'),resumeHost=$('practiceResume'),resumeButton=$('examFilterResume');
 const resumeAvailable=!!resume&&!resume.hidden&&!!resumeHost&&!resumeHost.hidden;
 if(resumeButton){
  resumeButton.hidden=!resumeAvailable;
  if(resumeAvailable){const label=resume.querySelector('span')?.textContent?.trim()||'最近一次';resumeButton.textContent='继续上次（'+label+'） →'}
 }
}
function closeFilterSheet(apply=false){
 if(!filterOpen)return;
 filterOpen=false;
 document.body.classList.remove('exam-filter-open');
 if(filterSheet)filterSheet.hidden=true;
 if(filterBackdrop)filterBackdrop.hidden=true;
 $('practiceView').inert=false;$('knowledgeView').inert=false;
 const next=filterDraft;filterDraft=null;filterCommentLoading=false;
 if(apply&&next)root.ExamMobileFilterController?.apply(next);
 if(filterLastFocused?.isConnected)filterLastFocused.focus({preventScroll:true});
 filterLastFocused=null;
}
function openFilterSheet(){
 if(!ready)init();
 if(!ready||filterOpen||isWide())return;
 filterOpen=true;filterLastFocused=document.activeElement;
 filterDraft={...(root.ExamMobileFilterController?.getState?.()||{reviewOnly:false,wrongOnly:false,importantOnly:false,commentOnly:false})};
 filterSheet.hidden=false;filterBackdrop.hidden=false;
 document.body.classList.add('exam-filter-open');
 $('practiceView').inert=true;$('knowledgeView').inert=true;
 paintFilterSheet();
 $('examFilterClose').focus({preventScroll:true});
 filterCommentLoading=true;paintFilterSheet();
 Promise.resolve(root.ExamMobileFilterController?.loadComments?.()).finally(()=>{
  if(!filterOpen)return;
  filterCommentLoading=false;paintFilterSheet();
 });
}
function createFilterSheet(){
 filterBackdrop=node('div','exam-filter-backdrop');filterBackdrop.id='examFilterBackdrop';filterBackdrop.hidden=true;
 filterSheet=node('section','exam-filter-sheet');filterSheet.id='examFilterSheet';
 filterSheet.setAttribute('role','dialog');filterSheet.setAttribute('aria-modal','true');
 filterSheet.setAttribute('aria-labelledby','examFilterTitle');filterSheet.hidden=true;
 const head=node('header','exam-filter-head');
 head.append(node('span','exam-filter-grip'));
 const titleRow=node('div','exam-filter-title-row');
 titleRow.append(node('h2','','筛选题目'));
 titleRow.querySelector('h2').id='examFilterTitle';
 const close=node('button','exam-filter-close','×');close.type='button';close.id='examFilterClose';close.setAttribute('aria-label','关闭筛选');
 titleRow.append(close);head.append(titleRow);
 const summary=node('div','exam-filter-summary');
 const summaryProgress=node('div','exam-filter-summary-stat');
 summaryProgress.append(node('strong','','0/0'),node('small','','已练题数'));summaryProgress.querySelector('strong').id='examFilterSummaryProgress';
 const summaryAccuracy=node('div','exam-filter-summary-stat');
 summaryAccuracy.append(node('strong','','—'),node('small','','正确率'));summaryAccuracy.querySelector('strong').id='examFilterSummaryAccuracy';
 summary.append(summaryProgress,summaryAccuracy);
 const content=node('div','exam-filter-content');
 const options=node('div','exam-filter-options');
 for(const [key,label] of [['review','待复习'],['wrong','错题'],['important','重点'],['comments','评论']]){
  const chip=node('button','exam-filter-chip',label);chip.type='button';chip.dataset.filterKey=key;chip.setAttribute('aria-pressed','false');
  chip.onclick=()=>{
   if(!filterDraft||chip.disabled)return;
   if(key==='review'){filterDraft.reviewOnly=!filterDraft.reviewOnly;if(filterDraft.reviewOnly)filterDraft.wrongOnly=false}
   if(key==='wrong'){filterDraft.wrongOnly=!filterDraft.wrongOnly;if(filterDraft.wrongOnly)filterDraft.reviewOnly=false}
   if(key==='important')filterDraft.importantOnly=!filterDraft.importantOnly;
   if(key==='comments')filterDraft.commentOnly=!filterDraft.commentOnly;
   paintFilterSheet();
  };
  options.append(chip);
 }
 content.append(options);
 const resume=node('button','exam-filter-resume','继续上次 →');resume.type='button';resume.id='examFilterResume';resume.hidden=true;
 resume.onclick=()=>{
  const target=$('resumeLastPractice');
  closeFilterSheet(false);
  if(target)requestAnimationFrame(()=>target.click());
 };
 content.append(resume);
 const footer=node('footer','exam-filter-actions');
 const reset=node('button','exam-filter-reset','重置');reset.type='button';reset.onclick=()=>{
  filterDraft={reviewOnly:false,wrongOnly:false,importantOnly:false,commentOnly:false};paintFilterSheet();
 };
 const confirm=node('button','exam-filter-confirm','确定筛选');confirm.type='button';confirm.id='examFilterConfirm';confirm.onclick=()=>closeFilterSheet(true);
 footer.append(reset,confirm);filterSheet.append(head,summary,content,footer);
 document.body.append(filterBackdrop,filterSheet);
 filterBackdrop.onclick=()=>closeFilterSheet(false);
 close.onclick=()=>closeFilterSheet(false);
 filterBackdrop.addEventListener('touchmove',event=>{if(!filterSheet.contains(event.target)&&event.cancelable)event.preventDefault()},{passive:false});
 filterSheet.addEventListener('touchmove',event=>event.stopPropagation(),{passive:true});
 document.addEventListener('keydown',event=>{
  if(!filterOpen)return;
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeFilterSheet(false);return}
  if(event.key!=='Tab')return;
  const controls=[...filterSheet.querySelectorAll('button:not([disabled]):not([hidden])')].filter(item=>item.getClientRects().length);
  if(!controls.length)return;
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 });
}
 function init(){
  if(ready)return;
  const view=$('practiceView'),aside=view?.querySelector('aside'),main=view?.querySelector('main');
  if(!aside||!main)return;
  // Keep category filters and the question-list node in the full-bank drawer.
  const nav=$('navCount')?.closest('.nav-heading');
  const filters=$('filters'),list=$('questionList');
  const drawerBackdrop=node('div','exam-drawer-backdrop');
  drawerBackdrop.id='examDrawerBackdrop';
  drawerBackdrop.hidden=true;
  const drawer=node('section','exam-library-drawer');
  drawer.id='examLibraryDrawer';
  drawer.setAttribute('role','dialog');
  drawer.setAttribute('aria-modal','true');
  drawer.setAttribute('aria-label','完整题库');
  drawer.hidden=true;
  const head=node('div','exam-drawer-head');
  const top=node('div','exam-drawer-top');
  const intro=node('div');
  intro.append(node('h2','exam-drawer-title','完整题库'));
  const closeBtn=node('button','exam-drawer-close','✕');
  closeBtn.id='examDrawerClose';
  closeBtn.type='button';closeBtn.setAttribute('aria-label','关闭题库');
  top.append(intro,closeBtn);
  head.append(top);
  const content=node('div','exam-drawer-content');
  const entries=node('div','exam-drawer-entries');
  entries.append(list,gridLegend());
  content.append(nav,filters,entries);
  drawer.append(head,content);
  document.body.append(drawerBackdrop,drawer);
  const introBox=node('div','exam-page-intro');
  introBox.id='examPageIntro';
  const brow=node('div','exam-overline','QUESTION PRACTICE / 专题练习');
  const title=node('h2','exam-page-title');
  title.id='examPageTitle';
  const subt=node('p','exam-page-caption','');
  introBox.append(brow,title,subt);
  const mobileButton=node('button','exam-mobile-library');
  mobileButton.type='button';mobileButton.id='examMobileLibrary';mobileButton.setAttribute('aria-label','浏览完整题库');
  const mobilePath=node('span','exam-mobile-library-path');mobilePath.id='examMobileLibraryPath';
  const mobileProgress=node('span','exam-mobile-library-progress');mobileProgress.id='examMobileLibraryProgress';
  mobileButton.append(mobilePath,mobileProgress);
  const mobileToolbar=node('div','exam-mobile-toolbar');mobileToolbar.id='examMobileToolbar';
  mobileToolbar.append(mobileButton);
  const mobileMetrics=node('div','exam-mobile-metrics');
  const progressStat=node('div','exam-mobile-stat');progressStat.append(node('strong','','0/0'),node('small','','已练'));
  progressStat.querySelector('strong').id='examMobileProgress';
  const accuracyStat=node('div','exam-mobile-stat');accuracyStat.append(node('strong','','—'),node('small','','正确率'));
  accuracyStat.querySelector('strong').id='examMobileAccuracy';
  const mobileFilter=node('button','exam-mobile-filter-trigger','筛选');mobileFilter.type='button';mobileFilter.id='examMobileFilterButton';
  mobileFilter.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6.2 7.1v5.1l-3.6 1.8v-6.9z"/></svg><span>筛选</span><i aria-hidden="true"></i>';
  mobileFilter.onclick=openFilterSheet;
  mobileMetrics.append(progressStat,accuracyStat,mobileFilter);
  mobileToolbar.append(mobileMetrics);
  const moduleAside=node('div','exam-practice-side');
  moduleAside.id='examPracticeSide';
  const heading=node('div','exam-side-heading');
  heading.append(node('span','','题库导航'),layoutToolbar());
  nav.append(layoutToolbar());
  const relatedList=node('div','exam-related-list');
  relatedList.id='examRelatedList';
  relatedList.setAttribute('role','group');
  relatedList.setAttribute('aria-label','题库分类');
  moduleAside.append(heading,relatedList,gridLegend());
  aside.append(moduleAside);
  initQuestionSearch();
  main.prepend(introBox);
  const bar=node('div','exam-practice-bar');
  main.prepend(bar);
  const commentToggle=node('button','practice-comments-toggle');
  commentToggle.id='practiceCommentsToggle';commentToggle.type='button';
  commentToggle.setAttribute('aria-expanded','false');commentToggle.hidden=true;
  commentToggle.append(node('span','practice-comments-toggle-icon','✎'),node('span','practice-comments-toggle-label','评论'));
  commentToggle.onclick=()=>root.ExamPracticeCommentsController?.toggle();
  mobileToolbar.append(commentToggle);
  bar.append(mobileToolbar,introBox,$('stats'));
  createFilterSheet();
  // Measure wrapped controls instead of assuming a fixed mobile row height.
  const tabs=document.querySelector('.site-tabs');
  const measureChrome=()=>{
   const style=document.documentElement.style;
   style.setProperty('--exam-practice-bar-height',bar.getBoundingClientRect().height+'px');
   style.setProperty('--exam-practice-tabs-height',(tabs?.parentElement===document.body?tabs.getBoundingClientRect().height:0)+'px');
  };
  if(typeof ResizeObserver==='function'){
   const observer=new ResizeObserver(measureChrome);
   observer.observe(bar);
   if(tabs)observer.observe(tabs);
  }
  root.addEventListener('resize',()=>{measureChrome();repaintGroups()});
  measureChrome();
  const launcher=$('openScratch');
  if(launcher&&typeof MutationObserver==='function'){const observer=new MutationObserver(updateMobileScratchButton);observer.observe(launcher,{attributes:true,attributeFilter:['aria-expanded','class','hidden']})}
  drawerBackdrop.onclick=closeLibrary;
  closeBtn.onclick=closeLibrary;
  mobileButton.onclick=openLibrary;
  list.addEventListener('click',event=>{
   if(event.target.closest('[data-id]'))closeLibrary();
  });
  document.addEventListener('keydown',event=>{
   if(!drawerOpen)return;
   if(event.key==='Escape'){event.preventDefault();if(searchOpen)closeQuestionSearch(true);else closeLibrary();return}
   if(event.key==='Tab'){
    const possible=Array.from(drawer.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]'))
     .filter(el=>el.getClientRects().length);
    if(!possible.length)return;
    const first=possible[0],last=possible[possible.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
   }
  });
  ready=true;
  syncCatalogMode();
  wideMedia.addEventListener('change',()=>{
   syncCatalogMode();
   if(!$('practiceView').hidden&&typeof root.render==='function')root.render();
  });
 }
 function syncCatalogMode(){
  const wide=isWide();
  if(wideMode===wide)return;
  closeQuestionSearch();
  cancelLayoutEdit();
  wideMode=wide;
  if(wide)closeLibrary();
 }
 function openLibrary(){
  if(filterOpen)closeFilterSheet(false);
  if(!ready)init();
  if(!ready||drawerOpen||isWide())return;
  drawerOpen=true;
  lastFocused=document.activeElement;
  $('examLibraryDrawer').hidden=false;
  $('examDrawerBackdrop').hidden=false;
  document.body.classList.add('exam-drawer-open');
  $('practiceView').inert=true;
  $('knowledgeView').inert=true;
  $('examDrawerClose').focus({preventScroll:true});
  paintMobileGroups();
  if(edit?.mode==='group'){
   $('examLibraryDrawer').querySelector('.exam-drawer-content').scrollTop=edit.drawerScrollTop||0;
   return;
  }
  const current=$('questionList')?.querySelector('.nav-item.active');
  if(current)requestAnimationFrame(()=>{
   if(!drawerOpen||!current.isConnected)return;
   const pane=$('examLibraryDrawer').querySelector('.exam-drawer-content');
   const bounds=pane.getBoundingClientRect(),item=current.getBoundingClientRect();
   if(item.top<bounds.top)pane.scrollTop+=item.top-bounds.top;
   else if(item.bottom>bounds.bottom)pane.scrollTop+=item.bottom-bounds.bottom;
  });
 }
 function closeLibrary(preserveGroupEdit=false){
  if(filterOpen){closeFilterSheet(false);return}
   if(!drawerOpen)return;
  closeQuestionSearch();
  if(preserveGroupEdit&&edit?.mode==='group')edit.drawerScrollTop=$('examLibraryDrawer').querySelector('.exam-drawer-content').scrollTop;
  else cancelLayoutEdit();
  drawerOpen=false;
  $('examLibraryDrawer').hidden=true;
  $('examDrawerBackdrop').hidden=true;
  document.body.classList.remove('exam-drawer-open');
  $('practiceView').inert=false;
  $('knowledgeView').inert=false;
  if(preserveGroupEdit&&edit?.mode==='group'){$('examMobileLibrary')?.focus({preventScroll:true});updateMobileLibraryLabel()}
  else {updateMobileLibraryLabel();if(lastFocused?.isConnected)lastFocused.focus({preventScroll:true});}
 }
 function buildLogicDirectory(module,knowledge,filtered,all,categories){
  const byCategory=new Map();
  for(const q of filtered){if(!byCategory.has(q.category))byCategory.set(q.category,[]);byCategory.get(q.category).push(q)}
  const allById=new Map(all.map(q=>[q.id,q]));
  const reserved=new Set(categories||[]);
  const chapters=[];
  const appendSection=(chapter,section)=>{
   let current=chapters.at(-1);
   if(!current||current.title!==chapter){current={title:chapter,sections:[]};chapters.push(current)}
   current.sections.push(section);
  };
  if(module==='argument'){
   for(const section of knowledge?.sections||[]){
    const leaves=[];
    for(const topic of section.topics||[]){
     const key=section.title+'-'+topic.title;
     const questions=byCategory.get(key)||[];
     if(questions.length)leaves.push({key,label:topic.title,questions,layoutKey:key});
    }
    if(leaves.length)appendSection(section.chapter,{id:section.id,title:section.title,leaves});
   }
  }else if(module==='formal'){
   for(const section of knowledge?.sections||[]){
    const leaves=[],seenReserved=new Set();
    for(const topic of section.topics||[]){
     if(section.id==='formal-comprehensive'&&topic.id==='formal-comprehensive-overview')continue;
     const ids=new Set(topic.questionIds||[]);
     const topicCategories=new Set([...ids].map(id=>allById.get(id)?.category).filter(Boolean));
     const questions=filtered.filter(q=>ids.has(q.id)||(section.id==='formal-comprehensive'&&q.personalQuestion&&topicCategories.has(q.category)));
     if(questions.length)leaves.push({key:topic.id,label:topic.title,questions,layoutKey:topicCategories.values().next().value||questions[0].category});
    }
    if(section.id==='formal-comprehensive'){
     for(const key of categories||[]){
      if(typeof key!=='string'||!key.startsWith('综合推理-')||seenReserved.has(key))continue;
      seenReserved.add(key);
      if(!leaves.some(leaf=>leaf.layoutKey===key))leaves.push({key,label:key.slice('综合推理-'.length),questions:byCategory.get(key)||[],layoutKey:key});
     }
     for(const q of all){
      const key=q.category;
      if(typeof key!=='string'||!key.startsWith('综合推理-')||seenReserved.has(key))continue;
      seenReserved.add(key);
      if(!leaves.some(leaf=>leaf.layoutKey===key))leaves.push({key,label:key.slice('综合推理-'.length),questions:byCategory.get(key)||[],layoutKey:key});
     }
    }else{
     const linkedIds=new Set((section.topics||[]).flatMap(topic=>topic.questionIds||[]));
     const categoryKey=section.title.replace(/^[一二三四五六七八九十]+[、.．]\\s*/,'');
     const personalQuestions=filtered.filter(q=>q.personalQuestion&&q.category===categoryKey&&!linkedIds.has(q.id));
     if(personalQuestions.length)leaves.push({key:'personal-'+section.id,label:'个人题目',questions:personalQuestions,layoutKey:categoryKey});
    }
    if(leaves.length)appendSection(section.chapter,{id:section.id,title:section.title,leaves});
   }
  }
  const locations=new Map(),leafKeys=new Set();
  for(const chapter of chapters)for(const section of chapter.sections)for(const leaf of section.leaves){
   leafKeys.add(leaf.key);
   if(module==='formal'){
    for(const q of leaf.questions)if(!locations.has(q.id))locations.set(q.id,{sectionId:section.id,categoryKey:leaf.key});
   }else locations.set(leaf.key,{sectionId:section.id,categoryKey:leaf.key});
  }
  return {chapters,locations,leafKeys};
 }
 function renderDirectory(){
  if(!directoryData)return;
  const {question,filtered,all,module,knowledge,categories}=directoryData;
  const list=$('examRelatedList');
  const scrollPane=$('examPracticeSide');
  const oldScroll=scrollPane.scrollTop;
  const isData=module==='data'&&Array.isArray(knowledge?.sections);
  const isLogic=module==='argument'||module==='formal';
  const logicTree=isLogic?buildLogicDirectory(module,knowledge,filtered,all,categories):null;
  const groups=[];
  if(isData){
   const byNode=new Map(categories.map(label=>[label,[]]));
   for(const q of filtered){const key=q.knowledgeNodeId;if(!byNode.has(key))byNode.set(key,[]);byNode.get(key).push(q)}
   for(const section of knowledge.sections){
    const courses=[];
    for(const topic of section.topics||[]){
     const leaves=[];
     for(const leaf of topic.contentSections||[]){const questions=byNode.get(leaf.id)||[];if(questions.length)leaves.push({key:leaf.id,label:leaf.title.replace(/^\d+(?:\.\d+)+\s*/,''),questions})}
     if(leaves.length)courses.push({title:topic.title,leaves});
    }
    if(courses.length)groups.push({chapter:section.chapter,courses});
   }
  }else if(!isLogic){
   const byCategory=new Map(categories.map(label=>[label,[]]));
   for(const q of filtered){if(!byCategory.has(q.category))byCategory.set(q.category,[]);byCategory.get(q.category).push(q)}
   for(const [label,questions] of byCategory)groups.push({key:label,label,questions});
  }
  const currentCategory=isData?question?.knowledgeNodeId:question?.category;
  const logicSectionIds=new Set(logicTree?.chapters.flatMap(chapter=>chapter.sections.map(section=>section.id))||[]);
  const logicCategoryKeys=logicTree?.leafKeys||new Set();
  let activeLocation=logicTree?.locations.get(module==='formal'?question?.id:currentCategory);
  if(module==='formal'&&pendingDirectoryLocation?.module===module&&pendingDirectoryLocation.id===question?.id){
   activeLocation={sectionId:pendingDirectoryLocation.sectionId,categoryKey:pendingDirectoryLocation.key};
   pendingDirectoryLocation=null;
  }
  const allKeys=isData?groups.flatMap(section=>section.courses.flatMap(course=>course.leaves.map(leaf=>leaf.key))):
   isLogic?[...logicCategoryKeys]:groups.map(group=>group.key);
  let state=directoryStates.get(module);
  const activeChanged=!state||state.active!==question?.id;
  if(!state||activeChanged){
   state={active:question?.id,expanded:currentCategory??null,expandedSubcategory:question?.subcategory||'未分类'};
   if(isLogic){
    state.expandedSection=activeLocation?.sectionId??null;state.expandedCategory=activeLocation?.categoryKey??null;
    state.taxonomyReady=logicTree.chapters.length>0;
   }
   directoryStates.set(module,state);
  }else if(isLogic){
   if(!state.taxonomyReady&&logicTree.chapters.length){
    state.expandedSection=activeLocation?.sectionId??null;state.expandedCategory=activeLocation?.categoryKey??null;
    state.taxonomyReady=true;
   }else if(state.expandedSection&&!logicSectionIds.has(state.expandedSection)){
    state.expandedSection=activeLocation?.sectionId??null;state.expandedCategory=activeLocation?.categoryKey??null;
   }else if(state.expandedCategory&&!logicCategoryKeys.has(state.expandedCategory)){
    state.expandedCategory=activeLocation?.categoryKey??null;
   }
  }else if(state.expanded!==null&&!allKeys.includes(state.expanded))state.expanded=currentCategory??null;
  list.replaceChildren();
  if((isLogic&&!logicTree.chapters.length)||(!isLogic&&!groups.length)){
   list.append(node('div','exam-directory-empty',all.length?'未找到匹配的题目':'暂无题目'));return;
  }
  const sources=new Map(Array.from($('questionList').querySelectorAll('[data-id]'),el=>[el.dataset.id,el]));
  let groupIndex=0;
  const renderQuestionGrid=(key,questions,expanded=true,layoutKey=key)=>{
   const panel=node('div','exam-category-questions exam-number-grid');panel.id='examCategoryPanel-'+module+'-'+groupIndex++;
   panel.hidden=!expanded;
   if(!expanded)return panel;
   if(!questions.length)panel.append(node('p','exam-directory-empty','暂无题目'));
   for(const q of questions){
    const source=sources.get(q.id);
    const button=node('button','exam-related-entry'+(q.id===question?.id?' active':''));
    button.type='button';button.dataset.questionId=q.id;
    const number=String(root.ExamPractice.categoryNumber(all,q)).padStart(2,'0');
    const copy=node('span','exam-related-copy');
    copy.append(node('span','exam-related-title',number));
    if(source){
     button.dataset.historyCount=source.dataset.historyCount||'0';
     button.setAttribute('aria-label',source.getAttribute('aria-label')||'');
     button.title=source.title||'';
     const meta=source.querySelector('.nav-meta-row');
     if(meta)copy.append(meta.cloneNode(true));
     const fold=source.querySelector('.nav-review-fold');
     if(fold)button.append(fold.cloneNode(true));
    }
    button.append(copy);
    button.setAttribute('aria-current',q.id===question?.id?'true':'false');
    button.onclick=()=>navigateDirectoryQuestion(q.id,key);
    panel.append(button);
   }
   paintGroups(panel,layoutKey,questions.map(q=>q.id));
   return panel;
  };
  const renderLeaf=(key,label,questions,settings={})=>{
   const expanded=settings.expanded??(state.expanded===key);
   const current=settings.current??questions.some(q=>q.id===question?.id);
   const group=node('section','exam-category-group exam-taxonomy-leaf');
   const toggle=node('button','exam-category-toggle'+(current?' current':''));
   toggle.type='button';toggle.dataset.category=key;toggle.setAttribute('aria-expanded',String(expanded));
   const panelId='examCategoryPanel-'+module+'-'+groupIndex++;
   toggle.setAttribute('aria-controls',panelId);
   toggle.append(node('span','exam-category-chevron','›'),node('span','exam-category-name',label),node('span','exam-category-count',String(questions.length)));
   toggle.onclick=()=>{
    if(settings.onToggle)settings.onToggle();
    else state.expanded=state.expanded===key?null:key;
    renderDirectory();
    const next=Array.from(list.querySelectorAll('.exam-category-toggle')).find(el=>el.dataset.category===key);
    next?.focus({preventScroll:true});
   };
   const panel=renderQuestionGrid(key,questions,expanded,settings.layoutKey||key);panel.id=panelId;
   group.append(toggle,panel);return group;
  };
  const renderLogicSection=section=>{
   const total=new Set(section.leaves.flatMap(leaf=>leaf.questions.map(q=>q.id))).size;
   const current=section.leaves.some(leaf=>leaf.questions.some(q=>q.id===question?.id));
   const expanded=state.expandedSection===section.id;
   const wrapper=node('section','exam-taxonomy-section');wrapper.dataset.sectionId=section.id;
   const toggle=node('button','exam-category-toggle exam-taxonomy-section-toggle'+(current?' current':''));
   toggle.type='button';toggle.dataset.taxonomySection=section.id;toggle.setAttribute('aria-expanded',String(expanded));
   const panelId='examTaxonomySection-'+module+'-'+section.id;
   toggle.setAttribute('aria-controls',panelId);
   toggle.append(node('span','exam-category-chevron','›'),node('span','exam-category-name',section.title),node('span','exam-category-count',String(total)));
   toggle.onclick=()=>{
    const opening=state.expandedSection!==section.id;
    state.expandedSection=opening?section.id:null;state.expandedCategory=null;
    renderDirectory();
    list.querySelector('[data-taxonomy-section="'+CSS.escape(section.id)+'"]')?.focus({preventScroll:true});
   };
   wrapper.append(toggle);
   if(expanded){
    const body=node('div','exam-taxonomy-section-body');body.id=panelId;
    for(const leaf of section.leaves){
     body.append(renderLeaf(leaf.key,leaf.label,leaf.questions,{
      expanded:state.expandedCategory===leaf.key,
      current:leaf.questions.some(q=>q.id===question?.id),
      layoutKey:leaf.layoutKey,
      onToggle:()=>{state.expandedCategory=state.expandedCategory===leaf.key?null:leaf.key}
     }));
    }
    wrapper.append(body);
   }
   return wrapper;
  };
  const renderLegacyLeaf=(key,label,questions)=>{
   const expanded=state.expanded===key;
   const group=node('section','exam-category-group'+(isData?' exam-taxonomy-leaf':''));
   const toggle=node('button','exam-category-toggle'+(currentCategory===key?' current':''));
   toggle.type='button';toggle.dataset.category=key;toggle.setAttribute('aria-expanded',String(expanded));
   const panelId='examCategoryPanel-'+module+'-'+groupIndex++;
   toggle.setAttribute('aria-controls',panelId);
   toggle.append(node('span','exam-category-chevron','›'),node('span','exam-category-name',label),node('span','exam-category-count',String(questions.length)));
   toggle.onclick=()=>{state.expanded=state.expanded===key?null:key;renderDirectory();const next=Array.from(list.querySelectorAll('.exam-category-toggle')).find(el=>el.dataset.category===key);next?.focus({preventScroll:true})};
   if(expanded&&module==='verbal'&&all.some(q=>q.category===key&&q.subcategory)){
    const body=node('div','exam-taxonomy-section-body');body.id=panelId;
    for(const label of root.ExamLayout.verbalSubcategories(all,key)){
     const members=questions.filter(q=>(q.subcategory||'未分类')===label);
     if(!members.length)continue;
     const leafKey=key+' / '+label;
     body.append(renderLeaf(leafKey,label,members,{
      expanded:state.expandedSubcategory===label,layoutKey:key,
      onToggle:()=>{state.expandedSubcategory=state.expandedSubcategory===label?null:label}
     }));
    }
    group.append(toggle,body);return group;
   }
   const panel=renderQuestionGrid(key,questions,expanded);panel.id=panelId;
   group.append(toggle,panel);return group;
  };
  if(isLogic){
   for(const chapter of logicTree.chapters){
    const chapterNode=node('section','exam-taxonomy-chapter exam-logic-chapter');
    chapterNode.append(node('div','exam-taxonomy-chapter-title',chapter.title));
    for(const section of chapter.sections)chapterNode.append(renderLogicSection(section));
    list.append(chapterNode);
   }
  }else if(isData){
   for(const section of groups){
    const chapter=node('section','exam-taxonomy-chapter');
    chapter.append(node('div','exam-taxonomy-chapter-title',section.chapter));
    for(const course of section.courses){
     const courseGroup=node('div','exam-taxonomy-course');
     courseGroup.append(node('div','exam-taxonomy-course-title',course.title));
     for(const leaf of course.leaves)courseGroup.append(renderLegacyLeaf(leaf.key,leaf.label,leaf.questions));
     chapter.append(courseGroup);
    }
    list.append(chapter);
   }
  }else for(const group of groups)list.append(renderLegacyLeaf(group.key,group.label,group.questions));
  scrollPane.scrollTop=oldScroll;
  if(activeChanged&&isWide()&&!edit&&!searchOpen&&!$('practiceView').hidden){
   const selected=list.querySelector('.exam-related-entry.active');
   if(selected){const a=scrollPane.getBoundingClientRect(),b=selected.getBoundingClientRect();if(b.top<a.top)scrollPane.scrollTop+=b.top-a.top-4;else if(b.bottom>a.bottom)scrollPane.scrollTop+=b.bottom-a.bottom+4}
  }
 }
 function onRender(question,filtered,all,module,knowledge,categories=[],options=null){
  if(options)all=options.ordered;
  if(edit&&(!options||edit.module!==module||edit.scope!==options.scope))cancelLayoutEdit();
  if(!ready)init();
  if(!ready)return;
  const names={argument:'论证逻辑',formal:'形式逻辑',data:'资料分析',verbal:'言语理解'};
  $('examPageTitle').textContent=(names[module]||'专题练习')+' / 专题练习';
  $('examPageIntro').dataset.module=module;
  const at=root.ExamPractice.categoryNumber(all,question);
  $('examPageIntro').querySelector('.exam-page-caption').textContent=module==='data'||!question?'':at+' / '+root.ExamPractice.categoryTotal(all,question)+' · 按知识类别连续练习';
  if(directoryData&&(directoryData.module!==module||directoryData.options?.scope!==options?.scope))closeQuestionSearch();
  directoryData={question,filtered,all,module,knowledge,categories,options};
  updateMobileToolbar(question,all,module);
  renderDirectory();
  paintMobileGroups();
  if(edit&&!edit.options.canEdit())cancelLayoutEdit();
  else paintEditorCurrentQuestion();
  if(searchOpen)renderQuestionSearch();
 }
 function initQuestionSearch(){
  searchPanel=node('section','question-search-panel');searchPanel.hidden=true;searchPanel.setAttribute('aria-label','搜索题库');
  const field=node('div','question-search-field');
  searchInput=node('input');searchInput.type='text';searchInput.placeholder='搜索题干、选项…';searchInput.autocomplete='off';searchInput.setAttribute('aria-label','搜索题干和选项');
  const clear=node('button','question-search-clear','×');clear.type='button';clear.title='清空搜索';clear.setAttribute('aria-label','清空搜索');clear.onclick=()=>{searchInput.value='';renderQuestionSearch();searchInput.focus()};
  field.append(searchInput,clear);searchCount=node('div','question-search-count');searchCount.setAttribute('role','status');searchResults=node('div','question-search-results');
  searchPanel.append(field,searchCount,searchResults);$('examRelatedList').before(searchPanel);
  searchInput.addEventListener('input',renderQuestionSearch);
  searchPanel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeQuestionSearch(true)}});
 }
 const normalizeSearch=value=>String(value??'').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,'');
 function searchHit(q,query){
  const fields=[{label:'题干',text:q.stem},{label:'题干',text:q.ask},...(q.options||[]).map((text,i)=>({label:'选项 '+String.fromCharCode(65+i),text}))];
  return fields.find(f=>normalizeSearch(f.text).includes(query));
 }
 function renderQuestionSearch(){
  if(!searchOpen||!directoryData)return;
  const query=normalizeSearch(searchInput.value);searchResults.replaceChildren();
  searchCount.textContent='';
  if(!query)return;
  let count=0;
  for(const q of directoryData.all){
   const hit=searchHit(q,query);if(!hit)continue;count++;
   const b=node('button','question-search-result');b.type='button';b.dataset.searchQuestionId=q.id;
   const number=String(root.ExamPractice.categoryNumber(directoryData.all,q)).padStart(2,'0');
   const original=String(hit.text).replace(/\s+/g,' ').trim(),plain=original.normalize('NFKC').toLocaleLowerCase();
   const offsets=[];for(let i=0;i<plain.length;i++)if(!/\s/.test(plain[i]))offsets.push(i);
   const at=offsets[normalizeSearch(original).indexOf(query)]??0,start=Math.max(0,at-20),end=Math.min(original.length,at+Math.max(query.length,35)+30);
   const snippet=(start?'…':'')+original.slice(start,end)+(end<original.length?'…':'');
   b.append(node('span','question-search-meta',root.ExamPractice.categoryLabel(directoryData.all,q)+' · 第 '+number+' 题'),node('span','question-search-snippet',hit.label+'：'+snippet));
   b.onclick=()=>{const options=directoryData.options;closeQuestionSearch();options?.searchNavigate(q.id)};searchResults.append(b);
  }
  searchCount.textContent=count+' 道题';if(!count)searchResults.append(node('p','exam-directory-empty','未找到匹配的题目'));
 }
 function closeQuestionSearch(focus=false){
  if(!searchOpen)return;searchOpen=false;searchPanel.hidden=true;searchInput.value='';searchResults.replaceChildren();searchCount.textContent='';
  $('examRelatedList')?.classList.remove('question-search-hidden');$('questionList')?.classList.remove('question-search-hidden');$('filters')?.classList.remove('question-search-hidden');
  document.querySelectorAll('[data-layout-mode="search"]').forEach(b=>b.setAttribute('aria-pressed','false'));
  if(focus)(isWide()?$('examPracticeSide'):$('examLibraryDrawer'))?.querySelector('[data-layout-mode="search"]')?.focus({preventScroll:true});
 }
 function toggleQuestionSearch(){
  if(searchOpen){closeQuestionSearch(true);return}
  if(edit)return;
  searchOpen=true;const list=isWide()?$('examRelatedList'):$('questionList');list.before(searchPanel);list.classList.add('question-search-hidden');if(!isWide())$('filters').classList.add('question-search-hidden');
  searchPanel.hidden=false;document.querySelectorAll('[data-layout-mode="search"]').forEach(b=>b.setAttribute('aria-pressed','true'));renderQuestionSearch();searchInput.focus();
 }
 function layoutToolbar(){
  const bar=node('span','personal-layout-toolbar');
  for(const [mode,label,path] of [['search','搜索','M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0'],['sort','排序','M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4'],['group','题组','m3 8 9-5 9 5-9 5-9-5m0 5 9 5 9-5m-18 5 9 5 9-5']]){
   const b=node('button','personal-layout-tool');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.dataset.layoutMode=mode;
   b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
   if(mode==='search')b.setAttribute('aria-pressed','false');
   b.onclick=()=>{if(mode==='search'){toggleQuestionSearch();return}if(edit&&edit.mode===mode)return;if(edit&&!root.confirm('放弃未保存的调整？'))return;closeQuestionSearch();beginLayoutEdit(mode)};bar.append(b);
  }
  return bar;
 }
 const keyOf=q=>q?.knowledgeNodeId||q?.category||'';
 function repaintGroups(){
  document.querySelectorAll('[data-layout-painted]').forEach(grid=>{
   if(grid===editor?.querySelector('.personal-layout-grid'))paintEditorGroups();
   else if(grid.id==='questionList')paintMobileGroups();
   else if(grid.dataset.layoutKey)paintGroups(grid,grid.dataset.layoutKey,[...grid.querySelectorAll('[data-question-id]')].map(b=>b.dataset.questionId));
  });
 }
 function paintMobileGroups(){
  const grid=$('questionList');if(!grid||!directoryData?.options)return;
  const ids=[...grid.querySelectorAll('[data-id]')].map(b=>b.dataset.id);
  const groups=[...new Set(directoryData.all.map(keyOf))].flatMap(key=>directoryData.options.get(key).groups);
  decorate(grid,ids,groups);
 }
 function paintGroups(grid,key,ids){
  if(!directoryData?.options)return;
  grid.dataset.layoutKey=key;
  decorate(grid,ids,directoryData.options.get(key).groups);
 }
 function decorate(grid,ids,groups){
  grid.dataset.layoutPainted='true';
  grid.querySelectorAll('.personal-group-segment').forEach(el=>el.remove());
  const buttons=[...grid.querySelectorAll('[data-question-id],[data-id],[data-layout-id]')];
  buttons.forEach(b=>{b.classList.remove('personal-group-member');b.removeAttribute('data-personal-group')});
  if(!groups.length)return;
  requestAnimationFrame(()=>{
   if(!grid.isConnected||!grid.getClientRects().length)return;
   grid.querySelectorAll('.personal-group-segment').forEach(el=>el.remove());
   const bounds=grid.getBoundingClientRect();
   for(const [index,group] of groups.entries()){
    const members=buttons.filter(b=>group.ids.includes(b.dataset.questionId||b.dataset.id||b.dataset.layoutId));
    if(members.length<2)continue;
    const rows=[];
    for(const b of members){
     if(!b.getClientRects().length)continue;
     b.classList.add('personal-group-member');b.dataset.personalGroup=String(index);
     const r=b.getBoundingClientRect(),last=rows.at(-1);
     if(last&&Math.abs(last.top-r.top)<2&&r.left-last.right<20){last.right=r.right;last.bottom=Math.max(last.bottom,r.bottom)}
     else rows.push({left:r.left,right:r.right,top:r.top,bottom:r.bottom});
    }
    rows.forEach((r,i)=>{
     const segment=node('span','personal-group-segment'+(i>0?' open-left':'')+(i<rows.length-1?' open-right':''));
     segment.setAttribute('aria-hidden','true');
     const pad=1;
     Object.assign(segment.style,{left:(r.left-bounds.left-grid.clientLeft+grid.scrollLeft-pad)+'px',top:(r.top-bounds.top-grid.clientTop+grid.scrollTop-pad)+'px',width:(r.right-r.left+2*pad)+'px',height:(r.bottom-r.top+2*pad)+'px'});
     grid.append(segment);
    });
   }
  });
 }
 function updateMobileLibraryLabel(){
  const button=$('examMobileLibrary'),path=$('examMobileLibraryPath');
  if(!button||!path)return;
  if(edit?.mode==='group'){path.textContent='继续编辑题组';return}
  if(directoryData){updateMobileToolbar(directoryData.question,directoryData.all,directoryData.module);return}
  path.textContent='浏览完整题库';
 }
 function cancelLayoutEdit(){
  edit=null;editor?.remove();editor=null;
  $('examRelatedList')?.classList.remove('layout-edit-hidden');
  $('questionList')?.classList.remove('layout-edit-hidden');
  updateMobileLibraryLabel();
  repaintGroups();
 }
 function beginLayoutEdit(mode){
  const d=directoryData;if(!d?.options||!d.all.length)return;
  const keys=[...new Set(d.all.map(keyOf))],expanded=directoryStates.get(d.module)?.expanded;
  const key=keys.includes(expanded)&&isWide()?expanded:keyOf(d.question)||keys[0];
  cancelLayoutEdit();
  const baseline=d.options.get(key);
  edit={module:d.module,scope:d.options.scope,options:d.options,key,baseline,value:JSON.parse(JSON.stringify(baseline)),mode,selected:new Set(),name:'',picked:null,editingGroup:null};
  updateMobileLibraryLabel();
  editor=node('section','personal-layout-editor');editor.setAttribute('aria-label',mode==='sort'?'调整题目顺序':'编辑相似题组');
  const list=isWide()?$('examRelatedList'):$('questionList');
  list.classList.add('layout-edit-hidden');list.before(editor);
  renderEditor();
 }
 function paintEditorGroups(){
  if(!edit||!editor)return;
  const grid=editor.querySelector('.personal-layout-grid');if(grid)decorate(grid,edit.value.order,edit.value.groups);
 }
 function paintEditorCurrentQuestion(){
  if(!edit||edit.mode!=='group'||!editor)return;
  const currentId=directoryData?.question?.id;
  for(const button of editor.querySelectorAll('[data-layout-id]')){
   const id=button.dataset.layoutId,isCurrent=id===currentId,isSelected=edit.selected.has(id);
   button.classList.toggle('is-current',isCurrent);
   button.setAttribute('aria-current',String(isCurrent));
   button.setAttribute('aria-label','第'+(button.dataset.layoutNumber||'')+'题'+(isCurrent?'，当前预览':'')+(isSelected?'，已选择':'，未选择'));
   button.title=isCurrent?'当前正在预览的题目':'点击预览题目，并选择或取消题组成员';
  }
 }
 function renderEditor(){
  if(!editor||!edit)return;
  const pane=isWide()?$('examPracticeSide'):$('examLibraryDrawer').querySelector('.exam-drawer-content');
  const previousScroll=pane.scrollTop;
  editor.replaceChildren();
  const d=directoryData,e=edit,P=root.ExamPractice;
  const heading=node('div','personal-layout-heading');
  heading.append(node('strong','',e.mode==='sort'?'调整顺序':'相似题组'));
  const control=(label,fn,cls='')=>{const b=node('button','personal-layout-action '+cls,label);b.type='button';b.onclick=fn;return b};
  heading.append(control('取消',cancelLayoutEdit),control('完成',()=>{
   if(!e.options.canEdit()){cancelLayoutEdit();return}
   if(e.options.conflict(e.key)){message.textContent='请先解决同步差异';return}
   if(e.mode==='group'&&e.selected.size){message.textContent='请先创建或更新已选择的题组，或取消选择';return}
   if(root.ExamCloudSync.eq(e.value,e.baseline)){cancelLayoutEdit();return}
   if(e.options.commit(e.key,e.value,e.baseline)){if(edit===e)cancelLayoutEdit()}else message.textContent='排序已更新，请取消后重新编辑';
  },'primary'));
  editor.append(heading);
  const select=node('select','personal-layout-category');select.setAttribute('aria-label','排序分类');
  for(const key of [...new Set(d.all.map(keyOf))]){const q=d.all.find(q=>keyOf(q)===key),opt=node('option','',q?.category||key);opt.value=key;select.append(opt)}
  select.value=e.key;select.onchange=()=>{
   if((JSON.stringify(e.value)!==JSON.stringify(e.baseline)||e.selected.size)&&!root.confirm('放弃当前分类未保存的调整？')){select.value=e.key;return}
   e.key=select.value;e.baseline=e.options.get(e.key);e.value=JSON.parse(JSON.stringify(e.baseline));e.selected.clear();e.picked=null;e.name='';e.editingGroup=null;renderEditor()
  };
  editor.append(select);
  const message=node('p','personal-layout-help',e.mode==='sort'?'拖动题号或依次点击两个位置，完成后重新编号。':'点击题号可预览对应题目，同时选择或取消题组成员；选择至少两题后创建题组。');
  editor.append(message);
  if(e.options.conflict(e.key)){
   editor.append(node('p','personal-layout-help','排序存在同步差异'),control('保留本机',()=>{cancelLayoutEdit();e.options.resolve(e.key,true)}),control('采用云端',()=>{cancelLayoutEdit();e.options.resolve(e.key,false)}));return;
  }
  const grid=node('div','personal-layout-grid'+(e.mode==='sort'?' is-sorting':''));editor.append(grid);
  const original=new Map(e.baseline.order.map((id,i)=>[id,i+1]));
  const move=(from,to)=>{
   const old=new Map([...grid.children].filter(el=>el.dataset.layoutId).map(el=>[el.dataset.layoutId,el.getBoundingClientRect()]));
   e.value=P.moveLayout(e.value,from,to);e.picked=null;renderEditor();
   if(!root.matchMedia('(prefers-reduced-motion: reduce)').matches)
    for(const el of editor.querySelectorAll('[data-layout-id]')){
     const r=old.get(el.dataset.layoutId),next=el.getBoundingClientRect();
     if(r&&el.animate){const anim=el.animate([{transform:'translate('+(r.left-next.left)+'px,'+(r.top-next.top)+'px)'},{transform:'none'}],{duration:150,easing:'ease-out'});anim.onfinish=()=>{if(edit===e)paintEditorGroups()}}
    }
  };
  for(const id of e.value.order){
   const number=String(original.get(id)||0).padStart(2,'0');const b=node('button','personal-layout-cell',number);b.type='button';b.dataset.layoutId=id;b.dataset.layoutNumber=number;
   const source=$('questionList')?.querySelector('[data-id="'+CSS.escape(id)+'"]');
   if(source){const meta=source.querySelector('.nav-meta-row');if(meta)b.append(meta.cloneNode(true));const fold=source.querySelector('.nav-review-fold');if(fold)b.append(fold.cloneNode(true));}
   b.setAttribute('aria-pressed',String(e.mode==='group'?e.selected.has(id):e.picked===id));
   b.onclick=()=>{
    if(e.mode==='group'){
     if(e.selected.has(id))e.selected.delete(id);else e.selected.add(id);
     renderEditor();
     const current=editor.querySelector('[data-layout-id="'+CSS.escape(id)+'"]');
     current?.focus({preventScroll:true});
     e.options.preview?.(id);
    }else if(e.picked&&e.picked!==id)move(e.picked,id);else{e.picked=e.picked===id?null:id;renderEditor()}
   };
   if(e.mode==='sort'){
    let drag=null;
    b.onpointerdown=event=>{
     if(event.button!==0)return;
     drag={id,x:event.clientX,y:event.clientY,lastY:event.clientY,time:performance.now(),started:false,scrolling:false,target:null,pointer:event.pointerId,touch:event.pointerType!=='mouse'};
     b.setPointerCapture(event.pointerId);
    };
    b.onpointermove=event=>{
     if(!drag||drag.pointer!==event.pointerId)return;
     const dist=Math.hypot(event.clientX-drag.x,event.clientY-drag.y);
     if(!drag.started&&dist<7)return;
     // Before the touch hold threshold, treat movement as scrolling rather than sorting.
     if(drag.scrolling||(!drag.started&&drag.touch&&performance.now()-drag.time<180)){
      drag.scrolling=true;const pane=isWide()?$('examPracticeSide'):$('examLibraryDrawer').querySelector('.exam-drawer-content');
      pane.scrollTop+=drag.lastY-event.clientY;drag.lastY=event.clientY;return;
     }
     drag.started=true;b.classList.add('dragging');
     const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-layout-id]');
     drag.target=target&&grid.contains(target)?target.dataset.layoutId:null;
     grid.querySelectorAll('.drop-target').forEach(el=>el.classList.remove('drop-target'));if(drag.target)target.classList.add('drop-target');
    };
    b.onpointerup=event=>{
     if(!drag||drag.pointer!==event.pointerId)return;const final=drag;drag=null;
     if(final.started||final.scrolling){
      b.onclick=null;if(final.started)move(id,final.target||id);
      else renderEditor();
     }
    };
    b.onpointercancel=()=>{drag=null;b.classList.remove('dragging');grid.querySelectorAll('.drop-target').forEach(el=>el.classList.remove('drop-target'))};
   }
   grid.append(b);
  }
  if(e.mode==='group'){
   const input=node('input','personal-layout-name');input.placeholder='题组名称（选填）';input.value=e.name;input.oninput=()=>e.name=input.value;editor.append(input);
   const make=control(e.editingGroup?'更新题组':'创建题组',()=>{e.value=P.setLayoutGroup(e.value,[...e.selected],e.name,e.editingGroup);e.selected.clear();e.name='';e.editingGroup=null;renderEditor()},'primary');make.disabled=e.selected.size<2;editor.append(make);
   if(e.selected.size)editor.append(control('取消选择',()=>{e.selected.clear();e.name='';e.editingGroup=null;renderEditor()}));
   for(const [i,g] of e.value.groups.entries()){
    const row=node('div','personal-layout-group-row');
    row.append(node('span','',(g.name||'题组 '+(i+1))+' · '+g.ids.map(id=>String(original.get(id)).padStart(2,'0')).join('、')),control('编辑',()=>{e.selected=new Set(g.ids);e.name=g.name;e.editingGroup=g;renderEditor()}),control('解散',()=>{e.value.groups=e.value.groups.filter(item=>item!==g);e.selected.clear();e.name='';e.editingGroup=null;renderEditor()}));editor.append(row)
   }
  }else{
   editor.append(control('恢复默认排序',()=>{
    // Keep groups together while restoring the original order of blocks.
    e.value=P.normalizeLayout(e.options.original(e.key),{groups:e.value.groups});e.picked=null;renderEditor()
   }));
  }
  paintEditorCurrentQuestion();
  paintEditorGroups();
  pane.scrollTop=previousScroll;
 }
 function navigateDirectoryQuestion(id,key){
  if(id===directoryData?.question?.id&&directoryData?.module!=='formal')return;
  if(directoryData?.module==='formal'){
   const section=directoryData.knowledge?.sections?.find(s=>
    s.topics?.some(topic=>topic.id===key)||key==='personal-'+s.id||
    (s.id==='formal-comprehensive'&&String(key).startsWith('综合推理-')));
   if(id===directoryData.question?.id){
    const state=directoryStates.get('formal');
    if(state&&section){state.expandedSection=section.id;state.expandedCategory=key;renderDirectory()}
    return;
   }
   if(section)pendingDirectoryLocation={module:'formal',id,key,sectionId:section.id};
  }
  if(typeof root.navigatePracticeQuestion==='function')root.navigatePracticeQuestion(id,'directory');
 }
 function scrollToPracticeTarget(target,behavior='smooth'){
  if(!target)return;
  const header=document.querySelector('header.academic-topbar');
  const tabs=document.querySelector('body > .site-tabs');
  const bar=$('practiceView')?.querySelector('.exam-practice-bar');
  const height=el=>el?.getBoundingClientRect().height||0;
  const mobile=root.matchMedia('(max-width:767px)').matches;
  const stickyHeight=mobile?0:height(header)+height(tabs)+height(bar);
  root.scrollTo({top:Math.max(0,root.scrollY+target.getBoundingClientRect().top-stickyHeight-12),behavior});
 }
 function jumpToMaterial(){scrollToPracticeTarget($('card')?.querySelector('.da-material'))}
 function verbalSubcategories(all,category){
  const members=all.filter(q=>q.category===category);
  const labels=[...new Set(members.map(q=>q.subcategory).filter(Boolean))];
  const preferredOrder=['语境照应与避重','搭配对象与语法','感情色彩与程度','近义词与成语辨析','多空实战策略'];
  const ordered=preferredOrder.filter(label=>labels.includes(label));
  for(const label of labels)if(!ordered.includes(label))ordered.push(label);
  if(labels.length&&members.some(q=>!q.subcategory))ordered.push('未分类');
  return ordered;
 }
 root.ExamLayout={verbalSubcategories,init,onRender,openLibrary,closeLibrary,cancelLayoutEdit,isDrawerOpen:()=>drawerOpen||filterOpen,isFilterSheetOpen:()=>filterOpen,jumpToMaterial,scrollToPracticeTarget,navigateDirectoryQuestion,isInitialized:()=>ready,isWide};
})(window);
