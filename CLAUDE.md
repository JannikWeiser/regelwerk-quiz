# Regelwerk-Quiz – Arbeitsregeln

## Vor JEDEM Commit / Veröffentlichen (Pflicht)

```bash
sh tools/build.sh
```

Das Skript führt in fester Reihenfolge aus und bricht bei jedem Fehler ab:

1. `node tools/build_questions.js` – Fragen bündeln (`data/questions.js`, ohne ausgeblendete)
2. `python3 tools/build_links.py` – Regelverweise → PDF-Seiten (`data/links.js`) und Absatz-Index für die Qualitätsübersicht im Admin (`data/sections.json`)
3. `node tools/check.js` – Fragen prüfen (inkl. Vollständigkeit von `data/links.js`)
4. `python3 tools/build_sw.py` – Offline-Cache (`sw.js`, Version = Hash über alle Dateien)

- Ohne Schritt 1 fehlen neue Fragen die PDF-Links; ohne Schritt 3 bekommen installierte Apps (PWA) keine Änderungen.
- Der Pre-Commit-Hook `.githooks/pre-commit` führt das automatisch aus. Nach einem frischen Klon einmal aktivieren: `git config core.hooksPath .githooks` – vor dem Commit prüfen, dass `git config core.hooksPath` `.githooks` ausgibt.
- Veröffentlicht wird ausschließlich über `.github/workflows/deploy.yml` (GitHub Pages, Quelle „GitHub Actions“): Die Action führt `sh tools/build.sh` aus und lädt nur die auszuliefernden Dateien hoch. Schlägt die Prüfung fehl, bleibt die alte Version online. Nach dem Push den Lauf ansehen: `gh run list -L 1 --workflow deploy.yml`.
- Erzeugte Dateien (`data/questions.js`, `data/links.js`, `data/sections.json`, `sw.js`) sind nicht im Git (siehe `.gitignore`) und werden nie von Hand bearbeitet.
- Neue Datei, die ausgeliefert werden soll? In `deploy.yml` (Schritt „Nur auszuliefernde Dateien sammeln“) **und** in `tools/build_sw.py` (`PATTERNS`) eintragen. Die Action bricht ab, wenn eine Datei aus `sw.js` nicht ausgeliefert wird (sonst bliebe der Offline-Cache auf der alten Version hängen).
- Lokal testen: `sh tools/build.sh && node tools/serve.mjs` → http://localhost:8765

## Design

- Look wie der TI-Rechner (Vorgabe Projektinhaber, 2026-12-30): kühles Grau, flache Karten mit 1-px-Rahmen ohne Schatten, Bedienelemente in Dunkelgrau (`--accent`), Orange (`--brand`) nur als Markenfarbe (Schriftzug, Fortschrittsbalken, Ergebniskarte). Nicht auf das grüne Design-System zurückstellen. Farben nur über die Tokens am Anfang von `styles.css`, immer hell und dunkel.

## Inhalt

- Quelle der Fragen: `data/questions/*.json` (eine Frage pro Zeile). Diese Dateien bearbeitet auch der Admin-Bereich (Repo `comptools-admin`, Ordner `~/Desktop/Claude/Comptools_Admin`) per GitHub-API – vor eigenen Änderungen immer `git pull`.
- Gemeinsame Regeln (Dateien, Felder) in `tools/questions.js` und `tools/check.js`; der Admin-Worker (`src/worker.js`) enthält dieselben Regeln – bei Änderungen dort mitziehen.
- Quelle DAV: offizielle Fassung 27.1 (`regelwerke/dav-regelwerk-27.1.pdf`). Entwurfs-PDFs und Judge Guide werden nicht veröffentlicht.
- Feld `stufe` ist eine Entscheidung des Projektinhabers – nicht ohne Rückfrage ändern.
- Feld `hidden: true` = ausgeblendet (nicht ausgeliefert, bleibt gespeichert).
- Feld `v` = Videofrage (Video in Google Drive, ausgeliefert über den Admin-Worker, nur online; Details README „Videofragen“). Videofragen sind Ja/Nein-Entscheidungen (z. B. Top/kein Top, Zone/keine Zone, Plus/kein Plus, Versuch ja/nein, Out of Bounds ja/nein); ihre Antworten werden nicht gemischt. Videos laufen immer ohne Ton (`muted`, wird erzwungen). Alle Videofragen sind regelwerksübergreifend (die Wertung ist überall gleich): `"all": true` plus Übersetzung `"tr": {q, o, e, r}` in die andere Sprache mit Verweis ins andere Regelwerk (DAV ↔ World Climbing); sie erscheinen in jedem gewählten Regelwerk, bei fremdem Regelwerk in der Übersetzung (`qView` in `app.js`, Links unter `<id>@tr` in `data/links.js`). Videos nie ins Repo oder in den Offline-Cache.
- Topo-Fragen sind seit 2026-12-30 auf Wunsch des Projektinhabers aus dem Quiz genommen (L75–L82 `hidden: true`, Technik bleibt; nicht ohne Rückfrage wieder einblenden).
- Feld `t` = Topo-Frage (Routenfoto im Medienspeicher des Admin-Workers, nur online; `t = {img, w, h, p: [{x, y, l, ask?, left?}]}`, Koordinaten in Bildpixeln; Beschriftung `12`, Doppelgriff `13/14`, `-` = kein Wertungsgriff, Alternativen mit `|`). Topo-Fragen haben kein `o`/`a`; Direktlink `#topo` startet alle Topo-Fragen im Lernmodus; abgefragte Griffe (`ask`) beschriften die Nutzer selbst. Normalisierung der Eingabe (`topoNorm`) identisch in `app.js` und Admin-Worker halten. Folgefehler (`topoGrade` in `app.js`): Griffe, die zur eigenen vorherigen Eingabe passen, werden orange markiert und nicht als Fehler gezählt; die Frage gilt trotzdem nur als richtig, wenn alle Griffe stimmen (daher bleibt `scoreQ` im Worker unverändert).
- Feld `pl` = Lageplan-Frage („Wer ist für den markierten Bereich zuständig?“): `"pl": {"z": "<Bereich>"}`. Plan, Bereiche, Rollen und Zuständigkeiten stehen in `plan.js` (gemeinsam für `app.js` und `tools/check.js`); Antworten `o` = die fünf Rollen in fester Reihenfolge (nicht gemischt), richtig = alle zuständigen Rollen des Bereichs, `a` = `PLAN.zoneAnswers(z)` (immer Mehrfachauswahl; prüft `check.js`). Ein Bereich hat eine Hauptrolle `role` und ggf. weitere `also` – Mattenbereich und Routen 1–4: DAV-Schiedsrichter und Routen-/Boulderschiedsrichter (Vorgabe Projektinhaber). Zuständigkeiten nach DAV 27.1 (TO, AR, WB) und Vorgabe des Projektinhabers (Mixed Zone, Kiss & Cry und Routenbau beim Event Delegate, VIP beim LOC). Rollen-Fragen „Klicke alle Bereiche an, für die … zuständig ist“: `"pl": {"r": "<Rolle>"}`, `o` = `PLAN.PICK_NAMES`, `a` = `PLAN.roleAnswers(r)` (angeklickt im Plan, Mehrfachauswahl; nach Planänderungen neu eintragen). Schiedsrichtertisch gehört zum DAV-Schiedsrichter (Vorgabe Projektinhaber). Neue Bereiche nur in `plan.js` anlegen. Fragenart „Lageplan-Fragen“ (`kindOf` = `plan`, auch offline). Alle Lageplan-Fragen sind regelwerksübergreifend (`all` + `tr`): englische Fassung für World Climbing mit `PLAN.ROLES_EN` (DAV-Schiedsrichter = International Judge) bzw. `PLAN.PICK_NAMES_EN` als `tr.o`, Verweise auf CR/ER (prüft `check.js`); der Plan wird in der Sprache des Regelwerks der angezeigten Frage beschriftet (`EN` in `plan.js`). Die Erkunden-Übersicht („wer ist zuständig“) gibt es bewusst nur im Admin (lädt `plan.js` über den Admin-Worker), nicht im Quiz.
- Prüfungen mit Zugangscode (`#pruefung`, Link in der Fußzeile; Kachel auf der Startseite nur zum Fortsetzen einer begonnenen Prüfung): Fragen, Codes und Auswertung liegen nur im Admin-Worker (D1), nicht in diesem Repo. Das Quiz lädt die Fragen ohne Lösungen über `/api/public/exam/start` und gibt über `/api/public/exam/submit` ab.
- Fragen bleiben in der Sprache ihres Regelwerks (DAV deutsch, World Climbing englisch).
- Felder `fk`/`fs` = Fallkette (Schritte werden zusammen gestellt; Regeln in `tools/check.js`, README „Fallketten“).
- Fehlermeldungen und anonyme Antwortzählung gehen an den Admin-Worker (`/api/public/…`); keine personenbezogenen Daten senden. Bei Änderungen daran die Datenschutzerklärung (Abschnitt 6) mitziehen.

- Schiedsrichter-Einweisung (nur über die Fußzeile bzw. Link `#einweisung`, `#einweisung-lead`, `#einweisung-boulder`): Übungsrunde für Routen-/Boulderschiedsrichter, immer DAV-Fassung (deutsch), sofortige Auflösung wie Lernen (Modus `ew`). Feld `ew` = Liste der Disziplinen (`lead`/`boulder`), in deren Einweisung die Frage vorkommt; `ewo: true` = nur in der Einweisung (nicht im normalen Quiz, nicht in Fortschritt/Zählern; eigene IDs `EL..`/`EB..`). Nur DAV-Fragen; `ewo` ohne Fallkette und ohne `all` (prüft `check.js`). Admin: Häkchen im Editor und im Videofragen-Dialog (leichtere Videos „nur Einweisung“).
