/* Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
 * KI-Beitrag (Claude, GB-7), 04.12.2026. Freigabe Kenny (GB-8) offen.
 * Caelum Pixel-Fenster · Web-Baustein für caelum.one (Simulator im Browser).
 *
 * Die Webseite hat keinen USB-Zugriff. Darum läuft hier der Spielkern „Sternenfang“ selbst im Browser:
 * eine getreue Übertragung von src/spiel.c nach JavaScript (gleicher Zufall, gleiche Logik, gleiche Pakete).
 * Der Kern schreibt seine Pakete in eine nachgebildete UART (8N1, 10 Bit je Byte, wählbare Baudrate).
 * Ein Empfänger liest den Byte-Strom wie das Fenster in WSL: Pakete mit CRC-16, Kacheln, Palette, CAELUM-Zeilen.
 * So zeigt die Seite ehrlich, was durch die Leitung passt. Die Rechenzeit ist die des Browsers, nicht die des BW15.
 *
 * Einbau (strenge CSP, kein Inline-Code):
 *   <link rel="stylesheet" href="/assets/pixelfenster-web.css">
 *   <div class="cpf" data-pixelfenster data-baud="115200"></div>
 *   <script src="/assets/pixelfenster-web.js" defer></script>
 * Alle sichtbaren Texte stehen in TEXTE (deutsch = Quelle). Mit window.CaelumPixelfenster.einbauen(el, {texte})
 * lassen sie sich ersetzen. Format und Rechnung: grafik/pixelfenster/PROTOKOLL.md im Repo CaelumFlash. */
(function () {
  "use strict";

  /* ================= Spielkern (Übertragung von src/spiel.c) ================= */
  const BILD_B = 256, BILD_H = 224, KACHEL = 8, KX = 32, KY = 28, KACHEL_BYTE = 32, PROTOKOLL_VERSION = 1;
  const P_HALLO = 72, P_PALETTE = 80, P_KACHELN = 75, P_BILD = 66, P_TASTEN = 84, P_NEU = 78; // 'H' 'P' 'K' 'B' 'T' 'N'
  const T_LINKS = 1, T_RECHTS = 2, T_OBEN = 4, T_UNTEN = 8, T_A = 16, T_B = 32, T_START = 64;
  const SCHRITT_US = 16667;

  const RGB = (r, g, b) => (((r & 0xf8) << 8) | ((g & 0xfc) << 3) | (b >> 3)) & 0xffff;
  const crc16 = (d, von, bis, crc) => { // CRC-16/CCITT-FALSE
    for (let i = von; i < bis; i++) {
      crc ^= d[i] << 8;
      for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
    return crc;
  };
  const betrag = v => (v < 0 ? -v : v);

  const K_LEER = 0, K_WAND = 1, K_STERN = 2, K_SCHRIFT = 3;
  const ZEICHEN = " 0123456789ABCDEFIKLMNPSTUX-";
  const GLYPHE = [
    [0, 0, 0, 0, 0, 0, 0],
    [0x0E, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0E], [0x04, 0x0C, 0x04, 0x04, 0x04, 0x04, 0x0E],
    [0x0E, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1F], [0x1F, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0E],
    [0x02, 0x06, 0x0A, 0x12, 0x1F, 0x02, 0x02], [0x1F, 0x10, 0x1E, 0x01, 0x01, 0x11, 0x0E],
    [0x06, 0x08, 0x10, 0x1E, 0x11, 0x11, 0x0E], [0x1F, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
    [0x0E, 0x11, 0x11, 0x0E, 0x11, 0x11, 0x0E], [0x0E, 0x11, 0x11, 0x0F, 0x01, 0x02, 0x0C],
    [0x0E, 0x11, 0x11, 0x1F, 0x11, 0x11, 0x11], [0x1E, 0x11, 0x11, 0x1E, 0x11, 0x11, 0x1E],
    [0x0E, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0E], [0x1C, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1C],
    [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x1F], [0x1F, 0x10, 0x10, 0x1E, 0x10, 0x10, 0x10],
    [0x0E, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0E], [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
    [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1F], [0x11, 0x1B, 0x15, 0x15, 0x11, 0x11, 0x11],
    [0x11, 0x11, 0x19, 0x15, 0x13, 0x11, 0x11], [0x1E, 0x11, 0x11, 0x1E, 0x10, 0x10, 0x10],
    [0x0F, 0x10, 0x10, 0x0E, 0x01, 0x01, 0x1E], [0x1F, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
    [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0E], [0x11, 0x11, 0x0A, 0x04, 0x0A, 0x11, 0x11],
    [0, 0, 0, 0x1F, 0, 0, 0]];
  const KUNST = [
    "00000000" + "00000000" + "00000000" + "00000000" + "00000000" + "00000000" + "00000000" + "00000001",
    "33333332" + "32222221" + "32222221" + "32222221" + "32222221" + "32222221" + "32222221" + "21111111",
    "00000000" + "00080000" + "00090000" + "08999800" + "00090000" + "00080000" + "00000000" + "00000001"];
  const S_RING = 0, S_FUNKE1 = 1, S_FUNKE2 = 2, MAX_FUNKEN = 8, KACHELN_JE_PAKET = 30;

  function Spielkern(pf) { // pf = { senden(Uint8Array), mikros() }
    const farben = [
      RGB(0x07, 0x09, 0x0d), RGB(0x16, 0x1c, 0x2a), RGB(0x1c, 0x24, 0x35), RGB(0x3a, 0x4a, 0x6a),
      RGB(0x7c, 0x9b, 0xff), RGB(0x4b, 0xe3, 0xc8), RGB(0xe9, 0xed, 0xf3), RGB(0x8c, 0x97, 0xa8),
      RGB(0xd9, 0xb3, 0x5a), RGB(0xff, 0xff, 0xff), RGB(0xff, 0x5d, 0x5d), RGB(0xff, 0xad, 0x33),
      RGB(0x35, 0xd0, 0x7f), RGB(0xb4, 0x8c, 0xff), RGB(0x0c, 0x10, 0x18), RGB(0xff, 0xff, 0xff)];
    const FUNKELN = [RGB(0xd9, 0xb3, 0x5a), RGB(0xff, 0xf3, 0xb0), RGB(0xff, 0xff, 0xff),
                     RGB(0x4b, 0xe3, 0xc8), RGB(0x7c, 0x9b, 0xff), RGB(0xff, 0xad, 0x33)];
    const kacheln = new Uint8Array((K_SCHRIFT + ZEICHEN.length) * KACHEL_BYTE);
    const figur = new Uint8Array(3 * 256);
    const karte = new Uint8Array(KY * KX);
    const neuObj = () => ({ x: 0, y: 0, vx: 0, vy: 0 });
    const spieler = neuObj(), funken = Array.from({ length: MAX_FUNKEN }, neuObj);
    let nfunken = 0, punkte = 0, zufall = 0, leben = 0, stufe = 0, sterne = 0, schutz = 0, ende = 0, ende_ticks = 0, tick = 0;
    let tasten = 0, tasten_alt = 0, steuer = 0, ohne_taste = 0, auto_ziel_ticks = 0, auto_richtung = 0, haengt = 0, autopilot = 0;

    const rnd = () => { zufall = (Math.imul(zufall, 1664525) + 1013904223) >>> 0; return zufall >>> 8; };
    const punkt = (k, o, x, y, f) => {
      const i = o + y * 4 + (x >> 1);
      k[i] = (x & 1) ? ((k[i] & 0xf0) | f) : ((k[i] & 0x0f) | (f << 4));
    };

    function figurenBauen() {
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
          const dx = 2 * x - 15, dy = 2 * y - 15, r2 = dx * dx + dy * dy, m = betrag(dx) + betrag(dy);
          figur[S_RING * 256 + y * 16 + x] = r2 <= 16 ? 15 : (r2 >= 90 && r2 <= 210) ? (dx + dy < 0 ? 4 : 5) : 0;
          let f1 = 0, f2 = 0;
          if (m <= 6) f1 = f2 = 10;
          else if (m <= 11) f1 = f2 = 11;
          if (!f1 && (betrag(dx) <= 1 || betrag(dy) <= 1) && m <= 17) f1 = 8;
          if (!f2 && betrag(betrag(dx) - betrag(dy)) <= 1 && m <= 20) f2 = 8;
          figur[S_FUNKE1 * 256 + y * 16 + x] = f1;
          figur[S_FUNKE2 * 256 + y * 16 + x] = f2;
        }
    }

    function kachelnBauen() {
      kacheln.fill(0);
      for (let i = 0; i < 3; i++)
        for (let p = 0; p < 64; p++) {
          const c = KUNST[i].charCodeAt(p);
          punkt(kacheln, i * KACHEL_BYTE, p % 8, (p / 8) | 0, c <= 57 ? c - 48 : c - 97 + 10);
        }
      for (let z = 0; z < ZEICHEN.length; z++) {
        const o = (K_SCHRIFT + z) * KACHEL_BYTE;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) punkt(kacheln, o, x, y, 1);
        for (let y = 0; y < 7; y++)
          for (let x = 0; x < 5; x++) if (GLYPHE[z][y] & (0x10 >> x)) punkt(kacheln, o, x + 1, y, 6);
      }
    }

    const zeichenKachel = c => { const z = ZEICHEN.indexOf(c); return K_SCHRIFT + (z < 0 ? 0 : z); };
    const wand = (px, py) => (px < 0 || py < KACHEL || px >= BILD_B || py >= BILD_H) ? 1
      : karte[((py / KACHEL) | 0) * KX + ((px / KACHEL) | 0)] === K_WAND;
    const frei = (x16, y16) => {
      const x = (x16 >> 4) + 2, y = (y16 >> 4) + 2;
      return !wand(x, y) && !wand(x + 11, y) && !wand(x, y + 11) && !wand(x + 11, y + 11);
    };
    const schreiben = (tx, ty, s) => { for (let i = 0; i < s.length && tx < KX; i++, tx++) karte[ty * KX + tx] = zeichenKachel(s[i]); };
    const zahl = (v, stellen) => String(v % Math.pow(10, stellen)).padStart(stellen, "0");

    function kopfzeile() {
      schreiben(0, 0, "PUNKTE " + zahl(punkte, 5) + "  LEBEN " + zahl(leben, 1) + "  STUFE " + zahl(stufe, 2) + " ");
    }

    function stufeBauen() {
      for (let y = 1; y < KY; y++)
        for (let x = 0; x < KX; x++)
          karte[y * KX + x] = (y === 1 || y === KY - 1 || x === 0 || x === KX - 1) ? K_WAND : K_LEER;
      let balken = 8 + 2 * stufe;
      if (balken > 24) balken = 24;
      for (let i = 0; i < balken; i++) {
        const laenge = 3 + (rnd() % 4), waag = rnd() & 1;
        const tx = 3 + (rnd() % 26), ty = 4 + (rnd() % 21);
        for (let j = 0; j < laenge; j++) {
          const x = tx + (waag ? j : 0), y = ty + (waag ? 0 : j);
          if (x > 0 && x < KX - 1 && y > 1 && y < KY - 1 && !(x < 7 && y < 7)) karte[y * KX + x] = K_WAND;
        }
      }
      sterne = 0;
      for (let versuch = 0; sterne < 20 && versuch < 2000; versuch++) {
        const x = 1 + (rnd() % (KX - 2)), y = 2 + (rnd() % (KY - 3));
        if (karte[y * KX + x] === K_LEER && !(x < 6 && y < 6)) { karte[y * KX + x] = K_STERN; sterne++; }
      }
      spieler.x = 16 << 4; spieler.y = 24 << 4;
      nfunken = Math.min(2 + stufe, MAX_FUNKEN);
      const tempo = Math.min(16 + 4 * stufe, 40);
      for (let i = 0; i < nfunken; i++) {
        const f = funken[i];
        for (let versuch = 0; versuch < 500; versuch++) {
          f.x = (8 + rnd() % (BILD_B - 32)) << 4;
          f.y = (16 + rnd() % (BILD_H - 40)) << 4;
          if (frei(f.x, f.y) && (f.x >> 4) + (f.y >> 4) > 120) break;
        }
        f.vx = (rnd() & 1) ? tempo : -tempo;
        f.vy = (rnd() & 1) ? tempo : -tempo;
      }
      schutz = 60;
    }

    function neuesSpiel() { punkte = 0; leben = 3; stufe = 1; ende = 0; stufeBauen(); }

    function autopilotSteuern() {
      const sx = (spieler.x >> 4) + 8, sy = (spieler.y >> 4) + 8;
      if (auto_ziel_ticks > 0) { auto_ziel_ticks--; return auto_richtung; }
      let best = 1 << 30, zx = sx, zy = sy;
      for (let y = 2; y < KY - 1; y++)
        for (let x = 1; x < KX - 1; x++)
          if (karte[y * KX + x] === K_STERN) {
            const d = betrag(x * 8 + 4 - sx) + betrag(y * 8 + 4 - sy);
            if (d < best) { best = d; zx = x * 8 + 4; zy = y * 8 + 4; }
          }
      let m = 0;
      if (zx < sx - 1) m |= T_LINKS;
      if (zx > sx + 1) m |= T_RECHTS;
      if (zy < sy - 1) m |= T_OBEN;
      if (zy > sy + 1) m |= T_UNTEN;
      if (haengt > 20) {
        const R = [T_LINKS | T_OBEN, T_RECHTS | T_OBEN, T_LINKS | T_UNTEN, T_RECHTS | T_UNTEN];
        auto_richtung = R[rnd() % 4]; auto_ziel_ticks = 40; haengt = 0;
      }
      return m;
    }

    function logik() {
      tick++;
      ohne_taste = tasten ? 0 : ohne_taste + 1;
      autopilot = ohne_taste > 180 ? 1 : 0;
      steuer = autopilot ? autopilotSteuern() : tasten;
      const neu = steuer & ~tasten_alt & 0xff;
      tasten_alt = steuer;
      if (ende) {
        ende_ticks++;
        if ((neu & (T_A | T_START)) || (autopilot && ende_ticks > 180)) neuesSpiel();
        kopfzeile();
        return;
      }
      const v = (steuer & T_B) ? 36 : 24, ax = spieler.x, ay = spieler.y;
      const nx = spieler.x + ((steuer & T_RECHTS) ? v : 0) - ((steuer & T_LINKS) ? v : 0);
      if (frei(nx, spieler.y)) spieler.x = nx;
      const ny = spieler.y + ((steuer & T_UNTEN) ? v : 0) - ((steuer & T_OBEN) ? v : 0);
      if (frei(spieler.x, ny)) spieler.y = ny;
      haengt = (steuer && ax === spieler.x && ay === spieler.y) ? haengt + 1 : 0;

      const px = spieler.x >> 4, py = spieler.y >> 4;
      for (let y = py + 4; y <= py + 11; y += 7)
        for (let x = px + 4; x <= px + 11; x += 7) {
          const i = ((y / KACHEL) | 0) * KX + ((x / KACHEL) | 0);
          if (karte[i] === K_STERN) {
            karte[i] = K_LEER;
            punkte += 10;
            if (--sterne === 0) { stufe++; punkte += 100; stufeBauen(); }
          }
        }
      for (let i = 0; i < nfunken; i++) {
        const f = funken[i];
        if (frei(f.x + f.vx, f.y)) f.x += f.vx; else f.vx = -f.vx;
        if (frei(f.x, f.y + f.vy)) f.y += f.vy; else f.vy = -f.vy;
        if (!schutz && betrag((f.x - spieler.x) >> 4) < 11 && betrag((f.y - spieler.y) >> 4) < 11) {
          schutz = 120; spieler.x = 16 << 4; spieler.y = 24 << 4;
          if (--leben <= 0) { ende = 1; ende_ticks = 0; schreiben(14, 13, "ENDE"); }
        }
      }
      if (schutz) schutz--;
      kopfzeile();
    }

    /* ---- Pakete ---- */
    const paket = new Uint8Array(10 + KACHELN_JE_PAKET * (2 + KACHEL_BYTE)); // Kopf 5 + Nr 2 + Anzahl 1 + Kacheln + CRC 2
    let plen = 0, sende_us = 0, byte_summe = 0;
    const raus = (d, n) => { const t = pf.mikros(); pf.senden(d.slice(0, n)); sende_us += pf.mikros() - t; byte_summe += n; };
    const p8 = v => { paket[plen++] = v & 0xff; };
    const p16 = v => { p8(v); p8(v >>> 8); };
    const p32 = v => { p16(v); p16(v >>> 16); };
    const beginn = art => { paket[0] = 0xca; paket[1] = 0xe1; paket[2] = art; plen = 5; };
    const schluss = () => {
      const n = plen - 5;
      paket[3] = n & 0xff; paket[4] = n >> 8;
      p16(crc16(paket, 2, plen, 0xffff));
      raus(paket, plen);
    };
    function caelumZeile(key, wert) {
      const s = "CAELUM " + key + "=" + Math.trunc(wert) + "\n", b = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      raus(b, b.length);
    }

    const gesendet = new Uint8Array(KY * KX * KACHEL_BYTE), k = new Uint8Array(KACHEL_BYTE);
    let alle_neu = 0, hallo_noetig = 0, palette_neu = 0, bild_nr = 0, logik_zeit = 0, letzte_sende_us = 0, gestartet = 0;

    function spriteInKachel(px0, py0, o, art) {
      const sx = o.x >> 4, sy = o.y >> 4;
      if (sx + 16 <= px0 || sx >= px0 + KACHEL || sy + 16 <= py0 || sy >= py0 + KACHEL) return;
      const x0 = Math.max(sx, px0), x1 = Math.min(sx + 16, px0 + KACHEL);
      const y0 = Math.max(sy, py0), y1 = Math.min(sy + 16, py0 + KACHEL);
      for (let y = y0; y < y1; y++)
        for (let x = x0; x < x1; x++) {
          const c = figur[art * 256 + (y - sy) * 16 + (x - sx)];
          if (c) punkt(k, 0, x - px0, y - py0, c);
        }
    }

    function zeichnenUndSchicken() {
      let anzahl = 0, im_paket = 0;
      const ring_sichtbar = !(schutz & 4), funke_art = ((tick >> 3) & 1) ? S_FUNKE2 : S_FUNKE1;
      for (let ty = 0; ty < KY; ty++)
        for (let tx = 0; tx < KX; tx++) {
          const idx = ty * KX + tx, g = idx * KACHEL_BYTE, q = karte[idx] * KACHEL_BYTE;
          k.set(kacheln.subarray(q, q + KACHEL_BYTE));
          if (ty > 0) {
            for (let i = 0; i < nfunken; i++) spriteInKachel(tx * KACHEL, ty * KACHEL, funken[i], funke_art);
            if (ring_sichtbar) spriteInKachel(tx * KACHEL, ty * KACHEL, spieler, S_RING);
          }
          if (!alle_neu) {
            let gleich = true;
            for (let i = 0; i < KACHEL_BYTE; i++) if (k[i] !== gesendet[g + i]) { gleich = false; break; }
            if (gleich) continue;
          }
          gesendet.set(k, g);
          if (!im_paket) { beginn(P_KACHELN); p16(bild_nr); p8(0); }
          p8(tx); p8(ty);
          paket.set(k, plen); plen += KACHEL_BYTE;
          paket[7] = ++im_paket;
          anzahl++;
          if (im_paket === KACHELN_JE_PAKET) { schluss(); im_paket = 0; }
        }
      if (im_paket) schluss();
      alle_neu = 0;
      return anzahl;
    }

    function paletteSchicken(start, anzahl) {
      beginn(P_PALETTE); p8(start); p8(anzahl);
      for (let i = start; i < start + anzahl; i++) p16(farben[i]);
      schluss();
    }

    let mess_start = 0, mess_bilder = 0, mess_rechnen = 0, mess_senden = 0, mess_kacheln = 0, mess_byte = 0;
    function messen(jetzt, rechnen, senden, kach) {
      mess_bilder++; mess_rechnen += rechnen; mess_senden += senden; mess_kacheln += kach;
      const dt = jetzt - mess_start;
      if (dt < 2000000) return;
      const b = mess_bilder;
      caelumZeile("bilder_pro_s_x10", b * 10000000 / dt);
      caelumZeile("rechnen_us", mess_rechnen / b);
      caelumZeile("senden_us", mess_senden / b);
      caelumZeile("kacheln_pro_bild_x10", mess_kacheln * 10 / b);
      caelumZeile("byte_pro_s", (byte_summe - mess_byte) * 1000000 / dt);
      caelumZeile("bild_nr", bild_nr);
      mess_start = jetzt; mess_byte = byte_summe;
      mess_bilder = mess_rechnen = mess_senden = mess_kacheln = 0;
    }

    function start(saat) {
      zufall = (saat >>> 0) || 0xcae1;
      figurenBauen(); kachelnBauen();
      karte.fill(K_SCHRIFT);
      neuesSpiel(); kopfzeile();
      alle_neu = hallo_noetig = 1;
      logik_zeit = mess_start = pf.mikros();
      mess_byte = byte_summe;
      gestartet = 0;
    }

    /* rechne(): Zeit für Logik und Zeichnen in µs, gemessen vom Gastgeber (Browser), nicht vom Kern */
    function bild(rechneUhr) {
      const jetzt = pf.mikros(), d = jetzt - logik_zeit;
      if (gestartet && d < SCHRITT_US) return 0;
      const t0 = rechneUhr(), s0 = sende_us;
      if (hallo_noetig) {
        beginn(P_HALLO); p8(PROTOKOLL_VERSION); p16(BILD_B); p16(BILD_H); p8(4); p8(KACHEL); schluss();
        paletteSchicken(0, 16);
        hallo_noetig = 0;
      }
      let n = gestartet ? Math.floor(d / SCHRITT_US) : 1;
      if (n > 4) { n = 4; logik_zeit = jetzt; } else logik_zeit += n * SCHRITT_US;
      gestartet = 1;
      const alt_phase = tick >> 3;
      while (n--) logik();
      if ((tick >> 3) !== alt_phase) {
        farben[8] = FUNKELN[(tick >> 3) % 6];
        farben[9] = FUNKELN[((tick >> 3) + 3) % 6];
        palette_neu = 1;
      }
      if (palette_neu) { paletteSchicken(8, 2); palette_neu = 0; }
      const kach = zeichnenUndSchicken();
      const rechnen = Math.max(0, Math.round(rechneUhr() - t0));
      beginn(P_BILD); p16(bild_nr); p32(rechnen); p32(letzte_sende_us); p16(kach); p8(autopilot); schluss();
      letzte_sende_us = sende_us - s0;
      bild_nr = (bild_nr + 1) >>> 0;
      messen(pf.mikros(), rechnen, letzte_sende_us, kach);
      return 1;
    }

    /* Empfang vom PC (Tasten, Neu) – gleiche Zustandsmaschine wie spiel_empfangen() */
    const rx = new Uint8Array(24);
    let rx_zustand = 0, rx_typ = 0, rx_len = 0, rx_pos = 0, rx_crc = 0;
    function empfangen(b) {
      switch (rx_zustand) {
        case 0: rx_zustand = b === 0xca ? 1 : 0; break;
        case 1: rx_zustand = b === 0xe1 ? 2 : (b === 0xca ? 1 : 0); break;
        case 2: rx_typ = b; rx_zustand = 3; break;
        case 3: rx_len = b; rx_zustand = 4; break;
        case 4: rx_len |= b << 8; rx_pos = 0; rx_zustand = rx_len > 16 ? 0 : (rx_len ? 5 : 6); break;
        case 5: rx[rx_pos++] = b; if (rx_pos === rx_len) rx_zustand = 6; break;
        case 6: rx_crc = b; rx_zustand = 7; break;
        case 7: {
          rx_crc |= b << 8; rx_zustand = 0;
          const kopf = new Uint8Array([rx_typ, rx_len & 0xff, rx_len >> 8]);
          if (crc16(rx, 0, rx_len, crc16(kopf, 0, 3, 0xffff)) !== rx_crc) return;
          if (rx_typ === P_TASTEN && rx_len >= 1) tasten = rx[0];
          if (rx_typ === P_NEU) alle_neu = hallo_noetig = 1;
          break;
        }
      }
    }

    return { start, bild, empfangen };
  }

  /* Paket PC -> Board bauen */
  function paketBauen(art, daten) {
    const p = new Uint8Array(7 + daten.length);
    p[0] = 0xca; p[1] = 0xe1; p[2] = art; p[3] = daten.length & 0xff; p[4] = daten.length >> 8;
    p.set(daten, 5);
    const c = crc16(p, 2, 5 + daten.length, 0xffff);
    p[5 + daten.length] = c & 0xff; p[6 + daten.length] = c >> 8;
    return p;
  }

  /* ================= Empfänger (wie das Fenster in WSL) ================= */
  function Empfaenger(ziel) { // ziel: { hallo, palette, kacheln, bild, zeile, crcFehler }
    let z = 0, typ = 0, len = 0, pos = 0, daten = new Uint8Array(2048), crc = 0, zeile = "";
    function byte(b) {
      switch (z) {
        case 0:
          if (b === 0xca) { z = 1; break; }
          if (b === 10) { if (zeile) ziel.zeile(zeile); zeile = ""; }
          else if (b >= 32 && b < 127 && zeile.length < 200) zeile += String.fromCharCode(b);
          break;
        case 1: z = b === 0xe1 ? 2 : (b === 0xca ? 1 : 0); break;
        case 2: typ = b; z = 3; break;
        case 3: len = b; z = 4; break;
        case 4: len |= b << 8; pos = 0; z = len > daten.length ? 0 : (len ? 5 : 6); break;
        case 5: daten[pos++] = b; if (pos === len) z = 6; break;
        case 6: crc = b; z = 7; break;
        case 7: {
          crc |= b << 8; z = 0;
          const kopf = new Uint8Array([typ, len & 0xff, len >> 8]);
          if (crc16(daten, 0, len, crc16(kopf, 0, 3, 0xffff)) !== crc) { ziel.crcFehler(); break; }
          const d = daten, u16 = i => d[i] | (d[i + 1] << 8), u32 = i => (u16(i) + u16(i + 2) * 65536) >>> 0;
          if (typ === P_HALLO) ziel.hallo({ version: d[0], b: u16(1), h: u16(3), bit: d[5], kachel: d[6] });
          else if (typ === P_PALETTE) { const s = d[0], n = d[1]; for (let i = 0; i < n; i++) ziel.palette(s + i, u16(2 + 2 * i)); }
          else if (typ === P_KACHELN) { const n = d[2]; for (let i = 0; i < n; i++) { const o = 3 + i * 34; ziel.kacheln(d[o], d[o + 1], d.subarray(o + 2, o + 34)); } }
          else if (typ === P_BILD) ziel.bild({ nr: u16(0), rechnen_us: u32(2), senden_us: u32(6), kacheln: u16(10), autopilot: d[12] });
          break;
        }
      }
    }
    return { futter(bytes) { for (let i = 0; i < bytes.length; i++) byte(bytes[i]); } };
  }

  /* ================= Oberfläche ================= */
  const TEXTE = {
    titel: "Pixel-Fenster · Simulator",
    unter: "Sternenfang: das Spiel rechnet wie auf dem BW15, das Bild kommt Kachel für Kachel über eine nachgebildete UART",
    simHinweis: "Simulation im Browser. Die Rechenzeit ist die dieses Geräts, nicht die des BW15. Am Board noch nicht gemessen.",
    baud: "Baudrate",
    neu: "Neu starten",
    bilderS: "Bilder/s",
    kacheln: "Kacheln je Bild",
    datenrate: "Datenrate",
    auslastung: "Auslastung der Leitung",
    rechnen: "Rechenzeit (Browser)",
    crc: "Prüfsummen-Fehler",
    vorfuehrung: "Vorführung",
    bild: "Bild",
    tastenText: "Pfeiltasten oder WASD bewegen, Umschalt schneller, Leertaste neu nach ENDE. Ohne Taste fährt der Ring nach 3 s selbst.",
    tippen: "Ins Bild tippen oder klicken, dann spielen.",
    spielBeschrieb: "Eigenes Spiel: Der Ring sammelt die Sterne, die Funken kosten ein Leben.",
    knopfA: "Neu",
    knopfB: "Schnell",
    links: "Nach links", rechts: "Nach rechts", oben: "Nach oben", unten: "Nach unten",
    leinwand: "Spielbild 256 × 224 Pixel, 16 Farben"
  };

  function el(tag, klasse, text) {
    const e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text != null) e.textContent = text;
    return e;
  }
  const deCH = (v, nach) => Number(v).toLocaleString("de-CH", { minimumFractionDigits: nach || 0, maximumFractionDigits: nach || 0 });

  function einbauen(wurzel, optionen) {
    optionen = optionen || {};
    const T = Object.assign({}, TEXTE, optionen.texte || {});
    let baud = Number(optionen.baud || wurzel.getAttribute("data-baud")) || 115200;
    wurzel.classList.add("cpf");
    wurzel.textContent = "";

    const kopf = el("div", "cpf-kopf");
    const kopfText = el("div");
    kopfText.append(el("h3", "cpf-titel", T.titel), el("p", "cpf-unter", T.unter));
    const punktAn = el("i", "cpf-punkt");
    kopf.append(kopfText, punktAn);

    const schirm = el("div", "cpf-schirm");
    const leinwand = el("canvas", "cpf-leinwand");
    leinwand.width = BILD_B; leinwand.height = BILD_H; leinwand.tabIndex = 0;
    leinwand.setAttribute("role", "img"); leinwand.setAttribute("aria-label", T.leinwand);
    const marken = el("div", "cpf-marken");
    const mAuto = el("span", "cpf-auto", T.vorfuehrung), mNr = el("span"), nrWert = el("span", null, "–");
    nrWert.setAttribute("translate", "no");
    mNr.append(el("span", null, T.bild), " ", nrWert);
    mAuto.hidden = true;
    marken.append(mAuto, mNr);
    schirm.append(leinwand, marken);

    const steuerung = el("div", "cpf-steuerung");
    const wahl = el("label", "cpf-wahl");
    const auswahl = el("select", "cpf-k");
    for (const b of [115200, 230400, 460800, 921600, 2000000]) {
      const o = el("option", null, deCH(b)); o.value = String(b); if (b === baud) o.selected = true; auswahl.append(o);
    }
    wahl.append(el("span", null, T.baud), auswahl);
    const neuKnopf = el("button", "cpf-k", T.neu); neuKnopf.type = "button";
    steuerung.append(wahl, neuKnopf);

    const werte = el("div", "cpf-werte");
    const wert = (name) => { const w = el("div", "cpf-wert"); const s = el("span", null, "–"); w.append(el("b", null, name), s); werte.append(w); return s; };
    const wFps = wert(T.bilderS), wKach = wert(T.kacheln), wBps = wert(T.datenrate), wRechnen = wert(T.rechnen), wCrc = wert(T.crc);
    const balken = el("div", "cpf-balken"), balkenFuell = el("div");
    balken.append(balkenFuell);
    const lastText = el("p", "cpf-hinweis"), lastWert = el("span", null, "–");
    lastText.append(el("span", null, T.auslastung), ": ", lastWert);

    const pad = el("div", "cpf-pad");
    const knopf = (bit, text, klasse) => { const b = el("button", "cpf-k cpf-taste " + klasse, text); b.type = "button"; b.dataset.bit = String(bit); pad.append(b); return b; };
    knopf(T_OBEN, "▲", "cpf-oben").setAttribute("aria-label", T.oben);
    knopf(T_LINKS, "◀", "cpf-links").setAttribute("aria-label", T.links);
    knopf(T_RECHTS, "▶", "cpf-rechts").setAttribute("aria-label", T.rechts);
    knopf(T_UNTEN, "▼", "cpf-unten").setAttribute("aria-label", T.unten);
    knopf(T_A, T.knopfA, "cpf-a");
    knopf(T_B, T.knopfB, "cpf-b");

    const hilfe = el("p", "cpf-hinweis");
    hilfe.append(el("span", null, T.tastenText), " ", el("span", null, T.tippen));
    const beschrieb = el("p", "cpf-hinweis", T.spielBeschrieb);
    const sim = el("p", "cpf-hinweis cpf-sim", T.simHinweis);

    const links = el("div", "cpf-links-spalte"), rechts = el("div", "cpf-rechts-spalte");
    links.append(schirm, pad);
    rechts.append(steuerung, werte, balken, lastText, hilfe, beschrieb, sim);
    const rumpf = el("div", "cpf-rumpf");
    rumpf.append(links, rechts);
    wurzel.append(kopf, rumpf);

    /* Bild aus Kacheln */
    const ctx = leinwand.getContext("2d");
    const bild = ctx.createImageData(BILD_B, BILD_H), pixel = new Uint32Array(bild.data.buffer);
    const speicher = new Uint8Array(KX * KY * KACHEL_BYTE);
    const farben = new Uint32Array(16).fill(0xff000000);
    const rgb565 = v => {
      const r = Math.round(((v >> 11) & 31) * 255 / 31), g = Math.round(((v >> 5) & 63) * 255 / 63), b = Math.round((v & 31) * 255 / 31);
      return (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
    };
    function kachelMalen(idx) {
      const tx = idx % KX, ty = (idx / KX) | 0, o = idx * KACHEL_BYTE;
      for (let y = 0; y < 8; y++) {
        let p = (ty * 8 + y) * BILD_B + tx * 8;
        for (let b = 0; b < 4; b++) { const v = speicher[o + y * 4 + b]; pixel[p++] = farben[v >> 4]; pixel[p++] = farben[v & 15]; }
      }
    }
    let paletteGeaendert = false, neuesBild = false, crcFehler = 0;
    const messwerte = {};
    let fensterBilder = 0, fensterByte = 0, fensterStart = 0, letzteInfo = null;

    const empfaenger = Empfaenger({
      hallo() {},
      palette(i, v) { farben[i] = rgb565(v); paletteGeaendert = true; },
      // Jede Kachel sofort malen: bei kleiner Baudrate sieht man, wie sich das Bild aufbaut
      kacheln(tx, ty, d) { const idx = ty * KX + tx; speicher.set(d, idx * KACHEL_BYTE); kachelMalen(idx); neuesBild = true; },
      bild(info) { neuesBild = true; fensterBilder++; letzteInfo = info; },
      zeile(z) { const m = /^CAELUM ([a-z_0-9]+)=(-?\d+)/.exec(z); if (m) messwerte[m[1]] = Number(m[2]); },
      crcFehler() { crcFehler++; }
    });

    /* Nachgebildete Leitung: der Kern schickt blockierend wie eine UART, das Fenster bekommt die Bytes,
       sobald sie „durch“ sind. Virtuelle Zeit vt in Sekunden. */
    let vt = 0, nullpunkt = 0, kern = null, schlange = [], laeuft = false, sichtbar = true;
    const jetztS = () => (performance.now() - nullpunkt) / 1000;
    function starten() {
      nullpunkt = performance.now(); vt = 0; schlange = []; crcFehler = 0;
      for (const k in messwerte) delete messwerte[k];
      fensterBilder = fensterByte = 0; fensterStart = 0;
      kern = Spielkern({
        mikros: () => Math.floor(vt * 1e6),
        senden(bytes) { vt += bytes.length * 10 / baud; schlange.push({ t: vt, b: bytes }); }
      });
      kern.start((Math.random() * 0xffffffff) >>> 0);
    }
    let maske = 0;
    function tastenSchicken() { kern.empfangen && paketBauen(P_TASTEN, [maske]).forEach(b => kern.empfangen(b)); }

    function pumpen() {
      const jetzt = jetztS();
      if (jetzt - vt > 2) vt = jetzt; // lange Pause (Tab im Hintergrund): nicht nachholen
      for (let runden = 0; runden < 400 && vt < jetzt; runden++) {
        if (!kern.bild(() => performance.now() * 1000)) {
          vt = Math.min(jetzt, vt + 0.001); // wie nanosleep(1 ms) im Simulator
        }
      }
      let n = 0;
      while (n < schlange.length && schlange[n].t <= jetzt) { empfaenger.futter(schlange[n].b); fensterByte += schlange[n].b.length; n++; }
      if (n) schlange.splice(0, n);
      if (schlange.length > 4000) schlange.splice(0, schlange.length - 4000);
      if (paletteGeaendert) { for (let i = 0; i < KX * KY; i++) kachelMalen(i); paletteGeaendert = false; neuesBild = true; }
      if (neuesBild) { ctx.putImageData(bild, 0, 0); neuesBild = false; }
    }

    function anzeigen() {
      const jetzt = jetztS(), dt = jetzt - fensterStart;
      if (dt < 2) return; // 2 s, damit einzelne Kachel-Pakete die Rate nicht springen lassen
      const fps = fensterBilder / dt, bps = fensterByte / dt;
      fensterBilder = fensterByte = 0; fensterStart = jetzt;
      wFps.textContent = deCH(fps, 1);
      wKach.textContent = messwerte.kacheln_pro_bild_x10 != null ? deCH(messwerte.kacheln_pro_bild_x10 / 10, 1) : (letzteInfo ? deCH(letzteInfo.kacheln) : "–");
      wBps.textContent = deCH(bps) + " B/s";
      wRechnen.textContent = messwerte.rechnen_us != null ? deCH(messwerte.rechnen_us) + " µs" : "–";
      wCrc.textContent = deCH(crcFehler);
      const last = Math.min(100, bps * 10 / baud * 100);
      balkenFuell.style.width = last.toFixed(1) + "%";
      lastWert.textContent = deCH(last) + " % · " + deCH(baud / 10) + " B/s (" + deCH(baud) + " Baud)";
      mAuto.hidden = !(letzteInfo && letzteInfo.autopilot);
      nrWert.textContent = letzteInfo ? String(letzteInfo.nr) : "–";
      punktAn.classList.toggle("an", fps > 0);
    }

    function schleife() {
      if (!laeuft) return;
      pumpen(); anzeigen();
      requestAnimationFrame(schleife);
    }
    function an() { if (laeuft || !sichtbar) return; laeuft = true; requestAnimationFrame(schleife); }
    function aus() { laeuft = false; }

    /* Tasten: nur wenn das Bild den Fokus hat, damit die Seite sonst normal scrollt */
    const BITS = { ArrowLeft: 1, a: 1, A: 1, ArrowRight: 2, d: 2, D: 2, ArrowUp: 4, w: 4, W: 4, ArrowDown: 8, s: 8, S: 8, " ": 16, Shift: 32, Enter: 64 };
    function taste(ev, gedrueckt) {
      const bit = BITS[ev.key];
      if (!bit) return;
      ev.preventDefault();
      const neu = gedrueckt ? (maske | bit) : (maske & ~bit);
      if (neu !== maske) { maske = neu; tastenSchicken(); }
    }
    leinwand.addEventListener("keydown", ev => taste(ev, true));
    leinwand.addEventListener("keyup", ev => taste(ev, false));
    leinwand.addEventListener("blur", () => { if (maske) { maske = 0; tastenSchicken(); } });
    leinwand.addEventListener("pointerdown", () => leinwand.focus());
    pad.addEventListener("pointerdown", ev => {
      const b = ev.target.closest("[data-bit]"); if (!b) return;
      ev.preventDefault(); b.setPointerCapture(ev.pointerId);
      maske |= Number(b.dataset.bit); b.classList.add("gedrueckt"); tastenSchicken();
    });
    const loslassen = ev => {
      const b = ev.target.closest("[data-bit]"); if (!b) return;
      maske &= ~Number(b.dataset.bit); b.classList.remove("gedrueckt"); tastenSchicken();
    };
    pad.addEventListener("pointerup", loslassen);
    pad.addEventListener("pointercancel", loslassen);
    pad.addEventListener("contextmenu", ev => ev.preventDefault());

    auswahl.addEventListener("change", () => { baud = Number(auswahl.value); starten(); });
    neuKnopf.addEventListener("click", () => starten());

    /* Nur rechnen, wenn der Baustein zu sehen ist */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(e => { sichtbar = e[0].isIntersecting; sichtbar ? an() : aus(); }).observe(wurzel);
    }
    document.addEventListener("visibilitychange", () => { if (document.hidden) aus(); else an(); });

    starten();
    an();
    return { neu: starten, baudSetzen(b) { baud = b; auswahl.value = String(b); starten(); } };
  }

  window.CaelumPixelfenster = { einbauen, Spielkern, Empfaenger, TEXTE };
  function alleEinbauen() { document.querySelectorAll("[data-pixelfenster]").forEach(e => { if (!e.dataset.cpfAn) { e.dataset.cpfAn = "1"; einbauen(e); } }); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", alleEinbauen); else alleEinbauen();

  /* Modul für die Bereiche von caelum.one (bereiche.json, "module": ["pixelfenster"]). Die Seite übersetzt die Texte selbst:
     jeder Text aus TEXTE steht als eigener Textknoten im DOM und braucht einen Eintrag in assets/sprachen/<sprache>.json. */
  (window.CaelumModul = window.CaelumModul || {}).pixelfenster = function (platz) {
    const wurzel = el("div");
    wurzel.id = "pixelfenster";
    wurzel.dataset.baud = "115200";
    platz.append(wurzel);
    einbauen(wurzel);
    // Sprungmarke #pixelfenster: das Segment, in dem der Baustein liegt, aufklappen
    const oeffnen = () => {
      if (location.hash !== "#pixelfenster") return;
      const seg = wurzel.closest(".segment"), k = seg && seg.querySelector(".segment-knopf");
      if (seg && k && !seg.classList.contains("offen")) k.click();
      setTimeout(() => wurzel.scrollIntoView({ block: "start" }), 60);
    };
    oeffnen();
    window.addEventListener("hashchange", oeffnen);
  };
  document.dispatchEvent(new CustomEvent("caelum-modul", { detail: "pixelfenster" }));
})();
