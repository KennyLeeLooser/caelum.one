// Copyright © 2026 Caelum GmbH, Kenny Looser. KI-Beitrag (Claude, GB-7), 21.12.2026.
// Startmenü Caelum Online wie im Spiel: Pfeiltasten / Gamepad wählen, Enter / A bestätigt, Esc / B zurück, Maus geht auch.
(function () {
  'use strict';
  var menue = document.getElementById('menue');
  var seite = 'start', sel = 0;

  function punkte() {
    var s = menue.querySelector('[data-seite="' + seite + '"]');
    return Array.prototype.slice.call(s.querySelectorAll('.om-kachel, .om-zeile'));
  }
  function zeigen() {
    menue.querySelectorAll('[data-seite]').forEach(function (s) { s.hidden = s.getAttribute('data-seite') !== seite; });
    menue.querySelectorAll('[data-fuer]').forEach(function (s) { s.hidden = s.getAttribute('data-fuer') !== seite; });
    var p = punkte();
    if (sel >= p.length) sel = p.length - 1;
    p.forEach(function (e, i) { e.classList.toggle('an', i === sel); });
    // Wahl im Online-Rennen: die Tafel rechts zeigt, was die gewählte Zeile bedeutet (Browser-Referenz, Windows, Server).
    var t = p[sel] && p[sel].getAttribute('data-tafel');
    if (t) menue.querySelectorAll('[data-tafel-fuer]').forEach(function (x) { x.hidden = x.getAttribute('data-tafel-fuer') !== t; });
  }
  function wechsel(s) { seite = s; sel = 0; zeigen(); var p = punkte(); if (p[0] && p[0].focus) p[0].focus({ preventScroll: true }); }
  function waehlen() {
    var e = punkte()[sel]; if (!e || e.disabled) return;
    var inp = e.querySelector('input'); if (inp) { inp.focus(); return; }
    e.click();
  }
  function bewegen(dx, dy) {
    var n = punkte().length; if (!n) return;
    if (seite === 'start') { if (dx) sel = (sel + dx + n) % n; if (dy) sel = (sel + 2 * dy + n) % n; }
    else if (dy) sel = (sel + dy + n) % n;
    zeigen();
    var e = punkte()[sel]; if (e && e.focus && !e.querySelector('input')) e.focus({ preventScroll: true });
  }
  function zurueck() { if (seite === 'spiel') wechsel('lokal'); else if (seite !== 'start') wechsel('start'); }
  // Für das Spiel (rc-lokal.js): zurück ins Menü, Auswahl auf der Zeile, mit der es gestartet wurde.
  window.CaelumOnlineMenue = { wechsel: function (s, auf) { wechsel(s); var p = punkte(), i = auf ? p.indexOf(auf) : -1; if (i >= 0) { sel = i; zeigen(); auf.focus({ preventScroll: true }); } } };

  menue.addEventListener('click', function (ev) {
    var z = ev.target.closest('[data-ziel]'); if (z) { ev.preventDefault(); wechsel(z.getAttribute('data-ziel')); }
  });
  menue.addEventListener('focusin', function (ev) {
    var i = punkte().indexOf(ev.target.closest('.om-kachel, .om-zeile')); if (i >= 0 && i !== sel) { sel = i; zeigen(); }
  });
  // Reduzierte Bewegung: animierte Schema-Autos anhalten (SMIL lässt sich nicht per CSS stoppen)
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    menue.querySelectorAll('.om-schema animateMotion').forEach(function (a) { var c = a.parentNode; c.removeChild(a); c.setAttribute('transform', c.getAttribute('data-ruhe') || ''); });
  menue.addEventListener('mousemove', function (ev) {
    var e = ev.target.closest('.om-kachel, .om-zeile'); if (!e) return;
    var i = punkte().indexOf(e); if (i >= 0 && i !== sel) { sel = i; zeigen(); }
  });

  document.addEventListener('keydown', function (ev) {
    var tippt = document.activeElement && document.activeElement.tagName === 'INPUT';
    if (tippt) { if (ev.key === 'Enter' || ev.key === 'Escape') { document.activeElement.blur(); ev.preventDefault(); } return; }
    var k = ev.key;
    if (k === 'ArrowLeft' || k === 'a') bewegen(-1, 0);
    else if (k === 'ArrowRight' || k === 'd') bewegen(1, 0);
    else if (k === 'ArrowUp' || k === 'w') bewegen(0, -1);
    else if (k === 'ArrowDown' || k === 's') bewegen(0, 1);
    else if (k === 'Enter' || k === ' ') waehlen();
    else if (k === 'Escape' || k === 'Backspace') zurueck();
    else return;
    ev.preventDefault();
  });

  // Gamepad: Steuerkreuz / Stick, A (0) = OK, B (1) = zurück
  var alt = {}, wiederholen = 0;
  function pads() {
    var g = navigator.getGamepads ? navigator.getGamepads() : [];
    var jetzt = { a: false, b: false, x: 0, y: 0 };
    for (var i = 0; i < g.length; i++) {
      var p = g[i]; if (!p) continue;
      var t = p.buttons;
      if (t[0] && t[0].pressed) jetzt.a = true;
      if (t[1] && t[1].pressed) jetzt.b = true;
      if (t[12] && t[12].pressed || p.axes[1] < -.6) jetzt.y = -1;
      if (t[13] && t[13].pressed || p.axes[1] > .6) jetzt.y = 1;
      if (t[14] && t[14].pressed || p.axes[0] < -.6) jetzt.x = -1;
      if (t[15] && t[15].pressed || p.axes[0] > .6) jetzt.x = 1;
    }
    var now = performance.now();
    if (seite === 'spiel') { alt = jetzt; requestAnimationFrame(pads); return; }   // im Spiel liest rc-lokal.js die Gamepads
    if ((jetzt.x || jetzt.y) && (jetzt.x !== alt.x || jetzt.y !== alt.y || now > wiederholen)) {
      bewegen(jetzt.x, jetzt.y); wiederholen = now + (jetzt.x !== alt.x || jetzt.y !== alt.y ? 400 : 250);
    }
    if (jetzt.a && !alt.a) waehlen();
    if (jetzt.b && !alt.b) zurueck();
    alt = jetzt;
    requestAnimationFrame(pads);
  }
  window.addEventListener('gamepadconnected', function () { requestAnimationFrame(pads); }, { once: true });

  // Einstellungen: Name und Format bleiben im Browser
  var name = document.getElementById('om-name');
  try { name.value = localStorage.getItem('caelum-online-name') || ''; } catch (e) { /* privat */ }
  name.addEventListener('change', function () { try { localStorage.setItem('caelum-online-name', name.value.trim().slice(0, 24)); } catch (e) { /* privat */ } });
  function format(f) {
    menue.setAttribute('data-format', f);
    menue.querySelectorAll('[data-format-text]').forEach(function (s) { s.hidden = s.getAttribute('data-format-text') !== f; });
    try { localStorage.setItem('caelum-online-format', f); } catch (e) { /* privat */ }
  }
  document.getElementById('om-format').addEventListener('click', function () { format(menue.getAttribute('data-format') === 'tv' ? 'handheld' : 'tv'); });
  var gespeichert = null; try { gespeichert = localStorage.getItem('caelum-online-format'); } catch (e) { /* privat */ }
  format(gespeichert || (window.innerHeight >= 1000 ? 'tv' : 'handheld'));

  // Einstieg von der Rennseite, wenn der Spielserver aus ist (26.12.2026): gleich zum Fahren ohne Server
  if (location.hash === '#lokal') wechsel('lokal'); else zeigen();
})();
