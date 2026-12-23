/* Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   KI-Beitrag (Claude, GB-7), 23.12.2026 – Kopieren-Knopf neben jedem Befehl (<p><code>…</code></p>) einer Anleitungsseite
   (Kenny: „die Terminal-Texte kopierbar machen“). Freigabe durch Kenny Looser (GB-8). */
(function () {
  'use strict';
  function t(s) { return window.CaelumSprache && window.CaelumSprache.t ? window.CaelumSprache.t(s) : s; }
  function markieren(k) {
    try { var r = document.createRange(); r.selectNodeContents(k); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); return true; }
    catch (x) { return false; }
  }
  function alt(k) { try { return markieren(k) && document.execCommand('copy'); } catch (x) { return false; } }
  function kopieren(text, k, fertig) {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { fertig(true); }, function () { fertig(alt(k)); });
    else fertig(alt(k));
  }
  document.querySelectorAll('main p > code:only-child').forEach(function (code) {
    var p = code.parentNode; if (p.textContent.trim() !== code.textContent.trim()) return;
    p.classList.add('befehl-zeile');
    var b = document.createElement('button'); b.type = 'button'; b.className = 'befehl-kopieren'; b.textContent = t('Kopieren');
    b.addEventListener('click', function () {
      kopieren(code.textContent, code, function (ok) {
        b.textContent = ok ? t('Kopiert') : t('Kopieren ging nicht. Der Befehl ist markiert: Strg+C drücken.');
        b.classList.toggle('ok', ok);
        setTimeout(function () { b.textContent = t('Kopieren'); b.classList.remove('ok'); }, ok ? 1600 : 4000);
      });
    });
    p.appendChild(b);
  });
})();
