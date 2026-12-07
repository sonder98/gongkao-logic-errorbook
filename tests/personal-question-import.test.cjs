const assert=require('node:assert/strict'),P=require('../src/practice/personal-question-import.js');
const samples=[
 ['生命只有一次，而人生也不过是时间的\u00a0\u00a0\u00a0\u00a0。若让今天的时光白白\u00a0\u00a0\u00a0\u00a0，就等于毁掉人生最后一页。','依次填入划横线部分最恰当的一项是（  ）。',['累积  流失  捕捉','累计  流走  捕捉','累计  流失  捕获','累积  流走  捕获']],
 ['小亮是一名初中生，本学期设有10门课程。\n\n（1）只有一门课程安排了两节课，上、下午各一节；\n\n（2）语文课是紧挨着数学课上的；\n\n（3）体育老师布置的任务是课后跳绳200次；\n\n（4）物理课、化学课是在下午上的；\n\n（5）没有历史、地理、生物、道德与法治课。','对于当天的上课情况，可推知（    ）。',['上了5门课程','上午上了体育课','下午第一节课有可能是语文课','有可能上了两节化学课']],
 ['①为应对这一问题，深海生物的对策是增加细胞膜中不饱和脂肪的比例\n\n②我们可以用吹气球作类比\n\n③低温和高压对动物的身体会产生特别的影响\n\n④蛋白质在生物体内承担了多种生理功能\n\n⑤压力还会对蛋白质造成严重的影响','将以上5个句子重新排列，语序正确的是：',['④③①⑤②','③⑤②④①','③①⑤④②','④⑤③①②']]
];
for(const [stem,ask,opts] of samples){
 const r=P.parse(stem+'\n\n'+ask+'\n\n'+opts.map((v,i)=>'- '+P.letters[i]+'\n\n  '+v).join('\n'));
 assert.equal(r.ok,true);assert.equal(r.stem,stem.replace(/[\u00a0\u3000]{3,}/g,'________'));assert.equal(r.ask,ask);assert.deepEqual(r.options,opts);assert.equal(r.answer,undefined);assert.equal(r.category,undefined);
}
assert.deepEqual(P.parse('材料\n\n哪项正确？\nA. 甲\nB、乙\nC. 丙\nD. 丁\n答案：B\n解析：内容').options,['甲','乙','丙','丁']);
assert.equal(P.parse('材料\nA. 甲\nC. 丙').ok,false);
assert.equal(P.cleanAnalysis('# gemini response\n\n## 解题\n正文\n\nPowered by [AI Exporter](https://saveai.net)\n'),'## 解题\n正文');
assert.equal(P.cleanAnalysis('## gemini response\n正文'),'## gemini response\n正文');
assert.equal(P.isDesktop({userAgent:'Macintosh',maxTouchPoints:5},1024),false);assert.equal(P.isDesktop({userAgent:'Macintosh',maxTouchPoints:0},1280),true);
console.log('Personal question parser, exact footer cleaning and desktop gating OK');

assert.equal(P.parse('甲题？\nA. 甲\nB. 乙\n乙题？\nA. 丙\nB. 丁').ok,false,'Multiple pasted questions require manual separation');

const footer='Powered by [AI Exporter](https://saveai.net)';
assert.equal(P.cleanAnalysis(' \n# gemini response\n正文\n'+footer+'\n'),'正文');
assert.equal(P.cleanAnalysis('gemini response\n正文\nPowerd by AI Exporter'),'正文');
assert.equal(P.cleanAnalysis('正文中提到 gemini response 和 '+footer),'正文中提到 gemini response 和 '+footer);
assert.equal(P.cleanAnalysis(' \n  正文\n\n'),' \n  正文\n\n','Do not trim unrelated Markdown');
assert.deepEqual(P.cleanAnalysisRuns([{text:'# gemini ',bold:true},{text:'response\n正文',italic:true}]),[{text:'正文',italic:true}]);
assert.deepEqual(P.cleanAnalysisRuns([{text:'Powered by ',bold:true},{text:'AI Exporter'}]),[]);
