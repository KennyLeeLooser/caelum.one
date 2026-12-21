// Copyright © 2026 Caelum GmbH. Prüft, dass rc-kern.js den Fahrkern aus CaelumAtlas/web/rennen.js unverändert enthält.
// Aufruf: node assets/online/rc-kern.pruefen.mjs "C:/Users/Admin/Caelum Pandora/CaelumAtlas/web/rennen.js"
import { readFileSync } from 'node:fs';
const quelle = readFileSync(process.argv[2], 'utf8').split(/\r?\n/).slice(9, 227).join('\n');
const kern = readFileSync(new URL('./rc-kern.js', import.meta.url), 'utf8');
const a = kern.indexOf('// ===== Anfang Kopie rennen.js =====\n'), b = kern.indexOf('// ===== Ende Kopie rennen.js =====');
const kopie = kern.slice(a + 38, b).replace(/\r?\n$/, '').replace(/\r\n/g, '\n');
if (kopie === quelle) { console.log('rc-kern.js = rennen.js Zeilen 10–227 (gleich)'); } else { console.error('ABWEICHUNG zwischen rc-kern.js und rennen.js'); process.exit(1); }
