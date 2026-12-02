/* Exam repeated practice: answer feedback lives only in the current visit.
   Total accepted submissions and the accuracy denominator are stored separately. */
(function(root){
 'use strict';
 let current=null;
 const count=value=>Number.isSafeInteger(value)&&value>=0?value:0;
 const cleanSubmittedAt=value=>{
  if(typeof value!=='string'||!value.trim())return null;
  const time=Date.parse(value);
  return Number.isFinite(time)?new Date(time).toISOString():null;
 };
 const totals=record=>{
  const attempts=count(record?.practiceAttempts);
  const correct=Math.min(attempts,count(record?.practiceCorrect));
  return {attempts,correct,rate:attempts?Math.round(correct/attempts*100):null};
 };
 // Older records did not retain every accepted submission. Their safe minimum
 // is the known accuracy attempts, or one when a valid submit timestamp exists.
 const submissions=record=>Math.max(
  count(record?.practiceSubmissions),
  totals(record).attempts,
  cleanSubmittedAt(record?.lastSubmittedAt)?1:0
 );
 const heatLevel=record=>{
  const total=submissions(record);
  return total===0?0:total===1?1:total<=3?2:total<=6?3:4;
 };
 const heatLabel=record=>['未练习','初练','复练','多次','高频'][heatLevel(record)];
 const newVisit=id=>({id,selected:'',submitted:false,revealed:false,expanded:false,correct:false});
 function view(id){
  if(!current||current.id!==id)current=newVisit(id);
  return current;
 }
 function leave(){current=null}
 function restart(id){current=newVisit(id);return current}
 function select(id,answer){
  const visit=view(id);
  if(!visit.submitted)visit.selected=answer;
  return visit;
 }
 function toggleAnalysis(id){
  const visit=view(id);
  visit.expanded=!visit.expanded;
  if(visit.expanded&&!visit.submitted)visit.revealed=true;
  return visit;
 }
 function submit(id,answer,record){
  const visit=view(id);
  if(!visit.selected||visit.submitted)return {accepted:false,counted:false};
  const previousSubmissions=submissions(record);
  visit.submitted=true;
  record.practiceSubmissions=previousSubmissions+1;
  record.lastSubmittedAt=new Date().toISOString();
  visit.correct=visit.selected===answer;
  visit.expanded=true;
  // A submission after revealing the explanation is recorded, but excluded from accuracy.
  const counted=!visit.revealed;
  if(counted){
   const old=totals(record);
   record.practiceAttempts=old.attempts+1;
   record.practiceCorrect=old.correct+(visit.correct?1:0);
  }
  return {accepted:true,counted,correct:visit.correct};
 }
 function cleanLegacy(record){
  const copy={...(record||{})};
  for(const key of ['selected','submitted','revealed','attempts'])delete copy[key];
  const submittedAt=cleanSubmittedAt(copy.lastSubmittedAt);
  if(submittedAt)copy.lastSubmittedAt=submittedAt;
  else delete copy.lastSubmittedAt;
  const total=submissions(copy);
  if(total>0||Object.prototype.hasOwnProperty.call(copy,'practiceSubmissions'))copy.practiceSubmissions=total;
  else delete copy.practiceSubmissions;
  return copy;
 }
 // Find the latest accepted submission within the supplied module question list.
 // Equal timestamps resolve to the later question in catalog order.
 function latestSubmittedQuestion(all,progress){
  let latest=null,latestTime=-Infinity;
  for(const q of all||[]){
   const submittedAt=cleanSubmittedAt(progress?.[q.id]?.lastSubmittedAt);
   if(!submittedAt)continue;
   const time=Date.parse(submittedAt);
   if(time>=latestTime){latest={id:q.id,submittedAt};latestTime=time;}
  }
  return latest;
 }
 // Data-analysis categories use stable knowledge-node IDs; other modules retain their existing labels.
 const categoryKey=q=>q?.knowledgeNodeId||q?.category||'';
 // Display numbers derive from the unfiltered source order within each mapped knowledge node.
 function categoryNumber(all,q){
  if(!q)return 0;
  const key=categoryKey(q);
  return all.filter(item=>categoryKey(item)===key).findIndex(item=>item.id===q.id)+1;
 }
 function categoryTotal(all,q){if(!q)return 0;const key=categoryKey(q);return all.filter(item=>categoryKey(item)===key).length}
 function catalogOrder(all,orderedCategoryIds){
  const groups=new Map();
  for(const q of all){const key=categoryKey(q);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q)}
  if(!Array.isArray(orderedCategoryIds))return Array.from(groups.values()).flat();
  const ordered=[],seen=new Set();
  for(const id of orderedCategoryIds){if(groups.has(id)){ordered.push(...groups.get(id));seen.add(id)}}
  for(const [id,items] of groups)if(!seen.has(id))ordered.push(...items);
  return ordered;
 }
 // Category controls grouping and local numbering, not the practice boundary.
 // Navigate through the complete visible catalog order; active filters still apply.
 function sequence(filtered,active){
  const q=filtered.find(item=>item.id===active);
  return q?filtered:[];
 }
 function catalogPosition(all,id,orderedCategoryIds){
  const ordered=catalogOrder(all,orderedCategoryIds);
  const index=ordered.findIndex(item=>item.id===id);
  return index<0?null:{number:index+1,total:ordered.length};
 }
 const api={view,leave,restart,select,toggleAnalysis,submit,totals,submissions,heatLevel,heatLabel,cleanLegacy,latestSubmittedQuestion,categoryNumber,categoryTotal,catalogOrder,catalogPosition,sequence};
 root.ExamPractice=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
