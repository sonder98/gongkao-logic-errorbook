const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { categories, questions } = require('../data/verbal/verbal-questions.json');

const base = process.env.TEST_URL || 'http://127.0.0.1:8000/';
const firstFive = questions.slice(0, 5);
const questionUrl = question => new URL('#verbal/practice/' + question.id, base).href;

async function open(page, url = base) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
  await page.waitForFunction(() => typeof devicePositionReady !== 'undefined' && devicePositionReady,
    null, { timeout: 30_000 });
}

async function testDesktop(page) {
  await open(page);
  await page.locator('#tabVerbalPractice').click();
  assert.equal(await page.locator('#examPageTitle').textContent(), '言语理解 / 专题练习');
  assert.equal(await page.locator('#tabVerbalPractice').getAttribute('aria-selected'), 'true');
  assert.deepEqual(await page.locator('#examRelatedList .exam-category-name').allTextContents(), categories);
  assert.equal(await page.locator('#examRelatedList .exam-related-entry').count(),
    questions.filter(question => question.category === firstFive[0].category).length);
  assert.deepEqual(firstFive.map(question => question.answer), ['C', 'D', 'C', 'C', 'B']);
  assert.equal(await page.locator('.verbal-analysis').count(), 0);
  if (process.env.VERBAL_DESKTOP_SCREENSHOT) {
    await page.screenshot({ path: process.env.VERBAL_DESKTOP_SCREENSHOT });
  }

  for (const question of firstFive) {
    await page.locator(`#examRelatedList [data-question-id="${question.id}"]`).click();
    assert.ok(page.url().endsWith('#verbal/practice/' + question.id));
    assert.equal(await page.locator('#card .stem').textContent(), question.stem);
    assert.equal(await page.locator('#card .label').filter({hasText:/^原始题干$/}).count(),0,'Verbal practice must not show a redundant original-stem label');
    assert.deepEqual(await page.locator('#card .choice span:last-child').allTextContents(), question.options);
    await page.locator(`#card [data-answer="${question.answer}"]`).click();
    await page.locator('#submit').click();
    assert.match(await page.locator('#card .result h3').textContent(), /答对了/);
    const sections = Object.values(question.analysis).filter(lines => lines.length > 0);
    assert.deepEqual(await page.locator('.verbal-analysis section').evaluateAll(elements =>
      elements.map(element => [...element.querySelectorAll('p,li')].map(line => line.textContent))),
    sections.map(lines => lines.flat()));
  }
  if (process.env.VERBAL_ANALYSIS_SCREENSHOT) {
    await page.screenshot({ path: process.env.VERBAL_ANALYSIS_SCREENSHOT, fullPage: true });
  }

  await page.locator('#prev').click();
  await page.locator('#next').click();
  assert.equal(await page.locator('.verbal-analysis').count(), 0);
  assert.equal(await page.locator('.choice.chosen').count(), 0);
  assert.match(await page.locator('#resumeLastPractice').getAttribute('aria-label'), /言语理解.*第5题/);
  assert.equal(await page.locator('#questionSearch').count(),0,'Verbal question navigation has no search input');
  const activeCategory=await page.evaluate(()=>QUESTIONS.find(q=>q.id===active).category);
  assert.equal(await page.locator('#examRelatedList .exam-related-entry').count(),questions.filter(question=>question.category===activeCategory).length);
  await page.locator('#academicKnowledgeMode').click();
  assert.equal(await page.locator('#verbalModuleTab').isVisible(), false);
  assert.equal(await page.locator('#knowledgeView').isVisible(), true);
  await page.locator('#academicPracticeMode').click();
  for (const [id, name] of [['tabFormalPractice', '形式逻辑'], ['tabDataPractice', '资料分析'],
    ['tabPractice', '论证逻辑']]) {
    await page.locator('#' + id).click();
    assert.equal(await page.locator('#examPageTitle').textContent(), name + ' / 专题练习');
    assert.ok(await page.locator('#card .choice').count() >= 2);
  }
}

async function testFullBank(page) {
  await open(page, questionUrl(firstFive[0]));
  const groups = await page.locator('#examRelatedList .exam-category-toggle').evaluateAll(elements =>
    elements.map(element => [element.dataset.category, Number(element.querySelector('.exam-category-count').textContent)]));
  assert.deepEqual(groups, categories.map(category => [category,
    questions.filter(question => question.category === category).length]));
  const collectTables = blocks => blocks.flatMap(block =>
    block.type === 'table' ? [block] :
      block.type === 'list' ? block.items.flatMap(collectTables) : []);
  const tableQuestions = questions.map(question => ({
    question,
    tables: (question.analysis.sections || []).flatMap(section => collectTables(section.blocks || []))
  })).filter(entry => entry.tables.length);
  let renderedTableCount = 0;
  for (const { question, tables } of tableQuestions) {
    for (const [tableIndex, table] of tables.entries()) {
      const cells = [...(table.headers || []), ...(table.rows || []).flat()];
      for (const [cellIndex, cell] of cells.entries()) {
        assert.ok(typeof cell === 'string' || Array.isArray(cell),
          question.id + ' table ' + (tableIndex + 1) + ' cell ' + (cellIndex + 1) + ' must be a string or runs array');
        if (Array.isArray(cell)) {
          assert.ok(cell.every(run => run && typeof run.text === 'string'),
            question.id + ' table ' + (tableIndex + 1) + ' cell ' + (cellIndex + 1) + ' has an invalid text run');
        }
      }
    }
    await page.evaluate(id => openPractice(id), question.id);
    await page.locator('#show').click();
    const renderedTables = page.locator('.verbal-analysis-table table');
    assert.equal(await renderedTables.count(), tables.length, question.id + ' table count');
    for (const [tableIndex, table] of tables.entries()) {
      const rendered = renderedTables.nth(tableIndex);
      const renderedText = await rendered.innerText();
      assert.ok(!renderedText.includes('[object Object]'), question.id + ' table ' + (tableIndex + 1) + ' must not stringify objects');
      for (const cell of [...(table.headers || []), ...(table.rows || []).flat()]) {
        const expectedText = Array.isArray(cell) ? cell.map(run => run.text).join('') : cell;
        if (expectedText) assert.ok(renderedText.includes(expectedText),
          question.id + ' table ' + (tableIndex + 1) + ' is missing cell text: ' + expectedText);
      }
    }
    renderedTableCount += tables.length;
  }
  assert.ok(renderedTableCount > 0, 'The verbal question bank must exercise structured tables');

  const studioQuestion = questions.find(question => question.id === 'verbal-photography-studios-industry-rise-fall');
  assert.ok(studioQuestion, 'The photography studios question must remain');
  const studioTable = collectTables(studioQuestion.analysis.sections.flatMap(section => section.blocks || []))[0];
  assert.ok(studioTable, 'The photography studios comparison table must remain');
  const cellText = cell => cell.map(run => run.text).join('');
  assert.deepEqual(studioTable.headers.map(cellText), [
    '对比维度', 'B. 如鱼得水（当选）', 'D. 声名鹊起（排除）'
  ]);
  assert.deepEqual(studioTable.rows.map(row => row.map(cellText)), [
    ['白话释义', '如同鱼得到水一般，遇到契合自身发展的环境或条件而得以顺畅发展',
      '名声迅速大振、知名度大幅提高（核心词根在“声名”，并非单纯“迅速兴起”）'],
    ['语境对照', '与前文传统照相馆难以适应冲击、日子艰难构成处境反差',
      '落点在“名气与知名度”，与前文生存经营状态的困难难以构成反义对照'],
    ['搭配对象', '典故虽源于人物关系，但通常可扩展至企业、行业、业态等经营主体；“数码时代”恰对应“水”',
      '多用于具体人物、作品或单个品牌，直接与泛指的一类业态“各种影楼和摄影工作室”裸拼不够协调']
  ]);
  const pending = questions.find(question => question.sourceIncomplete);
  if (pending) {
    await page.evaluate(id => openPractice(id), pending.id);
    assert.equal(await page.locator('#card .choice').count(), 3);
    assert.match(await page.locator('#card .verbal-answer-status').textContent(), /仅显示/);
    await page.locator(`#card [data-answer="${pending.answer}"]`).click();
    await page.locator('#submit').click();
    assert.match(await page.locator('#card .result h3').textContent(), /答对了/);
  }
  const imageQuestion = questions.find(question =>
    question.analysis.sections?.some(section => section.blocks.some(block => block.type === 'image')));
  if (imageQuestion) {
    await page.evaluate(id => openPractice(id), imageQuestion.id);
    await page.locator('#show').click();
    const image = page.locator('.verbal-analysis figure img').first();
    await image.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('.verbal-analysis figure img')?.naturalWidth > 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  }
}

async function testSubcategories(page, mobile=false) {
  const members=questions.filter(q=>q.category==='逻辑填空');
  const expectedCounts={
    '语境照应与避重':23,
    '搭配对象与语法':27,
    '感情色彩与程度':20,
    '近义词与成语辨析':21,
    '多空实战策略':7,
  };
  const labels=Object.keys(expectedCounts);
  assert.equal(members.length,98);
  assert.equal(labels.length,5);
  assert.deepEqual(Object.fromEntries(labels.map(label=>[label,members.filter(q=>q.subcategory===label).length])),
    Object.fromEntries(labels.map(label=>[label,expectedCounts[label]])));
  assert.ok(members.every(q=>Object.hasOwn(expectedCounts,q.subcategory)),'Every logic-fill question must have exactly one approved subcategory');
  assert.equal(members.filter(q=>q.subcategory==='感情色彩').length,0,'The old subcategory label must be fully migrated');
  const expectedIds=labels.flatMap(label=>members.filter(q=>q.subcategory===label).map(q=>q.id));
  const active=members.find(q=>q.subcategory===labels[0]);
  await open(page,questionUrl(active));
  if(mobile){
    await page.locator('#examMobileLibrary').click();
    await page.locator('#filters [data-cat="逻辑填空"]').click();
    const headings=await page.locator('#questionList [data-verbal-subcategory]').allTextContents();
    assert.deepEqual(headings,labels);
    const actual=await page.locator('#questionList [data-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
    assert.deepEqual(actual,expectedIds);
    assert.equal(new Set(actual).size,98,'Mobile subcategory navigation must contain every question exactly once');
    const numbered=await page.evaluate(()=>[...document.querySelectorAll('#questionList [data-id]')].map(button=>{
      const question=QUESTIONS.find(q=>q.id===button.dataset.id);
      return {id:question.id,subcategory:question.subcategory||'未分类',number:button.querySelector('.nav-title').textContent};
    }));
    for(const label of labels){
      const expected=members.filter(q=>q.subcategory===label);
      assert.deepEqual(numbered.filter(item=>item.subcategory===label).map(item=>item.number),
        expected.map((q,index)=>String(index+1).padStart(2,'0')),label+' mobile numbering must restart at 01');
    }
    const priorityLabel=labels[0],priorityTarget=members.filter(q=>q.subcategory===priorityLabel).at(-1);
    const previous=await page.evaluate(id=>Object.hasOwn(state,id)?JSON.parse(JSON.stringify(state[id])):null,priorityTarget.id);
    await page.evaluate(id=>{state[id]={...(state[id]||{}),personalImportant:true};render()},priorityTarget.id);
    const priorityFirst=await page.evaluate(label=>{
      const button=[...document.querySelectorAll('#questionList [data-id]')].find(item=>{
        const q=QUESTIONS.find(q=>q.id===item.dataset.id);return (q.subcategory||'未分类')===label;
      });
      return {id:button?.dataset.id,number:button?.querySelector('.nav-title')?.textContent};
    },priorityLabel);
    assert.deepEqual(priorityFirst,{id:priorityTarget.id,number:'01'},'A personal important question moves to the top of its mobile subcategory');
    await page.evaluate(({id,previous})=>{if(previous)state[id]=previous;else delete state[id];render()},{id:priorityTarget.id,previous});
  }else{
    const list=page.locator('#examRelatedList');
    const parent=list.locator('[data-category="逻辑填空"]');
    assert.equal(await parent.getAttribute('aria-expanded'),'true');
    const actualLabels=await list.locator('.exam-taxonomy-leaf .exam-category-name').allTextContents();
    assert.deepEqual(actualLabels,labels);
    for(const label of labels){
      const leaf=list.locator('[data-category='+JSON.stringify('逻辑填空 / '+label)+']');
      if(await leaf.getAttribute('aria-expanded')!=='true')await leaf.click();
      const expected=members.filter(q=>q.subcategory===label);
      const actual=await list.locator('[data-question-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.questionId));
      assert.deepEqual(actual,expected.map(q=>q.id),label+' must display only its own questions in original question order');
      const numbers=await list.locator('[data-question-id] .exam-related-title').allTextContents();
      assert.deepEqual(numbers,expected.map((q,index)=>String(index+1).padStart(2,'0')),
        label+' desktop numbering must restart at 01 and follow visible order');
    }
    const priorityLabel=labels[0],priorityTarget=members.filter(q=>q.subcategory===priorityLabel).at(-1);
    const firstOriginal=members.find(q=>q.subcategory===priorityLabel);
    const previous=await page.evaluate(id=>Object.hasOwn(state,id)?JSON.parse(JSON.stringify(state[id])):null,priorityTarget.id);
    await page.evaluate(id=>{state[id]={...(state[id]||{}),personalImportant:true};render()},priorityTarget.id);
    const priorityLeaf=list.locator('[data-category='+JSON.stringify('逻辑填空 / '+priorityLabel)+']');
    if(await priorityLeaf.getAttribute('aria-expanded')!=='true')await priorityLeaf.click();
    const priorityIds=await list.locator('[data-question-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.questionId));
    assert.equal(priorityIds[0],priorityTarget.id,'A personal important question moves to the top of its desktop subcategory');
    assert.equal(await list.locator('[data-question-id='+JSON.stringify(priorityTarget.id)+'] .exam-related-title').textContent(),'01');
    assert.equal(await list.locator('[data-question-id='+JSON.stringify(firstOriginal.id)+'] .exam-related-title').textContent(),'02');
    await page.evaluate(({id,previous})=>{if(previous)state[id]=previous;else delete state[id];render()},{id:priorityTarget.id,previous});
  }
}
async function testRecoveredQuestions(page) {
  const original = questions.find(question => question.id === 'verbal-b536e9f19d44bd64');
  assert.ok(original, 'The literary-criticism question must remain');
  const index = questions.findIndex(question => question.id === original.id);
  const recovered = questions.slice(index + 1, index + 3);
  assert.deepEqual(recovered.map(question => question.id), [
    'verbal-palace-museum-cultural-ip-path',
    'verbal-nine-countries-historical-lessons',
  ], 'The two recovered questions must immediately follow the original question');
  assert.deepEqual(recovered.map(question => question.answer), ['C', 'B']);

  await page.evaluate(id => openPractice(id), original.id);
  await page.locator('#show').click();
  const table = page.locator('.verbal-analysis-table table').first();
  assert.equal(await table.locator('thead th').count(), 2);
  assert.equal(await table.locator('tbody tr').count(), 4);
  assert.deepEqual(await table.locator('thead th').allTextContents(), ['词语', '辨析']);
  const detailCell = table.locator('tbody tr').first().locator('td').nth(1);
  assert.equal(await detailCell.evaluate(element => getComputedStyle(element).whiteSpace), 'pre-line');
  assert.match(await detailCell.innerText(), /含义：[\s\S]*侧重点：[\s\S]*例句：/);
  assert.match(await table.innerText(), /阐述[\s\S]*阐释[\s\S]*阐明[\s\S]*阐发/);

  for (const [question, answer, marker] of [
    [recovered[0], 'C', '阐发'],
    [recovered[1], 'B', '大有裨益'],
  ]) {
    await page.evaluate(id => openPractice(id), question.id);
    assert.equal(await page.locator('#card .stem').textContent(), question.stem);
    assert.deepEqual(await page.locator('#card .choice span:last-child').allTextContents(), question.options);
    assert.equal(question.answer, answer);
    await page.locator('#show').click();
    assert.ok((await page.locator('.verbal-analysis').innerText()).includes(marker));
  }
}

async function testMobile(page) {
  await open(page, questionUrl(firstFive[2]));
  assert.equal(await page.locator('#tabVerbalPractice').getAttribute('aria-selected'), 'true');
  assert.equal(await page.locator('#card .stem').textContent(), firstFive[2].stem);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  assert.ok(await page.locator('#mobileSubjectTabs [data-module="verbal"]').evaluate(button => {
    const {left,right} = button.getBoundingClientRect();
    const bar = button.parentElement.getBoundingClientRect();
    return left >= bar.left - 1 && right <= bar.right + 1 && button.classList.contains('is-active');
  }), 'The selected verbal module is fully visible in the compact mobile subject tabs');
  await page.locator('#examMobileLibrary').click();
  assert.deepEqual(await page.locator('#filters [data-cat]').allTextContents(), ['全部', ...categories]);
  await page.locator(`#questionList [data-id="${firstFive[0].id}"]`).click();
  assert.equal(await page.locator('#examLibraryDrawer').isVisible(), false);
  if (process.env.VERBAL_MOBILE_SCREENSHOT) {
    await page.screenshot({ path: process.env.VERBAL_MOBILE_SCREENSHOT });
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof devicePositionReady !== 'undefined' && devicePositionReady);
  assert.equal(await page.locator('#card .stem').textContent(), firstFive[0].stem);
}

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true });
  const errors = [];
  try {
    for (const [options, test] of [
      [{ viewport: { width: 1440, height: 1060 } }, async page => { await testDesktop(page); await testFullBank(page); await testRecoveredQuestions(page); await testSubcategories(page); }],
      [{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => { await testMobile(page); await testSubcategories(page,true); }],
    ]) {
      const context = await browser.newContext({ ...options, serviceWorkers: 'block' });
      await context.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin
        ? route.continue() : route.abort());
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await test(page);
      await context.close();
    }
    assert.deepEqual(errors, []);
    console.log('Verbal practice: five transcriptions, grading, analyses, category navigation, module switching and mobile deep links OK');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
