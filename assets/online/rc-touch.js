// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 22.12.2026 – Kenny: „kleine kurze spiele … über handy netz zu spielen“. Freigabe offen (GB-8).
// Caelum Online › Lokal: Touch-Steuerung für „Gegen den Autopilot“. Das Auto gibt selbst Gas, zwei Daumen lenken, die Mitte bremst.
// Schickt dieselben Tasten wie die Tastatur (W A S D), rc-lokal.js und der Fahrkern bleiben unverändert. Keine Netzverbindung.
(function () {
  'use strict';
  var L = window.CaelumRcLokal, seite = document.querySelector('[data-seite="spiel"]');
  if (!L || !seite || !window.PointerEvent) return;
  var gedrueckt = {}, an = {};
  function taste(code, runter) {
    if (!!gedrueckt[code] === runter) return;
    gedrueckt[code] = runter;
    window.dispatchEvent(new KeyboardEvent(runter ? 'keydown' : 'keyup', { code: code, cancelable: true }));
  }
  function knopf(klasse, zeichen, name, code) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'rc-touch-knopf ' + klasse; b.textContent = zeichen; b.setAttribute('aria-label', name);
    if (code) {
      b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); b.setPointerCapture(ev.pointerId); an[code] = true; });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function () { an[code] = false; }); });
      b.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    }
    return b;
  }
  var leiste = document.createElement('div'); leiste.className = 'rc-touch'; leiste.hidden = true;
  leiste.append(knopf('rc-touch-links', '◀', 'Links', 'KeyA'), knopf('rc-touch-bremse', '■', 'Bremse', 'KeyS'), knopf('rc-touch-rechts', '▶', 'Rechts', 'KeyD'));
  var ziel = document.createElement('div'); ziel.className = 'rc-touch-ziel'; ziel.hidden = true;
  var nochmal = knopf('', '↻', 'Nochmal'), menue = knopf('', '✕', 'Menü');
  nochmal.addEventListener('click', function () { L.start('bot'); });
  function insMenue() { loslassen(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', cancelable: true })); }
  menue.addEventListener('click', insMenue);
  var raus = knopf('rc-touch-menue', '✕', 'Menü'); raus.hidden = true; raus.addEventListener('click', insMenue);
  ziel.append(nochmal, menue); seite.append(leiste, ziel, raus);
  function loslassen() { ['KeyW', 'KeyA', 'KeyS', 'KeyD'].forEach(function (c) { taste(c, false); }); an = {}; }

  var touch = window.matchMedia('(pointer: coarse)').matches, vorher = 'aus';
  window.addEventListener('pointerdown', function (ev) { if (ev.pointerType === 'touch') touch = true; }, true);
  window.addEventListener('blur', function () { gedrueckt = {}; an = {}; });   // rc-lokal.js vergisst beim Wechsel ebenfalls alle Tasten
  (function takt() {
    requestAnimationFrame(takt);
    var z = L.zustand, aktiv = touch && z !== 'aus' && seite.getAttribute('data-modus') === 'bot';
    leiste.hidden = raus.hidden = !aktiv || z === 'ziel'; ziel.hidden = !aktiv || z !== 'ziel';
    seite.classList.toggle('rc-mit-touch', aktiv);
    if (aktiv && z !== 'ziel') {
      if (vorher === 'aus' || vorher === 'ziel') gedrueckt = {};
      taste('KeyW', !an.KeyS); taste('KeyS', !!an.KeyS); taste('KeyA', !!an.KeyA); taste('KeyD', !!an.KeyD);
    } else if (gedrueckt.KeyW || gedrueckt.KeyS || gedrueckt.KeyA || gedrueckt.KeyD) loslassen();
    vorher = z;
  })();
})();
