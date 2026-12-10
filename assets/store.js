// KI-Beitrag (Codex, GB-7), 10.12.2026. Review-Nachlauf (Claude, GB-7), 10.12.2026: Validierung, Merken, Trefferzahl, Titel, 3D-Steuerung. Freigabe Kenny (GB-8) offen.
const WAGEN = 'caelum-hardware-warenkorb';
const STATUS = {
  'in-entwicklung': 'In Entwicklung',
  vorbestellung: 'Vorbestellung',
  freigegeben: 'Freigegeben'
};
const katalog = document.getElementById('katalog');
const produkt = document.getElementById('produkt');
const filter = document.getElementById('status');
const treffer = document.getElementById('treffer');
const wagen = document.getElementById('wagen');
const meldung = document.getElementById('wagen-meldung');
const vonDevelopment = new URLSearchParams(location.search).get('von') === 'developer';
let produkte = [];

function t(de, werte) {
  return window.CaelumSprache ? window.CaelumSprache.t(de, werte) : de.replace(/\{(\w+)\}/g, (m, k) => werte?.[k] ?? m);
}

function el(tag, text, klasse) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (klasse) element.className = klasse;
  return element;
}

function knopf(text, aktion) {
  const button = el('button', text, 'btn');
  button.type = 'button';
  button.addEventListener('click', aktion);
  return button;
}

function text(wert) {
  return typeof wert === 'string' && wert.trim() !== '';
}

// Nur Einträge mit gültigen Pflichtfeldern übernehmen; ein fehlerhafter Eintrag blockiert die übrigen nicht.
function pruefen(daten) {
  if (!Array.isArray(daten)) throw new Error('Katalog ist keine Liste');
  const ids = new Set();
  const gueltig = [];
  for (const p of daten) {
    if (!p || typeof p !== 'object' || !text(p.id) || !/^[a-z0-9-]+$/.test(p.id) || ids.has(p.id) ||
        !text(p.name) || !text(p.kurz) || !text(p.text) || !Object.hasOwn(STATUS, p.status)) continue;
    ids.add(p.id);
    gueltig.push({
      id: p.id, name: p.name, kurz: p.kurz, text: p.text, status: p.status,
      bilder: Array.isArray(p.bilder) ? p.bilder.filter(text) : [],
      modell: text(p.modell) ? p.modell : null,
      preis: p.status === 'freigegeben' && Number.isFinite(p.preis) && p.preis >= 0 ? p.preis : null
    });
  }
  return gueltig;
}

function detailLink(p, inhalt) {
  const link = el('a', inhalt);
  const params = new URLSearchParams({ id: p.id });
  if (vonDevelopment) params.set('von', 'developer');
  link.href = '/store/produkt.html?' + params;
  return link;
}

function wagenLesen() {
  try {
    const daten = JSON.parse(localStorage.getItem(WAGEN) || '[]');
    return Array.isArray(daten) ? [...new Set(daten.filter(id => typeof id === 'string'))] : [];
  } catch {
    return [];
  }
}

// Gleiche Meldung zweimal hintereinander: Region erst leeren, damit Screenreader sie erneut vorlesen.
function melden(inhalt) {
  meldung.replaceChildren();
  setTimeout(() => meldung.replaceChildren(el('span', inhalt)), 100);
}

function wagenAendern(p, dazu) {
  const ids = new Set(wagenLesen());
  if (dazu) ids.add(p.id);
  else ids.delete(p.id);
  try {
    localStorage.setItem(WAGEN, JSON.stringify([...ids]));
    wagenZeigen();
    if (!dazu) melden('Aus dem Warenkorb entfernt.');
    else melden(p.status === 'freigegeben' ? 'Im Warenkorb gespeichert.' : 'Gemerkt.');
  } catch {
    melden('Der Warenkorb konnte nicht gespeichert werden.');
  }
}

function wagenZeigen() {
  const liste = el('ul');
  for (const id of wagenLesen()) {
    const p = produkte.find(p => p.id === id);
    if (!p) continue;
    const zeile = el('li');
    zeile.append(detailLink(p, p.name), ' ', knopf('Entfernen', () => wagenAendern(p, false)));
    liste.append(zeile);
  }
  wagen.replaceChildren(liste.children.length ? liste : el('p', 'Warenkorb ist leer.'));
}

function medienUrl(pfad) {
  if (!text(pfad)) return null;
  try {
    const url = new URL(pfad, location.origin + '/store/');
    return url.origin === location.origin ? url : null;
  } catch {
    return null;
  }
}

function bilder(p, pfade) {
  const galerie = el('div', null, 'store-medien');
  for (const pfad of pfade) {
    const url = medienUrl(pfad);
    if (!url) continue;
    const bild = el('img');
    bild.addEventListener('error', () => bild.remove(), { once: true });
    bild.src = url.href;
    bild.alt = p.name;
    bild.loading = 'lazy';
    galerie.append(bild);
  }
  return galerie;
}

function beschreibung(ziel, p, inhalt) {
  const tags = el('div', null, 'tags');
  tags.append(el('span', STATUS[p.status], 'status'));
  ziel.append(tags, el('p', inhalt));
  if (p.preis !== null) {
    ziel.append(el('p', new Intl.NumberFormat(document.documentElement.lang, {
      style: 'currency', currency: 'CHF'
    }).format(p.preis)));
  }
}

function katalogZeigen() {
  const auswahl = produkte.filter(p => !filter.value || p.status === filter.value);
  katalog.replaceChildren(...auswahl.map(p => {
    const karte = el('article', null, 'demo');
    const inhalt = el('div', null, 'inhalt');
    const titel = el('h2');
    titel.append(detailLink(p, p.name));
    inhalt.append(titel);
    beschreibung(inhalt, p, p.kurz);
    karte.append(bilder(p, p.bilder.slice(0, 1)), inhalt);
    return karte;
  }));
  if (!auswahl.length) katalog.append(el('p', 'Keine Produkte mit diesem Status.'));
  treffer.textContent = t('Treffer: {anzahl}', { anzahl: auswahl.length });
}

function drehbar(canvas, viewer, state) {
  const ptrs = new Map();
  let drag = null;
  let pinch = 0;
  const zoomen = faktor => {
    viewer.zoom = Math.max(0.05, Math.min(20, viewer.zoom * faktor));
    viewer.draw();
  };
  const drehen = (yaw, pitch) => {
    state.yaw = yaw;
    state.pitch = Math.max(-89.9, Math.min(89.9, pitch));
    viewer.draw();
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture?.(e.pointerId);
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch };
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
      drag = null;
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2 && pinch) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      zoomen(pinch / Math.max(1, d));
      pinch = d;
    } else if (drag) {
      drehen(drag.yaw - (e.clientX - drag.x) * 0.4, drag.pitch + (e.clientY - drag.y) * 0.4);
    }
  });
  const los = e => {
    ptrs.delete(e.pointerId);
    if (ptrs.size < 2) pinch = 0;
    if (!ptrs.size) drag = null;
  };
  canvas.addEventListener('pointerup', los);
  canvas.addEventListener('pointercancel', los);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoomen(Math.exp(e.deltaY * 0.0015));
  }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const schritt = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (schritt) drehen(state.yaw + schritt[0], state.pitch + schritt[1]);
    else if (e.key === '+' || e.key === '=') zoomen(1 / 1.2);
    else if (e.key === '-') zoomen(1.2);
    else return;
    e.preventDefault();
  });
}

async function modellZeigen(p, medien) {
  const url = medienUrl(p.modell);
  if (!url || !/\.glb$/i.test(url.pathname)) return;
  const ladenKnopf = knopf('3D-Ansicht öffnen', async () => {
    ladenKnopf.disabled = true;
    try {
      const [{ viewerErzeugen, VIEW_ANGLES }, { laden, netz }, antwort] = await Promise.all([
        import('/apps/viewer/kern.js'), import('/apps/viewer/laden.js'), fetch(url)
      ]);
      if (!antwort.ok) throw new Error();
      const modell = await laden([{ name: url.pathname.split('/').pop(), bytes: new Uint8Array(await antwort.arrayBuffer()) }]);
      const canvas = el('canvas');
      canvas.tabIndex = 0;
      canvas.setAttribute('aria-label', '3D-Ansicht: Ziehen oder Pfeiltasten drehen, Mausrad oder Plus und Minus zoomen.');
      const winkel = el('p', null, 'store-winkel');
      winkel.hidden = true;
      const [yaw, pitch] = VIEW_ANGLES.Iso;
      const state = { yaw, pitch, bg: 'dunkel', ortho: false, animation: '', animation_time: 0 };
      const viewer = viewerErzeugen(id => id === 'gl' ? canvas : winkel, state);
      if (!viewer.ready || !viewer.load(netz(modell))) throw new Error();
      drehbar(canvas, viewer, state);
      const ansichten = el('div', null, 'store-werkzeuge');
      for (const name of Object.keys(VIEW_ANGLES)) {
        ansichten.append(knopf(name, () => {
          [state.yaw, state.pitch] = VIEW_ANGLES[name];
          viewer.home();
          viewer.draw();
        }));
      }
      ladenKnopf.replaceWith(canvas, winkel, ansichten);
      viewer.home();
      viewer.draw();
      canvas.focus();
    } catch {
      const fehler = el('p', 'Die 3D-Ansicht konnte nicht geladen werden.');
      fehler.tabIndex = -1;
      ladenKnopf.replaceWith(fehler);
      fehler.focus();
    }
  });
  medien.append(ladenKnopf);
}

function titelSetzen(name) {
  document.title = t(name) + ' · Caelum GmbH';
}

function produktZeigen() {
  const id = new URLSearchParams(location.search).get('id');
  const p = produkte.find(p => p.id === id);
  if (!p) {
    produkt.replaceChildren(el('h1', 'Produkt nicht gefunden.'));
    return;
  }
  titelSetzen(p.name);
  // sprache.js setzt beim Sprachwechsel den Seitentitel zurück; danach den Produktnamen wieder einsetzen.
  document.addEventListener('caelum-sprache', () => titelSetzen(p.name));
  produkt.replaceChildren(el('h1', p.name));
  beschreibung(produkt, p, p.text);
  const medien = bilder(p, p.bilder);
  modellZeigen(p, medien);
  const verkauf = p.status === 'freigegeben';
  produkt.append(medien, knopf(verkauf ? 'In den Warenkorb' : 'Merken', () => wagenAendern(p, true)));
}

fetch('/store/produkte.json', { cache: 'no-cache' })
  .then(antwort => {
    if (!antwort.ok) throw new Error();
    return antwort.json();
  })
  .then(daten => {
    produkte = pruefen(daten);
    if (katalog) {
      filter.addEventListener('change', katalogZeigen);
      katalogZeigen();
      document.addEventListener('caelum-sprache', () => {
        treffer.textContent = t('Treffer: {anzahl}', { anzahl: katalog.querySelectorAll('article').length });
      });
    } else {
      produktZeigen();
    }
    wagenZeigen();
    window.addEventListener('storage', event => {
      if (event.key === WAGEN || event.key === null) wagenZeigen();
    });
  })
  .catch(() => {
    (katalog || produkt).replaceChildren(el('p', 'Produkte konnten nicht geladen werden.'));
  });
