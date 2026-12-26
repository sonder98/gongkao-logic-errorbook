/* Figure mind map: vector layout over the existing knowledge tree. No learning state. */
(function(root){
 'use strict';
 const NS='http://www.w3.org/2000/svg';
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
   const width=Math.max(34,...title.map(s=>measure(s,size)),...notes.map(s=>measure(s,12)))+18;
   const height=Math.max(32,title.length*(size+5)+notes.length*17+(notes.length?5:0)+10);
   const n={...source,depth,parent,size,titleLines:title,noteLines:notes,width,height,children:[]};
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
  const graph=layout(tree),byKey=new Map(graph.nodes.map(n=>[n.key,n]));
  host.innerHTML='<div class="kb-mindmap-toolbar"><strong>知识导图</strong><div class="kb-mindmap-search"><input type="search" placeholder="搜索特征、考点" aria-label="搜索导图"><button type="button" data-map-action="next" aria-label="下一个匹配">↓</button><span data-map-count aria-live="polite"></span></div><div class="kb-mindmap-controls"><button type="button" data-map-action="same">有一样</button><button type="button" data-map-action="different">没有一样</button><button type="button" data-map-action="current">当前位置</button><button type="button" data-map-action="fit">全览</button><button type="button" data-map-action="out" aria-label="缩小">−</button><span data-map-zoom></span><button type="button" data-map-action="in" aria-label="放大">+</button><button type="button" data-figure-overview-close>关闭</button></div></div><div class="kb-mindmap-viewport" tabindex="0" aria-label="思维导图画布，可拖动、缩放"><svg xmlns="http://www.w3.org/2000/svg" class="kb-mindmap-svg" aria-label="图形推理3+3知识导图"><g class="kb-mindmap-world"></g></svg></div><div class="kb-mindmap-footer"><span>拖动空白移动 · 滚轮 / 双指缩放 · 点击节点定位正文</span></div>';
  const viewport=host.querySelector('.kb-mindmap-viewport'),svg=host.querySelector('svg'),world=host.querySelector('.kb-mindmap-world');
  const input=host.querySelector('input'),count=host.querySelector('[data-map-count]'),zoomText=host.querySelector('[data-map-zoom]');
  const el=(name,attrs,parent)=>{const n=doc.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,String(v));if(parent)parent.append(n);return n};
  const wires=el('g',{'class':'kb-mindmap-wires','aria-hidden':'true'},world);
  const selected=byKey.get(currentKey);
  const ancestors=new Set();
  for(let n=selected;n;n=n.parent)ancestors.add(n.key);
  for(const {parent:p,child:c} of graph.edges){
   const x=p.x+p.width,y=p.y+p.height/2,xx=c.x,yy=c.y+c.height/2,m=x+(xx-x)*.5;
   el('path',{d:'M'+x+' '+y+' C'+m+' '+y+' '+m+' '+yy+' '+xx+' '+yy,'class':'kb-mindmap-edge'+(ancestors.has(c.key)?' is-current-path':'')},wires);
  }
  const labels=el('g',{'class':'kb-mindmap-labels'},world),elements=new Map();
  for(const n of graph.nodes){
   const group=el('g',{transform:'translate('+n.x+' '+n.y+')','class':'kb-mindmap-node'+(n.practice?' is-practice':'')+(n.feature?' is-feature':'')+(n.depth<3?' is-major':'')+(ancestors.has(n.key)?' is-current-path':'')+(n===selected?' is-current':''),tabindex:0,role:'button','aria-label':n.title,'data-map-key':n.key},labels);
   if(n.target){group.setAttribute('data-figure-nav-target',n.target);group.setAttribute('data-figure-nav-topic',n.topic)}
   el('rect',{class:'kb-mindmap-hit',width:n.width,height:n.height,rx:5},group);
   let y=5+n.size;
   const title=el('text',{class:'kb-mindmap-title',x:9,'font-size':n.size,y},group);
   for(const line of n.titleLines){const t=el('tspan',{x:9,y},title);t.textContent=line;y+=n.size+5}
   if(n.noteLines.length){
    y+=7;
    const note=el('text',{class:'kb-mindmap-note','font-size':12,x:9,y},group);
    for(const line of n.noteLines){const t=el('tspan',{x:9,y},note);t.textContent=line;y+=17}
   }
   const tip=el('title',{},group);tip.textContent=[n.title,...(n.notes||[])].join('\n');
   elements.set(n.key,group);
  }
  let w=1,h=1,scale=1,x=0,y=0,fitScale=1,disposed=false;
  let matches=[],matchIndex=-1;
  const pointers=new Map();
  let drag=null,pinch=null,suppressUntil=0;
  function paint(){
   world.setAttribute('transform','translate('+x+' '+y+') scale('+scale+')');
   zoomText.textContent=Math.round(scale*100)+'%';
  }
  function size(){
   const box=viewport.getBoundingClientRect();
   w=Math.max(1,box.width);h=Math.max(1,box.height);
   svg.setAttribute('viewBox','0 0 '+w+' '+h);
   fitScale=Math.min(1,(w-24)/graph.width,(h-24)/graph.height);
   fitScale=Math.max(.02,fitScale);
  }
  function fit(bounds={left:0,top:0,right:graph.width,bottom:graph.height}){
   size();
   scale=clamp(Math.min((w-36)/Math.max(1,bounds.right-bounds.left),(h-36)/Math.max(1,bounds.bottom-bounds.top)),fitScale*.8,1.1);
   x=w/2-(bounds.left+bounds.right)*scale/2;
   y=h/2-(bounds.top+bounds.bottom)*scale/2;paint();
  }
  function center(n,readable=true){
   if(!n)return;
   size();
   if(readable)scale=Math.max(scale,1);
   x=w/2-(n.x+n.width/2)*scale;
   y=h/2-(n.y+n.height/2)*scale;paint();
  }
  function zoom(factor,cx=w/2,cy=h/2){
   const next=clamp(scale*factor,Math.max(.02,fitScale*.8),3);
   x=cx-(cx-x)*next/scale;y=cy-(cy-y)*next/scale;scale=next;paint();
  }
  function point(e){const r=viewport.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
  function activate(n){
   if(!n)return;
   if(n.topic){onNavigate(n);return}
   fit(n.bounds);
  }
  function selectMatch(i){
   elements.forEach(g=>g.classList.remove('is-match-current'));
   if(!matches.length){matchIndex=-1;count.textContent=input.value.trim()?'0 项':'';return}
   matchIndex=(i+matches.length)%matches.length;
   const n=matches[matchIndex];elements.get(n.key).classList.add('is-match-current');center(n);
   count.textContent=(matchIndex+1)+'/'+matches.length;
  }
  function search(){
   const term=input.value.trim().toLocaleLowerCase();
   matches=term?graph.nodes.filter(n=>[n.title,...(n.notes||[])].some(t=>t.toLocaleLowerCase().includes(term))):[];
   if(term)matches.sort((a,b)=>Number(b.title.toLocaleLowerCase()===term)-Number(a.title.toLocaleLowerCase()===term));
   const keys=new Set(matches.map(n=>n.key));
   elements.forEach((g,k)=>g.classList.toggle('is-match',keys.has(k)));
   selectMatch(0);
  }
  input.addEventListener('input',search);
  input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();if(e.shiftKey)selectMatch(matchIndex-1);else selectMatch(matchIndex+1)}});
  host.querySelector('.kb-mindmap-toolbar').addEventListener('click',e=>{
   const action=e.target.closest('[data-map-action]')?.dataset.mapAction;
   if(action==='fit')fit();
   if(action==='current')center(selected||graph.nodes[0]);
   if(action==='same'||action==='different'){const n=byKey.get('chapter-'+(action==='same'?0:1));if(n)fit(n.bounds)}
   if(action==='in')zoom(1.25);
   if(action==='out')zoom(.8);
   if(action==='next')selectMatch(matchIndex+1);
  });
  viewport.addEventListener('wheel',e=>{e.preventDefault();const p=point(e);zoom(Math.exp(-clamp(e.deltaY,-180,180)*.0035),p.x,p.y)},{passive:false});
  viewport.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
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
  viewport.addEventListener('click',e=>{
   if(Date.now()<suppressUntil)return;
   const key=e.target.closest('[data-map-key]')?.dataset.mapKey;
   if(key)activate(byKey.get(key));
  });
  viewport.addEventListener('dblclick',e=>{if(!e.target.closest('[data-map-key]')){const p=point(e);zoom(1.5,p.x,p.y)}});
  viewport.addEventListener('keydown',e=>{
   const key=e.target.closest('[data-map-key]')?.dataset.mapKey;
   if(key&&(e.key==='Enter'||e.key===' ')){e.preventDefault();activate(byKey.get(key));return}
   if(e.key==='+'||e.key==='='){e.preventDefault();zoom(1.25)}
   else if(e.key==='-'){e.preventDefault();zoom(.8)}
   else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();x+=e.key==='ArrowLeft'?80:e.key==='ArrowRight'?-80:0;y+=e.key==='ArrowUp'?80:e.key==='ArrowDown'?-80:0;paint();
   }
  });
  viewport.addEventListener('focusin',e=>{
   const n=byKey.get(e.target.closest('[data-map-key]')?.dataset.mapKey);
   if(n&&(n.x*scale+x<0||n.y*scale+y<0||(n.x+n.width)*scale+x>w||(n.y+n.height)*scale+y>h))center(n);
  });
  let resizeObserver;
  function resize(){
   if(disposed||!host.open)return;
   const oldW=w,oldH=h;size();x+=(w-oldW)/2;y+=(h-oldH)/2;paint();
  }
  if(win.ResizeObserver){resizeObserver=new win.ResizeObserver(resize);resizeObserver.observe(viewport)}
  fit();
  if(w<700&&selected)center(selected);
  return {destroy(){disposed=true;resizeObserver?.disconnect()},focus(key){center(byKey.get(key))}};
 }
 const api={layout,mount};
 root.ExamFigureMindmap=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
