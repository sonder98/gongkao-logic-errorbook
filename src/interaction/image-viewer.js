/* Exam · mobile inline image viewer.
 * Opens linked learning diagrams inside a safe-area-aware viewport instead
 * of navigating to a raw image document. Desktop links keep their new-tab
 * behavior. Touch users can pinch/double-tap to zoom and drag to inspect.
 */
(function(root){
 'use strict';
 const TOUCH_QUERY='(max-width: 767px), (max-width: 1024px) and (pointer: coarse)';
 function create({documentRef=root.document,windowRef=root}={}){
  if(!documentRef?.body)return null;
  let viewer=null,stage=null,image=null,closeButton=null,activeAnchor=null;
  let scrollLock=null,scale=1,translateX=0,translateY=0,gesture=null,lastTap=null;
  const pointers=new Map();
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const touchViewport=()=>{
   const media=typeof windowRef.matchMedia==='function'&&windowRef.matchMedia(TOUCH_QUERY).matches;
   return !!media||(windowRef.navigator?.maxTouchPoints>0&&windowRef.innerWidth<=1024);
  };
  function applyTransform(){
   if(image)image.style.transform='translate3d('+translateX+'px,'+translateY+'px,0) scale('+scale+')';
  }
  function resetTransform(){
   scale=1;translateX=0;translateY=0;gesture=null;pointers.clear();lastTap=null;applyTransform();
  }
  function clampPan(){
   if(!stage||!image||scale<=1){scale=1;translateX=0;translateY=0;applyTransform();return}
   const rect=stage.getBoundingClientRect();
   const maxX=Math.max(0,(image.offsetWidth*scale-rect.width)/2);
   const maxY=Math.max(0,(image.offsetHeight*scale-rect.height)/2);
   translateX=clamp(translateX,-maxX,maxX);
   translateY=clamp(translateY,-maxY,maxY);
   applyTransform();
  }
  function lockPage(){
   if(scrollLock)return;
   const html=documentRef.documentElement,body=documentRef.body;
   const y=windowRef.scrollY||windowRef.pageYOffset||0;
   scrollLock={y,htmlOverflow:html.style.overflow,bodyCssText:body.style.cssText};
   html.classList.add('image-viewer-open');body.classList.add('image-viewer-open');
   html.style.overflow='hidden';
   body.style.position='fixed';body.style.top='-'+y+'px';body.style.left='0';
   body.style.right='0';body.style.width='100%';body.style.overflow='hidden';
  }
  function unlockPage(){
   if(!scrollLock)return;
   const saved=scrollLock,html=documentRef.documentElement,body=documentRef.body;
   html.classList.remove('image-viewer-open');body.classList.remove('image-viewer-open');
   html.style.overflow=saved.htmlOverflow;
   body.style.cssText=saved.bodyCssText;
   scrollLock=null;
   try{
    windowRef.scrollTo(0,saved.y);
    html.scrollTop=saved.y;body.scrollTop=saved.y;
    if(typeof windowRef.requestAnimationFrame==='function')windowRef.requestAnimationFrame(()=>windowRef.scrollTo(0,saved.y));
   }catch(_){}
  }
  function close(){
   if(!viewer||viewer.hidden)return false;
   viewer.hidden=true;
   image.removeAttribute('src');
   resetTransform();
   unlockPage();
   const previous=activeAnchor;activeAnchor=null;
   if(previous?.isConnected)previous.focus({preventScroll:true});
   return true;
  }
  function ensureViewer(){
   if(viewer)return;
   viewer=documentRef.createElement('div');
   viewer.className='image-viewer';
   viewer.hidden=true;
   viewer.setAttribute('role','dialog');
   viewer.setAttribute('aria-modal','true');
   viewer.setAttribute('aria-label','图片预览');
   viewer.setAttribute('tabindex','-1');
   viewer.innerHTML='<button class="image-viewer__close" type="button" aria-label="关闭图片预览" title="关闭">×</button>'+
    '<div class="image-viewer__stage"><img class="image-viewer__image" alt="" draggable="false"></div>'+
    '<p class="image-viewer__hint">双指缩放 · 双击放大/复原</p>';
   documentRef.body.append(viewer);
   stage=viewer.querySelector('.image-viewer__stage');
   image=viewer.querySelector('.image-viewer__image');
   closeButton=viewer.querySelector('.image-viewer__close');
   closeButton.addEventListener('click',close);
   viewer.addEventListener('click',event=>{if(event.target===viewer)close()});
   image.addEventListener('load',()=>{resetTransform();clampPan()});
   stage.addEventListener('pointerdown',onPointerDown);
   stage.addEventListener('pointermove',onPointerMove);
   stage.addEventListener('pointerup',onPointerUp);
   stage.addEventListener('pointercancel',onPointerCancel);
   stage.addEventListener('dblclick',event=>{event.preventDefault();toggleZoom()});
  }
  function open(link){
   if(!link?.href)return false;
   ensureViewer();
   activeAnchor=link;
   const source=link.querySelector('img');
   image.alt=source?.alt||link.getAttribute('aria-label')||'图片预览';
   resetTransform();
   image.src=link.href;
   lockPage();
   viewer.hidden=false;
   const focus=()=>closeButton.focus({preventScroll:true});
   if(typeof windowRef.requestAnimationFrame==='function')windowRef.requestAnimationFrame(focus);
   else focus();
   return true;
  }
  function toggleZoom(){
   if(scale>1){resetTransform();return}
   scale=2.2;translateX=0;translateY=0;clampPan();
  }
  function beginPinch(){
   const [a,b]=[...pointers.values()];
   if(!a||!b)return;
   const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   const rect=stage.getBoundingClientRect();
   gesture={type:'pinch',distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),scale,
    imageX:(mid.x-(rect.left+rect.width/2)-translateX)/scale,
    imageY:(mid.y-(rect.top+rect.height/2)-translateY)/scale};
  }
  function onPointerDown(event){
   if(event.button!==undefined&&event.button!==0)return;
   if(event.target===closeButton)return;
   event.preventDefault();
   try{stage.setPointerCapture(event.pointerId)}catch(_){}
   const point={x:event.clientX,y:event.clientY,type:event.pointerType||'mouse',time:Date.now()};
   pointers.set(event.pointerId,point);
   if(pointers.size===1){
    gesture={type:'tap',id:event.pointerId,startX:point.x,startY:point.y,moved:false,typePointer:point.type};
   }else if(pointers.size===2)beginPinch();
  }
  function onPointerMove(event){
   if(!pointers.has(event.pointerId))return;
   event.preventDefault();
   pointers.set(event.pointerId,{...pointers.get(event.pointerId),x:event.clientX,y:event.clientY});
   if(pointers.size>=2){
    if(gesture?.type!=='pinch')beginPinch();
    if(gesture?.type!=='pinch')return;
    const [a,b]=[...pointers.values()],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const rect=stage.getBoundingClientRect();
    const distance=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
    scale=clamp(gesture.scale*distance/gesture.distance,1,4);
    translateX=mid.x-(rect.left+rect.width/2)-gesture.imageX*scale;
    translateY=mid.y-(rect.top+rect.height/2)-gesture.imageY*scale;
    clampPan();
    return;
   }
   if(gesture?.type==='pan'){
    translateX=gesture.x+(event.clientX-gesture.startX);
    translateY=gesture.y+(event.clientY-gesture.startY);
    clampPan();
   }else if(gesture?.type==='tap'&&Math.hypot(event.clientX-gesture.startX,event.clientY-gesture.startY)>8){
    if(scale>1){
     gesture={type:'pan',id:event.pointerId,startX:gesture.startX,startY:gesture.startY,x:translateX,y:translateY};
     translateX=gesture.x+(event.clientX-gesture.startX);
     translateY=gesture.y+(event.clientY-gesture.startY);
     clampPan();
    }else gesture.moved=true;
   }
  }
  function onPointerUp(event){
   if(!pointers.has(event.pointerId))return;
   const pointer=pointers.get(event.pointerId);
   const isTap=gesture?.type==='tap'&&!gesture.moved&&pointers.size===1&&pointer.type==='touch';
   pointers.delete(event.pointerId);
   if(pointers.size===1){
    const remaining=[...pointers.entries()][0];
    const [id,point]=remaining;
    gesture=scale>1?{type:'pan',id,startX:point.x,startY:point.y,x:translateX,y:translateY}:
     {type:'tap',id,startX:point.x,startY:point.y,moved:true,typePointer:point.type};
   }else{
    gesture=null;
    if(!pointers.size&&isTap)registerTap(pointer);
   }
  }
  function onPointerCancel(event){
   pointers.delete(event.pointerId);
   if(pointers.size===1){
    const [id,point]=[...pointers.entries()][0];
    gesture=scale>1?{type:'pan',id,startX:point.x,startY:point.y,x:translateX,y:translateY}:null;
   }else gesture=null;
  }
  function registerTap(point){
   const now=Date.now();
   if(lastTap&&now-lastTap.time<330&&Math.hypot(point.x-lastTap.x,point.y-lastTap.y)<28){
    toggleZoom();lastTap=null;
   }else lastTap={x:point.x,y:point.y,time:now};
  }
  function onDocumentClick(event){
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const target=event.target?.closest?.('a[data-image-viewer]');
   if(!target||!touchViewport())return;
   event.preventDefault();
   open(target);
  }
  function onKeyDown(event){
   if(!viewer||viewer.hidden)return;
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}
  }
  function onResize(){if(viewer&&!viewer.hidden)clampPan()}
  documentRef.addEventListener('click',onDocumentClick);
  documentRef.addEventListener('keydown',onKeyDown,true);
  windowRef.addEventListener('resize',onResize,{passive:true});
  windowRef.visualViewport?.addEventListener('resize',onResize,{passive:true});
  return {open,close,destroy(){
   close();
   documentRef.removeEventListener('click',onDocumentClick);
   documentRef.removeEventListener('keydown',onKeyDown,true);
   windowRef.removeEventListener('resize',onResize);
   windowRef.visualViewport?.removeEventListener('resize',onResize);
   viewer?.remove();
  }};
 }
 let instance=null;
 const api={
  create,
  install(){return instance||(instance=create())},
  open(link){return api.install()?.open(link)||false},
  close(){return instance?.close()||false}
 };
 root.ExamImageViewer=api;
 if(root.document)api.install();
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
