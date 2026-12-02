/* Safe three-way reconciliation of question progress.
 * Note-derived personal explanations are protected, versioned records.
 * Only the explicit note-replacement UI action may advance their revision. */
(function(root){
 'use strict';
 // Supabase JSONB may return object keys in a different order from the
 // browser's local object. Compare JSON values structurally: object key order
 // is irrelevant, while array order and primitive values remain significant.
 function eq(a,b){
  if(a===b)return true;
  if(a===null||b===null||typeof a!==typeof b)return false;
  if(Array.isArray(a)||Array.isArray(b)){
   return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
    a.every((value,index)=>eq(value,b[index]));
  }
  if(typeof a==='object'){
   const aKeys=Object.keys(a).sort(),bKeys=Object.keys(b).sort();
   return aKeys.length===bKeys.length&&aKeys.every((key,index)=>
    key===bKeys[index]&&eq(a[key],b[key]));
  }
  return false;
 }
 const count=value=>Number.isSafeInteger(value)&&value>=0?value:0;
 const latestTimestamp=(...values)=>{
  let latest=null,latestTime=-Infinity;
  for(const value of values){
   if(typeof value!=='string')continue;
   const time=Date.parse(value);
   if(Number.isFinite(time)&&time>=latestTime){latest=new Date(time).toISOString();latestTime=time;}
  }
  return latest;
 };
 const submissions=record=>Math.max(
  count(record?.practiceSubmissions),
  count(record?.practiceAttempts),
  latestTimestamp(record?.lastSubmittedAt)?1:0
 );
 function protectedAnalysis(record){
  const text=typeof record?.analysisOverride==='string'?record.analysisOverride:'';
  if(!text.trim())return {text:'',revision:0,fields:{}};
  const revision=Number.isSafeInteger(record?.analysisOverrideRevision)&&record.analysisOverrideRevision>0?
   record.analysisOverrideRevision:1;
  return {text,revision,fields:{
   analysisOverride:text,
   analysisOverrideLocked:true,
   analysisOverrideRevision:revision
  }};
 }
 function protectRecord(record){
  const result={...(record||{})},protectedValue=protectedAnalysis(result);
  delete result.analysisOverride;
  delete result.analysisOverrideLocked;
  delete result.analysisOverrideRevision;
  Object.assign(result,protectedValue.fields);
  return result;
 }
 function applyProtectedAnalysis(target,source){
  const result={...(target||{})},protectedValue=protectedAnalysis(source);
  delete result.analysisOverride;
  delete result.analysisOverrideLocked;
  delete result.analysisOverrideRevision;
  Object.assign(result,protectedValue.fields);
  return result;
 }
 // A non-empty protected explanation can never be cleared by sync. Different
 // text is accepted only when its explicit note-replacement revision is newer.
 function resolveProtectedAnalysis(local,remote,baseline){
  const candidates=[
   {source:'local',value:protectedAnalysis(local)},
   {source:'remote',value:protectedAnalysis(remote)},
   {source:'baseline',value:protectedAnalysis(baseline)}
  ].filter(item=>item.value.text);
  if(!candidates.length)return {source:'same',fields:{}};
  const highest=Math.max(...candidates.map(item=>item.value.revision));
  const newest=candidates.filter(item=>item.value.revision===highest);
  const newestTexts=new Set(newest.map(item=>item.value.text));
  if(newestTexts.size>1)return null;
  const chosen=newest.find(item=>item.source==='remote')||newest.find(item=>item.source==='local')||newest[0];
  return {source:chosen.source,fields:chosen.value.fields};
 }
 function normalize(record,key){
  if(key==='review'||key==='wrong')return !!record?.[key];
  if(key==='note')return record?.[key]||'';
  return record?.[key];
 }
 function merge(base,local,remote){
  if(!base||typeof base!=='object'||!local||!remote)return null;
  const protectedChoice=resolveProtectedAnalysis(local,remote,base);
  if(!protectedChoice)return null;
  const merged={...remote},counters=new Set(['practiceAttempts','practiceCorrect','practiceSubmissions']);
  const keys=new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)]);
  keys.delete('_syncConflict');
  keys.delete('analysisOverride');
  keys.delete('analysisOverrideLocked');
  keys.delete('analysisOverrideRevision');
  for(const key of keys){
   if(counters.has(key)||key==='lastSubmittedAt')continue;
   const b=normalize(base,key),l=normalize(local,key),r=normalize(remote,key);
   const lc=!eq(l,b),rc=!eq(r,b);
   if(lc&&rc&&!eq(l,r))return null;
   if(lc){
    if(Object.prototype.hasOwnProperty.call(local,key))merged[key]=local[key];
    else delete merged[key];
   }
  }
  const ba=count(base.practiceAttempts),bc=count(base.practiceCorrect);
  const la=count(local.practiceAttempts),lc=count(local.practiceCorrect);
  const ra=count(remote.practiceAttempts),rc=count(remote.practiceCorrect);
  const bs=submissions(base),ls=submissions(local),rs=submissions(remote);
  if(la<ba||ra<ba||lc<bc||rc<bc||lc>la||rc>ra||ls<bs||rs<bs||ls<la||rs<ra)return null;
  const attempts=ra+(la-ba),correct=rc+(lc-bc),totalSubmissions=rs+(ls-bs);
  if(correct>attempts||!Number.isSafeInteger(attempts)||!Number.isSafeInteger(correct)||
   !Number.isSafeInteger(totalSubmissions)||totalSubmissions<attempts)return null;
  if(attempts||'practiceAttempts' in base||'practiceAttempts' in local||'practiceAttempts' in remote){
   merged.practiceAttempts=attempts;
   merged.practiceCorrect=correct;
  }
  if(totalSubmissions||'practiceSubmissions' in base||'practiceSubmissions' in local||'practiceSubmissions' in remote)
   merged.practiceSubmissions=totalSubmissions;
  const submittedAt=latestTimestamp(base.lastSubmittedAt,local.lastSubmittedAt,remote.lastSubmittedAt);
  if(submittedAt)merged.lastSubmittedAt=submittedAt;
  else delete merged.lastSubmittedAt;
  return applyProtectedAnalysis(merged,protectedChoice.fields);
 }
 function rebaseGuest(base,guest,current){
  if(!base||!guest||!current)return null;
  const protectedChoice=resolveProtectedAnalysis(guest,current,base);
  if(!protectedChoice)return null;
  const ba=count(base.practiceAttempts),bc=count(base.practiceCorrect);
  const ga=count(guest.practiceAttempts),gc=count(guest.practiceCorrect);
  const ca=count(current.practiceAttempts),cc=count(current.practiceCorrect);
  const bs=submissions(base),gs=submissions(guest),cs=submissions(current);
  if(ga<ba||gc<bc||gc>ga||cc>ca||gs<bs||cs<bs||gs<ga||cs<ca)return null;
  const attempts=ca+ga-ba,correct=cc+gc-bc,totalSubmissions=cs+gs-bs;
  if(!Number.isSafeInteger(attempts)||!Number.isSafeInteger(correct)||correct>attempts||
   !Number.isSafeInteger(totalSubmissions)||totalSubmissions<attempts)return null;
  const result={...current},keys=new Set([...Object.keys(base),...Object.keys(guest)]);
  for(const key of keys){
   if(key==='_syncConflict'||key==='practiceAttempts'||key==='practiceCorrect'||key==='practiceSubmissions'||key==='lastSubmittedAt'||
    key==='analysisOverride'||key==='analysisOverrideLocked'||key==='analysisOverrideRevision')continue;
   const b=normalize(base,key),g=normalize(guest,key),c=normalize(current,key);
   if(eq(g,b))continue;
   if(!eq(c,b)&&!eq(c,g))return null;
   if(Object.prototype.hasOwnProperty.call(guest,key))result[key]=guest[key];
   else delete result[key];
  }
  if(attempts||'practiceAttempts' in current||'practiceAttempts' in guest){
   result.practiceAttempts=attempts;result.practiceCorrect=correct;
  }
  if(totalSubmissions||'practiceSubmissions' in current||'practiceSubmissions' in guest)
   result.practiceSubmissions=totalSubmissions;
  const submittedAt=latestTimestamp(base.lastSubmittedAt,guest.lastSubmittedAt,current.lastSubmittedAt);
  if(submittedAt)result.lastSubmittedAt=submittedAt;
  else delete result.lastSubmittedAt;
  return applyProtectedAnalysis(result,protectedChoice.fields);
 }
 root.ExamCloudSync={merge,rebaseGuest,eq,protectedAnalysis,protectRecord,applyProtectedAnalysis,resolveProtectedAnalysis};
 if(typeof module==='object'&&module.exports)module.exports=root.ExamCloudSync;
})(typeof window==='undefined'?globalThis:window);
