// Enforce the governed cascade and prevent removed runtime UI from returning.
const assert=require('node:assert/strict');
const {read}=require('./app-source.cjs');
const html=read('index.html'),sw=read('sw.js');
const order=['styles/scratch-overlay.css','styles/base.css','styles/data-analysis.css','styles/academic-theme.css','styles/single-scroll.css'];
let last=-1;
for(const path of order){
 const at=html.indexOf(path);assert.ok(at>last,'CSS load order changed: '+path);last=at;
 assert.ok(sw.includes("'./"+path+"'"),'Offline stylesheet missing: '+path);
 assert.ok(read(path).trim().length>0,'Empty stylesheet: '+path);
}
assert.doesNotMatch(html,/<style(?:\s|>)/i,'Keep global CSS in styles/; do not reintroduce inline stylesheet');
const obsolete=['kb-back-link','site-tagline','kb-footer-note','academic-top-seal','academic-keyword','kb-question-resources','kb-practice-link','da-material-header','da-overline','exam-extra-settings','exam-extra-settings-content','exam-drawer-desc','stats-practice-stat','stats-practice-meta','resume-full','resume-compact'];
for(const path of order){
 const css=read(path).replace(/\/\*[\s\S]*?\*\//g,'');
 for(const name of obsolete)assert.ok(!new RegExp('\\.'+name+'(?![\\w-])').test(css),'Obsolete selector '+name+' in '+path);
}
assert.ok(!read('src/core/app.js').includes('collapsedAnalysis'),'Do not revive abandoned analysis state');
assert.ok(!read('src/sync/cloud-service.js').includes('legacyConflicts'),'Unused counter must remain removed');
assert.ok(read('src/core/app.js').includes('legacy/questions-with-original-images-20261028.html'),'Keep original-question image archive');
console.log('CSS governance: external cascade order, precache and obsolete UI cleanup OK');
