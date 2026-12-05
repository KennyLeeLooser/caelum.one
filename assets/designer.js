// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Designer (/designer/, Kenny 05.12.2026: „zeig im caelum.one unter Designer, was wir mit dem Logo alles machen können und wie variabel
// die Ideen und Animationen sind“). Baut auf dem Logo-Bau auf (assets/logo-bau.js, eine Quelle):
//   1. Werkbank: Zeichen wählen (Siegel · Feder = Hauptlogo Caelum Library · Buch), jede Form einzeln herausnehmen, Felder antippen
//      zum Färben, Grund- und Linienfarbe, sieben Bewegungen, als SVG speichern.
//   2. Galerie: dieselben Bausteine in Bewegung – jede Kachel zeigt eine Idee (nur sichtbar, ruhig bei „Bewegung reduzieren“).
//   3. Regeln: das Original bleibt Träger, nichts wird verschoben, Linien werden nie filigraner.
// CSP: kein Inline-Stil – Bewegung nur über die Web Animations API und Klassen in designer.css.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  function T(t) { return t; }   // markiert sichtbare Texte für die Übersetzungsprüfung (fehlend.mjs)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function ruhig() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  var GRUND = [['#FFF8F0', T('Hell')], ['#262624', T('Dunkel')], ['#F7B14F', T('Orange')], ['none', T('Durchsichtig')]];
  var LINIE = [['#262624', T('Schwarz')], ['#FFFFFF', T('Weiss')], ['#D97757', T('Terrakotta')], ['#4FB3C4', T('Türkis')],
    ['#7BC47F', T('Grün')], ['#A58BF5', T('Violett')], ['#E5955F', T('Kupfer')]];
  var FARBEN = ['#F7B14F', '#D97757', '#4FB3C4', '#7BC47F', '#A58BF5', '#E5955F', '#C8479A'];
  var ZEICHEN = [['siegel', T('Siegel')], ['feder', T('Feder · Hauptlogo')], ['buch', T('Buch')]];
  var FORMEN = [['rahmen', T('Viereck')], ['dreieck', T('Dreieck')], ['erde', T('Kreis')], ['himmel', T('Himmel')],
    ['mond', T('Mond')], ['tropfen', T('Tropfen')], ['auge', T('Auge')], ['spitzbogen', T('Spitze')]];
  var BEWEGUNG = [['einzeichnen', T('Einzeichnen')], ['atmen', T('Atmen')], ['auseinander', T('Auseinander')], ['welle', T('Feldwelle')],
    ['pendel', T('Pendel')], ['federstrich', T('Federstrich')], ['blaettern', T('Seiten')]];
  // Mittelpunkte der Bögen im viewBox-Bezug (Ursprung 44,44) für „Pendel“
  var DREH = { himmel: '468px 466px', mond: '468px 321px', auge: '468px 540px' };

  // ------------------------------------------------------------------ Bewegungen (Web Animations API)
  function laenge(p) { try { return Math.ceil(p.getTotalLength()); } catch (e) { return 3000; } }
  function zeichne(p, verz, dauer) {
    var l = laenge(p); p.style.strokeDasharray = l + ' ' + l;
    return p.animate([{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { duration: dauer || 900, delay: verz || 0, easing: 'ease-in-out', fill: 'both' });
  }
  function einblenden(e, verz, dauer) { return e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dauer || 600, delay: verz || 0, fill: 'both' }); }
  function linienListe(t) { return Object.keys(t.linien).map(function (k) { return t.linien[k]; }).filter(function (p) { return !/lb-aus/.test(p.getAttribute('class')); }); }
  function gefuellt(t) { return t.felder.filter(function (f) { return f.getAttribute('fill') !== 'none'; }); }

  // Spielt eine Bewegung ab; gibt alle Animationen zurück (für .finished / cancel)
  function spiele(s, art, o) {
    var t = s.teile, a = [], o2 = o || {};
    if (art === 'einzeichnen') {
      linienListe(t).forEach(function (p, i) { a.push(zeichne(p, i * 260, 900)); });
      var n = linienListe(t).length * 260 + 500;
      t.extra.forEach(function (p, i) { a.push(zeichne(p, n + i * 200, 600)); });
      gefuellt(t).forEach(function (f) { a.push(einblenden(f, n + 300, 700)); });
    } else if (art === 'atmen') {
      a.push(t.gruppe.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }],
        { duration: 3600, easing: 'ease-in-out', iterations: o2.endlos ? Infinity : 2 }));
    } else if (art === 'auseinander') {
      var W = window.CaelumLogoBau.weg;
      Object.keys(t.linien).forEach(function (k) {
        var w = W[k] || [0, 0];
        a.push(t.linien[k].animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + w[0] + 'px,' + w[1] + 'px)' }, { transform: 'translate(0,0)' }],
          { duration: 3200, easing: 'ease-in-out' }));
      });
      t.felder.concat(t.extra).forEach(function (f) { a.push(f.animate([{ opacity: 1 }, { opacity: 0.08 }, { opacity: 1 }], { duration: 3200, easing: 'ease-in-out' })); });
    } else if (art === 'welle') {
      var reihe = t.felder.slice().sort(function (x, y) { return x.getBBox().y - y.getBBox().y; });
      reihe.forEach(function (f, i) {
        var leer = f.getAttribute('fill') === 'none';
        if (leer) { f.setAttribute('fill', FARBEN[i % FARBEN.length]); f.style.fillOpacity = '0'; }
        a.push(f.animate(leer ? [{ fillOpacity: 0 }, { fillOpacity: 1 }, { fillOpacity: 0 }] : [{ opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }],
          { duration: 1100, delay: i * 120, easing: 'ease-in-out' }));
      });
    } else if (art === 'pendel') {
      Object.keys(DREH).forEach(function (k, i) {
        var p = t.linien[k]; if (!p) return; p.style.transformBox = 'view-box'; p.style.transformOrigin = DREH[k];
        var w = i % 2 ? -7 : 7;
        a.push(p.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + w + 'deg)' }, { transform: 'rotate(' + (-w) + 'deg)' }, { transform: 'rotate(0deg)' }],
          { duration: 4200, easing: 'ease-in-out' }));
      });
    } else if (art === 'federstrich') {
      var schl = t.extra.filter(function (p) { return p.getAttribute('data-extra') === 'schlitz'; });
      var spitze = t.felder[4];
      a.push(zeichne(t.linien.dreieck, 0, 1100));
      a.push(zeichne(t.linien.spitzbogen, 500, 900));
      a.push(spitze.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 1300, fill: 'both' }));
      schl.forEach(function (p) { a.push(zeichne(p, 1700, 700)); });
      a.push(zeichne(t.linien.tropfen, 1900, 1200));
    } else if (art === 'blaettern') {
      t.extra.forEach(function (p, i) { a.push(zeichne(p, i * 450, 900)); });
      t.felder.filter(function (f) { return f.getAttribute('data-feld') === '19' || f.getAttribute('data-feld') === '20'; })
        .forEach(function (f) { a.push(einblenden(f, 1300, 600)); });
      a.push(zeichne(t.linien.mond, 0, 1400));
    }
    return a;
  }
  function fertig(a) { return Promise.all(a.map(function (x) { return x.finished.catch(function () {}); })); }

  // ------------------------------------------------------------------ Werkbank
  function werkbank() {
    var LB = window.CaelumLogoBau;
    var z = { zeichen: 'feder', grund: '#FFF8F0', linie: '#262624', felder: {}, aus: {} };
    var sec = el('section', 'thema dz-werkbank'); sec.id = 'logo-bau';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, T('Logo-Bau: das Siegel als Baukasten')));
    k.appendChild(el('p', 'lead', T('Jede Form lässt sich einzeln herausnehmen, jedes Feld antippen und färben. Das Original bleibt der Träger – nichts wird verschoben.')));
    kopf.appendChild(k); sec.appendChild(kopf);
    var bank = el('div', 'dz-bank'); sec.appendChild(bank);
    var buehne = el('div', 'dz-buehne'); bank.appendChild(buehne);
    var regler = el('div', 'dz-regler'); bank.appendChild(regler);
    var laufend = [], s;

    function zeichnen() {
      laufend.forEach(function (x) { x.cancel(); }); laufend = [];
      s = LB.svg({ zeichen: z.zeichen, grund: z.grund, linie: z.linie, felder: z.felder, aus: z.aus, label: T('Caelum-Siegel im Logo-Bau') });
      s.teile.felder.forEach(function (f) {
        f.addEventListener('click', function () {
          var i = f.getAttribute('data-feld'), reihe = [undefined, 'linie'].concat(FARBEN), jetzt = z.felder[i];
          var basis = (LB.zeichen[z.zeichen].felder || {})[i];
          if (jetzt === undefined && basis) jetzt = basis;
          var n = (reihe.indexOf(jetzt) + 1) % reihe.length; z.felder[i] = reihe[n] === undefined ? 0 : reihe[n];
          zeichnen();
        });
      });
      buehne.textContent = ''; buehne.appendChild(s);
    }

    function gruppe(titel, liste, aktiv, wahl, art) {
      var g = el('div', 'dz-gruppe'); g.appendChild(el('span', 'dz-titel', titel));
      var r = el('div', 'dz-chips'); g.appendChild(r);
      liste.forEach(function (x) {
        var b = el('button', 'dz-chip' + (art ? ' ' + art : ''), x[1]); b.type = 'button';
        if (art === 'farbe') { var p = el('i', 'dz-punkt' + (x[0] === 'none' ? ' leer' : '')); if (x[0] !== 'none') p.style.background = x[0]; b.insertBefore(p, b.firstChild); }
        b.setAttribute('aria-pressed', String(aktiv(x[0])));
        b.addEventListener('click', function () { wahl(x[0]); r.querySelectorAll('button').forEach(function (y, j) { y.setAttribute('aria-pressed', String(aktiv(liste[j][0]))); }); });
        r.appendChild(b);
      });
      return g;
    }
    regler.appendChild(gruppe(T('Zeichen'), ZEICHEN, function (v) { return z.zeichen === v; }, function (v) { z.zeichen = v; z.felder = {}; zeichnen(); }));
    regler.appendChild(gruppe(T('Formen – antippen zum Herausnehmen'), FORMEN, function (v) { return !z.aus[v]; }, function (v) { z.aus[v] = !z.aus[v]; zeichnen(); }));
    regler.appendChild(gruppe(T('Grund'), GRUND, function (v) { return z.grund === v; }, function (v) { z.grund = v; zeichnen(); }, 'farbe'));
    regler.appendChild(gruppe(T('Linie'), LINIE, function (v) { return z.linie === v; }, function (v) { z.linie = v; zeichnen(); }, 'farbe'));
    regler.appendChild(gruppe(T('Bewegung'), BEWEGUNG, function () { return false; }, function (v) {
      zeichnen(); if (ruhig()) return; laufend = spiele(s, v);
    }));

    var tun = el('div', 'dz-tun');
    var bunt = el('button', 'btn', T('Zufällig färben')); bunt.type = 'button';
    bunt.addEventListener('click', function () {
      z.felder = {}; for (var i = 1; i <= 20; i++) if (Math.random() < 0.45) z.felder[i] = FARBEN[Math.floor(Math.random() * FARBEN.length)];
      zeichnen();
    });
    var leer = el('button', 'btn leise', T('Zurücksetzen')); leer.type = 'button';
    leer.addEventListener('click', function () { z.felder = {}; z.aus = {}; zeichnen(); regler.querySelectorAll('.dz-gruppe:nth-child(2) button').forEach(function (b) { b.setAttribute('aria-pressed', 'true'); }); });
    var speichern = el('button', 'btn leise', T('Als SVG speichern')); speichern.type = 'button';
    speichern.addEventListener('click', function () {
      var a = el('a'); a.href = URL.createObjectURL(new Blob([LB.datei(s)], { type: 'image/svg+xml' }));
      a.download = 'caelum-' + z.zeichen + '.svg'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    });
    tun.appendChild(bunt); tun.appendChild(leer); tun.appendChild(speichern); regler.appendChild(tun);
    regler.appendChild(el('p', 'dz-hinweis', T('Tipp: Felder in der Zeichnung antippen – jedes Antippen wählt die nächste Farbe.')));
    zeichnen();
    return sec;
  }

  // ------------------------------------------------------------------ Galerie
  var KACHELN = [
    { titel: T('Hauptlogo Caelum Library'), text: T('Die Feder aus der Spitze: Spitze gefüllt, Schlitz bis zum Tropfen. Exakt auf dem Original.'),
      o: { zeichen: 'feder', grund: '#F7B14F', linie: '#FFFFFF', genau: true }, gross: true },
    { titel: T('Einzeichnen'), text: T('Form für Form entsteht das Siegel – wie beim Aufbau eines Stupa.'), o: { zeichen: 'siegel', grund: '#FFF8F0', linie: '#262624' }, art: 'einzeichnen' },
    { titel: T('Federstrich'), text: T('Dreieck, Spitzbogen, Schlitz: die Feder schreibt sich selbst.'), o: { zeichen: 'feder', grund: '#262624', linie: '#FFFFFF' }, art: 'federstrich' },
    { titel: T('Buch aus dem Mond'), text: T('Der Mond ist das offene Buch, die Ecken sind die Deckel. Gleicher Strich wie im Siegel.'), o: { zeichen: 'buch', grund: '#FFF8F0', linie: '#D97757' }, art: 'blaettern' },
    { titel: T('Fünf Elemente'), text: T('Jede Form allein: Viereck, Dreieck, Kreis, Mond, Spitze.'), o: { zeichen: 'siegel', grund: '#262624', linie: '#F7B14F' }, art: 'elemente' },
    { titel: T('Feldwelle'), text: T('Die Felder leuchten nacheinander auf – das Logo ist immer farbig und immer anders.'), o: { zeichen: 'siegel', grund: '#262624', linie: '#E8E6E1' }, art: 'welle' },
    { titel: T('Auseinander'), text: T('Die Formen lösen sich voneinander und finden zurück an ihren Platz.'), o: { zeichen: 'feder', grund: '#4FB3C4', linie: '#FFFFFF' }, art: 'auseinander' },
    { titel: T('Pendel'), text: T('Himmel, Mond und Auge schwingen um ihre eigene Mitte.'), o: { zeichen: 'siegel', grund: '#FFF8F0', linie: '#3949AB' }, art: 'pendel' },
    { titel: T('Atmen in Farbe'), text: T('Jede Runde neue Farben in den Feldern.'), o: { zeichen: 'feder', grund: '#FFF8F0', linie: '#262624' }, art: 'atmen', bunt: true }
  ];
  var ELEMENTE = [['rahmen', T('Viereck · Erde')], ['dreieck', T('Dreieck · Feuer')], ['erde', T('Kreis · Wasser')], ['mond', T('Mond · Luft')], ['spitzbogen', T('Spitze · Raum')]];

  function kachel(d) {
    var LB = window.CaelumLogoBau;
    var fig = el('figure', 'dz-kachel' + (d.gross ? " gross" : ""));
    var bild = el('div', 'dz-bild'); fig.appendChild(bild);
    var cap = el('figcaption'); cap.appendChild(el('b', null, d.titel)); cap.appendChild(el('span', null, d.text)); fig.appendChild(cap);
    var marke = el('span', 'dz-marke'); bild.appendChild(marke);
    var s, an = false, runde = 0;
    function neu(extra) {
      var o = Object.assign({ label: d.titel }, d.o, extra || {});
      if (d.bunt) { o.felder = {}; for (var i = 1; i <= 20; i++) if (i !== 5 && Math.random() < 0.5) o.felder[i] = FARBEN[(i + runde) % FARBEN.length]; }   // Federspitze bleibt
      var alt = bild.querySelector('svg'); s = LB.svg(o); if (alt) alt.replaceWith(s); else bild.insertBefore(s, marke);
    }
    function schleife() {
      if (!an || !d.art) return;
      runde++;
      if (d.art === 'elemente') {
        var e = ELEMENTE[runde % ELEMENTE.length], aus = {};
        LB.linien.forEach(function (l) { if (l[0] !== e[0]) aus[l[0]] = true; });
        neu({ aus: aus }); marke.textContent = e[1];
        fertig([zeichne(s.teile.linien[e[0]], 0, 1200)]).then(function () { setTimeout(schleife, 1100); });
        return;
      }
      neu();
      fertig(spiele(s, d.art)).then(function () { setTimeout(schleife, 1400); });
    }
    neu();
    if (d.art === 'elemente') marke.textContent = T('Fünf Elemente');
    if (d.art && !ruhig() && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        var war = an; an = es.some(function (x) { return x.isIntersecting; });
        if (an && !war) schleife();
      }, { threshold: 0.4 }).observe(fig);
    }
    return fig;
  }

  function galerie() {
    var sec = el('section', 'thema dz-galerie'); sec.id = 'ideen';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, T('Was wir mit dem Logo machen können')));
    k.appendChild(el('p', 'lead', T('Ein Zeichen, viele Gesichter: dieselben Formen, dieselben Felder – nur anders gefärbt, herausgenommen oder bewegt.')));
    kopf.appendChild(k); sec.appendChild(kopf);
    var raster = el('div', 'dz-raster'); KACHELN.forEach(function (d) { raster.appendChild(kachel(d)); }); sec.appendChild(raster);
    // Grössen
    var gr = el('div', 'dz-groessen'); gr.appendChild(el('span', 'dz-titel', T('Auch klein: 16 bis 96 Pixel')));
    var zeile = el('div', 'dz-zeile');
    [16, 24, 32, 48, 96].forEach(function (px) {
      ['hell', 'dunkel'].forEach(function (th) {
        var c = el('div', 'dz-klein ' + th);
        c.appendChild(window.CaelumLogoBau.svg({ zeichen: 'feder', linie: th === 'hell' ? '#262624' : '#FFF8F0', genau: true, groesse: px, label: T('Hauptlogo Caelum Library') }));
        c.appendChild(el('small', null, px + ' px')); zeile.appendChild(c);
      });
    });
    gr.appendChild(zeile); sec.appendChild(gr);
    return sec;
  }

  function regeln() {
    var sec = el('section', 'thema dz-regeln'); sec.id = 'regeln';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, T('Drei Regeln')));
    kopf.appendChild(k); sec.appendChild(kopf);
    var ol = el('ol', 'vi-schritte');
    [[T('Das Original bleibt der Träger'), T('Alle Zeichen entstehen aus dem Siegel. Felder werden gefüllt, Formen herausgenommen – verschoben wird nichts.')],
     [T('Ein Strich für alles'), T('Neue Linien wie der Schlitz der Feder oder die Seiten im Buch haben denselben Strich wie das Siegel. Nie filigraner.')],
     [T('Immer farbig, immer anders'), T('Grund, Linie und Felder dürfen wechseln. Die Form bleibt erkennbar, auch mit 16 Pixeln.')]
    ].forEach(function (r) { var li = el('li'); li.appendChild(el('b', null, r[0])); li.appendChild(el('span', null, r[1])); ol.appendChild(li); });
    sec.appendChild(ol);
    return sec;
  }

  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul.designer = function (s) {
    if (!window.CaelumLogoBau) return;
    s.appendChild(werkbank()); s.appendChild(galerie()); s.appendChild(regeln());
  };
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'designer' }));
})();
