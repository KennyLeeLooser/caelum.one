// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Labor › Vision (V2 + V3, Kenny 05.12.2026: „Caelum Vision anfangen zu integrieren,
// die Möglichkeiten zeigen und nutzbar machen“): Schaubild Handy → Kopplung → PC → Programme und Anleitung „In 3 Schritten koppeln“.
// 24.12.2026 (Kenny: „auf caelum.one im Vision-Kern zeigen, was Vision kann“): Schaubild „Vom Scanner zum 3D-Modell“ (Scan-Datei → Modell → Blender).
// Quelle (nur gelesen): CaelumVision/ROADMAP.md, CaelumVisionApp/ROADMAP.md. Öffentlich: keine Ports, Adressen, Gerätenamen.
// Gestaltung teilt sich die Klassen py-reihe/py-schritt mit labor-python.css (gleiches Schaubild-Muster). Freigabe GB-8 offen.
(function () {
  'use strict';
  function T(t) { return t; }   // markiert sichtbare Texte für die Übersetzungsprüfung (fehlend.mjs)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pikto(name) { return window.CaelumPikto ? window.CaelumPikto(name) : null; }

  var WEG = [
    ['handy', T('Handy'), T('Die App fotografiert, liest Codes oder zeigt ihren Bildschirm.')],
    ['pruefen', T('Kopplung'), T('Einmal den QR-Code im Fenster am PC scannen – danach kennen sich die beiden.')],
    ['bildschirm', T('PC'), T('Vision nimmt Bilder und Codes an, im eigenen Netz oder per USB-Kabel, ohne Cloud.')],
    ['fenster', T('Programme'), T('Gravur, Pandora und die Gans holen sich, was sie brauchen, über die Schnittstelle.')]
  ];
  var SCHRITTE = [
    [T('Vision am PC starten'), T('Das Fenster zeigt einen QR-Code zum Koppeln.')],
    [T('App am Handy öffnen und scannen'), T('Handy und PC im selben Netz, oder das Handy per USB-Kabel am PC.')],
    [T('Loslegen'), T('Fotos, Codes und das Spiegelbild kommen direkt am PC an.')]
  ];
  var WEG3D = [
    ['messen', T('Scanner'), T('Ein Handscanner mit Infrarot und Blaulicht fährt um den Gegenstand.')],
    ['handy', T('Aufnahme'), T('Die Aufnahme kommt als Datei am PC an – vom Handy oder direkt.')],
    ['fenster', T('Modell'), T('Vision rechnet ein Modell in echten Massen mit Farbe und zeigt es in allen Ansichten.')],
    ['bildschirm', T('Blender'), T('Das Modell lässt sich in Blender öffnen und in die 3D-Welt übernehmen.')]
  ];

  function reihe(liste) {
    var ol = el('ol', 'py-reihe py-lesen');
    liste.forEach(function (s, i) {
      var li = el('li', 'py-schritt'); li.setAttribute('data-n', String(i));
      var ic = pikto(s[0]); if (ic) li.appendChild(ic);
      li.appendChild(el('b', null, s[1])); li.appendChild(el('span', null, s[2]));
      ol.appendChild(li);
    });
    return ol;
  }

  function schaubild() {
    var sec = el('div', 'schaubild-block thema'); sec.id = 'vision-weg';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, 'So arbeiten Handy und PC zusammen'));
    k.appendChild(el('p', 'lead', 'Vom Handy über die Kopplung zum PC – und von dort in die Caelum-Programme.'));
    kopf.appendChild(k); sec.appendChild(kopf);
    var bild = el('figure', 'py-bild'); bild.appendChild(reihe(WEG)); sec.appendChild(bild);
    return sec;
  }

  function anleitung() {
    var sec = el('div', 'schaubild-block thema'); sec.id = 'koppeln';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, 'In 3 Schritten koppeln'));
    k.appendChild(el('p', 'lead', 'Vision und die App sind noch in der Erprobung im Team. Sobald es einen Download gibt, steht er hier und unter Downloads.'));
    kopf.appendChild(k); sec.appendChild(kopf);
    var ol = el('ol', 'vi-schritte');
    SCHRITTE.forEach(function (s) { var li = el('li'); li.appendChild(el('b', null, s[0])); li.appendChild(el('span', null, s[1])); ol.appendChild(li); });
    sec.appendChild(ol);
    var weiter = el('div', 'vi-weiter');
    var a1 = el('a', 'btn', 'Jetzt im Browser: Codes lesen'); a1.href = '/analyse/'; weiter.appendChild(a1);
    var a2 = el('a', 'btn leise', 'Mittesten? Schreiben Sie uns'); a2.href = '/#kontakt'; weiter.appendChild(a2);
    sec.appendChild(weiter);
    return sec;
  }

  function scan3d() {
    var sec = el('div', 'schaubild-block thema'); sec.id = 'vision-3d';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, 'Vom Scanner zum 3D-Modell'));
    k.appendChild(el('p', 'lead', 'Ein Handscanner mit Infrarot und Blaulicht nimmt einen Gegenstand auf – Vision macht am PC ein fertiges Modell daraus.'));
    kopf.appendChild(k); sec.appendChild(kopf);
    var bild = el('figure', 'py-bild'); bild.appendChild(reihe(WEG3D)); sec.appendChild(bild);
    sec.appendChild(el('p', 'lead', 'Vision lernt gerade, mit Infrarot und Blaulicht selbst in die Tiefe zu messen.'));
    return sec;
  }

  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul.vision = function (s) { s.appendChild(schaubild()); s.appendChild(scan3d()); s.appendChild(anleitung()); };
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'vision' }));
})();
