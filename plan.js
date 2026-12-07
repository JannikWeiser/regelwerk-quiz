// Lageplan einer Wettkampfstätte (DAV) für Lageplan-Fragen („Wer ist für den markierten Bereich zuständig?“).
// Fragen verweisen mit "pl": {"z": "<Bereich>"} auf einen Bereich („Wer ist zuständig?“) oder mit "pl": {"r": "<Rolle>"}
// auf eine Rolle („Klicke alle Bereiche an, für die … zuständig ist“; Antworten o = PICK_NAMES, richtig = Bereiche der Rolle).
// Zuständigkeiten nach DAV 27.1 (TO, AR, WB).
// Gemeinsam genutzt von app.js (Browser, window.PLAN) und tools/check.js (Node, module.exports).
(function (root) {
  "use strict";
  const ROLES = {
    rs: "Routen-/Boulderschiedsrichter",
    su: "DAV-Schiedsrichter",
    jp: "Jurypräsident",
    ed: "Event Delegate",
    loc: "Local Organiser (LOC)",
  };
  const ROLE_KEYS = Object.keys(ROLES);
  // Englische Fassung (World Climbing): Rollennamen und Bereichsbeschriftungen [label, sub]
  const ROLES_EN = {
    rs: "Route/Boulder Judge",
    su: "International Judge",
    jp: "Jury President",
    ed: "Event Delegate",
    loc: "Local Organiser (LOC)",
  };
  const EN = {
    reg: ["Registration"], iso: ["Isolation zone", "with warm-up wall"], wc1: ["WC", "Athletes"], call: ["Call Zone"],
    ad: ["Anti-Doping"], res: ["Results Service"], vid: ["Video system", "Appeals"], off: ["Officials Office"],
    mixed: ["Mixed Zone"], kc: ["Kiss & Cry", "Zone"], fop: ["Matting / Stage", "Field of Play"],
    judges: ["Judges’ table", "one seat per route"], rb: ["Routesetting"], coach: ["Coaches"], mod: ["Speaker"],
    media: ["Media"], med: ["+", "First aid"], pub: ["Spectators"], press: ["Press"], tv: ["TV"],
    lager: ["Hold storage"], vip: ["VIP"],
  };
  // Kurzbeschreibung je Rolle (Erkunden-Ansicht #lageplan)
  const ROLE_INFO = {
    rs: { text: "Je einer pro Route bzw. Boulder – bewertet die Versuche an dieser Route bzw. diesem Boulder (Route und Mattenbereich, gemeinsam mit dem DAV-Schiedsrichter).", ref: "AR §4.4; TO §3.1" },
    su: { text: "Verantwortet die Prozesse an der Kletterwand (Routen und Mattenbereich, gemeinsam mit den Routen-/Boulderschiedsrichtern) und die Wertung (Schiedsrichtertisch), koordiniert Routenschiedsrichter, Sicherungs- und Reinigungspersonal.", ref: "TO §3.1, §3.2" },
    jp: { text: "Übergeordnete Autorität über alles, was den Wettkampf im Wettkampfbereich betrifft – einschließlich Isolations- und Aufwärmbereich, Call Zone und Coaching Zone.", ref: "TO §2.1, §2.2" },
    ed: { text: "Überwacht die organisatorischen Belange: Layout, Registrierung, Anti-Doping, Routenbau, Hauptansprechpartner für Ausrichter und Medien (auch Mixed Zone und Kiss & Cry).", ref: "TO §1.1, §1.3" },
    loc: { text: "Der Ausrichter vor Ort – zuständig für Bereiche außerhalb des Wettkampfgeschehens wie VIP und Gästebetreuung. Was er bereitstellt, prüft der Event Delegate.", ref: "TO §1.1" },
  };
  // Bereiche: Form [rect x y w h | circle cx cy r | ellipse cx cy rx ry | path d], Beschriftung, zuständige Rolle
  // (role = Hauptrolle für Farbe/Linie; also = weitere zuständige Rollen, z. B. Matte/Routen: DAV-SR und Routen-SR)
  const ZONES = [
    { id: "reg", label: "Registration", role: "ed", shape: ["rect", 40, 40, 230, 80] },
    { id: "iso", label: "Isolationszone", sub: "mit Aufwärmwand", role: "jp", shape: ["rect", 440, 40, 380, 190] },
    { id: "wc1", label: "WC", sub: "Athleten", role: "jp", shape: ["rect", 290, 160, 120, 70] },
    { id: "call", label: "Call Zone", role: "jp", shape: ["rect", 720, 330, 140, 150] },
    { id: "ad", label: "Anti-Doping", role: "ed", shape: ["rect", 40, 300, 190, 100] },
    { id: "res", label: "Result Service", role: "jp", shape: ["rect", 40, 420, 190, 50] },
    { id: "vid", label: "Videosystem", sub: "Einsprüche", role: "jp", shape: ["rect", 40, 478, 190, 52] },
    { id: "off", label: "Officials Office", role: "jp", shape: ["rect", 236, 420, 56, 110], vert: true },
    { id: "mixed", label: "Mixed Zone", role: "ed", shape: ["ellipse", 172, 640, 80, 42] },
    { id: "kc", label: "Kiss & Cry", sub: "Zone", role: "ed", shape: ["rect", 262, 602, 76, 76], small: true },
    { id: "fop", label: "Mattenbereich / Stage", sub: "Field of Play", role: "su", also: ["rs"], shape: ["rect", 366, 608, 308, 64] },
    { id: "judges", label: "Schiedsrichtertisch", sub: "ein Platz je Route", role: "su", shape: ["rect", 366, 696, 308, 50] },
    { id: "rb", label: "Routenbau", role: "ed", shape: ["rect", 700, 634, 96, 46], small: true, island: true },
    { id: "coach", label: "Coaches", role: "jp", shape: ["rect", 366, 770, 250, 40] },
    { id: "mod", label: "Moderator", role: "jp", shape: ["rect", 622, 770, 104, 40], small: true },
    { id: "media", label: "Media", role: "ed", shape: ["rect", 366, 840, 250, 40] },
    { id: "med", label: "+", sub: "Erste Hilfe", role: "ed", shape: ["circle", 805, 860, 46], big: true },
    { id: "pub", label: "Publikum", role: "ed", shape: ["path", "M200 1010 Q500 880 800 1010 L800 1040 L200 1040 Z"], at: [500, 1000] },
    { id: "press", label: "Presse", role: "ed", shape: ["rect", 40, 1070, 190, 80] },
    { id: "tv", label: "TV", role: "ed", shape: ["rect", 560, 1070, 130, 80] },
    { id: "lager", label: "Grifflager", role: "ed", shape: ["rect", 696, 1070, 124, 80], small: true },
    { id: "vip", label: "VIP", role: "loc", shape: ["rect", 640, 1170, 220, 54] },
  ];
  // Routen 1–4 an der Wand (je ein Routenschiedsrichter)
  const LANES = [0, 1, 2, 3].map((i) => {
    const b0 = 366 + i * 78, t0 = 394 + i * 63;
    return { id: "r" + (i + 1), label: "Route " + (i + 1), role: "rs", also: ["su"], b0, b1: b0 + 72, t0, t1: t0 + 58, cx: b0 + 36 };
  });
  // Zuständigkeitsbereiche als Linien (wie in der Skizze)
  const AREAS = {
    ed: "M30 30 L870 30 L870 1155 L30 1155 Z",
    jp: "M280 145 L430 145 L430 38 L856 38 L856 500 L745 500 L745 825 L356 825 L344 690 L344 560 L300 548 L36 548 L36 410 L280 410 Z",
    su: "M345 290 L695 290 L712 600 L712 758 L356 758 L352 680 Z",
    loc: "M628 1160 L872 1160 L872 1228 L628 1228 Z",
  };
  const ALL = ZONES.concat(LANES);
  const byId = (id) => ALL.find((z) => z.id === id);
  // Rollen-Fragen: anklickbare Bereiche in fester Reihenfolge (Index = Antwortindex), Namen = Antworttexte
  // Beschriftung je Sprache ("de" | "en"); Routen: "Route n" in beiden Sprachen
  const txt = (z, lang) => (lang === "en" && EN[z.id] ? { label: EN[z.id][0], sub: EN[z.id][1] } : { label: z.label, sub: z.sub });
  const nameOf = (z, lang) => { const x = txt(z, lang); return x.label === "+" ? x.sub : x.label; };
  const PICK_NAMES = ALL.map((z) => nameOf(z));
  const PICK_NAMES_EN = ALL.map((z) => nameOf(z, "en"));
  // Alle zuständigen Rollen eines Bereichs (Hauptrolle zuerst)
  const rolesOf = (z) => [z.role].concat(z.also || []);
  // Bereichs-Frage pl.z: richtige Antworten = Indizes der Rollen in ROLE_KEYS (aufsteigend)
  const zoneAnswers = (id) => { const z = byId(id); return z ? ROLE_KEYS.map((k, i) => (rolesOf(z).includes(k) ? i : -1)).filter((i) => i >= 0) : []; };
  const roleAnswers = (role) => ALL.map((z, i) => (rolesOf(z).includes(role) ? i : -1)).filter((i) => i >= 0);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Griffe: unregelmäßige Formen mit festem Zufall, damit der Plan immer gleich aussieht
  function holds() {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const blob = (cx, cy, r) => {
      const pts = [];
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, rr = r * (0.7 + rnd() * 0.5); pts.push((cx + Math.cos(a) * rr * 1.25).toFixed(1) + " " + (cy + Math.sin(a) * rr).toFixed(1)); }
      return "M" + pts.join(" L") + " Z";
    };
    return LANES.map((L, i) => {
      let out = "";
      for (let k = 0; k <= 12; k++) {
        const y = 578 - (k / 12) * 252, f = 1 - (y - 304) / 294;
        const left = L.b0 + (L.t0 - L.b0) * f, right = L.b1 + (L.t1 - L.b1) * f, mid = (left + right) / 2;
        const x = mid + Math.sin(k * 1.7 + i) * (right - left) * 0.22;
        out += `<path class="pl-hold" d="${blob(x, y, 4 + rnd() * 4.5)}"/>`;
        if (k % 2 === 1) { const qx = x + (x < mid ? 12 : -12); out += `<path class="pl-qd" d="M${qx.toFixed(1)} ${(y - 9).toFixed(1)} l0 7 m-3 0 a3 4 0 1 0 6 0"/>`; }
      }
      return out + `<circle class="pl-anchor" cx="${(L.t0 + L.t1) / 2}" cy="314" r="5"/>`;
    });
  }
  let HOLDS = null;

  function shapeSvg(z) {
    const [k, ...a] = z.shape;
    if (k === "rect") return { el: `<rect class="pl-s" x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" rx="10"/>`, c: [a[0] + a[2] / 2, a[1] + a[3] / 2] };
    if (k === "circle") return { el: `<circle class="pl-s" cx="${a[0]}" cy="${a[1]}" r="${a[2]}"/>`, c: [a[0], a[1]] };
    if (k === "ellipse") return { el: `<ellipse class="pl-s" cx="${a[0]}" cy="${a[1]}" rx="${a[2]}" ry="${a[3]}"/>`, c: [a[0], a[1]] };
    return { el: `<path class="pl-s" d="${a[0]}"/>`, c: z.at };
  }
  function zoneSvg(z, cls, lang) {
    const { el, c } = shapeSvg(z);
    const x = txt(z, lang);
    const [cx, cy] = c;
    let s = "";
    if (z.island) { const [, x, y, w, h] = z.shape; s += `<rect class="pl-halo" x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="14"/>`; }
    s += el;
    const fs = z.big ? 34 : z.small || z.vert ? 13 : 15;
    const ty = z.big ? cy - 8 : x.sub ? cy - 9 : cy;
    s += `<text x="${cx}" y="${ty}" style="font-size:${fs}px"${z.vert ? ` transform="rotate(-90 ${cx} ${cy})"` : ""}>${esc(x.label)}</text>`;
    if (x.sub) s += `<text class="pl-small" x="${cx}" y="${cy + (z.big ? 26 : 11)}">${esc(x.sub)}</text>`;
    if (z.island) { const [, x, y, w, h] = z.shape; s += `<rect class="pl-isl" x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${h + 10}" rx="13"/>`; }
    return `<g class="pl-z ${rolesOf(z).map((k) => "pl-r-" + k).join(" ")}${cls}" data-zone="${z.id}"${ATTR(z)}>${s}</g>`;
  }
  // opts: { ask: Bereich, der markiert wird; solved: true → Linie der zuständigen Rolle zeigen; label: Text für Screenreader }
  let ATTR = () => "";
  function svg(opts) {
    opts = opts || {};
    // interactive: Bereiche per Klick/Tastatur wählbar; sel: gewählter Bereich
    // pick: Rollen-Frage – Liste gewählter Bereiche (Mehrfachauswahl); grade: {Bereich: "ok"|"bad"|"miss"} nach dem Prüfen
    const pick = opts.pick || null, grade = opts.grade || null;
    const pressed = (z) => (pick ? pick.includes(z.id) : opts.sel === z.id);
    const lang = opts.lang === "en" ? "en" : "de";
    ATTR = opts.interactive ? (z) => ` tabindex="0" role="${pick ? "checkbox" : "button"}" aria-label="${esc(nameOf(z, lang))}"${pick ? ` aria-checked="${pressed(z)}"` : pressed(z) ? ' aria-pressed="true"' : ""}` : () => "";
    if (!HOLDS) HOLDS = holds();
    const ask = opts.ask ? byId(opts.ask) : null;
    const showRole = opts.solved ? (ask ? rolesOf(ask) : opts.role ? [opts.role] : null) : null;
    const cls = (z) => (ask && ask.id === z.id ? " pl-ask" : "") + (showRole && ask && ask.id === z.id ? " pl-" + z.role : "") + (opts.sel === z.id ? " pl-sel" : "") +
      (pick && pick.includes(z.id) ? " pl-pick" : "") + (grade && grade[z.id] ? " pl-g-" + grade[z.id] : "");
    let s = `<rect class="pl-floor" x="20" y="20" width="860" height="1140" rx="30"/>`;
    s += `<path class="pl-wall" d="M390 300 L650 300 L680 600 L360 600 Z"/>`;
    s += LANES.map((L, i) => `<g class="pl-z pl-lane ${rolesOf(L).map((k) => "pl-r-" + k).join(" ")}${cls(L)}" data-zone="${L.id}"${ATTR(L)}><path class="pl-s" d="M${L.t0} 304 L${L.t1} 304 L${L.b1} 598 L${L.b0} 598 Z"/>${HOLDS[i]}` +
      `<circle class="pl-tag" cx="${L.cx}" cy="588" r="9"/><text x="${L.cx}" y="589" style="font-size:12px">${i + 1}</text></g>`).join("");
    s += ZONES.filter((z) => !z.island).map((z) => zoneSvg(z, cls(z), lang)).join("");
    s += LANES.map((L) => `<path class="pl-wire" d="M${L.cx} 598 L${L.cx} 692"/><circle class="pl-seat" cx="${L.cx}" cy="696" r="5"/>`).join("");
    s += ["ed", "jp", "su", "loc"].map((k) => `<path class="pl-area pl-a-${k}${showRole ? (showRole.includes(k) ? " on" : " off") : ""}" d="${AREAS[k]}"/>`).join("");
    s += ZONES.filter((z) => z.island).map((z) => zoneSvg(z, cls(z), lang)).join("");
    const label = opts.label || (lang === "en" ? (ask ? "Venue plan, marked: " + nameOf(ask, lang) : "Venue plan") : ask ? "Lageplan, markiert: " + nameOf(ask) : "Lageplan der Wettkampfstätte");
    return `<svg class="plan-svg${ask || pick ? " has-ask" : ""}${pick ? " has-pick" : ""}" viewBox="0 0 900 1230" role="img" aria-label="${esc(label)}">${s}</svg>`;
  }

  const PLAN = { ROLES, ROLE_KEYS, ROLE_INFO, ZONES, LANES, AREAS, byId, svg, ids: ALL.map((z) => z.id), PICK_NAMES, PICK_NAMES_EN, ROLES_EN, roleAnswers, zoneAnswers, rolesOf, nameOf };
  if (typeof module !== "undefined" && module.exports) module.exports = PLAN;
  else root.PLAN = PLAN;
})(typeof window !== "undefined" ? window : globalThis);
