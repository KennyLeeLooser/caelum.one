// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/goose/ – Goose-Leitstand im Relais-Stil (Auftrag Kenny 23.12.2026: „mit viel style wie relais“, Grafik mit dem Caelum Creator).
// Schaubild zum Ausprobieren: Lesen läuft durch, Ändern bleibt am Tor stehen, bis jemand wörtlich „ja“ sagt – dieselbe Regel wie in
// unserer Leitstelle. Läuft nur im Browser: keine Verbindung zu einem Rechner, Antworten sind Beispiele. Rechner nur als „Online-PC 1, 2 …“.
// Die Pixel-Gans zeichnen die Regeln des Caelum Creators (/apps/creator/pixel.js). Rahmen und Farben: /assets/relais.css.
// KI-Beitrag (Claude Opus 5.6, GB-7), 23.12.2026 – Freigabe durch Kenny Looser (GB-8) 23.12.2026 („Ja, veröffentlichen“).
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function sv(name, attr, eltern, text) {
    var e = document.createElementNS(NS, name);
    Object.keys(attr).forEach(function (k) { e.setAttribute(k, attr[k]); });
    if (text != null) e.textContent = text;
    eltern.appendChild(e); return e;
  }
  var LOGO = [
    ' ██████╗  ██████╗  ██████╗ ███████╗███████╗', '██╔════╝ ██╔═══██╗██╔═══██╗██╔════╝██╔════╝',
    '██║  ███╗██║   ██║██║   ██║███████╗█████╗  ', '██║   ██║██║   ██║██║   ██║╚════██║██╔══╝  ',
    '╚██████╔╝╚██████╔╝╚██████╔╝███████║███████╗', ' ╚═════╝  ╚═════╝  ╚═════╝ ╚══════╝╚══════╝'].join('\n');

  // ---------- Pixel-Gans: scharf → Pixel, mit den Regeln des Caelum Creators ----------
  function gans(leinwand) {
    var g = leinwand.getContext('2d'), bild = new Image(), W = leinwand.width, H = leinwand.height, lauf = 0;
    bild.onload = function () {
      import('/apps/creator/pixel.js').then(function (px) {
        function scharf() { g.clearRect(0, 0, W, H); g.drawImage(bild, 0, 0, 160, 160, 0, 0, W, H); }
        scharf();
        var klein = px.zellen({ w: W, h: H, px: g.getImageData(0, 0, W, H).data }, 40);
        px.palette(klein, '16');
        function zeige(p) {
          if (p > 0) scharf(); else g.clearRect(0, 0, W, H);
          px.zeichnen(g, px.schritte(klein, 'rieseln', p), klein.w, klein.h, W, H);
        }
        function spielen() {
          var nr = ++lauf, start = performance.now();
          if (ruhig) { zeige(0); return; }
          requestAnimationFrame(function bildchen(t) {
            if (nr !== lauf) return;
            var p = 1 - Math.min(1, Math.max(0, (t - start - 500) / 2200));
            zeige(p); if (p > 0) requestAnimationFrame(bildchen);
          });
        }
        leinwand.addEventListener('click', spielen);
        spielen();
      }).catch(function () { g.drawImage(bild, 0, 0, 160, 160, 0, 0, W, H); });
    };
    bild.src = '/assets/gans/gans-idle.png';
  }

  // ---------- Schaubild ----------
  // Zwei Anordnungen: breit von links nach rechts, schmal (Handy, Fold aussen) von oben nach unten mit grösserer Schrift
  var BREIT = {
    bild: '0 0 960 330', pc: [[20, 133], [20, 30], [20, 236]], pcMass: [190, 64], goose: [370, 105, 220, 120], modell: [750, 43, 190, 64], server: [750, 223, 190, 64],
    neben: [[[210, 62], [290, 62], [290, 165]], [[210, 268], [290, 268], [290, 165]]], tor: [680, 255], torText: [680, 296, 'middle'],
    wege: { herein: [[210, 165], [370, 165]], modell: [[590, 135], [650, 135], [650, 75], [750, 75]],
      tor: [[590, 195], [650, 195], [650, 255], [664, 255]], ziel: [[696, 255], [750, 255]] }
  };
  var SCHMAL = {
    bild: '0 0 400 470', pc: [[137, 10], [4, 10], [270, 10]], pcMass: [126, 44], goose: [50, 110, 300, 120], modell: [4, 380, 180, 74], server: [216, 380, 180, 74],
    neben: [[[67, 54], [67, 82], [200, 82]], [[333, 54], [333, 82], [200, 82]]], tor: [306, 306], torText: [282, 312, 'end'],
    wege: { herein: [[200, 54], [200, 110]], modell: [[94, 230], [94, 380]], tor: [[306, 230], [306, 290]], ziel: [[306, 322], [306, 380]] }
  };
  var schmalMq = window.matchMedia('(max-width: 640px)');
  function punkte(w) { return w.map(function (p) { return p.join(','); }).join(' '); }

  function mount(sektion) {
    bauen(sektion);
    schmalMq.addEventListener('change', function () { sektion.replaceChildren(); bauen(sektion); });   // Fold auf- oder zugeklappt
  }
  function bauen(sektion) {
    var schmal = schmalMq.matches, G = schmal ? SCHMAL : BREIT, WEGE = G.wege;
    var box = el('div', 'goose-leitstand');
    var buehne = el('div', 'relais-buehne');
    var kopf = el('div', 'gl-kopf');
    var leinwand = el('canvas', 'gl-gans'); leinwand.width = 160; leinwand.height = 160;
    leinwand.setAttribute('role', 'img'); leinwand.setAttribute('aria-label', T('Pixel-Gans, gestaltet mit dem Caelum Creator'));
    kopf.appendChild(leinwand);
    var rechts = el('div', 'gl-titel');
    var logo = el('pre', 'gl-logo', LOGO); logo.setAttribute('aria-hidden', 'true'); rechts.appendChild(logo);
    rechts.appendChild(el('p', 'gl-unter', T('Leitstand zum Ausprobieren – nur ein Schaubild, ohne Verbindung zu unseren Rechnern')));
    kopf.appendChild(rechts); buehne.appendChild(kopf);

    var svg = sv('svg', { viewBox: G.bild, 'class': 'relais-bild' + (schmal ? ' gl-schmal' : ''), role: 'img', 'aria-label': T('Weg eines Auftrags: Rechner, Goose, Sprachmodell, Tor, Server') }, buehne);
    var linien = {};
    G.neben.forEach(function (w) { sv('polyline', { points: punkte(w), 'class': 'weg frei' }, svg); });
    Object.keys(WEGE).forEach(function (k) { linien[k] = sv('polyline', { points: punkte(WEGE[k]), 'class': 'weg' }, svg); });
    function kasten(m, cls, titel, unter) {
      sv('rect', { x: m[0], y: m[1], width: m[2], height: m[3], rx: 10, 'class': 'kasten ' + cls }, svg);
      sv('text', { x: m[0] + (schmal ? 10 : 16), y: m[1] + 28, 'class': 'gl-t-' + cls }, svg, titel);
      if (unter) sv('text', { x: m[0] + (schmal ? 10 : 16), y: m[1] + (schmal ? 52 : 48), 'class': 'klein' }, svg, unter);
    }
    [['Online-PC 3', T('Arbeitsrechner')], ['Online-PC 4', T('Arbeitsrechner')], [T('Handy'), T('unterwegs')]].forEach(function (n, i) {
      kasten(G.pc[i].concat(G.pcMass), 'pc', n[0], schmal ? '' : n[1]);
    });
    kasten(G.goose, 'goose', 'GOOSE', T('versteht, liest, fragt'));
    var stand = sv('text', { x: G.goose[0] + (schmal ? 10 : 16), y: G.goose[1] + 92, 'class': 'zustand grau' }, svg, T('bereit'));
    kasten(G.modell, 'pc', T('Sprachmodell'), 'Online-PC 1');
    kasten(G.server, 'pc', 'Online-PC 2', T('Server'));
    var tx = G.tor[0], ty = G.tor[1];
    var tor = sv('path', { d: 'M' + tx + ' ' + (ty - 16) + ' l16 16 l-16 16 l-16 -16 Z', 'class': 'gl-tor' }, svg);
    var torText = sv('text', { x: G.torText[0], y: G.torText[1], 'class': 'klein', 'text-anchor': G.torText[2] }, svg, T('dein Ja'));
    var punkt = sv('circle', { r: 7, cx: -20, cy: -20, 'class': 'gl-punkt' }, svg);
    box.appendChild(buehne);

    var knoepfe = el('div', 'relais-knoepfe');
    function knopf(text, fn, eltern) { var b = el('button', null, text); b.type = 'button'; b.addEventListener('click', fn); (eltern || knoepfe).appendChild(b); return b; }
    knopf(T('Lesen: Status vom Server'), function () { starten(false); });
    knopf(T('Ändern: Handy-Spiegel einschalten'), function () { starten(true); });
    buehne.appendChild(knoepfe);
    var frage = el('div', 'relais-knoepfe gl-frage'); frage.hidden = true;
    frage.appendChild(el('span', null, T('Freigeben?')));
    ['ja', 'los', 'nein'].forEach(function (w) { knopf(w, function () { antwort(w); }, frage); });
    buehne.appendChild(frage);

    var mon = el('div', 'relais-monitor gl-monitor'), pre = el('pre');
    pre.setAttribute('role', 'log'); pre.setAttribute('aria-live', 'polite'); pre.tabIndex = 0;
    mon.appendChild(pre); box.appendChild(mon);
    // Zeile aus Paaren [Klasse, Text]; jeder Teil ein eigener Knoten, weil sprache.js nur ganze Knoten übersetzt
    function zeile() {
      var z = el('div'); Array.prototype.forEach.call(arguments, function (t) { z.appendChild(el('span', t[0], t[1])); });
      pre.appendChild(z); while (pre.childNodes.length > 40) pre.removeChild(pre.firstChild);
      pre.scrollTop = pre.scrollHeight;
    }
    function abschnitt(name, cls) { zeile(['d', '┤ '], [cls || 'gl-l', name], ['d', ' ├']); }

    // ---------- Ablauf ----------
    var lauf = 0, wartet = false;
    function lage(text, cls) { stand.textContent = text; stand.setAttribute('class', 'zustand ' + cls); }
    function an(k, ja) { linien[k].setAttribute('class', 'weg' + (ja ? ' aktiv puls' : '')); }
    function torSetzen(cls, text) { tor.setAttribute('class', 'gl-tor ' + cls); torText.textContent = text; }
    function fahren(nr, k, zurueck) {   // Punkt fährt einen Weg ab; veralteter Lauf bricht ab
      return new Promise(function (fertig, weg) {
        var w = zurueck ? WEGE[k].slice().reverse() : WEGE[k], lang = [0], i;
        for (i = 1; i < w.length; i++) lang.push(lang[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]));
        var gesamt = lang[lang.length - 1], start = performance.now(), dauer = ruhig ? 1 : Math.max(220, gesamt * 3);
        an(k, true);
        requestAnimationFrame(function schritt(t) {
          if (nr !== lauf) { weg(new Error('neu')); return; }
          var d = Math.min(1, Math.max(0, (t - start) / dauer)) * gesamt;
          for (i = 1; i < w.length - 1 && d > lang[i]; i++);
          var f = (d - lang[i - 1]) / (lang[i] - lang[i - 1] || 1);
          punkt.setAttribute('cx', w[i - 1][0] + (w[i][0] - w[i - 1][0]) * f);
          punkt.setAttribute('cy', w[i - 1][1] + (w[i][1] - w[i - 1][1]) * f);
          if (d < gesamt) requestAnimationFrame(schritt); else { an(k, false); fertig(); }
        });
      });
    }
    function wegstellen() { punkt.setAttribute('cx', -20); punkt.setAttribute('cy', -20); }
    function neu() { wartet = false; frage.hidden = true; wegstellen(); Object.keys(WEGE).forEach(function (k) { an(k, false); }); return ++lauf; }
    function still(e) { if (e.message !== 'neu') throw e; }

    function starten(aendern) {
      var nr = neu(), satz = aendern ? T('zeig mir das handy') : T('status vom server'), befehl = aendern ? 'spiegel-an' : 'status';
      torSetzen('', T('dein Ja')); lage(T('versteht'), 'gl-lila');
      zeile(['gl-l', 'goose> '], ['', satz]);
      fahren(nr, 'herein').then(function () {
        zeile(['', '  '], ['', T('Verstanden:')], ['', ' '], ['gl-t', befehl], ['', ' · '], ['', T('Stimmt das?')], ['a', ' (ja/nein) '], ['', 'ja']);
        lage(T('denkt nach'), 'gl-lila'); return fahren(nr, 'modell');
      }).then(function () { return fahren(nr, 'modell', true); }).then(function () { return fahren(nr, 'tor'); }).then(function () {
        if (!aendern) { torSetzen('offen', T('lesen frei')); return fertig(nr, false); }
        torSetzen('wartet', T('wartet')); lage(T('wartet auf dein Ja'), 'gelb');
        abschnitt(T('DEIN JA'), 'a'); fragen(); wartet = true; frage.hidden = false;
      }).catch(still);
    }
    function fragen() {
      zeile(['a', '  ◆ '], ['', T('Freigabe nötig:')], ['', ' rechner_schalten  rechner="Online-PC 2"  befehl="spiegel-an"']);
    }
    function fertig(nr, geaendert) {
      lage(geaendert ? T('führt aus') : T('liest'), 'gruen');
      return fahren(nr, 'ziel').then(function () { return fahren(nr, 'ziel', true); }).then(function () { return fahren(nr, 'tor', true); })
        .then(function () { return fahren(nr, 'herein', true); }).then(function () {
          abschnitt(T('AUFTRAG')); zeile(['g', '  ● '], ['g', T('erledigt')]);
          zeile(['', '  '], ['', geaendert ? T('Beispiel: Der Handy-Spiegel läuft. Die Freigabe steht im Journal.') : T('Beispiel: Der Server läuft, Platz ist frei. Geändert wurde nichts.')]);
          wegstellen(); lage(T('bereit'), 'grau');
        });
    }
    function antwort(w) {
      if (!wartet) return;
      zeile(['', '  '], ['', T('freigeben?')], ['a', ' (ja/nein) '], ['', w]);
      if (w === 'los') { zeile(['', '  '], ['', T('Nicht sicher verstanden – freigeben nur mit „ja“, ablehnen mit „nein“.')]); fragen(); return; }
      wartet = false; frage.hidden = true;
      if (w === 'ja') { torSetzen('offen', T('freigegeben')); fertig(lauf, true).catch(still); return; }
      torSetzen('zu', T('abgelehnt')); wegstellen(); lage(T('bereit'), 'grau');
      zeile(['', '  '], ['', T('Abgelehnt: Goose führt nichts aus.')]);
    }

    zeile(['d', T('Wähle oben einen Auftrag. Hier steht, was Goose im Terminal schreibt.')]);
    sektion.appendChild(box);
    gans(leinwand);
  }

  (window.CaelumModul = window.CaelumModul || {}).gooseLeitstand = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'gooseLeitstand' }));
})();
