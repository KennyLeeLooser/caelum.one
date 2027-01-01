/* Copyright © 2027 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
   /labor/netze/: zwei kleine neuronale Netze lernen live und zeigen dabei ihr Inneres. Rechnet nur im Browser, speichert und sendet nichts.
   KI-Beitrag (Claude, GB-7), 01.01.2027; Freigabe durch Kenny Looser (GB-8) offen. */
(function () {
  "use strict";
  var ORANGE = [240, 161, 132], BLAU = [143, 184, 240];
  function farbe(v) { var c = v > 0 ? ORANGE : BLAU, a = Math.min(1, Math.abs(v)); return "rgb(" + c.map(function (x) { return Math.round(31 + (x - 31) * a); }).join(",") + ")"; }
  function kurve(k, daten, bis, hoch) { var g = k.getContext("2d"), W = k.width, H = k.height, y = function (a) { return 4 + (H - 8) * (1 - a / hoch); }; g.clearRect(0, 0, W, H); g.strokeStyle = "#5A5A56"; g.lineWidth = 2; [0, 0.5, 1].forEach(function (a) { g.beginPath(); g.moveTo(0, y(a * hoch)); g.lineTo(W, y(a * hoch)); g.stroke(); }); daten.forEach(function (r) { g.strokeStyle = r[0]; g.lineWidth = 5; g.beginPath(); r[1].forEach(function (p, i) { g[i ? "lineTo" : "moveTo"](p[0] / bis * W, y(p[1])); }); g.stroke(); }); }
  function werte(feld) { var w = {}; feld.querySelectorAll("[data-wert]").forEach(function (e) { w[e.getAttribute("data-wert")] = e; }); return w; }
  // Knöpfe Lernen / Anhalten / Vergessen, für beide Vorführungen gleich
  function steuern(feld, ende, runde, zeigen, neu, jeBild) {   // jeBild = Lernschritte je Takt, bewusst langsam zum Zuschauen
    var los = feld.querySelector("[data-tun=los]"), halt = feld.querySelector("[data-tun=halt]"), laeuft = false, zuletzt = 0;
    function knopf() { los.hidden = laeuft; halt.hidden = !laeuft; }
    function takt() { if (!laeuft) return; var t = performance.now(), fertig = false, n = jeBild; while (n-- && !(fertig = ende())) runde(); if (fertig) { laeuft = false; los.disabled = true; knopf(); zeigen(true); return; } if (t - zuletzt > 90) { zuletzt = t; zeigen(false); } setTimeout(takt, 24); }
    los.addEventListener("click", function () { laeuft = true; knopf(); halt.focus(); takt(); }); halt.addEventListener("click", function () { laeuft = false; knopf(); los.focus(); zeigen(true); });
    feld.querySelector("[data-tun=neu]").addEventListener("click", function () { laeuft = false; los.disabled = false; knopf(); neu(); zeigen(true); });
    feld.querySelectorAll("button").forEach(function (b) { b.disabled = false; });
  }

  // ---------- 1 · Zeichen lesen ----------
  function zeichen() {
    var feld = document.querySelector("[data-zeichen]"); if (!feld) return;
    var bild = feld.querySelector("canvas.netzbild"), c = bild.getContext("2d"), linie = feld.querySelector("canvas.kurve"), malen = feld.querySelector("canvas.malen"), mc = malen.getContext("2d", { willReadFrequently: true }), aus = werte(feld), Z = "", L = [], P = [], netz = null, beispiel = 0, verlauf = [], eigenes = null, ENDE = 1500;
    // leises Anfangsrauschen, damit das Gelernte in den Zellen sichtbar wird
    function neu() { netz = window.CaelumNetz([256, 32, 10], 1); for (var i = 0; i < netz.w[0].length; i++) netz.w[0][i] *= 0.1; verlauf = []; }
    function treffer() { var n = 0; P.forEach(function (p) { if (netz.bestes(p[0]) === p[1]) n++; }); return n / P.length; }
    function punkte(x, px, py, s, skala) { for (var i = 0; i < 256; i++) { c.fillStyle = farbe(x[i] * skala); c.fillRect(px + i % 16 * s, py + (i >> 4) * s, s + 0.5, s + 0.5); } }
    function zeichnen() {
      var x = eigenes || P[beispiel][0], o = netz.rechne(x), W = netz.w[0], V = netz.w[1], i, k, hoch = 0, a = netz.a[1], best = 0, zx = function (k) { return k < 16 ? 420 : 640; }, zy = function (k) { return 14 + k % 16 * 48.6; }, ax = 1010, ay = function (k) { return 40 + k * 76; };
      c.fillStyle = "#1F1E1D"; c.fillRect(0, 0, bild.width, bild.height); punkte(x, 24, 264, 16, 1);
      for (k = 0; k < 10; k++) if (o[k] > o[best]) best = k; for (k = 0; k < 10; k++) for (i = 0; i < 32; i++) hoch = Math.max(hoch, Math.abs(V[k * 33 + i] * a[i]));
      for (i = 0; i < 32; i++) { c.globalAlpha = 0.15 + 0.5 * Math.abs(a[i]); c.strokeStyle = farbe(a[i]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(284, 392); c.lineTo(zx(i) - 4, zy(i) + 21); c.stroke(); }
      for (k = 0; k < 10; k++) for (i = 0; i < 32; i++) { var v = V[k * 33 + i] * a[i] / (hoch || 1); if (Math.abs(v) < 0.12) continue; c.globalAlpha = (k === best ? 0.9 : 0.25) * Math.abs(v); c.strokeStyle = farbe(v > 0 ? 1 : -1); c.lineWidth = 1 + 3 * Math.abs(v); c.beginPath(); c.moveTo(zx(i) + 74, zy(i) + 21); c.lineTo(ax - 8, ay(k) + 14); c.stroke(); }
      c.globalAlpha = 1; for (i = 0; i < 32; i++) { var m = 0, j; for (j = 0; j < 256; j++) m = Math.max(m, Math.abs(W[i * 257 + j])); for (j = 0; j < 256; j++) { c.fillStyle = farbe(W[i * 257 + j] / m * 1.3); c.fillRect(zx(i) + j % 16 * 2.7, zy(i) + (j >> 4) * 2.7, 2.8, 2.8); } c.fillStyle = farbe(a[i]); c.beginPath(); c.arc(zx(i) + 60, zy(i) + 21, 11, 0, 7); c.fill(); c.strokeStyle = "#9C9A94"; c.lineWidth = 1; c.stroke(); }
      c.font = "600 34px Inter, Segoe UI, sans-serif"; c.textBaseline = "middle"; for (k = 0; k < 10; k++) { c.fillStyle = k === best ? "#F0A184" : "#C9C6BF"; c.fillText(Z[k], ax, ay(k) + 14); c.fillStyle = "#3D3D3A"; c.fillRect(ax + 40, ay(k) + 2, 190, 22); c.fillStyle = k === best ? "#D97757" : "#8F8D87"; c.fillRect(ax + 40, ay(k) + 2, 190 * o[k], 22); }
      aus.gelesen.textContent = Z[best]; aus.sicher.textContent = Math.round(o[best] * 100) + " %"; aus.soll.textContent = eigenes ? "–" : Z[P[beispiel][1]];
    }
    function zeigen(ganz) { if (ganz || netz.schritte % 20 < 8 || !verlauf.length) verlauf.push([netz.schritte, treffer()]); if (!eigenes && !ganz) beispiel = (beispiel + 7) % P.length; zeichnen(); aus.schritte.textContent = netz.schritte; aus.treffer.textContent = Math.round(verlauf[verlauf.length - 1][1] * 100) + " %"; kurve(linie, [["#F0A184", verlauf]], ENDE, 1); }
    function runde() { var s = [], i; for (i = 0; i < 32; i++) s.push(L[netz.wurf() * L.length | 0]); netz.lerne(s, 0.002, 0.0005); }
    // Selbst malen: freistellen und mittig auf 16 × 16 legen, wie bei den Lernbildern
    function leer() { mc.fillStyle = "#1F1E1D"; mc.fillRect(0, 0, malen.width, malen.height); eigenes = null; }
    function lesen() {
      var N = malen.width, d = mc.getImageData(0, 0, N, N).data, x0 = N, y0 = N, x1 = -1, y1 = -1, x, y; for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (d[(y * N + x) * 4] > 120) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (x1 < 0) return;
      var w = x1 - x0 + 1, h = y1 - y0 + 1, s = 14 / Math.max(w, h), nw = Math.max(1, Math.round(w * s)), nh = Math.max(1, Math.round(h * s)), e = new Float32Array(256), hoch = 0.01, i, j, sum, n;
      for (y = 0; y < nh; y++) for (x = 0; x < nw; x++) { sum = n = 0; for (j = Math.floor(y * h / nh); j < Math.max(Math.floor(y * h / nh) + 1, (y + 1) * h / nh); j++) for (i = Math.floor(x * w / nw); i < Math.max(Math.floor(x * w / nw) + 1, (x + 1) * w / nw); i++) { sum += Math.max(0, d[((y0 + j) * N + x0 + i) * 4] - 31) / 224; n++; } e[((16 - nh >> 1) + y) * 16 + (16 - nw >> 1) + x] = sum / n; hoch = Math.max(hoch, sum / n); }
      for (i = 0; i < 256; i++) e[i] /= hoch; eigenes = e; zeichnen();
    }
    var vor = null; function ort(e) { var r = malen.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * malen.width, (e.clientY - r.top) / r.height * malen.height]; }
    malen.addEventListener("pointerdown", function (e) { malen.setPointerCapture(e.pointerId); if (!eigenes) leer(); vor = ort(e); strich(e); }); malen.addEventListener("pointermove", function (e) { if (vor) strich(e); }); ["pointerup", "pointercancel"].forEach(function (n) { malen.addEventListener(n, function () { if (vor) { vor = null; lesen(); } }); });
    function strich(e) { var p = ort(e); mc.strokeStyle = "#FFFFFF"; mc.lineWidth = 20; mc.lineCap = mc.lineJoin = "round"; mc.beginPath(); mc.moveTo(vor[0], vor[1]); mc.lineTo(p[0] + 0.1, p[1]); mc.stroke(); vor = p; }
    feld.querySelector("[data-tun=weg]").addEventListener("click", function () { leer(); zeichnen(); }); feld.querySelector("[data-tun=weiter]").addEventListener("click", function () { leer(); beispiel = (beispiel + 1) % P.length; zeichnen(); });
    Promise.all([fetch("/assets/labor-lernen/zeichen.json").then(function (a) { if (!a.ok) throw 0; return a.json(); }), fetch("/assets/labor-lernen/zeichen.bin").then(function (a) { if (!a.ok) throw 0; return a.arrayBuffer(); })]).then(function (t) {
      var b = new Uint8Array(t[1]), n = t[0].lernen + t[0].pruefen, i, j, x, v; Z = t[0].zeichen; for (i = 0; i < n; i++) { x = new Float32Array(256); for (j = 0; j < 128; j++) { v = b[n + i * 128 + j]; x[2 * j] = (v >> 4) / 15; x[2 * j + 1] = (v & 15) / 15; } (i < t[0].lernen ? L : P).push([x, b[i]]); }
      neu(); leer(); steuern(feld, function () { return netz.schritte >= ENDE; }, runde, zeigen, neu, 6); zeigen(true);
    }).catch(function () { feld.querySelector(".flug-fehler").hidden = false; });
  }

  // ---------- 2 · Gewohnheiten, wie in der Gans ----------
  function gewohnheit() {
    var feld = document.querySelector("[data-gewohnheit]"); if (!feld) return;
    var karte = feld.querySelector("canvas.tage"), c = karte.getContext("2d"), linie = feld.querySelector("canvas.kurve"), aus = werte(feld), K = 6, D = [], ALT = 480, netz, verlauf, zaehlen, ENDE = 1200;
    function neu() {
      netz = window.CaelumNetz([4 + K, 24, 16, K], 7); verlauf = []; D = []; var r = window.CaelumNetz([1, 1], 11).wurf, t = 8, v = -1, i, y, oft = [0, 0, 0, 0, 0, 0];
      // erfundene Gewohnheit: morgens Notizen, danach fast immer Aufgaben, mittags Timer, nachmittags Roadmap, abends Pause; dazu 15 % Zufall
      for (i = 0; i < 600; i++) { t = (t + 0.3 + r() * 1.5) % 24; y = r() < 0.15 ? r() * K | 0 : v === 0 ? 1 : t < 10 && t > 5 ? 0 : t < 14 && t >= 10 ? 2 : t < 18 && t >= 14 ? 3 : t >= 18 && t < 22 ? 4 : 5; D.push([merkmale(t, v), y]); if (i < ALT) oft[y]++; v = y; }
      var best = oft.indexOf(Math.max.apply(null, oft)); zaehlen = D.slice(ALT).filter(function (d) { return d[1] === best; }).length / (D.length - ALT);
    }
    function merkmale(t, v) { var x = new Float32Array(4 + K), h = t / 24 * 2 * Math.PI; x[0] = Math.sin(h); x[1] = Math.cos(h); x[2] = Math.sin(2 * h); x[3] = Math.cos(2 * h); if (v >= 0) x[4 + v] = 1; return x; }
    function zeigen() {
      var i, k, o, b = karte.width / 48, h = karte.height / K, p = D.slice(ALT), n = 0; p.forEach(function (d) { if (netz.bestes(d[0]) === d[1]) n++; }); verlauf.push([netz.schritte, n / p.length]); c.fillStyle = "#1F1E1D"; c.fillRect(0, 0, karte.width, karte.height);
      for (i = 0; i < 48; i++) { o = netz.rechne(merkmale(i / 2 + 0.25, -1)); for (k = 0; k < K; k++) { c.fillStyle = farbe(o[k]); c.fillRect(i * b + 1, k * h + 2, b - 2, h - 4); } }
      aus.schritte.textContent = netz.schritte; aus.netz.textContent = Math.round(n / p.length * 100) + " %"; aus.zaehlen.textContent = Math.round(zaehlen * 100) + " %"; kurve(linie, [["#8FB8F0", [[0, zaehlen], [ENDE, zaehlen]]], ["#F0A184", verlauf]], ENDE, 1);
    }
    neu(); steuern(feld, function () { return netz.schritte >= ENDE; }, function () { var s = [], i; for (i = 0; i < 16; i++) s.push(D[netz.wurf() * ALT | 0]); netz.lerne(s, 0.005, 0.0005); }, zeigen, neu, 4); zeigen();
  }
  zeichen(); gewohnheit();
})();
