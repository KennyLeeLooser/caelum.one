// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// Logo-Bau (Kenny 05.12.2026: „nimm es in die Funktion Logo-Bau auf“): das Caelum-Siegel als Baukasten für die Webseite.
// Eine Quelle für /designer/ (designer.js): die 20 Felder exakt aus CAELUM/Branding/Caelum_Logo_Linie.svg (Nachzeichnung, ≤ 0,3 px),
// die 8 Linien als eigene Formen (am Original vermessen, Strich 22 im 1024er-Feld) – so lässt sich jede Form einzeln herausnehmen,
// einzeichnen und bewegen. Dazu die Zeichen, die aus dem Siegel entstehen:
//   siegel  = das Original (Träger, nichts verschoben)
//   feder   = Hauptlogo Caelum Library (B′+, Kenny 05.12.2026: „B+ Feder Spitze gefällt mir gut … passt so als Hauptlogo“):
//             die Spitze über dem Spitzbogen gefüllt, der Schlitz hell bis zum Tropfenkreis
//   buch    = A′: der Mond ist das offene Buch, die unteren Ecken sind die Deckel. Regel Kenny 05.12.: Linien im Buch nicht filigraner
//             als im Siegel – Rücken und Seiten haben denselben Strich (22).
// Koordinaten wie das Original: viewBox 44 44 936 936, y nach unten. KI-Beitrag (Claude, GB-7), 05.12.2026 – Freigabe GB-8 offen.
(function () {
  'use strict';
  if (window.CaelumLogoBau) return;
  var NS = 'http://www.w3.org/2000/svg';
  var STRICH = 22, BOX = '44 44 936 936';
  var FELDER = [
    'M55.4,55.5 56.5,55.1 967.5,55.2 968.8,55.5 968.8,968.5 967.5,968.9 56.5,968.9 55.5,968.6Z',
    'M77.8,78.5 78.5,77.6 296.5,77.6 297.4,78.5 280.5,85.2 262.5,93.5 247.5,101.4 227.5,113.2 208.5,126.2 195.5,136.2 176.5,152.4 164.5,163.9 151.5,177.5 136.2,195.5 126.3,208.5 113.3,227.5 104.2,242.5 93.1,263.5 85.2,280.5 78.5,297.5 77.8,296.5 77.8,295.5Z',
    'M401.9,78.5 427.5,77.6 492.5,77.6 493.7,78.5 196.6,672.5 195.5,674.5 194.5,674.2 172.2,649.5 157.2,630.5 141.2,607.5 127.2,584.5 115.1,561.5 103.1,534.5 93.3,507.5 86.2,483.5 81.1,461.5 77.8,442.5 78.1,408.5 80.2,384.5 83.2,364.5 88.2,341.5 96.1,314.5 105.3,290.5 116.1,267.5 127.2,247.5 142.3,224.5 156.1,206.5 173.7,186.5 193.5,167.2 212.5,151.2 230.5,138.1 252.5,124.3 275.5,112.1 300.5,101.2 323.5,93.1 349.5,86.2 376.5,81.2Z',
    'M530.7,78.5 531.5,77.6 615.5,78 632.5,79.3 654.5,82.2 670.5,85.2 683.5,88.3 707.5,95.3 733.5,105.1 756.5,116 778.5,128.2 802.5,144.3 821.5,159.1 843.8,179.5 860.6,197.5 869.8,208.5 879.8,221.5 886.8,231.5 895.8,245.5 908.7,268.5 919.8,292.5 927.8,313.5 934.8,336.5 937.8,348.5 940.9,363.5 944.8,391.5 946.4,417.5 946.5,442.5 943.7,458.5 939.8,476.5 935.9,491.5 926.9,519.5 920.7,535.5 914.8,549.5 900.9,577.5 888.8,598.5 879.8,612.5 870.8,625.5 852.9,648.5 840.8,662.5 829.5,674.5 828.5,674.2 828.1,673.5Z',
    'M726.9,78.5 727.5,77.6 945.5,77.6 946.5,78.4 946.5,297.6 945.2,296.5 937.7,277.5 928.7,258.5 920.6,243.5 909.7,225.5 898.7,209.5 885.7,192.5 873.7,178.5 860.4,164.5 845.5,150.3 831.5,138.3 814.5,125.3 798.5,114.3 780.5,103.4 763.5,94.4 746.5,86.4Z',
    'M511.8,92.5 512.5,92.2 512.8,92.5 645.1,357.5 644.5,358.1 627.6,339.5 609.5,320.7 577.5,289.3 537.5,253.3 514.5,234.3 512.5,233.4 495.5,247.3 474.5,265.3 438.5,298.4 406.2,330.5 378.5,360.7 377.8,360.5Z',
    'M512.3,262.5 513.5,262.5 529.5,276.2 562.5,306.3 593.5,336.7 620.8,365.5 641.9,389.5 662.9,415.5 683.8,444.5 694.8,461.5 694.5,462 675.5,447.4 655.5,434.4 634.5,423.2 611.5,413.3 590.5,406.3 565.5,400.3 553.5,398.2 538.5,396.4 516.5,395.2 498.5,395.4 484.5,396.3 468.5,398.3 443.5,403.3 419.5,410.4 408.5,414.4 394.5,420.3 376.5,429.3 356.5,441.2 340.5,452.4 333.5,458.1 332.2,458.5 333.2,456.5 345.2,438.5 365.3,411.5 384.1,388.5 406.3,363.5 428.1,340.5 452.5,316.3 481.5,289.3Z',
    'M488.9,418.5 511.5,417.5 528.5,418 548.5,420.1 566.5,423.3 585.5,428.2 603.5,434.2 622.5,442.3 641.5,452.2 660.5,464.2 677.5,477.1 692.5,490.5 707.9,506.5 717.9,518.5 726.8,530.5 729.8,542.5 731.9,554.5 733,571.5 731.8,595.5 729.8,611.5 727.8,622.5 721.9,645.5 717.9,657.5 713.6,668.5 704.8,687.5 693.8,706.5 681.8,723.5 667.5,740.3 652.5,755 635.5,768.8 620.5,778.8 602.5,788.7 583.5,796.9 571.5,800.9 560.5,803.9 539.5,807.8 531.5,808.7 522.5,809 493.5,808.8 472.5,805.7 456.5,801.9 446.5,798.8 433.5,793.9 414.5,784.8 396.5,773.9 381.5,762.9 364.5,747.8 350.2,732.5 336.3,714.5 324.3,695.5 313.2,673.5 307.1,658.5 304.1,649.5 298.2,628.5 294.2,606.5 292.1,584.5 292.1,561.5 294.3,545.5 299.1,526.5 304.2,519.5 313.2,508.5 329.5,491.3 346.5,476.2 365.5,462.1 386.5,449.3 404.5,440.4 424.5,432.4 444.5,426.2 467.5,421.2Z',
    'M78.3,534.5 78.5,534 79.7,535.5 87.2,554.5 100.2,581.5 111.2,601.5 122.3,619.5 138.2,642.5 152.2,660.5 164.2,674.5 184.1,695.5 184.6,696.5 154.5,756.8 153.5,756.9 153.1,756.5 142.2,739.5 131.1,720.5 124.2,707.5 111.3,679.5 100.3,650.5 92.2,623.5 88.2,607.5 85.2,592.5 81.2,567.5 79.2,548.5Z',
    'M945.2,534.5 945.5,534 946,536.5 944.8,551.5 942.8,569.5 939.8,588.5 933.9,616.5 929.9,631.5 923.9,650.5 913.8,677.5 906.8,693.5 900,707.5 885.8,733.5 870.5,757.1 869.1,755.5 839.8,696.5 840.1,695.5 850.5,684.9 862.7,671.5 872.8,659.5 886.8,641.5 900.7,621.5 913.7,600.5 925.7,578.5 935.7,557.5Z',
    'M269.1,580.5 269.5,580.2 269.8,581.5 270.3,594.5 272.3,611.5 275.3,628.5 278.4,641.5 282.2,654.5 287.4,669.5 292.3,681.5 299.4,696.5 308.3,712.5 315.3,723.5 326.2,738.5 334.4,748.5 344.5,759.4 354.9,769.5 365.5,778.8 375.5,786.6 374.5,787 368.5,785 344.5,775.9 328.5,768.9 311.5,760.7 298.5,753.7 281.5,743.8 264.5,732.9 254.5,725.9 251.9,723.5 250.3,712.5 248.8,692.5 248.9,668.5 250.3,651.5 253.1,632.5 257.2,614.5 264,592.5 268.2,581.5Z',
    'M755.2,584.5 755.5,584.1 755.7,584.5 759.9,595.5 765.9,615.5 769.7,632.5 772.8,653.5 774,668.5 774.1,692.5 772.9,709.5 770.9,724.5 770.2,725.5 765.5,728.9 744.5,742.8 727.5,752.8 714.5,759.8 700.5,766.7 682.5,774.7 664.5,781.9 650.5,786.8 649.5,786.8 649.3,786.5 650.5,785.4 659.5,778.5 670.5,768.9 682.5,757 692.8,745.5 700.8,735.5 708.7,724.5 715.8,713.5 723.7,699.5 729.7,687.5 735.7,673.5 741.5,657.5 745.7,643.5 748.7,631.5 751.8,615.5 753.8,600.5Z',
    'M946.4,655.5 946.5,908.7 945.5,908.3 945.1,907.5 881.8,780.5 901.6,750.5 908.7,738.5 918.5,720.4 931.7,692.5 939.8,672.5 945.3,656.5Z',
    'M77.8,656.5 78.5,655.6 83.3,669.5 90.4,687.5 98.3,705.5 106.3,721.5 114.4,736.5 123.3,751.5 142.5,780.5 78.5,908.7 77.8,907.5Z',
    'M796.2,660.5 796.5,660.3 797.8,662.5 811.9,691.5 796.5,705.1 795.8,704.5 796.7,683.5 795.9,662.5Z',
    'M226.4,663.5 226.9,664.5 226.3,672.5 226.2,687.5 227,702.5 226.5,704 212.3,691.5 225,665.5Z',
    'M201,713.5 201.5,712.8 202.5,712.8 217.5,725.7 231.1,736.5 238.2,764.5 243.2,779.5 248.2,792.5 254.5,806.5 262.2,821.5 269.3,833.5 277.2,845.5 292.4,865.5 301.5,876 319,893.5 329.5,902.7 336.8,908.5 336.5,909.1 314.5,898.8 289.5,884.9 267.5,870.8 245.5,854.8 224.8,837.5 204.7,818.5 185,797.5 169.2,778.5 169,777.5Z',
    'M821,713.5 822.5,712.6 823.7,714.5 854.7,776.5 855,778.5 836.6,800.5 818.7,819.5 801.5,835.7 777.5,855.7 755.5,871.7 731.5,886.9 707.5,900 686.5,909.9 684.5,910.8 683.9,910.5 702.5,894.8 720.5,876.9 733.7,861.5 745.7,845.5 754.8,831.5 761.7,819.5 767.9,807.5 773.8,794.5 779.7,779.5 784.7,764.5 788.7,749.5 791,738.5Z',
    'M259.4,757.5 260.5,756.9 286.5,772.7 299.5,779.6 322.5,790.7 341.5,798.8 354.5,803.7 378.5,811.7 408.5,819.7 427.5,823.7 445.5,826.7 471.5,829.7 500.5,831.7 511.5,832 523.5,831.8 552.5,829.7 578.5,826.7 596.5,823.7 611.5,820.7 642.5,812.7 669.5,803.8 697.5,792.7 724.5,779.8 746.5,767.6 761.5,758.4 762.5,757.9 763.1,758.5 755.8,779.5 747.9,797.5 738.9,814.5 726.8,833.5 714.7,849.5 700.5,865.5 685.5,880 668.5,893.9 651.5,905.7 634.5,915.6 615.5,924.8 594.5,932.9 574.5,938.8 555.5,942.8 531.5,945.7 511.5,946.4 493.5,945.9 473.5,943.7 452.5,939.8 431.5,933.9 409.5,925.7 392.5,917.8 374.5,907.6 355.5,894.7 340.5,882.7 326.3,869.5 313.2,855.5 304.2,844.5 296.1,833.5 285.2,816.5 274,795.5 266.3,777.5Z',
    'M157,801.5 157.5,800.8 158.5,800.8 168.3,812.5 179.2,824.5 202.5,847.6 228.5,869.8 255.5,889.8 280.5,905.7 308.5,920.9 336.5,933.7 351.5,939.7 368.2,945.5 367.5,946.5 85.5,946.4 85,945.5Z',
    'M865.1,801.5 866.5,800.5 867.7,802.5 938.7,944.5 939.2,945.5 938.5,946.4 656.5,946.5 656,945.5 656.5,945.3 667.5,941.6 685.5,934.7 701.5,927.7 718.4,919.5 743.5,905.8 770.5,888.6 785.5,877.8 798.5,867.7 821.5,847.8 845.9,823.5Z'
  ];
  var LINIEN = [
    ['rahmen', "M66 66H958V958H66Z"],
    ['dreieck', "M512 66L958 958H66Z"],
    ['himmel', "M65.3 344.0A476.5 476.5 0 0 1 958.7 344.0"],
    ['mond', "M66.2 450.0A453.8 453.8 0 0 0 957.8 450.0"],
    ['erde', "M66 511.3A445.5 445.5 0 0 0 958 511.3"],
    ['tropfen', "M236.8 680.7A274.7 274.7 0 1 1 786.2 680.7A274.7 274.7 0 1 1 236.8 680.7Z"],
    ['auge', "M325.4 450.0A229.9 229.9 0 1 0 698.6 450.0"],
    ['spitzbogen', "M313.1 460A1088.4 1088.4 0 0 1 512 247A1088.4 1088.4 0 0 1 710.9 460"]
  ];
  // Felder (Index wie in FELDER): Spitze 5, Spitzbogen 6, Auge 7, Mond 18, Ecken unten 19/20
  var NAMEN = {
    rahmen: 'Viereck', dreieck: 'Dreieck', himmel: 'Himmel', mond: 'Mond', erde: 'Kreis', tropfen: 'Tropfen', auge: 'Auge', spitzbogen: 'Spitze'
  };
  // Richtung je Form für „Auseinander“ (im 1024er-Feld)
  var WEG = { rahmen: [0, 0], dreieck: [0, -70], himmel: [0, -90], mond: [0, 60], erde: [0, 110], tropfen: [0, 40], auge: [0, 10], spitzbogen: [0, -150] };
  // Zusätze der Zeichen
  var MOND_C = [512, 365.3, 453.8];
  function mondBogen(dy) { var r = MOND_C[2], y = MOND_C[1] + dy; return 'M' + (512 - r) + ' ' + y + 'A' + r + ' ' + r + ' 0 0 0 ' + (512 + r) + ' ' + y; }
  var ZEICHEN = {
    siegel: { name: 'Siegel', felder: {}, extra: [] },
    feder: { name: 'Feder', felder: { 5: 'linie' }, schlitz: true,
      extra: [['schlitz', 'M512 262V406', STRICH]] },
    buch: { name: 'Buch', felder: { 19: 'linie', 20: 'linie' },
      extra: [['ruecken', 'M512 820V958', STRICH], ['seite', mondBogen(46), STRICH, 18], ['seite', mondBogen(91), STRICH, 18]] }
  };
  var uid = 0;
  function mk(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) if (at[k] != null) e.setAttribute(k, at[k]); return e; }

  // Baut ein SVG. o = { zeichen, linie, grund, felder:{i:farbe}, aus:{form:true}, genau:bool, groesse }
  // Rückgabe: svg mit .teile = { linien:{name:path}, felder:[path], extra:[path], gruppe }
  function svg(o) {
    o = o || {}; var z = ZEICHEN[o.zeichen || "siegel"] || ZEICHEN.siegel, id = 'lb' + (++uid);
    var linie = o.linie || "currentColor";
    var s = mk('svg', { viewBox: BOX, xmlns: NS, role: 'img', 'aria-label': o.label || 'Caelum-Siegel', 'class': 'lb' });
    if (o.groesse) { s.setAttribute('width', o.groesse); s.setAttribute('height', o.groesse); }
    var defs = mk('defs', {}); s.appendChild(defs);
    var clip = mk('clipPath', { id: id + 'k' }); clip.appendChild(mk('rect', { x: 55, y: 55, width: 914, height: 914 })); defs.appendChild(clip);
    if (o.grund && o.grund !== 'none') s.appendChild(mk('rect', { x: 44, y: 44, width: 936, height: 936, fill: o.grund, 'class': 'lb-grund' }));
    var g = mk('g', { 'class': 'lb-g' }); s.appendChild(g);
    var teile = { linien: {}, felder: [], extra: [], gruppe: g, svg: s };
    // Felder
    var fg = mk('g', { 'class': 'lb-felder' }); g.appendChild(fg);
    var ff = Object.assign({}, z.felder, o.felder || {});
    for (var i = 1; i < FELDER.length; i++) {
      var f = ff[i]; var farbe = f === 'linie' ? linie : (f || 'none');
      var p = mk('path', { d: FELDER[i], fill: farbe, 'data-feld': i, 'class': 'lb-feld' });
      if (f) { p.setAttribute('stroke', farbe); p.setAttribute('stroke-width', 3); }
      fg.appendChild(p); teile.felder.push(p);
    }
    if (z.schlitz && ff[5]) {   // Schlitz in der gefüllten Spitze hell aussparen
      var m = mk('mask', { id: id + 'm', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 1024, height: 1024 });
      m.appendChild(mk('rect', { width: 1024, height: 1024, fill: '#fff' }));
      m.appendChild(mk('path', { d: 'M512 60V240', stroke: '#000', 'stroke-width': 20 }));
      defs.appendChild(m); teile.felder[4].setAttribute('mask', 'url(#' + id + 'm)');
    }
    // Linien
    if (o.genau) {
      var alle = FELDER.join(' ');
      g.appendChild(mk('path', { d: alle, fill: linie, 'fill-rule': 'evenodd', 'class': 'lb-genau' }));
    } else {
      var lg = mk('g', { 'clip-path': 'url(#' + id + 'k)', fill: 'none', stroke: linie, 'stroke-width': STRICH, 'class': 'lb-linien' });
      g.appendChild(lg);
      LINIEN.forEach(function (l) {
        var p = mk('path', { d: l[1], 'data-form': l[0], 'class': 'lb-linie' });
        if (o.aus && o.aus[l[0]]) p.setAttribute('class', 'lb-linie lb-aus');
        lg.appendChild(p); teile.linien[l[0]] = p;
      });
    }
    // Zusätze (Schlitz, Rücken, Seiten)
    var eg = mk('g', { fill: 'none', stroke: linie, 'clip-path': 'url(#' + id + 'k)', 'class': 'lb-extra' }); g.appendChild(eg);
    z.extra.forEach(function (x, n) {
      var p = mk('path', { d: x[1], 'stroke-width': x[2], 'data-extra': x[0], 'class': 'lb-zusatz' });
      if (x[3] != null) {   // auf ein Feld beschränkt (Seiten im Mond)
        var c = mk('clipPath', { id: id + 'c' + n }); c.appendChild(mk('path', { d: FELDER[x[3]] })); defs.appendChild(c);
        var h = mk('g', { 'clip-path': 'url(#' + id + 'c' + n + ')' }); h.appendChild(p); eg.appendChild(h);
      } else eg.appendChild(p);
      teile.extra.push(p);
    });
    s.teile = teile;
    return s;
  }

  // Als eigenständige SVG-Datei (stehend)
  function datei(s) {
    var k = s.cloneNode(true); k.removeAttribute('class'); k.setAttribute('xmlns', NS);
    k.querySelectorAll('.lb-aus').forEach(function (e) { e.remove(); });
    k.querySelectorAll('[class]').forEach(function (e) { e.removeAttribute('class'); });
    k.querySelectorAll('[style]').forEach(function (e) { e.removeAttribute('style'); });
    return '<?xml version="1.0" encoding="UTF-8"?>\n<!-- © 2026 Caelum GmbH. Caelum-Siegel aus dem Logo-Bau (caelum.one/designer). -->\n' +
      new XMLSerializer().serializeToString(k);
  }

  window.CaelumLogoBau = { svg: svg, datei: datei, felder: FELDER, linien: LINIEN, namen: NAMEN, weg: WEG, zeichen: ZEICHEN, strich: STRICH };
})();
