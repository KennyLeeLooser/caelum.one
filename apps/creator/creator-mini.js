// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Caelum Creator · Web-Modul „Pixel ↔ Scharf“ (CAELUM-STANDARD.md Teil B). Bildet die Karten Raster, Farbe (Palette) und Bewegung des
// App-Fensters nach (MainWindow.cs): Schieber Scharf/100/50/10, Palette, Bewegungsart, Zeit-Schieber Pixel ↔ scharf, Abspielen,
// Als PNG speichern. Die App ist Master: Texte und Werte aus daten/creator.json (Web-Export), Regeln in pixel.js (Gleichheitstest).
// Läuft nur im Browser, das Bild verlässt den Rechner nicht.
// KI-Beitrag (Claude, GB-7), 28.11.2026 – Freigabe ausstehend (GB-8).
import { groesse, zellen, palette, schritte, schritteFelder, zeichnen, grenze, setzeMaterialien } from "./pixel.js";

const VORSCHAU = 720;                                               // wie Verkleinert(original, 720) im Fenster während der Bewegung
const DAUER = 2.4;                                                  // Sekunden für Aufbau oder Zerfall

const css = `
.cr { --cr-bg:#262624; --cr-tief:#1F1E1D; --cr-flaeche:#30302E; --cr-linie:#3D3D3A; --cr-farbe:#E8A33D;
  background:var(--cr-bg); border:1px solid var(--cr-linie); border-radius:12px; overflow:hidden; }
.cr-kopf { background:var(--cr-tief); padding:12px 20px; border-bottom:1px solid var(--cr-linie); }
.cr-kopf b { font-size:17px; font-weight:600; display:flex; align-items:center; gap:8px; }
.cr-kopf b i { width:10px; height:10px; border-radius:3px; background:var(--cr-farbe); display:inline-block; }
.cr-kopf span { color:var(--muted); font-size:13px; }
.cr-leib { display:grid; grid-template-columns:minmax(0,1fr) 316px; min-height:520px; }
.cr-mitte { padding:16px; display:flex; flex-direction:column; align-items:center; justify-content:flex-start; gap:10px; min-width:0; background:var(--cr-tief); }
.cr-mitte.ziehen { outline:2px dashed var(--cr-farbe); outline-offset:-10px; }
.cr-mitte canvas { max-width:100%; max-height:620px; image-rendering:pixelated; display:block; border-radius:6px; }
/* nebeneinander (ab 681 px, z. B. Z Fold innen): Bild oben festhalten, während rechts die Bedienung rollt */
@media (min-width: 681px) { .cr-mitte canvas { position:sticky; top:76px; } }
.cr-rechts { padding:12px 16px 16px; border-left:1px solid var(--cr-linie); display:flex; flex-direction:column; gap:12px; }
.cr-karte { background:var(--cr-flaeche); border:1px solid var(--cr-linie); border-radius:10px; padding:10px 12px; display:grid; gap:8px; }
.cr h5 { font-size:14px; font-weight:600; color:var(--text-soft); margin:0; }
.cr input[type=range] { width:100%; accent-color:var(--cr-farbe); }
.cr-marken { display:flex; justify-content:space-between; color:var(--muted); font-size:12px; margin-top:-4px; }
.cr-hinweis { color:var(--muted); font-size:12.5px; margin:0; white-space:pre-line; }
.cr-knoepfe { display:flex; gap:8px; flex-wrap:wrap; }
.cr-knopf { position:relative; overflow:hidden; display:inline-flex; align-items:center; font-size:13.5px; font-weight:600; padding:6px 12px;
  border:1px solid var(--cr-linie); border-radius:8px; background:var(--cr-bg); color:var(--text); cursor:pointer; }
.cr-knopf input { position:absolute; inset:0; opacity:0; cursor:pointer; }
.cr select { width:100%; }
.cr select[hidden] { display:none; }
.cr-felder { display:flex; align-items:center; gap:8px; color:var(--muted); font-size:13px; }
.cr .cr-felder select.cr-klein { width:auto; min-width:64px; flex:0 0 auto; }
.cr label.cr-hinweis { display:block; margin-top:2px; }
.cr .cw-primary { width:100%; padding:10px 14px; font-size:15px; }
.cr-status { color:var(--muted); font-size:12.5px; text-align:center; margin:0; min-height:1.4em; font-variant-numeric:tabular-nums; }
.cr-fuss { color:var(--muted); font-size:12.5px; margin:0; padding:10px 20px 14px; border-top:1px solid var(--cr-linie); }
/* Z Fold innen (≈ 750 px) und Tablets: Bild und Bedienung nebeneinander; Handy und Fold aussen (≈ 360 px): untereinander */
@media (max-width: 900px) { .cr-leib { grid-template-columns:minmax(0,1fr) 250px; } .cr-rechts { padding:10px 12px 12px; } .cr-mitte { padding:10px; } }
@media (max-width: 680px) { .cr-leib { grid-template-columns:minmax(0,1fr); } .cr-rechts { border-left:0; border-top:1px solid var(--cr-linie); } }
`;

// Strenge CSP auf caelum.one (style-src 'self', ohne 'unsafe-inline'): der Browser blockiert dort <style> und style="…" (vom 05. bis 25.12.2026 fehlte
// dem Modul deshalb jede Gestaltung). Darum nur über CSSOM, das ist erlaubt: Stil als Constructable Stylesheet, Einzelwerte über el.style.
// Ältere Browser ohne Konstruktor (Safari vor 16.4): Regeln einzeln in ein vorhandenes Stylesheet der Seite. Letzter Rückfall ohne CSP: <style>.
// KI-Beitrag (Claude, GB-7), 25.12.2026 – Freigabe durch Kenny Looser (GB-8) offen.
let stilDa = false;
function stilSetzen(css) {
  if (stilDa) return null; stilDa = true;
  try { const blatt = new CSSStyleSheet(); blatt.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, blatt]; return null; } catch { /* älterer Browser */ }
  const da = [...document.styleSheets].find(s => { try { return !!s.cssRules; } catch { return false; } });
  if (!da) return h("style", {}, css);
  const t = css.replace(/\/\*[\s\S]*?\*\//g, "");
  for (let i = 0, von = 0, tiefe = 0; i < t.length; i++) {
    if (t[i] === "{") tiefe++;
    else if (t[i] === "}" && --tiefe === 0) { try { da.insertRule(t.slice(von, i + 1).trim(), da.cssRules.length); } catch { /* Regel, die dieser Browser nicht kennt */ } von = i + 1; }
  }
  return null;
}
function h(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style" && v) e.style.cssText = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kinder.flat()) if (k != null) e.append(k);
  return e;
}

/** Bild als { w, h, px } (RGBA, nicht vormultipliziert), höchstens maxKante groß. */
function bildDaten(quelle, maxKante = Infinity) {
  const k = Math.min(1, maxKante / Math.max(quelle.width, quelle.height));
  const w = Math.max(1, Math.trunc(quelle.width * k)), hh = Math.max(1, Math.trunc(quelle.height * k));
  const c = new OffscreenCanvas(w, hh), g = c.getContext("2d", { willReadFrequently: true });
  g.imageSmoothingQuality = "high";
  g.drawImage(quelle, 0, 0, w, hh);
  return { w, h: hh, px: g.getImageData(0, 0, w, hh, { colorSpaceConversion: "none" }).data, quelle: c };
}

export async function mount(root, ctx) {
  const hier = new URL("./", import.meta.url);
  const daten = await fetch(new URL("daten/creator.json", hier)).then(r => r.json());
  const caelum = daten.caelum.map(c => c.farbe);
  setzeMaterialien(daten.materialien);

  let original = null, name = "beispiel", vorschau = null, laeuft = 0, richtung = 1, letzte = 0;
  const leinwand = h("canvas", { "aria-label": "Leinwand" });
  const g = leinwand.getContext("2d");
  const status = h("p", { class: "cr-status", role: "status" });

  // ── Raster (Stufen aus der App) ──
  const stufe = h("input", { type: "range", min: 0, max: daten.stufen.length - 1, step: 1, value: 2, "aria-label": "Raster" });
  const stufeText = h("p", { class: "cr-hinweis" });
  const marken = h("div", { class: "cr-marken" }, daten.stufen.map(s => h("span", {}, s.zellen === 0 ? "Scharf" : String(s.zellen))));
  // Felder (Baustein 5a): Zeilen × Spalten wie im Schild-Designer
  const zahlen = m => Array.from({ length: m }, (_, i) => h("option", { value: i + 1 }, String(i + 1)));
  const felderZ = h("select", { "aria-label": "Felder Zeilen", class: "cr-klein" }, zahlen(daten.felder.maxZeilen));
  const felderS = h("select", { "aria-label": "Felder Spalten", class: "cr-klein" }, zahlen(daten.felder.maxSpalten));
  // ── Farbe ── (Baustein 4a: Material aus dem Katalog von Caelum Gravur)
  const pal = h("select", { "aria-label": "Palette" }, daten.paletten.map(p => h("option", { value: p.id }, p.name)));
  const mat = h("select", { "aria-label": "Material", hidden: true }, daten.materialien.map(m => h("option", { value: m.code }, `${m.code} · ${m.name}`)));
  const palId = () => pal.value === "material" ? "material:" + mat.value : pal.value;
  // ── Bewegung ── (Baustein 3a: Ziel = Farbwechsel, Versatz zwischen Feldern)
  const art = h("select", { "aria-label": "Bewegungsart" }, daten.arten.map(a => h("option", { value: a.id }, a.name)));
  art.selectedIndex = Math.min(3, daten.arten.length - 1);                     // wie im Fenster: V Wellen
  const zeit = h("input", { type: "range", min: 0, max: 1, step: 0.001, value: 1, "aria-label": "Zeit: Pixel bis scharf" });
  const ziel = h("select", { "aria-label": "Ziel" }, daten.ziele.map(z => h("option", { value: z.id }, z.name)));
  const versatz = h("input", { type: "range", min: 0, max: 0.9, step: 0.01, value: 0, "aria-label": "Versatz zwischen Feldern" });
  const versatzText = h("p", { class: "cr-hinweis" }, "alle Felder zugleich");
  const spiel = h("button", { type: "button", class: "cr-knopf", onclick: () => abspielen() }, "▶ Abspielen");
  const datei = h("input", { type: "file", accept: "image/*", "aria-label": "Bild öffnen", onchange: () => datei.files[0] && laden(datei.files[0]) });

  const mitte = h("div", { class: "cr-mitte" }, leinwand, status);
  root.append(stilSetzen(css) || "", h("div", { class: "cr cw" },
    h("div", { class: "cr-kopf" }, h("b", {}, h("i"), "Caelum Creator · Pixel ↔ Scharf"),
      h("span", {}, "Ein Bild zwischen scharf und Pixel – mit Aufbau und Zerfall aus Caelum Bewegung. Nichts wird hochgeladen.")),
    h("div", { class: "cr-leib" }, mitte,
      h("div", { class: "cr-rechts" },
        h("div", { class: "cr-knoepfe" }, h("span", { class: "cr-knopf" }, "Bild öffnen …", datei),
          h("button", { type: "button", class: "cr-knopf", onclick: () => beispiel() }, "Beispiel")),
        h("div", { class: "cr-karte" }, h("h5", {}, "Raster"), stufe, marken, stufeText,
          h("div", { class: "cr-felder" }, h("span", {}, "Felder"), felderZ, h("span", {}, "×"), felderS)),
        h("div", { class: "cr-karte" }, h("h5", {}, "Farbe"), pal, mat),
        h("div", { class: "cr-karte" }, h("h5", {}, "Bewegung"), art, zeit,
          h("div", { class: "cr-marken" }, h("span", {}, "Pixel"), h("span", {}, "scharf")),
          h("label", { class: "cr-hinweis" }, "Ziel"), ziel,
          h("label", { class: "cr-hinweis" }, "Versatz zwischen Feldern"), versatz, versatzText,
          h("div", { class: "cr-knoepfe" }, spiel)),
        h("button", { type: "button", class: "cw-primary", onclick: speichern }, "Als PNG speichern"))),
    h("p", { class: "cr-fuss" }, "Die volle Version kann mehr: Malen, Füllen und Pipette auf den Zellen, Zonen und je Feld eigenes Material und eigene Bewegung, ",
      "jedes Feld als Schild-SVG für den Laser, GIF, 3D-Modelle als Würfel und das Foto direkt vom Handy (Caelum Vision).")));

  for (const [ev, an] of [["dragenter", true], ["dragover", true], ["dragleave", false], ["drop", false]])
    mitte.addEventListener(ev, e => { e.preventDefault(); mitte.classList.toggle("ziehen", an); if (ev === "drop" && e.dataTransfer.files[0]) laden(e.dataTransfer.files[0]); });
  stufe.addEventListener("input", neu);
  pal.addEventListener("change", () => { mat.hidden = pal.value !== "material"; zielCache = null; neu(); });
  mat.addEventListener("change", () => { zielCache = null; neu(); });
  art.addEventListener("change", neu);
  felderZ.addEventListener("change", neu);
  felderS.addEventListener("change", neu);
  ziel.addEventListener("change", () => { zielCache = null; neu(); });
  versatz.addEventListener("input", () => { versatzText.textContent = +versatz.value < 0.01 ? "alle Felder zugleich" : `${Math.round(versatz.value * 100)} % der Zeit verteilt`; neu(); });
  zeit.addEventListener("input", () => { laeuft = 0; spiel.textContent = "▶ Abspielen"; neu(); });

  async function laden(quelle) {
    try {
      const bmp = await createImageBitmap(quelle, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      original = bildDaten(bmp); vorschau = null; bmp.close();
      name = (quelle.name || "bild").replace(/\.[^.]+$/, "");
      neu();
    } catch { status.textContent = "Das Bild lässt sich nicht lesen."; }
  }
  async function beispiel() {
    await laden(new File([await fetch(new URL("daten/beispiel.png", hier)).then(r => r.blob())], "gans.png"));
  }

  const stufeJetzt = () => daten.stufen[+stufe.value];
  const n = () => stufeJetzt().zellen > 0 ? stufeJetzt().zellen : 50;

  /** Zellbild wie das Blatt im Fenster: Raster → Palette. */
  function klein(bild, z, palette_ = palId()) { const k = zellen(bild, z); palette(k, palette_, caelum); return k; }
  const lauf = () => ({ zeilen: +felderZ.value, spalten: +felderS.value, versatz: +versatz.value, arten: [] });

  /** Ziel des Aufbaus (Baustein 3a): null = scharfes Bild, sonst das Mosaik in der Ziel-Palette (wie Blatt.Bild im Fenster). */
  let zielCache = null;
  function zielBild(basis, z) {
    const zp = ziel.value === "" ? null : ziel.value === "material" ? "material:" + mat.value : ziel.value;
    if (!zp) return null;
    if (zielCache && zielCache.basis === basis && zielCache.z === z && zielCache.zp === zp) return zielCache.c;
    const k = klein(basis, z, zp), c = new OffscreenCanvas(basis.w, basis.h);
    zeichnen(c.getContext("2d"), schritte(k, "keiner", 0), k.w, k.h, basis.w, basis.h);
    zielCache = { basis, z, zp, c };
    return c;
  }

  /** Feldgrenzen im Akzent über allem (wie die Leinwand im Fenster). */
  function feldLinien(kw, kh, w, hh) {
    const fz = +felderZ.value, fs = +felderS.value;
    if (fz * fs <= 1) return;
    g.fillStyle = "#D97757"; const d = Math.max(2, Math.round(w / 360));
    for (let s = 1; s < fs; s++) g.fillRect(Math.round(grenze(kw, fs, s) * w / kw) - d / 2, 0, d, hh);
    for (let z = 1; z < fz; z++) g.fillRect(0, Math.round(grenze(kh, fz, z) * hh / kh) - d / 2, w, d);
  }

  function neu() {
    const a = daten.arten[art.selectedIndex];
    if (!original) return;
    const s = stufeJetzt(), p = +zeit.value;
    const [sp, ze] = groesse(original.w, original.h, s.zellen);
    stufeText.textContent = `${s.name}: ${s.text}\n${s.zellen === 0 ? `${original.w} × ${original.h} Pixel` : `${sp} × ${ze} Zellen`}`;
    if (p < 0.999) {
      // Bewegung: Bild zur Zeit p zwischen Pixel (Raster der Stufe, scharf = 50) und scharf – auf einer Vorschau ≤ 720 px
      vorschau ??= bildDaten(original.quelle, VORSCHAU);
      const k = klein(vorschau, n());
      groesseSetzen(vorschau.w, vorschau.h);
      g.clearRect(0, 0, vorschau.w, vorschau.h);
      g.drawImage(zielBild(vorschau, n()) ?? vorschau.quelle, 0, 0);
      zeichnen(g, schritteFelder(k, art.value, p, lauf()), k.w, k.h, vorschau.w, vorschau.h);
      feldLinien(k.w, k.h, vorschau.w, vorschau.h);
      status.textContent = `${a.name} · ${Math.round(p * 100)} % ${ziel.value === "" ? "scharf" : "Farbwechsel"}`;
      return;
    }
    // Blatt wie im Fenster (Blatt.Bild): scharf = Original unverändert, sonst nur die Zellen (Durchsichtiges bleibt durchsichtig)
    groesseSetzen(original.w, original.h);
    g.clearRect(0, 0, original.w, original.h);
    if (s.zellen > 0 && s.zellen < Math.max(original.w, original.h)) {
      const k = klein(original, s.zellen);
      zeichnen(g, schritte(k, art.value, 0), k.w, k.h, original.w, original.h);   // p = 0 = alle Zellen als Pixel
      feldLinien(k.w, k.h, original.w, original.h);
    } else g.drawImage(original.quelle, 0, 0);
    status.textContent = `${name} · ${s.zellen === 0 ? "scharf" : `${sp} × ${ze} Zellen`}`;
  }
  function groesseSetzen(w, hh) { if (leinwand.width !== w || leinwand.height !== hh) { leinwand.width = w; leinwand.height = hh; } }

  /** Aufbau (Pixel → scharf) oder, wenn es scharf steht, zuerst Zerfall – wie Abspielen im Fenster. */
  function abspielen() {
    if (!original) { status.textContent = "Zuerst ein Bild öffnen."; return; }
    if (laeuft) { laeuft = 0; spiel.textContent = "▶ Abspielen"; return; }
    richtung = +zeit.value >= 0.999 ? -1 : 1;
    if (richtung < 0) zeit.value = 0.998;
    laeuft = 1; letzte = performance.now(); spiel.textContent = "■ Anhalten";
    const takt = jetzt => {
      if (!laeuft) return;
      let p = +zeit.value + richtung * (jetzt - letzte) / 1000 / DAUER; letzte = jetzt;
      if (p >= 1) { p = 1; richtung = -1; }                                            // scharf erreicht → wieder zerfallen
      if (p <= 0) { p = 0; richtung = 1; }
      zeit.value = Math.min(p, richtung < 0 && p >= 1 ? 0.998 : p);
      neu();
      requestAnimationFrame(takt);
    };
    requestAnimationFrame(takt);
  }

  function speichern() {
    if (!original) { status.textContent = "Zuerst ein Bild öffnen."; return; }
    const s = stufeJetzt(), datei = `${name}_raster${s.zellen}.png`;
    leinwand.toBlob(b => { ctx.speichern(b, datei); status.textContent = "Gespeichert: " + datei; }, "image/png");
  }

  await beispiel();
}
