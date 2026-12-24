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
function figureCourseNav(topic){
 if(ctx.currentModule!=='figure'||ctx.selectedTopic!==topic.id)return '';
 const practiceIds=new Set((ctx.figurePracticeQuestions||[]).map(q=>q.knowledgeNodeIds[0]));
 const row=(id,number,title,depth,practice=false)=>'<button type="button" class="kb-figure-nav-row'+(practice?' kb-figure-nav-practice':'')+'" data-figure-nav-target="'+safe(id)+'" data-depth="'+depth+'">'+(number?'<span class="kb-figure-nav-number">'+safe(number)+'</span>':'')+'<span>'+safe(title)+'</span></button>';
 const drill=(node,depth)=>practiceIds.has(node.id)?row('figure-drill-'+node.id,'',node.title+' · 专项练习',depth,true):'';
 return '<div class="kb-figure-course-nav">'+(topic.contentSections||[]).map((section,i)=>{
  const number=String(i+1),items=section.items||[],subtopics=section.subtopics||[];
  return row('kb-structured-'+section.id,number,section.title,1)+
   items.map((item,j)=>row(item.id,number+'.'+(j+1),item.title,2)+drill(item,2)).join('')+
   subtopics.map((sub,j)=>row((sub.legacySection?'kb-structured-':'kb-structured-subtopic-')+sub.id,number+'.'+(items.length+j+1),sub.title,2)+drill(sub,2)).join('')+
   drill(section,1);
 }).join('')+'</div>';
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
 nav.innerHTML=navHtml||'<div class="kb-nav-empty">没有找到知识点，试试其他关键词。</div>';
 scrollContainer.scrollTop=scroll;
 nav.querySelectorAll('[data-knowledge-section]').forEach(button=>button.onclick=()=>{
  const id=button.dataset.knowledgeSection;
  const opening=!ctx.knowledgeExpanded.has(id);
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
 nav.querySelectorAll('[data-figure-nav-target]').forEach(button=>button.onclick=()=>{
  const id=button.dataset.figureNavTarget;
  ExamKnowledgeSheet.close(false);
  const target=document.getElementById(id);
  if(!target||!$('knowledgeCard').contains(target))return;
  releaseReadingRestore();
  target.scrollIntoView({behavior:'instant',block:'start'});
 });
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
 const figureLead=ctx.currentModule==='figure'&&topic.lead?'<p class="kb-structured-intro"><strong>'+safe(topic.lead)+'</strong></p>':'';
 $('knowledgeCard').innerHTML=chapterHtml+'<h2 class="kb-heading">'+safe(topic.title)+'</h2>'+mindmapHtml+summaryHtml+figureLead+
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
 scheduleImageWarmup();
}

 return Object.freeze({renderKnowledge});
 }
 const api={create};
 root.ExamKnowledgeController=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
