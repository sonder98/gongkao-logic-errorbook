/* Single-scroll Exam practice layout, as approved 2026-11-20.
   UI only: questions, answers, sync, notes and Pencil data are untouched. */
(function(root){
 'use strict';
 let ready=false,drawerOpen=false,lastFocused=null;
 const wideMedia=root.matchMedia('(min-width:768px)');
 const directoryStates=new Map();
 let directoryData=null,wideMode=null;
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
  el.append(statuses,node('div','exam-status-guide','1–5次：逐次显示对错轨迹 · 6次及以上：显示正确率比例条'));
  return el;
 }
 function init(){
  if(ready)return;
  const view=$('practiceView'),aside=view?.querySelector('aside'),main=view?.querySelector('main');
  if(!aside||!main)return;
  // Keep existing search, filters and question-list nodes: all original handlers
  // and user-selected filters continue working without data migration.
  const nav=$('navCount')?.closest('.nav-heading');
  const searchLabel=document.querySelector('label[for="questionSearch"]');
  const search=$('questionSearch'),filters=$('filters'),list=$('questionList');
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
  const searchRegion=node('div','exam-library-search');
  if(searchLabel)searchRegion.append(searchLabel);
  searchRegion.append(search,filters,nav);
  const entries=node('div','exam-drawer-entries');
  entries.append(list,gridLegend());
  content.append(searchRegion,entries);
  drawer.append(head,content);
  document.body.append(drawerBackdrop,drawer);
  const introBox=node('div','exam-page-intro');
  introBox.id='examPageIntro';
  const brow=node('div','exam-overline','QUESTION PRACTICE / 专题练习');
  const title=node('h2','exam-page-title');
  title.id='examPageTitle';
  const subt=node('p','exam-page-caption','');
  introBox.append(brow,title,subt);
  const mobileButton=node('button','exam-mobile-library','☷ 浏览完整题库');
  mobileButton.type='button';mobileButton.id='examMobileLibrary';
  const moduleAside=node('div','exam-practice-side');
  moduleAside.id='examPracticeSide';
  const heading=node('div','exam-side-heading');
  heading.append(node('span','','题库导航'));
  const desktopSearch=node('div','exam-directory-search');
  desktopSearch.id='examDirectorySearch';
  const relatedList=node('div','exam-related-list');
  relatedList.id='examRelatedList';
  relatedList.setAttribute('role','group');
  relatedList.setAttribute('aria-label','题库分类');
  moduleAside.append(heading,desktopSearch,relatedList,gridLegend());
  aside.append(moduleAside);
  main.prepend(mobileButton,introBox);
  const bar=node('div','exam-practice-bar');
  main.prepend(bar);
  bar.append(introBox,$('stats'));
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
  root.addEventListener('resize',measureChrome);
  measureChrome();
  drawerBackdrop.onclick=closeLibrary;
  closeBtn.onclick=closeLibrary;
  mobileButton.onclick=openLibrary;
  list.addEventListener('click',event=>{
   if(event.target.closest('[data-id]'))closeLibrary();
  });
  document.addEventListener('keydown',event=>{
   if(!drawerOpen)return;
   if(event.key==='Escape'){event.preventDefault();closeLibrary();return}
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
  wideMode=wide;
  const search=$('questionSearch');
  const label=document.querySelector('label[for="questionSearch"]');
  if(wide){
   closeLibrary();
   if(label)$('examDirectorySearch').append(label);
   $('examDirectorySearch').append(search);
  }else{
   const region=$('examLibraryDrawer').querySelector('.exam-library-search');
   if(label)region.prepend(label);
   region.insertBefore(search,$('filters'));
  }
 }
 function openLibrary(){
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
  const current=$('questionList')?.querySelector('.nav-item.active');
  if(current)requestAnimationFrame(()=>{
   if(!drawerOpen||!current.isConnected)return;
   const pane=$('examLibraryDrawer').querySelector('.exam-drawer-content');
   const bounds=pane.getBoundingClientRect(),item=current.getBoundingClientRect();
   if(item.top<bounds.top)pane.scrollTop+=item.top-bounds.top;
   else if(item.bottom>bounds.bottom)pane.scrollTop+=item.bottom-bounds.bottom;
  });
 }
 function closeLibrary(){
  if(!drawerOpen)return;
  drawerOpen=false;
  $('examLibraryDrawer').hidden=true;
  $('examDrawerBackdrop').hidden=true;
  document.body.classList.remove('exam-drawer-open');
  $('practiceView').inert=false;
  $('knowledgeView').inert=false;
  if(lastFocused?.isConnected)lastFocused.focus({preventScroll:true});
 }
 function renderDirectory(){
  if(!directoryData)return;
  const {question,filtered,all,module,knowledge,categories}=directoryData;
  const list=$('examRelatedList');
  const scrollPane=$('examPracticeSide');
  const oldScroll=scrollPane.scrollTop;
  const isData=module==='data'&&Array.isArray(knowledge?.sections);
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
  }else{
   const byCategory=new Map(categories.map(label=>[label,[]]));
   for(const q of filtered){if(!byCategory.has(q.category))byCategory.set(q.category,[]);byCategory.get(q.category).push(q)}
   for(const [label,questions] of byCategory)groups.push({key:label,label,questions});
  }
  const isFormal=module==='formal';
  const currentCategory=isData?question?.knowledgeNodeId:question?.category;
  const allKeys=isData?groups.flatMap(section=>section.courses.flatMap(course=>course.leaves.map(leaf=>leaf.key))):groups.map(group=>group.key);
  let state=directoryStates.get(module);
  const activeChanged=!state||state.active!==question?.id;
  if(!state||activeChanged){state={active:question?.id,expanded:currentCategory??null};directoryStates.set(module,state)}
  else if(state.expanded!==null&&!allKeys.includes(state.expanded))state.expanded=currentCategory??null;
  list.replaceChildren();
  if(!groups.length){list.append(node('div','exam-directory-empty',all.length?'未找到匹配的题目':'暂无题目'));return}
  const sources=new Map(Array.from($('questionList').querySelectorAll('[data-id]'),el=>[el.dataset.id,el]));
  let groupIndex=0;
  const renderLeaf=(key,label,questions)=>{
   const expanded=state.expanded===key;
   const group=node('section','exam-category-group'+(isData||isFormal&&root.ExamPractice.comprehensiveCategories.includes(key)?' exam-taxonomy-leaf':''));
   const toggle=node('button','exam-category-toggle'+(currentCategory===key?' current':''));
   toggle.type='button';toggle.dataset.category=key;toggle.setAttribute('aria-expanded',String(expanded));
   const panelId='examCategoryPanel-'+module+'-'+groupIndex++;
   toggle.setAttribute('aria-controls',panelId);
   toggle.append(node('span','exam-category-chevron','›'),node('span','exam-category-name',label),node('span','exam-category-count',String(questions.length)));
   toggle.onclick=()=>{state.expanded=state.expanded===key?null:key;renderDirectory();const next=Array.from(list.querySelectorAll('.exam-category-toggle')).find(el=>el.dataset.category===key);next?.focus({preventScroll:true})};
   const panel=node('div','exam-category-questions exam-number-grid');panel.id=panelId;panel.hidden=!expanded;
   if(expanded&&!questions.length)panel.append(node('p','exam-directory-empty','暂无题目'));
   if(expanded)for(const q of questions){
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
    button.onclick=()=>{if(q.id!==question?.id&&typeof root.navigatePracticeQuestion==='function')root.navigatePracticeQuestion(q.id,'directory')};
    panel.append(button);
   }
   group.append(toggle,panel);return group;
  };
  if(isData){
   for(const section of groups){
    const chapter=node('section','exam-taxonomy-chapter');
    chapter.append(node('div','exam-taxonomy-chapter-title',section.chapter));
    for(const course of section.courses){
     const courseGroup=node('div','exam-taxonomy-course');
     courseGroup.append(node('div','exam-taxonomy-course-title',course.title));
     for(const leaf of course.leaves)courseGroup.append(renderLeaf(leaf.key,leaf.label,leaf.questions));
     chapter.append(courseGroup);
    }
    list.append(chapter);
   }
  }else if(isFormal){
   const comprehensiveKeys=root.ExamPractice.comprehensiveCategories;
   let parent=null;
   for(const group of groups){
    if(comprehensiveKeys.includes(group.key)){
     if(!parent){
      parent=node('section','exam-taxonomy-course');
      parent.append(node('div','exam-taxonomy-course-title','综合推理'));
      list.append(parent);
     }
     parent.append(renderLeaf(group.key,group.label.slice('综合推理-'.length),group.questions));
    }else list.append(renderLeaf(group.key,group.label,group.questions));
   }
  }else for(const group of groups)list.append(renderLeaf(group.key,group.label,group.questions));
  scrollPane.scrollTop=oldScroll;
  if(activeChanged&&isWide()&&!$('practiceView').hidden){
   const selected=list.querySelector('.exam-related-entry.active');
   if(selected){const a=scrollPane.getBoundingClientRect(),b=selected.getBoundingClientRect();if(b.top<a.top)scrollPane.scrollTop+=b.top-a.top-4;else if(b.bottom>a.bottom)scrollPane.scrollTop+=b.bottom-a.bottom+4}
  }
 }
 function onRender(question,filtered,all,module,knowledge,categories=[]){
  if(!ready)init();
  if(!ready)return;
  const names={argument:'论证逻辑',formal:'形式逻辑',data:'资料分析',verbal:'言语理解'};
  $('examPageTitle').textContent=(names[module]||'专题练习')+' / 专题练习';
  $('examPageIntro').dataset.module=module;
  const at=root.ExamPractice.categoryNumber(all,question);
  $('examPageIntro').querySelector('.exam-page-caption').textContent=module==='data'||!question?'':at+' / '+root.ExamPractice.categoryTotal(all,question)+' · 按知识类别连续练习';
  directoryData={question,filtered,all,module,knowledge,categories};
  renderDirectory();
 }
 function scrollToPracticeTarget(target,behavior='smooth'){
  if(!target)return;
  const header=document.querySelector('header.academic-topbar');
  const tabs=document.querySelector('body > .site-tabs');
  const bar=$('practiceView')?.querySelector('.exam-practice-bar');
  const height=el=>el?.getBoundingClientRect().height||0;
  const stickyHeight=height(header)+height(tabs)+height(bar);
  root.scrollTo({top:Math.max(0,root.scrollY+target.getBoundingClientRect().top-stickyHeight-12),behavior});
 }
 function jumpToMaterial(){scrollToPracticeTarget($('card')?.querySelector('.da-material'))}
 root.ExamLayout={init,onRender,openLibrary,closeLibrary,isDrawerOpen:()=>drawerOpen,jumpToMaterial,scrollToPracticeTarget,isInitialized:()=>ready,isWide};
})(window);
