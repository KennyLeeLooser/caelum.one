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
  const pal = art === "caelum" ? caelum.map(vonHex)
    : art.startsWith("material:") ? materialPalette(art.slice(9))
    : medianCut(sichtbar, parseInt(art, 10) || 8);
  for (let i = 0; i < px.length; i += 4)
    if (px[i + 3] > 0) { const n = naechste([px[i], px[i + 1], px[i + 2]], pal); px[i] = n[0]; px[i + 1] = n[1]; px[i + 2] = n[2]; }
  return pal;
}

// ───────────────────────────── Material (Baustein 4a, Material.cs): LASERPLY aus dem Katalog von Caelum Gravur, Oberfläche / Kern
let MATERIALIEN = [];
/** Materialliste aus daten/creator.json setzen: [{ code, name, oberflaeche, kern }]. */
export function setzeMaterialien(liste) { MATERIALIEN = liste || []; }
export const findeMaterial = code => MATERIALIEN.find(m => m.code.toLowerCase() === String(code).toLowerCase()) ?? null;
function materialPalette(code) {
  const m = findeMaterial(code);
  if (!m) throw new Error("Unbekanntes Material: " + code);
  return [vonHex(m.oberflaeche), vonHex(m.kern)];                     // gleich nah = Oberfläche (Reihenfolge wie Palette.Anwenden)
}
/** Zelle in Materialfarbe (Material.Farbe): Kern, wenn er strikt näher liegt, sonst Oberfläche; Deckkraft bleibt. */
export function materialFarbe(c, m) {
  const o = vonHex(m.oberflaeche), k = vonHex(m.kern);
  if (c[3] === 0) return [0, 0, 0, 0];                                 // ganz durchsichtig speichert die App als 0,0,0,0 (SKBitmap.SetPixel)
  const f = abstand(c, k) < abstand(c, o) ? k : o;
  return [f[0], f[1], f[2], c[3]];
}

// ───────────────────────────── Felder (Baustein 5a, Felder.cs)
export const grenze = (n, teile, i) => Math.floor(i * n / teile);
export const rechteck = (sp, ze, fz, fs, z, s) => ({ x0: grenze(sp, fs, s), y0: grenze(ze, fz, z), x1: grenze(sp, fs, s + 1), y1: grenze(ze, fz, z + 1) });
/** Lokaler Zeitpunkt eines Feldes bei versetztem Start (Felder.Zeit). */
export function feldZeit(p, i, n, versatz) {
  versatz = Math.min(0.9, Math.max(0, versatz));
  if (n <= 1 || versatz <= 0) return Math.min(1, Math.max(0, p));
  const start = versatz * i / (n - 1);
  return Math.min(1, Math.max(0, (p - start) / (1 - versatz)));
}

/** Material je Feld (Blatt.FelderSetzen + Zone.Material → KleinMitZonen): roh = Zellen vor der Palette; ändert klein. codes[i] = Material von Feld i (null = wie Blatt). */
export function feldMaterial(klein, roh, fz, fs, codes) {
  for (let z = 0; z < fz; z++)
    for (let s = 0; s < fs; s++) {
      const m = findeMaterial(codes[(z * fs + s)] ?? "");
      if (!m) continue;
      const r = rechteck(klein.w, klein.h, fz, fs, z, s);
      for (let y = r.y0; y < r.y1; y++)
        for (let x = r.x0; x < r.x1; x++) {
          const i = (y * klein.w + x) * 4;
          const f = materialFarbe([roh.px[i], roh.px[i + 1], roh.px[i + 2], roh.px[i + 3]], m);
          klein.px[i] = f[0]; klein.px[i + 1] = f[1]; klein.px[i + 2] = f[2]; klein.px[i + 3] = f[3];
        }
    }
  return klein;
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

/** Schritte mit Feldern (Animation.SchritteFelder): jedes Feld eine eigene kleine Animation mit eigener Art und versetztem Start.
 *  lauf = { zeilen, spalten, versatz, arten: [Art je Feld oder null] }. Falz im Feld = { falz: { x0, y0, x1, y1 } }. */
export function schritteFelder(klein, art, p, lauf) {
  if (!lauf || lauf.zeilen * lauf.spalten <= 1) return schritte(klein, art, p);
  const fz = Math.min(8, Math.max(1, lauf.zeilen)), fs = Math.min(6, Math.max(1, lauf.spalten)), n = fz * fs, liste = [];
  for (let z = 0; z < fz; z++)
    for (let s = 0; s < fs; s++) {
      const nr = z * fs + s, r = rechteck(klein.w, klein.h, fz, fs, z, s), tw = r.x1 - r.x0, th = r.y1 - r.y0;
      if (tw <= 0 || th <= 0) continue;
      const px = new Uint8ClampedArray(tw * th * 4);
      for (let y = 0; y < th; y++) px.set(klein.px.subarray(((r.y0 + y) * klein.w + r.x0) * 4, ((r.y0 + y) * klein.w + r.x1) * 4), y * tw * 4);
      const feldArt = (lauf.arten && nr < lauf.arten.length && lauf.arten[nr]) || art;
      for (const st of schritte({ w: tw, h: th, px }, feldArt, feldZeit(p, nr, n, lauf.versatz || 0)))
        liste.push(st === "falz" ? { falz: r } : [st[0] + r.x0, st[1] + r.y0, st[2]]);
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
    if (s.falz) {                                                     // Falz im Feld (BildZiel mit Schritt.Feld)
      const f = s.falz, fx = Math.min(f.x1, f.x0 + Math.floor(Math.max(f.x1 - f.x0, f.y1 - f.y0) / 2)) * w / kw;
      g.fillStyle = "rgba(20,19,18,0.235)"; g.fillRect(fx - w * 0.004, f.y0 * h / kh, w * 0.008, (f.y1 - f.y0) * h / kh); continue;
    }
    const [gx, gy, c] = s;
    const x0 = Math.round(gx * w / kw), x1 = Math.round((gx + 1) * w / kw), y0 = Math.round(gy * h / kh), y1 = Math.round((gy + 1) * h / kh);
    if (c[3] === 255) g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; else g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${c[3] / 255})`;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
}
