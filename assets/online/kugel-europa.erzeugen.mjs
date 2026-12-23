// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 23.12.2026 – Kenny 22.12.: „angenehmes Einstiegsbild auch in den Server“ (Startansicht Europa von oneunitedflower.ch).
// Zeichnet die Europa-Kugel als eigenes SVG aus assets/welt/laender.json (Natural Earth 1:110m, gemeinfrei) – keine Google-Bilder.
// Aufruf: node assets/online/kugel-europa.erzeugen.mjs   → assets/online/kugel-europa.svg
import { readFileSync, writeFileSync } from 'node:fs';
const hier = new URL('.', import.meta.url);
const welt = JSON.parse(readFileSync(new URL('../welt/laender.json', hier), 'utf8'));
const G = Math.PI / 180, L0 = 6 * G, P0 = 44 * G, R = 300, CX = 160, CY = 118, B = 320, H = 200;
const proj = (lon, lat) => {
  const l = lon * G - L0, p = lat * G;
  let x = Math.cos(p) * Math.sin(l), y = Math.cos(P0) * Math.sin(p) - Math.sin(P0) * Math.cos(p) * Math.cos(l);
  const vorne = Math.sin(P0) * Math.sin(p) + Math.cos(P0) * Math.cos(p) * Math.cos(l);
  if (vorne < 0) { const n = Math.hypot(x, y) || 1; x /= n; y /= n; }   // Rückseite auf den Horizont legen
  return [CX + R * x, CY - R * y];
};
const r1 = v => Math.round(v * 10) / 10;
const pfade = [];
for (const land of welt.l) for (const f of land.p) {
  const pkt = []; for (let i = 0; i < f.length; i += 2) pkt.push(proj(f[i] / 10, f[i + 1] / 10));
  const xs = pkt.map(p => p[0]), ys = pkt.map(p => p[1]);
  if (Math.max(...xs) < -20 || Math.min(...xs) > B + 20 || Math.max(...ys) < -20 || Math.min(...ys) > H + 20) continue;
  pfade.push('M' + pkt.map(p => r1(p[0]) + ' ' + r1(p[1])).join('L') + 'Z');
}
// Gradnetz alle 10°
const netz = [];
for (let lon = -30; lon <= 50; lon += 10) { const p = []; for (let lat = 20; lat <= 75; lat += 2.5) p.push(proj(lon, lat)); netz.push('M' + p.map(q => r1(q[0]) + ' ' + r1(q[1])).join('L')); }
for (let lat = 30; lat <= 70; lat += 10) { const p = []; for (let lon = -40; lon <= 60; lon += 2.5) p.push(proj(lon, lat)); netz.push('M' + p.map(q => r1(q[0]) + ' ' + r1(q[1])).join('L')); }
const orte = [['Bern', 7.4477, 46.948], ['Porto', -8.6093, 41.1399]].map(([n, lon, lat]) => { const [x, y] = proj(lon, lat); return { n, x: r1(x), y: r1(y) }; });
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" role="img" aria-label="Europa auf der Weltkugel">
<!-- © 2026 Caelum GmbH. Erzeugt von kugel-europa.erzeugen.mjs aus Natural Earth 1:110m (gemeinfrei). -->
<defs><radialGradient id="meer" cx="50%" cy="58%" r="75%"><stop offset="0" stop-color="#1d4b63"/><stop offset="1" stop-color="#0b1d2a"/></radialGradient>
<radialGradient id="licht" cx="38%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<style>.puls{transform-box:fill-box;transform-origin:center;animation:puls 2.4s ease-in-out infinite}@keyframes puls{50%{transform:scale(2.6);opacity:.25}}@media (prefers-reduced-motion:reduce){.puls{animation:none}}</style>
<rect width="${B}" height="${H}" fill="url(#meer)"/>
<path d="${netz.join('')}" fill="none" stroke="#8fd3cb" stroke-opacity=".12" stroke-width=".5"/>
<path d="${pfade.join('')}" fill="#3f6b4c" stroke="#a9c8a0" stroke-opacity=".55" stroke-width=".4" stroke-linejoin="round"/>
<rect width="${B}" height="${H}" fill="url(#licht)"/>
${orte.map(o => `<g transform="translate(${o.x} ${o.y})"><circle class="puls" r="3.5" fill="#45b8ad" fill-opacity=".45"/><circle r="2.6" fill="#45b8ad" stroke="#0b1d2a" stroke-width=".8"/></g>`).join('\n')}
</svg>
`;
writeFileSync(new URL('kugel-europa.svg', hier), svg);
console.log('kugel-europa.svg:', pfade.length, 'Flächen,', Math.round(svg.length / 1024), 'KB, Orte', JSON.stringify(orte));
