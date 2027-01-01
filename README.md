# Regelwerk-Quiz Klettern

Live: https://quiz.comptools.cloud (GitHub Pages, Custom Domain; DNS: CNAME bei Strato auf jannikweiser.github.io)

Lern- und Prüfungsquiz für Schiedsrichterinnen und Schiedsrichter. Oberfläche zweisprachig (DE/EN, Voreinstellung nach Browsersprache); die Fragen bleiben in der Sprache ihres Regelwerks. Vor dem Start wählt man, aus welchen Regelwerken Fragen kommen:

- **Nationales Regelwerk Klettern 2027 (DAV, offizielle Fassung 27.1)** – Fragen auf Deutsch (`data/questions/lead.json`, `boulder`, `speed`, `teamspeed`, `allgemein`)
- **World Climbing Rules 2026** (Competition Rules, Event Regulations v3, Errata 1 April 2026) – Fragen auf Englisch (`data/questions/wc_*.json`)
- **World Climbing Europe 2026** (Youth Series und Youth Championship Regulations) – Fragen auf Englisch (`data/questions/wce.json`)

- **Lernen:** sofortige Auflösung mit Erklärung und Regelverweis
- **Prüfung:** Bereiche, Anzahl, Zeitlimit und Bestehensgrenze frei wählbar
- **Schwächen wiederholen:** zuletzt falsch beantwortete Fragen gezielt üben (gespeichert nur im eigenen Browser)

Bereiche: Lead, Boulder, Speed, Team Speed und Allgemeine Regeln.

Die Fragen liegen in `data/questions/*.json` (eine Frage pro Zeile). Jede Frage hat Antwortoptionen (`o`), die Indizes der richtigen Antworten (`a`), eine Erklärung (`e`) und einen Regelverweis (`r`).

Jede Frage hat zusätzlich das Regelwerk (`rb`: `dav`, `wc`, `wce`), den Bereich (`d`), optional `c: true` (Fallbeispiel), `hidden: true` (ausgeblendet) und `v` (Video, siehe unten).

Inoffizielles Lernangebot. Verbindlich sind allein die jeweils veröffentlichten Regelwerke.

## Regelwerke, Verweise und Offline-Nutzung

- `regelwerke/` enthält die veröffentlichten PDFs (DAV 27.1, WC Competition Rules, Event Regulations, Errata, WCE Youth Series/Championship). Der Judge Guide wird nicht veröffentlicht.
- `viewer.html?doc=<dav|cr|er|errata|eys|eych>&page=<n>` zeigt ein PDF mit pdf.js (`vendor/pdfjs`, Apache 2.0) und springt zur Seite. Klick auf einen Regelverweis in der Auflösung öffnet den Viewer im Quiz.
- `data/links.js` ordnet jedem Verweis die PDF-Seite zu (erzeugt, nicht von Hand bearbeiten).
- Offline/App: `manifest.webmanifest` + `sw.js` (Service Worker, speichert alle Dateien inkl. PDFs; erzeugt, nicht von Hand bearbeiten). Zwei Caches: Quiz und Fragen (bei jeder Veröffentlichung neu, rund 1 MB) und PDFs/pdf.js (rund 5 MB, nur bei Änderungen dort neu).

## Bauen und Veröffentlichen

```bash
sh tools/build.sh
```

Führt nacheinander aus und bricht bei jedem Fehler ab:

1. `node tools/build_questions.js` – bündelt `data/questions/*.json` zu `data/questions.js` (ohne ausgeblendete Fragen)
2. `python3 tools/build_links.py` – Regelverweise → PDF-Seiten (`data/links.js`) und Absatz-Index für die Qualitätsübersicht im Admin (`data/sections.json`); nicht auflösbare Verweise werden gemeldet und erscheinen ohne Link
3. `node tools/check.js` – prüft alle Fragen (IDs, Antworten, Einstufung, Verweis-Links)
4. `python3 tools/build_sw.py` – Offline-Cache (`sw.js`); ohne diesen Schritt bekommen installierte Apps die Änderungen nicht

Voraussetzungen: `python3`, `node`, `pdftotext`/`pdfinfo` (`brew install poppler`). Lokal testen: `node tools/serve.mjs` → http://localhost:8765

Damit das nie vergessen wird:

- **Veröffentlichen macht GitHub selbst:** `.github/workflows/deploy.yml` führt bei jedem Push auf `main` `sh tools/build.sh` aus und veröffentlicht erst danach (GitHub Pages, Quelle „GitHub Actions“). Schlägt die Prüfung fehl, bleibt die bisherige Version online. Die erzeugten Dateien stehen deshalb nicht im Git.
- **Pre-Commit-Hook** (`.githooks/pre-commit`) führt `tools/build.sh` vor jedem lokalen Commit aus und bricht bei Fehlern ab. Einmal pro Klon aktivieren: `git config core.hooksPath .githooks`

## Videofragen

- Eine Frage mit `"v": {"f": "quiz/<uuid>.mp4", "from": 2, "to": 8}` ist eine Videofrage (`from`/`to` optional, Sekunden). Sonst gleiche Felder wie Textfragen; Regelwerk und Bereich wie gewohnt.
- Videos liegen in Google Drive (Ordner „comptools – Quiz-Videos“, verbunden im Admin unter „Einstellungen“) und werden über den Admin-Worker von `https://media.comptools.cloud/media/…` (mit Zwischenspeicher bei Cloudflare) ausgeliefert (Besucher haben keinen Kontakt zu Google) – **nur online**, nicht im Offline-Cache. Lokal (`localhost`) kommen sie vom lokalen Admin-Worker (`http://localhost:8787`).
- Im Quiz: Auswahl „Fragenart“ mit Schaltern **Textfragen** / **Videofragen** (beide = gemischt), zusätzlich Bereiche und Schwierigkeit wie gewohnt. Erscheint erst, wenn es Videofragen im gewählten Regelwerk gibt. Offline ist „Videofragen“ gesperrt; scheitert ein Video, erscheint ein Hinweis.
- Anlegen im Admin: „Videofragen anlegen“ → Video wählen, Ausschnitt setzen, Wertung als Ja/Nein-Flags wählen (z. B. Top/kein Top, Zone/keine Zone, Plus/kein Plus, Versuch ja/nein, Out of Bounds ja/nein, Fehlstart, Sturz). Alle Videofragen sind regelwerksübergreifend (`all` + Übersetzung `tr`, die Wertung ist überall gleich) und erscheinen in jedem gewählten Regelwerk – bei World Climbing auf Englisch, bei DAV auf Deutsch. Videos nur als MP4 (H.264); andere Formate (MOV, WebM, HEVC) wandelt der Admin beim Hochladen im Browser um. Je Flag entsteht eine Frage mit richtiger Antwort, Erklärung und Regelverweis – alle in einem Commit.
- Das Video bleibt beim Antworten erhalten (läuft weiter), „Szene erneut abspielen“ springt zum Start des Ausschnitts.

## Lageplan-Fragen

- Eigener, schematischer Lageplan einer Wettkampfstätte (`plan.js`): Isolation, Call Zone, Wand mit 4 Routen, Schiedsrichtertisch, Coaches, Media, Publikum usw. sowie die Zuständigkeitslinien von Routen-/Boulderschiedsrichtern, DAV-Schiedsrichter, Jurypräsident, Event Delegate und Local Organiser.
- Im Quiz eigene Fragenart „Lageplan-Fragen“ (Einstellungen von Lernen/Prüfung, neben Text-, Video- und Topo-Fragen; funktioniert auch offline). Die Übersicht „wer ist zuständig“ (Bereich anklicken, Rollen hervorheben) gibt es nur im Admin (Knopf „Lageplan“), nicht im Quiz.
- Ein Bereich kann mehrere zuständige Rollen haben (Mattenbereich und Routen 1–4: DAV-Schiedsrichter und Routen-/Boulderschiedsrichter); deshalb sind alle Lageplan-Fragen Mehrfachauswahl.
- Lageplan-Fragen gibt es auch auf Englisch für World Climbing (Rollen: Route/Boulder Judge, International Judge, Jury President, Event Delegate, LOC; Plan englisch beschriftet).
- Frage: ein Bereich ist markiert, man wählt die zuständige Rolle. Nach dem Prüfen erscheint die Linie der zuständigen Rolle im Plan. Fragen G72–G94 (DAV, Allgemein, je Bereich eine).
- Umgekehrt (Rollen-Frage, `"pl": {"r": "jp"}`): „Klicke alle Bereiche an, für die … zuständig ist“ – Bereiche im Plan anklicken (Mehrfachauswahl), nach dem Prüfen grün = richtig, rot = nicht zuständig, gestrichelt = fehlt. Antworten `o` = alle Bereiche (`PLAN.PICK_NAMES`), `a` = Bereiche der Rolle (`PLAN.roleAnswers`); `tools/check.js` prüft das. Ändert sich der Plan, `o`/`a` dieser Fragen neu eintragen. Fragen G95–G98 (Jurypräsident, DAV-Schiedsrichter, Routen-/Boulderschiedsrichter, Event Delegate; LOC bewusst nicht).

## Fallketten

- Mehrere Fragen zu einem fortlaufenden Fall: Felder `"fk": "LK1"` (Ketten-ID: Präfix + `K` + Nummer) und `"fs": 1` (Schritt). Sie werden immer zusammen und in Reihenfolge gestellt (auch in Prüfung und Wiederholung), mit Hinweis „Fallkette · Schritt 2/4“. `tools/check.js` prüft: mind. 2 Schritte, lückenlos 1…n, gleiches Regelwerk und gleicher Bereich.
- Folgeschritte so formulieren, dass sie die Lösung des vorigen Schritts nicht verraten.

## Fehler melden und anonyme Statistik

- Unter jeder Auflösung (Lernmodus) und in der Auswertung: „Fehler melden“ – geht anonym an den Admin-Bereich (Ansicht „Meldungen“).
- Die erste Antwort je Frage und Gerät wird (abschaltbar auf der Startseite) anonym gezählt – nur Frage-ID und richtig/falsch, gesammelt im lokalen Speicher und gebündelt gesendet. Grundlage für die Stufe aus den Antworten und die Ansicht „Statistik“ im Admin.

## Admin-Bereich

Fragen bearbeiten, anlegen, ausblenden und löschen: https://comptools-admin.klettern.workers.dev (Link „Admin“ in der Fußzeile neben Impressum, Datenschutz und „Prüfung mit Zugangscode“). Eigenes Repo `comptools-admin`. Änderungen landen als Commit in `data/questions/*.json`, die Action veröffentlicht sie nach 1–2 Minuten.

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
- **Stufe aus den Antworten:** Sobald je Gruppe (Regelwerk + Bereich) mind. 10 Fragen je mind. 20 anonyme Antworten von mind. 3 Tagen haben (höchstens 50 zählen je Frage und Tag), ersetzt die Fehlerquote die Punkte-Stufe: schwerste 10 % Experte, leichteste 50 % Grundlagen, Rest Fortgeschritten. Das Quiz holt die Stufen stündlich vom Admin-Worker (`/api/public/levels`) und merkt sich den letzten Stand für offline. `stufe` hat weiterhin Vorrang.

Mehrfachauswahl zählt nicht.

## Schiedsrichter-Einweisung

- Eigene Übungsrunde für Routen- und Boulderschiedsrichter, nur über die Fußzeile („Schiedsrichter-Einweisung“) bzw. per Link erreichbar: `#einweisung-lead` (Routenschiedsrichter) und `#einweisung-boulder` (Boulderschiedsrichter) – zum Weitergeben, mit „Link kopieren“.
- Inhalt: Wertungsfragen (Plus/Top im Lead, Zone/Top im Bouldern, Start, Z-Clip, schwarzes Tape) und Aufgaben (Technical Incident melden usw.), auch Videofragen; nach jeder Antwort Lösung mit Erklärung.
- Fragen mit `ew` (Disziplinen) gehören dazu; `ewo: true` nur in der Einweisung (z. B. leichtere Videos). Im Admin per Häkchen.

