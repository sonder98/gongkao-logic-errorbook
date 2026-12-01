const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const readJson=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const clone=value=>JSON.parse(JSON.stringify(value));

require('../src/core/data-analysis.js');
require('../src/core/data-loader.js');
const DataAnalysis=globalThis.DataAnalysis;
const source={
 'data/argument/questions.json':readJson('data/argument/questions.json'),
 'data/argument/knowledge.json':readJson('data/argument/knowledge.json'),
 'data/formal/formal-questions.json':readJson('data/formal/formal-questions.json'),
 'data/formal/formal-knowledge.json':readJson('data/formal/formal-knowledge.json'),
 'data/analysis/data-materials.json':readJson('data/analysis/data-materials.json'),
 'data/analysis/data-questions.json':readJson('data/analysis/data-questions.json'),
 'data/analysis/data-knowledge.json':readJson('data/analysis/data-knowledge.json')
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
 assert.equal(argumentQuestions.length,source['data/argument/questions.json'].length);
 assert.equal(argumentQuestions[0].id,source['data/argument/questions.json'][0].id);
 const argumentKnowledge=await loader.loadArgumentKnowledge(argumentQuestions);
 assert.equal(argumentKnowledge.sections.length,source['data/argument/knowledge.json'].sections.length);
 const formal=await loader.loadFormalData(argumentQuestions,argumentKnowledge);
 assert.equal(formal.questions.length,source['data/formal/formal-questions.json'].length);
 assert.equal(formal.knowledge.sections.length,source['data/formal/formal-knowledge.json'].sections.length);
 const data=await loader.loadDataAnalysis({
  argumentQuestions,formalQuestions:formal.questions,
  argumentKnowledge,formalKnowledge:formal.knowledge
 });
 assert.equal(data.materials.length,source['data/analysis/data-materials.json'].length);
 assert.equal(data.questions.length,source['data/analysis/data-questions.json'].length);
 assert.equal(data.knowledge.sections.length,source['data/analysis/data-knowledge.json'].sections.length);
 assert.ok(data.questions.every(question=>typeof question.category==='string'&&question.category.length));
 assert.ok(mock.calls.every(call=>call.options?.cache==='no-cache'),'Every first-party data request must retain no-cache semantics');
 assert.deepEqual(mock.calls.map(call=>call.url),[
  'data/argument/questions.json','data/argument/knowledge.json','data/formal/formal-questions.json','data/formal/formal-knowledge.json',
  'data/analysis/data-materials.json','data/analysis/data-questions.json','data/analysis/data-knowledge.json'
 ]);
 assert.ok(Object.isFrozen(loader),'Loader API must not be mutated by callers');

 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(source,{'data/argument/questions.json':503}).fetchImpl})
   .loadArgumentQuestions(),
  /题库请求失败：HTTP 503/
 );
 const duplicate=clone(source);
 duplicate['data/argument/questions.json'].push(clone(duplicate['data/argument/questions.json'][0]));
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(duplicate).fetchImpl}).loadArgumentQuestions(),
  /题库格式错误或ID重复/
 );
 const brokenKnowledge=clone(source);
 brokenKnowledge['data/argument/knowledge.json'].sections[0].topics[0].questionIds=['missing-question-id'];
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(brokenKnowledge).fetchImpl}).loadArgumentKnowledge(argumentQuestions),
  /未知的关联题目/
 );
 const formalDuplicate=clone(source);
 formalDuplicate['data/formal/formal-questions.json'].push(clone(formalDuplicate['data/formal/formal-questions.json'][0]));
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:createFetch(formalDuplicate).fetchImpl}).loadFormalData(argumentQuestions,argumentKnowledge),
  /形式逻辑题目格式错误或 ID 重复/
 );
 const dataFailure=createFetch(source,{'data/analysis/data-questions.json':404});
 await assert.rejects(
  globalThis.ExamDataLoader.create({fetchImpl:dataFailure.fetchImpl,dataAnalysis:DataAnalysis})
   .loadDataAnalysis({argumentQuestions,formalQuestions:formal.questions,argumentKnowledge,formalKnowledge:formal.knowledge}),
  /资料分析资源加载失败/
 );
 assert.throws(()=>globalThis.ExamDataLoader.create({dataAnalysis:DataAnalysis}),/requires fetchImpl/);

 console.log('Study data loader checks: all seven resources, no-cache requests, schema validation, cross-module references and failure paths OK');
})().catch(error=>{console.error(error);process.exitCode=1});
