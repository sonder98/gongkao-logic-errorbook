/* Exam · ExamProgressRepository. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({ctx,storage,KEY,ExamPractice,ExamCloudSync,setStatus,renderCloudEntry}){
 const cleanAnalysis=(root.ExamPersonalImport|| (typeof module==='object'&&module.exports?require('../practice/personal-question-import.js'):null)).cleanAnalysis;
function readJSON(key,fall={}){try{return JSON.parse(storage.getItem(key)||'null')||fall}catch(e){return fall}}
function clone(value){return JSON.parse(JSON.stringify(value))}
function cloudRecord(value){const copy=ExamPractice.cleanLegacy(clone(value||{}));delete copy._syncConflict;delete copy._pendingAnalysisReplacementNote;return ExamCloudSync.protectRecord(copy)}
const userKey=()=>KEY+'_user_'+ctx.user.id;
const pendingKey=()=>userKey()+'_pending';
const guestPendingKey=KEY+'_guest_pending';
const guestBaselineKey=KEY+'_guest_baselines';
const guestOwnerKey=KEY+'_guest_account';
const lastAccountKey=KEY+'_last_account';
const metaKey=()=>userKey()+'_cloud_meta';
const noteDraftKey=()=>(ctx.user?userKey():KEY)+'_note_drafts';
function loadNoteDrafts(){
 const value=readJSON(noteDraftKey());
 ctx.noteDrafts=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
}
function persistNoteDrafts(){
 try{
  if(Object.keys(ctx.noteDrafts).length)storage.setItem(noteDraftKey(),JSON.stringify(ctx.noteDrafts));
  else storage.removeItem(noteDraftKey());
 }catch(e){}
}
function persistUserState(){
 try{
  storage.setItem(ctx.user?userKey():KEY,JSON.stringify(ctx.state));
  if(ctx.user){
   storage.setItem(pendingKey(),JSON.stringify([...ctx.pending]));
   storage.setItem(metaKey(),JSON.stringify(ctx.cloudMeta));
  }
  ctx.localSaveProblem=false;
 }catch(e){ctx.localSaveProblem=true;setStatus('本机保存失败，请检查浏览器存储空间','bad')}
 renderCloudEntry();
}
function hasMeaningfulProgress(r){
 if(!r)return false;
 return !!r.personalLayout||ExamPractice.submissions(r)>0||!!r.wrong||!!r.review||r.personalImportant===true||
  !!r.note||!!r.analysisOverride||!!ExamPractice.cleanLegacy(r).lastSubmittedAt;
}
function record(id){return ctx.state[id]||(ctx.state[id]={wrong:false,review:false,personalImportant:false,note:'',practiceAttempts:0,practiceCorrect:0})}

function normalizeImportedRecord(item,current){
 const totals=ExamPractice.totals(item),clean=ExamPractice.cleanLegacy(item);
 const result={
  wrong:!!item.wrong,
  review:!!item.review,
  personalImportant:item.personalImportant===true,
  note:typeof item.note==='string'?cleanAnalysis(item.note).slice(0,20000):'',
  practiceAttempts:totals.attempts,
  practiceCorrect:totals.correct,
  practiceSubmissions:ExamPractice.submissions(item)
 };
 if(clean.lastSubmittedAt)result.lastSubmittedAt=clean.lastSubmittedAt;
 for(const key of ['history','historyTimestamps','historyIds'])
  if(Array.isArray(clean[key]))result[key]=clean[key].slice();
 // Imported backups are never an authorized source for changing protected explanations.
 return ExamCloudSync.applyProtectedAnalysis(result,current||{});
}

 return Object.freeze({getItem:key=>storage.getItem(key),setItem:(key,value)=>storage.setItem(key,value),removeItem:key=>storage.removeItem(key),readJSON,clone,cloudRecord,record,hasMeaningfulProgress,normalizeImportedRecord,persistUserState,loadNoteDrafts,persistNoteDrafts,userKey,pendingKey,guestPendingKey,guestBaselineKey,guestOwnerKey,lastAccountKey,metaKey,noteDraftKey});
 }
 const api={create};
 root.ExamProgressRepository=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
