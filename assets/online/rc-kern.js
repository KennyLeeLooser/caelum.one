// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 21.12.2026 – Kenny: „so ausbauen und spielen“. Freigabe offen (GB-8).
// RC-Fahrkern für caelum.one: Zeilen 10–227 aus CaelumAtlas/web/rennen.js (Stand 833c38e, 07.12.2026) UNVERÄNDERT kopiert –
// dieselben Rechenschritte wie Unity (Runtime/Core/RcRennen.cs) und das Atlas-Rennen auf oneunitedflower.ch.
// Kenny 21.12.: „das Spiel findet in mehreren Grafiken statt, die Dynamik der Objekte ist dieselbe“ → hier nichts ändern,
// sondern in rennen.js (Codex) und dann neu kopieren. Prüfen: node assets/online/rc-kern.pruefen.mjs <pfad zu rennen.js>
(function (wurzel) {
  'use strict';
// ===== Anfang Kopie rennen.js =====
  const STANDARD = 'caelum-atlas-rennen/1';
  const klemmen = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Kern ----------
  const fahrzeugWerte = () => ({ laenge: 4.5, breite: 2.0, radstand: 2.6, spitze: 40, rueckwaerts: 8, beschleunigung: 14,
    bremse: 30, rollen: 2, querhaftung: 14, lenkwinkel: 0.55 });

  function umkreis(ax, ay, bx, by, cx, cy) {
    const a = Math.hypot(bx - cx, by - cy), b = Math.hypot(ax - cx, ay - cy), c = Math.hypot(ax - bx, ay - by);
    const flaeche2 = Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
    return flaeche2 < 1e-9 ? Infinity : a * b * c / (2 * flaeche2);
  }

  class Strecke {
    constructor(punkte) {
      if (!punkte || punkte.length < 3) throw new Error('Strecke braucht mindestens 3 Punkte');
      let n = punkte.length;
      if (Math.abs(punkte[0][0] - punkte[n - 1][0]) < 1e-9 && Math.abs(punkte[0][1] - punkte[n - 1][1]) < 1e-9) n--;
      this.px = new Float64Array(n); this.py = new Float64Array(n); this.kum = new Float64Array(n + 1); this.radius = new Float64Array(n);
      for (let i = 0; i < n; i++) { this.px[i] = punkte[i][0]; this.py[i] = punkte[i][1]; }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.kum[i + 1] = this.kum[i] + Math.hypot(this.px[j] - this.px[i], this.py[j] - this.py[i]); }
      this.laenge = this.kum[n];
      const { px, py } = this;
      for (let i = 0; i < n; i++) this.radius[i] = umkreis(px[(i + n - 1) % n], py[(i + n - 1) % n], px[i], py[i], px[(i + 1) % n], py[(i + 1) % n]);
      this.name = ''; this.stadt = ''; this.massstab = 200; this.breite = 4; this.hoehe = 0.45; this.startAnteil = 0;
      this.runden = 3; this.sektoren = [1 / 3, 2 / 3]; this.fahrzeug = fahrzeugWerte();
    }
    get anzahl() { return this.px.length; }
    wickeln(s) { s %= this.laenge; return s < 0 ? s + this.laenge : s; }
    segment(s) {
      s = this.wickeln(s);
      let lo = 0, hi = this.px.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.kum[m] <= s) lo = m; else hi = m - 1; }
      return lo;
    }
    /** Punkt und Richtung (Einheitsvektor) auf der Mittellinie bei Bogenlänge s. */
    punkt(s) {
      s = this.wickeln(s);
      const { px, py, kum } = this, i = this.segment(s), j = (i + 1) % px.length;
      const l = kum[i + 1] - kum[i], t = l > 0 ? (s - kum[i]) / l : 0;
      const dx = (px[j] - px[i]) / Math.max(l, 1e-9), dy = (py[j] - py[i]) / Math.max(l, 1e-9);
      return { x: px[i] + (px[j] - px[i]) * t, y: py[i] + (py[j] - py[i]) * t, dx, dy };
    }
    /** Kleinster Kurvenradius zwischen s und s + weite. */
    radiusVoraus(s, weite) {
      let r = Infinity;
      const n = this.px.length;
      for (let i = this.segment(s), d = 0; d <= weite + 1e-9; i = (i + 1) % n) {
        r = Math.min(r, this.radius[i]);
        d += this.kum[i + 1] - this.kum[i];
        if (d > this.laenge) break;
      }
      return r;
    }
    /** Nächster Punkt der Mittellinie; nahe = letzte Bogenlänge (sucht nur ±60 m). quer > 0 = links der Fahrtrichtung. */
    projizieren(x, y, nahe) {
      const { px, py, kum } = this, n = px.length;
      let von = 0, bis = n;
      if (nahe !== undefined && nahe !== null && this.laenge > 240) {
        von = this.segment(nahe - 60);
        const b = this.segment(nahe + 60);
        bis = b >= von ? b - von + 1 : b + n - von + 1;
      }
      let best = Number.MAX_VALUE, bs = 0, bq = 0, bdx = 1, bdy = 0;
      for (let k = 0; k < bis; k++) {
        const i = (von + k) % n, j = (i + 1) % n;
        const vx = px[j] - px[i], vy = py[j] - py[i], l2 = vx * vx + vy * vy;
        if (l2 <= 0) continue;
        const t = Math.max(0, Math.min(1, ((x - px[i]) * vx + (y - py[i]) * vy) / l2));
        const qx = px[i] + vx * t, qy = py[i] + vy * t;
        const d2 = (x - qx) * (x - qx) + (y - qy) * (y - qy);
        if (d2 < best) {
          const l = Math.sqrt(l2);
          best = d2; bs = kum[i] + l * t; bdx = vx / l; bdy = vy / l;
          bq = bdx * (y - qy) - bdy * (x - qx);
        }
      }
      return { s: this.wickeln(bs), quer: bq, dx: bdx, dy: bdy };
    }
    /** Oval wie RcStrecke.Oval: gegen den Uhrzeigersinn, Start am Anfang der unteren Geraden. */
    static oval(ax, ay, bx, by, r, schritt = 10, bogen = 24) {
      const lx = bx - ax, ly = by - ay, l = Math.sqrt(lx * lx + ly * ly);
      const ux = lx / l, uy = ly / l, nx = -uy, ny = ux;
      const p = [];
      const g = Math.max(1, Math.ceil(l / schritt));
      for (let i = 0; i < g; i++) { const t = l * i / g; p.push([ax + ux * t - nx * r, ay + uy * t - ny * r]); }
      for (let i = 0; i < bogen; i++) {
        const w = -Math.PI / 2 + Math.PI * i / bogen;
        p.push([bx + (ux * Math.cos(w) + nx * Math.sin(w)) * r, by + (uy * Math.cos(w) + ny * Math.sin(w)) * r]);
      }
      for (let i = 0; i < g; i++) { const t = l * (g - i) / g; p.push([ax + ux * t + nx * r, ay + uy * t + ny * r]); }
      for (let i = 0; i < bogen; i++) {
        const w = Math.PI / 2 + Math.PI * i / bogen;
        p.push([ax + (ux * Math.cos(w) + nx * Math.sin(w)) * r, ay + (uy * Math.cos(w) + ny * Math.sin(w)) * r]);
      }
      return p;
    }
    /** Liest eine Strecke im Format caelum-atlas-rennen/1 (Objekt oder JSON-Text). */
    static lesen(json) {
      const o = typeof json === 'string' ? JSON.parse(json) : json;
      if (!o || o.standard !== STANDARD) throw new Error('Rennen: Standard ' + STANDARD + ' erwartet');
      let punkte;
      if (Array.isArray(o.punkte)) punkte = o.punkte.map(pp => [Number(pp[0]), Number(pp[1])]);
      else if (o.form && o.form.art === 'oval') {
        const f = o.form;
        punkte = Strecke.oval(f.von[0], f.von[1], f.bis[0], f.bis[1], f.abstand ?? 8, f.schritt ?? 10, Math.trunc(f.bogen ?? 24));
      } else throw new Error('Rennen: weder „punkte“ noch „form“');
      const s = new Strecke(punkte);
      s.name = o.name ?? ''; s.stadt = o.stadt ?? '';
      s.massstab = o.massstab ?? 200; s.breite = o.breite ?? 4; s.hoehe = o.hoehe ?? 0.45;
      s.runden = Math.trunc(o.runden ?? 3); s.startAnteil = o.start ?? 0;
      if (Array.isArray(o.sektoren)) s.sektoren = o.sektoren.map(Number);
      if (o.fahrzeug) for (const k of Object.keys(s.fahrzeug)) if (typeof o.fahrzeug[k] === 'number') s.fahrzeug[k] = o.fahrzeug[k];
      return s;
    }
  }

  /** Arcade-Fahrphysik wie RcFahrt (Wände = Fahrbahnrand). Richtung: Bogenmass, 0 = Ost, gegen den Uhrzeigersinn. */
  class Fahrt {
    constructor(strecke) { this.strecke = strecke; this.wandkontakte = 0; this.anDerWand = false; this.zuruecksetzen(strecke.startAnteil * strecke.laenge); }
    zuruecksetzen(s) {
      const p = this.strecke.punkt(s);
      this.x = p.x; this.y = p.y; this.richtung = Math.atan2(p.dy, p.dx); this.v = 0; this.s = this.strecke.wickeln(s); this.quer = 0; this.lenkung = 0;
    }
    /** gas: −1 (bremsen/rückwärts) … 1, lenken: −1 (rechts) … 1 (links). */
    schritt(dt, gas, lenken) {
      const W = this.strecke.fahrzeug;
      gas = klemmen(gas, -1, 1); lenken = klemmen(lenken, -1, 1);
      if (gas > 0) {
        if (this.v < 0) this.v = Math.min(0, this.v + W.bremse * gas * dt);
        else this.v += W.beschleunigung * gas * Math.max(0, 1 - this.v / W.spitze) * dt;
      } else if (gas < 0) {
        if (this.v > 0.3) this.v = Math.max(0, this.v + W.bremse * gas * dt);
        else this.v = Math.max(-W.rueckwaerts, this.v + W.beschleunigung * 0.5 * gas * dt);
      } else this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), W.rollen * dt);

      const ziel = lenken * W.lenkwinkel / (1 + Math.abs(this.v) / 18);
      this.lenkung += Math.max(-4 * dt, Math.min(4 * dt, ziel - this.lenkung));
      let omega = this.v / W.radstand * Math.tan(this.lenkung);
      const grenze = Math.abs(this.v) > 0.5 ? W.querhaftung / Math.abs(this.v) : Number.MAX_VALUE;
      if (Math.abs(omega) > grenze) {
        this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), (Math.abs(omega) - grenze) * Math.abs(this.v) * 0.6 * dt);
        omega = Math.sign(omega) * grenze;
      }
      this.richtung += omega * dt;
      this.x += Math.cos(this.richtung) * this.v * dt;
      this.y += Math.sin(this.richtung) * this.v * dt;

      const p = this.strecke.projizieren(this.x, this.y, this.s);
      this.s = p.s; this.quer = p.quer;
      const rand = this.strecke.breite / 2 - W.breite / 2;
      this.anDerWand = false;
      if (Math.abs(this.quer) > rand) {
        const nx = -p.dy, ny = p.dx, zuviel = this.quer - Math.sign(this.quer) * rand;
        this.x -= nx * zuviel; this.y -= ny * zuviel; this.quer -= zuviel;
        const laengs = Math.cos(this.richtung) * p.dx + Math.sin(this.richtung) * p.dy;
        this.v *= Math.max(0.35, Math.abs(laengs)) * 0.97;
        const tang = Math.atan2(p.dy, p.dx) + (laengs < 0 ? Math.PI : 0);
        const diff = Math.atan2(Math.sin(tang - this.richtung), Math.cos(tang - this.richtung));
        this.richtung += diff * 0.5;
        this.anDerWand = true; this.wandkontakte++;
      }
    }
    /** Autopilot (Selbsttest, Demo): fährt die Mittellinie, bremst vor engen Kurven. */
    autopilot() {
      const W = this.strecke.fahrzeug;
      const voraus = Math.max(5, Math.abs(this.v) * 0.5);
      const z = this.strecke.punkt(this.s + voraus);
      const soll = Math.atan2(z.y - this.y, z.x - this.x);
      const diff = Math.atan2(Math.sin(soll - this.richtung), Math.cos(soll - this.richtung));
      const lenken = klemmen(diff * 3, -1, 1);
      const bremsweg = this.v * this.v / (2 * W.bremse * 0.7) + 6;
      const r = this.strecke.radiusVoraus(this.s, bremsweg);
      const vZiel = Math.min(W.spitze, Math.sqrt(W.querhaftung * 0.8 * r));
      const gas = this.v < vZiel - 0.5 ? 1 : this.v > vZiel + 0.5 ? -1 : 0.3;
      return [gas, lenken];
    }
  }

  /** Zeitnahme wie RcZeitnahme: Runden und Sektoren über den aufsummierten Fortschritt (rückwärts zählt negativ). */
  class Zeitnahme {
    constructor(s) {
      this.laenge = s.laenge; this.start = s.wickeln(s.startAnteil * s.laenge); this.sektoren = s.sektoren || [];
      this.runden = Math.max(1, s.runden);
      this.letzteS = this.start; this.fortschrittM = 0; this.rundenStart = 0; this.naechsterSektor = 0;
      this.rundenzeiten = []; this.sektorzeiten = []; this.zeit = 0; this.rundeFertig = null;
    }
    get runde() { return Math.min(this.runden, this.rundenzeiten.length + 1); }
    get fertig() { return this.rundenzeiten.length >= this.runden; }
    get besteRunde() { return this.rundenzeiten.reduce((b, r) => Math.min(b, r), Infinity); }
    get fortschritt() { return this.fortschrittM / this.laenge; }
    weiter(s, dt) {
      if (this.fertig) return;
      this.zeit += dt;
      let d = s - this.letzteS;
      if (d > this.laenge / 2) d -= this.laenge; else if (d < -this.laenge / 2) d += this.laenge;
      this.letzteS = s;
      this.fortschrittM += d;
      const inRunde = this.fortschrittM - this.rundenzeiten.length * this.laenge;
      while (this.naechsterSektor < this.sektoren.length && inRunde >= this.sektoren[this.naechsterSektor] * this.laenge) {
        this.sektorzeiten.push(this.zeit - this.rundenStart);
        this.naechsterSektor++;
      }
      if (inRunde >= this.laenge) {
        const r = this.zeit - this.rundenStart;
        this.rundenzeiten.push(r);
        this.rundenStart = this.zeit; this.naechsterSektor = 0;
        if (this.rundeFertig) this.rundeFertig(this.rundenzeiten.length, r);
      }
    }
    /** „1:23.45“ bzw. „23.45“. */
    static format(sek) {
      if (!Number.isFinite(sek)) return '–';
      const m = Math.trunc(sek / 60), r = sek - m * 60;
      return m > 0 ? m + ':' + (r < 10 ? '0' : '') + r.toFixed(2) : r.toFixed(2);
    }
  }

// ===== Ende Kopie rennen.js =====
  wurzel.CaelumRcKern = { STANDARD, Strecke, Fahrt, Zeitnahme };
})(typeof globalThis !== 'undefined' ? globalThis : this);
