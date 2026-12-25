// KI-Beitrag (Codex, GB-7), 03.12.2026 – L1; Freigabe Kenny (GB-8) offen.
// KI-Beitrag (Codex, GB-7), 03.12.2026 – Link aus der Hauptkachel (L3c); Freigabe durch Kenny Looser (GB-8).
// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Baukasten der Bereiche (Webdesign, Studio, Labor, Partner, Community): eine Hülle je Ordner (<body data-bereich="…">),
// Inhalt aus /bereiche/bereiche.json. Regler oben wie bei /developer/, in der Farbe des gemalten Zeichens.
// KI-Beitrag (Claude, GB-7), 20.11.2026 – Freigabe durch Kenny Looser ausstehend (GB-8).
// „module“ (Schaubilder Labor, Motion im Browser) – KI-Beitrag (Claude, GB-7), 22.11.2026 – Freigabe ausstehend (GB-8).
(function () {
  'use strict';
  var id = document.body.getAttribute('data-bereich');
  var main = document.getElementById('bereich');
  if (!id || !main) return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function farbe(b) {
    var f = '';
    try { if (localStorage.getItem('caelum-zeichen') === id) f = localStorage.getItem('caelum-zeichen-farbe') || ''; } catch (e) {}
    return f || b.farbe || '#8FB8F0';
  }

  // 26.11.2026 Leistung (Lighthouse TBT ≈ 550 ms am Handy): jedes Modul wird in einem eigenen Task gebaut, nie mehrere in einem Zug.
  // Warteschlange: ein Bau je Durchgang, dazwischen bekommt der Browser die Hand zurück (Eingaben, Zeichnen).
  var schlange = [], laeuft = false;
  function pause() {
    if (window.scheduler && typeof window.scheduler.yield === 'function') return window.scheduler.yield();
    return new Promise(function (r) { setTimeout(r, 0); });
  }
  function abarbeiten() {
    var fn = schlange.shift();
    if (!fn) { laeuft = false; return; }
    try { fn(); } catch (e) { setTimeout(function () { throw e; }); }
    pause().then(abarbeiten);
  }
  function haeppchen(fn) {
    schlange.push(fn);
    if (!laeuft) { laeuft = true; pause().then(abarbeiten); }
  }

  function karte(k, f) {
    var a = el('article', 'demo');
    if (k.id) a.id = k.id;
    var streif = el('div', 'streif'); streif.style.background = f; a.appendChild(streif);
    var inhalt = el('div', 'inhalt');
    // 04.12.2026 L4: „pikto“ = Strich-Zeichen aus /assets/piktogramme.js (nur wo die Hülle es lädt)
    var pk = k.pikto && window.CaelumPikto && window.CaelumPikto(k.pikto);
    if (pk) { a.classList.add('mit-pikto'); inhalt.appendChild(pk); }
    var h = el('h2', null, k.titel);
    if (k.untertitel) h.appendChild(el('small', null, k.untertitel));
    inhalt.appendChild(h);
    if (k.text) inhalt.appendChild(el('p', null, k.text));
    var tags = el('div', 'tags');
    if (k.status) tags.appendChild(el('span', 'status', k.status));
    (k.tags || []).forEach(function (t) { tags.appendChild(el('span', null, t)); });
    inhalt.appendChild(tags);
    var kn = el('div', 'knopf');
    if (k.link) {
      var l = el('a', 'btn', k.knopf || 'Öffnen'); l.href = k.link;
      // 08.12.2026 (Claude, GB-7): fremde Seiten (z. B. Speedtest) im neuen Tab, ohne Verweis und ohne Zugriff auf diese Seite
      if (/^https?:\/\//.test(k.link)) { l.target = '_blank'; l.rel = 'noopener noreferrer'; }
      kn.appendChild(l);
    }
    else kn.appendChild(el('span', 'btn aus', k.knopf || 'Folgt bald'));
    inhalt.appendChild(kn);
    a.appendChild(inhalt);
    return a;
  }

  // ---- Pop-up-Segment mit kleinen Kacheln (Claude, 04.12.2026) ----
  // Kachel: Zeichen, Name, Chip, Status. Karten mit „board“ springen in die Live-Ansicht (#live-<board>, Modul „flash“).
  function kachel(k) {
    var ziel = k.board ? '#live-' + k.board : k.link;
    var a = el(ziel ? 'a' : 'div', 'kachel' + (k.status === 'Folgt bald' ? ' bald' : ''));
    if (ziel) a.href = ziel;
    if (k.board) a.setAttribute('data-board', k.board);
    var pk = k.pikto && window.CaelumPikto && window.CaelumPikto(k.pikto); if (pk) a.appendChild(pk);
    var t = el('span', 'kachel-text'); t.appendChild(el('b', null, k.titel));
    if (k.untertitel) t.appendChild(el('small', null, k.untertitel));
    a.appendChild(t);
    if (k.status) a.appendChild(el('span', 'status', k.status));
    return a;
  }
  function segment(k) {
    var box = el('div', 'segment'), kopf = el('h3', 'zwischen segment-kopf'), knopf = el('button', 'segment-knopf');
    knopf.type = 'button'; knopf.setAttribute('aria-expanded', 'false');
    knopf.appendChild(el('span', null, k.zwischen)); knopf.appendChild(el('span', 'segment-zahl', '0')); knopf.appendChild(el('i', 'thema-pfeil'));
    kopf.appendChild(knopf); box.appendChild(kopf);
    var huelle = el('div', 'segment-huelle'), innen = el('div', 'segment-innen'), raster = el('div', 'segment-raster' + (k.breit ? ' breit' : ''));
    innen.appendChild(raster); huelle.appendChild(innen); huelle.inert = true; box.appendChild(huelle);
    // „modul“: Platz für ein Modul direkt unter den Kacheln (Board in Aktion erscheint über den Projekten, nicht ganz unten)
    if (k.modul) { var platz = el('div', 'modul-platz'); platz.setAttribute('data-platz', k.modul); innen.appendChild(platz); }
    if (k.id) box.id = k.id;
    function auf(an) { box.classList.toggle('offen', an); huelle.inert = !an; knopf.setAttribute('aria-expanded', an ? 'true' : 'false'); }
    knopf.addEventListener('click', function () { auf(!box.classList.contains('offen')); });
    function ausAdresse() { var h = location.hash; if ((k.id && h === '#' + k.id) || (k.modul && h.indexOf('#live') === 0)) auf(true); }
    if (k.offen) auf(true); ausAdresse();
    window.addEventListener('hashchange', ausAdresse);
    return { box: box, raster: raster };
  }

  // 03.12.2026 Hauptkachel: eine Karte mit eigenen „karten“ fährt aus und zeigt sie (zuerst Labor · Linux, Wunsch Kenny).
  // Feld „id“ = Sprungmarke; steht sie in der Adresse (#linux-projekte), ist die Kachel gleich offen.
  // Wörterbuch-Texte (fehlend.mjs): x.textContent = 'PC neben Windows'; x.textContent = 'Später jeder Team-PC'; x.textContent = 'Linux-Orte'
  function linuxOrte() {
    var bild = el('figure', 'linux-orte');
    bild.appendChild(el('figcaption', null, 'Linux-Orte'));
    var raster = el('div', 'linux-orte-raster');
    var formen = [
      '<rect x="12" y="12" width="96" height="58" rx="5"/><path d="M60 70v16m-24 0h48M60 12v58M25 28h20v25H25zM73 31l8 8-8 8m13 0h10"/>',
      '<rect x="38" y="5" width="44" height="84" rx="8"/><path d="M51 15h18M54 79h12M49 38l8 8-8 8m14 0h10"/>',
      '<rect x="22" y="20" width="76" height="56" rx="7"/><rect x="47" y="35" width="26" height="26" rx="3"/><path d="M32 13v14m10-14v14m10-14v14m10-14v14m10-14v14m10-14v14M15 34h14m-14 17h14m62-17h14m-14 17h14M35 69v14m12-14v14m12-14v14m12-14v14m12-14v14"/>',
      '<rect x="8" y="13" width="47" height="38" rx="4"/><rect x="65" y="31" width="47" height="38" rx="4"/><path d="M31 51v12M20 63h22m46 6v12M77 81h22M24 26h14m-7-7v14m50 12h14m-7-7v14"/>'
    ];
    ['PC neben Windows', 'Handy', 'Raspberry Pi', 'Später jeder Team-PC'].forEach(function (text, i) {
      var ort = el('div', 'linux-ort');
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 120 96'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = formen[i];
      ort.appendChild(svg); ort.appendChild(el('span', null, text)); raster.appendChild(ort);
    });
    bild.appendChild(raster); return bild;
  }

  function mikroKette() {
    var bild = el('figure', 'linux-orte mikro-kette');
    bild.appendChild(el('figcaption', null, 'Boards aus Linux flashen'));
    var kette = el('ol');
    ['Windows', 'USB an Linux durchreichen', 'Linux', 'BW15-Kit'].forEach(function (label) {
      var li = el('li');
      li.appendChild(el('span', null, label)); kette.appendChild(li);
    });
    bild.appendChild(kette);
    bild.appendChild(el('small', null, 'Download-Modus'));
    return bild;
  }

  function gruppe(k, f) {
    var a = el('article', 'demo gruppe');
    if (k.id) a.id = k.id;
    var streif = el('div', 'streif'); streif.style.background = f; a.appendChild(streif);
    if (k.id === 'linux-projekte') a.appendChild(linuxOrte());
    if (k.id === 'mikrokontroller') a.appendChild(mikroKette());
    var inhalt = el('div', 'inhalt');
    var h = el('h2', null, k.titel);
    if (k.untertitel) h.appendChild(el('small', null, k.untertitel));
    inhalt.appendChild(h);
    if (k.text) inhalt.appendChild(el('p', null, k.text));
    var tags = el('div', 'tags');
    if (k.status) tags.appendChild(el('span', 'status', k.status));
    (k.tags || []).forEach(function (t) { tags.appendChild(el('span', null, t)); });
    inhalt.appendChild(tags);
    var liste = el('div', 'demos unter');
    liste.id = (k.id ? k.id : 'gruppe') + '-liste';
    k.karten.forEach(function (u) { liste.appendChild(karte(u, f)); });
    var kn = el('div', 'knopf');
    var auf = el('button', 'btn auf');
    auf.appendChild(el('span', 'wort', 'Projekte zeigen'));
    auf.type = 'button'; auf.setAttribute('aria-controls', liste.id);
    auf.appendChild(el('span', 'zahl', String(k.karten.length)));
    var istOffen = false, animation;
    function setzen(offen, sofort) {
      var hoehe = liste.hidden ? 0 : liste.getBoundingClientRect().height;
      if (animation) { animation.cancel(); animation = null; }
      istOffen = offen; liste.inert = !offen;
      a.classList.toggle('offen', offen);
      auf.setAttribute('aria-expanded', String(offen));
      auf.replaceChild(el('span', 'wort', offen ? 'Projekte ausblenden' : 'Projekte zeigen'), auf.firstChild);
      if (sofort || matchMedia('(prefers-reduced-motion: reduce)').matches || !liste.animate) {
        liste.hidden = !offen; return;
      }
      liste.hidden = false;
      var ziel = offen ? liste.getBoundingClientRect().height : 0;
      var anim = animation = liste.animate([{ height: hoehe + 'px' }, { height: ziel + 'px' }], {
        duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards'
      });
      // Abschluss auch ohne „finish“ (Tab im Hintergrund hält Animationen an) – Claude 03.12.2026 nach Browser-Prüfung
      var fertig = function () { if (animation !== anim) return; liste.hidden = !istOffen; anim.cancel(); animation = null; };
      anim.onfinish = fertig; setTimeout(fertig, 400);
    }
    // Wörterbuch-Texte (fehlend.mjs liest diese Zeile): x.textContent = 'Projekte ausblenden'
    auf.addEventListener('click', function () { setzen(!istOffen); });
    var perMarke = !!k.id && location.hash === '#' + k.id;
    setzen(perMarke, true);
    // die Kachel entsteht erst nach dem Laden – der Browser ist an der Sprungmarke schon vorbei
    if (perMarke) setTimeout(function () { a.scrollIntoView({ block: 'start' }); }, 50);
    // spätere Sprünge (Link auf #linux-projekte innerhalb der Seite) öffnen die Kachel ebenfalls
    if (k.id) window.addEventListener('hashchange', function () { if (location.hash === '#' + k.id) { setzen(true); a.scrollIntoView({ block: 'start' }); } });
    kn.appendChild(auf);
    if (k.link) {
      var l = el('a', 'btn', k.knopf || 'Öffnen');
      l.href = k.link;
      kn.appendChild(document.createTextNode(' '));
      kn.appendChild(l);
    }
    inhalt.appendChild(kn);
    a.appendChild(inhalt); a.appendChild(liste);
    return a;
  }

  function zeigen(b) {
    var f = farbe(b);
    document.documentElement.style.setProperty('--sky', f);
    document.documentElement.style.setProperty('--accent', f);
    main.textContent = '';

    var kopf = el('section', 'kopf');
    kopf.appendChild(el('p', 'ueber', b.ueber || '/' + b.id));
    kopf.appendChild(el('h1', null, b.h1 || b.titel));
    if (b.text) kopf.appendChild(el('p', null, b.text));
    main.appendChild(kopf);
    // 04.12.2026 L4: Schaubild direkt unter dem Kopf einer Unterseite („schaubild“: linux-orte | mikro-kette)
    if (b.schaubild === 'linux-orte') main.appendChild(linuxOrte());
    if (b.schaubild === 'mikro-kette') main.appendChild(mikroKette());

    if (b.chat) {
      var c = el('section', 'chat-platz'); c.id = 'chat'; c.setAttribute('aria-label', 'Chat');
      main.appendChild(c);
      if (window.CaelumChat) window.CaelumChat.start(c, b.chat);
      else document.addEventListener('caelum-chat-bereit', function () { window.CaelumChat.start(c, b.chat); }, { once: true });
    }

    window.CaelumBereich = b;   // Module (z. B. „flash“) lesen dieselben Karten – eine Quelle
    if (b.karten && b.karten.length) {
      var s = el('section'); s.setAttribute('aria-label', b.kartenTitel || b.titel);
      if (b.kartenId) s.id = b.kartenId;
      if (b.kartenTitel) s.appendChild(el('h2', 'abschnitt', b.kartenTitel));
      var g = el('div', 'demos'), raster = null, breit = false;
      b.karten.forEach(function (k) {
        // 04.12.2026 (Wunsch Kenny „Boards als Pop-up, klein, alle auf einer Breite oder 2×2“): Zwischentitel mit „segment“
        // klappt auf und zeigt die folgenden Karten als kleine Kacheln, bis zum nächsten Zwischentitel. KI-Beitrag Claude (GB-7).
        if (k.zwischen) {
          raster = null;
          if (k.segment) { var sg = segment(k); g.appendChild(sg.box); raster = sg.raster; breit = !!k.breit; }
          else { var zt = el('h3', 'zwischen', k.zwischen); if (!b.kartenTitel) zt.setAttribute('aria-level', '2'); g.appendChild(zt); }   // Zwischentitel im Raster (Unterseiten); ohne h2 darüber zählt er als Ebene 2
          return;
        }
        if (raster) { raster.appendChild(breit ? karte(k, f) : kachel(k)); return; }
        g.appendChild(k.karten && k.karten.length ? gruppe(k, f) : karte(k, f));
      });
      g.querySelectorAll('.segment').forEach(function (sg) { sg.querySelector('.segment-zahl').textContent = sg.querySelector('.segment-raster').children.length; });
      s.appendChild(g); main.appendChild(s);
    }

    // 25.11.2026 „zusammen“: Module, die gemeinsam gebaut werden (Motion-Fenster steht oben im Motion-Block, Wunsch Kenny)
    var wecker = {}, zusammen = b.zusammen || [];
    function weckeMit(m) { if (zusammen.indexOf(m) >= 0) zusammen.forEach(function (n) { if (n !== m && wecker[n]) wecker[n](); }); }
    (b.module || []).forEach(function (m) {   // eigene Module (Schaubilder, Prototypen) aus /assets/*.js, siehe „skripte“
      var s = el('section', 'modul'); s.setAttribute('data-modul', m);
      var platzM = main.querySelector('[data-platz="' + m + '"]'); (platzM || main).appendChild(s);
      var los = function () {
        if (s.dataset.an) return; s.dataset.an = '1';
        haeppchen(function () {
          window.CaelumModul[m](s, f, haeppchen);   // 3. Wert: Module können eigene Teile (z. B. Bänke B–D) hinten anstellen
          // Sprungmarke (#drum-808 …) zeigt in ein Modul, das erst jetzt da ist – der Browser ist schon vorbeigesprungen
          var h = location.hash.slice(1), z = h && document.getElementById(decodeURIComponent(h));
          if (z && s.contains(z)) setTimeout(function () { z.scrollIntoView({ block: 'start' }); }, 50);
        });
      };
      // 24.11.2026 Leistung (Lighthouse TBT): ein Modul wird erst gebaut, wenn man in seine Nähe scrollt; mit Sprungmarke sofort
      var nah = !('IntersectionObserver' in window) || !!location.hash, bereit = false;
      var versuch = function () { if (nah && bereit) { s.style.minHeight = ''; los(); } };
      if (!nah) {
        s.style.minHeight = '60vh';   // Platzhalter, damit die Module untereinander liegen und nicht alle zugleich „nah“ sind
        var wach = function () { if (nah) return; io.disconnect(); nah = true; versuch(); weckeMit(m); };
        var io = new IntersectionObserver(function (e) { if (e.some(function (x) { return x.isIntersecting; })) wach(); }, { rootMargin: '700px 0px' });
        io.observe(s); wecker[m] = wach;
        window.addEventListener('hashchange', wach, { once: true });
      }
      if (window.CaelumModul && window.CaelumModul[m]) { bereit = true; versuch(); }
      else document.addEventListener('caelum-modul', function h(e) { if (e.detail === m) { document.removeEventListener('caelum-modul', h); bereit = true; versuch(); } });
    });

    if (b.wie && b.wie.length) {
      var w = el('section', 'wie');
      w.appendChild(el('h2', null, b.wieTitel || 'So geht es'));
      var ol = el('ol');
      b.wie.forEach(function (p) { var li = el('li'); li.appendChild(el('b', null, p[0] + ':')); li.appendChild(document.createTextNode(' ' + p[1])); ol.appendChild(li); });
      w.appendChild(ol); main.appendChild(w);
    }
  }   // Übersetzung: sprache.js beobachtet neue Inhalte selbst (MutationObserver)

  fetch('/bereiche/bereiche.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      var b = (j.bereiche || []).filter(function (x) { return x.id === id; })[0];
      if (!b) throw new Error('unbekannt');
      zeigen(b);
    })
    .catch(function () { main.textContent = ''; main.appendChild(el('p', 'leer', 'Dieser Bereich konnte nicht geladen werden.')); });
})();
