// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Labor › Python (P3 + P4, Ja Kenny 04.12.2026): Schaubild „OCR-Weg“ mit Lernschleife
// und Begriffe mit je einem kurzen Code-Beispiel. Freigabe durch Kenny Looser offen (GB-8).
// Öffentlich formuliert: keine Gerätenamen, Grafikkarten-Modelle, Pfade oder Kundendaten. Beispiele sind erfunden.
(function () {
  'use strict';
  function T(t) { return t; }   // markiert sichtbare Texte für die Übersetzungsprüfung (fehlend.mjs)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pikto(name) { return window.CaelumPikto ? window.CaelumPikto(name) : null; }

  var WEG = [
    ['browser', T('Bild oder PDF'), T('Ein Foto vom Typenschild oder eine Seite aus dem Schaltplan.')],
    ['pruefen', T('Erkennen'), T('Wo steht Text? Das Modell legt Kästen um jede Zeile.')],
    ['eingabe', T('Lesen'), T('Was steht da? Jeder Kasten wird zu Text mit Position.')],
    ['chip', T('Kennzeichen'), T('Aus dem Text wird das Betriebsmittelkennzeichen (BMK), zum Beispiel -Q1.')]
  ];
  var SCHLEIFE = [
    ['liste', T('Lernsammlung'), T('Ausschnitte, die falsch gelesen wurden, mit der richtigen Lösung.')],
    ['messen', T('Training'), T('Python mit PyTorch oder Paddle auf der Grafikkarte (CUDA).')],
    ['klammern', T('ONNX-Datei'), T('Das fertige Modell als eine einzige Datei.')],
    ['fenster', T('Zurück ins Programm'), T('Das Programm liest damit – ganz ohne Python.')]
  ];
  var BEGRIFFE = [
    ['Python', T('Die Sprache zum Ausprobieren und Trainieren. Bei uns nur zum Lernen – das Lesen läuft ohne Python im Programm.'),
      'zeilen = ["-Q1 Schütz", "-F3 Sicherung"]\nfor z in zeilen:\n    bmk, name = z.split(" ", 1)\n    print(bmk, "→", name)'],
    ['uv', T('Holt Python und richtet für jedes Projekt eine eigene Umgebung ein.'),
      'uv python install 3.12\nuv venv\nuv pip install torch\nuv run trainieren.py'],
    ['PyTorch', T('Bibliothek zum Bauen und Trainieren neuronaler Netze. Hier geht ein Bild durch ein kleines Netz.'),
      'import torch\nnetz = torch.nn.Sequential(\n    torch.nn.Conv2d(1, 8, 3), torch.nn.ReLU(),\n    torch.nn.Flatten(), torch.nn.LazyLinear(36))\nbild = torch.rand(1, 1, 32, 32)\nprint(netz(bild).shape)   # torch.Size([1, 36])'],
    ['PaddleOCR', T('Fertige OCR-Modelle, die Text finden und lesen. Mit eigenen Ausschnitten lassen sie sich nachtrainieren.'),
      'from paddleocr import PaddleOCR   # Fassung 2.x\nocr = PaddleOCR(lang="german")\nfor kasten, (text, sicher) in ocr.ocr("schild.png")[0]:\n    print(text, round(sicher, 2))'],
    ['CUDA', T('Lässt das Training auf einer NVIDIA-Grafikkarte laufen statt auf dem Prozessor – oft viel schneller.'),
      'import torch\ngeraet = "cuda" if torch.cuda.is_available() else "cpu"\nnetz = netz.to(geraet)\nprint(geraet)'],
    ['ONNX', T('Austauschformat: in Python trainieren, als Datei speichern und im eigenen Programm ohne Python lesen.'),
      '# Python: Modell speichern\ntorch.onnx.export(netz, bild, "leser.onnx")\n\n// C#: Modell im Programm laden (ONNX Runtime)\nusing var sitzung = new InferenceSession("leser.onnx");'],
    ['OCR', T('Optical Character Recognition: Text in Bildern finden (Erkennen) und lesen (Lesen).'),
      'Erkennen  →  Kasten (120, 40, 260, 72)\nLesen     →  "-Q1"\nKennzeichen →  Q1, ein Schütz']
  ];

  function reihe(liste, cls) {
    var ol = el('ol', 'py-reihe ' + cls);
    liste.forEach(function (s, i) {
      var li = el('li', 'py-schritt');
      li.setAttribute('data-n', String(i));
      var ic = pikto(s[0]); if (ic) li.appendChild(ic);
      li.appendChild(el('b', null, s[1]));
      li.appendChild(el('span', null, s[2]));
      ol.appendChild(li);
    });
    return ol;
  }

  function weg() {
    var sec = el('div', 'schaubild-block thema py-weg'); sec.id = 'ocr-weg';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, 'Der OCR-Weg'));
    k.appendChild(el('p', 'lead', 'Vom Foto zum Kennzeichen – und wie das Modell aus seinen Fehlern lernt.'));
    kopf.appendChild(k); sec.appendChild(kopf);
    var bild = el('figure', 'py-bild');
    bild.appendChild(el('figcaption', null, 'Lesen'));
    bild.appendChild(reihe(WEG, 'py-lesen'));
    bild.appendChild(el('p', 'py-pfeil', 'Falsch gelesen? Ab in die Lernsammlung.'));
    bild.appendChild(el('figcaption', null, 'Lernen'));
    bild.appendChild(reihe(SCHLEIFE, 'py-lernen'));
    sec.appendChild(bild);
    return sec;
  }

  function begriffe() {
    var sec = el('div', 'schaubild-block thema py-begriffe'); sec.id = 'begriffe';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, 'Begriffe mit Beispiel'));
    k.appendChild(el('p', 'lead', 'Jedes Werkzeug kurz erklärt, dazu ein paar Zeilen, die zeigen, was es tut.'));
    kopf.appendChild(k); sec.appendChild(kopf);
    var raster = el('div', 'py-raster');
    BEGRIFFE.forEach(function (b) {
      var a = el('article', 'py-karte');
      var h = el('h3', null, b[0]); h.setAttribute('translate', 'no'); a.appendChild(h);
      a.appendChild(el('p', null, b[1]));
      var pre = el('pre'), c = el('code', null, b[2]); pre.setAttribute('translate', 'no'); c.setAttribute('translate', 'no');
      pre.appendChild(c); a.appendChild(pre); raster.appendChild(a);
    });
    sec.appendChild(raster);
    return sec;
  }

  // K1 (08.12.2026, VISION-KERN-GRAFIK-PLAN.md Abschnitt 4): Leseübung. Wer einen eigenen Caelum-Kern auf diesem Rechner hat, kann seine
  // Korrektur als Lernprobe dorthin geben. Der Knopf erscheint nur, wenn der Kern antwortet; ohne Kern bleibt alles im Browser.
  // Sichtbar nie Port, Adresse oder Gerät (Grenze 1). KI-Beitrag (Claude, GB-7), Auftrag Kenny 07.12.2026, Freigabe GB-8 offen.
  var KERN = 'http://127.0.0.1:47370/';
  var UEBUNGEN = [
    { bild: '-Q1 Schütz 24V', gelesen: '-01 Schutz 24V' },
    { bild: '-F3 10A C', gelesen: '-F3 1OA C' },
    { bild: '-K12 Relais', gelesen: '-K1Z Relais' }
  ];

  function kernDa() {
    if (!window.fetch || !window.AbortController) return Promise.resolve(false);
    var ab = new AbortController(); var t = setTimeout(function () { ab.abort(); }, 1500);
    return fetch(KERN + 'lernen/da', { signal: ab.signal, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { clearTimeout(t); return !!(j && j.format === 'caelum-grafik-lernprobe/1'); })
      .catch(function () { clearTimeout(t); return false; });
  }

  function uebung() {
    var sec = el('div', 'schaubild-block thema py-uebung'); sec.id = 'uebung';
    var kopf = el('div', 'thema-kopf'), k = el('div');
    k.appendChild(el('h2', null, 'Selbst korrigieren'));
    k.appendChild(el('p', 'lead', 'So entsteht eine Lernprobe: Das Modell hat falsch gelesen, du schreibst die richtige Lösung daneben.'));
    kopf.appendChild(k); sec.appendChild(kopf);
    var i = 0;
    var karte = el('div', 'py-karte py-uebung-karte');
    var schild = el('div', 'py-schild'); schild.setAttribute('translate', 'no');
    var gel = el('p', 'py-gelesen');
    var lab = el('label', 'py-feld-label', 'Richtig gelesen:');
    var feld = el('input', 'py-feld'); feld.type = 'text'; feld.maxLength = 80; feld.autocomplete = 'off'; feld.spellcheck = false; feld.id = 'py-feld';
    feld.setAttribute('translate', 'no'); lab.setAttribute('for', 'py-feld');
    var knoepfe = el('div', 'py-knoepfe');
    var pruefen = el('button', 'py-knopf', 'Prüfen'); pruefen.type = 'button';
    var senden = el('button', 'py-knopf py-senden', 'Diese Korrektur an meinen Kern geben'); senden.type = 'button'; senden.hidden = true;
    var weiter = el('button', 'py-knopf py-leise', 'Nächstes Schild'); weiter.type = 'button';
    var meldung = el('p', 'py-meldung'); meldung.setAttribute('aria-live', 'polite');
    knoepfe.appendChild(pruefen); knoepfe.appendChild(senden); knoepfe.appendChild(weiter);
    [schild, gel, lab, feld, knoepfe, meldung].forEach(function (n) { karte.appendChild(n); });
    sec.appendChild(karte);
    sec.appendChild(el('p', 'py-hinweis', 'Ohne eigenen Kern bleibt alles in deinem Browser. Mit Kern geht nur diese eine Korrektur an deinen eigenen Rechner, nie an uns.'));

    function sagen(t) { meldung.textContent = t; }   // sprache.js übersetzt neue Texte selbst (MutationObserver)
    function zeigen() {
      var u = UEBUNGEN[i];
      schild.textContent = u.bild;
      gel.textContent = '';
      gel.appendChild(el('span', null, 'Das Modell las:'));
      gel.appendChild(document.createTextNode(' '));
      var c = el('code', null, u.gelesen); c.setAttribute('translate', 'no'); gel.appendChild(c);
      feld.value = u.gelesen; meldung.textContent = ''; senden.hidden = true; senden.disabled = false;
    }
    function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
    pruefen.addEventListener('click', function () {
      var u = UEBUNGEN[i], v = norm(feld.value);
      if (v === norm(u.gelesen)) { sagen(T('Noch gleich wie das Modell – was steht wirklich auf dem Schild?')); senden.hidden = true; return; }
      var richtig = v === norm(u.bild);
      sagen(richtig ? T('Richtig. Genau so kommt der Ausschnitt in die Lernsammlung.') : T('Fast – vergleiche Zeichen für Zeichen mit dem Schild.'));
      senden.hidden = true;
      // Erst nach einer richtigen Korrektur (Handlung der Person) nach dem eigenen Kern fragen, nie schon beim Öffnen (Codex 08.12.).
      if (richtig) kernDa().then(function (ok) { if (UEBUNGEN[i] === u && norm(feld.value) === v) senden.hidden = !ok; });
    });
    senden.addEventListener('click', function () {
      var u = UEBUNGEN[i];
      senden.disabled = true;
      fetch(KERN + 'lernen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
        body: JSON.stringify({ format: 'caelum-grafik-lernprobe/1', quelle: 'labor-python', art: 'korrektur',
          daten: { gelesen: u.gelesen, richtig: norm(feld.value), uebung: i } }) })
        .then(function (r) { sagen(r.ok ? T('Dein Kern hat die Lernprobe angenommen.') : T('Dein Kern hat die Lernprobe nicht angenommen.')); })
        .catch(function () { sagen(T('Dein Kern ist gerade nicht erreichbar.')); senden.disabled = false; });
    });
    weiter.addEventListener('click', function () { i = (i + 1) % UEBUNGEN.length; zeigen(); });
    zeigen();
    return sec;
  }

  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul.python = function (s) { s.appendChild(weg()); s.appendChild(uebung()); s.appendChild(begriffe()); };
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'python' }));
})();
