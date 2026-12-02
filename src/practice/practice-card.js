/* Exam · ExamPracticeCard. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({safe,DataAnalysis}){
function renderVerbalAnalysis(analysis){
 if(Array.isArray(analysis.sections)){
  return '<div class="verbal-analysis" aria-label="我的解析">'+analysis.sections.map(section=>
   '<section><h4>'+safe(section.label)+'</h4>'+section.blocks.map(renderVerbalAnalysisBlock).join('')+'</section>'
  ).join('')+'</div>';
 }
 const sections=[['文段解析',analysis.passage],['选项分析',analysis.options]];
 return '<div class="verbal-analysis" aria-label="我的解析">'+sections.filter(([,lines])=>lines.length).map(([label,lines])=>
  '<section><h4>'+label+'</h4>'+lines.map(line=>Array.isArray(line)
   ?'<ol type="a">'+line.map(item=>'<li>'+safe(item)+'</li>').join('')+'</ol>'
   :'<p>'+safe(line)+'</p>').join('')+'</section>'
 ).join('')+'</div>';
}
function renderVerbalRuns(runs){
 return runs.map(run=>{
    let text=safe(run.text);
    if(run.bold)text='<strong>'+text+'</strong>';
    if(run.underline)text='<u>'+text+'</u>';
    if(run.italic)text='<em>'+text+'</em>';
    return text;
   }).join('');
}
function renderVerbalCell(cell){
 return Array.isArray(cell)?renderVerbalRuns(cell):safe(cell);
}
function renderVerbalAnalysisBlock(block){
 switch(block.type){
  case 'heading':
   return '<h5>'+renderVerbalRuns(block.runs)+'</h5>';
  case 'paragraph':
   return '<p>'+renderVerbalRuns(block.runs)+'</p>';
  case 'list': {
   const tag=block.ordered?'ol':'ul';
   const style=block.ordered&&block.numberStyle==='a'?' type="a"':'';
   return '<'+tag+style+'>'+block.items.map(item=>'<li>'+item.map(renderVerbalAnalysisBlock).join('')+'</li>').join('')+'</'+tag+'>';
  }
  case 'table':
   return '<div class="verbal-analysis-table"><table><thead><tr>'+block.headers.map(cell=>'<th scope="col">'+renderVerbalCell(cell)+'</th>').join('')+
    '</tr></thead><tbody>'+block.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+renderVerbalCell(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  case 'image':
   return '<figure><a href="'+safe(block.src)+'" target="_blank" rel="noopener"><img src="'+safe(block.src)+
    '" alt="'+safe(block.alt)+'" loading="lazy" decoding="async"></a></figure>';
  default:
   return '';
 }
}


 // Render the supported Markdown subset for authored question explanations.
 // Escape all text before inserting markup; never accept raw HTML.
 function renderMarkdown(source){
  const lines=source.split(/\r?\n/);
  const richInline=s=>DataAnalysis?.rich?DataAnalysis.rich(s.replace(/\$([^$\n]+)\$/g,(_m,tex)=>'\\('+tex+'\\)')):safe(s);
  const inline=s=>s.split(/(\*\*[^*]+\*\*)/g).map(t=>t.startsWith('**')&&t.endsWith('**')?'<strong>'+richInline(t.slice(2,-2))+'</strong>':richInline(t)).join('');
  const item=s=>s.match(/^(\s*)([*+-]|\d+\.)\s+(.+)$/);
  let i=0;
  function list(indent,ordered){
   const tag=ordered?'ol':'ul';let out='<'+tag+'>';
   while(i<lines.length){
    const m=item(lines[i]);if(!m||m[1].length!==indent||(/\d+\./.test(m[2]))!==ordered)break;
    i++;out+='<li>'+inline(m[3]);
    while(i<lines.length){const next=item(lines[i]);if(!next||next[1].length<=indent)break;out+=list(next[1].length,/\d+\./.test(next[2]));}
    out+='</li>';
   }
   return out+'</'+tag+'>';
  }
  const cells=s=>s.trim().replace(/^\||\|$/g,'').split('|').map(t=>inline(t.trim()));
  let out='';
  while(i<lines.length){
   const line=lines[i],m=item(line);
   if(!line.trim()){i++;continue;}
   if(/^---+$/.test(line.trim())){out+='<hr>';i++;continue;}
   const heading=line.match(/^(#{1,6})\s+(.+)$/);
   if(heading){out+='<h4>'+inline(heading[2])+'</h4>';i++;continue;}
   if(/^\s*\|/.test(line)&&/^\s*\|[\s:|-]+\|\s*$/.test(lines[i+1]||'')){
    out+='<div class="verbal-analysis-table"><table><thead><tr>'+cells(line).map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>';i+=2;
    while(i<lines.length&&/^\s*\|/.test(lines[i])){out+='<tr>'+cells(lines[i++]).map(c=>'<td>'+c+'</td>').join('')+'</tr>';}
    out+='</tbody></table></div>';continue;
   }
   if(m){out+=list(m[1].length,/\d+\./.test(m[2]));continue;}
   out+='<p>'+inline(line)+'</p>';i++;
  }
  return '<div class="verbal-analysis markdown-analysis">'+out+'</div>';
 }

 function render({q,r,position,visit,accuracyHistory,submissionCount,dataMode,verbalMode,hasTitle,material,user,sequence,ix,letters,noteText}){


const analysisExpanded=visit.expanded;
const answerKnown=q.answer!==null;
const answerPending=q.sourceIncomplete?'原图选项不全，答案待核对':'答案待核对';
const resultTitle=!answerKnown?answerPending:visit.submitted&&visit.correct?'✓ 答对了':
 visit.submitted?'✕ 答错了 · 正确答案 '+q.answer:'解析 · 正确答案 '+q.answer;
const dataStart=dataMode?'<div class="da-layout"><div class="da-material-column">'+DataAnalysis.materialHtml(material)+'</div><div class="da-question-column">':'';
const dataEnd=dataMode?'</div></div>':'';
const originalAnalysisContent=dataMode?DataAnalysis.explanationHtml(q):verbalMode?renderVerbalAnalysis(q.analysis):q.analysisFormat==='markdown'?renderMarkdown(q.reason):[
 '<p><b>逻辑结构：</b>'+safe(q.structure)+'</p>',
 '<p><b>为什么选 '+safe(q.answer)+'：</b>'+safe(q.reason)+'</p>',
 '<p><b>易错陷阱：</b>'+safe(q.trap)+'</p>',
 ...(typeof q.rule==='string'&&q.rule.trim()?['<p><b>可迁移方法：</b>'+safe(q.rule.trim())+'</p>']:[])
].join('');
// Personal overrides live in per-question progress; source JSON explanations stay untouched.
const pendingPersonalAnalysis=typeof r._pendingAnalysisReplacementNote==='string'&&r._pendingAnalysisReplacementNote.trim();
const hasPersonalAnalysis=!!pendingPersonalAnalysis||(typeof r.analysisOverride==='string'&&r.analysisOverride.length>0);
const analysisContent=pendingPersonalAnalysis?
 '<div class="personal-analysis-label">我的解析 · 等待云端锁定</div><div class="personal-analysis-body">'+safe(r._pendingAnalysisReplacementNote)+'</div>':
 hasPersonalAnalysis?'<div class="personal-analysis-label">我的解析 · 已锁定</div><div class="personal-analysis-body">'+safe(r.analysisOverride)+'</div>':
 originalAnalysisContent;

const html=`${dataStart}<div class="scratch-zone" id="scratchZone"><div class="qtop">${q.important===true?'<span class="tag important">★ 重点题</span>':''}<span class="subtle" aria-label="当前分类题目序号">${position}</span>${dataMode?'<button class="exam-material-jump" type="button" id="examJumpMaterial">↑ 查看资料</button>':''}</div>
${hasTitle?`<h2 class="title">${safe(q.title)}</h2>`:''}<div class="practice-accuracy" aria-label="本题练习统计"><span>练习 <strong>${submissionCount}</strong> 次</span><span>计入正确率 <strong>${accuracyHistory.attempts}</strong> 次</span><span>答对 <strong>${accuracyHistory.correct}</strong> 次</span><span>正确率 <strong>${accuracyHistory.rate===null?'—':accuracyHistory.rate+'%'}</strong></span></div>${dataMode?'':`<p class="label">原始题干</p><div class="stem">${safe(q.stem)}</div>`}${q.ask?`<p class="ask">${safe(q.ask)}</p>`:''}
${dataMode&&q.optionImage?`<figure class="da-option-image"><img src="${safe(q.optionImage)}" alt="${safe(q.optionImageAlt||'原题图形选项')}" decoding="async" loading="eager"></figure>`:''}
<div class="choices">${q.options.map((opt,i)=>{let l=letters[i],cls=visit.selected===l?'chosen':'';if(visit.submitted&&l===q.answer)cls+=' correct';if(visit.submitted&&visit.selected===l&&l!==q.answer)cls+=' incorrect';return `<button type="button" class="choice ${cls}" data-answer="${l}" ${visit.submitted?'disabled':''}><span class="letter">${l}</span><span>${safe(opt)}</span></button>`}).join('')}</div>
</div>
 <div class="actions row practice-actions">
   <div class="practice-action-controls"><button id="submit" class="btn primary" ${(!answerKnown||!visit.selected||visit.submitted)?'disabled':''}>提交答案</button><button id="show" class="btn" type="button" aria-expanded="${analysisExpanded}">${analysisExpanded?'收起解析':'查看解析'}</button><label class="switch muted"><input type="checkbox" id="review" ${r.review?'checked':''}> 加入待复习</label></div>
   <nav class="practice-inline-nav" aria-label="练习题目导航"><button id="prev" class="btn" ${ix===0?'disabled':''}>← 上一题</button><span class="pill" aria-label="当前分类题号">${position}</span><button id="next" class="btn" ${ix===sequence.length-1?'disabled':''}>下一题 →</button></nav>
  </div>
 ${answerKnown&&q.sourceIncomplete?'<p class="muted verbal-answer-status">原图仅显示 A–C 三项</p>':''}
 ${!answerKnown&&!analysisExpanded?`<p class="muted verbal-answer-status">${answerPending}</p>`:''}
 ${analysisExpanded?`<section class="result ${visit.submitted?(visit.correct?'good':'bad'):''}"><h3>${resultTitle}</h3>${analysisContent}<div class="result-analysis-actions"><button type="button" class="btn" id="replaceAnalysis" ${!noteText(q.id,r).trim()?'disabled':''}>${hasPersonalAnalysis?'用新笔记覆盖解析':'笔记替换解析'}</button><button id="retry" class="btn" type="button">重做本题</button></div></section>`:''}
 ${r._syncConflict?`<section class="sync-conflict"><h3>这道题在另一台设备也被修改过</h3><p>为了避免静默覆盖，请选择保留当前本机版本，或采用云端版本。</p><div class="actions"><button id="keepLocal" class="btn primary">保留本机并覆盖云端</button><button id="useCloud" class="btn">采用云端版本</button></div></section>`:''}
 <p class="label">个人复盘笔记</p><textarea id="note" class="note" maxlength="20000" placeholder="记录：我当时为什么会选错？下次怎么避免？">${safe(noteText(q.id,r))}</textarea>
 <div class="note-toolbar"><span id="noteStatus" class="muted note-status" role="status" aria-live="polite"></span><button type="button" id="saveNote" class="btn primary">${user?'保存并同步':'保存笔记'}</button></div>
${q.image?`<button class="outline" id="toggleImage">查看 / 隐藏原题截图</button><img class="shot" id="shot" alt="题目原始截图">`:``}
${dataEnd}`;

 return {html,hasPersonalAnalysis};
 }
 return Object.freeze({render,renderVerbalAnalysis,renderMarkdown});
 }
 const api={create};
 root.ExamPracticeCard=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
