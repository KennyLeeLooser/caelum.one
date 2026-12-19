// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/vault/ – Aufbau der Vault-Stufen (Schaubild) und Volumen-Rahmen 500 GB → 1 TB → 2 TB.
// Nur allgemeine Rollen (Master, Vault Laptop, Vault Home, Rechner 1–3), keine Gerätenamen, Seriennummern, Adressen oder Pfade (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 18.12.2026 – Auftrag Kenny 18.12.2026 „auf caelum.one unter Vault und Abgleich separat zeigen“;
// Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }

  // Knoten des Schaubilds: x, y (Mitte), Breite, Titel, Untertitel, Erklärung
  var KNOTEN = [
    { x: 230, y: 46, b: 200, art: 'master', t: T('Master'), u: T('Server im Dauerbetrieb'),
      e: T('Ganz oben liegt der Master auf dem Server. Er sammelt alles von allen Rechnern und läuft ohne Pause. Niemand arbeitet direkt darauf – er empfängt nur.') },
    { x: 140, y: 160, b: 180, art: 'vault', t: T('Vault Laptop'), u: T('Vorstufe zum Master'),
      e: T('Der Vault der Laptops fasst zusammen und sichert doppelt: Zwei Laptops gleichen sich gegenseitig ab und geben den Stand an den Master weiter.') },
    { x: 380, y: 160, b: 180, art: 'vault', t: T('Vault Home'), u: T('Der erste Rechner'),
      e: T('Home ist der erste Rechner und hat Extras, die die anderen nicht haben. Sein Vault ist gleichwertig: Beide Vaults tragen denselben Projektstand, egal welcher gerade steckt.') },
    { x: 140, y: 274, b: 112, art: 'rechner', t: T('Rechner 1'), u: T('empfängt nur'),
      e: T('Die Arbeitsrechner 1 bis 3 sind im Vault enthalten. Sie empfangen den Stand nur und schicken nichts zurück in den Vault.') },
    { x: 260, y: 274, b: 112, art: 'rechner', t: T('Rechner 2'), u: T('empfängt nur'),
      e: T('Die Arbeitsrechner 1 bis 3 sind im Vault enthalten. Sie empfangen den Stand nur und schicken nichts zurück in den Vault.') },
    { x: 380, y: 274, b: 112, art: 'rechner', t: T('Rechner 3'), u: T('empfängt nur'),
      e: T('Die Arbeitsrechner 1 bis 3 sind im Vault enthalten. Sie empfangen den Stand nur und schicken nichts zurück in den Vault.') },
    { x: 455, y: 46, b: 146, art: 'lager', t: T('Lager ausser Haus'), u: T('verschlüsselt'),
      e: T('Eine dritte Kopie liegt verschlüsselt in der Cloud. Sie ist nur Lager: Ohne den Schlüssel, der nie dorthin kommt, kann sie niemand lesen.') }
  ];
  // Verbindungen: von, nach, Art (hoch = gibt Stand weiter, ab = empfängt, quer = gleichen sich ab)
  var WEGE = [[1, 0, 'hoch'], [2, 0, 'hoch'], [1, 2, 'quer'], [1, 3, 'ab'], [1, 4, 'ab'], [1, 5, 'ab'], [0, 6, 'lager']];

  // Volumen-Rahmen
  var STUFEN = [
    { gb: 500, t: T('Stufe 1'), w: T('jetzt'), trag: T('Server-Stick und Vault-Sticks') },
    { gb: 1000, t: T('Stufe 2'), w: T('ab etwa 80 % von Stufe 1'), trag: T('1-TB-Stick am Server') },
    { gb: 2000, t: T('Stufe 3'), w: T('später'), trag: T('Cloud oder eigener Server') }
  ];
  var TEILE = [
    [T('Master'), 150, '#7FA3D6'], [T('Home'), 75, '#C9A54B'], [T('Laptops'), 75, '#6BAF73'],
    [T('Rechner 1–3'), 30, '#A58BF5'], [T('Server und Linux'), 70, '#4FB3C4'], [T('Reserve'), 100, 'reserve']
  ];

  function schaubild(sektion) {
    var box = el('div', 'vt');
    box.appendChild(el('h2', null, T('Vom Rechner bis zum Master')));
    box.appendChild(el('p', 'vt-hinweis', T('Die Projektdaten fliessen von unten nach oben zusammen. Tippe auf eine Stufe, um zu sehen, was sie tut.')));
    var karte = el('div', 'vt-karte');
    var bild = el('div', 'vt-bild'), info = el('div', 'vt-info');
    karte.appendChild(bild); karte.appendChild(info);
    box.appendChild(karte);
    var legende = el('p', 'vt-legende');
    [['hoch', T('gibt Stand weiter')], ['quer', T('gleichen sich ab')], ['ab', T('empfängt nur')], ['lager', T('verschlüsselte Kopie')]].forEach(function (l) {
      var s = el('span', 'vt-leg ' + l[0]); s.appendChild(el('i')); s.appendChild(document.createTextNode(l[1])); legende.appendChild(s);
    });
    box.appendChild(legende);
    sektion.appendChild(box);

    var wahl = 0;
    function baue() {
      bild.textContent = '';
      var svg = sv('svg', { viewBox: '0 0 540 320', role: 'img', 'aria-label': T('Schaubild: Rechner, zwei Vaults und Master') }, bild);
      WEGE.forEach(function (w) {
        var a = KNOTEN[w[0]], b = KNOTEN[w[1]];
        var hell = wahl === w[0] || wahl === w[1];
        var y1 = a.y, y2 = b.y;
        if (w[2] !== 'quer' && w[2] !== 'lager') { y1 = a.y > b.y ? a.y - 22 : a.y + 22; y2 = a.y > b.y ? b.y + 22 : b.y - 22; }
        var x1 = a.x, x2 = b.x;
        if (w[2] === 'quer' || w[2] === 'lager') { x1 = a.x + a.b / 2; x2 = b.x - b.b / 2; }
        sv('line', { x1: x1, y1: y1, x2: x2, y2: y2, 'class': 'vt-weg ' + w[2] + wenn(!hell, ' leise') }, svg);
      });
      KNOTEN.forEach(function (k, i) {
        var g = sv('g', { 'class': 'vt-knoten ' + k.art + wenn(wahl === i, ' an'), tabindex: 0, role: 'button', 'aria-label': k.t }, svg);
        sv('rect', { x: k.x - k.b / 2, y: k.y - 22, width: k.b, height: 44, rx: 12 }, g);
        var t1 = sv('text', { x: k.x, y: k.y - 3, 'text-anchor': 'middle', 'class': 'vt-t' }, g); t1.textContent = k.t;
        var t2 = sv('text', { x: k.x, y: k.y + 13, 'text-anchor': 'middle', 'class': 'vt-u' }, g); t2.textContent = k.u;
        var waehle = function () { wahl = i; baue(); };
        g.addEventListener('click', waehle);
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(); } });
      });
      info.textContent = '';
      var k = KNOTEN[wahl];
      info.appendChild(el('h3', null, k.t));
      info.appendChild(el('p', 'vt-u2', k.u));
      info.appendChild(el('p', null, k.e));
    }
    document.addEventListener('caelum-sprache', baue);
    baue();
  }

  function rahmen(sektion) {
    var box = el('div', 'vt vt-rahmen');
    box.appendChild(el('h2', null, T('Volumen-Rahmen: 500 GB, 1 TB, 2 TB')));
    box.appendChild(el('p', 'vt-hinweis', T('Gezählt wird nur, was es einmal gibt. Doppeltes und alles, was sich neu erzeugen lässt, zählt nicht und kommt nicht auf die Sticks.')));

    var stufen = el('div', 'vt-stufen');
    var teile = el('div', 'vt-teile');
    var text = el('p', 'vt-klein');
    box.appendChild(stufen); box.appendChild(teile); box.appendChild(text);
    sektion.appendChild(box);

    var wahl = 0;
    function baue() {
      stufen.textContent = '';
      STUFEN.forEach(function (s, i) {
        var b = el('button', 'vt-stufe' + wenn(i === wahl, ' an') + wenn(i < wahl, ' voll'));
        b.type = 'button';
        var balken = el('span', 'vt-saeule'); balken.style.setProperty('--h', (s.gb / 2000 * 100) + '%');
        b.appendChild(balken);
        b.appendChild(el('b', null, s.gb >= 1000 ? (s.gb / 1000) + ' TB' : s.gb + ' GB'));
        b.appendChild(el('span', 'vt-stufe-t', s.t + ' · ' + s.w));
        b.appendChild(el('span', 'vt-stufe-u', s.trag));
        b.addEventListener('click', function () { wahl = i; baue(); });
        stufen.appendChild(b);
      });
      teile.textContent = '';
      var ges = STUFEN[wahl].gb;
      var leiste = el('div', 'vt-leiste');
      TEILE.forEach(function (t) {
        var s = el('span', 'vt-teil' + wenn(t[2] === 'reserve', ' reserve'));
        s.style.width = (t[1] / ges * 100) + '%';
        if (t[2] !== 'reserve') s.style.background = t[2];
        s.title = t[0] + ': ' + t[1] + ' GB';
        leiste.appendChild(s);
      });
      if (ges > 500) { var frei = el('span', 'vt-teil frei'); frei.style.width = ((ges - 500) / ges * 100) + '%'; frei.title = T('Platz für Wachstum'); leiste.appendChild(frei); }
      var mark = el('span', 'vt-mark'); mark.style.left = (400 / ges * 100) + '%'; mark.title = T('80 % von Stufe 1: Zeit für die nächste Stufe');
      leiste.appendChild(mark);
      teile.appendChild(leiste);
      var leg = el('div', 'vt-teil-leg');
      TEILE.forEach(function (t) {
        var s = el('span'); var i = el('i', wenn(t[2] === 'reserve', 'reserve')); if (t[2] !== 'reserve') i.style.background = t[2];
        s.appendChild(i); s.appendChild(document.createTextNode(t[0] + ' ' + t[1] + ' GB')); leg.appendChild(s);
      });
      if (ges > 500) { var s2 = el('span'); s2.appendChild(el('i', 'frei')); s2.appendChild(document.createTextNode(T('Platz für Wachstum') + ' ' + (ges - 500) + ' GB')); leg.appendChild(s2); }
      teile.appendChild(leg);
      text.textContent = T('Die Aufteilung gilt für Stufe 1. Bei etwa 80 % (Strich) kommt die nächste Stufe dazu. Die Cloud dient nur als verschlüsseltes Lager ausser Haus.');
    }
    document.addEventListener('caelum-sprache', baue);
    baue();
  }

  function mount(sektion) { schaubild(sektion); rahmen(sektion); }

  // Modul gleich unter den Kopf (wie Rechnernetz)
  function nachOben() {
    var s = document.querySelector('section[data-modul="vault"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).vault = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'vault' }));
})();
