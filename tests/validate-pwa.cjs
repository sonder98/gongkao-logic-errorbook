const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const app = read('src/core/app.js');
const cloud = read('src/sync/cloud-service.js');
const dataLoader = read('src/core/data-loader.js');
const manifest = JSON.parse(read('manifest.webmanifest'));
const sw = read('sw.js');
const scratch = read('src/interaction/scratch-overlay.js');
const annotations = read('src/interaction/text-annotation.js');
const scratchCss=read('styles/scratch-overlay.css');
const academic=read('styles/academic-theme.css');
const imageViewer=read('src/interaction/image-viewer.js');
const practice=read('src/practice/practice-session.js');
const swipe=read('src/interaction/swipe-navigation.js');
assert.ok(html.includes('src="src/interaction/swipe-navigation.js"'));
assert.ok(html.includes('src="src/interaction/image-viewer.js"'),'Mobile image viewer must load before app startup');
assert.ok(html.indexOf('src="src/interaction/image-viewer.js"')<html.indexOf('src="src/core/app.js"'));
assert.ok(sw.includes("'./src/interaction/image-viewer.js'"),'Mobile image viewer must be cached offline');
assert.ok(imageViewer.includes("a[data-image-viewer]")&&imageViewer.includes('touchViewport'),'Viewer only intercepts linked images on touch-sized screens');
assert.doesNotThrow(()=>new vm.Script(imageViewer),'Image viewer module must parse as valid JavaScript');
assert.equal(typeof require('../src/interaction/image-viewer.js').create,'function');
assert.ok(sw.includes("'./src/interaction/swipe-navigation.js'"));
assert.ok(html.includes('src="src/interaction/device-position.js"'));
assert.ok(html.includes('src="src/knowledge/knowledge-renderer.js"'));
assert.ok(html.includes('src="src/knowledge/knowledge-catalog.js"'));
assert.ok(sw.includes("'./src/knowledge/knowledge-catalog.js'"),'Knowledge catalog must be available offline');
assert.ok(html.includes('src="src/core/data-loader.js"'),'Study data loader must load before the app entry');
assert.ok(sw.includes("'./src/core/data-loader.js'"),'Study data loader must be available offline');
assert.ok(sw.includes("'./src/knowledge/knowledge-renderer.js'"),'Knowledge renderer must be available offline');
assert.ok(sw.includes("'./src/interaction/device-position.js'"),'Bookmark script must remain cached offline');
assert.ok(swipe.includes('gesturestart')&&swipe.includes('touchstart'));
assert.match(html,/name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"/);
assert.ok(html.includes('src="src/practice/practice-session.js"'));
assert.ok(sw.includes("'./src/practice/practice-session.js'"));
assert.ok(html.includes('src="src/practice/practice-comments.js"'));
assert.ok(sw.includes("'./src/practice/practice-comments.js'"));
assert.ok(practice.includes('practiceAttempts')&&practice.includes('practiceCorrect'));
assert.ok(practice.includes('lastSubmittedAt'),'Practice records retain the cross-device resume timestamp');
assert.ok(practice.includes('practiceSubmissions'),'Practice records retain cumulative accepted submissions');
assert.ok(practice.includes('historyTimestamps')&&practice.includes('historyIds'),'Practice records retain ordered history metadata');
assert.match(sw,/const CACHE_VERSION = 'v\d+'/,'PWA shell cache is versioned');

assert.ok(html.includes('href="styles/academic-theme.css"'));
assert.ok(html.includes('href="styles/base.css"'));
assert.ok(sw.includes("'./styles/base.css'"));
assert.ok(sw.includes("'./styles/academic-theme.css'"));
assert.ok(academic.includes('.academic-topbar'));
assert.ok(academic.includes('.kb-structured-jump'));
assert.ok(academic.includes('.image-viewer__stage')&&academic.includes('100dvh'));
assert.ok(academic.includes('safe-area-inset-top')&&academic.includes('safe-area-inset-bottom'));
assert.ok(academic.includes('object-fit:contain'),'Preview must show the full image without cropping');


// Pinch-lock viewport string is asserted above. Safari may override the lock.
assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/);
assert.match(html, /name="apple-mobile-web-app-title" content="Workspace"/);
assert.match(html, /name="application-name" content="Workspace"/);
assert.match(html, /<title>Workspace<\/title>/);
assert.match(html, /name="apple-mobile-web-app-status-bar-style" content="black-translucent"/);
assert.match(html, /rel="apple-touch-icon" sizes="192x192" href="\.\/icons\/apple-touch-icon-v3\.png"/);
assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
assert.match(html, /navigator\.serviceWorker\.register\('\.\/sw\.js'/);

assert.ok(html.includes('href="./styles/scratch-overlay.css"'));
assert.ok(html.includes('src="src/interaction/scratch-overlay.js"'));
assert.ok(html.includes('src="src/interaction/text-annotation.js"'));
assert.ok(sw.includes('./src/interaction/text-annotation.js'));
assert.ok(annotations.includes("['highlight','高亮']")&&annotations.includes("['text','添加文字']"));
assert.ok(annotations.includes('fill="none"'),'Circle tool icon must be a hollow ring');
assert.ok(annotations.includes('annotation-circle'),'Desktop circle annotations must be hollow');
assert.ok(html.includes('id="scratchCanvas"'));
assert.ok(html.includes('id="scratchDone"'));
assert.ok(sw.includes('./src/interaction/scratch-overlay.js'));
assert.ok(sw.includes('./styles/scratch-overlay.css'));
assert.ok(scratch.includes('function confirmClear(m,onConfirm)'),'Hand-writing clear must use the in-app confirmation');
assert.ok(scratch.includes("setAttribute('role','alertdialog')"));
assert.doesNotMatch(scratch,/!\s*confirm\s*\(/,'Hand-writing clear must not use native confirm()');
assert.ok(scratchCss.includes('.scratch-confirm-backdrop'));
assert.ok(scratchCss.includes('.scratch-confirm-dialog'));
assert.match(scratch, /pointerdown/);
assert.ok(scratch.includes("e.pointerType==='touch'"));

assert.equal(manifest.start_url, './');
assert.equal(manifest.scope, './');
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.lang, 'zh-CN');
assert.equal(manifest.name, 'Workspace');
assert.equal(manifest.short_name, 'Workspace');
assert.equal(manifest.description, '个人知识与资料管理工作台');
assert.ok(manifest.icons.some(icon => icon.sizes === '192x192'));
assert.ok(manifest.icons.some(icon => icon.sizes === '512x512' && icon.type === 'image/svg+xml' && icon.purpose.includes('maskable')));
assert.ok(read('icons/icon-512.svg').includes('width="512" height="512"'));

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function checkPng(file, size) {
  const png = fs.readFileSync(path.join(root, file));
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', file + ' PNG signature');
  assert.equal(png.readUInt32BE(16), size, file + ' width');
  assert.equal(png.readUInt32BE(20), size, file + ' height');
  let offset = 8, ended = false;
  const imageData = [];
  while (offset < png.length) {
    assert.ok(offset + 12 <= png.length, file + ' truncated PNG');
    const length = png.readUInt32BE(offset);
    assert.ok(offset + 12 + length <= png.length, file + ' truncated PNG chunk');
    const tag = png.toString('ascii', offset + 4, offset + 8);
    assert.equal(crc32(png.subarray(offset + 4, offset + 8 + length)),
      png.readUInt32BE(offset + 8 + length), file + ' invalid ' + tag + ' CRC');
    if (tag === 'IDAT') imageData.push(png.subarray(offset + 8, offset + 8 + length));
    offset += 12 + length;
    if (tag === 'IEND') { ended = true; break; }
  }
  assert.ok(ended && imageData.length, file + ' missing image data');
  const channels = { 2: 3, 6: 4 }[png[25]];
  assert.ok(channels && png[24] === 8, file + ' unsupported PNG format');
  const decoded = zlib.inflateSync(Buffer.concat(imageData));
  assert.equal(decoded.length, size * (1 + size * channels), file + ' invalid image scanlines');
}
for (const [file, expectedSize] of [
  ['icons/icon-192.png', 192],
  ['icons/apple-touch-icon.png', 192],
  ['icons/apple-touch-icon-v3.png', 192]
]) checkPng(file, expectedSize);
assert.ok(sw.includes('./icons/apple-touch-icon-v3.png'), 'SW must precache the current iOS icon');

for (const file of [
  'data/argument/questions.json',
  'data/argument/knowledge.json',
  'data/formal/formal-questions.json',
  'data/formal/formal-knowledge.json',
  'data/analysis/data-materials.json',
  'data/analysis/data-questions.json',
  'data/analysis/data-knowledge.json',
  'data/verbal/verbal-questions.json'
]) {
  assert.ok(sw.includes('./' + file), 'Service Worker should precache ' + file);
  assert.ok(dataLoader.includes("'" + file + "'"), 'Data loader must request ' + file);
}
assert.match(dataLoader,/cache:\s*'no-cache'/,'Study JSON requests must retain no-cache semantics');
assert.ok(!/fetch\(['"](?:\.\/)?data\/(?:argument|formal|analysis|verbal)\//.test(app),
  'The app entry must delegate JSON requests to src/core/data-loader.js');

assert.match(sw, /async function networkFirst\(request\)/);
assert.ok(sw.includes("CACHE_PREFIX + 'images-v1'")&&sw.includes('IMAGE_META_CACHE'),'Images retain independent caches across shell updates');
assert.match(sw,/event\.respondWith\(task\.then\(result => result\.response\)\)/);
assert.ok(sw.includes('const cached = await cache.match(request)')&&sw.includes('IMAGE_TTL_MS'),'Image reads are cache-first with non-blocking revalidation');
assert.ok(html.includes('src="src/interaction/image-variants.js"')&&sw.includes('./src/interaction/image-variants.js'));
assert.match(sw, /const response = await fetch\(request\)/);
assert.match(sw, /await cache\.put\(request, response\.clone\(\)\)/);
assert.match(sw, /if \(cached\) return cached/);
assert.ok(!html.includes('supabase-js@2'),'Supabase SDK must not block HTML parsing');
assert.match(cloud,/await loadSupabaseWhenOnline\(\)/,'Cloud SDK loads after local startup');
assert.match(cloud,/script\.async=true/,'Cloud SDK script is asynchronous');
assert.match(app,/void setupCloud\(\)/,'Cloud initialization must not block the local boot flow');
assert.match(app,/void loadRemainingModules\(\)/,'Non-target study modules load after first restoration');
assert.match(app,/function parseHashRoute\(\)/,'Initial deep links are parsed before module loading');
assert.match(app,/route\?\.id\?restoreHashView\(\):false/,'A hash without a concrete item falls back to the device bookmark');
assert.match(app,/window\.addEventListener\('popstate',handleRouteHistory\)/,'Browser history navigation restores its route');
assert.match(app,/window\.addEventListener\('pageshow'/,'BFCache restoration is checked without resetting a preserved page');
assert.match(app,/exam:bookmark-restored/,'Local restoration exposes a startup performance mark');

console.log('PWA manifest, async cloud startup, local resume and network-first data loading: OK');

assert.ok(html.includes('src="src/knowledge/figure-mindmap.js"')&&sw.includes('./src/knowledge/figure-mindmap.js'),'Vector mind map is included offline');
