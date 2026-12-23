// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Pi-Relais-Leitstand: Schaubild, was der Raspberry Pi schaltet (Relais × Rechner × Kanal), für /labor/linux/raspberry-pi/ und /labor/server/.
// Nur allgemeine Rollen (Server, Arbeitsplatz 1 …), keine Gerätenamen, Adressen, Ports, Benutzer oder Pfade (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 23.12.2026 – Auftrag Kenny 23.12.2026 „diese funktionen auf caelum.one unter server und raspberry Pi schön einbinden“;
// Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }

  // Rechner als Rollen. Der Pi steht links, die übrigen rechts.
  var RECHNER = [
    { id: 'srv', name: T('Server'), art: T('Linux') },
    { id: 'a1', name: T('Arbeitsplatz 1'), art: T('Windows') },
    { id: 'a2', name: T('Arbeitsplatz 2'), art: T('Windows') },
    { id: 'a3', name: T('Arbeitsplatz 3'), art: T('Windows') },
    { id: 'r1', name: T('Rechenknoten 1'), art: T('Windows') },
    { id: 'r2', name: T('Rechenknoten 2'), art: T('Windows') },
    { id: 'r3', name: T('Rechenknoten 3'), art: T('Windows') }
  ];
  var ALLE = ['srv', 'a1', 'a2', 'a3', 'r1', 'r2', 'r3'], PCS = ['a1', 'a2', 'a3', 'r1', 'r2', 'r3'];

  var KANAL = {
    ssh: { name: T('SSH'), farbe: '#7FA3D6', text: T('Der Pi meldet sich mit seinem Schlüssel am Rechner an und führt dort einen festen Befehl aus. Ein Passwort gibt es nicht.') },
    lokal: { name: T('Auf dem Pi'), farbe: '#6BAF73', text: T('Der Befehl läuft auf dem Pi selbst, ohne Verbindung zu einem anderen Rechner.') },
    wol: { name: T('Wecken'), farbe: '#C9A54B', text: T('Ein kleines Netzpaket weckt einen ausgeschalteten Rechner (Wake-on-LAN). Dafür muss der Rechner nicht laufen.') },
    gpio: { name: T('Stift am Pi'), farbe: '#D97757', text: T('Ein Stift der Stiftleiste schaltet ein Relaismodul, das parallel zum Einschaltknopf des Rechners hängt.') }
  };

  var RELAIS = [
    { id: 'herz', name: T('Herzschlag'), kanal: 'ssh', ziel: ALLE, akt: [T('Start'), T('Stopp'), T('Abfragen')],
      text: T('Ein kleiner Zeitplan auf jedem Rechner meldet regelmäßig: Ich lebe. Fehlt die Meldung, sieht man es sofort.') },
    { id: 'sync', name: T('Dateiabgleich'), kanal: 'ssh', ziel: ALLE, akt: [T('Start'), T('Stopp'), T('Abfragen')],
      text: T('Syncthing gleicht gemeinsame Ordner zwischen den Rechnern ab. Der Pi startet und stoppt den Dienst und zeigt, ob er läuft.') },
    { id: 'spiegel', name: T('Repo-Spiegel'), kanal: 'ssh', ziel: PCS, akt: [T('Start'), T('Abfragen')],
      text: T('Holt den neuesten Stand unserer Projekte auf jeden Arbeitsrechner. Nur wenn dort nichts Eigenes offen ist; überschrieben wird nie etwas.') },
    { id: 'zugang', name: T('SSH zum Server'), kanal: 'ssh', ziel: PCS, akt: [T('Start'), T('Abfragen')],
      text: T('Prüft, ob jeder Arbeitsrechner selbst per Schlüssel auf den Server kommt, und richtet den Zugang auf Wunsch ein.') },
    { id: 'spiel', name: T('Spielserver'), kanal: 'ssh', ziel: ['srv'], akt: [T('Start'), T('Stopp'), T('Abfragen')],
      text: T('Der Server für unser Online-Spiel läuft in einem Container. Der Pi startet, stoppt und überwacht ihn.') },
    { id: 'stream', name: T('Bildschirm streamen'), kanal: 'ssh', ziel: ['srv'], akt: [T('Start'), T('Stopp'), T('Abfragen')],
      text: T('Sunshine überträgt den Bildschirm des Servers auf einen anderen Rechner, zum Spielen und Prüfen aus der Ferne.') },
    { id: 'mini', name: T('Mini-Server'), kanal: 'lokal', ziel: ['pi'], akt: [T('Abfragen')],
      text: T('Zeigt, ob die Grundausrüstung des Pi in Ordnung ist: Firewall, Schutz gegen Anmeldeversuche, Updates, Sicherung.') },
    { id: 'tunnel', name: T('Tunnel nach außen'), kanal: 'lokal', ziel: ['pi'], akt: [T('Start'), T('Stopp'), T('Abfragen')],
      text: T('Macht den Spielserver öffentlich erreichbar, ohne dass am Router ein Port geöffnet wird. Der Pi baut die Verbindung selbst nach außen auf.') },
    { id: 'wecken', name: T('Server wecken'), kanal: 'wol', ziel: ['srv'], akt: [T('Start')],
      text: T('Schaltet den Server über das Netz ein, wenn er aus ist.') },
    { id: 'knopf', name: T('Einschaltknopf'), kanal: 'gpio', ziel: ['srv'], akt: [T('Kurz drücken'), T('Lang drücken')], gesperrt: true,
      text: T('Drückt den Einschaltknopf des Servers über ein Relais am Pi, auch wenn Wecken nicht mehr hilft. Noch gesperrt: Erst wird verdrahtet und mit dem Messgerät geprüft.') }
  ];

  var SICHER = [
    [T('Befehle nur auf dem Pi'), T('Die Seite schickt nur Kennungen: welcher Rechner, welches Relais, welche Aktion. Was wirklich ausgeführt wird, steht allein in einer Datei auf dem Pi.')],
    [T('Nur im privaten Netz'), T('Die Statusseite des Pi ist nur in unserem privaten Netz erreichbar, nie aus dem Internet.')],
    [T('Nur mit Schlüssel'), T('Der Pi meldet sich überall mit Schlüssel an, nie mit Passwort. Ändert sich der Schlüssel eines Rechners, schaltet er nichts und meldet es.')],
    [T('Stifte gesperrt'), T('Hardware-Relais bleiben gesperrt, bis sie verdrahtet und gemessen sind. Netzspannung schaltet der Pi nie direkt.')]
  ];

  function mount(sektion) {
    var box = el('div', 'pr');
    box.id = 'pi-relais';
    box.appendChild(el('h2', null, T('Was der Pi schaltet')));
    box.appendChild(el('p', 'pr-hinweis', T('Der Pi ist der Leitstand für unsere Rechner. Jedes Relais ist eine Aufgabe, die er auf einem oder mehreren Rechnern starten, stoppen oder abfragen kann. Wähle ein Relais und sieh, wohin es wirkt.')));

    var liste = el('div', 'pr-liste'); liste.setAttribute('role', 'list');
    box.appendChild(liste);

    var karte = el('div', 'pr-karte');
    var bild = el('div', 'pr-bild'), info = el('div', 'pr-info');
    karte.appendChild(bild); karte.appendChild(info);
    box.appendChild(karte);

    var leg = el('div', 'pr-legende');
    Object.keys(KANAL).forEach(function (k) {
      var i = el('span', 'pr-leg'); var p = el('i'); p.style.background = KANAL[k].farbe; i.appendChild(p); i.appendChild(document.createTextNode(KANAL[k].name)); leg.appendChild(i);
    });
    box.appendChild(leg);

    // Schaubild: Pi links, Rechner rechts, Linien je Kanal
    var W = 560, H = 380, svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' }, bild);
    var titel = sv('title', {}, svg);
    var linien = sv('g', {}, svg), knoten = sv('g', {}, svg);
    var PI = { x: 92, y: H / 2 };
    var pos = {};
    RECHNER.forEach(function (r, i) { pos[r.id] = { x: 430, y: 34 + i * ((H - 68) / (RECHNER.length - 1)) }; });

    // Pi als Platine
    var gp = sv('g', { 'class': 'pr-pi' }, knoten);
    sv('rect', { x: PI.x - 62, y: PI.y - 46, width: 124, height: 92, rx: 10 }, gp);
    for (var s = 0; s < 10; s++) sv('circle', { cx: PI.x - 45 + s * 10, cy: PI.y - 36, r: 2.2, 'class': 'pr-stift' }, gp);
    sv('rect', { x: PI.x - 16, y: PI.y - 12, width: 32, height: 32, rx: 3, 'class': 'pr-chip' }, gp);
    var tp = sv('text', { x: PI.x, y: PI.y + 36, 'text-anchor': 'middle' }, gp); tp.textContent = T('Raspberry Pi');
    // „Auf dem Pi“: eckige Schlaufe unter der Platine (Kenny 23.12.2026: eckige Verbindungen wie überall auf caelum.one)
    var schleife = sv('path', { d: 'M ' + (PI.x - 30) + ' ' + (PI.y + 46) + ' V ' + (PI.y + 80) + ' H ' + (PI.x + 30) + ' V ' + (PI.y + 46), 'class': 'pr-linie pr-schleife' }, linien);

    var lin = {};
    RECHNER.forEach(function (r, i) {
      // Eckig: waagrecht aus dem Pi, senkrecht im eigenen Kanal, waagrecht in den Rechner. Die Kanäle sind so gestaffelt,
      // dass sich keine Linien kreuzen (oben biegt die oberste zuerst ab, unten die unterste).
      var p = pos[r.id], y0 = PI.y - 30 + i * 10, mitte = (RECHNER.length - 1) / 2;
      var kanal = 250 - Math.abs(i - mitte) * 26;
      var d = Math.abs(p.y - y0) < 1 ? 'M ' + (PI.x + 62) + ' ' + y0 + ' H ' + (p.x - 70)
        : 'M ' + (PI.x + 62) + ' ' + y0 + ' H ' + kanal + ' V ' + p.y + ' H ' + (p.x - 70);
      lin[r.id] = sv('path', { d: d, 'class': 'pr-linie' }, linien);
      var g = sv('g', { 'class': 'pr-pc' }, knoten);
      sv('rect', { x: p.x - 70, y: p.y - 18, width: 140, height: 36, rx: 9 }, g);
      var t1 = sv('text', { x: p.x - 58, y: p.y - 2 }, g); t1.textContent = r.name;
      var t2 = sv('text', { x: p.x - 58, y: p.y + 12, 'class': 'pr-klein' }, g); t2.textContent = r.art;
      var led = sv('circle', { cx: p.x + 56, cy: p.y, r: 5, 'class': 'pr-led' }, g);
      r.g = g; r.led = led;
    });

    var knoepfe = [], an = 0;
    RELAIS.forEach(function (rel, i) {
      var b = el('button', 'pr-relais' + wenn(rel.gesperrt, ' gesperrt'));
      b.type = 'button'; b.setAttribute('role', 'listitem');
      var p = el('i'); p.style.background = KANAL[rel.kanal].farbe; b.appendChild(p);
      b.appendChild(document.createTextNode(rel.name));
      if (rel.gesperrt) b.appendChild(el('span', 'pr-schloss', T('gesperrt')));
      b.addEventListener('click', function () { zeige(i); });
      liste.appendChild(b); knoepfe.push(b);
    });

    function zeige(i) {
      an = i; var rel = RELAIS[i], k = KANAL[rel.kanal];
      knoepfe.forEach(function (b, j) { b.classList.toggle('an', j === i); b.setAttribute('aria-pressed', String(j === i)); });
      var aufPi = rel.ziel.indexOf('pi') >= 0;
      RECHNER.forEach(function (r) {
        var ja = rel.ziel.indexOf(r.id) >= 0, l = lin[r.id];
        l.setAttribute('class', 'pr-linie' + wenn(ja, ' an') + wenn(ja && rel.gesperrt, ' zu'));
        l.style.stroke = ja ? k.farbe : '';
        r.g.setAttribute('class', 'pr-pc' + wenn(ja, ' an'));
        r.led.style.fill = ja ? k.farbe : '';
      });
      schleife.setAttribute('class', 'pr-linie pr-schleife' + wenn(aufPi, ' an'));
      schleife.style.stroke = aufPi ? k.farbe : '';
      titel.textContent = rel.name;

      info.textContent = '';
      var kopf = el('div', 'pr-info-kopf');
      kopf.appendChild(el('h3', null, rel.name));
      var chip = el('span', 'pr-chip-kanal', k.name); chip.style.borderColor = k.farbe; chip.style.color = k.farbe; kopf.appendChild(chip);
      info.appendChild(kopf);
      info.appendChild(el('p', null, rel.text));
      var wo = aufPi ? T('Wirkt auf dem Pi selbst.') : (rel.ziel.length === 1 ? T('Wirkt auf einem Rechner.') : T('Wirkt auf mehreren Rechnern, auf Wunsch auf allen zugleich.'));
      info.appendChild(el('p', 'pr-wo', wo));
      var akt = el('div', 'pr-akt');
      rel.akt.forEach(function (a) { akt.appendChild(el('span', 'pr-akt-knopf' + wenn(rel.gesperrt, ' zu'), a)); });
      info.appendChild(akt);
      info.appendChild(el('p', 'pr-klein-text', k.text));
      if (rel.gesperrt) info.appendChild(el('p', 'pr-warn', T('Gesperrt, bis verdrahtet und gemessen.')));
    }

    var sicher = el('div', 'pr-sicher');
    SICHER.forEach(function (p) { var d = el('div', 'pr-sicher-box'); d.appendChild(el('b', null, p[0])); d.appendChild(el('p', null, p[1])); sicher.appendChild(d); });
    box.appendChild(el('h3', 'pr-unter', T('Sicher, auch wenn man daneben klickt')));
    box.appendChild(sicher);
    box.appendChild(el('p', 'pr-fuss', T('Rechnernamen sind hier allgemeine Rollen. Das Schaubild zeigt den Aufbau, nicht den Zustand im Moment.')));

    sektion.appendChild(box);
    zeige(0);
  }

  (window.CaelumModul = window.CaelumModul || {}).pirelais = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'pirelais' }));
  // Statische Seiten (ohne bereich.js): Platzhalter mit data-pirelais selbst füllen
  function selbst() { var p = document.querySelector('[data-pirelais]'); if (p && !p.dataset.an) { p.dataset.an = '1'; mount(p); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', selbst); else selbst();
})();
