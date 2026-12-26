/* 公考学习 PWA service worker
 * First-party app/data requests are network-first. The existing JSON fetches
 * still use cache:'no-cache'; this worker only refreshes the offline fallback.
 */
const CACHE_PREFIX = 'gongkao-pwa-';
const CACHE_VERSION = 'v133';
const SHELL_CACHE = CACHE_PREFIX + CACHE_VERSION + '-shell';
const DATA_CACHE = CACHE_PREFIX + CACHE_VERSION + '-data';
// Images are independent of release-specific shell and JSON caches.
const IMAGE_CACHE = CACHE_PREFIX + 'images-v1';
const IMAGE_META_CACHE = CACHE_PREFIX + 'image-meta-v1';
const IMAGE_TTL_MS = 24 * 60 * 60 * 1000;
const APP_BASE = new URL(self.registration.scope);
const imageRequests = new Map();
function isStudyImage(url) {
  return url.origin === APP_BASE.origin && url.pathname.startsWith(APP_BASE.pathname + 'assets/') &&
    /\.(?:png|jpe?g|webp|avif|gif|svg)$/i.test(url.pathname);
}

const SHELL_FILES = [
  './',
  './index.html',
  './styles/base.css',
  './styles/data-analysis.css',
  './styles/academic-theme.css',
  './styles/single-scroll.css',
  './src/practice/single-scroll.js',
  './src/practice/practice-session.js',
  './src/practice/practice-comments.js',
  './src/sync/cloud-sync.js',
  './src/interaction/swipe-navigation.js',
  './src/interaction/device-position.js',
  './src/interaction/image-viewer.js',
  './src/interaction/image-variants.js',
  './src/knowledge/knowledge-sheet.js',
  './src/knowledge/knowledge-renderer.js',
  './src/knowledge/knowledge-catalog.js',
  './src/core/data-analysis.js',
  './src/core/data-loader.js',
  './src/knowledge/figure-mindmap.js',
  './src/knowledge/knowledge-controller.js',
   './src/knowledge/knowledge-comments.js',
  './src/practice/practice-view-model.js',
  './src/practice/practice-card.js',
  './src/core/progress-repository.js',
  './src/sync/cloud-gateway.js',
  './src/sync/cloud-service.js',
  './src/practice/personal-question-import.js',
  './src/practice/personal-question-bank.js',
  './src/practice/personal-question-editor.js',
  './src/knowledge/figure-practice.js',
  './src/core/app.js',
  './styles/scratch-overlay.css',
  './src/interaction/scratch-overlay.js',
  './src/interaction/text-annotation.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.svg',
  './icons/apple-touch-icon.png',
  './icons/apple-touch-icon-v3.png'
];

const DATA_FILES = [
  './data/argument/questions.json',
  './data/argument/knowledge.json',
  './data/formal/formal-questions.json',
  './data/formal/formal-knowledge.json',
  './data/analysis/data-materials.json',
  './data/analysis/data-questions.json',
  './data/analysis/data-knowledge.json',
  './data/verbal/verbal-questions.json',
  './data/figure/figure-knowledge.json',
  './data/figure/figure-practice.json',
  './data/quantity/quantity-knowledge.json'
];

function absoluteUrl(path) {
  return new URL(path, APP_BASE).href;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shellCache = await caches.open(SHELL_CACHE);
    await shellCache.addAll(SHELL_FILES.map(path => new Request(absoluteUrl(path), { cache: 'reload' })));

    // Preload the current data snapshot for first-launch offline use.
    // Future successful JSON requests are also cached by the fetch handler.
    const dataCache = await caches.open(DATA_CACHE);
    await Promise.all(DATA_FILES.map(async path => {
      const request = new Request(absoluteUrl(path), { cache: 'no-cache' });
      try {
        const response = await fetch(request);
        if (response.status === 200) await dataCache.put(request, response.clone());
      } catch (_) {
        // A data file that cannot be fetched during installation can still be
        // retrieved and cached the next time the app is online.
      }
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, DATA_CACHE, IMAGE_CACHE, IMAGE_META_CACHE]);
    const names = await caches.keys();
    // Adopt previously downloaded images before deleting obsolete shell caches.
    const images = await caches.open(IMAGE_CACHE);
    for (const name of names.filter(n => n.startsWith(CACHE_PREFIX) && /-shell$/.test(n) && n !== SHELL_CACHE)) {
      const old = await caches.open(name);
      for (const request of await old.keys()) {
        if (!isStudyImage(new URL(request.url)) || await images.match(request)) continue;
        const response = await old.match(request);
        if (response?.ok) {
          try { await images.put(request, response); } catch (_) { /* quota: keep application available */ }
        }
      }
    }
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && !keep.has(name))
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const url = new URL(request.url);
  const cacheName = url.pathname.endsWith('.json') ? DATA_CACHE : SHELL_CACHE;
  const cache = await caches.open(cacheName);

  try {
    const response = await fetch(request);
    if (response.status === 200) await cache.put(request, response.clone());
    return response;
  } catch (_) {
    const cached = await cache.match(request) || await caches.match(request);
    if (cached) return cached;

    if (request.mode === 'navigate') {
      const shellCache = await caches.open(SHELL_CACHE);
      const fallback = await shellCache.match(absoluteUrl('./'))
        || await shellCache.match(absoluteUrl('./index.html'));
      if (fallback) return fallback;
    }

    return new Response('当前处于离线状态，且该资源尚未缓存。请联网后重新打开。', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }
}

// Return the network body without waiting for the Cache Storage write. Share
// in-flight requests so lazy loading and idle prefetch never duplicate downloads.
function downloadImage(request, cache, meta, revalidate = false) {
  const key = request.url;
  if (imageRequests.has(key)) return imageRequests.get(key);
  const task = (async () => {
    const response = await fetch(request, revalidate ? { cache: 'no-cache' } : undefined);
    const done = response.ok && response.status === 200
      ? (async () => {
          try {
            await cache.put(request, response.clone());
            await meta.put(request, new Response(String(Date.now())));
          } catch (_) { /* image display must not depend on storage quota */ }
        })()
      : Promise.resolve();
    return { response, done };
  })();
  imageRequests.set(key, task);
  task.then(result => result.done, () => {}).finally(() => {
    if (imageRequests.get(key) === task) imageRequests.delete(key);
  });
  return task;
}
async function imageFirst(request) {
  try {
    const [cache, meta] = await Promise.all([caches.open(IMAGE_CACHE), caches.open(IMAGE_META_CACHE)]);
    const cached = await cache.match(request);
    if (cached) {
      // Content-addressed WebP variants are immutable. For original paths,
      // revalidate at most once per day without blocking reading.
      const done = /\.[a-f0-9]{12}\.webp$/i.test(new URL(request.url).pathname) ? Promise.resolve() : (async () => {
        try {
          const checked = await meta.match(request);
          const age = checked ? Date.now() - Number(await checked.text()) : Infinity;
          if (age >= IMAGE_TTL_MS) {
            const update = await downloadImage(request, cache, meta, true);
            await update.done;
          }
        } catch (_) { /* offline: cached image stays available */ }
      })();
      return { response: cached, done };
    }
    const result = await downloadImage(request, cache, meta);
    return { response: result.response.clone(), done: result.done };
  } catch (_) {
    try {
      return { response: await fetch(request), done: Promise.resolve() };
    } catch (_) {
      return { response: new Response('', { status: 503 }), done: Promise.resolve() };
    }
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.origin !== self.location.origin || !url.pathname.startsWith(scopePath)) return;

  if (isStudyImage(url) && !request.headers.has('Range')) {
    const task = imageFirst(request);
    event.respondWith(task.then(result => result.response));
    event.waitUntil(task.then(result => result.done).catch(() => {}));
    return;
  }
  // Network-first means new questions/notes are fetched from Pages immediately;
  // Cache Storage is only the offline fallback, never the online source of truth.
  event.respondWith(networkFirst(request));
});
