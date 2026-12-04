// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 04.12.2026 – Piktogramme für die Labor-Unterseiten (L4, Wunsch Kenny: „designte vektorbasierte Zeichen“);
// Freigabe durch Kenny Looser (GB-8).
// Ein Strich-Zeichensatz (24 × 24, 1,6 px Linie, runde Enden), gezeichnet als SVG-Pfade – keine Bilder, keine Schrift, CSP-tauglich.
// Aufruf: window.CaelumPikto('chip') → <svg class="pikto">; unbekannter Name → null.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var P = {
    buch:     ['M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5C4.7 20 4 19.3 4 18.5z', 'M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z', 'M6.5 8h2.5M6.5 11h2.5M15 8h2.5M15 11h2.5'],
    terminal: ['M3 5.5C3 4.7 3.7 4 4.5 4h15c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5h-15C3.7 20 3 19.3 3 18.5z', 'M7 9.5l3 2.5-3 2.5', 'M12.5 15H17'],
    fenster:  ['M3 6.5C3 5.7 3.7 5 4.5 5H13v9H4.5C3.7 14 3 13.3 3 12.5z', 'M3 8h10', 'M11 10h8.5c.8 0 1.5.7 1.5 1.5v6c0 .8-.7 1.5-1.5 1.5h-7c-.8 0-1.5-.7-1.5-1.5z', 'M11 13h10'],
    klammern: ['M8 4C6 4 6 5.5 6 7v2.5C6 11 5 12 3.5 12 5 12 6 13 6 14.5V17c0 1.5 0 3 2 3', 'M16 4c2 0 2 1.5 2 3v2.5c0 1.5 1 2.5 2.5 2.5-1.5 0-2.5 1-2.5 2.5V17c0 1.5 0 3-2 3', 'M10.5 12h.01M13.5 12h.01'],
    handy:    ['M7 4.5C7 3.7 7.7 3 8.5 3h7c.8 0 1.5.7 1.5 1.5v15c0 .8-.7 1.5-1.5 1.5h-7C7.7 21 7 20.3 7 19.5z', 'M10.5 18h3', 'M9.5 8l2 1.5-2 1.5'],
    liste:    ['M9 6h11M9 12h11M9 18h11', 'M4 6l1 1 2-2M4 12l1 1 2-2', 'M4.5 18h1'],
    bildschirm: ['M3 5.5C3 4.7 3.7 4 4.5 4h15c.8 0 1.5.7 1.5 1.5v10c0 .8-.7 1.5-1.5 1.5h-15C3.7 17 3 16.3 3 15.5z', 'M9 21h6M12 17v4', 'M6 7h4v3H6zM12 7h6M12 10h4'],
    eingabe:  ['M4 7l4 5-4 5', 'M11 17h9', 'M11 7h6'],
    browser:  ['M3 5.5C3 4.7 3.7 4 4.5 4h15c.8 0 1.5.7 1.5 1.5v13c0 .8-.7 1.5-1.5 1.5h-15C3.7 20 3 19.3 3 18.5z', 'M3 8.5h18', 'M6 6.3h.01M8.5 6.3h.01', 'M8 12h8v5H8z'],
    pruefen:  ['M6 3.5h9l3.5 3.5v13.5H6z', 'M15 3.5V7h3.5', 'M9 12.5l2 2 4-4.5', 'M9 18h6'],
    fern:     ['M3 6.5C3 5.7 3.7 5 4.5 5h9c.8 0 1.5.7 1.5 1.5v6c0 .8-.7 1.5-1.5 1.5h-9C3.7 14 3 13.3 3 12.5z', 'M7 17h4M9 14v3', 'M17.5 10a3 3 0 0 1 0 6M19.5 7.5a6.5 6.5 0 0 1 0 11'],
    chip:     ['M7 7h10v10H7z', 'M10 10h4v4h-4z', 'M9.5 7V4M14.5 7V4M9.5 20v-3M14.5 20v-3M7 9.5H4M7 14.5H4M20 9.5h-3M20 14.5h-3'],
    funk:     ['M12 20v-7', 'M10 13h4', 'M8.5 9.5a5 5 0 0 1 7 0M6 7a8.5 8.5 0 0 1 12 0', 'M12 12h.01'],
    mesh:     ['M6 6h.01M18 6h.01M12 12h.01M6 18h.01M18 18h.01', 'M7.4 7.4l3.2 3.2M16.6 7.4l-3.2 3.2M7.4 16.6l3.2-3.2M16.6 16.6l-3.2-3.2M7.5 6h9M7.5 18h9'],
    pixel:    ['M4 4h16v16H4z', 'M4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16', 'M9.3 9.3h5.3v5.3H9.3z'],
    licht:    ['M12 4a5.5 5.5 0 0 1 3.3 9.9c-.5.4-.8 1-.8 1.6V16h-5v-.5c0-.6-.3-1.2-.8-1.6A5.5 5.5 0 0 1 12 4z', 'M9.5 19h5M10.5 21.5h3'],
    anzeige:  ['M3 6.5C3 5.7 3.7 5 4.5 5h15c.8 0 1.5.7 1.5 1.5v9c0 .8-.7 1.5-1.5 1.5h-15C3 17 3 16.3 3 15.5z', 'M6 14l3.5-4 3 3 2-2 3.5 3', 'M8 20h8'],
    messen:   ['M4 18a8 8 0 0 1 16 0', 'M12 18l4-6', 'M6.5 12.5l1 1M12 9v1.5M17.5 12.5l-1 1'],
    netz:     ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17z', 'M3.5 12h17', 'M12 3.5c2.3 2.3 3.3 5.2 3.3 8.5s-1 6.2-3.3 8.5c-2.3-2.3-3.3-5.2-3.3-8.5s1-6.2 3.3-8.5z'],
    usb:      ['M12 3v14', 'M9.5 5.5L12 3l2.5 2.5', 'M12 13l-4-2.5V8M12 11l4-2V7', 'M7 7h2v2H7zM15 5.5a1 1 0 1 0 2 0 1 1 0 0 0-2 0', 'M10.5 19.5a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0'],
    linux:    ['M12 3.5c-2.2 0-3.5 2-3.5 4.5 0 1.6-.4 2.6-1.5 4C5.6 13.8 5 15.6 5.5 17.5c.4 1.6 3.2 2.9 6.5 2.9s6.1-1.3 6.5-2.9c.5-1.9-.1-3.7-1.5-5.5-1.1-1.4-1.5-2.4-1.5-4 0-2.5-1.3-4.5-3.5-4.5z', 'M10.5 7.5h.01M13.5 7.5h.01', 'M11 10l1 .8 1-.8']
  };
  window.CaelumPikto = function (name) {
    var d = P[name]; if (!d) return null;
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'pikto pikto-' + name);
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    d.forEach(function (x) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', x); s.appendChild(p); });
    return s;
  };
})();
