// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/goose/ – Goose-Terminal zum Ausprobieren (Wunsch Kenny 21.12.2026: „goose hat einen eigenen Terminal und online wird gezeigt,
// wie diese KI bereits funktioniert“). Läuft ganz im Browser: dieselbe Regel wie der Deuter von Goose (Stufe L1, Lernen ohne
// Sprachmodell) mit denselben Befehlen, Stichwörtern und bestätigten Beispielen – öffentlich gesäubert (keine Gerätenamen, Adressen,
// Pfade). Es wird nichts ausgeführt und nichts gesendet. Dazu das echte Ergebnis der Abnahme vom 19.12.2026.
// KI-Beitrag (Claude, GB-7), 21.12.2026 – Freigabe durch Kenny Looser (GB-8) ausstehend.
// 23.12.2026 (Claude Opus 5.6, GB-7, Auftrag Kenny „angleichen“): Regel wie die Leitstelle seit 22.12. – freigegeben wird nur mit dem
// wörtlichen „ja“, allgemeine Wörter allein und Stichwörter zweier Befehle ⇒ nachfragen, genau bestätigte Sätze gelten zuerst.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }

  // Befehle, Stichwörter (mehrsprachig) und bestätigtes Lexikon – wie auf der Leitstelle (goose-agent konfig/l1), gesäubert.
  var SAETZE = {"rechner": {"nurLesen": false, "befehle": {"status": ["status", "zustand", "state", "estado", "etat", "server", "servidor", "serveur", "rechner", "wie gehts", "wie geht", "how is"], "tmux-liste": ["tmux", "trio", "quattro", "terminal", "sitzung", "sitzungen", "session", "sessions", "sesiones"], "modelle": ["modell", "modelle", "model", "models", "modelos", "modele", "ki", "ai", "ia", "geladen", "loaded", "cargados", "charges"], "spiegel-an": ["spiegeln", "spiegel an", "mirror", "zeig handy", "handy zeigen", "show phone", "espejo", "miroir", "zeig", "show"], "spiegel-aus": ["spiegel aus", "spiegel zu", "handy zu", "mirror off", "stop mirror", "beenden", "aus", "off"], "weiter": ["weiter", "weitermachen", "fortfahren", "continue", "go on", "next", "nachste", "sigue", "seguir", "continuer", "suite"], "ja": ["ja", "jawohl", "yes", "yep", "oui", "si", "los", "ok", "okay", "passt", "do it", "go", "klar", "gerne", "freigeben", "d accord"], "nein": ["nein", "nee", "ne", "no", "nope", "non", "stopp", "stop", "lass", "abbrechen", "cancel", "halt", "nicht"], "unklar": []}, "lexikon": [["korrekt vorbereitet", "ja"], ["3 ausführen", "ja"], ["Los", "ja"], ["passt so", "ja"], ["mach weiter", "weiter"], ["weiter deine kontrolle", "weiter"], ["lass das", "nein"], ["stopp", "nein"], ["handy zeigen", "spiegel-an"], ["handy zu", "spiegel-aus"], ["was läuft im trio", "tmux-liste"], ["zeig quattro", "tmux-liste"], ["wie gehts dem server", "status"], ["welche ki ist wach", "modelle"], ["blabla", "unklar"]]}, "unity": {"nurLesen": true, "befehle": {"unity-status": ["lauft", "bereit", "wach", "ready", "pret", "listo", "editor", "status"], "unity-fehler": ["fehler", "error", "errors", "warnung", "warnungen", "warning", "warnings", "meldung", "meldungen", "konsole", "console", "erreur", "erreurs", "errores", "meckert"], "unity-szene": ["szene", "szenen", "scene", "scenes", "escena", "escenas", "offen", "open", "ouverte", "abierta"], "unity-hierarchie": ["hierarchie", "hierarchy", "hierarchia", "baum", "tree", "arbre", "arbol"], "unity-objekt": ["objekt", "object", "objet", "objeto", "gameobject", "finde", "find", "wo ist", "where is", "trouve", "busca el objeto"], "unity-komponente": ["komponente", "komponenten", "component", "components", "composant", "componente", "componentes", "transform", "rigidbody", "collider", "werte", "values", "valeurs", "valores"], "unity-suche": ["such", "suche", "search", "cherche", "busca", "buscar", "prefab", "prefabs", "material", "materialien", "textur", "texture", "texturen", "textures", "asset", "assets"], "unity-tests": ["test", "tests", "pruebas", "prueba", "grun", "durch", "passed", "bestanden"], "unity-build-status": ["build", "builds", "gebaut", "compilation", "compilacion"], "unity-pakete": ["paket", "pakete", "package", "packages", "paquete", "paquetes", "paquet", "paquets"], "unklar": []}, "lexikon": [["was meckert unity", "unity-fehler"], ["rote meldungen", "unity-fehler"], ["zeig die szene", "unity-szene"], ["ist unity wach", "unity-status"], ["was hängt alles drin", "unity-hierarchie"], ["wo ist die gans im level", "unity-objekt"], ["was steht im transform", "unity-komponente"], ["such das material", "unity-suche"], ["sind die tests grün", "unity-tests"], ["wie weit ist der build", "unity-build-status"], ["welche pakete hat die werkbank", "unity-pakete"], ["bau mir ein level", "unklar"], ["lösch das objekt", "unklar"]]}};

  // ---------- Deuter (gleiche Regel wie Deuter.cs) ----------
  var SCHWELLE = 0.60, ABSTAND = 0.12;
  var AENDER = ['losch', 'losche', 'entfern', 'delete', 'remove', 'borra', 'supprim', 'bau ', 'erstell', 'create', 'crea',
    'anleg', 'ander', 'aender', 'change', 'modif', 'start', 'run', 'ausfuhr', 'ausfuehr', 'fuhr aus', 'fuehr aus', 'ejecut', 'lanc',
    'speicher', 'save', 'loesch'];
  var FALTEN = { 'ä': 'a', 'à': 'a', 'á': 'a', 'â': 'a', 'ã': 'a', 'å': 'a', 'ö': 'o', 'ò': 'o', 'ó': 'o', 'ô': 'o', 'õ': 'o',
    'ü': 'u', 'ù': 'u', 'ú': 'u', 'û': 'u', 'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
    'ç': 'c', 'ñ': 'n', 'ý': 'y', 'ÿ': 'y' };

  function normal(s) {
    s = String(s).toLowerCase().replace(/ß/g, 'ss');
    var t = '';
    for (var i = 0; i < s.length; i++) { var c = FALTEN[s[i]] || s[i]; t += /[\p{L}\p{N}]/u.test(c) ? c : ' '; }
    return t.replace(/(\p{L})\1{2,}/gu, '$1$1').replace(/\s+/g, ' ').trim();
  }
  function woerter(n) { return n.length ? n.split(' ') : []; }
  function editierabstand(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      var k = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + k);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  function gleich(a, b) {
    if (a === b) return true;
    var m = Math.min(a.length, b.length); if (m < 4) return false;
    var erlaubt = m >= 8 ? 2 : 1;
    if (Math.abs(a.length - b.length) > erlaubt) return false;
    return editierabstand(a, b) <= erlaubt;
  }
  function dreier(s) { var t = ' ' + s + ' ', h = {}; for (var i = 0; i + 3 <= t.length; i++) h[t.substr(i, 3)] = 1; return h; }
  function aehnlich(a, b) {
    if (!a.length || !b.length) return 0;
    var da = dreier(a), db = dreier(b), na = Object.keys(da).length, nb = Object.keys(db).length, gem = 0;
    Object.keys(da).forEach(function (k) { if (db[k]) gem++; });
    var dice = 2 * gem / (na + nb);
    var wa = woerter(a), wb = woerter(b);
    var ta = wa.filter(function (x) { return wb.some(function (y) { return gleich(x, y); }); }).length;
    var tb = wb.filter(function (y) { return wa.some(function (x) { return gleich(x, y); }); }).length;
    var p = ta / wa.length, r = tb / wb.length, f1 = p + r === 0 ? 0 : 2 * p * r / (p + r);
    return 0.5 * dice + 0.5 * f1;
  }
  // Welche Wortstellen des Satzes ein Stichwort abdeckt (leer = kein Treffer)
  function stichTreffer(satz, stich) {
    var teile = woerter(normal(stich)); if (!teile.length) return [];
    for (var i = 0; i + teile.length <= satz.length; i++) {
      var ok = true;
      for (var j = 0; j < teile.length && ok; j++) ok = gleich(satz[i + j], teile[j]);
      if (ok) return teile.map(function (_, k) { return i + k; });
    }
    return [];
  }
  // Allgemeine Wörter zeigen auf einen Befehl, entscheiden aber allein nur in Sätzen bis 2 Wörter („server?“).
  var ALLGEMEIN = ['server', 'servidor', 'serveur', 'rechner', 'wie gehts', 'wie geht', 'how is', 'ki', 'ai', 'ia'], ALLGEMEIN_WERT = 0.5;
  function deuten(eingabe, s) {
    var n = normal(eingabe), w = woerter(n);
    if (!w.length) return { befehl: 'unklar', wert: 0, art: 'leer' };
    if (n === 'ja') return { befehl: 'ja', wert: 1, art: 'erkannt' };
    var genau = [];
    s.lexikon.forEach(function (z) { if (normal(z[0]) === n && genau.indexOf(z[1]) < 0) genau.push(z[1]); });
    if (genau.length === 1 && genau[0] !== 'ja') return { befehl: genau[0], wert: 1, art: 'erkannt', wie: { genau: true } };
    if (s.nurLesen && AENDER.some(function (v) { return (' ' + n + ' ').indexOf(' ' + v) >= 0; }))
      return { befehl: 'unklar', wert: 1, art: 'aendern' };
    var werte = {}, gestochen = {};   // gestochen: Befehl → getroffene Wortstellen
    function setzen(b, v, wie) { if (!werte[b] || v > werte[b].v) werte[b] = { v: v, wie: wie }; }
    s.lexikon.forEach(function (z) { var a = aehnlich(n, normal(z[0])); if (a > 0) setzen(z[1], a, { beispiel: z[0] }); });
    Object.keys(s.befehle).forEach(function (b) {
      var stellen = [], welche = [], stark = w.length <= 2;
      s.befehle[b].forEach(function (st) {
        var t = stichTreffer(w, st); if (!t.length) return;
        welche.push(st); if (ALLGEMEIN.indexOf(normal(st)) < 0) stark = true;
        t.forEach(function (k) { if (stellen.indexOf(k) < 0) stellen.push(k); });   // jedes Satzwort zählt einmal
      });
      if (!stellen.length) return;
      if (b !== 'ja') gestochen[b] = stellen;
      setzen(b, stark ? Math.min(1, 0.6 + 0.2 * (stellen.length - 1)) : ALLGEMEIN_WERT, { stich: welche });
    });
    var rang = Object.keys(werte).map(function (b) { return [b, werte[b]]; }).sort(function (x, y) { return y[1].v - x[1].v; });
    if (!rang.length) return { befehl: 'unklar', wert: 0, art: 'unbekannt' };
    var best = rang[0], zw = rang.length > 1 ? rang[1][1].v : 0;
    // Stichwörter zweier Befehle an verschiedenen Stellen ⇒ nachfragen; erklären dieselben Wörter beide, gewinnt, wer mehr abdeckt.
    var bs = best[0] !== 'ja' && gestochen[best[0]];
    var andere = best[1].v >= SCHWELLE && bs ? Object.keys(gestochen).filter(function (b) {
      return b !== best[0] && gestochen[b].some(function (k) { return bs.indexOf(k) < 0; }); })[0] : null;
    if (andere) return { befehl: 'unklar', wert: best[1].v, art: 'knapp', zwei: [best[0], andere] };
    if (best[1].v < SCHWELLE) return { befehl: 'unklar', wert: best[1].v, art: 'unsicher' };
    if (best[0] === 'ja') return { befehl: 'unklar', wert: best[1].v, art: 'klingtja', wie: best[1].wie };
    if (best[0] !== 'unklar' && best[1].v - zw < ABSTAND) return { befehl: 'unklar', wert: best[1].v, art: 'knapp', zwei: [best[0], rang[1][0]] };
    return { befehl: best[0], wert: best[1].v, art: 'erkannt', wie: best[1].wie };
  }

  // ---------- Was Goose mit dem Befehl tun würde ----------
  var BEDEUTUNG = {
    'status': T('Zustand eines Rechners abfragen'), 'tmux-liste': T('laufende Terminal-Sitzungen anzeigen'),
    'modelle': T('geladene KI-Modelle anzeigen'), 'spiegel-an': T('Handy-Bildschirm auf dem Server spiegeln'),
    'spiegel-aus': T('Handy-Spiegel beenden'), 'weiter': T('mit dem nächsten Schritt weitermachen'),
    'ja': T('vorgeschlagenen Schritt freigeben'), 'nein': T('vorgeschlagenen Schritt ablehnen'),
    'unity-status': T('prüfen, ob der Unity-Editor bereit ist'), 'unity-fehler': T('Fehler und Warnungen der Unity-Konsole zeigen'),
    'unity-szene': T('offene Szenen zeigen'), 'unity-hierarchie': T('Objekte der Szene als Baum zeigen'),
    'unity-objekt': T('ein Objekt in der Szene finden'), 'unity-komponente': T('Werte einer Komponente zeigen'),
    'unity-suche': T('Dateien im Projekt suchen'), 'unity-tests': T('Tests und ihr Ergebnis zeigen'),
    'unity-build-status': T('Stand des Builds zeigen'), 'unity-pakete': T('installierte Pakete zeigen')
  };
  var SCHREIBT = { 'spiegel-an': 1, 'spiegel-aus': 1 };
  function folge(d) {
    if (d.art === 'aendern') return [T('Das will etwas ändern – in Unity liest Goose nur und fragt nach.'), 'frage'];
    if (d.art === 'klingtja') return [T('Klingt nach Zustimmung – freigegeben wird nur mit dem wörtlichen „ja“. Goose fragt nach.'), 'frage'];
    if (d.befehl === 'unklar') return [T('Nicht sicher – Goose fragt nach, statt zu raten.'), 'frage'];
    if (d.befehl === 'ja') return [T('Freigabe: Goose führt den wartenden Schritt aus.'), 'ok'];
    if (d.befehl === 'nein') return [T('Abgelehnt: Goose führt nichts aus.'), 'ok'];
    if (d.befehl === 'weiter') return [T('Goose macht mit dem nächsten Schritt weiter.'), 'ok'];
    if (SCHREIBT[d.befehl]) return [T('Das ändert etwas – Goose wartet auf dein Ja.'), 'tor'];
    return [T('Nur lesen – Goose holt die Antwort sofort.'), 'ok'];
  }
  var BEISPIELE = {
    rechner: ['ja', 'los', 'weitr', 'neee lass mal', 'spiegl aus bitte', 'estado del servidor', 'welche ki ist wach', 'Banane'],
    unity: ['was meckert unity grad', 'tests alle durch?', 'lösch die alte szene', 'show me the open scene', 'cherche la texture du ciel']
  };

  // Jeder Teil wird ein eigener Textknoten – sprache.js übersetzt nur ganze Knoten.
  function texte(knoten) { for (var i = 1; i < arguments.length; i++) knoten.appendChild(document.createTextNode(arguments[i])); return knoten; }

  function mount(sektion) {
    var box = el('div', 'goose-term-box');
    box.appendChild(el('h2', null, T('Goose-Terminal – probier es aus')));
    box.appendChild(el('p', 'goose-hinweis', T('So versteht Goose kurze Sätze: mit derselben Regel und denselben Beispielen wie auf unserer Leitstelle, aber hier in deinem Browser. Ohne Sprachmodell – und ausgeführt wird nichts.')));

    var satzName = 'rechner';
    var wahl = el('div', 'goose-term-wahl');
    var knoepfe = {};
    [['rechner', T('Rechner')], ['unity', T('Unity (nur lesen)')]].forEach(function (p) {
      var b = el('button', null, p[1]); b.type = 'button';
      b.addEventListener('click', function () { satzName = p[0]; zeigeWahl(); zeigeBeispiele(); eingabe.focus(); });
      knoepfe[p[0]] = b; wahl.appendChild(b);
    });
    box.appendChild(wahl);

    var term = el('div', 'goose-term');
    var ausgabe = el('div', 'goose-term-aus');
    ausgabe.setAttribute('role', 'log'); ausgabe.setAttribute('aria-live', 'polite');
    var zeile0 = el('div', 'gt-sys', T('Goose-Terminal · Lernen ohne Sprachmodell · nichts wird ausgeführt'));
    ausgabe.appendChild(zeile0);
    var form = el('form', 'goose-term-ein');
    form.appendChild(el('span', 'gt-prompt', 'goose>'));
    var eingabe = el('input'); eingabe.type = 'text'; eingabe.maxLength = 120; eingabe.autocomplete = 'off'; eingabe.spellcheck = false;
    eingabe.setAttribute('aria-label', T('Satz an Goose'));
    eingabe.placeholder = T('Schreib einen kurzen Satz, z. B. weitr');
    form.appendChild(eingabe);
    var los = el('button', null, '↵'); los.type = 'submit'; los.setAttribute('aria-label', T('Senden'));
    form.appendChild(los);
    term.appendChild(ausgabe); term.appendChild(form);
    box.appendChild(term);

    var beispiele = el('div', 'goose-term-beispiele');
    box.appendChild(beispiele);

    function zeigeWahl() { Object.keys(knoepfe).forEach(function (k) { knoepfe[k].classList.toggle('an', k === satzName); knoepfe[k].setAttribute('aria-pressed', String(k === satzName)); }); }
    function zeigeBeispiele() {
      beispiele.replaceChildren(el('span', 'gt-sys', T('Beispiele:')));
      BEISPIELE[satzName].forEach(function (b) {
        var k = el('button', null, b); k.type = 'button';
        k.addEventListener('click', function () { eingabe.value = b; senden(); });
        beispiele.appendChild(k);
      });
    }
    function senden() {
      var text = eingabe.value.trim(); if (!text) return;
      var d = deuten(text, SAETZE[satzName]);
      ausgabe.appendChild(el('div', 'gt-ein', 'goose> ' + text));
      var z1 = el('div', 'gt-zeile');
      if (d.befehl !== 'unklar') {
        z1.appendChild(document.createTextNode(T('verstanden:') + ' '));
        z1.appendChild(el('b', null, d.befehl));
        texte(z1, ' – ', BEDEUTUNG[d.befehl] || '', ' · ', T('Sicherheit:'), ' ' + d.wert.toFixed(2));
      } else {
        z1.appendChild(document.createTextNode(T('verstanden:') + ' '));
        z1.appendChild(el('b', null, T('unklar')));
        if (d.art === 'knapp') texte(z1, ' – ', T('zu knapp zwischen'), ' ' + d.zwei.join(' / '));
        else if (d.art === 'klingtja') texte(z1, ' – ', T('klingt nach ja'));
        else if (d.art !== 'aendern') texte(z1, ' · ', T('Sicherheit:'), ' ' + d.wert.toFixed(2) + ' < ' + SCHWELLE.toFixed(2));
      }
      ausgabe.appendChild(z1);
      if (d.wie) {
        var z2 = el('div', 'gt-sys');
        if (d.wie.genau) texte(z2, T('genau so bestätigt'));
        else if (d.wie.stich) texte(z2, T('Stichwort'), ': ' + d.wie.stich.join(', '));
        else texte(z2, T('ähnlich wie'), ' „' + d.wie.beispiel + '“');
        ausgabe.appendChild(z2);
      }
      var f = folge(d);
      ausgabe.appendChild(el('div', 'gt-folge ' + f[1], f[0]));
      while (ausgabe.childNodes.length > 60) ausgabe.removeChild(ausgabe.childNodes[1]);
      ausgabe.scrollTop = ausgabe.scrollHeight;
      eingabe.value = '';
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); senden(); });
    zeigeWahl(); zeigeBeispiele();

    // ---------- Echtes Ergebnis ----------
    box.appendChild(el('h2', null, T('Lernen ohne Sprachmodell – echte Abnahme')));
    box.appendChild(el('p', 'goose-hinweis', T('Goose soll seinen Menschen verstehen, auch ohne grosses Modell: bestätigte Beispiele und Stichwörter in vier Sprachen. Im Zweifel fragt Goose nach. Am 19.12.2026 haben wir 30 echte Kurzsätze aus unseren Chats geprüft – die Bedeutung war vorher festgelegt.')));
    var tab = el('table', 'goose-tabelle');
    [
      [T('30 echte Kurzsätze, ohne Sprachmodell'), T('28 richtig · 2 nachgefragt · 0 falsch'), 'ok'],
      [T('Weitermachen („WEITER MIT ALLEM“, „weiter im kontext“)'), '12 / 12', 'ok'],
      [T('Zustimmung („los“, „freigabe 1 ja“, „yes build it“)'), T('9 / 11, 2 nachgefragt'), 'ok'],
      [T('Muss nachfragen („neustart ausführen“, „du kannst Handy übernehmen“)'), '7 / 7', 'ok'],
      [T('Erster Lernschritt: die 2 Rückfragen bestätigt (22.12.2026)'), T('30 / 30 · 0 falsch'), 'ok'],
      [T('Zum Vergleich: Sprachmodell 7 Mrd. mit Beispielen (20 Testsätze)'), T('19 / 20 · 1 falsch ausgeführt'), 'plan']
    ].forEach(function (z) { var tr = el('tr', z[2]); tr.appendChild(el('td', null, z[0])); tr.appendChild(el('td', null, z[1])); tab.appendChild(tr); });
    box.appendChild(tab);
    box.appendChild(el('p', 'goose-hinweis', T('Nachfragen ist kein Fehler: Lieber eine Rückfrage als ein falscher Schritt. Bestätigt der Mensch eine Deutung, wird sie ein neues Beispiel – so lernt Goose dazu.')));

    box.appendChild(el('p', 'goose-hinweis', T('Seit dem 22.12.2026 ist Goose strenger: Freigegeben wird nur noch mit dem wörtlichen „ja“. Bei „los“ oder „passt so“ fragt Goose nach. Die Tabelle zeigt die Messung davor.')));

    box.appendChild(el('h2', null, T('Eigenes Terminal')));
    box.appendChild(el('p', 'goose-hinweis', T('Auf jedem unserer Rechner öffnet ein Befehl das Goose-Terminal: Jede Zeile ist ein Auftrag, Freigaben beantwortest du direkt mit ja oder nein. Auch die Desktop-Gans hat dafür einen eigenen Knopf in ihrem Terminal: „GOOSE starten“ (ab Version 0.6.1).')));

    sektion.appendChild(box);
  }

  window.CaelumGooseDeuter = { deuten: deuten, saetze: SAETZE };   // zum Nachprüfen (gleiche Ergebnisse wie Deuter.cs)
  (window.CaelumModul = window.CaelumModul || {}).gooseTerminal = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'gooseTerminal' }));
})();
