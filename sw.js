// Automatisch erzeugt von tools/build_sw.py – nicht von Hand bearbeiten.
const CACHE = "rwq-369f6c08fc03";
const ASSETS = [
"./",
"app.js",
"data/allgemein.js",
"data/boulder.js",
"data/lead.js",
"data/links.js",
"data/speed.js",
"data/teamspeed.js",
"data/wc_boulder.js",
"data/wc_general.js",
"data/wc_lead.js",
"data/wc_speed.js",
"data/wce.js",
"datenschutz.html",
"icons/apple-touch-icon.png",
"icons/icon-192.png",
"icons/icon-512.png",
"icons/icon-maskable-192.png",
"icons/icon-maskable-512.png",
"icons/icon-maskable.svg",
"icons/icon.svg",
"impressum.html",
"index.html",
"manifest.webmanifest",
"regelwerke/dav-regelwerk-27.1.pdf",
"regelwerke/wc-competition-rules-2026.pdf",
"regelwerke/wc-errata-2026-04-01.pdf",
"regelwerke/wc-event-regulations-2026.pdf",
"regelwerke/wce-youth-championship-2026.pdf",
"regelwerke/wce-youth-series-2026.pdf",
"styles.css",
"vendor/pdfjs/pdf.min.js",
"vendor/pdfjs/pdf.worker.min.js",
"viewer.html"
];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: "reload" })))));
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rwq-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (ev) => { if (ev.data === "skipWaiting") self.skipWaiting(); });

self.addEventListener("fetch", (ev) => {
  const req = ev.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  ev.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(req, { ignoreSearch: req.mode === "navigate" }).then((hit) =>
        hit || fetch(req).catch(() => (req.mode === "navigate" ? c.match("./") : Response.error()))
      )
    )
  );
});
