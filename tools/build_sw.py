#!/usr/bin/env python3
"""Erzeugt sw.js mit der Liste aller Dateien für die Offline-Nutzung.

Zwei Caches: "rwq-<hash>" für Quiz und Fragen (bei jeder Änderung neu) und
"rwq-lib-<hash>" für die großen, seltenen Dateien (PDFs, pdf.js) – der bleibt bei
neuen Fragen erhalten und wird nur neu geladen, wenn sich dort etwas ändert.
Nach jeder Änderung einfach erneut ausführen:  python3 tools/build_sw.py
"""
import hashlib, json, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PATTERNS = ["index.html", "viewer.html", "impressum.html", "datenschutz.html", "styles.css", "app.js", "plan.js",
            "manifest.webmanifest", "data/questions.js", "data/links.js", "regelwerke/*.pdf", "vendor/pdfjs/*.js", "icons/*", "img/*"]

files = sorted({p.relative_to(ROOT).as_posix() for pat in PATTERNS for p in ROOT.glob(pat) if p.is_file()})
LIB = ("regelwerke/", "vendor/")
def digest(names):
    h = hashlib.sha256()
    for f in names:
        h.update(f.encode()); h.update((ROOT / f).read_bytes())
    return h.hexdigest()[:12]
version = digest(files)
lib_version = digest([f for f in files if f.startswith(LIB)])
assets = ["./"] + files

sw = f"""// Automatisch erzeugt von tools/build_sw.py – nicht von Hand bearbeiten.
const CACHE = "rwq-{version}";
const LIB = "rwq-lib-{lib_version}"; // PDFs und pdf.js: bleibt bei neuen Fragen erhalten
const ASSETS = {json.dumps(assets, indent=0)};
const isLib = (u) => /^(regelwerke|vendor)\//.test(u);
const fresh = (u) => new Request(u, {{ cache: "reload" }});

self.addEventListener("install", (ev) => {{
  ev.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => c.addAll(ASSETS.filter((u) => !isLib(u)).map(fresh))),
    // Nur fehlende Dateien laden; nach einem Abbruch geht es beim nächsten Mal dort weiter
    caches.open(LIB).then((c) => Promise.all(ASSETS.filter(isLib).map((u) => c.match(u).then((hit) => hit || c.add(fresh(u)))))),
  ]));
}});

self.addEventListener("activate", (ev) => {{
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("rwq-") && k !== CACHE && k !== LIB).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
}});

self.addEventListener("message", (ev) => {{ if (ev.data === "skipWaiting") self.skipWaiting(); }});

self.addEventListener("fetch", (ev) => {{
  const req = ev.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  ev.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(req, {{ ignoreSearch: req.mode === "navigate" }})
        .then((hit) => hit || caches.open(LIB).then((l) => l.match(req)))
        .then((hit) => hit || fetch(req).catch(() => (req.mode === "navigate" ? c.match("./") : Response.error())))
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
