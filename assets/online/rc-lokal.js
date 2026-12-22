// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 21.12.2026 – Kenny: „ja perfekt so ausbauen und spielen“. Freigabe offen (GB-8).
// Caelum Online › Lokal: zwei RC-Autos an einem Gerät (oder eins gegen den Autopilot) auf der Strecke des Startmenüs.
// Fahrphysik = rc-kern.js (unveränderte Kopie aus rennen.js, wie Unity). Zusammenstösse = StossRichter aus dem Caelum-Online-
// Kern (Stoss.cs), hier in der Ebene des Fahrkerns (x Ost, y Nord, Richtung im Bogenmass ab Ost gegen den Uhrzeiger).
// Keine Netzverbindung, keine Daten: alles bleibt in diesem Browser.
(function () {
  'use strict';
  var K = window.CaelumRcKern;
  var seite = document.querySelector('[data-seite="spiel"]');
  var leinwand = document.getElementById('rc-leinwand');
  if (!K || !seite || !leinwand) return;
  var g = leinwand.getContext('2d');
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Strecke: derselbe Pfad wie assets/online/strecke.svg (SVG-Einheiten, y nach unten) ----------
  var PFAD = [[300, 450], [300, 230, 520, 170, 760, 210], [980, 245, 1040, 130, 1250, 170], [1420, 205, 1440, 420, 1300, 520],
    [1170, 615, 1010, 560, 900, 640], [780, 730, 520, 760, 400, 680], [320, 625, 300, 560, 300, 450]];
  var MASS = 0.1125;   // Meter je SVG-Einheit: Fahrbahn im Bild 80 Einheiten = 9 m, zwei Autos nebeneinander
  function punkte() {
    var p = [], x0 = PFAD[0][0], y0 = PFAD[0][1];
    for (var k = 1; k < PFAD.length; k++) {
      var c = PFAD[k];
      for (var i = 1; i <= 24; i++) {
        var t = i / 24, u = 1 - t;
        var x = u * u * u * x0 + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t * c[4];
        var y = u * u * u * y0 + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5];
        p.push([x * MASS, -y * MASS]);
      }
      x0 = c[4]; y0 = c[5];
    }
    return p;
  }
  var strecke = new K.Strecke(punkte());
  strecke.name = 'Caelum Online · Menü-Strecke'; strecke.breite = 9; strecke.runden = 3; strecke.startAnteil = 0;
  var W = strecke.fahrzeug;
  var FARBE = ['#45b8ad', '#e8833a'];

  // ---------- Zusammenstösse wie StossRichter (Stoss.cs) ----------
  var STOSSZAHL = 0.3, REIBUNG = 0.5, SCHWELLE = 0.3, SPERRE = 0.15, TRENN = 0.5, MASSE = 4;
  function radius(th, ux, uy) { return W.laenge / 2 * Math.abs(Math.cos(th) * ux + Math.sin(th) * uy) + W.breite / 2 * Math.abs(-Math.sin(th) * ux + Math.cos(th) * uy); }
  function innen(a, x, y) {
    var c = Math.cos(a.th), s = Math.sin(a.th), dx = x - a.x, dy = y - a.y;
    return Math.abs(dx * c + dy * s) <= W.laenge / 2 + 1e-4 && Math.abs(-dx * s + dy * c) <= W.breite / 2 + 1e-4;
  }
  function ecken(a) {
    var c = Math.cos(a.th), s = Math.sin(a.th), hl = W.laenge / 2, hb = W.breite / 2, r = [];
    for (var i = -1; i <= 1; i += 2) for (var j = -1; j <= 1; j += 2) r.push([a.x + c * hl * i - s * hb * j, a.y + s * hl * i + c * hb * j]);
    return r;
  }
  function ueberlappung(a, b) {
    var best = { tiefe: Infinity, nx: 0, ny: 0 }, dx = b.x - a.x, dy = b.y - a.y, achsen = [a.th, b.th];
    for (var k = 0; k < 2; k++) for (var q = 0; q < 2; q++) {
      var th = achsen[k], ux = q === 0 ? Math.cos(th) : -Math.sin(th), uy = q === 0 ? Math.sin(th) : Math.cos(th);
      var d = dx * ux + dy * uy, t = radius(a.th, ux, uy) + radius(b.th, ux, uy) - Math.abs(d);
      if (t <= 0) return null;
      if (t < best.tiefe) { var sg = d < 0 ? -1 : 1; best = { tiefe: t, nx: ux * sg, ny: uy * sg }; }
    }
    return best;
  }
  var paar = { gestossen: -1e9, beruehrt: -1e9 };
  /** a, b: { x, y, th, vx, vy, w }. Gibt den Stoss zurück (wie StossEreignis) oder null; ue: Überlappung oder null. */
  function stoss(jetzt, a, b, ue) {
    var neu = jetzt - paar.beruehrt > TRENN;
    paar.beruehrt = jetzt;
    if (jetzt - paar.gestossen < SPERRE) return null;
    var px = 0, py = 0, n = 0, e1 = ecken(b), e2 = ecken(a), i;
    for (i = 0; i < 4; i++) if (innen(a, e1[i][0], e1[i][1])) { px += e1[i][0]; py += e1[i][1]; n++; }
    for (i = 0; i < 4; i++) if (innen(b, e2[i][0], e2[i][1])) { px += e2[i][0]; py += e2[i][1]; n++; }
    if (n > 0) { px /= n; py /= n; } else { px = (a.x + b.x) / 2; py = (a.y + b.y) / 2; }
    var nx = ue.nx, ny = ue.ny;
    var rax = px - a.x, ray = py - a.y, rbx = px - b.x, rby = py - b.y;
    var relx = (b.vx - b.w * rby) - (a.vx - a.w * ray), rely = (b.vy + b.w * rbx) - (a.vy + a.w * rax);
    var vn = relx * nx + rely * ny;
    if (-vn < SCHWELLE) return null;
    var m = 1 / MASSE, ti = 12 / (MASSE * (W.laenge * W.laenge + W.breite * W.breite));
    var ran = rax * ny - ray * nx, rbn = rbx * ny - rby * nx;
    var j = -(1 + STOSSZAHL) * vn / (2 * m + (ran * ran + rbn * rbn) * ti);
    var tx = relx - vn * nx, ty = rely - vn * ny, tl = Math.sqrt(tx * tx + ty * ty), jt = 0;
    if (tl > 1e-4) {
      tx /= tl; ty /= tl;
      var rat = rax * ty - ray * tx, rbt = rbx * ty - rby * tx;
      jt = Math.max(-REIBUNG * j, Math.min(REIBUNG * j, -tl / (2 * m + (rat * rat + rbt * rbt) * ti)));
    } else tx = ty = 0;
    var jx = j * nx + jt * tx, jy = j * ny + jt * ty;
    paar.gestossen = jetzt;
    return { x: px, y: py, neu: neu, dv: -vn, impuls: Math.sqrt(jx * jx + jy * jy),
      dvax: -jx * m, dvay: -jy * m, dvbx: jx * m, dvby: jy * m, dwa: -(rax * jy - ray * jx) * ti, dwb: (rbx * jy - rby * jx) * ti };
  }

  // ---------- Spieler ----------
  var autos = [], modus = '2p', zustand = 'aus', uhr = 0, startUhr = 0, zielUhr = 0, rest = 0, letzt = 0, stoesse = 0;
  var funken = [], spuren = [], wackeln = 0, schleife = 0;
  var TAKT = 1 / 120;
  function neuesAuto(i) {
    var f = new K.Fahrt(strecke);
    var p = strecke.punkt(0), nx = -p.dy, ny = p.dx, q = i === 0 ? 2.3 : -2.3;   // nebeneinander am Start, links P1
    f.x += nx * q; f.y += ny * q; f.quer = q;
    var z = new K.Zeitnahme(strecke);
    return { f: f, z: z, schubX: 0, schubY: 0, drall: 0, altR: f.richtung, w: 0, fertigBei: null, bot: modus === 'bot' && i === 1 };
  }
  function start(m) {
    modus = m; autos = [neuesAuto(0), neuesAuto(1)]; stoesse = 0; funken = []; spuren = []; paar.gestossen = paar.beruehrt = -1e9;
    zustand = 'countdown'; uhr = 0; startUhr = 3; zielUhr = 0; rest = 0;
    document.body.classList.add('om-spielt');
    seite.setAttribute('data-modus', m);
    hud();
    letzt = performance.now();
    if (!schleife) schleife = requestAnimationFrame(bild);
  }
  function stop() {
    zustand = 'aus'; document.body.classList.remove('om-spielt');
    if (schleife) { cancelAnimationFrame(schleife); schleife = 0; }
  }

  // ---------- Eingabe: Tastatur und Gamepads ----------
  var tasten = {};
  var SPIEL = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Escape', 'Backspace'];
  window.addEventListener('keydown', function (ev) {
    if (zustand === 'aus' || SPIEL.indexOf(ev.code) < 0) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    tasten[ev.code] = true;
    if (ev.code === 'Escape' || ev.code === 'Backspace') zurueck();
    else if ((ev.code === 'Enter' || ev.code === 'Space') && zustand === 'ziel') start(modus);
  }, true);
  window.addEventListener('keyup', function (ev) { tasten[ev.code] = false; }, true);
  window.addEventListener('blur', function () { tasten = {}; });
  function zurueck() {
    stop();
    var z = document.querySelector('[data-seite="lokal"] [data-ziel="start"]');
    var knopf = document.querySelector('[data-modus-start="' + modus + '"]');
    if (window.CaelumOnlineMenue) window.CaelumOnlineMenue.wechsel('lokal', knopf); else if (z) z.click();
  }
  var padAlt = [{}, {}];
  function steuerung(i) {
    var gas = 0, lenk = 0, alleine = modus === 'bot';
    var vor = i === 0 ? tasten.KeyW || (alleine && tasten.ArrowUp) : tasten.ArrowUp;
    var rueck = i === 0 ? tasten.KeyS || (alleine && tasten.ArrowDown) : tasten.ArrowDown;
    var links = i === 0 ? tasten.KeyA || (alleine && tasten.ArrowLeft) : tasten.ArrowLeft;
    var rechts = i === 0 ? tasten.KeyD || (alleine && tasten.ArrowRight) : tasten.ArrowRight;
    gas = (vor ? 1 : 0) - (rueck ? 1 : 0); lenk = (links ? 1 : 0) - (rechts ? 1 : 0);
    var pads = navigator.getGamepads ? navigator.getGamepads() : [], p = pads && pads[i];
    if (p) {
      var b = p.buttons, wert = function (k) { return b[k] ? (b[k].value || (b[k].pressed ? 1 : 0)) : 0; };
      var pg = Math.max(wert(7), wert(0)) - Math.max(wert(6), wert(1));
      var ax = p.axes[0] || 0;
      if (Math.abs(ax) < 0.15) ax = 0;
      if (b[14] && b[14].pressed) ax = -1; if (b[15] && b[15].pressed) ax = 1;
      if (Math.abs(pg) > Math.abs(gas)) gas = pg;
      if (Math.abs(ax) > Math.abs(lenk)) lenk = -ax;
      var a = !!(b[0] && b[0].pressed), bb = !!(b[1] && b[1].pressed);
      if (zustand === 'ziel' && a && !padAlt[i].a) start(modus);
      if (bb && !padAlt[i].b && zustand === 'ziel') zurueck();   // sonst ist B die Bremse (auch im Auslauf)
      padAlt[i] = { a: a, b: bb };
    }
    return [gas, lenk];
  }

  // ---------- Takt ----------
  function koerper(a) { var f = a.f; return { x: f.x, y: f.y, th: f.richtung, vx: Math.cos(f.richtung) * f.v + a.schubX, vy: Math.sin(f.richtung) * f.v + a.schubY, w: a.w }; }
  function schritt(dt) {
    uhr += dt;
    var laeuft = zustand === 'fahrt' || zustand === 'auslauf';
    for (var i = 0; i < 2; i++) {
      var a = autos[i], f = a.f, e = [0, 0];
      var mensch = a.bot ? null : steuerung(i);   // auch im Countdown und im Ziel lesen (Gamepad A = nochmal, B = Menü)
      if (laeuft && a.fertigBei === null) { e = a.bot ? f.autopilot() : mensch; if (a.bot) e[0] *= 0.9; }
      if (a.fertigBei !== null) e = [f.v > 0.3 ? -0.4 : 0, 0];   // ausrollen, nicht rückwärts fahren
      f.x += a.schubX * dt; f.y += a.schubY * dt; f.richtung += a.drall * dt;
      var abkling = Math.exp(-5 * dt); a.schubX *= abkling; a.schubY *= abkling; a.drall *= Math.exp(-4 * dt);
      a.altR = f.richtung;
      f.schritt(dt, e[0], e[1]);
      a.w = Math.atan2(Math.sin(f.richtung - a.altR), Math.cos(f.richtung - a.altR)) / dt + a.drall;
      if (laeuft && a.fertigBei === null) { a.z.weiter(f.s, dt); if (a.z.fertig) a.fertigBei = uhr; }
      if (!ruhig && (f.anDerWand || Math.abs(f.lenkung) > 0.3 && Math.abs(f.v) > 18) && Math.random() < 0.5) { spuren.push([f.x, f.y]); if (spuren.length > 900) spuren.shift(); }
    }
    var ka = koerper(autos[0]), kb = koerper(autos[1]), ue = ueberlappung(ka, kb);
    if (ue) {
      var s = stoss(uhr, ka, kb, ue);
      if (s) {
        anwenden(autos[0], s.dvax, s.dvay, s.dwa); anwenden(autos[1], s.dvbx, s.dvby, s.dwb);
        if (s.neu) {
          stoesse++; wackeln = Math.min(0.6, s.dv / 20);
          if (!ruhig) for (var k = 0; k < Math.min(26, 6 + s.dv * 2); k++) {
            var w = Math.random() * Math.PI * 2, v = 4 + Math.random() * (4 + s.dv);
            funken.push({ x: s.x, y: s.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0.35 + Math.random() * 0.3 });
          }
        }
      }
      // Grundrisse auseinander schieben (die Wand-Begrenzung des Fahrkerns greift im nächsten Schritt)
      var h = ue.tiefe / 2 + 0.01;
      autos[0].f.x -= ue.nx * h; autos[0].f.y -= ue.ny * h; autos[1].f.x += ue.nx * h; autos[1].f.y += ue.ny * h;
    }
    for (var n = funken.length - 1; n >= 0; n--) { var p = funken[n]; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; if (p.t <= 0) funken.splice(n, 1); }
    wackeln = Math.max(0, wackeln - dt * 1.5);

    if (zustand === 'countdown' && uhr >= startUhr) { zustand = 'fahrt'; uhr = 0; for (var z = 0; z < 2; z++) { autos[z].z = new K.Zeitnahme(strecke); autos[z].z.letzteS = autos[z].f.s; } }
    var fertig = autos.filter(function (a) { return a.fertigBei !== null; }).length;
    if (zustand === 'fahrt' && fertig === 1) { zustand = 'auslauf'; zielUhr = uhr + 15; }
    if ((zustand === 'fahrt' || zustand === 'auslauf') && (fertig === 2 || zustand === 'auslauf' && uhr >= zielUhr)) { zustand = 'ziel'; ergebnis(); }
  }
  /** Wie CaelumOnlineRC: Geschwindigkeitsänderung aufs Auto. Längs geht in das Tempo des Fahrkerns, quer in einen abklingenden Schub. */
  function anwenden(a, dvx, dvy, dw) {
    var f = a.f, c = Math.cos(f.richtung), s = Math.sin(f.richtung), laengs = dvx * c + dvy * s;
    f.v += laengs; a.schubX += dvx - laengs * c; a.schubY += dvy - laengs * s; a.drall += dw;
  }

  // ---------- Bild ----------
  var rahmen = null;
  function masse() {
    var r = leinwand.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (leinwand.width !== w || leinwand.height !== h) { leinwand.width = w; leinwand.height = h; }
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (var i = 0; i < strecke.anzahl; i++) { x0 = Math.min(x0, strecke.px[i]); x1 = Math.max(x1, strecke.px[i]); y0 = Math.min(y0, strecke.py[i]); y1 = Math.max(y1, strecke.py[i]); }
    var rand = strecke.breite + 3, s = Math.min(w / (x1 - x0 + 2 * rand), h / (y1 - y0 + 2 * rand));
    rahmen = { s: s, ox: w / 2 - (x0 + x1) / 2 * s, oy: h / 2 + (y0 + y1) / 2 * s, w: w, h: h };
  }
  function X(x) { return rahmen.ox + x * rahmen.s; }
  function Y(y) { return rahmen.oy - y * rahmen.s; }
  function bahnPfad() {
    g.beginPath();
    for (var i = 0; i < strecke.anzahl; i++) { var x = X(strecke.px[i]), y = Y(strecke.py[i]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath();
  }
  function zeichnen() {
    masse();
    var s = rahmen.s;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, rahmen.w, rahmen.h);
    if (wackeln > 0 && !ruhig && zustand !== 'ziel') g.translate((Math.random() - 0.5) * wackeln * s * 0.8, (Math.random() - 0.5) * wackeln * s * 0.8);
    g.lineJoin = 'round'; g.lineCap = 'round';
    bahnPfad(); g.strokeStyle = 'rgba(233, 230, 220, .55)'; g.lineWidth = (strecke.breite + 0.9) * s; g.setLineDash([2 * s, 2 * s]); g.stroke();
    g.setLineDash([]); bahnPfad(); g.strokeStyle = '#3a3f45'; g.lineWidth = strecke.breite * s; g.stroke();
    bahnPfad(); g.strokeStyle = 'rgba(233, 230, 220, .5)'; g.lineWidth = Math.max(1, 0.15 * s); g.setLineDash([3 * s, 3 * s]); g.stroke(); g.setLineDash([]);
    // Start/Ziel: Schachbrett quer zur Fahrbahn
    var p = strecke.punkt(0), nx = -p.dy, ny = p.dx, feld = strecke.breite / 6;
    for (var q = 0; q < 6; q++) for (var r = 0; r < 2; r++) {
      var mx = p.x + nx * (-strecke.breite / 2 + (q + 0.5) * feld) + p.dx * (r - 0.5) * feld, my = p.y + ny * (-strecke.breite / 2 + (q + 0.5) * feld) + p.dy * (r - 0.5) * feld;
      g.fillStyle = (q + r) % 2 ? '#1d2126' : '#e9e6dc'; g.fillRect(X(mx) - feld * s / 2, Y(my) - feld * s / 2, feld * s, feld * s);
    }
    g.fillStyle = 'rgba(15, 18, 21, .45)';
    for (var k = 0; k < spuren.length; k++) g.fillRect(X(spuren[k][0]) - 0.35 * s, Y(spuren[k][1]) - 0.35 * s, 0.7 * s, 0.7 * s);
    for (var i = 0; i < autos.length; i++) auto(autos[i], i);
    for (var n = 0; n < funken.length; n++) { var f = funken[n]; g.fillStyle = 'rgba(255, ' + (180 + Math.round(f.t * 120)) + ', 90, ' + Math.min(1, f.t * 2.5) + ')'; g.fillRect(X(f.x) - 0.3 * s, Y(f.y) - 0.3 * s, 0.6 * s, 0.6 * s); }
  }
  function auto(a, i) {
    var f = a.f, s = rahmen.s, l = W.laenge * s, b = W.breite * s;
    g.save(); g.translate(X(f.x), Y(f.y)); g.rotate(-f.richtung);
    g.fillStyle = 'rgba(0, 0, 0, .3)'; g.fillRect(-l / 2 + 0.25 * s, -b / 2 + 0.35 * s, l, b);
    g.fillStyle = '#1d2126';
    for (var r = -1; r <= 1; r += 2) for (var q = -1; q <= 1; q += 2) g.fillRect(r * l * 0.3 - 0.45 * s, q * b * 0.5 - (q < 0 ? 0.35 * s : 0), 0.9 * s, 0.35 * s);
    g.fillStyle = FARBE[i]; rund(-l / 2, -b / 2, l, b, 0.5 * s); g.fill();
    g.fillStyle = 'rgba(18, 23, 28, .75)'; rund(l * 0.02, -b * 0.36, l * 0.24, b * 0.72, 0.25 * s); g.fill();
    if (Math.abs(f.v) > 2 && (zustand === 'fahrt' || zustand === 'auslauf')) { g.fillStyle = 'rgba(255, 245, 200, .85)'; g.fillRect(l / 2 - 0.25 * s, -b * 0.4, 0.25 * s, b * 0.18); g.fillRect(l / 2 - 0.25 * s, b * 0.22, 0.25 * s, b * 0.18); }
    g.restore();
    g.fillStyle = FARBE[i]; g.font = '700 ' + Math.round(Math.max(11, 1.6 * s)) + 'px system-ui, "Segoe UI", sans-serif'; g.textAlign = 'center';
    g.fillText(a.bot ? 'AI' : 'P' + (i + 1), X(f.x), Y(f.y) - 2.6 * s);
  }
  function rund(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // ---------- Anzeige (Texte stehen im HTML, damit die Sprachwahl sie übersetzt; hier nur Zahlen) ----------
  var feld = function (n) { return seite.querySelectorAll('[data-feld="' + n + '"]'); };
  function setzen(n, i, text) { var e = feld(n)[i]; if (e && e.textContent !== text) e.textContent = text; }
  function hud() {
    for (var i = 0; i < 2; i++) {
      var a = autos[i]; if (!a) continue;
      setzen('runde', i, Math.min(strecke.runden, a.z.rundenzeiten.length + 1) + '/' + strecke.runden);
      setzen('zeit', i, K.Zeitnahme.format(zustand === 'countdown' ? 0 : a.fertigBei !== null ? a.fertigBei : a.z.zeit));
      setzen('beste', i, K.Zeitnahme.format(a.z.besteRunde));
      setzen('tempo', i, String(Math.round(Math.abs(a.f.v) * 3.6)));
    }
    setzen('stoesse', 0, String(stoesse));
    var cd = seite.querySelector('.rc-countdown'), zahl = Math.ceil(startUhr - uhr);
    cd.hidden = !(zustand === 'countdown' || zustand === 'fahrt' && uhr < 0.8);
    setzen('countdown', 0, zustand === 'countdown' ? String(zahl) : '');
    seite.querySelector('.rc-los').hidden = zustand !== 'fahrt';
    seite.querySelector('.rc-ziel').hidden = zustand !== 'ziel';
    seite.querySelector('.rc-auslauf').hidden = zustand !== 'auslauf';
    if (zustand === 'auslauf') setzen('auslauf', 0, String(Math.max(0, Math.ceil(zielUhr - uhr))));
  }
  function ergebnis() {
    var reihe = autos.map(function (a, i) { return { i: i, a: a }; }).sort(function (p, q) {
      if (p.a.fertigBei !== null && q.a.fertigBei !== null) return p.a.fertigBei - q.a.fertigBei;
      if (p.a.fertigBei !== null) return -1; if (q.a.fertigBei !== null) return 1;
      return q.a.z.fortschrittM - p.a.z.fortschrittM;
    });
    var zeilen = seite.querySelectorAll('.rc-ergebnis li');
    reihe.forEach(function (r, k) {
      var li = zeilen[k]; li.className = 'rc-p' + (r.i + 1) + (r.a.bot ? ' rc-bot' : '');
      li.querySelector('[data-feld="platz-zeit"]').textContent = r.a.fertigBei !== null ? K.Zeitnahme.format(r.a.fertigBei) : '–';
      li.querySelector('[data-feld="platz-beste"]').textContent = K.Zeitnahme.format(r.a.z.besteRunde);
    });
  }
  function bild(t) {
    schleife = requestAnimationFrame(bild);
    if (zustand === 'aus') return;
    var dt = Math.min(0.1, (t - letzt) / 1000); letzt = t;
    rest += dt;
    if (zustand === 'ziel') { rest = 0; for (var i = 0; i < 2; i++) if (!autos[i].bot) steuerung(i); }   // Ziel: Bild steht, nur A/B lesen
    while (rest >= TAKT && zustand !== 'ziel') { rest -= TAKT; schritt(TAKT); }   // Codex: nach dem Zieleinlauf keine weiteren Schritte im selben Bild
    if (zustand === 'ziel') { rest = 0; wackeln = 0; }
    zeichnen(); hud();
  }

  // ---------- Anbindung ans Menü ----------
  document.addEventListener('click', function (ev) {
    var k = ev.target.closest('[data-modus-start]'); if (k) start(k.getAttribute('data-modus-start'));
  });
  new MutationObserver(function () { if (seite.hidden && zustand !== 'aus') stop(); }).observe(seite, { attributes: true, attributeFilter: ['hidden'] });
  window.CaelumRcLokal = { strecke: strecke, start: start, stop: stop, get zustand() { return zustand; }, get autos() { return autos; }, get stoesse() { return stoesse; },
    /** Für Prüfungen: n Takte rechnen, ohne zu zeichnen. */
    rechnen: function (n) { for (var i = 0; i < n; i++) schritt(TAKT); hud(); } };
})();
