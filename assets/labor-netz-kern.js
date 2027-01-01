/* Copyright © 2027 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   Kleines neuronales Netz zum Einordnen: tanh in den verdeckten Schichten, Softmax am Ende, Lernen mit Adam. Gleicher Aufbau wie GooseNetz.cs (Good Goose)
   und Zeichennetz.cs (Caelum Vision). Ohne Bibliothek, rechnet nur auf dem Gerät. KI-Beitrag (Claude, GB-7), 01.01.2027; Freigabe durch Kenny Looser (GB-8) offen. */
(function (wurzel) {
  "use strict";
  function Netz(n, saat) {
    var z = saat || 7, L = n.length - 1, ich = { n: n, w: [], a: [], schritte: 0 }, g = [], m = [], v = [], d = [], i, j;
    function wurf() { z |= 0; z = z + 0x6D2B79F5 | 0; var t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    for (i = 0; i <= L; i++) { ich.a[i] = new Float32Array(n[i]); d[i] = new Float32Array(n[i]); }
    for (i = 0; i < L; i++) { var k = (n[i] + 1) * n[i + 1], s = Math.sqrt(6 / (n[i] + n[i + 1])); ich.w[i] = new Float32Array(k); g[i] = new Float32Array(k); m[i] = new Float32Array(k); v[i] = new Float32Array(k); for (j = 0; j < k; j++) ich.w[i][j] = (j + 1) % (n[i] + 1) ? (wurf() * 2 - 1) * s : 0; }   // letzte Spalte = Schwelle
    ich.wurf = wurf; ich.gewichte = ich.w.reduce(function (a, b) { return a + b.length; }, 0);
    ich.rechne = function (x) {
      var i, j, k, s, b, w, e, o, h = -Infinity, q = 0; ich.a[0].set(x);
      for (i = 0; i < L; i++) { b = n[i] + 1; w = ich.w[i]; e = ich.a[i]; o = ich.a[i + 1]; for (k = 0; k < n[i + 1]; k++) { s = w[k * b + b - 1]; for (j = 0; j < n[i]; j++) s += w[k * b + j] * e[j]; o[k] = i === L - 1 ? s : Math.tanh(s); } }
      for (k = 0; k < n[L]; k++) h = Math.max(h, o[k]); for (k = 0; k < n[L]; k++) q += o[k] = Math.exp(o[k] - h); for (k = 0; k < n[L]; k++) o[k] /= q; return o;
    };
    function zurueck(x, y) {
      var o = ich.rechne(x), i, j, k, b, e, f = -Math.log(Math.max(1e-12, o[y])); for (k = 0; k < n[L]; k++) d[L][k] = o[k] - (k === y ? 1 : 0);
      for (i = L - 1; i >= 0; i--) { b = n[i] + 1; d[i].fill(0); for (k = 0; k < n[i + 1]; k++) { e = d[i + 1][k]; for (j = 0; j < n[i]; j++) { g[i][k * b + j] += e * ich.a[i][j]; d[i][j] += e * ich.w[i][k * b + j]; } g[i][k * b + b - 1] += e; } if (i) for (j = 0; j < n[i]; j++) d[i][j] *= 1 - ich.a[i][j] * ich.a[i][j]; }
      return f;
    }
    // ein Lernschritt: Stapel von [Eingang, richtiger Ausgang]
    ich.lerne = function (stapel, tempo, zerfall) {
      var f = 0, c = stapel.length, i, j, q, k1, k2; stapel.forEach(function (p) { f += zurueck(p[0], p[1]); }); ich.schritte++; k1 = 1 - Math.pow(0.9, ich.schritte); k2 = 1 - Math.pow(0.999, ich.schritte);
      for (i = 0; i < L; i++) for (j = 0; j < g[i].length; j++) { q = g[i][j] / c; g[i][j] = 0; m[i][j] = 0.9 * m[i][j] + 0.1 * q; v[i][j] = 0.999 * v[i][j] + 0.001 * q * q; ich.w[i][j] -= tempo * (m[i][j] / k1 / (Math.sqrt(v[i][j] / k2) + 1e-8) + (zerfall || 0) * ich.w[i][j]); }
      return f / c;
    };
    ich.bestes = function (x) { var o = ich.rechne(x), b = 0, k; for (k = 1; k < o.length; k++) if (o[k] > o[b]) b = k; return b; };
    ich.probe = function (x, y) { zurueck(x, y); var max = 0, i, j, t, p, q; for (i = 0; i < L; i++) for (j = 0; j < g[i].length; j++) { t = ich.w[i][j]; ich.w[i][j] = t + 0.01; p = -Math.log(ich.rechne(x)[y]); ich.w[i][j] = t - 0.01; q = -Math.log(ich.rechne(x)[y]); ich.w[i][j] = t; max = Math.max(max, Math.abs((p - q) / 0.02 - g[i][j])); g[i][j] = 0; } return max; };
    return ich;
  }
  if (typeof module !== "undefined") module.exports = Netz; else wurzel.CaelumNetz = Netz;
})(this);
