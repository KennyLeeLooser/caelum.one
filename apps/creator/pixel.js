// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Caelum Creator · Web-Modul „Pixel ↔ Scharf“ – Regeln als JavaScript-Fassung des Kerns (Die App ist Master, CAELUM-STANDARD.md B2):
//   groesse/zellen  = Raster.Groesse/Raster.Zellen (mittlere Farbe je Zelle, Durchsichtiges nach Deckkraft)
//   palette         = Palette.Anwenden (Median-Cut 16/8, nächste Caelum-Farbe, Abstand „Redmean“)
//   schritte        = Animation.Schritte (Aufbau/Zerfall über die Bibliothek Caelum Bewegung, wandernde Zellen im Akzent)
// Bilder sind { w, h, px: Uint8ClampedArray RGBA, nicht vormultipliziert }. Rundung wie .NET (rundeGerade). Geprüft mit web/test/gleich.mjs.
// KI-Beitrag (Claude, GB-7), 28.11.2026 – Freigabe ausstehend (GB-8).
import { rundeGerade, bewegungArt } from "./bewegung.js";

/** Spalten und Zeilen für ein Bild w × h bei `zellen` über die längste Seite; feiner als das Bild = scharf. */
export function groesse(w, h, zellen) {
  if (zellen <= 0 || zellen >= Math.max(w, h)) return [w, h];
  const zelle = Math.max(w, h) / zellen;
  return [Math.max(1, rundeGerade(w / zelle)), Math.max(1, rundeGerade(h / zelle))];
}

/** Mittlere Farbe je Zelle als kleines Bild (Spalten × Zeilen). */
export function zellen(bild, n) {
  const { w, h, px } = bild;
  const [sp, ze] = groesse(w, h, n);
  const aus = new Uint8ClampedArray(sp * ze * 4);
  for (let zy = 0; zy < ze; zy++) {
    const y0 = Math.floor(zy * h / ze), y1 = Math.max(y0 + 1, Math.floor((zy + 1) * h / ze));
    for (let zx = 0; zx < sp; zx++) {
      const x0 = Math.floor(zx * w / sp), x1 = Math.max(x0 + 1, Math.floor((zx + 1) * w / sp));
      let r = 0, g = 0, b = 0, a = 0, k2 = 0;
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const i = (y * w + x) * 4, al = px[i + 3], k = al / 255.0;
          r += px[i] * k; g += px[i + 1] * k; b += px[i + 2] * k; a += al; k2++;
        }
      const ak = a / 255.0, o = (zy * sp + zx) * 4;
      if (ak <= 0) continue;                                         // durchsichtig (0,0,0,0)
      aus[o] = rundeGerade(r / ak); aus[o + 1] = rundeGerade(g / ak); aus[o + 2] = rundeGerade(b / ak); aus[o + 3] = rundeGerade(a / k2);
    }
  }
  return { w: sp, h: ze, px: aus };
}

/** Redmean-Abstand (quadriert), wie Palette.Abstand. */
export function abstand(a, b) {
  const rm = (a[0] + b[0]) / 2.0, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return (2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db;
}

export function naechste(c, pal) {
  let best = pal[0], bd = Infinity;
  for (const p of pal) { const d = abstand(c, p); if (d < bd) { bd = d; best = p; } }
  return best;
}

function spanne(b) {
  let r0 = 255, r1 = 0, g0 = 255, g1 = 0, b0 = 255, b1 = 0;
  for (const c of b) { r0 = Math.min(r0, c[0]); r1 = Math.max(r1, c[0]); g0 = Math.min(g0, c[1]); g1 = Math.max(g1, c[1]); b0 = Math.min(b0, c[2]); b1 = Math.max(b1, c[2]); }
  const r = r1 - r0, g = g1 - g0, bl = b1 - b0;
  return r >= g && r >= bl ? [0, r] : g >= bl ? [1, g] : [2, bl];
}

/** Median-Cut wie Palette.MedianCut: Kasten mit der größten Spannweite am Median teilen, Mittelwert (abgeschnitten) je Kasten. */
export function medianCut(farben, anzahl) {
  let kaesten = [farben];
  while (kaesten.length < anzahl) {
    let wahl = -1, best = -1, kanal = 0;
    kaesten.forEach((b, i) => { const [k, s] = spanne(b); if (s > best) { best = s; wahl = i; kanal = k; } });
    const k = kaesten[wahl];
    if (best === 0 || k.length < 2) break;
    const sortiert = k.slice().sort((a, b) => a[kanal] - b[kanal]);      // stabil wie OrderBy
    kaesten = kaesten.filter((_, i) => i !== wahl);
    const halb = Math.floor(sortiert.length / 2);
    kaesten.push(sortiert.slice(0, halb), sortiert.slice(halb));
  }
  const aus = [], schon = new Set();
  for (const b of kaesten) {
    if (!b.length) continue;
    const m = [0, 1, 2].map(k => Math.trunc(b.reduce((s, c) => s + c[k], 0) / b.length));
    const key = m.join(",");
    if (!schon.has(key)) { schon.add(key); aus.push([...m, 255]); }
  }
  return aus;
}

/** Palette auf das Zellbild anwenden (verändert es). art: original | 16 | 8 | caelum. caelum = Liste "#RRGGBB" aus daten/creator.json. */
export function palette(klein, art, caelum = []) {
  if (art === "original") return [];
  const px = klein.px, sichtbar = [];
  for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 0) sichtbar.push([px[i], px[i + 1], px[i + 2], px[i + 3]]);
  if (!sichtbar.length) return [];
  const pal = art === "caelum" ? caelum.map(vonHex) : medianCut(sichtbar, parseInt(art, 10) || 8);
  for (let i = 0; i < px.length; i += 4)
    if (px[i + 3] > 0) { const n = naechste([px[i], px[i + 1], px[i + 2]], pal); px[i] = n[0]; px[i + 1] = n[1]; px[i + 2] = n[2]; }
  return pal;
}

export const vonHex = s => [parseInt(s.substr(1, 2), 16), parseInt(s.substr(3, 2), 16), parseInt(s.substr(5, 2), 16), s.length >= 9 ? parseInt(s.substr(7, 2), 16) : 255];
export const zuHex = c => "#" + c.map(v => v.toString(16).toUpperCase().padStart(2, "0")).join("");

const AKZENT = [0xD9, 0x77, 0x57];                                  // Caelum.Accent für wandernde Zellen
const byte = v => Math.min(255, Math.max(0, rundeGerade(v)));

/** Was die Bewegung für ein Bild der Animation zeichnet (p = Aufbau-Wert, 0 Pixel … 1 scharf): Liste von [gx, gy, rgba] oder "falz". */
export function schritte(klein, art, p) {
  p = Math.min(1, Math.max(0, p));
  const b = bewegungArt(art), liste = [], kw = klein.w, kh = klein.h;
  const zelle = (gx, gy, f) => {
    if (gx < 0 || gy < 0 || gx >= kw || gy >= kh) return;
    const i = (gy * kw + gx) * 4, z = [klein.px[i], klein.px[i + 1], klein.px[i + 2], klein.px[i + 3]];
    let c = z;
    if (f.art === "fluss") { const t = 0.15 + 0.45 * f.sw; c = [0, 1, 2].map(k => byte(z[k] + (AKZENT[k] - z[k]) * t)).concat(z[3]); }
    else if (f.art === "gedimmt") c = [0, 1, 2].map(k => byte(z[k] * f.k + 238 * (1 - f.k) * 0.2)).concat(z[3]);
    liste.push([gx, gy, c]);
  };
  const ziel = { zelle, falz: () => liste.push("falz") };
  if (p <= 0 || (b.id === "keiner" && p < 0.5)) {
    for (let y = 0; y < kh; y++) for (let x = 0; x < kw; x++) zelle(x, y, { art: "ruhend" });
  } else if (p < 1 && b.id !== "keiner") {
    const n = Math.max(kw, kh);
    const raster = voll => ({ size: n, dark: (x, y) => voll && x < kw && y < kh, isEye: () => false });
    b.zeichnen({ ziel, a: raster(true), b: raster(false), paare: null, p, t: 12 + p * 2, n, rand: 0, sw: Math.sin(Math.PI * p) });
  }
  return liste;
}

/** Schritte auf ein Canvas zeichnen, über dem schon das scharfe Bild liegt (w × h = Größe des Canvas). */
export function zeichnen(g, liste, kw, kh, w, h) {
  for (const s of liste) {
    if (s === "falz") {
      const x = Math.min(w, Math.floor(Math.max(kw, kh) / 2) * w / kw);
      g.fillStyle = "rgba(20,19,18,0.235)"; g.fillRect(x - w * 0.004, 0, w * 0.008, h); continue;
    }
    const [gx, gy, c] = s;
    const x0 = Math.round(gx * w / kw), x1 = Math.round((gx + 1) * w / kw), y0 = Math.round(gy * h / kh), y1 = Math.round((gy + 1) * h / kh);
    if (c[3] === 255) g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; else g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${c[3] / 255})`;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
}
