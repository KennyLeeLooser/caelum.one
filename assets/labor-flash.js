// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 04.12.2026 – CaelumFlash auf /labor/mikrocomputer/ (Wunsch Kenny: „Caelum-Flash-Seite integrieren,
// Live-View-Effekt, Boards klein unter einem Segment, alles dynamisch vernetzen“; Stufe B: „Ja, genau so“, Kopfzeile „Live“ und „Theorie“).
// Freigabe durch Kenny Looser (GB-8).
//
// Theorie: Die Leiterplatte spielt die Szenen A1–A6 aus CaelumFlash (MIKROCONTROLLER-MASTER.md) ab – Strom, Neustart,
// Download-Modus, Flashen, Läuft – mit Protokoll daneben. Das ist eine Animation, nicht der echte Zustand.
// Live: Echte Werte zeigt die Live-Zentrale von CaelumFlash auf dem eigenen PC (127.0.0.1:8735, Link).
// Stufe A „Mit meinem Board verbinden“ (Kenny 04.12.2026 „ja genau“, Freigabe „alles freigeben“): Läuft die Zentrale, liest diese
// Seite ihren Zustand mit – nur GET /status und /ereignisse (CSP connect-src http://127.0.0.1:8735, CORS in bw15_live.py nur für
// caelum.one). Nichts verlässt den PC, Aktionen (Sichern, Flashen, xrdp) gibt es nur in der Zentrale selbst.
// Boards kommen aus denselben Karten wie die Kacheln (window.CaelumBereich, Feld „board“) – ein neues Board = eine Karte.
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var LIVE_URL = 'http://127.0.0.1:8735/';
  var ZEICHNUNG = { 'bw15-kit': '/assets/bw15/bw15-kit-lagen.svg' };   // Boards mit nachgezeichneter Leiterplatte
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, attr) { var e = document.createElementNS(NS, tag); for (var k in attr) e.setAttribute(k, attr[k]); return e; }

  // Kurze Sätze je Bauteil für den Rundgang (A1)
  var TEILE = {
    usb: 'Micro-USB: Strom und Daten vom PC.',
    ch340: 'CH340C: macht aus USB eine serielle Leitung (UART).',
    ldo: 'Regler: macht aus 5 V die 3,3 V für den Chip.',
    j5: 'J5: Zwei Brücken wählen, welcher UART am USB hängt.',
    led: 'RGB-LED: Rot, Grün und Blau an IO17, IO18 und IO19.',
    modul: 'BW15-Modul: der Chip RTL8720CF mit WLAN und Bluetooth.',
    prog: 'PROG: zusammen mit RST in den Download-Modus.',
    rst: 'RST: startet den Chip neu.'
  };
  var REIHE = ['usb', 'ch340', 'ldo', 'j5', 'led', 'modul', 'prog', 'rst'];

  // Szenen A1–A6 (aus CaelumFlash live/index.html, Rollen fest auf die Teile der Zeichnung gelegt)
  function szenen() {
    var strom = ['5V', '3V3'], uart = ['L_TX', 'L_RX'];
    return [
      { nr: 'A1', name: 'Rundgang', schritte: REIHE.map(function (id) {
        return { an: [id], text: TEILE[id], log: ['k', '# ' + id] }; }) },
      { nr: 'A2', name: 'Strom', schritte: [
        { an: ['usb'], fluss: [['usb', 'ldo'], 'strom'], text: '5 V kommen über USB vom PC.', log: ['o', 'USB  5,00 V'] },
        { an: ['usb', 'ldo'], pins: strom, fluss: [['usb', 'ldo', 'modul'], 'strom'], text: 'Der Regler macht daraus 3,3 V.', log: ['o', 'LDO  3,30 V'] },
        { an: ['ldo', 'modul'], pins: strom, fluss: [['ldo', 'modul'], 'strom'], chip: 'an', text: 'Der Chip bekommt 3,3 V und startet.', log: ['ok', '✓ chip on'] }] },
      { nr: 'A3', name: 'Neustart (RST)', schritte: [
        { an: ['rst'], pins: ['EN'], finger: ['rst'], chip: 'aus', text: 'RST drücken: der Chip geht aus.', log: ['k', '# EN → GND'] },
        { an: ['rst', 'modul'], pins: ['EN'], chip: 'an', fluss: [['modul', 'j5', 'ch340', 'usb'], 'uart'],
          text: 'Loslassen: der Chip startet neu und meldet sich über J5 und USB.', log: ['o', '== RTL8720CF · ROM v2.1 =='] }] },
      { nr: 'A4', name: 'Download-Modus', schritte: [
        { an: ['prog'], pins: ['IO0'], finger: ['prog'], text: 'PROG gedrückt halten.', log: ['k', '# IO0 → low'] },
        { an: ['prog', 'rst'], pins: ['IO0', 'EN'], finger: ['prog', 'rst'], chip: 'aus', text: 'Dabei RST kurz tippen.', log: ['k', '# EN → GND'] },
        { an: ['prog', 'modul'], pins: ['IO0'], chip: 'wartet', text: 'PROG loslassen. Der Chip wartet jetzt auf ein Programm.', log: ['w', 'UART download mode · waiting'] }] },
      { nr: 'A5', name: 'Flashen', schritte: [
        { an: ['usb', 'ch340', 'j5', 'modul'], pins: uart, fluss: [['modul', 'j5', 'ch340', 'usb'], 'uart'], chip: 'wartet', balken: true,
          text: 'Erst sichern: der ganze Speicher geht zum PC, mit Prüfsumme.', log: ['p', '$ ltchiptool flash read … backup.bin'] },
        { an: ['usb', 'ch340', 'j5', 'modul'], pins: uart, fluss: [['usb', 'ch340', 'j5', 'modul'], 'uart'], chip: 'wartet', balken: true,
          text: 'Dann schreiben: das neue Programm fliesst zum Chip.', log: ['p', '$ ltchiptool flash write firmware.bin'] }] },
      { nr: 'A6', name: 'Läuft', schritte: [
        { an: ['rst'], finger: ['rst'], pins: ['EN'], chip: 'aus', text: 'RST tippen.', log: ['k', '# reset'] },
        { an: ['modul', 'led'], chip: 'an', led: true, fluss: [['modul', 'j5', 'ch340', 'usb'], 'uart'],
          text: 'Das neue Programm läuft, die LED leuchtet.', log: ['ok', '✓ app start · LED on'] }] }
    ];
  }
  var ZUSTAND = { an: 'an', wartet: 'wartet', aus: 'aus' };

  // ---- Legende unter dem Board: Pin-Farben und Begriffe (Wunsch Kenny 04.12.2026) – auch für die Leiterplatte in labor-mikro.js ----
  var FARBEN = [
    ['strom', 'Strom', '3V3 und 5V – Versorgung'],
    ['masse', 'Masse', 'GND – Bezug für alle Spannungen'],
    ['uart', 'UART', 'TXD0/RXD0 und L_TX/L_RX – serielle Leitungen'],
    ['steuer', 'Steuerung', 'EN = Neustart, IO0 = Download-Modus'],
    ['gpio', 'GPIO', 'frei nutzbare Ein- und Ausgänge'],
    ['frei', 'NC', 'nicht verbunden']
  ];
  var BEGRIFFE = [
    ['ltchiptool', 'Werkzeug von LibreTiny: liest, sichert und beschreibt Realtek-Chips über UART – das „Flashen“.'],
    ['CH340C', 'USB-Seriell-Wandler auf dem Board: aus USB wird UART.'],
    ['usbipd', 'Reicht ein USB-Gerät von Windows an Linux (WSL) weiter.'],
    ['Download-Modus', 'Der Chip startet nicht sein Programm, sondern wartet auf neue Firmware.']
  ];
  function legende() {
    var box = el('div', 'pin-legende');
    var f = el('ul', 'pin-farben'); f.setAttribute('aria-label', 'Pin-Farben');
    FARBEN.forEach(function (x) {
      var li = el('li', 'pf-' + x[0]); li.appendChild(el('i')); li.appendChild(el('b', null, x[1])); li.appendChild(el('span', null, x[2])); f.appendChild(li);
    });
    box.appendChild(f);
    var dl = el('dl', 'pin-begriffe');
    BEGRIFFE.forEach(function (x) { var dt = el('dt', null, x[0]); dt.setAttribute('translate', 'no'); dl.appendChild(dt); dl.appendChild(el('dd', null, x[1])); });
    box.appendChild(dl);
    return box;
  }
  window.CaelumPinLegende = legende;

  function boardsAusKarten() {
    var b = window.CaelumBereich || {}, liste = [];
    (b.karten || []).forEach(function (k) { if (k.board) liste.push(k); });
    return liste;
  }

  function mount(platz) {
    var boards = boardsAusKarten();
    platz.id = 'live'; platz.classList.add('flash-live');
    platz.setAttribute('aria-labelledby', 'live-titel');

    // ---- Kopfzeile: Titel + Reiter Theorie | Live ----
    var kopf = el('div', 'flash-kopf'), kt = el('div', 'flash-kopf-text');
    var pk = window.CaelumPikto && window.CaelumPikto('chip'); if (pk) kt.appendChild(pk);
    var h = el('h2', null, 'Board in Aktion'); h.id = 'live-titel'; kt.appendChild(h);
    kopf.appendChild(kt);
    var reiter = el('div', 'flash-reiter'); reiter.setAttribute('role', 'tablist'); reiter.setAttribute('aria-label', 'Ansicht');
    var rT = el('button', null, 'Theorie'), rL = el('button', null, 'Live-Funktion');
    [rT, rL].forEach(function (b, i) { b.type = 'button'; b.setAttribute('role', 'tab'); b.id = 'live-reiter-' + i; reiter.appendChild(b); });
    rL.insertBefore(el('i', 'flash-punkt'), rL.firstChild);
    kopf.appendChild(reiter); platz.appendChild(kopf);
    platz.appendChild(el('p', 'lead', 'Theorie zeigt Schritt für Schritt, was im Board passiert – als Animation. Live-Funktion führt zur Live-Zentrale von CaelumFlash, die am eigenen PC den echten Zustand des Boards zeigt.'));

    // ---- Board-Wahl (aus den Kacheln) ----
    var wahl = el('div', 'flash-wahl'); wahl.setAttribute('role', 'group'); wahl.setAttribute('aria-label', 'Board');
    var wahlKnoepfe = boards.map(function (k) {
      var b = el('button', null, k.titel); b.type = 'button'; b.setAttribute('data-board', k.board);
      b.addEventListener('click', function () { waehle(k.board, true); });
      wahl.appendChild(b); return b;
    });
    if (!document.querySelector('.kachel[data-board]')) platz.appendChild(wahl);

    // ---- Theorie ----
    var theorie = el('div', 'flash-theorie'); theorie.setAttribute('role', 'tabpanel'); theorie.setAttribute('aria-labelledby', rT.id);
    var buehne = el('div', 'flash-buehne'), platte = el('div', 'flash-platte'), seite = el('div', 'flash-seite');
    var szKnoepfe = el('div', 'flash-szenen'); szKnoepfe.setAttribute('role', 'group'); szKnoepfe.setAttribute('aria-label', 'Szenen');
    var SZ = szenen();
    var szBtn = SZ.map(function (sz, i) {
      var b = el('button'); b.type = 'button'; b.appendChild(el('b', null, sz.nr)); b.appendChild(el('span', null, sz.name));
      b.addEventListener('click', function () { selbst = true; szene(i, 0); }); szKnoepfe.appendChild(b); return b;
    });
    var play = el('button', 'play'); play.type = 'button'; szKnoepfe.appendChild(play);
    var stand = el('div', 'flash-stand');
    var kZ = el('div', 'flash-kachel'), kS = el('div', 'flash-kachel');
    kZ.appendChild(el('small', null, 'Zustand')); var zWert = el('b'); kZ.appendChild(zWert);
    kS.appendChild(el('small', null, 'Schritt')); var sWert = el('b'); sWert.setAttribute('translate', 'no'); kS.appendChild(sWert);
    stand.appendChild(kZ); stand.appendChild(kS);
    var text = el('p', 'flash-text'); text.setAttribute('aria-live', 'polite');
    var balken = el('div', 'flash-balken'), balkenI = el('i'); balken.appendChild(balkenI);
    var term = el('div', 'term flash-term'), tl = el('div', 'leiste');
    tl.appendChild(el('i')); tl.appendChild(el('i')); tl.appendChild(el('i')); tl.appendChild(el('span', null, 'Protokoll · UART'));
    var pre = el('pre'); pre.setAttribute('translate', 'no'); term.appendChild(tl); term.appendChild(pre);
    seite.appendChild(stand); seite.appendChild(text); seite.appendChild(balken); seite.appendChild(term);
    szKnoepfe.classList.add('flash-balkenleiste'); theorie.appendChild(szKnoepfe);
    buehne.appendChild(platte); buehne.appendChild(seite); theorie.appendChild(buehne);
    theorie.appendChild(el('p', 'flash-hinweis', 'Animation, nicht der echte Zustand.'));
    theorie.appendChild(legende());
    platz.appendChild(theorie);

    // ---- Live ----
    var live = el('div', 'flash-live-teil'); live.setAttribute('role', 'tabpanel'); live.setAttribute('aria-labelledby', rL.id); live.hidden = true;
    live.appendChild(el('p', null, 'Die Live-Zentrale läuft im Linux am eigenen PC und hält die Verbindung zum Board: Zustand, Meldungen, Sichern und Flashen. Läuft sie, zeigt diese Seite ihren Zustand hier mit – nur lesen, nichts verlässt deinen PC.'));
    var lz = el('div', 'flash-live-zeile');
    var la = el('a', 'btn', 'Live-Zentrale öffnen'); la.href = LIVE_URL; la.target = '_blank'; la.rel = 'noopener';
    var lc = el('code', null, '127.0.0.1:8735'); lc.setAttribute('translate', 'no');
    lz.appendChild(la); lz.appendChild(lc); live.appendChild(lz);

    // Stufe A: „Mein Board jetzt“ – Zustand aus der Zentrale, nur lesen
    var mein = el('div', 'flash-mein'); mein.setAttribute('aria-live', 'polite');
    var meinKopf = el('div', 'flash-mein-kopf');
    meinKopf.appendChild(el('h4', null, 'Mein Board jetzt'));
    var meinNeu = el('button', 'btn', 'Mit meinem Board verbinden'); meinNeu.type = 'button';
    meinKopf.appendChild(meinNeu); mein.appendChild(meinKopf);
    var meinText = el('p', 'flash-hinweis', 'Erst nach deinem Klick fragt diese Seite die Zentrale auf deinem PC ab – der Browser kann dazu um Erlaubnis bitten.');
    var meinStand = el('div', 'flash-stand'); meinStand.hidden = true;
    var mk = {};
    [['zustand', 'Zustand'], ['port', 'Port'], ['firmware', 'Firmware'], ['backup', 'Backup']].forEach(function (p) {
      var k = el('div', 'flash-kachel'); k.appendChild(el('small', null, p[1]));
      mk[p[0]] = el('b', null, '–'); k.appendChild(mk[p[0]]); meinStand.appendChild(k);
    });
    mk.port.setAttribute('translate', 'no'); mk.firmware.setAttribute('translate', 'no');   // Meldungen des Dienstes bleiben wie sie sind
    mein.appendChild(meinText); mein.appendChild(meinStand); live.appendChild(mein);
    var ZNAMEN = {}, ZKLASSE = { laeuft: 'z-an', neustart: 'z-wartet', download: 'z-wartet', fehler: 'z-aus' };
    [['laeuft', 'Läuft'], ['neustart', 'Startet neu'], ['download', 'Download-Modus'], ['fehler', 'Fehler']].forEach(function (z) { ZNAMEN[z[0]] = z[1]; });
    var meinDaten = null, quelle = null;
    function meinZeigen() {
      var L = meinDaten.live || {}, fw = L.firmware || {};
      meinStand.hidden = false; meinNeu.hidden = true;
      meinText.textContent = meinDaten.aktion ? 'Die Zentrale arbeitet gerade (Sichern oder Flashen).' : 'Verbunden mit der Zentrale auf diesem PC · nur lesen';
      mk.zustand.textContent = meinDaten.ohne_port ? 'Ohne Board' : (ZNAMEN[L.zustand] || 'Wartet auf das Board');
      mk.zustand.className = ZKLASSE[L.zustand] || '';
      mk.port.textContent = L.port_status || '–';
      mk.firmware.textContent = fw.at ? 'AT ' + fw.at : (fw.sdk ? 'SDK ' + fw.sdk : '–');
      mk.backup.textContent = meinDaten.backup_ok ? 'Geprüft' : 'Noch keins';
    }
    function meinWeg() {
      meinStopp(); meinStand.hidden = true; meinNeu.hidden = false; meinNeu.textContent = 'Erneut verbinden';
      meinText.textContent = 'Zentrale nicht erreichbar. Starte sie wie unten beschrieben – dann erscheint hier der echte Zustand.';
    }
    function meinStopp() { if (quelle) { quelle.close(); quelle = null; } }
    function meinSuchen() {
      if (quelle) return;
      meinText.textContent = 'Zentrale wird gesucht …';
      var ab = window.AbortController ? new AbortController() : null, frist = setTimeout(function () { if (ab) ab.abort(); }, 2500);
      fetch(LIVE_URL + 'status', { cache: 'no-store', signal: ab ? ab.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (s) {
          clearTimeout(frist); meinDaten = s; meinZeigen(); merkVerbinden(true);
          if (!window.EventSource || live.hidden) return;
          quelle = new EventSource(LIVE_URL + 'ereignisse');
          quelle.onmessage = function (m) {
            var e; try { e = JSON.parse(m.data); } catch (x) { return; }
            if (e.art === 'live') meinDaten.live = e.live;
            else if (e.art === 'aktion' && e.name !== 'xrdp') {
              if (e.phase === 'start') meinDaten.aktion = e.name;
              if (e.phase === 'ende') { meinDaten.aktion = null; if (e.status) meinDaten = e.status; }
            } else return;
            meinZeigen();
          };
          quelle.onerror = meinWeg;
        })
        .catch(function () { clearTimeout(frist); meinWeg(); });
    }
    // Erst auf Klick verbinden: sonst fragt jeder Besucher 127.0.0.1 an (Konsolenfehler ohne Zentrale, Rückfrage „lokales Netz“).
    // Nach einer gelungenen Verbindung merkt sich der Browser das und verbindet beim nächsten Öffnen von selbst.
    function merkVerbinden(an) { try { if (an) localStorage.setItem('caelum-flash-verbinden', '1'); return localStorage.getItem('caelum-flash-verbinden') === '1'; } catch (x) { return false; } }
    meinNeu.addEventListener('click', meinSuchen);
    live.appendChild(el('p', 'flash-hinweis', 'Linux-Desktop per Knopf: In der Live-Zentrale öffnet „Linux-Desktop öffnen (xrdp)“ den Remotedesktop. Name und Passwort tippst du dort selbst.'));
    var ul = el('ul', 'flash-wege');
    [['Board an Linux reichen (usbipd)', '/labor/linux/#wsl-desktop-anleitung'],
     ['Adressen und Ports – so bei uns', '/labor/linux/#kasmvnc-browser'],
     ['Linux-Desktop in WSL – drei Wege zum Bild', '/labor/linux/#linux-desktop-wsl']].forEach(function (w) {
      var li = el('li'), a = el('a', null, w[0]); a.href = w[1]; li.appendChild(a); ul.appendChild(li);
    });
    live.appendChild(ul);

    // Starten (Wunsch Kenny 04.12.2026: „genau diese Infos unter Mikrocomputer“) – ein Befehl, drei Wege
    var st = el('div', 'flash-start');
    st.appendChild(el('h4', null, 'So startest du die Zentrale'));
    var ol = el('ol');
    [['Board einstecken und unter Windows an Linux reichen:', 'board-an-wsl.ps1'],
     ['Linux-Desktop öffnen – KasmVNC im Browser:', 'http://127.0.0.1:8445'],
     ['Zentrale starten – ein Befehl, drei Wege:', null],
     ['Für Sichern und Flashen: Download-Modus.', null]].forEach(function (z) {
      var li = el('li', null, z[0] + ' ');
      if (z[1]) { var c = el('code', null, z[1]); c.setAttribute('translate', 'no'); li.appendChild(c); }
      ol.appendChild(li);
    });
    ol.lastChild.appendChild(el('span', null, 'PROG halten, RST tippen, PROG los'));
    st.appendChild(ol);
    var tab = el('table', 'flash-wege-tafel'), kopf = el('tr');
    ['Wo du tippst', 'Befehl', 'Wo das Fenster erscheint'].forEach(function (t) { kopf.appendChild(el('th', null, t)); });
    tab.appendChild(kopf);
    [['Windows (CMD oder PowerShell)', 'wsl caelumflash', 'im Linux-Desktop (KasmVNC)'],
     ['Terminal im Linux-Desktop', 'caelumflash', 'im Linux-Desktop'],
     ['Browser unter Windows', 'http://127.0.0.1:8735', 'direkt in Windows']].forEach(function (r) {
      var tr = el('tr'), b = el('td'), c = el('code', null, r[1]); c.setAttribute('translate', 'no'); b.appendChild(c);
      tr.appendChild(el('td', null, r[0])); tr.appendChild(b); tr.appendChild(el('td', null, r[2])); tab.appendChild(tr);
    });
    st.appendChild(tab);
    st.appendChild(el('p', 'flash-hinweis', 'Läuft die Zentrale schon, öffnet der Befehl nur ein neues Fenster. Nach einem USB-Unterbruch das Board neu an Linux reichen.'));
    live.appendChild(st);
    live.appendChild(el('p', 'flash-hinweis', 'Läuft die Live-Zentrale nicht, bleibt das Fenster leer. Ohne Board zeigt Theorie, was passieren würde.'));
    platz.appendChild(live);

    function ansicht(t) {
      rT.setAttribute('aria-selected', t ? 'true' : 'false'); rL.setAttribute('aria-selected', t ? 'false' : 'true');
      rT.tabIndex = t ? 0 : -1; rL.tabIndex = t ? -1 : 0;
      theorie.hidden = !t; live.hidden = t;
      if (!t) { auto(false); if (merkVerbinden(false)) meinSuchen(); } else meinStopp();
    }
    rT.addEventListener('click', function () { ansicht(true); });
    rL.addEventListener('click', function () { ansicht(false); });
    reiter.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); var t = rL.getAttribute('aria-selected') === 'true'; ansicht(t); (t ? rT : rL).focus(); }
    });

    // ---- Zeichnung laden und Szenen abspielen ----
    var svg = null, teile = {}, fluss = null, finger = null, aktiv = 0, schritt = 0, laeuft = false, uhr = null, tipp = null, selbst = false, board = null;
    var cache = {};
    function laden(id) {
      if (!ZEICHNUNG[id]) return Promise.resolve(null);
      if (!cache[id]) cache[id] = fetch(ZEICHNUNG[id]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (t) {
          var doc = new DOMParser().parseFromString(t, 'image/svg+xml'), s = doc.documentElement;
          if (s.localName !== 'svg') throw new Error('svg');
          s.querySelectorAll('script, foreignObject').forEach(function (x) { x.remove(); });
          return s;
        });
      return cache[id].then(function (s) { return document.importNode(s, true); });
    }
    function mitte(id) { var r = teile[id]; if (!r) return null; var b = r.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }

    // Nur nachrücken, wenn die Ansicht unten aus dem Bild fällt – kein Sprung an den Seitenanfang
    function insBild() {
      var oben = platz.getBoundingClientRect().top;
      if (oben > window.innerHeight * 0.6 || oben < 0) window.scrollBy({ top: oben - 90, behavior: ruhig ? 'auto' : 'smooth' });
    }
    function waehle(id, nachOben) {
      if (board === id) { if (nachOben) insBild(); return; }
      board = id; auto(false);
      wahlKnoepfe.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-board') === id ? 'true' : 'false'); });
      document.querySelectorAll('.kachel[data-board]').forEach(function (k) { k.classList.toggle('gewaehlt', k.getAttribute('data-board') === id); });
      platte.textContent = ''; svg = null; teile = {};
      var karte = boards.filter(function (k) { return k.board === id; })[0] || {};
      laden(id).then(function (s) {
        if (board !== id) return;
        if (!s) { leer(karte); return; }
        s.removeAttribute('width'); s.removeAttribute('height'); s.setAttribute('class', 'leiterplatte flash-svg');
        s.querySelectorAll('[id]').forEach(function (x) { x.id = 'flash-' + x.id; });
        s.querySelectorAll('text.hinweis').forEach(function (x) { x.remove(); });
        s.querySelectorAll('[tabindex]').forEach(function (x) { x.removeAttribute('tabindex'); });
        s.querySelectorAll('rect.umriss[data-teil]').forEach(function (r) { teile[r.getAttribute('data-teil')] = r; });
        fluss = sv('polyline', { 'class': 'flash-fluss' }); finger = sv('g', { 'class': 'flash-finger' });
        s.appendChild(fluss); s.appendChild(finger);
        svg = s; platte.appendChild(s); buehne.classList.remove('ohne');
        szKnoepfe.hidden = stand.hidden = term.hidden = false; szene(aktiv, 0);
        if (!selbst && sichtbar && !ruhig) auto(true);
      }).catch(function () { leer(karte); });
      buehne.classList.remove('neu'); void buehne.offsetWidth; buehne.classList.add('neu');
      if (nachOben) { ansicht(true); insBild(); }
    }
    function leer(karte) {
      buehne.classList.add('ohne'); szKnoepfe.hidden = stand.hidden = term.hidden = balken.hidden = true;
      var box = el('div', 'flash-leer'), p2 = window.CaelumPikto && window.CaelumPikto(karte.pikto || 'chip');
      if (p2) box.appendChild(p2);
      box.appendChild(el('b', null, karte.titel || ''));
      if (karte.untertitel) box.appendChild(el('small', null, karte.untertitel));
      box.appendChild(el('p', null, 'Zeichnung folgt – die Fallstudie zu diesem Board läuft.'));
      platte.appendChild(box);
      text.textContent = karte.text || ''; zWert.textContent = '–'; sWert.textContent = '–'; pre.textContent = '';
    }

    function zeige() {
      if (!svg) return;
      var sz = SZ[aktiv], x = sz.schritte[schritt];
      szBtn.forEach(function (b, i) { if (i === aktiv) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      Object.keys(teile).forEach(function (id) { teile[id].classList.toggle('an', (x.an || []).indexOf(id) >= 0); });
      svg.querySelectorAll('.pin').forEach(function (p) { p.classList.toggle('an', (x.pins || []).indexOf(p.getAttribute('data-name')) >= 0); });
      if (teile.modul) { teile.modul.classList.remove('chip-an', 'chip-wartet', 'chip-aus'); if (x.chip) teile.modul.classList.add('chip-' + x.chip); }
      if (teile.led) teile.led.classList.toggle('leuchtet', !!x.led);
      // Fluss: Linie durch die Mitten der Teile, Strom rot, UART blau
      if (x.fluss) {
        var pkt = x.fluss[0].map(mitte).filter(Boolean).map(function (m) { return m.join(','); }).join(' ');
        fluss.setAttribute('points', pkt); fluss.setAttribute('class', 'flash-fluss an ' + x.fluss[1]);
      } else fluss.setAttribute('class', 'flash-fluss');
      while (finger.firstChild) finger.removeChild(finger.firstChild);
      (x.finger || []).forEach(function (id) { var m = mitte(id); if (m) finger.appendChild(sv('circle', { cx: m[0], cy: m[1], r: 1.6 })); });
      text.textContent = x.text;
      zWert.textContent = x.chip ? ZUSTAND[x.chip] : '–';
      zWert.className = x.chip ? 'z-' + x.chip : '';
      sWert.textContent = sz.nr + ' · ' + (schritt + 1) + '/' + sz.schritte.length;
      balken.hidden = !x.balken; balkenI.style.animationName = 'none'; void balkenI.offsetWidth; balkenI.style.animationName = '';
      schreibe(x.log);
      if (uhr) clearTimeout(uhr);
      if (laeuft) uhr = setTimeout(weiter, aktiv === 0 ? 1900 : 2800);
    }
    function schreibe(z) {   // Protokoll: neue Zeile unten, höchstens 9 Zeilen
      if (tipp) { clearTimeout(tipp); tipp = null; }
      if (!z) return;
      var span = el('span', z[0] === 'o' ? null : z[0]); pre.appendChild(span);
      while (pre.childNodes.length > 9) pre.removeChild(pre.firstChild);
      if (ruhig || z[0] !== 'p') { span.textContent = z[1] + '\n'; return; }
      var n = 0; (function zeichen() { n++; span.textContent = z[1].slice(0, n); if (n < z[1].length) tipp = setTimeout(zeichen, 18); else span.textContent += '\n'; })();
    }
    function szene(i, ab) { aktiv = i; schritt = ab; pre.textContent = ''; zeige(); }
    function weiter() {
      var n = SZ[aktiv].schritte.length;
      if (schritt + 1 < n) schritt++; else { aktiv = (aktiv + 1) % SZ.length; schritt = 0; if (aktiv === 0) pre.textContent = ''; }
      zeige();
    }
    function auto(an) {
      laeuft = an; play.textContent = an ? '❚❚ Anhalten' : '▶ Abspielen'; play.setAttribute('aria-pressed', an ? 'true' : 'false');
      if (!an && uhr) { clearTimeout(uhr); uhr = null; }
      if (an) { if (uhr) clearTimeout(uhr); uhr = setTimeout(weiter, 1600); }
    }
    play.addEventListener('click', function () { selbst = true; auto(!laeuft); });

    // Läuft von selbst, solange die Ansicht zu sehen ist
    var sichtbar = false;
    if ('IntersectionObserver' in window && !ruhig) {
      new IntersectionObserver(function (e) {
        sichtbar = e.some(function (x) { return x.isIntersecting; });
        if (!sichtbar) auto(false); else if (!selbst && svg && !theorie.hidden && !laeuft) auto(true);
      }, { threshold: 0.25 }).observe(buehne);
    }

    // Sprungmarken: #live-<board> wählt das Board, #live zeigt Theorie
    function ausAdresse(scroll) {
      var h = location.hash.slice(1);
      if (h.indexOf('live-') === 0) { selbst = false; waehle(h.slice(5), scroll); return true; }
      return false;
    }
    window.addEventListener('hashchange', function () { ausAdresse(true); });
    ansicht(true); auto(false);
    if (!ausAdresse(true)) waehle(boards.length ? (boards.filter(function (k) { return ZEICHNUNG[k.board]; })[0] || boards[0]).board : 'bw15-kit', false);
  }

  (window.CaelumModul = window.CaelumModul || {}).flash = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'flash' }));
})();
