/* Desktop-only form. User chooses module/category, answer and analysis. */
(function(root){
'use strict';
function create({bank,getUser,getReady,categories,allQuestions,onSaved,onLogin}){
 const P=root.ExamPersonalImport,entry=document.getElementById('personalQuestionEntry'),dialog=document.getElementById('personalQuestionDialog'),el=id=>dialog.querySelector('#'+id);
 let selected=null,draftId=null,busy=false,scope=null,dirty=false,token=0;
 const fields=['pqRaw','pqTitle','pqStem','pqAsk','pqModule','pqCategory','pqAnswer','pqAnalysis'],desktop=()=>P.isDesktop(navigator,innerWidth);
 function msg(s,bad=false){el('pqStatus').textContent=s;el('pqStatus').classList.toggle('bad',bad)}
 function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o}
 function fillCategories(value=''){const c=el('pqCategory');c.replaceChildren(option('','请选择分类'),...categories(el('pqModule').value).map(v=>option(v,v)));c.value=value}
 function options(vals=['','','','']){
  const c=el('pqOptions'),answer=el('pqAnswer'),old=answer.value;c.replaceChildren();
  vals.forEach((v,i)=>{const label=document.createElement('label'),span=document.createElement('span'),input=document.createElement('textarea');label.className='pq-option';span.textContent=P.letters[i];input.rows=2;input.value=v;input.setAttribute('aria-label','选项 '+P.letters[i]);input.oninput=()=>dirty=true;label.append(span,input);c.append(label)});
  answer.replaceChildren(option('','请选择答案'),...vals.map((_,i)=>option(P.letters[i],P.letters[i])));answer.value=old;
  el('pqAddOption').disabled=vals.length>=5;el('pqRemoveOption').disabled=vals.length<=2;
 }
 const values=()=>[...el('pqOptions').querySelectorAll('textarea')].map(x=>x.value);
 function management(){const m=el('pqManage');m.replaceChildren(option('','新建题目'),...bank.list().map(r=>option(r.id,(r.deleted?'[已归档] ':'')+r.category+' · '+(r.title||r.stem).slice(0,45))));m.value=selected?.id||''}
 function reset(row=null){
  selected=row;draftId=row?.id||null;fields.forEach(id=>el(id).value='');el('pqModule').value=row?.module||'';el('pqModule').disabled=!!row;fillCategories(row?.category||'');
  for(const [id,k] of [['pqTitle','title'],['pqStem','stem'],['pqAsk','ask'],['pqAnalysis','analysis']])el(id).value=k==='analysis'?P.cleanAnalysis(row?.[k]||''):(row?.[k]||'');
  options(row?.options||['','','','']);el('pqAnswer').value=row?.answer||'';el('pqArchive').hidden=!row;el('pqArchive').textContent=row?.deleted?'恢复题目':'归档题目';el('pqSave').textContent=row?'保存修改':'确认入库';el('pqManage').value=row?.id||'';dirty=false;msg('');
 }
 function syncDevice(){entry.hidden=!desktop();entry.disabled=!getReady();if(dialog.open&&(!desktop()||scope!==getUser()?.id)){token++;dialog.close();reset();scope=null}}
 async function open(){if(!desktop()||!getReady()||dialog.open)return;if(!getUser()){onLogin();return}scope=getUser().id;const t=++token;reset();management();dialog.showModal();msg('正在读取个人题库…');const ok=await bank.refresh(true);if(t!==token||!dialog.open)return;management();msg(ok?'':'个人题库暂时不可用：'+bank.status(),!ok)}
 async function save(archive=false){
  if(busy||!dialog.open||!desktop()||!getReady()||scope!==getUser()?.id)return;
  const module=el('pqModule').value,category=el('pqCategory').value;
  if(!selected&&!draftId&&P.modules.includes(module))draftId=module+'-personal-'+crypto.randomUUID();
  const row=archive&&selected?{...selected,deleted:!selected.deleted}:{id:draftId,module,category,title:el('pqTitle').value.trim(),stem:el('pqStem').value.trim(),ask:el('pqAsk').value.trim(),options:values().map(v=>v.trim()),answer:el('pqAnswer').value,analysis:P.cleanAnalysis(el('pqAnalysis').value),deleted:selected?.deleted||false,version:selected?.version||1};
  if(!P.valid(row)||!categories(module).includes(category)){msg('请选择模块、分类，并填写完整题干、提问、选项与答案。',true);return}
  if(!archive&&allQuestions(module).some(q=>q.id!==row.id&&P.fingerprint(q)===P.fingerprint(row))&&!root.confirm('题库中已有相同题目，仍然保存？'))return;
  if(archive&&!root.confirm(row.deleted?'归档题目？练习记录与锁定解析会保留。':'恢复题目？'))return;
  busy=true;for(const id of ['pqSave','pqArchive','pqManage'])el(id).disabled=true;msg('正在保存…');const t=token;
  try{const saved=await bank.save(row,selected);if(t!==token||scope!==getUser()?.id)return;reset(saved);management();msg(saved.deleted?'已归档':'已保存');onSaved(saved)}
  catch(e){if(t===token)msg('保存失败：'+e.message,true)}
  finally{busy=false;for(const id of ['pqSave','pqArchive','pqManage'])el(id).disabled=false}
 }
 entry.onclick=open;el('pqClose').onclick=()=>{if(!busy&&(!dirty||root.confirm('放弃未保存的题目修改？')))dialog.close()};
 dialog.addEventListener('cancel',e=>{if(busy||(dirty&&!root.confirm('放弃未保存的题目修改？')))e.preventDefault()});
 dialog.addEventListener('close',()=>{token++;reset();scope=null;if(desktop())entry.focus({preventScroll:true})});
 el('pqModule').onchange=()=>{draftId=null;fillCategories();dirty=true};
 el('pqManage').onchange=()=>{const id=el('pqManage').value;if(dirty&&!root.confirm('放弃未保存的题目修改？')){el('pqManage').value=selected?.id||'';return}reset(bank.list().find(r=>r.id===id)||null)};
 for(const id of fields)el(id).addEventListener('input',()=>dirty=true);
 el('pqParse').onclick=()=>{const r=P.parse(el('pqRaw').value);if(!r.ok){msg(r.message,true);return}el('pqTitle').value=r.title;el('pqStem').value=r.stem;el('pqAsk').value=r.ask;options(r.options);el('pqAnswer').value='';dirty=true;msg(r.message,!r.ask)};
 el('pqAnalysis').addEventListener('paste',event=>{const raw=event.clipboardData?.getData('text/plain');if(typeof raw!=='string')return;event.preventDefault();const field=el('pqAnalysis');field.setRangeText(P.cleanAnalysis(raw),field.selectionStart,field.selectionEnd,'end');dirty=true});
 el('pqAddOption').onclick=()=>{options([...values(),'']);dirty=true};el('pqRemoveOption').onclick=()=>{options(values().slice(0,-1));dirty=true};
 el('pqSave').onclick=()=>save();el('pqArchive').onclick=()=>save(true);
 root.addEventListener('resize',syncDevice);syncDevice();return {syncDevice,isOpen:()=>dialog.open};
}
root.ExamPersonalEditor={create};
})(globalThis);
