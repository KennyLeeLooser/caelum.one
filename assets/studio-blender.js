// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Studio · Blender 3D: Bilder aus Blender (Testrenders aus dem Devlog). Modul „blenderBilder“ für bereich.js.
// KI-Beitrag (Claude, GB-7), 23.12.2026 – Freigabe durch Kenny Looser ausstehend (GB-8).
(function () {
  'use strict';
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function bild(datei, unterschrift) {
    var f = el('figure', 'blender-bild'), i = el('img');
    i.src = '/developer/devlog/bilder/' + datei; i.alt = ''; i.width = 1600; i.height = 900; i.loading = 'lazy';
    f.appendChild(i); f.appendChild(unterschrift);
    return f;
  }
  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul.blenderBilder = function (s) {
    s.appendChild(el('h2', 'abschnitt', 'Bilder aus Blender'));
    s.appendChild(el('p', null, 'Testrenders unserer Berner Strecke, gerechnet mit Blender Cycles. Gelände und Materialien fehlen noch.'));
    var g = el('div', 'blender-bilder');
    g.appendChild(bild('r2_fahrer.jpg', el('figcaption', null, 'Auffahrt auf die Kornhausbrücke')));
    g.appendChild(bild('r2_gelaender.jpg', el('figcaption', null, 'Geländer aus 2-Meter-Modulen')));
    g.appendChild(bild('r3b_naeher.jpg', el('figcaption', null, 'Leitplanke am Hang nach der Brücke')));
    g.appendChild(bild('r4_fahrer.jpg', el('figcaption', null, 'Sperrung am Streckenende in Wabern')));
    s.appendChild(g);
  };
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'blenderBilder' }));
})();
