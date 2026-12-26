// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Caelum Online im Browser (/rennen/): spricht dasselbe Protokoll wie das Windows-Spiel (Caelum.Online.Kern, Version 1) über
// WebSocket (eine Nachricht = ein Paket) mit dem öffentlichen Server. Strecke = „Kleine Strecke“ (RCTrackPath.DefaultLayout),
// darum fahren Browser und Windows-Spiel auf derselben Bahn. Jeder rechnet sein eigenes Auto und meldet es 30× pro Sekunde.
// Kein PC-Name im Netz: Rechner = „Browser“. Gemerkt werden nur Name und Wiederverbindungs-Schlüssel (localStorage).
// Ausbau 24.12. abends: Controller (Gamepad), Einladungslink (?k=Kanal, Teilen/Zwischenablage), Bildschirm bleibt an, Vibration, Vollbild.
// 26.12.2026: Ist der Server aus, bleibt die Seite nicht mehr auf „verbinde …“ stehen, sondern sagt es und zeigt den Weg zum Fahren ohne Server.
// Im Startfenster steht schon vor dem Verbinden, ob er läuft (serverstand.js).
// KI-Beitrag (Claude, GB-7), 24.12.2026 – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  var ADRESSE = 'wss://spiel.caelum.one/online';
  var HZ = 30, TICK = 1 / HZ, RUNDEN = 3;
  var A = { Hallo: 1, Willkommen: 2, Voll: 3, Zustand: 4, Schnapp: 5, Rennstand: 6, Tschuess: 8, Neu: 9, Stoss: 10, Bereit: 11, Ping: 12, Pong: 13, Strecke: 14, Aufgeben: 15, NichtOffen: 16 };
  var PHASE = ['Warten', 'Countdown', 'Laeuft', 'Ende'];
  var FARBEN = ['#4fd1c5', '#f0726a', '#e3b341', '#a371f7', '#3fb950', '#58a6ff', '#ff9bce', '#f78166'];
  var $ = function (id) { return document.getElementById(id); };

  // ------------------------------------------------------------------ Strecke (wie RCTrackPath.FromControlPoints, Abstand 0,5 m)
  var LAYOUT = [[-10, -10], [2, -10.5], [13, -9.5], [19, -4], [18.5, 3.5], [13.5, 6.5], [8.5, 6.5], [3.5, 10], [-2.5, 14.5], [-11, 12.5], [-18, 7], [-19.5, -1], [-17, -7.5]];
  var STRASSE = 4, KERB = 0.5, BANDE = STRASSE / 2 + KERB + 0.45 + 0.15;
  var bahn = (function () {
    var n = LAYOUT.length, dicht = [];
    for (var i = 0; i < n; i++) {
      var p0 = LAYOUT[(i - 1 + n) % n], p1 = LAYOUT[i], p2 = LAYOUT[(i + 1) % n], p3 = LAYOUT[(i + 2) % n];
      for (var k = 0; k < 32; k++) {
        var t = k / 32, t2 = t * t, t3 = t2 * t, q = [0, 0];
        for (var d = 0; d < 2; d++) q[d] = 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3);
        dicht.push(q);
      }
    }
    var sum = [0];
    for (var j = 0; j < dicht.length; j++) { var a = dicht[j], b = dicht[(j + 1) % dicht.length]; sum.push(sum[j] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    var laenge = sum[dicht.length], anzahl = Math.max(16, Math.round(laenge / 0.5)), pkt = [], seg = 0;
    for (var m = 0; m < anzahl; m++) {
      var s = laenge * m / anzahl;
      while (seg < dicht.length - 1 && sum[seg + 1] < s) seg++;
      var span = sum[seg + 1] - sum[seg], f = span > 1e-6 ? (s - sum[seg]) / span : 0, u = dicht[seg], v = dicht[(seg + 1) % dicht.length];
      pkt.push([u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f]);   // [x, z]
    }
    return { p: pkt, L: laenge, ab: laenge / anzahl };
  })();
  function wrap(s) { s %= bahn.L; return s < 0 ? s + bahn.L : s; }
  function punktBei(s) {
    var f = wrap(s) / bahn.ab, i = Math.floor(f) % bahn.p.length, a = bahn.p[i], b = bahn.p[(i + 1) % bahn.p.length], t = f - Math.floor(f);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function richtungBei(s) { var a = punktBei(s - 0.5), b = punktBei(s + 0.5), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  /** Streckenmeter des nächsten Punkts der Ideallinie und seitlicher Abstand (rechts positiv), wie RCTrackPath.Project/Lateral. */
  function projizieren(x, z) {
    var best = 1e9, bs = 0, n = bahn.p.length;
    for (var i = 0; i < n; i++) {
      var a = bahn.p[i], b = bahn.p[(i + 1) % n], abx = b[0] - a[0], abz = b[1] - a[1], apx = x - a[0], apz = z - a[1];
      var t = Math.max(0, Math.min(1, (apx * abx + apz * abz) / Math.max(1e-8, abx * abx + abz * abz)));
      var qx = apx - abx * t, qz = apz - abz * t, d = qx * qx + qz * qz;
      if (d < best) { best = d; bs = (i + t) * bahn.ab; }
    }
    var s = wrap(bs), p = punktBei(s), r = richtungBei(s);   // rechts = (t.z, −t.x)
    return { s: s, seite: (x - p[0]) * r[1] - (z - p[1]) * r[0] };
  }

  // ------------------------------------------------------------------ Pakete (Little Endian, Zeichenketten wie BinaryWriter: 7-Bit-Länge + UTF-8)
  function Schreiber() { this.b = []; }
  Schreiber.prototype = {
    u8: function (v) { this.b.push(v & 255); return this; },
    u16: function (v) { this.b.push(v & 255, (v >> 8) & 255); return this; },
    u32: function (v) { for (var i = 0; i < 4; i++) this.b.push((v >>> (8 * i)) & 255); return this; },
    f32: function (v) { var d = new DataView(new ArrayBuffer(4)); d.setFloat32(0, v, true); for (var i = 0; i < 4; i++) this.b.push(d.getUint8(i)); return this; },
    str: function (s) {
      var u = new TextEncoder().encode(s), n = u.length;
      do { var x = n & 127; n >>= 7; this.b.push(n ? x | 128 : x); } while (n);
      for (var i = 0; i < u.length; i++) this.b.push(u[i]);
      return this;
    },
    fertig: function () { return new Uint8Array(this.b).buffer; }
  };
  function Leser(buf) { this.d = new DataView(buf); this.o = 1; }
  Leser.prototype = {
    rest: function () { return this.d.byteLength - this.o; },
    u8: function () { return this.d.getUint8(this.o++); },
    u16: function () { var v = this.d.getUint16(this.o, true); this.o += 2; return v; },
    i16: function () { var v = this.d.getInt16(this.o, true); this.o += 2; return v; },
    u32: function () { var v = this.d.getUint32(this.o, true); this.o += 4; return v; },
    f32: function () { var v = this.d.getFloat32(this.o, true); this.o += 4; return v; },
    str: function () {
      var n = 0, s = 0, x;
      do { x = this.u8(); n |= (x & 127) << s; s += 7; } while (x & 128);
      var t = new TextDecoder().decode(new Uint8Array(this.d.buffer, this.o, n)); this.o += n; return t;
    }
  };

  // ------------------------------------------------------------------ Zustand
  var ws = null, verbunden = false, platz = -1, schluessel = [0, 0], letztesPaket = 0, naechstesHallo = 0, wunschWeg = false, ohneSeit = 0, warDrin = false;
  var phase = -1, serverTick = 0, serverTickZeit = 0, startTick = 0, rang = [], gesamt = 0, bereit = {}, ichBereit = false, streckeServer = 0, rundenServer = RUNDEN;
  var fremde = {}, pingMs = -1, eigenerTick = 0, kanal = 0, groesse = 8, name = '';
  var auto = { x: 0, z: 0, h: 0, v: 0, crash: 0 }, sHinweis = 0, warPhase = -1;
  var taste = { links: false, rechts: false, gas: false, bremse: false };

  function speicher(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  function senden(buf) { if (ws && ws.readyState === 1) ws.send(buf); }
  function hallo() {
    var w = new Schreiber().u8(A.Hallo).u8(1).str(name).str('Browser').u32(schluessel[0]).u32(schluessel[1]).f32(bahn.L).u8(RUNDEN).u8(kanal).u16(groesse);
    senden(w.fertig());
  }

  function verbinden() {
    $('fehler').hidden = $('ohne').hidden = true;
    if (!ohneSeit) ohneSeit = performance.now();
    name = ($('name').value || '').trim().slice(0, 24) || name;
    speicher('caelum-online-name', name);
    kanal = +$('kanal').value || 0; groesse = +$('groesse').value || 8;
    var k = (speicher('caelum-online-schluessel') || '0,0').split(',');
    schluessel = [(+k[0]) >>> 0, (+k[1]) >>> 0];
    wunschWeg = false;
    zustand('verbinde …', 'halb');
    try { ws = new WebSocket(ADRESSE); } catch (e) { fehler('Verbindung nicht möglich.'); return; }
    ws.binaryType = 'arraybuffer';
    ws.onopen = function () { letztesPaket = performance.now(); naechstesHallo = 0; };
    ws.onmessage = function (e) { if (e.data instanceof ArrayBuffer && e.data.byteLength) empfangen(e.data); };
    ws.onclose = function () {
      verbunden = false; ws = null;
      if (wunschWeg) return;
      zustand('Verbindung weg · verbinde neu …', 'halb');
      setTimeout(function () { if (!wunschWeg && !ws) verbinden(); }, 2000);
    };
    $('start').hidden = true; $('knoepfe').hidden = false; $('steuer').hidden = false; $('liste-box').hidden = false;
    $('kanal-anz').hidden = false; $('kanal-nr').textContent = String(kanal + 1);
    wachHalten();
    aufStart();
  }

  function verlassen() {
    wunschWeg = true; ohneSeit = 0; warDrin = false;
    if (ws) { senden(new Uint8Array([A.Tschuess]).buffer); try { ws.close(); } catch (e) {} }
    ws = null; verbunden = false; platz = -1; phase = -1; fremde = {}; rang = [];
    $('start').hidden = false; $('knoepfe').hidden = true; $('steuer').hidden = true; $('liste-box').hidden = true; $('mitte').hidden = true;
    $('kanal-anz').hidden = true; $('ping-anz').hidden = true;
    if (wach) { try { wach.release(); } catch (e) {} wach = null; }
    zustand('nicht verbunden', '');
  }

  // Seit 9 Sekunden kein Server (mitten im Rennen: 30 Sekunden): zurück zum Start, mit einem Weg ohne Server
  function serverAus() { verlassen(); ausGemeldet = true; fehler('Der Spielserver ist gerade nicht erreichbar. Versuch es später noch einmal.'); $('ohne').hidden = false; $('ohne').scrollIntoView({ block: 'nearest' }); }
  var ausGemeldet = false;
  document.addEventListener('caelum-serverstand', function (e) {
    if ($('start').hidden) return;
    if (e.detail.an && ausGemeldet) { ausGemeldet = false; $('fehler').hidden = true; }   // Der Server ist wieder da: Meldung weg
    $('ohne').hidden = e.detail.an;
  });
  function fehler(t) { $('fehler').textContent = t; $('fehler').hidden = false; $('fehler').scrollIntoView({ block: 'nearest' }); }
  function zustand(t, klasse) { $('zustand').textContent = t; $('punkt').className = 'rn-punkt' + (klasse ? ' ' + klasse : ''); }

  function empfangen(buf) {
    letztesPaket = performance.now();
    var r = new Leser(buf), art = new DataView(buf).getUint8(0);
    switch (art) {
      case A.Willkommen:
        platz = r.u16(); schluessel = [r.u32(), r.u32()]; streckeServer = r.f32(); rundenServer = r.u8();
        speicher('caelum-online-schluessel', schluessel[0] + ',' + schluessel[1]);
        if (!verbunden) { verbunden = true; zustand('verbunden', 'an'); }
        ohneSeit = 0; warDrin = true;
        break;
      case A.Voll: zustand('Kanal voll', ''); fehler('Dieser Kanal ist voll. Anderen Kanal wählen.'); verlassen(); break;
      case A.NichtOffen: zustand('nicht offen', ''); fehler('Für dein Land ist dieser Server nicht offen.'); verlassen(); break;
      case A.Ping: senden(new Schreiber().u8(A.Pong).u32(r.u32()).fertig()); break;
      case A.Schnapp: schnapp(r); break;
      case A.Rennstand: rennstand(r); break;
      case A.Stoss: stoss(r); break;
    }
  }

  function schnapp(r) {
    var tick = r.u32(), n = r.u16(), jetzt = performance.now();
    if (tick > serverTick) { serverTick = tick; serverTickZeit = jetzt; }
    for (var i = 0; i < n; i++) {
      var p = r.u16(); r.u16();
      var x = r.i16() * 0.02; r.i16(); var z = r.i16() * 0.02, g = r.u16() / 65535 * 360, v = r.u8() / 2, zu = r.u8();
      if (p === platz) continue;
      var f = fremde[p] || (fremde[p] = { x: x, z: z, g: g, zx: x, zz: z, zg: g });
      f.zx = x; f.zz = z; f.zg = g; f.v = v; f.zu = zu; f.zeit = jetzt;
    }
  }

  function rennstand(r) {
    var ph = r.u8(), tick = r.u32(); startTick = r.u32();
    if (tick > serverTick) { serverTick = tick; serverTickZeit = performance.now(); }
    var n = r.u8(), liste = [];
    for (var i = 0; i < n; i++) liste.push({ pos: r.u16(), platz: r.u16(), runde: r.u8(), zeit: r.f32(), auf: r.u8() !== 0, name: r.str(), ping: -1 });
    gesamt = r.rest() >= 2 ? r.u16() : n;
    var b = {};
    if (r.rest() >= 3) { r.u16(); var nb = r.u8(); for (var j = 0; j < nb && r.rest() >= 2; j++) b[r.u16()] = true; }
    if (r.rest() >= 2 * n + 5) {
      for (var k = 0; k < n; k++) { var pm = r.u16(); liste[k].ping = pm === 65535 ? -1 : pm; }
      streckeServer = r.f32(); rundenServer = r.u8() || RUNDEN;
    }
    rang = liste; bereit = b; phase = ph;
    ichBereit = !!b[platz];
    for (var m = 0; m < liste.length; m++) if (liste[m].platz === platz) { pingMs = liste[m].ping; }
    if (phase !== warPhase) { if (phase === 1) aufStart(); warPhase = phase; }
    oberflaeche();
  }

  function stoss(r) {
    r.u32(); var a = r.u16(), b = r.u16(); r.u16();
    var f = []; for (var i = 0; i < 12; i++) f.push(r.f32());
    // X, Z, Nx, Nz, Impuls, Dv, DvAx, DvAz, DvBx, DvBz, DGierA, DGierB
    var dvx, dvz, dg;
    if (a === platz) { dvx = f[6]; dvz = f[7]; dg = f[10]; } else if (b === platz) { dvx = f[8]; dvz = f[9]; dg = f[11]; } else return;
    var hx = Math.sin(auto.h), hz = Math.cos(auto.h);
    auto.v += dvx * hx + dvz * hz;                              // nur der Anteil in Fahrtrichtung (einfaches Modell ohne Quergeschwindigkeit)
    auto.h += (dg || 0) * Math.PI / 180;
    if (navigator.vibrate) try { navigator.vibrate(Math.min(120, 30 + Math.abs(f[4]) * 4)); } catch (x) {}
    auto.crash = performance.now() + 600;
  }

  function strecke() { return Math.abs(streckeServer - bahn.L) < 1 || streckeServer <= 0; }

  function oberflaeche() {
    var warten = phase === 0, ende = phase === 3;
    $('bereit').hidden = !warten || !strecke();
    $('bereit').textContent = ichBereit ? 'Bereit ✓' : 'Bereit';
    $('bereit').classList.toggle('an', ichBereit);
    $('neu').hidden = !ende;
    $('strecke').hidden = !(warten && !strecke());
    $('ping-anz').hidden = pingMs < 0; $('ping').textContent = String(pingMs);
    var ol = $('liste'); ol.textContent = '';
    rang.forEach(function (e) {
      var li = document.createElement('li'), c = document.createElement('span');
      c.className = 'farbe'; c.style.background = FARBEN[e.platz % FARBEN.length]; li.appendChild(c);
      var zusatz = e.zeit >= 0 ? '  ' + e.zeit.toFixed(2) + ' s' : e.auf ? '  ✕' : '';
      li.appendChild(document.createTextNode(e.name + zusatz));
      if (e.platz === platz) li.className = 'ich';
      if (phase === 0 && bereit[e.platz]) li.className += ' bereit';
      ol.appendChild(li);
    });
    var ich = rang.filter(function (e) { return e.platz === platz; })[0];
    $('runde-box').hidden = !(ich && (phase === 2 || phase === 3));
    if (ich) { $('runde').textContent = String(Math.min(ich.runde + 1, rundenServer)); $('runden').textContent = String(rundenServer); }
  }

  /** Startaufstellung hinter der Linie, zwei Reihen, je Platz versetzt. */
  function aufStart() {
    var p = Math.max(0, platz), reihe = Math.floor(p / 2), s = wrap(-2.5 - reihe * 2.2), pt = punktBei(s), rt = richtungBei(s), seite = (p % 2 ? 1 : -1) * 0.9;
    auto.x = pt[0] + rt[1] * seite; auto.z = pt[1] - rt[0] * seite; auto.h = Math.atan2(rt[0], rt[1]); auto.v = 0;
    sHinweis = s;
  }

  // ------------------------------------------------------------------ Fahren (einfaches RC-Modell, ähnlich wie im Spiel auf der Kleinen Strecke)
  function fahren(dt) {
    if (phase === 1) { auto.v = 0; return; }
    var p = padLesen();
    var gas = Math.max(taste.gas ? 1 : 0, p.gas), bremse = Math.max(taste.bremse ? 1 : 0, p.bremse);
    var lenk = Math.max(-1, Math.min(1, (taste.rechts ? 1 : 0) - (taste.links ? 1 : 0) + p.lenk));
    var pr = projizieren(auto.x, auto.z), neben = Math.abs(pr.seite) > STRASSE / 2 + KERB;
    var hoechst = neben ? 7 : 16;
    if (gas) auto.v += (auto.v < 0 ? 18 : 10) * dt;
    if (bremse) auto.v -= (auto.v > 0.3 ? 16 : 6) * dt;
    auto.v -= auto.v * (neben ? 1.6 : 0.45) * dt;
    if (!gas && !bremse) auto.v -= Math.sign(auto.v) * Math.min(Math.abs(auto.v), 2 * dt);
    auto.v = Math.max(-4, Math.min(hoechst + (auto.v > hoechst ? (auto.v - hoechst) * 0.9 : 0), auto.v));
    var dreh = lenk * 2.7 * Math.min(1, Math.abs(auto.v) / 2.5) * (auto.v < 0 ? -1 : 1) / (1 + Math.abs(auto.v) / 25);
    auto.h += dreh * dt;
    auto.x += Math.sin(auto.h) * auto.v * dt; auto.z += Math.cos(auto.h) * auto.v * dt;
    // Bande: zurück auf die Strecke schieben, Tempo halbieren
    var p2 = projizieren(auto.x, auto.z);
    if (Math.abs(p2.seite) > BANDE) {
      var pt = punktBei(p2.s), rt = richtungBei(p2.s), seite = Math.sign(p2.seite) * (BANDE - 0.05);
      auto.x = pt[0] + rt[1] * seite; auto.z = pt[1] - rt[0] * seite; auto.v *= 0.5;
    }
    sHinweis = p2.s;
  }

  function melden() {
    if (!verbunden) return;
    var gier = ((auto.h * 180 / Math.PI) % 360 + 360) % 360;
    var zu = (performance.now() < auto.crash ? 2 : 0);
    var w = new Schreiber().u8(A.Zustand).u32(++eigenerTick).u16(0).f32(auto.x).f32(0).f32(auto.z).f32(gier).f32(Math.abs(auto.v)).u8(zu).f32(sHinweis);
    senden(w.fertig());
  }

  // ------------------------------------------------------------------ Zeichnen
  var cv = $('bahn'), cx = cv.getContext('2d'), sicht = { k: 10, ox: 0, oy: 0, quer: false };
  function groesseAnpassen() {
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    var minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    bahn.p.forEach(function (p) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); minz = Math.min(minz, p[1]); maxz = Math.max(maxz, p[1]); });
    var rand = BANDE + 1.5, bw = maxx - minx + 2 * rand, bh = maxz - minz + 2 * rand;
    sicht.quer = innerHeight > innerWidth * 1.15;          // Handy hochkant: Strecke um 90° drehen, damit sie gross wird
    var w = sicht.quer ? bh : bw, h = sicht.quer ? bw : bh, oben = 56, unten = matchMedia('(hover: hover) and (pointer: fine)').matches ? 20 : 120;
    sicht.k = Math.min(cv.width / w, (cv.height - (oben + unten) * dpr) / h);
    sicht.mx = (minx + maxx) / 2; sicht.mz = (minz + maxz) / 2;
    sicht.cx = cv.width / 2; sicht.cy = (oben * dpr + (cv.height - unten * dpr)) / 2;
  }
  function bild(x, z) {
    var dx = x - sicht.mx, dz = z - sicht.mz;
    return sicht.quer ? [sicht.cx + dz * sicht.k, sicht.cy + dx * sicht.k] : [sicht.cx + dx * sicht.k, sicht.cy - dz * sicht.k];
  }
  function linie(seite) {
    cx.beginPath();
    for (var i = 0; i <= bahn.p.length; i++) {
      var s = i * bahn.ab, p = punktBei(s), r = richtungBei(s), q = bild(p[0] + r[1] * seite, p[1] - r[0] * seite);
      if (i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]);
    }
  }
  function zeichneAuto(x, z, gierGrad, farbe, ich) {
    var q = bild(x, z), w = gierGrad * Math.PI / 180, k = sicht.k;
    cx.save(); cx.translate(q[0], q[1]);
    cx.rotate(sicht.quer ? w + Math.PI / 2 : w);       // Bild-Drehung: Front (−y) zeigt in Fahrtrichtung
    cx.fillStyle = farbe; cx.strokeStyle = ich ? '#fff' : 'rgba(0,0,0,.6)'; cx.lineWidth = Math.max(1, k * 0.06);
    var l = 1.0 * k, b = 0.6 * k;
    cx.beginPath(); cx.rect(-b / 2, -l / 2, b, l); cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(255,255,255,.85)'; cx.fillRect(-b / 2 + b * 0.15, -l / 2 + l * 0.08, b * 0.7, l * 0.18);   // Frontscheibe vorne
    cx.restore();
  }
  function zeichnen() {
    var k = sicht.k;
    cx.fillStyle = '#16301c'; cx.fillRect(0, 0, cv.width, cv.height);
    cx.lineJoin = 'round';
    linie(0); cx.strokeStyle = '#1d3d24'; cx.lineWidth = (BANDE * 2 + 1) * k; cx.stroke();
    linie(0); cx.strokeStyle = '#c94b3f'; cx.lineWidth = (STRASSE + 2 * KERB) * k; cx.setLineDash([k * 0.8, k * 0.8]); cx.stroke();
    cx.strokeStyle = '#e8e8e8'; cx.setLineDash([k * 0.8, k * 0.8]); cx.lineDashOffset = k * 0.8; cx.stroke(); cx.setLineDash([]); cx.lineDashOffset = 0;
    linie(0); cx.strokeStyle = '#3a3f46'; cx.lineWidth = STRASSE * k; cx.stroke();
    linie(BANDE); cx.strokeStyle = '#8b949e'; cx.lineWidth = Math.max(1, k * 0.25); cx.stroke();
    linie(-BANDE); cx.stroke();
    // Ziellinie
    var p0 = punktBei(0), r0 = richtungBei(0), a = bild(p0[0] + r0[1] * STRASSE / 2, p0[1] - r0[0] * STRASSE / 2), b = bild(p0[0] - r0[1] * STRASSE / 2, p0[1] + r0[0] * STRASSE / 2);
    cx.strokeStyle = '#fff'; cx.lineWidth = k * 0.5; cx.setLineDash([k * 0.5, k * 0.5]); cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke(); cx.setLineDash([]);
    // Andere
    var jetzt = performance.now();
    Object.keys(fremde).forEach(function (p) {
      var f = fremde[p];
      if (jetzt - f.zeit > 3000) { delete fremde[p]; return; }
      var t = 0.35; f.x += (f.zx - f.x) * t; f.z += (f.zz - f.z) * t;
      var dg = ((f.zg - f.g + 540) % 360) - 180; f.g += dg * t;
      zeichneAuto(f.x, f.z, f.g, FARBEN[p % FARBEN.length], false);
    });
    if (verbunden || ws) zeichneAuto(auto.x, auto.z, auto.h * 180 / Math.PI, FARBEN[Math.max(0, platz) % FARBEN.length], true);
  }

  // ------------------------------------------------------------------ Mitte: Countdown und Hinweise
  function mitte() {
    var gross = '', klein = '';
    if (!verbunden && ws) { klein = 'verbinde …'; }
    else if (phase === 0) { klein = strecke() ? (ichBereit ? 'Warten auf die anderen' : 'Bereit drücken, dann startet das Rennen') : 'Der Kanal fährt ein anderes Land'; }
    else if (phase === 1) { var rest = (startTick - serverJetzt()) * TICK; gross = String(Math.max(1, Math.ceil(rest))); klein = 'Start'; }
    else if (phase === 3) { gross = 'Ziel'; klein = 'Neues Rennen?'; }
    else if (phase === 2 && serverJetzt() - startTick < HZ) { gross = 'LOS'; }
    $('mitte').hidden = !gross && !klein;
    if ($('gross').textContent !== gross) $('gross').textContent = gross;
    if ($('klein').textContent !== klein) $('klein').textContent = klein;
  }
  function serverJetzt() { return serverTick + (performance.now() - serverTickZeit) / 1000 * HZ; }

  // ------------------------------------------------------------------ Takt
  var zuletzt = performance.now(), sammel = 0;
  function schritt(jetzt) {
    var dt = Math.min(0.1, (jetzt - zuletzt) / 1000); zuletzt = jetzt; sammel += dt;
    if (ws && ws.readyState === 1) {
      if (!verbunden && jetzt >= naechstesHallo) { hallo(); naechstesHallo = jetzt + 500; }
      if (verbunden && jetzt - letztesPaket > 3000) { verbunden = false; ohneSeit = jetzt; zustand('Server schweigt · verbinde neu …', 'halb'); }
    }
    if (ohneSeit && jetzt - ohneSeit > (warDrin ? 30000 : 9000)) serverAus();
    while (sammel >= TICK) { fahren(TICK); melden(); sammel -= TICK; }
    zeichnen(); mitte();
    requestAnimationFrame(schritt);
  }

  // ------------------------------------------------------------------ Eingabe
  // Controller (Xbox, PlayStation, Joy-Con-Paar …) über die Gamepad-Schnittstelle: linker Stick oder Steuerkreuz lenkt,
  // rechter Trigger / A = Gas, linker Trigger / B = Bremse. Wird nur gelesen, wenn einer angeschlossen ist.
  var PAD_NULL = { lenk: 0, gas: 0, bremse: 0 };
  function padLesen() {
    if (!navigator.getGamepads) return PAD_NULL;
    var liste = navigator.getGamepads(), w = { lenk: 0, gas: 0, bremse: 0 };
    for (var i = 0; i < liste.length; i++) {
      var g = liste[i]; if (!g || !g.connected) continue;
      var b = function (n) { var k = g.buttons[n]; return k ? (typeof k === 'object' ? k.value : k) : 0; };
      var x = g.axes[0] || 0; if (Math.abs(x) < 0.15) x = 0;
      w.lenk += x + b(15) - b(14);
      w.gas = Math.max(w.gas, b(7), b(0), b(12));
      w.bremse = Math.max(w.bremse, b(6), b(1), b(13));
    }
    return w;
  }
  addEventListener('gamepadconnected', function () { $('pad-anz').hidden = false; });
  addEventListener('gamepaddisconnected', function () { var l = navigator.getGamepads ? navigator.getGamepads() : []; var da = false; for (var i = 0; i < l.length; i++) if (l[i]) da = true; $('pad-anz').hidden = !da; });

  // Bildschirm bleibt an, solange man verbunden ist (Handy)
  var wach = null;
  function wachHalten() {
    if (!navigator.wakeLock || wach) return;
    navigator.wakeLock.request('screen').then(function (l) { wach = l; l.addEventListener('release', function () { wach = null; }); }, function () {});
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && ws) wachHalten(); });

  // Einladungslink: öffnet die Seite direkt im eigenen Kanal (…/rennen/?k=3); am Handy über das Teilen-Menü
  function einladungsLink() { return location.origin + '/rennen/?k=' + (kanal + 1); }
  function einladen() {
    var url = einladungsLink(), text = sprachText('Fahr mit mir Caelum Online – Kanal') + ' ' + (kanal + 1);
    var handy = window.matchMedia && matchMedia('(pointer: coarse)').matches;
    if (handy && navigator.share) { navigator.share({ title: 'Caelum Online', text: text, url: url }).catch(function () {}); return; }
    var fertig = function () { kurz(sprachText('Link kopiert')); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(fertig, function () { prompt('Link', url); });
    else prompt('Link', url);
  }
  function sprachText(t) { return (window.CaelumSprache && window.CaelumSprache.t) ? window.CaelumSprache.t(t) : t; }
  var kurzUhr = 0;
  function kurz(t) { var el = $('kurz'); el.textContent = t; el.hidden = false; clearTimeout(kurzUhr); kurzUhr = setTimeout(function () { el.hidden = true; }, 2200); }
  function vollbild() {
    var d = document;
    if (d.fullscreenElement) { d.exitFullscreen().catch(function () {}); return; }
    var el = d.documentElement; if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
  }

  var TASTEN = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'bremse', KeyS: 'bremse', Space: 'bremse' };
  addEventListener('keydown', function (e) { if (e.target.tagName === 'INPUT') return; var t = TASTEN[e.code]; if (t) { taste[t] = true; e.preventDefault(); } });
  addEventListener('keyup', function (e) { var t = TASTEN[e.code]; if (t) { taste[t] = false; e.preventDefault(); } });
  addEventListener('blur', function () { taste.links = taste.rechts = taste.gas = taste.bremse = false; });
  Array.prototype.forEach.call(document.querySelectorAll('.rn-pad'), function (el) {
    var t = el.getAttribute('data-taste');
    function an(e) { e.preventDefault(); taste[t] = true; el.classList.add('an'); if (el.setPointerCapture && e.pointerId !== undefined) try { el.setPointerCapture(e.pointerId); } catch (x) {} }
    function aus(e) { e.preventDefault(); taste[t] = false; el.classList.remove('an'); }
    el.addEventListener('pointerdown', an); el.addEventListener('pointerup', aus); el.addEventListener('pointercancel', aus); el.addEventListener('lostpointercapture', aus);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });

  $('los').addEventListener('click', verbinden);
  $('weg').addEventListener('click', verlassen);
  $('einladen').addEventListener('click', einladen);
  $('vollbild').addEventListener('click', vollbild);
  if (!document.documentElement.requestFullscreen) $('vollbild').hidden = true;
  $('bereit').addEventListener('click', function () { senden(new Uint8Array([A.Bereit, ichBereit ? 0 : 1]).buffer); ichBereit = !ichBereit; oberflaeche(); });
  $('neu').addEventListener('click', function () { senden(new Uint8Array([A.Neu]).buffer); });
  $('strecke').addEventListener('click', function () { senden(new Schreiber().u8(A.Strecke).f32(bahn.L).u8(RUNDEN).fertig()); });
  addEventListener('pagehide', function () { if (ws) senden(new Uint8Array([A.Tschuess]).buffer); });

  // Start
  var sel = $('kanal');
  for (var i = 0; i < 8; i++) { var o = document.createElement('option'); o.value = String(i); o.textContent = i === 0 ? 'Kanal 1 · Hauptraum' : 'Kanal ' + (i + 1); sel.appendChild(o); }
  name = speicher('caelum-online-name') || ('Fahrer-' + String(1000 + Math.floor(Math.random() * 9000)));
  $('name').value = name;
  addEventListener('resize', groesseAnpassen);
  groesseAnpassen(); aufStart();
  // Einladungslink …/rennen/?k=3: Kanal 3 vorwählen und gleich verbinden
  var wunschK = /[?&]k=([1-8])(?:&|$)/.exec(location.search);
  if (wunschK) { sel.value = String(+wunschK[1] - 1); verbinden(); }
  requestAnimationFrame(schritt);
})();
