const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.TEST_URL||'http://127.0.0.1:8000/';
(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
  await page.locator('#note').waitFor({state:'visible',timeout:30000});
  const tick=String.fromCharCode(96),fence=tick.repeat(3);
  const markdown=[
   '# Gemini response',
   '',
   '# 正式解析标题',
   '',
   '**正确答案：B**',
   '',
   '### 1. 题干论证拆解',
   '',
   '| 论证要素 | 原文核心内容 | 逻辑定位 |',
   '|:---|:---|---:|',
   '| **论据** | 对照实验后指标明显下降 | 对比实验现象 |',
   '| **论点** | 灭蟑螂有助于防过敏 | 因果结论 |',
   '',
   '- 第一层列表',
   '  - 嵌套列表',
   '- [x] 已完成复盘',
   '',
   '> 这是引用内容',
   '',
   '行内代码：'+tick+'const answer = "B"'+tick,
   '粗体序号：**'+tick+'⑥ → ③ → ②'+tick+'**',
   '',
   fence+'js',
   'const safe = "<script>not executed</script>";',
   fence,
   '',
   '[参考链接](https://example.com)',
   '[危险链接](javascript:alert(1))',
   '',
   '<script>window.__noteXss = true</script>',
   '',
   'Powered by [AI Exporter](https://saveai.net)'
  ].join('\n');
  const cleaned=markdown.replace(/^# Gemini response\n\n/,'').replace(/\n\nPowered by \[AI Exporter\]\(https:\/\/saveai\.net\)$/,'');
  // Start from a known editor value so the input event always fires even
  // if a browser profile happens to restore the same text from a prior run.
  await page.locator('#note').fill('');
  await page.locator('#note').fill(markdown);
  await page.waitForFunction(()=>document.querySelector('#note')?.value.includes('正式解析标题'),null,{timeout:5000});
  const noteState=await page.evaluate(()=>({value:document.querySelector('#note')?.value,saveDisabled:document.querySelector('#saveNote')?.disabled,status:document.querySelector('#noteStatus')?.textContent,active:document.querySelector('#card')?.dataset.questionId}));
  if(noteState.saveDisabled)throw new Error('Note sanitization did not enable save: '+JSON.stringify(noteState));
  await page.waitForFunction(()=>{
   const button=document.querySelector('#saveNote');
   return button&&!button.disabled;
  },null,{timeout:5000});
  assert.equal(await page.locator('#toggleNoteMode').innerText(),'预览');
  const preview=page.locator('#notePreview');
  // Saving from edit mode must show rendered Markdown immediately.
  await page.locator('#saveNote').click();
  assert.equal(await preview.isVisible(),true,'Saving immediately opens the Markdown preview');
  assert.equal(await page.locator('#note').isVisible(),false,'Saving hides the editor');
  assert.equal(await preview.isVisible(),true,'Preview opens');
  assert.equal(await page.locator('#note').isVisible(),false,'Editor is hidden in preview mode');
  assert.equal(await preview.locator('h1').innerText(),'正式解析标题');
  assert.ok(!/Gemini response|Powered by/.test(await preview.innerText()),'Export markers are hidden');
  assert.equal(await preview.locator('h3').innerText(),'1. 题干论证拆解');
  const nestedSequence=preview.locator('strong code').filter({hasText:'⑥ → ③ → ②'});
  assert.equal(await nestedSequence.count(),1,'Bold inline code must render as a nested code element');
  assert.equal(await nestedSequence.innerText(),'⑥ → ③ → ②','The complete sequence and arrows remain visible');
  assert.equal(await preview.locator('table tbody tr').count(),2);
  assert.equal(await preview.locator('ul ul').count(),1);
  assert.equal(await preview.locator('blockquote').count(),1);
  assert.equal(await preview.locator('pre code.language-js').count(),1);
  assert.equal(await preview.locator('a[href="https://example.com"]').count(),1);
  assert.equal(await preview.locator('a[href^="javascript:"]').count(),0);
  assert.equal(await preview.locator('script').count(),0);
  assert.equal(await page.evaluate(()=>window.__noteXss),undefined,'Raw HTML does not execute');
  assert.equal(await page.locator('#toggleNoteMode').innerText(),'编辑');
  await page.locator('#toggleNoteMode').click();
  assert.equal(await page.locator('#note').isVisible(),true,'Editor can be reopened');
  assert.equal(await page.locator('#note').inputValue(),cleaned,'Switching modes preserves the cleaned Markdown');
  const updatedMarkdown=cleaned+'\n\n**保存后即时预览**';
  await page.locator('#note').fill(updatedMarkdown);
  await page.locator('#saveNote').click();
  assert.equal(await preview.isVisible(),true,'Saving edited Markdown immediately returns to preview');
  assert.equal(await preview.locator('strong').filter({hasText:'保存后即时预览'}).count(),1,'The preview reflects the just-saved text');
  assert.equal(await page.locator('#note').isVisible(),false,'The editor closes after save');
  await page.waitForFunction(()=>{
   const state=JSON.parse(localStorage.getItem('gongkao_logic_errorbook_v1')||'{}');
   return Object.values(state).some(record=>record&&typeof record.note==='string'&&record.note.startsWith('# 正式解析标题'));
  },null,{timeout:10000});
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('gongkao_logic_errorbook_v1')||'{}'));
  const saved=Object.values(stored).find(record=>record&&record.note&&record.note.startsWith('# 正式解析标题'));
  assert.ok(saved,'The original note is saved');
  assert.equal(saved.note,updatedMarkdown,'Storage keeps the latest original Markdown source, not rendered HTML');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#notePreview h1').waitFor({state:'visible',timeout:30000});
  assert.equal(await page.locator('#note').isVisible(),false,'Saved non-empty notes default to preview');
  assert.equal(await page.locator('#notePreview h1').innerText(),'正式解析标题');
  await page.setViewportSize({width:390,height:844});
  await page.locator('#mobileNoteToggle').click();
  assert.equal(await page.locator('#personalNotePanel').isVisible(),true,'Mobile note panel opens on demand');
  const mobile=await page.evaluate(()=>{
   const preview=document.querySelector('#notePreview');
   const table=preview.querySelector('.verbal-analysis-table');
   return {pageWidth:document.documentElement.scrollWidth,viewport:window.innerWidth,
    tableOverflow:getComputedStyle(table).overflowX,tableWidth:table.scrollWidth,tableClient:table.clientWidth};
  });
  assert.ok(mobile.pageWidth<=mobile.viewport+1,'Markdown tables must not overflow the page on mobile');
  assert.equal(mobile.tableOverflow,'auto','Wide tables scroll inside the preview');
  assert.ok(mobile.tableWidth>mobile.tableClient,'The test table exercises horizontal scrolling');

  const nativeDialogs=[];
  page.on('dialog',dialog=>{nativeDialogs.push(dialog.type);dialog.dismiss()});
  await page.locator('#personalNotePanel .mobile-analysis-toggle').click();
  await page.locator('#replaceAnalysis').waitFor({state:'visible'});
  const replacementDialog=page.locator('.note-replacement-confirm-dialog');
  const replacementBackdrop=page.locator('.note-replacement-confirm-backdrop');
  const storedBeforeReplacement=await page.evaluate(()=>JSON.parse(localStorage.getItem('gongkao_logic_errorbook_v1')||'{}'));
  const originalRecord=Object.values(storedBeforeReplacement).find(record=>record&&record.note&&record.note.startsWith('# 正式解析标题'));
  assert.ok(originalRecord,'Saved note is available before replacement');
  const openReplacementDialog=async()=>{
   await page.locator('#replaceAnalysis').click();
   await replacementDialog.waitFor({state:'visible'});
   await page.waitForFunction(()=>document.activeElement?.classList.contains('note-replacement-confirm-cancel'));
  };
  await openReplacementDialog();
  assert.equal(await replacementDialog.getAttribute('role'),'alertdialog');
  assert.equal(await replacementDialog.getAttribute('aria-modal'),'true');
  assert.ok(await replacementDialog.getAttribute('aria-labelledby'));
  assert.ok(await replacementDialog.getAttribute('aria-describedby'));
  assert.equal(await replacementDialog.locator('h2').innerText(),'用笔记替换解析？');
  assert.deepEqual(await replacementDialog.locator('.note-replacement-confirm-description p').allTextContents(),[
   '当前个人复盘笔记将替换本题解析。','新笔记会先保存，再锁定为个人解析。'
  ]);
  assert.doesNotMatch(await replacementDialog.innerText(),/\\n/,'Dialog copy must render real paragraphs, not literal newline escape sequences');
  assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('note-replacement-dialog-open')),true,
   'The modal locks background page scrolling');
  const dialogBox=await replacementDialog.boundingBox();
  assert.ok(dialogBox&&dialogBox.width<=358&&dialogBox.x>=15&&dialogBox.x+dialogBox.width<=375,
   'The confirmation dialog fits a 390px phone viewport: '+JSON.stringify(dialogBox));
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.classList.contains('note-replacement-confirm-primary')),true,
   'Shift+Tab keeps keyboard focus inside the modal');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.classList.contains('note-replacement-confirm-cancel')),true,
   'Tab cycles keyboard focus inside the modal');
  await page.locator('.note-replacement-confirm-cancel').click();
  assert.equal(await replacementDialog.isVisible(),false,'Cancel closes the custom confirmation');
  assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('note-replacement-dialog-open')),false,
   'Cancel restores page scrolling');
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'replaceAnalysis','Cancel restores focus to the invoking action');
  const afterCancel=await page.evaluate(()=>JSON.parse(localStorage.getItem('gongkao_logic_errorbook_v1')||'{}'));
  const recordAfterCancel=Object.values(afterCancel).find(record=>record&&record.note&&record.note.startsWith('# 正式解析标题'));
  assert.equal(recordAfterCancel.note,updatedMarkdown,'Cancel leaves the saved note untouched');
  assert.equal(recordAfterCancel.analysisOverride,undefined,'Cancel does not create a personal explanation');
  assert.equal(recordAfterCancel._pendingAnalysisReplacementNote,undefined,'Cancel does not queue a replacement');
  await openReplacementDialog();
  await page.keyboard.press('Escape');
  assert.equal(await replacementDialog.isVisible(),false,'Escape cancels the custom confirmation');
  await openReplacementDialog();
  await replacementBackdrop.click({position:{x:5,y:5}});
  assert.equal(await replacementDialog.isVisible(),false,'Clicking the backdrop cancels the custom confirmation');
  await openReplacementDialog();
  await page.locator('.note-replacement-confirm-primary').click();
  await page.waitForFunction(note=>{
   const state=JSON.parse(localStorage.getItem('gongkao_logic_errorbook_v1')||'{}');
   return Object.values(state).some(record=>record&&record._pendingAnalysisReplacementNote===note);
  },updatedMarkdown,{timeout:10000});
  const afterConfirm=await page.evaluate(()=>JSON.parse(localStorage.getItem('gongkao_logic_errorbook_v1')||'{}'));
  const queued=Object.values(afterConfirm).find(record=>record&&record._pendingAnalysisReplacementNote===updatedMarkdown);
  assert.ok(queued,'Confirm queues the existing protected replacement flow');
  assert.equal(queued.note,updatedMarkdown,'The current note is saved before replacement');
  assert.equal(queued.analysisOverride,undefined,'The UI does not bypass the dedicated server-side replacement flow');
  assert.equal(await page.locator('#replaceAnalysis').isDisabled(),true,'A queued replacement cannot be submitted twice');
  assert.deepEqual(nativeDialogs,[],'Note replacement must not invoke a browser-native confirmation');
  assert.deepEqual(errors,[],'No browser errors during Markdown editing and preview');
  console.log('Personal note Markdown browser regression: edit/preview, save/reload, tables and XSS OK');
 }finally{await context.close();await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});