// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Logo-Spiele auf /designer/ (Kenny 05.12.2026: „aus jeder abstrahierten Grundform sie beweglich wie eine Ragdoll machen“ und
// „studieren, was π – die Kreiszahl – bedeutet und so durch Logos Spiele machen“). Baut auf dem Logo-Bau auf (assets/logo-bau.js).
//   1. Gliederpuppe: jede Linie des Siegels wird eine Kette aus Gliedern mit Gelenken (Verlet). Ziehen, fallen lassen, schütteln,
//      zusammensetzen; Regler schlaff ↔ steif (Formgedächtnis). Eigene kleine Physik, weil aufbau-kern.js nur starre Körper kennt.
//   2. π im Siegel: Kreise des Siegels abrollen (Umfang = π × Durchmesser), vorher tippen, wo sie stehen bleiben (Schätzspiel).
//   3. Archimedes: Dreieck und Viereck des Siegels als erste Vielecke innen und aussen am Kreis – Ecken verdoppeln bis 96.
// CSP: kein Inline-Stil; Bewegung per requestAnimationFrame nur sichtbar; „Bewegung reduzieren“ → nichts läuft von selbst.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  function T(t) { return t; }
  var NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function mk(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }
  function ruhig() { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }
  function sprache() { return document.documentElement.lang || "de"; }
  function zahl(x, n) { try { return x.toLocaleString(sprache(), { minimumFractionDigits: n, maximumFractionDigits: n }); } catch (e) { return x.toFixed(n); } }
  function block(id, titel, lead) {
    var sec = el('section', 'thema dz-spiel'); sec.id = id;
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, titel)); k.appendChild(el('p', 'lead', lead));
    kopf.appendChild(k); sec.appendChild(kopf); return sec;
  }
  function knopf(text, leise) { var b = el('button', leise ? "btn leise" : "btn", text); b.type = "button"; return b; }
  function svgPunkt(s, e) { var p = s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(s.getScreenCTM().inverse()); }

  var FORMNAME = { rahmen: T('Viereck'), dreieck: T('Dreieck'), erde: T('Kreis'), himmel: T('Himmel'), mond: T('Mond'),
    tropfen: T('Tropfen'), auge: T('Auge'), spitzbogen: T('Spitze') };
  var ZU = { rahmen: 1, dreieck: 1, tropfen: 1 };   // geschlossene Formen

  // ================================================================== 1. Gliederpuppe
  function puppe() {
    var LB = window.CaelumLogoBau, STR = LB.strich, R = STR / 2;
    var MIN = 55 + R, MAX = 969 - R, G = 2200;
    // Bühne breiter als das Siegel: links/rechts Platz zum Wegrollen, Boden unter dem Siegel
    var WX0 = -560 + R, WX1 = 1584 - R, WY0 = -200 + R, WY1 = 1240 - R;
    var sec = block('gliederpuppe', T('Jede Form als Gliederpuppe'),
      T('Jede Linie des Siegels besteht hier aus Gliedern mit Gelenken. Zieh an einer Linie: Die Form hängt an deinem Finger wie eine Puppe, fällt, rollt und findet zurück.'));
    var bank = el('div', 'dz-bank dz-breit'); sec.appendChild(bank);
    var buehne = el('div', 'dz-buehne dz-puppe'); bank.appendChild(buehne);
    var regler = el('div', 'dz-regler'); bank.appendChild(regler);

    var s = mk('svg', { viewBox: "-560 -200 2144 1440", 'class': "lb", role: "img" }); s.setAttribute('aria-label', T('Siegel als Gliederpuppe'));
    s.appendChild(mk('rect', { x: -560, y: -200, width: 2144, height: 1440, 'class': "dz-puppe-grund" }));
    s.appendChild(mk('rect', { x: 66, y: 66, width: 892, height: 892, 'class': "dz-puppe-ziel" }));
    s.appendChild(mk('line', { x1: -560, y1: 1240, x2: 1584, y2: 1240, 'class': "dz-boden" }));
    var gl = mk('g', { fill: "none", 'stroke-width': STR, 'stroke-linejoin': "round", 'stroke-linecap': "round", 'class': "dz-puppe-linien" });
    var gg = mk('g', { 'class': "dz-gelenke" });
    s.appendChild(gl); s.appendChild(gg); buehne.appendChild(s);

    // Formen aus den Linien des Logo-Baus abtasten (Glied ≈ 30 Einheiten)
    var hilfs = mk('path', {}); s.appendChild(hilfs);
    var formen = LB.linien.map(function (l) {
      hilfs.setAttribute('d', l[1]);
      var L = hilfs.getTotalLength(), zu = !!ZU[l[0]], n = Math.max(8, Math.round(L / 30)), P = [];
      for (var i = 0; i < n + (zu ? 0 : 1); i++) { var q = hilfs.getPointAtLength(L * i / n); P.push([Math.min(MAX, Math.max(MIN, q.x)), Math.min(MAX, Math.max(MIN, q.y))]); }   // Teile ausserhalb des Rahmens liegen im Original hinter ihm
      var f = { name: l[0], zu: zu, ruhe: P.map(function (p) { return [p[0], p[1]]; }), p: P.map(function (p) { return [p[0], p[1]]; }),
        alt: P.map(function (p) { return [p[0], p[1]]; }), an: true, pfad: mk('path', { 'class': "dz-puppe-linie" }) };
      f.glied = []; f.biege = [];
      var m = f.p.length;
      for (var j = 0; j < m; j++) {
        if (zu || j + 1 < m) { var k = (j + 1) % m; f.glied.push([j, k, abst(f.ruhe[j], f.ruhe[k])]); }
        if (zu || j + 2 < m) { var k2 = (j + 2) % m; f.biege.push([j, k2, abst(f.ruhe[j], f.ruhe[k2])]); }
      }
      // Ruheform relativ zum Schwerpunkt (Formgedächtnis)
      f.c0 = mitte(f.ruhe); f.r0 = f.ruhe.map(function (p) { return [p[0] - f.c0[0], p[1] - f.c0[1]]; });
      gl.appendChild(f.pfad);
      return f;
    });
    hilfs.remove();
    function abst(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
    function mitte(P) { var x = 0, y = 0; P.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / P.length, y / P.length]; }

    var z = { schwer: false, steif: 0.06, heim: false, gelenke: false, griff: null, ziel: null };

    function bedingen(f) {
      var p = f.p;
      f.glied.forEach(function (g) { halten(p[g[0]], p[g[1]], g[2], 1); });
      f.biege.forEach(function (g) { halten(p[g[0]], p[g[1]], g[2], 0.25 + z.steif); });
    }
    function halten(a, b, d, k) {
      var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6, u = (l - d) / l * 0.5 * Math.min(1, k);
      a[0] += dx * u; a[1] += dy * u; b[0] -= dx * u; b[1] -= dy * u;
    }
    function gedaechtnis(f, k) {   // Formabgleich: beste Drehung der Ruheform auf die jetzige Lage, dann ein Stück dorthin
      var c = mitte(f.p), sc = 0, ss = 0;
      f.p.forEach(function (p, i) { var r = f.r0[i], qx = p[0] - c[0], qy = p[1] - c[1]; sc += r[0] * qx + r[1] * qy; ss += r[0] * qy - r[1] * qx; });
      var a = Math.atan2(ss, sc), co = Math.cos(a), si = Math.sin(a);
      f.p.forEach(function (p, i) { var r = f.r0[i]; p[0] += (c[0] + co * r[0] - si * r[1] - p[0]) * k; p[1] += (c[1] + si * r[0] + co * r[1] - p[1]) * k; });
    }
    function abstossen() {   // Glieder verschiedener Formen schieben sich auseinander (Raster 24)
      var gitter = {};
      formen.forEach(function (f, fi) { if (!f.an) return; f.p.forEach(function (p, i) {
        var key = Math.floor(p[0] / 24) + ',' + Math.floor(p[1] / 24); (gitter[key] = gitter[key] || []).push([fi, i]);
      }); });
      formen.forEach(function (f, fi) { if (!f.an) return; f.p.forEach(function (p) {
        var gx = Math.floor(p[0] / 24), gy = Math.floor(p[1] / 24);
        for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
          var liste = gitter[(gx + dx) + ',' + (gy + dy)]; if (!liste) continue;
          for (var n = 0; n < liste.length; n++) {
            if (liste[n][0] <= fi) continue;
            var q = formen[liste[n][0]].p[liste[n][1]], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey);
            if (l > 0 && l < STR) { var u = (STR - l) / l * 0.5; p[0] -= ex * u; p[1] -= ey * u; q[0] += ex * u; q[1] += ey * u; }
          }
        }
      }); });
    }
    function schritt(dt) {
      formen.forEach(function (f) {
        if (!f.an) return;
        f.p.forEach(function (p, i) {
          var o = f.alt[i], vx = (p[0] - o[0]) * 0.992, vy = (p[1] - o[1]) * 0.992;
          o[0] = p[0]; o[1] = p[1];
          p[0] += vx; p[1] += vy + (z.schwer && !z.heim ? G * dt * dt : 0);
        });
      });
      for (var it = 0; it < 6; it++) {
        formen.forEach(function (f) {
          if (!f.an) return;
          bedingen(f);
          if (z.heim) f.p.forEach(function (p, i) { p[0] += (f.ruhe[i][0] - p[0]) * 0.04; p[1] += (f.ruhe[i][1] - p[1]) * 0.04; });
          else if (z.steif > 0) gedaechtnis(f, z.steif * 0.35);
        });
        if (!z.heim) abstossen();
        if (z.griff && z.ziel) { var g = formen[z.griff[0]].p[z.griff[1]]; g[0] = z.ziel[0]; g[1] = z.ziel[1]; }
        formen.forEach(function (f) { if (!f.an) return; f.p.forEach(function (p, i) {
          var o = f.alt[i];
          if (p[1] > WY1) { p[1] = WY1; o[0] = p[0] - (p[0] - o[0]) * 0.75; }   // Boden mit Reibung
          if (p[1] < WY0) p[1] = WY0;
          if (p[0] < WX0) p[0] = WX0; if (p[0] > WX1) p[0] = WX1;
        }); });
      }
    }
    function bewegt() {
      var m = 0;
      formen.forEach(function (f) { if (f.an) f.p.forEach(function (p, i) { m = Math.max(m, Math.abs(p[0] - f.alt[i][0]) + Math.abs(p[1] - f.alt[i][1])); }); });
      return m;
    }
    function zeichnen() {
      gg.textContent = '';
      formen.forEach(function (f) {
        f.pfad.setAttribute('class', f.an ? "dz-puppe-linie" : "dz-puppe-linie lb-aus");
        if (!f.an) return;
        f.pfad.setAttribute('d', 'M' + f.p.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + (f.zu ? 'Z' : ''));
        if (z.gelenke) f.p.forEach(function (p) { gg.appendChild(mk('circle', { cx: p[0].toFixed(1), cy: p[1].toFixed(1), r: 5 })); });
      });
    }

    // Bildschleife: läuft nur sichtbar und nur, solange sich etwas bewegt
    var laeuft = false, sichtbar = true, ruheBilder = 0, heimBilder = 0, letzt = 0;
    function los() { if (laeuft || !sichtbar) return; laeuft = true; ruheBilder = 0; letzt = 0; requestAnimationFrame(bild); }
    function bild(t) {
      if (!sichtbar) { laeuft = false; return; }
      var dt = 1 / 120; schritt(dt); schritt(dt);
      zeichnen();
      if (z.heim) heimBilder++;
      if (z.heim && (bewegt() < 0.05 || heimBilder > 150)) { heimBilder = 0; z.heim = false; formen.forEach(function (f) { f.p.forEach(function (p, i) { p[0] = f.ruhe[i][0]; p[1] = f.ruhe[i][1]; f.alt[i][0] = p[0]; f.alt[i][1] = p[1]; }); }); zeichnen(); }
      ruheBilder = (!z.griff && bewegt() < 0.02) ? ruheBilder + 1 : 0;
      if (ruheBilder > 30) { laeuft = false; return; }
      requestAnimationFrame(bild);
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { sichtbar = es.some(function (e) { return e.isIntersecting; }); if (sichtbar && z.griff) los(); }).observe(s);

    // Ziehen mit Maus oder Finger
    s.addEventListener('pointerdown', function (e) {
      var q = svgPunkt(s, e), best = null, bd = 70;
      formen.forEach(function (f, fi) { if (f.an) f.p.forEach(function (p, i) { var d = Math.hypot(p[0] - q.x, p[1] - q.y); if (d < bd) { bd = d; best = [fi, i]; } }); });
      if (!best) return;
      z.griff = best; z.ziel = [q.x, q.y]; z.heim = false; s.setPointerCapture(e.pointerId); e.preventDefault(); los();
    });
    s.addEventListener('pointermove', function (e) { if (!z.griff) return; var q = svgPunkt(s, e); z.ziel = [q.x, q.y]; });
    function loslassen() { z.griff = null; z.ziel = null; }
    s.addEventListener('pointerup', loslassen); s.addEventListener('pointercancel', loslassen);

    // Regler
    var chips = el('div', 'dz-chips');
    formen.forEach(function (f) {
      var b = el('button', 'dz-chip', FORMNAME[f.name]); b.type = "button"; b.setAttribute('aria-pressed', "true");
      b.addEventListener('click', function () { f.an = !f.an; b.setAttribute('aria-pressed', String(f.an)); zeichnen(); los(); });
      chips.appendChild(b);
    });
    var g1 = el('div', 'dz-gruppe'); g1.appendChild(el('span', 'dz-titel', T('Formen – antippen zum Herausnehmen'))); g1.appendChild(chips); regler.appendChild(g1);

    var g2 = el('label', 'dz-gruppe dz-schieber'); g2.appendChild(el('span', 'dz-titel', T('Gelenke: schlaff ↔ steif')));
    var sch = el('input'); sch.type = "range"; sch.min = "0"; sch.max = "100"; sch.value = "12"; g2.appendChild(sch); regler.appendChild(g2);
    sch.addEventListener('input', function () { z.steif = sch.value / 200; });

    var tun = el('div', 'dz-tun');
    var fall = knopf(T('Fallen lassen'));
    fall.addEventListener('click', function () {
      z.schwer = true; z.heim = false;
      formen.forEach(function (f, i) {   // kleiner Stoss zur Seite, damit die Formen auseinanderfallen statt ineinander
        var sx = (i - (formen.length - 1) / 2) * 3.2 + (Math.random() - 0.5) * 3, sy = -4 - Math.random() * 6, dr = (Math.random() - 0.5) * 0.01, c = mitte(f.p);
        f.alt.forEach(function (o, j) { var p = f.p[j]; o[0] = p[0] - sx + (p[1] - c[1]) * dr; o[1] = p[1] - sy - (p[0] - c[0]) * dr; });
      });
      los();
    });
    var schuett = knopf(T('Schütteln'), true);
    schuett.addEventListener('click', function () {
      z.heim = false;
      formen.forEach(function (f) { var sx = (Math.random() - 0.5) * 60, sy = -20 - Math.random() * 50; f.alt.forEach(function (o) { o[0] -= sx; o[1] -= sy; }); });
      los();
    });
    var heim = knopf(T('Zusammensetzen'), true);
    heim.addEventListener('click', function () { z.schwer = false; z.heim = true; los(); });
    var gel = knopf(T('Gelenke zeigen'), true); gel.setAttribute('aria-pressed', "false");
    gel.addEventListener('click', function () { z.gelenke = !z.gelenke; gel.setAttribute('aria-pressed', String(z.gelenke)); zeichnen(); });
    [fall, schuett, heim, gel].forEach(function (b) { tun.appendChild(b); }); regler.appendChild(tun);
    regler.appendChild(el('p', 'dz-hinweis', T('Tipp: Erst „Fallen lassen“, dann einzelne Glieder ziehen und werfen. „Zusammensetzen“ bringt alles zurück ins Siegel.')));
    zeichnen();
    return sec;
  }

  // ================================================================== 2. π im Siegel: Kreise abrollen
  // Durchmesser der Kreise im Siegel (Mittellinie, Einheiten des 1024er-Logos; am Original vermessen)
  var KREISE = [['himmel', T('Himmel'), 953], ['mond', T('Mond'), 908], ['erde', T('Kreis'), 891], ['tropfen', T('Tropfen'), 549], ['auge', T('Auge'), 460]];
  function abrollen() {
    var sec = block('pi', T('π im Siegel: Kreise abrollen'),
      T('π ist das Verhältnis von Umfang zu Durchmesser – bei jedem Kreis gleich, ob gross oder klein. Rollt ein Kreis einmal ab, legt er genau π mal seinen Durchmesser zurück. Tipp vorher auf den Boden, wo er stehen bleibt.'));
    var W = 1200, H = 400, BODEN = 360, K = 1060 / (953 * (Math.PI + 1)), X0 = 30;
    var s = mk('svg', { viewBox: '0 0 ' + W + ' ' + H, 'class': "dz-pi-bild", role: "img" }); s.setAttribute('aria-label', T('Ein Kreis des Siegels rollt am Boden ab'));
    s.appendChild(mk('line', { x1: 0, y1: BODEN, x2: W, y2: BODEN, 'class': "dz-boden" }));
    var spur = mk('line', { x1: X0, y1: BODEN, x2: X0, y2: BODEN, 'class': "dz-spur" }); s.appendChild(spur);
    var tipp = mk('g', { 'class': "dz-tipp lb-aus" }); tipp.appendChild(mk('line', { x1: 0, y1: BODEN - 40, x2: 0, y2: BODEN + 14 })); s.appendChild(tipp);
    var rad = mk('g', {}); s.appendChild(rad);
    var kreis = mk('circle', { cx: 0, cy: 0, r: 10, 'class': "dz-rad" }), speiche = mk('line', { x1: 0, y1: 0, x2: 0, y2: 0, 'class': "dz-speiche" }),
      marke = mk('circle', { cx: 0, cy: 0, r: 9, 'class': "dz-marke-punkt" });
    rad.appendChild(kreis); rad.appendChild(speiche); rad.appendChild(marke);
    var kurve = mk('path', { d: '', 'class': "dz-zykloide" }); s.insertBefore(kurve, rad);
    sec.appendChild(s);

    var wahl = KREISE[3], geraten = null, laeuft = false;
    var info = el('div', 'dz-pi-zahlen');
    var zeile1 = el('p'), zeile2 = el('p', 'dz-ergebnis');
    info.appendChild(zeile1); info.appendChild(zeile2);
    function stellen(w) {   // w = abgerollter Weg in Logo-Einheiten
      var d = wahl[2], r = d / 2 * K, x = X0 + r + w * K, a = w / (d / 2);
      kreis.setAttribute('cx', x); kreis.setAttribute('cy', BODEN - r); kreis.setAttribute('r', r);
      var mx = x - r * Math.sin(a), my = BODEN - r + r * Math.cos(a);
      speiche.setAttribute('x1', x); speiche.setAttribute('y1', BODEN - r); speiche.setAttribute('x2', mx); speiche.setAttribute('y2', my);
      marke.setAttribute('cx', mx); marke.setAttribute('cy', my);
      spur.setAttribute('x1', X0 + r); spur.setAttribute('x2', X0 + r + w * K);   // abgerollter Umfang ab dem Aufsetzpunkt
    }
    function zykloide(bis) {
      var d = wahl[2], r = d / 2 * K, pts = [];
      for (var i = 0; i <= 120; i++) { var w = bis * i / 120, a = w / (d / 2), x = X0 + r + w * K; pts.push((x - r * Math.sin(a)).toFixed(1) + ' ' + (BODEN - r + r * Math.cos(a)).toFixed(1)); }
      kurve.setAttribute('d', 'M' + pts.join('L'));
    }
    function text() {
      var d = wahl[2];
      zeile1.textContent = '';
      zeile1.appendChild(el('b', null, wahl[1])); zeile1.appendChild(document.createTextNode(' · '));
      zeile1.appendChild(el('span', null, T('Durchmesser'))); zeile1.appendChild(document.createTextNode(' ' + d + ' · '));
      zeile1.appendChild(el('span', null, T('Umfang'))); zeile1.appendChild(document.createTextNode(' = π × ' + d + ' = ' + zahl(Math.PI * d, 0)));
    }
    function neu() { kurve.setAttribute('d', ''); stellen(0); text(); zeile2.textContent = ''; }

    s.addEventListener('pointerdown', function (e) {
      if (laeuft) return;
      var q = svgPunkt(s, e); geraten = Math.max(0, (q.x - X0 - wahl[2] / 2 * K) / K);
      tipp.setAttribute('class', "dz-tipp"); tipp.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ',0)');
      zeile2.textContent = ''; zeile2.appendChild(el('span', null, T('Dein Tipp steht. Jetzt abrollen!')));
    });

    var chips = el('div', 'dz-chips');
    KREISE.forEach(function (k) {
      var b = el('button', 'dz-chip', k[1]); b.type = "button"; b.setAttribute('aria-pressed', String(k === wahl));
      b.addEventListener('click', function () { if (laeuft) return; wahl = k; chips.querySelectorAll('button').forEach(function (x, i) { x.setAttribute('aria-pressed', String(KREISE[i] === wahl)); }); neu(); });
      chips.appendChild(b);
    });
    var los = knopf(T('Abrollen'));
    los.addEventListener('click', function () {
      if (laeuft) return; var ziel = Math.PI * wahl[2];
      if (ruhig()) { stellen(ziel); zykloide(ziel); ergebnis(ziel); return; }
      laeuft = true; var t0 = null;
      requestAnimationFrame(function f(t) {
        if (t0 == null) t0 = t; var u = Math.min(1, (t - t0) / 3200), w = ziel * (1 - Math.pow(1 - u, 2));
        stellen(w); zykloide(w);
        if (u < 1) requestAnimationFrame(f); else { laeuft = false; ergebnis(ziel); }
      });
    });
    function ergebnis(ziel) {
      zeile2.textContent = '';
      if (geraten == null) { zeile2.appendChild(el('span', null, T('Einmal rundherum = gut drei Durchmesser.'))); return; }
      var fehler = Math.abs(geraten - ziel) / ziel * 100;
      zeile2.appendChild(el('span', null, fehler < 5 ? T('Volltreffer!') : fehler < 15 ? T('Knapp daneben.') : T('Noch einmal?')));
      zeile2.appendChild(document.createTextNode(' ' + zahl(fehler, 1) + ' % · '));
      zeile2.appendChild(el('span', null, T('Dein Tipp entspricht')));
      zeile2.appendChild(document.createTextNode(' ' + zahl(geraten / wahl[2], 2) + ' × d'));
      geraten = null; tipp.setAttribute('class', "dz-tipp lb-aus");
    }
    var zur = knopf(T('Zurück'), true); zur.addEventListener('click', function () { if (!laeuft) neu(); });
    var tun = el('div', 'dz-tun'); tun.appendChild(chips); tun.appendChild(los); tun.appendChild(zur);
    sec.appendChild(tun); sec.appendChild(info);
    neu();
    return sec;
  }

  // ================================================================== 3. Archimedes: Vielecke aus Dreieck und Viereck
  var ECKEN = [3, 4, 6, 8, 12, 24, 48, 96];
  function archimedes() {
    var sec = block('archimedes', T('Archimedes im Siegel: π einkreisen'),
      T('Das Dreieck und das Viereck des Siegels sind die ersten Vielecke um einen Kreis. Archimedes hat die Ecken immer wieder verdoppelt – innen liegt der Umfang unter π, aussen darüber. Mit 96 Ecken wusste er: π liegt zwischen 3,1408 und 3,1429.'));
    var bank = el('div', 'dz-bank'); sec.appendChild(bank);
    var C = 210, RR = 150;
    var s = mk('svg', { viewBox: "0 0 420 420", 'class': "dz-arch-bild", role: "img" }); s.setAttribute('aria-label', T('Vielecke innen und aussen am Kreis'));
    var aussen = mk('polygon', { 'class': "dz-aussen" }), kreis = mk('circle', { cx: C, cy: C, r: RR, 'class': "dz-kreis" }), innen = mk('polygon', { 'class': "dz-innen" });
    s.appendChild(aussen); s.appendChild(kreis); s.appendChild(innen);
    var bw = el('div', 'dz-buehne dz-arch'); bw.appendChild(s); bank.appendChild(bw);
    var regler = el('div', 'dz-regler'); bank.appendChild(regler);
    var g = el('label', 'dz-gruppe dz-schieber'); g.appendChild(el('span', 'dz-titel', T('Ecken')));
    var sch = el('input'); sch.type = "range"; sch.min = "0"; sch.max = String(ECKEN.length - 1); sch.step = "1"; sch.value = "1"; g.appendChild(sch);
    regler.appendChild(g);
    var tafel = el('dl', 'dz-tafel'); regler.appendChild(tafel);
    var notiz = el('p', 'dz-hinweis'); regler.appendChild(notiz);
    function ecken(n, r) {
      var p = [];
      for (var i = 0; i < n; i++) { var a = -Math.PI / 2 + i * 2 * Math.PI / n; p.push((C + r * Math.cos(a)).toFixed(2) + ',' + (C + r * Math.sin(a)).toFixed(2)); }
      return p.join(' ');
    }
    function zeile(dt, dd) { tafel.appendChild(el('dt', null, dt)); tafel.appendChild(el('dd', null, dd)); }
    function stellen() {
      var n = ECKEN[+sch.value], lo = n * Math.sin(Math.PI / n), hi = n * Math.tan(Math.PI / n);
      innen.setAttribute('points', ecken(n, RR)); aussen.setAttribute('points', ecken(n, RR / Math.cos(Math.PI / n)));
      tafel.textContent = '';
      zeile(T('Ecken'), String(n));
      zeile(T('Innen'), zahl(lo, 4));
      zeile('π', zahl(Math.PI, 4));
      zeile(T('Aussen'), zahl(hi, 4));
      zeile(T('Lücke'), zahl(hi - lo, 4));
      notiz.textContent = n === 3 ? T('Drei Ecken: das Dreieck des Siegels. Grob, aber ein Anfang.')
        : n === 4 ? T('Vier Ecken: Das Viereck des Siegels umschliesst den Kreis – also ist π kleiner als 4.')
        : n === 96 ? T('96 Ecken: so weit kam Archimedes vor über 2200 Jahren, ganz ohne Rechner.')
        : T('Mehr Ecken, kleinere Lücke: Die Vielecke schmiegen sich an den Kreis.');
    }
    sch.addEventListener('input', stellen);
    stellen();
    return sec;
  }

  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul['logo-spiele'] = function (s) {
    if (!window.CaelumLogoBau) return;
    s.appendChild(puppe()); s.appendChild(abrollen()); s.appendChild(archimedes());
  };
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'logo-spiele' }));
})();
