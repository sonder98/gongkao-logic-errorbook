/* Exam · ExamPracticeViewModel. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({ctx,ExamPractice,DataAnalysis,record}){
function practiceCategoryKey(q){return ctx.currentModule==='data'?(q.knowledgeNodeId||''):q.category}
function practiceCategoryOrder(){return ctx.currentModule==='data'&&ctx.DATA_KNOWLEDGE?DataAnalysis.categoryOrder(ctx.DATA_KNOWLEDGE):null}
function filtered(){
 const needle=ctx.searchTerm.trim().toLocaleLowerCase();
 return ExamPractice.catalogOrder(ctx.QUESTIONS,practiceCategoryOrder()).filter(q=>
  (ctx.category==='全部'||practiceCategoryKey(q)===ctx.category)&&
  (!ctx.wrongOnly||record(q.id).wrong)&&
  (!ctx.reviewOnly||record(q.id).review)&&
  (!ctx.importantOnly||q.important===true)&&
  (!needle||[practiceQuestionLabel(q),q.title,q.stem,q.ask,q.category,q.type].some(value=>String(value||'').toLocaleLowerCase().includes(needle)))
 );
}
function practiceQuestionNumber(q){return String(ExamPractice.categoryNumber(ctx.QUESTIONS,q)).padStart(2,'0')}
function hasPracticeTitle(){return ctx.currentModule!=='data'&&ctx.currentModule!=='verbal'}
function practiceQuestionLabel(q){return q.category+' · 第'+practiceQuestionNumber(q)+'题'+(hasPracticeTitle()?' · '+q.title:'')}
function practiceSequence(){return ExamPractice.sequence(filtered(),ctx.active)}
function latestSubmittedPractice(){
 const bookmark=ExamPractice.latestSubmittedQuestion(ctx.QUESTIONS,ctx.state);
 const position=ExamPractice.catalogPosition(ctx.QUESTIONS,bookmark?.id,practiceCategoryOrder());
 return position?{id:bookmark.id,submittedAt:bookmark.submittedAt,...position}:null;
}
function statistics(){
 const questions=ctx.QUESTIONS;
 const practiced=questions.filter(q=>ExamPractice.totals(record(q.id)).attempts>0).length;
 const totals=questions.reduce((sum,q)=>{const n=ExamPractice.totals(record(q.id));sum.attempts+=n.attempts;sum.correct+=n.correct;return sum},{attempts:0,correct:0});
 const need=questions.filter(q=>record(q.id).review).length;
 const accuracy=totals.attempts?Math.round(totals.correct/totals.attempts*100)+'%':'—';
 return {practiced,totals,need,accuracy};
}

 return Object.freeze({practiceCategoryKey,practiceCategoryOrder,filtered,practiceQuestionNumber,hasPracticeTitle,practiceQuestionLabel,practiceSequence,latestSubmittedPractice,statistics});
 }
 const api={create};
 root.ExamPracticeViewModel=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
