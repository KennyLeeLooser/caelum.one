// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 04.12.2026 – Projekt „Statuslicht“ (CaelumFlash Strang 2) auf /labor/mikrocomputer/:
// Farbtabelle, Anleitung und To-dos. Freigabe Kenny 04.12.2026 („Integration mit Anleitung, Farbtabelle und To-dos“), GB-8 offen.
//
// Die LED hier ist eine Vorschau im Browser, nicht das echte Board. Am Board ist noch nichts geprüft – das steht sichtbar dabei.
// Quelle der Farben: CaelumFlash statuslicht/README.md (Tabelle LICHTER). Wer dort etwas ändert, ändert es auch hier.
(function () {
  'use strict';
  function T(t) { return t; }   // markiert sichtbare Texte für die Übersetzungsprüfung (fehlend.mjs)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function code(t) { var c = el('code', null, t); c.setAttribute('translate', 'no'); return c; }

  // Vorrang von oben nach unten: der erste Zustand, der zutrifft, gewinnt
  var LICHTER = [
    { farbe: '#ff2a1a', muster: 'blinken-schnell', zustand: T('Keine Daten vom PC'), name: T('Rot'), art: T('blinkt schnell') },
    { farbe: '#ff2a1a', muster: 'pulsieren-langsam', zustand: T('Pandora meldet sich nicht mehr'), name: T('Rot'), art: T('pulsiert langsam') },
    { farbe: '#ff6a14', muster: 'blinken', zustand: T('Sicherung lässt sich nicht öffnen'), name: T('Rot-Orange'), art: T('blinkt') },
    { farbe: '#2ee86a', muster: 'blinken', zustand: T('Sicherung gerade fertig'), name: T('Grün'), art: T('blinkt') },
    { farbe: '#b04dff', muster: 'pulsieren', zustand: T('KI meldet „fertig“'), name: T('Violett'), art: T('pulsiert') },
    { farbe: '#2f7dff', muster: 'pulsieren-langsam', zustand: T('Ein Auftrag läuft'), name: T('Blau'), art: T('pulsiert langsam') },
    { farbe: '#ffd21a', muster: 'an', zustand: T('Letzte Sicherung ist zu alt'), name: T('Gelb'), art: T('leuchtet') },
    { farbe: '#2ee86a', muster: 'schwach', zustand: T('Alles ruhig'), name: T('Grün, schwach'), art: T('leuchtet') }
  ];
  var SCHRITTE = [
    [T('Board-Programm bauen und im Download-Modus flashen.'), null],
    [T('Das Board meldet sich im WLAN und nennt seine Adresse über den UART.'), null],
    [T('Brücke am PC zuerst ohne Board starten, im Testmodus:'), 'statuslicht_bruecke.py --test'],
    [T('Dann mit der Adresse des Boards:'), 'statuslicht_bruecke.py --board <IP>']
  ];
  var HAKEN = ['○', '✓'];
  var TODOS = [
    [true, T('Board-Programm baut unter Linux')],
    [true, T('Brücke läuft im Testmodus, 8 Prüfungen ohne Board bestanden')],
    [false, T('Am Board prüfen: Flashen, Polung der LED, WLAN')],
    [false, T('Pins IO17 bis IO19 mit dem Projekt „Tafel mit Display“ abstimmen')],
    [false, T('Brücke dauerhaft am PC starten, erst nach dem Test am Board')]
  ];

  function mount(platz) {
    platz.id = 'statuslicht'; platz.classList.add('statuslicht');
    platz.setAttribute('aria-labelledby', 'statuslicht-titel');

    var kopf = el('div', 'flash-kopf'), kt = el('div', 'flash-kopf-text');
    var pk = window.CaelumPikto && window.CaelumPikto('licht'); if (pk) kt.appendChild(pk);
    var h = el('h2', null, 'Statuslicht'); h.id = 'statuslicht-titel'; kt.appendChild(h);
    kopf.appendChild(kt);
    kopf.appendChild(el('span', 'sl-marke', T('Noch nicht am Board geprüft')));
    platz.appendChild(kopf);
    platz.appendChild(el('p', 'lead', T('Die RGB-LED des BW15 zeigt, was die Caelum-Programme am PC gerade tun. Eine kleine Brücke am PC liest nur Zustände und schickt die passende Farbe übers WLAN ans Board.')));

    // ---- Vorschau-LED + Farbtabelle (Zeile wählen = LED zeigt Farbe und Muster) ----
    var buehne = el('div', 'sl-buehne');
    var ledBox = el('div', 'sl-led-box'), led = el('div', 'sl-led');
    led.setAttribute('aria-hidden', 'true');   // die Farbe steht als Text darunter und in der Tafel
    ledBox.appendChild(led);
    var ledText = el('p', 'sl-led-text');
    ledBox.appendChild(ledText);
    ledBox.appendChild(el('p', 'flash-hinweis', T('Vorschau im Browser, nicht das echte Board.')));
    buehne.appendChild(ledBox);

    var tafelBox = el('div', 'sl-tafel-box');
    tafelBox.appendChild(el('h3', null, T('Farbtabelle')));
    var tab = el('table', 'flash-wege-tafel sl-tafel'), kz = el('tr');
    [T('Zustand'), T('Farbe'), T('Muster')].forEach(function (t) { kz.appendChild(el('th', null, t)); });
    tab.appendChild(kz);
    var zeilen = [];
    LICHTER.forEach(function (l, i) {
      var tr = el('tr'), z = el('td'), knopf = el('button', 'sl-wahl', l.zustand);
      knopf.type = 'button'; knopf.setAttribute('aria-pressed', 'false');
      knopf.addEventListener('click', function () { zeige(i); });
      z.appendChild(knopf); tr.appendChild(z);
      var f = el('td'), punkt = el('span', 'sl-punkt'); punkt.style.setProperty('--sl', l.farbe);
      f.appendChild(punkt); f.appendChild(document.createTextNode(l.name)); tr.appendChild(f);
      tr.appendChild(el('td', null, l.art));
      tab.appendChild(tr); zeilen.push(knopf);
    });
    tafelBox.appendChild(tab);
    tafelBox.appendChild(el('p', 'flash-hinweis', T('Von oben nach unten: Der erste Zustand, der zutrifft, bestimmt die Farbe.')));
    buehne.appendChild(tafelBox);
    platz.appendChild(buehne);

    function zeige(i) {
      var l = LICHTER[i];
      led.style.setProperty('--sl', l.farbe);
      led.className = 'sl-led sl-' + l.muster;
      ledText.textContent = l.zustand;
      zeilen.forEach(function (k, j) { k.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    }
    zeige(LICHTER.length - 1);

    // ---- Anleitung + To-dos ----
    var unten = el('div', 'sl-unten');
    var an = el('div', 'sl-anleitung');
    an.appendChild(el('h3', null, T('So geht es')));
    var ol = el('ol');
    SCHRITTE.forEach(function (s) { var li = el('li', null, s[0]); if (s[1]) { li.appendChild(document.createTextNode(' ')); li.appendChild(code(s[1])); } ol.appendChild(li); });
    an.appendChild(ol);
    an.appendChild(el('p', 'flash-hinweis', T('Die Brücke liest nur. Sie ändert nichts am PC und an den Programmen.')));
    unten.appendChild(an);

    var td = el('div', 'sl-todos');
    td.appendChild(el('h3', null, T('Stand und To-dos')));
    var ul = el('ul');
    TODOS.forEach(function (t) {
      var li = el('li'); li.classList.toggle('offen', !t[0]);
      li.appendChild(el('span', 'sl-haken', HAKEN[t[0] ? 1 : 0]));
      li.appendChild(el('span', null, t[1]));
      ul.appendChild(li);
    });
    td.appendChild(ul);
    unten.appendChild(td);
    platz.appendChild(unten);
  }

  (window.CaelumModul = window.CaelumModul || {}).statuslicht = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'statuslicht' }));
})();
