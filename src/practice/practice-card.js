/* Exam · ExamPracticeCard. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({safe,DataAnalysis}){
 const {cleanAnalysis,isExportMarker,cleanAnalysisRuns}=root.ExamPersonalImport||(typeof module==='object'&&module.exports?require('./personal-question-import.js'):null);
 const cleanText=value=>typeof value==='string'?cleanAnalysis(value):value;
 const markerOnly=value=>typeof value==='string'&&!!value.trim()&&!cleanAnalysis(value).trim();
 function cleanDeep(value){if(typeof value==='string')return cleanAnalysis(value);if(Array.isArray(value))return value.map(cleanDeep);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,cleanDeep(item)]));return value}
 function cleanDataAnalysis(q){return {...q,analysis:cleanDeep(q.analysis||{}),rule:cleanText(q.rule),longDivision:cleanText(q.longDivision)}}
function renderVerbalAnalysis(analysis){
 if(Array.isArray(analysis.sections)){
  return '<div class="verbal-analysis" aria-label="我的解析">'+analysis.sections.map(section=>
   '<section>'+(!markerOnly(section.label)?'<h4>'+safe(cleanText(section.label))+'</h4>':'')+section.blocks.map(renderVerbalAnalysisBlock).join('')+'</section>'
  ).join('')+'</div>';
 }
 const sections=[['文段解析',analysis.passage],['选项分析',analysis.options]];
 return '<div class="verbal-analysis" aria-label="我的解析">'+sections.filter(([,lines])=>lines.length).map(([label,lines])=>
  '<section><h4>'+label+'</h4>'+lines.filter(line=>!markerOnly(line)).map(line=>Array.isArray(line)
   ?'<ol type="a">'+line.filter(item=>!markerOnly(item)).map(item=>'<li>'+safe(cleanText(item))+'</li>').join('')+'</ol>'
   :'<p>'+safe(cleanText(line))+'</p>').join('')+'</section>'
 ).join('')+'</div>';
}
function renderVerbalRuns(runs){
 return cleanAnalysisRuns(runs).map(run=>{
    let text=safe(run.text);
    if(run.bold)text='<strong>'+text+'</strong>';
    if(run.underline)text='<u>'+text+'</u>';
    if(run.italic)text='<em>'+text+'</em>';
    return text;
   }).join('');
}
function renderVerbalCell(cell){
 return Array.isArray(cell)?renderVerbalRuns(cell):safe(cleanText(cell));
}
function renderVerbalAnalysisBlock(block){
 switch(block.type){
  case 'heading':
   return markerOnly(block.runs.map(r=>r.text).join(''))?'':'<h5>'+renderVerbalRuns(block.runs)+'</h5>';
  case 'paragraph':
   return markerOnly(block.runs.map(r=>r.text).join(''))?'':'<p>'+renderVerbalRuns(block.runs)+'</p>';
  case 'list': {
   const tag=block.ordered?'ol':'ul';
   const style=block.ordered&&block.numberStyle==='a'?' type="a"':'';
   return '<'+tag+style+'>'+block.items.map(item=>item.map(renderVerbalAnalysisBlock).join('')).filter(Boolean).map(body=>'<li>'+body+'</li>').join('')+'</'+tag+'>';
  }
  case 'table':
   return '<div class="verbal-analysis-table"><table><thead><tr>'+block.headers.map(cell=>'<th scope="col">'+renderVerbalCell(cell)+'</th>').join('')+
    '</tr></thead><tbody>'+block.rows.map(row=>'<tr>'+row.map(cell=>'<td>'+renderVerbalCell(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  case 'image':
   return '<figure><a href="'+safe(block.src)+'" target="_blank" rel="noopener" data-image-viewer><img src="'+safe(block.src)+
    '" alt="'+safe(block.alt)+'" loading="lazy" decoding="async"'+(root.ExamImageVariants?.attributes(block.src)||'')+'></a></figure>';
  default:
   return '';
 }
}


 // Render common Markdown safely. Raw HTML is always escaped.
 function renderMarkdown(source,preserveHeadingLevels=false,renderQuestionReference=null){
  const lines=cleanAnalysis(String(source??'')).replace(/\r\n?/g,'\n').split('\n');
  const tick=String.fromCharCode(96);
  const richInline=s=>safe(s);
  const math=(tex,display=false)=>DataAnalysis?.rich?DataAnalysis.rich((display?'\\[':'\\(')+tex+(display?'\\]':'\\)')):safe(tex);
  function inline(value){
   const held=[],literalSources=new Map();
   const hold=html=>'\u0000'+(held.push(html)-1)+'\u0000';
   let text=String(value??'').replace(/\u0000/g,'\uFFFD');
   // Tokenize code and math before emphasis: TeX underscores and asterisks are not Markdown.
   const literals=/(\x60+)([^\n]*?)\1|(?<![\\$])\$(?!\$)((?:\\.|[^\\$\n])+?)\$(?!\$)|\\\((.*?)\\\)|\\\[(.*?)\\\]/g;
   text=text.replace(literals,(raw,codeFence,code,dollarTex,parenTex,bracketTex)=>{
    literalSources.set(held.length,raw);
    return hold(codeFence?'<code>'+safe(code)+'</code>':math(dollarTex??parenTex??bracketTex));
   });
   // Never substitute rendered HTML into an attribute (e.g. math inside image alt).
   const attributeText=value=>String(value).replace(/\u0000(\d+)\u0000/g,(_m,index)=>literalSources.get(Number(index))??'');
   text=text.replace(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)(?:\s+["'][^"']*["'])?\)/gi,(_m,alt,url)=>
    hold('<a href="'+safe(attributeText(url))+'" target="_blank" rel="noopener noreferrer" data-image-viewer><img src="'+safe(attributeText(url))+'" alt="'+safe(attributeText(alt))+'" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>'));
   text=text.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g,(_m,label,url)=>{
    url=attributeText(url);
    if(!/^(https?:\/\/|mailto:)/i.test(url))return hold(safe('['+attributeText(label)+']('+url+')'));
    return hold('<a href="'+safe(url)+'" target="_blank" rel="noopener noreferrer">'+richInline(label)+'</a>');
   });
   if(renderQuestionReference)text=text.replace(/\[\[question:([A-Za-z0-9_-]+)\]\]/g,(_raw,id)=>hold(renderQuestionReference(id)));
   text=text.replace(/\*\*([^*\n]+)\*\*|__([^_\n]+)__/g,(_m,a,b)=>hold('<strong>'+richInline(a||b)+'</strong>'));
   text=text.replace(/~~([^~\n]+)~~/g,(_m,body)=>hold('<del>'+richInline(body)+'</del>'));
   text=text.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g,(_m,prefix,body)=>prefix+hold('<em>'+richInline(body)+'</em>'));
   text=text.replace(/(^|[^\w_])_([^_\n]+)_(?![\w_])/g,(_m,prefix,body)=>prefix+hold('<em>'+richInline(body)+'</em>'));
   function restore(value){
    return String(value).replace(/\u0000(\d+)\u0000/g,(_m,index)=>{
     const fragment=held[Number(index)];
     return fragment===undefined?'':restore(fragment);
    });
   }
   return restore(richInline(text));
  }
  const item=line=>line.match(/^(\s*)([-+*]|\d+[.)])\s+(.+)$/);
  const ordered=marker=>/^\d/.test(marker);
  function splitCells(value){
   let line=value.trim();if(line.startsWith('|'))line=line.slice(1);if(line.endsWith('|'))line=line.slice(0,-1);
   const result=[];let cell='';
   for(let n=0;n<line.length;n++){
    if(line[n]==='\\'&&line[n+1]==='|'){cell+='|';n++}
    else if(line[n]==='|'){result.push(cell.trim());cell=''}
    else cell+=line[n];
   }
   result.push(cell.trim());return result;
  }
  function tableDelimiter(value){
   const cells=splitCells(value);
   return value.includes('|')&&cells.length>1&&cells.every(cell=>/^:?-{3,}:?$/.test(cell.trim()));
  }
  function tableAt(index){return index+1<lines.length&&tableDelimiter(lines[index+1])&&lines[index].includes('|')}
  function displayAt(index){
   const first=lines[index].trim();
   const open=first.startsWith('$$')?'$$':first.startsWith('\\[')?'\\[':null;
   if(!open)return null;
   const close=open==='$$'?'$$':'\\]';
   const body=[first.slice(open.length)];
   for(let end=index;end<lines.length;end++){
    if(end>index)body.push(lines[end]);
    const last=body[body.length-1].trimEnd();
    if(last.endsWith(close)){
     body[body.length-1]=last.slice(0,-close.length);
     const tex=body.join('\n').trim();
     return tex?{tex,end}:null;
    }
    if(end>index&&lines[end].trim().startsWith(tick.repeat(3)))break;
   }
   return null;
  }
  function isBlockStart(index){
   const value=lines[index];
   return /^\s{0,3}#{1,6}\s+/.test(value)||/^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(value)||
    /^\s{0,3}>\s?/.test(value)||value.trim().startsWith(tick.repeat(3))||!!item(value)||tableAt(index)||!!displayAt(index);
  }
  let i=0;
  function parseList(indent,isOrdered){
   const tag=isOrdered?'ol':'ul';let html='<'+tag+'>';
   while(i<lines.length){
    const match=item(lines[i]);
    if(!match||match[1].length!==indent||ordered(match[2])!==isOrdered)break;
    i++;
    const task=match[3].match(/^\[([ xX])\]\s*(.*)$/);
    let body=task?'<span class="markdown-task" aria-label="'+(task[1].toLowerCase()==='x'?'已完成':'未完成')+'">'+(task[1].toLowerCase()==='x'?'☑':'☐')+'</span> '+inline(task[2]):inline(match[3]);
    let nested='';
    while(i<lines.length){
     if(!lines[i].trim()){
      let next=i+1;while(next<lines.length&&!lines[next].trim())next++;
      const nextItem=next<lines.length?item(lines[next]):null;
      if(nextItem&&nextItem[1].length>indent){i++;continue}
      break;
     }
     const nextItem=item(lines[i]);
     if(nextItem&&nextItem[1].length>indent){nested+=parseList(nextItem[1].length,ordered(nextItem[2]));continue}
     if(nextItem&&nextItem[1].length===indent)break;
     const leading=(lines[i].match(/^\s*/)||[''])[0].length;
     if(leading>indent){body+='<br>'+inline(lines[i].trim());i++;continue}
     break;
    }
    html+='<li>'+body+nested+'</li>';
   }
   return html+'</'+tag+'>';
  }
  let out='';
  while(i<lines.length){
   const line=lines[i],trimmed=line.trim();
   if(!trimmed){i++;continue}
   if(trimmed.startsWith(tick.repeat(3))){
    const language=trimmed.slice(3).trim().match(/^[\w+-]+/)?.[0]||'';
    i++;const code=[];
    while(i<lines.length&&!lines[i].trim().startsWith(tick.repeat(3)))code.push(lines[i++]);
    if(i<lines.length)i++;
    out+='<pre><code'+(language?' class="language-'+safe(language)+'"':'')+'>'+safe(code.join('\n'))+'</code></pre>';
    continue;
   }
   const display=displayAt(i);
   if(display){out+=math(display.tex,true);i=display.end+1;continue}
   const heading=line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
   if(heading){const level=preserveHeadingLevels?heading[1].length:4;out+='<h'+level+'>'+inline(heading[2])+'</h'+level+'>';i++;continue}
   if(/^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)){out+='<hr>';i++;continue}
   if(/^\s{0,3}>\s?/.test(line)){
    const quote=[];
    while(i<lines.length&&/^\s{0,3}>\s?/.test(lines[i]))quote.push(lines[i++].replace(/^\s{0,3}>\s?/,''));
    out+='<blockquote>'+renderMarkdown(quote.join('\n'),preserveHeadingLevels,renderQuestionReference)+'</blockquote>';continue;
   }
   if(tableAt(i)){
    const headers=splitCells(line);
    const aligns=splitCells(lines[i+1]).map(cell=>{
     const value=cell.trim();
     return value.startsWith(':')?(value.endsWith(':')?'center':'left'):(value.endsWith(':')?'right':'left');
    });
    out+='<div class="verbal-analysis-table markdown-table"><table><thead><tr>'+
     headers.map((cell,index)=>'<th scope="col" style="text-align:'+(aligns[index]||'left')+'">'+inline(cell)+'</th>').join('')+
     '</tr></thead><tbody>';
    i+=2;
    while(i<lines.length&&lines[i].includes('|')){
     const cells=splitCells(lines[i++]);
     out+='<tr>'+headers.map((_,index)=>'<td style="text-align:'+(aligns[index]||'left')+'">'+inline(cells[index]||'')+'</td>').join('')+'</tr>';
    }
    out+='</tbody></table></div>';continue;
   }
   const listMatch=item(line);
   if(listMatch){out+=parseList(listMatch[1].length,ordered(listMatch[2]));continue}
   const paragraph=[line];i++;
   while(i<lines.length&&lines[i].trim()&&!isBlockStart(i))paragraph.push(lines[i++]);
   out+='<p>'+paragraph.map(inline).join('<br>')+'</p>';
  }
  return '<div class="verbal-analysis markdown-analysis markdown-content">'+out+'</div>';
 }

 function render({q,r,position,visit,accuracyHistory,submissionCount,dataMode,verbalMode,hasTitle,material,user,sequence,ix,letters,noteText,notePreview=false,noteOpen=false}){


const analysisExpanded=visit.expanded;
const answerKnown=q.answer!==null;
const curatedImportant=q.important===true;
const isImportant=curatedImportant||r.personalImportant===true;
const answerPending=q.sourceIncomplete?'原图选项不全，答案待核对':'答案待核对';
const resultTitle=!answerKnown?answerPending:visit.submitted&&visit.correct?'✓ 答对了':
 visit.submitted?'✕ 答错了 · 正确答案 '+q.answer:'解析 · 正确答案 '+q.answer;
const dataStart=dataMode?'<div class="da-layout"><div class="da-material-column">'+DataAnalysis.materialHtml(material)+'</div><div class="da-question-column">':'';
const dataEnd=dataMode?'</div></div>':'';
const originalAnalysisContent=q.personalQuestion?(cleanAnalysis(q.personalAnalysis).trim()?renderMarkdown(q.personalAnalysis,true):'<p>暂无解析</p>'):dataMode?DataAnalysis.explanationHtml(cleanDataAnalysis(q)):verbalMode?renderVerbalAnalysis(q.analysis):q.analysisFormat==='markdown'?renderMarkdown(q.reason):[
 '<p><b>逻辑结构：</b>'+safe(cleanText(q.structure))+'</p>',
 '<p><b>为什么选 '+safe(q.answer)+'：</b>'+safe(cleanText(q.reason))+'</p>',
 '<p><b>易错陷阱：</b>'+safe(cleanText(q.trap))+'</p>',
 ...(typeof q.rule==='string'&&q.rule.trim()?['<p><b>可迁移方法：</b>'+safe(cleanAnalysis(q.rule).trim())+'</p>']:[])
].join('');
// Personal overrides live in per-question progress; source JSON explanations stay untouched.
const pendingPersonalAnalysis=typeof r._pendingAnalysisReplacementNote==='string'&&r._pendingAnalysisReplacementNote.trim();
const hasPersonalAnalysis=!!pendingPersonalAnalysis||(typeof r.analysisOverride==='string'&&r.analysisOverride.length>0);
const analysisContent=pendingPersonalAnalysis?
 '<div class="personal-analysis-label">我的解析 · 等待云端锁定</div><div class="personal-analysis-body">'+renderMarkdown(r._pendingAnalysisReplacementNote,true)+'</div>':
 hasPersonalAnalysis?'<div class="personal-analysis-label">我的解析 · 已锁定</div><div class="personal-analysis-body">'+renderMarkdown(r.analysisOverride,true)+'</div>':
 originalAnalysisContent;

const html=`${dataStart}<div class="scratch-zone" id="scratchZone"><div class="qtop">${isImportant?'<span class="tag important">★ 重点题</span>':''}<span class="subtle" aria-label="当前分类题目序号">${position}</span>${dataMode?'<button class="exam-material-jump" type="button" id="examJumpMaterial">↑ 查看资料</button>':''}</div>
${hasTitle&&(!q.personalQuestion||q.title)?`<h2 class="title">${safe(q.title)}</h2>`:''}<div class="practice-accuracy" aria-label="本题练习统计"><span>练习 <strong>${submissionCount}</strong> 次</span><span>计入正确率 <strong>${accuracyHistory.attempts}</strong> 次</span><span>答对 <strong>${accuracyHistory.correct}</strong> 次</span><span>正确率 <strong>${accuracyHistory.rate===null?'—':accuracyHistory.rate+'%'}</strong></span></div>${dataMode?'':`<div class="stem">${safe(q.stem)}</div>`}${q.ask?`<p class="ask">${safe(q.ask)}</p>`:''}
${dataMode&&q.optionImage?`<figure class="da-option-image"><img src="${safe(q.optionImage)}" alt="${safe(q.optionImageAlt||'原题图形选项')}" decoding="async" loading="eager"></figure>`:''}
<div class="choices">${q.options.map((opt,i)=>{let l=letters[i],cls=visit.selected===l?'chosen':'';if(visit.submitted&&l===q.answer)cls+=' correct';if(visit.submitted&&visit.selected===l&&l!==q.answer)cls+=' incorrect';return `<button type="button" class="choice ${cls}" data-answer="${l}" ${visit.submitted?'disabled':''}><span class="letter">${l}</span><span>${safe(opt)}</span></button>`}).join('')}</div>
</div>
 <div class="actions row practice-actions">
   <div class="practice-action-controls" role="group" aria-label="题目操作">
    <button id="submit" type="button" class="btn primary practice-icon-button practice-submit-icon" aria-label="${visit.submitted?'已提交':'提交答案'}" title="${visit.submitted?'已提交':'提交答案'}" ${(!answerKnown||!visit.selected||visit.submitted)?'disabled':''}>
     <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16.5 9"/></svg><span class="practice-action-label">${visit.submitted?'已提交':'提交'}</span>
    </button>
    <button id="show" type="button" class="btn practice-icon-button practice-analysis-icon" aria-expanded="${analysisExpanded}" aria-label="${analysisExpanded?'收起解析':'查看解析'}" title="${analysisExpanded?'收起解析':'查看解析'}">
     <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 7.5c-2-1.4-5-2-8-1.8v13.1c3-.2 6 .4 8 1.8m0-13.1c2-1.4 5-2 8-1.8v13.1c-3-.2-6 .4-8 1.8M12 7.5v13.1"/></svg>
    </button>
    <button id="mobileNoteToggle" type="button" class="btn practice-icon-button practice-note-toggle" aria-expanded="${noteOpen}" aria-label="${noteOpen?'收起个人复盘笔记':'查看个人复盘笔记'}" title="${noteOpen?'收起笔记':'看笔记'}">
     <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21zM4 5.5v15.2M8 7h8M8 11h8"/></svg><span class="practice-action-label">${noteOpen?'收起':'看笔记'}</span>
    </button>
    <label class="practice-icon-button practice-review-toggle${r.review?' is-active':''}" title="收藏 · 加入待复习">
     <input type="checkbox" id="review" aria-label="收藏（加入待复习）" ${r.review?'checked':''}>
     <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 4.5A1.5 1.5 0 0 1 8 3h8a1.5 1.5 0 0 1 1.5 1.5V21L12 17.3 6.5 21z" fill="${r.review?'currentColor':'none'}"/></svg><span class="practice-action-label">收藏</span>
    </label>
    <button type="button" id="importantToggle" class="btn practice-icon-button practice-important-toggle${isImportant?' is-active':''}" aria-label="${curatedImportant?'题库重点':r.personalImportant===true?'取消重点标记':'标记重点'}" title="${curatedImportant?'题库重点':r.personalImportant===true?'取消重点标记':'标记重点'}" aria-pressed="${isImportant}" ${curatedImportant?'disabled':''}>
     <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" fill="${isImportant?'currentColor':'none'}"/></svg><span class="practice-action-label">重点</span>
    </button>
    <button type="button" id="examMobileScratch" class="btn practice-icon-button practice-mobile-scratch scratch-fab" aria-expanded="false" aria-controls="scratchOverlay" aria-label="打开透明草稿，在当前题目上书写" title="草稿">
     <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m4 20 4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16zM14.8 6.2l3 3"/></svg><span class="practice-action-label">草稿</span>
    </button>
   </div>
   <nav class="practice-inline-nav" aria-label="练习题目导航"><button type="button" id="prev" class="practice-nav-icon" aria-label="上一题" title="上一题" ${ix===0?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 12H5m7-7-7 7 7 7"/></svg></button><span class="pill" aria-label="当前分类题号">${position}</span><button type="button" id="next" class="practice-nav-icon" aria-label="下一题" title="下一题" ${ix===sequence.length-1?'disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14m-7-7 7 7-7 7"/></svg></button></nav>
  </div>
 ${answerKnown&&q.sourceIncomplete?'<p class="muted verbal-answer-status">原图仅显示 A–C 三项</p>':''}
 ${!answerKnown&&!analysisExpanded?`<p class="muted verbal-answer-status">${answerPending}</p>`:''}
 ${analysisExpanded?`<section class="result ${visit.submitted?(visit.correct?'good':'bad'):''}"><h3>${resultTitle}</h3>${analysisContent}<div class="result-analysis-actions"><button type="button" class="btn" id="replaceAnalysis" ${!noteText(q.id,r).trim()?'disabled':''}>${hasPersonalAnalysis?'用新笔记覆盖解析':'笔记替换解析'}</button><button id="retry" class="btn" type="button">重做本题</button></div></section>`:''}
 ${r._syncConflict?`<section class="sync-conflict"><h3>这道题在另一台设备也被修改过</h3><p>为了避免静默覆盖，请选择保留当前本机版本，或采用云端版本。</p><div class="actions"><button id="keepLocal" class="btn primary">保留本机并覆盖云端</button><button id="useCloud" class="btn">采用云端版本</button></div></section>`:''}
 <section class="personal-note-panel" id="personalNotePanel" ${noteOpen?'':'hidden'}>
  <div class="personal-note-head"><p class="label">个人复盘笔记</p><button type="button" class="mobile-analysis-toggle" data-practice-action="analysis" aria-expanded="${analysisExpanded}">${analysisExpanded?'收起解析':'查看解析'}</button></div>
  <textarea id="note" class="note" maxlength="20000" placeholder="记录：我当时为什么会选错？下次怎么避免？" ${notePreview?'hidden':''}>${safe(cleanAnalysis(noteText(q.id,r)))}</textarea>
  <div id="notePreview" class="note-markdown-preview" role="region" aria-label="个人复盘笔记预览" ${notePreview?'':'hidden'}>${notePreview?(cleanAnalysis(noteText(q.id,r)).trim()?renderMarkdown(noteText(q.id,r),true):'<p class="note-preview-empty">暂无笔记内容</p>'):''}</div>
  <div class="note-toolbar"><span id="noteStatus" class="muted note-status" role="status" aria-live="polite"></span><button type="button" id="toggleNoteMode" class="btn" aria-pressed="${notePreview}">${notePreview?'编辑':'预览'}</button><button type="button" id="saveNote" class="btn primary">${user?'保存并同步':'保存笔记'}</button></div>
 </section>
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
