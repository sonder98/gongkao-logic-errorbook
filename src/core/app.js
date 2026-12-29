/* Exam application composition root. Classic script: retains the original route/state and boot order. */
let QUESTIONS=[];
let ARGUMENT_QUESTIONS=[],FORMAL_QUESTIONS=[],DATA_QUESTIONS=[],DATA_MATERIALS=[],ARGUMENT_KNOWLEDGE=null,FORMAL_KNOWLEDGE=null,DATA_KNOWLEDGE=null,currentModule='argument';
let VERBAL_QUESTIONS=[],VERBAL_CATEGORIES=[],verbalLoadFailed=false;
let FIGURE_KNOWLEDGE=null,QUANTITY_KNOWLEDGE=null,FIGURE_PRACTICE=[];
let KNOWLEDGE=null,knowledgeTopics=[],selectedTopic=null,knowledgeQuery='',currentView='practice',knowledgeExpanded=new Set(['foundation']);
const moduleNames={argument:'论证逻辑',formal:'形式逻辑',figure:'图形推理',data:'资料分析',verbal:'言语理解',quantity:'数量关系'};
const moduleTabs={argument:'',formal:'Formal',figure:'Figure',data:'Data',verbal:'Verbal',quantity:'Quantity'};
let lastKnowledgeModule='argument';
let lastPracticeModule='argument';
const moduleStates={
 argument:{active:null,selectedTopic:null,category:'全部',wrongOnly:false,reviewOnly:false,importantOnly:false,commentOnly:false,knowledgeQuery:'',knowledgeExpanded:new Set(['foundation']),lastNavActive:null},
 formal:{active:null,selectedTopic:null,category:'全部',wrongOnly:false,reviewOnly:false,importantOnly:false,commentOnly:false,knowledgeQuery:'',knowledgeExpanded:new Set(),lastNavActive:null},
 figure:{active:null,selectedTopic:null,category:'全部',wrongOnly:false,reviewOnly:false,importantOnly:false,commentOnly:false,knowledgeQuery:'',knowledgeExpanded:new Set(),lastNavActive:null},
 data:{active:null,selectedTopic:null,category:'全部',wrongOnly:false,reviewOnly:false,importantOnly:false,commentOnly:false,knowledgeQuery:'',knowledgeExpanded:new Set(),lastNavActive:null},
 verbal:{active:null,selectedTopic:null,category:'全部',wrongOnly:false,reviewOnly:false,importantOnly:false,commentOnly:false,knowledgeQuery:'',knowledgeExpanded:new Set(),lastNavActive:null},
 quantity:{active:null,selectedTopic:null,category:'全部',wrongOnly:false,reviewOnly:false,importantOnly:false,commentOnly:false,knowledgeQuery:'',knowledgeExpanded:new Set(),lastNavActive:null}
};
const KEY='gongkao_logic_errorbook_v1';
const APP_SCHEMA_VERSION=3;
// 部署到固定网址前，可以在这里填写 Supabase 公共配置。绝不能填写 secret/service_role key！
const CLOUD_URL='https://vqynadkbwudbsnrixojb.supabase.co';
const CLOUD_PUBLIC_KEY='sb_publishable_hW0iMrbyL6ad3yP90xAilw_jWer4x2U';
const CFG_KEY='gongkao_cloud_config_v2';
const devicePosition=ExamDevicePosition.create();
let devicePositionReady=false,lastRenderedKnowledgeId=null,positionScrollTimer=null,readingRestore=null;
let initialBootComplete=false,deferredInitialNavigation=null,lastHandledHash=location.hash;
const moduleLoadTasks=new Map();
function cancelDeferredInitialNavigation(){deferredInitialNavigation=null}
window.addEventListener('pointerdown',cancelDeferredInitialNavigation,{capture:true,passive:true});
window.addEventListener('touchstart',cancelDeferredInitialNavigation,{capture:true,passive:true});
window.addEventListener('wheel',cancelDeferredInitialNavigation,{capture:true,passive:true});
window.addEventListener('keydown',cancelDeferredInitialNavigation,{capture:true});
let pendingModuleNavigation=false;
const $=id=>document.getElementById(id), letters='ABCDE';
const studyDataLoader=ExamDataLoader.create({fetchImpl:window.fetch.bind(window),dataAnalysis:DataAnalysis});
const progressRepository=ExamProgressRepository.create({ctx:{get user(){return user},
 get state(){return state},
 get pending(){return pending},
 get cloudMeta(){return cloudMeta},
 get localSaveProblem(){return localSaveProblem},set localSaveProblem(value){localSaveProblem=value},
 get noteDrafts(){return noteDrafts},set noteDrafts(value){noteDrafts=value}},storage:localStorage,KEY,ExamPractice,ExamCloudSync,setStatus,renderCloudEntry});
const {readJSON,clone,cloudRecord,record,hasMeaningfulProgress,normalizeImportedRecord,persistUserState,loadNoteDrafts,persistNoteDrafts,userKey,pendingKey,guestPendingKey,guestBaselineKey,guestOwnerKey,lastAccountKey,metaKey,noteDraftKey}=progressRepository;
let personalReady=false;
let user=null, db=null, pending=new Set(), cloudMeta={}, syncQueue=Promise.resolve(), syncTimer=null, lastAutoPull=0;
let syncTasks=0,syncProblem=false,syncFailureMessage='',localSaveProblem=false,lastSyncSuccess=null,authRestoring=true;
let noteDrafts=readJSON(KEY+'_note_drafts');
const noteViewModes=new Map();
const notePanelOpen=new Set();
const commentedQuestionIdsByModule=new Map(),commentQuestionLoadTasks=new Map();
let noteReplacementDialog=null;
let state=readJSON(KEY), guestStartState=clone(readJSON(KEY)), active=null,category='全部',wrongOnly=false,reviewOnly=false,importantOnly=false,commentOnly=false,lastNavActive=null;
// UI-only collapsed state; do not add a field to the question progress cloud schema.
// Practice selection and immediate feedback are visit-only. Nothing is saved or synced.
function noteText(id,r){
 return ExamPersonalImport.cleanAnalysis(Object.prototype.hasOwnProperty.call(noteDrafts,id)?noteDrafts[id]:(r.note||''));
}
function noteDirty(id,r){return noteText(id,r)!==(r.note||'')}
function resizeNoteField(field){
 if(!field||field.hidden)return;
 field.style.height='auto';
 field.style.height=Math.max(124,field.scrollHeight)+'px';
}
function updateNoteControls(id){
 const button=$('saveNote'),status=$('noteStatus');
 if(!button||!status)return;
 const r=record(id),dirty=noteDirty(id,r);
 button.disabled=!dirty||!!r._syncConflict;
 const replaceButton=$('replaceAnalysis');
 if(replaceButton){replaceButton.disabled=!noteText(id,r).trim()||!!r._pendingAnalysisReplacementNote;replaceButton.textContent=r._pendingAnalysisReplacementNote?'等待云端锁定':r.analysisOverride?'用新笔记覆盖解析':'笔记替换解析'}
 status.textContent=r._syncConflict?'存在云端冲突，请先处理版本':
  dirty?'草稿已暂存本机 · 尚未提交':
  user&&pending.has(id)?'已提交 · 待云端同步':
  user?'笔记已保存':'笔记已保存在本机';
}
function showNotePreview(id,value){
 noteViewModes.set(id,true);
 if(active!==id)return;
 const field=$('note'),panel=$('notePreview'),button=$('toggleNoteMode');
 if(!field||!panel)return;
 panel.innerHTML=value.trim()?practiceCard.renderMarkdown(value,true):'<p class="note-preview-empty">暂无笔记内容</p>';
 field.hidden=true;panel.hidden=false;
 if(button){button.textContent='编辑';button.setAttribute('aria-pressed','true')}
 DataAnalysis.renderMath(panel);
}
function confirmNoteReplacement(hasPersonalAnalysis){
 if(noteReplacementDialog)return noteReplacementDialog.promise;
 let resolvePromise;
 const promise=new Promise(resolve=>{resolvePromise=resolve});
 const previousFocus=document.activeElement;
 const backdrop=document.createElement('div');
 backdrop.className='note-replacement-confirm-backdrop';
 const dialog=document.createElement('section');
 dialog.className='note-replacement-confirm-dialog';
 dialog.setAttribute('role','alertdialog');
 dialog.setAttribute('aria-modal','true');
 dialog.setAttribute('aria-labelledby','noteReplacementConfirmTitle');
 dialog.setAttribute('aria-describedby','noteReplacementConfirmDescription');
 const title=document.createElement('h2');
 title.id='noteReplacementConfirmTitle';
 title.textContent=hasPersonalAnalysis?'更新已锁定的个人解析？':'用笔记替换解析？';
 const description=document.createElement('div');
 description.id='noteReplacementConfirmDescription';
 description.className='note-replacement-confirm-description';
 const paragraphs=hasPersonalAnalysis
  ?['当前个人复盘笔记将覆盖本题的个人解析。','新笔记会先保存，再通过专用流程更新已锁定的个人解析。']
  :['当前个人复盘笔记将替换本题解析。','新笔记会先保存，再锁定为个人解析。'];
 for(const text of paragraphs){const paragraph=document.createElement('p');paragraph.textContent=text;description.append(paragraph)}
 const actions=document.createElement('div');
 actions.className='note-replacement-confirm-actions';
 const cancel=document.createElement('button');
 cancel.type='button';
 cancel.className='note-replacement-confirm-cancel';
 cancel.textContent='取消';
 const confirm=document.createElement('button');
 confirm.type='button';
 confirm.className='note-replacement-confirm-primary';
 confirm.textContent='确认替换';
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
  document.documentElement.classList.remove('note-replacement-dialog-open');
  document.body.classList.remove('note-replacement-dialog-open');
  backdrop.remove();
  if(noteReplacementDialog?.backdrop===backdrop)noteReplacementDialog=null;
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  resolvePromise(result);
 };
 const onKeydown=event=>{
  if(event.key==='Escape'){
   event.preventDefault();event.stopImmediatePropagation();settle(false);return;
  }
  if(event.key!=='Tab')return;
  event.preventDefault();event.stopImmediatePropagation();
  const focused=document.activeElement;
  if(event.shiftKey&&focused===cancel)confirm.focus();
  else if(!event.shiftKey&&focused===confirm)cancel.focus();
  else if(!dialog.contains(focused))cancel.focus();
 };
 const onBackdropClick=event=>{if(event.target===backdrop)settle(false)};
 const preventScroll=event=>{if(event.cancelable)event.preventDefault()};
 cancel.addEventListener('click',()=>settle(false));
 confirm.addEventListener('click',()=>settle(true));
 backdrop.addEventListener('click',onBackdropClick);
 backdrop.addEventListener('wheel',preventScroll,{passive:false});
 backdrop.addEventListener('touchmove',preventScroll,{passive:false});
 document.documentElement.classList.add('note-replacement-dialog-open');
 document.body.classList.add('note-replacement-dialog-open');
 document.addEventListener('keydown',onKeydown,true);
 noteReplacementDialog={backdrop,promise};
 document.body.append(backdrop);
 requestAnimationFrame(()=>cancel.focus({preventScroll:true}));
 return promise;
}
async function submitNote(id){
 const r=record(id);
 if(!noteDirty(id,r)||r._syncConflict)return;
 r.note=noteText(id,r);
 delete noteDrafts[id];
 persistNoteDrafts();
 markDirty(id);
 persistUserState();
 // Show the rendered note as soon as the local save completes. Cloud upload
 // continues asynchronously and must not require a page refresh.
 showNotePreview(id,r.note);
 updateNoteControls(id);
 if(user)await pushCloud();
}
function setStatus(message,kind=''){const el=$('authStatus');el.textContent=message;el.className='status '+kind}
const cloudOutline='M7 18H6a4.5 4.5 0 0 1-.6-9 6.5 6.5 0 0 1 12.4-1.2A5 5 0 0 1 19 18h-1';
const cloudIcons={
 guest:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.5-3 4"/><path d="M12 17h.01"/>',
 syncing:'<path d="M20 7v5h-5M4 17v-5h5M20 12a8 8 0 0 0-14-5M4 12a8 8 0 0 0 14 5"/>',
 synced:'<path d="'+cloudOutline+'"/><path d="m9 17 3 3 6-7"/>',
 error:'<path d="'+cloudOutline+'"/><path d="M12 12v5m0 3h.01"/>',
 offline:'<path d="m3 3 18 18M7 18H6a4.5 4.5 0 0 1-1-8.9M9 5.7a6.5 6.5 0 0 1 8.8 2.1A5 5 0 0 1 21 16"/>'
};
function cloudBlocked(){return Object.values(state).some(record=>record?._syncConflict)||readJSON(guestPendingKey,[]).length>0}
function renderCloudEntry(){
 const entry=$('cloudEntry'),offline=navigator.onLine===false,blocked=!!user&&cloudBlocked();
 const mode=offline?'offline':authRestoring?'syncing':!user?'guest':syncTasks?'syncing':
  syncProblem||localSaveProblem||blocked?'error':pending.size||!lastSyncSuccess?'syncing':'synced';
 const labels={guest:'尚未登录',syncing:authRestoring?'正在恢复登录':'正在同步',synced:'云端同步成功',error:'云端同步异常',offline:'当前离线'};
 if(entry.dataset.cloudState!==mode||!entry.dataset.rendered){
  entry.dataset.cloudState=mode;entry.dataset.rendered='true';$('cloudEntryIcon').innerHTML=cloudIcons[mode];
 }
 entry.title=labels[mode];entry.setAttribute('aria-label',labels[mode]+'，打开云端同步');
 $('authPanel').setAttribute('aria-busy',String(syncTasks>0||authRestoring));
 $('cloudSyncDetails').hidden=!user;
 $('cloudLastSync').textContent='最近同步成功：'+(lastSyncSuccess?new Date(lastSyncSuccess).toLocaleString('zh-CN',{hour12:false}):'—');
 $('cloudPendingCount').textContent='待同步：'+pending.size+' 条';
}
function setSyncStatus(message,kind=''){
 syncProblem=kind==='bad';
 if(syncProblem)syncFailureMessage=message;
 else if(kind==='good')syncFailureMessage='';
 setStatus(message,kind);
 if(kind==='good'&&user&&!pending.size&&!cloudBlocked()&&!localSaveProblem&&navigator.onLine!==false)lastSyncSuccess=Date.now();
 renderCloudEntry();
}
function cloudPanelOpen(){return !$('authPanel').hidden}
function toggleCloudPanel(open,restoreFocus=true){
 $('authPanel').hidden=!open;$('cloudEntry').setAttribute('aria-expanded',String(open));
 if(open){renderCloudEntry();$('closeCloudPanel').focus({preventScroll:true})}
 else if(restoreFocus)$('cloudEntry').focus({preventScroll:true});
}
$('cloudEntry').onclick=()=>toggleCloudPanel(!cloudPanelOpen());
$('closeCloudPanel').onclick=()=>toggleCloudPanel(false);
document.addEventListener('click',event=>{if(cloudPanelOpen()&&!event.target.closest('#authPanel,#cloudEntry'))toggleCloudPanel(false,false)});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&cloudPanelOpen()){event.preventDefault();event.stopImmediatePropagation();toggleCloudPanel(false)}
},true);
function uiAuth(){syncPersonalAccount();const logged=!!user;$('guestAuth').style.display=logged?'none':'block';$('memberAuth').style.display=logged?'block':'none';$('memberEmail').textContent=logged?'已登录：'+(user.email||user.id):'';renderCloudEntry()}
function markDirty(id){
 if(!id)return;
 if(user){pending.add(id);if(!syncProblem&&!cloudBlocked())setStatus(navigator.onLine===false?'当前离线 · 修改保存在本机':'本机修改等待自动同步…');renderCloudEntry()}
 else{
  const queue=new Set(readJSON(guestPendingKey,[]));
  queue.add(id);
  try{
   const baselines=readJSON(guestBaselineKey);
   if(!Object.prototype.hasOwnProperty.call(baselines,id)){
    baselines[id]=cloudRecord(guestStartState[id]||{});
    progressRepository.setItem(guestBaselineKey,JSON.stringify(baselines));
   }
   if(progressRepository.getItem(guestOwnerKey)===null)
    progressRepository.setItem(guestOwnerKey,progressRepository.getItem(lastAccountKey)||'');
   progressRepository.setItem(guestPendingKey,JSON.stringify([...queue]));
  }catch(e){setStatus('本机无法保存离线记录','bad')}
 }
}
function save(){
 if(state[active])state[active]=ExamPractice.cleanLegacy(state[active]);
 if(state[active]&&!state[active]._syncConflict)markDirty(active);
 persistUserState();
 if(user&&pending.size)scheduleSync();
}
const cloudGateway=ExamCloudGateway.create({getClient:()=>db});
const cloudService=ExamCloudService.create({ctx:{get user(){return user},set user(value){user=value},
 get db(){return db},set db(value){db=value},
 get pending(){return pending},set pending(value){pending=value},
 get cloudMeta(){return cloudMeta},set cloudMeta(value){cloudMeta=value},
 get syncQueue(){return syncQueue},set syncQueue(value){syncQueue=value},
 get syncTimer(){return syncTimer},set syncTimer(value){syncTimer=value},
 get lastAutoPull(){return lastAutoPull},set lastAutoPull(value){lastAutoPull=value},
 get syncTasks(){return syncTasks},set syncTasks(value){syncTasks=value},
 get syncProblem(){return syncProblem},set syncProblem(value){syncProblem=value},
 get syncFailureMessage(){return syncFailureMessage},set syncFailureMessage(value){syncFailureMessage=value},
 get localSaveProblem(){return localSaveProblem},set localSaveProblem(value){localSaveProblem=value},
 get lastSyncSuccess(){return lastSyncSuccess},set lastSyncSuccess(value){lastSyncSuccess=value},
 get authRestoring(){return authRestoring},set authRestoring(value){authRestoring=value},
 get state(){return state},set state(value){state=value},
 get guestStartState(){return guestStartState},set guestStartState(value){guestStartState=value}},$,window,document,navigator,repository:progressRepository,gateway:cloudGateway,KEY,CFG_KEY,CLOUD_URL,CLOUD_PUBLIC_KEY,ExamPractice,ExamCloudSync,readJSON,clone,cloudRecord,hasMeaningfulProgress,userKey,pendingKey,metaKey,guestPendingKey,guestBaselineKey,guestOwnerKey,lastAccountKey,persistUserState,persistNoteDrafts,loadNoteDrafts,setStatus,setSyncStatus,renderCloudEntry,cloudBlocked,uiAuth,refreshRenderedProgress,render});
const {scheduleSync,queueCloud,pushCloud,pullCloud,promoteGuestChanges,applyUser,setupCloud,refreshCloudAutomatically,loadSupabaseWhenOnline,useLocalConflict,useCloudConflict,installLifecycle}=cloudService;
function refreshRenderedKnowledge(){
 // Do not replace the article while its saved anchor is still being applied.
 if(readingRestore?.pending)return;
 const reading=currentDeviceReading();
 renderKnowledge();
 if(reading)restoreDeviceReading({id:selectedTopic,reading});
}
function refreshRenderedProgress(){
 if(currentModule==='figure'&&currentView==='knowledge')figurePractice.refresh();
 // Cloud/account refreshes must never pull the reader away from the current page.
 if(document.activeElement?.id==='note')updateNoteControls(active);
 else if(!ExamScratch.isDrawing()&&currentView==='practice'){
  const card=$('card'),top=card?.getBoundingClientRect().top;
  render();
  const nextTop=$('card')?.getBoundingClientRect().top;
  if(Number.isFinite(top)&&Number.isFinite(nextTop)&&Math.abs(nextTop-top)>.5)
   window.scrollBy({top:nextTop-top,behavior:'instant'});
 }
}
$('saveCloudConfig').onclick=()=>{
 const url=$('cloudUrl').value.trim(),key=$('cloudKey').value.trim();
 if(!/^https:\/\/.+/.test(url)||!key){setStatus('请输入有效 HTTPS Project URL 和公开 key','bad');return}
 progressRepository.setItem(CFG_KEY,JSON.stringify({url,key}));
 setStatus('配置已保存，请刷新页面再注册或登录。','good');
};
$('loginBtn').onclick=async()=>{
 if(!db)return setStatus('请先配置 Supabase 项目','bad');
 const email=$('authEmail').value.trim(),password=$('authPassword').value;
 if(!email||!password)return setStatus('请填写邮箱和密码','bad');
 setStatus('正在登录…');
 const {data,error}=await db.auth.signInWithPassword({email,password});
 $('authPassword').value='';
 if(error)return setStatus('登录失败：'+error.message,'bad');
 await applyUser(data.user);
};
$('signupBtn').onclick=async()=>{
 if(!db)return setStatus('请先配置 Supabase 项目','bad');
 const email=$('authEmail').value.trim(),password=$('authPassword').value;
 if(!email||password.length<6)return setStatus('请填写邮箱，并设置至少6位密码','bad');
 const emailRedirectTo=location.origin+location.pathname;
 setStatus('正在注册…');
 const {data,error}=await db.auth.signUp({email,password,options:{emailRedirectTo}});
 $('authPassword').value='';
 if(error)return setStatus('注册失败：'+error.message,'bad');
 if(data.session)await applyUser(data.user);
 else setStatus('注册请求已提交。请到邮箱点击验证链接，然后返回此网页登录。','good');
};
$('logoutBtn').onclick=async()=>{
 if(!db)return;
 if(pending.size){
  await pushCloud();
  if(pending.size)return setStatus('仍有未同步的本机记录，请联网并等待自动同步后再退出','bad');
 }
 const {error}=await db.auth.signOut();
 if(error)return setStatus('退出失败：'+error.message,'bad');
 await applyUser(null);
};
$('refreshCloud').onclick=async()=>{syncProblem=false;syncFailureMessage='';await pullCloud()};
$('importLegacy').onclick=async()=>{
 if(!user)return;
 const legacy=readJSON(KEY), keys=Object.keys(legacy).filter(k=>ARGUMENT_QUESTIONS.some(q=>q.id===k));
 if(!keys.length)return setStatus('当前浏览器没有找到旧版答题记录');
 if(!confirm('将旧版浏览器记录中的 '+keys.length+' 道题尝试导入账号？遇到已有云端记录会保留冲突，只有你确认后才能覆盖。'))return;
 downloadBackup('迁移前备份');
 keys.forEach(id=>{
  state[id]=cloudRecord(legacy[id]);
  // A guest record has no trustworthy account-cloud ancestor. An existing
  // remote row must return a version conflict instead of being replaced.
  cloudMeta[id]={version:null};markDirty(id);
 });
 persistUserState();
 render();await pushCloud();
};
installLifecycle();
let historicBankPromise=null;
async function getLegacyImage(id){
 if(!historicBankPromise){
  historicBankPromise=(async()=>{
   const res=await fetch('legacy/questions-with-original-images-20261028.html',{cache:'force-cache'});
   if(!res.ok)throw new Error('历史图片 HTTP '+res.status);
   const text=await res.text();
   const match=text.match(/const QUESTIONS=(\[[\s\S]*?\]);/);
   if(!match)throw new Error('历史图片归档格式不正确');
   return new Map(JSON.parse(match[1]).filter(q=>q.image).map(q=>[q.id,q.image]));
  })().catch(e=>{historicBankPromise=null;throw e});
 }
 const all=await historicBankPromise;
 const value=all.get(id);
 if(!value||!value.startsWith('data:image/'))throw new Error('历史题目图片不存在：'+id);
 return value;
}

let knowledgeCatalog=ExamKnowledgeCatalog.create(null);
function knowledgeTopic(id){return knowledgeCatalog.findTopic(id)}
function knowledgeSectionForTopic(id){return knowledgeCatalog.findSectionForTopic(id)}
function expandKnowledgeSectionForTopic(id){
 const section=knowledgeSectionForTopic(id);
 if(section)knowledgeExpanded=new Set([section.id]);
}
const knowledgeComments=ExamKnowledgeComments.create({getUser:()=>user,getClient:()=>db,renderMarkdown:value=>practiceCard.renderMarkdown(value,true),renderMath:node=>DataAnalysis.renderMath(node),isScratch:()=>ExamScratch.isOpen(),releaseReading:releaseReadingRestore});
const knowledgeController=ExamKnowledgeController.create({ctx:{orderedQuestions:()=>orderedQuestions(),get KNOWLEDGE(){return KNOWLEDGE},
 get QUESTIONS(){return QUESTIONS},
 get knowledgeTopics(){return knowledgeTopics},
 get figurePracticeQuestions(){return FIGURE_PRACTICE},
 get knowledgeCatalog(){return knowledgeCatalog},
 get knowledgeQuery(){return knowledgeQuery},
 get currentModule(){return currentModule},
 get currentView(){return currentView},
 get knowledgeExpanded(){return knowledgeExpanded},set knowledgeExpanded(value){knowledgeExpanded=value},
 get selectedTopic(){return selectedTopic},set selectedTopic(value){selectedTopic=value},
 get lastRenderedKnowledgeId(){return lastRenderedKnowledgeId},set lastRenderedKnowledgeId(value){lastRenderedKnowledgeId=value},
 get user(){return user}},$,document,safe,ExamPractice,DataAnalysis,ExamScratch,ExamKnowledgeSheet,ExamKnowledgeRenderer,devicePosition,knowledgeTopic,flushDeviceReading,releaseReadingRestore,restoreDeviceReading,updateViewHash,openKnowledge,openPractice,practiceQuestionLabel:q=>practiceQuestionLabel(q),onRendered:refreshKnowledgeComments});
const figurePractice=ExamFigurePractice.create({document,getRecord:id=>state[id],onAnswer:(q,letter)=>{
 const r=record(q.id);
 ExamPractice.restart(q.id);ExamPractice.select(q.id,letter);
 const result=ExamPractice.submit(q.id,q.answer,r);ExamPractice.leave();
 if(!result.accepted)return false;
 r.wrong=!result.correct;r.review=false;
 markDirty(q.id);persistUserState();if(user&&pending.size)scheduleSync();return true;
},onReveal:q=>{
 const r=record(q.id);r.review=true;markDirty(q.id);persistUserState();if(user&&pending.size)scheduleSync();
},onConflict:()=>setStatus('此题记录存在同步冲突，请先处理云端记录','bad')});
function refreshKnowledgeComments(){
 const card=$('knowledgeCard');
 figurePractice.mount(card,currentView==='knowledge'&&currentModule==='figure'?FIGURE_PRACTICE:[]);
 if(currentView==='knowledge'&&currentModule!=='figure'&&currentModule!=='quantity'&&selectedTopic&&card.querySelector('.kb-heading'))knowledgeComments.mount(card,$('academicReadingRail'),currentModule,selectedTopic);
 else knowledgeComments.unmount();
}
function renderKnowledge(directoryOnly=false){
 return knowledgeController.renderKnowledge(directoryOnly);
}
function activateModule(next){
 if(next===currentModule)return;
 groupPracticeIds=null;ExamLayout.cancelLayoutEdit?.();
 flushDeviceReading();
 releaseReadingRestore();
 pendingModuleNavigation=true;
 moduleStates[currentModule]={
  active,selectedTopic,category,wrongOnly,reviewOnly,importantOnly,commentOnly,knowledgeQuery,
  knowledgeExpanded:new Set(knowledgeExpanded),lastNavActive
 };
 currentModule=next;
 updateMobileSubjectTabs();
 ExamScratch.close();
 ExamPractice.leave();
 bindModuleResources(next);
 const saved=moduleStates[next];
 active=saved.active&&QUESTIONS.some(q=>q.id===saved.active)?saved.active:QUESTIONS[0]?.id||null;
 selectedTopic=saved.selectedTopic&&knowledgeTopics.some(t=>t.id===saved.selectedTopic)?saved.selectedTopic:knowledgeTopics[0]?.id||null;
 category=saved.category;
 if(next==='data'&&category!=='全部'){const match=DATA_QUESTIONS.find(q=>q.knowledgeNodeId===category||q.category===category);category=match?.knowledgeNodeId||'全部'}
 wrongOnly=saved.wrongOnly;reviewOnly=saved.reviewOnly;importantOnly=saved.importantOnly;commentOnly=Boolean(saved.commentOnly);
 knowledgeQuery=saved.knowledgeQuery;
 knowledgeExpanded=new Set(saved.knowledgeExpanded);lastNavActive=saved.lastNavActive;
 if(selectedTopic&&!knowledgeExpanded.size)expandKnowledgeSectionForTopic(selectedTopic);
  $('knowledgeSearch').value=knowledgeQuery;
}
// Rebind freshly loaded module resources only if that module is currently selected.
function refreshLoadedModule(module,questionsChanged=true){
 if(currentModule!==module)return;
 bindModuleResources(module);
 updateMobileSubjectTabs();
 const saved=moduleStates[module],questionBookmark=devicePosition.bookmark(module,'practice');
 if(!QUESTIONS.some(q=>q.id===active)){
  const preferred=saved.active||questionBookmark?.id;
  active=QUESTIONS.some(q=>q.id===preferred)?preferred:QUESTIONS[0]?.id||null;
 }
 if(!knowledgeTopics.some(topic=>topic.id===selectedTopic)){
  const preferred=saved.selectedTopic||devicePosition.bookmark(module,'knowledge')?.id;
  selectedTopic=knowledgeTopics.some(topic=>topic.id===preferred)?preferred:knowledgeTopics[0]?.id||null;
 }
 if(selectedTopic&&!knowledgeExpanded.size)expandKnowledgeSectionForTopic(selectedTopic);
 if(initialBootComplete){
  if(currentView==='knowledge'&&KNOWLEDGE)refreshRenderedKnowledge();
  else if(currentView==='practice'&&questionsChanged)refreshRenderedProgress();
 }
 tryRestoreDeferredInitialNavigation();
}
function moduleResources(module){
 const [questions,knowledge]={
  argument:[ARGUMENT_QUESTIONS,ARGUMENT_KNOWLEDGE],
  formal:[FORMAL_QUESTIONS,FORMAL_KNOWLEDGE],
  figure:[[],FIGURE_KNOWLEDGE],
  data:[DATA_QUESTIONS,DATA_KNOWLEDGE],
  verbal:[VERBAL_QUESTIONS,null],
  quantity:[[],QUANTITY_KNOWLEDGE]
 }[module];
 return {questions:[...questions,...personalBank.questions(module)],knowledge,topics:knowledge?.sections.flatMap(section=>section.topics)||[]};
}
function bindModuleResources(module){
 const resources=moduleResources(module);
 QUESTIONS=resources.questions;
 KNOWLEDGE=resources.knowledge;
 knowledgeCatalog=ExamKnowledgeCatalog.create(KNOWLEDGE);
 knowledgeTopics=knowledgeCatalog.topics;
}
// Device-local bookmarks are independent of cloud-synced question progress.
function hydrateDevicePosition(){
 for(const module of Object.keys(moduleStates)){
  const resources=moduleResources(module),saved=moduleStates[module];
  const question=devicePosition.bookmark(module,'practice');
  const topic=devicePosition.bookmark(module,'knowledge');
  if(question&&resources.questions.some(q=>q.id===question.id))saved.active=question.id;
  if(topic&&resources.topics.some(t=>t.id===topic.id))saved.selectedTopic=topic.id;
 }
 if(currentModule==='argument'){
  const argument=moduleStates.argument;
  if(argument.active&&moduleResources('argument').questions.some(q=>q.id===argument.active))active=argument.active;
  if(argument.selectedTopic&&knowledgeTopics.some(t=>t.id===argument.selectedTopic)){
   selectedTopic=argument.selectedTopic;
   expandKnowledgeSectionForTopic(selectedTopic);
  }
 }
}
function currentDeviceReading(){
 if(currentView!=='knowledge'||lastRenderedKnowledgeId!==selectedTopic||!selectedTopic||
    $('knowledgeView').hidden)return null;
 const card=$('knowledgeCard'),header=document.querySelector('header.academic-topbar');
 if(!card?.querySelector('.kb-heading'))return null;
 const reference=(header?.getBoundingClientRect().height||0)+17;
 let anchor=card,sectionId=null;
 for(const section of card.querySelectorAll('.kb-structured-group')){
  if(section.getBoundingClientRect().top<=reference){
   anchor=section;
   sectionId=section.id.startsWith('kb-structured-')?section.id.slice(14):null;
  }else break;
 }
 return {sectionId,offset:Math.max(0,Math.round(reference-anchor.getBoundingClientRect().top))};
}
function rememberDevicePage(){
 if(!devicePositionReady)return;
 const id=currentView==='knowledge'?selectedTopic:active;
 if(id)devicePosition.remember(currentModule,currentView,id);
}
function flushDeviceReading(){
 if(positionScrollTimer!==null){clearTimeout(positionScrollTimer);positionScrollTimer=null}
 if(!devicePositionReady||currentView!=='knowledge'||!selectedTopic||ExamKnowledgeSheet.isOpen())return;
 const restored=readingRestore;
 if(restored?.module===currentModule&&restored.id===selectedTopic){
  // Applying a bookmark must not itself overwrite that bookmark, even
  // if the restored pixel offset is clamped by a changed page layout.
  if(restored.pending)return;
  const height=document.documentElement.scrollHeight;
  if(height!==restored.height){
   restored.schedule();
   return;
  }
  if(Math.abs(window.scrollY-restored.y)<=1)return;
  releaseReadingRestore();
 }
 const reading=currentDeviceReading();
 if(reading)devicePosition.updateReading(currentModule,selectedTopic,reading);
}
function releaseReadingRestore(){
 const restored=readingRestore;
 readingRestore=null;
 restored?.dispose?.();
}
window.addEventListener('wheel',releaseReadingRestore,{passive:true});
window.addEventListener('touchmove',releaseReadingRestore,{passive:true});
window.addEventListener('pointerdown',event=>{
 if(event.clientX>=document.documentElement.clientWidth)releaseReadingRestore();
},{passive:true});
window.addEventListener('keydown',event=>{
 if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)&&
    !['INPUT','TEXTAREA','BUTTON'].includes(event.target?.tagName))releaseReadingRestore();
});
window.addEventListener('scroll',()=>{
 if(!devicePositionReady||currentView!=='knowledge')return;
 if(positionScrollTimer!==null)clearTimeout(positionScrollTimer);
 positionScrollTimer=setTimeout(flushDeviceReading,180);
},{passive:true});
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden')flushDeviceReading();
});
window.addEventListener('pagehide',flushDeviceReading);
function restoreDeviceReading(bookmark){
 if(!bookmark?.reading||currentView!=='knowledge'||bookmark.id!==selectedTopic)return;
 releaseReadingRestore();
 const module=currentModule,id=selectedTopic,reading=bookmark.reading,card=$('knowledgeCard');
 let frame=0,observer=null;
 const restored=readingRestore={module,id,pending:true,y:window.scrollY,height:document.documentElement.scrollHeight,schedule,dispose};
 const valid=()=>readingRestore===restored&&currentView==='knowledge'&&currentModule===module&&selectedTopic===id;
 function dispose(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;observer?.disconnect();
 }
 function apply(){
  frame=0;
  if(!valid()){dispose();return}
  if(ExamKnowledgeSheet.isOpen()){restored.pending=false;return}
  const section=reading.sectionId?Array.from(card.querySelectorAll('.kb-structured-group'))
   .find(el=>el.id==='kb-structured-'+reading.sectionId):null;
  const target=section||card;
  const header=document.querySelector('header.academic-topbar')?.getBoundingClientRect().height||0;
  const offset=section||!reading.sectionId?reading.offset:0;
  window.scrollTo({top:Math.max(0,window.scrollY+target.getBoundingClientRect().top-header-17+offset),behavior:'instant'});
  restored.y=window.scrollY;restored.height=document.documentElement.scrollHeight;restored.pending=false;
 }
 function schedule(){
  if(!valid()||frame||ExamKnowledgeSheet.isOpen())return;
  restored.pending=true;
  frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(apply)});
 }
 // Formula rendering, image decoding and web fonts may change the lesson
 // height after the initial scroll. Keep the saved anchor until real reading
 // input, then disconnect immediately so it never fights the reader.
 if(typeof ResizeObserver==='function'){
  observer=new ResizeObserver(()=>{if(!valid()){dispose();return}schedule()});
  observer.observe(card);
 }
 schedule();
 document.fonts?.ready.then(()=>{if(valid())schedule()}).catch(()=>{});
}

function restoreDeviceLastPage(){
 hydrateDevicePosition();
 // A route without a concrete item is not a deep link; resume the device bookmark instead.
 const route=parseHashRoute();
 const explicit=route?.id?restoreHashView():false;
 if(!explicit){
  const last=devicePosition.last();
  const resources=last?moduleResources(last.module):null;
  const validLast=last&&(last.view==='knowledge'?resources.topics:resources.questions)
   .some(item=>item.id===last.id);
  if(validLast){
   activateModule(last.module);
   if(last.view==='knowledge'){
    selectedTopic=last.id;
    expandKnowledgeSectionForTopic(last.id);
   }else active=last.id;
   switchView(last.view,false,false);
  }else render();
 }
 devicePositionReady=true;
 if(!deferredInitialNavigation)updateViewHash(explicit&&route?.anchor?route.anchor:'');
 if(currentView==='knowledge'&&!(explicit&&route?.anchor)){
  const saved=devicePosition.bookmark(currentModule,'knowledge');
  if(saved?.id===selectedTopic)restoreDeviceReading(saved);
 }
 try{performance.mark('exam:bookmark-restored')}catch(_){}
}

function updateViewHash(figureTarget=''){
 const id=currentView==='knowledge'?selectedTopic:active;
 if(deferredInitialNavigation&&
    (deferredInitialNavigation.module!==currentModule||deferredInitialNavigation.view!==currentView||deferredInitialNavigation.id!==id))
  deferredInitialNavigation=null;
 const prefix=currentModule==='argument'?'':currentModule+'/';
 history.replaceState(null,'','#'+prefix+currentView+(id?'/'+encodeURIComponent(id):'')+(currentModule==='figure'&&currentView==='knowledge'&&typeof figureTarget==='string'&&figureTarget?'/'+encodeURIComponent(figureTarget):''));
 lastHandledHash=location.hash;
 rememberDevicePage();
}
function updateMobileSubjectTabs(){
 const nav=$('mobileSubjectTabs');if(!nav)return;
 for(const button of nav.querySelectorAll('[data-module]')){
  const module=button.dataset.module;
  button.hidden=module==='figure'?!FIGURE_KNOWLEDGE:module==='quantity'?!QUANTITY_KNOWLEDGE:false;
  const active=module===currentModule;
  button.classList.toggle('is-active',active);
  button.setAttribute('aria-pressed',String(active));
 }
}
// Legacy module/mode buttons remain the desktop Study Library navigation.
// Phones use the independent compact subject row authored in index.html.
function academicPlaceTabs(){
 const tabs=document.querySelector('.site-tabs');
 if(!tabs)return;
 const practice=$('practiceView');
 if(window.matchMedia('(min-width:801px)').matches){
  const host=$(currentView==='knowledge'?'knowledgeView':'practiceView').querySelector('aside');
  if(host&&tabs.parentElement!==host)host.prepend(tabs);
 }else{
  if(tabs.nextElementSibling!==practice||tabs.parentElement!==document.body)document.body.insertBefore(tabs,practice);
  if(window.matchMedia('(max-width:767px)').matches)return;
  const selectedTab=$('tab'+moduleTabs[currentModule]+(currentView==='knowledge'?'Knowledge':'Practice'));
  const group=selectedTab?.closest('.module-group');
  if(group){
   const bar=tabs.getBoundingClientRect(),item=group.getBoundingClientRect();
   if(item.left<bar.left)tabs.scrollLeft+=item.left-bar.left;
   else if(item.right>bar.right)tabs.scrollLeft+=item.right-bar.right;
  }
 }
}
window.addEventListener('resize',academicPlaceTabs);
function switchView(view,updateHash=true,restoreReading=true){
 ExamKnowledgeSheet.close(false);
 const nextView=view==='knowledge'?'knowledge':'practice';
 const priorView=currentView,shouldRestore=restoreReading&&
  (priorView!==nextView||pendingModuleNavigation);
 if(priorView==='knowledge'&&!pendingModuleNavigation)flushDeviceReading();
 if(priorView!==nextView||pendingModuleNavigation)releaseReadingRestore();
 pendingModuleNavigation=false;
 const savedReading=shouldRestore&&nextView==='knowledge'?
  devicePosition.bookmark(currentModule,'knowledge'):null;
 if(nextView!==currentView)ExamPractice.leave();
 currentView=nextView;
 if(currentView==='knowledge')lastKnowledgeModule=currentModule;
 else lastPracticeModule=currentModule;
 $('verbalModuleTab').hidden=currentView==='knowledge';
 $('figureModuleTab').hidden=currentView!=='knowledge'||!FIGURE_KNOWLEDGE;
 $('quantityModuleTab').hidden=currentView!=='knowledge';
 updateMobileSubjectTabs();
 $('knowledgeDirectoryFab')?.classList.toggle('is-visible',currentView==='knowledge');
 if(currentView==='knowledge'){groupPracticeIds=null;ExamLayout.cancelLayoutEdit?.();ExamLayout.closeLibrary();ExamScratch.close();}
 $('knowledgeView').hidden=currentView!=='knowledge';
 $('practiceView').hidden=currentView!=='practice';
 academicPlaceTabs();
 const selected=moduleTabs[currentModule];
 for(const key of ['Knowledge','Practice','FormalKnowledge','FormalPractice','FigureKnowledge','QuantityKnowledge','DataKnowledge','DataPractice','VerbalPractice']){
  $('tab'+key).setAttribute('aria-selected',String(key===selected+(currentView==='knowledge'?'Knowledge':'Practice')));
 }
 $('knowledgeView').setAttribute('aria-labelledby','tab'+moduleTabs[lastKnowledgeModule]+'Knowledge');
 $('practiceView').setAttribute('aria-labelledby','tab'+moduleTabs[lastPracticeModule]+'Practice');
 $('academicKnowledgeMode').setAttribute('aria-pressed',String(currentView==='knowledge'));
 $('academicPracticeMode').setAttribute('aria-pressed',String(currentView==='practice'));
 if(currentView==='knowledge')renderKnowledge();else {knowledgeComments.unmount();render()}
 if(updateHash)updateViewHash();
 if(savedReading?.id===selectedTopic)restoreDeviceReading(savedReading);
}
function openKnowledge(id,scrollToArticle=false,source='button'){
 if(!knowledgeTopic(id)){
  const module=currentModule;
  void ensureModuleReady(module,'knowledge').then(()=>{
   if(currentModule===module&&knowledgeTopic(id))openKnowledge(id,scrollToArticle,source);
  }).catch(error=>console.warn('知识体系加载失败',error));
  return;
 }
 ExamKnowledgeSheet.close(false);
 // Capture the old lesson before changing selectedTopic or rebuilding its DOM.
 // Otherwise a jump from 7.4 to lesson 5 discards lesson 7's subsection.
 const sameLesson=currentView==='knowledge'&&currentModule&&selectedTopic===id;
 if(currentView==='knowledge'&&!sameLesson)flushDeviceReading();
 releaseReadingRestore();
 const savedReading=devicePosition.readingFor(currentModule,id);
 selectedTopic=id;
 knowledgeQuery='';
 $('knowledgeSearch').value='';
 expandKnowledgeSectionForTopic(id);
 switchView('knowledge',true,false);
 // Returning from a different lesson (or clicking the current lesson again)
 // resumes that lesson's own last section. New lessons still start at the top.
 if(source==='figure-node')return;
 if(savedReading?.reading){
  restoreDeviceReading(savedReading);
 }else if(source==='swipe'){
  requestAnimationFrame(()=>{
   if(currentView!=='knowledge'||selectedTopic!==id)return;
   const topbar=document.querySelector('header.academic-topbar')?.getBoundingClientRect().height||0;
   const card=$('knowledgeCard');
   const top=window.scrollY+card.getBoundingClientRect().top-topbar-12;
   window.scrollTo({top:Math.max(0,top),behavior:'instant'});
  });
 }else if(scrollToArticle)$('knowledgeCard').scrollIntoView({block:'start',behavior:'smooth'});
 else window.scrollTo({top:0,behavior:'smooth'});
}
function openPractice(id){
 groupPracticeIds=null;
 if(!QUESTIONS.some(q=>q.id===id)){
  const module=currentModule;
  void ensureModuleReady(module,'practice').then(()=>{
   if(currentModule===module&&QUESTIONS.some(q=>q.id===id))openPractice(id);
  }).catch(error=>console.warn('习题模块加载失败',error));
  return;
 }
 active=id;
 category='全部';wrongOnly=false;reviewOnly=false;importantOnly=false;commentOnly=false;
  switchView('practice',true,false);
 rememberDevicePage();
 window.scrollTo({top:0,behavior:'smooth'});
}
// Keep bookmarks from the former black-and-white chapter working.
const movedSnakeTargets=new Map([
 ['kb-structured-figure-bw-snake','figure-different-pattern-line-details-items-2'],
 ['figure-bw-snake','figure-different-pattern-line-details-items-2'],
 ['figure-bw-snake-no-ball','figure-different-pattern-line-details-items-2-subitems-1'],
 ['figure-bw-snake-no-ball-ends','figure-different-pattern-line-details-items-2-subitems-1-subitems-1'],
 ['figure-bw-snake-no-ball-count','figure-different-pattern-line-details-items-2-subitems-1-subitems-2'],
 ['figure-bw-snake-ball','figure-different-pattern-line-details-items-2-subitems-2'],
 ['figure-bw-snake-ball-intersection','figure-bw-snake-ball-intersection'],
 ['figure-bw-snake-ball-two','figure-different-pattern-line-details-items-2-subitems-2-subitems-2']
]);
function parseHashRoute(){
 let route;
 try{route=decodeURIComponent(location.hash.slice(1)).match(/^(?:(formal|figure|data|verbal|quantity)\/)?(knowledge|practice)(?:\/(.+))?$/)}
 catch(_){return null}
 if(!route||(route[1]==='quantity'&&route[2]!=='knowledge'))return null;
 const [id,anchor]=route[1]==='figure'&&route[2]==='knowledge'?(route[3]||'').split('/'): [route[3]];
 if(route[1]==='figure'&&route[2]==='knowledge'&&
    (id==='figure-black-white-strong'||id==='figure-different-pattern-count')&&movedSnakeTargets.has(anchor)){
  return {module:'figure',view:'knowledge',id:'figure-different-pattern-count',anchor:movedSnakeTargets.get(anchor)};
 }
 return {module:route[1]||'argument',view:route[2],id:id||null,...(anchor?{anchor}:{})};
}
function initialNavigationIsValid(target){
 if(!target?.id)return false;
 const resources=moduleResources(target.module);
 return (target.view==='knowledge'?resources.topics:resources.questions).some(item=>item.id===target.id);
}
function tryRestoreDeferredInitialNavigation(){
 const pending=deferredInitialNavigation;
 if(!pending||!devicePositionReady)return false;
 if(pending.source==='url'&&location.hash!==pending.hash){deferredInitialNavigation=null;return false}
 if(pending.source==='device'){
  const last=devicePosition.last();
  if(last?.module!==pending.module||last?.view!==pending.view||last?.id!==pending.id){
   deferredInitialNavigation=null;return false;
  }
 }
 if(!initialNavigationIsValid(pending))return false;
 deferredInitialNavigation=null;
 if(currentModule!==pending.module)activateModule(pending.module);
 if(pending.view==='knowledge'){
  selectedTopic=pending.id;expandKnowledgeSectionForTopic(pending.id);
  knowledgeQuery='';$('knowledgeSearch').value='';
 }else active=pending.id;
 switchView(pending.view,false,false);
 if(pending.view==='knowledge'){
  const saved=devicePosition.readingFor(pending.module,pending.id);
  if(saved?.reading)restoreDeviceReading(saved);
 }
 updateViewHash();
 return true;
}
function restoreHashView(){
 const route=parseHashRoute();
 if(!route)return false;
 const {module,view}=route;
 if(module==='verbal'&&view==='knowledge')return false;
 if(module==='figure'&&(view!=='knowledge'||!FIGURE_KNOWLEDGE))return false;
 if(module==='quantity'&&(view!=='knowledge'||!QUANTITY_KNOWLEDGE))return false;
 if(!route.id){
  if(!devicePositionReady)return false;
  const last=devicePosition.last(),available=last?moduleResources(last.module):null;
  const validLast=last&&(last.view==='knowledge'?available.topics:available.questions).some(item=>item.id===last.id);
  if(!validLast)return false;
  activateModule(last.module);
  if(last.view==='knowledge'){selectedTopic=last.id;expandKnowledgeSectionForTopic(last.id)}
  else active=last.id;
  switchView(last.view,false,false);
  updateViewHash();
  if(last.view==='knowledge'){
   const saved=devicePosition.bookmark(last.module,'knowledge');
   if(saved?.id===selectedTopic)restoreDeviceReading(saved);
  }
  return true;
 }
 const id=route.id,resources=moduleResources(module);
 // Ignore stale or unknown IDs. A valid shared URL always wins over the
 // device bookmark, but a broken link must not strand the reader.
 if(id&&!(view==='knowledge'?resources.topics:resources.questions).some(item=>item.id===id)){
  if(devicePositionReady){
   // A broken hash can also arrive via an in-page navigation, without a
   // full reload. Restore the device's last valid page and repair the URL.
   const last=devicePosition.last(),available=last?moduleResources(last.module):null;
   if(last&&(last.view==='knowledge'?available.topics:available.questions).some(item=>item.id===last.id)){
    activateModule(last.module);
    if(last.view==='knowledge'){selectedTopic=last.id;expandKnowledgeSectionForTopic(last.id)}
    else active=last.id;
    switchView(last.view,false,false);
   }
   updateViewHash();
  }
  return false;
 }
 if(devicePositionReady&&currentView==='knowledge'&&module===currentModule&&
    (view!=='knowledge'||(id&&id!==selectedTopic)))flushDeviceReading();
 activateModule(module);
 if(view==='knowledge'){
  if(id){
   selectedTopic=id;
   expandKnowledgeSectionForTopic(id);
   knowledgeQuery='';
   $('knowledgeSearch').value='';
  }
  switchView('knowledge',false,false);
 }else{
  if(id)active=id;
  switchView('practice',false,false);
 }
 if(module==='figure'&&view==='knowledge'&&route.anchor&&knowledgeController.jumpFigureNode(id,route.anchor,false)){
  if(devicePositionReady)rememberDevicePage();
  return true;
 }
 if(devicePositionReady){
  rememberDevicePage();
  const saved=view==='knowledge'?devicePosition.readingFor(module,selectedTopic):null;
  if(saved?.reading)restoreDeviceReading(saved);
 }
 return true;
}
async function loadArgumentQuestions(){
 if(ARGUMENT_QUESTIONS.length)return ARGUMENT_QUESTIONS;
 const data=await studyDataLoader.loadArgumentQuestions();
 ARGUMENT_QUESTIONS=data;
 $('questionCount').textContent=data.length;
 refreshLoadedModule('argument',true);
 return data;
}
async function loadKnowledge(){
 if(ARGUMENT_KNOWLEDGE)return ARGUMENT_KNOWLEDGE;
 try{
  ARGUMENT_KNOWLEDGE=await studyDataLoader.loadArgumentKnowledge(ARGUMENT_QUESTIONS);
  refreshLoadedModule('argument',false);
  return ARGUMENT_KNOWLEDGE;
 }catch(error){
  console.warn('知识库加载失败',error);
  if(currentModule==='argument'){
   $('knowledgeNav').textContent='知识目录加载失败';
   $('knowledgeCount').textContent='不可用';
   $('knowledgeCard').innerHTML='<div class="kb-load-state">知识体系暂时无法加载，请刷新页面重试。错题练习不受影响。</div>';
  }
  return null;
 }
}
async function loadFormalData(){
 if(FORMAL_QUESTIONS.length&&FORMAL_KNOWLEDGE)return {questions:FORMAL_QUESTIONS,knowledge:FORMAL_KNOWLEDGE};
 const loaded=await studyDataLoader.loadFormalData(ARGUMENT_QUESTIONS,ARGUMENT_KNOWLEDGE);
 FORMAL_QUESTIONS=loaded.questions;
 FORMAL_KNOWLEDGE=loaded.knowledge;
 $('questionCount').textContent=ARGUMENT_QUESTIONS.length+FORMAL_QUESTIONS.length;
 refreshLoadedModule('formal',true);
 return loaded;
}
async function loadDataAnalysis(){
 if(DATA_QUESTIONS.length&&DATA_KNOWLEDGE)return {materials:DATA_MATERIALS,questions:DATA_QUESTIONS,knowledge:DATA_KNOWLEDGE};
 const loaded=await studyDataLoader.loadDataAnalysis({
  argumentQuestions:ARGUMENT_QUESTIONS,
  formalQuestions:FORMAL_QUESTIONS,
  argumentKnowledge:ARGUMENT_KNOWLEDGE,
  formalKnowledge:FORMAL_KNOWLEDGE
 });
 DATA_MATERIALS=loaded.materials;
 DATA_QUESTIONS=loaded.questions;
 DATA_KNOWLEDGE=loaded.knowledge;
 $('questionCount').textContent=ARGUMENT_QUESTIONS.length+FORMAL_QUESTIONS.length+DATA_QUESTIONS.length;
 refreshLoadedModule('data',true);
 return loaded;
}
async function loadVerbalData(){
 if(VERBAL_CATEGORIES.length)return {categories:VERBAL_CATEGORIES,questions:VERBAL_QUESTIONS};
 try{
  const {categories,questions}=await studyDataLoader.loadVerbalData();
  VERBAL_CATEGORIES=categories;
  VERBAL_QUESTIONS=categories.flatMap(name=>questions.filter(q=>q.category===name));
  $('questionCount').textContent=ARGUMENT_QUESTIONS.length+FORMAL_QUESTIONS.length+DATA_QUESTIONS.length+questions.length;
 }catch(error){
  verbalLoadFailed=true;
  console.warn('言语理解题库加载失败',error);
 }
 refreshLoadedModule('verbal',true);
 return {categories:VERBAL_CATEGORIES,questions:VERBAL_QUESTIONS};
}
async function loadFigureKnowledge(){
 if(FIGURE_KNOWLEDGE)return FIGURE_KNOWLEDGE;
 try{
  const book=await studyDataLoader.loadFigureKnowledge();
  FIGURE_PRACTICE=await studyDataLoader.loadFigurePractice(book).catch(error=>{console.warn('图形推理专项练习加载失败',error);return []});
  FIGURE_KNOWLEDGE=book;
  $('figureModuleTab').hidden=currentView!=='knowledge';
  refreshLoadedModule('figure',false);
  return FIGURE_KNOWLEDGE;
 }catch(error){
  console.warn('图形推理知识体系加载失败',error);
  return null;
 }
}
async function loadQuantityKnowledge(){
 if(QUANTITY_KNOWLEDGE)return QUANTITY_KNOWLEDGE;
 QUANTITY_KNOWLEDGE=await studyDataLoader.loadQuantityKnowledge();
 refreshLoadedModule('quantity',false);
 return QUANTITY_KNOWLEDGE;
}
function ensureModuleReady(module,view){
 const pending=moduleLoadTasks.get(module);
 if(pending)return pending.then(()=>ensureModuleReady(module,view));
 const task=(async()=>{
  if(module==='verbal'){if(!VERBAL_CATEGORIES.length)await loadVerbalData();return}
  if(module==='figure'){if(!FIGURE_KNOWLEDGE)await loadFigureKnowledge();return}
  if(module==='quantity'){if(!QUANTITY_KNOWLEDGE)await loadQuantityKnowledge();return}
  if(module==='argument'){
   if(!ARGUMENT_QUESTIONS.length)await loadArgumentQuestions();
   if(view==='knowledge'&&!ARGUMENT_KNOWLEDGE)await loadKnowledge();
   return;
  }
  if(module==='formal'){
   await ensureModuleReady('argument','knowledge');
   if(!FORMAL_QUESTIONS.length||!FORMAL_KNOWLEDGE)await loadFormalData();
   return;
  }
  if(module==='data'){
   await ensureModuleReady('formal','practice');
   if(!DATA_QUESTIONS.length||!DATA_KNOWLEDGE)await loadDataAnalysis();
  }
 })();
 const tracked=task.finally(()=>{if(moduleLoadTasks.get(module)===tracked)moduleLoadTasks.delete(module)});
 moduleLoadTasks.set(module,tracked);
 return tracked;
}
async function loadRemainingModules(){
 const core=(async()=>{
  await ensureModuleReady('argument','knowledge');
  await ensureModuleReady('formal','practice');
  await ensureModuleReady('data','practice');
 })();
 const independent=Promise.all([
  ensureModuleReady('verbal','practice'),
  ensureModuleReady('figure','knowledge'),
  ensureModuleReady('quantity','knowledge')
 ]);
 const results=await Promise.allSettled([core,independent]);
 hydrateDevicePosition();
 updatePersonalCount();
 tryRestoreDeferredInitialNavigation();
 for(const result of results)if(result.status==='rejected')console.warn('后台学习模块加载失败',result.reason);
}
 function navigateToModule(module,view){
 void ensureModuleReady(module,view).then(()=>{
  activateModule(module);
  switchView(view);
 }).catch(error=>console.warn('学习模块加载失败',error));
}
$('tabKnowledge').onclick=()=>navigateToModule('argument','knowledge');
$('tabPractice').onclick=()=>navigateToModule('argument','practice');
$('tabFormalKnowledge').onclick=()=>navigateToModule('formal','knowledge');
$('tabFormalPractice').onclick=()=>navigateToModule('formal','practice');
$('tabFigureKnowledge').onclick=()=>navigateToModule('figure','knowledge');
$('tabQuantityKnowledge').onclick=()=>navigateToModule('quantity','knowledge');
$('tabDataKnowledge').onclick=()=>navigateToModule('data','knowledge');
$('tabDataPractice').onclick=()=>navigateToModule('data','practice');
$('tabVerbalPractice').onclick=()=>navigateToModule('verbal','practice');
$('knowledgeSearch').oninput=e=>{
 if(currentModule==='figure'){
  knowledgeQuery=e.target.value;renderKnowledge(true);return;
 }
 if(ExamKnowledgeSheet.isOpen()){
  knowledgeQuery=e.target.value;
  renderKnowledge(true);
  return;
 }
 if(currentView==='knowledge')flushDeviceReading();
 knowledgeQuery=e.target.value;
 if(!knowledgeQuery.trim())expandKnowledgeSectionForTopic(selectedTopic);
 renderKnowledge();
 if(currentView==='knowledge'&&selectedTopic)updateViewHash();
};
function handleRouteHistory(){
 if(location.hash===lastHandledHash)return;
 lastHandledHash=location.hash;
 restoreHashView();
}
window.addEventListener('hashchange',handleRouteHistory);
window.addEventListener('popstate',handleRouteHistory);
window.addEventListener('pageshow',event=>{
 if(!event.persisted||!devicePositionReady)return;
 const route=parseHashRoute(),currentId=currentView==='knowledge'?selectedTopic:active;
 const target=route?.id?route:devicePosition.last();
 if(target&&(target.module!==currentModule||target.view!==currentView||target.id!==currentId))restoreHashView();
});

let groupPracticeIds=null,groupPracticeScope=null;
const practiceModel=ExamPracticeViewModel.create({ctx:{get currentModule(){return currentModule},
 get DATA_KNOWLEDGE(){return DATA_KNOWLEDGE},
  get QUESTIONS(){return QUESTIONS},
 get category(){return category},
 get wrongOnly(){return wrongOnly},
 get reviewOnly(){return reviewOnly},
 get importantOnly(){return importantOnly},
 get commentOnly(){return commentOnly},
 get commentQuestionIds(){return commentedQuestionIdsByModule.get((user?.id||'guest')+'|'+currentModule)||new Set()},
 get active(){return active},
 get groupPracticeIds(){return groupPracticeIds},get state(){return state}},ExamPractice,DataAnalysis,record});
const {orderedQuestions,practiceCategoryKey,practiceCategoryOrder,filtered,practiceQuestionNumber,hasPracticeTitle,practiceQuestionLabel,practiceSequence,latestSubmittedPractice}=practiceModel;
function layoutFor(key){
 const ids=QUESTIONS.filter(q=>practiceCategoryKey(q)===key).map(q=>q.id);
 const layout=ExamPractice.normalizeLayout(ids,state[ExamPractice.layoutKey(currentModule,key)]?.personalLayout);
 const order=practiceModel.orderedQuestionsFor(currentModule,QUESTIONS).filter(q=>practiceCategoryKey(q)===key).map(q=>q.id);
 return {...layout,order};
}
function layoutOptions(){
 const module=currentModule,scope=user?.id||'guest';
 return {module,scope,ordered:orderedQuestions(),get:layoutFor,original:key=>QUESTIONS.filter(q=>practiceCategoryKey(q)===key).map(q=>q.id),
  canEdit:()=>currentModule===module&&(user?.id||'guest')===scope,
  searchNavigate(id){
   if(currentModule!==module||(user?.id||'guest')!==scope||!QUESTIONS.some(q=>q.id===id))return false;
   if(!filtered().some(q=>q.id===id)){category='全部';wrongOnly=false;reviewOnly=false;importantOnly=false;commentOnly=false;groupPracticeIds=null}
   navigatePracticeQuestion(id,'search');
   if(ExamLayout.isDrawerOpen())ExamLayout.closeLibrary();
   return true;
  },
  preview(id){
   if(currentModule!==module||(user?.id||'guest')!==scope||!QUESTIONS.some(q=>q.id===id))return false;
   if(!filtered().some(q=>q.id===id)){category='全部';wrongOnly=false;reviewOnly=false;importantOnly=false;commentOnly=false;groupPracticeIds=null}
   navigatePracticeQuestion(id,'group-editor');
   if(!ExamLayout.isWide()&&ExamLayout.isDrawerOpen())ExamLayout.closeLibrary(true);
   return true;
  },
  commit(key,value,baseline){
   if(currentModule!==module||(user?.id||'guest')!==scope)return false;
   const id=ExamPractice.layoutKey(module,key);
   if(state[id]?._syncConflict||!ExamCloudSync.eq(layoutFor(key),baseline)){
    setStatus('题组或排序已在其他设备更新，请重新打开排序后编辑','bad');return false;
   }
   const ids=QUESTIONS.filter(q=>practiceCategoryKey(q)===key).map(q=>q.id);
   state[id]={personalLayout:ExamPractice.normalizeLayout(ids,value),personalLayoutSavedAt:new Date().toISOString()};
   groupPracticeIds=null;
   markDirty(id);persistUserState();if(user)scheduleSync();render();return true;
  },
  conflict:key=>!!state[ExamPractice.layoutKey(module,key)]?._syncConflict,
  resolve:(key,local)=>{const id=ExamPractice.layoutKey(module,key);if(local)useLocalConflict(id);else useCloudConflict(id)}
 };
}
function practiceIcon(name,progress=0){
 const paths={progress:'<circle cx="12" cy="12" r="9" opacity=".23"/><circle cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="'+progress+' 100" transform="rotate(-90 12 12)" stroke-width="2.8"/>',resume:'<path d="M4 5h10v14H4zM8 9h3M8 13h3M14 12h7m-3-3 3 3-3 3"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',review:'<path d="M6 4h12v16l-6-4-6 4z"/>',wrong:'<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>',important:'<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z"/>',arrow:'<path d="M5 12h14m-5-5 5 5-5 5"/>'};
 return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
function practiceFilterButton(id,label,enabled,count){
 return '<button type="button" class="practice-pill practice-filter" id="'+id+'Filter" data-practice-filter="'+id+'" aria-pressed="'+enabled+'" title="'+label+'">'+practiceIcon(id)+label+(count===undefined?'':' <span class="practice-count">'+count+'</span>')+'</button>';
}
function renderPracticeResumeAction(){
 const host=$('practiceResume');
 if(!host)return;
 const bookmark=latestSubmittedPractice();
 if(!bookmark){host.innerHTML='';host.hidden=true;return;}host.hidden=false;
 const moduleName=moduleNames[currentModule];
 host.innerHTML='<button type="button" class="stats-resume practice-pill" id="resumeLastPractice" data-resume-question="'+safe(bookmark.id)+'" aria-label="'+moduleName+'：上次提交第'+bookmark.number+'题，直接跳转" title="直接跳转到上次提交的题目">'+
  practiceIcon('resume')+'<span>第'+bookmark.number+'题</span>'+practiceIcon('arrow')+'</button>';
 }
 // Delegate from the persistent statistics container: the button itself is
 // recreated on every render, so its click behavior must not depend on a
 // short-lived DOM node. Also give visible feedback when it targets the
 // question that is already open.
 $('stats').addEventListener('click',event=>{
  const filter=event.target.closest('[data-practice-filter]');
  if(filter){
   groupPracticeIds=null;
   const key=filter.dataset.practiceFilter;
   if(key==='review'){reviewOnly=!reviewOnly;if(reviewOnly)wrongOnly=false}
   if(key==='wrong'){wrongOnly=!wrongOnly;if(wrongOnly)reviewOnly=false}
   if(key==='important')importantOnly=!importantOnly;
   render();if(currentView==='practice')updateViewHash();
   $(key+'Filter')?.focus({preventScroll:true});return;
  }
  const button=event.target.closest('[data-resume-question]');
  if(!button||!$('stats').contains(button))return;
  event.preventDefault();
  const id=button.dataset.resumeQuestion;
  const position=ExamPractice.catalogPosition(orderedQuestions(),id,practiceCategoryOrder());
  if(!position)return;
  const alreadyCurrent=currentView==='practice'&&active===id;
  if(active!==id)ExamPractice.leave();
  groupPracticeIds=null;openPractice(id);
  const currentButton=$('resumeLastPractice');
  if(currentButton){
   const feedback=alreadyCurrent?'当前已在第 '+position.number+' 题，已定位':'已定位到第 '+position.number+' 题';
   currentButton.title=feedback;
   currentButton.setAttribute('aria-label',feedback);
  }
  requestAnimationFrame(()=>{
   if(currentView!=='practice'||active!==id)return;
   const card=$('card');
   if(!card)return;
   card.classList.remove('resume-target-pulse');
   void card.offsetWidth;
   card.classList.add('resume-target-pulse');
   ExamLayout.scrollToPracticeTarget(card);
  });
 });
function safe(s){return String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
// Mobile practice pagination lands on the question card, not the page header.
function navigatePracticeQuestion(id,source='button'){
 if(id!==active)ExamPractice.leave();
 active=id;
 render();
 updateViewHash();
 requestAnimationFrame(()=>{
  if(currentView!=='practice'||active!==id)return;
  if(source==='swipe'||window.matchMedia('(max-width:800px)').matches){
   ExamLayout.scrollToPracticeTarget($('card'),'auto');
  }else{
   window.scrollTo({top:0,behavior:'smooth'});
  }
 });
}
// Wheel anywhere on the catalog header / filters / list scrolls the question list.
// Use non-passive listeners only in this sidebar zone. On list boundaries let the page scroll.
function initQuestionListWheel(){
 const list=$('questionList');
 const onWheel=event=>{
  // Touch gestures do not produce wheel events, so mouse/trackpad support works at any width.
  if(event.ctrlKey||!event.cancelable||Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
  const max=list.scrollHeight-list.clientHeight;
  if(max<=0)return;
  const scale=event.deltaMode===1?20:event.deltaMode===2?list.clientHeight:1;
  const next=Math.max(0,Math.min(max,list.scrollTop+event.deltaY*scale));
  if(Math.abs(next-list.scrollTop)<.5)return;
  list.scrollTop=next;
  event.preventDefault();
 };
 [list,$('filters'),$('navCount').closest('.nav-heading')].forEach(el=>
  el.addEventListener('wheel',onWheel,{passive:false}));
}
initQuestionListWheel();
const practiceCard=ExamPracticeCard.create({safe,DataAnalysis});
function practiceCommentCategory(question,module){
 if(module==='argument'){
  const section=ARGUMENT_KNOWLEDGE?.sections?.find(item=>item.topics?.some(topic=>item.title+'-'+topic.title===question.category));
  return section?.chapter?.replace(/^\d+\s*[·.、]\s*/,'')||question.category;
 }
 if(module==='formal'){
  const section=FORMAL_KNOWLEDGE?.sections?.find(item=>item.topics?.some(topic=>topic.questionIds?.includes(question.id))||
   (item.id==='formal-comprehensive'&&String(question.category||'').startsWith('综合推理-'))||
   item.title.replace(/^[一二三四五六七八九十]+、\s*/,'')===question.category);
  return section?.title?.replace(/^[一二三四五六七八九十]+、\s*/,'')||question.category;
 }
 if(module==='data'){
  const section=DATA_KNOWLEDGE?.sections?.find(item=>item.topics?.some(topic=>topic.questionIds?.includes(question.id)));
  return section?.title||question.category||'其他题型';
 }
 return question.category||'其他';
}
const practiceComments=ExamPracticeComments.create({
 getUser:()=>user,getClient:()=>db,
 getQuestions:module=>practiceModel.orderedQuestionsFor(module,module===currentModule?QUESTIONS:moduleResources(module).questions),
 getCommentCategory:practiceCommentCategory,
 getQuestionLabel:(q,questions)=>ExamPractice.categoryLabel(questions,q)+' · 第'+String(ExamPractice.categoryNumber(questions,q)).padStart(2,'0')+'题',
 renderMarkdown:(value,referenceRenderer)=>practiceCard.renderMarkdown(value,true,referenceRenderer),
 renderMath:node=>DataAnalysis.renderMath(node),
 onNavigate:(id,module)=>{if(module!==currentModule)activateModule(module);openPractice(id)}
});
window.ExamPracticeCommentsController=practiceComments;
function loadCommentedQuestionIds(module=currentModule,refresh=false){
 const key=(user?.id||'guest')+'|'+module;
 if(refresh)commentedQuestionIdsByModule.delete(key);
 if(commentedQuestionIdsByModule.has(key))return Promise.resolve(commentedQuestionIdsByModule.get(key));
 if(commentQuestionLoadTasks.has(key))return commentQuestionLoadTasks.get(key);
 const task=practiceComments.questionIdsWithComments(module).then(ids=>{
  const result=new Set(ids);commentedQuestionIdsByModule.set(key,result);
  if(module===currentModule&&commentOnly&&currentView==='practice')render();
  return result;
 }).catch(()=>{
  const result=new Set();commentedQuestionIdsByModule.set(key,result);
  if(module===currentModule&&commentOnly&&currentView==='practice')render();
  return result;
 }).finally(()=>commentQuestionLoadTasks.delete(key));
 commentQuestionLoadTasks.set(key,task);return task;
}
window.ExamMobileFilterController={
 getState:()=>({reviewOnly,wrongOnly,importantOnly,commentOnly}),
 loadComments:()=>loadCommentedQuestionIds(currentModule,true),
 apply(next){
  groupPracticeIds=null;
  reviewOnly=Boolean(next?.reviewOnly);
  wrongOnly=reviewOnly?false:Boolean(next?.wrongOnly);
  importantOnly=Boolean(next?.importantOnly);
  commentOnly=Boolean(next?.commentOnly);
  if(commentOnly&&!commentedQuestionIdsByModule.has((user?.id||'guest')+'|'+currentModule))void loadCommentedQuestionIds(currentModule);
  render();if(currentView==='practice')updateViewHash();
 }
};
function render(){if(groupPracticeScope!==(user?.id||'guest')){groupPracticeIds=null;groupPracticeScope=user?.id||'guest'}if(ExamLayout.isWide())category='全部';if(commentOnly&&!commentedQuestionIdsByModule.has((user?.id||'guest')+'|'+currentModule))void loadCommentedQuestionIds(currentModule);const f=filtered();if(!f.some(q=>q.id===active)&&f.length)active=f[0].id;
const verbalMode=currentModule==='verbal',hasTitle=hasPracticeTitle();
const unfilteredDirectory=category==='全部'&&!wrongOnly&&!reviewOnly&&!importantOnly&&!commentOnly;
const directoryCategories=verbalMode&&!wrongOnly&&!reviewOnly&&!importantOnly&&!commentOnly?VERBAL_CATEGORIES:
 currentModule==='formal'&&unfilteredDirectory?ExamPractice.formalCategoryOrder(QUESTIONS):[];
const emptyMessage=verbalMode&&verbalLoadFailed?'言语理解题库暂时无法加载，请刷新页面重试。':
 (verbalMode||currentModule==='formal')&&(!QUESTIONS.length||category!=='全部'&&!QUESTIONS.some(q=>q.category===category))?'暂无题目':
 !QUESTIONS.length?(currentModule==='data'?'暂无题目':'当前模块暂无练习题。'):'没有符合条件的题目，请调整筛选条件。';
const categoryItems=[],seenCategoryKeys=new Set();
if(verbalMode)categoryItems.push(...VERBAL_CATEGORIES.map(label=>({key:label,label})));
else if(currentModule==='formal')categoryItems.push(...ExamPractice.formalCategoryOrder(QUESTIONS).map(label=>({key:label,label})));
else for(const q of ExamPractice.catalogOrder(QUESTIONS,practiceCategoryOrder())){const key=practiceCategoryKey(q);if(!seenCategoryKeys.has(key)){seenCategoryKeys.add(key);categoryItems.push({key,label:q.category})}}
const cats=[{key:'全部',label:'全部'},...categoryItems];$('filters').innerHTML=cats.map(item=>`<button class="${category===item.key?'active':''}" data-cat="${safe(item.key)}">${safe(item.label)}</button>`).join('');
$('filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{groupPracticeIds=null;category=b.dataset.cat;render();if(currentView==='practice')updateViewHash()});
$('navCount').textContent=f.length+' / '+QUESTIONS.length+' 题';
const list=$('questionList'),oldScroll=list.scrollTop,activeChanged=lastNavActive!==active;
list.classList.add('exam-number-grid');
const mobileQuestions=verbalMode?[...new Set(f.map(q=>q.category))].flatMap(key=>{
 const members=f.filter(q=>q.category===key),labels=ExamLayout.verbalSubcategories(QUESTIONS,key);
 return labels.length?labels.flatMap(label=>members.filter(q=>(q.subcategory||'未分类')===label)):members;
}):f;
list.innerHTML=mobileQuestions.length?mobileQuestions.map((q,i)=>{
 const r=record(q.id),status=ExamPractice.getQuestionStatusMeta(q,r);
  const reviewMark=status.isReview?'<span class="nav-review-mark" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 2h8v12l-4-3-4 3z"/></svg></span>':'';
  const pin=status.isStarred?'<span class="nav-star" aria-hidden="true">★</span>':'';
  const trail=status.displayMode==='dots'
   ?'<span class="nav-trail nav-trail-dots" aria-hidden="true">'+status.history.map(correct=>'<i class="nav-dot '+(correct?'correct':'incorrect')+'"></i>').join('')+'</span>'
   :status.displayMode==='bar'
    ?'<span class="nav-trail nav-trail-bar" aria-hidden="true">'+status.barSegments.map(segment=>'<i class="nav-bar-'+(segment.correct?'correct':'wrong')+'" style="flex-grow:'+segment.count+'"></i>').join('')+'</span>'
    :'';
  const metaRow=status.hasMetaRow?'<span class="nav-meta-row"><span class="nav-flags">'+pin+reviewMark+'</span>'+trail+'<span class="nav-summary">'+safe(status.summaryText)+'</span></span>':'';
  const reviewFold=status.isReview?'<span class="nav-review-fold" aria-hidden="true"></span>':'';
  const previous=mobileQuestions[i-1],newCategory=!previous||practiceCategoryKey(previous)!==practiceCategoryKey(q);
  const subcategory=verbalMode&&ExamLayout.verbalSubcategories(QUESTIONS,q.category).length?(q.subcategory||'未分类'):'';
  const groupHeading=(category==='全部'&&newCategory?'<div class="exam-mobile-category-heading">'+safe(q.category)+'</div>':'')+
   (subcategory&&(newCategory||(previous.subcategory||'未分类')!==subcategory)?'<div class="exam-mobile-category-heading" data-verbal-subcategory="'+safe(subcategory)+'">'+safe(subcategory)+'</div>':'');
  const questionTitle=practiceQuestionNumber(q);
  return groupHeading+'<button type="button" class="nav-item '+(active===q.id?'active':'')+'" data-id="'+safe(q.id)+'" data-history-count="'+status.total+'" title="'+safe(status.tooltipText)+'" aria-current="'+(active===q.id?'true':'false')+'" aria-label="'+safe(ExamPractice.categoryLabel(orderedQuestions(),q)+' · 第'+questionTitle+'题，'+status.tooltipText)+'">'+'<span class="nav-copy"><span class="nav-title">'+safe(questionTitle)+'</span>'+metaRow+'</span>'+reviewFold+'</button>';
}).join(''):(verbalMode||currentModule==='formal')?'<div class="empty">'+safe(emptyMessage)+'</div>':
 '<div class="empty">'+(!QUESTIONS.length?(currentModule==='data'?'暂无题目':'当前模块暂无题目。'):'未找到符合条件的题目，请调整筛选条件')+'</div>';
list.scrollTop=oldScroll;
list.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{if(active!==b.dataset.id)ExamPractice.leave();active=b.dataset.id;render();if(currentView==='practice')updateViewHash()});
if(activeChanged){
 const item=Array.from(list.querySelectorAll('.nav-item')).find(el=>el.dataset.id===active);
 if(item){
  const area=list.getBoundingClientRect(),rect=item.getBoundingClientRect();
  if(rect.top<area.top)list.scrollTop-=area.top-rect.top+4;
  else if(rect.bottom>area.bottom)list.scrollTop+=rect.bottom-area.bottom+4;
 }
}
lastNavActive=active;
const {practiced,need,accuracy}=practiceModel.statistics();
$('stats').innerHTML=`<div class="practice-pill-group" role="group" aria-label="练习统计"><span class="practice-pill" title="已练题数" aria-label="已练题数 ${practiced} / ${QUESTIONS.length}">${practiceIcon('progress',QUESTIONS.length?practiced/QUESTIONS.length*100:0)}<span class="num">${practiced}<small> / ${QUESTIONS.length}</small></span></span><span id="practiceResume"></span><span class="practice-pill" title="累计正确率" aria-label="累计正确率 ${accuracy}">${practiceIcon('target')}<span class="num">${accuracy}</span></span></div><div class="practice-pill-group" role="group" aria-label="练习筛选">${practiceFilterButton('review','待复习',reviewOnly,need)}${practiceFilterButton('wrong','错题',wrongOnly)}${practiceFilterButton('important','重点',importantOnly)}</div>`;
renderPracticeResumeAction();
if(!f.length){$('card').innerHTML='<div class="empty">'+safe(emptyMessage)+'</div>';if(currentView==='practice')ExamScratch.unmount();ExamLayout.onRender(null,f,QUESTIONS,currentModule,KNOWLEDGE,directoryCategories,layoutOptions());practiceComments.onRender(null,orderedQuestions(),currentModule);return}
const q=f.find(q=>q.id===active),r=record(q.id),sequence=ExamPractice.sequence(f,active),ix=sequence.findIndex(q=>q.id===active);
 const position=ExamPractice.categoryNumber(orderedQuestions(),q)+' / '+ExamPractice.categoryTotal(QUESTIONS,q);
const visit=ExamPractice.view(q.id),accuracyHistory=ExamPractice.totals(r);
const dataMode=currentModule==='data';
const previousMaterialScroll=$('card').querySelector('.da-material-body')?.scrollTop||0;
const material=dataMode?DATA_MATERIALS.find(m=>m.id===q.materialId):null;
const notePreview=noteViewModes.has(q.id)?noteViewModes.get(q.id):!!noteText(q.id,r).trim();
const noteOpen=!window.matchMedia('(max-width:767px)').matches||notePanelOpen.has(q.id);
const {html:cardHtml,hasPersonalAnalysis}=practiceCard.render({q,r,position,visit,accuracyHistory,submissionCount:ExamPractice.submissions(r),dataMode,verbalMode,hasTitle,material,user,sequence,ix,letters,noteText,notePreview,noteOpen});
$('card').innerHTML=cardHtml;
 const relatedGroup=layoutFor(practiceCategoryKey(q)).groups.find(g=>g.ids.includes(q.id));
 if(relatedGroup||groupPracticeIds){
  const row=document.createElement('div');row.className='practice-similar-group';
  const label=document.createElement('span');label.textContent=relatedGroup?.name||'相似题组';row.append(label);
  for(const id of relatedGroup?.ids||[]){
   const member=QUESTIONS.find(item=>item.id===id);if(!member)continue;
   const button=document.createElement('button');button.type='button';button.textContent=practiceQuestionNumber(member);button.className=id===q.id?'active':'';
   button.setAttribute('aria-label','相似题第'+button.textContent+'题');
   button.onclick=()=>{if(!filtered().some(item=>item.id===id)){groupPracticeIds=null;category='全部';wrongOnly=reviewOnly=importantOnly=commentOnly=false}navigatePracticeQuestion(id)};row.append(button);
  }
  const action=document.createElement('button');action.type='button';action.className='similar-practice-action';action.textContent=groupPracticeIds?'退出题组练习':'练习本组';
  action.onclick=()=>{groupPracticeIds=groupPracticeIds?null:relatedGroup.ids.slice();category='全部';wrongOnly=reviewOnly=importantOnly=commentOnly=false;render();updateViewHash()};row.append(action);
  $('card').querySelector('.qtop')?.after(row);
 }
if(dataMode){
 const body=$('card').querySelector('.da-material-body');
 if(body)body.scrollTop=previousMaterialScroll;
 $('card').querySelectorAll('[data-da-group]').forEach(button=>button.onclick=()=>{
   const y=button.getBoundingClientRect().top;
   DataAnalysis.setTableView(q.materialId,button.dataset.daGroup);
   render();
   const active=$('card').querySelector('[data-da-group="'+button.dataset.daGroup+'"]');
   if(active){
    const target=active.getBoundingClientRect().top;
    window.scrollBy({top:target-y,behavior:'auto'});
   }
 });
 if($('examJumpMaterial'))$('examJumpMaterial').onclick=()=>ExamLayout.jumpToMaterial();
}
DataAnalysis.renderMath($('card'));
ExamScratch.mount(q.id,user?.id||'guest');
$('card').querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{ExamPractice.select(q.id,b.dataset.answer);render()});
 $('submit').onclick=()=>submit(q,record(q.id));
 $('show').onclick=()=>{
  ExamPractice.toggleAnalysis(q.id);
  render();
 };
const mobileNoteToggle=$('mobileNoteToggle');
if(mobileNoteToggle)mobileNoteToggle.onclick=()=>{
 if(notePanelOpen.has(q.id))notePanelOpen.delete(q.id);else notePanelOpen.add(q.id);
 render();$('mobileNoteToggle')?.focus({preventScroll:true});
};
$('card').querySelectorAll('[data-practice-action="analysis"]').forEach(button=>button.onclick=()=>{
 ExamPractice.toggleAnalysis(q.id);render();
});
const mobileScratchButton=$('examMobileScratch');
if(mobileScratchButton)mobileScratchButton.onclick=()=>{$('openScratch')?.click()};
$('review').onchange=e=>{record(q.id).review=e.target.checked;save();render()};
const importantToggle=$('importantToggle');
if(importantToggle&&q.important!==true)importantToggle.onclick=()=>{
 const currentRecord=record(q.id);
 currentRecord.personalImportant=currentRecord.personalImportant!==true;
 save();render();
 $('importantToggle')?.focus({preventScroll:true});
};
const noteField=$('note'),notePreviewPanel=$('notePreview'),noteModeButton=$('toggleNoteMode');
 resizeNoteField(noteField);
 if(noteModeButton&&notePreviewPanel)noteModeButton.onclick=()=>{
  // Saving can switch the view outside this handler, so read the live DOM state.
  if(notePreviewPanel.hidden){
   showNotePreview(q.id,noteText(q.id,record(q.id)));
  }else{
   noteViewModes.set(q.id,false);
   notePreviewPanel.hidden=true;noteField.hidden=false;
   noteModeButton.textContent='预览';noteModeButton.setAttribute('aria-pressed','false');
   resizeNoteField(noteField);noteField.focus({preventScroll:true});
  }
 };
 updateNoteControls(q.id);
 noteField.addEventListener('paste',event=>{
  const raw=event.clipboardData?.getData('text/plain');if(typeof raw!=='string')return;
  const cleaned=ExamPersonalImport.cleanAnalysis(raw);if(raw===cleaned)return;
  event.preventDefault();noteField.setRangeText(cleaned,noteField.selectionStart,noteField.selectionEnd,'end');noteField.dispatchEvent(new Event('input',{bubbles:true}));
 });
 noteField.oninput=e=>{
  const raw=e.target.value,value=ExamPersonalImport.cleanAnalysis(raw);
  if(!e.isComposing&&value!==raw){const caret=e.target.selectionStart;e.target.value=value;e.target.setSelectionRange(Math.min(caret,value.length),Math.min(caret,value.length))}
  noteViewModes.set(q.id,false);
  if(value===(record(q.id).note||''))delete noteDrafts[q.id];
  else noteDrafts[q.id]=value;
  persistNoteDrafts();
  resizeNoteField(e.target);
  updateNoteControls(q.id);
 };
 $('saveNote').onclick=()=>submitNote(q.id);
 const replaceAnalysisButton=$('replaceAnalysis');
 if(replaceAnalysisButton)replaceAnalysisButton.onclick=async()=>{
  const r=record(q.id);
   const text=noteText(q.id,r);
  if(!text.trim()||r._pendingAnalysisReplacementNote)return;
  const conflict=r._syncConflict;
  if(!await confirmNoteReplacement(hasPersonalAnalysis))return;
  if(conflict){
   cloudMeta[q.id]={version:conflict.cloudVersion,updatedAt:conflict.cloudUpdatedAt,baseData:cloudRecord(conflict.cloudData)};
   delete r._syncConflict;
  }
  r._pendingAnalysisReplacementNote=text;
  r.note=text;
  delete noteDrafts[q.id];
  persistNoteDrafts();
  save();
  render();
  $('toggleNoteMode')?.focus({preventScroll:true});
  if(user&&navigator.onLine!==false){clearTimeout(syncTimer);await pushCloud()}
 };
if($('toggleImage'))$('toggleImage').onclick=async()=>{
 const img=$('shot');
 if(img.classList.contains('open')){img.classList.remove('open');return}
 img.classList.add('open');
 try{
  img.src=await getLegacyImage(q.id);
 }catch(error){
  console.error('原题截图读取失败：',error);
  img.classList.remove('open');
  $('toggleImage').textContent='截图加载失败，点击重试';
 }
};
$('prev').onclick=()=>{if(ix>0)navigatePracticeQuestion(sequence[ix-1].id)};
$('next').onclick=()=>{if(ix<sequence.length-1)navigatePracticeQuestion(sequence[ix+1].id)};
 if($('retry'))$('retry').onclick=()=>{ExamPractice.restart(q.id);render()};
 if($('keepLocal'))$('keepLocal').onclick=()=>useLocalConflict(q.id);
 if($('useCloud'))$('useCloud').onclick=()=>useCloudConflict(q.id);
 ExamLayout.onRender(q,f,QUESTIONS,currentModule,KNOWLEDGE,directoryCategories,layoutOptions());
 practiceComments.onRender(q,orderedQuestions(),currentModule);
}
function submit(q,r){
 if(q.answer===null)return;
 notePanelOpen.add(q.id);
 const outcome=ExamPractice.submit(q.id,q.answer,r);
 if(!outcome.accepted)return;
 if(outcome.counted)r.wrong=!outcome.correct;
 // The last-submitted bookmark is progress metadata, not an accuracy attempt.
 // Save every accepted submit, including a submit after the explanation was revealed.
 save();
 render();
}

function downloadBackup(label=''){
 const progress=Object.fromEntries(Object.entries(state).map(([id,r])=>[id,cloudRecord(r)]));
 const payload={format:'gongkao-logic-backup-v3',schema_version:APP_SCHEMA_VERSION,exported_at:new Date().toISOString(),progress,personalQuestions:personalBank.list().map(({user_id,...row})=>row)};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 const suffix=label?'_'+label:'';
 a.href=url;a.download='公考错题记录备份'+suffix+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
$('academicKnowledgeMode').onclick=()=>{
 const target=currentModule==='verbal'?lastKnowledgeModule:currentModule;
 if(currentModule==='verbal')activateModule(target);
 void ensureModuleReady(target,'knowledge').then(()=>{if(currentModule===target)switchView('knowledge')});
};
$('academicPracticeMode').onclick=()=>{
 const knowledgeOnly=currentModule==='figure'||currentModule==='quantity';
 const target=knowledgeOnly?lastPracticeModule:currentModule;
 if(knowledgeOnly)activateModule(target);
 void ensureModuleReady(target,'practice').then(()=>{if(currentModule===target)switchView('practice')});
};
$('mobileSubjectTabs')?.addEventListener('click',event=>{
 const button=event.target.closest('[data-module]');if(!button)return;
 const module=button.dataset.module;
 const targetView=module==='verbal'?'practice':module==='figure'||module==='quantity'?'knowledge':currentView;
 if(module!==currentModule)activateModule(module);
 void ensureModuleReady(module,targetView).then(()=>{
  if(currentModule===module)switchView(targetView);
 }).catch(error=>console.warn('学习模块切换失败',error));
});
$('mobileSubjectTabs')?.addEventListener('touchstart',event=>event.stopPropagation(),{passive:true});
$('mobileSubjectTabs')?.addEventListener('touchmove',event=>event.stopPropagation(),{passive:true});
updateMobileSubjectTabs();
$('exportBackup').onclick=()=>downloadBackup();
$('importBackup').onchange=async e=>{
 const file=e.target.files?.[0];if(!file)return;
 let payload;
 try{payload=JSON.parse(await file.text())}catch(err){setStatus('不是有效 JSON 文件','bad');return}
 const items=payload.progress||payload;
 if(!items||Array.isArray(items)||typeof items!=='object'){setStatus('备份结构不正确','bad');return}
 const layoutBanks=Object.fromEntries(Object.keys(moduleStates).map(module=>[module,moduleResources(module).questions]));
 const layoutIds=new Map();
 for(const [module,bank] of Object.entries(layoutBanks))for(const q of bank){
  const id=ExamPractice.layoutKey(module,q.knowledgeNodeId||q.category||'');
  if(!layoutIds.has(id))layoutIds.set(id,[]);layoutIds.get(id).push(q.id)
 }
 const layouts=Object.keys(items).filter(id=>layoutIds.has(id)&&Array.isArray(items[id]?.personalLayout?.order)&&!state[id]?._syncConflict);
 const ids=Object.keys(items).filter(id=>[...Object.values(layoutBanks).flat(),...FIGURE_PRACTICE].some(q=>q.id===id)&&items[id]&&typeof items[id]==='object');
 if(!ids.length&&!layouts.length)return setStatus('备份中没有当前题库的有效记录','bad');
 if(!confirm('导入 '+ids.length+' 道题的记录及 '+layouts.length+' 个分类的排序？答题记录和普通笔记将按备份更新；已锁定的个人解析保持不变。'+(user?'导入后同步到云端。':'')))return;
 layouts.forEach(id=>{if(!state[id]?._syncConflict){state[id]={personalLayout:ExamPractice.normalizeLayout(layoutIds.get(id),items[id].personalLayout),personalLayoutSavedAt:new Date().toISOString()};markDirty(id)}});
 ids.forEach(id=>{state[id]=normalizeImportedRecord(items[id],state[id]);delete noteDrafts[id];noteViewModes.delete(id);markDirty(id)});
 ExamPractice.leave();
 persistNoteDrafts();
 persistUserState();
 render();if(user)await pushCloud();setStatus('已导入 '+ids.length+' 道题的记录及 '+layouts.length+' 个分类的排序','good');
};
$('reset').onclick=async()=>{
 const moduleName=moduleNames[currentModule];
 const ids=(currentModule==='figure'?FIGURE_PRACTICE:QUESTIONS).map(q=>q.id);
 if(!ids.length){setStatus('当前模块暂无题目记录需要清空','good');return}
 if(!confirm(user?'确定清空此账号「'+moduleName+'」模块的答题记录、复习/重点标记及普通笔记吗？已锁定的个人解析会保留。':'确定清空本地「'+moduleName+'」模块的答题记录、复习/重点标记及普通笔记吗？已锁定的个人解析会保留。'))return;
 downloadBackup('清空前备份');
 let remoteRows=[];
 if(user){
  const response=await queueCloud(()=>cloudGateway.listIds(user.id,ids));
  if(response?.error){setSyncStatus('读取云端记录失败，未清空任何内容：'+response.error.message,'bad');return}
  remoteRows=response?.data||[];
 }
 const remoteById=new Map(remoteRows.map(row=>[row.question_id,row]));
 const protectedIds=[];
 const preserved={};
 for(const id of ids){
  const local=state[id]||{},remote=remoteById.get(id)?.data||{};
  const choice=ExamCloudSync.resolveProtectedAnalysis(local,remote,cloudMeta[id]?.baseData);
  if(!choice){setStatus('题目 '+id+' 的两端个人解析版本存在冲突。请先用新笔记覆盖解析，再执行清空。','bad');return}
  if(choice.fields.analysisOverride){
   protectedIds.push(id);
   preserved[id]=ExamCloudSync.applyProtectedAnalysis({
    wrong:false,review:false,note:'',practiceAttempts:0,practiceCorrect:0,practiceSubmissions:0
   },choice.fields);
  }
 }
 const protectedSet=new Set(protectedIds),deleteIds=ids.filter(id=>!protectedSet.has(id));
 if(user&&deleteIds.length){
  const {error}=await queueCloud(()=>cloudGateway.deleteIds(user.id,deleteIds));
  if(error){setSyncStatus('云端清空失败，本机记录未清空：'+error.message,'bad');return}
 }
 for(const id of deleteIds){
  delete state[id];delete noteDrafts[id];noteViewModes.delete(id);pending.delete(id);delete cloudMeta[id];
 }
 for(const id of protectedIds){
  state[id]=preserved[id];delete noteDrafts[id];noteViewModes.delete(id);
  if(user){
   const row=remoteById.get(id);
   if(row)cloudMeta[id]={version:row.version,updatedAt:row.updated_at,baseData:cloudRecord(row.data)};
   else delete cloudMeta[id];
   pending.add(id);
  }
 }
 if(!user){
  const previous=readJSON(guestPendingKey,[]);
  const keep=[...new Set([...previous.filter(id=>!ids.includes(id)),...protectedIds])];
  const bases=readJSON(guestBaselineKey);
  deleteIds.forEach(id=>delete bases[id]);
  protectedIds.forEach(id=>{
   if(!Object.prototype.hasOwnProperty.call(bases,id))bases[id]=cloudRecord(guestStartState[id]||{});
  });
  progressRepository.setItem(guestPendingKey,JSON.stringify(keep));
  progressRepository.setItem(guestBaselineKey,JSON.stringify(bases));
  if(!keep.length)progressRepository.removeItem(guestOwnerKey);
 }
 ExamPractice.leave();
 ExamScratch.clearQuestions(ids,user?.id||'guest');
 persistNoteDrafts();
 persistUserState();
 category='全部';wrongOnly=false;reviewOnly=false;importantOnly=false;commentOnly=false;active=QUESTIONS[0]?.id||null;render();
 if(user&&protectedIds.length)await pushCloud();
 setStatus('已清空「'+moduleName+'」模块的学习记录，保留 '+protectedIds.length+' 条已锁定解析','good');
};
function updatePersonalCount(){ $('questionCount').textContent=ARGUMENT_QUESTIONS.length+FORMAL_QUESTIONS.length+DATA_QUESTIONS.length+VERBAL_QUESTIONS.length+personalBank.list().filter(r=>!r.deleted).length; }
const personalBank=ExamPersonalBank.create({getClient:()=>db,getUser:()=>user,storage:progressRepository,onChange:()=>{
 if(!personalReady)return;
 const prior=active,oldQuestion=QUESTIONS.find(q=>q.id===active);bindModuleResources(currentModule);updatePersonalCount();
 const restored=tryRestoreDeferredInitialNavigation();
 const nextQuestion=QUESTIONS.find(q=>q.id===active);
 if(oldQuestion?.personalQuestion&&nextQuestion&&JSON.stringify(oldQuestion)!==JSON.stringify(nextQuestion))ExamPractice.leave();
 if(!QUESTIONS.some(q=>q.id===active)){groupPracticeIds=null;ExamPractice.leave();active=QUESTIONS[0]?.id||null}
 if(!restored&&(prior!==active||(!ExamScratch.isDrawing()&&document.activeElement?.id!=='note'))){
  if(currentView==='knowledge')refreshRenderedKnowledge();
  else refreshRenderedProgress();
 }
}});
function personalCategories(module){
 if(module==='verbal')return VERBAL_CATEGORIES.slice();
 if(module==='formal')return ExamPractice.formalCategoryOrder(FORMAL_QUESTIONS);
 if(module==='argument')return [...new Set(ARGUMENT_QUESTIONS.map(q=>q.category))];
 return [];
}
const personalEditor=ExamPersonalEditor.create({bank:personalBank,getUser:()=>user,getReady:()=>personalReady,categories:personalCategories,allQuestions:module=>moduleResources(module).questions,onLogin:()=>toggleCloudPanel(true),onSaved:row=>{if(!row.deleted){activateModule(row.module);openPractice(row.id)}}});
function syncPersonalAccount(){
 if(currentView==='knowledge')refreshKnowledgeComments();
 const changed=personalBank.account();personalEditor.syncDevice();
 if(changed){
  bindModuleResources(currentModule);
  if(!QUESTIONS.some(q=>q.id===active))active=QUESTIONS[0]?.id||null;
  updatePersonalCount();
  const restored=tryRestoreDeferredInitialNavigation();
  if(!restored&&currentView==='knowledge')refreshRenderedKnowledge();
 }
 if(personalReady&&user)void personalBank.refresh();
}
window.addEventListener('focus',()=>{if(personalReady&&user)void personalBank.refresh()});
document.addEventListener('visibilitychange',()=>{if(personalReady&&user&&!document.hidden)void personalBank.refresh()});
async function boot(){
 ExamSwipe.install({
  getState:()=>{
   if(currentView!=='practice'||ExamScratch.isOpen()||ExamLayout.isDrawerOpen()||cloudPanelOpen()||personalEditor.isOpen())return {enabled:false};
   const questions=practiceSequence(),index=questions.findIndex(q=>q.id===active);
   return {enabled:index>=0&&questions.length>1,at:index,ids:questions.map(q=>q.id)};
  },
  onNavigate:id=>navigatePracticeQuestion(id,'swipe')
 });
 ExamSwipe.installKnowledge({
  getState:()=>{
   if(currentView!=='knowledge'||knowledgeComments.isOpen()||knowledgeComments.hasSelection()||ExamScratch.isOpen()||ExamLayout.isDrawerOpen()||ExamKnowledgeSheet.isOpen()||cloudPanelOpen()||personalEditor.isOpen()||!KNOWLEDGE||
      !$('knowledgeCard').querySelector('.kb-heading'))return {enabled:false};
   // Match the existing ← 上一节 / 下一节 → buttons exactly: course order
   // covers all real topics, including transitions across chapter boundaries.
   const index=knowledgeTopics.findIndex(topic=>topic.id===selectedTopic);
   return {enabled:index>=0&&knowledgeTopics.length>1,at:index,
    ids:knowledgeTopics.map(topic=>topic.id)};
  },
  onNavigate:id=>openKnowledge(id,false,'swipe')
 });
 academicPlaceTabs();
 ExamLayout.init();
 ExamKnowledgeSheet.init();
 const route=parseHashRoute(),bookmark=devicePosition.last();
 const preferred=route?.id?{...route,source:'url',hash:location.hash}:
  bookmark?{...bookmark,source:'device'}:{module:'argument',view:'practice',id:null,source:'default'};
 let preferredLoaded=false;
 try{await ensureModuleReady(preferred.module,preferred.view);preferredLoaded=true}
 catch(error){console.warn('首屏目标模块加载失败，尝试恢复本机默认位置',error)}
 const preferredValid=preferredLoaded&&initialNavigationIsValid(preferred);
 if(preferred.source==='url'&&preferred.id&&!preferredValid&&String(preferred.id).includes('-personal-'))
  deferredInitialNavigation=preferred;
 let bookmarkValid=false;
 if(bookmark&&(preferred.source!=='url'||!preferredValid)&&
    !(preferred.source==='device'&&preferred.id===bookmark.id)){
  try{await ensureModuleReady(bookmark.module,bookmark.view);bookmarkValid=initialNavigationIsValid(bookmark)}
  catch(error){console.warn('本机上次位置加载失败',error)}
 }else if(bookmark&&preferred.source==='device')bookmarkValid=preferredValid;
 if(preferred.source==='device'&&bookmark&&!preferredValid&&String(bookmark.id).includes('-personal-'))
  deferredInitialNavigation={...preferred,source:'device'};
 if(!preferredValid&&!bookmarkValid)await ensureModuleReady('argument','practice');
 if(ARGUMENT_QUESTIONS.length)bindModuleResources('argument');
 restoreDeviceLastPage();
 initialBootComplete=true;
 personalReady=true;syncPersonalAccount();updatePersonalCount();
 try{performance.mark('exam:first-render')}catch(_){}
 void setupCloud();
 void loadRemainingModules().catch(error=>console.warn('后台学习模块加载失败',error));
}
boot().catch(error=>{
 console.error('题库加载失败',error);
 $('card').textContent='题库加载失败，请刷新页面重试。';
 $('questionList').textContent='题库未加载';
 $('knowledgeNav').textContent='题库未加载';
 $('knowledgeCard').textContent='请先检查题库是否正确发布。';
 authRestoring=false;setStatus('题库加载失败，登录与同步未启动','bad');renderCloudEntry();
});
