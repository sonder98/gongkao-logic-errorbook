const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const q=JSON.parse(fs.readFileSync(path.join(root,'data/argument/questions.json'),'utf8'));
const knowledge=JSON.parse(fs.readFileSync(path.join(root,'data/argument/knowledge.json'),'utf8'));
const ui=require('./app-source.cjs').readAppSource();
const topicById=new Map(knowledge.sections.flatMap(section=>section.topics.map(topic=>[topic.id,{...topic,sectionTitle:section.title}])));
const practice=require('../src/practice/practice-session.js');
assert.ok(!ui.includes('safe(q.exam)')&&!ui.includes('safe(q.year)'),'Question chrome must not display exam provenance');
assert.ok(!ui.includes("q.title+' · '+q.exam"),'Navigation must not show exam year/province source');
assert.ok(!ui.includes('safe(q.category)</span>')&&!ui.includes('safe(q.type)</span>'),'Question header must not show generated category/type tags');
assert.ok(!ui.includes('主知识点')&&!ui.includes('相关知识')&&!ui.includes('kb-question-resources')&&!ui.includes('linkedTopics('),'Question card must not show generated knowledge summaries or links');
assert.ok(ui.includes('practiceCategoryKey(q)')&&ui.includes('DataAnalysis.categoryOrder(ctx.DATA_KNOWLEDGE)'),'Data-analysis catalog filters must derive categories and order from the knowledge taxonomy');
assert.ok(require('fs').readFileSync(path.join(root,'src/practice/practice-session.js'),'utf8').includes('q?.knowledgeNodeId'),'Practice numbering must group data questions by stable knowledge-node ID');
assert.ok(ui.includes('ExamPractice.categoryNumber(orderedQuestions(),q)'),'Category-based question numbering must remain active');
const legacy=["2008-yumi","2022-dingcan","fruit","2025-fish","medical","2024-hebei-diet-cognition","2025-guangdong-sanzhiyifu-adhd-intervention","unknown-peach-bagging-small-fruit"];
assert.ok(Array.isArray(q)&&q.length>=legacy.length,'历史题目不得减少');
assert.deepEqual(q.slice(0,legacy.length).map(x=>x.id),legacy,'历史题目ID及顺序不可更改');
assert.equal(new Set(q.map(x=>x.id)).size,q.length,'题目ID不可重复');
const required=['id','title','category','type','difficulty','stem','ask','answer','structure','reason','trap','image'];
for(const item of q){
 for(const key of required)assert.equal(typeof item[key],'string',item.id+': '+key+' 字段不合法');
 for(const key of ['year','exam'])if(item[key]!==undefined)assert.equal(typeof item[key],'string',item.id+': optional provenance metadata invalid');
 if(Object.hasOwn(item,'rule'))assert.equal(typeof item.rule,'string',item.id+': optional rule must be a string');
 assert.ok(Array.isArray(item.options)&&item.options.length>=2&&item.options.length<=5,item.id+' 选项数量异常');
 assert.ok(item.options.every(opt=>typeof opt==='string'&&opt.trim()),item.id+' 选项不完整');
 assert.ok('ABCDE'.slice(0,item.options.length).includes(item.answer),item.id+' 正确答案无效');
 assert.ok(item.image===''||item.image==='legacy:'+item.id,item.id+' 图片字段不符合规则');
 if(Object.hasOwn(item,'important'))assert.equal(typeof item.important,'boolean',item.id+' 重点标记须为布尔值');
 assert.equal(typeof item.primaryTopicId,'string',item.id+' 主知识点 ID 缺失');
 const primaryTopic=topicById.get(item.primaryTopicId);
 assert.ok(primaryTopic,item.id+' 主知识点不存在');
 assert.equal(item.category,primaryTopic.sectionTitle+'-'+primaryTopic.title,item.id+' 分类必须对应一级章节与二级知识点');
 assert.ok((primaryTopic.questionIds||[]).includes(item.id),item.id+' 主知识点缺少反向题目关联');
 for(const key of ['questionNumber','displayNumber','sequenceNumber'])assert.ok(!Object.hasOwn(item,key),item.id+' 不得保存静态题号');
}
// Classification-based numbering stays local; practice navigation spans the full visible catalog.
const ordered=practice.catalogOrder(q);
for(const item of q){
 const peers=q.filter(candidate=>candidate.category===item.category);
 assert.equal(practice.categoryNumber(q,item),peers.findIndex(candidate=>candidate.id===item.id)+1,item.id+' 分类内编号不正确');
 assert.equal(practice.categoryTotal(q,item),peers.length,item.id+' 分类题数不正确');
 const sequence=practice.sequence(ordered,item.id);
 assert.deepEqual(sequence.map(candidate=>candidate.id),ordered.map(candidate=>candidate.id),
  item.id+' 连续练习序列应覆盖当前模块全部可见分类');
}
const filteredQuestions=q.filter((item,index)=>index%2===0);
for(const item of filteredQuestions){
 const peers=q.filter(candidate=>candidate.category===item.category);
 assert.equal(practice.categoryNumber(q,item),peers.findIndex(candidate=>candidate.id===item.id)+1,item.id+' 筛选后不得重新编号');
}
const archive=path.join(root,'legacy/questions-with-original-images-20261028.html');
assert.ok(fs.existsSync(archive),'原图历史文件不存在');
const content=fs.readFileSync(archive,'utf8');
const match=content.match(/const QUESTIONS=(\[[\s\S]*?\]);/);
assert.ok(match,'原图归档缺少历史QUESTIONS');
const oldQuestions=JSON.parse(match[1]);
for(const item of q.filter(x=>x.image)){
 const old=oldQuestions.find(x=>x.id===item.id);
 assert.ok(old && old.image.startsWith('data:image/'),item.id+' 历史原图缺失');
}
const newArgumentBatch=[["unknown-hospital-three-day-registration-initial-followup","A","build-remove-link"],["unknown-atlas-moth-colorful-wings-mating-attraction","A","build-remove-link"]];
for(const [id,answer,topicId] of newArgumentBatch){
 const item=q.find(x=>x.id===id);
 assert.ok(item&&item.answer===answer,'new argument logic problem missing or incorrect: '+id);
 assert.equal(item.primaryTopicId,topicId);
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
}
assert.equal(q.find(x=>x.id==='unknown-atlas-moth-colorful-wings-mating-attraction').important,true,'moth reasoning must be marked important');
const gorilla=q.find(x=>x.id==='unknown-hmpv-gorilla-human-to-animal-transmission');
assert.ok(gorilla&&gorilla.answer==='C'&&gorilla.primaryTopicId==='alternative-causes','HMPV gorilla exercise incomplete');
assert.equal(gorilla.options.length,4);
assert.equal(gorilla.image,'');
const tiktaalik=q.find(x=>x.id==='unknown-tiktaalik-fish-lungs-terrestrial-advantage');
assert.ok(tiktaalik&&tiktaalik.answer==='A'&&tiktaalik.primaryTopicId==='effect-overview','Tiktaalik explanation-strengthening question missing or incorrect');
assert.equal(tiktaalik.type,'解释型加强');
assert.equal(tiktaalik.options.length,4);
assert.equal(tiktaalik.image,'');
for(const [id,answer,topicId] of [["unknown-cockroach-extermination-allergens-endotoxin-apartment","B","build-remove-link"],["unknown-first-exercise-muscle-response-sex-long-term-adaptation","A","match-target"]]) {
 const item=q.find(x=>x.id===id);
 assert.ok(item&&item.answer===answer&&item.primaryTopicId===topicId,'missing new argument problem: '+id);
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
}
assert.ok(q.filter(item=>typeof item.rule==='string'&&item.rule.trim()).length<q.length/2,'do not write new rules for every argument question');
assert.ok(!Object.hasOwn(q.find(item=>item.id==='unknown-cloud-flight-recorder-reliability'),'rule'),'question-specific argument analysis should stay in explanation');
const tomato=q.find(item=>item.id==='unknown-tomato-supermarket-sales-drop-retail-channel');
assert.ok(tomato&&tomato.answer==='C'&&tomato.primaryTopicId==='match-target','tomato supermarket contradiction explanation missing or misclassified');
assert.equal(tomato.category,'常见陷阱与力度-结论指向：对象、指标与程度');
assert.equal(tomato.type,'矛盾解释');
assert.equal(tomato.options.length,4);
assert.equal(tomato.image,'');
assert.ok(tomato.reason.includes('购买西红柿的习惯')&&tomato.reason.includes('大部分超市不再销售'),'tomato explanation must distinguish buying habit from supermarket sales');
assert.ok(tomato.trap.includes('供货渠道不唯一')&&tomato.trap.includes('时间不匹配')&&tomato.trap.includes('程度不明确'),'retain all three D-option weaknesses');
assert.ok(tomato.trap.includes('家门口的菜摊')&&tomato.trap.includes('购买渠道发生变化'),'retain B as a plausible channel-shift explanation while comparing strength');
const matchTarget=topicById.get('match-target');
const effectOverview=topicById.get('effect-overview');
assert.ok(matchTarget.questionIds.includes(tomato.id),'tomato question must link to its primary object/indicator topic');
assert.ok(effectOverview.questionIds.includes(tomato.id),'tomato contradiction explanation must link to the explanation overview');
assert.ok(Object.hasOwn(q.find(item=>item.id==='unknown-first-exercise-muscle-response-sex-long-term-adaptation'),'rule'),'representative transferable principle retained');
for(const [id,answer,topicId] of [
 ['unknown-j-city-theatre-monthly-share-ticket-audience','B','match-target'],
 ['unknown-drug-price-reduction-policies-common-drug-inflation','B','build-remove-link'],
 ['unknown-xvirus-high-proof-baijiu-prevention-weak-effect','B','claim-strength']
]){
 const item=q.find(x=>x.id===id);
 assert.ok(item && item.answer===answer && item.primaryTopicId===topicId,'missing argument problem '+id);
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
 assert.ok(!Object.hasOwn(item,'rule'),'do not invent a per-question transferable rule: '+id);
}
const muscleComparison=q.find(x=>x.id==='unknown-first-exercise-muscle-response-sex-long-term-adaptation');
assert.equal(muscleComparison.answer,'A');
assert.ok(muscleComparison.trap.includes('高度白酒预防X病毒题') && muscleComparison.reason.includes('整体评价'),'muscle comparison explanation must remain');
for(const [id,answer,topicId] of [['unknown-gout-high-purine-diet-necessary-condition','D','implication'],['unknown-salty-pickles-hypertension-other-causes','B','match-target']]){
 const item=q.find(x=>x.id===id);
 assert.ok(item&&item.answer===answer&&item.primaryTopicId===topicId,'new argument exercise missing: '+id);
 assert.equal(item.options.length,4);assert.equal(item.image,'');
 assert.ok(!Object.hasOwn(item,'rule'),'do not invent per-question rule: '+id);
}
assert.ok(q.find(x=>x.id==='unknown-gout-high-purine-diet-necessary-condition').reason.includes('A且非B'));
assert.ok(q.find(x=>x.id==='unknown-salty-pickles-hypertension-other-causes').trap.includes('误选D'));
for(const [id,answer] of [["unknown-night-owl-diabetes-risk-association-genetic-direction","C"],["unknown-haimai-offshore-oil-exploration-extraction-prerequisite","C"],["unknown-chinese-western-medicine-lifespan-premise-selection","C"],["unknown-mir205-hair-follicle-softening-premise","D"]]){
 const question=q.find(x=>x.id===id);
 assert.ok(question&&question.answer===answer,'missing or incorrect newly discussed problem: '+id);
 assert.equal(question.options.length,4);
 assert.equal(question.image,'');
 assert.ok(!Object.hasOwn(question,'rule'),'avoid per-question unique rules: '+id);
}
const medicine=q.find(x=>x.id==='unknown-chinese-western-medicine-lifespan-premise-selection');
assert.equal(medicine.important,true);
assert.ok(medicine.reason.includes('寿命变化')&&medicine.trap.includes('核心比较立场'),'medicine answer analysis must keep the reasoning chain and D distinction');
assert.ok(!/不是.{0,50}而是/.test(medicine.structure+' '+medicine.reason+' '+medicine.trap),'medicine answer should avoid defensive template language');
const whitening=q.find(item=>item.id==='unknown-tyrosinase-skin-commensal-whitening-low-toxicity');
assert.ok(whitening&&whitening.answer==='C'&&whitening.primaryTopicId==='claim-strength','missing paired low-toxicity whitening problem');
assert.equal(whitening.options.length,4);
assert.equal(whitening.image,'');
assert.ok(!Object.hasOwn(whitening,'rule'),'new comparison must reuse existing knowledge');
assert.ok(whitening.reason.includes('毒性低')&&whitening.trap.includes('高度白酒预防X病毒题'),'whitening comparison reasoning');
const winePair=q.find(item=>item.id==='unknown-xvirus-high-proof-baijiu-prevention-weak-effect');
assert.ok(winePair.reason.includes('风险小幅下降')&&winePair.trap.includes('美白剂题'),'wine comparison reasoning');
const sIsland=q.find(item=>item.id==='unknown-s-island-moai-quarry-work-areas-multiple-tribes');
assert.ok(sIsland && sIsland.primaryTopicId==='effect-overview' && sIsland.answer==='D','S岛石像题必须正确入库');
assert.equal(sIsland.options.length,4);
assert.equal(sIsland.image,'');
assert.ok(!Object.hasOwn(sIsland,'rule'),'单题A/D力度比较不另建规则');
assert.ok(sIsland.trap.includes('A说明') && sIsland.trap.includes('D提供'),'A和D的相对加强力度需要保留');
const supermarket=q.find(item=>item.id==='unknown-international-supermarket-opening-day-low-price-promotion');
assert.ok(supermarket&&supermarket.primaryTopicId==='alternative-causes'&&supermarket.answer==='D','supermarket cause-attribution question must be present');
assert.equal(supermarket.options.length,4);
assert.equal(supermarket.image,'');
assert.ok(!Object.hasOwn(supermarket,'rule'),'reuse the existing alternative-causes topic');
assert.ok(supermarket.reason.includes('优惠广告')&&supermarket.trap.includes('D/C'),'preserve the causal and competing-explanation qualification');
const added_0=q.find(item=>item.id==='unknown-antiaging-hydrogel-metabolism-telomere-muscle-regeneration');
assert.ok(added_0&&added_0.answer==='C'&&added_0.primaryTopicId==='build-remove-link','new exercise: unknown-antiaging-hydrogel-metabolism-telomere-muscle-regeneration');
assert.equal(added_0.options.length,4);
assert.equal(added_0.image,'');
assert.ok(!Object.hasOwn(added_0,'rule'),'reuse existing topic');
const added_1=q.find(item=>item.id==='unknown-theanine-drink-sleep-study-antidepressant-confounding');
assert.ok(added_1&&added_1.answer==='D'&&added_1.primaryTopicId==='experiment-comparability','new exercise: unknown-theanine-drink-sleep-study-antidepressant-confounding');
assert.equal(added_1.options.length,4);
assert.equal(added_1.image,'');
assert.ok(!Object.hasOwn(added_1,'rule'),'reuse existing topic');
const added_2=q.find(item=>item.id==='unknown-himalaya-glacier-temperature-sensitivity-total-disappearance');
assert.ok(added_2&&added_2.answer==='B'&&added_2.primaryTopicId==='build-remove-link','new exercise: unknown-himalaya-glacier-temperature-sensitivity-total-disappearance');
assert.equal(added_2.options.length,4);
assert.equal(added_2.image,'');
assert.ok(!Object.hasOwn(added_2,'rule'),'reuse existing topic');
const aiCustomerService=q.find(item=>item.id==='unknown-online-store-ai-customer-service-job-disappearance');
assert.ok(aiCustomerService&&aiCustomerService.primaryTopicId==='introduce-other-factors-pros-cons'&&aiCustomerService.answer==='A','AI客服选非题必须正确入库');
assert.equal(aiCustomerService.options.length,4);
assert.equal(aiCustomerService.image,'');
assert.ok(!Object.hasOwn(aiCustomerService,'rule'),'沿用原有知识点，不新增单题口诀');
assert.ok(aiCustomerService.reason.includes('研发成本')&&aiCustomerService.reason.includes('长期运营成本'),'保留A研发成本和长期替代成本的区别');
assert.ok(aiCustomerService.trap.includes('很快')&&aiCustomerService.trap.includes('复杂问题'),'保留C/D削弱位置');
const vegetarian=q.find(item=>item.id==='unknown-vegetarianism-intelligence-common-cause');
assert.ok(vegetarian&&vegetarian.answer==='A'&&vegetarian.primaryTopicId==='direction-confounding','素食与智商共同原因题必须正确入库');
assert.equal(vegetarian.important,true,'素食与智商题必须标记为重点题');
assert.equal(vegetarian.options.length,4);
assert.equal(vegetarian.image,'');
assert.ok(vegetarian.reason.includes('经常光顾素食餐馆')&&vegetarian.reason.includes('C→A')&&vegetarian.reason.includes('C→B'),'共同原因题须保留主体错位与因果链分析');
assert.ok(vegetarian.trap.includes('相关性直接推出因果关系'),'共同原因题须保留因果推断辨析');
const commonCauseTopic=topicById.get('direction-confounding');
assert.ok(commonCauseTopic.questionIds.includes(vegetarian.id),'共同原因知识点须反向关联素食与智商题');
assert.ok(commonCauseTopic.patterns.some(pattern=>pattern.includes('C→A')&&pattern.includes('C→B'))&&commonCauseTopic.patterns.some(pattern=>pattern.includes('共现或相关不够格')),'共同原因知识点须明确因果证据要求');
assert.equal(q.length,84,'argument catalog count');
const formal=JSON.parse(fs.readFileSync(path.join(root,'data/formal/formal-questions.json'),'utf8'));
assert.ok(Array.isArray(formal),'形式逻辑题库应是数组');
const allIds=new Set(q.map(item=>item.id));
for(const item of formal){
 assert.ok(item.id.startsWith('formal-')&&!allIds.has(item.id),'形式逻辑 ID 必须独立且唯一');
 allIds.add(item.id);
 for(const key of required)assert.equal(typeof item[key],'string',item.id+': '+key+' 字段不合法');
 for(const key of ['year','exam'])if(item[key]!==undefined)assert.equal(typeof item[key],'string',item.id+': optional provenance metadata invalid');
 if(Object.hasOwn(item,'rule'))assert.equal(typeof item.rule,'string',item.id+': optional rule must be a string');
 assert.ok(Array.isArray(item.options)&&item.options.length>=2&&item.options.length<=5);
 assert.ok(item.options.every(opt=>typeof opt==='string'&&opt.trim()));
 assert.ok('ABCDE'.slice(0,item.options.length).includes(item.answer));
 assert.equal(item.image,'','形式逻辑新题不保留原图');
}
for(const [id,answer] of [
 ['formal-2013-jilin-not-all-people-like-you','B'],
 ['formal-2015-fujian-disaster-unless-disagreement','A']
]){
 const found=formal.find(item=>item.id===id);
 assert.ok(found&&found.answer===answer,'新入库形式逻辑答案不正确：'+id);
 assert.equal(found.options.length,4);
 assert.equal(found.important,true);
}
assert.match(formal.find(item=>item.id==='formal-2015-fujian-disaster-unless-disagreement').trap,/D.*可.*推出/);
const recentlyAdded = [
 ['formal-unknown-recruitment-four-positions','B'],
 ['formal-unknown-investment-five-fields','C'],
 ['formal-unknown-graduates-seven-paths','C'],
 ['formal-unknown-secondment-choose-chen','D'],
 ['formal-2022-sichuan-excellent-team','A'],
 ['formal-2019-jiangsu-project-pair-impossible','D']
];
for(const [id,answer] of recentlyAdded){
 const item=formal.find(q=>q.id===id);
 assert.ok(item&&item.answer===answer,'missing or invalid contradiction problem '+id);
 assert.equal(item.category,'矛盾推理');
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
}
const collectionBatch=[["formal-unknown-party-charter-quantified-converse","C"],["formal-unknown-multilingual-employees","B"],["formal-unknown-phd-statistics-men","B"],["formal-unknown-car-over-600k-scrap","D"],["formal-unknown-textile-dormitory-premise","D"],["formal-2020-beijing-sprint-longrun-premise","D"],["formal-2023-shanghai-film-indian-nonscifi","A"]];
for(const [id,answer] of collectionBatch){
 const item=formal.find(q=>q.id===id);
 assert.ok(item&&item.answer===answer,'missing or incorrect collection reasoning question: '+id);
 assert.equal(item.category,'翻译推理');
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
}
const truthBatch=[["formal-unknown-candy-four-children-two-true","A"],["formal-2019-jiangxi-speech-first-one-true","C"],["formal-unknown-four-classmates-accountant-true","D"],["formal-unknown-academic-committee-single-adopted-opinion","D"],["formal-unknown-singing-ranking-one-true","A"]];
for(const [id,answer] of truthBatch){
 const item=formal.find(q=>q.id===id);
 assert.ok(item&&item.answer===answer,'missing or invalid truth reasoning question '+id);
 assert.equal(item.category,'真假推理');
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
}
const comprehensiveBatch=[["formal-unknown-seven-villages-choose-four","A"],["formal-unknown-five-skiers-four-events","D"],["formal-unknown-four-roads-paired-survey","A"],["formal-unknown-weekly-movies-cover-days","A"],["formal-unknown-professors-provinces-subjects","C"],["formal-unknown-roommates-provinces-universities","D"],["formal-unknown-four-streets-income-rank","A"],["formal-unknown-five-students-age-major-groups","D"]];
for(const [id,answer] of comprehensiveBatch){
 const item=formal.find(q=>q.id===id);
 assert.ok(item&&item.answer===answer,'missing or incorrect comprehensive question: '+id);
 assert.ok(item.category.startsWith('综合推理-'));
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
}
const spiritual=formal.find(x=>x.id==='formal-unknown-spiritual-production-consumption-necessity');
assert.ok(spiritual&&spiritual.answer==='A'&&spiritual.category==='翻译推理','missing necessary-condition translation question');
assert.equal(spiritual.options.length,4);
assert.equal(spiritual.image,'');
const roommates=formal.find(x=>x.id==='formal-unknown-four-roommates-graduation-choices-disjoint-options');
assert.ok(roommates&&roommates.answer==='B'&&roommates.category==='综合推理-非一一对应匹配'&&roommates.primaryTopicId==='formal-comprehensive-non-bijective','missing graduation roommate impossibility question');
assert.equal(roommates.options.length,4);
assert.equal(roommates.image,'');
assert.ok(roommates.reason.includes('无交集'),'roommate case must teach disjoint feasible options');
assert.ok(formal.filter(item=>typeof item.rule==='string'&&item.rule.trim()).length<formal.length/2,'do not write new rules for every formal question');
assert.ok(!Object.hasOwn(formal.find(item=>item.id==='formal-2015-fujian-disaster-unless-disagreement'),'rule'),'duplicate translation method should not be forced on each example');
assert.ok(Object.hasOwn(formal.find(item=>item.id==='formal-unknown-weekly-movies-cover-days'),'rule'),'representative capacity principle retained');
for(const [id,answer] of [
  ['formal-unknown-visiting-scholars-two-categories-contrapositive','B'],
  ['formal-unknown-new-gaokao-chemistry-physics-politics-existential','C']
]){
 const item=formal.find(x=>x.id===id);
 assert.ok(item&&item.category==='翻译推理'&&item.answer===answer,'paired translation exercise missing: '+id);
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
 assert.ok(!Object.hasOwn(item,'rule'),'reuse the existing formal knowledge');
}
const twoClasses=formal.find(x=>x.id==='formal-unknown-visiting-scholars-two-categories-contrapositive');
const courseChoice=formal.find(x=>x.id==='formal-unknown-new-gaokao-chemistry-physics-politics-existential');
assert.ok(twoClasses.reason.includes('非博士学位→非青年骨干教师→高级访问学者'),'retain exclusive categorization and inverse chain');
assert.ok(courseChoice.reason.includes('物理→非政治')&&courseChoice.reason.includes('有些选化学者'),'retain one-way exclusion and existential chain');
const villageAward=formal.find(item=>item.id==='formal-unknown-four-villages-awards-income-tiers-casework');
const trainingCourses=formal.find(item=>item.id==='formal-unknown-four-training-centers-one-false-conflict');
assert.ok(villageAward&&villageAward.answer==='B'&&villageAward.category==='综合推理-排序推理'&&villageAward.primaryTopicId==='formal-comprehensive-order'&&villageAward.options.length===4,'village casework missing');
assert.ok(trainingCourses&&trainingCourses.answer==='B'&&trainingCourses.category==='真假推理'&&trainingCourses.options.length===4,'training only-one-false missing');
const culturalNetwork=formal.find(item=>item.id==='formal-unknown-cultural-centers-acquaintance-graph');
const fixedRanking=formal.find(item=>item.id==='formal-unknown-four-streets-income-rank');
assert.ok(culturalNetwork&&culturalNetwork.category==='综合推理-一一对应与关系网络'&&culturalNetwork.primaryTopicId==='formal-comprehensive-matching','cultural-centers graph question classification');
assert.ok(fixedRanking&&fixedRanking.category==='综合推理-排序推理'&&fixedRanking.primaryTopicId==='formal-comprehensive-order','four-streets fixed-position classification');
assert.ok(villageAward.reason.includes('同处中档')&&villageAward.reason.includes('同处低档'),'retain two cases');
assert.ok(trainingCourses.reason.includes('①与④')&&trainingCourses.reason.includes('③必然为真'),'retain truth slot shortcut');
assert.ok(!Object.hasOwn(villageAward,'rule')&&!Object.hasOwn(trainingCourses,'rule'),'reuse existing topic methods');
assert.equal(formal.length,38,'formal catalog count');
const fujian=formal.find(q=>q.id==='formal-2015-fujian-disaster-unless-disagreement');
assert.match(fujian.trap,/D.*可.*推出/);

{
 const item=q.find(entry=>entry.id==='unknown-phone-battery-life-primary-consideration');
 assert.ok(item,'phone battery priority weakening question missing');
 assert.equal(item.answer,'A');
 assert.equal(item.category,'由果推因-由果推因：基本识别');
 assert.equal(item.type,'削弱');
 assert.equal(item.primaryTopicId,'effect-overview');
 assert.equal(item.options.length,4);
 assert.equal(item.image,'');
 assert.equal(item.analysisFormat,'markdown');
 assert.ok(item.structure.includes('隐含前提')&&item.structure.includes('旧款手机的续航存在短板'));
 assert.ok(item.reason.includes('续航达到8小时')&&item.reason.includes('使用10小时')&&item.reason.includes('使用20小时'));
 assert.ok(item.trap.includes('B项：反向加强')&&item.trap.includes('C项：解释力度较弱')&&item.trap.includes('D项：反向加强'));
 assert.ok(item.rule.includes('首要考虑因素')&&item.rule.includes('足以满足消费者需求'));
 assert.ok(topicById.get('effect-overview').questionIds.includes(item.id),'effect overview topic must reference the phone battery question');
}

require('./validate-explanation-style.cjs');
console.log('题库校验通过：论证'+q.length+'道、形式'+formal.length+'道，历史ID保留，历史原图可用');

{
 const entry=q.find(item=>item.id==="unknown-east-asian-western-self-enhancement-motivation");
 assert.equal(entry.answer,'A');
 assert.equal(entry.analysisFormat,'markdown');
 const renderer=require('../src/practice/practice-card.js').create({safe:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),DataAnalysis:{}});
 const rendered=renderer.renderMarkdown(entry.reason);
 for(const token of ['<table>','<strong>','<h4>','<hr>','<ul>','<ol>','<li>'])assert.ok(rendered.includes(token),'Markdown element missing: '+token);
 assert.ok(rendered.includes('避坑口诀'));
 assert.ok(!renderer.renderMarkdown('<script>alert(1)</script>').includes('<script>'));
}

{const entry=q.find(item=>item.id==='unknown-spring-music-festival-orchestra-ticket-price');assert.equal(entry.answer,'D');assert.equal(entry.primaryTopicId,'match-target');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('偷换受众范围'));}

{const entry=q.find(item=>item.id==='unknown-floor-eye-protection-lamp-myopia-claim');assert.equal(entry.answer,'B');assert.equal(entry.primaryTopicId,'cause-deny-conclusion-premise');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('诉诸无知'));assert.ok(!entry.reason.includes('Powered by'));}

{const entry=formal.find(item=>item.id==='formal-unknown-grain-self-sufficiency-farmland-contrapositive');assert.equal(entry.answer,'C');assert.equal(entry.analysisFormat,'markdown');require('../src/core/data-analysis.js');const renderer=require('../src/practice/practice-card.js').create({safe:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),DataAnalysis:globalThis.DataAnalysis});const html=renderer.renderMarkdown(entry.reason);assert.equal((html.match(/data-da-tex=/g)||[]).length,7);assert.ok(html.includes('<table>')&&html.includes('<ul>')&&html.includes('逆否命题'));}

{const entry=q.find(item=>item.id==='unknown-high-scores-elite-school-best-education-counterexample');assert.equal(entry.answer,'D');assert.equal(entry.primaryTopicId,'cause-antecedent-consequent-patterns');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('绝对化结论'));}

{const entry=q.find(item=>item.id==='unknown-paleolithic-cave-paintings-elderly-population');assert.equal(entry.answer,'A');assert.equal(entry.primaryTopicId,'cause-antecedent-consequent-patterns');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('无因有果'));assert.ok(!entry.reason.includes('Powered by'));}

{const entry=q.find(item=>item.id==='unknown-urban-green-space-microbial-circulation');assert.equal(entry.answer,'D');assert.equal(entry.primaryTopicId,'two-patterns');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('对策类加强题避坑两步法'));assert.ok(!entry.reason.includes('Powered by'));}

{const entry=q.find(item=>item.id==='unknown-cloned-sheep-aging-molecular-markers');assert.equal(entry.answer,'D');assert.equal(entry.primaryTopicId,'two-patterns');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('反向加强')&&entry.reason.includes('变相拆桥'));}

{const entry=formal.find(item=>item.id==='formal-unknown-cultural-centers-acquaintance-graph');assert.equal(entry.answer,'B');assert.equal(entry.primaryTopicId,'formal-comprehensive-matching');require('../src/core/data-analysis.js');const renderer=require('../src/practice/practice-card.js').create({safe:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),DataAnalysis:globalThis.DataAnalysis});const html=renderer.renderMarkdown(entry.reason);for(const token of ['<table','<pre','<code','data-da-tex=','A(丁,1)','<ol>'])assert.ok(html.includes(token),token);}

{const entry=formal.find(item=>item.id==='formal-unknown-seven-poetry-recitation-slot-pairs');assert.equal(entry.answer,'A');assert.equal(entry.primaryTopicId,'formal-comprehensive-order');assert.equal(entry.analysisFormat,'markdown');require('../src/core/data-analysis.js');const renderer=require('../src/practice/practice-card.js').create({safe:s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'),DataAnalysis:globalThis.DataAnalysis});const html=renderer.renderMarkdown(entry.reason);for(const token of ['<table','<code','<del>','data-da-tex=','槽位配对'])assert.ok(html.includes(token),token);}

{const entry=q.find(item=>item.id==='unknown-new-car-average-price-sales-causal-reversal');assert.equal(entry.answer,'D');assert.equal(entry.primaryTopicId,'causal-reversal');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('结构性均价变化'));}

{const entry=q.find(item=>item.id==='unknown-yuan-drama-performance-dissemination');assert.equal(entry.answer,'A');assert.equal(entry.category,'由果推因-由果推因：基本识别');assert.equal(entry.primaryTopicId,'effect-overview');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.rule.includes('否定型对比归因')&&entry.rule.includes('第二顺位'));assert.ok(topicById.get('effect-overview').questionIds.includes(entry.id));assert.ok(!topicById.get('introduce-other-factors-compare').questionIds.includes('unknown-phone-battery-life-primary-consideration'));}

{const entry=formal.find(item=>item.id==='formal-unknown-six-contestants-rank-gap-three');assert.equal(entry.answer,'B');assert.equal(entry.category,'综合推理-排序推理');assert.equal(entry.primaryTopicId,'formal-comprehensive-order');assert.equal(entry.analysisFormat,'markdown');assert.ok(entry.reason.includes('情况一')&&entry.reason.includes('情况二')&&entry.reason.includes('**己** | **乙**'));}

for(const [id,answer] of [["unknown-high-altitude-songbird-down-feather-classification","A"],["unknown-smart-streetlights-citywide-energy-saving","C"]]){const entry=q.find(item=>item.id===id);assert.equal(entry.answer,answer);assert.equal(entry.category,'由因推果-建立／去除联系');assert.equal(entry.primaryTopicId,'build-remove-link');assert.equal(entry.analysisFormat,'markdown');assert.ok(topicById.get('build-remove-link').questionIds.includes(id));}
assert.deepEqual(q.slice(-2).map(item=>item.id),["unknown-high-altitude-songbird-down-feather-classification","unknown-smart-streetlights-citywide-energy-saving"]);
