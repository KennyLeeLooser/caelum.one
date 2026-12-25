// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Fehlerseite (404.html): Die Wörter der falschen Adresse gehen in die Suche – /labor/linnux/ schlägt „Linux“ vor.
// Sucht nur im Browser (assets/suche.js), die Adresse wird nirgends hingeschickt. Findet sich nichts, bleibt der Kasten verborgen.
// KI-Beitrag (Claude, GB-7), 25.12.2026 – Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var kasten = document.getElementById('vorschlaege'); if (!kasten) return;
  var pfad; try { pfad = decodeURIComponent(location.pathname); } catch (e) { pfad = location.pathname; }
  var worte = pfad.replace(/\.[a-z0-9]{2,5}$/i, '').split(/[\/_\-\s.]+/).filter(function (w) { return w.length > 1 && w !== 'index'; }).slice(-4).join(' ');
  if (!worte) return;
  function zeigen() {
    window.CaelumSuche.suche(worte).then(function (e) {
      if (!e || !e.treffer.length) return;
      var liste = kasten.querySelector('ul'); liste.textContent = '';
      e.treffer.slice(0, 4).forEach(function (t) {
        var li = document.createElement('li'), a = document.createElement('a'); a.href = t.e.u; a.textContent = t.e.t; li.appendChild(a);
        if (t.e.i) { li.appendChild(document.createTextNode(' – ')); var s = document.createElement('span'); s.textContent = t.e.i; li.appendChild(s); }
        liste.appendChild(li);
      });
      kasten.hidden = false;
    }, function () { });
  }
  var s = document.createElement('script'); s.src = '/assets/suche.js?v=1'; s.onload = zeigen; document.head.appendChild(s);
})();
