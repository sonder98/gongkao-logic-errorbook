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
 function historyEvents(record){
  const values=Array.isArray(record?.history)?record.history:[];
  const timestamps=Array.isArray(record?.historyTimestamps)?record.historyTimestamps:[];
  const ids=Array.isArray(record?.historyIds)?record.historyIds:[];
  const seen=new Set(),events=[];
  values.forEach((value,index)=>{
   if(value!==true&&value!==false&&value!==0&&value!==1)return;
   const suppliedId=typeof ids[index]==='string'?ids[index].trim():'';
   const id=suppliedId||'legacy-'+String(index).padStart(8,'0');
   if(seen.has(id))return;
   seen.add(id);
   const rawTime=typeof timestamps[index]==='string'?Date.parse(timestamps[index]):NaN;
   events.push({id,correct:value===true||value===1,timestamp:Number.isFinite(rawTime)?new Date(rawTime).toISOString():null});
  });
  return events;
 }
 // The history booleans stay a compact, chronological array. Parallel IDs and
 // timestamps let concurrent devices merge distinct attempts without guessing order.
 function mergeHistory(base,local,remote){
  const keys=['history','historyTimestamps','historyIds'];
  const present=[base,local,remote].some(record=>record&&keys.some(key=>Object.prototype.hasOwnProperty.call(record,key)));
  if(!present)return {present:false,fields:{}};
  const merged=new Map();
  for(const record of [base,local,remote]){
   for(const event of historyEvents(record)){
    const previous=merged.get(event.id);
    if(previous){
     if(previous.correct!==event.correct)return null;
     if(previous.timestamp&&event.timestamp&&previous.timestamp!==event.timestamp)return null;
     if(!previous.timestamp&&event.timestamp)previous.timestamp=event.timestamp;
    }else merged.set(event.id,{...event});
   }
  }
  const events=[...merged.values()].sort((a,b)=>{
   if(!a.timestamp&&b.timestamp)return -1;
   if(a.timestamp&&!b.timestamp)return 1;
   if(a.timestamp&&b.timestamp){
    const difference=Date.parse(a.timestamp)-Date.parse(b.timestamp);
    if(difference)return difference;
   }
   return a.id.localeCompare(b.id);
  });
  return {present:true,fields:{
   history:events.map(event=>event.correct),
   historyTimestamps:events.map(event=>event.timestamp),
   historyIds:events.map(event=>event.id)
  }};
 }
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
  if(key==='personalImportant')return record?.personalImportant===true;
  if(key==='note')return record?.[key]||'';
  return record?.[key];
 }
 // Layout snapshots merge atomically. Concurrent edits use the latest explicit save.
 function layoutWinner(local,remote){
  if(!local?.personalLayout)return remote;
  if(!remote?.personalLayout)return local;
  const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
  const key=r=>String(r.personalLayoutSavedAt||'')+'|'+JSON.stringify(canonical(r.personalLayout));
  return key(local)>=key(remote)?local:remote;
 }
 function merge(base,local,remote){
  if((local?.personalLayout||remote?.personalLayout)&&!local?.analysisOverride&&!remote?.analysisOverride&&!base?.analysisOverride)return layoutWinner(local,remote);
  if(!base||typeof base!=='object'||!local||!remote)return null;
  const protectedChoice=resolveProtectedAnalysis(local,remote,base);
  if(!protectedChoice)return null;
  const historyChoice=mergeHistory(base,local,remote);
  if(!historyChoice)return null;
  const merged={...remote},counters=new Set(['practiceAttempts','practiceCorrect','practiceSubmissions']);
  const historyKeys=new Set(['history','historyTimestamps','historyIds']);
  const keys=new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)]);
  keys.delete('_syncConflict');
  keys.delete('analysisOverride');
  keys.delete('analysisOverrideLocked');
  keys.delete('analysisOverrideRevision');
  for(const key of keys){
   if(counters.has(key)||historyKeys.has(key)||key==='lastSubmittedAt')continue;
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
  if(historyChoice.present)Object.assign(merged,historyChoice.fields);
  const submittedAt=latestTimestamp(base.lastSubmittedAt,local.lastSubmittedAt,remote.lastSubmittedAt);
  if(submittedAt)merged.lastSubmittedAt=submittedAt;
  else delete merged.lastSubmittedAt;
  return applyProtectedAnalysis(merged,protectedChoice.fields);
 }
 function rebaseGuest(base,guest,current){
  if((guest?.personalLayout||current?.personalLayout)&&!guest?.analysisOverride&&!current?.analysisOverride&&!base?.analysisOverride)return layoutWinner(guest,current);
  if(!base||!guest||!current)return null;
  const protectedChoice=resolveProtectedAnalysis(guest,current,base);
  if(!protectedChoice)return null;
  const historyChoice=mergeHistory(base,guest,current);
  if(!historyChoice)return null;
  const ba=count(base.practiceAttempts),bc=count(base.practiceCorrect);
  const ga=count(guest.practiceAttempts),gc=count(guest.practiceCorrect);
  const ca=count(current.practiceAttempts),cc=count(current.practiceCorrect);
  const bs=submissions(base),gs=submissions(guest),cs=submissions(current);
  if(ga<ba||gc<bc||gc>ga||cc>ca||gs<bs||cs<bs||gs<ga||cs<ca)return null;
  const attempts=ca+ga-ba,correct=cc+gc-bc,totalSubmissions=cs+gs-bs;
  if(!Number.isSafeInteger(attempts)||!Number.isSafeInteger(correct)||correct>attempts||
   !Number.isSafeInteger(totalSubmissions)||totalSubmissions<attempts)return null;
  const result={...current},keys=new Set([...Object.keys(base),...Object.keys(guest)]);
  const historyKeys=new Set(['history','historyTimestamps','historyIds']);
  for(const key of keys){
   if(key==='_syncConflict'||key==='practiceAttempts'||key==='practiceCorrect'||key==='practiceSubmissions'||key==='lastSubmittedAt'||
    historyKeys.has(key)||key==='analysisOverride'||key==='analysisOverrideLocked'||key==='analysisOverrideRevision')continue;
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
  if(historyChoice.present)Object.assign(result,historyChoice.fields);
  const submittedAt=latestTimestamp(base.lastSubmittedAt,guest.lastSubmittedAt,current.lastSubmittedAt);
  if(submittedAt)result.lastSubmittedAt=submittedAt;
  else delete result.lastSubmittedAt;
  return applyProtectedAnalysis(result,protectedChoice.fields);
 }
 root.ExamCloudSync={merge,rebaseGuest,eq,protectedAnalysis,protectRecord,applyProtectedAnalysis,resolveProtectedAnalysis,historyEvents,mergeHistory};
 if(typeof module==='object'&&module.exports)module.exports=root.ExamCloudSync;
})(typeof window==='undefined'?globalThis:window);
