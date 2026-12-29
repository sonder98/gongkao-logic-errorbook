/* Exam · ExamKnowledgeController. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({ctx,$,document,safe,ExamPractice,DataAnalysis,ExamScratch,ExamKnowledgeSheet,ExamKnowledgeRenderer,devicePosition,knowledgeTopic,flushDeviceReading,releaseReadingRestore,restoreDeviceReading,updateViewHash,openKnowledge,openPractice,practiceQuestionLabel,onRendered=()=>{}}){
const isMathKnowledge=()=>ctx.currentModule==='data'||ctx.currentModule==='quantity';
 const knowledgeMarkup=ExamKnowledgeRenderer.create({
 safe,
 rich:value=>isMathKnowledge()?DataAnalysis.rich(value):safe(value),
 isData:isMathKnowledge,
 isFigure:()=>ctx.currentModule==='figure'
});
const {listHtml,sectionHtml,knowledgeTablesHtml,structuredKnowledgeHtml,decisionFlowchartHtml,knowledgeExampleVisualHtml}=knowledgeMarkup;
// Let native lazy loading handle the first viewport. Once it is ready, warm
// only upcoming diagrams in the current lesson, at low priority and one at a time.
let imageWarmTimer=0,imageWarmAbort=null;
function scheduleImageWarmup(){
 if(imageWarmTimer)root.clearTimeout(imageWarmTimer);
 imageWarmAbort?.abort();
 const card=$('knowledgeCard'),topicId=ctx.selectedTopic;
 const controller=new AbortController();imageWarmAbort=controller;
 const valid=()=>!controller.signal.aborted&&ctx.currentView==='knowledge'&&ctx.selectedTopic===topicId&&!document.hidden;
 const images=()=>Array.from(card.querySelectorAll('img')).filter(img=>{
  try {const url=new URL(img.currentSrc||img.src,document.baseURI);return url.origin===root.location.origin&&url.pathname.includes('/assets/');}
  catch(_){return false;}
 });
 root.requestAnimationFrame(()=>root.requestAnimationFrame(()=>{
  if(!valid())return;
  const first=images().find(img=>{const r=img.getBoundingClientRect();return r.bottom>0&&r.top<root.innerHeight});
  if(first){first.fetchPriority='high';first.loading='eager'}
 }));
 const connection=root.navigator?.connection;
 if(!root.navigator?.serviceWorker?.controller||connection?.saveData||/^(?:slow-2g|2g|3g)$/.test(connection?.effectiveType||''))return;
 imageWarmTimer=root.setTimeout(async()=>{
  if(!valid())return;
  const upcoming=images().filter(img=>!img.complete&&img.getBoundingClientRect().top>=root.innerHeight);
  const limit=connection?.type==='wifi'||connection?.type==='ethernet'?32:4;
  // Do not preload full original images when a smaller responsive source is
  // available: activating the existing element preserves srcset selection.
  for(const img of upcoming.slice(0,limit)){
   if(!valid())break;
   img.fetchPriority='low';img.loading='eager';
   try{await img.decode()}catch(_){}
  }
 },1500);
}
// Right-hand academic reading guide is derived from the current real lesson, never hard-coded.
function renderAcademicReadingRail(topic,position){
 const rail=$('academicReadingRail');
 if(!rail)return;
 rail.textContent='';
 if(!topic)return;
 const root=$('knowledgeCard');
 const sections=Array.from(root.querySelectorAll('.kb-structured-group,.kb-article-section'));
 const label=document.createElement('div');
 label.className='academic-rail-label';
 label.textContent='ON THIS PAGE / 本节目录';
 rail.append(label);
 const links=document.createElement('div');
 links.className='academic-rail-links';
 sections.forEach((section,index)=>{
  if(!section.id)section.id='academic-reading-section-'+index;
  const title=section.querySelector('h3')?.textContent||'知识内容';
  const button=document.createElement('button');
  button.type='button';
  button.className='academic-rail-link'+(index===0?' is-active':'');
  button.setAttribute('aria-label','跳转到 '+title);
  const count=document.createElement('span');
  count.className='academic-rail-num';
  count.textContent=String(index+1).padStart(2,'0');
  button.append(count,document.createTextNode(title));
  button.onclick=()=>{
   links.querySelectorAll('button').forEach(link=>link.classList.remove('is-active'));
   button.classList.add('is-active');
   releaseReadingRestore();
   section.scrollIntoView({behavior:'smooth',block:'start'});
  };
  links.append(button);
 });
 rail.append(links);
 const meta=document.createElement('div');
 meta.className='academic-rail-label';
 meta.textContent='当前位置';
 rail.append(meta);
 const stats=document.createElement('div');
 stats.className='academic-reading-stats';
 const total=ctx.knowledgeTopics.length;
 stats.innerHTML='<div class="academic-reading-stats-head"><span>知识点位置</span><strong>'+(position+1)+' / '+total+'</strong></div>';
 rail.append(stats);
 if(root.querySelector('.kb-related-link')){
  const related=document.createElement('button');
  related.type='button';
  related.className='academic-related-btn';
  related.textContent='前往配套真题 ↗';
  related.onclick=()=>{releaseReadingRestore();root.querySelector('.kb-footer')?.scrollIntoView({behavior:'smooth',block:'start'})};
  rail.append(related);
 }
}
// A single tree drives the sidebar, overview, search, semantic paths and jumps.
const figureExpanded=new Map();
let figureActive='',figureActiveTopic='',figureFrame=0,figureOverview=null,figureJumping=false;
const figureChildren=n=>[...(n.items||[]),...(n.subtopics||[]),...(n.subitems||[])];
function figureTree(topic){
 const practices=new Set((ctx.figurePracticeQuestions||[]).map(q=>q.knowledgeNodeIds[0]));
 const build=(node,kind,number,parents=[])=>{
  const id=node.id||node.anchor;
  const target=kind==='section'?'kb-structured-'+id:kind==='subtopic'?(node.legacySection?'kb-structured-':'kb-structured-subtopic-')+id:id;
  const entry={id,target,title:node.title,number,parents,topic:topic.id,node,children:[]};
  const children=figureChildren(node);
  entry.children=children.filter(c=>c.id||c.anchor).map(c=>build(c,(node.subtopics||[]).includes(c)?'subtopic':'item',number+'.'+(children.indexOf(c)+1),[...parents,entry]));
  if(practices.has(id))entry.practice={id:'figure-drill-'+id,target:'figure-drill-'+id,title:node.title+' · 专项练习',parents:[...parents,entry],topic:topic.id,node,children:[],practice:true,number:''};
  return entry;
 };
 return (topic.contentSections||[]).map((n,i)=>build(n,'section',String(i+1)));
}
function figureEntries(topic){
 const all=[];
 const visit=n=>{all.push(n);n.children.forEach(visit);if(n.practice)all.push(n.practice)};
 figureTree(topic).forEach(visit);return all;
}
function figureOpenSet(topic){
 if(!figureExpanded.has(topic.id))figureExpanded.set(topic.id,new Set((topic.contentSections||[]).map(n=>n.id)));
 return figureExpanded.get(topic.id);
}
function figureOwnMatch(entry,term){
 const n=entry.node;
 return [n.title,n.description,n.list?.title,...(n.list?.items||[]),...(n.exampleImages||[]).map(x=>x.caption)].some(x=>String(x||'').toLocaleLowerCase().includes(term));
}
function figureCourseNav(topic,overview=false){
 if(ctx.currentModule!=='figure'||(!overview&&!ctx.knowledgeQuery.trim()&&ctx.selectedTopic!==topic.id))return '';
 const expanded=figureOpenSet(topic),term=overview?'':ctx.knowledgeQuery.trim().toLocaleLowerCase();
 const match=n=>!term||figureOwnMatch(n,term)||n.children.some(match);
 function row(n,depth,practice=false){
  const number=n.number&&depth<=2?n.number:'';
  return '<button type="button" class="kb-figure-nav-row'+(practice?' kb-figure-nav-practice':'')+(n.target===figureActive&&topic.id===figureActiveTopic?' is-active':'')+'" data-figure-nav-target="'+safe(n.target)+'" data-figure-nav-topic="'+safe(topic.id)+'" data-depth="'+depth+'"'+(n.target===figureActive&&topic.id===figureActiveTopic?' aria-current="location"':'')+' title="'+safe([...n.parents.map(p=>p.title),n.title].join(' › '))+'">'+(number?'<span class="kb-figure-nav-number">'+safe(number)+'</span>':'')+'<span>'+safe(n.title)+'</span></button>';
 }
 function branch(n,depth){
  if(!match(n))return '';
  const has=n.children.length>0,open=overview||!!term||expanded.has(n.id);
  return '<div class="kb-figure-branch"><div class="kb-figure-branch-line">'+(has&&!overview?'<button type="button" class="kb-figure-toggle" data-figure-toggle="'+safe(n.id)+'" data-figure-nav-topic="'+safe(topic.id)+'" aria-expanded="'+open+'" aria-label="'+(open?'收起 ':'展开 ')+safe(n.title)+'">'+(open?'⌄':'›')+'</button>':'<span class="kb-figure-toggle-spacer"></span>')+row(n,depth)+'</div>'+
   (has&&open?'<div class="kb-figure-children">'+n.children.map(c=>branch(c,depth+1)).join('')+'</div>':'')+
   (n.practice&&(!term||figureOwnMatch(n,term)||n.children.some(match))?'<div class="kb-figure-practice-line">'+row(n.practice,depth,true)+'</div>':'')+'</div>';
 }
 return '<div class="kb-figure-course-nav">'+figureTree(topic).map(n=>branch(n,1)).join('')+'</div>';
}
function updateFigurePath(){
 const bar=$('knowledgeCard').querySelector('.kb-figure-path');if(!bar)return;
 const topic=knowledgeTopic(ctx.selectedTopic);if(!topic)return;
 const entry=figureEntries(topic).find(n=>n.target===figureActive);
 const trail=entry?[...entry.parents,entry]:[];
 const path=bar.querySelector('.kb-figure-path-items');
 const chapter=ctx.knowledgeCatalog.findSectionForTopic(topic.id)?.title||'';
 path.innerHTML='<span>'+safe(chapter)+'</span><span aria-hidden="true">›</span><button type="button" data-figure-path-topic="'+safe(topic.id)+'">'+safe(topic.title.replace(/^【\d+】/,''))+'</button>'+trail.map(n=>'<span aria-hidden="true">›</span><button type="button" data-figure-path-target="'+safe(n.target)+'">'+safe(n.title)+'</button>').join('');
 path.scrollLeft=path.scrollWidth;
 path.querySelectorAll('[data-figure-path-target]').forEach(button=>button.onclick=()=>jumpFigureNode(topic.id,button.dataset.figurePathTarget,true));
 path.querySelector('[data-figure-path-topic]').onclick=()=>{releaseReadingRestore();$('knowledgeCard').scrollIntoView({block:'start',behavior:'instant'})};
 const practice=entry&&[entry,...entry.parents.slice().reverse()].find(n=>n.practice)?.practice;
 const drill=bar.querySelector('[data-figure-path-drill]');drill.hidden=!practice;drill.onclick=practice?()=>jumpFigureNode(topic.id,practice.target,true):null;
 const copy=bar.querySelector('[data-figure-copy]');
 copy.onclick=async()=>{
  const url=new URL(root.location.href);url.hash='figure/knowledge/'+encodeURIComponent(topic.id)+(entry?'/'+encodeURIComponent(entry.target):'');
  try{await root.navigator.clipboard.writeText(url.href);copy.textContent='已复制';root.setTimeout(()=>{copy.textContent='复制链接'},1200)}
  catch(_){const input=bar.querySelector('input');input.hidden=false;input.value=url.href;input.select()}
 };
}
function setFigureActive(topicId,target,expand=true){
 const topic=knowledgeTopic(topicId);if(!topic)return;
 const entry=figureEntries(topic).find(n=>n.target===target);
 const changed=figureActive!==target||figureActiveTopic!==topicId;
 figureActive=target;figureActiveTopic=topicId;
 let opened=false;
 if(expand&&entry){const set=figureOpenSet(topic);for(const p of entry.parents)if(!set.has(p.id)){set.add(p.id);opened=true}}
 if(opened&&!ExamKnowledgeSheet.isOpen())renderKnowledge(true);
 else $('knowledgeNav').querySelectorAll('[data-figure-nav-target]').forEach(b=>{const active=b.dataset.figureNavTarget===target&&b.dataset.figureNavTopic===topicId;b.classList.toggle('is-active',active);if(active)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')});
 if(changed||expand)updateFigurePath();
}
// Keep bookmarks from the former black-and-white chapter working.
const movedSnakeTargets=new Map([
 ['kb-structured-figure-bw-snake','figure-different-pattern-line-details-items-2'],
 ['figure-bw-snake','figure-different-pattern-line-details-items-2'],
 ['figure-bw-snake-no-ball','figure-different-pattern-line-details-items-2-subitems-1'],
 ['figure-bw-snake-no-ball-ends','figure-different-pattern-line-details-items-2-subitems-1-subitems-1'],
 ['figure-bw-snake-no-ball-count','figure-different-pattern-line-details-items-2-subitems-1-subitems-2'],
 ['figure-bw-snake-ball','figure-different-pattern-line-details-items-2-subitems-2'],
 ['figure-bw-snake-ball-intersection','figure-bw-snake-ball-intersection'],
 ['figure-bw-snake-ball-two','figure-different-pattern-line-details-items-2-subitems-2-subitems-2']
]);
function jumpFigureNode(topicId,target,writeHash=false){
 if(topicId==='figure-black-white-strong'&&movedSnakeTargets.has(target)){
  topicId='figure-different-pattern-count';
  target=movedSnakeTargets.get(target);
  writeHash=true;
 }
 const topic=knowledgeTopic(topicId);
 if(!topic||!figureEntries(topic).some(n=>n.target===target))return false;
 figureOverview?.close();ExamKnowledgeSheet.close(false);
 if(ctx.selectedTopic!==topicId||ctx.knowledgeQuery.trim())openKnowledge(topicId,false,'figure-node');
 const el=document.getElementById(target);
 if(!el||!$('knowledgeCard').contains(el))return false;
 releaseReadingRestore();figureJumping=true;
 setFigureActive(topicId,target);
 const header=document.querySelector('header.academic-topbar')?.getBoundingClientRect().height||0;
 const bar=$('knowledgeCard').querySelector('.kb-figure-path')?.getBoundingClientRect().height||0;
 const heading=el.querySelector(':scope > .kb-structured-head h3,:scope > h4,:scope > h5,:scope > h6')||el;
 root.scrollTo({top:Math.max(0,root.scrollY+heading.getBoundingClientRect().top-header-bar-20),behavior:'instant'});
 if(writeHash)updateViewHash(target);
 root.requestAnimationFrame(()=>{figureJumping=false});
 return true;
}
function syncFigureReading(){
 if(figureFrame)return;
 figureFrame=root.requestAnimationFrame(()=>{
  figureFrame=0;
  if(figureJumping||ctx.currentModule!=='figure'||ctx.currentView!=='knowledge'||ExamKnowledgeSheet.isOpen()||figureOverview?.open)return;
  const topic=knowledgeTopic(ctx.selectedTopic);if(!topic)return;
  const header=document.querySelector('header.academic-topbar')?.getBoundingClientRect().height||0;
  const bar=$('knowledgeCard').querySelector('.kb-figure-path')?.getBoundingClientRect().height||0;
  const threshold=header+bar+34;let active='';
  for(const entry of figureEntries(topic)){
   const el=document.getElementById(entry.target);if(!el)continue;
   const heading=el.querySelector(':scope > .kb-structured-head h3,:scope > h4,:scope > h5,:scope > h6')||el;
   if(heading.getBoundingClientRect().top<=threshold)active=entry.target;
  }
  if(active!==figureActive||figureActiveTopic!==topic.id)setFigureActive(topic.id,active);
 });
}
root.addEventListener('scroll',syncFigureReading,{passive:true});
function bindFigureNavigation(host){
 host.querySelectorAll('[data-figure-nav-target]').forEach(button=>button.onclick=()=>jumpFigureNode(button.dataset.figureNavTopic,button.dataset.figureNavTarget,true));
 host.querySelectorAll('[data-figure-toggle]').forEach(button=>button.onclick=()=>{
  const topic=knowledgeTopic(button.dataset.figureNavTopic),set=figureOpenSet(topic),id=button.dataset.figureToggle;
  if(set.has(id))set.delete(id);else set.add(id);
  const render=()=>renderKnowledge(true);
  if(ExamKnowledgeSheet.isOpen())ExamKnowledgeSheet.preserveArticle(render);else render();
 });
}
let figureMap=null;
function openFigureOverview(){
 if(!figureOverview){
  figureOverview=document.createElement('dialog');figureOverview.className='kb-figure-overview';figureOverview.setAttribute('aria-label','知识导图总览');document.body.append(figureOverview);
  figureOverview.addEventListener('close',()=>{figureMap?.destroy();figureMap=null});
 }
 if(figureOverview.open)return;
 const notes=n=>[n.lead,n.description,n.list?.title,...(n.list?.items||[])].filter(v=>typeof v==='string'&&v.trim());
 const convert=e=>({key:e.target,title:e.title,topic:e.topic,target:e.target,practice:!!e.practice&&e.target.startsWith('figure-drill-')||e.target.startsWith('figure-drill-'),feature:/^特征[：:]|^都有曲线$|^生活化图形$|^规则、美观$|^独立$|^多端点$|^只有面特征$|^单一线条|^五角星|^直角三角形/.test(e.title),notes:e.target.startsWith('figure-drill-')?[]:notes(e.node),children:[...e.children.map(convert),...(e.practice?[{key:e.practice.target,title:'专项练习',topic:e.topic,target:e.practice.target,practice:true,children:[]}]:[])]});
 const tree={key:'root',title:'图形推理',children:ctx.KNOWLEDGE.sections.map((section,i)=>({key:'chapter-'+i,title:section.title,children:section.topics.map(topic=>({key:topic.id,title:topic.title,topic:topic.id,notes:notes(topic),children:figureTree(topic).map(convert)}))}))};
 ExamKnowledgeSheet.close(false);
 figureOverview.showModal();
 figureMap=root.ExamFigureMindmap.mount({host:figureOverview,tree,currentKey:figureActive||ctx.selectedTopic,onNavigate:n=>{
  if(n.target){jumpFigureNode(n.topic,n.target,true);return}
  figureOverview.close();
  openKnowledge(n.topic,true,'figure-node');
  $('knowledgeCard').scrollIntoView({block:'start',behavior:'instant'});
  setFigureActive(n.topic,'');
 }});
 figureOverview.querySelector('[data-figure-overview-close]').onclick=()=>figureOverview.close();
}
function renderKnowledge(directoryOnly=false){
 if(!ctx.KNOWLEDGE){
  $('knowledgeCount').textContent='—';
  $('knowledgeNav').textContent='知识目录加载中…';
  $('knowledgeCard').innerHTML='<div class="kb-load-state">当前模块的知识体系加载中…</div>';
  ctx.lastRenderedKnowledgeId=null;
  if(ctx.currentView==='knowledge')ExamScratch.unmount();
  onRendered();
  return;
 }
 const searching=Boolean(ctx.knowledgeQuery.trim());
 const groups=ctx.KNOWLEDGE.sections.map(section=>({section,topics:section.topics.filter(topic=>ctx.knowledgeCatalog.matches(topic,section,ctx.knowledgeQuery))}))
  .filter(g=>g.topics.length||(!searching&&ctx.currentModule==='formal'&&!g.section.topics.length));
 const allVisible=groups.flatMap(g=>g.topics);
 const figure=ctx.currentModule==='figure';
 const title=$('knowledgeSidebar').querySelector('.kb-aside-top strong');
 if(title)title.textContent=figure?'知识导图':'知识目录';
 $('knowledgeSearch').placeholder=figure?'搜索图形特征、考点…':'搜索知识点、规则、关键词…';
 const emptyExpanded=!searching&&ctx.currentModule==='formal'&&ctx.KNOWLEDGE.sections.find(s=>!s.topics.length&&ctx.knowledgeExpanded.has(s.id));
 if(!directoryOnly){
  if(emptyExpanded)ctx.selectedTopic=null;
  else if(!allVisible.some(topic=>topic.id===ctx.selectedTopic))ctx.selectedTopic=allVisible[0]?.id||null;
 }
 $('knowledgeCount').textContent=allVisible.length+' / '+ctx.knowledgeTopics.length;
 let lastChapter='',navHtml='';
 if(ctx.currentModule==='quantity'){
   navHtml='<div class="kb-topic-list">'+allVisible.map(topic=>'<button type="button" class="kb-nav-item '+(ctx.selectedTopic===topic.id?'current':'')+'" data-knowledge-topic="'+safe(topic.id)+'" title="'+safe(topic.title)+'" aria-current="'+(ctx.selectedTopic===topic.id?'true':'false')+'"><span>'+safe(topic.title)+'</span></button>').join('')+'</div>';
   if(!allVisible.length)navHtml='';
  }else for(const {section,topics} of groups){
  const flatChapter=ctx.currentModule==='data'||ctx.currentModule==='figure';
  if(!flatChapter&&lastChapter!==section.chapter){
   navHtml+='<div class="kb-chapter">'+safe(section.chapter)+'</div>';
   lastChapter=section.chapter;
  }
  const sectionLabel=flatChapter?section.chapter:section.title;
  const chapterClass=flatChapter?' kb-data-chapter':'';
  const expanded=searching||ctx.knowledgeExpanded.has(section.id);
  if(searching){
   navHtml+='<div class="kb-group kb-group-search'+chapterClass+'"><span class="kb-group-title">'+safe(sectionLabel)+'</span><span class="kb-group-count">'+topics.length+' 项</span></div>';
  }else{
   navHtml+='<button type="button" class="kb-group'+chapterClass+'" data-knowledge-section="'+safe(section.id)+'" aria-expanded="'+expanded+'" title="'+safe(sectionLabel)+'"><span class="kb-group-chevron" aria-hidden="true">›</span><span class="kb-group-title">'+safe(sectionLabel)+'</span><span class="kb-group-count">'+section.topics.length+' 项</span></button>';
  }
  if(expanded){
   navHtml+='<div class="kb-topic-list">';
   for(const topic of topics){
    navHtml+='<button type="button" class="kb-nav-item '+(ctx.selectedTopic===topic.id?'current':'')+'" data-knowledge-topic="'+safe(topic.id)+'" title="'+safe(topic.title)+'" aria-current="'+(ctx.selectedTopic===topic.id?'true':'false')+'"><span>'+safe(topic.title)+'</span></button>';
    navHtml+=figureCourseNav(topic);
   }
   navHtml+='</div>';
  }
 }
 const nav=$('knowledgeNav');
 // The inline sidebar is the only scroll owner; the phone sheet keeps its list scrollable.
 const sidebar=$('knowledgeSidebar'),sheetContent=$('knowledgeSheetContent');
 const scrollContainer=sheetContent.contains(sidebar)?nav:sidebar;
 const scroll=scrollContainer.scrollTop;
 nav.classList.toggle('kb-figure-directory',figure);
 nav.innerHTML=(figure?'<button type="button" class="kb-figure-overview-open" data-figure-overview-open>打开思维导图 <span aria-hidden="true">↗</span></button>':'')+(navHtml||'<div class="kb-nav-empty">没有找到知识点，试试其他关键词。</div>');
 nav.querySelector('[data-figure-overview-open]')?.addEventListener('click',openFigureOverview);
 scrollContainer.scrollTop=scroll;
 nav.querySelectorAll('[data-knowledge-section]').forEach(button=>button.onclick=()=>{
  const id=button.dataset.knowledgeSection;
  const opening=!ctx.knowledgeExpanded.has(id);
  if(figure){
   if(opening)ctx.knowledgeExpanded.add(id);else ctx.knowledgeExpanded.delete(id);
   const render=()=>renderKnowledge(true);
   if(ExamKnowledgeSheet.isOpen())ExamKnowledgeSheet.preserveArticle(render);else render();
   return;
  }
  if(ExamKnowledgeSheet.isOpen()){
   if(opening)ctx.knowledgeExpanded.add(id);else ctx.knowledgeExpanded.delete(id);
   ExamKnowledgeSheet.preserveArticle(()=>renderKnowledge(true));
   return;
  }
  const group=ctx.KNOWLEDGE.sections.find(section=>section.id===id);
  const target=opening?group?.topics[0]?.id:null;
  if(ctx.currentView==='knowledge'&&target&&target!==ctx.selectedTopic)flushDeviceReading();
  if(opening&&target!==ctx.selectedTopic)releaseReadingRestore();
  ctx.knowledgeExpanded=opening?new Set([id]):new Set();
  if(opening){
   if(target)ctx.selectedTopic=target;
   else if(ctx.currentModule==='formal')ctx.selectedTopic=null;
  }
  renderKnowledge();
  if(opening&&ctx.currentView==='knowledge'){
   updateViewHash();
   const saved=target?devicePosition.readingFor(ctx.currentModule,target):null;
   if(saved?.reading)restoreDeviceReading(saved);
   else if(target)$('knowledgeCard').scrollIntoView({block:'start',behavior:'instant'});
  }
 });
 nav.querySelectorAll('[data-knowledge-topic]').forEach(button=>button.onclick=()=>openKnowledge(button.dataset.knowledgeTopic));
 if(figure)bindFigureNavigation(nav);
 if(directoryOnly)return;
 const topic=knowledgeTopic(ctx.selectedTopic);
 if(!topic){
  const emptySection=ctx.currentModule==='formal'&&!searching&&ctx.KNOWLEDGE.sections.find(s=>!s.topics.length&&ctx.knowledgeExpanded.has(s.id));
  $('knowledgeCard').innerHTML='<div class="kb-load-state">'+(emptySection?'暂无内容':'没有符合条件的知识点，请调整搜索词。')+'</div>';
  ctx.lastRenderedKnowledgeId=null;
  if(ctx.currentView==='knowledge')ExamScratch.unmount();
  onRendered();
  return;
 }
 const methods=(topic.strengthen?.length||topic.weaken?.length)?'<div class="kb-two-cols">'+
  (topic.strengthen?.length?'<section class="kb-method"><h3>＋ 加强方向</h3>'+listHtml(topic.strengthen)+'</section>':'')+
  (topic.weaken?.length?'<section class="kb-method weak"><h3>－ 削弱方向</h3>'+listHtml(topic.weaken)+'</section>':'')+
  '</div>':'';
 const examples=topic.examples?.length?'<section class="kb-article-section"><h3>典型例子</h3>'+
  topic.examples.map(ex=>{
   const content=ex.flowchart?decisionFlowchartHtml(ex.flowchart):
    (ex.visual?knowledgeExampleVisualHtml(ex.visual):
     (ex.body?'<p>'+(isMathKnowledge()?DataAnalysis.rich(ex.body):safe(ex.body))+'</p>':''));
   return '<div class="kb-example"><strong>'+safe(ex.title)+'</strong>'+content+'</div>';
  }).join('')+'</section>':'';
 const topicIndex=ctx.knowledgeTopics.findIndex(item=>item.id===topic.id);
 const previousTopic=ctx.knowledgeTopics[topicIndex-1]||null;
 const nextTopic=ctx.knowledgeTopics[topicIndex+1]||null;
 const knowledgeFooterNav='<nav class="footer-nav kb-footer-nav" aria-label="知识点顺序导航">'+
  '<button type="button" class="btn" data-kb-prev="'+safe(previousTopic?.id||'')+'" title="'+safe(previousTopic?.title||'已经是第一节')+'" '+(previousTopic?'':'disabled')+'>← 上一节</button>'+
  '<span class="pill" aria-label="当前知识点序号">'+(topicIndex+1)+' / '+ctx.knowledgeTopics.length+'</span>'+
  '<button type="button" class="btn" data-kb-next="'+safe(nextTopic?.id||'')+'" title="'+safe(nextTopic?.title||'已经是最后一节')+'" '+(nextTopic?'':'disabled')+'>下一节 →</button>'+
  '</nav>';
 const mindmapHtml=(ctx.currentModule==='data'&&topic.mindmapImage)?'<figure class="kb-lesson-mindmap"><a href="'+safe(topic.mindmapImage)+'" target="_blank" rel="noopener noreferrer" data-image-viewer aria-label="查看第6课拉平增长率思维导图大图"><img src="'+safe(topic.mindmapImage)+'" alt="第6课拉平增长率思维导图：基期比、基期比较、增量比较、基期和差四大知识分支及公式、计算方法" width="1440" height="1120" decoding="async" loading="eager"></a></figure>':'';
 const related=ExamPractice.catalogOrder(ctx.orderedQuestions?ctx.orderedQuestions():ctx.QUESTIONS).filter(q=>(topic.questionIds||[]).includes(q.id));
 const relatedHtml=related.length?'<section class="kb-footer"><div class="kb-breadcrumb">配套真题 · '+related.length+' 道</div><div class="kb-related-list">'+
   related.map(q=>'<button type="button" class="kb-related-link" data-open-question="'+safe(q.id)+'"><span>'+safe(practiceQuestionLabel(q))+'</span><span class="kb-related-sub" aria-hidden="true">→</span></button>').join('')+
   '</div></section>':'';
 const summaryHtml=topic.summary==='暂无内容'?'<div class="kb-load-state">暂无内容</div>':topic.summary?.trim()?'<details class="kb-summary-disclosure"><summary>课程概述</summary><p class="kb-summary">'+(isMathKnowledge()?DataAnalysis.rich(topic.summary):safe(topic.summary))+'</p></details>':'';
 const figureChapter=ctx.currentModule==='figure'?ctx.knowledgeCatalog.findSectionForTopic(topic.id)?.title:'';
 const chapterHtml=figureChapter?'<p class="kb-breadcrumb">'+safe(figureChapter)+'</p>':'';
 if(figureActiveTopic!==topic.id){figureActive='';figureActiveTopic=topic.id}
 const figurePath=figure?'<div class="kb-figure-path"><div class="kb-figure-path-items" aria-label="当前知识路径"></div><div class="kb-figure-path-actions"><button type="button" data-figure-path-drill hidden>练习</button><button type="button" data-figure-copy>复制链接</button></div><input hidden readonly aria-label="知识点链接"></div>':'';
 const figureLead=ctx.currentModule==='figure'&&topic.lead?'<p class="kb-structured-intro"><strong>'+safe(topic.lead)+'</strong></p>':'';
 $('knowledgeCard').innerHTML=chapterHtml+'<h2 class="kb-heading">'+safe(topic.title)+'</h2>'+mindmapHtml+summaryHtml+figurePath+figureLead+
  (topic.contentSections?.length?structuredKnowledgeHtml(topic):
   sectionHtml('快速识别',topic.recognize)+sectionHtml('结构与核心规则',topic.patterns)+
   knowledgeTablesHtml(topic.tables)+methods+sectionHtml('常见陷阱',topic.pitfalls)+examples)+
  relatedHtml+knowledgeFooterNav;
 if(isMathKnowledge())DataAnalysis.renderMath($('knowledgeCard'));
 $('knowledgeCard').querySelectorAll('[data-kb-structured-jump]').forEach(button=>button.onclick=()=>{
  const section=$('knowledgeCard').querySelector('#kb-structured-'+button.dataset.kbStructuredJump);
  if(section){releaseReadingRestore();section.scrollIntoView({behavior:'smooth',block:'start'})}
 });
 $('knowledgeCard').querySelectorAll('[data-figure-reference]').forEach(link=>link.onclick=event=>{
  const target=document.getElementById(link.dataset.figureReference);
  if(!target||!$('knowledgeCard').contains(target))return;
  event.preventDefault();
  releaseReadingRestore();
  target.focus({preventScroll:true});
  target.scrollIntoView({behavior:'instant',block:'center'});
 });
 $('knowledgeCard').querySelectorAll('[data-open-question]').forEach(button=>button.onclick=()=>openPractice(button.dataset.openQuestion));
 const previousButton=$('knowledgeCard').querySelector('[data-kb-prev]');
 const nextButton=$('knowledgeCard').querySelector('[data-kb-next]');
 if(previousTopic)previousButton.onclick=()=>openKnowledge(previousTopic.id,true);
 if(nextTopic)nextButton.onclick=()=>openKnowledge(nextTopic.id,true);
 const item=Array.from(nav.querySelectorAll('[data-knowledge-topic]')).find(el=>el.dataset.knowledgeTopic===ctx.selectedTopic);
 if(item){
  const rect=item.getBoundingClientRect(),area=scrollContainer.getBoundingClientRect();
  if(rect.top<area.top)scrollContainer.scrollTop-=area.top-rect.top+4;
  else if(rect.bottom>area.bottom)scrollContainer.scrollTop+=rect.bottom-area.bottom+4;
 }
 renderAcademicReadingRail(topic,topicIndex);
 ctx.lastRenderedKnowledgeId=topic.id;
 if(ctx.currentView==='knowledge')ExamScratch.mount(topic.id,ctx.user?.id||'guest',{kind:'knowledge',module:ctx.currentModule});
 onRendered();
 if(figure){updateFigurePath();syncFigureReading()}
 scheduleImageWarmup();
}

 return Object.freeze({renderKnowledge,jumpFigureNode});
 }
 const api={create};
 root.ExamKnowledgeController=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
