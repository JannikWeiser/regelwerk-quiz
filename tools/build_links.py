#!/usr/bin/env python3
"""Ordnet jedem Regelverweis (Feld r) die Seite im passenden PDF zu.

Erzeugt außerdem data/sections.json (Absatz-Index für die Qualitätsübersicht im Admin:
welche Absätze der Regelwerke von keiner Frage zitiert werden).

Erzeugt data/links.js mit window.REF_LINKS = { "<Frage-ID>": [[text, doc, seite], [text], ...] }.
Segmente mit doc/seite werden in der App als Link in den PDF-Viewer dargestellt,
Segmente ohne Seite als normaler Text.

Aufruf (im Repo-Ordner, benötigt pdftotext und node):  python3 tools/build_links.py
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PDF = {
    "dav": "regelwerke/dav-regelwerk-27.1.pdf",
    "cr": "regelwerke/wc-competition-rules-2026.pdf",
    "er": "regelwerke/wc-event-regulations-2026.pdf",
    "errata": "regelwerke/wc-errata-2026-04-01.pdf",
    "eys": "regelwerke/wce-youth-series-2026.pdf",
    "eych": "regelwerke/wce-youth-championship-2026.pdf",
}


def pages(doc):
    path = ROOT / PDF[doc]
    n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", path], capture_output=True, text=True).stdout).group(1))
    out = []
    for i in range(1, n + 1):
        t = subprocess.run(["pdftotext", "-layout", "-f", str(i), "-l", str(i), path, "-"], capture_output=True, text=True).stdout
        out.append(t)
    return out


P = {d: pages(d) for d in PDF}


def first_page(doc, pred, start=1, end=None):
    pg = P[doc]
    end = end or len(pg)
    for i in range(start, end + 1):
        if pred(pg[i - 1]):
            return i
    return None


def has_line(pattern):
    rx = re.compile(pattern, re.M)
    return lambda t: bool(rx.search(t))


# ---------- Abschnitte im DAV-Regelwerk (physische Seiten) ----------
TOC_END = 8
dav_start = {
    "AR": first_page("dav", has_line(r"^\s*ÜBER DIESE REGELN\s*$"), TOC_END + 1),
    "WB": first_page("dav", lambda t: re.search(r"^\s*WETTKAMPFBESTIMMUNGEN\s*$", t, re.M) and "VERSION" in t, TOC_END + 1),
    "A": first_page("dav", has_line(r"^ANHANG A – LEAD"), TOC_END + 1),
    "B": first_page("dav", has_line(r"^ANHANG B – INDIVIDUAL SPEED"), TOC_END + 1),
    "C": first_page("dav", has_line(r"^ANHANG C - BOULDER"), TOC_END + 1),
    "D": first_page("dav", has_line(r"^ANHANG D – TEAM SPEED"), TOC_END + 1),
    "STRUKTUR": first_page("dav", lambda t: re.search(r"^\s*DAV-WETTKAMPFSTRUKTUR\s*$", t, re.M) and "VERSION" in t, TOC_END + 1),
    "TO": first_page("dav", lambda t: re.search(r"^\s*TECHNICAL OFFICIALS\s*$", t, re.M) and "VERSION" in t, TOC_END + 1),
    "TEIL": first_page("dav", lambda t: re.search(r"^\s*TEILNAHMEBESTIMMUNGEN\s*$", t, re.M) and "VERSION" in t, TOC_END + 1),
}
order = ["AR", "WB", "A", "B", "C", "D", "STRUKTUR", "TO", "TEIL"]
dav_range = {}
for i, k in enumerate(order):
    s = dav_start[k]
    e = (dav_start[order[i + 1]] - 1) if i + 1 < len(order) else len(P["dav"])
    dav_range[k] = (s, e)
dav_glossar = first_page("dav", has_line(r"^\s*GLOSSAR\s*$"), dav_range["AR"][0], dav_range["AR"][1])

# ---------- Abschnitte in den World-Climbing-Dokumenten ----------
er_start = {
    "MAIN": first_page("er", has_line(r"^\s*1\s+GENERAL\s*$"), 3),
    "A": first_page("er", has_line(r"ANNEX A – INDIVIDUAL LEAD EVENTS"), 3),
    "B": first_page("er", has_line(r"ANNEX B – INDIVIDUAL SPEED EVENTS"), 3),
    "C": first_page("er", has_line(r"ANNEX C – INDIVIDUAL BOULDER EVENTS"), 3),
    "D": first_page("er", has_line(r"ANNEX D – TEAM SPEED EVENTS"), 3),
}
er_order = ["MAIN", "A", "B", "C", "D"]
er_range = {}
for i, k in enumerate(er_order):
    s = er_start[k]
    e = (er_start[er_order[i + 1]] - 1) if i + 1 < len(er_order) else len(P["er"])
    er_range[k] = (s, e)
cr_body = first_page("cr", has_line(r"^\s*1\s+THE COMPETITION AREA AND FIELD OF PLAY\s*$"), 3)
cr_gloss = first_page("cr", has_line(r"^\s*GLOSSARY\s*$"), cr_body)
cr_notes = first_page("cr", has_line(r"^\s*NOTES AND GUIDANCE\s*$"), cr_body)


def para(doc, num, rng):
    """Seite, auf der ein Absatz mit dieser Nummer beginnt."""
    rx = re.compile(r"^\s*" + re.escape(num) + r"\.?(?![\d.]\d)\s+\S", re.M)
    return first_page(doc, lambda t: bool(rx.search(t)), rng[0], rng[1])


def note(doc, n, start):
    """Seite einer nummerierten Anmerkung (World Climbing): Nummer allein auf einer Zeile, nicht Fußzeile."""
    for i in range(start, len(P[doc]) + 1):
        lines = [l for l in P[doc][i - 1].split("\n") if l.strip()]
        for j, l in enumerate(lines[:-1]):
            nxt = lines[j + 1]
            # Fußzeile: Seitenzahl, gefolgt von "<Zahl> Competition rules" bzw. "Event regulations"
            if re.match(r"^\s*\d+\s+(Competition rules|Event regulations)", nxt) or re.match(r"^\s*(Competition rules|Event regulations)", nxt):
                continue
            if l.strip() == str(n):
                return i
    return None


DAV_TERMS = {
    "Technical Incident": "Technischer Zwischenfall bedeutet",
    "Letzte sichere Position": "Letzte sichere Position ist",
    "Advancing-Movement": "Advancing-Movement ist",
    "Establishing-Movement": "Establishing-Movement ist",
    "Invalid Result Mark": "Invalid Result Mark",
    "Kontrolle": "Kontrolle bedeutet",
    "On Sight": "On Sight bedeutet",
    "Flash": "Flash bedeutet",
    "After-Work": "After-Work bedeutet",
    "Start of Play": "Start of Play für",
    "Startsignal": "Startsignal bedeutet",
    "Absteigende Reihenfolge": "Absteigende Reihenfolge bedeutet",
    "Versetzte Reihenfolge": "Versetzte Reihenfolge bedeutet",
    "Ranking": "Ranking bezieht",
    "Phase": "Phase wird",
}
CR_TERMS = {
    "Technical Incident": "Technical Incident means",
    "Last Safe Position": "Last Safe Position means",
    "Reaction Time": "Reaction Time means",
    "Starting Signal": "Starting Signal means",
    "Invalid Result Mark": "Invalid Result Mark",
    "Rank Descending Order": "Rank Descending Order means",
    "General Ranking": "General Ranking means",
    "Tournament Bracket Order": "Tournament Bracket Order means",
}


def term_page(doc, term, table, start, end=None):
    needle = table.get(term, term)
    rx = re.compile(r"^\s*" + re.escape(needle), re.M)
    return first_page(doc, lambda t: bool(rx.search(t)), start, end)


# ---------- Verweis-Text zerlegen ----------
CTX_PATTERNS = [
    # (Regex am Anfang eines Teils, Kontext)
    (r"Anhänge A–D", ("plain",)),
    (r"Anhang ([A-D])", lambda m: ("dav", m.group(1))),
    (r"AR\b", ("dav", "AR")),
    (r"WB\b", ("dav", "WB")),
    (r"TO\b", ("dav", "TO")),
    (r"DAV-Wettkampfstruktur", ("dav", "STRUKTUR")),
    (r"Glossar", ("dav", "GLOSSAR")),
    (r"Judge Guide", ("plain",)),
    (r"ER Annex ([A-D])", lambda m: ("er", m.group(1))),
    (r"ER\b", ("er", "MAIN")),
    (r"CR Glossary|Glossary", ("cr", "GLOSSARY")),
    (r"CR\b", ("cr", "BODY")),
    (r"Errata", ("errata", None)),
    (r"EYS\b", ("eys", None)),
    (r"EYCh\b", ("eych", None)),
]


CUR_Q = [None]  # Frage-ID, deren Verweise gerade aufgelöst werden
COVER = {}  # (doc, abschnitt, absatz) -> {Frage-IDs}


def cover(doc, sec, value):
    if CUR_Q[0] and value and "." in value:
        COVER.setdefault((doc, sec, value), set()).add(CUR_Q[0])


def resolve(ctx, kind, value, rb):
    doc = ctx[0]
    if kind == "para" and doc in ("dav", "cr", "er", "eys", "eych"):
        sec = {"dav": "AR" if ctx[1] == "GLOSSAR" else ctx[1], "cr": "BODY", "er": ctx[1]}.get(doc, "")
        cover(doc, sec, value)
    if doc == "plain":
        return None, None
    if doc == "dav":
        sec = ctx[1]
        if kind == "para":
            if sec == "GLOSSAR":
                sec = "AR"
            return "dav", para("dav", value, dav_range[sec])
        if kind == "term":
            return "dav", term_page("dav", value, DAV_TERMS, dav_glossar, dav_range["AR"][1])
        if kind == "glossnum":
            return "dav", first_page("dav", has_line(r"^\s*" + value + r"\s+Die folgenden"), dav_glossar, dav_range["AR"][1])
        if kind == "about":
            return "dav", dav_range["AR"][0]
    if doc == "cr":
        if kind == "para":
            return "cr", para("cr", value, (cr_body, cr_gloss))
        if kind == "note":
            return "cr", note("cr", value, cr_notes)
        if kind == "term":
            return "cr", term_page("cr", value, CR_TERMS, cr_gloss, cr_notes)
        if kind == "glossnum":
            return "cr", first_page("cr", has_line(r"^\s*" + value + r"\.\s+The following"), cr_gloss, cr_notes)
        if kind == "glossary":
            return "cr", cr_gloss
        if kind == "about":
            return "cr", first_page("cr", has_line(r"^\s*CHANGES TO THE RULES\s*$"))
    if doc == "er":
        sec = ctx[1]
        if kind == "para":
            return "er", para("er", value, er_range[sec])
        if kind == "note":
            return "er", note("er", value, er_range[sec][0])
        if kind == "figure":
            return "er", first_page("er", has_line(r"Figure " + value + r" –"), er_range[sec][0])
        if kind == "about":
            return "er", first_page("er", has_line(r"^\s*CHANGES TO THESE REGULATIONS\s*$"))
    if doc == "errata":
        return "errata", 1
    if doc in ("eys", "eych"):
        if kind == "para":
            if "." not in value:
                return doc, first_page(doc, has_line(r"^\s*" + value + r"\.\s+[A-Z]"), 2)
            return doc, para(doc, value, (2, len(P[doc])))
    return None, None


TOKEN = re.compile(
    r"§\s?(?P<para>\d+(?:\.\d+)?)(?:\([A-Za-z]{1,4}\))*"
    r"|Notes? (?P<note>\d+)"
    r"|Figure (?P<figure>\d+)"
    r"|„(?P<term_de>[^“]+)“"
    r"|“(?P<term_en>[^”]+)”"
    r"|(?P<about>Über diese Regeln|Notes on the Rules|Changes to the Rules|Notes on these Regulations|Changes to these Regulations)"
    r"|(?P<glossnum>(?<=Glossar )\d|(?<=Glossary )\d)"
    r"|(?P<errno>No\. \d+)"
)


def segments(ref, rb):
    out = []
    ctx = None
    parts = ref.split(";")
    for pi, part in enumerate(parts):
        sep = ";" if pi > 0 else ""
        lead = part[: len(part) - len(part.lstrip())]
        body = part.strip()
        newctx = None
        for pat, c in CTX_PATTERNS:
            m = re.match(pat, body)
            if m:
                newctx = c(m) if callable(c) else c
                break
        if newctx:
            ctx = newctx
        if ctx is None:
            out.append([sep + part])
            continue
        if sep:
            out.append([sep + lead])
        else:
            out.append([lead]) if lead else None
        pos = 0
        first = True
        tokens = list(TOKEN.finditer(body))
        if not tokens and ctx[0] in ("errata",) or (not tokens and ctx == ("cr", "GLOSSARY")):
            kind = "errata" if ctx[0] == "errata" else "glossary"
            d, p = resolve(ctx, kind, None, rb)
            out.append([body, d, p] if p else [body])
            continue
        for m in tokens:
            kind = next(k for k, v in m.groupdict().items() if v)
            val = m.group(kind)
            k2 = {"term_de": "term", "term_en": "term", "errno": "errata"}.get(kind, kind)
            d, p = resolve(ctx, k2, val, rb)
            start = 0 if first else m.start()
            if start > pos:
                out.append([body[pos:start]])
            text = body[start:m.end()]
            out.append([text, d, p] if p else [text])
            pos = m.end()
            first = False
        if pos < len(body):
            out.append([body[pos:]])
    # benachbarte Textsegmente zusammenfassen, leere entfernen
    merged = []
    for s in out:
        if not s or s[0] == "":
            continue
        if len(s) == 1 and merged and len(merged[-1]) == 1:
            merged[-1][0] += s[0]
        else:
            merged.append(s)
    return merged


def load_questions():
    js = "const {loadAll}=require('./tools/questions');console.log(JSON.stringify(loadAll().map(q=>({id:q.id,r:q.r,rb:q.rb,tr:q.tr&&q.tr.r}))))"
    res = subprocess.run(["node", "-e", js], capture_output=True, text=True, cwd=ROOT)
    if res.returncode != 0:
        sys.exit("Fragendateien konnten nicht geladen werden:\n" + res.stderr)
    return json.loads(res.stdout)


PARA_LINE = re.compile(r"^\s{0,6}(\d{1,2}\.\d{1,2})\.?\s+([A-ZÄÖÜ(„\"“a-zäöü].*)$", re.M)


def section_index():
    """Alle Absätze (x.y) je Abschnitt mit Seite, Textanfang und zitierenden Fragen."""
    secs = [("dav", k, dav_range[k]) for k in ("AR", "WB", "A", "B", "C", "D")]
    secs += [("cr", "BODY", (cr_body, cr_gloss - 1))]
    secs += [("er", k, er_range[k]) for k in er_order]
    secs += [(d, "", (2, len(P[d]))) for d in ("eys", "eych")]
    out = []
    for doc, sec, (a, e) in secs:
        seen = set()
        for i in range(a, e + 1):
            for m in PARA_LINE.finditer(P[doc][i - 1]):
                n = m.group(1)
                if n in seen:
                    continue
                seen.add(n)
                text = re.sub(r"\s+", " ", m.group(2)).strip()[:90]
                if re.match(r"(Nicht belegt|Not used|Intentionally left blank|Reserved)\b", text, re.I):
                    continue  # leere Platzhalter-Absätze
                out.append([doc, sec, n, i, text, sorted(COVER.get((doc, sec, n), ()))])
    return out


def main():
    qs = load_questions()
    links = {}
    unresolved = []
    for q in qs:
        CUR_Q[0] = q["id"]
        segs = segments(q["r"], q["rb"])
        links[q["id"]] = segs
        if q.get("tr"):
            # Übersetzung einer regelwerksübergreifenden Frage: Verweis ins andere Regelwerk
            links[q["id"] + "@tr"] = segments(q["tr"], "wc" if q["rb"] == "dav" else "dav")
        for s in segs:
            if len(s) == 1 and re.search(r"§|Note|„|“|Figure", s[0]) and "Judge Guide" not in s[0] and "Anhänge" not in s[0]:
                unresolved.append((q["id"], s[0]))
    body = "// Automatisch erzeugt von tools/build_links.py – nicht von Hand bearbeiten.\n"
    body += "window.REF_DOCS = " + json.dumps(PDF, ensure_ascii=False) + ";\n"
    body += "window.REF_LINKS = " + json.dumps(links, ensure_ascii=False, separators=(",", ":")) + ";\n"
    (ROOT / "data" / "links.js").write_text(body, encoding="utf-8")
    idx = section_index()
    (ROOT / "data" / "sections.json").write_text(json.dumps({"docs": PDF, "paras": idx, "nolink": sorted(i for i, segs in links.items() if not any(len(x) == 3 for x in segs))}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(idx), "Absätze im Index,", sum(1 for x in idx if not x[5]), "ohne Frage")
    print("Abschnitte DAV:", dav_range, "Glossar", dav_glossar)
    print("Abschnitte ER:", er_range, "CR body/glossary/notes", cr_body, cr_gloss, cr_notes)
    if unresolved:
        print("NICHT AUFGELÖST:")
        for u in unresolved:
            print("  ", u)
        print("Hinweis: diese Verweise erscheinen ohne PDF-Link (Schreibweise prüfen).")
    print(sum(1 for k in links if "@" not in k), "Fragen verlinkt")
    return 0


if __name__ == "__main__":
    sys.exit(main())
