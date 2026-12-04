// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 04.12.2026 – Projekt „Statuslicht“ (CaelumFlash Strang 2) auf /labor/mikrocomputer/:
// Schaubild (Weg vom PC zur LED), Funktion (Befehl der Brücke, Vorführung), Farbtabelle, Anleitung und To-dos.
// Freigabe Kenny 04.12.2026 („Integration mit Anleitung, Farbtabelle und To-dos“; „inkl. visueller Erklärung und Funktion“), GB-8 offen.
//
// Alles hier ist eine Vorschau im Browser, nicht das echte Board. Am Board geprüft 04.12.2026: Flashen, UART, Farben
// (Rot IO18, Grün IO19, Blau IO17, aktiv-high); 05.12.2026: WLAN, /status und /farbe übers Netz.
// 05.12.2026 (Wunsch Kenny): Knöpfe „WLAN aktivieren“ und „Brücke starten“ kopieren den Befehl (labor-befehle.js).
// Quelle: CaelumFlash statuslicht/bruecke/statuslicht_bruecke.py (LICHTER: r, g, b, Muster, Tempo) und statuslicht/README.md.
// Wer dort etwas ändert, ändert es auch hier.
(function () {
  'use strict';
  function T(t) { return t; }   // markiert sichtbare Texte für die Übersetzungsprüfung (fehlend.mjs)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function code(t) { var c = el('code', null, t); c.setAttribute('translate', 'no'); return c; }
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Vorrang von oben nach unten: der erste Zustand, der zutrifft, gewinnt.
  // rgb/muster/tempo = genau das, was die Brücke ans Board schickt; farbe = Anzeige im Browser (heller als die echte LED).
  // quelle: welcher Eingang am PC den Zustand auslöst (pandora, gans, fehlt = Herzschlag fehlt, keine = nichts los)
  var LICHTER = [
    { rgb: [255, 0, 0], muster: 'blinken', tempo: 500, quelle: 'fehlt', farbe: '#ff2a1a', zeigen: 'blinken-schnell',
      zustand: T('Keine Daten vom PC'), name: T('Rot'), art: T('blinkt schnell') },
    { rgb: [255, 0, 0], muster: 'pulsieren', tempo: 2000, quelle: 'pandora', farbe: '#ff2a1a', zeigen: 'pulsieren-langsam',
      zustand: T('Pandora meldet sich nicht mehr'), name: T('Rot'), art: T('pulsiert langsam') },
    { rgb: [255, 40, 0], muster: 'blinken', tempo: 1000, quelle: 'pandora', farbe: '#ff6a14', zeigen: 'blinken',
      zustand: T('Sicherung lässt sich nicht öffnen'), name: T('Rot-Orange'), art: T('blinkt') },
    { rgb: [0, 255, 0], muster: 'blinken', tempo: 600, quelle: 'pandora', farbe: '#2ee86a', zeigen: 'blinken',
      zustand: T('Sicherung gerade fertig'), name: T('Grün'), art: T('blinkt') },
    { rgb: [180, 0, 255], muster: 'pulsieren', tempo: 1200, quelle: 'gans', farbe: '#b04dff', zeigen: 'pulsieren',
      zustand: T('KI meldet „fertig“'), name: T('Violett'), art: T('pulsiert') },
    { rgb: [0, 80, 255], muster: 'pulsieren', tempo: 2000, quelle: 'pandora', farbe: '#2f7dff', zeigen: 'pulsieren-langsam',
      zustand: T('Ein Auftrag läuft'), name: T('Blau'), art: T('pulsiert langsam') },
    { rgb: [255, 160, 0], muster: 'an', tempo: 0, quelle: 'pandora', farbe: '#ffc21a', zeigen: 'an',
      zustand: T('Letzte Sicherung ist zu alt'), name: T('Gelb'), art: T('leuchtet') },
    { rgb: [0, 60, 0], muster: 'an', tempo: 0, quelle: 'keine', farbe: '#2ee86a', zeigen: 'schwach',
      zustand: T('Alles ruhig'), name: T('Grün, schwach'), art: T('leuchtet') }
  ];
  var SCHRITTE = [
    [T('WLAN-Daten eingeben und das Board-Programm bauen: Knopf „WLAN aktivieren“. Nur 2,4-GHz-Netze, Passwort 8 bis 63 Zeichen.'), null],
    [T('Board in den Download-Modus bringen und in der Zentrale flashen.'), null],
    [T('Das Board meldet sich im WLAN mit seinem Namen:'), 'caelum-statuslicht.local'],
    [T('Brücke am PC starten: Knopf „Brücke starten“.'), null]
  ];
  // Befehle zum Kopieren: Pfade und Board-Name setzt der Besucher selbst ein (bleiben im Browser)
  var BEFEHLE = {
    board: 'bw15-statuslicht',
    felder: { ordner: true, board: 'caelum-statuslicht.local' },
    knoepfe: [
      { text: T('WLAN aktivieren'), vorlage: 'powershell -ExecutionPolicy Bypass -File "{ordner}\\statuslicht\\wlan-einrichten.ps1"',
        hinweis: T('Kopiert. In PowerShell einfügen, Enter drücken und WLAN-Name und Passwort selbst eintippen.') },
      { text: T('WLAN testen'), vorlage: 'powershell -ExecutionPolicy Bypass -File "{ordner}\\statuslicht\\wlan-testen.ps1"' },
      { text: T('Brücke starten'), vorlage: 'python "{ordner}\\statuslicht\\bruecke\\statuslicht_bruecke.py" --board {board}' }
    ]
  };
  var HAKEN = ['○', '✓'];
  var TODOS = [
    [true, T('Board-Programm baut unter Linux')],
    [true, T('Brücke läuft im Testmodus, 8 Prüfungen ohne Board bestanden')],
    [true, T('Schaubild, Farbtabelle und Vorführung auf dieser Seite')],
    [true, T('Am Board geprüft: Flashen, UART-Befehle und alle drei Farben')],
    [true, T('Am Board geprüft: WLAN, /status und /farbe übers Netz')],
    [true, T('Pins IO17 bis IO19: Statuslicht und „Tafel mit Display“ bleiben getrennte Programme')],
    [false, T('Name im Netz (caelum-statuslicht.local) am Board prüfen')],
    [false, T('Brücke dauerhaft am PC starten')]
  ];

  function befehl(l) {   // genau wie statuslicht_bruecke.py (urlencode: r, g, b, muster, tempo)
    return 'GET /farbe?r=' + l.rgb[0] + '&g=' + l.rgb[1] + '&b=' + l.rgb[2] + '&muster=' + l.muster + '&tempo=' + l.tempo;
  }

  function station(cls, titel, text) {
    var s = el('div', 'sl-station ' + cls);
    s.appendChild(el('b', null, titel));
    if (text) s.appendChild(el('small', null, text));
    return s;
  }
  function pfeil(text) {
    var p = el('div', 'sl-pfeil');
    p.setAttribute('aria-hidden', 'true');
    var bahn = el('span', 'sl-bahn'); bahn.appendChild(el('i', 'sl-paket')); p.appendChild(bahn);
    p.appendChild(el('small', null, text));
    return p;
  }

  function mount(platz) {
    platz.id = 'statuslicht'; platz.classList.add('statuslicht');
    platz.setAttribute('aria-labelledby', 'statuslicht-titel');

    var kopf = el('div', 'flash-kopf'), kt = el('div', 'flash-kopf-text');
    var pk = window.CaelumPikto && window.CaelumPikto('licht'); if (pk) kt.appendChild(pk);
    var h = el('h2', null, 'Statuslicht'); h.id = 'statuslicht-titel'; kt.appendChild(h);
    kopf.appendChild(kt);
    kopf.appendChild(el('span', 'sl-marke', T('Farben und WLAN am Board geprüft')));
    platz.appendChild(kopf);
    platz.appendChild(el('p', 'lead', T('Die RGB-LED des BW15 zeigt, was die Caelum-Programme am PC gerade tun. Eine kleine Brücke am PC liest nur Zustände und schickt die passende Farbe übers WLAN ans Board.')));

    // ---- Schaubild: Weg vom PC zur LED ----
    var schau = el('figure', 'sl-schaubild');
    schau.appendChild(el('figcaption', null, T('So kommt die Farbe auf das Board')));
    var weg = el('div', 'sl-weg');
    var quellen = el('div', 'sl-quellen');
    var qPandora = station('sl-q-pandora', 'Pandora', T('schreibt jede Minute einen Herzschlag'));
    var qGans = station('sl-q-gans', 'Good Goose', T('merkt sich, wann eine KI fertig ist'));
    quellen.appendChild(el('span', 'sl-ort', T('Am PC')));
    quellen.appendChild(qPandora); quellen.appendChild(qGans);
    weg.appendChild(quellen);
    weg.appendChild(pfeil(T('liest')));
    var sBruecke = station('sl-s-bruecke', T('Brücke'), T('wählt die Farbe nach Vorrang'));
    weg.appendChild(sBruecke);
    weg.appendChild(pfeil(T('WLAN')));
    var sBoard = station('sl-s-board', 'BW15', T('Rot IO18 · Grün IO19 · Blau IO17'));
    weg.appendChild(sBoard);
    weg.appendChild(pfeil('PWM'));
    var sLed = el('div', 'sl-station sl-s-led');
    var led = el('div', 'sl-led'); led.setAttribute('aria-hidden', 'true');
    var ledText = el('b', 'sl-led-text');
    sLed.appendChild(led); sLed.appendChild(ledText);
    weg.appendChild(sLed);
    schau.appendChild(weg);

    var bef = el('div', 'sl-befehl');
    bef.appendChild(el('span', null, T('Das schickt die Brücke ans Board:')));
    var befCode = code(''); bef.appendChild(befCode);
    schau.appendChild(bef);

    var steuer = el('div', 'sl-steuer');
    var spiel = el('button', 'sl-spiel', T('Alle Zustände vorführen')); spiel.type = 'button';
    spiel.setAttribute('aria-pressed', 'false');
    steuer.appendChild(spiel);
    steuer.appendChild(el('span', 'flash-hinweis', T('Vorschau im Browser, nicht das echte Board.')));
    schau.appendChild(steuer);
    platz.appendChild(schau);

    // ---- Farbtabelle (Zeile wählen = Schaubild zeigt diesen Zustand) ----
    var tafelBox = el('div', 'sl-tafel-box');
    tafelBox.appendChild(el('h3', null, T('Farbtabelle')));
    var tab = el('table', 'flash-wege-tafel sl-tafel'), kz = el('tr');
    [T('Zustand'), T('Farbe'), T('Muster')].forEach(function (t) { kz.appendChild(el('th', null, t)); });
    tab.appendChild(kz);
    var zeilen = [];
    LICHTER.forEach(function (l, i) {
      var tr = el('tr'), z = el('td'), knopf = el('button', 'sl-wahl', l.zustand);
      knopf.type = 'button'; knopf.setAttribute('aria-pressed', 'false');
      knopf.addEventListener('click', function () { stopp(); zeige(i); });
      z.appendChild(knopf); tr.appendChild(z);
      var f = el('td'), punkt = el('span', 'sl-punkt'); punkt.style.setProperty('--sl', l.farbe);
      f.appendChild(punkt); f.appendChild(document.createTextNode(l.name)); tr.appendChild(f);
      tr.appendChild(el('td', null, l.art));
      tab.appendChild(tr); zeilen.push(knopf);
    });
    tafelBox.appendChild(tab);
    tafelBox.appendChild(el('p', 'flash-hinweis', T('Von oben nach unten: Der erste Zustand, der zutrifft, bestimmt die Farbe.')));
    platz.appendChild(tafelBox);

    function zeige(i) {
      var l = LICHTER[i];
      platz.style.setProperty('--sl', l.farbe);
      led.className = 'sl-led sl-' + l.zeigen;
      ledText.textContent = l.zustand;
      befCode.textContent = befehl(l);
      qPandora.classList.toggle('aktiv', l.quelle === 'pandora');
      qPandora.classList.toggle('fehlt', l.quelle === 'fehlt');
      qGans.classList.toggle('aktiv', l.quelle === 'gans');
      zeilen.forEach(function (k, j) { k.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      // Farbpunkt neu losschicken (Animation von vorn)
      weg.classList.remove('laeuft'); void weg.offsetWidth; weg.classList.add('laeuft');
    }

    var uhr = null, nr = 0;
    function stopp() { if (uhr) { clearInterval(uhr); uhr = null; } spiel.setAttribute('aria-pressed', 'false'); }
    spiel.addEventListener('click', function () {
      if (uhr) { stopp(); return; }
      spiel.setAttribute('aria-pressed', 'true');
      nr = 0; zeige(nr);
      uhr = setInterval(function () { nr = (nr + 1) % LICHTER.length; zeige(nr); }, ruhig ? 4000 : 3200);
    });
    zeige(LICHTER.length - 1);

    // ---- Anleitung + To-dos ----
    var unten = el('div', 'sl-unten');
    var an = el('div', 'sl-anleitung');
    an.appendChild(el('h3', null, T('So geht es')));
    var ol = el('ol');
    SCHRITTE.forEach(function (s) { var li = el('li', null, s[0]); if (s[1]) { li.appendChild(document.createTextNode(' ')); li.appendChild(code(s[1])); } ol.appendChild(li); });
    an.appendChild(ol);
    if (window.CaelumBefehle) an.appendChild(window.CaelumBefehle.box(BEFEHLE));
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
