const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replace(/\r\n/g,'\n');
const html=require('./app-source.cjs').readAppSource(),catalog=read('src/knowledge/knowledge-catalog.js'),sw=read('sw.js');
const rendererTag=html.indexOf('<script src="src/knowledge/knowledge-renderer.js"></script>');
const catalogTag=html.indexOf('<script src="src/knowledge/knowledge-catalog.js"></script>');
const appTag=html.indexOf('<script src="src/core/app.js"></script>');
assert.ok(rendererTag>=0&&catalogTag>rendererTag&&appTag>catalogTag,
 'Knowledge renderer and catalog must load before the application entry');
assert.ok(html.includes('ExamKnowledgeCatalog.create(KNOWLEDGE)'),'App must build a catalog when module knowledge changes');
assert.ok(html.includes('ctx.knowledgeCatalog.matches(topic,section,ctx.knowledgeQuery)'),'Knowledge search must delegate to the catalog');
assert.ok(html.includes('knowledgeCatalog.findTopic(id)'),'Knowledge lookup must delegate to the catalog');
assert.ok(html.includes('knowledgeCatalog.findSectionForTopic(id)'),'Topic-to-section lookup must delegate to the catalog');
for(const helper of ['findTopic','findSectionForTopic','matches'])assert.ok(catalog.includes('function '+helper+'('),'Missing catalog API '+helper);
const executable=catalog.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
assert.ok(!/\b(?:document|window\.location|localStorage|sessionStorage|supabase|QUESTIONS|currentModule|currentView|knowledgeQuery)\b/.test(executable),
 'Knowledge catalog must not access DOM, storage, routing, Supabase or app state');
assert.ok(sw.includes("'./src/knowledge/knowledge-catalog.js'")&&/const CACHE_VERSION = 'v\d+'/.test(sw),
 'Knowledge catalog must be included in the new PWA shell cache');
assert.doesNotThrow(()=>new Function(catalog),'Knowledge catalog must parse as a classic browser script');
console.log('Knowledge catalog boundaries, script order and PWA cache: OK');
