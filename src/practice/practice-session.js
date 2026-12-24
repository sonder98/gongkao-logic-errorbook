/* Exam repeated practice: answer feedback lives only in the current visit.
   Accuracy history stores counted attempts only; accepted preview submissions remain separate. */
(function(root){
 'use strict';
 let current=null;
 const count=value=>Number.isSafeInteger(value)&&value>=0?value:0;
 const cleanSubmittedAt=value=>{
  if(typeof value!=='string'||!value.trim())return null;
  const time=Date.parse(value);
  return Number.isFinite(time)?new Date(time).toISOString():null;
 };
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
   events.push({correct:value===true||value===1,timestamp:cleanSubmittedAt(timestamps[index]),id});
  });
  return events;
 }
 const totals=record=>{
  const events=historyEvents(record);
  const attempts=Math.max(count(record?.practiceAttempts),events.length);
  const historyCorrect=events.filter(event=>event.correct).length;
  const correct=Math.min(attempts,Math.max(count(record?.practiceCorrect),historyCorrect));
  return {attempts,correct,rate:attempts?Math.round(correct/attempts*100):null};
 };
 const submissions=record=>Math.max(
  count(record?.practiceSubmissions),
  totals(record).attempts,
  cleanSubmittedAt(record?.lastSubmittedAt)?1:0
 );
 const newHistoryId=()=>{
  if(root.crypto&&typeof root.crypto.randomUUID==='function')return root.crypto.randomUUID();
  return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
 };
 function appendHistory(record,correct,submittedAt){
  const events=historyEvents(record);
  events.push({correct:!!correct,timestamp:cleanSubmittedAt(submittedAt),id:newHistoryId()});
  record.history=events.map(event=>event.correct);
  record.historyTimestamps=events.map(event=>event.timestamp);
  record.historyIds=events.map(event=>event.id);
 }
 function getQuestionStatusMeta(question,record){
  const events=historyEvents(record);
  const history=events.map(event=>event.correct);
  const total=history.length;
  const correct=history.filter(Boolean).length;
  const wrong=total-correct;
  const accuracy=total?Math.round(correct/total*100):0;
  const aggregate=totals(record);
  const attempts=aggregate.attempts;
  const allTimeCorrect=aggregate.correct;
  const allTimeWrong=attempts-allTimeCorrect;
  const overallAccuracy=attempts?Math.round(allTimeCorrect/attempts*100):0;
  const submissionCount=submissions(record);
  const isStarred=question?.important===true||record?.personalImportant===true;
  const isReview=!!record?.review;
  const displayMode=total===0?'none':total<=5?'dots':'bar';
  const hasMetaRow=total>0||attempts>0||submissionCount>0||isStarred||isReview;
  const summaryText=attempts?allTimeCorrect+'/'+attempts+' · '+overallAccuracy+'%':'';
  const mixed=correct>0&&wrong>0;
  const barSegments=[];
  for(const outcome of history){
   const last=barSegments[barSegments.length-1];
   if(last&&last.correct===outcome)last.count++;
   else barSegments.push({correct:outcome,count:1});
  }
  const countText=attempts
   ?submissionCount!==attempts?'已提交'+submissionCount+'次 · 计入正确率'+attempts+'次':'练习'+attempts+'次'
   :submissionCount?'已提交'+submissionCount+'次 · 尚无计入正确率的记录':'未练习';
  const historyScope=total<attempts?'逐次轨迹仅从本次升级后开始记录，累计统计保留历史数据。':'';
  const tooltipText=[
   countText,
   attempts?'正确率'+overallAccuracy+'%（对 '+allTimeCorrect+' / 错 '+allTimeWrong+'）':'',
   historyScope,
   isStarred?'重点题':'',
   isReview?'待复习':''
  ].filter(Boolean).join(' · ');
  return {
   history,total,correct,wrong,accuracy,attempts,allTimeCorrect,allTimeWrong,overallAccuracy,
   submissionCount,displayMode,hasMetaRow,summaryText,isStarred,isReview,mixed,
   barSegments,tooltipText,hasLegacyHistory:total<attempts
  };
 }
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
  const submittedAt=new Date().toISOString();
  visit.submitted=true;
  record.practiceSubmissions=previousSubmissions+1;
  record.lastSubmittedAt=submittedAt;
  visit.correct=visit.selected===answer;
  visit.expanded=true;
  // A submission after revealing the explanation is recorded, but excluded from accuracy history.
  const counted=!visit.revealed;
  if(counted){
   const old=totals(record);
   record.practiceAttempts=old.attempts+1;
   record.practiceCorrect=old.correct+(visit.correct?1:0);
   appendHistory(record,visit.correct,submittedAt);
  }
  return {accepted:true,counted,correct:visit.correct};
 }
 function cleanLegacy(record){
  const copy={...(record||{})};
  for(const key of ['selected','submitted','revealed','attempts'])delete copy[key];
  const submittedAt=cleanSubmittedAt(copy.lastSubmittedAt);
  if(submittedAt)copy.lastSubmittedAt=submittedAt;
  else delete copy.lastSubmittedAt;
  const hasHistory=['history','historyTimestamps','historyIds'].some(key=>Object.prototype.hasOwnProperty.call(copy,key));
  if(hasHistory){
   const events=historyEvents(copy);
   copy.history=events.map(event=>event.correct);
   copy.historyTimestamps=events.map(event=>event.timestamp);
   copy.historyIds=events.map(event=>event.id);
   const aggregate=totals(copy);
   if(aggregate.attempts>count(copy.practiceAttempts))copy.practiceAttempts=aggregate.attempts;
   if(aggregate.correct>count(copy.practiceCorrect))copy.practiceCorrect=aggregate.correct;
  }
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
 // Verbal categories with approved subcategories number independently inside each subcategory.
 function hasSubcategoryGroup(all,q){
  if(!q?.category)return false;
  if(q.subcategory)return true;
  if(!q.id?.startsWith('verbal-'))return false;
  return (all||[]).some(item=>item.category===q.category&&item.subcategory);
 }
 function numberingKey(all,q){
  if(!q)return '';
  if(q.knowledgeNodeId)return q.knowledgeNodeId;
  return hasSubcategoryGroup(all,q)?'verbal:'+JSON.stringify([q.category,q.subcategory||'未分类']):categoryKey(q);
 }
 function categoryLabel(all,q){
  if(!q)return '';
  return hasSubcategoryGroup(all,q)?q.category+' · '+(q.subcategory||'未分类'):(q.category||'');
 }
 // Display numbers derive from the supplied full, priority-sorted catalog, never from active filters.
 function categoryNumber(all,q){
  if(!q)return 0;
  const key=numberingKey(all,q);
  return all.filter(item=>numberingKey(all,item)===key).findIndex(item=>item.id===q.id)+1;
 }
 function categoryTotal(all,q){
  if(!q)return 0;
  const key=numberingKey(all,q);
  return all.filter(item=>numberingKey(all,item)===key).length;
 }
 // Comprehensive categories follow the confirmed draft-tool routing order.
 const comprehensiveCategories=Object.freeze(['入选名额','分组与排期','一一对应与关系网络','非一一对应匹配','排序推理','宫格推理','其他'].map(label=>'综合推理-'+label));
 function formalCategoryOrder(all){
  const keys=[...new Set(all.map(categoryKey))];
  if(!keys.some(key=>comprehensiveCategories.includes(key)))return keys;
  const ordered=[];
  for(const key of keys){
   if(comprehensiveCategories.includes(key)){
    if(!ordered.includes(comprehensiveCategories[0]))ordered.push(...comprehensiveCategories);
   }else ordered.push(key);
  }
  return ordered;
 }
 function catalogOrder(all,orderedCategoryIds){
  const groups=new Map();
  for(const q of all){const key=categoryKey(q);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q)}
  if(!Array.isArray(orderedCategoryIds)){
   if(all.some(q=>q.id?.startsWith('formal-')&&comprehensiveCategories.includes(categoryKey(q))))orderedCategoryIds=formalCategoryOrder(all);
   else return Array.from(groups.values()).flat();
  }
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
 // Personal layouts use a reserved record key, never a question ID.
 const layoutKey=(module,key)=>'@personal-layout/'+module+'/'+encodeURIComponent(key);
 const isLayoutKey=id=>typeof id==='string'&&/^@personal-layout\/(argument|formal|data|verbal)\//.test(id);
 function normalizeLayout(ids,value){
  const valid=new Set(ids),seen=new Set(),order=[];
  for(const id of [...(Array.isArray(value?.order)?value.order:[]),...ids])
   if(valid.has(id)&&!seen.has(id)){seen.add(id);order.push(id)}
  const used=new Set(),groups=[];
  for(const g of Array.isArray(value?.groups)?value.groups:[]){
   if(!g||!Array.isArray(g.ids))continue;
   const members=order.filter(id=>g.ids.includes(id)&&!used.has(id));
   if(members.length<2)continue;
   members.forEach(id=>used.add(id));
   groups.push({ids:members,name:typeof g.name==='string'?g.name.trim().slice(0,80):''});
  }
  for(const g of groups){
   const at=order.indexOf(g.ids[0]);
   const rest=order.filter(id=>!g.ids.includes(id));
   rest.splice(at,0,...g.ids);order.splice(0,order.length,...rest);
  }
  return {order,groups};
 }
 function personalOrder(all,module,state){
  const byCategory=new Map();
  for(const q of all){const key=categoryKey(q);if(!byCategory.has(key))byCategory.set(key,[]);byCategory.get(key).push(q)}
  return [...byCategory].flatMap(([key,questions])=>{
   const map=new Map(questions.map(q=>[q.id,q]));
   return normalizeLayout([...map.keys()],state?.[layoutKey(module,key)]?.personalLayout).order.map(id=>map.get(id));
  });
 }
 function moveLayout(value,from,to){
  const block=id=>value.groups.find(g=>g.ids.includes(id))?.ids||[id];
  const moving=block(from),target=block(to);
  if(moving.some(id=>target.includes(id))||!value.order.includes(from)||!value.order.includes(to))return value;
  const forward=value.order.indexOf(moving[0])<value.order.indexOf(target[0]);
  const rest=value.order.filter(id=>!moving.includes(id));
  rest.splice(rest.indexOf(forward?target.at(-1):target[0])+(forward?1:0),0,...moving);
  return {...value,order:rest};
 }
 function setLayoutGroup(value,selection,name,editing=null){
  const selected=new Set(selection);
  const members=value.order.filter(id=>selected.has(id));
  if(members.length<2)return value;
  const groups=value.groups.filter(g=>g!==editing).map(g=>({...g,ids:g.ids.filter(id=>!selected.has(id))})).filter(g=>g.ids.length>1);
  groups.push({ids:members,name:String(name||'').trim().slice(0,80)});
  return normalizeLayout(value.order,{order:value.order,groups});
 }
 const api={layoutKey,isLayoutKey,normalizeLayout,personalOrder,moveLayout,setLayoutGroup,view,leave,restart,select,toggleAnalysis,submit,totals,submissions,historyEvents,
  getQuestionStatusMeta,cleanLegacy,latestSubmittedQuestion,
  categoryNumber,categoryTotal,numberingKey,categoryLabel,catalogOrder,catalogPosition,sequence,comprehensiveCategories,formalCategoryOrder};
 root.ExamPractice=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
