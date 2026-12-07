/* Deterministic import: no category, answer or analysis inference. */
(function(root){
'use strict';
const modules=['argument','formal','verbal'],letters='ABCDE';
const text=v=>typeof v==='string'?v:'',newline=s=>text(s).replace(/\r\n?/g,'\n');
// Match only complete exporter lines; do not erase mentions inside teaching text.
function isExportMarker(value){
 const line=text(value).trim();
 return /^(?:#\s+)?gemini response$/i.test(line)||/^power(?:e)?d by (?:\[AI Exporter\]\(https:\/\/saveai\.net\/?\)|AI Exporter(?:\s+https:\/\/saveai\.net\/?)?)$/i.test(line);
}
function cleanAnalysis(value){
 const source=text(value),lines=newline(source).split('\n');
 if(!lines.some(isExportMarker))return source;
 return lines.filter(line=>!isExportMarker(line)).join('\n').replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g,'');
}
// Formatted verbal-analysis runs may split a single watermark across style boundaries.
function cleanAnalysisRuns(runs){
 const all=runs.map(r=>text(r.text)).join('');
 const chunks=all.match(/[^\n]*\n|[^\n]+$/g)||[];
 const remove=[];let at=0;
 for(const line of chunks){if(isExportMarker(line))remove.push([at,at+line.length]);at+=line.length}
 if(!remove.length)return runs;
 let pos=0;
 return runs.flatMap(run=>{
  const value=text(run.text);let kept='',start=pos;
  for(let i=0;i<value.length;i++)if(!remove.some(([a,b])=>start+i>=a&&start+i<b))kept+=value[i];
  pos+=value.length;return kept?[{...run,text:kept}]:[];
 });
}
function parse(raw){
 const lines=newline(raw).trim().split('\n'),marks=[];
 const option=/^[ \t]*(?:[-*•][ \t]+)?([A-EＡ-Ｅ])(?:[.．、:：)）][ \t]*|[ \t]*$|[ \t]+)(.*)$/;
 let endLine=lines.length;
 for(let i=0;i<lines.length;i++){
  if(marks.length>=2&&/^[ \t]*(?:#{1,6}[ \t]+)?(?:正确答案|参考答案|答案|参考解析|题目解析|解析)[ \t]*[:：]/.test(lines[i])){endLine=i;break}
  const m=lines[i].match(option);if(m)marks.push({index:i,letter:m[1].normalize('NFKC'),inline:m[2]});
 }
 const candidates=[],completeRuns=[];
 for(let i=0;i<marks.length;i++){
  if(marks[i].letter!=='A')continue;
  let end=i+1;while(end<marks.length&&end-i<5&&marks[end].letter===letters[end-i])end++;
  if(end-i>=2){completeRuns.push(marks.slice(i,end));if(end===marks.length)candidates.push(marks.slice(i,end));}
 }
 if(candidates.length!==1||completeRuns.length!==1)return {ok:false,message:'未能确定连续选项，请手动填写。'};
 const run=candidates[0],options=run.map((m,i)=>[m.inline,...lines.slice(m.index+1,run[i+1]?.index??endLine)].join('\n').trim());
 if(options.some(v=>!v))return {ok:false,message:'存在空选项，请手动核对。'};
 let head=lines.slice(0,run[0].index).join('\n').trim(),title='';
 const t=head.match(/^(?:题目标题|标题)[：:][ \t]*(.+)\n+/);if(t){title=t[1].trim();head=head.slice(t[0].length)}
 const askLike=s=>/(?:[？?：:]|[（(][ \t\u00a0\u3000]*[）)][。．.]?)\s*\\?\s*$/.test(s)&&!/^\s*[（(]\d+[）)]/.test(s);
 let ask='';const paragraphs=head.split(/\n[ \t]*\n+/);
 if(paragraphs.length>1&&askLike(paragraphs.at(-1))){ask=paragraphs.pop().trim().replace(/\\$/,'').trim();head=paragraphs.join('\n\n')}
 else{const parts=head.split('\n');if(parts.length>1&&askLike(parts.at(-1))){ask=parts.pop().trim().replace(/\\$/,'').trim();head=parts.join('\n')}}
 return {ok:true,title,stem:head.replace(/[\u00a0\u3000]{3,}/g,'________').trim(),ask,options,message:ask?'已拆分，请核对原文。':'提问未能单独确定，请手动拆分。'};
}
function valid(r){
 return !!(r&&modules.includes(r.module)&&typeof r.id==='string'&&new RegExp('^'+r.module+'-personal-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$').test(r.id)&&
 typeof r.category==='string'&&r.category.trim()&&r.category.length<=300&&typeof r.title==='string'&&r.title.length<=300&&
 typeof r.stem==='string'&&r.stem.trim()&&r.stem.length<=30000&&typeof r.ask==='string'&&r.ask.trim()&&r.ask.length<=5000&&
 Array.isArray(r.options)&&r.options.length>=2&&r.options.length<=5&&r.options.every(s=>typeof s==='string'&&s.trim()&&s.length<=10000)&&
 typeof r.answer==='string'&&r.answer.length===1&&letters.slice(0,r.options.length).includes(r.answer)&&typeof r.analysis==='string'&&r.analysis.length<=100000&&
 Number.isSafeInteger(r.version)&&r.version>=1&&typeof r.deleted==='boolean');
}
function toQuestion(r){return {id:r.id,category:r.category,title:r.title,stem:r.stem,ask:r.ask,options:r.options.slice(),answer:r.answer,image:'',type:'',difficulty:'',structure:'',reason:'',trap:'',analysis:{sections:[]},personalQuestion:true,personalAnalysis:r.analysis}}
const norm=s=>text(s).replace(/[\s_\u00a0\u3000]+/g,'');
function fingerprint(q){return JSON.stringify([norm(q.stem),norm(q.ask),...(q.options||[]).map(norm)])}
function isDesktop(nav,width){const ua=nav.userAgent||'';return width>=768&&!/iPhone|iPod|iPad|Android|Windows Phone|Mobile/i.test(ua)&&!(/Macintosh|MacIntel/.test(ua)&&(nav.maxTouchPoints||0)>1)}
const api={modules,letters,parse,cleanAnalysis,isExportMarker,cleanAnalysisRuns,valid,toQuestion,fingerprint,isDesktop};root.ExamPersonalImport=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
