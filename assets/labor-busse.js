// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/busse/ – Bussysteme verständlich: je Bus ein echtes Telegramm Byte für Byte, dazu das Bitbild auf der Leitung.
// Quelle der Telegramme: unsere Bus-Studie (Beispiele nachgerechnet); Daten in BUSSE unten.
// Bitbild: so liegt das gewählte Byte auf dem Draht (UART-Zeichen, Manchester, CAN, I²C, SPI, 1-Wire); IP-Busse zeigen die Verpackung.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Auftrag Kenny 05.12.2026 „Busprotokolle visuell auf caelum.one verständlich machen“;
// Freigabe durch Kenny Looser (GB-8) offen.
(function () {
  'use strict';
  var T = function (s) { return s; };            // Texte übersetzt sprache.js im Browser (Schlüssel = deutscher Text)
  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function sv(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
  function wenn(ja, kl) { return ja ? kl : ''; }   // Klassen ohne Text-Ternär (sonst hält das Sprach-Prüfskript sie für Texte)

  var GRUPPEN = [
    ['gebaeude', T('Gebäude')],
    ['zaehler', T('Zähler und Industrie')],
    ['board', T('Am Board')]
  ];

  // BUSSE: eingefügt aus der Studie (siehe Kopf). Jedes Feld: [hex, Name, Erklärung].
  var BUSSE = [
    { id: 'knx', name: 'KNX', gruppe: 'gebaeude', kodierung: 'uart', zeichen: { daten: 8, paritaet: 'gerade', stopp: 1, baud: 9600 },
      voll: T('KNX (Gebäudesystemtechnik, EN 50090)'),
      kurz: T('Schaltet und regelt Licht, Jalousien und Heizung im Gebäude über eine gemeinsame Busleitung.'),
      leitung: T('Zweidraht TP1, ca. 30 V DC'), tempo: T('9600 bit/s'), form: T('Linien und Bereiche über Koppler'),
      beispiel: { titel: T('TP1-Rahmen: 1.1.10 schaltet Gruppe 1/2/3 Ein'), felder: [
        ['BC', T('Steuerfeld'), T('Standard-Rahmen, nicht wiederholt, niedrige Priorität.')],
        ['11 0A', T('Quelle'), T('Einzeladresse 1.1.10 des Senders.')],
        ['0A 03', T('Ziel'), T('Gruppenadresse 1/2/3.')],
        ['E1', T('DAF, Routing, Länge'), T('DAF 1 = Gruppe, Routingzähler 6, Länge 1.')],
        ['00', T('TPCI'), T('Ungezählte Daten, obere APCI-Bits 00.')],
        ['81', T('APCI + Wert'), T('GroupValue_Write, Wert 1: Schalten Ein.')],
        ['31', T('Prüfbyte'), T('NOT XOR aller Bytes davor: XOR ergibt CE, umgedreht 31.')]
      ] },
      merksatz: T('Auf dem Draht schützt ein Prüfbyte (NOT XOR), im IP-Netz schützt UDP.') },
    { id: 'lon', name: 'LON', gruppe: 'gebaeude', kodierung: 'ip',
      voll: T('LonWorks (LonTalk, ISO/IEC 14908)'),
      kurz: T('Vernetzt Geräte der Gebäudeautomation, die einander Netzwerkvariablen wie Temperaturen zuschicken.'),
      leitung: T('Zweidraht FT-10, trafo-getrennt'), tempo: T('78 kbit/s'), form: T('freie Topologie (Stern, Linie, Ring)'),
      beispiel: { titel: T('Netzwerkvariable mit Quittung (LonTalk in UDP)'), felder: [
        ['01', T('PPDU'), T('Priorität 0, Delta Backlog 1: eine Quittung erwartet (zu prüfen).')],
        ['09', T('NPDU'), T('Version 0, TPDU, Adressformat 2, Domäne 1 Byte (zu prüfen).')],
        ['01 85', T('Quelle'), T('Subnetz 1, Knoten 5 (zu prüfen).')],
        ['01 03', T('Ziel'), T('Subnetz 1, Knoten 3; Bit 7 im Zielknoten zu prüfen.')],
        ['01', T('Domäne'), T('Domänen-ID 01 (zu prüfen).')],
        ['02', T('TPDU'), T('ACKD mit Quittung, Transaktionsnummer 2 (zu prüfen).')],
        ['82 9F', T('NV-Kopf'), T('Netzwerkvariable, Selektor 0x029F; Richtung-Bit zu prüfen.')],
        ['00 C4', T('Wert'), T('0x00C4 = 196; Bedeutung hängt vom SNVT ab (zu prüfen).')]
      ] },
      merksatz: T('LON spricht in Netzwerkvariablen: Ein Gerät sagt „meine Temperatur ist …“, gebundene Geräte hören zu.') },
    { id: 'bacnet', name: 'BACnet', gruppe: 'gebaeude', kodierung: 'uart', zeichen: { daten: 8, paritaet: 'keine', stopp: 1, baud: 38400 },
      voll: T('BACnet (ISO 16484-5 / ASHRAE 135)'),
      kurz: T('Verbindet Heizung, Lüftung und Klima mit der Gebäudeleittechnik über Objekte und Eigenschaften.'),
      leitung: T('MS/TP über RS-485, Zweidraht differentiell'), tempo: T('9600 bis 115200 bit/s'), form: T('Linie mit Token-Ring (MS/TP)'),
      beispiel: { titel: T('MS/TP-Rahmen: Who-Is an alle'), felder: [
        ['55 FF', T('Präambel'), T('Rahmenanfang, daran synchronisiert der Empfänger.')],
        ['06', T('Rahmenart'), T('Daten ohne Antwort.')],
        ['FF', T('Ziel-MAC'), T('An alle Geräte an dieser Leitung.')],
        ['01', T('Quell-MAC'), T('Von MAC 1.')],
        ['00 08', T('Länge'), T('8 Datenbytes folgen.')],
        ['85', T('Header-CRC'), T('CRC-8 über 06 FF 01 00 08, Start FF, invertiert.')],
        ['01', T('NPDU Version'), T('Version 1.')],
        ['20', T('NPDU Steuerbyte'), T('Zielangabe vorhanden, keine Quelle, keine Antwort erwartet, Priorität normal.')],
        ['FF FF', T('DNET'), T('65535 = global, alle Netze.')],
        ['00', T('DLEN'), T('0 = Broadcast in jedem Zielnetz, DADR fehlt.')],
        ['FF', T('Hop Count'), T('255, Startwert.')],
        ['10', T('APDU PDU-Art'), T('Unbestätigte Anfrage.')],
        ['08', T('Dienst'), T('Who-Is ohne Bereichsgrenzen: alle Geräte antworten mit I-Am.')],
        ['15 B6', T('Daten-CRC'), T('CRC 0xB615, niederwertiges Byte zuerst.')]
      ] },
      merksatz: T('BACnet/IP = BVLC-Hülle + NPDU + APDU; bei MS/TP fällt die Hülle weg und ein Rahmen mit Präambel und zwei CRCs kommt dazu.') },
    { id: 'dali', name: 'DALI', gruppe: 'gebaeude', kodierung: 'manchester',
      voll: T('Digital Addressable Lighting Interface (IEC 62386)'),
      kurz: T('Steuert und dimmt Leuchten einzeln, in Gruppen oder in Szenen über eine Zweidrahtleitung.'),
      leitung: T('Zweidraht, ca. 16 V, meist polaritätsfrei'), tempo: T('1200 bit/s'), form: T('Linie, bis 64 Betriebsgeräte'),
      beispiel: { titel: T('Kurzadresse 5 auf Helligkeit 254'), felder: [
        ['0A', T('Adressbyte'), T('Kurzadresse 5, letztes Bit 0: Helligkeit folgt.')],
        ['FE', T('Datenbyte'), T('Helligkeit 254.')]
      ] },
      merksatz: T('Ein DALI-Befehl sind nur zwei Bytes: wer (Adressbyte) und was (Helligkeit oder Befehl).') },
    { id: 'modbus', name: 'Modbus', gruppe: 'zaehler', kodierung: 'uart', zeichen: { daten: 8, paritaet: 'gerade', stopp: 1, baud: 9600 },
      voll: T('Modbus RTU'),
      kurz: T('Ein Client fragt Register von Zählern und Geräten ab, die Server antworten.'),
      leitung: T('seriell, meist RS-485'), tempo: T('9600 oder 19200 bit/s'), form: T('Linie, ein Client, Server 1–247'),
      beispiel: { titel: T('RTU-Frage: 10 Register lesen'), felder: [
        ['01', T('Adresse'), T('Gerät 1.')],
        ['03', T('Funktion'), T('Halteregister lesen.')],
        ['00 00', T('Startadresse'), T('0; in der Gerätedoku oft „Register 1“ oder „40001“.')],
        ['00 0A', T('Anzahl'), T('10 Register.')],
        ['C5 CD', T('CRC'), T('CRC-16/MODBUS = 0xCDC5, niedriges Byte zuerst.')]
      ] },
      merksatz: T('Modbus = Funktionscode + Daten; RTU setzt Adresse und CRC drumherum, TCP einen 7-Byte-Kopf davor.') },
    { id: 'mbus', name: 'M-Bus', gruppe: 'zaehler', kodierung: 'uart', zeichen: { daten: 8, paritaet: 'gerade', stopp: 1, baud: 2400 },
      voll: T('Meter-Bus (EN 13757)'),
      kurz: T('Ein Master versorgt Verbrauchszähler über den Bus und liest ihre Zählerstände aus.'),
      leitung: T('Zweidraht, 36 V / 24 V'), tempo: T('meist 2400 bit/s'), form: T('Bus, ein Master, viele Zähler'),
      beispiel: { titel: T('SND_NKE: Zähler 5 initialisieren'), felder: [
        ['10', T('Start'), T('Kurztelegramm.')],
        ['40', T('C'), T('SND_NKE: Initialisierung des Zählers.')],
        ['05', T('A'), T('Zähler mit Primäradresse 5.')],
        ['45', T('Prüfsumme'), T('0x40 + 0x05 = 0x45.')],
        ['16', T('Stopp'), T('Ende des Telegramms.')]
      ] },
      merksatz: T('M-Bus-Telegramme erkennt man am ersten Byte: E5, 10 oder 68, und sie enden mit 16.') },
    { id: 'can', name: 'CAN', gruppe: 'board', kodierung: 'can',
      voll: T('Controller Area Network (ISO 11898)'),
      kurz: T('Verbindet Steuergeräte in Fahrzeugen und Maschinen; die kleinste Kennung hat Vorrang.'),
      leitung: T('Zweidraht CAN_H/CAN_L, differentiell, 120 Ω'), tempo: T('125 k bis 1 Mbit/s'), form: T('Linie, an beiden Enden abgeschlossen'),
      beispiel: { titel: T('Datenrahmen: Kennung 0x123, Daten 11 22'), felder: [
        ['', T('SOF'), T('Startbit 0.'), '0'],
        ['123', T('Kennung'), T('0x123, 11 Bit: 001 0010 0011.'), '00100100011'],
        ['', T('RTR, IDE, r0'), T('Bits 0 0 0: Daten, Basisformat, reserviert.'), '000'],
        ['2', T('DLC'), T('2 Datenbytes, Bits 0010.'), '0010'],
        ['11 22', T('Daten'), T('Byte 1 = 0x11, Byte 2 = 0x22.'), '0001000100100010'],
        ['04 B7', T('CRC-15'), T('0x04B7 über SOF bis Datenende, ohne Stopfbits.'), '000010010110111'],
        ['', T('CRC-Delimiter'), T('Bit 1.'), '1'],
        ['', T('ACK-Slot, ACK-Delimiter'), T('Bits 0 1: Empfänger bestätigt.'), '01'],
        ['', T('EOF'), T('Sieben Einsen: Rahmen zu Ende.'), '1111111']
      ] },
      merksatz: T('Die Kennung ist Name und Vorrang zugleich: kleinste Zahl gewinnt, ohne dass etwas kaputtgeht.') },
    { id: 'rs485', name: 'RS-485', gruppe: 'board', kodierung: 'uart', zeichen: { daten: 8, paritaet: 'keine', stopp: 1, baud: 9600 },
      voll: T('RS-485 (TIA/EIA-485)'),
      kurz: T('Nur die Physik: zwei Adern mit Differenzsignal tragen UART-Zeichen über lange Strecken.'),
      leitung: T('Zweidraht A/B, differentiell, bis ca. 1200 m'), tempo: T('9600 bit/s im Beispiel'), form: T('Linie, 120 Ω an beiden Enden'),
      beispiel: { titel: T('Zeichen „A“ (0x41) bei 9600 8N1'), felder: [
        ['', T('Start'), T('Logisch 0, V(A) − V(B) positiv.')],
        ['41', T('Daten'), T('0x41 = „A“, niedrigstes Bit zuerst: 1 0 0 0 0 0 1 0.')],
        ['', T('Stopp'), T('Logisch 1, danach Ruhe.')]
      ] },
      merksatz: T('RS-485 ist nur der Draht: zwei Adern, die Differenz zählt, ab 200 mV ist es eindeutig.') },
    { id: 'uart', name: 'UART', gruppe: 'board', kodierung: 'uart', zeichen: { daten: 8, paritaet: 'keine', stopp: 1, baud: 9600 },
      voll: T('UART (serielle Schnittstelle)'),
      kurz: T('Schickt Bytes asynchron als Zeichen mit Start- und Stoppbit von Baustein zu Baustein.'),
      leitung: T('TX/RX plus Masse, 3,3 V'), tempo: T('300 bit/s bis einige Mbit/s, oft 9600'), form: T('Punkt zu Punkt'),
      beispiel: { titel: T('Zeichen „A“ (0x41) bei 9600 8N1'), felder: [
        ['', T('Start'), T('Startbit 0.')],
        ['41', T('Daten'), T('D0 = 1, D6 = 1, alle anderen 0; niedrigstes Bit zuerst.')],
        ['', T('Stopp'), T('Stoppbit 1; ein Zeichen dauert 1,042 ms.')]
      ] },
      merksatz: T('UART = Startbit 0, Datenbits mit dem niedrigsten zuerst, ggf. Parität, Stoppbit 1; in Ruhe ist die Leitung 1.') },
    { id: 'i2c', name: 'I²C', gruppe: 'board', kodierung: 'i2c',
      voll: T('Inter-Integrated Circuit'),
      kurz: T('Verbindet Sensoren und Bausteine auf der Platine über Daten- und Taktleitung mit Adressen.'),
      leitung: T('SDA und SCL, offene Kollektoren mit Pull-up'), tempo: T('100 k / 400 kbit/s'), form: T('Bus auf der Platine'),
      beispiel: { titel: T('TMP102: Temperatur lesen (25,0 °C)'), felder: [
        ['', T('Start'), T('Controller beginnt.')],
        ['90', T('Adresse + W'), T('0x48 schreiben (0x48 · 2 + 0).')],
        ['', T('ACK'), T('TMP102: Gerät ist da.')],
        ['00', T('Zeiger'), T('Register 0 = Temperatur.')],
        ['', T('ACK'), T('TMP102: verstanden.')],
        ['', T('Wiederholter Start'), T('Jetzt lesen.')],
        ['91', T('Adresse + R'), T('0x48 lesen (0x48 · 2 + 1).')],
        ['', T('ACK'), T('TMP102 antwortet gleich.')],
        ['19', T('Daten 1 (MSB)'), T('Oberes Byte vom TMP102.')],
        ['', T('ACK'), T('Controller: weiter.')],
        ['00', T('Daten 2 (LSB)'), T('Unteres Byte; 0x190 = 400 × 0,0625 °C = 25,0 °C.')],
        ['', T('NACK'), T('Controller: letztes Byte, Schluss.')],
        ['', T('Stopp'), T('Controller beendet.')]
      ] },
      merksatz: T('Erstes Byte = 7-Bit-Adresse mal 2 plus R/W: 0x48 wird zu 0x90 (schreiben) und 0x91 (lesen).') },
    { id: 'spi', name: 'SPI', gruppe: 'board', kodierung: 'spi',
      voll: T('Serial Peripheral Interface'),
      kurz: T('Schiebt Daten schnell und vollduplex zu Displays und Bausteinen; gewählt wird über CS.'),
      leitung: T('SCK, MOSI, MISO, CS'), tempo: T('wenige kHz bis mehrere 10 MHz'), form: T('ein Master, eine CS-Leitung je Gerät'),
      beispiel: { titel: T('ST7789: CASET Spalten 0 bis 239'), felder: [
        ['', T('CS ↓'), T('Display wählen.')],
        ['2A', T('Befehl CASET'), T('D/C = 0: Column Address Set.')],
        ['00 00', T('XS'), T('D/C = 1: Startspalte 0, oberes Byte zuerst.')],
        ['00 EF', T('XE'), T('D/C = 1: Endspalte 0x00EF = 239.')],
        ['', T('CS ↑'), T('Fertig.')]
      ] },
      merksatz: T('Beim ST7789 sagt D/C, ob ein Byte Befehl (0) oder Parameter (1) ist: CASET = 2A mit D/C 0, dann 00 00 00 EF mit D/C 1.') },
    { id: 'onewire', name: '1-Wire', gruppe: 'board', kodierung: 'onewire',
      voll: T('1-Wire (Dallas/Maxim)'),
      kurz: T('Liest Sensoren mit fester 64-Bit-ID über eine einzige Datenleitung plus Masse.'),
      leitung: T('eine Datenleitung plus Masse, Pull-up 4,7 kΩ'), tempo: T('ca. 16 kbit/s'), form: T('ein Master, viele Geräte'),
      beispiel: { titel: T('DS18B20: Scratchpad lesen'), felder: [
        ['', T('Reset'), T('Master zieht die Leitung 480 µs auf 0.')],
        ['', T('Presence'), T('Der Sensor meldet sich.')],
        ['CC', T('ROM-Befehl'), T('Skip ROM: alle bzw. der einzige Sensor.')],
        ['BE', T('Funktionsbefehl'), T('Scratchpad lesen, 9 Byte folgen.')],
        ['50 05', T('Temperatur'), T('0x0550 = 1360 / 16 = 85,0 °C, der Einschaltwert.')],
        ['4B 46', T('TH, TL'), T('TH = 75, TL = 70; Format und Werkswerte zu prüfen.')],
        ['7F', T('Konfiguration'), T('12 Bit Auflösung.')],
        ['FF 0C 10', T('Reserviert'), T('Drei reservierte Bytes.')],
        ['1C', T('CRC'), T('CRC-8 über die 8 Bytes davor, nachgerechnet.')]
      ] },
      merksatz: T('0x0550 = 85,0 °C ist der Einschaltwert – wer das liest, hat nicht gemessen.') }
  ];

  // ---- Bitbild je Leitungscode ----
  function bits(b, msbZuerst) { var a = []; for (var i = 0; i < 8; i++) a.push(msbZuerst ? (b >> (7 - i)) & 1 : (b >> i) & 1); return a; }
  function einsen(b) { var n = 0; for (var i = 0; i < 8; i++) n += (b >> i) & 1; return n; }

  // Liefert {spuren: [{name, stufen:[[pegel, breite, beschriftung, art]]}], hinweis}
  function bitbild(bus, b, feldBits) {
    var k = bus.kodierung, z = bus.zeichen || {};
    if (k === 'uart') {
      var st = [[1, 1, '', 'ruhe'], [0, 1, T('Start'), 'start']];
      bits(b, false).forEach(function (x, i) { st.push([x, 1, 'D' + i, 'daten']); });
      if (z.paritaet === 'gerade' || z.paritaet === 'ungerade') {
        var p = einsen(b) % 2; if (z.paritaet === 'ungerade') p ^= 1;
        st.push([p, 1, 'P', 'paritaet']);
      }
      for (var s = 0; s < (z.stopp || 1); s++) st.push([1, 1, T('Stopp'), 'stopp']);
      st.push([1, 1, '', 'ruhe']);
      return { spuren: [{ name: T('Leitung'), stufen: st }], lsb: true,
        hinweis: z.paritaet === 'gerade' ? T('Kleinstes Bit zuerst. Das Paritätsbit macht die Zahl der Einsen gerade.') :
          z.paritaet === 'ungerade' ? T('Kleinstes Bit zuerst. Das Paritätsbit macht die Zahl der Einsen ungerade.') : T('Kleinstes Bit zuerst, ohne Paritätsbit.') };
    }
    if (k === 'manchester') {     // DALI: Startbit 1, Daten MSB zuerst, 1 = Wechsel von tief nach hoch in der Bitmitte
      var m = [[1, 1, '', 'ruhe']];
      var halb = function (x, l, a) { m.push([x ? 0 : 1, .5, l, a, x]); m.push([x ? 1 : 0, .5, '', a]); };   // 5. Wert: Bitwert statt Pegel
      halb(1, T('Start'), 'start');
      bits(b, true).forEach(function (x, i) { halb(x, 'D' + (7 - i), 'daten'); });
      m.push([1, 2, T('Stopp'), 'stopp']);
      return { spuren: [{ name: T('Leitung'), stufen: m }],
        hinweis: T('Jedes Bit wechselt in der Mitte: von tief nach hoch ist eine 1, von hoch nach tief eine 0. Größtes Bit zuerst.') };
    }
    if (k === 'can') {            // NRZ, 0 = dominant; Felder tragen ihre Bits selbst (Kennung 11, DLC 4, CRC 15 …)
      var c = [[1, 1, '', 'ruhe']], folge = (feldBits || '').split('');
      folge.forEach(function (x, i) { c.push([Number(x), 1, String(folge.length - 1 - i), 'daten']); });
      c.push([1, 1, '', 'ruhe']);
      return { spuren: [{ name: 'CAN', stufen: c }],
        hinweis: T('Größtes Bit zuerst. 0 ist dominant und gewinnt, wenn zwei Geräte zugleich senden. Nach fünf gleichen Bits fügt der Sender ein Stopfbit ein (hier nicht gezeigt).') };
    }
    if (k === 'i2c' || k === 'spi') {   // Takt + Daten, MSB zuerst
      var takt = [], dat = [];
      var t0 = k === 'i2c' ? 1 : 0;
      takt.push([t0, 1, '', 'ruhe']); dat.push([1, 1, '', 'ruhe']);
      bits(b, true).forEach(function (x, i) { dat.push([x, 1, 'D' + (7 - i), 'daten']); takt.push([0, .5, '', 'daten']); takt.push([1, .5, '', 'daten']); });
      if (k === 'i2c') { dat.push([0, 1, 'ACK', 'paritaet']); takt.push([0, .5, '', 'paritaet']); takt.push([1, .5, '', 'paritaet']); }
      takt.push([t0, 1, '', 'ruhe']); dat.push([1, 1, '', 'ruhe']);
      var namen = { i2c: ['SCL', 'SDA'], spi: ['SCLK', 'MOSI'] }[k];
      return { spuren: [{ name: namen[0], stufen: takt }, { name: namen[1], stufen: dat }],
        hinweis: k === 'i2c' ? T('Größtes Bit zuerst. Das Datenbit gilt, solange der Takt hoch ist. Danach zieht der Empfänger SDA tief: ACK.') :
          T('Größtes Bit zuerst. Mit jeder steigenden Taktflanke wird ein Bit übernommen (Modus 0).') };
    }
    if (k === 'onewire') {        // Zeitschlitze: 1 = kurz tief, 0 = lang tief; LSB zuerst
      var o = [[1, 1, '', 'ruhe']];
      bits(b, false).forEach(function (x, i) {
        if (x) { o.push([0, .15, 'D' + i, 'daten', 1]); o.push([1, .85, '', 'daten']); }
        else { o.push([0, .8, 'D' + i, 'daten', 0]); o.push([1, .2, '', 'daten']); }
      });
      o.push([1, 1, '', 'ruhe']);
      return { spuren: [{ name: 'DQ', stufen: o }],
        hinweis: T('Kleinstes Bit zuerst. Jedes Bit ist ein Zeitschlitz: kurz tief ist eine 1, lang tief eine 0.') };
    }
    return null;   // ip, lon: kein Bitbild
  }

  function zeichneBild(svg, bild, lauf) {
    svg.textContent = '';
    var breite = 0; bild.spuren[0].stufen.forEach(function (s) { breite += s[1]; });
    var EIN = 40, LINKS = 54, SPUR = 58, OBEN = 14;
    var w = LINKS + breite * EIN + 10, h = OBEN + bild.spuren.length * SPUR + 18;
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    bild.spuren.forEach(function (sp, n) {
      var y0 = OBEN + n * SPUR, hoch = y0 + 6, tief = y0 + 36;
      var name = sv('text', { x: 4, y: y0 + 25, 'class': 'bu-spurname' }, svg); name.textContent = sp.name;
      var x = LINKS, d = '', vor = null;
      sp.stufen.forEach(function (s) {
        var y = s[0] ? hoch : tief, b = s[1] * EIN;
        if (n === bild.spuren.length - 1 && s[3] !== 'ruhe' && s[2]) sv('rect', { x: x, y: OBEN - 8, width: b, height: h - OBEN - 2, 'class': 'bu-feldbit bu-' + s[3] }, svg);
        d += (vor === null ? 'M' + x + ' ' + y : ' L' + x + ' ' + y) + ' L' + (x + b) + ' ' + y;
        if (s[2] && n === bild.spuren.length - 1) {
          var t = sv('text', { x: x + b / 2, y: h - 4, 'class': 'bu-bitname' }, svg); t.textContent = s[2];
          if (/^(D\d|\d|P$|ACK$)/.test(s[2])) {
            var v = sv('text', { x: x + b / 2, y: y0 + 23, 'class': 'bu-bitwert' }, svg); v.textContent = String(s.length > 4 ? s[4] : s[0]);
          }
        }
        vor = y; x += b;
      });
      sv('path', { d: d, 'class': 'bu-pegel' }, svg);
    });
    if (lauf) {
      var l = sv('rect', { x: LINKS, y: OBEN - 8, width: 3, height: h - OBEN - 2, 'class': 'bu-lauf' }, svg);
      l.style.setProperty('--weg', (breite * EIN) + 'px');
    }
  }

  function bytes(hex) { return String(hex).trim() ? String(hex).trim().split(/\s+/).map(function (x) { return parseInt(x, 16); }) : []; }

  function mount(s) {
    s.classList.add('bu');
    s.id = 'telegramm';
    s.appendChild(el('h2', null, T('Ein Telegramm, Byte für Byte')));
    s.appendChild(el('p', 'bu-hinweis', T('Wähle einen Bus. Du siehst ein echtes Telegramm aus unserer Studie, jedes Feld mit seiner Bedeutung, und darunter, wie ein Byte als Pegel auf der Leitung liegt.')));

    var wahl = el('div', 'bu-wahl'); wahl.setAttribute('role', 'tablist'); wahl.setAttribute('aria-label', T('Bus wählen'));
    s.appendChild(wahl);
    var karte = el('div', 'bu-karte'); s.appendChild(karte);

    var knoepfe = {};
    GRUPPEN.forEach(function (g) {
      var gr = el('div', 'bu-gruppe'); gr.appendChild(el('span', 'bu-gruppenname', g[1]));
      var reihe = el('div', 'bu-reihe');
      BUSSE.filter(function (b) { return b.gruppe === g[0]; }).forEach(function (b) {
        var k = el('button', 'bu-chip', b.name); k.type = 'button'; k.setAttribute('role', 'tab');
        k.addEventListener('click', function () { zeige(b.id, true); });
        k.addEventListener('keydown', function (e) {
          var ids = BUSSE.map(function (x) { return x.id; }), i = ids.indexOf(b.id);
          var n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : -2;
          if (n === -2) return; e.preventDefault(); n = (n + ids.length) % ids.length;
          zeige(ids[n], true); knoepfe[ids[n]].focus();
        });
        knoepfe[b.id] = k; reihe.appendChild(k);
      });
      gr.appendChild(reihe); wahl.appendChild(gr);
    });

    var aktuell = null, feldNr = 0;
    function zeige(id, vonHand) {
      var bus = BUSSE.filter(function (b) { return b.id === id; })[0] || BUSSE[0];
      aktuell = bus; feldNr = 0;
      for (var k in knoepfe) { knoepfe[k].setAttribute('aria-selected', String(k === bus.id)); knoepfe[k].className = 'bu-chip' + wenn(k === bus.id, ' an'); knoepfe[k].tabIndex = k === bus.id ? 0 : -1; }
      if (vonHand && history.replaceState) history.replaceState(null, '', '#' + bus.id);
      baue();
    }

    function baue() {
      var bus = aktuell; karte.textContent = '';
      var kopf = el('div', 'bu-kopf');
      kopf.appendChild(el('h3', null, bus.name));
      kopf.appendChild(el('p', 'bu-voll', bus.voll));
      kopf.appendChild(el('p', 'bu-kurz', bus.kurz));
      var dl = el('dl', 'bu-steck');
      [[T('Leitung'), bus.leitung], [T('Tempo'), bus.tempo], [T('Aufbau'), bus.form]].forEach(function (p) {
        var d = el('div'); d.appendChild(el('dt', null, p[0])); d.appendChild(el('dd', null, p[1])); dl.appendChild(d);
      });
      kopf.appendChild(dl);
      karte.appendChild(kopf);

      var tel = el('div', 'bu-telegramm');
      tel.appendChild(el('p', 'bu-titel', bus.beispiel.titel));
      var band = el('div', 'bu-band'); band.setAttribute('role', 'listbox'); band.setAttribute('aria-label', T('Felder des Telegramms'));
      var info = el('div', 'bu-feldinfo'); info.setAttribute('aria-live', 'polite');
      var felder = bus.beispiel.felder;
      felder.forEach(function (f, i) {
        var b = el('button', 'bu-feld bu-f' + (i % 6)); b.type = 'button'; b.setAttribute('role', 'option');
        var hx = el('span', 'bu-hex', f[0] || f[3] || '·'); b.appendChild(hx);
        b.appendChild(el('span', 'bu-feldname', f[1]));
        b.addEventListener('click', function () { feldNr = i; waehle(); });
        b.addEventListener('keydown', function (e) {
          var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!n) return; e.preventDefault(); feldNr = (feldNr + n + felder.length) % felder.length; waehle(); band.children[feldNr].focus();
        });
        band.appendChild(b);
      });
      tel.appendChild(band); tel.appendChild(info);
      var roh = el('p', 'bu-roh'), istCan = bus.kodierung === 'can';
      roh.appendChild(el('span', 'bu-klein', istCan ? T('Alle Bits, ohne Stopfbits:') : T('Ganzes Telegramm:')));
      roh.appendChild(el('code', null, felder.map(function (f) { return istCan ? f[3] : f[0]; }).filter(Boolean).join(' ')));
      tel.appendChild(roh);
      karte.appendChild(tel);

      var draht = el('div', 'bu-draht');
      var dkopf = el('div', 'bu-drahtkopf');
      var dtitel = el('h4'); dkopf.appendChild(dtitel);
      var spiel = el('button', 'bu-knopf', T('Abspielen')); spiel.type = 'button';
      dkopf.appendChild(spiel); draht.appendChild(dkopf);
      var rahmen = el('div', 'bu-bildrahmen'); draht.appendChild(rahmen);
      var svg = sv('svg', { 'class': 'bu-bild', role: 'img' }, rahmen);
      var dhin = el('div', 'bu-klein'); draht.appendChild(dhin);
      karte.appendChild(draht);

      var ms = el('p', 'bu-merk'); ms.appendChild(el('b', null, T('Merksatz:'))); ms.appendChild(document.createTextNode(' ' + bus.merksatz));
      karte.appendChild(ms);

      function waehle() {
        Array.prototype.forEach.call(band.children, function (c, i) { c.setAttribute('aria-selected', String(i === feldNr)); c.tabIndex = i === feldNr ? 0 : -1; });
        var f = felder[feldNr];
        info.textContent = '';
        var h = el('p', 'bu-feldkopf'); h.appendChild(el('b', null, f[1]));
        if (f[0]) h.appendChild(el('code', null, f[0]));
        info.appendChild(h); info.appendChild(el('p', null, f[2]));
        drahtZeichnen(false);
      }

      function drahtZeichnen(lauf) {
        var f = felder[feldNr], hat = function (x) { return bus.kodierung === 'can' ? !!x[3] : bytes(x[0]).length > 0; };
        var nr = hat(f) ? feldNr : -1;
        if (nr < 0) for (var i = 0; i < felder.length; i++) if (hat(felder[i])) { nr = i; break; }
        var b = nr >= 0 ? bytes(felder[nr][0])[0] : 0;
        var bild = bitbild(bus, b, nr >= 0 ? felder[nr][3] : '');
        draht.className = 'bu-draht' + wenn(!bild, ' bu-ip');
        if (!bild) {
          rahmen.hidden = true; spiel.hidden = true;
          // Jeder Text ein eigener Knoten: sprache.js übersetzt nur ganze Textknoten
          dtitel.textContent = T('So wird es verpackt');
          dhin.textContent = '';
          var stapel = el('ol', 'bu-stapel');
          [T('Ethernet oder WLAN'), T('IP: Adresse des Geräts'), T('UDP oder TCP: Port'), T('das Telegramm oben')].forEach(function (x, i) {
            var li = el('li', 'bu-schicht bu-s' + i);
            if (i === 3) { li.appendChild(el('b', null, bus.name)); li.appendChild(document.createTextNode(' · ')); }
            li.appendChild(el('span', null, x));
            stapel.appendChild(li);
          });
          dhin.appendChild(stapel);
          dhin.appendChild(el('span', null, T('Über das Netz gibt es kein eigenes Bitbild: Das Telegramm reist als Nutzlast in einem gewöhnlichen Netzwerkpaket.')));
          return;
        }
        rahmen.hidden = false; spiel.hidden = false;
        dtitel.textContent = '';
        dtitel.appendChild(el('span', null, T('Auf der Leitung:')));
        if (bus.kodierung !== 'can') { dtitel.appendChild(document.createTextNode(' ')); dtitel.appendChild(el('code', null, felder[nr][0].split(/\s+/)[0])); }
        dtitel.appendChild(document.createTextNode(' '));
        dtitel.appendChild(el('span', 'bu-dname', felder[nr][1]));
        svg.setAttribute('aria-label', T('Pegelverlauf auf der Leitung'));
        zeichneBild(svg, bild, lauf);
        dhin.textContent = '';
        dhin.appendChild(el('span', null, bild.hinweis));
        if (bus.zeichen && bus.zeichen.baud) {
          dhin.appendChild(document.createTextNode(' '));
          dhin.appendChild(el('span', null, T('Ein Bit dauert')));
          dhin.appendChild(document.createTextNode(' ' + dauer(bus.zeichen.baud) + '.'));
        }
      }
      spiel.addEventListener('click', function () { drahtZeichnen(true); });
      waehle();
    }

    function dauer(baud) {
      var us = 1e6 / baud, l = document.documentElement.lang || 'de';
      return us >= 1000 ? (us / 1000).toLocaleString(l, { maximumFractionDigits: 3 }) + ' ms' : us.toLocaleString(l, { maximumFractionDigits: 1 }) + ' µs';
    }

    var start = location.hash.slice(1);
    zeige(BUSSE.some(function (b) { return b.id === start; }) ? start : 'modbus', false);
    document.addEventListener('caelum-sprache', function () { if (aktuell) baue(); });
  }

  // Modul gleich unter den Kopf (wie Vermessung): sonst auf dem Handy erst nach langem Scrollen
  function nachOben() {
    var s = document.querySelector('section[data-modul="busse"]'), kopf = document.querySelector('#bereich > .kopf');
    if (!s || !kopf) return false;
    if (kopf.nextSibling !== s) kopf.parentNode.insertBefore(s, kopf.nextSibling);
    return true;
  }
  if (!nachOben()) {
    var wache = new MutationObserver(function () { if (nachOben()) wache.disconnect(); });
    wache.observe(document.documentElement, { childList: true, subtree: true });
  }

  (window.CaelumModul = window.CaelumModul || {}).busse = mount;
  document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'busse' }));
})();
