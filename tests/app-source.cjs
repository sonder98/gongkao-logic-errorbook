// Source-based validators inspect the real HTML and the extracted app sources.
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const files=[
 "src/knowledge/knowledge-controller.js",
 "src/knowledge/knowledge-comments.js",
 "src/practice/practice-view-model.js",
 "src/practice/practice-card.js",
 "src/core/progress-repository.js",
 "src/sync/cloud-gateway.js",
 "src/sync/cloud-service.js",
 "src/practice/personal-question-import.js","src/practice/personal-question-bank.js","src/practice/personal-question-editor.js",
 "src/core/app.js"
];
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
function readAppSource(){return [read('index.html'),...files.map(read)].join('\n')}
module.exports={readAppSource,files,read};
