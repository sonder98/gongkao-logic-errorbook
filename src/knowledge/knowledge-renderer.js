/* Pure knowledge-content HTML rendering.
 * App state and DOM event wiring stay in index.html; this module only turns
 * the existing knowledge JSON structures into markup.
 */
(function(root){
 'use strict';
 function create({safe,rich,isData}={}){
  if(typeof safe!=='function'||typeof rich!=='function'||typeof isData!=='function'){
   throw new TypeError('ExamKnowledgeRenderer requires safe, rich and isData callbacks');
  }
  function listHtml(items){
   return items?.length?'<ul class="kb-list">'+items.map(item=>'<li>'+(isData()?rich(item):safe(item))+'</li>').join('')+'</ul>':'';
  }
  function sectionHtml(title,items){
   return items?.length?'<section class="kb-article-section"><h3>'+safe(title)+'</h3>'+listHtml(items)+'</section>':'';
  }
  
  function knowledgeTableMarkup(table){
   const cells=(row,tag)=>'<tr>'+row.map(value=>'<'+tag+'>'+rich(value)+'</'+tag+'>').join('')+'</tr>';
   return '<div class="da-table-scroll kb-table-scroll"><table class="kb-formula-table"><thead>'+cells(table.headers,'th')+'</thead><tbody>'+
    table.rows.map(row=>cells(row,'td')).join('')+'</tbody></table></div>'+
    (table.note?'<p class="kb-table-note">'+rich(table.note)+'</p>':'');
  }
  function knowledgeTablesHtml(tables){
   if(!isData()||!Array.isArray(tables)||!tables.length)return '';
   return tables.map(table=>'<section class="kb-article-section"><h3>'+safe(table.title||'速查表')+'</h3>'+knowledgeTableMarkup(table)+'</section>').join('');
  }
  function structuredKnowledgeDescriptionHtml(value){
   const paragraphs=String(value??'').split(/\r?\n+/).map(part=>part.trim()).filter(Boolean);
   return paragraphs.map(part=>'<p class="kb-structured-desc">'+rich(part)+'</p>').join('');
  }
  function structuredKnowledgeDetailsHtml(item){
   return (item.description?structuredKnowledgeDescriptionHtml(item.description):'')+
    (item.list?.items?.length?
     '<div class="kb-structured-list-block">'+
     (item.list.title?'<p class="kb-structured-list-title">'+rich(item.list.title)+'</p>':'')+
     '<ul class="kb-structured-bullets">'+item.list.items.map(point=>'<li>'+rich(point)+'</li>').join('')+'</ul>'+
     (item.list.footer?'<p class="kb-structured-list-footer">'+(item.list.footerTitle?'<strong>'+rich(item.list.footerTitle)+'：</strong>':'')+rich(item.list.footer)+'</p>':'')+
     '</div>':'')+
    (item.keyPoint?'<p class="kb-structured-key-point"><strong>需要着重说明：</strong>'+rich(item.keyPoint)+'</p>':'')+
    (item.formula?'<div class="kb-structured-formula">'+rich(item.formula)+'</div>':'')+
    (item.table?knowledgeTableMarkup(item.table):'')+
    (item.example?'<p class="kb-structured-example"><strong>例：</strong>'+rich(item.example)+'</p>':'')+
    (item.workedExamples?.length?'<div class="kb-structured-worked-examples">'+item.workedExamples.map(ex=>
     '<section class="kb-structured-worked-example"><h5>'+safe(ex.title)+'</h5>'+
     (ex.description?structuredKnowledgeDescriptionHtml(ex.description):'')+
     (ex.materialImage&&/^assets\/data-analysis\/[\w./-]+\.svg$/.test(ex.materialImage)?
      '<figure class="kb-example-material"><a href="'+safe(ex.materialImage)+'" target="_blank" rel="noopener noreferrer" aria-label="查看例题完整图表"><img src="'+safe(ex.materialImage)+'" alt="'+safe(ex.materialAlt||ex.title)+'" width="1220" height="760" loading="lazy" decoding="async"></a></figure>':'')+
     (ex.formula?'<div class="kb-structured-formula">'+rich(ex.formula)+'</div>':'')+
     (ex.note?'<p class="kb-structured-caution">'+rich(ex.note)+'</p>':'')+
     '</section>').join('')+'</div>':'')+
    (item.caution?'<p class="kb-structured-caution">'+rich(item.caution)+'</p>':'');
  }
  function structuredKnowledgeTipHtml(tip){
   if(!tip?.points?.length)return '';
   return '<aside class="kb-structured-tip" aria-label="计算顺序选择提示">'+
    '<div class="kb-structured-tip-title">'+safe(tip.title||'TIP')+'</div>'+
    '<ul>'+tip.points.map(point=>'<li><strong>'+safe(point.label)+'</strong><span>'+rich(point.description)+'</span></li>').join('')+'</ul>'+
    '</aside>';
  }
  function structuredKnowledgeFlowchartHtml(flow){
   if(!flow?.first||!flow?.decision||!Array.isArray(flow.branches)||!flow.branches.length)return '';
   const node=(title,detail,kind)=>'<div class="kb-flow-node '+kind+'"><strong>'+safe(title)+'</strong>'+
    (detail?'<span>'+safe(detail)+'</span>':'')+'</div>';
   const arrow='<div class="kb-flow-arrow" aria-hidden="true">↓</div>';
   const branches=flow.branches.map(branch=>
    '<div class="kb-flow-branch"><span class="kb-flow-branch-label">'+safe(branch.condition)+'</span>'+arrow+
    node(branch.title,'','kb-flow-result')+
    (branch.steps||[]).map(step=>arrow+'<div class="kb-flow-task">'+safe(step)+'</div>').join('')+
    '</div>').join('');
   return '<div class="kb-flowchart" role="group" aria-label="拉平增长率计算顺序流程图">'+
    node(flow.first.title,flow.first.detail,'kb-flow-primary')+arrow+
    node(flow.decision.title,flow.decision.detail,'kb-flow-decision')+arrow+
    '<div class="kb-flow-branches">'+branches+'</div></div>';
  }
  function structuredKnowledgeSubitemHtml(sub, titleTag){
   return '<section class="kb-structured-subitem"><'+titleTag+'>'+safe(sub.title)+'</'+titleTag+'>'+
    structuredKnowledgeDetailsHtml(sub)+
    (sub.subitems?.length?'<div class="kb-structured-subitems kb-structured-substeps">'+
     sub.subitems.map(step=>structuredKnowledgeSubitemHtml(step,'h6')).join('')+'</div>':'')+
    '</section>';
  }
  function structuredKnowledgeItemHtml(item, nested){
   const titleTag=nested?'h5':'h4', subTag=nested?'h6':'h5';
   return '<article class="kb-structured-item"><'+titleTag+'>'+safe(item.title)+'</'+titleTag+'>'+
    structuredKnowledgeDetailsHtml(item)+
    (item.subitems?.length?'<div class="kb-structured-subitems">'+
     item.subitems.map(sub=>structuredKnowledgeSubitemHtml(sub,subTag)).join('')+'</div>':'')+
    '</article>';
  }
  function structuredKnowledgeSubtopicHtml(subtopic){
   const anchorPrefix=subtopic.legacySection?'kb-structured-':'kb-structured-subtopic-';
   return '<section class="kb-structured-subtopic" id="'+anchorPrefix+safe(subtopic.id)+'">'+
    '<h4 class="kb-structured-subtopic-heading">'+safe(subtopic.title)+'</h4>'+
    (subtopic.description?'<p class="kb-structured-subtopic-intro">'+rich(subtopic.description)+'</p>':'')+
    (subtopic.flowchart?structuredKnowledgeFlowchartHtml(subtopic.flowchart):'')+
    (subtopic.tip?structuredKnowledgeTipHtml(subtopic.tip):'')+
    (subtopic.items||[]).map(item=>structuredKnowledgeItemHtml(item,true)).join('')+
    (subtopic.subtopics||[]).map(structuredKnowledgeSubtopicHtml).join('')+
    '</section>';
  }
  function structuredKnowledgeHtml(topic){
   if(!isData()||!Array.isArray(topic.contentSections)||!topic.contentSections.length)return '';
   const sections=topic.contentSections;
   const jump='<nav class="kb-structured-jump" aria-label="本课内容">'+sections.map(section=>
    '<button type="button" data-kb-structured-jump="'+safe(section.id)+'">'+safe(section.title)+'</button>').join('')+'</nav>';
   const comparison=topic.methodComparison?'<section class="kb-article-section kb-method-comparison"><h3>'+safe(topic.methodComparison.title||'方法对比')+'</h3>'+knowledgeTableMarkup(topic.methodComparison)+'</section>':'';
   return comparison+jump+'<div class="kb-structured">'+sections.map((section,i)=>
    '<section class="kb-structured-group" id="kb-structured-'+safe(section.id)+'">'+
    '<div class="kb-structured-head"><span class="kb-structured-index">'+String(i+1).padStart(2,'0')+'</span><h3>'+safe(section.title)+'</h3></div>'+
    (section.description?'<p class="kb-structured-intro">'+rich(section.description)+'</p>':'')+
    (section.flowchart?structuredKnowledgeFlowchartHtml(section.flowchart):'')+
    (section.tip?structuredKnowledgeTipHtml(section.tip):'')+
    (section.itemsTitle?'<section class="kb-structured-subtopic" aria-label="'+safe(section.itemsTitle)+'"><h4 class="kb-structured-subtopic-heading">'+safe(section.itemsTitle)+'</h4>':'')+
    (section.items||[]).map(item=>structuredKnowledgeItemHtml(item,Boolean(section.itemsTitle))).join('')+
    (section.itemsTitle?'</section>':'')+
    (section.subtopics||[]).map(structuredKnowledgeSubtopicHtml).join('')+
    '</section>').join('')+'</div>';
  }
  return {listHtml,sectionHtml,knowledgeTablesHtml,structuredKnowledgeHtml};
 }
 const api={create};
 root.ExamKnowledgeRenderer=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
