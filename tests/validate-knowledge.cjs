const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const book=JSON.parse(fs.readFileSync(path.join(root,'data/argument/knowledge.json'),'utf8'));
const questions=JSON.parse(fs.readFileSync(path.join(root,'data/argument/questions.json'),'utf8'));
const qids=new Set(questions.map(q=>q.id));
const ids=new Set();
assert.ok(Array.isArray(book.sections)&&book.sections.length>=3);
for(const section of book.sections){
 assert.ok(section.id&&section.chapter&&section.title);
 assert.ok(Array.isArray(section.topics)&&section.topics.length,'empty section '+section.id);
 for(const item of section.topics){
  assert.equal(typeof item.id,'string');
  assert.ok(!ids.has(item.id),'duplicate topic '+item.id);
  ids.add(item.id);
  assert.ok(item.title&&item.summary,'missing text '+item.id);
  for(const id of item.questionIds||[])assert.ok(qids.has(id),'unknown question '+id);
 }
}
for(const id of ["unknown-hospital-three-day-registration-initial-followup","unknown-atlas-moth-colorful-wings-mating-attraction"]){
 for(const topicId of ["cause-overview","build-remove-link","match-target"]){
  const topic=book.sections.flatMap(s=>s.topics).find(t=>t.id===topicId);
  assert.ok(topic?.questionIds.includes(id),'new argument problem not linked: '+id+' '+topicId);
 }
}
const causeOverview=book.sections.flatMap(s=>s.topics).find(t=>t.id==='cause-overview');
assert.ok(causeOverview.patterns.some(s=>s.includes('喝茶（C）也能失眠（B）')&&s.includes('作用链条挡死')),'must keep other-cause-versus-blocking distinction');
for(const topicId of ['effect-overview','match-target']){
 const topic=book.sections.flatMap(s=>s.topics).find(t=>t.id===topicId);
 assert.ok(topic?.questionIds.includes('unknown-tiktaalik-fish-lungs-terrestrial-advantage'),'Tiktaalik question must link to '+topicId);
}
const effectOverview=book.sections.flatMap(s=>s.topics).find(t=>t.id==='effect-overview');
assert.ok(effectOverview.patterns.some(s=>s.includes('现象解释')&&s.includes('演化优势')),'missing explanation-strengthening method');
assert.ok(effectOverview.examples.some(x=>(x.title+x.body).includes('肺')&&(x.title+x.body).includes('登陆')),'missing Tiktaalik example');
for(const topicId of ['effect-overview','alternative-causes','match-target']){
 const topic=book.sections.flatMap(s=>s.topics).find(t=>t.id===topicId);
 assert.ok(topic?.questionIds.includes('unknown-hmpv-gorilla-human-to-animal-transmission'),'HMPV question must link to '+topicId);
}
const published=JSON.stringify(book);
for(const banned of ['用户确认','用户要求','下次对话','AGENTS.md','Supabase','ChatGPT'])assert.ok(!published.includes(banned),'non-reader-facing content: '+banned);
const formalBook=JSON.parse(fs.readFileSync(path.join(root,'data/formal/formal-knowledge.json'),'utf8'));
const formalQuestions=JSON.parse(fs.readFileSync(path.join(root,'data/formal/formal-questions.json'),'utf8'));
assert.ok(Array.isArray(formalBook.sections),'formal knowledge sections must be an array');
const formalIds=new Set(formalQuestions.map(q=>q.id));
assert.deepEqual(formalBook.sections.map(section=>section.title),["一、翻译推理","二、矛盾推理","三、真假推理","四、综合推理"]);
const quantifiers=formalBook.sections[0].topics.find(topic=>topic.id==='formal-translation-quantifiers');
assert.ok(quantifiers,'missing collection inference topic');
assert.ok(quantifiers.title.includes('五类集合推理模型'));
assert.ok(quantifiers.patterns.length===5,'exactly five collection inference models');
const collectionQuestionIds=["formal-unknown-party-charter-quantified-converse","formal-unknown-multilingual-employees","formal-unknown-phd-statistics-men","formal-unknown-car-over-600k-scrap","formal-unknown-textile-dormitory-premise","formal-2020-beijing-sprint-longrun-premise","formal-2023-shanghai-film-indian-nonscifi"];
for(const id of collectionQuestionIds)assert.ok(quantifiers.questionIds.includes(id),'collection question not linked: '+id);
assert.equal(new Set(quantifiers.questionIds).size,quantifiers.questionIds.length,'duplicate collection topic question IDs');
assert.ok(!formalBook.sections.some(section=>section.id==='formal-set'),'collection inference must be inside translation');
const truthSection=formalBook.sections.find(s=>s.id==='formal-truth');
assert.deepEqual(truthSection.topics.map(t=>t.id),['formal-truth-contradictions','formal-truth-linked']);
const newTruthQuestions=["formal-unknown-candy-four-children-two-true","formal-2019-jiangxi-speech-first-one-true","formal-unknown-four-classmates-accountant-true","formal-unknown-academic-committee-single-adopted-opinion","formal-unknown-singing-ranking-one-true","formal-unknown-four-training-centers-one-false-conflict"];
assert.deepEqual([...new Set(truthSection.topics.flatMap(t=>t.questionIds))].sort(),newTruthQuestions.slice().sort(),'truth questions all linked');
assert.ok(truthSection.topics[0].patterns.some(s=>s.includes('集合矛盾')&&s.includes('有些A不是B')));
assert.ok(truthSection.topics[1].patterns.some(s=>s.includes('不能同假')));
assert.equal(formalQuestions.filter(q=>q.category==='真假推理').length,6);
assert.equal(formalQuestions.filter(q=>q.category.startsWith('综合推理-')).length,13);
const comprehensiveSection=formalBook.sections.find(s=>s.id==='formal-comprehensive');
assert.deepEqual(comprehensiveSection.topics.map(t=>t.id),["formal-comprehensive-overview","formal-comprehensive-selection","formal-comprehensive-grouping","formal-comprehensive-matching","formal-comprehensive-non-bijective","formal-comprehensive-order"]);
const comprehensiveIds=["formal-unknown-seven-villages-choose-four","formal-unknown-five-skiers-four-events","formal-unknown-four-roads-paired-survey","formal-unknown-weekly-movies-cover-days","formal-unknown-professors-provinces-subjects","formal-unknown-roommates-provinces-universities","formal-unknown-four-streets-income-rank","formal-unknown-five-students-age-major-groups","formal-unknown-four-roommates-graduation-choices-disjoint-options","formal-unknown-four-villages-awards-income-tiers-casework","formal-unknown-cultural-centers-acquaintance-graph","formal-unknown-seven-poetry-recitation-slot-pairs","formal-unknown-six-contestants-rank-gap-three"];
assert.deepEqual([...new Set(comprehensiveSection.topics.flatMap(t=>t.questionIds))].sort(),comprehensiveIds.slice().sort());
const comprehensiveOverview=comprehensiveSection.topics.find(t=>t.id==='formal-comprehensive-overview');
assert.equal(comprehensiveOverview.questionIds.length,13);
const comprehensiveMapping={'入选名额':'selection','分组与排期':'grouping','一一对应与关系网络':'matching','非一一对应匹配':'non-bijective','排序推理':'order'};
const comprehensiveCounts={'入选名额':1,'分组与排期':4,'一一对应与关系网络':3,'非一一对应匹配':1,'排序推理':4};
const comprehensiveQuestions=formalQuestions.filter(q=>q.category.startsWith('综合推理-'));
for(const [label,suffix] of Object.entries(comprehensiveMapping)){
 const group=comprehensiveQuestions.filter(q=>q.category==='综合推理-'+label);
 const topic=comprehensiveSection.topics.find(t=>t.id==='formal-comprehensive-'+suffix);
 assert.equal(group.length,comprehensiveCounts[label]);
 assert.deepEqual(group.map(q=>q.id),topic.questionIds);
 assert.ok(group.every(q=>q.primaryTopicId===topic.id));
}
const formalPractice=require('../src/practice/practice-session.js');
assert.deepEqual(formalPractice.comprehensiveCategories,['入选名额','分组与排期','一一对应与关系网络','非一一对应匹配','排序推理','宫格推理','其他'].map(label=>'综合推理-'+label));
assert.deepEqual([...new Set(formalPractice.catalogOrder(formalQuestions).map(q=>q.category))].filter(key=>key.startsWith('综合推理-')),formalPractice.comprehensiveCategories.slice(0,5));
assert.deepEqual(formalPractice.catalogOrder(comprehensiveQuestions).map(q=>formalPractice.categoryNumber(formalQuestions,q)),[1,1,2,3,4,1,2,3,1,1,2,3,4]);
const groupingTopic=comprehensiveSection.topics.find(t=>t.id==='formal-comprehensive-grouping');
const matchingTopic=comprehensiveSection.topics.find(t=>t.id==='formal-comprehensive-matching');
const nonBijectiveTopic=comprehensiveSection.topics.find(t=>t.id==='formal-comprehensive-non-bijective');
const rankingTopic=comprehensiveSection.topics.find(t=>t.id==='formal-comprehensive-order');
assert.ok(groupingTopic.patterns.some(s=>s.includes('刚好占满'))&&groupingTopic.patterns.some(s=>s.includes('跨时段重复')));
assert.ok(!groupingTopic.patterns.some(s=>s.includes('候选集合')),'candidate-set method belongs to non-bijective matching');
assert.ok(matchingTopic.patterns.some(s=>s.includes('两张'))&&matchingTopic.patterns.some(s=>s.includes('点线图')));
assert.ok(nonBijectiveTopic.patterns.some(s=>s.includes('候选集合'))&&nonBijectiveTopic.patterns.some(s=>s.includes('公共成员')));
assert.ok(rankingTopic.patterns.some(s=>s.includes('不等式链'))&&rankingTopic.patterns.some(s=>s.includes('槽位')));
assert.equal(comprehensiveOverview.title,'综合推理：五大核心模型与选工具流程');
assert.ok(comprehensiveOverview.recognize.some(s=>s.includes('宫格推理')));
assert.deepEqual(comprehensiveSection.topics.map(t=>(t.examples||[]).length),[4,2,3,2,2,3],'preserve the complete user-provided comprehensive examples');
const toolFlowExample=comprehensiveOverview.examples.find(example=>example.title==='选工具流程图');
assert.ok(toolFlowExample?.flowchart,'Comprehensive tool routing must use structured flowchart data');
assert.equal(toolFlowExample.body,undefined,'Do not store the decision tree as paragraph/ASCII text');
assert.equal(toolFlowExample.flowchart.steps.length,3);
assert.deepEqual(toolFlowExample.flowchart.steps.map(step=>step.branches.length),[2,2,2]);
assert.ok(toolFlowExample.flowchart.steps[0].branches[1].continue.title.includes('第 2 步'));
assert.ok(toolFlowExample.flowchart.steps[1].branches[1].continue.title.includes('第 3 步'));
assert.ok(toolFlowExample.flowchart.steps[2].branches[1].outcomes.some(outcome=>outcome.title.includes('关系网络')));

const contradiction=formalBook.sections.find(s=>s.id==='formal-contradiction')?.topics.find(t=>t.id==='formal-contradiction-two-patterns');
assert.ok(contradiction,'missing contradiction inference rules');
const expectedContradictions=[
 'formal-unknown-recruitment-four-positions',
 'formal-unknown-investment-five-fields',
 'formal-unknown-graduates-seven-paths',
 'formal-unknown-secondment-choose-chen',
 'formal-2022-sichuan-excellent-team',
 'formal-2019-jiangsu-project-pair-impossible'
];
assert.deepEqual(contradiction.questionIds,expectedContradictions);
assert.ok(contradiction.patterns.some(x=>x.includes('最短链')),'missing exam strategy');
assert.ok(contradiction.patterns.some(x=>x.includes('不可能')),'missing impossibility strategy');
for(const topicId of ['formal-translation-basics','formal-translation-quantifiers','formal-translation-modality','formal-translation-nested-negation']){
 const topic=formalBook.sections[0].topics.find(t=>t.id===topicId);
 assert.ok(topic,'missing translation topic: '+topicId);
 for(const qid of ['formal-2013-jilin-not-all-people-like-you','formal-2015-fujian-disaster-unless-disagreement']){
  assert.ok(topic.questionIds.includes(qid),'missing link '+topicId+' -> '+qid);
 }
}
for(const section of formalBook.sections){
 assert.ok(section.id&&section.chapter&&section.title&&Array.isArray(section.topics));
 for(const topic of section.topics){
  assert.ok(topic.id.startsWith('formal-')&&topic.title&&topic.summary);
  assert.ok(!ids.has(topic.id),'knowledge ID conflict: '+topic.id);
  ids.add(topic.id);
  for(const id of topic.questionIds||[])assert.ok(formalIds.has(id),'formal knowledge cross-module reference: '+id);
 }
}
// P0/P1 editorial contract: stable topic count, reader-facing wording and concise representative examples.
for(const [topicId,qid] of [
 ['build-remove-link','unknown-cockroach-extermination-allergens-endotoxin-apartment'],
 ['experiment-comparability','unknown-cockroach-extermination-allergens-endotoxin-apartment'],
 ['match-target','unknown-first-exercise-muscle-response-sex-long-term-adaptation']
]){
 const t=book.sections.flatMap(s=>s.topics).find(t=>t.id===topicId);
 assert.ok(t?.questionIds.includes(qid),'unlinked existing argument knowledge: '+topicId);
}
assert.ok(formalBook.sections.flatMap(s=>s.topics).find(t=>t.id==='formal-translation-basics')?.questionIds.includes('formal-unknown-spiritual-production-consumption-necessity'),'unlinked formal translation question');
for(const [topicId,ids] of [
 ['match-target',['unknown-j-city-theatre-monthly-share-ticket-audience','unknown-drug-price-reduction-policies-common-drug-inflation','unknown-xvirus-high-proof-baijiu-prevention-weak-effect']],
 ['identify',['unknown-j-city-theatre-monthly-share-ticket-audience','unknown-drug-price-reduction-policies-common-drug-inflation']],
 ['build-remove-link',['unknown-drug-price-reduction-policies-common-drug-inflation','unknown-xvirus-high-proof-baijiu-prevention-weak-effect']],
 ['cause-overview',['unknown-xvirus-high-proof-baijiu-prevention-weak-effect']],
 ['claim-strength',['unknown-xvirus-high-proof-baijiu-prevention-weak-effect','unknown-first-exercise-muscle-response-sex-long-term-adaptation']]
]){
 const topic=book.sections.flatMap(section=>section.topics).find(topic=>topic.id===topicId);
 for(const id of ids)assert.ok(topic?.questionIds.includes(id),'missing existing knowledge link '+topicId+': '+id);
}
for(const [topicId,qids] of [
 ['implication',['unknown-gout-high-purine-diet-necessary-condition']],['claim-strength',['unknown-gout-high-purine-diet-necessary-condition']],
 ['cause-overview',['unknown-gout-high-purine-diet-necessary-condition','unknown-salty-pickles-hypertension-other-causes']],
 ['build-remove-link',['unknown-gout-high-purine-diet-necessary-condition','unknown-salty-pickles-hypertension-other-causes']],
 ['match-target',['unknown-salty-pickles-hypertension-other-causes']]
]){
 const topic=book.sections.flatMap(s=>s.topics).find(t=>t.id===topicId);
 for(const qid of qids)assert.ok(topic?.questionIds.includes(qid),'missing knowledge link '+topicId+': '+qid);
}
for(const [topicId,questionIds] of [["correlation-vs-cause",["unknown-night-owl-diabetes-risk-association-genetic-direction"]],["match-target",["unknown-night-owl-diabetes-risk-association-genetic-direction","unknown-haimai-offshore-oil-exploration-extraction-prerequisite","unknown-chinese-western-medicine-lifespan-premise-selection","unknown-mir205-hair-follicle-softening-premise"]],["identify",["unknown-night-owl-diabetes-risk-association-genetic-direction","unknown-haimai-offshore-oil-exploration-extraction-prerequisite","unknown-chinese-western-medicine-lifespan-premise-selection","unknown-mir205-hair-follicle-softening-premise"]],["cause-prerequisite-conditions",["unknown-haimai-offshore-oil-exploration-extraction-prerequisite","unknown-chinese-western-medicine-lifespan-premise-selection","unknown-mir205-hair-follicle-softening-premise"]],["two-premise",["unknown-mir205-hair-follicle-softening-premise"]],["irrelevant-repeat",["unknown-chinese-western-medicine-lifespan-premise-selection"]]]){
 const topic=book.sections.flatMap(section=>section.topics).find(x=>x.id===topicId);
 for(const id of questionIds)assert.ok(topic?.questionIds.includes(id),'new question missing existing knowledge association: '+topicId+' / '+id);
}
const argumentTopics=book.sections.flatMap(section=>section.topics);
const formalTopics=formalBook.sections.flatMap(section=>section.topics);
assert.equal(argumentTopics.length,31,'argument knowledge count must remain stable');
assert.equal(formalTopics.length,13,'formal knowledge count includes the new non-bijective matching topic');
for(const topic of [...argumentTopics,...formalTopics]){
 assert.ok(Array.isArray(topic.patterns)&&topic.patterns.length>=2,'missing usable rules: '+topic.id);
 assert.ok(Array.isArray(topic.pitfalls)&&topic.pitfalls.length>=1,'missing usage boundary: '+topic.id);
 const maxExamples=topic.id.startsWith('formal-comprehensive-')?4:2;
 assert.ok((topic.examples||[]).length<=maxExamples,'avoid example logs outside the user-authored comprehensive lesson: '+topic.id);
 const prose=[topic.title,topic.summary,...(topic.recognize||[]),...topic.patterns,...(topic.strengthen||[]),...(topic.weaken||[]),...topic.pitfalls,...(topic.examples||[]).flatMap(e=>[e.title,e.body])].join(' ');
 for(const internal of ['后续学习再补充','后续见到新结构','只先固定','目前没有单独总结','用户明确要求','讨论中的推理倾向','截图标','保留争议']){
  assert.ok(!prose.includes(internal),'agent-facing note leaked into '+topic.id+': '+internal);
 }
}
assert.deepEqual(book.sections.find(s=>s.id==='cause').topics.slice(0,3).map(t=>t.id),
 ['cause-overview','build-remove-link','cause-prerequisite-conditions'],
 'cause inference should introduce mechanism and premises before other evidence methods');
console.log('Knowledge OK:',ids.size,'topics in',book.sections.length+formalBook.sections.length,'sections; all question references valid');
