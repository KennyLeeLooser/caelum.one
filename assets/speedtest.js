// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Speedtest auf www.caelum.one/speedtest/ (Wunsch Kenny 09.12.2026: „Eigene Seite, Cloudflare“; Konzept Netzwerk B.3 Variante b).
// Misst im Browser gegen speed.cloudflare.com: Ping + Jitter (20 leere Anfragen, Resource Timing), Download (~8 s, 4 Ströme)
// und Upload (~6 s, 4 Ströme). Die erste Sekunde zählt nicht (Anlauf der Verbindung). Erst nach Klick, nie beim Laden.
// Die IP-Adresse, die Cloudflare zurückmeldet (cf-meta-ip), wird nie gelesen; gezeigt wird nur das Rechenzentrum (cf-meta-colo).
// Verlauf (letzte 10 Messungen) nur im localStorage „caelum-speedtest“. Texte in assets/sprachen/*.json (Schlüssel = Deutsch).
// KI-Beitrag (Claude, GB-7), 09.12.2026 – Freigabe durch Kenny Looser ausstehend (GB-8).
(function () {
  'use strict';
  var BASIS = 'https://speed.cloudflare.com';
  var DOWN_S = 8, UP_S = 6, ANLAUF_S = 1, STROEME = 4, PINGS = 20;
  var MAX_DOWN = 1500e6, MAX_UP = 400e6;            // Obergrenze Daten je Messung (Byte), falls die Leitung sehr schnell ist
  var SKALA = [0, 5, 10, 25, 50, 100, 250, 500, 1000];   // Tacho: gleich breite Abschnitte, ab 1000 voll
  var SPEICHER = 'caelum-speedtest';

  function $(id) { return document.getElementById(id); }
  var bogen = $('stBogen'), zahl = $('stZahl'), einheit = $('stEinheit'), phase = $('stPhase');
  var start = $('stStart'), stopp = $('stStopp'), meldung = $('stMeldung');
  var LAENGE = bogen.getTotalLength();
  bogen.setAttribute('stroke-dasharray', LAENGE + ' ' + LAENGE);
  bogen.setAttribute('stroke-dashoffset', String(LAENGE));

  // --- Skala am Tacho ---
  (function () {
    var g = $('stSkala'), ns = 'http://www.w3.org/2000/svg';
    SKALA.forEach(function (v, i) {
      var w = (135 + 270 * i / (SKALA.length - 1)) * Math.PI / 180;   // Bogen von 135° bis 405°
      var t = document.createElementNS(ns, 'text');
      t.setAttribute('x', (120 + 74 * Math.cos(w)).toFixed(1));
      t.setAttribute('y', (102 + 74 * Math.sin(w) + 4).toFixed(1));
      t.setAttribute('text-anchor', 'middle');
      t.textContent = v >= 1000 ? '1G' : String(v);
      g.appendChild(t);
    });
  })();

  function anteil(mbit) {
    if (!(mbit > 0)) return 0;
    for (var i = 1; i < SKALA.length; i++) if (mbit <= SKALA[i]) return (i - 1 + (mbit - SKALA[i - 1]) / (SKALA[i] - SKALA[i - 1])) / (SKALA.length - 1);
    return 1;
  }
  function tacho(mbit, art) {
    bogen.setAttribute('stroke-dashoffset', String(LAENGE * (1 - anteil(mbit))));
    bogen.setAttribute('class', 'st-wert' + (art ? ' ' + art : ''));
    zahl.textContent = zeig(mbit);
  }
  function zeig(v) {
    if (v == null || isNaN(v)) return '–';
    if (v >= 100) return String(Math.round(v));
    if (v >= 10) return v.toFixed(1);
    return v.toFixed(2);
  }
  function setzePhase(t) { phase.textContent = t; }
  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

  // --- Ping + Jitter: Zeit vom Absenden bis zum ersten Byte, abzüglich der Rechenzeit, die Cloudflare im Server-Timing meldet ---
  var colo = '';
  function eineAnfrage(signal) {
    var url = BASIS + '/__down?bytes=0&r=' + Math.random().toString(36).slice(2);
    var t0 = performance.now();
    return fetch(url, { cache: 'no-store', signal: signal, credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (r) {
      var t1 = performance.now();
      if (!colo) colo = (r.headers.get('cf-meta-colo') || '').replace(/[^A-Z]/g, '').slice(0, 4);
      var server = 0, st = r.headers.get('server-timing') || '';
      var m = /cfRequestDuration;dur=([\d.]+)/.exec(st) || /cfSpeedWorker;dur=([\d.]+)/.exec(st); if (m) server = parseFloat(m[1]);
      return r.arrayBuffer().then(function () {
        var e = performance.getEntriesByName(url).pop(), ms = t1 - t0;
        if (e && e.responseStart > 0 && e.requestStart > 0) ms = e.responseStart - e.requestStart;
        return Math.max(0.1, ms - server);
      });
    });
  }
  function pingMessen(signal) {
    var werte = [];
    function weiter(i) {
      if (i >= PINGS) return Promise.resolve(werte);
      return eineAnfrage(signal).then(function (ms) { if (i > 0) werte.push(ms); $('stPing').textContent = zeig(median(werte.length ? werte : [ms])); return weiter(i + 1); });
    }
    return weiter(0).then(function (w) {
      var j = 0; for (var i = 1; i < w.length; i++) j += Math.abs(w[i] - w[i - 1]);
      return { ping: median(w), jitter: w.length > 1 ? j / (w.length - 1) : 0 };
    });
  }

  // --- Durchsatz: Zähler über alle Ströme, gleitendes Fenster für den Tacho, Endwert = Bytes nach dem Anlauf / Zeit nach dem Anlauf ---
  function Zaehler(dauer) {
    var z = { t0: performance.now(), bytes: 0, anlaufBytes: null, proben: [], dauer: dauer * 1000 };
    z.dazu = function (n) {
      var t = performance.now(); z.bytes += n; z.proben.push([t, z.bytes]);
      while (z.proben.length > 2 && t - z.proben[0][0] > 1000) z.proben.shift();
      if (z.anlaufBytes === null && t - z.t0 >= ANLAUF_S * 1000) { z.anlaufBytes = z.bytes; z.anlaufT = t; }
    };
    z.jetzt = function () { var p = z.proben; if (p.length < 2) return 0; var dt = p[p.length - 1][0] - p[0][0]; return dt > 0 ? (p[p.length - 1][1] - p[0][1]) * 8 / dt / 1000 : 0; };
    z.ende = function () {
      var t = performance.now();
      if (z.anlaufBytes === null || t - z.anlaufT < 300) return (t - z.t0) > 0 ? z.bytes * 8 / (t - z.t0) / 1000 : 0;
      return (z.bytes - z.anlaufBytes) * 8 / (t - z.anlaufT) / 1000;
    };
    z.vorbei = function () { return performance.now() - z.t0 >= z.dauer; };
    return z;
  }

  function downloadMessen(abbruch) {
    // Feste Stufen: Cloudflare lehnt einzelne Grössen ab (geprüft 09.12.2026: 16 MB und 100 MB → 403 ohne CORS), diese gehen
    var STUFEN = [1e6, 2e6, 5e6, 1e7, 2.5e7], stufe = 0, absagen = 0;
    var z = Zaehler(DOWN_S), steuer = new AbortController();
    abbruch.addEventListener('abort', function () { steuer.abort(); });
    function strom() {
      if (z.vorbei() || z.bytes >= MAX_DOWN || steuer.signal.aborted) return Promise.resolve();
      var n = STUFEN[stufe], tStart = performance.now();
      return fetch(BASIS + '/__down?bytes=' + n + '&r=' + Math.random().toString(36).slice(2), { cache: 'no-store', signal: steuer.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(function (r) {
          if (!r.ok || !r.body) throw new Error('down ' + r.status);
          var leser = r.body.getReader();
          function lies() {
            return leser.read().then(function (s) {
              if (s.done) return;
              z.dazu(s.value.byteLength);
              if (z.vorbei() || z.bytes >= MAX_DOWN) { steuer.abort(); return; }
              return lies();
            });
          }
          return lies();
        })
        .then(function () { if (performance.now() - tStart < 1500 && stufe < STUFEN.length - 1) stufe++; return strom(); },
          function (e) {   // eine einzelne Absage kleiner wiederholen, erst nach 6 Absagen aufgeben
            if (steuer.signal.aborted || ++absagen > 6) throw e;
            if (stufe > 0) stufe--;
            return strom();
          });
    }
    var ticker = setInterval(function () { tacho(z.jetzt(), 'down'); }, 150);
    var alle = []; for (var i = 0; i < STROEME; i++) alle.push(strom().catch(function (e) { if (!steuer.signal.aborted) throw e; }));
    return Promise.all(alle).then(function () { clearInterval(ticker); return z.ende(); }, function (e) { clearInterval(ticker); steuer.abort(); throw e; });
  }

  function uploadMessen(abbruch) {
    var z = Zaehler(UP_S), groesse = 256e3, offen = [], fertig = false;
    var block = new Uint8Array(16e6); for (var k = 0; k < block.length; k += 4096) block[k] = (k * 31) & 255;   // nicht leer, damit nichts unterwegs eingepackt wird
    abbruch.addEventListener('abort', function () { offen.forEach(function (x) { x.abort(); }); });
    function strom() {
      if (fertig || z.vorbei() || z.bytes >= MAX_UP || abbruch.aborted) return Promise.resolve();
      return new Promise(function (ok, nein) {
        var x = new XMLHttpRequest(), gesendet = 0, tStart = performance.now(), n = Math.min(groesse, block.length);
        offen.push(x);
        x.open('POST', BASIS + '/__up?r=' + Math.random().toString(36).slice(2));
        x.upload.onprogress = function (e) {
          z.dazu(e.loaded - gesendet); gesendet = e.loaded;
          if (z.vorbei() || z.bytes >= MAX_UP) { fertig = true; x.abort(); }
        };
        x.onload = function () {
          if (gesendet < n) z.dazu(n - gesendet);
          if (performance.now() - tStart < 1500 && groesse < 16e6) groesse = Math.min(16e6, groesse * 2);
          ok();
        };
        x.onabort = function () { ok(); };
        x.onerror = function () { if (fertig || abbruch.aborted) ok(); else nein(new Error('up')); };
        x.send(block.subarray(0, n));
      }).then(function () { offen = offen.filter(function (y) { return y.readyState !== 4; }); return strom(); });
    }
    var ticker = setInterval(function () { tacho(z.jetzt(), 'up'); }, 150);
    var alle = []; for (var i = 0; i < STROEME; i++) alle.push(strom());
    return Promise.all(alle).then(function () { clearInterval(ticker); fertig = true; return z.ende(); }, function (e) { clearInterval(ticker); fertig = true; offen.forEach(function (y) { y.abort(); }); throw e; });
  }

  // --- Ablauf ---
  var laeuft = null;
  function markiere(id) { ['stWDown', 'stWUp', 'stWPing', 'stWJitter'].forEach(function (w) { $(w).classList.toggle('aktiv', w === id); }); }
  function messen() {
    if (laeuft) return;
    laeuft = new AbortController();
    var signal = laeuft.signal, erg = { zeit: Date.now() };
    meldung.hidden = true; start.hidden = true; stopp.hidden = false;
    ['stDown', 'stUp', 'stPing', 'stJitter'].forEach(function (id) { $(id).textContent = '–'; });
    tacho(0); colo = '';
    markiere('stWPing'); einheit.textContent = 'ms'; setzePhase('Ping wird gemessen …');
    pingMessen(signal).then(function (p) {
      erg.ping = p.ping; erg.jitter = p.jitter;
      $('stPing').textContent = zeig(p.ping); $('stJitter').textContent = zeig(p.jitter);
      $('stColo').textContent = colo ? ' · ' + colo : ''; $('stOrt').hidden = false;   // Ort nur, wenn Cloudflare ihn freigibt (09.12.2026: nein)
      markiere('stWDown'); einheit.textContent = 'Mbit/s'; setzePhase('Download wird gemessen …');
      return downloadMessen(signal);
    }).then(function (d) {
      if (signal.aborted) throw new Error('abgebrochen');
      erg.down = d; $('stDown').textContent = zeig(d);
      markiere('stWUp'); tacho(0, 'up'); setzePhase('Upload wird gemessen …');
      return uploadMessen(signal);
    }).then(function (u) {
      if (signal.aborted) throw new Error('abgebrochen');
      erg.up = u; $('stUp').textContent = zeig(u);
      tacho(erg.down, 'down'); markiere(''); setzePhase('Fertig');
      erg.colo = colo; merken(erg);
    }).catch(function (e) {
      markiere(''); tacho(0);
      if (signal.aborted) { setzePhase('Abgebrochen'); return; }
      setzePhase('Fehler');
      meldung.textContent = navigator.onLine === false ? 'Keine Verbindung zum Internet.' : 'Der Messdienst von Cloudflare antwortet gerade nicht. Bitte später noch einmal versuchen.';
      meldung.hidden = false;
      if (window.console) console.warn('Speedtest:', e && e.message);
    }).then(function () { laeuft = null; start.hidden = false; stopp.hidden = true; start.textContent = 'Noch einmal messen'; });
  }
  start.addEventListener('click', messen);
  stopp.addEventListener('click', function () { if (laeuft) laeuft.abort(); });

  // --- Verlauf (nur im Browser) ---
  function liste() { try { var a = JSON.parse(localStorage.getItem(SPEICHER) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function merken(erg) { var a = liste(); a.unshift(erg); a = a.slice(0, 10); try { localStorage.setItem(SPEICHER, JSON.stringify(a)); } catch (e) {} zeigeVerlauf(); }
  function zeitText(ms) { var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; }; return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '. ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
  function zeigeVerlauf() {
    var a = liste(), tb = $('stListe');
    $('stVerlauf').hidden = !a.length;
    tb.textContent = '';
    a.forEach(function (e) {
      var tr = document.createElement('tr');
      [zeitText(e.zeit), zeig(e.down) + ' Mbit/s', zeig(e.up) + ' Mbit/s', zeig(e.ping) + ' ms', zeig(e.jitter) + ' ms'].forEach(function (t) { var td = document.createElement('td'); td.textContent = t; tr.appendChild(td); });
      tb.appendChild(tr);
    });
  }
  $('stLeeren').addEventListener('click', function () { try { localStorage.removeItem(SPEICHER); } catch (e) {} zeigeVerlauf(); });
  $('stKopieren').addEventListener('click', function () {
    var e = liste()[0]; if (!e) return;
    var t = 'Speedtest ' + zeitText(e.zeit) + ' (caelum.one, Cloudflare' + (e.colo ? ' ' + e.colo : '') + '): Download ' + zeig(e.down) + ' Mbit/s, Upload ' + zeig(e.up) + ' Mbit/s, Ping ' + zeig(e.ping) + ' ms, Jitter ' + zeig(e.jitter) + ' ms';
    var k = $('stKopieren');
    function gut() { k.textContent = 'Kopiert'; setTimeout(function () { k.textContent = 'Ergebnis kopieren'; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(gut, function () {});
  });
  zeigeVerlauf();
})();
