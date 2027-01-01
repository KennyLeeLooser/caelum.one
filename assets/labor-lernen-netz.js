/* Copyright © 2027 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   /labor/lernen/: trainiert das neuronale Netz live und zeigt, wohin es von jedem Feld fahren würde. Speichert und sendet nichts.
   KI-Beitrag (Claude, GB-7), 01.01.2027; Freigabe durch Kenny Looser (GB-8) offen. */
(function () {
  "use strict";
  var feld = document.querySelector("[data-netz]");
  if (!feld) return;
  var karte = feld.querySelector("canvas.welt"), c = karte.getContext("2d"), kurve = feld.querySelector("canvas.kurve"), g = kurve.getContext("2d"), los = feld.querySelector("[data-tun=los]"), halt = feld.querySelector("[data-tun=halt]");
  var aus = {}, bild = new Image(), welt = null, netz = null, ziel = 0, start = 0, nr = 0, laeuft = false, verlauf = [], geprueft = null, zuletzt = 0, ENDE = 8000;
  feld.querySelectorAll("[data-wert]").forEach(function (e) { aus[e.getAttribute("data-wert")] = e; });
  function zeichnen() {
    var B = netz.B, z = karte.width / B, mx = function (s) { return (s % B + 0.5) * z; }, my = function (s) { return ((s / B | 0) + 0.5) * z; };
    c.fillStyle = "#1F1E1D"; c.fillRect(0, 0, karte.width, karte.height);
    if (bild.complete && bild.naturalWidth) { c.globalAlpha = 0.55; c.drawImage(bild, 0, 0, karte.width, karte.height); c.globalAlpha = 1; }
    netz.frei.forEach(function (s) {
      c.fillStyle = "rgba(143,184,240,.22)"; c.fillRect(mx(s) - z / 2 + 1, my(s) - z / 2 + 1, z - 2, z - 2); if (s === ziel || !netz.schritte) return;
      c.save(); c.translate(mx(s), my(s)); c.rotate([-1, 0, 1, 2][netz.richtung(s, ziel)] * Math.PI / 2); c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.moveTo(z * 0.24, 0); c.lineTo(-z * 0.14, -z * 0.17); c.lineTo(-z * 0.14, z * 0.17); c.fill(); c.restore();
    });
    var an = netz.weg(start, ziel), w = netz.spur; if (netz.schritte) { c.setLineDash(an ? [] : [10, 12]); c.strokeStyle = "#F0A184"; c.lineWidth = 6; c.lineJoin = "round"; c.beginPath(); w.forEach(function (s, k) { c[k ? "lineTo" : "moveTo"](mx(s), my(s)); }); c.stroke(); c.setLineDash([]); }
    netz.proben.forEach(function (p) { c.beginPath(); c.arc(mx(p.ziel), my(p.ziel), z * 0.3, 0, 7); c.lineWidth = 4; c.strokeStyle = "#FFFFFF"; c.fillStyle = p.gut ? "#3E9B5F" : "#1F1E1D"; c.fill(); c.stroke(); });
    c.fillStyle = "#F0A184"; c.strokeStyle = "#FFFFFF"; c.lineWidth = 4; c.fillRect(mx(start) - z * 0.3, my(start) - z * 0.3, z * 0.6, z * 0.6); c.strokeRect(mx(start) - z * 0.3, my(start) - z * 0.3, z * 0.6, z * 0.6);
    var x = mx(ziel), y = my(ziel), r = z * 0.66; c.fillStyle = "#D97757"; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); c.stroke();
    aus.schritte.textContent = netz.schritte; aus.gut.textContent = geprueft.gut; aus.an.textContent = geprueft.an; aus.stufe.textContent = netz.stufe;
    var W = kurve.width, H = kurve.height, hoch = function (a) { return 4 + (H - 8) * (1 - a); }; g.clearRect(0, 0, W, H); g.strokeStyle = "#5A5A56"; g.lineWidth = 2; [0, 0.5, 1].forEach(function (a) { g.beginPath(); g.moveTo(0, hoch(a)); g.lineTo(W, hoch(a)); g.stroke(); });
    g.strokeStyle = "#F0A184"; g.lineWidth = 5; g.beginPath(); verlauf.forEach(function (p, k) { g[k ? "lineTo" : "moveTo"](p[0] / ENDE * W, hoch(p[1])); }); g.stroke();
  }
  function messen() { geprueft = netz.pruefen(); verlauf.push([netz.schritte, geprueft.gut / geprueft.von]); zeichnen(); }
  function knopf() { los.hidden = laeuft; halt.hidden = !laeuft; }
  function takt() {
    if (!laeuft) return;
    var t = performance.now(); while (performance.now() - t < 24 && netz.schritte < ENDE) netz.runde();
    if (netz.schritte >= ENDE) { laeuft = false; los.disabled = true; knopf(); messen(); return; }
    if (t - zuletzt > 600) { zuletzt = t; messen(); }
    setTimeout(takt, 0);
  }
  function neuesZiel(s) { ziel = s; if (start === ziel) start = netz.frei[0] === ziel ? netz.frei[1] : netz.frei[0]; zeichnen(); }
  function beginnen() { netz = window.CaelumNetzkern(welt, 7, "leiter"); verlauf = []; nr = Math.max(0, netz.proben.findIndex(function (p) { return p.kurz > 15 && p.kurz < 30; })); ziel = netz.proben[nr].ziel; start = netz.proben[nr].start; los.disabled = false; messen(); }
  los.addEventListener("click", function () { laeuft = true; knopf(); halt.focus(); takt(); });
  halt.addEventListener("click", function () { laeuft = false; knopf(); los.focus(); messen(); });
  feld.querySelector("[data-tun=ziel]").addEventListener("click", function () { nr = (nr + 1) % netz.proben.length; start = netz.proben[nr].start; neuesZiel(netz.proben[nr].ziel); });
  feld.querySelector("[data-tun=neu]").addEventListener("click", function () { laeuft = false; knopf(); beginnen(); });
  karte.addEventListener("click", function (e) { var r = karte.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * netz.B - 0.5, y = (e.clientY - r.top) / r.height * netz.H - 0.5, b = 0, d = Infinity; netz.frei.forEach(function (s) { var a = Math.pow(s % netz.B - x, 2) + Math.pow((s / netz.B | 0) - y, 2); if (a < d) { d = a; b = s; } }); neuesZiel(b); });
  fetch("/assets/labor-lernen/welt.json").then(function (a) { if (!a.ok) throw new Error(a.status); return a.json(); }).then(function (w) {
    welt = w; bild.onload = function () { zeichnen(); }; feld.querySelectorAll("button").forEach(function (b) { b.disabled = false; }); beginnen(); bild.src = "/assets/labor-kacheln/zoom-500.webp";
  }).catch(function () { feld.querySelector(".flug-fehler").hidden = false; });
})();
