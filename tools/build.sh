#!/bin/sh
# Baut alle erzeugten Dateien neu und prüft die Fragen.
# Vor JEDEM Veröffentlichen ausführen (läuft auch automatisch als Pre-Commit-Hook):
#   sh tools/build.sh
# Reihenfolge ist wichtig: Fragen bündeln, Verweis-Links, Prüfung, zuletzt sw.js
# (dessen Version ist ein Hash über alle anderen Dateien).
set -e
cd "$(dirname "$0")/.."

for cmd in python3 node pdftotext pdfinfo; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "FEHLT: $cmd (pdftotext/pdfinfo: brew install poppler)"; exit 1; }
done

echo "1/4 Fragen bündeln (data/questions.js)"
node tools/build_questions.js
echo "2/4 Regelverweise → PDF-Seiten (data/links.js)"
out=$(python3 tools/build_links.py 2>&1) || { echo "$out"; echo "ABBRUCH: Verweis-Links konnten nicht erzeugt werden."; exit 1; }
echo "$out" | sed -n '/NICHT AUFGELÖST/,$p' | grep -v "Fragen verlinkt" || true
echo "$out" | tail -1
echo "3/4 Fragen prüfen"
out=$(node tools/check.js 2>&1) || { echo "$out"; echo "ABBRUCH: Fragen fehlerhaft."; exit 1; }
echo "$out" | tail -1
echo "4/4 Offline-Cache (sw.js)"
python3 tools/build_sw.py
echo "Fertig."
