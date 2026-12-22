// Offline-Cache für die Web-App. CACHE und CORE trägt `scripts/web-clean.mjs` beim Web-Build ein
// (Version = Hash über alle Dateien, Liste = alle Dateien des Builds).
// Seite (index.html): erst Netz, sonst Cache – so kommen Updates sofort an.
// JSON-Daten und realdaten/: erst Netz, sonst Cache.
// Alles andere (JS, CSS, Schrift, Bilder): erst Cache, sonst Netz und dann merken.
const CACHE = 'formationen-b565b13bc1';
// Hauptseite und Testversion (Ordner test/) teilen sich eine Adresse: nur eigene Caches und eigene Dateien anfassen
const PREFIX = CACHE.slice(0, CACHE.lastIndexOf('-') + 1);
const SCOPE = new URL('./', self.location).pathname;
const OPTS = { ignoreVary: true };
const CORE = ["./","./Anleitung-Knallerbsen-TanzApp.pdf","./assets/cabin-latin-400-normal-BKl0A_G7.woff","./assets/cabin-latin-400-normal-CexE3FJz.woff2","./assets/cabin-latin-600-normal-BusbDEVs.woff","./assets/cabin-latin-600-normal-DtpeLQXC.woff2","./assets/cabin-latin-700-normal-BOC0lh-o.woff","./assets/cabin-latin-700-normal-BSVyX4_V.woff2","./assets/esm-B7dvdBfk.js","./assets/esm-CMjzE9ar.js","./assets/index-B7TPEhWW.js","./assets/index-D8xODvoe.css","./assets/web-B0AGjz-R.js","./assets/web-Bh5L_0lK.js","./assets/web-qE6nCE9L.js","./demo/sister-act.json","./icons/icon-192.png","./icons/icon-512.png","./index.html","./logo.png","./manifest.webmanifest","./realdaten/sister-act.json"];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const { pathname } = new URL(req.url);
  if (!pathname.startsWith(SCOPE) || pathname.startsWith(`${SCOPE}test/`)) return;
  if (req.mode === 'navigate') {
    // Nur die echte Startseite merken: Fehlerseiten oder die PDF-Anleitung dürfen sie nicht überschreiben
    const isStart = pathname === SCOPE || pathname === `${SCOPE}index.html`;
    const cached = (key) => caches.open(CACHE).then((c) => c.match(key, OPTS));
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (!isStart) return res;
          if (!res.ok) return cached('./index.html').then((hit) => hit || res);
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => cached(req).then((hit) => hit || cached('./index.html'))),
    );
    return;
  }
  // Daten (Beispiel, Testdaten): erst Netz, damit neue Zeiten sofort ankommen; Musik der Testdaten nicht cachen
  const path = new URL(req.url).pathname;
  if (path.includes('/realdaten/') || path.endsWith('.json')) {
    if (path.endsWith('.mp3')) return;
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, OPTS).then((hit) => hit || Response.error())),
    );
    return;
  }
  e.respondWith(
    caches.match(req, OPTS).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
