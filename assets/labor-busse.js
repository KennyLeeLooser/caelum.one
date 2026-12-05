// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// /labor/busse/ – Bussysteme verständlich: je Bus ein echtes Telegramm Byte für Byte, dazu das Bitbild auf der Leitung.
// Quelle der Telegramme: unsere Bus-Studie (Beispiele nachgerechnet); Daten in BUSSE unten.
// Bitbild: so liegt das gewählte Byte auf dem Draht (UART-Zeichen, Manchester, CAN, I²C, SPI, 1-Wire); IP-Busse zeigen die Verpackung.
// KI-Beitrag (Claude, GB-7), 05.12.2026 – Auftrag Kenny 05.12.2026 „Busprotokolle visuell auf caelum.one verständlich machen“;
// Freigabe durch Kenny Looser (GB-8) offen.
// Ausbau 05.12.2026 (Ja Kenny): Leitungsschnittstelle je Bus (Pegel, Verkabelung, Baustein aus dem Datenblatt),
// Zeichenrahmen zum Einstellen (Baudrate, Datenbits, Parität, Stoppbits, Takt) mit Zeitrechnung, CAN mit Stopfbits,
// I²C mit Start/Stopp und SDA-Wechsel nur bei SCL tief, SPI mit CS. Datenblatt-Werte mit Caelum Vision (OCR) gegengelesen.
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
      leitung: T('Zweidraht, z. B. 36 V in Ruhe, für eine 0 um 10 V tiefer'), tempo: T('meist 2400 bit/s'), form: T('Bus, ein Master, viele Zähler'),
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

  // ---- Leitungsschnittstelle je Bus ----
  // wahl: was man einstellen darf (erster Wert bzw. bus.zeichen = Vorgabe). werte: Kennwerte des Zeichenrahmens.
  // pegel: Leisten [von, bis, Bedeutung, art] (eins/null/grau). baustein: Kennwerte aus dem Datenblatt (Seite, Dokument).
  var RS485 = { achse: T('U(B) − U(A) nach TIA-485'), min: -6, max: 6, einheit: 'V',
    baender: [[-6, -0.2, '0', 'null'], [-0.2, 0.2, T('unbestimmt'), 'grau'], [0.2, 6, T('1, Ruhe'), 'eins']] };
  var CMOS33 = { achse: T('Spannung bei 3,3 V (CMOS: 0,3 und 0,7 × VDD)'), min: 0, max: 3.3, einheit: 'V',
    baender: [[0, 0.99, '0', 'null'], [0.99, 2.31, T('unbestimmt'), 'grau'], [2.31, 3.3, T('1, Ruhe'), 'eins']] };
  var BAUD = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200];
  var PARI = ['keine', 'gerade', 'ungerade'];

  var SCHNITT = {
    knx: { zeichenExtra: 2, wahl: {},
      werte: [[T('Zeichen'), T('1 Start, 8 Daten, gerade Parität, 1 Stopp, dann 2 Bit Pause')], [T('Bitfolge'), T('kleinstes Bit zuerst')],
        [T('Quittung'), T('15 Bitzeiten nach dem Rahmen: ACK CC, NAK 0C, BUSY C0')], [T('Zugriff'), T('CSMA/CA: wer eine 0 sendet und eine 0 liest, gewinnt')],
        [T('Prüfung'), T('Parität je Zeichen und Prüfbyte (NOT XOR)')]],
      pegel: [{ achse: T('Busspannung'), min: 0, max: 32, einheit: 'V', baender: [[0, 21, T('zu wenig Spannung'), 'grau'], [21, 32, T('Betriebsbereich, Ruhe = 1'), 'eins']] }],
      pegelText: T('Eine 0 ist ein kurzer Einbruch der Busspannung: etwa 35 µs aktiv nach unten, danach ein Ausgleichsimpuls. Eine 1 lässt die Spannung in Ruhe. Weil 0 gewinnt, merkt ein Sender beim Mitlesen, wenn ein anderer gleichzeitig sendet.'),
      verkabelung: [[T('Klemme'), T('Busklemme rot (+) und schwarz (−)')], [T('Kabel'), T('z. B. J-Y(St)Y 2×2×0,8, rot/schwarz für den Bus')], [T('Abschluss'), T('keiner nötig')],
        [T('Länge'), T('Linie bis 1000 m; Netzteil bis Gerät 350 m, Gerät bis Gerät 700 m')], [T('Teilnehmer'), T('bis 64 Geräte je Liniensegment')]] },
    lon: { bitrate: 78125,
      werte: [[T('Bitrate'), T('78,125 kbit/s')], [T('Codierung'), T('differentielle Manchester-Codierung, über Übertrager gekoppelt')],
        [T('Zugriff'), T('vorhersagendes p-persistentes CSMA')], [T('Prüfung'), T('CRC-16 am Rahmenende')], [T('Adressen'), T('Domäne, Subnetz 1–255, Knoten 1–127')]],
      pegel: [],
      pegelText: T('FT-10 ist über einen Übertrager angekoppelt: Es zählt nicht die Höhe der Spannung, sondern der Wechsel. Darum ist die Leitung polaritätsfrei, und Gleichspannung oder Erdpotential stören nicht.'),
      verkabelung: [[T('Klemme'), T('Schraubklemmen, Adern beliebig vertauschbar')], [T('Kabel'), T('verdrillt, z. B. Belden 85102 oder J-Y(St)Y 2×2×0,8')],
        [T('Abschluss'), T('freie Topologie: ein Abschlussglied 52,3 Ω; Linie: je Ende 105 Ω')], [T('Länge'), T('frei bis 500 m, als Linie bis 2700 m, je nach Kabel')],
        [T('Teilnehmer'), T('bis 64 Knoten je Segment')]] },
    bacnet: { wahl: { baud: [9600, 19200, 38400, 57600, 76800, 115200] },
      werte: [[T('Zeichen'), T('8 Daten, keine Parität, 1 Stopp (8N1)')], [T('Bitfolge'), T('kleinstes Bit zuerst')], [T('Zugriff'), T('Token wandert von Master zu Master')],
        [T('Adressen'), T('MAC 0–127 Master, 128–254 nur Slave, 255 an alle')], [T('Prüfung'), T('CRC-8 für den Kopf, CRC-16 für die Daten')]],
      pegel: [RS485],
      pegelText: T('MS/TP nutzt RS-485: Gemessen wird die Differenz zweier Adern, nicht die Spannung gegen Masse. Ab 200 mV ist ein Bit eindeutig.'),
      verkabelung: [[T('Klemme'), T('RS-485: + / − und Bezugsleiter')], [T('Kabel'), T('verdrillt und geschirmt, Wellenwiderstand 100–130 Ω')],
        [T('Abschluss'), T('120 Ω an beiden Enden, Ruhepegel über Bias-Widerstände')], [T('Länge'), T('bis 1200 m ohne Repeater')],
        [T('Teilnehmer'), T('32 volle Lasten je Segment, mit Viertellast-Bausteinen mehr')]] },
    dali: { bitrate: 1200, rahmenBits: 19,
      werte: [[T('Bitrate'), T('1200 bit/s ± 10 %')], [T('Codierung'), T('Manchester (Biphase), größtes Bit zuerst')],
        [T('Vorwärtsrahmen'), T('1 Start + 16 Bit + 2 Stopp = 19 Bitzeiten')], [T('Rückwärtsrahmen'), T('1 Start + 8 Bit + 2 Stopp, als Antwort kurz nach der Frage')],
        [T('Adressen'), T('64 Kurzadressen, 16 Gruppen, 16 Szenen')]],
      pegel: [{ achse: T('Busspannung'), min: -8, max: 24, einheit: 'V', baender: [[-6.5, 6.5, T('tief'), 'null'], [6.5, 9.5, T('unbestimmt'), 'grau'], [9.5, 22.5, T('hoch, Ruhe'), 'eins']] }],
      pegelText: T('In Ruhe liegt die Leitung hoch, gespeist von der DALI-Versorgung (höchstens 250 mA). Ein Sender schließt die Leitung kurz und zieht sie so auf tief; der Wechsel in der Bitmitte trägt die Information.'),
      verkabelung: [[T('Klemme'), T('DA+ und DA−, an den meisten Geräten polaritätsfrei')], [T('Kabel'), T('normale Installationsleitung, z. B. NYM 5×1,5, gemeinsam mit der Netzleitung')],
        [T('Abschluss'), T('keiner')], [T('Länge'), T('bis 300 m bei 1,5 mm², höchstens 2 V Spannungsfall')], [T('Teilnehmer'), T('bis 64 Betriebsgeräte je Linie')]] },
    modbus: { pause: true, wahl: { baud: BAUD.slice(1), paritaet: ['gerade', 'ungerade', 'keine'], stopp: [1, 2] },
      werte: [[T('Zeichen'), T('Vorgabe 8E1; ohne Parität mit 2 Stoppbits, damit es immer 11 Bit sind')], [T('Bitfolge'), T('kleinstes Bit zuerst')],
        [T('Pausen'), T('zwischen Telegrammen mindestens 3,5 Zeichen, im Telegramm höchstens 1,5 Zeichen')], [T('Adressen'), T('1–247, 0 = an alle ohne Antwort')],
        [T('Prüfung'), T('CRC-16, niedriges Byte zuerst')]],
      pegel: [RS485],
      pegelText: T('Modbus RTU läuft meist über RS-485. Die Modbus-Norm nennt die Adern D1 (B, +) und D0 (A, −); in Ruhe ist D1 positiver als D0.'),
      verkabelung: [[T('Klemme'), T('D1 = B (+), D0 = A (−), Common als Bezug')], [T('Stecker'), T('RJ45: 4 = D1, 5 = D0, 8 = Common; D-Sub 9: 5 = D1, 9 = D0, 1 = Common')],
        [T('Abschluss'), T('120 bis 150 Ω an beiden Enden; Bias nur an einer Stelle: D1 hoch, D0 tief über 450–650 Ω')],
        [T('Länge'), T('bis 1000 m bei 9600 bit/s')], [T('Teilnehmer'), T('32 Geräte je Segment ohne Repeater')]] },
    mbus: { wahl: { baud: [300, 2400, 9600] },
      werte: [[T('Zeichen'), T('8 Daten, gerade Parität, 1 Stopp (8E1)')], [T('Bitfolge'), T('kleinstes Bit zuerst')],
        [T('Richtung'), T('Master zum Zähler über die Spannung, Zähler zum Master über den Strom')],
        [T('Adressen'), T('primär 1–250, 253 = sekundär, 254 und 255 = an alle')], [T('Prüfung'), T('Parität je Zeichen und Prüfsumme (Byte-Summe)')]],
      pegel: [{ achse: T('Spannung am Zähler (Master → Zähler)'), min: 0, max: 42, einheit: 'V',
          baender: [[10.8, 26, T('0: etwa 10 V unter der Ruhespannung'), 'null'], [26, 34, T('unbestimmt'), 'grau'], [34, 42, T('1: Ruhespannung, hier 36 V'), 'eins']] },
        { achse: T('Strom vom Zähler (Zähler → Master)'), min: 0, max: 22, einheit: 'mA',
          baender: [[0, 1.5, T('1: Ruhestrom, eine Last 1,5 mA'), 'eins'], [1.5, 11, T('unbestimmt'), 'grau'], [11.5, 19.5, T('0: zusätzlich 11,5 bis 19,5 mA'), 'null']] }],
      pegelText: T('Der Master versorgt alle Zähler über die zwei Adern. Er sendet, indem er die Spannung absenkt; der Zähler antwortet, indem er mehr Strom zieht. Darum braucht ein M-Bus-Zähler für die Schnittstelle keine eigene Batterie.'),
      verkabelung: [[T('Klemme'), T('zwei Adern, polaritätsfrei')], [T('Kabel'), T('z. B. J-Y(St)Y 2×2×0,8, ein Paar für den Bus')], [T('Abschluss'), T('keiner')],
        [T('Länge'), T('einige hundert Meter bis mehrere Kilometer, je nach Baudrate und Zahl der Zähler')],
        [T('Teilnehmer'), T('bis 250 Zähler mit Primäradresse, mehr über Sekundäradressen')]] },
    can: { stopfBis: 5, wahl: { takt: [125000, 250000, 500000, 1000000] }, vorgabeTakt: 500000, nachRahmen: 3,
      laenge: { 125000: 500, 250000: 250, 500000: 100, 1000000: 40 },
      werte: [[T('Bitzeit'), T('in Zeitquanten geteilt, Abtastpunkt meist bei 75–87,5 %')], [T('Bitfolge'), T('größtes Bit zuerst')],
        [T('Stopfbits'), T('nach fünf gleichen Bits ein umgekehrtes, von SOF bis CRC')], [T('Vorrang'), T('kleinste Kennung gewinnt die Arbitrierung')],
        [T('Prüfung'), T('CRC-15, Quittung im ACK-Slot, Fehlerrahmen')]],
      pegel: [{ achse: T('U(CAN_H) − U(CAN_L)'), min: -1, max: 4, einheit: 'V', baender: [[-1, 0.5, T('rezessiv = 1'), 'eins'], [0.5, 0.9, T('unbestimmt'), 'grau'], [0.9, 4, T('dominant = 0'), 'null']] }],
      pegelText: T('Rezessiv liegen beide Adern bei etwa 2,5 V. Dominant zieht der Transceiver CAN_H auf etwa 3,5 V und CAN_L auf etwa 1,5 V. Gemessen wird nur die Differenz, darum stört Gleichtakt-Rauschen kaum.'),
      verkabelung: [[T('Stecker'), T('D-Sub 9: 7 = CAN_H, 2 = CAN_L, 3 = Masse; auch M12 5-polig')], [T('Kabel'), T('verdrillt, Wellenwiderstand 120 Ω')],
        [T('Abschluss'), T('120 Ω an jedem Ende; ausgeschaltet misst man zwischen H und L 60 Ω')],
        [T('Länge'), T('1 Mbit/s ca. 40 m, 500 kbit/s ca. 100 m, 125 kbit/s ca. 500 m')], [T('Teilnehmer'), T('typisch bis 110, je nach Transceiver')]] },
    rs485: { wahl: { baud: BAUD.slice(1).concat([250000]), daten: [8, 7], paritaet: PARI, stopp: [1, 2] },
      werte: [[T('Schicht'), T('nur Elektrik: Zeichen und Protokoll legt der Bus darüber fest')],
        [T('Betrieb'), T('halbduplex, eine Richtung nach der anderen; Treiber über die DE-Leitung einschalten')],
        [T('Empfänger'), T('eindeutig ab ±200 mV Differenz')], [T('Gleichtakt'), T('−7 bis +12 V gegenüber Masse erlaubt')],
        [T('Faustregel'), T('Länge in m mal Bitrate in bit/s höchstens etwa 10⁸')]],
      pegel: [RS485],
      pegelText: T('Der Treiber legt mindestens 1,5 V Differenz an, der Empfänger braucht nur 200 mV. Dieser Abstand ist die Reserve für lange Leitungen. Achtung: Viele Hersteller nennen die Adern umgekehrt (A = nicht invertierend). Vertauschte Adern machen nichts kaputt, sie drehen nur jedes Bit um.'),
      verkabelung: [[T('Klemme'), T('A, B und Bezugsmasse (GND)')], [T('Kabel'), T('verdrillt, Wellenwiderstand 120 Ω, möglichst geschirmt')],
        [T('Abschluss'), T('120 Ω an beiden Enden, Bias für einen festen Ruhepegel')], [T('Länge'), T('bis ca. 1200 m bei 100 kbit/s')],
        [T('Teilnehmer'), T('32 Lasten; mit 1/8-Last-Bausteinen bis 256')]] },
    uart: { wahl: { baud: BAUD.concat([230400, 460800, 921600]), daten: [8, 7], paritaet: PARI, stopp: [1, 2] },
      werte: [[T('Taktsignal'), T('keiner: beide Seiten einigen sich vorher auf die Baudrate')], [T('Bitfolge'), T('kleinstes Bit zuerst')],
        [T('Gleichlauf'), T('jede fallende Flanke eines Startbits stellt die Uhr des Empfängers neu')],
        [T('Toleranz'), T('Abweichung beider Seiten zusammen unter etwa 3–4 %')], [T('Flusskontrolle'), T('wahlweise RTS/CTS oder XON/XOFF')]],
      pegel: [CMOS33],
      pegelText: T('Am Baustein ist 1 hoch und 0 tief. Ein RS-232-Pegelwandler dreht das um und vergrößert es: 1 = −5 bis −15 V, 0 = +5 bis +15 V. Nie direkt verbinden, das zerstört 3,3-V-Eingänge.'),
      verkabelung: [[T('Anschluss'), T('TX an RX, RX an TX, Masse an Masse')], [T('Wandler'), T('USB-UART (z. B. CH340, CP2102) oder RS-232 (MAX3232)')],
        [T('Abschluss'), T('keiner')], [T('Länge'), T('auf der Platine und kurze Kabel, unter 1 m')], [T('Teilnehmer'), T('zwei: Punkt zu Punkt')]] },
    i2c: { wahl: { takt: [100000, 400000, 1000000] }, takte: 39,
      werte: [[T('Taktsignal'), T('der Controller gibt SCL vor; Ziele dürfen SCL tief halten (Clock Stretching)')],
        [T('Bitfolge'), T('größtes Bit zuerst, nach jedem Byte ein ACK-Bit')], [T('Start und Stopp'), T('SDA fällt bzw. steigt, während SCL hoch ist')],
        [T('Adressen'), T('7 Bit, 112 nutzbar; TMP102: 0x48 bis 0x4B')], [T('Prüfung'), T('keine Prüfsumme, nur ACK/NACK')]],
      pegel: [{ achse: T('Spannung bei 3,3 V (I²C: 0,3 und 0,7 × VDD)'), min: 0, max: 3.3, einheit: 'V', baender: CMOS33.baender }],
      pegelText: T('Kein Baustein treibt die Leitung hoch: Alle ziehen nur nach unten, Pull-up-Widerstände heben sie wieder an. Darum kann nichts kurzschließen, wenn zwei gleichzeitig senden, und ein Ziel kann den Takt anhalten.'),
      verkabelung: [[T('Anschluss'), T('SDA, SCL, Masse, oft 3,3 V; Stecker z. B. Qwiic / STEMMA QT')],
        [T('Pull-up'), T('z. B. 4,7 kΩ bei 100 kHz, 2,2 kΩ bei 400 kHz an 3,3 V')], [T('Pegelwandler'), T('z. B. PCA9306 oder BSS138 zwischen 3,3 V und 5 V')],
        [T('Länge'), T('Buskapazität höchstens 400 pF, praktisch unter 1 m')], [T('Teilnehmer'), T('so viele, wie Adressen und Kapazität erlauben')]] },
    spi: { wahl: { takt: [1000000, 4000000, 8000000, 15000000] }, vorgabeTakt: 8000000, takte: 40,
      werte: [[T('Modus'), T('CPOL und CPHA: Ruhepegel des Takts und Flanke der Übernahme, Modus 0 bis 3')], [T('Bitfolge'), T('meist größtes Bit zuerst')],
        [T('Auswahl'), T('CS tief = dieses Gerät ist gemeint')], [T('Richtung'), T('vollduplex: MOSI und MISO gleichzeitig')],
        [T('Prüfung'), T('keine, das Protokoll des Bausteins entscheidet')]],
      pegel: [CMOS33],
      pegelText: T('SPI treibt aktiv hoch und tief (Gegentakt). Das macht es schnell, aber jede Leitung hat genau einen Sender. Mehrere Geräte teilen sich SCK und MOSI, MISO darf nur das gewählte treiben.'),
      verkabelung: [[T('Anschluss'), T('SCK, MOSI, MISO, CS je Gerät, Masse; beim ST7789 dazu D/C und Reset')],
        [T('Abschluss'), T('keiner; bei langen Leitungen 22–33 Ω in Reihe')], [T('Länge'), T('auf der Platine, wenige Zentimeter bis 20 cm')],
        [T('Teilnehmer'), T('ein Master, je Gerät eine eigene CS-Leitung')]] },
    onewire: { schlitz: 62e-6, reset: 960e-6,
      werte: [[T('Taktsignal'), T('keiner: jedes Bit ist ein Zeitschlitz von 60 bis 120 µs')], [T('Bitfolge'), T('kleinstes Bit zuerst')],
        [T('Ablauf'), T('Reset, Presence, ROM-Befehl, Funktionsbefehl, Daten')], [T('Adressen'), T('64-Bit-ROM: Familie (0x28 = DS18B20), 48-Bit-Nummer, CRC-8')],
        [T('Prüfung'), T('CRC-8 über ROM und Scratchpad')]],
      pegel: [],
      pegelText: T('Die Leitung hängt über 4,7 kΩ an der Versorgung. Master und Sensor ziehen sie nur nach unten. Im parasitären Betrieb holt sich der Sensor sogar seinen Strom aus dieser Datenleitung.'),
      verkabelung: [[T('Anschluss'), T('DQ, Masse, wahlweise VDD (sonst parasitär)')], [T('Pull-up'), T('4,7 kΩ nach 3,3 V oder 5 V')], [T('Abschluss'), T('keiner')],
        [T('Länge'), T('einige 10 m mit einfachem Pull-up, länger mit aktivem Treiber')], [T('Teilnehmer'), T('viele, jedes Gerät hat eine eigene 64-Bit-Nummer')]] }
  };

  // Bausteine aus den Datenblättern der Hersteller (geladen 05.12.2026, mit Caelum Vision 0.2.25 gelesen und gegen den
  // Textlayer geprüft; Bericht intern). Nur Zahlen und Parameternamen übernommen, keine Texte oder Bilder.
  var RS485_BAUSTEIN = { name: 'SN65HVD72', hersteller: 'Texas Instruments', rolle: T('RS-485-Transceiver für 3,3 V'),
    werte: [[T('Versorgung'), T('3 … 3,6 V')], [T('Bitrate'), T('bis 250 kbit/s')], [T('Treiber'), T('mindestens 1,5 V Differenz an 54 Ω, typisch 2 V')],
      [T('Empfänger'), T('Schwelle zwischen −200 mV und −20 mV')], [T('Gleichtakt'), '−7 … +12 V'], [T('Last'), T('3/20 Last, bis 213 Teilnehmer')]],
    dokument: 'SLLSE11H', url: 'https://www.ti.com/lit/ds/symlink/sn65hvd72.pdf' };
  var BAUSTEINE = {
    knx: { name: 'NCN5121', hersteller: 'onsemi', rolle: T('KNX-TP1-Transceiver zwischen Bus und Mikrocontroller'),
      werte: [[T('Bitrate'), '9600 bit/s'], [T('Busspannung'), '20 … 33 V'], [T('0-Bit'), T('35 µs aktiv 6–9 V tiefer, danach 69 µs Ausgleich')],
        [T('Bitzeit'), '104 µs'], [T('Eigenstrom'), T('typisch 2 mA, höchstens 2,7 mA')]],
      dokument: 'NCN5121/D Rev. 5', url: 'https://www.onsemi.com/download/data-sheet/pdf/ncn5121-d.pdf' },
    lon: { name: 'FT 6050', hersteller: 'Renesas (Echelon)', rolle: T('Smart Transceiver für FT-10'),
      werte: [[T('Bitrate'), '78 kbit/s'], [T('Freie Topologie'), T('500 m gesamt, 500 m von Gerät zu Gerät')], [T('Linie'), '2700 m'],
        [T('Abschluss'), T('einer bei freier Topologie, zwei in der Linie')], [T('Teilnehmer'), T('bis 64 je Segment')]],
      dokument: '003-0527-01A', url: 'https://www.renesas.com/en/document/dst/ft-6050-smart-transceiver-datasheet' },
    bacnet: RS485_BAUSTEIN, modbus: RS485_BAUSTEIN, rs485: RS485_BAUSTEIN,
    dali: { name: 'AN1465', hersteller: 'Microchip', rolle: T('Applikationsschrift zu DALI: Pegel und Zeiten'),
      werte: [[T('Hoch'), T('9,5–22,5 V, meist 16 V')], [T('Tief'), T('−6,5 … +6,5 V')], [T('Versorgung'), T('höchstens 250 mA, je Gerät bis 2 mA')],
        [T('Bitzeit'), T('833,33 µs, ein Halbbit 416,67 µs')]],
      dokument: 'DS01465A', url: 'https://ww1.microchip.com/downloads/en/AppNotes/01465A.pdf' },
    mbus: { name: 'TSS721A', hersteller: 'Texas Instruments', rolle: T('M-Bus-Transceiver auf der Seite des Zählers'),
      werte: [[T('Bitrate'), T('bis 9600 bit/s')], [T('Ruhespannung (1)'), T('20,8 … 42 V')], [T('Space (0)'), T('Ruhespannung minus 10 V')],
        [T('Ruhestrom'), T('höchstens 1,5 mA (eine Last)')], [T('Antwortstrom'), T('zusätzlich 11,5–19,5 mA')]],
      dokument: 'SLAS222B', url: 'https://www.ti.com/lit/ds/symlink/tss721a.pdf' },
    can: { name: 'SN65HVD230', hersteller: 'Texas Instruments', rolle: T('CAN-Transceiver für 3,3 V'),
      werte: [[T('Bitrate'), T('bis 1 Mbit/s')], [T('Versorgung'), T('3 … 3,6 V')], [T('Dominant'), T('1,5–3 V Differenz, typisch 2 V')],
        [T('Rezessiv'), T('etwa 0 V Differenz (−120 bis +12 mV)')], [T('Gleichtakt'), '−2 … +7 V'], [T('Teilnehmer'), T('bis 120 Knoten')]],
      dokument: 'SLOS346O', url: 'https://www.ti.com/lit/ds/symlink/sn65hvd230.pdf' },
    i2c: { name: 'TMP102', hersteller: 'Texas Instruments', rolle: T('Temperatursensor mit I²C; Busgrenzen aus TI SLVA689A'),
      werte: [[T('Pegel'), T('tief unter 0,3 × VDD, hoch über 0,7 × VDD')], [T('Anstiegszeit'), T('höchstens 1000 ns (Standard), 300 ns (Fast)')],
        [T('Buskapazität'), T('höchstens 400 pF')], [T('Adressen'), T('0x48 (GND), 0x49 (V+), 0x4A (SDA), 0x4B (SCL)')], [T('Auflösung'), T('0,0625 °C bei 12 Bit')]],
      dokument: 'SBOS397I', url: 'https://www.ti.com/lit/ds/symlink/tmp102.pdf' },
    spi: { name: 'ST7789V', hersteller: 'Sitronix', rolle: T('Display-Treiber mit SPI'),
      werte: [[T('Schreibtakt'), T('Periode mindestens 66 ns, also bis etwa 15 MHz')], [T('Lesetakt'), T('Periode mindestens 150 ns')],
        ['CS', T('Vorlauf und Nachlauf je 15 ns')], ['D/C', T('Vorlauf und Nachlauf je 10 ns')]],
      dokument: 'ST7789V V1.6' },
    onewire: { name: 'TMP1826', hersteller: 'Texas Instruments', rolle: T('1-Wire-Temperatursensor, hier an Stelle des DS18B20'),
      werte: [[T('Reset'), T('480–560 µs tief')], [T('Presence'), T('nach 15–60 µs für 60–240 µs tief')], [T('0 schreiben'), T('60–120 µs tief')],
        [T('Erholung'), T('mindestens 2 µs')], [T('Pull-up'), T('nach Formel im Datenblatt, je nach Leitung')]],
      dokument: 'SBOSA45D', url: 'https://www.ti.com/lit/ds/symlink/tmp1826.pdf' }
  };
  for (var bid in BAUSTEINE) if (SCHNITT[bid]) SCHNITT[bid].baustein = BAUSTEINE[bid];

  // ---- Bitbild je Leitungscode ----
  function bits(b, msbZuerst, n) { n = n || 8; var a = []; for (var i = 0; i < n; i++) a.push(msbZuerst ? (b >> (n - 1 - i)) & 1 : (b >> i) & 1); return a; }
  function einsen(b, n) { var s = 0; for (var i = 0; i < (n || 8); i++) s += (b >> i) & 1; return s; }

  // CAN: Stopfbits von SOF bis Ende CRC einfügen. Liefert [{b, f (Feldnummer), s (Stopfbit)}].
  function stopfe(felder, bisFeld) {
    var aus = [], lauf = 0, letzt = -1;
    felder.forEach(function (f, i) {
      (f[3] || '').split('').forEach(function (ch) {
        var x = Number(ch); aus.push({ b: x, f: i, s: false });
        if (i > bisFeld) return;
        if (x === letzt) lauf++; else { lauf = 1; letzt = x; }
        if (lauf === 5) { aus.push({ b: 1 - x, f: i, s: true }); letzt = 1 - x; lauf = 1; }
      });
    });
    return aus;
  }

  // Liefert {spuren: [{name, stufen:[[pegel, breite, beschriftung, art]]}], hinweis}. z = eingestellter Zeichenrahmen.
  function bitbild(bus, b, feld, z, stopf) {
    var k = bus.kodierung; z = z || bus.zeichen || {};
    if (k === 'uart') {
      var st = [[1, 1, '', 'ruhe'], [0, 1, T('Start'), 'start']], nd = z.daten || 8;
      bits(b, false, nd).forEach(function (x, i) { st.push([x, 1, 'D' + i, 'daten']); });
      if (z.paritaet === 'gerade' || z.paritaet === 'ungerade') {
        var p = einsen(b, nd) % 2; if (z.paritaet === 'ungerade') p ^= 1;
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
    if (k === 'can') {            // NRZ, 0 = dominant; Felder tragen ihre Bits selbst, Stopfbits aus stopfe()
      var c = [[1, 1, '', 'ruhe']], eig = (stopf || []).filter(function (x) { return x.f === feld; }), rest = eig.filter(function (x) { return !x.s; }).length;
      eig.forEach(function (x) { if (x.s) c.push([x.b, 1, 'S', 'stopf']); else c.push([x.b, 1, String(--rest), 'daten']); });
      c.push([1, 1, '', 'ruhe']);
      return { spuren: [{ name: 'CAN', stufen: c }],
        hinweis: T('Größtes Bit zuerst. 0 ist dominant und gewinnt, wenn zwei Geräte zugleich senden. Nach fünf gleichen Bits fügt der Sender ein umgekehrtes Stopfbit S ein, der Empfänger nimmt es wieder heraus.') };
    }
    if (k === 'i2c') {            // Start: SDA fällt bei SCL hoch; Daten wechseln nur bei SCL tief; Stopp: SDA steigt bei SCL hoch
      var scl = [[1, 1, '', 'ruhe']], sda = [[1, .5, '', 'ruhe'], [0, .75, T('Start'), 'start']];
      bits(b, true).forEach(function (x, i) { sda.push([x, 1, 'D' + (7 - i), 'daten']); scl.push([0, .5, '', 'daten']); scl.push([1, .5, '', 'daten']); });
      sda.push([0, 1, 'ACK', 'paritaet']); scl.push([0, .5, '', 'paritaet']); scl.push([1, .5, '', 'paritaet']);
      scl.push([0, .5, '', 'stopp']); scl.push([1, 1, '', 'ruhe']);
      sda.push([0, .5, '', 'stopp']); sda.push([1, .75, T('Stopp'), 'stopp']);
      return { spuren: [{ name: 'SCL', stufen: scl }, { name: 'SDA', stufen: sda }],
        hinweis: T('Größtes Bit zuerst. SDA wechselt nur, solange SCL tief ist, und gilt, solange SCL hoch ist. Wechselt SDA bei hohem SCL, ist das Start (fällt) oder Stopp (steigt). Nach dem Byte zieht der Empfänger SDA tief: ACK.') };
    }
    if (k === 'spi') {            // Modus 0: Takt ruht tief, Übernahme an der steigenden Flanke, CS tief während des Bytes
      var cs = [[1, 1, '', 'ruhe'], [0, 8, '', 'daten'], [1, 1, '', 'ruhe']], sck = [[0, 1, '', 'ruhe']], mosi = [[1, 1, '', 'ruhe']];
      bits(b, true).forEach(function (x, i) { mosi.push([x, 1, 'D' + (7 - i), 'daten']); sck.push([0, .5, '', 'daten']); sck.push([1, .5, '', 'daten']); });
      sck.push([0, 1, '', 'ruhe']); mosi.push([1, 1, '', 'ruhe']);
      return { spuren: [{ name: 'CS', stufen: cs }, { name: 'SCK', stufen: sck }, { name: 'MOSI', stufen: mosi }],
        hinweis: T('Größtes Bit zuerst. CS tief wählt das Gerät, mit jeder steigenden Taktflanke wird ein Bit übernommen (Modus 0).') };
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
          if (/^(D\d|\d|P$|S$|ACK$)/.test(s[2])) {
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
      var bus = aktuell, sc = SCHNITT[bus.id] || {}; karte.textContent = '';
      var z0 = bus.zeichen || {}, erlaubt = sc.wahl || {};
      var einst = { baud: z0.baud || 0, daten: z0.daten || 8, paritaet: z0.paritaet || 'keine', stopp: z0.stopp || 1,
        takt: sc.vorgabeTakt || (erlaubt.takt ? erlaubt.takt[0] : 0) };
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
      var istCan = bus.kodierung === 'can', stopf = istCan ? stopfe(felder, sc.stopfBis) : null;
      felder.forEach(function (f, i) {
        var b = el('button', 'bu-feld bu-f' + (i % 6)); b.type = 'button'; b.setAttribute('role', 'option');
        var hx = el('span', 'bu-hex', f[0] || f[3] || '·'); b.appendChild(hx);
        b.appendChild(el('span', 'bu-feldname', f[1]));
        b.addEventListener('click', function () { feldNr = i; waehle(); });
        b.addEventListener('keydown', function (e) {
          var n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); feldNr = e.key === 'Home' ? 0 : felder.length - 1; waehle(); band.children[feldNr].focus(); return; }
          if (!n) return; e.preventDefault(); feldNr = (feldNr + n + felder.length) % felder.length; waehle(); band.children[feldNr].focus();
        });
        band.appendChild(b);
      });
      tel.appendChild(band); tel.appendChild(info);
      var roh = el('p', 'bu-roh');
      roh.appendChild(el('span', 'bu-klein', istCan ? T('Alle Bits, ohne Stopfbits:') : T('Ganzes Telegramm:')));
      roh.appendChild(el('code', null, felder.map(function (f) { return istCan ? f[3] : f[0]; }).filter(Boolean).join(' ')));
      tel.appendChild(roh);
      if (istCan) {      // dieselben Bits mit Stopfbits, die Stopfbits hervorgehoben
        var roh2 = el('p', 'bu-roh');
        roh2.appendChild(el('span', 'bu-klein', T('Auf der Leitung, mit Stopfbits:')));
        var cd = el('code', 'bu-gestopft'), alt = -1;
        stopf.forEach(function (x) {
          if (alt >= 0 && x.f !== alt) cd.appendChild(document.createTextNode(' '));
          alt = x.f;
          if (x.s) cd.appendChild(el('mark', null, String(x.b))); else cd.appendChild(document.createTextNode(String(x.b)));
        });
        roh2.appendChild(cd); tel.appendChild(roh2);
      }
      karte.appendChild(tel);

      var draht = el('div', 'bu-draht');
      var dkopf = el('div', 'bu-drahtkopf');
      var dtitel = el('h4'); dkopf.appendChild(dtitel);
      var spiel = el('button', 'bu-knopf', T('Abspielen')); spiel.type = 'button';
      dkopf.appendChild(spiel); draht.appendChild(dkopf);

      // Zeichenrahmen einstellen: nur was der Bus erlaubt (sonst fest)
      var regler = el('div', 'bu-regler');
      function auswahl(name, schluessel, liste, text) {
        if (!liste || liste.length < 2) return;
        var lab = el('label', 'bu-wahlfeld'); lab.appendChild(el('span', null, name));
        var s = document.createElement('select');
        liste.forEach(function (v) { var o = document.createElement('option'); o.value = String(v); o.textContent = text(v); s.appendChild(o); });
        s.value = String(einst[schluessel]);
        s.addEventListener('change', function () { einst[schluessel] = schluessel === 'paritaet' ? s.value : Number(s.value); drahtZeichnen(false); rechne(); });
        lab.appendChild(s); regler.appendChild(lab);
      }
      auswahl(T('Baudrate'), 'baud', erlaubt.baud, function (v) { return zahl(v) + ' bit/s'; });
      auswahl(T('Datenbits'), 'daten', erlaubt.daten, String);
      auswahl(T('Parität'), 'paritaet', erlaubt.paritaet, function (v) { return { keine: T('keine'), gerade: T('gerade'), ungerade: T('ungerade') }[v]; });
      auswahl(T('Stoppbits'), 'stopp', erlaubt.stopp, String);
      auswahl(istCan ? T('Bitrate') : T('Taktfrequenz'), 'takt', erlaubt.takt, function (v) { return istCan ? zahl(v / 1000) + ' kbit/s' : hertz(v); });
      if (regler.firstChild) draht.appendChild(regler);

      var rahmen = el('div', 'bu-bildrahmen'); draht.appendChild(rahmen);
      var svg = sv('svg', { 'class': 'bu-bild', role: 'img' }, rahmen);
      var dhin = el('div', 'bu-klein'); draht.appendChild(dhin);
      karte.appendChild(draht);

      // Kennwerte des Zeichenrahmens und Zeitrechnung
      var rb = el('div', 'bu-zwei');
      var kw = el('div', 'bu-block'); kw.appendChild(el('h4', null, T('Zeichenrahmen')));
      kw.appendChild(liste(sc.werte || []));
      var zr = el('div', 'bu-block'); zr.appendChild(el('h4', null, T('Zeitrechnung')));
      var zrl = el('dl', 'bu-liste bu-zeit'); zr.appendChild(zrl);
      zr.appendChild(el('p', 'bu-klein', T('Rechnet mit der Einstellung oben, ohne Antwort des Geräts.')));
      rb.appendChild(kw); rb.appendChild(zr);
      if (sc.werte) karte.appendChild(rb);

      // Leitungsschnittstelle: Pegel, Verkabelung, Baustein aus dem Datenblatt
      var lt = el('div', 'bu-leitung');
      lt.appendChild(el('h4', null, T('Leitungsschnittstelle')));
      var lz = el('div', 'bu-zwei');
      var lp = el('div', 'bu-block'); lp.appendChild(el('h5', null, T('Pegel')));
      (sc.pegel || []).forEach(function (l) { lp.appendChild(leiste(l)); });
      if (sc.pegelText) lp.appendChild(el('p', 'bu-pegeltext', sc.pegelText));
      var lv = el('div', 'bu-block'); lv.appendChild(el('h5', null, T('Verkabelung')));
      lv.appendChild(liste(sc.verkabelung || []));
      lz.appendChild(lp); lz.appendChild(lv); lt.appendChild(lz);
      if (sc.baustein) lt.appendChild(baustein(sc.baustein));
      if (sc.pegelText || sc.verkabelung) karte.appendChild(lt);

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
        var f = felder[feldNr], hat = function (x) { return istCan ? !!x[3] : bytes(x[0]).length > 0; };
        var nr = hat(f) ? feldNr : -1;
        if (nr < 0) for (var i = 0; i < felder.length; i++) if (hat(felder[i])) { nr = i; break; }
        var b = nr >= 0 ? bytes(felder[nr][0])[0] : 0;
        var bild = bitbild(bus, b, nr, einst, stopf);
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
        if (!istCan) { dtitel.appendChild(document.createTextNode(' ')); dtitel.appendChild(el('code', null, felder[nr][0].split(/\s+/)[0])); }
        dtitel.appendChild(document.createTextNode(' '));
        dtitel.appendChild(el('span', 'bu-dname', felder[nr][1]));
        svg.setAttribute('aria-label', T('Pegelverlauf auf der Leitung'));
        zeichneBild(svg, bild, lauf);
        dhin.textContent = '';
        dhin.appendChild(el('span', null, bild.hinweis));
      }

      // Zeitrechnung: je Kodierung aus Bitrate bzw. Takt und der Länge des Beispiel-Telegramms
      function rechne() {
        zrl.textContent = '';
        var n = felder.reduce(function (s, f) { return s + (istCan ? 0 : bytes(f[0]).length); }, 0);
        var zeile = function (name, wert, mehr) {
          var d = el('div'); d.appendChild(el('dt', null, name));
          var dd = el('dd'); dd.appendChild(document.createTextNode(wert));
          if (mehr) { dd.appendChild(document.createTextNode(' ')); dd.appendChild(el('span', 'bu-klein', mehr)); }
          d.appendChild(dd); zrl.appendChild(d);
        };
        var k = bus.kodierung;
        if (k === 'uart') {
          var zb = 1 + einst.daten + (einst.paritaet === 'keine' ? 0 : 1) + einst.stopp, tb = 1 / einst.baud;
          zeile(T('Ein Bit'), zeit(tb));
          zeile(T('Ein Zeichen'), zahl(zb) + ' × ' + zeit(tb) + ' = ' + zeit(zb * tb));
          if (sc.zeichenExtra) zeile(T('Mit Pause zwischen Zeichen'), zahl(zb + sc.zeichenExtra) + ' × ' + zeit(tb) + ' = ' + zeit((zb + sc.zeichenExtra) * tb));
          var zz = (zb + (sc.zeichenExtra || 0)) * tb;
          zeile(T('Dieses Telegramm'), zahl(n) + ' × ' + zeit(zz) + ' = ' + zeit(n * zz));
          zeile(T('Zeichen pro Sekunde'), zahl(Math.floor(1 / zz)));
          if (sc.pause) zeile(T('Pause vor dem nächsten Telegramm'), einst.baud > 19200 ? zeit(1.75e-3) : zeit(3.5 * zb * tb),
            einst.baud > 19200 ? T('über 19200 bit/s fest 1,75 ms') : T('3,5 Zeichen'));
        } else if (k === 'can') {
          var alle = stopf.length, sb = stopf.filter(function (x) { return x.s; }).length, tc = 1 / einst.takt;
          zeile(T('Ein Bit'), zeit(tc));
          zeile(T('Stopfbits in diesem Rahmen'), zahl(sb));
          zeile(T('Dieser Rahmen'), zahl(alle) + ' × ' + zeit(tc) + ' = ' + zeit(alle * tc));
          zeile(T('Mit Pause bis zum nächsten Rahmen'), zahl(alle + sc.nachRahmen) + ' × ' + zeit(tc) + ' = ' + zeit((alle + sc.nachRahmen) * tc), T('3 Bit Zwischenraum'));
          if (sc.laenge[einst.takt]) zeile(T('Leitungslänge ungefähr'), zahl(sc.laenge[einst.takt]) + ' m');
        } else if (k === 'i2c' || k === 'spi') {
          var tt = 1 / einst.takt;
          zeile(T('Ein Takt'), zeit(tt));
          zeile(T('Ein Byte'), (k === 'i2c' ? '9' : '8') + ' × ' + zeit(tt) + ' = ' + zeit((k === 'i2c' ? 9 : 8) * tt), k === 'i2c' ? T('8 Bit + ACK') : '');
          zeile(T('Dieses Telegramm'), zahl(sc.takte) + ' × ' + zeit(tt) + ' = ' + zeit(sc.takte * tt),
            k === 'i2c' ? T('4 Byte mit ACK, Start, wiederholter Start und Stopp') : T('5 Byte, ohne Pausen'));
        } else if (k === 'onewire') {
          zeile(T('Reset und Presence'), zeit(sc.reset));
          zeile(T('Ein Bit'), zeit(sc.schlitz), T('Zeitschlitz 60 µs + 2 µs Erholung'));
          zeile(T('Ein Byte'), '8 × ' + zeit(sc.schlitz) + ' = ' + zeit(8 * sc.schlitz));
          zeile(T('Dieses Telegramm'), zeit(sc.reset) + ' + ' + zahl(n) + ' × ' + zeit(8 * sc.schlitz) + ' = ' + zeit(sc.reset + n * 8 * sc.schlitz));
        } else if (k === 'manchester') {
          var td = 1 / sc.bitrate;
          zeile(T('Ein Bit'), zeit(td), T('in der Mitte ein Wechsel'));
          zeile(T('Vorwärtsrahmen'), zahl(sc.rahmenBits) + ' × ' + zeit(td) + ' = ' + zeit(sc.rahmenBits * td));
        } else if (sc.bitrate) {
          zeile(T('Ein Bit'), zeit(1 / sc.bitrate));
          zeile(T('Nutzlast dieses Beispiels'), zahl(n) + ' × 8 × ' + zeit(1 / sc.bitrate) + ' = ' + zeit(n * 8 / sc.bitrate), T('ohne Präambel und CRC'));
        }
      }
      spiel.addEventListener('click', function () { drahtZeichnen(true); });
      waehle(); rechne();
    }

    function liste(paare) {
      var d = el('dl', 'bu-liste');
      paare.forEach(function (p) { var z = el('div'); z.appendChild(el('dt', null, p[0])); z.appendChild(el('dd', null, p[1])); d.appendChild(z); });
      return d;
    }

    // Pegel-Leiste: Spannungs- bzw. Strombereich als Band, darunter die Bedeutung jedes Bereichs
    function leiste(l) {
      var box = el('figure', 'bu-leiste');
      box.appendChild(el('figcaption', null, l.achse));
      var W = 600, L = 10, R = 10, s = sv('svg', { viewBox: '0 0 ' + W + ' 54', 'class': 'bu-leistenbild', role: 'img' });
      s.setAttribute('aria-label', l.achse);
      var x = function (v) { return L + (v - l.min) / (l.max - l.min) * (W - L - R); };
      sv('rect', { x: L, y: 8, width: W - L - R, height: 20, rx: 4, 'class': 'bu-band-leer' }, s);
      var marken = [];
      l.baender.forEach(function (b) {
        sv('rect', { x: x(b[0]), y: 8, width: x(b[1]) - x(b[0]), height: 20, 'class': 'bu-band-' + b[3] }, s);
        marken.push(b[0], b[1]);
      });
      if (l.min < 0 && l.max > 0) { sv('line', { x1: x(0), x2: x(0), y1: 4, y2: 32, 'class': 'bu-null' }, s); marken.push(0); }
      marken.push(l.min, l.max);
      marken = marken.filter(function (v, i) { return marken.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
      var zuletzt = -99;
      marken.forEach(function (v) {
        if (x(v) - zuletzt < 50) return; zuletzt = x(v);
        var t = sv('text', { x: x(v), y: 50, 'class': 'bu-marke' }, s); t.textContent = zahl(v);
      });
      box.appendChild(s);
      var leg = el('ul', 'bu-legende');
      l.baender.forEach(function (b) {
        var li = el('li', 'bu-lg-' + b[3]);
        li.appendChild(el('span', 'bu-lg-wert', zahl(b[0]) + ' … ' + zahl(b[1]) + ' ' + l.einheit));
        li.appendChild(el('span', null, b[2]));
        leg.appendChild(li);
      });
      box.appendChild(leg);
      return box;
    }

    // Baustein aus dem Datenblatt: Kennwerte mit Seite, Quelle und OCR-Befund
    function baustein(bs) {
      var box = el('div', 'bu-baustein');
      var h = el('h5'); h.appendChild(el('span', null, T('Aus dem Datenblatt:')));
      h.appendChild(document.createTextNode(' ' + bs.name + ' · ' + bs.hersteller)); box.appendChild(h);
      box.appendChild(el('p', 'bu-klein', bs.rolle));
      box.appendChild(liste(bs.werte));
      var q = el('p', 'bu-klein bu-quelle');
      q.appendChild(el('span', null, T('Quelle:')));
      q.appendChild(document.createTextNode(' '));
      if (bs.url) { var a = el('a', null, bs.dokument); a.href = bs.url; a.rel = 'noopener noreferrer'; a.target = '_blank'; q.appendChild(a); }
      else q.appendChild(el('span', null, bs.dokument));
      q.appendChild(document.createTextNode('. '));
      q.appendChild(el('span', null, T('Kennwerte mit unserem OCR-Kern (Caelum Vision) aus dem Datenblatt gelesen und von Hand gegengeprüft.')));
      box.appendChild(q);
      return box;
    }

    function zahl(v) { return Number(v).toLocaleString(document.documentElement.lang || 'de', { maximumFractionDigits: 3 }); }
    function zeit(s) {
      var l = document.documentElement.lang || 'de', f = function (v) { return v.toLocaleString(l, { maximumFractionDigits: v < 10 ? 2 : 1 }); };
      return s < 1e-6 ? f(s * 1e9) + ' ns' : s < 1e-3 ? f(s * 1e6) + ' µs' : s < 1 ? f(s * 1e3) + ' ms' : f(s) + ' s';
    }
    function hertz(v) { return v >= 1e6 ? zahl(v / 1e6) + ' MHz' : zahl(v / 1e3) + ' kHz'; }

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
