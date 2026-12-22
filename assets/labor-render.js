/* © 2026 Caelum GmbH · KI-Beitrag (Codex, GB-7) · Freigabe durch Kenny (GB-8) */
(function () {
  'use strict';

  function el(tag, text) {
    var node = document.createElement(tag);
    if (text) node.textContent = text;
    return node;
  }

  function mount(section) {
    var steps = el('ol');
    [
      ['Arbeitsplatz', 'schreibt das Bau-Skript und setzt eine Belegt-Marke'],
      ['Render-Station', 'baut die Szene und rendert auf der Grafikkarte'],
      ['Zurück', 'Bilder und Szene kommen an den Arbeitsplatz'],
      ['Protokoll', 'Zeit, Ergebnis und Notiz je Versuch, dann Marke frei']
    ].forEach(function (step) {
      var item = el('li');
      item.append(el('b', step[0]), el('span', step[1]));
      steps.append(item);
    });

    var stats = el('div');
    stats.className = 'render-zahlen';
    [
      ['≈ 70 s', 'je Versuch, 5 Bilder'],
      ['91 %', 'der Zeit rechnet die Station'],
      ['0', 'Änderungen am Original']
    ].forEach(function (stat) {
      var item = el('div');
      item.append(el('b', stat[0]), el('span', stat[1]));
      stats.append(item);
    });

    var images = el('div');
    images.className = 'render-bilder';
    [
      ['uebersicht', 'Strassenteile im Überblick'],
      ['ablauf', 'Ablaufgitter am Strassenrand'],
      ['bordstein', 'Bordstein am gepflasterten Gehweg'],
      ['muster', 'Materialmuster in drei Farbtönen'],
      ['pfuetze', 'Pfütze auf der Fahrbahnmarkierung']
    ].forEach(function (entry) {
      var image = el('img');
      image.src = '/assets/labor-render/' + entry[0] + '.webp';
      image.alt = entry[1];
      image.width = 960;
      image.height = 540;
      images.append(image);
    });

    section.append(steps, stats, images, el('p', 'Zahlen aus den echten Versuchen vom 20.12.2026.'));
    section.append(gueten(), dauerbetrieb());
  }

  // KI-Beitrag (Claude, GB-7), 21.12.2026: Güten (EEVEE / GPU) und Dauerbetrieb mit Lastgrenze – Auftrag Kenny.
  function karte(titel, unter, punkte) {
    var box = el('div');
    box.className = 'render-karte';
    box.append(el('b', titel), el('span', unter));
    var liste = el('ul');
    punkte.forEach(function (p) { liste.append(el('li', p)); });
    box.append(liste);
    return box;
  }

  function gueten() {
    var teil = el('div');
    teil.className = 'render-teil';
    var karten = el('div');
    karten.className = 'render-karten';
    karten.append(
      karte('Stufe 1 · EEVEE', 'Schnelle Vorschau auf jedem Rechner', [
        'Echtzeit-Renderer von Blender: rastert das Bild wie eine Spiel-Engine',
        'Halbe Auflösung, höchstens 16 Samples',
        'Läuft auch auf Büro-Rechnern ohne eigene Grafikkarte',
        'Für Vorschauen, Varianten und Einzelteile',
        'Stürzt die Grafikschnittstelle ab, startet der Lauf von selbst mit Vulkan neu'
      ]),
      karte('Voll · GPU-Render mit Cycles', 'Endbilder auf der Render-Station', [
        'Path-Tracing: verfolgt das Licht physikalisch genau',
        'Volle Auflösung, 128 Samples und mehr, Rauschfilter',
        'Nur auf Rechnern mit NVIDIA-Grafikkarte (OptiX)',
        'Für Endbilder, Material und Licht wie in echt',
        'Ohne passende Grafikkarte wartet der Auftrag auf eine Render-Station'
      ])
    );
    teil.append(el('h2', 'Zwei Güten: EEVEE und GPU-Render'),
      el('p', 'Jeder Auftrag trägt eine Güte. Sie entscheidet, welcher Rechner ihn rechnen darf.'), karten);
    return teil;
  }

  function dauerbetrieb() {
    var teil = el('div');
    teil.className = 'render-teil';
    var steps = el('ol');
    [
      ['Schlange', 'Aufträge warten mit Datei, Szene, Kameras und Güte'],
      ['Messen', 'Alle 15 Sekunden: Prozessor, Grafikkarte und Arbeitsspeicher jedes Rechners'],
      ['Holen', 'Jeder Auftrag geht an den freien Rechner, der ihn laut Verlauf am schnellsten fertig hat'],
      ['Abgeben', 'Ab 90 % Last nimmt ein Rechner nichts mehr an und gibt Wartendes an freie Rechner ab']
    ].forEach(function (step) {
      var item = el('li');
      item.append(el('b', step[0]), el('span', step[1]));
      steps.append(item);
    });

    var stats = el('div');
    stats.className = 'render-zahlen';
    [
      ['90 %', 'Lastgrenze für neue Arbeit, einstellbar ab 50 %'],
      ['15 s', 'Takt der Messung'],
      ['16 / 16', 'Strassenstücke in 216 s, von drei Büro-Rechnern selbst geholt']
    ].forEach(function (stat) {
      var item = el('div');
      item.append(el('b', stat[0]), el('span', stat[1]));
      stats.append(item);
    });

    var regeln = el('div');
    regeln.className = 'render-karten';
    regeln.append(
      karte('Render-Station', 'Immer im Dienst', [
        'Rendert dauernd, solange die Last unter der Grenze bleibt',
        'Hat die Grafikkarte für Aufträge in voller Güte'
      ]),
      karte('Arbeitsplatz', 'Der Mensch hat Vorrang', [
        'Läuft ein Spiel oder arbeitet jemand am Bildschirm, nimmt er nichts an',
        'Sonst hilft er mit, bis zur Lastgrenze'
      ])
    );
    teil.append(el('h2', 'Dauerbetrieb: freie Rechner holen sich Arbeit'),
      el('p', 'Die Rechner sollen immer rendern, wenn sie Kapazität haben – ab 90 % Last nehmen sie keine neue Arbeit an.'),
      steps, stats, regeln,
      el('p', 'Laufendes wird nie abgebrochen. Zahlen aus dem Versuch vom 21.12.2026.'));
    return teil;
  }

  (window.CaelumModul = window.CaelumModul || {}).render = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'render' }));
})();
