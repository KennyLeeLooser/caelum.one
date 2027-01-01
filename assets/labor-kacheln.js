/* Copyright © 2027 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   /labor/kacheln/: Flug senkrecht über Sitten. Rechnet für jede Flughöhe aus, welche der echten 129 Kacheldateien gebraucht werden.
   KI-Beitrag (Claude, GB-7), 01.01.2027; Freigabe durch Kenny Looser (GB-8) offen. */
(function () {
  "use strict";
  var TAN = Math.tan(Math.PI / 6), BILDHOEHE = 1080, SEITE = 1.6;      // Blickwinkel 60°, Bildschirm mit 1080 Punkten Höhe
  // Kachel: [Art, Elternkachel, x0, y0, z0, x1, y1, z1, Fehler in m, Bytes, Mitte x, Mitte y]; die Mitte nur beim groben Gelände
  function waehlen(baum, hoehe, grenze) {
    var K = baum.kacheln, Z = baum.ziel, kam = Z[2] + hoehe, an = new Array(K.length), da = [], bytes = 0;
    function abstand(k) {
      var dx = Math.max(k[2] - Z[0], 0, Z[0] - k[5]), dy = Math.max(k[3] - Z[1], 0, Z[1] - k[6]), dz = Math.max(k[4] - kam, 0, kam - k[7]);
      return Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz), 1);
    }
    function zuGrob(fehler, weit) { return fehler * BILDHOEHE / (weit * 2 * TAN) > grenze; }
    function imBild(k) {
      var h = Math.max(kam - k[4], 0) * TAN, b = h * SEITE;
      return k[2] < Z[0] + b && k[5] > Z[0] - b && k[3] < Z[1] + h && k[6] > Z[1] - h;
    }
    var R = baum.rahmen, wurzelWeit = abstand([0, 0, R[0], R[1], Z[2], R[2], R[3], Z[2]]);
    K.forEach(function (k, i) {                                        // Eltern stehen in der Liste immer vor ihren Kindern
      var frei = k[1] < 0 ? zuGrob(baum.wurzel, wurzelWeit) : an[k[1]] && zuGrob(K[k[1]][8], abstand(K[k[1]]));
      an[i] = !!frei && imBild(k);
      if (an[i]) { da.push(i); bytes += k[9]; }
    });
    return { an: an, da: da, bytes: bytes };
  }
  if (typeof module !== "undefined") { module.exports = waehlen; return; }

  var feld = document.querySelector("[data-kachelflug]");
  if (!feld) return;
  var leinwand = feld.querySelector("canvas"), stift = leinwand.getContext("2d"), regler = feld.querySelector("#flughoehe"), pfad = "/assets/labor-kacheln/";
  var aus = {}, bilder = {}, baum = null, namen = { grob: "land-grob", fein: "land-fein", voll: "land-voll", z2000: "zoom-2000", z500: "zoom-500" };
  feld.querySelectorAll("[data-wert]").forEach(function (e) { aus[e.getAttribute("data-wert")] = e; });
  var grenze = 16, wartet = false;
  function zahl(n, stellen) { return n.toLocaleString(document.documentElement.lang || "de", { useGrouping: false, minimumFractionDigits: stellen || 0, maximumFractionDigits: stellen || 0 }); }
  function hoehe() { return Math.round(150 * Math.pow(8000 / 150, regler.value / 100) / 10) * 10; }

  function zeichnen() {
    wartet = false;
    if (!baum) return;
    var h = hoehe(), w = waehlen(baum, h, grenze), K = baum.kacheln, Z = baum.ziel, R = baum.rahmen, B = leinwand.width, H = leinwand.height, m = H / (2 * h * TAN);
    var X = function (x) { return B / 2 + (x - Z[0]) * m; }, Y = function (y) { return H / 2 - (y - Z[1]) * m; };
    stift.fillStyle = "#1F1E1D"; stift.fillRect(0, 0, B, H);
    var zahlen = { g40: 0, g8: 0, h: 0, f: 0, b: 0, strasse: 0 }, stufe = {};
    w.da.forEach(function (i) { var k = K[i]; zahlen[k[0]]++; if (k[0] === "g40") stufe[i] = 1; if (k[0] === "g8") stufe[k[1]] = 2; if (k[0] === "b") stufe[K[k[1]][1]] = 3; });
    function malen(bild, mitteX, mitteY, breit, hoch) { if (bild && bild.complete && bild.naturalWidth) stift.drawImage(bild, X(mitteX - breit / 2), Y(mitteY + hoch / 2), breit * m, hoch * m); }
    var alleVoll = true;
    Object.keys(stufe).forEach(function (i) {
      var k = K[i], b = 1000 * m, t = b, x = X(k[10] - 500), y = Y(k[11] + 500);
      if (stufe[i] < 3) alleVoll = false;
      stift.save(); stift.beginPath(); stift.rect(x, y, b, t); stift.clip();
      malen(bilder[["", "grob", "fein", "voll"][stufe[i]]], (R[0] + R[2]) / 2, (R[1] + R[3]) / 2, R[2] - R[0], R[3] - R[1]);
      stift.restore();
    });
    if (alleVoll) { if (h < 2600) malen(bilder.z2000, Z[0], Z[1], 2000, 1250); if (h < 700) malen(bilder.z500, Z[0], Z[1], 500, 312.5); }
    Object.keys(stufe).forEach(function (i) {
      var k = K[i]; stift.lineWidth = stufe[i]; stift.strokeStyle = ["", "rgba(232,230,225,.55)", "#8FB8F0", "#F0A184"][stufe[i]];
      stift.strokeRect(X(k[10] - 500) + 2, Y(k[11] + 500) + 2, 1000 * m - 4, 1000 * m - 4);
    });
    aus.hoehe.textContent = zahl(h); regler.setAttribute("aria-valuetext", zahl(h) + " m");
    aus.dateien.textContent = zahl(w.da.length); aus.mb.textContent = zahl(w.bytes / 1e6, 1); aus.grob.textContent = zahl(zahlen.g40); aus.fein.textContent = zahl(zahlen.g8);
    aus.nah.textContent = zahl(zahlen.b + zahlen.h); aus.fenster.textContent = zahl(zahlen.f); aus.balken.value = w.bytes / 1e6;
  }
  function bald() { if (!wartet) { wartet = true; requestAnimationFrame(zeichnen); } }
  regler.addEventListener("input", bald);
  feld.querySelectorAll("button[data-grenze]").forEach(function (k) {
    k.addEventListener("click", function () {
      grenze = +k.getAttribute("data-grenze");
      feld.querySelectorAll("button[data-grenze]").forEach(function (a) { a.setAttribute("aria-pressed", String(a === k)); });
      bald();
    });
  });
  function start() {
    fetch(pfad + "baum.json").then(function (a) { if (!a.ok) throw new Error(a.status); return a.json(); }).then(function (b) {
      baum = b; Object.keys(namen).forEach(function (n) { var i = new Image(); i.onload = bald; i.src = pfad + namen[n] + ".webp"; bilder[n] = i; }); feld.classList.add("bereit"); bald();
    }).catch(function () { feld.querySelector(".flug-fehler").hidden = false; });
  }
  new MutationObserver(bald).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  // Bilder (rund 1 MB) erst laden, wenn die Vorführung in die Nähe kommt
  if ("IntersectionObserver" in window) { var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); start(); } }, { rootMargin: "400px" }); o.observe(feld); } else start();
})();
