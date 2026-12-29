/* Personal practice comments: category workspace, inline question references and versioned sync. */
(function(root){
 'use strict';
 const PREFIX='exam_practice_comments_v1:';
 const DRAFT_PREFIX='exam_practice_comment_draft_v1:';
 const MODULE_NAMES={argument:'论证逻辑',formal:'形式逻辑',data:'资料分析',verbal:'言语理解'};
 const REF_TOKEN=/\[\[question:([A-Za-z0-9_-]+)\]\]/g;
 function create({getUser,getClient,getQuestions,getQuestionLabel,getCommentCategory,renderMarkdown,renderMath,onNavigate,storage=localStorage}){
  const d=document,w=window,host=d.getElementById('practiceCommentsRail');
  const view=d.getElementById('practiceView');
  const panel=el('section','pc-panel');
  panel.setAttribute('aria-label','题目评论工作区');
  host?.append(panel);
  let owner=getUser()?.id||'guest',browseQuestion=null,browseModule='',browseCategory='',browseQuestions=[];
  let scopeModule='',scopeCategory='',scopeQuestions=[],key='',rows=[],editor=null,opened=false;
  let status='',busy=false,again=false,editorField=null,savedRange=null,picker=null;
  const prefetchedScopes=new Set();
  function el(tag,cls,value){
   const item=d.createElement(tag);
   if(cls)item.className=cls;
   if(value!==undefined)item.textContent=value;
   return item;
  }
  function button(label,fn,cls){
   const item=el('button',cls||'pc-button',label);item.type='button';item.addEventListener('click',fn);return item;
  }
  function scopeKey(uid,module,category){return PREFIX+JSON.stringify([uid,module,category])}
  function draftKey(uid){return DRAFT_PREFIX+uid}
  function readScope(k){
   try{const value=JSON.parse(storage.getItem(k)||'[]');return Array.isArray(value)?value:[]}catch{return []}
  }
  function writeScope(k,next){
   try{storage.setItem(k,JSON.stringify(next));if(k===key)rows=next;return true}
   catch(error){setStatus('本机保存失败，请保留当前内容并重试');return false}
  }
  function setStatus(value){
   status=value;
   const target=panel.querySelector('.pc-status');if(target)target.textContent=value;
  }
  function escapeHtml(value){
   return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
  }
  function labelForQuestion(q,questions){
   return q?getQuestionLabel(q,questions||scopeQuestions):'题目已不存在';
  }
  function categoryForQuestion(q,module){return q?String(getCommentCategory(q,module)||q.category||'其他'):''}
  function questionById(id){return scopeQuestions.find(q=>q.id===id)||null}
  function refreshScopeQuestions(){
   if(!scopeModule)return;
   const next=getQuestions(scopeModule)||[];
   const changed=next.length!==scopeQuestions.length||next.some((q,i)=>q!==scopeQuestions[i]);
   scopeQuestions=next;
   for(const ref of panel.querySelectorAll('[data-practice-question-ref]')){
    const q=questionById(ref.dataset.practiceQuestionRef);
    if(q){
     const label=labelForQuestion(q,scopeQuestions);
     if(ref.textContent!==label)ref.textContent=label;
    }
   }
   if(changed&&picker?.isConnected&&!picker.hidden){
    picker.querySelector('.pc-picker-search')?.dispatchEvent(new w.Event('input'));
   }
  }
  function referenceMeta(id,refs){
   const saved=(refs||[]).find(item=>item.question_id===id);
   const question=questionById(id);
   return {
    question_id:id,
    module:saved?.module||scopeModule,
    label:question?labelForQuestion(question,scopeQuestions):(saved?.label||'原题已不存在')
   };
  }
  function normalizeRefs(refs){
   const result=[],seen=new Set();
   for(const ref of Array.isArray(refs)?refs:[]){
    if(!ref||typeof ref.question_id!=='string'||seen.has(ref.question_id))continue;
    seen.add(ref.question_id);
    result.push({question_id:ref.question_id,module:ref.module||scopeModule,label:String(ref.label||'原题已不存在').slice(0,500)});
   }
   return result;
  }
  function readDraft(uid=owner){
   try{
    const draft=JSON.parse(storage.getItem(draftKey(uid))||'null');
    if(!draft||!draft.question_id||!draft.module||!draft.category||typeof draft.markdown!=='string')return null;
    return draft;
   }catch{return null}
  }
  function persistDraft(){
   if(!editor)return;
   const draft={
    question_id:editor.id,module:editor.module,category:editor.category,
    version:editor.version,created_at:editor.created_at||null,
    markdown:editor.markdown,references:normalizeRefs(editor.references)
   };
   try{storage.setItem(draftKey(owner),JSON.stringify(draft))}
   catch(error){setStatus('草稿暂存失败，请先复制评论内容')}
  }
  function clearDraft(){try{storage.removeItem(draftKey(owner))}catch{}}
  function loadScope(module,category,questions){
   scopeModule=module;scopeCategory=category;scopeQuestions=questions||getQuestions(module)||[];
   key=scopeKey(owner,module,category);rows=readScope(key);
   status=owner==='guest'?'本机评论':'';
  }
  function restoreDraft(){
   const draft=readDraft();if(!draft)return false;
   scopeModule=draft.module;scopeCategory=draft.category;
   scopeQuestions=getQuestions(draft.module)||[];
   key=scopeKey(owner,scopeModule,scopeCategory);rows=readScope(key);
   editor={
    id:draft.question_id,module:draft.module,category:draft.category,
    version:Number(draft.version)||0,created_at:draft.created_at||null,
    markdown:draft.markdown,references:normalizeRefs(draft.references),preview:false
   };
   status='未发布草稿已恢复';return true;
  }
  function currentRows(){return rows.filter(row=>!row.deleted||row.conflict)}
  function updateToggle(){
   const toggle=d.getElementById('practiceCommentsToggle');
   if(!toggle)return;
   const count=opened?currentRows().length:readScope(scopeKey(owner,browseModule,browseCategory||'')).filter(row=>!row.deleted).length;
   const label=toggle.querySelector('.practice-comments-toggle-label');
   if(label)label.textContent='评论'+(count?' · '+count:'');
   else toggle.textContent='评论'+(count?' · '+count:'');
   toggle.setAttribute('aria-expanded',String(opened));
   toggle.setAttribute('aria-label',count?'题目评论，共 '+count+' 条':'查看当前目录评论');
   toggle.hidden=!browseQuestion;
   toggle.title=opened?'评论工作区：'+scopeCategory:(browseQuestion?'查看「'+browseCategory+'」下的题目评论':'当前没有可评论的题目');
  }
  function setOpen(value){
   opened=Boolean(value);
   if(host)host.hidden=!opened;
   view?.classList.toggle('practice-comments-open',opened);
   updateToggle();
  }
  function updateBrowse(){
   const add=panel.querySelector('.pc-add-comment');
   if(add)add.hidden=Boolean(editor);
   const switcher=panel.querySelector('.pc-switch-scope');
   if(switcher)switcher.hidden=Boolean(editor)||!browseQuestion||browseModule===scopeModule&&browseCategory===scopeCategory;
  }
  function openScopeForBrowse(){
   if(!browseQuestion)return;
   loadScope(browseModule,browseCategory,browseQuestions);
  }
  function togglePanel(){
   if(opened){setOpen(false);return}
   const hadEditor=Boolean(editor);
   if(!editor){
    if(!restoreDraft())openScopeForBrowse();
   }else if(!key){
    loadScope(editor.module,editor.category,getQuestions(editor.module)||[]);
   }
   if(!scopeModule&&browseQuestion)openScopeForBrowse();
   setOpen(true);
   if(hadEditor&&panel.childElementCount){refreshScopeQuestions();updateBrowse()}else paintPanel();
   void sync();
  }
  function closePanel(){if(opened)setOpen(false)}
  function startEditor(old=null){
   if(!opened||!scopeModule||!scopeCategory)return;
   if(editor){
    if(old&&editor.id===old.question_id){editorField?.focus();return}
    setStatus('请先保存或取消当前评论');return;
   }
   if(old?.conflict){setStatus('请先处理这条评论的云端冲突');return}
   editor={
    id:old?.question_id||'comment-'+crypto.randomUUID(),module:scopeModule,category:scopeCategory,
    version:Number(old?.version)||0,created_at:old?.created_at||null,
    markdown:old?.markdown||'',references:normalizeRefs(old?.question_refs),preview:false
   };
   persistDraft();paintPanel();
   editorField?.focus({preventScroll:true});
  }
  function serializeNode(node){
   if(node.nodeType===3)return node.nodeValue||'';
   if(node.nodeType!==1)return '';
   if(node.classList.contains('pc-editor-reference'))return '[[question:'+node.dataset.questionId+']]';
   if(node.tagName==='BR')return '\n';
   const children=Array.from(node.childNodes);
   const block=child=>child?.nodeType===1&&/^(DIV|P|LI)$/.test(child.tagName);
   if(children.length===1&&children[0].nodeName==='BR')return '';
   let result='',previous=null;
   for(const child of children){
    if(previous&&(block(child)||block(previous))&&previous.nodeName!=='BR')result+='\n';
    result+=serializeNode(child);
    previous=child;
   }
   return result;
  }
  function serializeEditor(field){
   return serializeNode(field).replace(/\u00a0/g,' ').replace(/\n+$/,'');
  }
  function appendEditorText(field,text){
   if(text)field.append(d.createTextNode(text));
  }
  function hydrateEditor(field,markdown,refs){
   field.replaceChildren();let last=0,match;
   REF_TOKEN.lastIndex=0;
   while((match=REF_TOKEN.exec(markdown))){
    appendEditorText(field,markdown.slice(last,match.index));
    const meta=referenceMeta(match[1],refs);
    field.append(makeEditorReference(meta));
    last=match.index+match[0].length;
   }
   appendEditorText(field,markdown.slice(last));
   REF_TOKEN.lastIndex=0;
  }
  function makeEditorReference(meta){
   const chip=el('span','pc-editor-reference pc-reference',meta.label);
   chip.contentEditable='false';
   chip.dataset.questionId=meta.question_id;
   chip.dataset.practiceQuestionRef=meta.question_id;
   chip.dataset.practiceModule=meta.module||scopeModule;
   chip.setAttribute('role','link');
   chip.setAttribute('tabindex','0');
   chip.title='点击跳转到原题';
   return chip;
  }
  function endRange(field){
   const range=d.createRange();range.selectNodeContents(field);range.collapse(false);return range;
  }
  function saveEditorSelection(){
   if(!editorField)return;
   const selection=w.getSelection();
   if(selection?.rangeCount&&editorField.contains(selection.anchorNode)&&editorField.contains(selection.focusNode)){
    savedRange=selection.getRangeAt(0).cloneRange();
   }else if(!savedRange)savedRange=endRange(editorField);
  }
  function renderMarkdownWithRefs(markdown,refs){
   return renderMarkdown(markdown,id=>{
    const ref=referenceMeta(id,refs);
    return '<button type="button" class="pc-reference pc-reference-link" data-practice-question-ref="'+escapeHtml(ref.question_id)+'" data-practice-module="'+escapeHtml(ref.module)+'" title="跳转到原题">'+escapeHtml(ref.label)+'</button>';
   });
  }
  function renderEditor(){
   const form=el('section','pc-editor');
   const heading=el('div','pc-editor-heading');
   heading.append(el('strong','',editor.created_at?'编辑评论':'新建评论'));
   form.append(heading);
   const toolbar=el('div','pc-editor-toolbar');
   const quote=button('＋ 引用题目',()=>{
    saveEditorSelection();openPicker('',savedRange||endRange(editorField));
   },'pc-tool');
   quote.addEventListener('pointerdown',event=>event.preventDefault());
   const preview=button(editor.preview?'继续编辑':'预览',()=>{
    if(editorField?.isConnected)editor.markdown=serializeEditor(editorField);
    editor.references=referencesInMarkdown(editor.markdown,editor.references);
    editor.preview=!editor.preview;savedRange=null;persistDraft();paintPanel();
   },'pc-tool');
   quote.disabled=editor.preview;
   toolbar.append(quote,preview);form.append(toolbar);
   if(editor.preview){
    editorField=null;
    const body=el('div','pc-markdown pc-editor-preview');
    body.innerHTML=renderMarkdownWithRefs(editor.markdown,editor.references);
    form.append(body);
   }else{
    const field=el('div','pc-field');
    field.contentEditable='true';field.setAttribute('role','textbox');field.setAttribute('aria-multiline','true');
    field.setAttribute('aria-label','题目评论内容');field.dataset.placeholder='记录解题方法、规律或心得…';
    hydrateEditor(field,editor.markdown,editor.references);
    editorField=field;savedRange=null;
    field.addEventListener('input',()=>{
     editor.markdown=serializeEditor(field);
     editor.references=referencesInMarkdown(editor.markdown,editor.references);
     persistDraft();updateSaveButton();
     const trigger=slashTrigger(field);
     if(trigger)openPicker(trigger.query,trigger.range);
     else if(picker?.isConnected)closePicker();
    });
    field.addEventListener('keyup',saveEditorSelection);
    field.addEventListener('mouseup',saveEditorSelection);
    field.addEventListener('paste',event=>{
     event.preventDefault();
     const text=event.clipboardData?.getData('text/plain')||'';
     d.execCommand('insertText',false,text);
    });
    field.addEventListener('drop',event=>event.preventDefault());
    field.addEventListener('keydown',event=>{
     if(event.key==='Escape'&&picker?.isConnected){event.preventDefault();closePicker();field.focus();return}
     if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saveEditor()}
    });
    form.append(field);
    const pickerHost=el('div','pc-picker-host');pickerHost.hidden=true;form.append(pickerHost);picker=pickerHost;
   }
   const actions=el('div','pc-editor-actions');
   actions.append(button('取消',cancelEditor,'pc-cancel'));
   const save=button('保存评论',saveEditor,'pc-save');save.disabled=!editor.markdown.trim();save.dataset.saveButton='true';
   actions.append(save);form.append(actions);
   return form;
  }
  function referencesInMarkdown(markdown,refs){
   const ids=new Set();let match;REF_TOKEN.lastIndex=0;
   while((match=REF_TOKEN.exec(markdown)))ids.add(match[1]);
   REF_TOKEN.lastIndex=0;
   return normalizeRefs(refs).filter(ref=>ids.has(ref.question_id));
  }
  function slashTrigger(field){
   const selection=w.getSelection();
   if(!selection?.rangeCount||!selection.isCollapsed||selection.focusNode?.nodeType!==3||!field.contains(selection.focusNode))return null;
   const node=selection.focusNode,offset=selection.focusOffset,before=node.data.slice(0,offset);
   const match=before.match(/(^|\s)\/([^\s/]*)$/u);if(!match)return null;
   const start=offset-match[0].length+match[1].length;
   const range=d.createRange();range.setStart(node,start);range.setEnd(node,offset);
   return {query:match[2],range};
  }
  function openPicker(query,range){
   if(!editor||!opened)return;
   if(!picker||!picker.isConnected){picker=panel.querySelector('.pc-picker-host')}
   if(!picker)return;
   savedRange=range?.cloneRange()||savedRange||endRange(editorField);
   picker.replaceChildren();picker.hidden=false;
   const search=el('input','pc-picker-search');search.type='search';search.placeholder='搜索题号、题干或选项…';search.setAttribute('aria-label','搜索要引用的题目');search.value=query||'';
   const results=el('div','pc-picker-results');
   picker.append(search,results);
   const paint=()=>{
    results.replaceChildren();
    const normalize=value=>String(value??'').normalize('NFKC').toLocaleLowerCase().replace(/[\s·]+/g,'');
    const term=normalize(search.value);
    const number=term.match(/^(?:第)?(\d+)(?:题)?$/u);
    const matched=scopeQuestions.filter(q=>{
     if(categoryForQuestion(q,scopeModule)!==scopeCategory)return false;
     if(!term)return true;
     const label=labelForQuestion(q,scopeQuestions);
     if(number)return Number(label.match(/第(\d+)题$/u)?.[1])===Number(number[1]);
     return [q.id,label,q.title,q.stem,q.ask,...(q.options||[])].some(value=>normalize(value).includes(term));
    }).slice(0,12);
    if(!matched.length){results.append(el('p','pc-picker-empty','没有找到匹配题目'));return}
    for(const q of matched){
     const item=button('',()=>insertReference(q),'pc-picker-result');
     item.append(el('strong','',labelForQuestion(q,scopeQuestions)));
     const snippet=String(q.title||q.ask||q.stem||'').replace(/\s+/g,' ').slice(0,76);
     item.append(el('span','',snippet));results.append(item);
     item.addEventListener('pointerdown',event=>event.preventDefault());
    }
   };
   search.addEventListener('input',paint);
   search.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();closePicker(true);return}
    if(event.key==='Enter'){event.preventDefault();results.querySelector('.pc-picker-result')?.click()}
   });
   paint();search.focus({preventScroll:true});
  }
  function closePicker(restoreSelection=false){
   const range=restoreSelection?savedRange?.cloneRange():null;
   if(picker){picker.replaceChildren();picker.hidden=true}
   savedRange=null;
   if(range&&editorField?.isConnected){
    editorField.focus({preventScroll:true});
    const selection=w.getSelection();selection.removeAllRanges();selection.addRange(range);
   }
  }
  function insertReference(question){
   if(!editor||!editorField)return;
   const range=savedRange?.cloneRange()||endRange(editorField);
   if(!editorField.contains(range.startContainer)){range.setStart(editorField,editorField.childNodes.length);range.collapse(true)}
   range.deleteContents();
   const meta={question_id:question.id,module:scopeModule,label:labelForQuestion(question,scopeQuestions)};
   const chip=makeEditorReference(meta),space=d.createTextNode(' ');
   range.insertNode(chip);chip.after(space);
   const caret=d.createRange();caret.setStartAfter(space);caret.collapse(true);
   const selection=w.getSelection();selection.removeAllRanges();selection.addRange(caret);
   editor.references=normalizeRefs([...(editor.references||[]),meta]);
   editor.markdown=serializeEditor(editorField);persistDraft();updateSaveButton();
   closePicker(false);editorField.focus({preventScroll:true});saveEditorSelection();
  }
  function updateSaveButton(){
   const save=panel.querySelector('[data-save-button]');
   if(save)save.disabled=!editor?.markdown.trim();
  }
  function cancelEditor(){
   editor=null;editorField=null;savedRange=null;clearDraft();picker=null;
   paintPanel();
  }
  function saveEditor(){
   if(!editor)return;
   if(editorField?.isConnected)editor.markdown=serializeEditor(editorField);
   editor.markdown=String(editor.markdown||'').trimEnd();
   editor.references=referencesInMarkdown(editor.markdown,editor.references);
   if(!editor.markdown.trim()){setStatus('评论内容不能为空');return}
   if(editor.markdown.length>100000){setStatus('评论内容超过长度限制');return}
   const old=rows.find(row=>row.question_id===editor.id);
   if(editor.version&&(!old||Number(old.version)!==Number(editor.version))){setStatus('评论已有新版本，请重新加载后再编辑');return}
   if(old?.conflict){setStatus('请先处理云端版本冲突');return}
   const now=new Date().toISOString();
   const row={
    question_id:editor.id,module:editor.module,category:editor.category,
    markdown:editor.markdown,question_refs:editor.references,deleted:false,
    version:Number(old?.version)||0,created_at:old?.created_at||editor.created_at||now,
    updated_at:now,dirty:owner!=='guest'
   };
   if(!writeScope(key,[...rows.filter(item=>item.question_id!==row.question_id),row]))return;
   editor=null;editorField=null;savedRange=null;clearDraft();
   setStatus(owner==='guest'?'已保存在本机':'待同步');
   paintPanel();void sync();
  }
  function deleteRow(row){
   if(editor?.id===row.question_id){setStatus('请先保存或取消当前编辑');return}
   const next=rows.map(item=>item.question_id===row.question_id?{...item,deleted:true,dirty:owner!=='guest',updated_at:new Date().toISOString()}:item);
   if(!writeScope(key,next))return;
   setStatus(owner==='guest'?'已删除':'删除已暂存，等待同步');paintPanel();void sync();
  }
  function resolveConflict(row,useLocal){
   const remote=row.conflict;
   const next=useLocal?{...row,conflict:undefined,version:remote.version,dirty:true}:{...remote,dirty:false};
   if(!writeScope(key,rows.map(item=>item.question_id===row.question_id?next:item)))return;
   paintPanel();void sync();
  }
  function renderCard(row){
   const card=el('article','pc-card');card.dataset.commentId=row.question_id;
   const head=el('div','pc-card-head');
   const legacyQuestion=questionById(row.question_id);
   const date=new Date(row.created_at);
   const label=Number.isFinite(date.getTime())?date.toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'评论';
   const methodTitle=String(row.markdown||'').match(/^\s{0,3}#{1,2}\s+(.+?)\s*#*\s*$/m)?.[1]?.trim();
   if(legacyQuestion){
    const link=button(labelForQuestion(legacyQuestion,scopeQuestions),()=>{},'pc-reference pc-reference-link');
    link.dataset.practiceQuestionRef=legacyQuestion.id;link.dataset.practiceModule=scopeModule;
    head.append(link);
   }else head.append(el('strong','',methodTitle||label));
   const actions=el('div','pc-card-actions');
   if(!row.conflict){
    actions.append(button('编辑',()=>startEditor(row), 'pc-card-action'));
    actions.append(button('删除',()=>{
     actions.replaceChildren(button('取消',paintPanel,'pc-card-action'),button('确认删除',()=>deleteRow(row),'pc-card-action pc-danger'));
    },'pc-card-action'));
   }
   head.append(actions);card.append(head);
   const body=el('div','pc-markdown');body.innerHTML=renderMarkdownWithRefs(row.markdown,row.question_refs);card.append(body);
   if(row.conflict){
    const conflict=el('div','pc-conflict');
    conflict.append(el('strong','','云端版本冲突'),el('p','',row.conflict.deleted?'云端已删除':row.conflict.markdown));
    conflict.append(button('保留本机',()=>resolveConflict(row,true)),button('使用云端',()=>resolveConflict(row,false)));
    card.append(conflict);
   }
   return card;
  }
  function paintPanel(){
   if(!opened||!panel)return;
   const previousList=panel.querySelector('.pc-list');
   let listPosition=null,renderedList=null;
   if(previousList){
    const listRect=previousList.getBoundingClientRect();
    const anchor=[...previousList.querySelectorAll('.pc-card[data-comment-id]')].find(card=>card.getBoundingClientRect().bottom>listRect.top+1);
    listPosition={
     scrollTop:previousList.scrollTop,
     anchorId:anchor?.dataset.commentId||'',
     anchorOffset:anchor?anchor.getBoundingClientRect().top-listRect.top:0
    };
   }
   panel.replaceChildren();
   const head=el('header','pc-head');
   const top=el('div','pc-head-top');
   const title=el('div','pc-head-title');
   title.append(el('span','pc-eyebrow','PRACTICE NOTES / 题目评论'));
   const state=el('div','pc-status',status||(owner==='guest'?'仅保存在本机':'云端同步'));
   state.setAttribute('role','status');
   top.append(title,state,button('×',closePanel,'pc-close'));
   const main=el('div','pc-head-main');
   const scope=el('div','pc-head-scope');
   scope.append(el('strong','',scopeCategory||'题目评论'),el('small','',MODULE_NAMES[scopeModule]||scopeModule));
   const add=button('＋ 新建评论',()=>startEditor(),'pc-add-comment');
   add.hidden=true;
   main.append(scope,add);
   head.append(top,main);
   panel.append(head);
   const body=el('div','pc-body');panel.append(body);
   const switcher=button('切换到当前题目目录',()=>{
    if(editor||!browseQuestion)return;
    loadScope(browseModule,browseCategory,browseQuestions);paintPanel();void sync();
   },'pc-switch-scope');switcher.hidden=true;body.append(switcher);
   if(editor){
    body.append(renderEditor());
   }else{
    const list=el('div','pc-list');
    renderedList=list;
    const visible=currentRows().sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))||a.question_id.localeCompare(b.question_id));
    if(!visible.length)list.append(el('p','pc-empty','暂无评论'));
    for(const row of visible)list.append(renderCard(row));
    body.append(list);
   }
   updateBrowse();
   renderMath(panel);
   if(listPosition&&renderedList){
    const nextAnchor=[...renderedList.querySelectorAll('.pc-card[data-comment-id]')].find(card=>card.dataset.commentId===listPosition.anchorId);
    if(nextAnchor){
     const nextOffset=nextAnchor.getBoundingClientRect().top-renderedList.getBoundingClientRect().top;
     renderedList.scrollTop=Math.max(0,nextOffset-listPosition.anchorOffset);
    }else renderedList.scrollTop=listPosition.scrollTop;
   }
   updateToggle();
  }
  function samePayload(a,b){
   return a.markdown===b.markdown&&Boolean(a.deleted)===Boolean(b.deleted)&&JSON.stringify(a.question_refs||[])===JSON.stringify(b.question_refs||[]);
  }
  function validRemote(row,uid,module,category){
   return row&&row.user_id===uid&&row.module===module&&row.category===category&&typeof row.question_id==='string'&&typeof row.markdown==='string'&&Array.isArray(row.question_refs)&&Number(row.version)>=1&&typeof row.created_at==='string'&&typeof row.updated_at==='string';
  }
  async function syncScope(k,uid,client){
   const [scopeOwner,module,category]=JSON.parse(k.slice(PREFIX.length));
   if(scopeOwner!==uid||!module||!category)return;
   const currentAccount=()=>getUser()?.id===uid&&getClient()===client;
   if(!currentAccount())return;
   const remote=[];
   for(let offset=0;;offset+=500){
    const result=await client.from('practice_comments').select('*').eq('user_id',uid).eq('module',module).eq('category',category).order('question_id').range(offset,offset+499);
    if(result.error)throw result.error;
    if(!currentAccount())return;
    if(!Array.isArray(result.data)||result.data.some(row=>!validRemote(row,uid,module,category)))throw Error('Invalid practice comment response');
    remote.push(...result.data);if(result.data.length<500)break;
   }
   const map=new Map(remote.map(row=>[row.question_id,row]));
   const next=readScope(k).map(row=>{
    const cloud=map.get(row.question_id);map.delete(row.question_id);
    if(!cloud)return row;
    if(row.dirty&&Number(cloud.version)!==Number(row.version)){
     if(samePayload(cloud,row))return {...cloud,dirty:false};
     return {...row,conflict:cloud};
    }
    if(row.dirty)return row;
    return {...cloud,dirty:false};
   });
   if(!writeScope(k,[...next,...Array.from(map.values(),row=>({...row,dirty:false}))]))return;
   for(const questionId of readScope(k).filter(row=>row.dirty&&!row.conflict).map(row=>row.question_id)){
    if(!currentAccount())return;
    const item=readScope(k).find(row=>row.question_id===questionId);
    if(!item?.dirty||item.conflict)continue;
    const payload={category:item.category,markdown:item.markdown,question_refs:item.question_refs||[],deleted:item.deleted};
    const query=item.version
     ?client.from('practice_comments').update(payload).eq('user_id',uid).eq('module',module).eq('question_id',item.question_id).eq('version',item.version)
     :client.from('practice_comments').insert({...payload,user_id:uid,module,question_id:item.question_id});
    const result=await query.select();
    if(!currentAccount())return;
    if(result.error){if(result.error.code==='23505')continue;throw result.error}
    if(!result.data?.length)continue;
    const saved=result.data[0];
    if(!validRemote(saved,uid,module,category))throw Error('Invalid saved practice comment response');
    const latest=readScope(k),current=latest.find(row=>row.question_id===item.question_id);
    if(!current||Number(current.version)!==Number(item.version))continue;
    const unchanged=samePayload(current,item);
    if(!writeScope(k,latest.map(row=>row.question_id===item.question_id?(unchanged?{...saved,dirty:false}:{...row,version:saved.version,dirty:true}):row)))return;
   }
   if(k===key&&currentAccount()){
    setStatus(rows.some(row=>row.conflict)?'存在同步冲突':rows.some(row=>row.dirty)?'待同步':'已同步');
   }
  }
  async function sync(){
   const uid=getUser()?.id,client=getClient();
   if(!uid||!client||w.navigator.onLine===false)return;
   if(busy){again=true;return}
   busy=true;
   try{
    const scopes=new Set();
    if(key&&owner===uid)scopes.add(key);
    for(let i=0;i<storage.length;i++){
     const k=storage.key(i);if(!k?.startsWith(PREFIX))continue;
     try{if(JSON.parse(k.slice(PREFIX.length))[0]===uid&&readScope(k).some(row=>row.dirty&&!row.conflict))scopes.add(k)}catch{}
    }
    for(const k of scopes){
     if(getUser()?.id!==uid||getClient()!==client)break;
     try{await syncScope(k,uid,client)}catch(error){if(k===key)setStatus('同步未完成 · 本机内容保留')}
    }
   }finally{
    busy=false;
    if(opened){if(editor)updateBrowse();else paintPanel()}
    if(again){again=false;w.setTimeout(()=>void sync(),500)}
   }
  }
  function onNavigateFromReference(element){
   const id=element.dataset.practiceQuestionRef,module=element.dataset.practiceModule||scopeModule;
   if(!id)return;
   if(editor&&editorField?.contains(element))saveEditorSelection();
   onNavigate(id,module);
  }
  d.addEventListener('pointerdown',event=>{
   if(editorField?.isConnected&&!panel.contains(event.target))saveEditorSelection();
  },true);
  panel.addEventListener('pointerdown',event=>{
   if(event.target.closest('.pc-editor-reference'))saveEditorSelection();
   if(event.target.closest('.pc-picker-result'))event.preventDefault();
  });
  panel.addEventListener('click',event=>{
   const ref=event.target.closest('[data-practice-question-ref]');
   if(ref){event.preventDefault();onNavigateFromReference(ref)}
  });
  panel.addEventListener('keydown',event=>{
   const ref=event.target.closest('.pc-editor-reference');
   if(ref&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onNavigateFromReference(ref)}
  });
  async function questionIdsWithComments(module){
   const questions=getQuestions(module)||[],questionIds=new Set(questions.map(q=>q.id)),ids=new Set();
   const collect=rows=>{
    for(const row of rows||[]){
     if(!row||row.deleted)continue;
     if(questionIds.has(row.question_id))ids.add(row.question_id);
     for(const ref of Array.isArray(row.question_refs)?row.question_refs:[]){
      if(ref&&(!ref.module||ref.module===module)&&questionIds.has(ref.question_id))ids.add(ref.question_id);
     }
    }
   };
   // Read every locally cached category, including older categories that may
   // no longer appear in the current question list.
   for(let i=0;i<storage.length;i++){
    const storageKey=storage.key(i);
    if(!storageKey?.startsWith(PREFIX))continue;
    try{
     const [scopeOwner,scopeModule]=JSON.parse(storageKey.slice(PREFIX.length));
     if(scopeOwner===owner&&scopeModule===module)collect(readScope(storageKey));
    }catch{}
   }
   const uid=getUser()?.id,client=getClient();
   if(uid&&client&&w.navigator.onLine!==false){
    try{
     for(let offset=0;;offset+=500){
      const result=await client.from('practice_comments').select('question_id,question_refs,deleted')
       .eq('user_id',uid).eq('module',module).eq('deleted',false).range(offset,offset+499);
      if(result.error)throw result.error;
      if(!Array.isArray(result.data))break;
      collect(result.data);
      if(result.data.length<500)break;
     }
    }catch{/* Local comments remain usable if the remote index is unavailable. */}
   }
   return [...ids];
  }
  function onRender(question,questions,module){
   const nextOwner=getUser()?.id||'guest';
   if(nextOwner!==owner){
    setOpen(false);editor=null;editorField=null;scopeModule='';scopeCategory='';scopeQuestions=[];rows=[];key='';owner=nextOwner;
   }
   browseQuestion=question||null;browseQuestions=questions||[];browseModule=module||'';browseCategory=categoryForQuestion(browseQuestion,browseModule);
   if(opened){refreshScopeQuestions();updateBrowse()}
   if(opened&&editor&&savedRange&&editorField?.isConnected){
    const selection=w.getSelection();
    if(!editorField.contains(selection?.anchorNode)){selection.removeAllRanges();selection.addRange(savedRange)}
   }
   updateToggle();
   if(!opened&&!editor&&browseQuestion&&owner!=='guest'&&getClient()&&browseModule==='verbal'&&browseCategory==='逻辑填空'){
    const prefetchKey=scopeKey(owner,browseModule,browseCategory);
    if(!prefetchedScopes.has(prefetchKey)){
     prefetchedScopes.add(prefetchKey);
     loadScope(browseModule,browseCategory,browseQuestions);
     void sync().then(updateToggle);
    }
   }
  }
  function toggle(){
   if(!browseQuestion){setStatus('当前没有打开的题目');return}
   togglePanel();
  }
  function close(){closePanel()}
  w.addEventListener('online',()=>{void sync()});
  w.addEventListener('focus',()=>{void sync()});
  w.addEventListener('storage',event=>{
   if(event.key===key&&key){rows=readScope(key);if(opened&&!editor)paintPanel()}
  });
  w.setInterval(()=>{if(!d.hidden)void sync()},30000);
  d.addEventListener('exam:scratch-open',closePanel);
  return {onRender,toggle,close,sync,isOpen:()=>opened,questionIdsWithComments};
 }
 root.ExamPracticeComments={create};
})(typeof window==='undefined'?globalThis:window);