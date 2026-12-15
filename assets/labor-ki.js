// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/ki/ – KI auf eigenen Rechnern: Server nur mit Prozessor gegen Laptop mit Grafikkarte (Messung 15.12.2026, Ollama,
// Modelle mit 7 Mrd. Parametern, 4-Bit, 160 Token Antwort, Temperatur 0). Nur Bauteile, keine Gerätenamen, Adressen, Ports oder Pfade (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 15.12.2026 – Auftrag Kenny 15.12.2026 „Seite für caelum.one umbauen“; Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function zahl(x, st) {
    var l = document.documentElement.lang || 'de';
    try { return x.toLocaleString(l, { minimumFractionDigits: st, maximumFractionDigits: st }); } catch (e) { return x.toFixed(st); }
  }
  // Sätze mit Zahlen: über CaelumSprache.t übersetzen (Schlüssel = deutscher Satz mit {Platzhalter})
  function S(de, w) {
    if (window.CaelumSprache && window.CaelumSprache.t) return window.CaelumSprache.t(de, w);
    return de.replace(/\{(\w+)\}/g, function (m, k) { return w && k in w ? w[k] : m; });
  }
  function ruhig() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  // Gemessene Bestwerte in Token pro Sekunde (warm, Mittel der besten Läufe)
  var AUFBAU = [
    { name: T('Laptop mit Grafikkarte'), teil: 'NVIDIA RTX A5000 Laptop · 16 GB', cls: 'gpu' },
    { name: T('Server, nur Prozessor'), teil: 'Intel Xeon E5-2630 v3', cls: 'srv' },
    { name: T('Laptop, nur Prozessor'), teil: 'Intel Core i7-11850H', cls: 'cpu' }
  ];
  var MODELLE = [
    { name: 'Qwen 2.5 · 7B', werte: [65.5, 10.1, 7.1], laden: [4.6, 8.0] },
    { name: 'Mistral · 7B', werte: [70.0, 9.7, 7.0], laden: [3.5, 3.3] }
  ];
  // Server, Qwen 2.5 · 7B: Threads gegen Token pro Sekunde
  var THREADS = [[4, 6.39], [8, 10.12], [12, 9.98], [16, 1.57]];
  // Schätzung aus den Messungen (Tempo skaliert mit der Modellgrösse, weil die Speicherbandbreite bremst)
  var PLAN = [
    ['7B', 5, 10, [2, 2, 2]],
    ['14B', 10, 5, [1, 2, 2]],
    ['32B', 21, 2.3, [0.5, 2, 2]],
    ['70B', 43, 1.1, [0, 1, 2]],
    ['70B · 8 Bit', 76, 0.6, [0, 0, 1]]
  ];

  function mount(sektion) {
    var box = el('div', 'ki');
    var wahl = 0, laeuft = null;

    // ---- 1 · Tempo je Aufbau ----
    box.appendChild(el('h2', null, T('Wie schnell schreibt das Modell?')));
    box.appendChild(el('p', 'ki-hinweis', T('Dieselbe Frage an drei Aufbauten. Gezählt werden Token pro Sekunde, ein Token ist etwa ein Wortteil.')));
    var schalter = el('div', 'ki-schalter');
    schalter.setAttribute('role', 'group');
    schalter.setAttribute('aria-label', T('Modell wählen'));
    box.appendChild(schalter);
    var karte = el('div', 'ki-karte');
    var balken = el('div', 'ki-balken');
    karte.appendChild(balken);
    var fazit = el('p', 'ki-fazit');
    karte.appendChild(fazit);
    box.appendChild(karte);

    // ---- 2 · Schreibprobe ----
    var probe = el('div', 'ki-karte ki-probe');
    var pKopf = el('div', 'ki-probe-kopf');
    pKopf.appendChild(el('h3', null, T('Schreibprobe in echtem Tempo')));
    var start = el('button', 'ki-knopf', T('Starten'));
    start.type = 'button';
    pKopf.appendChild(start);
    probe.appendChild(pKopf);
    var bahnen = el('div', 'ki-bahnen');
    probe.appendChild(bahnen);
    box.appendChild(probe);

    // ---- 3 · Threads ----
    box.appendChild(el('h2', null, T('Mehr Threads sind nicht schneller')));
    box.appendChild(el('p', 'ki-hinweis', T('Der Server hat 8 Kerne und 16 Threads. Am schnellsten ist er mit 8: Mit 16 teilen sich zwei Threads einen Kern und warten aufeinander.')));
    var tKarte = el('div', 'ki-karte');
    box.appendChild(tKarte);

    // ---- 4 · Planung ----
    box.appendChild(el('h2', null, T('Was mehr Arbeitsspeicher bringt')));
    box.appendChild(el('p', 'ki-hinweis', T('Mehr Speicher macht ein Modell nicht schneller, er lässt nur grössere oder mehrere Modelle zu. Schätzung für den Server, aus den Messungen hochgerechnet.')));
    var plan = el('div', 'ki-karte ki-plan');
    box.appendChild(plan);
    box.appendChild(el('p', 'ki-klein', T('Wichtig beim Aufrüsten: alle vier Speicherkanäle gleich bestücken, sonst sinkt die Bandbreite und mit ihr das Tempo.')));

    sektion.appendChild(box);

    function baueSchalter() {
      schalter.textContent = '';
      MODELLE.forEach(function (m, i) {
        var b = el('button', 'ki-wahl' + (i === wahl ? ' an' : ''), m.name);
        b.type = 'button';
        b.setAttribute('aria-pressed', i === wahl ? 'true' : 'false');
        b.addEventListener('click', function () { wahl = i; stopp(); baue(); });
        schalter.appendChild(b);
      });
    }

    function baueBalken() {
      balken.textContent = '';
      var m = MODELLE[wahl], max = 75;
      AUFBAU.forEach(function (a, i) {
        var z = el('div', 'ki-zeile ' + a.cls);
        var n = el('div', 'ki-name');
        n.appendChild(el('b', null, a.name));
        n.appendChild(el('span', null, a.teil));
        z.appendChild(n);
        var spur = el('div', 'ki-spur');
        var f = el('i');
        f.style.width = (m.werte[i] / max * 100).toFixed(1) + '%';
        spur.appendChild(f);
        z.appendChild(spur);
        z.appendChild(el('div', 'ki-wert', zahl(m.werte[i], 1)));
        balken.appendChild(z);
      });
      var leg = el('p', 'ki-klein', T('Token pro Sekunde, mehr ist besser'));
      balken.appendChild(leg);
      var w = m.werte;
      fazit.textContent = S(T('Die Grafikkarte ist {a}-mal so schnell wie der Server, der Server {b}-mal so schnell wie der Laptop-Prozessor.'),
        { a: zahl(w[0] / w[1], 1), b: zahl(w[1] / w[2], 1) }) + ' '
        + S(T('Laden dauert {g} s mit Grafikkarte und {s} s auf dem Server.'), { g: zahl(m.laden[0], 1), s: zahl(m.laden[1], 1) });
    }

    var spuren = [];
    function baueBahnen() {
      bahnen.textContent = '';
      spuren = AUFBAU.map(function (a, i) {
        var b = el('div', 'ki-bahn ' + a.cls);
        var k = el('div', 'ki-bahn-kopf');
        k.appendChild(el('b', null, a.name));
        var uhr = el('span', 'ki-uhr', '');
        k.appendChild(uhr);
        b.appendChild(k);
        var t = el('p', 'ki-text');
        b.appendChild(t);
        bahnen.appendChild(b);
        return { text: t, uhr: uhr, tempo: MODELLE[wahl].werte[i] };
      });
    }
    // grob 3,5 Zeichen je Token (deutscher Text)
    var ZEICHEN = 3.5;
    function stopp() { if (laeuft) cancelAnimationFrame(laeuft); laeuft = null; }
    function los() {
      stopp(); baueBahnen();
      var PROBE = S(T('Ein Sprachmodell auf dem eigenen Rechner antwortet ohne Cloud. Die Daten bleiben im Haus, und das Tempo hängt vor allem an der Speicherbandbreite.'));
      if (ruhig()) { spuren.forEach(function (s) { s.text.textContent = PROBE; s.uhr.textContent = zahl(PROBE.length / ZEICHEN / s.tempo, 1) + ' s'; }); return; }
      var t0 = performance.now();
      var schritt = function (jetzt) {
        var sek = (jetzt - t0) / 1000, fertig = true;
        spuren.forEach(function (s) {
          var n = Math.min(PROBE.length, Math.floor(sek * s.tempo * ZEICHEN));
          s.text.textContent = PROBE.slice(0, n);
          var ziel = PROBE.length / ZEICHEN / s.tempo;
          s.uhr.textContent = zahl(Math.min(sek, ziel), 1) + ' s';
          if (n < PROBE.length) fertig = false;
        });
        laeuft = fertig ? null : requestAnimationFrame(schritt);
      };
      laeuft = requestAnimationFrame(schritt);
    }
    start.addEventListener('click', los);

    function baueThreads() {
      tKarte.textContent = '';
      var B = 520, H = 220, l = 44, u = 34, o = 14, max = 12;
      var svg = sv('svg', { viewBox: '0 0 ' + B + ' ' + H, role: 'img', 'aria-label': T('Säulen: Token pro Sekunde je Anzahl Threads') }, tKarte);
      [0, 4, 8, 12].forEach(function (v) {
        var y = H - u - v / max * (H - u - o);
        sv('line', { x1: l, x2: B - 8, y1: y, y2: y, 'class': 'ki-gitter' }, svg);
        var t = sv('text', { x: l - 8, y: y + 4, 'text-anchor': 'end', 'class': 'ki-achse' }, svg); t.textContent = v;
      });
      var breite = (B - l - 8) / THREADS.length;
      THREADS.forEach(function (p) {
        var i = THREADS.indexOf(p), x = l + i * breite + breite * 0.22, w = breite * 0.56;
        var h = p[1] / max * (H - u - o), y = H - u - h;
        var cls = 'ki-saeule';
        if (p[0] === 8) cls += ' best';
        if (p[0] === 16) cls += ' schlecht';
        sv('rect', { x: x, y: y, width: w, height: h, rx: 4, 'class': cls }, svg);
        var wt = sv('text', { x: x + w / 2, y: y - 6, 'text-anchor': 'middle', 'class': 'ki-sw' }, svg); wt.textContent = zahl(p[1], 1);
        var at = sv('text', { x: x + w / 2, y: H - u + 18, 'text-anchor': 'middle', 'class': 'ki-achse' }, svg); at.textContent = p[0];
      });
      tKarte.appendChild(el('p', 'ki-klein', T('Threads auf dem Server · Qwen 2.5 · 7B · Token pro Sekunde')));
    }

    function bewerte(v) {
      if (v >= 2) return ['ki-gut', '●●', T('mehrere gleichzeitig')];
      if (v >= 1) return ['ki-gut', '●', T('ein Modell')];
      if (v > 0) return ['ki-knapp', '◐', T('knapp, nur allein')];
      return ['ki-nein', '–', T('passt nicht')];
    }
    function bauePlan() {
      plan.textContent = '';
      var hulle = el('div', 'ki-tabelle-hulle');
      var t = el('table', 'ki-tabelle');
      t.appendChild(el('caption', null, T('Schätzung · Modelle mit 4 Bit, wenn nicht anders angegeben')));
      var k = el('tr');
      [T('Modell'), T('Speicher'), T('Tempo Server'), '32 GB', '64 GB', '128 GB'].forEach(function (s) { k.appendChild(el('th', null, s)); });
      t.appendChild(k);
      PLAN.forEach(function (r) {
        var tr = el('tr');
        tr.appendChild(el('th', null, r[0]));
        tr.appendChild(el('td', null, r[1] + ' GB'));
        tr.appendChild(el('td', null, '≈ ' + zahl(r[2], 1)));
        r[3].forEach(function (v) {
          var b = bewerte(v), td = el('td', b[0], b[1]);
          td.title = b[2];
          td.setAttribute('aria-label', b[2]);
          tr.appendChild(td);
        });
        t.appendChild(tr);
      });
      hulle.appendChild(t);
      plan.appendChild(hulle);
      var leg = el('p', 'ki-legende');
      [2, 1, 0.5, 0].forEach(function (v) { var b = bewerte(v), s = el('span', b[0]); s.appendChild(el('b', null, b[1])); s.appendChild(document.createTextNode(' ' + b[2])); leg.appendChild(s); });
      plan.appendChild(leg);
    }

    function baue() { baueSchalter(); baueBalken(); baueBahnen(); baueThreads(); bauePlan(); }
    document.addEventListener('caelum-sprache', function () { stopp(); baue(); });
    baue();
  }

  // Modul gleich unter den Kopf (wie Rechnernetz)
  function nachOben() {
    var s = document.querySelector('section[data-modul="ki"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).ki = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'ki' }));
})();
