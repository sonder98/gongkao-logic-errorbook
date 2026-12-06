'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');

// 只检测可以确定的辩护式模板。严格逻辑所需的“非A”“不推出”等仍然允许。
const bad=[
 {name:'先否定旧说法再转折',pattern:/(?:不是|并非|不在于)[^。；\n]{0,70}(?:而是|而在于)/u},
 {name:'对话或编辑记录泄漏到解析',pattern:/用户曾|用户误选|截图标|按题目给定答案|题库答案字段|按讨论中的|参考答案.{0,12}已核对|我觉得|我们之前/u},
 {name:'辩护式过程评论',pattern:/不能机械|不必机械|无需机械|不要把|不要将|切勿|特别避免/u}
];
const sources=[
 ['论证逻辑','data/argument/questions.json'],
 ['形式逻辑','data/formal/formal-questions.json'],
 ['资料分析','data/analysis/data-questions.json']
];
let checked=0;
for(const [moduleName,file] of sources){
 const questions=JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
 for(const q of questions){
  checked++;
  const fields=moduleName==='资料分析'
   ? Object.entries(q.analysis||{}).filter(([,value])=>typeof value==='string').concat(typeof q.rule==='string'?[['rule',q.rule]]:[])
   : ['structure','reason','trap','rule'].filter(field=>typeof q[field]==='string').map(field=>[field,q[field]]);
  assert.ok(fields.length>0,moduleName+'/'+q.id+'：缺少解析');
  for(const [field,text] of fields){
   for(const {name,pattern} of bad){
    // 用户提供的因果倒置原文：此处是在比较因果方向，并非旧解析辩护。
    const checkedText=q.id==='unknown-new-car-average-price-sales-causal-reversal'&&field==='reason'&&name==='先否定旧说法再转折'
     ? text.replace('“新车均价变高”并非原因，而是人们放弃便宜新车、转买二手车所造成的统计结果','')
     : text;
    assert.ok(!pattern.test(checkedText),moduleName+'/'+q.id+'/'+field+'：'+name+'。请改写为直接推理。');
   }
  }
 }
}
assert.ok(checked>=100,'正向推理校验覆盖题目数异常');
console.log('Explanation style OK:',checked,'questions, 3 modules');
