// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Spiel-Kunde auf /vision/ (Stufe K-R). KI-Beitrag (Claude, GB-7), 23.12.2026 – Auftrag Kenny Looser 23.12.2026
// („Webseite“ als erster Kunde). Entwurf, Freigabe durch Kenny Looser offen (GB-8).
// Spielt ein Spielfeld der Art `spiel`, Regel `raster/1`, aus einem Caelum-Code: Zeilen aus Zeichen
// (# Wand, . frei, S Start, Z Ziel, o Sammelstück). Die Prüfung ist dieselbe wie im Kern (Arten.cs): nur die Felder
// regel, titel, zeilen; 3 bis 48 Zeilen und Spalten; genau ein Start, mindestens ein Ziel, Ziel vom Start aus erreichbar.
// Ein Spiel ist Daten, nie ein Programm: Diese Datei kennt die Regel und zeichnet nur. Sie führt nichts aus dem Code aus,
// stellt keine Netzanfrage und speichert nichts. Der Titel aus dem Code wird nicht angezeigt (fremder Text).
(function () {
  'use strict';
  var MIN = 3, MAX = 48, REGEL = 'raster/1';

  function istObjekt(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

  // Ergebnis: { feld: [Zeilen], start: [x, y] } oder { fehler: 'regel' | 'form' | 'ziel' }
  function pruefen(nutz) {
    if (!istObjekt(nutz)) return { fehler: 'form' };
    var namen = Object.keys(nutz), i, y, x;
    for (i = 0; i < namen.length; i++) if (namen[i] !== 'regel' && namen[i] !== 'titel' && namen[i] !== 'zeilen') return { fehler: 'form' };
    if (typeof nutz.regel !== 'string') return { fehler: 'form' };
    if (nutz.regel !== REGEL) return { fehler: 'regel' };
    if (nutz.titel !== undefined && nutz.titel !== null &&
        (typeof nutz.titel !== 'string' || nutz.titel.length < 1 || nutz.titel.length > 40 || /[\u0000-\u001f\u007f-\u009f]/.test(nutz.titel))) return { fehler: 'form' };
    var z = nutz.zeilen;
    if (!Array.isArray(z) || z.length < MIN || z.length > MAX) return { fehler: 'form' };
    for (y = 0; y < z.length; y++) if (typeof z[y] !== 'string') return { fehler: 'form' };
    var b = z[0].length, start = null, ziele = 0;
    if (b < MIN || b > MAX) return { fehler: 'form' };
    for (y = 0; y < z.length; y++) {
      if (z[y].length !== b) return { fehler: 'form' };
      for (x = 0; x < b; x++) {
        var c = z[y].charAt(x);
        if (c === 'S') { if (start) return { fehler: 'form' }; start = [x, y]; }
        else if (c === 'Z') ziele++;
        else if (c !== '#' && c !== '.' && c !== 'o') return { fehler: 'form' };
      }
    }
    if (!start || ziele < 1) return { fehler: 'form' };
    // Breitensuche über freie Felder (oben, unten, links, rechts)
    var gesehen = {}, reihe = [start], erreicht = false;
    gesehen[start[0] + ',' + start[1]] = true;
    while (reihe.length && !erreicht) {
      var p = reihe.shift(), nachbarn = [[p[0], p[1] - 1], [p[0], p[1] + 1], [p[0] - 1, p[1]], [p[0] + 1, p[1]]];
      for (i = 0; i < 4; i++) {
        var nx = nachbarn[i][0], ny = nachbarn[i][1], k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= b || ny >= z.length || gesehen[k]) continue;
        var f = z[ny].charAt(nx);
        if (f === '#') continue;
        if (f === 'Z') { erreicht = true; break; }
        gesehen[k] = true; reihe.push([nx, ny]);
      }
    }
    if (!erreicht) return { fehler: 'ziel' };
    return { feld: z.slice(), start: start };
  }

  function neu(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Baut das Spiel in `ort` (ein leeres Element). `gut` kommt aus pruefen().
  function zeige(ort, gut) {
    var feld = gut.feld, h = feld.length, b = feld[0].length;
    var px = Math.max(8, Math.min(28, Math.floor(672 / Math.max(b, h))));
    var farbe = getComputedStyle(document.documentElement);
    function f(name, ersatz) { return (farbe.getPropertyValue(name) || '').trim() || ersatz; }
    var F = { wand: f('--line', '#3D3D3A'), frei: f('--bg-deep', '#1F1E1D'), ziel: f('--sky', '#A58BF5'),
              punkt: f('--accent', '#D97757'), stueck: f('--text', '#E8E6E1') };

    var wrap = neu('div', 'spiel');
    wrap.appendChild(neu('p', null, 'Führe den Punkt zum Ziel: mit den Pfeiltasten oder den Knöpfen.'));
    var bild = neu('canvas', 'spiel-feld');
    bild.width = b * px; bild.height = h * px; bild.tabIndex = 0;
    bild.setAttribute('role', 'img'); bild.setAttribute('aria-label', 'Spielfeld');
    wrap.appendChild(bild);

    var stand = neu('p', 'spiel-stand');
    var zuegeWert = neu('code', 'wert code-fassung', '0'), stueckWert = neu('code', 'wert code-fassung', '0 / 0');
    stand.appendChild(neu('span', null, 'Züge:')); stand.appendChild(document.createTextNode(' ')); stand.appendChild(zuegeWert);
    stand.appendChild(document.createTextNode('  ·  '));
    stand.appendChild(neu('span', null, 'Sammelstücke:')); stand.appendChild(document.createTextNode(' ')); stand.appendChild(stueckWert);
    wrap.appendChild(stand);

    var fertig = neu('p', 'titel', 'Geschafft. Du bist am Ziel.');
    fertig.setAttribute('role', 'status'); fertig.hidden = true;
    wrap.appendChild(fertig);

    var kreuz = neu('div', 'spiel-kreuz');
    function knopf(zeichen, name, klasse, dx, dy) {
      var k = neu('button', 'knopf leer ' + klasse);
      k.type = 'button'; k.setAttribute('aria-label', name);
      k.appendChild(neu('span', 'code-fassung', zeichen));
      k.addEventListener('click', function () { zug(dx, dy); });
      kreuz.appendChild(k);
    }
    knopf('↑', 'Nach oben', 'oben', 0, -1);
    knopf('←', 'Nach links', 'links', -1, 0);
    knopf('↓', 'Nach unten', 'unten', 0, 1);
    knopf('→', 'Nach rechts', 'rechts', 1, 0);
    wrap.appendChild(kreuz);

    var nochmal = neu('button', 'knopf leer', 'Neu beginnen');
    nochmal.type = 'button';
    wrap.appendChild(nochmal);
    wrap.appendChild(neu('p', 'klein', 'Das Spiel läuft nur in diesem Fenster. Die Seite sendet nichts und speichert nichts.'));

    var x, y, zuege, stuecke, gesamt, am;
    function start() {
      x = gut.start[0]; y = gut.start[1]; zuege = 0; stuecke = {}; gesamt = 0; am = false;
      for (var j = 0; j < h; j++) for (var i = 0; i < b; i++) if (feld[j].charAt(i) === 'o') { stuecke[i + ',' + j] = true; gesamt++; }
      fertig.hidden = true; male();
    }
    function offen() { var n = 0; for (var k in stuecke) if (stuecke[k]) n++; return n; }
    function male() {
      var g = bild.getContext('2d');
      for (var j = 0; j < h; j++) for (var i = 0; i < b; i++) {
        var c = feld[j].charAt(i);
        g.fillStyle = c === '#' ? F.wand : F.frei; g.fillRect(i * px, j * px, px, px);
        if (c === 'Z') { g.fillStyle = F.ziel; g.fillRect(i * px + px * 0.2, j * px + px * 0.2, px * 0.6, px * 0.6); }
        else if (c === 'o' && stuecke[i + ',' + j]) { g.fillStyle = F.stueck; g.beginPath(); g.arc(i * px + px / 2, j * px + px / 2, px * 0.16, 0, 6.2832); g.fill(); }
      }
      g.fillStyle = F.punkt; g.beginPath(); g.arc(x * px + px / 2, y * px + px / 2, px * 0.34, 0, 6.2832); g.fill();
      zuegeWert.textContent = String(zuege);
      stueckWert.textContent = (gesamt - offen()) + ' / ' + gesamt;
    }
    function zug(dx, dy) {
      if (am) return;
      var nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= b || ny >= h || feld[ny].charAt(nx) === '#') return;
      x = nx; y = ny; zuege++;
      if (stuecke[x + ',' + y]) stuecke[x + ',' + y] = false;
      if (feld[y].charAt(x) === 'Z') { am = true; fertig.hidden = false; }
      male();
    }
    var TASTEN = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
    bild.addEventListener('keydown', function (e) {
      var t = TASTEN[e.key];
      if (!t || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault(); zug(t[0], t[1]);
    });
    nochmal.addEventListener('click', function () { start(); bild.focus(); });

    ort.appendChild(wrap);
    start();
  }

  window.CaelumSpiel = { pruefen: pruefen, zeige: zeige };
})();
