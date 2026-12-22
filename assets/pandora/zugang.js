// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /pandora/zugang/ – „Pandora öffnen“ vom Handy (Kenny 30.11.2026). Die Adressen stehen nur in diesem Browser (localStorage
// „caelum-pandora-zugang“). Pandora Web übergibt sie einmal über den #-Teil (#a=<name>.ts.net); der #-Teil geht nie zum Server und
// wird sofort aus der Adresszeile entfernt. Erlaubt sind nur Namen im eigenen Netz (*.ts.net, https), und nur nach Rückfrage.
// Erreichbar? Die Seite lädt das freie Symbol der Station (/icon.svg, ohne Daten, ohne Schlüssel). Kein Schlüssel auf dieser Seite.
// Raspberry Pi (Kenny 22.12.2026: „der Raspberry Pi auch durch caelum.one ersichtlich machen wenn er am eigenen pc hängt“): Ist die
// Station erreichbar, lädt die Seite ihr freies /pi.svg. Pandora Web legt den Zustand nur in die Bildbreite (72 = Pi an diesem
// Rechner oder in seinem LAN, 48 = Pi nur im eigenen Netz, 24 = keiner). Keine Namen, keine Adressen; ältere Pandora ohne /pi.svg zeigt nichts an.
// KI-Beitrag (Claude, GB-7), 30.11.2026 + 22.12.2026 – Freigabe durch Kenny Looser offen (GB-8).
(function () {
  'use strict';
  var SCHLUESSEL = 'caelum-pandora-zugang', NAME = /^[a-z0-9-]{1,63}\.[a-z0-9-]{1,63}\.ts\.net$/;
  var $ = function (s) { return document.querySelector(s); };
  function t(de, w) { return window.CaelumSprache ? window.CaelumSprache.t(de, w) : de.replace(/\{(\w+)\}/g, function (m, k) { return w && k in w ? w[k] : m; }); }
  function lies() { try { var a = JSON.parse(localStorage.getItem(SCHLUESSEL) || '[]'); return Array.isArray(a) ? a.filter(function (h) { return NAME.test(h); }) : []; } catch (e) { return []; } }
  function schreib(a) { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(a)); return true; } catch (e) { return false; } }
  var letzte = '';   // Meldung als deutscher Schlüssel, damit sie beim Sprachwechsel mitwechselt
  function meldung(de) { letzte = de || ''; $('.zg-meldung').textContent = letzte ? t(letzte) : ''; }
  var zustand = {};   // host → 'pruefe' | 'an' | 'aus'
  var pi = {};        // host → 'am-pc' | 'im-netz' | 'keiner' (fehlt = unbekannt, z. B. ältere Pandora)

  function pruefe(host) {
    zustand[host] = 'pruefe'; delete pi[host]; zeichne();
    var img = new Image(), fertig = false;
    function ende(ok) { if (fertig) return; fertig = true; clearTimeout(uhr); zustand[host] = ok ? 'an' : 'aus'; zeichne(); }
    var uhr = setTimeout(function () { ende(false); }, 6000);
    img.onload = function () { ende(true); pruefePi(host); }; img.onerror = function () { ende(false); };
    img.referrerPolicy = 'no-referrer';
    img.src = 'https://' + host + '/icon.svg?z=' + Date.now();
  }
  function pruefePi(host) {
    var img = new Image(), fertig = false;
    function ende(z) { if (fertig) return; fertig = true; clearTimeout(uhr); if (z) pi[host] = z; else delete pi[host]; zeichne(); }
    var uhr = setTimeout(function () { ende(null); }, 12000);
    img.onload = function () { var b = img.naturalWidth; ende(b >= 60 ? 'am-pc' : b >= 36 ? 'im-netz' : 'keiner'); };
    img.onerror = function () { ende(null); };
    img.referrerPolicy = 'no-referrer';
    img.src = 'https://' + host + '/pi.svg?z=' + Date.now();
  }
  function alle() { lies().forEach(pruefe); }

  function zeichne() {
    var liste = $('.zg-liste'), hosts = lies();
    liste.textContent = '';
    $('.zg-leer').hidden = hosts.length > 0;
    $('.zg-pruefen').hidden = hosts.length === 0;
    hosts.forEach(function (host) {
      var z = zustand[host] || 'pruefe';
      var li = document.createElement('li'); li.className = 'zg-station ' + z;
      var name = document.createElement('span'); name.className = 'zg-name'; name.textContent = host.split('.')[0];
      var a = document.createElement('a'); a.className = 'zg-knopf'; a.href = 'https://' + host + '/'; a.rel = 'noreferrer'; a.textContent = t('Öffnen');
      var info = document.createElement('span'); info.className = 'zg-zustand';
      var amp = document.createElement('i'); amp.className = 'zg-ampel'; amp.setAttribute('aria-hidden', 'true');
      var txt = document.createElement('span');
      txt.textContent = z === 'an' ? t('Erreichbar') : z === 'aus' ? t('Nicht erreichbar. Tailscale am Handy einschalten und den Rechner anlassen.') : t('Prüfe …');
      info.appendChild(amp); info.appendChild(txt);
      var p = z === 'an' ? pi[host] : null, piZeile = null;
      if (p) {
        piZeile = document.createElement('span'); piZeile.className = 'zg-zustand zg-pi ' + p;
        var piAmp = document.createElement('i'); piAmp.className = 'zg-ampel'; piAmp.setAttribute('aria-hidden', 'true');
        var piTxt = document.createElement('span');
        piTxt.textContent = p === 'am-pc' ? t('Raspberry Pi: an diesem Rechner oder in seinem lokalen Netz')
          : p === 'im-netz' ? t('Raspberry Pi: im eigenen Netz, nicht an diesem Rechner') : t('Raspberry Pi: keiner gefunden');
        piZeile.appendChild(piAmp); piZeile.appendChild(piTxt);
      }
      var weg = document.createElement('button'); weg.type = 'button'; weg.className = 'zg-leise zg-klein zg-weg'; weg.textContent = t('Vergessen');
      weg.onclick = function () { schreib(lies().filter(function (h) { return h !== host; })); delete zustand[host]; delete pi[host]; meldung('Vergessen'); zeichne(); };
      li.appendChild(name); li.appendChild(a); li.appendChild(info); if (piZeile) li.appendChild(piZeile); li.appendChild(weg);
      liste.appendChild(li);
    });
  }

  // Übergabe aus Pandora Web: #a=<name>.ts.net → sofort aus der Adresszeile nehmen, dann fragen
  var neu = null, m = /^#a=([^&]+)$/.exec(location.hash || '');
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (m) {
    var h = ''; try { h = decodeURIComponent(m[1]).toLowerCase(); } catch (e) {}
    if (NAME.test(h)) neu = h; else meldung('Diese Adresse wurde nicht gemerkt. Erlaubt sind nur Adressen im eigenen Netz der Firma.');
  }
  if (neu && lies().indexOf(neu) >= 0) { meldung('Schon gemerkt.'); neu = null; }
  if (neu) {
    $('.zg-frage').hidden = false; $('.zg-neu').textContent = neu;
    $('.zg-ja').onclick = function () {
      var a = lies(); a.push(neu);
      meldung(schreib(a) ? 'Gemerkt. Ab jetzt reicht diese Seite.' : 'Dieser Browser kann nichts speichern.');
      $('.zg-frage').hidden = true; pruefe(neu); neu = null;
    };
    $('.zg-nein').onclick = function () { $('.zg-frage').hidden = true; neu = null; };
  }

  $('.zg-pruefen').onclick = alle;
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') alle(); });
  document.addEventListener('caelum-sprache', function () { zeichne(); meldung(letzte); });
  zeichne(); alle();
})();
