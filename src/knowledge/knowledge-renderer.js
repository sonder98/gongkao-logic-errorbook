/* Pure knowledge-content HTML rendering.
 * App state and DOM event wiring stay in index.html; this module only turns
 * the existing knowledge JSON structures into markup.
 */
(function(root){
 'use strict';
 function create({safe,rich,isData,isFigure=()=>false}={}){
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
   if(table.errorCurves){const comparison=knowledgeErrorCurvesMarkup(table);if(comparison)return comparison;}

   const cells=(row,tag)=>'<tr>'+row.map(value=>'<'+tag+'>'+rich(value)+'</'+tag+'>').join('')+'</tr>';
   return '<div class="da-table-scroll kb-table-scroll"><table class="kb-formula-table"><thead>'+cells(table.headers,'th')+'</thead><tbody>'+
    table.rows.map(row=>cells(row,'td')).join('')+'</tbody></table></div>'+
    (table.note?'<p class="kb-table-note">'+rich(table.note)+'</p>':'');
  }
  // The supplied table remains the source of the rules; the chart only plots its supplied sample values.
  function knowledgeErrorCurvesMarkup(table){
   const data=table.errorCurves;
   if(!Array.isArray(data?.actual)||data.actual.length<2||!data.actual.every(Number.isFinite)||
      !Array.isArray(data.computed)||data.computed.length!==3||table.rows?.length!==3||table.headers?.length!==4||
      !data.computed.every(row=>Array.isArray(row)&&row.length===data.actual.length&&row.every((v,i)=>Number.isFinite(v)&&v>=0&&(i===0||v>row[i-1]))))return '';
   const x=v=>36+v/20*218, y=v=>12+(3-v)/5*130;
   const num=v=>Number(v.toFixed(6));
   const coord=(a,b)=>num(x(a))+','+num(y(b));
   const chart=(values,i)=>{
    const samples=values.map((v,j)=>({x:v,y:num(data.actual[j]-v)}));
    const visible=samples.filter(p=>p.x<=20);
    const next=samples.find(p=>p.x>20),last=visible.at(-1);
    const points=visible.slice();
    if(last&&next&&last.x<20)points.push({x:20,y:last.y+(next.y-last.y)*(20-last.x)/(next.x-last.x)});
    const ticksY=[-2,-1,0,1,2,3].map(v=>'<line class="'+(v===0?'kb-error-zero':'kb-error-gridline')+'" x1="36" x2="254" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="29" y="'+(y(v)+4)+'" text-anchor="end">'+(v>0?'+'+v:v)+'</text>').join('');
    const ticksX=[0,5,10,15,20].map(v=>'<text x="'+x(v)+'" y="158" text-anchor="middle">'+v+'%</text>').join('');
    const path=points.length?'<polyline class="kb-error-line" data-last-x="'+points.at(-1).x+'" points="'+points.map(p=>coord(p.x,p.y)).join(' ')+'"/>':'';
    const markers=visible.map(p=>'<circle class="kb-error-dot" cx="'+num(x(p.x))+'" cy="'+num(y(p.y))+'" r="2.8" data-computed="'+p.x+'" data-error="'+p.y+'"><title>计算值 '+p.x+'%，误差 '+(p.y>0?'+':'')+p.y+' 个百分点</title></circle>').join('');
    return '<svg class="kb-error-chart" viewBox="0 0 274 168" role="img" aria-label="n = '+(i+3)+'，计算值0%至20%，准确值减计算值，误差单位为百分点">'+ticksY+ticksX+'<path class="kb-error-axis" d="M36 12V142H254"/>'+path+markers+'</svg>';
   };
   return '<div class="kb-error-comparison"><p class="kb-error-guide">横轴：计算值（%）；纵轴：准确值 − 计算值（百分点）。<br>零线上方表示估算偏小，零线下方表示估算偏大。</p><div class="kb-error-cards">'+table.rows.map((row,i)=>
    '<section class="kb-error-card kb-error-n'+(i+3)+'" aria-label="n = '+(i+3)+' 误差方向">'+
    '<div class="kb-error-card-title">n = '+(i+3)+'</div>'+chart(data.computed[i],i)+
    '<dl class="kb-error-rule">'+row.slice(1).map((value,j)=>'<div><dt>'+safe(table.headers[j+1])+'</dt><dd>'+safe(value)+'</dd></div>').join('')+'</dl></section>').join('')+
    '</div></div>'+(table.note?'<p class="kb-table-note">'+rich(table.note)+'</p>':'');
  }
  function knowledgeTablesHtml(tables){
   if(!isData()||!Array.isArray(tables)||!tables.length)return '';
   return tables.map(table=>'<section class="kb-article-section"><h3>'+safe(table.title||'速查表')+'</h3>'+knowledgeTableMarkup(table)+'</section>').join('');
  }
  function structuredKnowledgeDescriptionHtml(value){
   const paragraphs=String(value??'').split(/\r?\n+/).map(part=>part.trim()).filter(Boolean);
   return paragraphs.map(part=>'<p class="kb-structured-desc">'+rich(part)+'</p>').join('');
  }
  function figureExamplesHtml(images){
   if(!isFigure()||!Array.isArray(images))return '';
   return images.map(example=>{
    if(!/^assets\/figure\/[a-z0-9-]+\.png$/.test(example?.src)||
      !Number.isInteger(example.width)||example.width<1||!Number.isInteger(example.height)||example.height<1)return '';
    return '<figure class="kb-example-material kb-figure-example" style="--figure-image-width:'+example.width+'px"><a href="'+safe(example.src)+
     '" target="_blank" rel="noopener noreferrer" data-image-viewer aria-label="查看原题大图"><img src="'+safe(example.src)+
     '" alt="原题图" width="'+example.width+'" height="'+example.height+'" loading="lazy" decoding="async"'+(root.ExamImageVariants?.attributes(example.src,example.width)||'')+'></a>'+
     (example.caption?'<figcaption>'+safe(example.caption)+'</figcaption>':'')+'</figure>';
   }).join('');
  }
  const isFigureAnchor=value=>isFigure()&&typeof value==='string'&&/^figure-[a-z0-9-]+$/.test(value);
  function figureReferenceHtml(reference){
   if(!isFigureAnchor(reference?.anchor)||typeof reference.label!=='string'||!reference.label.trim())return '';
   return '<a class="kb-figure-reference" data-figure-reference="'+safe(reference.anchor)+'" href="#'+
    safe(reference.anchor)+'"><span aria-hidden="true">↔ </span>'+safe(reference.label)+'</a>';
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
      '<figure class="kb-example-material"><a href="'+safe(ex.materialImage)+'" target="_blank" rel="noopener noreferrer" data-image-viewer aria-label="查看例题完整图表"><img src="'+safe(ex.materialImage)+'" alt="'+safe(ex.materialAlt||ex.title)+'" width="1220" height="760" loading="lazy" decoding="async"></a></figure>':'')+
     (ex.formula?'<div class="kb-structured-formula">'+rich(ex.formula)+'</div>':'')+
     (ex.note?'<p class="kb-structured-caution">'+rich(ex.note)+'</p>':'')+
     '</section>').join('')+'</div>':'')+
    (item.caution?'<p class="kb-structured-caution">'+rich(item.caution)+'</p>':'')+
    figureReferenceHtml(item.seeAlso)+figureExamplesHtml(item.exampleImages);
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
    function decisionFlowchartHtml(flow){
    if(!flow?.start?.title||!Array.isArray(flow.steps)||!flow.steps.length)return '';
    const outcomeHtml=outcome=>
     '<div class="kb-decision-flow-result">'+
     (outcome.condition?'<span class="kb-decision-flow-result-condition">'+safe(outcome.condition)+'</span>':'')+
     '<strong>'+safe(outcome.title)+'</strong>'+
     (outcome.detail?'<small>'+safe(outcome.detail)+'</small>':'')+'</div>';
    const branchHtml=branch=>
     '<section class="kb-decision-flow-branch">'+
     '<div class="kb-decision-flow-branch-head"><span class="kb-decision-flow-condition">'+safe(branch.condition)+'</span>'+
     (branch.detail?'<p class="kb-decision-flow-branch-detail">'+safe(branch.detail)+'</p>':'')+'</div>'+
     (branch.decision?'<div class="kb-decision-flow-nested"><div class="kb-decision-flow-subdecision">'+safe(branch.decision)+
      '</div><div class="kb-decision-flow-outcomes'+(branch.outcomes?.length===1?' is-single':'')+'">'+
      (branch.outcomes||[]).map(outcomeHtml).join('')+'</div></div>':'')+
     (branch.continue?'<div class="kb-decision-flow-continue"><span>继续判断</span><strong>'+safe(branch.continue.title)+'</strong>'+
      (branch.continue.detail?'<small>'+safe(branch.continue.detail)+'</small>':'')+'</div>':'')+
     (!branch.decision&&branch.outcomes?.length?'<div class="kb-decision-flow-outcomes'+(branch.outcomes.length===1?' is-single':'')+'">'+
      branch.outcomes.map(outcomeHtml).join('')+'</div>':'')+
     '</section>';
    return '<div class="kb-decision-flow" role="group" aria-label="综合推理选工具流程图">'+
     '<div class="kb-decision-flow-start"><span>起点</span><strong>'+safe(flow.start.title)+'</strong>'+
      (flow.start.detail?'<small>'+safe(flow.start.detail)+'</small>':'')+'</div>'+
     '<div class="kb-decision-flow-connector" aria-hidden="true"><strong>↓</strong></div>'+
     flow.steps.map((step,index)=>
      '<section class="kb-decision-flow-step" data-flow-step="'+(index+1)+'">'+
       '<div class="kb-decision-flow-step-head"><span class="kb-decision-flow-step-number">'+String(index+1).padStart(2,'0')+
       '</span><strong>'+safe(step.question)+'</strong></div>'+
       '<div class="kb-decision-flow-branches">'+(step.branches||[]).map(branchHtml).join('')+'</div>'+
      '</section>'+
      (step.next?'<div class="kb-decision-flow-connector is-branch-continuation"><span>'+safe(step.next)+'</span><strong aria-hidden="true">↓</strong></div>':'')
     ).join('')+
     '</div>';
   }
  function knowledgeExampleVisualHtml(visual){
   if(!visual||!Array.isArray(visual.items)||!visual.items.length)return '';
   if(visual.type==='model-comparison'){
    return '<div class="kb-example-visual kb-model-grid" role="list" aria-label="五大题型识别与草稿画法对照">'+
     visual.items.map((item,index)=>
      '<article class="kb-model-card" role="listitem">'+
       '<div class="kb-model-card-head"><span class="kb-model-number">'+safe(item.number||String(index+1).padStart(2,'0'))+'</span><strong>'+safe(item.title)+'</strong></div>'+
       '<dl class="kb-model-fields">'+
        '<div><dt>识别</dt><dd>'+safe(item.recognize)+'</dd></div>'+
        '<div><dt>画法</dt><dd>'+safe(item.method)+'</dd></div>'+
        '<div><dt>思路</dt><dd>'+safe(item.thinking)+'</dd></div>'+
       '</dl>'+
      '</article>'
     ).join('')+'</div>';
   }
   if(visual.type==='condition-reference'){
    return '<div class="kb-example-visual kb-condition-grid" role="list" aria-label="常见表述转条件速查">'+
     visual.items.map(item=>
      '<article class="kb-condition-card" role="listitem">'+
       '<div class="kb-condition-side"><span>原表述</span><strong>'+safe(item.source)+'</strong></div>'+
       '<span class="kb-condition-arrow" aria-hidden="true">→</span>'+
       '<div class="kb-condition-side"><span>条件转换</span><strong>'+safe(item.result)+'</strong></div>'+
       (item.note?'<p class="kb-condition-note">'+safe(item.note)+'</p>':'')+
      '</article>'
     ).join('')+'</div>';
   }
   if(visual.type==='question-stop-rules'){
    return '<div class="kb-example-visual kb-stop-grid" role="list" aria-label="不同问法的停步标准">'+
     visual.items.map((item,index)=>
      '<article class="kb-stop-card" role="listitem">'+
       '<div class="kb-stop-card-head"><span class="kb-stop-index">'+String(index+1).padStart(2,'0')+'</span><strong>'+safe(item.question)+'</strong></div>'+
       '<div class="kb-stop-criterion"><span>停步标准</span><p>'+safe(item.criterion)+'</p></div>'+
      '</article>'
     ).join('')+'</div>';
   }
   return '';
  }
  const childNumber=(parent,index)=>parent?parent+'.'+(index+1):'';
  function figureHeadingAttrs(number,title){
   if(!number)return '';
   const depth=number.split('.').length;
   return (depth<=2?' data-figure-number="'+safe(number)+'"':'')+' data-figure-depth="'+depth+'" aria-label="'+safe((depth<=2?number+' ':'')+title)+'"';
  }
  function structuredKnowledgeSubitemHtml(sub, titleTag, number=''){
   const anchor=isFigureAnchor(sub.anchor||sub.id)?' id="'+safe(sub.anchor||sub.id)+'" tabindex="-1"':'';
   return '<section class="kb-structured-subitem"><'+titleTag+anchor+figureHeadingAttrs(number,sub.title)+'>'+safe(sub.title)+'</'+titleTag+'>'+
    structuredKnowledgeDetailsHtml(sub)+
    (sub.subitems?.length?'<div class="kb-structured-subitems kb-structured-substeps">'+
     sub.subitems.map((step,i)=>structuredKnowledgeSubitemHtml(step,'h6',childNumber(number,i))).join('')+'</div>':'')+
    '</section>';
  }
  function structuredKnowledgeItemHtml(item, nested, number=''){
   const titleTag=nested?'h5':'h4', subTag=nested?'h6':'h5';
   return '<article class="kb-structured-item"'+(isFigureAnchor(item.id)?' id="'+safe(item.id)+'"':'')+'><'+titleTag+figureHeadingAttrs(number,item.title)+'>'+safe(item.title)+'</'+titleTag+'>'+
    structuredKnowledgeDetailsHtml(item)+
    (item.subitems?.length?'<div class="kb-structured-subitems">'+
     item.subitems.map((sub,i)=>structuredKnowledgeSubitemHtml(sub,subTag,childNumber(number,i))).join('')+'</div>':'')+
    '</article>';
  }
  function structuredKnowledgeSubtopicHtml(subtopic, number=''){
   const anchorPrefix=subtopic.legacySection?'kb-structured-':'kb-structured-subtopic-';
   return '<section class="kb-structured-subtopic" id="'+anchorPrefix+safe(subtopic.id)+'">'+
    '<h4 class="kb-structured-subtopic-heading"'+figureHeadingAttrs(number,subtopic.title)+'>'+safe(subtopic.title)+'</h4>'+
    (subtopic.description?'<p class="kb-structured-subtopic-intro">'+rich(subtopic.description)+'</p>':'')+
    (subtopic.flowchart?structuredKnowledgeFlowchartHtml(subtopic.flowchart):'')+
    (subtopic.tip?structuredKnowledgeTipHtml(subtopic.tip):'')+
    (subtopic.items||[]).map((item,i)=>structuredKnowledgeItemHtml(item,true,childNumber(number,i))).join('')+
    (subtopic.subtopics||[]).map((child,i)=>structuredKnowledgeSubtopicHtml(child,childNumber(number,(subtopic.items||[]).length+i))).join('')+
    '</section>';
  }
  function structuredKnowledgeHtml(topic){
   if((!isData()&&!isFigure())||!Array.isArray(topic.contentSections)||!topic.contentSections.length)return '';
   const sections=topic.contentSections;
   const jump='<nav class="kb-structured-jump" aria-label="本课内容">'+sections.map(section=>
    '<button type="button" data-kb-structured-jump="'+safe(section.id)+'">'+safe(section.title)+'</button>').join('')+'</nav>';
   const comparison=topic.methodComparison?'<section class="kb-article-section kb-method-comparison"><h3>'+safe(topic.methodComparison.title||'方法对比')+'</h3>'+knowledgeTableMarkup(topic.methodComparison)+'</section>':'';
   return comparison+jump+'<div class="kb-structured'+(isFigure()?' kb-figure-lesson':'')+'">'+sections.map((section,i)=>{
    const number=isFigure()?String(i+1):'';
    const itemParent=section.itemsTitle?childNumber(number,0):number;
    return '<section class="kb-structured-group" id="kb-structured-'+safe(section.id)+'">'+
    '<div class="kb-structured-head"><span class="kb-structured-index">'+(number||String(i+1).padStart(2,'0'))+'</span><h3>'+safe(section.title)+'</h3></div>'+
    (section.description?'<p class="kb-structured-intro">'+rich(section.description)+'</p>':'')+
    (section.flowchart?structuredKnowledgeFlowchartHtml(section.flowchart):'')+
    (section.tip?structuredKnowledgeTipHtml(section.tip):'')+
    (section.itemsTitle?'<section class="kb-structured-subtopic" aria-label="'+safe(section.itemsTitle)+'"><h4 class="kb-structured-subtopic-heading"'+figureHeadingAttrs(itemParent,section.itemsTitle)+'>'+safe(section.itemsTitle)+'</h4>':'')+
    (section.items||[]).map((item,j)=>structuredKnowledgeItemHtml(item,Boolean(section.itemsTitle),childNumber(itemParent,j))).join('')+
    (section.itemsTitle?'</section>':'')+
    (section.subtopics||[]).map((child,j)=>structuredKnowledgeSubtopicHtml(child,childNumber(number,(section.itemsTitle?1:(section.items||[]).length)+j))).join('')+
    figureExamplesHtml(section.exampleImages)+
    '</section>';
   }).join('')+'</div>';
  }
  return {listHtml,sectionHtml,knowledgeTablesHtml,structuredKnowledgeHtml,decisionFlowchartHtml,knowledgeExampleVisualHtml};
 }
 const api={create};
 root.ExamKnowledgeRenderer=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
