// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Caelum Relais – Schaubild zum Ausprobieren (developer/multiplayer/relais/). Die Regeln sind dieselben wie im Programm
// Tools/online/relais (Relais.cs, RelaisKern.cs): 3 s ohne Antwort = gesperrt, Sperre 15 s doppelt bis 300 s, Ratenbegrenzer je Spieler.
// Leitungen als Kabelbaum nach Kennys Skizze (21.12.2026): waagrecht → Sammelleitung → ins Relais; 8 Plätze, freie als leere Kreise.
// Sonde wie in Relais 0.2.0 (Sonde.cs): alle 2 s Ping an jeden Server, 3 s ohne Pong = gesperrt, Pong = sofort wieder frei.
// Nur im Browser, keine Verbindung irgendwohin. KI-Beitrag (Claude, GB-7), 21.12.2026 – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  var svg = document.getElementById('relais-bild');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FARBEN = ['#7cffb2', '#6fb3ff', '#ffb547', '#d97757', '#c792ea', '#4fd1c5', '#f6e05e', '#f78fb3'];
  var PLAETZE = 8, FRIST = 3000, SPERRE = 15000, SPERRE_MAX = 300000, STILLE = 6000;   // Stille im Bild 6 s statt 60 s
  var TAKT = 650, FLUT_TAKT = 60, RATE = 4, EIMER = 8;         // Bild: 1 Punkt ≈ viele Pakete; 4/s im Bild ≈ 120/s echt
  var TEMPO = ruhig ? 0.25 : 0.5;                              // Bildpunkte je ms
  var SONDE_TAKT = 2000, PLAETZE_SERVER = 16, SONDE_FARBE = { farbe: '#e8f0ea' };
  var RELAIS = { x: 430, y: 165, b: 160, h: 120 };
  var ZIELE = [
    { name: 'x99', titel: 'X99', unter: 'Spielserver', ort: '100.118.246.24:7777', x: 780, y: 40, b: 160, h: 100, aus: 30, spur: 676 },
    { name: 'pi', titel: 'Pi-Server', unter: 'auf dem relais', ort: '127.0.0.1:7778', x: 780, y: 300, b: 160, h: 100, aus: 90, spur: 700 }
  ];
  var start = performance.now(), jetzt = start, modus = 'auto', flutS = null;
  var plaetze = [], pakete = [], ereignisse = [], zaehler = { pakete: 0, verworfen: 0, abgewiesen: 0 }, proSek = [];

  function el(name, attr, eltern) {
    var e = document.createElementNS(NS, name);
    for (var k in attr) e.setAttribute(k, attr[k]);
    (eltern || svg).appendChild(e);
    return e;
  }
  function text(x, y, t, klasse, eltern) { var e = el('text', { x: x, y: y, 'class': klasse || '' }, eltern); e.textContent = t; return e; }
  function zwei(n) { return (n < 10 ? '0' : '') + n; }
  function uhr(d) { d = d || new Date(); return zwei(d.getHours()) + ':' + zwei(d.getMinutes()) + ':' + zwei(d.getSeconds()); }
  function notiere(t) { ereignisse.push(uhr() + ' ' + t); if (ereignisse.length > 50) ereignisse.shift(); }
  var lage = document.getElementById('relais-lage');
  function sage(t) { if (lage) lage.textContent = t; }
  function punkte(liste) { return liste.map(function (p) { return p.x + ',' + p.y; }).join(' '); }

  // ---------------------------------------------------------------- Wege (Kabelbaum)
  function weg(liste) {   // Polylinie mit Längen zum Abfahren
    var l = [0];
    for (var i = 1; i < liste.length; i++) l.push(l[i - 1] + Math.hypot(liste[i].x - liste[i - 1].x, liste[i].y - liste[i - 1].y));
    return { p: liste, l: l, lang: l[l.length - 1] };
  }
  function ort(w, d) {
    d = Math.max(0, Math.min(w.lang, d));
    for (var i = 1; i < w.p.length; i++) if (d <= w.l[i]) {
      var f = (d - w.l[i - 1]) / (w.l[i] - w.l[i - 1] || 1);
      return { x: w.p[i - 1].x + (w.p[i].x - w.p[i - 1].x) * f, y: w.p[i - 1].y + (w.p[i].y - w.p[i - 1].y) * f };
    }
    return w.p[w.p.length - 1];
  }
  function rueck(w) { return weg(w.p.slice().reverse()); }
  function platzOrt(i) { return { x: 110, y: 56 + i * 46 }; }
  function spielerWeg(i) {
    var p = platzOrt(i), spur = 300 + i * 8, ein = RELAIS.y + 16 + i * 12;
    return weg([{ x: p.x + 17, y: p.y }, { x: spur, y: p.y }, { x: spur, y: ein }, { x: RELAIS.x, y: ein }]);
  }
  function zielWeg(z) {
    var ry = RELAIS.y + z.aus, zy = z.y + z.h / 2;
    return weg([{ x: RELAIS.x + RELAIS.b, y: ry }, { x: z.spur, y: ry }, { x: z.spur, y: zy }, { x: z.x, y: zy }]);
  }

  // ---------------------------------------------------------------- Bild aufbauen
  var wegeEbene = el('g', {}), kastenEbene = el('g', {}), punktEbene = el('g', {});
  text(8, 22, 'Spieler', 'klein', kastenEbene);
  text(780, 22, 'Spielserver', 'klein', kastenEbene);
  var rk = el('rect', { x: RELAIS.x, y: RELAIS.y, width: RELAIS.b, height: RELAIS.h, rx: 10, 'class': 'kasten relais' }, kastenEbene);
  text(RELAIS.x + 16, RELAIS.y + 30, 'relais', 'gruen', kastenEbene);
  text(RELAIS.x + 16, RELAIS.y + 52, 'Raspberry Pi', 'klein', kastenEbene);
  text(RELAIS.x + 16, RELAIS.y + 72, ':7777 udp', 'klein', kastenEbene);
  var relaisZahl = text(RELAIS.x + 16, RELAIS.y + 100, '', 'zustand gruen', kastenEbene);
  ZIELE.forEach(function (z) {
    z.an = true; z.gesperrtBis = 0; z.ausfaelle = 0; z.letzte = null; z.treffer = 0;
    z.sondeBekannt = false; z.sondeAntwort = null; z.ping = null; z.sondeNr = 0;
    z.w = zielWeg(z);
    z.linie = el('polyline', { points: punkte(z.w.p), 'class': 'weg' }, wegeEbene);
    z.kasten = el('rect', { x: z.x, y: z.y, width: z.b, height: z.h, rx: 10, 'class': 'kasten' }, kastenEbene);
    text(z.x + 16, z.y + 28, z.titel, '', kastenEbene);
    text(z.x + 16, z.y + 48, z.unter, 'klein', kastenEbene);
    z.zustandText = text(z.x + 16, z.y + 74, '', 'zustand', kastenEbene);
    z.zahlText = text(z.x + 16, z.y + 90, '', 'klein', kastenEbene);
  });
  for (var i = 0; i < PLAETZE; i++) (function (i) {
    var p = platzOrt(i), w = spielerWeg(i);
    var pl = { i: i, w: w, s: null };
    pl.linie = el('polyline', { points: punkte(w.p), 'class': 'weg frei' }, wegeEbene);
    pl.kreis = el('circle', { cx: p.x, cy: p.y, r: 16, 'class': 'platz frei', tabindex: 0, role: 'button' }, kastenEbene);
    pl.name = text(8, p.y + 4, 'P' + (i + 1), 'klein', kastenEbene);
    pl.kreis.addEventListener('click', function () { eingriff(); klickPlatz(pl); });
    pl.kreis.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); eingriff(); klickPlatz(pl); } });
    plaetze.push(pl);
  })(i);
  function spieler() { return plaetze.filter(function (p) { return p.s; }).map(function (p) { return p.s; }); }

  // ---------------------------------------------------------------- Regeln wie im Programm
  function gesperrt(z) { return jetzt < z.gesperrtBis; }
  function waehlen(ohne) {
    if (modus !== 'auto') return ZIELE.filter(function (z) { return z.name === modus; })[0];
    var frei = ZIELE.filter(function (z) { return z !== ohne && !gesperrt(z); });
    if (frei.length) return frei[0];
    var rest = ZIELE.filter(function (z) { return z !== ohne; });
    return rest.sort(function (a, b) { return a.gesperrtBis - b.gesperrtBis; })[0];
  }
  function ausfall(z, durchSonde) {
    z.ausfaelle++;
    z.gesperrtBis = jetzt + Math.min(SPERRE * Math.pow(2, z.ausfaelle - 1), SPERRE_MAX);
    notiere(z.name + ' antwortet nicht' + (durchSonde ? ' auf die sonde' : '') + ' – gesperrt bis ' + uhr(new Date(Date.now() + (z.gesperrtBis - jetzt))));
  }
  function antwort(z) { z.letzte = jetzt; z.ausfaelle = 0; z.gesperrtBis = 0; }
  function nehmen(s) {
    s.inhalt = Math.min(EIMER, s.inhalt + (jetzt - s.eimerZeit) / 1000 * RATE);
    s.eimerZeit = jetzt;
    if (s.inhalt < 1) return false;
    s.inhalt -= 1; return true;
  }
  function beitreten(pl) {
    var i = pl.i;
    var s = { pl: pl, nr: i + 1, farbe: FARBEN[i], ziel: waehlen(), unbeantwortet: null, hin: 0, zurueck: 0, verworfen: 0, wechsel: 0,
              inhalt: EIMER, eimerZeit: jetzt, zuletzt: jetzt, naechstes: jetzt + Math.random() * TAKT, seit: jetzt, sendet: true, aktiv: 0,
              adresse: '85.' + (10 + i * 23) + '.' + (40 + i * 7) + '.' + (11 + i * 31) + ':' + (50000 + i * 117) };
    pl.s = s;
    pl.kreis.setAttribute('class', 'platz');
    pl.kreis.setAttribute('fill', s.farbe);
    pl.kreis.setAttribute('aria-label', 'P' + s.nr);
    notiere('spieler ' + s.adresse + ' → ' + s.ziel.name);
    ring(pl, s.farbe);
    return s;
  }
  function klickPlatz(pl) {
    if (!pl.s) {
      beitreten(pl);
      sage(pl.s.ziel.name === 'pi' && gesperrt(ZIELE[0]) ? 'Der neue Spieler geht direkt zum Pi-Server: Der X99 ist gesperrt.'
        : pl.s.ziel.name === 'x99' && ZIELE[0].ausfaelle === 0 && ereignisse.some(function (e) { return e.indexOf('x99 antwortet nicht') >= 0; })
        ? 'Der neue Spieler kommt wieder auf den X99: Er antwortet auf die Sonde.' : 'Ein neuer Spieler ist dazugekommen.');
      return;
    }
    if (!pl.s.sendet) return;
    pl.s.sendet = false;
    if (flutS === pl.s) flutAus();
    sage('Ein Spieler hört auf. Nach 60 Sekunden Stille beendet das Relais die Sitzung (im Bild nach 6 Sekunden).');
  }
  function waechter() {
    ZIELE.forEach(function (z) {                     // Sonde: auch ein Server ohne Spieler wird gesperrt
      if (!z.sondeBekannt || gesperrt(z) || jetzt - z.sondeAntwort <= FRIST) return;
      ausfall(z, true);
      if (z.name === 'x99') sage(spieler().some(function (s) { return s.ziel === z; })
        ? 'Der X99 antwortet nicht auf die Sonde: Das Relais sperrt ihn und schickt die Spieler sofort zum Pi-Server.'
        : 'Der X99 antwortet nicht auf die Sonde: Das Relais sperrt ihn, bevor ein Spieler dort landet.');
    });
    spieler().forEach(function (s) {
      if (gesperrt(s.ziel) && waehlen(s.ziel) !== s.ziel && !gesperrt(waehlen(s.ziel))) {   // Ziel gesperrt: sofort weiter
        var vorher = s.ziel; s.ziel = waehlen(vorher); s.wechsel++; s.unbeantwortet = null;
        ring(s.pl, '#ffb547');
        notiere('spieler ' + s.adresse + ': ' + vorher.name + ' → ' + s.ziel.name);
        return;
      }
      if (jetzt - s.zuletzt > STILLE) {
        notiere('spieler ' + s.adresse + ' still seit 60 s – Sitzung beendet');
        var pl = s.pl; pl.s = null;
        pl.kreis.setAttribute('class', 'platz frei'); pl.kreis.removeAttribute('fill');
        sage('Die Sitzung ist beendet, der Platz ist wieder frei.');
        return;
      }
      if (s.unbeantwortet === null || jetzt - s.unbeantwortet <= FRIST) return;
      var alt = s.ziel;
      if (!gesperrt(alt)) ausfall(alt);
      var neu = waehlen(alt);
      s.unbeantwortet = null;
      if (neu === alt) return;
      s.ziel = neu; s.wechsel++;
      ring(s.pl, '#ffb547');
      notiere('spieler ' + s.adresse + ': ' + alt.name + ' → ' + neu.name);
      if (alt.name === 'x99') sage('Der X99 schweigt: Das Relais sperrt ihn und schickt die Spieler zum Pi-Server.');
    });
  }

  // ---------------------------------------------------------------- Pakete mit Leuchtspur
  function fahre(s, w, art, weiter) {
    var p = { s: s, w: w, art: art, t0: jetzt, weiter: weiter, teile: [] };
    if (art === 'sonde') p.teile.push(el('circle', { cx: w.p[0].x, cy: w.p[0].y, r: 7, 'class': 'sonde' }, punktEbene));
    else {
      var r = art === 'zurueck' ? 3.5 : 5;
      for (var k = 0; k < (ruhig ? 1 : 3); k++)
        p.teile.push(el('circle', { cx: w.p[0].x, cy: w.p[0].y, r: r - k * 1.2, fill: s.farbe, 'fill-opacity': (art === 'zurueck' ? 0.7 : 1) * (1 - k * 0.32), 'class': k ? '' : 'leucht' }, punktEbene));
    }
    pakete.push(p);
  }
  function senden(s) {
    var pl = s.pl;
    s.aktiv = jetzt;
    fahre(s, pl.w, 'hin', function () {
      if (!s.pl || s.pl.s !== s) return;
      if (!nehmen(s)) { s.verworfen++; zaehler.verworfen++; blitz(RELAIS.x + 2, pl.w.p[3].y, 'verworfen'); return; }
      s.zuletzt = jetzt; s.hin++; zaehler.pakete++; proSek.push(jetzt);
      rk.setAttribute('class', 'kasten relais puls');
      if (s.unbeantwortet === null) s.unbeantwortet = jetzt;
      var z = s.ziel;
      fahre(s, z.w, 'hin', function () {
        if (!z.an) { blitz(z.x + 4, z.y + z.h / 2, 'grau'); return; }      // Server aus: Paket kommt nie an
        z.treffer = jetzt;
        fahre(s, rueck(z.w), 'zurueck', function () {
          if (!s.pl || s.ziel !== z) return;                                 // nur das eigene Ziel darf antworten
          antwort(z); s.unbeantwortet = null; s.zurueck++;
          fahre(s, rueck(pl.w), 'zurueck', null);
        });
      });
    });
  }
  function sonde() {
    ZIELE.forEach(function (z) {
      var nr = z.sondeNr, ab = jetzt;                                      // sondeNr ändert sich nur beim Neustart des Bilds
      fahre(SONDE_FARBE, z.w, 'sonde', function () {
        if (!z.an) return;                                                   // Server aus: kein Pong
        z.treffer = jetzt;
        fahre(SONDE_FARBE, rueck(z.w), 'sonde', function () {
          if (nr !== z.sondeNr) return;                                      // Antwort aus der Zeit vor dem Neustart
          var warGesperrt = gesperrt(z) && z.sondeBekannt;
          z.sondeBekannt = true; z.sondeAntwort = jetzt;
          z.ping = (z.name === 'x99' ? 28 : 12) + Math.round(Math.random() * 6 + (jetzt - ab) / 400);
          antwort(z);
          if (warGesperrt) {
            notiere(z.name + ' antwortet wieder – frei für neue spieler');
            if (z.name === 'x99') sage('Der X99 antwortet wieder auf die Sonde. Er ist sofort frei für neue Spieler, laufende Spieler bleiben auf dem Pi-Server.');
          }
        });
      });
    });
  }
  function blitz(x, y, klasse) { pakete.push({ blitz: true, kreis: el('circle', { cx: x, cy: y, r: 8, 'class': klasse }, punktEbene), t0: jetzt, dauer: 500 }); }
  function ring(pl, farbe) {
    var p = platzOrt(pl.i);
    pakete.push({ blitz: true, ring: true, kreis: el('circle', { cx: p.x, cy: p.y, r: 16, fill: 'none', stroke: farbe, 'stroke-width': 3 }, punktEbene), t0: jetzt, dauer: 700 });
  }

  // ---------------------------------------------------------------- Zeichnen
  function zeichne() {
    var aktiv = {};
    spieler().forEach(function (s) { aktiv[s.ziel.name] = (aktiv[s.ziel.name] || 0) + 1; });
    ZIELE.forEach(function (z) {
      var zust = !z.an ? 'aus' : gesperrt(z) ? 'gesperrt' : aktiv[z.name] ? 'aktiv' : 'bereit';
      z.kasten.setAttribute('class', 'kasten' + (!z.an ? ' aus' : gesperrt(z) ? ' gesperrt' : '') + (jetzt - z.treffer < 120 ? ' puls' : ''));
      z.linie.setAttribute('class', 'weg' + (aktiv[z.name] ? ' aktiv' : ''));
      if (z.zustandText.textContent !== zust) z.zustandText.textContent = zust;
      z.zustandText.setAttribute('class', 'zustand ' + (zust === 'aktiv' ? 'gruen' : zust === 'bereit' ? 'grau' : zust === 'gesperrt' ? 'gelb' : 'rot'));
      z.zahlText.textContent = (aktiv[z.name] || 0) + '/' + PLAETZE_SERVER + ' P' + (gesperrt(z) ? ' · ' + Math.ceil((z.gesperrtBis - jetzt) / 1000) + ' s'
        : z.sondeBekannt ? ' · ' + z.ping + ' ms' : '');
    });
    plaetze.forEach(function (pl) {
      var s = pl.s;
      pl.linie.setAttribute('class', !s ? 'weg frei' : 'weg aktiv' + (jetzt - s.aktiv < 160 ? ' puls' : '') + (s === flutS ? ' flut' : ''));
      pl.linie.style.stroke = s ? s.farbe : '';
      pl.kreis.setAttribute('stroke', s && s === flutS ? '#ff6b5a' : s && !s.sendet ? '#8fa198' : 'none');
      pl.kreis.setAttribute('stroke-width', 3);
      pl.kreis.setAttribute('fill-opacity', s && !s.sendet ? 0.35 : 1);
      pl.name.textContent = 'P' + (pl.i + 1) + (s ? ' → ' + s.ziel.name : '');
    });
    if (rk.getAttribute('class').indexOf('puls') >= 0 && !proSek.some(function (t) { return jetzt - t < 120; })) rk.setAttribute('class', 'kasten relais');
    proSek = proSek.filter(function (t) { return jetzt - t < 1000; });
    relaisZahl.textContent = '▲ ' + proSek.length * 21 + '/s   ✕ ' + zaehler.verworfen * 21;
  }

  function schritt(t) {
    var dt = t - jetzt; jetzt = t;
    if (dt > 1000) {                                                    // Tab war im Hintergrund
      spieler().forEach(function (s) { s.naechstes = jetzt; s.zuletzt = jetzt; s.unbeantwortet = null; });
      ZIELE.forEach(function (z) { if (z.sondeBekannt) z.sondeAntwort = jetzt; });
    }
    spieler().forEach(function (s) {
      var takt = s === flutS ? FLUT_TAKT : TAKT;
      while (s.naechstes <= jetzt) { if (s.sendet) senden(s); s.naechstes += takt; }
    });
    for (var i = pakete.length - 1; i >= 0; i--) {
      var p = pakete[i];
      if (p.blitz) {
        var f = (jetzt - p.t0) / p.dauer;
        p.kreis.setAttribute('opacity', Math.max(0, 1 - f));
        if (p.ring) p.kreis.setAttribute('r', 16 + f * 18);
        if (f >= 1) { p.kreis.remove(); pakete.splice(i, 1); }
        continue;
      }
      var d = (jetzt - p.t0) * TEMPO;
      if (d >= p.w.lang) { p.teile.forEach(function (c) { c.remove(); }); pakete.splice(i, 1); if (p.weiter) p.weiter(); continue; }
      p.teile.forEach(function (c, k) { var o = ort(p.w, d - k * 9); c.setAttribute('cx', o.x); c.setAttribute('cy', o.y); });
    }
    requestAnimationFrame(schritt);
  }

  // ---------------------------------------------------------------- Monitor (wie caelum-relais monitor)
  var LOGO = [
    '██████╗ ███████╗██╗     ███████╗██╗███████╗',
    '██╔══██╗██╔════╝██║     ██╔══██║██║██╔════╝',
    '██████╔╝█████╗  ██║     ███████║██║███████╗',
    '██╔══██╗██╔══╝  ██║     ██╔══██║██║╚════██║',
    '██║  ██║███████╗███████╗██║  ██║██║███████║',
    '╚═╝  ╚═╝╚══════╝╚══════╝╚═╝  ╚═╝╚═╝╚══════╝'
  ];
  var mon = document.getElementById('relais-monitor');
  function sp(k, t) { return '<span class="' + k + '">' + t + '</span>'; }
  function rechts(t, n) { t = String(t); while (t.length < n) t = ' ' + t; return t; }
  function links(t, n) { t = String(t); while (t.length < n) t += ' '; return t; }
  function dauer(ms) { var s = ms / 1000; return s < 60 ? Math.round(s) + 's' : Math.round(s / 60) + 'm'; }
  function balken(p, k) { var n = Math.round(Math.max(0, Math.min(100, p)) * 16 / 100); return sp(k, new Array(n + 1).join('█')) + sp('d', new Array(17 - n).join('░')); }
  function monitor() {
    if (!mon) return;
    var lz = Math.floor((jetzt - start) / 1000), o = [], alle = spieler();
    o.push(sp('d', 'caelum-pi@caelum-x99-pi:~$ caelum-relais monitor'), '');
    o.push('<span class="logo">' + LOGO.join('\n') + '</span>');
    o.push('', sp('d', 'caelum relais 0.2.0 · eingang ') + '0.0.0.0:7777/udp' + sp('d', ' · läuft ') + Math.floor(lz / 3600) + 'h ' + zwei(Math.floor(lz / 60) % 60) + 'm' +
      sp('d', ' · modus ') + modus.toUpperCase() + sp('d', ' · desktop ') + sp('g', 'aus'), '');
    o.push(sp('g', '┤ ROUTEN ├'), '  ' + alle.length + ' Spieler ──► RELAIS');
    ZIELE.forEach(function (z) {
      var n = alle.filter(function (s) { return s.ziel === z; }).length;
      var zust = gesperrt(z) ? 'gesperrt' : n ? 'aktiv' : 'bereit';
      var k = zust === 'aktiv' ? 'g' : zust === 'gesperrt' ? 'a' : 'd';
      var zeichen = zust === 'aktiv' ? '●' : zust === 'gesperrt' ? '✕' : '○';
      var seit = z.letzte ? 'antwort vor ' + ((jetzt - z.letzte) / 1000).toFixed(1) + ' s' : 'noch keine antwort';
      var sondeT = z.sondeBekannt ? 'ping ' + z.ping + ' ms · im raum ' + n + '/' + PLAETZE_SERVER : 'sonde ?';
      o.push('     └─► ' + sp(k, zeichen + ' ' + links(z.name, 10)) + ' ' + sp('d', links(z.ort, 22)) + ' ' + sp(k, links(zust, 9)) + ' ' + sp('d', seit + ' · ' + sondeT + (z.ausfaelle ? ' · ' + z.ausfaelle + ' ausfälle' : '')));
    });
    o.push('', sp('g', '┤ SPIELER ├'), sp('d', '  SPIELER                 ZIEL        SEIT    HIN      ZURÜCK   VERWORFEN'));
    if (!alle.length) o.push(sp('d', '  – noch niemand verbunden –'));
    alle.forEach(function (s) {
      o.push('  ' + links(s.adresse, 23) + ' ' + links(s.ziel.name, 10) + ' ' + rechts(dauer(jetzt - s.seit), 7) + ' ' + rechts(s.hin * 21, 8) + ' ' + rechts(s.zurueck * 21, 8) + ' ' +
        sp(s.verworfen ? 'a' : 'd', rechts(s.verworfen * 21, 9)) + (s.wechsel ? ' ' + sp('a', '↻' + s.wechsel) : ''));
    });
    o.push(sp('d', '  pakete ' + zaehler.pakete * 21 + ' · verworfen (rate) ' + zaehler.verworfen * 21 + ' · abgewiesen (voll) ' + zaehler.abgewiesen), '');
    var cpu = 3 + alle.length * 0.8 + (flutS ? 6 : 0) + Math.random() * 2;
    o.push(sp('g', '┤ SYSTEM ├'), '  CPU  ' + balken(cpu, 'g') + '  ' + Math.round(cpu) + ' %', '  RAM  ' + balken(9, 'g') + '  9 %', '  TEMP ' + balken(47, 'a') + '  47 °C', '');
    o.push(sp('g', '┤ EREIGNISSE ├'));
    ereignisse.slice(-6).forEach(function (e) {
      var i = e.indexOf(' '), rest = e.slice(i + 1);
      var k = rest.indexOf('antwortet nicht') >= 0 || rest.indexOf(': ') >= 0 && rest.indexOf('→') >= 0 ? 'a' : rest.indexOf('bereit') >= 0 ? 'g' : 'b';
      o.push('  ' + sp('d', '[' + e.slice(0, i) + ']') + ' ' + sp(k, rest));
    });
    o.push('', sp('g', 'relais') + '> ' + sp('d', '[m] modus  [g] desktop an/aus  [w] X99 wecken  [q] ende'));
    mon.innerHTML = o.join('\n');   // nur eigene, feste Texte und Zahlen
  }

  // ---------------------------------------------------------------- Knöpfe
  var kX99 = document.getElementById('relais-x99'), kFlut = document.getElementById('relais-flut'),
      kDazu = document.getElementById('relais-dazu'), kModus = document.getElementById('relais-modus'), kAblauf = document.getElementById('relais-ablauf');
  function x99(an) {
    var z = ZIELE[0]; if (z.an === an) return; z.an = an;
    kX99.textContent = an ? 'X99 ausschalten' : 'X99 einschalten';
    kX99.classList.toggle('an', !an);
    notiere(an ? 'x99 wieder am netz' : 'x99 vom netz (probe)');
    sage(an ? 'Der X99 läuft wieder. Sobald er auf die Sonde antwortet, bekommt er wieder neue Spieler.'
            : 'Der X99 ist aus. Die Pakete kommen dort nicht mehr an, das Relais wartet 3 Sekunden auf eine Antwort.');
  }
  function flutAn(s) {
    if (!s) return; flutS = s;
    kFlut.textContent = 'Wieder normal senden'; kFlut.classList.add('an');
    sage('Ein Spieler sendet viel zu viel. Das Relais lässt nur 120 Pakete pro Sekunde durch, der Rest wird verworfen (rot).');
  }
  function flutAus() {
    flutS = null; kFlut.textContent = 'Ein Spieler sendet zu viel'; kFlut.classList.remove('an');
    sage('Der Spieler sendet wieder normal.');
  }
  function dazu() {
    var pl = plaetze.filter(function (p) { return !p.s; })[0];
    if (pl) { klickPlatz(pl); return true; }
    zaehler.abgewiesen++; sage('Das Bild ist voll. Das Relais selbst nimmt bis zu 64 Spieler.'); return false;
  }
  var MODI = ['auto', 'x99', 'pi'];
  function modusSetzen(m) {
    modus = m;
    kModus.textContent = modus === 'auto' ? 'Modus: auto' : modus === 'x99' ? 'Modus: X99' : 'Modus: Pi-Server';
    notiere('modus ' + modus);
    sage(modus === 'auto' ? 'Modus auto: neue Spieler kommen auf den ersten Server, der antwortet.'
       : modus === 'x99' ? 'Modus fest: alle neuen Spieler gehen auf den X99.' : 'Modus fest: alle neuen Spieler gehen auf den Pi-Server.');
  }
  kX99.addEventListener('click', function () { eingriff(); x99(!ZIELE[0].an); });
  kFlut.addEventListener('click', function () {
    eingriff();
    if (flutS) flutAus(); else flutAn(spieler().filter(function (s) { return s.sendet; })[0]);
  });
  kDazu.addEventListener('click', function () { eingriff(); dazu(); });
  kModus.addEventListener('click', function () { eingriff(); modusSetzen(MODI[(MODI.indexOf(modus) + 1) % MODI.length]); });

  // ---------------------------------------------------------------- Ablauf, der sich selbst abspielt
  var ablauf = null;
  function zuruecksetzen() {
    pakete.forEach(function (p) { (p.teile || [p.kreis]).forEach(function (c) { c.remove(); }); });
    pakete = []; flutS = null; kFlut.textContent = 'Ein Spieler sendet zu viel'; kFlut.classList.remove('an');
    plaetze.forEach(function (pl) { pl.s = null; pl.kreis.setAttribute('class', 'platz frei'); pl.kreis.removeAttribute('fill'); });
    ZIELE.forEach(function (z) { z.an = true; z.gesperrtBis = 0; z.ausfaelle = 0; z.letzte = null; z.sondeBekannt = false; z.sondeAntwort = null; z.ping = null; z.sondeNr++; });
    kX99.textContent = 'X99 ausschalten'; kX99.classList.remove('an');
    modus = 'auto'; kModus.textContent = 'Modus: auto';
    for (var n = 0; n < 4; n++) beitreten(plaetze[n]);
    sage('Alle Spieler fahren auf dem X99.');
  }
  var SCHRITTE = [
    [3000, function () { klickPlatz(plaetze[4]); }],
    [2500, function () { klickPlatz(plaetze[5]); }],
    [3500, function () { x99(false); }],
    [7000, function () { flutAn(plaetze[1].s); }],
    [6000, function () { flutAus(); }],
    [2000, function () { x99(true); }],
    [4000, function () { klickPlatz(plaetze[2]); }],
    [9000, function () { klickPlatz(plaetze[6]); }],
    [9000, function () { klickPlatz(plaetze[0]); klickPlatz(plaetze[1]); klickPlatz(plaetze[3]); klickPlatz(plaetze[4]); klickPlatz(plaetze[5]); klickPlatz(plaetze[6]); }],
    [8000, function () { x99(false); }],
    [6000, function () { klickPlatz(plaetze[7]); }],
    [6000, function () { x99(true); }],
    [6000, function () { zuruecksetzen(); notiere('ablauf von vorn'); }]
  ];
  function abspielen(k) {
    ablauf = setTimeout(function () { SCHRITTE[k][1](); abspielen((k + 1) % SCHRITTE.length); }, SCHRITTE[k][0]);
  }
  function ablaufKnopf(laeuft) {
    if (!kAblauf) return;
    kAblauf.textContent = laeuft ? 'Ablauf anhalten' : 'Ablauf abspielen';
    kAblauf.classList.toggle('an', laeuft);
  }
  function eingriff() { if (ablauf !== null) { clearTimeout(ablauf); ablauf = null; ablaufKnopf(false); } }
  if (kAblauf) kAblauf.addEventListener('click', function () {
    if (ablauf !== null) { eingriff(); return; }
    zuruecksetzen(); notiere('ablauf von vorn'); ablaufKnopf(true); abspielen(0);
  });

  notiere('relais bereit · lauscht auf 0.0.0.0:7777/udp · Ziele x99=100.118.246.24:7777, pi=127.0.0.1:7778 · Modus auto · sonde alle 2 s');
  zuruecksetzen();
  setInterval(waechter, 200);
  setInterval(sonde, SONDE_TAKT); sonde();
  setInterval(zeichne, 80);
  setInterval(monitor, 1000);
  zeichne(); monitor();
  if (!ruhig) { ablaufKnopf(true); abspielen(0); }
  requestAnimationFrame(function (t) { jetzt = t; requestAnimationFrame(schritt); });
})();
