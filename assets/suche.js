// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Suche über ganz www.caelum.one (25.12.2026): Lupe im Kopf oder Strg+K. assets/sprache.js lädt diese Datei erst beim ersten Öffnen.
// Verzeichnis und Volltext liegen in assets/suche/*.json (erzeugt aus den fertigen Seiten). Gesucht wird nur im Browser –
// kein Server, keine Cookies, nichts wird gemerkt oder verschickt. Alle Texte sind Schlüssel im Wörterbuch: Die Suche findet
// darum in jeder Sprache, was Besucher in dieser Sprache lesen.
// KI-Beitrag (Claude, GB-7) – Auftrag Kenny „weiter alles ausbauen“; Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  if (window.CaelumSuche) return;
  var BASIS = (function () { try { return new URL('.', document.currentScript.src).href; } catch (e) { return '/assets/'; } })();
  var STAND = '1';   // erhöhen, wenn sich der Aufbau der JSON-Dateien ändert
  function T(t, werte) { return window.CaelumSprache ? window.CaelumSprache.t(t, werte) : t.replace(/\{(\w+)\}/g, function (m, k) { return werte && k in werte ? werte[k] : m; }); }
  function sprache() { return window.CaelumSprache ? window.CaelumSprache.aktuell() : 'de'; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ---- Daten ----
  var roh = null, texte = null, laedt = null, gebaut = null, gebautFuer = '';
  function hole(name) { return fetch(BASIS + 'suche/' + name + '.json?v=' + STAND, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(name + ' ' + r.status); return r.json(); }); }
  function laden() {
    if (!laedt) laedt = Promise.all([hole('index').then(function (j) { roh = j; }), hole('text').then(function (j) { texte = j.texte; }, function () { texte = []; })]).catch(function (e) { laedt = null; throw e; });
    return laedt;
  }
  // Gross/klein, Akzente und Umlaute spielen keine Rolle: „Übersicht“ = „uebersicht“ = „ubersicht“
  function falte(s) {
    return s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
  }
  var WORT = /[\p{L}\p{N}]+/gu, OHNE_LEERZEICHEN = /[\u3040-\u30ff\u3400-\u9fff]/;
  function feld(gewicht, text, sprung, titel) { return { g: gewicht, t: text, f: falte(text), s: sprung || '', h: titel || '' }; }
  // Felder je Seite in der gewählten Sprache; Gewicht: Name > Abschnitt > Zusatz > Beschreibung > Text
  function bauen() {
    var code = sprache(); if (gebaut && gebautFuer === code) return gebaut;
    gebaut = roh.seiten.map(function (s, i) {
      var f = [feld(100, T(s.t))], tx = texte[i] || [];
      if (s.i) f.push(feld(42, T(s.i))); if (s.h) f.push(feld(45, T(s.h))); if (s.b) f.push(feld(18, T(s.b))); if (s.k) f.push(feld(36, s.k));
      (tx[0] || []).forEach(function (t) { f.push(feld(6, T(t))); });
      s.a.forEach(function (a, k) {
        var titel = T(a[1]); f.push(feld(40, titel, a[0], titel));
        (tx[k + 1] || []).forEach(function (t) { f.push(feld(6, T(t), a[0], titel)); });
      });
      return { s: s, f: f };
    });
    gebautFuer = code; wortschatz = null; return gebaut;
  }
  // Wie gut passt ein Suchwort in ein Feld: ganzes Wort > Wortanfang > mitten im Wort
  function passt(f, w) {
    var beste = 0, p = f.indexOf(w), n = 0;
    while (p >= 0 && n++ < 8) {
      var vorn = p === 0 || !/[\p{L}\p{N}]/u.test(f[p - 1]), hinten = p + w.length >= f.length || !/[\p{L}\p{N}]/u.test(f[p + w.length]);
      beste = Math.max(beste, vorn ? hinten ? 1.25 : 1 : OHNE_LEERZEICHEN.test(w) ? 1 : w.length > 3 ? 0.4 : 0.12);
      if (beste >= 1.25) break; p = f.indexOf(w, p + 1);
    }
    return beste;
  }
  function worte(frage) { return (falte(frage).match(WORT) || []).slice(0, 8); }
  function rechnen(ws, alle) {
    var treffer = [];
    bauen().forEach(function (e) {
      var summe = 0, gefunden = 0, stellen = new Map();
      ws.forEach(function (w) {
        var bestes = 0;
        e.f.forEach(function (f) {
          var q = passt(f.f, w); if (!q) return; var p = f.g * q; if (p > bestes) bestes = p;
          var k = f.s + '|' + f.h, st = stellen.get(k); if (!st) stellen.set(k, st = { s: f.s, h: f.h, p: 0, t: '', tp: 0, w: new Set() });
          st.p += p; st.w.add(w); if (f.g < 40 && f.g !== 36 && p > st.tp) { st.tp = p; st.t = f.t; }
        });
        if (bestes) { gefunden++; summe += bestes; }
      });
      if (!gefunden || alle && gefunden < ws.length) return;
      var kopf = stellen.get('|') || { t: '' }, unter = Array.from(stellen.values()).filter(function (st) { return st.h && st.w.size === gefunden; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 3);
      treffer.push({ e: e.s, p: summe * gefunden / ws.length, text: kopf.t, unter: unter });
    });
    return treffer.sort(function (a, b) { return b.p - a.p || a.e.u.length - b.e.u.length; });
  }
  // Tippfehler: das nächste bekannte Wort (höchstens 1–2 Zeichen Abstand)
  var wortschatz = null;
  function abstand(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var vor = [], j; for (j = 0; j <= b.length; j++) vor[j] = j;
    for (var i = 1; i <= a.length; i++) {
      var jetzt = [i], klein = i;
      for (j = 1; j <= b.length; j++) { jetzt[j] = Math.min(vor[j] + 1, jetzt[j - 1] + 1, vor[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (jetzt[j] < klein) klein = jetzt[j]; }
      if (klein > max) return max + 1; vor = jetzt;
    }
    return vor[b.length];
  }
  function naechstes(w) {
    if (w.length < 4 || OHNE_LEERZEICHEN.test(w)) return w;
    if (!wortschatz) { wortschatz = new Map(); bauen().forEach(function (e) { e.f.forEach(function (f) { (f.t.match(WORT) || []).forEach(function (o) { if (o.length < 4) return; var k = falte(o), x = wortschatz.get(k); if (x) x.n += f.g; else wortschatz.set(k, { o: o, n: f.g }); }); }); }); }
    var max = w.length < 6 ? 1 : 2, bestes = null, bd = max + 1;
    wortschatz.forEach(function (x, k) { var d = abstand(w, k, max); if (d < bd || d === bd && bestes && x.n > bestes.n) { bd = d; bestes = x; } });
    return bestes ? bestes.o : w;
  }
  function suchen(frage) {
    var ws = worte(frage); if (!ws.length) return null;
    var t = rechnen(ws, true); if (t.length) return { worte: ws, treffer: t };
    var neu = ws.map(function (w) { return bauen().some(function (e) { return e.f.some(function (f) { return passt(f.f, w) >= 0.4; }); }) ? w : naechstes(w); }), gefaltet = neu.map(falte);
    if (gefaltet.join(' ') !== ws.join(' ')) { t = rechnen(gefaltet, true); if (t.length) return { worte: gefaltet, treffer: t, statt: neu.join(' ') }; }
    return { worte: gefaltet, treffer: rechnen(gefaltet, false), teil: true };
  }

  // ---- Anzeige ----
  // Fundwörter hervorheben, ohne HTML zusammenzusetzen: nur Textknoten und <mark>
  function markiert(ziel, text, ws) {
    if (ws.some(function (w) { return OHNE_LEERZEICHEN.test(w); })) {
      var klein = text.toLowerCase(), von = 0; ws.forEach(function (w) { var p = klein.indexOf(w, von); if (p < 0) return; ziel.append(text.slice(von, p)); ziel.appendChild(el('mark', null, text.slice(p, p + w.length))); von = p + w.length; });
      ziel.append(text.slice(von)); return ziel;
    }
    var letzte = 0; text.replace(WORT, function (o, p) { var f = falte(o); if (ws.some(function (w) { return f.indexOf(w) === 0 || w.length > 3 && f.indexOf(w) > 0; })) { ziel.append(text.slice(letzte, p)); ziel.appendChild(el('mark', null, o)); letzte = p + o.length; } return o; });
    ziel.append(text.slice(letzte)); return ziel;
  }
  function ausschnitt(text, ws) {
    if (text.length <= 150) return text;
    var p = -1; text.replace(WORT, function (o, q) { if (p < 0 && ws.some(function (w) { return falte(o).indexOf(w) >= 0; })) p = q; return o; });
    var a = Math.max(0, (p < 0 ? 0 : p) - 50); if (a > 0) { var l = text.indexOf(' ', a); if (l > 0 && l < p) a = l + 1; }
    var b = a + 150, e = text.lastIndexOf(' ', b); if (b < text.length && e > a + 80) b = e;
    return (a > 0 ? '… ' : '') + text.slice(a, b).trim() + (b < text.length ? ' …' : '');
  }
  var dialog = null, eingabe, liste, meldung, zuletzt = '', uhr = 0;
  function gruppe(id) { return roh.gruppen.filter(function (g) { return g[0] === id; })[0] || [id, id, '/']; }
  function hier(u) { return u.split('#')[0].replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, ''); }
  function verweis(u, cls) { var a = el('a', cls); a.href = u; a.addEventListener('click', function () { if (hier(u)) dialog.close(); }); return a; }

  function bereicheZeigen() {
    liste.textContent = ''; meldung.textContent = '';
    liste.appendChild(el('p', 'su-titel', T('Bereiche')));
    var r = el('ul', 'su-bereiche');
    roh.gruppen.forEach(function (g) {
      var n = roh.seiten.filter(function (s) { return s.g === g[0]; }).length; if (!n || g[0] === 'caelum') return;
      var li = el('li'), a = verweis(g[2], 'su-bereich su-g-' + g[0]); a.appendChild(el('b', null, T(g[1]))); if (n > 1) a.appendChild(el('span', null, String(n))); li.appendChild(a); r.appendChild(li);
    });
    liste.appendChild(r);
  }
  function zeigen(frage) {
    var e = suchen(frage); if (!e) { bereicheZeigen(); return; }
    liste.textContent = '';
    if (e.statt) { var s = el('p', 'su-titel'); s.textContent = T('Meintest du „{wort}“?', { wort: e.statt }); liste.appendChild(s); }
    if (!e.treffer.length) {
      liste.appendChild(el('p', 'su-leer', T('Nichts gefunden.'))); meldung.textContent = T('Nichts gefunden.');
      var u = verweis('/uebersicht/', 'su-alle', null); u.textContent = T('Alle Seiten im Überblick'); liste.appendChild(u); return;
    }
    var ul = el('ul', 'su-treffer');
    e.treffer.slice(0, 12).forEach(function (t) {
      var g = gruppe(t.e.g), li = el('li', 'su-g-' + t.e.g), a = verweis(t.e.u, 'su-seite');
      var kopf = el('span', 'su-kopf'); kopf.appendChild(markiert(el('b'), T(t.e.t), e.worte)); if (t.e.g !== 'caelum' && T(g[1]) !== T(t.e.t)) kopf.appendChild(el('small', null, T(g[1]))); a.appendChild(kopf);
      var text = t.text || (t.unter.length ? '' : t.e.b ? T(t.e.b) : t.e.i ? T(t.e.i) : ''); if (text) a.appendChild(markiert(el('span', 'su-text'), ausschnitt(text, e.worte), e.worte));
      li.appendChild(a);
      t.unter.forEach(function (st) {
        var b = verweis(t.e.u + st.s, 'su-stelle'); b.appendChild(markiert(el('b'), st.h, e.worte)); if (st.t && st.t !== st.h) b.appendChild(markiert(el('span', 'su-text'), ausschnitt(st.t, e.worte), e.worte)); li.appendChild(b);
      });
      ul.appendChild(li);
    });
    liste.appendChild(ul); liste.scrollTop = 0;
    meldung.textContent = T('Treffer: {n}', { n: e.treffer.length });
  }
  function neu() { clearTimeout(uhr); var f = eingabe.value.trim(); if (f === zuletzt && liste.firstChild) return; zuletzt = f; if (roh) zeigen(f); }

  function bauenDialog() {
    var css = el('link'); css.rel = 'stylesheet'; css.href = BASIS + 'suche.css?v=1'; document.head.appendChild(css);
    dialog = el('dialog', 'suche'); dialog.setAttribute('translate', 'no'); dialog.setAttribute('aria-label', T('Suche'));
    var kopf = el('div', 'su-feld'); kopf.setAttribute('role', 'search');
    kopf.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
    eingabe = el('input'); eingabe.type = 'search'; eingabe.autocomplete = 'off'; eingabe.spellcheck = false; eingabe.setAttribute('enterkeyhint', 'search'); eingabe.setAttribute('aria-controls', 'su-liste');
    var zu = el('button', 'su-zu'); zu.type = 'button'; zu.appendChild(el('span', 'su-taste', 'Esc')); zu.appendChild(el('span', 'su-kreuz', '✕')); zu.lastChild.setAttribute('aria-hidden', 'true'); zu.addEventListener('click', function () { dialog.close(); });
    kopf.appendChild(eingabe); kopf.appendChild(zu);
    liste = el('div', 'su-liste'); liste.id = 'su-liste'; liste.tabIndex = -1;
    var fuss = el('div', 'su-fuss'), hilfe = el('span', 'su-hilfe'), alle = verweis('/uebersicht/', 'su-alle');
    meldung = el('span', 'su-meldung'); meldung.setAttribute('role', 'status');
    fuss.appendChild(meldung); fuss.appendChild(hilfe); fuss.appendChild(alle);
    dialog.appendChild(kopf); dialog.appendChild(liste); dialog.appendChild(fuss); document.body.appendChild(dialog);
    dialog.beschriften = function () {
      eingabe.placeholder = T('Was suchst du?'); eingabe.setAttribute('aria-label', T('Was suchst du?')); zu.setAttribute('aria-label', T('Suche schliessen') + ' (Esc)');   // sichtbare Beschriftung „Esc“ muss im vorgelesenen Namen stehen (WCAG 2.5.3)
      hilfe.textContent = T('Pfeiltasten wählen, Enter öffnet, Esc schliesst'); alle.textContent = T('Alle Seiten im Überblick'); dialog.setAttribute('aria-label', T('Suche'));
    };
    eingabe.addEventListener('input', function () { clearTimeout(uhr); uhr = setTimeout(neu, 60); });
    // Klick neben das Fenster schliesst; Pfeile wandern durch die Treffer, Enter im Feld öffnet den ersten
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener('keydown', function (e) {
      var l = Array.from(liste.querySelectorAll('a')), i = l.indexOf(document.activeElement);
      // Esc schliesst immer sofort: ein gefülltes Suchfeld würde sonst zuerst nur geleert
      if (e.key === 'Escape') { e.preventDefault(); dialog.close(); return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); neu(); l = Array.from(liste.querySelectorAll('a')); if (l.length) l[Math.min(l.length - 1, i + 1)].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (i > 0) l[i - 1].focus(); else eingabe.focus(); }
      else if (e.key === 'Enter' && document.activeElement === eingabe) { e.preventDefault(); neu(); var erster = liste.querySelector('.su-treffer a'); if (erster) erster.click(); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && i >= 0) eingabe.focus();   // einfach weitertippen
    });
  }
  function auf(frage) {
    if (typeof HTMLDialogElement !== 'function') { location.href = '/uebersicht/'; return; }
    if (!dialog) bauenDialog();
    dialog.beschriften(); if (typeof frage === 'string') eingabe.value = frage;
    if (!dialog.open) dialog.showModal();
    eingabe.focus(); eingabe.select(); zuletzt = null;
    if (roh) { zeigen(eingabe.value.trim()); return; }
    liste.textContent = ''; liste.appendChild(el('p', 'su-leer', T('Suche wird geladen …')));
    laden().then(function () { zeigen(eingabe.value.trim()); }, function () { liste.textContent = ''; liste.appendChild(el('p', 'su-leer', T('Die Suche konnte nicht geladen werden.'))); });
  }
  document.addEventListener('caelum-sprache', function () { if (dialog) { dialog.beschriften(); if (dialog.open && roh) zeigen(eingabe.value.trim()); } });
  window.CaelumSuche = { auf: auf, zu: function () { if (dialog) dialog.close(); }, suche: function (f) { return laden().then(function () { return suchen(f); }); }, falte: falte };
})();
