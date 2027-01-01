// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Codex, GB-7), 03.12.2026 – Linux-Schaubilder (L3b); Freigabe durch Kenny Looser (GB-8).
// KI-Beitrag (Claude, GB-7), 03.12.2026 – „Linux-Desktop in WSL“ (Schaubild + Anleitung mit Bild); Freigabe durch Kenny Looser (GB-8).
// Labor: Schaubilder „Vom PC aufs Handy“ (WLAN-Debugging, Handy-Schnittstelle) und „Master und Arbeitsplatz“ (CAELUM Pandora, UAC)
// Labor: Schaubilder „Vom PC aufs Handy“ (WLAN-Debugging, Handy-Schnittstelle), „Master und Arbeitsplatz“ (CAELUM Pandora, UAC), „Linux im Windows-PC“ (caelum-knoten, 29.11.2026) + Begriffe
// Darunter ein Schritt-Spieler: Schritt wählen oder abspielen → Linien leuchten, Terminal tippt die echten Befehle, Erklärung daneben.
// Beispielwerte (Adressen, Codes) sind erfunden; Befehle und Abläufe sind die, die Caelum Vision und Pandora wirklich nutzen.
// KI-Beitrag (Claude, GB-7), 22.11.2026 – Freigabe durch Kenny Looser ausstehend (GB-8).
(function () {
  'use strict';
  // 04.12.2026 L4 (Ja Kenny): Linux und Mikrocomputer haben eigene Seiten. Alte Sprungmarken auf /labor/ leiten dorthin weiter.
  (function () {
    var pfad = location.pathname.replace(/index\.html$/, '').replace(/^\/(en|fr|it|es|pt|ru|zh|ja)(?=\/)/, ''), h = location.hash.slice(1);
    if (pfad !== '/labor/' || !h) return;
    var vor = location.pathname.slice(0, location.pathname.indexOf('/labor/'));   // „/en“ auf Sprachseiten, sonst leer
    var LINUX = ['linux-projekte', 'linux-schaubilder', 'linux', 'begriffe', 'wsl', 'basics', 'handy-linux', 'handy-anleitung',
      'rdp-anleitung', 'linux-desktop-wsl', 'wsl-befehle', 'kasmvnc-browser', 'wsl-desktop-anleitung'];
    if (LINUX.indexOf(h) >= 0) location.replace(vor + '/labor/linux/#' + h);
    else if (h === 'mikrokontroller' || h.indexOf('bw15') === 0) location.replace(vor + '/labor/mikrocomputer/' + (h === 'mikrokontroller' ? '' : '#' + h));
  })();
  var NS = 'http://www.w3.org/2000/svg';
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function sv(tag, attr) { var e = document.createElementNS(NS, tag); for (var k in attr) e.setAttribute(k, attr[k]); return e; }

  // ---- Lage der Knoten: breit (PC links, Handy rechts) und hoch (oben / unten) ----
  var LAGE = {
    breit: { w: 680, h: 330, kreis: [340, 168, 56], lbl: [[0, 14, ''], [680, 14, 'r']],
      links: [[0, 40], [0, 146], [0, 252]], rechts: [[510, 40], [510, 146], [510, 252]], nw: 170, nh: 44 },
    hoch: { w: 360, h: 430, kreis: [180, 216, 44], lbl: [[0, 14, ''], [0, 284, '']],
      links: [[0, 28], [190, 28], [95, 86]], rechts: [[95, 302], [0, 360], [190, 360]], nw: 170, nh: 44 }
  };

  function zeichne(spec, art) {
    var L = LAGE[art], s = sv('svg', { viewBox: '0 0 ' + L.w + ' ' + L.h, role: 'img', 'class': art, 'aria-label': spec.aria });
    var kx = L.kreis[0], ky = L.kreis[1], kr = L.kreis[2], teile = { kanten: {}, flows: {}, knoten: {} };
    var lb = [spec.lblLinks, spec.lblRechts];
    L.lbl.forEach(function (p, i) { var t = sv('text', { 'class': 'lbl' + (p[2] ? ' ' + p[2] : ''), x: p[0], y: p[1] }); t.textContent = lb[i]; s.appendChild(t); });
    var alle = spec.links.map(function (k, i) { return [k, L.links[i]]; }).concat(spec.rechts.map(function (k, i) { return [k, L.rechts[i]]; }));
    alle.forEach(function (a) {   // Kanten zuerst (Knoten liegen darüber)
      var k = a[0], x = a[1][0] + L.nw / 2, y = a[1][1] + L.nh / 2, dx = kx - x, dy = ky - y, d = Math.hypot(dx, dy) || 1;
      var ex = kx - dx / d * kr, ey = ky - dy / d * kr;
      var e = sv('line', { 'class': 'edge', x1: x, y1: y, x2: ex, y2: ey }), f = sv('line', { 'class': 'flow', x1: x, y1: y, x2: ex, y2: ey });
      f.style.stroke = k.c || '';
      s.appendChild(e); s.appendChild(f); teile.kanten[k.id] = e; teile.flows[k.id] = f;
    });
    var g = sv('g', { 'class': 'kreis' });
    g.appendChild(sv('circle', { 'class': 'ring', cx: kx, cy: ky, r: kr }));
    g.appendChild(sv('circle', { cx: kx, cy: ky, r: kr }));
    var t1 = sv('text', { x: kx, y: ky - 3 }); t1.textContent = 'Caelum'; g.appendChild(t1);
    var t2 = sv('text', { 'class': 'sub', x: kx, y: ky + 15 }); t2.textContent = spec.kreis; g.appendChild(t2);
    s.appendChild(g); teile.kreis = g;
    alle.forEach(function (a) {
      var k = a[0], x = a[1][0], y = a[1][1], n = sv('g', { 'class': 'node' + (k.app ? ' app' : '') });
      if (k.c) n.style.setProperty('--c', k.c);
      n.appendChild(sv('rect', { x: x, y: y, width: L.nw, height: L.nh, rx: 10 }));
      var a1 = sv('text', { x: x + L.nw / 2, y: y + 20 }); a1.textContent = k.t; n.appendChild(a1);
      var a2 = sv('text', { 'class': 'sub', x: x + L.nw / 2, y: y + 35 }); a2.textContent = k.sub; n.appendChild(a2);
      s.appendChild(n); teile.knoten[k.id] = n;
    });
    return { svg: s, teile: teile };
  }

  var standardTitel = 'h2';

  function baue(platz, spec, titelTag) {
    // Thema per Klick ausfahren (Wunsch Kenny 23.11.2026: nicht alles offen → keine Informationsflut). Kopf = Titel + Kurztext + Knopf,
    // Schaubild und Spieler fahren darunter aus; Abspielen startet erst, wenn das Thema offen und zu sehen ist. #anker öffnet direkt.
    var sec = el('div', 'schaubild-block thema'); if (spec.anker) sec.id = spec.anker;
    var kopf = el('div', 'thema-kopf'), kt = el('div', 'thema-text');
    kt.appendChild(el(titelTag || standardTitel, null, spec.titel)); kt.appendChild(el('p', 'lead', spec.lead)); kopf.appendChild(kt);
    var auf = el('button', 'thema-auf'); auf.type = 'button'; auf.setAttribute('aria-expanded', 'false');
    var aufT = el('span', null, 'Ausfahren'); auf.appendChild(aufT); auf.appendChild(el('i', 'thema-pfeil')); kopf.appendChild(auf);
    sec.appendChild(kopf);
    var huelle = el('div', 'thema-huelle'), inhalt = el('div', 'thema-inhalt'); huelle.inert = true;
    huelle.appendChild(inhalt); sec.appendChild(huelle);
    var box = el('div', 'sb'), b = zeichne(spec, 'breit'), h = zeichne(spec, 'hoch');
    box.appendChild(b.svg); box.appendChild(h.svg); inhalt.appendChild(box);

    var sp = el('div', 'spieler'), leiste = el('div', 'schritte'); leiste.setAttribute('role', 'group'); leiste.setAttribute('aria-label', 'Schritte');
    var knoepfe = spec.schritte.map(function (st, i) {
      var k = el('button'); k.type = 'button'; k.appendChild(el('b', null, String(i + 1))); k.appendChild(document.createTextNode(st.name));
      k.addEventListener('click', function () { selbst = true; auto(false); zeige(i); }); leiste.appendChild(k); return k;
    });
    var play = el('button', 'play'); play.type = 'button'; leiste.appendChild(play);
    sp.appendChild(leiste);

    var term = el('div', 'term'), tl = el('div', 'leiste');
    tl.appendChild(el('i')); tl.appendChild(el('i')); tl.appendChild(el('i')); tl.appendChild(el('span', null, spec.terminal));
    term.appendChild(tl);
    var pre = el('pre'); pre.setAttribute('aria-live', 'polite'); pre.setAttribute('translate', 'no'); term.appendChild(pre);
    var uac = el('div', 'uac');
    uac.innerHTML = '<svg viewBox="0 0 34 38" aria-hidden="true"><path d="M17 2 31 7v10c0 9-6 16-14 19C9 33 3 26 3 17V7z" fill="#E8C547"/><path d="M17 6v26c6-3 10-8 10-15V9.5z" fill="#1F1E1D" opacity=".25"/></svg>';
    var ut = el('div', 't'); ut.appendChild(el('b', null, 'Benutzerkontensteuerung')); ut.appendChild(el('small', null, 'Diese App möchte Änderungen am Gerät vornehmen.'));
    uac.appendChild(ut);
    var uk = el('div', 'k'); uk.appendChild(el('span', 'ja', 'Ja')); uk.appendChild(el('span', null, 'Nein')); uac.appendChild(uk);
    term.appendChild(uac);
    var erk = el('div', 'erklaer'), eh = el('h3'), ep = el('p'); erk.appendChild(eh); erk.appendChild(ep);
    sp.appendChild(term); sp.appendChild(erk); inhalt.appendChild(sp);
    if (spec.ports) portTafel(inhalt);
    platz.appendChild(sec);

    var jetzt = -1, laeuft = false, uhr = null, tipp = null, sichtbar = false, selbst = false, offen = false;   // selbst = Nutzer hat gewählt → kein Selbststart
    function oeffne(an) {
      offen = an; sec.classList.toggle('offen', an); huelle.inert = !an;
      auf.setAttribute('aria-expanded', an ? 'true' : 'false'); aufT.textContent = an ? 'Einfahren' : 'Ausfahren';
      if (!an) { auto(false); stopTipp(); }
      else if (sichtbar && !selbst && !laeuft) { auto(true); uhr = setTimeout(function () { zeige((jetzt + 1) % spec.schritte.length); }, 3400); }
    }
    auf.addEventListener('click', function () { oeffne(!offen); });
    function stopTipp() { if (tipp) { clearTimeout(tipp); tipp = null; } }
    function schreibe(zeilen, fertig) {
      stopTipp(); pre.textContent = '';
      var i = 0, cursor = el('span', 'cursor');
      function zeile() {
        if (i >= zeilen.length) { pre.appendChild(cursor); if (fertig) fertig(); return; }
        var z = zeilen[i++], art = z[0], text = z[1], span = el('span', art === 'o' ? null : art === 'uac' ? 'w' : art);
        pre.appendChild(span);
        if (art === 'uac') { span.textContent = text + '\n'; uac.classList.add('an'); tipp = setTimeout(function () { uac.classList.add('ok'); zeile(); }, ruhig ? 0 : 1200); return; }
        if (ruhig || art !== 'p') { span.textContent = text + '\n'; tipp = setTimeout(zeile, ruhig ? 0 : 260); return; }
        var n = 0; (function zeichen() { n++; span.textContent = text.slice(0, n); if (n < text.length) tipp = setTimeout(zeichen, 16); else { span.textContent += '\n'; tipp = setTimeout(zeile, 320); } })();
      }
      zeile();
    }
    function zeige(i) {
      jetzt = i; var st = spec.schritte[i];
      knoepfe.forEach(function (k, j) { if (j === i) k.setAttribute('aria-current', 'step'); else k.removeAttribute('aria-current'); });
      [b.teile, h.teile].forEach(function (T) {
        Object.keys(T.knoten).forEach(function (id) { T.knoten[id].classList.toggle('an', st.knoten.indexOf(id) >= 0); });
        Object.keys(T.flows).forEach(function (id) {
          var f = T.flows[id], w = st.wege.filter(function (x) { return x[0] === id; })[0];
          f.classList.toggle('an', !!w); f.classList.toggle('rueck', !!w && w[1] === 'her');
          T.kanten[id].style.stroke = w ? 'var(--sky)' : '';
        });
        T.kreis.classList.toggle('an', st.wege.length > 0);
      });
      eh.textContent = st.titel; ep.textContent = st.text;
      uac.classList.remove('an'); uac.classList.remove('ok');
      if (uhr) { clearTimeout(uhr); uhr = null; }
      schreibe(st.term, function () { if (laeuft) uhr = setTimeout(function () { zeige((jetzt + 1) % spec.schritte.length); }, 3400); });
    }
    function auto(an) {
      laeuft = an; play.textContent = an ? '❚❚ Anhalten' : '▶ Abspielen'; play.setAttribute('aria-pressed', an ? 'true' : 'false');
      if (!an && uhr) { clearTimeout(uhr); uhr = null; }
    }
    play.addEventListener('click', function () { selbst = true; auto(!laeuft); if (laeuft) zeige(jetzt < 0 ? 0 : (jetzt + 1) % spec.schritte.length); });
    auto(false); zeige(0);
    if ('IntersectionObserver' in window && !ruhig) {   // läuft von selbst, solange es zu sehen ist
      var gestartet = false;
      new IntersectionObserver(function (e) {
        sichtbar = e[0].isIntersecting;
        if (sichtbar && offen && !gestartet && !selbst) { gestartet = true; auto(true); uhr = setTimeout(function () { zeige(1); }, 3400); }
        else if (!sichtbar && laeuft) auto(false);
      }, { threshold: 0.2 }).observe(sec);
    }
    if (spec.anker && location.hash === '#' + spec.anker) { selbst = false; oeffne(true); setTimeout(function () { sec.scrollIntoView({ block: 'start' }); }, 60); }
  }

  // ---- Inhalt ----
  var WLAN = {
    anker: 'wlan', titel: 'Vom PC aufs Handy – ohne Kabel',
    lead: 'So spricht Caelum Vision mit einem Android-Handy: über kabelloses Debugging im eigenen WLAN – oder über die Handy-Seite im Browser, ganz ohne Entwickleroptionen.',
    aria: 'Links der PC mit Caelum Vision, adb und eigener Zertifizierungsstelle, rechts das Android-Handy mit kabellosem Debugging, Bildschirm und Handy-Seite. In der Mitte Caelum im privaten WLAN.',
    lblLinks: 'PC · WINDOWS', lblRechts: 'HANDY · ANDROID', kreis: 'privates WLAN', terminal: 'PowerShell · Caelum Vision',
    links: [
      { id: 'vision', t: 'Caelum Vision', sub: 'Fenster · API', c: 'var(--c-vision)', app: true },
      { id: 'adb', t: 'adb', sub: 'Android Debug Bridge', c: 'var(--info)' },
      { id: 'ca', t: 'Lokal-CA', sub: 'eigenes Zertifikat', c: 'var(--sky)' }
    ],
    rechts: [
      { id: 'debug', t: 'Kabelloses Debugging', sub: 'Entwickleroptionen', c: 'var(--ok)' },
      { id: 'schirm', t: 'Bildschirm · Eingabe', sub: 'screencap · input', c: 'var(--ok)' },
      { id: 'seite', t: 'Handy-Seite', sub: 'Browser · HTTPS', c: 'var(--ok)' }
    ],
    schritte: [
      { name: 'Einschalten', titel: 'Das Handy meldet sich im WLAN', knoten: ['debug', 'adb'], wege: [['debug', 'hin'], ['adb', 'her']],
        text: 'Am Handy „Kabelloses Debugging“ einschalten. Es kündigt sich im eigenen Netz selbst an (mDNS) – kein Kabel, keine Zusatz-App.',
        term: [['k', '# Handy: Einstellungen › Entwickleroptionen › Kabelloses Debugging › an'], ['p', 'PS> adb mdns services'], ['o', 'List of discovered mdns services'], ['o', 'adb-7f3c…   _adb-tls-pairing._tcp   192.168.1.50:37123']] },
      { name: 'Koppeln', titel: 'Einmal koppeln, mit Code', knoten: ['adb', 'debug'], wege: [['adb', 'hin'], ['debug', 'her']],
        text: 'Das Handy zeigt einen 6-stelligen Code. Einmal eingeben – danach kennen sich PC und Handy, die Verbindung ist verschlüsselt.',
        term: [['p', 'PS> adb pair 192.168.1.50:37123 482913'], ['ok', 'Successfully paired to 192.168.1.50:37123 [guid=adb-7f3c…]']] },
      { name: 'Verbinden', titel: 'Verbinden – oder ehrlich melden', knoten: ['adb', 'debug', 'vision'], wege: [['adb', 'hin'], ['debug', 'her']],
        text: 'Vision verbindet sich mit der zuletzt bekannten Adresse. Ist Debugging am Handy aus, sagt Vision das sofort und zeigt den Weg zur Kachel.',
        term: [['p', 'PS> adb connect 192.168.1.50:43867'], ['ok', 'connected to 192.168.1.50:43867'], ['k', '# aus? → 10061 · Vision: „Kabelloses Debugging ist aus“']] },
      { name: 'Spiegeln', titel: 'Der Handy-Bildschirm am PC', knoten: ['schirm', 'vision'], wege: [['schirm', 'hin'], ['vision', 'her']],
        text: 'Ein einziger Strom von Bildschirmfotos, nur im Speicher. Ohne Zuschauer schaltet er nach 20 Sekunden selbst ab.',
        term: [['p', 'PS> adb exec-out "while true; do screencap -p; done"'], ['o', 'PNG 1080×2400 · IEND · PNG 1080×2400 · IEND …'], ['ok', '≈ 2,3 Bilder/s über WLAN']] },
      { name: 'Bedienen', titel: 'Klick am PC = Tippen am Handy', knoten: ['vision', 'schirm'], wege: [['vision', 'hin'], ['schirm', 'her']],
        text: 'Klicken tippt, Ziehen wischt, das Mausrad blättert, Rechtsklick geht zurück. Nur diese Eingaben sind erlaubt.',
        term: [['p', 'PS> adb shell input tap 540 1650'], ['p', 'PS> adb shell input swipe 540 1800 540 600 220'], ['p', 'PS> adb shell input keyevent BACK'], ['ok', '✓ 3 Eingaben']] },
      { name: 'Handy-Seite', titel: 'Ohne Entwickleroptionen: die Handy-Seite', knoten: ['ca', 'seite', 'vision'], wege: [['ca', 'hin'], ['seite', 'her'], ['vision', 'hin']],
        text: 'Das Handy öffnet die Handy-Seite im Browser und koppelt mit einem Code. Nur im privaten Netz oder über Tailscale, mit eigenem Zertifikat.',
        term: [['k', '# Handy-Browser → https://pc:36939/#code=482913'], ['o', 'TLS · Zertifikat der Caelum Lokal-CA'], ['ok', 'Kopplung ok · Geräteschlüssel gespeichert (nur SHA-256)'], ['o', 'POST /live  → Livebild am PC']] }
    ]
  };

  var MASTER = {
    anker: 'master', titel: 'Master und Arbeitsplatz – CAELUM Pandora',
    lead: 'Wie unsere Zentrale einem Arbeitsplatz Aufträge gibt: unterschrieben, direkt von PC zu PC, und mit einem Menschen vor Ort, wenn Windows nach Adminrechten fragt.',
    aria: 'Links der Master mit CAELUM Pandora, Aufträgen und Updates, rechts der Arbeitsplatz mit Pandora, UAC und Antwort. In der Mitte Caelum mit Tailscale und Syncthing.',
    lblLinks: 'MASTER · ZENTRALE', lblRechts: 'ARBEITSPLATZ', kreis: 'Tailscale · Syncthing', terminal: 'PowerShell · CAELUM Pandora',
    links: [
      { id: 'zentrale', t: 'CAELUM Pandora', sub: 'Zentrale', c: 'var(--c-pandora)', app: true },
      { id: 'auftrag', t: 'Aufträge', sub: 'unterschrieben', c: 'var(--c-pandora)' },
      { id: 'update', t: 'Updates', sub: 'signiert · verteilt', c: 'var(--c-pandora)' }
    ],
    rechts: [
      { id: 'platz', t: 'CAELUM Pandora', sub: 'Arbeitsplatz', c: 'var(--c-pandora)', app: true },
      { id: 'uac', t: 'UAC', sub: 'Mensch bestätigt', c: '#E8C547' },
      { id: 'kopf', t: 'Antwort · Herzschlag', sub: 'Stand · Version', c: 'var(--info)' }
    ],
    schritte: [
      { name: 'Auftrag', titel: 'Der Master schreibt einen Auftrag', knoten: ['zentrale', 'auftrag'], wege: [['auftrag', 'hin']],
        text: 'Die Zentrale schreibt einen Auftrag und unterschreibt ihn. Nur Befehle aus einer festen Liste gehen überhaupt hinaus.',
        term: [['k', '# Mensch per Knopf oder KI per API – derselbe Weg'], ['p', 'POST /auftrag/senden {"an":"arbeitsplatz","befehl":"repos einrichten"}'], ['ok', 'Auftrag 4c51cbc4 · unterschrieben · in der Outbox']] },
      { name: 'Unterwegs', titel: 'Direkt von PC zu PC', knoten: ['auftrag', 'platz'], wege: [['auftrag', 'hin'], ['platz', 'her']],
        text: 'Tailscale verbindet die PCs direkt und verschlüsselt, Syncthing trägt die Datei. Kein fremder Server liest mit.',
        term: [['p', 'PS> tailscale status'], ['o', 'master        windows   -'], ['o', 'arbeitsplatz  windows   active; direct'], ['ok', 'syncthing · caelum-outbox · ↑ 1 Datei']] },
      { name: 'Prüfen', titel: 'Der Arbeitsplatz prüft', knoten: ['platz'], wege: [],
        text: 'Im Minutentakt holt der Arbeitsplatz neue Aufträge. Er prüft die Unterschrift und ob der Befehl erlaubt ist – alles andere bleibt liegen.',
        term: [['o', '[arbeitsplatz] Auftrag 4c51cbc4 gefunden'], ['ok', '[arbeitsplatz] Unterschrift ok · Befehl erlaubt'], ['o', '[arbeitsplatz] repos einrichten …']] },
      { name: 'UAC', titel: 'Adminrechte nur mit Mensch vor Ort', knoten: ['platz', 'uac'], wege: [],
        text: 'Braucht ein Schritt Adminrechte, fragt Windows. Bestätigen kann nur ein Mensch am Arbeitsplatz – die Fernsteuerung umgeht das nie. Neustarts ebenso nur mit Bestätigung.',
        term: [['p', 'PS> Start-Process CaelumStartUp.exe -Verb RunAs'], ['uac', '… Windows fragt nach Adminrechten'], ['ok', '✓ am Arbeitsplatz bestätigt']] },
      { name: 'Antwort', titel: 'Antwort und Herzschlag', knoten: ['kopf', 'zentrale'], wege: [['kopf', 'hin'], ['zentrale', 'her']],
        text: 'Ergebnis und Herzschlag kommen denselben Weg zurück. Die Zentrale sieht Stand, Dauer und Version jedes Arbeitsplatzes.',
        term: [['o', '[arbeitsplatz] Antwort 4c51cbc4 · 17/18 ok · 151 s'], ['ok', '[master] Herzschlag arbeitsplatz · CAELUM Pandora 1.0.0.41']] },
      { name: 'Update', titel: 'Neue Version für alle', knoten: ['update', 'platz'], wege: [['update', 'hin'], ['platz', 'her']],
        text: 'Neue Versionen gehen signiert an alle Arbeitsplätze, dazu der Auftrag „aktualisieren“. Ein Knopf statt USB-Stick.',
        term: [['p', 'PS> CAELUM.exe update-verteilen'], ['ok', '1.0.0.41 signiert · 9 Dateien · Auftrag „aktualisieren“ an alle']] }
    ]
  };

  // ---- Linux auf dem Windows-PC (KI-Beitrag Claude, GB-7, 29.11.2026 – Wunsch Kenny: VM-Einsatz, Möglichkeiten, Aufbau; Freigabe GB-8 offen) ----
  var LINUX = {
    anker: 'linux', titel: 'Linux im Windows-PC – Messen, Sammeln, Zeigen',
    lead: 'Ein Linux läuft im selben PC neben Windows. Es misst, sammelt und liefert die Daten; Windows und das Handy zeigen sie an. Später übernimmt ein Raspberry Pi dieselbe Aufgabe – mit demselben Programm.',
    aria: 'Links der Windows-PC mit Fühlern, Anzeige und Google Drive, rechts Linux mit dem Programm caelum-knoten, MQTT und dem Handy als Bedienteil. In der Mitte Caelum mit localhost und Tailscale.',
    lblLinks: 'PC · WINDOWS', lblRechts: 'LINUX · KNOTEN', kreis: 'localhost · Tailscale', terminal: 'Linux · caelum-knoten',
    links: [
      { id: 'fuehler', t: 'Fühler · Akku', sub: 'Windows-Sensoren', c: 'var(--info)' },
      { id: 'anzeige', t: 'Anzeige', sub: 'Webseite · JSON', c: 'var(--c-pandora)', app: true },
      { id: 'drive', t: 'Google Drive', sub: 'Archiv', c: 'var(--sky)' }
    ],
    rechts: [
      { id: 'knoten', t: 'caelum-knoten', sub: 'messen · Web', c: 'var(--ok)', app: true },
      { id: 'mqtt', t: 'MQTT', sub: 'Themen · JSON', c: 'var(--ok)' },
      { id: 'handy', t: 'Handy', sub: 'Kachel · Ersatz-Pi', c: 'var(--c-vision)' }
    ],
    schritte: [
      { name: 'Messen', titel: 'Linux liest die Fühler', knoten: ['fuehler', 'knoten'], wege: [['fuehler', 'hin'], ['knoten', 'her']],
        text: 'Jede Minute liest caelum-knoten Temperatur und Strom. Im Windows-PC über die Windows-Sensoren, auf einem Raspberry Pi direkt aus dem System.',
        term: [['p', '$ caelum-knoten messen'], ['o', 'caelum/werkstatt/temperatur  {"wert":24.8,"einheit":"°C"}'], ['o', 'caelum/werkstatt/leistung    {"wert":38.5,"einheit":"W"}']] },
      { name: 'Melden', titel: 'Ein Thema je Messwert', knoten: ['knoten', 'mqtt'], wege: [['knoten', 'hin'], ['mqtt', 'her']],
        text: 'Jeder Wert geht als kleines JSON auf ein MQTT-Thema. Der letzte Wert bleibt stehen, damit jede Anzeige sofort etwas zeigt. Fremde Geräte wie Messsteckdosen senden auf dieselben Themen.',
        term: [['p', '$ mosquitto_sub -t "caelum/+/+" -v'], ['o', 'caelum/werkstatt/temperatur {"wert":24.8,…}'], ['ok', '✓ letzter Wert bleibt (retained)']] },
      { name: 'Sammeln', titel: 'Ein Protokoll je Stunde', knoten: ['mqtt', 'knoten'], wege: [['mqtt', 'hin']],
        text: 'Alles, was auf den Themen ankommt, landet in einer CSV-Datei je Stunde – einfach zu lesen, auch in Excel.',
        term: [['k', '# zeit;thema;wert;einheit;quelle'], ['o', '2026-11-29T10:00:00;caelum/werkstatt/temperatur;24.8;°C;fühler'], ['ok', '✓ werkstatt_2026-11-29_10.csv']] },
      { name: 'Archiv', titel: 'Fertige Stunden gehen nach Drive', knoten: ['knoten', 'drive'], wege: [['knoten', 'hin'], ['drive', 'her']],
        text: 'Ist eine Stunde vorbei, wandert die Datei ins Archiv auf Google Drive. Gelöscht wird nichts.',
        term: [['p', '$ caelum-knoten abschluss'], ['ok', '→ Drive: werkstatt_2026-11-29_09.csv']] },
      { name: 'Zeigen', titel: 'Windows liest JSON', knoten: ['knoten', 'anzeige'], wege: [['knoten', 'hin'], ['anzeige', 'her']],
        text: 'Linux liefert die Werte als JSON und als kleine Webseite. Windows liest sie direkt über localhost – jede Oberfläche kann darauf aufbauen: Webseite, App oder Tabelle.',
        term: [['p', 'PS> curl http://localhost:8470/api/werte.json'], ['o', '{"werte":{"caelum/werkstatt/temperatur":{"wert":24.8,…}}}'], ['ok', '✓ 200 · nur lesen']] },
      { name: 'Handy', titel: 'Das Handy als Bedienteil', knoten: ['handy', 'knoten'], wege: [['handy', 'hin'], ['knoten', 'her']],
        text: 'Eine Kachel auf dem Handy fragt den Knoten über Tailscale ab. Erlaubt sind nur feste Befehle wie Stand, Werte und Protokoll – keine freie Konsole.',
        term: [['k', '# Kachel „Stand“ antippen'], ['p', '$ ssh knoten stand'], ['ok', 'knoten · läuft seit 25 min · 24.8 °C']] }
    ]
  };

  // Begriffe, Möglichkeiten, Grenzen – ausfahrbar wie die Themen
  var BEGRIFFE = {
    anker: 'begriffe', titel: 'Begriffe – Linux, VM und Knoten',
    lead: 'Was hinter den Wörtern steckt, die im Labor vorkommen – kurz erklärt.',
    liste: [
      ['Virtuelle Maschine (VM)', 'Ein ganzer Computer als Programm. Er startet ein eigenes Betriebssystem, ohne die Hardware zu teilen.'],
      ['Hypervisor', 'Die Schicht, die virtuelle Maschinen laufen lässt und ihnen Prozessor und Speicher zuteilt.'],
      ['WSL', 'Windows-Subsystem für Linux: ein echtes Linux direkt in Windows 11, ohne VirtualBox und ohne Neustart. Technisch eine kleine, versteckte VM, die Windows selbst verwaltet – schnell und verträglich mit Hyper-V.'],
      ['Distribution', 'Ein einzelnes Linux in WSL. Gesichert wird es als eine einzige .tar-Datei (wsl --export) und auf einem neuen PC wieder eingelesen.'],
      ['Linux starten', 'Im Startmenü den Namen des Linux anklicken oder in PowerShell „wsl -d Name“ eingeben. „wsl -l -v“ zeigt, welche es gibt und ob sie laufen.'],
      ['Hyper-V', 'Der Hypervisor von Windows. Er lässt ganze Linux-Desktops als VM laufen, mit voller Geschwindigkeit.'],
      ['VirtualBox', 'Ein freier Hypervisor. Läuft schon die Windows-Sicherheit mit eigenem Hypervisor, wird er langsam.'],
      ['Raspberry Pi', 'Ein kleiner Computer für wenig Strom. Er läuft dauernd und hat Anschlüsse für Fühler und Feldbus.'],
      ['Ersatz-Pi', 'Ein Linux, das die Rolle eines Raspberry Pi übernimmt, solange keiner da ist – im PC oder auf dem Handy.'],
      ['caelum-knoten', 'Unser Linux-Programm: misst, meldet, protokolliert und liefert JSON. Gleich auf PC, Pi und Handy.'],
      ['MQTT', 'Ein schlankes Nachrichtenprotokoll für Geräte: Wer misst, sendet auf ein Thema, wer anzeigt, hört zu.'],
      ['JSON', 'Ein einfaches Textformat für Daten, das jede Programmiersprache und jeder Browser lesen kann.'],
      ['Tailscale', 'Ein privates Netz zwischen den eigenen Geräten, verschlüsselt und ohne offenen Port ins Internet.'],
      ['Termux', 'Eine Linux-Umgebung als Android-App. Damit wird das Handy zum Bedienteil oder selbst zum Knoten.']
    ],
    moeglich: [
      'Haustechnik und Gebäudeautomation entwickeln und testen, bevor Hardware da ist.',
      'Messwerte wie Strom und Temperatur sammeln und im Archiv auswerten.',
      'Die Gebäudeleittechnik über das Netz nur lesen, zum Beispiel über BACnet/IP.',
      'Einen Linux-Desktop im Browser nutzen – nur im eigenen Tailscale-Netz.',
      'Ein Linux je PC: Desktop im Browser und Knoten in derselben Distribution, höchstens 30 GB.'
    ],
    grenzen: [
      'Ein PC misst seine eigene Platine, keine Raumluft – echte Werte brauchen Fühler oder Messsteckdosen.',
      'Linux im PC schläft ein, wenn niemand es braucht; ein Wachhalter hält es wach.',
      'In die Gebäudeautomation wird nie geschrieben, nur gelesen.',
      'Alle Linux eines PCs teilen sich dieselbe versteckte VM und sehen die Platten der anderen – darum ein Linux je PC.'
    ]
  };

  function begriffe(platz, spec, titelTag) {
    var sec = el('div', 'schaubild-block thema'); sec.id = spec.anker;
    var kopf = el('div', 'thema-kopf'), kt = el('div', 'thema-text');
    kt.appendChild(el(titelTag || standardTitel, null, spec.titel)); kt.appendChild(el('p', 'lead', spec.lead)); kopf.appendChild(kt);
    var auf = el('button', 'thema-auf'); auf.type = 'button'; auf.setAttribute('aria-expanded', 'false');
    var aufT = el('span', null, 'Ausfahren'); auf.appendChild(aufT); auf.appendChild(el('i', 'thema-pfeil')); kopf.appendChild(auf);
    sec.appendChild(kopf);
    var huelle = el('div', 'thema-huelle'), inhalt = el('div', 'thema-inhalt'); huelle.inert = true;
    // Gruppen (Schreibsprache: Befehle als Code, nicht übersetzt) oder eine einfache Begriffsliste
    (spec.gruppen || [{ liste: spec.liste }]).forEach(function (g) {
      if (g.titel) inhalt.appendChild(el('h3', 'begriffe-gruppe', g.titel));
      var dl = el('dl', 'begriffe' + (g.code ? ' befehle' : ''));
      g.liste.forEach(function (b) {
        var dt = el('dt');
        if (g.code) { var c = el('code', null, b[0]); c.setAttribute('translate', 'no'); dt.appendChild(c); } else dt.textContent = b[0];
        dl.appendChild(dt); dl.appendChild(el('dd', null, b[1]));
      });
      inhalt.appendChild(dl);
    });
    var zwei = el('div', 'begriffe-zwei');
    (spec.spalten || [['Möglichkeiten', spec.moeglich], ['Grenzen', spec.grenzen]]).forEach(function (t) {
      var d = el('div'), ul = el('ul'); d.appendChild(el('h3', null, t[0]));
      t[1].forEach(function (x) { ul.appendChild(el('li', null, x)); }); d.appendChild(ul); zwei.appendChild(d);
    });
    inhalt.appendChild(zwei); huelle.appendChild(inhalt); sec.appendChild(huelle); platz.appendChild(sec);
    function oeffne(an) { sec.classList.toggle('offen', an); huelle.inert = !an; auf.setAttribute('aria-expanded', an ? 'true' : 'false'); aufT.textContent = an ? 'Einfahren' : 'Ausfahren'; }
    auf.addEventListener('click', function () { oeffne(!sec.classList.contains('offen')); });
    if (location.hash === '#' + spec.anker) { oeffne(true); setTimeout(function () { sec.scrollIntoView({ block: 'start' }); }, 60); }
  }

  // ---- Windows und Linux: von aussen und von innen (KI-Beitrag Claude, GB-7, 29.11.2026 – Wunsch Kenny: „visuell zeigen, was Windows
  //      über Terminal/WSL macht, von aussen wie von innen“, „die Schreibsprache und Basics auf die Seite“; Freigabe GB-8 offen) ----
  var AUSSEN_INNEN = {
    anker: 'wsl', titel: 'Windows und Linux – von aussen und von innen',
    lead: 'Ein Terminal, zwei Welten: In PowerShell ist man draussen in Windows, nach wsl drinnen im Linux. Die Eingabezeile zeigt immer, wo man gerade ist.',
    aria: 'Links Windows mit PowerShell, wsl.exe und dem Browser, rechts Linux mit bash, den KI-Programmen und den Diensten. In der Mitte Caelum mit WSL2 und dem Hypervisor von Windows.',
    lblLinks: 'WINDOWS · AUSSEN', lblRechts: 'LINUX · INNEN', kreis: 'WSL2 · Hypervisor', terminal: 'Terminal · PowerShell und bash',
    links: [
      { id: 'ps', t: 'PowerShell', sub: 'PS C:\\…>', c: 'var(--info)', app: true },
      { id: 'wslexe', t: 'wsl.exe', sub: 'Tür nach innen', c: 'var(--sky)' },
      { id: 'browser', t: 'Browser', sub: '127.0.0.1', c: 'var(--c-pandora)' }
    ],
    rechts: [
      { id: 'bash', t: 'bash', sub: 'caelum@…:~$', c: 'var(--ok)', app: true },
      { id: 'ki', t: 'Claude · Codex', sub: 'KI im Terminal', c: 'var(--c-vision)' },
      { id: 'dienste', t: 'Dienste', sub: 'systemd', c: 'var(--ok)' }
    ],
    schritte: [
      { name: 'Wo bin ich?', titel: 'Die Eingabezeile verrät es', knoten: ['ps', 'bash'], wege: [],
        text: 'Beginnt die Zeile mit PS und einem Laufwerk, ist man in Windows. Steht dort Name@Rechner und ein $, ist man im Linux. Der Befehl wsl funktioniert nur draussen.',
        term: [['k', '# draussen'], ['p', 'PS C:\\Users\\team>'], ['k', '# drinnen'], ['ok', 'caelum@werkstatt:~$']] },
      { name: 'Hinein', titel: 'Mit wsl durch die Tür', knoten: ['ps', 'wslexe', 'bash'], wege: [['wslexe', 'hin'], ['bash', 'her']],
        text: 'wsl -l -v zeigt, welche Linux es gibt. wsl -d und der Name öffnet eines davon – im selben Fenster, nur jetzt mit bash.',
        term: [['p', 'PS> wsl -l -v'], ['o', '  NAME           STATE     VERSION'], ['o', '* Caelum-Linux   Running   2'], ['p', 'PS> wsl -d Caelum-Linux --cd ~'], ['ok', 'caelum@werkstatt:~$']] },
      { name: 'Drinnen', titel: 'Grundbefehle im Linux', knoten: ['bash'], wege: [],
        text: 'pwd sagt, wo man ist, ls zeigt, was hier liegt, cd wechselt den Ordner. Mit cat oder less liest man Dateien.',
        term: [['p', '$ pwd'], ['o', '/home/caelum'], ['p', '$ ls'], ['o', 'caelum-daten  caelum-sammeln'], ['p', '$ cd caelum-daten && ls'], ['o', 'werkstatt_2026-11-29_10.csv']] },
      { name: 'KI', titel: 'Claude und Codex starten', knoten: ['bash', 'ki'], wege: [['ki', 'hin']],
        text: 'Im Linux startet man die KI mit claude oder codex. Beim ersten Mal zeigen sie eine Adresse zum Anmelden – die öffnet man im Windows-Browser.',
        term: [['p', '$ codex'], ['o', 'Sign in with ChatGPT → Adresse im Browser öffnen'], ['p', '$ claude'], ['ok', '✓ angemeldet · bereit']] },
      { name: 'Von aussen', titel: 'Windows fragt das Linux', knoten: ['ps', 'browser', 'dienste'], wege: [['browser', 'hin'], ['dienste', 'her']],
        text: 'Windows muss nicht hinein, um Daten zu bekommen: Die Dienste im Linux antworten auf 127.0.0.1. Ein einzelner Befehl geht auch mit wsl -d … -- befehl.',
        term: [['p', 'PS> curl.exe http://127.0.0.1:8470/api/werte.json'], ['o', '{"werte":{…}}'], ['p', 'PS> wsl -d Caelum-Linux -- uptime'], ['o', ' 10:02:11 up 2:14']] },
      { name: 'Hinaus', titel: 'exit führt zurück', knoten: ['bash', 'ps'], wege: [['bash', 'hin'], ['ps', 'her']],
        text: 'exit verlässt das Linux, die Eingabezeile zeigt wieder PS. Das Linux und seine Dienste laufen im Hintergrund weiter.',
        term: [['p', '$ exit'], ['ok', 'PS C:\\Users\\team>']] },
      { name: 'Stoppen', titel: 'Linux anhalten', knoten: ['ps', 'wslexe', 'dienste'], wege: [['wslexe', 'hin']],
        text: 'wsl --terminate hält ein Linux an, wsl --shutdown alle. Danach startet es beim nächsten Aufruf neu – Dateien bleiben erhalten.',
        term: [['p', 'PS> wsl --terminate Caelum-Linux'], ['ok', 'Der Vorgang wurde erfolgreich beendet.']] }
    ]
  };
  // ---- Schreibsprache und Basics als saubere Anleitung zum Kopieren + Tagebuch im Linux (KI-Beitrag Claude, GB-7, 29.11.2026 –
  //      Wunsch Kenny: „direkt aus Linux als Tagebuch nutzen und kopieren für Einfügen – eine saubere Anleitung“; Freigabe GB-8 offen) ----
  function P(c) { return ['ps', c]; }   // Befehl draussen (PowerShell)
  function S(c) { return ['sh', c]; }   // Befehl drinnen (bash)
  var SCHREIBSPRACHE = {
    anker: 'basics', titel: 'Schreibsprache und Basics',
    lead: 'Eine saubere Anleitung zum Kopieren: Befehl kopieren, ins Terminal einfügen, Eingabetaste. Das Tagebuch im Linux hält fest, was man getan hat.',
    alle: 'Ganze Anleitung kopieren', kopieren: 'Kopieren', kopiert: 'Kopiert', fehler: 'Bitte von Hand markieren',
    einfuegen: 'Einfügen: im Windows-Terminal mit Strg+V, im Terminal des Linux-Desktops mit Strg+Umschalt+V.',
    orte: { ps: 'Windows · PowerShell', sh: 'Linux · bash' },
    schritte: [
      { name: 'Linux öffnen', text: 'In PowerShell nachsehen, welches Linux es gibt, und hineingehen.',
        befehle: [P('wsl -l -v'), P('wsl -d Caelum-Linux --cd ~')] },
      { name: 'Umsehen', text: 'Wo bin ich, und was liegt hier?',
        befehle: [S('pwd'), S('ls -la')] },
      { name: 'Tagebuch anlegen (einmal)', text: 'Legt die Datei tagebuch.md im eigenen Ordner an, falls es sie noch nicht gibt, und den Befehl notiz für neue Einträge. Zweimal ausführen schadet nicht.',
        befehle: [S('[ -f ~/tagebuch.md ] || printf \'# Tagebuch %s\\n\\n\' "$(hostname)" > ~/tagebuch.md'),
                  S('grep -q \'^notiz()\' ~/.bashrc || echo \'notiz() { echo "- $(date "+%F %R") $*" >> ~/tagebuch.md; }\' >> ~/.bashrc; source ~/.bashrc')] },
      { name: 'Eintrag schreiben', text: 'notiz und ein kurzer Satz – Datum und Uhrzeit kommen von selbst dazu.',
        befehle: [S('notiz Linux gestartet und Dienste geprüft')] },
      { name: 'Tagebuch lesen', text: 'Alles ausgeben, nur die letzten 20 Einträge zeigen oder die Datei bearbeiten (Strg+O speichert, Strg+X beendet).',
        befehle: [S('cat ~/tagebuch.md'), S('tail -n 20 ~/tagebuch.md'), S('nano ~/tagebuch.md')] },
      { name: 'Dienste prüfen', text: 'Laufen die eigenen Dienste, und antwortet der Knoten?',
        befehle: [S('systemctl --user status'), S('curl -s http://127.0.0.1:8470/api/werte.json')] },
      { name: 'KI dazunehmen', text: 'Claude oder Codex im Terminal starten. Die KI kann das Tagebuch lesen und weiterführen.',
        befehle: [S('claude'), S('codex')] },
      { name: 'Von Windows aus lesen', text: 'Das Tagebuch lesen, ohne hineinzugehen.',
        befehle: [P('wsl -d Caelum-Linux --cd ~ -- cat tagebuch.md')] },
      // KI-Beitrag (Claude, GB-7), 30.11.2026 – Wunsch Kenny: „ssh -t …-Befehle ins Glossar für Linux“. Name linux-vm = Beispiel.
      { name: 'Linux in einer VM – per SSH', text: 'Läuft das Linux in einer virtuellen Maschine statt in WSL, geht man mit SSH hinein. „-t“ gibt Tastatur und Bildschirm mit – nötig für das sudo-Passwort, Anmeldelinks und die KI. linux-vm ist ein Beispielname aus der eigenen SSH-Konfiguration.',
        befehle: [P('ssh linux-vm'), P('ssh -t linux-vm "bash -lc claude"'), P('ssh -t linux-vm "bash -lc codex"'), P('ssh -t linux-vm "sudo apt update && sudo apt upgrade -y"')] },
      { name: 'Hinaus und anhalten', text: 'exit führt zurück nach Windows. Wer das Linux ganz anhalten will, tut das draussen.',
        befehle: [S('exit'), P('wsl --terminate Caelum-Linux')] }
    ],
    spalten: [
      ['Woran erkenne ich, wo ich bin?', [
        'PS C:\\…> heisst Windows – hier gibt es wsl.',
        'name@rechner:~$ heisst Linux – hier gibt es kein wsl.',
        'Kommt „Befehl nicht gefunden“, ist man oft einfach auf der falschen Seite.'
      ]],
      ['Gut zu wissen', [
        'Grossschreibung zählt im Linux: Datei und datei sind zwei verschiedene.',
        'Mit der Taste Tab ergänzt das Terminal Namen, mit Pfeil hoch kommt der letzte Befehl.',
        'ssh -t startet ein Programm im Linux und kehrt danach von selbst nach Windows zurück.',
        'Passwörter tippt man nur selbst – sie erscheinen beim Tippen nicht.'
      ]]
    ]
  };

  // ---- Linux auf dem Handy: Debian ohne Root, vom PC per Tailscale und SSH (KI-Beitrag Claude, GB-7, 29.11.2026 – Wunsch Kenny:
  //      „unter Labor einen kompletten Testaufbau, wie man aufs Handy verbindet, und eine Anleitung visuell“;
  //      laienverständlich überarbeitet 29.11.2026; Freigabe Kenny GB-8, 29.11.2026) ----
  var HANDY = {
    anker: 'handy-linux', titel: 'Linux auf dem Handy – vom PC aus programmieren',
    lead: 'Auf einem normalen Android-Handy läuft ein vollständiges Linux – ohne das Handy zu verändern. Man schreibt am PC, und das Programm läuft auf dem Handy. Die beiden Geräte sind über eine private, verschlüsselte Leitung verbunden.',
    aria: 'Links der PC mit PowerShell, adb und SSH, rechts das Android-Handy mit Termux, Debian und dem Linux-Desktop. In der Mitte Caelum mit Tailscale.',
    lblLinks: 'PC · WINDOWS', lblRechts: 'HANDY · ANDROID', kreis: 'Tailscale', terminal: 'PowerShell · Termux · bash',
    links: [
      { id: 'ps', t: 'PowerShell', sub: 'PS C:\\…>', c: 'var(--info)', app: true },
      { id: 'adb', t: 'adb', sub: 'Handy vom PC steuern', c: 'var(--info)' },
      { id: 'ssh', t: 'SSH', sub: 'Schlüssel statt Passwort', c: 'var(--sky)' }
    ],
    rechts: [
      { id: 'termux', t: 'Termux', sub: 'App für Befehle', c: 'var(--ok)', app: true },
      { id: 'debian', t: 'Debian', sub: 'Linux ohne Root', c: 'var(--ok)' },
      { id: 'x11', t: 'Linux-Desktop', sub: 'XFCE · Termux:X11', c: 'var(--c-vision)' }
    ],
    schritte: [
      { name: 'Termux', titel: 'Termux installieren', knoten: ['adb', 'termux'], wege: [['adb', 'hin'], ['termux', 'her']],
        text: 'Termux ist eine App, in die man Befehle tippt. Man lädt sie aus F-Droid oder von GitHub – nicht aus dem Play Store, dort ist sie veraltet. Für heutige Handys die Datei mit „apt-android-7“ wählen. Der PC kann die App per Kabel oder WLAN aufs Handy bringen (Werkzeug adb).',
        term: [['p', 'PS> adb devices'], ['o', '100.64.0.10:5555   device'], ['p', 'PS> adb install -r termux-app_…apt-android-7…arm64-v8a.apk'], ['ok', 'Success']] },
      { name: 'Debian', titel: 'Debian einrichten – ohne Root', knoten: ['termux', 'debian'], wege: [['debian', 'hin']],
        text: 'Debian ist ein bekanntes Linux. Ein Hilfsprogramm (proot-distro) legt es wie einen Ordner in Termux an – das Handy selbst wird nicht verändert. Dazu kommen die Werkzeuge zum Programmieren: C-Compiler, Python, Node und Git.',
        term: [['p', '~ $ pkg install -y proot-distro'], ['p', '~ $ proot-distro install debian'], ['p', '~ $ proot-distro login debian'], ['ok', 'root@localhost:~#']] },
      { name: 'Desktop', titel: 'Der Linux-Desktop in Termux:X11', knoten: ['debian', 'x11'], wege: [['x11', 'her']],
        text: 'Wer lieber mit Fenstern und Maus arbeitet: Die App Termux:X11 zeigt den Linux-Bildschirm (Oberfläche XFCE). Ein Befehl startet ihn, Termux bleibt dabei frei. Zwei Finger tippen ist ein Rechtsklick, die Zurück-Taste holt die Tastatur. Mit Bildschirm, Maus und Tastatur fühlt es sich fast wie ein PC an.',
        term: [['p', '~ $ ~/linux.sh'], ['ok', 'X-Server bereit · XFCE startet in Termux:X11'], ['p', '~ $']] },
      { name: 'SSH', titel: 'SSH mit Schlüssel einrichten', knoten: ['ps', 'adb', 'termux', 'ssh'], wege: [['adb', 'hin'], ['termux', 'her']],
        text: 'SSH ist eine verschlüsselte Fernverbindung für Befehle. Statt eines Passworts benutzt man einen Schlüssel: Der PC erzeugt ein Schlüsselpaar und gibt dem Handy nur den öffentlichen Teil. Danach lässt das Handy nur noch diesen PC hinein.',
        term: [['p', 'PS> ssh-keygen -t ed25519'], ['p', 'PS> adb push id_ed25519.pub /sdcard/Download/pc.pub'], ['p', '~ $ pkg install -y openssh && sshd'], ['ok', 'nur Schlüssel · Port 8022']] },
      { name: 'Tailscale', titel: 'Über Tailscale von überall', knoten: ['ssh', 'termux'], wege: [['ssh', 'hin'], ['termux', 'her']],
        text: 'Im Mobilfunknetz ist ein Handy von aussen meist nicht direkt erreichbar. Tailscale baut ein privates, verschlüsseltes Netz nur für die eigenen Geräte. So finden sich PC und Handy überall – ohne Einstellungen am Router.',
        term: [['k', '# Adresse aus der Tailscale-App (Beispiel)'], ['p', 'PS> ssh -p 8022 handy@100.64.0.10 "uname -m"'], ['ok', 'aarch64']] },
      { name: 'Programmieren', titel: 'Am PC tippen, im Handy-Linux arbeiten', knoten: ['ps', 'ssh', 'debian'], wege: [['ssh', 'hin'], ['debian', 'her']],
        text: 'Ab jetzt reicht am PC ein einziger Befehl, und man ist im Linux auf dem Handy. Mit exit ist man wieder in Windows. Einzige Bedingung: Termux bleibt auf dem Handy geöffnet. Auch VS Code kann sich so mit dem Handy verbinden.',
        term: [['p', 'PS> ssh handy-linux'], ['ok', 'root@localhost:~#'], ['p', '# python3 --version; gcc --version | head -1'], ['o', 'Python 3.13 · gcc 14.2'], ['p', '# exit'], ['ok', 'PS C:\\Users\\team>']] }
    ]
  };
  function D(c) { return ['deb', c]; }  // Befehl im Debian auf dem Handy
  var HANDY_ANLEITUNG = {
    anker: 'handy-anleitung', titel: 'Handy-Linux Schritt für Schritt',
    lead: 'Jeder Befehl hat einen Knopf zum Kopieren. Das Zeichen davor zeigt, wo man ihn einfügt: „$“ am Handy in der App Termux, „PS>“ am PC in PowerShell, „#“ im Linux auf dem Handy. Einfach von oben nach unten vorgehen.',
    alle: 'Ganze Anleitung kopieren', kopieren: 'Kopieren', kopiert: 'Kopiert', fehler: 'Bitte von Hand markieren',
    einfuegen: 'Einfügen: in Termux lange auf den Bildschirm tippen und „Paste“ wählen, in PowerShell mit Strg+V oder Rechtsklick. Danach Enter drücken.',
    orte: { ps: 'Windows · PowerShell', sh: 'Handy · Termux', deb: 'Linux · bash' },
    schritte: [
      { name: 'Termux vorbereiten', text: 'Termux auf den neuesten Stand bringen und erlauben, dass es den Download-Ordner lesen darf (am Handy „Zulassen“ tippen).',
        befehle: [S('pkg update && pkg upgrade -y'), S('termux-setup-storage')] },
      { name: 'Debian und Werkzeuge', text: 'Das Linux (Debian) anlegen und die Werkzeuge zum Programmieren dazuholen. Das dauert 5 bis 15 Minuten – Termux dabei offen lassen.',
        befehle: [S('pkg install -y proot-distro && proot-distro install debian'),
                  S('proot-distro login debian -- bash -c "apt update && apt install -y build-essential python3 nodejs git"')] },
      { name: 'SSH-Server in Termux', text: 'Den Empfänger für die Fernverbindung (SSH) einschalten. Er wartet auf Port 8022 – das ist so etwas wie eine Türnummer.',
        befehle: [S('pkg install -y openssh && sshd')] },
      { name: 'Schlüssel vom PC', text: 'Am PC einen Schlüssel erzeugen (Fragen einfach mit Enter bestätigen) und den öffentlichen Teil aufs Handy kopieren. Dafür ist das Handy per Kabel oder „Kabelloses Debugging“ mit dem PC verbunden.',
        befehle: [P('ssh-keygen -t ed25519'), P('adb push $env:USERPROFILE\\.ssh\\id_ed25519.pub /sdcard/Download/pc.pub')] },
      { name: 'Schlüssel übernehmen, Passwort aus', text: 'Den Schlüssel am Handy eintragen und die Anmeldung mit Passwort abschalten. Ab jetzt kommt nur noch dieser PC hinein.',
        befehle: [S('mkdir -p ~/.ssh && cat ~/storage/downloads/pc.pub >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys'),
                  S('echo "PasswordAuthentication no" >> $PREFIX/etc/ssh/sshd_config && pkill sshd; sshd')] },
      { name: 'Verbinden', text: 'Die Adresse des Handys steht in der Tailscale-App (beginnt mit 100.). Im Befehl die Beispieladresse 100.64.0.10 durch die eigene ersetzen. Danach genügt „ssh handy-linux“.',
        befehle: [P('Add-Content $env:USERPROFILE\\.ssh\\config "`nHost handy-linux`n  HostName 100.64.0.10`n  Port 8022`n  RequestTTY yes`n  RemoteCommand proot-distro login debian"'),
                  P('ssh handy-linux')] },
      { name: 'Im Handy-Linux arbeiten', text: 'Kurz prüfen, ob alles da ist. Mit exit geht es zurück zu Windows.',
        befehle: [D('uname -m; python3 --version; gcc --version | head -1; node --version'), D('exit')] }
    ],
    spalten: [
      ['Was ist was?', [
        'Termux – App für Befehle auf dem Handy.',
        'Debian – das Linux, das darin läuft.',
        'PowerShell – das Befehlsfenster von Windows.',
        'SSH – verschlüsselte Fernverbindung für Befehle.',
        'Tailscale – privates Netz nur für die eigenen Geräte.',
        'adb – Werkzeug, mit dem der PC das Handy steuert.'
      ]],
      ['Woran erkenne ich, wo ich bin?', [
        'PS C:\\…> heisst Windows.',
        '~ $ heisst Termux auf dem Handy.',
        'root@localhost:~# heisst Debian auf dem Handy.'
      ]],
      ['Gut zu wissen', [
        'Termux muss offen bleiben, sonst ist die Verbindung weg.',
        'Nach der Einrichtung „Kabelloses Debugging“ in den Entwickleroptionen wieder ausschalten.',
        'Das Handy muss nicht „gerootet“ oder entsperrt werden – Garantie und Sicherheitsfunktionen bleiben erhalten.'
      ]]
    ]
  };

  // ---- Linux-Desktop per RDP: Ubuntu in der VM, bedient mit Windows-Remotedesktop, nur über Tailscale
  //      (KI-Beitrag Claude, GB-7, 03.12.2026 – Wunsch Kenny: „diese Anleitung RDP und Schritte auch auf Linux caelum.one eintragen“;
  //      am eigenen Aufbau erprobt (Caelum Desk Schritt 1); Freigabe Kenny GB-8) ----
  var GRD = '/var/lib/gnome-remote-desktop/';
  var RDP_ANLEITUNG = {
    anker: 'rdp-anleitung', titel: 'Linux-Desktop per Fernzugriff (RDP)',
    lead: 'Ein Ubuntu in einer virtuellen Maschine lässt sich vom Windows-PC oder vom Handy aus mit Maus und Tastatur bedienen – über Remotedesktop (RDP), das in Windows schon eingebaut ist. Erreichbar ist es nur über das private Tailscale-Netz.',
    alle: 'Ganze Anleitung kopieren', kopieren: 'Kopieren', kopiert: 'Kopiert', fehler: 'Bitte von Hand markieren',
    einfuegen: 'Befehle mit „$“ gehören ins Terminal des Linux, Befehle mit „PS>“ in PowerShell am Windows-PC. Im Linux-Terminal fügt man mit Strg+Umschalt+V ein, in PowerShell mit Strg+V. Danach Enter drücken.',
    orte: { ps: 'Windows · PowerShell', sh: 'Linux · Terminal' },
    schritte: [
      { name: 'Zustand prüfen', text: 'Im Linux nachsehen, ob die Oberfläche Wayland nutzt und ob der Fernzugriff schon an ist. Ab Ubuntu 24.04 ist GNOME Remote Desktop dabei – xrdp braucht man nicht, es läuft unter Wayland nicht.',
        befehle: [S('echo $XDG_SESSION_TYPE'), S('sudo grdctl --system status')] },
      { name: 'Zertifikat erzeugen', text: 'RDP verschlüsselt die Verbindung. Dafür braucht der Dienst ein eigenes Zertifikat – der erste Befehl erzeugt es für 10 Jahre, die beiden anderen melden es dem Dienst.',
        befehle: [S('sudo -u gnome-remote-desktop openssl req -new -newkey rsa:3072 -days 3650 -nodes -x509 -subj "/CN=mein-linux" -keyout ' + GRD + 'rdp-tls.key -out ' + GRD + 'rdp-tls.crt'),
                  S('sudo grdctl --system rdp set-tls-key ' + GRD + 'rdp-tls.key'), S('sudo grdctl --system rdp set-tls-cert ' + GRD + 'rdp-tls.crt')] },
      { name: 'Zugang festlegen', text: 'Einen eigenen Namen und ein eigenes Passwort nur für RDP wählen. Das Passwort fragt das Programm verdeckt ab, es landet in keiner Datei. Am besten gleich im Passwort-Tresor ablegen.',
        befehle: [S('sudo grdctl --system rdp set-credentials mein-name')] },
      { name: 'Firewall: nur über Tailscale', text: 'Port 3389 ist die Tür für RDP. Sie soll nur im privaten Tailscale-Netz offen sein, nicht im Heim- oder Firmennetz. SSH bleibt erlaubt, damit man sich nicht selbst aussperrt.',
        befehle: [S('sudo ufw allow 22/tcp'), S('sudo ufw allow in on tailscale0 to any port 3389 proto tcp'), S('sudo ufw deny 3389/tcp'), S('sudo ufw enable')] },
      { name: 'Fernzugriff einschalten', text: 'Den Dienst einschalten und so einrichten, dass er nach jedem Neustart von selbst läuft. Der letzte Befehl zeigt den Stand.',
        befehle: [S('sudo grdctl --system rdp enable'), S('sudo systemctl enable --now gnome-remote-desktop'), S('sudo grdctl --system status')] },
      { name: 'Bildschirm bleibt an', text: 'Damit der Desktop nicht schwarz wird oder sich sperrt: Leerlauf, Sperre und Ruhezustand ausschalten.',
        befehle: [S('gsettings set org.gnome.desktop.session idle-delay 0'), S('gsettings set org.gnome.desktop.screensaver lock-enabled false'),
                  S("gsettings set org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type 'nothing'")] },
      { name: 'Vom PC verbinden', text: 'Die Adresse des Linux steht in der Tailscale-App (beginnt mit 100.). Im Befehl die Beispieladresse durch die eigene ersetzen. Zuerst erscheint die Anmeldung von GNOME, danach der Desktop.',
        befehle: [P('mstsc /v:100.64.0.20')] },
      { name: 'Vom Handy verbinden', text: 'Auf dem Handy die App „Windows App“ von Microsoft installieren, Tailscale einschalten und dieselbe Adresse mit Name und Passwort aus Schritt 3 eintragen.',
        befehle: [] }
    ],
    spalten: [
      ['Was ist was?', [
        'RDP – Remotedesktop, in Windows eingebaut.',
        'GNOME Remote Desktop – der RDP-Dienst von Ubuntu.',
        'grdctl – der Befehl, mit dem man ihn einstellt.',
        'ufw – die Firewall von Ubuntu.',
        'Tailscale – privates Netz nur für die eigenen Geräte.'
      ]],
      ['Woran erkenne ich, wo ich bin?', [
        'PS C:\\…> heisst Windows.',
        'name@rechner:~$ heisst Linux.'
      ]],
      ['Gut zu wissen', [
        'xrdp funktioniert unter Wayland nicht – GNOME Remote Desktop schon.',
        'Passwörter tippt man nur selbst – sie erscheinen beim Tippen nicht.',
        'Ist Port 3389 nur über Tailscale offen, kommt aus dem Heimnetz niemand an den Desktop.'
      ]]
    ]
  };

  // ---- Linux-Desktop in WSL: WSLg-Fenster, Xfce im Browser (KasmVNC) und per Remotedesktop (xrdp), USB-Board an Linux
  //      (KI-Beitrag Claude, GB-7, 03.12.2026 – Wunsch Kenny: „was die Befehle nautilus und die wichtigsten Befehle anzeigen …
  //      animiert, um zu verstehen, was Xfce und xrdp sind und aussehen“; erprobt mit Ubuntu 24.04 in WSL 2; Freigabe Kenny GB-8) ----
  // ---- Adressen und Ports, so wie bei uns (Wunsch Kenny 04.12.2026: „unsere Ports als Beispiel, per Remote oder Browser,
  //      Klick auf den Portnamen“). Nur localhost/127.0.0.1 – von aussen nicht erreichbar. KI-Beitrag Claude (GB-7), Freigabe Kenny (GB-8) ----
  var PORTS = {
    titel: 'Adressen und Ports – so bei uns',
    text: 'Unser Caelum-Linux als Beispiel. Alles hört nur auf 127.0.0.1 (localhost) – erreichbar nur vom eigenen PC. Ein Klick auf den Namen öffnet den Zugang, wenn er bei dir genauso läuft.',
    kopf: ['Zugang', 'Adresse', 'Was passiert'],
    zeilen: [
      { name: 'KasmVNC · Browser', adresse: 'http://localhost:8445', href: 'http://localhost:8445/', neu: true,
        hinweis: 'Öffnet den Xfce-Desktop in einem neuen Tab. Standard von KasmVNC wäre 8444.' },
      { name: 'xrdp · Remotedesktop', adresse: 'localhost:3390', href: '/assets/caelum-linux.rdp', laden: 'caelum-linux.rdp',
        hinweis: 'Lädt eine .rdp-Datei – öffnen startet den Remotedesktop, dort Session „Xorg“ wählen.' },
      { name: 'CaelumFlash Live', adresse: 'http://127.0.0.1:8735', href: 'http://127.0.0.1:8735/', neu: true,
        hinweis: 'Live-Zentrale fürs Board: Zustand, Meldungen, Sichern, Flashen.', mehr: ['Theorie ansehen', '/labor/mikrocomputer/#live'] },
      { name: 'Windows-Remotedesktop', adresse: 'localhost:3389',
        hinweis: 'Gehört Windows selbst – darum bekommt xrdp 3390.' },
      { name: 'IP-Adresse', adresse: '127.0.0.1',
        hinweis: 'Heisst localhost: der eigene PC, von aussen nicht erreichbar.' }
    ]
  };
  function portTafel(ort) {
    var box = el('div', 'port-tafel');
    box.appendChild(el('h4', null, PORTS.titel)); box.appendChild(el('p', null, PORTS.text));
    var tab = el('table'), kopf = el('tr');
    PORTS.kopf.forEach(function (k) { kopf.appendChild(el('th', null, k)); });
    var thead = el('thead'); thead.appendChild(kopf); tab.appendChild(thead);
    var tb = el('tbody');
    PORTS.zeilen.forEach(function (z) {
      var tr0 = el('tr'), td = el('td');
      if (z.href) {
        var a = el('a', null, z.name); a.href = z.href;
        if (z.neu) { a.target = '_blank'; a.rel = 'noopener'; }
        if (z.laden) a.setAttribute('download', z.laden);
        td.appendChild(a);
      } else td.appendChild(el('span', null, z.name));
      tr0.appendChild(td);
      var tdA = el('td'), code = el('code', null, z.adresse); code.setAttribute('translate', 'no'); tdA.appendChild(code); tr0.appendChild(tdA);
      var tdH = el('td', null, z.hinweis);
      if (z.mehr) { var m = el('a', null, z.mehr[0]); m.href = z.mehr[1]; tdH.appendChild(document.createTextNode(' ')); tdH.appendChild(m); }
      tr0.appendChild(tdH); tb.appendChild(tr0);
    });
    tab.appendChild(tb); box.appendChild(tab); ort.appendChild(box);
    if (window.CaelumZugaenge) ort.appendChild(window.CaelumZugaenge.leiste());   // Standard „Linux-Zugänge“ (linux-zugaenge.js, 04.12.2026)
  }

  var WSL_DESKTOP = {
    ports: true, anker: 'linux-desktop-wsl', titel: 'Linux-Desktop in WSL – drei Wege zum Bild',
    lead: 'Ein Ubuntu läuft in WSL direkt im Windows-PC. Seine Programme zeigen sich auf drei Arten: als einzelne Fenster in Windows, als ganzer Desktop im Browser oder im Remotedesktop von Windows. Über USB erreicht es auch kleine Rechner wie Mikrocontroller.',
    aria: 'Links Windows mit WSLg-Fenstern, Browser und Remotedesktop, rechts Linux mit Programmen, dem Xfce-Desktop und einem USB-Board. In der Mitte Caelum mit WSL 2 und localhost.',
    lblLinks: 'PC · WINDOWS', lblRechts: 'LINUX · WSL', kreis: 'WSL 2 · localhost', terminal: 'PowerShell · Linux-Terminal',
    links: [
      { id: 'fenster', t: 'WSLg', sub: 'einzelne Fenster', c: 'var(--info)' },
      { id: 'browser', t: 'Browser', sub: 'KasmVNC', c: 'var(--sky)' },
      { id: 'mstsc', t: 'Remotedesktop', sub: 'mstsc · RDP', c: 'var(--c-pandora)', app: true }
    ],
    rechts: [
      { id: 'apps', t: 'Programme', sub: 'nautilus · gedit', c: 'var(--ok)' },
      { id: 'xfce', t: 'Xfce', sub: 'ganzer Desktop', c: 'var(--ok)', app: true },
      { id: 'board', t: 'USB-Board', sub: 'usbipd · ttyUSB0', c: 'var(--c-vision)' }
    ],
    schritte: [
      { name: 'Wo bin ich?', titel: 'Zwei Konsolen, zwei Welten', knoten: ['apps'], wege: [],
        text: 'PS C:\\…> ist PowerShell in Windows, name@rechner:~$ ist Linux. Mit „wsl“ geht man hinein, mit „exit“ wieder hinaus. Linux-Befehle wie sudo apt gehören nur ins Linux.',
        term: [['p', 'PS> wsl'], ['o', 'name@rechner:~$ exit'], ['k', '# PS> sudo apt … → das ist das sudo von Windows, nicht von Linux']] },
      { name: 'Einzelne Fenster', titel: 'WSLg: Linux-Programme als Windows-Fenster', knoten: ['apps', 'fenster'], wege: [['apps', 'hin'], ['fenster', 'her']],
        text: 'WSLg ist in WSL schon eingebaut. Jedes grafische Linux-Programm erscheint als normales Fenster mit eigenem Symbol in der Taskleiste – ohne Desktop drumherum.',
        term: [['p', '$ nautilus &'], ['ok', '✓ Dateimanager öffnet sich als Windows-Fenster'], ['p', '$ gedit notiz.txt &']] },
      { name: 'Im Browser', titel: 'KasmVNC: der ganze Desktop im Browser-Tab', knoten: ['xfce', 'browser'], wege: [['xfce', 'hin'], ['browser', 'her']],
        text: 'KasmVNC zeigt den Xfce-Desktop in einem Browser-Tab. Er läuft weiter, auch wenn der Tab zu ist – beim nächsten Öffnen ist alles noch da.',
        term: [['k', '# Browser → http://localhost:8445'], ['o', 'Anmeldung: Linux-Name · KasmVNC-Passwort'], ['ok', '✓ Xfce-Desktop im Tab']] },
      { name: 'Remotedesktop', titel: 'xrdp: der Desktop im Remotedesktop von Windows', knoten: ['xfce', 'mstsc'], wege: [['xfce', 'hin'], ['mstsc', 'her']],
        text: 'xrdp spricht RDP – die Sprache des Remotedesktops, der in Windows eingebaut ist. Port 3390 statt 3389, denn 3389 gehört schon Windows.',
        term: [['p', 'PS> mstsc /v:localhost:3390'], ['o', 'xrdp-Anmeldung · Session: Xorg'], ['ok', '✓ eigene Xfce-Sitzung im Fenster']] },
      { name: 'Beide zugleich', titel: 'Zwei Desktops, ein Benutzer', knoten: ['xfce', 'browser', 'mstsc'], wege: [['browser', 'her'], ['mstsc', 'her']],
        text: 'Läuft schon ein Xfce im Browser, bleibt die xrdp-Sitzung schwarz: Xfce findet die alte Leiste und startet keine neue. Ein eigener D-Bus für xrdp trennt die beiden.',
        term: [['k', '# xfce4-panel: There is already a running instance'], ['p', '$ exec dbus-run-session -- startxfce4'], ['ok', '✓ Browser und Remotedesktop nebeneinander']] },
      { name: 'USB-Board', titel: 'Mikrocontroller direkt aus Linux', knoten: ['board'], wege: [['board', 'hin']],
        text: 'usbipd reicht ein USB-Gerät von Windows an Linux weiter. Dort erscheint das Board als /dev/ttyUSB0 – bereit zum Lesen und Flashen.',
        term: [['p', 'PS> usbipd attach --wsl --busid 2-3'], ['p', '$ ls /dev/ttyUSB*'], ['ok', '/dev/ttyUSB0']] }
    ]
  };

  // ---- Wichtige WSL-Befehle und KasmVNC im Browser (KI-Beitrag Claude, GB-7, 03.12.2026 – Wunsch Kenny: „wichtige WSL-Befehle
  //      wie nautilus visuell; KasmVNC animiert zeigen, wie man im Webbrowser dazu stösst, inkl. Port-Adresse und Passwort-Reset“).
  //      Port 8444 = Standard von KasmVNC; bei uns 8445 (Kenny 04.12.2026), der eigene steht in ~/.vnc/kasmvnc.yaml. Freigabe Kenny GB-8 ----
  var WSL_BEFEHLE = {
    anker: 'wsl-befehle', titel: 'Wichtige WSL-Befehle – sehen, was passiert',
    lead: 'Die Befehle für jeden Tag: hinein ins Linux, Programme mit Fenster öffnen, Dateien zwischen Windows und Linux teilen und WSL neu starten. Jeder Schritt zeigt, wo der Befehl hingehört und was danach erscheint.',
    aria: 'Links Windows mit PowerShell, Explorer und Neustart, rechts Linux mit Dateimanager, Editor und Paketen. In der Mitte Caelum mit WSL 2.',
    lblLinks: 'PC · WINDOWS', lblRechts: 'LINUX · WSL', kreis: 'WSL 2', terminal: 'PowerShell · Linux-Terminal',
    links: [
      { id: 'ps', t: 'PowerShell', sub: 'wsl · wsl -l -v', c: 'var(--c-pandora)', app: true },
      { id: 'explorer', t: 'Explorer', sub: '\\\\wsl.localhost', c: 'var(--info)' },
      { id: 'neu', t: 'Neustart', sub: 'wsl --shutdown', c: 'var(--sky)' }
    ],
    rechts: [
      { id: 'nautilus', t: 'Dateimanager', sub: 'nautilus', c: 'var(--ok)', app: true },
      { id: 'editor', t: 'Editor · Bilder', sub: 'gedit · xdg-open', c: 'var(--ok)' },
      { id: 'apt', t: 'Pakete', sub: 'apt install', c: 'var(--c-vision)' }
    ],
    schritte: [
      { name: 'Hinein', titel: 'Ins Linux und wieder hinaus', knoten: ['ps'], wege: [['ps', 'hin']],
        text: '„wsl“ öffnet das Standard-Linux, „-d“ wählt ein bestimmtes, „-u root“ kommt als Administrator hinein. „exit“ führt zurück nach Windows.',
        term: [['p', 'PS> wsl -l -v'], ['o', '  NAME      STATE     VERSION'], ['o', '* Ubuntu    Running   2'], ['p', 'PS> wsl -d Ubuntu -u root'], ['o', 'root@rechner:~# exit']] },
      { name: 'Dateimanager', titel: 'nautilus – Ordner mit Fenster', knoten: ['nautilus', 'ps'], wege: [['nautilus', 'hin'], ['ps', 'her']],
        text: 'nautilus öffnet einen Ordner als Fenster unter Windows. Der Punkt heisst „hier“, ~ ist der eigene Linux-Ordner. Das & lässt das Terminal frei.',
        term: [['p', '$ nautilus . &'], ['p', '$ nautilus ~/Projekte &'], ['ok', '✓ Dateimanager-Fenster in der Windows-Taskleiste']] },
      { name: 'Texte und Bilder', titel: 'gedit und xdg-open', knoten: ['editor', 'ps'], wege: [['editor', 'hin'], ['ps', 'her']],
        text: 'gedit bearbeitet Texte mit Fenster. xdg-open öffnet jede Datei mit dem passenden Linux-Programm – Bild, PDF oder Webseite.',
        term: [['p', '$ gedit notiz.txt &'], ['p', '$ xdg-open bild.png'], ['ok', '✓ beide als eigene Fenster']] },
      { name: 'Programme', titel: 'Neue Programme mit apt', knoten: ['apt', 'editor'], wege: [['apt', 'hin']],
        text: 'apt installiert Programme aus den Ubuntu-Quellen. Danach stehen sie auch im Windows-Startmenü unter dem Namen des Linux.',
        term: [['p', '$ apt search gimp'], ['p', '$ sudo apt install -y gimp'], ['p', '$ gimp &'], ['ok', '✓ Startmenü › Ubuntu › GIMP']] },
      { name: 'Dateien teilen', titel: 'Windows sieht Linux, Linux sieht Windows', knoten: ['explorer', 'nautilus'], wege: [['explorer', 'hin'], ['nautilus', 'her']],
        text: 'Im Linux liegt Laufwerk C: unter /mnt/c. Im Windows-Explorer liegt Linux unter \\\\wsl.localhost. So wandern Dateien in beide Richtungen.',
        term: [['p', '$ cd /mnt/c/Users'], ['p', 'PS> explorer.exe \\\\wsl.localhost\\Ubuntu\\home'], ['ok', '✓ Explorer zeigt den Linux-Ordner']] },
      { name: 'Neu starten', titel: 'Hängt etwas? WSL neu starten', knoten: ['neu'], wege: [['neu', 'hin']],
        text: 'wsl --shutdown hält alle Linux an, --terminate nur eines. Beim nächsten „wsl“ startet alles frisch – Fenster und Desktop inklusive.',
        term: [['p', 'PS> wsl --shutdown'], ['p', 'PS> wsl --terminate Ubuntu'], ['ok', '✓ beim nächsten wsl frisch gestartet']] }
    ]
  };

  var KASM = {
    ports: true, anker: 'kasmvnc-browser', titel: 'KasmVNC – der Linux-Desktop im Browser',
    lead: 'Mit KasmVNC öffnet man den ganzen Xfce-Desktop in einem Browser-Tab, ohne Zusatzprogramm. So findet man Adresse und Port, meldet sich an und setzt ein vergessenes Passwort zurück.',
    aria: 'Links der Browser mit Adresse, Anmeldung und Desktop-Tab, rechts Linux mit dem KasmVNC-Dienst, der Einstellungsdatei und der Passwort-Datei. In der Mitte Caelum mit localhost.',
    lblLinks: 'PC · BROWSER', lblRechts: 'LINUX · KASMVNC', kreis: '127.0.0.1 · 8445', terminal: 'Linux-Terminal · KasmVNC',
    links: [
      { id: 'adresse', t: 'Adresse', sub: 'localhost:8445', c: 'var(--sky)' },
      { id: 'anmeldung', t: 'Anmeldung', sub: 'Name · Passwort', c: '#E8C547' },
      { id: 'tab', t: 'Desktop-Tab', sub: 'Xfce im Browser', c: 'var(--info)', app: true }
    ],
    rechts: [
      { id: 'dienst', t: 'KasmVNC', sub: 'Dienst · Xvnc', c: 'var(--ok)', app: true },
      { id: 'yaml', t: 'kasmvnc.yaml', sub: 'Port · Einstellungen', c: 'var(--ok)' },
      { id: 'pw', t: '.kasmpasswd', sub: 'Benutzer · Passwort', c: 'var(--c-vision)' }
    ],
    schritte: [
      { name: 'Läuft er?', titel: 'Der KasmVNC-Dienst läuft im Linux', knoten: ['dienst'], wege: [],
        text: 'KasmVNC startet mit dem Linux als Dienst und hält den Desktop bereit – auch wenn gerade kein Browser zusieht.',
        term: [['p', '$ systemctl --user status kasmvnc'], ['ok', '● kasmvnc.service – active (running)'], ['p', '$ vncserver -list'], ['o', ':1   Xvnc läuft']] },
      { name: 'Port finden', titel: 'Welche Adresse, welcher Port?', knoten: ['yaml', 'adresse'], wege: [['yaml', 'hin'], ['adresse', 'her']],
        text: 'Der Port steht in der Einstellungsdatei. Standard ist 8444, bei uns 8445. Mit require_ssl: false reicht http statt https. Erreichbar ist er nur vom eigenen PC (127.0.0.1).',
        term: [['p', '$ grep -A3 network ~/.vnc/kasmvnc.yaml'], ['o', '  interface: 127.0.0.1'], ['o', '  websocket_port: 8445'], ['o', '  require_ssl: false'], ['ok', '→ http://localhost:8445']] },
      { name: 'Browser öffnen', titel: 'Adresse in den Browser tippen', knoten: ['adresse', 'dienst'], wege: [['adresse', 'hin'], ['dienst', 'her']],
        text: 'In Edge, Chrome oder Firefox die Adresse eingeben – bei uns http://localhost:8445, ohne Warnung. Bei https mit eigenem Zertifikat warnt der Browser einmal – „Weiter zu localhost“ ist hier in Ordnung, die Verbindung bleibt im eigenen PC.',
        term: [['k', '# Browser-Adresszeile'], ['p', 'http://localhost:8445'], ['k', '# nur bei https: Erweitert › Weiter zu localhost']] },
      { name: 'Anmelden', titel: 'Name und KasmVNC-Passwort', knoten: ['anmeldung', 'pw'], wege: [['anmeldung', 'hin'], ['pw', 'her']],
        text: 'Der Browser fragt nach Name und Passwort. Gemeint ist das KasmVNC-Passwort aus ~/.kasmpasswd – nicht das Linux-Passwort.',
        term: [['k', '# Anmeldefenster im Browser'], ['o', 'Benutzername: mein-name'], ['o', 'Passwort:     ••••••••'], ['ok', '✓ angemeldet']] },
      { name: 'Desktop', titel: 'Der Xfce-Desktop im Tab', knoten: ['tab', 'dienst'], wege: [['dienst', 'hin'], ['tab', 'her']],
        text: 'Der ganze Desktop erscheint im Tab: Leiste, Menü, Fenster. Die Seitenleiste von KasmVNC bietet Vollbild und Zwischenablage. Tab zu – der Desktop läuft weiter.',
        term: [['ok', '✓ Xfce im Browser-Tab'], ['p', '$ nautilus &'], ['o', '→ öffnet sich im Browser-Desktop']] },
      { name: 'Passwort vergessen', titel: 'Passwort zurücksetzen', knoten: ['pw', 'dienst'], wege: [['pw', 'hin'], ['dienst', 'her']],
        text: 'Passwort vergessen? Im Linux-Terminal neu setzen – „-w“ heisst: darf bedienen, nicht nur zusehen. Danach den Dienst neu starten und im Browser neu anmelden.',
        term: [['p', '$ vncpasswd -u mein-name -w'], ['o', 'Password: ••••••••'], ['o', 'Verify:   ••••••••'], ['p', '$ systemctl --user restart kasmvnc'], ['ok', '✓ neues Passwort gilt']] }
    ]
  };

  var WSL_ANLEITUNG = {
    ports: true, anker: 'wsl-desktop-anleitung', titel: 'Anleitung: Linux-Desktop in WSL einrichten',
    lead: 'Schritt für Schritt, erprobt mit Ubuntu 24.04 in WSL 2: einzelne Fenster mit WSLg, dann Xfce mit xrdp für den Remotedesktop – auch neben einem Desktop im Browser (KasmVNC).',
    alle: 'Ganze Anleitung kopieren', kopieren: 'Kopieren', kopiert: 'Kopiert', fehler: 'Bitte von Hand markieren',
    einfuegen: 'Befehle mit „$“ gehören ins Terminal des Linux, Befehle mit „PS>“ in PowerShell am Windows-PC. Im Linux-Terminal fügt man mit Strg+Umschalt+V ein, in PowerShell mit Strg+V. Danach Enter drücken.',
    orte: { ps: 'Windows · PowerShell', sh: 'Linux · Terminal' },
    bild: { src: '/assets/linux-xfce-desktop.jpg', breite: 1200, hoehe: 750,
      alt: 'Der Xfce-Desktop: oben die Leiste mit Menü und Uhr, unten ein Dock mit Terminal, Dateimanager und Browser.',
      text: 'So sieht Xfce aus – hier in einer xrdp-Sitzung.' },
    schritte: [
      { name: 'WSLg prüfen', text: 'In PowerShell die WSL-Version zeigen lassen. Steht dort eine WSLg-Version, sind grafische Fenster schon möglich. Im Linux zeigt DISPLAY dann :0.',
        befehle: [P('wsl --version'), S('echo $DISPLAY')] },
      { name: 'sudo freischalten', text: '„Sudo ist auf diesem Computer deaktiviert“ heisst: Der Befehl lief in PowerShell. „not in the sudoers file“ heisst: Der Linux-Name hat keine Adminrechte. Das behebt man einmal als root von PowerShell aus.',
        befehle: [P('wsl -u root -- usermod -aG sudo mein-name'), P('wsl -u root -- passwd mein-name')] },
      { name: 'Fenster-Programme', text: 'Ein paar grafische Programme installieren und starten. Das „&“ am Ende hält das Terminal frei.',
        befehle: [S('sudo apt update'), S('sudo apt install -y x11-apps nautilus gedit'), S('xeyes'), S('nautilus &')] },
      { name: 'Xfce und xrdp', text: 'Xfce ist ein leichter, schneller Desktop. xrdp macht ihn über den Remotedesktop von Windows erreichbar. WSL braucht dafür systemd: In /etc/wsl.conf steht unter [boot] systemd=true.',
        befehle: [S('sudo apt install -y xfce4 xfce4-terminal xrdp dbus-x11'), S('grep systemd /etc/wsl.conf')] },
      { name: 'Eigener Port, nur lokal', text: 'Port 3389 gehört schon dem Remotedesktop von Windows. xrdp bekommt 3390 und hört nur auf 127.0.0.1 – erreichbar nur vom eigenen PC. Nur die erste port-Zeile ändern, die anderen gehören zu den Sitzungsarten.',
        befehle: [S("sudo sed -i '0,/^port=/s|^port=.*|port=tcp://127.0.0.1:3390|' /etc/xrdp/xrdp.ini"), S("grep -n '^port=' /etc/xrdp/xrdp.ini")] },
      { name: 'Xfce als Sitzung', text: 'Diese Startdatei öffnet Xfce mit eigenem D-Bus und eigenem Laufzeitordner. So stört sie keinen anderen Desktop desselben Benutzers – sonst bleibt das Bild schwarz.',
        befehle: [S("sudo tee /etc/xrdp/startwm.sh >/dev/null <<'EOF'\n#!/bin/sh\nunset WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS SESSION_MANAGER\nexport XDG_RUNTIME_DIR=\"/tmp/xrdp-run-$(id -u)\"\nmkdir -p \"$XDG_RUNTIME_DIR\" && chmod 700 \"$XDG_RUNTIME_DIR\"\n. /etc/profile\nexec dbus-run-session -- startxfce4\nEOF")] },
      { name: 'Schreibrecht für X', text: 'WSLg hängt den Ordner /tmp/.X11-unix schreibgeschützt ein. xrdp braucht dort einen eigenen Bildschirm – diese Ergänzung schaltet vor jedem Start das Schreibrecht frei.',
        befehle: [S('sudo mkdir -p /etc/systemd/system/xrdp-sesman.service.d'),
                  S("printf '[Service]\\nExecStartPre=-/bin/mount -o remount,rw /tmp/.X11-unix\\n' | sudo tee /etc/systemd/system/xrdp-sesman.service.d/x11.conf"),
                  S('sudo systemctl daemon-reload'), S('sudo systemctl enable --now xrdp'), S('sudo systemctl restart xrdp-sesman xrdp')] },
      { name: 'Verbinden', text: 'Remotedesktop öffnen, bei Session „Xorg“ wählen und mit Linux-Name und Passwort anmelden. Strg+Alt+Pause schaltet das Vollbild um.',
        befehle: [P('mstsc /v:localhost:3390')] },
      { name: 'Desktop im Browser', text: 'Ist KasmVNC eingerichtet, öffnet man den Desktop im Browser. Den Port nennt die Einstellungsdatei. Das Passwort setzt man einmal selbst – mit -w darf man auch bedienen, nicht nur zusehen.',
        befehle: [S('grep websocket_port ~/.vnc/kasmvnc.yaml'), S('vncpasswd -u mein-name -w'), S('systemctl --user restart kasmvnc')] },
      { name: 'Board an Linux', text: 'In PowerShell als Administrator das Board einmal freigeben, danach an Linux anhängen. Die Bus-Nummer zeigt usbipd list.',
        befehle: [P('usbipd list'), P('usbipd bind --busid 2-3'), P('usbipd attach --wsl --busid 2-3'), S('ls -l /dev/ttyUSB*')] }
    ],
    spalten: [
      ['Was ist was?', [
        'WSL – Linux direkt im Windows-PC.',
        'WSLg – zeigt Linux-Programme als Windows-Fenster.',
        'Xfce – ein leichter Linux-Desktop mit Leiste und Menü.',
        'xrdp – bringt den Desktop in den Remotedesktop von Windows.',
        'KasmVNC – bringt den Desktop in den Browser.',
        'usbipd – reicht USB-Geräte von Windows an Linux weiter.'
      ]],
      ['Woran erkenne ich, wo ich bin?', [
        'PS C:\\…> heisst Windows.',
        'name@rechner:~$ heisst Linux.'
      ]],
      ['Gut zu wissen', [
        'Schwarzes Bild bei xrdp? Dann läuft derselbe Benutzer schon in einem anderen Xfce – Schritt 6 trennt die beiden.',
        '„Address already in use“ heisst: Ein älteres Programm hält den Port noch. ss -ltnp zeigt, welches.',
        'In WSL läuft Xfce mit X11 – dort funktioniert xrdp, anders als unter Wayland.'
      ]]
    ]
  };

  // ---- Claude und Codex: zwei KIs, ein Projekt (KI-Beitrag Claude, GB-7, 04.12.2026 – Wunsch Kenny: „beschreibe in Labor die
  //      Kommunikation mit Codex und codex -C … – weshalb und was -C bedeutet“). Hintergrund STOLPERSTEINE S249. Freigabe Kenny GB-8 ----
  var KI_CODEX = {
    anker: 'claude-codex', titel: 'Claude und Codex – zwei KIs, ein Projekt',
    lead: 'Bei uns baut Claude, und Codex prüft als zweites Augenpaar. Die beiden sprechen nicht direkt miteinander, sondern über Dateien im Git-Repo: Auftrag hin, Befund zurück. Ein Mensch gibt frei.',
    aria: 'Links Claude mit Prüfauftrag und Schlüssel, rechts Codex mit Arbeitsordner und Befund. In der Mitte das gemeinsame Git-Repo.',
    lblLinks: 'CLAUDE · BAUT', lblRechts: 'CODEX · PRÜFT', kreis: 'Git · ein Repo', terminal: 'PowerShell · Git',
    links: [
      { id: 'claude', t: 'Claude Code', sub: 'baut · repariert', c: 'var(--c-pandora)', app: true },
      { id: 'auftrag', t: 'Prüfauftrag', sub: 'Datei im Repo', c: 'var(--info)' },
      { id: 'schluessel', t: 'Schlüssel', sub: 'ROADMAP · Anhänger', c: '#E8C547' }
    ],
    rechts: [
      { id: 'codex', t: 'Codex', sub: 'prüft · zweites Augenpaar', c: 'var(--ok)', app: true },
      { id: 'ordner', t: 'Arbeitsordner', sub: 'codex -C …', c: 'var(--sky)' },
      { id: 'befund', t: 'Befund', sub: '✓ / ✗ je Punkt', c: 'var(--c-vision)' }
    ],
    schritte: [
      { name: 'Rollen', titel: 'Wer macht was?', knoten: ['claude', 'codex'], wege: [['claude', 'hin'], ['codex', 'her']],
        text: 'Claude schreibt Code, testet und baut. Codex liest denselben Stand und prüft ihn unabhängig. Was einer findet, wird aufgeschrieben, bevor der andere es repariert.',
        term: [['k', '# ein Repo, zwei KIs'], ['o', 'Claude: Code · Tests · Build'], ['o', 'Codex:  lesen · testen · Befund'], ['ok', '✓ zweites Augenpaar']] },
      { name: 'Auftrag', titel: 'Der Prüfauftrag als Datei', knoten: ['auftrag', 'claude'], wege: [['auftrag', 'hin']],
        text: 'Claude legt fest, was Codex testen und lesen soll – und was nicht: nicht ausliefern, nicht installieren, nichts verteilen. Die Datei liegt im Repo, so findet Codex sie auf jedem PC.',
        term: [['p', '$ git add docs/RESUME-PRUEFUNG.md'], ['p', '$ git commit -m "Prüfauftrag für Codex"'], ['p', '$ git push'], ['ok', '✓ Auftrag liegt im Repo']] },
      { name: 'Ordner wählen', titel: 'codex -C: im richtigen Ordner starten', knoten: ['ordner', 'codex'], wege: [['ordner', 'hin'], ['codex', 'her']],
        text: '„-C“ ist die Kurzform von „--cd“: Codex startet in diesem Ordner und nimmt ihn als Arbeitsordner. Nur dort gibt sich die Sandbox Schreibrecht. $env:USERPROFILE ist in PowerShell der eigene Benutzerordner.',
        term: [['p', 'PS> codex -C "$env:USERPROFILE\\Caelum Pandora"'], ['o', 'Ordner: C:\\Users\\…\\Caelum Pandora'], ['ok', '✓ Befehle laufen in der Sandbox']] },
      { name: 'Falle System32', titel: 'Warum es ohne -C oft scheitert', knoten: ['ordner'], wege: [],
        text: 'Ein Terminal als Administrator startet in C:\\Windows\\system32. Dort verweigert Windows das Schreibrecht – Codex kann dann keinen einzigen Befehl starten, nicht einmal eine Datei lesen. Abhilfe: Codex beenden und mit -C neu starten.',
        term: [['p', 'PS C:\\Windows\\system32> codex'], ['o', 'write ACE failed on C:\\Windows\\System32'], ['o', 'Zugriff verweigert (os error 5)'], ['k', '# jeder Befehl: exit -1']] },
      { name: 'Prüfen', titel: 'Codex prüft im eigenen Worktree', knoten: ['codex', 'auftrag'], wege: [['auftrag', 'hin'], ['codex', 'her']],
        text: 'Codex arbeitet in einer eigenen Kopie des Repos und stört so keine andere Sitzung. Es baut zur Probe, lässt die Tests laufen und liest den geänderten Code Zeile für Zeile.',
        term: [['p', '$ git worktree add ../codex-pruefung origin/main'], ['p', '$ dotnet build -c Release'], ['p', '$ dotnet run --project tests/Caelum.SmokeTest'], ['ok', '✓ ALLE PRUEFUNGEN BESTANDEN']] },
      { name: 'Befund', titel: 'Der Befund geht zurück', knoten: ['befund', 'claude'], wege: [['befund', 'hin'], ['claude', 'her']],
        text: 'Codex schreibt je Punkt ✓, ✗ oder „nicht geprüft“ mit Datei und Zeile in eine Befund-Datei und committet nur diese. Claude liest sie, repariert und baut. Ausgeliefert wird erst, wenn ein Mensch freigibt.',
        term: [['o', 'A1 ✓  A2 ✓  B2 ✓  B3 ✗ Datei.cs:42'], ['p', '$ git commit -m "Codex-Befund"'], ['ok', '→ Claude repariert, Mensch gibt frei']] },
      { name: 'Übergabe', titel: 'Der Schlüssel für den nächsten Chat', knoten: ['schluessel', 'claude', 'codex'], wege: [['schluessel', 'hin'], ['codex', 'her']],
        text: 'Der Stand steht oben in der ROADMAP – dem Schlüssel. Ein Anhänger von höchstens drei Sätzen führt den nächsten Chat dorthin, egal ob Claude oder Codex weitermacht.',
        term: [['k', '# Anhänger in den neuen Chat'], ['o', 'Chat „…“ · To-do: In ROADMAP.md steht oben …'], ['ok', '✓ Claude und Codex finden dieselbe Tür']] }
    ]
  };

  function tr(de) { return window.CaelumSprache && window.CaelumSprache.t ? window.CaelumSprache.t(de) : de; }
  var ZUSTAND = { 'true': 'ok', 'false': 'fehl' }, SPRACHE = { ps: 'powershell', sh: 'bash', deb: 'bash' };
  function inAblage(text, knopf, spec) {
    function zeige(ok) {
      var alt = knopf.dataset.text || knopf.textContent; knopf.dataset.text = alt;
      knopf.textContent = ok ? spec.kopiert : spec.fehler; knopf.classList.add(ZUSTAND[ok]);
      setTimeout(function () { knopf.textContent = alt; knopf.classList.remove('ok', 'fehl'); }, 1600);
    }
    function notweg() {
      var ta = el('textarea', 'ablage-notweg'); ta.value = text; ta.setAttribute('readonly', ''); document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta); zeige(ok);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { zeige(true); }, notweg); else notweg();
  }
  // Ganze Anleitung als Markdown (in der gewählten Sprache) – zum Einfügen z. B. in nano ~/tagebuch.md oder eine Notiz
  function alsText(spec) {
    var Z = '\u0060\u0060\u0060', z = ['# ' + tr(spec.titel), '', tr(spec.lead), '', tr(spec.einfuegen), ''];
    spec.schritte.forEach(function (s, i) {
      z.push('## ' + (i + 1) + '. ' + tr(s.name), '', tr(s.text), '');
      var ort = null;
      s.befehle.forEach(function (b) {
        if (b[0] !== ort) { if (ort) z.push(Z, ''); z.push(tr(spec.orte[b[0]]) + ':', Z + SPRACHE[b[0]]); ort = b[0]; }
        z.push(b[1]);
      });
      z.push(Z, '');
    });
    spec.spalten.forEach(function (t) { z.push('## ' + tr(t[0]), ''); t[1].forEach(function (x) { z.push('- ' + tr(x)); }); z.push(''); });
    z.push('www.caelum.one/labor/#' + spec.anker);
    return z.join('\n');
  }
  function anleitung(platz, spec, titelTag) {
    var sec = el('div', 'schaubild-block thema'); sec.id = spec.anker;
    var kopf = el('div', 'thema-kopf'), kt = el('div', 'thema-text');
    kt.appendChild(el(titelTag || standardTitel, null, spec.titel)); kt.appendChild(el('p', 'lead', spec.lead)); kopf.appendChild(kt);
    var auf = el('button', 'thema-auf'); auf.type = 'button'; auf.setAttribute('aria-expanded', 'false');
    var aufT = el('span', null, 'Ausfahren'); auf.appendChild(aufT); auf.appendChild(el('i', 'thema-pfeil')); kopf.appendChild(auf);
    sec.appendChild(kopf);
    var huelle = el('div', 'thema-huelle'), inhalt = el('div', 'thema-inhalt'); huelle.inert = true;
    var leiste = el('div', 'anleitung-leiste'), alle = el('button', 'kopier-alle', spec.alle); alle.type = 'button';
    alle.addEventListener('click', function () { inAblage(alsText(spec), alle, spec); });
    leiste.appendChild(alle); leiste.appendChild(el('p', 'anleitung-hinweis', spec.einfuegen)); inhalt.appendChild(leiste);
    if (spec.bild) {   // Bildschirmfoto „so sieht es aus“ (Claude, 03.12.2026); lädt erst beim Ausfahren
      var fig = el('figure', 'anleitung-bild'), img = el('img');
      img.src = spec.bild.src; img.alt = spec.bild.alt; img.loading = 'lazy'; img.decoding = 'async';
      img.width = spec.bild.breite; img.height = spec.bild.hoehe;
      fig.appendChild(img); fig.appendChild(el('figcaption', null, spec.bild.text)); inhalt.appendChild(fig);
    }
    if (spec.ports) portTafel(inhalt);
    var ol = el('ol', 'anleitung');
    spec.schritte.forEach(function (s) {
      var li = el('li', 'anleitung-schritt');
      li.appendChild(el('h3', null, s.name)); li.appendChild(el('p', null, s.text));
      s.befehle.forEach(function (b) {
        var zeile = el('div', 'befehl-zeile'), pre = el('pre', 'befehl ' + b[0]), code = el('code', null, b[1]);
        code.setAttribute('translate', 'no'); pre.setAttribute('title', spec.orte[b[0]]); pre.appendChild(code); zeile.appendChild(pre);
        var k = el('button', 'kopier', spec.kopieren); k.type = 'button'; k.setAttribute('aria-label', 'Befehl kopieren');
        k.addEventListener('click', function () { inAblage(b[1], k, spec); });
        zeile.appendChild(k); li.appendChild(zeile);
      });
      ol.appendChild(li);
    });
    inhalt.appendChild(ol);
    var zwei = el('div', 'begriffe-zwei');
    spec.spalten.forEach(function (t) {
      var d = el('div'), ul = el('ul'); d.appendChild(el('h3', null, t[0]));
      t[1].forEach(function (x) { ul.appendChild(el('li', null, x)); }); d.appendChild(ul); zwei.appendChild(d);
    });
    inhalt.appendChild(zwei); huelle.appendChild(inhalt); sec.appendChild(huelle); platz.appendChild(sec);
    function oeffne(an) { sec.classList.toggle('offen', an); huelle.inert = !an; auf.setAttribute('aria-expanded', an ? 'true' : 'false'); aufT.textContent = an ? 'Einfahren' : 'Ausfahren'; }
    auf.addEventListener('click', function () { oeffne(!sec.classList.contains('offen')); });
    if (location.hash === '#' + spec.anker) { oeffne(true); setTimeout(function () { sec.scrollIntoView({ block: 'start' }); }, 60); }
  }

  function start(platz) {
    baue(platz, WLAN);
    baue(platz, MASTER);
    baue(platz, KI_CODEX);
  }

  // Seite /labor/linux/: alle Linux-Schaubilder und Anleitungen, oben eine Sprungleiste mit Piktogrammen
  var PIKTO = { begriffe: 'buch', linux: 'terminal', wsl: 'fenster', basics: 'klammern', 'handy-linux': 'handy', 'handy-anleitung': 'liste',
    'linux-desktop-wsl': 'bildschirm', 'wsl-befehle': 'eingabe', 'kasmvnc-browser': 'browser', 'wsl-desktop-anleitung': 'pruefen', 'rdp-anleitung': 'fern' };
  function linuxStart(platz) {
    var linux = el('section', 'modul');
    linux.id = 'linux-schaubilder';
    var titel = el('h2', null, 'Schaubilder und Anleitungen');
    titel.id = 'linux-schaubilder-titel';
    linux.setAttribute('aria-labelledby', titel.id);
    linux.appendChild(titel);
    linux.appendChild(el('p', 'lead', 'Hier findest du die Schaubilder und Anleitungen zu Linux auf dem PC und dem Handy.'));
    // Wörterbuch-Texte (fehlend.mjs): x.textContent = 'Zu den Linux-Projekten'; x.textContent = 'Hier findest du die Schaubilder und Anleitungen zu Linux auf dem PC und dem Handy.'
    var rueck = el('a', null, 'Zu den Linux-Projekten');
    rueck.href = '#linux-projekte';
    var navigation = el('p', 'lead');
    navigation.appendChild(rueck);
    linux.appendChild(navigation);
    platz.appendChild(linux);

    var themen = [
      [begriffe, BEGRIFFE], [baue, LINUX], [baue, AUSSEN_INNEN],
      [anleitung, SCHREIBSPRACHE], [baue, HANDY], [anleitung, HANDY_ANLEITUNG],
      [baue, WSL_DESKTOP], [baue, WSL_BEFEHLE], [baue, KASM], [anleitung, WSL_ANLEITUNG]
    ];
    var index = el('ul', 'linux-sprungliste');
    themen.concat([[anleitung, RDP_ANLEITUNG]]).forEach(function (eintrag) {
      var spec = eintrag[1], zeile = el('li'), link = el('a');
      var pk = window.CaelumPikto && window.CaelumPikto(PIKTO[spec.anker]);
      if (pk) link.appendChild(pk);
      link.appendChild(el('span', null, spec.titel));
      link.href = '#' + spec.anker;
      zeile.appendChild(link); index.appendChild(zeile);
    });
    linux.appendChild(index);
    themen.forEach(function (eintrag) { eintrag[0](linux, eintrag[1], 'h3'); });

    anleitung(platz, RDP_ANLEITUNG);

    // Kenny 04.12.: Klick auf eine Kachel zeigt das Fenster gleich darunter (kein langer Sprung nach unten).
    // Das Thema wandert in ein Fenster unter der Kachel; ein Platzhalter merkt sich den alten Ort.
    var offen = null;   // { link, fenster, ziel, platzhalter }
    var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function zuklappen() {
      if (!offen) return;
      offen.platzhalter.parentNode.replaceChild(offen.ziel, offen.platzhalter);
      offen.fenster.remove(); offen.link.setAttribute('aria-expanded', 'false'); offen.link.classList.remove('offen');
      offen = null;
    }
    index.addEventListener('click', function (e) {
      var link = e.target.closest && e.target.closest('a');
      if (!link || !index.contains(link) || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var id = link.getAttribute('href').slice(1), ziel = document.getElementById(id);
      if (!ziel) return;
      e.preventDefault();
      var war = offen && offen.link === link;
      zuklappen();
      if (war) return;
      var platzhalter = document.createComment('thema ' + id), fenster = el('li', 'sprung-fenster');
      ziel.parentNode.replaceChild(platzhalter, ziel);
      fenster.appendChild(ziel);
      link.parentNode.after(fenster);
      var schalter = ziel.querySelector('.thema-auf');
      if (schalter && schalter.getAttribute('aria-expanded') === 'false') schalter.click();
      link.setAttribute('aria-expanded', 'true'); link.classList.add('offen');
      offen = { link: link, fenster: fenster, ziel: ziel, platzhalter: platzhalter };
      if (history.replaceState) history.replaceState(null, '', '#' + id);
      var oben = link.getBoundingClientRect().top;
      if (oben < 70 || oben > innerHeight * 0.5) link.scrollIntoView({ block: 'start', behavior: ruhig ? 'auto' : 'smooth' });
    });

    // Erstaufbau öffnet die Treffer schon in den drei Bausteinen.
    // Spätere Sprünge müssen ein bereits gebautes Thema ebenfalls öffnen.
    window.addEventListener('hashchange', function () {
      var id = location.hash.slice(1);
      if (id !== RDP_ANLEITUNG.anker && id !== KI_CODEX.anker && !themen.some(function (eintrag) { return eintrag[1].anker === id; })) return;
      var ziel = document.getElementById(id);
      if (!ziel || !platz.contains(ziel)) return;
      var schalter = ziel.querySelector('.thema-auf');
      if (schalter && schalter.getAttribute('aria-expanded') === 'false') schalter.click();
      ziel.scrollIntoView({ block: 'start' });
    });
  }
  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul.verbindungen = start;
  window.CaelumModul.linux = linuxStart;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'verbindungen' }));
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'linux' }));
})();
