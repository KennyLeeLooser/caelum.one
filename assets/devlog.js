// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Devlog /developer/devlog/: Bild der Galerie gross anzeigen (dialog), Esc oder Klick daneben schliesst.
// KI-Beitrag (Claude, GB-7), 21.12.2026 – Freigabe durch Kenny Looser ausstehend (GB-8).
(function () {
  'use strict';
  var galerie = document.getElementById('galerie'), d = document.getElementById('gross'),
      bild = document.getElementById('gbild'), zu = document.getElementById('zu');
  if (!galerie || !d || !bild || typeof d.showModal !== 'function') return;
  galerie.addEventListener('click', function (e) {
    var k = e.target.closest('.zoom');
    if (!k) return;
    var img = k.querySelector('img');
    bild.src = img.src; bild.alt = img.alt;
    d.showModal();
  });
  zu.addEventListener('click', function () { d.close(); });
  d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
})();
