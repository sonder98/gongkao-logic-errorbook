// Headless Pencil interaction regression checks, no browser dependencies.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

(async()=>{
class Element {
 constructor(id){
  this.id=id;this.hidden=true;this.disabled=false;this.textContent='';
  this.attrs={};this.dataset={};this.handlers=new Map();this.width=0;this.height=0;
  this.children=[];this.parentElement=null;this.isConnected=false;this.className='';
  this.clientWidth=680;this.clientHeight=720;
  const flags=new Set();
  this.classList={
   add:v=>flags.add(v),remove:v=>flags.delete(v),contains:v=>flags.has(v),
   toggle:(v,state)=>{if(state)flags.add(v);else flags.delete(v)}
  };
 }
 addEventListener(type,fn){this.handlers.set(type,fn)}
 removeEventListener(type,fn){if(this.handlers.get(type)===fn)this.handlers.delete(type)}
 emit(type,event={target:this}){const listener=this.handlers.get(type);assert.ok(listener,'Handler '+type);listener(event)}
 click(){this.emit('click',{target:this})}
 focus(){documentMock.activeElement=this}
 append(...items){for(const item of items){item.parentElement=this;this.children.push(item);item.setConnected(this.isConnected)}}
 setConnected(value){this.isConnected=value;for(const child of this.children)child.setConnected(value)}
 remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(item=>item!==this);this.parentElement=null}this.setConnected(false)}
 setAttribute(k,v){this.attrs[k]=v}
 getAttribute(k){return this.attrs[k]}
 getBoundingClientRect(){return {left:0,top:0,width:680,height:720}}
 setPointerCapture(){}
 getContext(){return {
  setTransform(){},clearRect(){renderedPoints.length=0},beginPath(){},arc(x,y){renderedPoints.push([x,y])},fill(){},
  moveTo(x,y){renderedPoints.push([x,y])},lineTo(x,y){renderedPoints.push([x,y])},
  stroke(){},set lineCap(v){},set lineJoin(v){},
  set strokeStyle(v){},set fillStyle(v){},set lineWidth(v){}
 }}
}
const documentHandlers=new Map();
const documentMock={
 body:new Element('body'),documentElement:new Element('html'),activeElement:null,
 getElementById:id=>nodes.get(id)||null,
 createElement:tag=>new Element(tag),
 addEventListener:(type,fn)=>documentHandlers.set(type,fn),
 removeEventListener:(type,fn)=>{if(documentHandlers.get(type)===fn)documentHandlers.delete(type)}
};
documentMock.body.setConnected(true);
const storage=new Map(),raf=new Map(),windowHandlers=new Map(),renderedPoints=[];
let nodes=new Map(),nextRaf=0,nativeConfirmCalls=0,selectionClears=0;
const selection={isCollapsed:false,removeAllRanges(){this.isCollapsed=true;selectionClears++}};
const flushFrames=()=>{
 while(raf.size){
  const callbacks=[...raf.values()];
  raf.clear();
  for(const callback of callbacks)callback();
 }
};
function fresh(){
 nodes=new Map(['scratchZone','knowledgeCard','scratchOverlay','scratchCanvas','openScratch','openKnowledgeScratch',
  'scratchDone','scratchClear','scratchUndo','scratchMode'].map(id=>[id,new Element(id)]));
 nodes.forEach(element=>element.setConnected(true));
 return Object.fromEntries(nodes);
}
function pointer(type,x,y,id=9){
 return {pointerType:type,pointerId:id,isPrimary:true,button:0,clientX:x,clientY:y,
   cancelable:true,preventDefault(){}};
}
const context={
 navigator:{userAgent:'Macintosh',maxTouchPoints:5},
 window:{
  devicePixelRatio:2,scrollX:0,scrollY:0,getSelection:()=>selection,
  addEventListener:(type,handler)=>windowHandlers.set(type,handler),
  removeEventListener:(type,handler)=>{if(windowHandlers.get(type)===handler)windowHandlers.delete(type)}
 },
 document:documentMock,
 localStorage:{
  getItem:k=>storage.has(k)?storage.get(k):null,
  setItem:(k,v)=>storage.set(k,String(v)),
  removeItem:k=>storage.delete(k)
 },
 requestAnimationFrame:cb=>{const id=++nextRaf;raf.set(id,cb);return id},
 cancelAnimationFrame:id=>raf.delete(id),
 ResizeObserver:class{observe(){}disconnect(){}},
 confirm:()=>{nativeConfirmCalls++;return true}
};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../src/interaction/scratch-overlay.js'),'utf8'),context);
const scratch=context.window.ExamScratch;
const key='exam_scratch_v1:guest:q1';
assert.equal(scratch.isDrawing(),false,'Before mounting there is no active Pencil stroke');
let elements=fresh();
scratch.mount('q1','guest');
assert.equal(scratch.isDrawing(),false,'Idle canvas is not drawing');
assert.equal(scratch.isOpen(),false);
elements.openScratch.onclick();
assert.equal(scratch.isOpen(),true);
assert.equal(elements.scratchOverlay.hidden,false);
assert.equal(elements.openScratch.getAttribute('aria-expanded'),'true');
assert.equal(elements.openScratch.textContent,'✓ 完成');
assert.equal(elements.openScratch.classList.contains('is-active'),true);

assert.equal(documentMock.documentElement.classList.contains('scratch-session-active'),true);
assert.equal(selectionClears,1,'Opening clears an existing text selection');
const cancelled=(type,target=elements.scratchCanvas)=>{
 let prevented=false;
 documentHandlers.get(type)({target,cancelable:true,preventDefault(){prevented=true}});
 return prevented;
};
assert.equal(cancelled('contextmenu'),true);
assert.equal(cancelled('selectstart'),true);
assert.equal(cancelled('touchstart'),true);
assert.equal(cancelled('touchmove'),true);
assert.equal(cancelled('touchstart',{closest:()=>true}),false,'Toolbar taps are not blocked');
selection.isCollapsed=false;
documentHandlers.get('selectionchange')();
assert.equal(selectionClears,2,'New selections are removed while scratch is open');
const draw=(type,id=9)=>{
 elements.scratchCanvas.emit('pointerdown',pointer(type,100,180,id));
 elements.scratchCanvas.emit('pointermove',pointer(type,160,200,id));
 elements.scratchCanvas.emit('pointerup',pointer(type,160,200,id));
};
const clearDraft=async(action,expectedTitle)=>{
 const pending=elements.scratchClear.onclick();
 const backdrop=documentMock.body.children.at(-1);
 assert.ok(backdrop,'Clear opens an in-app modal');
 const dialog=backdrop.children[0];
 assert.equal(dialog.attrs.role,'alertdialog');
 assert.equal(dialog.attrs['aria-modal'],'true');
 assert.equal(dialog.children[0].textContent,expectedTitle);
 const actions=dialog.children[2],cancel=actions.children[0],confirm=actions.children[1];
 const focusFrame=[...raf.entries()].at(-1);
 if(focusFrame){raf.delete(focusFrame[0]);focusFrame[1]()}
 assert.equal(documentMock.activeElement,cancel,'Initial focus enters the dialog');
 if(action==='cancel')cancel.click();
 else if(action==='confirm')confirm.click();
 else if(action==='backdrop')backdrop.emit('click',{target:backdrop});
 else if(action==='escape'){
  const keydown=documentHandlers.get('keydown');
  assert.equal(typeof keydown,'function');
  keydown({key:'Escape',preventDefault(){},stopPropagation(){}});
 }else throw new Error('Unknown clear action '+action);
 await pending;
 assert.equal(documentMock.body.children.includes(backdrop),false,'The dialog is removed after closing');
 assert.equal(documentMock.activeElement,elements.scratchClear,'Focus returns to the clear button');
};
draw('touch');assert.equal(storage.has(key),false,'Finger does not paint');
draw('pen');assert.equal(JSON.parse(storage.get(key)).length,1);
assert.equal(JSON.parse(storage.get(key))[0].points.length,2);
assert.equal(JSON.parse(storage.get(key))[0].origin.length,4);
assert.equal(JSON.parse(storage.get(key))[0].anchor,'viewport',
 'New strokes use viewport anchors');
assert.deepEqual(JSON.parse(storage.get(key))[0].origin,[0,0,680,720]);
draw('mouse',10);assert.equal(JSON.parse(storage.get(key)).length,2);
elements.scratchUndo.onclick();assert.equal(JSON.parse(storage.get(key)).length,1);
flushFrames();
const fixedRender=renderedPoints.map(point=>[...point]);
assert.deepEqual(fixedRender,[[100,180],[160,200]]);
elements.scratchMode.onclick();assert.equal(elements.scratchOverlay.classList.contains('is-scrolling'),true);
assert.equal(cancelled('touchstart'),false,'Scroll mode permits native touch scroll');
assert.equal(cancelled('touchmove'),false);
assert.equal(cancelled('contextmenu'),true,'Scroll mode still prevents callouts');
draw('pen',11);assert.equal(JSON.parse(storage.get(key)).length,1,'Scrolling must not draw');
context.window.scrollY=320;
windowHandlers.get('scroll')();
flushFrames();
assert.deepEqual(renderedPoints,fixedRender,'Viewport ink remains at the same screen coordinates while the page scrolls');
elements.scratchMode.onclick();assert.equal(elements.scratchOverlay.classList.contains('is-scrolling'),false);

// Legacy document-anchored ink is migrated at its current on-screen position.
scratch.unmount();
context.window.scrollY=120;
storage.set(key,JSON.stringify([{points:[[0.25,0.5]],origin:[100,200,680,720]}]));
elements=fresh();
scratch.mount('q1','guest');
elements.openScratch.onclick();
elements.scratchMode.onclick();
flushFrames();
const migrated=JSON.parse(storage.get(key))[0];
assert.equal(migrated.anchor,'viewport');
assert.deepEqual(migrated.origin,[0,0,680,720]);
assert.ok(Math.abs(migrated.points[0][0]-(270/680))<1e-9);
assert.ok(Math.abs(migrated.points[0][1]-(440/720))<1e-9);
const migratedRender=renderedPoints.map(point=>[...point]);
assert.equal(migratedRender.length,1);
assert.ok(Math.abs(migratedRender[0][0]-270)<1e-9);
assert.ok(Math.abs(migratedRender[0][1]-440)<1e-9);
context.window.scrollY=480;
windowHandlers.get('scroll')();
flushFrames();
assert.deepEqual(renderedPoints,migratedRender,'Migrated legacy ink stays fixed after later scrolling');
elements.scratchMode.onclick();
await clearDraft('cancel','清空题目草稿');
assert.equal(JSON.parse(storage.get(key)).length,1,'Cancel clear preserves the draft');
await clearDraft('escape','清空题目草稿');
assert.equal(JSON.parse(storage.get(key)).length,1,'Escape preserves the draft');
await clearDraft('backdrop','清空题目草稿');
assert.equal(JSON.parse(storage.get(key)).length,1,'Backdrop click preserves the draft');
await clearDraft('confirm','清空题目草稿');
assert.equal(storage.has(key),false,'Only explicit confirmation clears the draft');
assert.equal(nativeConfirmCalls,0,'The browser-native confirm API is never used');
draw('pen',12);assert.equal(JSON.parse(storage.get(key)).length,1);
elements.openScratch.onclick();assert.equal(scratch.isOpen(),false,'Fixed FAB also closes the overlay');
assert.equal(elements.openScratch.textContent,'✎ 草稿');
assert.equal(elements.openScratch.getAttribute('aria-expanded'),'false');
elements.openScratch.onclick();assert.equal(scratch.isOpen(),true,'Fixed FAB reopens without returning to top');
elements.scratchDone.onclick();assert.equal(scratch.isOpen(),false);
assert.equal(elements.scratchOverlay.hidden,true);
assert.equal(documentMock.documentElement.classList.contains('scratch-session-active'),false);
for(const type of ['contextmenu','selectstart','selectionchange','touchstart','touchmove'])assert.equal(documentHandlers.has(type),false,'Closing releases '+type);
elements=fresh();scratch.mount('q1','guest');
assert.equal(scratch.isOpen(),false,'Closed mode persists across mount');
elements.openScratch.onclick();assert.equal(elements.scratchUndo.disabled,false,'Restores sketch on question revisit');
assert.equal(JSON.parse(storage.get(key))[0].origin.length,4,
 'Remounting must retain the viewport coordinate space');
assert.equal(JSON.parse(storage.get(key))[0].anchor,'viewport');

elements=fresh();scratch.mount('q2','guest');assert.equal(scratch.isOpen(),false);
elements.openScratch.onclick();assert.equal(elements.scratchUndo.disabled,true,'Different question isolated');
elements=fresh();scratch.mount('q1','other-account');
elements.openScratch.onclick();assert.equal(elements.scratchUndo.disabled,true,'Different account isolated');
scratch.clearQuestions(['q1'],'guest');assert.equal(storage.has(key),false);

// Knowledge and practice share one full-screen canvas, but never share ink.
const topic='data-topic-course-07-fraction-mix';
const knowledgeKey='exam_scratch_v1:guest:knowledge:data:'+topic;
elements=fresh();
scratch.mount(topic,'guest',{kind:'knowledge',module:'data'});
assert.equal(elements.openKnowledgeScratch.hidden,false,'Knowledge launcher is available');
assert.equal(elements.openScratch.hidden,true,'Practice launcher is not active in knowledge');
elements.openKnowledgeScratch.onclick();
assert.equal(scratch.isOpen(),true);
assert.equal(elements.openKnowledgeScratch.textContent,'✓ 完成');
assert.equal(elements.openKnowledgeScratch.getAttribute('aria-label'),'完成草稿并关闭书写层');
draw('touch',22);assert.equal(storage.has(knowledgeKey),false,'Finger never draws on lessons');
draw('pen',23);assert.equal(JSON.parse(storage.get(knowledgeKey)).length,1);
assert.equal(JSON.parse(storage.get(knowledgeKey))[0].origin.length,4);
assert.equal(JSON.parse(storage.get(knowledgeKey))[0].anchor,'viewport');
assert.equal(elements.scratchCanvas.handlers.size,6,'Canvas has one set of pointer listeners');

// Rerendering the same lesson keeps the open overlay and existing strokes.
scratch.mount(topic,'guest',{kind:'knowledge',module:'data'});
assert.equal(scratch.isOpen(),true,'Same lesson remount retains writing mode');
assert.equal(elements.scratchCanvas.handlers.size,6,'Remount does not accumulate handlers');
assert.equal(elements.scratchUndo.disabled,false,'Saved lesson ink is loaded');

// Switching lesson, module or account must not leak handwriting.
scratch.mount('next-topic','guest',{kind:'knowledge',module:'data'});
assert.equal(scratch.isOpen(),false,'Different lesson closes the shield');
elements.openKnowledgeScratch.onclick();
assert.equal(elements.scratchUndo.disabled,true,'Other lesson starts with empty ink');
scratch.mount(topic,'guest',{kind:'knowledge',module:'formal'});
elements.openKnowledgeScratch.onclick();
assert.equal(elements.scratchUndo.disabled,true,'Other subject has independent ink');
scratch.mount(topic,'other-account',{kind:'knowledge',module:'data'});
elements.openKnowledgeScratch.onclick();
assert.equal(elements.scratchUndo.disabled,true,'Other account has independent ink');
scratch.mount(topic,'guest',{kind:'knowledge',module:'data'});
elements.openKnowledgeScratch.onclick();
assert.equal(elements.scratchUndo.disabled,false,'Returning to lesson restores local strokes');
assert.equal(elements.openKnowledgeScratch.getAttribute('aria-label'),'完成草稿并关闭书写层');
elements.scratchMode.onclick();
assert.equal(elements.scratchOverlay.classList.contains('is-scrolling'),true);
elements.scratchMode.onclick();
await clearDraft('confirm','清空知识点草稿');
assert.equal(storage.has(knowledgeKey),false,'Clear only removes current knowledge ink');
scratch.unmount();
assert.equal(scratch.isOpen(),false);
assert.equal(elements.openKnowledgeScratch.hidden,true);
assert.equal(elements.scratchCanvas.handlers.size,0,'Unmount detaches canvas listeners');
assert.equal(documentMock.documentElement.classList.contains('scratch-session-active'),false);
assert.equal(documentHandlers.has('selectionchange'),false,'Unmount releases selection guard');

const index=require('./app-source.cjs').readAppSource();
const overlayStart=index.indexOf('id="scratchOverlay"');
const mountStart=index.indexOf('id="openScratch"');
const knowledgeStart=index.indexOf('id="knowledgeView"');
assert.ok(overlayStart>mountStart&&overlayStart<knowledgeStart,
 'Single overlay must live outside rendered question card and practice shell');
assert.equal((index.match(/id="scratchOverlay"/g)||[]).length,1);
const stylesheet=fs.readFileSync(require('node:path').join(__dirname,'../styles/scratch-overlay.css'),'utf8');
assert.ok(stylesheet.includes('#scratchOverlay{\n position:fixed'));
assert.ok(stylesheet.includes(':is(#practiceView,#knowledgeView) .scratch-fab.is-active{z-index:120}'));
assert.ok(index.includes('id="openKnowledgeScratch"'));
assert.ok(index.includes("ExamScratch.mount(topic.id,ctx.user?.id||'guest',{kind:'knowledge',module:ctx.currentModule})"));
console.log('Full-screen Pencil scratch: practice + per-lesson ink, in-app clear confirmation, account isolation and shield OK');
})().catch(error=>{console.error(error);process.exitCode=1});

