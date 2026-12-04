// Erzeugt data/questions.js (window.QUESTIONS) aus data/questions/*.json.
// Ausgeblendete Fragen (hidden: true) werden nicht ausgeliefert.
// Aufruf: node tools/build_questions.js   (normalerweise über sh tools/build.sh)
const fs = require("fs");
const path = require("path");
const { loadAll } = require("./questions");
const all = loadAll();
const live = all.filter((q) => !q.hidden).map(({ _file, hidden, ...q }) => q);
const body = "// Automatisch erzeugt von tools/build_questions.js – nicht von Hand bearbeiten.\n" +
  "// Quelle: data/questions/*.json\nwindow.QUESTIONS = " + JSON.stringify(live) + ";\n";
fs.writeFileSync(path.join(__dirname, "..", "data", "questions.js"), body);
console.log(`${live.length} Fragen ausgeliefert, ${all.length - live.length} ausgeblendet`);
