// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Codex, GB-7), 03.12.2026 – BW15-Vorschau; Freigabe durch Kenny Looser (GB-8).
// KI-Beitrag (Claude, GB-7), 04.12.2026 – Kupfer+Bohrungen ein Schalter, Pin-Legende; Freigabe durch Kenny Looser (GB-8).
const asset = '/assets/bw15/';
const usbPower = '5 V USB', regulatedPower = '3.3 V';
const el = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const styled = (tag, text, cls) => el(tag, text, cls);
const button = (text, click) => {
  const b = el('button', text);
  b.type = 'button';
  b.addEventListener('click', click);
  return b;
};
const downloaded = (url, text) => {
  const a = el('a', text);
  a.href = url;
  return a;
};
const load = async url => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r;
};
const svgNS = 'http://www.w3.org/2000/svg';
const pins = new Map();
let circuit;

async function circuitLoad() {
  if (!circuit) {
    circuit = (async () => {
      const raw = await (await load(asset + 'bw15-kit-lagen.svg')).text();
      const source = new DOMParser().parseFromString(raw, 'image/svg+xml').documentElement;
      if (source.localName !== 'svg') throw new Error('SVG');
      const tags = new Set(['svg', 'g', 'rect', 'polyline', 'circle', 'text']);
      const attrs = new Set(['viewBox', 'id', 'class', 'x', 'y', 'cx', 'cy', 'r', 'rx', 'width', 'height', 'points', 'text-anchor', 'data-pin', 'data-name']);
      const safeCopy = n => {
        if (!tags.has(n.localName)) return null;
        const out = document.createElementNS(svgNS, n.localName);
        for (const a of n.attributes) if (attrs.has(a.name)) out.setAttribute(a.name, a.value);
        if (n.localName === 'text') {
          if (!n.classList.contains('hinweis')) out.textContent = n.textContent;
        } else for (const child of n.children) {
          const safe = safeCopy(child);
          if (safe) out.appendChild(safe);
        }
        return out;
      };
      for (const pin of source.querySelectorAll('[data-pin]')) {
        const id = String(Number(pin.dataset.pin));
        if (!/^[0-9]+$/.test(id)) continue;
        const signal = pin.dataset.funktion || '';
        const name = pin.dataset.name;
        // Standardisierte Signalnamen, keine unbestätigte Strombelastbarkeit oder Tastenzuordnung.
        const notation = signal.match(/(?:AT-UART [RT]X|UART[12] [RT]X|I2C S[CD][LA]|SPI (?:MOSI|MISO)|PWM[0-9]|PA[0-9]{2})/g) || [];
        if (signal.includes('Log/Flash')) notation.push('Log/Flash');
        if (pin.classList.contains('masse')) notation.push('GND');
        if (pin.classList.contains('strom')) notation.push(name === 'VBUS' || signal.includes('5 V') ? usbPower : regulatedPower);
        if (signal.includes('Chip-Enable')) notation.push('CHIP_EN');
        pins.set(id, { name, notation: [...new Set(notation)].join(' · ') });
      }
      return safeCopy(source);
    })().catch(err => { circuit = null; throw err; });
  }
  return (await circuit).cloneNode(true);
}
function pinLabel(id) {
  const p = pins.get(id);
  return p ? [id, p.name, p.notation].filter(Boolean).join(' · ') : id;
}
function selection(onChange) {
  const select = el('select');
  select.setAttribute('aria-label', 'Pin auswählen');
  select.append(el('option', 'Pin auswählen'));
  select.firstChild.value = '';
  for (const id of [...pins.keys()].sort((a, b) => Number(a) - Number(b))) {
    const opt = el('option', pinLabel(id));
    opt.value = id;
    select.append(opt);
  }
  select.addEventListener('change', () => onChange(select.value));
  return select;
}
async function layout(panel) {
  const svg = await circuitLoad();
  svg.setAttribute('role', 'group');
  svg.setAttribute('aria-label', 'Leiterplatte');
  const status = styled('p', 'Pin auswählen', 'bw15-status');
  status.setAttribute('aria-live', 'polite');
  const entries = [...svg.querySelectorAll('[data-pin]')];
  function choose(id) {
    select.value = id;
    entries.forEach(p => {
      const active = String(Number(p.dataset.pin)) === id;
      p.classList.toggle('pin-aktiv', active);
      p.setAttribute('aria-pressed', String(active));
    });
    status.textContent = id ? pinLabel(id) : 'Pin auswählen';
  }
  const select = selection(choose);
  for (const p of entries) {
    const id = String(Number(p.dataset.pin));
    p.setAttribute('aria-label', pinLabel(id));
    p.setAttribute('aria-pressed', 'false');
    p.setAttribute('role', 'button');
    p.setAttribute('tabindex', '0');
    p.addEventListener('click', () => choose(id));
    p.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(id); }
    });
  }
  const layers = styled('div', null, 'bw15-tools');
  // 04.12.2026 (Claude, Wunsch Kenny): Kupfer und Bohrungen sind ein Schalter – ohne Kupfer verschwinden auch die Pin-Punkte
  // (Lötaugen sind Kupfer), die Pin-Namen bleiben als Bestückungsdruck stehen.
  const ids = [['Kupfer · Bohrungen', ['kupfer', 'bohr'], 'bw15-ohne-kupfer'], ['Bestückungsdruck', ['silk'], null]];
  for (const [name, lagen, klasse] of ids) {
    const found = lagen.map(id => svg.querySelector('#lage-' + id)).filter(Boolean);
    if (!found.length) continue;
    found.forEach((layer, i) => { layer.id = 'bw15-lage-' + lagen[i]; });
    const action = button(name, () => {
      const enabled = action.getAttribute('aria-pressed') !== 'true';
      action.setAttribute('aria-pressed', String(enabled));
      found.forEach(layer => layer.classList.toggle('bw15-hidden', !enabled));
      if (klasse) svg.classList.toggle(klasse, !enabled);
    });
    action.setAttribute('aria-pressed', 'true');
    action.setAttribute('aria-controls', found.map(l => l.id).join(' '));
    layers.append(action);
  }
  for (const part of svg.querySelectorAll('[id^="lage-"]')) part.id = 'bw15-' + part.id;
  const files = el('details');
  files.append(el('summary', 'Gerber und Bohrdatei'));
  const list = el('ul');
  for (const name of ['bw15-kit-Edge_Cuts.gm1', 'bw15-kit-F_Cu.gtl', 'bw15-kit-F_Silkscreen.gto', 'bw15-kit.drl']) {
    const item = el('li'), file = downloaded(asset + name, name);
    file.download = name;
    item.append(file); list.append(item);
  }
  files.append(list);
  // Legende der Pin-Farben und Begriffe (aus labor-flash.js, Claude 04.12.2026)
  const legende = window.CaelumPinLegende ? window.CaelumPinLegende() : document.createTextNode('');
  panel.replaceChildren(layers, select, svg, status, legende, files);
}
async function model(panel) {
  const url = asset + 'bw15-kit.glb?v=2'; // v2: RST/PROG wie am Board (Claude 04.12.2026)
  const dl = downloaded(url, 'BW15-Kit (GLB)');
  dl.download = 'bw15-kit.glb';
  panel.append(dl);
  try {
    const [core, loader, response] = await Promise.all([
      import('/apps/viewer/kern.js'), import('/apps/viewer/laden.js'), load(url), circuitLoad()
    ]);
    const bytes = new Uint8Array(await response.arrayBuffer()), dv = new DataView(bytes.buffer);
    if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('GLB');
    const data = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + dv.getUint32(12, true))));
    const roots = data.scenes[data.scene || 0].nodes;
    // Der Export hat eine übergeordnete Blender-Sammlung ohne Transformation.
    if (roots.some(i => data.nodes[i].matrix || data.nodes[i].rotation || data.nodes[i].scale || data.nodes[i].translation)) throw new Error('GLB root');
    const points = data.nodes.filter(n => /^pin_\d+_/.test(n.name || '') && n.translation)
      .map(n => ({ id: String(Number(n.name.split('_')[1])), p: n.translation }));
    const canvas = el('canvas'), overlay = el('canvas'), angle = el('span');
    canvas.setAttribute('aria-label', '3D-Ansicht');
    overlay.setAttribute('aria-hidden', 'true');
    const frame = styled('div', null, 'bw15-model');
    frame.append(canvas, overlay);
    const state = { yaw: 35, pitch: 45, bg: 'dunkel', ortho: false, animation: '', animation_time: 0 };
    const viewer = core.viewerErzeugen(id => id === 'gl' ? canvas : angle, state);
    if (!viewer.ready) throw new Error('WebGL2');
    const file = await loader.laden([{ name: 'bw15-kit.glb', bytes }]);
    const status = styled('p', 'Pin auswählen', 'bw15-status');
    status.setAttribute('aria-live', 'polite');
    const select = selection(id => { mark = id; draw(); });
    const tools = styled('div', null, 'bw15-tools');
    let mark = '', projected = [], drag = null, tick = 0;
    tools.append(button('Oben', () => { state.yaw = 0; state.pitch = 89.9; viewer.fit(); draw(); }));
    tools.append(button('Ansicht drehen', () => { state.yaw += 45; state.pitch = 45; viewer.fit(); draw(); }));
    tools.append(select);
    panel.replaceChildren(tools, frame, status, dl);
    viewer.reorient = true;
    if (!viewer.load(loader.netz(file))) throw new Error('Model');
    viewer.home();
    const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
    function draw() {
      viewer.draw();
      if (tick) cancelAnimationFrame(tick);
      tick = requestAnimationFrame(() => {
        tick = 0;
        const w = overlay.clientWidth, h = overlay.clientHeight;
        if (!w || !h || !viewer.mesh) return;
        const dpr = Math.min(2, devicePixelRatio || 1);
        overlay.width = Math.round(w * dpr); overlay.height = Math.round(h * dpr);
        const ctx = overlay.getContext('2d');
        if (!ctx) return;
        ctx.scale(dpr, dpr);
        const y = state.yaw * Math.PI / 180, p = state.pitch * Math.PI / 180;
        const back = [Math.cos(p) * Math.sin(y), Math.sin(p), Math.cos(p) * Math.cos(y)];
        const right = [Math.cos(y), 0, -Math.sin(y)];
        const up = [-Math.sin(p) * Math.sin(y), Math.cos(p), -Math.sin(p) * Math.cos(y)];
        const focal = h / (2 * Math.tan(35 * Math.PI / 360));
        projected = points.map(entry => {
          const v = entry.p.map((n, i) => n - viewer.mesh.center[i]);
          const z = viewer.dist * viewer.zoom - dot(v, back);
          return { id: entry.id, x: w / 2 + focal * dot(v, right) / z, y: h / 2 - focal * dot(v, up) / z };
        });
        const found = projected.find(x => x.id === mark);
        if (found) {
          ctx.beginPath(); ctx.arc(found.x, found.y, 6, 0, Math.PI * 2);
          ctx.strokeStyle = getComputedStyle(panel).getPropertyValue('--sky').trim() || '#fff';
          ctx.lineWidth = 2; ctx.stroke();
        }
        const message = mark ? pinLabel(mark) : 'Pin auswählen';
        if (status.dataset.pin !== mark) { status.dataset.pin = mark; status.textContent = message; }
      });
    }
    function pick(e) {
      const rect = overlay.getBoundingClientRect();
      let best, dist = e.pointerType === 'touch' ? 16 : 10;
      for (const p of projected) {
        const d = Math.hypot(p.x - (e.clientX - rect.left), p.y - (e.clientY - rect.top));
        if (d < dist) { best = p; dist = d; }
      }
      if (best && mark !== best.id) { mark = best.id; select.value = mark; draw(); }
    }
    overlay.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch };
      overlay.setPointerCapture(e.pointerId);
    });
    overlay.addEventListener('pointermove', e => {
      if (!drag) { pick(e); return; }
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
      state.yaw = drag.yaw + (e.clientX - drag.x) / 2;
      state.pitch = Math.max(10, Math.min(89.9, drag.pitch - (e.clientY - drag.y) / 2));
      viewer.home(); draw();
    });
    overlay.addEventListener('pointerup', e => {
      if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) pick(e);
      drag = null;
    });
    overlay.addEventListener('pointercancel', () => { drag = null; });
    new ResizeObserver(draw).observe(frame);
    draw();
  } catch {
    panel.replaceChildren(el('p', 'Das 3D-Modell kann hier nicht angezeigt werden.'), dl);
  }
}
function steps(place) {
  const data = [
    ['USB an Linux durchreichen', 'Windows erkennt den USB-Wandler. USB wird an Linux weitergereicht.'],
    ['Download-Modus', 'Vor dem ersten Versuch werden RST, PROG und J5 am echten Board geprüft.'],
    ['Sichern', 'Vor dem Schreiben wird der vorhandene Flash-Inhalt gesichert.'],
    ['Flashen', 'Erst danach wird die neue Firmware am Board geschrieben und geprüft. Dafür gibt es noch kein Testergebnis.']
  ];
  const result = styled('p', data[0][1], 'bw15-status');
  result.setAttribute('aria-live', 'polite');
  const bar = styled('div', null, 'bw15-tools');
  const controls = data.map(([title, content], n) => {
    const b = button(title, () => {
      controls.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      result.textContent = content;
    });
    b.setAttribute('aria-pressed', String(n === 0));
    return b;
  });
  bar.append(...controls);
  place.append(el('h3', 'Boards aus Linux flashen'), bar, result);
}

const visionLabels = new Map([
  ['geschaetzt', 'Bildschätzung'], ['kalibriert', 'Kalibrierter Bildwert'],
  ['kein-massstab', 'Kein gültiger Maßstab, nur Pixel'],
  ['zeichnung-geschaetzt', 'Aus Zeichnung abgeleitet'], ['spezifikation', 'Herstellerangabe']
]);
const visionExample = asset + 'vision-beispielauftrag.json';
const visionMaxBytes = 512 * 1024;
function visionBericht(raw) {
  if (raw?.schema !== 'caelum-vision/messanalyse/1') throw new Error('schema');
  const status = raw.massstab?.status;
  const hasMm = status === 'geschaetzt' || status === 'kalibriert';
  const positive = n => Number.isFinite(n) && n > 0;
  const knownGeometry = ['draufsicht', 'entzerrt', 'unbekannt'].includes(raw.geometrie);
  const nameOk = v => typeof v === 'string' && v.trim().length > 0 && v.length <= 240;
  const mmOk = v => Number.isFinite(v) && v >= 0 && v <= 1000000;
  if ((!hasMm && status !== 'kein-massstab') || !knownGeometry ||
      (hasMm && (raw.geometrie === 'unbekannt' || !positive(raw.massstab.mm_pro_pixel))) ||
      (!hasMm && raw.massstab.mm_pro_pixel !== null) ||
      (status === 'kalibriert' && raw.geometrie !== 'entzerrt')) throw new Error('scale');
  if (!Array.isArray(raw.bildwerte) || !raw.bildwerte.length || raw.bildwerte.length > 128 ||
      !Array.isArray(raw.datenblatt) || raw.datenblatt.length > 128 ||
      raw.bildwerte.some(v => !nameOk(v?.name) || !Number.isFinite(v.pixel) || v.pixel < 0 ||
        v.status !== status || (hasMm ? !mmOk(v.mm) : v.mm !== null)) ||
      raw.datenblatt.some(v => !nameOk(v?.name) || !positive(v.mm) || !mmOk(v.mm) ||
        !['zeichnung-geschaetzt', 'spezifikation'].includes(v.art))) throw new Error('values');
  return {
    status,
    image: raw.bildwerte.map(({ name, pixel, mm }) => ({ name, pixel, mm })),
    document: raw.datenblatt.map(({ name, mm, art }) => ({ name, mm, art }))
  };
}

function pandoraIntegration(place) {
  const box = styled('section', null, 'bw15-panel'), h = el('h3', 'Am eigenen PC mit Pandora');
  box.id = 'bw15-pandora'; h.id = 'bw15-pandora-titel';
  box.setAttribute('aria-labelledby', h.id);
  const list = el('ol');
  const setup = el('li');
  setup.append(el('span', 'Pandora auf dem eigenen PC einrichten und Caelum Vision mit Messanalyse bereitstellen.'),
    document.createTextNode(' '), downloaded('/pandora/', 'Pandora'), document.createTextNode(' · '), downloaded('/produkte/vision/', 'Caelum Vision'));
  list.append(setup,
    el('li', 'BW15 am eigenen Windows-PC per USB anschließen. Für die Flash-Vorschau wird USB an Linux (WSL) weitergereicht.'),
    el('li', 'Vision wertet markierte Bildstrecken lokal aus. Die JSON-Datei kannst du hier öffnen, ohne sie hochzuladen.'));
  const cmd = el('pre');
  cmd.append(el('code', '& (Read-Host "CaelumVision.exe") analyse vision-beispielauftrag.json | Out-File -Encoding utf8 vision-bericht.json'));
  cmd.tabIndex = 0;
  const downloadInput = downloaded(visionExample, 'Beispielauftrag herunterladen');
  downloadInput.download = 'vision-beispielauftrag.json';
  const example = el('details');
  example.append(el('summary', 'Beispielauftrag herunterladen'), el('p', 'Befehl im Ordner mit dem Beispielauftrag ausführen.'), cmd, downloadInput);
  const bar = styled('div', null, 'bw15-tools');
  const file = el('input'); file.type = 'file'; file.id = 'bw15-vision-datei'; file.accept = '.json,application/json';
  const label = el('label', 'Vision-Bericht öffnen (JSON)'); label.htmlFor = file.id;
  const report = el('div'), status = styled('p', null, 'bw15-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  let seq = 0;
  function render(raw, isExample) {
    const data = visionBericht(raw);
    const result = document.createDocumentFragment();
    result.append(el('h4', 'Bildwerte'));
    const img = el('dl');
    const number = n => new Intl.NumberFormat(document.documentElement.lang || 'de', { maximumFractionDigits: 2 }).format(n);
    for (const v of data.image) {
      img.append(el('dt', v.name), el('dd', v.mm === null ? number(v.pixel) + ' px' : number(v.mm) + ' mm (' + number(v.pixel) + ' px)'));
    }
    result.append(img);
    if (data.document.length) {
      const docs = el('dl');
      for (const v of data.document) {
        const row = el('dd');
        row.append(el('span', number(v.mm) + ' mm · '), el('span', visionLabels.get(v.art)));
        docs.append(el('dt', v.name), row);
      }
      result.append(el('h4', 'Datenblattwerte'), docs);
    }
    status.replaceChildren(el('span', visionLabels.get(data.status)));
    if (isExample) status.append(el('br'), el('span', 'Beispiel mit konstruierten Bildpunkten, kein Hardware-Test.'));
    report.replaceChildren(result);
  }
  const bad = () => { report.replaceChildren(); status.textContent = 'Die Datei ist kein gültiger Vision-Messbericht.'; };
  file.addEventListener('change', async () => {
    const item = file.files?.[0]; file.value = '';
    if (!item) return;
    const id = ++seq;
    try {
      if (item.size > visionMaxBytes) throw new Error('size');
      const raw = JSON.parse(await item.text());
      if (seq === id) render(raw, false);
    } catch { if (seq === id) bad(); }
  });
  bar.append(button('Beispielbericht anzeigen', async () => {
    const id = ++seq;
    try {
      const raw = await (await load(asset + 'vision-beispielbericht.json')).json();
      if (seq === id) render(raw, true);
    } catch { if (seq === id) bad(); }
  }), button('Bericht leeren', () => { ++seq; report.replaceChildren(); status.replaceChildren(); }));
  box.append(h, el('p', 'Die Webseite zeigt und prüft Berichte. Sie verbindet sich nicht mit dem Board und startet keinen Flash-Vorgang.'),
    list, el('p', 'Dicke nicht am Board gemessen. 1,0–1,5 mm sind eine Vermutung und kein Ergebnis der Bildanalyse.'), example, bar, label, el('br'), file, status, report);
  place.append(box);
}

function mount(place) {
  place.id = 'bw15-kit';
  place.classList.add('bw15');
  place.setAttribute('aria-labelledby', 'bw15-titel');
  const h = el('h2', 'BW15 – Realtek statt ESP');
  h.id = 'bw15-titel';
  place.append(h, styled('p', 'Das BW15-Kit verwendet einen Realtek RTL8720CF, keinen ESP-Chip.', 'lead'),
    styled('p', 'Nur als Vorschau: Modell und Leiterplatte sind nachgezeichnet. Abmessungen, die Tasten RST und PROG sowie die Belegung von J5 sind am Original noch nicht bestätigt.', 'bw15-status'));
  const tabs = styled('div', null, 'bw15-tools');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'BW15-Kit');
  const choices = [
    ['3D-Ansicht', model],
    ['Leiterplatte', node => layout(node).catch(() => node.replaceChildren(el('p', 'Leiterplattenansicht nicht verfügbar.')))],
    ['Original', node => node.append(el('p', 'Originalfotos folgen nach der Prüfung am Board.'))]
  ];
  const panels = choices.map((_, i) => {
    const pane = styled('div', null, 'bw15-panel');
    pane.id = 'bw15-panel-' + i; pane.hidden = true;
    pane.setAttribute('role', 'tabpanel'); pane.tabIndex = 0;
    pane.setAttribute('aria-labelledby', 'bw15-tab-' + i);
    return pane;
  });
  const started = new Set();
  function activate(i, focus, build = true) {
    controls.forEach((b, j) => {
      const active = i === j;
      b.setAttribute('aria-selected', String(active)); b.tabIndex = active ? 0 : -1;
      panels[j].hidden = !active;
    });
    if (focus) controls[i].focus();
    if (build && !started.has(i)) { started.add(i); choices[i][1](panels[i]); }
  }
  const controls = choices.map(([name], i) => {
    const b = button(name, () => activate(i, false));
    b.id = 'bw15-tab-' + i;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', panels[i].id);
    b.addEventListener('keydown', e => {
      const keys = { ArrowLeft: (i + 2) % 3, ArrowRight: (i + 1) % 3, Home: 0, End: 2 };
      if (Object.hasOwn(keys, e.key)) { e.preventDefault(); activate(keys[e.key], true); }
    });
    return b;
  });
  tabs.append(...controls);
  place.append(tabs, ...panels);
  // Leiterplatte ist die leichte Standardansicht; WebGL startet erst auf Anforderung.
  activate(1, false);
  const source = downloaded('https://docs.libretiny.eu/boards/bw15/', 'LibreTiny · BW15');
  place.append(source, document.createTextNode(' · '), downloaded('#bw15-pandora', 'Am eigenen PC mit Pandora'));
  steps(place);
  pandoraIntegration(place);
}
(window.CaelumModul = window.CaelumModul || {}).mikro = mount;
document.dispatchEvent(new CustomEvent('caelum-modul', { detail: 'mikro' }));
