const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
const html=require('./app-source.cjs').readAppSource().replace(/\r\n/g,'\n');
const loader=read('src/core/data-loader.js');
const sw=read('sw.js');

const analysisScript=html.indexOf('<script src="src/core/data-analysis.js"></script>');
const loaderScript=html.indexOf('<script src="src/core/data-loader.js"></script>');
const appScript=html.indexOf('<script src="src/core/app.js"></script>');
assert.ok(analysisScript>=0&&loaderScript>analysisScript&&appScript>loaderScript,
 'DataAnalysis and the data loader must load before the inline application entry');
assert.ok(html.includes('ExamDataLoader.create({fetchImpl:window.fetch.bind(window),dataAnalysis:DataAnalysis})'),
 'The app must inject fetch and DataAnalysis rather than let the loader reach global state');
for(const method of ['loadArgumentQuestions','loadArgumentKnowledge','loadFormalData','loadDataAnalysis','loadVerbalData','loadFigureKnowledge','loadQuantityKnowledge']){
 assert.ok(loader.includes('async function '+method+'('),'Missing data loader API: '+method);
 assert.ok(html.includes('studyDataLoader.'+method+'('),'The app must delegate '+method);
}
for(const resource of ['data/argument/questions.json','data/argument/knowledge.json','data/formal/formal-questions.json','data/formal/formal-knowledge.json',
 'data/analysis/data-materials.json','data/analysis/data-questions.json','data/analysis/data-knowledge.json','data/verbal/verbal-questions.json','data/figure/figure-knowledge.json','data/quantity/quantity-knowledge.json']){
 assert.ok(loader.includes("'"+resource+"'"),'Missing read-only data resource '+resource);
}
assert.match(loader,/cache:\s*'no-cache'/,'All JSON requests must keep the existing no-cache behavior');
const executable=loader.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
assert.ok(!/\b(?:document|localStorage|sessionStorage|supabase|Supabase|window\.location)\b/.test(executable),
 'The data loader must not own DOM, browser storage, Supabase or routing');
assert.ok(!/\b(?:QUESTIONS|KNOWLEDGE|currentModule|currentView|state)\s*=/.test(loader),
 'The data loader must not mutate application state');
assert.ok(sw.includes("'./src/core/data-loader.js'")&&/const CACHE_VERSION = 'v\d+'/.test(sw),
 'The new loader must be included in the new offline shell cache');
const bootStart=html.indexOf('async function boot(){');
const bootEnd=html.indexOf('boot().catch',bootStart);
const boot=html.slice(bootStart,bootEnd);
const restoreIndex=boot.indexOf('restoreDeviceLastPage();');
const cloudIndex=boot.indexOf('void setupCloud();');
const remainingIndex=boot.indexOf('void loadRemainingModules()');
assert.ok(boot.includes('await ensureModuleReady(preferred.module,preferred.view)'),
 'Boot must load the selected route/bookmark dependencies first');
assert.ok(restoreIndex>=0&&cloudIndex>restoreIndex&&remainingIndex>restoreIndex,
 'Local restoration must complete before cloud setup and remaining module loads');
assert.ok(!boot.includes('await setupCloud();'),
 'Cloud session and pull must never block the local startup flow');
assert.doesNotThrow(()=>new Function(loader),'Data loader must parse as a classic browser script');

console.log('Data loader boundaries, script order, app delegation, startup order and PWA cache: OK');
