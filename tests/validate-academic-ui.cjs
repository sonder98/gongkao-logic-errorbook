const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=require('./app-source.cjs').readAppSource(),css=read('styles/academic-theme.css'),sw=read('sw.js'),layout=read('src/practice/single-scroll.js');
const practiceCss=read('styles/single-scroll.css');
assert.ok(practiceCss.includes('Practice text hierarchy · 2026-11-20'),'Practice type hierarchy must remain enforced');
for(const selector of ['#practiceView #card .title','#practiceView #card .stem','#practiceView #card .ask','#practiceView #card .choice'])
 assert.ok(practiceCss.includes(selector),'Missing practice text style: '+selector);
const ids=['academicKnowledgeMode','academicPracticeMode','academicReadingRail',
 'tabKnowledge','tabPractice','tabFormalKnowledge','tabFormalPractice',
 'tabDataKnowledge','tabDataPractice','knowledgeNav','knowledgeCard','questionList',
 'card','scratchCanvas','saveNote','saveCloudConfig','review','show','replaceAnalysis'];
for(const id of ids)assert.ok(html.includes('id="'+id+'"'),'Missing UI control '+id);
assert.ok(html.includes('href="styles/academic-theme.css"'),'Academic theme must load after styles/data-analysis.css');
assert.ok(sw.includes("'./styles/academic-theme.css'"),'PWA must cache the approved theme for offline use');
assert.ok(html.includes('src="src/practice/single-scroll.js"'),'Single-scroll library integration must load');
assert.ok(html.includes('src="src/knowledge/knowledge-renderer.js"'),'Knowledge renderer module must load before the app entry');
assert.ok(sw.includes("'./src/knowledge/knowledge-renderer.js'"),'Offline shell must cache the knowledge renderer');
assert.ok(html.includes('ExamKnowledgeRenderer.create'),'Knowledge markup must be delegated through the renderer API');
assert.doesNotThrow(()=>new Function(read('src/knowledge/knowledge-renderer.js')),'Knowledge renderer module must parse');
assert.ok(html.includes('href="styles/single-scroll.css"'),'Single-scroll stylesheet must load');
assert.ok(sw.includes("'./src/practice/single-scroll.js'")&&sw.includes("'./styles/single-scroll.css'"),
  'Offline app shell must include the practice reading layout');
assert.ok(layout.includes('knowledge.sections')&&layout.includes('topic.contentSections')&&layout.includes('exam-taxonomy-course-title'),'Data-analysis directory must render chapter/course/topic hierarchy from the knowledge source');
assert.ok(layout.includes('function buildLogicDirectory(')&&layout.includes("section.title+'-'+topic.title"),'Argument practice directory must derive topic groups from the knowledge tree');
assert.ok(layout.includes('topic.questionIds')&&layout.includes('exam-taxonomy-section-toggle'),'Formal practice directory must follow the knowledge section and comprehensive-topic hierarchy');
assert.ok(layout.includes('formal-comprehensive-overview'),'Formal comprehensive overview is not duplicated as a question category');
assert.ok(practiceCss.includes('.exam-taxonomy-section-body')&&practiceCss.includes('.exam-taxonomy-section-toggle'),'Logic directory hierarchy must have dedicated visual levels');
assert.ok(layout.includes("label:leaf.title.replace(/^\\d+(?:\\.\\d+)+\\s*/"),'Navigation labels must avoid repeating course numbering at the topic level');
assert.ok(html.includes('ExamLayout.onRender(q,f,QUESTIONS,currentModule,KNOWLEDGE,'),'The single-scroll directory must receive the active knowledge tree');
assert.ok(html.includes('ExamLayout.onRender(q,f,QUESTIONS,currentModule,KNOWLEDGE,'),
  'Practice render must update the material-relative sidebar using the active knowledge tree');
assert.ok(html.includes('DataAnalysis.setTableView'),'Grouped data table selection must work');

assert.match(html,/academic-brand-name/);
assert.ok(html.includes('aria-label="Workspace 个人工作台"'));
assert.ok(html.includes('academic-brand-mark" aria-hidden="true">W</div>'));
assert.ok(html.includes('academic-brand-name">WORKSPACE'));

assert.match(html,/renderAcademicReadingRail\(topic,topicIndex\)/);
assert.match(html,/academicKnowledgeMode.*onclick/);
assert.match(html,/academicPracticeMode.*onclick/);
assert.match(html,/aria-pressed/);
for(const color of ['#f6f5f1','#fffefa','#355f52','#ac7459'])
 assert.ok(css.includes(color),'Missing approved editorial token '+color);
for(const selector of ['.kb-heading','.kb-summary','.kb-structured-jump',
 '.kb-structured-group','.academic-reading-rail','.choice','.da-material',
 '.kb-topic-list','.academic-brand','.academic-view-switch'])
 assert.ok(css.includes(selector),'Missing styling '+selector);
assert.match(css,/prefers-reduced-motion/);
for(const selector of ['.note-replacement-confirm-backdrop','.note-replacement-confirm-dialog','.note-replacement-confirm-actions'])
 assert.ok(css.includes(selector),'Missing in-app note replacement dialog styling '+selector);
assert.match(css,/safe-area-inset-top/);
assert.ok(css.includes('.kb-structured-head{position:sticky'),'Structured lesson main headings must keep sticky behavior');
assert.ok(css.includes('Readability pass · 2026-11-20'),'Readability contrast revision should remain in the theme');
for(const selector of ['.kb-chapter','.kb-group','.kb-nav-item','.kb-summary','.academic-rail-link','#practiceView .nav-title'])
 assert.ok(css.includes(selector),'Readable font override missing '+selector);
assert.ok(css.includes('-webkit-font-smoothing:auto'),'Avoid forced thin antialiasing on Apple devices');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
 .map(match=>match[1]).filter(Boolean);
for(const script of scripts)assert.doesNotThrow(()=>new Function(script),'App scripts must parse');
for(const [pathName,key] of [['data/argument/questions.json','id'],['data/formal/formal-questions.json','id'],
 ['data/analysis/data-questions.json','id'],['data/argument/knowledge.json','sections'],
 ['data/formal/formal-knowledge.json','sections'],['data/analysis/data-knowledge.json','sections']]){
 const val=JSON.parse(read(pathName));
 assert.ok(Array.isArray(val)||(val&&Array.isArray(val[key])),pathName+' unchanged format');
}
// Keep reader-facing pages free of development notes, placeholders and disclaimers.
const dataBook=JSON.parse(read('data/analysis/data-knowledge.json'));
const dataTopics=dataBook.sections.flatMap(section=>section.topics);
const dataQuestions=JSON.parse(read('data/analysis/data-questions.json'));
const argumentQuestions=JSON.parse(read('data/argument/questions.json'));
const materials=JSON.parse(read('data/analysis/data-materials.json'));
for(const copy of ['当前所处章节位置，不代表已掌握程度','以章节组织理解，以练习校验方法。',
 '知识和真题可以双向跳转。','点击题目可直接进入错题练习；','这个知识点暂时没有收录的配套真题',
 '本章尚未开始整理，后续学习时逐步补充。','资料分析模块已准备就绪，等待录入',
 '一根主滚动条 · 资料与题目同页阅读','目录不再独立滚动。','浏览器主滚动',
 '搜索、筛选并选择任意题目；打开题目后自动返回阅读页面。']){
 assert.ok(!html.includes(copy)&&!layout.includes(copy),'编辑旁白重新出现在界面：'+copy);
}
assert.ok(!css.includes('CORE PRINCIPLE · 核心要义'),'摘要卡不应添加重复标签');
assert.ok(!html.includes('academic-progress-track'),'知识点位置不应冒充学习完成率');
assert.ok(html.includes("meta.textContent='当前位置'"),'阅读导航应明确当前位置');
assert.ok(html.includes("topic.summary==='暂无内容'"),'空课程不应渲染绿色摘要卡');
for(const id of ['data-topic-course-02-data-analysis',
 'data-topic-course-12-inclusion-exclusion']){
 const topic=dataTopics.find(t=>t.id===id);
 assert.equal(topic?.summary,'暂无内容','课程保留，编辑占位说明移除：'+id);
}
assert.ok(dataTopics.find(t=>t.id==='data-topic-course-13-assumption-substitution')?.contentSections?.some(s=>s.id==='assumption-substitution-range'),'第13课已开始授课，显示真实知识内容');
assert.ok(dataTopics.find(t=>t.id==='data-topic-course-11-growth-contribution')?.contentSections?.some(s=>s.id==='growth-contribution-concepts'),'第11课已开始授课，显示真实知识内容');
assert.ok(!read('data/analysis/data-knowledge.json').includes('不能写成2534'),'不在教材展示历史笔误');
assert.ok(!read('data/analysis/data-questions.json').includes('按照用户的判断顺序'),'题解不展示内部编辑口吻');
assert.ok(!read('data/argument/questions.json').includes('题库保留B作为待核对'),'争议题不展示维护记录');
const disputed=argumentQuestions.find(q=>q.id==='unknown-ecigarette-smoking-intention-relative-probability-disputed');
assert.ok(disputed.reason.includes('本题存在B/C争议')&&disputed.reason.includes('原题参考答案为C'),
 '争议事实和原参考答案须保留');
for(const material of materials)for(const block of material.blocks||[]){
 if(block.caption)assert.ok(!/（(?:按原题|按原图|根据原图)/u.test(block.caption),
  '资料图表标题不应含录入过程备注');
}
assert.equal(dataQuestions.length,47,'目录映射调整不得删题');
console.log('Academic UI structure, lesson hierarchy, PWA cache and existing controls: OK');
