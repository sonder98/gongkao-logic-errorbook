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
  entries.append(list);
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
  moduleAside.append(heading,desktopSearch,relatedList);
  aside.append(moduleAside);
  main.prepend(mobileButton,introBox);
  // Other controls remain available without filling the left reading sidebar.
  const settings=node('details','exam-extra-settings');
  settings.id='examExtraSettings';
  const summary=node('summary','','复习设置、备份与云端账号');
  const box=node('div','exam-extra-settings-content');
  const protectedIds=new Set(['examPracticeSide']);
  for(const element of Array.from(aside.children)){
   if(element.classList.contains('site-tabs')||protectedIds.has(element.id))continue;
   box.append(element);
  }
  // On mobile, the legacy responsive layout may already have moved the auth
  // panel outside the sidebar: include it in the same expandable settings.
  const auth=$('authPanel');
  if(auth&&auth.parentElement!==box)box.append(auth);
  // Practice sidebar contains the course switcher and category directory.
  settings.append(summary,box);
  main.append(settings);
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
  const {question,filtered,all,module}=directoryData;
  const list=$('examRelatedList');
  const sidebar=$('practiceView').querySelector('aside');
  const oldScroll=sidebar.scrollTop;
  const groups=new Map();
  // Same category/order as the existing full catalog; no inferred classifications.
  for(const q of filtered){
   if(!groups.has(q.category))groups.set(q.category,[]);
   groups.get(q.category).push(q);
  }
  const currentCategory=question?.category;
  let state=directoryStates.get(module);
  const activeChanged=!state||state.active!==question?.id;
  if(!state||activeChanged){
   state={active:question?.id,expanded:currentCategory??null};
   directoryStates.set(module,state);
  }else if(state.expanded!==null&&!groups.has(state.expanded)){
   state.expanded=currentCategory??null;
  }
  list.replaceChildren();
  if(!groups.size){
   list.append(node('div','exam-directory-empty',all.length?'未找到匹配的题目':'暂无题目'));
   return;
  }
  const sources=new Map(Array.from($('questionList').querySelectorAll('[data-id]'),el=>[el.dataset.id,el]));
  let groupIndex=0;
  for(const [category,questions] of groups){
   const expanded=state.expanded===category;
   const group=node('section','exam-category-group');
   const toggle=node('button','exam-category-toggle'+(currentCategory===category?' current':''));
   toggle.type='button';
   toggle.dataset.category=category;
   toggle.setAttribute('aria-expanded',String(expanded));
   const panelId='examCategoryPanel-'+module+'-'+groupIndex++;
   toggle.setAttribute('aria-controls',panelId);
   toggle.append(node('span','exam-category-chevron','›'),node('span','exam-category-name',category),node('span','exam-category-count',String(questions.length)));
   toggle.onclick=()=>{
    state.expanded=state.expanded===category?null:category;
    renderDirectory();
    const next=Array.from(list.querySelectorAll('.exam-category-toggle')).find(el=>el.dataset.category===category);
    next?.focus({preventScroll:true});
   };
   const panel=node('div','exam-category-questions');
   panel.id=panelId;
   panel.hidden=!expanded;
   if(expanded)for(const q of questions){
    const source=sources.get(q.id);
    const button=node('button','exam-related-entry'+(q.id===question?.id?' active':''));
    button.type='button';button.dataset.questionId=q.id;
    const number=String(root.ExamPractice.categoryNumber(all,q)).padStart(2,'0');
    if(module!=='data')button.append(node('span','exam-related-number',number));
    button.append(node('span','exam-related-title',module==='data'?'第'+number+'题':q.title));
    if(source){
     button.setAttribute('aria-label',source.getAttribute('aria-label'));
     for(const mark of source.querySelectorAll('.nav-pin,.nav-status'))button.append(mark.cloneNode(true));
    }
    button.setAttribute('aria-current',q.id===question?.id?'true':'false');
    button.onclick=()=>{
     if(q.id!==question?.id&&typeof root.navigatePracticeQuestion==='function')root.navigatePracticeQuestion(q.id,'directory');
    };
    panel.append(button);
   }
   group.append(toggle,panel);
   list.append(group);
  }
  sidebar.scrollTop=oldScroll;
  // Keep the restored or newly navigated question visible without scrolling the reading pane.
  if(activeChanged&&isWide()&&!$('practiceView').hidden){
   const selected=list.querySelector('.exam-related-entry.active');
   if(selected){
    const a=sidebar.getBoundingClientRect(),b=selected.getBoundingClientRect();
    if(b.top<a.top)sidebar.scrollTop+=b.top-a.top-4;
    else if(b.bottom>a.bottom)sidebar.scrollTop+=b.bottom-a.bottom+4;
   }
  }
 }
 function onRender(question,filtered,all,module,answerState){
  if(!ready)init();
  if(!ready)return;
  const names={argument:'论证逻辑',formal:'形式逻辑',data:'资料分析'};
  $('examPageTitle').textContent=(names[module]||'专题练习')+' / 专题练习';
  $('examPageIntro').dataset.module=module;
  const at=root.ExamPractice.categoryNumber(all,question);
  $('examPageIntro').querySelector('.exam-page-caption').textContent=module==='data'||!question?'':at+' / '+root.ExamPractice.categoryTotal(all,question)+' · 按知识类别连续练习';
  directoryData={question,filtered,all,module};
  renderDirectory();
 }
 function jumpToMaterial(){
  const target=$('card')?.querySelector('.da-material');
  if(target){
   const stickyHeight=document.querySelector('header.academic-topbar')?.getBoundingClientRect().height||0;
   root.scrollTo({top:Math.max(0,root.scrollY+target.getBoundingClientRect().top-stickyHeight-12),behavior:'smooth'});
  }
 }
 root.ExamLayout={init,onRender,openLibrary,closeLibrary,isDrawerOpen:()=>drawerOpen,jumpToMaterial,isInitialized:()=>ready,isWide};
})(window);