/* Service worker: offline cache for the app shell + Firebase Cloud Messaging for daily reminders.
   Bump VERSION whenever app files change. */
const VERSION = "ssp-v112";
const SHELL = [
  "./", "index.html", "styles.css", "app.js", "data.js", "marking.js", "content/ghanshyam-charitra.js", "content/ghanshyam-charitra-facts.js", "content/ghanshyam-charitra-pieces.js", "content/yogiji-maharaj.js", "content/yogiji-maharaj-facts.js", "content/yogiji-maharaj-pieces.js", "content/kishore-satsang-prarambha.js", "content/kishore-satsang-prarambha-facts.js", "content/kishore-satsang-prarambha-pieces.js", "content/nilkanth-charitra.js", "content/nilkanth-charitra-facts.js", "content/nilkanth-charitra-pieces.js", "content/nilkanth-charitra-quotes.js", "content/nilkanth-charitra-recall.js", "content/nilkanth-charitra-spotfix.js", "content/nilkanth-charitra-order.js", "content/nilkanth-charitra-reasons.js", "content/satsang-reader-1.js", "content/satsang-reader-1-facts.js", "content/satsang-reader-1-pieces.js", "content/satsang-reader-1-quotes.js", "content/satsang-reader-1-recall.js", "content/satsang-reader-1-spotfix.js", "content/satsang-reader-1-order.js", "content/satsang-reader-1-reasons.js", "content/kishore-satsang-pravesh.js", "content/kishore-satsang-pravesh-facts.js", "content/kishore-satsang-pravesh-pieces.js", "content/kishore-satsang-pravesh-quotes.js", "content/kishore-satsang-pravesh-recall.js", "content/kishore-satsang-pravesh-spotfix.js", "content/kishore-satsang-pravesh-order.js", "content/kishore-satsang-pravesh-reasons.js", "content/kishore-satsang-pravesh-verses.js", "content/shastriji-maharaj.js", "content/shastriji-maharaj-facts.js", "content/shastriji-maharaj-pieces.js", "content/shastriji-maharaj-quotes.js", "content/shastriji-maharaj-recall.js", "content/shastriji-maharaj-spotfix.js", "content/shastriji-maharaj-order.js", "content/shastriji-maharaj-reasons.js", "content/sahajanand-charitra.js", "content/sahajanand-charitra-facts.js", "content/sahajanand-charitra-pieces.js", "content/sahajanand-charitra-quotes.js", "content/sahajanand-charitra-recall.js", "content/sahajanand-charitra-spotfix.js", "content/sahajanand-charitra-order.js", "content/sahajanand-charitra-reasons.js", "content/satsang-reader-2.js", "content/satsang-reader-2-facts.js", "content/satsang-reader-2-pieces.js", "content/satsang-reader-2-quotes.js", "content/satsang-reader-2-recall.js", "content/satsang-reader-2-spotfix.js", "content/satsang-reader-2-order.js", "content/satsang-reader-2-reasons.js", "content/satsang-reader-2-verses.js", "content/kishore-satsang-parichay.js", "content/kishore-satsang-parichay-verses.js", "content/kishore-satsang-parichay-facts.js", "content/kishore-satsang-parichay-pieces.js", "content/kishore-satsang-parichay-quotes.js", "content/kishore-satsang-parichay-recall.js", "content/kishore-satsang-parichay-spotfix.js", "content/kishore-satsang-parichay-order.js", "content/kishore-satsang-parichay-reasons.js", "content/key-dates.js", "content/ghanshyam-charitra-quotes.js",
  "content/ghanshyam-charitra-recall.js", "content/ghanshyam-charitra-spotfix.js", "content/ghanshyam-charitra-order.js", "content/ghanshyam-charitra-reasons.js", "content/yogiji-maharaj-quotes.js", "content/yogiji-maharaj-recall.js", "content/yogiji-maharaj-reasons.js", "content/yogiji-maharaj-spotfix.js", "content/kishore-satsang-prarambha-recall.js", "content/kishore-satsang-prarambha-spotfix.js", "content/kishore-satsang-prarambha-verses.js", "content/kishore-satsang-prarambha-quotes.js", "content/kishore-satsang-prarambha-order.js", "content/kishore-satsang-prarambha-reasons.js", "content/yogiji-maharaj-order.js", "content/mock-papers.js", "cloud.js", "firebase-config.js",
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
