// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Caelum Spielkasten · Web-Modul „Fahrzeug zerlegen“ (CAELUM-STANDARD.md Teil B). Bildet das Auswahlmenü der App nach
// (Tools/rc_spielkasten_teilprojekt.py, Blender-Seitenleiste „Caelum Spielkasten“): Fahrzeug → Modul → Kategorie → Unterkategorie,
// Zahlen der Auswahl, Auswahl-Code für die App und die 360°-Ansicht (CAELUM HD-Loop, Objekt-Paket mit Bildkugel + GLB).
// Die App ist Master: alle Daten aus daten/spielkasten.json und pakete/ (node Tools/rc_spielkasten_serie.mjs web-export).
// Läuft nur im Browser, nichts wird hochgeladen. Teilprojekt erstellen und zurück in den Master geht nur in der App.
// KI-Beitrag (Claude Code, Chat „Spielkasten“), 16.12.2026 – Freigabe ausstehend.

function h(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kinder.flat()) if (k != null) e.append(k);
  return e;
}
const zahl = (n) => Number(n).toLocaleString("de-CH");
const tausend = (n) => (n >= 10000 ? Math.round(n / 1000) + "k" : zahl(n));

// Bildkugel des HD-Loop-Pakets direkt in der Seite (caelum.360/1: Reihen × Ansichten als Bilder). Kein iframe – die CSP von
// caelum.one erlaubt keine eingebetteten Seiten; Modell und Zoom zeigt der Betrachter des Pakets („Vollansicht“, eigener Tab).
function kugel(manifestUrl, name) {
  const bild = h("img", { class: "sk-kugel-bild", alt: "360°-Ansicht " + name.replace(/_/g, " "), draggable: "false", decoding: "async" });
  const ort = h("div", { class: "sk-kugel", tabindex: "0", role: "img", "aria-label": "360°-Ansicht – ziehen oder Pfeiltasten zum Drehen" }, bild);
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let m, stufe, reihe = 0, f = 0, zug = null, lauf = !ruhig, uhr = 0;
  const pfad = (r, i) => new URL(stufe.ordner + "/r" + r + "_f" + String(i).padStart(3, "0") + "." + stufe.format, manifestUrl).href;
  const male = () => { bild.src = pfad(m.reihen[reihe].index, f); };
  const vorladen = (r) => { for (let i = 0; i < m.ansichten.anzahl; i++) new Image().src = pfad(m.reihen[r].index, i); };
  fetch(manifestUrl).then(r => r.json()).then(j => {
    m = j;
    const px = (ort.clientWidth || 360) * (devicePixelRatio || 1);
    stufe = [...m.stufen].sort((a, b) => a.px - b.px).find(s => s.px >= px) || m.stufen[m.stufen.length - 1];
    reihe = Math.min(m.start_reihe ?? 0, m.reihen.length - 1);
    male(); vorladen(reihe);
    const ms = (m.takt.sekunden_pro_umdrehung * 1000 * 4) / m.ansichten.anzahl;   // 4× langsamer als der Takt: ruhig auf der Seite
    const dreh = (t) => { if (!ort.isConnected) return; if (lauf && !zug && t - uhr > ms) { uhr = t; f = (f + 1) % m.ansichten.anzahl; male(); } requestAnimationFrame(dreh); };
    requestAnimationFrame(dreh);
  }).catch(() => ort.replaceChildren(h("p", { class: "sk-leer" }, "360°-Ansicht nicht geladen.")));
  ort.addEventListener("pointerdown", (e) => { if (!m) return; zug = { x: e.clientX, y: e.clientY, f, reihe }; lauf = false; ort.setPointerCapture(e.pointerId); });
  ort.addEventListener("pointermove", (e) => {
    if (!zug) return;
    const n = m.ansichten.anzahl, breite = ort.clientWidth || 300;
    f = (((zug.f - Math.round((e.clientX - zug.x) / breite * n)) % n) + n) % n;
    const r = Math.max(0, Math.min(m.reihen.length - 1, zug.reihe + Math.round((e.clientY - zug.y) / 60)));
    if (r !== reihe) { reihe = r; vorladen(r); }
    male();
  });
  const los = () => { zug = null; };
  ort.addEventListener("pointerup", los); ort.addEventListener("pointercancel", los);
  ort.addEventListener("keydown", (e) => {
    if (!m) return;
    const n = m.ansichten.anzahl, d = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!d) return;
    e.preventDefault(); lauf = false;
    f = (f + d[0] + n) % n; reihe = Math.max(0, Math.min(m.reihen.length - 1, reihe + d[1])); vorladen(reihe); male();
  });
  return ort;
}

export async function mount(ort, ctx = {}) {
  const basis = ctx.basis || new URL("./", import.meta.url).href;
  if (!document.querySelector('link[data-sk-css]')) {
    document.head.append(h("link", { rel: "stylesheet", href: new URL("spielkasten.css?v=" + (ctx.version || "1"), basis).href, "data-sk-css": "" }));
  }
  const daten = await (await fetch(new URL("daten/spielkasten.json", basis), { cache: "no-cache" })).json();
  const fz = daten.fahrzeuge;
  let aktiv = fz.find(f => f.pakete.length) || fz[0];
  const gewaehlt = new Set();                     // Schlüssel "m13/fz.abgasanlage.endrohr"

  const wahl = h("select", { "aria-label": "Fahrzeug", onchange: e => { aktiv = fz.find(f => f.id === e.target.value); gewaehlt.clear(); vorwaehlen(); baum(); zeige(); } },
    fz.map(f => h("option", { value: f.id, selected: f === aktiv }, f.name)));
  const kopf = h("div", { class: "sk-kopf" }, h("b", {}, "Fahrzeug zerlegen"), wahl);
  const baumOrt = h("div", { class: "sk-baum", role: "tree", "aria-label": "Module und Kategorien" });
  const titel = h("div", { class: "sk-titel" });
  const zT = h("b"), zS = h("b"), zD = h("b");
  const code = h("code");
  const kopie = h("button", { class: "sk-knopf", type: "button", onclick: kopieren }, "Auswahl kopieren");
  const karte = h("div", { class: "sk-karte" }, titel,
    h("div", { class: "sk-zahlen" }, h("div", {}, h("span", {}, "Teile"), zT), h("div", {}, h("span", {}, "Schrauben"), zS), h("div", {}, h("span", {}, "Dreiecke"), zD)),
    h("div", { class: "sk-code" }, h("span", { class: "sk-hinweis" }, "Auswahl-Code"), code, kopie),
    h("p", { class: "sk-hinweis" }, "In der App wird daraus ein Teilprojekt: eine eigene kleine Datei, die allein läuft und geprüft zurück in den Master geht."));
  const buehne360 = h("div", { class: "sk-360" });
  const weg = h("div", { class: "sk-karte" }, h("div", { class: "sk-titel" }, "Teilprojekt in der App"),
    h("ol", { class: "sk-weg" }, h("li", {}, "Teile wählen"), h("li", {}, "Teilprojekt erstellen"), h("li", {}, "unterwegs bearbeiten"), h("li", {}, "zurück in den Master – mit Prüfung")));
  const buehne = h("div", { class: "sk-buehne" }, buehne360, karte, weg);
  const wurzel = h("div", { class: "sk" }, kopf, h("div", { class: "sk-leib" }, baumOrt, buehne));
  ort.replaceChildren(wurzel);

  function vorwaehlen() {                         // Start: erste 360°-Auswahl des Fahrzeugs, sonst nichts
    const p = aktiv.pakete[0];
    if (!p) return;
    for (const m of aktiv.module) for (const k of m.kategorien) for (const u of k.unter) {
      if (p.auswahl.some(a => passt(a, m.key, k.id, u.id))) gewaehlt.add(m.key + "/" + u.id);
    }
  }
  function passt(a, m, k, u) { return a.split("/").every(t => t === m || t === k || t === u); }

  function baum() {
    const paketKats = new Set(aktiv.pakete.flatMap(p => p.auswahl));
    baumOrt.replaceChildren(...aktiv.module.filter(m => m.teile).map(m => {
      const kats = m.kategorien.map(k => {
        const kids = k.unter.map(u => {
          const key = m.key + "/" + u.id;
          const cb = h("input", { type: "checkbox", checked: gewaehlt.has(key), onchange: e => { e.target.checked ? gewaehlt.add(key) : gewaehlt.delete(key); stand(); zeige(); } });
          cb.dataset.key = key;
          return h("label", { class: "sk-zeile sk-u", role: "treeitem" }, cb, h("span", {}, u.name), h("span", { class: "sk-zahl" }, zahl(u.teile)));
        });
        const kcb = h("input", { type: "checkbox", onchange: e => { for (const u of k.unter) e.target.checked ? gewaehlt.add(m.key + "/" + u.id) : gewaehlt.delete(m.key + "/" + u.id); stand(); zeige(); } });
        kcb.dataset.kat = m.key + "|" + k.id;
        const name = h("span", { class: [...paketKats].some(a => passt(a, m.key, k.id, "")) ? "sk-hat360" : "" }, k.name);
        return h("div", { class: "sk-k" }, h("label", { class: "sk-zeile", role: "treeitem" }, kcb, name, h("span", { class: "sk-zahl" }, zahl(k.teile))), kids);
      });
      const offen = m.kategorien.some(k => k.unter.some(u => gewaehlt.has(m.key + "/" + u.id)));
      return h("details", { class: "sk-modul", open: offen }, h("summary", {}, h("span", {}, m.key + " " + m.name), h("span", { class: "sk-zahl" }, zahl(m.teile))), kats);
    }));
    stand();
  }

  function stand() {                              // Kategorie-Häkchen: ganz, teilweise oder nicht gewählt
    for (const kcb of baumOrt.querySelectorAll("input[data-kat]")) {
      const [mk, kid] = kcb.dataset.kat.split("|");
      const k = aktiv.module.find(m => m.key === mk).kategorien.find(x => x.id === kid);
      const n = k.unter.filter(u => gewaehlt.has(mk + "/" + u.id)).length;
      kcb.checked = n === k.unter.length; kcb.indeterminate = n > 0 && n < k.unter.length;
    }
    for (const cb of baumOrt.querySelectorAll("input[data-key]")) cb.checked = gewaehlt.has(cb.dataset.key);
  }

  function auswahl() {                            // Zahlen + kürzester Code (ganzes Modul → m13, ganze Kategorie → m13/fz.x)
    const z = { teile: 0, schrauben: 0, dreiecke: 0 }, keys = [], namen = [];
    for (const m of aktiv.module) {
      const alle = m.kategorien.every(k => k.unter.every(u => gewaehlt.has(m.key + "/" + u.id)));
      for (const k of m.kategorien) {
        const sel = k.unter.filter(u => gewaehlt.has(m.key + "/" + u.id));
        for (const u of sel) { z.teile += u.teile; z.schrauben += u.schrauben; z.dreiecke += u.dreiecke; }
        if (alle) continue;
        if (sel.length === k.unter.length && sel.length) { keys.push(m.key + "/" + k.id); namen.push(k.name); }
        else for (const u of sel) { keys.push(m.key + "/" + u.id); namen.push(u.name); }
      }
      if (alle && m.teile) { keys.push(m.key); namen.push(m.name); }
    }
    return { ...z, keys, namen };
  }

  function zeige() {
    const a = auswahl();
    titel.textContent = a.keys.length ? (a.namen.length > 3 ? a.namen.slice(0, 3).join(", ") + " + " + (a.namen.length - 3) : a.namen.join(", ")) : "Nichts gewählt";
    zT.textContent = zahl(a.teile); zS.textContent = zahl(a.schrauben); zD.textContent = tausend(a.dreiecke);
    code.textContent = a.keys.length ? aktiv.id + " " + a.keys.join(",") : "–";
    kopie.hidden = !a.keys.length;
    // 360°: Paket, dessen Teile genau dieser Auswahl entsprechen (gleiche Zahlen)
    const p = aktiv.pakete.find(p => p.teile === a.teile && p.dreiecke === a.dreiecke && p.schrauben === a.schrauben);
    const jetzt = buehne360.querySelector(".sk-kugel");
    if (p) {
      const voll = new URL(p.ordner + "betrachter.html?paket=" + encodeURIComponent(p.manifest) + "&bg=dunkel", basis).href;
      if (!jetzt || jetzt.dataset.paket !== p.ordner) {
        const k = kugel(new URL(p.ordner + p.manifest, basis).href, p.name);
        k.dataset.paket = p.ordner;
        buehne360.replaceChildren(k, h("div", { class: "sk-360-leiste" },
          h("span", {}, "360° · CAELUM HD-Loop · ziehen = drehen"),
          h("a", { class: "sk-knopf", href: voll, target: "_blank", rel: "noopener" }, "Vollansicht")));
      }
    } else {
      const chips = aktiv.pakete.map(p => h("button", { class: "sk-chip", type: "button", onclick: () => { gewaehlt.clear(); const alt = aktiv.pakete; aktiv.pakete = [p, ...alt.filter(x => x !== p)]; vorwaehlen(); aktiv.pakete = alt; baum(); zeige(); } }, p.name.replace(/_/g, " ")));
      buehne360.replaceChildren(h("div", { class: "sk-leer sk-neu" },
        h("p", {}, a.keys.length ? "Für diese Auswahl gibt es noch keine 360°-Ansicht. Die App rendert sie beim Erstellen des Teilprojekts mit CAELUM HD-Loop." : "Wähle links Teile aus."),
        chips.length ? h("p", { class: "sk-hinweis" }, "Mit 360°-Ansicht:") : null, chips.length ? h("div", { class: "sk-chips" }, chips) : null));
    }
    karte.classList.remove("sk-neu"); void karte.offsetWidth; karte.classList.add("sk-neu");
  }

  async function kopieren() {
    try { await navigator.clipboard.writeText(code.textContent); kopie.textContent = "Kopiert"; }
    catch { kopie.textContent = "Bitte markieren"; }
    setTimeout(() => (kopie.textContent = "Auswahl kopieren"), 1600);
  }

  vorwaehlen(); baum(); zeige();
}
