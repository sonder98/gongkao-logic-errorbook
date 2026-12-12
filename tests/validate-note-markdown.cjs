const assert=require('node:assert/strict');
const {create}=require('../src/practice/practice-card.js');
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const renderer=create({safe:escape,DataAnalysis:{rich:escape}});
const tick=String.fromCharCode(96),fence=tick.repeat(3);
const source=[
 '# 一级标题',
 '',
 '## 二级标题',
 '',
 '**粗体** *斜体* ~~删除线~~ '+tick+'行内代码'+tick,
 '',
 '- 列表一',
 '  - 嵌套列表',
 '- [x] 已完成任务',
 '- [ ] 待完成任务',
 '',
 '1. 有序列表',
 '2. 第二项',
 '',
 '> 引用内容',
 '',
 '| 论据 | 结论 |',
 '|:---|---:|',
 '| **对照实验** | '+tick+'指标下降'+tick+' |',
 '',
 fence+'js',
 'const unsafe = "<script>alert(1)</script>";',
 fence,
 '',
 '[安全链接](https://example.com)',
 '[危险链接](javascript:alert(1))',
 '![远程图片](https://example.com/image.png)',
 '',
 '---',
 '',
 '<script>window.__markdownXss = true</script>'
].join('\n');
const html=renderer.renderMarkdown(source,true);
const nested=renderer.renderMarkdown('**'+tick+'⑥ → ③ → ②'+tick+'**',true);
assert.ok(nested.includes('<strong><code>⑥ → ③ → ②</code></strong>'),'Bold text must restore nested inline-code HTML completely');
assert.ok(!nested.includes('\u0000'),'Nested inline markup must not leak renderer placeholders');
const nestedVariants=renderer.renderMarkdown('*斜体 '+tick+'代码'+tick+'* 和 ['+tick+'链接代码'+tick+'](https://example.com)',true);
assert.ok(nestedVariants.includes('<em>斜体 <code>代码</code></em>'),'Italic text must restore nested inline code');
assert.ok(nestedVariants.includes('<a href="https://example.com" target="_blank" rel="noopener noreferrer"><code>链接代码</code></a>'),'Links must restore nested inline-code HTML');
assert.ok(renderer.renderMarkdown('# 兼容旧解析标题').includes('<h4>兼容旧解析标题</h4>'),'Existing Markdown explanations keep their original heading level');
for(const fragment of ['<h1>一级标题</h1>','<h2>二级标题</h2>','<strong>粗体</strong>','<em>斜体</em>','<del>删除线</del>','<code>行内代码</code>','<ul>','<ol>','markdown-task','<blockquote>','<table>','text-align:right','<pre><code class="language-js">','<a href="https://example.com"','<img src="https://example.com/image.png"','<hr>'])assert.ok(html.includes(fragment),'Missing Markdown rendering: '+fragment);
assert.ok(html.includes('&lt;script&gt;window.__markdownXss = true&lt;/script&gt;'),'Raw HTML must be escaped');
assert.ok(!html.includes('<script>'),'Raw scripts must never be inserted');
assert.ok(!html.includes('href="javascript:'),'Dangerous link schemes must not become anchors');
assert.ok(html.includes('javascript:alert(1)'),'Unsafe links remain visible as text');
assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'),'Code fences must escape HTML');
console.log('Personal note Markdown renderer: common blocks, inline syntax, safe links and raw HTML escaping OK');

require('../src/core/data-analysis.js');
const mathRenderer=create({safe:escape,DataAnalysis:globalThis.DataAnalysis});
const mathSource=[
 String.raw`增长率 $r$，用 $\frac{1}{n}$ 求增长量。`,
 String.raw`**真值**：$\Delta_{\text{真}} = \frac{800}{1+15\%}\times 15\%$`,
 String.raw`符号 \(x_1 + x_2\) 与 **$\Delta_{\text{估}}$**`,
 String.raw``,
 String.raw`$$`,
 String.raw`\frac{a}{b}`,
 String.raw`+ c`,
 String.raw`$$`,
 String.raw``,
 String.raw`\[\frac{1}{7}\]`,
 String.raw``,
 tick+String.raw`$\frac{1}{n}const assert=require('node:assert/strict');
const {create}=require('../src/practice/practice-card.js');
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const renderer=create({safe:escape,DataAnalysis:{rich:escape}});
const tick=String.fromCharCode(96),fence=tick.repeat(3);
const source=[
 '# 一级标题',
 '',
 '## 二级标题',
 '',
 '**粗体** *斜体* ~~删除线~~ '+tick+'行内代码'+tick,
 '',
 '- 列表一',
 '  - 嵌套列表',
 '- [x] 已完成任务',
 '- [ ] 待完成任务',
 '',
 '1. 有序列表',
 '2. 第二项',
 '',
 '> 引用内容',
 '',
 '| 论据 | 结论 |',
 '|:---|---:|',
 '| **对照实验** | '+tick+'指标下降'+tick+' |',
 '',
 fence+'js',
 'const unsafe = "<script>alert(1)</script>";',
 fence,
 '',
 '[安全链接](https://example.com)',
 '[危险链接](javascript:alert(1))',
 '![远程图片](https://example.com/image.png)',
 '',
 '---',
 '',
 '<script>window.__markdownXss = true</script>'
].join('\n');
const html=renderer.renderMarkdown(source,true);
const nested=renderer.renderMarkdown('**'+tick+'⑥ → ③ → ②'+tick+'**',true);
assert.ok(nested.includes('<strong><code>⑥ → ③ → ②</code></strong>'),'Bold text must restore nested inline-code HTML completely');
assert.ok(!nested.includes('\u0000'),'Nested inline markup must not leak renderer placeholders');
const nestedVariants=renderer.renderMarkdown('*斜体 '+tick+'代码'+tick+'* 和 ['+tick+'链接代码'+tick+'](https://example.com)',true);
assert.ok(nestedVariants.includes('<em>斜体 <code>代码</code></em>'),'Italic text must restore nested inline code');
assert.ok(nestedVariants.includes('<a href="https://example.com" target="_blank" rel="noopener noreferrer"><code>链接代码</code></a>'),'Links must restore nested inline-code HTML');
assert.ok(renderer.renderMarkdown('# 兼容旧解析标题').includes('<h4>兼容旧解析标题</h4>'),'Existing Markdown explanations keep their original heading level');
for(const fragment of ['<h1>一级标题</h1>','<h2>二级标题</h2>','<strong>粗体</strong>','<em>斜体</em>','<del>删除线</del>','<code>行内代码</code>','<ul>','<ol>','markdown-task','<blockquote>','<table>','text-align:right','<pre><code class="language-js">','<a href="https://example.com"','<img src="https://example.com/image.png"','<hr>'])assert.ok(html.includes(fragment),'Missing Markdown rendering: '+fragment);
assert.ok(html.includes('&lt;script&gt;window.__markdownXss = true&lt;/script&gt;'),'Raw HTML must be escaped');
assert.ok(!html.includes('<script>'),'Raw scripts must never be inserted');
assert.ok(!html.includes('href="javascript:'),'Dangerous link schemes must not become anchors');
assert.ok(html.includes('javascript:alert(1)'),'Unsafe links remain visible as text');
assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'),'Code fences must escape HTML');
console.log('Personal note Markdown renderer: common blocks, inline syntax, safe links and raw HTML escaping OK');

require('../src/core/data-analysis.js');
const mathRenderer=create({safe:escape,DataAnalysis:globalThis.DataAnalysis});
const mathSource=[
 String.raw`增长率 $r$，用 $\frac{1}{n}$ 求增长量。`,
 String.raw`**真值**：$\Delta_{\text{真}} = \frac{800}{1+15\%}\times 15\%$`,
 String.raw`符号 \(x_1 + x_2\) 与 **$\Delta_{\text{估}}$**`,
 String.raw``,
 String.raw`$$`,
 String.raw`\frac{a}{b}`,
 String.raw`+ c`,
 String.raw`$$`,
 String.raw``,
 String.raw`\[\frac{1}{7}\]`,
 String.raw``,
 tick+String.raw`$\frac{1}{n}const assert=require('node:assert/strict');
const {create}=require('../src/practice/practice-card.js');
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const renderer=create({safe:escape,DataAnalysis:{rich:escape}});
const tick=String.fromCharCode(96),fence=tick.repeat(3);
const source=[
 '# 一级标题',
 '',
 '## 二级标题',
 '',
 '**粗体** *斜体* ~~删除线~~ '+tick+'行内代码'+tick,
 '',
 '- 列表一',
 '  - 嵌套列表',
 '- [x] 已完成任务',
 '- [ ] 待完成任务',
 '',
 '1. 有序列表',
 '2. 第二项',
 '',
 '> 引用内容',
 '',
 '| 论据 | 结论 |',
 '|:---|---:|',
 '| **对照实验** | '+tick+'指标下降'+tick+' |',
 '',
 fence+'js',
 'const unsafe = "<script>alert(1)</script>";',
 fence,
 '',
 '[安全链接](https://example.com)',
 '[危险链接](javascript:alert(1))',
 '![远程图片](https://example.com/image.png)',
 '',
 '---',
 '',
 '<script>window.__markdownXss = true</script>'
].join('\n');
const html=renderer.renderMarkdown(source,true);
const nested=renderer.renderMarkdown('**'+tick+'⑥ → ③ → ②'+tick+'**',true);
assert.ok(nested.includes('<strong><code>⑥ → ③ → ②</code></strong>'),'Bold text must restore nested inline-code HTML completely');
assert.ok(!nested.includes('\u0000'),'Nested inline markup must not leak renderer placeholders');
const nestedVariants=renderer.renderMarkdown('*斜体 '+tick+'代码'+tick+'* 和 ['+tick+'链接代码'+tick+'](https://example.com)',true);
assert.ok(nestedVariants.includes('<em>斜体 <code>代码</code></em>'),'Italic text must restore nested inline code');
assert.ok(nestedVariants.includes('<a href="https://example.com" target="_blank" rel="noopener noreferrer"><code>链接代码</code></a>'),'Links must restore nested inline-code HTML');
assert.ok(renderer.renderMarkdown('# 兼容旧解析标题').includes('<h4>兼容旧解析标题</h4>'),'Existing Markdown explanations keep their original heading level');
for(const fragment of ['<h1>一级标题</h1>','<h2>二级标题</h2>','<strong>粗体</strong>','<em>斜体</em>','<del>删除线</del>','<code>行内代码</code>','<ul>','<ol>','markdown-task','<blockquote>','<table>','text-align:right','<pre><code class="language-js">','<a href="https://example.com"','<img src="https://example.com/image.png"','<hr>'])assert.ok(html.includes(fragment),'Missing Markdown rendering: '+fragment);
assert.ok(html.includes('&lt;script&gt;window.__markdownXss = true&lt;/script&gt;'),'Raw HTML must be escaped');
assert.ok(!html.includes('<script>'),'Raw scripts must never be inserted');
assert.ok(!html.includes('href="javascript:'),'Dangerous link schemes must not become anchors');
assert.ok(html.includes('javascript:alert(1)'),'Unsafe links remain visible as text');
assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'),'Code fences must escape HTML');
console.log('Personal note Markdown renderer: common blocks, inline syntax, safe links and raw HTML escaping OK');

require('../src/core/data-analysis.js');
const mathRenderer=create({safe:escape,DataAnalysis:globalThis.DataAnalysis});
const mathSource=[
 String.raw`增长率 $r$，用 $\frac{1}{n}$ 求增长量。`,
 String.raw`**真值**：$\Delta_{\text{真}} = \frac{800}{1+15\%}\times 15\%$`,
 String.raw`符号 \(x_1 + x_2\) 与 **$\Delta_{\text{估}}$**`,
 String.raw``,
 String.raw`$$`,
 String.raw`\frac{a}{b}`,
 String.raw`+ c`,
 String.raw`$$`,
 String.raw``,
 String.raw`\[\frac{1}{7}\]`,
 String.raw``,
 tick+String.raw`$\frac{1}{n}const assert=require('node:assert/strict');
const {create}=require('../src/practice/practice-card.js');
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const renderer=create({safe:escape,DataAnalysis:{rich:escape}});
const tick=String.fromCharCode(96),fence=tick.repeat(3);
const source=[
 '# 一级标题',
 '',
 '## 二级标题',
 '',
 '**粗体** *斜体* ~~删除线~~ '+tick+'行内代码'+tick,
 '',
 '- 列表一',
 '  - 嵌套列表',
 '- [x] 已完成任务',
 '- [ ] 待完成任务',
 '',
 '1. 有序列表',
 '2. 第二项',
 '',
 '> 引用内容',
 '',
 '| 论据 | 结论 |',
 '|:---|---:|',
 '| **对照实验** | '+tick+'指标下降'+tick+' |',
 '',
 fence+'js',
 'const unsafe = "<script>alert(1)</script>";',
 fence,
 '',
 '[安全链接](https://example.com)',
 '[危险链接](javascript:alert(1))',
 '![远程图片](https://example.com/image.png)',
 '',
 '---',
 '',
 '<script>window.__markdownXss = true</script>'
].join('\n');
const html=renderer.renderMarkdown(source,true);
const nested=renderer.renderMarkdown('**'+tick+'⑥ → ③ → ②'+tick+'**',true);
assert.ok(nested.includes('<strong><code>⑥ → ③ → ②</code></strong>'),'Bold text must restore nested inline-code HTML completely');
assert.ok(!nested.includes('\u0000'),'Nested inline markup must not leak renderer placeholders');
const nestedVariants=renderer.renderMarkdown('*斜体 '+tick+'代码'+tick+'* 和 ['+tick+'链接代码'+tick+'](https://example.com)',true);
assert.ok(nestedVariants.includes('<em>斜体 <code>代码</code></em>'),'Italic text must restore nested inline code');
assert.ok(nestedVariants.includes('<a href="https://example.com" target="_blank" rel="noopener noreferrer"><code>链接代码</code></a>'),'Links must restore nested inline-code HTML');
assert.ok(renderer.renderMarkdown('# 兼容旧解析标题').includes('<h4>兼容旧解析标题</h4>'),'Existing Markdown explanations keep their original heading level');
for(const fragment of ['<h1>一级标题</h1>','<h2>二级标题</h2>','<strong>粗体</strong>','<em>斜体</em>','<del>删除线</del>','<code>行内代码</code>','<ul>','<ol>','markdown-task','<blockquote>','<table>','text-align:right','<pre><code class="language-js">','<a href="https://example.com"','<img src="https://example.com/image.png"','<hr>'])assert.ok(html.includes(fragment),'Missing Markdown rendering: '+fragment);
assert.ok(html.includes('&lt;script&gt;window.__markdownXss = true&lt;/script&gt;'),'Raw HTML must be escaped');
assert.ok(!html.includes('<script>'),'Raw scripts must never be inserted');
assert.ok(!html.includes('href="javascript:'),'Dangerous link schemes must not become anchors');
assert.ok(html.includes('javascript:alert(1)'),'Unsafe links remain visible as text');
assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'),'Code fences must escape HTML');
console.log('Personal note Markdown renderer: common blocks, inline syntax, safe links and raw HTML escaping OK');

require('../src/core/data-analysis.js');
const mathRenderer=create({safe:escape,DataAnalysis:globalThis.DataAnalysis});
const mathSource=[
 String.raw`增长率 $r$，用 $\frac{1}{n}$ 求增长量。`,
 String.raw`**真值**：$\Delta_{\text{真}} = \frac{800}{1+15\%}\times 15\%$`,
 String.raw`符号 \(x_1 + x_2\) 与 **$\Delta_{\text{估}}$**`,
 String.raw``,
 String.raw`$$`,
 String.raw`\frac{a}{b}`,
 String.raw`+ c`,
 String.raw`$$`,
 String.raw``,
 String.raw`\[\frac{1}{7}\]`,
 String.raw``,
+tick,
 fence+'tex',
 String.raw`$\frac{1}{n}$`,
 fence
].join('\n');
// String.raw preserves the same backslashes as pasted AI Markdown.
const mathHtml=mathRenderer.renderMarkdown(mathSource,true);
assert.equal((mathHtml.match(/data-da-tex=/g)||[]).length,7,'All seven real formulas are tokenized, excluding code');
assert.ok(mathHtml.includes('data-da-tex="\\Delta_{\\text{真}} = \\frac{800}{1+15\\%}\\times 15\\%"'),'Formula internals preserved');
assert.ok(mathHtml.includes('<strong><span class="da-inline-math" data-da-tex="\\Delta_{\\text{估}}"'));
assert.equal((mathHtml.match(/class="da-equation"/g)||[]).length,2,'Display delimiters are parsed as block math');
assert.ok(mathHtml.includes('<code>$\\frac{1}{n}$</code>'),'Code remains literal');
