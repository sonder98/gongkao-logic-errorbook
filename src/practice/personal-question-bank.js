/* Independent account-scoped question store; no progress table changes. */
(function(root){
'use strict';
function create({getClient,getUser,storage,onChange}){
 const P=root.ExamPersonalImport;let owner=null,rows=[],epoch=0,lastPull=0,inflight=null,writing=false,error='';
 const key=id=>'exam_personal_questions_v1:'+id,sorted=list=>list.slice().sort((a,b)=>String(a.created_at||'').localeCompare(String(b.created_at||''))||a.id.localeCompare(b.id));
 function account(){const uid=getUser()?.id||null;if(uid===owner)return false;owner=uid;epoch++;lastPull=0;inflight=null;error='';rows=[];if(owner)try{const d=JSON.parse(storage.getItem(key(owner))||'[]');if(Array.isArray(d))rows=sorted(d.filter(r=>r.user_id===owner&&P.valid(r)))}catch(_){}return true}
 const list=()=>owner&&owner===getUser()?.id?rows.slice():[];
 const questions=module=>list().filter(r=>!r.deleted&&r.module===module).map(P.toQuestion);
 function notify(){if(owner!==getUser()?.id)return;try{storage.setItem(key(owner),JSON.stringify(rows))}catch(_){}try{onChange?.()}catch(e){console.warn('个人题库显示刷新失败',e)}}
 async function refresh(force=false){
  account();if(!owner||!getClient()||root.navigator?.onLine===false)return false;if(inflight)return inflight;if(!force&&Date.now()-lastPull<5000)return !error;
  const uid=owner,stamp=epoch,client=getClient();lastPull=Date.now();
  const task=(async()=>{try{
   const fetched=[];
   for(let offset=0;;offset+=200){
    const query=client.from('personal_questions').select('*').eq('user_id',uid).order('created_at').order('id').range(offset,offset+199);
    const res=await (typeof query.abortSignal==='function'&&typeof AbortSignal.timeout==='function'?query.abortSignal(AbortSignal.timeout(10000)):query);
    if(res.error)throw Error(res.error.message);if(!Array.isArray(res.data)||res.data.some(r=>r.user_id!==uid||!P.valid(r)))throw Error('题库数据格式不正确');
    fetched.push(...res.data);if(res.data.length<200)break;
   }
   if(owner!==uid||getUser()?.id!==uid||epoch!==stamp)return false;
   const next=sorted(fetched),changed=JSON.stringify(next)!==JSON.stringify(rows);rows=next;error='';if(changed)notify();return true;
  }catch(e){if(owner===uid&&epoch===stamp)error=e.message||'读取失败';return false}})();
  inflight=task;try{return await task}finally{if(inflight===task)inflight=null}
 }
 async function save(value,previous=null){
  account();if(!owner||!getClient())throw Error('请先登录');if(writing)throw Error('正在保存');
  if(previous&&(!list().some(r=>r.id===previous.id&&r.version===previous.version)||previous.id!==value.id||previous.module!==value.module))throw Error('题目已更新，请重新打开编辑');
  if(!P.valid(value))throw Error('请完整填写题目');
  const uid=owner,table=getClient().from('personal_questions'),fields={category:value.category,title:value.title,stem:value.stem,ask:value.ask,options:value.options,answer:value.answer,analysis:P.cleanAnalysis(value.analysis),deleted:value.deleted};
  writing=true;try{
   const res=previous?await table.update(fields).eq('user_id',uid).eq('id',value.id).eq('version',previous.version).select('*').maybeSingle():await table.insert({...fields,user_id:uid,id:value.id,module:value.module}).select('*').maybeSingle();
   if(res.error)throw Error(res.error.message);if(!P.valid(res.data)||res.data.user_id!==uid)throw Error('保存未确认，可能存在版本冲突，请重新打开录题');
   if(owner!==uid||getUser()?.id!==uid)throw Error('账号已切换');epoch++;rows=sorted([...rows.filter(r=>r.id!==value.id),res.data]);error='';notify();return res.data;
  }finally{writing=false}
 }
 return {account,list,questions,refresh,save,status:()=>error};
}
root.ExamPersonalBank={create};if(typeof module==='object'&&module.exports)module.exports={create};
})(globalThis);
