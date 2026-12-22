// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/abgleich/ – Zwei Vault-Sticks auf einen Stand bringen: Unterschiede, Lehren und eigene Fehler (Stolpersteine 18.12.2026).
// Abstrakt: keine Seriennummern, Pfade, Adressen, Namen von Geheimnisdateien oder privaten Ordnern (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 18.12.2026 – Auftrag Kenny 18.12.2026 „Unterschiede in Stolpersteine nehmen … unter Vault und Abgleich separat zeigen“;
// Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }

  // Unterschiede: Thema, Stick Laptop, Stick Home, Lehre
  var THEMEN = [
    [T('Aufbau'), T('feste Projektordner'), T('alles in einem Sicherungsordner gemischt: Projekt, Musik, Privates'),
      T('Jeder Stick bekommt dieselben Ordnernamen. Privates liegt in einem eigenen Ordner, nie zwischen Projektdaten.')],
    [T('Pandora-Vault'), T('Live-Vault mit dem Stand der Laptops'), T('eigener Live-Vault mit eigenem Journal und Index'),
      T('Zwei Live-Vaults nie Datei für Datei mischen. Beide nebeneinander ablegen, zusammenführen darf nur Pandora selbst.')],
    [T('Sicherung'), T('verschlüsseltes Sicherungslager, rund 112 GB'), T('keine'),
      T('Zwei Sticks und die Cloud ergeben drei Kopien. Ein Sicherungslager darf zweimal liegen, aber immer dasselbe – nie zwei verschiedene mischen.')],
    [T('Doppelte'), '–', T('ein älterer Sicherungsstand, zu 90 % schon im Master'),
      T('Vor dem Kopieren nach Name und Grösse gegen den Master prüfen. Doppeltes zählt nicht gegen die 500 GB.')],
    [T('Neu erzeugbar'), '–', T('Zwischendaten der Spiel-Engine, gut 5 GB'),
      T('Zwischendaten, Protokolle und Bau-Ordner kommen nie auf den Vault – sie entstehen beim nächsten Öffnen neu.')],
    [T('Geheimnis'), T('eine Datei mit Wiederherstellungscodes'), '–',
      T('Vor jedem Abgleich die Dateinamen nach Geheimnissen absuchen und beim Kopieren ausschliessen. Über das Original entscheidet ein Mensch.')]
  ];

  // Ordner je Stick: Text, Art, Thema (Index in THEMEN), innen (eingerückt), weg (nachher nicht mehr da), klein
  var VORHER = {
    laptop: [
      { t: T('Master'), a: 'projekt', th: 0 },
      { t: T('Datei mit Wiederherstellungscodes'), a: 'geheim', th: 5, innen: true },
      { t: T('Home-Teil'), a: 'projekt', th: 0 },
      { t: T('Pandora-Vault'), a: 'vault', th: 1, k: T('Stand Laptops') },
      { t: T('Sicherungslager'), a: 'sicherung', th: 2, k: T('verschlüsselt') }
    ],
    home: [
      { t: T('Ein Sicherungsordner für alles'), a: 'projekt', th: 0 },
      { t: T('Projektdaten'), a: 'projekt', th: 0, innen: true },
      { t: T('Musik und Privates'), a: 'privat', th: 0, innen: true },
      { t: T('Älterer Sicherungsstand'), a: 'doppelt', th: 3, innen: true, k: T('90 % doppelt') },
      { t: T('Zwischendaten der Spiel-Engine'), a: 'neu', th: 4, innen: true, k: T('neu erzeugbar') },
      { t: T('Pandora-Vault'), a: 'vault', th: 1, k: T('Stand Home') },
      { t: T('Kein Sicherungslager'), a: 'sicherung', th: 2, weg: true }
    ]
  };
  var gleich = [
    { t: T('Master'), a: 'projekt', th: 0 },
    { t: T('Datei mit Wiederherstellungscodes'), a: 'geheim', th: 5, innen: true, weg: true, k: T('ausgeschlossen') },
    { t: T('Home-Teil'), a: 'projekt', th: 0 },
    { t: T('Pandora-Vault Laptops'), a: 'vault', th: 1, k: T('nebeneinander') },
    { t: T('Pandora-Vault Home'), a: 'vault', th: 1, k: T('nebeneinander') }
  ];
  var NACHHER = {
    laptop: gleich.concat([{ t: T('Sicherungslager'), a: 'sicherung', th: 2, k: T('verschlüsselt') }]),
    home: gleich.concat([
      { t: T('Sicherungslager'), a: 'sicherung', th: 2, k: T('dasselbe, folgt') },
      { t: T('Doppeltes und Neu-Erzeugbares'), a: 'doppelt', th: 3, weg: true, k: T('nicht kopiert') },
      { t: T('Privat'), a: 'privat', th: 0, k: T('eigener Ordner, getrennt') }
    ])
  };

  var FEHLER = [
    [T('Rückkopie füllte die Platte'), T('Nach dem Kopieren in die eine Richtung holte derselbe Lauf alles wieder zurück: über 100 GB, die Systemplatte stand auf 0 MB.'),
      T('Jede Richtung einzeln, nach jedem Schritt messen. Grosse Läufe brechen unter 20 GB frei von selbst ab.')],
    [T('Skript lief nicht'), T('Ein Gedankenstrich in einer Skriptdatei ohne Byte-Markierung brachte die ältere Windows PowerShell aus dem Tritt.'),
      T('Skripte mit UTF-8-Markierung (BOM) speichern und vor jedem Lauf auf Syntaxfehler prüfen.')],
    [T('Nur ein USB-Platz'), T('Am Laptop passte nur ein Stick. Der Stand des anderen musste dazwischen auf der Systemplatte liegen.'),
      T('Mit einem Adapterkabel stecken beide gleichzeitig, und es geht direkt von Stick zu Stick.')]
  ];

  function mount(sektion) {
    var box = el('div', 'vt');
    box.appendChild(el('h2', null, T('Vorher und nachher')));
    box.appendChild(el('p', 'vt-hinweis', T('Beide Vault-Sticks sollen gleichwertig sein: egal welcher steckt, beide funktionieren. So sahen sie vor dem Abgleich aus und so danach. Tippe auf einen Ordner für die Lehre dazu.')));
    var schalter = el('div', 'ab-schalter'); schalter.setAttribute('role', 'group'); schalter.setAttribute('aria-label', T('Vorher oder nachher'));
    var bV = el('button', null, T('Vorher')), bN = el('button', null, T('Nachher'));
    bV.type = bN.type = 'button';
    schalter.appendChild(bV); schalter.appendChild(bN);
    box.appendChild(schalter);
    var sticks = el('div', 'ab-sticks');
    box.appendChild(sticks);
    var lehre = el('div', 'ab-lehre');
    box.appendChild(lehre);
    sektion.appendChild(box);

    var tbox = el('div', 'vt');
    tbox.appendChild(el('h2', null, T('Sechs Unterschiede, sechs Lehren')));
    var tab = el('div', 'ab-tabelle-box');
    tbox.appendChild(tab);
    sektion.appendChild(tbox);

    var fbox = el('div', 'vt');
    fbox.appendChild(el('h2', null, T('Eigene Fehler beim Abgleich')));
    fbox.appendChild(el('p', 'vt-hinweis', T('Auch das gehört zu den Stolpersteinen: drei Fehler, die uns selbst passiert sind.')));
    var fehler = el('div', 'ab-fehler');
    fbox.appendChild(fehler);
    sektion.appendChild(fbox);

    var nachher = false, thema = 0;

    function stick(titel, unter, liste) {
      var s = el('div', 'ab-stick');
      s.appendChild(el('h3', null, titel));
      s.appendChild(el('p', null, unter));
      var ul = el('ul', 'ab-ordner');
      liste.forEach(function (o) {
        var li = el('li', 'ab-art-' + o.a + wenn(o.innen, ' innen') + wenn(o.weg, ' weg') + wenn(o.th === thema, ' an'));
        li.tabIndex = 0;
        li.appendChild(el('i'));
        li.appendChild(el('span', null, o.t));
        if (o.k) li.appendChild(el('small', null, o.k));
        var waehle = function () { thema = o.th; baue(); };
        li.addEventListener('click', waehle);
        li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(); } });
        ul.appendChild(li);
      });
      s.appendChild(ul);
      return s;
    }

    function baue() {
      bV.className = nachher ? '' : 'an'; bN.className = nachher ? 'an' : '';
      bV.setAttribute('aria-pressed', String(!nachher)); bN.setAttribute('aria-pressed', String(nachher));
      var d = nachher ? NACHHER : VORHER;
      sticks.textContent = '';
      sticks.appendChild(stick(T('Vault Laptop'), T('Stick 1 · 477 GB'), d.laptop));
      sticks.appendChild(stick(T('Vault Home'), T('Stick 2 · 477 GB'), d.home));
      lehre.textContent = '';
      lehre.appendChild(el('b', null, T('Lehre') + ' · ' + THEMEN[thema][0]));
      lehre.appendChild(el('p', null, THEMEN[thema][3]));

      tab.textContent = '';
      var t = el('table', 'ab-tabelle');
      var kopf = el('tr');
      [T('Unterschied'), T('Vault Laptop'), T('Vault Home'), T('Lehre')].forEach(function (h) { kopf.appendChild(el('th', null, h)); });
      var thead = el('thead'); thead.appendChild(kopf); t.appendChild(thead);
      var tb = el('tbody');
      THEMEN.forEach(function (z, i) {
        var tr = el('tr', wenn(i === thema, 'an'));
        z.forEach(function (w) { tr.appendChild(el('td', wenn(w === '–', 'ab-strich'), w)); });
        tr.addEventListener('click', function () { thema = i; baue(); });
        tb.appendChild(tr);
      });
      t.appendChild(tb);
      tab.appendChild(t);

      fehler.textContent = '';
      FEHLER.forEach(function (f) {
        var k = el('div');
        k.appendChild(el('h3', null, f[0]));
        k.appendChild(el('p', null, f[1]));
        k.appendChild(el('p', 'ab-l', f[2]));
        fehler.appendChild(k);
      });
    }
    bV.addEventListener('click', function () { nachher = false; baue(); });
    bN.addEventListener('click', function () { nachher = true; baue(); });
    document.addEventListener('caelum-sprache', baue);
    baue();
  }

  function nachOben() {
    var s = document.querySelector('section[data-modul="abgleich"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).abgleich = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'abgleich' }));
})();
