// Prüft alle Fragendateien (data/questions/*.json) auf Vollständigkeit und gültige Werte,
// außerdem ob data/links.js zu allen ausgelieferten Fragen Verweise enthält.
// Aufruf: node tools/check.js   (normalerweise über sh tools/build.sh)
const fs = require("fs");
const path = require("path");
const { FILES, loadAll } = require("./questions");
const root = path.join(__dirname, "..");

let Q;
try { Q = loadAll(); } catch (e) { console.log("Fragendatei nicht lesbar:", e.message); process.exit(1); }
const ids = new Set();
const byGroup = {};
let errors = 0;
const fail = (id, msg) => { console.log(`${id}: ${msg}`); errors++; };
const DISC = ["lead", "boulder", "speed", "teamspeed", "allgemein"];

for (const q of Q) {
  if (!/^[A-Z]{1,2}\d{2,3}$/.test(q.id || "")) fail(q.id, "ID-Format ungültig");
  if (ids.has(q.id)) fail(q.id, "doppelte ID");
  ids.add(q.id);
  const spec = FILES[q._file];
  if (q.rb !== spec.rb || !spec.d.includes(q.d) || !DISC.includes(q.d)) fail(q.id, `rb/d passen nicht zu ${q._file}.json`);
  if (!q.q || !q.e || !q.r || !Array.isArray(q.o) || q.o.length < 2) fail(q.id, "Feld fehlt");
  if (Array.isArray(q.o) && q.o.some((x) => typeof x !== "string" || !x.trim())) fail(q.id, "leere Antwortoption");
  if (!Array.isArray(q.a) || !q.a.length || q.a.some((i) => !Number.isInteger(i) || i < 0 || i >= q.o.length) || new Set(q.a).size !== q.a.length) fail(q.id, "ungültige Antwortindizes");
  if (Array.isArray(q.o) && new Set(q.o).size !== q.o.length) fail(q.id, "doppelte Antwortoption");
  if (!Array.isArray(q.k) || q.k.length !== 3 || q.k.some((x) => ![0, 1, 2].includes(x))) fail(q.id, "k ungültig");
  if (!["W", "J", "O"].includes(q.cat)) fail(q.id, "cat ungültig");
  if (q.stufe !== undefined && ![1, 2, 3].includes(q.stufe)) fail(q.id, "stufe ungültig");
  if (q.c !== undefined && typeof q.c !== "boolean") fail(q.id, "c muss true/false sein");
  if (q.hidden !== undefined && typeof q.hidden !== "boolean") fail(q.id, "hidden muss true/false sein");
  if (q.v !== undefined) {
    // Videofrage: Datei im Videospeicher (R2) des Admin-Bereichs, optional Ausschnitt from/to in Sekunden
    if (!q.v || !/^quiz\/[a-f0-9-]{36}\.(mp4|webm|mov)$/.test(q.v.f || "")) fail(q.id, "v.f (Videodatei) ungültig");
    for (const x of ["from", "to"]) if (q.v && q.v[x] !== undefined && !(typeof q.v[x] === "number" && q.v[x] >= 0)) fail(q.id, `v.${x} ungültig`);
    if (q.v && q.v.from !== undefined && q.v.to !== undefined && q.v.to <= q.v.from) fail(q.id, "v.to muss nach v.from liegen");
  }
  const g = q.rb + ":" + q.d;
  byGroup[g] = (byGroup[g] || 0) + 1;
}

const linksFile = path.join(root, "data", "links.js");
global.window = {};
if (fs.existsSync(linksFile)) eval(fs.readFileSync(linksFile, "utf8"));
if (!window.REF_LINKS) fail("data/links.js", "fehlt – sh tools/build.sh ausführen");
else {
  const missing = Q.filter((q) => !q.hidden && !window.REF_LINKS[q.id]).map((q) => q.id);
  if (missing.length) fail("data/links.js", "veraltet, ohne Verweis-Links: " + missing.join(" ") + " – sh tools/build.sh ausführen");
}

const hidden = Q.filter((q) => q.hidden).length;
console.log("Fragen:", Q.length, hidden ? `(davon ${hidden} ausgeblendet)` : "", byGroup);
console.log(errors ? `${errors} Fehler` : "keine Fehler");
process.exit(errors ? 1 : 0);
