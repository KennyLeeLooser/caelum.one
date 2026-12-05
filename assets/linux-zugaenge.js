// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 04.12.2026 – Wunsch Kenny: „so wie auf jeder Grafik … diese Möglichkeiten universell … als Standard einbauen,
// damit wir alle lernen“. Freigabe durch Kenny Looser (GB-8).
//
// Standard „Linux-Zugänge“: dieselbe Leiste überall, wo eine Grafik Linux in WSL zeigt (Port-Tafeln auf /labor/linux/, Live-Funktion auf
// /labor/mikrocomputer/, Zentrale von CaelumFlash). Ein Eintrag hier = überall neu. Alles läuft nur auf dem eigenen PC (127.0.0.1).
// Die Links caelum-linux:… öffnet der Caelum-Starter unter Windows (CaelumFlash, windows/caelum-linux-start.ps1); ohne ihn passiert nichts.
// Nutzung in einem Modul: if (window.CaelumZugaenge) ort.appendChild(window.CaelumZugaenge.leiste());
// 04.12.2026 abends (Freigabe Kenny: „hinweis immer zeigen dezent und schön“): Nach dem Tippen auf einen Starter-Knopf erscheint
// nach 1,5 s leise „Nichts passiert?“ – manche Browser (z. B. eingebaute) öffnen caelum-linux:-Links nicht und melden auch nichts.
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
    // 05.12.2026 (Claude, GB-7): Pandora legt Starter + Startmenü-Einträge „Caelum Linux“ an (Seite Pandora › Linux-Zugänge in Windows)
    var p = el('p', 'linux-zugaenge-hinweis', 'Die ersten drei brauchen unter Windows den Caelum-Starter. Am einfachsten in Pandora einschalten (Seite Pandora › Linux-Zugänge in Windows) – dann stehen sie auch im Startmenü unter „Caelum Linux“. Ohne Pandora: CaelumFlash › windows › protokoll-eintragen.ps1. Beim ersten Tippen fragt der Browser, ob er PowerShell öffnen darf – „Immer erlauben“. Name und Passwort tippst du selbst. Alles bleibt auf dem eigenen PC.');
    box.appendChild(p);
    var ohne = el('p', 'linux-zugaenge-hinweis'), r = el('a', null, '.rdp-Datei laden');
    r.href = '/assets/caelum-linux.rdp'; r.setAttribute('download', 'caelum-linux.rdp');
    ohne.appendChild(el('span', null, 'Ohne Starter:')); ohne.appendChild(document.createTextNode(' ')); ohne.appendChild(r);
    box.appendChild(ohne);
    box.appendChild(nichtsPassiert(p));
    return box;
  }

  // Leiser Hinweis unter den Knöpfen: Adresse für Edge/Chrome kopieren · Starter einrichten · .rdp-Datei
  function nichtsPassiert(anleitung) {
    var h = el('div', 'linux-zugaenge-nichts'), uhr = 0;
    h.hidden = true; h.setAttribute('role', 'status');
    h.appendChild(el('strong', null, 'Nichts passiert?'));
    h.appendChild(document.createTextNode(' '));
    h.appendChild(el('span', null, 'Manche Browser öffnen keine Starter-Links und melden auch nichts.'));
    var wege = el('div', 'linux-zugaenge-nichts-wege');
    var kopie = el('button', null, 'Adresse für Edge/Chrome kopieren'); kopie.type = 'button';
    kopie.addEventListener('click', function () {
      var url = location.href;
      function zeig(ok) {
        kopie.textContent = ok ? 'Kopiert – in Edge oder Chrome einfügen' : 'Kopieren ging nicht – Adresse:';
        if (!ok && !h.querySelector('.linux-zugaenge-url')) { var u = el('code', 'linux-zugaenge-url', url); wege.appendChild(u); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { zeig(true); }, function () { zeig(false); });
      else zeig(false);
    });
    var einr = el('button', null, 'Starter einrichten'); einr.type = 'button';
    einr.addEventListener('click', function () {
      anleitung.scrollIntoView({ behavior: 'smooth', block: 'center' });
      anleitung.classList.remove('leuchtet'); void anleitung.offsetWidth; anleitung.classList.add('leuchtet');
    });
    var rdp = el('a', null, '.rdp-Datei laden'); rdp.href = '/assets/caelum-linux.rdp'; rdp.setAttribute('download', 'caelum-linux.rdp');
    var zu = el('button', 'linux-zugaenge-nichts-zu', '×'); zu.type = 'button';
    zu.setAttribute('aria-label', 'Hinweis schließen'); zu.title = 'Hinweis schließen';
    zu.addEventListener('click', function () { h.classList.remove('da'); h.hidden = true; });
    [kopie, einr, rdp].forEach(function (k, i) { if (i) wege.appendChild(el('span', 'trenner', '·')); wege.appendChild(k); });
    h.appendChild(wege); h.appendChild(zu);
    // Immer zeigen (Wunsch Kenny), aber erst nach 1,5 s – öffnet sich etwas, ist der Hinweis bis dahin kaum zu sehen
    h.zeigen = function () {
      clearTimeout(uhr);
      kopie.textContent = 'Adresse für Edge/Chrome kopieren'; var alt = h.querySelector('.linux-zugaenge-url'); if (alt) alt.remove();
      uhr = setTimeout(function () { h.hidden = false; requestAnimationFrame(function () { h.classList.add('da'); }); }, 1500);
    };
    return h;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.linux-zugang.starter'); if (!a) return;
    var box = a.closest('.linux-zugaenge'), h = box && box.querySelector('.linux-zugaenge-nichts');
    if (h) h.zeigen();
  });

  window.CaelumZugaenge = { leiste: leiste, wege: WEGE };
})();
