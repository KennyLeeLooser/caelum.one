// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Spielt eine Unity-WebGL-Demo aus /developer/<ordner>/Build/<name>.* ab (Eintrag in /developer/demos.json, Feld webgl).
// Lädt nur Dateien von der eigenen Adresse; der Unity-Lader kommt aus dem Build selbst.
// KI-Beitrag (Claude, GB-7), 20.11.2026 – Freigabe durch Kenny Looser ausstehend (GB-8).
(function () {
  'use strict';
  var id = new URLSearchParams(location.search).get('id') || '';
  var meldung = document.getElementById('meldung'), balken = document.getElementById('balken'), laden = document.getElementById('laden');
  var canvas = document.getElementById('unity-canvas'), vollbild = document.getElementById('vollbild');
  // Sätze mit Platzhalter über CaelumSprache.t (02.12.2026), sonst Deutsch
  function T(de, w) { return window.CaelumSprache ? window.CaelumSprache.t(de, w) : de.replace(/\{(\w+)\}/g, function (m, k) { return w && k in w ? w[k] : m; }); }
  // fehler(text) oder fehler(function) – eine Funktion baut den Satz bei jedem Sprachwechsel neu (Wörterbuch lädt parallel)
  var satz = null;
  function fehler(text) { satz = typeof text === 'function' ? text : null; meldung.textContent = satz ? satz() : text; balken.parentNode.hidden = true; hinweis.hidden = true; }
  // Hinweis erst nach 5 s zeigen, und nur solange diese Fassung hier noch nie fertig geladen wurde (Merker im Browser, 24.12.2026)
  function gemerkt(v) {
    try { if (v === undefined) return localStorage.getItem('caelum-demo-' + id); localStorage.setItem('caelum-demo-' + id, v); } catch (e) { }
    return null;
  }
  var hinweis = document.getElementById('hinweis'), hinweisSatz = null;
  function zeigeHinweis(mb) {
    hinweisSatz = function () { return T('Der erste Start lädt rund {mb} MB und dauert am längsten. Danach bleibt die Demo in diesem Browser gespeichert.', { mb: mb }); };
    setTimeout(function () { if (!laden.hidden && !balken.parentNode.hidden) { hinweis.textContent = hinweisSatz(); hinweis.hidden = false; } }, 5000);
  }
  function fortschritt(p) {
    var n = Math.round(p * 100);
    balken.style.width = n + '%';
    satz = function () { return T('Demo wird geladen … {p} %', { p: n }); };
    meldung.textContent = satz();
  }
  document.addEventListener('caelum-sprache', function () {
    if (satz) meldung.textContent = satz();
    if (hinweisSatz && !hinweis.hidden) hinweis.textContent = hinweisSatz();
  });
  if (!/^[a-z0-9-]{1,40}$/.test(id)) { fehler('Diese Demo gibt es nicht.'); return; }

  fetch('/developer/demos.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      var d = (j.demos || []).filter(function (x) { return x.id === id; })[0];
      if (!d) return fehler('Diese Demo gibt es nicht.');
      // Name der Demo im Browser-Reiter, auch nach einem Sprachwechsel: sprache.js setzt sonst den festen Titel zurück (25.12.2026)
      var reiter = function () { document.title = T(d.titel) + ' · Developer · Caelum GmbH'; };
      reiter(); document.addEventListener('caelum-sprache', reiter);
      document.getElementById('titel').textContent = d.titel;
      // Zurück in den Reiter dieses Spiels (25.12.2026)
      if (/^[a-z0-9]{1,20}$/.test(d.spiel || '')) document.querySelectorAll('header a').forEach(function (a) { a.href = '/developer/#' + d.spiel; });
      var w = d.webgl;
      if (!w || !/^[a-z0-9-]{1,40}$/.test(w.ordner || '') || !/^[A-Za-z0-9_.-]{1,60}$/.test(w.name || ''))
        return fehler(function () { return T('Für {name} gibt es noch keine Web-Fassung.', { name: T(d.titel) }); });
      if (!window.WebAssembly) return fehler('Dieser Browser kann keine WebGL-Spiele abspielen (WebAssembly fehlt).');
      var basis = '/developer/' + w.ordner + '/Build/' + w.name, endung = w.endung || '';   // endung z. B. '.unityweb' oder ''
      var s = document.createElement('script');
      s.src = basis + '.loader.js';
      // Controller (26.12.2026): Nennt die Demo ihre Belegung, kommt zuerst das Modul mit den Einstellungen; es muss vor dem Spiel da sein
      var starten = function () { document.body.appendChild(s); };
      if (Array.isArray(d.controller) && d.controller.length && navigator.getGamepads) {
        var c = document.createElement('script'), los = starten;
        starten = function () { document.body.appendChild(c); };
        c.src = '/assets/controller.js?v=1';
        c.onload = function () { if (window.CaelumController) window.CaelumController.starten(d.controller, canvas); los(); };
        c.onerror = los;
      }
      var fassung = w.version || '1';
      if (w.mb > 0 && gemerkt() !== fassung) zeigeHinweis(Math.round(w.mb));
      s.onerror = function () { fehler('Die Demo konnte nicht geladen werden.'); };
      s.onload = function () {
        if (typeof window.createUnityInstance !== 'function') return fehler('Die Demo konnte nicht gestartet werden.');
        window.createUnityInstance(canvas, {
          dataUrl: basis + '.data' + endung,
          frameworkUrl: basis + '.framework.js' + endung,
          codeUrl: basis + '.wasm' + endung,
          // Auch Programmcode im Browser behalten (Standard des Laders: nur die Daten); fragt vor jedem Start nach neuer Fassung
          cacheControl: function () { return 'must-revalidate'; },
          companyName: 'Caelum GmbH', productName: d.titel, productVersion: fassung,
          // Lehnt der Browser das Einfangen der Maus ab (z. B. kurz nach Esc), läuft das Spiel einfach weiter.
          // Ohne diese Zeile zeigt Unity dafür ein Meldungsfenster, das die Seite anhält.
          errorHandler: function (text) { return /pointer ?lock|exited the lock/i.test(text); },
          devicePixelRatio: Math.min(2, window.devicePixelRatio || 1)
        }, fortschritt)
          .then(function (inst) {
            laden.hidden = true; canvas.focus(); gemerkt(fassung);
            if (window.CaelumController) window.CaelumController.bereit();
            vollbild.hidden = false;
            vollbild.addEventListener('click', function () { inst.SetFullscreen(1); });
          })
          .catch(function () { fehler('Die Demo konnte nicht gestartet werden.'); });
      };
      starten();
    })
    .catch(function () { fehler('Die Demo-Liste konnte nicht geladen werden.'); });
})();
