// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/dateien/ – Datei-Analyse mit dem Platz-Wächter: ab 10 % frei greift er ein, kein ganzer Vault wird kopiert,
// alte Versionen werden nicht gestapelt. Dazu eine Ordner-Prüfung, die ganz im Browser läuft (nichts wird hochgeladen).
// Regeln wie im Werkzeug der Firma (caelum_platzwaechter.mjs). Nur allgemeine Begriffe, keine Gerätenamen, Adressen, Ports oder Pfade (AGENTS.md).
// KI-Beitrag (Claude, GB-7), 18.12.2026 – Auftrag Kenny 18.12.2026 „zeige ihn in caelum.one unter Labor und Datei-Analyse“; Freigabe Kenny (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var WARN = 10, ERNST = 3, ERHOLT = 12, PLATTE = 1000;   // GB, Beispielplatte
  var STUFEN = ['gut', 'warn', 'ernst'], JA_NEIN = ['nein', 'ja'], ELLIPSE = '\u2026';   // CSS-Klassen, keine Texte
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function S(de, w) {
    if (window.CaelumSprache && window.CaelumSprache.t) return window.CaelumSprache.t(de, w);
    return de.replace(/\{(\w+)\}/g, function (m, k) { return w && k in w ? w[k] : m; });
  }
  function zahl(x, st) {
    var l = document.documentElement.lang || 'de';
    try { return x.toLocaleString(l, { minimumFractionDigits: st, maximumFractionDigits: st }); } catch (e) { return x.toFixed(st); }
  }
  function groesse(b) {
    var e = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0, x = b;
    while (x >= 1024 && i < e.length - 1) { x /= 1024; i++; }
    return (i === 0 ? String(x) : zahl(x, x >= 100 ? 0 : 1)) + ' ' + e[i];
  }

  // ---------------------------------------------------------------- Regeln (wie caelum_platzwaechter.mjs)
  var VERSIONIERT = [
    /^([A-Za-z][A-Za-z0-9_.]*?)[-_ ](\d+\.\d+\.\d+(?:\.\d+)*)(?:[-_.].*)?$/,
    /^(.+?)[-_ ]v(\d{2,4})(?:\.[^.]+)?$/i,
    /^(.+?)[-_ ](20\d{6}(?:[-_]?\d{4,6})?)(?:\.[^.]+)?$/
  ];
  var ALT_ENDUNG = /\.(old(-[\w.]+)?|bak|blend\d+|orig|alt)$/i;
  function versioniert(name) {
    if (ALT_ENDUNG.test(name)) return { p: /\.blend\d+$/i.test(name) ? name.replace(/(\.blend)\d+$/i, '$1') : name.replace(ALT_ENDUNG, ''), alt: true };
    for (var i = 0; i < VERSIONIERT.length; i++) {
      var m = name.match(VERSIONIERT[i]);
      if (m) return { p: m[1].toLowerCase(), v: m[2].split(/[._-]/).map(Number), alt: false };
    }
    return null;
  }
  function vergleiche(a, b) { for (var i = 0; i < Math.max(a.length, b.length); i++) { var d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; }
  function alteVersionen(eintraege) {
    var raus = [], gruppen = {}, namen = {};
    eintraege.forEach(function (e) { namen[e.name.toLowerCase()] = 1; });
    eintraege.forEach(function (e) {
      var v = versioniert(e.name); if (!v) return;
      if (v.alt) { if (namen[v.p.toLowerCase()]) raus.push({ e: e, grund: T('Sicherungskopie neben dem Original') }); return; }
      (gruppen[v.p] = gruppen[v.p] || []).push({ e: e, v: v.v });
    });
    Object.keys(gruppen).forEach(function (p) {
      var g = gruppen[p]; if (g.length <= 2) return;
      g.sort(function (a, b) { return vergleiche(b.v, a.v) || b.e.zeit - a.e.zeit; });
      g.slice(2).forEach(function (x) { raus.push({ e: x.e, grund: S(T('ältere Version, {n} gestapelt, die 2 neuesten bleiben'), { n: g.length }) }); });
    });
    return raus;
  }
  function kernName(n) {
    return n.toLowerCase().replace(/\s*-\s*(kopie|copy)(\s*\(\d+\))?$/, '').replace(/\s*\(\d+\)$/, '')
      .replace(/[-_ ](kopie|copy|sicherung|backup|alt|old)(\d+)?$/, '').replace(/[-_ ]20\d{6}([-_]?\d{4,6})?$/, '').trim();
  }
  var GEWOEHNLICH = { node_modules: 1, '.git': 1, library: 1, obj: 1, bin: 1, temp: 1, tmp: 1, cache: 1, packages: 1, assets: 1, logs: 1, build: 1, dist: 1, src: 1, lib: 1 };
  function unter(a, b) { return a === b || a.indexOf(b + '/') === 0; }
  function vollkopien(ordner, min) {
    var gross = ordner.filter(function (o) { return o.bytes >= min; }), paare = [], gesehen = {};
    function gruppe(liste, art) {
      var aussen = liste.filter(function (o) { return !liste.some(function (p) { return p !== o && unter(o.pfad, p.pfad); }); });
      aussen = aussen.filter(function (o) { return aussen.some(function (p) { return p !== o && !unter(p.pfad, o.pfad); }); });
      if (aussen.length < 2) return;
      var key = aussen.map(function (o) { return o.pfad; }).sort().join('|'); if (gesehen[key]) return; gesehen[key] = 1;
      var max = Math.max.apply(null, aussen.map(function (o) { return o.bytes; }));
      paare.push({ art: art, vault: art === 'vault' || aussen.some(function (o) { return o.vault || /vault/i.test(o.name); }),
        mitglieder: aussen.sort(function (a, b) { return b.bytes - a.bytes; }).map(function (o) { return { pfad: o.pfad, bytes: o.bytes, halb: o.bytes < max * 0.98 }; }),
        zuviel: aussen.reduce(function (s, o) { return s + o.bytes; }, 0) - max });
    }
    var f = {}, n = {};
    gross.forEach(function (o) { (f[o.dateien + ':' + o.bytes] = f[o.dateien + ':' + o.bytes] || []).push(o); });
    Object.keys(f).forEach(function (k) { if (f[k].length > 1) gruppe(f[k], 'gleich'); });
    gross.forEach(function (o) { var k = kernName(o.name); if (k.length >= 3 && !GEWOEHNLICH[k]) (n[k] = n[k] || []).push(o); });
    Object.keys(n).forEach(function (k) {
      var g = n[k]; if (g.length < 2) return;
      var zusatz = g.some(function (o) { return o.name.toLowerCase() !== kernName(o.name); });
      var max = Math.max.apply(null, g.map(function (o) { return o.bytes; }));
      var l = zusatz ? g : g.filter(function (o) { return o.bytes >= max / 2; });
      if (l.length > 1) gruppe(l, 'ähnlich');
    });
    var v = gross.filter(function (o) { return o.vault; });
    if (v.length > 1) gruppe(v, 'vault');
    return paare.filter(function (p) {
      return !paare.some(function (q) { return q !== p && p.mitglieder.every(function (m) { return q.mitglieder.some(function (x) { return x.pfad !== m.pfad && unter(m.pfad, x.pfad); }); }); });
    }).sort(function (a, b) { return b.zuviel - a.zuviel; });
  }

  /** Dateiliste [{ pfad: 'a/b/c.txt', bytes, zeit }] → Bericht. */
  function analysiere(dateien) {
    var ordner = {}, kinder = {}, summe = 0;
    function od(p) { return ordner[p] || (ordner[p] = { pfad: p, name: p.split('/').pop(), bytes: 0, dateien: 0, zeit: 0, vault: false, tiefe: p.split('/').length - 1 }); }
    function kind(eltern, e) { (kinder[eltern] = kinder[eltern] || {})[e.name] = e; }
    dateien.forEach(function (d) {
      var teile = d.pfad.split('/'); summe += d.bytes;
      for (var i = 1; i < teile.length; i++) {
        var p = teile.slice(0, i).join('/'), o = od(p);
        o.bytes += d.bytes; o.dateien++; o.zeit = Math.max(o.zeit, d.zeit);
        if (i < teile.length - 1) kind(p, od(teile.slice(0, i + 1).join('/')));   // Unterordner als Eintrag (Versionen können Ordner sein)
      }
      var eltern = teile.slice(0, -1).join('/');
      kind(eltern, { name: teile[teile.length - 1], pfad: d.pfad, bytes: d.bytes, zeit: d.zeit });
      if (teile[teile.length - 1] === 'caelum.vault.json') od(eltern).vault = true;
    });
    var alte = [];
    Object.keys(kinder).forEach(function (p) {
      var liste = Object.keys(kinder[p]).map(function (k) { var e = kinder[p][k]; return { name: e.name, pfad: e.pfad, bytes: e.bytes, zeit: e.zeit || 0 }; });
      alteVersionen(liste).forEach(function (a) { alte.push(a); });
    });
    alte.sort(function (a, b) { return b.e.bytes - a.e.bytes; });
    var liste = Object.keys(ordner).map(function (k) { return ordner[k]; });
    var min = Math.max(20 << 20, summe * 0.02);
    var kopien = vollkopien(liste, min);
    var wurzel = liste.filter(function (o) { return o.tiefe === 0; })[0];
    var groesste = liste.filter(function (o) { return o.tiefe === 1; }).sort(function (a, b) { return b.bytes - a.bytes; }).slice(0, 8);
    return {
      summe: summe, dateien: dateien.length, wurzel: wurzel ? wurzel.name : '', groesste: groesste, kopien: kopien, alte: alte,
      alteSumme: alte.reduce(function (s, a) { return s + a.e.bytes; }, 0), kopienSumme: kopien.reduce(function (s, k) { return s + k.zuviel; }, 0)
    };
  }

  // Beispiel für alle ohne eigenen Ordner (und fürs Handy): ein Arbeitsordner mit typischen Platzfressern
  function beispiel() {
    var M = 1 << 20, l = [], t = 1797600000000;
    function f(p, mb, z) { l.push({ pfad: 'Arbeit/' + p, bytes: Math.round(mb * M), zeit: z || t }); }
    ['1.0.0.78', '1.0.0.79', '1.0.0.80', '1.0.0.81', '1.0.0.82'].forEach(function (v, i) { f('Austausch/Pandora-' + v + '-Setup.exe', 160, t + i); });
    ['0.2.13', '0.2.14', '0.2.15'].forEach(function (v, i) { f('Austausch/Vision-' + v + '.apk', 95, t + i); });
    for (var i = 1; i <= 6; i++) f('Blender/Auto/Cabrio_v00' + i + '.blend', 480, t + i);
    f('Blender/Auto/Cabrio_v006.blend1', 480);
    for (i = 0; i < 40; i++) { f('Vault/master/teil_' + i + '.usd', 60); f('Vault - Kopie/master/teil_' + i + '.usd', 60); }
    f('Vault/caelum.vault.json', 0.01); f('Vault - Kopie/caelum.vault.json', 0.01);
    for (i = 0; i < 25; i++) f('Linux/Server-20261129/teil_' + i + '.tar', 80);
    for (i = 0; i < 12; i++) f('Linux/Server/teil_' + i + '.tar', 80);
    f('Projekte/Spiel/Assets/welt.unity', 900); f('Projekte/Spiel/Library/cache.bin', 2400);
    return l;
  }

  function mount(sektion) {
    var box = el('div', 'da');

    // ---- 1 · Wächter zum Ausprobieren ----
    box.appendChild(el('h2', null, T('So greift der Platz-Wächter ein')));
    box.appendChild(el('p', 'da-hinweis', T('Eine volle Platte legt alles lahm: Versionsverwaltung, Synchronisation, sogar die KI, die gerade arbeitet. Der Wächter schaut alle fünf Minuten nach und greift ein, bevor es so weit ist.')));
    var karte = el('div', 'da-karte');
    var platte = el('div', 'da-platte');
    platte.setAttribute('role', 'img');
    var fuell = el('i', 'da-fuell'); platte.appendChild(fuell);
    // Der Balken zeigt nur den Teil, auf den es ankommt: von halb voll bis voll
    function lage(belegtProzent) { return Math.max(0, Math.min(100, (belegtProzent - 50) * 2)); }
    [[ERHOLT, '12 %'], [WARN, '10 %'], [ERNST, '3 %']].forEach(function (m) {
      var s = el('span', 'da-marke'); s.style.left = lage(100 - m[0]) + '%'; s.appendChild(el('b', null, m[1])); platte.appendChild(s);
    });
    karte.appendChild(platte);
    var enden = el('div', 'da-enden');
    enden.appendChild(el('span', null, T('halb voll')));
    enden.appendChild(el('span', 'da-mitte', T('Striche: so viel bleibt frei')));
    enden.appendChild(el('span', null, T('voll')));
    karte.appendChild(enden);
    var regler = el('div', 'da-regler');
    var r1 = el('label', null); r1.appendChild(el('span', null, T('Belegung der Platte')));
    var belegt = el('input'); belegt.type = 'range'; belegt.min = '60'; belegt.max = '100'; belegt.step = '0.5'; belegt.value = '86';
    r1.appendChild(belegt); var w1 = el('output'); r1.appendChild(w1); regler.appendChild(r1);
    var r2 = el('label', null); r2.appendChild(el('span', null, T('Neue Kopie')));
    var kopie = el('input'); kopie.type = 'range'; kopie.min = '0'; kopie.max = '200'; kopie.step = '5'; kopie.value = '30';
    r2.appendChild(kopie); var w2 = el('output'); r2.appendChild(w2); regler.appendChild(r2);
    var r3 = el('label', 'da-haken'); var vault = el('input'); vault.type = 'checkbox'; r3.appendChild(vault); r3.appendChild(el('span', null, T('Quelle ist ein ganzer Vault')));
    regler.appendChild(r3);
    karte.appendChild(regler);
    var stufe = el('div', 'da-stufe'); karte.appendChild(stufe);
    var urteil = el('p', 'da-urteil'); karte.appendChild(urteil);
    box.appendChild(karte);

    var regeln = el('ul', 'da-regeln');
    [T('Unter 10 % frei: Neue grosse Kopien und Exporte starten nicht mehr, der Wächter meldet sich.'),
     T('Erst ab 12 % frei läuft wieder alles – so springt er nicht hin und her.'),
     T('Ein ganzer Vault wird nie kopiert. Für Sicherungen gibt es die verschlüsselte Vault-Sicherung.'),
     T('Alte Versionen werden nicht gestapelt: Er schlägt vor, sie auf eine zweite Platte, einen USB-Stick oder ins Cloud-Archiv auszulagern.'),
     T('Der Wächter löscht und verschiebt nie selbst. Das entscheidet ein Mensch.')].forEach(function (t) { regeln.appendChild(el('li', null, t)); });
    box.appendChild(regeln);

    // ---- 2 · Ordner prüfen ----
    box.appendChild(el('h2', null, T('Einen Ordner prüfen')));
    box.appendChild(el('p', 'da-hinweis', T('Wähle einen Ordner. Der Browser liest nur Namen, Grössen und Datum – nichts wird hochgeladen, nichts verändert.')));
    var leiste = el('div', 'da-leiste');
    var wahl = el('label', 'da-knopf'); wahl.appendChild(document.createTextNode(T('Ordner wählen')));
    var eingabe = el('input'); eingabe.type = 'file'; eingabe.multiple = true; eingabe.setAttribute('webkitdirectory', ''); eingabe.className = 'da-datei';
    wahl.appendChild(eingabe); leiste.appendChild(wahl);
    var bsp = el('button', 'da-knopf', T('Beispiel ansehen')); bsp.type = 'button'; leiste.appendChild(bsp);
    box.appendChild(leiste);
    var ergebnis = el('div', 'da-ergebnis'); ergebnis.setAttribute('aria-live', 'polite');
    box.appendChild(ergebnis);

    // ---- 3 · Was heisst das? (einfach erklärt, wie die Pandora-Karte „Platz-Wächter“) ----
    box.appendChild(el('h2', null, T('Was heisst das?')));
    box.appendChild(el('p', 'da-hinweis', T('Einfach erklärt, ohne Fachwörter. Tippe auf eine Frage.')));
    var fragen = el('div', 'da-fragen');
    [[T('Was zeigt diese Seite?'),
      T('Zwei Dinge. Oben kannst du ausprobieren, wann unser Platz-Wächter eingreift. Unten kannst du einen eigenen Ordner prüfen: Die Seite zeigt, welche Ordner am meisten Platz brauchen, was doppelt daliegt und welche alten Versionen sich stapeln.')],
     [T('Was heisst „alte Versionen“?'),
      T('Viele Programme legen bei jeder neuen Fassung eine neue Datei an, etwa ein neues Setup mit einer Nummer oder einem Datum im Namen. Die alten bleiben liegen und stapeln sich, obwohl man meist nur die neueste braucht. Hier bleiben je Programm die zwei neuesten. Auch Sicherungskopien gleich neben dem Original zählen als alte Version.')],
     [T('Warum wird die Platte voll?'),
      T('Selten wegen einer einzelnen grossen Datei. Meist sind es Kopien: ein Ordner, der zweimal daliegt, eine Kopie, die mittendrin abgebrochen ist, oder viele alte Versionen. Einzeln fällt das kaum auf, zusammen sind es schnell Hunderte Gigabyte. Ist die Platte voll, kann der PC nichts mehr speichern: Programme stürzen ab, Sicherungen brechen ab.')],
     [T('Was darf weg, was nie?'),
      T('Weg dürfen alte Versionen, wenn die neueste noch da ist, und doppelte Kopien, wenn das Original vollständig ist. Am besten nicht gleich löschen, sondern auslagern: auf eine zweite Platte, einen USB-Stick oder ins Cloud-Archiv. Nie weg darf, was es nur einmal gibt – eigene Projekte, Fotos und Dokumente – und alles, bei dem du nicht sicher weisst, was es ist.')],
     [T('Löscht die Seite etwas?'),
      T('Nein. Die Seite liest im Browser nur Namen, Grössen und Datum der Dateien, nie ihren Inhalt. Nichts wird hochgeladen, nichts verlässt deinen PC, nichts wird verändert oder gelöscht. Fragt der Browser beim Wählen nach „Hochladen“, ist das nur sein üblicher Text. Schliesst du die Seite, ist alles wieder vergessen.')],
     [T('Was macht der Platz-Wächter bei 10 % frei?'),
      T('Er hält an: Neue grosse Kopien und Exporte starten nicht mehr, und er meldet sich mit einem Vorschlag, was sich auslagern lässt. Alles andere läuft weiter, gelöscht wird nichts. Unter 3 % frei wird es ernst. Erst ab 12 % frei läuft wieder alles – so springt er nicht hin und her.')]
    ].forEach(function (f) {
      var d = el('details', 'da-frage');
      d.appendChild(el('summary', null, f[0]));
      d.appendChild(el('p', null, f[1]));
      fragen.appendChild(d);
    });
    box.appendChild(fragen);
    sektion.appendChild(box);

    function zeichneWaechter() {
      var b = Number(belegt.value), frei = 100 - b, k = Number(kopie.value);
      var nachher = frei - k / PLATTE * 100;
      fuell.style.width = lage(b) + '%';
      var st = STUFEN[frei < ERNST ? 2 : frei < WARN ? 1 : 0];
      platte.className = 'da-platte ' + st;
      platte.setAttribute('aria-label', S(T('Platte {b} % belegt, {f} % frei'), { b: zahl(b, 1), f: zahl(frei, 1) }));
      w1.textContent = S(T('{f} % frei'), { f: zahl(frei, 1) });
      w2.textContent = S(T('{g} GB'), { g: k });
      stufe.className = 'da-stufe ' + st;
      stufe.textContent = st === STUFEN[0] ? T('Gut – Kopien und Exporte laufen.')
        : st === STUFEN[1] ? T('Angehalten – neue grosse Kopien warten, der Wächter meldet sich und zeigt, was ausgelagert werden kann.')
        : T('Ernst – dringend auslagern, sonst stehen bald Synchronisation und Programme still.');
      var ja = !vault.checked && frei >= WARN && nachher >= WARN;
      urteil.className = 'da-urteil ' + JA_NEIN[ja ? 1 : 0];
      urteil.textContent = vault.checked ? T('Nein – ein ganzer Vault wird nie kopiert. Nur einzelne Ordner daraus.')
        : frei < WARN ? T('Nein – die Platte ist schon angehalten. Erst Platz schaffen.')
        : nachher < WARN ? S(T('Nein – danach wären nur noch {p} % frei. Grenze 10 %.'), { p: zahl(Math.max(nachher, 0), 1) })
        : S(T('Ja – danach {p} % frei.'), { p: zahl(nachher, 1) });
    }

    function zeichneErgebnis(r, titel) {
      ergebnis.textContent = '';
      var kopf = el('div', 'da-karte da-summe');
      kopf.appendChild(el('h3', null, titel));
      kopf.appendChild(el('p', null, S(T('{n} Dateien, zusammen {g}. Alte Versionen {a}, doppelte Ordner {k} zu viel.'),
        { n: zahl(r.dateien, 0), g: groesse(r.summe), a: groesse(r.alteSumme), k: groesse(r.kopienSumme) })));
      var zuruck = r.alteSumme + r.kopienSumme;
      if (r.summe > 0) {
        var leiste = el('div', 'da-anteil'); var a = el('i'); a.style.width = Math.min(100, zuruck / r.summe * 100).toFixed(1) + '%'; leiste.appendChild(a); kopf.appendChild(leiste);
        kopf.appendChild(el('p', 'da-klein', S(T('{p} % liessen sich auslagern, ohne dass etwas fehlt.'), { p: zahl(zuruck / r.summe * 100, 0) })));
      }
      ergebnis.appendChild(kopf);

      var g = el('div', 'da-karte'); g.appendChild(el('h3', null, T('Grösste Ordner')));
      var max = r.groesste.length ? r.groesste[0].bytes : 1;
      r.groesste.forEach(function (o) {
        var z = el('div', 'da-zeile'); z.appendChild(el('span', 'da-name', o.name));
        var s = el('span', 'da-spur'); var i = el('i'); i.style.width = (o.bytes / max * 100).toFixed(1) + '%'; s.appendChild(i); z.appendChild(s);
        z.appendChild(el('span', 'da-wert', groesse(o.bytes))); g.appendChild(z);
      });
      ergebnis.appendChild(g);

      var k = el('div', 'da-karte'); k.appendChild(el('h3', null, T('Doppelte Ordner')));
      if (!r.kopien.length) k.appendChild(el('p', 'da-klein', T('Keine gefunden.')));
      r.kopien.slice(0, 6).forEach(function (x) {
        var b = el('div', 'da-fund'); if (x.vault) b.classList.add('vault');
        b.appendChild(el('b', null, x.art === 'vault' ? T('Vault liegt mehrfach vor') : x.art === 'gleich' ? T('Gleiche Kopie') : T('Kopie oder abgebrochene Kopie')));
        b.appendChild(el('span', 'da-klein', S(T('{g} zu viel'), { g: groesse(x.zuviel) })));
        var ul = el('ul');
        x.mitglieder.forEach(function (m) { ul.appendChild(el('li', null, m.pfad + ' · ' + groesse(m.bytes) + (m.halb ? ' · ' + T('unvollständig') : ''))); });
        b.appendChild(ul); k.appendChild(b);
      });
      ergebnis.appendChild(k);

      var v = el('div', 'da-karte'); v.appendChild(el('h3', null, T('Alte Versionen')));
      if (!r.alte.length) v.appendChild(el('p', 'da-klein', T('Keine gestapelt.')));
      var ul2 = el('ul', 'da-alt');
      r.alte.slice(0, 12).forEach(function (a) { var li = el('li'); li.appendChild(el('span', null, a.e.pfad)); li.appendChild(el('span', 'da-klein', groesse(a.e.bytes) + ' · ' + a.grund)); ul2.appendChild(li); });
      v.appendChild(ul2);
      if (r.alte.length > 12) v.appendChild(el('p', 'da-klein', S(T('… und {n} weitere'), { n: r.alte.length - 12 })));
      ergebnis.appendChild(v);
      ergebnis.appendChild(el('p', 'da-klein', T('Vorschlag: auslagern auf eine zweite Platte, einen USB-Stick oder ins Cloud-Archiv. Gelöscht wird nichts.')));
    }

    belegt.addEventListener('input', zeichneWaechter);
    kopie.addEventListener('input', zeichneWaechter);
    vault.addEventListener('change', zeichneWaechter);
    bsp.addEventListener('click', function () { zeichneErgebnis(analysiere(beispiel()), T('Beispiel: ein Arbeitsordner')); });
    eingabe.addEventListener('change', function () {
      var l = [], fs = eingabe.files || [];
      for (var i = 0; i < fs.length; i++) { var f = fs[i]; l.push({ pfad: f.webkitRelativePath || f.name, bytes: f.size, zeit: f.lastModified || 0 }); }
      if (!l.length) return;
      var r = analysiere(l);
      zeichneErgebnis(r, S(T('Ordner „{n}“'), { n: r.wurzel || ELLIPSE }));
    });
    document.addEventListener('caelum-sprache', zeichneWaechter);
    zeichneWaechter();
  }

  // Modul gleich unter den Kopf (wie KI-Vergleich)
  function nachOben() {
    var s = document.querySelector('section[data-modul="dateien"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).dateien = mount;
  window.CaelumDateiAnalyse = { analysiere: analysiere, beispiel: beispiel, versioniert: versioniert };   // für Prüfungen im Browser
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'dateien' }));
})();
