// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 04.12.2026 – Wunsch Kenny: „so wie auf jeder Grafik … diese Möglichkeiten universell … als Standard einbauen,
// damit wir alle lernen“. Freigabe durch Kenny Looser (GB-8).
//
// Standard „Linux-Zugänge“: dieselbe Leiste überall, wo eine Grafik Linux in WSL zeigt (Port-Tafeln auf /labor/linux/, Live-Funktion auf
// /labor/mikrocomputer/, Zentrale von CaelumFlash). Ein Eintrag hier = überall neu. Alles läuft nur auf dem eigenen PC (127.0.0.1).
// Die Links caelum-linux:… öffnet der Caelum-Starter unter Windows (CaelumFlash, windows/caelum-linux-start.ps1); ohne ihn passiert nichts.
// Nutzung in einem Modul: if (window.CaelumZugaenge) ort.appendChild(window.CaelumZugaenge.leiste());
(function () {
  'use strict';
  function T(t) { return t; }   // markiert Texte für die Wörterbuch-Prüfung (fehlend.mjs); übersetzt wird im Browser (sprache.js)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // [Text, Link, Erklärung, Starter nötig?]
  var WEGE = [
    [T('Remotedesktop'), 'caelum-linux:rdp', T('Startet xrdp und öffnet den Remotedesktop von Windows.'), true],
    [T('Remotedesktop + Zentrale'), 'caelum-linux:rdp-zentrale', T('Wie Remotedesktop – danach öffnet sich dort die Zentrale von CaelumFlash.'), true],
    [T('CaelumFlash in WSL'), 'caelum-linux:flash', T('Öffnet das Fenster der laufenden Zentrale direkt aus Linux. Startet sie nie selbst.'), true],
    [T('Desktop im Browser (VNC)'), 'http://localhost:8445/', T('Xfce-Desktop in einem neuen Tab (KasmVNC).'), false],
    [T('Zentrale im Browser'), 'http://127.0.0.1:8735/', T('Live-Zentrale fürs Board in einem neuen Tab.'), false]
  ];

  function leiste() {
    var box = el('div', 'linux-zugaenge');
    box.appendChild(el('h4', null, 'Linux-Zugänge – mit einem Tippen'));
    var reihe = el('div', 'linux-zugaenge-reihe');
    WEGE.forEach(function (w) {
      var a = el('a', 'linux-zugang', w[0]);
      if (w[3]) a.classList.add('starter');
      a.href = w[1]; a.title = w[2];
      if (!w[3]) { a.target = '_blank'; a.rel = 'noopener'; }
      reihe.appendChild(a);
    });
    box.appendChild(reihe);
    var p = el('p', 'linux-zugaenge-hinweis', 'Die ersten drei brauchen unter Windows den Caelum-Starter (einmal einrichten: CaelumFlash › windows › protokoll-eintragen.ps1). Beim ersten Tippen fragt der Browser, ob er PowerShell öffnen darf – „Immer erlauben“. Name und Passwort tippst du selbst. Alles bleibt auf dem eigenen PC.');
    box.appendChild(p);
    var ohne = el('p', 'linux-zugaenge-hinweis'), r = el('a', null, '.rdp-Datei laden');
    r.href = '/assets/caelum-linux.rdp'; r.setAttribute('download', 'caelum-linux.rdp');
    ohne.appendChild(el('span', null, 'Ohne Starter:')); ohne.appendChild(document.createTextNode(' ')); ohne.appendChild(r);
    box.appendChild(ohne);
    return box;
  }

  window.CaelumZugaenge = { leiste: leiste, wege: WEGE };
})();
