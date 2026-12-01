/* Exam · ExamCloudGateway. Explicit dependencies; no duplicate application state. */
(function(root){
 'use strict';
 function create({getClient}){
  const table=()=>getClient().from('question_progress');
  function verify(uid,id){return table().select('data,version').eq('user_id',uid).eq('question_id',id).maybeSingle()}
  function save(id,snapshot,expected){return getClient().rpc('save_question_progress',{p_question_id:id,p_data:snapshot,p_expected_version:expected})}
  function replace(id,note,version){return getClient().rpc('replace_question_analysis',{p_question_id:id,p_note:note,p_expected_version:version})}
  function list(uid){return table().select('question_id,data,version,updated_at').eq('user_id',uid)}
  function listIds(uid,ids){return list(uid).in('question_id',ids)}
  function deleteIds(uid,ids){return table().delete().eq('user_id',uid).in('question_id',ids)}
  return Object.freeze({verify,save,replace,list,listIds,deleteIds});
 }
 const api={create};
 root.ExamCloudGateway=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='undefined'?globalThis:window);
