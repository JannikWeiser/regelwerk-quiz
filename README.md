# Regelwerk-Quiz Klettern

Live: https://quiz.comptools.cloud (GitHub Pages, Custom Domain; DNS: CNAME bei Strato auf jannikweiser.github.io)

Lern- und Prüfungsquiz für Schiedsrichterinnen und Schiedsrichter. Oberfläche zweisprachig (DE/EN, Voreinstellung nach Browsersprache); die Fragen bleiben in der Sprache ihres Regelwerks. Vor dem Start wählt man, aus welchen Regelwerken Fragen kommen:

- **Nationales Regelwerk Klettern 2027 (DAV, offizielle Fassung 27.1)** – Fragen auf Deutsch (`data/lead.js`, `boulder.js`, `speed.js`, `teamspeed.js`, `allgemein.js`)
- **World Climbing Rules 2026** (Competition Rules, Event Regulations v3, Errata 1 April 2026) – Fragen auf Englisch (`data/wc_*.js`)
- **World Climbing Europe 2026** (Youth Series und Youth Championship Regulations) – Fragen auf Englisch (`data/wce.js`)

- **Lernen:** sofortige Auflösung mit Erklärung und Regelverweis
- **Prüfung:** Bereiche, Anzahl, Zeitlimit und Bestehensgrenze frei wählbar
- **Schwächen wiederholen:** zuletzt falsch beantwortete Fragen gezielt üben (gespeichert nur im eigenen Browser)

Bereiche: Lead, Boulder, Speed, Team Speed und Allgemeine Regeln.

Die Fragen liegen in `data/*.js`. Jede Frage hat Antwortoptionen (`o`), die Indizes der richtigen Antworten (`a`), eine Erklärung (`e`) und einen Regelverweis (`r`).

Jede Frage hat zusätzlich das Regelwerk (`rb`: `dav`, `wc`, `wce`; Standard `dav`).

Inoffizielles Lernangebot. Verbindlich sind allein die jeweils veröffentlichten Regelwerke.

## Regelwerke, Verweise und Offline-Nutzung

- `regelwerke/` enthält die veröffentlichten PDFs (DAV 27.1, WC Competition Rules, Event Regulations, Errata, WCE Youth Series/Championship). Der Judge Guide wird nicht veröffentlicht.
- `viewer.html?doc=<dav|cr|er|errata|eys|eych>&page=<n>` zeigt ein PDF mit pdf.js (`vendor/pdfjs`, Apache 2.0) und springt zur Seite. Klick auf einen Regelverweis in der Auflösung öffnet den Viewer im Quiz.
- `data/links.js` ordnet jedem Verweis die PDF-Seite zu (erzeugt, nicht von Hand bearbeiten).
- Offline/App: `manifest.webmanifest` + `sw.js` (Service Worker, speichert alle Dateien inkl. PDFs; erzeugt, nicht von Hand bearbeiten).

## Vor jedem Veröffentlichen: `sh tools/build.sh`

```bash
sh tools/build.sh
```

Führt nacheinander aus und bricht bei jedem Fehler ab:

1. `python3 tools/build_links.py` – Regelverweise → PDF-Seiten (`data/links.js`)
2. `node tools/check.js` – prüft alle Fragen (IDs, Antworten, Einstufung, Verweis-Links)
3. `python3 tools/build_sw.py` – Offline-Cache (`sw.js`); ohne diesen Schritt bekommen installierte Apps die Änderungen nicht

Voraussetzungen: `python3`, `node`, `pdftotext`/`pdfinfo` (`brew install poppler`).

Abgesichert dreifach:

- **Pre-Commit-Hook** (`.githooks/pre-commit`) führt `tools/build.sh` vor jedem Commit aus und nimmt die erzeugten Dateien mit. Einmal pro Klon aktivieren: `git config core.hooksPath .githooks`
- **GitHub Action** (`.github/workflows/check.yml`) prüft nach jedem Push, ob Fragen gültig und `data/links.js`/`sw.js` aktuell sind – auch bei Änderungen direkt auf GitHub.
- `python3 tools/build_sw.py --check` meldet, ob `sw.js` veraltet ist.

Fortschritt und „Schwächen wiederholen“ werden pro Gerät im Browser gespeichert (localStorage).

## Schwierigkeit

Jede Frage hat drei Angaben:

- `cat` – Themenkategorie, bestimmt die Grundstufe:
  - `W` Wertung, leichte Verfahren → Grundlagen
  - `J` JP-Fragen, schwere Verfahren → Fortgeschritten
  - `O` Organisation, Medaillen, Disziplinarisches → Experte
- `k: [Fundstelle, Denkschritt, Seltenheit]` mit Werten 0–2:
  - **Fundstelle:** 0 Haupttext · 1 Anmerkung/Tabelle/Formatdetail · 2 mehrere Stellen, Errata oder Judge Guide
  - **Denkschritt:** 0 Regel wiedergeben · 1 auf einen Fall anwenden · 2 Regeln verknüpfen, rechnen oder Ausnahme erkennen
  - **Seltenheit in der Praxis:** 0 bei jedem Wettkampf · 1 gelegentlich · 2 selten
  - Punkte = Fundstelle + Denkschritt + 2 × Seltenheit (0–8). Ab 6 Punkten eine Stufe höher, bei 0–1 Punkten eine Stufe tiefer (`SHIFT_UP`/`SHIFT_DOWN` in `app.js`).
- `stufe` (optional, 1–3) – manuelle Festlegung, hat Vorrang.

Mehrfachauswahl zählt nicht.
