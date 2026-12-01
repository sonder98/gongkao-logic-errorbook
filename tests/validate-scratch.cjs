// Headless Pencil interaction regression checks, no browser dependencies.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

class Element {
 constructor(id){
  this.id=id;this.hidden=true;this.disabled=false;this.textContent='';
  this.attrs={};this.handlers=new Map();this.width=0;this.height=0;
  this.clientWidth=680;this.clientHeight=720;
  const flags=new Set();
  this.classList={
   add:v=>flags.add(v),remove:v=>flags.delete(v),contains:v=>flags.has(v),
   toggle:(v,state)=>{if(state)flags.add(v);else flags.delete(v)}
  };
 }
 addEventListener(type,fn){this.handlers.set(type,fn)}
 removeEventListener(type,fn){if(this.handlers.get(type)===fn)this.handlers.delete(type)}
 emit(type,event){const listener=this.handlers.get(type);assert.ok(listener,'Handler '+type);listener(event)}
 setAttribute(k,v){this.attrs[k]=v}
 getAttribute(k){return this.attrs[k]}
 getBoundingClientRect(){return {left:0,top:0,width:680,height:720}}
 setPointerCapture(){}
 getContext(){return {
  setTransform(){},clearRect(){},beginPath(){},arc(){},fill(){},
  moveTo(){},lineTo(){},stroke(){},set lineCap(v){},set lineJoin(v){},
  set strokeStyle(v){},set fillStyle(v){},set lineWidth(v){}
 }}
}
const storage=new Map(),raf=new Map();
let nodes=new Map(),nextRaf=0,confirmAnswer=false;
function fresh(){
 nodes=new Map(['scratchZone','knowledgeCard','scratchOverlay','scratchCanvas','openScratch','openKnowledgeScratch',
  'scratchDone','scratchClear','scratchUndo','scratchMode'].map(id=>[id,new Element(id)]));
 return Object.fromEntries(nodes);
}
function pointer(type,x,y,id=9){
 return {pointerType:type,pointerId:id,isPrimary:true,button:0,clientX:x,clientY:y,
   cancelable:true,preventDefault(){}};
}
const context={
 window:{devicePixelRatio:2},
 document:{getElementById:id=>nodes.get(id)||null},
 localStorage:{
  getItem:k=>storage.has(k)?storage.get(k):null,
  setItem:(k,v)=>storage.set(k,String(v)),
  removeItem:k=>storage.delete(k)
 },
 requestAnimationFrame:cb=>{const id=++nextRaf;raf.set(id,cb);return id},
 cancelAnimationFrame:id=>raf.delete(id),
 ResizeObserver:class{observe(){}disconnect(){}},
 confirm:()=>confirmAnswer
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

const draw=(type,id=9)=>{
 elements.scratchCanvas.emit('pointerdown',pointer(type,100,180,id));
 elements.scratchCanvas.emit('pointermove',pointer(type,160,200,id));
 elements.scratchCanvas.emit('pointerup',pointer(type,160,200,id));
};
draw('touch');assert.equal(storage.has(key),false,'Finger does not paint');
draw('pen');assert.equal(JSON.parse(storage.get(key)).length,1);
assert.equal(JSON.parse(storage.get(key))[0].points.length,2);
assert.equal(JSON.parse(storage.get(key))[0].origin.length,4,
  'New strokes keep document-position anchors for scrolling');
draw('mouse',10);assert.equal(JSON.parse(storage.get(key)).length,2);
elements.scratchUndo.onclick();assert.equal(JSON.parse(storage.get(key)).length,1);

elements.scratchMode.onclick();assert.equal(elements.scratchOverlay.classList.contains('is-scrolling'),true);
draw('pen',11);assert.equal(JSON.parse(storage.get(key)).length,1,'Scrolling must not draw');
elements.scratchMode.onclick();assert.equal(elements.scratchOverlay.classList.contains('is-scrolling'),false);
elements.scratchClear.onclick();assert.equal(JSON.parse(storage.get(key)).length,1,'Cancel clear');
confirmAnswer=true;elements.scratchClear.onclick();assert.equal(storage.has(key),false);
draw('pen',12);assert.equal(JSON.parse(storage.get(key)).length,1);
elements.openScratch.onclick();assert.equal(scratch.isOpen(),false,'Fixed FAB also closes the overlay');
assert.equal(elements.openScratch.textContent,'✎ 草稿');
assert.equal(elements.openScratch.getAttribute('aria-expanded'),'false');
elements.openScratch.onclick();assert.equal(scratch.isOpen(),true,'Fixed FAB reopens without returning to top');
elements.scratchDone.onclick();assert.equal(scratch.isOpen(),false);
assert.equal(elements.scratchOverlay.hidden,true);
elements=fresh();scratch.mount('q1','guest');
assert.equal(scratch.isOpen(),false,'Closed mode persists across mount');
elements.openScratch.onclick();assert.equal(elements.scratchUndo.disabled,false,'Restores sketch on question revisit');
assert.equal(JSON.parse(storage.get(key))[0].origin.length,4,
 'Remounting must not drop the document anchor');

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
elements.scratchClear.onclick();
assert.equal(storage.has(knowledgeKey),false,'Clear only removes current knowledge ink');
scratch.unmount();
assert.equal(scratch.isOpen(),false);
assert.equal(elements.openKnowledgeScratch.hidden,true);
assert.equal(elements.scratchCanvas.handlers.size,0,'Unmount detaches canvas listeners');

const index=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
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
assert.ok(index.includes("ExamScratch.mount(topic.id,user?.id||'guest',{kind:'knowledge',module:currentModule})"));
console.log('Full-screen Pencil scratch: practice + per-lesson ink, account isolation, no handler leaks and shield OK');

