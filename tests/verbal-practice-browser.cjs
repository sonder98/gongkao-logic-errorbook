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
  const tableQuestion = questions.find(question => question.id === 'verbal-4bf4d6cd00e2b349');
  if (tableQuestion) {
    await page.evaluate(id => openPractice(id), tableQuestion.id);
    await page.locator('#show').click();
    assert.equal(await page.locator('.verbal-analysis table tbody tr').count(), 2);
    assert.equal(await page.locator('.verbal-analysis table thead th').count(), 4);
    assert.match(await page.locator('.verbal-analysis table strong').first().textContent(), /前半部分/);
  }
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
  const tone=members.filter(q=>q.subcategory==='感情色彩');
  const other=members.filter(q=>!q.subcategory);
  assert.equal(tone.length,6);
  await open(page,questionUrl(tone[0]));
  if(mobile){
    await page.locator('#examMobileLibrary').click();
    await page.locator('#filters [data-cat="逻辑填空"]').click();
    const headings=await page.locator('#questionList [data-verbal-subcategory]').allTextContents();
    assert.deepEqual(headings,['感情色彩','未分类']);
    const actual=await page.locator('#questionList [data-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
    assert.deepEqual(actual,[...tone,...other].map(q=>q.id));
    assert.equal(new Set(actual).size,members.length);
  }else{
    const list=page.locator('#examRelatedList');
    const toneLeaf=list.locator('[data-category="逻辑填空 / 感情色彩"]');
    const otherLeaf=list.locator('[data-category="逻辑填空 / 未分类"]');
    assert.equal(await toneLeaf.getAttribute('aria-expanded'),'true');
    assert.equal(await otherLeaf.getAttribute('aria-expanded'),'false');
    assert.deepEqual(await list.locator('[data-question-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.questionId)),tone.map(q=>q.id));
    await otherLeaf.click();
    assert.deepEqual(await list.locator('[data-question-id]').evaluateAll(nodes=>nodes.map(n=>n.dataset.questionId)),other.map(q=>q.id));
    await list.locator('[data-question-id="'+other[0].id+'"]').click();
    assert.equal(await otherLeaf.getAttribute('aria-expanded'),'true');
    assert.equal(await list.locator('[data-question-id="'+other[0].id+'"] .exam-related-title').textContent(),String(members.indexOf(other[0])+1).padStart(2,'0'));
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
  assert.ok(await page.locator('#verbalModuleTab').evaluate(group => {
    const {left,right} = group.getBoundingClientRect();
    const bar = group.parentElement.getBoundingClientRect();
    return left >= bar.left - 1 && right <= bar.right + 1;
  }), 'The selected verbal module is fully visible in the mobile tab bar');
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
