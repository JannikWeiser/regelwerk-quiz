// Prüft alle Fragendateien (data/questions/*.json) auf Vollständigkeit und gültige Werte,
// außerdem ob data/links.js zu allen ausgelieferten Fragen Verweise enthält.
// Aufruf: node tools/check.js   (normalerweise über sh tools/build.sh)
const fs = require("fs");
const path = require("path");
const { FILES, loadAll } = require("./questions");
const PLAN = require("../plan.js");
const root = path.join(__dirname, "..");

let Q;
try { Q = loadAll(); } catch (e) { console.log("Fragendatei nicht lesbar:", e.message); process.exit(1); }
const ids = new Set();
const byGroup = {};
let errors = 0;
const fail = (id, msg) => { console.log(`${id}: ${msg}`); errors++; };
const DISC = ["lead", "boulder", "speed", "teamspeed", "allgemein"];
const chains = {};

for (const q of Q) {
  if (!/^[A-Z]{1,2}\d{2,3}$/.test(q.id || "")) fail(q.id, "ID-Format ungültig");
  if (ids.has(q.id)) fail(q.id, "doppelte ID");
  ids.add(q.id);
  const spec = FILES[q._file];
  if (q.rb !== spec.rb || !spec.d.includes(q.d) || !DISC.includes(q.d)) fail(q.id, `rb/d passen nicht zu ${q._file}.json`);
  if (q.t !== undefined) {
    // Topo-Frage: Bild im Medienspeicher des Admin-Bereichs, Griffe {x, y, l, ask?, left?} in Bildpixeln
    const t = q.t || {};
    if (!q.q || !q.e || !q.r) fail(q.id, "Feld fehlt");
    if (q.o !== undefined || q.a !== undefined || q.v !== undefined) fail(q.id, "Topo-Frage hat keine Antworten (o/a) und kein Video");
    if (!/^quiz\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(t.img || "")) fail(q.id, "t.img (Topo-Bild) ungültig");
    if (!(t.w >= 50 && t.h >= 50)) fail(q.id, "t.w/t.h ungültig");
    const pts = Array.isArray(t.p) ? t.p : [];
    const asked = pts.filter((x) => x.ask).length;
    if (!pts.length || !asked || asked > 10) fail(q.id, "t.p: Griffe fehlen oder 1–10 abgefragte nötig");
    for (const x of pts) {
      if (!(x.x >= 0 && x.y >= 0 && x.x <= t.w && x.y <= t.h)) { fail(q.id, "t.p: Position außerhalb des Bildes"); break; }
      if (!String(x.l || "").split("|").every((l) => /^(\d{1,3}(\/\d{1,3}){0,3}|-)$/.test(l))) { fail(q.id, `t.p: Beschriftung „${x.l}“ ungültig`); break; }
    }
  } else {
  if (!q.q || !q.e || !q.r || !Array.isArray(q.o) || q.o.length < 2) fail(q.id, "Feld fehlt");
  if (Array.isArray(q.o) && q.o.some((x) => typeof x !== "string" || !x.trim())) fail(q.id, "leere Antwortoption");
  if (!Array.isArray(q.a) || !q.a.length || q.a.some((i) => !Number.isInteger(i) || i < 0 || i >= q.o.length) || new Set(q.a).size !== q.a.length) fail(q.id, "ungültige Antwortindizes");
  if (Array.isArray(q.o) && new Set(q.o).size !== q.o.length) fail(q.id, "doppelte Antwortoption");
  }
  if (!Array.isArray(q.k) || q.k.length !== 3 || q.k.some((x) => ![0, 1, 2].includes(x))) fail(q.id, "k ungültig");
  if (!["W", "J", "O"].includes(q.cat)) fail(q.id, "cat ungültig");
  if (q.stufe !== undefined && ![1, 2, 3].includes(q.stufe)) fail(q.id, "stufe ungültig");
  if (q.c !== undefined && typeof q.c !== "boolean") fail(q.id, "c muss true/false sein");
  if (q.hidden !== undefined && typeof q.hidden !== "boolean") fail(q.id, "hidden muss true/false sein");
  // Schiedsrichter-Einweisung: ew = Disziplinen der Einweisung (lead/boulder), ewo = nur in der Einweisung
  if (q.ew !== undefined && (!Array.isArray(q.ew) || !q.ew.length || q.ew.some((d) => !["lead", "boulder"].includes(d)) || new Set(q.ew).size !== q.ew.length))
    fail(q.id, "ew muss eine Liste aus „lead“/„boulder“ sein");
  if (q.ew !== undefined && q.rb !== "dav") fail(q.id, "Einweisung (ew) nur für DAV-Fragen");
  if (q.ewo !== undefined && (q.ewo !== true || q.ew === undefined || q.fk !== undefined || q.all !== undefined))
    fail(q.id, "ewo (nur Einweisung) muss true sein, braucht ew und darf keine Fallkette bzw. regelwerksübergreifend sein");
  if (q.v !== undefined) {
    // Videofrage: Datei im Videospeicher (R2) des Admin-Bereichs, optional Ausschnitt from/to in Sekunden
    if (!q.v || !/^quiz\/[a-f0-9-]{36}\.(mp4|webm|mov)$/.test(q.v.f || "")) fail(q.id, "v.f (Videodatei) ungültig");
    for (const x of ["from", "to"]) if (q.v && q.v[x] !== undefined && !(typeof q.v[x] === "number" && q.v[x] >= 0)) fail(q.id, `v.${x} ungültig`);
    if (q.v && q.v.from !== undefined && q.v.to !== undefined && q.v.to <= q.v.from) fail(q.id, "v.to muss nach v.from liegen");
  }
  if (q.all !== undefined || q.tr !== undefined) {
    // Regelwerksübergreifend (z. B. Top/Zone/Plus): erscheint in allen Regelwerken; tr = Übersetzung {q, o, e, r}
    // in die andere Sprache mit Verweis auf das andere Regelwerk (DAV ↔ World Climbing)
    const tr = q.tr || {};
    if (q.all !== true) fail(q.id, "all muss true sein");
    if (q.t !== undefined) fail(q.id, "Topo-Fragen können nicht regelwerksübergreifend sein");
    if (!tr.q || !tr.e || !tr.r || !Array.isArray(tr.o) || !Array.isArray(q.o) || tr.o.length !== q.o.length || tr.o.some((x) => typeof x !== "string" || !x.trim()))
      fail(q.id, "tr (Übersetzung q/o/e/r, gleiche Antwortzahl) ungültig");
  }
  if (q.pl !== undefined) {
    // Lageplan-Frage: Bereich im Plan (plan.js), Antworten = Rollen in fester Reihenfolge, richtig = zuständige Rolle des Bereichs
    // Rollen-Frage pl.r: Antworten = alle Bereiche (PLAN.PICK_NAMES), richtig = Bereiche der Rolle
    const z = q.pl && PLAN.byId(q.pl.z);
    const roles = PLAN.ROLE_KEYS.map((k) => PLAN.ROLES[k]);
    if (q.pl && q.pl.r !== undefined) {
      if (q.pl.z !== undefined || !PLAN.ROLES[q.pl.r]) fail(q.id, "pl.r (Rolle) unbekannt oder zusammen mit pl.z");
      else if (JSON.stringify(q.o) !== JSON.stringify(PLAN.PICK_NAMES) || JSON.stringify(q.a) !== JSON.stringify(PLAN.roleAnswers(q.pl.r)))
        fail(q.id, "Lageplan-Rollenfrage: o/a passen nicht zu plan.js (Bereiche neu eintragen: o = PLAN.PICK_NAMES, a = PLAN.roleAnswers)");
    } else if (!z) fail(q.id, "pl.z (Bereich im Lageplan) unbekannt");
    else if (JSON.stringify(q.o) !== JSON.stringify(roles) || JSON.stringify(q.a) !== JSON.stringify(PLAN.zoneAnswers(z.id)))
      fail(q.id, `Lageplan: Antworten müssen die Rollen aus plan.js sein, richtig „${PLAN.rolesOf(z).map((k) => PLAN.ROLES[k]).join("“ + „")}“`);
    if (q.t !== undefined || q.v !== undefined) fail(q.id, "Lageplan-Frage ohne Topo/Video");
    // Englische Fassung (World Climbing): regelwerksübergreifend, tr.o = englische Rollen bzw. Bereiche aus plan.js
    const trO = q.pl && q.pl.r !== undefined ? PLAN.PICK_NAMES_EN : PLAN.ROLE_KEYS.map((k) => PLAN.ROLES_EN[k]);
    if (q.all !== true || !q.tr || JSON.stringify(q.tr.o) !== JSON.stringify(trO))
      fail(q.id, "Lageplan-Frage braucht all: true und tr mit englischen Antworten aus plan.js (ROLES_EN bzw. PICK_NAMES_EN)");
  }
  if (q.fk !== undefined || q.fs !== undefined) {
    // Fallkette: Ketten-ID wie „LK1“, Schritt 1…n
    if (!/^[A-Z]{1,2}K\d{1,2}$/.test(q.fk || "") || !Number.isInteger(q.fs) || q.fs < 1) fail(q.id, "fk/fs (Fallkette) ungültig");
    else (chains[q.fk] = chains[q.fk] || []).push(q);
  }
  const g = q.rb + ":" + q.d;
  byGroup[g] = (byGroup[g] || 0) + 1;
}

// Fallketten: mind. 2 Schritte, lückenlos 1…n, alle im selben Regelwerk und Bereich
for (const [fk, list] of Object.entries(chains)) {
  const steps = list.map((q) => q.fs).sort((a, b) => a - b);
  if (list.length < 2) fail(fk, "Fallkette braucht mindestens 2 Schritte");
  if (steps.some((n, i) => n !== i + 1)) fail(fk, "Schritte der Fallkette nicht lückenlos 1…n: " + steps.join(","));
  if (new Set(list.map((q) => q.rb + ":" + q.d)).size > 1) fail(fk, "Schritte der Fallkette in verschiedenen Regelwerken/Bereichen");
  if (new Set(list.map((q) => JSON.stringify(q.ew || []))).size > 1) fail(fk, "Schritte der Fallkette mit unterschiedlicher Einweisung (ew)");
  if (list.some((q) => q.hidden) && list.some((q) => !q.hidden)) console.log(`Hinweis: Fallkette ${fk} teilweise ausgeblendet`);
}

const linksFile = path.join(root, "data", "links.js");
global.window = {};
if (fs.existsSync(linksFile)) eval(fs.readFileSync(linksFile, "utf8"));
if (!window.REF_LINKS) fail("data/links.js", "fehlt – sh tools/build.sh ausführen");
else {
  const missing = Q.filter((q) => !q.hidden && (!window.REF_LINKS[q.id] || (q.tr && !window.REF_LINKS[q.id + "@tr"]))).map((q) => q.id);
  if (missing.length) fail("data/links.js", "veraltet, ohne Verweis-Links: " + missing.join(" ") + " – sh tools/build.sh ausführen");
}

const hidden = Q.filter((q) => q.hidden).length;
console.log("Fragen:", Q.length, hidden ? `(davon ${hidden} ausgeblendet)` : "", byGroup);
console.log(errors ? `${errors} Fehler` : "keine Fehler");
process.exit(errors ? 1 : 0);
