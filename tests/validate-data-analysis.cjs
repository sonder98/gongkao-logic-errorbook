const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const htmlSource=require('./app-source.cjs').readAppSource();
const baseStyleSource=fs.readFileSync(path.join(root,'styles/base.css'),'utf8');
const rendererSource=fs.readFileSync(path.join(root,'src/knowledge/knowledge-renderer.js'),'utf8');
const catalogSource=fs.readFileSync(path.join(root,'src/knowledge/knowledge-catalog.js'),'utf8');
assert.ok(baseStyleSource.includes('.shell>aside{padding:20px;position:sticky;top:18px}'),'吸顶样式仅应用到导航栏');
assert.ok(baseStyleSource.includes('.shell>aside,.maincard,.stats{'),'通用导航卡片样式不得影响知识TIP');
assert.ok(!baseStyleSource.includes('}aside{padding:20px;position:sticky;top:18px}'),'不得恢复全局aside吸顶样式');
const dataStyleSource=fs.readFileSync(path.join(root,'styles/data-analysis.css'),'utf8');
assert.ok(dataStyleSource.includes('.kb-structured-head{position:sticky;top:0;'),'编号章节标题要吸顶');
assert.ok(dataStyleSource.includes('.kb-structured-intro{'),'章节说明独立排版');
assert.ok(rendererSource.includes("safe(section.title)+'</h3></div>'"),'吸顶标题只包含编号与标题');
assert.ok(rendererSource.includes('class="kb-structured-intro"'),'章节说明不参与吸顶');
assert.ok(!dataStyleSource.includes('.kb-structured-tip{position:sticky'),'避免TIP误吸顶');


require('../src/core/data-analysis.js');
const DA=globalThis.DataAnalysis;
const materials=JSON.parse(fs.readFileSync(path.join(root,'data/analysis/data-materials.json'),'utf8'));
const questions=JSON.parse(fs.readFileSync(path.join(root,'data/analysis/data-questions.json'),'utf8'));
const book=JSON.parse(fs.readFileSync(path.join(root,'data/analysis/data-knowledge.json'),'utf8'));
const argument=JSON.parse(fs.readFileSync(path.join(root,'data/argument/questions.json'),'utf8'));
const formal=JSON.parse(fs.readFileSync(path.join(root,'data/formal/formal-questions.json'),'utf8'));
const argumentBook=JSON.parse(fs.readFileSync(path.join(root,'data/argument/knowledge.json'),'utf8'));
const formalBook=JSON.parse(fs.readFileSync(path.join(root,'data/formal/formal-knowledge.json'),'utf8'));
assert.ok(DA.validate(materials,questions,book,
  [...argument,...formal].map(q=>q.id),
  [...argumentBook.sections,...formalBook.sections].flatMap(s=>s.topics.map(t=>t.id))));
const expectedKnowledgeMap={"data-2012-private-college-average-books-increase-multiple":"growth-rate-decomposition","data-2012-cultural-industry-per-worker-output-decline":"growth-rate-decomposition","data-2024-industrial-enterprise-operating-cost-2023-base":"division-to-multiplication","data-2023-cultural-industry-highest-revenue-base":"scaling-fallback","data-2022-local-outgoing-migrant-worker-increment-multiple":"flatten-growth-increment-comparison","data-2020-dec-urban-rural-retail-increment-ratio":"flatten-growth-increment-comparison","data-2019-guangdong-west-mountain-science-funding-increment-ratio":"flatten-growth-increment-comparison","data-2016-migrant-worker-industry-income-increment-max":"flatten-growth-increment-comparison","data-2021-feb-utility-model-patent-grant-growth":"fraction-mix-quantitative","data-2017-cultural-industry-revenue-growth-amount":"division-to-multiplication","data-2014-e-province-gdp-increase-first-half":"division-to-multiplication","data-2011-urban-rural-income-increment-difference":"division","data-2014-shanghai-stock-turnover-growth-amount":"division","data-2018-c-city-real-estate-investment-growth-amount":"division-to-multiplication","data-2017-public-budget-expenditure-increase-over-100":"parts-method","data-2022-g-legal-aid-average-q1":"division","data-2018-q-passenger-average-distance":"division","data-2017-jiangsu-neighbors-unaware-count":"multiplication","data-2015-hebei-2013-highway-passengers":"division-to-multiplication","data-2020-fujian-2018-industrial-profits":"division-to-multiplication","data-2015-2016-micro-service-quarterly-average":"add-sub","data-2018-export-cross-border-b2c-growth-rate":"multiplication","data-2020-national-disposable-income-2019-base":"division-to-multiplication","data-manufacturing-profit-2010-from-high-tech-share":"scaling-fallback","data-2014-civil-aviation-turnover-growth-jan-nov":"division-to-multiplication","data-2020-poverty-alleviated-counties-rural-income-base":"division","data-2022-chemical-api-monthly-growth-over-three":"parts-method","data-2020-rural-income-growth-amount-6p9":"division-to-multiplication","data-2018-tea-export-value-growth-rate":"compound-interval-growth","data-2012-surveying-services-2006-multiple":"compound-interval-growth","data-2018-social-retail-sales-2015-multiple":"compound-interval-growth","data-2016-national-cotton-yield-per-area-growth":"growth-rate-decomposition","data-2020-real-estate-development-funding-2019-increase":"growth-rate-decomposition","data-2008-autumn-grain-share-of-total":"flatten-growth-basics","data-2016-may-imported-drug-mom-growth":"growth-quick-calculation","data-2022-q4-iron-ore-monthly-mom-trend":"growth-quick-calculation","data-2012-jiangsu-export-regions-base-comparison":"flatten-growth-base-comparison","data-2020-industrial-enterprise-profit-smallest-by-type":"flatten-growth-base-comparison","data-2019-city-congestion-highest-from-2020":"flatten-growth-base-comparison","data-2019-tier-one-city-congestion-ranking-from-2020":"flatten-growth-base-comparison","data-2016-s-city-processing-vs-special-customs-mobile-export-multiple":"flatten-growth-basics","data-2021-s-city-wholesale-retail-vs-accommodation-increase-multiple":"flatten-growth-increment-comparison","data-2020-g-province-import-commodity-unit-price-decline":"flatten-growth-increment-comparison","data-2019-express-nonlocal-vs-intracity-base-ratio":"flatten-growth-basics","data-2019-telecom-revenue-increase-under-1000":"fraction-mix-flexible-recognition","data-2017-a-province-telecom-postal-total-growth-range":"fraction-mix-quantitative","data-2022-s-city-primary-secondary-fdi-growth-range":"fraction-mix-quantitative","data-2008-industrial-new-product-sales-share":"flatten-growth-basics","data-2023-q1-eastern-trade-share-change":"share-special-two-period-difference","data-2021-china-digital-economy-global-share":"division","data-2020-s-province-primary-industry-employment-change":"share-special-two-period-partial-difference","data-forest-inventory-first-ninth-coverage-change":"share-special-ratio-conversion","data-2010-2019-graduate-applicant-annual-growth-comparison":"annual-change-average-growth-rate","data-2017-2022-migrant-workers-average-increment":"annual-change-average-increment"};
assert.equal(Object.keys(expectedKnowledgeMap).length,questions.length,'全部正式题目均须映射到三级知识点');
for(const q of questions){assert.equal(q.knowledgeNodeId,expectedKnowledgeMap[q.id],'题目映射到既有知识节点：'+q.id);assert.equal(Object.hasOwn(q,'category'),false,'题库不再独立维护 category：'+q.id)}
const runtimeQuestions=DA.applyKnowledgeCategories(questions.map(q=>({...q})),book);
assert.equal(runtimeQuestions.find(q=>q.id==='data-2022-g-legal-aid-average-q1').category,'除法放缩');
assert.equal(runtimeQuestions.find(q=>q.id==='data-2023-q1-eastern-trade-share-change').category,'9.1 两期比重差');
assert.deepEqual(DA.categoryOrder(book).slice(0,6),['add-sub','division','multiplication','division-to-multiplication','parts-method','scaling-fallback']);

const courseTopics=book.sections.flatMap(section=>section.topics);
assert.equal(courseTopics.length,12,'资料分析课程节点应覆盖第2至13课');
assert.equal(book.sections[0].chapter,'一、速算');
assert.deepEqual(book.sections[0].topics.map(t=>t.title),[
  '第2课 · 数据分析','第3课 · 放缩运算','第4课 · 快速估算'
]);
assert.deepEqual(courseTopics.map(t=>t.title),[
  '第2课 · 数据分析','第3课 · 放缩运算','第4课 · 快速估算',
  '第5课 · 增速的累积与拆分','第6课 · 拉平增长率',
  '第7课 · 分式混合','第8课 · 分式比较大小','第9课 · 比重特殊问题',
  '第10课 · 年均变化','第11课 · 增长贡献率与拉动增长率',
  '第12课 · 容斥问题','第13课 · 假设代入'
]);



// 第8课「分式比较大小」：按用户已讲授的8.1、8.2五种方法及8.3入库。

 // 第9课9.1：两期比重差。只收录用户已讲的公式、推导、三步计算与艺术表演团体配套例题。
 const lesson09=courseTopics.find(t=>t.id==='data-topic-course-09-share-special');
 assert.ok(lesson09&&Array.isArray(lesson09.contentSections),'第9课知识节点须采用结构化正文');
 assert.deepEqual(lesson09.contentSections.map(s=>s.title),['9.1 两期比重差','9.2 比重与增长率','9.3 部分量的两期差','9.4 比重转化'],'第9课包含9.1至9.4');
 const shareGrowth09=lesson09.contentSections[1];
 assert.equal(shareGrowth09.id,'share-special-growth-rate');
 assert.equal(shareGrowth09.description,'乘积增长率在比重问题中的应用。');
 assert.deepEqual(shareGrowth09.items.slice(0,2),[{"title":"部分与整体、比重的关系","formula":"\\[\\text{部分}=\\text{整体}\\times\\text{比重}\\]"},{"title":"乘积增长率","formula":"\\[r_{\\text{部分}}=r_{\\text{整体}}+r_{\\text{比重}}+r_{\\text{整体}}\\times r_{\\text{比重}}\\]"}]);
 const industryExample09=shareGrowth09.items[2];
 assert.equal(industryExample09.title,'配套例题：产业数字化规模同比增长');
 assert.deepEqual(industryExample09.table.headers,['年份','数字产业化占比','产业数字化占比']);
 assert.deepEqual(industryExample09.table.rows,[["2015年","25.70%","74.30%"],["2016年","23.00%","77.00%"],["2017年","22.60%","77.40%"],["2018年","20.50%","79.50%"],["2019年","19.80%","80.20%"],["2020年","19.10%","80.90%"]]);
 assert.equal(industryExample09.workedExamples.length,1);
 for(const token of ['39.2万亿元','9.7%','38.6%','2.4个百分点','A. 9.2%','B. 9.8%','C. 10%','D. 10.7%'])
   assert.ok(industryExample09.workedExamples[0].description.includes(token));
 assert.ok(industryExample09.subitems[0].formula.includes('80.9\\%-80.2\\%')&&industryExample09.subitems[0].formula.includes('10.7\\%'));
 assert.ok(DA.rich(industryExample09.subitems[0].formula).includes('data-da-tex'));
 for(const item of shareGrowth09.items.slice(0,2)) assert.ok(DA.rich(item.formula).includes('data-da-tex'));
 assert.deepEqual(lesson09.questionIds,['data-2023-q1-eastern-trade-share-change','data-2020-s-province-primary-industry-employment-change','data-forest-inventory-first-ninth-coverage-change'],'第9课仅关联用户指定的正式习题');
 const twoPeriod=lesson09.contentSections[0];
 assert.deepEqual(twoPeriod.items.map(i=>i.title),[
  '核心公式','公式推导','考场三步走','配套例题：平均每场演出创造收入的同比变化','配套例题：新疆棉花产量占全国比重的同比变化'
 ],'公式、推导、三步走、配套例题保持顺序');
 // 第9课第三道教材例题：电影票价同比变化。
 const cinema09=twoPeriod.subtopics.find(s=>s.id==='share-special-average-difference').items[3];
 assert.equal(cinema09.title,'配套例题：平均电影票价的同比变化');
 assert.deepEqual(cinema09.table.headers,["指标","2012年","2013年","2014年","2015年","2016年"]);
 assert.deepEqual(cinema09.table.rows,[["总票房（亿元）","170.7","217.7","296.4","440.7","457.1"],["城市院线票房（亿元）","166.3","215.3","295.1","438.6","455.0"],["观影人次（亿）","4.7","6.2","8.3","12.6","13.7"],["影院数（家）","3026","3849","4340","6148","7730"],["影院银幕数（块）","13118","18195","23592","31627","41179"]]);
 assert.equal(cinema09.workedExamples.length,1);
 for(const token of ['A. 提高了2.9元','B. 提高了1.6元','C. 降低了1.6元','D. 降低了2.9元'])
   assert.ok(cinema09.workedExamples[0].description.includes(token));
 assert.deepEqual(cinema09.subitems.map(s=>s.title),["第一步：直接列出两期平均数差","第二步：除法放缩，统一分母","第三步：同分母相减，百化分"]);
 assert.ok(cinema09.subitems[1].formula.includes('417}{12.6'));
 assert.ok(cinema09.subitems[2].formula.includes('23}{12.6')&&cinema09.subitems[2].formula.includes('1.84')&&cinema09.subitems[2].formula.includes('选C'));
 for(const step of cinema09.subitems) assert.ok(DA.rich(step.formula).includes('data-da-tex'));
 const cinemaExact09=457.1/13.7-440.7/12.6;
 assert.ok(Math.abs(cinemaExact09+1.6)<Math.abs(cinemaExact09+2.9));

 assert.ok(twoPeriod.items[0].formula.includes('r_1-r_2')&&twoPeriod.items[0].formula.includes('1+r_1'),'两期比重差正确公式');
 assert.ok(twoPeriod.items[1].formula.includes('r_{')&&twoPeriod.items[1].formula.includes('1+r_2'),'推导从平均数增长率出发');
 const threeSteps=twoPeriod.items[2].subitems;
 assert.deepEqual(threeSteps.map(s=>s.title),[
  '第一步：先算增速差','第二步：再乘现期比重','第三步：最后除以1＋r₁'
 ],'严格遵守用户三步速算顺序');
 assert.ok(threeSteps[0].description.includes('判断正负'),'第一步判断方向');
 assert.ok(threeSteps[1].description.includes('优先估算'),'第二步不能要求精算现期比');
 assert.ok(threeSteps[1].description.includes('1/N')&&threeSteps[1].description.includes('10%、20%'),'第二步用1/N或整十百分比凑易算值');
 assert.ok(threeSteps[2].formula.includes('1+r_1'),'第三步最后修正');
 const examplePart=twoPeriod.items[3];
 assert.equal(examplePart.workedExamples.length,1,'艺术演出题作为一则教材例题');
 const showExample=examplePart.workedExamples[0];
 for(const src of ['225.61万场','24.0%','8.93亿人次','27.4%','86.63亿元','31.7%','1000元','选项：A.','D. 增加了1000元以上'])
  assert.ok(showExample.description.includes(src),'题目材料及选项完整：'+src);
 assert.ok(!showExample.formula,'例题解题步骤不混在一长段未格式化正文中');
 assert.deepEqual(examplePart.subitems.map(s=>s.title),[
  '第一步：增速差，判断正负','第二步：估现期比，保留分式','第三步：除以1＋r₁，约去7'
 ],'例题三步与用户原始计算顺序一致');
 assert.ok(examplePart.subitems[0].formula.includes('-7.7')&&examplePart.subitems[0].formula.includes('-7'),'第一步保持精确值与考场近似的区分');
 assert.ok(examplePart.subitems[1].formula.includes('86.63')&&examplePart.subitems[1].formula.includes('225.61')&&examplePart.subitems[1].formula.includes('866300')&&examplePart.subitems[1].formula.includes('8663'),'第二步单位换算和分母凑整、保留7');
 assert.ok(examplePart.subitems[2].formula.includes('68.3')&&examplePart.subitems[2].formula.includes('70')&&examplePart.subitems[2].formula.includes('86630')&&examplePart.subitems[2].formula.includes('-385'),'第三步估算70%并约去7，约为-385元');
 assert.ok(examplePart.subitems[2].formula.includes('选A'),'结论为减少不到1000元，选A');
 for(const formula of [
  ...twoPeriod.items.filter(i=>i.formula).map(i=>i.formula),
  ...threeSteps.map(s=>s.formula),
  ...examplePart.subitems.map(s=>s.formula)
 ])
  assert.ok(DA.rich(formula).includes('data-da-tex'),'第9课公式需能正确交给数学渲染器');
 // 第9课9.1第二道教材例题：新疆棉花占比变化，紧接原演出收入例题。
const cottonItem09=twoPeriod.items[4];
assert.equal(cottonItem09.title,'配套例题：新疆棉花产量占全国比重的同比变化');
assert.equal(cottonItem09.workedExamples.length,1,'棉花作为教材例题，不加入正式题库');
const cottonPrompt09=cottonItem09.workedExamples[0];
for(const token of ['2019年','588.9万吨','减少21.3万吨','500.2万吨','减少10.8万吨',
 'A. 上升了不到5个百分点','B. 上升了5个百分点以上',
 'C. 下降了不到5个百分点','D. 下降了5个百分点以上']){
 assert.ok(cottonPrompt09.description.includes(token),'棉花例题原始统计数据和选项：'+token);
}
assert.deepEqual(cottonItem09.subitems.map(s=>s.title),[
 '方法一：直接比较两期比重（除法放缩）',
 '方法二：小增速下，直接估算两期比重差'
],'按用户的两种方法和顺序入库');
const cottonDirect09=cottonItem09.subitems[0];
const cottonFormula09=cottonItem09.subitems[1];
assert.ok(cottonDirect09.formula.includes('500}{589'),'现期比重500/589放缩');
assert.ok(cottonDirect09.formula.includes('511}{610'),'基期比重511/610放缩');
assert.ok(cottonDirect09.formula.includes('选A'),'方法一答案A');
assert.ok(cottonFormula09.formula.includes('21}{600'),'全国棉花增速估算21/600');
assert.ok(cottonFormula09.formula.includes('-3.5'),'21/600是3.5%，修正笔误');
assert.ok(cottonFormula09.formula.includes('10}{510'),'新疆棉花增速估算10/510');
assert.ok(cottonFormula09.formula.includes('1.5'),'估算增速差1.5个百分点');
assert.ok(cottonFormula09.formula.includes('500}{590'),'现期比重估算500/590');
assert.ok(cottonFormula09.formula.includes('98'),'最后除以1+r1为约98%');
assert.ok(cottonFormula09.formula.includes('1.3'),'结果粗估1.3个百分点');
assert.ok(cottonPrompt09.note.includes('增长率较大')&&cottonPrompt09.note.includes('误差'),'保留小增速可大胆估算的讲解');
assert.ok(cottonFormula09.formula.includes('选A'),'方法二答案A');
assert.ok(DA.rich(cottonDirect09.formula).includes('data-da-tex'),'方法一LaTeX渲染');
assert.ok(DA.rich(cottonFormula09.formula).includes('data-da-tex'),'方法二LaTeX渲染');
const cottonCurrent=500.2/588.9;
const cottonBase=(500.2+10.8)/(588.9+21.3);
const cottonDifferencePP=100*(cottonCurrent-cottonBase);
assert.ok(cottonDifferencePP>1&&cottonDifferencePP<1.5,'独立精算比重差约1.195个百分点');
assert.ok(cottonDirect09.formula.includes('上升')&&cottonFormula09.formula.includes('上升'),'两种方法比重均上升');
assert.equal(cottonItem09.subitems.length,2,'仅两种解法');
assert.ok(twoPeriod.subtopics.some(t=>t.id==='share-special-average-difference'),'原两期平均数差仍存在');

const preciseShowDiff=(86.63*10000/225.61)*(-.317+.24)/(1-.317);
 const roughShowDiff=-86630/225;
 assert.ok(preciseShowDiff< -400&&preciseShowDiff> -450,'独立核算实际变动约-433元');
 assert.ok(roughShowDiff< -380&&roughShowDiff> -390,'遵从用户速算约-385元');
 assert.ok(preciseShowDiff<0&&preciseShowDiff> -1000,'最终应选A');
 
// 9.1 子知识点「两期平均数差」保持原归属。
const averageDifference09=twoPeriod.subtopics?.find(s=>s.id==='share-special-average-difference');
assert.ok(averageDifference09,'两期平均数差作为9.1下独立子知识点');
assert.equal(averageDifference09.title,'两期平均数差');
assert.deepEqual(averageDifference09.items.map(i=>i.title),[
 '一、为什么两类题的计算侧重点不同',
 '二、两类题目的计算顺序',
 '三、利用平均数增长率直接求平均数差',
 '配套例题：平均电影票价的同比变化'
],'计算侧重点、顺序、平均数增长率求增量及配套例题均保留');
assert.ok(averageDifference09.description.includes('取值范围没有限制'),'平均数现期值取值范围较大');
const averageContrast09=averageDifference09.items[0];
assert.ok(averageContrast09.description.includes('选项两正两负'),'保留讲义对比选项风格');
assert.ok(averageContrast09.description.includes('首位和量级'),'平均数现期值的首位与量级优先');
assert.deepEqual(averageContrast09.table.headers,['比较角度','两期比重差','两期平均数差']);
assert.equal(averageContrast09.table.rows.length,3,'对比现期值、选项和计算侧重');
const averageOrder09=averageDifference09.items[1];
assert.ok(averageOrder09.description.includes('先大概估算现期平均数的量级'),'平均数差先粗估现期量级');
assert.equal(averageOrder09.subitems.length,2,'保持两种题型不同计算顺序');
assert.ok(averageOrder09.subitems[0].description.includes('先计算分子与分母增速差'),'比重差仍是先算增速差');
assert.ok(averageOrder09.subitems[1].description.includes('先粗估现期平均数'),'平均数差先看现期平均数');
const averageDifferenceMethod09=averageDifference09.items[2];
assert.ok(averageDifferenceMethod09.formula.includes('r_1-r_2')&&averageDifferenceMethod09.formula.includes('1+r_2'),'平均数增长率公式不变');
assert.ok(averageDifferenceMethod09.formula.includes('基期平均数')&&averageDifferenceMethod09.formula.includes('现期平均数'),'通过平均数增长率转为增长量');
assert.ok(DA.rich(averageDifferenceMethod09.formula).includes('data-da-tex'),'两期平均数差的LaTeX公式需正常渲染');
assert.deepEqual(averageDifference09.items.filter(i=>i.workedExamples).map(i=>i.title),['配套例题：平均电影票价的同比变化'],'仅保留用户指定的平均数差例题');

const lesson08=courseTopics.find(t=>t.id==='data-topic-course-08-fraction-compare');
assert.ok(lesson08&&Array.isArray(lesson08.contentSections),'第8课必须启用结构化知识体系');
assert.deepEqual(lesson08.contentSections.map(s=>s.title),[
  '8.1 分子、分母大小不同边',
  '8.2 分子、分母大小同边',
  '8.3 A与非A型分式比较'
],'第8课保留原两部分并新增独立8.3');
assert.deepEqual(lesson08.contentSections[1].items.map(i=>i.title),[
  '方法一：直接计算法',
  '方法二：平均数增速比较',
  '方法三：分式混合比较',
  '方法四：基准线法',
  '方法五：增速比较大小的技巧'
],'第8课五个方法须保持用户讲授顺序');
assert.deepEqual(lesson08.questionIds,[],'用户仅讲授教材例题，不创建正式习题');
const opposite08=lesson08.contentSections[0];
assert.ok(opposite08.description.includes('分子更大、分母更小'),'不同边直接判断');
assert.ok(opposite08.items[0].formula.includes(String.raw`\frac AB>\frac CD`),'不同边基本判断公式');
const methods08=lesson08.contentSections[1].items;
assert.ok(methods08.slice(0,4).every(i=>i.workedExamples?.length===1),'前四种方法各保留用户原例题');
const e81=methods08[0].workedExamples[0];
assert.ok(e81.formula.includes(String.raw`\frac{155}{500}=0.31`),'直接计算法第一式153加2为155');
assert.ok(e81.formula.includes(String.raw`\frac{402}{1250}`),'直接计算法第二式保留用户分母凑1250、分子加5');
assert.ok(e81.formula.includes(String.raw`0.3216`),'化除为乘结果为0.3216');
const e82=methods08[1].workedExamples[0];
assert.ok(e82.formula.includes(String.raw`\frac{340-284}{284}`)&&e82.formula.includes(String.raw`\frac{56}{284}`),'平均数增速分子实际为284加56');
assert.ok(e82.formula.includes(String.raw`\frac{66}{300}`),'分母增长率33/150上下同乘2');
assert.ok(e82.formula.includes(String.raw`\frac{340}{183}<\frac{284}{150}`),'平均数增速比较结论正确');
const e83=methods08[2].workedExamples[0];
assert.ok(methods08[2].description.includes('第7课'),'分式混合比较联系第7课');
assert.ok(e83.formula.includes(String.raw`\frac{34}{73}=\frac{340}{730}`),'分式混合中加入部分应是34/73');
assert.ok(e83.formula.includes(String.raw`\frac{260}{729}>\frac{226}{656}`),'分式混合比较方向正确');
const e84=methods08[3].workedExamples[0];
assert.ok(methods08[3].description.includes('0.1'),'基准线为0.1');
assert.ok(e84.formula.includes(String.raw`\frac{7.5}{3065}`)&&e84.formula.includes(String.raw`\frac{8.8}{4722}`),'基准线减法余量正确');
assert.ok(e84.description.includes('54%')&&e84.description.includes('12.5%'),'分母增幅54%、分子粗估增幅12.5%');
assert.ok(e84.formula.includes(String.raw`\frac{314}{3065}>\frac{481}{4722}`),'基准线比较方向正确');
const e85=methods08[4];
assert.ok(e85.description.includes('楼梯'),'方法五保留用户的“增量跟着上楼梯”表达');
assert.ok(e85.formula.includes(String.raw`r_{2025}\ge r_{2024}`),'相邻两年增速比较');
assert.ok(e85.formula.includes(String.raw`\Delta_{2025}\ge\Delta_{2024}(1+r_{2024})`),'增量不低于上一年增量乘以增长倍数');
assert.equal(e85.subitems.length,2,'方法五数学证明及直接推论分开陈列');
assert.ok(e85.subitems[0].formula.includes(String.raw`\Delta_{2025}`),'保留相邻两年分式增长率证明');
assert.ok(e85.subitems[1].formula.includes(String.raw`\Delta_{2025}<\Delta_{2024}`),'增量下降的直接推论');
assert.ok(e85.subitems[1].formula.includes(String.raw`r_{2025}<r_{2024}`),'增速一定下降的推论');
assert.ok(!e85.workedExamples,'方法五不杜撰新的例题');
for(const [x0,x1,x2] of [[100,110,119],[100,80,58],[100,100,99]]){
 const d1=x1-x0,d2=x2-x1,r1=d1/x0,r2=d2/x1;
 assert.ok(d2<d1&&r2<r1,'增量下降、增速下降的独立核验');
}
for(const [x,y,expected] of [
  [153/493,397/1231,-1],
  [340/183,284/150,-1],
  [260/729,226/656,1],
  [314/3065,481/4722,1]
]){
  assert.equal(Math.sign(x-y),expected,'第8课例题的准确大小关系须和教材一致');
}
for(const formula of [
  ...opposite08.items.map(i=>i.formula).filter(Boolean),
  ...methods08.flatMap(item=>[item.formula,...(item.workedExamples||[]).map(ex=>ex.formula),...(item.subitems||[]).map(sub=>sub.formula)].filter(Boolean))
]){
  assert.ok(DA.rich(formula).includes('data-da-tex'),'第8课 LaTeX 应交给公式渲染器');
}
// 第8课 8.3：只加入用户讲授的 A 与非A、增长率比较，不改动旧五种方法。
const compareA08=lesson08.contentSections[2];
assert.equal(compareA08.id,'fraction-compare-a-vs-not-a','8.3稳定章节ID');
assert.equal(compareA08.title,'8.3 A与非A型分式比较');
assert.equal(compareA08.items.length,2,'8.3仅原理与增长率重点应用');
const relationA08=compareA08.items[0],growthA08=compareA08.items[1];
for(const claim of ['现期＝基期＋增长量','全体＝男性＋女性','收入＝成本＋利润','男性人数÷女性人数','男性人数÷全体人数'])
 assert.ok(relationA08.description.includes(claim),'8.3讲义案例保留：'+claim);
assert.ok(relationA08.formula.includes("\\text{整体}=A+\\text{非}A"),'整体=A+非A');
assert.ok(growthA08.description.includes('直接比较增长量÷现期'),'只比较增速时可以跳过基期计算');
assert.ok(growthA08.description.includes('两种比值并不是相等'),'比值排序相同但数值不相同');
assert.ok(growthA08.formula.includes("\\frac{\\Delta_1}{B_1}>\\frac{\\Delta_2}{B_2}"),'增长量/基期比较');
assert.ok(growthA08.formula.includes("\\frac{\\Delta_1}{C_1}>\\frac{\\Delta_2}{C_2}"),'增长量/现期比较');
for(const formula of compareA08.items.map(item=>item.formula))
 assert.ok(DA.rich(formula).includes('data-da-tex'),'8.3 LaTeX公式应正常转为公式节点');
for(const [baseA,incA,baseB,incB] of [[100,20,150,15],[200,30,100,25],[150,-10,200,-20]]){
 const byBase=Math.sign(incA/baseA-incB/baseB);
 const byPresent=Math.sign(incA/(baseA+incA)-incB/(baseB+incB));
 assert.equal(byBase,byPresent,'增长量÷基期和增长量÷现期大小顺序一致');
}
assert.equal(lesson08.questionIds.length,0,'8.3并非正式习题');

assert.ok(!lesson08.contentSections.some(s=>s.tip||s.caution),'不自行添加未经用户讲授的限制提示');

const lesson07=courseTopics.find(t=>t.id==='data-topic-course-07-fraction-mix');
assert.ok(lesson07,'第7课课程ID须保持稳定');
assert.deepEqual(lesson07.contentSections.map(s=>s.title),
 ['7.1 分式混合的基本概念','7.2 累计增速混合','7.3 混合定量','7.4 灵活识别分式混合题型','7.5 分式混合与拉平增长率'],
 '第7课各知识节顺序保持完整');
const cumulativeMix=lesson07.contentSections[1];
assert.equal(cumulativeMix.id,'fraction-mix-cumulative-growth');
assert.deepEqual(cumulativeMix.items.map(item=>item.title),[
 '累计量的组成关系','定性判断：累计增速位于两者之间','讲义示例：根据累计增速判断5月增速'
]);
assert.ok(cumulativeMix.items[0].description.includes('上月累计量＋当月量＝当月累计量'),
 '累计量关系须严格遵守讲义');
assert.ok(cumulativeMix.items[1].formula.includes(String.raw`r_{1\sim n-1}<r_{1\sim n}`)&&
 cumulativeMix.items[1].formula.includes(String.raw`r_{1\sim n-1}>r_{1\sim n}`),
 '累计增速上升和下降对应的大小方向须完整');
assert.ok(cumulativeMix.items[2].formula.includes('10\\%<11\\%<r_5')&&
 cumulativeMix.items[2].formula.includes('r_5>11\\%'),
 '讲义示例应由10%升至11%推得5月增速大于11%');
assert.equal(lesson07.contentSections[0].subtopics.length,4,
 '加入7.2不改原7.1的四个子知识点');
for(const [prev,cumulative] of [[.1,.11],[.15,.08]]){
 const month=(cumulative-.6*prev)/.4;
 assert.equal(Math.sign(month-cumulative),Math.sign(cumulative-prev),
  '累计增速和上月累计增速的变化方向与当月增速相对累计增速一致');
}


const quantitativeMix=lesson07.contentSections[2];
assert.equal(quantitativeMix.id,'fraction-mix-quantitative','7.3保持独立章节');
assert.deepEqual(quantitativeMix.items.map(item=>item.title),[
 '基本原则｜分母反比确定距离比',
 '增速差距≤20%｜可用现期比近似',
 '增速差距＞20%｜关注差距影响'
],'7.3只包含用户讲授的基本原则和两种增速差距情况');
assert.ok(quantitativeMix.items[0].formula.includes(String.raw`\frac{|A-C|}{|C-B|}=\frac{n}{m}`),
 '保持7.1分母反比与距离比的公式，不自加新计算方法');
assert.ok(quantitativeMix.items[0].description.includes('基期量'),
 '增长率混合中用于计算距离比的是基期量');
assert.ok(quantitativeMix.items[1].description.includes('现期比近似代替基期比'),
 '增速差距不超过20%时按用户讲授的近似策略');
assert.ok(quantitativeMix.items[2].description.includes('先计算基期比'),
 '增速差距超过20%时必要情况下计算基期比');
assert.ok(quantitativeMix.items.every(item=>item.caution===undefined&&item.example===undefined),
 '不得给7.3自创额外边界或提示');
assert.ok(quantitativeMix.items[0].workedExamples===undefined&&quantitativeMix.items[2].workedExamples===undefined,
 '不得把用户例题挂到其他方法下');
const quantitativeExample=quantitativeMix.items[1].workedExamples;
assert.ok(Array.isArray(quantitativeExample)&&quantitativeExample.length===2,'7.3保留两道由用户指定的教材例题');
const example73=quantitativeExample[0];
assert.ok(example73.description.includes('1.47万亿元')&&example73.description.includes('8.0%')&&example73.description.includes('4.1个百分点'),
 '教材例题保留完整原始材料的信息');
for(const token of ['2601亿元','9.8%','6409亿元','3.3%','A. 4.5%','B. 5.1%','C. 6.2%','D. 7.0%'])
 assert.ok(example73.description.includes(token),'例题材料及选项不得缺漏：'+token);
for(const token of [String.raw`\frac{6409}{2601}`,String.raw`\frac{64}{26}`,String.raw`\frac{5}{2}`,
 String.raw`9.8\%-3.3\%`,String.raw`\frac{6.5\%}{7}\times 2`,
 String.raw`1.8\%+3.3\%=5.1\%`,String.raw`6.2\%-3.3\%=2.9\%`])
 assert.ok(example73.formula.includes(token),'保留用户原始速算链：'+token);
assert.ok(example73.formula.includes('先定性判断，排除D')&&example73.formula.includes('不必精算基期比'),
 '例题展示先定性、后现期比估算及误差对线段距离的影响');
assert.equal(example73.materialImage,undefined,'文字教材例题不擅自新增截图文件');
assert.deepEqual(lesson07.questionIds,["data-2019-telecom-revenue-increase-under-1000","data-2017-a-province-telecom-postal-total-growth-range","data-2022-s-city-primary-secondary-fdi-growth-range","data-2021-feb-utility-model-patent-grant-growth"],'第7课关联四道正式课后习题，原教材例题不入习题库');
const exactExample73=(2601+6409)/(2601/1.098+6409/1.033)-1;
assert.ok(Math.abs(exactExample73-.051)<0.001,'题目增长率计算独立校验约5.1%，答案B');

const example73Water=quantitativeExample[1];
assert.ok(example73Water.title.includes('非养殖水产品产量同比变化'),'第二道教材例题须紧跟电信业务例题');
for(const token of ['2700.09万吨','3.20%','2114.38万吨','4.13%',
 'A. -20%','B. 0%','C. 5%','D. 10%'])
 assert.ok(example73Water.description.includes(token),'水产品例题原题内容不完整：'+token);
for(const token of [
 '第一步：定性排除','排除C（5%）和D（10%）','代入A（-20%）',
 String.raw`3.20\%-(-20\%)=23.20\%`,String.raw`4.13\%-3.20\%=0.93\%`,
 String.raw`\frac{23.2\%}{0.93\%}`,
 String.raw`2700.09-2114.38=585.71`,
 String.raw`\frac{2114.38}{585.71}\approx3.6`,
 '基期比不可能达到约25倍','结论：选B（0%）'
]) assert.ok(example73Water.formula.includes(token),'水产品例题应忠实保留用户解题链：'+token);
assert.equal(example73Water.materialImage,undefined,'本题作为教材文字例题，不新建独立图像资源');
assert.deepEqual(lesson07.questionIds,["data-2019-telecom-revenue-increase-under-1000","data-2017-a-province-telecom-postal-total-growth-range","data-2022-s-city-primary-secondary-fdi-growth-range","data-2021-feb-utility-model-patent-grant-growth"],'第7课关联四道正式课后习题，原教材例题不入习题库');
const waterActualRate=((2700.09-2114.38)/
 ((2700.09/1.032)-(2114.38/1.0413))-1);
assert.ok(Math.abs(waterActualRate)<0.003,'非养殖水产品实际增长率接近0%，B符合计算');
const waterImpliedRatio=(3.2-(-20))/(4.13-3.2);
assert.ok(waterImpliedRatio>24&&waterImpliedRatio<26,'假设A时距离比大约25，排除异常基期比');

assert.equal(lesson07.contentSections[0].subtopics.length,4,'7.1内容不变');
assert.equal(lesson07.contentSections[1].items.length,3,'7.2内容不变');


const flexibleMix=lesson07.contentSections[3];
assert.equal(flexibleMix.id,'fraction-mix-flexible-recognition','7.4使用独立且稳定的子节ID');
assert.equal(flexibleMix.title,'7.4 灵活识别分式混合题型');
assert.equal(flexibleMix.items.length,1,'7.4只写识别乘法关系的原有方法');
assert.ok(flexibleMix.description.includes('A＝B×C'),'保留用户提出的识别乘法关系');
assert.ok(flexibleMix.items[0].formula.includes(String.raw`\text{增长量}=\text{基期量}\times\text{增长率}`),
 '例题以增长量、基期量、增长率的乘法关系识别混合');
assert.equal(flexibleMix.items[0].workedExamples?.length,1,'7.4只新增用户提供的一道教材例题');
const phoneMixExample=flexibleMix.items[0].workedExamples[0];
assert.ok(phoneMixExample.title.includes('2014年第一、二季度国内手机市场出货量之比'));
for(const token of ['2.37亿部','7.4%','2G手机增长6.0%','3G手机下降90.6%','4G手机增长381.8%',
 '6.7%','8.2%','A. 0.75','B. 0.88','C. 1.14','D. 1.81']){
 assert.ok(phoneMixExample.description.includes(token),'7.4教材例题材料与选项需完整：'+token);
}
for(const token of [
 String.raw`\frac{\text{2014年一季度出货量}}{\text{2014年二季度出货量}}`,
 String.raw`\frac{8.2\%-7.4\%}{7.4\%-6.7\%}`,
 String.raw`\frac{0.8}{0.7}`,
 '所以选择C（1.14）'
]){
 assert.ok(phoneMixExample.formula.includes(token),'7.4教材例题须按距离比反比求基期比：'+token);
}
assert.ok(!flexibleMix.items[0].caution&&!phoneMixExample.note,'不得额外增加数学限制与警告');
assert.equal(phoneMixExample.materialImage,undefined,'本题直接使用文字教材材料，不创建正式习题图片');
assert.deepEqual(lesson07.questionIds,["data-2019-telecom-revenue-increase-under-1000","data-2017-a-province-telecom-postal-total-growth-range","data-2022-s-city-primary-secondary-fdi-growth-range","data-2021-feb-utility-model-patent-grant-growth"],'第7课关联四道正式课后习题，原教材例题不入习题库');
assert.ok(Math.abs((8.2-7.4)/(7.4-6.7)-8/7)<1e-12,'增长率距离之比为8/7，最接近C');

const flattenedMix=lesson07.contentSections[4];
const chapter75Intro=lesson07.contentSections[4].items[0].description;
assert.equal(chapter75Intro,'已知整体和部分1的现期量及增长率，求部分2增长率。','7.5保留精简题型引言');
const chapter75List=lesson07.contentSections[4].items[0].list;
assert.deepEqual(chapter75List,{
 title:'题型特点',
 items:[
  '部分2的现期量可由整体减去部分1得到，但增长率未知，无法直接求基期比。',
  '若结合选项判断两部分增速相差较大，直接用现期比估算基期比可能产生较大误差。'
 ],
 footerTitle:'解题顺序',
 footer:'拉平增长率→补正现期量→计算基期比→利用距离比求未知增长率。'
},'7.5列表只组织用户确认的内容，不扩写知识');
assert.ok(rendererSource.includes('<ul class="kb-structured-bullets">'),'7.5特点应以语义化项目列表渲染');
assert.ok(rendererSource.includes("item.list.items.map(point=>'<li>'"),'每条特点独立成li');
assert.ok(rendererSource.includes('item.list.footerTitle'),'解题顺序应保持独立于题型特点');
assert.ok(catalogSource.includes('item.list.title,...(item.list.items||[])'),'7.5项目列表应可搜索');
assert.ok(dataStyleSource.includes('list-style:disc outside'),'项目符号需真实显示');
assert.ok(dataStyleSource.includes('.kb-structured-list-footer{'),'解题顺序具有独立行距');
assert.ok(rendererSource.includes('function structuredKnowledgeDescriptionHtml(value)'),'知识正文应有独立的段落渲染函数');
assert.ok(rendererSource.includes('structuredKnowledgeDescriptionHtml(item.description)'),'知识条目应使用分段渲染');
assert.ok(rendererSource.includes('structuredKnowledgeDescriptionHtml(ex.description)'),'教材例题也应保留分行');
assert.ok(dataStyleSource.includes('text-indent:2em'),'正文段落须有两个汉字的首行缩进');
assert.ok(dataStyleSource.includes('.kb-structured-desc+.kb-structured-desc{margin-top:10px}'),'连续段落之间应有清晰间距');

assert.equal(flattenedMix.id,'fraction-mix-flatten-growth');
assert.deepEqual(flattenedMix.items.map(i=>i.title),['一、题型识别','二、拉平增长率的数学原理','三、考场计算','四、知识关联','五、延伸应用'],'7.5只包含五个正文部分');
assert.deepEqual(flattenedMix.items[0].table.rows,[['整体（进出口）','680.7亿元','80.3%'],['部分1（出口）','584.7亿元','86.9%'],['部分2（进口）','整体－出口','待求']]);
const principle75=flattenedMix.items[1].subitems;
assert.deepEqual(principle75.map(x=>x.title),['1. 修正增长率的来源','2. 拉平后为什么可以直接计算基期比']);
const steps75=flattenedMix.items[2].subitems;
assert.deepEqual(steps75.map(x=>x.title),['第一步：拉平增长率','第二步：补正整体现期量','第三步：计算基期比','第四步：根据分式距离比求进口增长率']);
assert.deepEqual(flattenedMix.items[3].table.rows,[['第5课：乘积增长率','推导修正增长率公式'],['第6课：拉平增长率','统一增长倍数，获得基期比'],['第7课：分式混合','根据基期比确定距离比，求未知增长率']]);
assert.ok(flattenedMix.items.every(x=>x.workedExamples===undefined&&x.caution===undefined),'7.5不建立例题卡或新数学边界');
assert.ok(!JSON.stringify(flattenedMix).includes('不是')&&!JSON.stringify(flattenedMix).includes('而是'),'7.5使用简洁教材语言');
assert.deepEqual(lesson07.questionIds,["data-2019-telecom-revenue-increase-under-1000","data-2017-a-province-telecom-postal-total-growth-range","data-2022-s-city-primary-secondary-fdi-growth-range","data-2021-feb-utility-model-patent-grant-growth"],'第7课关联四道正式课后习题，原教材例题不入习题库');
const trueImportRate=(680.7-584.7)/(680.7/1.803-584.7/1.869)-1;
assert.ok(Math.abs(trueImportRate-.4839)<.002,'准确核对示例答案C');
assert.ok(flattenedMix.items[0].list.items[1].includes("现期比估算基期比可能产生较大误差"),"推导及速算路径需保留：现期比估算基期比可能产生较大误差");
assert.ok(principle75[0].formula.includes("B(1+r_1)(1+r_{\\text{补}})&=B(1+r_2)"),"推导及速算路径需保留：B(1+r_1)(1+r_{\\text{补}})&=B(1+r_2)");
assert.ok(principle75[0].formula.includes("(1+r_1)(1+r_{\\text{补}})&=1+r_2"),"推导及速算路径需保留：(1+r_1)(1+r_{\\text{补}})&=1+r_2");
assert.ok(principle75[0].formula.includes("r_{\\text{补}}(1+r_1)&=r_2-r_1"),"推导及速算路径需保留：r_{\\text{补}}(1+r_1)&=r_2-r_1");
assert.ok(principle75[0].formula.includes("\\frac{r_2-r_1}{1+r_1}"),"推导及速算路径需保留：\\frac{r_2-r_1}{1+r_1}");
assert.ok(principle75[1].formula.includes("(A+B)\\times1.803"),"推导及速算路径需保留：(A+B)\\times1.803");
assert.ok(principle75[1].formula.includes("A\\times1.869"),"推导及速算路径需保留：A\\times1.869");
assert.ok(principle75[1].formula.includes("(A+B)\\times1.869-A\\times1.869"),"推导及速算路径需保留：(A+B)\\times1.869-A\\times1.869");
assert.ok(principle75[1].formula.includes("\\frac{B\\times1.869}{A\\times1.869}"),"推导及速算路径需保留：\\frac{B\\times1.869}{A\\times1.869}");
assert.ok(principle75[1].formula.includes("\\boxed{\\frac BA}"),"推导及速算路径需保留：\\boxed{\\frac BA}");
assert.ok(steps75[0].formula.includes("\\frac{86.9\\%-80.3\\%}{1+80.3\\%}"),"推导及速算路径需保留：\\frac{86.9\\%-80.3\\%}{1+80.3\\%}");
assert.ok(steps75[0].formula.includes("\\frac{86\\%-80\\%}{1.8}"),"推导及速算路径需保留：\\frac{86\\%-80\\%}{1.8}");
assert.ok(steps75[0].formula.includes("\\approx3.3\\%"),"推导及速算路径需保留：\\approx3.3\\%");
assert.ok(steps75[1].formula.includes("680\\times(1+3\\%)\\approx700"),"推导及速算路径需保留：680\\times(1+3\\%)\\approx700");
assert.ok(steps75[2].formula.includes("(700-584)/584"),"推导及速算路径需保留：(700-584)/584");
assert.ok(steps75[2].formula.includes("\\frac15"),"推导及速算路径需保留：\\frac15");
assert.ok(steps75[3].formula.includes("\\frac{86\\%-80\\%}{80\\%-r}\\approx\\frac15"),"推导及速算路径需保留：\\frac{86\\%-80\\%}{80\\%-r}\\approx\\frac15");
assert.ok(steps75[3].formula.includes("80\\%-30\\%"),"推导及速算路径需保留：80\\%-30\\%");
assert.ok(steps75[3].keyPoint.includes("选择C（48%）"),"推导及速算路径需保留：选择C（48%）");

const applications75=flattenedMix.items[4];
assert.equal(applications75.title,'五、延伸应用','两道应用题统一归属第五部分');
assert.deepEqual(applications75.subitems.map(s=>s.title),['（一）多个对象的基期排名','（二）累计量拉平求基期环比','（三）拉平增长率求基期差'],'三个应用均为第五部分内的并列小节');
const applicationsRenderer=require('../src/knowledge/knowledge-renderer.js').create({safe:String,rich:String,isData:()=>true});
const applicationsHtml=applicationsRenderer.structuredKnowledgeHtml({contentSections:[{id:'applications-render-test',title:'延伸应用',items:[applications75]}]});
for(const application of applications75.subitems){
 assert.ok(applicationsHtml.includes('<h5>'+application.title+'</h5>'),'两层子节必须能正常显示：'+application.title);
 for(const step of application.subitems||[])assert.ok(applicationsHtml.includes('<h6>'+step.title+'</h6>'),'每个应用中的计算步骤继续显示：'+step.title);
}
assert.ok(!applicationsHtml.includes('data-figure-number'),'图形推理编号不得影响资料分析');
assert.ok(catalogSource.includes('...(sub.subitems||[]).flatMap(step=>'),'各应用内的步骤能被搜索到');
assert.ok(dataStyleSource.includes('.kb-structured-substeps>.kb-structured-subitem'),'两层内容有独立排版');
const ranking75=applications75.subitems[0];
assert.equal(ranking75.title,'（一）多个对象的基期排名','多对象排名属于第五部分的第一小节');
assert.ok(ranking75.description.includes('2022年，全国规模以上文化及相关产业企业')&&ranking75.description.includes('D. 文化辅助生产和中介服务'),'保留题目与正确选项');
assert.deepEqual(ranking75.subitems.map(s=>s.title),['第一步：排除明显较小的三个行业','第二步：排除最大的内容创作生产','第三步：拉平增长率，比较剩余五个行业','第四步：确定排名'],'保留用户排除、拉平、排序顺序');
assert.ok(ranking75.subitems[0].description.includes('文化投资运营')&&ranking75.subitems[0].description.includes('文化娱乐休闲服务')&&ranking75.subitems[0].description.includes('文化装备生产'),'先排除的三个小行业不得遗漏');
assert.ok(ranking75.subitems[1].description.includes('内容创作生产')&&ranking75.subitems[1].description.includes('第三'),'排除最大的内容创作生产，剩余第三即原第四');
assert.ok(ranking75.subitems[2].description.includes('15.5%')&&ranking75.subitems[2].description.includes('约15%'),'按新闻信息服务约15%的增速近似拉平');
assert.deepEqual(ranking75.subitems[2].table.headers,['行业','现期量（亿元）','同比增速','拉平后的粗算值（亿元）']);
assert.deepEqual(ranking75.subitems[2].table.rows,[["新闻信息服务","17243","15.5%","17243（不补正）"],["创意设计服务","21249","8.7%","21249×(1+6%)≈22500"],["文化传播渠道","14797","11.9%","14797×(1+3%)≈15200"],["文化辅助生产和中介服务","15468","0.4%","15468×(1+15%)≈18000"],["文化消费终端生产","23787","3.3%","23787×(1+11%)≈26400"]],'保留五个行业速算数字；最后一项按11%修正孤立笔误');
assert.ok(ranking75.subitems[3].description.includes('第三位是文化辅助生产和中介服务')&&ranking75.subitems[3].description.includes('选D'),'最终选项D与排名对应');
assert.ok(catalogSource.includes('...(sub.table?[sub.table.title'),'内层数据表须加入站内搜索索引');
assert.ok(ranking75.workedExamples===undefined,'新增方法写入7.5知识正文，不另设例题卡');
const ranks75=[['新闻信息服务',17243,15.5],['内容创作生产',28262,10.7],['创意设计服务',21249,8.7],['文化传播渠道',14797,11.9],['文化投资运营',669,24.4],['文化娱乐休闲服务',1758,63.2],['文化辅助生产和中介服务',15468,.4],['文化装备生产',6282,-2.6],['文化消费终端生产',23787,3.3]].map(([name,value,rate])=>({name,base:value/(1+rate/100)})).sort((a,b)=>b.base-a.base);
assert.equal(ranks75[3].name,'文化辅助生产和中介服务','按原表全部9个行业的基期值独立校验第四名');
assert.ok(Math.abs(23787*1.11-26400)<20,'11%补正得到约26400');

const quarterMix=applications75.subitems[1];
assert.equal(quarterMix.title,'（二）累计量拉平求基期环比','累计量拉平属于第五部分的第二小节');
assert.ok(quarterMix.description.includes('2022年第四季度')&&quarterMix.description.includes('A. 0.4%')&&quarterMix.description.includes('D. 4.9%'),'题干和四个选项应保留');
assert.deepEqual(quarterMix.table.headers,['2023年累计时间','累计工业用电量（亿千瓦时）','累计同比增速']);
assert.deepEqual(quarterMix.table.rows,[['1—6月','1036.2','3.6%'],['1—9月','1566.2','3.6%'],['1—12月','2122.4','4.8%']],'保留用户提供的三组累计量及同比');
assert.deepEqual(quarterMix.subitems.map(s=>s.title),['第一步：拉平累计同比增速','第二步：累计量相减，构造季度量','第三步：计算2022年第四季度环比增速','原理：增长倍数统一后，季度量比等于基期比'],'保留原计算三步与数学推导');
assert.ok(quarterMix.subitems[0].description.includes('将12月的4.8%拉平至3.6%'),'选择拉平目标必须与用户思路一致');
assert.ok(quarterMix.subitems[0].formula.includes(String.raw`\frac{4.8\%-3.6\%}{1+4.8\%}`),'下调累计增速使用现期修正率');
assert.ok(quarterMix.subitems[0].formula.includes(String.raw`2122.4\times(1-1.15\%)`)&&quarterMix.subitems[0].formula.includes(String.raw`\approx2098`),'修正后的12月累计量约2098');
assert.ok(quarterMix.subitems[1].formula.includes('2098-1566=532')&&quarterMix.subitems[1].formula.includes('1566-1036=530'),'按累计量相减得到季度量');
assert.ok(quarterMix.subitems[2].formula.includes(String.raw`532/530-1`)&&quarterMix.subitems[2].formula.includes(String.raw`2/530`)&&quarterMix.subitems[2].formula.includes(String.raw`0.4\%`),'速算顺序532/530-1=2/530≈0.4%');
assert.ok(quarterMix.subitems[2].keyPoint.includes('选择A（0.4%）'),'最终答案A');
assert.ok(quarterMix.subitems[3].formula.includes(String.raw`1.036(C-B)`)&&quarterMix.subitems[3].formula.includes(String.raw`1.036(B-A)`)&&quarterMix.subitems[3].formula.includes(String.raw`\frac{C-B}{B-A}`),'同一增长倍数可还原2022年季度比');
assert.ok(!quarterMix.workedExamples&&!quarterMix.caution,'新内容为独立知识正文，不新增例题卡和条件');
assert.deepEqual(lesson07.questionIds,["data-2019-telecom-revenue-increase-under-1000","data-2017-a-province-telecom-postal-total-growth-range","data-2022-s-city-primary-secondary-fdi-growth-range","data-2021-feb-utility-model-patent-grant-growth"],'第7课关联四道正式课后习题，原教材例题不入习题库');
const q4Leveled=2122.4*1.036/1.048-1566.2;
const q3Leveled=1566.2-1036.2;
assert.ok(Math.abs((q4Leveled/q3Leveled-1)-.0036)<.0004,'按真实累计同比独立核算约0.36%选A');

const baseDiff75=applications75.subitems[2];
assert.equal(baseDiff75.title,'（三）拉平增长率求基期差','新增第三个并列应用');
for(const token of ['2019年7月','3289万吨','13.4%','579万吨','18736万吨','同比增长7%','2018年','A. 14221万吨','B. 14610万吨','C. 15447万吨','D. 15836万吨'])assert.ok(baseDiff75.description.includes(token),'题目材料及选项保留：'+token);
assert.deepEqual(baseDiff75.subitems.map(s=>s.title),['第一步：列出基期差，选择拉平方向','第二步：计算补正增长率，退还3289','第三步：求基期差并判断选项'],'严格保留用户选择补退方向的解题顺序');
assert.ok(baseDiff75.subitems[0].description.includes('修正较小的3289'),'选择修正较小现期量');
assert.ok(baseDiff75.subitems[0].formula.includes(String.raw`\frac{18736}{1+7\%}-\frac{3289}{1+13.4\%}`),'基期差由两个原始基期量相减');
assert.ok(baseDiff75.subitems[0].formula.includes(String.raw`\frac{18736-3289/(1+r_{\text{补}})}{1+7\%}`),'退还3289后统一除以1.07');
assert.ok(baseDiff75.subitems[1].formula.includes(String.raw`\frac{13.4\%-7\%}{1+7\%}`),'沿用第6课修正率公式');
assert.ok(baseDiff75.subitems[1].formula.includes(String.raw`3289-3289\times6\%`)&&baseDiff75.subitems[1].formula.includes(String.raw`\approx3100`),'用户口述近似计算后退还3289约3100');
assert.ok(baseDiff75.subitems[2].formula.includes(String.raw`(18736-3100)/1.07`)&&baseDiff75.subitems[2].formula.includes(String.raw`\approx14600`),'基期差速算不遗漏最后除以1.07');
assert.ok(baseDiff75.subitems[2].keyPoint.includes('B（14610万吨）'),'选择B');
assert.ok(!baseDiff75.workedExamples&&!baseDiff75.caution,'与前两应用同为知识正文');
const exactBaseDiff75=18736/1.07-3289/1.134;
assert.ok(Math.abs(exactBaseDiff75-14610)<.3,'原始数据独立核算约14610万吨');
assert.ok(baseDiff75.subitems.every(step=>applicationsHtml.includes('<h6>'+step.title+'</h6>')),'第三应用的三个步骤仍可显示');

const lesson06=courseTopics.find(t=>t.id==='data-topic-course-06-flatten-growth');
assert.equal(lesson06.mindmapImage,'assets/data-analysis/lesson-06-flatten-growth-mindmap.svg','第6课思维导图应放在原有知识节前');
const mapAssetPath=path.join(root,lesson06.mindmapImage);
assert.ok(fs.existsSync(mapAssetPath),'第6课思维导图文件必须在仓库中');
const mindmapSvg=fs.readFileSync(mapAssetPath,'utf8');
assert.ok(mindmapSvg.startsWith('<svg ')&&mindmapSvg.includes('</svg>'),'思维导图必须是可浏览的完整SVG图片');
for(const heading of ['基期比','基期比较','增量比较','基期和差','先除后补','先补后除','做题'])
 assert.ok(mindmapSvg.includes(heading),'导图缺少主干或方法：'+heading);
assert.ok(htmlSource.includes('class="kb-lesson-mindmap"'),'课程标题下应该显示导图');
assert.ok(htmlSource.includes("+'</h2>'+mindmapHtml+summaryHtml"),'导图必须放在第6课标题和既有简介之间');
assert.ok(dataStyleSource.includes('.kb-lesson-mindmap{'),'导图需要响应式缩放');
assert.ok(!mindmapSvg.includes('<script'),'SVG必须保持静态不包含脚本');

assert.ok(lesson06,'第6课知识ID保持稳定');
assert.equal(lesson06.title,'第6课 · 拉平增长率');
assert.deepEqual(lesson06.questionIds,['data-2008-autumn-grain-share-of-total','data-2016-may-imported-drug-mom-growth','data-2022-q4-iron-ore-monthly-mom-trend','data-2012-jiangsu-export-regions-base-comparison','data-2020-industrial-enterprise-profit-smallest-by-type','data-2019-city-congestion-highest-from-2020','data-2019-tier-one-city-congestion-ranking-from-2020','data-2016-s-city-processing-vs-special-customs-mobile-export-multiple','data-2021-s-city-wholesale-retail-vs-accommodation-increase-multiple','data-2020-g-province-import-commodity-unit-price-decline','data-2019-express-nonlocal-vs-intracity-base-ratio','data-2008-industrial-new-product-sales-share','data-2016-migrant-worker-industry-income-increment-max','data-2019-guangdong-west-mountain-science-funding-increment-ratio','data-2020-dec-urban-rural-retail-increment-ratio','data-2022-local-outgoing-migrant-worker-increment-multiple'],'第6课应包含基期比较正式习题');
assert.equal(lesson06.patterns,undefined,'第6课必须采用结构化课程而非扁平规则列表');
assert.deepEqual(lesson06.contentSections.map(x=>x.id),['flatten-growth-basics','flatten-growth-base-comparison','flatten-growth-increment-comparison','flatten-growth-base-sum-difference'],'原前三节合并成一级基期比，其余三节顺延');
assert.deepEqual(lesson06.contentSections.map(x=>x.title),['基期比','基期比较','增量比较','基期和差']);
const baseRatioSection=lesson06.contentSections[0];
assert.deepEqual(baseRatioSection.subtopics.map(s=>s.id),['flatten-growth-basics-intro','flatten-growth-correction','flatten-growth-calculation-order'],'原三个步骤独立保留为子知识点');
assert.deepEqual(baseRatioSection.subtopics.map(s=>s.title),['适用场景与第一步｜平均数增长率','第二步｜给增长率较低的一方补正','计算顺序｜先除后补 / 先补后除']);
assert.equal(baseRatioSection.id,'flatten-growth-basics','第一节稳定ID保留');
assert.ok(baseRatioSection.subtopics[1].legacySection&&baseRatioSection.subtopics[2].legacySection,'原第二、三节链接仍应访问新的子知识点');
const [flattenBasics,flattenCorrection,flattenOrder]=baseRatioSection.subtopics;
assert.deepEqual(flattenBasics.items.map(x=>x.title),['计算平均数增长率']);
assert.ok(flattenBasics.items[0].formula.includes('r_1-r_2')&&flattenBasics.items[0].formula.includes('1+r_2'),'第一步沿用原平均数增长率公式');
assert.deepEqual(flattenCorrection.items.map(x=>x.title),['r₁＞r₂｜分母增长率较低，补正分母','r₁＜r₂｜分子增长率较低，补正分子']);
const flattenDen=flattenCorrection.items[0],flattenNum=flattenCorrection.items[1];
assert.ok(flattenDen.formula.includes(String.raw`\frac{1}{1+\dfrac{r_1-r_2}{1+r_2}}`),'r1>r2时按截图用正差补分母');
assert.ok(flattenNum.formula.includes(String.raw`\left(1+\frac{r_2-r_1}{1+r_1}\right)`),'r1<r2时按截图用正差补分子');
assert.ok(flattenCorrection.description.includes('较低')&&flattenCorrection.description.includes('为正'),'保持补正增速低的一方和大减小的核心要点');
assert.ok(baseRatioSection.subtopics.every(group=>(group.items||[]).every(item=>item.example===undefined&&item.workedExamples===undefined)),'既有第6课四节不应新增未授权教材例题');
for(const [a,b,r1,r2] of [[200,100,0.2,0.05],[200,100,0.03,0.18]]){
  const base=(a/(1+r1))/(b/(1+r2));
  const flattened=r1>r2?(a/b)/(1+(r1-r2)/(1+r2)):(a/b)*(1+(r2-r1)/(1+r1));
  assert.ok(Math.abs(base-flattened)<1e-12,'两支拉平增长率公式必须精确等价');
}
// flattenOrder is the original calculation-order subsection, retained under base ratio.
assert.ok(flattenOrder,'第6课新增计算顺序必须保留在既有课程');
assert.equal(flattenOrder.flowchart.first.title,'第一步：比较 r₁ 与 r₂');
assert.ok(flattenOrder.flowchart.first.detail.includes('谁的增长率低'));
assert.ok(flattenOrder.flowchart.decision.title.includes('A/B 是否好算'));
assert.deepEqual(flattenOrder.flowchart.branches.map(b=>b.title),['先除后补','先补后除']);
assert.deepEqual(flattenOrder.flowchart.branches.map(b=>b.condition),['好算','不好算']);
assert.deepEqual(flattenOrder.items.map(item=>item.title),['方法一｜先除后补（现期比好算）','方法二｜先补后除（现期比不好算）']);
assert.equal(flattenOrder.tip.title,'TIP｜如何选择计算顺序','新TIP须归属第6课计算顺序');
assert.deepEqual(flattenOrder.tip.points.map(p=>p.label),['先除后补','先补后除'],'TIP必须保留两项选择依据');
assert.ok(flattenOrder.tip.points[0].description.includes('凑整')&&flattenOrder.tip.points[0].description.includes('倍数关系')&&flattenOrder.tip.points[0].description.includes('A/B'),'先除后补：凑整或倍数关系明显');
for(const s of ['10%','25%','33%','百化分']){
 assert.ok(flattenOrder.tip.points[1].description.includes(s),'先补后除应保留用户列举的比例：'+s);
}
assert.equal(lesson06.contentSections.length,4,'四大节依次为基期比、基期比较、增量比较和基期和差');

assert.deepEqual(flattenOrder.items.map(item=>item.subitems.length),[2,3]);
const [beforeDivide,afterDivide]=flattenOrder.items;
assert.ok(beforeDivide.subitems[0].formula.includes('underbrace')&&beforeDivide.subitems[0].formula.includes('r_2-r_1')&&beforeDivide.subitems[0].formula.includes('1+r_1'),'先除后补：分子补正');
assert.ok(beforeDivide.subitems[1].formula.includes('r_1-r_2')&&beforeDivide.subitems[1].formula.includes('1+r_2'),'先除后补：分母补正');
assert.ok(afterDivide.subitems[0].formula.includes('先补正分子')&&afterDivide.subitems[0].formula.includes('r_2-r_1'),'先补后除：先补正分子');
assert.ok(afterDivide.subitems[2].formula.includes('先补正分母')&&afterDivide.subitems[2].formula.includes('r_1-r_2'),'先补后除：先补正分母');
assert.ok(baseRatioSection.subtopics.every(group=>(group.items||[]).every(item=>item.example===undefined&&item.workedExamples===undefined)),'既有第6课四节不应引入额外练习');
for(const [A,B,r1,r2] of [[1200,310,0.08,0.14],[1200,310,0.21,0.09]]){
 const baseline=(A/(1+r1))/(B/(1+r2));
 const firstDivide=r1<r2?(A/B)*(1+(r2-r1)/(1+r1)):(A/B)/(1+(r1-r2)/(1+r2));
 const firstCorrect=r1<r2?A*(1+(r2-r1)/(1+r1))/B:A/(B*(1+(r1-r2)/(1+r2)));
 assert.ok(Math.abs(firstDivide-baseline)<1e-12&&Math.abs(firstCorrect-baseline)<1e-12,'两种运算顺序同值，补正方向保持一致');
}
const lesson6ExampleFirst=afterDivide.subitems[0].workedExamples;
const lesson6ExampleSecond=beforeDivide.subitems[1].workedExamples;
assert.equal(lesson6ExampleFirst?.length,1,'先补后除必须有用户指定例题');
assert.equal(lesson6ExampleSecond?.length,1,'先除后补必须有用户指定例题');
assert.equal(lesson6ExampleFirst[0].title,'例题1｜先补正分子，再做除法');
assert.equal(lesson6ExampleSecond[0].title,'例题2｜先计算现期比，再补正分母');
assert.ok(lesson6ExampleFirst[0].formula.includes('7358')&&lesson6ExampleFirst[0].formula.includes('3909')&&lesson6ExampleFirst[0].formula.includes('7700')&&lesson6ExampleFirst[0].formula.includes('5.8'),'第1例必须保留先补分子与再除分母的顺序');
assert.ok(lesson6ExampleSecond[0].formula.includes('1027')&&lesson6ExampleSecond[0].formula.includes('7475')&&lesson6ExampleSecond[0].formula.includes('7500')&&lesson6ExampleSecond[0].formula.includes('13.7')&&lesson6ExampleSecond[0].formula.includes('1+5'),'第2例必须先除现期比再补分母');
assert.ok(!lesson6ExampleSecond[0].formula.includes('13.3'),'1027/7500应约为13.7%');
const moveFactorSubitem=afterDivide.subitems[1];
assert.equal(moveFactorSubitem.title,'r₁＜r₂｜分子补正不便时，改为分母退还凑整');
assert.ok(moveFactorSubitem.description.includes('分母退还')&&moveFactorSubitem.description.includes('凑整'),'新技巧归属于先补后除的分子补正特例');
assert.ok(moveFactorSubitem.formula.includes(String.raw`\frac{A}{\dfrac{B}{1+r_{\text{补}}}}`),'补正倍数移入分母的代数变形准确');
assert.equal(moveFactorSubitem.workedExamples?.length,1,'2022年一季度城镇农村收入比只能加入一条教材例题');
const householdWorkedExample=moveFactorSubitem.workedExamples[0];
for(const s of ['14388','6131','4.0','6.1','2022年一季度','A.2.78','B.2.54','C.2.39','D.2.35'])
 assert.ok(householdWorkedExample.description.includes(s)||householdWorkedExample.formula.includes(s),'例题原始数据或选项缺失：'+s);
assert.ok(householdWorkedExample.formula.includes(String.raw`\frac{6.1\%-4.0\%}{1+4.0\%}`),'先计算平均数补正增长率约2%');
assert.ok(householdWorkedExample.formula.includes(String.raw`\frac{14388(1+2\%)}{6131}`),'明确原本的分子补正式');
assert.ok(householdWorkedExample.formula.includes(String.raw`\frac{14388}{\dfrac{6131}{1+2\%}}`),'将分子补正移入分母退还2%');
assert.ok(householdWorkedExample.formula.includes(String.raw`\frac{14388}{6000}`)&&householdWorkedExample.formula.includes('2.4'),'用6000整除得近似2.4');
assert.ok(householdWorkedExample.formula.includes('C项（2.39）'),'教材例题答案选C');
assert.ok(!lesson06.questionIds.includes('data-2022-urban-rural-income-base-ratio'),'教材例题不得放入正式题库');
const directIncomeRatio=(14388/1.04)/(6131/1.061);
const movedIncomeRatio=14388/(6131/(1+(0.061-0.04)/(1.04)));
assert.ok(Math.abs(directIncomeRatio-movedIncomeRatio)<1e-12,'补正倍数移入分母的公式与真实基期比相等');
assert.ok(directIncomeRatio>2.39&&directIncomeRatio<2.40,'基期比与C选项一致');
const allLesson6Examples=[...baseRatioSection.subtopics,...lesson06.contentSections.slice(1)].flatMap(g=>(g.items||[]).flatMap(i=>[...(i.workedExamples||[]),...(i.subitems||[]).flatMap(s=>s.workedExamples||[])]));
assert.equal(allLesson6Examples.length,5,'原有四个教材例题及新增移项凑整例题均属于知识体系，不新增习题');
assert.ok(Math.abs((7358/1.109)/(3909/1.167)-2)<.03,'第一例基期比约2');
assert.ok(Math.abs((1027/1.293)/(7475/1.237)-.13)<.003,'第二例基期比约13%');
assert.ok(Math.abs(1027/7500*100-13.7)<.1,'第二例乘数近似可保留小数精度');
const baseCompareSection=lesson06.contentSections[1];
assert.equal(baseCompareSection.id,'flatten-growth-base-comparison','第四节基期比较保持在第6课内');
assert.equal(baseCompareSection.title,'基期比较');
assert.deepEqual(baseCompareSection.items.map(x=>x.title),['现期大小与增速大小不同边｜直接判断','现期大小与增速大小同边｜补正后直接除法，与1比较']);
assert.ok(baseCompareSection.items[0].formula.includes('A>B')&&baseCompareSection.items[0].formula.includes('r_A<r_B'),'不同边直接比较现期大且增速小的量');
assert.ok(baseCompareSection.items[1].formula.includes(String.raw`\frac{A}{B(1+r_{\text{补}})}`),'同边直接算A除以补正后的分母B');
assert.ok(baseCompareSection.items[1].formula.includes(String.raw`\frac{r_A-r_B}{1+r_B}`),'按之前拉平增长率公式计算分母补正率');
assert.ok(baseCompareSection.items[1].formula.includes('R>1')&&baseCompareSection.items[1].formula.includes('R<1'),'只判断补正后商与1的大小');
assert.ok(baseCompareSection.items[1].keyPoint.includes('直接计算')&&baseCompareSection.items[1].keyPoint.includes('相对于1'),'严格保留补正后做除法再比较1的实际操作');
assert.ok(baseCompareSection.items.every(x=>!x.workedExamples&&!x.example),'未提供教材例题，不得编造');
for(const [A,B,rA,rB] of [[130,100,.03,.11],[130,100,.6,.03],[130,100,.1,.05]]){
 const baseA=A/(1+rA),baseB=B/(1+rB);
 if(rA<rB)assert.ok(baseA>baseB,'现期大、增速小对应基期大');
 else{
  const correctionRate=(rA-rB)/(1+rB);
  const flattenedRatio=A/(B*(1+correctionRate));
  assert.equal(Math.sign(baseA-baseB),Math.sign(flattenedRatio-1),'同边：先补正分母，再看商与1的大小');
 }
}
const incrementComparisonSection=lesson06.contentSections[2];
assert.equal(incrementComparisonSection.id,'flatten-growth-increment-comparison','第五节需归入原第6课');
assert.equal(incrementComparisonSection.title,'增量比较');
assert.deepEqual(incrementComparisonSection.items.map(x=>x.title),['方法一｜分别计算增长量','方法二｜基期比 × 增长率之比'],'仅有用户教授的两种比较路径');
assert.equal(incrementComparisonSection.itemsTitle,'增量倍数比较','既有两种方法归属于增量倍数比较');
assert.equal(incrementComparisonSection.subtopics?.length,1,'增量大小比较应为第五节内的子知识点，而非第六节');
const sizeCompareSubtopic=incrementComparisonSection.subtopics[0];
assert.equal(sizeCompareSubtopic.id,'increment-size-comparison');
assert.equal(sizeCompareSubtopic.title,'增量大小比较');
assert.deepEqual(sizeCompareSubtopic.items.map(x=>x.title),['方法一｜现期与增速同边：大大则大','方法二｜现期与增速不同边：比较基期比与增速比']);
assert.ok(sizeCompareSubtopic.items[0].description.includes('正增长'),'同边判断应明确适用正增长');
assert.ok(sizeCompareSubtopic.items[0].formula.includes(String.raw`\dfrac1{r_1}+1`),'同边大大则大的增长量公式需正确呈现');
assert.ok(sizeCompareSubtopic.items[1].formula.includes(String.raw`\frac{r_2}{r_1}`)&&sizeCompareSubtopic.items[1].formula.includes(String.raw`\frac AB`),'不同边先比较现期比与增速比');
assert.ok(sizeCompareSubtopic.items[1].keyPoint.includes('补正分子'),'r1<r2必须补正分子A，不能反向补分母');
assert.ok(sizeCompareSubtopic.items[1].formula.includes(String.raw`\frac{r_2-r_1}{1+r_1}`),'不同边修正差额应使用r2-r1以及1+r1');
assert.ok(sizeCompareSubtopic.items[1].formula.includes('R>1')&&sizeCompareSubtopic.items[1].formula.includes('R<1'),'最终只需判断增量比是否大于1');
assert.ok(sizeCompareSubtopic.items.every(item=>!item.workedExamples&&!item.example),'用户未给增量大小题的数字例题，不得编造');
assert.equal(lesson06.contentSections[2].subtopics.length,1,'增量大小比较仍应是第五节的子知识点，不另建节');
for(const [A,B,r1,r2] of [[150,100,.3,.1],[130,100,.15,.25],[140,100,.2,.29]]){
  const growthA=A*r1/(1+r1),growthB=B*r2/(1+r2);
  if(r1>r2){assert.ok(growthA>growthB,'同边正增长大大则大');continue;}
  const rawRatio=A/B,rateRatio=r2/r1;
  const correction=1+(r2-r1)/(1+r1);
  const sizeRatio=rawRatio*correction/rateRatio;
  assert.equal(Math.sign(sizeRatio-1),Math.sign(growthA-growthB),'不同边补分子后比较结果必须等价于实际增长量');
}

assert.ok(incrementComparisonSection.items[0].description.includes('化除为乘')&&incrementComparisonSection.items[0].description.includes('份数法'),'直接速算应复用已有知识');
assert.ok(incrementComparisonSection.items[1].formula.includes(String.raw`\frac{x}{y}`)&&incrementComparisonSection.items[1].formula.includes(String.raw`\frac{r_1}{r_2}`),'增量比必须拆为基期比乘增长率之比');
assert.ok(incrementComparisonSection.items[1].formula.includes(String.raw`\dfrac{r_1-r_2}{1+r_2}`),'基期比使用此前的分母拉平补正');
assert.equal(incrementComparisonSection.items[0].workedExamples?.length,1,'方法一应收录用户提供的预算支出份数法例题');
const budgetExample=incrementComparisonSection.items[0].workedExamples?.[0];
assert.ok(budgetExample&&budgetExample.title.includes('教育支出同比增量'),'预算支出例题必须归入方法一');
assert.ok(budgetExample.description.includes('6.03亿元')&&budgetExample.description.includes('2.28亿元'),'教材例题必须有原题相关金额与单位');
assert.ok(budgetExample.description.includes('51.7%')&&budgetExample.description.includes('14.4%'),'教材例题必须保留原题两项增长率');
for(const s of ['A. 4倍','B. 7倍','C. 10倍','D. 14倍'])assert.ok(budgetExample.description.includes(s),'教材例题保留原选项：'+s);
for(const s of [String.raw`\frac12`,String.raw`\frac17`,String.raw`\frac{6.03}{3}`,String.raw`\frac{2.28}{8}`,String.raw`\frac{2}{0.28}`])
 assert.ok(budgetExample.formula.includes(s),'教材例题必须沿用用户份数法顺序：'+s);
assert.ok(budgetExample.formula.includes('7.1')&&budgetExample.formula.includes('最接近B'),'份数法求比值应选B');
assert.ok(budgetExample.note.includes('增长率较大')&&budgetExample.note.includes('百化分'),'保留例题强调的大增速接近百化分适用条件');
assert.ok(incrementComparisonSection.items[0].description.includes('化除为乘')&&incrementComparisonSection.items[0].description.includes('份数法'),'方法一兼顾小增速化除为乘与较大增速份数法');
const educationGrowth=6.03*.517/(1+.517),medicalGrowth=2.28*.144/(1+.144);
assert.ok(Math.abs(educationGrowth/medicalGrowth-7.16)<.02,'原题实际增长量倍数约7.16，符合B选项');
const incrementExample=incrementComparisonSection.items[1].workedExamples?.[0];
assert.ok(incrementExample,'方法二必须有用户给出的真实教材例题');
for(const s of ['41.96','28.63','18.77','9.91','1.5','2.75','1.47','1.89','8.1','2.57'])
 assert.ok(incrementExample.formula.includes(s),'教材例题数值缺失：'+s);
assert.equal(lesson06.questionIds.length,16,'第6课正式习题共16道');
const deltaA=41.96*.1877/(1+.1877),deltaB=28.63*.0991/(1+.0991);
const ratioViaFlatten=((41.96/28.63)/(1+(.1877-.0991)/(1+.0991)))*(.1877/.0991);
assert.ok(Math.abs(deltaA/deltaB-ratioViaFlatten)<1e-12,'拉平后基期比乘增速比须等于原增长量之比');
assert.ok(Math.abs(deltaA/deltaB-2.57)<.01,'较高精度算得增长量比约2.57');
const baseSumDifferenceSection=lesson06.contentSections[3];
assert.equal(baseSumDifferenceSection.id,'flatten-growth-base-sum-difference');
assert.equal(baseSumDifferenceSection.title,'基期和差');
assert.ok(baseSumDifferenceSection.description.includes('增长量是否方便直接计算'),'两条计算路径以增长量是否容易算为分界');
assert.deepEqual(baseSumDifferenceSection.items.map(x=>x.title),['增长量容易计算｜现期和差减去增长量和差','r₁＞r₂｜补正B，再计算基期差','r₂＞r₁｜补正A，再计算基期差']);
const easyIncrementBase=baseSumDifferenceSection.items[0];
assert.ok(easyIncrementBase.description.includes('a、b专指增长量'),'新公式变量不得和旧基期a、b混淆');
assert.ok(easyIncrementBase.formula.includes(String.raw`(A-B)-(a-b)`),'基期差应为现期差减增量差');
assert.ok(easyIncrementBase.formula.includes(String.raw`(A+B)-(a+b)`),'基期和应为现期和减增量和');
assert.ok(easyIncrementBase.keyPoint.includes('代表增量'),'新方法需明确小写a、b含义');
assert.equal(easyIncrementBase.workedExamples,undefined,'不得自编教材例题');
const highR1=baseSumDifferenceSection.items[1],highR2=baseSumDifferenceSection.items[2];
assert.ok(highR1.formula.includes(String.raw`\frac{A-B\left(1+\dfrac{r_1-r_2}{1+r_2}\right)}{1+r_1}`),'r1>r2时须补正B并统一除以1+r1');
assert.ok(highR2.formula.includes(String.raw`\frac{A\left(1+\dfrac{r_2-r_1}{1+r_1}\right)-B}{1+r_2}`),'r2>r1时须补正A并统一除以1+r2');
assert.ok(highR1.keyPoint.includes('补正B本身')&&highR2.keyPoint.includes('补正A本身'),'两个方向都直接补正低增速现期量');
assert.ok(baseSumDifferenceSection.tip.points[0].description.includes('加法'),'题型涉及基期和，应说明沿用同一补正顺序');
assert.ok(baseSumDifferenceSection.items.every(x=>!x.workedExamples&&!x.example),'用户没有提供数值例题，不得编造');
for(const [A,B,r1,r2] of [[280,160,.3,.1],[280,160,.06,.23],[160,280,.18,.05]]){
 const increaseA=A*r1/(1+r1),increaseB=B*r2/(1+r2);
 const directDifference=(A-B)-(increaseA-increaseB);
 const directSum=(A+B)-(increaseA+increaseB);
 assert.ok(Math.abs(directDifference-(A/(1+r1)-B/(1+r2)))<1e-12,'现期差扣增长量差须得到基期差');
 assert.ok(Math.abs(directSum-(A/(1+r1)+B/(1+r2)))<1e-12,'现期和扣增长量和须得到基期和');
 const baseline=A/(1+r1)-B/(1+r2);
 const fixed=r1>r2?(A-B*(1+(r1-r2)/(1+r2)))/(1+r1):
  (A*(1+(r2-r1)/(1+r1))-B)/(1+r2);
 assert.ok(Math.abs(baseline-fixed)<1e-12,'两个增速大小情形的基期差拉平公式应精确等价');
 const sum=A/(1+r1)+B/(1+r2);
 const fixedSum=r1>r2?(A+B*(1+(r1-r2)/(1+r2)))/(1+r1):
  (A*(1+(r2-r1)/(1+r1))+B)/(1+r2);
 assert.ok(Math.abs(sum-fixedSum)<1e-12,'基期求和只改变统一分子里的加减号');
}
const lesson05=courseTopics.find(t=>t.id==='data-topic-course-05-growth-decomposition');
assert.ok(lesson05,'第5课稳定知识ID必须保留');
assert.equal(lesson05.title,'第5课 · 增速的累积与拆分');
assert.deepEqual(lesson05.contentSections.map(s=>s.title),['增长率累积· 乘积增长率/间隔增长率','增速的拆分','快速计算'],'第5课应严格保留三个并列部分');
assert.ok(lesson05.contentSections[0].description.includes('一回事'));
assert.deepEqual(lesson05.contentSections[0].items.map(x=>x.title),['给出两段增长率','给出两段倍数']);
assert.ok(lesson05.contentSections[0].items[0].formula.includes('r_1+r_2+r_1r_2'),'两段增长率公式必须包含乘积项');
assert.ok(lesson05.contentSections[0].items[0].caution.includes('估算'),'交叉乘积一般估算');
assert.ok(lesson05.contentSections[0].items[1].formula.includes('r_1\\times r_2-1'),'给两段倍数时增长率须减去1');
const growthSplit=lesson05.contentSections[1];
assert.equal(growthSplit.id,'growth-rate-decomposition','拆分节须有稳定ID');
assert.equal(growthSplit.items.length,1,'用户只讲了一种拆分条件');
assert.ok(growthSplit.description.includes('累计增长率')&&growthSplit.description.includes('r₂'),'保持用户变量定义');
assert.ok(growthSplit.items[0].formula.includes('\\frac{r_1-r_2}{1+r_2}'),'拆分公式分子必须为r1-r2，分母必须为1+r2');
const growthQuick=lesson05.contentSections[2];
assert.equal(growthQuick.id,'growth-quick-calculation');
assert.deepEqual(growthQuick.items.map(i=>i.title),['两段增长率同正或同负','交叉乘积的小数点位次','增速拆分的快速计算','同比增速速判环比增速的跨年变化']);
assert.ok(growthQuick.items[0].description.includes('同正或同负')&&growthQuick.items[0].description.includes('更大'),'必须保留同正负时增长率高于两项之和');
assert.ok(growthQuick.items[1].description.includes('去掉百分号')&&growthQuick.items[1].description.includes('除以100'),'按数字计算交叉乘积，最后除以100');
assert.ok(growthQuick.items[1].formula.includes('\\frac{r_1\\times r_2}{100}'),'检查百分数前数字的乘积位次');
assert.ok(growthQuick.items[1].example.includes('2.08\\times6.45')&&growthQuick.items[1].example.includes('8.66416'),'用户提供的2013、2014年增长率示例必须保留');
assert.ok(Math.abs(2.08+6.45+2.08*6.45/100-8.66416)<1e-10,'两年复合增长率必须计算准确');
const splitQuick=growthQuick.items[2];
assert.ok(splitQuick.description.includes('类比为“现期量”')&&splitQuick.description.includes('把 r₂ 视为“增长率”'),'增速拆分应类比现期量与增长率');
assert.ok(splitQuick.formula.includes('\\underbrace{r_1-r_2}')&&splitQuick.formula.includes('\\underbrace{r_2}'),'原拆分公式中的类比对象要对应准确');
assert.ok(splitQuick.caution.includes('|r₂|≤10%：化除为乘'),'小增速按绝对值10%以内归入化除为乘');
assert.ok(splitQuick.caution.includes('接近常用百化分增速：份数思想'),'较大增速接近常用分数用份数思想');
assert.ok(splitQuick.caution.includes('不接近常用百化分增速：放缩估算'),'其他较大增速用放缩估算');
assert.ok(splitQuick.caution.includes('绝对值较大的负增长率'),'大幅负增长避免份数法');
assert.equal(splitQuick.example,undefined,'不得自编示例或新题');
const yoyToMom=growthQuick.items[3];
assert.ok(yoyToMom.description.includes('当月的同比增长率')&&yoyToMom.description.includes('上月的同比增长率'),'区分当月与上月同比率');
assert.ok(yoyToMom.formula.includes('\\frac{1+a}{1+b}'),'同比增长率必须转成同比倍数后相除');

assert.ok(yoyToMom.formula.includes(String.raw`(\text{26年5月}/\text{26年4月})`)&&
 yoyToMom.formula.includes(String.raw`(\text{25年5月}/\text{25年4月})`),
 '先将两年环比倍数写为左右横排的比值');
assert.ok(yoyToMom.formula.includes(String.raw`(\text{26年5月}/\text{25年5月})`)&&
 yoyToMom.formula.includes(String.raw`(\text{26年4月}/\text{25年4月})`),
 '再直接重组为两个月的同比倍数，不使用层叠的复合分式');
assert.equal((yoyToMom.formula.match(/\\frac/g)||[]).length,1,
 '最终结果才采用分数线，推导过程须保持横向斜杠');

assert.ok(yoyToMom.formula.includes('26年5月环比倍数')&&yoyToMom.formula.includes('25年5月环比倍数'),'示例左边必须是两年5月环比倍数之比');
for(const word of ['同比增速a＞上月同比增速b','同比降低','同比不变','不代表今年当月环比增速高于或低于今年上月环比增速','不代表环比增速一定为正'])
  assert.ok(yoyToMom.caution.includes(word),'速判应保留条件和比较对象：'+word);
assert.equal(yoyToMom.example,undefined,'不得新增未提供的数字例题');

const aprilJExample=yoyToMom.workedExamples?.[0];
assert.ok(aprilJExample&&yoyToMom.workedExamples.length===1,'第5课环比跨年比较只增加用户指定的一道教材例题');
assert.ok(aprilJExample.title.includes('2020年4月J省发电量环比增速'),'例题题目要与讲义一致');
assert.ok(aprilJExample.description.includes('是否快于上年同期'),'保留用户原问法');
assert.equal(aprilJExample.materialImage,'assets/data-analysis/lesson-05-j-province-2020-cumulative-power-chart.svg');
const aprilJChart=fs.readFileSync(path.join(root,aprilJExample.materialImage),'utf8');
assert.ok(aprilJChart.startsWith('<svg')&&aprilJChart.includes('</svg>')&&!aprilJChart.includes('<script'),
 '完整教材图表须是安全的静态SVG');
const jLabels=['1-2月','1-3月','1-4月','1-5月','1-6月','1-7月','1-8月','1-9月','1-10月','1-11月','1-12月'];
const jVolumes=[155.4,228.6,299.8,376.8,450.8,534.1,612,690.9,765.8,852.8,944.7];
const jGrowth=[2.5,0.2,0.7,2.8,3.1,3.8,3.6,5.3,5.5,6.2,5.9];
for(let i=0;i<jLabels.length;i++){
 assert.ok(aprilJChart.includes(jLabels[i]+'累计发电量'+jVolumes[i]+'亿千瓦时'),
  '图表须保留完整累计发电量：'+jLabels[i]);
 assert.ok(aprilJChart.includes(jLabels[i]+'同比增长率'+jGrowth[i]+'%'),
  '图表须保留完整同比增速：'+jLabels[i]);
}
assert.ok(aprilJExample.formula.includes('1～3月累计增速0.2%')&&
 aprilJExample.formula.includes('1～4月累计增速0.7%'),
 '4月单月增速由1～3月0.2%升至1～4月0.7%推得大于0.7%');
assert.ok(aprilJExample.formula.includes('1～2月累计增速2.5%')&&
 aprilJExample.formula.includes('1～3月累计增速0.2%'),
 '3月单月增速由1～2月2.5%降至1～3月0.2%推得小于0.2%');
assert.ok(aprilJExample.formula.includes(String.raw`\boxed{\text{20年4月环比倍数}>\text{19年4月环比倍数}}`),
 '按用户的同比倍数对比路线得出最终结论');
assert.ok(rendererSource.includes('class="kb-example-material"')&&rendererSource.includes('ex.materialImage'),
 '教材例题须展示图表材料而不是只有题目文字');
assert.ok(dataStyleSource.includes('.kb-example-material img{display:block;width:100%;height:auto'),
 '手机与iPad教材图表必须按可用宽度缩放');

const prevMay=120,prevApr=100,curMay=144,curApr=110;
assert.ok(Math.abs((curMay/curApr)/(prevMay/prevApr)-(1+0.2)/(1+0.1))<1e-12,'环比倍数跨年比值公式应正确');
assert.deepEqual(lesson05.questionIds,['data-2018-tea-export-value-growth-rate','data-2012-surveying-services-2006-multiple','data-2018-social-retail-sales-2015-multiple','data-2016-national-cotton-yield-per-area-growth','data-2020-real-estate-development-funding-2019-increase','data-2016-may-imported-drug-mom-growth','data-2022-q4-iron-ore-monthly-mom-trend','data-2012-cultural-industry-per-worker-output-decline','data-2012-private-college-average-books-increase-multiple'],'第5课关联九道正式习题，包含跨年环比趋势比较');
assert.equal(lesson05.patterns,undefined,'第5课不得变成扁平规则列表');
const teaMaterial=materials.find(m=>m.id==='data-material-2013-2018-tea-export-quantity-price');
const teaQuestion=questions.find(q=>q.id==='data-2018-tea-export-value-growth-rate');
assert.ok(teaMaterial&&teaQuestion,'茶叶出口总额增长率习题和完整材料必须存在');
assert.equal(teaMaterial.blocks.length,2,'原文与六年出口量均价数据须完整保留');
assert.equal(teaMaterial.blocks[0].type,'paragraph');
assert.match(teaMaterial.blocks[0].text,/585.6万吨/);
assert.match(teaMaterial.blocks[0].text,/17.89亿美元/);
assert.match(teaMaterial.blocks[0].text,/36.5万吨/);
assert.equal(teaMaterial.blocks[1].type,'table');
assert.equal(teaMaterial.blocks[1].rows.length,6,'原图六年数据应完整记录');
assert.deepEqual(teaMaterial.blocks[1].rows[4],['2017年','35.5','4.5']);
assert.deepEqual(teaMaterial.blocks[1].rows[5],['2018年','36.5','4.9']);
assert.equal(teaQuestion.answer,'A');
assert.deepEqual(teaQuestion.options,['12%','16%','20%','24%']);
assert.equal(teaQuestion.knowledgeNodeId,'compound-interval-growth');
assert.equal(teaQuestion.rule,undefined,'不编造新规律');
assert.equal(teaQuestion.materialId,teaMaterial.id);
assert.equal(teaQuestion.analysis.formulaTitle,'方法一 · 乘积增长率估算');
assert.equal(teaQuestion.analysis.quickTitle,'方法二 · 增长率范围速判');
assert.ok(teaQuestion.analysis.formula.includes('\\frac4{45}')&&teaQuestion.analysis.formula.includes('45\\times9\\%'),'方法一的均价增速必须展示如何估算');
assert.ok(teaQuestion.analysis.formula.includes('\\frac{2.8\\times9}{100}')&&teaQuestion.analysis.formula.includes('12.05'),'方法一应保留交叉项位次和结果');
assert.ok(teaQuestion.analysis.quick.includes('2.8\\%\\times10\\%=0.28\\%'),'方法二必须保留用户的上界判断');
assert.ok(teaQuestion.analysis.quick.includes('13.08')&&teaQuestion.analysis.quick.includes('16%'),'方法二排除较大选项');
assert.ok(!teaQuestion.analysis.quick.includes('8.9'),'方法二只用10%范围速判');
assert.ok(Math.abs(((4.9/4.5)*(1.028)-1)*100-11.94)<0.05,'原图四舍五入数据应接近12%');
assert.match(DA.explanationHtml(teaQuestion),/方法一 · 乘积增长率估算/);
assert.match(DA.explanationHtml(teaQuestion),/方法二 · 增长率范围速判/);
const mappingMaterial=materials.find(m=>m.id==='data-material-2007-2012-surveying-services-value-growth');
const mappingQuestion=questions.find(q=>q.id==='data-2012-surveying-services-2006-multiple');
assert.ok(mappingMaterial&&mappingQuestion,'2007—2012年测绘服务总值习题和完整材料必须存在');
assert.equal(mappingMaterial.blocks.length,1);
assert.equal(mappingMaterial.blocks[0].type,'table');
assert.equal(mappingMaterial.blocks[0].rows.length,6,'原图2007—2012年六组数据必须完整保留');
assert.deepEqual(mappingMaterial.blocks[0].columns,['年份','测绘服务总值（亿元）','同比增速（%）']);
assert.deepEqual(mappingMaterial.blocks[0].rows[0],['2007年','30.93','11.0']);
assert.deepEqual(mappingMaterial.blocks[0].rows[5],['2012年','74.92','15.6']);
assert.equal(mappingQuestion.answer,'C');
assert.deepEqual(mappingQuestion.options,['2.2','2.4','2.7','3.3']);
assert.equal(mappingQuestion.knowledgeNodeId,'compound-interval-growth');
assert.equal(mappingQuestion.type,'倍数');
assert.equal(mappingQuestion.rule,undefined,'不能额外自编方法');
assert.equal(mappingQuestion.materialId,mappingMaterial.id);
assert.ok(mappingQuestion.analysis.formula.includes('1+11.0\\%')&&mappingQuestion.analysis.formula.includes('1.11'),'2007年同比倍数正确');
assert.ok(mappingQuestion.analysis.formula.includes('\\frac{75}{31}')&&mappingQuestion.analysis.formula.includes('\\frac{72}{30}'),'必须保留用户指定的除法放缩');
assert.ok(mappingQuestion.analysis.quick.includes('2.4\\times1.11')&&mappingQuestion.analysis.quick.includes('2.664'),'两段倍数的计算必须准确');
assert.ok(mappingQuestion.analysis.quick.includes('2.7'),'选择C');
assert.ok(!mappingQuestion.analysis.quick.includes('+1'),'倍数不再额外加1');
assert.ok(Math.abs(2.4*1.11-2.664)<1e-12,'倍数乘积要准确');
assert.ok(Math.abs((74.92/30.93)*1.11-2.69)<0.02,'真实数据对应约2.69倍');
assert.match(DA.explanationHtml(mappingQuestion),/除法放缩/);
assert.match(DA.explanationHtml(mappingQuestion),/两段倍数直接相乘/);
assert.equal(mappingQuestion.analysis.trap,'','本题无独立题目易错点时保持为空');
assert.doesNotMatch(DA.explanationHtml(mappingQuestion),/易错点|2\.62|笔误/,'个人打字笔误不能展示成题目易错点');
const scaling=courseTopics.find(t=>t.id==='data-topic-course-03-scaling');
assert.ok(scaling,'放缩运算知识点 ID 必须保持稳定');
assert.deepEqual(scaling.contentSections.map(s=>s.title),['加减法放缩','除法放缩','乘法放缩'],'第3课必须按运算类别划分');
assert.deepEqual(scaling.contentSections.map(s=>s.items.length),[3,6,3],'第3课保持三类运算，新加入乘法量级判断');
assert.ok(!scaling.patterns,'第3课不再采用按录入顺序堆积的规则列表');
const addSub=scaling.contentSections[0],division=scaling.contentSections[1],multiplication=scaling.contentSections[2];
assert.deepEqual(addSub.items.map(item=>item.title),['加法｜有借有还','平均数｜削峰填谷','减法｜公平对待']);
const averageMethod=addSub.items.find(item=>item.title==='平均数｜削峰填谷');
assert.equal(averageMethod.example,undefined,'禁止把未由用户提供的60000基准示例混入知识体系');
assert.ok(averageMethod.formula.includes('偏差之和'),'保留用户确认的基准数与偏差方法');
assert.ok(scaling.questionIds.includes('data-2015-2016-micro-service-quarterly-average'),'用户给出的平均数题须保留在正式习题集内');
const fraction=division.items.find(item=>item.title.includes('百化分')).table;
assert.ok(fraction?.headers?.length===4,'百化分速查表需在除法部分展示为四列');
assert.equal(fraction.rows.length,6,'百化分速查表条目不完整');
const fractionMethod=division.items.find(item=>item.title==='百化分｜常用分数对照');
assert.equal(fractionMethod.workedExamples?.length,1,'百化分例题应内嵌在原方法下，不增加平级知识');
const fractionExample=fractionMethod.workedExamples[0];
assert.ok(fractionExample.title.includes('27007.4')&&fractionExample.title.includes('1.225'),'例题数值必须精确');
assert.ok(fractionExample.formula.includes('\\frac{270}{123}'),'保留270/123心算步骤');
assert.ok(fractionExample.formula.includes('\\text{分母}+2')&&fractionExample.formula.includes('\\text{分子}+5'),'保留先凑分母、分子补偿顺序');
assert.ok(fractionExample.formula.includes('\\frac{275}{125}')&&fractionExample.formula.includes('275\\times8'),'保留百化分乘8步骤');
assert.ok(fractionExample.formula.includes('=2200')&&fractionExample.formula.includes('22000'),'保留有效数字与恢复量级的连续两步');
assert.ok(!fractionExample.note,'删除学生正文中的重复心算纠错旁白');
assert.ok(Math.abs(27007.4/1.225-22046.857142857)<0.01,'真实除法值不符');
const conversionRows=JSON.stringify(fraction.rows);
for(const item of ['0.333','0.125','0.111','0.09','0.aaa','0.667','0.286']) {
 assert.ok(conversionRows.includes(item),'缺失百化分条目：'+item);
}
assert.ok(division.items.some(item=>item.title.includes('错位相减')&&item.formula.includes('10')),'缺少乘9错位相减');
assert.ok(division.items.some(item=>item.title.includes('错位相加')&&item.formula.includes('11')),'缺少乘11错位相加');
assert.ok(division.items.some(item=>item.title.includes('错位相加')&&item.caution.includes('0.09')&&item.caution.includes('1/11')),'缺少0.09和1/11近似误差警告');
assert.ok(division.items.some(item=>item.title.includes('精度与量级判断')&&item.example.includes('1170')),'有效数字与量级连续步骤应保留');
assert.ok(multiplication.items.some(item=>item.title.includes('反向')&&item.formula.includes('r^2')),'缺少乘法反向放缩');
assert.ok(multiplication.items.some(item=>item.example&&item.example.includes('8622')&&item.example.includes('9000')),'缺少乘法凑整例题');
const reverse= multiplication.items.find(item=>item.title==='反向近等比例调整');
assert.ok(reverse,'乘法反向放缩方法应保留');
assert.equal(reverse.workedExamples?.length,1,'新例题应归入原有反向放缩方法，不新建同级条目');
const newExample=reverse.workedExamples[0];
assert.ok(newExample.title.includes('561.4')&&newExample.title.includes('45.8%'));
assert.ok(newExample.formula.includes('561.4+15'),'需保留用户的现期向上补偿心算过程');
assert.ok(newExample.formula.includes('576\\times\\frac49'),'须保留576乘4/9的百化分计算');
assert.ok(newExample.formula.includes('=256'),'576×4/9正确结果是256');
assert.ok(!newExample.formula.includes('2534')&&!newExample.formula.includes('2559'),'不得保留错误乘积与补偿');
assert.ok(!newExample.note,'删除学生正文中的旧笔误与额外精度辩护');
assert.deepEqual(scaling.questionIds,['data-2022-g-legal-aid-average-q1','data-2018-q-passenger-average-distance','data-2017-jiangsu-neighbors-unaware-count','data-2015-2016-micro-service-quarterly-average','data-2018-export-cross-border-b2c-growth-rate','data-2020-poverty-alleviated-counties-rural-income-base','data-2021-china-digital-economy-global-share','data-2014-shanghai-stock-turnover-growth-amount','data-2011-urban-rural-income-increment-difference'],'第3课应关联九道正式题');
assert.ok(division.items.some(item=>item.title==='精度与量级判断'&&item.example.includes('连续两个步骤')),'应保留有效数字、量级判断连续两步');
assert.equal(materials.length,53,'材料共53份');
assert.equal(questions.length,54,'正式习题共54道');
const povertyMaterial=materials.find(m=>m.id==='data-material-2021-poverty-alleviated-counties-rural-income');
const povertyQuestion=questions.find(q=>q.id==='data-2020-poverty-alleviated-counties-rural-income-base');
assert.ok(povertyMaterial&&povertyQuestion,'脱贫县人均收入基期量习题与材料必须存在');
assert.equal(povertyMaterial.blocks.length,1,'不应保存题目原图');
assert.equal(povertyMaterial.blocks[0].type,'paragraph');
assert.match(povertyMaterial.blocks[0].text,/14051元/);
assert.match(povertyMaterial.blocks[0].text,/11.6%/);
assert.match(povertyMaterial.blocks[0].text,/1.1个百分点/);
assert.deepEqual(povertyQuestion.options,['12450','12483','12591','12638']);
assert.equal(povertyQuestion.answer,'C');
assert.equal(povertyQuestion.knowledgeNodeId,'division');
assert.equal(povertyQuestion.type,'基期量');
assert.equal(povertyQuestion.rule,undefined,'不编造新的通用规则');
assert.equal(povertyQuestion.materialId,povertyMaterial.id);
assert.ok(povertyQuestion.analysis.formula.includes('1116-5'));
assert.ok(povertyQuestion.analysis.formula.includes('1405-6'));
assert.ok(povertyQuestion.analysis.quick.includes('1399-139.9'));
assert.ok(povertyQuestion.analysis.quick.includes('1259.1'));
assert.ok(povertyQuestion.analysis.quick.includes('12591'));
assert.ok(povertyQuestion.analysis.trap.includes('份数法')&&povertyQuestion.analysis.trap.includes('D附近'));
assert.match(DA.explanationHtml(povertyQuestion),/错位相减/);
assert.ok(Math.abs(14051/1.116-12591)<1,'正确选项与原题精确值不符');
assert.ok(Math.abs(10*(1399-139.9)-12591)<1e-8);
const meanMaterial=materials.find(m=>m.id==='data-material-2014q4-2016q4-micro-service-operations');
const meanQuestion=questions.find(q=>q.id==='data-2015-2016-micro-service-quarterly-average');
assert.ok(meanMaterial&&meanQuestion,'2015—2016年平均占比习题和图表必须入库');
assert.equal(meanMaterial.blocks.length,1,'不应上传原截图');
const meanChart=meanMaterial.blocks[0];
assert.equal(meanChart.type,'chart');
assert.equal(meanChart.chartType,'line');
assert.equal(meanChart.yMin,73);
assert.equal(meanChart.yMax,82);
assert.equal(meanChart.data.length,9,'原折线图9个季度均应保留');
assert.deepEqual(meanChart.data.map(d=>d.value),[76.7,79.5,77.2,78.2,76.2,77.9,76.5,81.1,79.5]);
assert.equal(meanQuestion.materialId,meanMaterial.id);
assert.equal(meanQuestion.knowledgeNodeId,'add-sub');
assert.equal(meanQuestion.type,'平均数');
assert.equal(meanQuestion.answer,'B');
assert.deepEqual(meanQuestion.options,['77.2%','78.3%','79.6%','82.8%']);
assert.equal(meanQuestion.rule,undefined,'这道题只按现有知识分类，不生造新规则');
assert.ok(meanQuestion.analysis.formula.includes('6.3')&&meanQuestion.analysis.formula.includes('4.2'));
assert.ok(meanQuestion.analysis.quick.includes('\\frac{6.3-4.2}{8}'),'偏差做差后必须除以8');
assert.ok(meanQuestion.analysis.quick.includes('78.2625'),'结果应为78.2625%');
assert.match(DA.materialHtml(meanMaterial),/da-chart-scroll/);
assert.match(DA.explanationHtml(meanQuestion),/步骤二 · 偏差做差，再除以8个季度/);
const eightValues=meanChart.data.slice(1).map(d=>d.value);
assert.ok(Math.abs(eightValues.reduce((a,b)=>a+b,0)/8-78.2625)<1e-10);
const ecommerceMaterial=materials.find(m=>m.id==='data-material-2017-2018-export-cross-border-ecommerce');
const ecommerceQuestion=questions.find(q=>q.id==='data-2018-export-cross-border-b2c-growth-rate');
assert.ok(ecommerceMaterial&&ecommerceQuestion,'跨境电商乘法放缩习题及材料须入库');
assert.equal(ecommerceMaterial.blocks.length,2,'原图不需要保存');
assert.deepEqual(ecommerceMaterial.blocks[1].rows,[['2017年','6.3','81%'],['2018年','7.1','80.3%']]);
assert.equal(ecommerceQuestion.knowledgeNodeId,'multiplication');
assert.equal(ecommerceQuestion.type,'增长率');
assert.equal(ecommerceQuestion.answer,'B');
assert.deepEqual(ecommerceQuestion.options,['14%','17%','20%','23%']);
assert.equal(ecommerceQuestion.rule,undefined,'不新建未经确认的方法');
assert.ok(ecommerceQuestion.analysis.formula.includes('710\\times197'));
assert.ok(ecommerceQuestion.analysis.formula.includes('700\\times200'));
assert.ok(ecommerceQuestion.analysis.formula.includes('630\\times190'));
assert.ok(ecommerceQuestion.analysis.formula.includes('600\\times200'));
assert.ok(ecommerceQuestion.analysis.quick.includes('\\frac{14-12}{12}'));
assert.ok(ecommerceQuestion.analysis.quick.includes('16.7\\%'));
assert.match(DA.explanationHtml(ecommerceQuestion),/步骤二 · 用两年的B2C规模求增长率/);
const legalQuestion=questions[0];
assert.equal(legalQuestion.id,'data-2022-g-legal-aid-average-q1');
assert.equal(legalQuestion.materialId,'data-material-2022-g-legal-aid-average');
assert.equal(legalQuestion.answer,'A');
assert.equal(legalQuestion.options.length,4);
assert.ok(legalQuestion.analysis.formula.includes('\\frac{218}{200}'),'保留218/200的放缩过程');
assert.ok(legalQuestion.analysis.quick.includes('215.6>213'),'保留与1.1直接比较的过程');
const legalHTML=DA.explanationHtml(legalQuestion);
assert.match(legalHTML,/方法一 · 除法放缩/);
assert.match(legalHTML,/方法二 · 直接和选项比/);
assert.equal((legalHTML.match(/data-da-tex/g)||[]).length,5,'两种方法应显示5段数学公式');
const futureVertical=DA.explanationHtml({...legalQuestion,longDivision:' 1.08\\n196 ) 213\\n<bad>'});
assert.ok(futureVertical.includes('da-long-division'),'竖式渲染入口必须存在');
assert.ok(futureVertical.includes('&lt;bad&gt;'),'竖式内容必须转义为纯文本');
const distance=questions.find(q=>q.id==='data-2018-q-passenger-average-distance');
assert.ok(distance,'2018年Q省平均运输距离题未入库');
assert.equal(distance.materialId,'data-material-2018-q-transport-passenger-distance');
assert.equal(distance.answer,'D');
assert.equal(distance.options[2],'1170公里');
assert.equal(distance.options[3],'117公里');
assert.equal(distance.analysis.formulaTitle,'步骤一 · 除法放缩（先算有效数字）');
assert.equal(distance.analysis.quickTitle,'步骤二 · 看选项，确定量级');
assert.ok(distance.analysis.formula.includes('168\\times7=1176'));
assert.ok(distance.analysis.quick.includes('\\frac{1768}{15}'));
assert.ok(distance.analysis.trap.includes('1176只表示有效数字')&&distance.analysis.trap.includes('判断数量级'));
const distanceMaterial=materials.find(m=>m.id==='data-material-2018-q-transport-passenger-distance');
assert.equal(distanceMaterial.blocks[0].type,'table');
assert.equal(distanceMaterial.blocks[0].rows.length,11);
assert.ok(distanceMaterial.blocks[1].text.includes('1768.2亿人公里'));
assert.ok(DA.materialHtml(distanceMaterial).includes('da-table-scroll'));
assert.match(DA.explanationHtml(distance),/步骤二 · 看选项，确定量级/);
const neighbors=questions.find(q=>q.id==='data-2017-jiangsu-neighbors-unaware-count');
assert.ok(neighbors,'2017江苏邻里关系题应入库');
assert.equal(neighbors.materialId,'data-material-2016-neighbor-relationship-survey');
assert.deepEqual(neighbors.options,['275人','365人','412人','418人']);
assert.equal(neighbors.answer,'D');
assert.equal(neighbors.analysis.formulaTitle,'方法一 · 百化分并修正误差');
assert.equal(neighbors.analysis.quickTitle,'方法二 · 乘法放缩、错位相加');
assert.ok(neighbors.analysis.formula.includes('105\\times4'));
assert.ok(neighbors.analysis.quick.includes('376+37.6'));
assert.ok(neighbors.analysis.quick.includes('413.6+4'));
assert.ok(neighbors.analysis.trap.includes('945→940')&&neighbors.analysis.trap.includes('44.2%→44%'),'误差应归因于两处放缩，而非错位相加本身');
assert.ok(multiplication.items.some(item=>item.formula?.includes('1-r^2')),'乘法等比例误差公式应入知识库');
const neighborHTML=DA.explanationHtml(neighbors);
assert.match(neighborHTML,/方法一 · 百化分并修正误差/);
assert.match(neighborHTML,/方法二 · 乘法放缩、错位相加/);
assert.ok((neighborHTML.match(/data-da-tex/g)||[]).length>=3);
const incomeMaterial=materials.find(m=>m.id==='data-material-2020-national-disposable-income');
const incomeQuestion=questions.find(q=>q.id==='data-2020-national-disposable-income-2019-base');
assert.ok(incomeMaterial&&incomeQuestion,'居民人均可支配收入基期量习题应入库');
assert.equal(incomeMaterial.blocks.length,1,'仅使用文字材料，不上传原题截图');
assert.equal(incomeMaterial.blocks[0].text,'2020年全国居民人均可支配收入32189元，比上年增长4.7%。');
assert.equal(incomeQuestion.materialId,incomeMaterial.id);
assert.deepEqual(incomeQuestion.options,['31527元','30744元','32189元','27540元']);
assert.equal(incomeQuestion.answer,'B');
assert.equal(incomeQuestion.knowledgeNodeId,'division-to-multiplication');
assert.equal(incomeQuestion.type,'基期量');
assert.equal(incomeQuestion.rule,undefined,'不应额外发明规则');
assert.ok(incomeQuestion.analysis.formula.includes('32189\\times4.7\\%'));
assert.ok(incomeQuestion.analysis.formula.includes('32000\\times5\\%'));
assert.ok(incomeQuestion.analysis.quick.includes('32189-1600')&&incomeQuestion.analysis.quick.includes('30589'));
assert.ok(incomeQuestion.analysis.trap.includes('155元'),'必须修正用户对误差量级的口误');
assert.ok(Math.abs(32189/1.047-30744)<0.1,'原题正确选项和基期量数值不符');
assert.ok(Math.abs(1600-(32189-32189/1.047)-155)<0.1,'增长量偏差必须约155元');
assert.match(DA.explanationHtml(incomeQuestion),/步骤二 · 现期减去估算增长量/);
const manufacturerMaterial=materials.find(m=>m.id==='data-material-high-tech-manufacturing-profit-2015');
const manufacturerQuestion=questions.find(q=>q.id==='data-manufacturing-profit-2010-from-high-tech-share');
assert.ok(manufacturerMaterial&&manufacturerQuestion,'高技术制造业利润正式习题及材料必须存在');
assert.equal(manufacturerMaterial.blocks.length,1,'该题应仅保存文字材料，不上传截图');
assert.equal(manufacturerMaterial.blocks[0].type,'paragraph');
assert.match(manufacturerMaterial.blocks[0].text,/7233\.7亿元/);
assert.match(manufacturerMaterial.blocks[0].text,/165\.5%/);
assert.match(manufacturerMaterial.blocks[0].text,/13\.1%/);
assert.match(manufacturerMaterial.blocks[0].text,/0\.5个百分点/);
assert.equal(manufacturerQuestion.knowledgeNodeId,'scaling-fallback');
assert.equal(manufacturerQuestion.type,'基期量与比重');
assert.equal(manufacturerQuestion.answer,'C');
assert.deepEqual(manufacturerQuestion.options,['1.3','1.7','2.2','2.8']);
assert.equal(manufacturerQuestion.rule,undefined,'不应为本题新增用户未讲授的新规则');
assert.ok(manufacturerQuestion.analysis.formula.includes('13.1\\%-0.5\\%'));
assert.ok(manufacturerQuestion.analysis.quick.includes('\\frac{723}{265}'));
assert.ok(manufacturerQuestion.analysis.quick.includes('\\frac{678}{250}'));
assert.ok(manufacturerQuestion.analysis.quick.includes('678\\times4'));
assert.ok(manufacturerQuestion.analysis.quick.includes('2712\\times8'));
assert.ok(manufacturerQuestion.analysis.quick.includes('21696'));
assert.ok(manufacturerQuestion.analysis.quick.includes('2.17'));
assert.match(DA.explanationHtml(manufacturerQuestion),/步骤二、三 · 放缩求基期利润/);
const fullManufacturingProfitInTrillion=(7233.7/2.655/0.126)/10000;
assert.ok(Math.abs(fullManufacturingProfitInTrillion-2.162)<0.002,'正确选项应是2.2万亿元');
assert.equal(678*4,2712);
assert.equal(2712*8,21696);
const cargoMaterial=materials.find(m=>m.id==='data-material-2014-cargo-transport-jan-nov');
const cargoQuestion=questions.find(q=>q.id==='data-2014-civil-aviation-turnover-growth-jan-nov');
assert.ok(cargoMaterial&&cargoQuestion,'民航货物周转量同比增长量习题与资料必须入库');
assert.equal(cargoMaterial.blocks.length,1,'材料只包含结构化统计表');
assert.equal(cargoMaterial.blocks[0].type,'table');
assert.equal(cargoMaterial.blocks[0].rows.length,10,'保留原图10行数据');
assert.deepEqual(cargoMaterial.blocks[0].rows[9],['民航（亿吨公里）','17.6','8.5','168.7','8.8']);
assert.equal(cargoQuestion.knowledgeNodeId,'division-to-multiplication');
assert.equal(cargoQuestion.type,'增长量');
assert.equal(cargoQuestion.answer,'A');
assert.deepEqual(cargoQuestion.options,['13.65','15.21','12.17','20.08']);
assert.equal(cargoQuestion.materialId,cargoMaterial.id);
assert.equal(cargoQuestion.rule,undefined,'不应为习题自创额外知识法则');
assert.ok(cargoQuestion.analysis.formula.includes('160\\times9\\%'));
assert.ok(cargoQuestion.analysis.formula.includes('14.4\\times9\\%'));
assert.ok(cargoQuestion.analysis.formula.includes('1.296'));
assert.ok(cargoQuestion.analysis.formula.includes('13.1\\times(1+4\\%)'));
assert.ok(cargoQuestion.analysis.quick.includes('168\\times8\\%'));
assert.ok(cargoQuestion.analysis.quick.includes('13.44'));
assert.ok(cargoQuestion.analysis.trap.includes('12.96'),'纠正144×9%的笔误');
assert.match(DA.explanationHtml(cargoQuestion),/方法一 · 乘法放缩，算完后修正/);
assert.match(DA.explanationHtml(cargoQuestion),/方法二 · 增长率提前修正/);
assert.ok(Math.abs(168.7*0.088/1.088-13.6456)<0.001,'正确增长量须约13.65');
assert.ok(Math.abs(160*0.09-14.4)<1e-12,'浮点误差不应造成乘法验证失败');
assert.ok(Math.abs(14.4-14.4*0.09-13.104)<1e-12);
assert.equal(168*0.08,13.44);
const chemicalMaterial=materials.find(m=>m.id==='data-material-2021-2022-chemical-api-monthly-output');
const chemicalQuestion=questions.find(q=>q.id==='data-2022-chemical-api-monthly-growth-over-three');
assert.ok(chemicalMaterial&&chemicalQuestion,'化学药品原药同比增长量习题与材料必须存在');
assert.equal(chemicalMaterial.blocks.length,1,'材料应只保存结构化表格');
assert.equal(chemicalMaterial.blocks[0].type,'table');
assert.equal(chemicalMaterial.blocks[0].rows.length,11,'原图11行月度数据要完整保留');
assert.deepEqual(chemicalMaterial.blocks[0].rows[6],['2022年6月','30.6','171.0','18.6','12.6']);
assert.deepEqual(chemicalMaterial.blocks[0].rows[7],['2022年7月','26.9','197.1','13.5','12.9']);
assert.deepEqual(chemicalMaterial.blocks[0].rows[9],['2022年9月','29.3','250.5','12.7','12.8']);
assert.equal(chemicalQuestion.knowledgeNodeId,'parts-method');
assert.equal(chemicalQuestion.type,'增长量比较');
assert.deepEqual(chemicalQuestion.options,['3','4','5','6']);
assert.equal(chemicalQuestion.answer,'B');
assert.equal(chemicalQuestion.materialId,chemicalMaterial.id);
assert.equal(chemicalQuestion.rule,undefined,'不编造通用方法');
assert.ok(chemicalQuestion.analysis.formula.includes('\\frac{26.9}{9}'),'必须保留7月份数法原始计算');
assert.ok(chemicalQuestion.analysis.formula.includes('2.99'),'7月份初估值必须是2.99');
assert.ok(chemicalQuestion.analysis.quick.includes('13.5\\%-12.5\\%'),'增长率近似误差必须是1个百分点');
assert.ok(chemicalQuestion.analysis.quick.includes('2.99\\times(1+8\\%)'),'按用户的近似同比方法修正');
assert.ok(chemicalQuestion.analysis.quick.includes('3.23')&&chemicalQuestion.analysis.quick.includes('4个月'),'7月修正后必须计入4个月');
assert.match(DA.explanationHtml(chemicalQuestion),/增量与增长率近似同比/);
const months2022=chemicalMaterial.blocks[0].rows.slice(3);
const significant=months2022.filter(row=>Number(row[1])*Number(row[3])/100/(1+Number(row[3])/100)>3);
assert.deepEqual(significant.map(row=>row[0]),['2022年5月','2022年6月','2022年7月','2022年9月']);
assert.ok(Math.abs(26.9*0.135/1.135-3.199)<0.002,'7月实际增长量约3.20万吨');
const ruralIncomeMaterial=materials.find(m=>m.id==='data-material-2020-rural-disposable-income-growth');
const ruralIncomeQuestion=questions.find(q=>q.id==='data-2020-rural-income-growth-amount-6p9');
assert.ok(ruralIncomeMaterial&&ruralIncomeQuestion,'2020年农村居民收入增长量题及材料必须入库');
assert.equal(ruralIncomeMaterial.blocks.length,1,'材料为原文段落，不上传截图');
assert.equal(ruralIncomeMaterial.blocks[0].text,'2020年，农村居民人均可支配收入17131元，比上年增长6.9%。');
assert.equal(ruralIncomeQuestion.knowledgeNodeId,'division-to-multiplication');
assert.equal(ruralIncomeQuestion.type,'增长量');
assert.equal(ruralIncomeQuestion.answer,'A');
assert.deepEqual(ruralIncomeQuestion.options,['1106元','1182元','651元','1927元']);
assert.equal(ruralIncomeQuestion.rule,undefined,'不得增编新规则');
assert.ok(ruralIncomeQuestion.analysis.formula.includes('17131\\times6.9\\%'));
assert.ok(ruralIncomeQuestion.analysis.formula.includes('17000\\times7\\%'));
assert.ok(ruralIncomeQuestion.analysis.formula.includes('1190'));
assert.ok(ruralIncomeQuestion.analysis.quick.includes('1190\\times7\\%'));
assert.ok(ruralIncomeQuestion.analysis.quick.includes('83.3'));
assert.ok(ruralIncomeQuestion.analysis.quick.includes('1106.7'));
assert.ok(ruralIncomeQuestion.analysis.trap.includes('乘法放缩')&&ruralIncomeQuestion.analysis.trap.includes('误差修正'));
assert.ok(ruralIncomeQuestion.analysis.trap.includes('1190×7%=83.3'),'两步修正的数值保持准确');
assert.ok(Math.abs(17131*0.069/1.069-1105.87)<0.3,'正确选项A的增长量约1106');
assert.ok(Math.abs(1190-1190*0.07-1106.7)<1e-9,'延后修正计算应为1106.7');
assert.match(DA.explanationHtml(ruralIncomeQuestion),/步骤一 · 乘法放缩/);
assert.match(DA.explanationHtml(ruralIncomeQuestion),/步骤二 · 化除为乘的误差修正/);
const estimation=courseTopics.find(t=>t.id==='data-topic-course-04-estimation');
assert.ok(estimation,'第4课快速估算主题须保持稳定');
assert.deepEqual(estimation.questionIds,['data-2015-hebei-2013-highway-passengers','data-2020-fujian-2018-industrial-profits','data-2020-national-disposable-income-2019-base','data-manufacturing-profit-2010-from-high-tech-share','data-2014-civil-aviation-turnover-growth-jan-nov','data-2022-chemical-api-monthly-growth-over-three','data-2020-rural-income-growth-amount-6p9','data-2017-public-budget-expenditure-increase-over-100','data-2018-c-city-real-estate-investment-growth-amount','data-2014-e-province-gdp-increase-first-half','data-2017-cultural-industry-revenue-growth-amount','data-2023-cultural-industry-highest-revenue-base','data-2024-industrial-enterprise-operating-cost-2023-base']);
assert.deepEqual(estimation.contentSections.map(s=>s.title),['化除为乘','份数思想','放缩法'],'第4课应有三种独立方法');
assert.deepEqual(estimation.contentSections.map(s=>s.items.length),[8,3,2],'第4课应保持方法的内部层级');
assert.equal(estimation.patterns,undefined,'第4课不得重新堆积为扁平规则列表');
assert.equal(estimation.tables,undefined,'速查表必须归入对应的方法');
const conversion=estimation.contentSections[0],parts=estimation.contentSections[1],scalingMethod=estimation.contentSections[2];
assert.equal(estimation.methodComparison.title,'三种快速估算方法对比');
assert.deepEqual(estimation.methodComparison.rows.map(row=>row[0]),['化除为乘','份数思想','放缩法']);
assert.equal(estimation.methodComparison.rows.length,3);
assert.equal(estimation.methodComparison.rows[0][2],'快且准');
assert.equal(estimation.methodComparison.rows[1][3],'精确计算较复杂');
assert.equal(estimation.methodComparison.rows[2][2],'精准');
assert.equal(estimation.methodComparison.rows[2][3],'不够快');
assert.ok(estimation.methodComparison.rows[0][4].includes('正减负增'));
assert.ok(estimation.methodComparison.rows[1][4].includes('近似同比'));
assert.ok(estimation.methodComparison.rows[2][4].includes('分子较整时'));
assert.ok(scalingMethod.items.some(x=>x.description.includes('不够快')));
assert.ok(scalingMethod.items.some(x=>x.description.includes('放缩幅度不要太大')&&x.description.includes('分子比较整')));
assert.ok(conversion.items.some(x=>x.title.includes('正增长')&&x.formula.includes('修正')),'化除为乘应包含正增长修正');
assert.ok(conversion.items.some(x=>x.title.includes('负增长')&&x.formula.includes('1-t')),'化除为乘应包含负增长估算');
assert.ok(conversion.items.some(x=>x.title.includes('修正时机')&&x.formula.includes('16.52')),'保留提前/延后修正口径');
assert.ok(conversion.items.some(x=>x.title.includes('平方速判')&&x.example.includes('49＋40')),'保留正负增长率平方速判');
assert.ok(conversion.items.some(x=>x.title==='先算增长量再反推基期'&&x.formula.includes('185.32')),'河北例题应归入化除为乘');
assert.ok(conversion.items.some(x=>x.title==='提前修正与凑整'&&x.formula.includes('1042.8')),'福建例题应归入化除为乘');
const correction=conversion.items.find(x=>x.table).table;
assert.equal(correction.rows.length,7,'提前修正表应为7行');
for(const x of ['2.04%','3.1%','4.2%','7.5%','−7.4%'])assert.ok(JSON.stringify(correction).includes(x));
const partTable=parts.items.find(x=>x.table).table;
assert.equal(partTable.rows.length,6,'份数思想表应保留左右各6行');
assert.equal(partTable.headers.length,6,'份数思想表应为6列');
assert.deepEqual(partTable.rows.map(row=>row[0]),['50%','33.3%','25.0%','20.0%','16.7%','14.3%']);
assert.deepEqual(partTable.rows.map(row=>row[3]),['12.5%','11.1%','aa.a%','28.6%','40%','66.7%']);
assert.equal(partTable.rows[0][2],'\\(\\frac13\\)');
assert.equal(partTable.rows[1][5],'\\(\\frac1{10}\\)');
assert.equal(partTable.rows[2][4],'\\(\\frac a9\\)');
assert.equal(partTable.rows[2][5],'\\(\\frac{a}{9+a}\\)');
assert.equal(partTable.rows[3][4],'\\(\\frac27\\)');
assert.equal(partTable.rows[3][5],'\\(\\frac29\\)');
assert.ok(parts.items.some(x=>x.title.includes('份数关系')&&x.formula.includes('n+1')),'应保留份数思想核心公式');
const partsApplicability=parts.items.find(x=>x.title==='适用与份数关系');
assert.ok(partsApplicability.keyPoint.includes('绝对值较大的负数')&&partsApplicability.keyPoint.includes('放缩法'),'份数思想须强调大幅负增长避免份数法');
assert.ok(partsApplicability.keyPoint.includes('误差过大'),'须说明大幅负增长的误差风险');
const partsCorrection=parts.items.find(x=>x.title==='份数法修正');
assert.ok(partsCorrection,'份数法修正必须属于份数思想');
assert.ok(partsCorrection.keyPoint.includes('相对估算误差比例'),'误差比例重点说明必须位于份数法修正');
assert.ok(partsCorrection.keyPoint.includes('\\frac{r-t}{t}'),'误差比例公式必须以近似增长率t作为分母');
assert.ok(partsCorrection.keyPoint.includes('不是原增长率'),'必须强调不能除以r');
const rateOriginal=0.135,rateApprox=0.125;
assert.ok(Math.abs((rateOriginal-rateApprox)/rateApprox-0.08)<1e-10,'应以估算增长率为分母校验8%');
assert.deepEqual(partsCorrection.subitems.map(x=>x.title),['方法一｜增量与增长率近似同比','方法二｜事后修正','方法三｜事前修正'],'份数法修正必须按既定顺序保留三种方法');
assert.ok(partsCorrection.subitems[0].formula.includes('\\frac{1+r_2}{1+r_1}'),'方法一必须保留增长量与增长率近似同比的推导');
assert.ok(partsCorrection.subitems[0].example.includes('4.9\\%'),'方法一应区别0.7个百分点和增长量约4.9%的相对补偿');
assert.ok(partsCorrection.subitems[1].formula.includes('15\\%-14.3\\%'),'方法二应使用真实增速与近似增速的0.7个百分点之差');
assert.ok(partsCorrection.subitems[1].example.includes('0.7\\%'),'方法二必须保留用近似基期补算遗漏的增长量');
assert.ok(partsCorrection.subitems[2].description.includes('增长率估大'),'事前修正应先判断增长率是否估大');
assert.ok(partsCorrection.subitems[2].description.includes('现期量'),'事前修正应通过调整现期量来补偿');
assert.ok(partsCorrection.subitems[2].caution.includes('更好算'),'只有调整后便于凑整才优先事前修正');
assert.ok(partsCorrection.subitems[2].caution.includes('事后修正'),'无法凑整时应采用事后修正');
assert.ok(!conversion.items.some(x=>x.title.includes('份数法修正')),'份数法修正不得混入化除为乘');

const hebei=questions.find(q=>q.id==='data-2015-hebei-2013-highway-passengers');
const fujian=questions.find(q=>q.id==='data-2020-fujian-2018-industrial-profits');
assert.ok(hebei&&fujian,'2015河北、2020福建两道例题必须入库');
assert.deepEqual(hebei.options,['184.31','185.16','185.31','186.15']);
assert.deepEqual(fujian.options,['899.3','965.9','1043.1','1066.3']);
assert.equal(hebei.answer,'C');
assert.equal(fujian.answer,'C');
assert.match(hebei.analysis.formula,/5\.33/);
assert.ok(hebei.analysis.quick.includes('5.33')&&hebei.analysis.quick.includes('5.18'));
assert.ok(fujian.analysis.formula.includes('49+40=89'));
assert.ok(fujian.analysis.quick.includes('960\\times8\\%'));
assert.ok(fujian.analysis.quick.includes('1042.8'));
assert.ok(DA.explanationHtml(hebei).includes('data-da-tex'));
assert.ok(DA.explanationHtml(fujian).includes('data-da-tex'));
const fixtures=[{
  id:'data-material-fixture',title:'功能验证：示例材料',year:'2099',exam:'特殊考试出处',
  blocks:[
    {type:'paragraph',text:'2024 年同比增长。'},
    {type:'table',columns:['年份','收入'],rows:[['2023','120'],['2024','150']],caption:'单位：亿元'},
    {type:'chart',chartType:'bar',data:[{label:'2023',value:120},{label:'2024',value:150}]},
    {type:'image',src:'assets/data-analysis/example.webp',alt:'图片示例（仅校验路径）'}
  ]
}];
const fixtureQuestions=[{
  id:'data-fixture-question',materialId:'data-material-fixture',title:'测试题',stem:'根据材料',
  knowledgeNodeId:'fixture-leaf',ask:'2024 年的增长率是多少？',options:['10%','20%','25%','30%'],answer:'C',
  analysis:{identify:'增长率',locate:'2023 和 2024 年',formula:'\\[\\frac{150-120}{120}=25\\%\\]',quick:'30÷120',trap:'分母取基期'},rule:'分母取基期'
}];
const fixtureBook={sections:[{id:'fixture',chapter:'测试',title:'测试',topics:[{
 id:'data-topic-fixture',title:'基础',summary:'基础',questionIds:['data-fixture-question'],contentSections:[{id:'fixture-leaf',title:'增长率'}]
}]}]};
assert.ok(DA.validate(fixtures,fixtureQuestions,fixtureBook,argument.map(x=>x.id)));
const content=DA.materialHtml(fixtures[0]);
assert.doesNotMatch(content,/2099|特殊考试出处/,'Material must hide provenance');
assert.doesNotMatch(content,/<small>/,'No reserved metadata row');
assert.match(content,/da-table-scroll/);
assert.match(content,/da-chart-scroll/);
assert.match(content,/loading="lazy"/);
assert.match(content,/assets\/data-analysis\/example.webp/);
assert.match(DA.explanationHtml(fixtureQuestions[0]),/data-da-tex/);
assert.match(DA.rich('\\(\\frac{a}{b}\\)'),/data-da-tex/);
assert.equal(DA.rich('<img src=x>'),'&lt;img src=x&gt;');
assert.throws(()=>DA.validate([{...fixtures[0],blocks:[{type:'image',src:'data:image/png;base64,abc',alt:'no'}]}],fixtureQuestions,fixtureBook),/图片/);
assert.throws(()=>DA.validate(fixtures,[{...fixtureQuestions[0],materialId:'unknown'}],fixtureBook),/关联无效/);
assert.throws(()=>DA.validate(fixtures,[fixtureQuestions[0],fixtureQuestions[0]],fixtureBook),/关联无效/);
const socialRetail=questions.find(q=>q.id==='data-2018-social-retail-sales-2015-multiple');
const socialRetailMaterial=materials.find(m=>m.id==='data-material-2016-2018-social-retail-sales-monthly-cumulative');
assert.ok(socialRetail&&socialRetailMaterial,'社会消费品零售总额倍数题与材料必须存在');
assert.equal(socialRetail.answer,'C');
assert.deepEqual(socialRetail.options,['1.0','1.2','1.4','1.6']);
assert.equal(socialRetailMaterial.blocks[0].rows.length,6,'保留2016—2018年绝对量及增速六行');
assert.equal(socialRetailMaterial.blocks[0].columns.length,13,'保留2至12月全部11个月');
assert.deepEqual([socialRetailMaterial.blocks[0].rows[1][12],socialRetailMaterial.blocks[0].rows[3][12],socialRetailMaterial.blocks[0].rows[5][12]],['12.0','10.7','10.0']);
assert.equal(lesson05.questionIds.filter(x=>x==='data-2018-social-retail-sales-2015-multiple').length,1,'第5课关联本题一次');
assert.ok(socialRetail.analysis.formula.includes('12')&&socialRetail.analysis.formula.includes('10.7')&&socialRetail.analysis.formula.includes('23.9'),'第一步按两年增长率计算');
assert.ok(socialRetail.analysis.quick.includes('23.9')&&socialRetail.analysis.quick.includes('36.3'),'第二步接续2017/2015增速');
assert.ok(!JSON.stringify(socialRetail.analysis).includes('1.12\\\\times'),'不得自行添加同比倍数相乘方法');
assert.ok(DA.explanationHtml(socialRetail).includes('data-da-tex'));
const cottonQuestion=questions.find(q=>q.id==='data-2016-national-cotton-yield-per-area-growth');
const cottonMaterial=materials.find(m=>m.id==='data-material-2016-national-cotton-output-sowing-area');
assert.ok(cottonQuestion&&cottonMaterial,'棉花单位面积产量题与材料存在');
assert.equal(cottonQuestion.answer,'D');
assert.deepEqual(cottonQuestion.options,['下降6.8%','下降3.9%','上升2.6%','上升7.2%']);
assert.ok(cottonQuestion.analysis.formula.includes('26')&&cottonQuestion.analysis.formula.includes('420'),'棉花题先算分子与分母增长率');
assert.ok(cottonQuestion.analysis.quick.includes('0.89')&&cottonQuestion.analysis.quick.includes('6.7'),'棉花题依用户顺序算平均数增速');
assert.equal(cottonQuestion.important,undefined,'只有房地产题标重点');
assert.ok(DA.explanationHtml(cottonQuestion).includes('data-da-tex'));
const estateQuestion=questions.find(q=>q.id==='data-2020-real-estate-development-funding-2019-increase');
const estateMaterial=materials.find(m=>m.id==='data-material-2021-real-estate-development-funding');
assert.ok(estateQuestion&&estateMaterial,'房地产增长量题与材料存在');
assert.equal(estateQuestion.important,true,'房地产题必须重点标记');
assert.deepEqual(estateQuestion.options,['3456.7','11563.7','14399.8','22506.8']);
assert.equal(estateQuestion.answer,'C');
assert.ok(estateQuestion.analysis.formula.includes('8.4')&&estateQuestion.analysis.formula.includes('1.042'),'先算2020年同比8%');
assert.ok(estateQuestion.analysis.quick.includes('16088')&&estateQuestion.analysis.quick.includes('16214'),'借用2021年的值再做反向比例修正');
assert.ok(DA.explanationHtml(estateQuestion).includes('data-da-tex'));
assert.ok(Math.abs((201132/1.126)*((1.126/1.042)-1)-14399.8)<1,'房地产题真实增量与正确选项相符');
const autumnGrainQuestion=questions.find(q=>q.id==='data-2008-autumn-grain-share-of-total');
const autumnGrainMaterial=materials.find(m=>m.id==='data-material-2009-grain-output-summer-autumn');
assert.ok(autumnGrainQuestion&&autumnGrainMaterial,'秋粮基期比重习题及完整材料均已收录');
assert.equal(autumnGrainQuestion.knowledgeNodeId,'flatten-growth-basics');
assert.equal(autumnGrainQuestion.answer,'D');
assert.deepEqual(autumnGrainQuestion.options,['53.4%','53.1%','52.5%','52.2%']);
assert.equal(autumnGrainMaterial.blocks.length,1);
assert.equal(autumnGrainMaterial.blocks[0].type,'paragraph');
for(const s of ['4316.3万吨','1.3%','2047.7万吨','0.6%','2268.6万吨','1.9%'])
 assert.ok(autumnGrainMaterial.blocks[0].text.includes(s),'材料数值缺失: '+s);
assert.deepEqual(lesson06.questionIds,['data-2008-autumn-grain-share-of-total','data-2016-may-imported-drug-mom-growth','data-2022-q4-iron-ore-monthly-mom-trend','data-2012-jiangsu-export-regions-base-comparison','data-2020-industrial-enterprise-profit-smallest-by-type','data-2019-city-congestion-highest-from-2020','data-2019-tier-one-city-congestion-ranking-from-2020','data-2016-s-city-processing-vs-special-customs-mobile-export-multiple','data-2021-s-city-wholesale-retail-vs-accommodation-increase-multiple','data-2020-g-province-import-commodity-unit-price-decline','data-2019-express-nonlocal-vs-intracity-base-ratio','data-2008-industrial-new-product-sales-share','data-2016-migrant-worker-industry-income-increment-max','data-2019-guangdong-west-mountain-science-funding-increment-ratio','data-2020-dec-urban-rural-retail-increment-ratio','data-2022-local-outgoing-migrant-worker-increment-multiple']);
assert.ok(autumnGrainQuestion.analysis.formula.includes('432\\times1\\%')&&autumnGrainQuestion.analysis.formula.includes('4346'),'先估1%确定量级、再补正分母');
assert.ok(autumnGrainQuestion.analysis.quick.includes('98\\times52\\%')&&autumnGrainQuestion.analysis.quick.includes('2319')&&autumnGrainQuestion.analysis.quick.includes('579.75'),'按选项比例补正分子、再按乘9错位相减');
assert.ok(DA.explanationHtml(autumnGrainQuestion).includes('data-da-tex'));
assert.ok(Math.abs((2268.6/1.019)/(4316.3/1.013)*100-52.2)<0.06,'2008年秋粮占比须接近52.2%');
assert.ok(scaling.contentSections.find(s=>s.title==='除法放缩').items.find(x=>x.title==='分子补偿').keyPoint.includes('选项'));
assert.ok(!scaling.contentSections.find(s=>s.title==='除法放缩').items.find(x=>x.title==='精度与量级判断').keyPoint,'百分数乘法量级技巧应从除法放缩移出');
assert.equal(autumnGrainQuestion.analysis.formulaTitle,'步骤一、二 · 拉平增长率，补正分母');
assert.match(autumnGrainQuestion.analysis.formula,/432\\times6/,'应保留先算432×6再用1%标杆还原量级的实际心算');
assert.match(autumnGrainQuestion.analysis.formula,/432\\times0\.6\\%&=2\.592/);
assert.match(autumnGrainQuestion.analysis.formula,/小于4\.32/,'1%的作用是判断结果数量级');
assert.match(autumnGrainQuestion.analysis.quickTitle,/步骤三 · 除法放缩/);
assert.match(autumnGrainQuestion.analysis.quick,/4444=4\\times1111/,'先识别4444=4×1111');
assert.match(autumnGrainQuestion.analysis.quick,/1\/1111\\approx9\/10000/,'借1111乘9错位相减');
assert.match(autumnGrainQuestion.analysis.quick,/除法放缩时/,'选项百分比补分子只属于除法放缩');
const smallPctMethod=multiplication.items.find(item=>item.title==='小百分数乘法｜先用1%判断量级');
assert.ok(smallPctMethod,'百分数乘法量级判断应归入乘法章节');
assert.match(smallPctMethod.description,/数量级标杆/);
assert.match(smallPctMethod.formula,/432\\times6/);
assert.ok(division.items.find(x=>x.title==='错位相减｜乘9').keyPoint.includes('1111'),'补充1111对应乘9的原方法入口');
assert.match(division.items.find(x=>x.title==='分子补偿').keyPoint,/为了更方便计算除法/);
const importedDrugQuestion=questions.find(q=>q.id==='data-2016-may-imported-drug-mom-growth');
const importedDrugMaterial=materials.find(m=>m.id==='data-material-2017-2018-imported-drug-amount-yoy');
assert.ok(importedDrugQuestion&&importedDrugMaterial,'跨年环比进口药品题及图表材料均须存在');
assert.equal(importedDrugQuestion.important,true,'这题须标为重点题');
assert.equal(importedDrugQuestion.answer,'C');
assert.deepEqual(importedDrugQuestion.options,['超过100%','在40%～100%之间','在0%～40%之间','低于0%']);
assert.equal(importedDrugMaterial.blocks.length,1);
assert.equal(importedDrugMaterial.blocks[0].type,'table','原图按结构化月度表格保留');
assert.equal(importedDrugMaterial.blocks[0].rows.length,12,'必须保留2017年3月至2018年2月全部12个月数据');
assert.deepEqual(importedDrugMaterial.blocks[0].columns,['月份','进口药品金额（亿美元）','同比增速（%）']);
const importedDrugRows=importedDrugMaterial.blocks[0].rows;
assert.deepEqual(importedDrugRows[1],['2017年4月','18.8','12.2']);
assert.deepEqual(importedDrugRows[2],['2017年5月','27.8','54.5']);
assert.deepEqual(importedDrugRows[4],['2017年7月','19.6','-4.6'],'图中负增长也须完整保留');
assert.deepEqual(importedDrugRows.at(-1),['2018年2月','15.6','1.7']);
assert.equal(lesson05.questionIds.filter(x=>x==='data-2016-may-imported-drug-mom-growth').length,1,'需关联第5课同比增速速判跨年环比');
assert.equal(lesson06.questionIds.filter(x=>x==='data-2016-may-imported-drug-mom-growth').length,1,'需关联第6课拉平增长率');
assert.ok(importedDrugQuestion.analysis.formula.includes('27.8')&&importedDrugQuestion.analysis.formula.includes('18.8')&&importedDrugQuestion.analysis.formula.includes('1.5'),'先计算现期环比倍数');
assert.ok(importedDrugQuestion.analysis.quick.includes('54.5')&&importedDrugQuestion.analysis.quick.includes('12.2')&&importedDrugQuestion.analysis.quick.includes('1.4^{-}')&&importedDrugQuestion.analysis.quick.includes('1.1-1'),'按先除后补、环比倍数减1的计算顺序');
assert.ok(DA.explanationHtml(importedDrugQuestion).includes('data-da-tex'));
const actualCrossYearMom=((27.8/1.545)/(18.8/1.122)-1)*100;
assert.ok(actualCrossYearMom>0&&actualCrossYearMom<40,'原数据对应选项C');
const ironOreQuestion=questions.find(q=>q.id==='data-2022-q4-iron-ore-monthly-mom-trend');
const ironOreMaterial=materials.find(m=>m.id==='data-material-2023-iron-ore-monthly-output-yoy');
assert.ok(ironOreQuestion&&ironOreMaterial,'铁矿石跨年环比趋势题和材料均须完整录入');
assert.equal(ironOreQuestion.answer,'A');
assert.deepEqual(ironOreQuestion.options,['图 A','图 B','图 C','图 D']);
assert.equal(ironOreQuestion.optionImage,'assets/data-analysis/2022-q4-iron-ore-mom-options.webp');
assert.ok(ironOreQuestion.optionImageAlt.includes('四幅原题折线图'));
assert.equal(ironOreMaterial.blocks[0].type,'table');
assert.equal(ironOreMaterial.blocks[0].rows.length,11);
assert.deepEqual(ironOreMaterial.blocks[0].rows.slice(-4),[['9月','8437','-0.9'],['10月','8645','29.8'],['11月','8577','6.6'],['12月','8603','0.4']]);
assert.equal(lesson05.questionIds.filter(x=>x==='data-2022-q4-iron-ore-monthly-mom-trend').length,1);
assert.equal(lesson06.questionIds.filter(x=>x==='data-2022-q4-iron-ore-monthly-mom-trend').length,1);
assert.ok(ironOreQuestion.analysis.formula.includes('8645')&&ironOreQuestion.analysis.formula.includes('8437')&&ironOreQuestion.analysis.formula.includes('8577')&&ironOreQuestion.analysis.formula.includes('8603'),'先看现期环比倍数均约为1');
assert.ok(ironOreQuestion.analysis.quick.includes('23.2')&&ironOreQuestion.analysis.quick.includes('6.2')&&ironOreQuestion.analysis.quick.includes('10月：补正分母'),'保持用户的修正项判断顺序');
assert.ok(DA.explanationHtml(ironOreQuestion).includes('data-da-tex'));
assert.throws(()=>DA.validate(materials,[...questions.filter(q=>q.id!==ironOreQuestion.id),{...ironOreQuestion,optionImage:'data:image/webp;base64,AA'}],book),/选项图片/,'禁止选项图片内联Base64');
const mom2022=[
 (8645/1.298)/(8437/.991),
 (8577/1.066)/(8645/1.298),
 (8603/1.004)/(8577/1.066)
];
assert.ok(mom2022[1]>mom2022[2]&&mom2022[2]>mom2022[0],'10月低、11月高、12月居中，答案应为A');
const jiangsuBaseQuestion=questions.find(q=>q.id==='data-2012-jiangsu-export-regions-base-comparison');
const jiangsuBaseMaterial=materials.find(m=>m.id==='data-material-2013-jiangsu-exports-destinations');
assert.ok(jiangsuBaseQuestion&&jiangsuBaseMaterial,'江苏省基期出口额比较正式习题与材料必须存在');
assert.equal(jiangsuBaseQuestion.knowledgeNodeId,'flatten-growth-base-comparison');
assert.equal(jiangsuBaseQuestion.type,'基期比较');
assert.equal(jiangsuBaseQuestion.answer,'A');
assert.deepEqual(jiangsuBaseQuestion.options,['美国、欧盟、中国香港、日本','美国、欧盟、日本、中国香港','欧盟、美国、中国香港、日本','欧盟、美国、日本、中国香港']);
assert.equal(jiangsuBaseQuestion.important,undefined,'本题未要求标记为重点');
assert.equal(jiangsuBaseMaterial.blocks.length,1);
assert.equal(jiangsuBaseMaterial.blocks[0].type,'paragraph');
for(const s of ['5508.4','0.5%','3288.5','0.1%','2219.9','1.1%','571.2','654.3','312.4','368.3','-9.7%','2.6%','1.3%','9.2%'])
 assert.ok(jiangsuBaseMaterial.blocks[0].text.includes(s),'完整保留材料数据：'+s);
assert.equal(lesson06.questionIds.filter(x=>x==='data-2012-jiangsu-export-regions-base-comparison').length,1,'本题仅关联第6课一次');
assert.ok(jiangsuBaseQuestion.analysis.formula.includes('312')&&jiangsuBaseQuestion.analysis.formula.includes('368')&&jiangsuBaseQuestion.analysis.formula.includes('8\\%'),'先比较日本与中国香港，并补正日本');
assert.ok(jiangsuBaseQuestion.analysis.quick.includes('12.3')&&jiangsuBaseQuestion.analysis.quick.includes('9.7')&&jiangsuBaseQuestion.analysis.quick.includes('13.5'),'欧盟修正率先化除为乘');
assert.ok(jiangsuBaseQuestion.analysis.quick.includes('571}{8}')&&jiangsuBaseQuestion.analysis.quick.includes('71+6=77')&&jiangsuBaseQuestion.analysis.quick.includes('648<654'),'利用八分之一与1%补正欧盟后比较美国');
assert.ok(!jiangsuBaseQuestion.analysis.formula.includes('2012年出口额='),'不得另加基期公式硬算路径');
assert.ok(DA.explanationHtml(jiangsuBaseQuestion).includes('data-da-tex'),'题解公式须可由网页渲染');
const base2012={us:654.3/1.026,eu:571.2/.903,hk:368.3/1.092,jp:312.4/1.013};
assert.ok(base2012.us>base2012.eu&&base2012.eu>base2012.hk&&base2012.hk>base2012.jp,'原题数据应选美国、欧盟、中国香港、日本');
const industryBaseQuestion=questions.find(q=>q.id==='data-2020-industrial-enterprise-profit-smallest-by-type');
const industryBaseMaterial=materials.find(m=>m.id==='data-material-2021-industrial-profit-economic-type');
assert.ok(industryBaseQuestion&&industryBaseMaterial,'工业利润基期比较题目及材料必须存在');
assert.equal(industryBaseQuestion.answer,'A');
assert.equal(industryBaseQuestion.type,'基期比较');
assert.equal(industryBaseQuestion.knowledgeNodeId,'flatten-growth-base-comparison');
assert.deepEqual(industryBaseQuestion.options,['国有控股企业','股份制企业','外商及港澳台商投资企业','私营企业']);
assert.equal(industryBaseMaterial.blocks[0].type,'paragraph');
for(const value of ['87092','34.3%','22770','56.0%','62702','40.2%','22846','21.1%','29150','27.6%'])
 assert.ok(industryBaseMaterial.blocks[0].text.includes(value),'工业利润材料数据缺失：'+value);
assert.match(industryBaseQuestion.analysis.identify,/现期最小、增速最大/,'第一题应使用不同边直接判断');
assert.ok(DA.explanationHtml(industryBaseQuestion).includes('data-da-tex'));
const industryValues=[['A',22770,.56],['B',62702,.402],['C',22846,.211],['D',29150,.276]];
assert.equal(industryValues.map(([option,amount,r])=>[option,amount/(1+r)]).sort((a,b)=>a[1]-b[1])[0][0],'A','工业利润基期最小选A');

const congestionBaseQuestion=questions.find(q=>q.id==='data-2019-city-congestion-highest-from-2020');
const congestionBaseMaterial=materials.find(m=>m.id==='data-material-2020-major-cities-congestion-traffic');
assert.ok(congestionBaseQuestion&&congestionBaseMaterial,'拥堵指数基期比较题目及材料必须存在');
assert.equal(congestionBaseQuestion.answer,'C');
assert.deepEqual(congestionBaseQuestion.options,['北京','上海','重庆','南京']);
assert.equal(congestionBaseMaterial.blocks[0].type,'table');
assert.equal(congestionBaseMaterial.blocks[0].rows.length,19,'保留交通状况完整19个城市的数据');
assert.equal(congestionBaseMaterial.blocks[0].columns.length,7);
for(const row of congestionBaseMaterial.blocks[0].rows)assert.equal(row.length,7,'所有城市行列数一致');
const congestionRows=congestionBaseMaterial.blocks[0].rows;
for(const [city,index,yoy] of [['北京','2.063','1.15'],['上海','1.932','11.08'],['重庆','2.260','4.40'],['南京','1.822','6.84']]){
 const row=congestionRows.find(r=>r[0]===city);
 assert.ok(row&&row[2]===index&&row[3]===yoy,'拥堵指数主要选项数据：'+city);
}
assert.ok(congestionBaseQuestion.analysis.formula.includes('上海')&&congestionBaseQuestion.analysis.formula.includes('南京'),'先用不同边规则排除上海南京');
for(const s of ['3.25','3.2','2.06','2.26','10%'])assert.ok(congestionBaseQuestion.analysis.quick.includes(s),'北京补正与现期10%差距速判：'+s);
assert.ok(!congestionBaseQuestion.analysis.quick.includes('2.129'),'保留用户要求的差距粗估而非补完后精算');
assert.ok(DA.explanationHtml(congestionBaseQuestion).includes('data-da-tex'));
const congestionBaseValues=[['北京',2.063,.0115],['上海',1.932,.1108],['重庆',2.260,.044],['南京',1.822,.0684]];
assert.equal(congestionBaseValues.map(([city,amount,r])=>[city,amount/(1+r)]).sort((a,b)=>b[1]-a[1])[0][0],'重庆','2019年拥堵指数最大是重庆');
assert.equal(lesson06.questionIds.filter(id=>id==='data-2020-industrial-enterprise-profit-smallest-by-type'||id==='data-2019-city-congestion-highest-from-2020').length,2,'两题应各自关联第6课一次');
const cityRankingQuestion=questions.find(q=>q.id==='data-2019-tier-one-city-congestion-ranking-from-2020');
assert.ok(cityRankingQuestion,'一线城市拥堵排序题须存在');
assert.equal(cityRankingQuestion.materialId,'data-material-2020-major-cities-congestion-traffic','新题必须复用第24题同一材料');
assert.equal(cityRankingQuestion.materialId,congestionBaseQuestion.materialId,'第24、25题引用同一份交通状况材料');
assert.equal(materials.filter(m=>m.id==='data-material-2020-major-cities-congestion-traffic').length,1,'共用材料只能存在一份');
assert.equal(materials.filter(m=>m.id===congestionBaseMaterial.id).length,1,'第24和25题共享交通材料，不重复');
assert.equal(cityRankingQuestion.knowledgeNodeId,'flatten-growth-base-comparison');
assert.equal(cityRankingQuestion.type,'基期比较');
assert.equal(cityRankingQuestion.answer,'D');
assert.deepEqual(cityRankingQuestion.options,['北京、上海、广州、深圳','上海、北京、深圳、广州','深圳、北京、上海、广州','北京、广州、上海、深圳']);
assert.equal(lesson06.questionIds.filter(q=>q==='data-2019-tier-one-city-congestion-ranking-from-2020').length,1,'新题关联第6课一次即可');
for(const s of ['北京','广州','上海','深圳'])assert.ok(cityRankingQuestion.analysis.locate.includes(s),'原材料定位须包含四城：'+s);
assert.ok(cityRankingQuestion.analysis.formula.includes('排除B、C'),'首先从北京最大排除B和C');
assert.ok(cityRankingQuestion.analysis.quick.includes('11.08')&&cityRankingQuestion.analysis.quick.includes('8.24')&&cityRankingQuestion.analysis.quick.includes('2.6'),'第二步先补正广州约2.6%');
for(const s of ['1932-1887','45}{1887}','450}{189}','450+25','189+11','475}{200}','2.37'])
 assert.ok(cityRankingQuestion.analysis.quick.includes(s),'保留分子分母同步放缩凑整速算：'+s);
assert.ok(cityRankingQuestion.analysis.quick.indexOf('2.6')<cityRankingQuestion.analysis.quick.indexOf('1932-1887'),'严格先算补正再看两城现期差距');
assert.ok(!cityRankingQuestion.analysis.quick.includes('1.887\\times(1+'),'不用硬算广州补正后的具体拥堵指数');
assert.ok(DA.explanationHtml(cityRankingQuestion).includes('data-da-tex'),'速算公式应正确渲染');
const cityNumbers=[['北京',2.063,.0115],['上海',1.932,.1108],['广州',1.887,.0824],['深圳',1.673,.0461]];
assert.deepEqual(cityNumbers.map(([city,amt,r])=>[city,amt/(1+r)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]),['北京','广州','上海','深圳'],'原题四城基期排序必须为D');
assert.ok((.1108-.0824)/(1+.0824)>(1.932-1.887)/1.887,'广州补正率高于追赶上海所需增幅');
const mobileTradeQ=questions.find(q=>q.id==='data-2016-s-city-processing-vs-special-customs-mobile-export-multiple');
const mobileTradeMaterial=materials.find(m=>m.id==='data-material-2017-s-city-mobile-export-trade-types');
assert.ok(mobileTradeQ&&mobileTradeMaterial,'手机出口基期比题目和材料必须完整录入');
assert.equal(mobileTradeQ.materialId,mobileTradeMaterial.id);
assert.equal(mobileTradeQ.type,'基期比');
assert.equal(mobileTradeQ.knowledgeNodeId,'flatten-growth-basics');
assert.equal(mobileTradeQ.answer,'B','按核对的原始题面，2.6位于B项');
assert.deepEqual(mobileTradeQ.options,['2.1','2.6','2.9','3.5'],'依据完整原题选项录入，不得推测为C');
assert.equal(mobileTradeMaterial.blocks.length,1);
for(const s of ['1.8亿台','22.1%','699.9万台','30.7%','245.2万台','36.6%'])
 assert.ok(mobileTradeMaterial.blocks[0].text.includes(s),'手机出口材料数据缺失：'+s);
assert.ok(mobileTradeQ.analysis.formula.includes(String.raw`\frac{5.9\%}{0.634}`),'大降幅补正时必须保留分母0.634');
assert.ok(mobileTradeQ.analysis.formula.includes('9.3')&&mobileTradeQ.analysis.formula.includes('10'),'修正率精估9.3%再取整为10%速算');
assert.ok(mobileTradeQ.analysis.quick.includes(String.raw`245\times(1+10\%)`),'给现期分母245补正近10%');
assert.ok(mobileTradeQ.analysis.quick.includes(String.raw`\frac{700}{270}`)&&mobileTradeQ.analysis.quick.includes('2.6'),'700/270≈2.6，保留原教法');
assert.ok(DA.explanationHtml(mobileTradeQ).includes('data-da-tex'),'LaTeX公式应正常渲染');
assert.equal(lesson06.questionIds.filter(q=>q==='data-2016-s-city-processing-vs-special-customs-mobile-export-multiple').length,1,'新题只需关联原课程一次');
const mobileRatio=(699.9/(1-.307))/(245.2/(1-.366));
assert.ok(mobileRatio>2.60&&mobileRatio<2.62,'原题确切基期比约2.61，对应2.6');
assert.equal(materials.filter(x=>x.id===mobileTradeMaterial.id).length,1,'手机出口材料唯一，上一组交通题依然共用同一份');
const retailerIncreaseQ=questions.find(q=>q.id==='data-2021-s-city-wholesale-retail-vs-accommodation-increase-multiple');
const retailerIncreaseM=materials.find(m=>m.id==='data-material-2021-s-city-retail-sales-by-sector');
assert.ok(retailerIncreaseQ&&retailerIncreaseM,'第27题与材料均需存在');
assert.equal(retailerIncreaseQ.materialId,retailerIncreaseM.id);
assert.equal(retailerIncreaseQ.knowledgeNodeId,'flatten-growth-increment-comparison');
assert.equal(retailerIncreaseQ.type,'增长量比较');
assert.equal(retailerIncreaseQ.answer,'C');
assert.deepEqual(retailerIncreaseQ.options,['3','5','7','9']);
assert.equal(retailerIncreaseM.blocks.length,1);
for(const s of ['9048.44','2104.14','8287.13','28.4%','761.31','54.0%'])assert.ok(retailerIncreaseM.blocks[0].text.includes(s),'材料数值必须保留：'+s);
assert.ok(retailerIncreaseQ.analysis.identify.includes('基期比×增速比'),'必须遵循已学增量倍数比较方法');
assert.ok(retailerIncreaseQ.analysis.formula.includes(String.raw`\frac{8287}{761}`),'先算现期倍数');
assert.ok(retailerIncreaseQ.analysis.formula.includes(String.raw`\frac{28.4\%}{54\%}`),'再算增速倍数');
assert.ok(retailerIncreaseQ.analysis.formula.includes('11\\times0.5=5.5'),'先得到暂估5.5倍');
assert.ok(retailerIncreaseQ.analysis.quick.includes(String.raw`\frac{54\%-28.4\%}{1+28.4\%}`),'增速较低的分子修正方向正确');
assert.ok(retailerIncreaseQ.analysis.quick.includes('20\\%')&&retailerIncreaseQ.analysis.quick.includes('5.5\\times1.2')&&retailerIncreaseQ.analysis.quick.includes('6.6'),'补正约20%，用5.5×1.2≈6.6选C');
assert.ok(DA.explanationHtml(retailerIncreaseQ).includes('data-da-tex'),'题目公式须由网站正常渲染');
assert.equal(lesson06.questionIds.filter(x=>x==='data-2021-s-city-wholesale-retail-vs-accommodation-increase-multiple').length,1,'只关联第6课一次');
const exactRetailGrowthRatio=(8287.13*.284/(1+.284))/(761.31*.54/(1+.54));
assert.ok(exactRetailGrowthRatio>6.8&&exactRetailGrowthRatio<6.95,'精算核对答案约7倍');
assert.equal(materials.filter(m=>m.id===retailerIncreaseM.id).length,1,'原第27题材料必须唯一，不能误重复创建');
const priceDeclineQuestion=questions.find(q=>q.id==='data-2020-g-province-import-commodity-unit-price-decline');
const priceDeclineMaterial=materials.find(m=>m.id==='data-material-2020-g-province-import-commodity-prices');
assert.ok(priceDeclineQuestion&&priceDeclineMaterial,'G省进口单价下降量题目及材料必须存在');
assert.equal(priceDeclineQuestion.materialId,priceDeclineMaterial.id);
assert.equal(priceDeclineQuestion.type,'增长量比较');
assert.equal(priceDeclineQuestion.answer,'C');
assert.deepEqual(priceDeclineQuestion.options,['原油','天然气','铜材','成品油']);
assert.equal(priceDeclineMaterial.blocks[0].type,'table','原材料必须结构化保留全部表格');
assert.equal(priceDeclineMaterial.blocks[0].rows.length,13,'原材料13个进口商品全部录入');
assert.equal(priceDeclineMaterial.blocks[0].columns.length,6);
for(const row of priceDeclineMaterial.blocks[0].rows)assert.equal(row.length,6,'进口商品行的数值列必须齐全');
for(const [name,quantity,qtyYoY,amount,amountYoY] of [
 ['原油','54239','7.3','12218','-26.8'],
 ['天然气','10166','5.3','2315','-19.4'],
 ['铜材','2023','64.4','1165','19.8'],
 ['成品油','2835','-7.2','818','-30.4']
]){
 const row=priceDeclineMaterial.blocks[0].rows.find(r=>r[0]===name);
 assert.ok(row&&row[2]===quantity&&row[3]===qtyYoY&&row[4]===amount&&row[5]===amountYoY,'单价题必要数据必须正确：'+name);
}
for(const s of [String.raw`\frac{12218}{54239}`,String.raw`\frac{2315}{10166}`,String.raw`\frac{1165}{2023}`,String.raw`\frac{818}{2835}`])
 assert.ok(priceDeclineQuestion.analysis.formula.includes(s),'第一步须分别计算现期单价：'+s);
for(const s of ['-32','-25','-23.5','-27'])
 assert.ok(priceDeclineQuestion.analysis.quick.includes(s),'第二步须有四项单价增长率：'+s);
assert.ok(priceDeclineQuestion.analysis.quick.includes('铜材的单价下降量最大'),'沿用用户现期优势及降幅接近的判断');
assert.ok(DA.explanationHtml(priceDeclineQuestion).includes('data-da-tex'),'单价题数学公式应渲染');
const actualDeclines=[
 {name:'原油',price:12218/54239,priceYoY:(-.268-.073)/(1+.073)},
 {name:'天然气',price:2315/10166,priceYoY:(-.194-.053)/(1+.053)},
 {name:'铜材',price:1165/2023,priceYoY:(.198-.644)/(1+.644)},
 {name:'成品油',price:818/2835,priceYoY:(-.304-(-.072))/(1-.072)}
];
assert.equal(actualDeclines.map(x=>({name:x.name,decline:-x.price*x.priceYoY/(1+x.priceYoY)})).sort((a,b)=>b.decline-a.decline)[0].name,'铜材','单价下降量最大确为铜材');
const expressBaseQuestion=questions.find(q=>q.id==='data-2019-express-nonlocal-vs-intracity-base-ratio');
const expressBaseMaterial=materials.find(m=>m.id==='data-material-2020-national-express-service-business');
assert.ok(expressBaseQuestion&&expressBaseMaterial,'快递基期倍数题目及材料必须存在');
assert.equal(expressBaseQuestion.materialId,expressBaseMaterial.id);
assert.equal(expressBaseQuestion.type,'基期比');
assert.equal(expressBaseQuestion.answer,'C');
assert.deepEqual(expressBaseQuestion.options,['5.7','5.3','4.6','4.2']);
for(const s of ['833.6','31.2%','8795.4','17.3%','121.7','10.2%','693.6','35.9%','18.4','27.7%'])
 assert.ok(expressBaseMaterial.blocks[0].text.includes(s),'快递文字材料需要完整：'+s);
assert.ok(expressBaseQuestion.analysis.formula.includes(String.raw`\frac{693}{121}`),'先写现期比693/121');
assert.ok(expressBaseQuestion.analysis.formula.includes(String.raw`\frac{35.9\%-10.2\%}{1+10.2\%}`),'给较低增速的同城分母补正');
assert.ok(expressBaseQuestion.analysis.quick.includes(String.raw`\frac{700}{121(1+23\%)}`)&&expressBaseQuestion.analysis.quick.includes(String.raw`\frac{700}{150}`),'分母补至约150后直接700/150');
assert.ok(expressBaseQuestion.analysis.quick.includes('4.6'),'结果约4.6倍');
assert.ok(!expressBaseQuestion.analysis.quick.includes(String.raw`\frac{693}{121}\times`),'不得把补正倍数误乘到整个现期比');
assert.ok(DA.explanationHtml(expressBaseQuestion).includes('data-da-tex'),'快递基期比公式应正常渲染');
const exactExpressBaseRatio=(693.6/(1+.359))/(121.7/(1+.102));
assert.ok(exactExpressBaseRatio>4.6&&exactExpressBaseRatio<4.65,'快递基期比约4.62，对应C选项4.6');
assert.equal(lesson06.questionIds.filter(x=>x==='data-2020-g-province-import-commodity-unit-price-decline'||x==='data-2019-express-nonlocal-vs-intracity-base-ratio').length,2,'两道题各关联第6课一次');
assert.equal(materials.length,53,'材料共53份');
// Lesson 7 after-class exercise: telecom revenue change, direct component-increment strategy.
const telecomQid='data-2019-telecom-revenue-increase-under-1000';
const telecomMid='data-material-2019-telecom-fixed-mobile-revenue';
const telecomQuestion=questions.find(q=>q.id===telecomQid);
const telecomMaterial=materials.find(m=>m.id===telecomMid);
assert.ok(telecomQuestion&&telecomMaterial,'第7课电信业务增长量课后习题与完整材料已入库');
assert.equal(telecomQuestion.materialId,telecomMid);
assert.equal(telecomQuestion.type,'增长量');
assert.equal(telecomQuestion.knowledgeNodeId,'fraction-mix-flexible-recognition');
assert.equal(telecomQuestion.answer,'A');
assert.deepEqual(telecomQuestion.options,['增加了不到1000亿元','增加了1000亿元以上','减少了不到1000亿元','减少了1000亿元以上']);
assert.equal(telecomMaterial.blocks.length,1);
assert.equal(telecomMaterial.blocks[0].type,'paragraph');
for(const value of ['1.31万亿元','4161亿元','9.5%','2.6个百分点','8942亿元','减少2.9%'])assert.ok(telecomMaterial.blocks[0].text.includes(value),'原材料统计信息完整：'+value);
assert.ok(telecomQuestion.ask.includes('2019年电信业务收入比2018年'),'题干保留完整统计年份');
assert.ok(telecomQuestion.analysis.identify.includes('直接分别计算固定通信与移动通信业务的增长量'),'采用用户指定的更简便方法');
assert.ok(telecomQuestion.analysis.formula.includes(String.raw`\frac{4161}{11}`)&&telecomQuestion.analysis.formula.includes(String.raw`8942\times3\%`),'固定通信4161/11，移动通信8942乘3%');
assert.ok(telecomQuestion.analysis.quick.includes(String.raw`380-270`)&&telecomQuestion.analysis.quick.includes('110'),'380减270更正为110，不影响答案');
assert.ok(telecomQuestion.analysis.trap.includes('基期比')&&telecomQuestion.analysis.trap.includes('混合增长率'),'保留先算混合增速增加计算量的陷阱');
assert.ok(DA.explanationHtml(telecomQuestion).includes('data-da-tex'),'新增题目数学公式应渲染');
assert.ok(DA.materialHtml(telecomMaterial).includes('2.6个百分点'),'材料的比重变化需呈现');
assert.deepEqual(lesson07.questionIds,["data-2019-telecom-revenue-increase-under-1000","data-2017-a-province-telecom-postal-total-growth-range","data-2022-s-city-primary-secondary-fdi-growth-range","data-2021-feb-utility-model-patent-grant-growth"],'第7课四道课后习题按入库顺序关联且没有重复');
const fixedActualIncrease=4161*(.095/1.095);
const mobileActualIncrease=8942*(-.029/(1-.029));
assert.ok(fixedActualIncrease+mobileActualIncrease>90&&fixedActualIncrease+mobileActualIncrease<100,'独立精算总增量约94亿元，答案A');

// Lesson 7: two further after-class exercises, focusing on mixed-rate qualitative reasoning.
const postalQId='data-2017-a-province-telecom-postal-total-growth-range';
const foreignQId='data-2022-s-city-primary-secondary-fdi-growth-range';
const postalQ=questions.find(x=>x.id===postalQId);
const foreignQ=questions.find(x=>x.id===foreignQId);
const postalM=materials.find(x=>x.id==='data-material-2017-a-province-telecom-postal-business');
const foreignM=materials.find(x=>x.id==='data-material-2022-s-city-fdi-industry');
assert.ok(postalQ&&foreignQ&&postalM&&foreignM,'两道混合增速习题及完整统计资料均已入库');
assert.equal(postalQ.materialId,postalM.id);
assert.equal(foreignQ.materialId,foreignM.id);
assert.equal(postalQ.knowledgeNodeId,'fraction-mix-quantitative');
assert.equal(foreignQ.knowledgeNodeId,'fraction-mix-quantitative');
assert.equal(postalQ.type,'混合增长率');
assert.equal(foreignQ.type,'混合增长率');
assert.equal(postalQ.answer,'C');
assert.equal(foreignQ.answer,'D');
assert.deepEqual(postalQ.options,['低于25%','25%～50%之间','50%～75%之间','超过75%']);
assert.deepEqual(foreignQ.options,['增加了不到2%','增加了2%以上','减少了不到2%','减少了2%以上']);
assert.equal(postalM.blocks.length,1);
assert.equal(foreignM.blocks.length,1);
assert.equal(postalM.blocks[0].type,'paragraph');
assert.equal(foreignM.blocks[0].type,'paragraph');
for(const token of ['2017年','6065.71亿元','3575.86亿元','75.8%','2489.85亿元','32.0%'])
 assert.ok(postalM.blocks[0].text.includes(token),'邮电业务原材料应保留数据：'+token);
for(const token of ['2022年1—12月','239.6亿美元','0.4%','230.7亿美元','1%'])
 assert.ok(foreignM.blocks[0].text.includes(token),'S市外资原材料应保留数据：'+token);
assert.ok(postalQ.analysis.formula.includes('53.9'),'先算两部分增长率中点');
assert.ok(postalQ.analysis.quick.includes(String.raw`\frac{3575.86}{2489.85}`),'粗估两部分现期比');
assert.ok(postalQ.analysis.quick.includes(String.raw`\frac{75.8\%-32.0\%}{1+32.0\%}`),'用第六课给较低增速的邮政补正');
assert.ok(postalQ.analysis.quick.includes('3336<3576'),'邮政补正后略小于电信');
assert.ok(postalQ.analysis.quick.includes('选C'),'通过基期接近及整体偏向选C');
assert.ok(foreignQ.analysis.formula.includes(String.raw`r_{\text{一二产业}}<0.4\%<1\%`),'第一步先通过混合关系排除B');
assert.ok(foreignQ.analysis.formula.includes('239.6-230.7=8.9'),'第二步算另一部分现期量');
assert.ok(foreignQ.analysis.formula.includes(String.raw`\frac{230.7}{8.9}`),'先看两部分规模差距排除A');
assert.ok(foreignQ.analysis.quick.includes(String.raw`\frac{2.4\%}{0.6\%}=4`),'代入负2%的正确距离比为2.4%比0.6%');
assert.ok(foreignQ.analysis.quick.includes('20多倍'),'再看基期比明显大于4，选择D');
assert.ok(foreignQ.analysis.quick.includes('选择D'),'正确选项D');
assert.ok(DA.explanationHtml(postalQ).includes('data-da-tex'),'邮电业务题公式可渲染');
assert.ok(DA.explanationHtml(foreignQ).includes('data-da-tex'),'S市外资题公式可渲染');
assert.ok(DA.materialHtml(postalM).includes('2489.85'),'邮电原材料完整显示');
assert.ok(DA.materialHtml(foreignM).includes('230.7'),'外资原材料完整显示');
const exactPostalGrowth=6065.71/(3575.86/1.758+2489.85/1.32)-1;
const exactForeignGrowth=8.9/(239.6/1.004-230.7/1.01)-1;
assert.ok(exactPostalGrowth>.5&&exactPostalGrowth<.75,'邮电整体增速约54.7%，选C');
assert.ok(exactForeignGrowth<-.02,'第一二产业实际外资增速约-13%，选D');
assert.deepEqual(lesson07.questionIds,["data-2019-telecom-revenue-increase-under-1000","data-2017-a-province-telecom-postal-total-growth-range","data-2022-s-city-primary-secondary-fdi-growth-range","data-2021-feb-utility-model-patent-grant-growth"],'四道正式课后习题均关联到第7课');

console.log('Data analysis OK:',materials.length,'materials,',questions.length,'questions,',
  book.sections.reduce((sum,s)=>sum+s.topics.length,0),'knowledge topics; rendering fixture validated');

// 9.2 smartphone sample: total respondents × feature share.

const phoneExample09=shareGrowth09.items[3];
assert.equal(phoneExample09.title,'配套例题：60岁以上老年人智能手机功能使用情况');
assert.deepEqual(phoneExample09.table.headers,['功能','2021年','2022年']);
assert.deepEqual(phoneExample09.table.rows,[["电话短信","83.9","88.4"],["社交聊天","83.9","82.7"],["线上支付","35.7","78.5"],["新闻资讯","68.8","74.7"],["网购","68.9","71.2"],["出行","62.6","64.0"],["挂号就医","55.4","63.4"],["照相修图","41.9","50.7"],["视听娱乐","39.3","38.2"],["投资理财","22.3","21.3"],["游戏","16.1","18.1"],["其他","2.8","3.5"]]);
assert.equal(phoneExample09.workedExamples.length,1);
for(const token of ['1181位','1107位','61～70岁','71～80岁','81岁及以上','A. 41.7%','B. 50%','C. 58.3%','D. 75%']) assert.ok(phoneExample09.workedExamples[0].description.includes(token));
assert.ok(phoneExample09.subitems[0].description.includes('大于−7%'));
assert.ok(phoneExample09.subitems[0].formula.includes('1107-1181')&&phoneExample09.subitems[0].formula.includes('6}{12'));
assert.ok(DA.rich(phoneExample09.subitems[0].formula).includes('data-da-tex'));

 // 第9课9.3：部分量的两期差，严格按两种假设及用户原公式组织。
 assert.deepEqual(lesson09.contentSections.map(s=>s.title),['9.1 两期比重差','9.2 比重与增长率','9.3 部分量的两期差','9.4 比重转化']);
 const partialDifference09=lesson09.contentSections[2];
 assert.equal(partialDifference09.id,'share-special-two-period-partial-difference');
 assert.deepEqual(partialDifference09.items.slice(0,2).map(i=>i.title),['公式一：先假设比重不变','公式二：先假设整体不变']);
 assert.ok(partialDifference09.items[0].formula.includes('基期比重')&&partialDifference09.items[0].formula.includes('现期整体'));
 assert.ok(partialDifference09.items[1].formula.includes('整体基期')&&partialDifference09.items[1].formula.includes('现期比重'));
 assert.deepEqual(partialDifference09.items[0].subitems.map(i=>i.title),['第一步：假设比重不变','第二步：实际比重发生变化']);
 assert.deepEqual(partialDifference09.items[1].subitems.map(i=>i.title),['第一步：假设整体不变','第二步：实际整体发生变化']);
 for(const item of partialDifference09.items.slice(0,2)){
   assert.ok(DA.rich(item.formula).includes('data-da-tex'));
   for(const step of item.subitems) assert.ok(DA.rich(step.formula).includes('data-da-tex'));
 }

// 第9课9.3配套例题：人口部分量两期差，两种假设均保留。
const populationExample09=partialDifference09.items[2];
assert.equal(populationExample09.title,'配套例题：65岁及以上人口数量的两期差');
assert.deepEqual(populationExample09.table.headers,['年份','总人口（万人）','自然增长率（‰）','15—64岁','65岁及以上']);
assert.deepEqual(populationExample09.table.rows,[["2006年","131448","5.28","72.3%","7.9%"],["2007年","132129","5.17","72.5%","8.1%"],["2008年","132802","5.08","72.7%","8.3%"],["2009年","133450","4.87","73.0%","8.5%"],["2010年","134091","4.79","74.5%","8.9%"],["2011年","134735","4.79","74.4%","9.1%"]]);
assert.equal(populationExample09.workedExamples.length,1);
for(const token of ['2011年末','65岁及以上','A. 124','B. 249','C. 327','D. 467']) assert.ok(populationExample09.workedExamples[0].description.includes(token));
assert.deepEqual(populationExample09.subitems.map(x=>x.title),['方法一：假设比重不变','方法二：假设整体不变']);
assert.ok(populationExample09.subitems[0].formula.includes('644\\times8.9\\%')&&populationExample09.subitems[0].formula.includes('134735\\times0.2\\%'));
assert.ok(populationExample09.subitems[0].formula.includes('57.3+269.5=326.8'));
assert.ok(populationExample09.subitems[1].formula.includes('134091\\times0.2\\%')&&populationExample09.subitems[1].formula.includes('644\\times9.1\\%'));
assert.ok(populationExample09.subitems[1].formula.includes('268.2+58.6=326.8'));
for(const method of populationExample09.subitems) assert.ok(DA.rich(method.formula).includes('data-da-tex'));
assert.ok(Math.abs((134735*.091-134091*.089)-326.786)<1e-9,'精算结果约327万人');

// 第9课9.3配套例题：G省国有博物馆数量同比增加量。
const museumExample09=partialDifference09.items[3];
assert.equal(museumExample09.title,'配套例题：G省国有博物馆数量同比增加量');
assert.deepEqual(museumExample09.table.headers,['年份','博物馆总数（家）','国有博物馆占比']);
assert.deepEqual(museumExample09.table.rows,[["2016年","275","73.1%"],["2017年","302","73.2%"],["2018年","313","72.5%"],["2019年","335","71.0%"],["2020年","352","70.2%"],["2021年","367","67.3%"],["2022年","377","66.8%"],["2023年","385","66.8%"]]);
assert.equal(museumExample09.workedExamples.length,1);
for(const token of ['2017～2023年间','A. 2017年','B. 2018年','C. 2019年','D. 2020年']) assert.ok(museumExample09.workedExamples[0].description.includes(token));
assert.deepEqual(museumExample09.subitems.map(x=>x.title),['方法一：假设比重不变，再补上比重变化']);
assert.ok(museumExample09.subitems[0].formula.includes('302-275')&&museumExample09.subitems[0].formula.includes('73.2\\%-73.1\\%'));
assert.ok(museumExample09.subitems[0].formula.includes('313-302')&&museumExample09.subitems[0].formula.includes('335-313')&&museumExample09.subitems[0].formula.includes('352-335'));
assert.ok(museumExample09.subitems[0].description.includes('其余年份的比重变化均带来扣减'));
assert.ok(DA.rich(museumExample09.subitems[0].formula).includes('data-da-tex'));
const museumDeltas=[(302-275)*.731+302*(.732-.731),(313-302)*.732+313*(.725-.732),(335-313)*.725+335*(.710-.725),(352-335)*.710+352*(.702-.710)];
assert.ok(museumDeltas[0]>Math.max(...museumDeltas.slice(1)),'2017年国有博物馆数量同比增量最大');


// 第9课9.4：相同总量内的比重转化，严格按用户给出的关系整理。
const ratioConversion09=lesson09.contentSections[3];
assert.equal(ratioConversion09.id,'share-special-ratio-conversion');
assert.equal(ratioConversion09.title,'9.4 比重转化');
assert.equal(ratioConversion09.description,undefined,'9.4标题外不显示重复总述');
assert.equal(ratioConversion09.items.length,2);
assert.equal(ratioConversion09.items[0].title,'分母不变时');
assert.ok(ratioConversion09.items[0].description.includes('分母不变时，分子越大，分式越大'));
assert.ok(ratioConversion09.items[0].description.includes('C相对于A的倍数'));
assert.ok(ratioConversion09.items[0].formula.includes('A\\%}{C\\%')&&ratioConversion09.items[0].formula.includes('C\\%}='));
assert.ok(DA.rich(ratioConversion09.items[0].formula).includes('data-da-tex'),'9.4比重转化公式可渲染');
assert.equal(ratioConversion09.items[1].title,'分子不变时');
assert.equal(ratioConversion09.items[1].description,'分子不变时，分母越大，分式越小；分母越小，分式越大。也就是说，分子不变时，分母与分式的值成反比。');
assert.equal(ratioConversion09.items[1].formula,undefined,'该知识点按用户提供的文字录入，不额外编写公式');

const newProductShare=questions.find(q=>q.id==='data-2008-industrial-new-product-sales-share');
assert.equal(newProductShare.answer,'D');
assert.ok(lesson06.questionIds.includes(newProductShare.id));
assert.deepEqual(newProductShare.options,['38%','40%','42%','44%']);
assert.ok(Math.abs(41.3*2.253/2.116-44)<0.1);

const easternTradeShare=questions.find(q=>q.id==='data-2023-q1-eastern-trade-share-change');
assert.equal(easternTradeShare.answer,'D');
assert.equal(easternTradeShare.knowledgeNodeId,'share-special-two-period-difference');
assert.deepEqual(easternTradeShare.options,["上升了5个百分点以上","上升了不到5个百分点","下降了5个百分点以上","下降了不到5个百分点"]);
assert.ok(lesson09.questionIds.includes(easternTradeShare.id));
assert.ok(easternTradeShare.analysis.quick.includes('排除A、B')&&easternTradeShare.analysis.quick.includes('排除C'));

// 第3课除法放缩：数字经济比重。
{
 const q=questions.find(x=>x.id==="data-2021-china-digital-economy-global-share");
 const m=materials.find(x=>x.id==="data-material-2021-global-china-digital-economy");
 assert.equal(q.knowledgeNodeId,'division');
 assert.equal(q.materialId,m.id);
 assert.deepEqual(q.options,['16.8%','17.5%','18.4%','21.6%']);
 assert.equal(q.answer,'C');
 assert.equal(m.blocks[0].text,"2021年全球47个国家数字经济市场规模达到38.1万亿美元，同比增长15.6%，高于GDP增速2.5个百分点，占GDP比重为45.0%。我国数字经济市场规模达45.5万亿元，同比增长16.2%，高于GDP增速3.4个百分点，占GDP比重达到39.8%。其中，数字产业化规模为8.35万亿元，同比增长11.9%，占GDP比重为7.3%。产业数字化规模达到37.2万亿元，同比增长17.2%，占GDP比重为32.5%。");
 assert.equal(q.analysis.formula,"\\[\\frac{45.5}{38.1\\times6.5}\\]\n分母或分子的尾数是5的，一般都可以考虑先乘以2。\n分子、分母同乘以2，再约分：\n\\[\\frac{91}{38.1\\times13}=\\frac{7}{38.1}=\\frac{700}{381}\\]");
 assert.equal(q.analysis.quick,"分母加19凑整至400，分子约为分母的两倍不到，分子加30。\n\\[\\frac{700}{381}\\approx\\frac{700+30}{381+19}=\\frac{730}{400}=18.25\\%\\]\n选C。");
}

// 第9课9.3：第一产业就业人口两期差。
{
 const q=questions.find(x=>x.id==="data-2020-s-province-primary-industry-employment-change");
 const m=materials.find(x=>x.id==="data-material-2016-2020-s-province-employment");
 assert.equal(q.knowledgeNodeId,"share-special-two-period-partial-difference");
 assert.equal(q.materialId,m.id);
 assert.equal(q.ask,"2020年末S省第一产业、第二产业和第三产业的就业人口数量分别为764.89万人、2033.39万人、1952.62万人，与2019年末相比，第一、第二产业就业人口比重分别下降0.7个、0.1个百分点，第三产业就业人口比重上升0.8个百分点。\n2020年末S省第一产业就业人口同比：");
 assert.deepEqual(q.options,["减少了不到50万人","减少了50万人以上","增加了不到50万人","增加了50万人以上"]);
 assert.equal(q.answer,'A');
 assert.deepEqual(m.blocks[0].rows,[["2016年","4760.83"],["2017年","4758.5"],["2018年","4756.22"],["2019年","4757.8"],["2020年","4750.9"]]);
 assert.equal(q.analysis.formula,"\\[4751\\times\\text{现期占比}-4757\\times\\text{基期占比}\\]\n两期总量很接近，提取4751：\n\\[=4751\\times(\\text{现期占比}-\\text{基期占比})-6\\times\\text{基期占比}\\]");
 assert.equal(q.analysis.quick,"两期占比之差为−0.7个百分点，第一部分：\n\\[4751\\times(-0.7\\%)\\approx-33\\]\n第二部分用现期占比代替基期占比粗估：\n\\[\\frac{764}{4751}\\approx\\frac17\\]\n\\[6\\times\\frac17\\approx1\\]\n最终变化量约为−34万人，减少不到50万人，选A。");
}

// 第9课9.4 森林覆盖率比重转化，完整双轴图。
{
 const q=questions.find(x=>x.id==='data-forest-inventory-first-ninth-coverage-change');
 const m=materials.find(x=>x.id==='data-material-forest-inventory-area-volume');
 assert.equal(q.knowledgeNodeId,'share-special-ratio-conversion');
 assert.equal(q.materialId,m.id);
 assert.equal(q.answer,'A');
 assert.deepEqual(q.options,['10','15','20','25']);
 assert.equal(m.blocks[0].src,'assets/data-analysis/forest-inventory-area-volume.svg');
 const svg=fs.readFileSync(path.join(root,m.blocks[0].src),'utf8');
 assert.ok(!/<(?:script|foreignObject)\b|\son\w+\s*=|(?:href|src)\s*=/i.test(svg));
 for(const v of ["18.28","17.29","18.70","20.06","23.84","26.24","29.32","31.15","33.07","86.56","90.28","91.41","101.37","101.37","124.56","137.21","151.37","175.60"]) assert.ok(svg.includes('>'+v+'</text>'));
 assert.equal(m.blocks[1].text,"增加森林面积、提高森林质量、提升生态系统碳汇增量，将为我国实现碳达峰、碳中和目标、维护全球生态安全做出巨大贡献。1973年，我国开展了第一次森林资源清查。目前已完成第9次森林资源清查，我国森林面积和森林蓄积量连续30年保持“双增长”。“十三五”时期，我国累计造林5.45亿亩，森林覆盖率达到23.04%，森林蓄积量为175.6亿立方米，森林面积达到2.2亿公顷（1公顷为15亩）。湿地保护率达到52%，治理沙化土地1.5亿亩。");
 assert.equal(q.analysis.formula,"分母不变，森林面积之比等于森林覆盖率之比。18约为33的50%多一点，因此第一次的森林覆盖率略高于：\n\\[23.04\\%\\div2=11.52\\%\\]");
 assert.equal(q.analysis.quick,"\\[23.04\\%-11.52\\%=11.52\\text{个百分点}\\]\n第一次森林覆盖率略高于11.52%，所以实际提高不到12个百分点，选A。");
}

// 第10课10.1：用户讲授的年均增量公式与年份差。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change');
 const section=lesson.contentSections.find(s=>s.id==='annual-change-average-increment');
 assert.deepEqual(section,{"id":"annual-change-average-increment","title":"10.1 年均增量","items":[{"title":"定义","description":"从基期到现期平均每一年的增量。"},{"title":"计算公式","formula":"\\[\\text{年均增量}=\\frac{\\text{现期量}-\\text{基期量}}{\\text{年份差}}\\]"},{"title":"年份差的计算","description":"年份差直接用现期年份减去基期年份。例如，基期为2020年，现期为2024年。","formula":"\\[2024-2020=4\\]\n\\[\\text{年均增量}=\\frac{\\text{2024年数值}-\\text{2020年数值}}{4}\\]"},{"title":"五年计划题型","description":"五年计划题型中，基期需要在计划起始年份的基础上再往前推一年。例如，计算“十三五”时期（2016—2020年）的年均增量，基期为2015年，现期为2020年，年份差为5年。","formula":"\\[\\text{年均增量}=\\frac{\\text{2020年数值}-\\text{2015年数值}}{5}\\]"}]});
 assert.deepEqual(lesson.questionIds,['data-2010-2019-graduate-applicant-annual-growth-comparison','data-2017-2022-migrant-workers-average-increment']);
 assert.ok(DA.rich(section.items[1].formula).includes('data-da-tex'));
}

// 第10课10.2：用户确认的年均增长率、二项式展开与估算。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change');
 const section=lesson.contentSections.find(s=>s.id==='annual-change-average-growth-rate');
 assert.deepEqual(section,{"id":"annual-change-average-growth-rate","title":"10.2 年均增长率","items":[{"title":"基本概念与计算公式","description":"年均增长率，又称复合增长率。从基期到现期 n 年的增长情况，可以用平均每一年都增长了相同的年均增长率来表达。","formula":"\\[\\text{基期}\\times(1+r)^n=\\text{现期}\\]\n\\[(1+r)^n=\\frac{\\text{现期}}{\\text{基期}}=1+r_{\\text{总}}\\]","list":{"items":["r：年均增长率。","n：年份差。","r总：总增长率。"],"footer":"考场上直接求解高次方程比较困难，因此主要采用二项式展开估算法和代入验证法。"}}],"subtopics":[{"id":"annual-growth-binomial-estimation","title":"方法一：二项式展开估算法","description":"年均增速较小（20%以内）时，采用二项式展开进行定性判断和快速估算。","items":[{"title":"二项式展开与定性判断","description":"以下统一用 r 表示年均增长率，r总表示从基期到现期的总增长率。","formula":"\\[(1+r)^n=1+C_n^1r+C_n^2r^2+C_n^3r^3+\\cdots+C_n^nr^n\\]","subitems":[{"title":"3年增长","formula":"\\[3r+3r^2+r^3=r_{\\text{总}}\\]\n\\[r=\\frac{r_{\\text{总}}}{3}-r^2-\\frac{r^3}{3}\\]"},{"title":"4年增长","formula":"\\[4r+6r^2+4r^3+r^4=r_{\\text{总}}\\]\n\\[r=\\frac{r_{\\text{总}}}{4}-1.5r^2-r^3-\\frac{r^4}{4}\\]"},{"title":"5年增长","formula":"\\[5r+10r^2+10r^3+5r^4+r^5=r_{\\text{总}}\\]\n\\[r=\\frac{r_{\\text{总}}}{5}-2r^2-2r^3-r^4-\\frac{r^5}{5}\\]"},{"title":"定性判断","formula":"\\[\\boxed{r<\\frac{r_{\\text{总}}}{n}}\\]","description":"年均增长率小于总增长率直接除以年份差所得的结果。若通过定性判断即可确定选项，则直接选择答案。"}]},{"title":"平方修正估算","description":"等式右侧的 r 本身是待求对象，不方便直接计算，因此用略大于 r 的总增长率除以年份差代替计算，统一采用以下估算公式。","formula":"\\[\\boxed{r\\approx\\frac{r_{\\text{总}}}{n}-\\left(\\frac{r_{\\text{总}}}{n}\\right)^2}\\]","subitems":[{"title":"第一步","description":"计算总增长率除以年份差。"},{"title":"第二步","description":"减去第一步计算结果的平方。"}]},{"title":"误差方向判定","table":{"headers":["年份差","年均增速范围","估算结果","修正方向"],"rows":[["3年","低于20%","偏小","向上取"],["4年","低于18%","偏大","向下取"],["5年","低于20%","偏大","向下取"]],"note":"年均增长率在10%～20%之间时，3年、5年的估算误差相对较大，甚至达到1个百分点左右；4年的估算误差很小。","errorCurves":{"actual":[1,2,4,7,10,12,15,18,20,23,30],"computed":[[0.999,1.998,3.98,6.94,9.82,11.67,14.35,16.84,18.38,20.46,23.98],[1.005,2.018,4.066,7.16,10.25,12.28,15.22,17.96,19.64,21.8,24.87],[1.01,2.037,4.15,7.4,10.72,12.92,16.13,19.12,20.9,23.12,24.82]]}}}]},{"id":"annual-growth-substitution","title":"方法二：代入验证法","description":"当年均增长率超过20%时，采用代入验证法。","items":[{"title":"基本思想：二分法","description":"根据选项分布，选择位于选项中间位置附近、便于计算的增长倍数或增长率进行代入。将代入值对应的总增长倍数或总增长率与实际值进行比较，判断正确答案位于代入值的哪一侧，缩小选项范围。"},{"title":"路线一：增长倍数验证","subitems":[{"title":"第一步：计算实际增长倍数","formula":"\\[\\text{实际增长倍数}=\\frac{\\text{现期}}{\\text{基期}}\\]"},{"title":"第二步：计算代入值对应的增长倍数","description":"假设代入的年均增长倍数为 n，年份差为 m，则经过 m 年后的增长倍数为：","formula":"\\[\\text{代入增长倍数}=n^m\\]"},{"title":"第三步：比较两者大小","table":{"headers":["比较结果","判断"],"rows":[["代入增长倍数大于实际增长倍数","代入倍数偏大"],["代入增长倍数小于实际增长倍数","代入倍数偏小"]]}}]},{"title":"路线二：乘积增长率验证","subitems":[{"title":"第一步：计算实际总增长率","formula":"\\[r_{\\text{总}}=\\frac{\\text{现期}-\\text{基期}}{\\text{基期}}\\]"},{"title":"第二步：利用乘积增长率，计算代入值对应的总增长率","description":"例如，年份差为4年，选取70%作为代入的年均增长率。","subitems":[{"title":"先计算两年的乘积增长率","formula":"\\[\\begin{aligned}r_2&=70\\%+70\\%+70\\%\\times70\\%\\\\&=189\\%\\end{aligned}\\]"},{"title":"再将两个两年增长率进行乘积增长率计算","description":"得到四年的总增长率。","formula":"\\[\\begin{aligned}r_4&=189\\%+189\\%+189\\%\\times189\\%\\\\&=735.21\\%\\end{aligned}\\]"}]},{"title":"第三步：与实际总增长率比较","table":{"headers":["比较结果","判断"],"rows":[["代入总增长率大于实际总增长率","代入增速偏大"],["代入总增长率小于实际总增长率","代入增速偏小"]]}}]}]}]});
 assert.deepEqual(lesson.contentSections.map(s=>s.id),['annual-change-average-increment','annual-change-average-growth-rate','annual-change-constant-growth']);
 const checkFormula=node=>{if(node.formula)assert.ok(DA.rich(node.formula).includes('data-da-tex'));for(const child of [...(node.items||[]),...(node.subitems||[]),...(node.subtopics||[])])checkFormula(child);};
 checkFormula(section);
 assert.deepEqual(section.subtopics.map(x=>x.id),['annual-growth-binomial-estimation','annual-growth-substitution']);
 assert.equal(section.subtopics[0].items.find(i=>i.title==='误差方向判定').table.errorCurves.computed.length,3);
 assert.ok(Math.abs(((1.7**4)-1)*100-735.21)<1e-8);
}

// 第10课10.3：用户确认的保持增量和保持增速内容。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change');
 const section=lesson.contentSections.find(s=>s.id==='annual-change-constant-growth');
 assert.deepEqual(section,{"id":"annual-change-constant-growth","title":"10.3 保持增量 / 增速问题","subtopics":[{"id":"annual-change-constant-increment","title":"保持增量不变","items":[{"title":"达到目标所需用时","description":"保持增量不变，达到某一目标值需要多久？","formula":"\\[\\boxed{\\text{用时}=\\frac{\\text{总增量}}{\\text{需保持的增量}}}\\]"},{"title":"追及用时","description":"双方保持各自的增量不变，落后方追上领先方需要多久？","formula":"\\[\\boxed{\\text{用时}=\\frac{\\text{当前总差距}}{\\text{每年相对增量}}}\\]","workedExamples":[{"title":"拓展例题：保持增长率不变的追及问题","description":"如保持2021年同比增长率不变，则到哪一年第三方互联网超算服务商提供的服务市场规模将第一次超过第三方独立超算服务商？","materialImage":"assets/data-analysis/lesson-10-supercomputing-services-2016-2021.svg","materialAlt":"2016～2021年中国第三方超算服务市场规模（亿元）。独立超算服务商：6.0、7.1、8.7、11.7、15.0、18.3；互联网超算服务商：1.2、2.3、4.2、6.6、9.5、13.8。","formula":"1. 原始列式\n计算双方2021年同比增长率：\n\\[\\text{互联网：}\\frac{13.8-9.5}{9.5}\\approx45\\%\\]\n\\[\\text{独立：}\\frac{18.3-15}{15}=22\\%\\]\n设经过 n 年后互联网超算服务商首次超过独立超算服务商：\n\\[\\frac{13.8(1+45\\%)^n}{18.3(1+22\\%)^n}>1\\]\n分离初始比值和增长倍数：\n\\[\\frac{13.8}{18.3}\\times\\left(\\frac{1+45\\%}{1+22\\%}\\right)^n>1\\]\n移项可得：\n\\[\\boxed{\\left(\\frac{1+45\\%}{1+22\\%}\\right)^n>\\frac{18.3}{13.8}}\\]\n2. 计算初始差距\n借鉴保持增量不变的追及思想，以落后方为分母计算需要弥补的初始差距：\n\\[\\frac{18.3}{13.8}=1+\\frac{4.5}{13.8}\\approx1+32.6\\%\\]\n双方比值需要在初始基础上增长超过32.6%。\n3. 利用拉平增长率计算相对增速\n\\[\\begin{aligned}\\frac{1+45\\%}{1+22\\%}&=\\frac{1+22\\%+23\\%}{1+22\\%}\\\\&=1+\\frac{23\\%}{1+22\\%}\\\\&\\approx1+19\\%\\end{aligned}\\]\n互联网超算服务商与独立超算服务商的比值每年增长约19%，粗估为20%。\n原式可近似转化为：\n\\[(1+20\\%)^n>1+32.6\\%\\]\n4. 判断追及用时\n增长一年：\n\\[20\\%<32.6\\%\\]\n增长两年，利用乘积增长率：\n\\[20\\%+20\\%+20\\%\\times20\\%=44\\%>32.6\\%\\]\n因此，经过两年首次超过。\n\\[\\boxed{2021+2=2023\\text{年}}\\]"}],"subitems":[{"title":"题型变化：倍数追及问题","description":"常规追及题型询问：若保持增量不变，A在哪一年首次超过B？","formula":"\\[\\text{追及用时}=\\frac{B_{\\text{现期}}-A_{\\text{现期}}}{\\Delta A-\\Delta B}\\]\n若题目变为：保持增量不变，A在哪一年首次超过B的 k 倍？\n将B的现期量和增长量同时乘以 k，将倍数追及问题转化为常规追及问题。\n\\[\\text{当前总差距}=kB_{\\text{现期}}-A_{\\text{现期}}\\]\n\\[\\text{每年相对增量}=\\Delta A-k\\Delta B\\]\n仍然沿用常规追及用时公式：\n\\[\\boxed{\\text{追及用时}=\\frac{kB_{\\text{现期}}-A_{\\text{现期}}}{\\Delta A-k\\Delta B}}\\]\n其中，k 为题目要求的倍数。\n例如，若题目要求A首次超过B的2倍，则将B的现期量和增长量同时乘以2，再按常规追及题型计算即可。"}]}]},{"id":"annual-change-constant-rate","title":"保持增速不变","items":[{"title":"方法一：相同时间间隔，增长倍数相同","description":"保持增长率不变时，经过相同的时间间隔，增长倍数相同。若A、B、C为三个等时间间隔的时期所对应的数值，则：","formula":"\\[\\boxed{\\frac{B}{A}=\\frac{C}{B}}\\]","workedExamples":[{"title":"例题","description":"2010年为100，2015年为200，若保持增长率不变，求2020年的数值。","formula":"2010年至2015年的增长倍数：\n\\[\\frac{200}{100}=2\\]\n2015年至2020年的时间间隔同样为5年，因此增长倍数仍为2。\n\\[\\text{2020年数值}=200\\times2=400\\]"}]},{"title":"方法二：从增长量的角度估算","description":"保持增长率不变时，经过相同的时间间隔，增长量也按照相同的增长率增长。设 r 为一个时间间隔内的增长率，Δ 为基期到现期的增长量。","formula":"\\[\\text{下一期增长量}=\\Delta(1+r)\\]\n经过下一个相同时间间隔：\n\\[\\boxed{\\text{远期值}=\\text{现期值}+\\Delta(1+r)}\\]","workedExamples":[{"title":"例题","description":"2010年为100，2015年为200，若保持增长率不变，求2025年的数值。","formula":"第一步：计算增长率及初始增长量。\n\\[r=\\frac{200-100}{100}=100\\%\\]\n\\[\\Delta_{2010-2015}=200-100=100\\]\n第二步：依次计算后续时间段的增长量。\n\\[\\Delta_{2015-2020}=100\\times(1+100\\%)=200\\]\n\\[\\Delta_{2020-2025}=200\\times(1+100\\%)=400\\]\n第三步：现期量加上后续增长量。\n\\[\\text{2025年数值}=200+200+400=800\\]"},{"title":"例题：中部地区文化和旅游事业费","description":"若“十四五”期间中部地区文化和旅游事业费的年均增速与本地区“十三五”期间的年均增速保持一致，则到“十四五”末年，中部地区文化和旅游事业费将达到约多少亿元？\nA. 274.4；B. 375.3；C. 443.0；D. 539.4。","materialImage":"assets/data-analysis/lesson-10-culture-tourism-expenditure.svg","materialAlt":"全国文化和旅游事业费区域分布情况（单位：亿元）。1995、2000、2005、2010、2015、2019、2020年；全国：33.4、63.2、133.8、323.1、686.0、1065.0、1088.3；东部地区：13.4、28.9、64.4、143.4、287.9、478.2、491.6；中部地区：9.5、15.1、30.6、78.7、164.3、265.3、269.8；西部地区：8.3、13.7、27.6、85.8、193.9、278.0、301.6。注：因东北地区文化和旅游事业费较低，不再单独列出","formula":"先估算“十三五”时期（2015年末至2020年末）的增长量：\n\\[\\Delta\\approx269-164=105\\]\n设“十三五”时期的总增长率为 r，则“十四五”末年的数值为：\n\\[\\begin{aligned}\\text{远期值}&\\approx269+105(1+r)\\\\&=269+105+105r\\\\&=374+105r\\end{aligned}\\]\n105相对于164的增长明显不是接近零的增长，因此结果明显高于375.3；同时增长率不足100%，即使按100%估算，也仅为：\n\\[374+105=479\\]\n无需具体计算增长率，即可排除A、B、D，选C（443.0）。"}],"subitems":[{"title":"为什么从增长量的角度估算？","description":"当增长率较小时，增长量相对于现期量也较小。直接使用增长倍数计算远期值，需要对较大的现期量进行乘法估算，误差容易被放大。从增长量的角度计算时，保留现期量不变，仅对较小的增长量进行估算，同等程度的计算近似所产生的绝对误差更小，因此可以对增长量的变化进行粗略估算。两种方法精确计算的结果一致，第二种方法的优势在于速算时更便于控制估算误差。"}]}]}]});
 for(const item of section.subtopics[0].items)assert.ok(DA.rich(item.formula).includes('data-da-tex'));
 const growth=lesson.contentSections.find(s=>s.id==='annual-change-average-growth-rate');
 assert.deepEqual(growth.subtopics.map(t=>t.items.map(i=>i.title)),[['二项式展开与定性判断','平方修正估算','误差方向判定'],['基本思想：二分法','路线一：增长倍数验证','路线二：乘积增长率验证']]);
}

// 10.3追及用时下的用户确认拓展：教材例题，不进入正式题库。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change');
 const item=lesson.contentSections.find(s=>s.id==='annual-change-constant-growth').subtopics[0].items[1];
 assert.equal(item.workedExamples.length,1);
 const ex=item.workedExamples[0];
 assert.equal(ex.materialImage,"assets/data-analysis/lesson-10-supercomputing-services-2016-2021.svg");
 const chart=fs.readFileSync(path.join(root,ex.materialImage),'utf8');
 assert.ok(!/<(?:script|foreignObject)\\b|\\son\\w+\\s*=|(?:href|src)\\s*=/i.test(chart));
 for(const v of ["6.0","7.1","8.7","11.7","15.0","18.3","1.2","2.3","4.2","6.6","9.5","13.8"])assert.ok(chart.includes('>'+v+'</text>'));
 for(let year=2016;year<=2021;year++)assert.ok(chart.includes('>'+year+'年</text>'));
 assert.ok(chart.includes('独立超算服务商')&&chart.includes('互联网超算服务商')&&chart.includes('亿元'));
 assert.ok(DA.rich(ex.formula).includes('data-da-tex'));
 for(const token of ['32.6','19','20','44','2023'])assert.ok(ex.formula.includes(token));
 assert.deepEqual(lesson.questionIds,['data-2010-2019-graduate-applicant-annual-growth-comparison','data-2017-2022-migrant-workers-average-increment']);
}

// 10.3 倍数追及：用户明确要求推广至任意 k 倍，仅追加原追及条目。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change');
 const item=lesson.contentSections.find(s=>s.id==='annual-change-constant-growth').subtopics[0].items[1];
 assert.deepEqual(item.subitems,[{"title":"题型变化：倍数追及问题","description":"常规追及题型询问：若保持增量不变，A在哪一年首次超过B？","formula":"\\[\\text{追及用时}=\\frac{B_{\\text{现期}}-A_{\\text{现期}}}{\\Delta A-\\Delta B}\\]\n若题目变为：保持增量不变，A在哪一年首次超过B的 k 倍？\n将B的现期量和增长量同时乘以 k，将倍数追及问题转化为常规追及问题。\n\\[\\text{当前总差距}=kB_{\\text{现期}}-A_{\\text{现期}}\\]\n\\[\\text{每年相对增量}=\\Delta A-k\\Delta B\\]\n仍然沿用常规追及用时公式：\n\\[\\boxed{\\text{追及用时}=\\frac{kB_{\\text{现期}}-A_{\\text{现期}}}{\\Delta A-k\\Delta B}}\\]\n其中，k 为题目要求的倍数。\n例如，若题目要求A首次超过B的2倍，则将B的现期量和增长量同时乘以2，再按常规追及题型计算即可。"}]);
 assert.ok(DA.rich(item.subitems[0].formula).includes('data-da-tex'));
 assert.equal(item.workedExamples.length,1);
 assert.deepEqual(lesson.questionIds,['data-2010-2019-graduate-applicant-annual-growth-comparison','data-2017-2022-migrant-workers-average-increment']);
}

// 10.3保持增速不变：两种用户讲授的方法和原有例子。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change');
 const group=lesson.contentSections.find(s=>s.id==='annual-change-constant-growth').subtopics.find(t=>t.id==='annual-change-constant-rate');
 assert.deepEqual(group,{"id":"annual-change-constant-rate","title":"保持增速不变","items":[{"title":"方法一：相同时间间隔，增长倍数相同","description":"保持增长率不变时，经过相同的时间间隔，增长倍数相同。若A、B、C为三个等时间间隔的时期所对应的数值，则：","formula":"\\[\\boxed{\\frac{B}{A}=\\frac{C}{B}}\\]","workedExamples":[{"title":"例题","description":"2010年为100，2015年为200，若保持增长率不变，求2020年的数值。","formula":"2010年至2015年的增长倍数：\n\\[\\frac{200}{100}=2\\]\n2015年至2020年的时间间隔同样为5年，因此增长倍数仍为2。\n\\[\\text{2020年数值}=200\\times2=400\\]"}]},{"title":"方法二：从增长量的角度估算","description":"保持增长率不变时，经过相同的时间间隔，增长量也按照相同的增长率增长。设 r 为一个时间间隔内的增长率，Δ 为基期到现期的增长量。","formula":"\\[\\text{下一期增长量}=\\Delta(1+r)\\]\n经过下一个相同时间间隔：\n\\[\\boxed{\\text{远期值}=\\text{现期值}+\\Delta(1+r)}\\]","workedExamples":[{"title":"例题","description":"2010年为100，2015年为200，若保持增长率不变，求2025年的数值。","formula":"第一步：计算增长率及初始增长量。\n\\[r=\\frac{200-100}{100}=100\\%\\]\n\\[\\Delta_{2010-2015}=200-100=100\\]\n第二步：依次计算后续时间段的增长量。\n\\[\\Delta_{2015-2020}=100\\times(1+100\\%)=200\\]\n\\[\\Delta_{2020-2025}=200\\times(1+100\\%)=400\\]\n第三步：现期量加上后续增长量。\n\\[\\text{2025年数值}=200+200+400=800\\]"},{"title":"例题：中部地区文化和旅游事业费","description":"若“十四五”期间中部地区文化和旅游事业费的年均增速与本地区“十三五”期间的年均增速保持一致，则到“十四五”末年，中部地区文化和旅游事业费将达到约多少亿元？\nA. 274.4；B. 375.3；C. 443.0；D. 539.4。","materialImage":"assets/data-analysis/lesson-10-culture-tourism-expenditure.svg","materialAlt":"全国文化和旅游事业费区域分布情况（单位：亿元）。1995、2000、2005、2010、2015、2019、2020年；全国：33.4、63.2、133.8、323.1、686.0、1065.0、1088.3；东部地区：13.4、28.9、64.4、143.4、287.9、478.2、491.6；中部地区：9.5、15.1、30.6、78.7、164.3、265.3、269.8；西部地区：8.3、13.7、27.6、85.8、193.9、278.0、301.6。注：因东北地区文化和旅游事业费较低，不再单独列出","formula":"先估算“十三五”时期（2015年末至2020年末）的增长量：\n\\[\\Delta\\approx269-164=105\\]\n设“十三五”时期的总增长率为 r，则“十四五”末年的数值为：\n\\[\\begin{aligned}\\text{远期值}&\\approx269+105(1+r)\\\\&=269+105+105r\\\\&=374+105r\\end{aligned}\\]\n105相对于164的增长明显不是接近零的增长，因此结果明显高于375.3；同时增长率不足100%，即使按100%估算，也仅为：\n\\[374+105=479\\]\n无需具体计算增长率，即可排除A、B、D，选C（443.0）。"}],"subitems":[{"title":"为什么从增长量的角度估算？","description":"当增长率较小时，增长量相对于现期量也较小。直接使用增长倍数计算远期值，需要对较大的现期量进行乘法估算，误差容易被放大。从增长量的角度计算时，保留现期量不变，仅对较小的增长量进行估算，同等程度的计算近似所产生的绝对误差更小，因此可以对增长量的变化进行粗略估算。两种方法精确计算的结果一致，第二种方法的优势在于速算时更便于控制估算误差。"}]}]});
 assert.deepEqual(group.items.map(item=>item.workedExamples.length),[1,2]);
 for(const item of group.items){assert.ok(DA.rich(item.formula).includes('data-da-tex'));for(const example of item.workedExamples)assert.ok(DA.rich(example.formula).includes('data-da-tex'));}
 assert.deepEqual(lesson.questionIds,['data-2010-2019-graduate-applicant-annual-growth-comparison','data-2017-2022-migrant-workers-average-increment']);
}

// 10.3方法二教材例题：完整原表、选项、增长量估算路线。
{
 const group=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change').contentSections.find(s=>s.id==='annual-change-constant-growth').subtopics.find(t=>t.id==='annual-change-constant-rate');
 const ex=group.items[1].workedExamples[1];
 assert.equal(ex.materialImage,"assets/data-analysis/lesson-10-culture-tourism-expenditure.svg");
 const chart=fs.readFileSync(path.join(root,ex.materialImage),'utf8');
 for(const value of ["项目","1995","2000","2005","2010","2015","2019","2020","全国","33.4","63.2","133.8","323.1","686.0","1065.0","1088.3","东部地区","13.4","28.9","64.4","143.4","287.9","478.2","491.6","中部地区","9.5","15.1","30.6","78.7","164.3","265.3","269.8","西部地区","8.3","13.7","27.6","85.8","193.9","278.0","301.6"])assert.ok(chart.includes('>'+value+'</text>'));
 assert.ok(chart.includes("注：因东北地区文化和旅游事业费较低，不再单独列出")&&chart.includes('单位：亿元'));
 for(const option of ['A. 274.4','B. 375.3','C. 443.0','D. 539.4'])assert.ok(ex.description.includes(option));
 for(const token of ['269-164=105','374+105r','374+105=479','选C（443.0）'])assert.ok(ex.formula.includes(token));
}

// 10.2 年均增长率正式习题：原图、百化分、平方修正与四年误差曲线。
{
 const q=questions.find(q=>q.id==='data-2010-2019-graduate-applicant-annual-growth-comparison'),m=materials.find(m=>m.id==='data-material-2010-2019-graduate-admissions');
 assert.deepEqual(q.options,['2年','3年','4年','5年']);assert.equal(q.answer,'A');assert.equal(q.materialId,m.id);
 assert.equal(q.analysis.formulaImage.src,'assets/data-analysis/annual-growth-error-n4.svg');
 const html=DA.explanationHtml(q);assert.ok(html.includes('da-analysis-image')&&html.includes('assets/data-analysis/annual-growth-error-n4.svg'));
 const invalid=JSON.parse(JSON.stringify(questions));invalid.find(x=>x.id===q.id).analysis.formulaImage.src='javascript:alert(1)';assert.throws(()=>DA.validate(materials,invalid,book),/解析图表路径/);
 assert.ok(!DA.explanationHtml(invalid.find(x=>x.id===q.id)).includes('javascript:alert(1)'));
 for(const p of [m.blocks[0].src,q.analysis.formulaImage.src]){const svg=fs.readFileSync(path.join(root,p),'utf8');assert.ok(!/<(?:script|foreignObject)\\b|\\son\\w+\\s*=|(?:href|src)\\s*=/i.test(svg));}
 const chart=fs.readFileSync(path.join(root,m.blocks[0].src),'utf8');for(const value of ["140.6","151.6","165.6","176.0","172.0","164.9","177.0","201.0","238.0","290.0","47.4","49.5","52.1","54.0","54.9","57.1","59.0","72.0","76.3","80.6"])assert.ok(chart.includes('>'+value+'</text>'));
 assert.ok(q.analysis.formula.includes('15.1')&&q.analysis.quick.includes('2018年和2019年'));
}

// 10.1 农民工人数年均增量正式题：两种用户指定速算路线。
{
 const q=questions.find(q=>q.id==='data-2017-2022-migrant-workers-average-increment'),m=materials.find(m=>m.id==='data-material-2018-2022-migrant-workers');
 assert.equal(q.materialId,m.id);assert.equal(q.knowledgeNodeId,'annual-change-average-increment');assert.equal(q.answer,'C');
 assert.deepEqual(q.options,['162','176','180','224']);
 assert.ok(q.analysis.formula.includes('28836-180=28656')&&q.analysis.formula.includes('29562-28656'));
 assert.ok(q.analysis.quick.includes('29562-28836=726')&&q.analysis.quick.includes('726+180'));
 const svg=fs.readFileSync(path.join(root,m.blocks[0].src),'utf8');
 for(const value of [28836,29077,28560,29251,29562])assert.ok(svg.includes('>'+value+'</text>'));
 for(const year of [2018,2019,2020,2021,2022])assert.ok(svg.includes('>'+year+'年</text>'));
 assert.ok(svg.includes('28000')&&svg.includes('29800')&&svg.includes('单位：万人'));
 assert.ok(!/<(?:script|foreignObject)\\b|\\son\\w+\\s*=|(?:href|src)\\s*=/i.test(svg));
}

// 10.2 增长倍数验证直接代入倍数 n，年份差 m。
{
 const group=courseTopics.find(t=>t.id==='data-topic-course-10-annual-change').contentSections.find(s=>s.id==='annual-change-average-growth-rate').subtopics.find(s=>s.id==='annual-growth-substitution');
 const route=group.items.find(i=>i.title==='路线一：增长倍数验证');
 assert.deepEqual(route,{"title":"路线一：增长倍数验证","subitems":[{"title":"第一步：计算实际增长倍数","formula":"\\[\\text{实际增长倍数}=\\frac{\\text{现期}}{\\text{基期}}\\]"},{"title":"第二步：计算代入值对应的增长倍数","description":"假设代入的年均增长倍数为 n，年份差为 m，则经过 m 年后的增长倍数为：","formula":"\\[\\text{代入增长倍数}=n^m\\]"},{"title":"第三步：比较两者大小","table":{"headers":["比较结果","判断"],"rows":[["代入增长倍数大于实际增长倍数","代入倍数偏大"],["代入增长倍数小于实际增长倍数","代入倍数偏小"]]}}]});
 assert.ok(group.items[0].description.includes('增长倍数或增长率'));
 assert.ok(DA.rich(route.subitems[1].formula).includes('data-da-tex'));
}

// 第11课11.1、11.2：用户讲授的概念及公式转换，保留原教材例题。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-11-growth-contribution');
 assert.deepEqual(lesson.contentSections,[{"id":"growth-contribution-concepts","title":"11.1 概念认识","items":[{"title":"增长贡献率","description":"部分增量占整体增量的比重。","formula":"\\[\\boxed{\\text{增长贡献率}=\\frac{\\text{部分增量}}{\\text{整体增量}}}\\]","workedExamples":[{"title":"例题：各产业对地区生产总值增长的贡献率比较","description":"2018年，某市实现地区生产总值24221.98亿元，比上年增长7.6%。其中，第一产业增加值22.09亿元，增长3.9%；第二产业增加值9961.95亿元，增长9.3%；第三产业增加值14237.94亿元，增长6.4%。现代产业中，现代服务业增加值10090.59亿元，增长7.1%；先进制造业增加值6564.83亿元，增长12.0%；高技术制造业增加值6131.20亿元，增长13.3%。四大支柱产业中，金融业增加值3067.21亿元，增长3.6%；物流业增加值2541.58亿元，增长9.4%；文化及相关产业（规模以上）增加值1560.52亿元，增长6.3%；高新技术产业增加值8296.63亿元，增长12.7%。\n\n2018年，下列产业对该市地区生产总值增长的贡献率最大的是：\nA. 第三产业；B. 现代服务业；C. 文化及相关产业；D. 高新技术产业。","formula":"1. 将增长贡献率比较转化为增量比较。\n\\[\\text{增长贡献率}=\\frac{\\text{部分增量}}{\\text{整体增量}}\\]\n四个选项的分母均为该市地区生产总值的增长量，只需比较各产业的增长量。\n2. A与C比较。\n第三产业的现期量和增长率均大于文化及相关产业，根据“大大则大”，排除C。\n3. A与B比较。\n第三产业现期量约14238亿元，增长率6.4%；现代服务业现期量约10090亿元，增长率7.1%。\n沿用第6课「增量大小比较」中现期与增速不同边的比较方法：\n\\[\\frac{14238}{10090}>1.4,\\qquad\\frac{7.1\\%}{6.4\\%}\\approx1.1\\]\n现期比明显大于反向增速比，拉平修正后基期比还会增大，因此第三产业增量更大，排除B。\n4. A与D比较。\n第三产业现期量约14238亿元，增长率6.4%；高新技术产业现期量约8296亿元，增长率12.7%。\n增长量之比可拆为基期比与增长率之比：\n\\[\\frac{\\Delta A}{\\Delta D}=\\frac{\\text{基期A}}{\\text{基期D}}\\times\\frac{r_A}{r_D}\\]\n先比较现期比与反向增速比：\n\\[\\frac{14238}{8296}\\approx1.72,\\qquad\\frac{12.7\\%}{6.4\\%}\\approx2\\]\nA的增速更低，利用拉平增长率给现期比分子补正：\n\\[r_{\\text{补}}=\\frac{12.7\\%-6.4\\%}{1+6.4\\%}\\approx6\\%\\]\n\\[\\text{基期比}\\approx1.72\\times(1+6\\%)\\]\n现期比距离2倍尚有10%以上的差距，约6%的拉平修正不足以弥补这一差距。因此基期比仍小于反向增速比：\n\\[\\frac{\\Delta A}{\\Delta D}=\\frac{\\text{基期比}}{\\text{反向增速比}}<1\\]\n高新技术产业的增长量更大，增长贡献率最大，选D。"}]},{"title":"拉动增长率","description":"部分增量占整体基期量的比重。","formula":"\\[\\boxed{\\text{拉动增长率}=\\frac{\\text{部分增量}}{\\text{整体基期量}}}\\]"}]},{"id":"growth-contribution-formula-conversion","title":"11.2 公式转换","items":[{"title":"增长贡献率的公式转换","subitems":[{"title":"使用场景","list":{"items":["当增速比或现期比比较明显时，优先采用公式转换法，将增长贡献率拆分为基期比与增速比的乘积。","当增长率适合百化分、份数法时，优先直接计算部分增量与整体增量，再求增长贡献率。"]}},{"title":"公式推导","formula":"\\[\\begin{aligned}\\text{增长贡献率}&=\\frac{\\text{部分增量}}{\\text{整体增量}}\\\\[6pt]&=\\frac{\\text{部分基期}\\times\\text{部分增速}}{\\text{整体基期}\\times\\text{整体增速}}\\\\[6pt]&=\\frac{\\text{部分基期}}{\\text{整体基期}}\\times\\frac{\\text{部分增速}}{\\text{整体增速}}\\end{aligned}\\]\n\\[\\boxed{\\text{增长贡献率}=\\text{基期比}\\times\\text{增速比}}\\]"},{"title":"计算步骤","description":"沿用第6课「增量倍数比较」的方法二：基期比 × 增长率之比。","list":{"items":["计算现期比，利用拉平增长率修正为基期比。","计算部分增速与整体增速之比。","将基期比与增速比相乘。"]}}]},{"title":"拉动增长率的公式转换","subitems":[{"title":"使用场景","description":"由于大多数题目会直接给出部分增长率，因此拉动增长率的公式转换适用范围更广，通常可以采用公式转换法进行计算。"},{"title":"公式推导","formula":"\\[\\begin{aligned}\\text{拉动增长率}&=\\frac{\\text{部分增量}}{\\text{整体基期}}\\\\[6pt]&=\\frac{\\text{部分增量}}{\\text{部分基期}}\\times\\frac{\\text{部分基期}}{\\text{整体基期}}\\\\[6pt]&=\\text{部分增速}\\times\\text{基期比}\\end{aligned}\\]\n\\[\\boxed{\\text{拉动增长率}=\\text{部分增速}\\times\\text{基期比}}\\]"},{"title":"从比重转化的角度理解","description":"部分增长率与拉动增长率的分子相同，只有分母不同。","formula":"\\[\\text{部分增长率}=\\frac{\\text{部分增量}}{\\text{部分基期}}\\]\n\\[\\text{拉动增长率}=\\frac{\\text{部分增量}}{\\text{整体基期}}\\]\n根据9.4「比重转化」：分子不变时，分式值之比等于分母比的倒数。\n\\[\\frac{\\text{拉动增长率}}{\\text{部分增长率}}=\\frac{\\text{部分基期}}{\\text{整体基期}}=\\text{基期比}\\]\n\\[\\boxed{\\text{拉动增长率}=\\text{部分增长率}\\times\\text{基期比}}\\]\n基期比的计算沿用第6课的拉平增长率方法。"}]}]},{"id":"growth-contribution-other-formulas","title":"11.3 其他公式","items":[{"title":"拉动增长率与增长贡献率的关系","formula":"\\[\\boxed{\\text{拉动增长率}=\\text{整体增速}\\times\\text{增长贡献率}}\\]","subitems":[{"title":"公式推导","formula":"\\[\\begin{aligned}\\text{拉动增长率}&=\\frac{\\text{部分增量}}{\\text{整体基期}}\\\\[6pt]&=\\frac{\\text{整体增量}}{\\text{整体基期}}\\times\\frac{\\text{部分增量}}{\\text{整体增量}}\\\\[6pt]&=\\text{整体增速}\\times\\text{增长贡献率}\\end{aligned}\\]"}]},{"title":"增长贡献率与基期比重、现期比重的关系","description":"分子、分母均可分别相加时，可以应用第7课的分式混合原理。基期比重与增长贡献率混合为现期比重。","formula":"\\[\\text{基期比重}=\\frac{\\text{部分基期}}{\\text{整体基期}}\\]\n\\[\\text{增长贡献率}=\\frac{\\text{部分增量}}{\\text{整体增量}}\\]\n\\[\\begin{aligned}\\text{现期比重}&=\\frac{\\text{部分现期}}{\\text{整体现期}}\\\\[6pt]&=\\frac{\\text{部分基期}+\\text{部分增量}}{\\text{整体基期}+\\text{整体增量}}\\end{aligned}\\]","workedExamples":[{"title":"例题一：六大重点行业的基期比重判断","description":"2015年江西省规模以上工业38个行业大类中34个突破增长，占比近九成。其中，电子、电子机械、纺织、农副产品、医药和有色等六大重点行业表现突出，分别增长16.5%、12.3%、12.3%、11.2%、10.4%、10.3%，合计实现增加值2707.0亿元，占规模以上工业的比重为37.2%，对规模以上工业增长的贡献率达46.8%。\n\n判断：2014年电子、电子机械、纺织、农副产品、医药和有色等六大重点行业占规模以上工业的比重低于37.2%。","formula":"基期比重与增长贡献率混合为现期比重。已知现期比重为37.2%，增长贡献率为46.8%。\n根据分式混合的定性判断，现期比重位于基期比重与增长贡献率之间。\n\\[\\text{基期比重}<37.2\\%<46.8\\%\\]\n因此2014年的比重低于37.2%，判断正确。"},{"title":"例题二：江苏省规模以上服务业营业收入增速","description":"2021年全年高技术服务业营业收入同比增长18.1%，对全省规模以上服务业增长贡献率达32.0%，高技术服务业营业收入占规模以上服务业比重达37.5%。\n\n2021年江苏省规模以上服务业营业收入的同比增速是（ ）。\nA. 12.8%；B. 17.6%；C. 21.9%；D. 26.5%。","formula":"方法一：公式转换与现期比估算\n\n已知部分增速为18.1%，增长贡献率为32%，现期比重为37.5%，求整体增速。\n根据11.2的增长贡献率公式转换：\n\\[\\text{增长贡献率}=\\text{基期比}\\times\\frac{\\text{部分增速}}{\\text{整体增速}}\\]\n移项：\n\\[\\text{整体增速}=18.1\\%\\times\\frac{\\text{基期比}}{32\\%}\\]\n四个选项的增速与部分增速18.1%的差距均不超过8.4个百分点，拉平增长率较小，可以用现期比近似代替基期比：\n\\[\\text{基期比}\\approx37.5\\%\\]\n\\[\\frac{37.5}{32}=1+\\frac{5.5}{32}\\approx1+17\\%\\]\n\\[\\text{整体增速}\\approx18.1\\%\\times1.17\\approx21.2\\%\\]\n最接近C（21.9%）。\n\n方法二：分式混合与选项放缩\n\n第一步：利用分母反比建立距离关系。\n设基期比重为 x，整体增长率为 r。增长贡献率32%与基期比重混合为现期比重37.5%，所以：\n\\[32\\%<37.5\\%<x\\]\n增长贡献率的分母为整体增量，基期比重的分母为整体基期。根据7.3「混合定量」，分式距离比等于分母反比：\n\\[\\frac{x-37.5\\%}{37.5\\%-32\\%}=\\frac{\\text{整体增量}}{\\text{整体基期}}=r\\]\n左侧距离为5.5个百分点，右侧距离为5.5个百分点乘以整体增速：\n\\[\\boxed{x=37.5\\%+5.5\\%\\times r}\\]\n\n第二步：结合选项放缩基期比重。\n四个选项均大于0且小于30%，因此：\n\\[0<r<30\\%\\]\n\\[\\begin{aligned}x&<37.5\\%+5.5\\%\\times30\\%\\\\&=37.5\\%+1.65\\%\\\\&=39.15\\%\\end{aligned}\\]\n为方便计算，将39.15%向上放缩至40%，得到：\n\\[\\boxed{37.5\\%<x<40\\%}\\]\n\n第三步：利用增长贡献率公式排除选项。\n\\[r=18.1\\%\\times\\frac{x}{32\\%}\\]\n判断下限：基期比重大于37.5%，显然大于32%，因此：\n\\[r>18.1\\%\\]\n排除A、B。\n判断上限：基期比重小于40%，因此：\n\\[\\begin{aligned}r&<18.1\\%\\times\\frac{40}{32}\\\\&=18.1\\%\\times1.25\\\\&\\approx22.6\\%\\end{aligned}\\]\n排除D，选C（21.9%）。全程只利用选项确定范围，不需要预先求出整体增速。\n\n联立求解\n也可以将分式混合关系与增长贡献率公式联立：\n\\[\\begin{cases}x=37.5\\%+5.5\\%\\times r\\\\[6pt]32\\%=x\\times\\dfrac{18.1\\%}{r}\\end{cases}\\]\n\\[32\\%\\times r=(37.5\\%+5.5\\%\\times r)\\times18.1\\%\\]\n解得：\n\\[r\\approx21.89\\%\\]\n选C。"}]}]}]);
 assert.deepEqual(lesson.questionIds,[]);
 const item=lesson.contentSections[0].items[0];
 assert.ok(DA.rich(item.formula).includes('data-da-tex'));
 assert.ok(DA.rich(item.workedExamples[0].formula).includes('data-da-tex'));
}

{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-11-growth-contribution');
 assert.deepEqual(lesson.contentSections.map(s=>s.id),['growth-contribution-concepts','growth-contribution-formula-conversion','growth-contribution-other-formulas']);
 assert.ok(DA.rich(lesson.contentSections[0].items[1].formula).includes('data-da-tex'));
 for(const item of lesson.contentSections[1].items)for(const sub of item.subitems)if(sub.formula)assert.ok(DA.rich(sub.formula).includes('data-da-tex'));
 assert.equal(lesson.contentSections[0].items[0].workedExamples.length,1);
 assert.deepEqual(lesson.questionIds,[]);
}

// 11.3 用户确认的两个知识点与两道教材例题。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-11-growth-contribution');
 const s=lesson.contentSections.find(x=>x.id==='growth-contribution-other-formulas');
 assert.deepEqual(s,{"id":"growth-contribution-other-formulas","title":"11.3 其他公式","items":[{"title":"拉动增长率与增长贡献率的关系","formula":"\\[\\boxed{\\text{拉动增长率}=\\text{整体增速}\\times\\text{增长贡献率}}\\]","subitems":[{"title":"公式推导","formula":"\\[\\begin{aligned}\\text{拉动增长率}&=\\frac{\\text{部分增量}}{\\text{整体基期}}\\\\[6pt]&=\\frac{\\text{整体增量}}{\\text{整体基期}}\\times\\frac{\\text{部分增量}}{\\text{整体增量}}\\\\[6pt]&=\\text{整体增速}\\times\\text{增长贡献率}\\end{aligned}\\]"}]},{"title":"增长贡献率与基期比重、现期比重的关系","description":"分子、分母均可分别相加时，可以应用第7课的分式混合原理。基期比重与增长贡献率混合为现期比重。","formula":"\\[\\text{基期比重}=\\frac{\\text{部分基期}}{\\text{整体基期}}\\]\n\\[\\text{增长贡献率}=\\frac{\\text{部分增量}}{\\text{整体增量}}\\]\n\\[\\begin{aligned}\\text{现期比重}&=\\frac{\\text{部分现期}}{\\text{整体现期}}\\\\[6pt]&=\\frac{\\text{部分基期}+\\text{部分增量}}{\\text{整体基期}+\\text{整体增量}}\\end{aligned}\\]","workedExamples":[{"title":"例题一：六大重点行业的基期比重判断","description":"2015年江西省规模以上工业38个行业大类中34个突破增长，占比近九成。其中，电子、电子机械、纺织、农副产品、医药和有色等六大重点行业表现突出，分别增长16.5%、12.3%、12.3%、11.2%、10.4%、10.3%，合计实现增加值2707.0亿元，占规模以上工业的比重为37.2%，对规模以上工业增长的贡献率达46.8%。\n\n判断：2014年电子、电子机械、纺织、农副产品、医药和有色等六大重点行业占规模以上工业的比重低于37.2%。","formula":"基期比重与增长贡献率混合为现期比重。已知现期比重为37.2%，增长贡献率为46.8%。\n根据分式混合的定性判断，现期比重位于基期比重与增长贡献率之间。\n\\[\\text{基期比重}<37.2\\%<46.8\\%\\]\n因此2014年的比重低于37.2%，判断正确。"},{"title":"例题二：江苏省规模以上服务业营业收入增速","description":"2021年全年高技术服务业营业收入同比增长18.1%，对全省规模以上服务业增长贡献率达32.0%，高技术服务业营业收入占规模以上服务业比重达37.5%。\n\n2021年江苏省规模以上服务业营业收入的同比增速是（ ）。\nA. 12.8%；B. 17.6%；C. 21.9%；D. 26.5%。","formula":"方法一：公式转换与现期比估算\n\n已知部分增速为18.1%，增长贡献率为32%，现期比重为37.5%，求整体增速。\n根据11.2的增长贡献率公式转换：\n\\[\\text{增长贡献率}=\\text{基期比}\\times\\frac{\\text{部分增速}}{\\text{整体增速}}\\]\n移项：\n\\[\\text{整体增速}=18.1\\%\\times\\frac{\\text{基期比}}{32\\%}\\]\n四个选项的增速与部分增速18.1%的差距均不超过8.4个百分点，拉平增长率较小，可以用现期比近似代替基期比：\n\\[\\text{基期比}\\approx37.5\\%\\]\n\\[\\frac{37.5}{32}=1+\\frac{5.5}{32}\\approx1+17\\%\\]\n\\[\\text{整体增速}\\approx18.1\\%\\times1.17\\approx21.2\\%\\]\n最接近C（21.9%）。\n\n方法二：分式混合与选项放缩\n\n第一步：利用分母反比建立距离关系。\n设基期比重为 x，整体增长率为 r。增长贡献率32%与基期比重混合为现期比重37.5%，所以：\n\\[32\\%<37.5\\%<x\\]\n增长贡献率的分母为整体增量，基期比重的分母为整体基期。根据7.3「混合定量」，分式距离比等于分母反比：\n\\[\\frac{x-37.5\\%}{37.5\\%-32\\%}=\\frac{\\text{整体增量}}{\\text{整体基期}}=r\\]\n左侧距离为5.5个百分点，右侧距离为5.5个百分点乘以整体增速：\n\\[\\boxed{x=37.5\\%+5.5\\%\\times r}\\]\n\n第二步：结合选项放缩基期比重。\n四个选项均大于0且小于30%，因此：\n\\[0<r<30\\%\\]\n\\[\\begin{aligned}x&<37.5\\%+5.5\\%\\times30\\%\\\\&=37.5\\%+1.65\\%\\\\&=39.15\\%\\end{aligned}\\]\n为方便计算，将39.15%向上放缩至40%，得到：\n\\[\\boxed{37.5\\%<x<40\\%}\\]\n\n第三步：利用增长贡献率公式排除选项。\n\\[r=18.1\\%\\times\\frac{x}{32\\%}\\]\n判断下限：基期比重大于37.5%，显然大于32%，因此：\n\\[r>18.1\\%\\]\n排除A、B。\n判断上限：基期比重小于40%，因此：\n\\[\\begin{aligned}r&<18.1\\%\\times\\frac{40}{32}\\\\&=18.1\\%\\times1.25\\\\&\\approx22.6\\%\\end{aligned}\\]\n排除D，选C（21.9%）。全程只利用选项确定范围，不需要预先求出整体增速。\n\n联立求解\n也可以将分式混合关系与增长贡献率公式联立：\n\\[\\begin{cases}x=37.5\\%+5.5\\%\\times r\\\\[6pt]32\\%=x\\times\\dfrac{18.1\\%}{r}\\end{cases}\\]\n\\[32\\%\\times r=(37.5\\%+5.5\\%\\times r)\\times18.1\\%\\]\n解得：\n\\[r\\approx21.89\\%\\]\n选C。"}]}]});
 assert.deepEqual(lesson.questionIds,[]);
 for(const item of s.items){assert.ok(DA.rich(item.formula).includes('data-da-tex'));for(const ex of item.workedExamples||[])assert.ok(DA.rich(ex.formula).includes('data-da-tex'));}
 const ex=s.items[1].workedExamples[1];
 for(const token of ['39.15','40','21.2','21.89','22.6','排除A、B','排除D'])assert.ok(ex.formula.includes(token));
}


// 第13课：假设代入判断增量范围，保留方向示意，不加入数字例题。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-13-assumption-substitution');
 assert.deepEqual(lesson.contentSections.map(s=>s.title),['13.1 判断范围','13.2 代入选项精算']);
 assert.deepEqual(lesson.questionIds,[]);
 const item=lesson.contentSections[0].items[0];
 assert.equal(item.title,'判断增量范围');
 const [positive,negative,rule]=item.subitems;
 assert.ok(positive.description.includes('之间')&&negative.description.includes('更外侧'));
 assert.deepEqual(positive.subitems.map(s=>s.formula),["\\[\\text{假设增量}\\longrightarrow\\boxed{\\text{实际增量}}\\longrightarrow\\text{计算增量}\\]","\\[\\text{计算增量}\\longleftarrow\\boxed{\\text{实际增量}}\\longleftarrow\\text{假设增量}\\]"]);
 assert.deepEqual(negative.subitems.map(s=>s.formula),["\\[\\text{假设减少量}\\longrightarrow\\text{计算减少量}\\longrightarrow\\boxed{\\text{实际减少量}}\\]","\\[\\boxed{\\text{实际减少量}}\\longleftarrow\\text{计算减少量}\\longleftarrow\\text{假设减少量}\\]"]);
 for(const group of [positive,negative]) {
  assert.ok(DA.rich(group.formula).includes('data-da-tex'));
  for(const diagram of group.subitems) assert.ok(DA.rich(diagram.formula).includes('data-da-tex'));
 }
 assert.equal(rule.table.rows.length,3);
 assert.ok(!JSON.stringify(item).includes('workedExamples'));
}


// 第13课判断基期范围：用户提供的教材例题，独立于增量范围。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-13-assumption-substitution');
 const items=lesson.contentSections[0].items;
 assert.deepEqual(items.map(i=>i.title),['判断增量范围','判断基期范围','判断整体量','判断均值']);
 assert.deepEqual(items[1],{"title":"判断基期范围","description":"先假设基期量，再乘以增长倍数得到计算现期，与实际现期比较，判断假设基期偏大还是偏小。","formula":"\\[\\text{计算现期}=\\text{假设基期}\\times(1+r)\\]","workedExamples":[{"title":"例题：全国国有美术馆展览次数","description":"2016年全年全国国有美术馆共举办展览6146次，比上年增长16.8%。\n\n问：2015年，全国国有美术馆共举办展览是否超过5000次？","formula":"假设基期为5000，计算现期：\n\\[\\begin{aligned}5000\\times(1+16.8\\%)&=5000+840\\\\&=5840\\end{aligned}\\]\n\\[5840<6146\\]\n计算现期小于实际现期，说明假设基期偏低。\n\\[\\boxed{\\text{实际基期}>5000}\\]\n因此，2015年全国国有美术馆共举办展览超过5000次。"}]});
 assert.ok(DA.rich(items[1].formula).includes('data-da-tex'));
 assert.ok(DA.rich(items[1].workedExamples[0].formula).includes('data-da-tex'));
 assert.equal(5000*(1+0.168),5840);
 assert.ok(5840<6146);
}


// 第13课判断整体量、判断均值：按用户教材原例题录入。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-13-assumption-substitution');
 const items=lesson.contentSections[0].items;
 assert.deepEqual(items.map(i=>i.title),['判断增量范围','判断基期范围','判断整体量','判断均值']);
 const total=items[2].workedExamples[0];
 assert.ok(total.description.includes('3.57万人')&&total.description.includes('8.84%')&&total.description.includes('2090人'));
 assert.ok(total.formula.includes('40\\times8.84\\%=3.536')&&total.formula.includes('3.536<3.57')&&total.formula.includes('超过40万人'));
 const mean=items[3].workedExamples[0];
 assert.ok(mean.description.includes('A市GDP')&&mean.description.includes('南京市人均GDP'));
 assert.ok(mean.formula.includes('954.7\\times18=17184.6')&&mean.formula.includes('17184.6<17421')&&mean.formula.includes('超过18万元'));
 assert.equal(items[2].workedExamples.length,1);
 assert.equal(items[3].workedExamples.length,1);
}


// 第13课13.2代入选项精算：仅录入用户教材原文，不扩展公式或例题。
{
 const lesson=courseTopics.find(t=>t.id==='data-topic-course-13-assumption-substitution');
 const section=lesson.contentSections[1];
 assert.equal(section.id,'assumption-substitution-option-precision');
 assert.equal(section.title,'13.2 代入选项精算');
 assert.equal(section.description.includes('选项越近，假设代入精算越准'),true);
 assert.deepEqual(section.items,[{"title":"2010年全国增值税增长量","workedExamples":[{"title":"（2012山东）","description":"2010年增值税收入21091.95亿元，同比增长14.1%，比上年同期增速加快了11.4个百分点。\n\n问：2010年全国增值税比2009年增长了约多少亿元？\n\nA. 2610　B. 2608　C. 2606　D. 2604","formula":"观察到选项特别靠近，考虑代入精算。\n假设增量为2602，则基期：\n\\[21092-2602=18490\\]\n计算增量：\n\\[18490\\times14.1\\%=2607.09\\]\n计算增量大于假设增量，因此：\n\\[2602<\\text{实际增量}<2607.09\\]\n排除A、B。剩余C、D中，2606更接近计算增量2607.09，2604相距较远，选择C。"}]}]);
 const ex=section.items[0].workedExamples[0];
 assert.ok(ex.description.includes('21091.95亿元')&&ex.description.includes('14.1%')&&ex.description.includes('11.4个百分点'));
 assert.ok(ex.description.includes('A. 2610')&&ex.description.includes('B. 2608')&&ex.description.includes('C. 2606')&&ex.description.includes('D. 2604'));
 assert.ok(ex.formula.includes('21092-2602=18490')&&ex.formula.includes('14.1')&&ex.formula.includes('2607.09'));
 assert.ok(ex.formula.includes('2602<')&&ex.formula.includes('实际增量')&&ex.formula.includes('2607.09')&&ex.formula.includes('选择C'));
 const assumedBase=21092-2602,calculatedIncrement=assumedBase*0.141;
 assert.equal(assumedBase,18490);
 assert.ok(Math.abs(calculatedIncrement-2607.09)<1e-9);
 assert.ok(calculatedIncrement>2606&&calculatedIncrement<2608);
 assert.ok(Math.abs(calculatedIncrement-2606)<Math.abs(calculatedIncrement-2604));
}

// 2017年一般公共预算支出：份数法正式习题，完整材料与答案核验。
{
 const q=questions.find(q=>q.id==="data-2017-public-budget-expenditure-increase-over-100");
 const m=materials.find(m=>m.id===q.materialId);
 assert.equal(q.knowledgeNodeId,'parts-method');
 assert.equal(q.answer,'D');
 assert.deepEqual(q.options,['3','4','5','6']);
 assert.deepEqual(m.blocks[0],{"type":"table","columns":["支出项目","金额（亿元）","同比增长（%）"],"rows":[["教育支出","3945","16.7%"],["科学技术支出","539","31.0%"],["文化体育与传媒支出","283","16.2%"],["社会保障和就业支出","4883","25.9%"],["医疗卫生与计划生育支出","1850","26.5%"],["城乡社区支出","2059","4.5%"],["农林水支出","1567","5.0%"],["交通运输支出","947","13.2%"],["住房保障支出","691","34.5%"],["债务付息支出","642","16.4%"]],"caption":"2017年1～2月全国一般公共预算主要支出情况"});
 const matching=m.blocks[0].rows.filter(([,a,r])=>Number(a)*parseFloat(r)/(100+parseFloat(r))>100).map(([name])=>name);
 assert.deepEqual(matching,["教育支出","科学技术支出","社会保障和就业支出","医疗卫生与计划生育支出","交通运输支出","住房保障支出"]);
 assert.equal(Number(q.options[3]),matching.length);
 for(const token of ['3945','539','283','4883','1850','2059','1567','947','691','642','选D'])assert.ok(q.analysis.quick.includes(token));
 assert.ok(DA.rich(q.analysis.quick).includes('data-da-tex'));
 assert.equal(courseTopics.find(t=>t.id==='data-topic-course-04-estimation').questionIds.filter(x=>x===q.id).length,1);
}

// 2018年C市房地产开发投资增量：错位相减与化除为乘误差修正。
{
 const q=questions.find(q=>q.id==="data-2018-c-city-real-estate-investment-growth-amount");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2018年1—7月，C市房地产开发投资2272.61亿元，同比增长9.0%。"}]);
 assert.equal(q.knowledgeNodeId,'division-to-multiplication');
 assert.deepEqual(q.options,['2272.61','204.53','187.65','323.31']);
 assert.equal(q.answer,'C');
 assert.ok(q.analysis.formula.includes('22730-2273')&&q.analysis.formula.includes('20457')&&q.analysis.formula.includes('204.57'));
 assert.ok(q.analysis.quick.includes('18.4')&&q.analysis.quick.includes('186.17')&&q.analysis.quick.includes('选C'));
 assert.ok(q.analysis.trap.includes('204.53'));
 assert.equal(22730-2273,20457);
 const actual=2272.61*0.09/1.09;
 assert.equal(actual.toFixed(2),'187.65');
 assert.equal((2272.61*0.09).toFixed(2),'204.53');
 assert.ok(DA.rich(q.analysis.formula).includes('data-da-tex')&&DA.rich(q.analysis.quick).includes('data-da-tex'));
 assert.equal(estimation.questionIds.filter(x=>x===q.id).length,1);
}

// 2014年上海股票成交金额：百化分与事前修正。
{
 const q=questions.find(q=>q.id==="data-2014-shanghai-stock-turnover-growth-amount");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2014年上海市股票成交金额37.72万亿元，增长63.8%。"}]);
 assert.equal(q.knowledgeNodeId,'division');
 assert.deepEqual(q.options,['10','12','15','18']);
 assert.equal(q.answer,'C');
 assert.ok(q.analysis.formula.includes('63.8')&&q.analysis.formula.includes('66.7')&&q.analysis.formula.includes('37.72'));
 assert.ok(q.analysis.quick.includes('35')&&q.analysis.quick.includes('14')&&q.analysis.quick.includes('选C'));
 assert.equal(35/5*2,14);
 const actual=37.72*.638/1.638;
 assert.equal(q.options.map(Number).reduce((a,b)=>Math.abs(a-actual)<Math.abs(b-actual)?a:b),15);
 assert.ok(DA.rich(q.analysis.formula).includes('data-da-tex')&&DA.rich(q.analysis.quick).includes('data-da-tex'));
 assert.equal(scaling.questionIds.filter(x=>x===q.id).length,1);
}

// 2011年城乡居民收入增量差：相同增速百化分。
{
 const q=questions.find(q=>q.id==="data-2011-urban-rural-income-increment-difference");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2011年，城镇居民人均可支配收入21810元，比2002年增长1.8倍，农村居民人均纯收入6977元，比2002年增长1.8倍。"}]);
 assert.equal(q.knowledgeNodeId,'division');
 assert.deepEqual(q.options,['9535.5','5297.5','8240.6','11528.9']);
 assert.equal(q.answer,'A');
 assert.ok(q.analysis.formula.includes('180')&&q.analysis.formula.includes('20')&&q.analysis.formula.includes('14'));
 assert.ok(q.analysis.quick.includes('14833')&&q.analysis.quick.includes('1059.5')&&q.analysis.quick.includes('9535.5')&&q.analysis.quick.includes('选A'));
 assert.equal((21810-6977)/14*9,9535.5);
 assert.ok(DA.rich(q.analysis.formula).includes('data-da-tex')&&DA.rich(q.analysis.quick).includes('data-da-tex'));
 assert.equal(scaling.questionIds.filter(x=>x===q.id).length,1);
}

// 2014年E省GDP增量：化除为乘、反向凑整及误差方向判断。
{
 const q=questions.find(q=>q.id==="data-2014-e-province-gdp-increase-first-half");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2014年上半年，E省实现地区生产总值（GDP）为5141.7亿元，增长率为6.8%。"}]);
 assert.equal(q.knowledgeNodeId,'division-to-multiplication');
 assert.deepEqual(q.options,['4814.3','349.6','5491.3','327.4']);
 assert.equal(q.answer,'D');
 assert.ok(q.analysis.formula.includes('5000')&&q.analysis.formula.includes('350'));
 assert.ok(q.analysis.quick.includes('349.6')&&q.analysis.quick.includes('327.4')&&q.analysis.quick.includes('选D'));
 const actual=5141.7*.068/1.068;
 assert.equal(actual.toFixed(1),'327.4');
 assert.ok(350>5141.7*.068&&5141.7*.068>actual);
 assert.ok(DA.rich(q.analysis.formula).includes('data-da-tex'));
 assert.equal(estimation.questionIds.filter(x=>x===q.id).length,1);
}

// 2017年文化产业营业收入增长量：增速近似及结果值修正。
{
 const q=questions.find(q=>q.id==="data-2017-cultural-industry-revenue-growth-amount");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2017年全国规模以上文化及相关产业企业营业收入合计数为91950亿元，比上年增长10.8%。"}]);
 assert.equal(q.knowledgeNodeId,'division-to-multiplication');
 assert.deepEqual(q.options,['8836','8963','9836','9863']);
 assert.equal(q.answer,'B');
 for(const token of ['10.8','11.1','9195'])assert.ok(q.analysis.formula.includes(token));
 for(const token of ['0.3个百分点','2.7','8947','选B'])assert.ok(q.analysis.quick.includes(token));
 const actual=91950*.108/1.108;
 assert.equal(Math.round(actual),8963);
 const corrected=9195*(1-.027);
 assert.equal(Math.round(corrected),8947);
 assert.equal(q.options.map(Number).reduce((a,b)=>Math.abs(a-corrected)<Math.abs(b-corrected)?a:b),8963);
 assert.ok(DA.rich(q.analysis.formula).includes('data-da-tex')&&DA.rich(q.analysis.quick).includes('data-da-tex'));
 assert.equal(estimation.questionIds.filter(x=>x===q.id).length,1);
}

// 全国实用新型专利授权：完整13个月图表与线段法。
{
 const q=questions.find(q=>q.id==="data-2021-feb-utility-model-patent-grant-growth");
 const m=materials.find(m=>m.id===q.materialId);
 assert.equal(q.knowledgeNodeId,'fraction-mix-quantitative');
 assert.equal(q.answer,'D');
 assert.deepEqual(q.options,['低于50%','在50%～100%之间','在100%～150%之间','高于150%']);
 assert.deepEqual(m.blocks,[{"type":"image","src":"assets/data-analysis/utility-model-patent-grants-2020-2021.svg","alt":"2020年1月-2021年1月全国实用新型专利申请授权情况。职务专利申请授权数、非职务专利申请授权数（万件）、总授权数同比增速（%）：2020年1月：11.1、1.5、-13.1%；2020年2月：10.0、1.3、9.7%；2020年3月：9.2、1.4、-16.5%；2020年4月：18.4、2.2、57.3%；2020年5月：18.7、2.2、78.6%；2020年6月：23.0、2.9、110.6%；2020年7月：22.0、3.3、83.3%；2020年8月：19.4、3.2、54.8%；2020年9月：19.6、3.3、92.4%；2020年10月：19.1、3.4、97.4%；2020年11月：17.3、3.0、37.2%；2020年12月：19.3、3.2、30.8%；2021年1月：15.2、2.4、39.7%。"}]);
 assert.ok(q.analysis.locate.includes('12.6')&&q.analysis.locate.includes('11.3'));
 assert.ok(q.analysis.quick.includes('160')&&q.analysis.quick.includes('选D'));
 assert.ok(DA.explanationHtml(q).includes("assets/data-analysis/utility-model-patent-growth-mix-line.svg"));
 assert.ok(DA.materialHtml(m).includes("assets/data-analysis/utility-model-patent-grants-2020-2021.svg"));
 assert.ok(100+(100-39.7)*12.6/11.3>160);
}

// 2016年分行业农民工收入：同边排除与增量大小比较。
{
 const q=questions.find(q=>q.id==="data-2016-migrant-worker-industry-income-increment-max");
 const m=materials.find(m=>m.id===q.materialId);
 assert.equal(q.knowledgeNodeId,'flatten-growth-increment-comparison');
 assert.equal(q.answer,'A');
 assert.deepEqual(q.options,["制造业","交通运输、仓储和邮政业","建筑业","居民服务、修理和其他服务业"]);
 assert.deepEqual(m.blocks,[{"type":"image","src":"assets/data-analysis/migrant-worker-industry-income-2016.svg","alt":"图 2016年分行业农民工月均收入及增速。月均收入（元）、增速（%）：制造业：3233、8.9%；建筑业：3687、5.1%；批发和零售业：2839、4.5%；交通运输、仓储和邮政业：3775、6.2%；住宿和餐饮业：2872、5.5%；居民服务、修理和其他服务业：2851、6.1%。"}]);
 assert.ok(q.analysis.formula.includes('排除C、D'));
 assert.ok(q.analysis.quick.includes('3775')&&q.analysis.quick.includes('3233')&&q.analysis.quick.includes('1.4')&&q.analysis.quick.includes('2.5')&&q.analysis.quick.includes('选A'));
 assert.ok(3775/3233*(1+.027/1.062)<8.9/6.2);
 assert.ok([ [3775,6.2],[3687,5.1],[2851,6.1] ].every(([a,r])=>3233*8.9/108.9>a*r/(100+r)));
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.ok(DA.materialHtml(m).includes("assets/data-analysis/migrant-worker-industry-income-2016.svg"));
}

// 广东西翼与山区科技拨款增量比：交叉凑整，分母补正。
{
 const q=questions.find(q=>q.id==="data-2019-guangdong-west-mountain-science-funding-increment-ratio");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2019年，全省地方财政科技拨款额为1168.79亿元，同比增长13.0%。按区域分，珠三角地区1047.40亿元，增长11.2%；东翼13.46亿元，减少10.7%；西翼12.05亿元，增长32.1%；山区32.59亿元，增长12.3%。"}]);
 assert.equal(q.knowledgeNodeId,'flatten-growth-increment-comparison');
 assert.deepEqual(q.options,['0.82','2.70','0.37','1.22']);
 assert.equal(q.answer,'A');
 assert.ok(q.analysis.formula.includes('12.05')&&q.analysis.formula.includes('32.59'));
 assert.ok(q.analysis.quick.includes('分母补正')&&q.analysis.quick.includes('1.12')&&q.analysis.quick.includes('0.82'));
 assert.equal(((12.05*.321/1.321)/(32.59*.123/1.123)).toFixed(2),'0.82');
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.equal(lesson06.questionIds.filter(x=>x===q.id).length,1);
}

// 城乡零售额增量比：同步凑整与分子补正。
{
 const q=questions.find(q=>q.id==="data-2020-dec-urban-rural-retail-increment-ratio");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"按经营单位所在地分，2020年12月份，城镇消费品零售额34706亿元，同比增长4.4%；乡村消费品零售额5860亿元，增长5.9%。"}]);
 assert.equal(q.knowledgeNodeId,'flatten-growth-increment-comparison');
 assert.deepEqual(q.options,['3.4','4.2','4.5','4.9']);
 assert.equal(q.answer,'C');
 for(const token of ['1.5','1.044','1.4'])assert.ok(q.analysis.formula.includes(token));
 for(const token of ['840','35546','36000','6000','4.5','选C'])assert.ok(q.analysis.quick.includes(token));
 assert.equal(((34706*.044/1.044)/(5860*.059/1.059)).toFixed(1),'4.5');
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.equal(lesson06.questionIds.filter(x=>x===q.id).length,1);
}

// 农民工同比增量多多少倍：反向现期比与适度估算。
{
 const q=questions.find(q=>q.id==="data-2022-local-outgoing-migrant-worker-increment-multiple");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2022年全国农民工总量29562万人，比上年增加311万人。其中，本地农民工12372万人，增长2.43%；外出农民工17190万人，增长0.10%。"}]);
 assert.equal(q.knowledgeNodeId,'flatten-growth-increment-comparison');
 assert.deepEqual(q.options,['16','19','24','27']);
 assert.equal(q.answer,'A');
 for(const token of ['24.3','172','124','1.4'])assert.ok(q.analysis.formula.includes(token));
 for(const token of ['0.7','17-1=16','选A'])assert.ok(q.analysis.quick.includes(token));
 const actual=(12372*.0243/1.0243)/(17190*.001/1.001)-1;
 assert.equal(q.options.map(Number).reduce((a,b)=>Math.abs(a-actual)<Math.abs(b-actual)?a:b),16);
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.equal(lesson06.questionIds.filter(x=>x===q.id).length,1);
}

// 文化行业基期计算：份数粗估与放缩精算。
{
 const q=questions.find(q=>q.id==="data-2023-cultural-industry-highest-revenue-base");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"分行业类别看，新闻信息服务实现营业收入12203亿元，同比增长14.9%；内容创作生产19857亿元，同比增长10.3%；创意设计服务14973亿元，同比增长9.6%；文化传播渠道10712亿元，同比增长12.4%；文化投资运营473亿元，同比增长27.7%；文化娱乐休闲服务1289亿元，同比增长67.2%；文化生产和中介服务10894亿元，同比下降1.5%；文化装备生产4443亿元，同比下降4.3%；文化消费终端生产16775亿元，同比增长2.1%。"}]);
 assert.equal(q.knowledgeNodeId,'scaling-fallback');
 assert.deepEqual(q.options,["不到1.4万亿元","1.4～1.8万亿元","1.8～2.2万亿元","超过2.2万亿元"]);
 assert.equal(q.answer,'C');
 for(const token of ['19857','1805','18052'])assert.ok(q.analysis.formula.includes(token));
 for(const token of ['11030','11111','144','20001','18000.9','选C'])assert.ok(q.analysis.formula.includes(token));
 assert.equal(q.analysis.quickTitle,'方法二 · 假设代入，判断基期范围');
 for(const token of ['18000','1854','19854<19857','选C'])assert.ok(q.analysis.quick.includes(token));
 assert.equal(18000+18000*.103,19854);
 assert.ok(DA.explanationHtml(q).includes(q.analysis.quickTitle));
 assert.ok(19857/1.103>18000&&19857/1.103<22000);
 assert.equal(20001*9/10,18000.9);
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.equal(estimation.questionIds.filter(x=>x===q.id).length,1);
}

 
// 份数法事后修正：两种方法均明确增量与基期的反向加减。
for(const method of partsCorrection.subitems.slice(0,2)){
 assert.ok(method.formula.includes(String.raw`\Delta_{\text{估}}+\Delta_{\text{补}}`));
 assert.ok(method.formula.includes(String.raw`\text{基期}_{\text{估}}-\Delta_{\text{补}}`));
 assert.ok(method.example.includes('求增量')&&method.example.includes('求基期'));
}
assert.deepEqual(partsCorrection.subitems[1].subitems[0].table.rows,[['估小（r＞t）','加补偿量的绝对值','减补偿量的绝对值'],['估大（r＜t）','减补偿量的绝对值','加补偿量的绝对值']]);
assert.equal(6902-1150-115,5637);
assert.equal(Math.round(5752-5752*.02),5637);

// 2024工业企业营业成本基期：转换为增量后判断选项间距。
{
 const q=questions.find(q=>q.id==="data-2024-industrial-enterprise-operating-cost-2023-base");
 const m=materials.find(m=>m.id===q.materialId);
 assert.deepEqual(m.blocks,[{type:'paragraph',text:"2024年，全国规模以上工业企业实现营业收入137.77万亿元，比上年增长2.1%；发生营业成本117.31万亿元，比上年增长2.5%；营业收入利润率为5.39%，比上年下降0.30个百分点。全国规模以上工业企业每百元营业收入中的成本为85.16元，比上年增加0.36元；每百元营业收入中的费用为8.59元，比上年减少0.01元；每百元资产实现的营业收入为79.5元，比上年末减少2.7元；人均营业收入为186.1万元，比上年末增加6.9万元；产成品存货周转天数为19.2天，比上年末增加0.1天。"}]);
 assert.equal(q.knowledgeNodeId,'division-to-multiplication');
 assert.deepEqual(q.options,["114.4万亿元","114.7万亿元","115.4万亿元","117.3万亿元"]);
 assert.equal(q.answer,'A');
 for(const token of ['2.9','2.6','1.9','11.5','不到1%'])assert.ok(q.analysis.formula.includes(token));
 for(const token of ['2.925','114.375','选择A'])assert.ok(q.analysis.quick.includes(token));
 assert.ok((114.7-114.4)/114.4<.01);
 assert.ok((2.9-2.6)/2.6>.10);
 assert.ok(Math.abs(117*.025-2.925)<1e-9);
 const actual=117.31/1.025;
 assert.equal([114.4,114.7,115.4,117.3].reduce((a,b)=>Math.abs(a-actual)<Math.abs(b-actual)?a:b),114.4);
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.equal(estimation.questionIds.filter(x=>x===q.id).length,1);
}

// 文化产业人均产值：现期比、基期比放缩计算。
{
 const q=questions.find(q=>q.id==="data-2012-cultural-industry-per-worker-output-decline");
 const m=materials.find(m=>m.id===q.materialId);
 assert.equal(q.knowledgeNodeId,'growth-rate-decomposition');
 assert.equal(q.answer,'B');
 assert.deepEqual(q.options,["3.5%","7.5%","1.5万元","2万元"]);
 assert.deepEqual(m.blocks,[{"type":"image","src":"assets/data-analysis/city-cultural-industry-2008-2012.svg","alt":"某市2008年至2012年文化产业发展状况。文化产业总产值（万元）、从业人口总数（百人）：2008年：4526、2.7；2009年：4571、4.2；2010年：4310、2.4；2011年：4695、3.5；2012年：4840、3.9。"}]);
 assert.ok(q.analysis.formula.includes('496')&&q.analysis.formula.includes('12.4')&&q.analysis.formula.includes('13.4'));
 assert.ok(q.analysis.quick.includes('7.5')&&q.analysis.quick.includes('选B'));
 assert.equal(496/40,12.4);
 assert.ok(Math.abs((1-(4840/390)/(4695/350))*100-7.5)<.2);
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.ok(DA.materialHtml(m).includes("assets/data-analysis/city-cultural-industry-2008-2012.svg"));
 assert.equal(lesson05.questionIds.filter(x=>x===q.id).length,1);
}

// 民办高校校均图书：分母拉平后观察增长倍数。
{
 const q=questions.find(q=>q.id==="data-2012-private-college-average-books-increase-multiple");
 const m=materials.find(m=>m.id===q.materialId);
 assert.equal(q.knowledgeNodeId,'growth-rate-decomposition');
 assert.equal(q.answer,'A');
 assert.deepEqual(q.options,["1.3","2.1","2.9","3.7"]);
 assert.deepEqual(m.blocks,[{"type":"paragraph","text":"2011—2012学年度某市共有普通高等学校89所，其中中央部委所属高校36所（包括教育部所属高校25所，其他部委所属高校11所），市属高校53所（包括公办高校38所，民办高校15所）。"},{"type":"image","src":"assets/data-analysis/city-college-conditions-2011-2012.svg","alt":"2011—2012学年度某市普通高等学校基本办学条件情况。列：学校（机构）名称、占地面积（平方米）、一般图书（万册）、固定资产总值（万元）总计、其中教学科研仪器设备、学校产权建筑面积（平方米）。总计，41191091，9522，9250496，2743931，30861538；一、中央部委所属，25354119，6012，6239056，1759337，21178115；1. 教育部所属，18238410，4614，4797211，1340641，15147474；2. 其他部委所属，7115709，1398，1441845，418696，6030641；二、市属，15836972，3510，3016440，984594，9683423；（一）公办，12620706，2802，2551252，927732，8237820；1. 地方教育部门所属，7335128，2223，1908410，805895，6011475；2. 地方非教育部门所属，5285578，579，?，121837，2226345；（二）民办，3216266，708，465188，56862，1445603。"}]);
 for(const token of ['4248','9522','90','减1','选A'])assert.ok(q.analysis.quick.includes(token));
 assert.equal(708*6,4248);
 assert.equal((9522/89/(708/15)-1).toFixed(1),'1.3');
 assert.ok(DA.explanationHtml(q).includes('data-da-tex'));
 assert.ok(DA.materialHtml(m).includes("assets/data-analysis/city-college-conditions-2011-2012.svg"));
 assert.equal(lesson05.questionIds.filter(x=>x===q.id).length,1);
}
