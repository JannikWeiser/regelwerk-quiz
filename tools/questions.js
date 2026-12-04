// Gemeinsame Definitionen für die Fragendateien (data/questions/*.json).
// Wird von tools/check.js, tools/build_questions.js und tools/build_links.py genutzt.
// Der Admin-Worker (comptools-admin) enthält dieselben Regeln – bei Änderungen dort mitziehen.
const FILES = {
  lead: { rb: "dav", d: ["lead"] },
  boulder: { rb: "dav", d: ["boulder"] },
  speed: { rb: "dav", d: ["speed"] },
  teamspeed: { rb: "dav", d: ["teamspeed"] },
  allgemein: { rb: "dav", d: ["allgemein"] },
  wc_lead: { rb: "wc", d: ["lead"] },
  wc_boulder: { rb: "wc", d: ["boulder"] },
  wc_speed: { rb: "wc", d: ["speed", "teamspeed"] },
  wc_general: { rb: "wc", d: ["allgemein"] },
  wce: { rb: "wce", d: ["lead", "boulder", "speed", "teamspeed", "allgemein"] },
};
const fs = require("fs");
const path = require("path");
const DIR = path.join(__dirname, "..", "data", "questions");

// Alle Fragen in fester Reihenfolge, mit Dateiname (_file), inkl. ausgeblendeter.
function loadAll() {
  const out = [];
  for (const f of Object.keys(FILES)) {
    const list = JSON.parse(fs.readFileSync(path.join(DIR, f + ".json"), "utf8"));
    for (const q of list) out.push(Object.assign({ _file: f }, q));
  }
  return out;
}

module.exports = { FILES, DIR, loadAll };
