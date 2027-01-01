/* Copyright © 2027 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   Lernkern für /labor/lernen/: Q-Lernen mit einer Tabelle. Kein neuronales Netz, keine Anfrage ins Internet, gleich im Browser und im Test.
   KI-Beitrag (Claude, GB-7), 01.01.2027; Freigabe durch Kenny Looser (GB-8) offen. */
(function (wurzel) {
  "use strict";
  var ZUG = [[0, -1], [1, 0], [0, 1], [-1, 0]];                       // hoch, rechts, runter, links
  var LOHN = { ziel: 1, schritt: -0.01, stoss: -0.05 }, LERNEN = 0.5, WEITSICHT = 0.98, HOECHSTENS = 400, PROBEN = 20;

  function Lernkern(welt, saat) {
    var B = welt.spalten, H = welt.zeilen, frei = [], z = saat || 7;
    var offen = function (x, y) { return x >= 0 && y >= 0 && x < B && y < H && welt.karte[y][x] === "."; };
    function wurf() { z |= 0; z = z + 0x6D2B79F5 | 0; var t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    for (var y = 0; y < H; y++) for (var x = 0; x < B; x++) if (offen(x, y)) frei.push(y * B + x);
    var ich = { B: B, H: H, frei: frei, offen: offen, fahrten: 0, schritte: 0, ziel: 0 };
    function zug(s, a) { var x = s % B + ZUG[a][0], y = (s / B | 0) + ZUG[a][1]; return offen(x, y) ? y * B + x : -1; }
    function beste(s) { var q = ich.q, b = 0, i; for (i = 1; i < 4; i++) if (q[s * 4 + i] > q[s * 4 + b]) b = i; return b; }
    function wertVon(s) { return ich.q[s * 4 + beste(s)]; }
    // Kürzester Weg zum Ziel für jede Zelle: der Massstab, den das Fahrzeug nie zu sehen bekommt
    function messlatte() { var w = new Int32Array(B * H).fill(-1), r = [ich.ziel], i, a, n; w[ich.ziel] = 0; for (i = 0; i < r.length; i++) for (a = 0; a < 4; a++) { n = zug(r[i], a); if (n >= 0 && w[n] < 0) { w[n] = w[r[i]] + 1; r.push(n); } } ich.kuerzest = w; }
    ich.vergessen = function () { ich.q = new Float64Array(B * H * 4); ich.fahrten = 0; ich.schritte = 0; ich.letzte = []; };
    ich.zielSetzen = function (s) { ich.ziel = s; messlatte(); ich.proben = ich.probenfest.filter(function (p) { return p !== s; }); };
    // Das Ziel liegt nie auf einem Prüfstart, sonst fehlte dort die Prüfung
    ich.naechsteFreie = function (x, y) { var b = frei[0], d = Infinity; frei.forEach(function (s) { if (ich.istProbe[s]) return; var e = Math.pow(s % B - x, 2) + Math.pow((s / B | 0) - y, 2); if (e < d) { d = e; b = s; } }); return b; };
    // Eine Übungsfahrt: Start irgendwo, aber nie auf einem Prüfstart
    ich.fahrt = function () {
      var q = ich.q, s, t = 0, a, n, lohn, i, weg = [], neugier = Math.max(0.05, 0.5 * Math.pow(0.998, ich.fahrten));
      do s = frei[wurf() * frei.length | 0]; while (s === ich.ziel || ich.istProbe[s]);
      while (s !== ich.ziel && t++ < HOECHSTENS) {
        weg.push(s); a = wurf() < neugier ? wurf() * 4 | 0 : beste(s); n = zug(s, a); i = s * 4 + a;
        if (n < 0) { lohn = LOHN.stoss; n = s; } else lohn = n === ich.ziel ? LOHN.ziel : LOHN.schritt;
        q[i] += LERNEN * (lohn + (n === ich.ziel ? 0 : WEITSICHT * wertVon(n)) - q[i]); s = n;
      }
      weg.push(s); ich.letzte = weg; ich.fahrten++; ich.schritte += weg.length - 1; return s === ich.ziel;
    };
    // Prüfung ohne Neugier und ohne Lernen: kommt es an, und wie viel länger ist der Weg als der kürzeste?
    ich.weg = function (s) { var w = [s], t = 0, n; while (s !== ich.ziel && t++ < HOECHSTENS) { n = zug(s, beste(s)); if (n < 0) return null; s = n; w.push(s); } return s === ich.ziel ? w : null; };
    ich.pruefen = function () { var an = 0, lang = 0, kurz = 0; ich.proben.forEach(function (p) { var w = ich.weg(p); if (w) { an++; lang += w.length - 1; kurz += ich.kuerzest[p]; } }); return { an: an, von: ich.proben.length, umweg: an ? lang / kurz - 1 : null }; };
    ich.wertVon = wertVon; ich.beste = beste; ich.istProbe = {}; ich.probenfest = [];
    while (ich.probenfest.length < PROBEN) { var p = frei[wurf() * frei.length | 0]; if (!ich.istProbe[p]) { ich.istProbe[p] = true; ich.probenfest.push(p); } }
    ich.vergessen(); ich.zielSetzen(ich.naechsteFreie(33, 5)); return ich;
  }
  if (typeof module !== "undefined") module.exports = Lernkern; else wurzel.CaelumLernkern = Lernkern;
})(this);
