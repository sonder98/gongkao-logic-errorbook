const assert=require('node:assert/strict');
const study=require('../src/practice/practice-session.js');
const legacy={attempts:9,selected:'E',submitted:true,revealed:true,
 wrong:true,review:true,note:'保留原复盘',analysisOverride:'保留个人解析'};
assert.deepEqual(study.totals(legacy),{attempts:0,correct:0,rate:null},
 'Do not migrate legacy attempts or infer accuracy from the last selected answer');
const saved={...legacy};
assert.equal(study.view('q1').submitted,false);
assert.equal(study.view('q1').selected,'');
assert.equal(study.view('q1').expanded,false);
study.select('q1','A');
assert.equal(study.view('q1').selected,'A');
const first=study.submit('q1','E',saved);
assert.deepEqual(first,{accepted:true,counted:true,correct:false});
assert.ok(Number.isFinite(Date.parse(saved.lastSubmittedAt)),
 'Every accepted submit records a UTC timestamp');
const firstSubmittedAt=saved.lastSubmittedAt;
assert.deepEqual(study.totals(saved),{attempts:1,correct:0,rate:0});
assert.equal(study.view('q1').expanded,true,'Feedback stays during current visit');
assert.equal(study.view('q1').submitted,true);
assert.equal(study.submit('q1','E',saved).accepted,false,'Double submit is ignored');
assert.equal(saved.lastSubmittedAt,firstSubmittedAt,'Rejected duplicate submits do not move the bookmark');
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
study.leave();
assert.equal(study.view('q1').expanded,false,'New session or page refresh starts concealed');
assert.equal(study.view('q1').submitted,false);
const clean=study.cleanLegacy(saved);
for(const key of ['attempts','selected','submitted','revealed'])
 assert.equal(Object.hasOwn(clean,key),false,'Legacy answers/counters are not exported: '+key);
assert.equal(clean.note,'保留原复盘');
assert.equal(clean.analysisOverride,'保留个人解析');
assert.equal(clean.review,true);
assert.equal(clean.wrong,true);
assert.equal(clean.lastSubmittedAt,saved.lastSubmittedAt,'Cloud/backup cleaning preserves the last-submit timestamp');
assert.equal(Object.hasOwn(study.cleanLegacy({...saved,lastSubmittedAt:'not-a-date'}),'lastSubmittedAt'),false,
 'Invalid submit timestamps are discarded');
assert.deepEqual(study.totals(clean),{attempts:2,correct:1,rate:50});
const weird=study.totals({practiceAttempts:5,practiceCorrect:99});
assert.deepEqual(weird,{attempts:5,correct:5,rate:100},'Corrupt totals cannot exceed attempts');
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
assert.ok(html.includes('ExamPractice.onRender')===false);
assert.ok(html.includes('ExamPractice.view(q.id)'));
assert.ok(html.includes('ExamPractice.leave()'));
assert.ok(html.includes('ExamPractice.submit(q.id,q.answer,r)'));
assert.ok(html.includes('practice-accuracy'));
assert.ok(!html.includes("r.attempts++"),'Old attempts counter must not be updated');
assert.ok(!html.includes("r.submitted?(r.selected"),'Last answer must not be rendered as spoiler');
assert.ok(html.includes('practiceAttempts:totals.attempts'));
console.log('Repeat-practice session, no legacy migration, correct rate and preserved notes: OK');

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
assert.ok(html.includes('ExamPractice.latestSubmittedQuestion(QUESTIONS,state)'));
assert.ok(html.includes('ExamPractice.catalogPosition(QUESTIONS,bookmark?.id,practiceCategoryOrder())'));
assert.ok(html.includes('上次提交第')&&html.includes('data-resume-question'));
assert.ok(!html.includes('上次刷到第 '));
assert.ok(html.includes("event.target.closest('[data-resume-question]')"));
assert.ok(html.includes("card.classList.add('resume-target-pulse')"));
assert.ok(html.includes('rememberDevicePage();'));
console.log('Category-local numbering, continuous cross-category navigation, filtering and append: OK');
