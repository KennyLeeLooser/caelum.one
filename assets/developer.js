// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Developer-Bereich: Karten aus /developer/demos.json. Ohne Bild zeichnet die Karte ein ruhiges Muster in der Farbe der Demo.
// KI-Beitrag (Claude, GB-7), 20.11.2026 – Freigabe durch Kenny Looser ausstehend (GB-8).
// 05.12.2026 (Claude, G1d, Gestaltung freigegeben durch Kenny): Feld link für externe Web-Fassungen.
// 25.12.2026 (Claude, Auftrag Kenny „Second auswählen mit Unterkategorien und sauberer Ordnung“, Freigabe GB-8 offen): Spiele als Reiter,
// darunter ihre Rubriken. Die Ordnung steht in demos.json (spiele; je Demo spiel, rubrik, einstieg). Die Wahl steht in der Adresse (#second-fahren).
(function () {
  'use strict';
  var ziel = document.getElementById('demos');
  if (!ziel) return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // Platzhalter ohne Bildschirmfoto: Rauten im Farbton der Demo, still (kein Zufall bei jedem Laden)
  function muster(canvas, farbe) {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    var g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, s = 46 * dpr;
    g.fillStyle = '#1F1E1D'; g.fillRect(0, 0, w, h);
    g.strokeStyle = farbe; g.lineWidth = 1.2 * dpr;
    for (var y = -s; y < h + s; y += s) for (var x = -s; x < w + s; x += s) {
      var t = ((x * 7 + y * 13) / s) % 5, a = 0.10 + 0.05 * t;
      g.globalAlpha = a;
      g.beginPath(); g.moveTo(x + s / 2, y); g.lineTo(x + s, y + s / 2); g.lineTo(x + s / 2, y + s); g.lineTo(x, y + s / 2); g.closePath(); g.stroke();
    }
    g.globalAlpha = 1;
  }

  function karte(d, rubrik) {
    var a = el('article', 'demo'); a.id = 'demo-' + d.id;
    var bild = el('div', 'bild');
    if (d.bild) { var img = el('img'); img.src = d.bild; img.alt = d.bildText || ('Bild aus ' + d.titel); img.loading = 'lazy'; bild.appendChild(img); }
    else { var c = el('canvas'); c.setAttribute('aria-hidden', 'true'); bild.appendChild(c); }
    a.appendChild(bild);
    var inhalt = el('div', 'inhalt');
    if (rubrik) {
      var r = el('p', 'rubrik'); r.appendChild(el('span', null, rubrik));
      if (d.einstieg) r.appendChild(el('b', null, 'Hier beginnen'));
      if (d.server) r.appendChild(el('output', 'serverstand'));   // „Spielserver online/offline“, füllt serverstand.js
      inhalt.appendChild(r);
    }
    var h = el(spiele.length ? 'h3' : 'h2', null, d.titel);
    if (d.untertitel) h.appendChild(el('small', null, d.untertitel));
    inhalt.appendChild(h);
    if (d.text) inhalt.appendChild(el('p', null, d.text));
    var tags = el('div', 'tags');
    if (d.status) tags.appendChild(el('span', 'status', d.status));
    if (d.engine) tags.appendChild(el('span', null, d.engine));
    (d.plattformen || []).forEach(function (p) { tags.appendChild(el('span', null, p)); });
    inhalt.appendChild(tags);
    var k = el('div', 'knopf');
    if (d.webgl) { var l = el('a', 'btn', 'Im Browser spielen'); l.href = '/developer/spielen.html?id=' + encodeURIComponent(d.id); k.appendChild(l); }
    else if (d.link && /^(https:\/\/|\/(?!\/))/.test(d.link.url)) {   /* G1d 05.12.2026: fertige Web-Fassung ausserhalb (z. B. oneunitedflower.ch) oder eigene Seite (/rennen/) */
      var w = el('a', 'btn', d.link.text || 'Ansehen'); w.href = d.link.url; w.rel = 'noopener'; k.appendChild(w);
    }
    else k.appendChild(el('span', 'btn aus', 'Web-Demo folgt'));
    inhalt.appendChild(k);
    a.appendChild(inhalt);
    return a;
  }

  // --- Auswahl: Reiter je Spiel, Knöpfe je Rubrik ---
  var reiter = document.getElementById('spiele'), rubriken = document.getElementById('rubriken'), text = document.getElementById('spiel-text'), feld = document.getElementById('spiel');
  var spiele = [], karten = [], spiel = null, rubrik = '', leer;

  function finde(liste, id) { return (liste || []).filter(function (x) { return x.id === id; })[0]; }
  // Alle Karten stehen einmal auf der Seite, die Wahl blendet nur aus. So findet die Suche jede Demo, auch in den anderen Reitern (#demo-<id>)
  function kartenBauen(demos) {
    karten = demos.map(function (d, i) {
      var s = finde(spiele, d.spiel) || spiele[0], r = s && finde(s.rubriken, d.rubrik);   // Demo ohne (bekanntes) Spiel gehört zum ersten Reiter: Ein neuer Eintrag ist damit nie unsichtbar
      return { d: d, s: s, rang: d.einstieg ? -1 : r ? s.rubriken.indexOf(r) : 99, i: i, e: karte(d, r && r.titel) };
    }).sort(function (a, b) { return spiele.indexOf(a.s) - spiele.indexOf(b.s) || a.rang - b.rang || a.i - b.i; });
    ziel.textContent = ''; karten.forEach(function (k) { ziel.appendChild(k.e); });
    leer = el('p', 'leer', 'Noch keine Demos veröffentlicht.'); ziel.appendChild(leer);
    if (window.CaelumServerstand) window.CaelumServerstand();
  }
  function zeige() {
    var da = karten.filter(function (k) { return !spiel || k.s === spiel && (!rubrik || k.d.rubrik === rubrik); });
    if (spiel) {
      Array.prototype.forEach.call(reiter.children, function (b) {
        var an = b.id === spiel.id; b.setAttribute('aria-selected', String(an)); b.tabIndex = an ? 0 : -1;
      });
      feld.setAttribute('aria-labelledby', spiel.id);
      text.textContent = spiel.text || ''; text.hidden = !spiel.text;
      rubriken.textContent = ''; rubriken.hidden = !spiel.rubriken;
      if (spiel.rubriken) [{ id: '', titel: 'Alle' }].concat(spiel.rubriken).forEach(function (r) {
        var b = el('button', null, r.titel); b.type = 'button'; if (r.id) b.id = spiel.id + '-' + r.id;
        b.setAttribute('aria-pressed', String(r.id === rubrik));
        b.addEventListener('click', function () { waehle(spiel, r.id, true); rubriken.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); });
        rubriken.appendChild(b);
      });
    }
    ziel.classList.toggle('zwei', !!spiel && da.length === 2);
    karten.forEach(function (k) {
      k.e.classList.toggle('weg', da.indexOf(k) < 0);
      k.e.classList.toggle('gross', !!spiel && k === da[0] && (da.length === 1 || da.length > 2 && !!k.d.einstieg));
    });
    da.forEach(function (k) { var c = k.e.querySelector('canvas'); if (c) requestAnimationFrame(function () { muster(c, k.d.farbe || '#A58BF5'); }); });
    leer.hidden = !!da.length;
  }
  function waehle(s, r, merken) {
    spiel = s; rubrik = finde(s.rubriken, r) ? r : '';
    if (merken) history.replaceState(null, '', '#' + s.id + (rubrik ? '-' + rubrik : ''));
    zeige();
  }
  // Adresse lesen: #second, #second-fahren oder eine Demo (#demo-first); alles andere (#demos, #version-control …) ändert die Wahl nicht
  function rolleZu(id) { var e = document.getElementById(id === 'demos' && reiter ? 'demo-titel' : id); if (e) e.scrollIntoView(); }   // #demos meint die ganze Auswahl, die Reiter stehen über den Karten
  function ausAdresse() {
    var h = location.hash.slice(1), t = h.split('-'), k = karten.filter(function (x) { return x.e.id === h; })[0], s = k ? k.s : finde(spiele, t[0]);
    if (!s) { if (h === 'demos') rolleZu(h); return false; }
    waehle(s, k ? '' : t[1] || ''); (k ? k.e : document.getElementById('demo-titel')).scrollIntoView();
    return true;
  }
  function reiterBauen() {
    reiter.setAttribute('role', 'tablist'); reiter.setAttribute('aria-label', 'Spiel wählen');
    rubriken.setAttribute('role', 'group'); rubriken.setAttribute('aria-label', 'Unterkategorie'); feld.setAttribute('role', 'tabpanel');
    var da = {};   // Reiter aus dem HTML (feste Sprungmarken) übernehmen; Reihenfolge, Titel und neue Spiele kommen aus demos.json
    Array.prototype.forEach.call(reiter.children, function (b) { da[b.id] = b; });
    reiter.textContent = '';
    spiele.forEach(function (s) {
      var b = da[s.id] || el('button'); b.textContent = s.titel; b.type = 'button'; b.id = s.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', feld.id);
      b.addEventListener('click', function () { waehle(s, '', true); });
      reiter.appendChild(b);
    });
    reiter.addEventListener('keydown', function (e) {
      var i = spiele.indexOf(spiel), n = spiele.length;
      var j = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault(); waehle(spiele[j], '', true); reiter.children[j].focus({ preventScroll: true });
    });
    addEventListener('hashchange', ausAdresse);
  }

  fetch('/developer/demos.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) {
      if (reiter && j.spiele) spiele = j.spiele;
      kartenBauen(j.demos || []);
      if (spiele.length) { reiterBauen(); if (ausAdresse()) return; waehle(spiele[0], ''); }
      else zeige();
      // Die Karten schieben alles darunter nach unten: Sprungmarken wie #version-control jetzt noch einmal ansteuern (26.12.2026)
      rolleZu(location.hash.slice(1));
    })
    .catch(function () { ziel.textContent = ''; ziel.appendChild(el('p', 'leer', 'Die Demos konnten nicht geladen werden.')); });
})();
