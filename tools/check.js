// Prüft alle Fragendateien auf Vollständigkeit und gültige Werte.
// Aufruf: node tools/check.js
global.window = {};
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const FILES = ["lead", "boulder", "speed", "teamspeed", "allgemein", "wc_lead", "wc_boulder", "wc_speed", "wc_general", "wce"];
for (const f of FILES) eval(fs.readFileSync(path.join(root, "data", f + ".js"), "utf8"));

const Q = window.QUESTIONS;
const ids = new Set();
const byGroup = {};
let errors = 0;
const fail = (id, msg) => { console.log(`${id}: ${msg}`); errors++; };

for (const q of Q) {
  if (ids.has(q.id)) fail(q.id, "doppelte ID");
  ids.add(q.id);
  if (!q.q || !q.e || !q.r || !Array.isArray(q.o) || q.o.length < 2) fail(q.id, "Feld fehlt");
  if (!q.a || !q.a.length || q.a.some((i) => i < 0 || i >= q.o.length)) fail(q.id, "ungültige Antwortindizes");
  if (new Set(q.o).size !== q.o.length) fail(q.id, "doppelte Antwortoption");
  if (!Array.isArray(q.k) || q.k.length !== 3 || q.k.some((x) => ![0, 1, 2].includes(x))) fail(q.id, "k ungültig");
  if (!["W", "J", "O"].includes(q.cat)) fail(q.id, "cat ungültig");
  if (q.stufe !== undefined && ![1, 2, 3].includes(q.stufe)) fail(q.id, "stufe ungültig");
  const g = (q.rb || "dav") + ":" + q.d;
  byGroup[g] = (byGroup[g] || 0) + 1;
}

const linksFile = path.join(root, "data", "links.js");
if (fs.existsSync(linksFile)) eval(fs.readFileSync(linksFile, "utf8"));
if (!window.REF_LINKS) fail("data/links.js", "fehlt – tools/build.sh ausführen");
else {
  const missing = Q.filter((q) => !window.REF_LINKS[q.id]).map((q) => q.id);
  if (missing.length) fail("data/links.js", "veraltet, ohne Verweis-Links: " + missing.join(" ") + " – tools/build.sh ausführen");
}

console.log("Fragen:", Q.length, byGroup);
console.log(errors ? `${errors} Fehler` : "keine Fehler");
process.exit(errors ? 1 : 0);
