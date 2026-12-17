/* Evenly service worker: makes the app installable and opens it fast.
 * - Built files under /assets/ have unique names, so they are cached forever (cache-first).
 * - Pages: network first, falling back to the cached app shell when offline.
 * - API calls, uploads and live updates are never cached. */
const VERSION = 'evenly-v4';
const ANY = { ignoreVary: true }; // the server varies answers by Origin, which would otherwise hide saved files
const SHELL = ['/boot.js', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png'];

/* The free server sleeps when nobody uses it. While it wakes, the host answers with its own loading page.
 * That page must never be shown to a returning visitor, or saved as if it were Evenly. */
const isEvenly = (res) => res.clone().text().then((t) => t.includes('id="root"') && t.includes('/assets/'));
async function keepShell(res) {
  const cache = await caches.open(VERSION);
  await cache.put('/', res.clone());
  // Save the files this page needs too, so it can open with no server at all
  const html = await res.text();
  const files = [...new Set(html.match(/\/assets\/[\w.-]+\.(?:js|css)/g) || [])];
  await Promise.all(files.map(async (f) => { if (!(await cache.match(f, ANY))) await cache.add(f).catch(() => {}); }));
}
/** A screen's own file. While the server wakes it answers with a web page instead, so wait and ask again (up to 2 minutes). */
async function fetchFile(req, tries = 40) {
  const res = await fetch(req);
  const loading = /html/.test(res.headers.get('content-type') || '');
  if (res.ok && !loading) {
    const cache = await caches.open(VERSION);
    await cache.put(req, res.clone());
    return res;
  }
  if (!loading || !tries || (await isEvenly(res))) return res; // Evenly's own page here means the file no longer exists
  await new Promise((ok) => { setTimeout(ok, 3000); });
  return fetchFile(req, tries - 1);
}
async function openPage(req) {
  const saved = await caches.match('/', ANY);
  const fresh = fetch(req).then(async (res) => {
    if (res.ok && (await isEvenly(res))) { await keepShell(res.clone()); return res; }
    return saved || res;
  });
  if (!saved) return fresh;
  // Newest version when the server is awake; after 2.5 seconds, or on any failure, the saved one
  return Promise.race([fresh.catch(() => saved), new Promise((ok) => { setTimeout(() => ok(saved), 2500); })]).then((r) => r.clone());
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => fetch('/')).then(async (r) => { if (r.ok && (await isEvenly(r))) await keepShell(r); }).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(api|uploads|socket\.io|@vite|@react-refresh|src|node_modules)\b/.test(url.pathname)) return;

  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req, ANY).then((hit) => hit || fetchFile(req)));
    return;
  }

  if (url.pathname === '/boot.js') {
    e.respondWith(fetch(req).then((r) => (/javascript/.test(r.headers.get('content-type') || '') ? r : caches.match('/boot.js', ANY).then((c) => c || r))).catch(() => caches.match('/boot.js', ANY)));
    return;
  }

  if (req.mode === 'navigate') {
    const page = openPage(req);
    e.respondWith(page);
    e.waitUntil(page.catch(() => {}));
  }
});
