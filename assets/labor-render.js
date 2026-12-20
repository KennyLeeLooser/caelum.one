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
  }

  (window.CaelumModul = window.CaelumModul || {}).render = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'render' }));
})();
