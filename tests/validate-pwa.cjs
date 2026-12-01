const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('index.html');
const dataLoader = read('data-loader.js');
const manifest = JSON.parse(read('manifest.webmanifest'));
const sw = read('sw.js');
const scratch = read('scratch-overlay.js');
const academic=read('academic-theme.css');
const practice=read('practice-session.js');
const swipe=read('swipe-navigation.js');
assert.ok(html.includes('src="swipe-navigation.js"'));
assert.ok(sw.includes("'./swipe-navigation.js'"));
assert.ok(html.includes('src="device-position.js"'));
assert.ok(html.includes('src="knowledge-renderer.js"'));
assert.ok(html.includes('src="knowledge-catalog.js"'));
assert.ok(sw.includes("'./knowledge-catalog.js'"),'Knowledge catalog must be available offline');
assert.ok(html.includes('src="data-loader.js"'),'Study data loader must load before the app entry');
assert.ok(sw.includes("'./data-loader.js'"),'Study data loader must be available offline');
assert.ok(sw.includes("'./knowledge-renderer.js'"),'Knowledge renderer must be available offline');
assert.ok(sw.includes("'./device-position.js'"),'Bookmark script must remain cached offline');
assert.ok(swipe.includes('gesturestart')&&swipe.includes('touchstart'));
assert.match(html,/name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"/);
assert.ok(html.includes('src="practice-session.js"'));
assert.ok(sw.includes("'./practice-session.js'"));
assert.ok(practice.includes('practiceAttempts')&&practice.includes('practiceCorrect'));
assert.ok(practice.includes('lastSubmittedAt'),'Practice records retain the cross-device resume timestamp');
assert.match(sw,/const CACHE_VERSION = 'v\d+'/,'PWA shell cache is versioned');

assert.ok(html.includes('href="academic-theme.css"'));
assert.ok(sw.includes("'./academic-theme.css'"));
assert.ok(academic.includes('.academic-topbar'));
assert.ok(academic.includes('.kb-structured-jump'));


// Pinch-lock viewport string is asserted above. Safari may override the lock.
assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/);
assert.match(html, /name="apple-mobile-web-app-title" content="Exam"/);
assert.match(html, /name="apple-mobile-web-app-status-bar-style" content="black-translucent"/);
assert.match(html, /rel="apple-touch-icon" sizes="192x192" href="\.\/icons\/apple-touch-icon-v3\.png"/);
assert.match(html, /rel="manifest" href="\.\/manifest\.webmanifest"/);
assert.match(html, /navigator\.serviceWorker\.register\('\.\/sw\.js'/);

assert.ok(html.includes('href="./scratch-overlay.css"'));
assert.ok(html.includes('src="scratch-overlay.js"'));
assert.ok(html.includes('id="scratchCanvas"'));
assert.ok(html.includes('id="scratchDone"'));
assert.ok(sw.includes('./scratch-overlay.js'));
assert.ok(sw.includes('./scratch-overlay.css'));
assert.match(scratch, /pointerdown/);
assert.ok(scratch.includes("e.pointerType==='touch'"));

assert.equal(manifest.start_url, './');
assert.equal(manifest.scope, './');
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.lang, 'zh-CN');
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
  'questions.json',
  'knowledge.json',
  'formal-questions.json',
  'formal-knowledge.json',
  'data-materials.json',
  'data-questions.json',
  'data-knowledge.json',
  'verbal-questions.json'
]) {
  assert.ok(sw.includes('./' + file), 'Service Worker should precache ' + file);
  assert.ok(dataLoader.includes("'" + file + "'"), 'Data loader must request ' + file);
}
assert.match(dataLoader,/cache:\s*'no-cache'/,'Study JSON requests must retain no-cache semantics');
assert.ok(!/fetch\(['"](?:questions|knowledge|formal-questions|formal-knowledge|data-materials|data-questions|data-knowledge)\.json/.test(html),
  'The app entry must delegate JSON requests to data-loader.js');

assert.match(sw, /async function networkFirst\(request\)/);
assert.match(sw, /const response = await fetch\(request\)/);
assert.match(sw, /await cache\.put\(request, response\.clone\(\)\)/);
assert.match(sw, /if \(cached\) return cached/);

console.log('PWA manifest, iOS metadata, icons, service worker and no-cache data loading: OK');
