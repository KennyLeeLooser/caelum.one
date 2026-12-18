// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Anbieter-Ansicht /verbindung/anbieter/ (Konzept Netzwerk Teil C; neutral seit 15.12.2026, E-AN-1: Anbieter kommt aus der SIM). KI-Beitrag (Claude, GB-7), 09.12./15.12.2026.
// Code (aus dem #-Teil oder eingetippt) → Id = SHA-256("caelum-leitung:" + Code)[:24] → /verbindung/anbieter/<id>.json holen →
// PBKDF2-SHA-256 → AES-256-GCM im Browser entschlüsseln. Kein Server sieht den Code. Inhalt kommt von Caelum Pandora (nur Zahlen, Rollen).
(function () {
  'use strict';
  var ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  var $ = function (id) { return document.getElementById(id); };
  var T = function (de, w) { return window.CaelumSprache ? window.CaelumSprache.t(de, w) : de.replace(/\{(\w+)\}/g, function (m, k) { return w && k in w ? w[k] : m; }); };

  function norm(c) {
    var n = String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (n.length !== 16) return null;
    for (var i = 0; i < n.length; i++) if (ALPHABET.indexOf(n[i]) < 0) return null;
    return n;
  }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }

  async function oeffnen(code) {
    if (!window.crypto || !crypto.subtle) throw new Error('Ihr Browser kann den Bericht nicht entschlüsseln (nur über https möglich).');
    var enc = new TextEncoder();
    var id = hex(await crypto.subtle.digest('SHA-256', enc.encode('caelum-leitung:' + code))).slice(0, 24);
    var r = await fetch('/verbindung/anbieter/' + id + '.json', { cache: 'no-store' });
    if (r.status === 404) throw new Error('Zu diesem Code gibt es keinen Bericht – der Zeitraum wurde beendet oder der Code ist falsch.');
    if (!r.ok) throw new Error('Der Bericht konnte nicht geladen werden. Bitte später noch einmal versuchen.');
    var d = await r.json();
    var base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(d.salz), iterations: d.runden, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    var plain;
    try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, key, unb64(d.daten)); }
    catch (e) { throw new Error('Der Code passt nicht zu diesem Bericht.'); }
    return JSON.parse(new TextDecoder().decode(plain));
  }

  // ---------------------------------------------------------------- Bausteine
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  function zahl(v, st) {
    if (v === null || v === undefined || isNaN(v)) return '–';
    var sprache = (window.CaelumSprache && window.CaelumSprache.aktuell()) || 'de';
    return Number(v).toLocaleString(sprache === 'de' ? 'de-CH' : sprache, { maximumFractionDigits: st === undefined ? 1 : st });
  }
  function zeit(iso, mitJahr) {
    var d = new Date(iso); if (isNaN(d)) return '–';
    var p = function (n) { return ('0' + n).slice(-2); };
    return p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + (mitJahr ? d.getFullYear() + ' ' : ' ') + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function kachel(titel, wert, einheit) {
    var k = el('div', 'sc-kachel');
    k.appendChild(el('span', 't', titel));
    k.appendChild(el('span', 'w', wert));
    if (einheit) k.appendChild(el('span', 'u', einheit));
    return k;
  }
  function abschnitt(titel) { var s = el('section'); s.appendChild(el('h2', null, titel)); return s; }
  function balken(anteile) {
    var b = el('div', 'sc-balken');
    Object.keys(anteile || {}).sort(function (a, c) { return anteile[c] - anteile[a]; }).forEach(function (k) {
      var z = el('div', 'z'); z.appendChild(el('span', null, k));
      var spur = el('div', 'spur'), f = el('b'); f.style.width = Math.max(0, Math.min(100, anteile[k])) + '%'; spur.appendChild(f); z.appendChild(spur);
      z.appendChild(el('span', null, zahl(anteile[k], 0) + ' %')); b.appendChild(z);
    });
    return b;
  }
  function kurve(titel, punkte, feld, einheit, b) {
    var w = punkte.filter(function (p) { return typeof p[feld] === 'number'; });
    var box = el('div', 'sc-kurve'), kopf = el('div', 't');
    kopf.appendChild(el('span', null, titel)); kopf.appendChild(document.createTextNode(' (' + einheit + ')')); box.appendChild(kopf);
    if (w.length < 2) { box.appendChild(el('p', 'sc-hinweis', 'Noch zu wenige Stichproben.')); return box; }
    var NS = 'http://www.w3.org/2000/svg', W = 600, H = 120, L = 34;
    var min = Math.min.apply(null, w.map(function (p) { return p[feld]; })), max = Math.max.apply(null, w.map(function (p) { return p[feld]; }));
    if (max - min < 1) { max += 1; min -= 1; }
    var t0 = new Date(w[0].zeit).getTime(), t1 = new Date(w[w.length - 1].zeit).getTime() || t0 + 1;
    var x = function (p) { return L + (W - L - 4) * ((new Date(p.zeit).getTime() - t0) / Math.max(1, t1 - t0)); };
    var y = function (v) { return 6 + (H - 22) * (1 - (v - min) / (max - min)); };
    var svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('preserveAspectRatio', 'none');
    svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', titel);
    [min, (min + max) / 2, max].forEach(function (v) {
      var g = document.createElementNS(NS, 'line'); g.setAttribute('class', 'raster');
      g.setAttribute('x1', L); g.setAttribute('x2', W); g.setAttribute('y1', y(v)); g.setAttribute('y2', y(v)); svg.appendChild(g);
      var a = document.createElementNS(NS, 'text'); a.setAttribute('class', 'achse'); a.setAttribute('x', 0); a.setAttribute('y', y(v) + 4); a.textContent = zahl(v, 0); svg.appendChild(a);
    });
    var pl = document.createElementNS(NS, 'polyline'); pl.setAttribute('class', 'linie' + (b ? ' b' : ''));
    pl.setAttribute('points', w.map(function (p) { return x(p).toFixed(1) + ',' + y(p[feld]).toFixed(1); }).join(' '));
    svg.appendChild(pl); box.appendChild(svg);
    var leg = el('div', 'sc-hinweis'); leg.textContent = zeit(w[0].zeit) + ' – ' + zeit(w[w.length - 1].zeit); box.appendChild(leg);
    return box;
  }

  // ---------------------------------------------------------------- Ansicht
  function zeigen(d) {
    var a = $('scAnsicht'); a.textContent = ''; a.className = 'sc-ansicht'; a.hidden = false;
    var z = d.zeitraum || {};
    var kopf = el('div', 'sc-zeit');
    kopf.appendChild(el('span', null, T('Zeitraum {von} bis {bis}', { von: zeit(z.von, true), bis: zeit(z.bis, true) })));
    kopf.appendChild(el('span', 'marke' + (z.abgelaufen ? ' ab' : ''), z.abgelaufen ? 'abgelaufen' : 'läuft'));
    kopf.appendChild(el('span', 'sc-hinweis', T('Stand {zeit}', { zeit: zeit(d.stand, true) })));
    a.appendChild(kopf);
    if (z.abgelaufen) a.appendChild(el('p', 'sc-hinweis', T('Zeitraum abgelaufen am {datum} – das ist der Abschluss-Bericht.', { datum: zeit(z.bis, true) })));

    // System
    var s = d.system || {}, sys = abschnitt('Unser System');
    var weg = el('div', 'sc-weg');
    (s.stationen || []).forEach(function (r) { weg.appendChild(el('span', null, r)); });
    weg.appendChild(el('i', null, '→'));
    weg.appendChild(el('span', 'r', s.router || 'Mobilfunk-Router'));
    weg.appendChild(el('i', null, '→'));
    weg.appendChild(el('span', 'r', [s.anbieter || 'Mobilfunk', s.netz].filter(Boolean).join(' · ')));
    weg.appendChild(el('i', null, '→'));
    weg.appendChild(el('span', null, 'Internet'));
    sys.appendChild(weg);
    var sk = el('div', 'sc-kacheln'); sk.classList.add('sc-oben');
    sk.appendChild(kachel('Aktive SIM', s.aktiveSim || '–'));
    sk.appendChild(kachel('Netz jetzt', s.netz || '–'));
    var abo = d.abo || {}, soll = typeof abo.sollMbit === 'number' ? zahl(abo.sollMbit, 0) + ' Mbit/s' : '';
    sk.appendChild(kachel('Gebucht', abo.art || (soll ? '–' : T('nicht eingetragen')), soll));
    if (s.sim5gModus) sk.appendChild(kachel('5G-Einstellung am Router', s.sim5gModus));
    sys.appendChild(sk);
    a.appendChild(sys);

    // Leitung
    var l = d.leitung || {}, le = abschnitt('Leitung (gemessen vom PC)');
    var lk = el('div', 'sc-kacheln');
    lk.appendChild(kachel('Verfügbarkeit', zahl(l.verfuegbarkeitProzent, 2) + ' %', T('{n} Messungen', { n: zahl(l.messungen, 0) })));
    lk.appendChild(kachel('Internet Median', zahl(l.internetMs && l.internetMs.median, 0) + ' ms', 'P95 ' + zahl(l.internetMs && l.internetMs.p95, 0) + ' ms'));
    lk.appendChild(kachel('Router Median', zahl(l.routerMs && l.routerMs.median, 0) + ' ms', 'P95 ' + zahl(l.routerMs && l.routerMs.p95, 0) + ' ms'));
    lk.appendChild(kachel('DNS Median', zahl(l.dnsMs && l.dnsMs.median, 0) + ' ms', 'P95 ' + zahl(l.dnsMs && l.dnsMs.p95, 0) + ' ms'));
    lk.appendChild(kachel('Paketverlust', zahl(l.verlustProzent, 2) + ' %'));
    lk.appendChild(kachel('Ausfälle', zahl((l.ausfaelle || []).length, 0)));
    le.appendChild(lk);
    if ((l.ausfaelle || []).length) {
      var ul = el('ul', 'sc-liste');
      l.ausfaelle.forEach(function (x) {
        ul.appendChild(el('li', null, zeit(x.von) + ' – ' + zeit(x.bis) + ' · ' + T('{n} min', { n: x.minuten }) + ' · ' + (x.art === 'router' ? T('Router antwortet nicht') : T('Internet weg'))));
      });
      le.appendChild(ul);
    }
    a.appendChild(le);

    // Funk
    var f = d.funk || {}, fu = abschnitt('Mobilfunk (sagt der Router)');
    if (!f.minuten) fu.appendChild(el('p', 'sc-hinweis', 'Für diesen Zeitraum gibt es noch keine Funkwerte vom Router.'));
    else {
      var fk = el('div', 'sc-kacheln');
      fk.appendChild(kachel('RSRP Median', zahl(f.rsrp && f.rsrp.median, 0) + ' dBm', T('schlechteste 10 %: {w}', { w: zahl(f.rsrp && f.rsrp.p10, 0) + ' dBm' })));
      fk.appendChild(kachel('SINR Median', zahl(f.sinr && f.sinr.median, 1) + ' dB', T('schlechteste 10 %: {w}', { w: zahl(f.sinr && f.sinr.p10, 1) + ' dB' })));
      fk.appendChild(kachel('RSRQ Median', zahl(f.rsrq && f.rsrq.median, 0) + ' dB'));
      fk.appendChild(kachel('Trägerbündelung', zahl(f.buendelungProzent, 0) + ' %'));
      fk.appendChild(kachel('Zellwechsel', zahl(f.zellwechsel, 0), T('{n} Zellen', { n: zahl(f.zellen, 0) })));
      fk.appendChild(kachel('Minuten mit Werten', zahl(f.minuten, 0)));
      fu.appendChild(fk);
      fu.appendChild(el('p', 'sc-hinweis', 'Netzart über die Zeit'));
      fu.appendChild(balken(f.netzAnteil));
      if (f.baender) fu.appendChild(el('p', 'sc-hinweis', T('Bänder zuletzt: {b}', { b: f.baender })));
      if ((f.befunde || []).length) {
        fu.appendChild(el('h3', null, 'Befunde'));
        var bl = el('ul', 'sc-liste'); f.befunde.forEach(function (x) { bl.appendChild(el('li', null, x)); }); fu.appendChild(bl);
      }
      if ((f.fragen || []).length) {
        fu.appendChild(el('h3', null, 'Unsere Fragen'));
        var ql = el('ul', 'sc-liste'); f.fragen.forEach(function (x) { ql.appendChild(el('li', null, x)); }); fu.appendChild(ql);
      }
    }
    a.appendChild(fu);

    // Verlauf
    var st = d.stunden || [], ve = abschnitt('Verlauf je Stunde');
    var ku = el('div', 'sc-kurven');
    ku.appendChild(kurve('Internet Median', st, 'internetMs', 'ms'));
    ku.appendChild(kurve('SINR', st, 'sinr', 'dB', true));
    ve.appendChild(ku);
    a.appendChild(ve);

    // Speedtests
    var sp = d.speedtests || [], se = abschnitt('Speedtests am Router');
    if (!sp.length) se.appendChild(el('p', 'sc-hinweis', 'Im Zeitraum lief noch kein Speedtest.'));
    else {
      var rahmen = el('div', 'sc-tab-rahmen'), tab = el('table', 'sc-tabelle'), thead = el('thead'), tr = el('tr');
      ['Zeit', 'SIM', 'Netz', 'Download', 'Upload', 'Latenz'].forEach(function (h) { tr.appendChild(el('th', null, h)); });
      thead.appendChild(tr); tab.appendChild(thead);
      var tb = el('tbody');
      sp.forEach(function (x) {
        var r = el('tr');
        [zeit(x.zeit), [x.sim, x.anbieter].filter(Boolean).join(' · '), x.netz || '–', zahl(x.downMbit, 1) + ' Mbit/s', zahl(x.upMbit, 1) + ' Mbit/s', zahl(x.latenzMs, 0) + ' ms']
          .forEach(function (v) { r.appendChild(el('td', null, v)); });
        tb.appendChild(r);
      });
      tab.appendChild(tb); rahmen.appendChild(tab); se.appendChild(rahmen);
    }
    a.appendChild(se);

    a.appendChild(el('p', 'sc-hinweis', 'Gemessen und verschlüsselt von Caelum Pandora. Ohne Geräte- oder Personennamen, Adressen oder SIM-Nummern.'));
  }

  // ---------------------------------------------------------------- Ablauf
  async function los(roh) {
    var m = $('scMeldung'), btn = $('scBtn');
    var code = norm(roh);
    if (!code) { $('scAnsicht').hidden = true; m.className = 'sc-meldung'; m.textContent = T('Der Code hat 16 Zeichen (ohne 0, O, 1 und I).'); return; }
    btn.disabled = true; m.className = 'sc-meldung ok'; m.textContent = T('Öffne …');
    try {
      zeigen(await oeffnen(code));
      m.textContent = '';
    } catch (e) {
      $('scAnsicht').hidden = true;
      m.className = 'sc-meldung'; m.textContent = T(e.message);
    } finally { btn.disabled = false; }
  }

  $('scForm').addEventListener('submit', function (e) { e.preventDefault(); los($('scCode').value); });
  if (location.hash.length > 1) {
    var h = decodeURIComponent(location.hash.slice(1));
    $('scCode').value = h;
    // Code aus der Adresszeile nehmen (nicht im Verlauf stehen lassen)
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    los(h);
  }
})();
