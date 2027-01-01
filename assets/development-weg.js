// KI-Beitrag (Codex, GB-7), 10.12.2026; Review-Nachlauf (Claude, GB-7), 10.12.2026. Freigabe Kenny (GB-8) offen.
(function () {
  'use strict';
  const rueckweg = document.querySelector('[data-development-zurueck]');
  if (!rueckweg || new URLSearchParams(location.search).get('von') !== 'developer') return;
  rueckweg.classList.add('zurueck-labor');   // Gestaltung aus labor-seiten.css / entwicklung.css
  rueckweg.hidden = false;

  function laborLinks() {
    document.querySelectorAll('a[href^="/labor/"], a[href^="/"][href*="/labor/"], a[data-development-weiter]').forEach(link => {
      const ziel = new URL(link.href);
      if (ziel.origin !== location.origin || ziel.searchParams.get('von') === 'developer') return;
      ziel.searchParams.set('von', 'developer');
      link.href = ziel.pathname + ziel.search + ziel.hash;
    });
  }

  laborLinks();
  if (/^\/(?:[a-z]{2}\/)?labor\//.test(location.pathname)) {
    new MutationObserver(laborLinks).observe(document.querySelector('main'), { childList: true, subtree: true });
  }
})();
