// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Sprachwahl für www.caelum.one (Kenny 20.11.2026): Deutsch ist Standard, English direkt wählbar, alle anderen Sprachen über
// eine Suche nach Sprache oder Land (keine grosse Tabelle; Portugiesisch getrennt nach Portugal und Brasilien).
// Übersetzt wird im Browser: Wörterbuch assets/sprachen/<code>.json (deutscher Text → Übersetzung). Kein Google, kein Server.
// Weitere Sprache = neue JSON-Datei + Eintrag „da: true“ in SPRACHEN. Gemerkt wird nur die Wahl (localStorage „caelum-sprache“).
// KI-Beitrag (Claude, GB-7), 20.11.2026 – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  // Basis aus der eigenen Skript-Adresse (Basis-Umbau 21.11.2026, GB-35): auf caelum.one /assets/, auf einem Landeplatz https://www.caelum.one/assets/
  var BASIS_ASSETS = (function () { try { return new URL(".", document.currentScript.src).href; } catch (e) { return "/assets/"; } })();
  // code, Name in der Sprache selbst, deutscher Name, Länder/Suchwörter, da = Übersetzung vorhanden
  var SPRACHEN = [
    ['de', 'Deutsch', 'Deutsch', 'Schweiz Deutschland Österreich Liechtenstein German', true],
    ['en', 'English', 'Englisch', 'USA Vereinigte Staaten Grossbritannien England UK Irland Kanada Australien Neuseeland America', true],
    ['fr', 'Français', 'Französisch', 'Frankreich Schweiz Romandie Belgien Kanada Québec Luxemburg French', true],
    ['it', 'Italiano', 'Italienisch', 'Italien Tessin Schweiz Italy', true],
    ['rm', 'Rumantsch', 'Rätoromanisch', 'Graubünden Schweiz Romansh', false],
    ['es', 'Español', 'Spanisch', 'Spanien Mexiko Argentinien Kolumbien Chile Peru Spain Mexico', true],
    ['pt-PT', 'Português (Portugal)', 'Portugiesisch (Portugal)', 'Portugal Europa europäisch Angola Mosambik Portuguese', true],
    ['pt-BR', 'Português (Brasil)', 'Portugiesisch (Brasilien)', 'Brasilien Brazil brasilianisch Portuguese', false],
    ['nl', 'Nederlands', 'Niederländisch', 'Niederlande Holland Belgien Flandern Dutch', false],
    ['pl', 'Polski', 'Polnisch', 'Polen Poland Polish', false],
    ['cs', 'Čeština', 'Tschechisch', 'Tschechien Czech', false],
    ['sk', 'Slovenčina', 'Slowakisch', 'Slowakei Slovak', false],
    ['hu', 'Magyar', 'Ungarisch', 'Ungarn Hungary Hungarian', false],
    ['ro', 'Română', 'Rumänisch', 'Rumänien Moldau Romania', false],
    ['hr', 'Hrvatski', 'Kroatisch', 'Kroatien Croatia', false],
    ['sr', 'Српски', 'Serbisch', 'Serbien Serbia', false],
    ['sl', 'Slovenščina', 'Slowenisch', 'Slowenien Slovenia', false],
    ['sq', 'Shqip', 'Albanisch', 'Albanien Kosovo Albania', false],
    ['el', 'Ελληνικά', 'Griechisch', 'Griechenland Zypern Greece', false],
    ['tr', 'Türkçe', 'Türkisch', 'Türkei Turkey Turkish', false],
    ['sv', 'Svenska', 'Schwedisch', 'Schweden Sweden', false],
    ['da', 'Dansk', 'Dänisch', 'Dänemark Denmark', false],
    ['no', 'Norsk', 'Norwegisch', 'Norwegen Norway', false],
    ['fi', 'Suomi', 'Finnisch', 'Finnland Finland', false],
    ['uk', 'Українська', 'Ukrainisch', 'Ukraine', false],
    ['ru', 'Русский', 'Russisch', 'Russland Russia', true],
    ['ar', 'العربية', 'Arabisch', 'Ägypten Saudi-Arabien Emirate Marokko Arabic', false],
    ['he', 'עברית', 'Hebräisch', 'Israel Hebrew', false],
    ['fa', 'فارسی', 'Persisch', 'Iran Afghanistan Persian Farsi', false],
    ['hi', 'हिन्दी', 'Hindi', 'Indien India', false],
    ['zh', '中文 (简体)', 'Chinesisch', 'China Taiwan Hongkong Singapur Chinese', true],
    ['ja', '日本語', 'Japanisch', 'Japan Japanese', true],
    ['ko', '한국어', 'Koreanisch', 'Korea Südkorea Korean', false],
    ['th', 'ไทย', 'Thailändisch', 'Thailand Thai', false],
    ['vi', 'Tiếng Việt', 'Vietnamesisch', 'Vietnam Vietnamese', false],
    ['id', 'Bahasa Indonesia', 'Indonesisch', 'Indonesien Indonesia', false]
  ];
  var root = document.documentElement, aktuell = 'de', woerter = null, original = new WeakMap(), attrOriginal = new WeakMap();
  var ATTR = ['aria-label', 'title', 'placeholder', 'alt'];
  function merk(v) { try { if (v === undefined) return localStorage.getItem('caelum-sprache'); localStorage.setItem('caelum-sprache', v); } catch (e) {} return null; }
  // --- Eigene Adressen je Sprache (01.01.2027, KI-Beitrag Claude, GB-7): /en/labor/ ist die englische Fassung von /labor/ ---
  // Die Seiten erzeugt WEBSEITE-APP/sprachseiten.mjs aus den deutschen. Hier steht, was im Browser dazugehört: Die Adresse bestimmt die Sprache,
  // die Sprachwahl führt zur passenden Adresse, und Links führen auf die Fassung in derselben Sprache (sprachen/seiten.json: welche Seiten es gibt).
  var PFADE = { en: 'en', fr: 'fr', it: 'it', es: 'es', pt: 'pt-PT', ru: 'ru', zh: 'zh', ja: 'ja' };
  var hierCaelum = /(^|\.)caelum\.one$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
  var ausPfad = hierCaelum && /^\/(en|fr|it|es|pt|ru|zh|ja)(\/.*)$/.exec(location.pathname), fest = ausPfad ? PFADE[ausPfad[1]] : null;
  var heimPfad = (ausPfad ? ausPfad[2] : location.pathname).replace(/index\.html$/, ''), seiten = null, seitenHolen = null;
  function seitenLaden() {
    if (!hierCaelum) return Promise.resolve(null);
    if (!seitenHolen) seitenHolen = fetch(BASIS_ASSETS + 'sprachen/seiten.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return (seiten = j && j.seiten || null); }).catch(function () { seitenHolen = null; return null; });
    return seitenHolen;
  }
  function adresse(pfad, code) {   // Adresse derselben Seite in einer Sprache; null = gibt es dort nicht
    if (code === 'de') return pfad;
    var k = Object.keys(PFADE).filter(function (x) { return PFADE[x] === code; })[0];
    return k && seiten && seiten.indexOf(pfad) >= 0 ? '/' + k + pfad : null;
  }
  function verweis(a) {
    var m = /^(\/[^?#]*)([?#].*)?$/.exec(a.getAttribute('href') || ''), z = m && m[1].charAt(1) !== '/' ? adresse(m[1].replace(/\/?$/, '/'), fest) : null;
    if (z) a.setAttribute('href', z + (m[2] || ''));
  }
  function verweise(w) {
    if (!fest || !seiten || w.nodeType !== 1) return;
    if (w.matches('a[href^="/"]')) verweis(w);
    w.querySelectorAll('a[href^="/"]').forEach(verweis);
  }
  function sitzung(v) { try { if (v === undefined) return sessionStorage.getItem('caelum-sprache'); sessionStorage.setItem('caelum-sprache', v); } catch (e) {} return null; }
  function eintrag(code) { return SPRACHEN.filter(function (s) { return s[0] === code; })[0]; }

  // --- Zusammengesetzte Texte (25.12.2026, KI-Beitrag Claude, GB-7) ---
  // Vieles steht nie genau so im Wörterbuch, besteht aber aus bekannten Teilen: „1 · Melden“, „S35 · gelb / schwarz“, „6 Rechner“.
  //   1. der ganze Text   2. Zahlen als Platzhalter: Schlüssel „{1} Rechner“, „Version {1}, Stufe {2}“
  //   3. Zeichen am Rand („✓ …“, „… →“, „… (geprüft)“) und Teile an Trennzeichen – nur wenn jeder Teil bekannt oder neutral ist.
  // Nie halb übersetzt: Fehlt ein Teil, bleibt der ganze Text Deutsch und der Browser-Prüfer meldet ihn.
  var ZAHL = /\d+(?:[.,’'\u00a0\u202f]\d+)*/g, TRENNER = [' · ', ' | ', ' – ', ': ', ' → ', ' / ', ' + ', ', '], gefunden = new Map();
  // Namen, die in jeder Sprache gleich bleiben (auch als Teil: „Caelum Cut · Web“)
  var NAMEN = /\b(?:Caelum(?: (?:Cut|QR|Gravur|Viewer|3D-Viewer|Creator|Spielkasten|Motion Studio|Motion|Station|GmbH|Analyse|Rorschach|RE-PLAY|Vision|Flash|Atlas|Online|Webdesigner))?|CAELUM(?: Pandora)?|Pandora|Good Goose|Unity|Blender|GitHub|Windows|Android|Linux|Claude(?: Code)?|ChatGPT|Codex|xTool)\b/g;
  var DATUM = /(?:[A-Za-zÀ-ÿ]{3,10}\.? \d{1,2}|\d{1,2}\.?(?: de)? [A-Za-zÀ-ÿ]{3,10}\.?)(?:,| de)? \d{4}(?:,? \d{1,2}:\d\d(?::\d\d)?(?: ?[AP]M)?)?/g;   // „Dec 22, 2026, 10:07 AM“, „22 déc. 2026“
  // neutral = nichts zu übersetzen: Namen, Dateien und Adressen, Zahlen, Masse, Kürzel in Grossbuchstaben (USB, S35), Farbwerte, Kennungen mit Ziffern
  function neutral(p) {
    p = p.replace(NAMEN, '').replace(DATUM, '').replace(/[^\s()„“"]+\.[A-Za-z0-9]{2,5}(?![\wÀ-ÿ])/g, '');
    if (/[a-zà-öø-ÿ]{5}/.test(p) && !/\d/.test(p)) return false;   // schneller Weg: ein gewöhnliches Wort
    return !/[A-Za-zÀ-ÖØ-öø-ÿ]{2}/.test(p.replace(/#[0-9a-f]{3,8}\b/gi, '').replace(/\b(?:mm|cm|km|kg|ms|min|px|dpi|fps|dB|k?Hz|MHz|GHz|kB|k?bit(?:\/s)?|Mbit(?:\/s)?)\b/g, '')
      .replace(/[\w.-]*\d[\w.-]*/g, '').replace(/(^|[^A-Za-zÀ-ÿ])[A-Z][A-Z0-9.+-]*(?![A-Za-zÀ-ÿ])/g, '$1'));
  }
  function teil(p, tiefe) { p = p.trim(); return typeof woerter[p] === 'string' ? woerter[p] : !p || neutral(p) ? p : finde(p, tiefe); }
  function suche(t, tiefe) {
    var u = woerter[t], m, a, b, i;
    if (typeof u === 'string') return u;
    if (nurGanze || t.length > 260 || tiefe > 4) return null;
    if (/\d/.test(t)) {
      var zahlen = []; u = woerter[t.replace(ZAHL, function (z) { zahlen.push(z); return '{' + zahlen.length + '}'; })];
      if (typeof u === 'string') return u.replace(/\{(\d+)\}/g, function (x, n) { return zahlen[n - 1] === undefined ? x : zahlen[n - 1]; });
    }
    if ((m = /^([·•✓✕×▶●■◆→←↔↕⟳＋+:–]+\s*|[A-Z0-9]{1,2}[.)]\s+|[a-z]\d{2}\s+)(.+)$/.exec(t)) && (a = teil(m[2], tiefe + 1)) !== null) return m[1] + a;
    if ((m = /^(.+?)(\s*[·→←▶⟳:…]+)$/.exec(t)) && (a = teil(m[1], tiefe + 1)) !== null) return a + m[2];
    if ((m = /^(.+?)\s*\(([^()]+)\)$/.exec(t)) && (a = teil(m[1], tiefe + 1)) !== null && (b = teil(m[2], tiefe + 1)) !== null) return a + ' (' + b + ')';
    if ((m = /^(.*[A-Za-zÀ-ÿ–\d)]) (\d+(?:[.,]\d+)?[ \u00a0]?(?:[kMGT]?B|[kMG]?bit\/s|mm|cm|km|m|kW|W|V|A|°C|%|ms|s|min))$/.exec(t)) && (a = teil(m[1], tiefe + 1)) !== null) return a + ' ' + m[2];   // „Master 150 GB“
    for (i = 0; i < TRENNER.length; i++) {
      if (t.indexOf(TRENNER[i]) < 0) continue;
      var stuecke = t.split(TRENNER[i]), aus = [], k;
      for (k = 0; k < stuecke.length; k++) { a = teil(stuecke[k], tiefe + 1); if (a === null) break; aus.push(a); }
      if (k === stuecke.length) return aus.join(TRENNER[i]);
    }
    return null;
  }
  var nurGanze = root.getAttribute('data-nur-deutsch') === '';   // Rechtsseiten: nie Teile eines Rechtstexts übersetzen
  function finde(t, tiefe) {
    if (!woerter) return null;
    if (t.length > 600) return typeof woerter[t] === 'string' ? woerter[t] : null;   // lange Texte (Protokolle, Schlüssel) nie zerlegen
    if (gefunden.has(t)) return gefunden.get(t);
    var u = neutral(t) && typeof woerter[t] !== 'string' ? null : suche(t, tiefe || 0);
    if (gefunden.size > 6000) gefunden.clear();   // lebende Anzeigen (Protokolle, Zähler) dürfen den Speicher nicht füllen
    gefunden.set(t, u); return u;
  }

  // --- Übersetzen: jeder Textknoten / jedes Attribut, dessen deutscher Text im Wörterbuch steht ---
  function uebersetzeKnoten(n) {
    var o = original.has(n) ? original.get(n) : n.nodeValue, t = o.replace(/\s+/g, ' ').trim();
    if (!t || fest && n.parentElement && n.parentElement.hasAttribute('data-fertig')) return;   // Sprachseite: schon übersetzt, das Ergebnis ist selbst ein Schlüssel
    if (aktuell === 'de' || !woerter) { if (original.has(n)) n.nodeValue = o; return; }
    var u = finde(t); if (u === null) return;
    if (!original.has(n)) original.set(n, o);
    var vorne = o.match(/^\s*/)[0], hinten = o.match(/\s*$/)[0];
    if (/^(zh|ja|ko)$/.test(aktuell)) {   // keine Leerzeichen zwischen chinesischen/japanischen Zeichen
      if (/[　-鿿＀-￯]$/.test(u)) hinten = '';
      if (/^[　-鿿＀-￯]/.test(u)) vorne = '';
    }
    n.nodeValue = vorne + u + hinten;
  }
  function uebersetzeAttr(el) {
    if (fest && el.hasAttribute('data-fertig')) return;
    var gemerkt = attrOriginal.get(el) || {};
    ATTR.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var o = a in gemerkt ? gemerkt[a] : el.getAttribute(a), t = o.replace(/\s+/g, ' ').trim();
      if (aktuell === 'de' || !woerter) { if (a in gemerkt) el.setAttribute(a, o); return; }
      var u = finde(t); if (u === null) return;
      gemerkt[a] = o; attrOriginal.set(el, gemerkt); el.setAttribute(a, u);
    });
  }
  var BLEIBT = 'script,style,.sprache-wahl,.code-fassung,.code-leiste,[translate="no"]';
  // Rechtsseiten: im Hauptteil wird kein einziges Wort übersetzt (vorher stand für englische Besucher „or“ mitten im deutschen Text), nur der Hinweis oben
  function bleibt(e) { return !e || e.closest(BLEIBT) || nurGanze && e.closest('main') && !e.closest('.sprache-hinweis'); }
  function durch(wurzel) {
    if (wurzel.nodeType === 3) { if (!bleibt(wurzel.parentElement)) uebersetzeKnoten(wurzel); return; }
    if (wurzel.nodeType !== 1 || bleibt(wurzel)) return;
    var w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n = wurzel;
    do {
      if (n.nodeType === 1) { if (!bleibt(n)) uebersetzeAttr(n); }
      else if (!bleibt(n.parentElement)) uebersetzeKnoten(n);
    } while ((n = w.nextNode()));
  }
  var HINWEIS = root.getAttribute('data-nur-deutsch') === 'vorerst' ? 'Diese Seite gibt es vorerst nur auf Deutsch.' : 'Diese Seite gibt es nur auf Deutsch. Rechtlich gilt die deutsche Fassung.';
  var titelDe = document.title, beschr = document.querySelector('meta[name="description"]'), beschrDe = beschr ? beschr.content : '';
  function anwenden() {
    root.lang = aktuell === 'de' ? 'de-CH' : aktuell;
    root.dir = /^(ar|he|fa)$/.test(aktuell) ? 'rtl' : 'ltr';
    document.title = (aktuell !== 'de' && finde(titelDe)) || titelDe;
    if (beschr) beschr.content = (aktuell !== 'de' && finde(beschrDe)) || beschrDe;
    // Rechtsseiten (<html data-nur-deutsch>): Text bleibt Deutsch, nur Kopf und Fuss werden übersetzt – oben ein Hinweis
    if (root.hasAttribute('data-nur-deutsch')) {
      var h = document.querySelector('.sprache-hinweis'), ziel = document.querySelector('main .wrap, main');
      var m = document.querySelector('main'); if (m && nurGanze) m.lang = 'de';   // Vorlesen: der Text bleibt Deutsch
      if (aktuell === 'de') { if (h) h.remove(); }
      else if (!h && ziel) { h = document.createElement('p'); h.className = 'sprache-hinweis'; h.setAttribute('role', 'note'); h.textContent = HINWEIS; ziel.insertBefore(h, ziel.firstChild); }
    }
    durch(document.body);
    knopfText(); sprungText();
    document.dispatchEvent(new CustomEvent('caelum-sprache', { detail: { code: aktuell } }));
  }
  var beobachter = new MutationObserver(function (liste) {
    if (aktuell === 'de') return;
    liste.forEach(function (m) { m.addedNodes.forEach(function (n) { verweise(n); durch(n); }); });
  });
  beobachter.observe(document.body, { childList: true, subtree: true });

  // Wahl durch den Besucher: merken und zur Adresse in dieser Sprache gehen. Gibt es keine, übersetzt die Seite sich an Ort und Stelle.
  function waehle(code) {
    var e = eintrag(code); if (!e || !e[4]) return;
    merk(code); sitzung(code);
    if (!hierCaelum) { lade(code); return; }
    seitenLaden().then(function () {
      var z = adresse(heimPfad, code);
      if (z && z !== location.pathname.replace(/index\.html$/, '') && (fest || code !== 'de')) location.assign(z + location.search + location.hash); else lade(code);
    });
  }
  function lade(code) {
    aktuell = code;
    if (code === 'de') { woerter = null; anwenden(); return; }
    fetch(BASIS_ASSETS + 'sprachen/' + code + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
      .then(function (j) { woerter = j; gefunden.clear(); anwenden(); })
      .catch(function () { if (fest) return; aktuell = 'de'; woerter = null; anwenden(); });
  }

  // --- Auswahl im Kopf ---
  // Stile in assets/sprache.css (eigene Datei wegen der strengen CSP der Unterseiten: style-src 'self', S46)
  if (!document.querySelector('link[data-caelum="assets/sprache.css"]')) {
    var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = BASIS_ASSETS + 'sprache.css?v=4'; css.setAttribute('data-caelum', 'assets/sprache.css');
    document.head.appendChild(css);
  }

  var knopf = document.createElement('button'); knopf.type = 'button'; knopf.className = 'sprache-knopf';
  knopf.setAttribute('aria-haspopup', 'dialog'); knopf.setAttribute('aria-expanded', 'false');
  knopf.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9s1.3-6.4 3.9-9z"/></svg><span></span>';
  // 24.11.2026 Lighthouse: der sichtbare Code (DE) muss im Namen stehen → „DE · Sprache: Deutsch“
  function knopfText() { var code = aktuell === 'de' ? 'DE' : aktuell.toUpperCase().replace('PT-', 'PT·'); knopf.querySelector('span').textContent = code; knopf.setAttribute('aria-label', code + ' · ' + (aktuell === 'de' ? 'Sprache' : (woerter && woerter['Sprache']) || 'Language') + ': ' + eintrag(aktuell)[1]); }
  // 25.11.2026 CLS: Grundmasse des Knopfs stehen schon im statischen recht.css, das Symbol hat feste 15 px (sonst 300 × 150 bis sprache.css da ist)
  var nav = document.querySelector('header nav');

  // --- Suche über die ganze Seite (25.12.2026, KI-Beitrag Claude, GB-7): Lupe im Kopf, Strg+K, „/“ ---
  // Nur Knopf und Tastatur stehen hier; assets/suche.js (Fenster, Verzeichnis) lädt erst beim ersten Öffnen.
  var suchSkript = null;
  function suchen(frage) {
    if (!suchSkript) suchSkript = new Promise(function (ok, nein) {
      var s = document.createElement('script'); s.src = BASIS_ASSETS + 'suche.js?v=1'; s.onload = ok;
      s.onerror = function () { suchSkript = null; nein(); }; document.head.appendChild(s);
    });
    return suchSkript.then(function () { window.CaelumSuche.auf(typeof frage === 'string' ? frage : undefined); }, function () { location.href = '/uebersicht/'; });
  }
  var aufCaelum = /(^|\.)caelum\.one$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);   // auf Landeplätzen (oneunitedflower.ch) gibt es das Verzeichnis nicht
  if (aufCaelum) {
    if (nav) {
      var lupe = document.createElement('button'); lupe.type = 'button'; lupe.className = 'such-knopf';
      lupe.setAttribute('aria-label', 'Suche'); lupe.setAttribute('title', 'Suche'); lupe.setAttribute('aria-keyshortcuts', 'Control+K'); lupe.setAttribute('aria-haspopup', 'dialog');
      lupe.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
      lupe.addEventListener('click', suchen); nav.appendChild(lupe);
    }
    document.addEventListener('click', function (e) { var k = e.target.closest && e.target.closest('[data-suche-auf]'); if (k) { e.preventDefault(); suchen(k.getAttribute('data-suche-auf') || undefined); } });
    document.addEventListener('keydown', function (e) {
      var a = document.activeElement, tippt = a && a !== document.body && (/^(INPUT|TEXTAREA|SELECT|CANVAS|IFRAME)$/.test(a.tagName) || a.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k' || e.key === '/' && !tippt && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); suchen(); }
    });
    // „/labor/linux/vm“ über der Überschrift: jeder Teil führt auf seine Seite
    var pfad = document.querySelector('.kopf .ueber');
    if (pfad && /^\/[a-z0-9-]+(\/[a-z0-9-]+)+$/.test(pfad.textContent.trim())) {
      var teile = pfad.textContent.trim().split('/').slice(1), weg = ''; pfad.textContent = ''; pfad.setAttribute('translate', 'no');   // Adressen bleiben in jeder Sprache gleich
      teile.forEach(function (x, i) { weg += '/' + x; pfad.append('/'); if (i === teile.length - 1) { pfad.append(x); return; } var l = document.createElement('a'); l.href = weg + '/'; l.textContent = x; pfad.appendChild(l); });
    }
  }
  if (nav) nav.appendChild(knopf);

  // --- „Zum Inhalt springen“ (Tastatur, WCAG 2.4.1) – KI-Beitrag Claude, 16.12.2026 ---
  // Erster Tab-Halt jeder Seite, unsichtbar bis zum Fokus. Lage nur über el.style (CSSOM ist mit style-src 'self' erlaubt) und
  // position: fixed, damit nichts springt, solange sprache.css noch lädt. Text je Sprache hier, nicht im Wörterbuch.
  var SPRUNG = { de: 'Zum Inhalt springen', en: 'Skip to content', fr: 'Aller au contenu', it: 'Vai al contenuto', es: 'Saltar al contenido',
    'pt-PT': 'Saltar para o conteúdo', ru: 'Перейти к содержанию', zh: '跳到正文', ja: '本文へ移動' };
  var sprungZiel = document.querySelector('main'), sprung = null;
  if (sprungZiel && !document.querySelector('.sprung-inhalt')) {
    if (!sprungZiel.id) sprungZiel.id = 'inhalt';
    sprung = document.createElement('a'); sprung.className = 'sprung-inhalt'; sprung.href = '#' + sprungZiel.id;
    var sst = sprung.style;
    sst.position = 'fixed'; sst.left = '8px'; sst.top = '8px'; sst.zIndex = '1000'; sst.padding = '8px 14px'; sst.borderRadius = '8px';
    sst.background = '#1F1E1D'; sst.color = '#F5F3EE'; sst.textDecoration = 'none'; sst.font = '600 14px system-ui, sans-serif';
    sst.outline = '2px solid #E8C547'; sst.outlineOffset = '2px'; sst.transform = 'translateY(-200%)';
    sprung.addEventListener('focus', function () { sst.transform = 'none'; });
    sprung.addEventListener('blur', function () { sst.transform = 'translateY(-200%)'; });
    sprung.addEventListener('click', function (e) {
      e.preventDefault();
      if (!sprungZiel.hasAttribute('tabindex')) { sprungZiel.setAttribute('tabindex', '-1'); sprungZiel.style.outline = 'none'; }
      sprungZiel.focus(); sprungZiel.scrollIntoView();
    });
    document.body.insertBefore(sprung, document.body.firstChild);
  }
  function sprungText() { if (sprung) { sprung.textContent = SPRUNG[aktuell] || SPRUNG.en; sprung.lang = aktuell === 'de' ? 'de' : aktuell; } }
  sprungText();

  var wahl = document.createElement('div'); wahl.className = 'sprache-wahl'; wahl.hidden = true;
  wahl.setAttribute('role', 'dialog'); wahl.setAttribute('aria-label', 'Sprache / Language');
  document.body.appendChild(wahl);
  var rollZeit = 0;
  wahl.addEventListener('scroll', function () { wahl.classList.add('rollt'); clearTimeout(rollZeit); rollZeit = setTimeout(function () { wahl.classList.remove('rollt'); }, 900); }, { passive: true });
  function sprKnopf(e) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'spr'; b.lang = e[0];
    b.innerHTML = '<span></span><small></small>';
    b.firstChild.textContent = e[1]; b.lastChild.textContent = e[4] ? (e[0] === 'de' ? 'Standard' : '') : 'folgt · soon';
    if (!e[4]) b.disabled = true;
    b.setAttribute('aria-pressed', String(aktuell === e[0]));
    b.onclick = function () { waehle(e[0]); zu(); };
    return b;
  }
  function bauen() {
    wahl.textContent = '';
    var k = document.createElement('div'); k.className = 'kopf'; k.textContent = 'Sprache · Language'; wahl.appendChild(k);
    var zwei = document.createElement('div'); zwei.className = 'zwei';
    zwei.appendChild(sprKnopf(eintrag('de'))); zwei.appendChild(sprKnopf(eintrag('en'))); wahl.appendChild(zwei);
    var kugelOrt = document.createElement('div'); wahl.appendChild(kugelOrt);
    var such = document.createElement('input'); such.type = 'search'; such.placeholder = 'Andere Sprache oder Land suchen …';
    such.setAttribute('aria-label', 'Sprache oder Land suchen'); wahl.appendChild(such);
    var treffer = document.createElement('div'); treffer.className = 'treffer'; treffer.setAttribute('aria-live', 'polite'); wahl.appendChild(treffer);
    such.oninput = function () {
      treffer.textContent = '';
      var q = such.value.trim().toLowerCase(); if (q.length < 2) return;
      SPRACHEN.filter(function (s) { return s[0] !== 'de' && s[0] !== 'en' && (s[1] + ' ' + s[2] + ' ' + s[3] + ' ' + s[0]).toLowerCase().indexOf(q) >= 0; })
        .slice(0, 5).forEach(function (s) { var b = sprKnopf(s); b.lastChild.textContent = (s[4] ? '' : 'folgt · ') + s[2]; treffer.appendChild(b); });
      if (!treffer.firstChild) { var p = document.createElement('div'); p.style.color = 'var(--muted)'; p.textContent = 'Nichts gefunden · nothing found'; treffer.appendChild(p); }
    };
    var opt = document.createElement('div'); opt.className = 'optionen';
    opt.appendChild(haken('Sprache des Browsers verwenden', 'Beim ersten Besuch automatisch wählen, wenn vorhanden', 'caelum-sprache-auto', false));
    opt.appendChild(haken('Weltkugel zum Auswählen', 'Region auf dem Globus antippen und hineinzoomen', 'caelum-sprache-kugel', false, function () { kugel(kugelOrt, kugelAn()); }));
    opt.appendChild(haken('Technisch: der Mond', 'Bereiche als Segmente, Krater zeigen die Seite als Code', 'caelum-sprache-mond', false, function () { kugel(kugelOrt, kugelAn()); }));
    wahl.appendChild(opt);
    kugel(kugelOrt, kugelAn());
    return such;
  }
  function haken(titel, info, schluessel, bald, geaendert) {
    var l = document.createElement('label'); if (bald) l.className = 'bald';
    var c = document.createElement('input'); c.type = 'checkbox'; c.disabled = !!bald;
    try { if (schluessel) c.checked = localStorage.getItem(schluessel) === '1'; } catch (e) {}
    c.onchange = function () { try { localStorage.setItem(schluessel, c.checked ? '1' : '0'); } catch (e) {} if (geaendert) geaendert(c.checked); };
    var t = document.createElement('span'); t.innerHTML = '<b></b><br><small></small>';
    t.querySelector('b').textContent = titel + (bald ? ' · bald' : ''); t.querySelector('b').style.fontWeight = '500';
    t.querySelector('small').textContent = info; t.querySelector('small').style.color = 'var(--muted)';
    l.appendChild(c); l.appendChild(t); return l;
  }
  // --- Weltkugel (assets/weltkugel.js, erst beim Einschalten geladen) ---
  var kugelJetzt = null, kugelSkript = null;
  function gesetzt(k) { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } }
  function kugelAn() { return gesetzt('caelum-sprache-kugel') || gesetzt('caelum-sprache-mond'); }
  // --- Seite als Code (assets/als-code.js, erst bei der ersten Wahl geladen) ---
  var codeSkript = null;
  function codeLaden() {
    if (!codeSkript) codeSkript = new Promise(function (ok, nein) {
      var s = document.createElement('script'); s.src = BASIS_ASSETS + 'als-code.js?v=4'; s.onload = ok;
      s.onerror = function () { codeSkript = null; nein(); }; document.head.appendChild(s);
    });
    return codeSkript;
  }
  function waehleCode(c) {
    if (!c) { if (window.CaelumCode) window.CaelumCode.aus(); zu(); return; }
    codeLaden().then(function () { window.CaelumCode.zeige(c); zu(); });
  }
  function kugelWeg() { if (kugelJetzt) { kugelJetzt.zerstoere(); kugelJetzt = null; } wahl.classList.remove('mit-kugel'); }
  function kugel(ort, an) {
    kugelWeg(); if (!an) return;
    wahl.classList.add('mit-kugel');
    if (!kugelSkript) kugelSkript = new Promise(function (ok, nein) {
      var s = document.createElement('script'); s.src = BASIS_ASSETS + 'weltkugel.js?v=6'; s.onload = ok;
      s.onerror = function () { kugelSkript = null; nein(); }; document.head.appendChild(s);
    });
    kugelSkript.then(function () {
      if (wahl.hidden || !ort.isConnected || kugelJetzt) return;
      kugelJetzt = window.CaelumWeltkugel.erstelle(ort, {
        art: gesetzt('caelum-sprache-mond') ? 'mond' : 'welt', liste: SPRACHEN, aktuell: function () { return aktuell; }, knopf: sprKnopf,
        waehleCode: waehleCode, code: function () { return window.CaelumCode ? window.CaelumCode.aktuell() : null; },
        offen: function () { return window.CaelumZeichen ? window.CaelumZeichen.offen() : null; }
      });
    }).catch(function (e) { if (e) console.error('Weltkugel:', e); wahl.classList.remove('mit-kugel'); });
  }
  function auf() {
    var such = bauen(); wahl.hidden = false; knopf.setAttribute('aria-expanded', 'true');
    var r = knopf.getBoundingClientRect(); wahl.style.top = Math.round(r.bottom + 10) + 'px';
    (wahl.querySelector('[aria-pressed="true"]') || such).focus({ preventScroll: true });
  }
  function zu() { if (wahl.hidden) return; kugelWeg(); wahl.hidden = true; knopf.setAttribute('aria-expanded', 'false'); }
  knopf.addEventListener('click', function () { if (wahl.hidden) auf(); else zu(); });
  document.addEventListener('pointerdown', function (e) { if (!wahl.hidden && !wahl.contains(e.target) && !knopf.contains(e.target)) zu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !wahl.hidden) { zu(); knopf.focus(); } });
  addEventListener('scroll', zu, { passive: true });

  // --- Start: gemerkte Wahl, sonst (wenn Haken gesetzt) Browser-Sprache, sonst Deutsch ---
  // Die Adresse geht vor (/en/…). Von dort auf eine Seite ohne eigene Fassung (Recht): Die Sprache gilt für diesen Besuch weiter.
  var start = fest || merk() || sitzung();
  if (!start) { try { if (localStorage.getItem('caelum-sprache-auto') === '1') { var b = (navigator.languages || [navigator.language || 'de'])[0]; start = (eintrag(b) || eintrag(b.slice(0, 2)) || ['de'])[0]; } } catch (e) {} }
  if (fest) {
    aktuell = fest; sitzung(fest);
    seitenLaden().then(function () { verweise(document.body); });
    // Links, die ein Skript erst nachträglich setzt: beim Klick nachziehen
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="/"]'); if (a && seiten) verweis(a); }, true);
  }
  knopfText();
  if (start && start !== 'de') lade(start);
  // Sätze mit Platzhalter für Skripte: CaelumSprache.t('Der Bereich {name} ist offen …', { name: 'Studio' }) – Schlüssel = deutscher Satz im Wörterbuch
  function t(de, werte) {
    var s = aktuell !== 'de' && woerter ? finde(de) : de; if (s === null) s = de;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return werte && k in werte ? werte[k] : m; });
  }
  window.CaelumSprache = { waehle: waehle, aktuell: function () { return aktuell; }, t: t, liste: SPRACHEN, fest: fest, heimPfad: heimPfad, auf: auf, zu: zu, suchen: suchen, kugel: function () { return kugelJetzt; }, code: waehleCode,
    neutral: neutral, uebersetzt: function (n, attr) { return attr ? attr in (attrOriginal.get(n) || {}) : original.has(n); } };   // für den Browser-Prüfer: hat die Sprachwahl diesen Text angefasst?

  // Zugang: Kästen, die seitlich scrollen (Tabellen, Code), sind auch mit der Tastatur erreichbar (WCAG 2.1.1; Safari macht das nicht von selbst)
  function querKaesten() {
    var l = document.querySelectorAll('main pre, main [class*="tab"], main [class*="rahmen"], main [class*="matrix"], main [class*="raster"], main [class*="ergebnis"], main [class*="bahn"]');
    for (var i = 0; i < l.length; i++) {
      var e = l[i], quer = e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX);
      if (quer && !e.hasAttribute('tabindex') && !e.querySelector('a[href],button,input,select,textarea,summary,[tabindex]')) { e.tabIndex = 0; e.setAttribute('data-quer', ''); }
      else if (!quer && e.hasAttribute('data-quer')) { e.removeAttribute('tabindex'); e.removeAttribute('data-quer'); }
    }
  }
  var querUhr; function querBald() { clearTimeout(querUhr); querUhr = setTimeout(querKaesten, 400); }
  addEventListener('load', querBald); addEventListener('resize', querBald); document.addEventListener('toggle', querBald, true); document.addEventListener('caelum-sprache', querBald); document.addEventListener('click', querBald);
})();
