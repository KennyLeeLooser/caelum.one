// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Zeigt, ob der Spielserver läuft: füllt jedes <output class="serverstand"> mit „Spielserver online“ oder „Spielserver offline“.
// Dafür öffnet die Seite kurz eine Verbindung zum Server und schliesst sie gleich wieder, ohne Namen und ohne Platz im Rennen.
// Gefragt wird, wenn die Anzeige eine Sekunde im Bild ist (wer vorbeirollt, fragt nicht), danach alle 30 Sekunden.
// Rührt sich niemand (Suchmaschinen, Prüfprogramme), wartet die erste Frage 5 Sekunden.
// In der Vorschau auf dem eigenen PC bleibt die Anzeige leer: Der Server lässt nur unsere Seite zu.
// KI-Beitrag (Claude, GB-7), 26.12.2026 – Auftrag Kenny „bitte anzeigen online ob der server aktiv ist oder nicht“, Freigabe GB-8 offen.
(function () {
  'use strict';
  var ADRESSE = 'wss://spiel.caelum.one/online', PAUSE = 30000, FRIST = 8000;
  if (!/(^|\.)caelum\.one$/.test(location.hostname) || !window.WebSocket || !window.IntersectionObserver) return;

  var felder = [], imBild = [], stand = null, zuletzt = 0, uhr = 0, fragt = false, jemandDa = false;
  var blick = new IntersectionObserver(function (liste) {
    liste.forEach(function (x) {
      var i = imBild.indexOf(x.target);
      if (x.isIntersecting && i < 0) imBild.push(x.target); else if (!x.isIntersecting && i >= 0) imBild.splice(i, 1);
    });
    planen();
  });

  function planen() {
    clearTimeout(uhr);
    if (!fragt && imBild.length && !document.hidden) uhr = setTimeout(fragen, Math.max(jemandDa ? 1000 : 5000, zuletzt + PAUSE - Date.now()));
  }
  function fragen() {
    var ws, frist, fertig = false;
    zuletzt = Date.now();
    if (navigator.onLine === false) { planen(); return; }   // Der Besucher selbst hat kein Netz: Das sagt nichts über den Server
    fragt = true;
    function ende(an) {
      if (fertig) return;
      fertig = true; fragt = false; clearTimeout(frist);
      try { ws.close(); } catch (e) {}
      if (an !== stand) { stand = an; felder.forEach(schreiben); }
      document.dispatchEvent(new CustomEvent('caelum-serverstand', { detail: { an: an } }));
      planen();
    }
    frist = setTimeout(function () { ende(false); }, FRIST);
    try { ws = new WebSocket(ADRESSE); } catch (e) { ende(false); return; }
    ws.onopen = function () { ende(true); };
    ws.onerror = ws.onclose = function () { ende(false); };
  }
  function schreiben(f) {
    f.className = 'serverstand ' + (stand ? 'an' : 'aus');
    f.textContent = stand ? 'Spielserver online' : 'Spielserver offline';
  }
  // Neue Felder übernehmen; developer.js ruft das auf, sobald die Karten stehen
  function suchen() {
    Array.prototype.forEach.call(document.querySelectorAll('output.serverstand'), function (f) {
      if (felder.indexOf(f) >= 0) return;
      felder.push(f); if (stand !== null) schreiben(f);
      blick.observe(f);
    });
  }
  document.addEventListener('visibilitychange', planen);
  ['pointermove', 'pointerdown', 'keydown'].forEach(function (e) {
    addEventListener(e, function () { if (!jemandDa) { jemandDa = true; planen(); } }, { once: true, passive: true });
  });
  window.CaelumServerstand = suchen;
  suchen();
})();
