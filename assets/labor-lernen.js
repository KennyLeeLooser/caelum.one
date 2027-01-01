/* Copyright © 2027 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   /labor/lernen/: zeigt den Lernkern auf der Karte von Sitten. Rechnet nur im Browser, speichert und sendet nichts.
   KI-Beitrag (Claude, GB-7), 01.01.2027; Freigabe durch Kenny Looser (GB-8) offen. */
(function () {
  "use strict";
  var feld = document.querySelector("[data-lernen]");
  if (!feld) return;
  var karte = feld.querySelector("canvas.welt"), c = karte.getContext("2d"), kurve = feld.querySelector("canvas.kurve"), g = kurve.getContext("2d");
  var los = feld.querySelector("[data-tun=los]"), halt = feld.querySelector("[data-tun=halt]"), aus = {}, bild = new Image(), kern = null, laeuft = false, verlauf = [], ZIELE = [[33, 5], [5, 20], [26, 12], [15, 8]], ort = 0;
  feld.querySelectorAll("[data-wert]").forEach(function (e) { aus[e.getAttribute("data-wert")] = e; });
  var ENDE = 4000, AB = 0;                                           // Kurve und Ende zählen ab dem letzten Zielwechsel

  function zeichnen(pruefung) {
    var B = kern.B, z = karte.width / B, i, s, x, y, v, hoch = 0;
    c.fillStyle = "#1F1E1D"; c.fillRect(0, 0, karte.width, karte.height);
    if (bild.complete && bild.naturalWidth) { c.globalAlpha = 0.55; c.drawImage(bild, 0, 0, karte.width, karte.height); c.globalAlpha = 1; }
    for (i = 0; i < kern.frei.length; i++) hoch = Math.max(hoch, kern.wertVon(kern.frei[i]));
    for (i = 0; i < kern.frei.length; i++) {
      s = kern.frei[i]; x = s % B * z; y = (s / B | 0) * z; v = kern.wertVon(s);
      c.fillStyle = v > 0 ? "rgba(143,184,240," + (0.12 + 0.5 * v / hoch).toFixed(3) + ")" : "rgba(232,230,225,.10)"; c.fillRect(x + 1, y + 1, z - 2, z - 2);
      if (v > 0 && s !== kern.ziel) { c.save(); c.translate(x + z / 2, y + z / 2); c.rotate([-1, 0, 1, 2][kern.beste(s)] * Math.PI / 2); c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.moveTo(z * 0.24, 0); c.lineTo(-z * 0.14, -z * 0.17); c.lineTo(-z * 0.14, z * 0.17); c.fill(); c.restore(); }
    }
    var spur = kern.letzte || [];
    if (spur.length > 1) { c.strokeStyle = "#F0A184"; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath(); spur.forEach(function (p, k) { c[k ? "lineTo" : "moveTo"]((p % B + 0.5) * z, ((p / B | 0) + 0.5) * z); }); c.stroke(); }
    kern.proben.forEach(function (p) { var gut = !!kern.weg(p); c.beginPath(); c.arc((p % B + 0.5) * z, ((p / B | 0) + 0.5) * z, z * 0.3, 0, 7); c.lineWidth = 4; c.strokeStyle = "#FFFFFF"; c.fillStyle = gut ? "#3E9B5F" : "#1F1E1D"; c.fill(); c.stroke(); });
    x = (kern.ziel % B + 0.5) * z; y = ((kern.ziel / B | 0) + 0.5) * z; c.fillStyle = "#D97757"; c.strokeStyle = "#FFFFFF"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y - z * 0.62); c.lineTo(x + z * 0.62, y); c.lineTo(x, y + z * 0.62); c.lineTo(x - z * 0.62, y); c.closePath(); c.fill(); c.stroke();
    aus.fahrten.textContent = kern.fahrten; aus.geloest.textContent = pruefung.an; aus.von.textContent = pruefung.von; aus.umweg.textContent = pruefung.umweg === null ? "–" : Math.round(pruefung.umweg * 100) + " %";
    var W = kurve.width, H = kurve.height, bis = Math.max(500, kern.fahrten - AB); g.clearRect(0, 0, W, H); g.strokeStyle = "#5A5A56"; g.lineWidth = 2; [0, 0.5, 1].forEach(function (a) { g.beginPath(); g.moveTo(0, 4 + (H - 8) * (1 - a)); g.lineTo(W, 4 + (H - 8) * (1 - a)); g.stroke(); });
    g.strokeStyle = "#F0A184"; g.lineWidth = 5; g.beginPath(); verlauf.forEach(function (p, k) { g[k ? "lineTo" : "moveTo"]((p[0] - AB) / bis * W, 4 + (H - 8) * (1 - p[1])); }); g.stroke();
  }
  function messen() { var p = kern.pruefen(); verlauf.push([kern.fahrten, p.an / p.von]); zeichnen(p); return p; }
  function knopf() { los.hidden = laeuft; halt.hidden = !laeuft; }
  function runde() {
    if (!laeuft) return;
    var n = kern.fahrten < 60 ? 1 : 4; while (n--) kern.fahrt();
    messen();
    if (kern.fahrten >= ENDE) { laeuft = false; los.disabled = true; knopf(); return; }
    setTimeout(function () { requestAnimationFrame(runde); }, kern.fahrten < 60 ? 60 : 0);
  }
  function neuesZiel(s) { kern.zielSetzen(s); kern.letzte = []; verlauf = []; los.disabled = false; AB = kern.fahrten; ENDE = AB + 4000; messen(); }
  los.addEventListener("click", function () { laeuft = true; knopf(); halt.focus(); runde(); });
  halt.addEventListener("click", function () { laeuft = false; knopf(); los.focus(); });
  feld.querySelector("[data-tun=ziel]").addEventListener("click", function () { ort = (ort + 1) % ZIELE.length; neuesZiel(kern.naechsteFreie(ZIELE[ort][0], ZIELE[ort][1])); });
  feld.querySelector("[data-tun=neu]").addEventListener("click", function () { laeuft = false; kern.vergessen(); verlauf = []; los.disabled = false; AB = 0; ENDE = 4000; knopf(); messen(); });
  karte.addEventListener("click", function (e) { var r = karte.getBoundingClientRect(); neuesZiel(kern.naechsteFreie((e.clientX - r.left) / r.width * kern.B - 0.5, (e.clientY - r.top) / r.height * kern.H - 0.5)); });
  fetch("/assets/labor-lernen/welt.json").then(function (a) { if (!a.ok) throw new Error(a.status); return a.json(); }).then(function (w) {
    kern = window.CaelumLernkern(w, 7); bild.onload = function () { zeichnen(kern.pruefen()); }; bild.src = "/assets/labor-kacheln/zoom-500.webp";
    feld.querySelectorAll("button").forEach(function (b) { b.disabled = false; }); messen();
  }).catch(function () { feld.querySelector(".flug-fehler").hidden = false; });
})();
