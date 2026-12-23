// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// „Code einfügen“ auf /vision/ (Stufe K-N). KI-Beitrag (Claude, GB-7), 20.12.2026 – Freigabe durch Kenny Looser offen (GB-8).
// 23.12.2026 (Claude, GB-7, Freigabe offen): Arten geo und spiel; ein Spielfeld spielt assets/vision-spiel.js (Stufe K-R).
// Nach der Codex-Gegenprüfung vom 23.12.2026 (P9): unbekannte Fassung, Art und Ziel werden nicht mehr angezeigt, Feldnamen
// nur noch, wenn sie wie ein Name aussehen (Buchstabe, dann Buchstaben, Ziffern, Unterstrich).
// Erklärt den Text eines Caelum-Codes {caelum:"code/1", art, nutz, sig} in Worten: Art, Ziel, signiert oder nicht.
// Die Seite führt nichts aus, stellt keine Netzanfrage und speichert nichts (kein fetch, kein localStorage, kein Verweis
// aus dem Code). Ob eine Signatur stimmt, kann sie nicht wissen – das prüft nur der PC mit seinen vertrauten Schlüsseln.
// Alles aus dem Feld ist fremder Text: Werte kommen nur als Text (textContent) auf die Seite, nie als HTML, und nur
// bekannte Art, bekanntes Ziel, Feldnamen in Namensform und die Kennung des Schlüssels – keine Inhalte (Kopplungscode,
// Passwort, Adresse). Ausnahme: ein geprüftes Spielfeld wird gezeichnet, denn das Feld ist das Spiel.
// Die Sätze sind feste deutsche Texte; assets/sprache.js übersetzt sie über die Wörterbücher (Elemente mit .code-fassung nicht).
(function () {
  'use strict';
  var MAX_TEXT = 100000, MAX_FELDER = 12;
  var BEISPIEL = '{"caelum":"code/1","art":"aktion","nutz":{"tu":"viewer.zeige","mit":{"url":"https://www.caelum.one/modelle/beispiel.glb","ansicht":"Iso"}},"sig":null}';
  var SPIEL_BEISPIEL = '{"caelum":"code/1","art":"spiel","nutz":{"regel":"raster/1","titel":"Probe","zeilen":["###############","#S#...#o......#","#.#.#.###.###.#","#...#.....#...#","###########.###","#...........#Z#","#.###########.#","#...#...#...#.#","###.#.#.#.#.#.#","#o....#...#...#","###############"]},"sig":null}';
  var NAME_FORM = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;
  var SPIEL_FEHLER = {
    regel: 'Das Spielfeld hat eine Regel, die die Seite nicht kennt.',
    form: 'Das Spielfeld hat nicht die feste Form. Der PC lehnt einen solchen Code ab.',
    ziel: 'Das Ziel ist vom Start aus nicht erreichbar. Das ist kein Spiel.'
  };
  var ARTEN = {
    kopplung: 'Art: Kopplung. Der Code verbindet ein Handy mit einem PC.',
    login: 'Art: Anmeldung. Der Code dient einer Anmeldung.',
    link: 'Art: Verweis. Der Code enthält eine Adresse.',
    wlan: 'Art: WLAN. Der Code enthält die Angaben zu einem Funknetz.',
    text: 'Art: Text. Der Code enthält nur Text.',
    datensatz: 'Art: Datensatz. Der Code enthält Daten, keine Anweisung.',
    aktion: 'Art: Aktion. Der Code bittet den PC, etwas zu tun.',
    geo: 'Art: Geo-Aufnahme. Der Code enthält Zeit, Ort und Blickrichtung einer Aufnahme.',
    spiel: 'Art: Spiel. Der Code enthält ein Spielfeld, kein Programm.'
  };
  var ZIELE = {
    'vision.koppeln': 'Ziel: mit Caelum Vision koppeln.',
    'viewer.zeige': 'Ziel: ein 3D-Modell im Viewer zeigen.',
    'daw.spur': 'Ziel: eine Spur im Musikprogramm wählen.'
  };
  var SIG_FORM = /^es256\.([0-9a-f]{16})\.[A-Za-z0-9_-]{86}$/;

  function el(id) { return document.getElementById(id); }
  var feld = el('codeEin'), aus = el('codeAus');
  if (!feld || !aus) return;

  function istObjekt(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

  // Eine Zeile: fester Satz, wahlweise dahinter ein fremder Wert (wird nie übersetzt und nie als HTML gelesen)
  function zeile(satz, wert, klasse) {
    var p = document.createElement('p');
    if (klasse) p.className = klasse;
    p.appendChild(document.createTextNode(satz));
    if (wert !== undefined) {
      p.appendChild(document.createTextNode(' '));
      var c = document.createElement('code'); c.className = 'wert code-fassung'; c.textContent = wert;
      p.appendChild(c);
    }
    aus.appendChild(p);
  }
  function leeren() { while (aus.firstChild) aus.removeChild(aus.firstChild); }

  function erklaeren() {
    leeren(); aus.hidden = false;
    var t = feld.value.trim();
    if (!t) { zeile('Das Feld ist leer.', undefined, 'warn'); return; }
    if (t.length > MAX_TEXT) { zeile('Der Text ist zu lang für einen Caelum-Code.', undefined, 'warn'); return; }
    var c = null;
    try { c = JSON.parse(t); } catch (e) { c = null; }
    if (!istObjekt(c) || typeof c.caelum !== 'string' || c.caelum.indexOf('code/') !== 0) {
      zeile('Das ist kein Caelum-Code. Ein Caelum-Code beginnt mit einer geschweiften Klammer und trägt die Kennung „code/1“.', undefined, 'warn');
      return;
    }
    if (c.caelum !== 'code/1') { zeile('Diese Fassung des Caelum-Codes kennt die Seite noch nicht.', undefined, 'warn'); return; }

    zeile('Das ist ein Caelum-Code.', undefined, 'titel');

    // Art
    var art = typeof c.art === 'string' ? c.art : null;
    if (art === null) zeile('Die Art fehlt.', undefined, 'warn');
    else if (Object.prototype.hasOwnProperty.call(ARTEN, art)) zeile(ARTEN[art]);
    else zeile('Art: unbekannt. Diese Art kennt die Seite nicht.', undefined, 'warn');

    // Ziel (nur bei einer Aktion) und Feldnamen des Inhalts – nie die Werte
    var nutz = istObjekt(c.nutz) ? c.nutz : null, inhalt = nutz;
    if (art === 'aktion') {
      var tu = nutz && typeof nutz.tu === 'string' ? nutz.tu : null;
      if (tu === null) zeile('Das Ziel fehlt. Der PC lehnt einen solchen Code ab.', undefined, 'warn');
      else if (Object.prototype.hasOwnProperty.call(ZIELE, tu)) zeile(ZIELE[tu]);
      else zeile('Ziel: unbekannt. Der PC lehnt Ziele ab, die er nicht kennt.', undefined, 'warn');
      inhalt = nutz && istObjekt(nutz.mit) ? nutz.mit : null;
    } else if (art !== null) {
      zeile('Ein Ziel hat nur ein Code der Art Aktion.');
    }
    var namen = inhalt ? Object.keys(inhalt) : [];
    if (namen.length) {
      var liste = namen.slice(0, MAX_FELDER).map(function (n) { return NAME_FORM.test(n) ? n : '…'; }).join(', ') + (namen.length > MAX_FELDER ? ', …' : '');
      zeile('Felder im Inhalt (die Werte zeigt die Seite nicht an):', liste);
    } else zeile('Der Inhalt ist leer.');

    // Signatur: nur ob eine da ist und welche Kennung sie nennt
    var sig = c.sig, m = typeof sig === 'string' ? SIG_FORM.exec(sig) : null;
    if (sig === null || sig === undefined) zeile('Nicht signiert.');
    else if (m) {
      zeile('Signiert. Kennung des Schlüssels:', m[1]);
      zeile('Ob die Signatur stimmt, weiss nur dein PC. Er prüft sie mit den Schlüsseln, denen du dort vertraust.');
    } else zeile('Das Feld für die Signatur hat eine unbekannte Form.', undefined, 'warn');

    zeile('Jede Aktion aus einem Code braucht weiterhin deine Bestätigung am PC.', undefined, 'klein');

    // Spielfeld (Stufe K-R): prüfen wie der Kern, dann spielen – nur Daten, kein Programm
    if (art === 'spiel' && window.CaelumSpiel) {
      var gut = window.CaelumSpiel.pruefen(nutz);
      if (gut.fehler) zeile(SPIEL_FEHLER[gut.fehler], undefined, 'warn');
      else { zeile('Das Spielfeld ist in Ordnung. Du kannst es hier spielen.', undefined, 'titel'); window.CaelumSpiel.zeige(aus, gut); }
    }
  }

  el('codeBtn').addEventListener('click', erklaeren);
  el('codeBsp').addEventListener('click', function () { feld.value = BEISPIEL; erklaeren(); });
  var spielBsp = el('codeSpiel');
  if (spielBsp) spielBsp.addEventListener('click', function () { feld.value = SPIEL_BEISPIEL; erklaeren(); });
  el('codeLeer').addEventListener('click', function () { feld.value = ''; leeren(); aus.hidden = true; feld.focus(); });
})();
