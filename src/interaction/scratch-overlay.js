/* Transparent Apple Pencil / mouse annotation layer. No question JSON or cloud changes. */
(function (global) {
 'use strict';
 const PREFIX='exam_scratch_v1:';
 const MAX_STROKES=250;
 const MAX_POINTS=1000;
 let mounted=null,openKey=null,activeClearDialog=null;

 function deviceType(){const ua=navigator.userAgent||'',tp=navigator.maxTouchPoints||0;if(/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua))return 'mobile';if(/iPad/i.test(ua)||(/Macintosh|MacIntel/.test(ua)&&tp>1))return 'tablet';if(/Android/i.test(ua))return 'tablet';return 'desktop'}
 function storageKey(key){return PREFIX+key}
 function load(key){
  try {
   const value=JSON.parse(localStorage.getItem(storageKey(key))||'[]');
   if(!Array.isArray(value))return [];
   return value.filter(s=>s&&Array.isArray(s.points))
    .slice(-MAX_STROKES).map(s=>{
     const points=s.points.filter(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)).slice(0,MAX_POINTS);
     const o=s.origin;
     // Legacy strokes used document coordinates. New strokes are anchored
     // to the viewport; legacy strokes are converted when scroll mode begins.
     const origin=Array.isArray(o)&&o.length===4&&o.every(Number.isFinite)&&o[2]>0&&o[3]>0?o:null;
     return origin?{points,origin,anchor:s.anchor==='viewport'?'viewport':'document'}:{points};
    });
  } catch (_) {return []}
 }
 function save(m){
  try{
   if(!m.strokes.length)localStorage.removeItem(storageKey(m.key));
   else localStorage.setItem(storageKey(m.key),JSON.stringify(m.strokes));
  }catch(_){ /* Keep working if local storage is unavailable or full. */ }
 }
 function draw(m){
  if(!m.open)return;
  const canvas=m.canvas,ctx=canvas.getContext('2d');
  if(!ctx)return;
  const width=canvas.clientWidth,height=canvas.clientHeight;
  const zoneRect=m.zone.getBoundingClientRect();
  const scrollX=global.scrollX||0,scrollY=global.scrollY||0;
  const screenPoint=(stroke,p)=>{
   if(stroke.anchor==='viewport'&&stroke.origin){
    const [, ,w,h]=stroke.origin;
    return [p[0]*w,p[1]*h];
   }
   if(stroke.origin){
    const [pageX,pageY,w,h]=stroke.origin;
    return [pageX+p[0]*w-scrollX,pageY+p[1]*h-scrollY];
   }
   return [zoneRect.left+p[0]*zoneRect.width,zoneRect.top+p[1]*zoneRect.height];
  };
  const dpr=Math.min(global.devicePixelRatio||1,2);
  const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.lineCap='round';ctx.lineJoin='round';
  ctx.strokeStyle='rgba(207,72,59,.83)';
  ctx.fillStyle='rgba(207,72,59,.83)';
  ctx.lineWidth=2.8;
  for(const stroke of m.strokes){
   const points=stroke.points;
   if(!points.length)continue;
   if(points.length===1){
    const [x,y]=screenPoint(stroke,points[0]);
    ctx.beginPath();ctx.arc(x,y,1.5,0,Math.PI*2);ctx.fill();
    continue;
   }
   const [startX,startY]=screenPoint(stroke,points[0]);
   ctx.beginPath();ctx.moveTo(startX,startY);
   for(let i=1;i<points.length;i++){
    const [x,y]=screenPoint(stroke,points[i]);ctx.lineTo(x,y);
   }
   ctx.stroke();
  }
 }
 function pinStrokesToViewport(m){
  const width=m.canvas.clientWidth,height=m.canvas.clientHeight;
  if(!width||!height||!m.strokes.length)return;
  const scrollX=global.scrollX||0,scrollY=global.scrollY||0;
  const zoneRect=m.zone.getBoundingClientRect();
  let changed=false;
  for(const stroke of m.strokes){
   if(stroke.anchor==='viewport'&&stroke.origin)continue;
   const origin=stroke.origin;
   stroke.points=stroke.points.map(([x,y])=>{
    const screenX=origin?origin[0]+x*origin[2]-scrollX:zoneRect.left+x*zoneRect.width;
    const screenY=origin?origin[1]+y*origin[3]-scrollY:zoneRect.top+y*zoneRect.height;
    return [screenX/width,screenY/height];
   });
   stroke.origin=[0,0,width,height];
   stroke.anchor='viewport';
   changed=true;
  }
  if(changed)save(m);
 }
 function resize(m){
  if(!m.open)return;
  if(m.raf)cancelAnimationFrame(m.raf);
  m.raf=requestAnimationFrame(()=>{m.raf=0;if(mounted===m)draw(m)});
 }
 function finish(m){
  if(m.pointerId===null)return;
  m.pointerId=null;
  save(m);
  m.undo.disabled=!m.strokes.length;
 }
 function point(m,e){
  const rect=m.canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return null;
  const clamp=v=>Math.max(0,Math.min(1,v));
  return [clamp((e.clientX-rect.left)/rect.width),clamp((e.clientY-rect.top)/rect.height)];
 }
 function start(m,e){
  if(mounted!==m||!m.open||m.scrolling)return;
  // Tablet uses Pencil; phones accept one finger; desktop mouse is reserved for annotation tools.
  if(e.isPrimary===false){if(e.cancelable)e.preventDefault();return}
  const device=deviceType();
  if(e.pointerType==='touch'&&(device!=='mobile'||m.scrolling)){if(e.cancelable)e.preventDefault();return}
  if(e.pointerType==='mouse'&&device==='desktop')return
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(m.pointerId!==null)return;
  const pos=point(m,e);if(!pos)return;
  m.pointerId=e.pointerId;
  if(m.strokes.length>=MAX_STROKES)m.strokes.shift();
  m.strokes.push({points:[pos],origin:[0,0,m.canvas.clientWidth,m.canvas.clientHeight],anchor:'viewport'});
  try{m.canvas.setPointerCapture(e.pointerId)}catch(_){}
  if(e.cancelable)e.preventDefault();
  resize(m);
 }
 function move(m,e){
  if(e.pointerType==='touch'&&deviceType()!=='mobile'){if(m.open&&!m.scrolling&&e.cancelable)e.preventDefault();return}
  if(e.pointerId!==m.pointerId||m.pointerId===null)return;
  const stroke=m.strokes[m.strokes.length-1];
  const events=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[e];
  for(const sample of events.length?events:[e]){
   const pos=point(m,sample),last=stroke.points[stroke.points.length-1];
   if(pos&&stroke.points.length<MAX_POINTS&&Math.hypot(pos[0]-last[0],pos[1]-last[1])>.0002)stroke.points.push(pos);
  }
  if(e.cancelable)e.preventDefault();
  resize(m);
 }
 function updateLauncher(m){
  const isOpen=m.open;
  m.launch.setAttribute('aria-expanded',String(isOpen));
  m.launch.setAttribute('aria-label',isOpen?'完成草稿并关闭书写层':
   '打开透明草稿，在当前'+(m.kind==='knowledge'?'知识点':'题目')+'上书写');
  m.launch.textContent=isOpen?'✓ 完成':'✎ 草稿';
  m.launch.classList.toggle('is-active',isOpen);
 }
 function confirmClear(m,onConfirm){
  if(activeClearDialog)return;
  const backdrop=document.createElement('div');
  backdrop.className='scratch-confirm-backdrop';
  const dialog=document.createElement('section');
  dialog.className='scratch-confirm-dialog';
  dialog.setAttribute('data-scratch-key',m.key);
  dialog.setAttribute('role','alertdialog');
  dialog.setAttribute('aria-modal','true');
  dialog.setAttribute('aria-labelledby','scratchClearDialogTitle');
  dialog.setAttribute('aria-describedby','scratchClearDialogDescription');
  const title=document.createElement('h2');
  title.id='scratchClearDialogTitle';
  title.textContent=m.kind==='knowledge'?'清空知识点草稿':'清空题目草稿';
  const description=document.createElement('p');
  description.id='scratchClearDialogDescription';
  description.textContent='将删除当前'+(m.kind==='knowledge'?'知识点':'题目')+'的全部手写内容，此操作无法撤销。';
  const actions=document.createElement('div');
  actions.className='scratch-confirm-actions';
  const cancel=document.createElement('button');
  cancel.type='button';
  cancel.className='scratch-confirm-cancel';
  cancel.textContent='取消';
  const confirm=document.createElement('button');
  confirm.type='button';
  confirm.className='scratch-confirm-danger';
  confirm.textContent='清空草稿';
  actions.append(cancel,confirm);
  dialog.append(title,description,actions);
  backdrop.append(dialog);
  let settled=false;
  const settle=result=>{
   if(settled)return;
   settled=true;
   document.removeEventListener('keydown',onKeydown,true);
   backdrop.removeEventListener('click',onBackdropClick);
   backdrop.removeEventListener('wheel',preventScroll);
   backdrop.removeEventListener('touchmove',preventScroll);
   backdrop.remove();
   if(activeClearDialog?.backdrop===backdrop)activeClearDialog=null;
   if(m.clear?.isConnected)m.clear.focus({preventScroll:true});
   if(result)onConfirm();
  };
  const onKeydown=e=>{
   if(e.key==='Escape'){
    e.preventDefault();e.stopPropagation();settle(false);return;
   }
   if(e.key!=='Tab')return;
   const focused=document.activeElement;
   if(e.shiftKey&&focused===cancel){e.preventDefault();confirm.focus();return}
   if(!e.shiftKey&&focused===confirm){e.preventDefault();cancel.focus();return}
   if(!dialog.contains(focused)){e.preventDefault();cancel.focus()}
  };
  const onBackdropClick=e=>{if(e.target===backdrop)settle(false)};
  const preventScroll=e=>{if(e.cancelable)e.preventDefault()};
  cancel.addEventListener('click',()=>settle(false));
  confirm.addEventListener('click',()=>settle(true));
  backdrop.addEventListener('click',onBackdropClick);
  backdrop.addEventListener('wheel',preventScroll,{passive:false});
  backdrop.addEventListener('touchmove',preventScroll,{passive:false});
  document.addEventListener('keydown',onKeydown,true);
  activeClearDialog={owner:m,backdrop,close:settle};
  document.body.append(backdrop);
  requestAnimationFrame(()=>cancel.focus({preventScroll:true}));
 }
 // Suppress native text selection/callouts for the whole scratch session,
 // including the floating launcher outside the overlay. Scroll mode keeps
 // native touch scrolling; tool buttons and the clear dialog keep their taps.
 function clearSelection(){
  const selection=global.getSelection?.();
  if(selection&&!selection.isCollapsed)selection.removeAllRanges();
 }
 function installSelectionGuard(m){
  if(m.selectionGuard)return;
  const cancel=e=>{if(e.cancelable)e.preventDefault()};
  const onTouch=e=>{
   if(m.scrolling||e.target?.closest?.('.scratch-toolbar,.scratch-fab,.scratch-confirm-backdrop'))return;
   if(deviceType()==='mobile'&&e.target?.closest?.('#scratchCanvas'))return;
   cancel(e);
  };
  m.selectionGuard={contextmenu:cancel,selectstart:cancel,selectionchange:clearSelection,
   touchstart:onTouch,touchmove:onTouch};
  document.documentElement.classList.add('scratch-session-active');
  const focused=document.activeElement;
  if(focused?.matches?.('input,textarea,[contenteditable]:not([contenteditable="false"])'))focused.blur();
  clearSelection();
  for(const [type,handler] of Object.entries(m.selectionGuard))
   document.addEventListener(type,handler,{capture:true,passive:false});
 }
 function removeSelectionGuard(m){
  if(!m.selectionGuard)return;
  for(const [type,handler] of Object.entries(m.selectionGuard))
   document.removeEventListener(type,handler,true);
  m.selectionGuard=null;
  document.documentElement.classList.remove('scratch-session-active');
 }
 function close(m){
  finish(m);
  m.open=false;openKey=null;
  removeSelectionGuard(m);
  if(deviceType()==='desktop')document.dispatchEvent(new CustomEvent('exam:scratch-close',{detail:{key:m.key}}));
  m.overlay.hidden=true;
  m.zone.classList.remove('scratch-active');
  if(m.observer){m.observer.disconnect();m.observer=null}
  if(m.raf){cancelAnimationFrame(m.raf);m.raf=0}
  updateLauncher(m);
 }
 function open(m){
  if(mounted!==m)return;
  m.open=true;openKey=m.key;m.scrolling=false;
  if(deviceType()!=='desktop')m.zone.classList.add('scratch-active');
  m.overlay.hidden=false;
  if(deviceType()!=='desktop')installSelectionGuard(m);
  m.overlay.dataset.scratchKey=m.key;
  if(deviceType()==='desktop')document.dispatchEvent(new CustomEvent('exam:scratch-open',{detail:{key:m.key,zone:m.zone,kind:m.kind}}));
  m.overlay.classList.remove('is-scrolling');
  m.mode.textContent='滚动页面';
  updateLauncher(m);
  m.undo.disabled=!m.strokes.length;
  resize(m);
  if(typeof ResizeObserver!=='undefined'){
   m.observer=new ResizeObserver(()=>resize(m));
   m.observer.observe(m.overlay);
  }
 }
 function dispose(){
  if(!mounted)return;
  if(activeClearDialog?.owner===mounted)activeClearDialog.close(false);
  finish(mounted);
  removeSelectionGuard(mounted);
  if(deviceType()==='desktop')document.dispatchEvent(new CustomEvent('exam:scratch-close',{detail:{key:mounted.key}}));
  // Overlay is now outside the question card; hide it explicitly before
  // changing exercise or module, but preserve openKey for same-question redraw.
  mounted.overlay.hidden=true;
  mounted.overlay.classList.remove('is-scrolling');
  mounted.zone.classList.remove('scratch-active');
  mounted.launch.hidden=true;
  if(mounted.handlers){
   for(const [type,handler] of Object.entries(mounted.handlers))
    mounted.canvas.removeEventListener(type,handler);
  }
  if(mounted.observer)mounted.observer.disconnect();
  if(mounted.raf)cancelAnimationFrame(mounted.raf);
  mounted=null;
 }
 function mount(itemId,account,options={}){
  dispose();
  if(!itemId){openKey=null;return}
  const kind=options.kind==='knowledge'?'knowledge':'practice';
  const zone=document.getElementById(kind==='knowledge'?'knowledgeCard':'scratchZone');
  const launch=document.getElementById(kind==='knowledge'?'openKnowledgeScratch':'openScratch');
  if(!zone||!launch){openKey=null;return}
  // Keep all existing practice keys unchanged; knowledge ink is scoped to
  // account + module + stable topic ID and never enters question backups.
  const item=kind==='knowledge'?'knowledge:'+String(options.module||'argument')+':'+String(itemId):String(itemId);
  const key=String(account||'guest')+':'+item;
  if(openKey!==key)openKey=null;
  const m={
   key,kind,zone,overlay:document.getElementById('scratchOverlay'),
   canvas:document.getElementById('scratchCanvas'),
   launch,
   close:document.getElementById('scratchDone'),
   clear:document.getElementById('scratchClear'),
   undo:document.getElementById('scratchUndo'),
   mode:document.getElementById('scratchMode'),
   strokes:load(key),open:false,scrolling:false,pointerId:null,observer:null,raf:0
  };
  mounted=m;
  m.launch.hidden=false;
  updateLauncher(m);
  // This button is outside the re-rendered question card, so it stays
  // within reach at any scroll position, even for very long questions.
  m.launch.onclick=()=>m.open?close(m):open(m);
  m.close.onclick=()=>close(m);
  m.undo.onclick=()=>{
   finish(m);m.strokes.pop();save(m);m.undo.disabled=!m.strokes.length;resize(m);
  };
  m.clear.onclick=()=>{
   finish(m);
   if(!m.strokes.length)return;
   confirmClear(m,()=>{
    m.strokes=[];save(m);m.undo.disabled=true;resize(m);
   });
  };
  m.mode.onclick=()=>{
   finish(m);
   m.scrolling=!m.scrolling;
   if(m.scrolling)pinStrokesToViewport(m);
   m.overlay.classList.toggle('is-scrolling',m.scrolling);
   m.mode.textContent=m.scrolling?'继续书写':'滚动页面';
   resize(m);
  };
  // Block wheel movement in writing mode. Switching to scroll mode allows
  // the normal browser page scroll without touching controls underneath.
  m.overlay.onwheel=e=>{
   if(deviceType()!=='desktop'&&!m.scrolling&&e.cancelable)e.preventDefault();
   if(m.scrolling)requestAnimationFrame(()=>resize(m));
  };
  m.handlers={
   pointerdown:e=>start(m,e),
   pointermove:e=>move(m,e),
   pointerup:e=>{if(e.pointerId===m.pointerId){finish(m);resize(m)}},
   pointercancel:e=>{if(e.pointerId===m.pointerId){finish(m);resize(m)}},
   lostpointercapture:e=>{if(e.pointerId===m.pointerId){finish(m);resize(m)}},
   contextmenu:e=>e.preventDefault()
  };
  for(const [type,handler] of Object.entries(m.handlers))m.canvas.addEventListener(type,handler);
  if(openKey===key)open(m);
 }
 if(typeof global.addEventListener==='function'){
  global.addEventListener('scroll',()=>{
   if(mounted?.open&&mounted.scrolling)resize(mounted);
  },{passive:true});
  global.addEventListener('resize',()=>{if(mounted?.open)resize(mounted)},{passive:true});
 }
 function clearQuestions(ids,account){
  const scope=String(account||'guest');
  for(const id of ids){
   const key=scope+':'+id;
   try{localStorage.removeItem(storageKey(key))}catch(_){}
   if(mounted?.key===key){mounted.strokes=[];mounted.undo.disabled=true;resize(mounted)}
  }
 }
 global.ExamScratch={mount,clearQuestions,unmount:()=>{dispose();openKey=null},
  close:()=>{if(mounted?.open)close(mounted)},
  isDrawing:()=>!!mounted&&mounted.pointerId!==null,isOpen:()=>!!mounted?.open};
})(window);
