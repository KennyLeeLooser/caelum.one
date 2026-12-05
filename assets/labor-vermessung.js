// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/vermessung/ – OCR-Vermessung im Vektorbereich: Soll (Vektor-Textebene) gegen Ist (Erkennung), Kante für Kante in px (300 dpi) und mm.
// Der Plan ist künstlich (selbst gezeichnet), die Kästen der Erkennung sind simuliert; echte Zahlen nur aus Lerntest T1 (ohne Bilder).
// Vektor-Korrekturen werden als Lernproben im Format „caelum-vektor-lernprobe/0“ gesammelt, aber NIE gesendet
// (Senden erst nach Kennys Entscheid zu Einwilligung/Datenschutz). Schnittstelle: window.CaelumVektorLernen.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Auftrag Kenny 05.12.2026 „Vermessung OCR im Vektorbereich“; Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  var PX_MM = 300 / 25.4;                       // 300 dpi: 1 mm = 11,81 px
  var SCHRITTE = 4000;                          // wie Lerntest T1 (4000 Schritte)

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }   // Klassen ohne Text-Ternär (sonst hält das Sprach-Prüfskript sie für Texte)
  function zahl(v, st) { return v.toLocaleString(document.documentElement.lang || 'de', { minimumFractionDigits: st, maximumFractionDigits: st }); }

  // fester Zufall (gleiche Kästen bei jedem Besuch)
  var saat = 20261205;
  function zufall() { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; }
  function normal() { var u = Math.max(zufall(), 1e-9), v = zufall(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // ---- Beispielplan (künstlich, in mm, Ursprung oben links wie Nachzeichnen/seite.json) ----
  var LINIEN = [
    [[10, 16], [190, 16]], [[10, 104], [190, 104]],
    [[40, 16], [40, 30]], [[40, 44], [40, 56]], [[40, 66], [40, 104]],
    [[80, 16], [80, 30]], [[80, 44], [80, 60]], [[80, 74], [80, 104]],
    [[120, 16], [120, 50]], [[120, 58], [120, 104]],
    [[160, 16], [160, 60]], [[160, 72], [160, 104]],
    [[34, 56], [46, 66]], [[116, 50], [124, 58]]
  ];
  var KAESTEN = [[36, 30, 8, 14], [74, 30, 12, 14], [74, 60, 12, 14]];
  var KREISE = [[160, 66, 6], [40, 92, 1.2], [80, 92, 1.2], [120, 92, 1.2], [160, 92, 1.2]];
  // [text, x, y, grösse, winkel] – Grundlinie bei (x, y), Winkel wie SVG rotate
  var WOERTER = [
    ['L+', 12, 13, 5, 0], ['M', 12, 101.5, 5, 0], ['24 V DC', 158, 12.5, 4.4, 0],
    ['-F1', 47, 36, 5, 0], ['2 A', 47, 42, 4, 0], ['-S1', 47, 63, 5, 0],
    ['-Q1', 88, 39, 5, 0], ['-K1', 88, 69, 5, 0], ['A1', 82, 58.5, 3.6, 0], ['A2', 82, 79.5, 3.6, 0],
    ['-K1', 127, 56, 5, 0], ['13', 122, 48, 3.6, 0], ['14', 122, 64, 3.6, 0], ['-H1', 168, 68, 5, 0],
    ['-X1:1', 37.5, 102, 4, -90], ['-X1:2', 77.5, 102, 4, -90], ['-X1:3', 117.5, 102, 4, -90], ['-X1:4', 157.5, 102, 4, -90],
    ['101', 37.5, 29, 3.6, -90], ['102', 77.5, 29, 3.6, -90], ['103', 117.5, 46, 3.6, -90], ['104', 157.5, 58, 3.6, -90],
    ['=A1+S1', 186, 100, 4, -90]
  ];

  // Modell der Erkennung über die Lernschritte (Form wie T1: A heute → C gelernt, Werte simuliert)
  function sigma(t) { return 0.5 + 6.5 * Math.exp(-t / 700); }                 // px je Kante
  function pWaag(t) { return 1 - 0.34 * Math.exp(-t / 600); }
  function pSenk(t) { return 0.94 - 0.60 * Math.exp(-t / 900); }

  var proben = [];
  var FORMAT = 'caelum-vektor-lernprobe/0';
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  window.CaelumVektorLernen = {
    format: FORMAT,
    // Datenformat einer Lernprobe (alle Lagen in mm im Wortrahmen, Ursprung oben links, y nach unten):
    // { format, quelle, plan, dpi, schritt, wort: { id, text, winkel }, soll: {x0,y0,x1,y1}, vorher: {…}, nachher: {…},
    //   abweichung_px: { vorher, nachher } }  – keine Zeit, keine Kennung des Besuchers, keine Kundendaten.
    proben: function () { return kopie(proben); },
    leeren: function () { proben.length = 0; document.dispatchEvent(new CustomEvent('caelum-vektor-probe', { detail: null })); },
    // Senden ist bewusst aus: erst nach Entscheid Kenny (Einwilligung DSGVO/DSG, anonym, nie Kundendaten).
    senden: function () { return Promise.reject(new Error('Senden ist aus (Entscheid offen)')); }
  };

  function mount(sektion) {
    // Modul direkt unter den Kopf der Seite (vor den Ausblick-Karten)
    var kopf = document.querySelector('#bereich > .kopf');
    if (kopf && kopf.nextSibling !== sektion) kopf.parentNode.insertBefore(sektion, kopf.nextSibling);
    sektion.classList.add('vm');
    sektion.id = 'messen';

    sektion.appendChild(el('h2', null, T('Messen am Beispielplan')));
    sektion.appendChild(el('p', 'vm-hinweis', T('Der Plan ist selbst gezeichnet und künstlich. Grün ist die Lage aus der Vektor-Textebene (Soll), orange die Erkennung (Ist). Die Abweichungen sind simuliert, die echten Messwerte stehen weiter unten.')));

    // Regler
    var regler = el('div', 'vm-regler');
    var rl = el('label', null); rl.htmlFor = 'vm-schritte';
    rl.appendChild(el('span', null, T('Lernschritte'))); var rz = el('b', 'vm-zahl'); rl.appendChild(rz);
    var r = el('input'); r.type = 'range'; r.id = 'vm-schritte'; r.min = 0; r.max = SCHRITTE; r.step = 50; r.value = 0;
    var enden = el('div', 'vm-enden'); enden.appendChild(el('span', null, T('ungelernt'))); enden.appendChild(el('span', null, T('gelernt')));
    regler.appendChild(rl); regler.appendChild(r); regler.appendChild(enden);
    sektion.appendChild(regler);

    // Messwerte
    var werte = el('dl', 'vm-werte');
    function wert(name) { var d = el('div'); d.appendChild(el('dt', null, name)); var dd = el('dd'); d.appendChild(dd); werte.appendChild(d); return dd; }
    var wMittel = wert(T('Mittlere Abweichung je Kante')), wMax = wert(T('Grösste Abweichung')),
        wWaag = wert(T('Waagrecht gefunden')), wSenk = wert(T('Senkrecht gefunden'));
    sektion.appendChild(werte);

    // Plan
    var buehne = el('div', 'vm-buehne');
    var plan = sv('svg', { viewBox: '4 4 190 106', class: 'vm-plan', role: 'img' });
    plan.setAttribute('aria-label', T('Beispiel-Schaltplan mit Soll- und Ist-Kästen'));
    var zeichnung = sv('g', { class: 'vm-zeichnung' }, plan);
    LINIEN.forEach(function (l) { sv('polyline', { points: l.map(function (p) { return p.join(','); }).join(' ') }, zeichnung); });
    KAESTEN.forEach(function (k) { sv('rect', { x: k[0], y: k[1], width: k[2], height: k[3] }, zeichnung); });
    KREISE.forEach(function (k) { sv('circle', { cx: k[0], cy: k[1], r: k[2] }, zeichnung); });
    var schrift = sv('g', { class: 'vm-schrift' }, zeichnung);
    var kaesten = sv('g', { class: 'vm-kaesten' }, plan);
    buehne.appendChild(plan);

    var legende = el('ul', 'vm-legende');
    [['soll', T('Soll (Vektor)')], ['ist', T('Ist (Erkennung)')], ['fehlt', T('nicht gefunden')]].forEach(function (p) {
      var li = el('li', 'vm-l-' + p[0]); li.appendChild(el('i')); li.appendChild(el('span', null, p[1])); legende.appendChild(li);
    });
    buehne.appendChild(legende);
    sektion.appendChild(buehne);

    // Lupe mit Pixelraster
    var lupeBox = el('div', 'vm-lupe');
    lupeBox.appendChild(el('h3', null, T('Lupe')));
    var lupeText = el('p', 'vm-klein', T('Tippe auf ein Wort, um es im Pixelraster zu sehen.'));
    lupeBox.appendChild(lupeText);
    var lupe = sv('svg', { class: 'vm-lupe-bild', viewBox: '0 0 10 5' });
    lupe.setAttribute('aria-label', T('Lupe mit Pixelraster'));
    var defs = sv('defs', {}, lupe);
    var raster = sv('pattern', { id: 'vm-pixel', width: 1 / PX_MM, height: 1 / PX_MM, patternUnits: 'userSpaceOnUse' }, defs);
    sv('path', { d: 'M ' + 1 / PX_MM + ' 0 L 0 0 0 ' + 1 / PX_MM, class: 'vm-pixel-linie' }, raster);
    var lupeInhalt = sv('g', {}, lupe);
    var lupeRahmen = sv('g', {}, lupeInhalt);
    var lupeRaster = sv('rect', { x: 0, y: 0, width: 200, height: 120, fill: 'url(#vm-pixel)', class: 'vm-pixel' }, lupeInhalt);
    var lupeKaesten = sv('g', { class: 'vm-kaesten' }, lupeInhalt);
    lupeBox.appendChild(lupe);
    var kanten = el('dl', 'vm-kanten'); lupeBox.appendChild(kanten);
    lupeBox.appendChild(el('p', 'vm-klein', T('Ein Pixel = 1/300 Zoll = 0,085 mm')));
    sektion.appendChild(lupeBox);

    // Lernproben
    var lern = el('div', 'vm-lern');
    lern.appendChild(el('h3', null, T('Kasten selbst anpassen')));
    lern.appendChild(el('p', 'vm-klein', T('Ziehe einen orangen Kasten auf den grünen oder nimm die Pfeiltasten (mit Umschalt in Millimeterschritten). Jede Bewegung wird zu einer Lernprobe.')));
    var zaehler = el('p', 'vm-zaehler'); zaehler.appendChild(el('span', null, T('Lernproben in diesem Browser'))); var zz = el('b', null, '0'); zaehler.appendChild(zz);
    lern.appendChild(zaehler);
    var det = el('details'); det.appendChild(el('summary', null, T('Letzte Lernprobe')));
    var pre = el('pre', 'vm-json'); det.appendChild(pre); lern.appendChild(det);
    lern.appendChild(el('p', 'vm-klein vm-still', T('Nichts davon wird gesendet. Die Proben bleiben in diesem Tab und sind beim Neuladen weg.')));
    var leer = el('button', 'vm-knopf', T('Proben löschen')); leer.type = 'button';
    leer.addEventListener('click', function () { window.CaelumVektorLernen.leeren(); });
    lern.appendChild(leer);
    sektion.appendChild(lern);

    // T1 – echte Zahlen (Scan-Fassung, 7 Seiten), keine Bilder
    var t1 = el('div', 'vm-t1');
    t1.appendChild(el('h3', null, T('Echte Messung: Lerntest T1')));
    t1.appendChild(el('p', 'vm-klein', T('Sieben Schaltplanseiten, als Scan nachgestellt (gedreht, verrauscht, JPEG). Gezählt gegen die Vektor-Textebene der PDF. Die Pläne selbst bleiben vertraulich.')));
    var tab = el('table'), th = el('tr');
    [T('Weg'), T('Waagrecht'), T('Senkrecht'), T('Felder richtig'), T('Zeit')].forEach(function (h) { th.appendChild(el('th', null, h)); });
    var thead = el('thead'); thead.appendChild(th); tab.appendChild(thead);
    var tb = el('tbody');
    [[T('A · heute'), 66, 34, 62, 0.6], [T('B · Kacheln'), 100, 58, 80, 12.6], [T('C · gelernt'), 100, 94, 83, 36.1]].forEach(function (z, i) {
      var tr = el('tr', wenn(i === 2, 'vm-best')); tr.appendChild(el('th', null, z[0]));
      [1, 2, 3].forEach(function (j) { var td = el('td'); var b = el('span', 'vm-balken'); b.style.width = z[j] + '%'; td.appendChild(b); td.appendChild(el('span', null, z[j] + ' %')); tr.appendChild(td); });
      tr.appendChild(el('td', null, zahl(z[4], 1) + ' s'));
      tb.appendChild(tr);
    });
    tab.appendChild(tb);
    var tw = el('div', 'vm-tabelle'); tw.appendChild(tab); t1.appendChild(tw);
    t1.appendChild(el('p', 'vm-klein', T('Gefunden heisst: Ein Feld bedeckt mindestens 60 % des Soll-Worts. Felder richtig heisst: Das Feld liegt zu mindestens 50 % auf Text.')));
    sektion.appendChild(t1);

    // ---- Wörter setzen und Soll messen (Vektorlage) ----
    var worte = WOERTER.map(function (w, i) {
      var g = sv('g', { transform: 'rotate(' + w[4] + ' ' + w[1] + ' ' + w[2] + ')' }, schrift);
      var t = sv('text', { x: w[1], y: w[2], 'font-size': w[3] }, g);
      t.textContent = w[0];
      return { id: 'w' + (i + 1), text: w[0], x: w[1], y: w[2], fs: w[3], winkel: w[4], knoten: t,
               n: [normal(), normal(), normal(), normal()], u: zufall(), extra: [0, 0] };
    });
    function sollMessen() {
      worte.forEach(function (w) {
        var b = w.knoten.getComputedTextLength();
        w.soll = { x0: w.x, y0: w.y - 0.78 * w.fs, x1: w.x + b, y1: w.y + 0.2 * w.fs };
      });
    }

    var schritt = 0, auswahl = null;
    function istBox(w) {
      var s = sigma(schritt) / PX_MM, e = w.extra;
      return { x0: w.soll.x0 + w.n[0] * s + e[0], y0: w.soll.y0 + w.n[1] * s + e[1],
               x1: w.soll.x1 + w.n[2] * s + e[0], y1: w.soll.y1 + w.n[3] * s + e[1] };
    }
    function gefunden(w) { return w.u < (w.winkel ? pSenk(schritt) : pWaag(schritt)); }
    function abw(w, b) { return [b.x0 - w.soll.x0, b.y0 - w.soll.y0, b.x1 - w.soll.x1, b.y1 - w.soll.y1].map(function (d) { return d * PX_MM; }); }
    function mittel(a) { return a.reduce(function (s, d) { return s + Math.abs(d); }, 0) / a.length; }
    function rechteck(b, cls, parent, w) {
      return sv('rect', { x: b.x0, y: b.y0, width: Math.max(b.x1 - b.x0, 0.05), height: Math.max(b.y1 - b.y0, 0.05), class: cls,
                          transform: 'rotate(' + w.winkel + ' ' + w.x + ' ' + w.y + ')' }, parent);
    }

    function zeichnen() {
      kaesten.textContent = '';
      var alle = [], waag = 0, nW = 0, senk = 0, nS = 0;
      worte.forEach(function (w) {
        var da = gefunden(w);
        if (w.winkel) { nS++; if (da) senk++; } else { nW++; if (da) waag++; }
        rechteck(w.soll, 'vm-soll' + wenn(!da, ' vm-fehlt') + wenn(w === auswahl, ' vm-wahl'), kaesten, w);
        if (da) {
          var b = istBox(w), r = rechteck(b, 'vm-ist' + wenn(w === auswahl, ' vm-wahl'), kaesten, w);
          r.setAttribute('tabindex', '0'); r.setAttribute('data-id', w.id);
          r.setAttribute('aria-label', w.text);
          alle = alle.concat(abw(w, b));
        } else {
          var z = rechteck(w.soll, 'vm-treffer', kaesten, w); z.setAttribute('data-id', w.id);
        }
      });
      var m = alle.length ? mittel(alle) : 0, mx = alle.reduce(function (s, d) { return Math.max(s, Math.abs(d)); }, 0);
      rz.textContent = zahl(schritt, 0);
      wMittel.textContent = zahl(m, 2) + ' px · ' + zahl(m / PX_MM, 3) + ' mm';
      wMax.textContent = zahl(mx, 2) + ' px · ' + zahl(mx / PX_MM, 3) + ' mm';
      wWaag.textContent = waag + ' / ' + nW;
      wSenk.textContent = senk + ' / ' + nS;
      lupeZeichnen();
    }

    var KANTEN = [T('links'), T('oben'), T('rechts'), T('unten')];
    function lupeZeichnen() {
      lupeKaesten.textContent = ''; kanten.textContent = '';
      if (!auswahl) { lupe.classList.add('leer'); return; }
      lupe.classList.remove('leer');
      var w = auswahl, s = w.soll, rand = 1.6;
      var u = s;   // Ausschnitt umfasst Soll und Ist (auch einen weit gezogenen Kasten)
      if (gefunden(w)) { var ib = istBox(w); u = { x0: Math.min(s.x0, ib.x0), y0: Math.min(s.y0, ib.y0), x1: Math.max(s.x1, ib.x1), y1: Math.max(s.y1, ib.y1) }; }
      var bx = [u.x0 - rand, u.y0 - rand, u.x1 - u.x0 + 2 * rand, u.y1 - u.y0 + 2 * rand];
      // Lupe zeigt das Wort immer waagrecht: Inhalt um den Wortpunkt zurückdrehen
      lupeInhalt.setAttribute('transform', 'rotate(' + (-w.winkel) + ' ' + w.x + ' ' + w.y + ')');
      lupe.setAttribute('viewBox', bx.join(' '));
      lupeText.textContent = w.text;
      rechteck(s, 'vm-soll', lupeKaesten, w);
      if (gefunden(w)) {
        var b = istBox(w), a = abw(w, b);
        rechteck(b, 'vm-ist', lupeKaesten, w);
        KANTEN.forEach(function (k, i) {
          var d = el('div'); d.appendChild(el('dt', null, k));
          d.appendChild(el('dd', wenn(Math.abs(a[i]) < 1, 'vm-gut'), (a[i] < 0 ? '−' : '+') + zahl(Math.abs(a[i]), 2) + ' px'));
          kanten.appendChild(d);
        });
      } else {
        var d = el('div', 'vm-fehlt-text'); d.appendChild(el('dd', null, T('nicht gefunden'))); kanten.appendChild(d);
      }
    }

    function wortVon(ziel) { var id = ziel && ziel.getAttribute && ziel.getAttribute('data-id'); return worte.filter(function (w) { return w.id === id; })[0]; }
    function waehle(w) { auswahl = w; zeichnen(); }

    // ---- Lernprobe aus einer Vektor-Bewegung ----
    function probe(w, vorher) {
      var nachher = istBox(w), rund = function (b) { var o = {}; for (var k in b) o[k] = Math.round(b[k] * 1000) / 1000; return o; };
      var p = { format: FORMAT, quelle: 'caelum.one/labor/vermessung', plan: 'beispiel-1', dpi: 300, schritt: schritt,
                wort: { id: w.id, text: w.text, winkel: w.winkel }, soll: rund(w.soll), vorher: rund(vorher), nachher: rund(nachher),
                abweichung_px: { vorher: Math.round(mittel(abw(w, vorher)) * 100) / 100, nachher: Math.round(mittel(abw(w, nachher)) * 100) / 100 } };
      proben.push(p);
      document.dispatchEvent(new CustomEvent('caelum-vektor-probe', { detail: kopie(p) }));
    }
    document.addEventListener('caelum-vektor-probe', function (e) {
      zz.textContent = String(proben.length);
      pre.textContent = e.detail ? JSON.stringify(e.detail, null, 2) : '';
      if (!e.detail) { worte.forEach(function (w) { w.extra = [0, 0]; }); zeichnen(); }
    });

    // Ziehen (Zeiger) – Lage im Wortrahmen über die Bildschirm-Matrix der Zeichnung
    var zug = null;
    function lokal(ev, w) {
      var m = kaesten.getScreenCTM(); if (!m) return null;
      var p = plan.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; p = p.matrixTransform(m.inverse());
      var a = -w.winkel * Math.PI / 180, dx = p.x - w.x, dy = p.y - w.y;   // in den Wortrahmen zurückdrehen
      return [w.x + dx * Math.cos(a) - dy * Math.sin(a), w.y + dx * Math.sin(a) + dy * Math.cos(a)];
    }
    kaesten.addEventListener('pointerdown', function (ev) {
      var w = wortVon(ev.target); if (!w) return;
      waehle(w);
      if (!ev.target.classList.contains('vm-ist')) return;
      var p = lokal(ev, w); if (!p) return;
      ev.preventDefault();
      zug = { w: w, start: p, extra: w.extra.slice(), vorher: istBox(w), id: ev.pointerId };
      plan.setPointerCapture(ev.pointerId);
    });
    plan.addEventListener('pointermove', function (ev) {
      if (!zug || ev.pointerId !== zug.id) return;
      var p = lokal(ev, zug.w); if (!p) return;
      zug.w.extra = [zug.extra[0] + p[0] - zug.start[0], zug.extra[1] + p[1] - zug.start[1]];
      zeichnen();
    });
    function loslassen(ev) {
      if (!zug || ev.pointerId !== zug.id) return;
      var z = zug; zug = null;
      if (z.w.extra[0] !== z.extra[0] || z.w.extra[1] !== z.extra[1]) probe(z.w, z.vorher);
    }
    plan.addEventListener('pointerup', loslassen);
    plan.addEventListener('pointercancel', loslassen);

    // Tastatur: Pfeile 0,1 mm (≈ 1,2 px), mit Umschalt 1 mm; Auswahl mit Fokus
    function fokus(w) { var n = kaesten.querySelector('[data-id="' + w.id + '"].vm-ist'); if (n) n.focus(); }
    kaesten.addEventListener('focusin', function (ev) { var w = wortVon(ev.target); if (w && w !== auswahl && !zug) { waehle(w); fokus(w); } });
    kaesten.addEventListener('keydown', function (ev) {
      var w = wortVon(ev.target); if (!w) return;
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key];
      if (!d) return;
      ev.preventDefault();
      var st = ev.shiftKey ? 1 : 0.1, vorher = istBox(w);
      // Pfeile wirken auf dem Bildschirm; im gedrehten Wortrahmen umrechnen
      var a = -w.winkel * Math.PI / 180, lx = d[0] * Math.cos(a) - d[1] * Math.sin(a), ly = d[0] * Math.sin(a) + d[1] * Math.cos(a);
      w.extra = [w.extra[0] + lx * st, w.extra[1] + ly * st];
      auswahl = w; zeichnen(); probe(w, vorher); fokus(w);
    });

    r.addEventListener('input', function () {
      schritt = Number(r.value);
      worte.forEach(function (w) { w.extra = [0, 0]; });   // neuer Lernstand: eigene Korrekturen gelten nur für den alten
      zeichnen();
    });

    var los = function () { lupeRahmen.textContent = ''; lupeRahmen.appendChild(zeichnung.cloneNode(true)); sollMessen(); auswahl = worte.filter(gefunden)[2] || worte[0]; zeichnen(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(los); else los();
    // Sprache gewechselt: Zahlen neu formatieren
    document.addEventListener('caelum-sprache', function () { if (worte[0].soll) zeichnen(); });
  }

  // Platz des Moduls sofort unter den Kopf rücken: bereich.js legt ihn hinter die Karten und baut erst „in der Nähe“ –
  // auf dem Handy sonst erst nach langem Scrollen (und der Platz springt dann nach oben).
  function nachOben() {
    var s = document.querySelector('section[data-modul="vermessung"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).vermessung = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'vermessung' }));
})();
