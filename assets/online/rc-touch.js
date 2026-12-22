// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 22.12.2026 – Kenny: „kleine kurze spiele … über handy netz zu spielen“, „auf 2 player auslegen direkt auf handy“. Freigabe offen (GB-8).
// Caelum Online › Lokal: Touch-Steuerung, allein gegen den Autopilot oder zu zweit an einem Handy. Die Autos geben selbst Gas,
// zwei Daumen lenken, die Mitte bremst. Zu zweit hochkant: Spieler 2 sitzt gegenüber (Knöpfe oben, gedreht), quer: nebeneinander.
// Schickt dieselben Tasten wie die Tastatur (P1 W A S D, P2 Pfeile), rc-lokal.js und der Fahrkern bleiben unverändert. Keine Netzverbindung.
(function () {
  'use strict';
  var L = window.CaelumRcLokal, seite = document.querySelector('[data-seite="spiel"]');
  if (!L || !seite || !window.PointerEvent) return;
  var TASTEN = [['KeyW', 'KeyS', 'KeyA', 'KeyD'], ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']];   // Gas, Bremse, links, rechts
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
  var leisten = TASTEN.map(function (t, i) {
    var l = document.createElement('div'); l.className = 'rc-touch rc-touch-p' + (i + 1); l.hidden = true;
    l.append(knopf('rc-touch-links', '◀', 'Links', t[2]), knopf('rc-touch-bremse', '■', 'Bremse', t[1]), knopf('rc-touch-rechts', '▶', 'Rechts', t[3]));
    seite.append(l); return l;
  });
  var ziel = document.createElement('div'); ziel.className = 'rc-touch-ziel'; ziel.hidden = true;
  var nochmal = knopf('', '↻', 'Nochmal'), menue = knopf('', '✕', 'Menü'), raus = knopf('rc-touch-menue', '✕', 'Menü'); raus.hidden = true;
  function insMenue() { loslassen(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', cancelable: true })); }
  nochmal.addEventListener('click', function () { L.start(seite.getAttribute('data-modus')); });
  menue.addEventListener('click', insMenue); raus.addEventListener('click', insMenue);
  ziel.append(nochmal, menue); seite.append(ziel, raus);
  function loslassen() { Object.keys(gedrueckt).forEach(function (c) { taste(c, false); }); an = {}; }

  var touch = window.matchMedia('(pointer: coarse)').matches, vorher = 'aus', lief = false;
  window.addEventListener('pointerdown', function (ev) { if (ev.pointerType === 'touch') touch = true; }, true);
  window.addEventListener('blur', function () { gedrueckt = {}; an = {}; });   // rc-lokal.js vergisst beim Wechsel ebenfalls alle Tasten
  (function takt() {
    requestAnimationFrame(takt);
    var z = L.zustand, zwei = seite.getAttribute('data-modus') === '2p', aktiv = touch && z !== 'aus', faehrt = aktiv && z !== 'ziel';
    leisten[0].hidden = !faehrt; leisten[1].hidden = !faehrt || !zwei;
    raus.hidden = !faehrt || (zwei && z === 'countdown'); ziel.hidden = !aktiv || z !== 'ziel';
    seite.classList.toggle('rc-mit-touch', aktiv); seite.classList.toggle('rc-touch-zwei', aktiv && zwei);
    if (faehrt) {
      if (vorher === 'aus' || vorher === 'ziel') gedrueckt = {};
      for (var i = 0; i < (zwei ? 2 : 1); i++) {
        var t = TASTEN[i]; taste(t[0], !an[t[1]]); taste(t[1], !!an[t[1]]); taste(t[2], !!an[t[2]]); taste(t[3], !!an[t[3]]);
      }
    } else if (lief) loslassen();
    vorher = z; lief = faehrt;
  })();
})();
