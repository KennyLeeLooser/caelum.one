// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/netz/ – Jeder Rechner erreicht jeden: Schaubild des SSH-Netzes, Ablauf und Prüfmatrix.
// Nur erfundene, allgemeine Rollen (Zentrale, Rechner A …), keine Gerätenamen, Adressen, Ports oder Pfade (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 10.12.2026 – Auftrag Kenny 10.12.2026 „Visualisierung auf caelum.one unter Labor“;
// Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }   // Klassen ohne Text-Ternär (sonst hält das Sprach-Prüfskript sie für Texte)
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }

  var BUCHSTABEN = 'ABCDEFGH';
  var SCHRITTE = [
    [T('Melden'), T('Jeder Rechner meldet seinen öffentlichen Schlüssel und seine Adresse im eigenen Netz. Der private Schlüssel bleibt immer auf dem Rechner.')],
    [T('Freigeben'), T('Ein Mensch an der Zentrale prüft die Liste und gibt sie frei. Die Zentrale unterschreibt sie digital.')],
    [T('Eintragen'), T('Jeder Rechner prüft die Unterschrift und hängt nur die freigegebenen Schlüssel an. Gelöscht wird nie etwas.')],
    [T('Prüfen'), T('Jeder Rechner versucht sich bei jedem anderen anzumelden. Das Ergebnis füllt die Matrix.')]
  ];
  // Beispielzustand der Matrix je Schritt: welche Verbindungen schon gehen
  var STAND = [0, 0, 0.55, 1];

  function mount(sektion) {
    var box = el('div', 'nz');
    box.appendChild(el('h2', null, T('Jeder Rechner erreicht jeden')));
    box.appendChild(el('p', 'nz-hinweis', T('Ein kleines Netz aus Arbeitsrechnern: Jeder soll jeden anderen sicher erreichen, in beide Richtungen. Wähle, wie viele Rechner dabei sind, und gehe die vier Schritte durch.')));

    var steuer = el('div', 'nz-steuer');
    var zahlTxt = el('span', 'nz-zahl');
    var minus = el('button', 'nz-knopf', '−'), plus = el('button', 'nz-knopf', '+');
    minus.type = plus.type = 'button';
    minus.setAttribute('aria-label', T('Ein Rechner weniger')); plus.setAttribute('aria-label', T('Ein Rechner mehr'));
    steuer.appendChild(minus); steuer.appendChild(zahlTxt); steuer.appendChild(plus);
    box.appendChild(steuer);

    var schritte = el('div', 'nz-schritte');
    box.appendChild(schritte);

    var karte = el('div', 'nz-karte');
    var bild = el('div', 'nz-bild'), matrix = el('div', 'nz-matrix');
    karte.appendChild(bild); karte.appendChild(matrix);
    box.appendChild(karte);
    var text = el('p', 'nz-text');
    box.appendChild(text);
    var rechnung = el('p', 'nz-klein');
    box.appendChild(rechnung);

    sektion.appendChild(box);

    var n = 6, schritt = 3, wahl = -1;

    function namen() {
      var l = [T('Zentrale')];
      for (var i = 1; i < n; i++) l.push(T('Rechner') + ' ' + BUCHSTABEN[i - 1]);
      return l;
    }
    function geht(a, b) {
      var anteil = STAND[schritt];
      if (anteil >= 1) return true;
      if (anteil <= 0) return false;
      return ((a * 7 + b * 3) % 10) / 10 < anteil;   // fester Beispielzustand, kein Zufall
    }

    function baueSchritte() {
      schritte.textContent = '';
      SCHRITTE.forEach(function (s, i) {
        var b = el('button', 'nz-schritt' + (i === schritt ? ' an' : ''));
        b.type = 'button';
        b.appendChild(el('b', null, (i + 1) + ' · ' + s[0]));
        b.addEventListener('click', function () { schritt = i; baue(); });
        schritte.appendChild(b);
      });
    }

    function baueBild(l) {
      bild.textContent = '';
      var g = 320, m = g / 2, r = 120;
      var svg = sv('svg', { viewBox: '0 0 ' + g + ' ' + g, role: 'group', 'aria-label': T('Schaubild: jeder Rechner mit jedem verbunden') }, bild);
      var p = l.map(function (_, i) { var w = -Math.PI / 2 + i * 2 * Math.PI / l.length; return [m + r * Math.cos(w), m + r * Math.sin(w)]; });
      for (var a = 0; a < l.length; a++) for (var b = a + 1; b < l.length; b++) {
        var ok = geht(a, b) && geht(b, a), halb = geht(a, b) || geht(b, a);
        var hell = wahl < 0 || wahl === a || wahl === b;
        var cls = 'nz-linie' + wenn(ok, ' ok') + wenn(!ok && halb, ' halb') + wenn(!hell, ' leise');
        sv('line', { x1: p[a][0], y1: p[a][1], x2: p[b][0], y2: p[b][1], 'class': cls }, svg);
      }
      if (schritt === 1) for (var z = 1; z < l.length; z++)
        sv('line', { x1: p[0][0], y1: p[0][1], x2: p[z][0], y2: p[z][1], 'class': 'nz-linie liste' }, svg);
      l.forEach(function (name, i) {
        var k = sv('g', { 'class': 'nz-punkt' + wenn(i === 0, ' zentrale') + wenn(wahl === i, ' an'), tabindex: 0, role: 'button', 'aria-label': name }, svg);
        sv('circle', { cx: p[i][0], cy: p[i][1], r: i === 0 ? 20 : 16 }, k);
        var t = sv('text', { x: p[i][0], y: p[i][1] + 4, 'text-anchor': 'middle' }, k);
        t.textContent = i === 0 ? 'Z' : BUCHSTABEN[i - 1];
        var waehle = function () { wahl = wahl === i ? -1 : i; baue(); };
        k.addEventListener('click', waehle);
        k.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(); } });
      });
    }

    function baueMatrix(l) {
      matrix.textContent = '';
      var t = el('table', 'nz-tabelle');
      var cap = el('caption', null, T('Prüfmatrix: Zeile meldet sich an bei Spalte'));
      t.appendChild(cap);
      var kopf = el('tr');
      kopf.appendChild(el('td', null, ''));
      l.forEach(function (_, i) { kopf.appendChild(el('th', null, i === 0 ? 'Z' : BUCHSTABEN[i - 1])); });
      t.appendChild(kopf);
      l.forEach(function (_, a) {
        var tr = el('tr' , wahl === a ? 'an' : null);
        tr.appendChild(el('th', null, a === 0 ? 'Z' : BUCHSTABEN[a - 1]));
        l.forEach(function (_, b) {
          if (a === b) { tr.appendChild(el('td', 'nz-selbst', '—')); return; }
          var ok = geht(a, b);
          var td = el('td', wenn(ok, 'nz-ok') + wenn(!ok, 'nz-offen'), ok ? '✓' : '·');
          td.title = ok ? T('erreicht') : T('noch offen');
          tr.appendChild(td);
        });
        t.appendChild(tr);
      });
      matrix.appendChild(t);
    }

    function baue() {
      if (wahl >= n) wahl = -1;
      var l = namen();
      zahlTxt.textContent = n + ' ' + T('Rechner');
      minus.disabled = n <= 2; plus.disabled = n >= 9;
      baueSchritte(); baueBild(l); baueMatrix(l);
      text.textContent = SCHRITTE[schritt][1];
      var wege = n * (n - 1), ok = 0;
      for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) if (a !== b && geht(a, b)) ok++;
      rechnung.textContent = T('Verbindungen in beide Richtungen') + ': ' + wege + ' · ' + T('davon erreicht') + ': ' + ok
        + ' · ' + T('Ein neuer Rechner bringt') + ' ' + (2 * n) + ' ' + T('neue Wege dazu.');
    }

    minus.addEventListener('click', function () { if (n > 2) { n--; baue(); } });
    plus.addEventListener('click', function () { if (n < 9) { n++; baue(); } });
    document.addEventListener('caelum-sprache', baue);
    baue();
  }

  // Modul gleich unter den Kopf (wie Bussysteme)
  function nachOben() {
    var s = document.querySelector('section[data-modul="netz"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).netz = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'netz' }));
})();
