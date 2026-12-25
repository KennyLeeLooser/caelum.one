// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/vermessung/ – OCR-Vermessung im Vektorbereich: Soll (Vektor-Textebene) gegen Ist (Erkennung), Kante für Kante in px (300 dpi) und mm.
// Seit v3 echt gemessen: Caelum Vision liest ein eigenes, künstliches Test-PDF (beispiel-1.pdf) – Soll aus „nachzeichnen“, Ist aus „woerter“
// (sauber gerendert und als nachgestellter Scan). Erzeugt mit CaelumVision/tools/web-vermessung/erzeugen.mjs → beispiel-1.json.
// Über 0 Lernschritte zeigt ein Modell, wohin das Lernen führen soll (simuliert, so beschriftet).
// Lernproben „caelum-vektor-lernprobe/1“ nur mit ausdrücklicher Einwilligung (Entscheid Kenny 05.12.2026: anonym, nie Kundendaten);
// solange kein Empfänger (ZIEL) eingerichtet ist, wird nichts gesendet. Schnittstelle: window.CaelumVektorLernen.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Auftrag Kenny 05.12.2026 „Vermessung OCR im Vektorbereich“; Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  var PX_MM = 300 / 25.4;                       // 300 dpi: 1 mm = 11,81 px
  var SCHRITTE = 4000;                          // wie Lerntest T1 (4000 Schritte)
  var DATEN = '/labor/vermessung/beispiel-1.json?v=1';
  var ZIEL = '';                                // Empfänger der Lernproben: noch keiner eingerichtet (dann auch CSP connect-src + Datenschutz)
  var EINWILLIGUNG = 'caelum-vektor-lernen-einwilligung';

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }   // Klassen ohne Text-Ternär (sonst hält das Sprach-Prüfskript sie für Texte)
  function zahl(v, st) { return v.toLocaleString(document.documentElement.lang || 'de', { minimumFractionDigits: st, maximumFractionDigits: st }); }

  // fester Zufall (gleiches Modell bei jedem Besuch)
  var saat = 20261205;
  function zufall() { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; }
  function normal() { var u = Math.max(zufall(), 1e-9), v = zufall(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // Modell über die Lernschritte (Form wie T1): echte Abweichung schrumpft, nicht gefundene Wörter tauchen auf
  function sigma(t) { return 0.5 + 6.5 * Math.exp(-t / 700); }                 // px je Kante (nur Modell-Kästen)
  function schrumpf(t) { return sigma(t) / sigma(0); }
  function pNeu(t) { return 0.96 * (1 - Math.exp(-t / 800)); }

  function einwilligung() { try { return localStorage.getItem(EINWILLIGUNG) === 'ja'; } catch (e) { return false; } }
  function setzeEinwilligung(ja) {
    try { if (ja) localStorage.setItem(EINWILLIGUNG, 'ja'); else localStorage.removeItem(EINWILLIGUNG); } catch (e) { /* privater Modus: nur für diesen Tab */ }
    document.dispatchEvent(new CustomEvent('caelum-vektor-einwilligung', { detail: ja }));
  }

  var proben = [];
  var FORMAT = 'caelum-vektor-lernprobe/1';
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  window.CaelumVektorLernen = {
    format: FORMAT,
    // Lernprobe (alle Lagen in mm im Seitenrahmen des Test-PDFs, Ursprung oben links, y nach unten, achsparallel):
    // { format, quelle, plan, messung: 'pdf'|'scan', dpi, schritt, wort: { id, text, winkel }, soll, vorher, nachher: {x0,y0,x1,y1},
    //   abweichung_px: { vorher, nachher } }  – keine Zeit, keine Kennung des Besuchers, keine Kundendaten.
    proben: function () { return kopie(proben); },
    leeren: function () { proben.length = 0; document.dispatchEvent(new CustomEvent('caelum-vektor-probe', { detail: null })); },
    einwilligung: einwilligung,
    // Senden nur mit Einwilligung und eingerichtetem Empfänger – heute ist keiner eingerichtet, also nie.
    senden: function () {
      if (!einwilligung()) return Promise.reject(new Error('Keine Einwilligung'));
      if (!ZIEL) return Promise.reject(new Error('Kein Empfänger eingerichtet'));
      return fetch(ZIEL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer',
                           body: JSON.stringify({ format: FORMAT, proben: proben }) });
    }
  };

  function mount(sektion) {
    // Modul direkt unter den Kopf der Seite (vor den Ausblick-Karten)
    var kopf = document.querySelector('#bereich > .kopf');
    if (kopf && kopf.nextSibling !== sektion) kopf.parentNode.insertBefore(sektion, kopf.nextSibling);
    sektion.classList.add('vm');
    sektion.id = 'messen';

    sektion.appendChild(el('h2', null, T('Messen am Beispielplan')));
    sektion.appendChild(el('p', 'vm-hinweis', T('Der Plan ist selbst gezeichnet und künstlich. Grün ist die Lage aus der Vektor-Textebene des Test-PDFs (Soll), orange das, was Caelum Vision im Bild liest (Ist). Bei 0 Lernschritten ist alles echt gemessen; darüber zeigt ein Modell, wohin das Lernen führen soll.')));

    // Quelle: sauberes PDF oder nachgestellter Scan
    var quelleBox = el('div', 'vm-quelle');
    quelleBox.setAttribute('role', 'group'); quelleBox.setAttribute('aria-label', T('Bildquelle'));
    var knoepfe = {};
    [['pdf', T('Sauberes PDF')], ['scan', T('Als Scan (gedreht, verrauscht)')]].forEach(function (q) {
      var b = el('button', 'vm-knopf', q[1]); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { setzeQuelle(q[0]); });
      knoepfe[q[0]] = b; quelleBox.appendChild(b);
    });
    var pdfLink = el('a', 'vm-pdf', T('Test-PDF ansehen')); pdfLink.href = '/labor/vermessung/beispiel-1.pdf';
    quelleBox.appendChild(pdfLink);
    var herkunft = el('p', 'vm-klein vm-herkunft');
    sektion.appendChild(quelleBox);
    sektion.appendChild(herkunft);

    // Regler
    var regler = el('div', 'vm-regler');
    var rl = el('label', null); rl.htmlFor = 'vm-schritte';
    rl.appendChild(el('span', null, T('Lernschritte'))); var rz = el('b', 'vm-zahl'); rl.appendChild(rz);
    var r = el('input'); r.type = 'range'; r.id = 'vm-schritte'; r.min = 0; r.max = SCHRITTE; r.step = 50; r.value = 0;
    var enden = el('div', 'vm-enden'); enden.appendChild(el('span', null, T('heute (echt gemessen)'))); enden.appendChild(el('span', null, T('gelernt (Modell)')));
    regler.appendChild(rl); regler.appendChild(r); regler.appendChild(enden);
    sektion.appendChild(regler);

    // Messwerte
    var werte = el('dl', 'vm-werte');
    function wert(name) { var d = el('div'); d.appendChild(el('dt', null, name)); var dd = el('dd'); d.appendChild(dd); werte.appendChild(d); return dd; }
    var wMittel = wert(T('Mittlere Abweichung je Kante')), wMax = wert(T('Grösste Abweichung')),
        wWaag = wert(T('Waagrecht gefunden')), wSenk = wert(T('Senkrecht gefunden')), wText = wert(T('Text richtig gelesen'));
    sektion.appendChild(werte);

    // Plan
    var buehne = el('div', 'vm-buehne');
    var plan = sv('svg', { viewBox: '4 4 190 106', class: 'vm-plan', role: 'group' });
    plan.setAttribute('aria-label', T('Beispiel-Schaltplan mit Soll- und Ist-Kästen'));
    var zeichnung = sv('g', { class: 'vm-zeichnung' }, plan);
    var schrift = sv('g', { class: 'vm-schrift' }, zeichnung);
    var kaesten = sv('g', { class: 'vm-kaesten' }, plan);
    buehne.appendChild(plan);

    var legende = el('ul', 'vm-legende');
    [['soll', T('Soll (Vektor)')], ['ist', T('Ist (Erkennung)')], ['modell', T('Ist (Modell)')], ['fehlt', T('nicht gefunden')]].forEach(function (p) {
      var li = el('li', 'vm-l-' + p[0]); li.appendChild(el('i')); li.appendChild(el('span', null, p[1])); legende.appendChild(li);
    });
    buehne.appendChild(legende);
    sektion.appendChild(buehne);

    // Lupe mit Pixelraster
    var lupeBox = el('div', 'vm-lupe');
    lupeBox.appendChild(el('h3', null, T('Lupe')));
    var lupeText = el('p', 'vm-lupe-wort');
    lupeBox.appendChild(lupeText);
    var lupe = sv('svg', { class: 'vm-lupe-bild', viewBox: '0 0 10 5' });
    lupe.setAttribute('aria-label', T('Lupe mit Pixelraster'));
    var defs = sv('defs', {}, lupe);
    var raster = sv('pattern', { id: 'vm-pixel', width: 1 / PX_MM, height: 1 / PX_MM, patternUnits: 'userSpaceOnUse' }, defs);
    sv('path', { d: 'M ' + 1 / PX_MM + ' 0 L 0 0 0 ' + 1 / PX_MM, class: 'vm-pixel-linie' }, raster);
    var lupeInhalt = sv('g', {}, lupe);
    var lupeRahmen = sv('g', {}, lupeInhalt);
    var lupeKaesten = sv('g', { class: 'vm-kaesten' }, lupe);
    sv('rect', { x: -50, y: -50, width: 300, height: 220, fill: 'url(#vm-pixel)', class: 'vm-pixel' }, lupe);
    lupeBox.appendChild(lupe);
    var gelesen = el('p', 'vm-gelesen'); lupeBox.appendChild(gelesen);
    var kanten = el('dl', 'vm-kanten'); lupeBox.appendChild(kanten);
    lupeBox.appendChild(el('p', 'vm-klein', T('Ein Pixel = 1/300 Zoll = 0,085 mm')));
    sektion.appendChild(lupeBox);

    // Lernproben und Einwilligung
    var lern = el('div', 'vm-lern');
    lern.appendChild(el('h3', null, T('Kasten selbst anpassen')));
    lern.appendChild(el('p', 'vm-klein', T('Ziehe einen orangen Kasten auf den grünen oder nimm die Pfeiltasten (mit Umschalt in Millimeterschritten). Jede Bewegung wird zu einer Lernprobe.')));
    var zaehler = el('p', 'vm-zaehler'); zaehler.appendChild(el('span', null, T('Lernproben in diesem Browser'))); var zz = el('b', null, '0'); zaehler.appendChild(zz);
    lern.appendChild(zaehler);
    var det = el('details'); det.appendChild(el('summary', null, T('Letzte Lernprobe')));
    var pre = el('pre', 'vm-json'); det.appendChild(pre); lern.appendChild(det);
    var leer = el('button', 'vm-knopf', T('Proben löschen')); leer.type = 'button';
    leer.addEventListener('click', function () { window.CaelumVektorLernen.leeren(); });
    lern.appendChild(leer);

    var ew = el('div', 'vm-einwilligung');
    ew.appendChild(el('h4', null, T('Beim Lernen mithelfen?')));
    ew.appendChild(el('p', 'vm-klein', T('Mit deiner ausdrücklichen Einwilligung dürfen deine Lernproben anonym an Caelum gehen, um die Texterkennung zu verbessern. Es sind nur Kästen auf diesem künstlichen Plan – keine Kundendaten, keine Kennung, keine Uhrzeit. Du kannst jederzeit widerrufen.')));
    var ewStand = el('p', 'vm-ew-stand'); ew.appendChild(ewStand);
    ew.appendChild(el('p', 'vm-klein vm-still', T('Zurzeit ist noch kein Empfänger eingerichtet – es wird nichts gesendet. Die Proben bleiben in diesem Tab und sind beim Neuladen weg.')));
    var ewKnopf = el('button', 'vm-knopf'); ewKnopf.type = 'button';
    var ewJa = el('span', null, T('Einwilligen')), ewNein = el('span', null, T('Einwilligung widerrufen'));
    var ewText1 = el('span', null, T('Du hast eingewilligt.')), ewText0 = el('span', null, T('Keine Einwilligung – alles bleibt in diesem Tab.'));
    ewKnopf.appendChild(ewJa); ewKnopf.appendChild(ewNein);
    ewStand.appendChild(ewText1); ewStand.appendChild(ewText0);
    ewKnopf.addEventListener('click', function () { setzeEinwilligung(!einwilligung()); });
    var ewZeile = el('div', 'vm-ew-zeile'); ewZeile.appendChild(ewKnopf);
    var dsLink = el('a', null, T('Datenschutz')); dsLink.href = '/datenschutz.html#lernen'; ewZeile.appendChild(dsLink);
    ew.appendChild(ewZeile);
    lern.appendChild(ew);
    function ewZeigen() {
      var ja = einwilligung();
      ewJa.hidden = ja; ewNein.hidden = !ja; ewText1.hidden = !ja; ewText0.hidden = ja;
      ew.classList.toggle('vm-ew-an', ja);
    }
    document.addEventListener('caelum-vektor-einwilligung', ewZeigen);
    window.addEventListener('storage', function (e) { if (e.key === EINWILLIGUNG) ewZeigen(); });
    ewZeigen();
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

    // ---- Zustand ----
    var D = null, worte = [], quelle = 'pdf', schritt = 0, auswahl = null;
    function kasten(a) { return { x0: a[0], y0: a[1], x1: a[2], y1: a[3] }; }
    function echt(w) { return D.messungen[quelle].ist[w.i]; }
    function istBox(w) {
      var m = echt(w), e = w.extra, s = w.soll, b;
      if (m) {
        var k = schrumpf(schritt), q = kasten(m.box);
        b = { x0: s.x0 + (q.x0 - s.x0) * k, y0: s.y0 + (q.y0 - s.y0) * k, x1: s.x1 + (q.x1 - s.x1) * k, y1: s.y1 + (q.y1 - s.y1) * k };
      } else if (w.u < pNeu(schritt)) {
        var sg = sigma(schritt) / PX_MM;
        b = { x0: s.x0 + w.n[0] * sg, y0: s.y0 + w.n[1] * sg, x1: s.x1 + w.n[2] * sg, y1: s.y1 + w.n[3] * sg };
      } else return null;
      return { x0: b.x0 + e[0], y0: b.y0 + e[1], x1: b.x1 + e[0], y1: b.y1 + e[1] };
    }
    function modell(w) { return !echt(w) || schritt > 0; }
    function textRichtig(w) { var m = echt(w); return m ? (m.gleich || schritt >= 1500) : !!istBox(w); }
    function abw(w, b) { return [b.x0 - w.soll.x0, b.y0 - w.soll.y0, b.x1 - w.soll.x1, b.y1 - w.soll.y1].map(function (d) { return d * PX_MM; }); }
    function mittel(a) { return a.reduce(function (s, d) { return s + Math.abs(d); }, 0) / a.length; }
    function rechteck(b, cls, parent) {
      return sv('rect', { x: b.x0, y: b.y0, width: Math.max(b.x1 - b.x0, 0.05), height: Math.max(b.y1 - b.y0, 0.05), class: cls }, parent);
    }

    function aufbauen(d) {
      D = d;
      d.linien.forEach(function (l) { sv('polyline', { points: l.map(function (p) { return p.join(','); }).join(' ') }, zeichnung); });
      d.kaesten.forEach(function (k) { sv('rect', { x: k[0], y: k[1], width: k[2], height: k[3] }, zeichnung); });
      d.kreise.forEach(function (k) { sv('circle', { cx: k[0], cy: k[1], r: k[2], class: wenn(k[2] < 2, 'vm-punkt') }, zeichnung); });
      worte = d.woerter.map(function (w, i) {
        var s = kasten(w.soll), lang = w.winkel ? s.y1 - s.y0 : s.x1 - s.x0;
        var g = sv('g', { transform: 'rotate(' + w.winkel + ' ' + w.x + ' ' + w.y + ')' }, schrift);
        var t = sv('text', { x: w.x, y: w.y, 'font-size': w.fs, textLength: lang, lengthAdjust: 'spacingAndGlyphs' }, g);
        t.textContent = w.text;
        return { i: i, id: 'w' + (i + 1), text: w.text, x: w.x, y: w.y, winkel: w.winkel, soll: s,
                 n: [normal(), normal(), normal(), normal()], u: zufall(), extra: [0, 0] };
      });
      lupeRahmen.appendChild(zeichnung.cloneNode(true));
      auswahl = worte.filter(function (w) { return echt(w); })[1] || worte[0];
      setzeQuelle('pdf');
    }

    function setzeQuelle(q) {
      quelle = q;
      Object.keys(knoepfe).forEach(function (k) { knoepfe[k].setAttribute('aria-pressed', String(k === q)); });
      worte.forEach(function (w) { w.extra = [0, 0]; });
      herkunft.textContent = '';
      herkunft.appendChild(el('span', null, T('Echt gemessen mit Caelum Vision (Windows-Texterkennung, 300 dpi)')));
      herkunft.appendChild(document.createTextNode(' · ' + zahl(D.messungen[q].ms, 0) + ' ms'));
      zeichnen();
    }

    function zeichnen() {
      if (!D) return;
      kaesten.textContent = '';
      var alle = [], waag = 0, nW = 0, senk = 0, nS = 0, richtig = 0;
      worte.forEach(function (w) {
        var b = istBox(w), da = !!b;
        if (w.winkel) { nS++; if (da) senk++; } else { nW++; if (da) waag++; }
        if (da && textRichtig(w)) richtig++;
        rechteck(w.soll, 'vm-soll' + wenn(!da, ' vm-fehlt') + wenn(w === auswahl, ' vm-wahl'), kaesten);
        if (da) {
          var r = rechteck(b, 'vm-ist' + wenn(modell(w), ' vm-modell') + wenn(w === auswahl, ' vm-wahl'), kaesten);
          r.setAttribute('tabindex', '0'); r.setAttribute('data-id', w.id);
          r.setAttribute('role', 'button'); r.setAttribute('aria-label', w.text);
          alle = alle.concat(abw(w, b));
        } else {
          var z = rechteck(w.soll, 'vm-treffer', kaesten); z.setAttribute('data-id', w.id);
        }
      });
      var m = alle.length ? mittel(alle) : 0, mx = alle.reduce(function (s, d) { return Math.max(s, Math.abs(d)); }, 0);
      rz.textContent = zahl(schritt, 0);
      wMittel.textContent = zahl(m, 2) + ' px · ' + zahl(m / PX_MM, 3) + ' mm';
      wMax.textContent = zahl(mx, 2) + ' px · ' + zahl(mx / PX_MM, 3) + ' mm';
      wWaag.textContent = waag + ' / ' + nW;
      wSenk.textContent = senk + ' / ' + nS;
      wText.textContent = richtig + ' / ' + worte.length;
      sektion.classList.toggle('vm-modell-an', schritt > 0);
      lupeZeichnen();
    }

    // Lupe: Wort immer waagrecht zeigen – Inhalt um den Wortpunkt zurückdrehen, Kästen im gedrehten Rahmen neu umschliessen
    function dreh(w, x, y) {
      var a = -w.winkel * Math.PI / 180, dx = x - w.x, dy = y - w.y;
      return [w.x + dx * Math.cos(a) - dy * Math.sin(a), w.y + dx * Math.sin(a) + dy * Math.cos(a)];
    }
    function ansicht(w, b) {
      var p = [dreh(w, b.x0, b.y0), dreh(w, b.x1, b.y0), dreh(w, b.x0, b.y1), dreh(w, b.x1, b.y1)];
      var xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
      return { x0: Math.min.apply(null, xs), y0: Math.min.apply(null, ys), x1: Math.max.apply(null, xs), y1: Math.max.apply(null, ys) };
    }
    var KANTEN = [T('links'), T('oben'), T('rechts'), T('unten')];
    function lupeZeichnen() {
      lupeKaesten.textContent = ''; kanten.textContent = ''; gelesen.textContent = '';
      if (!auswahl) { lupe.classList.add('leer'); return; }
      lupe.classList.remove('leer');
      var w = auswahl, s = ansicht(w, w.soll), ib = istBox(w), b = ib && ansicht(w, ib), rand = 1.6;
      var u = b ? { x0: Math.min(s.x0, b.x0), y0: Math.min(s.y0, b.y0), x1: Math.max(s.x1, b.x1), y1: Math.max(s.y1, b.y1) } : s;
      lupeInhalt.setAttribute('transform', 'rotate(' + (-w.winkel) + ' ' + w.x + ' ' + w.y + ')');
      lupe.setAttribute('viewBox', [u.x0 - rand, u.y0 - rand, u.x1 - u.x0 + 2 * rand, u.y1 - u.y0 + 2 * rand].join(' '));
      lupeText.textContent = w.text;
      rechteck(s, 'vm-soll', lupeKaesten);
      var m = echt(w);
      if (b) {
        rechteck(b, 'vm-ist' + wenn(modell(w), ' vm-modell'), lupeKaesten);
        var a = [b.x0 - s.x0, b.y0 - s.y0, b.x1 - s.x1, b.y1 - s.y1].map(function (d) { return d * PX_MM; });
        KANTEN.forEach(function (k, i) {
          var d = el('div'); d.appendChild(el('dt', null, k));
          d.appendChild(el('dd', wenn(Math.abs(a[i]) < 1, 'vm-gut'), (a[i] < 0 ? '−' : '+') + zahl(Math.abs(a[i]), 2) + ' px'));
          kanten.appendChild(d);
        });
        if (m && schritt === 0) {
          gelesen.appendChild(el('span', null, T('Gelesen:')));
          gelesen.appendChild(el('b', wenn(!m.gleich, 'vm-falsch'), ' ' + m.text + ' '));
          gelesen.appendChild(el('span', wenn(!m.gleich, 'vm-falsch'), m.gleich ? T('richtig') : T('falsch gelesen')));
        } else gelesen.appendChild(el('span', 'vm-klein', T('Kasten aus dem Modell (simuliert)')));
      } else {
        var d = el('div', 'vm-fehlt-text'); d.appendChild(el('dd', null, T('nicht gefunden'))); kanten.appendChild(d);
      }
    }

    function wortVon(ziel) { var id = ziel && ziel.getAttribute && ziel.getAttribute('data-id'); return worte.filter(function (w) { return w.id === id; })[0]; }
    function waehle(w) { auswahl = w; zeichnen(); }

    // ---- Lernprobe aus einer Vektor-Bewegung ----
    function probe(w, vorher) {
      var nachher = istBox(w), rund = function (b) { var o = {}; for (var k in b) o[k] = Math.round(b[k] * 1000) / 1000; return o; };
      var p = { format: FORMAT, quelle: 'caelum.one/labor/vermessung', plan: D.plan, messung: quelle, dpi: 300, schritt: schritt,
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

    // Ziehen (Zeiger) – Seitenrahmen über die Bildschirm-Matrix der Zeichnung
    var zug = null;
    function lokal(ev) {
      var m = kaesten.getScreenCTM(); if (!m) return null;
      var p = plan.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; p = p.matrixTransform(m.inverse());
      return [p.x, p.y];
    }
    kaesten.addEventListener('pointerdown', function (ev) {
      var w = wortVon(ev.target); if (!w) return;
      waehle(w);
      if (!ev.target.classList.contains('vm-ist')) return;
      var p = lokal(ev); if (!p) return;
      ev.preventDefault();
      zug = { w: w, start: p, extra: w.extra.slice(), vorher: istBox(w), id: ev.pointerId };
      plan.setPointerCapture(ev.pointerId);
    });
    plan.addEventListener('pointermove', function (ev) {
      if (!zug || ev.pointerId !== zug.id) return;
      var p = lokal(ev); if (!p) return;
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
      w.extra = [w.extra[0] + d[0] * st, w.extra[1] + d[1] * st];
      auswahl = w; zeichnen(); probe(w, vorher); fokus(w);
    });

    r.addEventListener('input', function () {
      schritt = Number(r.value);
      worte.forEach(function (w) { w.extra = [0, 0]; });   // neuer Lernstand: eigene Korrekturen gelten nur für den alten
      zeichnen();
    });

    fetch(DATEN, { credentials: 'omit' }).then(function (a) { if (!a.ok) throw new Error(a.status); return a.json(); }).then(aufbauen)
      .catch(function () { herkunft.textContent = T('Die Messdaten konnten nicht geladen werden.'); });
    // Sprache gewechselt: Zahlen neu formatieren
    document.addEventListener('caelum-sprache', function () { if (D) setzeQuelle(quelle); });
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
