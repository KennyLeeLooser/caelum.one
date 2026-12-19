// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /pandora/sticks/ – Drei Sticks, zwei Standorte: Rollen, Inhalt, Regel 3-2-1 und die Abläufe A/B/C zum Verschieben.
// Öffentlich und entschärft: keine Geräte- oder Stick-Namen, Kennungen, Adressen, Benutzernamen, Laufwerksbuchstaben,
// Pfade, Namen von Geheimnisdateien, Ausschlusslisten (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 19.12.2026 – Auftrag Kenny 18.12.2026 „Webseite caelum.one“ (unter Kunden – Pandora);
// Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  function kl(ja, k) { return ja ? ' ' + k : ''; }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var NS = 'http://www.w3.org/2000/svg';
  function sv(tag, at) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); return n; }

  // Knoten: Titel, Unterzeile, Art, x, y, Breite, Erklärung
  var KNOTEN = [
    [T('Master-Stick'), T('am Server, läuft immer'), 'master', 200, 116, 220,
      T('Die oberste Stelle. Der Master-Stick muss immer den vollen Master tragen – das ist das A und O. Er bekommt nur dazu, es wird dort nichts überschrieben oder gelöscht.')],
    [T('Arbeits-Stick'), T('am Laptop'), 'vault', 200, 196, 220,
      T('Der Stick für jeden Tag. Hier läuft einmal pro Woche die verschlüsselte Sicherung, und von hier bekommen die Arbeitsrechner ihren Stand.')],
    [T('Zweit-Stick'), T('zuhause, anderer Ort'), 'vault', 200, 276, 220,
      T('Die zweite Kopie an einem anderen Ort, mit demselben Projektstand wie der Arbeits-Stick. Fällt ein Ort aus, ist der andere noch da.')],
    [T('Arbeitsrechner'), T('nur empfangen'), '', 200, 356, 220,
      T('Die Rechner im Team holen sich den Stand vom Arbeits-Stick. Sie empfangen nur und schreiben nie zurück.')],
    [T('Ausser Haus'), T('Cloud, nächste Stufe'), 'lager', 200, 36, 220,
      T('Die dritte Kopie liegt verschlüsselt in der Cloud, weit weg von beiden Standorten. Nach dem ersten Hochladen gehen nur noch Änderungen hinüber.')]
  ];
  // Wege: von, nach, Art, Pfad – nur waagrecht und senkrecht, Felder übereinander (Kenny 19.12.2026)
  var WEGE = [[1, 0, 'hoch', 'M200 170 V142'], [1, 2, 'quer', 'M200 222 V250'], [1, 3, 'ab', 'M90 196 H50 V356 H90'], [0, 4, 'lager', 'M200 90 V62']];

  // Inhalt: Was, Master, Arbeits, Zweit
  var INHALT = [
    [T('Projektdaten (Master), rund 465 000 Dateien, 103 GB'), true, true, true],
    [T('Verschlüsselte Sicherung'), false, true, true],
    [T('Pandora-Vaults'), false, true, true],
    [T('Installer und Projekte der Spiel-Engine'), false, true, true],
    [T('Privates'), false, false, T('nur im eigenen Ordner')]
  ];
  var NIE = [
    [T('Neu Erzeugbares'), T('Zwischendaten, Protokolle und Bau-Ordner entstehen beim nächsten Öffnen von selbst neu.')],
    [T('KI-Modelle'), T('Sie sind gross und lassen sich jederzeit wieder herunterladen.')],
    [T('Geheimnisse'), T('Passwörter, Wiederherstellungscodes und Schlüssel werden beim Kopieren immer ausgeschlossen.')]
  ];

  var REGEL = [
    ['3', T('Kopien'), T('Master-Stick, Arbeits-Stick und Zweit-Stick'), true],
    ['2', T('Arten von Datenträgern'), T('Sticks und die Platte im Server'), true],
    ['1', T('ausser Haus'), T('die Cloud – wird gerade aufgebaut'), false]
  ];

  // Abläufe: Titel, Ort, Schritte, Fussnote
  var ABLAEUFE = [
    [T('Zweit-Stick abgleichen'), T('am Laptop'), [
      T('Arbeits-Stick abziehen – vorher prüfen, dass keine Sicherung läuft.'),
      T('Zweit-Stick einstecken. Die KI prüft den Namen des Sticks, nie den Laufwerksbuchstaben.'),
      T('Probelauf zuerst: Er nennt Dateien und GB. Weicht die Menge mehr als 10 % ab, wird nicht kopiert.'),
      T('Nur die genannten Projektordner kopieren, eine Richtung pro Lauf. Was gerade kopiert wurde, nie zurückholen.'),
      T('Gegenprobe: 0 offen.'),
      T('Muss etwas über die Systemplatte: holen, Stick tauschen, schreiben, prüfen, dann die Zwischenkopie löschen. Die Systemplatte behält immer mindestens 20 GB frei.'),
      T('Arbeits-Stick zurück an den Laptop, vor der nächsten Wochensicherung.')
    ], T('Am Laptop gibt es nur einen Platz für Sticks. Darum wird nacheinander gesteckt.')],
    [T('Master auf den Server bringen'), T('am Server'), [
      T('Arbeits-Stick am Laptop abziehen und am Server einstecken.'),
      T('Die KI prüft beide Namen, Quelle und Ziel, und macht einen Probelauf mit Dateizahl und Grösse.'),
      T('Nur hinzufügen: nichts überschreiben, nichts löschen, keine Geheimnisse.'),
      T('Gegenprobe Stick gegen Server: 0 offen. Die Dateizahl auf dem Server wird nachgezählt, nicht angenommen.'),
      T('Stick sauber aushängen und zurück an den Laptop.')
    ], T('Am 18.12.2026 dauerte das 22 Minuten für 103 GB.')],
    [T('Vor jedem Löschen einer Kopie'), T('überall'), [
      T('Nachzählen, dass der Master auf dem Server den Stand hat: Dateien und Bytes.'),
      T('Prüfen, wer den Ordner benutzt: geplante Aufgaben, Skripte, laufende Programme, Änderungen der letzten 30 Minuten.'),
      T('Dass etwas gesichert ist, heisst nicht, dass es ungebraucht ist.'),
      T('Gelöscht wird erst mit dem eigenen Ja eines Menschen. Was aufgebaut ist, bleibt.')
    ], T('Erst prüfen, dann löschen.')]
  ];

  function mount(sektion) {
    // 1. Aufbau
    var b1 = el('div', 'vt'); b1.id = 'rollen';
    b1.appendChild(el('h2', null, T('Wer welche Rolle hat')));
    b1.appendChild(el('p', 'vt-hinweis', T('Jeder Stick hat eine feste Rolle. Ein Stick wird immer an seinem Namen erkannt, nie am Laufwerksbuchstaben – stecken zwei, können sich die Buchstaben vertauschen. Tippe auf ein Feld.')));
    var karte = el('div', 'vt-karte');
    var bild = el('div', 'vt-bild');
    var info = el('div', 'vt-info');
    karte.appendChild(bild); karte.appendChild(info);
    b1.appendChild(karte);
    var leg = el('div', 'vt-legende');
    [['hoch', T('nur hinzufügen')], ['quer', T('Abgleich, je Richtung einzeln')], ['ab', T('nur empfangen')], ['lager', T('ausser Haus')]].forEach(function (l) {
      var s = el('span', 'vt-leg ' + l[0]); s.appendChild(el('i')); s.appendChild(document.createTextNode(l[1])); leg.appendChild(s);
    });
    b1.appendChild(leg);
    sektion.appendChild(b1);

    // 2. Inhalt
    var b2 = el('div', 'vt'); b2.id = 'inhalt';
    b2.appendChild(el('h2', null, T('Was auf jedem Stick liegt')));
    b2.appendChild(el('p', 'vt-hinweis', T('Auf jedem Stick tragen die Ordner dieselben Namen. Privates liegt nie zwischen Projektdaten.')));
    var tb = el('div', 'ab-tabelle-box');
    b2.appendChild(tb);
    b2.appendChild(el('h3', 'sk-h3', T('Was nie auf einen Stick gehört')));
    var nie = el('div', 'ab-fehler');
    b2.appendChild(nie);
    sektion.appendChild(b2);

    // 3. Regel 3-2-1
    var b3 = el('div', 'vt'); b3.id = 'regel';
    b3.appendChild(el('h2', null, T('Die Regel 3-2-1')));
    var regel = el('div', 'sk-regel');
    b3.appendChild(regel);
    sektion.appendChild(b3);

    // 4. Abläufe
    var b4 = el('div', 'vt'); b4.id = 'ablaeufe';
    b4.appendChild(el('h2', null, T('Sticks verschieben, Schritt für Schritt')));
    b4.appendChild(el('p', 'vt-hinweis', T('Drei Abläufe, immer in derselben Reihenfolge: zählen, Probelauf, kopieren, Gegenprobe.')));
    var schalter = el('div', 'ab-schalter'); schalter.setAttribute('role', 'group'); schalter.setAttribute('aria-label', T('Ablauf wählen'));
    b4.appendChild(schalter);
    var ablauf = el('div', 'sk-ablauf');
    b4.appendChild(ablauf);
    sektion.appendChild(b4);

    var gewaehlt = 0, ab = 0;
    // Sprungziele aus den Grundsätzen: #ablauf-a, #ablauf-b, #ablauf-c wählen den Ablauf
    function ausAnker() {
      var m = /^#ablauf-([abc])$/.exec(location.hash);
      if (!m) return false;
      ab = 'abc'.indexOf(m[1]);
      return true;
    }
    function zeigeAnker() {
      if (ausAnker()) { baue(); b4.scrollIntoView(); }
    }
    window.addEventListener('hashchange', zeigeAnker);
    ausAnker();

    function zeichne() {
      bild.textContent = '';
      var svg = sv('svg', { viewBox: '0 0 400 390', role: 'img', 'aria-label': T('Drei Sticks, zwei Standorte') });
      WEGE.forEach(function (w) {
        var aktiv = gewaehlt === w[0] || gewaehlt === w[1];
        svg.appendChild(sv('path', { d: w[3], 'class': 'vt-weg ' + w[2] + kl(!aktiv, 'leise') }));
      });
      KNOTEN.forEach(function (k, i) {
        var g = sv('g', { 'class': 'vt-knoten ' + k[2] + (i === gewaehlt ? ' an' : ''), tabindex: '0', role: 'button', 'aria-label': k[0] });
        g.appendChild(sv('rect', { x: k[3] - k[5] / 2, y: k[4] - 26, width: k[5], height: 52, rx: 12 }));
        var t = sv('text', { x: k[3], y: k[4] - 3, 'text-anchor': 'middle', 'class': 'vt-t' }); t.textContent = k[0]; g.appendChild(t);
        var u = sv('text', { x: k[3], y: k[4] + 15, 'text-anchor': 'middle', 'class': 'vt-u' }); u.textContent = k[1]; g.appendChild(u);
        var w = function () { gewaehlt = i; baue(); };
        g.addEventListener('click', w);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); w(); } });
        svg.appendChild(g);
      });
      bild.appendChild(svg);
      info.textContent = '';
      var k = KNOTEN[gewaehlt];
      info.appendChild(el('h3', null, k[0]));
      info.appendChild(el('p', 'vt-u2', k[1]));
      info.appendChild(el('p', null, k[6]));
    }

    function baue() {
      zeichne();

      tb.textContent = '';
      var t = el('table', 'ab-tabelle sk-tabelle');
      var kopf = el('tr');
      [T('Inhalt'), T('Master-Stick'), T('Arbeits-Stick'), T('Zweit-Stick')].forEach(function (h) { kopf.appendChild(el('th', null, h)); });
      var th = el('thead'); th.appendChild(kopf); t.appendChild(th);
      var body = el('tbody');
      INHALT.forEach(function (z) {
        var tr = el('tr');
        tr.appendChild(el('td', null, z[0]));
        for (var i = 1; i < 4; i++) {
          var v = z[i];
          tr.appendChild(v === true ? el('td', 'sk-ja', '✓') : v === false ? el('td', 'ab-strich', '–') : el('td', 'sk-eigen', v));
        }
        body.appendChild(tr);
      });
      t.appendChild(body);
      tb.appendChild(t);

      nie.textContent = '';
      NIE.forEach(function (n) {
        var d = el('div');
        d.appendChild(el('h3', null, n[0]));
        d.appendChild(el('p', null, n[1]));
        nie.appendChild(d);
      });

      regel.textContent = '';
      REGEL.forEach(function (r) {
        var d = el('div', 'sk-ziffer' + kl(r[3], 'erfuellt'));
        d.appendChild(el('b', null, r[0]));
        d.appendChild(el('span', 'sk-z-t', r[1]));
        d.appendChild(el('span', 'sk-z-u', r[2]));
        d.appendChild(el('span', 'sk-z-s', r[3] ? T('erfüllt') : T('nächste Stufe')));
        regel.appendChild(d);
      });

      schalter.textContent = '';
      ABLAEUFE.forEach(function (a, i) {
        var bt = el('button', i === ab ? 'an' : '', String.fromCharCode(65 + i) + ' · ' + a[0]);
        bt.type = 'button';
        bt.setAttribute('aria-pressed', String(i === ab));
        bt.addEventListener('click', function () { ab = i; baue(); });
        schalter.appendChild(bt);
      });
      ablauf.textContent = '';
      ablauf.id = 'ablauf-' + 'abc'.charAt(ab);
      var a = ABLAEUFE[ab];
      var kopfA = el('div', 'sk-a-kopf');
      kopfA.appendChild(el('b', null, String.fromCharCode(65 + ab) + '. ' + a[0]));
      kopfA.appendChild(el('span', null, a[1]));
      ablauf.appendChild(kopfA);
      var ol = el('ol', 'sk-schritte');
      a[2].forEach(function (s) { ol.appendChild(el('li', null, s)); });
      ablauf.appendChild(ol);
      ablauf.appendChild(el('p', 'ab-lehre sk-fuss', a[3]));
    }

    document.addEventListener('caelum-sprache', baue);
    baue();
    // Sprung von einer anderen Seite (z. B. #inhalt): Ziel entsteht erst jetzt
    var ziel = location.hash && document.getElementById(location.hash.slice(1));
    if (ziel) ziel.scrollIntoView();
  }

  function nachOben() {
    var s = document.querySelector('section[data-modul="sticks"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).sticks = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'sticks' }));
})();
