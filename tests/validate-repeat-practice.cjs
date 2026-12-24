const assert=require('node:assert/strict');
const study=require('../src/practice/practice-session.js');
const createPracticeViewModel=require('../src/practice/practice-view-model.js').create;
const legacy={attempts:9,selected:'E',submitted:true,revealed:true,
 wrong:true,review:true,note:'保留原复盘',analysisOverride:'保留个人解析'};
assert.deepEqual(study.totals(legacy),{attempts:0,correct:0,rate:null},
 'Do not migrate legacy attempts or infer accuracy from the last selected answer');
const saved={...legacy};
assert.equal(study.view('q1').submitted,false);
assert.equal(study.view('q1').selected,'');
assert.equal(study.view('q1').expanded,false);
assert.equal(study.submissions(legacy),0);
study.select('q1','A');
assert.equal(study.view('q1').selected,'A');
const first=study.submit('q1','E',saved);
assert.deepEqual(first,{accepted:true,counted:true,correct:false});
assert.ok(Number.isFinite(Date.parse(saved.lastSubmittedAt)),
 'Every accepted submit records a UTC timestamp');
const firstSubmittedAt=saved.lastSubmittedAt;
assert.deepEqual(study.totals(saved),{attempts:1,correct:0,rate:0});
assert.deepEqual(saved.history,[false],'A counted wrong answer is appended to the ordered history');
assert.equal(saved.historyTimestamps[0],saved.lastSubmittedAt);
assert.equal(saved.historyIds.length,1);
assert.equal(saved.practiceSubmissions,1,'Every accepted submission increments the total practice count');
assert.equal(study.view('q1').expanded,true,'Feedback stays during current visit');
assert.equal(study.view('q1').submitted,true);
assert.equal(study.submit('q1','E',saved).accepted,false,'Double submit is ignored');
assert.equal(saved.lastSubmittedAt,firstSubmittedAt,'Rejected duplicate submits do not move the bookmark');
assert.equal(saved.practiceSubmissions,1,'Rejected duplicate submits do not increment practice count');
assert.equal(study.totals(saved).attempts,1);
study.toggleAnalysis('q1');
assert.equal(study.view('q1').expanded,false);
study.toggleAnalysis('q1');
assert.equal(study.view('q1').expanded,true);
study.view('q2');
assert.equal(study.view('q2').submitted,false);
assert.equal(study.view('q1').submitted,false,'Revisiting the question resets choices and feedback');
assert.equal(study.view('q1').selected,'');
assert.deepEqual(study.totals(saved),{attempts:1,correct:0,rate:0},
 'Leaving a page does not reset cumulative performance');
study.select('q1','E');
assert.equal(study.submit('q1','E',saved).correct,true);
assert.ok(Date.parse(saved.lastSubmittedAt)>=Date.parse(firstSubmittedAt),
 'A later accepted submit advances the question timestamp');
assert.deepEqual(study.totals(saved),{attempts:2,correct:1,rate:50});
assert.deepEqual(saved.history,[false,true],'A later correct answer appends after the first result');
assert.equal(saved.practiceSubmissions,2);
study.restart('q1');
assert.equal(study.view('q1').selected,'');
assert.equal(study.view('q1').expanded,false);
assert.equal(study.view('q1').submitted,false);
assert.equal(study.totals(saved).attempts,2,'Retry does not erase recorded practice');
study.toggleAnalysis('q1');
assert.equal(study.view('q1').revealed,true);
study.toggleAnalysis('q1');
study.select('q1','E');
const beforeSpoiledSubmit=saved.lastSubmittedAt;
const spoiled=study.submit('q1','E',saved);
assert.deepEqual(spoiled,{accepted:true,counted:false,correct:true},
 'Previewing the explanation first cannot inflate independent-practice accuracy');
assert.ok(Date.parse(saved.lastSubmittedAt)>=Date.parse(beforeSpoiledSubmit),
 'An accepted submit after preview still updates the resume timestamp');
assert.deepEqual(study.totals(saved),{attempts:2,correct:1,rate:50});
assert.equal(saved.practiceSubmissions,3,'A submission after viewing the explanation still counts as practice');
assert.deepEqual(saved.history,[false,true],'A submission after viewing the explanation is excluded from accuracy history');
study.leave();
assert.equal(study.view('q1').expanded,false,'New session or page refresh starts concealed');
assert.equal(study.view('q1').submitted,false);
const clean=study.cleanLegacy(saved);
assert.deepEqual(clean.history,[false,true],'Cloud and backup cleaning preserves ordered answer history');
assert.equal(clean.historyTimestamps.length,2);
assert.equal(clean.historyIds.length,2);
for(const key of ['attempts','selected','submitted','revealed'])
 assert.equal(Object.hasOwn(clean,key),false,'Legacy answers/counters are not exported: '+key);
assert.equal(clean.note,'保留原复盘');
assert.equal(clean.analysisOverride,'保留个人解析');
assert.equal(clean.review,true);
assert.equal(clean.wrong,true);
assert.equal(clean.lastSubmittedAt,saved.lastSubmittedAt,'Cloud/backup cleaning preserves the last-submit timestamp');
assert.equal(clean.practiceSubmissions,3,'Cleaning preserves the cumulative practice count');
assert.equal(study.cleanLegacy({practiceAttempts:4,practiceCorrect:2,lastSubmittedAt:'2026-11-30T10:00:00.000Z'}).practiceSubmissions,4,
 'Legacy records conservatively backfill at least their known accuracy attempts');
assert.equal(study.submissions({lastSubmittedAt:'2026-11-30T10:00:00.000Z'}),1,
 'A legacy accepted-submit timestamp gives a minimum historical practice count of one');
assert.equal(Object.hasOwn(study.cleanLegacy({...saved,lastSubmittedAt:'not-a-date'}),'lastSubmittedAt'),false,
 'Invalid submit timestamps are discarded');
assert.deepEqual(study.totals(clean),{attempts:2,correct:1,rate:50});
const legacyMeta=study.getQuestionStatusMeta({important:true},{practiceAttempts:10,practiceCorrect:7,practiceSubmissions:12,review:true});
assert.equal(legacyMeta.displayMode,'none','Legacy aggregate-only data does not invent an answer order');
assert.equal(legacyMeta.hasMetaRow,true,'Legacy aggregate data still appears in the list metadata row');
assert.equal(legacyMeta.summaryText,'7/10 · 70%');
assert.ok(legacyMeta.tooltipText.includes('逐次轨迹仅从本次升级后开始记录'));
const barMeta=study.getQuestionStatusMeta({important:false},{practiceAttempts:6,practiceCorrect:4,practiceSubmissions:6,history:[true,false,true,true,false,true]});
assert.equal(barMeta.displayMode,'bar','Six tracked attempts switch to the accuracy bar');
assert.equal(barMeta.mixed,true);
assert.equal(barMeta.summaryText,'4/6 · 67%');
assert.deepEqual(barMeta.barSegments,[{correct:true,count:1},{correct:false,count:1},{correct:true,count:2},{correct:false,count:1},{correct:true,count:1}], 'Adjacent equal outcomes merge without reordering attempts');
const chronological={practiceAttempts:10,practiceCorrect:7,history:[true,false,true,true,true,false]};
const recorded=study.getQuestionStatusMeta({},chronological);
assert.deepEqual(recorded.barSegments,[{correct:true,count:1},{correct:false,count:1},{correct:true,count:3},{correct:false,count:1}], 'Unknown historical aggregates must not be used to invent chronology');
assert.equal(recorded.summaryText,'7/10 · 70%');
study.restart('chronological');study.select('chronological','A');study.submit('chronological','A',chronological);
assert.deepEqual(study.getQuestionStatusMeta({},chronological).barSegments,[...recorded.barSegments,{correct:true,count:1}], 'Latest correct answer appends on the right after a wrong answer');
assert.deepEqual(study.getQuestionStatusMeta({},{history:Array(8).fill(false)}).barSegments,[{correct:false,count:8}]);
assert.equal(study.getQuestionStatusMeta({},{history:[true,false,true,false,true]}).displayMode,'dots');
const weird=study.totals({practiceAttempts:5,practiceCorrect:99});
assert.deepEqual(weird,{attempts:5,correct:5,rate:100},'Corrupt totals cannot exceed attempts');
const html=require('./app-source.cjs').readAppSource();
assert.ok(html.includes('ExamPractice.onRender')===false);
assert.ok(html.includes('ExamPractice.view(q.id)'));
assert.ok(html.includes('ExamPractice.leave()'));
assert.ok(html.includes('ExamPractice.submit(q.id,q.answer,r)'));
assert.ok(html.includes('practice-accuracy'));
assert.ok(!html.includes("r.attempts++"),'Old attempts counter must not be updated');
assert.ok(!html.includes("r.submitted?(r.selected"),'Last answer must not be rendered as spoiler');
assert.ok(html.includes('practiceAttempts:totals.attempts'));
assert.ok(html.includes('ExamPractice.getQuestionStatusMeta(q,r)'));
assert.ok(html.includes('data-history-count='));
console.log('Repeat-practice session, ordered history, legacy aggregate compatibility, correct rate and preserved notes: OK');

// Non-contiguous source categories, stable numbers under filtering, appended items.
const bank=[{id:'a1',category:'A'},{id:'b1',category:'B'},{id:'a2',category:'A'},{id:'b2',category:'B'},{id:'a3',category:'A'}];
assert.deepEqual(study.catalogOrder(bank).map(q=>q.id),['a1','a2','a3','b1','b2']);
assert.equal(study.categoryNumber(bank,bank[2]),2);
assert.equal(study.categoryNumber(bank,bank[3]),2);
assert.equal(study.categoryTotal(bank,bank[0]),3);
const ordered=study.catalogOrder(bank);
assert.deepEqual(study.sequence(ordered,'a2').map(q=>q.id),['a1','a2','a3','b1','b2'],
 'Practice continues from the end of category A into category B');
assert.deepEqual(study.sequence(ordered.filter(q=>q.id!=='b2'),'a3').map(q=>q.id),['a1','a2','a3','b1'],
 'Search/review filters define the visible continuous sequence');
assert.deepEqual(study.sequence(ordered.filter(q=>q.category==='B'),'b1').map(q=>q.id),['b1','b2'],
 'An explicitly selected category filter remains respected');
assert.equal(study.categoryNumber(bank,bank[4]),3);
assert.deepEqual(study.catalogPosition(ordered,'a2'),{number:2,total:5});
assert.deepEqual(study.catalogPosition(ordered,'b1'),{number:4,total:5},
 'Resume numbering uses the whole module catalog, not the category-local question number');
assert.equal(study.catalogPosition(ordered,'missing'),null,'Unknown saved question IDs have no resume position');
const submittedProgress={
 a1:{lastSubmittedAt:'2026-11-30T10:00:00.000Z'},
 b1:{lastSubmittedAt:'2026-11-30T10:00:03.000Z'},
 a2:{lastSubmittedAt:'not-a-date'}
};
assert.deepEqual(study.latestSubmittedQuestion(bank,submittedProgress),
 {id:'b1',submittedAt:'2026-11-30T10:00:03.000Z'},
 'The latest submitted question is selected by timestamp, independent of catalog position');
assert.equal(study.latestSubmittedQuestion([{id:'formal-q1'}],submittedProgress),null,
 'A different module only considers its own question list');
const next={id:'a4',category:'A'};
assert.equal(study.categoryNumber([...bank,next],next),4);
assert.equal(study.categoryNumber([...bank,next],bank[3]),2);
assert.ok(html.includes('const questions=practiceSequence()'));
assert.ok(html.includes('navigatePracticeQuestion(sequence[ix+1].id)'));
assert.ok(html.includes('id="practiceResume"'));
assert.ok(html.includes('ExamPractice.latestSubmittedQuestion(ctx.QUESTIONS,ctx.state)'));
assert.ok(html.includes('ExamPractice.catalogPosition(orderedQuestions(),bookmark?.id,practiceCategoryOrder())'));
assert.ok(html.includes('上次提交第')&&html.includes('data-resume-question'));
assert.ok(!html.includes('上次刷到第 '));
assert.ok(html.includes("event.target.closest('[data-resume-question]')"));
assert.ok(html.includes("card.classList.add('resume-target-pulse')"));
assert.ok(html.includes('rememberDevicePage();'));
console.log('Category-local numbering, continuous cross-category navigation, filtering and append: OK');

function viewModelFor(module,questions,progress={},state={},filters={}){
 const mergedState={...state};
 for(const [id,value] of Object.entries(progress))mergedState[id]={...(mergedState[id]||{}),...value};
 const ctx={currentModule:module,DATA_KNOWLEDGE:null,QUESTIONS:questions,category:'全部',
  wrongOnly:false,reviewOnly:false,importantOnly:!!filters.importantOnly,active:null,groupPracticeIds:null,state:mergedState};
 return createPracticeViewModel({ctx,ExamPractice:study,DataAnalysis:{categoryOrder:()=>null},record:id=>mergedState[id]||{}});
}
const priorityArgument=[
 {id:'arg-a1',category:'A'},{id:'arg-b1',category:'B'},
 {id:'arg-a2',category:'A',important:true},{id:'arg-a3',category:'A'},
 {id:'arg-b2',category:'B'}
];
const untouchedState={};
const untouchedCtx={currentModule:'argument',DATA_KNOWLEDGE:null,QUESTIONS:priorityArgument,category:'全部',
 wrongOnly:false,reviewOnly:false,importantOnly:false,active:null,groupPracticeIds:null,state:untouchedState};
const untouchedModel=createPracticeViewModel({ctx:untouchedCtx,ExamPractice:study,DataAnalysis:{categoryOrder:()=>null}});
untouchedModel.orderedQuestions();
untouchedModel.filtered();
untouchedModel.statistics();
assert.deepEqual(untouchedState,{},'Building, filtering and summarizing the visible catalog must not create empty progress records for every question');
const argumentProgress={ 'arg-a1':{personalImportant:true},'arg-b2':{personalImportant:true} };
const argumentState={
 [study.layoutKey('argument','A')]:{personalLayout:{order:['arg-a3','arg-a2','arg-a1'],groups:[]}}
};
const argumentModel=viewModelFor('argument',priorityArgument,argumentProgress,argumentState);
assert.deepEqual(argumentModel.orderedQuestions().map(q=>q.id),['arg-a2','arg-a1','arg-a3','arg-b2','arg-b1'],
 'Curated and personal important flags move to the front inside each category while retaining order within each priority tier');
const priorityFormal=[
 {id:'formal-f1',category:'翻译推理'},{id:'formal-f2',category:'矛盾推理'},
 {id:'formal-f3',category:'翻译推理',important:true},{id:'formal-f4',category:'矛盾推理'}
];
const formalModel=viewModelFor('formal',priorityFormal,{'formal-f4':{personalImportant:true}});
assert.deepEqual(formalModel.orderedQuestions().map(q=>q.id),['formal-f3','formal-f1','formal-f4','formal-f2'],
 'Formal questions prioritize important questions independently inside each category');
const priorityData=[
 {id:'data-d1',knowledgeNodeId:'node-a'},{id:'data-d2',knowledgeNodeId:'node-b'},
 {id:'data-d3',knowledgeNodeId:'node-a',important:true},{id:'data-d4',knowledgeNodeId:'node-b'}
];
const dataModel=viewModelFor('data',priorityData,{'data-d4':{personalImportant:true}});
assert.deepEqual(dataModel.orderedQuestions().map(q=>q.id),['data-d3','data-d1','data-d4','data-d2'],
 'Data questions prioritize inside their stable knowledge-node groups');
const priorityVerbal=[
 {id:'verbal-v1',category:'逻辑填空',subcategory:'语境照应与避重'},
 {id:'verbal-v2',category:'逻辑填空',subcategory:'搭配对象与语法'},
 {id:'verbal-v3',category:'逻辑填空',subcategory:'语境照应与避重',important:true},
 {id:'verbal-v4',category:'逻辑填空',subcategory:'搭配对象与语法'},
 {id:'verbal-v6',category:'逻辑填空'},
 {id:'verbal-v5',category:'中心理解'}
];
const verbalProgress={'verbal-v4':{personalImportant:true}};
const verbalModel=viewModelFor('verbal',priorityVerbal,verbalProgress);
const orderedVerbal=verbalModel.orderedQuestions();
assert.deepEqual(orderedVerbal.map(q=>q.id),['verbal-v3','verbal-v1','verbal-v4','verbal-v2','verbal-v6','verbal-v5'],
 'Verbal questions prioritize independently inside each subcategory, including the unclassified group');
assert.deepEqual(orderedVerbal.filter(q=>q.category==='逻辑填空').map(q=>study.categoryNumber(orderedVerbal,q)),
 [1,2,1,2,1],'Each verbal subcategory restarts its dynamic number at 01');
assert.equal(study.categoryTotal(orderedVerbal,priorityVerbal[2]),2);
assert.equal(study.categoryLabel(orderedVerbal,priorityVerbal[2]),'逻辑填空 · 语境照应与避重');
assert.equal(study.categoryLabel(orderedVerbal,priorityVerbal[4]),'逻辑填空 · 未分类');
const verbalImportantOnly=viewModelFor('verbal',priorityVerbal,verbalProgress,{}, {importantOnly:true});
assert.deepEqual(verbalImportantOnly.filtered().map(q=>q.id),['verbal-v3','verbal-v4'],
 'The important-only filter uses both curated and personal flags without changing full-catalog numbering');
assert.equal(study.categoryNumber(orderedVerbal,priorityVerbal[2]),1,
 'Filtering does not renumber the full catalog');

const personal=study.normalizeLayout(['a','b','c','d','e'],{order:['d','b','a'],groups:[{ids:['d','a'],name:'相似'}]});
assert.deepEqual(personal.order,['d','a','b','c','e']);
assert.deepEqual(study.moveLayout(personal,'a','e').order,['b','c','e','d','a']);
assert.deepEqual(study.setLayoutGroup(personal,['b','e'],'新组').order,['d','a','b','e','c']);
assert.deepEqual(study.normalizeLayout(['a','b','c'],{order:['gone','b','b'],groups:[{ids:['gone','b']}]}),{order:['b','a','c'],groups:[]});
