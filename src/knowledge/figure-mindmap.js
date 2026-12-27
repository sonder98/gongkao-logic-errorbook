/* Figure mind map: vector layout over the existing knowledge tree. No learning state. */
(function(root){
 'use strict';
 const NS='http://www.w3.org/2000/svg';
 const VIEW_KEY='exam-figure-mindmap-view-v1';
 const defaultOpen=tree=>new Set([tree.key,...(tree.children||[]).map(n=>n.key)]);
 const QUANTITY='figure-different-pattern-count';
 const isFramework=node=>node.key==='root'||node.key.startsWith('chapter-');
 const isFixedFramework=node=>isFramework(node)&&node.key!=='chapter-2';
 const expandSubtree=(node,expanded)=>{expanded.add(node.key);for(const child of node.children||[])expandSubtree(child,expanded);return expanded};
 const quantityShortcuts=node=>(node?.children||[]).flatMap(group=>group.children||[]).filter(n=>!n.practice);
 function openBranch(node,expanded){
  if(isFramework(node)){
   expanded.add(node.key);
   for(const child of node.children||[])if(child.key.startsWith('chapter-'))expanded.add(child.key);
  }else expandSubtree(node,expanded);
  return expanded;
 }
 function project(tree,expanded,showAll=false,depth=0){
  const children=tree.children||[],open=isFixedFramework(tree)||showAll||expanded.has(tree.key);
  return {...tree,hasChildren:children.length>0,expanded:open,controls:children.length>0&&!isFixedFramework(tree),notes:showAll||open||depth>=3?tree.notes:[],children:open?children.map(n=>project(n,expanded,showAll,depth+1)):[]};
 }
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const measure=(s,size)=>Array.from(s).reduce((sum,c)=>sum+(/[^\x00-\xff]/.test(c)?size:size*.62),0);
 function wrap(value,size,max){
  const lines=[];
  for(const part of String(value||'').split(/\n/)){
   let line='';
   for(const c of part){
    if(line&&measure(line+c,size)>max){lines.push(line);line=c}
    else line+=c;
   }
   if(line)lines.push(line);
  }
  return lines;
 }
 function layout(tree){
  const nodes=[],edges=[];
  const build=(source,depth,parent=null)=>{
   const size=depth===0?19:depth===1?17:depth===2?16:14;
   const title=wrap(source.title,size,depth<3?210:238);
   const notes=(source.notes||[]).flatMap(n=>wrap(n,12,256));
   const labelWidth=Math.max(34,...title.map(s=>measure(s,size)),...notes.map(s=>measure(s,12)))+18;
   const width=labelWidth+(source.controls?32:0);
   const height=Math.max(32,title.length*(size+5)+notes.length*17+(notes.length?5:0)+10);
   const n={...source,depth,parent,size,titleLines:title,noteLines:notes,width,labelWidth,height,children:[]};
   nodes.push(n);
   n.children=(source.children||[]).map(c=>build(c,depth+1,n));
   n.gap=depth===0?46:depth===1?27:depth===2?17:8;
   n.span=Math.max(height,n.children.reduce((a,c)=>a+c.span,0)+Math.max(0,n.children.length-1)*n.gap);
   return n;
  };
  const start=build(tree,0);
  const place=(n,x,top)=>{
   n.x=x;n.y=top+(n.span-n.height)/2;
   const total=n.children.reduce((a,c)=>a+c.span,0)+Math.max(0,n.children.length-1)*n.gap;
   let childTop=top+(n.span-total)/2;
   for(const child of n.children){
    place(child,x+n.width+(n.depth<2?47:36),childTop);
    childTop+=child.span+n.gap;
    edges.push({parent:n,child});
   }
   n.bounds={left:n.x,top:n.y,right:n.x+n.width,bottom:n.y+n.height};
   for(const c of n.children){
    n.bounds.left=Math.min(n.bounds.left,c.bounds.left);n.bounds.top=Math.min(n.bounds.top,c.bounds.top);
    n.bounds.right=Math.max(n.bounds.right,c.bounds.right);n.bounds.bottom=Math.max(n.bounds.bottom,c.bounds.bottom);
   }
  };
  place(start,28,28);
  return {nodes,edges,width:start.bounds.right+28,height:start.bounds.bottom+28};
 }
 function mount({host,tree,currentKey,onNavigate}){
  const doc=host.ownerDocument,win=doc.defaultView;
  const full=layout(tree),allByKey=new Map(full.nodes.map(n=>[n.key,n]));
  let expanded=defaultOpen(tree),scope=tree.key,graph,byKey=new Map(),showAll=false;
  let selectedKey=currentKey,readingKey=currentKey,matchIndex=-1,matches=[];
  let w=1,h=1,scale=1,x=0,y=0,fitScale=1,disposed=false;
  const pointers=new Map();
  let drag=null,pinch=null,suppressUntil=0;
  let saved;
  try{saved=JSON.parse(win.localStorage.getItem(VIEW_KEY)||'null')}catch(_){}
  const elements=new Map();
  const fullAncestors=key=>{const out=[];for(let n=allByKey.get(key);n;n=n.parent)out.unshift(n);return out};
  function reveal(key){
   const trail=fullAncestors(key);
   if(!trail.some(n=>n.key===scope)){scope=tree.key;showAll=false}
   for(const n of trail.slice(0,-1))expanded.add(n.key);
  }
  host.innerHTML='<div class="kb-mindmap-toolbar"><strong>知识导图</strong><div class="kb-mindmap-search"><input type="search" placeholder="搜索特征、考点" aria-label="搜索导图"><button type="button" data-map-action="next" aria-label="下一个匹配">↓</button><span data-map-count aria-live="polite"></span></div><div class="kb-mindmap-controls"><button type="button" data-map-action="current">当前位置</button><button type="button" data-map-action="full">全部展开</button><button type="button" data-map-action="collapse">全部收缩</button><button type="button" data-map-action="out" aria-label="缩小">−</button><span data-map-zoom></span><button type="button" data-map-action="in" aria-label="放大">+</button><button type="button" data-figure-overview-close>关闭</button></div></div><div class="kb-mindmap-scopebar"><div class="kb-mindmap-scopes"><button type="button" data-map-action="fit">全览</button><button type="button" data-map-action="same">有一样</button><button type="button" data-map-action="different">没有一样</button><button type="button" data-map-action="black-white">黑白块</button><select aria-label="聚焦知识章节" data-map-course><option value="">选择章节</option></select></div><div class="kb-mindmap-trail"><button type="button" data-map-action="back" aria-label="返回上一级">←</button><div data-map-trail></div></div><div class="kb-mindmap-quick" data-map-quick hidden></div></div><div class="kb-mindmap-viewport" tabindex="0" aria-label="思维导图画布，可拖动、缩放"><svg xmlns="http://www.w3.org/2000/svg" class="kb-mindmap-svg" aria-label="图形推理知识导图"><g class="kb-mindmap-world"></g></svg></div><div class="kb-mindmap-footer"><span>＋ 展开全部下级 · − 收起 · 点击考点查看正文 · 拖动 / 缩放画布</span></div>';
  const viewport=host.querySelector('.kb-mindmap-viewport'),svg=host.querySelector('svg'),world=host.querySelector('.kb-mindmap-world');
  const input=host.querySelector('input'),count=host.querySelector('[data-map-count]'),zoomText=host.querySelector('[data-map-zoom]'),course=host.querySelector('[data-map-course]');
  const el=(name,attrs,parent)=>{const n=doc.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,String(v));if(parent)parent.append(n);return n};
  function save(){
   if(disposed)return;
   try{win.localStorage.setItem(VIEW_KEY,JSON.stringify({layoutVersion:2,scope,expanded:[...expanded],showAll,scale,cx:(w/2-x)/scale,cy:(h/2-y)/scale,readingKey}))}catch(_){}
  }
  function paint(){
   world.setAttribute('transform','translate('+x+' '+y+') scale('+scale+')');
   zoomText.textContent=Math.round(scale*100)+'%';
  }
  function size(){
   const box=viewport.getBoundingClientRect();
   w=Math.max(1,box.width);h=Math.max(1,box.height);
   svg.setAttribute('viewBox','0 0 '+w+' '+h);
   fitScale=Math.max(.02,Math.min(1,(w-24)/graph.width,(h-24)/graph.height));
  }
  function fit(overview=false){
   size();
   const fit=Math.min((w-36)/graph.width,(h-36)/graph.height);
   // A compact overview starts readable. Full expansion is the only operation
   // that intentionally fits the entire large tree below the reading scale.
   scale=clamp(fit,overview ? .02 : (w<700 ? .86 : 1),1.25);
   x=graph.width*scale>w?12:(w-graph.width*scale)/2;
   y=graph.height*scale>h?12:(h-graph.height*scale)/2;paint();
  }
  function center(n,readable=true){
   if(!n)return;
   size();if(readable)scale=Math.max(scale,1);
   x=w/2-(n.x+n.width/2)*scale;y=h/2-(n.y+n.height/2)*scale;paint();
  }
  function zoom(factor,cx=w/2,cy=h/2){
   const next=clamp(scale*factor,Math.max(.02,fitScale*.6),3);
   x=cx-(cx-x)*next/scale;y=cy-(cy-y)*next/scale;scale=next;paint();
  }
  function point(e){const r=viewport.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  function syncScope(){
   const trail=fullAncestors(scope),chapter=trail[1],topic=trail[2];
   host.querySelectorAll('[data-map-action="fit"],[data-map-action="same"],[data-map-action="different"],[data-map-action="black-white"]').forEach(b=>{
    const active=b.dataset.mapAction==='fit'?scope===tree.key:b.dataset.mapAction==='same'?chapter?.key==='chapter-0':b.dataset.mapAction==='different'?chapter?.key==='chapter-1':chapter?.key==='chapter-2';
    b.setAttribute('aria-pressed',String(active));
   });
   course.replaceChildren(new win.Option('选择章节',''));
   const chapters=chapter?[chapter]:full.nodes[0].children;
   for(const c of chapters)for(const t of c.children)course.add(new win.Option(t.title,t.key));
   const quantity=allByKey.get(QUANTITY),shortcuts=quantityShortcuts(quantity);
   if(chapters.some(c=>c.key==='chapter-1')&&shortcuts.length){
    const group=doc.createElement('optgroup');group.label='数量 · 快速定位';
    for(const n of shortcuts)group.append(new win.Option(n.title,n.key));
    course.append(group);
   }
   course.value=shortcuts.some(n=>n.key===scope)?scope:topic?.key||'';
   const quick=host.querySelector('[data-map-quick]');
   quick.replaceChildren();quick.hidden=topic?.key!==QUANTITY;
   if(!quick.hidden){
    const label=doc.createElement('span');label.textContent='快速聚焦';quick.append(label);
    for(const n of shortcuts){
     const btn=doc.createElement('button');btn.type='button';btn.textContent=n.title;btn.dataset.mapScope=n.key;
     btn.setAttribute('aria-pressed',String(trail.some(p=>p.key===n.key)));quick.append(btn);
    }
   }
   const path=host.querySelector('[data-map-trail]');path.replaceChildren();
   for(const [i,n] of trail.entries()){
    if(i){const sep=doc.createElement('span');sep.textContent='›';path.append(sep)}
    const button=doc.createElement('button');button.type='button';button.textContent=n.title;button.dataset.mapScope=n.key;path.append(button);
   }
   host.querySelector('[data-map-action="back"]').disabled=trail.length<2;
   path.scrollLeft=path.scrollWidth;
  }
  function render(anchorKey){
   const anchor=byKey.get(anchorKey);
   const screen=anchor?{x:x+(anchor.x+anchor.labelWidth/2)*scale,y:y+(anchor.y+anchor.height/2)*scale}:null;
   graph=layout(project(allByKey.get(scope)||tree,expanded,showAll));
   byKey=new Map(graph.nodes.map(n=>[n.key,n]));
   world.replaceChildren();elements.clear();
   const ancestors=new Set(fullAncestors(selectedKey).map(n=>n.key));
   const wires=el('g',{'class':'kb-mindmap-wires','aria-hidden':'true'},world);
   for(const {parent:p,child:c} of graph.edges){
    const px=p.x+p.width,py=p.y+p.height/2,xx=c.x,yy=c.y+c.height/2,m=px+(xx-px)*.5;
    el('path',{d:'M'+px+' '+py+' C'+m+' '+py+' '+m+' '+yy+' '+xx+' '+yy,'class':'kb-mindmap-edge'+(ancestors.has(c.key)?' is-current-path':'')},wires);
   }
   const labels=el('g',{'class':'kb-mindmap-labels'},world);
   const matchKeys=new Set(matches.map(n=>n.key));
   for(const n of graph.nodes){
    const wrapper=el('g',{transform:'translate('+n.x+' '+n.y+')'},labels);
    const group=el('g',{'class':'kb-mindmap-node'+(n.practice?' is-practice':'')+(n.feature?' is-feature':'')+(n.depth<3?' is-major':'')+(ancestors.has(n.key)?' is-current-path':'')+(n.key===selectedKey?' is-current':'')+(matchKeys.has(n.key)?' is-match':'')+(matches[matchIndex]?.key===n.key?' is-match-current':'')+(isFramework(n)?' is-framework':''),'aria-label':n.title,'data-map-key':n.key,...(!isFramework(n)?{tabindex:0,role:'button'}:{})},wrapper);
    if(n.target){group.setAttribute('data-figure-nav-target',n.target);group.setAttribute('data-figure-nav-topic',n.topic)}
    el('rect',{class:'kb-mindmap-hit',width:n.labelWidth,height:n.height,rx:5},group);
    let ty=5+n.size;
    const title=el('text',{class:'kb-mindmap-title',x:9,'font-size':n.size,y:ty},group);
    for(const line of n.titleLines){const t=el('tspan',{x:9,y:ty},title);t.textContent=line;ty+=n.size+5}
    if(n.noteLines.length){
     ty+=7;const note=el('text',{class:'kb-mindmap-note','font-size':12,x:9,y:ty},group);
     for(const line of n.noteLines){const t=el('tspan',{x:9,y:ty},note);t.textContent=line;ty+=17}
    }
    const tip=el('title',{},group);tip.textContent=[n.title,...(n.notes||[])].join('\n');
    elements.set(n.key,group);
    if(n.controls){
     const g=el('g',{class:'kb-mindmap-node-control'+(n.expanded?' is-expanded':''),transform:'translate('+(n.labelWidth+2)+' '+(n.height/2-14)+')',role:'button',tabindex:0,'aria-label':(n.expanded?'收起 ':'展开全部下级 ')+n.title,'data-map-control':'toggle','data-map-node':n.key,'aria-expanded':String(n.expanded)},wrapper);
     el('rect',{width:28,height:28,rx:6},g);
     el('text',{x:14,y:19,'text-anchor':'middle','font-size':17,'aria-hidden':'true'},g).textContent=n.expanded?'−':'+';
    }
   }
   size();syncScope();
   const next=byKey.get(anchorKey);
   if(screen&&next){x=screen.x-(next.x+next.labelWidth/2)*scale;y=screen.y-(next.y+next.height/2)*scale}
   paint();
  }
  function reset(){
   scope=tree.key;expanded=defaultOpen(tree);showAll=false;
   render();fit();
  }
  function focusScope(key){
   const n=allByKey.get(key);if(!n)return;
   scope=key;showAll=false;openBranch(n,expanded);
   render();fit();
  }
  function toggle(key){
   const node=allByKey.get(key);
   if(!node?.children.length||isFixedFramework(node))return;
   if(showAll){for(const n of full.nodes)if(n.children.length)expanded.add(n.key);showAll=false}
   const opening=!expanded.has(key);
   if(!opening){
    expanded.delete(key);
    const drop=n=>{for(const c of n.children){expanded.delete(c.key);drop(c)}};
    drop(allByKey.get(key));
   }else expandSubtree(node,expanded);
   render(key);
   if(opening){
    const n=byKey.get(key),bounds=n.bounds,margin=18;
    const left=bounds.left*scale+x,right=bounds.right*scale+x;
    const top=bounds.top*scale+y,bottom=bounds.bottom*scale+y;
    // Keep the current scale; only pan when newly revealed content is clipped.
    if(right-left<=w-2*margin){
     if(right>w-margin)x-=right-(w-margin);
     else if(left<margin)x+=margin-left;
    }else if(right>w-margin){
     const firstChild=Math.min(...n.children.map(c=>c.x));
     x=margin-scale*((firstChild-n.x)*scale>w-2*margin?firstChild:n.x);
    }
    if(bottom-top<=h-2*margin){
     if(bottom>h-margin)y-=bottom-(h-margin);
     else if(top<margin)y+=margin-top;
    }else if(top<margin||bottom>h-margin)y=margin-bounds.top*scale;
    paint();
   }
  }
  function activate(n){
   if(!n)return;
   if(n.topic){readingKey=n.key;save();onNavigate(n)}
  }
  function locate(key){
   if(!allByKey.has(key))return;
   reveal(key);render();center(byKey.get(key));
  }
  function selectMatch(i){
   if(!matches.length){matchIndex=-1;count.textContent=input.value.trim()?'0 项':'';render();return}
   matchIndex=(i+matches.length)%matches.length;
   const n=matches[matchIndex];locate(n.key);count.textContent=(matchIndex+1)+'/'+matches.length;
  }
  function search(){
   suppressUntil=0;
   const term=input.value.trim().toLocaleLowerCase();
   matches=term?full.nodes.filter(n=>[n.title,...(n.notes||[])].some(t=>t.toLocaleLowerCase().includes(term))):[];
   if(term)matches.sort((a,b)=>Number(b.title.toLocaleLowerCase()===term)-Number(a.title.toLocaleLowerCase()===term));
   selectMatch(0);
  }
  input.addEventListener('input',search);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(e.shiftKey)selectMatch(matchIndex-1);else selectMatch(matchIndex+1)}});
  course.addEventListener('change',()=>{if(course.value)focusScope(course.value)});
  function controls(e){
   suppressUntil=0;
   const key=e.target.closest('[data-map-scope]')?.dataset.mapScope;
   if(key){if(key===tree.key)reset();else focusScope(key);return}
   const action=e.target.closest('[data-map-action]')?.dataset.mapAction;
   if(action==='fit')reset();
   if(action==='full'){scope=tree.key;showAll=true;render();fit(true)}
   if(action==='collapse'){
    input.value='';matches=[];matchIndex=-1;count.textContent='';
    reset();
   }
   if(action==='current')locate(selectedKey||tree.key);
   if(action==='same'||action==='different'||action==='black-white')focusScope('chapter-'+(action==='same'?0:action==='different'?1:2));
   if(action==='back'){const p=allByKey.get(scope)?.parent;if(p){if(p.key===tree.key)reset();else focusScope(p.key)}}
   if(action==='in')zoom(1.25);
   if(action==='out')zoom(.8);
   if(action==='next')selectMatch(matchIndex+1);
  }
  host.querySelector('.kb-mindmap-toolbar').addEventListener('click',controls);
  host.querySelector('.kb-mindmap-scopebar').addEventListener('click',controls);
  viewport.addEventListener('wheel',e=>{e.preventDefault();const p=point(e);zoom(Math.exp(-clamp(e.deltaY,-180,180)*.0035),p.x,p.y)},{passive:false});
  viewport.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   if(!pointers.size)suppressUntil=0;
   const p=point(e);pointers.set(e.pointerId,p);
   if(pointers.size===1)drag={id:e.pointerId,start:p,x,y,moved:false};
   if(pointers.size===2){
    const [a,b]=pointers.values();pinch={dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),scale,x,y,cx:(a.x+b.x)/2,cy:(a.y+b.y)/2};
    drag=null;suppressUntil=Date.now()+350;
    for(const id of pointers.keys())try{viewport.setPointerCapture(id)}catch(_){}
   }
  });
  viewport.addEventListener('pointermove',e=>{
   if(!pointers.has(e.pointerId))return;
   const p=point(e);pointers.set(e.pointerId,p);
   if(pinch&&pointers.size>=2){
    const [a,b]=pointers.values(),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
    scale=clamp(pinch.scale*Math.hypot(a.x-b.x,a.y-b.y)/pinch.dist,Math.max(.02,fitScale*.8),3);
    x=cx-(pinch.cx-pinch.x)*scale/pinch.scale;y=cy-(pinch.cy-pinch.y)*scale/pinch.scale;paint();return;
   }
   if(drag&&drag.id===e.pointerId){
    const dx=p.x-drag.start.x,dy=p.y-drag.start.y;
    if(!drag.moved&&Math.hypot(dx,dy)>5){drag.moved=true;try{viewport.setPointerCapture(e.pointerId)}catch(_){}}
    if(drag.moved){x=drag.x+dx;y=drag.y+dy;viewport.classList.add('is-dragging');paint()}
   }
  });
  function end(e){
   if(!pointers.has(e.pointerId))return;
   pointers.delete(e.pointerId);
   if(pinch||drag?.moved)suppressUntil=Date.now()+350;
   if(pinch&&pointers.size===1){const [id,p]=pointers.entries().next().value;drag={id,start:p,x,y,moved:true}}
   else if(!pointers.size)drag=null;
   pinch=null;viewport.classList.remove('is-dragging');
  }
  viewport.addEventListener('pointerup',end);viewport.addEventListener('pointercancel',end);viewport.addEventListener('lostpointercapture',end);
  function runControl(control){toggle(control.dataset.mapNode)}
  viewport.addEventListener('click',e=>{
   if(Date.now()<suppressUntil)return;
   const control=e.target.closest('[data-map-control]');
   if(control){runControl(control);return}
   const key=e.target.closest('[data-map-key]')?.dataset.mapKey;
   if(key)activate(byKey.get(key));
  });
  viewport.addEventListener('dblclick',e=>{
   if(!e.target.closest('[data-map-key],[data-map-control]')){const p=point(e);zoom(1.5,p.x,p.y)}
  });
  viewport.addEventListener('keydown',e=>{
   const control=e.target.closest('[data-map-control]');
   const key=e.target.closest('[data-map-key]')?.dataset.mapKey;
   if((control||key)&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(control)runControl(control);else activate(byKey.get(key));return}
   if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.25)}
   else if(e.key==='-'){e.preventDefault();zoom(.8)}
   else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();x+=e.key==='ArrowLeft'?80:e.key==='ArrowRight'?-80:0;y+=e.key==='ArrowUp'?80:e.key==='ArrowDown'?-80:0;paint();
   }
  });
  viewport.addEventListener('focusin',e=>{
   if(pointers.size)return;
   const key=e.target.closest('[data-map-key]')?.dataset.mapKey||e.target.closest('[data-map-node]')?.dataset.mapNode;
   const n=byKey.get(key);
   if(n&&(n.x*scale+x<0||n.y*scale+y<0||(n.x+n.width)*scale+x>w||(n.y+n.height)*scale+y>h))center(n);
  });
  let resizeObserver;
  function resize(){
   if(disposed||!host.open)return;
   const oldW=w,oldH=h;size();x+=(w-oldW)/2;y+=(h-oldH)/2;paint();
  }
  render();fit();
  if(saved&&allByKey.has(saved.scope)&&Array.isArray(saved.expanded)){
   expanded=new Set(saved.expanded.filter(k=>allByKey.has(k)));scope=saved.scope;showAll=!!saved.showAll;
   if(saved.readingKey!==currentKey&&allByKey.has(currentKey)){showAll=false;locate(currentKey)}
   else{
    render();
    if(saved.layoutVersion===2&&[saved.scale,saved.cx,saved.cy].every(Number.isFinite)&&saved.scale>0){
     scale=clamp(saved.scale,.02,3);x=w/2-saved.cx*scale;y=h/2-saved.cy*scale;paint();
    }else fit(showAll);
   }
  }
  if(win.ResizeObserver){resizeObserver=new win.ResizeObserver(resize);resizeObserver.observe(viewport)}
  return {destroy(){save();disposed=true;resizeObserver?.disconnect()},focus:locate};
 }
 const api={layout,project,defaultOpen,expandSubtree,openBranch,quantityShortcuts,mount};
 root.ExamFigureMindmap=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
