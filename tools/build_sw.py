#!/usr/bin/env python3
"""Erzeugt sw.js mit der Liste aller Dateien für die Offline-Nutzung.

Die Cache-Version ist ein Hash über alle Dateien – nach jeder Änderung
einfach erneut ausführen:  python3 tools/build_sw.py
"""
import hashlib, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATTERNS = ["index.html", "viewer.html", "impressum.html", "datenschutz.html", "styles.css", "app.js", "plan.js",
            "manifest.webmanifest", "data/questions.js", "data/links.js", "regelwerke/*.pdf", "vendor/pdfjs/*.js", "icons/*", "img/*"]

files = sorted({p.relative_to(ROOT).as_posix() for pat in PATTERNS for p in ROOT.glob(pat) if p.is_file()})
h = hashlib.sha256()
for f in files:
    h.update(f.encode()); h.update((ROOT / f).read_bytes())
version = h.hexdigest()[:12]
assets = ["./"] + files

sw = f"""// Automatisch erzeugt von tools/build_sw.py – nicht von Hand bearbeiten.
const CACHE = "rwq-{version}";
const ASSETS = {json.dumps(assets, indent=0)};

self.addEventListener("install", (ev) => {{
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, {{ cache: "reload" }})))));
}});

self.addEventListener("activate", (ev) => {{
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rwq-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener("message", (ev) => {{ if (ev.data === "skipWaiting") self.skipWaiting(); }});

self.addEventListener("fetch", (ev) => {{
  const req = ev.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  ev.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(req, {{ ignoreSearch: req.mode === "navigate" }}).then((hit) =>
        hit || fetch(req).catch(() => (req.mode === "navigate" ? c.match("./") : Response.error()))
      )
    )
  );
}});
"""
if "--check" in sys.argv:
    cur = (ROOT / "sw.js").read_text(encoding="utf-8") if (ROOT / "sw.js").exists() else ""
    if cur != sw:
        sys.exit("sw.js ist veraltet – bitte tools/build.sh ausführen.")
    print(f"sw.js aktuell (Version {version})")
    sys.exit(0)
(ROOT / "sw.js").write_text(sw, encoding="utf-8")
print(f"sw.js: {len(assets)} Dateien, Version {version}")
