// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Seite /geokern/: zeichnet echte Fahrten als Linie nach (Wunsch Kenny: „die Strecke animieren und in caelum.one zeigen“).
// Die Daten (Format caelum-geo-gps-schau/1) enthalten keinen Ort: Meter um die Bildmitte, Sekunden seit dem ersten gezeigten
// Punkt, Tempo und je Punkt die Art (n = zum ersten Mal, b = schon gefahren, f = ohne Strasse, k = ohne Karte). Die Form ist
// verbogen; die Summen der Datei (echte Meter) geben den Zählern das Mass.
// Kein Text im Bild – alle Wörter stehen in der Seite und gehen durch sprache.js. Keine Netzanfrage ausser der einen Datei.
// KI-Beitrag (Claude, GB-7) – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  var karte = document.getElementById('fahrten');
  if (!karte || !window.fetch || !karte.getAttribute('data-quelle')) return;
  var BASIS = (function () { try { return new URL('.', document.currentScript.src).href; } catch (e) { return '/assets/'; } })();
  var FAKTOR = 40;                       // so viel schneller als echt läuft die Zeit
  var ARTEN = ['n', 'b', 'f', 'k'];
  var $ = function (id) { return document.getElementById(id); };
  var bild = $('fahrt-bild'), stift = bild.getContext('2d'), regler = $('f-regler');
  var fahrten = [], gesamt = 0, zeit = 0, laeuft = false, letzter = 0, sichtbar = false, wunsch = true, daten = null;
  var zieht = false, ansage = -1;
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function farbe(name) { return getComputedStyle(karte).getPropertyValue(name).trim() || '#D97757'; }
  function sprache() { var l = document.documentElement.lang || 'de'; return l === 'de' ? 'de-CH' : l; }
  function zahl(w, stellen) {
    try { return w.toLocaleString(sprache(), { minimumFractionDigits: stellen, maximumFractionDigits: stellen }); }
    catch (e) { return w.toFixed(stellen); }
  }
  function km(m) { return zahl(m / 1000, 1) + ' km'; }
  function uhr(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  function istZahl(w) { return typeof w === 'number' && isFinite(w); }

  // Nur eine Datei, die ganz stimmt, wird gezeigt.
  function gueltig(d) {
    if (!d || d.format !== 'caelum-geo-gps-schau/1' || !Array.isArray(d.fahrten) || !d.fahrten.length) return false;
    return d.fahrten.every(function (f) {
      var n = f && Array.isArray(f.x) ? f.x.length : 0;
      if (n < 2 || !Array.isArray(f.y) || !Array.isArray(f.t) || !Array.isArray(f.v) || typeof f.art !== 'string') return false;
      if (f.y.length !== n || f.t.length !== n || f.v.length !== n || f.art.length !== n) return false;
      for (var i = 0; i < n; i++) {
        if (!istZahl(f.x[i]) || !istZahl(f.y[i]) || !istZahl(f.t[i]) || !istZahl(f.v[i]) || ARTEN.indexOf(f.art.charAt(i)) < 0) return false;
        if (i && f.t[i] < f.t[i - 1]) return false;
      }
      return f.t[n - 1] > 0;
    });
  }

  function vorbereiten(d) {
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, start = 0;
    d.fahrten.forEach(function (f) {
      for (var i = 0; i < f.x.length; i++) {
        x0 = Math.min(x0, f.x[i]); x1 = Math.max(x1, f.x[i]); y0 = Math.min(y0, f.y[i]); y1 = Math.max(y1, f.y[i]);
      }
    });
    var b = x1 - x0, h = y1 - y0, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    var hoch = h >= b;                                   // immer hochkant: liegt die Fahrt quer, wird sie gedreht
    d.fahrten.forEach(function (f) {
      var n = f.x.length, i, x = [], y = [], summe = { n: [0], b: [0], f: [0], k: [0] }, luecke = {};
      (Array.isArray(f.luecken) ? f.luecken : []).forEach(function (j) { luecke[j] = true; });
      for (i = 0; i < n; i++) { x.push(hoch ? f.x[i] - mx : -(f.y[i] - my)); y.push(hoch ? f.y[i] - my : f.x[i] - mx); }
      for (i = 1; i < n; i++) {
        var schritt = luecke[i] ? 0 : Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
        ARTEN.forEach(function (a) { summe[a].push(summe[a][i - 1] + (f.art.charAt(i) === a ? schritt : 0)); });
      }
      // Das Bild ist nicht massstäblich: die Summen der Datei (echte Meter) geben jeder Art ihr Mass.
      var soll = { n: f.neu_m, b: f.bekannt_m, f: f.frei_m, k: f.ohne_karte_m };
      ARTEN.forEach(function (a) {
        var ist = summe[a][n - 1], mass = ist > 0 && istZahl(soll[a]) && soll[a] >= 0 ? soll[a] / ist : 1;
        if (mass !== 1) summe[a] = summe[a].map(function (w) { return w * mass; });
      });
      fahrten.push({ x: x, y: y, t: f.t, v: f.v, art: f.art, luecke: luecke, summe: summe, start: start, dauer: f.t[n - 1] });
      start += f.t[n - 1];
    });
    gesamt = start;
    return { breite: hoch ? b : h, hoehe: hoch ? h : b };
  }

  function bis(f, a) { return f.summe[a][f.summe[a].length - 1]; }

  // Wo steht die Zeit? → Fahrt k, Punkt i (zuletzt erreicht) und Anteil a auf dem Weg zum nächsten Punkt
  function stelle(z) {
    var k = 0;
    while (k < fahrten.length - 1 && z >= fahrten[k].start + fahrten[k].dauer) k++;
    var f = fahrten[k], tt = Math.min(f.dauer, Math.max(0, z - f.start)), lo = 0, hi = f.t.length - 1;
    while (hi - lo > 1) { var mi = (lo + hi) >> 1; if (f.t[mi] <= tt) lo = mi; else hi = mi; }
    var spanne = f.t[hi] - f.t[lo], a = spanne > 0 ? (tt - f.t[lo]) / spanne : (tt >= f.t[hi] ? 1 : 0);
    if (f.luecke[hi]) a = a >= 1 ? 1 : 0;             // über eine Lücke wird nicht gefahren
    return { k: k, i: lo, a: Math.min(1, Math.max(0, a)), tt: tt };
  }

  function zeichnen() {
    if (!daten) return;
    var dpr = Math.min(3, window.devicePixelRatio || 1), b = bild.clientWidth, h = bild.clientHeight;
    if (!b || !h) return;
    if (bild.width !== Math.round(b * dpr) || bild.height !== Math.round(h * dpr)) { bild.width = Math.round(b * dpr); bild.height = Math.round(h * dpr); }
    stift.setTransform(dpr, 0, 0, dpr, 0, 0);
    stift.clearRect(0, 0, b, h);
    var rand = 16, mass = Math.min((b - 2 * rand) / Math.max(1, daten.breite), (h - 2 * rand) / Math.max(1, daten.hoehe));
    var px = function (x) { return b / 2 + x * mass; }, py = function (y) { return h / 2 - y * mass; };
    var s = stelle(zeit), offen = farbe('--offen');
    var farben = { n: farbe('--neu'), b: farbe('--bekannt'), f: farbe('--frei'), k: farbe('--ohne-karte') };
    var strich = { n: [], b: [], f: [6, 5], k: [2, 5] };
    stift.lineJoin = stift.lineCap = 'round';

    function linie(f, bisPunkt, anteil, bunt) {         // bunt false = alles in der Farbe „noch nicht gefahren“
      var ende = Math.min(f.x.length - 1, bisPunkt + (anteil > 0 ? 1 : 0)), an = false, art = '';
      function schluss() {
        if (!an) return;
        stift.strokeStyle = bunt ? farben[art] : offen;
        stift.lineWidth = bunt ? 3 : 2;
        stift.setLineDash(bunt ? strich[art] : []);
        stift.stroke();
        an = false;
      }
      for (var j = 1; j <= ende; j++) {
        var a = f.art.charAt(j);
        if (f.luecke[j]) { schluss(); continue; }       // über eine Lücke führt keine Linie
        if (!an || (bunt && a !== art)) {
          schluss();
          stift.beginPath();
          stift.moveTo(px(f.x[j - 1]), py(f.y[j - 1]));
          art = a; an = true;
        }
        if (j === bisPunkt + 1) {                       // das letzte Stück nur bis zum Auto
          stift.lineTo(px(f.x[j - 1] + (f.x[j] - f.x[j - 1]) * anteil), py(f.y[j - 1] + (f.y[j] - f.y[j - 1]) * anteil));
        } else stift.lineTo(px(f.x[j]), py(f.y[j]));
      }
      schluss();
      stift.setLineDash([]);
    }

    fahrten.forEach(function (f) { linie(f, f.x.length - 1, 0, false); });
    fahrten.forEach(function (f, k) {
      if (k < s.k) linie(f, f.x.length - 1, 0, true);
      else if (k === s.k) linie(f, s.i, s.a, true);
    });
    var f = fahrten[s.k], j = Math.min(f.x.length - 1, s.i + 1);
    var ax = f.x[s.i] + (f.x[j] - f.x[s.i]) * s.a, ay = f.y[s.i] + (f.y[j] - f.y[s.i]) * s.a;
    stift.beginPath(); stift.arc(px(ax), py(ay), 8, 0, 6.2832); stift.fillStyle = farbe('--grund'); stift.fill();
    stift.beginPath(); stift.arc(px(ax), py(ay), 5.5, 0, 6.2832); stift.fillStyle = farbe('--auto'); stift.fill();

    // Zähler: alles bis zur Stelle, frühere Fahrten ganz
    var m = { n: 0, b: 0, f: 0, k: 0 };
    fahrten.forEach(function (g, k) {
      ARTEN.forEach(function (a) {
        if (k < s.k) m[a] += bis(g, a);
        else if (k === s.k) m[a] += g.summe[a][s.i] + (g.summe[a][j] - g.summe[a][s.i]) * s.a;
      });
    });
    $('f-nr').textContent = (s.k + 1) + ' / ' + fahrten.length;
    $('f-zeit').textContent = uhr(s.tt);
    $('f-tempo').textContent = Math.round(f.v[s.i] + (f.v[j] - f.v[s.i]) * s.a) + ' km/h';
    $('f-strasse').textContent = km(m.n + m.b);
    $('f-neu').textContent = km(m.n);
    $('f-frei').textContent = Math.round(m.f) + ' m';
    $('f-guthaben').textContent = '+ ' + zahl(m.n / 100 * daten.verdienst, 1);
    if (!zieht) regler.value = String(Math.round(zeit / gesamt * 1000));
    var marke = Math.floor(s.tt / 30) + s.k * 100000;    // für Vorleser: nicht bei jedem Bild neu ansagen
    if (!laeuft || marke !== ansage) { ansage = marke; regler.setAttribute('aria-valuetext', (s.k + 1) + ' / ' + fahrten.length + ' · ' + uhr(s.tt)); }
  }

  function knopf() {
    var an = laeuft && wunsch;
    karte.querySelector('#f-spiel .an').hidden = !an;
    karte.querySelector('#f-spiel .aus').hidden = an;
  }
  function takt(jetzt) {
    if (!laeuft) return;
    if (sichtbar && wunsch && !document.hidden) {
      zeit += Math.min(0.1, (jetzt - letzter) / 1000) * FAKTOR;
      if (zeit >= gesamt) { zeit = gesamt; wunsch = false; }
      zeichnen();
    }
    letzter = jetzt;
    if (wunsch) requestAnimationFrame(takt); else { laeuft = false; knopf(); zeichnen(); }
  }
  function los() {
    if (zeit >= gesamt) zeit = 0;
    wunsch = true;
    if (!laeuft) { laeuft = true; letzter = performance.now(); requestAnimationFrame(takt); }
    knopf();
  }
  function halt() { wunsch = false; laeuft = false; knopf(); }

  function tabelle() {
    var tb = $('f-tabelle');
    while (tb.firstChild) tb.removeChild(tb.firstChild);
    fahrten.forEach(function (f, k) {
      var tr = document.createElement('tr');
      [String(k + 1), km(bis(f, 'n') + bis(f, 'b') + bis(f, 'f') + bis(f, 'k')), uhr(f.dauer) + ' min', km(bis(f, 'n'))].forEach(function (text, spalte) {
        var zelle = document.createElement(spalte ? 'td' : 'th');
        if (!spalte) zelle.scope = 'row';
        zelle.textContent = text;
        tr.appendChild(zelle);
      });
      tb.appendChild(tr);
    });
    Array.prototype.forEach.call(karte.querySelectorAll('.legende li[data-art]'), function (li) {
      var a = li.getAttribute('data-art');
      if (a.length === 1) li.hidden = !fahrten.some(function (f) { return f.art.indexOf(a) >= 0; });
    });
  }

  fetch(new URL(karte.getAttribute('data-quelle'), BASIS).href, { credentials: 'omit' })
    .then(function (r) { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(function (d) {
      if (!gueltig(d)) throw new Error('Format');
      var mass = vorbereiten(d);
      daten = { breite: mass.breite, hoehe: mass.hoehe, verdienst: istZahl(d.verdienst_je_100m_neu) ? d.verdienst_je_100m_neu : 0 };
      tabelle();
      karte.hidden = false;
      $('f-spiel').addEventListener('click', function () { if (laeuft && wunsch) halt(); else los(); });
      $('f-von-vorn').addEventListener('click', function () { zeit = 0; zeichnen(); los(); });
      regler.addEventListener('input', function () { halt(); zeit = gesamt * Number(regler.value) / 1000; zeichnen(); });
      regler.addEventListener('pointerdown', function () { zieht = true; });
      ['pointerup', 'pointercancel', 'blur'].forEach(function (was) { regler.addEventListener(was, function () { zieht = false; }); });
      window.addEventListener('resize', zeichnen);
      if (window.ResizeObserver) new ResizeObserver(zeichnen).observe(bild);
      if (window.MutationObserver) {                    // Sprachwechsel: Zahlen in der neuen Schreibweise
        new MutationObserver(function () { tabelle(); zeichnen(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
      }
      if (window.IntersectionObserver) {
        new IntersectionObserver(function (e) { sichtbar = e[e.length - 1].isIntersecting; }, { threshold: 0.2 }).observe(bild);
      } else sichtbar = true;
      if (ruhig) { zeit = gesamt; wunsch = false; zeichnen(); knopf(); return; }   // ohne Bewegung: fertiges Bild, Start nur per Knopf
      zeichnen();
      los();
    })
    .catch(function () { karte.hidden = true; });       // ohne Daten bleibt die Karte weg, die Login-Karte geht trotzdem
})();
