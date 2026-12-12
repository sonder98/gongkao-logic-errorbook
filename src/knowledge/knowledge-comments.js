/* Personal reading comments: quote anchors, local outbox and current-topic UI. */
(function(root){
 'use strict';
 const EXCLUDE='button,nav,.kb-footer,.kb-footer-nav,script,style,[aria-hidden="true"]:not(svg),.knowledge-comment-block';
 const ATOMIC='[data-da-tex],img,svg';
 const scopeKey=(owner,module,topic)=>'exam_knowledge_comments_v1:'+JSON.stringify([owner,module,topic]);
 function resolve(text,a){
  if(!a?.exact)return null;
  const hits=[];
  for(let i=text.indexOf(a.exact);i>=0;i=text.indexOf(a.exact,i+1)){
   const end=i+a.exact.length;
   let p=0,s=0;
   while(p<a.prefix.length&&p<i&&a.prefix[a.prefix.length-1-p]===text[i-1-p])p++;
   while(s<a.suffix.length&&end+s<text.length&&a.suffix[s]===text[end+s])s++;
   hits.push({start:i,end,score:p+s});
  }
  if(hits.length===1)return hits[0];
  hits.sort((a,b)=>b.score-a.score);
  return hits.length&&hits[0].score>=Math.min(12,a.prefix.length+a.suffix.length)&&hits[0].score>0&&hits[0].score>hits[1].score?hits[0]:null;
 }
 function model(article){
  const parts=[];let text='';
  function visit(node){
   if(node.nodeType===3){if(node.data){parts.push({node,start:text.length,end:text.length+node.data.length});text+=node.data}return}
   if(node.nodeType!==1||node.matches(EXCLUDE))return;
   if(node.matches(ATOMIC)){
    const token='〔'+(node.dataset.daTex?'公式:'+node.dataset.daTex:node.tagName==='IMG'?'图片:'+(node.getAttribute('alt')||'')+' '+(node.getAttribute('src')||''):'图示:'+(node.getAttribute('aria-label')||node.textContent||''))+'〕';
    parts.push({node,start:text.length,end:text.length+token.length,atomic:true});text+=token;return;
   }
   for(const child of node.childNodes)visit(child);
  }
  visit(article);return {parts,text};
 }
 function anchorFor(m,range){
  let start=null,end=null;
  for(const p of m.parts){
   if(!range.intersectsNode(p.node))continue;
   let lo=p.start,hi=p.end;
   if(!p.atomic){
    if(range.startContainer===p.node)lo+=range.startOffset;
    if(range.endContainer===p.node)hi=p.start+range.endOffset;
   }
   if(hi<=lo)continue;
   if(start===null)start=lo;end=hi;
  }
  if(start===null||!m.text.slice(start,end).trim()||end-start>40000)return null;
  const blockOf=p=>(p?.node.nodeType===3?p.node.parentElement:p?.node)?.closest('.kb-structured-group[id],.kb-structured-subtopic[id]')?.id;
  const firstBlock=blockOf(m.parts.find(p=>p.end>start)),lastBlock=blockOf(m.parts.find(p=>p.end>=end));
  return {start,end,blockId:firstBlock===lastBlock?firstBlock||null:null,exact:m.text.slice(start,end),prefix:m.text.slice(Math.max(0,start-80),start),suffix:m.text.slice(end,end+80)};
 }
 function rangeFor(m,a){
  let pos;
  const block=a.blockId?m.parts[0]?.node.ownerDocument.getElementById(a.blockId):null;
  const blockParts=block?m.parts.filter(p=>block.contains(p.node)):[];
  if(blockParts.length){const offset=blockParts[0].start;const hit=resolve(m.text.slice(offset,blockParts[blockParts.length-1].end),a);pos=hit?{start:hit.start+offset,end:hit.end+offset}:null}else pos=resolve(m.text,a);
  if(!pos)return null;
  const first=m.parts.find(p=>p.end>pos.start),last=m.parts.find(p=>p.end>=pos.end);
  if(!first||!last)return null;
  const range=first.node.ownerDocument.createRange();
  if(first.atomic)range.setStartBefore(first.node);else range.setStart(first.node,pos.start-first.start);
  if(last.atomic)range.setEndAfter(last.node);else range.setEnd(last.node,pos.end-last.start);
  return {range,start:pos.start,atomic:m.parts.filter(p=>p.atomic&&p.start<pos.end&&p.end>pos.start).map(p=>p.node)};
 }
 function create({getUser,getClient,renderMarkdown,renderMath,isScratch,releaseReading,storage=localStorage}){
  const d=document,w=window;
  let article=null,rail=null,topic='',module='',owner='',key='',rows=[],editor=null,opened=false,activeId=null,anchor=null,frame=0,observer=null,busy=false,again=false,status='',lastPull=0,reanchorId=null;
  const drafts=new Map();
  const el=(tag,cls,value)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e};
  const button=(label,fn,cls='kc-button')=>{const b=el('button',cls,label);b.type='button';b.onclick=fn;return b};
  const entry=button('评论',()=>toggle(!opened),'kc-entry');
  const tabs=el('div','kc-tabs'),panel=el('section','kc-panel'),layer=el('div','kc-mark-layer'),add=button('＋ 添加评论',()=>startComment(anchor),'kc-add');
  panel.id='knowledgeCommentsPanel';panel.setAttribute('aria-label','本节评论');panel.hidden=true;
  entry.setAttribute('aria-controls',panel.id);entry.setAttribute('aria-expanded','false');
  add.hidden=true;layer.setAttribute('aria-hidden','true');layer.hidden=true;d.body.append(panel,layer,add);
  add.addEventListener('pointerdown',e=>e.preventDefault());
  let ranges=[];
  const supported=()=>w.innerWidth>=768;
  const visible=()=>!!article&&article.isConnected&&!article.closest('#knowledgeView')?.hidden&&supported();
  const allowed=()=>visible()&&!isScratch()&&!article.closest('#knowledgeView')?.inert;
  const read=()=>{try{const data=JSON.parse(storage.getItem(key)||'[]');return Array.isArray(data)?data:[]}catch{return []}};
  function persist(next){
   try{storage.setItem(key,JSON.stringify(next));rows=next;return true}catch{status='本机保存失败，请保留当前内容并重试';paintStatus();return false}
  }
  function paintStatus(){const s=panel.querySelector('.kc-status');if(s)s.textContent=status}
  function setStatus(value){status=value;paintStatus()}
  function ownRows(){return rows.filter(r=>!r.deleted||r.conflict)}
  function updateEntry(){
   entry.textContent=reanchorId?'选择新原文':'评论'+(ownRows().length?'（'+ownRows().length+'）':'');
   entry.setAttribute('aria-expanded',String(opened));entry.hidden=!visible();
   const t=tabs.querySelector('.kc-comment-tab');if(t){t.textContent=entry.textContent;t.setAttribute('aria-pressed',String(opened))}
  }
  function clearMarks(){
   w.CSS?.highlights?.delete('knowledge-comments');w.CSS?.highlights?.delete('knowledge-comments-active');layer.replaceChildren();ranges=[];
  }
  function scheduleMarks(){if(frame)return;frame=w.requestAnimationFrame(()=>{frame=0;paintMarks()})}
  function paintMarks(){
   clearMarks();if(!visible()||isScratch())return;
   const m=model(article);
   ranges=ownRows().filter(r=>!r.deleted).map(row=>({row,hit:rangeFor(m,row.anchor)})).filter(x=>x.hit);
   const native=!!(w.CSS?.highlights&&w.Highlight);
   if(native){w.CSS.highlights.set('knowledge-comments',new w.Highlight(...ranges.filter(x=>x.row.id!==activeId).map(x=>x.hit.range)));w.CSS.highlights.set('knowledge-comments-active',new w.Highlight(...ranges.filter(x=>x.row.id===activeId).map(x=>x.hit.range)))}
   for(const x of ranges){
    const rects=native?x.hit.atomic.map(n=>n.getBoundingClientRect()):Array.from(x.hit.range.getClientRects());
    for(const r of rects){
     if(r.width<1||r.height<1||r.bottom<0||r.top>w.innerHeight)continue;
     const mark=el('div','kc-mark'+(x.row.id===activeId?' is-active':''));
     Object.assign(mark.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
     layer.append(mark);
    }
   }
   layer.hidden=!layer.childElementCount;
  }
  function layout(){
   const show=opened&&visible()&&!isScratch();
   const wide=w.innerWidth>=1280||(w.innerWidth>=1000&&w.innerWidth>w.innerHeight);
   panel.hidden=!show;
   const view=article?.closest('#knowledgeView');
   view?.classList.toggle('kc-open-wide',show&&wide);
   if(rail){
    rail.classList.toggle('kc-rail-open',show&&wide);
    const contents=rail.querySelector('.kc-rail-contents');if(contents)contents.hidden=show&&wide;
   }
   if(show&&wide&&rail){if(panel.parentNode!==rail)rail.append(panel)}
   else if(panel.parentNode!==d.body)d.body.append(panel);
   panel.classList.toggle('kc-inline',wide&&show);
   updateEntry();scheduleMarks();
  }
  function toggle(value){
   if(value&&!allowed())return;
   if(value&&reanchorId){reanchorId=null;add.hidden=true}
   opened=value; if(!value){activeId=null;add.hidden=true}
   layout();if(value){paintPanel();void sync()}
  }
  function selection(){
   if(!allowed()){add.hidden=true;return}
   const sel=w.getSelection();if(!sel||sel.isCollapsed||!sel.rangeCount){add.hidden=true;return}
   const range=sel.getRangeAt(0);
   if(!article.contains(range.startContainer)||!article.contains(range.endContainer)){add.hidden=true;return}
   const next=anchorFor(model(article),range);if(!next){add.hidden=true;return}
   const rect=range.getBoundingClientRect();if(!rect.width||rect.bottom<0||rect.top>w.innerHeight){add.hidden=true;return}
   anchor=next;add.textContent=reanchorId?'关联此处':'＋ 添加评论';add.hidden=false;
   add.style.left=Math.max(8,Math.min(w.innerWidth-132,rect.left+rect.width/2-65))+'px';
   add.style.top=Math.max(72,Math.min(w.innerHeight-48,(w.matchMedia('(pointer: coarse)').matches?rect.bottom+12:rect.top-46)))+'px';
  }
  function startComment(a){
   if(!a||!allowed())return;
   add.hidden=true;w.getSelection()?.removeAllRanges();
   if(reanchorId){const id=reanchorId;reanchorId=null;add.textContent='＋ 添加评论';if(!persist(rows.map(r=>r.id===id?{...r,anchor:a,dirty:owner!=='guest',updated_at:new Date().toISOString()}:r)))return;activeId=id;toggle(true);void sync();return}
   if(editor){toggle(true);setStatus('请先发布或取消当前评论');return}
   editor={id:null,anchor:a,markdown:'',preview:false};activeId=null;toggle(true);
   panel.querySelector('textarea')?.focus({preventScroll:true});
  }
  function locate(row){
   const hit=rangeFor(model(article),row.anchor);if(!hit)return;
   activeId=row.id;
   for(let node=hit.range.startContainer.parentElement;node&&node!==article;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
   releaseReading();const rect=hit.range.getBoundingClientRect();w.scrollBy({top:rect.top-Math.min(200,w.innerHeight*.25),behavior:'smooth'});
   scheduleMarks();paintPanel();
  }
  function editRow(row){if(editor){setStatus('请先发布或取消当前评论');return}editor={id:row.id,version:row.version,anchor:row.anchor,markdown:row.markdown,preview:false};activeId=row.id;paintPanel();panel.querySelector('textarea')?.focus({preventScroll:true})}
  function saveEditor(){
   if(!editor?.markdown.trim()||editor.markdown.length>100000||!allowed())return;
   const old=rows.find(r=>r.id===editor.id);if(editor.id&&(!old||old.deleted||old.version!==editor.version)){setStatus('评论已有新版本；请复制当前草稿后取消，再重新编辑');return}if(old?.conflict){setStatus('请先处理版本冲突');return}
   const now=new Date().toISOString();
   const row={id:old?.id||crypto.randomUUID(),module,topic_id:topic,anchor:editor.anchor,markdown:editor.markdown,deleted:false,version:old?.version||0,created_at:old?.created_at||now,updated_at:now,dirty:owner!=='guest'};
   if(!persist([...rows.filter(r=>r.id!==row.id),row]))return;
   editor=null;activeId=row.id;drafts.delete(key);setStatus(owner==='guest'?'已保存在本机':'待同步');paintPanel();scheduleMarks();void sync();
  }
  function removeRow(row){if(editor?.id===row.id){setStatus('请先取消编辑');return}if(!persist(rows.map(r=>r.id===row.id?{...r,deleted:true,dirty:owner!=='guest',updated_at:new Date().toISOString()}:r)))return;activeId=null;paintPanel();scheduleMarks();void sync()}
  function resolveConflict(row,useLocal){
   const remote=row.conflict;
   const next=useLocal?{...row,conflict:undefined,version:remote.version,dirty:true}:{...remote,dirty:false};
   if(!persist(rows.map(r=>r.id===row.id?next:r)))return;
   paintPanel();scheduleMarks();void sync();
  }
  function paintPanel(){
   updateEntry();if(!opened||!visible())return;
   const scroll=panel.querySelector('.kc-list')?.scrollTop||0;
   panel.replaceChildren();
   const head=el('div','kc-head');head.append(el('strong','',entry.textContent),button('×',()=>toggle(false),'kc-close'));panel.append(head);
   const state=el('div','kc-status',status|| (owner==='guest'?'本机评论':''));state.setAttribute('role','status');panel.append(state);
   const list=el('div','kc-list');panel.append(list);
   if(editor){
    const form=el('div','kc-editor');
    form.append(el('blockquote','kc-quote',editor.anchor.exact));
    const mode=button(editor.preview?'编辑':'预览',()=>{editor.preview=!editor.preview;paintPanel()});
    form.append(mode);
    if(editor.preview){const body=el('div','kc-markdown');body.innerHTML=renderMarkdown(editor.markdown);form.append(body)}
    else{const field=el('textarea','kc-field');field.placeholder='记录你的复习感悟…';field.setAttribute('aria-label','评论内容');field.maxLength=100000;field.value=editor.markdown;field.oninput=()=>{editor.markdown=field.value;publish.disabled=!field.value.trim()};form.append(field)}
    const actions=el('div','kc-actions'),publish=button('发布',saveEditor,'kc-button kc-primary');
    publish.disabled=!editor.markdown.trim();actions.append(button('取消',()=>{editor=null;drafts.delete(key);paintPanel()}),publish);form.append(actions);list.append(form);
   }
   const m=model(article);
   const sorted=ownRows().map(row=>({row,hit:rangeFor(m,row.anchor)})).sort((a,b)=>(a.hit?.start??Infinity)-(b.hit?.start??Infinity)||a.row.created_at.localeCompare(b.row.created_at));
   if(!sorted.length&&!editor)list.append(el('p','kc-empty','选中文字，添加评论。'));
   for(const {row,hit} of sorted){
    const card=el('article','kc-card'+(row.id===activeId?' is-active':''));card.dataset.commentId=row.id;
    const line=el('div','kc-card-head');line.append(el('time','',new Date(row.updated_at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})));
    const actions=el('div','kc-card-actions');
    if(!row.conflict){
     actions.append(button('编辑',()=>editRow(row)),button('删除',()=>{actions.replaceChildren(button('取消',paintPanel),button('确认删除',()=>removeRow(row),'kc-button kc-danger'))}));
    }
    line.append(actions);card.append(line);
    const quote=button(row.anchor.exact,()=>locate(row),'kc-quote kc-locate');quote.disabled=!hit;card.append(quote);
    if(!hit){card.append(el('p','kc-warning','原文已变更'));if(!row.conflict)card.append(button('重新关联',()=>{if(editor){setStatus('请先发布或取消当前评论');return}reanchorId=row.id;toggle(false);add.hidden=true;updateEntry()}))}
    const body=el('div','kc-markdown');body.innerHTML=renderMarkdown(row.markdown);card.append(body);
    if(row.conflict){const cloud=el('div','kc-conflict');cloud.append(el('strong','','云端版本冲突'),el('p','',row.conflict.deleted?'云端已删除':row.conflict.markdown),button('保留本机',()=>resolveConflict(row,true)),button('使用云端',()=>resolveConflict(row,false)));card.append(cloud)}
    list.append(card);
   }
   list.scrollTop=scroll;
   // KaTeX skips detached containers, including when its library is already loaded.
   renderMath(panel);
  }
  const prefix='exam_knowledge_comments_v1:';
  const samePayload=(a,b)=>a.markdown===b.markdown&&a.deleted===b.deleted&&['exact','prefix','suffix','start','end','blockId'].every(k=>(a.anchor[k]??null)===(b.anchor[k]??null));
  function readScope(k){return k===key?rows:JSON.parse(storage.getItem(k)||'[]')}
  function writeScope(k,next){
   if(k===key)return persist(next);
   storage.setItem(k,JSON.stringify(next));return true;
  }
  function validRemote(r,uid,mod,tid){
   return r&&r.user_id===uid&&r.module===mod&&r.topic_id===tid&&typeof r.id==='string'&&typeof r.markdown==='string'&&r.anchor&&typeof r.anchor.exact==='string'&&typeof r.anchor.prefix==='string'&&typeof r.anchor.suffix==='string'&&Number(r.version)>=1&&typeof r.created_at==='string'&&typeof r.updated_at==='string';
  }
  async function syncScope(k,uid,client){
   const [scopeOwner,mod,tid]=JSON.parse(k.slice(prefix.length));
   if(scopeOwner!==uid)return;
   const currentAccount=()=>getUser()?.id===uid&&getClient()===client;
   if(!currentAccount())return;
   const remote=[];
   for(let offset=0;;offset+=500){
    const result=await client.from('knowledge_comments').select('*').eq('user_id',uid).eq('module',mod).eq('topic_id',tid).order('id').range(offset,offset+499);
    if(result.error)throw result.error;
    if(!currentAccount())return;
    if(!Array.isArray(result.data)||result.data.some(r=>!validRemote(r,uid,mod,tid)))throw Error('Invalid knowledge comment response');
    remote.push(...result.data);if(result.data.length<500)break;
   }
   const map=new Map(remote.map(r=>[r.id,r]));
   const next=readScope(k).map(r=>{
    const cloud=map.get(r.id);map.delete(r.id);
    if(!cloud)return r;
    if(r.dirty&&Number(cloud.version)!==Number(r.version)){
     if(samePayload(cloud,r))return {...cloud,dirty:false};
     return {...r,conflict:cloud};
    }
    if(r.dirty)return r;
    return {...cloud,dirty:false};
   });
   if(!writeScope(k,[...next,...Array.from(map.values(),r=>({...r,dirty:false}))]))return;
   for(const id of readScope(k).filter(r=>r.dirty&&!r.conflict).map(r=>r.id)){
    if(!currentAccount())return;
    const item=readScope(k).find(r=>r.id===id);
    if(!item?.dirty||item.conflict)continue;
    const payload={anchor:item.anchor,markdown:item.markdown,deleted:item.deleted};
    const result=await (item.version?client.from('knowledge_comments').update(payload).eq('user_id',uid).eq('id',item.id).eq('version',item.version):client.from('knowledge_comments').insert({...payload,user_id:uid,id:item.id,module:mod,topic_id:tid})).select();
    if(!currentAccount())return;
    if(result.error){if(result.error.code==='23505')continue;throw result.error}
    if(!result.data?.length)continue; // A concurrent write; pull again on the next sync.
    const saved=result.data[0];
    if(!validRemote(saved,uid,mod,tid))throw Error('Invalid saved comment response');
    const latest=readScope(k),current=latest.find(r=>r.id===item.id);
    if(!current||Number(current.version)!==Number(item.version))continue;
    const unchanged=samePayload(current,item);
    if(!writeScope(k,latest.map(r=>r.id===item.id?(unchanged?{...saved,dirty:false}:{...r,version:saved.version,dirty:true}):r)))return;
   }
   if(k===key&&currentAccount()){
    lastPull=Date.now();setStatus(rows.some(r=>r.conflict)?'存在同步冲突':rows.some(r=>r.dirty)?'待同步':'已同步');
   }
  }
  async function sync(){
   const uid=getUser()?.id,client=getClient();
   if(!uid||!client||navigator.onLine===false)return;
   if(busy){again=true;return}
   busy=true;
   try{
    const scopes=new Set();
    if(key&&owner===uid)scopes.add(key);
    // An offline edit must reach the server even after leaving its lesson.
    for(let i=0;i<storage.length;i++){
     const k=storage.key(i);
     if(!k?.startsWith(prefix))continue;
     try{if(JSON.parse(k.slice(prefix.length))[0]===uid&&readScope(k).some(r=>r.dirty&&!r.conflict))scopes.add(k)}catch{}
    }
    for(const k of scopes){
     if(getUser()?.id!==uid||getClient()!==client)break;
     try{await syncScope(k,uid,client)}catch(error){if(k===key&&getUser()?.id===uid)setStatus('同步未完成 · 本机内容保留')}
    }
   }finally{
    busy=false;
    if(owner===getUser()?.id&&visible()){updateEntry();scheduleMarks();if(!editor)paintPanel()}
    if(again){again=false;w.setTimeout(()=>void sync(),500)}
   }
  }
  function mount(nextArticle,nextRail,nextModule,nextTopic){
   const nextOwner=getUser()?.id||'guest',nextKey=scopeKey(nextOwner,nextModule,nextTopic);
   if(nextKey!==key){if(editor&&key)drafts.set(key,editor);key=nextKey;owner=nextOwner;module=nextModule;topic=nextTopic;rows=read();editor=drafts.get(key)||null;opened=!!editor;activeId=null;anchor=null;reanchorId=null;lastPull=0;status=owner==='guest'?'本机评论':''}
   article=nextArticle;rail=nextRail;add.hidden=true;entry.remove();tabs.remove();
   const host=article.parentElement;host.insertBefore(entry,article);
   if(rail&&!rail.querySelector('.kc-rail-contents')){
    const contents=el('div','kc-rail-contents');for(const child of [...rail.childNodes])if(child!==panel)contents.append(child);
    rail.prepend(contents);
   }
   tabs.replaceChildren(button('本节目录',()=>toggle(false),'kc-toc-tab'),button('评论',()=>toggle(true),'kc-comment-tab'));
   rail?.prepend(tabs);
   for(const figure of article.querySelectorAll('figure')){
    if(figure.querySelector('.knowledge-comment-block')||!figure.querySelector(ATOMIC))continue;
    const b=button('＋ 评论此图',()=>{const range=d.createRange();range.selectNode(figure);startComment(anchorFor(model(article),range))},'knowledge-comment-block');figure.append(b);
   }
   observer?.disconnect();observer=new MutationObserver(scheduleMarks);observer.observe(article,{subtree:true,childList:true,characterData:true});
   layout();if(opened)paintPanel();if(Date.now()-lastPull>5000)void sync();
  }
  function unmount(){if(editor&&key)drafts.set(key,editor);article=null;rail=null;key='';rows=[];editor=null;opened=false;anchor=null;reanchorId=null;activeId=null;entry.remove();tabs.remove();panel.hidden=true;d.body.append(panel);add.hidden=true;observer?.disconnect();clearMarks();d.getElementById('knowledgeView')?.classList.remove('kc-open-wide')}
  d.addEventListener('selectionchange',selection);
  d.addEventListener('pointerup',()=>{if(!w.getSelection()?.isCollapsed)w.setTimeout(selection,0)});
  d.addEventListener('click',e=>{
   if(!allowed()||!article.contains(e.target)||e.target.closest('button,a,summary')||!w.getSelection()?.isCollapsed)return;
   const match=ranges.find(x=>Array.from(x.hit.range.getClientRects()).some(r=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom));
   if(match){activeId=match.row.id;toggle(true);panel.querySelector('[data-comment-id="'+match.row.id+'"]')?.scrollIntoView({block:'nearest'});scheduleMarks()}
   else{const atom=e.target.closest(ATOMIC);if(atom){const range=d.createRange();range.selectNode(atom);anchor=anchorFor(model(article),range);if(anchor){add.textContent=reanchorId?'关联此处':'＋ 添加评论';add.hidden=false;add.style.left=Math.max(8,Math.min(w.innerWidth-132,e.clientX))+'px';add.style.top=Math.max(72,e.clientY-44)+'px'}}}
  });
  d.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened&&allowed()){toggle(false)}});
  w.addEventListener('scroll',()=>{add.hidden=true;scheduleMarks()},{passive:true,capture:true});
  w.addEventListener('resize',()=>{add.hidden=true;layout()});
  w.addEventListener('focus',()=>{void sync()});
  w.addEventListener('online',()=>{void sync()});
  w.setInterval(()=>{if(!d.hidden)void sync()},30000);
  w.addEventListener('storage',e=>{if(e.key===key&&key){rows=read();updateEntry();scheduleMarks();if(!editor)paintPanel()}});
  const scratchChanged=()=>{if(isScratch()){add.hidden=true;layout();clearMarks()}else if(visible())layout()};
  const scratchObserver=new MutationObserver(scratchChanged);
  scratchObserver.observe(d.documentElement,{attributes:true,attributeFilter:['class']});
  const scratchOverlay=d.getElementById('scratchOverlay');if(scratchOverlay)scratchObserver.observe(scratchOverlay,{attributes:true,attributeFilter:['hidden']});
  d.addEventListener('exam:scratch-open',scratchChanged);
  d.addEventListener('exam:scratch-close',()=>w.queueMicrotask(scratchChanged));
  return {mount,unmount,sync,isOpen:()=>opened&&visible(),hasSelection:()=>{const sel=w.getSelection();return !!(visible()&&sel&&!sel.isCollapsed&&article.contains(sel.anchorNode)&&article.contains(sel.focusNode))}};
 }
 root.ExamKnowledgeComments={create,resolve};
 if(typeof module==='object'&&module.exports)module.exports={resolve};
})(typeof window==='undefined'?globalThis:window);
