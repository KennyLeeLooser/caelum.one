// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Controller in den Browser-Spielen (Kenny 26.12.2026): Joy-Con, KingKong, Switch Pro, Xbox und PlayStation, mit Einstellungen.
// Liest den Controller über die Gamepad-Schnittstelle des Browsers und reicht ihn genormt an das Spiel weiter (17 Tasten nach Lage, 4 Achsen).
// So stimmen Belegung, Totzone, Aufschriften und Vibration für jedes Gerät, ohne dass das Spiel davon wissen muss.
// spielen.js lädt dieses Skript, wenn die Demo in demos.json ein Feld „controller“ hat: [[Taste, Wirkung], …] mit den Namen aus TASTEN und STICKS.
// Die Einstellungen merkt sich nur dieser Browser (localStorage „caelum-controller“).
// KI-Beitrag (Claude, GB-7), 26.12.2026 – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  if (window.CaelumController || !navigator.getGamepads) return;
  function T(de, w) { return window.CaelumSprache ? window.CaelumSprache.t(de, w) : de.replace(/\{(\w+)\}/g, function (m, k) { return w && k in w ? w[k] : m; }); }

  // --- Tasten nach Lage (Nummern wie im „Standard Gamepad“ des W3C) und ihre Aufschrift je Gerät ---
  var TASTEN = ['unten', 'rechts', 'links', 'oben', 'lb', 'rb', 'lt', 'rt', 'auswahl', 'start', 'l3', 'r3', 'hoch', 'runter', 'kreuzlinks', 'kreuzrechts', 'home'];
  var STICKS = { stickl: 20, stickr: 21, kreuz: 22 };
  var KREUZ = ['▲', '▼', '◀', '▶'];
  var XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Ansicht', 'Menü', 'L3', 'R3'].concat(KREUZ, 'Xbox');
  var SW = ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'L3', 'R3'].concat(KREUZ, 'Home');
  var PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3'].concat(KREUZ, 'PS');
  // Einzelner Joy-Con, quer: Chrome dreht Stick und Tasten schon mit. Links tragen die Tasten Pfeile, die quer in die falsche Richtung zeigen, darum dort Worte.
  var JL = { 0: 'unten', 1: 'rechts', 2: 'links', 3: 'oben', 4: 'SL', 5: 'SR', 6: 'ZL', 8: 'L', 9: '−', 10: 'L3', 16: 'Capture' };
  var JR = { 0: 'A', 1: 'X', 2: 'B', 3: 'Y', 4: 'SL', 5: 'SR', 6: 'ZR', 8: 'R', 9: '+', 10: 'L3', 16: 'Home' };
  var TYPEN = {
    joypaar: ['Joy-Con, beide zusammen', SW], joyquer: ['Joy-Con einzeln, quer gehalten', JR], switchpro: ['Switch Pro Controller', SW],
    kingkong: ['KingKong (GuliKit)', SW], xbox: ['Xbox', XB], playstation: ['PlayStation', PS], andere: ['Anderer Controller', XB]
  };

  // --- Einstellungen ---
  var VORGABE = { typ: 'auto', totzone: 15, umsehen: 'normal', umkehren: false, tausch: false, vibration: true, belegung: {} }, e = {};
  function vorgabe() { for (var k in VORGABE) e[k] = k === 'belegung' ? {} : VORGABE[k]; }
  function laden() {
    vorgabe(); var g = null; try { g = JSON.parse(localStorage.getItem('caelum-controller') || 'null'); } catch (x) { }
    if (!g || typeof g !== 'object') return;
    if (g.typ === 'auto' || TYPEN[g.typ]) e.typ = g.typ;
    if (g.totzone >= 5 && g.totzone <= 40) e.totzone = +g.totzone;
    if (/^(langsam|normal|schnell)$/.test(g.umsehen)) e.umsehen = g.umsehen;
    ['umkehren', 'tausch', 'vibration'].forEach(function (k) { if (typeof g[k] === 'boolean') e[k] = g[k]; });
    for (var t in g.belegung || {}) if (TYPEN[t]) {
      e.belegung[t] = {};
      for (var i in g.belegung[t]) { var r = g.belegung[t][i]; if (i >= 0 && i < 17 && r >= -1 && r < 17) e.belegung[t][i] = +r; }
    }
  }
  function sichern() { try { localStorage.setItem('caelum-controller', JSON.stringify(e)); } catch (x) { } }
  laden();

  // --- Gerät erkennen ---
  function echte() { try { return Array.prototype.slice.call(Navigator.prototype.getGamepads.call(navigator)); } catch (x) { return []; } }
  function kennung(p) { var m = /vendor: ?([0-9a-f]{4}) product: ?([0-9a-f]{4})/i.exec(p.id) || /^([0-9a-f]{3,4})-([0-9a-f]{3,4})-/i.exec(p.id); return m ? (('0' + m[1]).slice(-4) + ('0' + m[2]).slice(-4)).toLowerCase() : ''; }   // Chrome und Firefox schreiben die Nummern verschieden
  function erkennen(p) {
    var n = p.id.toLowerCase(), k = kennung(p);
    if (/joy-con/.test(n) || k.slice(0, 4) === '057e') {
      if (/l\+r|l\/r/.test(n) || k === '057e200e') return 'joypaar';
      return /joy-con ?\(?[lr]\b/.test(n) || k === '057e2006' || k === '057e2007' ? 'joyquer' : 'switchpro';
    }
    if (/gulikit|kingkong|king kong/.test(n)) return 'kingkong';
    if (/xbox|xinput/.test(n) || k.slice(0, 4) === '045e') return 'xbox';
    if (/playstation|dualshock|dualsense|wireless controller/.test(n) || k.slice(0, 4) === '054c') return 'playstation';
    return /pro controller/.test(n) ? 'switchpro' : 'andere';
  }
  function typ(p) { return e.typ !== 'auto' ? e.typ : p ? erkennen(p) : null; }
  function istLinks(p) { return !!p && (/joy-con ?\(?l\b/i.test(p.id) || kennung(p) === '057e2006'); }
  var letzter = -1;
  function aktiv() { var l = echte().filter(function (p) { return p && p.connected !== false; }); return l.filter(function (p) { return p.index === letzter; })[0] || l[0] || null; }

  // --- Belegung: Nummer im Spiel → Taste am Gerät. Beim einzelnen Joy-Con ist SR der rechte Trigger; SL gehalten macht den Stick zum rechten Stick und die Tasten zum Steuerkreuz ---
  function grund(t) { var b = [], i; for (i = 0; i < 17; i++) b[i] = i; if (t === 'joyquer') { b[7] = 5; [4, 5, 11, 12, 13, 14, 15].forEach(function (i) { b[i] = -1; }); } return b; }
  function belegung(t) { var b = grund(t), eigen = e.belegung[t] || {}; for (var i in eigen) b[i] = eigen[i]; return b; }
  function belegen(t, i, r) {
    var b = belegung(t), g = grund(t), alt = b.indexOf(r), k; if (alt >= 0 && alt !== i) b[alt] = b[i]; b[i] = r;   // doppelt vergeben gibt es nicht: die beiden tauschen
    e.belegung[t] = {}; for (k = 0; k < 17; k++) if (b[k] !== g[k]) e.belegung[t][k] = b[k]; sichern();
  }
  function schild(p, t, r) { var a = t === 'joyquer' ? (istLinks(p) ? JL : JR) : (TYPEN[t] || TYPEN.xbox)[1]; return r < 0 || a[r] === undefined ? '–' : a[r]; }
  /** Aufschrift der Taste i für das Spiel; '' = das Spiel nimmt seinen eigenen Namen, '–' = an diesem Gerät nicht vorhanden. */
  function name(i) {
    var p = aktiv(), t = typ(p); if (!t) return '';
    if (t === 'joyquer') { if (i === 20) return 'Stick'; if (i === 21) return 'SL + Stick'; if (i === 22) return 'SL + Tasten'; if (i === 5) return 'SL + ' + schild(p, t, 6); if (i === 11) return 'SL + L3'; }
    return i >= 20 ? '' : schild(p, t, belegung(t)[i]);
  }

  // --- Roh lesen und normen ---
  function rohTasten(p, t) {
    var r = [], i, b, h = p.axes; for (i = 0; i < 17; i++) { b = p.buttons[i]; r[i] = !b ? 0 : typeof b === 'number' ? b : b.value > 0 ? b.value : b.pressed ? 1 : 0; }
    if (p.mapping !== 'standard' && h.length > 9 && Math.abs(h[9]) <= 1.01) { var w = Math.round((h[9] + 1) * 3.5); r[12] = w === 7 || w < 2 ? 1 : 0; r[15] = w > 0 && w < 4 ? 1 : 0; r[13] = w > 2 && w < 6 ? 1 : 0; r[14] = w > 4 ? 1 : 0; }   // Steuerkreuz als Achse: acht Richtungen im Uhrzeigersinn
    if (t === 'joyquer') { r[6] = Math.max(r[6], r[7]); r[7] = 0; }
    if (e.tausch) { i = r[0]; r[0] = r[1]; r[1] = i; i = r[2]; r[2] = r[3]; r[3] = i; }
    return r;
  }
  // Runde Totzone. Unity schneidet danach selbst noch einmal ab .125 bis .925 ab; der Ausschlag wird darum in diesen Bereich gelegt.
  function stick(x, y, art) {
    var r = Math.sqrt(x * x + y * y), z = e.totzone / 100; if (!(r > z)) return [0, 0];
    var k = Math.min(1, (r - z) / (.96 - z)); if (art === 'langsam') k *= .6; else if (art === 'schnell') k = Math.pow(k, .55); k = (.125 + .8 * k) / r; return [x * k, y * k];
  }
  var merk = {};
  function normen(p) {
    var t = typ(p), r = rohTasten(p, t), b = belegung(t), aus = [], i, a = p.axes, lx = a[0] || 0, ly = a[1] || 0, frei = p.mapping !== 'standard', rx = a[2] || 0, ry = (frei && a.length > 5 ? a[5] : a[3]) || 0;
    if (t === 'joyquer') {
      var um = r[4] > .5, h = merk[p.index] || (merk[p.index] = {}), neu = r.slice();   // Was vor SL gedrückt war, bleibt bis zum Loslassen, was es war
      [0, 1, 2, 3, 6, 10].forEach(function (k) { if (r[k] > .5) { if (h[k] === undefined) h[k] = um; } else h[k] = undefined; if (h[k]) neu[k] = 0; });
      for (i = 0; i < 17; i++) aus[i] = b[i] < 0 ? 0 : neu[b[i]];
      if (h[3]) aus[12] = 1; if (h[0]) aus[13] = 1; if (h[2]) aus[14] = 1; if (h[1]) aus[15] = 1; if (h[6]) aus[5] = 1; if (h[10]) aus[11] = 1;
      rx = um ? lx : 0; ry = um ? ly : 0; if (um) lx = ly = 0;
    } else for (i = 0; i < 17; i++) aus[i] = b[i] < 0 ? 0 : r[b[i]];
    var l = stick(lx, ly, ''), s = stick(rx, e.umkehren ? -ry : ry, e.umsehen);
    return { roh: r, tasten: aus, achsen: [l[0], l[1], s[0], s[1]] };
  }
  /** So sieht das Spiel den Controller. ruhig = nichts gedrückt (solange die Einstellungen offen sind). */
  function fuersSpiel(p, ruhig) {
    var n = normen(p), i, tasten = []; for (i = 0; i < 17; i++) { var v = ruhig ? 0 : n.tasten[i]; tasten.push({ pressed: v > .5, touched: v > 0, value: v }); if (n.roh[i] > .5) letzter = p.index; }
    return { id: String(p.id).slice(0, 60), index: p.index, connected: true, mapping: 'standard', timestamp: performance.now(), axes: ruhig ? [0, 0, 0, 0] : n.achsen, buttons: tasten, vibrationActuator: null };
  }

  // --- Dem Spiel geben. Bis es läuft, sieht es keinen Controller: Unity merkt sich nur, was sich danach anmeldet ---
  var bereit = false, dialog = null, knopf = null, aktionen = [], flaeche = null;
  Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: function () { if (!bereit) return []; var zu = !!dialog && dialog.open; return echte().map(function (p) { return p && p.connected !== false ? fuersSpiel(p, zu) : null; }); } });
  function anmelden(art, p) { var ev = new Event(art); ev.gamepad = fuersSpiel(p, true); ev.gamepad.connected = art === 'gamepadconnected'; ev.caelum = true; window.dispatchEvent(ev); }
  ['gamepadconnected', 'gamepaddisconnected'].forEach(function (art) {
    window.addEventListener(art, function (ev) {
      if (ev.caelum) return; ev.stopImmediatePropagation(); if (!ev.gamepad) return; var da = art === 'gamepadconnected';
      if (da) letzter = ev.gamepad.index; else delete merk[ev.gamepad.index];
      if (bereit) { anmelden(art, ev.gamepad); if (da) melden(); } stand();
    }, true);
  });
  // Unity nimmt sich sonst jede Taste der Seite; in den offenen Einstellungen gehören Tab, Pfeile, Enter und Esc dem Dialog
  ['keydown', 'keyup', 'keypress'].forEach(function (art) { window.addEventListener(art, function (ev) { if (dialog && dialog.open) ev.stopImmediatePropagation(); }, true); });

  // --- Vibration ---
  function ruetteln(stark, schwach, ms) {
    var p = aktiv(), v = p && p.vibrationActuator, c = function (x) { return Math.max(0, Math.min(1, x || 0)); }; if (!e.vibration || !p) return;
    try {
      if (v && v.playEffect) { var q = v.playEffect('dual-rumble', { startDelay: 0, duration: Math.min(1500, ms), strongMagnitude: c(stark), weakMagnitude: c(schwach) }); if (q && q.catch) q.catch(function () { }); }
      else if (p.hapticActuators && p.hapticActuators[0]) p.hapticActuators[0].pulse(c(Math.max(stark, schwach)), Math.min(1500, ms));
    } catch (x) { }
  }

  // --- Knopf „Gamepad“ im Kopf der Seite und kurze Meldung beim Verbinden ---
  function el(n, k, t) { var x = document.createElement(n); if (k) x.className = k; if (t !== undefined) x.textContent = t; return x; }
  function svg(n, a, inhalt) { var x = document.createElementNS('http://www.w3.org/2000/svg', n); for (var k in a || {}) x.setAttribute(k, a[k]); (inhalt || []).forEach(function (c) { x.appendChild(c); }); return x; }
  function geraet(p) { var t = typ(p); return t ? T(TYPEN[t][0]) : ''; }
  function stand() {
    var p = aktiv(); if (knopf) { knopf.classList.toggle('an', !!p); knopf.lastChild.textContent = T('Gamepad'); knopf.setAttribute('aria-label', T('Gamepad')); knopf.title = p ? T('Verbunden: {name}', { name: geraet(p) }) : T('Controller verbinden und einstellen'); }
    if (dialog && dialog.open) zeigen();
  }
  var zettel = null, uhr = 0;
  function melden() {
    if (dialog && dialog.open) return; if (!zettel) { zettel = el('div', 'ctl-zettel'); zettel.setAttribute('role', 'status'); zettel.setAttribute('translate', 'no'); document.body.appendChild(zettel); }
    zettel.textContent = T('Verbunden: {name}', { name: geraet(aktiv()) }) + '. ' + T('Tasten und Einstellungen findest du oben unter „Gamepad“.'); zettel.hidden = false; clearTimeout(uhr); uhr = setTimeout(function () { zettel.hidden = true; }, 5000);
  }

  // --- Einstellungen: ein Dialog, bei jedem Öffnen und Sprachwechsel neu gebaut ---
  var teile = {}, warten = null;
  function wahl(beschriftung, werte, wert, fertig) {
    var l = el('label', 'ctl-zeile'), s = el('select'); l.appendChild(el('span', '', beschriftung));
    werte.forEach(function (w) { var o = el('option', '', w[1]); o.value = w[0]; o.selected = w[0] === wert; s.appendChild(o); }); s.addEventListener('change', function () { fertig(s.value); sichern(); stand(); }); l.appendChild(s); return l;
  }
  function haken(beschriftung, feld) { var l = el('label', 'ctl-zeile ctl-haken'), i = el('input'); i.type = 'checkbox'; i.checked = e[feld]; i.addEventListener('change', function () { e[feld] = i.checked; sichern(); stand(); }); l.appendChild(i); l.appendChild(el('span', '', beschriftung)); return l; }
  function taste(text, klasse, tun) { var b = el('button', klasse, text); b.type = 'button'; b.addEventListener('click', tun); return b; }
  function bild() {
    var t = []; function knubbel(i, x, y, r) { var c = svg('circle', { cx: x, cy: y, r: r }), s = svg('text', { x: x, y: y + 3.5 }); t[i] = { s: s }; return t[i].g = svg('g', { 'class': 'ctl-t' }, [c, s]); }
    function balken(i, x, y, b) { var s = svg('text', { x: x + b / 2, y: y + 10 }); t[i] = { s: s, f: svg('rect', { x: x, y: y, width: 0, height: 13, rx: 4, 'class': 'ctl-voll' }), b: b }; return t[i].g = svg('g', { 'class': 'ctl-t' }, [svg('rect', { x: x, y: y, width: b, height: 13, rx: 4 }), t[i].f, s]); }
    function kreuz(i, x, y) { t[i] = {}; return t[i].g = svg('g', { 'class': 'ctl-t' }, [svg('rect', { x: x - 6, y: y - 6, width: 12, height: 12, rx: 2 })]); }
    function steuer(i, x, y) { t[i] = { k: svg('circle', { cx: x, cy: y, r: 12 }), x: x, y: y }; return t[i].g = svg('g', { 'class': 'ctl-t ctl-st' }, [svg('circle', { cx: x, cy: y, r: 21, 'class': 'ctl-ring' }), t[i].k]); }
    var s = svg('svg', { viewBox: '0 0 320 190', role: 'img', 'aria-label': T('Live-Anzeige des Controllers') }, [balken(6, 52, 3, 58), balken(7, 210, 3, 58), balken(4, 52, 20, 58), balken(5, 210, 20, 58),
      svg('path', { 'class': 'ctl-koerper', d: 'M78 38H242C284 38 303 78 311 132C315 165 294 183 272 164L240 138H80L48 164C26 183 5 165 9 132C17 78 36 38 78 38Z' }), steuer(20, 78, 84), steuer(21, 200, 118), kreuz(12, 122, 105), kreuz(13, 122, 131), kreuz(14, 109, 118), kreuz(15, 135, 118),
      knubbel(0, 244, 103, 11), knubbel(1, 265, 82, 11), knubbel(2, 223, 82, 11), knubbel(3, 244, 61, 11), knubbel(8, 141, 80, 6), knubbel(9, 179, 80, 6), knubbel(16, 160, 62, 7)]);
    teile.bild = t; return s;
  }
  function bauen() {
    if (!dialog) {
      dialog = el('dialog', 'ctl'); dialog.setAttribute('translate', 'no'); document.body.appendChild(dialog);
      dialog.addEventListener('click', function (ev) { if (ev.target === dialog) dialog.close(); });
      dialog.addEventListener('close', function () { warten = null; if (flaeche) flaeche.focus(); });
    }
    dialog.textContent = ''; dialog.setAttribute('aria-label', T('Steuerung mit Controller'));
    var kopf = el('div', 'ctl-kopf'), zu = taste('✕', 'ctl-zu', function () { dialog.close(); }), innen = el('div', 'ctl-innen'), links = el('div'), rechts = el('div'); zu.setAttribute('aria-label', T('Schliessen')); kopf.appendChild(el('h2', '', T('Steuerung mit Controller'))); kopf.appendChild(zu); dialog.appendChild(kopf);
    teile.stand = el('p', 'ctl-stand'); teile.stand.setAttribute('role', 'status'); links.appendChild(teile.stand); teile.kasten = el('div', 'ctl-bild'); teile.kasten.appendChild(bild()); links.appendChild(teile.kasten); teile.hinweis = el('p', 'ctl-hinweis'); links.appendChild(teile.hinweis);
    links.appendChild(wahl(T('Controller-Typ'), [['auto', T('Automatisch erkennen')]].concat(Object.keys(TYPEN).map(function (t) { return [t, T(TYPEN[t][0])]; })), e.typ, function (w) { e.typ = w; }));
    var z = el('label', 'ctl-zeile'), r = el('input'), a = el('output', '', e.totzone + ' %'); r.type = 'range'; r.min = 5; r.max = 40; r.value = e.totzone; r.addEventListener('input', function () { e.totzone = +r.value; a.textContent = r.value + ' %'; sichern(); }); z.appendChild(el('span', '', T('Totzone der Sticks'))); z.appendChild(r); z.appendChild(a); links.appendChild(z);
    links.appendChild(wahl(T('Tempo beim Umschauen'), [['langsam', T('langsam')], ['normal', T('mittel')], ['schnell', T('schnell')]], e.umsehen, function (w) { e.umsehen = w; }));
    links.appendChild(haken(T('Beim Umschauen oben und unten tauschen'), 'umkehren')); links.appendChild(haken(T('A und B sowie X und Y tauschen'), 'tausch'));
    var v = el('div', 'ctl-reihe'); v.appendChild(haken(T('Vibration'), 'vibration')); v.appendChild(taste(T('Ausprobieren'), 'ctl-klein', function () { ruetteln(.7, .9, 350); })); links.appendChild(v);
    rechts.appendChild(el('h3', '', T('Belegung'))); teile.liste = el('ul', 'ctl-liste'); rechts.appendChild(teile.liste); teile.quer = el('p', 'ctl-hinweis', T('Einzelner Joy-Con: SL halten, dann schaust du mit dem Stick um und die vier Tasten sind das Steuerkreuz.')); rechts.appendChild(teile.quer);
    var d = el('details', 'ctl-hilfe'); d.open = !aktiv(); d.appendChild(el('summary', '', T('So verbindest du den Controller'))); var ul = el('ul');
    ['Joy-Con: Halte die kleine Taste an der Schiene, bis die Lichter laufen. Kopple beide nacheinander; Chrome und Edge machen daraus einen Controller.', 'KingKong: Wähl mit der Modus-Taste Switch oder PC und halte dann die Koppeltaste, bis die Lichter laufen.', 'Xbox: Halte die Koppeltaste oben, bis das Logo schnell blinkt.', 'Füg den Controller am PC oder Handy in den Bluetooth-Einstellungen hinzu, komm auf diese Seite zurück und drück eine Taste.', 'Nimm am besten Chrome oder Edge. Firefox erkennt Joy-Con und Switch-Controller nur zum Teil.'].forEach(function (t) { ul.appendChild(el('li', '', T(t))); });
    d.appendChild(ul); rechts.appendChild(d); innen.appendChild(links); innen.appendChild(rechts); dialog.appendChild(innen);
    var fuss = el('div', 'ctl-fuss'); fuss.appendChild(el('span', '', T('Die Einstellungen bleiben in diesem Browser.'))); fuss.appendChild(taste(T('Zurücksetzen'), 'ctl-klein', function () { vorgabe(); sichern(); bauen(); zeigen(); })); fuss.appendChild(taste(T('Fertig'), 'btn', function () { dialog.close(); })); dialog.appendChild(fuss);
  }
  var WORTE = ['unten', 'rechts', 'links', 'oben', 'Ansicht', 'Menü', 'Stick', 'SL + Stick', 'SL + Tasten', 'Linker Stick', 'Rechter Stick', 'Steuerkreuz'];   // nur diese Aufschriften gehen durchs Wörterbuch; „Home“ oder „A“ bleiben, wie sie auf dem Gerät stehen
  function schrift(w) { return WORTE.indexOf(w) < 0 ? w : T(w); }
  function wort(i) { return name(i) || (i === 20 ? 'Linker Stick' : i === 21 ? 'Rechter Stick' : i === 22 ? 'Steuerkreuz' : schild(null, 'xbox', i)); }
  function nummer(n) { return n in STICKS ? STICKS[n] : TASTEN.indexOf(n); }
  /** Alles, was vom Gerät abhängt: Name, Aufschriften, Belegung. */
  function zeigen() {
    var p = aktiv(), t = typ(p); teile.stand.textContent = p ? T('Verbunden: {name}', { name: geraet(p) }) : T('Kein Controller erkannt. Verbinde ihn und drück eine beliebige Taste.'); teile.stand.classList.toggle('an', !!p); teile.quer.hidden = t !== 'joyquer';
    var fremd = !!p && p.mapping !== 'standard'; teile.hinweis.hidden = !fremd; teile.hinweis.textContent = T('Dieser Browser kennt die Tasten des Controllers nicht genau. Weise sie mit „Ändern“ zu oder nimm Chrome oder Edge.');
    teile.bild.forEach(function (x, i) { if (x.s) { var w = wort(i); x.s.textContent = w.length < 3 || i > 3 && i < 8 && w !== '–' && w.length < 9 ? w : ''; } });
    teile.liste.textContent = ''; teile.zeilen = {};
    aktionen.forEach(function (a) {
      var i = nummer(a[0]), w = i < 0 ? '–' : wort(i); if (w === '–') return; var li = el('li'), fest = i >= 20 || t === 'joyquer' && (i === 5 || i === 11), k = el('kbd', '', warten && warten.i === i ? '…' : schrift(w)); li.appendChild(k); li.appendChild(el('span', '', warten && warten.i === i ? T('Drück jetzt die neue Taste') : T(a[1])));
      if (!fest) { var b = taste(warten && warten.i === i ? T('Abbrechen') : T('Ändern'), 'ctl-klein', function () { warten = warten && warten.i === i ? null : { i: i, los: false }; zeigen(); }); b.disabled = !p; b.setAttribute('aria-label', b.textContent + ': ' + T(a[1])); li.appendChild(b); } teile.zeilen[i] = li; teile.liste.appendChild(li);
    });
  }
  /** Je Bild, solange der Dialog offen ist: Anzeige und Warten auf eine neue Taste. */
  function takt() {
    if (!dialog || !dialog.open) return; requestAnimationFrame(takt); var p = aktiv(), n = p ? normen(p) : { roh: [], tasten: [], achsen: [0, 0, 0, 0] };
    teile.bild.forEach(function (x, i) {
      if (x.k) { var j = i === 20 ? 0 : 2; x.k.setAttribute('cx', x.x + n.achsen[j] * 9); x.k.setAttribute('cy', x.y + n.achsen[j + 1] * 9); x.g.classList.toggle('an', !!(n.achsen[j] || n.achsen[j + 1]) || n.tasten[i - 10] > .5); }
      else { var v = n.tasten[i] || 0; x.g.classList.toggle('an', v > .5); if (x.f) x.f.setAttribute('width', x.b * v); }
    });
    for (var z in teile.zeilen) teile.zeilen[z].classList.toggle('an', z < 20 ? n.tasten[z] > .5 : z < 22 ? !!(n.achsen[(z - 20) * 2] || n.achsen[(z - 20) * 2 + 1]) : n.tasten[12] + n.tasten[13] + n.tasten[14] + n.tasten[15] > .5);
    if (!warten || !p) return; var t = typ(p), r = -1; n.roh.forEach(function (v, k) { if (v > .6 && !(t === 'joyquer' && k === 4)) r = k; });
    if (!warten.los) warten.los = r < 0; else if (r >= 0) { belegen(t, warten.i, r); warten = null; zeigen(); }
  }
  function oeffnen() { bauen(); if (!dialog.open) dialog.showModal(); zeigen(); requestAnimationFrame(takt); }

  // --- Start: Stile laden, Knopf neben „Vollbild“ setzen ---
  window.CaelumController = {
    name: name, ruetteln: ruetteln, oeffnen: oeffnen,
    starten: function (liste, canvas) {
      aktionen = (Array.isArray(liste) ? liste : []).filter(function (a) { return Array.isArray(a) && a.length > 1; }); flaeche = canvas; var stil = el('link'), voll = document.getElementById('vollbild'); stil.rel = 'stylesheet'; stil.href = '/assets/controller.css?v=1'; document.head.appendChild(stil);
      knopf = el('button', 'ctl-knopf'); knopf.type = 'button'; knopf.setAttribute('translate', 'no'); knopf.setAttribute('aria-haspopup', 'dialog'); knopf.appendChild(svg('svg', { viewBox: '0 0 24 24', width: 18, height: 18, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, [svg('path', { d: 'M7.5 7h9a5 5 0 0 1 4.8 4l.9 4.6a2.6 2.6 0 0 1-4.6 2.1L15.5 15h-7l-2.1 2.7a2.6 2.6 0 0 1-4.6-2.1L2.7 11a5 5 0 0 1 4.8-4Z' }), svg('path', { d: 'M8 9.7v3M6.5 11.2h3M15.5 10.2h.01M17.5 12.2h.01' })])); knopf.appendChild(el('span'));
      knopf.addEventListener('click', oeffnen); if (voll) voll.parentNode.insertBefore(knopf, voll); else document.body.appendChild(knopf); stand();
      document.addEventListener('caelum-sprache', function () { stand(); if (dialog && dialog.open) { bauen(); zeigen(); } });
    },
    /** Das Spiel läuft: jetzt die Controller anmelden, die schon da sind. */
    bereit: function () { bereit = true; echte().forEach(function (p) { if (p && p.connected !== false) anmelden('gamepadconnected', p); }); stand(); }
  };
})();
