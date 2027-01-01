/* Copyright © 2027 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   Neuronales Netz für /labor/lernen/: lernt, wie weit es von jedem Feld zu jedem Ziel ist. Eigener Code ohne Bibliothek, rechnet nur auf dem Gerät.
   Aufbau: innere Karte (24 lernbare Zahlen je Feld) für Ort und Ziel → 64 → 64 → 4 Richtungen. Training: Q-Lernen mit eingefrorener Kopie (wie DQN) und Adam.
   KI-Beitrag (Claude, GB-7), 01.01.2027; Freigabe durch Kenny Looser (GB-8) offen. */
(function (wurzel) {
  "use strict";
  var ZUG = [[0, -1], [1, 0], [0, 1], [-1, 0]], INNEN = 24, BREIT = 64, WELLEN = 5, BUENDEL = 32, MASS = 10, ALLES = 60, PROBEN = 40;
  // plan: "leiter" = nahe Ziele, Stufe für Stufe weiter, dazu zur Hälfte beliebige · "stufen" = nur die Leiter · "weit" = nur beliebige Ziele
  function Netzkern(welt, saat, plan) {
    var B = welt.spalten, H = welt.zeilen, z = saat || 7, frei = [], orte = [], nach = new Int32Array(B * H * 4), kennt = new Int32Array(B * H * 4).fill(-1), ich = { B: B, H: H, frei: frei }; plan = plan || "leiter";
    function wurf() { z |= 0; z = z + 0x6D2B79F5 | 0; var t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function eins(l) { return l[wurf() * l.length | 0]; }
    function offen(x, y) { return x >= 0 && y >= 0 && x < B && y < H && welt.karte[y][x] === "."; }
    for (var i0 = 0; i0 < B * H; i0++) if (offen(i0 % B, i0 / B | 0)) frei.push(i0);
    frei.forEach(function (s) { ZUG.forEach(function (d, a) { var x = s % B + d[0], y = (s / B | 0) + d[1]; nach[s * 4 + a] = offen(x, y) ? y * B + x : s; }); });

    // ---- Netz ----
    var M = [], MM = [], MV = [], T = INNEN, E = 2 * T + 2, N = BREIT;
    frei.forEach(function (s) { var m = [], k, w; for (k = 0; k < WELLEN; k++) { w = Math.PI * Math.pow(2, k); m.push(Math.sin(w * (s % B) / B), Math.cos(w * (s % B) / B), Math.sin(w * (s / B | 0) / B), Math.cos(w * (s / B | 0) / B)); } while (m.length < T) m.push(wurf() - 0.5); M[s] = new Float32Array(m); MM[s] = new Float32Array(T); MV[s] = new Float32Array(T); });
    function schicht(a, b, g) { var n = a * b + b, w = new Float32Array(n), i; for (i = 0; i < a * b; i++) w[i] = (wurf() * 2 - 1) * Math.sqrt(6 / (a + b)) * g; return { a: a, b: b, w: w, d: new Float32Array(n), m: new Float32Array(n), v: new Float32Array(n) }; }
    var S = [schicht(E, N, 1), schicht(N, N, 1), schicht(N, 4, 0.3)], h0 = new Float32Array(E), h1 = new Float32Array(N), h2 = new Float32Array(N), q = new Float32Array(4), d0 = new Float32Array(E), d1 = new Float32Array(N), d2 = new Float32Array(N), alt = null;
    S[2].w.fill(0.5, N * 4);
    function vor(L, x, y, knick) { var a = L.a, b = L.b, w = L.w, i, j, p, s; for (j = 0; j < b; j++) { s = w[a * b + j]; p = j * a; for (i = 0; i < a; i++) s += w[p + i] * x[i]; y[j] = knick && s <= 0 ? 0.01 * s : s; } }
    // geschätzte Entfernung (÷ 10) je Richtung von s nach g
    function schaetzen(s, g, netz, karte) { h0.set(karte[s], 0); h0.set(karte[g], T); h0[2 * T] = (g % B - s % B) / B; h0[2 * T + 1] = ((g / B | 0) - (s / B | 0)) / B; vor(netz[0], h0, h1, 1); vor(netz[1], h1, h2, 1); vor(netz[2], h2, q, 0); return q; }
    function zurueck(f) {
      var L = S[2], i, j, p, e; d2.fill(0); d1.fill(0); d0.fill(0);
      for (j = 0; j < 4; j++) { p = j * N; e = f[j]; for (i = 0; i < N; i++) { L.d[p + i] += e * h2[i]; d2[i] += e * L.w[p + i]; } L.d[4 * N + j] += e; }
      L = S[1]; for (j = 0; j < N; j++) { e = d2[j] * (h2[j] > 0 ? 1 : 0.01); p = j * N; for (i = 0; i < N; i++) { L.d[p + i] += e * h1[i]; d1[i] += e * L.w[p + i]; } L.d[N * N + j] += e; }
      L = S[0]; for (j = 0; j < N; j++) { e = d1[j] * (h1[j] > 0 ? 1 : 0.01); p = j * E; for (i = 0; i < E; i++) { L.d[p + i] += e * h0[i]; d0[i] += e * L.w[p + i]; } L.d[E * N + j] += e; }
    }
    function rate() { return 0.003 / (1 + ich.schritte / 6000); }
    function anpassen() { var t = ++ich.schritte, r = rate() * Math.sqrt(1 - Math.pow(0.999, t)) / (1 - Math.pow(0.9, t)); S.forEach(function (L) { var w = L.w, d = L.d, m = L.m, v = L.v, i, g; for (i = 0; i < w.length; i++) { g = d[i] / BUENDEL; d[i] = 0; m[i] += 0.1 * (g - m[i]); v[i] += 0.001 * (g * g - v[i]); w[i] -= r * m[i] / (Math.sqrt(v[i]) + 1e-7); } }); }
    function karteAnpassen(s, ab) { var w = M[s], m = MM[s], v = MV[s], r = rate() * 0.5, i, g; for (i = 0; i < T; i++) { g = d0[ab + i]; m[i] += 0.1 * (g - m[i]); v[i] += 0.01 * (g * g - v[i]); w[i] -= r * m[i] / (Math.sqrt(v[i]) + 1e-4); } }

    // ---- Prüfung: 40 Ziele, die beim Üben nie Ziel sind; der kürzeste Weg dient nur als Massstab ----
    function kuerzest(g) { var w = new Int32Array(B * H).fill(-1), r = [g], i, a, n; w[g] = 0; for (i = 0; i < r.length; i++) for (a = 0; a < 4; a++) { n = nach[r[i] * 4 + a]; if (w[n] < 0) { w[n] = w[r[i]] + 1; r.push(n); } } return w; }
    ich.istProbe = {}; ich.proben = [];
    while (ich.proben.length < PROBEN) { var p0 = eins(frei), s0; if (ich.istProbe[p0]) continue; ich.istProbe[p0] = true; do s0 = eins(frei); while (s0 === p0); ich.proben.push({ ziel: p0, start: s0, kurz: kuerzest(p0)[s0] }); }
    // Fahren: immer dorthin, wo das Netz das Ziel am nächsten glaubt; es sieht Wände nebenan und weiss, wo es eben war
    ich.weg = function (s, g) { var w = [s], da = {}, k, b, v, i, n, e; da[s] = 1; while (s !== g && w.length < 150) { k = schaetzen(s, g, S, M); b = -1; v = Infinity; for (i = 0; i < 4; i++) { n = nach[s * 4 + i]; e = k[i] + (da[n] || 0); if (n !== s && e < v) { v = e; b = n; } } s = b; da[s] = (da[s] || 0) + 1; w.push(s); } ich.spur = w; return s === g ? w : null; };
    ich.pruefen = function () { var an = 0, gut = 0; ich.proben.forEach(function (p) { var w = ich.weg(p.start, p.ziel); p.gut = !!w && w.length - 1 <= 2 * p.kurz; if (w) an++; if (p.gut) gut++; }); return { an: an, gut: gut, von: PROBEN }; };
    ich.richtung = function (s, g) { var k = schaetzen(s, g, S, M), b = -1, i; for (i = 0; i < 4; i++) if (nach[s * 4 + i] !== s && (b < 0 || k[i] < k[b])) b = i; return b; };

    // ---- Üben ----
    ich.stufe = plan === "weit" ? 2 * ALLES : 10; ich.fahrten = 0; ich.schritte = 0; var erfolg = 0;
    // Spaziergang ohne Umkehren über höchstens L bekannte Felder: so entsteht ein Ziel, das sicher erreichbar ist
    function spaziergang(s, L, wege) { var da = {}, g = s, k = 0, t, v, i, n; da[s] = 1; for (t = 1 + (wurf() * L | 0); t > 0; t--) { v = []; for (i = 0; i < 4; i++) { n = wege[g * 4 + i]; if (n >= 0 && !da[n]) v.push(n); } if (!v.length) break; g = eins(v); da[g] = 1; k++; } return [g, k]; }
    ich.fahrt = function () {
      var s = eins(frei), L = ich.stufe, g = L < ALLES ? spaziergang(s, L, nach)[0] : eins(frei), t, a, n, k, b, max = Math.min(150, 3 * L + 5); if (g === s || ich.istProbe[g]) return;
      for (t = 0; t < max && s !== g; t++) { if (wurf() < 0.15) a = wurf() * 4 | 0; else { k = schaetzen(s, g, S, M); a = 0; for (b = 1; b < 4; b++) if (k[b] < k[a]) a = b; } n = nach[s * 4 + a]; b = s * 4; if (kennt[b] < 0 && kennt[b + 1] < 0 && kennt[b + 2] < 0 && kennt[b + 3] < 0) orte.push(s); kennt[b + a] = n; s = n; }
      ich.fahrten++; erfolg += 0.02 * ((s === g ? 1 : 0) - erfolg); if (plan !== "weit" && erfolg > 0.8 && L < 2 * ALLES) { ich.stufe = Math.ceil(L * 1.3); erfolg = 0.5; }
    };
    // Lernen aus dem Gedächtnis: nur Schritte, die das Fahrzeug selbst erlebt hat
    ich.lernen = function () {
      if (orte.length < 30) return false; if (!alt || ich.schritte % 150 === 0) alt = { S: S.map(function (L) { return { a: L.a, b: L.b, w: L.w.slice() }; }), M: M.map(function (m) { return m.slice(); }) };
      var b, s, g, k, a, n, x, y, L = ich.stufe, soll = [0, 0, 0, 0], f = [0, 0, 0, 0], r;
      for (b = 0; b < BUENDEL; b++) {
        s = eins(orte); k = Infinity; if (plan === "stufen" && L < ALLES || plan === "leiter" && wurf() < 0.5) { r = spaziergang(s, L, kennt); g = r[0]; k = r[1]; } else g = eins(orte);
        if (g === s || ich.istProbe[g]) { b--; continue; }
        for (a = 0; a < 4; a++) { n = kennt[s * 4 + a]; soll[a] = -1; if (n < 0) continue; if (n === g) y = 1; else { x = schaetzen(n, g, alt.S, alt.M); y = 1 + MASS * Math.max(0, Math.min(x[0], x[1], x[2], x[3])); } soll[a] = Math.min(y, k + 2) / MASS; }
        x = schaetzen(s, g, S, M); for (a = 0; a < 4; a++) f[a] = soll[a] < 0 ? 0 : Math.max(-1, Math.min(1, x[a] - soll[a])); zurueck(f); karteAnpassen(s, 0); karteAnpassen(g, T);
      }
      anpassen(); return true;
    };
    ich.runde = function () { ich.fahrt(); for (var i = 0; i < 4; i++) ich.lernen(); };
    ich.gewichte = S.reduce(function (n, L) { return n + L.w.length; }, 0) + frei.length * T; return ich;
  }
  if (typeof module !== "undefined") module.exports = Netzkern; else wurzel.CaelumNetzkern = Netzkern;
})(this);
