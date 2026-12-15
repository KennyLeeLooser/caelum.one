// Copyright © 2026 Caelum GmbH, Kenny Looser. Alle Rechte vorbehalten.
// KI-Beitrag (Claude, GB-7), 15.12.2026, auf Kennys Auftrag „three.js als erste Auswahl im 3D-Viewer online“; Freigabe GB-8 ausstehend.
// Darstellung mit three.js r170 (vendor/three-caelum.js, MIT, aus der Caelum-Bibliothek C:\CAELUM\bibliothek\web\three\0.170.0).
// Gleiche Schnittstelle und gleiche Kamera wie der Renderer des Widgets (kern.js): state.yaw/pitch, zoom, home(), fit(), draw(),
// damit Ansichten, Ziehen, PNG und GIF unverändert funktionieren. Zusätzlich: echtes PBR-Material, Umgebungslicht und Animationen
// (GLB/glTF direkt über GLTFLoader). OBJ, STL und 3MF kommen aus laden.js und werden als three-Netze gezeigt.
// Kann three.js nicht laden oder eine Datei nicht lesen (z. B. Draco), nimmt viewer-mini.js den bisherigen Renderer (kern.js).
import { BG } from "./kern.js";

const FOV = 35;
let threeVersprechen = null;
/** Lädt three-caelum.js einmal als klassisches Script (setzt window.THREE). */
export function threeLaden(basis) {
  if (window.THREE?.GLTFLoader) return Promise.resolve(window.THREE);
  return threeVersprechen ??= new Promise((ok, nein) => {
    const s = document.createElement("script");
    s.src = new URL("vendor/three-caelum.js", basis).href;
    s.onload = () => window.THREE?.GLTFLoader ? ok(window.THREE) : nein(new Error("three.js unvollständig"));
    s.onerror = () => { threeVersprechen = null; nein(new Error("three.js nicht erreichbar")); };
    document.head.append(s);
  });
}

const dirOf = (yaw, pitch) => {
  const y = yaw * Math.PI / 180, p = Math.max(-89.9, Math.min(89.9, pitch)) * Math.PI / 180;
  return [Math.cos(p) * Math.sin(y), Math.sin(p), Math.cos(p) * Math.cos(y)];
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const add = (...v) => v.reduce((s, x) => [s[0] + x[0], s[1] + x[1], s[2] + x[2]], [0, 0, 0]);
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
function basis(back) {
  let right = cross([0, 1, 0], back); right = Math.hypot(...right) < 1e-6 ? [1, 0, 0] : norm(right);
  return { right, up: cross(back, right) };
}

/** canvas = eigene Zeichenfläche, winkel = Textfeld, state wie kern.js. Liefert null, wenn kein WebGL2. */
export function dreiErzeugen(T, canvas, winkel, state) {
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); }
  catch { return null; }
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  const key = new T.DirectionalLight(0xffffff, 1.6), fill = new T.DirectionalLight(0xffffff, 0.5);
  scene.add(key, key.target, fill, fill.target);
  const persp = new T.PerspectiveCamera(FOV, 1.6, 0.01, 100), ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
  const halter = new T.Group(); scene.add(halter);
  const uhr = new T.Clock();

  const V = { ready: true, mesh: null, dist: 1, zoom: 1, fitted: false, clips: [], aktiv: -1, renderer };
  let mixer = null, objekt = null, laeuft = 0;

  function leeren() {
    stopp();
    halter.traverse(o => {
      o.geometry?.dispose?.();
      for (const m of [].concat(o.material || [])) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); }
    });
    halter.clear(); mixer = null; objekt = null; V.clips = []; V.aktiv = -1; V.mesh = null;
  }

  // Netz aus laden.js (OBJ, STL, 3MF und als Rückfall für glTF) → three-Objekte
  async function ausTeilen(modell) {
    const g = new T.Group(), texCache = new Map();
    for (const p of modell.parts) {
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.BufferAttribute(p.pos, 3));
      if (p.nrm?.length === p.pos.length) geo.setAttribute("normal", new T.BufferAttribute(p.nrm, 3)); else geo.computeVertexNormals();
      if (p.col) geo.setAttribute("color", new T.BufferAttribute(p.col, 4));
      if (p.uv) geo.setAttribute("uv", new T.BufferAttribute(p.uv, 2));
      const mat = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0, side: T.DoubleSide, vertexColors: !!p.col });
      mat.color.setRGB(p.base[0], p.base[1], p.base[2], T.LinearSRGBColorSpace);
      if (p.alpha === "blend") { mat.transparent = true; mat.opacity = p.base[3]; mat.depthWrite = false; }
      if (p.alpha === "mask") mat.alphaTest = p.cutoff ?? 0.5;
      if (p.tex && p.uv) {
        if (!texCache.has(p.tex)) {
          const bild = await createImageBitmap(new Blob([p.tex.bytes], { type: p.tex.mime || "image/png" }), { imageOrientation: "none" }).catch(() => null);
          const t = bild ? new T.Texture(bild) : null;
          if (t) { t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; }
          texCache.set(p.tex, t);
        }
        const t = texCache.get(p.tex); if (t) { mat.map = t; if (p.alpha !== "opaque") mat.transparent = p.alpha === "blend"; }
      }
      g.add(new T.Mesh(geo, mat));
    }
    return { szene: g, clips: [] };
  }

  // GLB/glTF direkt: PBR-Materialien, Texturen, Animationen wie in der Datei
  function ausGltf(dateien) {
    const haupt = dateien[0], neben = new Map(dateien.slice(1).map(d => [d.name.split(/[\\/]/).pop().toLowerCase(), d.bytes]));
    const urls = [];
    const mgr = new T.LoadingManager();
    mgr.setURLModifier(u => {
      if (/^(data|blob):/.test(u)) return u;
      const b = neben.get(decodeURIComponent(u).split(/[\\/?#]/).filter(Boolean).pop()?.toLowerCase() || "");
      if (!b) return u;
      const x = URL.createObjectURL(new Blob([b])); urls.push(x); return x;
    });
    const loader = new T.GLTFLoader(mgr);
    const daten = /\.gltf$/i.test(haupt.name) ? new TextDecoder().decode(haupt.bytes) : haupt.bytes.buffer.slice(haupt.bytes.byteOffset, haupt.bytes.byteOffset + haupt.bytes.byteLength);
    return new Promise((ok, nein) => loader.parse(daten, "", g => { urls.forEach(URL.revokeObjectURL); ok({ szene: g.scene, clips: g.animations || [] }); }, e => { urls.forEach(URL.revokeObjectURL); nein(e); }));
  }

  /** dateien = [{name, bytes}] (erste = Modell), modell = Ergebnis von laden.js, drehung = Aufrichten-Schritte. */
  V.load = async (dateien, modell, drehung = 0) => {
    leeren();
    let r;
    const gltf = /\.(glb|gltf)$/i.test(dateien[0]?.name || "");
    try { r = gltf ? await ausGltf(dateien) : await ausTeilen(modell); }
    catch (e) { console.warn("three.js: GLTFLoader scheitert, nehme Netz aus laden.js", e); r = await ausTeilen(modell); }
    objekt = r.szene; halter.add(objekt);
    V.clips = r.clips.map(c => c.name || "Animation");
    if (r.clips.length) { mixer = new T.AnimationMixer(objekt); mixer._clips = r.clips; }
    V.drehen(drehung, true);
    return true;
  };
  /** Aufrichten: 90°-Schritte um X wie drehungX in laden.js. */
  V.drehen = (schritte, still) => {
    halter.rotation.x = -schritte * Math.PI / 2;
    halter.updateMatrixWorld(true);
    punkte();
    V.home(); if (!still) V.draw();
  };
  // Stichprobe der Eckpunkte in Weltkoordinaten (Ruhelage) für Einpassen und Hüllkugel – wie im Widget
  function punkte() {
    const pts = [], box = new T.Box3(), v = new T.Vector3();
    let total = 0; halter.traverse(o => { if (o.isMesh) total += o.geometry.attributes.position.count; });
    const every = Math.max(1, Math.floor(total / 6000));
    halter.traverse(o => {
      if (!o.isMesh) return;
      const pa = o.geometry.attributes.position;
      for (let i = 0; i < pa.count; i += every) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pts.push([v.x, v.y, v.z]); box.expandByPoint(v); }
    });
    if (!pts.length) { V.mesh = null; return; }
    const min = box.min.toArray(), size = box.max.toArray().map((x, i) => Math.max(x - min[i], 1e-6));
    V.mesh = { pts, min, size, center: min.map((m, i) => m + size[i] / 2), radius: Math.hypot(...size) / 2 };
  }
  V.home = () => {
    const m = V.mesh; if (!m) return;
    m.center = m.min.map((v, i) => v + m.size[i] / 2);
    let r = 1e-6; for (const p of m.pts) r = Math.max(r, Math.hypot(...sub(p, m.center)));
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight) || 1.6, f = FOV * Math.PI / 180;
    const half = Math.min(f / 2, Math.atan(Math.tan(f / 2) * aspect));
    V.dist = r / Math.sin(half) * 0.98; V.zoom = 1; V.fitted = false;
  };
  V.fit = () => {
    const m = V.mesh; if (!m) return;
    const back = dirOf(state.yaw, state.pitch), { right, up } = basis(back);
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight) || 1.6;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const p of m.pts) {
      const x = dot(p, right), y = dot(p, up), z = dot(p, back);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    m.center = add(mul(right, (x0 + x1) / 2), mul(up, (y0 + y1) / 2), mul(back, (z0 + z1) / 2));
    const tanV = Math.tan(FOV * Math.PI / 360), tanH = tanV * aspect; let d = 1e-3;
    for (const p of m.pts) {
      const c = sub(p, m.center);
      d = Math.max(d, dot(c, back) + Math.abs(dot(c, right)) * 1.08 / tanH, dot(c, back) + Math.abs(dot(c, up)) * 1.08 / tanV);
    }
    V.dist = d; V.zoom = 1; V.fitted = true;
  };

  // ── Animation ──
  V.spielen = i => {
    if (!mixer) return;
    mixer.stopAllAction();
    V.aktiv = i;
    if (i >= 0) { mixer.clipAction(mixer._clips[i]).reset().play(); uhr.getDelta(); schleife(); }
    else { mixer.setTime(0); stopp(); V.draw(); }
  };
  function schleife() { if (!laeuft) laeuft = requestAnimationFrame(tick); }
  function stopp() { if (laeuft) cancelAnimationFrame(laeuft); laeuft = 0; }
  function tick() { laeuft = 0; if (mixer && V.aktiv >= 0) { mixer.update(Math.min(0.1, uhr.getDelta())); zeichnen(); schleife(); } }

  // ── Zeichnen (auf Anfrage, wie kern.js) ──
  let raf = 0;
  V.draw = () => { if (!raf && !laeuft) raf = requestAnimationFrame(() => { raf = 0; zeichnen(); }); };
  V.jetzt = () => zeichnen();
  function zeichnen() {
    const m = V.mesh; if (!m || !canvas.clientWidth) return;   // versteckt (Caelum-Renderer aktiv): nichts zeichnen
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    const bg = BG[state.bg] || BG.hell;
    scene.background = new T.Color().setRGB(bg[0], bg[1], bg[2], T.SRGBColorSpace);
    const back = dirOf(state.yaw, state.pitch), d = V.dist * V.zoom, eye = add(m.center, mul(back, d));
    const near = Math.max(d - m.radius * 1.6, d * 0.002, m.radius * 1e-4), far = d + m.radius * 1.6;
    const cam = state.ortho ? ortho : persp;
    if (state.ortho) { const hh = d * Math.tan(FOV * Math.PI / 360); Object.assign(ortho, { left: -hh * w / h, right: hh * w / h, top: hh, bottom: -hh }); }
    else persp.aspect = w / h;
    cam.near = near; cam.far = far; cam.position.set(...eye); cam.up.set(0, 1, 0);
    if (Math.abs(back[1]) > 0.9999) cam.up.set(0, 0, -1);
    cam.lookAt(...m.center); cam.updateProjectionMatrix();
    const { right, up } = basis(back);
    key.position.set(...add(m.center, mul(norm(add(mul(right, -0.45), mul(up, 0.75), mul(back, 0.55))), d))); key.target.position.set(...m.center);
    fill.position.set(...add(m.center, mul(norm(add(mul(right, 0.65), mul(up, 0.1), mul(back, 0.6))), d))); fill.target.position.set(...m.center);
    renderer.render(scene, cam);
    const yaw = ((Math.round(state.yaw) + 540) % 360) - 180;
    winkel.textContent = `Gieren ${yaw}° · Nicken ${Math.round(state.pitch)}°` + (V.zoom !== 1 ? ` · ${Math.round(100 / V.zoom)} %` : "") + (state.ortho ? " · ortho" : "") + " · three.js";
  }
  let lastW = 0, lastH = 0;
  new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (V.mesh && w > 0 && h > 0 && (Math.abs(w - lastW) > 2 || Math.abs(h - lastH) > 2)) {
      lastW = w; lastH = h; const z = V.zoom; if (V.fitted) V.fit(); else V.home(); V.zoom = z;
    }
    V.draw();
  }).observe(canvas);
  V.leeren = leeren;
  return V;
}
