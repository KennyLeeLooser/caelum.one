// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/goose/ – Goose, unser KI-Assistent auf eigenen Rechnern: wer mit ihm spricht, was er lesen darf, Hauptmenü (geplant),
// Verbindungstest 19.12.2026. Rechner nur als „Online-PC 1, 2 …“ (Wunsch Kenny 20.12.2026), keine Gerätenamen, Adressen, Ports
// oder Pfade (AGENTS.md). KI-Beitrag (Claude, GB-7), 20.12.2026 – Auftrag Kenny „so veröffentlichen“; Freigabe Kenny (GB-8) 20.12.2026.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // Wer mit Goose spricht (Stand Verbindungstest 19.12.2026)
  var RECHNER = [
    { name: 'Online-PC 1', rolle: T('Goose, Sprachmodell und Grafikkarte'), st: 'kern' },
    { name: 'Online-PC 2', rolle: T('Server mit Unity-Werkbank'), st: 'ok' },
    { name: 'Online-PC 3', rolle: T('Arbeitsrechner'), st: 'ok' },
    { name: 'Online-PC 4', rolle: T('Arbeitsrechner'), st: 'ok' },
    { name: 'Online-PC 5', rolle: T('Arbeitsrechner'), st: 'ok' },
    { name: 'Online-PC 6 · 7', rolle: T('gerade offline'), st: 'aus' },
    { name: T('Handy'), rolle: T('per SSH und direkt zum Modell'), st: 'ok' },
    { name: T('Desktop-Gans'), rolle: T('geplant: meldet „Auftrag fertig“ und „wartet auf dein Ja“'), st: 'plan' }
  ];
  var LESEN = [
    [T('Firmenwissen'), T('Alle Notizen, Regeln und Skripte der Firma – nur lesen.'), 'ok'],
    [T('Projektkarte'), T('Wo im Projekt was liegt. Prüfung: 10 von 10 Fragen richtig.'), 'ok'],
    ['Unity', T('12 Lesewerkzeuge im Editor. Zwei Wege: Online-PC 2, als Ersatz Online-PC 1.'), 'ok'],
    [T('Apps und Render'), T('Programme abfragen, Bilder rendern nur mit Freigabe.'), 'ok'],
    [T('Szenen bauen'), T('Nächste Stufen: Plan, Szenen, Tests, Lernen – wie ein Spiel-Assistent.'), 'plan']
  ];
  var MENUE = [T('Aufträge'), T('Modelle'), T('Lernerfolge'), T('Spiele und Spark · später')];
  var TEST = [
    [T('Online-PC 3 → Online-PC 1: SSH, Goose, Leitstelle'), '✓ ✓ ✓', 'ok'],
    [T('Online-PC 4 und 5 → Online-PC 1: SSH, Goose'), '✓ ✓', 'ok'],
    [T('Online-PC 2 → Online-PC 1: SSH, Sprachmodell'), '✓ ✓', 'ok'],
    [T('Handy → Online-PC 1: SSH, Sprachmodell'), '✓ ✓', 'ok'],
    [T('Online-PC 1 → Online-PC 2 und 3'), '✓ ✓', 'ok'],
    ['Online-PC 6 · 7', T('offline'), 'aus'],
    [T('Desktop-Gans ↔ Goose'), T('noch kein Weg'), 'plan']
  ];

  function mount(sektion) {
    var box = el('div', 'goose');

    box.appendChild(el('h2', null, T('Wer mit Goose spricht')));
    box.appendChild(el('p', 'goose-hinweis', T('Jeder Rechner erreicht Goose über ein privates Netz. Goose selbst wohnt auf Online-PC 1, abgeschottet in einer Linux-Umgebung ohne Internet.')));
    var netz = el('div', 'goose-raster');
    RECHNER.forEach(function (r) {
      var k = el('div', 'goose-karte ' + r.st);
      k.appendChild(el('b', null, r.name));
      k.appendChild(el('span', null, r.rolle));
      netz.appendChild(k);
    });
    box.appendChild(netz);

    box.appendChild(el('h2', null, T('Was Goose lesen kann')));
    box.appendChild(el('p', 'goose-hinweis', T('Goose greift nie direkt zu. Jedes Werkzeug läuft über eine Brücke mit Positivliste, die nur Lesendes durchlässt.')));
    var lesen = el('div', 'goose-raster');
    LESEN.forEach(function (l) {
      var k = el('div', 'goose-karte ' + l[2]);
      k.appendChild(el('b', null, l[0]));
      k.appendChild(el('span', null, l[1]));
      lesen.appendChild(k);
    });
    box.appendChild(lesen);

    box.appendChild(el('h2', null, T('Hauptmenü der Leitstelle (geplant)')));
    var menue = el('div', 'goose-menue');
    MENUE.forEach(function (m, i) { var s = el('span', null, m); s.classList.toggle('spaeter', i === 3); menue.appendChild(s); });
    box.appendChild(menue);
    box.appendChild(el('p', 'goose-hinweis', T('Die Lernerfolge füllt ein Prüfstand: Feste Fragen und echte Aufträge laufen regelmässig mit jedem Modell. Jede Runde wird eine Zeile im Lernbuch – Modell, richtig von gesamt, Nachbesserungen, Zeit.')));

    box.appendChild(el('h2', null, T('Verbindungstest vom 19.12.2026')));
    var tab = el('table', 'goose-tabelle');
    TEST.forEach(function (z) {
      var tr = el('tr', z[2]);
      tr.appendChild(el('td', null, z[0]));
      tr.appendChild(el('td', null, z[1]));
      tab.appendChild(tr);
    });
    box.appendChild(tab);

    sektion.appendChild(box);
  }

  (window.CaelumModul = window.CaelumModul || {}).goose = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'goose' }));
})();
