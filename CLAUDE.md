# Regelwerk-Quiz – Arbeitsregeln

## Vor JEDEM Commit / Veröffentlichen (Pflicht)

```bash
sh tools/build.sh
```

Das Skript führt in fester Reihenfolge aus und bricht bei jedem Fehler ab:

1. `python3 tools/build_links.py` – Regelverweise → PDF-Seiten (`data/links.js`)
2. `node tools/check.js` – Fragen prüfen (inkl. Vollständigkeit von `data/links.js`)
3. `python3 tools/build_sw.py` – Offline-Cache (`sw.js`, Version = Hash über alle Dateien)

- Ohne Schritt 1 fehlen neue Fragen die PDF-Links; ohne Schritt 3 bekommen installierte Apps (PWA) keine Änderungen.
- Der Pre-Commit-Hook `.githooks/pre-commit` führt das automatisch aus. Nach einem frischen Klon einmal aktivieren: `git config core.hooksPath .githooks` – vor dem Commit prüfen, dass `git config core.hooksPath` `.githooks` ausgibt.
- `.github/workflows/check.yml` prüft auf GitHub nach jedem Push, ob alles aktuell ist. Nach dem Push den Lauf ansehen (`gh run list -L 1`).
- `data/links.js` und `sw.js` nie von Hand bearbeiten.

## Inhalt

- Quelle DAV: offizielle Fassung 27.1 (`regelwerke/dav-regelwerk-27.1.pdf`). Entwurfs-PDFs und Judge Guide werden nicht veröffentlicht.
- Feld `stufe` ist eine Entscheidung des Projektinhabers – nicht ohne Rückfrage ändern.
- Fragen bleiben in der Sprache ihres Regelwerks (DAV deutsch, World Climbing englisch).
