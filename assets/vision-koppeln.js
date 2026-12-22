// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Kopplungsseite /vision/ für Caelum Vision. KI-Beitrag (Claude, GB-7), 14.12.2026 – Freigabe Kenny Looser 14.12.2026 (GB-8).
// Liest nur das Fragment #pair?host=…&code=…&fp=…&pc=… aus dem QR-Code am PC. Das Fragment erreicht keinen Server.
// Die Seite stellt keine Netzanfrage. Sie setzt zwei Verweise: in die App (prüft den Fingerabdruck fp) und zur Handy-Seite
// des eigenen PCs, die dort selbst koppelt. Alles aus dem Fragment ist fremder Text: nur die genau erwartete Form geht weiter.
(function () {
  'use strict';
  function el(id) { return document.getElementById(id); }
  var h = location.hash || '';
  var p = new URLSearchParams(h.indexOf('?') >= 0 ? h.slice(h.indexOf('?') + 1) : '');
  var host = p.get('host') || '', code = p.get('code') || '', fp = (p.get('fp') || '').toLowerCase();
  var pc = (p.get('pc') || '').slice(0, 40);

  var gut = /^[A-Za-z0-9.-]{1,63}:[0-9]{2,5}$/.test(host) && /^[0-9]{6}$/.test(code) && /^[0-9a-f]{64}$/.test(fp);
  if (!gut) { el('badCard').hidden = false; return; }

  el('pairCard').hidden = false;
  el('pcName').textContent = pc || 'Caelum-PC';
  el('hostTxt').textContent = host;
  el('codeTxt').textContent = code.slice(0, 3) + ' ' + code.slice(3);
  el('appBtn').setAttribute('href', 'caelumvision://pair?host=' + encodeURIComponent(host) + '&code=' + code + '&fp=' + fp
    + '&pc=' + encodeURIComponent(pc));
  el('webBtn').setAttribute('href', 'https://' + host + '/#code=' + code);
})();
