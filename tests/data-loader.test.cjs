const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const readJson=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const clone=value=>JSON.parse(JSON.stringify(value));

require('../data-analysis.js');
require('../data-loader.js');
const DataAnalysis=globalThis.DataAnalysis;
const source={
 'questions.json':readJson('questions.json'),
 'knowledge.json':readJson('knowledge.json'),
 'formal-questions.json':readJson('formal-questions.json'),
 'formal-knowledge.json':readJson('formal-knowledge.json'),
 'data-materials.json':readJson('data-materials.json'),
 'data-questions.json':readJson('data-questions.json'),
 'data-knowledge.json':readJson('data-knowledge.json')
};
function createFetch(data=source,failures={}){
 const calls=[];
 const fetchImpl=async(url,options)=>{
  calls.push({url,options});
  if(Object.hasOwn(failures,url))return {ok:false,status:failures[url],json:async()=>null};
  if(!Object.hasOwn(data,url))throw new Error('Unexpected URL: '+url);
  const value=clone(data[url]);
  return {ok:true,status:200,json:async()=>value};
 };
 return {fetchImpl,calls};
}

(async()=>{
 const mock=createFetch();
 const loader=globalThis.ExamDataLoader.create({fetchImpl:mock.fetchImpl,dataAnalysis:DataAnalysis});
 const argumentQuestions=await loader.loadArgumentQuestions();
 assert.equal(argumentQuestions.length,source['questions.json'].length);
 assert.equal(argumentQuestions[0].id,source['questions.json'][0].id);
 const argumentKnowledge=await loader.loadArgumentKnowledge(argumentQuestions);
 assert.equal(argumentKnowledge.sections.length,source['knowledge.json'].sections.length);
 const formal=await loader.loadFormalData(argumentQuestions,argumentKnowledge);
 assert.equal(formal.questions.length,source['formal-questions.json'].length);
 assert.equal(formal.knowledge.sections.length,source['formal-knowledge.json'].sections.length);
 const data=await loader.loadDataAnalysis({
  argumentQuestions,formalQuestions:formal.questions,
  argumentKnowledge,formalKnowledge:formal.knowledge
 });
 assert.equal(data.materials.length,source['data-materials.json'].length);
 assert.equal(data.questions.length,source['data-questions.json'].length);
 assert.equal(data.knowledge.sections.length,source['data-knowledge.json'].sections.length);
 assert.ok(data.questions.every(question=>typeof question.category==='string'&&question.category.length));
 assert.ok(mock.calls.every(call=>call.options?.cache==='no-cache'),'Every first-party data request must retain no-cache semantics');
 assert.deepEqual(mock.calls.map(call=>call.url),[
  'questions.json','knowledge.json','formal-questions.json','formal-knowledge.json',
  'data-materials.json','data-questions.json','data-knowledge.json'
 ]);
 assert.ok(Object.isFrozen(loader),'Loader API must not be mutated by callers');

 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(source,{'questions.json':503}).fetchImpl})
   .loadArgumentQuestions(),
  /题库请求失败：HTTP 503/
 );
 const duplicate=clone(source);
 duplicate['questions.json'].push(clone(duplicate['questions.json'][0]));
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(duplicate).fetchImpl}).loadArgumentQuestions(),
  /题库格式错误或ID重复/
 );
 const brokenKnowledge=clone(source);
 brokenKnowledge['knowledge.json'].sections[0].topics[0].questionIds=['missing-question-id'];
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(brokenKnowledge).fetchImpl}).loadArgumentKnowledge(argumentQuestions),
  /未知的关联题目/
 );
 const formalDuplicate=clone(source);
 formalDuplicate['formal-questions.json'].push(clone(formalDuplicate['formal-questions.json'][0]));
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(formalDuplicate).fetchImpl}).loadFormalData(argumentQuestions,argumentKnowledge),
  /形式逻辑题目格式错误或 ID 重复/
 );
 const dataFailure=createFetch(source,{'data-questions.json':404});
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:dataFailure.fetchImpl,dataAnalysis:DataAnalysis})
   .loadDataAnalysis({argumentQuestions,formalQuestions:formal.questions,argumentKnowledge,formalKnowledge:formal.knowledge}),
  /资料分析资源加载失败/
 );
 assert.throws(()=>globalThis.ExamDataLoader.create({dataAnalysis:DataAnalysis}),/requires fetchImpl/);

 console.log('Study data loader checks: all seven resources, no-cache requests, schema validation, cross-module references and failure paths OK');
})().catch(error=>{console.error(error);process.exitCode=1});
