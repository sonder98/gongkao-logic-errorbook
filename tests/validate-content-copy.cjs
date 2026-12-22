'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const json=file=>JSON.parse(read(file));

// This test catches high-confidence editorial copy leaks. It deliberately does
// not lint question stems/options or original material text: those are source facts.
const guide='docs/CONTENT_WRITING_RULES.md';
const required=[
 ['AGENTS.md',guide],
 ['AI_HANDOFF.md',guide],
 ['README.md',guide],
 ['.github/copilot-instructions.md','CONTENT_WRITING_RULES.md'],
 ['CLAUDE.md',guide],
 ['GEMINI.md',guide]
];
for(const [file,reference] of required){
 assert.ok(fs.existsSync(path.join(root,file)),'Missing agent entrypoint: '+file);
 const text=read(file);
 assert.ok(text.includes(reference),file+' must link to the canonical copy guide');
 assert.ok(text.includes('AGENTS.md')||file==='AGENTS.md',file+' must point to root agent rules');
}
const policy=read(guide);
for(const key of ['所有 Agent','知识点位置','暂无内容','暂无题目','真正的易错点',
 '争议真实存在','用户','人工审读','validate-content-copy.cjs']){
 assert.ok(policy.includes(key),'Copy policy is missing required rule: '+key);
}

const forbidden=[
 ['开发/对话口吻',/用户(?:曾|误选|原来|之前|口述|给出的|给出|要求|讲授)|我们之前|按讨论中的|截图标注/u],
 ['待办/占位旁白',/本章尚未开始整理|本节先不讲|后续学习(?:时|再|会)|待后续补充|下次再整理/u],
 ['内部答案维护',/题库保留.{0,24}(?:待核对|争议答案)/u],
 ['笔误纠错记录',/不能写成\d+|原来误算成|上次算错了/u],
 ['图表录入记录',/(?:按原图|根据原图|按原题(?:图表|表格))(?:数据)?整理/u]
];
let checked=0;
function checkText(file,location,value){
 if(typeof value!=='string'||!value.trim())return;
 checked++;
 for(const [reason,pattern] of forbidden){
  assert.ok(!pattern.test(value),file+' '+location+'：'+reason+'。请将编辑记录移到交接文档，不要写给学生。');
 }
}
function walk(file,location,value){
 if(typeof value==='string')return checkText(file,location,value);
 if(Array.isArray(value))return value.forEach((v,i)=>walk(file,location+'['+i+']',v));
 if(value&&typeof value==='object'){
  for(const [key,v] of Object.entries(value)){
   // IDs and references are not rendered as student-facing copy.
   if(['id','questionIds','materialId','image','mindmapImage'].includes(key))continue;
   walk(file,location+'.'+key,v);
  }
 }
}
for(const file of ['data/argument/knowledge.json','data/formal/formal-knowledge.json','data/analysis/data-knowledge.json','data/figure/figure-knowledge.json','data/quantity/quantity-knowledge.json']){
 const book=json(file);
 for(const section of book.sections||[])for(const topic of section.topics||[]){
  walk(file,topic.id,topic);
 }
}
for(const file of ['data/argument/questions.json','data/formal/formal-questions.json','data/analysis/data-questions.json']){
 for(const q of json(file)){
  // Keep original question text and options untouched, even if they contain
  // a word that would be editorial when used in the assistant's explanation.
  for(const field of ['structure','reason','trap','rule','analysis']){
   if(field in q)walk(file,q.id+'.'+field,q[field]);
  }
 }
}
for(const material of json('data/analysis/data-materials.json')){
 for(const [i,block] of (material.blocks||[]).entries()){
  if(typeof block.caption==='string')checkText('data/analysis/data-materials.json',material.id+'.blocks['+i+'].caption',block.caption);
 }
}

// These are semantic UI regressions rather than arbitrary keyword bans.
const html=require('./app-source.cjs').readAppSource(),layout=read('src/practice/single-scroll.js'),css=read('styles/academic-theme.css');
for(const copy of ['READING POSITION / 目录进度','当前所处章节位置，不代表已掌握程度',
 '以章节组织理解，以练习校验方法。','本章尚未开始整理，后续学习时逐步补充。',
 '资料分析模块已准备就绪，等待录入','一根主滚动条 · 资料与题目同页阅读',
 '目录不再独立滚动。','原题图片可按需展开。']){
 assert.ok(!html.includes(copy)&&!layout.includes(copy),'UI reintroduced editorial copy: '+copy);
}
assert.ok(!html.includes('academic-progress-track'),'Lesson position must not masquerade as completion');
assert.ok(!css.includes('CORE PRINCIPLE · 核心要义'),'No redundant decorative heading');
assert.ok(checked>300,'Expected to inspect real student-facing copy');
console.log('Content copy policy and agent entrypoints OK:',checked,'student-facing text fields');

// Data practice must not expose generated headings or duplicate material summaries.
const daSource=read('src/core/data-analysis.js');
for(const term of ['共用资料','题目补充信息','当前共用资料','编辑时仅在本机暂存草稿'])assert.ok(!html.includes(term)&&!layout.includes(term)&&!daSource.includes(term),term+' must not be rendered');
assert.ok(html.includes('practiceQuestionLabel(q)'));
assert.ok(!daSource.includes('esc(material.title)'));
assert.ok(!daSource.includes('!q.title||!q.stem'));
assert.ok(json('data/analysis/data-questions.json').every(q=>!('stem' in q)),'Do not add redundant stem metadata');
