const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const exists=file=>fs.existsSync(path.join(root,file));
const html=read('index.html'),sw=read('sw.js'),loader=read('src/core/data-loader.js');
const data=[
 'data/argument/questions.json','data/argument/knowledge.json',
 'data/formal/formal-questions.json','data/formal/formal-knowledge.json',
 'data/analysis/data-questions.json','data/analysis/data-knowledge.json','data/analysis/data-materials.json',
 'data/verbal/verbal-questions.json','data/figure/figure-knowledge.json','data/quantity/quantity-knowledge.json'
];
const scripts=[
 'src/core/data-analysis.js','src/core/data-loader.js',
 'src/interaction/scratch-overlay.js','src/practice/single-scroll.js',
 'src/practice/practice-session.js','src/sync/cloud-sync.js',
 'src/interaction/swipe-navigation.js','src/interaction/device-position.js','src/interaction/image-viewer.js','src/interaction/image-variants.js',
 'src/knowledge/knowledge-sheet.js','src/knowledge/knowledge-renderer.js','src/knowledge/knowledge-catalog.js',
 'src/knowledge/figure-mindmap.js','src/knowledge/knowledge-controller.js','src/knowledge/knowledge-comments.js',
 'src/practice/practice-view-model.js',
 'src/practice/practice-card.js',
 'src/practice/practice-comments.js',
 'src/core/progress-repository.js',
 'src/sync/cloud-gateway.js',
 'src/sync/cloud-service.js',
 'src/practice/personal-question-import.js','src/practice/personal-question-bank.js','src/practice/personal-question-editor.js',
 'src/core/app.js'
];
const styles=['styles/scratch-overlay.css','styles/base.css','styles/data-analysis.css','styles/academic-theme.css','styles/single-scroll.css'];
for(const file of [...scripts,...styles,...data]){
 assert.ok(exists(file),'Missing runtime resource: '+file);
 assert.ok(!exists(path.basename(file)),'Do not recreate old root resource: '+path.basename(file));
 assert.ok(sw.includes("'./"+file+"'"),'Missing offline resource: '+file);
}
for(const file of scripts)assert.ok(html.includes('src="'+file+'"'),'Missing script: '+file);
for(const file of styles)assert.ok(html.includes('href="'+file+'"')||html.includes('href="./'+file+'"'),'Missing stylesheet: '+file);
for(const file of data)assert.ok(loader.includes("'"+file+"'"),'Missing loader request: '+file);
for(const match of html.matchAll(/(?:src|href)="([^"]+)"/g)){
 const url=match[1];
 if(/^(?:https?:|#|data:|\$)/.test(url)||url.includes(' '))continue;
 if(/^(?:\.\/)?(?:src|styles|icons)\//.test(url))assert.ok(exists(url),'Broken HTML local reference: '+url);
}
for(const file of ['.github/workflows/academic-ui-smoke.yml']){
 const workflow=read(file);
 for(const pattern of ['src/**','styles/**','data/**','sw.js','tests/**'])assert.ok(workflow.includes("'"+pattern+"'"),'CI must cover '+pattern);
}
console.log('Repository layout: all runtime paths, data files, PWA precache and CI paths OK');
