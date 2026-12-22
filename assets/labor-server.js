// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/server/ – Unsere Leitung: Weg ins Internet, Anbieter wählbar (statt fest Swisscom), Kacheln aus /leitung.json.
// /leitung.json schreibt Caelum Pandora (Leitung öffentlich, Felder E-LO-1…4, optional „anbieter“ E-AN-2) – fehlt sie oder ist sie
// ausgeschaltet, zeigt die Seite deutlich markierte Beispielwerte. Keine Adressen, Gerätenamen, Ports oder Pfade (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 17.12.2026 – Auftrag Kenny 17.12.2026 „Visualisierungen nutzen, statt Swisscom Netzanbieter wählen,
// auf caelum.one unter Server veröffentlichen“; Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }
  // Zusammengesetzte Zeile aus eigenen Textknoten: sprache.js übersetzt nur ganze Knoten („54“ + „Minuten“ getrennt)
  function teile(cls) { var s = el('span', cls); for (var i = 1; i < arguments.length; i++) s.appendChild(el('span', null, arguments[i])); return s; }
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }

  // Anbieter sind nur Namen: Messung, Kacheln und Auswertung bleiben gleich (E-AN-2 „ausser dem Namen ändert es nichts“)
  var ANBIETER = ['Vodafone', 'Swisscom', 'Sunrise', 'Salt'];
  var ZUSTAND = {
    gut: [T('Gut'), 'gut'],
    gestoert: [T('Gestört'), 'gestoert'],
    weg: [T('Kein Internet'), 'weg'],
    unbekannt: [T('Unbekannt'), 'unbekannt']
  };
  // Beispielwerte (deutlich markiert), solange keine echte /leitung.json freigegeben ist
  function beispiel() {
    var j = Date.now(), tag = 864e5;
    function iso(t) { return new Date(t).toISOString(); }
    return {
      oeffentlich: true, beispiel: true, stand: iso(j), zustand: 'gut', laufzeitMs: 48,
      verfuegbarkeit: { h24: 100, t7: 99.62, t30: 99.41 },
      ausfaelle: [
        { von: iso(j - 3.2 * tag), bis: iso(j - 3.2 * tag + 9 * 6e4), minuten: 9 },
        { von: iso(j - 11.6 * tag), bis: iso(j - 11.6 * tag + 41 * 6e4), minuten: 41 },
        { von: iso(j - 24.1 * tag), bis: iso(j - 24.1 * tag + 4 * 6e4), minuten: 4 }
      ]
    };
  }
  function zahl(x, stellen) {
    if (x == null || isNaN(x)) return '–';
    return Number(x).toLocaleString(document.documentElement.lang || 'de', { minimumFractionDigits: stellen, maximumFractionDigits: stellen });
  }
  function zeit(s) {
    var d = new Date(s);
    if (isNaN(d)) return '–';
    return d.toLocaleString(document.documentElement.lang || 'de', { dateStyle: 'medium', timeStyle: 'short' });
  }

  function mount(sektion) {
    var daten = null, wahl = '';
    var box = el('div', 'sv');
    sektion.appendChild(box);

    function weg(svgBox, name, zustand) {
      var namen = [T('Arbeitsrechner'), T('Zentrale'), T('Router'), name, T('Internet')];
      var b = 640, h = 120, rand = 90, schritt = (b - 2 * rand) / (namen.length - 1);
      var svg = sv('svg', { viewBox: '0 0 ' + b + ' ' + h, role: 'img', 'aria-label': T('Schaubild: Weg vom Büro ins Internet') }, svgBox);
      for (var i = 0; i < namen.length - 1; i++) {
        // bis zum Router ist das eigene Netz; ab dem Router zeigt die Linie den Zustand der Leitung
        var aussen = i >= 2;
        var cls = 'sv-linie' + wenn(!aussen, ' innen') + wenn(aussen, ' ' + zustand);
        sv('line', { x1: rand + i * schritt, y1: 56, x2: rand + (i + 1) * schritt, y2: 56, 'class': cls }, svg);
      }
      namen.forEach(function (n, i) {
        var g = sv('g', { 'class': 'sv-punkt' + wenn(i === 3, ' anbieter') + wenn(i === 1, ' zentrale') }, svg);
        sv('circle', { cx: rand + i * schritt, cy: 56, r: i === 3 ? 20 : 15 }, g);
        // Beschriftung abwechselnd unten/oben, damit lange Wörter in Handybreite nicht ineinanderlaufen
        var t = sv('text', { x: rand + i * schritt, y: i % 2 ? 22 : 104, 'text-anchor': 'middle' }, g);
        t.textContent = n;
      });
    }

    function kachel(raster, titel, wert, klein, kl) {
      var k = el('div', 'sv-kachel' + wenn(!!kl, ' ' + kl));
      k.appendChild(el('span', 'sv-k-titel', titel));
      k.appendChild(el('b', 'sv-k-wert', wert));
      if (typeof klein === 'string') k.appendChild(el('span', 'sv-k-klein', klein));
      else if (klein) { klein.className = 'sv-k-klein'; k.appendChild(klein); }
      raster.appendChild(k);
    }

    function streifen(ziel, d) {
      var b = 640, h = 36, jetzt = d.stand ? new Date(d.stand).getTime() : Date.now(), tage = 30, start = jetzt - tage * 864e5;
      var svg = sv('svg', { viewBox: '0 0 ' + b + ' ' + h, role: 'img', 'aria-label': T('Ausfälle der letzten 30 Tage') }, ziel);
      sv('rect', { x: 0, y: 10, width: b, height: 18, rx: 6, 'class': 'sv-band' }, svg);
      for (var t = 0; t <= tage; t += 5) {
        var x = b * t / tage;
        sv('line', { x1: x, y1: 30, x2: x, y2: 35, 'class': 'sv-strich' }, svg);
      }
      (d.ausfaelle || []).forEach(function (a) {
        var v = new Date(a.von).getTime(), e = new Date(a.bis).getTime();
        if (isNaN(v) || e < start) return;
        var x1 = Math.max(0, (v - start) / (jetzt - start) * b), x2 = Math.min(b, (e - start) / (jetzt - start) * b);
        var r = sv('rect', { x: x1, y: 10, width: Math.max(3, x2 - x1), height: 18, 'class': 'sv-ausfall' }, svg);
        var tip = sv('title', {}, r); tip.textContent = zeit(a.von) + ' · ' + a.minuten + ' ' + T('Minuten');
      });
      var achse = el('div', 'sv-achse');
      achse.appendChild(el('span', null, T('vor 30 Tagen')));
      achse.appendChild(el('span', null, T('heute')));
      ziel.appendChild(achse);
    }

    function baue() {
      box.textContent = '';
      var d = daten || beispiel();
      box.appendChild(el('h2', null, T('Unsere Leitung')));
      box.appendChild(el('p', 'sv-hinweis', T('So kommt unser Büro ins Internet. Der Anbieter ist nur eine Einstellung: Wechselt die SIM oder der Vertrag, ändert sich nur der Name. Messung und Auswertung bleiben gleich.')));
      if (d.beispiel) box.appendChild(el('p', 'sv-beispiel', T('Beispielwerte: Echte Messwerte erscheinen hier, sobald unsere Zentrale sie freigibt.')));

      // Anbieter wählen
      var steuer = el('div', 'sv-steuer');
      var lab = el('label', null, T('Anbieter'));
      lab.setAttribute('for', 'svAnbieter');
      var sel = el('select', 'sv-wahl'); sel.id = 'svAnbieter';
      var simName = d.anbieter || '';
      var o0 = el('option', null, T('Aus der SIM')); o0.value = ''; sel.appendChild(o0);
      ANBIETER.forEach(function (a) { var o = el('option', null, a); o.value = a; sel.appendChild(o); });
      var oX = el('option', null, T('Anderer Anbieter')); oX.value = '*'; sel.appendChild(oX);
      sel.value = wahl;
      sel.addEventListener('change', function () { wahl = sel.value; baue(); var s2 = document.getElementById('svAnbieter'); if (s2) s2.focus(); });
      steuer.appendChild(lab); steuer.appendChild(sel);
      var name = wahl === '' ? (simName || T('Anbieter')) : (wahl === '*' ? T('Anderer Anbieter') : wahl);
      var info = el('span', 'sv-klein');
      if (wahl === '' && simName) info.textContent = T('Gelesen aus der eingelegten SIM.');
      else if (wahl === '') info.textContent = T('Die Zentrale liest den Anbieter aus der eingelegten SIM.');
      else info.textContent = T('Nur der Name ändert sich, die Messung bleibt gleich.');
      steuer.appendChild(info);
      box.appendChild(steuer);

      var z = ZUSTAND[d.zustand] || ZUSTAND.unbekannt;
      var karte = el('div', 'sv-karte');
      var bild = el('div', 'sv-bild');
      weg(bild, name, z[1]);
      karte.appendChild(bild);

      var raster = el('div', 'sv-raster');
      kachel(raster, T('Zustand'), z[0], null, 'z-' + z[1]);
      kachel(raster, T('Laufzeit'), d.laufzeitMs == null ? '–' : zahl(d.laufzeitMs, 0) + ' ms', T('Median der letzten Stunde'));
      var v = d.verfuegbarkeit || {};
      kachel(raster, T('Verfügbar 24 Stunden'), v.h24 == null ? '–' : zahl(v.h24, 2) + ' %');
      kachel(raster, T('Verfügbar 7 Tage'), v.t7 == null ? '–' : zahl(v.t7, 2) + ' %');
      kachel(raster, T('Verfügbar 30 Tage'), v.t30 == null ? '–' : zahl(v.t30, 2) + ' %');
      var af = d.ausfaelle || [], min = af.reduce(function (s, a) { return s + (a.minuten || 0); }, 0);
      kachel(raster, T('Ausfälle 30 Tage'), String(af.length), teile(null, zahl(min, 0) + ' ', T('Minuten')));
      karte.appendChild(raster);

      var st = el('div', 'sv-streifen');
      st.appendChild(el('h3', null, T('Ausfälle der letzten 30 Tage')));
      streifen(st, d);
      karte.appendChild(st);
      box.appendChild(karte);

      var fuss = el('p', 'sv-klein');
      fuss.appendChild(teile(null, T('Stand'), ': ' + zeit(d.stand) + ' · '));
      fuss.appendChild(el('span', null, T('Werte der Büro-Leitung, gemessen von Caelum Pandora – nicht die Webseite selbst. Ohne Adressen und Gerätenamen.')));
      box.appendChild(fuss);
    }

    fetch('/leitung.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { if (j && j.oeffentlich === true) daten = j; baue(); })
      .catch(function () { baue(); });
    document.addEventListener('caelum-sprache', baue);
    baue();
  }

  // Leitung gleich unter den Kopf, das Rechnernetz (labor-netz.js) darunter
  function nachOben() {
    var s = document.querySelector('section[data-modul="server"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    var n = document.querySelector('section[data-modul="netz"]');
    if (n && s.nextSibling !== n) s.parentNode.insertBefore(n, s.nextSibling);
    return !!n;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).server = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'server' }));
})();
