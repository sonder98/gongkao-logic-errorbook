const assert=require('node:assert/strict');
const {create}=require('../src/knowledge/knowledge-renderer.js');

const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
 .replaceAll('>','&gt;').replaceAll('"','&quot;');
let dataMode=true;
const renderer=create({
 safe:escape,
 rich:value=>'<rich>'+escape(value)+'</rich>',
 isData:()=>dataMode
});

assert.equal(renderer.listHtml(['A < B']),
 '<ul class="kb-list"><li><rich>A &lt; B</rich></li></ul>');
assert.equal(renderer.sectionHtml('规则 <一>',['内容']),
 '<section class="kb-article-section"><h3>规则 &lt;一&gt;</h3>'+
 '<ul class="kb-list"><li><rich>内容</rich></li></ul></section>');
assert.equal(renderer.knowledgeTablesHtml([{
 title:'速查表',headers:['项目'],rows:[['增长率']],note:'表格说明'
}]).includes('<rich>增长率</rich>'),true);

const structured=renderer.structuredKnowledgeHtml({
 methodComparison:{title:'方法对比',headers:['方法'],rows:[['甲']]},
 contentSections:[{
  id:'section-1',title:'第一节',description:'章节说明',
  items:[{title:'条目',description:'条目说明',list:{items:['要点']},
   subitems:[{title:'子项',description:'子项说明'}]}],
  subtopics:[{id:'subtopic-1',title:'子主题',items:[{title:'子主题条目'}]}]
 }]
});
for(const fragment of [
 '<nav class="kb-structured-jump"',
 'data-kb-structured-jump="section-1"',
 'id="kb-structured-section-1"',
 '<h3>第一节</h3>',
 '<h4>条目</h4>',
 '<h5>子项</h5>',
 'id="kb-structured-subtopic-subtopic-1"',
 '<rich>章节说明</rich>',
 '<rich>子项说明</rich>'
])assert.ok(structured.includes(fragment),'Missing structured markup: '+fragment);

dataMode=false;
assert.equal(renderer.knowledgeTablesHtml([{title:'不应出现'}]),'');
assert.equal(renderer.structuredKnowledgeHtml({contentSections:[{id:'x',title:'X'}]}),'');
assert.equal(renderer.listHtml(['A < B']),
 '<ul class="kb-list"><li>A &lt; B</li></ul>');
assert.equal(renderer.sectionHtml('规则',['内容']).includes('<rich>'),false);

console.log('Knowledge renderer unit checks: escaping, module-aware rich text, tables and nested structure OK');

const sourceBook=require('../data/analysis/data-knowledge.json');
const growth=sourceBook.sections.flatMap(s=>s.topics).find(t=>t.id==='data-topic-course-10-annual-change').contentSections.find(s=>s.id==='annual-change-average-growth-rate');
dataMode=true;
const comparison=renderer.structuredKnowledgeHtml({contentSections:[growth]});
assert.equal((comparison.match(/class="kb-error-card kb-error-n[345]"/g)||[]).length,3);
assert.equal((comparison.match(/data-last-x="20"/g)||[]).length,3,'All three lines stop at calculation value 20%');
assert.equal((comparison.match(/class="kb-error-zero"/g)||[]).length,3);
const binomial=growth.subtopics.find(t=>t.id==='annual-growth-binomial-estimation');
const binomialHtml=renderer.structuredKnowledgeHtml({contentSections:[{...growth,items:[],subtopics:[binomial]}]});
assert.ok(!binomialHtml.includes('class="kb-formula-table"'),'Error cards replace the table, not duplicate it');
assert.ok(comparison.includes('方法一：二项式展开估算法')&&comparison.includes('方法二：代入验证法'));
assert.ok(comparison.includes('路线一：增长倍数验证')&&comparison.includes('路线二：乘积增长率验证')&&comparison.includes('735.21'));
assert.equal((comparison.match(/class="kb-formula-table"/g)||[]).length,2,'Only the two route-specific validation tables remain visible');
assert.ok(comparison.includes('data-computed="18.38" data-error="1.62"'));
assert.ok(comparison.includes('data-computed="17.96" data-error="0.04"'));
assert.ok(comparison.includes('data-computed="19.12" data-error="-1.12"'));
assert.ok(!comparison.includes('data-computed="20.46"'));
assert.ok(!comparison.includes('data-computed="20.9"'));
assert.ok(comparison.includes('向上取')&&comparison.includes('向下取')&&comparison.includes('低于18%'));
const invalid=JSON.parse(JSON.stringify(growth));invalid.subtopics[0].items.find(i=>i.table).table.errorCurves.computed[0][0]='<script>';
const fallback=renderer.structuredKnowledgeHtml({contentSections:[{...invalid,items:[],subtopics:[invalid.subtopics[0]]}]});
assert.ok(fallback.includes('class="kb-formula-table"')&&!fallback.includes('class="kb-error-card '),'Invalid curve data falls back to original table');

assert.ok(!comparison.includes('两条验证路线对照')&&!comparison.includes('>计算顺序<'),'Do not append unsolicited summaries');
const constant=sourceBook.sections.flatMap(s=>s.topics).find(t=>t.id==='data-topic-course-10-annual-change').contentSections.find(s=>s.id==='annual-change-constant-growth');
const constantHtml=renderer.structuredKnowledgeHtml({contentSections:[constant]});
assert.ok(constantHtml.includes('达到目标所需用时')&&constantHtml.includes('追及用时'));
assert.equal((constantHtml.match(/class="kb-structured-item"/g)||[]).length,4);
assert.ok(!constantHtml.includes('kb-formula-table'));

assert.equal((constantHtml.match(/class="kb-structured-worked-example"/g)||[]).length,4);
assert.ok(constantHtml.includes('拓展例题：保持增长率不变的追及问题')&&constantHtml.includes("assets/data-analysis/lesson-10-supercomputing-services-2016-2021.svg")&&constantHtml.includes('32.6')&&constantHtml.includes('2023'));

assert.ok(constantHtml.includes('<h6>题型变化：倍数追及问题</h6>'),'倍数追及作为追及用时的子项呈现');
assert.ok(constantHtml.includes('同时乘以 k')&&constantHtml.includes('同时乘以2'));

assert.ok(constantHtml.includes('id="kb-structured-subtopic-annual-change-constant-rate"'));
assert.ok(constantHtml.includes('方法一：相同时间间隔，增长倍数相同')&&constantHtml.includes('方法二：从增长量的角度估算'));
assert.ok(constantHtml.includes('2025年')&&constantHtml.includes('800')&&constantHtml.includes('绝对误差更小'));

assert.ok(constantHtml.includes('例题：中部地区文化和旅游事业费')&&constantHtml.includes("assets/data-analysis/lesson-10-culture-tourism-expenditure.svg")&&constantHtml.includes('374+105r')&&constantHtml.includes('选C（443.0）'));

assert.ok(comparison.includes('年均增长倍数为 n，年份差为 m')&&comparison.includes('n^m'));
assert.ok(!comparison.includes('(1+r_0)^n'));

const contributionLesson=sourceBook.sections.flatMap(s=>s.topics).find(t=>t.id==='data-topic-course-11-growth-contribution');
const contributionHtml=renderer.structuredKnowledgeHtml(contributionLesson);
assert.ok(contributionHtml.includes('11.1 概念认识')&&contributionHtml.includes('部分增量占整体增量的比重。'));
assert.equal((contributionHtml.match(/class="kb-structured-worked-example"/g)||[]).length,3);
assert.ok(contributionHtml.includes('24221.98')&&contributionHtml.includes('8296.63')&&contributionHtml.includes('1.72')&&contributionHtml.includes('选D'));

assert.ok(contributionHtml.includes('11.2 公式转换')&&contributionHtml.includes('部分增量占整体基期量的比重。'));
assert.ok(contributionHtml.includes('当增速比或现期比比较明显时')&&contributionHtml.includes('百化分、份数法'));
assert.ok(contributionHtml.includes('从比重转化的角度理解')&&contributionHtml.includes('分式值之比等于分母比的倒数'));
assert.ok(contributionHtml.includes('增长贡献率的公式转换')&&contributionHtml.includes('拉动增长率的公式转换'));

assert.ok(contributionHtml.includes('11.3 其他公式')&&contributionHtml.includes('拉动增长率与增长贡献率的关系'));
assert.ok(contributionHtml.includes('例题一：六大重点行业的基期比重判断')&&contributionHtml.includes('2707.0')&&contributionHtml.includes('46.8'));
assert.ok(contributionHtml.includes('例题二：江苏省规模以上服务业营业收入增速')&&contributionHtml.includes('39.15')&&contributionHtml.includes('21.89')&&contributionHtml.includes('排除A、B'));


// 第13课增量范围四个方向示意正常进入结构化知识正文。
{
 const lesson=sourceBook.sections.flatMap(s=>s.topics).find(t=>t.id==='data-topic-course-13-assumption-substitution');
 const html=renderer.structuredKnowledgeHtml(lesson);
 for(const token of ['判断增量范围','计算增量大于假设增量','计算增量小于假设增量','计算减少量大于假设减少量','计算减少量小于假设减少量','实际减少量','统一判断'])assert.ok(html.includes(token),token);
 assert.equal((html.match(/longrightarrow/g)||[]).length,4);
 assert.equal((html.match(/longleftarrow/g)||[]).length,4);
}


{
 const lesson=sourceBook.sections.flatMap(s=>s.topics).find(t=>t.id==='data-topic-course-13-assumption-substitution');
 const html=renderer.structuredKnowledgeHtml(lesson);
 assert.ok(html.indexOf('判断基期范围')>html.indexOf('判断增量范围'));
 assert.equal((html.match(/class="kb-structured-worked-example"/g)||[]).length,4);
 for(const token of ['全国国有美术馆展览次数','6146','16.8','5000','5840','假设基期偏低'])assert.ok(html.includes(token),token);
}


// 第13课判断整体量、判断均值两个教材例题独立呈现并保留原文。
{
 const lesson=sourceBook.sections.flatMap(s=>s.topics).find(t=>t.id==='data-topic-course-13-assumption-substitution');
 const html=renderer.structuredKnowledgeHtml(lesson);
 for(const token of ['判断整体量','全国接受康复救助的残疾儿童数量','3.57万人','8.84%','3.536','超过40万人','判断均值','南京市人均GDP','17421亿元','954.7万人','17184.6','超过18万元'])assert.ok(html.includes(token),token);
 assert.equal((html.match(/class="kb-structured-worked-example"/g)||[]).length,4);
 assert.ok(html.indexOf('判断整体量')<html.indexOf('判断均值'));
}


// 第13课13.2代入选项精算按独立章节显示原文。
{
 const lesson=sourceBook.sections.flatMap(s=>s.topics).find(t=>t.id==='data-topic-course-13-assumption-substitution');
 const html=renderer.structuredKnowledgeHtml(lesson);
 assert.ok(html.includes('id="kb-structured-assumption-substitution-option-precision"'));
 assert.ok(html.includes('13.2 代入选项精算'));
 assert.ok(html.includes('选项精度要求比较高、增速不大'));
 assert.ok(html.includes('增速的缩小效应缩小误差'));
 assert.ok(html.includes('就是一道“纸老虎”题。'));
  for(const token of ['2010年全国增值税增长量','（2012山东）','21091.95亿元','11.4个百分点','21092-2602=18490','2607.09','2602','2606','2604','选择C'])assert.ok(html.includes(token),token);
 assert.ok(html.indexOf('13.2 代入选项精算')>html.indexOf('13.1 判断范围'));
}


const formalKnowledge=require('../data/formal/formal-knowledge.json');
const comprehensiveOverview=formalKnowledge.sections.flatMap(section=>section.topics)
 .find(topic=>topic.id==='formal-comprehensive-overview');
const toolFlowchart=comprehensiveOverview.examples.find(example=>example.title==='选工具流程图').flowchart;
const flowHtml=renderer.decisionFlowchartHtml(toolFlowchart);
assert.ok(flowHtml.includes('aria-label="综合推理选工具流程图"'));
assert.equal((flowHtml.match(/class="kb-decision-flow-step"/g)||[]).length,3);
assert.equal((flowHtml.match(/class="kb-decision-flow-branch"/g)||[]).length,6);
assert.equal((flowHtml.match(/class="kb-decision-flow-subdecision"/g)||[]).length,3);
assert.equal((flowHtml.match(/class="kb-decision-flow-nested"/g)||[]).length,3);
assert.ok(flowHtml.includes('沿“没有”分支继续，进入第 2 步'));
assert.ok(flowHtml.includes('沿“没有”分支继续，进入第 3 步'));
assert.equal((flowHtml.match(/class="kb-decision-flow-result"/g)||[]).length,7);
assert.equal((flowHtml.match(/class="kb-decision-flow-continue"/g)||[]).length,2);
for(const token of ['① 入选名额（M选N）','② 分组与排期','⑤A 相对大小排序','⑤B 固定位置排序',
 '④ 非一一对应匹配','③A 纯一一对应','③B 关系网络','进入第 2 步','进入第 3 步']) {
 assert.ok(flowHtml.includes(token),'Missing decision-flow branch: '+token);
}
assert.ok(!flowHtml.includes('│'),'The flowchart must not fall back to ASCII branch drawing');
const escapedFlow=renderer.decisionFlowchartHtml({
 start:{title:'<script>alert(1)</script>'},
 steps:[{question:'<img src=x>',branches:[{condition:'<b>有</b>',outcomes:[{title:'<svg>'}]}]}]
});
assert.ok(!escapedFlow.includes('<script>')&&!escapedFlow.includes('<img')&&!escapedFlow.includes('<svg>'),
 'Decision-flow labels must be escaped');


// Formal comprehensive quick-reference blocks are structured visual components, not long text paragraphs.
{
 const overview=formalKnowledge.sections.flatMap(section=>section.topics)
  .find(topic=>topic.id==='formal-comprehensive-overview');
 const examples=new Map(overview.examples.map(example=>[example.title,example]));
 const models=examples.get('五大题型识别与草稿画法对照');
 const conditions=examples.get('常见表述转条件速查');
 const stops=examples.get('不同问法的停步标准');
 assert.equal(models.body,undefined);
 assert.equal(conditions.body,undefined);
 assert.equal(stops.body,undefined);
 const modelHtml=renderer.knowledgeExampleVisualHtml(models.visual);
 assert.equal((modelHtml.match(/class="kb-model-card"/g)||[]).length,5);
 for(const token of ['入选名额','分组与排期','一一对应与网络','非一一对应匹配','排序推理',
  'M个里选N个，带条件句或二选一','N进 / (M-N)出','刚好占满','不等式链 / 1—N槽位格']) {
  assert.ok(modelHtml.includes(token),'Missing model comparison content: '+token);
 }
 assert.ok(!modelHtml.includes('──▶'),'Model comparison must not remain an ASCII flow paragraph');
 const conditionHtml=renderer.knowledgeExampleVisualHtml(conditions.visual);
 assert.equal((conditionHtml.match(/class="kb-condition-card"/g)||[]).length,7);
 for(const token of ['除非A，否则B','¬A → B','甲≠A、甲≠B、A≠B','乙替甲、丙作翻译',
  '位置号之差 = k + 1','实上科目数 = 总节数 - 1','X = 1 或 X = 4','最容易漏掉 A≠B']) {
  assert.ok(conditionHtml.includes(token),'Missing condition conversion: '+token);
 }
 assert.ok(!conditionHtml.includes('──▶'),'Condition references must not remain an ASCII flow paragraph');
 const stopHtml=renderer.knowledgeExampleVisualHtml(stops.visual);
 assert.equal((stopHtml.match(/class="kb-stop-card"/g)||[]).length,4);
 for(const token of ['可以推出 / 必然为真','不可能为真 / 不可能发生','可能为真',
  '再得知哪项可以唯一确定','所有分支指向同一结果','不用验证其余三项','选能区分它们的差异项']) {
  assert.ok(stopHtml.includes(token),'Missing stop criterion: '+token);
 }
 assert.ok(!renderer.knowledgeExampleVisualHtml({type:'unknown',items:[]}));
 const escaped=renderer.knowledgeExampleVisualHtml({type:'model-comparison',items:[{
  number:'①',title:'<script>',recognize:'<img src=x>',method:'<svg>',thinking:'&'
 }]});
 assert.ok(!escaped.includes('<script>')&&!escaped.includes('<img')&&!escaped.includes('<svg>'));
 assert.ok(escaped.includes('&lt;script&gt;')&&escaped.includes('&amp;'));
}
