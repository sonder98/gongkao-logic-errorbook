/* Exam · ExamCloudService. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({ctx,$,window,document,navigator,repository,gateway,KEY,CFG_KEY,CLOUD_URL,CLOUD_PUBLIC_KEY,ExamPractice,ExamCloudSync,readJSON,clone,cloudRecord,hasMeaningfulProgress,userKey,pendingKey,metaKey,guestPendingKey,guestBaselineKey,guestOwnerKey,lastAccountKey,persistUserState,persistNoteDrafts,loadNoteDrafts,setStatus,setSyncStatus,renderCloudEntry,cloudBlocked,uiAuth,refreshRenderedProgress,render}){
function scheduleSync(retryDepth=0){
 clearTimeout(ctx.syncTimer);
 ctx.syncTimer=setTimeout(()=>{ctx.syncTimer=null;pushCloud(retryDepth)},700);
}
function queueCloud(task,quiet=false){
 // Never fetch a stale snapshot while a previous upload is in flight.
 if(!quiet)ctx.syncTasks++;renderCloudEntry();
 const next=ctx.syncQueue.catch(()=>{}).then(task).catch(error=>{console.error('Cloud sync failed',error);setSyncStatus('自动同步暂时失败，本机记录已保留：'+error.message,'bad');throw error}).finally(()=>{if(!quiet)ctx.syncTasks--;renderCloudEntry()});
 ctx.syncQueue=next.catch(()=>{});
 return next;
}
function pushCloud(retryDepth=0){
 return queueCloud(async()=>{
  if(!ctx.user||!ctx.db||ctx.pending.size===0||navigator.onLine===false)return;
  setStatus('正在自动上传本机进度…');
  const uid=ctx.user.id,ids=[...ctx.pending].filter(id=>ctx.state[id]&&!ctx.state[id]._syncConflict);
  let failed=false,conflicts=0,autoMerged=0;
  for(const id of ids){
   if(ctx.user?.id!==uid)return;
   let pendingAnalysisNote=ctx.state[id]._pendingAnalysisReplacementNote;
   const expected=ctx.cloudMeta[id]?.version??null;
   // Upgrade a locally locked legacy explanation through the same note-backed RPC.
   if(!(typeof pendingAnalysisNote==='string'&&pendingAnalysisNote.trim())&&expected===null&&
      typeof ctx.state[id].analysisOverride==='string'&&ctx.state[id].analysisOverride.trim()){
    pendingAnalysisNote=ctx.state[id].analysisOverride;
    ctx.state[id]._pendingAnalysisReplacementNote=pendingAnalysisNote;
    ctx.state[id].note=pendingAnalysisNote;
   }
   let snapshot=cloudRecord(ctx.state[id]);
   // A stale queue marker must not cause a needless UPDATE. Confirm the exact
   // current server row/version first; only then clear the marker without
   // changing the data or incrementing its version.
   if(expected!==null&&ctx.cloudMeta[id]?.baseData&&
      !(typeof pendingAnalysisNote==='string'&&pendingAnalysisNote.trim())&&
      ExamCloudSync.eq(snapshot,ctx.cloudMeta[id].baseData)){
    const {data:serverRow,error:verifyError}=await gateway.verify(uid,id);
    if(ctx.user?.id!==uid)return;
    if(verifyError){
     failed=true;setSyncStatus('核对云端记录失败，本机修改已保留：'+verifyError.message,'bad');break;
    }
    if(serverRow&&Number(serverRow.version)===Number(expected)&&
       ExamCloudSync.eq(cloudRecord(serverRow.data),snapshot)){
     ctx.pending.delete(id);
     persistUserState();
     continue;
    }
   }
   if(typeof pendingAnalysisNote==='string'&&pendingAnalysisNote.trim()){
    // Ordinary progress writes may carry forward only the last cloud lock.
    snapshot=ExamCloudSync.applyProtectedAnalysis(snapshot,ctx.cloudMeta[id]?.baseData||{});
    snapshot.note=pendingAnalysisNote;
   }
   const {data,error}=await gateway.save(id,snapshot,expected);
   if(ctx.user?.id!==uid)return;
   if(error){failed=true;setSyncStatus('云端上传失败，本机修改已保留：'+error.message,'bad');break}
   const row=Array.isArray(data)?data[0]:data;
   if(!row){failed=true;setSyncStatus('云端上传未返回结果，记录已保存在本机','bad');break}
   if(row.conflict){
    const merged=ExamCloudSync.merge(ctx.cloudMeta[id]?.baseData,cloudRecord(ctx.state[id]),cloudRecord(row.data));
    if(merged){
     ctx.state[id]=merged;
     if(typeof pendingAnalysisNote==='string'&&pendingAnalysisNote.trim())ctx.state[id]._pendingAnalysisReplacementNote=pendingAnalysisNote;
     ctx.cloudMeta[id]={version:row.version,updatedAt:row.updated_at,baseData:cloudRecord(row.data)};
     ctx.pending.add(id);autoMerged++;
    }else{
     ctx.state[id]._syncConflict={cloudData:row.data,cloudVersion:row.version,cloudUpdatedAt:row.updated_at};
     ctx.pending.delete(id);conflicts++;
    }
    persistUserState();
    continue;
   }
   ctx.cloudMeta[id]={version:row.version,updatedAt:row.updated_at,baseData:cloudRecord(row.data)};
   if(typeof pendingAnalysisNote==='string'&&pendingAnalysisNote.trim()){
    const {data:replacementData,error:replacementError}=await gateway.replace(id,pendingAnalysisNote,row.version);
    if(ctx.user?.id!==uid)return;
    if(replacementError){failed=true;setSyncStatus('锁定解析上传失败，本机笔记已保留：'+replacementError.message,'bad');break}
    const replacementRow=Array.isArray(replacementData)?replacementData[0]:replacementData;
    if(!replacementRow){failed=true;setSyncStatus('锁定解析上传未返回结果，本机笔记已保留','bad');break}
    if(replacementRow.conflict){
     ctx.state[id]._syncConflict={cloudData:replacementRow.data,cloudVersion:replacementRow.version,cloudUpdatedAt:replacementRow.updated_at};
     ctx.pending.delete(id);conflicts++;persistUserState();continue;
    }
    ctx.state[id]=ExamCloudSync.applyProtectedAnalysis(ctx.state[id],replacementRow.data);
    if(ctx.state[id]._pendingAnalysisReplacementNote===pendingAnalysisNote){
     delete ctx.state[id]._pendingAnalysisReplacementNote;
     if(ctx.state[id].note===pendingAnalysisNote)ctx.state[id].note='';
    }
    ctx.cloudMeta[id]={version:replacementRow.version,updatedAt:replacementRow.updated_at,baseData:cloudRecord(replacementRow.data)};
   }
   if(ExamCloudSync.eq(cloudRecord(ctx.state[id]),ctx.cloudMeta[id].baseData))ctx.pending.delete(id);
   persistUserState();
  }
  if(ctx.user?.id!==uid)return;
  refreshRenderedProgress();
  if(conflicts||cloudBlocked())setSyncStatus('存在尚未处理的同步记录，请检查对应题目或访客记录','bad');
  else if(!failed)setSyncStatus(ctx.pending.size?'本机修改正在继续自动同步…':'已登录 · 云端进度已自动同步',ctx.pending.size?'':'good');
  // Do not immediately retry unresolved rows: a version conflict or a
  // database guard rejection must stop here instead of creating a tight
  // automatic-sync loop. Future edits, explicit sync, or the next lifecycle
  // refresh can safely retry after the underlying ctx.state has changed.
  if(ctx.pending.size&&!failed&&!conflicts&&autoMerged&&retryDepth<1){
   // A successful three-way merge gets exactly one bounded retry using the
   // freshly confirmed cloud version. Repeated conflicts never spin forever.
   scheduleSync(retryDepth+1);
  }else if(ctx.pending.size&&!failed){
   setSyncStatus('仍有待同步记录，请检查同步状态或稍后重试','bad');
  }
 });
}
function pullCloud(quiet=false){
 return queueCloud(async()=>{
  if(!ctx.user||!ctx.db||navigator.onLine===false)return;
  const uid=ctx.user.id;
  if(!quiet)setStatus('正在自动检查云端进度…');
  const {data,error}=await gateway.list(uid);
  if(ctx.user?.id!==uid)return;
  if(error){setSyncStatus('读取云端失败，当前进度仍保存在本机：'+error.message,'bad');return}
  const rows=data||[],seen=new Set();
  let changes=false;
  for(const row of rows){
   const id=row.question_id;seen.add(id);
   const cached=ctx.cloudMeta[id];
   const current=ctx.state[id];
   if(current?._syncConflict)continue;
   if(ctx.pending.has(id))continue;
   // A previous crash may have saved ctx.state but not marked ctx.pending. Detect it
   // against the last confirmed baseline before accepting the remote version.
   if(current&&cached?.baseData&&!ExamCloudSync.eq(cloudRecord(current),cached.baseData)){
    ctx.pending.add(id);
    continue;
   }
   // Older app versions did not keep a confirmed baseline. If their saved
   // record differs, keep both versions for explicit recovery instead of
   // silently choosing the cloud and erasing possible offline answers.
   if(current&&hasMeaningfulProgress(current)&&!cached?.baseData&&!ExamCloudSync.eq(cloudRecord(current),cloudRecord(row.data))){
    ctx.state[id]._syncConflict={cloudData:row.data,cloudVersion:row.version,cloudUpdatedAt:row.updated_at};
    changes=true;
    continue;
   }
   const remoteRecord=cloudRecord(row.data);
   const protectedChoice=ExamCloudSync.resolveProtectedAnalysis(current||{},remoteRecord,cached?.baseData);
   if(!protectedChoice){
    ctx.state[id]={...(current||{}),_syncConflict:{cloudData:row.data,cloudVersion:row.version,cloudUpdatedAt:row.updated_at}};
    changes=true;continue;
   }
   if(protectedChoice.source==='local'||protectedChoice.source==='baseline'){
    ctx.state[id]=ExamCloudSync.applyProtectedAnalysis(remoteRecord,protectedChoice.fields);
    ctx.cloudMeta[id]={version:row.version,updatedAt:row.updated_at,baseData:remoteRecord};
    ctx.pending.add(id);changes=true;continue;
   }
   // Preserve the live record reference on unchanged pulls; no render is needed.
   if(!ExamCloudSync.eq(current,remoteRecord)){
    changes=true;
    ctx.state[id]=remoteRecord;
   }
   ctx.cloudMeta[id]={version:row.version,updatedAt:row.updated_at,baseData:remoteRecord};
  }
  // If a record was deliberately deleted on another device, remove its old
  // confirmed local copy; never remove an unsynced draft.
  for(const id of Object.keys(ctx.cloudMeta)){
   if(!seen.has(id)&&!ctx.pending.has(id)&&!ctx.state[id]?._syncConflict){
    delete ctx.state[id];delete ctx.cloudMeta[id];changes=true;
   }
  }
  // A record stored under the account but absent on the server is safe to
  // create. Do not drop it merely because older versions forgot its queue.
  for(const id of Object.keys(ctx.state)){
   if(!seen.has(id)&&!ctx.cloudMeta[id]&&!ctx.pending.has(id)&&!ctx.state[id]?._syncConflict&&hasMeaningfulProgress(ctx.state[id]))ctx.pending.add(id);
  }
  if(ctx.user?.id!==uid)return;
  // Account is now up to date: apply only newly-made guest edits, not stale
  // full guest records. Conflicting note changes remain in guest storage.
  if(promoteGuestChanges())changes=true;
  persistUserState();
  if(changes)refreshRenderedProgress();
  uiAuth();
  const stranded=readJSON(guestPendingKey,[]).length;
  const unresolved=Object.values(ctx.state).filter(r=>r?._syncConflict).length;
  if(ctx.syncProblem&&ctx.pending.size){
   // Preserve the real upload/RPC error and stop pull->push retry loops.
   setStatus(ctx.syncFailureMessage||'云端上传失败，自动重试已暂停；点击「刷新云端」可手动重试','bad');
  }else{
   setSyncStatus(unresolved?'已有 '+unresolved+' 条同题差异已保留，请在对应题目选择版本':
    stranded?'云端已读取，另有 '+stranded+' 条访客记录保存在本机等待恢复':
    '已登录 · 自动读取 '+rows.length+' 条云端记录'+(ctx.pending.size?'，本机 '+ctx.pending.size+' 条修改继续上传':' · 已是最新'),
    unresolved||stranded?'bad':ctx.pending.size?'':'good');
   if(ctx.pending.size)scheduleSync();
  }
 },quiet);
}
function promoteGuestChanges(){
 const dirty=readJSON(guestPendingKey,[]);
 if(!dirty.length)return false;
 const owner=repository.getItem(guestOwnerKey);
 if(owner&&owner!==ctx.user.id)return false;
 const guest=readJSON(KEY),baselines=readJSON(guestBaselineKey),left=[];
 let moved=false;
 for(const id of dirty){
  if(!guest[id]){delete baselines[id];continue}
  if(ctx.state[id]?._syncConflict){left.push(id);continue}
  const pendingAnalysisNote=guest[id]._pendingAnalysisReplacementNote;
  if(!ctx.state[id]&&!ctx.cloudMeta[id]){
   ctx.state[id]=cloudRecord(guest[id]);
   if(typeof pendingAnalysisNote==='string'&&pendingAnalysisNote.trim())ctx.state[id]._pendingAnalysisReplacementNote=pendingAnalysisNote;
   ctx.pending.add(id);delete baselines[id];moved=true;continue;
  }
  const rebased=ExamCloudSync.rebaseGuest(baselines[id],cloudRecord(guest[id]),cloudRecord(ctx.state[id]||{}));
  if(!rebased){left.push(id);continue}
  ctx.state[id]=rebased;
  if(typeof pendingAnalysisNote==='string'&&pendingAnalysisNote.trim())ctx.state[id]._pendingAnalysisReplacementNote=pendingAnalysisNote;
  ctx.pending.add(id);
  delete baselines[id];
  moved=true;
 }
 repository.setItem(guestPendingKey,JSON.stringify(left));
 repository.setItem(guestBaselineKey,JSON.stringify(baselines));
 if(!left.length)repository.removeItem(guestOwnerKey);
 return moved;
}
async function applyUser(next){
 if(next?.id&&next.id===ctx.user?.id)return;
 const accountChanged=(next?.id||null)!==(ctx.user?.id||null);
 if(accountChanged){ExamPractice.leave();persistNoteDrafts();clearTimeout(ctx.syncTimer)}
 ctx.user=next;
 if(accountChanged){ctx.lastSyncSuccess=null;ctx.syncProblem=false;ctx.localSaveProblem=false;loadNoteDrafts()}
 ctx.authRestoring=false;
 if(ctx.user){
  ctx.state=readJSON(userKey());
  ctx.pending=new Set(readJSON(pendingKey(),[]));
  ctx.cloudMeta=readJSON(metaKey());
  repository.setItem(lastAccountKey,ctx.user.id);
  uiAuth();refreshRenderedProgress();
  await pullCloud();
 }else{
  ctx.pending=new Set();ctx.cloudMeta={};ctx.state=readJSON(KEY);ctx.guestStartState=clone(ctx.state);
  uiAuth();refreshRenderedProgress();
  setStatus(ctx.db?'未登录 · 本机自动保存，可登录同步':'云端未连接 · 本机自动保存');
 }
}
let setupPromise=null;
function setupCloud(){
 if(setupPromise)return setupPromise;
 setupPromise=(async()=>{
  ctx.authRestoring=true;renderCloudEntry();
  const saved=readJSON(CFG_KEY);
  const url=(CLOUD_URL||saved.url||'').trim(),key=(CLOUD_PUBLIC_KEY||saved.key||'').trim();
  $('cloudUrl').value=url;$('cloudKey').value=key;
  if(!url||!key){ctx.authRestoring=false;setStatus('未配置 Supabase，当前仅本地保存');renderCloudEntry();return}
  if(navigator.onLine===false){ctx.authRestoring=false;setStatus('当前离线 · 学习记录保存在本机，联网后自动恢复同步');renderCloudEntry();return}
  try{
   if(!window.supabase?.createClient)await loadSupabaseWhenOnline();
   if(!window.supabase?.createClient)throw new Error('Supabase SDK 无法加载');
   ctx.db=window.supabase.createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
   const {data,error}=await ctx.db.auth.getSession();if(error)throw error;
   try{performance.mark('exam:cloud-session-ready')}catch(_){}
   await applyUser(data.session?.user||null);
   try{performance.mark('exam:cloud-pull-complete')}catch(_){}
   ctx.db.auth.onAuthStateChange((_event,session)=>{
    const next=session?.user||null;
    if((next?.id||null)!==(ctx.user?.id||null))setTimeout(()=>{applyUser(next)},0);
   });
  }catch(e){setSyncStatus('云端登录恢复失败，本机记录仍保留：'+e.message,'bad')}
  finally{ctx.authRestoring=false;renderCloudEntry()}
 })().finally(()=>{setupPromise=null});
 return setupPromise;
}
function refreshCloudAutomatically(){
 if(!ctx.db||!ctx.user||navigator.onLine===false)return;
 const now=Date.now();
 if(now-ctx.lastAutoPull<5000)return;
 if(ctx.syncTasks||ctx.syncTimer&&ctx.pending.size)return;
 ctx.lastAutoPull=now;
 pullCloud(!!ctx.lastSyncSuccess&&!ctx.pending.size&&!ctx.syncProblem&&!cloudBlocked());
}
let sdkRetryPromise=null;
function loadSupabaseWhenOnline(){
 if(window.supabase?.createClient)return Promise.resolve();
 if(sdkRetryPromise)return sdkRetryPromise;
 sdkRetryPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.async=true;
  script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
  script.onload=resolve;
  script.onerror=()=>reject(new Error('Supabase SDK 无法加载'));
  document.head.appendChild(script);
 }).finally(()=>{sdkRetryPromise=null});
 return sdkRetryPromise;
}
function installLifecycle(){
window.addEventListener('offline',()=>{setStatus('当前离线 · 修改保存在本机');renderCloudEntry()});
window.addEventListener('online',()=>{
 ctx.lastAutoPull=0;if(!ctx.user)setStatus('未登录 · 本机自动保存，可登录同步');renderCloudEntry();
 if(!ctx.db){
  setupCloud().catch(error=>setStatus('网络恢复但云端连接失败，本机记录仍保留：'+error.message,'bad'));
 }else if(ctx.user)refreshCloudAutomatically();
 else ctx.db.auth.getSession().then(({data})=>{if(data.session?.user)applyUser(data.session.user)})
  .catch(error=>setStatus('会话恢复失败：'+error.message,'bad'));
});
window.addEventListener('focus',refreshCloudAutomatically);
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible')refreshCloudAutomatically();
});
setInterval(refreshCloudAutomatically,60000);
}


function useLocalConflict(id){
 const r=ctx.state[id],conflict=r?._syncConflict;if(!conflict)return;
 const choice=ExamCloudSync.resolveProtectedAnalysis(r,conflict.cloudData,ctx.cloudMeta[id]?.baseData);
 if(!choice){setStatus('两端的个人解析版本不一致，请先用新的笔记覆盖解析，再同步。','bad');return}
 const localProtected=ExamCloudSync.protectedAnalysis(r);
 const remoteProtected=ExamCloudSync.protectedAnalysis(conflict.cloudData);
 ctx.state[id]=ExamCloudSync.applyProtectedAnalysis(r,choice.fields);
 if(choice.source==='local'&&localProtected.text&&
    (localProtected.text!==remoteProtected.text||localProtected.revision>remoteProtected.revision)){
  ctx.state[id]._pendingAnalysisReplacementNote=localProtected.text;
  ctx.state[id].note=localProtected.text;
 }
 delete ctx.state[id]._syncConflict;
 ctx.cloudMeta[id]={version:conflict.cloudVersion,updatedAt:conflict.cloudUpdatedAt,baseData:cloudRecord(conflict.cloudData)};
 ctx.pending.add(id);persistUserState();render();pushCloud();
}
function useCloudConflict(id){
 const r=ctx.state[id],conflict=r?._syncConflict;if(!conflict)return;
 const choice=ExamCloudSync.resolveProtectedAnalysis(r,conflict.cloudData,ctx.cloudMeta[id]?.baseData);
 if(!choice){setStatus('两端的个人解析版本不一致，请先用新的笔记覆盖解析，再同步。','bad');return}
 const remote=cloudRecord(conflict.cloudData);
 ctx.state[id]=ExamCloudSync.applyProtectedAnalysis(remote,choice.fields);
 delete ctx.state[id]._pendingAnalysisReplacementNote;
 ctx.cloudMeta[id]={version:conflict.cloudVersion,updatedAt:conflict.cloudUpdatedAt,baseData:remote};
 if(choice.source!=='remote')ctx.pending.add(id);else ctx.pending.delete(id);
 persistUserState();render();
 if(choice.source!=='remote')pushCloud();else{setStatus('已采用云端版本','good');pullCloud()}
}


 return Object.freeze({scheduleSync,queueCloud,pushCloud,pullCloud,promoteGuestChanges,applyUser,setupCloud,refreshCloudAutomatically,loadSupabaseWhenOnline,useLocalConflict,useCloudConflict,installLifecycle});
 }
 const api={create};
 root.ExamCloudService=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
