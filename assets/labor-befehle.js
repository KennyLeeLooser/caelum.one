/* Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   KI-Beitrag (Claude, GB-7), 05.12.2026 – Befehle zum Kopieren für die Board-Anleitungen auf /labor/mikrocomputer/.
   Jedes Board kann sie nutzen: window.CaelumBefehle.box({ board, felder, knoepfe }). Ordner und Board-Name gibt der
   Besucher selbst ein; sie bleiben nur in seinem Browser (localStorage), nichts davon steht auf der Seite.
   Freigabe durch Kenny Looser (GB-8). */
(function () {
  'use strict';
  function T(t) { return t; }   // markiert sichtbare Texte für die Übersetzungsprüfung (fehlend.mjs)
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function lies(k) { try { return localStorage.getItem(k) || ''; } catch (x) { return ''; } }
  function merk(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (x) { /* privat: nur ohne Merken */ } }

  // Ordner ohne Anführungszeichen und ohne \ am Ende (sonst zerlegt PowerShell den Pfad, Stolperstein S130/S274)
  function ordnerSauber(v) { return String(v || '').trim().replace(/^"+|"+$/g, '').replace(/[\\/]+$/, ''); }

  // Befehl markieren: Dann geht Strg+C auch, wenn der Browser das Kopieren verbietet.
  function markieren(knoten) {
    try { var r = document.createRange(); r.selectNodeContents(knoten); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); return true; }
    catch (x) { return false; }
  }
  function altKopieren(knoten) {   // zweiter Weg für Browser ohne Clipboard-API (oder ohne Erlaubnis)
    try { return markieren(knoten) && document.execCommand('copy'); } catch (x) { return false; }
  }
  function kopieren(text, knoten, fertig) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { fertig(true); }, function () { fertig(altKopieren(knoten)); });
    } else fertig(altKopieren(knoten));
  }

  // cfg.board: Schlüssel für das Merken (z. B. 'bw15-statuslicht')
  // cfg.felder: { ordner: true, board: 'caelum-statuslicht.local' } – welche Eingaben es gibt (board = Vorschlag)
  // cfg.knoepfe: [{ text, vorlage, hinweis }] – vorlage mit {ordner} und {board}
  function box(cfg) {
    var wurzel = el('div', 'cb-befehle');
    var werte = {}, eingaben = {};
    var schluessel = { ordner: 'caelum-befehle-ordner', board: 'caelum-befehle-board-' + cfg.board };

    var reihe = el('div', 'cb-felder');
    function feld(name, beschriftung, platzhalter, vorschlag) {
      var l = el('label', 'cb-feld'); l.appendChild(el('span', null, beschriftung));
      var i = el('input'); i.type = 'text'; i.spellcheck = false; i.autocomplete = 'off';
      i.setAttribute('translate', 'no'); i.placeholder = platzhalter;
      i.value = lies(schluessel[name]) || vorschlag || '';
      werte[name] = i.value;
      i.addEventListener('input', function () { werte[name] = i.value; merk(schluessel[name], name === 'ordner' ? ordnerSauber(i.value) : i.value.trim()); });
      l.appendChild(i); reihe.appendChild(l); eingaben[name] = i;
    }
    if (cfg.felder.ordner) feld('ordner', T('Ordner von CaelumFlash auf deinem PC'), 'C:\\…\\CaelumFlash', '');
    if (cfg.felder.board) feld('board', T('Board im Netz (Name oder IP)'), cfg.felder.board, cfg.felder.board);
    wurzel.appendChild(reihe);
    wurzel.appendChild(el('p', 'flash-hinweis', T('Deine Angaben bleiben nur in diesem Browser.')));

    var knoepfe = el('div', 'cb-knoepfe');
    var ausgabe = el('div', 'cb-ausgabe'); ausgabe.hidden = true;
    var code = el('code'); code.setAttribute('translate', 'no');
    var meldung = el('p', 'cb-meldung'); meldung.setAttribute('role', 'status');
    ausgabe.appendChild(code); ausgabe.appendChild(meldung);

    cfg.knoepfe.forEach(function (k) {
      var b = el('button', 'cb-knopf', k.text); b.type = 'button';
      b.addEventListener('click', function () {
        var ordner = ordnerSauber(werte.ordner), board = String(werte.board || '').trim();
        if (k.vorlage.indexOf('{ordner}') >= 0 && !ordner) {
          ausgabe.hidden = false; code.textContent = ''; meldung.classList.remove('cb-ok'); meldung.classList.add('cb-warn');
          meldung.textContent = T('Zuerst den Ordner von CaelumFlash eintragen.');
          eingaben.ordner.focus(); return;
        }
        var text = k.vorlage.split('{ordner}').join(ordner).split('{board}').join(board);
        ausgabe.hidden = false; code.textContent = text;
        knoepfe.querySelectorAll('.cb-knopf').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        kopieren(text, code, function (ok) {
          if (!ok) markieren(code);
          meldung.classList.toggle('cb-ok', ok); meldung.classList.toggle('cb-warn', !ok);
          meldung.textContent = ok ? (k.hinweis || T('Kopiert. In PowerShell einfügen und Enter drücken.'))
                                   : T('Kopieren ging nicht. Der Befehl ist markiert: Strg+C drücken.');
        });
      });
      b.setAttribute('aria-pressed', 'false');
      knoepfe.appendChild(b);
    });
    wurzel.appendChild(knoepfe);
    wurzel.appendChild(ausgabe);
    return wurzel;
  }

  window.CaelumBefehle = { box: box };
})();
