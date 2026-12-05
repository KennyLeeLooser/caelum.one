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

  window.CaelumModul = window.CaelumModul || {};
  window.CaelumModul.python = function (s) { s.appendChild(weg()); s.appendChild(begriffe()); };
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'python' }));
})();
