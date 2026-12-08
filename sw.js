/* Service worker: offline cache for the app shell + Firebase Cloud Messaging for daily reminders.
   Bump VERSION whenever app files change. */
const VERSION = "ssp-v54";
const SHELL = [
  "./", "index.html", "styles.css", "app.js", "data.js", "marking.js", "content/ghanshyam-charitra.js", "content/ghanshyam-charitra-facts.js", "content/ghanshyam-charitra-pieces.js", "content/yogiji-maharaj.js", "content/yogiji-maharaj-facts.js", "content/yogiji-maharaj-pieces.js", "content/kishore-satsang-prarambha.js", "content/kishore-satsang-prarambha-facts.js", "content/kishore-satsang-prarambha-pieces.js", "content/key-dates.js", "content/ghanshyam-charitra-quotes.js",
  "content/ghanshyam-charitra-recall.js", "content/ghanshyam-charitra-spotfix.js", "content/ghanshyam-charitra-order.js", "content/ghanshyam-charitra-reasons.js", "content/mock-papers.js", "cloud.js", "firebase-config.js",
  "manifest.webmanifest", "fonts/manrope.woff2",
  "images/quote-1.png", "images/quote-2.png", "images/quote-3.png", "images/pattern.png",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"
];

/* Push reminders (only once firebase-config.js has real values). */
importScripts("firebase-config.js");
const cfg = self.SSP_FIREBASE_CONFIG || {};
if (cfg.apiKey && !/^PASTE/.test(cfg.apiKey)) {
  const v = self.SSP_FIREBASE_VERSION;
  importScripts(
    `https://www.gstatic.com/firebasejs/${v}/firebase-app-compat.js`,
    `https://www.gstatic.com/firebasejs/${v}/firebase-messaging-compat.js`
  );
  firebase.initializeApp(cfg);
  firebase.messaging(); // shows the reminder notification when the app is closed
}

/* Open (or focus) the app when a reminder is tapped. */
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL("./", self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const c of list) if (c.url.startsWith(url) && "focus" in c) return c.focus();
      return self.clients.openWindow(url);
    })
  );
});

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Same-origin GETs: network first, fall back to the cache when offline.
   Firebase traffic is cross-origin and is left to the Firebase SDK. */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match("index.html")))
  );
});
