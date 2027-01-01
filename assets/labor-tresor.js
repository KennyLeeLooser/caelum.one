// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 07.12.2026 – Labor › Tresor (Kenny 07.12.2026: „auf Labor Wissensblatt anlegen … Thema Vault/Tresor und
// Synchronisation mit der Schlüsselbund-Applikation – Zeit, den Koffer zu visualisieren und nutzbar zu machen für das Web für Erklärungen“).
// Quelle (nur gelesen): CaelumSchluessel (Koffer, Notizen, Notfall-Fach), Pandora Terra (Tresor, Abgleich), STOLPERSTEINE S261/S280.
// Öffentlich: keine Pfade, Gerätenamen, Ports, Codelängen oder Ablageorte von Schlüsseln. Freigegeben durch Kenny Looser (GB-8) am 01.01.2027.
// 26.12.2026 umgeschrieben: per du, ohne Wartungsabschnitt und ohne Angaben, wo Schlüssel liegen.
(function () {
  'use strict';
  function T(t) { return t; }   // markiert sichtbare Texte für die Übersetzungsprüfung (fehlend.mjs)
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function pikto(name) { return window.CaelumPikto ? window.CaelumPikto(name) : null; }
  function kopf(sec, h2, lead) {
    var k = el('div', 'thema-kopf'), d = el('div');
    d.appendChild(el('h2', null, h2)); if (lead) d.appendChild(el('p', 'lead', lead));
    k.appendChild(d); sec.appendChild(k);
  }

  // ---- Erklärungen zum Koffer (Schlösser und Fächer) ----
  var TEIL = {
    zu: [T('Der Koffer ist zu'), T('Klick auf beide Schlösser: Stick einstecken und Code eingeben. Erst beides zusammen öffnet den Koffer – eines allein reicht nie.')],
    stick: [T('Schloss 1: der Stick'), T('Auf dem Stick liegt ein zufälliger 256-Bit-Schlüssel, aber nie der Code. Wer nur den Stick findet, kommt nicht hinein. Ein verlorener Stick lässt sich einzeln sperren.')],
    code: [T('Schloss 2: der Code'), T('Den Code kennt nur der Mensch. Der PC speichert nur einen Prüfwert aus Stick-Schlüssel und Code (PBKDF2-SHA256, 200 000 Runden). Nach mehreren Fehlversuchen wartet der Koffer immer länger, bis zu 15 Minuten.')],
    offen: [T('Der Koffer ist offen'), T('Stick und Code passen zusammen. Jetzt lassen sich die drei Fächer öffnen – klick auf eines.')],
    notizen: [T('Fach: Notizen'), T('Kurze Notizen des Teams, verschlüsselt mit AES-256-GCM. Ihr Schlüssel steckt in einer Hülle je Stick, die nur Stick und Code zusammen öffnen. Die Notizen bleiben auf dem PC.')],
    notfall: [T('Fach: Notfall'), T('Ein eigenes Fach für den Ernstfall, doppelt verschlüsselt. Was darin liegt, bleibt unter uns: Wer Sicherheit erklärt, muss nicht verraten, wo die Schlüssel sind.')],
    tresor: [T('Fach: Tresor-Kopie'), T('Eine verschlüsselte Sicherung mit restic, offline auf dem Stick. Sie hilft, wenn in der Cloud etwas gelöscht wird. Beim Abgleich kommt nur dazu, was neuer ist – nie formatiert, nie zurückgestuft.')]
  };

  function koffer() {
    var sec = el('div', 'schaubild-block thema'); sec.id = 'koffer';
    kopf(sec, T('Der Koffer: zwei Schlösser, drei Fächer'),
      T('Ein Koffer ist bei uns ein USB-Stick plus ein Code, den nur ein Mensch kennt. Probier es aus: Schlösser anklicken, dann die Fächer.'));
    var wrap = el('div', 'tr-koffer'), bild = el('figure', 'tr-bild');
    var svg = sv('svg', { viewBox: '0 -30 480 340', role: 'group', 'aria-label': T('Schaubild: Koffer mit zwei Schlössern und drei Fächern') });
    // Körper mit Fächern
    var koerper = sv('g', { 'class': 'tr-koerper' }, svg);
    sv('rect', { 'class': 'tr-schale', x: 40, y: 130, width: 400, height: 170, rx: 18 }, koerper);
    var faecher = [['notizen', T('Notizen'), 60], ['notfall', T('Notfall'), 190], ['tresor', T('Tresor-Kopie'), 320]];
    var fachEls = {};
    faecher.forEach(function (f) {
      var g = sv('g', { 'class': 'tr-fach', tabindex: '-1', role: 'button', 'data-teil': f[0] }, koerper);
      sv('rect', { x: f[2], y: 150, width: 100, height: 130, rx: 10 }, g);
      var t = sv('text', { x: f[2] + 50, y: 222, 'text-anchor': 'middle' }, g); t.textContent = f[1];
      fachEls[f[0]] = g;
    });
    // Deckel mit zwei Schlössern
    var deckel = sv('g', { 'class': 'tr-deckel' }, svg);
    sv('path', { 'class': 'tr-griff', d: 'M196 78 V58 a14 14 0 0 1 14 -14 h60 a14 14 0 0 1 14 14 V78' }, deckel);
    sv('rect', { 'class': 'tr-deckel-flaeche', x: 40, y: 78, width: 400, height: 60, rx: 18 }, deckel);
    var schloesser = [['stick', T('Stick'), 150], ['code', T('Code'), 330]];
    var schlossEls = {};
    schloesser.forEach(function (s) {
      var g = sv('g', { 'class': 'tr-schloss', tabindex: '0', role: 'button', 'aria-pressed': 'false', 'data-teil': s[0] }, deckel);
      sv('rect', { x: s[2] - 44, y: 92, width: 88, height: 32, rx: 8 }, g);
      sv('circle', { cx: s[2] - 26, cy: 108, r: 6 }, g);
      var t = sv('text', { x: s[2] + 8, y: 113, 'text-anchor': 'middle' }, g); t.textContent = s[1];
      schlossEls[s[0]] = g;
    });
    bild.appendChild(svg);
    var cap = el('figcaption', null, T('Stick und Code öffnen den Koffer nur zusammen.'));
    bild.appendChild(cap);
    wrap.appendChild(bild);

    var erklaer = el('div', 'tr-erklaer'); erklaer.setAttribute('aria-live', 'polite');
    var h3 = el('h3'), p = el('p'); erklaer.appendChild(h3); erklaer.appendChild(p);
    var zurueck = el('button', 'btn leise tr-zu', T('Koffer schliessen')); zurueck.type = 'button';
    erklaer.appendChild(zurueck);
    wrap.appendChild(erklaer);
    sec.appendChild(wrap);

    var an = { stick: false, code: false };
    function zeige(teil) { h3.textContent = TEIL[teil][0]; p.textContent = TEIL[teil][1]; }
    function offen() { return an.stick && an.code; }
    function stand(teil) {
      wrap.classList.toggle('offen', offen());
      Object.keys(schlossEls).forEach(function (k) {
        schlossEls[k].classList.toggle('an', an[k]); schlossEls[k].setAttribute('aria-pressed', an[k] ? 'true' : 'false');
      });
      Object.keys(fachEls).forEach(function (k) { fachEls[k].setAttribute('tabindex', offen() ? '0' : '-1'); fachEls[k].setAttribute('aria-disabled', offen() ? 'false' : 'true'); });
      zurueck.hidden = !offen() && !an.stick && !an.code;
      zeige(teil || (offen() ? 'offen' : 'zu'));
    }
    function waehle(g) {
      var teil = g.getAttribute('data-teil');
      if (teil === 'stick' || teil === 'code') { an[teil] = !an[teil]; stand(an[teil] ? (offen() ? 'offen' : teil) : 'zu'); return; }
      if (!offen()) { zeige('zu'); return; }
      Object.keys(fachEls).forEach(function (k) { fachEls[k].classList.toggle('gewaehlt', k === teil); });
      zeige(teil);
    }
    [schlossEls.stick, schlossEls.code, fachEls.notizen, fachEls.notfall, fachEls.tresor].forEach(function (g) {
      g.addEventListener('click', function () { waehle(g); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); waehle(g); } });
    });
    zurueck.addEventListener('click', function () {
      an.stick = false; an.code = false;
      Object.keys(fachEls).forEach(function (k) { fachEls[k].classList.remove('gewaehlt'); });
      stand('zu');
    });
    stand('zu');
    return sec;
  }

  // ---- Wo die Daten wandern ----
  var WEG = [
    ['fenster', T('Projekt am PC'), T('Ordner, Unity- und Blender-Projekte und das gemeinsame Projektlager im Team.')],
    ['pruefen', T('Verschlüsseln'), T('restic verschlüsselt jedes Projekt, bevor es den PC verlässt – ein Stand je Projekt.')],
    ['netz', T('Zwei Ablagen'), T('Eine Kopie in der Cloud und eine offline im Koffer. Fällt eine aus, bleibt die andere.')],
    ['usb', T('Zurückholen'), T('Fällt ein PC aus, holt ein neuer PC die Projekte aus einer der beiden Ablagen zurück.')]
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
  function weg() {
    var sec = el('div', 'schaubild-block thema'); sec.id = 'tresor-weg';
    kopf(sec, T('Wo die Daten wandern'), T('Vom PC über die Verschlüsselung in zwei getrennte Ablagen – eine im Netz, eine im Koffer.'));
    var bild = el('figure', 'py-bild'); bild.appendChild(reihe(WEG)); sec.appendChild(bild);
    return sec;
  }

  // ---- Schlüsselbund: jeder PC schreibt nur seine Datei ----
  function bund() {
    var sec = el('div', 'schaubild-block thema'); sec.id = 'bund';
    kopf(sec, T('Der Schlüsselbund: jeder PC schreibt nur seine Datei'),
      T('Die Schlüssel-App hält fest, wo jede Arbeit steht. Damit sich die PCs dabei nie in die Quere kommen, gilt eine einfache Regel.'));
    var figur = el('figure', 'tr-bild tr-bund');
    var svg = sv('svg', { viewBox: '0 0 480 220', role: 'img', 'aria-label': T('Schaubild: drei PCs schreiben je eine eigene Datei, daraus entsteht der gemeinsame Bund') });
    var pcs = [[T('PC 1'), 40], [T('PC 2'), 190], [T('PC 3'), 340]];
    pcs.forEach(function (pc, i) {
      var g = sv('g', { 'class': 'tr-pc' }, svg);
      sv('rect', { x: pc[1], y: 20, width: 100, height: 46, rx: 10 }, g);
      var t = sv('text', { x: pc[1] + 50, y: 49, 'text-anchor': 'middle' }, g); t.textContent = pc[0];
      sv('path', { 'class': 'tr-fluss', d: 'M' + (pc[1] + 50) + ' 68 C ' + (pc[1] + 50) + ' 120, 240 110, 240 150' }, svg)
        .setAttribute('data-n', String(i));
    });
    var bundG = sv('g', { 'class': 'tr-pc tr-gemeinsam' }, svg);
    sv('rect', { x: 150, y: 152, width: 180, height: 50, rx: 12 }, bundG);
    var bt = sv('text', { x: 240, y: 183, 'text-anchor': 'middle' }, bundG); bt.textContent = T('Gemeinsamer Bund');
    figur.appendChild(svg);
    sec.appendChild(figur);
    var ol = el('ol', 'vi-schritte');
    [
      [T('Eigene Datei je PC'), T('Jeder PC schreibt seine Einträge nur in seine eigene Datei. Zwei PCs schreiben nie in dieselbe Datei.')],
      [T('Abgleich im eigenen Netz'), T('Die Dateien wandern verschlüsselt zwischen den PCs des Teams, ohne fremden Server.')],
      [T('Gemeinsamer Bund'), T('Jeder PC baut daraus denselben Bund. Erledigtes wird durchgestrichen, nie gelöscht – so geht nichts verloren und es entstehen keine Konfliktkopien.')]
    ].forEach(function (s) { var li = el('li'); li.appendChild(el('b', null, s[0])); li.appendChild(el('span', null, s[1])); ol.appendChild(li); });
    sec.appendChild(ol);
    return sec;
  }

  // ---- Verschlüsselung im Überblick ----
  function technik() {
    var sec = el('div', 'schaubild-block thema'); sec.id = 'technik';
    kopf(sec, T('Verschlüsselung im Überblick'), T('Welches Verfahren schützt was. Alles bekannte, offene Standards – die Sicherheit liegt im Schlüssel, nicht im Geheimhalten des Verfahrens.'));
    var tab = el('table', 'tr-tabelle'), kopfz = el('tr');
    [T('Was'), T('Verfahren')].forEach(function (h) { var th = el('th', null, h); th.setAttribute('scope', 'col'); kopfz.appendChild(th); });
    var thead = el('thead'); thead.appendChild(kopfz); tab.appendChild(thead);
    var tbody = el('tbody');
    [
      [T('Koffer öffnen'), T('Prüfwert mit PBKDF2-SHA256, 200 000 Runden, Vergleich in konstanter Zeit')],
      [T('Notizen'), T('AES-256-GCM, Schlüssel je Stick verpackt')],
      [T('Verschlossene Dateien'), T('AES-256-GCM in Blöcken, nach dem Schreiben probeweise entschlüsselt')],
      [T('Sicherung'), T('restic (AES-256 laut restic-Dokumentation)')]
    ].forEach(function (z) {
      var tr = el('tr'); tr.appendChild(el('td', null, z[0])); tr.appendChild(el('td', null, z[1])); tbody.appendChild(tr);
    });
    tab.appendChild(tbody); sec.appendChild(tab);
    return sec;
  }

  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul.tresor = function (s) {
    s.appendChild(koffer()); s.appendChild(weg()); s.appendChild(bund()); s.appendChild(technik());
  };
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'tresor' }));
})();
