const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ExamCloudSync=require('../src/sync/cloud-sync.js');
const {merge,rebaseGuest,resolveProtectedAnalysis,protectRecord,eq}=ExamCloudSync;
const ExamPractice=require('../src/practice/practice-session.js');
const ExamProgressRepository=require('../src/core/progress-repository.js');
const importanceBase={personalImportant:false};
assert.equal(merge(importanceBase,{personalImportant:true},importanceBase).personalImportant,true,
 'A personal important mark is merged from the editing device');
assert.equal(merge({personalImportant:true},{personalImportant:false},{personalImportant:true}).personalImportant,false,
 'Removing a personal important mark syncs as a deliberate false value');
assert.equal(rebaseGuest(importanceBase,{personalImportant:true},importanceBase).personalImportant,true,
 'Guest-to-account recovery preserves personal important marks');
const progressMemory=new Map();
const progressRepository=ExamProgressRepository.create({
 ctx:{user:null,state:{},pending:new Set(),cloudMeta:{},noteDrafts:{},localSaveProblem:false},
 storage:{getItem:key=>progressMemory.has(key)?progressMemory.get(key):null,setItem:(key,value)=>progressMemory.set(key,String(value)),removeItem:key=>progressMemory.delete(key)},
 KEY:'personal-important-test',ExamPractice,ExamCloudSync,setStatus(){},renderCloudEntry(){}
});
const personalRecord=progressRepository.record('personal-important-question');
assert.equal(personalRecord.personalImportant,false,'New progress records start without a personal important mark');
personalRecord.personalImportant=true;
assert.equal(progressRepository.hasMeaningfulProgress(personalRecord),true,'A personal important mark alone is meaningful progress');
assert.equal(progressRepository.cloudRecord(personalRecord).personalImportant,true,'Cloud serialization keeps the personal important mark');
assert.equal(progressRepository.normalizeImportedRecord({personalImportant:true},{}).personalImportant,true,'Backup import restores the personal important mark');
assert.equal(progressRepository.normalizeImportedRecord({personalImportant:false},{}).personalImportant,false,'Backup import restores an explicitly removed mark');
const base={practiceAttempts:3,practiceCorrect:2,practiceSubmissions:3,review:false,note:'base'};
assert.equal(eq(
 {practiceAttempts:3,details:{note:'base',flags:{wrong:false,review:true}}},
 {details:{flags:{review:true,wrong:false},note:'base'},practiceAttempts:3}
),true,'JSONB object-key reordering must not create a false difference');
assert.equal(eq({values:[1,2]},{values:[2,1]}),false,
 'Array order remains significant when comparing JSON records');
assert.equal(eq({value:1},{value:'1'}),false,
 'JSON primitive types remain significant');
const local={...base,practiceAttempts:5,practiceCorrect:3,practiceSubmissions:5};
const cloud={...base,practiceAttempts:4,practiceCorrect:3,practiceSubmissions:4,review:true};
assert.deepEqual(merge(base,local,cloud),{
 practiceAttempts:6,practiceCorrect:4,practiceSubmissions:6,review:true,note:'base'
},'Concurrent answers should retain both sides, unrelated review change survives');
assert.equal(merge(base,{...local,note:'mine'},{...cloud,note:'theirs'}),null,
 'Different note edits must not silently overwrite either side');
assert.equal(merge(null,local,cloud),null,'Unknown base is a manual conflict');
assert.equal(merge(base,{...local,practiceAttempts:0},cloud),null,'Reset counters require resolution');
const heatResetBase={practiceAttempts:3,practiceCorrect:2,practiceSubmissions:6};
assert.equal(merge(heatResetBase,{...heatResetBase,practiceSubmissions:2},heatResetBase),null,
 'A practice heat reset requires conflict resolution');
assert.equal(merge(base,{...base,note:'updated'},base).note,'updated');
assert.equal(merge({}, {practiceAttempts:1,practiceCorrect:1}, {practiceAttempts:2,practiceCorrect:1}).practiceAttempts,3);
assert.deepEqual(rebaseGuest(
 {practiceAttempts:5,practiceCorrect:3,practiceSubmissions:5,note:'old'},
 {practiceAttempts:7,practiceCorrect:4,practiceSubmissions:7,note:'old'},
 {practiceAttempts:12,practiceCorrect:7,practiceSubmissions:12,note:'new'}
),{practiceAttempts:14,practiceCorrect:8,practiceSubmissions:14,note:'new'},
 'Guest answers must add only the new attempts, without replacing a newer cloud note');
assert.equal(rebaseGuest(
 {practiceAttempts:1,note:'old'},
 {practiceAttempts:2,note:'guest changed'},
 {practiceAttempts:5,note:'cloud changed'}
),null,'Concurrent guest and cloud note edits require recovery');
assert.equal(rebaseGuest(
 {practiceAttempts:1,practiceCorrect:1},
 {practiceAttempts:0,practiceCorrect:0},
 {practiceAttempts:3,practiceCorrect:2}
),null,'Guest resets must not be silently applied');
const submitBase={practiceAttempts:1,practiceCorrect:1,practiceSubmissions:2,lastSubmittedAt:'2026-11-30T10:00:00.000Z'};
const submitLocal={...submitBase,practiceAttempts:2,practiceCorrect:1,practiceSubmissions:3,lastSubmittedAt:'2026-11-30T10:00:02.000Z'};
const submitCloud={...submitBase,practiceAttempts:2,practiceCorrect:2,practiceSubmissions:3,lastSubmittedAt:'2026-11-30T10:00:03.000Z'};
const mergedSubmits=merge(submitBase,submitLocal,submitCloud);
assert.equal(mergedSubmits.practiceAttempts,3,'Concurrent device submits still accumulate');
assert.equal(mergedSubmits.practiceCorrect,2);
assert.equal(mergedSubmits.practiceSubmissions,4,
 'Concurrent accepted submissions on two devices accumulate separately from accuracy attempts');
assert.equal(mergedSubmits.lastSubmittedAt,'2026-11-30T10:00:03.000Z',
 'Concurrent submissions to the same question keep the later timestamp without a false conflict');
const rebasedSubmit=rebaseGuest(
 submitBase,{...submitLocal,lastSubmittedAt:'2026-11-30T10:00:04.000Z'},submitCloud);
assert.equal(rebasedSubmit.practiceSubmissions,4,
 'Guest recovery adds accepted submissions without changing the accuracy denominator');
assert.equal(rebasedSubmit.lastSubmittedAt,'2026-11-30T10:00:04.000Z',
 'Guest-to-account recovery keeps the latest submitted timestamp');
const historyBase={practiceAttempts:1,practiceCorrect:1,practiceSubmissions:1,
 history:[true],historyTimestamps:['2026-12-03T10:00:00.000Z'],historyIds:['base-event']};
const historyLocal={...historyBase,practiceAttempts:2,practiceCorrect:1,practiceSubmissions:2,
 history:[true,false],historyTimestamps:[...historyBase.historyTimestamps,'2026-12-03T10:00:02.000Z'],
 historyIds:[...historyBase.historyIds,'local-event']};
const historyRemote={...historyBase,practiceAttempts:2,practiceCorrect:2,practiceSubmissions:2,
 history:[true,true],historyTimestamps:[...historyBase.historyTimestamps,'2026-12-03T10:00:03.000Z'],
 historyIds:[...historyBase.historyIds,'remote-event']};
const mergedHistory=merge(historyBase,historyLocal,historyRemote);
assert.deepEqual(mergedHistory.history,[true,false,true],'Concurrent device histories merge in timestamp order');
assert.deepEqual(mergedHistory.historyIds,['base-event','local-event','remote-event']);
assert.equal(mergedHistory.practiceAttempts,3);
assert.equal(mergedHistory.practiceCorrect,2);
assert.equal(mergedHistory.practiceSubmissions,3);
const conflictBase={practiceAttempts:1,practiceCorrect:1,practiceSubmissions:1,
 history:[true],historyTimestamps:['2026-12-03T10:00:00.000Z'],historyIds:['base-event']};
const conflictLocal={...conflictBase,practiceAttempts:2,practiceCorrect:1,practiceSubmissions:2,
 history:[true,false],historyTimestamps:[...conflictBase.historyTimestamps,'2026-12-03T10:00:02.000Z'],
 historyIds:[...conflictBase.historyIds,'same-event']};
const conflictRemote={...conflictBase,practiceAttempts:2,practiceCorrect:2,practiceSubmissions:2,
 history:[true,true],historyTimestamps:[...conflictBase.historyTimestamps,'2026-12-03T10:00:03.000Z'],
 historyIds:[...conflictBase.historyIds,'same-event']};
assert.equal(merge(conflictBase,conflictLocal,conflictRemote),null,
 'Conflicting content for the same history event ID must not be silently merged');
const guestHistory=rebaseGuest(historyBase,historyLocal,historyRemote);
assert.deepEqual(guestHistory.history,[true,false,true],'Guest recovery also merges chronological history');
assert.deepEqual(guestHistory.historyIds,['base-event','local-event','remote-event']);

const lockedBase={analysisOverride:'first note',analysisOverrideLocked:true,analysisOverrideRevision:1,note:'',practiceAttempts:1,practiceCorrect:1};
const lockedEmpty={...lockedBase};delete lockedEmpty.analysisOverride;delete lockedEmpty.analysisOverrideLocked;delete lockedEmpty.analysisOverrideRevision;
assert.equal(resolveProtectedAnalysis(lockedBase,lockedEmpty).source,'local',
 'A protected explanation must survive an empty or stale cloud record');
assert.equal(resolveProtectedAnalysis(lockedEmpty,lockedBase).source,'remote',
 'A protected explanation from another device must be accepted when no local copy exists');
const lockedNewer={...lockedBase,analysisOverride:'second note',analysisOverrideRevision:2};
assert.equal(resolveProtectedAnalysis(lockedBase,lockedNewer).source,'remote',
 'A newer explicit note-replacement revision may update the protected explanation');
assert.equal(resolveProtectedAnalysis(lockedNewer,lockedBase).source,'local',
 'A newer local note-replacement revision must survive an older cloud copy');
assert.equal(resolveProtectedAnalysis(lockedEmpty,lockedEmpty,lockedBase).source,'baseline',
 'The last confirmed protected explanation must survive if both current copies are stale or empty');
assert.equal(merge(lockedBase,lockedEmpty,lockedEmpty).analysisOverride,'first note',
 'Three-way sync must restore the protected baseline even if both copies lost it');
assert.equal(rebaseGuest(lockedBase,lockedEmpty,lockedEmpty).analysisOverride,'first note',
 'Guest recovery must restore a protected baseline even if both copies lost it');
assert.equal(resolveProtectedAnalysis(lockedBase,{...lockedBase,analysisOverride:'unversioned edit'}),null,
 'Same-revision explanation changes must never be silently accepted');
assert.equal(merge(lockedBase,lockedBase,lockedEmpty).analysisOverride,'first note',
 'Three-way sync must not erase a protected explanation');
assert.equal(merge(lockedBase,lockedNewer,lockedBase).analysisOverride,'second note',
 'Three-way sync may propagate a newer note replacement');
assert.equal(rebaseGuest(lockedBase,lockedBase,lockedEmpty).analysisOverride,'first note',
 'Guest recovery must not erase a protected explanation');
assert.equal(rebaseGuest(lockedBase,lockedNewer,lockedBase).analysisOverride,'second note',
 'A newer guest note replacement must propagate during account recovery');
assert.equal(protectRecord({analysisOverride:'legacy note'}).analysisOverrideRevision,1,
 'Legacy personal overrides must be locked and assigned revision 1');
assert.equal(protectRecord({analysisOverride:'legacy note'}).analysisOverrideLocked,true);
const html=require('./app-source.cjs').readAppSource();
assert.match(html,/cloud-sync\.js/);
assert.match(html,/autoRefreshToken:true/);
assert.match(html,/persistSession:true/);
assert.match(html,/function queueCloud/);
assert.match(html,/仍有待同步记录，请检查同步状态或稍后重试/,'unresolved pending records must be surfaced instead of silently retry-looping');
assert.match(html,/autoMerged&&retryDepth<1/,'an automatically merged conflict gets only one bounded retry');
assert.match(html,/function pushCloud\(retryDepth=0\)/,'cloud retry depth is explicitly bounded');
assert.match(html,/if\(expected!==null&&ctx\.cloudMeta\[id\]\?\.baseData/,'stale pending rows with a confirmed baseline are checked before writing');
assert.match(html,/Number\(serverRow\.version\)===Number\(expected\)/,'stale pending markers clear only when server version matches');
assert.match(html,/pending\.delete\(id\);\s* persistUserState\(\);\s* continue;/,'unchanged server-confirmed rows clear queue without an UPDATE');
assert.match(html,/function refreshCloudAutomatically/);
assert.equal(resolveProtectedAnalysis({}, {}, {}).source,'same');
assert.match(html,/protectedChoice\.source==='local'\|\|protectedChoice\.source==='baseline'/,'Only actual protected local/baseline recovery may enqueue a pulled row');
assert.doesNotMatch(html,/protectedChoice\.source!=='remote'/,'No-analysis records must not be queued on every pull');
assert.match(html,/if\(ctx\.syncProblem&&ctx\.pending\.size\)/,'a failed upload must not be retried by the next automatic pull');
assert.match(html,/syncFailureMessage\|\|'云端上传失败/,'automatic pulls must preserve the actual upload error');
assert.match(html,/refreshCloud.*syncProblem=false/s,'manual refresh explicitly re-enables one retry');
assert.match(html,/KEY\+'_guest_pending'/);
assert.match(html,/ExamCloudSync\.merge/);
assert.match(html,/lastSubmittedAt/);
assert.match(html,/practiceSubmissions/);
assert.match(html,/ExamPractice\.submissions/);
assert.doesNotMatch(html,/service_role.*(?:['"][A-Za-z0-9_-]{20,})/i);
assert.match(html,/ExamCloudSync\.protectRecord\(copy\)/,'cloud serialization must normalize protected explanations');
assert.match(html,/_pendingAnalysisReplacementNote=text/,'the UI queues the note for database-authorized replacement instead of mutating the lock locally');
assert.match(html,/localProtected\.revision>remoteProtected\.revision/,'conflict recovery must re-authorize a newer local legacy lock through the note RPC');
assert.match(html,/用新笔记覆盖解析/,'protected explanations must expose note-only replacement');
assert.match(html,/已锁定/,'the UI must identify protected personal explanations');
assert.doesNotMatch(html,/restoreAnalysis|恢复原解析/,'there must be no action that removes a protected explanation');
assert.match(html,/normalizeImportedRecord\(item,current\)/,'backup import must preserve the current protected explanation');
assert.match(html,/normalizeImportedRecord\(items\[id\],state\[id\]\)/,'backup import must pass the current record into protection');
assert.match(html,/保留 '\+protectedIds\.length\+' 条已锁定解析/,'module reset must preserve locked explanations');

const migrationPath=path.join(__dirname,'../supabase/migrations/20261201_secure_note_analysis_replacement.sql');
assert.ok(fs.existsSync(migrationPath),'Database protection migration must be committed');
const migration=fs.readFileSync(migrationPath,'utf8');
assert.match(migration,/CREATE OR REPLACE FUNCTION public\.replace_question_analysis/i);
assert.match(migration,/SECURITY DEFINER/i);
assert.match(migration,/Save this exact note before replacing the personal analysis/i);
assert.match(migration,/set_config\('app\.note_analysis_replace'/i);
assert.match(migration,/auth\.uid\(\)/i);
assert.match(migration,/TG_OP = 'DELETE'[\s\S]*Protected personal analysis cannot be deleted/i);
assert.match(migration,/question_progress_protect_note_analysis/i);
assert.match(migration,/REVOKE ALL ON FUNCTION public\.replace_question_analysis/i);
assert.match(migration,/GRANT EXECUTE ON FUNCTION public\.replace_question_analysis/i);
assert.match(html,/replace_question_analysis/);
assert.match(html,/_pendingAnalysisReplacementNote/);
assert.match(html,/delete copy\._pendingAnalysisReplacementNote/);
assert.match(html,/p_expected_version:expected/);
assert.match(html,/function confirmNoteReplacement\(hasPersonalAnalysis\)/,'Note replacement must use the in-app accessible confirmation dialog');
assert.match(html,/await confirmNoteReplacement\(hasPersonalAnalysis\)/,'The replacement action must await explicit confirmation');
assert.doesNotMatch(html,/if\(!confirm\(hasPersonalAnalysis\?/, 'Note replacement must not use browser-native confirm()');
console.log('Automatic cloud sync: conflict-safe merge and database-authorized note replacement checks OK');

const layoutOld={personalLayout:{order:['a','b'],groups:[]},personalLayoutSavedAt:'2026-12-05T10:00:00Z'};
const layoutNew={personalLayout:{order:['b','a'],groups:[{ids:['b','a'],name:'相似'}]},personalLayoutSavedAt:'2026-12-06T10:00:00Z'};
assert.deepEqual(merge(layoutOld,layoutNew,layoutOld),layoutNew,'Personal layout sync uses whole snapshots');
assert.deepEqual(merge(layoutOld,layoutOld,layoutNew),layoutNew);
assert.deepEqual(rebaseGuest(layoutOld,layoutNew,layoutOld),layoutNew);
