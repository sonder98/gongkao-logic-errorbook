/* Desktop-only personal question editor with accessible, theme-matched controls. */
(function(root){
'use strict';
function create({bank,getUser,getReady,categories,allQuestions,onSaved,onLogin}){
 const P=root.ExamPersonalImport,entry=document.getElementById('personalQuestionEntry'),dialog=document.getElementById('personalQuestionDialog'),el=id=>dialog.querySelector('#'+id);
 const confirmDialog=el('pqConfirmDialog'),confirmTitle=el('pqConfirmTitle'),confirmMessage=el('pqConfirmMessage'),confirmAccept=el('pqConfirmAccept'),confirmCancel=el('pqConfirmCancel');
 let selected=null,draftId=null,busy=false,scope=null,dirty=false,token=0,closing=false,confirmResolve=null,confirmReturnFocus=null;
 const fields=['pqRaw','pqTitle','pqStem','pqAsk','pqAnalysis'],selects=new Map(),desktop=()=>P.isDesktop(navigator,innerWidth);
 function msg(s,bad=false){el('pqStatus').textContent=s;el('pqStatus').classList.toggle('bad',bad)}
 function setSelectValue(id,value){
  const s=selects.get(id);if(!s)return;
  const next=s.options.some(item=>item.value===String(value??''))?String(value??''):'';
  s.value=next;s.host.dataset.value=next;
  const selected=s.options.find(item=>item.value===next);
  s.label.textContent=selected?.label||s.placeholder;s.label.dataset.empty=selected?'false':'true';
  s.button.setAttribute('aria-label',s.ariaLabel+': '+(selected?.label||s.placeholder));
  for(const option of s.menu.children)option.setAttribute('aria-selected',String(option.dataset.value===next));
 }
 function setSelectOptions(id,items,value){
  const s=selects.get(id);if(!s)return;
  const previous=value===undefined?s.value:String(value??'');
  s.options=items.map(item=>({value:String(item.value),label:String(item.label)}));s.menu.replaceChildren();
  s.options.forEach((item,index)=>{
   const option=document.createElement('div');option.className='pq-select-option';option.id=id+'-option-'+index;option.dataset.value=item.value;option.dataset.index=String(index);option.setAttribute('role','option');option.setAttribute('aria-selected','false');option.tabIndex=-1;
   const label=document.createElement('span');label.className='pq-select-option-label';label.textContent=item.label;
   const check=document.createElement('span');check.className='pq-select-option-check';check.setAttribute('aria-hidden','true');check.innerHTML='<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8 3 3 7-7"/></svg>';
   option.append(label,check);option.addEventListener('click',()=>chooseSelect(s,index));option.addEventListener('pointermove',()=>setActive(s,index,false));s.menu.append(option);
  });
  setSelectValue(id,previous);
 }
 function setSelectDisabled(id,value){
  const s=selects.get(id);if(!s)return;s.locked=!!value;s.button.disabled=s.locked||busy;s.host.setAttribute('aria-disabled',String(s.button.disabled));
  if(s.button.disabled)closeSelect(s,false);
 }
 function setActive(s,index,focus=true){
  if(!s.options.length)return;s.active=Math.max(0,Math.min(s.options.length-1,index));
  [...s.menu.children].forEach((node,i)=>node.dataset.active=String(i===s.active));
  if(focus){const node=s.menu.children[s.active];node?.focus({preventScroll:true});node?.scrollIntoView({block:'nearest'})}
 }
 function positionSelect(s){
  const rect=s.button.getBoundingClientRect(),margin=10,gap=6,below=innerHeight-rect.bottom-margin,above=rect.top-margin;
  const down=below>=Math.min(220,above)||below>=above,space=Math.max(72,down?below:above),height=Math.min(320,space);
  const width=Math.min(rect.width,innerWidth-margin*2),left=Math.max(margin,Math.min(rect.left,innerWidth-margin-width));
  s.menu.style.left=left+'px';s.menu.style.width=width+'px';s.menu.style.maxHeight=height+'px';
  const menuHeight=Math.min(s.menu.scrollHeight,height);
  s.menu.style.top=(down?Math.min(innerHeight-margin-menuHeight,rect.bottom+gap):Math.max(margin,rect.top-gap-menuHeight))+'px';
 }
 function closeSelect(s,restore=false){
  if(!s?.open)return;s.open=false;s.menu.dataset.open='false';s.button.setAttribute('aria-expanded','false');if(restore)s.button.focus({preventScroll:true});
 }
 function closeAllSelects(){for(const s of selects.values())closeSelect(s,false)}
 function openSelect(s){
  if(s.button.disabled||!dialog.open)return;closeAllSelects();s.open=true;s.menu.dataset.open='true';s.button.setAttribute('aria-expanded','true');positionSelect(s);
  const index=Math.max(0,s.options.findIndex(item=>item.value===s.value));setActive(s,index);
 }
 function chooseSelect(s,index){
  const item=s.options[index];if(!item)return;const previous=s.value;setSelectValue(s.id,item.value);closeSelect(s,true);
  if(previous!==item.value)s.onChange?.(item.value,previous);
 }
 function setupSelect(id,placeholder,ariaLabel,onChange){
  const host=el(id);host.classList.add('pq-select');host.dataset.value='';
  const button=document.createElement('button');button.type='button';button.className='pq-select-trigger';button.setAttribute('role','combobox');button.setAttribute('aria-haspopup','listbox');button.setAttribute('aria-expanded','false');button.setAttribute('aria-label',ariaLabel);button.setAttribute('aria-controls',id+'-listbox');
  const label=document.createElement('span');label.className='pq-select-value';label.textContent=placeholder;label.dataset.empty='true';
  const chevron=document.createElement('span');chevron.className='pq-select-chevron';chevron.setAttribute('aria-hidden','true');chevron.innerHTML='<svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 7.5 5 5 5-5"/></svg>';
  button.append(label,chevron);host.append(button);
  const menu=document.createElement('div');menu.className='pq-select-menu';menu.id=id+'-listbox';menu.dataset.selectMenu=id;menu.dataset.open='false';menu.setAttribute('role','listbox');menu.setAttribute('aria-label',ariaLabel);dialog.append(menu);
  const state={id,host,button,label,menu,placeholder,ariaLabel,onChange,options:[],value:'',active:0,open:false,locked:false,typeahead:'',typeaheadTimer:null};selects.set(id,state);
  button.addEventListener('click',()=>state.open?closeSelect(state):openSelect(state));
  function keydown(event){
   const key=event.key;
   if(key==='ArrowDown'||key==='ArrowUp'){event.preventDefault();if(!state.open)openSelect(state);else setActive(state,state.active+(key==='ArrowDown'?1:-1));return}
   if(key==='Home'||key==='End'){if(state.open){event.preventDefault();setActive(state,key==='Home'?0:state.options.length-1)}return}
   if(key==='Enter'||key===' '){event.preventDefault();if(!state.open)openSelect(state);else chooseSelect(state,state.active);return}
   if(key==='Escape'&&state.open){event.preventDefault();event.stopPropagation();closeSelect(state,true);return}
   if(key==='Tab'&&state.open){closeSelect(state,true);return}
   if(key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
    state.typeahead+=key.toLocaleLowerCase();const found=state.options.findIndex(item=>item.label.toLocaleLowerCase().startsWith(state.typeahead));
    if(found>=0){if(!state.open)openSelect(state);setActive(state,found)}
    clearTimeout(state.typeaheadTimer);state.typeaheadTimer=setTimeout(()=>state.typeahead='',700);
   }
  }
  button.addEventListener('keydown',keydown);menu.addEventListener('keydown',keydown);return state;
 }
 function askConfirm(message,{title='确认操作',accept='确定',danger=false}={}){
  if(confirmDialog.open)return Promise.resolve(false);
  confirmReturnFocus=document.activeElement;confirmTitle.textContent=title;confirmMessage.textContent=message;confirmAccept.textContent=accept;confirmAccept.classList.toggle('is-danger',danger);
  return new Promise(resolve=>{confirmResolve=resolve;confirmDialog.showModal();confirmCancel.focus({preventScroll:true})});
 }
 function finishConfirm(value){if(confirmDialog.open)confirmDialog.close(value?'confirm':'cancel')}
 confirmAccept.addEventListener('click',()=>finishConfirm(true));confirmCancel.addEventListener('click',()=>finishConfirm(false));
 confirmDialog.addEventListener('cancel',event=>{event.preventDefault();finishConfirm(false)});
 confirmDialog.addEventListener('click',event=>{if(event.target===confirmDialog)finishConfirm(false)});
 confirmDialog.addEventListener('close',()=>{
  const result=confirmDialog.returnValue==='confirm',resolve=confirmResolve;confirmResolve=null;resolve?.(result);
  if(confirmReturnFocus?.isConnected)confirmReturnFocus.focus({preventScroll:true});confirmReturnFocus=null;
 });
 function fillCategories(value=''){
  const items=categories(selects.get('pqModule').value).map(v=>({value:v,label:v}));setSelectOptions('pqCategory',items,value);
 }
 function options(vals=['','','','']){
  const c=el('pqOptions');c.replaceChildren();
  vals.forEach((value,index)=>{
   const label=document.createElement('label'),span=document.createElement('span'),input=document.createElement('textarea');
   label.className='pq-option';span.textContent=P.letters[index];input.rows=2;input.value=value;input.setAttribute('aria-label','选项 '+P.letters[index]);input.maxLength=10000;input.oninput=()=>{dirty=true};label.append(span,input);c.append(label);
  });
  setSelectOptions('pqAnswer',vals.map((_,index)=>({value:P.letters[index],label:P.letters[index]})),selects.get('pqAnswer').value);
  el('pqAddOption').disabled=busy||vals.length>=5;el('pqRemoveOption').disabled=busy||vals.length<=2;
 }
 const values=()=>[...el('pqOptions').querySelectorAll('textarea')].map(input=>input.value);
 function management(){
  const items=bank.list().map(row=>({value:row.id,label:(row.deleted?'[已归档] ':'')+row.category+' · '+(row.title||row.stem).slice(0,60)}));
  setSelectOptions('pqManage',items,selected?.id||'');
 }
 function syncBusy(){
  for(const id of fields)el(id).disabled=busy;
  for(const id of selects.keys())setSelectDisabled(id,busy||(id==='pqModule'&&!!selected));
  for(const id of ['pqParse','pqAddOption','pqRemoveOption','pqSave','pqArchive','pqClose'])el(id).disabled=busy;
  el('pqAddOption').disabled=busy||values().length>=5;el('pqRemoveOption').disabled=busy||values().length<=2;
 }
 function reset(row=null){
  selected=row;draftId=row?.id||null;fields.forEach(id=>{el(id).value='';el(id).disabled=false});
  setSelectValue('pqModule',row?.module||'');setSelectDisabled('pqModule',!!row);fillCategories(row?.category||'');
  for(const [id,key] of [['pqTitle','title'],['pqStem','stem'],['pqAsk','ask'],['pqAnalysis','analysis']])el(id).value=key==='analysis'?P.cleanAnalysis(row?.[key]||''):(row?.[key]||'');
  el('pqRaw').value='';options(row?.options||['','','','']);setSelectValue('pqAnswer',row?.answer||'');
  el('pqArchive').hidden=!row;el('pqArchive').textContent=row?.deleted?'恢复题目':'归档题目';el('pqSave').textContent=row?'保存修改':'确认入库';
  management();dirty=false;msg('');syncBusy();
 }
 function syncDevice(){
  entry.hidden=!desktop();entry.disabled=!getReady();
  if(dialog.open&&(!desktop()||scope!==getUser()?.id)){token++;closeAllSelects();if(confirmDialog.open)finishConfirm(false);dialog.close();reset();scope=null}
 }
 async function open(){
  if(!desktop()||!getReady()||dialog.open)return;if(!getUser()){onLogin();return}
  scope=getUser().id;const current=++token;reset();dialog.showModal();msg('正在读取个人题库…');
  const ok=await bank.refresh(true);if(current!==token||!dialog.open)return;management();msg(ok?'':'个人题库暂时不可用：'+bank.status(),!ok);
 }
 async function requestClose(){
  if(busy||closing)return;closing=true;closeAllSelects();
  try{if(dirty&&!await askConfirm('放弃未保存的题目修改？',{title:'放弃修改？',accept:'放弃修改',danger:true}))return;dialog.close()}
  finally{closing=false}
 }
 async function save(archive=false){
  if(busy||!dialog.open||!desktop()||!getReady()||scope!==getUser()?.id)return;
  const module=selects.get('pqModule').value,category=selects.get('pqCategory').value;
  if(!selected&&!draftId&&P.modules.includes(module))draftId=module+'-personal-'+crypto.randomUUID();
  const row=archive&&selected?{...selected,deleted:!selected.deleted}:{id:draftId,module,category,title:el('pqTitle').value.trim(),stem:el('pqStem').value.trim(),ask:el('pqAsk').value.trim(),options:values().map(value=>value.trim()),answer:selects.get('pqAnswer').value,analysis:P.cleanAnalysis(el('pqAnalysis').value),deleted:selected?.deleted||false,version:selected?.version||1};
  if(!P.valid(row)||!categories(module).includes(category)){msg('请选择模块、分类，并填写完整题干、提问、选项与答案。',true);return}
  if(!archive&&allQuestions(module).some(q=>q.id!==row.id&&P.fingerprint(q)===P.fingerprint(row))&&!await askConfirm('题库中已有相同题目，仍然保存？',{title:'发现相似题目',accept:'仍然保存'}))return;
  if(archive&&!await askConfirm(row.deleted?'归档题目？练习记录与锁定解析会保留。':'恢复题目？',{title:row.deleted?'归档题目':'恢复题目',accept:row.deleted?'归档':'恢复',danger:row.deleted}))return;
  busy=true;syncBusy();msg('正在保存…');const current=token;
  try{
   const saved=await bank.save(row,selected);if(current!==token||scope!==getUser()?.id)return;
   reset(saved);management();msg(saved.deleted?'已归档':'已保存');onSaved(saved);
  }catch(error){if(current===token)msg('保存失败：'+error.message,true)}
  finally{busy=false;syncBusy()}
 }
 setupSelect('pqModule','请选择模块','所属模块',()=>{draftId=null;fillCategories();dirty=true});
 setupSelect('pqCategory','请选择分类','所属分类',()=>{dirty=true});
 setupSelect('pqAnswer','请选择答案','正确答案',()=>{dirty=true});
 setupSelect('pqManage','新建题目','个人题库',async(value)=>{
  const row=value?bank.list().find(item=>item.id===value)||null:null;
  if(dirty&&!await askConfirm('放弃未保存的题目修改？',{title:'切换题目？',accept:'放弃修改',danger:true})){setSelectValue('pqManage',selected?.id||'');return}
  reset(row);
 });
 setSelectOptions('pqModule',[{value:'argument',label:'论证逻辑'},{value:'formal',label:'形式逻辑'},{value:'verbal',label:'言语理解'}],'');
 setSelectOptions('pqCategory',[],'');setSelectOptions('pqAnswer',[],'');setSelectOptions('pqManage',[],'');
 entry.onclick=open;el('pqClose').onclick=requestClose;
 dialog.addEventListener('cancel',event=>{event.preventDefault();void requestClose()});
 dialog.addEventListener('close',()=>{token++;closeAllSelects();if(confirmDialog.open)finishConfirm(false);reset();scope=null;if(desktop())entry.focus({preventScroll:true})});
 for(const id of fields)el(id).addEventListener('input',()=>dirty=true);
 el('pqParse').onclick=()=>{
  const result=P.parse(el('pqRaw').value);if(!result.ok){msg(result.message,true);return}
  el('pqTitle').value=result.title;el('pqStem').value=result.stem;el('pqAsk').value=result.ask;options(result.options);setSelectValue('pqAnswer','');dirty=true;msg(result.message,!result.ask);
 };
 el('pqAnalysis').addEventListener('paste',event=>{
  const raw=event.clipboardData?.getData('text/plain');if(typeof raw!=='string')return;
  const cleaned=P.cleanAnalysis(raw);if(cleaned===raw)return;
  event.preventDefault();const field=el('pqAnalysis');field.setRangeText(cleaned,field.selectionStart,field.selectionEnd,'end');field.dispatchEvent(new Event('input',{bubbles:true}));
 });
 el('pqAddOption').onclick=()=>{if(values().length<5){options([...values(),'']);dirty=true}};
 el('pqRemoveOption').onclick=()=>{if(values().length>2){options(values().slice(0,-1));dirty=true}};
 el('pqSave').onclick=()=>save();el('pqArchive').onclick=()=>save(true);
 document.addEventListener('pointerdown',event=>{for(const s of selects.values())if(s.open&&!s.host.contains(event.target)&&!s.menu.contains(event.target))closeSelect(s,false)});
 dialog.addEventListener('scroll',()=>{for(const s of selects.values())if(s.open)positionSelect(s)},true);
 root.addEventListener('resize',()=>{syncDevice();for(const s of selects.values())if(s.open)positionSelect(s)});
 return {syncDevice,isOpen:()=>dialog.open};
}
root.ExamPersonalEditor={create};
})(globalThis);
