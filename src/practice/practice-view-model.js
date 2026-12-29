/* Exam · ExamPracticeViewModel. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({ctx,ExamPractice,DataAnalysis}){
function practiceCategoryKey(q){return ctx.currentModule==='data'?(q.knowledgeNodeId||''):q.category}
function practiceCategoryOrder(){return ctx.currentModule==='data'&&ctx.DATA_KNOWLEDGE?DataAnalysis.categoryOrder(ctx.DATA_KNOWLEDGE):null}
function orderedQuestionsFor(module,questions){
 const base=ExamPractice.personalOrder(questions,module,ctx.state),groups=new Map();
 const isImportant=q=>q.important===true||ctx.state?.[q.id]?.personalImportant===true;
 for(const q of base){
  const key=ExamPractice.numberingKey(base,q);
  if(!groups.has(key))groups.set(key,new Map());
  const layoutKey=ExamPractice.layoutKey(module,q.knowledgeNodeId||q.category||'');
  const layout=ctx.state?.[layoutKey]?.personalLayout;
  const group=layout?.groups?.find(item=>item?.ids?.includes(q.id));
  const blockKey=group?'group:'+group.ids.slice().sort().join('|'):'question:'+q.id;
  const blocks=groups.get(key);
  if(!blocks.has(blockKey))blocks.set(blockKey,[]);
  blocks.get(blockKey).push(q);
 }
 return [...groups.values()].flatMap(blocks=>{
  const orderedBlocks=[...blocks.values()].map(items=>({items,important:items.some(isImportant)}));
  orderedBlocks.sort((a,b)=>Number(b.important)-Number(a.important));
  return orderedBlocks.flatMap(block=>{
   const important=block.items.filter(isImportant),regular=block.items.filter(q=>!isImportant(q));
   return [...important,...regular];
  });
 });
}
function orderedQuestions(){return orderedQuestionsFor(ctx.currentModule,ctx.QUESTIONS)}
function filtered(){
 return ExamPractice.catalogOrder(orderedQuestions(),practiceCategoryOrder()).filter(q=>
  (!ctx.groupPracticeIds||ctx.groupPracticeIds.includes(q.id))&&
  (ctx.category==='全部'||practiceCategoryKey(q)===ctx.category)&&
  (!ctx.wrongOnly||ctx.state?.[q.id]?.wrong)&&
  (!ctx.reviewOnly||ctx.state?.[q.id]?.review)&&
  (!ctx.importantOnly||(q.important===true||ctx.state?.[q.id]?.personalImportant===true))&&
  (!ctx.commentOnly||ctx.commentQuestionIds?.has(q.id))
 );
}
function practiceQuestionNumber(q){return String(ExamPractice.categoryNumber(orderedQuestions(),q)).padStart(2,'0')}
function hasPracticeTitle(){return ctx.currentModule!=='data'&&ctx.currentModule!=='verbal'}
function practiceQuestionLabel(q){
 const all=orderedQuestions();
 return ExamPractice.categoryLabel(all,q)+' · 第'+String(ExamPractice.categoryNumber(all,q)).padStart(2,'0')+'题'+(hasPracticeTitle()?' · '+q.title:'');
}
function practiceSequence(){return ExamPractice.sequence(filtered(),ctx.active)}
function latestSubmittedPractice(){
 const bookmark=ExamPractice.latestSubmittedQuestion(ctx.QUESTIONS,ctx.state);
 const position=ExamPractice.catalogPosition(orderedQuestions(),bookmark?.id,practiceCategoryOrder());
 return position?{id:bookmark.id,submittedAt:bookmark.submittedAt,...position}:null;
}
function statistics(){
 const questions=ctx.QUESTIONS,progress=q=>ctx.state?.[q.id]||{};
 const practiced=questions.filter(q=>ExamPractice.submissions(progress(q))>0).length;
 const totals=questions.reduce((sum,q)=>{const n=ExamPractice.totals(progress(q));sum.attempts+=n.attempts;sum.correct+=n.correct;return sum},{attempts:0,correct:0});
 const need=questions.filter(q=>progress(q).review).length;
 const accuracy=totals.attempts?Math.round(totals.correct/totals.attempts*100)+'%':'—';
 return {practiced,totals,need,accuracy};
}

 return Object.freeze({orderedQuestions,orderedQuestionsFor,practiceCategoryKey,practiceCategoryOrder,filtered,practiceQuestionNumber,hasPracticeTitle,practiceQuestionLabel,practiceSequence,latestSubmittedPractice,statistics});
 }
 const api={create};
 root.ExamPracticeViewModel=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
